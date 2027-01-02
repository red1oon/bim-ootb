// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// cable_way.js: the saved way of one cable, waypoint by waypoint: which part the cable lies in there, by the name the file gives it, and the metres from the first panel.
// Spec: bim-compiler prompts/datacentre_cabling.md §B9. Witness: viewer/tests/witness_cable_phone.js. Screen: viewer/cable_way_view.js. The routes: common/cable_route.js, written by common/cabling_model.js write().
//
// READ ONLY. The waypoints are the route's own points (cable_routes.points), nothing between them. A saved route names no part, so the part is read from where its ends and its middle line stand in the same file
// (port_elements, port_boxes), and the metres are added up as the walk added them: an arc by its arc, a joint by the distance it was found with (joints_found, an overlap adds nothing), from tray to panel square.
// Pure: a database handle comes in, no page, no clock.
(function (root) {
  'use strict';
  var EPS = 3e-4;      // the file keeps a way to a tenth of a millimetre

  function through(a, b) { return (typeof module !== 'undefined' && module.exports ? require('./cable_route.js') : root.CableRoute).throughTwo(a, b); }      // the arc of a bend, as the walk measures it
  function rows(db, sql, p) { var r = db.exec(sql, p || []); return r.length ? r[0].values : []; }
  function has(db, t) { return rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", [t]).length > 0; }
  function dist(a, b) { return Math.sqrt([0, 1, 2].reduce(function (s, k) { var d = a[k] - b[k]; return s + d * d; }, 0)); }
  function square(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }

  // what stands at each of these points: the ends there, and the straight parts whose middle line runs through it
  function standing(db, pts) {
    var at = pts.map(function () { return { ends: [], boxes: [] }; }), grid = new Map(), K = function (v) { return Math.round(v * 100); };
    pts.forEach(function (p, i) { for (var x = -1; x < 2; x++) for (var y = -1; y < 2; y++) for (var z = -1; z < 2; z++) { var k = (K(p[0]) + x) + ',' + (K(p[1]) + y) + ',' + (K(p[2]) + z), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); } });
    rows(db, 'SELECT port_guid, element_guid, local_x, local_y, local_z, dir_x, dir_y, dir_z FROM port_elements').forEach(function (v) {
      (grid.get(K(v[2]) + ',' + K(v[3]) + ',' + K(v[4])) || []).forEach(function (i) { if (dist(pts[i], [v[2], v[3], v[4]]) < EPS) at[i].ends.push({ id: v[0], part: v[1], p: [v[2], v[3], v[4]], o: [v[5], v[6], v[7]] }); }); });
    var straight = {};
    rows(db, 'SELECT element_guid, cx, cy, cz, wx, wy, wz, hw FROM port_boxes').forEach(function (v) { straight[v[0]] = 1;
      pts.forEach(function (p, i) { var d = [p[0] - v[1], p[1] - v[2], p[2] - v[3]], t = d[0] * v[4] + d[1] * v[5] + d[2] * v[6]; if (Math.abs(t) > v[7] + EPS) return;
        if (dist(d, [v[4] * t, v[5] * t, v[6] * t]) < EPS) at[i].boxes.push(v[0]); }); });
    at.forEach(function (a) { a.parts = a.boxes.concat(a.ends.map(function (e) { return e.part; })); });
    return { at: at, straight: straight };
  }
  function common(a, b) { return a.filter(function (x, i) { return b.indexOf(x) >= 0 && a.indexOf(x) === i; }); }

  /** The way of one run. null = no such run or no way at all in this file. {why} = it was not followed. Else {stops: [{x, y, z, part, name, cls, m}], metres, end_m, unnamed}. */
  function of(db, run_id) {
    if (!has(db, 'cable_routes')) return null;
    var r = rows(db, 'SELECT metres, why, points FROM cable_routes WHERE run_id = ?', [run_id])[0]; if (!r) return null;
    if (r[0] === null) return { why: r[1] || 'unknown', stops: [] };
    var pts = JSON.parse(r[2] || '[]'), n = pts.length; if (n < 2) return { stops: [], metres: r[0] };
    var ports = has(db, 'port_elements') && has(db, 'port_boxes'), S = ports ? standing(db, pts) : { at: pts.map(function () { return { ends: [], boxes: [], parts: [] }; }), straight: {} }, at = S.at;
    var found = {}; if (has(db, 'joints_found')) rows(db, 'SELECT end_a, end_b, part_b, rule, distance_m FROM joints_found').forEach(function (v) { (found[v[0]] = found[v[0]] || []).push({ to: v[1], part: v[2], rule: v[3], m: v[4] }); });
    var jointOf = function (a, b, far) { for (var i = 0; i < a.ends.length; i++) { var l = found[a.ends[i].id] || []; for (var j = 0; j < l.length; j++) if (l[j].to ? b.ends.some(function (e) { return e.id === l[j].to; }) : b.boxes.indexOf(l[j].part) >= 0 && (!far || a.boxes.indexOf(l[j].part) < 0)) return l[j]; } return null; };      // far: two places. An end that stands on the middle line already is joined there, and what follows is the part
    var run = has(db, 'cable_runs') ? rows(db, 'SELECT from_guid, to_guid FROM cable_runs WHERE run_id = ?', [run_id])[0] || [] : [];
    // each stretch: the part it runs through (null = a joint between two parts) and its metres
    var legs = [];
    for (var i = 0; i + 1 < n; i++) {
      var p = pts[i], q = pts[i + 1], a = at[i], b = at[i + 1], far = dist(p, q) >= EPS;
      if (i === 0 || i === n - 2) { legs.push({ part: i ? run[1] : run[0], m: square(p, q) }); continue; }
      var j = jointOf(a, b, far) || jointOf(b, a, far); if (j) { legs.push({ part: null, m: j.rule === 'overlap' ? 0 : j.to ? j.m : dist(p, q) }); continue; }
      var both = common(a.parts, b.parts);
      if (!both.length && i + 2 < n) both = common(a.parts, at[i + 2].parts);      // the middle of a part with three ends and more is the end of none: the part before it goes on behind it
      if (!both.length && i) both = common(at[i - 1].parts, b.parts);
      var x = both.filter(function (g) { return S.straight[g]; })[0] || both[0] || null, ea = x && a.ends.filter(function (e) { return e.part === x; })[0], eb = x && b.ends.filter(function (e) { return e.part === x; })[0];
      if (!far) x = null;      // two ends at one point: a joint, whatever else stands there
      legs.push({ part: x, m: x && !S.straight[x] && ea && eb ? through(ea, eb) : dist(p, q) });
    }
    var name = {}, stops = [], m = 0; rows(db, 'SELECT guid, element_name, ifc_class FROM elements_meta').forEach(function (v) { name[v[0]] = v; });
    pts.forEach(function (p, i) {
      var prev = stops[stops.length - 1]; if (i) m += legs[i - 1].m;
      var k = i; while (k < legs.length && !legs[k].part) k++; var part = i === n - 1 ? run[1] : k < legs.length ? legs[k].part : null;      // the part the cable goes on in
      if (i === n - 2 && i > 1) { for (k = i - 1; k > 1 && !legs[k].part; k--); part = legs[k].part || at[i].boxes[0]; }      // the last place on the trays: still in its tray, the panel comes next
      if (prev && i < n - 1 && dist(p, [prev.x, prev.y, prev.z]) < EPS) { prev.part = part; prev.m = m; return; }
      stops.push({ x: p[0], y: p[1], z: p[2], part: part || null, m: m });
    });
    stops.forEach(function (s) { var v = s.part && name[s.part]; s.name = v ? v[1] || null : null; s.cls = v ? v[2] : null; });
    return { stops: stops, metres: r[0], unnamed: stops.filter(function (s) { return !s.name; }).length, legs: legs };
  }

  var API = { of: of };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.CableWay = API;
})(typeof window !== 'undefined' ? window : this);
