// SPDX-License-Identifier: MIT
// designer_param.js — §PARAM (prompts/SPEC_DESIGNER_PARITY.md §3 GEOM_PARAM — Witness: W-PARAM-EDIT). Read the log after every run.
// "Change a dimension after placing": a drawn wall's height 3 → 3.2, its thickness, its base, its justification; a sketched solid's depth.
// The signed op-log is never rewritten: the change is ONE new row `GEOM_PARAM {parent: fid, path, value}`; the latest active row per
// (fid, path) wins; undo flips that row. This file is the ONE owner of what an element's parameters ARE now (`Bonsai.params.effective`):
//   effective(fid) = the creating row ⊕ its active GEOM_PARAM rows (instance override > instance row; types come with §4).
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
    GEOM_SLAB: ['thickness', 'base.z', 'offset'],
    GEOM_ROOF: ['pitchDeg', 'overhang', 'thickness', 'gable'],
    GEOM_EXTRUDE_POLY: ['depth']
  };
  // what the user types before '=' (h=3.2, t=0.25, z=0.1, j=left; or the path itself)
  var ALIAS = {
    GEOM_WALL: { h: 'height', height: 'height', t: 'thickness', thickness: 'thickness', z: 'base.z', 'base.z': 'base.z', j: 'justify', justify: 'justify' },
    GEOM_SLAB: { t: 'thickness', thickness: 'thickness', z: 'base.z', 'base.z': 'base.z', offset: 'offset' },
    GEOM_ROOF: { pitch: 'pitchDeg', pitchdeg: 'pitchDeg', overhang: 'overhang', t: 'thickness', thickness: 'thickness', gable: 'gable' },
    GEOM_EXTRUDE_POLY: { h: 'depth', height: 'depth', depth: 'depth' }
  };
  var LABEL = { height: 'Height', thickness: 'Thickness', 'base.z': 'Base z', justify: 'Justification', depth: 'Height (depth)', offset: 'Offset', pitchDeg: 'Pitch', overhang: 'Overhang', gable: 'Gable edges' };
  var POSITIVE = { height: 1, thickness: 1, depth: 1 }, NUMERIC = { height: 1, thickness: 1, 'base.z': 1, depth: 1, offset: 1, pitchDeg: 1, overhang: 1 };
  var JUSTIFY = { centre: 'centre', center: 'centre', left: 'left', right: 'right' };

  function par(o) { var P = o && o.parameters; return typeof P === 'string' ? JSON.parse(P) : (P || {}); }
  function getPath(obj, path) { return String(path).split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, obj); }
  function setPath(obj, path, val) { var ks = String(path).split('.'), o = obj; for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; } o[ks[ks.length - 1]] = val; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }

  // ── the index: fid → its active GEOM_PARAM rows in op order, memoised per op array (the fold passes a fresh slice per fold: one scan) ──
  var _memo = { ops: null, idx: null };
  function index(ops) {
    if (_memo.ops === ops && _memo.idx) return _memo.idx;
    var by = new Map(), rows = 0;
    for (var i = 0; i < ops.length; i++) {
      var o = ops[i]; if (!o || o.op_type !== 'GEOM_PARAM') continue;
      var P = par(o); if (P.parent == null || !P.path) continue;
      var k = String(P.parent), a = by.get(k); if (!a) by.set(k, a = []);
      a.push({ id: o.id, path: P.path, value: P.value }); rows++;
    }
    var idx = { by: by, rows: rows, size: by.size };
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
  function rowOf(fid, ops) { for (var i = 0; i < ops.length; i++) if (String(ops[i].id) === String(fid)) return ops[i]; return null; }

  // overrides of one fid: path → {value, id} (the latest active row per path wins)
  function overridesOf(fid, ops) {
    var a = index(ops).by.get(String(fid)), out = {};
    if (a) a.forEach(function (r) { out[r.path] = { value: r.value, id: r.id }; });
    return out;
  }
  // ONE owner (spec §3): the creating row ⊕ its GEOM_PARAM rows. Returns null for a fid with no active creating row.
  //   {fid, op_type, row (the creating row's parameters), params (effective), src: {path: {source:'row'|'override', id?}}, overrides: {path:value}, digest}
  function effective(fid, ops) {
    ops = ops || liveOps();
    var o = rowOf(fid, ops); if (!o || o.op_type === 'GEOM_PARAM') return null;
    return effectiveOf(o, ops);
  }
  function effectiveOf(o, ops) {
    var row = par(o), ov = overridesOf(o.id, ops), keys = Object.keys(ov).sort(), params = clone(row), src = {}, diff = {};
    (WHITELIST[o.op_type] || []).forEach(function (p) { src[p] = { source: 'row' }; });
    keys.forEach(function (p) { setPath(params, p, ov[p].value); src[p] = { source: 'override', id: ov[p].id }; diff[p] = ov[p].value; });
    return { fid: o.id, op_type: o.op_type, row: row, params: params, src: src, overrides: diff, digest: keys.length ? fnv(JSON.stringify(keys.map(function (k) { return [k, diff[k]]; }))) : '' };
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

  // ── the fold's view of a row: resolved parameters (+ _pk) for an edited leaf, the thin axis for a through-host cut on an edited wall ──
  function resolve(o, ops) {
    var I = index(ops); if (!I.size || !o) return o;
    if (WHITELIST[o.op_type] && I.by.has(String(o.id))) {
      var e = effectiveOf(o, ops), p = e.params; p._pk = e.digest;
      return Object.assign({}, o, { parameters: p });
    }
    if (o.op_type === 'GEOM_CUT') {
      var P = par(o);
      if (P.void && P.void.through === 'host' && I.by.has(String(P.parent))) {
        var host = rowOf(P.parent, ops); if (!host || host.op_type !== 'GEOM_WALL') return o;
        var k = thinAxis(host, ops, o.id);
        if (k == null) { console.warn(TAG + '-THROUGH cut=' + o.id + ' host=' + P.parent + ' oblique at the cut: its box is kept (no thin axis)'); return o; }
        return Object.assign({}, o, { parameters: Object.assign({}, P, { void: Object.assign({}, P.void, { k: k }) }) });
      }
    }
    return o;
  }
  // every row the fold / writer sees: GEOM_PARAM rows dropped (they are folded INTO their leaf), the rest resolved
  function resolveAll(ops) {
    var I = index(ops);
    if (!I.rows) return ops;
    var out = []; for (var i = 0; i < ops.length; i++) { var o = ops[i]; if (o.op_type === 'GEOM_PARAM') continue; out.push(I.size ? resolve(o, ops) : o); }
    return out;
  }

  // ── the Properties panel's rows: each editable value with its SOURCE (row / override #id); null = this element has none ──
  function fmt(v) { return typeof v === 'number' ? (Math.round(v * 1e6) / 1e6).toString() : String(v); }
  function rows(fid, ops) {
    var e = effective(fid, ops); if (!e || !WHITELIST[e.op_type]) return null;
    return WHITELIST[e.op_type].filter(function (p) { return getPath(e.params, p) !== undefined || p === 'justify'; }).map(function (p) {
      var v = getPath(e.params, p); if (p === 'justify' && v == null) v = 'centre';
      var s = e.src[p] || { source: 'row' };
      return { path: p, label: LABEL[p] || p, value: fmt(v), source: s.source === 'override' ? 'override #' + s.id : 'row' };
    });
  }

  // ── typed input → {path, value} ──
  function parseTyped(text, opType) {
    var m = /^\s*([A-Za-z_.]+)\s*=\s*(\S+)\s*$/.exec(String(text || ''));
    if (!m) return { reason: 'malformed', why: 'type name=value, e.g. h=3.2, t=0.25, z=0.1, j=left' };
    var al = ALIAS[opType] || {}, path = al[m[1].toLowerCase()] || (WHITELIST[opType] && WHITELIST[opType].indexOf(m[1]) >= 0 ? m[1] : null);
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
  async function check(fid, path, value) {
    var B = window.Bonsai, ops = liveOps(), o = rowOf(fid, ops);
    if (!o) return refuse('no-target', 'element #' + fid + ' is not an active element of this model');
    if (o.op_type === 'GEOM_INSERT') return refuse('target-crafted', '#' + fid + ' is an inserted component: its mesh is authored — swap its type instead (a crafted object is never stretched)');
    if (!WHITELIST[o.op_type] || WHITELIST[o.op_type].indexOf(path) < 0)
      return refuse('path-not-editable', '"' + path + '" is not an editable dimension of ' + o.op_type + (WHITELIST[o.op_type] ? ' (editable: ' + WHITELIST[o.op_type].join(', ') + ')' : ' (it has none)'));
    if (path === 'justify' ? !JUSTIFY[String(value).toLowerCase()] : (NUMERIC[path] && !isFinite(value))) return refuse('value-out-of-range', path + ' = ' + value + ' is not a value it can take');
    if (POSITIVE[path] && !(+value > 0)) return refuse('value-out-of-range', path + ' must be > 0 (typed ' + value + ')');
    var e = effectiveOf(o, ops), cur = getPath(e.params, path); if (path === 'justify' && cur == null) cur = 'centre';
    if (path === 'justify') value = JUSTIFY[String(value).toLowerCase()];
    if (cur === value || (typeof cur === 'number' && typeof value === 'number' && Math.abs(cur - value) < 1e-12)) return refuse('value-unchanged', path + ' is already ' + fmt(cur));
    if (e.params.layers && path === 'thickness') return refuse('layered-thickness', 'the type of #' + fid + ' has layers: thickness = Σ layers — edit a layer on the TYPE');
    var next = clone(e.params); setPath(next, path, value);
    var WG = null;
    if (o.op_type === 'GEOM_WALL') {
      WG = await B.wallGeom();
      var bad = WG.validate(Object.assign({}, next, { _typed: true }));
      if (bad) return refuse('value-out-of-range', bad.reason + ': ' + bad.why);
    }
    // openings in this element: its active cuts, and its fillings (each cut's tied filling + what rides it in the ONE relation index)
    var cuts = ops.filter(function (c) { return c.op_type === 'GEOM_CUT' && String(par(c).parent) === String(fid); });
    var fills = new Set();
    cuts.forEach(function (c) { var s = par(c).slide; if (s && s.fillingFid != null && rowOf(s.fillingFid, ops)) fills.add(String(s.fillingFid)); });
    try { (B.relations && B.relations.rideClosure ? B.relations.rideClosure(fid) : []).forEach(function (k) { if (rowOf(k, ops)) fills.add(String(k)); }); } catch (err) { /* no relation index on this page */ }
    var thick = path === 'thickness' || path === 'justify';
    if (thick) {
      var fixed = cuts.filter(function (c) { var v = par(c).void; return !(v && v.through === 'host'); });
      if (fixed.length) return refuse('thickness-fixed-cut', '#' + fid + ' has cut #' + fixed.map(function (c) { return c.id; }).join(',#') + ' made as a fixed box (not through its host): a ' + path + ' change would stop it going through — re-cut it, or keep the ' + path);
    }
    if (path === 'base.z' && (cuts.length || fills.size)) return refuse('base-z-with-openings', '#' + fid + ' holds ' + cuts.length + ' opening(s) / ' + fills.size + ' filling(s): its holes would stay behind — use Move, which carries them');
    var needXf = (path === 'height' || path === 'depth') ? (cuts.length || fills.size) : (thick && fills.size);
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
    return { ok: true, cur: cur, next: next, eff: e, path: path, value: value, cuts: cuts.length, fillings: fills.size };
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
    var r = await B.oplog.commit({ op_type: 'GEOM_PARAM', parameters: { parent: fid, path: c.path, value: c.value } }, {});
    var ms = performance.now() - t0, touched = r && r.touched ? r.touched.length : (r && r.incremental ? 0 : 'full');
    console.log(TAG + ' commit row=' + r.id + ' fid=' + fid + ' path=' + c.path + ' ' + fmt(c.cur) + '→' + fmt(c.value) + ' ms=' + Math.round(ms) + ' touched=' + touched +
      ' incremental=' + !!(r && r.incremental) + ' openings=' + c.cuts + ' fillings=' + c.fillings);
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat((LABEL[c.path] || c.path) + ' of #' + fid + ': ' + fmt(c.cur) + ' → ' + fmt(c.value) + ' (one signed row, Ctrl+Z undoes it)');
    return Object.assign({ ok: true, row: r.id, ms: ms, touched: touched }, c);
  }
  async function commitTyped(fid, text, ui) {
    var o = rowOf(fid, liveOps());
    if (o && o.op_type === 'GEOM_INSERT') return commit(fid, 'height', NaN, ui);   // the refusal names the reason (target-crafted)
    var p = parseTyped(text, o ? o.op_type : null);
    if (p.reason) {
      console.log(TAG + '-REFUSE reason=' + p.reason + ' fid=' + fid + ' typed=' + JSON.stringify(String(text)) + ' why=' + p.why + ' (nothing committed)');
      if (ui && ui.setStat) ui.setStat('⛔ ' + p.why); if (ui && ui.toast) ui.toast('⛔ ' + p.why, 'error');
      return { ok: false, reason: p.reason, why: p.why };
    }
    return commit(fid, p.path, p.value, ui);
  }

  var API = {
    TAG: TAG, WHITELIST: WHITELIST, ALIAS: ALIAS, LABEL: LABEL, POSITIVE: POSITIVE, JUSTIFY: JUSTIFY,
    par: par, getPath: getPath, setPath: setPath, index: index, liveOps: liveOps, rowOf: rowOf, overridesOf: overridesOf,
    effective: effective, effectiveOf: effectiveOf, thinAxis: thinAxis, resolve: resolve, resolveAll: resolveAll, rows: rows, parseTyped: parseTyped,
    check: check, commit: commit, commitTyped: commitTyped
  };
  if (typeof window !== 'undefined' && window.Bonsai) {
    window.Bonsai.params = { effective: effective, rows: rows, index: index, editable: function (fid) { var o = rowOf(fid, liveOps()); return !!(o && WHITELIST[o.op_type]); } };
    console.log(TAG + ' designer_param.js loaded on first use');
  }
  return API;
});
