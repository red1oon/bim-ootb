// ⚠ DO NOT REMOVE — WITNESS W-NL-KEYS (prompts/NLP_GUIDED_CATEGORIES.md §G18 (7) "keywords that do what they say"). READ nl/tests/witness_nl_keys.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the owner's keywords — "Menu", "start over" / "reset", and "shutdown" / "close all" said TWICE — must do exactly that, and one "shutdown" alone
//   (or one with another question between) must close NOTHING.
// RUN: node nl/tests/witness_nl_keys.js   (node, the real nl_core.js over a simulated port on the real HHS Office DB, a spy on the channel counting {type:'close'})
//   K1 "Menu" → a turn with view 'map' · K2 "reset" == "start over" (log emptied, turn 1) · K3 one "shutdown" → armed, 0 close posted · K4 "shutdown" then "close all" → exactly 1 close posted
//   K5 "shutdown", another question, "shutdown" → 0 close posted (disarmed) · K6 all five keywords are in list 2 (group Always)
//   K8 (G18 (8) rule 2) the first word of a feature name is a term when unique ≥ 4 letters: "Clash" → Clash Matrix, "Zoom" stays unknown (independent rule over the help index's features)
//   MUT (red control) a core with o.mut='closeOnFirst' → the K3 judge must FAIL; o.mut='firstWordAny' → K8 must FAIL
// VERDICT: §W-NL-KEYS checks=8 fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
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

const LOGP = path.join(__dirname, 'witness_nl_keys.log'), outL = []; const S = m => { outL.push(m); console.log(m); };
async function rig(Core, b, extra) {
  const h = hub(); fakeApp(h.ep(), b); const spy = h.ep(), seen = []; spy.onmessage = e => seen.push(e.data);
  const core = Core.create(Object.assign({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: () => {} }, extra || {}));
  const st = await core.start(); await core.treeReady(); return { core, st, closes: () => seen.filter(m => m && m.type === 'close').length };
}
const tick = () => new Promise(r => setTimeout(r, 30));
(async () => {
  const SQL = await initSqlJs();
  const b = (() => { const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db'))); return { db, name: 'HHS Office', url: '../buildings/HHS_Office_Federated_extracted.db', N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] }; })();
  const Core = loadCore(CORE_SRC); const res = {}; let red = 0;
  { const r = await rig(Core, b); if (r.st !== 'linked') { S('§W-NL-KEYS INCONCLUSIVE did not link'); process.exit(1); }
    const t = await r.core.ask('Menu', 'voice'); res.K1 = !!t && t.view === 'map'; S((res.K1 ? 'PASS' : 'FAIL') + ' K1 "Menu" → ' + JSON.stringify(t && { kind: t.kind, view: t.view, text: t.text }) + ' · spoken ' + JSON.stringify(r.core.sayOf(t)));
    await r.core.ask('how many doors', 'typed'); const before = r.core.S.log.length; const z = await r.core.ask('reset', 'voice');
    res.K2 = z && z.kind === 'reset' && r.core.S.log.length === 0 && r.core.S.turn === 1 && before > 0; S((res.K2 ? 'PASS' : 'FAIL') + ' K2 "reset": log ' + before + ' → ' + r.core.S.log.length + ', turn ' + r.core.S.turn + ' · spoken ' + JSON.stringify(r.core.sayOf(z)));
    const k6 = ['Menu', 'start over', 'reset', 'shutdown', 'close all'], alw = (r.core.l2().find(g => g.name === 'Always') || { terms: [] }).terms;
    res.K6 = k6.every(x => alw.indexOf(x) >= 0); S((res.K6 ? 'PASS' : 'FAIL') + ' K6 Always = ' + JSON.stringify(alw));
    const fl = r.core.flat(), ctx7 = r.core.ctxNow(), tf = await r.core.ask('Find', 'voice');   // K7 (owner 2026-12-05): "Find" alone = the feature "Find / Navigate"
    res.K7 = fl.includes('Find') && r.core.keyFor('Find', ctx7) === r.core.keyFor('Find / Navigate', ctx7) && !!tf && tf.kind === 'action' && /Find \/ Navigate/.test(tf.text || tf.name || '');
    S((res.K7 ? 'PASS' : 'FAIL') + ' K7 "Find" in list 2: ' + fl.includes('Find') + ' · same node as "Find / Navigate" · ask → ' + JSON.stringify(tf && { kind: tf.kind, name: tf.name })); }
  // K8 (G18 (8) rule 2, owner 2026-12-05 "Clash"): the FIRST word of a feature name is a term when >= 4 letters, used by no other feature (first word or slashed part) and not an escape word — "Clash" runs Clash Matrix,
  //   "Zoom" (Zoom In / Zoom Out) and "Road" stay unknown ("4D" is the pre-existing slashed-part term of "4D / 5D"). Truth = the help index's own feature names, the rule restated independently here (never read back from the core).
  const k8 = async mut => { const r = await rig(Core, b, mut ? { mut } : {}), fl = r.core.flat(), names = FEAT.map(f => f.name), fw = n => n.split(/[\s\/]+/)[0], cnt = {};
    names.forEach(n => { const w = fw(n).toLowerCase(); cnt[w] = (cnt[w] || 0) + 1; }); const parts = {}; names.forEach(n => { if (/\s\/\s/.test(n)) n.split(/\s*\/\s*/).forEach(p => { parts[p.toLowerCase()] = 1; }); });
    const esc = ['start over', 'what can i say', 'help me', 'type it', 'menu', 'reset', 'shutdown', 'close all'], want = names.filter(n => /\s/.test(n) && !/\s\/\s/.test(n)).map(fw).filter(w => w.length >= 4 && cnt[w.toLowerCase()] === 1 && !parts[w.toLowerCase()] && esc.indexOf(w.toLowerCase()) < 0 && names.every(x => x.toLowerCase() !== w.toLowerCase()));
    const got = want.filter(w => fl.indexOf(w) >= 0), dups = ['Zoom', 'Road'].filter(w => fl.indexOf(w) >= 0), t = await r.core.ask('Clash', 'voice');
    return { ok: want.indexOf('Clash') >= 0 && got.length === want.length && dups.length === 0 && !!t && t.kind === 'action' && /Clash Matrix/.test(t.text || t.name || ''), want: want.length, got: got.length, dups, ask: t && { kind: t.kind, name: t.name } }; };
  { const o = await k8(null); res.K8 = o.ok; S((o.ok ? 'PASS' : 'FAIL') + ' K8 first-word terms: expected ' + o.want + ' (independent rule over ' + FEAT.length + ' features), in list 2 ' + o.got + ', duplicated words in list 2 ' + JSON.stringify(o.dups) + ' · "Clash" → ' + JSON.stringify(o.ask)); }
  { const o = await k8('firstWordAny'), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT firstWordAny (no uniqueness test): K8 ' + (det ? 'FAILS as it must — duplicates in list 2 ' + JSON.stringify(o.dups) : 'did not notice')); }
  const judgeK3 = (t, n) => t && t.kind === 'info' && t.text === 'Close everything?' && t.confirm === 'shutdown' && n === 0;   // wording review row 7: asked, the voice's yes/no gate answers it
  { const r = await rig(Core, b); const t = await r.core.ask('shutdown', 'voice'); await tick(); res.K3 = judgeK3(t, r.closes());
    S((res.K3 ? 'PASS' : 'FAIL') + ' K3 one "shutdown": ' + JSON.stringify(t && t.text) + ' · close posted ' + r.closes());
    const t2 = await r.core.ask('close all', 'voice'); await tick(); res.K4 = t2 && t2.kind === 'close' && r.closes() === 1;
    S((res.K4 ? 'PASS' : 'FAIL') + ' K4 then "close all": ' + JSON.stringify(t2 && t2.text) + ' · close posted ' + r.closes() + ' · spoken ' + JSON.stringify(r.core.sayOf(t2))); }
  { const r = await rig(Core, b); await r.core.ask('shutdown', 'voice'); await r.core.ask('how many doors', 'voice'); const t = await r.core.ask('shutdown', 'voice'); await tick();
    res.K5 = r.closes() === 0 && t.kind === 'info'; S((res.K5 ? 'PASS' : 'FAIL') + ' K5 shutdown · a question · shutdown: close posted ' + r.closes() + ' · last turn ' + JSON.stringify(t.text)); }
  { const r = await rig(Core, b, { mut: 'closeOnFirst' }); const t = await r.core.ask('shutdown', 'voice'); await tick(); const det = !judgeK3(t, r.closes()); if (det) red++;
    S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT closeOnFirst: K3 judge ' + (det ? 'FAILS as it must' : 'passed') + ' · close posted ' + r.closes()); }
  const ks = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8'], fail = ks.filter(k => res[k] !== true).length, v = red < 2 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-KEYS checks=8 fail=' + fail + ' red=' + red + '/2 verdict=' + v); fs.writeFileSync(LOGP, outL.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 100);
})().catch(e => { console.log('§W-NL-KEYS ERROR ' + (e && e.stack || e)); process.exit(1); });
