// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// cabling_model.js: the cabling walker without its screen. Reads a building file that states its trays' ends, walks the joints, follows the cables of its list, and writes the result back.
// Spec: bim-compiler prompts/datacentre_cabling.md §B3, §B5, §B8. Witness: common/tests/witness_cabling_model.js, viewer/tests/witness_joint_find.js (the joints kept). Screen: modeller/cable_walker.js. The walking: common/joint_walk.js, common/cable_route.js.
//
// The engineer's list is the truth; a route is the check beside it. What he leaves at a panel, and a crossing no tray shows, are never added by rule: usual() and crossing() only say what to ASK.
// Pure: a database handle comes in, no page, no clock.
(function (root) {
  'use strict';
  var J = typeof module !== 'undefined' && module.exports ? require('./joint_walk.js') : root.JointWalk;
  var C = typeof module !== 'undefined' && module.exports ? require('./cable_route.js') : root.CableRoute;
  var DictSave = root.DictSave || (typeof module !== 'undefined' && module.exports ? require('./dict_save.js') : null);

  // the settings of a walk, as the person sees them (§B3). slack is told apart and never in a length
  var SETTINGS = [
    { key: 'reach_m', label: 'Gap a joint may close', unit: 'm', value: 1, min: 0, max: 3 },
    { key: 'panel_reach_m', label: 'From a panel to its tray, at most', unit: 'm', value: 3, min: 0.5, max: 10 },
    { key: 'end_m', label: 'Cable left at each panel', unit: 'm', value: 0, min: 0, max: 50 },
    { key: 'slack_pct', label: 'Slack for cutting', unit: '%', value: 5, min: 0, max: 50 }];
  var CROSS_M = 2.0;       // how far apart two trays may be for the question "do the cables cross here?"
  var CROSS_SHY_M = 3.0;   // in the search for that question each crossing counts so much more: as few as will do
  var LONG_M = 10;         // a route so much longer than the engineer's is worth the question

  function defaults() { var o = {}; SETTINGS.forEach(function (s) { o[s.key] = s.value; }); return o; }
  function rows(db, sql) { var r = db.exec(sql); return r.length ? r[0].values : []; }
  function states(db) { try { return rows(db, 'SELECT COUNT(*) FROM port_boxes')[0][0] > 0; } catch (e) { return false; } }

  function read(db) {
    if (!states(db)) return null;
    var m = { ends: [], joints: [], sides: [], runs: [], box: new Map() };
    m.ends = rows(db, 'SELECT port_guid, element_guid, local_x, local_y, local_z, dir_x, dir_y, dir_z FROM port_elements ORDER BY rowid').map(function (v) { return { id: v[0], part: v[1], p: [v[2], v[3], v[4]], o: [v[5], v[6], v[7]] }; });
    m.joints = rows(db, 'SELECT port_a_guid, port_b_guid FROM port_connections ORDER BY rowid').map(function (v) { return [v[0], v[1]]; });
    m.sides = rows(db, 'SELECT element_guid, cx, cy, cz, ux, uy, uz, vx, vy, vz, wx, wy, wz, hu, hv, hw FROM port_boxes ORDER BY rowid').map(function (v) { return { part: v[0], c: [v[1], v[2], v[3]], ax: [[v[4], v[5], v[6]], [v[7], v[8], v[9]], [v[10], v[11], v[12]]], h: [v[13], v[14], v[15]] }; });
    try { m.runs = rows(db, 'SELECT run_id, label_from, label_to, from_guid, to_guid, length_m FROM cable_runs ORDER BY rowid').map(function (v) { return { id: v[0], label_from: v[1], label_to: v[2], from_guid: v[3], to_guid: v[4], length_m: v[5], cables: null, od_mm: null, spec: null, steps: [] }; }); } catch (e) { m.runs = []; }      // a file with trays and no list: joints can be walked, no cable offered
    var of = new Map(); m.runs.forEach(function (r) { of.set(r.id, r); });
    try { rows(db, 'SELECT run_id, cables, od_mm, spec FROM cable_runs').forEach(function (v) { var r = of.get(v[0]); r.cables = v[1]; r.od_mm = v[2]; r.spec = v[3]; }); } catch (e) { /* a file made before §B6.1b: a run is one cable */ }
    try { rows(db, 'SELECT run_id, step, seq, qty, unit, done_qty, start, finish FROM cable_steps ORDER BY seq, rowid').forEach(function (v) { var r = of.get(v[0]); if (r) r.steps.push({ step: v[1], seq: v[2], qty: v[3], unit: v[4], done_qty: v[5], start: v[6], finish: v[7] }); }); } catch (e) { /* the list states no steps */ }
    if (m.runs.length) rows(db, 'SELECT element_guid, minX, minY, minZ, maxX, maxY, maxZ FROM cable_panels').forEach(function (v) { m.box.set(v[0], { min: [v[1], v[2], v[3]], max: [v[4], v[5], v[6]] }); });
    return m;
  }

  // confirmed: [{end, part, distance_m}] a person said yes to
  function walk(model, settings, confirmed) {
    var w = J.walk(model, { reach_m: settings.reach_m });
    w.confirmed = (confirmed || []).map(function (c) { return { end: c.end, rule: 'confirmed', to: null, part: c.part, distance_m: c.distance_m, inferred: false }; });
    w.net = C.build(model, { joined: w.joined.concat(w.confirmed) });
    return w;
  }
  function follow(model, walked, run, settings) {
    var r = C.follow(walked.net, model.box.get(run.from_guid) || null, model.box.get(run.to_guid) || null, settings); r.id = run.id; return r;
  }
  // what the person reads: the way, what is left at the two panels, the slack beside it
  function told(route, settings) { var m = route.metres + 2 * settings.end_m; return { metres: m, slack_m: m * settings.slack_pct / 100 }; }

  function middle(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[a.length >> 1] : null; }
  // the engineer's lengths beside the routes: what he adds as a rule, for the question "add so much at each panel?"
  function usual(model, routes, settings) {
    var d = []; routes.forEach(function (r, i) { var L = model.runs[i].length_m; if (!r.why && L) d.push(L - told(r, settings).metres); });
    var mid = middle(d); if (d.length < 10) return null;
    return { runs: d.length, middle_m: mid, each_end_m: Math.round(mid * 5) / 10, steady: middle(d.map(function (x) { return Math.abs(x - mid); })) < Math.abs(mid) };      // steady: most runs are nearer to that figure than to none
  }

  // the next place to ask about: trays stop, others go on within CROSS_M, and cables that now go the long way round would come to the engineer's length over it
  function crossing(model, walked, routes, settings, refused) {
    var E = new Map(), no = new Set(refused || []), cands = []; model.ends.forEach(function (e) { E.set(e.id, e); });
    var extra = usual(model, routes, settings), add = extra && extra.steady ? extra.middle_m : 0, long = [];
    routes.forEach(function (r, i) { var L = model.runs[i].length_m; if (r.why === 'gap' || (!r.why && L && told(r, settings).metres + add > L + LONG_M)) long.push(i); });
    if (!long.length) return null;
    var cell = 4, g = new Map(); function k(v) { return Math.floor(v / cell); }
    model.sides.forEach(function (s) { var r = [0, 1, 2].map(function (i) { return Math.abs(s.ax[2][i]) * s.h[2]; }); for (var x = k(s.c[0] - r[0]); x <= k(s.c[0] + r[0]); x++) for (var y = k(s.c[1] - r[1]); y <= k(s.c[1] + r[1]); y++) for (var z = k(s.c[2] - r[2]); z <= k(s.c[2] + r[2]); z++) { var q = x + ',' + y + ',' + z; if (!g.has(q)) g.set(q, []); g.get(q).push(s); } });
    walked.left.forEach(function (l) {
      var e = E.get(l.end), seen = new Set([e.part]), near = [];
      for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) for (var n = -1; n < 2; n++) (g.get((k(e.p[0]) + i) + ',' + (k(e.p[1]) + j) + ',' + (k(e.p[2]) + n)) || []).forEach(function (s) {
        if (seen.has(s.part)) return; seen.add(s.part);
        var d = [e.p[0] - s.c[0], e.p[1] - s.c[1], e.p[2] - s.c[2]], t = d[0] * s.ax[2][0] + d[1] * s.ax[2][1] + d[2] * s.ax[2][2]; t = Math.max(-s.h[2], Math.min(s.h[2], t));
        var m = Math.sqrt([0, 1, 2].reduce(function (a, q) { var v = d[q] - s.ax[2][q] * t; return a + v * v; }, 0)); if (m < CROSS_M && !no.has(e.id + '>' + s.part)) near.push({ end: e.id, rule: 'asked', to: null, part: s.part, distance_m: m, shy_m: CROSS_SHY_M });
      });
      near.sort(function (a, b) { return a.distance_m - b.distance_m; }); cands = cands.concat(near.slice(0, 6));
    });
    var net = C.build(model, { joined: walked.joined.concat(walked.confirmed, cands) }), by = new Map();
    long.forEach(function (i) {
      var run = model.runs[i], L = run.length_m, a = C.follow(net, model.box.get(run.from_guid), model.box.get(run.to_guid), settings); if (a.why) return;
      var asked = a.found.filter(function (s) { return s.rule === 'asked'; }), now = routes[i]; if (!asked.length) return;
      if (!now.why && L && Math.abs(told(a, settings).metres + add - L) >= Math.abs(told(now, settings).metres + add - L)) return;      // his figure does not speak for it
      var key = asked.map(function (s) { return s.end + '>' + s.part; }).sort().join('|'), q = by.get(key); if (!q) by.set(key, q = { crossings: asked, runs: [], saves_m: 0 });
      q.runs.push(run.id); q.saves_m += now.why ? 0 : now.metres - a.metres;
    });
    var best = null; by.forEach(function (q) { if (!best || q.runs.length > best.runs.length || (q.runs.length === best.runs.length && q.saves_m > best.saves_m)) best = q; });
    if (!best) return null;
    best.long = long.length; best.widest_m = Math.max.apply(null, best.crossings.map(function (s) { return s.distance_m; }));
    best.crossings = best.crossings.map(function (s) { return { end: s.end, part: s.part, distance_m: s.distance_m, at: E.get(s.end).p }; });
    return best;
  }

  // the way as it is seen: from the middle of the one panel over the trays to the middle of the other. Two panels at one tray have no way between them but this (32 of 151 on the Data Centre)
  function wayOf(model, run, route) {
    var mid = function (g) { var b = model.box.get(g); return b ? [[0, 1, 2].map(function (k) { return (b.min[k] + b.max[k]) / 2; })] : []; };
    return mid(run.from_guid).concat(route.points, mid(run.to_guid)).map(function (p) { return p.map(function (x) { return Math.round(x * 1e4) / 1e4; }); });
  }

  // the result into a building file (a copy: the caller's). Every run of the list has a row: followed, or why not.
  // walked: the walk the routes were made over. Every joint it found, and every crossing a person said yes to, is a row of joints_found (§B8): a connection between two parts, never an element.
  // The joints the model states stay in port_connections alone. end_b is empty where an end runs into the side of a part (side) or a person joined it to one (confirmed)
  function write(db, model, routes, settings, walked) {
    db.run('CREATE TABLE IF NOT EXISTS cable_routes (run_id TEXT PRIMARY KEY, metres REAL, tray_m REAL, drops_m REAL, joints_m REAL, inferred INTEGER, confirmed INTEGER, why TEXT, gap_m REAL, points TEXT)');
    db.run('CREATE TABLE IF NOT EXISTS cable_settings (key TEXT PRIMARY KEY, value TEXT)');
    DictSave.clear(db, 'cable_routes');
    DictSave.clear(db, 'cable_settings');
    db.run('CREATE TABLE IF NOT EXISTS joints_found (seq INTEGER PRIMARY KEY, end_a TEXT, part_a TEXT, end_b TEXT, part_b TEXT, rule TEXT, distance_m REAL, x REAL, y REAL, z REAL)');
    DictSave.clear(db, 'joints_found');
    var E = new Map(); model.ends.forEach(function (e) { E.set(e.id, e); });
    walked.joined.concat(walked.confirmed).forEach(function (s, i) { var e = E.get(s.end), p = s.at || e.p;      // a confirmed crossing has no point of its own: it is where the end stops
      DictSave.insert(db, 'joints_found', { seq: i + 1, end_a: s.end, part_a: e.part, end_b: s.to, part_b: s.part, rule: s.rule, distance_m: s.distance_m, x: p[0], y: p[1], z: p[2] }); });
    var st = DictSave.prepare(db, 'insert', 'cable_routes', ['run_id', 'metres', 'tray_m', 'drops_m', 'joints_m', 'inferred', 'confirmed', 'why', 'gap_m', 'points']);
    routes.forEach(function (r, i) { var v = function (x) { return x === undefined || x === Infinity ? null : x; };
      st.run([r.id, v(r.metres), v(r.tray_m), v(r.drops_m), v(r.joints_m), r.why ? null : r.inferred, r.why ? null : r.confirmed, r.why || null, v(r.gap_m), r.points ? JSON.stringify(wayOf(model, model.runs[i], r)) : null]); });
    st.free();
    SETTINGS.forEach(function (s) { DictSave.insert(db, 'cable_settings', { key: s.key, value: String(settings[s.key]) }); });
    return routes.length;
  }

  var API = { SETTINGS: SETTINGS, defaults: defaults, states: states, read: read, walk: walk, follow: follow, told: told, usual: usual, crossing: crossing, write: write, wayOf: wayOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.CablingModel = API;
})(typeof window !== 'undefined' ? window : this);
