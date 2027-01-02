// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CABLE-WALKER. SPEC: bim-compiler prompts/datacentre_cabling.md §B3, §B5.4. Read the §CABLE-WALK lines after every run: exit code is not evidence.
// cable_walker.js: the cabling discipline's walker on the screen. Loaded at the first click of "Cabling" in the Walk list (modeller.html), which stands there when the opened file states its trays' ends.
// One panel, one question at a time: walk the joints, one cable on trial, all the others, then what to ask (common/cabling_model.js says what; a person says yes). The trays themselves are
// file_services.js's own meshes, only painted here. Nothing touches the model before "Keep": that is ONE step of the edit log (anchor rows with _cable), so one Undo takes it back.
(function (window) {
  'use strict';
  var TAG = '§CABLE-WALK', M = null, S = null;
  var RULE = { touch: [0x4ade80, 'stand at one point'], straight: [0x38bdf8, 'face each other'], bend: [0xa78bfa, 'meet at a corner'], overlap: [0xfacc15, 'pushed into each other'], side: [0xfb7185, 'branch into a side'] };
  var NET = 0x2dd4bf, REST = 0x3a4658, WAY = 0xff9100, MORE = 0xffc266, CROSS = 0xff3b6b;
  var WHY = { from_not_in_model: 'the panel it starts at is not in the model', to_not_in_model: 'what it goes to is not in the model', no_tray_near_from: 'no tray near the panel it starts at', no_tray_near_to: 'no tray near what it goes to', gap: 'the trays between the two are not joined' };
  var hex = function (c) { return '#' + ('00000' + c.toString(16)).slice(-6); }, n0 = function (n) { return Number(n).toLocaleString('en-US'); }, m1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1) + ' m'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function render() { if (window.A && window.A.requestRender) window.A.requestRender(); }
  function rest() { return new Promise(function (ok) { setTimeout(ok, 0); }); }

  // ── what is drawn over the trays ──
  function root() { if (!S.root) { S.root = new window.THREE.Group(); S.root.name = 'cable_walk'; S.root.raycast = function () {}; window.Bonsai.group().parent.add(S.root); } return S.root; }
  function wipe(kind) { if (!S || !S.root) return; S.root.children.slice().forEach(function (o) { if (!kind || o.userData.kind === kind) { S.root.remove(o); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); } }); render(); }
  function put(o, kind) { o.userData.kind = kind; o.raycast = function () {}; o.renderOrder = 1003; root().add(o); return o; }
  // one way as a pipe of `r` metres: one piece a stretch. upTo = how much of it is shown (0..1), for the walk to be seen going
  function way(points, r, color, kind) {
    var T = window.THREE, L = [], all = 0; for (var i = 1; i < points.length; i++) { var a = new T.Vector3().fromArray(points[i - 1]), b = new T.Vector3().fromArray(points[i]), d = a.distanceTo(b); if (d > 1e-4) { L.push([a, b, d]); all += d; } }
    var o = put(new T.InstancedMesh(new T.CylinderGeometry(r, r, 1, 8), new T.MeshBasicMaterial({ color: color, depthTest: false, transparent: true, opacity: 0.95 }), L.length), kind), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), mx = new T.Matrix4(); o.frustumCulled = false;
    o.userData.points = points;
    o.show = function (part) { var left = part * all; L.forEach(function (s, i) { var l = Math.max(0, Math.min(s[2], left)); left -= s[2]; var dir = s[1].clone().sub(s[0]).normalize(); q.setFromUnitVectors(up, dir); mx.compose(s[0].clone().addScaledVector(dir, l / 2), q, new T.Vector3(l ? 1 : 0, Math.max(l, 1e-6), l ? 1 : 0)); o.setMatrixAt(i, mx); }); o.instanceMatrix.needsUpdate = true; render(); };
    o.show(1); return o;
  }
  function ball(p, r, color, kind) { var T = window.THREE, o = put(new T.Mesh(new T.SphereGeometry(r, 16, 12), new T.MeshBasicMaterial({ color: color, depthTest: false, transparent: true, opacity: 0.9 })), kind); o.position.fromArray(p); return o; }
  function crate(b, color, kind) { var T = window.THREE, o = new T.Box3Helper(new T.Box3(new T.Vector3().fromArray(b.min), new T.Vector3().fromArray(b.max)), color); o.material.depthTest = false; return put(o, kind); }
  function frame(pts, air) { var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; pts.forEach(function (p) { for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - air); hi[k] = Math.max(hi[k], p[k] + air); } }); if (pts.length && window.Bonsai.frameBox) window.Bonsai.frameBox(lo, hi); }
  function paint(colorOf) { if (window.FileServices && window.FileServices.paint) window.FileServices.paint(colorOf); }
  // f(0..1) over `ms`, unless a newer picture took over or the person skips. Resolves when done
  function play(ms, f) {
    var me = ++S.playing, t0 = performance.now();
    return new Promise(function (ok) { (function step() { if (!S || S.playing !== me) return ok(false); var t = S.skip || ms <= 0 ? 1 : Math.min(1, (performance.now() - t0) / ms); f(t); render(); if (t < 1) window.requestAnimationFrame(step); else { S.skip = false; ok(true); } })(); });
  }

  // ── the walk of the joints, as it is seen: the largest network first, then outwards over every joint found ──
  function spread() {
    var up = new Map(), list = new Map(), part = new Map(); S.model.ends.forEach(function (e) { part.set(e.id, e.part); if (!up.has(e.part)) { up.set(e.part, e.part); list.set(e.part, [e.part]); } });
    function find(x) { while (up.get(x) !== x) { up.set(x, up.get(up.get(x))); x = up.get(x); } return x; }
    function join(a, b) { a = find(a); b = find(b); if (a === b) return a; if (list.get(a).length < list.get(b).length) { var c = a; a = b; b = c; } up.set(b, a); var la = list.get(a), lb = list.get(b); lb.forEach(function (p) { la.push(p); }); list.delete(b); return a; }
    S.model.joints.forEach(function (j) { if (part.has(j[0]) && part.has(j[1])) join(part.get(j[0]), part.get(j[1])); });
    var big = null; list.forEach(function (l, k) { if (!big || l.length > list.get(big).length) big = k; });
    var start = list.get(find(big)).slice(), todo = S.walked.joined.slice(), order = [], moved = true;
    while (moved && todo.length) { moved = false; var later = []; todo.forEach(function (s) { var a = find(part.get(s.end)), b = find(s.part), at = find(big); if (a !== at && b !== at) { later.push(s); return; } var add = a === b ? [] : list.get(a === at ? b : a).slice(); join(a, b); order.push({ step: s, adds: add }); moved = true; }); todo = later; }
    todo.forEach(function (s) { order.push({ step: s, adds: [] }); });
    return { start: start, order: order, size: list.get(find(big)).length };
  }
  async function walkJoints(seen) {
    S.walked = M.walk(S.model, S.settings, S.confirmed); S.by = {}; S.walked.joined.forEach(function (s) { S.by[s.rule] = (S.by[s.rule] || 0) + 1; });
    console.log(TAG + ' joints open=' + S.walked.open + ' joined=' + S.walked.joined.length + ' by=' + JSON.stringify(S.by) + ' left=' + S.walked.left.length + ' networks=' + S.walked.before.count + '>' + S.walked.after.count + ' largest=' + S.walked.before.largest + '>' + S.walked.after.largest + ' reach_m=' + S.settings.reach_m);
    S.seen = { joints: 0, parts: S.walked.before.largest }; if (!seen) { S.seen = { joints: S.walked.joined.length, parts: S.walked.after.largest }; return; }
    var T = window.THREE, sp = spread(), on = new Set(sp.start), n = sp.order.length, at = 0, mx = new T.Matrix4(), col = new T.Color();
    wipe(); paint(function (g) { return on.has(g) ? NET : REST; });
    var dots = put(new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: 0.9 }), Math.max(1, n)), 'joints'); dots.frustumCulled = false;
    sp.order.forEach(function (o, i) { dots.setMatrixAt(i, mx.makeScale(0, 0, 0)); dots.setColorAt(i, col.setHex(RULE[o.step.rule][0])); });
    S.phase = 'walking'; draw();
    var full = await play(S.fast ? 0 : 14000, function (t) {
      var to = Math.round(t * n), fresh = []; for (; at < to; at++) { sp.order[at].adds.forEach(function (g) { on.add(g); fresh.push(g); }); }
      for (var i = Math.max(0, at - 60); i < at; i++) { var r = t < 1 && at - i < 25 ? 0.9 - 0.02 * (at - i) : 0.32, p = sp.order[i].step.at; mx.makeScale(r, r, r).setPosition(p[0], p[1], p[2]); dots.setMatrixAt(i, mx); }
      if (t === 1) for (var j = 0; j < n; j++) { var q = sp.order[j].step.at; mx.makeScale(0.32, 0.32, 0.32).setPosition(q[0], q[1], q[2]); dots.setMatrixAt(j, mx); }
      dots.instanceMatrix.needsUpdate = true; if (fresh.length && window.FileServices.paint) window.FileServices.paint(function () { return NET; }, fresh);
      S.seen = { joints: at, parts: on.size }; count();
    });
    if (!S || !full) return;
    console.log(TAG + ' seen joints=' + S.seen.joints + ' largest=' + S.seen.parts); S.phase = 'joined'; offer(S.at); 
  }

  // ── one cable ──
  function name(r) { return 'cable ' + r.id; }
  function ends(r) { return (r.label_from || 'its first panel') + ' to ' + (r.label_to || 'its last panel'); }
  function good(i) { var r = S.model.runs[i]; return S.model.box.has(r.from_guid) && S.model.box.has(r.to_guid) && r.from_guid !== r.to_guid; }
  // the cables worth a trial first: both panels known, of middling length, over a joint the walker found
  function trials() {
    if (S.trials) return S.trials; var A = S.model.runs.map(function (r, i) { return i; }).filter(good).map(function (i) { var x = M.follow(S.model, S.walked, S.model.runs[i], S.settings); return { i: i, m: x.metres || 0, f: x.inferred || 0 }; }).filter(function (x) { return x.m; });
    var mid = A.map(function (x) { return x.m; }).sort(function (a, b) { return a - b; })[A.length >> 1] || 0;
    A.sort(function (a, b) { return (b.f > 0) - (a.f > 0) || Math.abs(a.m - mid * 1.3) - Math.abs(b.m - mid * 1.3); }); return (S.trials = A.map(function (x) { return x.i; }));
  }
  function offer(k) { var t = trials(); if (!t.length) { S.phase = 'nolist'; draw(); return; } S.at = (k || 0) % t.length; S.run = t[S.at]; S.phase = 'offer'; wipe('way'); var r = S.model.runs[S.run], a = S.model.box.get(r.from_guid), b = S.model.box.get(r.to_guid); crate(a, WAY, 'way'); crate(b, WAY, 'way'); draw(); }
  async function trial() {
    var run = S.model.runs[S.run], r = S.route = M.follow(S.model, S.walked, run, S.settings); said(run, r);
    wipe('way'); wipe('joints'); if (r.why) { S.phase = 'shown'; paint(function () { return REST; }); draw(); return; }
    await lit(run, r, 'way', S.fast ? 0 : 4500); if (!S) return; S.phase = 'shown'; draw();
  }
  function said(run, r) { var t = r.why ? null : M.told(r, S.settings); console.log(TAG + ' cable run=' + run.id + (r.why ? ' why=' + r.why : ' metres=' + t.metres.toFixed(2) + ' tray=' + r.tray_m.toFixed(2) + ' drops=' + r.drops_m.toFixed(2) + ' inferred=' + r.inferred + ' confirmed=' + r.confirmed + ' parts=' + r.parts.length) + ' engineer=' + (run.length_m == null ? 'none' : run.length_m)); }
  // a cable's own trays lit (the real shapes), its panels framed, the way growing from one to the other
  async function lit(run, r, kind, ms) {
    var on = new Set(r.parts), a = S.model.box.get(run.from_guid), b = S.model.box.get(run.to_guid), mid = function (x) { return [0, 1, 2].map(function (k) { return (x.min[k] + x.max[k]) / 2; }); }, pts = [mid(a)].concat(r.points, [mid(b)]);
    paint(function (g) { return on.has(g) ? MORE : REST; }); crate(a, WAY, kind); crate(b, WAY, kind); frame(pts, 2); var w = way(pts, 0.09, WAY, kind);
    r.found.forEach(function (s) { if (s.at || s.rule !== 'confirmed') ball(s.at, 0.22, RULE[s.rule] ? RULE[s.rule][0] : CROSS, kind); });
    S.phase = 'going'; draw(); await play(ms, function (t) { w.show(t); });
  }

  // ── all the others ──
  async function all(quiet) {
    S.phase = 'all'; S.routes = []; wipe(); paint(function () { return REST; }); if (!quiet) { frame(S.model.sides.map(function (s) { return s.c; }), 1); } draw();
    var k = ++S.playing;
    for (var i = 0; i < S.model.runs.length; i++) {
      var r = M.follow(S.model, S.walked, S.model.runs[i], S.settings); S.routes.push(r); if (!r.why) way(M.wayOf(S.model, S.model.runs[i], r), 0.05, r.inferred || r.confirmed ? 0xfacc15 : WAY, 'all').userData.run = S.model.runs[i].id;
      if (i % (S.fast ? 50 : 3) === 2) { count(); await rest(); if (!S || S.playing !== k) return; }
    }
    var f = S.routes.filter(function (r) { return !r.why; }).length, why = {}; S.routes.forEach(function (r) { if (r.why) why[r.why] = (why[r.why] || 0) + 1; }); S.why = why; S.followed = f;
    console.log(TAG + ' all followed=' + f + ' of=' + S.routes.length + ' why=' + JSON.stringify(why) + ' metres=' + S.routes.reduce(function (s, r) { return s + (r.why ? 0 : r.metres); }, 0).toFixed(1) + ' confirmed=' + S.confirmed.length + ' settings=' + JSON.stringify(S.settings));
    next();
  }
  // what is still worth asking; when nothing is, whether to keep it
  function next() {
    S.ask = null; var u = M.usual(S.model, S.routes, S.settings);
    if (u && u.steady && u.each_end_m >= 0.5 && !S.saidEnds) { S.ask = { kind: 'ends', u: u }; console.log(TAG + ' ask=ends runs=' + u.runs + ' middle_m=' + u.middle_m.toFixed(2) + ' each_end_m=' + u.each_end_m); S.phase = 'ask'; draw(); return; }
    var c = M.crossing(S.model, S.walked, S.routes, S.settings, S.refused);
    if (c) { S.ask = { kind: 'cross', c: c }; console.log(TAG + ' ask=cross cables=' + c.runs.length + ' long=' + c.long + ' gaps=' + c.crossings.length + ' widest_m=' + c.widest_m.toFixed(2) + ' saves_m=' + c.saves_m.toFixed(1)); S.phase = 'ask'; showCross(c); draw(); return; }
    S.phase = 'done'; paint(null); draw();
  }
  function showCross(c) {
    wipe('cross'); var pts = []; c.crossings.forEach(function (x) { var s = S.model.sides.filter(function (q) { return q.part === x.part; })[0], d = x.at.map(function (v, k) { return v - s.c[k]; }), t = Math.max(-s.h[2], Math.min(s.h[2], d[0] * s.ax[2][0] + d[1] * s.ax[2][1] + d[2] * s.ax[2][2])), to = s.c.map(function (v, k) { return v + s.ax[2][k] * t; });
      way([x.at, to], 0.07, CROSS, 'cross'); ball(x.at, 0.16, CROSS, 'cross'); ball(to, 0.16, CROSS, 'cross'); pts.push(x.at, to); });
    var on = new Set(c.crossings.map(function (x) { return x.part; })); c.crossings.forEach(function (x) { S.model.ends.forEach(function (e) { if (e.id === x.end) on.add(e.part); }); }); paint(function (g) { return on.has(g) ? MORE : REST; }); frame(pts, 4);
  }
  async function answer(yes) {
    var a = S.ask; S.ask = null; console.log(TAG + ' answer=' + (yes ? 'yes' : 'no') + ' to=' + a.kind);
    if (a.kind === 'ends') { S.saidEnds = true; if (yes) S.settings.end_m = Math.round((S.settings.end_m + a.u.each_end_m) * 10) / 10; next(); return; }
    wipe('cross'); if (!yes) { a.c.crossings.forEach(function (x) { S.refused.push(x.end + '>' + x.part); }); next(); return; }
    S.ways = S.ways || S.routes.map(function (r) { return r.why ? null : r.metres; });   // as they were before the first yes to a crossing
    S.confirmed = S.confirmed.concat(a.c.crossings); await walkJoints(false); await all(false);
  }

  // ── kept in the edit log: one head row and one row a cable followed, one gesture ──
  function kept() {
    var O = window.Bonsai.oplog, head = null, rows = []; if (!O || !O.db) return null;
    O._geomOps().forEach(function (o) { var c = o.parameters && o.parameters._cable; if (!c) return; if (c.kind === 'walk') { head = c; rows = []; } else if (head && c.walk === head.walk) rows.push(c); });
    return head ? { head: head, rows: rows } : null;
  }
  async function keep() {
    S.phase = 'keeping'; draw(); await rest();
    var O = window.Bonsai.oplog, r4 = function (v) { return Math.round(v * 1e4) / 1e4; }, seq = 1; O._allGeom().forEach(function (o) { var c = o.parameters && o.parameters._cable; if (c && c.kind === 'walk') seq = Math.max(seq, c.walk + 1); });
    var row = function (p, c) { return { op_type: 'GEOM_INSERT', params: { bbox: [-0.05, 0.05, -0.05, 0.05, 0, 0.1], anchorOnly: true, lod: '200', placement: { x: r4(p[0]), y: r4(p[1]), z: r4(p[2]), rot: 0 }, ifc_class: 'IfcVirtualElement', _cable: c, provenance: { kind: 'cable_walk' } } }; };
    var why = {}, ops = []; S.routes.forEach(function (r) { if (r.why) { why[r.id] = [r.why, r.gap_m === undefined ? null : r.gap_m]; return; } ops.push(row(r.points[0], { kind: 'route', walk: seq, run_id: r.id, metres: r.metres, tray_m: r.tray_m, drops_m: r.drops_m, joints_m: r.joints_m, inferred: r.inferred, confirmed: r.confirmed, points: r.points.map(function (p) { return p.map(r4); }) })); });
    ops.unshift(row(S.model.sides[0].c, { kind: 'walk', walk: seq, settings: S.settings, confirmed: S.confirmed, refused: S.refused, followed: S.followed, of: S.routes.length, why: why }));
    try { var res = await O.commitGesture(ops); console.log(TAG + ' kept walk=' + seq + ' rows=' + ops.length + ' gid=' + res.gid + ' verify=' + res.verify); S.kept = seq; S.phase = 'kept'; }
    catch (e) { console.error(TAG + ' FAIL not kept: ' + (e && e.message)); S.failed = e && e.message; S.phase = 'done'; }
    if (window.setStat) window.setStat(S.phase === 'kept' ? 'Cabling kept: ' + S.followed + ' of ' + S.routes.length + ' cables. Undo takes it back.' : 'Cabling was not kept: ' + S.failed);
    draw();
  }
  // routes of a kept walk, in the order of the list
  function fromKept(k) {
    var by = {}; k.rows.forEach(function (c) { by[c.run_id] = c; });
    return S.model.runs.map(function (r) { var c = by[r.id], w = k.head.why[r.id]; return c ? { id: r.id, metres: c.metres, tray_m: c.tray_m, drops_m: c.drops_m, joints_m: c.joints_m, inferred: c.inferred, confirmed: c.confirmed, points: c.points, parts: [], found: [] } : { id: r.id, why: w ? w[0] : 'gap', gap_m: w && w[1] !== null ? w[1] : undefined }; });
  }
  function restore(k) {
    S.settings = Object.assign(M.defaults(), k.head.settings); S.confirmed = k.head.confirmed.slice(); S.refused = k.head.refused.slice(); S.saidEnds = true; S.walked = M.walk(S.model, S.settings, S.confirmed); S.by = {}; S.walked.joined.forEach(function (s) { S.by[s.rule] = (S.by[s.rule] || 0) + 1; }); S.seen = { joints: S.walked.joined.length, parts: S.walked.after.largest };
    S.routes = fromKept(k); S.followed = k.head.followed; S.why = {}; S.routes.forEach(function (r) { if (r.why) S.why[r.why] = (S.why[r.why] || 0) + 1; }); S.kept = k.head.walk; S.phase = 'kept'; wipe(); S.routes.forEach(function (r, i) { if (!r.why) way(M.wayOf(S.model, S.model.runs[i], r), 0.05, r.inferred || r.confirmed ? 0xfacc15 : WAY, 'all').userData.run = r.id; });
    console.log(TAG + ' restored walk=' + S.kept + ' followed=' + S.followed + ' of=' + S.routes.length);
  }
  window.addEventListener('bonsai:oplog', function () {
    if (!S || S.phase === 'keeping' || !S.model) return; var k = kept(), now = k ? k.head.walk : null; if (now === S.kept) return;
    if (k) restore(k); else { S.kept = null; if (S.routes.length && S.phase === 'kept') S.phase = 'done'; console.log(TAG + ' taken back (no kept walk in the log)'); } draw();
  });
  // the opened file with the result in it, for the Viewer
  async function save() {
    var db = new window.SQL.Database(new Uint8Array(window.__dwBuf)), bytes; try { var n = M.write(db, S.model, S.routes, S.settings, S.walked); window.CableElements.write(db, S.model, S.routes, S.settings); bytes = db.export(); console.log(TAG + ' saved rows=' + n + ' joints=' + (S.walked.joined.length + S.walked.confirmed.length) + ' bytes=' + bytes.length); } finally { db.close(); }
    var f = String(window.__dwName || 'building').replace(/\.(db|sqlite)$/i, '').replace(/_cabled$/, '') + '_cabled.db', a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })); a.download = f; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    if (window.setStat) window.setStat('Saved ' + f + ': open it in the Viewer, Find, Cable'); window.__cableSaved = bytes; return bytes;
  }

  // ── the panel ──
  function count() { var e = document.getElementById('cw-count'); if (e) e.innerHTML = counts(); }
  function counts() {
    if (S.phase === 'all') { var f = S.routes.filter(function (r) { return !r.why; }).length; return '<b>' + f + '</b> cables followed, ' + S.routes.length + ' of ' + S.model.runs.length + ' asked'; }
    if (!S.seen) return n0(S.parts) + ' trays in <b>' + n0(S.before.count) + '</b> separate networks';
    return '<b>' + n0(S.seen.joints) + '</b> joints found that the model does not state<br>largest network: <b>' + n0(S.seen.parts) + '</b> of ' + n0(S.parts) + ' trays';
  }
  function btn(id, label, main) { return '<button id="' + id + '" class="' + (main ? 'cw-main' : '') + '">' + label + '</button>'; }
  function legend() { return '<div class="cw-legend">' + Object.keys(RULE).filter(function (k) { return S.by && S.by[k]; }).map(function (k) { return '<div><i style="background:' + hex(RULE[k][0]) + '"></i>' + n0(S.by[k]) + ' ' + RULE[k][1] + '</div>'; }).join('') + '</div>'; }
  function reasons() { var k = Object.keys(S.why || {}).sort(function (a, b) { return S.why[b] - S.why[a]; }); return k.length ? '<div class="cw-note">Not followed: ' + k.map(function (x) { return '<div>' + S.why[x] + ' · ' + WHY[x] + '</div>'; }).join('') + '</div>' : ''; }
  function cable() {
    var run = S.model.runs[S.run], r = S.route; if (r.why) return '<p>' + esc(name(run)) + ' cannot be followed: ' + WHY[r.why] + (r.why === 'gap' ? ' (' + m1(r.gap_m) + ' apart)' : '') + '.</p>';
    var t = M.told(r, S.settings), d = run.length_m == null ? null : t.metres - run.length_m;
    return '<div class="cw-two"><div><b id="cw-metres">' + m1(t.metres) + '</b><span>along the trays</span></div><div><b id="cw-engineer">' + (run.length_m == null ? 'none' : m1(run.length_m)) + '</b><span>the engineer</span></div></div>' +
      '<div class="cw-note">' + (d == null ? '' : Math.abs(d) < 0.05 ? 'The same. ' : m1(Math.abs(d)) + (d < 0 ? ' shorter than his. ' : ' longer than his. ')) + (r.inferred ? r.inferred + (r.inferred > 1 ? ' joints' : ' joint') + ' on this way found by the walker. ' : 'Every joint on this way is stated by the model. ') + 'Slack for cutting, apart: ' + m1(t.slack_m) + '.</div>';
  }
  // a yes to a crossing opens a shorter way: how many cables took it, and the one the person had called right, by its two lengths
  function other(i) { var r = S.routes[i]; return S.ways[i] !== null && !r.why && Math.abs(r.metres - S.ways[i]) >= 0.05; }
  function changed() {
    if (!S.ways || S.routes.length < S.model.runs.length) return ''; var n = S.routes.filter(function (r, i) { return other(i); }).length, R = S.right, moved = !!R && other(R.i), now = moved ? M.told(S.routes[R.i], S.settings).metres : 0;
    console.log(TAG + ' changed=' + n + (moved ? ' right=' + S.model.runs[R.i].id + ' was=' + R.metres.toFixed(2) + ' now=' + now.toFixed(2) : ''));
    return !n ? '' : '<p class="cw-note" id="cw-changed">Over the crossings, ' + n + (n === 1 ? ' cable goes' : ' cables go') + ' another way.' + (moved ? ' <b>' + esc(name(S.model.runs[R.i])) + '</b>, which you said was right at ' + m1(R.metres) + ', is now ' + m1(now) + '.' : '') + '</p>';
  }
  function body() {
    var p = S.phase, run = S.model.runs[S.run];
    if (p === 'ready') return '<p>Shall I walk the joints?</p>' + btn('cw-yes', 'Yes, walk', 1);
    if (p === 'walking') return btn('cw-skip', 'Show the end');
    if (p === 'nolist') return legend() + '<p>This file holds no cable whose two panels are in the model.</p>';
    if (p === 'offer') return legend() + '<p>Shall I walk <b id="cw-run">' + esc(name(run)) + '</b>, from ' + esc(ends(run)) + '?</p>' + btn('cw-yes', 'Yes', 1) + btn('cw-other', 'Another');
    if (p === 'going') return '<p><b id="cw-run">' + esc(name(run)) + '</b>, ' + esc(ends(run)) + '</p>' + btn('cw-skip', 'Show the end');
    if (p === 'shown') return '<p><b id="cw-run">' + esc(name(run)) + '</b>, ' + esc(ends(run)) + '</p>' + cable() + '<p>Is this right?</p>' + btn('cw-yes', 'Yes', 1) + btn('cw-no', 'No') + btn('cw-other', 'Another');
    if (p === 'fix') return '<p>Change a setting below, then walk the same cable again.</p>' + btn('cw-again', 'Walk it again', 1) + btn('cw-other', 'Another');
    if (p === 'others') return '<p>Walk all the others with the same settings?</p>' + btn('cw-yes', 'Yes, all ' + n0(S.model.runs.length), 1) + btn('cw-other', 'Not yet, another');
    if (p === 'ask' && S.ask.kind === 'ends') return '<p>The engineer\'s lengths are usually <b>' + m1(S.ask.u.middle_m) + '</b> longer than the way along the trays. Shall I add <b>' + m1(S.ask.u.each_end_m) + '</b> at each panel?</p>' + btn('cw-yes', 'Yes', 1) + btn('cw-no', 'No');
    if (p === 'ask') return '<p><b>' + S.ask.c.runs.length + '</b> cables go a long way round. A tray stops here, <b>' + S.ask.c.widest_m.toFixed(2) + ' m</b> from the next. Do the cables cross here?</p>' + btn('cw-yes', 'Yes', 1) + btn('cw-no', 'No');
    var sum = '<p><b>' + S.followed + '</b> of ' + S.model.runs.length + ' cables followed.' + (S.confirmed.length ? ' ' + S.confirmed.length + ' crossings confirmed by you.' : '') + '</p>' + changed() + reasons();
    if (p === 'done') return sum + '<p>Keep these routes in the model?</p>' + btn('cw-yes', 'Yes, keep', 1) + btn('cw-no', 'No, start again');
    if (p === 'kept') return sum + '<p>Kept. Undo takes it back.</p>' + btn('cw-save', 'Save for the Viewer', 1) + btn('cw-no', 'Walk again');
    return '';
  }
  function draw() {
    if (!S) return; var el = document.getElementById('cable-walk'), busy = /walking|going|all|keeping/.test(S.phase);
    if (!el) { el = document.createElement('div'); el.id = 'cable-walk'; document.body.appendChild(el); if (window.ToolRail) window.ToolRail.keepFree(el); }
    if (!document.getElementById('cable-walk-css')) { var st = document.createElement('style'); st.id = 'cable-walk-css';
      st.textContent = '#cable-walk{position:fixed;right:12px;top:56px;width:min(330px,calc(100vw - 76px));max-height:calc(100vh - 130px);overflow:auto;z-index:60;background:#0f1622;color:#c7cdd8;border:1px solid #2a3344;border-radius:8px;font:13px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px #0008;padding:12px 14px}#cable-walk p{margin:10px 0}#cable-walk b{color:#F3EEE8}#cable-walk h3{margin:0;font-size:14px;color:#F3EEE8;display:flex;justify-content:space-between}' +
        '#cable-walk button{background:#1c2636;color:#dbe3ee;border:1px solid #33415a;border-radius:6px;padding:7px 12px;margin:2px 6px 2px 0;cursor:pointer;font:inherit}#cable-walk button.cw-main{background:#ff9100;color:#1a1206;border-color:#ff9100;font-weight:600}#cable-walk h3 button{padding:0 8px;margin:0}' +
        '.cw-legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px}.cw-note{color:#94a1b5;font-size:12px;margin:6px 0}.cw-two{display:flex;gap:10px}.cw-two div{flex:1;background:#151e2d;border-radius:6px;padding:8px 10px}.cw-two b{display:block;font-size:19px}.cw-two span{color:#94a1b5;font-size:12px}#cw-set{margin-top:12px;border-top:1px solid #2a3344;padding-top:8px}#cw-set label{display:flex;justify-content:space-between;align-items:center;margin:4px 0;font-size:12px}#cw-set input{width:62px;background:#151e2d;color:#F3EEE8;border:1px solid #33415a;border-radius:4px;padding:3px 5px;text-align:right}'; document.head.appendChild(st); }
    el.setAttribute('data-phase', S.phase);
    el.innerHTML = '<h3>Cabling <button id="cw-close" title="Close">×</button></h3><div id="cw-count" class="cw-note">' + (S.phase === 'all' || !S.routes.length || S.phase === 'shown' ? counts() : '') + '</div>' + body() +
      '<div id="cw-set"><div class="cw-note">Settings of this layout</div>' + M.SETTINGS.map(function (s) { return '<label>' + s.label + '<span><input id="cw-s-' + s.key + '" type="number" step="0.1" min="' + s.min + '" max="' + s.max + '" value="' + S.settings[s.key] + '"' + (busy || S.phase === 'kept' ? ' disabled' : '') + '> ' + s.unit + '</span></label>'; }).join('') + '</div>';
    var on = function (id, f) { var b = document.getElementById(id); if (b) b.onclick = function () { Promise.resolve(f()).catch(function (e) { console.error(TAG + ' FAIL ' + id + ': ' + (e && e.message)); }); }; };
    on('cw-close', close); on('cw-skip', function () { S.skip = true; }); on('cw-other', function () { offer(S.at + 1); }); on('cw-again', trial); on('cw-save', save);
    on('cw-yes', function () { return { ready: function () { return walkJoints(true); }, offer: trial, shown: function () { S.right = S.route.why ? null : { i: S.run, metres: M.told(S.route, S.settings).metres }; S.phase = 'others'; draw(); }, others: function () { return all(false); }, ask: function () { return answer(true); }, done: keep }[S.phase](); });
    on('cw-no', function () { if (S.phase === 'shown') { S.phase = 'fix'; draw(); } else if (S.phase === 'ask') return answer(false); else { S.routes = []; S.confirmed = []; S.refused = []; S.ways = S.right = null; S.saidEnds = false; S.trials = null; S.seen = null; S.settings = M.defaults(); S.phase = 'ready'; wipe(); paint(null); draw(); } });
    M.SETTINGS.forEach(function (s) { var i = document.getElementById('cw-s-' + s.key); i.onchange = function () { return set(s, +i.value); }; });
  }
  async function set(s, v) {
    if (!(v >= s.min && v <= s.max)) { if (window.setStat) window.setStat(s.label + ': from ' + s.min + ' to ' + s.max + ' ' + s.unit); draw(); return; }
    S.settings[s.key] = v; console.log(TAG + ' setting ' + s.key + '=' + v); S.trials = null;
    if (s.key === 'reach_m' && S.walked) await walkJoints(false);
    if (s.key === 'end_m') S.saidEnds = true;
    if (S.phase === 'shown' || S.phase === 'offer') { S.phase = 'fix'; } else if (S.phase === 'ask' || S.phase === 'done') { await all(false); return; } draw();
  }
  function close() { if (!S) return; S.playing++; wipe(); paint(null); if (S.root && S.root.parent) S.root.parent.remove(S.root); var el = document.getElementById('cable-walk'); if (el) el.remove(); S = null; render(); }
  async function open(opts) {
    close(); M = window.CablingModel; var db = await window.OpenBuildingDb.get(), t0 = performance.now(), model = db && M.read(db);
    if (!model) { if (window.setStat) window.setStat('This file does not state the ends of its trays: there is nothing to walk'); console.log(TAG + ' refused (no port_boxes)'); return false; }
    S = { model: model, settings: M.defaults(), confirmed: [], refused: [], routes: [], phase: 'ready', playing: 0, at: 0, kept: null, fast: !!(opts && opts.fast), parts: new Set(model.ends.map(function (e) { return e.part; })).size };
    S.before = M.walk(model, S.settings, []).before; var k = kept(); if (k) restore(k);
    console.log(TAG + ' open parts=' + S.parts + ' ends=' + model.ends.length + ' stated=' + model.joints.length + ' networks=' + S.before.count + ' cables=' + model.runs.length + ' kept=' + S.kept + ' ms=' + Math.round(performance.now() - t0)); draw(); return true;
  }
  window.CableWalker = { open: open, close: close, save: save, state: function () { return S; } };
})(window);
