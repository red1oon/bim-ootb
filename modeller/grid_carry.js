// SPDX-License-Identifier: MIT
// grid_carry.js — §GRID-CARRY (prompts/SPEC_MOVE_GRID.md §3 — Witness: W-GRID-CARRY): the ONE owner of "a grid line moves by d: what does each element do".
// Read the log after every run. Pure: no DOM, no op-log, no THREE. Metres.
//   plan(elements, lines, id, d)  → {commands: [{guid, action: 'TRANSLATE'|'SCALE', axis, delta | newScale, translateDelta, edge}], refused: [{guid, reason}], counts}
//     element  {guid, box: [x0, x1, y0, y1, z0, z1], cls, turned}   turned = its box is not its shape in plan (oblique yaw, tilt): it can move, never stretch
//     line     {id, axis: 'x'|'y', pos, lo, hi}                     lo / hi = its reach along itself (absent: endless)
//   stand(furniture, elements) + follow(sets, commands, lines, id, d)   §8: furniture goes whole with the wall it stands against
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
  // §8 furniture (Witness: W-GRID-FURNITURE). across(b, a): the box is seen across axis a (its thickness lies along it, THIN at most: the box of a slanting wall is wide both ways and is no place to stand against), as a wall that a line on that axis moves whole.
  var TOGETHER = 0.3, HOLD = 1.5, THIN = 1, HOLDS = /^Ifc(Wall|Column)/;
  function gap(p, q) { return Math.max(q[0] - p[1], p[0] - q[1], q[2] - p[3], p[2] - q[3]); }
  function level(p, q) { return Math.min(p[5], q[5]) - Math.max(p[4], q[4]); }
  function across(b, a) { return b[a + 1] - b[a] <= THIN && b[a + 1] - b[a] <= b[(a + 2) % 4 + 1] - b[(a + 2) % 4]; }
  // stand(furniture, elements) → sets [{of: [pieces], hold: {x: guid|null, y: guid|null}}]: which pieces stand together, and the wall or column each set stands against, on each axis.
  function stand(furniture, elements) {
    var up = furniture.map(function (_, i) { return i; }), root = function (i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, by = {}, H = elements.filter(function (e) { return HOLDS.test(e.cls || '') && !e.turned; });
    furniture.forEach(function (f, i) { for (var j = 0; j < i; j++) { var g = gap(f.box, furniture[j].box), l = level(f.box, furniture[j].box); if ((l > 0 && g <= TOGETHER) || (l > -0.05 && g < 0)) up[root(i)] = root(j); } });
    furniture.forEach(function (f, i) { (by[root(i)] = by[root(i)] || []).push(f); });
    return Object.keys(by).map(function (r) { var S = { of: by[r], hold: { x: null, y: null } };
      ['x', 'y'].forEach(function (ax, n) { var bd = HOLD; S.of.forEach(function (f) { H.forEach(function (e) { if (level(f.box, e.box) <= 0.05 || !across(e.box, 2 * n)) return; var g = Math.max(0, gap(f.box, e.box)); if (g < bd) { bd = g; S.hold[ax] = e.guid; } }); }); });
      return S; });
  }
  // follow(sets, commands, lines, id, d) → the furniture's own commands for the plan's: each set whole, with its hold; in open floor with the nearest line that passes it; across two lines or more it stays.
  function follow(sets, commands, lines, id, d) {
    var L = lines.find(function (l) { return l.id === id; }), out = []; if (!L || Math.abs(d) < 1e-3) return out;
    var a = L.axis === 'x' ? 0 : 2, o = L.axis === 'x' ? 2 : 0, went = {}; commands.forEach(function (c) { if (c.axis === L.axis && c.action === 'TRANSLATE') went[c.guid] = c.delta; });
    sets.forEach(function (S) { var h = S.hold[L.axis], s = 0, b = [Infinity, -Infinity, Infinity, -Infinity], best = null, bd = Infinity, over = 0;
      S.of.forEach(function (f) { for (var k = 0; k < 4; k += 2) { b[k] = Math.min(b[k], f.box[k]); b[k + 1] = Math.max(b[k + 1], f.box[k + 1]); } });
      lines.forEach(function (l) { if (l.axis !== L.axis || (l.lo != null && b[o + 1] < l.lo - REACH) || (l.hi != null && b[o] > l.hi + REACH)) return;
        if (l.pos > b[a] && l.pos < b[a + 1]) over++; var q = Math.abs((b[a] + b[a + 1]) / 2 - l.pos); if (q < bd) { bd = q; best = l; } });
      if (over > 1) return;   // it stands in several bays (a 25 m counter): it cannot go with one of them and stay whole
      s = h != null ? went[h] || 0 : best === L ? d : 0;
      if (s) S.of.forEach(function (f) { out.push({ guid: f.guid, action: 'TRANSLATE', axis: L.axis, delta: s }); }); });
    return out;
  }
  return { plan: plan, runs: runs, stand: stand, follow: follow, REACH: REACH, MIN_LEFT: MIN_LEFT };
});
