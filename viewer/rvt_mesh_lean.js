// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// rvt_mesh_lean.js — §RVT-IMPORT-WELD (spec: prompts/RVT_IMPORT_WELD.md; witness: viewer/tests/witness_rvt_weld.mjs).
// One element's mesh in, the same surface out with fewer triangles (coplanar merge) and fewer vertices (vertex_weld.js). Pure: no DOM, no web-ifc.
// Loaded by import_worker.js ONLY for a model opened from a .rvt (message flag leanMesh). Dual export: worker global + Node.
(function (root) {
  'use strict';
  var FILE_STEP = 1e-6;                  // the reader writes coordinates with 6 decimals, in metres
  var AREA_BUDGET = 2.5e-7, AREA_REL = 1e-6;   // spec §3: running budget of outline steps; the element's final check
  var COS_FLAT = 0.999999;               // = VertexWeld.COS_MIN: a corner normal equal to the face's own

  function tolOf(P) {
    var ext = 0; for (var i = 0; i < P.length; i++) { var a = Math.abs(P[i]); if (a > ext) ext = a; }
    var ulp = ext > 0 ? Math.pow(2, Math.floor(Math.log2(ext)) - 23) : 0;
    return Math.sqrt(3) * (FILE_STEP + 2 * ulp);
  }
  function areaOf(P, I) {
    var s = 0;
    for (var k = 0; k < I.length; k += 3) {
      var a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
      var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
      s += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2;
    }
    return s;
  }
  function boxOf(P, I) {
    var b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (var k = 0; k < I.length; k++) for (var a = 0; a < 3; a++) { var v = P[I[k] * 3 + a]; if (v < b[a]) b[a] = v; if (v > b[a + 3]) b[a + 3] = v; }
    return b;
  }

  // edges (by position) whose two directions do not balance: the cracks of a mesh
  function cracks(P, I) {
    var ids = new Map(), n = 0, E = new Map(), q = new Int32Array(P.length / 3), i, c = 0;
    for (i = 0; i < q.length; i++) { var k = (P[3 * i] + 0) + ',' + (P[3 * i + 1] + 0) + ',' + (P[3 * i + 2] + 0), id = ids.get(k); if (id === undefined) ids.set(k, id = n++); q[i] = id; }
    for (i = 0; i < I.length; i++) { var a = q[I[i]], b = q[I[i % 3 === 2 ? i - 2 : i + 1]]; if (a === b) continue; var e = a < b ? a * n + b : b * n + a; E.set(e, (E.get(e) || 0) + (a < b ? 1 : -1)); }
    E.forEach(function (v) { if (v) c++; }); return c;
  }

  // Merge the coplanar regions of every part. ends[i] = end offset of part i in I. Returns the un-welded lean mesh and counts.
  function merge(P, I, ends, tol) {
    var nv = P.length / 3, nt = I.length / 3, i, t, st = { regions: 0, removed: 0, stuck: 0 };
    // exact position -> id (-0 is 0)
    var pos = new Int32Array(nv), ids = new Map(), rep = [], pid = new Int32Array(I.length);   // pid: per triangle corner
    for (i = 0; i < nv; i++) {
      var key = (P[3 * i] + 0) + ',' + (P[3 * i + 1] + 0) + ',' + (P[3 * i + 2] + 0), id = ids.get(key);
      if (id === undefined) { id = rep.length; ids.set(key, id); rep.push(i); }
      pos[i] = id;
    }
    for (i = 0; i < I.length; i++) pid[i] = pos[I[i]];
    ids = null;
    var NP = rep.length;
    function X(p, a) { return P[3 * rep[p] + a]; }
    // face normals, and today's corner normals (area weighted over the shared index)
    var N = new Float64Array(nt * 3), A2 = new Float64Array(nt), C = new Float64Array(nv * 3), total = 0;
    for (t = 0; t < nt; t++) {
      var a = I[3 * t] * 3, b = I[3 * t + 1] * 3, c = I[3 * t + 2] * 3;
      var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
      var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz);
      A2[t] = l; total += l / 2;
      C[a] += nx; C[a + 1] += ny; C[a + 2] += nz; C[b] += nx; C[b + 1] += ny; C[b + 2] += nz; C[c] += nx; C[c + 1] += ny; C[c + 2] += nz;
      if (l > 0) { N[3 * t] = nx / l; N[3 * t + 1] = ny / l; N[3 * t + 2] = nz / l; }
    }
    function flat(t) {
      if (!(A2[t] > 0)) return false;
      for (var j = 0; j < 3; j++) {
        var v = I[3 * t + j] * 3, l = Math.hypot(C[v], C[v + 1], C[v + 2]);
        if (!(C[v] * N[3 * t] + C[v + 1] * N[3 * t + 1] + C[v + 2] * N[3 * t + 2] >= COS_FLAT * l) || l === 0) return false;
      }
      return true;
    }
    var outP = [], outI = [], budget = AREA_BUDGET * total, nOut = 0, origMap = new Int32Array(nv).fill(-1), start = 0;

    ends.forEach(function (end) {
      var t0 = start / 3, t1 = end / 3; start = end;
      var he = new Map(), isFlat = new Uint8Array(t1 - t0), order = [], t, j;
      for (t = t0; t < t1; t++) {
        if (!flat(t)) continue;
        isFlat[t - t0] = 1; order.push(t);
        for (j = 0; j < 3; j++) {
          var k = pid[3 * t + j] * NP + pid[3 * t + (j + 1) % 3], l = he.get(k);
          if (l === undefined) he.set(k, [t]); else l.push(t);
        }
      }
      order.sort(function (x, y) { return A2[y] - A2[x] || x - y; });
      var regOf = new Int32Array(t1 - t0).fill(-1), regs = [];
      order.forEach(function (s) {
        if (regOf[s - t0] >= 0) return;
        // the plane is refitted as the region grows (area-weighted normal and centre): one small face, its corners rounded to 1e-6, tilts too much to be extrapolated over a large sheet
        var n = [0, 0, 0], m = [0, 0, 0], w = 0, d = 0, r = regs.length;
        function take(t) {
          var x = A2[t], j, l; regOf[t - t0] = r; tris.push(t); w += x;
          for (j = 0; j < 3; j++) { n[j] += N[3 * t + j] * x; m[j] += (P[3 * I[3 * t] + j] + P[3 * I[3 * t + 1] + j] + P[3 * I[3 * t + 2] + j]) / 3 * x; }
          l = Math.hypot(n[0], n[1], n[2]); u0 = n[0] / l; u1 = n[1] / l; u2 = n[2] / l; d = (u0 * m[0] + u1 * m[1] + u2 * m[2]) / w;
        }
        function onPlane(t, lim) {
          if (!(N[3 * t] * u0 + N[3 * t + 1] * u1 + N[3 * t + 2] * u2 > 0)) return false;
          for (var j = 0; j < 3; j++) { var v = I[3 * t + j] * 3; if (Math.abs(u0 * P[v] + u1 * P[v + 1] + u2 * P[v + 2] - d) > lim) return false; }
          return true;
        }
        function next(t, j) {   // the one face of the same sheet across edge j of t, or -1
          var a = pid[3 * t + j], b = pid[3 * t + (j + 1) % 3], near = function (o) { return onPlane(o, 4 * tol); };
          if (he.get(a * NP + b).filter(near).length !== 1) return -1;      // two faces lie on this edge: not one sheet
          var o = (he.get(b * NP + a) || []).filter(near); return o.length === 1 ? o[0] : -1;
        }
        var u0, u1, u2, tris = [], h, j, o; take(s);
        for (h = 0; h < tris.length; h++) for (j = 0; j < 3; j++) { o = next(tris[h], j); if (o >= 0 && regOf[o - t0] < 0) take(o); }
        // growth looks at 4 TOL; what stays is what lies within TOL of the final plane and still hangs together
        var bad = tris.filter(function (t) { return !onPlane(t, tol); });
        if (bad.length) {
          tris.forEach(function (t) { regOf[t - t0] = -1; }); if (!onPlane(s, tol)) { regs.push({ n: [N[3 * s], N[3 * s + 1], N[3 * s + 2]], tris: [s] }); regOf[s - t0] = r; return; }
          tris = [s]; regOf[s - t0] = r;
          for (h = 0; h < tris.length; h++) for (j = 0; j < 3; j++) { o = next(tris[h], j); if (o >= 0 && regOf[o - t0] < 0 && onPlane(o, tol)) { regOf[o - t0] = r; tris.push(o); } }
        }
        regs.push({ n: [u0, u1, u2], tris: tris });
      });

      // dynamic triangles of the regions with 2 or more faces; every other triangle is frozen: it and its corners stay
      var T = [], alive = [], frozen = new Set(), VR = new Map();
      regs.forEach(function (R, r) {
        if (R.tris.length < 2) { regOf[R.tris[0] - t0] = -1; R.dead = true; return; }
        st.regions++;
        var ax = Math.abs(R.n[0]) > Math.abs(R.n[1]) ? (Math.abs(R.n[0]) > Math.abs(R.n[2]) ? 0 : 2) : (Math.abs(R.n[1]) > Math.abs(R.n[2]) ? 1 : 2);
        R.x = (ax + 1) % 3; R.y = (ax + 2) % 3; R.s = R.n[ax] > 0 ? 1 : -1;
        R.he = new Map(); R.vt = new Map(); R.list = [];
        R.tris.forEach(function (t) { add(R, pid[3 * t], pid[3 * t + 1], pid[3 * t + 2]); });
        R.vt.forEach(function (_, v) { var l = VR.get(v); if (l) l.push(R); else VR.set(v, [R]); });
      });
      for (t = t0; t < t1; t++) if (regOf[t - t0] < 0) for (j = 0; j < 3; j++) frozen.add(pid[3 * t + j]);

      function add(R, a, b, c) {
        var id = T.length; T.push([a, b, c]); alive.push(1); R.list.push(id);
        R.he.set(a * NP + b, id); R.he.set(b * NP + c, id); R.he.set(c * NP + a, id);
        [a, b, c].forEach(function (v) { var l = R.vt.get(v); if (l) l.push(id); else R.vt.set(v, [id]); });
      }
      function kill(R, id) { var q = T[id]; alive[id] = 0; R.he.delete(q[0] * NP + q[1]); R.he.delete(q[1] * NP + q[2]); R.he.delete(q[2] * NP + q[0]); }
      // the faces round v as one simple ring (closed) or one simple chain (v is on the outline); null = neither
      function star(R, v) {
        var l = (R.vt.get(v) || []).filter(function (id) { return alive[id]; }); R.vt.set(v, l);
        if (!l.length) return null;
        var next = new Map(), into = new Set();
        for (var i = 0; i < l.length; i++) {
          var q = T[l[i]], j = q.indexOf(v), p = q[(j + 1) % 3], w = q[(j + 2) % 3];
          if (next.has(p) || into.has(w)) return null;
          next.set(p, w); into.add(w);
        }
        var first = -1, open = 0; next.forEach(function (_, p) { if (!into.has(p)) { open++; first = p; } });
        if (open > 1) return null;
        if (!open) first = next.keys().next().value;
        var ring = [first], c = next.get(first);
        while (c !== undefined && c !== first) { ring.push(c); if (ring.length > l.length + 1) return null; c = next.get(c); }
        if (ring.length !== l.length + open) return null;
        return { ring: ring, open: !!open, tris: l };
      }
      function cross(R, a, b, c) {
        var ax = X(a, R.x), ay = X(a, R.y);
        return R.s * ((X(b, R.x) - ax) * (X(c, R.y) - ay) - (X(b, R.y) - ay) * (X(c, R.x) - ax));
      }
      function len(R, a, b) { return Math.hypot(X(a, R.x) - X(b, R.x), X(a, R.y) - X(b, R.y)); }
      // ears only, each with real height, no other ring point in or on it, no diagonal that is already an edge. null = not provable, leave as is
      function ears(R, ring) {
        var p = ring.slice(), out = [];
        if (p.length < 3) return null;
        while (p.length > 3) {
          var n = p.length, best = -1, bq = 0;
          for (var i = 0; i < n; i++) {
            var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], x = cross(R, a, b, c); if (!(x > 0)) continue;
            var ab = len(R, a, b), bc = len(R, b, c), ca = len(R, c, a), m = Math.max(ab, bc, ca);
            if (x / m <= tol || R.he.has(a * NP + c) || R.he.has(c * NP + a)) continue;
            var q = x / (m * m); if (q <= bq) continue;
            var ok = true;
            for (var k = 0; k < n && ok; k++) {
              var o = p[k]; if (o === a || o === b || o === c) continue;
              if (cross(R, a, b, o) >= -tol * ab && cross(R, b, c, o) >= -tol * bc && cross(R, c, a, o) >= -tol * ca) ok = false;
            }
            if (!ok) continue;
            best = i; bq = q; if (n > 64 && q > 0.05) break;
          }
          if (best < 0) return null;
          out.push([p[(best + n - 1) % n], p[best], p[(best + 1) % n]]); p.splice(best, 1);
        }
        var z = cross(R, p[0], p[1], p[2]);
        if (!(z / Math.max(len(R, p[0], p[1]), len(R, p[1], p[2]), len(R, p[2], p[0])) > tol)) return null;
        out.push(p); return out;
      }
      function commit(R, s, tri) { s.tris.forEach(function (id) { kill(R, id); }); tri.forEach(function (q) { add(R, q[0], q[1], q[2]); }); }

      var gone = new Map();      // outline edge -> the points already dropped from it
      function ek(a, b) { return a < b ? a * NP + b : b * NP + a; }
      function offLine(o, p, q) {  // distance from o to the line p-q, or Infinity when o is not strictly between them
        var dx = X(q, 0) - X(p, 0), dy = X(q, 1) - X(p, 1), dz = X(q, 2) - X(p, 2), ox = X(o, 0) - X(p, 0), oy = X(o, 1) - X(p, 1), oz = X(o, 2) - X(p, 2);
        var L2 = dx * dx + dy * dy + dz * dz, u = (ox * dx + oy * dy + oz * dz) / L2; if (!(u > 0 && u < 1)) return Infinity;
        return Math.hypot(ox - u * dx, oy - u * dy, oz - u * dz);
      }
      // The faces that leave v towards the same two neighbours p and q form one group. A group whose faces pair up (as many run p-v-q as q-v-p) is closed on its own
      // along p-v-q, so v can go from all of them at once and no crack can open, whatever else touches v. An unpaired group (an open sheet) may drop v only when it is alone there.
      function tryOutline(v, L) {
        var groups = new Map(), n = 0, any = false;
        for (var i = 0; i < L.length; i++) {
          var s = star(L[i], v); if (!s) { n++; continue; } if (!s.open) continue;
          var a = s.ring[0], b = s.ring[s.ring.length - 1], g = groups.get(ek(a, b));
          if (!g) { groups.set(ek(a, b), g = { p: Math.min(a, b), q: Math.max(a, b), bal: 0, plans: [] }); n++; }
          g.bal += a < b ? 1 : -1; g.plans.push([L[i], s]);
        }
        groups.forEach(function (g) { if ((g.bal === 0 || (n === 1 && !frozen.has(v))) && dropFrom(v, g.p, g.q, g.plans)) any = true; });
        return any;
      }
      function dropFrom(v, p, q, plans) {
        var d = offLine(v, p, q), i; if (d > tol) return false;
        var pts = [v].concat(gone.get(ek(v, p)) || [], gone.get(ek(v, q)) || []);
        for (i = 1; i < pts.length; i++) if (offLine(pts[i], p, q) > tol) return false;
        var da = plans.length * d * Math.hypot(X(q, 0) - X(p, 0), X(q, 1) - X(p, 1), X(q, 2) - X(p, 2)) / 2; if (da > budget) return false;
        for (i = 0; i < plans.length; i++) {
          var R = plans[i][0], r = plans[i][1].ring, f = r[0], e = r[r.length - 1];
          if (R.he.has(f * NP + e) || R.he.has(e * NP + f)) return false;      // the straight edge exists already
          if (!(plans[i][2] = ears(R, r))) return false;
        }
        plans.forEach(function (x) { commit(x[0], x[1], x[2]); });
        budget -= da; gone.set(ek(p, q), pts); st.removed++; return true;
      }
      for (var moved = true, pass = 0; moved && pass < 20; pass++) {
        moved = false;
        VR.forEach(function (L, v) {
          for (var i = 0; i < L.length; i++) {
            var s = star(L[i], v); if (!s || s.open) continue;
            var e = ears(L[i], s.ring); if (e) { commit(L[i], s, e); st.removed++; moved = true; }
          }
          if (tryOutline(v, L)) moved = true;
        });
      }
      VR.forEach(function (L, v) { L.forEach(function (R) { var s = star(R, v); if (s && !s.open) st.stuck++; }); });

      // write the part: frozen triangles keep their own vertices, a region shares one vertex per corner
      for (t = t0; t < t1; t++) {
        if (regOf[t - t0] >= 0) continue;
        if (pid[3 * t] === pid[3 * t + 1] || pid[3 * t + 1] === pid[3 * t + 2] || pid[3 * t + 2] === pid[3 * t]) continue;   // two corners on one point: no surface
        for (j = 0; j < 3; j++) { var ov = I[3 * t + j]; if (origMap[ov] < 0) { origMap[ov] = nOut++; outP.push(P[3 * ov], P[3 * ov + 1], P[3 * ov + 2]); } outI.push(origMap[ov]); }
      }
      regs.forEach(function (R) {
        if (R.dead) return; var m = new Map();
        R.list.forEach(function (id) { if (alive[id]) T[id].forEach(function (p) { var o = m.get(p); if (o === undefined) { o = nOut++; m.set(p, o); outP.push(X(p, 0), X(p, 1), X(p, 2)); } outI.push(o); }); });
      });
    });
    return { P: new Float32Array(outP), I: new Uint32Array(outI), stats: st, area: total };
  }

  // positions: Float32Array xyz (element-local); indices: Int32Array; ends: end offset of each part in indices.
  // -> { positions, indices, tol, guarded, stats } | null when nothing can be made smaller.
  function lean(positions, indices, ends) {
    var W = root.VertexWeld || (typeof require === 'function' ? require('./vertex_weld.js') : null);
    if (!W) throw new Error('vertex_weld.js not loaded');
    var nv = positions.length / 3; for (var i = 0; i < indices.length; i++) if (indices[i] < 0 || indices[i] >= nv) return null;
    var tol = tolOf(positions), m = merge(positions, indices, ends && ends.length ? ends : [indices.length], tol), guarded = false;
    // the element's own proof: same area, same box, no new crack; else only the weld (exact by itself) is kept
    if (!(Math.abs(areaOf(m.P, m.I) - m.area) <= AREA_REL * m.area)) guarded = true;
    else { var b0 = boxOf(positions, indices), b1 = boxOf(m.P, m.I); for (i = 0; i < 6; i++) if (!(Math.abs(b0[i] - b1[i]) <= tol)) guarded = true; if (!guarded && cracks(m.P, m.I) > cracks(positions, indices)) guarded = true; }
    var w = guarded ? W.weld(positions, new Uint32Array(indices)) : W.weld(m.P, m.I);
    if (!w || (w.vertices.length >= positions.length && w.faces.length >= indices.length)) return null;
    return { positions: w.vertices, indices: new Int32Array(w.faces), tol: tol, guarded: guarded, stats: m.stats };
  }
  var api = { lean: lean, tolOf: tolOf, FILE_STEP: FILE_STEP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RvtMeshLean = api;
})(typeof self !== 'undefined' ? self : globalThis);
