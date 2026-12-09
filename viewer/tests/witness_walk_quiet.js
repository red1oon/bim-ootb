// ⚠ DO NOT REMOVE — WITNESS W-WALK-QUIET (prompts/NLP_GUIDED_CATEGORIES.md "P1 build spec — walking there is not silence"). READ viewer/tests/witness_walk_quiet.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: walking to a clash is quiet. Before P1 the person's-silence clock ran during walk there (8 s: "I didn't hear anything." + 2 offers; 30 s more: the mic off, "Tap Talk to speak again."),
//   and during camera motion it skipped only the line, not the time-out — a hands-busy walker had to touch the phone. While walking there / the view moving, nothing may be said and the mic must stay on;
//   when the walk ends the clock must count afresh.
// SCOPE: the REAL viewer/find_talk.js facade + the REAL nl/voice.js (its own timers, shortened by its silenceMs / idleStopMs options) over a page stub that only counts what the page would be told
//   (the same stub shape as viewer/tests/witness_walk_there.js). Not judged here: the real page (probe_walk_there.js), real speech.
// RUN: node viewer/tests/witness_walk_quiet.js
//   Q1 control — nothing on: the silence line comes, then the mic goes off (the clock runs; else INCONCLUSIVE) · Q2 walk there on ("clash", "yes"): 10x the clocks pass, no silence line, no mic-off, still listening,
//   "§NL_VOICE silence held reason=walking" logged once · Q3 the walk ends: the silence line within ~1 clock, then the mic off · Q4 camera motion ("zoom", moving): no line, no mic-off while it moves
//   MUT walkSilence (the hold removed in nl/voice.js) -> Q2 must FAIL · walkEndEarly (no fresh clock at the walk's end) -> Q3 must FAIL
// VERDICT: §W-WALK-QUIET checks=<n> fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const LOG = path.join(__dirname, 'witness_walk_quiet.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIL = 120, IDLE = 240, SILENCE = "I didn't hear anything.", TIMEOUT = "I've stopped listening. Tap Talk to speak again.";

function rig(FT, mut) {
  const page = { rows: [3, 4, 7], at: null, on: false, moving: null, said: [], logs: [], states: [] };
  const F = FT.facade({ mut, log: m => page.logs.push(m), terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'how many doors', dq: 'count' }],
    run: async t => ({ verdict: 'OK', summary: '1 — ' + t, plan: null }),
    listOpen: async () => { page.at = page.rows[0]; return { ok: true, rows: page.rows.length, id: page.at, text: 'Clash 1 of 3: wall and beam.' }; },
    listRows: () => page.rows.slice(), listAt: () => page.at, listFrame: id => { page.at = id; return { id, pos: page.rows.indexOf(id) + 1, of: page.rows.length, text: 'Clash.' }; },
    rowsOnScreen: () => [], clear() {}, forget() {},
    walkThere: async () => { page.on = true; return { ok: true, steps: 3 }; }, walkThereOn: () => page.on, walkStep: async () => ({ steps: 1 }), recalibrate: async () => ({ ok: true }), glasses: () => false,
    camera: (f, d) => { page.moving = { f, d }; return true; }, cameraMoving: () => page.moving, cameraStop: () => { page.moving = null; }, cameraReady: () => true });
  const eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 1, ask: t => F.ask(t),
    log: m => page.logs.push(m), onState: e => page.states.push(e), silenceMs: SIL, idleStopMs: IDLE });
  return { page, F, v, off: () => page.states.some(e => e.kind === 'mic-off'), phase: () => v.state().phase, silences: () => page.said.filter(x => x === SILENCE).length };
}
async function settle(r) { for (let i = 0; i < 50 && r.v.state().walking; i++) await sleep(20); }   // let any offer walk end (walkWait 1 ms) so the clock is the only thing left running

async function scenario(FT, mut) {
  const R = {};
  // Q1 control
  { const a = rig(FT, mut); await a.v.start(); await settle(a); a.page.said.length = 0; await sleep(SIL + IDLE + 400);
    R.q1 = { silences: a.silences(), off: a.off(), phase: a.phase(), timeoutLine: a.page.said.includes(TIMEOUT) }; a.v.stop(); }
  // Q2 + Q3 walk there
  { const b = rig(FT, mut); await b.v.start(); await b.v.final('clash'); await b.v.final('yes'); await settle(b);
    R.q2pre = { on: b.page.on, wt: !!b.F.walkingNow && b.F.walkingNow() };
    b.page.said.length = 0; const s0 = b.page.states.length; await sleep(10 * (SIL + IDLE));
    R.q2 = { on: b.page.on, silences: b.silences(), off: b.page.states.slice(s0).some(e => e.kind === 'mic-off'), phase: b.phase(), held: b.page.logs.filter(l => /§NL_VOICE silence held reason=walking/.test(l)).length, said: b.page.said.slice(0, 4) };
    b.page.on = false; const t0 = Date.now(); let tLine = null; for (let i = 0; i < 400 && tLine == null; i++) { if (b.silences() > 0) tLine = Date.now() - t0; else await sleep(10); }
    await sleep(IDLE + 400); R.q3 = { tLine, off: b.off(), phase: b.phase() }; b.v.stop(); }
  // Q4 camera motion
  { const c = rig(FT, mut); await c.v.start(); await settle(c); await c.v.final('zoom'); await settle(c);
    R.q4pre = { moving: !!c.page.moving }; c.page.said.length = 0; const s0 = c.page.states.length; await sleep(6 * (SIL + IDLE));
    R.q4 = { moving: !!c.page.moving, silences: c.silences(), off: c.page.states.slice(s0).some(e => e.kind === 'mic-off'), phase: c.phase(), held: c.page.logs.filter(l => /§NL_VOICE silence held reason=moving/.test(l)).length }; c.v.stop(); }
  return R;
}
const J = {
  Q1: R => [R.q1.silences >= 1 && R.q1.off && R.q1.timeoutLine, 'control (nothing on): ' + JSON.stringify(R.q1)],
  Q2: R => [R.q2pre.on && R.q2.on && R.q2.silences === 0 && !R.q2.off && R.q2.phase === 'listening' && R.q2.held === 1, 'walking there (pre ' + JSON.stringify(R.q2pre) + '): ' + JSON.stringify(R.q2)],
  Q3: R => [R.q3.tLine != null && R.q3.tLine >= SIL - 20 && R.q3.tLine <= 2 * SIL + 150 && R.q3.off, 'walk ended: silence line after ' + R.q3.tLine + ' ms (a FRESH clock: >= ' + SIL + ', <= ' + (2 * SIL) + '), then mic off=' + R.q3.off],
  Q4: R => [R.q4pre.moving && R.q4.moving && R.q4.silences === 0 && !R.q4.off && R.q4.phase === 'listening' && R.q4.held === 1, 'camera moving (pre ' + JSON.stringify(R.q4pre) + '): ' + JSON.stringify(R.q4)] };
(async () => {
  let checks = 0, fail = 0, red = 0, vac = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const R = await scenario(loadFT(FTsrc), null);
    if (!(R.q1.silences >= 1 && R.q1.off)) { vac = true; S('§W-WALK-QUIET VACUOUS the control clock never ran: ' + JSON.stringify(R.q1)); }
    for (const k of Object.keys(J)) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
    for (const [mut, k] of [['walkSilence', 'Q2'], ['walkEndEarly', 'Q3']]) { const M = await scenario(loadFT(FTsrc), mut); let v; try { v = J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
      if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-WALK-QUIET checks=' + checks + ' fail=' + fail + ' red=' + red + '/2 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 2 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
