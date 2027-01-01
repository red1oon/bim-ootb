// ⚠ DO NOT REMOVE — W-JOINT-WALK (bim-compiler prompts/datacentre_cabling.md §B2). READ THE LOG (common/tests/logs/witness_joint_walk*.log); an exit code is not evidence.
// PROVES: common/joint_walk.js the four rules and the steps
// ISSUE it proves or disproves: "a joint the model does not state cannot be found from the open ends without inventing some".
// Method: a real model that states its joints (the public Hospital sprinkler pipes, ends and boxes only). Parts and tees are TAKEN OUT of it; the walker, which never sees them, must pair their neighbours again. Truth = the model's own statement.
//   J1 parts taken out: the pairs proposed are right, and most are found      J2 tees taken out: the branch is put on the right straight part      J3 a branch or an overlap is not met by chance: ends whose partner is stated, asked too
//   J4 every open end is visited exactly once, and joined + left = open       J5 hand-made cases: each rule, a tie refused, 3 cm is not a branch, an end face is not a side, along the run is not into it      J6 nothing open = INCONCLUSIVE
// Red controls: every end axis turned round (built in) · JW_BREAK=notie · JW_BREAK=sidefar
// The same judge runs on a private model outside the repository:  JW_MODEL=<ends.json> node common/tests/witness_joint_walk.js   (counts only)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { Witness } = require('../../witness_kit/contract.js');
const BR = process.env.JW_BREAK || '', FILE = process.env.JW_MODEL || path.join(__dirname, 'fixtures', 'joint_walk_hospital_sprinkler.json.gz');
const LOGD = path.join(__dirname, 'logs'); fs.mkdirSync(LOGD, { recursive: true });
const LOGF = process.env.JW_MODEL ? null : path.join(LOGD, 'witness_joint_walk' + (BR ? '_break_' + BR : '') + '.log'); if (LOGF) fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); if (LOGF) fs.appendFileSync(LOGF, m + '\n'); };
function load() {
  let src = fs.readFileSync(path.join(__dirname, '..', 'joint_walk.js'), 'utf8');
  const swap = (a, b) => { if (!src.includes(a)) throw new Error('JW_BREAK: not in the module any more: ' + a); src = src.replace(a, b); };
  if (BR === 'notie') swap('found.length > 1 &&', 'false &&');
  if (BR === 'sidefar') swap('var SIDE_REACH_M = 0.02', 'var SIDE_REACH_M = 1.0');
  const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports;
}
const J = load(), raw = fs.readFileSync(FILE), MODEL = JSON.parse(FILE.endsWith('.gz') ? zlib.gunzipSync(raw) : raw);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((x, i) => x - b[i]), len = (a) => Math.sqrt(dot(a, a));
const E = new Map(MODEL.ends.map((e) => [e.id, e])), mate = new Map(), byPart = new Map();
MODEL.joints.forEach(([a, b]) => { mate.set(a, b); mate.set(b, a); });
MODEL.ends.forEach((e) => { if (!byPart.has(e.part)) byPart.set(e.part, []); byPart.get(e.part).push(e); });
const stated = (p) => byPart.get(p).every((e) => mate.has(e.id)), S = new Map(MODEL.sides.map((s) => [s.part, s]));
let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
function apart(parts, n) {     // n of them, no two with a common neighbour
  const a = parts.slice(), near = new Set(), out = []; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  for (const p of a) { const nb = [p, ...byPart.get(p).map((e) => E.get(mate.get(e.id)).part)]; if (nb.some((x) => near.has(x))) continue; nb.forEach((x) => near.add(x)); out.push(p); if (out.length >= n) break; }
  return out;
}
const without = (gone) => ({ ends: MODEL.ends.filter((e) => !gone.has(e.part)), joints: MODEL.joints.filter((j) => !gone.has(E.get(j[0]).part) && !gone.has(E.get(j[1]).part)), sides: MODEL.sides.filter((s) => !gone.has(s.part)) });
const turned = (m) => Object.assign({}, m, { ends: m.ends.map((e) => Object.assign({}, e, { o: e.o.map((v) => -v) })) });

const TWO = apart([...byPart.keys()].filter((p) => byPart.get(p).length === 2 && stated(p)), 1500), TEES = [];
const tees = new Map(); for (const [p, es] of byPart) { if (es.length !== 3 || !stated(p)) continue;
  for (let i = 0; i < 3; i++) { const [a, b] = es.filter((_, k) => k !== i), c = es[i], s = S.get(E.get(mate.get(a.id)).part); if (s && dot(a.o, b.o) < -0.999 && Math.abs(dot(a.o, c.o)) < 0.3) { tees.set(p, [a, b, c, s]); break; } } }
apart([...tees.keys()], 600).forEach((p) => TEES.push([p, ...tees.get(p)]));
const REACH = 1;
function judge(turn) {
  const rows = [], t = turn ? turned : (m) => m;
  { const m = without(new Set(TWO)), r = J.walk(t(m), { reach_m: REACH }), got = new Map(); r.joined.forEach((s) => { got.set(s.end, s); if (s.to !== null) got.set(s.to, Object.assign({}, s, { to: s.end })); });
    TWO.forEach((p) => { const [x, y] = byPart.get(p), a = mate.get(x.id), b = mate.get(y.id), ga = got.get(a), gb = got.get(b), ok = !!ga && ga.to === b;
      rows.push({ kind: 'part', within: len(sub(x.p, y.p)) <= REACH, found: ok, wrong: !ok && !!((ga && ga.to !== null) || (gb && gb.to !== null)), to_side: (ga && ga.rule === 'side' ? 1 : 0) + (gb && gb.rule === 'side' ? 1 : 0) }); }); }
  { const m = without(new Set(TEES.map((x) => x[0]))), want = [];      // the way through closed as one straight part
    TEES.forEach(([, a, b, c, s], i) => { const A = E.get(mate.get(a.id)), B = E.get(mate.get(b.id)), id = 'v' + i;
      m.ends.push({ id: id + 'a', part: id, p: A.p, o: A.o.map((v) => -v) }, { id: id + 'b', part: id, p: B.p, o: B.o.map((v) => -v) }); m.joints.push([A.id, id + 'a'], [B.id, id + 'b']);
      const q = E.get(mate.get(c.id)), mid = A.p.map((v, k) => (v + B.p[k]) / 2);
      // the tee stood between the branch and the run: the branch is carried to the run's face, as a model without the tee has it
      const face = Math.abs(dot(q.o, s.ax[0])) * s.h[0] + Math.abs(dot(q.o, s.ax[1])) * s.h[1], gap = dot(sub(mid, q.p), q.o) - face, e = m.ends.find((z) => z.id === q.id);
      m.ends[m.ends.indexOf(e)] = Object.assign({}, e, { p: e.p.map((v, k) => v + e.o[k] * gap) });
      m.sides.push({ part: id, c: mid, ax: s.ax, h: [s.h[0], s.h[1], len(sub(B.p, A.p)) / 2] }); want.push([q.id, id]); });
    const r = J.walk(t(m), { reach_m: REACH }), got = new Map(r.joined.map((s) => [s.end, s]));
    want.forEach(([e, id]) => { const g = got.get(e), ok = !!g && g.rule === 'side' && g.part === id; rows.push({ kind: 'tee', within: true, found: ok, wrong: !!g && !ok, to_side: 0 }); }); }
  return rows;
}
const count = (rows) => { const p = rows.filter((r) => r.kind === 'part'), w = p.filter((r) => r.within), t = rows.filter((r) => r.kind === 'tee'), n = (a, k) => a.filter((r) => r[k]).length;
  return { parts: w.length, back: n(w, 'found'), found: n(p, 'found'), wrong: n(p, 'wrong'), side: p.reduce((s, r) => s + r.to_side, 0), tees: t.length, teeBack: n(t, 'found'), teeWrong: n(t, 'wrong') }; };

// J3: ends whose partner is stated. Their own part, its neighbours and theirs are left out; what is met after that is chance
function chance() {
  const nb = new Map(), add = (p, q) => { if (!nb.has(p)) nb.set(p, new Set()); nb.get(p).add(q); }; MODEL.joints.forEach((j) => { const p = E.get(j[0]).part, q = E.get(j[1]).part; add(p, q); add(q, p); });
  const cell = 3, g = new Map(), c = (v) => Math.floor(v / cell); MODEL.sides.forEach((s) => { const r = [0, 1, 2].map((i) => [0, 1, 2].reduce((t, k) => t + Math.abs(s.ax[k][i]) * s.h[k], 0));
    for (let x = c(s.c[0] - r[0]); x <= c(s.c[0] + r[0]); x++) for (let y = c(s.c[1] - r[1]); y <= c(s.c[1] + r[1]); y++) for (let z = c(s.c[2] - r[2]); z <= c(s.c[2] + r[2]); z++) { const k = x + ',' + y + ',' + z; if (!g.has(k)) g.set(k, []); g.get(k).push(s); } });
  const o = { joined: [0, 0, 0], open: [0, 0, 0] }, ge = new Map(); MODEL.ends.forEach((e) => { const k = e.p.map(c).join(); if (!ge.has(k)) ge.set(k, []); ge.get(k).push(e); });
  MODEL.ends.forEach((e) => { const k = o[mate.has(e.id) ? 'joined' : 'open'], near = new Set([e.part]); k[0]++; (nb.get(e.part) || []).forEach((q) => { near.add(q); nb.get(q).forEach((w) => near.add(w)); });
    const L = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) (g.get((c(e.p[0]) + i) + ',' + (c(e.p[1]) + j) + ',' + (c(e.p[2]) + l)) || []).forEach((s) => L.add(s));
    for (const s of L) if (!near.has(s.part) && J.fitSide(e, s, J.SIDE_REACH_M)) { k[1]++; break; }
    let ov = false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) for (const q of ge.get([c(e.p[0]) + i, c(e.p[1]) + j, c(e.p[2]) + l].join()) || []) { if (ov || near.has(q.part) || (!mate.has(e.id) && mate.has(q.id))) continue; const f = J.fitEnds(e, q, 0.001); if (f && f.rule === 'overlap') ov = true; }
    if (ov) k[2]++; });
  return o;
}
const end = (id, part, p, o) => ({ id, part, p, o }), BOX = { part: 'run', c: [0, 0, 0], ax: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], h: [0.15, 0.05, 2] };
const rule = (ends, sides, o) => { const r = J.walk({ ends, joints: [], sides: sides || [] }, o); return r.steps.map((s) => s.rule).join('+'); };
const HAND = [
  ['touch', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [0, 0, 0.001], [0, 1, 0])]), 'touch'],
  ['straight', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [0.5, 0, 0], [-1, 0, 0])]), 'straight'],
  ['straight, back to back', rule([end(1, 'a', [0, 0, 0], [-1, 0, 0]), end(2, 'b', [0.5, 0, 0], [1, 0, 0])]), 'none+none'],
  ['bend', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [0.4, 0.3, 0], [0, -1, 0])]), 'bend'],
  ['pushed 6 cm into each other', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [-0.06, 0, 0], [-1, 0, 0])]), 'overlap'],
  ['30 cm past each other: not an overlap', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [-0.3, 0, 0], [-1, 0, 0])]), 'none+none'],
  ['a bend, one end on the corner itself', rule([end(1, 'a', [0, 0, 0], [0, 0, 1]), end(2, 'b', [0.056, 0, 0], [-1, 0, 0])]), 'bend'],
  ['beyond the reach', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [1.2, 0, 0], [-1, 0, 0])]), 'none+none'],
  ['10 cm apart when no gap may be closed', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [0.1, 0, 0], [-1, 0, 0])], [], { reach_m: 0 }), 'none+none'],
  ['one point when no gap may be closed', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [0, 0, 0.001], [0, 1, 0])], [], { reach_m: 0 }), 'touch'],
  ['pushed 15 cm into each other when no gap may be closed', rule([end(1, 'a', [0.01, 0, 0], [1, 0, 0]), end(2, 'b', [-0.14, 0, 0], [-1, 0, 0])], [], { reach_m: 0 }), 'overlap'],
  ['two as near: refused', rule([end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [0.5, 0.004, 0], [-1, 0, 0]), end(3, 'c', [0.5, -0.004, 0], [-1, 0, 0])]), 'tie+not_mutual+not_mutual'],
  ['side, 1 cm off', rule([end(1, 'a', [0.5, 0.17, 0], [0, -1, 0])], [BOX]), 'side'],
  ['side, 4 cm off: not a branch', rule([end(1, 'a', [0.5, 0.20, 0], [0, -1, 0])], [BOX]), 'none'],
  ['the run\'s own end face is not a side', rule([end(1, 'a', [2.01, 0, 0], [-1, 0, 0])], [BOX]), 'none'],
  ['facing away from the side', rule([end(1, 'a', [0.5, 0.17, 0], [0, 1, 0])], [BOX]), 'none']];

const C = count(judge(false)), CH = chance(), W = J.walk(MODEL, { reach_m: REACH }), idsOnce = new Set(); let twice = 0;
W.steps.forEach((s) => [s.end, s.to].forEach((x) => { if (x === undefined || x === null) return; if (idsOnce.has(x)) twice++; idsOnce.add(x); }));
const pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'none';
say(`§JW_PARTS taken_out_within_reach=${C.parts} put_back=${C.back} (${pc(C.back, C.parts)}) proposed_right=${C.found} proposed_wrong=${C.wrong} gone_to_a_side=${C.side}`);
const SAME = TWO.filter((p) => { const [x, y] = byPart.get(p); return len(sub(x.p, y.p)) <= REACH && dot(E.get(mate.get(x.id)).o, E.get(mate.get(y.id)).o) > 0.95; }).length;
say(`§JW_MISSED within_reach=${C.parts - C.back} of_which_both_neighbours_point_the_same_way=${SAME} (a turn back on itself: no rule can infer it, so it is left open)`);
say(`§JW_TEES taken_out=${C.tees} branch_put_back=${C.teeBack} (${pc(C.teeBack, C.tees)}) on_another_part=${C.teeWrong}`);
say(`§JW_CHANCE side_reach_m=${J.SIDE_REACH_M} stated_ends=${CH.joined[0]} met_by_chance=${CH.joined[1]} (${pc(CH.joined[1], CH.joined[0])}) open_ends=${CH.open[0]} met=${CH.open[1]} | overlap_m=${J.OVERLAP_M} stated_ends_by_chance=${CH.joined[2]} (${pc(CH.joined[2], CH.joined[0])}) open_ends=${CH.open[2]}`);
say(`§JW_WALK open=${W.open} joined=${W.joined.length} left=${W.left.length} visited=${idsOnce.size} twice=${twice} pieces=${W.before.count}>${W.after.count} largest=${W.before.largest}>${W.after.largest}`);
HAND.forEach(([n, got, want]) => { if (got !== want) say(`§JW_HAND ${n}: got ${got}, want ${want}`); });
const V = Witness('JOINT_WALK').population(() => judge(false))
  .schema({ type: 'object', required: ['kind', 'within', 'found', 'wrong'], properties: { kind: { enum: ['part', 'tee'] }, within: { type: 'boolean' }, found: { type: 'boolean' }, wrong: { type: 'boolean' } } })
  .invariant('J1 enough parts and tees were judged (200 and 50 at least)', (r) => { const c = count(r); return c.parts >= 200 && c.tees >= 50; })
  .invariant('J1 of the pairs proposed 98 % are right, and 3 of 4 parts within reach are put back', (r) => { const c = count(r); return c.found / (c.found + c.wrong) >= 0.98 && c.back / c.parts >= 0.75; })
  .invariant('J2 19 of 20 branches are put on their own run, at most 1 in 100 on another part', (r) => { const c = count(r); return c.teeBack / c.tees >= 0.95 && c.teeWrong / c.tees <= 0.01; })
  .invariant('J3 a side, or an overlap, is met by chance by fewer than 1 stated end in 1,000', () => CH.joined[1] / CH.joined[0] < 0.001 && CH.joined[2] / CH.joined[0] < 0.001)
  .invariant('J4 every open end visited once, joined + left = open', () => twice === 0 && idsOnce.size === W.open && W.steps.length === W.joined.length + W.left.length && W.joined.every((s) => s.inferred === true))
  .invariant(`J5 hand-made cases ${HAND.filter((h) => h[1] === h[2]).length} of ${HAND.length}`, () => HAND.every((h) => h[1] === h[2]))
  .invariant('J6 nothing open is INCONCLUSIVE, never a pass', () => J.walk({ ends: [end(1, 'a', [0, 0, 0], [1, 0, 0]), end(2, 'b', [0, 0, 0], [-1, 0, 0])], joints: [[1, 2]], sides: [] }).verdict === 'INCONCLUSIVE' && W.verdict === 'WALKED')
  .redControl(() => judge(true))
  .run(say);
say(`§W_JOINT_WALK pass=${V.pass} fail=${V.fail} ran=${V.ran} verdict=${V.fail ? 'FAIL' : V.ran ? 'PASS' : 'INCONCLUSIVE'}${BR ? ' break=' + BR : ''}`);
