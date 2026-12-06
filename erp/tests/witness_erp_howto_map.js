// ⚠ DO NOT REMOVE — WITNESS W-ERP-HOWTO-MAP (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(a) BUILD SPEC = §G18 (4c) + the ERP bands). READ erp/tests/witness_erp_howto_map.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "the ERP How To box carries the NL map's useful parts with NO second implementation" — list 1 narrows by the ONE rule (common/talk/talk_core.js, moved
//   verbatim out of nl/nl_core.js), only over the role's menu + the how-tos it may see, and is a subset of what the voice accepts; the answer lights exactly ONE row of the legacy menu tree;
//   the chips are the card's own links; the bands are the SAME record counts the NL ERP tree computes (nl/nl_erp.js over the same db), on the same log hue.
// RUN: node erp/tests/witness_erp_howto_map.js   (node, no browser; the REAL pieces: erp/ad_seed.db (sql.js) · erp/ad_parser.js getMenuTree + erp/idmp_session.js buildContext/scopeMenu for
//   user 101 (GardenAdmin, client 11), as the page runs them · erp/ad_ctxhelp_overlay.js ensure (the page's boot overlay) + erp/ctx_help.js howto (the how-to rows) · nl/nl_erp.js · common/talk/talk_core.js · erp/howto_talk.js's pure parts + facade)
//   M1 "sal" → only terms with a word STARTING "sal", ≤ 8, each a role leaf or a gated how-to title, the list not empty
//   M2 list 1 ⊆ the facade's list 2 for 6 inputs
//   M3 every window of the role (X of N): its glow = exactly the FIRST menu leaf opening it (the witness's own walk of the tree); every process leaf likewise; a card with no link → none
//   M4 the chips: labels == the card's actions in order; a chip tap (the facade's ask of its phrase) runs THAT link once
//   M5 bands: every window leaf's count == independent SQL (first-tab table, client 11's rows), hue == bandHue(count, the largest); every other leaf an action (outlined)
//   M6 narrowTerms == the PRE-MOVE nl_core.js narrow() body (frozen below from origin/main 582f2b14 nl/nl_core.js:556-563) on 12 inputs over the role's terms + the viewer's feature names
//   RED CONTROLS (source mutants, each must make its check FAIL, else the verdict is INCONCLUSIVE): MUT1 talk_core matches anywhere in a word → M1 · MUT3 glow by the MENU id instead of the window id → M3
//     (the spec's 'by window NAME' mutant cannot fail here: measured 0 windows on ≥ 2 leaves and no shared names for GardenAdmin) · MUT5 counts without the client filter → M5
//   M7 cardOf READS the page's last answer (a typed #n is asked once, spoken from the page's own result) · M8 the asked item is the main one (glow + sentence) · M9 "what can I say" = the choices of now
//   MUT7 a cardOf that asks again → M7 · MUT8 the glow ignores the question → M8   (§G18 (9)(a) follow-up, the ERP film v4 findings)
// VERDICT: §W-ERP-HOWTO-MAP checks=<n> fail=<f> red=<k>/5 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const LOG = path.join(__dirname, 'witness_erp_howto_map.log'), out = []; const L = m => { out.push(m); console.log(m); };
let pass = 0, fail = 0; const ok = (id, c, m) => { if (c) pass++; else fail++; L((c ? 'PASS ' : 'FAIL ') + id + ' ' + m); return !!c; };
global.window = global; const keep = console.log; const quietly = fn => { console.log = () => {}; try { return fn(); } finally { console.log = keep; } };
const ADP = quietly(() => require(path.join(ROOT, 'erp/ad_parser.js'))); quietly(() => require(path.join(ROOT, 'erp/ad_access.js')));
const SES = quietly(() => require(path.join(ROOT, 'erp/idmp_session.js'))), CH = require(path.join(ROOT, 'erp/ctx_help.js'));
const loadSrc = (src, name) => { const p = path.join(os.tmpdir(), 'w_ehm_' + process.pid + '_' + name); fs.writeFileSync(p, src); delete require.cache[p]; const m = require(p); fs.unlinkSync(p); return m; };
const SRC = { tc: fs.readFileSync(path.join(ROOT, 'common/talk/talk_core.js'), 'utf8'), ht: fs.readFileSync(path.join(ROOT, 'erp/howto_talk.js'), 'utf8'), erp: fs.readFileSync(path.join(ROOT, 'nl/nl_erp.js'), 'utf8') };
const TC0 = require(path.join(ROOT, 'common/talk/talk_core.js')), HT0 = require(path.join(ROOT, 'erp/howto_talk.js')), E0 = require(path.join(ROOT, 'nl/nl_erp.js'));
// M6's reference: the narrow() body as it was in nl_core.js before the move (frozen; flat(groups) replaced by the term array)
function oldNarrow(text, terms) {
  var p = String(text).toLowerCase().replace(/[?.!,;:'"]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return null;
  return terms.filter(function (t) {
    var ws = t.toLowerCase().split(/\s+/), lw = p[p.length - 1];
    return p.slice(0, -1).every(function (w) { return ws.some(function (x) { return x === w || x.indexOf(w) === 0; }); }) && ws.some(function (x) { return x.indexOf(lw) === 0; });
  }).slice(0, 9);
}
const isFolder = n => !!(n.isSummary || (n.children && n.children.length));
const leavesOf = tree => { const o = []; (function w(ns) { ns.forEach(n => isFolder(n) ? w(n.children) : o.push(n)); })(tree); return o; };

(async () => {
  const SQL = await initSqlJs(), dbf = fs.existsSync(path.join(ROOT, 'erp/ad_seed.db')) && fs.statSync(path.join(ROOT, 'erp/ad_seed.db')).size > 4096 ? path.join(ROOT, 'erp/ad_seed.db') : path.join(os.homedir(), 'bim-ootb/erp/ad_seed.db');
  const db = new SQL.Database(fs.readFileSync(dbf)); quietly(() => require(path.join(ROOT, 'erp/ad_ctxhelp_overlay.js')).ensure(db));   // the page's own boot overlay: legacy's context-help tables + rows (the how-tos)
  const q = (sql, p) => { const st = db.prepare(sql); st.bind(p || []); const o = []; while (st.step()) o.push(st.get()); st.free(); return o; };   // the witness's OWN reads
  const qObj = sql => { const st = db.prepare(sql), o = []; while (st.step()) o.push(st.getAsObject()); st.free(); return o; };                 // the page's _sqlRows shape, for CtxHelp
  const ses = quietly(() => SES.buildContext(db, 101, {})), sc = quietly(() => SES.scopeMenu(ADP.getMenuTree(db), ses.winSet, ses.procSet, ses.formSet, ses.leafSets));
  const CID = ses.client ? ses.client.id : null, tree = sc.tree, leaves = leavesOf(tree);
  const on = { windows: [...new Set(leaves.filter(l => l.action === 'W' && l.windowId).map(l => Number(l.windowId)))], processes: [...new Set(leaves.filter(l => (l.action === 'P' || l.action === 'R') && l.processId).map(l => Number(l.processId)))] };
  const rows = CH.howto(qObj, 'en_US', { client: CID, org: 0 });
  L(`§W-ERP-HOWTO-MAP setup db=${path.relative(os.homedir(), dbf)} user=101 client=${CID} role=${ses.role && ses.role.name} leaves=${leaves.length} windows=${on.windows.length} processes=${on.processes.length} howtoRows=${rows.length}`);
  // the page's list-1 items: the menu rows (first of a name) + the gated how-to titles
  const leafItems = (() => { const seen = {}, o = []; leaves.forEach(l => { const t = String(l.name || '').trim(), k = t.toLowerCase(); if (t && !seen[k]) { seen[k] = 1; o.push({ t, menuId: Number(l.id) }); } }); return o; })();
  const titles = HT0.howtoTitles(rows, on), items = leafItems.concat(titles.map(t => ({ t, howto: true })));
  // the witness's own gate for how-tos (any window / process on the menu)
  const wantTitles = new Set(rows.filter(r => (r.windows || []).some(w => on.windows.includes(w)) || (r.processes || []).some(p => on.processes.includes(p))).map(r => String(r.name).trim().toLowerCase()));
  const leafNames = new Set(leafItems.map(x => x.t.toLowerCase()));

  // ── M1 ──
  function judgeM1(HT, TC, frag) {
    const r = HT.listOf(frag, items, TC) || [], bad = r.filter(x => !x.t.toLowerCase().split(/\s+/).some(w => w.indexOf(frag) === 0)), outside = r.filter(x => !(leafNames.has(x.t.toLowerCase()) || wantTitles.has(x.t.toLowerCase())));
    return { r, bad: bad.length, good: r.length > 0 && r.length <= 8 && !bad.length && !outside.length, why: `${r.length} listed${bad.length ? ', no word starts "' + frag + '": ' + bad.slice(0, 2).map(x => x.t).join(' | ') : ''}${outside.length ? ', outside the role: ' + outside[0].t : ''}` };
  }
  { const j = judgeM1(HT0, TC0, 'sal'); ok('M1', j.good, `"sal" → ${j.why}: ${j.r.map(x => x.t + (x.howto ? ' (how-to)' : '')).join(' · ')}`); }
  ok('M1b', titles.length > 0 && titles.every(t => wantTitles.has(t.toLowerCase())) && [...wantTitles].every(t => titles.some(x => x.toLowerCase() === t)), `gated how-to titles = the witness's own gate: ${titles.length} of ${rows.length} rows (${titles.slice(0, 3).join(' · ')})`);

  // ── M2 ──
  const F = HT0.facade({ leaves: () => leafItems.map(x => x.t), titles: () => titles, howtoAsk: () => ({ card: null, actions: [] }) }), l2 = new Set(F.flat().map(t => t.toLowerCase()));
  const INPUTS = ['sal', 'sales or', 'bus', 'how', 'inv', 'pro'], m2 = INPUTS.map(i => { const r = HT0.listOf(i, items, TC0) || []; return { i, n: r.length, miss: r.filter(x => !l2.has(x.t.toLowerCase())) }; });
  ok('M2', m2.every(x => !x.miss.length) && m2.some(x => x.n), `list 1 ⊆ list 2 (${l2.size} terms): ` + m2.map(x => `"${x.i}" ${x.n - x.miss.length}/${x.n}`).join(' · '));

  // ── M3 ──
  function judgeM3(HT) {
    let n = 0, good = 0, bad = [];
    on.windows.forEach(w => { n++; const want = Number(leaves.find(l => l.action === 'W' && Number(l.windowId) === w).id), g = HT.glowTarget([{ kind: 'win', id: w }, { kind: 'new', id: w }], tree); if (g.menuId === want && g.for === 'window:' + w) good++; else bad.push(`window ${w}: got ${g.menuId} want ${want}`); });
    on.processes.forEach(p => { n++; const want = Number(leaves.find(l => (l.action === 'P' || l.action === 'R') && Number(l.processId) === p).id), g = HT.glowTarget([{ kind: 'proc', id: p }], tree); if (g.menuId === want) good++; else bad.push(`process ${p}: got ${g.menuId} want ${want}`); });
    const none = HT.glowTarget([], tree); if (none.menuId === null && none.for === 'none') good++; else bad.push('no-link card glowed ' + none.menuId); n++;
    return { n, good, bad };
  }
  { const j = judgeM3(HT0); ok('M3', j.good === j.n, `${j.good} of ${j.n} (every window + process of the role + the no-link card) light the first leaf${j.bad.length ? ': ' + j.bad.slice(0, 3).join('; ') : ''}`); }
  const multi = on.windows.filter(w => leaves.filter(l => l.action === 'W' && Number(l.windowId) === w).length > 1);
  L(`§W-ERP-HOWTO-MAP windows on ≥ 2 leaves: ${multi.length}${multi.length ? ' (e.g. ' + multi.slice(0, 3).join(', ') + ')' : ''}`);

  // ── M4 ──
  { const ran = [], acts = [['win', 143, 'Sales Order'], ['new', 143, 'Sales Order'], ['proc', 200, 'Create Sales Orders from Expense']].map(([k, id, nm]) => ({ p: (k === 'new' ? 'new ' : k === 'proc' ? 'run ' : 'open ') + nm, kind: k, id, name: nm, run: () => { ran.push(k + ':' + id); return true; } }));
    const F4 = HT0.facade({ leaves: () => [], howtoAsk: () => ({ card: { window: { id: 143, name: 'Sales Order' } }, actions: acts }) });
    await F4.ask('Sales Order'); const labels = acts.map(HT0.chipLabel);
    await F4.ask(acts[1].p); const after1 = ran.slice(); await F4.ask(acts[2].p);
    ok('M4', JSON.stringify(labels) === JSON.stringify(['Open Sales Order', 'New Sales Order', 'Run Create Sales Orders from Expense']) && JSON.stringify(after1) === '["new:143"]' && JSON.stringify(ran) === '["new:143","proc:200"]',
      `chips ${JSON.stringify(labels)} · tap "New Sales Order" ran ${JSON.stringify(after1)} · then "Run …" ran ${JSON.stringify(ran)}`);
    const adoptSame = F4.adopt(acts), adoptNew = F4.adopt(acts.slice(0, 1));
    ok('M4b', adoptSame === false && adoptNew === true && JSON.stringify(F4.choicesNow()) === '["open Sales Order"]', `a typed card is adopted only when its actions differ: same → ${adoptSame}, different → ${adoptNew}, choices now ${JSON.stringify(F4.choicesNow())}`);
  }

  // ── M5 ── the page's code path: NLErp readDict → countTables → countBatches(client) → build → bandsOf
  function bandsVia(E, TC) { const exec = s => db.exec(s), dict = E.readDict(exec), counts = {}; E.countBatches(E.countTables(dict), CID).forEach(s => { const r = exec(s); (r[0] ? r[0].values : []).forEach(x => { counts[String(x[0]).toLowerCase()] = Number(x[1]); }); });
    return HT0.bandsOf(E.build({ menu: { tree, clientId: CID }, dict, counts }), TC); }
  const firstTab = w => { const r = q("SELECT t.TableName FROM AD_Tab tb JOIN AD_Table t ON t.AD_Table_ID = tb.AD_Table_ID WHERE tb.AD_Window_ID = ? AND tb.IsActive = 'Y' ORDER BY tb.SeqNo, tb.AD_Tab_ID LIMIT 1", [w]); return r.length ? String(r[0][0]).toLowerCase() : null; };
  const rowsFor = t => { try { return q('SELECT COUNT(*) FROM ' + t + ' WHERE AD_Client_ID = ' + Number(CID))[0][0]; } catch (e) { return null; } };
  function judgeM5(B) {
    const wl = leaves.filter(l => l.action === 'W' && l.windowId != null), truth = wl.map(l => { const t = firstTab(Number(l.windowId)); return t ? rowsFor(t) : null; }), max = Math.max(1, ...truth.filter(x => x != null));
    let good = 0, bad = [], counted = 0;
    wl.forEach((l, i) => { const b = B.get(Number(l.id)), want = truth[i], hue = want == null ? null : TC0.bandHue(want, max); if (want != null) counted++;
      if (b && b.kind === 'window' && b.n === want && b.hue === hue) good++; else bad.push(`${l.name}: n=${b && b.n} want ${want}, hue ${b && b.hue} want ${hue}`); });
    const others = leaves.filter(l => !(l.action === 'W' && l.windowId != null)), actOk = others.filter(l => { const b = B.get(Number(l.id)); return b && b.act; }).length;
    return { n: wl.length, good, bad, counted, max, others: others.length, actOk };
  }
  { const j = judgeM5(bandsVia(E0, TC0)); ok('M5', j.n > 0 && j.good === j.n && j.counted > 0 && j.actOk === j.others, `${j.good} of ${j.n} window leaves: count == SQL on the first tab's table for client ${CID} (${j.counted} with data, the largest ${j.max}) and hue == bandHue · ${j.actOk} of ${j.others} other leaves outlined${j.bad.length ? ' — ' + j.bad.slice(0, 3).join('; ') : ''}`); }

  // ── M6 ──
  const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => r.n);
  const terms6 = leafItems.map(x => x.t).concat(titles, FEAT, HT0.KEYS), IN6 = ['sal', 'sales order', 'how many', 'sh', 'clash m', 'new b', 'Menu', 'start', 'pro?', 'x', '', 'business partner gr'];
  const diff = IN6.filter(i => JSON.stringify(TC0.narrowTerms(i, terms6, 9)) !== JSON.stringify(oldNarrow(i, terms6)));
  ok('M6', !diff.length, `narrowTerms == the pre-move narrow() on ${IN6.length} inputs over ${terms6.length} terms${diff.length ? ' — differs on ' + JSON.stringify(diff) : ''}`);

  // ── M7–M9: the film-v4 findings (§G18 (9)(a) follow-up) ──
  function judgeM7(HT) {
    const res = [], page = { asks: 0, last: null, ask(q) { this.asks++; const n = String(q).replace(/^#/, ''); const r = { doc: n === '1' ? { number: '1', none: true, hits: [] } : n === '2' ? { number: '2', hits: [{}], opened: { win: 1, pk: 2 } } : n === '3' ? { number: '3', hits: [{}, {}] } : { number: '', usage: true, hits: [] }, hits: [] }; this.last = { q: String(q), r }; return r; } };
    const F7 = HT.facade({ leaves: () => [], howtoAsk: () => ({ card: null, actions: [] }), cardOf: q => HT.lastAnswer(page, q) });
    ['#1', '#2', '#3', '#'].forEach(q => { page.ask(q); res.push(F7.typed(q, { listening: true, speaker: true }).text); });
    const want = ['No document 1.', 'Document 2: opened.', 'Several documents numbered 3: pick one on the screen.', 'Type a document number.'];
    return { good: page.asks === 4 && JSON.stringify(res) === JSON.stringify(want), m: `4 typed "#n" while Listening → the page asked ${page.asks}x${page.asks === 4 ? ' (once each)' : ' (asked AGAIN)'} · spoken ${JSON.stringify(res)}` };
  }
  { const j = judgeM7(HT0); ok('M7', j.good, j.m); }
  // M7b (§G18 (9)(c) follow-up 2 rule 3): the sentences of a record found by its KEY say the window's own name; a DocumentNo hit keeps its words; "none" says it looked for a record too only when it did
  function judgeM7b(HT) {
    const D = { opened: { number: '990001', hits: [{}], opened: { win: 130, pk: 990001 }, byKey: true, name: 'Project' }, several: { number: '5', hits: [{}, {}], byKey: true }, none: { number: '9', none: true, hits: [], keyTried: true }, noneDoc: { number: 'AB1', none: true, hits: [] }, doc: { number: '2', hits: [{}], opened: { win: 1, pk: 2 } } };
    const got = Object.keys(D).map(k => HT.sentenceOf({ doc: D[k] }, '#'));
    const want = ['Project 990001: opened.', 'Several records numbered 5: pick one on the screen.', 'No document or record 9.', 'No document AB1.', 'Document 2: opened.'];
    return { good: JSON.stringify(got) === JSON.stringify(want), m: `key-hit sentences ${JSON.stringify(got)}` };
  }
  { const j = judgeM7b(HT0); ok('M7b', j.good, j.m); }
  function judgeM8(HT) {
    const rep = leaves.find(l => l.action === 'R' && l.processId), win = leaves.find(l => l.action === 'W' && l.windowId);
    const links = [{ kind: 'win', id: Number(win.windowId), name: win.name }, { kind: 'new', id: Number(win.windowId), name: 'New' }, { kind: 'proc', id: Number(rep.processId), name: rep.name }];
    const card = { window: { id: Number(win.windowId), name: win.name }, process: { id: Number(rep.processId), name: rep.name, report: true } };
    const gB = HT.glowTarget(links, tree, rep.name), gA = HT.glowTarget(links, tree, win.name), gZ = HT.glowTarget(links, tree, 'zzz');
    const sB = HT.sentenceOf(card, rep.name + '?'), sA = HT.sentenceOf(card, win.name), sZ = HT.sentenceOf(card, 'zzz');
    const good = gB.menuId === Number(rep.id) && gA.menuId === Number(win.id) && gZ.menuId === Number(win.id) && sB === rep.name + ': a report.' && sA === win.name + ': a window.' && sZ === win.name + ': a window.';
    return { good, m: `card [window "${win.name}", report "${rep.name}"]: asked the report → glow ${gB.menuId} (want ${rep.id}) "${sB}" · asked the window → ${gA.menuId} "${sA}" · other words → ${gZ.menuId} "${sZ}"` };
  }
  { const j = judgeM8(HT0); ok('M8', j.good, j.m); }
  { const acts = [{ p: 'open Product', kind: 'win', id: 140, name: 'Product', run: () => true }];
    const F9 = HT0.facade({ leaves: () => leafItems.map(x => x.t), howtoAsk: () => ({ card: { window: { id: 140, name: 'Product' }, dym: ['Product Category'] }, actions: acts }) });
    const before = await F9.ask('what can I say'); await F9.ask('Product'); const after = await F9.ask('what can I say');
    ok('M9', JSON.stringify(after.choices) === '["open Product","Product Category"]' && before.choices.length === leafItems.length && before.choices[0] === leafItems[0].t,
      `"what can I say" before any card → ${before.choices.length} menu names (${before.choices.slice(0, 2).join(', ')}…) · after the Product card → ${JSON.stringify(after.choices)}`); }

  // ── red controls ──
  let red = 0, redInc = 0; const redOk = (id, failed, m) => { if (failed) red++; L((failed ? 'PASS ' : 'FAIL ') + id + ' ' + m + (failed ? ' (FAILS as it must)' : ' (did NOT fail)')); };
  { const TCm = loadSrc(SRC.tc.replace('ws.some(function (x) { return x.indexOf(lw) === 0; })', 'ws.some(function (x) { return x.indexOf(lw) >= 0; })'), 'tc.js');
    // the fragment: the first 3 letters inside a word (not at its start) of a term, in the list's own order, for which the mutant lists such a term (so the defect is visible in the top 8)
    let frag = null; for (const x of items) { for (const w of x.t.toLowerCase().split(/\s+/)) { if (w.length < 5 || !/^[a-z]+$/.test(w)) continue; const f = w.slice(2, 5), j = judgeM1(HT0, TCm, f); if (j.bad) { frag = f; break; } } if (frag) break; }
    if (!frag) { redInc++; L('INCONCLUSIVE MUT1 no fragment shows a mid-word match in the top 8'); } else { const j = judgeM1(HT0, TCm, frag); redOk('MUT1', !j.good, `narrowing anywhere in a word → M1 on "${frag}": ${j.why}`); } }
  { const HTm = loadSrc(SRC.ht.replace("first.kind === 'win' ? (n.action === 'W' && Number(n.windowId) === first.id)", "first.kind === 'win' ? (Number(n.id) === first.id)"), 'ht.js'), j = judgeM3(HTm);
    redOk('MUT3', j.good !== j.n, `glow by the menu id instead of the window id → M3 ${j.good} of ${j.n}${j.bad.length ? ' (' + j.bad[0] + ')' : ''}`); }
  { const Em = loadSrc(SRC.erp.replace("' WHERE AD_Client_ID = ' + cid", "''"), 'erp.js'), j = judgeM5(bandsVia(Em, TC0));
    redOk('MUT5', j.good !== j.n, `counts without the client filter → M5 ${j.good} of ${j.n}${j.bad.length ? ' (' + j.bad[0] + ')' : ''}`); }

  { const HTm = loadSrc(SRC.ht.replace("function lastAnswer(H, q) { var L = H && H.last;", "function lastAnswer(H, q) { if (H && H.ask) H.ask(q); var L = H && H.last;"), 'ht7.js'), j = judgeM7(HTm);
    redOk('MUT7', !j.good, 'a cardOf that asks again → M7: ' + j.m); }
  { const HTm = loadSrc(SRC.ht.replace("var lq = low(String(q == null ? '' : q).replace(/^\\?+|\\?+$/g, ''))", "var lq = ''"), 'ht8.js'), j = judgeM8(HTm);
    redOk('MUT8', !j.good, 'the glow ignores the question → M8: ' + j.m); }
  { const HTm = loadSrc(SRC.ht.replace("(key && d.name ? d.name : 'Document')", "'Document'"), 'ht7b.js'), j = judgeM7b(HTm);
    redOk('MUT7b', !j.good, 'a key hit said as "Document" → M7b: ' + j.m); }
  const RED_N = 6, verdict = fail ? 'FAIL' : (red + redInc < RED_N || redInc) ? 'INCONCLUSIVE' : 'PASS';
  L(`§W-ERP-HOWTO-MAP checks=${pass + fail} fail=${fail} red=${red}/${RED_N} verdict=${verdict}`);
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(fail ? 1 : 0);
})().catch(e => { L('§W-ERP-HOWTO-MAP crash ' + (e && e.stack || e)); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(2); });
