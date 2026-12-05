// ⚠ DO NOT REMOVE — WITNESS W-NL-TAB / G16 (2) (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G16 (2) "the NL tab"). READ nl/tests/witness_nl_tab.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the NL tab answers from the main tab's open building through the port — the same answers the main tab's own decoder
//   gives — and follows a building change" (no built-in building: without an app it asks for a file).
// Node, no browser. nl/nl_core.js (the page's core) runs against a SIMULATED port = a fake BroadcastChannel hub whose app end answers hello with
//   hello-back {app, building, dbUrl, elements} and runs `query` SELECT-only on a REAL sql.js DB (buildings/HHS_Office_Federated_extracted.db, then
//   modeller/Duplex_extracted.db after a `state`). TRUTH = viewer/decoder.js (+ mesh_volume.js, help_guid.js) run DIRECTLY on the same DB, with the viewer's
//   own rules (ctx = ctxFrom + ProvTotals.count; G5 carry = the last decoded plan's carry).
//   N1 the context built through the port == ctxFrom direct (every field)        N2 the answers (count/list/rank/compare/follow-up/qto/derived/refusal+alts/group/#guid) == direct
//   N3 state → Duplex rebuilds context + lists: no HHS-only term survives, Duplex terms appear, the conversation says so      N4 a feature pick posts run {name} exact, never ask
//   N5 a result with error → a refusal, never an answer        N6 no hello-back → state 'needs-file' (and nothing is answered)
//   RED CONTROL MUT: nl_core.js with the cache key WITHOUT params (another query's cached rows) → N2 must FAIL, else the verdict is INCONCLUSIVE.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js'));
const PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
const CORE_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8');
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const TC_SRC = fs.readFileSync(path.join(ROOT, 'common/talk/talk_core.js'), 'utf8');   // §G18 (9)(c): keyOf moved into talk_core.js, so the MUT mutates THAT source
const loadTC = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, Math, String, Date, JSON, Object, Array, RegExp, Number }); return m.exports; };
const loadCore = (src, tcSrc) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: tcSrc ? loadTC(tcSrc) : require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, Promise, Map, Set, JSON, Math, Object, Array, String, Number, Error }); return m.exports; };
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };
const quiet = () => {};
const tick = ms => new Promise(r => setTimeout(r, ms || 0));
async function until(pred, ms) { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > (ms || 20000)) return false; await tick(5); } return true; }
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

// ── the fake channel hub (BroadcastChannel semantics: async delivery to every OTHER endpoint, structured clone) ──
function hub() {
  const eps = [];
  return { ep() { const e = { onmessage: null, postMessage(m) { const c = structuredClone(m); eps.forEach(o => { if (o !== e && o.onmessage) setImmediate(() => o.onmessage({ data: c })); }); }, close() {} }; eps.push(e); return e; } };
}
// ── the simulated app port: hello-back with the building; query SELECT-only on the real DB, row-capped; records every other message ──
function fakeApp(ep, b) {
  const app = { b, recv: [], queries: 0, failWhen: null, CAP: 10000 };
  ep.onmessage = e => {
    const m = e.data; app.recv.push(m);
    if (m.type === 'hello') ep.postMessage({ type: 'hello-back', from: 'viewer', app: 'viewer', building: app.b.name, dbUrl: app.b.url, elements: app.b.N });
    if (m.type === 'query') {
      app.queries++;
      if (!/^\s*select\b/i.test(m.sql)) return ep.postMessage({ type: 'result', id: m.id, error: 'SELECT only' });
      if (app.failWhen && app.failWhen(m.sql)) return ep.postMessage({ type: 'result', id: m.id, error: 'simulated port error: no such column' });
      try { const r = app.b.db.exec(m.sql, m.params || []), x = r[0], rows = x ? x.values : [];
        ep.postMessage({ type: 'result', id: m.id, columns: x ? x.columns : [], rows: rows.slice(0, app.CAP), capped: rows.length > app.CAP, total: rows.length }); }
      catch (err) { ep.postMessage({ type: 'result', id: m.id, error: err.message }); }
    }
  };
  app.switchTo = b2 => { app.b = b2; ep.postMessage({ type: 'state', from: 'viewer', app: 'viewer', building: b2.name, dbUrl: b2.url, elements: b2.N }); };
  return app;
}
// ── truth: the decoder run DIRECTLY, with the viewer's own rules ──
function direct(b) {
  const exec = (s, p) => b.db.exec(s, p || []), base = D.ctxFrom(s => b.db.exec(s)), cx = PT.count(b.db, 'guid', 'truth');
  let last = null;
  return { base, ask(q) {
    const g = HG.parse(q);
    if (g.kind === 'doc') { const p = HGuid.plan(g.number), r = exec(p.sql, p.params), c = exec(p.countSql, p.params), a = HGuid.answer(r.length ? r[0].values : [], c.length ? c[0].values[0][0] : 0);
      return { kind: 'answer', text: a.hits.length === 1 && !a.more ? a.hits[0].cls + ' · ' + (a.hits[0].name || '-') + ' · ' + a.hits[0].guid : a.total + ' elements whose id starts with ' + g.number + (a.more ? ' — first ' + a.hits.length + ' shown' : ''), guids: a.hits.map(h => h.guid) }; }
    const d = D.decode(q, Object.assign({ countExpr: cx, last }, base));
    if (!d || d.refuse || d.kind === 'none') return { kind: 'refusal', text: d.desc, alts: d.alts || [] };
    last = d.carry || null;
    if (d.kind === 'derived') { const f = D.formatDerived(d, MV.derive(exec, d.guidSql, d.guidParams)); return { kind: f.refuse ? 'refusal' : 'answer', text: f.summary, guids: [] }; }
    const f = D.formatResult(d, exec, {}); return { kind: 'answer', text: f.summary, guids: f.guids || [] };
  } };
}
const N2_QS = b => ['how many walls', 'show doors', 'which floor has the most slabs', 'compare walls vs slabs', 'how many slabs on level 1', 'and on level 2',
  'total area of slabs', 'what is the volume of the slabs', 'fire rating of the walls', 'what disciplines are there', '#' + b.guid0.slice(0, 6)];
async function runN2(Core, b) {   // → [{q, got, want, same}]
  const h = hub(), app = fakeApp(h.ep(), b), core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet });
  await core.start(); const tr = direct(b), out = [];
  for (const q of N2_QS(b)) {
    const t = await core.ask(q, 'typed'), w = tr.ask(q);
    const same = !!t && t.kind === w.kind && (w.kind === 'refusal' ? t.text === w.text && JSON.stringify(t.alts || []) === JSON.stringify(w.alts || []) : t.summary === w.text && (t.guids || []).join() === (w.guids || []).join());
    out.push({ q, got: t ? t.kind + ': ' + (t.summary || t.text) + (t.alts && t.alts.length ? ' alts=' + JSON.stringify(t.alts) : '') : 'null', want: w.kind + ': ' + w.text + (w.alts && w.alts.length ? ' alts=' + JSON.stringify(w.alts) : ''), same, guids: t && t.guids ? t.guids.length : 0 });
  }
  return { out, core, app };
}

(async () => {
  const SQL = await initSqlJs();
  const open = (rel, name) => { const db = new SQL.Database(fs.readFileSync(path.join(ROOT, rel))); const N = db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0];
    return { db, name, url: '../' + rel, N, guid0: db.exec('SELECT guid FROM elements_meta ORDER BY guid LIMIT 1')[0].values[0][0] }; };
  const HHS = open('buildings/HHS_Office_Federated_extracted.db', 'HHS Office'), DUP = open('modeller/Duplex_extracted.db', 'Duplex');
  const Core = loadCore(CORE_SRC);

  // N1 + N2 + N4 + N5 on one linked core over HHS
  const h = hub(), app = fakeApp(h.ep(), HHS), store = memStore();
  const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: store, features: FEAT, helloMs: 2000, log: quiet });
  const st = await core.start();
  { const tr = direct(HHS), keys = Object.keys(tr.base), bad = keys.filter(k => JSON.stringify(core.S.base[k]) !== JSON.stringify(tr.base[k]));
    const extra = Object.keys(core.S.base).filter(k => keys.indexOf(k) < 0);
    ok('N1', st === 'linked' && core.S.building === 'HHS Office' && !bad.length && !extra.length && core.S.countExpr === PT.count(HHS.db, 'guid', 'truth'),
      `state ${st} · building ${JSON.stringify(core.S.building)} · ${keys.length} ctx fields via ${app.queries} port queries · differing: ${bad.length ? bad.join(',') : 'none'} · extra: ${extra.length ? extra.join(',') : 'none'} · countExpr ${core.S.countExpr}`);
    ok('N1b', core.S.N === HHS.N && /HHS Office/.test(core.S.log.map(t => t.text).join(' ')), `elements by SQL ${core.S.N} == ${HHS.N}; the conversation says "${(core.S.log.find(t => t.kind === 'note') || {}).text}"`); }

  { const tr = direct(HHS); let allSame = true; app.recv.length = 0;
    for (const q of N2_QS(HHS)) {
      const t = await core.ask(q, 'typed'), w = tr.ask(q);
      const same = !!t && t.kind === w.kind && (w.kind === 'refusal' ? t.text === w.text && JSON.stringify(t.alts || []) === JSON.stringify(w.alts || []) : t.summary === w.text && (t.guids || []).join() === (w.guids || []).join());
      allSame = allSame && same;
      console.log('  N2 ' + (same ? '==' : '!=') + ' "' + q + '" → ' + (t ? t.kind + ': ' + (t.summary || t.text) : 'null') + (t && t.alts && t.alts.length ? ' alts=' + JSON.stringify(t.alts) : '') + (same ? '' : '   TRUTH ' + w.kind + ': ' + w.text));
    }
    const sel = app.recv.filter(m => m.type === 'select'), doors = sel.find(m => m.guids.length === 133);
    ok('N2', allSame, `${N2_QS(HHS).length} questions (count/list/rank/compare/follow-up same SQL other params/qto/derived volume/refusal with alts/group/#guid) — every summary, guid list and alternative == the direct decoder`);
    ok('N2b', !!doors && sel.every(m => Array.isArray(m.guids) && m.guids.length), `answers with guids then select them in the viewer: ${sel.length} select message(s), "show doors" → ${doors ? doors.guids.length : 0} guids`); }

  // N4: a feature pick → run {name} exact; never ask
  { app.recv.length = 0; const f = FEAT.find(x => / /.test(x.name)) || FEAT[0];
    const t1 = await core.ask(f.name.toLowerCase(), 'typed'), t2 = core.pickFeature(f.name, 'map');
    await tick(20);
    const runs = app.recv.filter(m => m.type === 'run'), asks = app.recv.filter(m => m.type === 'ask');
    ok('N4', runs.length === 2 && runs.every(m => m.name === f.name) && !asks.length && t1.kind === 'action' && t2.kind === 'action',
      `typed "${f.name.toLowerCase()}" + picked "${f.name}" → run ${JSON.stringify(runs.map(m => m.name))} · ask messages ${asks.length}`); }

  // N5: a result with an error → a refusal, never an answer (and nothing selected)
  { app.recv.length = 0; app.failWhen = sql => /storey AS label/.test(sql);
    const t = await core.ask('which floor has the most doors', 'typed'); app.failWhen = null; await tick(20);
    const sel = app.recv.filter(m => m.type === 'select');
    ok('N5', !!t && t.kind === 'refusal' && /could not run/.test(t.text) && /simulated port error/.test(t.text) && !sel.length,
      `port error → ${t ? t.kind : 'null'}: "${t ? t.text : ''}" · select sent ${sel.length}`); }

  // N3: state → Duplex: context + lists rebuilt; no HHS-only term survives; Duplex terms appear; the conversation says so
  { await core.ask('how many columns on level 3', 'typed');   // an HHS-only storey in Recent, to prove it does not survive
    const before = core.l2(), hhsNone = (before.find(g => g.none) || { terms: [] }).terms;
    app.switchTo(DUP);
    const moved = await until(() => core.S.building === 'Duplex' && core.S.status === 'linked');
    const tr = direct(DUP), dirH = direct(HHS);
    const badCtx = Object.keys(tr.base).filter(k => JSON.stringify(core.S.base[k]) !== JSON.stringify(tr.base[k]));
    const hS = Object.keys(dirH.base.storeyCounts).filter(s => !(s in tr.base.storeyCounts) && !/^unknown$/i.test(s));
    const hC = Object.keys(dirH.base.classCounts).filter(c => !(c in tr.base.classCounts)).map(Core.plural);
    const dC = Object.keys(tr.base.classCounts).filter(c => !(c in dirH.base.classCounts)).map(Core.plural);
    const g = core.l2(), terms = g.filter(x => !x.none).reduce((a, x) => a.concat(x.terms.map(t => ({ t, g: x.name }))), []);
    const reW = w => new RegExp('\\b' + w.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\b');
    const survivors = terms.filter(x => hS.some(s => reW(s).test(x.t.toLowerCase())) || hC.some(c => reW(c).test(x.t.toLowerCase())));
    const appear = terms.filter(x => dC.some(c => reW(c).test(x.t.toLowerCase())));
    const none = (g.find(x => x.none) || { terms: [] }).terms, noneOk = none.every(q => /^No results/.test(D.formatResult(D.decode(q, tr.base), (s, p) => DUP.db.exec(s, p || []), {}).summary));
    const said = core.S.log.filter(t => t.kind === 'note').map(t => t.text).find(t => /Duplex/.test(t) && /was HHS Office/.test(t));
    const mapLabel = (core.mapRoot() || {}).label;
    ok('N3', moved && !badCtx.length && !survivors.length && appear.length > 0 && noneOk && !!said && core.S.last === null && mapLabel === 'Duplex',
      `followed state → ${core.S.building} (${core.S.N} el.) · ctx differing ${badCtx.length ? badCtx.join(',') : 'none'} · HHS-only words [${hS.concat(hC).join(', ')}] surviving in list 2: ${survivors.length ? JSON.stringify(survivors) : 'none'} · Duplex terms appear: ${appear.length} (e.g. ${JSON.stringify(appear.slice(0, 3).map(x => x.t))}) · "None here" ${none.length} all 0 on Duplex: ${noneOk} · "how many windows" none on HHS ${hhsNone.indexOf('how many windows') >= 0} → asked on Duplex ${terms.some(x => x.t === 'how many windows')} · carry dropped ${core.S.last === null} · map root "${mapLabel}" · said: "${said || ''}"`);
    const t = await core.ask('how many windows', 'typed'), w = tr.ask('how many windows');
    ok('N3b', t && t.summary === w.text, `after the change answers come from Duplex: "${t && t.summary}" == "${w.text}"`); }
  core.close();

  // N6: no app → needs-file (nothing answered; the remembered dbUrl is offered, never a built-in building)
  { const h2 = hub(), s2 = memStore(); s2.setItem(Core.KEY_DBURL, JSON.stringify({ dbUrl: '../buildings/X.db', building: 'X' }));
    const c2 = Core.create({ D, MV, HG, HGuid, PT, channel: h2.ep(), storage: s2, features: FEAT, helloMs: 150, log: quiet });
    const st2 = await c2.start(), t = await c2.ask('how many walls', 'typed');
    const c3 = Core.create({ D, MV, HG, HGuid, PT, channel: hub().ep(), storage: memStore(), features: FEAT, helloMs: 150, log: quiet }), st3 = await c3.start();
    ok('N6', st2 === 'needs-file' && c2.S.base === null && t.kind === 'refusal' && c2.S.offer.remembered && c2.S.offer.remembered.dbUrl === '../buildings/X.db' && st3 === 'needs-file' && c3.S.offer.remembered === null,
      `no hello-back → state ${st2}; ask → ${t.kind}: "${t.text}"; offers the remembered ${JSON.stringify(c2.S.offer.remembered)}; with nothing remembered → ${st3}, offer ${JSON.stringify(c3.S.offer.remembered)}`);
    // the fallback path itself: the file the user gives, local exec, same answers
    await c3.useLocal((s, p) => DUP.db.exec(s, p || []), { building: 'Duplex', dbUrl: null, app: 'file' });
    const tl = await c3.ask('how many doors', 'typed'), wl = direct(DUP).ask('how many doors');
    ok('N6b', c3.S.status === 'local' && tl.summary === wl.text, `the user's file loaded locally → state ${c3.S.status}; "how many doors" → "${tl.summary}" == "${wl.text}"`);
    c2.close(); c3.close(); }

  // MUT: the cache key without params → another query's cached rows → N2 must FAIL
  { const from = 'function keyOf(sql, params) { return sql + \'\\u0000\' + JSON.stringify(params || []); }', to = 'function keyOf(sql, params) { return sql; }';
    const src = TC_SRC.replace(from, to);
    if (src === TC_SRC) ok('MUT', false, 'mutation did not apply — INCONCLUSIVE');
    else { const r = await runN2(loadCore(CORE_SRC, src), HHS), bad = r.out.filter(x => !x.same);
      ok('MUT', bad.length > 0, `cache key without params → N2 ${bad.length ? 'FAILS on ' + bad.length + ': ' + bad.map(x => '"' + x.q + '" got ' + x.got + ' want ' + x.want).join(' | ') : 'still PASSES — INCONCLUSIVE'}`);
      r.core.close(); } }

  console.log(`\nW-NL-TAB ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
  setTimeout(() => process.exit(process.exitCode), 50);
})().catch(e => { console.log('FAIL CRASH ' + (e && e.stack || e)); console.log('\nW-NL-TAB FAIL crash'); process.exit(1); });
