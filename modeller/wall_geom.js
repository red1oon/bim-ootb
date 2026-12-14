// SPDX-License-Identifier: MIT
// wall_geom.js — §WALL (prompts/SPEC_DESIGNER_PARITY.md §1 GEOM_WALL — Witness: W-WALL-DRAW): the ONE definition of what a
// `GEOM_WALL {axis, thickness, height, justify, base:{z}, ifc_class, join?}` row MEANS in plan. The worker fold gets its
// footprint from here (bonsai_kernel.js resolves it host-side and sends it with the row, so the worker builds edges and never
// derives a footprint of its own), the IFC writer writes the same footprint as the wall's profile, and the copy-into-wall
// planner reads a drawn wall's frame from here instead of its AABB. Pure: no DOM, no occt, no THREE. Numbers in metres,
// angles in radians CCW (the worker's convention, bonsai_kernel_worker.js GEOM_EXTRUDE_POLY arc). Read the log after every run.
//
// THE FOOTPRINT
//  line {line:[[x0,y0],[x1,y1]]}: u = the axis direction, n = its left normal (+90°). `justify` places the band: centre = [−t/2, +t/2]
//    along n, left = [0, t] (the band on the left of the drawing direction), right = [−t, 0]. Each end is a butt (perpendicular)
//    unless the row carries `join.start` / `join.end` = {dir}: the unit direction from that vertex ALONG the neighbour wall of the
//    same drawn chain. The end is then cut along the corner bisector m = u_away + dir, so two walls of one chain and one thickness
//    meet exactly (mitre): their offset lines cross on that bisector. Different thicknesses leave a notch; §WALL-JOIN logs it.
//  arc {arc:{cx,cy,r,a0,a1}}: an annular sector — outer arc a0→a1 (CCW), end line, inner arc back, end line. The sweep is
//    (a1 − a0) mod 2π; 0 means start and end on one ray = a full ring, refused. Arc ends are butt (no arc joins, spec §1).
// Refusals (spec §1, nothing committed): zero-length, no-thickness, no-height, arc-thickness-exceeds-radius, arc-sweep-full,
// self-overlap. `validate(P)` returns {reason, why} or null.
// TRIPLE-EXPORT, the cut_move.js pattern: CommonJS (node witnesses), window (the lazy <script>), self (a worker, if ever).
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.WallGeom = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§WALL', TWO_PI = 2 * Math.PI, EPS = 1e-9;
  // the shipped "close enough" for a CLICKED point: the sketch's WELD_TOL / the grid's snapTol (bonsai_sketch.js:19, bonsai_grid.js:24).
  // A click this close to the previous one is the same point (a wall of zero length). A TYPED length only has to be > 0.
  var SNAP_TOL = 0.4;

  function par(P) { return typeof P === 'string' ? JSON.parse(P) : (P || {}); }
  function sweep(a0, a1) { var d = (a1 - a0) % TWO_PI; if (d < 0) d += TWO_PI; return d; }
  function offsets(t, justify) {
    if (justify === 'left') return [0, t];
    if (justify === 'right') return [-t, 0];
    return [-t / 2, t / 2];
  }
  function unit(v) { var l = Math.hypot(v[0], v[1]); return l > EPS ? [v[0] / l, v[1] / l] : null; }
  function cross(a, b) { return a[0] * b[1] - a[1] * b[0]; }
  // §3b.1 MIRROR (prompts/SPEC_LEVELS_JOINS.md §3b.1): the linear part of the reflection about a line through p along u ({p, u}) — x' = a·x + b·y …
  function reflOf(M) { var ux = +M.u[0], uy = +M.u[1], l2 = ux * ux + uy * uy; return { a: (ux * ux - uy * uy) / l2, b: 2 * ux * uy / l2, c: 2 * ux * uy / l2, d: (uy * uy - ux * ux) / l2 }; }

  // the band's two radii of an arc wall (left of a CCW axis = towards the centre = the smaller radius)
  function radii(r, t, justify) { var o = offsets(t, justify); return { ri: r - o[1], ro: r - o[0] }; }

  // s along u where the offset line at `o` meets the end cap through V along m (m = u_away + dir). Butt when no join.
  function capShift(u, n, o, uAway, dir) {
    if (!dir) return 0;
    var d = unit(dir); if (!d) return 0;
    var m = [uAway[0] + d[0], uAway[1] + d[1]];
    if (Math.hypot(m[0], m[1]) < 1e-9) m = n;                          // the neighbour continues straight on: a plain butt
    var um = cross(u, m); if (Math.abs(um) < 1e-12) return 0;           // folded back onto itself: refused by validate (self-overlap)
    return -o * cross(n, m) / um;
  }

  // §WALL-JOINS (prompts/SPEC_LEVELS_JOINS.md §2 — Witness: W-WALL-JOINS): an end capped by a LINE {c:[x,y], m:[mx,my]} in the row's own frame
  // (deriveJoins below): s along u from the end vertex V where the band's offset line at o meets that line. capShift is its special case c = V.
  function capLine(V, u, n, o, cap) {
    var um = cross(u, cap.m); if (Math.abs(um) < 1e-12) return 0;
    return cross([cap.c[0] - V[0] - o * n[0], cap.c[1] - V[1] - o * n[1]], cap.m) / um;
  }

  // footprint(P) → {kind, segs, ring, area, len, frame} — segs in ring order, the worker's edge list (l = line [x0,y0,x1,y1],
  // a = arc [cx,cy,r,a0,a1] with a1 > a0, CCW). For an arc wall `ring` holds the 4 corners only (the arcs are in segs).
  function footprint(P0) {
    var P = par(P0), ax = P.axis || {}, t = +P.thickness;
    if (ax.line) {
      var A = ax.line[0], B = ax.line[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      var u = L > EPS ? [(B[0] - A[0]) / L, (B[1] - A[1]) / L] : [1, 0], n = [-u[1], u[0]], o = offsets(t, P.justify);
      var j = P.join || {}, js = j.start && j.start.dir, je = j.end && j.end.dir, jc = P._jc || null;
      // §WALL-JOINS: a DERIVED join (P._jc, from the walls' axes on this fold) replaces the stored one; jc.start / jc.end null = a butt end
      var sA = jc ? function (oo) { return jc.start ? capLine(A, u, n, oo, jc.start) : 0; } : function (oo) { return capShift(u, n, oo, u, js); };
      var sB = jc ? function (oo) { return jc.end ? capLine(B, u, n, oo, jc.end) : 0; } : function (oo) { return capShift(u, n, oo, [-u[0], -u[1]], je); };
      var pt = function (V, oo, s) { return [V[0] + oo * n[0] + s * u[0], V[1] + oo * n[1] + s * u[1]]; };
      var ring = [pt(A, o[0], sA(o[0])), pt(B, o[0], sB(o[0])), pt(B, o[1], sB(o[1])), pt(A, o[1], sA(o[1]))];
      var segs = ring.map(function (p, i) { var q = ring[(i + 1) % 4]; return { l: [p[0], p[1], q[0], q[1]] }; });
      return { kind: 'line', segs: segs, ring: ring, area: polyArea(ring), len: L, frame: { A: A, B: B, u: u, n: n, len: L, o: o } };
    }
    if (ax.arc) {
      var c = ax.arc, d = sweep(c.a0, c.a1), rr = radii(c.r, t, P.justify), a0 = c.a0, a1 = c.a0 + d;
      var at = function (r, a) { return [c.cx + r * Math.cos(a), c.cy + r * Math.sin(a)]; };
      var o0 = at(rr.ro, a0), o1 = at(rr.ro, a1), i1 = at(rr.ri, a1), i0 = at(rr.ri, a0);
      return { kind: 'arc', ring: [o0, o1, i1, i0], area: 0.5 * (rr.ro * rr.ro - rr.ri * rr.ri) * d, len: c.r * d,
        segs: [{ a: [c.cx, c.cy, rr.ro, a0, a1] }, { l: [o1[0], o1[1], i1[0], i1[1]] }, { a: [c.cx, c.cy, rr.ri, a0, a1], rev: true }, { l: [i0[0], i0[1], o0[0], o0[1]] }],
        frame: { c: [c.cx, c.cy], r: c.r, ri: rr.ri, ro: rr.ro, a0: a0, a1: a1, sweep: d } };
    }
    throw new Error(TAG + ' footprint: axis is neither {line} nor {arc}');
  }
  function polyArea(ring) { var s = 0; for (var i = 0; i < ring.length; i++) { var p = ring[i], q = ring[(i + 1) % ring.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; }

  // plan bbox of a footprint [xmin, ymin, xmax, ymax] — exact for arcs (their axis extremes inside the sweep)
  function bbox(fp) {
    var b = [Infinity, Infinity, -Infinity, -Infinity];
    var add = function (x, y) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
    fp.segs.forEach(function (s) {
      if (s.l) { add(s.l[0], s.l[1]); add(s.l[2], s.l[3]); return; }
      var a = s.a; add(a[0] + a[2] * Math.cos(a[3]), a[1] + a[2] * Math.sin(a[3])); add(a[0] + a[2] * Math.cos(a[4]), a[1] + a[2] * Math.sin(a[4]));
      for (var k = Math.ceil(a[3] / (Math.PI / 2)); k * Math.PI / 2 <= a[4]; k++) { var q = k * Math.PI / 2; add(a[0] + a[2] * Math.cos(q), a[1] + a[2] * Math.sin(q)); }
    });
    return b;
  }

  function segsCross(p1, p2, q1, q2) {   // proper or touching intersection of two closed segments
    var d = function (a, b, c) { return cross([b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]]); };
    var d1 = d(q1, q2, p1), d2 = d(q1, q2, p2), d3 = d(p1, p2, q1), d4 = d(p1, p2, q2);
    if (((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) && ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS))) return true;
    var on = function (a, b, c, dv) { return Math.abs(dv) <= EPS && Math.min(a[0], b[0]) - EPS <= c[0] && c[0] <= Math.max(a[0], b[0]) + EPS && Math.min(a[1], b[1]) - EPS <= c[1] && c[1] <= Math.max(a[1], b[1]) + EPS; };
    return on(q1, q2, p1, d1) || on(q1, q2, p2, d2) || on(p1, p2, q1, d3) || on(p1, p2, q2, d4);
  }

  // validate(P) → null | {reason, why}. The refusals of spec §1 that one row can show by itself.
  function validate(P0) {
    var P = par(P0), ax = P.axis || {};
    if (!(+P.thickness > 0)) return { reason: 'no-thickness', why: 'no wall type and no typed thickness' };
    if (!(+P.height > 0)) return { reason: 'no-height', why: 'no wall type and no typed height' };
    if (ax.line) {
      var A = ax.line[0], B = ax.line[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (!(L > (P._typed ? EPS : SNAP_TOL))) return { reason: 'zero-length', why: 'the wall is ' + L.toFixed(3) + ' m long (a click within ' + SNAP_TOL + ' m of the previous point is the same point)' };
      var fp = footprint(P), r = fp.ring;
      // a mitre so sharp that an end passes the other end: the quad crosses itself, i.e. the two walls of the corner overlap
      if (segsCross(r[0], r[1], r[2], r[3]) || segsCross(r[1], r[2], r[3], r[0]) || !(fp.area > EPS)) return { reason: 'self-overlap', why: 'the corner is too sharp for this thickness: the mitred wall crosses itself' };
      return null;
    }
    if (ax.arc) {
      var c = ax.arc, d = sweep(c.a0, c.a1);
      if (!(c.r > 0)) return { reason: 'zero-length', why: 'the arc radius is 0' };
      if (d < 1e-9 || d > TWO_PI - 1e-9) return { reason: 'arc-sweep-full', why: 'start and end are on one ray: a full ring is not one wall, draw two arcs' };
      var rr = radii(c.r, +P.thickness, P.justify);
      if (!(rr.ri > 0)) return { reason: 'arc-thickness-exceeds-radius', why: 'thickness ' + (+P.thickness).toFixed(3) + ' m leaves no inner radius at r = ' + c.r.toFixed(3) + ' m' };
      if (!(c.r * d > (P._typed ? EPS : SNAP_TOL))) return { reason: 'zero-length', why: 'the arc is ' + (c.r * d).toFixed(3) + ' m long' };
      return null;
    }
    return { reason: 'zero-length', why: 'no axis' };
  }

  // chain(points, o) → {ok, rows, closed} | {ok:false, reason, why, at}. One row per segment of a clicked line / polyline / rectangle.
  // o = {thickness, height, justify, baseZ, closed, typed}. Consecutive straight walls of the chain carry join.{start,end}.dir.
  function chain(points, o) {
    o = o || {};
    var pts = points.map(function (p) { return [+p[0], +p[1]]; }), n = pts.length, closed = !!o.closed && n >= 3;
    var segN = closed ? n : n - 1;
    if (segN < 1) return { ok: false, reason: 'zero-length', why: 'a wall needs two points', at: 0 };
    var rows = [];
    for (var i = 0; i < segN; i++) {
      var A = pts[i], B = pts[(i + 1) % n];
      var P = { axis: { line: [A, B] }, thickness: o.thickness, height: o.height, justify: o.justify || 'centre', base: { z: o.baseZ || 0 }, ifc_class: 'IfcWall' };
      if (o.typed) P._typed = true;
      var j = {};
      if (closed || i > 0) { var w = unit([pts[(i - 1 + n) % n][0] - A[0], pts[(i - 1 + n) % n][1] - A[1]]); if (w) j.start = { dir: w }; }
      if (closed || i < segN - 1) { var nx = pts[(i + 2) % n], w2 = unit([nx[0] - B[0], nx[1] - B[1]]); if (w2) j.end = { dir: w2 }; }
      if (j.start || j.end) P.join = j;
      var bad = validate(P);
      if (bad) return { ok: false, reason: bad.reason, why: 'segment ' + (i + 1) + ': ' + bad.why, at: i };
      delete P._typed;
      rows.push(P);
    }
    // self-overlap: a later segment crosses an earlier one other than at their shared vertex; a fold-back (180°) overlaps its neighbour
    for (var a = 0; a < segN; a++) for (var b = a + 1; b < segN; b++) {
      var adj = b === a + 1 || (closed && a === 0 && b === segN - 1);
      var p1 = pts[a], p2 = pts[(a + 1) % n], q1 = pts[b], q2 = pts[(b + 1) % n];
      if (adj) {
        var ua = unit([p2[0] - p1[0], p2[1] - p1[1]]), ub = unit([q2[0] - q1[0], q2[1] - q1[1]]);
        if (ua && ub && Math.abs(cross(ua, ub)) < 1e-9 && ua[0] * ub[0] + ua[1] * ub[1] < 0) return { ok: false, reason: 'self-overlap', why: 'segment ' + (b + 1) + ' folds back onto segment ' + (a + 1), at: b };
        continue;
      }
      if (segsCross(p1, p2, q1, q2)) return { ok: false, reason: 'self-overlap', why: 'segment ' + (b + 1) + ' crosses segment ' + (a + 1), at: b };
    }
    return { ok: true, rows: rows, closed: closed };
  }

  // arcRow(centre, start, end, o) → {ok, row} | {ok:false, reason, why}: "centre, start, end" (the sketch arc's click order,
  // bonsai_sketch.js addArcPoint): r = |start − centre|, a0 = start's direction, a1 = end's direction (its distance ignored).
  function arcRow(c, s, e, o) {
    o = o || {};
    var r = Math.hypot(s[0] - c[0], s[1] - c[1]);
    var P = { axis: { arc: { cx: +c[0], cy: +c[1], r: r, a0: Math.atan2(s[1] - c[1], s[0] - c[0]), a1: Math.atan2(e[1] - c[1], e[0] - c[0]) } },
      thickness: o.thickness, height: o.height, justify: o.justify || 'centre', base: { z: o.baseZ || 0 }, ifc_class: 'IfcWall' };
    if (o.typed) P._typed = true;
    var bad = validate(P); delete P._typed;
    return bad ? { ok: false, reason: bad.reason, why: bad.why } : { ok: true, row: P };
  }

  // §WALL-JOIN: the corner of two rows of one chain closes exactly only when both have the same thickness and justify.
  function joinNotch(Pa, Pb) {
    var a = par(Pa), b = par(Pb), dt = Math.abs((+a.thickness) - (+b.thickness));
    return { dt: dt, closes: dt < 1e-9 && (a.justify || 'centre') === (b.justify || 'centre') };
  }

  // ── §WALL-JOINS (prompts/SPEC_LEVELS_JOINS.md §2): joins DERIVED from the walls' axes, never stored as geometry ──
  // deriveJoins(list) — list = [{id, at, P (effective row), moves:[{at, dx, dy, dz} | {at, mirror: {p, u}}], skip?}] in any order; at = the row's place in the (expanded) op
  // list, moves = the translations the fold applies to that wall (its own GEOM_MOVE rows, derived rides, level edits). skip = not a pure translation
  // (rotated / grid-scaled) or not straight: it keeps its stored join and takes none.
  // TOPOLOGY (op order, "as drawn"): a wall A joins an EARLIER wall B when, with B where it stood when A was drawn and their heights overlapping:
  //   L  an end of A and an end of B are both within max(tA, tB) of the crossing X of their axes (not parallel: |sin| ≥ 1e-3);
  //   T  an end of A lies within B's band (≤ tB/2 of B's axis) and projects inside B's length.
  //   L before T; per end the nearest; an end of B takes one L only (a three-way corner keeps the first, said).
  // GEOMETRY (final positions, every fold): L → both ends capped on the bisector through the crossing of the two FINAL axes; T → A's end capped on B's
  // near face. A join whose geometry no longer holds (parallel axes, a T outside B, a cap that would leave no wall, heights no longer overlapping)
  // is BROKEN: both ends butt, named in notes. Caps are returned in each wall's row frame (final translation removed). An end whose derived cap
  // equals what the row's stored join gives (≤1e-9) is left to the stored join, so an unmoved drawn chain folds byte-for-byte as before.
  // → {byId: {id: {start: cap|null, end: cap|null}}, pairs: [[a, b, 'L'|'T']], notes: [string], stats}
  // explicit = [{at, a, b}] (§3 Trim/Extend to corner, GEOM_JOIN rows): at that place in the log, the ends of a and b nearest the crossing of their
  // axes (as they stood then) are joined as an L — replacing what those two ends had. Applied after the drawn topology, in op order.
  function deriveJoins(list, explicit) {
    var EPS = 1e-9, W = [], byId = {}, pairs = [], notes = [];
    (list || []).forEach(function (w) { var P = par(w.P), ax = P.axis && P.axis.line; if (!w.skip && ax && +P.thickness > 0) W.push({ id: w.id, at: w.at, P: P, ax: ax, t: +P.thickness, moves: w.moves || [] }); });
    W.sort(function (a, b) { return a.at - b.at; });
    // a wall's transform at a place in the log = its moves AND (§3b.1 MIRROR) its reflections, composed in op order: an affine plan map
    // {a, b, c, d, tx, ty} (x' = a·x + b·y + tx, y' = c·x + d·y + ty) + tz. Translations only → a = d = 1, b = c = 0: the arithmetic below is the old one.
    var pos = function (w, at) {
      var A = { a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0, tz: 0, m: 1 };
      for (var i = 0; i < w.moves.length; i++) {
        var m = w.moves[i]; if (!(m.at < at)) continue;
        if (m.mirror) { var R = reflOf(m.mirror), na = R.a * A.a + R.b * A.c, nb = R.a * A.b + R.b * A.d, nc = R.c * A.a + R.d * A.c, nd = R.c * A.b + R.d * A.d, p = m.mirror.p;
          var qx = A.tx - p[0], qy = A.ty - p[1]; A = { a: na, b: nb, c: nc, d: nd, tx: p[0] + R.a * qx + R.b * qy, ty: p[1] + R.c * qx + R.d * qy, tz: A.tz, m: -A.m }; }
        else { A.tx += +m.dx || 0; A.ty += +m.dy || 0; A.tz += +m.dz || 0; }
      }
      return A;
    };
    var ap = function (A, p) { return A.m === 1 && A.a === 1 && A.b === 0 && A.c === 0 && A.d === 1 ? [p[0] + A.tx, p[1] + A.ty] : [A.a * p[0] + A.b * p[1] + A.tx, A.c * p[0] + A.d * p[1] + A.ty]; };
    var axis = function (w, A) { return [ap(A, w.ax[0]), ap(A, w.ax[1])]; };
    var zr = function (w, A) { var z = (w.P.base && +w.P.base.z) || 0; return [z + A.tz, z + A.tz + (+w.P.height || 0)]; };
    var zOver = function (a, b) { return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 1e-6; };
    var cross2 = function (p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
    var meet = function (a, b) {   // crossing of two infinite lines a, b ([[x,y],[x,y]]) → [x,y] | null (parallel)
      var ua = [a[1][0] - a[0][0], a[1][1] - a[0][1]], ub = [b[1][0] - b[0][0], b[1][1] - b[0][1]], la = Math.hypot(ua[0], ua[1]), lb = Math.hypot(ub[0], ub[1]);
      if (la < EPS || lb < EPS) return null; var den = cross(ua, ub); if (Math.abs(den) / (la * lb) < 1e-3) return null;
      var tt = cross([b[0][0] - a[0][0], b[0][1] - a[0][1]], ub) / den; return [a[0][0] + tt * ua[0], a[0][1] + tt * ua[1]];
    };
    var dist = function (p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    // ── topology ──
    var joinOf = {}, takenL = {};   // 'id:e' → {kind, other, oe}
    for (var i = 0; i < W.length; i++) {
      var A = W[i], a = A.ax, zA = zr(A, pos(A, -Infinity));
      for (var e = 0; e < 2; e++) {
        var best = null;
        for (var j = 0; j < i; j++) {
          var B = W[j], dB = pos(B, A.at), b = axis(B, dB);
          if (!zOver(zA, zr(B, dB))) continue;
          var X = meet(a, b); if (!X) continue;
          var tol = Math.max(A.t, B.t) + 1e-6, de = dist(a[e], X);
          if (de <= tol) for (var f = 0; f < 2; f++) {
            if (takenL[B.id + ':' + f]) continue;
            var df = dist(b[f], X); if (df > tol) continue;
            var c = { kind: 'L', other: B.id, oe: f, d: de + df };
            if (!best || best.kind !== 'L' || c.d < best.d) best = c;
          }
          if (best && best.kind === 'L') continue;
          var ub = [b[1][0] - b[0][0], b[1][1] - b[0][1]], LB = Math.hypot(ub[0], ub[1]); if (LB < EPS) continue;
          var perp = Math.abs(cross2(b[0], b[1], a[e])) / LB, s = ((a[e][0] - b[0][0]) * ub[0] + (a[e][1] - b[0][1]) * ub[1]) / LB;
          if (perp <= B.t / 2 + 1e-6 && s > EPS && s < LB - EPS) { var ct = { kind: 'T', other: B.id, d: perp }; if (!best || (best.kind === 'T' && ct.d < best.d)) best = ct; }
        }
        if (!best) continue;
        joinOf[A.id + ':' + e] = best;
        if (best.kind === 'L') { takenL[A.id + ':' + e] = 1; takenL[best.other + ':' + best.oe] = 1; joinOf[best.other + ':' + best.oe] = { kind: 'L', other: A.id, oe: e, mirror: true }; }
      }
      // T the other way: a free end of an EARLIER wall that the new wall A was drawn across (the end lies in A's band, inside A's length)
      var uA = [a[1][0] - a[0][0], a[1][1] - a[0][1]], LA = Math.hypot(uA[0], uA[1]);
      if (LA > EPS) for (var jj = 0; jj < i; jj++) {
        var B2 = W[jj], dB2 = pos(B2, A.at), b2 = axis(B2, dB2);
        if (!zOver(zA, zr(B2, dB2)) || !meet(a, b2)) continue;
        for (var f2 = 0; f2 < 2; f2++) {
          if (joinOf[B2.id + ':' + f2]) continue;
          var perp2 = Math.abs(cross2(a[0], a[1], b2[f2])) / LA, s2 = ((b2[f2][0] - a[0][0]) * uA[0] + (b2[f2][1] - a[0][1]) * uA[1]) / LA;
          if (perp2 <= A.t / 2 + 1e-6 && s2 > EPS && s2 < LA - EPS) joinOf[B2.id + ':' + f2] = { kind: 'T', other: A.id, d: perp2 };
        }
      }
    }
    // §3 Trim/Extend to corner: the explicit L joins, in op order
    var Wid = {}; W.forEach(function (w) { Wid[String(w.id)] = w; });
    var unjoin = function (id, e) { var k0 = id + ':' + e, J0 = joinOf[k0]; if (!J0) return; delete joinOf[k0]; delete takenL[k0]; if (J0.kind === 'L') { delete joinOf[J0.other + ':' + J0.oe]; delete takenL[J0.other + ':' + J0.oe]; } };
    (explicit || []).slice().sort(function (p, q) { return p.at - q.at; }).forEach(function (x) {
      var A = Wid[String(x.a)], B = Wid[String(x.b)]; if (!A || !B || A === B) { notes.push('corner ' + x.a + '/' + x.b + ' names a wall that takes no join'); return; }
      var a = axis(A, pos(A, x.at)), b = axis(B, pos(B, x.at)), X = meet(a, b); if (!X) { notes.push('corner ' + x.a + '/' + x.b + ' parallel'); return; }
      var e = dist(a[0], X) <= dist(a[1], X) ? 0 : 1, f = dist(b[0], X) <= dist(b[1], X) ? 0 : 1;
      unjoin(A.id, e); unjoin(B.id, f);
      joinOf[A.id + ':' + e] = { kind: 'L', other: B.id, oe: f, d: 0, explicit: true }; joinOf[B.id + ':' + f] = { kind: 'L', other: A.id, oe: e, mirror: true };
      takenL[A.id + ':' + e] = 1; takenL[B.id + ':' + f] = 1;
    });
    // ── geometry, final positions ──
    var W2 = {}; W.forEach(function (w) { W2[w.id] = w; });
    var fin = {}; W.forEach(function (w) { fin[w.id] = pos(w, Infinity); });
    var finAx = function (w) { return axis(w, fin[w.id]); };
    var caps = {}, broken = 0, joined = 0, kept = 0;
    var setCap = function (w, e, cap) { (caps[w.id] = caps[w.id] || {})[e === 0 ? 'start' : 'end'] = cap; };
    // world → the wall's row frame (the inverse of its final transform); a cap's direction goes back through the linear part only
    var toRow = function (w, p) { var A = fin[w.id]; if (A.m === 1 && A.a === 1 && A.b === 0 && A.c === 0 && A.d === 1) return [p[0] - A.tx, p[1] - A.ty];
      var x = p[0] - A.tx, y = p[1] - A.ty, det = A.a * A.d - A.b * A.c; return [(A.d * x - A.b * y) / det, (-A.c * x + A.a * y) / det]; };
    var dirRow = function (w, v) { var A = fin[w.id]; if (A.m === 1 && A.a === 1 && A.b === 0 && A.c === 0 && A.d === 1) return v;
      var det = A.a * A.d - A.b * A.c; return [(A.d * v[0] - A.b * v[1]) / det, (-A.c * v[0] + A.a * v[1]) / det]; };
    var seenPair = {};
    Object.keys(joinOf).forEach(function (k) {
      var id = k.slice(0, k.lastIndexOf(':')), e = +k.slice(k.lastIndexOf(':') + 1), J = joinOf[k], A = W2[id], B = W2[J.other];
      if (!A || !B) return;
      var aF = finAx(A), bF = finAx(B), zA = zr(A, fin[A.id]), zB = zr(B, fin[B.id]);
      var pk = [String(A.id), String(B.id)].sort().join('|');
      var brk = function (why) { if (!seenPair[pk + ':b']) { seenPair[pk + ':b'] = 1; notes.push('broken ' + J.kind + ' ' + A.id + '/' + B.id + ' ' + why); broken++; } setCap(A, e, null); if (J.kind === 'L') setCap(B, J.oe, null); };
      if (!zOver(zA, zB)) return brk('heights-no-longer-overlap');
      var uA = unit([aF[1][0] - aF[0][0], aF[1][1] - aF[0][1]]), awayA = e === 0 ? uA : [-uA[0], -uA[1]];
      if (J.kind === 'L') {
        if (J.mirror) return;   // its partner's entry writes both ends
        var X = meet(aF, bF); if (!X) return brk('parallel');
        var uB = unit([bF[1][0] - bF[0][0], bF[1][1] - bF[0][1]]), awayB = J.oe === 0 ? uB : [-uB[0], -uB[1]];
        var m = [awayA[0] + awayB[0], awayA[1] + awayB[1]]; if (Math.hypot(m[0], m[1]) < 1e-9) m = [-uA[1], uA[0]];
        setCap(A, e, { c: toRow(A, X), m: dirRow(A, m) }); setCap(B, J.oe, { c: toRow(B, X), m: dirRow(B, m) });
        if (!seenPair[pk]) { seenPair[pk] = 1; pairs.push([isNaN(+A.id) ? A.id : +A.id, isNaN(+B.id) ? B.id : +B.id, 'L']); joined++; }
        return;
      }
      // T: A's end on B's near face (the face on the side of A's body)
      var uBt = unit([bF[1][0] - bF[0][0], bF[1][1] - bF[0][1]]), nB = [-uBt[1], uBt[0]], oB = offsets(B.t, B.P.justify);
      if (fin[B.id].m === -1) oB = [-oB[1], -oB[0]];   // §3b.1: a mirrored wall's band lies on the other side of its world axis' left normal
      var side = (aF[1 - e][0] - bF[0][0]) * nB[0] + (aF[1 - e][1] - bF[0][1]) * nB[1], on = side > 0 ? oB[1] : oB[0];
      var c0 = [bF[0][0] + on * nB[0], bF[0][1] + on * nB[1]], face = [c0, [c0[0] + uBt[0], c0[1] + uBt[1]]];
      var Xt = meet(aF, face); if (!Xt) return brk('parallel');
      var LB = dist(bF[0], bF[1]), st = (Xt[0] - c0[0]) * uBt[0] + (Xt[1] - c0[1]) * uBt[1];
      if (st < -B.t / 2 || st > LB + B.t / 2) return brk('T-outside-host');
      setCap(A, e, { c: toRow(A, c0), m: dirRow(A, uBt) });
      pairs.push([isNaN(+A.id) ? A.id : +A.id, isNaN(+B.id) ? B.id : +B.id, 'T']); joined++;
    });
    // each wall: its derived caps (an end with no join = a butt). A cap that would leave no wall (its ends cross on a face) breaks that wall's joins.
    // Equal to what the row's stored chain join gives (≤1e-9) → nothing is sent (the row folds byte-for-byte as before); else byId[id] = the caps.
    W.forEach(function (w) {
      var C = caps[w.id] || {}, st = C.start === undefined ? null : C.start, en = C.end === undefined ? null : C.end;
      if (st || en) {
        var fp = footprint(Object.assign({}, w.P, { _jc: { start: st, end: en } })), r = fp.ring, u = fp.frame.u;
        var l0 = (r[1][0] - r[0][0]) * u[0] + (r[1][1] - r[0][1]) * u[1], l1 = (r[2][0] - r[3][0]) * u[0] + (r[2][1] - r[3][1]) * u[1];
        if (!(l0 > 1e-6 && l1 > 1e-6)) { notes.push('broken caps ' + w.id + ' (the wall would be ' + Math.min(l0, l1).toFixed(4) + ' m on a face)'); broken++; st = null; en = null;
          for (var pi2 = pairs.length - 1; pi2 >= 0; pi2--) if (String(pairs[pi2][0]) === String(w.id) || String(pairs[pi2][1]) === String(w.id)) pairs.splice(pi2, 1); }
      }
      var same = function (c, e2) { var sj = stored(w.P, e2); if (!c && !sj) return true; if (!c || !sj) return false;
        return Math.abs(c.c[0] - sj.c[0]) <= 1e-9 && Math.abs(c.c[1] - sj.c[1]) <= 1e-9 && Math.abs(cross(unit(c.m), unit(sj.m))) <= 1e-9; };
      if (same(st, 0) && same(en, 1)) { kept++; return; }
      byId[w.id] = { start: st, end: en };
      if ((w.P.join && (w.P.join.start || w.P.join.end)) && !st && !en) notes.push('stored join dropped ' + w.id + ' (no wall joins it now)');
    });
    return { byId: byId, pairs: pairs, notes: notes, stats: { walls: W.length, joined: joined, broken: broken, keptStored: kept, derived: Object.keys(byId).length } };
    // the cap the row's stored chain join gives at end e (null = butt): the line through the vertex along u_away + dir
    function stored(P, e) {
      var j = P.join && (e === 0 ? P.join.start : P.join.end); if (!j || !j.dir) return null;
      var L = P.axis.line, u = unit([L[1][0] - L[0][0], L[1][1] - L[0][1]]), d = unit(j.dir); if (!u || !d) return null;
      var aw = e === 0 ? u : [-u[0], -u[1]], m = [aw[0] + d[0], aw[1] + d[1]]; if (Math.hypot(m[0], m[1]) < 1e-9) m = [-u[1], u[0]];
      return { c: [L[e][0], L[e][1]], m: m };
    }
  }

  function volume(P0) { var P = par(P0); return footprint(P).area * (+P.height); }

  // A rigid plan placement {c, s, tx, ty, tz} (rotation about +Z by atan2(s, c), then translation) applied to a point.
  // §3b.1 MIRROR: a mirrored placement (m = −1) flips the row frame first (world = Rot·diag(1, m)·p + t)
  function place(xf, p) { if (!xf) return [p[0], p[1]]; var y = xf.m === -1 ? -p[1] : p[1]; return [xf.c * p[0] - xf.s * y + xf.tx, xf.s * p[0] + xf.c * y + xf.ty]; }

  // §1b WALL-SNAP (SPEC_DESIGNER_PARITY.md — Witness: W-WALL-SNAP): a wall's outline in plan = the convex hull of its mesh's vertices (x, y),
  // exact for a straight wall at any angle (Hospital's outline walls are diagonal: a bounding box corner there is empty space). Andrew's
  // monotone chain; points within 1e-9 m merged; vertices within 1e-4 m of their neighbours' line dropped. Returns the hull CCW, no repeated end point.
  var PLAN_SNAP_TOL = 0.3;   // metres — the value Move's snap uses (modeller.html GEOM_SNAP_TOL)
  function planHull(pts) {
    var P = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), u = [];
    for (var i = 0; i < P.length; i++) if (!u.length || Math.abs(P[i][0] - u[u.length - 1][0]) > 1e-9 || Math.abs(P[i][1] - u[u.length - 1][1]) > 1e-9) u.push(P[i]);
    if (u.length < 3) return u;
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], hi = [];
    for (var j = 0; j < u.length; j++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], u[j]) <= 0) lo.pop(); lo.push(u[j]); }
    for (var k = u.length - 1; k >= 0; k--) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], u[k]) <= 0) hi.pop(); hi.push(u[k]); }
    lo.pop(); hi.pop(); var H = lo.concat(hi);
    // a vertex within 1e-4 m of the line through its neighbours is ON a face (an opening's edge, float noise), not a corner: dropped, so a
    // face snaps smoothly and a corner snap means a real corner
    for (var g = 0; g < H.length && H.length > 3;) {
      var pa = H[(g + H.length - 1) % H.length], pb = H[g], pc = H[(g + 1) % H.length], L = Math.hypot(pc[0] - pa[0], pc[1] - pa[1]);
      if (L > 0 && Math.abs(cr(pa, pc, pb)) / L < 1e-4) H.splice(g, 1); else g++;
    }
    return H;
  }
  // index = [{fid, hull}] → the snap for a plan point: a hull CORNER within tol (nearest), else the nearest point on a hull EDGE within tol,
  // else null (the caller falls back to the grid). {x, y, kind:'corner'|'edge', fid, d}
  function snapPlan(index, x, y, tol) {
    tol = tol == null ? PLAN_SNAP_TOL : tol; var bc = null, be = null;
    for (var i = 0; i < index.length; i++) {
      var w = index[i], h = w.hull, n = h.length; if (!n) continue;
      if (w.box && (x < w.box[0] - tol || x > w.box[2] + tol || y < w.box[1] - tol || y > w.box[3] + tol)) continue;
      for (var j = 0; j < n; j++) {
        var a = h[j], d = Math.hypot(a[0] - x, a[1] - y);
        if (d <= tol && (!bc || d < bc.d)) bc = { x: a[0], y: a[1], kind: 'corner', fid: w.fid, d: d };
        if (n < 2) continue;
        var b = h[(j + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey; if (L2 < 1e-18) continue;
        var t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)), px = a[0] + t * ex, py = a[1] + t * ey, de = Math.hypot(px - x, py - y);
        if (de <= tol && (!be || de < be.d)) be = { x: px, y: py, kind: 'edge', fid: w.fid, d: de };
      }
    }
    return bc || be;
  }

  return { TAG: TAG, SNAP_TOL: SNAP_TOL, PLAN_SNAP_TOL: PLAN_SNAP_TOL, planHull: planHull, snapPlan: snapPlan, sweep: sweep, offsets: offsets, radii: radii, footprint: footprint, bbox: bbox, polyArea: polyArea,
    validate: validate, chain: chain, arcRow: arcRow, joinNotch: joinNotch, volume: volume, place: place, segsCross: segsCross, capLine: capLine, deriveJoins: deriveJoins };
});
