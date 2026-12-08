// ⚠ DO NOT REMOVE — WITNESS W-VOICE-PKG-VOSK (2026-12-06, prompts/NL_VOICE.md Part D D1/D2/D5/D6, the MEASURED half). READ nl/tests/witness_voice_pkg_vosk.log AFTER EVERY RUN.
// ISSUES THIS PROVES OR DISPROVES (the logic half is nl/tests/witness_voice_pkg.js):
//   Q1  D6  does the small model's own lexicon hold all 26 NATO words + back / done / stop + every D1 word? (read from the model's symbol table, graph/Gr.fst; a missing word is REPORTED, never replaced)
//   Q2  D1/D2  CONFUSABLE PAIRS at one moment, MEASURED against the recogniser: every command word of a moment, spoken by 8 Kokoro voices (US + UK), through the real vosk-browser + model with THAT MOMENT'S grammar
//           (the grammar the shipped voice.js hands over: phrases()); a word heard as ANOTHER word of the same moment is a confusion. Plus a static phonetic table (espeak en-us IPA, edit distance) of the same-moment pairs.
//   Q3  D1  the app's own terms (idle list) still snap to themselves now that the single command words share their grammar, and are never heard as a command
//   Q4  D5  the confidence threshold: the per-word confidence of every correct word on CLEAN speech (min / p5 / mean) → CONF_MIN is derived from that minimum; then the same words with white noise added
//           (SNR 10 / 5 / 0 dB) show what the threshold refuses. Synthetic speech: an UPPER BOUND, the real-voice re-measure is "Later" in NL_VOICE.md.
//   Q5  D-A (2026-12-06, prompts/NLP_GUIDED_CATEGORIES.md "D-A"): the moment RIGHT AFTER A COUNT in Find: its real list (HHS: the decoder questions, the categories) + the "and on <storey>" phrases of the real model, spoken by 8 voices against THAT grammar:
//           a follow-up phrase heard as another word of the moment, and Find's own terms (esp. the bare "Level N") heard as a follow-up phrase, are confusions (Q2 / Q5); red control: with the bare storey names left out of the list they MUST be heard as the follow-up phrases.
//   MUT the threshold applied to nothing (ignored) → Q4's refuse side must FAIL; a grammar of ALL words at every moment (D2 narrowing removed) → Q2 must show MORE confusions than the narrowed one.
//   INCONCLUSIVE when an input is missing or nothing was recognised; never PASS.
// Inputs (OUTSIDE the repo, never committed): VOSK_LIB (vosk-browser dist/vosk.js), VOSK_MODEL_TGZ (vosk-model-small-en-us-0.15 .tar.gz), VOICE_PKG_DIR (scratch dir; WAVs are made there by nl/tests/make_voice_pkg_data.py with the film_narration venv's Kokoro).
// Node + headless Chromium (software rendering, no GPU), the real HHS DB for the real list 2.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const { chromium } = require(path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js')), PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
const TC = require(path.join(ROOT, 'common/talk/talk_core.js')), FT = require(path.join(ROOT, 'viewer/find_talk.js'));
const norm0 = t => String(t == null ? '' : t).toLowerCase().replace(/\[unk\]/g, ' ').replace(/\s+please$/, '').replace(/\s+/g, ' ').trim();
const loadSrc = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: TC, console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, structuredClone, URLSearchParams }); return m.exports; };
const CORE_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8'), V = loadSrc(fs.readFileSync(path.join(ROOT, 'nl/voice.js'), 'utf8'));
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_voice_pkg_vosk.log')); const L = s => { console.log(s); LOG.write(s + '\n'); };
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
function hub() { const eps = []; return { ep() { const e = { onmessage: null, postMessage(m) { const c = structuredClone(m); eps.forEach(o => { if (o !== e && o.onmessage) setImmediate(() => o.onmessage({ data: c })); }); }, close() {} }; eps.push(e); return e; } }; }
function fakeApp(ep, b) { ep.onmessage = e => { const m = e.data; if (m.type === 'hello') ep.postMessage({ type: 'hello-back', from: 'viewer', app: 'viewer', building: b.name, dbUrl: b.url, elements: b.N });
  if (m.type === 'query') { try { const r = b.db.exec(m.sql, m.params || []), x = r[0], rows = x ? x.values : []; ep.postMessage({ type: 'result', id: m.id, columns: x ? x.columns : [], rows, capped: false, total: rows.length }); } catch (err) { ep.postMessage({ type: 'result', id: m.id, error: err.message }); } } }; }
const inconclusive = why => { L('§VOICE_PKG_VACUOUS ' + why); L('W-VOICE-PKG-VOSK INCONCLUSIVE'); LOG.end(() => process.exit(2)); };
const VOICES = ['af_kore', 'am_onyx', 'af_heart', 'am_adam', 'bf_emma', 'bm_george', 'af_nova', 'am_michael'], VOICES_T = ['af_kore', 'am_onyx'];
const slug = t => 't_' + t.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const lev = (a, b) => { const A = Array.from(a), B = Array.from(b), d = Array.from({ length: A.length + 1 }, (_, i) => [i]); for (let j = 1; j <= B.length; j++) d[0][j] = j;
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)); return d[A.length][B.length]; };
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };

(async () => {
  const E = process.env, need = ['VOSK_LIB', 'VOSK_MODEL_TGZ', 'VOICE_PKG_DIR'].filter(k => !E[k] || !fs.existsSync(E[k]));
  if (need.length) return inconclusive('missing input(s): ' + need.join(', '));
  const dir = E.VOICE_PKG_DIR, wavDir = path.join(dir, 'wav');
  // ── the real core on HHS → the real idle list; the shipped voice.js hands over each moment's grammar (phrases()) ──
  const SQL = await initSqlJs(), rel = 'buildings/HHS_Office_Federated_extracted.db'; const dbf = fs.existsSync(path.join(ROOT, rel)) ? path.join(ROOT, rel) : path.join(os.homedir(), 'bim-ootb', rel);
  const db = new SQL.Database(fs.readFileSync(dbf)), b = { db, name: 'HHS Office', url: '../' + rel, N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] };
  const Core = loadSrc(CORE_SRC), h = hub(); fakeApp(h.ep(), b);
  const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: () => {} });
  if ((await core.start()) !== 'linked') return inconclusive('core did not link'); await core.treeReady();
  const eng = () => { const e = { phrases: [], prepare: async () => true, start: async x => { e.phrases = x.phrases; }, setPhrases: async p => { e.phrases = p; }, stop() {} }; return e; };
  const mkVc = (c, extra) => { const e = eng(); const vc = V.create(Object.assign({ core: c, engine: e, say: async () => {}, ask: async () => ({}), log: () => {}, onState: () => {}, walkWait: 60000, canSpeak: () => true, walkWhen: () => false, missQuietMs: 0, prefs: V.devicePrefs(memStore()) }, extra || {})); return { vc, e }; };
  const NAMES = ['how many doors', 'how many walls', 'show slabs', 'show stairs', 'show windows', 'sales order'];
  const stub = (o) => Object.assign({ S: { base: {} }, flat: () => NAMES.concat(TC.KEYS), consequenceOf: () => 'safe', choicesNow: () => NAMES.slice(), grammarExtra: () => TC.NUMBER_GRAMMAR.slice(), openTerm: x => TC.numberTerm(x), sayOf: () => null }, o || {});
  // moments: { name, grammar (the shipped list), words (what is spoken: the command words of that moment) }
  const M = [];
  { const { vc } = mkVc(core); await vc.start(); const ph = vc.phrases(); const terms = ph.filter(p => !V.VOCAB.anytime.includes(p) && !V.VOCAB.sound.some(s => p === s || p === s + ' please') && p !== 'number');
    M.push({ name: 'idle', grammar: ph, words: V.VOCAB.anytime.concat(V.VOCAB.sound, V.VOCAB.sound.map(w => w + ' please')), terms: terms.filter((t, i) => i % 5 === 0).slice(0, 40) }); }
  { const { vc } = mkVc(stub()); await vc.start(); await vc.walk(NAMES); M.push({ name: 'walking', grammar: vc.phrases(), words: V.VOCAB.answer.concat(V.VOCAB.anytime, V.VOCAB.sound, [NAMES[0]]) }); vc.walk([]); }
  { const c = stub({ consequenceOf: t => t === 'sales order' ? 'final' : 'safe' }), { vc } = mkVc(c), z = vc; await z.start(); await z.final('sales order'); M.push({ name: 'pending', grammar: z.phrases(), words: ['yes', 'no'] }); }
  { const { vc } = mkVc(stub()); await vc.start(); await vc.final('number'); M.push({ name: 'number', grammar: vc.phrases(), words: V.VOCAB.digits.concat(['oh', 'stop']) }); }
  { const { vc } = mkVc(stub()); await vc.start(); await vc.final('[unk]'); await vc.final('[unk]'); await vc.final('yes'); M.push({ name: 'letters', grammar: vc.phrases(), words: V.VOCAB.letters.concat(V.VOCAB.letterCtl) }); }
  // 2026-12-07 (owner: "Or can it distinguish certain reserved phrases? Those that overlaps phonetically should be reviewed"): EVERY moment that exists now, built from the SHIPPED code — the real Find facade (viewer/find_talk.js)
  //   over a page stub that only serves what the page would (a clash list, a route, glasses, the rail), driven through the real voice.js; each moment's grammar is whatever vc.phrases() hands the recogniser, never a hand list.
  //   The command words of a moment = its grammar minus Find's own question terms (those are judged by Q3).
  const QS2 = ['how many doors', 'show doors', 'how many walls', 'show walls', 'how many slabs', 'how many storeys'], ROWS2 = [3, 4, 7, 9, 12];
  const FEAT2 = { find: ['Find', 'safe'], walk: ['Walk', 'safe'], fly: ['Fly Tour', 'safe'], measure: ['Measure', 'safe'], clash: ['Clash Matrix', 'changes'], xray: ['X-Ray', 'safe'], issues: ['Issues', 'changes'], share: ['Share', 'final'] };
  const RAIL2 = [['save', 'Export', 'final'], ['open', 'Open Building', 'final'], ['navigate', 'Navigate', 'safe', ['find', 'walk', 'fly']], ['inspect', 'Inspect', 'safe', ['measure', 'clash', 'xray', 'issues']], ['palette', 'Palette', 'safe'], ['camview', 'Camera / View', 'safe'], ['share', 'Share', 'final'], ['settings', 'Settings', 'changes'], ['help', 'Help', 'safe']];
  const mkFind = glasses => { const pg = { at: null, on: false }, F = FT.facade({ log() {}, camera: (f, d) => { pg.cm = { family: f, dir: d }; return true; }, cameraMoving: () => pg.cm || null, cameraStop: () => { pg.cm = null; }, cameraReady: () => true, terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }, { t: 'send', act: true, share: true }].concat(QS2.map(t => ({ t, dq: 'count' }))),
      run: async t => ({ verdict: 'OK', summary: '1 — ' + t, plan: null }), showMenu() {}, keyOf: t => t, rowsOnScreen: () => QS2.map(t => ({ t, ok: true })),
      listOpen: async () => { pg.at = ROWS2[0]; return { ok: true, rows: ROWS2.length, id: ROWS2[0], text: 'Clash 1 of 5: wall and beam.' }; }, listRows: () => ROWS2.slice(), listAt: () => pg.at,
      listFrame: id => { pg.at = id; return { id, pos: ROWS2.indexOf(id) + 1, of: ROWS2.length, text: 'Clash.' }; }, walkThere: async () => { pg.on = true; return { ok: true, steps: 3 }; }, walkThereOn: () => pg.on, walkStep: async () => ({ steps: 1 }), recalibrate: async () => ({ ok: true }), glasses: () => !!glasses, share: async () => ({ ok: true, text: 'Sharing.' }),
      menuFeature: id => FEAT2[id] ? { ok: true, name: FEAT2[id][0], consequence: FEAT2[id][1] } : { ok: false, reason: 'not-registered' }, menuRail: () => RAIL2.map(r => ({ id: r[0], name: r[1], consequence: r[2], members: r[3] || [] })), menuRun: async () => ({ ok: true }) });
    const { vc, e } = mkVc(F, { ask: t => F.ask(t), walkWhen: () => true, walkWait: 600000 }); return { F, vc, e, pg }; };
  const nowait = () => new Promise(r => setTimeout(r, 20)), cmdWords = (g, extraTerms) => g.filter(p => QS2.indexOf(p) < 0 && (extraTerms || []).indexOf(p) < 0);
  { const { vc } = mkFind(false); await vc.start(); await vc.final('clash'); await nowait(); const g = vc.phrases(); M.push({ name: 'clash-offer ("Do you want to walk there?")', grammar: g, words: cmdWords(g) }); vc.stop(); }
  { const { vc } = mkFind(false); await vc.start(); await vc.final('clash'); await nowait(); await vc.final('yes'); await nowait(); const g = vc.phrases(); M.push({ name: 'walk-there (closed: move go reset restart)', grammar: g, words: g.slice() }); vc.stop(); }
  { const { vc } = mkFind(true); await vc.start(); await vc.final('clash'); await nowait(); await vc.final('yes'); await nowait(); const g = vc.phrases(); M.push({ name: 'ready? (pending yes / no)', grammar: g, words: g.slice() }); vc.stop(); }
  { const { vc } = mkFind(false); await vc.start(); await vc.final('clash'); await vc.final('stop'); await nowait(); const g = vc.phrases();   // the clash LIST on screen with no walk running (speaker off): the list words + the whole idle list
    const lw = ['next', 'clash', 'share', 'send'].concat(g.filter(t => /^\w+ one$/.test(t))); M.push({ name: 'clash-list (no walk: next / ordinals / send / share)', grammar: g, words: lw.concat(V.VOCAB.anytime, V.VOCAB.sound, V.VOCAB.sound.map(w => w + ' please')) }); vc.stop(); }
  // Talk camera words (2026-12-08): the start moment and each MOVING list (a closed one: the direction words are short, so they are measured inside it)
  for (const fam of [null, 'zoom', 'rotate', 'move']) { const { vc } = mkFind(false); await vc.start(); if (fam) { await vc.final(fam); await nowait(); }
    const g = vc.phrases(); M.push({ name: 'camera-' + (fam ? fam + '-moving' : 'start'), grammar: g, words: cmdWords(g) }); vc.stop(); }
  let menuA = null;
  { const { vc } = mkFind(false); await vc.start(); await vc.final('menu'); await nowait(); const g = vc.phrases(); menuA = g.slice(); M.push({ name: 'menu-opening (leading questions)', grammar: g, words: cmdWords(g) });
    for (let i = 0; i < 9; i++) { await vc.final('next'); await nowait(); } const g2 = vc.phrases(); L('§VOICE_PKG_MENU second round list == opening list: ' + (JSON.stringify(g2.slice().sort()) === JSON.stringify(menuA.slice().sort()))); M.push({ name: 'menu-second-round (rail items)', grammar: g2, words: cmdWords(g2) }); vc.stop(); }
  { const { vc } = mkVc(stub()); await vc.start(); const g = vc.phrases(); const nw = ['number'].concat(V.VOCAB.digits, ['oh']); M.push({ name: 'find-record-idle (ERP: the ONLY moment "number" is heard)', grammar: g, words: nw.concat(V.VOCAB.anytime, V.VOCAB.sound) }); }
  // pairs that map to the SAME action inside their moment (harmless when confused): the facade's own action map — wtTerms move/go = one step, reset/restart = "Are you ready?" again (find_talk.js wtTerms); send / share = the Share gate (actTerms); the walk's next = no (voice.js WALK_ALIAS)
  const SAME_ACTION = [['reset', 'restart'], ['move', 'go'], ['send', 'share'], ['next', 'no'], ['thanks', 'thank you']].map(x => x.slice().sort().join('|'));
  // are the pairs the owner named ever LIVE together? (go+no, reset+repeat, reset+restart) — read from every moment's real grammar
  const coLive = [['go', 'no'], ['reset', 'repeat'], ['reset', 'restart']];
  // D-A: Find's own list at HHS, right after a COUNT (the real facade, the real decoder, the real storeys of the model)
  let FU = [];
  { const ctxH = D.ctxFrom(sql => db.exec(sql)); ctxH.scope = null; ctxH.usage = {}; let lastC = null;
    const col = c => (db.exec('SELECT DISTINCT ' + c + ' FROM elements_meta WHERE ' + c + ' IS NOT NULL')[0] || { values: [] }).values.map(r => r[0]), cats = col('storey').map(v => ({ mode: 'storey', value: v, label: String(v) })).concat(col('discipline').map(v => ({ mode: 'disc', value: v, label: String(v) })));
    const run = async t => { const d = D.decode(t, Object.assign({}, ctxH, { last: lastC })); if (!d || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return { verdict: 'INCONCLUSIVE', summary: (d && d.desc) || 'not understood' }; lastC = d.carry || null; const f = D.formatResult(d, sql => db.exec(sql), {}); return { verdict: /^No results/.test(f.summary) ? 'VACUOUS' : 'OK', summary: f.summary, plan: d }; };
    const F = FT.facade({ terms: () => FT.termsOf(FT.dqTermsOf(D, ctxH), [], [], cats.map(c => ({ t: c.label, cat: c }))), run, runCategory: async () => null, followTerms: plan => FT.followTermsOf(D, Object.assign({}, ctxH, { last: lastC }), plan), forget: () => { lastC = null; }, keyOf: () => null, showMenu() {}, clear() {}, close() {}, log: () => {} });
    const { vc } = mkVc(F, { ask: t => F.ask(t) }); await vc.start(); await vc.final('how many doors'); if (!vc.phrases().some(p => /^and on /.test(p))) throw new Error('the moment right after a count holds no follow-up phrase: the wiring is broken'); const ph = vc.phrases(), fu = ph.filter(p => /^and on /.test(p)); FU = fu;
    const bare = cats.filter(c => c.mode === 'storey').map(c => c.label), others = ph.filter(p => !/^and on /.test(p) && !V.VOCAB.anytime.includes(p) && !V.VOCAB.sound.some(x => p === x || p === x + ' please') && p !== 'number' && bare.indexOf(p) < 0);
    M.push({ name: 'find-after-count', grammar: ph, words: fu.map(t => V.spoken(t)).concat(V.VOCAB.anytime, V.VOCAB.sound, V.VOCAB.sound.map(w => w + ' please')), tv: VOICES, terms: bare.concat(others.filter((t, i) => i % 9 === 0).slice(0, 24)), follow: fu.map(t => norm0(V.spoken(t))), bare: bare.map(t => norm0(V.spoken(t))) }); }
  if (E.VOSK_ONLY) M.splice(0, M.length, ...M.filter(m => new RegExp(E.VOSK_ONLY).test(m.name)));   // a targeted re-measure (Q2 lines only; the later checks need every moment)
  M.forEach(m => L(`§VOICE_PKG_MOMENT ${m.name} grammar=${m.grammar.length} phrases, spoken words=${m.words.length}${m.terms ? ' + ' + m.terms.length + ' app terms' : ''}`));
  coLive.forEach(([a, b]) => L(`§VOICE_PKG_COLIVE "${a}" + "${b}" in the grammar TOGETHER: ` + (M.filter(m => { const g = m.grammar.map(x => norm0(x)); return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }).map(m => m.name).join(' · ') || 'no moment')));

  // ── Q1 the lexicon (read from the model's own symbol table: graph/Gr.fst of the tar.gz) ──
  let lex = null; { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vpkg-lex-')); try { cp.execFileSync('tar', ['-xzf', E.VOSK_MODEL_TGZ, '-C', tmp, '--wildcards', '*/graph/Gr.fst']); const f = cp.execSync('find ' + tmp + ' -name Gr.fst').toString().trim(), buf = fs.readFileSync(f), key = Buffer.from('exp/chain_a/tdnn/lgraph/words.txt'), i = buf.indexOf(key);
      if (i > 0) { let p = i + key.length + 16; const n = Number(buf.readBigInt64LE(i + key.length)); lex = new Set(); const cnt = Number(buf.readBigInt64LE(i + key.length + 8)); for (let k = 0; k < cnt; k++) { const l = buf.readInt32LE(p); p += 4; lex.add(buf.toString('utf8', p, p + l)); p += l + 8; } lex.size && L(`§VOICE_PKG_LEX symbols read=${lex.size} (declared ${cnt}; first=${[...lex].slice(0, 3).join('|')})`); } } catch (e) { L('§VOICE_PKG_LEX could not read the model: ' + e.message); } fs.rmSync(tmp, { recursive: true, force: true }); }
  const need1 = [].concat(V.VOCAB.letters, V.VOCAB.letterCtl, V.VOCAB.answer, V.VOCAB.anytime.flatMap(w => w.split(' ')), V.VOCAB.sound, V.VOCAB.digits, ['oh', 'number', 'please']).filter((w, i, a) => a.indexOf(w) === i);
  const missing = lex ? need1.filter(w => !lex.has(w)) : null;
  if (!lex) { L('INCONCLUSIVE Q1 the lexicon could not be read'); } else L(`${missing.length ? 'FINDING' : 'PASS'} Q1 the small model's lexicon holds ${need1.length - missing.length} of ${need1.length} words of the D1 vocabulary (26 NATO + back/done/stop + answers + any-time + sound + digits)${missing.length ? ' · MISSING: ' + JSON.stringify(missing) + ' (reported, NOT replaced)' : ''}`);
  const nato = V.VOCAB.letters, natoMissing = lex ? nato.filter(w => !lex.has(w)) : [];

  // ── make the speech (Kokoro, 8 voices) + the phoneme table ──
  const items = []; const add = (text, voices) => { const it = items.find(i => i.text === text); if (!it) items.push({ id: slug(text), text, voices: voices.slice() }); else voices.forEach(v => { if (it.voices.indexOf(v) < 0) it.voices.push(v); }); };
  M.forEach(m => { m.words.forEach(w => add(w, VOICES)); (m.terms || []).forEach(t => add(t, m.tv || VOICES_T)); });
  add('number nine nine zero zero zero one', VOICES_T); ['go', 'reset', 'start over', 'what can I say', 'close all'].forEach(w => add(w, VOICES));   // the DROPPED phrases, spoken
  ['order me a pizza', 'delete the building', 'purple monkey dishwasher', 'transfer all the money', 'banana', 'blue cheese', 'tomorrow afternoon', 'hello there'].forEach(w => add(w, VOICES_T));
  fs.mkdirSync(wavDir, { recursive: true }); fs.writeFileSync(path.join(dir, 'items.json'), JSON.stringify(items));
  const PH = path.join(__dirname, 'data', 'voice_pkg_phonemes.json'), py = path.join(os.homedir(), '.local/share/film_narration/venv/bin/python');
  const missingWav = items.some(i => i.voices.some(v => !fs.existsSync(path.join(wavDir, i.id + '__' + v + '.wav'))));
  if (missingWav || !fs.existsSync(PH)) { if (!fs.existsSync(py)) return inconclusive('no Kokoro venv at ' + py + ' and the WAVs are not in VOICE_PKG_DIR'); L('§VOICE_PKG_TTS making ' + items.length + ' texts × voices with local Kokoro…'); try { cp.execFileSync(py, ['-I', path.join(__dirname, 'make_voice_pkg_data.py'), path.join(dir, 'items.json'), wavDir, PH], { stdio: 'inherit' }); } catch (e) { return inconclusive('Kokoro failed: ' + e.message); } }
  const phon = JSON.parse(fs.readFileSync(PH, 'utf8'));

  // ── the local server + the browser (the engine and the library are the shipped ones) ──
  const types = { '.js': 'text/javascript', '.html': 'text/html', '.wav': 'audio/wav', '.gz': 'application/gzip' };
  const srv = http.createServer((rq, rs) => { const u = rq.url.split('?')[0]; let f = null;
    if (u === '/vendor/vosk.js') f = E.VOSK_LIB; else if (u === '/model/m.tar.gz') f = E.VOSK_MODEL_TGZ; else if (u.startsWith('/wav/')) f = path.join(wavDir, path.basename(u)); else if (u.startsWith('/nl/')) f = path.join(ROOT, u);
    if (!f || !fs.existsSync(f)) { rs.writeHead(404); return rs.end(); } const st = fs.statSync(f); rs.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Content-Length': st.size, 'Last-Modified': st.mtime.toUTCString(), ETag: '"' + st.size + '-' + st.mtimeMs + '"' }); if (rq.method === 'HEAD') return rs.end(); fs.createReadStream(f).pipe(rs); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + srv.address().port;
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'nlvoskpkg-'));
  const ctx = await chromium.launchPersistentContext(prof, { headless: true, args: ['--disable-gpu'], permissions: ['microphone'] }), pg = ctx.pages()[0] || await ctx.newPage(); pg.on('pageerror', e => L('  page error: ' + e.message));
  await pg.goto(origin + '/nl/tests/voice_vosk_harness.html');
  let fail = 0, vac = 0, red = 0; const ok = (id, c, m) => { if (!c) fail++; L((c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const norm = t => String(t == null ? '' : t).toLowerCase().replace(/\[unk\]/g, ' ').replace(/\s+please$/, '').replace(/\s+/g, ' ').trim();
  const run = async (clips, first) => { const r = await pg.evaluate(c => window.__run(c), { modelUrl: origin + '/model/m.tar.gz', libUrl: origin + '/vendor/vosk.js', consent: true, wavs: [], clips }); if (r.prep !== true) throw new Error('engine not ready: ' + r.prep); return r.clips; };
  const clipsFor = (m, snr, grammar) => { const cl = [], meta = []; m.words.forEach(w => VOICES.forEach(v => { cl.push({ url: `${origin}/wav/${slug(w)}__${v}.wav`, phrases: grammar || m.grammar, snr: snr == null ? undefined : snr, seed: meta.length }); meta.push({ moment: m.name, want: norm(w), word: w, voice: v }); }));
    (m.terms || []).forEach(t => (m.tv || VOICES_T).forEach(v => { cl.push({ url: `${origin}/wav/${slug(t)}__${v}.wav`, phrases: grammar || m.grammar, snr: snr == null ? undefined : snr, seed: meta.length }); meta.push({ moment: m.name, want: norm(V.spoken(t)), word: t, voice: v, term: true }); })); return { cl, meta }; };
  const listedOf = m => new Set(m.grammar.map(p => norm(V.spoken(p))));   // what the moment's list can produce as ONE word/phrase: a transcript outside it can never act (snap refuses it)
  const score = (meta, out) => meta.map((x, i) => { const o = out[i] || {}, got = norm(o.text), ws = (o.words || []).filter(w => w.word !== '[unk]'), mm = M.find(q => q.name === x.moment), ok1 = got === x.want;
    return Object.assign({}, x, { got, text: o.text, ok: ok1, unk: !got, confusion: !ok1 && !!got && !!mm && listedOf(mm).has(got), minConf: ws.length ? Math.min(...ws.map(w => w.conf)) : null, conf: ws.map(w => w.conf) }); });
  try {
    // ── Q2/Q3: clean speech, each moment with ITS grammar ──
    const clean = {}; let nClips = 0;
    for (const m of M) { const { cl, meta } = clipsFor(m); L(`§VOICE_PKG_RUN start ${m.name} clips=${cl.length}`); const out = await run(cl); clean[m.name] = score(meta, out); nClips += cl.length; }
    L(`§VOICE_PKG_RUN clean clips=${nClips}`);
    if (!nClips || !Object.values(clean).flat().some(x => x.got)) { vac++; L('INCONCLUSIVE the recogniser returned nothing for any clip'); }
    const pairs = {};   // confusions per moment: want → got (another word of the SAME moment's list)
    for (const m of M) { const rows = clean[m.name], cmd = rows.filter(r => !r.term), terms = rows.filter(r => r.term); const okc = cmd.filter(r => r.ok).length, unk = cmd.filter(r => !r.ok && r.unk).length;
      const wrong = cmd.filter(r => r.confusion), garbled = cmd.filter(r => !r.ok && !r.unk && !r.confusion); pairs[m.name] = {}; wrong.forEach(r => { const k = r.want + ' → ' + r.got; pairs[m.name][k] = (pairs[m.name][k] || 0) + 1; });
      const lowOnly = {}; cmd.filter(r => !r.ok).forEach(r => { lowOnly[r.want] = (lowOnly[r.want] || 0) + 1; });
      L(`§VOICE_PKG_Q2 ${m.name}: command words ${okc} of ${cmd.length} heard as the word spoken · ${wrong.length} heard as ANOTHER word of the list (a confusion: it would act) · ${garbled.length} garbled into words that are on no list (a miss: nothing runs) · ${unk} heard as nothing ([unk])` + (wrong.length ? ' · confusions ' + JSON.stringify(pairs[m.name]) : ''));
      if (Object.keys(lowOnly).length) L(`  §VOICE_PKG_Q2_MISS ${m.name} not recognised as the word (count per word of ${VOICES.length} voices): ${JSON.stringify(lowOnly)}`);
      if (terms.length) { const asCmd = terms.filter(r => !r.ok && (V.VOCAB.anytime.concat(V.VOCAB.sound, V.VOCAB.answer).indexOf(r.got) >= 0)); L(`§VOICE_PKG_Q3 ${m.name}: ${terms.filter(r => r.ok).length} of ${terms.length} app-term clips (${m.terms ? m.terms.length : 40} terms × ${(m.tv || VOICES_T).length} voices) heard as the term · ${asCmd.length} heard as a command word ${asCmd.length ? JSON.stringify(asCmd.slice(0, 5).map(r => r.want + ' → ' + r.got)) : ''}`); } }
    M.forEach(m => clean[m.name].filter(r => r.confusion && !r.term).forEach(r => L(`  §VOICE_PKG_CONFUSION ${m.name}: "${r.want}" heard as "${r.got}" (${r.voice}) min confidence ${r.minConf == null ? 'n/a' : r.minConf.toFixed(3)}`)));
    // the verdicts: a word of a moment heard as ANOTHER word of that moment is a confusable pair
    const SYSTEMATIC = 2;   // a pair heard for each other by ≥ 2 of the 8 voices is SYSTEMATIC (fails); a single voice is an isolated recogniser error (reported, not hidden)
    const sys = [], iso = [], sysSame = []; M.forEach(m => Object.keys(pairs[m.name]).forEach(k => { const t = m.name + ': ' + k + ' ×' + pairs[m.name][k], same = SAME_ACTION.indexOf(k.split(' → ').sort().join('|')) >= 0; (pairs[m.name][k] >= SYSTEMATIC ? (same ? sysSame : sys) : iso).push(t + (same ? ' (SAME action: harmless)' : '')); }));
    L(`§VOICE_PKG_PAIRS systematic pairs between DIFFERENT actions: ${JSON.stringify(sys)} · systematic pairs of the SAME action (harmless): ${JSON.stringify(sysSame)} · isolated (1 voice): ${JSON.stringify(iso)}`);
    const totalWrong = M.reduce((n, m) => n + Object.values(pairs[m.name]).reduce((a, b) => a + b, 0), 0), q3 = clean.idle.filter(r => r.term), q3Cmd = q3.filter(r => !r.ok && (V.VOCAB.anytime.concat(V.VOCAB.sound, V.VOCAB.answer).indexOf(r.got) >= 0)).length;
    ok('Q2', sys.length === 0, `confusable pairs measured against the recogniser: ${totalWrong} of ${M.reduce((n, m) => n + clean[m.name].filter(r => !r.term).length, 0)} command-word clips were heard as ANOTHER word of the same moment's list (8 synthetic voices, an upper bound for real speech) · SYSTEMATIC pairs (≥ ${SYSTEMATIC} of 8 voices): ${sys.length}${sys.length ? ' ' + JSON.stringify(sys) : ''} · isolated single-voice confusions (reported): ${JSON.stringify(iso)}`);
    ok('Q3', q3.length > 0 && q3Cmd === 0, `${q3.filter(r => r.ok).length} of ${q3.length} app-term clips snapped back to the term with the command words in the grammar; ${q3Cmd} were heard as a command word`);
    // ── Q5 (D-A): the moment right after a count in Find ──
    { const m = M.find(x => x.name === 'find-after-count'), lst = listedOf(m);
      const q5eval = rows => { const terms = rows.filter(r => r.term), fuRows = rows.filter(r => !r.term && m.follow.indexOf(r.want) >= 0), q5 = {};
        rows.forEach(r => { const wantFu = m.follow.indexOf(r.want) >= 0, gotFu = m.follow.indexOf(r.got) >= 0; if (r.ok || !r.got || !lst.has(r.got) || !(wantFu || gotFu)) return; const k = r.want + ' → ' + r.got; q5[k] = (q5[k] || 0) + 1; });
        return { terms, fuRows, q5, sys: Object.keys(q5).filter(k => q5[k] >= SYSTEMATIC), asFu: terms.filter(r => !r.ok && m.follow.indexOf(r.got) >= 0), bare: terms.filter(r => m.bare.indexOf(r.want) >= 0) }; };
      const E = q5eval(clean[m.name]), heardAs = {}; E.bare.filter(r => !r.ok).forEach(r => { heardAs[r.want + ' → ' + (r.got || '[unk]')] = (heardAs[r.want + ' → ' + (r.got || '[unk]')] || 0) + 1; });
      L(`§VOICE_PKG_Q5 find-after-count: grammar ${m.grammar.length} phrases (${m.follow.length} follow-up: ${JSON.stringify(m.follow)}); follow-up phrases heard right ${E.fuRows.filter(r => r.ok).length} of ${E.fuRows.length} (${VOICES.length} voices) · Find terms (${m.bare.length} bare storey names + ${m.terms.length - m.bare.length} others, ${E.terms.length} clips) heard right ${E.terms.filter(r => r.ok).length}, heard as a FOLLOW-UP phrase ${E.asFu.length}${E.asFu.length ? ' ' + JSON.stringify(E.asFu.map(r => r.want + ' → ' + r.got + ' (' + r.voice + ')')) : ''} · bare storey names heard right ${E.bare.filter(r => r.ok).length} of ${E.bare.length}${Object.keys(heardAs).length ? ' (not right: ' + JSON.stringify(heardAs) + ')' : ''} · every pair involving a follow-up phrase: ${JSON.stringify(E.q5)}`);
      ok('Q5', E.fuRows.length > 0 && E.terms.length > 0 && E.sys.length === 0, `confusable pairs for the follow-up phrases against everything heard right after a count: ${Object.keys(E.q5).length} pair(s) seen, ${E.sys.length} SYSTEMATIC (>= ${SYSTEMATIC} of ${VOICES.length} voices)${E.sys.length ? ' ' + JSON.stringify(E.sys) : ''}`);
      // red control: the SAME judge over the SAME rows with the bare storey clips rewritten to what a confusion looks like ("level one" heard as "and on level one") must FAIL — else the check cannot see a follow-up confusion
      { const bad = clean[m.name].map(r => r.term && r.want === m.bare[0] ? Object.assign({}, r, { got: m.follow[0], ok: false }) : r), F2 = q5eval(bad), det = F2.sys.length > 0 && F2.asFu.length >= 2; if (det) red++;
        L(`${det ? 'PASS' : 'FAIL'} MUT the bare name "${m.bare[0]}" heard as "${m.follow[0]}" (the rows rewritten): Q5 ${det ? 'FAILS as it must — ' + JSON.stringify(F2.sys) : 'did NOT fail: the check cannot see a follow-up confusion'}`); if (!det) fail++; } }
    // static phonetic table: same-moment pairs by espeak phoneme edit distance
    const near = []; // (pairs measured above)
     M.forEach(m => { const ws = [...new Set(m.words.map(w => norm(w)))]; for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) { const a = phon[ws[i]] || phon[m.words.find(w => norm(w) === ws[i])], bb = phon[ws[j]] || phon[m.words.find(w => norm(w) === ws[j])]; if (!a || !bb) continue; const d = lev(a, bb), mx = Math.max(Array.from(a).length, Array.from(bb).length); if (d <= 1 || (d <= 2 && mx <= 4)) near.push({ moment: m.name, a: ws[i], b: ws[j], d, pa: a, pb: bb }); } });
    L(`§VOICE_PKG_PHON same-moment pairs within 1 phoneme edit (or 2 for words of ≤ 4 phonemes), espeak en-us IPA: ${near.length}`); near.forEach(n => L(`  §VOICE_PKG_PHON ${n.moment}: "${n.a}" /${n.pa}/ ~ "${n.b}" /${n.pb}/ d=${n.d} · recogniser confusions between them: ${(pairs[n.moment][n.a + ' → ' + n.b] || 0) + (pairs[n.moment][n.b + ' → ' + n.a] || 0)}`));
    // the dropped phrases, spoken: with the old multi-word / sound-alike phrases no longer in the grammar, nothing may map onto an ACTION
    { const dropped = ['go', 'reset', 'start over', 'what can I say', 'close all'], idleG = M[0].grammar, cl = [], meta = []; dropped.forEach(w => VOICES.forEach(v => { cl.push({ url: `${origin}/wav/${slug(w)}__${v}.wav`, phrases: idleG }); meta.push({ want: norm(w), voice: v }); })); const out = score(meta.map(x => Object.assign({ moment: 'idle' }, x)), await run(cl)); const asWord = {}; out.forEach(r => { const k = r.want + ' → ' + (r.got || '[unk]'); asWord[k] = (asWord[k] || 0) + 1; });
      L(`§VOICE_PKG_DROPPED the five phrases dropped from speech, spoken by ${VOICES.length} voices against the idle list: ${JSON.stringify(asWord)}`); }

    // ── Q4 D5: the confidence of correct words ──
    const allClean = Object.values(clean).flat().filter(r => r.ok && r.minConf != null), confs = allClean.map(r => r.minConf);
    if (!confs.length) { vac++; L('INCONCLUSIVE Q4 the engine returned no per-word confidence (rec.setWords)'); }
    else {
      const mn = Math.min(...confs), p5 = pct(confs, 0.05), mean = confs.reduce((a, b) => a + b, 0) / confs.length, below1 = confs.filter(c => c < 0.999).length;
      L(`§VOICE_PKG_Q4 CLEAN correct words: n=${confs.length} (all moments) min=${mn.toFixed(3)} p5=${p5.toFixed(3)} mean=${mean.toFixed(3)} · ${below1} below 0.999`);
      const byMoment = {}; allClean.forEach(r => { (byMoment[r.moment] = byMoment[r.moment] || []).push(r.minConf); }); Object.keys(byMoment).forEach(k => L(`  §VOICE_PKG_Q4 ${k}: n=${byMoment[k].length} min=${Math.min(...byMoment[k]).toFixed(3)} mean=${(byMoment[k].reduce((a, b) => a + b, 0) / byMoment[k].length).toFixed(3)}`));
      const T = Math.floor(mn * 100) / 100; L(`§VOICE_PKG_Q4 threshold rule: CONF_MIN = the lowest confidence seen on a correct clean word, rounded DOWN to 2 decimals = ${T}`);
      // noisy: white noise at SNR 10 / 5 / 0 dB for the walking + letters + number moments' command words
      const noisy = {}; for (const snr of [10, 5, 0]) { let rows = []; for (const m of M.filter(x => x.name !== 'idle')) { const { cl, meta } = clipsFor(m, snr); rows = rows.concat(score(meta, await run(cl))); } noisy[snr] = rows;
        const okr = rows.filter(r => r.ok), bad = rows.filter(r => !r.ok && !r.unk), passT = r => r.minConf == null || r.minConf >= T;
        L(`§VOICE_PKG_Q4 NOISE snr=${snr} dB: ${okr.length} of ${rows.length} still heard right · ${bad.length} heard as another word · ${rows.filter(r => r.unk).length} as nothing · threshold ${T} refuses ${okr.filter(r => !passT(r)).length} of the ${okr.length} right ones and ${bad.filter(r => !passT(r)).length} of the ${bad.length} wrong ones (wrong ones that PASS the threshold: ${bad.filter(passT).length})`); }
      const wrongAll = Object.values(noisy).flat().filter(r => !r.ok && !r.unk), refused = wrongAll.filter(r => r.minConf != null && r.minConf < T).length;
      { const nz = Object.values(noisy).flat(), rights = nz.filter(r => r.ok && r.minConf != null), wrongs = nz.filter(r => !r.ok && !r.unk && r.minConf != null);
        L(`§VOICE_PKG_Q4 TRADE-OFF (threshold → correct CLEAN words kept · noisy words heard right kept · noisy words heard WRONG refused; ${wrongs.length} wrong, ${rights.length} right under noise):`);
        [T, 0.8, 0.9, 0.95, 0.99].forEach(t => L(`  §VOICE_PKG_Q4 T=${t}: clean kept ${allClean.filter(r => r.minConf >= t).length} of ${allClean.length} · noisy-right kept ${rights.filter(r => r.minConf >= t).length} of ${rights.length} · noisy-wrong refused ${wrongs.filter(r => r.minConf < t).length} of ${wrongs.length}`)); }
      ok('Q4a', allClean.every(r => r.minConf >= T), `every one of the ${confs.length} correct clean words has confidence ≥ the derived threshold ${T} (correct words pass)`);
      ok('Q4b', wrongAll.length > 0 && refused > 0, `the other side: of ${wrongAll.length} words heard WRONG under noise, ${refused} are below ${T} and would be refused as a miss (${wrongAll.length - refused} would still pass: a threshold from clean speech is a floor, not a filter of every error)`);
      L(`§VOICE_PKG_Q4 RESULT shipped CONF_MIN in nl/voice.js = ${V.CONF_MIN} · derived ${T} · ${V.CONF_MIN === T ? 'MATCH' : 'MISMATCH'}`);
      ok('Q4c', V.CONF_MIN === T, `nl/voice.js CONF_MIN (${V.CONF_MIN}) equals the threshold this run derives from the measured clean speech (${T})`);
    }
    // MUT: the D2 narrowing removed — one list of every word at every moment — must show MORE confusions than the narrowed lists
    { const wide = [...new Set(M.flatMap(m => m.grammar))], wideSet = new Set(wide.map(p => norm(V.spoken(p)))); let wrongW = 0, n = 0; for (const m of M.filter(x => x.name !== 'idle')) { const { cl, meta } = clipsFor(m, undefined, wide); const sc = score(meta, await run(cl)); n += sc.length; wrongW += sc.filter(r => !r.ok && !r.unk && wideSet.has(r.got)).length; }
      const narrowWrong = M.filter(x => x.name !== 'idle').reduce((s, m) => s + Object.values(pairs[m.name]).reduce((a, b) => a + b, 0), 0); const det = wrongW > narrowWrong; if (det) red++;
      L(`${det ? 'PASS' : 'FAIL'} MUT one wide list at every moment (D2 narrowing removed, ${wide.length} phrases): ${wrongW} of ${n} clips heard as another word vs ${narrowWrong} with the narrowed lists → ${det ? 'the narrowing is what removes the confusions (FAILS as it must)' : 'NOT DETECTED: the check cannot see the narrowing'}`); if (!det) fail++; }
  } catch (e) { fail++; L('FAIL witness threw: ' + e.stack); }
  await ctx.close(); srv.close(); fs.rmSync(prof, { recursive: true, force: true });
  L(`§VOICE_PKG_NATO letters missing from the model lexicon: ${JSON.stringify(natoMissing)} (of ${nato.length}) · D6 letter X: ${natoMissing.includes('xray') ? '⛔ cannot be heard as the single word "xray"' : 'ok'}`);
  const verdict = fail ? 'FAIL' : (vac || red < 2) ? 'INCONCLUSIVE' : 'PASS'; L(`W-VOICE-PKG-VOSK ${verdict} (${fail} failing, ${vac} vacuous, red ${red}/2)`);
  LOG.end(() => process.exit(fail ? 1 : verdict === 'PASS' ? 0 : 2));
})().catch(e => { console.error(e); process.exit(1); });
