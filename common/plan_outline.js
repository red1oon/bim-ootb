// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-2D-ROSETTA RS9 to RS12. plan_outline.js: the ONE owner of "which lines does a reader see looking down on a plan, and which lie hidden under a floor".
// SCOPE: bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, "M2D-ROSETTA, PART 2", rules G1 to G8 (taken from an author's own sheets). Read the log (§PLAN_OUTLINE) after every run; the exit code is not evidence.
// ISSUE: a plan showed what lies below its cut as shaded surfaces; an author's sheet shows it as thin lines, dashed where a floor covers them, with the height of each floor.
// WHAT (metres, the DB's frame; pure: no THREE, no DOM, no DB):
//   start(opts) -> { step(ms) -> done, result() }     the work in slices, so a large storey does not hold the page
//     opts.elements  [{ guid, cls, storey, cx, cy, cz, geom() -> { verts, faces } | null }]  (verts relative to the centre)
//     opts.cutZ, opts.lowZ (null = all the way down), opts.storey, opts.onGrade (rule G3), opts.deep (the topmost plan: what lies under its floor is dashed however deep; any other plan dashes only what hangs within 2 m under the floor, as deep as the author looks under an ordinary one, G16)
//   result: { seen, hidden: Float32Array of x0 y0 x1 y1 ..., levels: [{ guid, cls, x, y, z }], stats }
//   How: a height field of the highest surface under the cut, then each edge (a fold, a border, or a silhouette seen from above) is sampled against it: open to the eye = seen; under a slab or a beam = hidden,
//   or seen on a storey on the ground; under anything else = not drawn. A line that lies on one already drawn is not drawn again (seen wins).
// Dual-mode. Browser: window.PlanOutline; node: module.exports.
(function (ROOT) {
  'use strict';
  var FOLD = 0.94, HANG = 2.0, MAX_CELLS = 6e6, CELL = 0.025, STEP = 0.1, EPS = 0.01;   // a fold of about 20 degrees or more is an edge
  var CLASSES = ['IfcWall', 'IfcWallStandardCase', 'IfcColumn', 'IfcColumnStandardCase', 'IfcBeam', 'IfcBeamStandardCase', 'IfcMember', 'IfcMemberStandardCase', 'IfcSlab', 'IfcSlabStandardCase', 'IfcRoof',
    'IfcStair', 'IfcStairFlight', 'IfcRamp', 'IfcRampFlight', 'IfcFooting', 'IfcPile', 'IfcPlate', 'IfcPlateStandardCase', 'IfcCurtainWall', 'IfcRailing', 'IfcBuildingElementProxy'];
  var COVERS = /^Ifc(Slab|Roof|Beam)/, FLOOR = /^Ifc(Slab|Footing)/;
  var WHOLE = /^Ifc(Stair|Ramp|BuildingElementProxy)/, BRACE = /^IfcMember/;   // G10: a stair or an object without a cut face that the plan crosses is drawn whole; G11: bracing is never dashed

  /** The edges a drawing shows of one body: borders, folds, and silhouettes seen from above. @returns {number[]} x y z x y z ... in the body's own frame */
  function edgesOf(v, f) {
    var i, m = 0, n = v.length / 3; for (i = 0; i < v.length; i++) m = Math.max(m, Math.abs(v[i]));
    var q = Math.max(1e-3, m / 9e4), K = 2e5, id = new Int32Array(n), seen = new Map(), E = new Map(), out = [];
    for (i = 0; i < n; i++) { var k = ((Math.round(v[3 * i] / q) + 1e5) * K + Math.round(v[3 * i + 1] / q) + 1e5) * K + Math.round(v[3 * i + 2] / q) + 1e5, o = seen.get(k); if (o === undefined) { seen.set(k, i); o = i; } id[i] = o; }
    var put = function (a, b, x, y, z) { var ek = a < b ? a * n + b : b * n + a, e = E.get(ek); if (!e) E.set(ek, [a, b, x, y, z, 1]); else { if (e[5] === 1) e.push(x, y, z); e[5]++; } };
    for (i = 0; i + 2 < f.length; i += 3) {
      var a = id[f[i]], b = id[f[i + 1]], c = id[f[i + 2]]; if (a === b || b === c || a === c) continue;
      var ux = v[3 * b] - v[3 * a], uy = v[3 * b + 1] - v[3 * a + 1], uz = v[3 * b + 2] - v[3 * a + 2], wx = v[3 * c] - v[3 * a], wy = v[3 * c + 1] - v[3 * a + 1], wz = v[3 * c + 2] - v[3 * a + 2];
      var x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, L = Math.sqrt(x * x + y * y + z * z); if (L < 1e-12) continue;
      x /= L; y /= L; z /= L; put(a, b, x, y, z); put(b, c, x, y, z); put(c, a, x, y, z);
    }
    E.forEach(function (e) { if (e[5] === 2 && e[2] * e[6] + e[3] * e[7] + e[4] * e[8] >= FOLD && e[4] * e[8] >= -1e-6) return; var p = 3 * e[0], r = 3 * e[1]; out.push(v[p], v[p + 1], v[p + 2], v[r], v[r + 1], v[r + 2]); });
    return out;
  }

  function start(o) {
    var els = o.elements, cut = o.cutZ, low = o.lowZ == null ? -Infinity : o.lowZ - 0.05, i = 0, phase = 0, bodies = [], x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    var Z, ZC, own, R, NX, NY, bits, seen = [], hidden = [], levels = [], tris = 0, edges = 0, t0 = Date.now(), noGeom = 0, left = 0, count = 0;
    var at = function (x, y) { var a = Math.floor((x - x0) / R), b = Math.floor((y - y0) / R); return a < 0 || b < 0 || a >= NX || b >= NY ? -1 : b * NX + a; };

    function load(e) {   // phase 0: the bodies in range, their edges, the extent
      if (/^Ifc(Footing|Pile)/.test(e.cls) && e.storey !== o.storey) { left++; return; }   // G4
      var g = e.geom(); if (!g || !g.verts.length || !g.faces.length) { noGeom++; return; }
      var v = g.verts, z0 = Infinity, z1 = -Infinity, k; for (k = 2; k < v.length; k += 3) { if (v[k] < z0) z0 = v[k]; if (v[k] > z1) z1 = v[k]; }
      if (z0 + e.cz >= cut || z1 + e.cz < low) return;
      for (k = 0; k < v.length; k += 3) { var x = v[k] + e.cx, y = v[k + 1] + e.cy; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      var ed = edgesOf(v, g.faces); tris += g.faces.length / 3; edges += ed.length / 6;
      bodies.push({ e: e, v: v, f: g.faces, ed: ed, z0: z0 + e.cz, z1: z1 + e.cz });
    }
    function cells(b, fn) {   // every cell a body's triangles cover, with the height there
      var v = b.v, f = b.f, X = b.e.cx - x0, Y = b.e.cy - y0, C = b.e.cz;
      for (var t = 0; t + 2 < f.length; t += 3) {
        var a = 3 * f[t], c = 3 * f[t + 1], d = 3 * f[t + 2], ax = v[a] + X, ay = v[a + 1] + Y, bx = v[c] + X, by = v[c + 1] + Y, cx = v[d] + X, cy = v[d + 1] + Y, D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        if (Math.abs(D) < 1e-9) continue;
        var i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) / R - 0.5)), i1 = Math.min(NX - 1, Math.floor(Math.max(ax, bx, cx) / R - 0.5)), j0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) / R - 0.5)), j1 = Math.min(NY - 1, Math.floor(Math.max(ay, by, cy) / R - 0.5));
        for (var j = j0; j <= j1; j++) for (var k = i0; k <= i1; k++) {
          var px = (k + 0.5) * R, py = (j + 0.5) * R, l = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / D, m = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / D;
          if (l < -1e-6 || m < -1e-6 || l + m > 1 + 1e-6) continue;
          var z = l * v[a + 2] + m * v[c + 2] + (1 - l - m) * v[d + 2] + C; if (z <= cut) fn(j * NX + k, z);
        }
      }
    }
    function field() {
      var w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0); R = Math.max(CELL, Math.sqrt(w * h / MAX_CELLS)); NX = Math.ceil(w / R) + 1; NY = Math.ceil(h / R) + 1;
      Z = new Float32Array(NX * NY).fill(-1e9); ZC = new Float32Array(NX * NY).fill(-1e9); own = new Int32Array(NX * NY); bits = new Uint8Array(NX * NY);
    }
    function raise(b) { var c = COVERS.test(b.e.cls); b.n = ++count; cells(b, function (k, z) { if (z > Z[k]) { Z[k] = z; own[k] = b.n; } if (c && z > ZC[k]) ZC[k] = z; }); }   // phase 1
    function draw(b, want, out) {   // phase 2 (seen) and 3 (hidden)
      var ed = b.ed, X = b.e.cx, Y = b.e.cy, C = b.e.cz, whole = WHOLE.test(b.e.cls), brace = BRACE.test(b.e.cls), bed = FLOOR.test(b.e.cls);
      for (var t = 0; t < ed.length; t += 6) {
        var ax = ed[t] + X, ay = ed[t + 1] + Y, az = ed[t + 2] + C, bx = ed[t + 3] + X, by = ed[t + 4] + Y, bz = ed[t + 5] + C, L = Math.hypot(bx - ax, by - ay);
        if (L < 0.005 || (Math.min(az, bz) > cut && !whole)) continue;
        var k0 = out.length, n = Math.max(1, Math.round(L / STEP)), ux = (bx - ax) / L, uy = (by - ay) / L, sector = 1 << (Math.round(Math.atan2(uy, ux) / Math.PI * 4 + 8) % 4), from = -1, s, side = R * 1.2;
        for (s = 0; s <= n; s++) {
          var on = false;
          if (s < n) {
            var q = (s + 0.5) / n, x = ax + (bx - ax) * q, y = ay + (by - ay) * q, z = az + (bz - az) * q;
            if (z > cut) { var up = at(x, y); on = whole && want === 1 && up >= 0 && !(bits[up] & sector); }
            else {
              var a = at(x - uy * side, y + ux * side), c = at(x + uy * side, y - ux * side), here = at(x, y), h = z + EPS;
              var open = a < 0 || c < 0 || Z[a] <= h || Z[c] <= h || (own[a] === b.n && Z[a] <= z + side) || (own[c] === b.n && Z[c] <= z + side), state = open ? 1 : (ZC[a] > h && ZC[c] > h && (o.deep || o.onGrade || Math.min(ZC[a], ZC[c]) - b.z1 <= HANG)) ? (brace || (o.onGrade && !(bed && bodies[own[a] - 1].z0 <= b.z1 + EPS && bodies[own[c] - 1].z0 <= b.z1 + EPS)) ? 1 : 2) : 0;   // on the ground nothing is dashed (G3), save a footing or raft under the one that stands on it (G13)
if (open && a >= 0 && c >= 0 && Z[a] <= h && Z[c] <= h && Math.abs(Z[a] - z) < EPS && Math.abs(Z[c] - z) < EPS && (Math.abs(ZC[a] - z) < EPS || Math.abs(ZC[c] - z) < EPS)) {   // G12: one flat floor runs across it (a slab beside a slab, a beam or a wall flush with it): no edge to the eye; a fold in the surface is one
                var a2 = at(x - uy * 0.3, y + ux * 0.3), c2 = at(x + uy * 0.3, y - ux * 0.3);
                if (a2 >= 0 && c2 >= 0 && Math.abs(Z[a2] + Z[c2] - 2 * z) < EPS && Math.abs(Z[a2] - z) < 0.3 && Math.abs(Z[c2] - z) < 0.3) state = 0;
              }
              on = state === want && here >= 0 && !(bits[here] & sector);
            }
          }
          if (on && from < 0) from = s;
          if (!on && from >= 0) { out.push(ax + (bx - ax) * from / n, ay + (by - ay) * from / n, ax + (bx - ax) * s / n, ay + (by - ay) * s / n); from = -1; }
        }
        if (out.length > k0) mark(out, k0);
      }
    }
    function mark(out, k0) {   // the lines just drawn take their cells, by direction, so a line on the same place is not drawn again
      for (var t = k0; t < out.length; t += 4) { var L = Math.hypot(out[t + 2] - out[t], out[t + 3] - out[t + 1]), n = Math.max(1, Math.ceil(L / R)), ux = out[t + 2] - out[t], uy = out[t + 3] - out[t + 1], sector = 1 << (Math.round(Math.atan2(uy, ux) / Math.PI * 4 + 8) % 4);
        for (var s = 0; s <= n; s++) { var k = at(out[t] + ux * s / n, out[t + 1] + uy * s / n); if (k >= 0) bits[k] |= sector; } }
    }
    function level(b) {   // G8: a point on the floor that is open to the eye (on the ground, or for a footing, on the floor itself), nearest to the middle of what is open
      if (!FLOOR.test(b.e.cls)) return;
      for (var pass = 0; pass < 2; pass++) {
        var covered = pass === 1; if (covered && !(o.onGrade || /Footing/.test(b.e.cls))) return;
        var n = 0, sx = 0, sy = 0, best = Infinity, bz = 0, bk = -1, ok = function (k, z) { return covered || z >= Z[k] - 1e-4; };
        cells(b, function (k, z) { if (ok(k, z)) { n++; sx += k % NX; sy += Math.floor(k / NX); } });
        if (n * R * R < 0.5) continue;
        sx /= n; sy /= n;
        cells(b, function (k, z) { if (!ok(k, z)) return; var d = Math.pow(k % NX - sx, 2) + Math.pow(Math.floor(k / NX) - sy, 2); if (d < best - 1e-9 || (d < best + 1e-9 && z > bz)) { best = d; bz = z; bk = k; } });
        if (bk >= 0) levels.push({ guid: b.e.guid, cls: b.e.cls, x: x0 + (bk % NX + 0.5) * R, y: y0 + (Math.floor(bk / NX) + 0.5) * R, z: bz });
        return;
      }
    }
    var run = [null, raise, function (b) { draw(b, 1, seen); }, function (b) { draw(b, 2, hidden); }, level];
    return {
      step: function (ms) {
        var t = Date.now();
        while (phase < 5) {
          var list = phase === 0 ? els : bodies;
          if (i >= list.length) { i = 0; phase++; if (phase === 1) { if (!bodies.length) phase = 5; else field(); } continue; }
          if (phase === 0) load(list[i]); else run[phase](list[i]);
          i++;
          if (ms && Date.now() - t > ms) return false;
        }
        return true;
      },
      result: function () {
        var len = function (a) { var n = 0; for (var t = 0; t < a.length; t += 4) n += Math.hypot(a[t + 2] - a[t], a[t + 3] - a[t + 1]); return n; };
        var r = { seen: new Float32Array(seen), hidden: new Float32Array(hidden), levels: levels, stats: { elements: bodies.length, given: els.length, no_shape: noGeom, footings_left_out: left, tris: tris, edges: edges, cell: R || 0, seen_m: Math.round(len(seen)), hidden_m: Math.round(len(hidden)), verts: (seen.length + hidden.length) / 2, ms: Date.now() - t0 } };
        if (typeof console !== 'undefined') console.log('§PLAN_OUTLINE ' + Object.keys(r.stats).map(function (k) { return k + '=' + (k === 'cell' ? r.stats[k].toFixed(3) : r.stats[k]); }).join(' ') + ' levels=' + levels.length + ' on_grade=' + (o.onGrade ? 'Y' : 'N') + ' low=' + (o.lowZ == null ? 'all' : o.lowZ.toFixed(2)));
        return r;
      }
    };
  }

  var api = { CLASSES: CLASSES, start: start, edgesOf: edgesOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  ROOT.PlanOutline = api;
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : globalThis));
