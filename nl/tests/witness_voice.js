// ⚠ DO NOT REMOVE — WITNESS W-VOICE (2026-12-05, prompts/NLP_GUIDED_CATEGORIES.md §G17 (4) Part A "on-device voice"). READ nl/tests/witness_voice.log AFTER EVERY RUN.
// ISSUES THIS PROVES OR DISPROVES (each check names its own):
//   V1  a transcript that is a list-2 term (and one a letter off) is SNAPPED and RUNS exactly that term                  X of N
//   V2  a transcript that is NOT a list-2 term never acts (the ask count stays 0)                                         X of N
//   V3  a feature whose class is declared 'final' is held until a spoken "yes"; "no"/anything else cancels; an undeclared class is not gated (never inferred)
//   V4  voice is OFF with a stated reason unless on-device is PROVEN; processLocally is never set false; start() is never called when off
//   V5  the phrases handed to the recogniser = core.flat() (list 2); unsupported is logged, not silent
//   V7  the engine path (Part B, nl/voice_vosk.js): per-turn phrases = core.flat(); yes/no only while a final action waits; a missing engine → off + reason
//   V8  the SPOKEN form (lower case, digits as words, no punctuation) of every list-2 term snaps back to that term
//   V6  "what can I say" speaks ONE "Say …" sentence of list-2 terms (NL_VOICE Part C) and runs no feature · interim results narrow (unfold) and never act
//   MUT1 an adapter that acts on an unsnapped transcript → V2 must FAIL · MUT2 the 'final' gate removed → V3 must FAIL · MUT3 a server fallback (processLocally=false, no check) → V4 must FAIL · MUT4 'unavailable' falls through to listening → V4 must FAIL · MUT5 no exact spoken-form match → V8 must FAIL · MUT6 yes/no phrase swap removed → V7 must FAIL
//   PART D (2026-12-06, prompts/NL_VOICE.md D1/D2) CHANGED these expectations, none deleted: the SPEECH vocabulary is single words, so (V5/V7) the phrases handed to a recogniser are the D1/D2 list of the moment
//   (core.flat() minus the dropped phrases + the any-time words), not the whole typed list; (V6) the list is asked by saying "help" (the typed "what can I say" is dropped from speech and is refused if heard: V6b);
//   (V8) the dropped phrases and the any-time words are excluded from the snap-back (the any-time words are V10 in witness_voice_pkg.js); "Help" the feature and "help" the any-time word are the SAME word: the any-time meaning wins (reported).
//   VACUOUS (an empty sample) → INCONCLUSIVE, never PASS.
// Node, no browser: nl/voice.js over a FAKE recogniser, nl/nl_core.js over a simulated port on the REAL HHS DB. Real audio: nl/tests/probe_voice_audio.js.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js'));
const PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
const loadSrc = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, structuredClone }); return m.exports; };
const CORE_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8'), VOICE_SRC = fs.readFileSync(path.join(ROOT, 'nl/voice.js'), 'utf8');
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_voice.log'));
const L = s => { console.log(s); LOG.write(s + '\n'); };
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
function hub() { const eps = []; return { ep() { const e = { onmessage: null, postMessage(m) { const c = structuredClone(m); eps.forEach(o => { if (o !== e && o.onmessage) setImmediate(() => o.onmessage({ data: c })); }); }, close() {} }; eps.push(e); return e; } }; }
function fakeApp(ep, b) {
  ep.onmessage = e => { const m = e.data;
    if (m.type === 'hello') ep.postMessage({ type: 'hello-back', from: 'viewer', app: 'viewer', building: b.name, dbUrl: b.url, elements: b.N });
    if (m.type === 'query') { try { const r = b.db.exec(m.sql, m.params || []), x = r[0], rows = x ? x.values : []; ep.postMessage({ type: 'result', id: m.id, columns: x ? x.columns : [], rows, capped: false, total: rows.length }); } catch (err) { ep.postMessage({ type: 'result', id: m.id, error: err.message }); } } };
}
// a fake Web Speech: records what the adapter did to it
function mkSR(o) {
  o = o || {}; const rec = { assigned: [], started: 0, constructed: 0, inst: null };
  class FakeSR {
    constructor() { rec.constructed++; rec.inst = this; this._pl = undefined; }
    set processLocally(v) { rec.assigned.push(v); if (!o.noPL) this._pl = v; } get processLocally() { return this._pl; }
    start() { rec.started++; if (o.startThrows) throw Object.assign(new Error('x'), { name: o.startThrows }); }
    stop() {}
  }
  if (o.phrasesUnsupported !== true) Object.defineProperty(FakeSR.prototype, 'phrases', { set(v) { rec.phrases = v.map(p => p.phrase); }, get() { return rec.phrases; }, configurable: true });
  if (o.av !== null) FakeSR.available = async opt => { rec.availOpt = opt; return o.av || 'available'; };
  if (o.av !== null) FakeSR.install = async opt => { rec.installOpt = opt; return o.install !== false; };
  class Phrase { constructor(p, b) { this.phrase = p; this.boost = b; } }
  return { SR: FakeSR, SRPhrase: o.noPhraseCtor ? null : Phrase, rec };
}
const res = (tx, fin) => { const r = [{ transcript: tx }]; r.isFinal = fin; return { resultIndex: 0, results: [r] }; };
const settle = () => new Promise(r => setImmediate(r));

async function checks(V, core, ctl) {   // V = the module under test (voice.js)
  const out = {}, fl = core.flat(), F = ctl.finalName;
  const mk = (srOpt, extra) => { const f = mkSR(srOpt), calls = { ask: [], say: [], unfold: [], states: [], log: [] };
    const a = V.create(Object.assign({ core, SR: f.SR, SRPhrase: f.SRPhrase, ask: async t => { calls.ask.push(t); return { kind: 'answer' }; }, say: async t => { calls.say.push(t); }, unfold: t => calls.unfold.push(t), onState: e => calls.states.push(e), log: s => calls.log.push(s) }, extra || {}));
    return { a, f, calls }; };
  const hear = async (h, tx) => { if (!h.f.rec.inst || !h.f.rec.inst.onresult) return; h.f.rec.inst.onresult(res(tx, true)); await settle(); await settle(); };
  const live = async (srOpt, extra) => { const h = mk(srOpt, extra); const ok = await h.a.start(); h.ok = ok; return h; };

  // V1 — snap + run (full path: recogniser event → snap → ask), exact and one letter off
  { const terms = [...new Set(core.l2().filter(g => !g.esc && !g.act).flatMap(g => g.terms.slice(0, 3)))].slice(0, 24);
    let okE = 0, okN = 0, nN = 0; const bad = [];
    for (const t of terms) { const h = await live(); await hear(h, t); if (h.calls.ask.length === 1 && h.calls.ask[0] === t) okE++; else bad.push(`exact "${t}"→${JSON.stringify(h.calls.ask)}`);
      const w = t.split(' '), i = w.map((x, j) => [x.length, j]).sort((x, y) => y[0] - x[0])[0][1]; if (w[i].length < 5) continue; nN++;
      w[i] = w[i].slice(0, -1) + (w[i].slice(-1) === 'x' ? 'z' : 'x'); const h2 = await live(); await hear(h2, w.join(' ')); if (h2.calls.ask.length === 1 && h2.calls.ask[0] === t) okN++; else bad.push(`typo "${w.join(' ')}"→${JSON.stringify(h2.calls.ask)} want "${t}"`); }
    bad.slice(0, 6).forEach(x => L('  §VOICE_V1_BAD ' + x));
    out.V1 = { pass: terms.length > 0 && okE === terms.length && okN === nN, vac: !terms.length || !nN, msg: `${okE} of ${terms.length} list-2 terms heard exactly → snapped and run as that term · ${okN} of ${nN} heard one letter off → the same term` }; }
  // V2 — an out-of-list transcript never acts
  { const junk = ['order me a pizza', 'delete the building', 'xylophone quartz', 'purple monkey dishwasher', 'transfer all the money', 'zzzz'], bad = []; let n = 0, nb = 0;
    for (const j of junk) { const h = await live(); await hear(h, j); n++; const b0 = bad.length; if (h.calls.ask.length) bad.push(`"${j}" ran ${JSON.stringify(h.calls.ask)}`); if (!h.calls.states.some(s => s.kind === 'refused')) bad.push(`"${j}" gave no refusal state`); if (bad.length > b0) nb++; }
    bad.forEach(x => L('  §VOICE_V2_BAD ' + x));
    out.V2 = { pass: n > 0 && !bad.length, vac: !n, msg: `${n - nb} of ${n} out-of-list transcripts refused, nothing ran` }; }
  // V9 (2026-12-05, the Part 2 film take): a closed grammar FORCES unlisted speech onto list words ("Make the slabs blue." came back as "many the slabs")
  //   → it must NOT act; a result holding [unk] (a word outside the list) is refused out loud, never silent; a real term still runs
  { const forced = ['many the slabs', 'many the walls', 'make [unk] blue', '[unk]', 'show the [unk]'], bad = []; let n = 0;
    for (const j of forced) { const h = await live(); await hear(h, j); n++; if (h.calls.ask.length) bad.push(`"${j}" ran ${JSON.stringify(h.calls.ask)}`); if (!h.calls.states.some(s => s.kind === 'refused')) bad.push(`"${j}" gave no refusal`); }
    const g = await live(); await hear(g, 'how many slabs'); const good = g.calls.ask.length === 1 && g.calls.ask[0] === 'how many slabs';
    bad.forEach(x => L('  §VOICE_V9_BAD ' + x));
    out.V9 = { pass: n > 0 && !bad.length && good, vac: !n, msg: `${n - new Set(bad.map(b => b.split('"')[1])).size} of ${n} forced/[unk] transcripts refused, nothing ran · "how many slabs" ran: ${good}` }; }
  // V3 — the final gate
  { const bad = []; let n = 0;
    if (!F) { out.V3 = { pass: false, vac: true, msg: 'no feature snaps to itself — nothing to gate' }; }
    else {
      const h = await live(); await hear(h, F); n++;
      if (h.calls.ask.length) bad.push('ran before "yes"'); if (!h.calls.say.some(s => /say yes/i.test(s))) bad.push('did not ask for "yes"'); if (h.a.state().pending !== F) bad.push('not pending');
      await hear(h, 'yes'); if (h.calls.ask.length !== 1 || h.calls.ask[0] !== F) bad.push('"yes" did not run it: ' + JSON.stringify(h.calls.ask));
      for (const other of ['no', 'maybe later', 'how many doors']) { const g = await live(); await hear(g, F); await hear(g, other); n++; if (g.calls.ask.length) bad.push(`"${other}" after the prompt ran ${JSON.stringify(g.calls.ask)}`); if (g.a.state().pending) bad.push('still pending after ' + other); }
      const g = await live(); await hear(g, 'yes'); n++; if (g.calls.ask.length) bad.push('a bare "yes" ran something');
      const U = ctl.undeclaredName; if (U) { const u = await live(); await hear(u, U); n++; if (!(u.calls.ask.length === 1 && u.calls.ask[0] === U)) bad.push(`undeclared-class feature "${U}" was gated or not run: ${JSON.stringify(u.calls.ask)}`); }
      bad.forEach(x => L('  §VOICE_V3_BAD ' + x));
      out.V3 = { pass: !bad.length, vac: false, msg: `${n - bad.length} of ${n} gate paths correct: final feature "${F}" held until "yes"; no/other/bare yes run nothing; undeclared class "${ctl.undeclaredName}" runs without a gate` }; } }
  // V4 — the on-device gate
  { const bad = []; let n = 0; const exp = (name, srOpt, reason, extra) => live(srOpt, extra).then(h => { n++; const st = h.a.state(); if (h.ok !== false || st.phase !== 'off' || !(st.reason || '').startsWith(reason)) bad.push(`${name}: ok=${h.ok} phase=${st.phase} reason=${st.reason} want ${reason}`);
      if (!h.calls.log.some(s => s.startsWith('§NL_VOICE off reason=' + reason))) bad.push(name + ': no §NL_VOICE off line'); if (h.f.rec.started) bad.push(name + ': start() was called while off'); return h; });
    { const h = mk({}, { SR: null }); const ok = await h.a.start(); n++; if (ok !== false || h.a.state().reason !== 'no-speech-recognition') bad.push('no API: ' + h.a.state().reason); }
    await exp('available() missing', { av: null }, 'on-device-unverifiable');
    await exp('unavailable', { av: 'unavailable' }, 'on-device-unavailable');
    await exp('install fails', { av: 'downloadable', install: false }, 'install-failed');
    await exp('processLocally ignored', { noPL: true }, 'processLocally-unsupported');
    { const h = await live({ startThrows: 'NotAllowedError' }); n++; if (h.ok !== false || !(h.a.state().reason || '').startsWith('start-threw')) bad.push('start throw: ' + h.a.state().reason); }
    { const h = await live(); if (h.f.rec.inst) h.f.rec.inst.onerror({ error: 'language-not-supported' }); n++; if (h.a.state().phase !== 'off' || h.a.state().reason !== 'error:language-not-supported') bad.push('recogniser error: ' + JSON.stringify(h.a.state())); }
    { const h = await live({ av: 'downloadable' }); n++; if (!h.ok || !h.f.rec.installOpt || h.f.rec.installOpt.processLocally !== true) bad.push('downloadable should install on-device then listen'); }
    { const h = await live(); n++; const r = h.f.rec; if (!h.ok || !r.inst || r.started !== 1 || r.inst.lang !== 'en-US' || r.inst.processLocally !== true || r.assigned.some(v => v !== true) || !r.availOpt || r.availOpt.processLocally !== true) bad.push(`listening: ${JSON.stringify({ ok: h.ok, started: r.started, lang: r.inst.lang, pl: r.inst.processLocally, assigned: r.assigned, avail: r.availOpt })}`); }
    bad.forEach(x => L('  §VOICE_V4_BAD ' + x));
    out.V4 = { pass: n > 0 && !bad.length, vac: !n, msg: `${n - bad.length} of ${n} gate cases correct (off + reason when on-device is not proven; processLocally only ever true; en-US)` }; }
  // V5 — the phrases = list 2
  { const bad = []; const h = await live(); const ph = h.f.rec.phrases || [];
    const idle = fl.filter(t => !V.DROPPED.includes(t.toLowerCase()) && !V.VOCAB.anytime.includes(t.toLowerCase())).concat(V.VOCAB.anytime, V.VOCAB.sound.flatMap(w => [w, w + ' please']));   // D1: the speech list (typed phrases dropped, single words added)
    if (!(fl.length && ph.length === idle.length && idle.every((t, i) => ph[i] === t))) bad.push(`phrases ${ph.length} vs the speech list ${idle.length}`);
    const g = await live({ phrasesUnsupported: true }); if (!g.calls.log.some(s => s.startsWith('§NL_VOICE phrases=unsupported'))) bad.push('unsupported not logged'); if (!g.ok) bad.push('absence of phrases must not turn voice off');
    bad.forEach(x => L('  §VOICE_V5_BAD ' + x));
    out.V5 = { pass: fl.length > 0 && !bad.length, vac: !fl.length, msg: `${ph.length} of ${idle.length} speech-list terms handed over as biasing phrases (in order; list 2 minus the dropped phrases, plus the any-time words); an unsupported browser logs it and stays on` }; }
  // V6 — what can I say · interim
  { const bad = []; const asked = [], said = [];   // NL_VOICE Part C: the reply is ONE "Say …" sentence from the core's own turn (sayOf), not 12 terms read out
    const a6 = V.create({ core, say: async t => { said.push(t); }, ask: async t => { asked.push(t); return core.ask(t, 'voice'); }, log: () => {}, onState: () => {} });
    await a6.final('help'); await settle();
    const m6 = said.map(s => /^Say (.+?)(?:, or another one on the screen)?\.$/.exec(s)).find(Boolean), named6 = m6 ? m6[1].split(' or ') : [];
    if (!(asked.length === 1 && asked[0] === 'what can I say')) bad.push('ask: ' + JSON.stringify(asked));   // the spoken word "help" asks the core's typed keyword
    { const ask2 = []; const a7 = V.create({ core, say: async () => {}, ask: async t => { ask2.push(t); return {}; }, log: () => {}, onState: () => {} }); await a7.final('what can I say'); await a7.final('start over'); await a7.final('reset'); await a7.final('close all'); if (ask2.length) bad.push('V6b a dropped phrase was heard and RAN: ' + JSON.stringify(ask2)); }   // V6b: the multi-word phrases are gone from speech if (!(named6.length >= 1 && named6.every(x => fl.indexOf(x) >= 0))) bad.push('did not speak a "Say …" sentence of list-2 terms: ' + JSON.stringify(said));
    const g = await live(); if (g.f.rec.inst && g.f.rec.inst.onresult) g.f.rec.inst.onresult(res('how man', false)); await settle(); if (!(g.calls.unfold.length === 1 && g.calls.unfold[0] === 'how man') || g.calls.ask.length) bad.push('interim: unfold=' + JSON.stringify(g.calls.unfold) + ' ask=' + JSON.stringify(g.calls.ask));
    bad.forEach(x => L('  §VOICE_V6_BAD ' + x));
    out.V6 = { pass: !bad.length, vac: false, msg: `"help" (typed: "what can I say") runs the core's list turn and speaks ONE "Say …" sentence of list-2 terms (Part C); an interim result unfolds and never acts` }; }
  // V7 — the engine path (Part B): prepare reasons, per-turn phrases = list 2, only yes/no while a final action waits
  { const bad = []; let n = 0; const idle7 = fl.filter(t => !V.DROPPED.includes(t.toLowerCase()) && !V.VOCAB.anytime.includes(t.toLowerCase())).concat(V.VOCAB.anytime, V.VOCAB.sound.flatMap(w => [w, w + ' please']));
    const eng = o => { const e = { name: 'fake', prep: o.prep === undefined ? true : o.prep, started: 0, sets: [], handlers: null, stopped: 0, prepare: async () => e.prep, start: async h => { e.started++; e.handlers = h; e.first = h.phrases; }, setPhrases: async p => { e.sets.push(p); }, stop: () => { e.stopped++; } }; return e; };
    const mkE = (e) => { const calls = { ask: [], say: [], log: [], states: [] }; return { a: V.create({ core, engine: e, ask: async t => { calls.ask.push(t); return {}; }, say: async t => { calls.say.push(t); }, log: s => calls.log.push(s), onState: s => calls.states.push(s) }), calls }; };
    { const e = eng({ prep: 'no-model-url' }), h = mkE(e); const ok = await h.a.start(); n++; if (ok !== false || h.a.state().reason !== 'no-model-url' || e.started || !h.calls.log.some(l => l.startsWith('§NL_VOICE off reason=no-model-url'))) bad.push('prepare reason not honoured: ' + JSON.stringify(h.a.state())); }
    { const e = eng({}), h = mkE(e); const ok = await h.a.start(); n++; if (!ok || e.started !== 1 || !e.first || e.first.length !== idle7.length || !e.first.every((t, i) => t === idle7[i])) bad.push('start phrases != the D1 speech list'); 
      await e.handlers.final('how many doors'); n++; if (!(e.sets.length === 1 && e.sets[0].length === idle7.length)) bad.push('no per-turn phrase refresh after a final: sets=' + e.sets.length); }
    if (F) { const e = eng({}), h = mkE(e); await h.a.start(); await e.handlers.final(F); n++;
      const ph = e.sets[e.sets.length - 1]; if (!(ph && ph.length === 2 && ph[0] === 'yes' && ph[1] === 'no')) bad.push('while a final action waits the phrases must be exactly yes/no: ' + JSON.stringify(ph));
      await e.handlers.final('yes'); n++; const back = e.sets[e.sets.length - 1]; if (!(back && back.length === idle7.length)) bad.push('after yes the list 2 must be back: ' + (back && back.length)); if (!(h.calls.ask.length === 1 && h.calls.ask[0] === F)) bad.push('yes did not run the held feature'); }
    { const sp = fl.map(t => V.spoken(t)), badSp = sp.filter(x => /[^a-z' ]/.test(x) || !x); n++; if (badSp.length) bad.push(`${badSp.length} spoken forms hold a digit/punctuation/empty: ${JSON.stringify(badSp.slice(0, 3))}`); }
    bad.forEach(x => L('  §VOICE_V7_BAD ' + x));
    out.V7 = { pass: n > 0 && !bad.length, vac: !n, msg: `${n - bad.length} of ${n} engine-path checks correct (a missing model/engine → off + reason and never started; start + every turn hand over the D1 speech list (list 2 minus the dropped phrases + the single words); only yes/no while a final action waits; every spoken form is plain a-z words)` }; }
  // V8 — the spoken form of EVERY list-2 term (what a closed-grammar recogniser returns: lower case, digits as words, no punctuation) snaps back to that term
  { const bad = []; let n = 0, amb = 0; const seen = new Map(); fl.forEach(t => { const k = V.spoken(t); seen.set(k, (seen.get(k) || new Set()).add(t)); });
    for (const t of fl) { if (t === F || (core.consequenceOf && core.consequenceOf(t) === 'final') /* G18 (8) rule 2: a first-word alias ("Sound" = "Sound FX") inherits its feature's gate: it asks "Say yes" first (V3 judges the gate) */ || V.DROPPED.includes(t.toLowerCase()) || V.VOCAB.anytime.includes(t.toLowerCase())) continue; /* PART D: those are not speech terms any more */ if (seen.get(V.spoken(t)).size > 1) { amb++; continue; }
      const h = await live(); await hear(h, V.spoken(t)); n++; if (!(h.calls.ask.length === 1 && h.calls.ask[0] === t)) bad.push(`"${t}" spoken "${V.spoken(t)}" → ${JSON.stringify(h.calls.ask)}`); }
    bad.slice(0, 12).forEach(x => L('  §VOICE_V8_BAD ' + x));
    out.V8 = { pass: n > 0 && !bad.length, vac: !n, msg: `${n - bad.length} of ${n} list-2 terms, spoken as a closed-grammar recogniser would return them, snap back to that term (${amb} terms share a spoken form with another and are excluded; the gated feature is excluded)` }; }
  return out;
}

(async () => {
  const SQL = await initSqlJs(), rel = 'buildings/HHS_Office_Federated_extracted.db', db = new SQL.Database(fs.readFileSync(path.join(ROOT, rel)));
  const b = { db, name: 'HHS Office', url: '../' + rel, N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] };
  const Core = loadSrc(CORE_SRC);
  const h = hub(); fakeApp(h.ep(), b);
  const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: () => {} });
  const st = await core.start(); await core.treeReady();
  if (st !== 'linked') { L('§VOICE_VACUOUS the core did not link to HHS'); L('W-VOICE INCONCLUSIVE'); process.exit(2); }
  // the witness DECLARES one feature 'final' (no real feature declares a class yet: §G17 (1b-d) gap) — the adapter never infers it
  const snapsSelf = FEAT.filter(f => core.snap(f.name) === f.name);
  const fin = snapsSelf[0], und = snapsSelf[1];
  if (fin) core.setFeatures(FEAT.map(f => f.name === fin.name ? Object.assign({}, f, { consequence: 'final' }) : f));
  const ctl = { finalName: fin && fin.name, undeclaredName: und && und.name };
  L(`§VOICE_SETUP HHS N=${b.N} list2=${core.flat().length} final-declared=${JSON.stringify(ctl.finalName)} undeclared=${JSON.stringify(ctl.undeclaredName)} consequenceOf(final)=${core.consequenceOf(ctl.finalName)}`);

  let fail = 0, vac = 0;
  const report = (tag, r, ids) => { ids.forEach(id => { const c = r[id]; if (c.vac) vac++; if (!c.pass) fail++; L(`${c.pass ? 'PASS' : c.vac ? 'INCONCLUSIVE' : 'FAIL'} ${tag}${id} ${c.msg}`); }); };
  const VP = loadSrc(VOICE_SRC), real = await checks(VP, core, ctl);
  report('', real, ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9']);

  // mutants: each must make ITS check FAIL (else the check cannot fail)
  const mut = async (name, from, to, id) => {
    if (VOICE_SRC.split(from).length !== 2) { L(`INCONCLUSIVE ${name} mutation pattern not found exactly once`); vac++; return; }
    const r = await checks(loadSrc(VOICE_SRC.replace(from, to)), core, ctl), killed = !r[id].pass;
    L(`${killed ? 'PASS' : 'FAIL'} ${name} mutant "${to.slice(0, 60)}" → ${id} ${killed ? 'FAILS as it must (' + r[id].msg + ')' : 'STILL PASSES — the check cannot see this defect'}`); if (!killed) fail++; };
  await mut('MUT1', "if (t == null) return miss('not-a-choice', heard);", "if (t == null) t = heard;", 'V2');
  await mut('MUT2', "core.consequenceOf(t) === 'final'", "core.consequenceOf(t) === 'never'", 'V3');
  await mut('MUT5', "var t = exact(heard); if (t == null) t = strict(heard);", "var t = core.snap(heard);", 'V8');
  await mut('MUT7', "if (t == null) t = strict(heard);", "if (t == null) t = core.snap(heard);", 'V9');
  await mut('MUT6', "if (A.pending) return core.pendingWords ? core.pendingWords(A.pending) : ['yes', 'no'];", "if (A.pending) return core.flat();", 'V7');   // Item 4b: the pending words come from the core (an app offer adds "stop")   // §G18 (9)(c) follow-up 2: the line gained the app's grammarExtra()
  await mut('MUT3', "rec.processLocally = true;\n      if (rec.processLocally !== true) return off('processLocally-unsupported');", "rec.processLocally = false;", 'V4');
  await mut('MUT4', "else if (av !== 'available') return off('on-device-' + av);", "else if (false) return off('on-device-' + av);", 'V4');
  // P0: the page's inline scripts compile and carry the hook (a node witness never loads the page)
  { const html = fs.readFileSync(path.join(ROOT, 'nl/index.html'), 'utf8'), blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]), bad = [];
    blocks.forEach((bk, i) => { try { new vm.Script('(async () => {' + bk + '\n})', { filename: 'nl/index.html#script' + i }); } catch (e) { bad.push(i + ': ' + e.message); } });
    const wired = /<script src="voice\.js"><\/script>/.test(html) && /id="mic"/.test(html) && /NLVoice\.create|V\.create\(/.test(html);
    const c = blocks.length > 0 && !bad.length && wired; if (!c) fail++; L(`${c ? 'PASS' : 'FAIL'} P0 ${blocks.length - bad.length} of ${blocks.length} inline script block(s) of nl/index.html compile · mic button + voice.js + adapter wired=${wired}${bad.length ? ' · ' + bad.join(' | ') : ''}`); }
  const verdict = fail ? 'FAIL' : vac ? 'INCONCLUSIVE' : 'PASS';
  L(`W-VOICE ${verdict} (${fail} failing, ${vac} vacuous)`);
  core.close(); LOG.end(() => process.exit(fail ? 1 : vac ? 2 : 0));
})().catch(e => { console.error(e); process.exit(1); });
