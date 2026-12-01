#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-SHELL-LIVE (bim-compiler prompts/EINVOICE_MY.md §6 E1 SPEC, the page half of W-EINV-SHELL). READ THE LOG: every verdict is a §EINVL line; the exit code is not the evidence.
// THE ISSUE: W-EINV-SHELL proves the bundle on the registry in Node. Nothing there proves the REAL page: that the System Administrator can Start the install-only bundle from
//   Plugins & Releases, that Start makes NO table and runs NO code (lazy), that the menu leaf under Quote-to-Invoice opens the window through the GENERIC AD engine for a client
//   admin, that this first open is what makes the tables (the page's own lazy seam, idempiere.html _needBundles), and that the grid shows the dictionary's displayed fields.
// SPEC (one plain GardenWorld page; every step a click on the page's own console / menu; expectations from the DICTIONARY):
//   L0 fresh profile: bundle org.kernel.einvoice-my INSTALLED (install-only), no lhdn_ table, 0 rows in band 9547001-9547999.
//   L1 System Administrator (role 0) -> Plugins & Releases -> Start: state STARTING, band rows = the count the manifest declares, still NO lhdn_ table and no §EINV-SHELL activate line.
//   L2 GardenWorld Admin (role 102): the leaf 9547001 is in the menu under Quote-to-Invoice (Sales); clicking it opens the window: §EINV-SHELL activate created=2 logged,
//      both lhdn_ tables now in sqlite_master, state ACTIVE, the grid headers cover every IsDisplayedGrid AD_Field of tab 9547001 (X of N), the tab strip = [e-Invoice, Sources].
//   L3 0 page errors.
//   L4 (E2, §9): a fresh page's Complete files the sale; the register shows it.  L5 (E2b, §10): the register shows Status "Prepared" (not PR); the Invoice (Customer) window opened on the sale
//      offers the e-Invoice tab and, switched to without Save, shows the one consolidated e-invoice the sale is in.
//   L6 (E3a, §11.3): Organization > Organization Info and Tax Rate show the plugin's LHDN fields by name.
//   L7 (E3b, §13.2 B8 on the real page): with the seller's LHDN facts typed (the page's own save path), the menu leaf "Make e-Invoice batch file" opens the GENERIC parameter form; Run for HQ /
//      November hands the user a real browser DOWNLOAD (Playwright's download event) whose Documents sheet, read back by SheetJS, holds CONS-2026-11-11 with the typed MSIC; the e-invoice is now
//      Filed with BatchFile = the downloaded file's name; the page says what it filed; 0 page errors.
//   L8 (E4, §14.2 Live): LHDN's Documents export (built as the portal's code builds it) answering CONS-2026-11-11 Valid, DROPPED on the ERP, is claimed by the plugin through the door's generic claim
//      (§DOOR-CLAIM by=lhdn-answer state=recorded), the drop's words say it was recorded, the register row is Valid with its UUID and link; a supplier's MyInvois Get Document dropped after it is
//      NOT claimed (§DOOR-CLAIM state=passed) and the door reads it as before (§DOOR-DROP-BARE); 0 page errors.
//   L9 (E4b, §15.2 Live): the books given W-MYINVOIS's purchase price list + 8 % tax (their own saves); a supplier's MyInvois Get Document dropped DRAFTS the purchase invoice (the dialog answered
//      OK as a user would) and the door's `filed` notice records it (§DOOR-FILED by=lhdn-answer, §EINV-RECEIVE recorded=, words "Recorded in the e-Invoice register"); the purchase invoice
//      window opened on it offers the e-Invoice tab and shows it; an export saying Cancelled for its UUID, dropped -> the row CA ("Cancelled by the supplier"); 0 page errors.
//   L10 (E5, §17.2 Live): an INDIVIDUAL sale (a TaxID buyer with its LHDN facts, typed through the page's own saves) completed in the window -> its own e-invoice; filed by "Make e-Invoice
//      batch file" (the menu, a real download); answered Valid by a dropped export (E4) -> the Invoice (Customer) window's Print shows the "LHDN e-Invoice" block, whose QR image - drawn to a canvas
//      IN THE PAGE and decoded by the vendored jsQR - equals the validation link; 0 page errors.
// Run: node erp/tests/witness_einv_shell_live.js 2>&1 | tee <scratch>/einv_shell_live.log
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), url = require('url');
const ROOT = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml' };
function reqPw() { try { return require('playwright'); } catch (e) { return require('/home/red1/bim-ootb/tests/node_modules/playwright'); } }
let judged = 0, fails = 0; const ARMS = {};
function verdict(arm, ok, label, detail) { judged++; ARMS[arm] = ARMS[arm] || 0; if (!ok) { fails++; ARMS[arm]++; } console.log('  §EINVL-CHECK ' + arm + ' ' + (ok ? 'OK' : 'FAIL') + ' ' + label + (ok || !detail ? '' : ' got=' + detail)); }
const J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BUNDLE = 'org.kernel.einvoice-my', LEAF = 9547001, TAB = 9547001;

(async function () {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(ROOT, p === '/' ? '/erp/idempiere.html' : p);
    if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await reqPw().chromium.launch({ args: ['--disable-gpu'] });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const pg = await ctx.newPage(), logs = [], errs = [];
  pg.on('console', (m) => { const t = m.text(); logs.push(t); if (/§EINV|§PLUGIN-(START|ACTIVATE)/.test(t) && /einvoice|EINV/.test(t)) console.log('    ' + t); });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(base + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
  await pg.waitForFunction(() => !!window.__idmpDb && document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 120000 });
  await sleep(2500);   // the built-in bundles install after boot (plugin_overlay _builtins)
  const db = (sql) => pg.evaluate((q) => { const r = window.__idmpDb.exec(q); if (!r.length) return []; const cols = r[0].columns; return r[0].values.map((v) => { const o = {}; cols.forEach((c, i) => { o[c.toLowerCase()] = v[i]; }); return o; }); }, sql);
  const state = () => pg.evaluate((id) => { const r = window.PluginEngine && window.PluginEngine._reg(); const b = r && r.list().filter((x) => x.id === id)[0]; return b ? b.state : null; }, BUNDLE);
  const lhdn = async () => (await db("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'lhdn_%' ORDER BY 1")).map((r) => r.name);
  const band = async () => Number((await db("SELECT (SELECT count(*) FROM ad_table WHERE ad_table_id BETWEEN 9547001 AND 9547999)+(SELECT count(*) FROM ad_column WHERE ad_column_id BETWEEN 9547001 AND 9547999)+(SELECT count(*) FROM ad_window WHERE ad_window_id BETWEEN 9547001 AND 9547999)+(SELECT count(*) FROM ad_tab WHERE ad_tab_id BETWEEN 9547001 AND 9547999)+(SELECT count(*) FROM ad_field WHERE ad_field_id BETWEEN 9547001 AND 9547999)+(SELECT count(*) FROM ad_menu WHERE ad_menu_id BETWEEN 9547001 AND 9547999) AS n"))[0].n);
  const activations = () => logs.filter((l) => /§EINV-SHELL activate/.test(l));
  async function login(client, user, role, first) {
    if (!first) { await pg.click('#idmp-switch-btn'); await sleep(600); }
    if (await pg.isVisible('#idmp-login-clients')) await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('" + client + "'))");
    await pg.waitForSelector('#idmp-login-users .idmp-login-user', { timeout: 15000 });
    await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('" + user + "'))"); await pg.waitForSelector('#idmp-login-step2:visible');
    if (role != null) await pg.selectOption('#idmp-login-role', String(role));
    await pg.click('#idmp-login-ok');
    await pg.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 60000 }); await sleep(1500);
    return pg.evaluate(() => window.APP.roleId);
  }

  // L0
  const s0 = await state(), t0 = await lhdn(), b0 = await band();
  verdict('L0', s0 === 'INSTALLED' && !t0.length && b0 === 0, 'fresh profile: bundle ' + s0 + ' (install-only), no lhdn_ table, ' + b0 + ' band rows', J({ s0, t0, b0 }));

  // L1
  const r0 = await login('System', 'System', null, true);
  await pg.evaluate(() => window.PluginRelease.open()); await pg.waitForSelector('#pr-osgi table.oc-t', { timeout: 10000 }); await sleep(600);
  const hasBtn = await pg.$('[data-oc-start="' + BUNDLE + '"]');
  if (hasBtn) { await pg.click('[data-oc-start="' + BUNDLE + '"]'); await sleep(3000); }
  await pg.evaluate(() => window.PluginRelease.close());
  const s1 = await state(), t1 = await lhdn(), b1 = await band();
  const mf = (await import(url.pathToFileURL(path.join(ROOT, 'erp/plugins/einvoice_my.mjs')).href)).manifest, BAND_TABLES = ['ad_table', 'ad_column', 'ad_window', 'ad_tab', 'ad_field', 'ad_menu'];
  const expect = mf.dictionary.filter((d) => BAND_TABLES.indexOf(d.table) >= 0).reduce((n, d) => n + d.rows.length, 0);   // the rows the bundle itself declares for the six counted tables
  verdict('L1', r0 === 0 && !!hasBtn && s1 === 'STARTING' && b1 === expect && !t1.length && activations().length === 0,
    'System Administrator (role ' + r0 + ') Starts it in Plugins & Releases: ' + s1 + ', ' + b1 + ' of the ' + expect + ' declared band rows staged, no lhdn_ table, no code run', J({ r0, hasBtn: !!hasBtn, s1, b1, t1, act: activations() }));

  // L2
  const r2 = await login('GardenWorld', 'GardenAdmin', 102, false);
  const leaf = await pg.evaluate((a) => { const lf = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + a + '"]'); if (!lf) return null;
    let n = lf.parentElement, parent = null; while (n && n.id !== 'idmp-tree') { if (n.classList && n.classList.contains('idmp-node')) { n.classList.add('open'); const h = n.querySelector(':scope > .idmp-row'); if (!parent && h && h !== lf) parent = h.innerText.trim(); } n = n.parentElement; }
    return { parent }; }, LEAF);
  verdict('L2', r2 === 102 && !!leaf && /Quote-to-Invoice/.test(String(leaf.parent)), 'as GardenWorld Admin the menu has the leaf under "' + (leaf && leaf.parent) + '"', J({ r2, leaf }));
  await pg.evaluate((a) => document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + a + '"]').click(), LEAF);
  await pg.waitForSelector('#idmp-toolbar [data-tb="new"]', { timeout: 30000 }).catch(() => {}); await sleep(2500);
  const s2 = await state(), t2 = await lhdn(), act = activations();
  verdict('L2', s2 === 'ACTIVE' && t2.length === 2 && act.length === 1 && /created=2/.test(act[0]), 'opening the window is the first demand: ' + s2 + ', tables ' + J(t2) + ', "' + (act[0] || '') + '"', J({ s2, t2, act }));
  const disp = (await db("SELECT name FROM ad_field WHERE ad_tab_id=" + TAB + " AND isdisplayedgrid='Y' AND isactive='Y' ORDER BY seqnogrid, seqno")).map((r) => r.name);
  const grid = await pg.evaluate(() => { const t = Array.prototype.filter.call(document.querySelectorAll('#idmp-content table'), (x) => /e-Invoice No/.test(x.innerText))[0]; if (!t) return null;
    return { head: Array.prototype.map.call(t.querySelectorAll('thead th'), (h) => h.innerText.trim()).filter(Boolean), rows: t.querySelectorAll('tbody tr').length,
      tabs: Array.prototype.map.call((document.querySelector('#idmp-tabstrip') || { children: [] }).children, (c) => c.innerText.trim()) }; });
  const covered = grid ? disp.filter((n) => grid.head.some((h) => h === n || h.indexOf(n) === 0)) : [];
  console.log('§EINVL-GRID head=' + J(grid && grid.head) + ' displayed=' + disp.length + ' covered=' + covered.length);
  verdict('L2', !!grid && disp.length > 5 && covered.length === disp.length, 'the generic grid shows the window: headers cover ' + covered.length + ' of ' + disp.length + ' grid AD_Field names (IsDisplayedGrid Y)', J({ missing: disp.filter((n) => covered.indexOf(n) < 0), head: grid && grid.head }));
  verdict('L2', !!grid && grid.tabs.length === 2 && /e-Invoice/.test(grid.tabs[0]) && /Sources/.test(grid.tabs[1]), 'the tab strip offers ' + J(grid && grid.tabs) + ' (the window\'s 2 tabs, in order)', J(grid));

  // L4 (E2, EINVOICE_MY §9): a FRESH page of the same profile restores the bundle asleep (STARTING); ONE sales invoice completed through the page's own save path (__crud.modelRun, table c_invoice) must
  //   wake the bundle BEFORE the save runs (crud_overlay _needThen), file the sale in that same save, and the e-Invoice window must then show the row. HQ is put in Malaysia first (the books' own saves).
  const pg2 = await ctx.newPage(), logs2 = [], errs2 = []; pg2.on('console', (m) => logs2.push(m.text())); pg2.on('pageerror', (e) => errs2.push(e.message));
  await pg2.goto(base + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
  await pg2.waitForFunction(() => !!window.__idmpDb && document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 120000 }); await sleep(2500);
  const st2 = () => pg2.evaluate((id) => { const r = window.PluginEngine && window.PluginEngine._reg(); const b = r && r.list().filter((x) => x.id === id)[0]; return b ? b.state : null; }, BUNDLE);
  const s4a = await st2();
  await pg2.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg2.waitForSelector('#idmp-login-users .idmp-login-user', { timeout: 15000 });
  await pg2.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg2.waitForSelector('#idmp-login-step2:visible'); await pg2.selectOption('#idmp-login-role', '102');
  await pg2.evaluate(() => { const o = document.getElementById('idmp-login-org'); if (o) { o.value = '11'; o.dispatchEvent(new Event('change')); } }); await pg2.click('#idmp-login-ok');
  await pg2.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 60000 }); await sleep(1500);
  // writes through the page's own save path (withModelTrx + applyOpGroup = what a window's Save commits; witness_xml_drop.js setOurs), the Complete through the window's own doc-action entry (__crud.process)
  const save = (body) => pg2.evaluate((b) => new Promise((res) => { const C = window.__crud, ML = window.ModelLayer, box = { ops: null, err: null, out: null }; const fn = new Function('trx', 'ML', b);
    try { C.withModelTrx((query, env) => { const trx = new ML.Trx(query, env); box.out = fn(trx, ML); box.ops = trx.groupOps(); }); } catch (x) { box.err = String(x && x.message || x); }
    if (!box.ops) { res({ ok: false, err: box.err }); return; } C.applyOpGroup(box.ops, (cr) => res({ ok: !!(cr && cr.committed), err: box.err, out: box.out })); }), body);
  const tipQ = (sql) => pg2.evaluate((s) => window.__crud.withTipQuery((qq) => qq(s, [])), sql);
  const setupR = await save("ML.po(trx, 'c_location', 114).set('c_country_id', 238).saveEx(); ML.newRecord(trx, 'm_pricelist', { ad_org_id: 0, name: 'Sales MYR', c_currency_id: 301, issopricelist: 'Y', isdefault: 'N', priceprecision: 2, istaxincluded: 'N', enforcepricelimit: 'N' }).saveEx(); return 1;");
  const s4b = await st2();
  const draftR = await save(`const H = trx.q('SELECT * FROM c_invoice WHERE c_invoice_id=109')[0], L = trx.q('SELECT * FROM c_invoiceline WHERE c_invoice_id=109')[0], PL = trx.q("SELECT m_pricelist_id FROM m_pricelist WHERE name='Sales MYR'")[0];
    const f = {}; Object.keys(H).forEach((c) => { if (!/^(c_invoice_id|c_invoice_uu|documentno|docstatus|docaction|processed|posted|processing|ispaid|totallines|grandtotal|created|updated|c_order_id|ref_invoice_id|reversal_id|isapproved)$/.test(c) && H[c] != null) f[c] = H[c]; });
    Object.assign(f, { ad_org_id: 11, c_bpartner_id: 117, c_bpartner_location_id: trx.q('SELECT c_bpartner_location_id AS l FROM c_bpartner_location WHERE c_bpartner_id=117 ORDER BY 1')[0].l, m_pricelist_id: PL.m_pricelist_id, c_currency_id: 301, dateinvoiced: '2026-11-05 00:00:00', dateacct: '2026-11-05 00:00:00', docstatus: 'DR', docaction: 'CO', description: 'W-EINV-SHELL-LIVE L4' });
    const inv = ML.newRecord(trx, 'c_invoice', f).saveEx(), lf = {}; Object.keys(L).forEach((c) => { if (!/^(c_invoiceline_id|c_invoiceline_uu|c_invoice_id|linenetamt|linetotalamt|taxamt|created|updated|c_orderline_id|m_inoutline_id|processed)$/.test(c) && L[c] != null) lf[c] = L[c]; });
    Object.assign(lf, { ad_org_id: 11, c_invoice_id: inv.id(), qtyentered: 1, qtyinvoiced: 1, priceentered: 42, priceactual: 42, pricelist: 42, c_tax_id: 104 }); ML.newRecord(trx, 'c_invoiceline', lf).saveEx(); return 1;`);
  await sleep(1500); const dr = (await tipQ("SELECT c_invoice_id AS id, documentno AS no, docstatus AS st FROM c_invoice WHERE description='W-EINV-SHELL-LIVE L4'"))[0] || {}, n4 = logs2.length;
  await pg2.evaluate((id) => window.__crud.process('c_invoice', id, 'CO', { from: 'DR', to: 'CO', outcome: 'success' }), dr.id);
  for (let t = 0; t < 60 && !logs2.slice(n4).some((l) => /§EINV-FILE|§MODEL-DOCACTION table=c_invoice/.test(l)); t++) await sleep(500);
  const done = (await tipQ("SELECT docstatus AS st FROM c_invoice WHERE description='W-EINV-SHELL-LIVE L4'"))[0] || {}, saleR = { ok: done.st === 'CO', draft: draftR.ok, id: dr.id, no: dr.no, st: done.st };
  await sleep(2500); const s4c = await st2(), L4 = logs2.slice(n4), iReady = L4.findIndex((l) => /^§EINV-E2 ready/.test(l)), iFile = L4.findIndex((l) => /^§EINV-FILE invoice=\S+ kind=consolidated/.test(l));
  console.log('§EINVL-L4 states=' + J([s4a, s4b, s4c]) + ' setup=' + J(setupR) + ' sale=' + J(saleR) + ' ready@' + iReady + ' file@' + iFile + ' ' + J(L4.filter((l) => /§EINV/.test(l)).slice(0, 4)));
  verdict('L4', s4a === 'STARTING' && s4b === 'STARTING' && setupR.ok, 'a fresh page restores the plugin asleep (STARTING), still asleep after a save that touches no invoice', J({ s4a, s4b, setupR }));
  verdict('L4', saleR.ok && s4c === 'ACTIVE' && iReady >= 0 && iFile > iReady, 'the window\'s own Complete (__crud.process) completed the sale; the plugin, asleep after the setup save, was woken by the invoice activity and READY before it filed (§EINV-E2 ready before §EINV-FILE, consolidated: no buyer tax number)', J({ saleR, s4c, iReady, iFile }));
  await pg2.evaluate((a) => { const lf = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + a + '"]'); let n = lf && lf.parentElement; while (n && n.id !== 'idmp-tree') { if (n.classList && n.classList.contains('idmp-node')) n.classList.add('open'); n = n.parentElement; } if (lf) lf.click(); }, LEAF);
  await pg2.waitForSelector('#idmp-toolbar [data-tb="new"]', { timeout: 30000 }).catch(() => {}); await sleep(2500);
  const rows4 = await pg2.evaluate(() => { const t = Array.prototype.filter.call(document.querySelectorAll('#idmp-content table'), (x) => /e-Invoice No/.test(x.innerText))[0]; if (!t) return null; let tr = Array.prototype.map.call(t.querySelectorAll('tbody tr'), (r) => r.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean); return tr; });
  if (rows4 && !rows4.some((r) => /CONS-/.test(r))) { await pg2.click('#idmp-toolbar [data-tb="toggle"]').catch(() => {}); await sleep(1200); }
  const rows4b = await pg2.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#idmp-content tr, #idmp-inline-mount input[data-col]'), (r) => (r.innerText || r.value || '').replace(/\s+/g, ' ').trim()).filter((x) => /CONS-2026-11-11/.test(x)));
  console.log('§EINVL-L4-WINDOW grid=' + J(rows4) + ' found=' + J(rows4b.slice(0, 2)));
  verdict('L4', rows4b.length > 0, 'the e-Invoice (Malaysia) window shows the month\'s consolidated e-invoice CONS-2026-11-11', J({ rows4, rows4b }));
  verdict('L4', errs2.length === 0, '0 page errors on the fresh page', J(errs2.slice(0, 5)));
  // L5 (E2b, EINVOICE_MY §10): the register's Status cell shows the list NAME ("Prepared"), not the code PR (the field's own reference, W-REFRESOLVE-OWN); then a page opened on L4's sale in the window
  //   Invoice (Customer) (the page's own ?window=&record= deep link = AEnv.zoom) offers the e-Invoice tab; switching to it (no Save) shows ONE row: the month's consolidated e-invoice, Status "Prepared".
  const consRow = (rows4 || []).concat(rows4b).filter((r) => /CONS-2026-11-11/.test(r))[0] || '';
  verdict('L5', /Prepared/.test(consRow) && !/(^|\s)PR(\s|$)/.test(consRow), 'the register grid shows Status "Prepared", not the code PR: "' + consRow + '"', J({ consRow }));
  const pg3 = await ctx.newPage(), logs3 = [], errs3 = []; pg3.on('console', (m) => logs3.push(m.text())); pg3.on('pageerror', (e) => errs3.push(e.message));
  await pg3.goto(base + '/erp/idempiere.html?lang=en_US&window=167&record=' + dr.id, { waitUntil: 'load' });
  await pg3.waitForFunction(() => !!window.__idmpDb && document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 120000 }); await sleep(2500);
  await pg3.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg3.waitForSelector('#idmp-login-users .idmp-login-user', { timeout: 15000 });
  await pg3.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg3.waitForSelector('#idmp-login-step2:visible'); await pg3.selectOption('#idmp-login-role', '102');
  await pg3.evaluate(() => { const o = document.getElementById('idmp-login-org'); if (o) { o.value = '11'; o.dispatchEvent(new Event('change')); } }); await pg3.click('#idmp-login-ok');
  await pg3.waitForSelector('#idmp-toolbar [data-tb="new"]', { timeout: 60000 }).catch(() => {}); await sleep(3000);
  const strip = () => pg3.evaluate(() => Array.prototype.map.call((document.querySelector('#idmp-tabstrip') || { children: [] }).children, (c) => c.innerText.trim()));
  const tabs5 = await strip();
  const snapH = await pg3.evaluate(() => window.IdmpGridTab.snapshot());
  await pg3.evaluate(() => { const t = Array.prototype.filter.call(document.querySelector('#idmp-tabstrip').children, (c) => c.innerText.trim() === 'Invoice Line')[0]; if (t) t.click(); }); await sleep(2000);
  const snapL = await pg3.evaluate(() => window.IdmpGridTab.snapshot());
  console.log('§EINVL-L5-DIAG zoom=' + J(logs3.filter((l) => /§ZOOM|§UDP-4/.test(l)).slice(-4)));
  console.log('§EINVL-L5-DIAG header=' + J(snapH).slice(0, 500) + ' line=' + J(snapL).slice(0, 500));
  const clicked = await pg3.evaluate(() => { const t = Array.prototype.filter.call((document.querySelector('#idmp-tabstrip') || { children: [] }).children, (c) => c.innerText.trim() === 'e-Invoice')[0]; if (!t) return false; t.click(); return true; });
  await sleep(2500);
  const onTab = await pg3.evaluate(() => { const t = Array.prototype.filter.call(document.querySelectorAll('#idmp-content table'), (x) => /e-Invoice No/.test(x.innerText))[0];
    const rows = t ? Array.prototype.map.call(t.querySelectorAll('tbody tr'), (r) => r.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean) : null;
    const form = Array.prototype.map.call(document.querySelectorAll('#idmp-content input, #idmp-content select'), (i) => (i.value || '') + '|' + ((i.selectedOptions && i.selectedOptions[0]) ? i.selectedOptions[0].text : '')).join(' ');
    return { rows, form, text: (document.querySelector('#idmp-content') || { innerText: '' }).innerText.replace(/\s+/g, ' ').slice(0, 600) }; });
  const src5 = await pg3.evaluate(() => window.__crud.withTipQuery((qq) => qq('SELECT s.record_id AS rid, s.lhdn_einvoice_id AS eid, typeof(s.record_id) AS t FROM lhdn_einvoicesource s', [])));
  console.log('§EINVL-L5-DIAG sale=' + dr.id + ' sources=' + J(src5) + ' log=' + J(logs3.filter((l) => /§IDEMPIERE-MD tab=e-Invoice|§GT-|lhdn_einvoice|§UDP-4|§IDEMPIERE-QUERY/i.test(l)).slice(-8)).slice(0, 2500));
  const saves5 = logs3.filter((l) => /§CRUD (save|validate)|§MODEL-SAVE/.test(l)).length;
  console.log('§EINVL-L5 tabs=' + J(tabs5) + ' clicked=' + clicked + ' onTab=' + J(onTab).slice(0, 700) + ' saves=' + saves5);
  verdict('L5', tabs5.indexOf('e-Invoice') >= 0 && clicked, 'the window Invoice (Customer) opened on the sale offers the e-Invoice tab: ' + J(tabs5), J({ tabs5 }));
  const shown = onTab.rows && onTab.rows.length ? onTab.rows : [onTab.text];
  verdict('L5', shown.length === 1 && /CONS-2026-11-11/.test(shown[0]) && /Prepared/.test(shown[0] + ' ' + onTab.form), 'switching to it (no Save) shows ONE e-invoice: the month\'s consolidated CONS-2026-11-11, Status "Prepared"', J(onTab));
  verdict('L5', logs3.some((l) => /^§GT-TIPREAD tab=e-Invoice table=LHDN_EInvoice reason=subquery/.test(l)), 'the tab was read over the tip (its WhereClause subquery sees the unsynced source row): §GT-TIPREAD logged', J(logs3.filter((l) => /§GT-/.test(l)).slice(-4)));
  verdict('L5', errs3.length === 0, '0 page errors on the Invoice window page', J(errs3.slice(0, 5)));
  // L6 (E3a, EINVOICE_MY §11.3, OWNER DECISION §11.1 "new plugin fields"): the fields a user types LHDN's facts into are SEEN on the real windows - Organization > Organization Info, and Tax Rate
  async function openAt(q) {   // a fresh page of the same profile, logged in as GardenWorld Admin at HQ, landing on ?window=&record= (the page's own deep link = AEnv.zoom)
    const p = await ctx.newPage(), lg = [], er = []; p.on('console', (m) => lg.push(m.text())); p.on('pageerror', (e) => er.push(e.message));
    await p.goto(base + '/erp/idempiere.html?lang=en_US&' + q, { waitUntil: 'load' });
    await p.waitForFunction(() => !!window.__idmpDb && document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 120000 }); await sleep(2500);
    await p.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await p.waitForSelector('#idmp-login-users .idmp-login-user', { timeout: 15000 });
    await p.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await p.waitForSelector('#idmp-login-step2:visible'); await p.selectOption('#idmp-login-role', '102');
    await p.evaluate(() => { const o = document.getElementById('idmp-login-org'); if (o) { o.value = '11'; o.dispatchEvent(new Event('change')); } }); await p.click('#idmp-login-ok');
    await p.waitForSelector('#idmp-toolbar [data-tb="new"]', { timeout: 60000 }).catch(() => {}); await sleep(3000); return { p, lg, er };
  }
  const tabTo = (p, name) => p.evaluate((n) => { const t = Array.prototype.filter.call((document.querySelector('#idmp-tabstrip') || { children: [] }).children, (c) => c.innerText.trim() === n)[0]; if (t) t.click(); return !!t; }, name);
  const formText = async (p) => { let t = await p.evaluate(() => (document.querySelector('#idmp-content') || { innerText: '' }).innerText);
    if (!/LHDN/.test(t)) { await p.click('#idmp-toolbar [data-tb="toggle"]').catch(() => {}); await sleep(1500); t = await p.evaluate(() => (document.querySelector('#idmp-content') || { innerText: '' }).innerText); } return t; };
  const o6 = await openAt('window=110&record=11'); const onInfo = await tabTo(o6.p, 'Organization Info'); await sleep(2500); const orgText = await formText(o6.p);
  const want6 = ['LHDN ID Type', 'LHDN ID No.', 'LHDN MSIC Code', 'LHDN Business Activity', 'SST Registration No.', 'Tourism Tax Registration No.', 'LHDN State', 'LHDN Default Classification'];
  const t6 = await openAt('window=137&record=104'); const taxText = await formText(t6.p);
  console.log('§EINVL-L6 orgInfoTab=' + onInfo + ' orgFields=' + J(want6.filter((n) => orgText.indexOf(n) >= 0)) + ' taxFields=' + J(['LHDN Tax Type', 'LHDN Tax Exemption Details'].filter((n) => taxText.indexOf(n) >= 0)) + ' fieldsLine=' + J(o6.lg.filter((l) => /§EINV-FIELDS/.test(l))));
  verdict('L6', onInfo && want6.every((n) => orgText.indexOf(n) >= 0), 'Organization > Organization Info shows the ' + want6.length + ' LHDN fields by name', J({ onInfo, missing: want6.filter((n) => orgText.indexOf(n) < 0), text: orgText.slice(0, 300) }));
  verdict('L6', taxText.indexOf('LHDN Tax Type') >= 0 && taxText.indexOf('LHDN Tax Exemption Details') >= 0, 'Tax Rate shows "LHDN Tax Type" and "LHDN Tax Exemption Details"', J({ text: taxText.slice(0, 300) }));
  verdict('L6', o6.er.length === 0 && t6.er.length === 0, '0 page errors on the two window pages', J(o6.er.concat(t6.er).slice(0, 5)));
  // L7 (E3b, EINVOICE_MY §13): the batch file, made from the menu on the real page and handed over as a real download
  const o7 = await openAt('window=110&record=11'); await tabTo(o7.p, 'Organization Info'); await sleep(2500);   // opening Organization Info wakes the plugin (its fields' table), so the columns exist
  const save7 = (b) => o7.p.evaluate((bb) => new Promise((res) => { const C = window.__crud, ML = window.ModelLayer, box = { ops: null, err: null }; const fn = new Function('trx', 'ML', bb);
    try { C.withModelTrx((query, env) => { const trx = new ML.Trx(query, env); fn(trx, ML); box.ops = trx.groupOps(); }); } catch (x) { box.err = String(x && x.message || x); }
    if (!box.ops) { res({ ok: false, err: box.err }); return; } C.applyOpGroup(box.ops, (cr) => res({ ok: !!(cr && cr.committed), err: box.err })); }), b);
  const facts7 = await save7("ML.po(trx, 'ad_orginfo', trx.q('SELECT * FROM ad_orginfo WHERE ad_org_id=11')[0]).set('taxid', 'C99000000001').set('phone', '+60312345678').set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000001')" +
    ".set('lhdn_msic', '46510').set('lhdn_businessactivity', 'Wholesale of garden supplies').set('lhdn_statecode', '14').saveEx(); ML.po(trx, 'c_tax', 104).set('lhdn_taxtype', '02').saveEx();");
  const LEAF7 = 9547003;
  await o7.p.evaluate((a) => { const lf = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + a + '"]'); let n = lf && lf.parentElement; while (n && n.id !== 'idmp-tree') { if (n.classList && n.classList.contains('idmp-node')) n.classList.add('open'); n = n.parentElement; } if (lf) lf.click(); }, LEAF7);
  const form7 = await o7.p.waitForSelector('[data-proc-param="DateFrom"]', { timeout: 20000 }).then(() => true).catch(() => false);
  if (form7) { await o7.p.selectOption('[data-proc-param="AD_Org_ID"]', '11').catch(() => {}); await o7.p.fill('[data-proc-param="DateFrom"]', '2026-11-01'); await o7.p.fill('[data-proc-param="DateTo"]', '2026-11-30'); }
  const dlP = o7.p.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  if (form7) await o7.p.click('[data-proc-run]');
  const dl = await dlP; let book7 = null, name7 = null;
  if (dl) { name7 = dl.suggestedFilename(); const X7 = require(path.join(ROOT, 'erp', 'xlsx.mini.min.js')), fp = await dl.path(); const wb7 = X7.read(fs.readFileSync(fp)); const a = X7.utils.sheet_to_json(wb7.Sheets.Documents, { header: 1, defval: null });
    const head = a[3] || [], row = a[5] || []; book7 = { sheets: wb7.SheetNames.length, number: row[head.indexOf('eInvoiceNumber')], msic: row[head.indexOf('Supplier.MSIC.Code')], buyer: row[head.indexOf('Buyer.TIN')], bytes: fs.statSync(fp).size }; }
  await sleep(2000);
  const st7 = (await o7.p.evaluate(() => window.__crud.withTipQuery((qq) => qq("SELECT documentno, status, batchfile FROM lhdn_einvoice WHERE documentno='CONS-2026-11-11'", []))))[0] || {};
  const said7 = await o7.p.evaluate(() => (document.querySelector('#idmp-content') || { innerText: '' }).innerText.replace(/\s+/g, ' ').slice(0, 600));
  console.log('§EINVL-L7 facts=' + J(facts7) + ' form=' + form7 + ' download=' + J(name7) + ' book=' + J(book7) + ' row=' + J(st7) + ' said=' + J(said7.slice(0, 300)) + ' lines=' + J(o7.lg.filter((l) => /§EINV-BATCH|§PROC-DOWNLOAD/.test(l)).slice(0, 4)));
  verdict('L7', facts7.ok && form7, 'the seller\'s LHDN facts saved through the page\'s own save path; the menu leaf opened the generic parameter form (Organization, Date From, Date To)', J({ facts7, form7 }));
  verdict('L7', !!dl && /\.xlsx$/.test(name7 || '') && book7 && book7.sheets === 11 && book7.number === 'CONS-2026-11-11' && String(book7.msic) === '46510' && book7.buyer === 'EI00000000010', 'Run handed the user a real download ' + name7 + ': 11 sheets, Documents row 6 = CONS-2026-11-11, MSIC 46510, buyer EI00000000010 (SheetJS read-back)', J({ name7, book7 }));
  verdict('L7', st7.status === 'FI' && st7.batchfile === name7 && /Filed 1 e-invoice/.test(said7), 'the e-invoice is now Filed with BatchFile = the downloaded file, and the page says what it filed', J({ st7, said7: said7.slice(0, 300) }));
  verdict('L7', o7.er.length === 0, '0 page errors on the process page', J(o7.er.slice(0, 5)));
  // L8 (E4, EINVOICE_MY §14): LHDN's answer back, dropped on the real page
  const X8 = require(path.join(ROOT, 'erp', 'xlsx.mini.min.js')), LAB8 = JSON.parse(fs.readFileSync(path.join(ROOT, 'erp/einvoice/my/lhdn_portal_labels.json'), 'utf8')), L8L = LAB8.langs.en;
  const U8 = 'L8EINVOICEUUID0000000001', LG8 = 'L8LONGID00000000000000000000001', LINK8 = 'https://myinvois.hasil.gov.my/' + U8 + '/share/' + LG8 + '?lang=en';
  const wb8 = X8.utils.book_new(), ws8 = X8.utils.json_to_sheet([{ documentUUId: U8, internalId: 'CONS-2026-11-11', status: Object.keys(L8L.status).filter((w) => L8L.status[w] === 'Valid')[0], submittedDateTime: '1/12/2026 \n 11:04 AM',
    issuedDateTime: '1/12/2026 \n 11:04 AM', rejectedDateTime: ' \n ', typeName: 'Invoice', typeVersionName: '1.1', currency: 'RM', totalSales: '42.00', supplierName: 'HQ', supplierTIN: 'C99000000001', buyerName: 'General Public',
    buyerTIN: 'EI00000000010', submissionUID: 'SUB-L8', submissionChannelInfo: 'Portal', intermediaryName: null, intermediaryTIN: null, publicLink: { v: L8L.view, l: { Target: LINK8, Tooltip: LINK8 } } }], { cellStyles: true, cellDates: true });
  L8L.headers.forEach((h, c) => { ws8[X8.utils.encode_cell({ c, r: 0 })] = { v: h }; }); X8.utils.book_append_sheet(wb8, ws8, 'Documents');
  const exp8 = Buffer.from(X8.write(wb8, { bookType: 'xlsx', type: 'array' }));
  const drop8 = (name, bytes, type) => o7.p.evaluate((f) => { const u = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0)), dt = new DataTransfer(); dt.items.add(new File([u], f.name, { type: f.type }));
    ['dragenter', 'dragover', 'drop'].forEach((n) => document.body.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt }))); return true; }, { name, type, b64: bytes.toString('base64') });
  const n8 = o7.lg.length; await drop8('Documents_export.xlsx', exp8, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  await o7.p.waitForFunction(() => /Documents_export\.xlsx/.test((document.getElementById('door-drop-note') || { innerText: '' }).innerText), null, { timeout: 60000 }).catch(() => {}); await sleep(1500);
  const said8 = await o7.p.evaluate(() => (document.getElementById('door-drop-note') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
  const row8 = (await o7.p.evaluate(() => window.__crud.withTipQuery((qq) => qq("SELECT status, uuid, longid, validationurl FROM lhdn_einvoice WHERE documentno='CONS-2026-11-11'", []))))[0] || {};
  const lines8 = o7.lg.slice(n8).filter((l) => /§DOOR-CLAIM|§EINV-RETURN/.test(l));
  const MIF = require(path.join(ROOT, 'erp/tests/myinvois_fixture.js')), sup8 = Object.assign({}, MIF.CONTROL, { number: 'SUP-L8', seller: Object.assign({}, MIF.CONTROL.seller, { tin: 'C99000000777', name: 'Pembekal Contoh Sdn. Bhd.' }), buyer: Object.assign({}, MIF.CONTROL.buyer, { tin: 'C99000000001' }) });
  const n8b = o7.lg.length; await drop8('supplier_getdoc.json', Buffer.from(MIF.getDocument(sup8, null, 'json')), 'application/json');
  await o7.p.waitForFunction(() => /supplier_getdoc\.json/.test((document.getElementById('door-drop-note') || { innerText: '' }).innerText), null, { timeout: 60000 }).catch(() => {}); await sleep(1500);
  const lines8b = o7.lg.slice(n8b).filter((l) => /§DOOR-CLAIM|§DOOR-DROP-BARE|§DOOR-DROP file/.test(l));
  console.log('§EINVL-L8 said=' + J(said8.slice(0, 400)) + ' row=' + J(row8) + ' lines=' + J(lines8.slice(0, 4)) + ' supplier=' + J(lines8b.slice(0, 4)));
  verdict('L8', lines8.some((l) => /^§DOOR-CLAIM file="Documents_export\.xlsx" kind=xlsx by=lhdn-answer state=recorded/.test(l)) && /LHDN's answer from the portal's Documents export \(en\): 1 e-invoice\(s\) updated \(1 Valid\)/.test(said8), 'the dropped export was CLAIMED by the plugin through the door\'s generic claim, and the drop\'s words say "1 e-invoice(s) updated (1 Valid)"', J({ lines8, said8: said8.slice(0, 300) }));
  verdict('L8', row8.status === 'VA' && row8.uuid === U8 && row8.longid === LG8 && row8.validationurl === 'https://myinvois.hasil.gov.my/' + U8 + '/share/' + LG8, 'the register row CONS-2026-11-11 is now Valid with its UUID, long id and validation link', J(row8));
  verdict('L8', lines8b.some((l) => /^§DOOR-CLAIM file="supplier_getdoc\.json" kind=json by=lhdn-answer state=passed/.test(l)) && lines8b.some((l) => /^§DOOR-DROP-BARE file="supplier_getdoc\.json"/.test(l)), 'a supplier\'s MyInvois Get Document dropped after it is NOT claimed (state=passed) and the door reads it as before (§DOOR-DROP-BARE)', J(lines8b));
  verdict('L8', o7.er.length === 0, '0 page errors after the two drops', J(o7.er.slice(0, 5)));
  // L9 (E4b, EINVOICE_MY §15): a supplier's e-invoice dropped -> drafted AND recorded in the register; LHDN's cancellation of it follows
  const books9 = await save7("ML.newRecord(trx, 'm_pricelist', { ad_org_id: 0, name: 'Purchase MYR', c_currency_id: 301, issopricelist: 'N', isdefault: 'N', priceprecision: 2, istaxincluded: 'N', enforcepricelimit: 'N' }).saveEx();" +
    " ML.newRecord(trx, 'c_tax', { ad_org_id: 0, name: 'Service Tax 8 %', rate: 8, isdocumentlevel: 'N', c_taxcategory_id: 107, validfrom: '1990-01-01 00:00:00', sopotype: 'B', c_country_id: 100, to_country_id: 100 }).saveEx();");
  const U9 = 'L9RECEIVEDUUID000000001', LG9 = 'L9RECEIVEDLONGID0000000000000001';
  const sup9 = Object.assign({}, MIF.CONTROL, { number: 'SUP-L9', seller: Object.assign({}, MIF.CONTROL.seller, { tin: 'C99000000888', name: 'Test Supplier Nine' }), buyer: Object.assign({}, MIF.CONTROL.buyer, { tin: 'C99000000001' }) });
  const n9 = o7.lg.length; await drop8('supplier9_getdoc.json', Buffer.from(MIF.getDocument(sup9, { uuid: U9, longId: LG9, status: 'Valid' }, 'json')), 'application/json');
  for (let t = 0; t < 600; t++) {   // answer the door's dialog OK, as a user would; stop at the door's own line for the file
    if (o7.lg.slice(n9).some((l) => /^§DOOR-DROP file="supplier9_getdoc\.json" bytes=\d+ state=/.test(l))) break;
    await o7.p.evaluate(() => { const b = document.querySelector('#door-drop-ask [data-ask="use"]') || document.querySelector('#door-drop-ask [data-ask="ok"]'); if (b) b.click(); }); await sleep(200); }
  await sleep(1500);
  const lines9 = o7.lg.slice(n9).filter((l) => /§DOOR-FILED|§EINV-RECEIVE|§DOOR-DROP file=|§DOOR-DROP-DRAFT/.test(l));
  const said9 = await o7.p.evaluate(() => { const r = document.querySelector('#door-drop-note [data-door-drop-file="supplier9_getdoc.json"]'); return r ? r.textContent : ''; });
  const row9 = (await o7.p.evaluate((u) => window.__crud.withTipQuery((qq) => qq("SELECT e.lhdn_einvoice_id AS id, e.documentno, e.issotrx, e.sellertin, e.status, s.record_id FROM lhdn_einvoice e LEFT JOIN lhdn_einvoicesource s ON s.lhdn_einvoice_id=e.lhdn_einvoice_id WHERE e.uuid=?", [u])), U9))[0] || {};
  console.log('§EINVL-L9 books=' + J(books9) + ' said=' + J(said9.slice(0, 400)) + ' row=' + J(row9) + ' lines=' + J(lines9.slice(0, 6)));
  verdict('L9', books9.ok && lines9.some((l) => /^§DOOR-DROP-DRAFT file="supplier9_getdoc\.json" table=c_invoice/.test(l)) && lines9.some((l) => /^§DOOR-FILED file="supplier9_getdoc\.json" kind=json by=lhdn-answer said=Y/.test(l)) && /Recorded in the e-Invoice register as a received e-invoice \(LHDN status Valid\)/.test(said9),
    'a supplier\'s Get Document dropped on the real page DRAFTS the purchase invoice and the door\'s `filed` notice records it: the words say "Recorded in the e-Invoice register ... (LHDN status Valid)"', J({ books9, lines9, said9: said9.slice(0, 300) }));
  verdict('L9', row9.issotrx === 'N' && row9.sellertin === 'C99000000888' && row9.status === 'VA' && row9.documentno === 'SUP-L9' && row9.record_id != null, 'the register row: SUP-L9, received (N), seller TIN C99000000888, Valid, linked to the drafted purchase invoice ' + row9.record_id, J(row9));
  // the purchase invoice window opened on the draft offers the e-Invoice tab and shows it (switched to without Save)
  const o9 = row9.record_id != null ? await openAt('window=183&record=' + row9.record_id) : null; let tab9 = null;
  if (o9) { const tabsNow = await o9.p.evaluate(() => Array.prototype.map.call((document.querySelector('#idmp-tabstrip') || { children: [] }).children, (c) => c.innerText.trim())); const hit = await tabTo(o9.p, 'e-Invoice'); await sleep(2500);
    tab9 = { tabs: tabsNow, hit, text: (await o9.p.evaluate(() => (document.querySelector('#idmp-content') || { innerText: '' }).innerText.replace(/\s+/g, ' '))).slice(0, 500) }; }
  console.log('§EINVL-L9-TAB ' + J(tab9));
  verdict('L9', !!tab9 && tab9.hit && /SUP-L9/.test(tab9.text), 'the purchase invoice window opened on the draft offers the e-Invoice tab, which shows SUP-L9', J(tab9));
  const L9L = LAB8.langs.en, ws9 = X8.utils.json_to_sheet([{ documentUUId: U9, internalId: 'SUP-L9', status: Object.keys(L9L.status).filter((w) => L9L.status[w] === 'Cancelled')[0], a: '', b: '', c: ' \n ', d: 'Invoice', e: '1.0', f: 'RM', g: '1.00',
    supplierName: 'Test Supplier Nine', supplierTIN: 'C99000000888', buyerName: 'HQ', buyerTIN: 'C99000000001', h: 'S', i: 'Portal', j: null, k: null, publicLink: { v: L9L.view, l: { Target: 'https://myinvois.hasil.gov.my/' + U9 + '/share/' + LG9 + '?lang=en' } } }]);
  L9L.headers.forEach((h, c) => { ws9[X8.utils.encode_cell({ c, r: 0 })] = { v: h }; }); const wb9 = X8.utils.book_new(); X8.utils.book_append_sheet(wb9, ws9, 'Documents');
  await drop8('Documents_cancelled.xlsx', Buffer.from(X8.write(wb9, { bookType: 'xlsx', type: 'array' })), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  await o7.p.waitForFunction(() => /Documents_cancelled\.xlsx/.test((document.getElementById('door-drop-note') || { innerText: '' }).innerText), null, { timeout: 60000 }).catch(() => {}); await sleep(1500);
  const said9b = await o7.p.evaluate(() => { const r = document.querySelector('#door-drop-note [data-door-drop-file="Documents_cancelled.xlsx"]'); return r ? r.textContent : ''; });
  const st9 = ((await o7.p.evaluate((u) => window.__crud.withTipQuery((qq) => qq('SELECT status FROM lhdn_einvoice WHERE uuid=?', [u])), U9))[0] || {}).status;
  console.log('§EINVL-L9-CANCEL said=' + J(said9b) + ' status=' + st9);
  verdict('L9', st9 === 'CA' && /Cancelled by the supplier: SUP-L9/.test(said9b), 'an export saying Cancelled for that UUID, dropped -> the received row CA, words "Cancelled by the supplier: SUP-L9"', J({ st9, said9b }));
  verdict('L9', o7.er.length === 0 && (!o9 || o9.er.length === 0), '0 page errors on the drop page and the purchase window page', J(o7.er.concat(o9 ? o9.er : []).slice(0, 5)));
  // L10 (E5, EINVOICE_MY §17): the firm's own printed invoice carries LHDN's QR
  const facts10 = await save7("ML.po(trx, 'ad_orginfo', trx.q('SELECT * FROM ad_orginfo WHERE ad_org_id=11')[0]).set('lhdn_classification', '022').saveEx();" +
    " ML.po(trx, 'c_bpartner', 118).set('taxid', 'C99000000003').set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000002').saveEx();" +
    " ML.po(trx, 'c_bpartner_location', trx.q('SELECT * FROM c_bpartner_location WHERE c_bpartner_id=118 ORDER BY 1')[0]).set('phone', '+60387654321').saveEx();");
  const draft10 = await save7(`const H = trx.q('SELECT * FROM c_invoice WHERE c_invoice_id=109')[0], L = trx.q('SELECT * FROM c_invoiceline WHERE c_invoice_id=109')[0], PL = trx.q("SELECT m_pricelist_id FROM m_pricelist WHERE name='Sales MYR'")[0];
    const f = {}; Object.keys(H).forEach((c) => { if (!/^(c_invoice_id|c_invoice_uu|documentno|docstatus|docaction|processed|posted|processing|ispaid|totallines|grandtotal|created|updated|c_order_id|ref_invoice_id|reversal_id|isapproved)$/.test(c) && H[c] != null) f[c] = H[c]; });
    Object.assign(f, { ad_org_id: 11, c_bpartner_id: 118, c_bpartner_location_id: trx.q('SELECT c_bpartner_location_id AS l FROM c_bpartner_location WHERE c_bpartner_id=118 ORDER BY 1')[0].l, m_pricelist_id: PL.m_pricelist_id, c_currency_id: 301, dateinvoiced: '2026-11-12 00:00:00', dateacct: '2026-11-12 00:00:00', docstatus: 'DR', docaction: 'CO', description: 'W-EINV-SHELL-LIVE L10' });
    const inv = ML.newRecord(trx, 'c_invoice', f).saveEx(), lf = {}; Object.keys(L).forEach((c) => { if (!/^(c_invoiceline_id|c_invoiceline_uu|c_invoice_id|linenetamt|linetotalamt|taxamt|created|updated|c_orderline_id|m_inoutline_id|processed)$/.test(c) && L[c] != null) lf[c] = L[c]; });
    Object.assign(lf, { ad_org_id: 11, c_invoice_id: inv.id(), qtyentered: 2, qtyinvoiced: 2, priceentered: 50, priceactual: 50, pricelist: 50, c_tax_id: 104 }); ML.newRecord(trx, 'c_invoiceline', lf).saveEx();`);
  const tip10 = (sql, p) => o7.p.evaluate((a) => window.__crud.withTipQuery((qq) => qq(a.s, a.p || [])), { s: sql, p });
  await sleep(1200); const d10 = (await tip10("SELECT c_invoice_id AS id, documentno AS no FROM c_invoice WHERE description='W-EINV-SHELL-LIVE L10'"))[0] || {};
  await o7.p.evaluate((id) => window.__crud.process('c_invoice', id, 'CO', { from: 'DR', to: 'CO', outcome: 'success' }), d10.id); await sleep(2500);
  const e10 = () => tip10("SELECT e.documentno, e.status, e.isconsolidated, e.uuid FROM lhdn_einvoice e JOIN lhdn_einvoicesource s ON s.lhdn_einvoice_id=e.lhdn_einvoice_id WHERE s.ad_table_id=318 AND s.record_id=?", [d10.id]).then((r) => r[0] || {});
  const filed10a = await e10();
  // filed by the menu's process, a real download (as L7)
  await o7.p.evaluate((a) => { const lf = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + a + '"]'); let n = lf && lf.parentElement; while (n && n.id !== 'idmp-tree') { if (n.classList && n.classList.contains('idmp-node')) n.classList.add('open'); n = n.parentElement; } if (lf) lf.click(); }, LEAF7);
  const form10 = await o7.p.waitForSelector('[data-proc-param="DateFrom"]', { timeout: 20000 }).then(() => true).catch(() => false);
  if (form10) { await o7.p.selectOption('[data-proc-param="AD_Org_ID"]', '11').catch(() => {}); await o7.p.fill('[data-proc-param="DateFrom"]', '2026-11-01'); await o7.p.fill('[data-proc-param="DateTo"]', '2026-11-30'); }
  const dl10P = o7.p.waitForEvent('download', { timeout: 60000 }).catch(() => null); if (form10) await o7.p.click('[data-proc-run]'); const dl10 = await dl10P; await sleep(1500);
  const filed10b = await e10();
  // answered Valid by LHDN's export, dropped (E4)
  const U10 = 'L10OWNUUID00000000000001', LG10 = 'L10OWNLONGID000000000000000000001', LINK10 = 'https://myinvois.hasil.gov.my/' + U10 + '/share/' + LG10;
  const ws10 = X8.utils.json_to_sheet([{ documentUUId: U10, internalId: filed10b.documentno, status: Object.keys(L8L.status).filter((w) => L8L.status[w] === 'Valid')[0], a: '', b: '', c: ' \n ', d: 'Invoice', e: '1.1', f: 'RM', g: '108.00',
    supplierName: 'HQ', supplierTIN: 'C99000000001', buyerName: 'Joe Block', buyerTIN: 'C99000000003', h: 'S', i: 'Portal', j: null, k: null, publicLink: { v: L8L.view, l: { Target: LINK10 + '?lang=en' } } }]);
  L8L.headers.forEach((h, c) => { ws10[X8.utils.encode_cell({ c, r: 0 })] = { v: h }; }); const wb10 = X8.utils.book_new(); X8.utils.book_append_sheet(wb10, ws10, 'Documents');
  await drop8('Documents_valid_L10.xlsx', Buffer.from(X8.write(wb10, { bookType: 'xlsx', type: 'array' })), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  await o7.p.waitForFunction(() => /Documents_valid_L10\.xlsx/.test((document.getElementById('door-drop-note') || { innerText: '' }).innerText), null, { timeout: 60000 }).catch(() => {}); await sleep(1500);
  const filed10c = await e10();
  console.log('§EINVL-L10 facts=' + J(facts10) + ' draft=' + J(draft10) + ' sale=' + J(d10) + ' einv=' + J([filed10a, filed10b, filed10c]) + ' download=' + J(dl10 && dl10.suggestedFilename()));
  verdict('L10', facts10.ok && draft10.ok && filed10a.status === 'PR' && filed10a.isconsolidated === 'N' && filed10b.status === 'FI' && !!dl10 && filed10c.status === 'VA' && filed10c.uuid === U10,
    'the TaxID buyer\'s sale got its OWN e-invoice at Complete, the menu\'s process filed it (a real download), LHDN\'s export dropped made it Valid with its UUID', J({ filed10a, filed10b, filed10c, dl: !!dl10 }));
  // Print on the Invoice (Customer) window: the block, and its QR decoded IN THE PAGE
  const o10 = await openAt('window=167&record=' + d10.id); const lg10 = o10.lg.length;
  await o10.p.click('#idmp-toolbar [data-tb="print"]').catch(() => {});
  await o10.p.waitForSelector('#reportPanel img[data-qr]', { timeout: 30000 }).catch(() => {}); await sleep(800);
  const qr10 = await o10.p.evaluate(async () => {
    const img = document.querySelector('#reportPanel img[data-qr]'), blk = document.querySelector('#reportPanel .rpcontrib'); if (!img) return { img: false, text: blk ? blk.innerText : null };
    if (!window.jsQR) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/pdf/lib/jsqr/jsQR.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    if (!img.complete) await new Promise((r) => { img.onload = r; });
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), got = window.jsQR(d.data, c.width, c.height);
    return { img: true, w: c.width, h: c.height, dataQr: img.getAttribute('data-qr'), decoded: got ? got.data : null, text: blk ? blk.innerText.replace(/\s+/g, ' ') : null };
  });
  console.log('§EINVL-L10-PRINT ' + J(qr10) + ' lines=' + J(o10.lg.slice(lg10).filter((l) => /§PRINT-CONTRIB|§REPORT-PRINT/.test(l)).slice(0, 4)));
  verdict('L10', qr10.img && qr10.decoded === LINK10 && qr10.dataQr === LINK10 && /LHDN e-Invoice/.test(qr10.text || '') && /UUID L10OWNUUID00000000000001/.test(qr10.text || '') && /Status Valid/.test(qr10.text || ''),
    'Print on the Invoice (Customer) window shows the "LHDN e-Invoice" block (UUID, Status Valid) whose QR, drawn to a canvas in the page and decoded by jsQR, equals the validation link', J(qr10));
  verdict('L10', o10.er.length === 0 && o7.er.length === 0, '0 page errors on the sale / print pages', J(o10.er.concat(o7.er).slice(0, 5)));
  // L3
  verdict('L3', errs.length === 0, '0 page errors', J(errs.slice(0, 5)));

  const red = Object.keys(ARMS).filter((k) => ARMS[k]);
  console.log('§EINVL verdict=' + (!judged ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' red=' + (red.join(',') || 'none'));
  await browser.close(); server.close();
  if (fails || !judged) process.exitCode = 1;
})().catch((e) => { console.log('§EINVL verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; process.exit(1); });
