// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// model_now.js — §MODEL-NOW (prompts/SPEC_MOVE_GRID.md §10 — Witness: W-GRID-STALE): the open building as it stands after the edits, for whoever walks it, and
// which walked services are out of date. Read the log after every run. Pure: no DOM, no scene. Metres.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ModelNow = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var EPS = 1e-3, AT_WALL = 0.6, THIN = 1;
  function same(a, b) { for (var i = 0; i < 6; i++) if (Math.abs(a[i] - b[i]) > EPS) return false; return true; }
  function rows(db, sql) { var r = db.exec(sql); return r.length ? r[0].values : []; }
  function has(db, t, c) { return rows(db, "SELECT name FROM pragma_table_info('" + t + "')").some(function (v) { return v[0] === c; }); }
  // the walls and columns of before with how far each went, on each axis (0 = seen across x, 1 = across y)
  function holds(was, now, clsOf) {
    var H = [[], []]; Object.keys(was).forEach(function (g) { var b = was[g], n = now[g]; if (!n || !/^Ifc(Wall|Column|CurtainWall)/.test(clsOf[g] || '')) return;
      [0, 1].forEach(function (k) { var t = b[2 * k + 1] - b[2 * k], l = b[2 * (1 - k) + 1] - b[2 * (1 - k)]; if (t <= THIN && t <= l) H[k].push({ b: b, d: (n[2 * k] + n[2 * k + 1] - b[2 * k] - b[2 * k + 1]) / 2 }); }); });
    return H;
  }
  // sideShift(room box, side 0..3, H): how far that side goes: with the nearest wall it stands at, else 0
  function sideShift(r, s, H) {
    var k = s >> 1, o = 2 * (1 - k), v = r[s], best = 0, bd = AT_WALL;
    H[k].forEach(function (h) { var b = h.b; if (Math.min(b[o + 1], r[o + 1]) - Math.max(b[o], r[o]) <= 0.05 || Math.min(b[5], r[5]) - Math.max(b[4], r[4]) <= 0.05) return;
      var q = Math.max(0, b[2 * k] - v, v - b[2 * k + 1]); if (q < bd) { bd = q; best = h.d; } }); return best;
  }
  function follow(r, H) { var o = r.slice(); for (var s = 0; s < 4; s++) o[s] += sideShift(r, s, H); return o; }
  // apply(db, was, now, gone) → counts. db: a COPY the caller owns. was / now: {guid: box} of the held elements; gone: guids that were deleted.
  function apply(db, was, now, gone) {
    var clsOf = {}, st = { moved: 0, resized: 0, gone: 0, rooms: 0, roomsClosed: 0 }; rows(db, 'SELECT guid, ifc_class FROM elements_meta').forEach(function (v) { clsOf[v[0]] = v[1]; });
    var H = holds(was, now, clsOf), inst = has(db, 'element_instances', 'guid'), at = {}; rows(db, 'SELECT guid, center_x, center_y, center_z FROM element_transforms').forEach(function (v) { at[v[0]] = v; });
    var shift = DictSave.prepare(db, 'update', 'element_transforms', ['center_x', 'center_y', 'center_z'], ['guid']), box = DictSave.prepare(db, 'update', 'element_transforms', ['center_x', 'center_y', 'center_z', 'rotation_x', 'rotation_y', 'rotation_z', 'bbox_x', 'bbox_y', 'bbox_z'], ['guid']);
    Object.keys(was).forEach(function (g) { var b = was[g], n = now[g], c = at[g]; if (!n || !c || same(b, n)) return; var d = [0, 1, 2].map(function (k) { return (n[2 * k] + n[2 * k + 1] - b[2 * k] - b[2 * k + 1]) / 2; });
      if ([0, 1, 2].every(function (k) { return Math.abs((n[2 * k + 1] - n[2 * k]) - (b[2 * k + 1] - b[2 * k])) <= EPS; })) { shift.run([c[1] + d[0], c[2] + d[1], c[3] + d[2], g]); st.moved++; return; }
      box.run([(n[0] + n[1]) / 2, (n[2] + n[3]) / 2, (n[4] + n[5]) / 2, 0, 0, 0, n[1] - n[0], n[3] - n[2], n[5] - n[4], g]); if (inst) DictSave.remove(db, 'element_instances', { guid: g }); st.resized++; });
    shift.free(); box.free();
    (gone || []).forEach(function (g) { if (!at[g]) return; DictSave.remove(db, 'element_transforms', { guid: g }); st.gone++; });
    var room = function (v, put, drop) {   // v: [key, cx, cy, cz, sx, sy, sz]
      if (v[1] == null || !(v[4] > 0) || !(v[5] > 0)) return; var z = v[3] || 0, h = v[6] || 0, r = [v[1] - v[4] / 2, v[1] + v[4] / 2, v[2] - v[5] / 2, v[2] + v[5] / 2, z - h / 2, z + h / 2], n = follow(r, H); if (same(r, n)) return;
      if (n[1] - n[0] < 0.1 || n[3] - n[2] < 0.1) { drop(v[0]); st.roomsClosed++; return; } put([(n[0] + n[1]) / 2, (n[2] + n[3]) / 2, n[1] - n[0], n[3] - n[2], v[0]]); st.rooms++; };
    if (has(db, 'ifc_spaces', 'size_x')) rows(db, 'SELECT guid, center_x, center_y, center_z, size_x, size_y, size_z FROM ifc_spaces').forEach(function (v) {
      room(v, function (n) { DictSave.update(db, 'ifc_spaces', { center_x: n[0], center_y: n[1], size_x: n[2], size_y: n[3] }, { guid: n[4] }); }, function (g) { DictSave.remove(db, 'ifc_spaces', { guid: g }); }); });
    rows(db, "SELECT m.guid, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcSpace'").forEach(function (v) {
      if (was[v[0]]) return; room(v, function (n) { DictSave.update(db, 'element_transforms', { center_x: n[0], center_y: n[1], bbox_x: n[2], bbox_y: n[3] }, { guid: n[4] }); }, function (g) { DictSave.remove(db, 'element_transforms', { guid: g }); }); });
    // rooms the file keeps in spatial_structure (a resident's): brought along into ifc_spaces, the table a walk asks first (disc_walker.js spacesOf); what the walker made itself ('RM_', '≈') is no stated room
    if (!has(db, 'ifc_spaces', 'guid') && has(db, 'spatial_structure', 'size_x')) {
      var stay = st.rooms + st.roomsClosed, keep = []; rows(db, "SELECT s.guid, s.center_x, s.center_y, s.center_z, s.size_x, s.size_y, s.size_z, s.name, s.object_type, p.name FROM spatial_structure s LEFT JOIN spatial_structure p ON p.guid = s.parent_guid WHERE s.type='IfcSpace' AND s.center_x IS NOT NULL").forEach(function (v) {
        if (/^RM_/.test(v[0]) || /≈/.test(v[7] || '')) return; var r = v.slice(1, 7), out = false; room(v, function (n) { r = [n[0], n[1], v[3], n[2], n[3], v[6]]; }, function () { out = true; }); if (!out) keep.push([v[0], v[7], v[9] || 'Unknown', v[8]].concat(r)); });
      if (st.rooms + st.roomsClosed > stay && keep.length) {
        db.run('CREATE TABLE IF NOT EXISTS ifc_spaces (guid TEXT PRIMARY KEY, name TEXT, long_name TEXT, storey TEXT, object_type TEXT, predefined_type TEXT, center_x REAL, center_y REAL, center_z REAL, size_x REAL, size_y REAL, size_z REAL)');
        var put = DictSave.prepare(db, 'insert', 'ifc_spaces', ['guid', 'name', 'storey', 'object_type', 'center_x', 'center_y', 'center_z', 'size_x', 'size_y', 'size_z']); keep.forEach(function (k) { put.run(k); }); put.free();
      }
    }
    return st;
  }
  // ── §10.3 / §10.4: over the active rows of the log ([{id, op_type, gid, parameters}], oldest first) ──
  var WALK = /^dw(walk|chain|fit|asm|rr|drawn|yield)-(.+)-\d+$/, EDIT = { GEOM_GRID_MOVE: 1, GEOM_MOVE: 1, GEOM_ROTATE: 1, GEOM_SCALE: 1, GEOM_PARAM: 1, GEOM_LEVEL_SET: 1, GEOM_ROOM_MOVE: 1 };
  function discOf(gid) { var m = WALK.exec(gid || ''); return m ? m[2] : null; }
  // walked(ops) → {disc: {rows: [ids of that service, with the edits made on them], last: the newest id of its walk}}
  function walked(ops) {
    var W = {}, owner = {}; ops.forEach(function (o) { var d = discOf(o.gid), P = o.parameters || {};
      if (d == null) { var p = P.parent != null ? P.parent : P.featureId; d = o.op_type !== 'GEOM_CUT' && p != null ? owner[p] : null; if (d == null) return; W[d].rows.push(o.id); return; }
      var w = W[d] = W[d] || { rows: [], last: 0, n: 0 }; w.rows.push(o.id); owner[o.id] = d; if (/^dwwalk-/.test(o.gid)) { w.last = Math.max(w.last, o.id); w.n++; } });
    return W;
  }
  // stale(ops) → [{disc, n, since}]: the services whose walk is older than an active edit of the building itself
  function stale(ops) {
    var W = walked(ops), own = {}, edit = 0; Object.keys(W).forEach(function (d) { W[d].rows.forEach(function (i) { own[i] = 1; }); });
    ops.forEach(function (o) { if (!EDIT[o.op_type] || own[o.id]) return; var C = o.op_type === 'GEOM_GRID_MOVE' && (o.parameters || {}).commands; if (C && C.every(function (c) { return own[c.featureId]; })) return; if (o.id > edit) edit = o.id; });
    return Object.keys(W).filter(function (d) { return W[d].n && edit > W[d].last; }).sort().map(function (d) { return { disc: d, n: W[d].n, since: edit }; });
  }
  return { apply: apply, walked: walked, stale: stale, discOf: discOf };
});
