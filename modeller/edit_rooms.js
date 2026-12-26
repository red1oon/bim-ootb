// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// edit_rooms.js — §EDIT-ROOMS (prompts/SPEC_MOVE_GRID.md §9 — Witness: W-GRID-LOST-ROOM): which rooms an edit closes. Read the log after every run.
// The ONE room walker (viewer/lib/room_walker.js) is asked twice on a throwaway copy of the open database, with the elements where they stood before and after the
// edit. It counts; it never writes a room into the model. Pure: no DOM, no scene. Metres.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../common/dict_save.js'));
  else root.EditRooms = factory(root.DictSave);
})(typeof self !== 'undefined' ? self : this, function (DictSave) {
  'use strict';
  var ROOM_MIN = 1.4;   // m²: the smallest room measured in room_templates.json (a utility room of Duplex). Below it are ducts and corners, which come and go with the walker's 0.2 m cells
  function area(q) { return q.sx * q.sy; }
  function shared(p, q) {   // the floor two rooms share, by their rectangles
    var s = 0; p.rects.forEach(function (a) { q.rects.forEach(function (b) {
      var w = Math.min(a.cx + a.sx / 2, b.cx + b.sx / 2) - Math.max(a.cx - a.sx / 2, b.cx - b.sx / 2), h = Math.min(a.cy + a.sy / 2, b.cy + b.sy / 2) - Math.max(a.cy - a.sy / 2, b.cy - b.sy / 2);
      if (w > 0 && h > 0) s += w * h; }); }); return s;
  }
  function floor(r) { return r.rects.reduce(function (s, q) { return s + area(q); }, 0); }
  function covers(r, x, y) { return r.rects.some(function (q) { return Math.abs(x - q.cx) <= q.sx / 2 && Math.abs(y - q.cy) <= q.sy / 2; }); }
  // match(before, after) → {lost, gained}: each room of after answers for the ONE room of before it shares most with
  function match(before, after) {
    var pairs = [], b = {}, a = {};
    before.forEach(function (p, i) { after.forEach(function (q, j) { if (p.storey !== q.storey) return; var s = shared(p, q); if (s > 0 && (covers(q, p.cx, p.cy) || s >= Math.min(floor(p), floor(q)) / 2)) pairs.push([s, i, j]); }); });
    pairs.sort(function (p, q) { return q[0] - p[0] || p[1] - q[1] || p[2] - q[2]; }).forEach(function (p) { if (b[p[1]] || a[p[2]]) return; b[p[1]] = 1; a[p[2]] = 1; });
    return { lost: before.filter(function (_, i) { return !b[i]; }), gained: after.filter(function (_, j) { return !a[j]; }) };
  }
  // roomsAt(db, boxes, guidOf, drawn, walker): the walker's rooms with every element at its box. drawn: {fid: ifc class} of what has no row in the file
  function roomsAt(db, boxes, guidOf, drawn, walker) {
    var put = DictSave.prepare(db, 'replace', 'element_transforms', ['guid', 'center_x', 'center_y', 'center_z', 'bbox_x', 'bbox_y', 'bbox_z']), row = DictSave.prepare(db, 'insertIgnore', 'elements_meta', ['guid', 'ifc_class', 'discipline', 'storey']);
    Object.keys(boxes).forEach(function (f) { var b = boxes[f], g = guidOf[f]; if (g == null) { if (!drawn[f]) return; g = 'drawn:' + f; row.run([g, drawn[f], 'ARC', 'Unknown']); }
      put.run([g, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2, b[1] - b[0], b[3] - b[2], b[5] - b[4]]); });
    put.free(); row.free();
    return walker.compileRooms(db).rooms;
  }
  // compare({SQL, bytes, before, after, guidOf, drawn, walker}) → {state: 'JUDGED', before, after, lost, gained} | {state: 'NOT_JUDGED', reason}
  function compare(o) {
    if (!o.walker || !o.walker.compileRooms) return { state: 'NOT_JUDGED', reason: 'the room walker did not load' };
    if (!o.SQL || !o.bytes) return { state: 'NOT_JUDGED', reason: 'no building is open' };
    var at = function (boxes) { var db = new o.SQL.Database(new Uint8Array(o.bytes)); try { return roomsAt(db, boxes, o.guidOf || {}, o.drawn || {}, o.walker); } finally { db.close(); } };
    var b = at(o.before);
    var a = at(o.after), m = match(b, a), real = function (r) { return r.area >= ROOM_MIN; }, nb = b.filter(real).length;
    if (!nb) return { state: 'NOT_JUDGED', reason: 'no closed room was found before the edit' };
    var lost = m.lost.filter(real), gained = m.gained.filter(real), say = function (r) { return { name: String(r.name || '').replace(/^[⚠≈]\s*/, ''), storey: r.storey, area: Math.round(r.area * 10) / 10 }; };
    return { state: 'JUDGED', before: nb, after: nb - lost.length + gained.length, lost: lost.map(say), gained: gained.map(say) };
  }
  return { compare: compare, match: match, ROOM_MIN: ROOM_MIN };
});
