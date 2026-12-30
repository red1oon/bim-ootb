// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// host_hole.js — the opening a door or window stands in, read from the hole in its wall's own mesh (prompts/SPEC_PALETTE_LIBRARY.md §2a — Witness: W-HOST-HOLE).
// For a model that says WHICH wall holds a door but gives no opening box: the wall's mesh was exported with the hole in it, so the hole is measured, in the wall's
// own direction. Pure: positions + indices in one shared frame in, numbers out. It refuses by name (no hole, not a rectangle, larger than the part); it never estimates.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.HostHole = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var AGREE = 2e-3, OVER = 0.05;   // rays of one hole agree to 2 mm; a hole more than 5 cm larger than the part on a side is shared with something else

  // the direction ACROSS a wall (radians, in [0, PI)): the plan direction its upright faces look in, by area, the largest group within half a degree
  function acrossOf(p, ix) {
    var g = [], i, k;
    for (i = 0; i < ix.length; i += 3) {
      var a = 3 * ix[i], b = 3 * ix[i + 1], c = 3 * ix[i + 2], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, h = Math.hypot(nx, ny); if (h < 1e-9 || Math.abs(nz) > 1e-3 * h) continue;
      var t = Math.atan2(ny, nx); if (t < 0) t += Math.PI; if (t >= Math.PI) t -= Math.PI; g.push([t, h]);
    }
    if (!g.length) return null;
    var best = null, tot = {}, B = Math.PI / 360;
    g.forEach(function (e) { k = Math.round(e[0] / B) % 360; tot[k] = (tot[k] || 0) + e[1]; if (best == null || tot[k] > tot[best]) best = k; });
    var c0 = best * B, s = 0, w = 0; g.forEach(function (e) { var d = e[0] - c0; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; if (Math.abs(d) <= B) { s += d * e[1]; w += e[1]; } });
    return c0 + s / w;
  }
  // positions turned by -yaw about (ox, oy): x runs across the wall, y along it
  function turned(p, yaw, ox, oy) { var c = Math.cos(yaw), s = Math.sin(yaw), o = new Float64Array(p.length), i; for (i = 0; i < p.length; i += 3) { var x = p[i] - ox, y = p[i + 1] - oy; o[i] = c * x + s * y; o[i + 1] = c * y - s * x; o[i + 2] = p[i + 2]; } return o; }
  function boxOf(p) { var b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity], i, k; for (i = 0; i < p.length; i += 3) for (k = 0; k < 3; k++) { if (p[i + k] < b[2 * k]) b[2 * k] = p[i + k]; if (p[i + k] > b[2 * k + 1]) b[2 * k + 1] = p[i + k]; } return b; }
  // where the plane x = at meets the mesh: line pieces [y, z, y, z]
  function meshSlice(p, ix, at) {
    var out = [], i, e; for (i = 0; i < ix.length; i += 3) { var q = []; for (e = 0; e < 3; e++) { var a = 3 * ix[i + e], b = 3 * ix[i + (e + 1) % 3], da = p[a] - at, db = p[b] - at; if ((da < 0) === (db < 0)) continue; var s = da / (da - db); q.push(p[a + 1] + s * (p[b + 1] - p[a + 1]), p[a + 2] + s * (p[b + 2] - p[a + 2])); } if (q.length === 4) out.push(q); }
    return out;
  }
  // from (y, z) straight out both ways along axis k (0 = y, 1 = z): the nearest crossing below and above, or an infinity
  function rayOut(S, y, z, k) {
    var c = k ? y : z, o = k ? z : y, lo = -Infinity, hi = Infinity; S.forEach(function (q) { var a = k ? q[0] : q[1], b = k ? q[2] : q[3]; if ((a < c) === (b < c)) return; var u = (c - a) / (b - a), v = k ? q[1] + u * (q[3] - q[1]) : q[0] + u * (q[2] - q[0]); if (v < o) { if (v > lo) lo = v; } else if (v < hi) hi = v; }); return [lo, hi];
  }
  // is (y, z) in the wall's solid here? an odd number of crossings on the way out
  function solidAt(S, y, z) { var n = 0; S.forEach(function (q) { if ((q[1] < z) === (q[3] < z)) return; if (q[0] + (z - q[1]) / (q[3] - q[1]) * (q[2] - q[0]) > y) n++; }); return n % 2 === 1; }
  // read(wall, part): each {p: positions, i: indices} in one frame → { ok, yaw, origin, hostBox, fillingBox, openingBox {c1, c2}, w, h } in the wall's own frame
  // (x across, y along, turned by -yaw about origin), or { ok: false, reason, why }
  function read(wall, part) {
    function no(reason, why) { return { ok: false, reason: reason, why: why }; }
    var yaw = acrossOf(wall.p, wall.i); if (yaw == null) return no('wall-no-upright-face', 'its wall has no upright face');
    var f0 = boxOf(part.p), ox = (f0[0] + f0[1]) / 2, oy = (f0[2] + f0[3]) / 2, W = turned(wall.p, yaw, ox, oy), F = turned(part.p, yaw, ox, oy), hb = boxOf(W), fb = boxOf(F);
    var t = hb[1] - hb[0], fy = fb[3] - fb[2], fz = fb[5] - fb[4], ym = (fb[2] + fb[3]) / 2, zm = (fb[4] + fb[5]) / 2, filled = 0, L = [], R = [], B = [], U = [];
    if (t >= hb[3] - hb[2] || fb[0] > hb[1] || fb[1] < hb[0]) return no('wall-not-straight', 'its wall is not one straight wall around it');
    [0.27, 0.51, 0.74].forEach(function (a) {
      var S = meshSlice(W, wall.i, hb[0] + a * t); if (solidAt(S, ym, zm + 0.013 * fz)) filled++;
      [-0.21, 0.013, 0.23].forEach(function (d) { var h = rayOut(S, ym, zm + d * fz, 0), v = rayOut(S, ym + d * fy, zm, 1); L.push(h[0]); R.push(h[1]); B.push(Math.max(v[0], hb[4])); U.push(v[1]); });
    });
    if (filled) return no('no-hole', 'its wall is solid where it stands');
    var bad = null, one = function (list) { var lo = Math.min.apply(null, list), hi = Math.max.apply(null, list); if (!isFinite(lo) || !isFinite(hi)) bad = bad || 'no-hole'; else if (hi - lo > AGREE) bad = bad === 'no-hole' ? bad : 'hole-not-a-rectangle'; return (lo + hi) / 2; };
    var l = one(L), r = one(R), b = one(B), u = one(U);
    if (bad) return no(bad, bad === 'no-hole' ? 'its wall has no hole around it' : 'the hole around it is not one rectangle through the wall');
    if (l < fb[2] - OVER || r > fb[3] + OVER || b < fb[4] - OVER || u > fb[5] + OVER) return no('hole-larger-than-part', 'the hole around it is ' + (r - l).toFixed(3) + ' x ' + (u - b).toFixed(3) + ' m, larger than the part (' + fy.toFixed(3) + ' x ' + fz.toFixed(3) + ' m)');
    if (r - l < 0.5 * fy || u - b < 0.5 * fz) return no('hole-smaller-than-part', 'the hole found is ' + (r - l).toFixed(3) + ' x ' + (u - b).toFixed(3) + ' m, less than half the part');
    return { ok: true, yaw: yaw, origin: [ox, oy], hostBox: hb, fillingBox: fb, openingBox: { c1: [hb[0], l, b], c2: [hb[1], r, u] }, w: r - l, h: u - b };
  }
  return { read: read, acrossOf: acrossOf, turned: turned, boxOf: boxOf };
});
