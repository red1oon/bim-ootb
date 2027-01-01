// clipboard.js — the Modeller's ONE copy path (BIMCompiler prompts/MODELLER_CLIPBOARD_COPY_PASTE.md §REGROUND 2026-10-28; W-CLIPBOARD, W-CLIPBOARD-KEYS). Read the log after every run.
// A copied element is its GEOM_INSERT row PLUS every later op on it (what the fold applies: bonsai_kernel.js foldChainToScene, bonsai_library.js foldInsert,
// bonsai_kernel_worker.js), re-pointed at the copy and shifted rigidly; a copied host brings its fillings (SdgCascade.ridersFor) and its cuts, and the fills edges of the
// copied pairs are re-keyed to the copies. "Add a bay" (bay_add.js, §D89) calls build() too: one copy path. Pure core (no DOM / THREE) + page glue (Ctrl+C / Ctrl+V).
// Log tags: §CLIPBOARD.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Clipboard = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§CLIPBOARD';
  // per-parent ops the copy carries (re-pointed); any OTHER op type naming a copied element refuses the copy (never a guess at what it means)
  var PER_PARENT = { GEOM_MOVE: 1, GEOM_ROTATE: 1, GEOM_SCALE: 1, GEOM_CUT: 1, GEOM_CUT_MOVE: 1, GEOM_CUT_RESIZE: 1, GEOM_FILLET: 1, GEOM_PARAM: 1, GEOM_RETYPE: 1 };   // §PARAM (SPEC_DESIGNER_PARITY.md §3): an edited element's GEOM_PARAM rows travel with it
  var DROP = ['bayCopy', 'spanSplit', '_gsg', 'copyOf'];   // grid-line tags of the source: a copy never re-inserts its source's grid line
  // the CREATING rows a copy carries (§9c, SPEC_DESIGNER_PARITY.md — Witness: W-WALL-COPY; SPEC_REVIT_LENS.md §11.1 — Witness: W-COPY-DRAWN): a placed component
  // (GEOM_INSERT, at its placement) and every drawn element, shifted rigidly (shiftDrawn). Everything else about it (type, height, joins) is the source's.
  var CREATING = { GEOM_INSERT: 1, GEOM_WALL: 1, GEOM_SLAB: 1, GEOM_ROOF: 1, GEOM_COLUMN: 1, GEOM_BEAM: 1, GEOM_STAIR: 1 };
  var MIRRORED = { GEOM_SLAB: 1, GEOM_ROOF: 1, GEOM_STAIR: 1 };   // whose mirror a copy carries
  function r9(v) { return +(v.toFixed(9)); }
  /** A drawn element's own row, shifted: every plan point it holds (a wall's axis, an outline, a foot, a beam's ends) and its base. `up` = the part of the height shift that is the
   * copy's own (not a level edit's): a top that is up to a level keeps its rise by it. */
  function shiftDrawn(p, s, up) {
    var q = function (a) { return [r9(a[0] + s[0]), r9(a[1] + s[1])]; }, arc = p.axis && p.axis.arc;
    if (p.axis && p.axis.line) p.axis.line = p.axis.line.map(q);
    if (arc) p.axis.arc = Object.assign({}, arc, { cx: r9(arc.cx + s[0]), cy: r9(arc.cy + s[1]) });
    ['boundary', 'footprint'].forEach(function (k) { if (p[k] && p[k].points) p[k].points = p[k].points.map(q); });
    if (p.at) p.at = q(p.at); if (p.line) p.line = p.line.map(q);
    if (s[2]) p.base = Object.assign({}, p.base || {}, { z: r9(((p.base && +p.base.z) || 0) + s[2]) });
    if (up && p.top && p.top.level != null) p.top = Object.assign({}, p.top, { offset: r9((+p.top.offset || 0) + up) });
    return p;
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function P_(op) { return typeof op.parameters === 'string' ? JSON.parse(op.parameters) : (op.parameters || op.params || {}); }
  function add3(a, s) { return [a[0] + s[0], a[1] + s[1], a[2] + s[2]]; }

  // srcFids: the elements to copy; shift: [dx,dy,dz]; ops: the active geom ops up to the cursor ({id, op_type, parameters}); firstId: the id KernelOps will give the
  // first op of the gesture that carries these ops at its offset `opts.at` (default 0); cascade: { ridersFor, guidByFid, fidByGuid, fills } | null;
  // opts: { nonce, tag(params, srcFid) -> extra params, at, links, openings(stair fid, shift, copied set) -> { void, cuts: [{fid, z, word}], uncut } | null }: what the COPY of a
  // stair has to open over itself (SPEC_REVIT_LENS.md §11.1); without it a copied stair opens nothing
  function build(srcFids, shift, ops, firstId, cascade, opts) {
    opts = opts || {}; shift = shift || [0, 0, 0];
    // §3b.2 SPLIT (prompts/SPEC_LEVELS_JOINS.md §3b.2): the holes a split moved belong to its new piece — read the log as the fold does
    if (typeof window !== 'undefined' && window.Bonsai && window.Bonsai.splitReorder) ops = window.Bonsai.splitReorder(ops);
    var out = { ok: false, why: null, ops: [], items: [], riders: [], cuts: 0, edges: [] }, at = opts.at || 0, nonce = opts.nonce || 'c';
    var ins = {}; ops.forEach(function (o) { if (CREATING[o.op_type]) ins[o.id] = o; });
    var set = {}, order = [];
    (srcFids || []).forEach(function (f) { var o = ins[f]; if (o && !P_(o).anchorOnly && !set[f]) { set[f] = 1; order.push(f); } });
    if (!order.length) { out.why = 'nothing to copy (no live element among ' + JSON.stringify((srcFids || []).slice(0, 5)) + ')'; return out; }
    var C = cascade && cascade.ridersFor && cascade.guidByFid && cascade.fidByGuid && Array.isArray(cascade.fills) ? cascade : null;
    if (C) C.ridersFor(order.slice(), C.guidByFid, C.fidByGuid, C.fills, new Set(order)).forEach(function (f) { if (ins[f] && !set[f] && !P_(ins[f]).anchorOnly) { set[f] = 1; order.push(f); out.riders.push(f); } });
    // a copy stands where its source stands NOW: a level edit written after a source row moved what that row placed (level_geom.js moveAt), and the copy's row
    // comes after the edit, so the lift goes into its own coordinates (its fillings and its cuts likewise, each from its own row on). Witness: W-COLUMN-BEAM B5
    var LG = typeof window !== 'undefined' ? window.LevelGeom : null, LT = LG && LG.hasLevelRows(ops) ? LG.timeline(ops) : null, atRow = {}, hostOf = {};
    if (LT) { ops.forEach(function (o, i) { atRow[o.id] = i; });
      if (C) { if (Array.isArray(C.pairs)) C.pairs.forEach(function (p) { hostOf[p.child] = p.host; }); else C.fills.forEach(function (e) { var h = C.fidByGuid[e.host_guid], f = C.fidByGuid[e.filling_guid]; if (h != null && f != null) hostOf[f] = h; }); } }
    function lifted(el, row) {
      var dz = 0; if (LT) LT.moveAt.forEach(function (m, id) { if (atRow[id] > atRow[row] && m.bound.some(function (b) { return String(b) === String(el) || String(b) === String(hostOf[el]); })) dz += m.dz; });
      return dz ? [shift[0], shift[1], shift[2] + dz] : shift;
    }
    // pass 1: which source ops the copy carries, in op order (the fold is order-sensitive on the worker), and the id each will get
    var plan = [], refuse = null;
    // §LINK-ROWS (SPEC_INCREMENTAL_FOLD.md §5.3): the source's GEOM_LINK/GEOM_UNLINK rows are relations, not edits — never carried; with
    // opts.links, each copied (host, filling) pair (cascade.pairs: the relation index incl. link rows, else the fills edges) gets ONE new
    // GEOM_LINK right after the later of its two inserts, i.e. BEFORE any copied move — so a copied ride:'derived' host move carries the copy.
    var pairs = [];
    if (opts.links && C) {
      if (Array.isArray(C.pairs)) pairs = C.pairs.map(function (p) { return { host: p.host, child: p.child }; });
      else C.fills.forEach(function (e) { var h = C.fidByGuid[e.host_guid], f = C.fidByGuid[e.filling_guid]; if (h != null && f != null) pairs.push({ host: h, child: f }); });
      pairs = pairs.filter(function (q) { return set[q.host] && set[q.child]; });
    }
    var inserted = {}, linked = {}, holes = [], held = null;
    ops.forEach(function (o) {
      if (refuse) return;
      var p = P_(o);
      if (o.op_type === 'GEOM_LINK' || o.op_type === 'GEOM_UNLINK') return;
      if (CREATING[o.op_type]) {
        if (set[o.id]) {
          plan.push({ src: o, kind: 'insert', el: o.id }); inserted[o.id] = 1;
          pairs.forEach(function (q) { if (!linked[q.child] && inserted[q.host] && inserted[q.child]) { linked[q.child] = 1; plan.push({ kind: 'link', host: q.host, child: q.child }); } });
        }
        return;
      }
      if (o.op_type === 'GEOM_ROOM_MOVE') { (p.members || []).forEach(function (m) { if (m && set[m.featureId]) plan.push({ src: o, kind: 'room', el: m.featureId }); }); return; }
      // §11.1 a mirror travels with a drawn floor, roof or stair: the same line, shifted. A mirrored wall, column, beam or hosted part is refused, named (copy first, then mirror the copy)
      if (o.op_type === 'GEOM_MIRROR') {
        var mm = (p.members || []).filter(function (f) { return set[f]; }), stop = mm.filter(function (f) { return !MIRRORED[ins[f].op_type]; }).concat((p.riders || []).map(function (r) { return r && r.fid; }).filter(function (f) { return set[f]; }));
        if (stop.length) refuse = 'element #' + stop[0] + ' was mirrored (op #' + o.id + '): the copy does not carry a mirror — copy first, then mirror the copy'; else if (mm.length) plan.push({ src: o, kind: 'mirror', members: mm }); return;
      }
      // a floor copied without the stair that opened it (§11.1): the hole as it stands now, a plain one, after everything else done to the floor
      if (o.op_type === 'GEOM_CUT' && p.stair != null && set[p.parent] && !set[p.stair]) {
        if (!held) { held = {}; var BK = typeof window !== 'undefined' ? window.Bonsai : null; (BK && BK.stairHoles ? BK.stairHoles(BK._rideExpand(ops), ops) : ops).forEach(function (q) { if (q.op_type === 'GEOM_CUT') held[q.id] = P_(q).void; }); }
        var vd = held[o.id] || p.void, one = { src: o, kind: 'parent', el: p.parent, hole: vd }; if (vd && vd.late) holes.push(one); else plan.push(one); return;
      }
      if (o.op_type === 'GEOM_GRID_MOVE') { var cm = (p.commands || []).filter(function (c) { return c && set[c.featureId]; }); if (cm.length) plan.push({ src: o, kind: 'grid', cmds: cm }); return; }
      if (p.parent != null && set[p.parent]) { if (!PER_PARENT[o.op_type]) { refuse = 'element #' + p.parent + ' carries a ' + o.op_type + ' (op #' + o.id + ') the copy does not know how to carry'; return; } plan.push({ src: o, kind: 'parent', el: p.parent }); }
    });
    if (refuse) { out.why = refuse; return out; }
    plan = plan.concat(holes);
    var newId = {}, copyOf = {};   // newId[source op id] = the copy op's id; copyOf[source element fid] = the copy's fid
    plan.forEach(function (x, i) { if (x.kind === 'insert') copyOf[x.el] = firstId + at + i; else if (x.kind === 'parent') newId[x.src.id] = firstId + at + i; });
    var gOf = function (f) { return C && C.guidByFid[f] != null ? C.guidByFid[f] : null; }, guidOf = {};
    // pass 2: the ops
    plan.forEach(function (x, i) {
      if (x.kind === 'link') {   // §LINK-ROWS: the copied pair's relation, as a signed row (via = the copy of the cut tied to the filling)
        var vc = ops.filter(function (o) { return o.op_type === 'GEOM_CUT' && String(P_(o).parent) === String(x.host) && P_(o).slide && String(P_(o).slide.fillingFid) === String(x.child); })[0];
        var lp = { parent: copyOf[x.child], child: copyOf[x.child], host: copyOf[x.host], kind: 'fills-opening', provenance: 'copy-of-link' };
        if (vc && newId[vc.id] != null) lp.via = newId[vc.id];
        out.ops.push({ op_type: 'GEOM_LINK', params: lp }); out.links = (out.links || 0) + 1;
        return;
      }
      var p = clone(P_(x.src));
      if (x.kind === 'insert') {
        var to = lifted(x.el, x.src.id);
        DROP.forEach(function (k) { delete p[k]; });
        if (x.src.op_type === 'GEOM_WALL') {
          // §3b.2 SPLIT (prompts/SPEC_LEVELS_JOINS.md §3b.2): a copy is a wall of its own (never a second split of the source), at the source's effective length
          delete p.split; var DPw = typeof window !== 'undefined' ? window.DesignerParam : null, Ew = DPw && DPw.index(ops).splitOf && DPw.index(ops).splitOf.has(String(x.src.id)) ? DPw.effectiveOf(x.src, ops) : null;
          if (Ew) { p.axis = clone(Ew.params.axis); p.join = Ew.params.join ? clone(Ew.params.join) : p.join; }
        }
        if (x.src.op_type !== 'GEOM_INSERT') shiftDrawn(p, to, shift[2]);
        else { p.placement = Object.assign({}, p.placement); ['x', 'y', 'z'].forEach(function (a, k) { p.placement[a] = +(((p.placement[a] || 0) + to[k]).toFixed(6)); }); }
        // §12.3 (SPEC_REVIT_LENS.md — Witness: W-DOOR-SWING): a copy has a GlobalId of its own, so what the opened file states about the door's swing goes into its row
        var DF = p.ifc_class === 'IfcDoor' && typeof window !== 'undefined' ? window.DoorFlip : null, sw = DF ? DF.carried(x.el, P_(x.src)).swing : null; if (sw) p.swing = sw;
        p.provenance = 'derived:user-edit'; p.copyOf = x.el; if (opts.tag) Object.assign(p, opts.tag(p, x.el) || {});
        var g = (gOf(x.el) || ('fid' + x.el)) + '~' + nonce + '.' + i; guidOf[copyOf[x.el]] = g;
        out.ops.push({ op_type: x.src.op_type, params: p, outputGuid: g });
        out.items.push({ from: x.el, cls: p.ifc_class || null, to: copyOf[x.el] });
      } else if (x.kind === 'room') {
        out.ops.push({ op_type: 'GEOM_MOVE', params: { parent: copyOf[x.el], dx: p.dx || 0, dy: p.dy || 0, dz: p.dz || 0, induced: 'copy-of-room-move' } });
      } else if (x.kind === 'mirror') {
        out.ops.push({ op_type: 'GEOM_MIRROR', params: Object.assign(p, { line: p.line.map(function (q) { return [r9(q[0] + shift[0]), r9(q[1] + shift[1])]; }), members: x.members.map(function (f) { return copyOf[f]; }), riders: [] }) });
      } else if (x.kind === 'grid') {   // the copy's own commands at the source op's place; gridId null: the grid fold (bonsai_grid.js foldFromOplog) moves no line for it
        out.ops.push({ op_type: 'GEOM_GRID_MOVE', params: { gridId: null, delta: 0, induced: 'copy-of-grid-move', commands: x.cmds.map(function (c) { return Object.assign(clone(c), { featureId: copyOf[c.featureId] }); }) } });
      } else {
        p.parent = copyOf[x.el];
        if (x.src.op_type === 'GEOM_PARAM' && p.path === 'base.z') p.value = r9(+p.value + lifted(x.el, x.el)[2]);   // a typed base stands in for the row's own: it is shifted as that is
        if (x.hole) { p.void = clone(x.hole); delete p.void.late; delete p.stair; } else if (p.stair != null) p.stair = copyOf[p.stair];
        if (p.cutId != null) { if (newId[p.cutId] == null) { refuse = 'op #' + x.src.id + ' ' + x.src.op_type + ' names cut #' + p.cutId + ', which is not copied'; return; } p.cutId = newId[p.cutId]; }
        if (x.src.op_type === 'GEOM_CUT') {
          var cs = lifted(x.el, x.src.id); if (p.void && p.void.c1 && p.void.c2) p.void = Object.assign({}, p.void, { c1: add3(p.void.c1, cs), c2: add3(p.void.c2, cs) });   // §9c: keep the void's own fields (through:'host' — W-WALL-COPY W3 found a copied hole turned into a fixed box)
          if (p.slide && p.slide.fillingFid != null) p.slide = Object.assign({}, p.slide, { fillingFid: copyOf[p.slide.fillingFid] != null ? copyOf[p.slide.fillingFid] : null });
          out.cuts++;
        }
        out.ops.push({ op_type: x.src.op_type, params: p, outputGuid: x.src.op_type === 'GEOM_CUT' ? ((x.src.output_guid || ('cut' + x.src.id)) + '~' + nonce + '.' + i) : undefined });
        if (x.src.op_type === 'GEOM_CUT') guidOf['cut:' + x.src.id] = out.ops[out.ops.length - 1].outputGuid;
      }
    });
    if (refuse) { out.why = refuse; out.ops = []; return out; }
    // §11.1 the floors and ceilings over each copied stair are opened by it, tied to it as the Stair tool ties them (a copied floor brings its own cut, above)
    out.uncut = [];
    if (opts.openings) out.items.forEach(function (it) {
      if (ins[it.from].op_type !== 'GEOM_STAIR') return; var H = opts.openings(it.from, shift, set); if (!H) return;
      H.cuts.forEach(function (q) { out.ops.push({ op_type: 'GEOM_CUT', params: Object.assign({ parent: q.fid, stair: it.to, void: Object.assign({}, H.void, { c1: H.void.c1.concat(q.z[0]), c2: H.void.c2.concat(q.z[1]), through: 'host', k: 2 }), provenance: 'stair-opening' }, q.word !== 'floor' ? { host_kind: q.word } : {}) }); out.cuts++; });
      H.uncut.forEach(function (q) { out.uncut.push({ stair: it.to, fid: q.fid, word: q.word }); });
    });
    // the fills edges of the copied pairs, re-keyed to the copies (published by the page after the commit)
    if (C) C.fills.forEach(function (e) {
      var h = C.fidByGuid[e.host_guid], f = C.fidByGuid[e.filling_guid];
      if (h == null || f == null || copyOf[h] == null || copyOf[f] == null) return;
      var cutSrc = ops.filter(function (o) { return o.op_type === 'GEOM_CUT' && P_(o).parent === h && (o.output_guid === e.opening_guid || (P_(o).slide && P_(o).slide.fillingFid === f)); })[0];
      out.edges.push(Object.assign({}, e, { a: guidOf[copyOf[f]], b: guidOf[copyOf[h]], host_guid: guidOf[copyOf[h]], filling_guid: guidOf[copyOf[f]],
        opening_guid: cutSrc ? (guidOf['cut:' + cutSrc.id] || null) : null, provenance: 'clipboard:copy-of ' + (e.provenance || '') }));
    });
    out.copyOf = copyOf; out.guidOf = guidOf; out.ok = true;
    return out;
  }

  return { build: build, TAG: TAG, PER_PARENT: PER_PARENT, CREATING: CREATING, shiftDrawn: shiftDrawn };
});
