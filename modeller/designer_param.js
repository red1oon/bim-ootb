// SPDX-License-Identifier: MIT
// designer_param.js — §PARAM (prompts/SPEC_DESIGNER_PARITY.md §3 GEOM_PARAM — Witness: W-PARAM-EDIT) + §TYPE (§4 types — Witness: W-TYPE-EDIT).
// Read the log after every run.
// "Change a dimension after placing": a drawn wall's height 3 → 3.2, its thickness, its base, its justification; a sketched solid's depth.
// The signed op-log is never rewritten: the change is ONE new row `GEOM_PARAM {parent: fid, path, value}`; the latest active row per
// (fid, path) wins; undo flips that row. This file is the ONE owner of what an element's parameters ARE now (`Bonsai.params.effective`):
//   effective(fid) = its type (GEOM_TYPE row ⊕ its GEOM_TYPE_OVERRIDE rows) ⊕ the creating row ⊕ its active GEOM_PARAM rows.
//   PRECEDENCE (spec §3/§4, lowest first): type row < type override < instance row < instance GEOM_PARAM. One exception, stated: a type with
//   `layers` OWNS thickness (= Σ layers), so an instance's own thickness is not used while it is typed to a layered type (a GEOM_PARAM
//   thickness on it is refused `layered-thickness`; edit a layer on the TYPE).
// §TYPE (spec §4): `GEOM_TYPE {key, cls, kind, name, params, source}` is a DEFINITION row (the fold draws nothing for it; key = its row id).
//   An instance names its type in its creating row (`typeRef`, immutable); `GEOM_RETYPE {parent: fid, typeRef}` changes it (latest wins).
//   `GEOM_TYPE_OVERRIDE {parent: typeKey, path, value}` edits the type: ONE row, one Ctrl+Z, whatever the number of instances; its touch set
//   is every instance (Bonsai.types.instancesOf, read by bonsai_kernel.js _touchHost). Types have their OWN index here (key → instances,
//   fid → key), not a GEOM_LINK kind: links are ride relations (Bonsai.relations), a type moves nothing.
// The fold (bonsai_kernel.js _kernelOps), the IFC writer (bonsai_ifc.js) and the copy-into-wall planner (bonsai_itemdrag.js) read it, so the
// screen, the file and the next door all see the same numbers. The worker is sent the RESOLVED row (parameters = the effective ones) plus a
// digest `_pk` of what differs from the row: the worker keys that leaf `op_hash + ':p' + _pk` (the §CUT-MOVE-KEY pattern), so an unchanged
// leaf keeps its cache hit and a changed one rebuilds alone, with every later row on that feature (its cuts, moves) re-keyed after it.
// A door's hole cut with `void.through:'host'` (§1 copy-into-wall) gets its thickness extent from the wall's CURRENT solid in the worker
// (resolve() adds the thin axis `k`; only for walls that carry a GEOM_PARAM row, so every other log folds byte-for-byte as before).
// Loaded on first use (BROWSER_BOOT_WEIGHT rule 4): the first fold / export that meets a GEOM_PARAM row, the first selection of a drawn wall or
// sketched solid, or Enter in #dim-param. Loader: Bonsai.paramLib() in bonsai_kernel.js (a copy of Bonsai.wallGeom()).
// TRIPLE-EXPORT, the wall_geom.js pattern: CommonJS (node), window (the lazy <script>).
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.DesignerParam = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§PARAM';
  // the whitelist, spec §3 (GEOM_SLAB / GEOM_ROOF arrive with §2; their paths are listed so the rule is one table)
  var WHITELIST = {
    GEOM_WALL: ['height', 'thickness', 'base.z', 'justify'],
    GEOM_SLAB: ['thickness', 'base.z', 'offset', 'outline'],
    GEOM_ROOF: ['pitchDeg', 'overhang', 'thickness', 'gable', 'outline'],   // outline (§2c A) = metres the drawn outline moves out, in total
    GEOM_COLUMN: ['height', 'rot', 'base.z'],
    GEOM_BEAM: ['offset', 'base.z'],
    GEOM_STAIR: ['width', 'base.z', 'height', 'max_riser', 'going', 'waist'],   // SPEC_STAIRS.md decision 10: the rise follows the levels; riser limit, tread and under-step thickness through the type
    GEOM_EXTRUDE_POLY: ['depth']
  };
  // what the user types before '=' (h=3.2, t=0.25, z=0.1, j=left; or the path itself)
  var ALIAS = {
    GEOM_WALL: { h: 'height', height: 'height', t: 'thickness', thickness: 'thickness', z: 'base.z', 'base.z': 'base.z', j: 'justify', justify: 'justify' },
    GEOM_SLAB: { t: 'thickness', thickness: 'thickness', z: 'base.z', 'base.z': 'base.z', offset: 'offset', o: 'outline', outline: 'outline' },
    GEOM_ROOF: { pitch: 'pitchDeg', pitchdeg: 'pitchDeg', overhang: 'overhang', t: 'thickness', thickness: 'thickness', gable: 'gable', o: 'outline', outline: 'outline' },
    GEOM_BEAM: { o: 'offset', offset: 'offset', z: 'base.z', 'base.z': 'base.z' },
    GEOM_STAIR: { w: 'width', width: 'width', riser: 'max_riser', max_riser: 'max_riser', tread: 'going', going: 'going', waist: 'waist', z: 'base.z', 'base.z': 'base.z', h: 'height', height: 'height' },   // h= is refused level-bound: a stair's top is always up to a level
    GEOM_COLUMN: { h: 'height', height: 'height', rot: 'rot', r: 'rot', z: 'base.z', 'base.z': 'base.z' },
    GEOM_EXTRUDE_POLY: { h: 'depth', height: 'depth', depth: 'depth' }
  };
  var LABEL = { height: 'Height', thickness: 'Thickness', 'base.z': 'Base z', justify: 'Justification', depth: 'Height (depth)', offset: 'Offset', pitchDeg: 'Pitch', overhang: 'Overhang', gable: 'Gable edges', outline: 'Outline offset (from the drawn outline)', rot: 'Turned (degrees)' };
  var POSITIVE = { height: 1, thickness: 1, depth: 1, width: 1, max_riser: 1, going: 1, waist: 1 }, NUMERIC = { width: 1, max_riser: 1, going: 1, waist: 1, height: 1, thickness: 1, 'base.z': 1, depth: 1, offset: 1, pitchDeg: 1, overhang: 1, outline: 1, rot: 1 };
  var JUSTIFY = { centre: 'centre', center: 'centre', left: 'left', right: 'right' };
  // §FAMILY (prompts/SPEC_PARAMETRIC_FAMILY.md §0.1 — Witness: W-FAMILY-FLEX): a GEOM_INSERT with a registered real mesh takes w= / h= (its OVERALL
  // local size) when family_flex.js finds a stretch plane on that axis. The row carries the measurement it was made against (mesh: {k, ext, s}),
  // so the opening's map is read off the log alone (pure, replayable). Class-blind: no class name is read anywhere on this path.
  var FAMILY_PATHS = ['w', 'h'], FAMILY_ALIAS = { w: 'w', width: 'w', h: 'h', height: 'h' };
  LABEL.w = 'Width (overall)'; LABEL.h = 'Height (overall)';
  function FF() { return (typeof window !== 'undefined' && window.FamilyFlex) || (typeof require === 'function' ? require('./family_flex.js') : null); }
  // §LEVEL: level_geom.js (loaded with wall_geom.js; a log with a top-bound wall holds a drawn row, so it is loaded before any fold of it)
  function LGeom() { return (typeof window !== 'undefined' && window.LevelGeom) || (typeof require === 'function' ? (function () { try { return require('./level_geom.js'); } catch (e) { return null; } })() : null); }
  // §TYPE: the rows that are type data (never sent to the worker, never a product), the type classes, what an instance takes from its type
  // (defaults; a value the instance's own row states wins, except a layered type's thickness), and what an "Edit type" may change.
  // base.z and justify are INSTANCE placement (set per element with GEOM_PARAM): on a type they are refused `type-param-not-editable` (decided).
  var TYPE_OPS = { GEOM_TYPE: 1, GEOM_TYPE_OVERRIDE: 1, GEOM_RETYPE: 1 };
  var TYPE_CLS = { IfcWallType: { ops: ['GEOM_WALL'], occ: 'IfcWall' }, IfcSlabType: { ops: ['GEOM_SLAB'], occ: 'IfcSlab' }, IfcCoveringType: { ops: ['GEOM_SLAB'], occ: 'IfcCovering' }, IfcRoofType: { ops: ['GEOM_ROOF'], occ: 'IfcRoof' }, IfcColumnType: { ops: ['GEOM_COLUMN'], occ: 'IfcColumn' }, IfcBeamType: { ops: ['GEOM_BEAM'], occ: 'IfcBeam' }, IfcStairType: { ops: ['GEOM_STAIR'], occ: 'IfcStair' },
    // §FAMILY-TYPE (SPEC_PARAMETRIC_FAMILY.md §0.2): component types (palette / duplicated) over GEOM_INSERTs — retyped only among types of the SAME mesh
    IfcDoorType: { ops: ['GEOM_INSERT'], occ: 'IfcDoor', component: true }, IfcWindowType: { ops: ['GEOM_INSERT'], occ: 'IfcWindow', component: true },
    // §6b (SPEC_PALETTE_LIBRARY.md): parts that stand on a surface
    IfcFurnitureType: { ops: ['GEOM_INSERT'], occ: 'IfcFurniture', component: true }, IfcSystemFurnitureElementType: { ops: ['GEOM_INSERT'], occ: 'IfcSystemFurnitureElement', component: true },
    IfcSanitaryTerminalType: { ops: ['GEOM_INSERT'], occ: 'IfcSanitaryTerminal', component: true }, IfcElectricApplianceType: { ops: ['GEOM_INSERT'], occ: 'IfcElectricAppliance', component: true } };
  var INHERIT = { GEOM_WALL: ['thickness', 'height', 'layers'], GEOM_SLAB: ['thickness', 'layers'], GEOM_ROOF: ['thickness', 'pitchDeg', 'overhang'], GEOM_COLUMN: ['section'], GEOM_BEAM: ['section'], GEOM_STAIR: ['max_riser', 'going', 'width', 'waist'] };
  var TYPE_EDIT = { IfcColumnType: ['name'], IfcBeamType: ['name'], IfcStairType: ['max_riser', 'going', 'width', 'waist', 'name'], IfcFurnitureType: ['name'], IfcSystemFurnitureElementType: ['name'], IfcSanitaryTerminalType: ['name'], IfcElectricApplianceType: ['name'], IfcDoorType: ['w', 'h', 'name'], IfcWindowType: ['w', 'h', 'name'], IfcWallType: ['thickness', 'height', 'layers', 'name'], IfcSlabType: ['thickness', 'layers', 'name'], IfcCoveringType: ['thickness', 'layers', 'name'], IfcRoofType: ['thickness', 'pitchDeg', 'overhang', 'name'] };
  var TYPE_ALIAS = { riser: 'max_riser', max_riser: 'max_riser', tread: 'going', going: 'going', width: 'width', waist: 'waist', t: 'thickness', thickness: 'thickness', h: 'height', height: 'height', name: 'name', pitch: 'pitchDeg', pitchdeg: 'pitchDeg', overhang: 'overhang',
    j: 'justify', justify: 'justify', z: 'base.z', 'base.z': 'base.z' };

  function par(o) { var P = o && o.parameters; return typeof P === 'string' ? JSON.parse(P) : (P || {}); }
  function keys(path) { return String(path).split(/[.[\]]+/).filter(Boolean); }   // 'base.z', 'layers[1].thickness'
  function getPath(obj, path) { return keys(path).reduce(function (a, k) { return a == null ? undefined : a[k]; }, obj); }
  function setPath(obj, path, val) { var ks = keys(path), o = obj; for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; } o[ks[ks.length - 1]] = val; }
  function sumLayers(L) { var t = 0; for (var i = 0; i < L.length; i++) t += +L[i].thickness; return Math.round(t * 1e12) / 1e12; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }

  // ── the index, ONE scan per op array (the fold passes a fresh slice per fold), memoised: ──
  //   by: fid → its active GEOM_PARAM rows in op order · byId: id → row
  //   §TYPE defs: key → GEOM_TYPE row · tov: key → its GEOM_TYPE_OVERRIDE rows in op order · of: fid → type key (typeRef, then GEOM_RETYPE rows,
  //   latest wins) · inst: key → fids (whether or not the type row is active: a type row undone alone still re-derives its instances)
  var _memo = { ops: null, idx: null };
  function index(ops) {
    if (_memo.ops === ops && _memo.idx) return _memo.idx;
    var by = new Map(), byId = new Map(), defs = new Map(), tov = new Map(), of = new Map(), rows = 0, typeRows = 0, topBound = 0, topIds = new Set(), splitOf = new Map(), splits = 0;
    for (var i = 0; i < ops.length; i++) {
      var o = ops[i]; if (!o) continue;
      byId.set(String(o.id), o);
      var t = o.op_type;
      if (t === 'GEOM_PARAM') {
        var P = par(o); if (P.parent == null || !P.path) continue; if (P.path === 'loadBearing') { rows++; continue; }   // §MARK (structural_mark.js): a fact, not a dimension: no shape is made again for it
        var k = String(P.parent), a = by.get(k); if (!a) by.set(k, a = []);
        a.push({ id: o.id, path: P.path, value: P.value, mesh: P.mesh || null }); rows++; continue;
      }
      if (t === 'GEOM_TYPE') { defs.set(String(o.id), o); typeRows++; continue; }
      if (t === 'GEOM_TYPE_OVERRIDE') { var Q = par(o); if (Q.parent == null || !Q.path) continue; var kk = String(Q.parent), b = tov.get(kk); if (!b) tov.set(kk, b = []); b.push({ id: o.id, path: Q.path, value: Q.value, mesh: Q.mesh || null }); typeRows++; continue; }
      if (t === 'GEOM_RETYPE') { var R = par(o); typeRows++; if (R.parent != null && byId.has(String(R.parent))) { if (R.typeRef == null) of.delete(String(R.parent)); else of.set(String(R.parent), String(R.typeRef)); } continue; }
      var C = o.parameters; if (C && typeof C === 'object' && C.typeRef != null) of.set(String(o.id), String(C.typeRef));
      if ((t === 'GEOM_WALL' || t === 'GEOM_COLUMN' || t === 'GEOM_STAIR') && C && typeof C === 'object' && C.top && C.top.level != null) { topBound++; topIds.add(String(o.id)); }   // §LEVEL: a wall whose top is up to a level
      // §3b.2 SPLIT (SPEC_LEVELS_JOINS.md §3b.2 — Witness: W-SPLIT): a wall row with split.of is the second piece of that wall: the wall ends at split.s
      if (t === 'GEOM_WALL' && C && typeof C === 'object' && C.split && C.split.of != null && isFinite(+C.split.s)) { splits++; var sk = String(C.split.of), sl = splitOf.get(sk); if (!sl) splitOf.set(sk, sl = []); sl.push({ id: o.id, s: +C.split.s }); }
    }
    var inst = new Map(), typed = 0;
    of.forEach(function (key, fid) { var l = inst.get(key); if (!l) inst.set(key, l = []); l.push(fid); if (defs.has(key)) typed++; });
    var idx = { by: by, byId: byId, rows: rows, size: by.size, defs: defs, tov: tov, of: of, inst: inst, typed: typed, typeRows: typeRows, topBound: topBound, topIds: topIds, splitOf: splitOf, splits: splits };
    _memo = { ops: ops, idx: idx };
    return idx;
  }
  // the live ops up to the history cursor, memoised per (op array, cursor) — the relations.index() pattern
  var _live = { all: null, cur: -1, ops: null };
  function liveOps() {
    var O = (typeof window !== 'undefined' && window.Bonsai) ? window.Bonsai.oplog : null;
    if (!O || !O.db || !O._geomOps) return [];
    var all = O._geomOps(), cur = O.cursor;
    if (_live.all !== all || _live.cur !== cur) _live = { all: all, cur: cur, ops: cur >= all.length ? all : all.slice(0, cur) };
    return _live.ops;
  }
  function rowOf(fid, ops) { return index(ops).byId.get(String(fid)) || null; }
  // §FAMILY: the active w / h rows of an insert, latest per path: {w: {value, mesh, id}, h: …} | null
  //   §FAMILY-TYPE (§0.2): its component type's w / h first (type < type override), then its own latest rows; a null row = "follow the type"
  function familyOf(fid, ops) {
    var I = index(ops), out = null, key = I.of.get(String(fid));
    if (key != null && I.defs.has(key)) {
      var T = typeEffective(key, ops);
      if (T && T.kind === 'component' && T.params.flexMesh) FAMILY_PATHS.forEach(function (p) {
        if (T.params[p] == null || !T.params.flexMesh[p]) return; out = out || {};
        var ts = T.src[p] || { source: 'type', id: T.id }; out[p] = { value: +T.params[p], mesh: T.params.flexMesh[p], id: ts.id, from: ts.source, type: T.key, name: T.name };
      });
    }
    var a = I.by.get(String(fid)), last = {};
    if (a) a.forEach(function (r) { if (FAMILY_PATHS.indexOf(r.path) >= 0) last[r.path] = r; });
    Object.keys(last).forEach(function (p) { var r = last[p]; if (r.value == null || !r.mesh) return; out = out || {}; out[p] = { value: +r.value, mesh: r.mesh, id: r.id, from: 'override' }; });
    return out;
  }
  // §FLIP (SPEC_REVIT_LENS.md §10.4, door_flip.js): the planes a door is turned over in now, latest row per path: {flipHand?, flipSide?} | null
  function flipOf(fid, ops) {
    var a = index(ops || liveOps()).by.get(String(fid)), F = {}; (a || []).forEach(function (r) { if (r.path === 'flipHand' || r.path === 'flipSide') { if (r.value) F[r.path] = r.value; else delete F[r.path]; } });
    return Object.keys(F).length ? F : null;
  }
  // the hosts of the openings tied to these fillings (a family change re-cuts them) — paramTouch / touchOf
  function hostsOfFillings(fids, ops) {
    var want = new Set(fids.map(String)), out = [];
    ops.forEach(function (c) { if (c.op_type !== 'GEOM_CUT') return; var C = par(c); if (C.slide && C.slide.fillingFid != null && want.has(String(C.slide.fillingFid)) && C.parent != null && out.indexOf(C.parent) < 0) out.push(C.parent); });
    return out;
  }
  // an insert's yaw in degrees: its placement.rot + every active GEOM_ROTATE on it
  function yawOf(o, ops) {
    var y = +((par(o).placement || {}).rot || 0);
    for (var i = 0; i < ops.length; i++) { var r = ops[i]; if (r.op_type !== 'GEOM_ROTATE') continue; var R = par(r); if (String(R.parent) === String(o.id)) y += +(R.drot != null ? R.drot : (R.deg || 0)); }
    return y;
  }
  // §FAMILY: the world box of an opening tied to a flexed filling (slide.fillingFid) — null when nothing changes or the yaw is oblique
  function familyVoid(P, ops) {
    var s = P.slide; if (!s || s.fillingFid == null || !P.void || !P.void.c1 || !P.void.c2) return null;
    if (P.void.yaw != null) return null;   // §8b: refused at the edit (family-oblique)
    var fam = familyOf(s.fillingFid, ops); if (!fam) return null;
    var door = rowOf(s.fillingFid, ops); if (!door) return null;
    var yaw = yawOf(door, ops), q = Math.round(yaw / 90); if (Math.abs(yaw - q * 90) > 1e-6) return null;
    var dw = fam.w ? fam.w.value - fam.w.mesh.ext : 0, dh = fam.h ? fam.h.value - fam.h.mesh.ext : 0;
    var kw = fam.w ? (fam.w.mesh.k + ((q % 2) + 2) % 2) % 2 : 0;
    var a = P.void.c1, b = P.void.c2, box = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[2], b[2])];
    var nb = FF().flexBox(box, kw, dw, dh);
    return { c1: [nb[0], nb[2], nb[4]], c2: [nb[1], nb[3], nb[5]], kw: kw, dw: dw, dh: dh, pk: fnv(JSON.stringify([fam.w ? fam.w.value : null, fam.h ? fam.h.value : null])) };
  }
  // §FAMILY touch set: a w / h row touches its insert + the host of every opening tied to it (the host solid is re-cut); else its parent
  function paramTouch(o, ops) {
    var P = par(o); if (P.parent == null) return null;
    var t = rowOf(P.parent, ops), out = [P.parent];
    if (t && t.op_type === 'GEOM_INSERT') ops.forEach(function (c) { if (c.op_type !== 'GEOM_CUT') return; var C = par(c); if (C.slide && String(C.slide.fillingFid) === String(P.parent) && C.parent != null && out.indexOf(C.parent) < 0) out.push(C.parent); });
    return out;
  }

  // overrides of one fid: path → {value, id} (the latest active row per path wins)
  function overridesOf(fid, ops) {
    var a = index(ops).by.get(String(fid)), out = {};
    if (a) a.forEach(function (r) { out[r.path] = { value: r.value, id: r.id }; });
    return out;
  }
  // §TYPE: a type's effective definition = its GEOM_TYPE row ⊕ its GEOM_TYPE_OVERRIDE rows (latest per path wins); layers → thickness = Σ layers.
  //   {key, cls, kind, name, params, src: {path: {source:'type'|'type-override', id}}, n (instances), row}
  function typeEffective(key, ops) {
    ops = ops || liveOps();
    var I = index(ops), d = I.defs.get(String(key)); if (!d) return null;
    var D = par(d), params = clone(D.params || {}), src = {}, name = D.name;
    Object.keys(params).forEach(function (p) { src[p] = { source: 'type', id: d.id }; });
    (I.tov.get(String(key)) || []).forEach(function (r) {
      if (r.path === 'name') { name = r.value; src.name = { source: 'type-override', id: r.id }; return; }
      setPath(params, r.path, r.value); src[keys(r.path)[0]] = { source: 'type-override', id: r.id }; src[r.path] = { source: 'type-override', id: r.id };
      if (r.mesh && FAMILY_PATHS.indexOf(r.path) >= 0) { params.flexMesh = params.flexMesh || {}; params.flexMesh[r.path] = r.mesh; }   // §FAMILY-TYPE
    });
    if (Array.isArray(params.layers) && params.layers.length) { params.thickness = sumLayers(params.layers); src.thickness = src.layers || { source: 'type', id: d.id }; }
    return { key: String(key), id: d.id, cls: D.cls, kind: D.kind, name: name, params: params, src: src, n: (I.inst.get(String(key)) || []).length, source: D.source || null };
  }

  // ONE owner (spec §3 + §4): type ⊕ the creating row ⊕ its GEOM_PARAM rows. Returns null for a fid with no active creating row.
  //   {fid, op_type, row (the creating row's parameters), params (effective), src: {path: {source:'row'|'override'|'type'|'type-override', id?}},
  //    overrides: {path:value} (instance GEOM_PARAM), inherited: {path:value} (from the type), type: {key, name, cls, n} | null, digest}
  function effective(fid, ops) {
    ops = ops || liveOps();
    var o = rowOf(fid, ops); if (!o || o.op_type === 'GEOM_PARAM' || TYPE_OPS[o.op_type]) return null;
    return effectiveOf(o, ops);
  }
  function effectiveOf(o, ops) {
    var I = index(ops), row = par(o), ov = overridesOf(o.id, ops), params = clone(row), src = {}, diff = {}, inh = {};
    (WHITELIST[o.op_type] || []).forEach(function (p) { src[p] = { source: 'row' }; });
    var key = I.of.get(String(o.id)), T = key != null && I.defs.has(key) ? typeEffective(key, ops) : null, layered = !!(T && Array.isArray(T.params.layers) && T.params.layers.length);
    if (T) (INHERIT[o.op_type] || []).forEach(function (p) {
      var tv = T.params[p]; if (tv === undefined) return;
      if (getPath(row, p) !== undefined && !(layered && p === 'thickness')) return;                 // the instance row states it: the row wins
      params[p] = clone(tv); inh[p] = tv; var ts = T.src[p] || { source: 'type', id: T.id }; src[p] = { source: ts.source, id: ts.id, key: T.key, name: T.name };
    });
    Object.keys(ov).sort().forEach(function (p) {
      if (layered && p === 'thickness') return;                                                       // a layered type owns thickness (stated precedence exception)
      setPath(params, p, ov[p].value); src[p] = { source: 'override', id: ov[p].id }; diff[p] = ov[p].value;
    });
    // §LEVEL (SPEC_LEVELS_JOINS.md §1.3 — Witness: W-LEVELS): a wall whose top is up to a level takes its height from the levels (level_geom.js
    // topHeight, the one owner of the levels over the log): it differs from the row only after a level edit, so only then is it in the digest
    if (I.topIds && I.topIds.has(String(o.id))) {
      var LG = LGeom(), th = LG ? LG.topHeight(ops, o) : null;
      if (th != null && isFinite(th)) {
        var tl = LG.level(ops, row.top.level); src.height = { source: 'level', key: String(row.top.level), name: tl ? tl.name : null };
        if (Math.abs(th - (+params.height)) > 1e-12) { params.height = th; diff.height = th; }
      }
    }
    // §3b.2 SPLIT: a wall split later ends at the nearest split point along its own row axis (each split was inside the wall as it then stood); its
    // stored chain mitre at that end went to the new piece (the cut end is a butt)
    if (o.op_type === 'GEOM_WALL' && I.splitOf && I.splitOf.has(String(o.id)) && params.axis && params.axis.line) {
      var sp = I.splitOf.get(String(o.id)).reduce(function (a, b) { return b.s < a.s ? b : a; }), Lw = params.axis.line, ux = Lw[1][0] - Lw[0][0], uy = Lw[1][1] - Lw[0][1], lw = Math.hypot(ux, uy);
      if (lw > 0 && sp.s > 0 && sp.s < lw) {
        params.axis = { line: [[Lw[0][0], Lw[0][1]], [Lw[0][0] + ux / lw * sp.s, Lw[0][1] + uy / lw * sp.s]] }; diff.axis = params.axis; src.axis = { source: 'split', id: sp.id };
        if (params.join && params.join.end) { params.join = Object.assign({}, params.join); delete params.join.end; diff.join = params.join; }
      }
    }
    // the digest: everything that differs from the row (inherited + overridden), sorted — the worker key's ':p' suffix
    // W-TYPE-EDIT RED control only (window.__typeKeyDrop): the type's part is left out of the digest → a type edit keeps a stale cache key
    var dropT = typeof window !== 'undefined' && window.__typeKeyDrop === true;
    var dk = Object.keys(diff).concat(dropT ? [] : Object.keys(inh).filter(function (p) { return !(p in diff); })).sort();
    var typeInfo = T ? { key: T.key, name: T.name, cls: T.cls, n: T.n, layered: layered } : (key != null ? { key: key, missing: true } : null);
    return { fid: o.id, op_type: o.op_type, row: row, params: params, src: src, overrides: diff, inherited: inh, type: typeInfo,
      digest: dk.length ? fnv(JSON.stringify(dk.map(function (k) { return [k, params[k] !== undefined ? params[k] : getPath(params, k)]; }))) : '' };
  }

  // a straight drawn wall's thin plan axis (0 = x, 1 = y) at row `beforeId`: its axis direction + Σ GEOM_ROTATE on it before that row,
  // quantised to 90° (the copy-into-wall planner's own rule, bonsai_itemdrag.js); null when oblique or not a straight wall
  function thinAxis(wallOp, ops, beforeId) {
    var P = par(wallOp), ax = P.axis && P.axis.line; if (!ax) return null;
    var yaw = Math.atan2(ax[1][1] - ax[0][1], ax[1][0] - ax[0][0]);
    for (var i = 0; i < ops.length; i++) {
      var o = ops[i]; if (beforeId != null && o.id >= beforeId) break;
      if (o.op_type !== 'GEOM_ROTATE') continue; var R = par(o); if (String(R.parent) !== String(wallOp.id)) continue;
      yaw += (+(R.drot != null ? R.drot : (R.deg || 0))) * Math.PI / 180;
    }
    var q = Math.round(yaw / (Math.PI / 2)); if (Math.abs(yaw - q * Math.PI / 2) > 1e-6) return null;
    var along = ((q % 2) + 2) % 2; return 1 - along;
  }

  // ── the fold's view of a row: resolved parameters (+ _pk) for an edited or TYPED leaf, the thin axis for a through-host cut on such a wall ──
  function shaped(I, fid) { var k = String(fid); return I.by.has(k) || (I.of.has(k) && I.defs.has(I.of.get(k))) || (I.topIds && I.topIds.has(k)) || (I.splitOf && I.splitOf.has(k)); }
  function resolve(o, ops) {
    var I = index(ops); if ((!I.size && !I.typed && !I.topBound && !I.splits) || !o) return o;
    if (o.op_type === 'GEOM_INSERT') {   // §FAMILY: the fold reads parameters.flex = {w, h} (bonsai_library.js foldInsert)
      var fam = (I.by.has(String(o.id)) || I.of.has(String(o.id))) ? familyOf(o.id, ops) : null, rl = (I.by.has(String(o.id)) || I.of.has(String(o.id))) ? ruleFor(o.id, ops) : null, fl = flipOf(o.id, ops); if (!fam && !rl && !fl) return o;
      fam = fam || {};
      var IP = clone(par(o)); IP.flex = { w: fam.w ? fam.w.value : null, h: fam.h ? fam.h.value : null };
      if (rl) IP.flex.rule = rl;   // §2.2: the switched SPAN band / count strategy (the fold re-derives the plan with it)
      IP._pk = fnv(JSON.stringify(rl ? [IP.flex.w, IP.flex.h, rl] : [IP.flex.w, IP.flex.h]));
      if (fl) { IP.flip = fl; IP._pk = fnv(IP._pk + JSON.stringify(fl)); }   // §FLIP: foldInsert mirrors the shape
      return Object.assign({}, o, { parameters: IP });
    }
    if (o.op_type === 'GEOM_CUT' && (I.size || I.typed)) {   // §FAMILY (+ §0.2: a door sized by its TYPE — W-FAMILY-TYPE T3 found the hole stayed when only a type row sized it): an opening tied to a flexed filling follows it (the same map, world box); _pk re-keys its host
      var CP = par(o), fv = familyVoid(CP, ops);
      if (fv) {
        var nv = Object.assign({}, CP.void, { c1: fv.c1, c2: fv.c2 }), o2 = Object.assign({}, o, { parameters: Object.assign({}, CP, { void: nv, _pk: fv.pk }) });
        var r2 = resolveThrough(o2, ops, I); return r2 || o2;
      }
    }
    if (WHITELIST[o.op_type] && shaped(I, o.id)) {
      var e = effectiveOf(o, ops), p = e.params; p._pk = e.digest;
      return Object.assign({}, o, { parameters: p });
    }
    if (o.op_type === 'GEOM_CUT') { var rt = resolveThrough(o, ops, I); if (rt) return rt; }
    return o;
  }
  function resolveThrough(o, ops, I) {
    {
      var P = par(o);
      if (P.void && P.void.through === 'host' && shaped(I, P.parent)) {
        var host = rowOf(P.parent, ops); if (!host || host.op_type !== 'GEOM_WALL') return o;
        if (P.void.band) {   // §8b (SPEC_DAGEVU_SLIDE.md): a curved wall: the turned box re-cut through the band as it is now
          var hp = effectiveOf(host, ops).params, rr = window.WallGeom.radii(+hp.axis.arc.r, +hp.thickness, hp.justify), bv = window.CutMove.bandVoid(P.void, rr.ri, rr.ro);
          return bv ? Object.assign({}, o, { parameters: Object.assign({}, P, { void: bv }) }) : o;
        }
        var k = thinAxis(host, ops, o.id);
        if (k == null) { console.warn(TAG + '-THROUGH cut=' + o.id + ' host=' + P.parent + ' oblique at the cut: its box is kept (no thin axis)'); return o; }
        return Object.assign({}, o, { parameters: Object.assign({}, P, { void: Object.assign({}, P.void, { k: k }) }) });
      }
    }
    return o;
  }
  // every row the fold / writer sees: GEOM_PARAM and type rows dropped (folded INTO their leaf / definitions, never a solid), the rest resolved
  function resolveAll(ops) {
    var I = index(ops);
    if (!I.rows && !I.typeRows && !I.topBound && !I.splits) return ops;
    var out = []; for (var i = 0; i < ops.length; i++) { var o = ops[i]; if (o.op_type === 'GEOM_PARAM' || TYPE_OPS[o.op_type]) continue; out.push((I.size || I.typed || I.topBound || I.splits) ? resolve(o, ops) : o); }
    return out;
  }
  // §TYPE touch set (SPEC_INCREMENTAL_FOLD §3.1): the fids a type row re-derives. null = cannot read it (→ the full replay).
  //   GEOM_TYPE / GEOM_TYPE_OVERRIDE → every instance of that key · GEOM_RETYPE → its parent. W-TYPE-EDIT RED control: window.__typeTouchDrop =
  //   'first' (every instance but the first dropped, spec T5) | 'all' (none).
  function touchOf(o, ops) {
    var P = par(o);
    if (o.op_type === 'GEOM_RETYPE') return P.parent != null ? [P.parent].concat(hostsOfFillings([P.parent], ops)) : null;   // §FAMILY-TYPE: + the hosts of its openings
    var key = o.op_type === 'GEOM_TYPE' ? String(o.id) : (P.parent != null ? String(P.parent) : null); if (key == null) return null;
    var l = (index(ops).inst.get(key) || []).map(function (f) { return isNaN(+f) ? f : +f; });
    var drop = typeof window !== 'undefined' ? window.__typeTouchDrop : null;
    if (o.op_type === 'GEOM_TYPE_OVERRIDE' && drop === 'first') l = l.slice(0, 1); else if (o.op_type === 'GEOM_TYPE_OVERRIDE' && drop === 'all') l = [];
    return l.concat(hostsOfFillings(l, ops).filter(function (h) { return l.indexOf(h) < 0; }));   // §FAMILY-TYPE: component instances re-cut their hosts
  }

  // ── the Properties panel's rows: each editable value with its SOURCE (row / override #id); null = this element has none ──
  function fmt(v) { return typeof v === 'number' ? (Math.round(v * 1e6) / 1e6).toString() : String(v); }
  function rows(fid, ops) {
    ops = ops || liveOps();
    var io = rowOf(fid, ops);
    if (io && io.op_type === 'GEOM_INSERT') {   // §FAMILY: an insert's w / h with their source (mesh = its own measured size)
      var pl = familyPlanOf(io); if (!pl.ok) return null;
      var fam = familyOf(fid, ops) || {}, out = FAMILY_PATHS.filter(function (p) { return pl.plan.axes[p].ok; }).map(function (p) {
        var f = fam[p]; return { path: p, label: LABEL[p], value: fmt(f ? f.value : Math.round(pl.plan.axes[p].ext * 1e6) / 1e6), source: !f ? 'mesh' : f.from === 'override' ? 'override #' + f.id : f.from === 'type-override' ? 'type override #' + f.id : 'type ' + f.name };
      });
      return out.length ? out : null;
    }
    var e = effective(fid, ops); if (!e || !WHITELIST[e.op_type]) return null;
    var list = WHITELIST[e.op_type].filter(function (p) { return getPath(e.params, p) !== undefined || p === 'justify'; }).map(function (p) {
      var v = getPath(e.params, p); if (p === 'justify' && v == null) v = 'centre';
      var s = e.src[p] || { source: 'row' };
      return { path: p, label: LABEL[p] || p, value: fmt(v), source: srcText(s) };
    });
    // §LEVEL (SPEC_LEVELS_JOINS.md §1.1): the level it stands on and, for a wall, what its top is up to (read-only lines: edit the level)
    var LG = LGeom();
    if (LG && (e.row.level != null || (e.row.top && e.row.top.level != null))) {
      var nm = function (key) { var L = LG.level(ops, key); return L ? L.name + ' (z ' + fmt(L.z) + ')' : '#' + key + ' (not active)'; };
      if (e.row.level != null) list.push({ path: 'level', label: 'Level', value: nm(e.row.level), source: 'row' });
      if (e.row.top && e.row.top.level != null) list.push({ path: 'top', label: 'Top', value: 'up to ' + nm(e.row.top.level) + (e.row.top.offset ? ' + ' + fmt(e.row.top.offset) : ''), source: 'row' });
    }
    return list;
  }
  // §TYPE: 'row' | 'override #id' (instance GEOM_PARAM) | 'type <name>' | 'type override #id' (an Edit type row)
  function srcText(s) { return s.source === 'override' ? 'override #' + s.id : s.source === 'type' ? 'type ' + (s.name || '#' + s.key) : s.source === 'type-override' ? 'type override #' + s.id : s.source === 'level' ? 'up to level ' + (s.name || '#' + s.key) : 'row'; }
  // §TYPE: what the panel says of an element's type — null when it has none
  function typeOf(fid, ops) {
    ops = ops || liveOps(); var I = index(ops), key = I.of.get(String(fid)); if (key == null) return null;
    var T = typeEffective(key, ops); if (!T) return { key: key, missing: true };
    return { key: T.key, name: T.name, cls: T.cls, n: T.n, layers: T.params.layers || null, thickness: T.params.thickness, height: T.params.height, src: T.src };
  }
  // §TYPE: the types of this model a creating op type can take (the Wall tool's list, the Change type list)
  //   fids (§FAMILY-TYPE): for GEOM_INSERTs only the component types of the selection's own mesh are offered
  function typesFor(opType, ops, fids) {
    ops = ops || liveOps(); var I = index(ops), out = [];
    var meshes = opType === 'GEOM_INSERT' && fids ? new Set(fids.map(function (f) { var o = rowOf(f, ops); return o ? String(par(o).realGeomHash) : ''; })) : null;
    I.defs.forEach(function (d, key) { var D = par(d), C = TYPE_CLS[D.cls]; if (!opType || (C && C.ops.indexOf(opType) >= 0)) {
      if (C && C.component && (!meshes || meshes.size !== 1 || !meshes.has(String((D.params || {}).realGeomHash)))) return;
      var T = typeEffective(key, ops); out.push({ key: key, name: T.name, cls: T.cls, n: T.n, thickness: T.params.thickness != null ? T.params.thickness : T.params.w, height: T.params.height != null ? T.params.height : T.params.h, layers: T.params.layers || null }); } });
    return out;
  }

  // ── typed input → {path, value} ──
  function parseTyped(text, opType) {
    var m = /^\s*([A-Za-z_.]+)\s*=\s*(\S+)\s*$/.exec(String(text || ''));
    if (!m) return { reason: 'malformed', why: 'type name=value, e.g. h=3.2, t=0.25, z=0.1, j=left' };
    var al = opType === 'GEOM_INSERT' ? FAMILY_ALIAS : (ALIAS[opType] || {}), path = al[m[1].toLowerCase()] || (WHITELIST[opType] && WHITELIST[opType].indexOf(m[1]) >= 0 ? m[1] : null);
    if (!path && opType === 'GEOM_INSERT') return { reason: 'target-crafted', why: '"' + m[1] + '" is not a parameter of an inserted component (w= and h= only: its overall width and height)' };
    if (FAMILY_PATHS.indexOf(path) >= 0 && opType === 'GEOM_INSERT') { var fv = Number(m[2]); return isFinite(fv) ? { path: path, value: fv } : { reason: 'value-out-of-range', why: path + ' must be a number (typed ' + m[2] + ')', path: path }; }
    if (!path) return { reason: 'path-not-editable', why: '"' + m[1] + '" is not an editable dimension of a ' + String(opType).replace(/^GEOM_/, '').toLowerCase() + (WHITELIST[opType] ? ' (editable: ' + WHITELIST[opType].join(', ') + ')' : '') };
    var raw = m[2], value;
    if (path === 'justify') { value = JUSTIFY[raw.toLowerCase()]; if (!value) return { reason: 'value-out-of-range', why: 'justify is centre, left or right (typed ' + raw + ')', path: path }; }
    else if (NUMERIC[path]) { value = Number(raw); if (!isFinite(value)) return { reason: 'value-out-of-range', why: path + ' must be a number (typed ' + raw + ')', path: path }; }
    else value = raw;
    return { path: path, value: value };
  }

  // ── browser only below: the refusals that need the scene (spec §3 table), then ONE signed row ──────────────────────────────────────
  function refuse(reason, why, extra) { return Object.assign({ ok: false, reason: reason, why: why }, extra || {}); }
  function aabb(m) { if (!m || !m.geometry) return null; m.geometry.computeBoundingBox(); var b = m.geometry.boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; }
  // check(fid, path, value) → {ok:true, cur, next, eff} | {ok:false, reason, why}. Reads the live op-log, the scene and (for heights / thickness
  // with openings) the worker's own fold placements (Bonsai.queryFeatures xf) — never a re-derived transform.
  // opt (§TYPE, an Edit type / Change type checked on each instance it moves): {ops, via:'type', next (the instance's new effective parameters)} —
  // the per-instance refusals only (the instance-level path checks: whitelist, value-unchanged, layered-thickness are the type gesture's own)
  async function check(fid, path, value, opt) {
    opt = opt || {};
    var B = window.Bonsai, ops = opt.ops || liveOps(), o = rowOf(fid, ops), viaType = opt.via === 'type' || opt.via === 'level';
    if (!o) return refuse('no-target', 'element #' + fid + ' is not an active element of this model');
    if (o.op_type === 'GEOM_INSERT') return checkFamily(fid, o, path, value, ops, opt);
    if (!WHITELIST[o.op_type] || WHITELIST[o.op_type].indexOf(path) < 0)
      return refuse('path-not-editable', '"' + path + '" is not an editable dimension of ' + o.op_type + (WHITELIST[o.op_type] ? ' (editable: ' + WHITELIST[o.op_type].join(', ') + ')' : ' (it has none)'));
    if (path === 'justify' ? !JUSTIFY[String(value).toLowerCase()] : (NUMERIC[path] && !isFinite(value))) return refuse('value-out-of-range', path + ' = ' + value + ' is not a value it can take');
    // §LEVEL (SPEC_LEVELS_JOINS.md §1.4): an element on a level takes its base from the level, a wall up to a level its height
    if (!opt.via) { var RP = par(o);
      if (path === 'base.z' && RP.level != null) return refuse('level-bound', '#' + fid + ' stands on level #' + RP.level + ': its base follows the level — change the level\'s height (z= in the level field) instead');
      if (path === 'height' && RP.top && RP.top.level != null) return refuse('level-bound', 'the top of #' + fid + ' is up to level #' + RP.top.level + ': its height follows the levels — change that level instead'); }
    if (POSITIVE[path] && !(+value > 0)) return refuse('value-out-of-range', path + ' must be > 0 (typed ' + value + ')');
    var e = effectiveOf(o, ops), cur = getPath(e.params, path); if (path === 'justify' && cur == null) cur = 'centre'; if (path === 'outline' && cur == null) cur = 0;
    if (path === 'justify') value = JUSTIFY[String(value).toLowerCase()];
    if (!viaType && (cur === value || (typeof cur === 'number' && typeof value === 'number' && Math.abs(cur - value) < 1e-12))) return refuse('value-unchanged', path + ' is already ' + fmt(cur));
    if (!viaType && e.params.layers && path === 'thickness') return refuse('layered-thickness', 'the type of #' + fid + (e.type && e.type.name ? ' ("' + e.type.name + '")' : '') + ' has layers: thickness = Σ layers — edit a layer on the TYPE (e.g. layer1=0.12 in the type field)');
    var next = opt.next ? clone(opt.next) : clone(e.params); if (!opt.next) setPath(next, path, value);
    var WG = null;
    if (o.op_type === 'GEOM_WALL') {
      WG = await B.wallGeom();
      var bad = WG.validate(Object.assign({}, next, { _typed: true }));
      if (bad) return refuse('value-out-of-range', bad.reason + ': ' + bad.why);
    }
    if (o.op_type === 'GEOM_STAIR') { await B.wallGeom(); var badS = window.StairGeom.checkStair(next); if (badS) return refuse(badS.reason, badS.why); }
    if (o.op_type === 'GEOM_COLUMN' || o.op_type === 'GEOM_BEAM') { await B.wallGeom(); var badC = window.SectionGeom[o.op_type === 'GEOM_BEAM' ? 'checkBeam' : 'checkColumn'](next); if (badC) return refuse(badC.reason, badC.why); }
    if (o.op_type === 'GEOM_SLAB' || o.op_type === 'GEOM_ROOF') {   // §2c: the outline's own refusals, the tool's rule (roof_geom.js)
      WG = await B.wallGeom();
      var RG = window.RoofGeom, bad3 = o.op_type === 'GEOM_ROOF' ? RG.checkRoof(next) : RG.checkSlab(next);
      if (bad3) return refuse(bad3.reason, bad3.why);
    }
    // openings in this element: its active cuts, and its fillings (each cut's tied filling + what rides it in the ONE relation index)
    var cuts = opt.cutsOf ? (opt.cutsOf.get(String(fid)) || []) : ops.filter(function (c) { return c.op_type === 'GEOM_CUT' && String(par(c).parent) === String(fid); });
    var fills = new Set();
    cuts.forEach(function (c) { var s = par(c).slide; if (s && s.fillingFid != null && rowOf(s.fillingFid, ops)) fills.add(String(s.fillingFid)); });
    try { (B.relations && B.relations.rideClosure ? B.relations.rideClosure(fid) : []).forEach(function (k) { if (rowOf(k, ops)) fills.add(String(k)); }); } catch (err) { /* no relation index on this page */ }
    var thick = path === 'thickness' || path === 'justify';
    if (thick) {
      var fixed = cuts.filter(function (c) { var v = par(c).void; return !(v && v.through === 'host'); });
      if (fixed.length) return refuse('thickness-fixed-cut', '#' + fid + ' has cut #' + fixed.map(function (c) { return c.id; }).join(',#') + ' made as a fixed box (not through its host): a ' + path + ' change would stop it going through — re-cut it, or keep the ' + path);
    }
    if (path === 'base.z' && (cuts.length || fills.size)) return refuse('base-z-with-openings', '#' + fid + ' holds ' + cuts.length + ' opening(s) / ' + fills.size + ' filling(s): its holes would stay behind — use Move, which carries them');
    var needXf = (path === 'height' || path === 'depth') ? (cuts.length || fills.size) : path === 'outline' ? cuts.length : (thick && fills.size);
    var q = null;
    if (needXf && B.queryFeatures) { try { q = await B.queryFeatures([fid], { xf: true }); } catch (err) { q = null; } }
    var xf = q && q.xf ? q.xf[String(fid)] : null;
    if ((path === 'height' || path === 'depth') && (cuts.length || fills.size)) {
      var bb = aabb(B.meshFor(fid)); if (!bb) return refuse('no-target', '#' + fid + ' has no mesh on screen to measure its base');
      var top = bb[2] + (+value), hi = -Infinity, who = null;
      var CM = window.CutMove, net = CM ? CM.netOverrides(ops) : null;
      cuts.forEach(function (c) {
        var P = par(c), v = net && net.byCut[String(c.id)] ? CM.applyOverrides(P.void, net.byCut[String(c.id)]) : P.void, at = q && q.cutAt ? q.cutAt[String(c.id)] : null;
        var z = Math.max(v.c1[2], v.c2[2]) + ((xf && at) ? (xf.tz - at.tz) : 0); if (z > hi) { hi = z; who = 'cut #' + c.id; } });
      fills.forEach(function (f) { var b = aabb(B.meshFor(+f) || B.meshFor(f)); if (b && b[5] > hi) { hi = b[5]; who = 'filling #' + f; } });
      if (top < hi - 1e-6) return refuse('opening-above-top', 'the new top z = ' + top.toFixed(3) + ' is below ' + who + ' (top z = ' + hi.toFixed(3) + ')');
    }
    if (path === 'outline' && cuts.length) {   // §2c: a hole that lies in the slab now must still lie in it
      var pts2 = function (P) { return (P.boundary || P.footprint).points; }, plc = function (r) { return r.map(function (p) { return WG.place(xf, p); }); }, r2 = plc(window.RoofGeom.outlineRing(pts2(next), next.outline)), r1b = plc(window.RoofGeom.outlineRing(pts2(e.params), e.params.outline));
      var out = cuts.filter(function (c) {
        var v = par(c).void, at = q && q.cutAt ? q.cutAt[String(c.id)] : null, dx = xf && at ? xf.tx - at.tx : 0, dy = xf && at ? xf.ty - at.ty : 0; if (!v || !v.c1 || !v.c2) return false;
        var bx = [[v.c1[0] + dx, v.c1[1] + dy], [v.c2[0] + dx, v.c1[1] + dy], [v.c2[0] + dx, v.c2[1] + dy], [v.c1[0] + dx, v.c2[1] + dy]];
        return window.RoofGeom.ringHolds(r1b, bx) && !window.RoofGeom.ringHolds(r2, bx);
      });
      if (out.length) return refuse('opening-outside', 'the hole of cut #' + out.map(function (c) { return c.id; }).join(',#') + ' would no longer lie inside #' + fid);
    }
    if (thick && fills.size && WG && next.axis && next.axis.line) {
      // a filling must not stick out of its wall further than it did: its protrusion past the band along the thin axis, old band vs new
      var k = thinAxis(o, ops, null);
      if (k != null) {
        var band = function (P) { var r = WG.footprint(P).ring.map(function (p) { return WG.place(xf, p); }), lo = Infinity, h2 = -Infinity; r.forEach(function (p) { lo = Math.min(lo, p[k]); h2 = Math.max(h2, p[k]); }); return [lo, h2]; };
        var b0 = band(e.params), b1 = band(next), worst = null;
        fills.forEach(function (f) {
          var b = aabb(B.meshFor(+f) || B.meshFor(f)); if (!b) return;
          var lo = b[k], h3 = b[3 + k], pr = function (bd) { return Math.max(0, bd[0] - lo) + Math.max(0, h3 - bd[1]); };
          if (pr(b1) > pr(b0) + 1e-6 && (!worst || pr(b1) > worst.p)) worst = { f: f, p: pr(b1), was: pr(b0) };
        });
        if (worst) return refuse('filling-outside-host', 'filling #' + worst.f + ' would stick ' + worst.p.toFixed(3) + ' m out of the wall (was ' + worst.was.toFixed(3) + ' m): the wall is too thin for it');
      }
    }
    if (thick && WG && next.axis && next.axis.arc && cuts.length) {   // §8b: the same two rules on a curved wall: the holes still go through, no filling sticks out further
      var r0 = WG.radii(+e.params.axis.arc.r, +e.params.thickness, e.params.justify), r1 = WG.radii(+next.axis.arc.r, +next.thickness, next.justify), J = B.wallJoins ? B.wallJoins(ops) : null, pl = J && J.place[fid], bad2 = null;
      if (cuts.some(function (c) { var b = par(c).void.band; return b && !(r1.ri > b.x); })) return refuse('thickness-fixed-cut', '#' + fid + ' would have an inner radius smaller than half of an opening in it');
      if (pl) { var cc = WG.mapPt(pl, [e.params.axis.arc.cx, e.params.axis.arc.cy]);
        fills.forEach(function (f) { var m = B.meshFor(+f) || B.meshFor(f), bx = aabb(m); if (!bx) return; var u = [(bx[0] + bx[3]) / 2 - cc[0], (bx[1] + bx[4]) / 2 - cc[1]], l = Math.hypot(u[0], u[1]) || 1, pa = m.geometry.attributes.position, lo = Infinity, h4 = -Infinity;
          for (var i = 0; i < pa.count; i++) { var q = ((pa.getX(i) - cc[0]) * u[0] + (pa.getY(i) - cc[1]) * u[1]) / l; if (q < lo) lo = q; if (q > h4) h4 = q; }
          var pr = function (r) { return Math.max(0, r.ri - lo) + Math.max(0, h4 - r.ro); }; if (pr(r1) > pr(r0) + 1e-6 && (!bad2 || pr(r1) > bad2.p)) bad2 = { f: f, p: pr(r1), was: pr(r0) }; }); }
      if (bad2) return refuse('filling-outside-host', 'filling #' + bad2.f + ' would stick ' + bad2.p.toFixed(3) + ' m out of the wall (was ' + bad2.was.toFixed(3) + ' m): the wall is too thin for it');
    }
    return { ok: true, cur: cur, next: next, eff: e, path: path, value: value, cuts: cuts.length, fillings: fills.size };
  }

  // §FAMILY: the plan of an insert's registered real mesh (family_flex.js, memoised per mesh hash) | {reason, why}
  function familyPlanOf(o, ops, raw) {
    var P = par(o), B = typeof window !== 'undefined' ? window.Bonsai : null;
    if (!P.realGeomHash || P.anchorOnly) return refuse('target-crafted', '#' + o.id + ' has no real mesh of its own to take parameters from (swap its type instead)');
    var e = B && B.library && B.library.realGeometryEntry ? B.library.realGeometryEntry(P.realGeomHash) : null;
    if (!e) return refuse('target-crafted', '#' + o.id + ': its real mesh is not loaded on this page');
    var plan = FF().planFor(P.realGeomHash, e.v, e.f), rule = raw ? null : ruleFor(o.id, ops || liveOps());
    if (rule) { var wr = FF().withRule(plan, rule); if (wr.error) return refuse(wr.error, wr.why); plan = wr; }
    return { ok: true, plan: plan, hash: P.realGeomHash, rule: rule };
  }
  // ── §2.2 THE YELLOW LADDER's switches (SPEC_PARAMETRIC_FAMILY.md §2.2 — Witness: W-FAMILY-YELLOW): which band holds the SPAN, which strategy counts a run ──
  //   rows: GEOM_TYPE_OVERRIDE {parent: typeKey, path: 'rule.w.band' | 'rule.w.count' | 'rule.h.…', value} on a typed component (every element of the type
  //   follows), GEOM_PARAM {parent: fid, path, value} on an untyped one; value null = back to the default. Precedence §0.2's (type < override < instance).
  var RULE_PATHS = ['rule.w.band', 'rule.w.count', 'rule.h.band', 'rule.h.count'], COUNT_MODES = { pitch: 1, fixed: 1, maxgap: 1 };
  function chosenOf(fid, ops) {
    var I = index(ops), out = {}, key = I.of.get(String(fid));
    if (key != null && I.defs.has(key)) { var T = typeEffective(key, ops); if (T && T.kind === 'component') RULE_PATHS.forEach(function (p) { var v = getPath(T.params, p); if (v != null) out[p] = v; }); }
    (I.by.get(String(fid)) || []).forEach(function (r) { if (RULE_PATHS.indexOf(r.path) < 0) return; if (r.value == null) delete out[r.path]; else out[r.path] = r.value; });
    return out;
  }
  var _conv = null;   // the loaded conventions (family_conventions.json through FamilyLadder.loadConventions), null until the ladder is loaded
  function ruleFor(fid, ops) {
    var ch = chosenOf(fid, ops); if (!Object.keys(ch).length) return null;
    var o = rowOf(fid, ops), cls = o ? par(o).ifc_class : null, FLd = typeof window !== 'undefined' ? window.FamilyLadder : (function () { try { return require('./family_ladder.js'); } catch (e) { return null; } })();
    if (FLd) return FLd.ruleOf(ch, null, _conv, cls);
    var out = {}; Object.keys(ch).forEach(function (p) { var k = p.split('.'); out[k[1]] = out[k[1]] || {}; out[k[1]][k[2]] = ch[p]; }); return out;   // before the ladder loads (a fold): band / count only
  }
  // the ladder's lazy parts (browser): family_ladder.js, the 2D register dxf2prep.js (Defaults), family_conventions.json
  var _ladP = null;
  function ladderLib() {
    if (typeof window === 'undefined') { _conv = _conv || require('./family_ladder.js').loadConventions(require('./family_conventions.json')); return Promise.resolve(require('./family_ladder.js')); }
    if (window.FamilyLadder && _conv) return Promise.resolve(window.FamilyLadder);
    if (_ladP) return _ladP;
    var base = (document.currentScript && document.currentScript.src) || location.href;
    var tag = function (have, src) { return have ? Promise.resolve() : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = new URL(src, base).href; s.onload = res; s.onerror = function () { rej(new Error('load failed ' + src)); }; document.head.appendChild(s); }); };
    _ladP = tag(window.Dxf2Prep, 'dxf2prep.js').then(function () { return tag(window.FamilyLadder, 'family_ladder.js'); })
      .then(function () { return fetch(new URL('family_conventions.json', base).href).then(function (r) { return r.json(); }); })
      .then(function (j) { _conv = window.FamilyLadder.loadConventions(j); _conv.refused.forEach(function (x) { console.log('§FAMILY-CONVENTION refused row=' + x.id + ' why=' + x.why); });
        console.log('§FAMILY-CONVENTION loaded rows=' + _conv.rows.length + ' refused=' + _conv.refused.length); return window.FamilyLadder; })
      .catch(function (e) { _ladP = null; throw e; });
    return _ladP;
  }
  // the page's siblings of an insert: other inserts of the opened model of the same design (class + the name's text before ':'), another mesh
  function siblingsOf(fid, ops, nameOf) {
    var o = rowOf(fid, ops); if (!o || !nameOf) return [];
    var P = par(o), me = nameOf(fid); if (!me) return [];
    var FLd = window.FamilyLadder, key = FLd.designKey(P.ifc_class, me), seen = {}, out = []; seen[P.realGeomHash] = 1;
    ops.forEach(function (x) { if (x.op_type !== 'GEOM_INSERT') return; var X = par(x); if (!X.realGeomHash || seen[X.realGeomHash] || X.ifc_class !== P.ifc_class) return;
      var nm = nameOf(x.id); if (!nm || FLd.designKey(X.ifc_class, nm) !== key) return; var pl = familyPlanOf(x, ops, true); if (!pl.ok) return; seen[X.realGeomHash] = 1; out.push({ hash: X.realGeomHash, plan: pl.plan }); });
    return out;
  }
  // familyRules(fid, onReady, nameOf) → the ladder of a placed component ({rules, rows, log}) | null while its parts load (onReady fires once they have)
  var _ladMemo = { ops: null, fid: null, out: null };
  function familyRules(fid, onReady, nameOf) {
    var ops = liveOps(), o = rowOf(fid, ops); if (!o || o.op_type !== 'GEOM_INSERT') return null;
    if (typeof window !== 'undefined' && !(window.FamilyLadder && _conv)) { ladderLib().then(function () { if (onReady) onReady(); }, function (e) { console.warn('§FAMILY-RULE load fail ' + (e && e.message)); }); return null; }
    if (_ladMemo.ops === ops && _ladMemo.fid === fid) return _ladMemo.out;
    var pl = familyPlanOf(o, ops); if (!pl.ok) return null;
    var P = par(o), L = window.FamilyLadder.ladder(pl.plan, { cls: P.ifc_class, hash: P.realGeomHash, siblings: siblingsOf(fid, ops, nameOf), conventions: _conv, chosen: chosenOf(fid, ops) });
    L.log.forEach(function (l) { console.log(l.replace('§FAMILY-RULE hash=', '§FAMILY-RULE fid=' + fid + ' hash=')); });
    _ladMemo = { ops: ops, fid: fid, out: L }; return L;
  }
  // commitRule(fid, path, value, ui): ONE row (type override on a typed component, else GEOM_PARAM) — checked: a band must be a candidate of the axis,
  // maxgap needs a convention row for the class, the part's current size must still pass with the new rule
  async function commitRule(fid, path, value, ui) {
    ui = ui || {};
    var B = window.Bonsai, ops = liveOps(), o = rowOf(fid, ops), no = function (r, w) { console.log('§PARAM-REFUSE reason=' + r + ' fid=' + fid + ' path=' + path + ' value=' + JSON.stringify(value) + ' why=' + w + ' (nothing committed)'); if (ui.setStat) ui.setStat('⛔ ' + w); if (ui.toast) ui.toast('⛔ ' + w, 'error'); return { ok: false, reason: r, why: w }; };
    if (!o || o.op_type !== 'GEOM_INSERT' || RULE_PATHS.indexOf(path) < 0) return no('path-not-editable', path + ' is not a resize rule of #' + fid);
    await ladderLib();
    var cur = chosenOf(fid, ops), next = Object.assign({}, cur); if (value == null) delete next[path]; else next[path] = value;
    if (JSON.stringify(cur[path]) === JSON.stringify(value)) return no('rule-unchanged', path + ' is already ' + JSON.stringify(value));
    if (/count$/.test(path) && value != null && !COUNT_MODES[value]) return no('rule-not-a-candidate', 'a count is kept by pitch, fixed or maxgap');
    var cls = par(o).ifc_class, rule = window.FamilyLadder.ruleOf(next, null, _conv, cls);
    if (/count$/.test(path) && value === 'maxgap' && !window.FamilyLadder.conventionFor(_conv, cls, 'count.maxgap')) return no('rule-no-convention', 'no cited convention gives a max gap for ' + cls);
    var raw = familyPlanOf(o, ops, true); if (!raw.ok) return no(raw.reason, raw.why);
    var wr = rule ? FF().withRule(raw.plan, rule) : raw.plan; if (wr.error) return no(wr.error, wr.why);
    var fam = familyOf(fid, ops) || {};
    for (var r in fam) { var bad = FF().check(wr, r, fam[r].value); if (bad) return no(bad.reason, 'with this rule ' + bad.why); }
    var I = index(ops), key = I.of.get(String(fid)), T = key != null && I.defs.has(key) ? typeEffective(key, ops) : null, row;
    if (T && T.kind === 'component') row = { op_type: 'GEOM_TYPE_OVERRIDE', parameters: { parent: +key || key, path: path, value: value } };
    else row = { op_type: 'GEOM_PARAM', parameters: { parent: fid, path: path, value: value } };
    var t0 = performance.now(), res = await B.oplog.commit(row, {});
    console.log('§FAMILY-RULE-SWITCH row=' + res.id + ' ' + row.op_type + ' ' + (T ? 'type=#' + key + ' "' + T.name + '" (' + T.n + ' element' + (T.n === 1 ? '' : 's') + ')' : 'fid=' + fid) + ' ' + path + '=' + JSON.stringify(value) + ' ms=' + Math.round(performance.now() - t0) + ' verify=' + res.verify);
    if (FF().bomOf) { var sz = {}; Object.keys(fam).forEach(function (r) { sz[r] = fam[r].value; }); console.log(FF().bomLine(FF().bomOf(wr, sz), 'fid ' + fid)); }
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat('rule ' + path + ' of #' + fid + ' → ' + JSON.stringify(value) + (T ? ' (type "' + T.name + '": every element of it follows)' : '') + ' (one signed row, Ctrl+Z undoes it)');
    return { ok: true, row: res.id, op_type: row.op_type };
  }
  function boxOfVoid(v) { var a = v.c1, b = v.c2; return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[2], b[2])]; }
  function boxOverlap(a, b, e) { return a[0] < b[1] - e && b[0] < a[1] - e && a[2] < b[3] - e && b[2] < a[3] - e && a[4] < b[5] - e && b[4] < a[5] - e; }
  // §FAMILY check (spec §0.1 refusals): the rule's own (no-plane / oblique-band / too-small), then the opening's (oblique, baked, cut-edited, misfit,
  // off-wall, overlaps-opening, opening-above-top). ok → {ok, cur, value, path, mesh: {k, ext, s}, cuts, plan}
  //   opt (§0.2, a type edit / retype checked per door): {via:'type', probe: the ops with the type row appended} — the size the door WILL have
  async function checkFamily(fid, o, path, value, ops, opt) {
    opt = opt || {};
    var B = window.Bonsai, F = FF();
    if (FAMILY_PATHS.indexOf(path) < 0) return refuse('target-crafted', '#' + fid + ' is an inserted component: only its overall w= and h= are parameters (a crafted object is never stretched)');
    if (!F) return refuse('target-crafted', 'family_flex.js is not loaded');
    var pl = familyPlanOf(o); if (!pl.ok) return pl;
    var plan = pl.plan, ax = plan.axes[path];
    var bad = F.check(plan, path, +value); if (bad) return refuse(bad.reason, bad.why);
    value = +value;
    var fam = familyOf(fid, ops) || {}, cur = fam[path] ? fam[path].value : ax.ext;
    if (opt.via !== 'type' && Math.abs(cur - value) < 1e-9) return refuse('value-unchanged', path + ' is already ' + fmt(cur));
    var P = par(o); if (P.placement && (P.placement.rotX || P.placement.rotY)) return refuse('family-oblique', '#' + fid + ' is tilted: its opening is a world box and cannot follow');
    var yaw = yawOf(o, ops), q = Math.round(yaw / 90); if (Math.abs(yaw - q * 90) > 1e-6) return refuse('family-oblique', '#' + fid + ' turns ' + fmt(yaw) + '°: its opening is a world box and follows only at multiples of 90°');
    var cuts = ops.filter(function (c) { if (c.op_type !== 'GEOM_CUT') return false; var C = par(c); return C.slide && String(C.slide.fillingFid) === String(fid); });
    if (cuts.some(function (c) { return par(c).void && par(c).void.yaw != null; })) return refuse('family-oblique', '#' + fid + ' stands in a curved wall: its turned opening does not follow a size edit');
    var host = null; try { host = B.relations && B.relations.hostOf ? B.relations.hostOf(fid) : null; } catch (e) { host = null; }
    if (!cuts.length && host != null) return refuse('family-opening-baked', '#' + fid + ' fills #' + host + ' through an opening baked into that host (no opening row): the hole would stay behind');
    var resized = cuts.filter(function (c) { return ops.some(function (r) { return r.op_type === 'GEOM_CUT_RESIZE' && String(par(r).cutId) === String(c.id); }); });
    if (resized.length) return refuse('family-cut-edited', 'the opening #' + resized[0].id + ' of #' + fid + ' was resized by hand: resize the door or the opening, not both');
    var mesh = { k: ax.k, ext: ax.ext, s: ax.s - ax.mn };
    if (cuts.length) {
      var db = aabb(B.meshFor(fid)); if (!db) return refuse('no-target', '#' + fid + ' has no mesh on screen to measure');
      var CM = window.CutMove, net = CM ? CM.netOverrides(ops) : null;
      var probe = opt.probe || ops.concat([{ id: -1, op_type: 'GEOM_PARAM', parameters: { parent: fid, path: path, value: value, mesh: mesh } }]);
      for (var i = 0; i < cuts.length; i++) {
        var c = cuts[i], C = par(c), hb = aabb(B.meshFor(C.parent));
        var cv = net && net.byCut[String(c.id)] ? CM.applyOverrides(C.void, net.byCut[String(c.id)]) : C.void, oldB = boxOfVoid(cv);
        var fv = familyVoid(C, probe); if (!fv) return refuse('family-oblique', 'the opening #' + c.id + ' cannot follow #' + fid);
        var newB = FF().flexBox(oldB, fv.kw, fv.dw, fv.dh);
        // the opening must straddle the door's stretch planes (else the map moves the wrong faces)
        var dwc = (db[fv.kw] + db[3 + fv.kw]) / 2, sz = db[2] + (plan.axes.h.ok ? plan.axes.h.s - plan.axes.h.mn : 0);
        if (!(oldB[2 * fv.kw] < dwc && oldB[2 * fv.kw + 1] > dwc) || (fv.dh && !(oldB[4] < sz && oldB[5] > sz)))
          return refuse('family-opening-misfit', 'the opening #' + c.id + ' does not span the stretch plane of #' + fid + ': it cannot follow by the same rule');
        if (hb) {
          if ((newB[2 * fv.kw] < hb[fv.kw] - 1e-6 && newB[2 * fv.kw] < oldB[2 * fv.kw] - 1e-9) || (newB[2 * fv.kw + 1] > hb[3 + fv.kw] + 1e-6 && newB[2 * fv.kw + 1] > oldB[2 * fv.kw + 1] + 1e-9))
            return refuse('off-wall', 'the opening #' + c.id + ' would run past the end of #' + C.parent);
          if (newB[5] > hb[5] + 1e-6 && newB[5] > oldB[5] + 1e-9) return refuse('opening-above-top', 'the opening #' + c.id + ' would reach z = ' + newB[5].toFixed(3) + ', above the top of #' + C.parent + ' (' + hb[5].toFixed(3) + ')');
        }
        for (var j = 0; j < ops.length; j++) {
          var d = ops[j]; if (d.op_type !== 'GEOM_CUT' || d.id === c.id) continue; var D = par(d); if (String(D.parent) !== String(C.parent) || !D.void || !D.void.c1) continue;
          var dv = boxOfVoid(net && net.byCut[String(d.id)] ? CM.applyOverrides(D.void, net.byCut[String(d.id)]) : D.void);
          if (boxOverlap(newB, dv, 1e-6) && !boxOverlap(oldB, dv, 1e-6)) return refuse('overlaps-opening', 'the opening #' + c.id + ' would overlap opening #' + d.id + ' in #' + C.parent);
        }
        // the door itself (its frame is wider than its hole) against every other filling of the same host — Copy into wall's own rule (overlaps-filling)
        var dB0 = [db[0], db[3], db[1], db[4], db[2], db[5]], dB1 = FF().flexBox(dB0, fv.kw, fv.dw, fv.dh), others = new Set();
        ops.forEach(function (x) { if (x.op_type !== 'GEOM_CUT') return; var X = par(x); if (String(X.parent) === String(C.parent) && X.slide && X.slide.fillingFid != null && String(X.slide.fillingFid) !== String(fid)) others.add(String(X.slide.fillingFid)); });
        try { (B.relations && B.relations.childrenOf ? B.relations.childrenOf(C.parent) : []).forEach(function (k) { if (String(k) !== String(fid)) others.add(String(k)); }); } catch (err) { /* no relation index */ }
        var hitF = null; others.forEach(function (k) { if (hitF || !rowOf(k, ops)) return; var ob = aabb(B.meshFor(+k) || B.meshFor(k)); if (!ob) return; var oB = [ob[0], ob[3], ob[1], ob[4], ob[2], ob[5]];
          if (boxOverlap(dB1, oB, 1e-6) && !boxOverlap(dB0, oB, 1e-6)) hitF = k; });
        if (hitF) return refuse('overlaps-filling', '#' + fid + ' would run into door/window #' + hitF + ' in #' + C.parent);
      }
    }
    var counts = (ax.runs || []).map(function (R) { return { n0: R.n, n: F.countOf(ax, path, R, value).n, P: R.P }; });   // §1 the COUNT rule: what the run will hold
    if (counts.length) mesh.count = counts.map(function (c) { return { n: c.n0, P: Math.round(c.P * 1e6) / 1e6 }; });
    return { ok: true, family: true, cur: cur, value: value, path: path, mesh: mesh, cuts: cuts.length, fillings: 0, counts: counts };
  }
  // commit(fid, path, value, ui) — the ONE gesture: check, then ONE signed GEOM_PARAM row (one Ctrl+Z); ui = {setStat, toast, syncHistory}
  async function commit(fid, path, value, ui) {
    ui = ui || {};
    var B = window.Bonsai, t0 = performance.now(), c = await check(fid, path, value);
    if (!c.ok) {
      console.log(TAG + '-REFUSE reason=' + c.reason + ' fid=' + fid + ' path=' + path + ' value=' + value + ' why=' + c.why + ' (nothing committed)');
      if (ui.setStat) ui.setStat('⛔ ' + c.why); if (ui.toast) ui.toast('⛔ ' + c.why, 'error');
      return c;
    }
    var row = { parent: fid, path: c.path, value: c.value }; if (c.family) row.mesh = c.mesh;   // §FAMILY: the measurement the row was made against
    var r = await B.oplog.commit({ op_type: 'GEOM_PARAM', parameters: row }, {});
    var ms = performance.now() - t0, touched = r && r.touched ? r.touched.length : (r && r.incremental ? 0 : 'full');
    console.log(TAG + ' commit row=' + r.id + ' fid=' + fid + ' path=' + c.path + ' ' + fmt(c.cur) + '→' + fmt(c.value) + ' ms=' + Math.round(ms) + ' touched=' + touched +
      ' incremental=' + !!(r && r.incremental) + ' openings=' + c.cuts + ' fillings=' + c.fillings);
    if (c.family) console.log('§FAMILY commit row=' + r.id + ' fid=' + fid + ' ' + c.path + '=' + fmt(c.value) + ' (was ' + fmt(c.cur) + ', mesh ext ' + fmt(c.mesh.ext) + ' k=' + c.mesh.k + ' s=' + fmt(c.mesh.s) + ') ms=' + Math.round(ms) + ' touched=' + touched + ' openings=' + c.cuts +
      (c.counts && c.counts.length ? ' count=' + c.counts.map(function (x) { return x.n0 + '→' + x.n + '@' + fmt(x.P); }).join(',') : ''));
    if (c.family && FF().bomOf) {   // §2.0 (SPEC_PARAMETRIC_FAMILY.md §2.0): the part as a BOM at its new size (derived from the rows, nothing stored)
      var lo = liveOps(), pl = familyPlanOf(rowOf(fid, lo) || { parameters: {} }), fam = familyOf(fid, lo) || {};
      if (pl.ok) console.log(FF().bomLine(FF().bomOf(pl.plan, { w: fam.w ? fam.w.value : null, h: fam.h ? fam.h.value : null }), 'fid ' + fid));
    }
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat((LABEL[c.path] || c.path) + ' of #' + fid + ': ' + fmt(c.cur) + ' → ' + fmt(c.value) + (c.counts && c.counts.length ? ', repeated pieces ' + c.counts.map(function (x) { return x.n0 + ' → ' + x.n; }).join(', ') + ' at the same pitch' : '') + ' (one signed row, Ctrl+Z undoes it)');
    return Object.assign({ ok: true, row: r.id, ms: ms, touched: touched }, c);
  }
  async function commitTyped(fid, text, ui) {
    var o = rowOf(fid, liveOps());
    var p = parseTyped(text, o ? o.op_type : null);
    if (p.reason) {
      console.log(TAG + '-REFUSE reason=' + p.reason + ' fid=' + fid + ' typed=' + JSON.stringify(String(text)) + ' why=' + p.why + ' (nothing committed)');
      if (ui && ui.setStat) ui.setStat('⛔ ' + p.why); if (ui && ui.toast) ui.toast('⛔ ' + p.why, 'error');
      return { ok: false, reason: p.reason, why: p.why };
    }
    return commit(fid, p.path, p.value, ui);
  }

  // ══ §TYPE gestures (spec §4) ══════════════════════════════════════════════════════════════════════════════════════════════════════
  var TTAG = '§TYPE';
  // typed "name=value" on a TYPE → {path, value}: t= / h= / name= / pitch= / overhang=, layerN= (1-based, = layers[N-1].thickness); j= / z= parse
  // (so their refusal names the reason: instance placement, not a type value)
  function parseTypeTyped(text) {
    var m = /^\s*([A-Za-z_.]+?)(\d*)\s*=\s*(.+?)\s*$/.exec(String(text || ''));
    if (!m) return { reason: 'malformed', why: 'type name=value on the type, e.g. layer1=0.12, h=3.2, t=0.25, name=Ext 300' };
    var w = m[1].toLowerCase(), n = m[2], raw = m[3];
    if (w === 'layer' || w === 'layers') { if (!n) return { reason: 'malformed', why: 'layerN=value: which layer (layer1 = the first)' }; var v = Number(raw); return isFinite(v) ? { path: 'layers[' + (+n - 1) + '].thickness', value: v, layer: +n - 1 } : { reason: 'value-out-of-range', why: 'a layer thickness must be a number (typed ' + raw + ')' }; }
    var path = TYPE_ALIAS[w + n] || TYPE_ALIAS[w]; if (!path) return { reason: 'type-param-not-editable', why: '"' + m[1] + n + '" is not a value of a type' };
    if (path === 'name') return { path: path, value: raw };
    if (path === 'justify') return { path: path, value: raw };
    var x = Number(raw); if (!isFinite(x)) return { reason: 'value-out-of-range', why: path + ' must be a number (typed ' + raw + ')' };
    return { path: path, value: x };
  }
  // the instances' new effective parameters under a changed type definition (T2 = the type's new params), per instance; only the instances that
  // FOLLOW the changed paths (no own value) are returned, with the instance-level path that moves and its new value
  function followers(key, T, T2, ops) {
    var I = index(ops), out = [];
    (I.inst.get(String(key)) || []).forEach(function (fid) {
      var o = I.byId.get(String(fid)); if (!o) return;
      var e = effectiveOf(o, ops), moved = [];
      (INHERIT[o.op_type] || []).forEach(function (p) {
        var s = e.src[p]; if (!s || (s.source !== 'type' && s.source !== 'type-override')) return;
        var a = JSON.stringify(T.params[p]), b = JSON.stringify(T2[p]); if (a !== b) moved.push(p);
      });
      if (!moved.length) return;
      var next = clone(e.params); moved.forEach(function (p) { next[p] = clone(T2[p]); });
      out.push({ fid: o.id, e: e, next: next, moved: moved });
    });
    return out;
  }
  // run the §3 refusals on every instance a type change moves; ONE refusing instance refuses the whole gesture, named by fid (spec §4)
  async function checkInstances(list, ops) {
    var cutsOf = new Map();
    ops.forEach(function (c) { if (c.op_type !== 'GEOM_CUT') return; var k = String(par(c).parent), a = cutsOf.get(k); if (!a) cutsOf.set(k, a = []); a.push(c); });
    var checked = 0;
    for (var i = 0; i < list.length; i++) {
      var it = list[i], paths = it.moved.filter(function (p) { return p !== 'layers'; });
      for (var j = 0; j < paths.length; j++) {
        var p = paths[j], c = await check(it.fid, p, it.next[p], { ops: ops, via: 'type', next: it.next, cutsOf: cutsOf, probe: it.probe }); checked++;
        if (!c.ok) return Object.assign({}, c, { fid: it.fid, why: 'instance #' + it.fid + ': ' + c.why });
      }
    }
    return { ok: true, checked: checked };
  }
  // checkType(key, path, value) → {ok, T, T2, list} | refusal. Paths: TYPE_EDIT[cls] (+ layers[i].thickness); thickness on a layered type is refused.
  async function checkType(key, path, value) {
    var ops = liveOps(), T = typeEffective(key, ops);
    if (!T) return refuse('no-target', 'type #' + key + ' is not an active type of this model');
    var allow = TYPE_EDIT[T.cls] || [], top = keys(path)[0];
    if (allow.indexOf(top) < 0) return refuse('type-param-not-editable', '"' + path + '" is not a value of the type ' + T.name + (top === 'justify' || top === 'base' ? ' (it is where each wall stands: set it per element, h=/t=/z=/j= in the dimension field)' : '') + ' (a type carries: ' + allow.map(function (x) { return x === 'layers' ? 'layerN' : x; }).join(', ') + ')');
    if (T.kind === 'component' && FAMILY_PATHS.indexOf(path) >= 0) return checkTypeFamily(key, T, path, value, ops);
    var layered = Array.isArray(T.params.layers) && T.params.layers.length;
    if (path === 'thickness' && layered) return refuse('layered-thickness', 'the type ' + T.name + ' has ' + T.params.layers.length + ' layers: its thickness = Σ layers — edit a layer (layer1=…)');
    if (top === 'layers') {
      var li = +keys(path)[1];
      if (!layered) return refuse('type-param-not-editable', 'the type ' + T.name + ' has no layers (its thickness is one value: t=…)');
      if (!(li >= 0 && li < T.params.layers.length)) return refuse('value-out-of-range', 'the type ' + T.name + ' has ' + T.params.layers.length + ' layers (typed layer ' + (li + 1) + ')');
    }
    if (path === 'name') { value = String(value).trim(); if (!value) return refuse('value-out-of-range', 'a type name cannot be empty'); }
    else if (!(isFinite(value) && +value > 0) && !(path === 'overhang' && isFinite(value) && +value >= 0)) return refuse('value-out-of-range', path + ' must be > 0 (typed ' + value + ')');
    var cur = path === 'name' ? T.name : getPath(T.params, path);
    if (cur === value || (typeof cur === 'number' && Math.abs(cur - value) < 1e-12)) return refuse('value-unchanged', 'the type ' + T.name + ' ' + path + ' is already ' + fmt(cur));
    var T2 = clone(T.params); if (path !== 'name') setPath(T2, path, value);
    if (Array.isArray(T2.layers) && T2.layers.length) T2.thickness = sumLayers(T2.layers);
    var list = path === 'name' ? [] : followers(key, T, T2, ops);
    var ci = await checkInstances(list, ops); if (!ci.ok) return ci;
    return { ok: true, T: T, T2: T2, list: list, path: path, value: value, cur: cur, checked: ci.checked };
  }
  // §FAMILY-TYPE (§0.2): a component type's w / h — the rule on the type's own mesh, then EVERY follower (no own value) checked as it will be
  async function checkTypeFamily(key, T, path, value, ops) {
    var F = FF(); value = +value;
    var e = window.Bonsai.library.realGeometryEntry(T.params.realGeomHash); if (!e) return refuse('target-crafted', 'the type ' + T.name + ': its real mesh is not loaded on this page');
    var plan = F.planFor(T.params.realGeomHash, e.v, e.f), ax = plan.axes[path], bad = F.check(plan, path, value); if (bad) return refuse(bad.reason, 'the type ' + T.name + ': ' + bad.why);
    var cur = T.params[path] != null ? +T.params[path] : ax.ext;
    if (Math.abs(cur - value) < 1e-9) return refuse('value-unchanged', 'the type ' + T.name + ' ' + path + ' is already ' + fmt(cur));
    var mesh = { k: ax.k, ext: ax.ext, s: ax.s - ax.mn }, probe = ops.concat([{ id: -1, op_type: 'GEOM_TYPE_OVERRIDE', parameters: { parent: isNaN(+key) ? key : +key, path: path, value: value, mesh: mesh } }]);
    var list = [];
    (index(ops).inst.get(String(key)) || []).forEach(function (fid) { var f1 = familyOf(fid, probe), f0 = familyOf(fid, ops); var v1 = f1 && f1[path] ? f1[path].value : null, v0 = f0 && f0[path] ? f0[path].value : ax.ext;
      if (v1 != null && Math.abs(v1 - v0) > 1e-9) { var nx = {}; nx[path] = v1; list.push({ fid: isNaN(+fid) ? fid : +fid, next: nx, moved: [path], probe: probe }); } });
    var ci = await checkInstances(list, ops); if (!ci.ok) return ci;
    return { ok: true, T: T, list: list, path: path, value: value, cur: cur, checked: ci.checked, familyMesh: mesh };
  }
  // §FAMILY-TYPE "Duplicate type" (§0.2): ONE gesture = a new component type holding the door's current size + its retype (+ a null row per path the
  // door stated itself, so its size lives on the type now). Works on a typed door (copies its type) and an untyped one (a type from the door itself).
  async function duplicateType(fid, name, ui) {
    ui = ui || {};
    var B = window.Bonsai, t0 = performance.now(), ops = liveOps(), I = index(ops), o = rowOf(fid, ops);
    var no = function (reason, why) { console.log(TTAG + '-REFUSE reason=' + reason + ' duplicate fid=' + fid + ' why=' + why + ' (nothing committed)'); if (ui.setStat) ui.setStat('⛔ ' + why); if (ui.toast) ui.toast('⛔ ' + why, 'error'); return refuse(reason, why); };
    name = String(name == null ? '' : name).trim();
    if (!o || o.op_type !== 'GEOM_INSERT') return no('type-param-not-editable', '#' + fid + ' is not a placed component: new= duplicates a door / window type');
    if (!name) return no('no-type-name', 'name the new type: new=Wide door');
    var taken = false; I.defs.forEach(function (d, k) { var Tk = typeEffective(k, ops); if (Tk && String(Tk.name).toLowerCase() === name.toLowerCase()) taken = true; });
    if (taken) return no('type-name-taken', 'a type named "' + name + '" already exists in this model');
    var pl = familyPlanOf(o, ops, true); if (!pl.ok) return no(pl.reason, pl.why);   // the mesh's own measurement (a switched rule travels as params.rule)
    var P = par(o), key = I.of.get(String(fid)), T = key != null && I.defs.has(key) ? typeEffective(key, ops) : null;
    if (T && T.kind !== 'component') return no('type-param-not-editable', 'the type of #' + fid + ' is not a component type');
    var fam = familyOf(fid, ops) || {}, params = T ? clone(T.params) : { realGeomHash: P.realGeomHash, ifc_class: P.ifc_class }, own = [];
    params.flexMesh = {};
    var chR = chosenOf(fid, ops); Object.keys(chR).forEach(function (p) { setPath(params, p, chR[p]); });   // §2.2 the rule travels with the size
    FAMILY_PATHS.forEach(function (p) { var ax = pl.plan.axes[p]; if (!ax.ok) { delete params[p]; return; }
      params[p] = fam[p] ? fam[p].value : ax.ext; /* the mesh's own size exactly: a rounded copy moves vertices ~1e-8 (another hash) */ params.flexMesh[p] = { k: ax.k, ext: ax.ext, s: ax.s - ax.mn }; if (fam[p] && fam[p].from === 'override') own.push(p); });
    var cls = T ? T.cls : String(P.ifc_class || 'IfcBuildingElementProxy') + 'Type', first = await B.nextOpId();
    var src = { duplicateOf: T ? (isNaN(+T.key) ? T.key : +T.key) : 'instance #' + fid }; if (T && T.source && T.source.model) src.model = T.source.model;
    var gops = [{ op_type: 'GEOM_TYPE', params: { key: first, cls: cls, kind: 'component', name: name, params: params, source: src } },
      { op_type: 'GEOM_RETYPE', params: { parent: fid, typeRef: first } }].concat(own.map(function (p) { return { op_type: 'GEOM_PARAM', params: { parent: fid, path: p, value: null } }; }));
    var r = await B.oplog.commitGesture(gops), ids = (r && r.ids) || [];
    if (ids[0] !== first) { await B.oplog.undo(); console.error(TTAG + '-REFUSE ids ' + JSON.stringify(ids) + ' != [' + first + '..] — undone'); return refuse('ids-not-contiguous', 'the op ids moved under the gesture'); }
    var ms = performance.now() - t0;
    console.log('§FAMILY-TYPE duplicate type=#' + first + ' name="' + name + '" cls=' + cls + ' from=' + (T ? 'type #' + T.key + ' "' + T.name + '"' : 'instance #' + fid) + ' w=' + params.w + ' h=' + params.h + ' fid=' + fid +
      ' rows=' + gops.map(function (g) { return g.op_type; }).join('+') + ' gid=' + r.gid + ' ms=' + Math.round(ms) + ' (one gesture, one Ctrl+Z)');
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat('new type "' + name + '" (' + fmt(params.w) + ' × ' + fmt(params.h) + ') — #' + fid + ' moved to it (one gesture, Ctrl+Z undoes it)');
    return { ok: true, key: first, ids: ids, gid: r.gid, ms: ms };
  }
  // commitType(key, path, value, ui) — "Edit type": ONE signed GEOM_TYPE_OVERRIDE row, one Ctrl+Z, whatever the number of instances
  async function commitType(key, path, value, ui) {
    ui = ui || {};
    var B = window.Bonsai, t0 = performance.now(), c = await checkType(key, path, value);
    if (!c.ok) {
      console.log(TTAG + '-REFUSE reason=' + c.reason + ' key=' + key + ' path=' + path + ' value=' + value + (c.fid != null ? ' fid=' + c.fid : '') + ' why=' + c.why + ' (nothing committed)');
      if (ui.setStat) ui.setStat('⛔ ' + c.why); if (ui.toast) ui.toast('⛔ ' + c.why, 'error');
      return c;
    }
    var tc = performance.now() - t0;
    var tp = { parent: isNaN(+key) ? key : +key, path: c.path, value: c.value }; if (c.familyMesh) tp.mesh = c.familyMesh;   // §FAMILY-TYPE: the measurement, like the instance row
    var r = await B.oplog.commit({ op_type: 'GEOM_TYPE_OVERRIDE', parameters: tp }, {});
    var ms = performance.now() - t0;
    console.log(TTAG + '-EDIT key=' + key + ' n=' + c.T.n + ' follow=' + c.list.length + ' ms=' + Math.round(ms) + ' checkMs=' + Math.round(tc) + ' row=' + r.id + ' path=' + c.path + ' ' + fmt(c.cur) + '→' + fmt(c.value) +
      ' checked=' + c.checked + ' (one GEOM_TYPE_OVERRIDE row, one Ctrl+Z)');
    if (c.familyMesh) console.log('§FAMILY-TYPE edit type=#' + key + ' "' + c.T.name + '" ' + c.path + '=' + fmt(c.value) + ' (was ' + fmt(c.cur) + ') follow=' + c.list.map(function (x) { return x.fid; }).join(',') + ' row=' + r.id + ' ms=' + Math.round(ms));
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat('Type ' + c.T.name + ': ' + c.path + ' ' + fmt(c.cur) + ' → ' + fmt(c.value) + ' — ' + c.list.length + ' of ' + c.T.n + ' element(s) follow (one signed row, Ctrl+Z undoes it)');
    return Object.assign({ ok: true, row: r.id, ms: ms }, c);
  }
  async function commitTypeTyped(fid, text, ui) {
    var nm = /^\s*new\s*=(.*)$/i.exec(String(text || '')); if (nm) return duplicateType(fid, nm[1], ui);   // §FAMILY-TYPE Duplicate type
    var ops = liveOps(), key = index(ops).of.get(String(fid));
    if (key == null || !index(ops).defs.has(key)) { var why = '#' + fid + ' has no type'; console.log(TTAG + '-REFUSE reason=no-type fid=' + fid + ' why=' + why + ' (nothing committed)'); if (ui && ui.setStat) ui.setStat('⛔ ' + why); return { ok: false, reason: 'no-type', why: why }; }
    var p = parseTypeTyped(text), TK = typeEffective(key, ops);
    if (TK && TK.kind === 'component' && !p.reason) {   // §FAMILY-TYPE: on a door / window type, h / w are its family sizes
      var al = { height: 'h', h: 'h', w: 'w', width: 'w', name: 'name' }; if (al[p.path]) p.path = al[p.path];
    } else if (p.reason && TK && TK.kind === 'component') { var mm = /^\s*(w|width)\s*=\s*(\S+)\s*$/i.exec(String(text || '')); if (mm && isFinite(+mm[2])) p = { path: 'w', value: +mm[2] }; }
    if (p.reason) {
      console.log(TTAG + '-REFUSE reason=' + p.reason + ' key=' + key + ' typed=' + JSON.stringify(String(text)) + ' why=' + p.why + ' (nothing committed)');
      if (ui && ui.setStat) ui.setStat('⛔ ' + p.why); if (ui && ui.toast) ui.toast('⛔ ' + p.why, 'error');
      return { ok: false, reason: p.reason, why: p.why };
    }
    return commitType(key, p.path, p.value, ui);
  }
  // "Change type": N selected elements → N GEOM_RETYPE rows in ONE gesture (one Ctrl+Z). Refused whole when any element refuses.
  async function checkRetype(fids, key) {
    var ops = liveOps(), I = index(ops), T = typeEffective(key, ops);
    if (!T) return refuse('no-target', 'type #' + key + ' is not an active type of this model');
    var C = TYPE_CLS[T.cls], list = [];
    for (var i = 0; i < fids.length; i++) {
      var o = I.byId.get(String(fids[i]));
      if (!o) return refuse('no-target', 'element #' + fids[i] + ' is not an active element of this model');
      if (!C || C.ops.indexOf(o.op_type) < 0) {
        var cls = (par(o).ifc_class) || o.op_type;
        return refuse('retype-class-mismatch', '#' + o.id + ' is ' + String(cls).replace(/^GEOM_/, '') + ': it cannot take the ' + T.cls + ' ' + T.name, { fid: o.id });
      }
      if (I.of.get(String(o.id)) === String(key)) return refuse('value-unchanged', '#' + o.id + ' is already of type ' + T.name, { fid: o.id });
      if (C.component) {   // §FAMILY-TYPE: the same mesh only (another design = the REPLACE verb); the door takes the type's size, checked as it will be
        if (String(par(o).realGeomHash) !== String(T.params.realGeomHash)) return refuse('type-mesh-differs', '#' + o.id + ' is another design than the type ' + T.name + ' (changing the design is not a retype)', { fid: o.id });
        var pr = ops.concat([{ id: Number.MAX_SAFE_INTEGER - i, op_type: 'GEOM_RETYPE', parameters: { parent: o.id, typeRef: isNaN(+key) ? key : +key } }]), g0 = familyOf(o.id, ops) || {}, g1 = familyOf(o.id, pr) || {};
        FAMILY_PATHS.forEach(function (p) { var a = g0[p] ? g0[p].value : null, b = g1[p] ? g1[p].value : null; if (b != null && (a == null || Math.abs(a - b) > 1e-9)) { var nx = {}; nx[p] = b; list.push({ fid: o.id, next: nx, moved: [p], probe: pr }); } });
        continue;
      }
      // the element's effective parameters once it is of the new type: the effective owner over the ops with this retype appended (never re-derived)
      var probe = ops.concat([{ id: Number.MAX_SAFE_INTEGER - i, op_type: 'GEOM_RETYPE', parameters: { parent: o.id, typeRef: isNaN(+key) ? key : +key } }]);
      var e0 = effectiveOf(o, ops), e1 = effectiveOf(o, probe), moved = [];
      ['thickness', 'height'].forEach(function (p) { if (JSON.stringify(e0.params[p]) !== JSON.stringify(e1.params[p])) moved.push(p); });
      if (moved.length) list.push({ fid: o.id, e: e0, next: e1.params, moved: moved });
    }
    var ci = await checkInstances(list, ops); if (!ci.ok) return ci;
    return { ok: true, T: T, list: list, checked: ci.checked };
  }
  async function retype(fids, key, ui) {
    ui = ui || {}; fids = (fids || []).slice();
    var B = window.Bonsai, t0 = performance.now(), c = fids.length ? await checkRetype(fids, key) : refuse('no-target', 'select the element(s) to change');
    if (!c.ok) {
      console.log(TTAG + '-REFUSE reason=' + c.reason + ' retype key=' + key + ' fids=' + fids.join(',') + (c.fid != null ? ' fid=' + c.fid : '') + ' why=' + c.why + ' (nothing committed)');
      if (ui.setStat) ui.setStat('⛔ ' + c.why); if (ui.toast) ui.toast('⛔ ' + c.why, 'error');
      return c;
    }
    var k = isNaN(+key) ? key : +key, r = await B.oplog.commitGesture(fids.map(function (f) { return { op_type: 'GEOM_RETYPE', params: { parent: f, typeRef: k } }; }));
    var ms = performance.now() - t0;
    console.log(TTAG + '-RETYPE key=' + key + ' rows=' + fids.length + ' fids=' + fids.join(',') + ' moved=' + c.list.length + ' ms=' + Math.round(ms) + ' gid=' + r.gid + ' (one gesture, one Ctrl+Z)');
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat(fids.length + ' element(s) → type ' + c.T.name + ' (one gesture, Ctrl+Z undoes it)');
    return Object.assign({ ok: true, ids: r.ids, ms: ms }, c);
  }
  // a new drawn type the user TYPED (source {typed:true}): the GEOM_TYPE row a first-use gesture writes (spec §1 undo shape: the type and its
  // walls in ONE gesture). layers = [{material, thickness}] or none; height = the default height. Refusals as the Wall tool's (no-thickness, …).
  function newTypeRow(o) {
    o = o || {};
    var cls = o.cls || 'IfcWallType', name = String(o.name || '').trim(), params = {};
    if (!name) return refuse('no-type-name', 'name the new type first');
    if (Array.isArray(o.layers) && o.layers.length) {
      for (var i = 0; i < o.layers.length; i++) if (!(+o.layers[i].thickness > 0)) return refuse('value-out-of-range', 'layer ' + (i + 1) + ' thickness must be > 0');
      params.layers = o.layers.map(function (l, i) { return { material: String(l.material || ('Layer ' + (i + 1))), thickness: +l.thickness }; });
    } else if (+o.thickness > 0) params.thickness = +o.thickness;
    else return refuse('no-thickness', 'a new type needs a thickness or its layers');
    if (+o.height > 0) params.height = +o.height;
    return { ok: true, row: { cls: cls, kind: 'drawn', name: name, params: params, source: { typed: true } } };
  }
  // "0.1, 0.05, 0.1" or "brick:0.1, insulation:0.05, block:0.1" → [{material, thickness}]
  function parseLayers(text) {
    var s = String(text || '').trim(); if (!s) return [];
    return s.split(/[,;+]/).map(function (x, i) { var m = /^\s*(?:([^:]+?)\s*:)?\s*([0-9.]+)\s*$/.exec(x); return m ? { material: m[1] ? m[1].trim() : 'Layer ' + (i + 1), thickness: Number(m[2]) } : { material: x, thickness: NaN }; });
  }

  var API = {
    TAG: TAG, WHITELIST: WHITELIST, ALIAS: ALIAS, LABEL: LABEL, POSITIVE: POSITIVE, JUSTIFY: JUSTIFY,
    par: par, getPath: getPath, setPath: setPath, index: index, liveOps: liveOps, rowOf: rowOf, overridesOf: overridesOf,
    effective: effective, effectiveOf: effectiveOf, thinAxis: thinAxis, resolve: resolve, resolveAll: resolveAll, rows: rows, parseTyped: parseTyped,
    check: check, commit: commit, commitTyped: commitTyped, familyOf: familyOf, flipOf: flipOf, familyVoid: familyVoid, paramTouch: paramTouch, checkFamily: checkFamily, FAMILY_PATHS: FAMILY_PATHS, RULE_PATHS: RULE_PATHS, chosenOf: chosenOf, ruleFor: ruleFor, familyRules: familyRules, commitRule: commitRule, ladderLib: ladderLib, duplicateType: duplicateType, checkTypeFamily: checkTypeFamily, hostsOfFillings: hostsOfFillings,
    TYPE_OPS: TYPE_OPS, TYPE_CLS: TYPE_CLS, INHERIT: INHERIT, TYPE_EDIT: TYPE_EDIT, typeEffective: typeEffective, typeOf: typeOf, typesFor: typesFor, touchOf: touchOf,
    parseTypeTyped: parseTypeTyped, checkType: checkType, commitType: commitType, commitTypeTyped: commitTypeTyped, checkRetype: checkRetype, retype: retype,
    newTypeRow: newTypeRow, parseLayers: parseLayers, sumLayers: sumLayers
  };
  if (typeof window !== 'undefined' && window.Bonsai) {
    window.Bonsai.params = { effective: effective, rows: rows, index: index, familyRules: familyRules, commitRule: commitRule, editable: function (fid) { var o = rowOf(fid, liveOps()); return !!(o && (WHITELIST[o.op_type] || (o.op_type === 'GEOM_INSERT' && rows(fid)))); } };
    // §TYPE (spec §4): the types' own index — key → instances, fid → key — one source per question (rides ask Bonsai.relations, types ask this)
    window.Bonsai.types = { index: function (ops) { var I = index(ops || liveOps()); return { defs: I.defs, of: I.of, inst: I.inst }; },
      instancesOf: function (key, ops) { return (index(ops || liveOps()).inst.get(String(key)) || []).slice(); }, typeOf: typeOf, effective: typeEffective, list: typesFor };
    console.log(TAG + ' designer_param.js loaded on first use');
  }
  return API;
});
