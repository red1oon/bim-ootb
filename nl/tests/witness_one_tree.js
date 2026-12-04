// ⚠ DO NOT REMOVE — WITNESS W-ONE-TREE (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G17 (1) "one tree, identity = the element set"). READ nl/tests/witness_one_tree.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "Talk (list 2) and the Map are ONE tree": every term the user can pick has a node, every map question can be picked,
//   and a pick in Talk, a click on the map and a snapped (spoken) phrase land on the SAME node. Baseline before G17 (1): T0 = 340 of 459 / 356 of 630 (TWO SHAPES).
// Node, no browser: nl/nl_core.js over a SIMULATED port on REAL sql.js DBs (HHS Office + Duplex), as W-NL-TAB.
//   T1 every list-2 term (escapes excepted) has a tree node (core.keyFor → the tree index)                      X of N, must be N of N
//   T2 every tree question node's element set is covered by a list-2 term                                       X of N, must be N of N
//   T3 sampled terms: Talk pick (ask → turn.key) · map click (ask(node.q, 'from the map')) · snap(words) → the SAME node, and locate() returns it (never the fallback)
//   T4 follow-up: after "how many doors on <s1>", "and on <s>" lands on the doors-on-<s> node and its count == independent SQL (LIKE '%door%', not the decoder's GLOB)
//   VACUOUS: a group or population of 0 → INCONCLUSIVE.  MUT1 the verb in the key → T1 must FAIL.  MUT2 the map names classes with the core's own plural() → T1 or T2 must FAIL.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js'));
const PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
const CORE_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8');
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const loadCore = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, structuredClone }); return m.exports; };
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_one_tree.log'));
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
const ESC = new Set(['start over', 'what can I say', 'type it']);
async function linked(Core, b) {
  const h = hub(); fakeApp(h.ep(), b);
  const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet });
  const st = await core.start(); await core.treeReady(); return { core, st };
}
// T1 + T2 for one state → { t1: [x, n, missing], t2: [x, n, missing] }
function judge(core) {
  const idx = core.treeIndex(), ctx = core.ctxNow(), groups = core.l2(), terms = [];
  groups.forEach(g => g.terms.forEach(t => { if (!ESC.has(t)) terms.push({ t, g: g.name }); }));
  const miss1 = terms.filter(x => { const k = core.keyFor(x.t, ctx); return !(k && idx.has(k)); });
  const keys = new Set(terms.map(x => core.keyFor(x.t, ctx)).filter(Boolean));
  const qn = []; idx.forEach(n => { if (n.q) qn.push(n); });
  const miss2 = qn.filter(n => !keys.has(n.key));
  return { t1: [terms.length - miss1.length, terms.length, miss1], t2: [qn.length - miss2.length, qn.length, miss2], groups };
}
async function states(Core, b) {   // fresh · after a question · after a follow-up
  const { core, st } = await linked(Core, b); const out = [];
  if (st !== 'linked') return { out, core };
  out.push(['fresh', judge(core)]);
  const s1 = Object.keys(core.S.base.storeyCounts).filter(s => !/unknown/i.test(s)).sort()[0];
  await core.ask('how many doors on ' + s1.toLowerCase(), 'typed'); out.push(['after a question', judge(core)]);
  const fu = (core.l2().find(g => g.name === 'Follow up') || { terms: [] }).terms[1];
  if (fu) { await core.ask(fu, 'typed'); out.push(['after the follow-up "' + fu + '"', judge(core)]); }
  return { out, core };
}
(async () => {
  const SQL = await initSqlJs();
  const open = (rel, name) => { const db = new SQL.Database(fs.readFileSync(path.join(ROOT, rel))); return { db, name, url: '../' + rel, N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] }; };
  const BS = [open('buildings/HHS_Office_Federated_extracted.db', 'HHS Office'), open('modeller/Duplex_extracted.db', 'Duplex')];
  const Core = loadCore(CORE_SRC);
  let fail = 0, pass = 0, vac = 0;
  const ok = (id, c, m) => { if (c) pass++; else fail++; L((c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  let A1 = [0, 0], A2 = [0, 0];
  for (const b of BS) {
    const { out, core } = await states(Core, b);
    if (!out.length) { vac++; L('§ONE_TREE_VACUOUS ' + b.name + ' did not link'); continue; }
    for (const [st, r] of out) {
      A1[0] += r.t1[0]; A1[1] += r.t1[1]; A2[0] += r.t2[0]; A2[1] += r.t2[1];
      if (!r.t1[1] || !r.t2[1]) vac++;
      L(`§ONE_TREE ${b.name} [${st}] T1 ${r.t1[0]} of ${r.t1[1]} terms have a node · T2 ${r.t2[0]} of ${r.t2[1]} map questions are pickable · groups ${r.groups.map(g => g.name + ' ' + g.terms.length).join(', ')}`);
      r.t1[2].slice(0, 6).forEach(x => L(`  §ONE_TREE_T1_MISS ${b.name} [${st}] ${x.g}: "${x.t}" key=${JSON.stringify(core.keyFor(x.t, core.ctxNow())).slice(0, 160)}`));
      r.t2[2].slice(0, 6).forEach(n => L(`  §ONE_TREE_T2_MISS ${b.name} [${st}] "${n.q}" (${n.label})`));
    }
    core.close();
  }
  // P0: the NL page's own inline scripts compile (a node witness never loads the page — a comment that swallowed code shipped once, G17 (1) 2026-12-04)
  { const html = fs.readFileSync(path.join(ROOT, 'nl/index.html'), 'utf8'), blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    const bad = []; blocks.forEach((b, i) => { try { new vm.Script('(async () => {' + b + '\n})', { filename: 'nl/index.html#script' + i }); } catch (e) { bad.push(i + ': ' + e.message); } });
    if (!blocks.length) vac++;
    ok('P0', blocks.length > 0 && !bad.length, `${blocks.length - bad.length} of ${blocks.length} inline script block(s) of nl/index.html compile${bad.length ? ' · ' + bad.join(' | ') : ''}`); }
  ok('T1', A1[1] > 0 && A1[0] === A1[1], `${A1[0]} of ${A1[1]} list-2 terms have a tree node (HHS + Duplex, 3 states; baseline T0 340 of 459)`);
  ok('T2', A2[1] > 0 && A2[0] === A2[1], `${A2[0]} of ${A2[1]} tree questions are pickable in Talk (baseline T0 356 of 630)`);

  // T3: Talk pick · map click · snap → the same node; locate() returns it (not the fallback)
  { let n3 = 0, bad = [];
    for (const b of BS) {
      const { core } = await linked(Core, b); const idx = core.treeIndex();
      const sample = []; core.l2().forEach(g => { if (g.esc) return; g.terms.slice(0, 3).forEach(t => sample.push(t)); });
      for (const t of sample) {
        const k = core.keyFor(t, core.ctxNow()), node = idx.get(k);
        const talk = await core.ask(t, 'typed'), tk = talk && talk.key;
        let mapK = null; if (node && (node.q || node.act)) { const m = node.act ? core.pickFeature(node.act, 'map') : await core.ask(node.q, 'from the map'); mapK = m && m.key; }
        else if (node && node.kids) { const ks = await core.grow(node); mapK = ks.length ? node.key : null; }   // a branch: the map click opens it (its children are the answer)
        const sn = core.snap(t), sk = sn ? core.keyFor(sn, core.ctxNow()) : null;
        const loc = await core.locate(core.mapRoot(), talk || t);
        const same = !!node && tk === node.key && mapK === node.key && sk === node.key && loc === node;
        n3++; if (!same) bad.push(`${b.name} "${t}": node=${!!node} talk=${tk === (node && node.key)} map=${mapK === (node && node.key)} snap=${JSON.stringify(sn)}→${sk === (node && node.key)} locate=${loc === node}${loc && loc.parent && loc.parent.fromTalk ? ' (FALLBACK)' : ''}`);
        if (talk && /^and on|^what about/.test(t)) await core.ask('start over');
      }
      core.close();
    }
    bad.slice(0, 8).forEach(x => L('  §ONE_TREE_T3_BAD ' + x));
    if (!n3) vac++;
    ok('T3', n3 > 0 && !bad.length, `${n3 - bad.length} of ${n3} sampled terms: Talk pick, map click, snap and locate() land on the same node`); }

  // T4: follow-up = a step in the tree, count == independent SQL
  { let n4 = 0, bad = [];
    for (const b of BS) {
      const { core } = await linked(Core, b); const idx = core.treeIndex();
      const ss = b.db.exec("SELECT storey FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%' AND storey IS NOT NULL AND LOWER(storey) <> 'unknown' GROUP BY 1 ORDER BY 1")[0];
      const sts = ss ? ss.values.map(r => r[0]) : [];
      if (sts.length < 2) { L('§ONE_TREE_T4_SKIP ' + b.name + ' doors on fewer than 2 storeys'); core.close(); continue; }
      await core.ask('how many doors on ' + sts[0].toLowerCase(), 'typed');
      for (const s of sts.slice(1)) {
        const t = await core.ask('and on ' + s.toLowerCase(), 'typed'), node = t && t.key ? idx.get(t.key) : null;
        const truth = b.db.exec("SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%' AND storey = ?", [s])[0].values[0][0];
        const got = t && t.summary ? +((/^([\d,]+)/.exec(t.summary) || [0, 'NaN'])[1].replace(/,/g, '')) : NaN;
        const onStorey = !!node && node.parent && (node.parent.label === s || node.label === 'on ' + s);
        n4++; L(`  §ONE_TREE_T4 ${b.name} "and on ${s.toLowerCase()}" → node ${node ? JSON.stringify((node.parent ? node.parent.label + ' › ' : '') + node.label) : 'NONE'} · answer ${got} · SQL ${truth}`);
        if (!(onStorey && got === truth)) bad.push(b.name + ' ' + s);
      }
      core.close();
    }
    if (!n4) vac++;
    ok('T4', n4 > 0 && !bad.length, `${n4 - bad.length} of ${n4} follow-ups land on the class-on-storey node with the SQL count${bad.length ? ' · bad: ' + bad.join(', ') : ''}`); }

  // T5: typing unfolds the tree — after every keystroke, open == root + ancestors of list 1's nodes; an empty box restores the saved set
  const t5 = async (CoreX) => { let n = 0; const bad = [];
    const { core } = await linked(CoreX, BS[0]); const root = core.mapRoot(), idx = core.treeIndex();
    const before = core.openSet();
    for (const word of ['sla', 'do', 'level 2']) {
      for (let i = 1; i <= word.length; i++) { const typed = word.slice(0, i), r = core.unfold(typed), l1 = core.narrow(typed) || [];
        const want = new Set([root]); l1.forEach(t => { const nd = idx.get(core.keyFor(t)); for (let p = nd && nd.parent; p; p = p.parent) want.add(p); });
        const got = core.openSet(); n++;
        const same = got.size === want.size && [...want].every(x => got.has(x));
        if (!same) bad.push(`"${typed}" open ${got.size} want ${want.size}`); }
      core.unfold(''); }
    const after = core.openSet(), restored = after.size === before.size && [...before].every(x => after.has(x));
    core.close(); return { n, bad, restored }; };
  { const r = await t5(Core); if (!r.n) vac++;
    ok('T5', r.n > 0 && !r.bad.length && r.restored, `${r.n - r.bad.length} of ${r.n} keystrokes: the open branches == the ancestors of list 1 · empty box restores the user's own set: ${r.restored}${r.bad.length ? ' · ' + r.bad.slice(0, 4).join(' | ') : ''}`); }

  // T6: offshoots of "how many doors" == the other list-2 terms with its key (recomputed here), and the `show` offshoot selects SQL-many doors
  { const h = hub(), rec = []; const b = BS[0]; const ep = h.ep(); fakeApp(ep, b); const orig = ep.onmessage; ep.onmessage = e => { rec.push(e.data); orig(e); };
    const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet }); await core.start(); await core.treeReady();
    const t = await core.ask('how many doors', 'typed'), node = core.treeIndex().get(t.key), off = core.offshoots(node, 'how many doors');
    const ctx = core.ctxNow(), want = core.flat().filter(x => x !== 'how many doors' && !ESC.has(x) && !FEAT.some(f => f.name.toLowerCase() === x.toLowerCase()) && core.keyFor(x, ctx) === t.key);
    const same = off.length === new Set(want).size && off.every(o => want.indexOf(o.q) >= 0);
    const show = off.find(o => o.offAct); rec.length = 0; if (show) await core.ask(show.q, 'from the map'); await new Promise(r => setTimeout(r, 30));
    const selN = (rec.find(m => m.type === 'select') || { guids: [] }).guids.length, truth = b.db.exec("SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%'")[0].values[0][0];
    if (!off.length) vac++;
    ok('T6', same && off.length > 0 && !!show && selN === truth, `offshoots of "how many doors" = ${JSON.stringify(off.map(o => o.q + (o.offAct ? ' [acts]' : '')))} == the ${new Set(want).size} other terms on that set · "${show && show.q}" selects ${selN} == SQL doors ${truth}`);
    core.close(); }

  // T7: the length tick is measured — nothing before a run; a reply 120 ms after `run` → stored, instant
  { const h = hub(), b = BS[0]; let clock = 1000; const ep = h.ep(); fakeApp(ep, b); const orig = ep.onmessage;
    ep.onmessage = e => { orig(e); if (e.data.type === 'run') setTimeout(() => { clock += 120; ep.postMessage({ type: 'asked', q: e.data.name, from: 'viewer', summary: 'ran' }); }, 5); };
    const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet, now: () => clock }); await core.start(); await core.treeReady();   // the tree index floods the port at load: wait for it, then poll (no fixed sleep)
    const f = FEAT[0].name, before = core.durOf(f); core.pickFeature(f, 'map');
    for (let i = 0; i < 400 && core.durOf(f) === null; i++) await new Promise(r => setTimeout(r, 5));
    const d = core.durOf(f), cls = Core.lenClass(d);
    ok('T7', before === null && Math.abs(d - 0.12) < 1e-6 && cls === 'instant' && Core.lenClass(null) === null && Core.lenClass(5) === 'seconds' && Core.lenClass(75) === 'minute',
      `"${f}": before any run ${before} · after a reply at +120 ms ${d} s → ${cls} · classes null/5 s/75 s → ${Core.lenClass(null)}/${Core.lenClass(5)}/${Core.lenClass(75)}`);
    core.close(); }

  // T8: every branch to depth 2 is a list-2 term; asking it opens THAT node and lists its own children
  { let n8 = 0; const bad = [];
    for (const b of BS) { const { core } = await linked(Core, b); const br = core.S.treeBranches || [], flat = new Set(core.flat());
      for (const nd of br) { n8++; const inL2 = flat.has(nd.label), t = await core.ask(nd.label, 'typed'), loc = t ? await core.locate(core.mapRoot(), t) : null;
        const kids = nd._kids || [], okKids = t && t.kind === 'branch' && t.kids === kids.length && (!kids.length || t.text.indexOf(kids[0].label) >= 0);
        if (!(inL2 && okKids && loc === nd && nd.open)) bad.push(`${b.name} "${nd.label}": inL2=${inL2} kind=${t && t.kind} kids=${t && t.kids}/${kids.length} located=${loc === nd} open=${!!nd.open}`); }
      core.close(); }
    bad.slice(0, 6).forEach(x => L('  §ONE_TREE_T8_BAD ' + x)); if (!n8) vac++;
    ok('T8', n8 > 0 && !bad.length, `${n8 - bad.length} of ${n8} branches (depth ≤ 2): a list-2 term, its answer lists its own children, the map opens it`); }

  // MUT3: unfold that leaves the old branches open → T5 must FAIL
  { const from = "walkGrown(root, function (n) { n.open = anc.has(n); n.cand = nodes.indexOf(n) >= 0; });", to = "walkGrown(root, function (n) { n.open = n.open || anc.has(n); n.cand = nodes.indexOf(n) >= 0; });";
    const src = CORE_SRC.replace(from, to);
    if (src === CORE_SRC) { vac++; ok('MUT3', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const r = await t5(loadCore(src)); ok('MUT3', r.bad.length > 0, `unfold keeps stale branches → T5 ${r.bad.length ? 'FAILS on ' + r.bad.length + ' keystrokes, e.g. ' + r.bad[0] : 'still passes: INCONCLUSIVE'}`); } }
  // MUT4: offshoots that ignore the key (same first word) → T6's equality must FAIL
  { const from = "if (keyFor(t, ctx) !== node.key) return; seen.add(t);", to = "if (t.split(' ')[0] !== String(q).split(' ')[0]) return; seen.add(t);";
    const src = CORE_SRC.replace(from, to);
    if (src === CORE_SRC) { vac++; ok('MUT4', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const { core } = await linked(loadCore(src), BS[0]); const t = await core.ask('how many doors', 'typed'), node = core.treeIndex().get(t.key), off = core.offshoots(node, 'how many doors');
      const ctx = core.ctxNow(), wrong = off.filter(o => core.keyFor(o.q, ctx) !== t.key); core.close();
      ok('MUT4', wrong.length > 0, `offshoots by first word → ${wrong.length} of ${off.length} are another set (e.g. "${wrong[0] && wrong[0].q}") — T6 would FAIL`); } }

  // MUT1: the verb in the key → T1 must FAIL
  { const from = "return 'set:' + JSON.stringify([pk(c.nouns), pk(c.storey), pk(c.disc), pk(c.mat)]);", to = "return 'set:' + JSON.stringify([d.kind, pk(c.nouns), pk(c.storey), pk(c.disc), pk(c.mat)]);";
    const src = CORE_SRC.replace(from, to);
    if (src === CORE_SRC) { vac++; ok('MUT1', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const { out, core } = await states(loadCore(src), BS[0]); const r = out[1][1]; core.close();
      ok('MUT1', r.t1[0] < r.t1[1], `verb in the key → T1 ${r.t1[0]} of ${r.t1[1]} on HHS after a question${r.t1[0] < r.t1[1] ? ' (FAILS as it must, e.g. "' + r.t1[2][0].t + '")' : ' — still passes: INCONCLUSIVE'}`); } }
  // MUT2: the core's own plural() names classes again → T1 or T2 must FAIL
  { const from = 'var noun = (D && D.noun) || plural;', to = 'var noun = plural;';
    const src = CORE_SRC.replace(from, to);
    if (src === CORE_SRC) { vac++; ok('MUT2', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const { out, core } = await states(loadCore(src), BS[0]); const r = out[0][1]; core.close();
      const broke = r.t1[0] < r.t1[1] || r.t2[0] < r.t2[1];
      ok('MUT2', broke, `two class wordings → T1 ${r.t1[0]} of ${r.t1[1]} · T2 ${r.t2[0]} of ${r.t2[1]} on HHS fresh${broke ? ' (FAILS as it must' + (r.t1[2][0] ? ', e.g. "' + r.t1[2][0].t + '"' : '') + ')' : ' — still passes: INCONCLUSIVE'}`); } }

  const verdict = vac ? 'INCONCLUSIVE (' + vac + ' vacuous / unapplied)' : fail ? 'FAIL' : 'PASS';
  L(`\nW-ONE-TREE ${verdict} ${pass}/${pass + fail}`);
  process.exitCode = verdict === 'PASS' ? 0 : 1; LOG.end(() => process.exit(process.exitCode));   // exit only after the log is flushed (a 50 ms timer once cut the log before its verdict line)
})().catch(e => { L('FAIL CRASH ' + (e && e.stack || e)); L('\nW-ONE-TREE FAIL crash'); setTimeout(() => process.exit(1), 50); });
