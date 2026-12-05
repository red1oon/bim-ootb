// ⚠ DO NOT REMOVE — WITNESS W-NL-SAY (prompts/NL_VOICE.md Part C; prompts/NLP_GUIDED_CATEGORIES.md §G18 (2)). READ nl/tests/witness_nl_say.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: answers were telegraphic ("39 — count door level 2") and the tab spoke with the browser's DEFAULT voice (a network voice on desktop Chrome).
//   An answer must be said back as a sentence built from the decoded plan in the user's words ("There are 39 doors on Level 2."), every spoken line short and carrying no
//   number the turn does not show, the "Say …" lines naming only acceptable terms, and only an on-device voice ever speaking.
// RUN: node nl/tests/witness_nl_say.js   (node, the real nl_core.js over a simulated port on REAL sql.js DBs: HHS Office + Duplex, as W-ONE-TREE)
//   Y0 every count / list question of viewer/tests/data/nlp_probe_63.json that answers: the sentence's number == the summary's number, it names the decoded class
//      (plural unless 1) and every storey name the decoder resolved — so a misread storey shows in the sentence
//   Y2 "what can I say" → sayOf == "Say a or b …, or another one on the screen.": 1-3 named terms, each in list 2, the ending only when list 2 has more, <= 20 words, no derived count
//   Y3 every turn of the run (answers, refusals, info): sayOf has <= 20 words and every number in it occurs in the turn's own text / summary / alternatives
//   Y5 pickVoice([network en, local en]) = the local one; [network en] only → speakWith speaks nothing and logs "tts off reason=no-local-voice"
//   Y6 after an answer, core.choicesNow() holds no term with the answered question's words or element set (the film take heard the walk offer the question just asked)
//   MUT1 a sayOf that reads the whole list → the Y3 word judge must FAIL · MUT2 a speaker taking voices[0] → the Y5 judge must FAIL
// VERDICT: §W-NL-SAY checks=5 fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE   (INCONCLUSIVE: no answering question sampled, or a red control not detected)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js'));
const PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
const CORE_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8');
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const loadCore = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, structuredClone }); return m.exports; };
const quiet = () => {};
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
function hub() { const eps = []; return { ep() { const e = { onmessage: null, postMessage(m) { const c = structuredClone(m); eps.forEach(o => { if (o !== e && o.onmessage) setImmediate(() => o.onmessage({ data: c })); }); }, close() {} }; eps.push(e); return e; } }; }
function fakeApp(ep, b) {
  ep.onmessage = e => { const m = e.data;
    if (m.type === 'hello') ep.postMessage({ type: 'hello-back', from: 'viewer', app: 'viewer', building: b.name, dbUrl: b.url, elements: b.N });
    if (m.type === 'query') { if (!/^\s*select\b/i.test(m.sql)) return ep.postMessage({ type: 'result', id: m.id, error: 'SELECT only' });
      try { const r = b.db.exec(m.sql, m.params || []), x = r[0], rows = x ? x.values : []; ep.postMessage({ type: 'result', id: m.id, columns: x ? x.columns : [], rows, capped: false, total: rows.length }); }
      catch (err) { ep.postMessage({ type: 'result', id: m.id, error: err.message }); } } };
}
let ESC = new Set();   // the core's own escape list (Core.ESC) — set once the core is loaded; never a second hand-kept copy
async function linked(Core, b) {
  const h = hub(); fakeApp(h.ep(), b);
  const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet });
  const st = await core.start(); await core.treeReady(); return { core, st };
}
const LOGP = path.join(__dirname, 'witness_nl_say.log'), outL = []; const S = m => { outL.push(m); console.log(m); };
const V = require(path.join(ROOT, 'nl/voice.js'));
const nums = t => (String(t || '').match(/\d[\d,.]*/g) || []).map(x => x.replace(/[.,]$/, ''));
const words = t => String(t || '').split(/\s+/).filter(Boolean).length;
const plural = w => /s$/.test(w) ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's';
(async () => {
  const SQL = await initSqlJs();
  const open = (rel, name) => { const db = new SQL.Database(fs.readFileSync(path.join(ROOT, rel))); return { db, name, url: '../' + rel, N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] }; };
  const BS = [open('buildings/HHS_Office_Federated_extracted.db', 'HHS Office'), open('modeller/Duplex_extracted.db', 'Duplex')];
  const Core = loadCore(CORE_SRC); ESC = new Set(Core.ESC);
  const Q = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/tests/data/nlp_probe_63.json'), 'utf8')).filter(x => x.cat === 'count' || x.cat === 'list');
  const res = {}; let red = 0, y0n = 0, y0bad = [], y3n = 0, y3bad = [], allTurns = [];
  for (const b of BS) {
    const { core, st } = await linked(Core, b); if (st !== 'linked') { S('§W-NL-SAY ' + b.name + ' did not link'); continue; }
    for (const x of Q) {
      const d = D.decode(x.q, core.ctxNow()), t = await core.ask(x.q, 'typed'); if (!t) continue; allTurns.push(t);
      if (t.kind !== 'answer' || !t.sentence || !d.carry || !d.carry.nouns) continue; y0n++;
      const head = String(t.summary).split(' — ')[0], n = (/^\d[\d,.]*/.exec(head) || [null])[0], sn = nums(t.sentence)[0] || null;
      const labs = String(d.carry.nouns.label).split(/\s*\+\s*/), one = n === '1' && labs.length === 1;
      const nounOk = labs.every(w => t.sentence.indexOf(one ? w : plural(w)) >= 0);
      const stOk = !(d.carry.storey && d.carry.storey.matched && d.carry.storey.matched.length <= 3) || d.carry.storey.matched.every(m => t.sentence.indexOf(m) >= 0);
      const numOk = /^No results/.test(head) ? /\bno\b/.test(t.sentence) : sn === n;
      if (!(nounOk && stOk && numOk)) y0bad.push(b.name + ': ' + JSON.stringify(x.q) + ' → ' + JSON.stringify(t.sentence) + ' (summary ' + JSON.stringify(t.summary) + ')');
      if (y0n <= 4) S('§W-NL-SAY sample ' + b.name + ': ' + JSON.stringify(x.q) + ' → ' + JSON.stringify(t.sentence) + '   [summary ' + JSON.stringify(t.summary) + ']');
    }
    for (const q of ['how many concrete walls', 'how many unicorns', 'what can I say', 'help me']) { const t = await core.ask(q, 'typed'); if (t) allTurns.push(t); }
    if (b.name === 'HHS Office') {
      const t = await core.ask('what can I say', 'typed'), s = core.sayOf(t), L2 = core.flat().filter(x => !ESC.has(x)), m = /^Say (.+?)(, or another one on the screen)?\.$/.exec(s || '');
      const named = m ? m[1].split(' or ') : [], more = m && m[2] ? 1 : 0;
      res.Y2 = !!m && named.length >= 1 && named.length <= 3 && named.every(x => L2.indexOf(x) >= 0) && more === (L2.length > named.length ? 1 : 0) && words(s) <= 20;
      S((res.Y2 ? 'PASS' : 'FAIL') + ' Y2 ' + JSON.stringify(s) + ' · list 2 (no escapes) = ' + L2.length);
      // Y6 (film take 2026-12-05): the walk never offers what was just answered — same words or the same element set
      const st6 = Object.keys(core.S.base.storeyCounts).filter(x => !/unknown/i.test(x)).sort()[1] || Object.keys(core.S.base.storeyCounts)[0], q6 = 'how many doors on ' + st6.toLowerCase();
      const t6 = await core.ask(q6, 'voice'), ch6 = core.choicesNow(12), k6 = t6 && (t6.key || core.keyFor(q6, core.ctxNow())), rep = ch6.filter(c => c.toLowerCase() === q6 || (k6 && core.keyFor(c, core.ctxNow()) === k6));
      res.Y6 = !!t6 && t6.kind === 'answer' && ch6.length > 0 && rep.length === 0;
      S((res.Y6 ? 'PASS' : 'FAIL') + ' Y6 after ' + JSON.stringify(q6) + ': choices ' + JSON.stringify(ch6.slice(0, 5)) + ' · repeats of the answered set ' + JSON.stringify(rep));
    }
  }
  res.Y0 = y0n > 0 && y0bad.length === 0;
  S((res.Y0 ? 'PASS' : y0n ? 'FAIL' : 'INCONCLUSIVE') + ' Y0 ' + (y0n - y0bad.length) + ' of ' + y0n + ' answer sentences carry the summary\'s number, the class and the resolved storey' + (y0bad.length ? ' · e.g. ' + y0bad.slice(0, 3).join(' | ') : ''));
  const Core2 = loadCore(CORE_SRC);
  const y3judge = (t, s) => !s || (words(s) <= 20 && nums(s).every(n => [t.text, t.summary, (t.alts || []).join(' '), (t.choices || []).join(' ')].join(' ').indexOf(n) >= 0));
  const coreSay = allTurns.length ? (await linked(Core2, BS[0])).core : null;
  allTurns.forEach(t => { const s = coreSay.sayOf(t); y3n++; if (!y3judge(t, s)) y3bad.push(t.kind + ' ' + JSON.stringify(s)); });
  res.Y3 = y3n > 0 && y3bad.length === 0;
  S((res.Y3 ? 'PASS' : 'FAIL') + ' Y3 ' + (y3n - y3bad.length) + ' of ' + y3n + ' spoken lines <= 20 words, numbers only from the turn' + (y3bad.length ? ' · e.g. ' + y3bad.slice(0, 3).join(' | ') : ''));
  const wc = allTurns.find(t => t.choices && t.choices.length > 10), mut1 = wc ? 'Say ' + wc.choices.join(' or ') + '.' : null, det1 = !!mut1 && !y3judge(wc, mut1); if (det1) red++;
  S((det1 ? 'PASS' : 'NOT-DETECTED') + ' MUT1 whole-list sayOf (' + (mut1 ? words(mut1) : 0) + ' words): Y3 judge ' + (det1 ? 'FAILS as it must' : 'passed'));
  const net = { name: 'Google US English', lang: 'en-US', localService: false }, loc = { name: 'eSpeak English', lang: 'en-US', localService: true };
  const pick1 = V.pickVoice([net, loc], 'en'), pick2 = V.pickVoice([net], 'en');
  const spoken = [], logs = []; const fakeW = (vs) => ({ speechSynthesis: { getVoices: () => vs, speak: u => { spoken.push(u.voice && u.voice.name); setTimeout(() => u.onend && u.onend(), 0); } }, SpeechSynthesisUtterance: function (t) { this.text = t; } });
  await V.speakWith(fakeW([net]), { log: s => logs.push(s) })('There are 14 doors.');
  await V.speakWith(fakeW([net, loc]), { log: s => logs.push(s) })('There are 14 doors.');
  const y5judge = (p1, p2, sp) => !!p1 && p1.localService === true && p2 === null && sp.length === 1 && sp[0] === loc.name;
  res.Y5 = y5judge(pick1, pick2, spoken) && logs.some(l => /tts off reason=no-local-voice/.test(l));
  S((res.Y5 ? 'PASS' : 'FAIL') + ' Y5 pick([net,local]) = ' + (pick1 && pick1.name) + ' · pick([net]) = ' + pick2 + ' · spoken with ' + JSON.stringify(spoken) + ' · ' + JSON.stringify(logs));
  const mutPick = vs => vs[0] || null, det2 = !y5judge(mutPick([net, loc]), mutPick([net]), [net.name]); if (det2) red++;
  S((det2 ? 'PASS' : 'NOT-DETECTED') + ' MUT2 voices[0] speaker: Y5 judge ' + (det2 ? 'FAILS as it must' : 'passed'));
  const ks = ['Y0', 'Y2', 'Y3', 'Y5', 'Y6'], fail = ks.filter(k => res[k] !== true).length, v = (red < 2 || !y0n) ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-SAY checks=5 fail=' + fail + ' red=' + red + '/2 verdict=' + v);
  fs.writeFileSync(LOGP, outL.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 100);
})().catch(e => { console.log('§W-NL-SAY ERROR ' + (e && e.stack || e)); process.exit(1); });
