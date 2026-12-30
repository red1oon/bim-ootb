// SPDX-License-Identifier: MIT
// grid_carry.js — §GRID-CARRY (prompts/SPEC_MOVE_GRID.md §3 — Witness: W-GRID-CARRY): the ONE owner of "a grid line moves by d: what does each element do".
// Read the log after every run. Pure: no DOM, no op-log, no THREE. Metres.
//   plan(elements, lines, id, d)  → {commands: [{guid, action: 'TRANSLATE'|'SCALE', axis, delta | newScale, translateDelta, edge}], refused: [{guid, reason}], counts}
//     element  {guid, box: [x0, x1, y0, y1, z0, z1], cls, turned}   turned = its box is not its shape in plan (oblique yaw, tilt): it can move, never stretch
//     line     {id, axis: 'x'|'y', pos, lo, hi}                     lo / hi = its reach along itself (absent: endless)
//   stand(furniture, elements) + follow(sets, commands, lines, id, d)   §8: furniture goes whole with the wall it stands against
//   along(elements, lines, id, d)   §12: the same rule for a line turned or slanted against the page: line {id, n: [nx, ny], pos, lo, hi}, pos along its unit normal n, lo / hi along [-ny, nx]; element
//                   + pts (its points, x y z x y z …). Commands carry axis 'n' and n: the same TRANSLATE / SCALE, measured along n.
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
  var REACH = 0.5, MIN_LEFT = 0.1, EPS = 1e-6, FLAT = /^Ifc(Slab|Roof|Covering|Plate)/, POINT = /^IfcColumn/;   // REACH: the old engine's ATTACH_TOL
  var EDGE_TOL = 0.1, YAW_TOL = 0.01;   // metres: how near an end counts as on a line (bay_add.js, the block shift) · radians (~0.57 degrees): how far off square before a box is not its shape
  // The two guards of an element that is turned (SPEC_MOVE_GRID.md §14.3: moved here, unchanged, from the old engine; their users are the grid move, the item drag and the slide).
  // _isObliqueYaw: yaw is stated and further than YAW_TOL from every multiple of 90 degrees: the world box's sides are then not the element's own.
  function _isObliqueYaw(yawRad) {
    if (yawRad === undefined || yawRad === null) return false;
    var m = yawRad % (Math.PI / 2);
    if (m < 0) m += Math.PI / 2;
    return Math.min(m, Math.PI / 2 - m) > YAW_TOL;
  }
  // _hasTilt: a tilt about X or Y beyond YAW_TOL of ZERO (not of a multiple of 90 degrees: a tilt of 90 lays the element down, and its box is another's).
  function _hasTilt(tiltXRad, tiltYRad) {
    var tx = (typeof tiltXRad === 'number' && isFinite(tiltXRad)) ? Math.abs(tiltXRad) : 0;
    var ty = (typeof tiltYRad === 'number' && isFinite(tiltYRad)) ? Math.abs(tiltYRad) : 0;
    return tx > YAW_TOL || ty > YAW_TOL;
  }
  function runs(elements) {
    var S = elements.filter(function (e) { return !e.turned && /^Ifc(Beam|Member|Plate)/.test(e.cls || '') && Math.max(e.box[1] - e.box[0], e.box[3] - e.box[2], e.box[5] - e.box[4]) <= 2 * REACH; }), up = S.map(function (_, i) { return i; }), cell = {}, JOIN = 0.02;
    var root = function (i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, touch = function (p, q) { return p[0] <= q[1] + JOIN && q[0] <= p[1] + JOIN && p[2] <= q[3] + JOIN && q[2] <= p[3] + JOIN && p[4] <= q[5] + JOIN && q[4] <= p[5] + JOIN; };
    S.forEach(function (e, i) { var b = e.box; for (var x = Math.floor(b[0] - JOIN); x <= Math.floor(b[1] + JOIN); x++) for (var y = Math.floor(b[2] - JOIN); y <= Math.floor(b[3] + JOIN); y++) { var k = x + ',' + y, C = cell[k] = cell[k] || []; C.forEach(function (j) { if (root(j) !== root(i) && touch(b, S[j].box)) up[root(j)] = root(i); }); C.push(i); } });
    var U = {}; S.forEach(function (e, i) { var r = root(i), u = U[r]; if (!u) { U[r] = { n: 1, box: e.box.slice() }; return; } u.n++; for (var k = 0; k < 6; k += 2) { u.box[k] = Math.min(u.box[k], e.box[k]); u.box[k + 1] = Math.max(u.box[k + 1], e.box[k + 1]); } });
    var n = 0; S.forEach(function (e, i) { var u = U[root(i)]; if (u.n > 1) { e.run = u.box; e.runKey = root(i); n++; } }); return n;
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
  // §12 (Witness: W-GRID-TURNED). way(points): the direction an element runs in plan, read from its own points: the outline's narrowest way across, for a piece more than twice as long as wide; else null. A notched or
  // mitred end does not turn it. No stored angle is asked: a file may state 0 for all and hold the turn in its shapes. Kept on the element: one reading per drag.
  var SQUARE = 0.01;   // rad: the tolerance of the yaw guard
  function way(p) {
    var P = [], seen = {}, i, j, k, H = []; for (i = 0; i + 1 < p.length; i += 3) { k = Math.round(p[i] * 1e4) + ',' + Math.round(p[i + 1] * 1e4); if (!seen[k]) { seen[k] = 1; P.push([p[i], p[i + 1]]); } }
    if (P.length < 3) return null; P.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var half = function (Q) { var h = []; Q.forEach(function (q) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q); }); h.pop(); return h; };
    H = half(P).concat(half(P.slice().reverse())); var best = null, bw = Infinity, bl = 0;
    for (i = 0; i < H.length; i++) { var a = H[i], b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; var dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, u0 = Infinity, u1 = -Infinity, w = 0;
      for (j = 0; j < H.length; j++) { var q = H[j], u = q[0] * dx + q[1] * dy, v = Math.abs((q[0] - a[0]) * dy - (q[1] - a[1]) * dx); if (u < u0) u0 = u; if (u > u1) u1 = u; if (v > w) w = v; }
      if (w < bw - 1e-6) { bw = w; bl = u1 - u0; best = [dx, dy]; } }
    return best && bl > 2 * bw ? best : null;
  }
  // an element in a line's own frame: its extent along n and along the line; oblique = it runs neither along n nor along the line
  function frame(e, n) {
    var p = e.pts, b = e.box, i, u, v, out = [Infinity, -Infinity, Infinity, -Infinity, b[4], b[5]];
    if (!p) p = [b[0], b[2], 0, b[1], b[2], 0, b[0], b[3], 0, b[1], b[3], 0];
    for (i = 0; i + 1 < p.length; i += 3) { u = p[i] * n[0] + p[i + 1] * n[1]; v = p[i + 1] * n[0] - p[i] * n[1]; if (u < out[0]) out[0] = u; if (u > out[1]) out[1] = u; if (v < out[2]) out[2] = v; if (v > out[3]) out[3] = v; }
    if (e.way === undefined) e.way = way(p);
    var w = e.way; return { box: out, oblique: !!w && Math.min(Math.abs(w[0] * n[1] - w[1] * n[0]), Math.abs(w[0] * n[0] + w[1] * n[1])) > SQUARE };
  }
  function along(elements, lines, id, d) {
    var L = lines.find(function (l) { return l.id === id; }); if (!L) return { commands: [], refused: [], moved: 0, stretched: 0 };
    var n = L.n, key = n[0].toFixed(6) + ',' + n[1].toFixed(6), run = {}, low = {};
    var fam = lines.filter(function (l) { return l.n && l.n[0] * n[0] + l.n[1] * n[1] > 1 - 1e-6 && (L.wing == null || l.wing === L.wing); }).map(function (l) { return { id: l.id, axis: 'x', pos: l.pos, lo: l.lo, hi: l.hi }; });   // §13: a wing's line has its neighbours in its own wing
    var E = elements.map(function (e) { if (!e.fr || e.frKey !== key) { e.fr = frame(e, n); e.frKey = key; } var f = e.fr, b = f.box; low[e.guid] = b[0]; var g = { guid: e.guid, cls: e.cls, box: b, turned: !!e.tilted || (f.oblique && !FLAT.test(e.cls || '')) };
      if (e.runKey != null) { var r = run[e.runKey] = run[e.runKey] || b.slice(); for (var k = 0; k < 6; k += 2) { r[k] = Math.min(r[k], b[k]); r[k + 1] = Math.max(r[k + 1], b[k + 1]); } g.run = r; } return g; });
    // §13 (Witness: W-GRID-WINGS): a line of a wing acts in its wing only. A column given to a wing is that wing's, however it is shaped; anything else that runs neither along nor across the wing is another wing's (or a true diagonal). Neither is asked.
    if (L.wing != null) { var skip = {}; elements.forEach(function (e) { if (e.wing != null ? e.wing !== L.wing : e.fr && e.fr.oblique) skip[e.guid] = 1; }); E = E.filter(function (g) { return !skip[g.guid]; }); }
    var out = plan(E, fam, id, d); out.commands.forEach(function (c) { c.axis = 'n'; c.n = [n[0], n[1]]; if (c.action === 'SCALE') c.low = low[c.guid]; }); return out;   // low: the element's own low edge along n, for who shows or judges the stretch without its points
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
  return { plan: plan, along: along, way: way, runs: runs, stand: stand, follow: follow, REACH: REACH, MIN_LEFT: MIN_LEFT, EDGE_TOL: EDGE_TOL, YAW_TOL: YAW_TOL, _isObliqueYaw: _isObliqueYaw, _hasTilt: _hasTilt };
});
