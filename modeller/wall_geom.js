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

  // footprint(P) → {kind, segs, ring, area, len, frame} — segs in ring order, the worker's edge list (l = line [x0,y0,x1,y1],
  // a = arc [cx,cy,r,a0,a1] with a1 > a0, CCW). For an arc wall `ring` holds the 4 corners only (the arcs are in segs).
  function footprint(P0) {
    var P = par(P0), ax = P.axis || {}, t = +P.thickness;
    if (ax.line) {
      var A = ax.line[0], B = ax.line[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      var u = L > EPS ? [(B[0] - A[0]) / L, (B[1] - A[1]) / L] : [1, 0], n = [-u[1], u[0]], o = offsets(t, P.justify);
      var j = P.join || {}, js = j.start && j.start.dir, je = j.end && j.end.dir;
      var sA = function (oo) { return capShift(u, n, oo, u, js); };
      var sB = function (oo) { return capShift(u, n, oo, [-u[0], -u[1]], je); };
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

  function volume(P0) { var P = par(P0); return footprint(P).area * (+P.height); }

  // A rigid plan placement {c, s, tx, ty, tz} (rotation about +Z by atan2(s, c), then translation) applied to a point.
  function place(xf, p) { return xf ? [xf.c * p[0] - xf.s * p[1] + xf.tx, xf.s * p[0] + xf.c * p[1] + xf.ty] : [p[0], p[1]]; }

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
    validate: validate, chain: chain, arcRow: arcRow, joinNotch: joinNotch, volume: volume, place: place, segsCross: segsCross };
});
