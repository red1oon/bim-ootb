// ⚠ DO NOT REMOVE — WITNESS W-ONE-TREE T0 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G17 build order (0) "T0 baseline, report only"). READ nl/tests/witness_one_tree_t0.log AFTER EVERY RUN.
// ISSUE THIS MEASURES: "Talk (list 2) and the Map are the same tree" — today they are two builders (nl_core.js l2() and mapRoot()) joined by an exact-string
//   locate() with a "From the conversation" fallback. T0 counts, per building and per conversation state:
//   A  list-2 terms (escapes excepted) that have a node on the map tree (q or act equal, the tree grown as locate() grows it: depth < 3)   X of N
//   B  map question/action nodes (q or act) that are a list-2 term                                                                          X of N
//   C  near-misses: a term that equals a map q/act only when lower-cased (phrasing drift, e.g. storey case)
//   SELF-CHECK of the instrument: for a sample of terms, the measured verdict (on tree / not) == what core.locate() itself does on a FRESH root
//   (fallback node made = not on the tree). A disagreement → the verdict is INCONCLUSIVE (the measurement would be wrong, not the app).
// Report only: the numbers are the baseline G17 (1) must raise to N of N. VACUOUS (N = 0) → INCONCLUSIVE.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js'));
const PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
// T0 judges the PRE-G17 core (string identity); after G17 (1) run it with NL_CORE=<the old nl_core.js> (e.g. `git show d2fb85f0:nl/nl_core.js > /tmp/old.js`) — on the new core its
//   self-check disagrees by design (locate is by key now) and it prints INCONCLUSIVE. The G17 (1) claims are W-ONE-TREE (witness_one_tree.js).
const CORE_SRC = fs.readFileSync(process.env.NL_CORE || path.join(ROOT, 'nl/nl_core.js'), 'utf8');
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const loadCore = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, structuredClone }); return m.exports; };
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_one_tree_t0.log'));
const L = s => { console.log(s); LOG.write(s + '\n'); };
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
// the tree as locate()/findQ() reaches it: grow at depth < 3, then only what is already grown (nl_core.js findQ)
async function reach(core, root) {
  const out = []; async function walk(node, depth, trail) {
    const ks = depth < 3 ? await core.grow(node) : (node._kids || []);
    for (const k of ks) { const p = trail.concat([k.label]); if (k.q || k.act) out.push({ key: k.q || k.act, kind: k.q ? 'q' : 'act', path: p.join(' › ') }); await walk(k, depth + 1, p); }
  } await walk(root, 0, []); return out;
}
(async () => {
  const SQL = await initSqlJs();
  const open = (rel, name) => { const db = new SQL.Database(fs.readFileSync(path.join(ROOT, rel))); return { db, name, url: '../' + rel, N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] }; };
  const Core = loadCore(CORE_SRC);
  const ESC = new Set(['start over', 'what can I say', 'type it']);
  let judged = 0, selfBad = 0, totA = [0, 0], totB = [0, 0];
  for (const b of [open('buildings/HHS_Office_Federated_extracted.db', 'HHS Office'), open('modeller/Duplex_extracted.db', 'Duplex')]) {
    for (const state of ['fresh', 'after a question']) {
      const h = hub(); fakeApp(h.ep(), b);
      const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet });
      if (await core.start() !== 'linked') { L('§T0_FAIL ' + b.name + ' did not link'); continue; }
      if (state !== 'fresh') { const st = Object.keys(core.S.base.storeyCounts).filter(s => !/unknown/i.test(s)).sort()[0]; await core.ask('how many doors on ' + st.toLowerCase(), 'typed'); }
      const groups = core.l2(), terms = [];
      groups.forEach(g => g.terms.forEach(t => { if (!ESC.has(t)) terms.push({ t, g: g.name }); }));
      const nodes = await reach(core, core.mapRoot()), exact = new Set(nodes.map(n => n.key)), lower = new Map(nodes.map(n => [n.key.toLowerCase(), n.key]));
      const flat = new Set(terms.map(x => x.t));
      const byG = {}; terms.forEach(x => { const r = byG[x.g] || (byG[x.g] = [0, 0, []]); r[1]++; if (exact.has(x.t)) r[0]++; else r[2].push(x.t); });
      const onA = terms.filter(x => exact.has(x.t)).length, near = terms.filter(x => !exact.has(x.t) && lower.has(x.t.toLowerCase()));
      const qn = nodes.filter(n => n.kind === 'q'), onB = nodes.filter(n => flat.has(n.key)).length;
      const byBranch = {}; nodes.forEach(n => { const k = n.path.split(' › ')[0], r = byBranch[k] || (byBranch[k] = [0, 0]); r[1]++; if (flat.has(n.key)) r[0]++; });
      judged += terms.length + nodes.length; totA[0] += onA; totA[1] += terms.length; totB[0] += onB; totB[1] += nodes.length;
      L(`§T0 ${b.name} [${state}] A list-2 terms on the map tree: ${onA} of ${terms.length} · B map nodes in list 2: ${onB} of ${nodes.length} (${qn.length} questions, ${nodes.length - qn.length} actions) · C case-only near-misses: ${near.length}${near.length ? ' e.g. ' + JSON.stringify(near.slice(0, 3).map(x => x.t + ' ~ ' + lower.get(x.t.toLowerCase()))) : ''}`);
      Object.keys(byG).forEach(g => L(`§T0_GROUP ${b.name} [${state}] ${g}: ${byG[g][0]} of ${byG[g][1]} on the tree${byG[g][2].length ? ' · missing e.g. ' + JSON.stringify(byG[g][2].slice(0, 4)) : ''}`));
      Object.keys(byBranch).forEach(k => L(`§T0_BRANCH ${b.name} [${state}] ${k}: ${byBranch[k][0]} of ${byBranch[k][1]} nodes are list-2 terms`));
      // SELF-CHECK: core.locate() on a fresh root for a sample (on-tree and off-tree terms both)
      const sample = terms.filter(x => exact.has(x.t)).slice(0, 4).concat(terms.filter(x => !exact.has(x.t)).slice(0, 4));
      let dis = 0;
      for (const x of sample) { const root = core.mapRoot(), n = await core.locate(root, x.t), fell = !!(n && n.parent && n.parent.fromTalk), mine = exact.has(x.t);
        if (fell === mine) { selfBad++; dis++; L(`§T0_SELFCHECK_DISAGREE ${b.name} "${x.t}" measured on-tree=${mine} but locate() ${fell ? 'fell back' : 'found it'}`); } }
      L(`§T0_SELFCHECK ${b.name} [${state}] sample=${sample.length} disagreements=${dis}`);
      core.close();
    }
  }
  const pc = r => r[1] ? Math.round(100 * r[0] / r[1]) + '%' : 'n/a';
  L(`§T0_TOTAL A ${totA[0]} of ${totA[1]} (${pc(totA)}) list-2 terms on the map · B ${totB[0]} of ${totB[1]} (${pc(totB)}) map nodes in list 2 · instrument disagreements ${selfBad}`);
  const verdict = !judged ? 'INCONCLUSIVE (VACUOUS: nothing judged)' : selfBad ? 'INCONCLUSIVE (the instrument disagrees with locate())' : (totA[0] === totA[1] && totB[0] === totB[1] ? 'ONE TREE' : 'TWO SHAPES');
  L(`\nW-ONE-TREE T0 REPORT ${verdict}`);
  LOG.end(() => process.exit(0));   // exit only after the log is flushed
})().catch(e => { L('§T0_CRASH ' + (e && e.stack || e)); L('\nW-ONE-TREE T0 REPORT INCONCLUSIVE (crash)'); setTimeout(() => process.exit(1), 50); });
