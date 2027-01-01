#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DASH-OWN (spec bim-compiler prompts/datacentre_cabling.md §B7.11). READ THE LOG: every check is a §DASH_OWN_W line, the verdict the last line; the exit code is not evidence.
// PROVES: capex/adapters.js loadOwn, capex/dash.js the choice of the source and the line that names it
// ISSUE it proves or disproves: "a person orders and receives in the ERP page; the Dashboard of the same site shows the shipped demo file and none of that work, and nothing says whose data it is".
// Method: the real pages in headless Chromium, one browser profile. The Viewer's fold makes the project (viewer/proj_fold.js) and its file is put where the Viewer's push puts it. The ERP page installs the CAPEX Dashboard plugin and
//   makes the order, its completion, the receipt of a part and its completion through its own model layer and signed log. The figure expected is counted by SQL from the ERP page's own rows (base + signed work), and known: 40 of 100 at 4.
//   O1 the plain address shows the own ERP and says so · O2 Work Received, ordered and share = the SQL count, on the card · O3 by phase on the project's Cost tab · O4 every table the Dashboard reads = the ERP page's rows
//   O5 nothing is written: every IndexedDB store and the pushed file as before · O6 ?db= and ?source=legacy as before, each named · O7 a fresh profile: the demo file, said, and no store made · O8 the ERP opened and signed in, no work: the demo file
//   O9 the browser's ERP cannot be read: said, and the demo file
// Red controls, run every time, each MUST fail its check: before (loadOwn is not asked, the page of before: O1, O2) · unsigned (the signed work is not laid over: O2) · nopack (the installed packs are left out: O2)
// DASH_OWN_BASE=<commit>: capex/ is served as of that commit; the run must FAIL on a commit before the change.
// INCONCLUSIVE, never PASS: the order or the receipt could not be made in the ERP page, or nothing was judged.
// Run: node devtools/code-facts/code-facts.js run capex/tests/witness_dash_own.js
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), KIT = require('../../witness_kit/paths.js'), ROOT = KIT.ootb();
const LOGF = path.join(__dirname, 'logs', 'witness_dash_own.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const out = s => { process.stdout.write(s + '\n'); fs.appendFileSync(LOGF, s + '\n'); }, J = JSON.stringify, BASE = process.env.DASH_OWN_BASE || '';
let judged = 0, fails = 0, incon = 0, redN = 0, redSeen = 0, brk = null;
const ck = (n, ok, info) => { judged++; if (!ok) fails++; out('  §DASH_OWN_W ' + (ok ? 'PASS' : 'FAIL') + ' ' + n + (info === undefined ? '' : ' · ' + (typeof info === 'string' ? info : J(info)).slice(0, 700))); return ok; };
const end = () => { const v = fails ? 'FAIL' : !judged || incon ? 'INCONCLUSIVE' : 'PASS'; out('§DASH_OWN_W judged=' + judged + ' fail=' + fails + ' inconclusive=' + incon + ' red=' + redSeen + '/' + redN + (BASE ? ' base=' + BASE : '') + ' load=' + fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0] + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };
const A = require(path.join(ROOT, 'capex/adapters.js')), SP = require(path.join(ROOT, 'erp/seed_patch.js')), PF = require(path.join(ROOT, 'viewer/proj_fold.js')), SEQ = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/rates/sequence_rules.json'), 'utf8')).SEQUENCE_RULES;
const TODAY = '2027-01-01', NAME = 'DASH_OWN', QTY = 100, PRICE = 4, GOT = 40, WANT = ['100:160.00', '100:400.00', '100:0.4000'];
const BREAKS = { before: ['/capex/dash.js', 'await AD.loadOwn(', 'null && await AD.loadOwn('], unsigned: ['/capex/adapters.js', 'LC ? LC.withTipQuery(read) : read()', 'read()'], nopack: ['/capex/adapters.js', "s.get('packs')", "s.get('none')"] };

/** The project the Viewer pushes: one cable, one step, 100 m. */
async function pushedFile() {
  const quiet = console.log; console.log = () => {};
  try {
    const SQL = await require(KIT.nodeModule('sql.js'))(), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ROOT, 'erp/ad_seed.db'))));
    SP.apply(db, fs.readFileSync(path.join(ROOT, 'erp/patches/ad_seed.db.sql'), 'utf8')); ['ad_docvalue_overlay.js', 'ad_taxcat_overlay.js', 'ad_bim_link_overlay.js'].forEach(f => require(path.join(ROOT, 'erp', f)).ensure(db));
    const row = { disc: 'CABLE', cls: 'IfcCableSegment', storey: 'L1', count: 1, unit: 'M', qty: QTY, rate: 1, cost: QTY, taskId: 'pull', guids: ['g1'], product: { value: 'W-OWN-PULL', name: 'Pull the cable', type: 'S', stocked: false }, item: 'T-100' };
    const r = PF.foldProjectOrder(db, NAME, [row], { seqRules: SEQ, packCurrencyISO: 'USD', clientId: 11, orgId: 11, now: TODAY + ' 10:00:00', schedule: { start: '2026-11-01', phaseSeq: { Pulling: 10 }, tasks: [{ id: 'pull', phase: 'Pulling', storey: 'all', guids: [] }] } });
    return { pid: r.projectId, bytes: Buffer.from(db.export()) };
  } finally { console.log = quiet; }
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.sql': 'text/plain' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (brk === 'nopatch' && u.startsWith('/erp/patches/')) { r.writeHead(404); return r.end(); }
  let b; try { b = BASE && u.startsWith('/capex/') ? cp.execFileSync('git', ['show', BASE + ':' + u.slice(1)], { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(path.join(ROOT, u)); } catch (e) { r.writeHead(404); return r.end(); }
  const x = BREAKS[brk]; if (x && u === x[0]) { const t = b.toString(); if (!t.includes(x[1])) { incon++; out('  §DASH_OWN_W INCONCLUSIVE red control ' + brk + ': its text is not in ' + u); } b = Buffer.from(t.replace(x[1], x[2])); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b);
});

(async () => {
  const push = await pushedFile(); await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const { chromium } = require(KIT.nodeModule('playwright')), url = 'http://127.0.0.1:' + server.address().port, br = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  const profile = () => br.newContext({ viewport: { width: 1500, height: 900 }, serviceWorkers: 'block' });
  const open = async (cx, rel) => { const p = await cx.newPage(); p.logs = []; p.errs = []; p.on('console', m => { const t = m.text(); if (t[0] === '§' || /error/i.test(m.type())) p.logs.push(t); }); p.on('pageerror', e => p.errs.push(String(e))); let navs = 0; p.on('framenavigated', f => { if (f === p.mainFrame() && navs++ && !f.url().includes('#')) out('§DASH_OWN_NAV the page went to ' + f.url() + ' by itself · ' + p.logs.slice(-2).join(' | ').slice(0, 300)); }); await p.goto(url + rel, { waitUntil: 'load', timeout: 120000 }); return p; };
  const signIn = async (cx, client, user) => { const p = await open(cx, '/erp/idempiere.html');
    await p.waitForFunction(() => { const c = document.querySelector('#idmp-login-clients'); return c && c.children.length > 0; }, null, { timeout: 120000 });
    await p.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('" + client + "'))"); await p.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('" + user + "'))"); await p.click('#idmp-login-ok');
    await p.waitForFunction(() => window.APP && window.APP.roleId != null && window.__crud && document.querySelector('#idmp-login').style.display === 'none', null, { timeout: 60000 }); await p.evaluate(() => new Promise(ok => window.__crud.withSidecar ? window.__crud.withSidecar(ok) : ok())); await p.waitForTimeout(4000); return p; };
  const dash = async (cx, query) => { const p = await open(cx, '/capex/index.html?today=' + TODAY + (query || '&snapshot=__none.json')); await p.waitForFunction(() => window.__capex && window.__capex.rendered, null, { timeout: 120000 });
    const g = await p.evaluate(() => { const w = document.getElementById('whose'), c = document.querySelector('#view [data-tile="work_received"]'), v = k => { const e = c && c.querySelector('[data-flat="' + k + '"]'); return e ? e.getAttribute('data-value') : null; };
      return { source: window.__capex.source, says: w && w.offsetParent ? w.textContent : null, work: ['work_received', 'work_ordered', 'work_received_share'].map(v), text: c ? c.textContent.replace(/\s+/g, ' ').slice(0, 120) : null, list: [].map.call(document.querySelectorAll('#src option'), o => o.value) }; });
    return Object.assign(g, { p, own: p.logs.filter(t => /^§DASH_(OWN|SOURCE own)/.test(t)), errs: p.errs }); };
  /** What the browser keeps: every IndexedDB store (its keys and a digest of its values) and the pushed file. */
  const kept = p => p.evaluate(async () => { const hex = async b => [].map.call(new Uint8Array(await crypto.subtle.digest('SHA-256', b)).slice(0, 8), x => x.toString(16).padStart(2, '0')).join(''), enc = new TextEncoder(), o = {};
    for (const d of (await indexedDB.databases()).sort((a, b) => a.name < b.name ? -1 : 1)) { const db = await new Promise((ok, no) => { const q = indexedDB.open(d.name); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
      for (const s of db.objectStoreNames) { const st = db.transaction(s).objectStore(s), all = f => new Promise((ok, no) => { const q = st[f](); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }), [ks, vs] = await Promise.all([all('getAllKeys'), all('getAll')]);
        const parts = []; for (const v of vs) parts.push(v instanceof ArrayBuffer ? await hex(v) : await hex(enc.encode(JSON.stringify(v, (k, x) => x instanceof Uint8Array ? 'bytes:' + x.length : x) || ''))); o[d.name + '/' + s] = d.version + ' ' + ks.length + ' ' + await hex(enc.encode(JSON.stringify(ks) + parts.join())); } db.close(); }
    try { const f = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('bim_analysis')).getFileHandle('bim_project_orders.db')).getFile(); o.pushed = f.size + '@' + f.lastModified; } catch (e) { o.pushed = 'none'; } return o; });
  try {
    // ── profile A: a person's own work ──
    const cx = await profile(); let p = await open(cx, '/capex/dash.css');
    await p.evaluate(async b64 => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), d = await (await navigator.storage.getDirectory()).getDirectoryHandle('bim_analysis', { create: true }), w = await (await d.getFileHandle('bim_project_orders.db', { create: true })).createWritable(); await w.write(bin); await w.close(); }, push.bytes.toString('base64')); await p.close();
    p = await signIn(cx, 'System', 'System');
    const inst = await p.evaluate(async u => { const reg = window.PluginEngine._reg(); try { const b = await reg.installBundle(new URL(u, location.href).href); await reg.startBundle(b.id || b.manifest.id); await window.PluginEngine.persist(); return reg.list().map(x => x.id + ':' + x.state).filter(x => /capex/.test(x)); } catch (e) { return 'ERR ' + e.message; } }, '/capex/plugin/capex_dashboard.mjs'); await p.close();
    p = await signIn(cx, 'GardenWorld', 'GardenAdmin');
    const made = await p.evaluate(async a => { const C = window.__crud, ML = window.ModelLayer, tip = (s, x) => C.withTipQuery(q => q(s, x || [])), steps = [];
      const act = (what, fn) => new Promise(ok => { let r, ops = [], log = []; try { C.withModelTrx((q, env) => { const trx = new ML.Trx(q, env); r = fn(trx) || { ok: true }; ops = r.ok === false ? [] : trx.groupOps(); log = trx.log || []; }); } catch (e) { r = { ok: false, error: e.message }; }
        if (!r || r.ok === false || !ops.length) { steps.push(what + ' REFUSED ' + ((r && (r.error || r.msg)) || 'no change') + ' ' + log.slice(-2).join(' | ').slice(0, 200)); return ok(null); }
        C.applyOpGroup(ops, cr => { steps.push(what + ' ops=' + ops.length + ' committed=' + !!(cr && cr.committed)); ok(cr && cr.committed ? cr : null); }); });
      const save = async (t, f) => { const c = await act('new ' + t, trx => { const s = ML.save(trx, t, null, ML.newPO(trx, t, Object.assign({ ad_client_id: 11, ad_org_id: 11 }, f))); return { ok: s.ok, error: s.error }; }); return c ? tip('SELECT MIN(' + t + '_id) AS i FROM ' + t)[0].i : null; };
      const complete = (t, id) => act('complete ' + t, trx => { trx.update(t, trx.get(t, id), { docaction: 'CO' }); const x = ML.processIt(trx, t, id, 'CO'); return { ok: !!x.ok, error: x.msg }; });
      const pl = tip('SELECT l.* FROM c_projectline l WHERE l.c_project_id=?', [a.pid])[0], v = tip('SELECT b.c_bpartner_id AS b, l.c_bpartner_location_id AS l FROM c_bpartner b JOIN c_bpartner_location l ON l.c_bpartner_id=b.c_bpartner_id WHERE b.isvendor=\'Y\' AND b.c_bpartner_id=114')[0], pr = tip("SELECT m_pricelist_id AS i FROM m_pricelist WHERE issopricelist='N' AND ad_client_id=11 AND c_currency_id=100 ORDER BY isdefault DESC, 1")[0];
      if (!pl || !v || !pr) return { steps: ['no project line, vendor or price list'], pl: !!pl, v: !!v, pr: !!pr };
      const uom = tip('SELECT c_uom_id AS u FROM m_product WHERE m_product_id=?', [pl.m_product_id])[0].u, D = a.day + ' 00:00:00';
      const o = await save('c_order', { c_project_id: a.pid, issotrx: 'N', c_doctypetarget_id: 126, c_doctype_id: 0, c_bpartner_id: v.b, c_bpartner_location_id: v.l, bill_bpartner_id: v.b, bill_location_id: v.l, m_warehouse_id: 103, m_pricelist_id: pr.i, c_currency_id: 100, c_paymentterm_id: 105, dateordered: D, dateacct: D, datepromised: D, salesrep_id: 101 }); if (o == null) return { steps };
      for (const r of tip('SELECT m_pricelist_version_id AS i FROM m_pricelist_version WHERE m_pricelist_id=?', [pr.i])) await act('a price on version ' + r.i, trx => { const x = ML.save(trx, 'm_productprice', null, ML.newPO(trx, 'm_productprice', { ad_client_id: 11, ad_org_id: 0, m_pricelist_version_id: r.i, m_product_id: pl.m_product_id, pricelist: a.price, pricestd: a.price, pricelimit: a.price })); return { ok: x.ok, error: x.error }; });
      const ol = await save('c_orderline', { c_order_id: o, line: 10, c_bpartner_id: v.b, c_bpartner_location_id: v.l, m_product_id: pl.m_product_id, description: pl.description, qtyentered: a.qty, qtyordered: a.qty, priceentered: a.price, priceactual: a.price, pricelist: a.price, c_uom_id: uom, c_tax_id: 104, c_currency_id: 100, m_warehouse_id: 103, dateordered: D, datepromised: D }); if (ol == null) return { steps };
      await act('the project line names its order', trx => { trx.update('c_projectline', trx.get('c_projectline', pl.c_projectline_id), { c_orderpo_id: o }); });
      if (!await complete('c_order', o)) return { steps };
      const io = await save('m_inout', { c_order_id: o, c_project_id: a.pid, c_doctype_id: 122, issotrx: 'N', movementtype: 'V+', c_bpartner_id: v.b, c_bpartner_location_id: v.l, m_warehouse_id: 103, movementdate: D, dateacct: D, deliveryrule: 'A', deliveryviarule: 'P', freightcostrule: 'I', priorityrule: '5' }); if (io == null) return { steps };
      await save('m_inoutline', { m_inout_id: io, line: 10, c_orderline_id: ol, m_product_id: pl.m_product_id, movementqty: a.got, qtyentered: a.got, c_uom_id: uom, m_locator_id: 101 }); await complete('m_inout', io);
      return { steps, done: true, order: o, receipt: io, rows: tip("SELECT o.docstatus AS s, l.qtyordered AS qo, l.qtydelivered AS qd, l.priceactual AS p, l.linenetamt AS net, (SELECT docstatus FROM m_inout WHERE m_inout_id=" + io + ") AS rs FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id WHERE o.c_project_id=? AND o.issotrx='N'", [a.pid]) }; }, { pid: push.pid, qty: QTY, price: PRICE, got: GOT, day: TODAY });
    out('§DASH_OWN_DATA plugin=' + J(inst) + ' project=' + push.pid + ' made=' + J(made));
    const sum = (made.rows || []).reduce((s, r) => [s[0] + Math.round(r.qd * r.p * 100), s[1] + Math.round(r.net * 100)], [0, 0]), sql = ['100:' + (sum[0] / 100).toFixed(2), '100:' + (sum[1] / 100).toFixed(2), '100:' + (sum[0] / sum[1]).toFixed(4)];
    if (!made.done || J(sql) !== J(WANT) || !/ACTIVE/.test(J(inst))) { incon++; out('  §DASH_OWN_W INCONCLUSIVE the ERP page did not make the order, the receipt or the plugin: ' + J(sql) + ' ' + p.errs.slice(0, 2)); await br.close(); end(); }
    const erp = await p.evaluate(ents => { const o = {}; window.__crud.withTipQuery(q => ents.forEach(([e, t, cols]) => { const have = q('PRAGMA table_info("' + t + '")').map(c => String(c.name).toLowerCase()), pick = cols.map(c => have.includes(c.toLowerCase()) ? '"' + c + '"' : 'NULL AS "' + c + '"'); o[e] = have.length ? q('SELECT ' + pick.join(',') + ' FROM "' + t + '"').map(r => JSON.stringify(cols.map(c => r[c.toLowerCase()]))).sort() : null; })); return o; }, A.ENTITIES.map(e => [e, A.COLS[e].table, A.COLS[e].cols]));
    const before = await kept(p); await p.close();

    const d = await dash(cx), after = await kept(d.p);
    ck('O1 the plain address shows this browser\'s own ERP, says so, and keeps the demo file in the list', d.source === 'own' && /own ERP data/.test(d.says || '') && d.list.includes('sqlite') && !d.errs.length, { source: d.source, says: d.says, list: d.list, errs: d.errs.slice(0, 2), log: d.own });
    ck('O2 Work received on the card = the count by SQL from the ERP page\'s rows', J(d.work) === J(sql) && /160\.00/.test(d.text || ''), { card: d.work, sql, text: d.text });
    await d.p.evaluate(h => { location.hash = h; }, '#project/' + push.pid + '/cost'); await d.p.waitForTimeout(1500);
    const cost = await d.p.evaluate(() => [].map.call(document.querySelectorAll('#costTable tbody tr[data-phase]'), t => [t.getAttribute('data-phase')].concat([].map.call(t.querySelectorAll('[data-work]'), e => e.getAttribute('data-value')))));
    ck('O3 the project\'s Cost tab: the phase of the cable\'s step holds the same figure', J(cost) === J([['Pulling', sql[0], sql[2]]]), cost);
    const mine = d.source !== 'own' ? null : await d.p.evaluate(async seed => { const o = await window.CapexAdapters.loadOwn(window.SQL || await window.initSqlJs({ locateFile: () => '../common/lib/sql-wasm.wasm' }), { seedUrl: seed, modules: async () => {} }), r = {}; window.CapexAdapters.ENTITIES.forEach(e => { r[e] = o.unavailable.includes(e) ? null : o[e].map(x => JSON.stringify(window.CapexAdapters.COLS[e].cols.map(c => x[c] === undefined ? null : x[c]))).sort(); }); return r; }, '../erp/ad_seed.db');
    const diff = mine ? A.ENTITIES.filter(e => J(mine[e] || []) !== J(erp[e] || [])).map(e => { const i = (mine[e] || []).findIndex((x, k) => x !== (erp[e] || [])[k]); return [e, (mine[e] || []).length, (erp[e] || []).length, (mine[e] || [])[i], (erp[e] || [])[i]]; }) : ['not read'];
    ck('O4 each of the ' + A.ENTITIES.length + ' tables the Dashboard reads holds the rows the ERP page shows', !diff.length, diff.length ? diff : A.ENTITIES.map(e => e + ' ' + (erp[e] || []).length).join(', '));
    ck('O5 the Dashboard wrote nothing: every store and the pushed file are as they were', J(before) === J(after) && Object.keys(before).length > 3, J(before) === J(after) ? Object.keys(before).length + ' stores' : { before, after }); await d.p.close();

    const f = await dash(cx, '&db=../erp/ad_seed.db&snapshot=__none.json'), l = await dash(cx, '&source=legacy&snapshot=sample/pilot_snapshot.json');
    ck('O6 ?db= opens that file and ?source=legacy the snapshot, each named; the own ERP is not read', f.source === 'sqlite' && /database file ad_seed\.db/.test(f.says || '') && l.source === 'legacy' && /real iDempiere/.test(l.says || '') && !f.own.length && !l.own.length, [f.source, f.says, l.source, l.says]); await f.p.close(); await l.p.close();
    brk = 'nopatch'; const bad = await dash(cx); brk = null;
    ck('O9 the browser\'s ERP cannot be read: the demo file, and the line says both', bad.source === 'sqlite' && /Demo data/.test(bad.says || '') && /could not be read/.test(bad.says || ''), [bad.source, bad.says, bad.own]); await bad.p.close();

    for (const [name, want] of [['before', g => g.source !== 'own'], ['unsigned', g => g.source === 'own'], ['nopack', g => g.source === 'own']]) { if (BASE) break; redN++; brk = name; const g = await dash(cx); brk = null; const caught = want(g) && J(g.work) !== J(sql); if (caught) redSeen++; else fails++;
      out('  §DASH_OWN_RED ' + (caught ? 'caught' : 'NOT CAUGHT') + ' ' + name + ' · ' + J([g.source, g.says, g.work])); await g.p.close(); }
    await cx.close();

    // ── a fresh profile, and one whose ERP was only opened ──
    const c2 = await profile(), n = await dash(c2), dbs = await n.p.evaluate(() => indexedDB.databases().then(x => x.map(y => y.name)));
    ck('O7 a fresh profile: the demo file, said so, and no store is made', n.source === 'sqlite' && /^Demo data .*not your own\.$/.test(n.says || '') && !dbs.length && !n.errs.length, [n.source, n.says, dbs, n.own]); await n.p.close();
    p = await signIn(c2, 'GardenWorld', 'GardenAdmin'); await p.close(); const m = await dash(c2);
    ck('O8 the ERP opened and signed in, no work made: still the demo file', m.source === 'sqlite' && /^Demo data .*not your own\.$/.test(m.says || ''), [m.source, m.says, m.own]);
  } catch (e) { fails++; out('  §DASH_OWN_W FAIL stopped: ' + String(e && e.stack || e).slice(0, 900)); }
  await br.close(); end();
})();
