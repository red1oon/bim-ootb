// SPDX-License-Identifier: MIT
// roof_geom.js — §SLAB / §ROOF (prompts/SPEC_DESIGNER_PARITY.md §2 GEOM_SLAB, GEOM_ROOF — Witness: W-CLASSED-OPS): the ONE definition of what a
// `GEOM_SLAB {boundary:{points}, thickness, base:{z}, kind, offset?}` and a `GEOM_ROOF {footprint:{points}, pitchDeg, gable:[edge…], overhang,
// thickness, base:{z}}` row MEAN. The worker fold gets its solid's faces from here (bonsai_kernel.js resolves them host-side and sends them with
// the row; the worker builds edges, faces and sews, it derives nothing), the IFC writer writes the same ring / the same faces, and the tool's
// refusals are these. Pure: no DOM, no occt, no THREE. Metres; pitch in degrees. Loaded with wall_geom.js (Bonsai.wallGeom()). Read the log.
//
// THE SLAB  (floor / ceiling / flat roof: one shape, the class is a field — spec §2 "the op type follows the PARAMETER SHAPE")
//   floor     the top face at the level: z ∈ [base.z − t, base.z]                         → IfcSlab FLOOR
//   ceiling   the underside at a typed height above the level: z ∈ [base.z + offset, + t]  → IfcCovering CEILING
//   flatroof  the same rule as a ceiling (a flat roof bears on the typed height)            → IfcSlab ROOF
// THE ROOF  (pitched: any simple footprint + one pitch; each edge "slope" or "gable"; §2c)
//   Every slope edge's plane rises at the pitch from the footprint offset outward by `overhang` (eaves at base.z − tan(pitch)·overhang). Which plane
//   covers which part of the plan is the straight skeleton of that outline: its slope edges move in at one speed, its gable edges stand still (a vertical
//   end face). For a convex footprint this is the lowest plane at each point: the hip roof (all edges slope), the gable roof (two opposite edges gable)
//   or the shed roof (one slope edge). An L, U or T outline gets its valleys the same way.
// OFFSET (§2c A): `outline` = metres every edge of the DRAWN boundary / footprint moves out (< 0: in), corners where the moved neighbours cross (offsetRing).
//   The body is the region between that surface and the same surface lowered by D = thickness / cos(pitch): a constant vertical thickness D
//   over the offset footprint, so its volume is area(offset footprint) · D. Built as planar faces (one top + one bottom per slope edge's region,
//   one vertical face per offset-footprint edge) — the faces the worker sews into the solid and the IFC writer triangulates (one writer).
// Refusals (spec §2, nothing committed): boundary-open (the tool: the ring was not closed), boundary-self-intersecting, zero-area,
// no-thickness, no-offset (a ceiling / flat roof with no typed height), outline-collapses (an offset or an overhang closes a notch or turns an edge round),
// roof-corner-on-line, roof-gable-at-reflex, roof-not-solved (the planes do not cover the outline), roof-pitch-out-of-range (pitch ∉ (0°, 75°]),
// roof-all-gable, roof-overhang-out-of-range (< 0). check*(P) returns {reason, why} or null.
// TRIPLE-EXPORT, the cut_move.js / wall_geom.js pattern: CommonJS (node witnesses), window (the lazy <script>), self.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.RoofGeom = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§ROOF', EPS = 1e-9, AREA_TOL = 1e-6, PITCH_MAX = 75;
  var KINDS = { floor: { ifc_class: 'IfcSlab', predefined_type: 'FLOOR' }, ceiling: { ifc_class: 'IfcCovering', predefined_type: 'CEILING' },
    flatroof: { ifc_class: 'IfcSlab', predefined_type: 'ROOF' },
    room: { ifc_class: 'IfcSpace', predefined_type: 'INTERNAL' } };   // §ROOM (SPEC_DESIGNER_PARITY.md §9b — Witness: W-ROOM-AREA): a room = an outline + a height, standing on the level

  function par(P) { return typeof P === 'string' ? JSON.parse(P) : (P || {}); }
  function cross(a, b) { return a[0] * b[1] - a[1] * b[0]; }
  function area(ring) { var s = 0; for (var i = 0; i < ring.length; i++) { var p = ring[i], q = ring[(i + 1) % ring.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; }
  function ccw(ring) { var r = ring.map(function (p) { return [+p[0], +p[1]]; }); return area(r) < 0 ? r.reverse() : r; }
  function segsCross(p1, p2, q1, q2) {   // proper or touching intersection of two closed segments (wall_geom.js's rule)
    var d = function (a, b, c) { return cross([b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]]); };
    var d1 = d(q1, q2, p1), d2 = d(q1, q2, p2), d3 = d(p1, p2, q1), d4 = d(p1, p2, q2);
    if (((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) && ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS))) return true;
    var on = function (a, b, c, dv) { return Math.abs(dv) <= EPS && Math.min(a[0], b[0]) - EPS <= c[0] && c[0] <= Math.max(a[0], b[0]) + EPS && Math.min(a[1], b[1]) - EPS <= c[1] && c[1] <= Math.max(a[1], b[1]) + EPS; };
    return on(q1, q2, p1, d1) || on(q1, q2, p2, d2) || on(p1, p2, q1, d3) || on(p1, p2, q2, d4);
  }

  // checkRing(points) → null | {reason, why}: a closed boundary (the ring closes by construction; the TOOL refuses boundary-open)
  function checkRing(pts) {
    var n = pts ? pts.length : 0, i, j;
    if (n < 3) return { reason: 'zero-area', why: 'a boundary needs 3 corners (it has ' + n + ')' };
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;   // adjacent edges share a corner
      if (segsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return { reason: 'boundary-self-intersecting', why: 'edge ' + (j + 1) + ' crosses edge ' + (i + 1) };
    }
    var a = area(pts);
    if (!(Math.abs(a) > AREA_TOL)) return { reason: 'zero-area', why: 'the boundary encloses ' + Math.abs(a).toExponential(2) + ' m² (its corners are on one line)' };
    for (i = 0; i < n; i++) {   // a spike: an edge folding straight back onto the previous one
      var p = pts[(i + n - 1) % n], q = pts[i], r = pts[(i + 1) % n], u = [q[0] - p[0], q[1] - p[1]], v = [r[0] - q[0], r[1] - q[1]];
      if (Math.hypot(u[0], u[1]) < EPS || Math.hypot(v[0], v[1]) < EPS) return { reason: 'zero-area', why: 'corner ' + (i + 1) + ' repeats the previous one (an edge of zero length)' };
      if (Math.abs(cross(u, v)) <= EPS * Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) && u[0] * v[0] + u[1] * v[1] < 0) return { reason: 'boundary-self-intersecting', why: 'edge ' + (i + 1) + ' folds straight back onto edge ' + i };
    }
    return null;
  }

  // ── OFFSET (§2c A) ── a CCW ring with every edge moved out by d: corner k = edge k−1 ∩ edge k. null when an edge turns round or the ring crosses itself
  function edgeLines(ring) {   // inward (left) unit normal n and c: the line is n·p = c, inside is n·p > c
    return ring.map(function (p, i) { var q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l; return { nx: nx, ny: ny, c: nx * p[0] + ny * p[1] }; });
  }
  function offsetRing(ring, d) {
    var n = ring.length, L = edgeLines(ring);
    var O = ring.map(function (p, k) {
      var A = L[(k + n - 1) % n], B = L[k], det = A.nx * B.ny - A.ny * B.nx, ca = A.c - d, cb = B.c - d;
      if (Math.abs(det) <= EPS) return [p[0] - B.nx * d, p[1] - B.ny * d];   // a corner on a straight line
      return [(ca * B.ny - cb * A.ny) / det, (A.nx * cb - B.nx * ca) / det];
    });
    for (var i = 0; i < n; i++) { var a = O[i], b = O[(i + 1) % n], p = ring[i], q = ring[(i + 1) % n]; if (!((b[0] - a[0]) * (q[0] - p[0]) + (b[1] - a[1]) * (q[1] - p[1]) > EPS)) return null; }
    return checkRing(O) ? null : O;
  }
  function outlineRing(pts, d) { var r = ccw(pts); return +d ? offsetRing(r, +d) : r; }
  function ringHolds(ring, box) {   // every corner of the box inside the ring and no edge of the one through an edge of the other
    var inside = function (p) { var c = false; for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) { var a = ring[i], b = ring[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    return box.every(inside) && !ring.some(function (a, i) { return box.some(function (p, k) { return segsCross(a, ring[(i + 1) % ring.length], p, box[(k + 1) % 4]); }); });
  }
  var COLLAPSE = function (what, d) { return { reason: 'outline-collapses', why: what + ' ' + d + ' m turns an edge round or makes the outline cross itself' }; };

  // ── SLAB ──
  function checkSlab(P0) {
    var P = par(P0);
    if (!KINDS[P.kind]) return { reason: 'no-kind', why: 'kind ' + P.kind + ' is not floor / ceiling / flatroof / room' };
    if (!(+P.thickness > 0)) return { reason: 'no-thickness', why: P.kind === 'room' ? 'no typed room height and no picked walls to read it from' : 'no type and no typed thickness' };
    if (P.kind !== 'floor' && P.kind !== 'room' && !(isFinite(+P.offset) && P.offset !== null && P.offset !== '')) return { reason: 'no-offset', why: 'a ' + (P.kind === 'ceiling' ? 'ceiling' : 'flat roof') + ' needs its typed height above the level' };
    var pts = ((P.boundary || {}).points) || [];
    return checkRing(pts) || (outlineRing(pts, P.outline) ? null : COLLAPSE('an offset of', P.outline));
  }
  function slabZ(P0) {
    var P = par(P0), z = (P.base && +P.base.z) || 0, t = +P.thickness;
    if (P.kind === 'floor') return { z0: z - t, z1: z };
    if (P.kind === 'room') return { z0: z, z1: z + t };   // §ROOM: the room stands on the level, its height up
    var b = z + (+P.offset || 0); return { z0: b, z1: b + t };
  }
  // slab(P) → {ring (CCW), z0, z1, area, volume}: the worker extrudes ring from z0 by z1 − z0; the IFC writer writes the same ring at z0
  function slab(P0) {
    var P = par(P0), ring = outlineRing(P.boundary.points, P.outline), z = slabZ(P), a = area(ring);
    return { ring: ring, z0: z.z0, z1: z.z1, area: a, volume: a * (z.z1 - z.z0) };
  }

  // ── ROOF ──
  // each corner of a CCW ring: 1 turns left (convex), −1 turns inward (reflex), 0 on a straight line
  function turns(ring) {
    return ring.map(function (q, i) {
      var p = ring[(i + ring.length - 1) % ring.length], r = ring[(i + 1) % ring.length], u = [q[0] - p[0], q[1] - p[1]], v = [r[0] - q[0], r[1] - q[1]], c = cross(u, v), t = EPS * Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]);
      return c > t ? 1 : c < -t ? -1 : 0;
    });
  }
  // the edge marks → IfcRoofTypeEnum: all slope = HIP_ROOF; one slope = SHED_ROOF; a quad whose two OPPOSITE edges slope = GABLE_ROOF; else NOTDEFINED
  function predefinedType(n, gable) {
    var g = {}; (gable || []).forEach(function (i) { g[i] = 1; });
    var slope = []; for (var i = 0; i < n; i++) if (!g[i]) slope.push(i);
    if (slope.length === n) return 'HIP_ROOF';
    if (slope.length === 1) return 'SHED_ROOF';
    if (n === 4 && slope.length === 2 && Math.abs(slope[0] - slope[1]) === 2) return 'GABLE_ROOF';
    return 'NOTDEFINED';
  }
  function checkRoof(P0) {
    var P = par(P0), pts = ((P.footprint || {}).points) || [];
    if (!(+P.thickness > 0)) return { reason: 'no-thickness', why: 'no type and no typed thickness' };
    var b = checkRing(pts); if (b) return b;
    var pd = +P.pitchDeg;
    if (!(pd > 0 && pd <= PITCH_MAX)) return { reason: 'roof-pitch-out-of-range', why: 'pitch ' + (isFinite(pd) ? pd + '°' : 'not typed') + ' is not in (0°, ' + PITCH_MAX + '°]' };
    var oh = P.overhang == null ? 0 : +P.overhang;
    if (!(oh >= 0)) return { reason: 'roof-overhang-out-of-range', why: 'overhang ' + P.overhang + ' m is negative' };
    var g = P.gable || [], n = pts.length;
    for (var i = 0; i < g.length; i++) if (!(g[i] >= 0 && g[i] < n && Math.floor(g[i]) === +g[i])) return { reason: 'roof-gable-edge', why: 'gable edge ' + g[i] + ' is not an edge of the ' + n + '-edge outline' };
    if (new Set(g.map(Number)).size >= n) return { reason: 'roof-all-gable', why: 'no edge slopes: that is a flat roof (Slab ▸ Flat roof)' };
    var ce = ccwEdges(pts, g), T = turns(ce.ring), ln = T.findIndex(function (t) { return t === 0; }), user = function (k) { return ce.rev ? n - k : k + 1; };
    if (ln >= 0) return { reason: 'roof-corner-on-line', why: 'corner ' + user(ln) + ' is on a straight line between its neighbours: leave it out' };
    for (var k = 0; k < ce.gable.length; k++) { var e = ce.gable[k]; if (T[e] < 0 || T[(e + 1) % n] < 0) return { reason: 'roof-gable-at-reflex', why: 'gable edge ' + (+g[k] + 1) + ' is beside a corner that turns inward: let it slope' }; }
    var F = +P.outline ? offsetRing(ce.ring, +P.outline) : ce.ring; if (!F) return COLLAPSE('an offset of', P.outline);
    if (oh && !offsetRing(F, oh)) return COLLAPSE('an overhang of', oh);
    return roof(P).error || null;
  }
  // the edge index of a CCW-normalised ring keeps the user's edge numbering: if the user's ring was CW, edge i (pts[i]→pts[i+1]) is edge n−2−i
  // of the reversed ring (pts[i+1]→pts[i] runs from reversed index n−2−i)
  function ccwEdges(pts, gable) {
    var n = pts.length, rev = area(pts) < 0;
    return { ring: ccw(pts), rev: rev, gable: (gable || []).map(function (i) { return rev ? ((n - 2 - i) % n + n) % n : +i; }) };
  }
  // skeleton(ring, still) → {regions: [{edge, poly}]} | {error}: which moving edge of a CCW ring covers which part of its plan (§2c B). `still`: {edge: 1}.
  // A wavefront: at time t every moving edge lies t inside its own line. Each corner of the wavefront draws an ARC between its two edges; where the
  // wavefront closes on itself (an edge shrinks to nothing, a corner meets an edge, two edges meet along a length) clean() cuts it there, draws the ridge
  // and goes on with the parts. An edge's region is the closed chain of its own outline edge and the arcs it is a side of.
  function skeleton(ring, still) {
    var n = ring.length, L = edgeLines(ring), TOL = 1e-7, t = 0, arcs = [], loops = [ring.map(function (p, i) { return { e: i, p: p }; })];
    var fail = function (why) { return { error: { reason: 'roof-not-solved', why: why } }; }, sp = function (e) { return still[e] ? 0 : 1; };
    var dist = function (p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }, dir = function (e) { return [L[e].ny, -L[e].nx]; };
    var arc = function (a, b, p, q) { if (dist(p, q) > TOL && a !== b) arcs.push({ a: a, b: b, p: p, q: q }); };
    // where the corner between edges a and b is at time T: on both lines (parallel neighbours: carried along their common normal)
    var corner = function (a, b, T, p) {
      var A = L[a], B = L[b], det = A.nx * B.ny - A.ny * B.nx, ca = A.c + sp(a) * T, cb = B.c + sp(b) * T;
      if (Math.abs(det) <= EPS) { if (sp(a) !== sp(b)) return null; var s = cb - (B.nx * p[0] + B.ny * p[1]); return [p[0] + B.nx * s, p[1] + B.ny * s]; }
      return [(ca * B.ny - cb * A.ny) / det, (A.nx * cb - B.nx * ca) / det];
    };
    // cut a loop until no part of it has zero width; the parts that still enclose something
    function clean(first) {
      var todo = [first], out = [];
      next: while (todo.length) {
        var W = todo.pop(), i, j, m;
        for (;;) {
          m = W.length;
          if (m < 2) continue next;
          if (m === 2) { arc(W[0].e, W[1].e, W[0].p, W[1].p); continue next; }
          var did = false;
          for (i = 0; i < m && !did; i++) {
            var A = W[(i + m - 1) % m], B = W[i], C = W[(i + 1) % m];
            if (dist(B.p, C.p) <= TOL || A.e === B.e) { W = W.filter(function (x) { return x !== B; }); did = true; if (dist(B.p, C.p) <= TOL) C.p = B.p; break; }
            var u = dir(A.e), v = dir(B.e);
            if (Math.abs(cross(u, v)) <= EPS && u[0] * v[0] + u[1] * v[1] < 0) {   // B runs straight back along A: the ridge between them
              var la = dist(A.p, B.p), lb = dist(B.p, C.p), eq = Math.abs(la - lb) <= TOL;
              arc(A.e, B.e, B.p, la <= lb ? A.p : C.p);
              if (eq) W = W.filter(function (x) { return x !== A && x !== B; }); else if (la < lb) { B.p = A.p; W = W.filter(function (x) { return x !== A; }); } else W = W.filter(function (x) { return x !== B; });
              did = true;
            }
          }
          if (did) continue;
          for (i = 0; i < m && !did; i++) for (j = 0; j < m && !did; j++) {   // corner i touches corner j, or the inside of edge j: two loops
            if (i === j) continue;
            var P = W[i].p, Q = W[j].p, R = W[(j + 1) % m].p;
            if (dist(P, Q) <= TOL) { var lo = Math.min(i, j), hi = Math.max(i, j); todo.push(W.slice(lo, hi)); todo.push(W.slice(hi).concat(W.slice(0, lo))); continue next; }
            if (i === (j + 1) % m || dist(P, R) <= TOL) continue;
            var d = dir(W[j].e), s = (P[0] - Q[0]) * d[0] + (P[1] - Q[1]) * d[1];
            if (s > TOL && s < dist(Q, R) - TOL && Math.abs((P[0] - Q[0]) * d[1] - (P[1] - Q[1]) * d[0]) <= TOL) {   // cut there, in one step: j … before i, and i … up to j's other part
              var r2 = W.slice(j + 1).concat(W.slice(0, j + 1)), k2 = (i - j - 1 + m) % m;   // r2 = the loop from after edge j round to j itself
              todo.push([{ e: W[j].e, p: P }].concat(r2.slice(0, k2))); todo.push(r2.slice(k2)); continue next;
            }
          }
          if (did) continue;
          if (!(Math.abs(area(W.map(function (x) { return x.p; }))) > AREA_TOL * AREA_TOL)) return null;
          out.push(W); break;
        }
      }
      return out;
    }
    for (var guard = 0; loops.length; guard++) {
      if (guard > 20 * n + 20) return fail('the slopes do not close after ' + guard + ' steps');
      // the next event: the soonest an edge shrinks to nothing or a corner reaches another edge
      var dt = Infinity, bad = false;
      loops.forEach(function (W) {
        var m = W.length, V = W.map(function (x, i) { var a = W[(i + m - 1) % m].e, p0 = corner(a, x.e, t, x.p), p1 = corner(a, x.e, t + 1, x.p); if (!p0 || !p1) { bad = true; return [0, 0]; } return [p1[0] - p0[0], p1[1] - p0[1]]; });
        W.forEach(function (x, j) {
          var k = (j + 1) % m, y = W[k], d = dir(x.e), len = (y.p[0] - x.p[0]) * d[0] + (y.p[1] - x.p[1]) * d[1], rate = (V[k][0] - V[j][0]) * d[0] + (V[k][1] - V[j][1]) * d[1];
          if (rate < -EPS) dt = Math.min(dt, Math.max(0, len / -rate));
          for (var i = 0; i < m; i++) {
            if (i === j || i === k) continue;
            var N = L[x.e], h = N.nx * W[i].p[0] + N.ny * W[i].p[1] - N.c - sp(x.e) * t, r = N.nx * V[i][0] + N.ny * V[i][1] - sp(x.e);
            if (!(r < -EPS) || h < -TOL) continue;
            var q = Math.max(0, h / -r); if (q >= dt) continue;
            var s = (W[i].p[0] + V[i][0] * q - x.p[0] - V[j][0] * q) * d[0] + (W[i].p[1] + V[i][1] * q - x.p[1] - V[j][1] * q) * d[1];
            if (s >= -TOL && s <= len + rate * q + TOL) dt = q;
          }
        });
      });
      if (bad) return fail('a sloping edge and a gable edge end up on one line');
      if (dt === Infinity) return fail('no sloping edge covers the rest of the outline');
      t += dt;
      var after = [];
      for (var w = 0; w < loops.length; w++) {
        var W0 = loops[w], m0 = W0.length, moved = W0.map(function (x, i) { var a = W0[(i + m0 - 1) % m0].e, p = corner(a, x.e, t, x.p); arc(a, x.e, x.p, p); return { e: x.e, p: p }; });
        var parts = clean(moved); if (!parts) return fail('a part of the outline closes to nothing without a ridge');
        after = after.concat(parts);
      }
      loops = after;
    }
    // one vertex pool, so a corner shared by faces has ONE set of coordinates (the worker sews exactly, the IFC set is closed)
    var pool = [], at = function (p) { for (var k = 0; k < pool.length; k++) if (dist(pool[k], p) <= 4 * TOL) return k; pool.push([p[0], p[1]]); return pool.length - 1; };
    var segs = [], nb = {}, put = function (a, b, i, j) { if (i !== j) segs.push({ a: a, b: b, i: i, j: j }); };
    ring.forEach(function (p) { at(p); });
    var onEdge = ring.map(function (p, i) { return [{ s: 0, k: at(p) }, { s: dist(p, ring[(i + 1) % n]), k: at(ring[(i + 1) % n]) }]; });
    arcs.forEach(function (x) { x.i = at(x.p); x.j = at(x.q); });
    pool.forEach(function (p, k) { ring.forEach(function (a, i) { if (k === onEdge[i][0].k || k === onEdge[i][1].k) return; var d = dir(i), s = (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]; if (s > TOL && s < onEdge[i][1].s - TOL && Math.abs(L[i].nx * p[0] + L[i].ny * p[1] - L[i].c) <= 4 * TOL) onEdge[i].push({ s: s, k: k }); }); });
    arcs.forEach(function (x) { put(x.a, x.b, x.i, x.j); });
    onEdge.forEach(function (l, i) { if (still[i]) return; l.sort(function (x, y) { return x.s - y.s; }); for (var k = 0; k + 1 < l.length; k++) put(i, null, l[k].k, l[k + 1].k); });
    // corners where one arc merely goes on in a straight line are left out, for every face alike
    segs.forEach(function (g) { (nb[g.i] = nb[g.i] || []).push(g); (nb[g.j] = nb[g.j] || []).push(g); });
    var keep = {}; ring.forEach(function (p) { keep[at(p)] = 1; });
    Object.keys(nb).forEach(function (k) {
      k = +k; if (keep[k] || nb[k].length !== 2) return;
      var g = nb[k][0], h = nb[k][1], x = g.i === k ? g.j : g.i, y = h.i === k ? h.j : h.i, a = pool[x], b = pool[y], c = pool[k];
      if (x === y || Math.abs(cross([b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]])) > 4 * TOL * dist(a, b)) return;
      segs.splice(segs.indexOf(h), 1); g.i = x; g.j = y; nb[y][nb[y].indexOf(h)] = g; nb[k] = [];
    });
    var regions = [], sum = 0, S0 = area(ring);
    for (var e = 0; e < n; e++) {
      if (still[e]) continue;
      var mine = segs.filter(function (g) { return g.a === e || g.b === e; }), go = {};
      mine.forEach(function (g) { (go[g.i] = go[g.i] || []).push(g.j); (go[g.j] = go[g.j] || []).push(g.i); });
      if (!mine.length || Object.keys(go).some(function (k) { return go[k].length !== 2; })) return fail('the slope of edge ' + (e + 1) + ' does not close');
      var s0 = at(ring[e]), cur = s0, prev = -1, poly = [];
      do { poly.push(pool[cur]); var nx = go[cur][0] !== prev ? go[cur][0] : go[cur][1]; prev = cur; cur = nx; } while (cur !== s0 && poly.length <= mine.length);
      if (poly.length !== mine.length) return fail('the slope of edge ' + (e + 1) + ' is in more than one part');
      var ar = area(poly); if (ar < 0) { poly.reverse(); ar = -ar; }
      sum += ar; regions.push({ edge: e, poly: poly });
    }
    if (Math.abs(sum - S0) > 1e-6 * S0 + 1e-7) return fail('the slopes cover ' + sum.toFixed(6) + ' of ' + S0.toFixed(6) + ' m²');
    return { regions: regions, pool: pool };
  }
  // a simple CCW polygon → triangles as index triples: a fan when convex, else ears
  function triangulate(poly) {
    var T = turns(poly), out = [], id = poly.map(function (_, i) { return i; }), i;
    if (T.every(function (x) { return x > 0; })) { for (i = 1; i + 1 < poly.length; i++) out.push([0, i, i + 1]); return out; }
    while (id.length > 3) {
      var m = id.length, best = -1, bq = 0;
      for (i = 0; i < m; i++) {
        var a = poly[id[(i + m - 1) % m]], b = poly[id[i]], c = poly[id[(i + 1) % m]], ab = [b[0] - a[0], b[1] - a[1]], bc = [c[0] - b[0], c[1] - b[1]], ca = [a[0] - c[0], a[1] - c[1]], cr = cross(ab, bc);
        var q = cr / (ab[0] * ab[0] + ab[1] * ab[1] + bc[0] * bc[0] + bc[1] * bc[1] + ca[0] * ca[0] + ca[1] * ca[1]); if (!(q > bq)) continue;   // the fattest ear first
        if (id.some(function (k) { var p = poly[k]; return p !== a && p !== b && p !== c && cross(ab, [p[0] - a[0], p[1] - a[1]]) >= -EPS && cross(bc, [p[0] - b[0], p[1] - b[1]]) >= -EPS && cross(ca, [p[0] - c[0], p[1] - c[1]]) >= -EPS; })) continue;
        best = i; bq = q;
      }
      if (best < 0) return null;
      out.push([id[(best + m - 1) % m], id[best], id[(best + 1) % m]]); id.splice(best, 1);
    }
    out.push(id); return out;
  }
  // roof(P) → {ring (the CCW footprint), outline (offset by overhang), area, D, volume, faces: [[[x,y,z]…]…] (outward), tris {positions, indices},
  //   ridgeZ (the top's highest z), eavesZ, predefined}
  function roof(P0) {
    var P = par(P0), ce = ccwEdges(P.footprint.points, P.gable), F = ce.ring, n = F.length, gab = {};
    ce.gable.forEach(function (i) { gab[i] = 1; });
    var th = (+P.pitchDeg) * Math.PI / 180, tn = Math.tan(th), D = (+P.thickness) / Math.cos(th), z = (P.base && +P.base.z) || 0, oh = P.overhang == null ? 0 : +P.overhang;
    if (+P.outline) { F = offsetRing(F, +P.outline); if (!F) return { error: COLLAPSE('an offset of', P.outline) }; }
    var L = edgeLines(F), O = oh ? offsetRing(F, oh) : F; if (!O) return { error: COLLAPSE('an overhang of', oh) };
    var sk = skeleton(O, gab); if (sk.error) return sk;
    var pool = sk.pool, regions = sk.regions, hs = new Map();   // a corner's height: the plane of a slope it belongs to (the slopes that meet there agree)
    regions.forEach(function (r) { r.poly.forEach(function (p) { if (!hs.has(p)) hs.set(p, z + tn * (L[r.edge].nx * p[0] + L[r.edge].ny * p[1] - L[r.edge].c)); }); });
    pool = pool.filter(function (p) { return hs.has(p); });
    var H = function (p) { return hs.get(p); };
    var top = function (p) { return [p[0], p[1], H(p)]; }, bot = function (p) { return [p[0], p[1], H(p) - D]; };
    var faces = [];
    regions.forEach(function (r) { faces.push(r.poly.map(top)); faces.push(r.poly.slice().reverse().map(bot)); });
    // the vertical faces, one per outline edge: the region corners on that edge, in order along it (bottom out, top back)
    var sides = [];
    for (var k = 0; k < n; k++) {
      var a = O[k], b = O[(k + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], ll = Math.hypot(ux, uy), on = [];
      pool.forEach(function (p) { var s = ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / ll, dist = Math.abs((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) / ll; if (dist < 4e-7 && s > -1e-9 && s < ll + 1e-9) on.push({ s: s, p: p }); });
      on.sort(function (x, y) { return x.s - y.s; });
      var seq = on.map(function (x) { return x.p; });
      sides.push(seq);
      faces.push(seq.map(bot).concat(seq.slice().reverse().map(top)));
    }
    // triangles (IFC writer + the witness): top/bottom regions; each side face → quads between consecutive corners
    var positions = [], indices = [];
    var addTri = function (p, q, r) { var b0 = positions.length / 3; positions.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2]); indices.push(b0, b0 + 1, b0 + 2); };
    regions.forEach(function (r) {
      var T = r.poly.map(top), B = r.poly.map(bot);
      (triangulate(r.poly) || []).forEach(function (k) { addTri(T[k[0]], T[k[1]], T[k[2]]); addTri(B[k[0]], B[k[2]], B[k[1]]); });
    });
    sides.forEach(function (seq) { for (var j = 0; j + 1 < seq.length; j++) { var b0 = bot(seq[j]), b1 = bot(seq[j + 1]), t1 = top(seq[j + 1]), t0 = top(seq[j]); addTri(b0, b1, t1); addTri(b0, t1, t0); } });
    var ridgeZ = -Infinity; pool.forEach(function (p) { var h = H(p); if (h > ridgeZ) ridgeZ = h; });
    var ar = area(O);
    return { ring: F, outline: O, gable: ce.gable, area: ar, D: D, volume: ar * D, faces: faces, tris: { positions: positions, indices: indices },
      ridgeZ: ridgeZ, eavesZ: z - tn * oh, predefined: predefinedType(n, ce.gable), regions: regions.length };
  }

  // ── PICK WALLS (spec §2: "click a closed chain of drawn walls and the boundary is that chain's inner or outer face line") ──
  // walls = [{id, P (the GEOM_WALL row, its derived join as P._jc when it has one), xf (its §WALL-XF placement or null)}], startId = the picked wall,
  // side = 'inner' | 'outer', WG = WallGeom.
  // §2b (prompts/SPEC_LEVELS_JOINS.md §2b — Witness: W-PICK-JOINED): the chain follows the walls' JOINED corners, not their rows' ends: from the picked
  // wall's end, the next wall is the one whose end has the same two corners (the mitre of an L — a one-gesture chain's stored join or a derived join of
  // walls drawn in separate gestures, wall_geom.js deriveJoins), entered at that end — so a wall may run either way along the chain. The face line is
  // each wall's corner on that side where the chain enters it; a corner that does not close is refused, never patched.
  function wallChainRing(walls, startId, side, WG) {
    var byId = {}; walls.forEach(function (w) { byId[String(w.id)] = w; });
    var no = function (why) { return { ok: false, reason: 'pick-walls-not-closed', why: why }; };
    var placed = function (w) {
      if (w._pl) return w._pl;
      var P = par(w.P); if (!P.axis || !P.axis.line) return null;
      var fp = WG.footprint(P), pl = function (p) { return WG.place(w.xf, p); };
      w._pl = { A: pl(P.axis.line[0]), B: pl(P.axis.line[1]), ring: fp.ring.map(pl) };
      return w._pl;
    };
    // the corners of a wall's end e (0 = its row start, 1 = its row end): the ring is [A right, B right, B left, A left] in the row frame
    var ends = function (w, e) { var r = placed(w).ring; return e === 0 ? [r[0], r[3]] : [r[1], r[2]]; };
    var near = function (p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) <= 1e-6; };
    var same = function (a, b) { return (near(a[0], b[0]) && near(a[1], b[1])) || (near(a[0], b[1]) && near(a[1], b[0])); };
    var w0 = byId[String(startId)]; if (!w0) return no('#' + startId + ' is not a drawn wall');
    if (!placed(w0)) return no('#' + startId + ' is an arc wall (a slab boundary follows straight walls only)');
    var order = [{ w: w0, f: true }], cur = order[0], guard = 0, how = { stored: 0, derived: 0, reversed: 0 };
    while (guard++ < walls.length + 1) {
      var ex = ends(cur.w, cur.f ? 1 : 0), nx = null;
      for (var i = 0; i < walls.length && !nx; i++) {
        var w = walls[i]; if (w === cur.w || !placed(w)) continue;
        for (var e = 0; e < 2; e++) if (same(ex, ends(w, e))) { nx = { w: w, f: e === 0 }; break; }
      }
      if (!nx) return no('no drawn wall is joined where #' + cur.w.id + ' ends — the chain is open (walls that merely butt are not joined: draw against the wall, or J)');
      if (nx.w === w0) { if (!nx.f) return no('the chain returns to #' + startId + ' at its own end'); break; }
      if (order.some(function (x) { return x.w === nx.w; })) return no('the chain from #' + startId + ' loops without returning to it');
      order.push(nx); cur = nx;
    }
    if (order.length < 3) return no('a closed chain needs 3 walls (' + order.length + ')');
    order.forEach(function (x) { if (!x.f) how.reversed++; if (par(x.w.P)._jc) how.derived++; else how.stored++; });
    // the corner where the chain enters / leaves a wall, on its left (l) or right (r) as the chain runs
    var at = function (x, enter, left) { var r = placed(x.w).ring; if (x.w.xf && x.w.xf.m === -1) left = !left; /* §3b.1: a mirrored wall's row-left lies on its world right */ if (x.f) return enter ? (left ? r[3] : r[0]) : (left ? r[2] : r[1]); return enter ? (left ? r[1] : r[2]) : (left ? r[0] : r[3]); };
    var axis = order.map(function (x) { return x.f ? placed(x.w).A : placed(x.w).B; }), left = area(axis) > 0;   // CCW chain: the faces on its left are inside
    var useLeft = (side === 'inner') === left;
    var ring = order.map(function (x) { return at(x, true, useLeft); });
    for (var k = 0; k < order.length; k++) {   // the corner closes: where the chain leaves this wall on that side = where it enters the next
      var a = at(order[k], false, useLeft), b = at(order[(k + 1) % order.length], true, useLeft);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-6) return no('the corner between #' + order[k].w.id + ' and #' + order[(k + 1) % order.length].w.id + ' does not close on that side');
    }
    return { ok: true, ring: ccw(ring), ids: order.map(function (x) { return x.w.id; }), side: side, how: how };
  }

  return { TAG: TAG, KINDS: KINDS, PITCH_MAX: PITCH_MAX, area: area, ccw: ccw, checkRing: checkRing, checkSlab: checkSlab, slabZ: slabZ, slab: slab,
    offsetRing: offsetRing, outlineRing: outlineRing, ringHolds: ringHolds, skeleton: skeleton, triangulate: triangulate, turns: turns, predefinedType: predefinedType, checkRoof: checkRoof, roof: roof, wallChainRing: wallChainRing, segsCross: segsCross };
});
