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
// THE ROOF  (pitched: a convex footprint + one pitch; each edge "slope" or "gable")
//   Top surface z(p) = base.z + tan(pitch) · min over SLOPE edges e of d_e(p), d_e = the signed distance inward from e's line, over the footprint
//   offset outward by `overhang` (eaves at base.z − tan(pitch)·overhang). A gable edge adds no constraint (a vertical end face). For a convex
//   footprint this is exactly the hip roof (all edges slope), the gable roof (two opposite edges gable) or the shed roof (one slope edge).
//   The body is the region between that surface and the same surface lowered by D = thickness / cos(pitch): a constant vertical thickness D
//   over the offset footprint, so its volume is area(offset footprint) · D. Built as planar faces (one top + one bottom per slope edge's region,
//   one vertical face per offset-footprint edge) — the faces the worker sews into the solid and the IFC writer triangulates (one writer).
// Refusals (spec §2, nothing committed): boundary-open (the tool: the ring was not closed), boundary-self-intersecting, zero-area,
// no-thickness, no-offset (a ceiling / flat roof with no typed height), roof-footprint-not-convex, roof-pitch-out-of-range (pitch ∉ (0°, 75°]),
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

  // ── SLAB ──
  function checkSlab(P0) {
    var P = par(P0);
    if (!KINDS[P.kind]) return { reason: 'no-kind', why: 'kind ' + P.kind + ' is not floor / ceiling / flatroof / room' };
    if (!(+P.thickness > 0)) return { reason: 'no-thickness', why: P.kind === 'room' ? 'no typed room height and no picked walls to read it from' : 'no type and no typed thickness' };
    if (P.kind !== 'floor' && P.kind !== 'room' && !(isFinite(+P.offset) && P.offset !== null && P.offset !== '')) return { reason: 'no-offset', why: 'a ' + (P.kind === 'ceiling' ? 'ceiling' : 'flat roof') + ' needs its typed height above the level' };
    return checkRing(((P.boundary || {}).points) || []);
  }
  function slabZ(P0) {
    var P = par(P0), z = (P.base && +P.base.z) || 0, t = +P.thickness;
    if (P.kind === 'floor') return { z0: z - t, z1: z };
    if (P.kind === 'room') return { z0: z, z1: z + t };   // §ROOM: the room stands on the level, its height up
    var b = z + (+P.offset || 0); return { z0: b, z1: b + t };
  }
  // slab(P) → {ring (CCW), z0, z1, area, volume}: the worker extrudes ring from z0 by z1 − z0; the IFC writer writes the same ring at z0
  function slab(P0) {
    var P = par(P0), ring = ccw(P.boundary.points), z = slabZ(P), a = area(ring);
    return { ring: ring, z0: z.z0, z1: z.z1, area: a, volume: a * (z.z1 - z.z0) };
  }

  // ── ROOF ──
  function isConvex(ring) {   // ring CCW; strictly convex (every corner turns left)
    for (var i = 0; i < ring.length; i++) {
      var p = ring[(i + ring.length - 1) % ring.length], q = ring[i], r = ring[(i + 1) % ring.length];
      var u = [q[0] - p[0], q[1] - p[1]], v = [r[0] - q[0], r[1] - q[1]];
      if (!(cross(u, v) > EPS * Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))) return { ok: false, at: i, collinear: Math.abs(cross(u, v)) <= EPS * Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) };
    }
    return { ok: true };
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
    var cv = isConvex(ccw(pts));
    if (!cv.ok) return { reason: 'roof-footprint-not-convex', why: 'corner ' + (cv.at + 1) + (cv.collinear ? ' is on a straight line' : ' turns inward') + ' — the pitched roof needs a convex outline (split an L / U outline into convex parts)' };
    var pd = +P.pitchDeg;
    if (!(pd > 0 && pd <= PITCH_MAX)) return { reason: 'roof-pitch-out-of-range', why: 'pitch ' + (isFinite(pd) ? pd + '°' : 'not typed') + ' is not in (0°, ' + PITCH_MAX + '°]' };
    var oh = P.overhang == null ? 0 : +P.overhang;
    if (!(oh >= 0)) return { reason: 'roof-overhang-out-of-range', why: 'overhang ' + P.overhang + ' m is negative' };
    var g = P.gable || [], n = pts.length;
    for (var i = 0; i < g.length; i++) if (!(g[i] >= 0 && g[i] < n && Math.floor(g[i]) === +g[i])) return { reason: 'roof-gable-edge', why: 'gable edge ' + g[i] + ' is not an edge of the ' + n + '-edge outline' };
    if (new Set(g.map(Number)).size >= n) return { reason: 'roof-all-gable', why: 'no edge slopes: that is a flat roof (Slab ▸ Flat roof)' };
    return null;
  }
  // the edge index of a CCW-normalised ring keeps the user's edge numbering: if the user's ring was CW, edge i (pts[i]→pts[i+1]) is edge n−2−i
  // of the reversed ring (pts[i+1]→pts[i] runs from reversed index n−2−i)
  function ccwEdges(pts, gable) {
    var n = pts.length, rev = area(pts) < 0;
    return { ring: ccw(pts), gable: (gable || []).map(function (i) { return rev ? ((n - 2 - i) % n + n) % n : +i; }) };
  }
  function clip(poly, a, b, c) {   // keep a·x + b·y ≤ c (Sutherland–Hodgman, one half-plane)
    var out = [], n = poly.length;
    for (var i = 0; i < n; i++) {
      var p = poly[i], q = poly[(i + 1) % n], fp = a * p[0] + b * p[1] - c, fq = a * q[0] + b * q[1] - c;
      if (fp <= 0) out.push(p);
      if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { var s = fp / (fp - fq); out.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]); }
    }
    return out;
  }
  // roof(P) → {ring (the CCW footprint), outline (offset by overhang), area, D, volume, faces: [[[x,y,z]…]…] (outward), tris {positions, indices},
  //   ridgeZ (the top's highest z), eavesZ, predefined}
  function roof(P0) {
    var P = par(P0), ce = ccwEdges(P.footprint.points, P.gable), F = ce.ring, n = F.length, gab = {};
    ce.gable.forEach(function (i) { gab[i] = 1; });
    var th = (+P.pitchDeg) * Math.PI / 180, tn = Math.tan(th), D = (+P.thickness) / Math.cos(th), z = (P.base && +P.base.z) || 0, oh = P.overhang == null ? 0 : +P.overhang;
    var L = F.map(function (p, i) {   // edge lines: inward (left) normal nx, ny; d(p) = n·p − c
      var q = F[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
      return { nx: nx, ny: ny, c: nx * p[0] + ny * p[1] };
    });
    // the outline: each edge line moved outward by the overhang; corner k = edge k−1 ∩ edge k
    var O = F.map(function (p, k) {
      var A = L[(k + n - 1) % n], B = L[k], ca = A.c - oh, cb = B.c - oh, det = A.nx * B.ny - A.ny * B.nx;
      return [(ca * B.ny - cb * A.ny) / det, (A.nx * cb - B.nx * ca) / det];
    });
    var slope = []; for (var i = 0; i < n; i++) if (!gab[i]) slope.push(i);
    var dOf = function (e, p) { return L[e].nx * p[0] + L[e].ny * p[1] - L[e].c; };
    var H = function (p) { var m = Infinity; slope.forEach(function (e) { var d = dOf(e, p); if (d < m) m = d; }); return z + tn * m; };
    // one vertex pool, so a corner shared by two faces has ONE set of coordinates (the worker sews exactly, the IFC set is closed)
    var pool = [], key = function (p) { for (var k = 0; k < pool.length; k++) if (Math.abs(pool[k][0] - p[0]) < 1e-9 && Math.abs(pool[k][1] - p[1]) < 1e-9) return pool[k]; pool.push([p[0], p[1]]); return pool[pool.length - 1]; };
    O.forEach(key);
    var regions = slope.map(function (e) {
      var poly = O.slice();
      slope.forEach(function (f) { if (f !== e) poly = clip(poly, L[e].nx - L[f].nx, L[e].ny - L[f].ny, L[e].c - L[f].c); });
      poly = poly.map(key);
      var dd = []; poly.forEach(function (p) { if (!dd.length || dd[dd.length - 1] !== p) dd.push(p); }); if (dd.length > 1 && dd[0] === dd[dd.length - 1]) dd.pop();
      return { edge: e, poly: dd };
    }).filter(function (r) { return r.poly.length >= 3 && Math.abs(area(r.poly)) > AREA_TOL * 1e-3; });
    var top = function (p) { return [p[0], p[1], H(p)]; }, bot = function (p) { return [p[0], p[1], H(p) - D]; };
    var faces = [];
    regions.forEach(function (r) { faces.push(r.poly.map(top)); faces.push(r.poly.slice().reverse().map(bot)); });
    // the vertical faces, one per outline edge: the region corners on that edge, in order along it (bottom out, top back)
    var sides = [];
    for (var k = 0; k < n; k++) {
      var a = O[k], b = O[(k + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], ll = Math.hypot(ux, uy), on = [];
      pool.forEach(function (p) { var s = ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / ll, dist = Math.abs((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) / ll; if (dist < 1e-9 && s > -1e-9 && s < ll + 1e-9) on.push({ s: s, p: p }); });
      on.sort(function (x, y) { return x.s - y.s; });
      var seq = on.map(function (x) { return x.p; });
      sides.push(seq);
      faces.push(seq.map(bot).concat(seq.slice().reverse().map(top)));
    }
    // triangles (IFC writer + the witness): top/bottom regions are convex → fans; each side face → quads between consecutive corners
    var positions = [], indices = [];
    var addTri = function (p, q, r) { var b0 = positions.length / 3; positions.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2]); indices.push(b0, b0 + 1, b0 + 2); };
    regions.forEach(function (r) {
      var T = r.poly.map(top), B = r.poly.map(bot);
      for (var j = 1; j + 1 < T.length; j++) { addTri(T[0], T[j], T[j + 1]); addTri(B[0], B[j + 1], B[j]); }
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
    isConvex: isConvex, predefinedType: predefinedType, checkRoof: checkRoof, roof: roof, wallChainRing: wallChainRing, segsCross: segsCross };
});
