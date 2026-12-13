// SPDX-License-Identifier: MIT
// level_geom.js — §LEVEL (prompts/SPEC_LEVELS_JOINS.md §1 LEVELS — Witness: W-LEVELS): the ONE owner of what the level rows MEAN over a log.
// Read the log after every run.
//   GEOM_LEVEL {name, z, elevation, source}            a definition row (draws nothing); its key = its row id. z = the level's height in the
//                                                       model's frame (the work plane); elevation = the IfcBuildingStorey.Elevation to write.
//   GEOM_LEVEL_SET {parent: key, path: 'z'|'name', value}  the edit: latest active row per (key, path) wins; one Enter = one row.
//   element rows record `level: key` (GEOM_WALL / GEOM_SLAB / GEOM_ROOF; a GEOM_INSERT copied into a drawn wall takes its host's) and a wall
//   may record `top: {level: key, offset}`. `base.z` stays the ABSOLUTE height at draw time; the base offset = base.z − z(level at the row).
// THE FOLD RULE (spec §1.3): a level height change is a TRANSLATION of what stands on it. bonsai_kernel.js _rideExpand (the one expansion the
// host path and the worker batch both read) asks timeline(ops).moveAt for each active GEOM_LEVEL_SET z row: dz and the elements bound to that
// level BEFORE that row; it adds their ride closures and emits one virtual GEOM_MOVE per member. A top-bound wall's height is an effective
// parameter (designer_param.js effectiveOf → topHeight here). Nothing here touches the DOM, the scene or the worker.
// TRIPLE-EXPORT, the wall_geom.js pattern: CommonJS (node witnesses), window (the lazy <script>, loaded with wall_geom.js by Bonsai.wallGeom()).
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.LevelGeom = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§LEVEL';
  var BOUND = { GEOM_WALL: 1, GEOM_SLAB: 1, GEOM_ROOF: 1, GEOM_INSERT: 1 };   // the element rows that can record a level
  function par(o) { var P = o && o.parameters; return typeof P === 'string' ? JSON.parse(P) : (P || {}); }
  function k(v) { return v == null ? null : String(v); }
  function num(v) { return v != null && !isNaN(+v) ? +v : v; }
  function isLevelRow(o) { return !!o && (o.op_type === 'GEOM_LEVEL' || o.op_type === 'GEOM_LEVEL_SET'); }
  function hasLevelRows(ops) { for (var i = 0; i < (ops || []).length; i++) if (isLevelRow(ops[i])) return true; return false; }

  // timeline(ops) — ONE scan per op array, memoised (the fold passes a fresh slice per fold; designer_param.js index() does the same):
  //   levels: key → {key, id, name, z0, z, elevation0, elevation, source, edits}   (z / name / elevation = effective at the end of the log)
  //   zAtRow: fid → the z of its level when its row was written · levelOf: fid → key · top: fid → {key, offset}
  //   bound: key → fids that record it (op order) · topBound: key → fids of walls whose top is up to it
  //   moveAt: level-set row id → {key, dz, bound: [fids before it]}  (only rows with path z and dz ≠ 0)
  var _memo = { ops: null, t: null };
  function timeline(ops) {
    if (_memo.ops === ops && _memo.t) return _memo.t;
    var levels = new Map(), zAtRow = new Map(), levelOf = new Map(), top = new Map(), bound = new Map(), topBound = new Map(), moveAt = new Map(), sets = 0;
    var push = function (m, key, f) { var a = m.get(key); if (!a) m.set(key, a = []); a.push(f); };
    for (var i = 0; i < (ops || []).length; i++) {
      var o = ops[i]; if (!o) continue;
      var t = o.op_type, P;
      if (t === 'GEOM_LEVEL') {
        P = par(o);
        var z = +P.z, el = P.elevation != null && isFinite(+P.elevation) ? +P.elevation : z;
        levels.set(String(o.id), { key: String(o.id), id: o.id, name: String(P.name == null ? '' : P.name), z0: z, z: z, elevation0: el, elevation: el, source: P.source || null, edits: [] });
        continue;
      }
      if (t === 'GEOM_LEVEL_SET') {
        P = par(o); var L = levels.get(k(P.parent)); sets++;
        if (!L) continue;   // its level row is not active (undone, or past the cursor): nothing to edit
        L.edits.push(o.id);
        if (P.path === 'name') { L.name = String(P.value); continue; }
        if (P.path === 'z' && isFinite(+P.value)) {
          var dz = +P.value - L.z; L.z = +P.value;
          if (dz) moveAt.set(String(o.id), { key: L.key, dz: dz, bound: (bound.get(L.key) || []).slice() });
        }
        continue;
      }
      if (!BOUND[t]) continue;
      P = par(o);
      if (P.level != null) {
        var Lb = levels.get(k(P.level));
        levelOf.set(String(o.id), k(P.level));
        if (Lb) { zAtRow.set(String(o.id), Lb.z); push(bound, Lb.key, num(o.id)); }
      }
      if (t === 'GEOM_WALL' && P.top && P.top.level != null) { top.set(String(o.id), { key: k(P.top.level), offset: +(P.top.offset || 0) }); push(topBound, k(P.top.level), num(o.id)); }
    }
    levels.forEach(function (L) { L.elevation = L.elevation0 + (L.z - L.z0); });   // the stated attribute moved by the user's edits (spec §1.6)
    var tl = { levels: levels, zAtRow: zAtRow, levelOf: levelOf, top: top, bound: bound, topBound: topBound, moveAt: moveAt, sets: sets };
    _memo = { ops: ops, t: tl };
    return tl;
  }
  // the levels of a log, lowest first: [{key, id, name, z, elevation, source, n (elements on it)}]
  function levels(ops) {
    var T = timeline(ops), out = [];
    T.levels.forEach(function (L) { out.push({ key: L.key, id: L.id, name: L.name, z: L.z, z0: L.z0, elevation: L.elevation, source: L.source, n: (T.bound.get(L.key) || []).length, top: (T.topBound.get(L.key) || []).length }); });
    return out.sort(function (a, b) { return a.z - b.z || a.id - b.id; });
  }
  function level(ops, key) { var L = timeline(ops).levels.get(k(key)); return L || null; }
  function zFinal(ops, key) { var L = level(ops, key); return L ? L.z : null; }
  // a top-bound wall's height after every level edit (spec §1.3): zFinal(top) + top.offset − (base.z + zFinal(level) − zAtRow(level)).
  //   hypo = {key, z}: the height IF that level were at z (a level edit's own check). null = not top-bound / its top level is not active.
  function topHeight(ops, o, hypo) {
    var T = timeline(ops), P = par(o), tp = T.top.get(String(o.id)); if (!tp) return null;
    var Lt = T.levels.get(tp.key); if (!Lt) return null;
    var zOf = function (L) { return hypo && String(hypo.key) === L.key ? +hypo.z : L.z; };
    var base = +((P.base && P.base.z) || 0), lk = T.levelOf.get(String(o.id)), Lb = lk != null ? T.levels.get(lk) : null;
    if (Lb && T.zAtRow.has(String(o.id))) base += zOf(Lb) - T.zAtRow.get(String(o.id));
    return zOf(Lt) + tp.offset - base;
  }
  // the touch set of ONE level row (SPEC_INCREMENTAL_FOLD §3.1): what stands on the level + the walls whose top is up to it. The ride closures
  // are added by the caller (bonsai_kernel.js _touchHost, the relation index it already holds). An undone row reads the same sets.
  function touchOf(o, ops) {
    if (o.op_type === 'GEOM_LEVEL') return { moved: [], top: [] };
    var P = par(o), T = timeline(ops), key = k(P.parent);
    if (P.path !== 'z' || key == null) return { moved: [], top: [] };
    return { moved: (T.bound.get(key) || []).slice(), top: (T.topBound.get(key) || []).slice() };
  }
  // ── the pure checks of spec §1.4 (the scene-reading ones — opening-above-top — are the caller's, through designer_param.js check) ──
  function refuse(reason, why, extra) { return Object.assign({ ok: false, reason: reason, why: why }, extra || {}); }
  function checkName(ops, name, exceptKey) {
    var n = String(name == null ? '' : name).trim(); if (!n) return refuse('no-name', 'a level needs a name');
    var clash = levels(ops).filter(function (L) { return L.key !== k(exceptKey) && L.name.toLowerCase() === n.toLowerCase(); })[0];
    return clash ? refuse('name-taken', 'level "' + clash.name + '" (#' + clash.key + ') already has that name') : null;
  }
  function checkNew(ops, name, z, extraNames) {
    var c = checkName(ops, name); if (c) return c;
    if ((extraNames || []).some(function (x) { return String(x).toLowerCase() === String(name).trim().toLowerCase(); })) return refuse('name-taken', 'the model already has a storey named "' + String(name).trim() + '"');
    if (z === '' || z == null || !isFinite(+z)) return refuse('value-out-of-range', 'the height must be a number (typed ' + z + ')');
    return null;
  }
  // checkSet(ops, key, path, value) → null | refusal. Every top-bound wall the edit changes keeps a height > 0 (the whole edit refused, named).
  function checkSet(ops, key, path, value) {
    var L = level(ops, key); if (!L) return refuse('no-target', 'level #' + key + ' is not an active level of this model');
    if (L.source && L.source.model) return refuse('level-from-model', 'level "' + L.name + '" is a storey of the opened model ' + L.source.model + ': its own elements are not bound to it, so they would not follow — add a level of your own to move (owner question SPEC_LEVELS_JOINS §5 Q1)');
    if (path === 'name') { if (String(value).trim() === L.name) return refuse('value-unchanged', 'the level is already named "' + L.name + '"'); return checkName(ops, value, key); }
    if (path !== 'z') return refuse('path-not-editable', '"' + path + '" is not editable on a level (z= its height, name= its name)');
    if (value === '' || value == null || !isFinite(+value)) return refuse('value-out-of-range', 'the height must be a number (typed ' + value + ')');
    if (Math.abs(+value - L.z) < 1e-12) return refuse('value-unchanged', 'level "' + L.name + '" is already at ' + L.z);
    var T = timeline(ops), walls = [];
    (T.topBound.get(L.key) || []).concat(T.bound.get(L.key) || []).forEach(function (f) { if (walls.indexOf(f) < 0 && T.top.has(String(f))) walls.push(f); });
    var byId = new Map(ops.map(function (o) { return [String(o.id), o]; })), heights = {};
    for (var i = 0; i < walls.length; i++) {
      var o = byId.get(String(walls[i])); if (!o) continue;
      var h = topHeight(ops, o, { key: L.key, z: +value }); heights[String(walls[i])] = h;
      if (!(h > 1e-9)) return refuse('top-not-above-base', 'wall #' + walls[i] + ' is up to a level: at ' + value + ' its height would be ' + (h == null ? '?' : h.toFixed(3)) + ' m', { fid: walls[i] });
    }
    return { ok: true, level: L, heights: heights, walls: walls };
  }
  return { TAG: TAG, BOUND: BOUND, isLevelRow: isLevelRow, hasLevelRows: hasLevelRows, timeline: timeline, levels: levels, level: level, zFinal: zFinal,
    topHeight: topHeight, touchOf: touchOf, checkName: checkName, checkNew: checkNew, checkSet: checkSet };
});
