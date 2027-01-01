// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// stair_geom.js — §STAIR-GEOM (prompts/SPEC_STAIRS.md §2 — Witness: W-STAIR): the ONE owner of what a drawn stair is. Read the log after every run.
// Pure: no DOM, no occt, no THREE. Metres.
//   count(rise, maxRiser)  the fewest risers that keep each at or under the limit (at least 2)
//   parse(text)            a typed stair type: '0.2x0.25' (highest riser x tread), '0.2x0.25x0.9' (+ width) → {max_riser, going, width?, name} | {reason, why}
//   stair(P)               what a GEOM_STAIR {at, dir, height, base:{z}, max_riser, going, width, waist} row MEANS: {n, riser, run, profile ([s, z], CCW), rings ([x, y, z above
//                          the base], the profile on the flight's left edge), vec (across the width), z0, zTop (the solid's top), top (the floor it reaches), footprint (plan,
//                          CCW), along, across, area, volume}
//   checkStair(P)          → {reason, why} | null. Refusals: no-rise, no-direction, value-out-of-range
//   hole(P, moves)         decision 3: the opening it needs in the floor above, wherever the stair has been moved to
//   flags(F, name)         fit()'s findings as rows of words (§3b); NOT_CHECKED = what fit() does not read
//   fit(S, parts)          decision 6: the walls the flight passes through, its foot off its floor, no floor to arrive on (reports only)
//   defaultsOf(ref)        the table's values for a stair with no type: {max_riser, going, width, waist} (element_defaults.json `defaults`)
// A flight has n risers and n − 1 treads: the last riser steps onto the upper floor. The underside is the line through the steps' inner corners lowered by
// `waist` square to the slope.
// TRIPLE-EXPORT, the section_geom.js pattern: CommonJS (node witnesses), window (the lazy <script>), self.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.StairGeom = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KEYS = { max_riser: 'stair.riser', going: 'stair.going', width: 'stair.width', waist: 'stair.waist' };
  function par(P) { return typeof P === 'string' ? JSON.parse(P) : (P || {}); }
  function area(r) { var s = 0; for (var i = 0; i < r.length; i++) { var p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; }
  function count(rise, maxRiser) { return Math.max(2, Math.ceil(rise / maxRiser - 1e-9)); }
  function defaultsOf(ref) {
    var D = (ref && ref.defaults) || ref || {}, out = {};
    Object.keys(KEYS).forEach(function (k) { var m = D[KEYS[k]]; if (m && +m.value > 0) out[k] = +m.value; });
    return out;
  }
  function parse(text) {
    var t = String(text == null ? '' : text).trim().toLowerCase().replace(/,/g, '.'), m = /^([\d.]+)\s*[x*×]\s*([\d.]+)(?:\s*[x*×]\s*([\d.]+))?$/.exec(t);
    if (!t) return null;   // nothing typed: the table's values
    if (!m || !(+m[1] > 0 && +m[2] > 0) || (m[3] != null && !(+m[3] > 0))) return { reason: 'value-out-of-range', why: '"' + text + '" is not a stair type: 0.2x0.25 (highest riser x tread) or 0.2x0.25x0.9 (+ width), in metres' };
    var o = { max_riser: +m[1], going: +m[2], name: 'Stair ' + Math.round(+m[1] * 1000) + ' riser ' + Math.round(+m[2] * 1000) + ' tread' };
    if (m[3] != null) { o.width = +m[3]; o.name += ' ' + Math.round(+m[3] * 1000) + ' wide'; }
    return o;
  }
  function checkStair(P0) {
    var P = par(P0), bad = ['max_riser', 'going', 'width', 'waist'].filter(function (k) { return !(+P[k] > 0); });
    if (!P.at || !isFinite(P.at[0]) || !isFinite(P.at[1])) return { reason: 'no-target', why: 'click where the foot of the stair stands' };
    if (!P.dir || !(Math.hypot(P.dir[0], P.dir[1]) > 0.5)) return { reason: 'no-direction', why: 'the second click gives the direction: it is on the foot' };
    if (!(+P.height > 1e-9)) return { reason: 'no-rise', why: 'the stair has no level above to rise to' };
    if (bad.length) return { reason: 'value-out-of-range', why: bad.join(', ') + ' must be above 0' };
    var n = count(+P.height, +P.max_riser), r = +P.height / n, run = (n - 1) * +P.going, s0 = +P.waist * Math.hypot(+P.going, r) / r;
    if (!(s0 < run - 1e-9)) return { reason: 'value-out-of-range', why: 'the under-step thickness ' + P.waist + ' m is too great for a flight of ' + n + ' risers: its underside would not reach the floor' };
    return null;
  }
  function stair(P0) {
    var P = par(P0), l = Math.hypot(P.dir[0], P.dir[1]), ux = P.dir[0] / l, uy = P.dir[1] / l, H = +P.height, g = +P.going, w = +P.width, n = count(H, +P.max_riser), r = H / n, run = (n - 1) * g;
    var zr = (n - 1) * r, v = +P.waist * Math.sqrt(1 + (r / g) * (r / g)), s0 = v * g / r, prof = [[0, 0], [s0, 0], [run, zr - v], [run, zr]], i;
    for (i = n - 1; i >= 1; i--) { if (i < n - 1) prof.push([i * g, i * r]); prof.push([(i - 1) * g, i * r]); }
    var z0 = (P.base && +P.base.z) || 0, lx = -uy, ly = ux, ax = P.at[0] + lx * w / 2, ay = P.at[1] + ly * w / 2, A = area(prof);
    var at = function (s, side) { return [P.at[0] + ux * s + lx * side * w / 2, P.at[1] + uy * s + ly * side * w / 2]; };
    return { n: n, riser: r, going: g, run: run, width: w, profile: prof, rings: [prof.map(function (p) { return [ax + ux * p[0], ay + uy * p[0], p[1]]; })], vec: [-lx * w, -ly * w, 0],
      z0: z0, zTop: z0 + zr, top: z0 + H, footprint: [at(0, -1), at(run, -1), at(run, 1), at(0, 1)], along: [ux, uy], across: [lx, ly], area: A, volume: A * w };
  }
  // ── hole(P, moves): the opening the flight needs in the floor above (SPEC_STAIRS.md §3a — Witness: W-STAIR-HOLE): its plan, run x width, carried through the
  //   stair's own motions in order → {c1: [x, y], c2: [x, y], yaw?} (a box, turned `yaw` about its own plan centre; no yaw on a quarter turn) | null: no longer a rectangle
  //   moves = {dx, dy} | {turn: radians, about the plan's own box centre, the worker's rule} | {mirror: {p, u}} | {stretch: {n, f, t}} (along n, from the low edge)
  function plan(P0, moves) {
    var Q = stair(P0).footprint.map(function (p) { return [p[0], p[1]]; });
    var each = function (fn) { Q = Q.map(fn); }, span = function (k) { var a = Q.map(function (p) { return p[k]; }); return (Math.min.apply(null, a) + Math.max.apply(null, a)) / 2; };
    (moves || []).forEach(function (m) {
      if (m.turn != null) { var c = Math.cos(m.turn), s = Math.sin(m.turn), cx = span(0), cy = span(1); each(function (p) { var x = p[0] - cx, y = p[1] - cy; return [cx + c * x - s * y, cy + s * x + c * y]; }); }
      else if (m.mirror) { var q = m.mirror.p, l = Math.hypot(m.mirror.u[0], m.mirror.u[1]), ux = m.mirror.u[0] / l, uy = m.mirror.u[1] / l; each(function (p) { var x = p[0] - q[0], y = p[1] - q[1], d = 2 * (x * ux + y * uy); return [q[0] + d * ux - x, q[1] + d * uy - y]; }); }
      else if (m.stretch) { var n = m.stretch.n, f = m.stretch.f, lo = Math.min.apply(null, Q.map(function (p) { return p[0] * n[0] + p[1] * n[1]; })); each(function (p) { var a = (f - 1) * (p[0] * n[0] + p[1] * n[1] - lo) + m.stretch.t; return [p[0] + a * n[0], p[1] + a * n[1]]; }); }
      else each(function (p) { return [p[0] + m.dx, p[1] + m.dy]; });
    });
    return Q;
  }
  function hole(P0, moves) {
    var Q = plan(P0, moves), ex = Q[1][0] - Q[0][0], ey = Q[1][1] - Q[0][1], wx = Q[3][0] - Q[0][0], wy = Q[3][1] - Q[0][1], L = Math.hypot(ex, ey), W = Math.hypot(wx, wy);
    if (!(L > 1e-9 && W > 1e-9) || Math.abs(ex * wx + ey * wy) > 1e-6 * L * W) return null;
    var yaw = Math.atan2(ey, ex), quarter = Math.round(yaw / (Math.PI / 2)), square = Math.abs(yaw - quarter * Math.PI / 2) < 1e-7, mx = (Q[0][0] + Q[2][0]) / 2, my = (Q[0][1] + Q[2][1]) / 2;
    var hx = (square && quarter % 2 ? W : L) / 2, hy = (square && quarter % 2 ? L : W) / 2, out = { c1: [mx - hx, my - hy], c2: [mx + hx, my + hy] };
    if (!square) out.yaw = yaw;
    return out;
  }
  /** The stair where it stands after its motions (their dz with them): stair(P) with its plan and heights moved, as fit() reads it (SPEC_REVIT_LENS.md §11.1). */
  function stood(P0, moves) {
    var S = stair(P0), Q = plan(P0, moves), dz = (moves || []).reduce(function (a, m) { return a + (m.dz || 0); }, 0), e = [Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]], w = [Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]], L = Math.hypot(e[0], e[1]), W = Math.hypot(w[0], w[1]);
    return Object.assign(S, { footprint: Q, along: [e[0] / L, e[1] / L], across: [w[0] / W, w[1] / W], run: L, width: W, z0: S.z0 + dz, zTop: S.zTop + dz, top: S.top + dz });
  }
  // ── fit(S, parts): decision 6 of SPEC_STAIRS.md, "placed and flagged". A PURE check: it changes nothing and stops nothing. ──
  //   S = stair(P) · parts = [{fid, kind: 'wall' | 'floor' | 'ceiling', pos (flat world x, y, z), idx (triangle indices, or null: every three points)}]
  //   → {through: [fid of each wall the flight passes through], footOff, topOff, covered (a floor of the level above, or a ceiling between the levels, lies over the flight), over: [{fid, z, word}] (each such floor or ceiling), walls, floorsBelow, floorsAbove, ceilings}
  //   through: a wall that shares height with the flight and whose plan overlaps the flight's plan drawn IN by SKIN (standing against a wall is not through it).
  //   footOff: a corner of the flight's plan has no floor under it · topOff: the place stepped onto (half a tread past the top) has no floor.
  //   A floor counts for a level when its top is within FLOOR_UNDER below that level and FLOOR_OVER above it.
  var SKIN = 0.02, FLOOR_UNDER = 0.5, FLOOR_OVER = 0.05, Z_SHARE = 0.05;
  function overlap(A, B) {   // two convex plan polygons: do their insides meet (separating axis)
    var polys = [A, B];
    for (var k = 0; k < 2; k++) for (var i = 0; i < polys[k].length; i++) {
      var p = polys[k][i], q = polys[k][(i + 1) % polys[k].length], nx = q[1] - p[1], ny = p[0] - q[0], a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      if (!nx && !ny) continue;
      A.forEach(function (v) { var d = v[0] * nx + v[1] * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); });
      B.forEach(function (v) { var d = v[0] * nx + v[1] * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); });
      if (a1 <= b0 + 1e-9 || b1 <= a0 + 1e-9) return false;
    }
    return true;
  }
  function inTri(p, a, b, c) { var d = function (u, v, w) { return (u[0] - w[0]) * (v[1] - w[1]) - (v[0] - w[0]) * (u[1] - w[1]); }, x = d(p, a, b), y = d(p, b, c), z = d(p, c, a); return !((x < -1e-9 || y < -1e-9 || z < -1e-9) && (x > 1e-9 || y > 1e-9 || z > 1e-9)); }
  function tris(part, each) {
    var v = part.pos, ix = part.idx, n = ix ? ix.length : v.length / 3, at = function (k) { var j = 3 * (ix ? ix[k] : k); return [v[j], v[j + 1], v[j + 2]]; };
    for (var i = 0; i + 2 < n; i += 3) { var a = at(i), b = at(i + 1), c = at(i + 2); if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) < 1e-9) continue; if (each(a, b, c) === true) return true; }
    return false;
  }
  function zOf(part) { var lo = Infinity, hi = -Infinity; for (var i = 2; i < part.pos.length; i += 3) { lo = Math.min(lo, part.pos[i]); hi = Math.max(hi, part.pos[i]); } return [lo, hi]; }
  function fit(S, parts) {
    var u = S.along, l = S.across, mid = [(S.footprint[0][0] + S.footprint[3][0]) / 2, (S.footprint[0][1] + S.footprint[3][1]) / 2], h = S.width / 2;
    var pt = function (s, side) { return [mid[0] + u[0] * s + l[0] * side, mid[1] + u[1] * s + l[1] * side]; };
    var inner = [pt(SKIN, -h + SKIN), pt(S.run - SKIN, -h + SKIN), pt(S.run - SKIN, h - SKIN), pt(SKIN, h - SKIN)], land = S.run + S.going / 2;
    var out = { through: [], footOff: false, topOff: false, covered: false, over: [], walls: 0, floorsBelow: 0, floorsAbove: 0, ceilings: 0 }, below = [], above = [], ceil = [];
    (parts || []).forEach(function (p) {
      var z = zOf(p);
      if (p.kind === 'wall') { out.walls++; if (z[0] < S.zTop - Z_SHARE && z[1] > S.z0 + Z_SHARE && tris(p, function (a, b, c) { return overlap(inner, [a, b, c]); })) out.through.push(p.fid); }
      else if (p.kind === 'floor') { if (z[1] >= S.z0 - FLOOR_UNDER && z[1] <= S.z0 + FLOOR_OVER) below.push(p); if (z[1] >= S.top - FLOOR_UNDER && z[1] <= S.top + FLOOR_OVER) above.push(p); }
      else if (p.kind === 'ceiling') { if (z[0] > S.z0 + FLOOR_OVER && z[1] <= S.top + FLOOR_OVER) ceil.push(p); }   // §3c: between the two levels; never a floor to stand or arrive on
    });
    var over = function (F, q) { return F.some(function (p) { return tris(p, function (a, b, c) { return inTri(q, a, b, c); }); }); };
    out.floorsBelow = below.length; out.floorsAbove = above.length;
    out.footOff = !inner.every(function (q) { return over(below, q); });
    out.topOff = ![pt(land, -h + SKIN), pt(land, h - SKIN)].every(function (q) { return over(above, q); });
    var lies = function (p) { return tris(p, function (a, b, c) { return overlap(inner, [a, b, c]); }); };
    out.ceilings = ceil.length;
    out.over = above.filter(lies).map(function (p) { return { fid: p.fid, z: zOf(p), word: 'floor' }; })   // decision 3: these need the opening
      .concat(ceil.filter(lies).map(function (p) { var z = zOf(p); return { fid: p.fid, z: z, word: z[1] < S.top - FLOOR_OVER ? 'ceiling' : 'floor finish' }; }));   // §3c
    out.covered = out.over.length > 0;
    return out;
  }
  // SPEC_STAIRS.md §3b — Witness: W-STAIR-REPORT. What fit() does not read (it reads walls and floors only): the report carries it, so a short list of flags is not read as an all-clear.
  var NOT_CHECKED = ['Headroom over the flight', 'Columns, beams, furniture and services the flight may pass through', 'Another stair in the same place', 'Rails'];
  // flags(F, name): what fit() found, as rows {id, label, fids?}. name(fid) = the element in words (the tool's _elName); without it, its number.
  function flags(F, name) {
    var nm = name || function (f) { return '#' + f; }, out = [];
    if (F.through.length) out.push({ id: 'through-wall', fids: F.through.slice(), label: 'it passes through wall' + (F.through.length > 1 ? 's ' : ' ') + F.through.map(nm).join(', ') });
    if (F.footOff) out.push({ id: 'foot-off-floor', label: F.floorsBelow ? 'part of it stands off the floor of its level' : 'there is no floor under it on its level' });
    if (F.topOff) out.push({ id: 'top-off-floor', label: F.floorsAbove ? 'its top arrives where the level above has no floor' : 'the level above has no floor to arrive on' });
    ['floor', 'ceiling', 'floor finish'].forEach(function (w) {   // §3c: a ceiling is said as a ceiling
      var L = F.over.filter(function (q) { return (q.word || 'floor') === w; }); if (!L.length) return;
      out.push({ id: w.replace(' ', '-') + '-over-it', fids: L.map(function (q) { return q.fid; }), label: w + ' ' + L.map(function (q) { return nm(q.fid); }).join(', ') + ' above lies over it' + (L.some(function (q) { return !q.cuttable; }) ? ' and cannot be cut here (it is not a plain box)' : ': no opening is cut in it') });
    });
    return out;
  }
  return { fit: fit, flags: flags, NOT_CHECKED: NOT_CHECKED, hole: hole, stood: stood, KEYS: KEYS, count: count, parse: parse, checkStair: checkStair, stair: stair, defaultsOf: defaultsOf, area: area };
});
