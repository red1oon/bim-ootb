// ⚠ DO NOT REMOVE — WITNESS W-ERP-TREE (T15 + T16), 2026-12-05, prompts/NLP_GUIDED_CATEGORIES.md §G17 (5) "the ERP on the same base". READ nl/tests/witness_erp_tree.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the ERP is a second KIND of tree over the SAME NL core — every role-visible menu leaf is a tree node AND typeable AND runs through the page's own
//   menu branch (X of N, N = the role's scoped menu as the page built it, never hand-picked); a window's count = rows of its first tab's table for the client; reach = the dictionary
//   (report safe, process changes, DocAction button final); and a run's glow = the windows whose tabs' tables the run really touched (kernel_ops parameters.table), never inferred."
// Node, no browser. The REAL pieces: erp/ad_seed.db (sql.js) · erp/ad_parser.js getMenuTree + erp/idmp_session.js scopeMenu/buildContext (what the page runs) · erp/sql_lens.js (the classifier)
//   · erp/nl_port.js (the port, over a fake BroadcastChannel hub) · nl/nl_core.js + nl/nl_erp.js (the NL tab's core) · the page's OWN `_menuOpen` (text-extracted from erp/idempiere.html,
//   run in a vm with the page's openers stubbed: it must call openWindow / openProcess / openAdForm with the leaf's id) · erp/kernel_ops.js commitOp + erp/crud_core.js buildOp (real ops).
//   T15 (a) the role's menu reaches the core: N entries · (b) X of N leaves are tree nodes with the dictionary key · (c) X of N typeable · (d) X of N run → the page's opener with the right id
//       · (e) window counts == independent SQL (first-tab table, client's rows) · (f) reach == AD_Process.IsReport · (g) offshoots == button-bound processes ∩ the role's access, DocAction final
//       · (h) list 2 = the tree (no viewer feature, no BIM-only group) · (i) the `menu` reply == the page's scoped tree · (j) the port refuses every non-SELECT, DB unchanged · (k) select → unsupported
//       · (m) before a role + menu exist: no hello-back, no state, no menu; the `state` comes when the menu is built; a role switch reloads (stamp), the same menu does not.
//   T16 glow: ops on two tables since the click → exactly the windows whose tabs use them light (X of N), shares == SQL; a VIEW_* op, an undone op, a non-JSON row and an older op light nothing.
//   MUTANTS (each must make its check FAIL, else INCONCLUSIVE): M0 a hand-written name table instead of the menu · M1 counts without the client filter · M2 reach not from IsReport
//       · M3 DocAction not final · M4 glow by window name instead of by table.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const CORE_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8'), ERP_SRC = fs.readFileSync(path.join(ROOT, 'nl/nl_erp.js'), 'utf8');
const FEAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/help/index/en_GB.json'), 'utf8')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '', consequence: r.c || null }));
const loadMod = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, TalkCore: require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, setImmediate, structuredClone }); return m.exports; };
const RESERVED = new Set((loadMod(CORE_SRC).ESC || []).map(x => String(x).toLowerCase()));   // the core's own keyword list (G18 (7)), never a hand-kept copy
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_erp_tree.log'));
const L = s => { console.log(s); LOG.write(s + '\n'); };
let pass = 0, fail = 0, inconc = 0;
const ok = (id, c, m) => { if (c) pass++; else fail++; L((c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
const tick = ms => new Promise(r => setTimeout(r, ms || 0));
async function until(pred, ms) { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > (ms || 20000)) return false; await tick(2); } return true; }
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
function hub() { const eps = []; return { ep() { const e = { onmessage: null, postMessage(m) { const c = structuredClone(m); eps.forEach(o => { if (o !== e && o.onmessage) setImmediate(() => o.onmessage({ data: c })); }); }, close() {} }; eps.push(e); return e; } }; }

// ── the ERP page's own pieces (node shims: the modules assign window.*; their own § chatter is filtered to the lines that are evidence) ──
global.window = global;
const keepLog = console.log, pageLines = [];
function quietly(fn) { console.log = s => { pageLines.push(String(s)); }; try { return fn(); } finally { console.log = keepLog; } }
const ADP = quietly(() => require(path.join(ROOT, 'erp/ad_parser.js'))); quietly(() => require(path.join(ROOT, 'erp/ad_access.js')));
const SES = quietly(() => require(path.join(ROOT, 'erp/idmp_session.js'))), Lens = require(path.join(ROOT, 'erp/sql_lens.js')), CRUD = quietly(() => require(path.join(ROOT, 'erp/crud_core.js')));
const PortMod = require(path.join(ROOT, 'erp/nl_port.js'));
const PAGE = fs.readFileSync(path.join(ROOT, 'erp/idempiere.html'), 'utf8');
function pageMenuOpen(calls) {   // the page's real `_menuOpen` text, openers stubbed
  const m = /function _menuOpen\(node\) \{[\s\S]*?\n  \}\n/.exec(PAGE); if (!m) return null;
  return new vm.Script('(function (openWindow, openProcess, openAdForm, status, _dirtyGuard) { ' + m[0] + ' return _menuOpen; })').runInThisContext()(
    (id, name) => calls.push({ fn: 'openWindow', id, name }), (id, name) => calls.push({ fn: 'openProcess', id, name }), (id, name) => calls.push({ fn: 'openAdForm', id, name }), s => calls.push({ fn: 'status', s }), f => f());
}
const isFolder = n => !!(n.isSummary || (n.children && n.children.length));
const leavesOf = tree => { const o = []; (function w(ns) { ns.forEach(n => isFolder(n) ? w(n.children) : o.push(n)); })(tree); return o; };
const expKey = l => l.action === 'W' && l.windowId != null ? 'erp:w:' + l.windowId : (l.action === 'P' || l.action === 'R') && l.processId != null ? 'erp:p:' + l.processId : l.action === 'X' && l.formId != null ? 'erp:x:' + l.formId : 'erp:m:' + l.id;
const expCall = l => l.action === 'W' && l.windowId ? ['openWindow', Number(l.windowId)] : (l.action === 'P' || l.action === 'R') && l.processId ? ['openProcess', Number(l.processId)] : l.action === 'X' && l.formId ? ['openAdForm', Number(l.formId)] : ['status', null];

(async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp/ad_seed.db')));
  const q = (sql, p) => { const st = db.prepare(sql); st.bind(p || []); const out = []; while (st.step()) out.push(st.get()); st.free(); return out; };   // the witness's OWN independent reads
  const one = (sql, p) => { try { const r = q(sql, p); return r.length ? r[0][0] : null; } catch (e) { return undefined; } };
  const firstTab = w => { const r = q("SELECT t.TableName, tb.AD_Table_ID FROM AD_Tab tb JOIN AD_Table t ON t.AD_Table_ID = tb.AD_Table_ID WHERE tb.AD_Window_ID = ? AND tb.IsActive = 'Y' ORDER BY tb.SeqNo, tb.AD_Tab_ID LIMIT 1", [w]); return r.length ? { table: String(r[0][0]).toLowerCase(), id: r[0][1] } : null; };
  const rowsFor = (t, cid) => { try { return q('SELECT COUNT(*) FROM ' + t + ' WHERE AD_Client_ID = ' + Number(cid))[0][0]; } catch (e) { return null; } };   // null = no such table / no client column

  function contextOf(userId) {
    const ses = quietly(() => SES.buildContext(db, userId, {})), roots = quietly(() => ADP.getMenuTree(db)), sc = quietly(() => SES.scopeMenu(roots, ses.winSet, ses.procSet, ses.formSet, ses.leafSets));
    return { ses, sc };
  }
  // one full linked scenario: the port + the core on a hub → { core, port, calls, recv, host, N, leaves, ses, sc, kdb }
  async function link(userId, opt) {
    opt = opt || {};
    const { ses, sc } = contextOf(userId), h = hub(), calls = [], recv = [];
    const kdb = new SQL.Database(); const KO = (() => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'erp/kernel_ops.js'), 'utf8'), { window: w, console: { log() {} }, setTimeout, clearTimeout, Promise, crypto: require('crypto').webcrypto, TextEncoder, Uint8Array, JSON, Date, Math, Object, Array, String, Number, Error, navigator: {} }); return w.KernelOps; })();
    KO.ensureTable(kdb);
    const state = { ses, menu: opt.menu || sc };
    const host = { db: () => db, kernelDb: () => kdb, menu: () => state.menu, session: () => state.ses, open: pageMenuOpen(calls), help: () => { calls.push({ fn: 'help' }); return 'How To'; }, openProcess: (pid, name) => { calls.push({ fn: 'openProcess', id: pid, name }); return true; } };
    const portEp = h.ep(), spy = h.ep(); spy.onmessage = e => recv.push(e.data);
    const port = PortMod.create({ channel: portEp, host, SqlLens: Lens, log: s => lines.push(s) });
    const lines = []; const nlEp = h.ep();
    const Core = loadMod(opt.coreSrc || CORE_SRC), NLErp = loadMod(opt.erpSrc || ERP_SRC);
    const core = Core.create({ ERP: NLErp, channel: nlEp, storage: memStore(), features: FEAT, helloMs: opt.helloMs || 3000, log: s => lines.push(s), wall: opt.wall });
    // the spy hears what the port posts (a third endpoint): the NL endpoint's own messages go to it too
    return { core, port, calls, recv, host, state, ses, sc, kdb, KO, lines, h, N: leavesOf(sc.tree).length, leaves: leavesOf(sc.tree), Core, NLErp };
  }

  // ═════════ T15 ═════════
  async function judge(userId, label, opt) {
    const S0 = await link(userId, opt), { core, calls, ses, sc, leaves, N } = S0, cid = ses.client ? ses.client.id : 0, res = { label, checks: {} }, C = res.checks;
    const st = await core.start(); await core.treeReady();
    C.a = st === 'linked' && core.S.kind === 'erp' && core.S.app === 'erp' && core.S.N === N && core.S.building === (ses.client ? ses.client.name : 'System');
    res.a = `state ${st} · kind ${core.S.kind} · N ${core.S.N} == scoped leaves ${N} · building ${JSON.stringify(core.S.building)}`;
    // (b) nodes
    const byMenu = new Map(); (function w(n) { if (n.menuId != null && !n.branch) byMenu.set(n.menuId, n); (n._kids || []).forEach(w); })(core.S.tree);
    const bOK = leaves.filter(l => { const nd = byMenu.get(l.id); return nd && nd.key === expKey(l); });
    C.b = bOK.length === N && N > 0; res.b = `${bOK.length} of ${N} leaves are tree nodes with the dictionary key`;
    // (c) typeable, (d) run
    const flat = core.flat(), ctx = core.ctxNow(); let cOK = 0, dOK = 0; const cBad = [], dBad = [], viaKind = {}; const resv = [];
    for (const l of leaves) {
      const key = expKey(l), nm = String(l.name).trim().toLowerCase(), terms = flat.filter(t => core.keyFor(t, ctx) === key && t.toLowerCase().indexOf(nm) === 0);
      if (terms.length) cOK++; else { cBad.push(l.name); continue; }
      const before = calls.length; let turn;
      const reserved = RESERVED.has(String(terms[0]).toLowerCase());   // G18 (7): an entry named like an owner keyword (the ERP's "Menu" window) is run by its TAP (via 'from the menu'); typing it gives the keyword
      if (reserved) resv.push(l.name);
      try { turn = await core.ask(terms[0], reserved ? 'from the menu' : 'typed'); } catch (e) { dBad.push(l.name + ' threw ' + e.message); continue; }
      const got = await until(() => calls.length > before, 4000), c = calls[calls.length - 1], ex = expCall(l);
      const good = got && turn && turn.key === key && (turn.kind === 'answer' || turn.kind === 'action') && c.fn === ex[0] && (ex[1] == null || Number(c.id) === ex[1]);
      if (good) { dOK++; viaKind[l.action || 'F'] = (viaKind[l.action || 'F'] || 0) + 1; } else dBad.push(`${l.name}[${l.action}] turn=${turn && turn.kind}/${turn && turn.key} call=${got ? c.fn + ':' + c.id : 'none'} want ${ex.join(':')}`);
    }
    C.c = cOK === N; res.c = `${cOK} of ${N} leaves typeable: a list-2 term starting with the menu name, keyed to the dictionary id${cBad.length ? ' · missing ' + JSON.stringify(cBad.slice(0, 4)) : ''}`;
    C.d = dOK === N; res.d = `${dOK} of ${N} typed terms ran through the page's own menu branch with the leaf's id (${Object.keys(viaKind).sort().map(k => k + ' ' + viaKind[k]).join(', ')})${dBad.length ? ' · bad ' + JSON.stringify(dBad.slice(0, 3)) : ''}${resv.length ? ' · run by tap (name = a keyword): ' + JSON.stringify(resv) : ''}`;
    // (e) counts == SQL
    const wins = []; (function w(n) { if (n.win) wins.push(n); (n._kids || []).forEach(w); })(core.S.tree);
    let eOK = 0, withN = 0; const vals = new Set(), eBad = [];
    wins.forEach(n => { const ft = firstTab(n.wid), want = ft ? rowsFor(ft.table, cid) : null; if (want != null && want > 0) withN++; if (want != null) vals.add(want); if ((n.n == null ? null : n.n) === want) eOK++; else eBad.push(`${n.label} got ${n.n} want ${want}`); });
    C.e = wins.length > 0 && eOK === wins.length; res.e = `${eOK} of ${wins.length} window counts == SELECT COUNT(*) on the first tab's table for client ${cid} (${withN} non-empty, ${vals.size} distinct values)${eBad.length ? ' · bad ' + JSON.stringify(eBad.slice(0, 3)) : ''}`;
    res.eVac = !(withN > 3 && vals.size > 3);
    // (f) reach (a role with no process access has none to judge: the aggregate below demands some)
    const procs = []; (function w(n) { if (n.act && n.pid != null) procs.push(n); (n._kids || []).forEach(w); })(core.S.tree);
    let fOK = 0, rep = 0, prc = 0; const fBad = [];
    procs.forEach(n => { const ir = one('SELECT IsReport FROM AD_Process WHERE AD_Process_ID = ?', [n.pid]), want = ir == null ? null : ir === 'Y' ? 'safe' : 'changes'; if (want === 'safe') rep++; else if (want === 'changes') prc++; if (n.conseq === want) fOK++; else fBad.push(`${n.label} got ${n.conseq} want ${want}`); });
    const forms = []; (function w(n) { if (n.act && /^erp:x:/.test(n.key || '')) forms.push(n); (n._kids || []).forEach(w); })(core.S.tree);
    const formsOK = forms.every(n => n.conseq == null);
    C.f = fOK === procs.length && formsOK; res.f = `${fOK} of ${procs.length} process/report leaves carry the dictionary reach (${rep} reports safe, ${prc} processes changes) · ${forms.length} forms neutral: ${formsOK}${fBad.length ? ' · bad ' + JSON.stringify(fBad.slice(0, 3)) : ''}`;
    // (g) offshoots
    let gOK = 0, gFinal = 0, gSome = 0; const gBad = [];
    wins.forEach(n => {
      const ft = firstTab(n.wid), bound = ft ? q("SELECT DISTINCT AD_Process_ID FROM AD_Column WHERE AD_Table_ID = ? AND AD_Process_ID > 0 AND IsActive = 'Y' AND AD_Process_ID IN (SELECT AD_Process_ID FROM AD_Process WHERE IsActive = 'Y')", [ft.id]).map(r => r[0]).filter(p => !ses.procSet || ses.procSet[p]).sort((a, b) => a - b) : [];
      const offs = core.offshoots(n, n.label), got = offs.map(o => o.pid).sort((a, b) => a - b);
      let finalOK = true; offs.forEach(o => { const isDA = ft && one("SELECT COUNT(*) FROM AD_Column WHERE AD_Table_ID = ? AND AD_Process_ID = ? AND lower(ColumnName) = 'docaction' AND IsActive = 'Y'", [ft.id, o.pid]) > 0; if (isDA) gFinal++; if (isDA ? o.conseq !== 'final' : o.conseq === 'final') finalOK = false; });
      if (got.length) gSome++;
      if (JSON.stringify(got) === JSON.stringify(bound) && finalOK) gOK++; else gBad.push(`${n.label} got ${JSON.stringify(got)} want ${JSON.stringify(bound)} finalOK=${finalOK}`);
    });
    C.g = gOK === wins.length; res.g = `${gOK} of ${wins.length} windows' offshoots == the processes bound to their header table's buttons ∩ the role's access (${gSome} windows have some, ${gFinal} DocAction offshoots, all final)${gBad.length ? ' · bad ' + JSON.stringify(gBad.slice(0, 3)) : ''}`;
    res.gVac = !(gSome > 3 && gFinal > 0);
    // (h) list 2
    const groups = core.l2(), gn = groups.map(g => g.name), viewerNames = new Set(FEAT.map(f => f.name.toLowerCase())), doTerms = (groups.find(g => g.name === 'Do') || { terms: [] }).terms;
    const leak = doTerms.filter(t => viewerNames.has(t.toLowerCase()) && !leaves.some(l => String(l.name).trim().toLowerCase() === t.toLowerCase()));
    C.h = gn.every(x => ['Recent', 'On the menu', 'Branches', 'Do', 'Always'].includes(x)) && !leak.length && doTerms.length > 0 && core.features().every(f => f.erp);
    res.h = `list 2 groups ${JSON.stringify(gn.map((x, i) => x + ' ' + groups[i].terms.length))} · viewer features leaked into Do: ${leak.length} · every feature is an ERP menu action: ${core.features().every(f => f.erp)}`;
    return Object.assign(res, { S0, core, wins, procs });
  }
  const verdict = r => ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].every(k => r.checks[k]);
  const T = [['GardenWorld Admin', 101], ['GardenWorld User', 102], ['System', 10], ['Odoo Admin', 12000]];
  const R = [];
  for (const [label, uid] of T) {
    const r = await judge(uid, label); R.push(r);
    L(`§ERP_TREE ${label} (user ${uid}, role ${r.S0.ses.role.name}, client ${r.S0.ses.client ? r.S0.ses.client.name : 'System'}): N=${r.S0.N}`);
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].forEach(k => L(`  §ERP_TREE_${k.toUpperCase()} ${r.checks[k] ? 'ok' : 'NOT-OK'} ${r[k]}`));
    r.S0.lines.filter(x => /§NL_TAB (erp_menu|building|tree|consequence_gap)|§ERP_NL_PORT (hello-back|state|menu)/.test(x)).slice(0, 6).forEach(x => L('  ' + x));
    if (r.eVac || r.gVac || !r.procs.length) L(`  §ERP_TREE_NOTE ${label}: counts vacuous ${r.eVac} · offshoots vacuous ${r.gVac} · process leaves ${r.procs.length} (judged only where the role has some; the aggregate below needs some)`);
  }
  const tot = k => R.reduce((a, r) => a + (+(/^(\d+) of (\d+)/.exec(r[k]) || [0, 0, 0])[1]), 0), totN = k => R.reduce((a, r) => a + (+(/^(\d+) of (\d+)/.exec(r[k]) || [0, 0, 0])[2]), 0);
  const vacAll = !(R.some(r => !r.eVac) && R.some(r => !r.gVac) && totN('f') > 0 && totN('g') > 0);
  if (vacAll) { inconc++; L('§ERP_TREE_VACUOUS no context had non-empty counts, offshoots and process leaves: nothing was really judged'); }
  ok('T15', !vacAll && R.every(verdict) && R.length === T.length, `X of N over ${R.length} role contexts: nodes ${tot('b')} of ${totN('b')} · typeable ${tot('c')} of ${totN('c')} · run through the page's branch ${tot('d')} of ${totN('d')} · counts ${tot('e')} of ${totN('e')} · reach ${tot('f')} of ${totN('f')} · offshoots ${tot('g')} of ${totN('g')}`);

  // (i)(j)(k) the port itself, on the Admin context
  { const r = R[0], { core, S0 } = r, { h } = S0; const probeEp = h.ep(); const inbox = []; probeEp.onmessage = e => inbox.push(e.data);
    const ask = async (m, type) => { const n0 = inbox.length; probeEp.postMessage(m); await until(() => inbox.slice(n0).some(x => x.type === type || x.type === 'asked'), 3000); return inbox.slice(n0).find(x => x.type === type || x.type === 'asked'); };
    const rep = await ask({ type: 'menu', id: 'm1' }, 'menu-result');
    const slimWant = n => ({ id: n.id, name: n.name, action: n.action == null ? null : n.action, children: (n.children || []).map(slimWant) }), slimGot = n => ({ id: n.id, name: n.name, action: n.action, children: (n.children || []).map(slimGot) });
    const same = rep && rep.tree && JSON.stringify(rep.tree.map(slimGot)) === JSON.stringify(S0.sc.tree.map(slimWant)) && rep.clientId === 11 && Array.isArray(rep.procs) && rep.procs.length === Object.keys(S0.ses.procSet).filter(k => S0.ses.procSet[k]).length;
    ok('T15i', !!same, `the \`menu\` reply == the page's scoped tree (names, ids, actions, order: ${rep && rep.tree ? leavesOf(rep.tree).length : 0} leaves) + client ${rep && rep.clientId} + the role's ${rep && rep.procs ? rep.procs.length : '-'} accessible processes`);
    const before = one('SELECT COUNT(*) FROM AD_Menu'), kinds = ['DELETE FROM AD_Menu', 'UPDATE AD_Menu SET Name = 1', 'SELECT 1; DELETE FROM AD_Menu', 'PRAGMA table_info(AD_Menu)', "INSERT INTO AD_Menu (AD_Menu_ID) VALUES (-1)", 'WITH x AS (SELECT 1) DELETE FROM AD_Menu', 'ATTACH DATABASE \'x.db\' AS x', 'DROP TABLE AD_Menu'];
    let refused = 0; for (let i = 0; i < kinds.length; i++) { const x = await ask({ type: 'query', id: 'q' + i, sql: kinds[i], params: [] }, 'result'); if (x && /^refused/.test(x.error || '')) refused++; }
    const good = await ask({ type: 'query', id: 'qok', sql: 'SELECT COUNT(*) FROM AD_Menu WHERE IsActive = ?', params: ['Y'] }, 'result'), after = one('SELECT COUNT(*) FROM AD_Menu');
    ok('T15j', refused === kinds.length && good && good.rows && good.rows[0][0] > 500 && before === after, `${refused} of ${kinds.length} non-SELECT statements refused through Lens.classify + the G16 extras · a SELECT answered (${good && good.rows ? good.rows[0][0] : '-'} active AD_Menu rows) · AD_Menu rows ${before} before, ${after} after`);
    { const n0 = inbox.length; probeEp.postMessage({ type: 'query', id: 'qv', to: 'viewer', sql: 'SELECT COUNT(*) FROM AD_Menu', params: [] }); probeEp.postMessage({ type: 'run', name: 'Sales Order', to: 'viewer' });
      await new Promise(r => setTimeout(r, 200)); const got = inbox.slice(n0);   // G17 (6) routing: a message addressed to the viewer is never answered by the ERP
      ok('T15r', got.length === 0, `messages addressed to the viewer → ERP replies: ${got.length} (two open apps must not both answer)`); }
    { const page = fs.readFileSync(path.join(ROOT, 'erp/idempiere.html'), 'utf8'), at = page.indexOf('ErpNlPort.create('), blk = at < 0 ? '' : page.slice(at, page.indexOf('});', at) + 3);   // the REAL page's wiring (the stub host below cannot see a lost hook — 2026-12-05)
      ok('T15hw', at >= 0 && /\bhelp:\s*function/.test(blk) && /_openHelpDoor\(\)/.test(blk), `erp/idempiere.html's ErpNlPort host has help() → _openHelpDoor: ${/\bhelp:\s*function/.test(blk)}`); }
    { const n0 = S0.calls.length; const hrep = await ask({ type: 'help' }, 'asked');   // "Help me" (G17): the page's ONE help door
      const helped = S0.calls.slice(n0).filter(c => c.fn === 'help').length;
      ok('T15h', !!hrep && hrep.q === 'help me' && /How To/.test(hrep.summary || '') && helped === 1, `help → the page's help door called ${helped}x · reply ${JSON.stringify(hrep)}`); }
    const sel = await ask({ type: 'select', guids: ['x'] }, 'select-result');
    ok('T15k', !!sel && sel.error === 'unsupported', `select → ${JSON.stringify(sel)}`);
    const nm = await ask({ type: 'run', name: 'No Such Entry Anywhere' }, 'asked'), amb = await ask({ type: 'run', name: 'RFQ Response' }, 'asked');
    ok('T15k2', nm && /no such menu entry/.test(nm.error || '') && amb && /more than one/.test(amb.error || ''), `run of an unknown name → "${nm && nm.error}" · run of a name two entries share → "${amb && amb.error}" (never a guess)`);
  }

  // (m) before a role + menu exist; the state when the menu is built; a role switch reloads; the same menu does not
  { const S0 = await link(101, { helloMs: 250 }), { core, port, state } = S0, realSes = state.ses; state.ses = null;
    const heard = []; const spy = S0.h.ep(); spy.onmessage = e => heard.push(e.data);
    const st = await core.start(), mrep = await new Promise(res => { const ep = S0.h.ep(); ep.onmessage = e => { if (e.data.type === 'menu-result') res(e.data); }; ep.postMessage({ type: 'menu', id: 'pre' }); });
    const early = heard.filter(x => x.type === 'hello-back' || x.type === 'state').length, sent0 = port.menuChanged();
    state.ses = realSes; const sent1 = port.menuChanged(); const moved = await until(() => core.S.status === 'linked' && core.S.kind === 'erp', 5000); await core.treeReady();
    const gen1 = core.S.gen, N1 = core.S.N; port.menuChanged(); await tick(80); const gen2 = core.S.gen;
    const u2 = contextOf(102); state.ses = u2.ses; state.menu = u2.sc; port.menuChanged(); const switched = await until(() => core.S.N === leavesOf(u2.sc.tree).length && core.S.gen > gen2, 5000);
    ok('T15m', st === 'needs-file' && early === 0 && sent0 === null && mrep && /no role or menu yet/.test(mrep.error || '') && !!sent1 && moved && gen1 === gen2 && switched && N1 !== core.S.N,
      `no role/menu yet → hello-back+state heard ${early}, menu → "${mrep && mrep.error}", the NL tab says ${st} · the menu built → state ${sent1 ? sent1.stamp : null} → linked ${moved} N=${N1} · the SAME menu announced again → no reload (gen ${gen1}==${gen2}) · role switch GardenUser → reloaded ${switched} N=${core.S.N} (client name unchanged: ${core.S.building})`);
  }

  // (n) P0: the pages' inline scripts compile; the click branch is the ONE dispatch
  { const comp = f => { const html = fs.readFileSync(path.join(ROOT, f), 'utf8'), blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]), bad = [];
      blocks.forEach((b, i) => { try { new vm.Script(b, { filename: f + '#script' + i }); } catch (e) { bad.push(i + ': ' + e.message); } }); return { n: blocks.length, bad }; };
    const a = comp('erp/idempiere.html'), b = comp('nl/index.html'); const openers = (PAGE.match(/openWindow\(Number\(node\.windowId\)/g) || []).length, calls = (PAGE.match(/\n\s+_menuOpen\(node\);/g) || []).length;
    ok('P0', a.n > 0 && !a.bad.length && b.n > 0 && !b.bad.length && openers === 1 && calls === 1, `${a.n - a.bad.length} of ${a.n} inline script blocks of erp/idempiere.html compile · ${b.n - b.bad.length} of ${b.n} of nl/index.html${a.bad.concat(b.bad).length ? ' · ' + a.bad.concat(b.bad).join(' | ') : ''} · the menu-row branch exists once (openWindow sites ${openers}) and the row click calls it (${calls})`); }

  // ═════════ T16 glow ═════════
  async function glowRun(coreSrc, tag) {
    const S0 = await link(101, { coreSrc }), { core, kdb, KO, calls, ses } = S0, out = { tag };
    await core.start(); await core.treeReady();
    // everything visible: every folder open, every list long
    (function w(n) { if (n._kids) { n.open = true; n.shown = 1e9; n._kids.forEach(w); } })(core.S.tree);
    const act = (() => { let a = null; (function w(n) { if (!a && n.act && n.pid != null && n.conseq === 'changes') a = n; (n._kids || []).forEach(w); })(core.S.tree); return a; })();
    const before = Date.now(); await tick(5);
    core.pickFeature(act.act, 'picked'); await until(() => calls.length > 0, 3000); await tick(40);
    const ts = Date.now() + 5;
    const upd = (tbl, id) => CRUD.buildOp('update', { key: tbl, fields: [{ col: 'description', type: 'text' }] }, { description: 'x' }, { description: 'y' }, { id });
    const cre = (tbl) => CRUD.buildOp('create', { key: tbl, fields: [{ col: 'description', type: 'text' }] }, { description: 'x' }, null, {});
    KO.commitOp(kdb, 'CRUD_UPDATE', upd('c_order', 1000001), null, null, null, ts); KO.commitOp(kdb, 'CRUD_UPDATE', upd('c_order', 1000002), null, null, null, ts + 1);
    KO.commitOp(kdb, 'CRUD_CREATE', cre('c_orderline'), null, null, null, ts + 2); KO.commitOp(kdb, 'CRUD_UPDATE', upd('c_order', 1000001), null, null, null, ts + 3);   // a repeat on the same record
    KO.commitOp(kdb, 'VIEW_FILTER', { table: 'm_product', id: 5 }, null, null, null, ts + 4);                   // a VIEW_* op names a table but touches no record
    KO.commitOp(kdb, 'CRUD_UPDATE', upd('c_bpartner', 7), null, null, null, before - 60000);                      // older than the click
    KO.commitOp(kdb, 'CRUD_UPDATE', upd('c_invoice', 9), null, null, null, ts + 5); kdb.run("UPDATE kernel_ops SET undone = 1 WHERE parameters LIKE '%c_invoice%'");   // undone
    kdb.run("INSERT INTO kernel_ops (op_uuid, timestamp, op_type, parameters, undone) VALUES ('x', ?, 'CRUD_UPDATE', 'not json at all', 0)", [ts + 6]);   // a row with no readable table
    const lit = await core.glowFor(act, null), foot = core.footprintOf(act.act);
    const litWin = lit.filter(x => !x.path && x.node.win), litIds = new Set(litWin.map(x => x.node.wid));
    // independent truth: the windows whose tabs use a touched table, among the role's leaves
    const touched = { c_order: new Set(['1000001', '1000002']), c_orderline: new Set(['*']) };
    const winTabs = wid => q("SELECT DISTINCT lower(t.TableName) FROM AD_Tab tb JOIN AD_Table t ON t.AD_Table_ID = tb.AD_Table_ID WHERE tb.AD_Window_ID = ? AND tb.IsActive = 'Y'", [wid]).map(r => r[0]);
    const wins = leavesOf(S0.sc.tree).filter(l => l.action === 'W' && l.windowId != null), cid = ses.client.id;
    const want = new Set(wins.filter(l => winTabs(l.windowId).some(t => touched[t])).map(l => Number(l.windowId)));
    const sameSet = want.size === litIds.size && [...want].every(x => litIds.has(x));
    let shareOK = 0, firstOnly = 0, viaChild = 0; const bad = [];
    litWin.forEach(x => { const ft = firstTab(x.node.wid), hit = ft && touched[ft.table] ? touched[ft.table].size : winTabs(x.node.wid).reduce((a, t) => a + (touched[t] ? touched[t].size : 0), 0), cnt = ft ? rowsFor(ft.table, cid) : null, share = Math.min(1, hit / Math.max(1, cnt || 0));
      if (ft && touched[ft.table]) firstOnly++; else viaChild++;
      if (Math.abs(share - x.share) < 1e-9 && x.hit === hit) shareOK++; else bad.push(`${x.node.label} got ${x.hit}/${x.share.toFixed(3)} want ${hit}/${share.toFixed(3)}`); });
    out.lit = lit; out.sameSet = sameSet; out.nLit = litIds.size; out.nWant = want.size; out.shareOK = shareOK; out.bad = bad; out.firstOnly = firstOnly; out.viaChild = viaChild;
    out.foot = foot; out.footOK = !!foot && foot.dataOps === 5 && foot.viewOps === 1 && Object.keys(foot.recs).sort().join() === 'c_order,c_orderline' && foot.recs.c_order.size === 2;
    out.noExtra = !!foot && !['m_product', 'c_bpartner', 'c_invoice'].some(t => t in foot.recs);   // the VIEW op, the older op and the undone op left no record behind
    // a run whose only ops are VIEW_* lights nothing
    const act2 = (() => { let a = null; (function w(n) { if (n.act && n.pid != null && n !== act && !a) a = n; (n._kids || []).forEach(w); })(core.S.tree); return a; })();
    core.pickFeature(act2.act, 'picked'); await until(() => calls.length > 1, 3000); await tick(40); KO.commitOp(kdb, 'VIEW_FILTER', { table: 'c_order', id: 1 }, null, null, null, Date.now() + 50);
    const lit2 = await core.glowFor(act2, null); out.viewLit = lit2.length; out.foot2 = core.footprintOf(act2.act);
    out.log = S0.lines.filter(x => /§NL_TAB (footprint|glow erp)/.test(x));
    return out;
  }
  const g1 = await glowRun(CORE_SRC, 'real');
  g1.log.forEach(x => L('  ' + x));
  L(`§ERP_GLOW touched c_order(2 records) + c_orderline(1) · lit windows ${g1.nLit} == windows whose tabs use them ${g1.nWant}: ${g1.sameSet} · via the first tab ${g1.firstOnly}, via a child tab only ${g1.viaChild} · shares == SQL ${g1.shareOK} of ${g1.nLit}`);
  L('  §ERP_GLOW_PARTS ' + JSON.stringify({ sameSet: g1.sameSet, nLit: g1.nLit, shareOK: g1.shareOK, viaChild: g1.viaChild, firstOnly: g1.firstOnly, footOK: g1.footOK, noExtra: g1.noExtra, viewLit: g1.viewLit, foot2: g1.foot2 && { v: g1.foot2.viewOps, d: g1.foot2.dataOps }, rec: g1.foot && Object.keys(g1.foot.recs).map(k => k + ':' + g1.foot.recs[k].size) }));
  ok('T16', g1.sameSet && g1.nLit > 1 && g1.shareOK === g1.nLit && g1.viaChild > 0 && g1.firstOnly > 0 && g1.footOK && g1.noExtra && g1.viewLit === 0 && g1.foot2 && g1.foot2.viewOps === 1 && g1.foot2.dataOps === 0,
    `a run's ops since the click light EXACTLY the windows whose tabs use the touched tables (${g1.nLit} of ${g1.nWant}), shares == independent SQL (${g1.shareOK} of ${g1.nLit}) · footprint data_ops ${g1.foot && g1.foot.dataOps} view_ops ${g1.foot && g1.foot.viewOps} tables ${g1.foot && Object.keys(g1.foot.recs).join('+')} (the older op, the undone op and the VIEW_* op counted nowhere; the unreadable row is a data op that touches no table) · a VIEW-only run lights ${g1.viewLit}${g1.bad.length ? ' · bad ' + JSON.stringify(g1.bad.slice(0, 3)) : ''}`);

  // ═════════ MUTANTS ═════════
  const mut = async (id, what, run, expectFail) => { const r = await run(); if (r === 'NOAPPLY') { inconc++; L(`INCONCLUSIVE ${id} the mutation did not apply (${what})`); return; } ok(id, expectFail(r), `${what} → ${r.summary}`); };
  const swap = (src, a, b) => { const s = src.replace(a, b); return s === src ? null : s; };
  { // M0 a hand-written name table (8 entries) instead of the menu
    const real = R[0].S0.sc, hand = { tree: leavesOf(real.tree).filter(l => l.action === 'W').slice(0, 8).map(l => Object.assign({}, l, { children: [] })), visible: 8, total: 8 };
    await mut('M0', 'the port answers from a hand-written 8-entry name table instead of the page\'s menu', async () => { const r = await judge(101, 'M0', { menu: hand });
      r.reachable = ['b', 'c', 'd'].map(k => /^(\d+) of (\d+)/.exec(R[0][k])[1]); return Object.assign(r, { summary: `judged against the page's real N=${R[0].S0.N}: nodes ${r.b} · typeable ${r.c} · run ${r.d}` }); },
      r => { const n = /^(\d+) of/.exec(r.b)[1], d = /^(\d+) of/.exec(r.d)[1]; return +n < R[0].S0.N && +d < R[0].S0.N; }); }
  { const es = swap(ERP_SRC, "' WHERE AD_Client_ID = ' + cid", "''"); if (!es) { inconc++; L('INCONCLUSIVE M1 the mutation did not apply'); } else
    await mut('M1', 'counts without the client filter', async () => { const r = await judge(101, 'M1', { erpSrc: es }); return Object.assign(r, { summary: 'T15(e) ' + r.e }); }, r => !r.checks.e); }
  { const es = swap(ERP_SRC, "return p ? (p.report ? 'safe' : 'changes') : null;", "return p ? 'changes' : null;"); if (!es) { inconc++; L('INCONCLUSIVE M2 the mutation did not apply'); } else
    await mut('M2', 'reach not read from AD_Process.IsReport (every process "changes")', async () => { const r = await judge(101, 'M2', { erpSrc: es }); return Object.assign(r, { summary: 'T15(f) ' + r.f }); }, r => !r.checks.f); }
  { const es = swap(ERP_SRC, "var final = docPid.has(pid)", "var final = false"); if (!es) { inconc++; L('INCONCLUSIVE M3 the mutation did not apply'); } else
    await mut('M3', 'a DocAction button is not final', async () => { const r = await judge(101, 'M3', { erpSrc: es }); return Object.assign(r, { summary: 'T15(g) ' + r.g }); }, r => !r.checks.g); }
  { const cs = swap(CORE_SRC, "var first = n.first && f.recs[n.first] ? f.recs[n.first].size : 0, hit = first;\n        if (!hit) n.tabs.forEach(function (t) { if (f.recs[t]) hit += f.recs[t].size; });",
      "var nm = String(n.label).toLowerCase().replace(/\\s+/g, '_'), first = f.recs[nm] ? f.recs[nm].size : 0, hit = first;");
    if (!cs) { inconc++; L('INCONCLUSIVE M4 the mutation did not apply'); } else
    await mut('M4', 'glow by window NAME instead of by the tables behind its tabs', async () => { const r = await glowRun(cs, 'M4'); return Object.assign(r, { summary: `lit ${r.nLit} vs windows whose tabs use the tables ${r.nWant} (same set ${r.sameSet})` }); }, r => !r.sameSet || r.nLit === 0); }

  L(`\nW-ERP-TREE ${fail ? 'FAIL' : inconc ? 'INCONCLUSIVE' : 'PASS'} ${pass}/${pass + fail}${inconc ? ' (inconclusive parts: ' + inconc + ')' : ''}`);
  process.exitCode = fail ? 1 : 0;
  LOG.end(() => process.exit(process.exitCode));
})().catch(e => { L('FAIL CRASH ' + (e && e.stack || e)); L('\nW-ERP-TREE FAIL crash'); LOG.end(() => process.exit(1)); });
