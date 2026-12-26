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
//    (a1 − a0) mod 2π; 0 means start and end on one ray = a full ring, refused. Arc ends are butt unless a derived join caps them (§2c).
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

  // §2c (prompts/SPEC_LEVELS_JOINS.md §2c — Witness: W-JOINS-CURVED): a POINT cap {p0, p1, mid?, arc?} in the row's own frame: the end runs from the band's
  // face o[0] at p0 to its face o[1] at p1 — straight, through `mid` (a corner of three or more walls), or along the circle arc:{c, r} (an arc host's face).
  function endSegs(from, to, cap) {
    var ln = function (p, q) { return { l: [p[0], p[1], q[0], q[1]] }; };
    if (cap && cap.mid) return [ln(from, cap.mid), ln(cap.mid, to)];
    if (cap && cap.arc) { var c = cap.arc.c, x = Math.atan2(from[1] - c[1], from[0] - c[0]), d = sweep(x, Math.atan2(to[1] - c[1], to[0] - c[0]));
      return [d <= Math.PI ? { a: [c[0], c[1], cap.arc.r, x, x + d] } : { a: [c[0], c[1], cap.arc.r, x + d - TWO_PI, x], rev: true }]; }
    return [ln(from, to)];
  }
  // the signed area inside a closed boundary of segs (lines + arcs, rev = traversed backwards)
  function segsArea(segs) {
    return segs.reduce(function (S, g) { if (g.l) return S + (g.l[0] * g.l[3] - g.l[2] * g.l[1]) / 2;
      var a = g.a, v = 0.5 * (a[2] * a[2] * (a[4] - a[3]) + a[2] * (a[0] * (Math.sin(a[4]) - Math.sin(a[3])) - a[1] * (Math.cos(a[4]) - Math.cos(a[3])))); return S + (g.rev ? -v : v); }, 0);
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
      var sA = jc ? function (oo) { return jc.start && jc.start.m ? capLine(A, u, n, oo, jc.start) : 0; } : function (oo) { return capShift(u, n, oo, u, js); };
      var sB = jc ? function (oo) { return jc.end && jc.end.m ? capLine(B, u, n, oo, jc.end) : 0; } : function (oo) { return capShift(u, n, oo, [-u[0], -u[1]], je); };
      var pt = function (V, oo, s) { return [V[0] + oo * n[0] + s * u[0], V[1] + oo * n[1] + s * u[1]]; };
      var ring = [pt(A, o[0], sA(o[0])), pt(B, o[0], sB(o[0])), pt(B, o[1], sB(o[1])), pt(A, o[1], sA(o[1]))];
      var cS = jc && jc.start && jc.start.p0 ? jc.start : null, cE = jc && jc.end && jc.end.p0 ? jc.end : null;
      if (cS) { ring[0] = cS.p0.slice(); ring[3] = cS.p1.slice(); } if (cE) { ring[1] = cE.p0.slice(); ring[2] = cE.p1.slice(); }
      var segs = [].concat(endSegs(ring[0], ring[1]), endSegs(ring[1], ring[2], cE), endSegs(ring[2], ring[3]), endSegs(ring[3], ring[0], cS));
      return { kind: 'line', segs: segs, ring: ring, area: cS || cE ? segsArea(segs) : polyArea(ring), len: L, frame: { A: A, B: B, u: u, n: n, len: L, o: o } };
    }
    if (ax.arc) {
      var c = ax.arc, d = sweep(c.a0, c.a1), rr = radii(c.r, t, P.justify), a0 = c.a0, a1 = c.a0 + d;
      var at = function (r, a) { return [c.cx + r * Math.cos(a), c.cy + r * Math.sin(a)]; };
      // §2c: a capped end's corners give each face its own angles (unwrapped to the turn nearest the butt end's)
      var J2 = P._jc || {}, aS = J2.start && J2.start.p0 ? J2.start : null, aE = J2.end && J2.end.p0 ? J2.end : null;
      var ang = function (p, near) { var v = Math.atan2(p[1] - c.cy, p[0] - c.cx); return v + TWO_PI * Math.round((near - v) / TWO_PI); };
      var O0 = aS ? ang(aS.p0, a0) : a0, I0 = aS ? ang(aS.p1, a0) : a0, O1 = aE ? ang(aE.p0, a1) : a1, I1 = aE ? ang(aE.p1, a1) : a1;
      var o0 = aS ? aS.p0.slice() : at(rr.ro, a0), o1 = aE ? aE.p0.slice() : at(rr.ro, a1), i1 = aE ? aE.p1.slice() : at(rr.ri, a1), i0 = aS ? aS.p1.slice() : at(rr.ri, a0);
      var sg = [].concat([{ a: [c.cx, c.cy, rr.ro, O0, O1] }], endSegs(o1, i1, aE), [{ a: [c.cx, c.cy, rr.ri, I0, I1], rev: true }], endSegs(i0, o0, aS));
      return { kind: 'arc', ring: [o0, o1, i1, i0], area: aS || aE ? segsArea(sg) : 0.5 * (rr.ro * rr.ro - rr.ri * rr.ri) * d, len: c.r * d, segs: sg,
        frame: { c: [c.cx, c.cy], r: c.r, ri: rr.ri, ro: rr.ro, a0: a0, a1: a1, sweep: d, faces: [[O0, O1], [I0, I1]] } };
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
  // deriveJoins(list) — list = [{id, at, P (effective row), moves:[{at, dx, dy, dz} | {at, mirror: {p, u}} | {at, rot: radians}], skip?}] in any order; at = the row's
  // place in the (expanded) op list, moves = what the fold applies to that wall (its own rows, derived rides, level edits). skip = grid-stretched (not
  // rigid): it keeps its stored join and takes none.
  // TOPOLOGY (op order, "as drawn"): a wall A joins an EARLIER wall B when, with B where it stood when A was drawn and their heights overlapping:
  //   L  an end of A and an end of B are both within max(tA, tB) of the crossing X of their axes (not tangent there: |sin| ≥ 1e-3);
  //   C  (§2c) … and that end of B is joined already: A's end joins that corner (three or more walls);
  //   T  an end of A lies within B's band (≤ tB/2 of B's axis) and projects inside B's length.
  //   L / C before T; per end the nearest.
  // GEOMETRY (final positions, every fold): L → both ends capped on the bisector through the crossing of the two FINAL axes (two straight walls) or on
  // the line through the crossings of their faces (an arc wall in it, §2c); C → each wall ends on the two lines from X to its crossings with its
  // neighbours around the corner; T → A's end capped on B's near face. A join whose geometry no longer holds (parallel axes, a T outside B, a cap that
  // would leave no wall, a face crossing too far away, heights no longer overlapping) is BROKEN: butt ends, named in notes. Caps are returned in each
  // wall's row frame (final placement removed). An end whose derived cap equals what the row's stored join gives (≤1e-9) is left to the stored join,
  // so an unmoved drawn chain folds byte-for-byte as before.
  // → {byId: {id: {start: cap|null, end: cap|null}}, pairs: [[a, b, 'L'|'T'|'C']], notes: [string], stats, place: {id: final placement}}; each rot move gets .pv
  // explicit = [{at, a, b, kind?}] (§3 Trim/Extend, GEOM_JOIN rows): at that place in the log the ends of a and b nearest the crossing of their axes (as
  // they stood then) are joined as an L; kind 'T' (§3c): a's end nearest the crossing is brought to b's near face. Either replaces what those ends had.
  function deriveJoins(list, explicit) {
    var EPS = 1e-9, W = [], byId = {}, pairs = [], notes = [], nm = function (v) { return isNaN(+v) ? v : +v; };
    (list || []).forEach(function (w) { var P = par(w.P), ax = P.axis && P.axis.line, arc = P.axis && P.axis.arc; if (!w.skip && (ax || arc) && +P.thickness > 0) W.push({ id: w.id, at: w.at, P: P, ax: ax, arc: arc, t: +P.thickness, moves: w.moves || [] }); });
    W.sort(function (a, b) { return a.at - b.at; });
    // a wall's transform at a place in the log = its moves AND (§3b.1 MIRROR) its reflections AND (§2c) its turns, composed in op order: an affine plan map
    // {a, b, c, d, tx, ty} (x' = a·x + b·y + tx, y' = c·x + d·y + ty) + tz. Translations only → a = d = 1, b = c = 0: the arithmetic below is the old one.
    var pos = function (w, at) {
      var A = { a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0, tz: 0, m: 1 };
      var turn = function (R, p, m) { var qx = A.tx - p[0], qy = A.ty - p[1]; A = { a: R.a * A.a + R.b * A.c, b: R.a * A.b + R.b * A.d, c: R.c * A.a + R.d * A.c, d: R.c * A.b + R.d * A.d,
        tx: p[0] + R.a * qx + R.b * qy, ty: p[1] + R.c * qx + R.d * qy, tz: A.tz, m: m * A.m }; };
      for (var i = 0; i < w.moves.length; i++) {
        var m = w.moves[i]; if (!(m.at < at)) continue;
        if (m.mirror) turn(reflOf(m.mirror), m.mirror.p, -1);
        else if (m.rot != null) { var bb = planBox(w.P, A), C = Math.cos(m.rot), S = Math.sin(m.rot); m.pv = [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2]; turn({ a: C, b: -S, c: S, d: C }, m.pv, 1); }
        else { A.tx += +m.dx || 0; A.ty += +m.dy || 0; A.tz += +m.dz || 0; }
      }
      return A;
    };
    var ap = function (A, p) { return mapPt(A, p); };
    var zr = function (w, A) { var z = (w.P.base && +w.P.base.z) || 0; return [z + A.tz, z + A.tz + (+w.P.height || 0)]; };
    var zOver = function (a, b) { return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 1e-6; };
    var dist = function (p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    // a wall's axis in the world: E = its two ends; a line {E, u, L}, or an arc {E, c, r, a0 (its start's angle), sw, sg (±1: the way it runs)}
    var geo = function (w, A) {
      if (w.ax) { var E = [ap(A, w.ax[0]), ap(A, w.ax[1])], L = dist(E[0], E[1]); return { E: E, L: L, u: L > EPS ? [(E[1][0] - E[0][0]) / L, (E[1][1] - E[0][1]) / L] : [1, 0] }; }
      var q = w.arc, sw = sweep(q.a0, q.a1), at = function (a) { return ap(A, [q.cx + q.r * Math.cos(a), q.cy + q.r * Math.sin(a)]); }, c = ap(A, [q.cx, q.cy]), E2 = [at(q.a0), at(q.a0 + sw)];
      return { E: E2, c: c, r: +q.r, a0: Math.atan2(E2[0][1] - c[1], E2[0][0] - c[0]), sw: sw, sg: A.m, L: q.r * sw };
    };
    // the curve (infinite line / full circle) of a wall's axis or of its face i (0 = the band's o[0], 1 = o[1])
    var axisCurve = function (g) { return g.c ? { c: g.c, r: g.r } : { q: g.E[0], u: g.u }; };
    var face = function (w, g, i, A) { var o = offsets(w.t, w.P.justify)[i]; if (g.c) return { c: g.c, r: g.r - o };
      var n = [-g.u[1] * A.m, g.u[0] * A.m]; return { q: [g.E[0][0] + o * n[0], g.E[0][1] + o * n[1]], u: g.u }; };
    // the way the curve runs at p (start → end), and where p lies along the wall: s in metres from its start (an arc: the turn nearest its middle)
    var tangent = function (g, p) { if (!g.c) return g.u; var x = p[0] - g.c[0], y = p[1] - g.c[1], l = Math.hypot(x, y) || 1; return [-y / l * g.sg, x / l * g.sg]; };
    var along = function (g, p) { var a = g.E[0], b = g.E[1]; if (!g.c) return ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / g.L;
      var d = (Math.atan2(p[1] - g.c[1], p[0] - g.c[0]) - g.a0) * g.sg, mid = g.sw / 2; return g.r * (d + TWO_PI * Math.round((mid - d) / TWO_PI)); };
    var offAxis = function (g, p) { var a = g.E[0], b = g.E[1]; return g.c ? Math.abs(dist(p, g.c) - g.r) : Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / g.L; };
    var away = function (g, e, p) { var v = tangent(g, p); return e === 0 ? v : [-v[0], -v[1]]; };
    // the crossing of two axes nearest the points given (sum of distances); null = none, or tangent there (|sin| < 1e-3)
    var meetAxes = function (g, h, near) {
      if (!g.c && !h.c) return meet(g.E, h.E);
      var P = crossings(axisCurve(g), axisCurve(h)), best = null, bd = Infinity;
      P.forEach(function (p) { if (Math.abs(cross(tangent(g, p), tangent(h, p))) < 1e-3) return; var d = near.reduce(function (s, q) { return s + dist(p, q); }, 0); if (d < bd) { bd = d; best = p; } });
      return best;
    };
    var meet = function (a, b) {   // crossing of two infinite lines a, b ([[x,y],[x,y]]) → [x,y] | null (parallel)
      var ua = [a[1][0] - a[0][0], a[1][1] - a[0][1]], ub = [b[1][0] - b[0][0], b[1][1] - b[0][1]], la = Math.hypot(ua[0], ua[1]), lb = Math.hypot(ub[0], ub[1]);
      if (la < EPS || lb < EPS) return null; var den = cross(ua, ub); if (Math.abs(den) / (la * lb) < 1e-3) return null;
      var tt = cross([b[0][0] - a[0][0], b[0][1] - a[0][1]], ub) / den; return [a[0][0] + tt * ua[0], a[0][1] + tt * ua[1]];
    };
    var nearestTo = function (P, X) { return P.reduce(function (b, p) { return !b || dist(p, X) < dist(b, X) ? p : b; }, null); };
    var inBand = function (B, gB, p) { var s = along(gB, p), d = offAxis(gB, p); return d <= B.t / 2 + 1e-6 && s > EPS && s < gB.L - EPS ? d : null; };
    // ── topology ── joinOf: 'id:e' → {kind:'L', other, oe} | {kind:'T', other} | {kind:'C', g}; corners[g] = [{id, e}] in the order they joined
    var joinOf = {}, corners = [], Wid = {}; W.forEach(function (w) { Wid[String(w.id)] = w; });
    for (var i = 0; i < W.length; i++) {
      var A = W[i], pA = pos(A, -Infinity), gA = geo(A, pA), zA = zr(A, pA);
      for (var e = 0; e < 2; e++) {
        var best = null;
        for (var j = 0; j < i; j++) {
          var B = W[j], dB = pos(B, A.at), gB = geo(B, dB);
          if (!zOver(zA, zr(B, dB))) continue;
          var tol = Math.max(A.t, B.t) + 1e-6, any = null;
          for (var f = 0; f < 2; f++) {
            var X = meetAxes(gA, gB, [gA.E[e], gB.E[f]]); if (!X) continue; any = X;
            var de = dist(gA.E[e], X), df = dist(gB.E[f], X); if (de > tol || df > tol) continue;
            var J1 = joinOf[B.id + ':' + f], c = { kind: 'L', other: B.id, oe: f, d: de + df, taken: !!J1 && J1.kind !== 'T' };
            if (!best || best.kind !== 'L' || c.d < best.d - (c.taken && !best.taken ? 1e-6 : 0)) best = c;
          }
          if ((best && best.kind === 'L') || !any) continue;
          var dT = inBand(B, gB, gA.E[e]); if (dT != null && (!best || dT < best.d)) best = { kind: 'T', other: B.id, d: dT };
        }
        if (!best) continue;
        if (best.kind === 'T') { joinOf[A.id + ':' + e] = best; continue; }
        if (!best.taken) { joinOf[A.id + ':' + e] = best; joinOf[best.other + ':' + best.oe] = { kind: 'L', other: A.id, oe: e, mirror: true }; continue; }
        // §2c: that end is joined already → the corner gains a wall (an L pair becomes a corner of three)
        var kB = best.other + ':' + best.oe, Jb = joinOf[kB], g = Jb.g;
        if (Jb.kind === 'L') { g = corners.length; corners.push([{ id: Jb.mirror ? Jb.other : best.other, e: Jb.mirror ? Jb.oe : best.oe }, { id: Jb.mirror ? best.other : Jb.other, e: Jb.mirror ? best.oe : Jb.oe }].sort(function (x, y) { return Wid[String(x.id)].at - Wid[String(y.id)].at; }));
          corners[g].forEach(function (m) { joinOf[m.id + ':' + m.e] = { kind: 'C', g: g }; }); }
        if (corners[g].some(function (m) { return String(m.id) === String(A.id); })) continue;   // its other end is in this corner: a wall takes a corner once
        corners[g].push({ id: A.id, e: e }); joinOf[A.id + ':' + e] = { kind: 'C', g: g };
      }
      // T the other way: a free end of an EARLIER wall that the new wall A was drawn across (the end lies in A's band, inside A's length)
      if (gA.L > EPS) for (var jj = 0; jj < i; jj++) {
        var B2 = W[jj], dB2 = pos(B2, A.at), g2 = geo(B2, dB2);
        if (!zOver(zA, zr(B2, dB2))) continue;
        for (var f2 = 0; f2 < 2; f2++) {
          if (joinOf[B2.id + ':' + f2] || !meetAxes(gA, g2, [g2.E[f2]])) continue;
          var d2 = inBand(A, gA, g2.E[f2]); if (d2 != null) joinOf[B2.id + ':' + f2] = { kind: 'T', other: A.id, d: d2 };
        }
      }
    }
    // §3 Trim/Extend: the explicit joins, in op order. An end taken out of a corner of three leaves an L; out of an L, a free end
    var unjoin = function (id, e) { var k0 = id + ':' + e, J0 = joinOf[k0]; if (!J0) return; delete joinOf[k0];
      if (J0.kind === 'L') delete joinOf[J0.other + ':' + J0.oe];
      if (J0.kind === 'C') { var M = corners[J0.g] = corners[J0.g].filter(function (m) { return !(String(m.id) === String(id) && m.e === e); });
        if (M.length === 2) { joinOf[M[1].id + ':' + M[1].e] = { kind: 'L', other: M[0].id, oe: M[0].e }; joinOf[M[0].id + ':' + M[0].e] = { kind: 'L', other: M[1].id, oe: M[1].e, mirror: true }; } } };
    (explicit || []).slice().sort(function (p, q) { return p.at - q.at; }).forEach(function (x) {
      var A = Wid[String(x.a)], B = Wid[String(x.b)], who = x.a + '/' + x.b; if (!A || !B || A === B) { notes.push('corner ' + who + ' names a wall that takes no join'); return; }
      var a = geo(A, pos(A, x.at)), b = geo(B, pos(B, x.at)), pick = null, T = x.kind === 'T';
      for (var e = 0; e < 2; e++) for (var f = 0; f < (T ? 1 : 2); f++) { var X = meetAxes(a, b, T ? [a.E[e]] : [a.E[e], b.E[f]]); if (!X) continue; var d = dist(a.E[e], X) + (T ? 0 : dist(b.E[f], X)); if (!pick || d < pick.d - EPS) pick = { d: d, e: e, f: f, X: X }; }
      if (!pick) { notes.push('corner ' + who + ' parallel'); return; }
      if (T) { var s = along(b, pick.X); if (s < -B.t / 2 || s > b.L + B.t / 2) { notes.push('corner ' + who + ' t-outside-host'); return; }
        unjoin(A.id, pick.e); joinOf[A.id + ':' + pick.e] = { kind: 'T', other: B.id, d: 0, explicit: true }; return; }
      unjoin(A.id, pick.e); unjoin(B.id, pick.f);
      joinOf[A.id + ':' + pick.e] = { kind: 'L', other: B.id, oe: pick.f, d: 0, explicit: true }; joinOf[B.id + ':' + pick.f] = { kind: 'L', other: A.id, oe: pick.e, mirror: true };
    });
    // ── geometry, final positions ──
    var fin = {}, G = {}, caps = {}, broken = 0, joined = 0, kept = 0, seen = {};
    W.forEach(function (w) { fin[w.id] = pos(w, Infinity); G[w.id] = geo(w, fin[w.id]); });
    var setCap = function (w, e, cap) { (caps[w.id] = caps[w.id] || {})[e === 0 ? 'start' : 'end'] = cap; };
    // world → the wall's row frame (the inverse of its final transform); a cap's direction goes back through the linear part only
    var toRow = function (w, p) { var A = fin[w.id]; if (isShift(A)) return [p[0] - A.tx, p[1] - A.ty];
      var x = p[0] - A.tx, y = p[1] - A.ty, det = A.a * A.d - A.b * A.c; return [(A.d * x - A.b * y) / det, (-A.c * x + A.a * y) / det]; };
    var dirRow = function (w, v) { var A = fin[w.id]; if (isShift(A)) return v;
      var det = A.a * A.d - A.b * A.c; return [(A.d * v[0] - A.b * v[1]) / det, (-A.c * v[0] + A.a * v[1]) / det]; };
    var brk = function (kind, ends, why) { var k = kind + ends.map(function (m) { return m.id; }).sort().join('|'); if (!seen[k]) { seen[k] = 1; notes.push('broken ' + kind + ' ' + ends.map(function (m) { return m.id; }).join('/') + ' ' + why); broken++; }
      ends.forEach(function (m) { setCap(Wid[String(m.id)], m.e, null); }); };
    // the face of wall w (0 | 1) that lies to the LEFT of the direction leaving the corner
    var leftFace = function (w, e, X) { var g = G[w.id], v = away(g, e, X), n = g.c ? [g.c[0] - X[0], g.c[1] - X[1]] : [-g.u[1] * fin[w.id].m, g.u[0] * fin[w.id].m]; return cross(v, n) > 0 ? 1 : 0; };
    var zOf = function (m) { return zr(Wid[String(m.id)], fin[m.id]); };
    var pairUp = function (a, b, kind) { pairs.push([nm(a), nm(b), kind]); joined++; };
    // corner(M, X): the walls ends M around X, each capped on its crossings with its two neighbours (§2c 2 and 3). null = done, else why not
    var corner = function (M, X) {
      var N = M.map(function (m) { var w = Wid[String(m.id)], v = away(G[w.id], m.e, X); return { m: m, w: w, v: v, th: Math.atan2(v[1], v[0]), L: leftFace(w, m.e, X), q: [null, null] }; }).sort(function (p, q) { return p.th - q.th; });
      var lim = 4 * Math.max.apply(null, N.map(function (n) { return n.w.t; }));
      for (var i = 0; i < N.length; i++) {
        var p = N[i], q = N[(i + 1) % N.length], fp = face(p.w, G[p.w.id], p.L, fin[p.w.id]), fq = face(q.w, G[q.w.id], 1 - q.L, fin[q.w.id]);
        if (Math.abs(cross(p.v, q.v)) < 1e-3) {   // they run on into each other: each ends square through X (thicknesses may differ)
          if (p.v[0] * q.v[0] + p.v[1] * q.v[1] > 0) return 'folds-back';
          var nr = { q: X, u: [-p.v[1], p.v[0]] }; p.q[p.L] = nearestTo(crossings(fp, nr), X); q.q[1 - q.L] = nearestTo(crossings(fq, nr), X);
        } else { var Q = nearestTo(crossings(fp, fq), X); if (!Q || dist(Q, X) > lim) return 'too-sharp'; p.q[p.L] = Q; q.q[1 - q.L] = Q; }
        if (!p.q[p.L] || !q.q[1 - q.L]) return 'too-sharp';
      }
      N.forEach(function (n) { var cap = { p0: toRow(n.w, n.q[0]), p1: toRow(n.w, n.q[1]) }; if (N.length > 2) cap.mid = toRow(n.w, X); setCap(n.w, n.m.e, cap); });
      return null;
    };
    var makeL = function (a, b) {
      var A = Wid[String(a.id)], B = Wid[String(b.id)], gA = G[A.id], gB = G[B.id];
      if (!zOver(zOf(a), zOf(b))) return brk('L', [a, b], 'heights-no-longer-overlap');
      var X = meetAxes(gA, gB, [gA.E[a.e], gB.E[b.e]]); if (!X) return brk('L', [a, b], 'parallel');
      if (gA.c || gB.c) { var why = corner([a, b], X); if (why) return brk('L', [a, b], why); return pairUp(A.id, B.id, 'L'); }
      var vA = away(gA, a.e, X), vB = away(gB, b.e, X), m = [vA[0] + vB[0], vA[1] + vB[1]]; if (Math.hypot(m[0], m[1]) < 1e-9) m = [-gA.u[1], gA.u[0]];
      setCap(A, a.e, { c: toRow(A, X), m: dirRow(A, m) }); setCap(B, b.e, { c: toRow(B, X), m: dirRow(B, m) }); pairUp(A.id, B.id, 'L');
    };
    var doneC = {};
    Object.keys(joinOf).forEach(function (k) {
      var id = k.slice(0, k.lastIndexOf(':')), e = +k.slice(k.lastIndexOf(':') + 1), J = joinOf[k], A = Wid[id], me = { id: A.id, e: e };
      if (J.kind === 'L') { if (!J.mirror) makeL(me, { id: J.other, e: J.oe }); return; }   // its partner's entry writes both ends
      if (J.kind === 'C') { if (doneC[J.g]) return; doneC[J.g] = 1;
        // X = the crossing of the first two walls of the corner that cross; a wall whose axis no longer passes there has left the corner (butt, said)
        var M = corners[J.g].slice(), X = null, tm = Math.max.apply(null, M.map(function (m) { return Wid[String(m.id)].t; })) + 1e-6;
        for (var p = 0; p < M.length && !X; p++) for (var q = p + 1; q < M.length && !X; q++) { var a = G[M[p].id], b = G[M[q].id]; X = meetAxes(a, b, [a.E[M[p].e], b.E[M[q].e]]); if (X) { var f1 = M[p], f2 = M[q]; } }
        if (!X) return brk('C', M, 'parallel');
        var stay = M.filter(function (m) { return m === f1 || m === f2 || (offAxis(G[m.id], X) <= tm && zOver(zOf(m), zOf(f1))); });
        M.filter(function (m) { return stay.indexOf(m) < 0; }).forEach(function (m) { brk('C', [m], 'left-the-corner'); });
        if (stay.length === 2) return makeL(stay[1], stay[0]);
        if (!zOver(zOf(f1), zOf(f2))) return brk('C', stay, 'heights-no-longer-overlap');
        var why = corner(stay, X); if (why) return brk('C', stay, why);
        for (var r = 1; r < stay.length; r++) for (var r0 = 0; r0 < r; r0++) pairUp(stay[r].id, stay[r0].id, 'C');   // every two of them touch (the Save gate reads pairs)
        return; }
      // T: A's end on B's near face (the face on the side of A's body)
      var B = Wid[String(J.other)]; if (!B) return; var gA = G[A.id], gB = G[B.id];
      if (!zOver(zOf(me), zr(B, fin[B.id]))) return brk('T', [me], 'on ' + B.id + ' heights-no-longer-overlap');
      var X0 = meetAxes(gA, gB, [gA.E[e]]); if (!X0) return brk('T', [me], 'on ' + B.id + ' parallel');
      var fi, nB = gB.c ? [gB.c[0] - X0[0], gB.c[1] - X0[1]] : [-gB.u[1] * fin[B.id].m, gB.u[0] * fin[B.id].m], other = gA.E[1 - e];   // towards the band's o[1] side
      if (gA.c || gB.c) { var v = away(gA, e, X0); fi = v[0] * nB[0] + v[1] * nB[1] > 0 ? 1 : 0; } else fi = (other[0] - gB.E[0][0]) * nB[0] + (other[1] - gB.E[0][1]) * nB[1] > 0 ? 1 : 0;
      var F = face(B, gB, fi, fin[B.id]), Xt = nearestTo(crossings(axisCurve(gA), F), X0); if (!Xt) return brk('T', [me], 'on ' + B.id + ' parallel');
      var st = along(gB, Xt); if (st < -B.t / 2 || st > gB.L + B.t / 2) return brk('T', [me], 'on ' + B.id + ' T-outside-host');
      if (!gA.c && !gB.c) setCap(A, e, { c: toRow(A, F.q), m: dirRow(A, gB.u) });
      else { var p0 = nearestTo(crossings(face(A, gA, 0, fin[A.id]), F), Xt), p1 = nearestTo(crossings(face(A, gA, 1, fin[A.id]), F), Xt); if (!p0 || !p1) return brk('T', [me], 'on ' + B.id + ' too-sharp');
        var cap = { p0: toRow(A, p0), p1: toRow(A, p1) }; if (F.c) cap.arc = { c: toRow(A, F.c), r: F.r }; setCap(A, e, cap); }
      pairUp(A.id, B.id, 'T');
    });
    // each wall: its derived caps (an end with no join = a butt). A cap that would leave no wall (its ends cross on a face) breaks that wall's joins.
    // Equal to what the row's stored chain join gives (≤1e-9) → nothing is sent (the row folds byte-for-byte as before); else byId[id] = the caps.
    W.forEach(function (w) {
      var C = caps[w.id] || {}, st = C.start === undefined ? null : C.start, en = C.end === undefined ? null : C.end;
      if (st || en) {
        var fp = footprint(Object.assign({}, w.P, { _jc: { start: st, end: en } })), r = fp.ring, u = fp.frame.u, l0, l1;
        if (w.arc) { l0 = fp.segs[0].a[2] * (fp.frame.faces[0][1] - fp.frame.faces[0][0]); l1 = fp.frame.ri * (fp.frame.faces[1][1] - fp.frame.faces[1][0]); if (fp.frame.faces[0][1] - fp.frame.faces[0][0] >= TWO_PI) l0 = 0; }
        else { l0 = (r[1][0] - r[0][0]) * u[0] + (r[1][1] - r[0][1]) * u[1]; l1 = (r[2][0] - r[3][0]) * u[0] + (r[2][1] - r[3][1]) * u[1]; }
        if (!(l0 > 1e-6 && l1 > 1e-6)) { notes.push('broken caps ' + w.id + ' (the wall would be ' + Math.min(l0, l1).toFixed(4) + ' m on a face)'); broken++; st = null; en = null;
          for (var pi2 = pairs.length - 1; pi2 >= 0; pi2--) if (String(pairs[pi2][0]) === String(w.id) || String(pairs[pi2][1]) === String(w.id)) pairs.splice(pi2, 1); }
      }
      var same = function (c, e2) { var sj = stored(w.P, e2); if (!c && !sj) return true; if (!c || !sj || !c.m) return false;
        return Math.abs(c.c[0] - sj.c[0]) <= 1e-9 && Math.abs(c.c[1] - sj.c[1]) <= 1e-9 && Math.abs(cross(unit(c.m), unit(sj.m))) <= 1e-9; };
      if (same(st, 0) && same(en, 1)) { kept++; return; }
      byId[w.id] = { start: st, end: en };
      if ((w.P.join && (w.P.join.start || w.P.join.end)) && !st && !en) notes.push('stored join dropped ' + w.id + ' (no wall joins it now)');
    });
    return { byId: byId, pairs: pairs, notes: notes, place: fin, stats: { walls: W.length, joined: joined, broken: broken, keptStored: kept, derived: Object.keys(byId).length } };
    // the cap the row's stored chain join gives at end e (null = butt): the line through the vertex along u_away + dir
    function stored(P, e) {
      var j = P.join && (e === 0 ? P.join.start : P.join.end); if (!j || !j.dir || !P.axis.line) return null;
      var L = P.axis.line, u = unit([L[1][0] - L[0][0], L[1][1] - L[0][1]]), d = unit(j.dir); if (!u || !d) return null;
      var aw = e === 0 ? u : [-u[0], -u[1]], m = [aw[0] + d[0], aw[1] + d[1]]; if (Math.hypot(m[0], m[1]) < 1e-9) m = [-u[1], u[0]];
      return { c: [L[e][0], L[e][1]], m: m };
    }
  }
  function isShift(M) { return M.m === 1 && M.a === 1 && M.b === 0 && M.c === 0 && M.d === 1; }
  function mapPt(M, p) { return isShift(M) ? [p[0] + M.tx, p[1] + M.ty] : [M.a * p[0] + M.b * p[1] + M.tx, M.c * p[0] + M.d * p[1] + M.ty]; }
  // §2c: the crossings of two curves, each an infinite line {q, u} or a full circle {c, r}
  function crossings(a, b) {
    if (a.u && b.u) { var den = cross(a.u, b.u); if (Math.abs(den) < 1e-12) return []; var t = cross([b.q[0] - a.q[0], b.q[1] - a.q[1]], b.u) / den; return [[a.q[0] + t * a.u[0], a.q[1] + t * a.u[1]]]; }
    if (a.c && b.u) return crossings(b, a);
    var q, u, c, r;
    if (a.u) { q = a.q; u = a.u; c = b.c; r = b.r; }
    else { var dx = b.c[0] - a.c[0], dy = b.c[1] - a.c[1], D = Math.hypot(dx, dy); if (D < 1e-9) return [];   // two circles: their common chord is a line
      var x = (D * D + a.r * a.r - b.r * b.r) / (2 * D); u = [-dy / D, dx / D]; q = [a.c[0] + x * dx / D, a.c[1] + x * dy / D]; c = a.c; r = a.r; }
    var s0 = (c[0] - q[0]) * u[0] + (c[1] - q[1]) * u[1], h = [q[0] + s0 * u[0] - c[0], q[1] + s0 * u[1] - c[1]], dd = r * r - h[0] * h[0] - h[1] * h[1];
    if (dd < -1e-9) return []; var w = Math.sqrt(Math.max(0, dd));
    return [s0 - w, s0 + w].map(function (s) { return [q[0] + s * u[0], q[1] + s * u[1]]; });
  }
  // §2c: the plan box of a row's own footprint (its STORED ends) at placement M — the centre of it is what the fold turns the solid about
  function planBox(P0, M) {
    var P = Object.assign({}, par(P0)); delete P._jc; var th = Math.atan2(M.c, M.a);
    return bbox({ segs: footprint(P).segs.map(function (g) { if (g.l) { var p = mapPt(M, [g.l[0], g.l[1]]), q = mapPt(M, [g.l[2], g.l[3]]); return { l: [p[0], p[1], q[0], q[1]] }; }
      var c = mapPt(M, [g.a[0], g.a[1]]); return { a: M.m === 1 ? [c[0], c[1], g.a[2], g.a[3] + th, g.a[4] + th] : [c[0], c[1], g.a[2], th - g.a[4], th - g.a[3]] }; }) });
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
    tol = tol == null ? PLAN_SNAP_TOL : tol; var bc = null, be = null, bo = null;
    for (var i = 0; i < index.length; i++) {
      var w = index[i], h = w.hull, n = h.length; if (!n) continue;
      if (w.box && (x < w.box[0] - tol || x > w.box[2] + tol || y < w.box[1] - tol || y > w.box[3] + tol)) continue;
      if (w.at) { var dc = Math.hypot(w.at[0] - x, w.at[1] - y); if (!bo || dc < bo.d) bo = { x: w.at[0], y: w.at[1], kind: 'column', fid: w.fid, d: dc }; continue; }   // §2d: a column takes a beam's end to its centre
      for (var j = 0; j < n; j++) {
        var a = h[j], d = Math.hypot(a[0] - x, a[1] - y);
        if (d <= tol && (!bc || d < bc.d)) bc = { x: a[0], y: a[1], kind: 'corner', fid: w.fid, d: d };
        if (n < 2) continue;
        var b = h[(j + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey; if (L2 < 1e-18) continue;
        var t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)), px = a[0] + t * ex, py = a[1] + t * ey, de = Math.hypot(px - x, py - y);
        if (de <= tol && (!be || de < be.d)) be = { x: px, y: py, kind: 'edge', fid: w.fid, d: de };
      }
    }
    return bo || bc || be;
  }

  return { TAG: TAG, SNAP_TOL: SNAP_TOL, PLAN_SNAP_TOL: PLAN_SNAP_TOL, planHull: planHull, snapPlan: snapPlan, sweep: sweep, offsets: offsets, radii: radii, footprint: footprint, bbox: bbox, polyArea: polyArea,
    validate: validate, chain: chain, arcRow: arcRow, joinNotch: joinNotch, volume: volume, place: place, segsCross: segsCross, capLine: capLine, deriveJoins: deriveJoins, mapPt: mapPt, segsArea: segsArea };
});
