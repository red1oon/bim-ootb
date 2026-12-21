// SPDX-License-Identifier: MIT
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// # ⚠ DO NOT REMOVE — SPEC: bim-ootb prompts/RVT_LANE.md §RVT-DIRECT-DRAW SPEC D2. Proven by viewer/tests/sandbox_rvt_direct_draw.mjs (§SANDBOX_CUT). Read the § lines.
// ISSUE: drawn straight from the .rvt reader's own model, a wall that hosts doors / windows is a whole box: the reader never cuts openings
//        (its IFC hands that to the IFC reader's booleans). This cuts them, exactly, for the ONE case that is exact without general CSG:
//        a straight box wall (the reader draws it as the shared unit cube scaled, or one box per material layer) and openings whose rectangle is square to the wall and
//        goes through its whole thickness. ANY other case is REFUSED with a reason (the caller keeps today's IFC path for that wall).
// HOW:   in the wall's own frame (u along, v across, w up, feet, from the reader model) every opening is a rectangle in the u-w plane; the
//        u and w edges of the wall and of every opening split the face into a grid; a cell inside no opening is solid. Solid cells give the
//        front and back faces; every solid cell edge that borders an empty cell or the outside gives a face through the thickness. Exact
//        for this shape, deterministic, no tolerance tuning. Output = the cut mesh in the unit cube's own coordinates, so the wall node's
//        matrix places it exactly where the uncut box was.
// The reader's rules it follows (rvt-rs 4980cbe step_writer.rs, the void chain): an opening per filling element (door / window) with an
//        extrusion and a host_element_index; its rectangle = model.opening_cuts[filler] (else the filler's own width x depth, centred),
//        centred in the filler's frame, from z_range (else 0 .. the filler's height) above the filler's placement.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RvtOpeningCut = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var EPS = 1e-6;
  function rot(t) { t = t || 0; return [Math.cos(t), Math.sin(t)]; }
  // the openings of each host wall, in the host's own frame: { hostIndex: [{u0,u1,w0,w1,v0,v1,filler}] } plus the refusals by reason
  function holesByHost(model) {
    var E = model.entities || [], cuts = model.opening_cuts, out = {}, refused = {};
    var getCut = function (i) { return cuts instanceof Map ? cuts.get(i) : (cuts ? cuts[i] : null); };
    for (var i = 0; i < E.length; i++) {
      var f = E[i]; if (!f || f.kind !== 'BuildingElement' || f.host_element_index == null || !f.extrusion) continue;
      var h = E[f.host_element_index]; if (!h || !h.extrusion || !h.location_feet || !f.location_feet) { (refused[f.host_element_index] = refused[f.host_element_index] || []).push('host_or_filler_without_extrusion'); continue; }
      var c = getCut(i), xd = c ? c.x_dim_feet : f.extrusion.width_feet, yd = c ? c.y_dim_feet : f.extrusion.depth_feet, ce = c ? c.centre_feet : [0, 0];
      var zr = c && c.z_range_feet ? c.z_range_feet : [0, f.extrusion.height_feet];
      var rf = rot(f.rotation_radians), rh = rot(h.rotation_radians);
      var cx = f.location_feet[0] + rf[0] * ce[0] - rf[1] * ce[1], cy = f.location_feet[1] + rf[1] * ce[0] + rf[0] * ce[1];
      var cross = rf[0] * rh[1] - rf[1] * rh[0];   // the opening's X against the wall's: parallel or anti-parallel only
      if (Math.abs(cross) > EPS) { (refused[f.host_element_index] = refused[f.host_element_index] || []).push('opening_not_square_to_wall'); continue; }
      var dx = cx - h.location_feet[0], dy = cy - h.location_feet[1];
      var u = dx * rh[0] + dy * rh[1], v = -dx * rh[1] + dy * rh[0], wb = f.location_feet[2] - h.location_feet[2];
      (out[f.host_element_index] = out[f.host_element_index] || []).push({ u0: u - xd / 2, u1: u + xd / 2, v0: v - yd / 2, v1: v + yd / 2, w0: wb + zr[0], w1: wb + zr[1], filler: i });
    }
    return { holes: out, refused: refused };
  }
  // is this mesh (local coordinates = the wall's own frame) a box square to the wall? -> {u0,u1,v0,v1,w0,w1} or null
  function boxOf(pos) {
    var ax = [[], [], []];
    for (var k = 0; k < pos.length; k += 3) for (var a = 0; a < 3; a++) { var x = pos[k + a], l = ax[a], seen = false; for (var q = 0; q < l.length && !seen; q++) seen = Math.abs(l[q] - x) <= EPS; if (!seen) { l.push(x); if (l.length > 2) return null; } }
    if (ax.some(function (l) { return l.length !== 2; })) return null;
    ax.forEach(function (l) { l.sort(function (p, q) { return p - q; }); });
    return { u0: ax[0][0], u1: ax[0][1], v0: ax[1][0], v1: ax[1][1], w0: ax[2][0], w1: ax[2][1] };
  }
  // the cut mesh of one box (wall frame, feet) minus the openings that go through it, or { refused: reason }
  function cutBox(B, holes) {
    if (!(B.u1 - B.u0 > EPS && B.v1 - B.v0 > EPS && B.w1 - B.w0 > EPS)) return { refused: 'box_extent_not_positive' };
    var hs = [];
    for (var k = 0; k < holes.length; k++) {
      var o = holes[k], a = Math.max(o.u0, B.u0), b = Math.min(o.u1, B.u1), c = Math.max(o.w0, B.w0), d = Math.min(o.w1, B.w1);
      if (!(b - a > EPS && d - c > EPS)) continue;                                   // misses this box
      if (o.v0 > B.v0 + EPS || o.v1 < B.v1 - EPS) return { refused: 'opening_not_through_the_whole_thickness' };
      hs.push([a, b, c, d]);
    }
    if (!hs.length) return { refused: 'no_opening_inside_the_box' };
    var us = [B.u0, B.u1], ws = [B.w0, B.w1];
    hs.forEach(function (x) { us.push(x[0], x[1]); ws.push(x[2], x[3]); });
    var uniq = function (a) { a.sort(function (p, q) { return p - q; }); var r = []; a.forEach(function (x) { if (!r.length || x - r[r.length - 1] > EPS) r.push(x); }); return r; };
    us = uniq(us); ws = uniq(ws);
    var nu = us.length - 1, nw = ws.length - 1, solid = [], i, j;
    for (i = 0; i < nu; i++) { solid.push([]); for (j = 0; j < nw; j++) {
      var mu = (us[i] + us[i + 1]) / 2, mw = (ws[j] + ws[j + 1]) / 2, inHole = false;
      for (var q = 0; q < hs.length && !inHole; q++) inHole = mu > hs[q][0] && mu < hs[q][1] && mw > hs[q][2] && mw < hs[q][3];
      solid[i].push(!inHole); } }
    var V = [], F = [], P = function (u, v, w) { V.push(u, v, w); return V.length / 3 - 1; };
    var quad = function (a, b, c, d) { F.push(a, b, c, a, c, d); };   // counter-clockwise seen from outside
    var S = function (i, j) { return i >= 0 && j >= 0 && i < nu && j < nw && solid[i][j]; };
    var vf = B.v1, vb = B.v0;
    for (i = 0; i < nu; i++) for (j = 0; j < nw; j++) {
      if (!solid[i][j]) continue;
      var u0 = us[i], u1 = us[i + 1], w0 = ws[j], w1 = ws[j + 1];
      quad(P(u0, vb, w0), P(u1, vb, w0), P(u1, vb, w1), P(u0, vb, w1));   // v = v0 face, normal -v
      quad(P(u1, vf, w0), P(u0, vf, w0), P(u0, vf, w1), P(u1, vf, w1));   // v = v1 face, normal +v
      if (!S(i - 1, j)) quad(P(u0, vf, w0), P(u0, vb, w0), P(u0, vb, w1), P(u0, vf, w1));
      if (!S(i + 1, j)) quad(P(u1, vb, w0), P(u1, vf, w0), P(u1, vf, w1), P(u1, vb, w1));
      if (!S(i, j - 1)) quad(P(u0, vb, w0), P(u0, vf, w0), P(u1, vf, w0), P(u1, vb, w0));
      if (!S(i, j + 1)) quad(P(u0, vf, w1), P(u0, vb, w1), P(u1, vb, w1), P(u1, vf, w1));
    }
    return { vertices: new Float64Array(V), indices: new Uint32Array(F), holes: hs.length, cells: nu * nw };
  }
  return { holesByHost: holesByHost, boxOf: boxOf, cutBox: cutBox, EPS: EPS };
});
