// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// joint_walk.js: finds the joints a tray, conduit, pipe or duct model does not state, by walking its OPEN ENDS.
// Spec: bim-compiler prompts/datacentre_cabling.md §B2. Witness: common/tests/witness_joint_walk.js.
//
// A model states which end joins which (IfcRelConnectsPorts); an end in no such statement is open. Each open end is visited once
// and the walker says what it did with it. Two ends join when
//   touch     they stand at one point
//   straight  they face each other along one line
//   bend      their axes meet at a point in front of both
//   overlap   they face each other along one line but were pushed into each other, no more than OVERLAP_M
// and each is the other's best; a second candidate nearly as near is a tie, and a tie is refused. An end that meets no other end may
//   side      run into the long face of a straight part: a branch. Only within SIDE_REACH_M, far less than the ends' reach
// Every joint found is a PROPOSAL (inferred: true) with its rule and distance. Nothing is written, no gap is bridged beyond the reach.
//
// Metres. Pure: no page, no database. steps[] is the walk in order, what a screen plays.
(function (root) {
  'use strict';

  var TOUCH_M = 0.002;     // ends at one point
  var LINE_M = 0.010;      // how far off one line (straight) or off one crossing point (bend) two ends may be
  var OVERLAP_M = 0.2;     // beyond it an overlap is no longer clearly meant (§B2 RESULT 2)
  var TIE_RATIO = 1.2;     // the second best must be this much farther, or it is a tie
  var TIE_M = 0.001;
  var DEFAULT_REACH_M = 1.0;
  var SIDE_REACH_M = 0.02; // a branch touches: farther off, a side is met by mere chance as often as by design (§B2 RESULT)

  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function along(p, o, t) { return [p[0] + o[0] * t, p[1] + o[1] * t, p[2] + o[2] * t]; }
  function len(a) { return Math.sqrt(dot(a, a)); }

  // what two open ends are to each other: {rule, distance_m, at} or null
  function fitEnds(a, b, reach) {
    var v = sub(b.p, a.p), r = len(v), c = dot(a.o, b.o);
    if (r < TOUCH_M) return { rule: 'touch', distance_m: r, at: a.p };
    if (c < -0.999) {
      var ahead = dot(v, a.o);
      if (ahead > reach || ahead < -OVERLAP_M || len(sub(v, [a.o[0] * ahead, a.o[1] * ahead, a.o[2] * ahead])) >= LINE_M) return null;
      if (ahead <= 0) return { rule: 'overlap', distance_m: -ahead, at: along(a.p, a.o, ahead / 2) };
      return { rule: 'straight', distance_m: ahead, at: along(a.p, a.o, ahead / 2) };
    }
    if (Math.abs(c) >= 0.95) return null;
    var va = dot(v, a.o), vb = dot(v, b.o), den = 1 - c * c;
    var s = (va - c * vb) / den, t = (c * va - vb) / den;     // nearest points of the two axes
    if (!(s > -LINE_M && s <= reach && t > -LINE_M && t <= reach)) return null;      // an end may stand on the crossing point itself
    var pa = along(a.p, a.o, s), pb = along(b.p, b.o, t);
    return len(sub(pa, pb)) < LINE_M ? { rule: 'bend', distance_m: Math.max(0, s) + Math.max(0, t), at: pa } : null;
  }

  // where an end, going forward, enters the long face of a straight part (ax[2] = along the run): {rule, distance_m, at} or null
  function fitSide(e, box, reach) {
    if (Math.abs(dot(e.o, box.ax[2])) > 0.3) return null;     // goes along the run, not into it
    var d = sub(e.p, box.c), tIn = -Infinity, tOut = Infinity, face = -1;
    for (var k = 0; k < 3; k++) {
      var pk = dot(d, box.ax[k]), ok = dot(e.o, box.ax[k]), h = box.h[k] + (k < 2 ? LINE_M : 0);
      if (Math.abs(ok) < 1e-9) { if (Math.abs(pk) > h) return null; continue; }
      var t1 = (-h - pk) / ok, t2 = (h - pk) / ok;
      if (t1 > t2) { var x = t1; t1 = t2; t2 = x; }
      if (t1 > tIn) { tIn = t1; face = k; }
      if (t2 < tOut) tOut = t2;
    }
    if (tIn > tOut || tOut < 0 || face === 2 || tIn > reach) return null;
    var go = Math.max(0, tIn);                                // standing in the part already is 0
    return { rule: 'side', distance_m: go, at: along(e.p, e.o, go) };
  }

  function pieces(parts, edges) {
    var up = {}, size = {}, n = 0, largest = 0;
    parts.forEach(function (p) { up[p] = p; });
    function find(x) { while (up[x] !== x) { up[x] = up[up[x]]; x = up[x]; } return x; }
    edges.forEach(function (e) { up[find(e[0])] = find(e[1]); });
    parts.forEach(function (p) { var r = find(p); if (!size[r]) { size[r] = 0; n++; } size[r]++; if (size[r] > largest) largest = size[r]; });
    return { count: n, largest: largest };
  }

  // cells of side `cell`; near() gives what lies in the 27 cells round a point
  function grid(cell) {
    var m = new Map();
    function k(x, y, z) { return x + ',' + y + ',' + z; }
    function c(v) { return Math.floor(v / cell); }
    return {
      add: function (p, item) { var key = k(c(p[0]), c(p[1]), c(p[2])), l = m.get(key); if (l) l.push(item); else m.set(key, [item]); },
      addBox: function (lo, hi, item) {
        for (var x = c(lo[0]); x <= c(hi[0]); x++) for (var y = c(lo[1]); y <= c(hi[1]); y++) for (var z = c(lo[2]); z <= c(hi[2]); z++) {
          var key = k(x, y, z), l = m.get(key); if (l) l.push(item); else m.set(key, [item]);
        }
      },
      near: function (p) {
        var out = [], x = c(p[0]), y = c(p[1]), z = c(p[2]);
        for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) for (var l = -1; l <= 1; l++) { var g = m.get(k(x + i, y + j, z + l)); if (g) out = out.concat(g); }
        return out;
      }
    };
  }

  function pick(found) {
    if (!found.length) return null;
    found.sort(function (a, b) { return a.distance_m - b.distance_m; });
    if (found.length > 1 && found[1].distance_m < TIE_RATIO * found[0].distance_m + TIE_M) return { tie: true, rule: found[0].rule, distance_m: found[0].distance_m };
    return found[0];
  }

  function walk(model, opts) {
    var reach = (opts && opts.reach_m !== undefined) ? opts.reach_m : DEFAULT_REACH_M, useSide = !(opts && opts.side === false);
    var sideReach = (opts && opts.side_reach_m !== undefined) ? opts.side_reach_m : SIDE_REACH_M;
    var ends = model.ends || [], joints = model.joints || [], sides = model.sides || [];
    var byId = new Map(), stated = new Set(), partSet = new Set();
    ends.forEach(function (e) { byId.set(e.id, e); partSet.add(e.part); });
    var edges = [];
    joints.forEach(function (j) { var a = byId.get(j[0]), b = byId.get(j[1]); if (a && b) { stated.add(a.id); stated.add(b.id); edges.push([a.part, b.part]); } });
    var open = ends.filter(function (e) { return !stated.has(e.id); });
    var parts = Array.from(partSet), before = pieces(parts, edges);

    var g = grid(Math.max(2 * reach, OVERLAP_M)); open.forEach(function (e) { g.add(e.p, e); });
    var best = new Map();
    open.forEach(function (e) {
      var found = [];
      g.near(e.p).forEach(function (q) {
        if (q.part === e.part) return;
        var f = fitEnds(e, q, reach); if (f) { f.to = q.id; f.part = q.part; found.push(f); }
      });
      var b = pick(found); if (b) best.set(e.id, b);
    });

    var gs = null;
    if (useSide && sides.length) {
      gs = grid(Math.max(2 * sideReach, 1));
      sides.forEach(function (s) {
        var r = [0, 1, 2].map(function (i) { return Math.abs(s.ax[0][i]) * s.h[0] + Math.abs(s.ax[1][i]) * s.h[1] + Math.abs(s.ax[2][i]) * s.h[2]; });
        gs.addBox(sub(s.c, r), [s.c[0] + r[0], s.c[1] + r[1], s.c[2] + r[2]], s);
      });
    }
    var steps = [], joined = [], left = [], done = new Set();
    open.forEach(function (e) {
      if (done.has(e.id)) return;
      var b = best.get(e.id), step;
      if (b && !b.tie) {
        var back = best.get(b.to);
        if (back && back.to === e.id) {
          done.add(b.to);
          step = { end: e.id, rule: b.rule, to: b.to, part: b.part, distance_m: b.distance_m, at: b.at };
        } else step = { end: e.id, rule: 'not_mutual', distance_m: b.distance_m };
      } else if (b) step = { end: e.id, rule: 'tie', distance_m: b.distance_m };
      else {
        var hit = null;
        if (gs) {
          var seen = new Set(), found = [];
          gs.near(e.p).forEach(function (s) {
            if (s.part === e.part || seen.has(s.part)) return;
            seen.add(s.part);
            var f = fitSide(e, s, sideReach); if (f) { f.part = s.part; found.push(f); }
          });
          hit = pick(found);
        }
        if (hit && !hit.tie) step = { end: e.id, rule: 'side', to: null, part: hit.part, distance_m: hit.distance_m, at: hit.at };
        else step = { end: e.id, rule: hit ? 'tie' : 'none', distance_m: hit ? hit.distance_m : null };
      }
      done.add(e.id); steps.push(step);
      if (step.part !== undefined) { step.inferred = true; joined.push(step); edges.push([e.part, step.part]); }
      else left.push({ end: e.id, why: step.rule });
    });
    return { reach_m: reach, side_reach_m: sideReach, open: open.length, steps: steps, joined: joined, left: left, before: before, after: pieces(parts, edges),
      verdict: open.length ? 'WALKED' : 'INCONCLUSIVE' };
  }

  var API = { walk: walk, fitEnds: fitEnds, fitSide: fitSide, DEFAULT_REACH_M: DEFAULT_REACH_M, SIDE_REACH_M: SIDE_REACH_M, OVERLAP_M: OVERLAP_M };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.JointWalk = API;
})(typeof window !== 'undefined' ? window : this);
