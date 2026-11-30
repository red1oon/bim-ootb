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

  // L3
  verdict('L3', errs.length === 0, '0 page errors', J(errs.slice(0, 5)));

  const red = Object.keys(ARMS).filter((k) => ARMS[k]);
  console.log('§EINVL verdict=' + (!judged ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' red=' + (red.join(',') || 'none'));
  await browser.close(); server.close();
  if (fails || !judged) process.exitCode = 1;
})().catch((e) => { console.log('§EINVL verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; process.exit(1); });
