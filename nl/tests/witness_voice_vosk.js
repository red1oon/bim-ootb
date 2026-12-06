// ⚠ DO NOT REMOVE — WITNESS W-VOICE-VOSK (2026-12-05, prompts/NL_VOICE.md "Part B"). READ nl/tests/witness_voice_vosk.log AFTER EVERY RUN.
// ISSUES THIS PROVES OR DISPROVES:
//   B1  Kokoro-SPOKEN list-2 phrases → the real vosk-browser + the real small English model with grammar = the whole current list 2 → the real adapter's snap → the INTENDED term   X of N
//   B2  the same audio with NO grammar (reported: what the per-turn list buys; asserted only that the grammar is not worse)
//   B3  spoken phrases that are NOT in list 2 never act (adapter ask count 0)                                                             X of N
//   B4  first use downloads (size stated before, progress events > 0, bytes counted == Content-Length); the second visit (same browser profile) makes ZERO model requests
//   B5  consent declined → off reason=download-declined and ZERO model bytes requested
//   MUT1 the adapter acting on an unsnapped transcript → B3 must FAIL     MUT2 grammar dropped (engine noGrammar) → reported next to B1 (must not be better than B1)
//   INCONCLUSIVE when an input is missing or nothing was recognised at all — never PASS.
// Inputs (all OUTSIDE the repo, never committed): VOICE_WAV_DIR (pNN.wav list-2 phrases, jNN.wav junk; made by nl/tests/make_voice_wavs.py), VOICE_PICKS (picks.json = [{term}] in pNN order),
//   VOSK_LIB (vosk-browser dist/vosk.js), VOSK_MODEL_TGZ (vosk-model-small-en-us-0.15 as .tar.gz). Node + headless Chromium (software rendering, no GPU).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const { chromium } = require(path.join(require('os').homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js')), PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
const loadSrc = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, structuredClone, URLSearchParams }); return m.exports; };
const CORE_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8'), VOICE_SRC = fs.readFileSync(path.join(ROOT, 'nl/voice.js'), 'utf8');
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_voice_vosk.log')); const L = s => { console.log(s); LOG.write(s + '\n'); };
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
function hub() { const eps = []; return { ep() { const e = { onmessage: null, postMessage(m) { const c = structuredClone(m); eps.forEach(o => { if (o !== e && o.onmessage) setImmediate(() => o.onmessage({ data: c })); }); }, close() {} }; eps.push(e); return e; } }; }
function fakeApp(ep, b) { ep.onmessage = e => { const m = e.data; if (m.type === 'hello') ep.postMessage({ type: 'hello-back', from: 'viewer', app: 'viewer', building: b.name, dbUrl: b.url, elements: b.N });
  if (m.type === 'query') { try { const r = b.db.exec(m.sql, m.params || []), x = r[0], rows = x ? x.values : []; ep.postMessage({ type: 'result', id: m.id, columns: x ? x.columns : [], rows, capped: false, total: rows.length }); } catch (err) { ep.postMessage({ type: 'result', id: m.id, error: err.message }); } } }; }
const inconclusive = why => { L('§VOICE_VOSK_VACUOUS ' + why); L('W-VOICE-VOSK INCONCLUSIVE'); LOG.end(() => process.exit(2)); };

(async () => {
  const E = process.env, need = ['VOICE_WAV_DIR', 'VOICE_PICKS', 'VOSK_LIB', 'VOSK_MODEL_TGZ'].filter(k => !E[k] || !fs.existsSync(E[k]));
  if (need.length) return inconclusive('missing input(s): ' + need.join(', '));
  const picks = JSON.parse(fs.readFileSync(E.VOICE_PICKS, 'utf8')), wavDir = E.VOICE_WAV_DIR;
  const nJunk = fs.readdirSync(wavDir).filter(f => /^j\d+\.wav$/.test(f)).length;
  // the real core on the real HHS DB → the real list 2 (the grammar) and the real snap
  const SQL = await initSqlJs(), rel = 'buildings/HHS_Office_Federated_extracted.db', db = new SQL.Database(fs.readFileSync(path.join(ROOT, rel)));
  const b = { db, name: 'HHS Office', url: '../' + rel, N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] };
  const Core = loadSrc(CORE_SRC), V = loadSrc(VOICE_SRC), h = hub(); fakeApp(h.ep(), b);
  const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: () => {} });
  if ((await core.start()) !== 'linked') return inconclusive('core did not link');
  await core.treeReady(); const L2 = core.flat();
  const notIn = picks.filter(p => L2.indexOf(p.term) < 0); if (notIn.length) return inconclusive(notIn.length + ' picked term(s) are not in the current list 2: ' + notIn.map(p => p.term).slice(0, 3).join(' | '));
  L(`§VOICE_VOSK_SETUP HHS list2=${L2.length} picks=${picks.length} junk=${nJunk} grammar-source=core.flat()`);

  // local server: the repo (harness + engine), the vosk bundle, the model (request-logged, ETag + Last-Modified like a static object store), the WAVs
  const modelStat = fs.statSync(E.VOSK_MODEL_TGZ), req = [];
  const types = { '.js': 'text/javascript', '.html': 'text/html', '.wav': 'audio/wav', '.gz': 'application/gzip' };
  const srv = http.createServer((rq, rs) => {
    const u = rq.url.split('?')[0]; let f = null;
    if (u === '/vendor/vosk.js') f = E.VOSK_LIB; else if (u === '/model/m.tar.gz') f = E.VOSK_MODEL_TGZ; else if (u.startsWith('/wav/')) f = path.join(wavDir, path.basename(u));
    else if (u.startsWith('/nl/')) f = path.join(ROOT, u); if (u.startsWith('/model/')) req.push(rq.method + (rq.headers.range ? ' range' : ''));
    if (!f || !fs.existsSync(f)) { rs.writeHead(404); return rs.end(); }
    const st = fs.statSync(f), hd = { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Content-Length': st.size, 'Last-Modified': st.mtime.toUTCString(), ETag: '"' + st.size + '-' + st.mtimeMs + '"' };
    rs.writeHead(200, hd); if (rq.method === 'HEAD') return rs.end(); fs.createReadStream(f).pipe(rs);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + srv.address().port;
  const wavs = (pre, n) => Array.from({ length: n }, (_, i) => `${origin}/wav/${pre}${String(i).padStart(2, '0')}.wav`);
  const base = { modelUrl: origin + '/model/m.tar.gz', libUrl: origin + '/vendor/vosk.js', phrases: L2 };
  const session = async (profile, cfg, launched) => {   // one browser session in a (persistent) profile
    const ctx = launched || await chromium.launchPersistentContext(profile, { headless: true, args: ['--disable-gpu'], permissions: ['microphone'] });
    const pg = ctx.pages()[0] || await ctx.newPage(); pg.on('pageerror', e => L('  page error: ' + e.message));
    await pg.goto(origin + '/nl/tests/voice_vosk_harness.html'); const r = await pg.evaluate(c => window.__run(c), cfg); await ctx.close(); return r;
  };
  let fail = 0, vac = 0; const ok = (id, c, m) => { if (!c) fail++; L((c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  // the adapter judges every transcript (same code the NL page runs): snap + ask; a counting ask stands in for the page
  const judge = async (VS, transcripts, intended) => {
    let hit = 0, acted = 0; const rows = [];
    for (let i = 0; i < transcripts.length; i++) { const asks = [], a = VS.create({ core, ask: async t => { asks.push(t); return {}; }, say: async () => {}, log: () => {}, onState: () => {} });
      await a.final(transcripts[i]); const want = intended ? intended[i] : null; if (asks.length) acted++; if (want && asks.length === 1 && asks[0] === want) hit++; rows.push({ heard: transcripts[i], asked: asks[0] || null, want }); }
    return { hit, acted, rows };
  };
  const prof = n => fs.mkdtempSync(path.join(require('os').tmpdir(), 'nlvosk-' + n + '-'));
  try {
    // B5 first (fresh profile): consent declined
    { req.length = 0; const r = await session(prof('b5'), Object.assign({}, base, { consent: false, wavs: [] }));
      const gets = req.filter(x => x.startsWith('GET')).length;
      ok('B5', r.prep === 'download-declined' && gets === 0 && r.consentAsked && r.consentAsked.bytes === modelStat.size, `declined → prep=${JSON.stringify(r.prep)} · size stated before asking = ${r.consentAsked && r.consentAsked.size} (${r.consentAsked && r.consentAsked.bytes} bytes, file ${modelStat.size}) · model GET requests ${gets} (HEAD only: ${req.join(',')})`); }
    // B4 + B1: a fresh profile downloads once and recognises with the grammar
    const P = prof('b4'); req.length = 0; const t0 = Date.now();
    const r1 = await session(P, Object.assign({}, base, { consent: true, wavs: wavs('p', picks.length) }));
    const gets1 = req.filter(x => x.startsWith('GET')).length;
    L(`§VOICE_VOSK_RUN1 prep=${JSON.stringify(r1.prep)} progress-events=${r1.nDownload || 0} last=${JSON.stringify(r1.lastDownload || null)} server-model-requests=${JSON.stringify(req)} grammar-phrases=${r1.grammarN} total=${((Date.now() - t0) / 1000).toFixed(1)}s`);
    (r1.logs || []).filter(x => /model_size|model ready|cached/.test(x)).forEach(x => L('  ' + x));
    if (r1.prep !== true) { ok('B4', false, 'the engine did not become ready: ' + r1.prep); throw new Error('engine not ready'); }
    ok('B4a', (r1.nDownload || 0) > 0 && r1.lastDownload && r1.lastDownload.done === modelStat.size && r1.lastDownload.total === modelStat.size && r1.consentAsked.bytes === modelStat.size,
      `first use: size stated (${r1.consentAsked.size}) before the download · ${r1.nDownload} progress events · bytes counted ${r1.lastDownload && r1.lastDownload.done} == Content-Length ${modelStat.size} · full GETs of the model seen by the server: ${gets1} (1 = our counted fetch only; 2 = the library fetched again)`);
    const gr = await judge(V, r1.transcripts, picks.map(p => p.term));
    gr.rows.forEach((x, i) => L(`  §VOICE_VOSK_B1 ${x.asked === x.want ? 'HIT ' : 'MISS'} want=${JSON.stringify(x.want)} heard=${JSON.stringify(x.heard)} → ${JSON.stringify(x.asked)}`));
    const heardAny = r1.transcripts.filter(t => t.trim()).length;
    if (!heardAny) { vac++; L('INCONCLUSIVE B1 the recogniser returned nothing for any clip'); } else ok('B1', gr.hit > 0 && gr.hit === picks.length, `${gr.hit} of ${picks.length} spoken list-2 phrases → Vosk (grammar = ${L2.length} list-2 terms) → snapped to the intended term · transcripts non-empty ${heardAny} of ${picks.length}`);
    // B4b: the same profile again: no model request at all, still recognises
    req.length = 0; const r2 = await session(P, Object.assign({}, base, { consent: true, wavs: wavs('p', 2) }));
    ok('B4b', r2.prep === true && req.length === 0 && !r2.consentAsked && (r2.logs || []).some(x => /model cached/.test(x)), `second visit, same profile → prep=${r2.prep} · model requests ${req.length} (${req.join(',') || 'none'}) · consent asked ${!!r2.consentAsked} · "§NL_VOICE model cached" logged ${(r2.logs || []).some(x => /model cached/.test(x))} · took ${(r2.ms / 1000).toFixed(1)}s`);
    // B3: junk never acts; B2: no grammar
    const rj = await session(prof('b3'), Object.assign({}, base, { consent: true, wavs: wavs('j', nJunk) }));
    const jg = await judge(V, rj.transcripts, null); jg.rows.forEach(x => L(`  §VOICE_VOSK_B3 heard=${JSON.stringify(x.heard)} → ${JSON.stringify(x.asked)}`));
    const mutSrc = VOICE_SRC.replace("if (t == null) return miss('not-a-choice', heard);", "if (t == null) t = heard;"); const VM = loadSrc(mutSrc);   // NL_VOICE Part D: the refusal is now miss() (spoken + shown); the mutant acts on the raw transcript instead
    const jm = await judge(VM, rj.transcripts, null);
    if (VOICE_SRC === mutSrc) { vac++; L('INCONCLUSIVE MUT1 pattern not found'); }
    if (!nJunk) { vac++; L('INCONCLUSIVE B3 no junk clips'); } else ok('B3', jg.acted === 0, `${nJunk - jg.acted} of ${nJunk} spoken out-of-list phrases refused (nothing acted; the grammar's [unk] absorbs them: ${rj.transcripts.filter(t => !t.trim()).length} empty transcripts)`);
    ok('MUT1', nJunk > 0 && jm.acted > 0, `adapter acting on an unsnapped transcript → B3 would see ${jm.acted} of ${nJunk} out-of-list phrases ACT (must be > 0, else B3 cannot fail)`);
    const rn = await session(prof('b2'), Object.assign({}, base, { consent: true, noGrammar: true, wavs: wavs('p', picks.length) }));
    const ng = await judge(V, rn.transcripts, picks.map(p => p.term));
    ng.rows.forEach(x => L(`  §VOICE_VOSK_B2 ${x.asked === x.want ? 'HIT ' : 'MISS'} want=${JSON.stringify(x.want)} heard=${JSON.stringify(x.heard)} → ${JSON.stringify(x.asked)}`));
    L(`§VOICE_VOSK_B2 no grammar: ${ng.hit} of ${picks.length} snapped to the intended term · with the per-turn grammar: ${gr.hit} of ${picks.length}`);
    ok('MUT2', gr.hit >= ng.hit, `grammar dropped → ${ng.hit} of ${picks.length}; with the grammar ${gr.hit} of ${picks.length} (the grammar must not be worse)`);
  } catch (e) { fail++; L('FAIL witness threw: ' + e.message); }
  srv.close();
  const verdict = fail ? 'FAIL' : vac ? 'INCONCLUSIVE' : 'PASS'; L(`W-VOICE-VOSK ${verdict} (${fail} failing, ${vac} vacuous)`);
  LOG.end(() => process.exit(fail ? 1 : vac ? 2 : 0));
})().catch(e => { console.error(e); process.exit(1); });
