#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CABLING-FAULTS (spec: bim-compiler prompts/datacentre_cabling.md, FILM REHEARSAL 2, "What must be mended before filming"). READ THE LOG: erp/tests/logs/witness_cabling_faults.log. The exit code is not evidence.
// PROVES: erp/idempiere.html _logKeys and the process result, capex/dash.js projLink
// Method: the real pages in headless Chromium. The project is made by the Viewer's fold (viewer/proj_fold.js) from made-up cables and put where the Viewer's push puts it. One section a fault, each with the page broken as its red control.
// CLAIMS, one a fault:
//   5 ISSUE "Generate PO's result has no link to the order it made, and 500 lines of the same words". Claim: each line of the answer shows the order's date, the order line's number and the order as a link, and the link opens that order
//     (legacy: ProjectGenPO.java addBufferLog(order, DateOrdered, Line, text, Table_ID, Record_ID); ProcessDialog.appendRecordLogInfo draws date, number and a DocumentLink).
//   3 ISSUE "the CAPEX Dashboard plugin is not offered; its address must be typed". Claim: System sees it by name under "Available on this page"; one press installs and starts it, its dashboard rows are there, and it is offered no more.
//   4 ISSUE "the menu's Plugin Manager answers Not available, and the sign-in page's console is read-only until System has signed in and out again". Claim: System, signed in, opens Plugin Manager from the menu, gets the console with its
//     Install button, and the CAPEX Dashboard is installed there without signing out; a tenant's user gets no Plugin Manager in the menu (AD_Form 200015, AccessLevel 4: WPluginManager.java) and no Install button.
//   6 ISSUE "the day sheet of an order that is still a draft is empty and says nothing". Claim: the sheet ends with legacy's own row count, "Row count: 0" when it is empty and the number of its lines when it is not (ZkReportViewer.java:711-715).
//     Legacy gives no reason either: the view RV_WorkSheet takes orders that are completed or closed. A reason would be a change of the plugin's pack, and is not made here.
//   7 ISSUE "the Dashboard's Projects list does not open a project". Claim: in the Projects list and in the Budget list every project's name is a link, and pressing it opens that project's page.
//   1 is no fault: legacy hides the tab "Project Line" at Line Level "Task" too (AD_Tab 797, @ProjectLineLevel@=P; CompositeADTabbox.java:572-580). 2 is proven by W-WORK-STEPS S18 and W-CABLE-ERP C7.
// INCONCLUSIVE, never PASS: a section that judged nothing. Run: node devtools/code-facts/code-facts.js run erp/tests/witness_cabling_faults.js     (FAULTS=5,7 = only those)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), KIT = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract.js'), ROOT = KIT.ootb(), J = JSON.stringify;
const LOGF = path.join(__dirname, 'logs', 'witness_cabling_faults.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const out = s => { process.stdout.write(s + '\n'); fs.appendFileSync(LOGF, s + '\n'); }, ONLY = (process.env.FAULTS || '').split(',').filter(Boolean).map(Number);
const SP = require(path.join(ROOT, 'erp/seed_patch.js')), PF = require(path.join(ROOT, 'viewer/proj_fold.js')), SEQ = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/rates/sequence_rules.json'), 'utf8')).SEQUENCE_RULES;
const TODAY = '2027-01-01', NAME = 'FAULTS_CABLES', CABLES = 3, VENDOR = 114, PRICE = 4;
let brk = null, url = '', br = null;
/** Red controls: one text of one served file put back. A text that is not there stops the section: a control that changes nothing proves nothing. */
const BREAKS = { nokeys: ['/erp/idempiere.html', '_logKeys(res.result, cr); show = draw;', 'show = draw;'],
  nooffer: ['/erp/osgi_console.js', "id: 'org.bimootb.capex', name: 'CAPEX Dashboard'", "id: 'org.bimootb.none', name: 'none'"],
  noform: ['/erp/idempiere.html', "_registerForm('org.adempiere.webui.apps.form.WPluginManager'", "_registerForm('none'"],
  nocount: ['/erp/idempiere.html', 'show: H.show, count: _rowCount }', 'show: H.show }'],
  noprojlink: ['/capex/dash.js', "projLink(p.C_Project_ID, p.Value)", 'esc(p.Value)'] };

/** The project the Viewer pushes: CABLES cables of one step; each line names its cable. */
async function pushedFile() {
  const quiet = console.log; console.log = () => {};
  try {
    const SQL = await require(KIT.nodeModule('sql.js'))(), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ROOT, 'erp/ad_seed.db'))));
    SP.apply(db, fs.readFileSync(path.join(ROOT, 'erp/patches/ad_seed.db.sql'), 'utf8')); ['ad_docvalue_overlay.js', 'ad_taxcat_overlay.js', 'ad_bim_link_overlay.js'].forEach(f => require(path.join(ROOT, 'erp', f)).ensure(db));
    const rows = Array.from({ length: CABLES }, (_, i) => ({ disc: 'CABLE', cls: 'IfcCableSegment', storey: 'L1', count: 1, unit: 'M', qty: 100 + i, rate: 1, cost: 100 + i, taskId: 'pull', guids: ['g' + i], product: { value: 'W-FAULTS-PULL', name: 'Pull the cable', type: 'S', stocked: false }, item: 'T-' + (100 + i) }));
    const r = PF.foldProjectOrder(db, NAME, rows, { seqRules: SEQ, packCurrencyISO: 'USD', clientId: 11, orgId: 11, now: TODAY + ' 10:00:00', schedule: { start: '2026-11-01', phaseSeq: { Pulling: 10 }, tasks: [{ id: 'pull', phase: 'Pulling', storey: 'all', guids: [] }] } });
    return { pid: r.projectId, b64: Buffer.from(db.export()).toString('base64') };
  } finally { console.log = quiet; }
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.sql': 'text/plain' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); let b; try { b = fs.readFileSync(path.join(ROOT, u)); } catch (e) { r.writeHead(404); return r.end(); }
  const x = BREAKS[brk]; if (x && u === x[0]) { const t = b.toString(); if (t.includes(x[1])) { HIT[brk] = 1; } b = Buffer.from(t.split(x[1]).join(x[2])); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b);
}), HIT = {};
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
const open = async (cx, rel) => { const p = await cx.newPage(); p.logs = []; p.errs = []; p.on('console', m => { const t = m.text(); if (t[0] === '§') p.logs.push(t); }); p.on('pageerror', e => p.errs.push(String(e))); let navs = 0; p.on('framenavigated', f => { if (f === p.mainFrame() && navs++ && !f.url().includes('#')) out('  §CABLING_NAV the page went to ' + f.url().replace(url, '') + ' by itself · last log ' + p.logs.slice(-2).join(' | ').slice(0, 300)); }); await p.goto(url + rel, { waitUntil: 'load', timeout: 180000 }); return p; };
/** Signs in. The page sometimes loads itself again just then (seen about one time in four, §CABLING_NAV says it): signed in once more, and not a third time. */
const signIn = (p, client, user) => signInOnce(p, client, user).catch(async e => { if (!/context was destroyed/.test(e.message)) throw e; await sleep(3000); return signInOnce(p, client, user); });
const signInOnce = async (p, client, user) => {
  await p.waitForFunction(() => { const c = document.querySelector('#idmp-login-clients'); return c && c.children.length > 0; }, null, { timeout: 120000 });
  await sleep(800); const C = "#idmp-login-clients .idmp-login-user:has(.nm:text-is('" + client + "'))"; if (!await p.locator(C).isVisible() && await p.locator('#idmp-login-tenants-back').isVisible()) await p.click('#idmp-login-tenants-back');   // the page opens on the tenant used last
  await p.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('" + client + "'))"); await p.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('" + user + "'))"); await p.click('#idmp-login-ok');
  await p.waitForFunction(() => window.APP && window.APP.roleId != null && window.__crud && document.querySelector('#idmp-login').style.display === 'none', null, { timeout: 60000 }); await p.evaluate(() => new Promise(ok => window.__crud.withSidecar ? window.__crud.withSidecar(ok) : ok())); await sleep(3000); return p; };
/** A new browser profile that holds the pushed project, signed in at the ERP page. */
const erpWith = async push => { const cx = await br.newContext({ viewport: { width: 1500, height: 900 }, serviceWorkers: 'block' }), s = await open(cx, '/capex/dash.css');
  await s.evaluate(async b64 => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), d = await (await navigator.storage.getDirectory()).getDirectoryHandle('bim_analysis', { create: true }), w = await (await d.getFileHandle('bim_project_orders.db', { create: true })).createWritable(); await w.write(bin); await w.close(); }, push.b64); await s.close();
  const p = await signIn(await open(cx, '/erp/idempiere.html'), 'GardenWorld', 'GardenAdmin'); p.cx = cx; return p; };
const menu = async (p, name) => { await p.evaluate(n => { const f = document.getElementById('idmp-search'); f.value = n; f.dispatchEvent(new Event('input', { bubbles: true })); }, name); await sleep(600);
  const hit = await p.evaluate(n => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), e => e.textContent.replace(/\s+/g, ' ').trim().endsWith(n)); if (r) r.click(); return !!r; }, name); if (!hit) throw new Error('not in the menu: ' + name); await sleep(1500); };
/** What a person adds by hand before Generate PO: the contractor and his price, on the product. Through the page's model layer and signed log. */
const addVendor = (p, pid) => p.evaluate(async a => { const C = window.__crud, ML = window.ModelLayer, tip = (s, x) => C.withTipQuery(q => q(s, x || [])), said = [];
  const act = (what, fn) => new Promise(ok => { let r, ops = []; C.withModelTrx((q, env) => { const trx = new ML.Trx(q, env); r = fn(trx); ops = r && r.ok !== false ? trx.groupOps() : []; }); if (!ops.length) { said.push(what + ' refused ' + (r && r.error)); return ok(); } C.applyOpGroup(ops, cr => { said.push(what + ' ' + !!(cr && cr.committed)); ok(); }); });
  const save = (t, f) => act(t, trx => ML.save(trx, t, null, ML.newPO(trx, t, Object.assign({ ad_client_id: 11, ad_org_id: 0 }, f))));
  const m = tip('SELECT DISTINCT m_product_id AS i FROM c_projectline WHERE c_project_id=?', [a.pid]);
  for (const x of m) { await save('m_product_po', { m_product_id: x.i, c_bpartner_id: a.vendor, c_currency_id: 100, pricepo: a.price, pricelist: a.price, iscurrentvendor: 'Y', vendorproductno: 'V-1' });
    for (const v of tip("SELECT v.m_pricelist_version_id AS i FROM m_pricelist_version v JOIN m_pricelist l ON l.m_pricelist_id=v.m_pricelist_id WHERE l.ad_client_id=11 AND l.isactive='Y'")) await save('m_productprice', { m_pricelist_version_id: v.i, m_product_id: x.i, pricelist: a.price, pricestd: a.price, pricelimit: a.price }); }
  return said; }, { pid, vendor: VENDOR, price: PRICE });
const runProc = async (p, name, set) => { await menu(p, name); for (const k of Object.keys(set)) { await p.waitForSelector('[data-proc-param="' + k + '"]', { timeout: 30000 }); await p.locator('[data-proc-param="' + k + '"]').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, String(set[k])); await sleep(400); } await p.click('[data-proc-run]'); };

/** Each section gives rows {claim, ok, got}. The same function runs on the page as it stands and on the broken page. */
const FAULT = {
  5: { red: 'nokeys', rows: async push => { const p = await erpWith(push), R = [], ck = (claim, ok, got) => R.push({ claim, ok: !!ok, got: J(got === undefined ? '' : got).slice(0, 600) });
    try {
      const made = await addVendor(p, push.pid); await runProc(p, 'Generate PO from Project', { C_Project_ID: push.pid }); await p.waitForSelector('.idmp-procresult', { timeout: 120000 }); await sleep(1500);
      const g = await p.evaluate(pid => { const q = (s, x) => window.__crud.withTipQuery(f => f(s, x || [])); return { chip: document.querySelector('.idmp-procresult .ok-chip').textContent, msg: document.querySelector('.idmp-procresult .msg').textContent,
        rows: [].map.call(document.querySelectorAll('.idmp-procresult .pl-row'), r => { const a = r.querySelector('a.pl-link'), t = c => (r.querySelector(c) || {}).textContent || null; return { date: t('.pl-date'), num: t('.pl-num'), link: a && a.textContent, win: a && a.dataset.zoomWindow, rec: a && a.dataset.zoomRecord }; }),
        orders: q("SELECT c_order_id AS id, documentno AS no, dateordered AS d FROM c_order WHERE c_project_id=? AND issotrx='N'", [pid]), lines: q("SELECT l.line AS n FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id WHERE o.c_project_id=? ORDER BY l.line", [pid]).map(x => String(x.n)) }; }, push.pid), o = g.orders[0] || {};
      ck('one order of ' + CABLES + ' lines is made', g.orders.length === 1 && g.lines.length === CABLES, { made, chip: g.chip, msg: g.msg, orders: g.orders, lines: g.lines });
      ck('each line is a link to that order, in the Purchase Order window', g.rows.length === CABLES && g.rows.every(r => r.win === '181' && r.rec === String(o.id) && r.link === 'Purchase Order:' + o.no), g.rows);
      ck('each line shows the order line\'s number and the date ordered', J(g.rows.map(r => r.num)) === J(g.lines) && g.rows.every(r => /\d/.test(r.date || '')), g.rows.map(r => [r.date, r.num]));
      const a = p.locator('.idmp-procresult a.pl-link').first(); if (await a.count()) { await a.click(); await sleep(4000); }
      const at = await p.evaluate(() => ((document.querySelector('input[data-col="documentno"]') || {}).value || '') + '|' + ((document.querySelector('.idmp-procresult') || {}).offsetParent ? 'result' : 'window'));
      ck('pressed, the order opens', o.no && at === o.no + '|window', { at, zoom: p.logs.filter(t => /^§ZOOM /.test(t)).slice(-1)[0], errs: p.errs.slice(0, 2) });
    } finally { await p.cx.close(); } return R; } },
  3: { red: 'nooffer', rows: async () => { const cx = await br.newContext({ viewport: { width: 1500, height: 900 }, serviceWorkers: 'block' }), R = [], ck = (claim, ok, got) => R.push({ claim, ok: !!ok, got: J(got).slice(0, 600) });
    try { const p = await signIn(await open(cx, '/erp/idempiere.html'), 'System', 'System'); await p.evaluate(() => window.PluginRelease.open()); await p.waitForSelector('#pr-root .oc', { timeout: 60000 });
      const offers = () => p.evaluate(() => ({ offers: [].map.call(document.querySelectorAll('#pr-root [data-oc-offerrow]'), e => e.getAttribute('data-oc-offerrow') + ' ' + e.querySelector('b').textContent), there: [].map.call(document.querySelectorAll('#pr-root .oc-t tbody tr'), r => r.textContent.replace(/\s+/g, ' ')).filter(t => /capex/i.test(t)), rows: window.__idmpDb.exec('SELECT COUNT(*) FROM pa_measurecalc')[0].values[0][0] }));
      const a = await offers(); ck('the CAPEX Dashboard is offered by its name', a.offers.some(x => x === 'org.bimootb.capex CAPEX Dashboard') && !a.there.length, a);
      const b = p.locator('#pr-root [data-oc-offer="org.bimootb.capex"]'); if (await b.count()) { await b.click(); await p.waitForFunction(() => /CAPEX/.test((document.querySelector('#pr-root .oc-t') || {}).textContent || ''), null, { timeout: 120000 }).catch(() => {}); await sleep(3000); }
      const z = await offers(); ck('one press: installed, Active, its rows there, offered no more', z.there.length === 1 && /Active/.test(z.there[0]) && z.rows > a.rows && !z.offers.some(x => /capex/.test(x)), { before: a.rows, after: z, errs: p.errs.slice(0, 2) });
    } finally { await cx.close(); } return R; } },
  4: { red: 'noform', rows: async () => { const cx = await br.newContext({ viewport: { width: 1500, height: 900 }, serviceWorkers: 'block' }), R = [], ck = (claim, ok, got) => R.push({ claim, ok: !!ok, got: J(got).slice(0, 600) });
    try { const p = await signIn(await open(cx, '/erp/idempiere.html'), 'System', 'System'); await menu(p, 'Plugin Manager'); await sleep(1500);
      const see = q => q.evaluate(() => { const c = document.getElementById('idmp-content'); return { text: c.textContent.replace(/\s+/g, ' ').slice(0, 160), install: !!c.querySelector('[data-oc-installtoggle]'), bundles: c.querySelectorAll('.oc-t tbody tr').length, capex: [].map.call(c.querySelectorAll('.oc-t tbody tr'), r => r.textContent).filter(t => /capex/i.test(t)).join() }; });
      const a = await see(p); ck('System: the menu opens the console with Install', a.install && a.bundles > 5 && !/Not available/.test(a.text), a);
      const b = p.locator('#idmp-content [data-oc-offer="org.bimootb.capex"]'); if (await b.count()) { await b.click(); await p.waitForFunction(() => /CAPEX/.test((document.querySelector('#idmp-content .oc-t') || {}).textContent || ''), null, { timeout: 120000 }).catch(() => {}); await sleep(3000); }
      const z = await see(p); ck('the CAPEX Dashboard is installed from there, Active', /Active/.test(z.capex), { capex: z.capex, errs: p.errs.slice(0, 2) }); await p.close();
      const g = await signIn(await open(cx, '/erp/idempiere.html'), 'GardenWorld', 'GardenAdmin'), none = await menu(g, 'Plugin Manager').then(() => false, e => /not in the menu/.test(e.message)); await g.evaluate(() => window.PluginRelease.open()); await g.waitForSelector('#pr-root .oc', { timeout: 60000 });
      const w = await g.evaluate(() => ({ install: !!document.querySelector('#pr-root [data-oc-installtoggle]'), readonly: !!document.querySelector('#pr-root [data-oc-readonly]'), capex: [].map.call(document.querySelectorAll('#pr-root .oc-t tbody tr'), r => r.textContent).filter(t => /capex/i.test(t)).join() }));
      ck('a tenant\'s user: not in the menu, and the console stays read-only', none && !w.install && w.readonly, { none, w });
      ck('what System installed is there for the next person in this browser', /Active/.test(w.capex), w.capex);
    } finally { await cx.close(); } return R; } },
  6: { red: 'nocount', rows: async push => { const p = await erpWith(push), R = [], ck = (claim, ok, got) => R.push({ claim, ok: !!ok, got: J(got).slice(0, 600) });
    try {
      // a day on a line of each order of the shipped company: one completed (the base holds it), one made a draft by Generate PO
      const made = await addVendor(p, push.pid); await runProc(p, 'Generate PO from Project', { C_Project_ID: push.pid }); await p.waitForSelector('.idmp-procresult', { timeout: 120000 }); await sleep(1500);
      const plan = (sql, day) => p.evaluate(async a => { const C = window.__crud, ML = window.ModelLayer, l = C.withTipQuery(q => q(a.sql, []))[0]; if (!l) return null; let ops = []; C.withModelTrx((q, env) => { const trx = new ML.Trx(q, env); const r = ML.save(trx, 'r_request', null, ML.newPO(trx, 'r_request', { ad_client_id: 11, ad_org_id: 11, r_requesttype_id: 990001, summary: 'witness', ad_table_id: 260, record_id: l.i, datestartplan: a.day + ' 00:00:00', salesrep_id: 101, priority: '5', duetype: '5', confidentialtype: 'A', confidentialtypeentry: 'A' })); ops = r.ok === false ? [] : trx.groupOps(); l.why = r.error; });
        if (ops.length) await new Promise(ok => C.applyOpGroup(ops, ok)); return Object.assign(l, { ops: ops.length }); }, { sql, day });
      const draft = await plan("SELECT l.c_orderline_id AS i, o.docstatus AS s, o.c_bpartner_id AS b FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id WHERE o.c_project_id=" + push.pid + ' ORDER BY l.line', '2027-03-01');
      const done = await plan("SELECT l.c_orderline_id AS i, o.docstatus AS s, o.c_bpartner_id AS b FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id WHERE o.issotrx='N' AND o.docstatus='CO' AND o.ad_client_id=11 ORDER BY l.c_orderline_id", '2027-03-02');
      const sheet = async (b, day) => { await runProc(p, 'Work Order Day Sheet', { C_BPartner_ID: b, DateStartPlan: day }); await p.waitForFunction(() => document.getElementById('reportPanel') && document.getElementById('reportPanel').classList.contains('open'), null, { timeout: 60000 }); await sleep(500);
        const g = await p.evaluate(() => { const P = document.getElementById('reportPanel'), c = P.querySelector('.rpcount'); return { rows: P.querySelectorAll('tbody tr').length, count: c && c.offsetParent ? c.textContent : null }; }); await p.evaluate(() => window.__report.close()); return g; };
      const a = await sheet(draft.b, '2027-03-01'), z = await sheet(done.b, '2027-03-02');
      ck('a planned line of a draft order: no row, and the sheet says Row count: 0', draft.s === 'DR' && draft.ops > 0 && a.rows === 0 && a.count === 'Row count: 0', { made: made.length, draft, a });
      ck('a planned line of a completed order: its row, and Row count: 1', done.ops > 0 && z.rows === 1 && z.count === 'Row count: 1', { done, z, errs: p.errs.slice(0, 2) });
    } finally { await p.cx.close(); } return R; } },
  7: { red: 'noprojlink', rows: async () => { const cx = await br.newContext({ viewport: { width: 1500, height: 900 }, serviceWorkers: 'block' }), R = [], p = await open(cx, '/capex/index.html?today=' + TODAY + '&snapshot=__none.json&db=../erp/ad_seed.db');
    try { await p.waitForFunction(() => window.__capex && window.__capex.rendered, null, { timeout: 120000 });
      for (const list of ['projects', 'budget']) { await p.evaluate(h => { location.hash = h; }, '#' + list); await p.waitForSelector('table[data-tile="' + list + '"]', { timeout: 30000 });
        const rows = await p.$$eval('table[data-tile="' + list + '"] tr[data-project]', t => t.map(r => ({ id: r.dataset.project, name: r.cells[0].textContent, href: (r.cells[0].querySelector('a') || { getAttribute: () => null }).getAttribute('href') })));
        R.push({ claim: list + ': every project is a link to its own page', ok: rows.length > 0 && rows.every(r => r.href === '#project/' + r.id), got: J(rows) });
        const last = rows[rows.length - 1], a = p.locator('table[data-tile="' + list + '"] tr[data-project="' + last.id + '"] a.open'); if (await a.count()) { await a.click(); await sleep(1200); }
        const at = await p.evaluate(() => [location.hash, (document.querySelector('.ppage .pcrumb b') || {}).textContent || null]); R.push({ claim: list + ': pressed, that project\'s page opens', ok: at[0] === '#project/' + last.id && at[1] === last.name, got: J({ pressed: last, at, errs: p.errs.slice(0, 2) }) }); }
    } finally { await cx.close(); } return R; } }
};

(async () => {
  const push = await pushedFile(); await new Promise(ok => server.listen(0, '127.0.0.1', ok)); url = 'http://127.0.0.1:' + server.address().port;
  br = await require(KIT.nodeModule('playwright')).chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }); let bad = 0, n = 0;
  for (const k of Object.keys(FAULT).map(Number).filter(x => !ONLY.length || ONLY.includes(x))) {
    const F = FAULT[k]; let rows = [], red = [], why = '';
    try { rows = await F.rows(push); brk = F.red; red = await F.rows(push).catch(e => [{ claim: 'the broken page stopped: ' + e.message.split('\n')[0], ok: false, got: '' }]); if (!HIT[F.red]) why = 'the red control changed nothing: ' + F.red; } catch (e) { why = String(e.stack || e).slice(0, 600); } brk = null;
    rows.forEach(r => out('  §CABLING_FAULTS fault=' + k + ' ' + (r.ok ? 'PASS' : 'FAIL') + ' ' + r.claim + ' · ' + r.got)); red.filter(r => !r.ok).forEach(r => out('  §CABLING_RED fault=' + k + ' caught: ' + r.claim + ' · ' + r.got.slice(0, 200)));
    const v = why || !rows.length ? null : Witness('CABLING_FAULT_' + k).population(() => rows).schema({ type: 'object', required: ['claim', 'ok', 'got'], properties: { claim: { type: 'string', minLength: 5 }, ok: { type: 'boolean' }, got: { type: 'string' } } }).invariant('every claim of fault ' + k + ' holds', R => R.every(r => r.ok)).redControl(() => red).run(out);
    const verdict = !v ? 'INCONCLUSIVE' : v.fail ? 'FAIL' : 'PASS'; if (verdict !== 'PASS') bad = Math.max(bad, verdict === 'FAIL' ? 2 : 1); n++;
    out('§CABLING_FAULTS fault=' + k + ' judged=' + rows.length + ' fail=' + rows.filter(r => !r.ok).length + ' red=' + F.red + ':' + (red.some(r => !r.ok) ? 'caught' : 'NOT-CAUGHT') + (why ? ' why=' + J(why) : '') + ' load=' + fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0] + ' verdict=' + verdict);
  }
  await br.close(); const V = !n ? 'INCONCLUSIVE' : ['PASS', 'INCONCLUSIVE', 'FAIL'][bad]; out('§CABLING_FAULTS_ALL faults=' + n + ' verdict=' + V); process.exit(V === 'PASS' ? 0 : V === 'FAIL' ? 1 : 2);
})().catch(e => { out('§CABLING_FAULTS_ALL verdict=INCONCLUSIVE why=' + J(String(e.stack || e).slice(0, 600))); process.exit(2); });
