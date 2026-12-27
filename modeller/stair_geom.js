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
  return { KEYS: KEYS, count: count, parse: parse, checkStair: checkStair, stair: stair, defaultsOf: defaultsOf, area: area };
});
