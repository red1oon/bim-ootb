// SPDX-License-Identifier: MIT
// grid_carry.js — §GRID-CARRY (prompts/SPEC_MOVE_GRID.md §3 — Witness: W-GRID-CARRY): the ONE owner of "a grid line moves by d: what does each element do".
// Read the log after every run. Pure: no DOM, no op-log, no THREE. Metres.
//   plan(elements, lines, id, d)  → {commands: [{guid, action: 'TRANSLATE'|'SCALE', axis, delta | newScale, translateDelta, edge}], refused: [{guid, reason}], counts}
//     element  {guid, box: [x0, x1, y0, y1, z0, z1], cls, turned}   turned = its box is not its shape in plan (oblique yaw, tilt): it can move, never stretch
//     line     {id, axis: 'x'|'y', pos, lo, hi}                     lo / hi = its reach along itself (absent: endless)
//   runs(elements)  marks short pieces joined to each other (a lattice of bars, the parts of a connection) with ONE box, `run`: they are asked as one element and answer together, each keeping
//                   its place in it. Called once per drag; plan() reads e.run where it is set.
// THE RULE: an element is held by its ENDS, each end by the line it stands on. Both ends on the moved line: it moves whole. One end: that end moves, the other stays, so a member gets longer or
// shorter and keeps its section. No end: it does not move. What is not a member along the axis (a column, a pad, a wall seen across) is held by its centre and never stretches.
// An end stands on the nearest line within REACH of it or of the face of the column on that line; beyond the outermost line there is no other, so the end is that line's however far it overhangs.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.GridCarry = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var REACH = 0.5, MIN_LEFT = 0.1, EPS = 1e-6, FLAT = /^Ifc(Slab|Roof|Covering|Plate)/, POINT = /^IfcColumn/;   // REACH: the engine's ATTACH_TOL
  function runs(elements) {
    var S = elements.filter(function (e) { return !e.turned && /^Ifc(Beam|Member|Plate)/.test(e.cls || '') && Math.max(e.box[1] - e.box[0], e.box[3] - e.box[2], e.box[5] - e.box[4]) <= 2 * REACH; }), up = S.map(function (_, i) { return i; }), cell = {}, JOIN = 0.02;
    var root = function (i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, touch = function (p, q) { return p[0] <= q[1] + JOIN && q[0] <= p[1] + JOIN && p[2] <= q[3] + JOIN && q[2] <= p[3] + JOIN && p[4] <= q[5] + JOIN && q[4] <= p[5] + JOIN; };
    S.forEach(function (e, i) { var b = e.box; for (var x = Math.floor(b[0] - JOIN); x <= Math.floor(b[1] + JOIN); x++) for (var y = Math.floor(b[2] - JOIN); y <= Math.floor(b[3] + JOIN); y++) { var k = x + ',' + y, C = cell[k] = cell[k] || []; C.forEach(function (j) { if (root(j) !== root(i) && touch(b, S[j].box)) up[root(j)] = root(i); }); C.push(i); } });
    var U = {}; S.forEach(function (e, i) { var r = root(i), u = U[r]; if (!u) { U[r] = { n: 1, box: e.box.slice() }; return; } u.n++; for (var k = 0; k < 6; k += 2) { u.box[k] = Math.min(u.box[k], e.box[k]); u.box[k + 1] = Math.max(u.box[k + 1], e.box[k + 1]); } });
    var n = 0; S.forEach(function (e, i) { var u = U[root(i)]; if (u.n > 1) { e.run = u.box; n++; } }); return n;
  }
  // the lines that pass by an element, in order across, with the face of the columns standing on each (band)
  function plan(elements, lines, id, d) {
    var L = lines.find(function (l) { return l.id === id; }), out = { commands: [], refused: [], moved: 0, stretched: 0 }; if (!L || Math.abs(d) < 1e-3) return out;
    var a = L.axis === 'x' ? 0 : 2, o = L.axis === 'x' ? 2 : 0, fam = lines.filter(function (l) { return l.axis === L.axis; }).sort(function (p, q) { return p.pos - q.pos; });
    var by = function (l, b) { return (l.lo == null || b[o + 1] >= l.lo - REACH) && (l.hi == null || b[o] <= l.hi + REACH); }, band = {};
    elements.forEach(function (e) { if (!POINT.test(e.cls || '')) return; var c = (e.box[a] + e.box[a + 1]) / 2, h = (e.box[a + 1] - e.box[a]) / 2; fam.forEach(function (l) { if (Math.abs(c - l.pos) <= REACH && by(l, e.box)) band[l.id] = Math.max(band[l.id] || 0, h + Math.abs(c - l.pos)); }); });
    elements.forEach(function (e) {
      var b = e.run || e.box, lo = b[a], hi = b[a + 1], len = hi - lo, wide = b[o + 1] - b[o], near = fam.filter(function (l) { return by(l, b); }); if (near.indexOf(L) < 0) return;
      var own = function (v) {   // the line an end stands on
        var best = null, bd = Infinity; near.forEach(function (l) { var q = Math.abs(v - l.pos); if (q < bd) { bd = q; best = l; } });
        if (bd <= Math.max(REACH, band[best.id] || 0) + EPS || (best === near[0] && v < best.pos) || (best === near[near.length - 1] && v > best.pos)) return best; return null; };
      var member = !e.turned && !POINT.test(e.cls || '') && (FLAT.test(e.cls || '') ? len > 2 * REACH : len > 2 * wide), move = { guid: e.guid, action: 'TRANSLATE', axis: L.axis, delta: d };
      if (!member) { var m = own((lo + hi) / 2); if (m === L && Math.abs((lo + hi) / 2 - L.pos) <= REACH + EPS) { out.commands.push(move); out.moved++; } return; }
      var l0 = own(lo) === L, l1 = own(hi) === L; if (!l0 && !l1) return;
      if (l0 && l1) { out.commands.push(move); out.moved++; return; }
      var now = len + (l1 ? d : -d); if (now < MIN_LEFT && len <= 2 * REACH) { out.commands.push(move); out.moved++; return; }   // a short piece beside the line: it goes along whole
      if (now < MIN_LEFT) { out.refused.push({ guid: e.guid, reason: 'nothing-left', len: len }); return; }
      var f = now / len, at = e.box[a] - lo;   // a piece of a run keeps its place in it
      out.commands.push({ guid: e.guid, action: 'SCALE', axis: L.axis, newScale: f, translateDelta: (l0 ? d : 0) + at * (f - 1), edge: l0 ? 'near' : 'far' }); out.stretched++;
    });
    return out;
  }
  return { plan: plan, runs: runs, REACH: REACH, MIN_LEFT: MIN_LEFT };
});
