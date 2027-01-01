// ⚠ DO NOT REMOVE — W-CABLE-ROUTE (bim-compiler prompts/datacentre_cabling.md §B4). READ THE LOG (common/tests/logs/witness_cable_route*.log); an exit code is not evidence.
// PROVES: common/cable_route.js the net and the route and why not
// ISSUE it proves or disproves: "a route is found but its length is not a length, or it uses a joint that is not there".
// Method: the public Hospital sprinkler pipes stand for trays (same rule). Small boxes are set beside straight parts as panels. Every route is measured again here, from its points, and its shortness is checked by a second way of searching.
//   C1 hand-made net: each part's metres known by arithmetic      C2 metres = the way through the points (a bend's arc is up to 11 % longer than its chord)      C3 never shorter than the straight line
//   C4 no shorter way exists (a plain relaxation over the same net finds the same metres)      C5 every step is a part, a stated joint or an inferred one; panels on two pieces = gap, with how near      C6 a joint taken out of a route: longer, or a gap      C7 no run = INCONCLUSIVE
// Red controls: metres 5 % short (built in) · CR_BREAK=bridge (a gap closed unasked) · CR_BREAK=face (the cable ends at the panel's face)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { Witness } = require('../../witness_kit/contract.js'), J = require('../joint_walk.js');
const BR = process.env.CR_BREAK || '', LOGD = path.join(__dirname, 'logs'); fs.mkdirSync(LOGD, { recursive: true });
const LOGF = path.join(LOGD, 'witness_cable_route' + (BR ? '_break_' + BR : '') + '.log'); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
let src = fs.readFileSync(path.join(__dirname, '..', 'cable_route.js'), 'utf8');
const swap = (a, b) => { if (!src.includes(a)) throw new Error('CR_BREAK: not in the module any more: ' + a); src = src.replace(a, b); };
if (BR === 'bridge') swap("if (best.m === Infinity) return gapOf(net, A.near, B.near);", "if (best.m === Infinity) return { metres: dist(A.near[0].at, B.near[0].at), tray_m: 0, drops_m: 0, joints_m: 0, inferred: 0, points: [A.near[0].at, B.near[0].at], parts: [] };");
if (BR === 'face') swap('face_m: m, m: run }', 'face_m: m, m: m }');
const mod = { exports: {} }; new Function('module', 'window', src)(mod, undefined); const C = mod.exports;
const sub = (a, b) => a.map((x, i) => x - b[i]), len = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0)), d = (a, b) => len(sub(a, b)), sq = (a, b) => sub(a, b).reduce((s, x) => s + Math.abs(x), 0);
const box = (c, h) => ({ min: c.map((v) => v - h), max: c.map((v) => v + h) }), mid = (b) => b.min.map((v, i) => (v + b.max[i]) / 2), near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);

// ── C1: 10 m run along x, a bend of radius 1, 5 m along y; a branch that runs into the first run's side 4 m from its start ──
const S = (part, c, along, hl) => ({ part, c, ax: along === 'x' ? [[0, 1, 0], [0, 0, 1], [1, 0, 0]] : [[1, 0, 0], [0, 0, 1], [0, 1, 0]], h: [0.15, 0.05, hl] });
const HAND = { ends: [{ id: 1, part: 'a', p: [0, 0, 3], o: [-1, 0, 0] }, { id: 2, part: 'a', p: [10, 0, 3], o: [1, 0, 0] }, { id: 3, part: 'b', p: [10, 0, 3], o: [-1, 0, 0] }, { id: 4, part: 'b', p: [11, 1, 3], o: [0, 1, 0] },
  { id: 5, part: 'c', p: [11, 1, 3], o: [0, -1, 0] }, { id: 6, part: 'c', p: [11, 6, 3], o: [0, 1, 0] }, { id: 7, part: 'd', p: [4, -0.15, 3], o: [0, 1, 0] }, { id: 8, part: 'd', p: [4, -3.15, 3], o: [0, -1, 0] }],
  joints: [[2, 3], [4, 5]], sides: [S('a', [5, 0, 3], 'x', 5), S('c', [11, 3.5, 3], 'y', 2.5), S('d', [4, -1.65, 3], 'y', 1.5)] };
const hw = J.walk(HAND), hn = C.build(HAND, hw), P = (x, y) => box([x, y, 1], 0.5);      // panel middles 2 m under the trays
const h1 = C.follow(hn, P(1, 0), P(11, 5)), h2 = C.follow(hn, P(4, -3), P(11, 5)), h3 = C.follow(hn, P(1, 0), P(3, 0)), h4 = C.follow(hn, P(1, 0), P(30, 0)), h5 = C.follow(hn, null, P(1, 0));
const hand = [['run 9 + arc + 4 + two drops of 2', h1.metres, 9 + Math.PI / 2 + 4 + 4], ['branch 2.85 + half the run\'s width 0.15 + 6 + arc + 4 + 4', h2.metres, 2.85 + 0.15 + 6 + Math.PI / 2 + 4 + 4], ['its branch is inferred', h2.inferred, 1], ['two panels under one run', h3.metres, 2 + 4],
  ['no tray near: 18 m and how far', h4.why === 'no_tray_near_to' ? 1 : 0, 1], ['an end not in the model', h5.why === 'from_not_in_model' ? 1 : 0, 1]];
hand.forEach(([n, g, w]) => { if (!near(g, w, 1e-6)) say(`§CR_HAND ${n}: got ${g}, want ${w}`); });

// ── the public model ──
const M = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'joint_walk_hospital_sprinkler.json.gz')))), net = C.build(M, J.walk(M));
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, any = () => M.sides[Math.floor(rnd() * M.sides.length)];
const panel = (s) => box([s.c[0], s.c[1], s.c[2] - 0.6], 0.2);
function relax(a, b) {      // the same question, asked the slow way: every link of the net until nothing gets shorter
  const D = new Float64Array(net.nodes.length).fill(Infinity), R = C.PANEL_REACH_M; let best = Infinity;
  const meets = (bx) => M.sides.filter((s) => d(s.c, mid(bx)) <= s.h[2] + R + 1).map((s) => { let bm = Infinity, bt = 0; const t0 = Math.max(-s.h[2], Math.min(s.h[2], sub(mid(bx), s.c).reduce((x, v, i) => x + v * s.ax[2][i], 0))); const f = (t) => { const p = s.c.map((v, i) => v + s.ax[2][i] * t); return len(p.map((v, i) => Math.max(bx.min[i] - v, 0, v - bx.max[i]))); };
    for (let i = -400; i <= 400; i++) { const t = s.h[2] * i / 400, m = f(t); if (m < bm) { bm = m; bt = t; } } if (f(t0) <= bm + 1e-6) { bt = t0; bm = f(t0); } const p = s.c.map((v, i) => v + s.ax[2][i] * bt); return { s, t: bt, face: bm, m: sq(p, mid(bx)) }; }).filter((x) => x.face <= R);
  const A = meets(a), B = meets(b), at = (x) => net.byPart.get(x.s.part).map((e) => ({ n: net.endNode.get(e.id), m: Math.abs(sub(e.p, x.s.c).reduce((q, v, i) => q + v * x.s.ax[2][i], 0) - x.t) }));
  A.forEach((x) => { at(x).forEach((q) => { D[q.n] = Math.min(D[q.n], x.m + q.m); }); B.forEach((y) => { if (x.s === y.s) best = Math.min(best, x.m + y.m + Math.abs(x.t - y.t)); }); });
  for (let ch = true; ch;) { ch = false; for (let i = 0; i < D.length; i++) if (D[i] < Infinity) for (const e of net.adj[i]) if (D[i] + e.m < D[e.to] - 1e-12) { D[e.to] = D[i] + e.m; ch = true; } }
  B.forEach((y) => at(y).forEach((q) => { best = Math.min(best, D[q.n] + q.m + y.m); })); return best;
}
function judge(short) {
  const rows = [];
  for (let i = 0; i < 120; i++) {
    const sa = any(); let sb = any(); if (i % 3) { const pc = (s) => net.piece[net.endNode.get(net.byPart.get(s.part)[0].id)], same = M.sides.filter((s) => s !== sa && pc(s) === pc(sa)); if (same.length) sb = same[Math.floor(rnd() * same.length)]; }      // two of three on one piece
    const a = panel(sa), b = panel(sb), r = C.follow(net, a, b); if (r.why) { rows.push({ kind: 'not', why: r.why, gap_m: r.gap_m === undefined ? -1 : r.gap_m, sure: i < 40 ? relax(a, b) === Infinity : true }); continue; }
    const q = r.points; let way = sq(mid(a), q[0]) + sq(q[q.length - 1], mid(b)); for (let k = 1; k < q.length; k++) way += d(q[k - 1], q[k]);
    rows.push({ kind: 'route', metres: r.metres * (short || 1), way, line: d(mid(a), mid(b)), other: i < 40 ? relax(a, b) : -1, adds: r.tray_m + r.drops_m + r.joints_m });
  }
  return rows;
}
// C6: joints of a route taken out, one at a time
let cuts = 0, worse = 0; for (let i = 0; i < 200 && cuts < 15; i++) { const a = panel(any()), b = panel(any()), r = C.follow(net, a, b); if (r.why || r.parts.length < 6) continue;
  const on = new Set(r.parts), js = M.joints.filter(([x, y]) => on.has(M.ends[x].part) && on.has(M.ends[y].part)), cut = js[js.length >> 1], m2 = Object.assign({}, M, { joints: M.joints.filter((j) => j !== cut) }), r2 = C.follow(C.build(m2, null), a, b); cuts++; if (r2.why === 'gap' || r2.metres >= r.metres - 1e-9) worse++; }
const ROWS = judge(), rt = ROWS.filter((r) => r.kind === 'route'), no = ROWS.filter((r) => r.kind === 'not');
say(`§CR_ROUTES asked=${ROWS.length} followed=${rt.length} gap=${no.filter((r) => r.why === 'gap').length} other=${no.filter((r) => r.why !== 'gap').length} metres_total=${rt.reduce((s, r) => s + r.metres, 0).toFixed(1)} longest=${Math.max(...rt.map((r) => r.metres)).toFixed(1)}`);
say(`§CR_CHECK worst_way_ratio=${Math.max(...rt.map((r) => r.metres / r.way)).toFixed(4)} searched_twice=${rt.filter((r) => r.other >= 0).length} differ=${rt.filter((r) => r.other >= 0 && !near(r.other, r.metres, 0.01)).length} joints_cut=${cuts} longer_or_gap=${worse}`);
const V = Witness('CABLE_ROUTE').population(() => ROWS)
  .schema({ type: 'object', required: ['kind'], properties: { kind: { enum: ['route', 'not'] }, metres: { type: 'number', exclusiveMinimum: 0 }, why: { enum: ['gap'] } } })
  .invariant(`C1 hand-made net ${hand.filter((h) => near(h[1], h[2], 1e-6)).length} of ${hand.length}`, () => hand.every((h) => near(h[1], h[2], 1e-6)))
  .invariant('C2 metres = the way through its points (arcs up to 12 % over their chords) = tray + drops + joints', (r) => r.filter((x) => x.kind === 'route').every((x) => x.metres >= x.way - 0.02 && x.metres <= x.way * 1.12 && near(x.adds, x.metres, 1e-6)))
  .invariant('C3 never shorter than the straight line', (r) => r.filter((x) => x.kind === 'route').every((x) => x.metres >= x.line - 1e-9))
  .invariant('C4 a second search finds the same metres, at least 10 routes', (r) => { const q = r.filter((x) => x.kind === 'route' && x.other >= 0); return q.length >= 10 && q.every((x) => near(x.metres, x.other, 0.01)); })
  .invariant('C5 both answers occur, and where it says gap no way exists', (r) => { const q = r.filter((x) => x.kind === 'not'); return q.length >= 10 && r.length - q.length >= 30 && q.every((x) => x.sure && x.gap_m > 0); })
  .invariant('C6 a joint taken out of a route makes it longer or a gap', () => cuts >= 10 && worse === cuts)
  .invariant('C7 no run is INCONCLUSIVE', () => C.followAll(net, []).verdict === 'INCONCLUSIVE')
  .redControl(() => judge(0.95))
  .run(say);
say(`§W_CABLE_ROUTE pass=${V.pass} fail=${V.fail} ran=${V.ran} verdict=${V.fail ? 'FAIL' : V.ran ? 'PASS' : 'INCONCLUSIVE'}${BR ? ' break=' + BR : ''}`);
