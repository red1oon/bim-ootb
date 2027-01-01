// SPDX-License-Identifier: MIT
// room_click.js — §ROOM-CLICK a room from one click inside its walls (prompts/SPEC_REVIT_LENS.md §15 — Witness: W-ROOM-CLICK). Read the log after every run.
// Loaded at the first press of the Room button. The room walker (viewer/lib/room_walker.js) finds the rooms of a whole building on cells of 0.2 m; what it has not is the outline round ONE point, and that is here:
// the same elements bound a room (its list, RoomWalker.BOUNDS), each by its own plan shape, and the outline runs along their faces. The row is the existing one of a drawn room: GEOM_SLAB kind room.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RoomClick = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§ROOM-CLICK', TOUCH = 0.01, GAP_MAX = 3, REACH = 40;   // metres. TOUCH: two walls nearer than twice this touch. GAP_MAX: a wider way out is no gap but an open side. REACH: how far round the click a gap is looked for
  var TIE = 1e-7;   // each shape is widened by its own hair more, so that no two widened faces lie on one line

  function area(r) { var s = 0; for (var i = 0; i < r.length; i++) { var p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; }
  function inside(r, x, y) { var c = false; for (var i = 0, j = r.length - 1; i < r.length; j = i++) { var a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  /** The ring without repeated corners and without corners on a straight line. */
  function tidy(r) {
    for (var again = true; again && r.length > 3;) { again = false; for (var i = 0; i < r.length && r.length > 3; i++) {
      var a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(v[0], v[1]), k = Math.hypot(u[0], u[1]);
      if (l < 1e-5 || k < 1e-5 || Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-5 * Math.max(l, k)) { r.splice(i, 1); again = true; i--; } } }
    return r;
  }
  /** One shape widened by d: its edges as { a, b, n (outward), c (n·p of the true face), id }, walked with the free side on the left. */
  function widen(shape, d) {
    var r = tidy(shape.ring.slice()); if (area(r) < 0) r.reverse();
    var n = r.length, L = r.map(function (p, i) { var q = r[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l; return { nx: nx, ny: ny, c: nx * p[0] + ny * p[1] }; });
    var O = r.map(function (p, i) { var x = meet(L[(i + n - 1) % n], L[i], d, d); return x && Math.hypot(x[0] - p[0], x[1] - p[1]) < 6 * d ? x : [p[0] + d * L[i].nx, p[1] + d * L[i].ny]; });
    var xs = O.map(function (p) { return p[0]; }), ys = O.map(function (p) { return p[1]; });
    return { id: shape.id, ring: O, lines: L, box: [Math.min.apply(null, xs), Math.max.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, ys)] };
  }
  function meet(A, B, da, db) { var det = A.nx * B.ny - A.ny * B.nx; if (Math.abs(det) < 1e-9) return null; var a = A.c + da, b = B.c + db; return [(a * B.ny - b * A.ny) / det, (A.nx * b - B.nx * a) / det]; }
  function cut(p, q, a, b) {   // where p→q crosses a→b: the part of p→q, or null
    var ux = q[0] - p[0], uy = q[1] - p[1], vx = b[0] - a[0], vy = b[1] - a[1], det = ux * vy - uy * vx; if (Math.abs(det) < 1e-14) return null;
    var t = ((a[0] - p[0]) * vy - (a[1] - p[1]) * vx) / det, s = ((a[0] - p[0]) * uy - (a[1] - p[1]) * ux) / det; return s >= 0 && s <= 1 && t > 0 && t <= 1 ? t : null;
  }
  /** Walk the free side of shape k from its edge e at the point p until the walk is back: the lines passed, in order, or null. */
  function walk(W, k, e, p) {
    var out = [], k0 = k, e0 = e, p0 = p, guard = 0;
    while (guard++ < 20000) {
      var w = W[k], n = w.ring.length, q = w.ring[e], best = null, bx0 = Math.min(p[0], q[0]), bx1 = Math.max(p[0], q[0]), by0 = Math.min(p[1], q[1]), by1 = Math.max(p[1], q[1]);
      for (var j = 0; j < W.length; j++) { var o = W[j]; if (j === k || o.box[0] > bx1 || o.box[1] < bx0 || o.box[2] > by1 || o.box[3] < by0) continue;
        for (var i = 0; i < o.ring.length; i++) { var t = cut(p, q, o.ring[i], o.ring[(i + 1) % o.ring.length]); if (t == null || t * Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-10 || (best && best.t <= t)) continue; best = { t: t, k: j, e: i }; } }
      var len2 = (q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]), at0 = k === k0 && e === e0 && out.length ? ((p0[0] - p[0]) * (q[0] - p[0]) + (p0[1] - p[1]) * (q[1] - p[1])) / len2 : -1;
      if (at0 >= 0 && at0 <= (best ? best.t : 1)) { out[0].p = p; return out; }   // back on the first face, before the place the walk began
      out.push({ k: k, e: e, p: p });
      if (best) { p = [p[0] + best.t * (q[0] - p[0]), p[1] + best.t * (q[1] - p[1])]; k = best.k; e = best.e; } else { p = q; e = (e + n - 1) % n; }
    }
    return null;
  }
  /** The outline of the free place round (x, y) among the shapes: { ring, ids } · { within: id } when a wall stands there · null when the place is open. */
  function outline(shapes, x, y) {
    var W = [], hits = [], i, k;
    for (k = 0; k < shapes.length; k++) { var w = widen(shapes[k], TOUCH + TIE * (k + 1)); w.d = TOUCH + TIE * (k + 1); if (w.ring.length < 3) continue; if (inside(w.ring, x, y)) return { within: shapes[k].id }; W.push(w); }
    W.forEach(function (o, j) { if (o.box[1] < x || o.box[2] > y || o.box[3] < y) return;
      for (i = 0; i < o.ring.length; i++) { var a = o.ring[i], b = o.ring[(i + 1) % o.ring.length]; if ((a[1] > y) !== (b[1] > y)) { var at = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); if (at > x) hits.push({ x: at, k: j, e: i, into: b[1] < a[1] ? 1 : -1 }); } } });
    hits.sort(function (p, q) { return p.x - q.x; });
    // along the ray to the right: each time it leaves the free side, the walk round that face; the first that goes round the click is the outline (the others are islands: a column in the middle)
    for (var deep = 0, h = 0; h < hits.length; h++) { var was = deep; deep += hits[h].into === enters(W[hits[h].k], hits[h].e) ? 1 : -1; if (was || deep !== 1) continue;
      var S = walk(W, hits[h].k, hits[h].e, [hits[h].x, y]); if (!S) return null;
      var wide = S.map(function (s) { return s.p; }); if (area(wide) <= 0 || !inside(wide, x, y)) continue;
      return { ring: back(W, S), ids: S.map(function (s) { return W[s.k].id; }).filter(function (v, n2, l) { return l.indexOf(v) === n2; }) }; }
    return null;
  }
  function enters(w, e) { var a = w.ring[e], b = w.ring[(e + 1) % w.ring.length]; return (b[1] < a[1]) === (w.lines[e].nx < 0) ? 1 : -1; }
  /** From the walk on the widened faces back to the true ones. */
  function back(W, S) {
    var P = S.filter(function (s, i) { var q = S[(i + S.length - 1) % S.length]; return q.k !== s.k || q.e !== s.e; }), n = P.length;
    return tidy(P.map(function (s, i) { var r = P[(i + n - 1) % n], A = W[r.k].lines[r.e], B = W[s.k].lines[s.e], x = meet(A, B, 0, 0), d = W[s.k].d; if (x && Math.hypot(x[0] - s.p[0], x[1] - s.p[1]) < 1) return x; return [s.p[0] - d * B.nx, s.p[1] - d * B.ny]; }));
  }
  function near(p, a, b) { var ux = b[0] - a[0], uy = b[1] - a[1], l = ux * ux + uy * uy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0; return [a[0] + t * ux, a[1] + t * uy]; }
  /** Where an open place leaks: from every corner of a shape to the nearest face of another, the shortest ways first, until they close it. [{ at, width, ids }], widest first; [] when nothing closes it. */
  function gaps(shapes, x, y) {
    var S = shapes.filter(function (s) { return s.ring.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < REACH; }); }), G = [];
    S.forEach(function (a) { S.forEach(function (b) { if (a === b) return; a.ring.forEach(function (p) {
      var best = null; b.ring.forEach(function (q, i) { var n = near(p, q, b.ring[(i + 1) % b.ring.length]), d = Math.hypot(n[0] - p[0], n[1] - p[1]); if (!best || d < best.d) best = { d: d, n: n }; });
      if (best.d > 2 * TOUCH && best.d <= GAP_MAX && !inside(b.ring, p[0], p[1])) G.push({ p: p, q: best.n, width: best.d, ids: [a.id, b.id] }); }); }); });
    G.sort(function (a, b) { return a.width - b.width; });
    var strips = G.map(function (g, i) { var u = [(g.q[0] - g.p[0]) / g.width, (g.q[1] - g.p[1]) / g.width], t = 1e-3, v = [-u[1] * t, u[0] * t]; return { id: 'gap' + i, ring: [[g.p[0] - v[0], g.p[1] - v[1]], [g.q[0] - v[0], g.q[1] - v[1]], [g.q[0] + v[0], g.q[1] + v[1]], [g.p[0] + v[0], g.p[1] + v[1]]] }; });
    var shut = function (n) { var o = outline(S.concat(strips.slice(0, n)), x, y); return o && o.ring ? o : null; }, lo = 0, hi = strips.length, got = shut(hi); if (!got) return [];
    while (hi - lo > 1) { var mid = (lo + hi) >> 1, m = shut(mid); if (m) { hi = mid; got = m; } else lo = mid; }
    return got.ids.filter(function (d) { return /^gap/.test(d); }).map(function (d) { var g = G[+d.slice(3)]; return { at: [(g.p[0] + g.q[0]) / 2, (g.p[1] + g.q[1]) / 2], width: g.width, ids: g.ids }; }).sort(function (a, b) { return b.width - a.width; });
  }
  /** What a click at (x, y) means: { ok, ring, area, ids, doors } or { ok: false, reason, why, gap }. shapes = [{ id, ring, door }]; the doors and windows count only where the walls alone leave the place open. */
  function spaceAt(shapes, x, y, wantGap) {
    var walls = shapes.filter(function (s) { return !s.door; }), o = outline(walls, x, y), doors = false; if (!o && walls.length < shapes.length) { o = outline(shapes, x, y); doors = true; }
    if (o && o.within != null) return { ok: false, reason: 'in-a-wall', why: 'A wall stands there: click in the free space between the walls.' };
    if (o) return { ok: true, ring: o.ring, area: area(o.ring), ids: o.ids, doors: doors };
    var g = wantGap ? gaps(shapes, x, y)[0] : null;
    return { ok: false, reason: 'not-closed', gap: g, why: g ? 'The walls do not close round this place: there is a gap of ' + (Math.round(g.width * 1000) / 1000).toFixed(2) + ' m, marked in red.' : 'The walls do not close round this place.' };
  }
  function hull(pts) {
    var P = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), half = function (Q) { var H = []; Q.forEach(function (p) { while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0]) <= 1e-9) H.pop(); H.push(p); }); H.pop(); return H; };
    return half(P).concat(half(P.slice().reverse()));
  }
  /** The plan shape of an element from its mesh (flat xyz in metres, triangles): the outline of its top where that is bent or has a corner turning in, else the plain outline round it. RO = RoomOutline. */
  function shapeOf(pos, idx, RO) {
    var pts = [], flip = new Float64Array(pos.length), i; for (i = 0; i < pos.length; i += 3) { pts.push([pos[i], pos[i + 1]]); flip[i] = pos[i]; flip[i + 1] = pos[i + 1]; flip[i + 2] = -pos[i + 2]; }
    var H = hull(pts); if (H.length < 3 || !(Math.abs(area(H)) > 1e-4)) return null; var o = RO && RO.fromTriangles(flip, idx); if (!o) return H;
    var e = RO.extent(o), xs = H.map(function (p) { return p[0]; }), ys = H.map(function (p) { return p[1]; }), b = [Math.min.apply(null, xs), Math.max.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, ys)];
    return RO.matchesBox(o, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, b[1] - b[0], b[3] - b[2]) && e && RO.area({ loops: [o.loops[0]] }) < 0.98 * Math.abs(area(H)) ? o.loops[0].map(function (p) { return p.slice(); }) : H;
  }
  return { TOUCH: TOUCH, GAP_MAX: GAP_MAX, area: area, inside: inside, outline: outline, gaps: gaps, spaceAt: spaceAt, shapeOf: shapeOf };
});
