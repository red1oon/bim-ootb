// SPDX-License-Identifier: MIT
// section_geom.js — §SECTION-GEOM (prompts/SPEC_DESIGNER_PARITY.md §2d — Witness: W-COLUMN-BEAM): the ONE owner of what the SECTION of a column or beam is.
// Read the log after every run. Pure: no DOM, no occt, no THREE. Metres.
//   sectionOf(v, f)  a piece's mesh (flat vertices, triangle indices) → {ok, rings: [outer CCW, ...holes CW], b, d, len, axis} | {ok: false, reason, why}: the mesh cut square to
//                    its length at mid-length, the cut's closed outlines turned so the smallest box round the outer one lies on x (b) and y (d), centred on that box
//   parse(text)      a typed section: '0.3x0.5', '0.4' (square), 'd0.4' (round: 64 sides) → {rings, b, d} | {reason, why}
//   column(P)        what a GEOM_COLUMN {section, at, rot, height, base:{z}} row MEANS: {rings (world plan), z0, z1, area, volume}; checkColumn(P) → {reason, why} | null
//   pick(sections)   the sections of the pieces of one name → groups by shape (1 mm), the most common first, each with its count
// The section is measured, never read from the name's text. Refusals: section-not-closed, no-length.
// TRIPLE-EXPORT, the roof_geom.js pattern: CommonJS (node witnesses), window (the lazy <script>), self.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SectionGeom = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MM = 1e-3, WELD = 1e-5;
  function area(r) { var s = 0; for (var i = 0; i < r.length; i++) { var p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; }
  function no(reason, why) { return { ok: false, reason: reason, why: why }; }
  function hull(P) {
    var S = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), half = function (Q) {
      var h = []; Q.forEach(function (p) { while (h.length > 1) { var a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop(); } h.push(p); }); h.pop(); return h; };
    return half(S).concat(half(S.slice().reverse()));
  }
  // the smallest box round a ring, over the directions of its hull's edges → {c, s (cos, sin of its x axis), cx, cy, b ≤ d}
  function box(ring) {
    var H = hull(ring), best = null;
    H.forEach(function (a, i) {
      var q = H[(i + 1) % H.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l < WELD) return;
      var c = (q[0] - a[0]) / l, s = (q[1] - a[1]) / l, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      H.forEach(function (p) { var x = p[0] * c + p[1] * s, y = -p[0] * s + p[1] * c; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      var w = x1 - x0, h = y1 - y0; if (best && !(w * h < best.a - 1e-9)) return;
      best = { a: w * h, c: c, s: s, x: (x0 + x1) / 2, y: (y0 + y1) / 2, b: w, d: h };
    });
    if (best && best.b > best.d + 1e-9) best = { a: best.a, c: -best.s, s: best.c, x: best.y, y: -best.x, b: best.d, d: best.b };   // b is the short side
    return best;
  }
  function sectionOf(v, f, axis) {
    var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], i, k;
    for (i = 0; i < v.length; i++) { k = i % 3; if (v[i] < lo[k]) lo[k] = v[i]; if (v[i] > hi[k]) hi[k] = v[i]; }
    var ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], A = axis != null ? axis : ext.indexOf(Math.max.apply(null, ext)), U = (A + 1) % 3, V = (A + 2) % 3; if (!(ext[A] > WELD)) return no('no-length', 'the piece has no length');
    // a cut that meets no vertex: mid-length, stepped aside a little when it does
    var at = (lo[A] + hi[A]) / 2, tries = [0, 0.013, -0.017, 0.041, -0.037].map(function (t) { return at + t * ext[A]; }), z = tries.find(function (h) { for (var j = A; j < v.length; j += 3) if (Math.abs(v[j] - h) < 1e-7) return false; return true; }); if (z == null) z = tries[0] + 1e-6;
    var pts = [], grid = {}, id = function (p) {   // welded
      var gx = Math.round(p[0] / WELD), gy = Math.round(p[1] / WELD); for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var h = grid[(gx + a) + ',' + (gy + b)]; if (h != null && Math.hypot(pts[h][0] - p[0], pts[h][1] - p[1]) <= WELD) return h; }
      pts.push(p); grid[gx + ',' + gy] = pts.length - 1; return pts.length - 1; };
    var next = {}, n = 0;
    for (i = 0; i < f.length; i += 3) {
      var up = null, dn = null;   // the triangle's crossing, directed so the solid is on its left
      for (k = 0; k < 3; k++) {
        var p = 3 * f[i + k], q = 3 * f[i + (k + 1) % 3], a = v[p + A] - z, b = v[q + A] - z; if ((a > 0) === (b > 0)) continue;
        var t = a / (a - b), X = [v[p + U] + t * (v[q + U] - v[p + U]), v[p + V] + t * (v[q + V] - v[p + V])]; if (a > 0) dn = X; else up = X;
      }
      if (!up || !dn) continue;
      var s0 = id(up), s1 = id(dn); if (s0 !== s1) { (next[s0] = next[s0] || []).push(s1); n++; }
    }
    if (!n) return no('section-not-closed', 'the cut at mid-length meets nothing');
    // two coincident faces back to back (a piece made of several solids) cancel
    Object.keys(next).forEach(function (a) { next[a] = next[a].filter(function (b) { var o = next[b], j = o ? o.indexOf(+a) : -1; if (j < 0) return true; o.splice(j, 1); return false; }); });
    var rings = [];
    for (var a0 in next) while (next[a0] && next[a0].length) {
      var ring = [], c0 = +a0, cur = c0, g = 0; do { ring.push(pts[cur]); var o = next[cur]; if (!o || !o.length) return no('section-not-closed', 'the cut at mid-length does not close'); cur = o.shift(); } while (cur !== c0 && g++ <= n);
      ring = ring.filter(function (q, j) { var a = ring[(j + ring.length - 1) % ring.length], b = ring[(j + 1) % ring.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1e-9 + 1e-6 * Math.hypot(b[0] - a[0], b[1] - a[1]); });
      if (ring.length > 2 && Math.abs(area(ring)) > 1e-7) rings.push(ring);
    }
    if (!rings.length) return no('section-not-closed', 'the cut at mid-length encloses nothing');
    rings.sort(function (x, y) { return Math.abs(area(y)) - Math.abs(area(x)); }); if (area(rings[0]) < 0) rings.forEach(function (r) { r.reverse(); });   // a mesh wound inside out
    if (rings.slice(1).some(function (r) { return area(r) > 0; })) return no('section-in-parts', 'the cut at mid-length is in separate parts');
    var B = box(rings[0]), R = rings.map(function (r) { return r.map(function (p) { return [p[0] * B.c + p[1] * B.s - B.x, -p[0] * B.s + p[1] * B.c - B.y]; }); });
    return { ok: true, rings: R, b: B.b, d: B.d, area: rings.reduce(function (s, r) { return s + area(r); }, 0), len: ext[A], axis: A };
  }
  function pick(list) {
    var g = [];
    list.forEach(function (s, i) { if (!s.ok) return; var h = g.find(function (x) { return Math.abs(x.s.b - s.b) <= MM && Math.abs(x.s.d - s.d) <= MM && Math.abs(x.s.area - s.area) <= MM * (s.b + s.d) * 2 && x.s.rings.length === s.rings.length; }); if (h) h.n++; else g.push({ s: s, n: 1, first: i }); });
    return g.sort(function (x, y) { return y.n - x.n || x.first - y.first; });
  }
  function parse(text) {
    var t = String(text == null ? '' : text).trim().toLowerCase().replace(/,/g, '.'), m = /^[dø]\s*([\d.]+)$/.exec(t), n = /^([\d.]+)(?:\s*[x*×]\s*([\d.]+))?$/.exec(t);
    if (!t) return no('no-section', 'pick a section, or type one: 0.3x0.5, 0.4 (square) or d0.4 (round)');
    if (m && +m[1] > 0) { var r = +m[1] / 2, ring = []; for (var i = 0; i < 64; i++) ring.push([r * Math.cos(i * Math.PI / 32), r * Math.sin(i * Math.PI / 32)]); return { rings: [ring], b: 2 * r, d: 2 * r, name: 'round ' + m[1] }; }
    var b = n ? +n[1] : NaN, d = n && n[2] != null ? +n[2] : b; if (!(b > 0 && d > 0)) return no('no-section', '"' + text + '" is not a section: 0.3x0.5, 0.4 or d0.4 (metres)');
    return { rings: [[[-b / 2, -d / 2], [b / 2, -d / 2], [b / 2, d / 2], [-b / 2, d / 2]]], b: b, d: d, name: b + ' x ' + d };
  }
  function par(P) { return typeof P === 'string' ? JSON.parse(P) : (P || {}); }
  function checkColumn(P0) {
    var P = par(P0), R = P.section && P.section.rings;
    if (!R || !R.length || !(area(R[0]) > 0)) return { reason: 'no-section', why: 'the column has no section' };
    if (!(+P.height > 0)) return { reason: 'no-height', why: 'type a height, or choose the level its top goes up to' };
    if (!P.at || !isFinite(P.at[0]) || !isFinite(P.at[1])) return { reason: 'no-target', why: 'click where it stands' };
    return null;
  }
  function column(P0) {
    var P = par(P0), a = (+P.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), z = (P.base && +P.base.z) || 0, A = P.section.rings.reduce(function (t, r) { return t + area(r); }, 0);
    return { rings: P.section.rings.map(function (r) { return r.map(function (p) { return [P.at[0] + c * p[0] - s * p[1], P.at[1] + s * p[0] + c * p[1]]; }); }), z0: z, z1: z + +P.height, area: A, volume: A * +P.height };
  }
  return { parse: parse, checkColumn: checkColumn, column: column, sectionOf: sectionOf, pick: pick, box: box, area: area, MM: MM };
});
