// ⚠ DO NOT REMOVE — WITNESS W-WALK-STEPS (prompts/NLP_GUIDED_CATEGORIES.md "P3 build spec — spoken steps and arrival"). READ viewer/tests/witness_walk_steps.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: walking there, the full step list opened only by a drag and the arrival was never noticed ("the clash is never reached"): a hands-busy walker had to look and touch.
//   The voice must say the steps passed (the box's own texts, in order, never the clash's place text) and, AT the clash, say so once and ask to share it — Share only after a yes.
// SCOPE: the REAL viewer/hud_cue.js pure rules (stepWords, arrivedAt) over a hand table set HERE; the REAL viewer/find_talk.js facade (arrived) + the REAL nl/voice.js (confirmAsk, its yes / no) over a page stub.
//   The page hook A._walkThereArrived is replayed here as its two calls (F.arrived, then v.confirmAsk with the turn) — it needs the DOM; the cue's tick that calls it is judged on the real page only by the logs.
// RUN: node viewer/tests/witness_walk_steps.js
//   S1 stepWords == the texts in between (first advance includes the entrance; rooms said; clash text never) · S2 arrivedAt: 1.9 m / dz 1.2 true; 2.1 m false; dz 2.5 false; not the last target false
//   S3 arrival: the exact line spoken, the walk-there moment off, yes / no only, "yes" -> Share ran ONCE; a second arrival -> null · S4 "no" -> Share never ran
//   MUT sayClash -> S1 · arriveAnywhere -> S2 · shareNoAsk -> S4
// VERDICT: §W-WALK-STEPS checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8'), HCsrc = fs.readFileSync(path.join(ROOT, 'viewer/hud_cue.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const loadHC = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console, Math, String, JSON, Object, Array, Number, RegExp, Float64Array, performance: { now: () => 0 } }, { filename: 'hud_cue.js' }); return m.exports; };
const HMUTS = { sayClash: ["S[k].kind !== 'clash' && S[k].text", 'S[k].text'], arriveAnywhere: ['var c = T[last]; return Math.hypot(c.x - pose.x, c.y - pose.y) < ARRIVE_M && Math.abs((c.z || 0) - (pose.z || 0)) < REACH_DZ;', 'return true;'] };
const LOG = path.join(__dirname, 'witness_walk_steps.log'), out = []; const S = m => { out.push(m); console.log(m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const LINE = 'You are at the clash. Do you want to share this clash?';
// the hand table (independent truth): entrance door, a room, door 2, stairs, door 3, the clash
const STEPS = [{ kind: 'door', x: 0, y: 0, z: 0, text: 'Enter through the main door.' }, { kind: 'room', x: 3, y: 0, z: 0, text: 'Walk through Lobby.' }, { kind: 'door', x: 6, y: 0, z: 0, text: 'Go through door 2.' },
  { kind: 'stairs', x: 9, y: 0, z: 0, text: 'Take the stairs.' }, { kind: 'door', x: 12, y: 0, z: 3.5, text: 'Go through door 3.' }, { kind: 'clash', x: 15, y: 0, z: 6.0, text: 'Level 2, Office 201, in the wall near the window.' }];
// T (non-room) = [door0, door2, stairs, door3, clash] -> idx 0..4

function judgePure(H) {
  const w = (a, b) => H.stepWords(STEPS, a, b);
  const s1 = { e01: w(0, 1), e13: w(1, 3), e34: w(3, 4), e22: w(2, 2), e04: w(0, 4) };
  const want = { e01: ['Enter through the main door.', 'Walk through Lobby.', 'Go through door 2.'], e13: ['Take the stairs.', 'Go through door 3.'], e34: [], e22: [], e04: ['Enter through the main door.', 'Walk through Lobby.', 'Go through door 2.', 'Take the stairs.', 'Go through door 3.'] };
  const ok1 = Object.keys(want).every(k => eq(s1[k], want[k]));
  const a = (x, z, idx) => H.arrivedAt({ x, y: 0, z }, STEPS, idx);
  const s2 = { at19: a(15 - 1.9, 4.8, 4), at21: a(15 - 2.1, 4.8, 4), dz25: a(15, 3.5, 4), notLast: a(12, 3.5, 3), farNotLast: a(0, 0, 3) };
  const ok2 = s2.at19 === true && s2.at21 === false && s2.dz25 === false && s2.notLast === false && s2.farNotLast === false;
  return { S1: [ok1, JSON.stringify(s1)], S2: [ok2, JSON.stringify(s2) + ' (ARRIVE_M=' + H.ARRIVE_M + ' REACH_DZ=' + H.REACH_DZ + ')'] };
}
function rig(FT, mut) {
  const page = { rows: [3, 4], at: null, on: false, said: [], shares: 0, logs: [] };
  const F = FT.facade({ mut, log: m => page.logs.push(m), terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }, { t: 'how many doors', dq: 'count' }],
    run: async t => ({ verdict: 'OK', summary: '1 — ' + t, plan: null }),
    listOpen: async () => { page.at = page.rows[0]; return { ok: true, rows: page.rows.length, id: page.at, text: 'Clash 1 of 2: wall and beam.' }; },
    listRows: () => page.rows.slice(), listAt: () => page.at, listFrame: id => { page.at = id; return { id, pos: 1, of: 2, text: 'Clash.' }; },
    rowsOnScreen: () => [], clear() {}, forget() {}, share: async () => { page.shares++; return { ok: true, text: 'Sharing this clash.' }; },
    walkThere: async () => { page.on = true; return { ok: true, steps: 5 }; }, walkThereOn: () => page.on, walkStep: async () => ({ steps: 1 }), recalibrate: async () => ({ ok: true }), glasses: () => false });
  const eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 1, ask: t => F.ask(t), log: m => page.logs.push(m), silenceMs: 1e9, idleStopMs: 1e9 });
  return { page, F, v };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function arrive(r) { const t = r.F.arrived(); const asked = t ? r.v.confirmAsk(t.confirm, t.text) : false; await sleep(30); return { t, asked }; }   // = A._walkThereArrived
async function judgeVoice(FT, mut) {
  const a = rig(FT, mut); await a.v.start(); await a.v.final('clash'); await a.v.final('yes'); await sleep(30);
  const pre = { on: a.page.on, walking: a.F.walkingNow() }; a.page.said.length = 0;
  const r1 = await arrive(a); const ph = a.v.phrases().slice().sort(), said = a.page.said.slice(), wkAfter = a.F.walkingNow(), shares0 = a.page.shares;
  await a.v.final('yes'); await sleep(30); const sharesYes = a.page.shares; const r2 = a.F.arrived(); a.v.stop();
  const b = rig(FT, mut); await b.v.start(); await b.v.final('clash'); await b.v.final('yes'); await sleep(30); await arrive(b); await b.v.final('no'); await sleep(30); const sharesNo = b.page.shares; b.v.stop();
  const S3 = [pre.on && pre.walking === 'walking' && !!r1.t && r1.asked && eq(said, [LINE]) && wkAfter === null && eq(ph, ['no', 'yes']) && shares0 === 0 && sharesYes === 1 && r2 === null,
    'pre=' + JSON.stringify(pre) + ' asked=' + r1.asked + ' said=' + JSON.stringify(said) + ' walkingAfter=' + wkAfter + ' phrases=' + JSON.stringify(ph) + ' shares before yes=' + shares0 + ' after yes=' + sharesYes + ' second arrival=' + JSON.stringify(r2)];
  const S4 = [sharesNo === 0, '"no" to the arrival question: shares=' + sharesNo];
  return { S3, S4 };
}
(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, v) => { checks++; if (!v[0]) fail++; S((v[0] ? 'PASS ' : 'FAIL ') + id + ' ' + v[1]); };
  try {
    const P = judgePure(loadHC(HCsrc)); ck('S1', P.S1); ck('S2', P.S2);
    const Q = await judgeVoice(loadFT(FTsrc), null); ck('S3', Q.S3); ck('S4', Q.S4);
    for (const [mut, k] of [['sayClash', 'S1'], ['arriveAnywhere', 'S2']]) { const src = HCsrc.replace(HMUTS[mut][0], () => HMUTS[mut][1]), applied = src !== HCsrc; const v = judgePure(loadHC(src))[k];
      const caught = applied && !v[0]; if (caught) red++; S('RED ' + mut + ' applied=' + applied + ' ' + k + ' ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); }
    { const v = (await judgeVoice(loadFT(FTsrc), 'shareNoAsk')).S4; const caught = !v[0]; if (caught) red++; S('RED shareNoAsk S4 ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-WALK-STEPS checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 3 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
