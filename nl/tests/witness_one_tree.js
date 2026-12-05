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
const TC_SRC = fs.readFileSync(path.join(ROOT, 'common/talk/talk_core.js'), 'utf8');   // §G18 (9)(c): setKey moved into talk_core.js, so MUT1 mutates THAT source
const loadTC = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, Math, String, Date, JSON, Object, Array, RegExp, Number }); return m.exports; };
const loadCore = (src, tcSrc) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: tcSrc ? loadTC(tcSrc) : require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, structuredClone }); return m.exports; };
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
let ESC = new Set();   // the core's own escape list (Core.ESC) — set once the core is loaded; never a second hand-kept copy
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
  ESC = new Set(Core.ESC);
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
  { const from = "walkGrown(root, function (n) { n.open = anc.has(n); n.cand = nodes.indexOf(n) >= 0; n.candPath = anc.has(n) || n.cand; });", to = "walkGrown(root, function (n) { n.open = n.open || anc.has(n); n.cand = nodes.indexOf(n) >= 0; n.candPath = anc.has(n) || n.cand; });";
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

  // ── G17 (1b-d′) + (1c) + (1d) ──
  const FEAT_C = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '', consequence: r.c || null, id: r.id }));
  // T9: every feature declares its reach; the index == the source (an independent read of panels.js + scene.js)
  const t9 = (feats) => { const logs = []; const h = hub(); fakeApp(h.ep(), BS[0]);
    Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: feats, helloMs: 2000, log: m => logs.push(m) });
    const gap = (logs.find(m => /consequence_gap/.test(m)) || ''); const m = /n=(\d+) of (\d+)/.exec(gap); return { gap: m ? +m[1] : -1, of: m ? +m[2] : -1, line: gap }; };
  { const src = fs.readFileSync(path.join(ROOT, 'viewer/panels.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'viewer/scene.js'), 'utf8');
    const decl = {}; for (const m of src.matchAll(/\{ id: '([A-Za-z0-9_-]+)', consequence: '(safe|changes|final)'/g)) decl['pill/' + m[1]] = m[2];
    for (const m of src.matchAll(/seq: (?:'((?:[^'\\]|\\.)*)'|"([^"]*)"), hkey: [^,]+, consequence: '(safe|changes|final)'/g)) decl['pill/key:' + (m[1] != null ? m[1].replace(/\\'/g, "'") : m[2])] = m[3];
    const mism = FEAT_C.filter(f => decl[f.id] !== f.consequence), r = t9(FEAT_C.map(({ id, ...f }) => f));
    const by = {}; FEAT_C.forEach(f => { by[f.consequence] = (by[f.consequence] || 0) + 1; });
    if (!FEAT_C.length) vac++;
    ok('T9', r.gap === 0 && r.of === FEAT_C.length && !mism.length && FEAT_C.every(f => ['safe', 'changes', 'final'].indexOf(f.consequence) >= 0),
      `${r.line} · classes ${JSON.stringify(by)} · index == source for ${FEAT_C.length - mism.length} of ${FEAT_C.length}${mism.length ? ' · differ: ' + mism.map(f => f.id).join(',') : ''}`);
    const r5 = t9(FEAT_C.map(({ id, ...f }, i) => i ? f : Object.assign({}, f, { consequence: null })));
    ok('MUT5', r5.gap === 1, `one feature without its class → ${r5.line} (T9 would FAIL)`); }

  // T10: the radial layout — every candidate placed, no overlap (with the centre box), radius grows with depth, answers left / actions right
  const t10 = async (CoreX) => { const out = []; const { core } = await linked(CoreX, BS[0]);
    for (const w of ['sla', 'do', 'level 2', 'nigh', '']) { core.unfold(w); const L = core.layout(core.mapRoot(), {});
      const cands = L.nodes.filter(n => n.cand), want = (core.narrow(w) || []).map(t => core.treeIndex().get(core.keyFor(t))).filter(Boolean);
      const grow = L.R.slice(1).every((r, i, a) => !i || r > a[i - 1]);
      const sides = L.nodes.every(n => n.side === 'act' ? n.x >= 0 : n.x + n.w <= 0);
      out.push({ w, n: L.nodes.length, overlaps: L.overlaps, grow, sides, placed: new Set(want).size === cands.length, cands: cands.length, R: L.R.slice(1).map(Math.round) }); }
    core.close(); return out; };
  { const r = await t10(Core); r.forEach(x => L(`  §ONE_TREE_T10 "${x.w}" nodes=${x.n} cands=${x.cands} overlaps=${x.overlaps} radii=${x.R.join('/')} grows=${x.grow} sides=${x.sides} all_cands_placed=${x.placed}`));
    if (!r.length) vac++;
    ok('T10', r.length > 0 && r.every(x => x.overlaps === 0 && x.grow && x.sides && x.placed), `${r.filter(x => x.overlaps === 0 && x.grow && x.sides && x.placed).length} of ${r.length} typed states lay out cleanly around the box`);
    const src = CORE_SRC.replace('R[d] = Math.max(base, need);', 'R[d] = R0;').replace('for (var d3 = 2; d3 <= maxD; d3++) R[d3] = Math.max(R[d3], R[d3 - 1] + W + GX);', '');
    if (src === CORE_SRC) { vac++; ok('MUT6', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const m = await t10(loadCore(src)); const broke = m.some(x => !(x.overlaps === 0 && x.grow && x.sides && x.placed)); ok('MUT6', broke, `every ring at one radius → T10 ${broke ? 'FAILS (' + m.filter(x => !x.grow || x.overlaps).map(x => '"' + x.w + '" grows=' + x.grow + ' overlaps=' + x.overlaps).join(', ') + ')' : 'still passes: INCONCLUSIVE'}`); } }

  // T11: glow — touched = doors on Level 2 (independent SQL); lit = exactly the open nodes whose set holds them, with the right shares; ancestors on the path
  const t11 = async (CoreX) => { const b = BS[0], { core } = await linked(CoreX, b);
    const T = b.db.exec("SELECT guid FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%' AND storey = 'Level 2'")[0].values.map(v => String(v[0]));
    const allDoors = b.db.exec("SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%'")[0].values[0][0];
    core.unfold('doors'); const lit = await core.glow(T, null), byLab = n => (n.parent ? n.parent.label + ' › ' : '') + n.label;
    const L2 = lit.find(x => !x.path && x.node.parent && x.node.parent.label === 'Level 2'), L1 = lit.find(x => !x.path && x.node.parent && x.node.parent.label === 'Level 1');
    const ET = lit.find(x => !x.path && x.node.parent && x.node.parent.label === 'Element types');
    const paths = lit.filter(x => x.path).map(x => x.node.label);
    core.close(); return { T: T.length, allDoors, lit: lit.filter(x => !x.path).map(x => byLab(x.node) + ' ' + x.hit + '/' + x.of), paths, L2, L1, ET }; };
  { const r = await t11(Core);
    const okL2 = r.L2 && r.L2.hit === r.T && r.L2.of === r.T, okET = r.ET && r.ET.hit === r.T && r.ET.of === r.allDoors, okL1 = !r.L1, okP = r.paths.indexOf('Level 2') >= 0 && r.paths.indexOf('Storeys') >= 0;
    if (!r.T) vac++;
    ok('T11', okL2 && okET && okL1 && okP, `touched ${r.T} doors on Level 2 (SQL) → lit ${JSON.stringify(r.lit)} · path ${JSON.stringify(r.paths)} · Level 1 doors dark: ${okL1} · share on Element types›Door ${r.ET ? r.ET.hit + '/' + r.ET.of : 'none'} (SQL doors ${r.allDoors})`);
    const src = CORE_SRC.replace('if (n._guids.has(g)) hit++;', 'if (n.label) hit++;');
    if (src === CORE_SRC) { vac++; ok('MUT7', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const m = await t11(loadCore(src)); const broke = !!m.L1 || !(m.L2 && m.L2.hit === m.T); ok('MUT7', broke, `glow by label, not by set → ${broke ? 'Level 1 doors lit: ' + !!m.L1 + ' (T11 FAILS)' : 'still passes: INCONCLUSIVE'}`); } }

  // T12 + T13: a feature run → its footprint = the DATA ops it wrote (a VIEW_FILTER is ignored), read from the op log by id; offshoot glow = its answer's set
  { const b = BS[0], h = hub(), ep = h.ep(); fakeApp(ep, b); const orig = ep.onmessage;
    const pick3 = b.db.exec("SELECT guid FROM elements_meta WHERE LOWER(ifc_class) LIKE '%slab%' ORDER BY guid LIMIT 3")[0].values.map(v => String(v[0]));
    const viewAll = b.db.exec("SELECT guid FROM elements_meta LIMIT 500")[0].values.map(v => String(v[0]));
    ep.onmessage = e => { orig(e); if (e.data.type === 'run') setTimeout(() => {
      b.db.run('CREATE TABLE IF NOT EXISTS kernel_ops (id INTEGER PRIMARY KEY, timestamp INTEGER, op_type TEXT, parameters TEXT, input_guids TEXT, output_guid TEXT, undone INTEGER DEFAULT 0)');
      b.db.run("INSERT INTO kernel_ops (timestamp, op_type, parameters, input_guids) VALUES (?, 'GRID_MOVE', '{}', ?)", [Date.now() - 60000, JSON.stringify(viewAll.slice(0, 7))]);   // an OLDER op (before the click): must stay out
      b.db.run("INSERT INTO kernel_ops (timestamp, op_type, parameters, input_guids) VALUES (?, 'VIEW_FILTER', '{}', ?)", [Date.now(), JSON.stringify(viewAll)]);
      b.db.run("INSERT INTO kernel_ops (timestamp, op_type, parameters, input_guids) VALUES (?, 'GRID_MOVE', '{}', ?)", [Date.now(), JSON.stringify(pick3)]);
      ep.postMessage({ type: 'asked', q: e.data.name, from: 'viewer', summary: 'ran' }); }, 5); };
    const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet }); await core.start(); await core.treeReady();
    const f = FEAT[1].name; core.pickFeature(f, 'map'); for (let i = 0; i < 400 && !core.footprintOf(f); i++) await new Promise(r => setTimeout(r, 5));
    const fp = core.footprintOf(f), cnt = core.footCounts()[f];
    ok('T12', !!fp && fp.viewOps === 1 && fp.dataOps === 1 && fp.guids.length === 3 && pick3.every(g => fp.guids.indexOf(g) >= 0), `"${f}" footprint: data ops ${fp && fp.dataOps}, view ops ${fp && fp.viewOps} (ignored), elements ${fp && fp.guids.length} == the GRID_MOVE's 3 (not the VIEW_FILTER's ${viewAll.length}, not the 7 of an op older than the click)`);
    const t = await core.ask('how many slabs', 'typed'), node = core.treeIndex().get(t.key), off = core.offshoots(node, 'how many slabs').find(o => o.offAct);
    core.unfold('slabs'); const g = off ? await core.glowFor(off, node) : [], self = g.find(x => x.node === node);
    const slabs = b.db.exec("SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%slab%'")[0].values[0][0];
    ok('T13', !!cnt && cnt.n === 3 && !!self && self.hit === slabs && self.share === 1, `stored per device: touches ${cnt && cnt.n} · offshoot "${off && off.q}" glows its answer before it runs: ${self ? self.hit + '/' + self.of : 'none'} (SQL slabs ${slabs})`);
    b.db.run('DROP TABLE IF EXISTS kernel_ops'); core.close(); }

  // T14: after a question, a map item is still found by typing its own words (the conversation's phrases never hide it — found by the page probe, 2026-12-05)
  { const { core } = await linked(Core, BS[0]); await core.ask('how many slabs', 'typed'); const l1 = core.narrow('sla') || [];
    const want = BS[0].db.exec("SELECT storey FROM elements_meta WHERE LOWER(ifc_class) LIKE '%slab%' AND storey IS NOT NULL AND LOWER(storey) <> 'unknown' GROUP BY 1 ORDER BY 1")[0].values.map(v => 'slabs on ' + v[0]);
    const all = core.flat(), missing = want.filter(t => all.indexOf(t) < 0); core.close();
    ok('T14', want.length > 0 && !missing.length, `after "how many slabs": ${want.length - missing.length} of ${want.length} "slabs on <storey>" items still in list 2 · typing "sla" offers ${JSON.stringify(l1)}${missing.length ? ' · missing ' + JSON.stringify(missing) : ''}`); }

  // T17 (2026-12-05): the app could NOT run a feature (asked{error}) → the conversation says so (a refusal), never "done", and nothing is measured
  const t17 = async (CoreX) => { const h = hub(), ep = h.ep(); fakeApp(ep, BS[0]); const orig = ep.onmessage;
    ep.onmessage = e => { orig(e); if (e.data.type === 'run') setTimeout(() => ep.postMessage({ type: 'asked', q: e.data.name, error: 'no such feature', from: 'viewer' }), 5); };
    const core = CoreX.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet }); await core.start(); await core.treeReady();
    const f = FEAT[2].name, n0 = core.S.log.length; core.pickFeature(f, 'map');
    for (let i = 0; i < 400 && core.S.log.length < n0 + 2; i++) await new Promise(r => setTimeout(r, 5));
    const last = core.S.log[core.S.log.length - 1], r = { kind: last && last.kind, text: last && last.text, dur: core.durOf(f), foot: core.footprintOf(f) }; core.close(); return r; };
  { const r = await t17(Core);
    ok('T17', r.kind === 'refusal' && /could not run/.test(r.text) && r.dur === null && !r.foot, `asked{error} → ${r.kind}: "${r.text}" · time measured: ${r.dur} · footprint: ${!!r.foot}`);
    const src = CORE_SRC.replace("if (m.type === 'asked' && typeof m.q === 'string' && m.error) {", "if (false) {");
    if (src === CORE_SRC) { vac++; ok('MUT8', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const m = await t17(loadCore(src)); ok('MUT8', m.kind !== 'refusal', `error ignored → the turn is "${m.kind}: ${m.text}" (T17 FAILS as it must)`); } }

  // T18 (G17 (6) routing): the viewer answers first, then an ERP says hello → the tab stays on the viewer, and every message it sends is addressed to:'viewer'
  { const h = hub(), seen = []; fakeApp(h.ep(), BS[0]); const erp = h.ep();
    erp.onmessage = e => { const m = e.data; seen.push(m); if (m.type === 'hello') setTimeout(() => erp.postMessage({ type: 'hello-back', from: 'erp', app: 'erp', building: 'GardenWorld', elements: 467 }), 30); };
    const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet }); await core.start(); await core.treeReady();
    await new Promise(r => setTimeout(r, 80)); const t = await core.ask('how many doors', 'typed');
    const sent = seen.filter(m => m.from === 'nl' && m.type !== 'hello'), unaddressed = sent.filter(m => m.to !== 'viewer');
    ok('T18', core.S.app === 'viewer' && core.S.building === BS[0].name && sent.length > 0 && !unaddressed.length && t && /133/.test(t.summary || ''),
      `after an ERP hello-back: linked to ${core.S.app} / ${core.S.building} · ${sent.length} messages sent, ${unaddressed.length} not addressed to the viewer · "how many doors" → ${t && t.summary}`);
    core.close();
    const src = CORE_SRC.replace("if (m.type !== 'hello' && S.app && S.source === 'port' && !m.to) m.to = S.app;", '');
    if (src === CORE_SRC) { vac++; ok('MUT9', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const h2 = hub(), seen2 = []; fakeApp(h2.ep(), BS[0]); const e2 = h2.ep(); e2.onmessage = e => seen2.push(e.data);
      const c2 = loadCore(src).create({ D, MV, HG, HGuid, PT, channel: h2.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet }); await c2.start(); await c2.treeReady();
      const un = seen2.filter(m => m.from === 'nl' && m.type !== 'hello' && m.to !== 'viewer').length; c2.close();
      ok('MUT9', un > 0, `messages not addressed → ${un} unaddressed (T18 FAILS as it must)`); } }

  // T19 (2026-12-05): after an answer the tree folds to the answer's path, so it fits a 930x758 pane at the 0.55 zoom floor (the film take saw 42 of 42 nodes off-screen)
  const t19 = async (CoreX) => { const { core } = await linked(CoreX, BS[0]); const out = [];
    for (const q of ['how many slabs', 'model health', 'how many doors on level 2', 'Night']) {
      const t = q === 'Night' ? core.pickFeature('Night', 'typed') : await core.ask(q, 'typed'); const here = await core.locate(core.mapRoot(), t);
      if (t && t.kind === 'answer' && here) here._off = core.offshoots(here, q);
      const L = core.layout(core.mapRoot(), { here }), reachX = Math.max(-L.bbox.x0, L.bbox.x1) + 28, reachY = Math.max(-L.bbox.y0, L.bbox.y1) + 28;
      const crumbs = L.nodes.filter(n => n._crumb).map(n => n._crumb + ' \u203a ' + n.label);
      out.push({ q, nodes: L.nodes.length, overlaps: L.overlaps, need: +Math.max(reachX / 465, reachY / 379).toFixed(3), crumbs }); }
    core.close(); return out; };
  { const r = await t19(Core); r.forEach(x => L(`  §ONE_TREE_T19 "${x.q}" nodes=${x.nodes} overlaps=${x.overlaps} needs scale ≤ ${(1 / x.need).toFixed(2)} (fits at ≥0.55: ${1 / x.need >= 0.55})`));
    const deep = r.find(x => /level 2/.test(x.q)); L('  §ONE_TREE_T19 breadcrumb on the deep answer: ' + JSON.stringify(deep && deep.crumbs));
    ok('T19', r.length === 4 && r.every(x => x.overlaps === 0 && 1 / x.need >= 0.55) && !!deep && deep.crumbs.length === 1, `${r.filter(x => x.overlaps === 0 && 1 / x.need >= 0.55).length} of ${r.length} answers fit the pane at or above the zoom floor (${r.map(x => x.nodes).join('/')} nodes)`);
    const src = CORE_SRC.replace('S.focus = new Set([hit]); for (var fp = hit.parent; fp; fp = fp.parent) S.focus.add(fp);', '');
    if (src === CORE_SRC) { vac++; ok('MUT10', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const m = await t19(loadCore(src)); const broke = m.some(x => 1 / x.need < 0.55); ok('MUT10', broke, `no fold after an answer → ${m.map(x => x.nodes + ' nodes, scale ' + (1 / x.need).toFixed(2)).join(' · ')} (T19 FAILS as it must)`); } }

  // T20 ("Help me", owner 2026-12-05): a term always offered; asking it sends `help` to the linked app; voice snaps to it
  const t20 = async (CoreX) => { const h = hub(), seen = []; fakeApp(h.ep(), BS[0]); const spy = h.ep(); spy.onmessage = e => seen.push(e.data);
    const core = CoreX.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet }); await core.start(); await core.treeReady();
    const inL2 = core.flat().indexOf('help me') >= 0, sn = core.snap('help me'), t = await core.ask('help me', 'voice'); await new Promise(r => setTimeout(r, 30));
    const sent = seen.filter(m => m.type === 'help' && m.from === 'nl'); core.close(); return { inL2, sn, kind: t && t.kind, sent }; };
  { const r = await t20(Core);
    ok('T20', r.inL2 && r.sn === 'help me' && r.kind === 'info' && r.sent.length === 1 && r.sent[0].to === 'viewer', `"help me" in list 2: ${r.inL2} · snap → ${JSON.stringify(r.sn)} · turn ${r.kind} · help sent ${r.sent.length}x to ${r.sent[0] && r.sent[0].to}`);
    const src = CORE_SRC.replace("concat(['help me', 'type it']", "concat(['type it']");   // G18 (7) widened the list; §G18 (9)(b) builds ESC from talk_core.js KEYS + the NL's own two — the mutant still removes only 'help me'
    if (src === CORE_SRC) { vac++; ok('MUT11', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const m = await t20(loadCore(src)); ok('MUT11', !m.inL2 || m.sn !== 'help me', `"help me" not a term → in list 2 ${m.inL2}, snap ${JSON.stringify(m.sn)} (T20 FAILS as it must)`); } }

  // T21 (G17, the Part 2 film's ch. 6): the linked viewer closes (`bye`) → the tab relinks to the app that answers next (the ERP)
  const t21 = async (CoreX) => { const h = hub(), vEp = h.ep(); fakeApp(vEp, BS[0]); const erp = h.ep(); let erpOn = false;
    erp.onmessage = e => { const m = e.data; if (!erpOn) return;
      if (m.type === 'hello') erp.postMessage({ type: 'hello-back', from: 'erp', app: 'erp', building: 'GardenWorld', elements: 1, stamp: 's1' });
      if (m.type === 'menu') erp.postMessage({ type: 'menu-result', id: m.id, tree: [{ id: 1, name: 'Sales Order', action: 'W', windowId: 143, children: [] }], clientId: 11, procs: [], from: 'erp' });
      if (m.type === 'query') erp.postMessage({ type: 'result', id: m.id, error: 'no such table', from: 'erp' }); };
    const core = CoreX.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: quiet }); await core.start(); await core.treeReady();
    const before = core.S.app; erpOn = true; vEp.onmessage = null; vEp.postMessage({ type: 'bye', app: 'viewer', from: 'viewer' });
    for (let i = 0; i < 400 && core.S.app !== 'erp'; i++) await new Promise(r => setTimeout(r, 5));
    const after = core.S.app, bld = core.S.building; core.close(); return { before, after, bld }; };
  { const r = await t21(Core);
    ok('T21', r.before === 'viewer' && r.after === 'erp' && r.bld === 'GardenWorld', `linked ${r.before} → the viewer says bye → linked ${r.after} (${r.bld})`);
    const src = CORE_SRC.replace("if (m.type === 'bye' && m.app && m.app === S.app && S.source === 'port') {", "if (false) {");
    if (src === CORE_SRC) { vac++; ok('MUT12', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const m = await t21(loadCore(src)); ok('MUT12', m.after !== 'erp', `bye ignored → still ${m.after} (T21 FAILS as it must)`); } }

  // MUT1: the verb in the key → T1 must FAIL
  { const from = "return 'set:' + JSON.stringify([pk(c.nouns), pk(c.storey), pk(c.disc), pk(c.mat)]);", to = "return 'set:' + JSON.stringify([d.kind, pk(c.nouns), pk(c.storey), pk(c.disc), pk(c.mat)]);";
    const src = TC_SRC.replace(from, to);
    if (src === TC_SRC) { vac++; ok('MUT1', false, 'mutation did not apply — INCONCLUSIVE'); }
    else { const { out, core } = await states(loadCore(CORE_SRC, src), BS[0]); const r = out[1][1]; core.close();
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
