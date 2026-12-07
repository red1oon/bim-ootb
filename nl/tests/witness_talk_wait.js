// ⚠ DO NOT REMOVE — WITNESS W-TALK-WAIT (2026-12-07, prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait" item 4). READ nl/tests/witness_talk_wait.log AFTER EVERY RUN; the exit code is not evidence.
// OWNER 2026-12-07: "When something is loading or slow 'Please wait'". ISSUE: a wait the VOICE caused (a run through ask(), the recogniser model's load) was silent — the person could not tell a slow answer from a dead app.
// THE TRUTH (independent of voice.js): a planted ask() that resolves after a KNOWN delay; the delays are chosen relative to the witness's own threshold (waitMs 60): fast 8 ms (< threshold), slow 260 ms (> 4x threshold).
//   T1 slow run -> the wait line is SHOWN and SPOKEN exactly once, BEFORE the answer, then the answer; `§TALK_WAIT said=true`, ms >= threshold
//   T2 fast run -> the wait line is NOT said; `§TALK_WAIT said=false` is still logged (the measurement source)
//   T3 two slow runs in a row -> once EACH (2 in all, not one per tick)
//   T4 the mic stopped before the threshold -> not said (Talk is not ON)
//   T5 a slow recogniser MODEL load (engine.prepare) -> said once, then the mic listens
//   T6 speaker off -> the line is shown, nothing spoken; `spoken=false`
//   MUT (each must make ITS check FAIL): said on a fast run -> T2 · repeated (an interval) -> T3 · said with the mic off -> T4 · the model load not waited -> T5
//   INCONCLUSIVE when a check judged nothing or a mutant is not detected — never PASS.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const TC = require(path.join(ROOT, 'common/talk/talk_core.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'nl/voice.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: TC, console, setTimeout, clearTimeout, setInterval, clearInterval, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, URLSearchParams }); return m.exports; };
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_talk_wait.log')); const L = s => { console.log(s); LOG.write(s + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WAIT = 60, FAST = 8, SLOW = 260, LINE = 'Please wait.', NAMES = ['how many doors', 'show slabs', 'show stairs'];
function rig(V, o) {
  o = o || {}; const said = [], ev = [], logs = [], states = []; let H = null;
  const eng = { name: 'fake', prepare: async () => { if (o.prepareMs) await sleep(o.prepareMs); return true; }, start: async h => { H = h; }, setPhrases: async () => {}, stop: () => {}, flush: () => {}, level: () => 0 };
  const core = { S: { base: {} }, flat: () => NAMES.concat(TC.KEYS), consequenceOf: () => 'safe', choicesNow: () => NAMES.slice(), grammarExtra: () => [], sayOf: t => t && t.say || null };
  const delay = o.delay || (() => FAST);
  const vc = V.create({ core, engine: eng, say: t => { said.push(t); ev.push('say:' + t); return Promise.resolve(); }, cancelSpeech: () => {}, canSpeak: () => o.speakerOff ? false : true, walkWhen: () => false, walkWait: 5000,
    ask: async q => { await sleep(delay(q)); ev.push('answer:' + q); return { kind: 'info', q, say: 'reply to ' + q }; }, log: s => logs.push(s), onState: e => { states.push(e); }, waitMs: WAIT, silenceMs: 60000, idleStopMs: 90000 });
  return { vc, said, ev, logs, states, hear: async t => { await H.final(t, null); }, H: () => H };
}
const waits = (r, what) => r.logs.filter(l => /^§TALK_WAIT /.test(l) && (what ? l.includes('what=' + JSON.stringify(what)) : !l.includes('what="voice model"'))), pleases = r => r.said.filter(t => t === LINE).length, shown = r => r.states.filter(s => s.kind === 'line' && s.text === LINE).length;
(async () => {
  let fail = 0, vac = 0, red = 0, redN = 0; const R = {};
  const ok = (id, c, m, vacuous) => { if (vacuous) vac++; else if (!c) fail++; R[id] = !!c && !vacuous; L((vacuous ? 'INCONCLUSIVE ' : c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const mut = async (name, from, to, id, check) => {
    redN++; if (SRC.split(from).length !== 2) { vac++; L(`INCONCLUSIVE ${name} mutation pattern not found exactly once`); return; }
    const Vm = load(SRC.replace(from, to)); let good; try { good = await check(Vm); } catch (e) { good = false; } const killed = !good;
    if (killed) red++; else fail++; L(`${killed ? 'PASS' : 'FAIL'} ${name} mutant -> ${id} ${killed ? 'FAILS as it must' : 'STILL PASSES — the check cannot see this defect'}`); };
  // each check returns a list of defects (empty = good)
  const t1 = async V => { const r = rig(V, { delay: () => SLOW }); await r.vc.start(); await r.hear('show slabs'); const bad = [], w = waits(r)[0] || '';
    const i = r.ev.indexOf('say:' + LINE), j = r.ev.indexOf('answer:show slabs'), k = r.ev.indexOf('say:reply to show slabs');
    if (pleases(r) !== 1) bad.push('spoken ' + pleases(r) + ' times, wanted 1'); if (shown(r) !== 1) bad.push('shown ' + shown(r) + ' times, wanted 1');
    if (!(i >= 0 && j > i && k > j)) bad.push('order wrong: ' + JSON.stringify(r.ev)); const m = /ms=(\d+) said=true what="show slabs" spoken=true/.exec(w); if (!m) bad.push('no §TALK_WAIT said=true line: ' + JSON.stringify(waits(r))); else if (+m[1] < WAIT) bad.push('ms ' + m[1] + ' < threshold'); return { bad, w }; };
  { const r = await t1(load(SRC)); ok('T1', !r.bad.length, `a ${SLOW} ms run (threshold ${WAIT} ms) says "${LINE}" once (shown + spoken) BEFORE the answer; ${r.w} ${r.bad.join(' | ')}`); }
  const t2 = async V => { const r = rig(V, { delay: () => FAST }); await r.vc.start(); await r.hear('show slabs'); const bad = [];
    if (pleases(r) !== 0 || shown(r) !== 0) bad.push('said on a fast run'); const w = waits(r); if (w.length !== 1 || !/said=false what="show slabs"/.test(w[0])) bad.push('the fast wait is not logged as said=false: ' + JSON.stringify(w)); if (!r.said.includes('reply to show slabs')) bad.push('no answer'); return { bad, w: w[0] }; };
  { const r = await t2(load(SRC)); ok('T2', !r.bad.length, `an ${FAST} ms run says nothing, still logs ${r.w} ${r.bad.join(' | ')}`); }
  const t3 = async V => { const r = rig(V, { delay: () => SLOW }); await r.vc.start(); await r.hear('show slabs'); await r.hear('show stairs'); const w = waits(r); return { bad: (pleases(r) === 2 ? [] : ['spoken ' + pleases(r) + ' times across 2 slow runs, wanted 2']).concat(w.length === 2 && w.every(x => /said=true/.test(x)) ? [] : ['wait lines ' + JSON.stringify(w)]), n: pleases(r) }; };
  { const r = await t3(load(SRC)); ok('T3', !r.bad.length, `two ${SLOW} ms runs -> "${LINE}" ${r.n} times (once each, never per tick) ${r.bad.join(' | ')}`); }
  const t4 = async V => { const r = rig(V, { delay: () => SLOW }); await r.vc.start(); const p = r.hear('show slabs'); await sleep(10); await r.vc.stop('tap'); await p; const w = waits(r); return { bad: (pleases(r) === 0 ? [] : ['said with the mic off']).concat(w.length === 1 && /said=false/.test(w[0]) ? [] : ['wait line ' + JSON.stringify(w)]), w: w[0] }; };
  { const r = await t4(load(SRC)); ok('T4', !r.bad.length, `the mic stopped at 10 ms of a ${SLOW} ms run -> not said: ${r.w} ${r.bad.join(' | ')}`); }
  const t5 = async V => { const r = rig(V, { prepareMs: SLOW }); const ok1 = await r.vc.start(); const w = waits(r, 'voice model'); return { bad: (ok1 ? [] : ['start() = false']).concat(pleases(r) === 1 ? [] : ['spoken ' + pleases(r) + ' times during a ' + SLOW + ' ms model load']).concat(w.length === 1 && /what="voice model"/.test(w[0]) && /said=true/.test(w[0]) ? [] : ['wait line ' + JSON.stringify(w)]), w: w[0] }; };
  { const r = await t5(load(SRC)); ok('T5', !r.bad.length, `a ${SLOW} ms recogniser model load says "${LINE}" once and then listens: ${r.w} ${r.bad.join(' | ')}`); }
  { const r = rig(load(SRC), { delay: () => SLOW, speakerOff: true }); await r.vc.start(); await r.hear('show slabs'); const w = waits(r)[0] || '', bad = []; if (shown(r) !== 1) bad.push('not shown'); if (pleases(r) !== 0) bad.push('spoken with the speaker off'); if (!/said=true .* spoken=false/.test(w)) bad.push('log ' + w);
    ok('T6', !bad.length, `speaker off: the line is shown once, nothing spoken: ${w} ${bad.join(' | ')}`); }
  // vacuity guard: the planted runs must really have been slower / faster than the threshold
  { const t0 = Date.now(); await sleep(FAST); const a = Date.now() - t0; const t1_ = Date.now(); await sleep(SLOW); const b = Date.now() - t1_; ok('T0', a < WAIT && b > WAIT * 2, `the planted delays are on the right sides of the threshold: fast ${a} ms < ${WAIT} < slow ${b} ms`, !(a < WAIT && b > WAIT * 2)); }
  await mut('MUT said-on-fast', "}, timing.wait); if (tm && tm.unref)", "}, 0); if (tm && tm.unref)", 'T2', async V => !(await t2(V)).bad.length);
  await mut('MUT repeated', "tm = setTimeout(function () { if (done ||", "tm = setInterval(function () { if (done ||", 'T3', async V => !(await t3(V)).bad.length);
  await mut('MUT said-mic-off', "if (done || (!starting && A.phase !== 'listening')) return;", "if (done) return;", 'T4', async V => !(await t4(V)).bad.length);
  await mut('MUT model-not-waited', "await waiting('voice model', function () { return E.prepare({ onState: onState, log: log }); }, true);", "await E.prepare({ onState: onState, log: log });", 'T5', async V => !(await t5(V)).bad.length);
  const verdict = fail ? 'FAIL' : (vac || red < redN) ? 'INCONCLUSIVE' : 'PASS';
  L(`§W-TALK-WAIT checks=${Object.keys(R).length} fail=${fail} red=${red}/${redN} vacuous=${vac} verdict=${verdict}`);
  LOG.end(() => process.exit(fail ? 1 : verdict === 'PASS' ? 0 : 2));
})().catch(e => { console.error(e); process.exit(1); });
