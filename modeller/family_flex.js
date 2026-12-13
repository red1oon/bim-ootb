// SPDX-License-Identifier: MIT
// family_flex.js — §FAMILY (prompts/SPEC_PARAMETRIC_FAMILY.md §0 — Witness: W-FAMILY-FLEX).
// A harvested real mesh becomes a parametric family by STRETCH PLANES read off the mesh itself — class-blind, no name, no table:
//   axes by role from the local bbox: h = z, w = the longer horizontal axis, d = the shorter one;
//   per axis the stretch plane s lies in the vertex-free GAP that contains the bbox centre (no gap → that axis is not a parameter);
//   every triangle crossing s must run along the axis (|n·axis| ≤ 1e-3·|n|), else the region would be distorted → refused, named;
//   w grows symmetrically about the centre (beyond s +Δ/2, before s −Δ/2), h grows from the base (beyond s +Δ), d is not offered.
// The kept bands (frame, stiles, rails) keep their size; only the gap stretches. Topology is untouched (same vertex / index count).
// §1 the COUNT rule kind (SPEC_PARAMETRIC_FAMILY.md §1 — Witness: W-FAMILY-COUNT), class-blind like §0: the mesh splits into connected pieces
// (vertices welded at 1e-4); a RUN = ≥ 3 pieces that are exact translated copies of one another (every vertex, 1e-4), on one line along the axis,
// at one pitch. A run bounded by the rest of the mesh does not stretch: it is laid again from its first piece at the SOURCE pitch, as many
// copies of that first piece as fit before the mapped place of its last piece (start gap kept as measured, the remainder < one pitch at the
// end). The rest (rails, posts) takes the §0 map, judged on the rest only. New pieces are copies of the source piece: no geometry is invented.
// §2.0 (SPEC_PARAMETRIC_FAMILY.md §2.0 — Witnesses: W-FAMILY-BOM, W-FAMILY-BOM-REPLAY): the family IS a BOM. This file is its EXTRACTOR (the HOW):
// bomOf(plan, size) = parent + its pieces as lines {strategy per axis, qty}; the sizing CALLS the shared BOM engine (viewer/bom_engine/bom_strategies.js):
// SPAN gives the stretch band its new size, REPEAT gives a run its count and its copies' offsets. No stretch / count arithmetic is kept here.
// §2 (SPEC_PARAMETRIC_FAMILY.md §2 THE YELLOW LADDER — Witness: W-FAMILY-YELLOW): candidates(plan, role) = every band that could hold the SPAN (each
// gap between consecutive planes passing the prismatic check); withRule(plan, rule) = the plan with another SPAN band and / or another count strategy
// (pitch = REPEAT, fixed = FIXED, maxgap = CENTERED at a convention's count); the SLOPE rule (§2.4): an axis refused oblique whose crossing faces all
// run along ONE direction v grows along v (high end moves, low end stays), its sloped runs laid again at the source 3-D step. Levels: family_ladder.js.
// Pure: no THREE, no DOM. TRIPLE-EXPORT, the wall_geom.js pattern.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.FamilyFlex = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PLANE_TOL = 1e-4, MIN_GAP = 1e-3, NORMAL_TOL = 1e-3, MM = 1000;
  // §2.0 the shared BOM engine (mm, 1-D): loaded before this file by Bonsai.paramLib() in the page; required in node
  function BS() {
    var g = typeof self !== 'undefined' && self.BomStrategies ? self.BomStrategies : null;
    if (!g && typeof require === 'function') g = require('../viewer/bom_engine/bom_strategies.js');
    if (!g) throw new Error('§FAMILY-BOM bom_strategies.js (viewer/bom_engine) not loaded');
    return g;
  }
  // the stretch band's growth at a new overall size: SPAN fills what the kept bands leave (adapter: m → mm → m; growth = SPAN size − gap)
  function spanGrowth(ax, size) { return BS().SPAN({ available: (size - ax.kept) * MM, edgeOffset: 0 }).size / MM - ax.gap; }
  // a run laid over span' (first piece min → last slot min): REPEAT of the piece (templateSize e, buffer P − e); the 0.1 mm is §1's 1e-4 m tolerance
  function repeatRun(R, span) { return BS().REPEAT({ available: (span + R.e) * MM + PLANE_TOL * MM, templateSize: R.e * MM, buffer: (R.P - R.e) * MM, edgeOffset: 0, minCount: 0, maxCount: null }); }

  function bboxOf(p) {
    var b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    for (var i = 0; i < p.length; i += 3) for (var k = 0; k < 3; k++) { var v = p[i + k]; if (v < b[2 * k]) b[2 * k] = v; if (v > b[2 * k + 1]) b[2 * k + 1] = v; }
    return b;
  }
  function planesOf(p, k, skip) {
    var a = []; for (var i = k, v = 0; i < p.length; i += 3, v++) if (!skip || skip[v] < 0) a.push(p[i]);
    a.sort(function (x, y) { return x - y; });
    var out = []; for (var j = 0; j < a.length; j++) if (!out.length || a[j] - out[out.length - 1] > PLANE_TOL) out.push(a[j]);
    return out;
  }
  // one axis: {k, mn, mx, ext, planes, lo, hi, s, gap, kept, ok, reason, crossing, oblique}
  // skip (optional, §1): per vertex −1 = judged here, ≥ 0 = a piece of a run on THIS axis (laid again by the count, not stretched): left out
  function axisPlan(p, ix, k, b, skip) {
    var mn = b[2 * k], mx = b[2 * k + 1], c = (mn + mx) / 2, planes = planesOf(p, k, skip);
    var r = { k: k, mn: mn, mx: mx, ext: mx - mn, planes: planes.map(function (v) { return Math.round((v - mn) * 1e6) / 1e6; }) };
    var lo = -Infinity, hi = Infinity;
    for (var i = 0; i < planes.length; i++) {
      if (Math.abs(planes[i] - c) <= PLANE_TOL) return Object.assign(r, { ok: false, reason: 'family-no-plane', why: 'a vertex plane runs through the centre of axis ' + 'xyz'[k] });
      if (planes[i] < c) lo = planes[i]; else if (hi === Infinity) hi = planes[i];
    }
    if (!(hi - lo > MIN_GAP)) return Object.assign(r, { ok: false, reason: 'family-no-plane', why: 'no vertex-free gap through the centre of axis ' + 'xyz'[k] });
    var s = (lo + hi) / 2, crossing = 0, oblique = 0;
    for (var t = 0; t < ix.length; t += 3) {
      if (skip && skip[ix[t]] >= 0) continue;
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
  // ── §1 pieces and runs ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  var WELD = 1e-4, MIN_RUN = 3;
  function q(v) { return Math.round(v / WELD); }
  // the connected pieces: vertices at one welded position are one, a triangle joins its three corners
  function piecesOf(p, ix) {
    var nv = p.length / 3, par = new Int32Array(nv), i;
    for (i = 0; i < nv; i++) par[i] = i;
    function fd(a) { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }
    function un(a, c) { a = fd(a); c = fd(c); if (a !== c) par[c] = a; }
    var at = new Map();
    for (i = 0; i < nv; i++) { var key = q(p[3 * i]) + ',' + q(p[3 * i + 1]) + ',' + q(p[3 * i + 2]), j = at.get(key); if (j === undefined) at.set(key, i); else un(j, i); }
    for (var t = 0; t < ix.length; t += 3) { un(ix[t], ix[t + 1]); un(ix[t], ix[t + 2]); }
    var id = new Map(), pcs = [], pv = new Int32Array(nv);
    for (i = 0; i < nv; i++) {
      var r = fd(i), n = id.get(r);
      if (n === undefined) { n = pcs.length; id.set(r, n); pcs.push({ verts: [], tris: 0, b: [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity] }); }
      var P = pcs[n]; P.verts.push(i); pv[i] = n;
      for (var k = 0; k < 3; k++) { var v = p[3 * i + k]; if (v < P.b[2 * k]) P.b[2 * k] = v; if (v > P.b[2 * k + 1]) P.b[2 * k + 1] = v; }
    }
    for (t = 0; t < ix.length; t += 3) pcs[pv[ix[t]]].tris++;
    return { pcs: pcs, pv: pv };
  }
  // a piece's shape, translation-free: its vertices from its own min corner (welded grid), sorted — equal strings = exact copies
  function shapeOf(p, P) {
    if (P._shape) return P._shape;
    var a = P.verts.map(function (v) { return q(p[3 * v] - P.b[0]) + ',' + q(p[3 * v + 1] - P.b[2]) + ',' + q(p[3 * v + 2] - P.b[4]); });
    a.sort(); P._shape = a.join(';'); return P._shape;
  }
  // the runs along axis k among the pieces not yet taken: same shape, one line (the other two min coordinates equal), one pitch, ≥ MIN_RUN
  function runsOn(p, pcs, k, taken) {
    var o1 = (k + 1) % 3, o2 = (k + 2) % 3, lines = new Map(), runs = [];
    pcs.forEach(function (P, n) {
      if (taken[n] || P.verts.length < 3) return;
      var key = P.verts.length + '|' + P.tris + '|' + [0, 1, 2].map(function (a) { return q(P.b[2 * a + 1] - P.b[2 * a]); }).join(',') + '|' + q(P.b[2 * o1]) + ',' + q(P.b[2 * o2]);
      var L = lines.get(key); if (!L) lines.set(key, L = []); L.push(n);
    });
    lines.forEach(function (L) {
      if (L.length < MIN_RUN) return;
      L.sort(function (a, c) { return pcs[a].b[2 * k] - pcs[c].b[2 * k]; });
      var i = 0;
      while (i < L.length - 1) {
        var j = i + 1, step = pcs[L[j]].b[2 * k] - pcs[L[i]].b[2 * k];
        if (!(step > PLANE_TOL) || shapeOf(p, pcs[L[i]]) !== shapeOf(p, pcs[L[j]])) { i++; continue; }
        while (j + 1 < L.length && Math.abs((pcs[L[j + 1]].b[2 * k] - pcs[L[j]].b[2 * k]) - step) <= PLANE_TOL && shapeOf(p, pcs[L[j + 1]]) === shapeOf(p, pcs[L[i]])) j++;
        if (j - i + 1 >= MIN_RUN) {
          var mem = L.slice(i, j + 1), f = pcs[mem[0]], l = pcs[mem[mem.length - 1]];
          runs.push({ k: k, n: mem.length, members: mem, tpl: mem[0], first: f.b[2 * k], last: l.b[2 * k], P: (l.b[2 * k] - f.b[2 * k]) / (mem.length - 1),
            e: f.b[2 * k + 1] - f.b[2 * k], piece: [0, 1, 2].map(function (a) { return Math.round((f.b[2 * a + 1] - f.b[2 * a]) * 1e6) / 1e6; }), verts: f.verts.length });
          i = j;
        } else i++;
      }
    });
    return runs;
  }
  // ── §2.4 sloped runs and the slope plan ────────────────────────────────────────────────────────────────────────────────────────────────────
  function unit(v) { var L = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return L > 0 ? [v[0] / L, v[1] / L, v[2] / L] : null; }
  function crs(a, c) { return [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; }
  function dot(a, c) { return a[0] * c[0] + a[1] * c[1] + a[2] * c[2]; }
  // ≥ MIN_RUN exact copies (shape string equal) whose min corners step by ONE constant 3-D vector with a non-zero k component AND another non-zero one
  function slopedRunsOn(p, pcs, k, taken) {
    var groups = new Map(), runs = [];
    pcs.forEach(function (P, n) {
      if (taken[n] || P.verts.length < 3) return;
      var key = P.verts.length + '|' + P.tris + '|' + [0, 1, 2].map(function (a) { return q(P.b[2 * a + 1] - P.b[2 * a]); }).join(',');
      var L = groups.get(key); if (!L) groups.set(key, L = []); L.push(n);
    });
    groups.forEach(function (L) {
      if (L.length < MIN_RUN) return;
      L.sort(function (a, c) { return pcs[a].b[2 * k] - pcs[c].b[2 * k]; });
      var st = function (a, c) { return [0, 1, 2].map(function (x) { return pcs[c].b[2 * x] - pcs[a].b[2 * x]; }); };
      var same = function (u, w) { return Math.abs(u[0] - w[0]) <= PLANE_TOL && Math.abs(u[1] - w[1]) <= PLANE_TOL && Math.abs(u[2] - w[2]) <= PLANE_TOL; };
      var i = 0;
      while (i < L.length - 2) {
        var s0 = st(L[i], L[i + 1]), j = i + 1;
        if (!(s0[k] > PLANE_TOL) || [0, 1, 2].every(function (x) { return x === k || Math.abs(s0[x]) <= PLANE_TOL; }) || shapeOf(p, pcs[L[i]]) !== shapeOf(p, pcs[L[j]])) { i++; continue; }
        while (j + 1 < L.length && same(st(L[j], L[j + 1]), s0) && shapeOf(p, pcs[L[j + 1]]) === shapeOf(p, pcs[L[i]])) j++;
        if (j - i + 1 >= MIN_RUN) {
          var mem = L.slice(i, j + 1), f = pcs[mem[0]], l = pcs[mem[mem.length - 1]];
          runs.push({ k: k, n: mem.length, members: mem, tpl: mem[0], first: f.b[2 * k], last: l.b[2 * k], P: s0[k], step: s0, corner: [f.b[0], f.b[2], f.b[4]],
            e: f.b[2 * k + 1] - f.b[2 * k], piece: [0, 1, 2].map(function (a) { return Math.round((f.b[2 * a + 1] - f.b[2 * a]) * 1e6) / 1e6; }), verts: f.verts.length });
          i = j + 1;
        } else i++;
      }
    });
    return runs;
  }
  // the axis k of a part refused oblique: its sloped runs set aside, the gap through the centre of the rest, the faces crossing it — all along ONE
  // direction v (|n·v̂| ≤ NORMAL_TOL) → ok, the high end (v̂ climbs in z) moves along v, the low end stays; else {ok:false, why} naming the directions
  function slopePlan(p, ix, k, b, pcs, taken) {
    var runs = slopedRunsOn(p, pcs, k, taken), nv = p.length / 3, skip = null;
    if (runs.length) {   // bounded by the rest, as §1 rule 3
      var restB = [Infinity, -Infinity], inRun = new Uint8Array(pcs.length); runs.forEach(function (R) { R.members.forEach(function (n) { inRun[n] = 1; }); });
      pcs.forEach(function (P, n) { if (taken[n] || inRun[n]) return; restB[0] = Math.min(restB[0], P.b[2 * k]); restB[1] = Math.max(restB[1], P.b[2 * k + 1]); });
      runs = runs.filter(function (R) { var lp = pcs[R.members[R.n - 1]]; return restB[0] <= R.first + PLANE_TOL && restB[1] >= lp.b[2 * k + 1] - PLANE_TOL; });
      if (runs.length) { skip = new Int32Array(nv).fill(-1); runs.forEach(function (R, ri) { R.members.forEach(function (n) { pcs[n].verts.forEach(function (v) { skip[v] = ri; }); }); }); }
    }
    var A = axisPlan(p, ix, k, b, skip); if (A.reason === 'family-no-plane') return null;
    var N = [];
    for (var t = 0; t < ix.length; t += 3) {
      if (skip && skip[ix[t]] >= 0) continue;
      var a = ix[t] * 3, bb = ix[t + 1] * 3, cc = ix[t + 2] * 3, za = p[a + k], zb = p[bb + k], zc = p[cc + k];
      if (!(Math.min(za, zb, zc) < A.s && Math.max(za, zb, zc) > A.s)) continue;
      var n = unit(crs([p[bb] - p[a], p[bb + 1] - p[a + 1], p[bb + 2] - p[a + 2]], [p[cc] - p[a], p[cc + 1] - p[a + 1], p[cc + 2] - p[a + 2]])); if (n) N.push(n);
    }
    var dirOf = function (L) { var best = null, bm = 0; for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) { var c = crs(L[i], L[j]), m = Math.sqrt(dot(c, c)); if (m > bm) { bm = m; best = c; } } return bm > 1e-3 ? unit(best) : null; };
    var v = dirOf(N); if (!v) return null;
    if (v[k] < 0) v = [-v[0], -v[1], -v[2]];
    var off = N.filter(function (n) { return Math.abs(dot(n, v)) > NORMAL_TOL; });
    var fmt = function (x) { return '(' + x.map(function (c) { return c.toFixed(3); }).join(', ') + ')'; };
    if (off.length) { var v2 = dirOf(off); return { ok: false, why: N.length - off.length + ' of the ' + N.length + ' crossing faces run along ' + fmt(v) + ', ' + off.length + ' along ' + (v2 ? fmt(v2[k] < 0 ? v2.map(function (c) { return -c; }) : v2) : 'other directions') + ': one map cannot keep both directions' }; }
    if (!(v[k] > 0.05)) return { ok: false, why: 'the crossing faces run along ' + fmt(v) + ', almost across the axis' };
    var bad = runs.filter(function (R) { var c = crs(R.step, v); return Math.sqrt(dot(c, c)) > 1e-3 * Math.sqrt(dot(R.step, R.step)); });
    if (bad.length) return { ok: false, why: 'a sloped run steps ' + fmt(bad[0].step) + ', not along the members ' + fmt(v) };
    var high = v[2] > 1e-6 ? 1 : v[2] < -1e-6 ? -1 : 0, u = [v[0] / v[k], v[1] / v[k], v[2] / v[k]];
    var out = Object.assign(A, { ok: true, oblique: 0, reason: undefined, why: undefined, slope: { v: v, u: u, high: high, crossing: N.length } });
    if (runs.length) { out.runs = runs.map(function (R) { return { n: R.n, P: R.P, step: R.step, corner: R.corner, first: R.first, last: R.last, e: R.e, piece: R.piece, verts: R.verts, tplVerts: pcs[R.tpl].verts, members: R.members }; }); out.skip = skip; }
    return out;
  }
  // ── §2 candidates (every band that could take the change) and withRule (a switched band / count mode) ──────────────────────────────────────────
  // candidates(plan, role) → [{lo, hi (from the min face), ok (prismatic), crossing, oblique, interior (neither plane the outermost), current}]
  function candidates(plan, role) {
    var ax = plan.axes[role]; if (!ax || !plan._p) return [];
    if (ax._cand) return ax._cand;
    var p = plan._p, ix = plan._ix, k = ax.k, skip = ax.skip || null, mn = plan.bbox[2 * k], planes = planesOf(p, k, skip), out = [];
    if (ax.slope) { ax._cand = [{ lo: r6(ax.lo - mn), hi: r6(ax.hi - mn), ok: true, crossing: ax.crossing, oblique: 0, interior: true, current: true }]; return ax._cand; }
    var T = [];   // per triangle: its range on k and whether it runs along the axis
    for (var t = 0; t < ix.length; t += 3) {
      if (skip && skip[ix[t]] >= 0) continue;
      var a = ix[t] * 3, bb = ix[t + 1] * 3, cc = ix[t + 2] * 3, za = p[a + k], zb = p[bb + k], zc = p[cc + k];
      var n = crs([p[bb] - p[a], p[bb + 1] - p[a + 1], p[bb + 2] - p[a + 2]], [p[cc] - p[a], p[cc + 1] - p[a + 1], p[cc + 2] - p[a + 2]]), L = Math.sqrt(dot(n, n)) || 1;
      T.push(Math.min(za, zb, zc), Math.max(za, zb, zc), Math.abs(n[k]) / L > NORMAL_TOL ? 1 : 0);
    }
    for (var i = 0; i + 1 < planes.length; i++) {
      var lo = planes[i], hi = planes[i + 1]; if (!(hi - lo > MIN_GAP)) continue;
      var s = (lo + hi) / 2, cr = 0, ob = 0;
      for (var j = 0; j < T.length; j += 3) if (T[j] < s && T[j + 1] > s) { cr++; ob += T[j + 2]; }
      out.push({ lo: r6(lo - mn), hi: r6(hi - mn), ok: ob === 0, crossing: cr, oblique: ob, interior: i > 0 && i + 2 < planes.length, current: ax.ok && Math.abs(lo - ax.lo) <= PLANE_TOL && Math.abs(hi - ax.hi) <= PLANE_TOL });
    }
    ax._cand = out; return out;
  }
  function r6(v) { return Math.round(v * 1e6) / 1e6; }
  // withRule(plan, rule) → the plan with rule = {w: {band: [lo, hi], count: 'pitch'|'fixed'|'maxgap', G}, h: {…}} applied | {error, why}. Memoised per plan.
  var _ruleMemo = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function withRule(plan, rule) {
    if (!rule) return plan;
    var key = JSON.stringify(rule), M = _ruleMemo && _ruleMemo.get(plan); if (M && M.has(key)) return M.get(key);
    var out = Object.assign({}, plan, { axes: Object.assign({}, plan.axes), rule: rule });
    for (var r in rule) {
      var R = rule[r], ax = plan.axes[r]; if (!R || !ax) continue;
      var nax = ax;
      if (R.band) {
        var c = candidates(plan, r).filter(function (x) { return Math.abs(x.lo - R.band[0]) <= 1e-5 && Math.abs(x.hi - R.band[1]) <= 1e-5; })[0];
        if (!c || !c.ok) return { error: 'rule-not-a-candidate', why: r + ' band ' + JSON.stringify(R.band) + ' is not a band of this part that can stretch' + (c ? ' (' + c.oblique + ' of its ' + c.crossing + ' crossing faces are sloped)' : '') };
        var mn = plan.bbox[2 * ax.k], lo = mn + c.lo, hi = mn + c.hi;
        nax = Object.assign({}, ax, { ok: true, reason: undefined, why: undefined, lo: lo, hi: hi, s: (lo + hi) / 2, gap: hi - lo, kept: (lo - ax.mn) + (ax.mx - hi), crossing: c.crossing, oblique: 0, band: [c.lo, c.hi], _cand: ax._cand });
      }
      if (R.count && nax.runs) {
        if (R.count === 'maxgap' && !(R.G > 0)) return { error: 'rule-no-convention', why: r + ': max gap needs a convention row that states one' };
        nax = Object.assign({}, nax, { runs: nax.runs.map(function (x) { return Object.assign({}, x, { mode: R.count, G: R.G }); }) });
      }
      out.axes[r] = nax;
    }
    if (_ruleMemo) { if (!M) _ruleMemo.set(plan, M = new Map()); M.set(key, out); }
    return out;
  }
  // analyse(positions, indices) → {bbox, roles:{w,h,d}: axis index, axes:{w,h,d}: axisPlan (+ .runs on that axis, §1), pieces, dropped}
  function analyse(positions, indices) {
    var b = bboxOf(positions), ex = b[1] - b[0], ey = b[3] - b[2];
    var wk = ex >= ey ? 0 : 1, roles = { w: wk, d: 1 - wk, h: 2 }, axes = {};
    // §1: runs on w first, then on h among the pieces left; a run the rest of the mesh does not bound on its axis is dropped (it stays in the rest)
    var PC = piecesOf(positions, indices), pcs = PC.pcs, taken = new Uint8Array(pcs.length), byRole = { w: [], h: [] }, dropped = [];
    ['w', 'h'].forEach(function (r) { byRole[r] = runsOn(positions, pcs, roles[r], taken); byRole[r].forEach(function (R) { R.members.forEach(function (n) { taken[n] = 1; }); }); });
    for (var pass = 0; pass < 3; pass++) {
      var restB = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity], any = false;
      pcs.forEach(function (P, n) { if (taken[n]) return; any = true; for (var k = 0; k < 6; k++) restB[k] = k % 2 ? Math.max(restB[k], P.b[k]) : Math.min(restB[k], P.b[k]); });
      var changed = false;
      ['w', 'h'].forEach(function (r) { byRole[r] = byRole[r].filter(function (R) {
        var k = R.k, lp = pcs[R.members[R.n - 1]];
        if (any && restB[2 * k] <= R.first + PLANE_TOL && restB[2 * k + 1] >= lp.b[2 * k + 1] - PLANE_TOL) return true;
        dropped.push({ role: r, n: R.n, P: R.P, why: 'not bounded by the rest of the part on axis ' + 'xyz'[k] }); R.members.forEach(function (n) { taken[n] = 0; }); changed = true; return false; }); });
      if (!changed) break;
    }
    Object.keys(roles).forEach(function (r) {
      var runs = byRole[r] || [], skip = null;
      if (runs.length) { skip = new Int32Array(positions.length / 3).fill(-1); runs.forEach(function (R, ri) { R.members.forEach(function (n) { pcs[n].verts.forEach(function (v) { skip[v] = ri; }); }); }); }
      axes[r] = axisPlan(positions, indices, roles[r], b, skip);
      if (runs.length) { axes[r].runs = runs.map(function (R) { return { n: R.n, P: R.P, first: R.first, last: R.last, e: R.e, piece: R.piece, verts: R.verts, tplVerts: pcs[R.tpl].verts, members: R.members }; }); axes[r].skip = skip; }
    });
    // §2.4 the SLOPE rule: w refused oblique → try a growth along one sloped direction
    if (axes.w && !axes.w.ok && axes.w.reason === 'family-oblique-band') {
      var SL = slopePlan(positions, indices, roles.w, b, pcs, taken);
      if (SL && SL.ok && byRole.w && byRole.w.length) axes.w.why += ' — it also holds a level run of ' + byRole.w[0].n + ' repeated pieces beside the slope: one map cannot keep both';
      else if (SL && SL.ok) axes.w = SL;
      else if (SL && SL.why) axes.w.why += ' — ' + SL.why;
    }
    return { bbox: b, roles: roles, axes: axes, pieces: pcs.length, dropped: dropped, _ix: indices, _pcs: pcs, _p: positions };
  }
  // §1: how many copies of a run's piece fit at the source pitch once its role takes `size` (null = unchanged): from the mapped first piece to the
  // mapped place of the last; n' = ⌊span'/P⌋ + 1
  // §2.2 the count MODE = the BOM line's strategy: 'pitch' → REPEAT (§1, the default) · 'fixed' → FIXED (the source number, re-positioned in proportion
  // between the mapped first and last piece) · 'maxgap' → CENTERED with the count a cited convention's sphere asks for (R.G: the fewest pieces whose
  // clear gap P' − e is < G; the engine clamps a MAX, a sphere needs a MIN: that count is the adapter's, logged in the spec). {n, first, span, off, P}
  function countOf(ax, role, R, size) {
    var f = mapper(ax, role, size), mode = R.mode || 'pitch', E = BS();
    var a = f ? f(R.first) : R.first, z = f ? f(R.last) : R.last, span = z - a, rp;
    if (mode === 'fixed') rp = E.FIXED({ available: span * MM, origAvailable: (R.last - R.first) * MM, origPositions: R.members.map(function (m, i) { return i * R.P * MM; }) });
    else if (mode === 'maxgap' && R.G > 0) { var n = Math.max(2, Math.floor(span / (R.G + R.e) + 1e-9) + 2); rp = E.CENTERED({ available: (span + R.e) * MM, childSize: R.e * MM, spacing: span / (n - 1) * MM, count: n }); }
    else if (!f) return { n: R.n, first: R.first, span: R.last - R.first, P: R.P };
    else rp = repeatRun(R, span);
    var p0 = rp.positions[0], off = rp.positions.map(function (x) { return (x - p0) / MM; });
    return { n: rp.count, first: a, span: span, off: off, P: off.length > 1 ? off[1] : R.P };   // off: each copy's offset from the first (the engine's positions)
  }
  // the 1-D map of one role: v → v' for a new overall size `size` (null = unchanged)
  function mapper(ax, role, size) {
    if (size == null || !ax || !ax.ok) return null;
    var d = spanGrowth(ax, size);
    if (Math.abs(d) < 1e-12) return null;
    if (role === 'h') return function (v) { return v > ax.s ? v + d : v; };
    if (ax.slope && ax.slope.high > 0) return function (v) { return v > ax.s ? v + d : v; };    // §2.4: the high end is beyond s, the low end stays
    if (ax.slope && ax.slope.high < 0) return function (v) { return v < ax.s ? v - d : v; };    // §2.4: the high end is before s
    return function (v) { return v > ax.s ? v + d / 2 : v - d / 2; };
  }
  // check(plan, role, size) → null | {reason, why}
  function check(plan, role, size) {
    var ax = plan.axes[role];
    if (!ax) return { reason: 'path-not-editable', why: role + ' is not a family parameter (w, h)' };
    if (role === 'd') return { reason: 'target-crafted', why: 'depth is not a family parameter of this spike (w, h)' };
    if (!ax.ok) return { reason: ax.reason, why: ax.why };
    if (!(size > 0) || !isFinite(size)) return { reason: 'value-out-of-range', why: role + ' must be > 0 (typed ' + size + ')' };
    if (ax.gap + spanGrowth(ax, size) <= MIN_GAP) return { reason: 'family-too-small', why: role + ' = ' + size + ' leaves no room: its kept bands alone are ' + (Math.round(ax.kept * 1e4) / 1e4) + ' m' };
    for (var i = 0; ax.runs && i < ax.runs.length; i++) {   // §1: a run must keep ≥ 2 pieces (a span of one pitch)
      var R = ax.runs[i], c = countOf(ax, role, R, size);
      if (c.n < 2) return { reason: 'family-count-too-small', why: role + ' = ' + size + ' keeps ' + Math.max(c.n, 0) + ' of the ' + R.n + ' repeated pieces (pitch ' + (Math.round(R.P * 1e4) / 1e4) + ' m): the least ' + role + ' is ' + (Math.round((ax.ext - (R.last - R.first) + R.P) * 1e4) / 1e4) + ' m' };
    }
    return null;
  }
  // flex(positions, plan, {w, h}) → {positions (same type), bbox, [indices, counts]} — NEW arrays; the input is never mutated.
  // §1: when a role with runs changes size, the runs' pieces are laid again (copies of each run's first piece at its pitch) and the result
  // carries its own `indices` (the topology changed); otherwise the indices are the caller's (same vertex count as before).
  function flex(positions, plan, size, indices) {
    var Ctor = positions.constructor === Array ? Array : positions.constructor, relay = [];
    // §2.2: a run in 'maxgap' mode is laid again even at the source size (the convention re-spaces it); every other run only when its role changes size
    ['w', 'h'].forEach(function (r) { var ax = plan.axes[r]; if (ax && ax.ok && ax.runs && (mapper(ax, r, size[r]) || ax.runs.some(function (R) { return R.mode === 'maxgap' && R.G > 0; }))) ax.runs.forEach(function (R, ri) { relay.push({ r: r, ax: ax, R: R, ri: ri, c: countOf(ax, r, R, size[r]) }); }); });
    var maps = ['w', 'h'].map(function (r) { var ax = plan.axes[r]; return { k: plan.roles[r], f: mapper(ax, r, size[r]), u: ax && ax.slope ? ax.slope.u : null }; }).filter(function (m) { return m.f; });
    // one vertex through every role's map: an axis map moves its own coordinate; a SLOPE map (§2.4) moves the vertex along its direction u (u_k = 1)
    function mapAt(A, i) {
      maps.forEach(function (m) {
        if (!m.u) { A[i + m.k] = m.f(A[i + m.k]); return; }
        var d = m.f(A[i + m.k]) - A[i + m.k]; if (d) { A[i] += d * m.u[0]; A[i + 1] += d * m.u[1]; A[i + 2] += d * m.u[2]; }
      });
    }
    if (!relay.length) {
      var out = new Ctor(positions.length);
      for (var i = 0; i < positions.length; i++) out[i] = positions[i];
      if (maps.every(function (m) { return !m.u; })) maps.forEach(function (m) { for (var i = m.k; i < out.length; i += 3) out[i] = m.f(out[i]); });   // byte-for-byte §0 (axis by axis)
      else for (var q = 0; q < out.length; q += 3) mapAt(out, q);
      return { positions: out, bbox: bboxOf(out) };
    }
    var ix = indices || plan._ix, nv = positions.length / 3, gone = new Uint8Array(nv), keep = new Int32Array(nv).fill(-1), nk = 0, extra = 0, v;
    relay.forEach(function (x) { var s = x.ax.skip; for (v = 0; v < nv; v++) if (s[v] === x.ri) gone[v] = 1; extra += x.c.n * x.R.tplVerts.length; });
    for (v = 0; v < nv; v++) if (!gone[v]) keep[v] = nk++;
    var P = new Ctor((nk + extra) * 3), o = 0;
    for (v = 0; v < nv; v++) if (!gone[v]) { P[o++] = positions[3 * v]; P[o++] = positions[3 * v + 1]; P[o++] = positions[3 * v + 2]; }
    if (maps.every(function (m) { return !m.u; })) maps.forEach(function (m) { for (var i = m.k; i < nk * 3; i += 3) P[i] = m.f(P[i]); });
    else for (var q2 = 0; q2 < nk * 3; q2 += 3) mapAt(P, q2);
    // the template piece's triangles (local to its vertex list)
    var tris = [], counts = [];
    for (var t = 0; t < ix.length; t += 3) if (!gone[ix[t]]) tris.push(keep[ix[t]], keep[ix[t + 1]], keep[ix[t + 2]]);
    relay.forEach(function (x) {
      var R = x.R, k = plan.roles[x.r], loc = new Map(); R.tplVerts.forEach(function (tv, j) { loc.set(tv, j); });
      var tt = []; for (var t = 0; t < ix.length; t += 3) if (loc.has(ix[t])) tt.push(loc.get(ix[t]), loc.get(ix[t + 1]), loc.get(ix[t + 2]));
      // §2.4 a SLOPED run: copies of its first piece along the source 3-D step (the engine's offset on k, scaled by step / P), from the first piece moved by the slope map
      var sl = R.step && x.ax.slope ? x.ax.slope : null, d0 = sl ? x.c.first - R.first : 0;
      for (var c = 0; c < x.c.n; c++) {
        var base = o / 3, oc = x.c.off[c];
        R.tplVerts.forEach(function (tv) {
          for (var a = 0; a < 3; a++) {
            var val = positions[3 * tv + a];
            if (sl) val = val + d0 * sl.u[a] + oc * (R.step[a] / R.P);
            else if (a === k) val = val - R.first + x.c.first + oc;
            else maps.forEach(function (m) { if (m.k === a && !m.u) val = m.f(val); });
            P[o++] = val;
          }
        });
        for (var j = 0; j < tt.length; j++) tris.push(base + tt[j]);
      }
      counts.push({ role: x.r, n0: R.n, n: x.c.n, P: R.mode && R.mode !== 'pitch' ? x.c.P : R.P, P0: R.P, mode: R.mode || 'pitch', first: x.c.first, slope: !!sl });
    });
    return { positions: P, indices: Uint32Array.from(tris), bbox: bboxOf(P), counts: counts };
  }
  // ── §2.0 the BOM of a part ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // bomOf(plan, size) → {parent:{ext}, pieces, lines:[{child, qty, strategy:{w, h}, piece:[dx,dy,dz], verts}]}: every connected piece is a child; a
  // piece of a run is REPEAT on the run's axis (qty = the count laid at `size`), a rest piece the stretch plane crosses is SPAN, a rest piece wholly on
  // one side FIXED (rides its face), an axis that is not a parameter '—'. Lines of equal strategy and piece size are merged: Σ qty = the piece count.
  function bomOf(plan, size) {
    size = size || {}; var pcs = plan._pcs || [], inRun = {}, lines = new Map(), out = [];
    ['w', 'h'].forEach(function (r) { var ax = plan.axes[r]; (ax && ax.ok && ax.runs || []).forEach(function (R) { var n = countOf(ax, r, R, size[r]).n; R.members.forEach(function (m, i) { inRun[m] = { r: r, n: n, first: i === 0 }; }); }); });
    pcs.forEach(function (P, n) {
      var st = {}, run = inRun[n];
      ['w', 'h'].forEach(function (r) {
        var ax = plan.axes[r], k = plan.roles[r];
        if (run && run.r === r) st[r] = 'REPEAT';
        else if (!ax || !ax.ok) st[r] = '—';
        else st[r] = (P.b[2 * k] < ax.s && P.b[2 * k + 1] > ax.s) ? 'SPAN' : 'FIXED';
      });
      if (run && !run.first) return;                                       // a run is ONE line: its first piece, qty = the count laid
      var dims = [0, 1, 2].map(function (a) { return Math.round((P.b[2 * a + 1] - P.b[2 * a]) * 1e4) / 1e4; }), key = st.w + '|' + st.h + '|' + dims.join(',') + '|' + P.verts.length + (run ? '|run' + n : '');
      var L = lines.get(key); if (!L) lines.set(key, L = { child: 'piece ' + dims.join('×') + ' m (' + P.verts.length + ' verts)', qty: 0, strategy: st, piece: dims, verts: P.verts.length });
      L.qty += run ? run.n : 1;
    });
    lines.forEach(function (L) { out.push(L); });
    return { parent: { ext: { w: plan.axes.w ? plan.axes.w.ext : null, h: plan.axes.h ? plan.axes.h.ext : null } }, pieces: pcs.length, lines: out };
  }
  function bomLine(bom, part) {
    return '§FAMILY-BOM part=' + part + ' pieces=' + bom.pieces + ' lines=' + bom.lines.length + ' | ' + bom.lines.map(function (L) { return L.child + ' w:' + L.strategy.w + ' h:' + L.strategy.h + ' qty=' + L.qty; }).join(' | ');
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
  return { analyse: analyse, planFor: planFor, check: check, flex: flex, bomOf: bomOf, bomLine: bomLine, candidates: candidates, withRule: withRule, flexBox: flexBox, mapper: mapper, bboxOf: bboxOf, countOf: countOf, piecesOf: piecesOf, PLANE_TOL: PLANE_TOL, NORMAL_TOL: NORMAL_TOL };
});
