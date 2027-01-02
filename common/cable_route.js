// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// cable_route.js: follows a cable from panel to panel through the trays of a model, in real metres.
// Spec: bim-compiler prompts/datacentre_cabling.md §B4. Witness: common/tests/witness_cable_route.js. The joints come from the model and from common/joint_walk.js.
//
// The net's points are the trays' ends, and a point on a straight part wherever a branch or a panel meets it. Nothing is weighted: what it adds up is what a tape would measure.
// A route that needs a joint nobody stated says so (inferred). A gap is never bridged: the answer is then why not.
// Metres. Pure: no page, no database.
(function (root) {
  'use strict';

  var PANEL_REACH_M = 3.0;      // shorter sends cables the long way round, by the lengths of a real cable list (§B4 RESULT)

  var IN_AIR = 1.001;      // in the SEARCH a metre off the trays counts a thousandth more: of two ways as long, the one along the trays. The metres told are the plain ones

  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function along(p, o, t) { return [p[0] + o[0] * t, p[1] + o[1] * t, p[2] + o[2] * t]; }
  function dist(a, b) { var d = sub(a, b); return Math.sqrt(dot(d, d)); }

  // through a part with two ends: the straight line, or the arc when the ends' axes meet at one distance from both
  function throughTwo(a, b) {
    var chord = dist(a.p, b.p), m = meet(a, b);
    if (!m || Math.abs(m.s - m.t) > 0.05 * Math.max(m.s, m.t)) return chord;
    var turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(a.o, b.o))));      // 0 = straight on
    return turn > 1e-3 ? (m.s + m.t) / 2 / Math.tan(turn / 2) * turn : chord;
  }
  // where the axes of two ends, going INTO their part, meet: {s, t, at} or null
  function meet(a, b) {
    var ia = [-a.o[0], -a.o[1], -a.o[2]], ib = [-b.o[0], -b.o[1], -b.o[2]], v = sub(b.p, a.p), c = dot(ia, ib), den = 1 - c * c;
    if (den < 1e-6) return null;
    var va = dot(v, ia), vb = dot(v, ib), s = (va - c * vb) / den, t = (c * va - vb) / den;
    if (!(s > 0 && t > 0)) return null;
    var pa = along(a.p, ia, s); return dist(pa, along(b.p, ib, t)) < 0.02 ? { s: s, t: t, at: pa } : null;
  }

  function Heap() { this.a = []; }
  Heap.prototype.push = function (k, v) { var a = this.a, i = a.length; a.push([k, v]); while (i) { var p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var x = a[p]; a[p] = a[i]; a[i] = x; i = p; } };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; var x = a[m]; a[m] = a[i]; a[i] = x; i = m; } } return top; };

  function build(model, walked) {
    var nodes = [], adj = [], endNode = new Map(), byPart = new Map(), sideOf = new Map();
    function node(p, part) { nodes.push({ p: p, part: part }); adj.push([]); return nodes.length - 1; }
    function link(a, b, m, kind, part, step) { [[a, b], [b, a]].forEach(function (x) { adj[x[0]].push({ to: x[1], m: m, kind: kind, part: part, step: step, shy: (step && step.shy_m) || 0 }); }); }
    (model.sides || []).forEach(function (s) { sideOf.set(s.part, s); });
    (model.ends || []).forEach(function (e) { endNode.set(e.id, node(e.p, e.part)); if (!byPart.has(e.part)) byPart.set(e.part, []); byPart.get(e.part).push(e); });
    (model.joints || []).forEach(function (j) { var a = endNode.get(j[0]), b = endNode.get(j[1]); if (a !== undefined && b !== undefined) link(a, b, dist(nodes[a].p, nodes[b].p), 'stated', null); });

    var taps = new Map();        // straight part -> [{t along it from its middle, node}]
    function tap(part, t, p) { var n = node(p, part); if (!taps.has(part)) taps.set(part, []); taps.get(part).push({ t: t, n: n }); return n; }
    (walked ? walked.joined : []).forEach(function (s) {
      var a = endNode.get(s.end); if (a === undefined) return;
      if (s.to !== null && s.to !== undefined) { link(a, endNode.get(s.to), s.rule === 'overlap' ? 0 : s.distance_m, 'inferred', null, s); return; }      // an overlap adds no cable
      var box = sideOf.get(s.part), t = Math.max(-box.h[2], Math.min(box.h[2], dot(sub(nodes[a].p, box.c), box.ax[2]))), at = along(box.c, box.ax[2], t);
      link(a, tap(s.part, t, at), dist(nodes[a].p, at), s.rule === 'confirmed' ? 'confirmed' : 'inferred', null, s);      // confirmed = a person said the cables cross here
    });
    var net = { nodes: nodes, adj: adj, sides: model.sides || [], sideOf: sideOf, taps: taps, byPart: byPart, endNode: endNode, piece: null };
    byPart.forEach(function (es, part) {
      if (sideOf.has(part)) { chain(net, part); return; }
      if (es.length === 2) { link(endNode.get(es[0].id), endNode.get(es[1].id), throughTwo(es[0], es[1]), 'part', part); return; }
      if (es.length < 2) return;
      var mid = null; for (var i = 0; i < es.length && !mid; i++) for (var j = i + 1; j < es.length && !mid; j++) { var m = meet(es[i], es[j]); if (m) mid = m.at; }
      if (!mid) mid = es.reduce(function (s, e) { return [s[0] + e.p[0] / es.length, s[1] + e.p[1] / es.length, s[2] + e.p[2] / es.length]; }, [0, 0, 0]);
      var c = node(mid, part); es.forEach(function (e) { link(endNode.get(e.id), c, dist(e.p, mid), 'part', part); });
    });
    net.piece = pieces(net);
    return net;
  }
  // a straight part: its two ends and every point met on it, in order along it
  function chain(net, part) {
    var box = net.sideOf.get(part), pts = net.byPart.get(part).map(function (e) { return { t: dot(sub(e.p, box.c), box.ax[2]), n: net.endNode.get(e.id) }; }).concat(net.taps.get(part) || []);
    pts.sort(function (a, b) { return a.t - b.t; });
    for (var i = 1; i < pts.length; i++) { var a = pts[i - 1].n, b = pts[i].n, m = pts[i].t - pts[i - 1].t; net.adj[a].push({ to: b, m: m, kind: 'part', part: part }); net.adj[b].push({ to: a, m: m, kind: 'part', part: part }); }
  }
  function pieces(net) {
    var id = new Int32Array(net.nodes.length).fill(-1), n = 0;
    for (var i = 0; i < id.length; i++) { if (id[i] >= 0) continue; var todo = [i]; id[i] = n; while (todo.length) net.adj[todo.pop()].forEach(function (e) { if (id[e.to] < 0) { id[e.to] = n; todo.push(e.to); } }); n++; }
    return id;
  }

  // the nearest point of a straight part's middle line to a box {min, max}: {t, at, m}
  function nearBox(side, box) {
    function gap(t) { var p = along(side.c, side.ax[2], t), s = 0; for (var k = 0; k < 3; k++) { var d = Math.max(box.min[k] - p[k], 0, p[k] - box.max[k]); s += d * d; } return Math.sqrt(s); }
    var lo = -side.h[2], hi = side.h[2]; for (var i = 0; i < 60; i++) { var a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (gap(a) <= gap(b)) hi = b; else lo = a; }      // convex: one lowest point
    // of the points as near, the one abreast of the panel's middle
    var t = (lo + hi) / 2, m = gap(t), c = dot(sub([0, 1, 2].map(function (k) { return (box.min[k] + box.max[k]) / 2; }), side.c), side.ax[2]);
    c = Math.max(-side.h[2], Math.min(side.h[2], c)); if (gap(c) <= m + 1e-6) { t = c; m = gap(c); }
    // the cable ends in the panel, at its middle, and goes there square: up or down, and across
    var at = along(side.c, side.ax[2], t), run = 0; for (var i2 = 0; i2 < 3; i2++) run += Math.abs(at[i2] - (box.min[i2] + box.max[i2]) / 2);
    return { t: t, at: at, face_m: m, m: run };
  }
  function trayNear(net, box, reach) {
    var near = [], best = Infinity;
    net.sides.forEach(function (s) { var r = s.h[2] + s.h[0] + s.h[1], far = 0; for (var k = 0; k < 3; k++) { var d = Math.max(box.min[k] - s.c[k], 0, s.c[k] - box.max[k]); far += d * d; }
      if (Math.sqrt(far) - r > Math.max(reach, Math.min(best, 1e9))) return;
      var q = nearBox(s, box); if (q.face_m < best) best = q.face_m; if (q.face_m <= reach) near.push({ side: s, t: q.t, at: q.at, m: q.m }); });
    return { near: near, nearest_m: best };
  }

  function follow(net, from, to, settings) {
    var reach = (settings && settings.panel_reach_m) || PANEL_REACH_M;
    if (!from) return { why: 'from_not_in_model' };
    if (!to) return { why: 'to_not_in_model' };
    var A = trayNear(net, from, reach), B = trayNear(net, to, reach);
    if (!A.near.length) return { why: 'no_tray_near_from', nearest_m: A.nearest_m };
    if (!B.near.length) return { why: 'no_tray_near_to', nearest_m: B.nearest_m };
    // the panels meet a run at a point of it: its neighbours are the points of that run on either side
    function onRun(x) { var s = x.side, pts = net.byPart.get(s.part).map(function (e) { return { t: dot(sub(e.p, s.c), s.ax[2]), n: net.endNode.get(e.id) }; }).concat(net.taps.get(s.part) || []); return pts.map(function (q) { return { n: q.n, m: Math.abs(q.t - x.t) }; }); }
    var goal = new Map(), best = { m: Infinity }, D = new Map(), via = new Map(), h = new Heap();
    B.near.forEach(function (b) { onRun(b).forEach(function (q) { var c = q.m + b.m * IN_AIR, g = goal.get(q.n); if (!g || c < g.c) goal.set(q.n, { c: c, drop: b }); });
      A.near.forEach(function (a) { if (a.side.part !== b.side.part) return; var m = (a.m + b.m) * IN_AIR + Math.abs(a.t - b.t); if (m < best.m) best = { m: m, a: a, b: b, same: true }; }); });
    A.near.forEach(function (a) { onRun(a).forEach(function (q) { var c = a.m * IN_AIR + q.m; if (c < (D.has(q.n) ? D.get(q.n) : Infinity)) { D.set(q.n, c); via.set(q.n, { from: -1, drop: a, e: { m: q.m, kind: 'part', part: a.side.part } }); h.push(c, q.n); } }); });
    while (h.a.length) {
      var x = h.pop(), d = x[0], n = x[1]; if (d > D.get(n)) continue; if (d >= best.m) break;
      var g = goal.get(n); if (g && d + g.c < best.m) best = { m: d + g.c, n: n, b: g.drop };
      net.adj[n].forEach(function (e) { var c = d + e.m + (e.shy || 0); if (c < (D.has(e.to) ? D.get(e.to) : Infinity)) { D.set(e.to, c); via.set(e.to, { from: n, e: e }); h.push(c, e.to); } });
    }
    if (best.m === Infinity) return gapOf(net, A.near, B.near);
    var steps = [], pts = [best.b.at], tray = 0, joints = 0, inferred = 0, confirmed = 0, found = [], parts = [best.b.side.part], a = best.a;
    if (best.same) tray = Math.abs(best.a.t - best.b.t);
    else {
      tray = dist(net.nodes[best.n].p, best.b.at);
      for (var k = best.n; k !== -1;) { var v = via.get(k); pts.push(net.nodes[k].p); steps.push(v.e.kind);
        if (v.e.kind === 'part') { tray += v.e.m; if (parts[parts.length - 1] !== v.e.part) parts.push(v.e.part); } else { joints += v.e.m; if (v.e.step) found.push(v.e.step); if (v.e.kind === 'inferred') inferred++; else if (v.e.kind === 'confirmed') confirmed++; }
        if (v.from === -1) a = v.drop; k = v.from; }
    }
    pts.push(a.at); pts.reverse(); parts.reverse(); steps.reverse();
    return { metres: tray + a.m + best.b.m + joints, tray_m: tray, drops_m: a.m + best.b.m, drop_from_m: a.m, drop_to_m: best.b.m, joints_m: joints, inferred: inferred, confirmed: confirmed, found: found.reverse(), points: pts, parts: parts };
  }
  // why two panels are not joined: the two pieces that come nearest to each other, and how near
  function gapOf(net, A, B) {
    function set(near) { var s = new Set(); near.forEach(function (x) { net.byPart.get(x.side.part).forEach(function (e) { s.add(net.piece[net.endNode.get(e.id)]); }); }); return s; }
    var a = set(A), b = set(B), pa = [], pb = []; net.nodes.forEach(function (n, i) { if (a.has(net.piece[i])) pa.push(n); if (b.has(net.piece[i])) pb.push(n); });
    var best = Infinity, at = null; pb.sort(function (x, y) { return x.p[0] - y.p[0]; });
    pa.forEach(function (n) { var lo = 0, hi = pb.length; while (lo < hi) { var m = (lo + hi) >> 1; if (pb[m].p[0] < n.p[0] - best) lo = m + 1; else hi = m; } for (; lo < pb.length && pb[lo].p[0] <= n.p[0] + best; lo++) { var d = dist(n.p, pb[lo].p); if (d < best) { best = d; at = [n.p, pb[lo].p]; } } });
    return { why: 'gap', gap_m: best, at: at, size_from: pa.length, size_to: pb.length };
  }
  // runs: [{id, from: box|null, to: box|null}] -> {followed, of, why: {reason: n}, runs: [{id, ...route}]}
  function followAll(net, runs, settings) {
    var why = {}, n = 0, out = runs.map(function (r) { var x = follow(net, r.from, r.to, settings); x.id = r.id; if (x.why) why[x.why] = (why[x.why] || 0) + 1; else n++; return x; });
    return { followed: n, of: runs.length, why: why, runs: out, verdict: runs.length ? 'FOLLOWED' : 'INCONCLUSIVE' };
  }

  var API = { build: build, follow: follow, followAll: followAll, throughTwo: throughTwo, PANEL_REACH_M: PANEL_REACH_M };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.CableRoute = API;
})(typeof window !== 'undefined' ? window : this);
