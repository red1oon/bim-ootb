// SPDX-License-Identifier: MIT
// family_flex.js — §FAMILY (prompts/SPEC_PARAMETRIC_FAMILY.md §0 — Witness: W-FAMILY-FLEX).
// A harvested real mesh becomes a parametric family by STRETCH PLANES read off the mesh itself — class-blind, no name, no table:
//   axes by role from the local bbox: h = z, w = the longer horizontal axis, d = the shorter one;
//   per axis the stretch plane s lies in the vertex-free GAP that contains the bbox centre (no gap → that axis is not a parameter);
//   every triangle crossing s must run along the axis (|n·axis| ≤ 1e-3·|n|), else the region would be distorted → refused, named;
//   w grows symmetrically about the centre (beyond s +Δ/2, before s −Δ/2), h grows from the base (beyond s +Δ), d is not offered.
// The kept bands (frame, stiles, rails) keep their size; only the gap stretches. Topology is untouched (same vertex / index count).
// Pure: no THREE, no DOM. TRIPLE-EXPORT, the wall_geom.js pattern.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.FamilyFlex = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PLANE_TOL = 1e-4, MIN_GAP = 1e-3, NORMAL_TOL = 1e-3;

  function bboxOf(p) {
    var b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    for (var i = 0; i < p.length; i += 3) for (var k = 0; k < 3; k++) { var v = p[i + k]; if (v < b[2 * k]) b[2 * k] = v; if (v > b[2 * k + 1]) b[2 * k + 1] = v; }
    return b;
  }
  function planesOf(p, k) {
    var a = []; for (var i = k; i < p.length; i += 3) a.push(p[i]);
    a.sort(function (x, y) { return x - y; });
    var out = []; for (var j = 0; j < a.length; j++) if (!out.length || a[j] - out[out.length - 1] > PLANE_TOL) out.push(a[j]);
    return out;
  }
  // one axis: {k, mn, mx, ext, planes, lo, hi, s, gap, kept, ok, reason, crossing, oblique}
  function axisPlan(p, ix, k, b) {
    var mn = b[2 * k], mx = b[2 * k + 1], c = (mn + mx) / 2, planes = planesOf(p, k);
    var r = { k: k, mn: mn, mx: mx, ext: mx - mn, planes: planes.map(function (v) { return Math.round((v - mn) * 1e6) / 1e6; }) };
    var lo = -Infinity, hi = Infinity;
    for (var i = 0; i < planes.length; i++) {
      if (Math.abs(planes[i] - c) <= PLANE_TOL) return Object.assign(r, { ok: false, reason: 'family-no-plane', why: 'a vertex plane runs through the centre of axis ' + 'xyz'[k] });
      if (planes[i] < c) lo = planes[i]; else if (hi === Infinity) hi = planes[i];
    }
    if (!(hi - lo > MIN_GAP)) return Object.assign(r, { ok: false, reason: 'family-no-plane', why: 'no vertex-free gap through the centre of axis ' + 'xyz'[k] });
    var s = (lo + hi) / 2, crossing = 0, oblique = 0;
    for (var t = 0; t < ix.length; t += 3) {
      var a = ix[t] * 3, bb = ix[t + 1] * 3, cc = ix[t + 2] * 3;
      var za = p[a + k], zb = p[bb + k], zc = p[cc + k];
      if (!(Math.min(za, zb, zc) < s && Math.max(za, zb, zc) > s)) continue;
      crossing++;
      var ux = p[bb] - p[a], uy = p[bb + 1] - p[a + 1], uz = p[bb + 2] - p[a + 2], vx = p[cc] - p[a], vy = p[cc + 1] - p[a + 1], vz = p[cc + 2] - p[a + 2];
      var n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], L = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
      if (Math.abs(n[k]) / L > NORMAL_TOL) oblique++;
    }
    Object.assign(r, { lo: lo, hi: hi, s: s, gap: hi - lo, kept: (lo - mn) + (mx - hi), crossing: crossing, oblique: oblique });
    if (oblique) return Object.assign(r, { ok: false, reason: 'family-oblique-band', why: oblique + ' of ' + crossing + ' faces crossing the stretch plane of axis ' + 'xyz'[k] + ' are sloped or curved: stretching would distort them' });
    return Object.assign(r, { ok: true });
  }
  // analyse(positions, indices) → {bbox, roles:{w,h,d}: axis index, axes:{w,h,d}: axisPlan}
  function analyse(positions, indices) {
    var b = bboxOf(positions), ex = b[1] - b[0], ey = b[3] - b[2];
    var wk = ex >= ey ? 0 : 1, roles = { w: wk, d: 1 - wk, h: 2 }, axes = {};
    Object.keys(roles).forEach(function (r) { axes[r] = axisPlan(positions, indices, roles[r], b); });
    return { bbox: b, roles: roles, axes: axes };
  }
  // the 1-D map of one role: v → v' for a new overall size `size` (null = unchanged)
  function mapper(ax, role, size) {
    if (size == null || !ax || !ax.ok) return null;
    var d = size - ax.ext;
    if (Math.abs(d) < 1e-12) return null;
    if (role === 'h') return function (v) { return v > ax.s ? v + d : v; };
    return function (v) { return v > ax.s ? v + d / 2 : v - d / 2; };
  }
  // check(plan, role, size) → null | {reason, why}
  function check(plan, role, size) {
    var ax = plan.axes[role];
    if (!ax) return { reason: 'path-not-editable', why: role + ' is not a family parameter (w, h)' };
    if (role === 'd') return { reason: 'target-crafted', why: 'depth is not a family parameter of this spike (w, h)' };
    if (!ax.ok) return { reason: ax.reason, why: ax.why };
    if (!(size > 0) || !isFinite(size)) return { reason: 'value-out-of-range', why: role + ' must be > 0 (typed ' + size + ')' };
    if (ax.gap + (size - ax.ext) <= MIN_GAP) return { reason: 'family-too-small', why: role + ' = ' + size + ' leaves no room: its kept bands alone are ' + (Math.round(ax.kept * 1e4) / 1e4) + ' m' };
    return null;
  }
  // flex(positions, plan, {w, h}) → {positions (same type), bbox} — a NEW array; the input is never mutated
  function flex(positions, plan, size) {
    var out = new (positions.constructor === Array ? Array : positions.constructor)(positions.length);
    for (var i = 0; i < positions.length; i++) out[i] = positions[i];
    ['w', 'h'].forEach(function (r) {
      var f = mapper(plan.axes[r], r, size[r]); if (!f) return; var k = plan.roles[r];
      for (var i = k; i < out.length; i += 3) out[i] = f(out[i]);
    });
    return { positions: out, bbox: bboxOf(out) };
  }
  // the world box of an opening under the same map: w's world axis kw (0|1) grows symmetrically, z grows at the top.
  // box = [xmin,xmax,ymin,ymax,zmin,zmax]; dw / dh = size − ext (0 = unchanged)
  function flexBox(box, kw, dw, dh) {
    var o = box.slice();
    if (dw) { o[2 * kw] -= dw / 2; o[2 * kw + 1] += dw / 2; }
    if (dh) o[5] += dh;
    return o;
  }
  // the plan of a registered real mesh, memoised per mesh hash (a hash names immutable content)
  var _memo = new Map();
  function planFor(hash, positions, indices) {
    if (hash != null && _memo.has(hash)) return _memo.get(hash);
    var p = analyse(positions, indices); if (hash != null) _memo.set(hash, p); return p;
  }
  return { analyse: analyse, planFor: planFor, check: check, flex: flex, flexBox: flexBox, mapper: mapper, bboxOf: bboxOf, PLANE_TOL: PLANE_TOL, NORMAL_TOL: NORMAL_TOL };
});
