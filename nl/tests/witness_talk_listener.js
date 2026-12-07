// ⚠ DO NOT REMOVE — WITNESS W-TALK-LISTENER (2026-12-07, prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait" item 7, the owner's: "Yes fix item 1 too, only the touched window listens."). READ nl/tests/witness_talk_listener.log AFTER EVERY RUN.
// ISSUE (measured before the fix: no focus check and no cross-tab lock in nl/voice.js / find_talk.js / talk_core.js): two windows of this origin (the viewer and the ERP, or two viewer tabs) could BOTH have Talk listening — one spoken "yes" could act in both.
// THE TRUTH: two REAL voice.js instances (the shared layer both apps use) over Node's real BroadcastChannel, each with its own fake window (an EventTarget the witness touches) and a counting engine; the commands each instance RUNS are counted by its own ask().
//   L1 both started: only the LAST STARTED listens (its engine started, the first's engine released, phase listening / paused); `§TALK_LISTENER owner=<id> paused=1 why=start`
//   L2 a heard command runs in the listener only; a spoken "yes" to a pending final step (planted in BOTH) runs in ONE window only (the paused one runs 0, and its pending gate is dropped)
//   L3 touch the paused window (pointerdown) -> ownership moves: it resumes (engine started again, phase listening), the other pauses (engine released); `why=touch`; a keydown and a focus move it too (`why=focus`)
//   L4 touching a window whose Talk is OFF moves the ownership (the listener pauses) and does NOT start that window's mic
//   L5 the paused state is SHOWN: onState 'paused' is emitted (the surfaces paint it) with the reason; 'resumed' when it listens again; state().phase === 'paused'
//   L6 a touch in the window that already owns it is free: no message, no log
//   MUT (each must make ITS check FAIL): noLock (a claim pauses nobody) -> L1 · paused-hears (the paused guard removed) -> L2 · touch-no-resume (a claim does not resume) -> L3 · paused-silent (no 'paused' state) -> L5
//   INCONCLUSIVE when a check judged nothing or a mutant is not detected — never PASS.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const TC = require(path.join(ROOT, 'common/talk/talk_core.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'nl/voice.js'), 'utf8');
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_talk_listener.log')); const L = s => { console.log(s); LOG.write(s + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: TC, console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, URLSearchParams, BroadcastChannel }); return m.exports; };
const NAMES = ['how many doors', 'show slabs', 'sales order'], CH = [];
function win() { const w = new EventTarget(); w.touch = t => w.dispatchEvent(Object.assign(new Event(t), {})); return w; }
function tab(V, id, o) {
  o = o || {}; const asked = [], states = [], logs = [], said = []; let H = null; const eng = { name: 'fake', started: 0, stopped: 0, live: false, prepare: async () => true, start: async h => { H = h; eng.started++; eng.live = true; }, setPhrases: async () => {}, stop: () => { eng.stopped++; eng.live = false; }, flush: () => {}, level: () => 0 };
  const w = win(), core = { S: { base: {} }, flat: () => NAMES.concat(TC.KEYS), consequenceOf: t => t === 'sales order' ? 'final' : 'safe', choicesNow: () => [], grammarExtra: () => [], sayOf: t => t && t.say || null };
  const chan = new BroadcastChannel('bim-talk-listener'); CH.push(chan);
  const vc = V.create(Object.assign({ core, engine: eng, say: t => { said.push(t); return Promise.resolve(); }, cancelSpeech: () => {}, canSpeak: () => true, walkWhen: () => false, walkWait: 5000, window: w, channel: chan, tabId: id, ackMs: 40, mut: o.mut,
    ask: async q => { asked.push(q); return { kind: 'info', q, say: 'ran ' + q }; }, log: s => logs.push(s), onState: e => states.push(e), silenceMs: 600000, idleStopMs: 900000 }, o.create || {}));
  return { id, vc, eng, w, asked, states, logs, said, hear: async t => { if (!H) return; await H.final(t, null); await sleep(3); }, phase: () => vc.state().phase };
}
(async () => {
  let fail = 0, vac = 0, red = 0, redN = 0; const R = {};
  const ok = (id, c, m, vacuous) => { if (vacuous) vac++; else if (!c) fail++; R[id] = !!c && !vacuous; L((vacuous ? 'INCONCLUSIVE ' : c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const mut = async (name, from, to, id, check) => { redN++; if (SRC.split(from).length !== 2) { vac++; L(`INCONCLUSIVE ${name} mutation pattern not found exactly once`); return; }
    let good; try { good = await check(load(SRC.replace(from, to))); } catch (e) { good = false; } const killed = !good; if (killed) red++; else fail++; L(`${killed ? 'PASS' : 'FAIL'} ${name} mutant -> ${id} ${killed ? 'FAILS as it must' : 'STILL PASSES — the check cannot see this defect'}`); };
  const lis = t => t.logs.filter(l => /^§TALK_LISTENER owner=/.test(l));
  // each check returns a list of defects
  const l1 = async V => { const A = tab(V, 'tabA'), B = tab(V, 'tabB'); await A.vc.start(); await sleep(6); await B.vc.start(); await sleep(120); const bad = [];
    if (A.phase() !== 'paused' || B.phase() !== 'listening') bad.push(`phases A=${A.phase()} B=${B.phase()} (want paused / listening)`); if (A.eng.live || !B.eng.live) bad.push(`engines live A=${A.eng.live} B=${B.eng.live} (want released / live)`);
    if (!lis(B).some(l => /owner=tabB paused=1 why=start/.test(l))) bad.push('no "owner=tabB paused=1 why=start" line: ' + JSON.stringify(lis(B))); return { bad, A, B }; };
  { const r = await l1(load(SRC)); ok('L1', !r.bad.length, `A started, then B: A paused (engine released), B listening; ${lis(r.B)[0] || 'no line'} ${r.bad.join(' | ')}`); }
  const l2 = async V => { const A = tab(V, 'tabA'), B = tab(V, 'tabB'); await A.vc.start(); await sleep(6); await B.vc.start(); await sleep(120); const bad = [];
    await A.hear('how many doors'); await B.hear('show slabs'); if (A.asked.length !== 0) bad.push('the PAUSED window ran ' + JSON.stringify(A.asked)); if (B.asked.join() !== 'show slabs') bad.push('the listener ran ' + JSON.stringify(B.asked));
    // a final step pending in BOTH, then ONE spoken yes
    A.asked.length = 0; B.asked.length = 0; await B.hear('sales order'); const pendB = B.vc.state().pending; await A.hear('sales order'); await A.hear('yes'); await B.hear('yes'); const ran = A.asked.filter(x => x === 'sales order').length + B.asked.filter(x => x === 'sales order').length;
    if (!pendB) bad.push('vacuous: no final step was pending in the listener'); if (A.asked.length !== 0) bad.push('a yes acted in the paused window: ' + JSON.stringify(A.asked)); if (ran !== 1) bad.push('the final step ran ' + ran + ' times across two windows (want 1)'); if (A.vc.state().pending) bad.push('the paused window kept a pending gate'); return bad; };
  { const bad = await l2(load(SRC)); ok('L2', !bad.length, `a command and a "yes" to a final step planted in both windows run in ONE window only (the paused one runs 0, holds no pending gate) ${bad.join(' | ')}`); }
  const l3 = async V => { const A = tab(V, 'tabA'), B = tab(V, 'tabB'); await A.vc.start(); await sleep(6); await B.vc.start(); await sleep(120); const bad = []; const sA = A.eng.started;
    A.w.touch('pointerdown'); await sleep(150); if (A.phase() !== 'listening' || B.phase() !== 'paused') bad.push(`after touching A: A=${A.phase()} B=${B.phase()}`); if (A.eng.started !== sA + 1 || !A.eng.live || B.eng.live) bad.push(`engines: A started ${A.eng.started - sA} more, live A=${A.eng.live} B=${B.eng.live}`);
    if (!lis(A).some(l => /owner=tabA paused=1 why=touch/.test(l))) bad.push('no "owner=tabA paused=1 why=touch": ' + JSON.stringify(lis(A))); await A.hear('how many doors'); await B.hear('show slabs'); if (A.asked.join() !== 'how many doors' || B.asked.length) bad.push('after the move: A ran ' + JSON.stringify(A.asked) + ', B ran ' + JSON.stringify(B.asked));
    B.w.touch('keydown'); await sleep(150); if (B.phase() !== 'listening' || A.phase() !== 'paused') bad.push(`after a keydown in B: A=${A.phase()} B=${B.phase()}`); A.w.touch('focus'); await sleep(150); if (A.phase() !== 'listening' || B.phase() !== 'paused') bad.push(`after a focus of A: A=${A.phase()} B=${B.phase()}`); if (!lis(A).some(l => /why=focus/.test(l))) bad.push('no why=focus line'); return bad; };
  { const bad = await l3(load(SRC)); ok('L3', !bad.length, `touching the paused window moves the ownership (pointerdown, keydown, focus): it resumes, the other pauses, commands follow the listener ${bad.join(' | ')}`); }
  { const V = load(SRC), A = tab(V, 'tabA'), C = tab(V, 'tabC'); await A.vc.start(); await sleep(80); const sC = C.eng.started; C.w.touch('pointerdown'); await sleep(150); const bad = [];
    if (A.phase() !== 'paused') bad.push('the listener did not pause when an idle window was touched: ' + A.phase()); if (C.phase() !== 'idle' || C.eng.started !== sC || C.eng.live) bad.push('touching a window with Talk OFF started its mic: ' + C.phase()); ok('L4', !bad.length, `touching a window whose Talk is OFF pauses the listener and does NOT start that window's mic ${bad.join(' | ')}`); }
  const l5 = async V => { const A = tab(V, 'tabA'), B = tab(V, 'tabB'); await A.vc.start(); await sleep(6); await B.vc.start(); await sleep(120); const bad = []; const p = A.states.filter(s => s.kind === 'paused');
    if (p.length !== 1 || p[0].why !== 'start') bad.push('the paused window emitted ' + JSON.stringify(p)); if (A.vc.state().phase !== 'paused') bad.push('state().phase ' + A.vc.state().phase); A.w.touch('pointerdown'); await sleep(150); if (!A.states.some(s => s.kind === 'resumed')) bad.push('no resumed state'); return bad; };
  { const bad = await l5(load(SRC)); ok('L5', !bad.length, `the paused window announces itself ('paused' with its reason; 'resumed' when it listens again) so the surface can paint it ${bad.join(' | ')}`); }
  { const V = load(SRC), A = tab(V, 'tabA'), B = tab(V, 'tabB'); await A.vc.start(); await sleep(80); const n0 = B.logs.length; A.w.touch('pointerdown'); A.w.touch('keydown'); await sleep(100); const bad = []; if (lis(A).filter(l => /why=touch/.test(l)).length) bad.push('a touch in the owner logged a claim'); if (B.logs.length !== n0 || B.phase() === 'paused') bad.push('a touch in the owner reached the other window'); ok('L6', !bad.length, `a touch in the window that already owns it is free (no message, nothing paused) ${bad.join(' | ')}`); }
  { const erp = fs.readFileSync(path.join(ROOT, 'erp/howto_talk.js'), 'utf8'), fnd = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8'), bad = [];
    if (!/pausedNow\(\)/.test(erp) || !/'Paused'/.test(erp)) bad.push('the ERP How To pill does not show Paused'); if (!/justResumed/.test(erp)) bad.push('the ERP pill toggles on the touch that resumed it'); if (!/paused\(\)/.test(fnd) || !/talk_paused/.test(fnd)) bad.push('Find does not show Paused'); if (/BroadcastChannel/.test(erp) || /BroadcastChannel/.test(fnd)) bad.push('a per-app copy of the channel (one implementation: nl/voice.js)');
    ok('L7', !bad.length, `wiring: the ERP How To and Find both paint the paused state and ignore the resuming touch's click; neither carries its own channel (the lock is nl/voice.js only) ${bad.join(' | ')}`); }
  { const t0 = Date.now(); const V = load(SRC), A = tab(V, 'tabA'); await A.vc.start(); await sleep(10); ok('L0', true, `vacuity guard: the harness really started a window (engine live ${A.eng.live}, ${Date.now() - t0} ms)`, !A.eng.live); }
  await mut('MUT noLock', "if (o.mut !== 'noLock' && pause(m.why))", "if (false)", 'L1', async V => !(await l1(V)).bad.length);
  await mut('MUT paused-hears', "if (A.phase === 'paused') { log('§TALK_LISTENER heard while paused", "if (false) { log('§TALK_LISTENER heard while paused", 'L2', async V => !(await l2(V)).length);
  await mut('MUT touch-no-resume', "if (A.phase === 'paused') resume(why);\n    }", "}", 'L3', async V => !(await l3(V)).length);
  await mut('MUT paused-silent', "onState({ kind: 'paused', why: why }); return true;", "return true;", 'L5', async V => !(await l5(V)).length);
  const verdict = fail ? 'FAIL' : (vac || red < redN) ? 'INCONCLUSIVE' : 'PASS';
  L(`§W-TALK-LISTENER checks=${Object.keys(R).length} fail=${fail} red=${red}/${redN} vacuous=${vac} verdict=${verdict}`);
  CH.forEach(c => { try { c.close(); } catch (e) { /* */ } }); LOG.end(() => process.exit(fail ? 1 : verdict === 'PASS' ? 0 : 2));
})().catch(e => { console.error(e); process.exit(1); });
