// ⚠ DO NOT REMOVE — WITNESS W-VOICE-PKG (2026-12-06, prompts/NL_VOICE.md "Part D — THE VOICE PACKAGE", D1–D8). READ nl/tests/witness_voice_pkg.log AFTER EVERY RUN; the exit code is not evidence.
// ISSUES THIS PROVES OR DISPROVES (each check names its own; every one has a mutant that must FAIL):
//   P1  D1  the SPOKEN vocabulary is the owner's single-word table: the idle list holds help/menu/clear/shutdown/thanks/thank you + louder/softer/slower/faster, and NONE of go / reset / start over / what can I say / close all;
//           each spoken any-time word asks the core's TYPED keyword (help → "what can I say", clear → "reset", menu → "Menu", shutdown → "shutdown"); a dropped phrase heard RUNS NOTHING; typed keywords are unchanged
//   P2  D2  the list at each moment: pending = yes/no · walking = walk words + the offered choice + any-time (not the other terms, not "number") · after "number" = digits + oh + stop · letter mode = 26 NATO + back/done/stop
//   P3  D3  lines 1–4 are SPOKEN and SHOWN (onState 'line') word for word, and NOTHING runs on a miss: 1st miss · 2nd miss in a row (+ the letter offer) · silence · microphone blocked
//   P4  D4  louder / softer / slower / faster ("please" ignored) change the NEXT utterance's volume / rate by EXACTLY one step; at the limit the line says so (loud: "Turn up your device volume."); remembered per device
//   P5  D5  a recognised word below the confidence threshold is a MISS (nothing runs, never snapped to the nearest word); one above runs. The SHIPPED threshold is reported (NOT MEASURED when null)
//   P6  D6  letter mode: offered after 2 misses, yes → "Say each letter, use alpha bravo charlie.", each NATO word narrows the list like typing, back deletes, when ≤ FEW_LEFT names remain the walk offers them, done/stop leave
//   P7  D7  pressing the Talk pill CUTS the app's own speech at once, drops what the recogniser heard of it, a hold listens, release sends (flush); a tap does none of that; the DOM helper swallows the click after a hold
//   P8  D8  every way the mic goes off is followed by its line (spoken + shown, 'mic-off' state BEFORE the speech so audio-only can fold back): thanks · tap off · time-out · mic lost · shutdown twice; "stop" ends offers only, no hint
//   P9  wiring: each of the three surfaces shows the 'line' / 'mic-off' states, passes the voice's stop reason, and attaches hold-to-talk (the behaviour is one implementation: nl/voice.js)
//   P10 film finding 1 (2026-12-06): the silence / idle clocks pause while the APP is busy (ask() pending) or speaking; `§NL_VOICE timer paused reason=busy|speaking`; the clock restarts after the answer
//   P11 film finding 3 (2026-12-06): an offer already made since the context changed is not made again; the full long line is said once; "repeat" still says it in full
//   P12 D-A (2026-12-06): the core's follow-up phrases ("and on level two") are in the list ONLY while the core reports them (right after a count), idle and while walking; never pending / number / letters
//   MUT (red controls, each must make ITS check FAIL): runOnMiss→P3 · lowconf ignored→P5 · volume jumps 2 steps→P4 · cut-speech removed→P7 · mic-off silent→P8 · letters never offered→P6 · letters do not narrow→P6 · walk hears any term→P2 · dropped phrase kept in speech→P1
//   INCONCLUSIVE when a check judged nothing, or a mutant is not detected — never PASS.
// Node, no browser: nl/voice.js over a FAKE engine + a stub core (the real talk_core.js). Real audio / real recogniser: nl/tests/witness_voice_pkg_vosk.js.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const TC = require(path.join(ROOT, 'common/talk/talk_core.js'));
const VOICE_SRC = fs.readFileSync(path.join(ROOT, 'nl/voice.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: TC, console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, Date, URLSearchParams }); return m.exports; };
const V0 = load(VOICE_SRC);
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_voice_pkg.log')); const L = s => { console.log(s); LOG.write(s + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
// the owner's table (Part D D1), written out here independently of voice.js
const D1 = { anytime: ['help', 'menu', 'clear', 'shutdown', 'thanks', 'thank you', 'off'], sound: ['louder', 'softer', 'slower', 'faster'], walk: ['yes', 'no', 'next', 'more', 'repeat', 'back', 'stop'],
  digits: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], dropped: ['go', 'reset', 'start over', 'what can i say', 'close all', 'help me'],   // the owner's five + "help me" (found by the confusable measurement, voice.js DROPPED)
  nato: ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliet', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey', 'xray', 'yankee', 'zulu'] };
// wording review 2026-12-07 (prompts/NLP_GUIDED_CATEGORIES.md): miss1 has no "say help" (row 4); armed is ASKED and answered by yes (row 7)
const LINE = { miss1: "Sorry, I didn't catch that.", miss2: 'Still not clear. Try a quieter place, or touch the screen.', offer: 'Say out each letter?', letterGo: 'Say each letter, use alpha bravo charlie.', silence: "I didn't hear anything.",
  mic: 'The microphone is not available. You can touch the screen instead.', welcome: "You're welcome. Tap Talk when you want to speak again.", tapOff: 'Listening off. Tap Talk to speak again.', timeout: "I've stopped listening. Tap Talk to speak again.",
  loudMax: "That's as loud as I can go. Turn up your device volume.", armed: 'Close everything?', closing: 'Closing everything.' };
const NAMES = ['how many doors', 'how many walls', 'show slabs', 'show stairs', 'show windows', 'sales order'];
function rig(V, o) {
  o = o || {}; const said = [], asked = [], states = [], logs = [], ev = []; let H = null, closed = 0;
  const eng = { name: 'fake', started: 0, stopped: 0, sets: [], flushes: 0, prepare: async () => true, start: async h => { if (o.micBlocked) throw new Error('microphone:NotAllowedError'); eng.started++; H = h; }, setPhrases: async p => { eng.sets.push(p); }, stop: () => { eng.stopped++; }, flush: () => { eng.flushes++; }, level: () => 0 };
  const closer = TC.closer({});
  const core = { S: { base: {} }, cancelOf: t => { TC.closeCancel(closer, t); return null; }, flat: () => NAMES.concat(TC.KEYS), consequenceOf: () => 'safe', choicesNow: () => NAMES.slice(0, 5), grammarExtra: () => TC.NUMBER_GRAMMAR.slice(), openTerm: h => TC.numberTerm(h), sayOf: t => t && t.say || null };
  const prefs = o.prefs || V.devicePrefs(memStore());
  let cancelled = 0, release = null;
  const say = o.hangSpeech ? () => new Promise(r => { release = r; }) : t => { said.push(t); ev.push('say:' + t); return Promise.resolve(); };
  const vc = V.create(Object.assign({ core, engine: eng, say, prefs, cancelSpeech: () => { cancelled++; if (release) { const r = release; release = null; r(); } },
    ask: async q => { asked.push(q); const kw = TC.keywordOf(q), cs = closer.step(kw === 'close'); if (cs === 'armed') return Object.assign(TC.closeArmedTurn(q), { say: TC.CLOSE_ARMED_TEXT }); if (cs === 'go') { closed++; return { kind: 'close', q, say: TC.CLOSE_GO_TEXT }; } return { kind: 'info', q, say: 'reply to ' + q }; },
    log: s => logs.push(s), onState: e => { states.push(e); ev.push('state:' + e.kind + (e.line ? ':' + e.line : '')); }, walkWait: 5000, missQuietMs: 0, canSpeak: () => true, walkWhen: () => false, silenceMs: 25, idleStopMs: 40, holdResume: 5 }, o.create || {}));
  return { vc, eng, said, asked, states, logs, ev, hear: async (t, w) => { await H.final(t, w); await sleep(2); }, interim: t => H.interim(t), cancelled: () => cancelled, closed: () => closed, prefs, H: () => H, core };
}
const lines = r => r.states.filter(s => s.kind === 'line').map(s => s.text);
(async () => {
  let fail = 0, vac = 0, red = 0, redN = 0; const R = {};
  const ok = (id, c, m, vacuous) => { if (vacuous) vac++; else if (!c) fail++; R[id] = !!c && !vacuous; L((vacuous ? 'INCONCLUSIVE ' : c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const mut = async (name, from, to, id, check) => {   // a mutant of voice.js: its check must FAIL
    redN++; if (VOICE_SRC.split(from).length !== 2) { vac++; L(`INCONCLUSIVE ${name} mutation pattern not found exactly once`); return; }
    const Vm = load(VOICE_SRC.replace(from, to)); let good; try { good = await check(Vm); } catch (e) { good = false; } const killed = !good;
    if (killed) red++; else fail++; L(`${killed ? 'PASS' : 'FAIL'} ${name} mutant → ${id} ${killed ? 'FAILS as it must' : 'STILL PASSES — the check cannot see this defect'}`); };

  // ── P1 D1 vocabulary ──
  const p1 = async V => { const r = rig(V); await r.vc.start(); const idle = r.eng.first || r.eng.sets[r.eng.sets.length - 1] || r.vc.phrases(), ph = r.vc.phrases().map(x => x.toLowerCase()); const bad = [];
    D1.anytime.concat(D1.sound).forEach(w => { if (ph.indexOf(w) < 0) bad.push('missing ' + w); }); D1.dropped.forEach(w => { if (ph.indexOf(w) >= 0) bad.push('still in speech: ' + w); });
    if (NAMES.some(n => ph.indexOf(n) < 0)) bad.push('a list term is missing from speech');
    const map = { help: 'what can I say', clear: 'reset', menu: 'Menu', shutdown: 'shutdown' };
    for (const w of Object.keys(map)) { const q = rig(V); await q.vc.start(); await q.hear(w); if (q.asked.length !== 1 || q.asked[0] !== map[w]) bad.push(`"${w}" asked ${JSON.stringify(q.asked)} want ${map[w]}`); }
    for (const w of D1.dropped) { const q = rig(V); await q.vc.start(); await q.hear(w); if (q.asked.length) bad.push(`dropped "${w}" RAN ${JSON.stringify(q.asked)}`); }
    const typed = ['reset', 'start over', 'what can I say', 'close all', 'shutdown', 'Menu'].map(x => TC.keywordOf(x)); if (JSON.stringify(typed) !== JSON.stringify(['reset', 'reset', 'what', 'close', 'close', 'menu'])) bad.push('typed keywords changed: ' + typed);
    return { bad, n: ph.length }; };
  { const r = await p1(V0); ok('P1', !r.bad.length, `D1 single-word vocabulary: ${r.n} speech phrases at idle; any-time words (${D1.anytime.join(' ')}) + sound words in; ${D1.dropped.join(' / ')} out and RUN NOTHING when heard; each any-time word asks its typed keyword; typed keywords unchanged ${r.bad.length ? '· ' + r.bad.join(' | ') : ''}`); }
  await mut('MUT dropped-kept', "return speechTerms().concat(any, extra(), A.letterOffer ? ['yes', 'no'] : []);", "return core.flat().concat(any, extra(), A.letterOffer ? ['yes', 'no'] : []);", 'P1', async V => !(await p1(V)).bad.length);

  // ── P2 D2 per-moment lists ──
  const same = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
  const p2 = async V => { const bad = [];
    { const r = rig(V); await r.vc.start(); r.core.consequenceOf = t => t === 'sales order' ? 'final' : 'safe'; await r.hear('sales order'); const p = r.vc.phrases(); if (!same(p, ['yes', 'no'])) bad.push('pending: ' + JSON.stringify(p)); }
    { const r = rig(V); await r.vc.start(); await r.vc.walk(NAMES); await sleep(10); const p = r.vc.phrases(), want = D1.walk.concat([NAMES[0]], D1.anytime, D1.sound.flatMap(w => [w, w + ' please']));
      if (!same(p, want)) bad.push('walking: ' + JSON.stringify(p.filter(x => want.indexOf(x) < 0)) + ' extra / missing ' + JSON.stringify(want.filter(x => p.indexOf(x) < 0))); r.vc.walk([]); }
    { const r = rig(V); await r.vc.start(); await r.hear('number'); const p = r.vc.phrases(), want = D1.digits.concat(['oh', 'stop']); if (!same(p, want)) bad.push('after number: ' + JSON.stringify(p)); }
    { const r = rig(V); await r.vc.start(); await r.hear('zzz [unk]'); await r.hear('[unk]'); await r.hear('yes'); const p = r.vc.phrases(), want = D1.nato.concat(['back', 'done', 'stop']); if (!same(p, want)) bad.push('letters: ' + JSON.stringify(p.length)); }
    return bad; };
  { const bad = await p2(V0); ok('P2', !bad.length, `D2 per-moment lists: pending = yes/no · walking = the 7 walk words + the offered choice + any-time + sound (no other term, no "number") · after "number" = ${D1.digits.length} digits + oh + stop · letter mode = ${D1.nato.length} NATO words + back/done/stop ${bad.length ? '· ' + bad.join(' | ') : ''}`); }
  await mut('MUT walk-hears-any-term', "if (A.walk) { var f = offered(), fo = f != null ? offerOf(f) : null; return WALK_WORDS.concat(f != null && !(fo && fo.spoken === false) ? [f] : [], follow(), listNow(), any); }", "if (A.walk) { return WALK_WORDS.concat(speechTerms(), any); }", 'P2', async V => !(await p2(V)).length);

  // ── P3 D3 misses ──
  const p3 = async V => { const bad = [];
    { const r = rig(V); await r.vc.start(); await r.hear('[unk]'); const a = lines(r); if (a[0] !== LINE.miss1 || r.said.indexOf(LINE.miss1) < 0) bad.push('1st miss line shown ' + JSON.stringify(a[0]) + ' spoken ' + r.said.indexOf(LINE.miss1));
      await r.hear('order me a pizza'); const b = lines(r)[1]; if (b !== LINE.miss2 + ' ' + LINE.offer || r.said.indexOf(b) < 0) bad.push('2nd miss line shown ' + JSON.stringify(b)); if (r.asked.length) bad.push('a miss RAN ' + JSON.stringify(r.asked)); }
    { const r = rig(V); await r.vc.start(); await sleep(60); if (lines(r)[0] !== LINE.silence || r.said.indexOf(LINE.silence) < 0) bad.push('silence line: shown ' + JSON.stringify(lines(r)) + ' spoken ' + JSON.stringify(r.said)); }
    { const r = rig(V, { micBlocked: true }); const okk = await r.vc.start(); if (okk !== false || lines(r)[0] !== LINE.mic || r.said.indexOf(LINE.mic) < 0) bad.push('mic blocked: start=' + okk + ' shown ' + JSON.stringify(lines(r)) + ' spoken ' + JSON.stringify(r.said)); }
    { const r = rig(V); await r.vc.start(); await r.hear('how many doors'); await r.hear('[unk]'); if (r.asked.filter(q => q === 'how many doors').length !== 1 || lines(r).slice(-1)[0] !== LINE.miss1) bad.push('a success resets the miss count / a miss ran something: ' + JSON.stringify(r.asked)); }
    return bad; };
  { const bad = await p3(V0); ok('P3', !bad.length, `D3 lines 1–4 spoken AND shown word for word (miss · 2nd miss + letter offer · silence · mic blocked); nothing runs on a miss; a success resets the count ${bad.length ? '· ' + bad.join(' | ') : ''}`); }
  await mut('MUT runOnMiss', "if (t == null) return miss('not-a-choice', heard);", "if (t == null) t = core.flat()[0];", 'P3', async V => !(await p3(V)).length);

  // ── P4 D4 volume + speed ──
  const fakeW = store => { const spoken = []; return { spoken, localStorage: store, speechSynthesis: { getVoices: () => [{ name: 'L', lang: 'en-US', localService: true }], speak: u => { spoken.push({ text: u.text, volume: u.volume, rate: u.rate }); setImmediate(() => u.onend && u.onend()); }, cancel() {} }, SpeechSynthesisUtterance: function (t) { this.text = t; } }; };
  const p4 = async V => { const bad = [], store = memStore(), w = fakeW(store), prefs = V.devicePrefs(store), sp = V.speakWith(w, { prefs }); const vs = V.VOL_STEPS, rs = V.RATE_STEPS;
    const r = rig(V, { prefs, create: { say: sp } }); await r.vc.start(); const vol = () => w.spoken[w.spoken.length - 1].volume, rate = () => w.spoken[w.spoken.length - 1].rate;
    await r.vc.speak('first'); const v0 = vol(), r0 = rate(); if (v0 !== vs[vs.length - 1] || r0 !== 1) bad.push(`defaults ${v0}/${r0}`);
    await r.hear('softer'); await r.vc.speak('next'); if (vol() !== vs[vs.length - 2]) bad.push(`softer: ${vol()} want ${vs[vs.length - 2]}`);
    await r.hear('softer please'); await r.vc.speak('x'); if (vol() !== vs[vs.length - 3]) bad.push(`softer please: ${vol()} want ${vs[vs.length - 3]}`);
    await r.hear('louder'); await r.hear('louder'); await r.vc.speak('y'); if (vol() !== vs[vs.length - 1]) bad.push(`louder x2: ${vol()}`);
    const n0 = w.spoken.length; await r.hear('louder'); if (w.spoken[n0].text !== LINE.loudMax || vol() !== vs[vs.length - 1]) bad.push(`at max: said ${JSON.stringify(w.spoken[n0] && w.spoken[n0].text)} vol ${vol()}`); if (lines(r).slice(-1)[0] !== LINE.loudMax) bad.push('max line not shown');
    const rate0 = rs.indexOf(1); await r.hear('slower'); await r.vc.speak('s'); if (rate() !== rs[rate0 - 1]) bad.push(`slower: ${rate()}`); await r.hear('faster'); await r.hear('faster'); await r.vc.speak('f'); if (rate() !== rs[rate0 + 1]) bad.push(`faster x2: ${rate()} want ${rs[rate0 + 1]}`);
    const p2b = V.devicePrefs(store); if (p2b.vol() !== prefs.vol() || p2b.rate() !== prefs.rate()) bad.push('not remembered per device'); return { bad, vs, rs }; };
  { const r = await p4(V0); ok('P4', !r.bad.length, `D4 each of louder/softer/slower/faster ("please" ignored) moves the NEXT utterance by exactly one step (volume ${V0.VOL_STEPS.join('/')}, rate ${V0.RATE_STEPS.join('/')}); at max: "${LINE.loudMax}"; remembered per device ${r.bad.length ? '· ' + r.bad.join(' | ') : ''}`); }
  await mut('MUT volume-jumps', "var r = o.mut === 'volJump' ? (prefs.step(w), prefs.step(w)) : prefs.step(w);", "var r = (prefs.step(w), prefs.step(w));", 'P4', async V => !(await p4(V)).bad.length);

  // ── P5 D5 confidence ──
  const SHIPPED = V0.CONF_MIN;
  const p5 = async V => { const bad = [], th = 0.8; const r = rig(V, { create: { confMin: th } }); await r.vc.start();
    await r.hear('how many doors', [{ word: 'how', conf: 0.97 }, { word: 'many', conf: 0.95 }, { word: 'doors', conf: 0.93 }]); if (r.asked.length !== 1) bad.push('a clean word did not pass: ' + JSON.stringify(r.asked));
    await r.hear('how many walls', [{ word: 'how', conf: 0.97 }, { word: 'many', conf: 0.9 }, { word: 'walls', conf: 0.41 }]); if (r.asked.length !== 1) bad.push('a low-confidence result RAN ' + JSON.stringify(r.asked)); if (lines(r).slice(-1)[0] !== LINE.miss1) bad.push('low confidence gave no miss line: ' + JSON.stringify(lines(r)));
    const q = rig(V, { create: { confMin: th } }); await q.vc.start(); await q.hear('how many doors'); if (q.asked.length !== 1) bad.push('no word list (Web Speech) must not be rejected'); return bad; };
  { const bad = await p5(V0); ok('P5', !bad.length, `D5 mechanism: a word below the threshold is a miss and nothing runs (0.41 refused, 0.93 passes, no confidence given = unmeasured, not rejected) ${bad.length ? '· ' + bad.join(' | ') : ''}`);
    L(SHIPPED == null ? '§VOICE_PKG_CONF shipped CONF_MIN=null ⛔ NOT MEASURED (no recorded speech here)' : `§VOICE_PKG_CONF shipped CONF_MIN=${SHIPPED} (measured: nl/tests/witness_voice_pkg_vosk.log)`); }
  await mut('MUT lowconf-ignored', "if (!words || !words.length || o.mut === 'noConf') return null;", "return null; if (!words || !words.length || o.mut === 'noConf') return null;", 'P5', async V => !(await p5(V)).length);

  // ── P6 D6 letter mode ──
  const p6 = async V => { const bad = [];
    const r = rig(V); const unf = []; await r.vc.start(); await r.hear('[unk]'); await r.hear('[unk]'); if (!r.vc.state().letterOffer) bad.push('no letter offer after 2 misses'); if (!lines(r).slice(-1)[0].endsWith(LINE.offer)) bad.push('offer not in the 2nd-miss line');
    await r.hear('yes'); if (r.vc.state().letters !== '' || lines(r).slice(-1)[0] !== LINE.letterGo || r.said.indexOf(LINE.letterGo) < 0) bad.push('yes did not start letter mode with its line');
    await r.hear('sierra'); if (r.vc.state().letters !== 's') bad.push('sierra → ' + r.vc.state().letters); await r.hear('xray'); await r.hear('back'); if (r.vc.state().letters !== 's') bad.push('back did not delete: ' + r.vc.state().letters);
    const ih = r.states.filter(s => s.kind === 'interim').map(s => s.text); if (ih.slice(0, 1)[0] !== 's') bad.push('letters do not go into the box like typing: ' + JSON.stringify(ih));
    await r.hear('hotel'); await sleep(20); const st = r.vc.state(); const walked = r.said.some(x => /show slabs|show stairs|show windows/.test(x));   // 'sh' → 3 names left → the walk offers them
    if (st.letters !== null || !st.walking || !walked) bad.push(`few names left → walk: letters=${st.letters} walking=${st.walking} said=${JSON.stringify(r.said.slice(-2))}`);
    r.vc.walk([]);
    const d = rig(V); await d.vc.start(); await d.hear('[unk]'); await d.hear('[unk]'); await d.hear('yes'); await d.hear('sierra'); await d.hear('done'); if (d.vc.state().letters !== null) bad.push('done did not leave');
    const s = rig(V); await s.vc.start(); await s.hear('[unk]'); await s.hear('[unk]'); await s.hear('yes'); await s.hear('sierra'); await s.hear('stop'); if (s.vc.state().letters !== null || !s.states.some(e => e.kind === 'letters-end' && e.why === 'stop')) bad.push('stop did not leave');
    const n = rig(V); await n.vc.start(); await n.hear('[unk]'); await n.hear('[unk]'); await n.hear('no'); if (n.vc.state().letters !== null || n.vc.state().letterOffer) bad.push('"no" to the offer did not decline');
    return bad; };
  { const bad = await p6(V0); ok('P6', !bad.length, `D6 letter mode: offered after 2 misses ("${LINE.offer}") · yes → "${LINE.letterGo}" · sierra → "s" in the box · back deletes · "s"+"h" leaves 3 names and the walk offers them · done / stop leave · no declines ${bad.length ? '· ' + bad.join(' | ') : ''}`); }
  await mut('MUT letters-never-offered', "if (o.mut === 'lettersNever') offer = false;", "offer = false;", 'P6', async V => !(await p6(V)).length);
  await mut('MUT letters-no-narrow', "var names = L.buf && o.mut !== 'lettersNoNarrow' ? narrow(L.buf) : [];", "var names = [];", 'P6', async V => !(await p6(V)).length);

  // ── P7 D7 hold-to-talk ──
  const p7 = async V => { const bad = [];
    const r = rig(V, { hangSpeech: true }); await r.vc.start(); const sp = r.vc.speak('The app is talking for a long time'); await sleep(5);
    await r.H().final('how many doors'); if (r.asked.length) bad.push('the app\'s own speech was taken as words (muted final ran): ' + JSON.stringify(r.asked));   // muted while the app speaks
    const sets0 = r.eng.sets.length; r.vc.holdStart(); await Promise.race([sp, sleep(100).then(() => { bad.push('speech did not stop at once'); })]);
    if (r.cancelled() !== 1) bad.push('cancel count ' + r.cancelled()); if (r.eng.sets.length <= sets0) bad.push('the recogniser was not reset (the app\'s voice would carry into the next transcript)');
    await r.vc.holdListen(); r.vc.holdEnd(); if (r.eng.flushes !== 1) bad.push('release did not send (flush) ' + r.eng.flushes);
    const t = rig(V, { hangSpeech: true }); await t.vc.start(); t.vc.holdStart(); t.vc.holdEnd(); if (t.eng.flushes !== 0 || t.vc.state().phase !== 'listening') bad.push('a tap flushed or toggled: flushes=' + t.eng.flushes + ' phase=' + t.vc.state().phase);
    // the DOM helper (one implementation for the three surfaces): press → holdStart · held ≥ ms → holdListen · release → holdEnd · the click after a hold is swallowed, after a tap it is not
    const ls = {}, el = { addEventListener: (n, f) => { (ls[n] = ls[n] || []).push(f); } }, calls = [], fv = { holdStart: () => calls.push('start'), holdListen: () => { calls.push('listen'); return Promise.resolve(); }, holdEnd: () => calls.push('end') };
    V.holdToTalk(el, { get: () => fv, holdMs: 15 }); const fire = (n, e) => (ls[n] || []).forEach(f => f(e || {}));
    fire('pointerdown'); await sleep(40); fire('pointerup'); let sw = false; fire('click', { stopImmediatePropagation: () => { sw = true; }, preventDefault() {} }); if (calls.join() !== 'start,listen,end' || !sw) bad.push('hold sequence ' + calls.join() + ' click swallowed=' + sw);
    calls.length = 0; fire('pointerdown'); fire('pointerup'); sw = false; fire('click', { stopImmediatePropagation: () => { sw = true; }, preventDefault() {} }); if (calls.join() !== 'start,end' || sw) bad.push('tap sequence ' + calls.join() + ' click swallowed=' + sw);
    return bad; };
  { const bad = await p7(V0); ok('P7', !bad.length, `D7 a press cuts the app's own speech at once (1 cancel), drops what the recogniser heard (reset), the app's own speech is never taken as words, release sends (flush); a tap does none of it and its click still toggles; a hold swallows its click ${bad.length ? '· ' + bad.join(' | ') : ''}`); }
  await mut('MUT cut-removed', "if (o.mut !== 'holdNoCut') cancelSpeech();", "", 'P7', async V => !(await p7(V)).length);

  // ── P8 D8 mic-off lines ──
  const p8 = async V => { const bad = [];
    { const r = rig(V); await r.vc.start(); await r.hear('thanks'); if (r.vc.state().phase === 'listening' || lines(r).slice(-1)[0] !== LINE.welcome || r.said.indexOf(LINE.welcome) < 0) bad.push('thanks: ' + JSON.stringify(lines(r)));
      const iOff = r.ev.findIndex(x => x.startsWith('state:mic-off')), iSay = r.ev.findIndex(x => x === 'say:' + LINE.welcome); if (!(iOff >= 0 && iSay > iOff)) bad.push('"mic-off" must come BEFORE the line is spoken (audio-only folds back first): ' + iOff + ' / ' + iSay); }
    { const r = rig(V); await r.vc.start(); await r.hear('thank you'); if (lines(r).slice(-1)[0] !== LINE.welcome) bad.push('"thank you": ' + JSON.stringify(lines(r))); }
    // "off" (owner 2026-12-12: "Should be 'Off' one word for ease") = a tap on the Talk icon, any time
    { const r = rig(V); await r.vc.start(); await r.hear('off'); if (r.vc.state().phase === 'listening' || lines(r).slice(-1)[0] !== LINE.tapOff || r.said.indexOf(LINE.tapOff) < 0) bad.push('off: phase=' + r.vc.state().phase + ' ' + JSON.stringify(lines(r))); }
    { const r = rig(V); await r.vc.start(); await r.vc.walk(NAMES); await sleep(400); await r.hear('off');   /* after the offer is said (half-duplex: words during the app's own speech are muted) */ if (r.vc.state().phase === 'listening' || lines(r).slice(-1)[0] !== LINE.tapOff) bad.push('off while walking: phase=' + r.vc.state().phase + ' ' + JSON.stringify(lines(r))); }
    { const r = rig(V); await r.vc.start(); await r.vc.stop(); if (lines(r).slice(-1)[0] !== LINE.tapOff || r.said.indexOf(LINE.tapOff) < 0) bad.push('tap off: ' + JSON.stringify(lines(r))); }
    { const r = rig(V, { create: { silenceMs: 10, idleStopMs: 20 } }); await r.vc.start(); await sleep(120); if (r.vc.state().phase === 'listening' || lines(r).slice(-1)[0] !== LINE.timeout) bad.push('time-out: phase=' + r.vc.state().phase + ' ' + JSON.stringify(lines(r))); }
    { const r = rig(V); await r.vc.start(); r.H().error('audio-capture'); await sleep(5); if (r.vc.state().phase !== 'off' || lines(r).slice(-1)[0] !== LINE.mic) bad.push('mic lost: ' + JSON.stringify(lines(r))); }
    { const r = rig(V); await r.vc.start(); await r.hear('shutdown'); if (r.vc.state().phase !== 'listening' || r.said.indexOf(LINE.armed) < 0 || lines(r).some(x => x === LINE.tapOff)) bad.push('shutdown first: ' + JSON.stringify(r.said));
      await r.hear('yes'); if (r.closed() !== 1 || r.said.indexOf(LINE.closing) < 0) bad.push('shutdown then yes: closed=' + r.closed() + ' said=' + JSON.stringify(r.said)); await r.vc.stop('closing'); if (lines(r).indexOf(LINE.tapOff) >= 0) bad.push('a hint was given after "Closing everything."'); }
    { const r = rig(V); await r.vc.start(); await r.hear('shutdown'); await r.hear('shutdown'); await r.hear('shutdown'); if (r.closed() !== 0) bad.push('anything but yes must keep everything open (shutdown x3 closed=' + r.closed() + ')'); }   // row 7: nothing closes on one word, a "no"-like answer disarms
    { const r = rig(V); await r.vc.start(); await r.vc.walk(NAMES); await r.hear('stop'); await r.hear('stop'); if (r.vc.state().phase !== 'listening' || r.vc.state().walking || lines(r).length) bad.push('stop: phase=' + r.vc.state().phase + ' lines=' + JSON.stringify(lines(r))); }
    return bad; };
  { const bad = await p8(V0); ok('P8', !bad.length, `D8 every way the mic goes off has its line (thanks / thank you · tap off · time-out · mic lost · shutdown 1st "${LINE.armed}" mic stays on · then yes "${LINE.closing}" no hint; shutdown ×3 without a yes closes nothing; "off" any time incl. walking = tap off); 'mic-off' state before the speech; "stop" = no hint ${bad.length ? '· ' + bad.join(' | ') : ''}`); }
  await mut('MUT mic-off-silent', "if (was && why !== 'closing' && o.mut !== 'micOffSilent') return endMic(why);", "if (false) return endMic(why);", 'P8', async V => !(await p8(V)).length);


  // ── P10 Talk film finding 1 (prompts/NLP_GUIDED_CATEGORIES.md "Talk film findings"): the silence / idle clocks do not count while the APP is busy (ask() pending) or speaking ──
  //    ISSUE: the film heard "I didn't hear anything." and "I've stopped listening." in the middle of the app's own 12-60 s category selection.
  const p10 = async V => { const bad = [], R10 = {};
    { let release; const hang = new Promise(r => { release = r; }); const r = rig(V, { create: { silenceMs: 25, idleStopMs: 40, ask: async q => { await hang; return { kind: 'answer', q, say: 'Done.' }; } } }); await r.vc.start();
      const run = r.H().final('how many doors'); await sleep(400);   // 6x the idle clock while the turn is pending
      R10.dur = 400; R10.silenceDuring = lines(r).filter(x => x === LINE.silence || x === LINE.timeout).length; R10.phaseDuring = r.vc.state().phase; R10.pausedBusy = r.logs.filter(l => /§NL_VOICE timer paused reason=busy/.test(l)).length;
      if (R10.silenceDuring || R10.phaseDuring !== 'listening') bad.push('while the app was busy ' + R10.dur + ' ms (silenceMs 25, idleStopMs 40) the voice said ' + JSON.stringify(lines(r)) + ' and phase=' + R10.phaseDuring);
      if (R10.pausedBusy !== 1) bad.push('no "§NL_VOICE timer paused reason=busy" line (' + R10.pausedBusy + ')');
      release(); await run; await sleep(8); const early = lines(r).filter(x => x === LINE.silence).length; await sleep(70); const late = lines(r).filter(x => x === LINE.silence).length;
      R10.early = early; R10.late = late; if (early !== 0 || late !== 1) bad.push('after the answer the clock must restart: silence lines ' + early + ' at +8 ms (want 0) and ' + late + ' at +78 ms (want 1)'); if (r.said.indexOf('Done.') < 0) bad.push('the answer was not spoken'); }
    { const r = rig(V, { hangSpeech: true, create: { silenceMs: 25, idleStopMs: 40 } }); await r.vc.start(); const run = r.H().final('[unk]'); await sleep(300);   // a miss: the app speaks its own line with the clock already running
      R10.pausedSpeaking = r.logs.filter(l => /§NL_VOICE timer paused reason=speaking/.test(l)).length; R10.speakingLines = lines(r).filter(x => x === LINE.silence || x === LINE.timeout).length;
      if (R10.pausedSpeaking < 1 || R10.speakingLines || r.vc.state().phase !== 'listening') bad.push('while the app spoke 300 ms: paused-speaking lines ' + R10.pausedSpeaking + ', silence/timeout lines ' + R10.speakingLines + ', phase ' + r.vc.state().phase); r.vc.cancelSpeech(); await run; }
    return { bad, R10 }; };
  { const r = await p10(V0); ok('P10', !r.bad.length, `film finding 1: while an app turn is pending ${r.R10.dur} ms (16x silenceMs, 10x idleStopMs) the voice says NO silence / time-out line, the mic stays on, \`timer paused reason=busy\` x${r.R10.pausedBusy} and \`reason=speaking\` x${r.R10.pausedSpeaking}; after the answer the clock restarts fresh (silence lines ${r.R10.early} at +8 ms, ${r.R10.late} at +78 ms) ${r.bad.length ? '· ' + r.bad.join(' | ') : ''}`, r.R10.dur !== 400 || r.R10.pausedBusy == null); }
  await mut('MUT busy-not-held', "A.busy++; pauseSil('busy'); var turn, say1 = null;", "var turn, say1 = null;", 'P10', async V => !(await p10(V)).bad.length);
  await mut('MUT speech-not-paused', "A.muted = true; pauseSil('speaking'); onState({ kind: 'speaking', on: true }); try { await say(text); }", "A.muted = true; onState({ kind: 'speaking', on: true }); try { await say(text); }", 'P10', async V => !(await p10(V)).bad.length);

  // ── P11 Talk film finding 3: an offer already made since the context last changed is not made again; the full long line is said once ──
  //    ISSUE: "Do you want to ask: what is the most common element?" was said 4 times in one film, once per turn.
  const MC = 'what is the most common element', LONG = t => 'Do you want to ask: ' + t + '?', LIST = [MC, 'what disciplines are there', 'how many doors'];
  const p11 = async V => { const bad = [], R11 = {}; const ctx = { key: 'HHS|none' };
    const r = rig(V, { create: { walkWhen: () => true, walkWait: 600000 } }); r.core.choicesNow = () => LIST.slice(); r.core.contextKey = () => ctx.key; await r.vc.start();
    const said = () => r.said.slice(), count = t => r.said.filter(x => x === LONG(t)).length;
    await r.vc.walk(LIST.slice()); await sleep(5);
    for (let turn = 0; turn < 4; turn++) { await r.hear('stop'); await r.hear('how many walls'); await sleep(5); }
    R11.counts = LIST.map(count); R11.skips = r.logs.filter(l => /§NL_VOICE walk skip already-offered/.test(l)).length; R11.offers = r.said.filter(x => /^Do you want to ask:/.test(x)).length;
    LIST.forEach((t, i) => { if (R11.counts[i] !== 1) bad.push('the full offer of "' + t + '" was said ' + R11.counts[i] + ' times in 5 walks (want exactly 1)'); });
    if (R11.skips < 1) bad.push('no "walk skip already-offered" line');
    ctx.key = 'HHS|Level 2'; await r.hear('stop'); await r.hear('how many walls'); await sleep(5); R11.afterCtx = count(MC); if (R11.afterCtx !== 2) bad.push('after the context changed the offer was said ' + R11.afterCtx + ' times in all (want 2: made once more)');
    await r.hear('repeat'); await sleep(5); R11.afterRepeat = count(MC); if (R11.afterRepeat !== 3) bad.push('"repeat" must still say the full line (Part C): ' + R11.afterRepeat + ' (want 3)');
    return { bad, R11 }; };
  { const r = await p11(V0); ok('P11', !r.bad.length, `film finding 3: 5 walks over one list of ${LIST.length} -> each full offer said ${JSON.stringify(r.R11.counts)} time(s) (want 1 each), ${r.R11.skips} skip line(s); a changed context offers it again (${r.R11.afterCtx} in all); "repeat" still says the full line (${r.R11.afterRepeat}) ${r.bad.length ? '· ' + r.bad.join(' | ') : ''}`, !r.R11.counts); }
  await mut('MUT offers-not-remembered', "return o.mut === 'noOfferMemory' || !A.offered[t];", "return true;", 'P11', async V => !(await p11(V)).bad.length);
  await mut('MUT offers-never-reset', "if (k !== A.ctxKey) {", "if (false) {", 'P11', async V => !(await p11(V)).bad.length);

  // ── P12 D-A (prompts/NLP_GUIDED_CATEGORIES.md "D-A"): the core's follow-up phrases ("and on level two") are in the recogniser's list ONLY in the moment the core reports them (right after a count) — idle AND while the walk offers —
  //    and in no other moment (pending / letters / number). ISSUE: after "how many doors" Talk's closed list held no follow-up phrase, so "and on level 2" snapped to nothing and was refused.
  const FU = ['and on level 1', 'and on level 2'], FUW = FU.map(t => t.replace(/\b(\d)\b/, (m, d) => ['', 'one', 'two'][d]));
  const p12 = async V => { const bad = [], norm = a => a.map(x => x.toLowerCase());
    const mk = async (fu, walk) => { const r = rig(V, { create: { walkWhen: () => true, walkWait: 600000 } }); r.core.followNow = () => fu.slice(); r.core.flat = () => NAMES.concat(fu, TC.KEYS); await r.vc.start(); if (walk) { await r.vc.walk(NAMES.slice(0, 3)); await sleep(5); } return r; };
    const has = (r, a) => { const p = norm(r.vc.phrases()); return a.filter(t => p.indexOf(t) >= 0).length; };
    { const r = await mk([], false); if (has(r, FU)) bad.push('idle without a count holds ' + has(r, FU) + ' follow-up phrases'); }
    { const r = await mk([], true); if (has(r, FU)) bad.push('walking without a count holds ' + has(r, FU)); r.vc.walk([]); }
    { const r = await mk(FU, false); if (has(r, FU) !== FU.length) bad.push('idle right after a count holds ' + has(r, FU) + ' of ' + FU.length); }
    { const r = await mk(FU, true); if (has(r, FU) !== FU.length) bad.push('walking right after a count holds ' + has(r, FU) + ' of ' + FU.length);
      const a0 = r.asked.length; await r.hear('and on level two'); if (r.asked.length !== a0 + 1 || r.asked[r.asked.length - 1] !== 'and on level 2') bad.push('the follow-up said while the walk offers did not run: asked ' + JSON.stringify(r.asked.slice(a0)));
      r.vc.walk([]); }
    { const r = await mk(FU, true); const a0 = r.asked.length; await r.hear('show slabs'); if (r.asked.length !== a0) bad.push('a term that is NOT the offered choice ran while walking (D2 broken): ' + JSON.stringify(r.asked.slice(a0))); r.vc.walk([]); }
    { const r = await mk(FU, false); r.core.consequenceOf = t => t === 'sales order' ? 'final' : 'safe'; await r.hear('sales order'); if (has(r, FU)) bad.push('pending (yes/no) holds a follow-up phrase'); }
    { const r = await mk(FU, false); await r.hear('number'); if (has(r, FU)) bad.push('after "number" holds a follow-up phrase'); }
    { const r = await mk(FU, false); await r.hear('zzz [unk]'); await r.hear('[unk]'); await r.hear('yes'); if (has(r, FU)) bad.push('letter mode holds a follow-up phrase'); }
    { const r = await mk(FU, false); r.core.flat = () => NAMES.concat(FU, ['level 2'], TC.KEYS); const a0 = r.asked.length; await r.hear('level two'); if (r.asked[r.asked.length - 1] !== 'level 2' || r.asked.length !== a0 + 1) bad.push('a bare "level two" no longer means the bare term: ' + JSON.stringify(r.asked.slice(a0))); }
    return bad; };
  { const bad = await p12(V0); ok('P12', !bad.length, `D-A follow-up phrases ("${FU.join('" · "')}", spoken "${FUW.join('" · "')}"): in the list ONLY when the core reports them (idle + walking), run when said during the walk, absent without a count and in the pending / number / letters moments; a non-offered term still refused while walking; a bare "level two" still the bare term ${bad.length ? '· ' + bad.join(' | ') : ''}`); }
  await mut('MUT follow-always-in-list', "return WALK_WORDS.concat(f != null && !(fo && fo.spoken === false) ? [f] : [], follow(), listNow(), any);", "return WALK_WORDS.concat(f != null && !(fo && fo.spoken === false) ? [f] : [], ['and on level 1', 'and on level 2'], any);", 'P12', async V => !(await p12(V)).length);
  await mut('MUT follow-not-heard-while-walking', "return WALK_WORDS.concat(f != null && !(fo && fo.spoken === false) ? [f] : [], follow(), listNow(), any);", "return WALK_WORDS.concat(f != null && !(fo && fo.spoken === false) ? [f] : [], any);", 'P12', async V => !(await p12(V)).length);
  await mut('MUT follow-refused-by-walk', "&& follow().indexOf(t) < 0 &&", "&&", 'P12', async V => !(await p12(V)).length);

  // ── P9 wiring ──
  { const bad = [], src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
    const nl = src('nl/index.html'), erp = src('erp/howto_talk.js'), fnd = src('viewer/find_talk.js');
    [['nl/index.html', nl], ['erp/howto_talk.js', erp], ['viewer/find_talk.js', fnd]].forEach(([n, t]) => { if (!/kind === 'line'/.test(t)) bad.push(n + ' does not show the voice\'s lines'); if (!/holdToTalk/.test(t)) bad.push(n + ' has no hold-to-talk'); if (!/cancelSpeech/.test(t)) bad.push(n + ' does not pass the speaker\'s cancel'); });
    if (!/'closing'/.test(nl) || !/'closing'/.test(erp) || !/'closing'/.test(fnd)) bad.push('a surface closes the app without the \'closing\' stop reason');
    if (!/mic-off/.test(fnd)) bad.push('Find does not fold audio-only back on mic-off');
    ok('P9', !bad.length, `wiring: three surfaces show 'line', attach holdToTalk, pass cancelSpeech, stop('closing'); Find folds audio-only back on 'mic-off' ${bad.length ? '· ' + bad.join(' | ') : ''}`); }

  // ── P13 owner 2026-12-07 ("Number speak only during Find element give number part", NL_VOICE.md Part D "number only in Find"): "number" (and the digit mode it opens) is heard ONLY in the idle Find moment
  //    where a record is given by its number (ERP How To: core.grammarExtra + core.openTerm, erp/howto_talk.js; the viewer's Find has NO number moment, so it has no grammarExtra and never hears it). In a walk / offer / closed
  //    moment (clash list, walk-there, Menu rounds are all walks or closed moments) the word is a MISS and runs nothing. ──
  const p13 = async V => { const bad = [], n = {};
    { const r = rig(V); await r.vc.start(); n.idle = r.vc.phrases().length; n.idleHasNumber = r.vc.phrases().indexOf('number') >= 0; await r.hear('number'); const st = r.vc.state(); await r.hear('nine nine');
      if (!st.number) bad.push('idle Find moment: "number" did not open the digit mode'); if (r.asked.indexOf('#99') < 0) bad.push('idle Find moment: "number nine nine" did not ask #99 ' + JSON.stringify(r.asked)); }
    { const r = rig(V); await r.vc.start(); await r.hear('number nine nine'); if (r.asked.indexOf('#99') < 0) bad.push('idle Find moment: the whole utterance "number nine nine" did not ask #99'); }
    { const r = rig(V); await r.vc.start(); await r.vc.walk(NAMES); await sleep(10); n.walk = r.vc.phrases().length; n.walkHasNumber = r.vc.phrases().some(w => w === 'number' || D1.digits.indexOf(w) >= 0); await r.hear('number'); const st = r.vc.state(); await r.hear('number nine nine');
      if (st.number) bad.push('walking: "number" opened the digit mode'); if (r.asked.length) bad.push('walking: number ran ' + JSON.stringify(r.asked)); if (n.walkHasNumber) bad.push('walking list holds a number word'); }
    { const r = rig(V); r.core.momentNow = () => ['move', 'go', 'reset', 'restart']; await r.vc.start(); n.moment = r.vc.phrases().length; await r.hear('number'); const st = r.vc.state(); await r.hear('number nine nine');
      if (st.number) bad.push('closed moment: "number" opened the digit mode'); if (r.asked.length) bad.push('closed moment: number ran ' + JSON.stringify(r.asked)); }
    { const r = rig(V, { create: {} }); r.core.grammarExtra = () => []; await r.vc.start(); n.viewerIdle = r.vc.phrases().length; await r.hear('number'); if (r.vc.state().number || r.vc.phrases().some(w => w === 'number')) bad.push('a core with no number moment (the viewer Find) heard "number"'); }
    return { bad, n }; };
  { const r = await p13(V0); L('§W-VOICE-PKG NUMBER idle(ERP find moment, with number+digits)=' + r.n.idle + ' idle(viewer Find: no number moment)=' + r.n.viewerIdle + ' walking=' + r.n.walk + ' closed-moment=' + r.n.moment + ' (the idle list is unchanged by the gate: it was already the only list that held number; the gate stops the word being ACTED ON in the other moments)');
    ok('P13', !r.bad.length, `"number" opens the digit mode ONLY in the idle Find moment (ERP record-by-number); in a walk / closed moment it is a miss and runs nothing; a core with no number moment never hears it ${r.bad.length ? '· ' + r.bad.join(' | ') : ''}`); }
  await mut('MUT number-anywhere', "&& !A.walk && !momentNow() && o.mut !== 'numberAnywhere') {", ") {", 'P13', async V => !(await p13(V)).bad.length);

  const verdict = fail ? 'FAIL' : (vac || red < redN) ? 'INCONCLUSIVE' : 'PASS';
  L(`§W-VOICE-PKG checks=${Object.keys(R).length} fail=${fail} red=${red}/${redN} vacuous=${vac} conf_min=${SHIPPED == null ? 'NOT-MEASURED' : SHIPPED} verdict=${verdict}`);
  LOG.end(() => process.exit(fail ? 1 : verdict === 'PASS' ? 0 : 2));
})().catch(e => { console.error(e); process.exit(1); });
