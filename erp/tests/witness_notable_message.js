#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-NOTABLE-MESSAGE (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §NOTABLE, owner 2026-12-03). READ THE LOG: every verdict is a log line; the exit code is not the evidence.
//   INCONCLUSIVE, never PASS, when no menu window with a missing table could be opened.
// THE ISSUE (owner screenshot 2026-12-03): two windows opened from the left menu (Cost Center, Department) showed the HOME DASHBOARD under their own tab instead of their model, so they looked broken.
//   Cause: the "table is not in this seed" message used the id `idmp-placeholder`; overlay/home.js draws the Home whenever #idmp-content holds that placeholder, so it hid the message.
// JUDGES, in a real page, by the DOM: for each sampled window whose first tab's table is missing from the page database (X of N counted from the dictionary): the message is shown (names the table),
//   NO Home dashboard is drawn (#idmp-home absent or hidden), and the status line names the table. RED CONTROL: the old markup (an #idmp-placeholder put into the content) makes the SAME judge see the Home,
//   so a "no dashboard" verdict means something.
// Command: node erp/tests/witness_notable_message.js 2>&1 | tee /tmp/doctor_logs/notable.log
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { kit, ROOT } = require('../../common/door/tests/_kit');
const k = kit('W-NOTABLE-MESSAGE'), ERP = path.join(ROOT, 'erp');
const PW = [process.env.PW, path.join(ROOT, 'tests', 'node_modules', 'playwright'), path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright')].find((p) => p && fs.existsSync(p));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/idempiere.html';
  fs.readFile(path.join(ERP, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
const W = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  if (!PW) { k.incon('ALL', 'playwright not found'); return k.end(); }
  const { chromium } = require(PW), srv = await serve(), b = await chromium.launch({ headless: true }), page = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const logs = [], init = {}; page.on('console', (m) => { const t = m.text(); if (/§IDEMPIERE_NOTABLE/.test(t)) logs.push(t); const q = /§UDP4-INITIAL window=(\d+) .* findFirst=(true|false)/.exec(t); if (q) init[q[1]] = q[2] === 'true'; });
  try {
    await page.goto('http://localhost:' + srv.address().port + '/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'networkidle', timeout: 60000 });
    const ready = () => page.waitForFunction(() => window.__idmpFieldHelp && window.__idmpFieldHelp.menu().windows.length > 0 && document.getElementById('idmp-tree') && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 30000 });
    await ready().catch(async () => { const u = await page.$('#idmp-login-users .idmp-login-user:not(.disabled)'); if (u) { await u.click(); const o = await page.$('#idmp-login-ok'); if (o) await o.click(); } await ready(); });
    // VW6 (UX_PARITY §NOTABLE-VIEWS): since the generated overlays every menu window has its table or view, so no window is in the 'not in this seed' state by itself. The condition is CREATED here: the page's
    //   own RV_UnPosted is dropped (a view in the page database, nothing on disk), which is exactly the state UnPosted Documents was in before the views overlay.
    const dropped = await page.evaluate(() => { try { window.__idmpDb.run('DROP VIEW IF EXISTS rv_unposted'); return true; } catch (e) { return String(e.message); } }); k.L('VW6 condition created by dropping the page\'s rv_unposted: ' + dropped);
    const pop = await page.evaluate(() => { const H = window.__idmpFieldHelp, db = window.__idmpDb, out = [];
      const q = (s) => { const r = db.exec(s); return r.length ? r[0].values : []; };
      H.menu().windows.forEach((wid) => { let w; try { w = H.windowModel(wid); } catch (e) { return; } const t = w && w.tabs && w.tabs[0]; if (!t || !t.tableName) return;
        const has = q("SELECT 1 FROM sqlite_master WHERE type IN ('table','view') AND lower(name)='" + String(t.tableName).toLowerCase().replace(/'/g, "''") + "'").length > 0; if (has) return;
        const nm = q('SELECT name FROM ad_menu WHERE ad_window_id=' + Number(wid) + " AND isactive='Y' LIMIT 1")[0]; if (nm) out.push({ wid, name: nm[0], table: t.tableName }); });
      return { menuWindows: H.menu().windows.length, missing: out }; });
    k.L('population: menu windows=' + pop.menuWindows + ' whose first tab table is not in the page database=' + pop.missing.length);
    const want = ['Cost Center', 'Department'], pick = pop.missing.filter((x) => want.indexOf(x.name) >= 0).concat(pop.missing.filter((x) => want.indexOf(x.name) < 0).slice(0, 6));   // with W-AD-TABLES the two owner windows now have tables: the population is what is STILL missing (views)
    if (!pick.length) { k.incon('ALL', 'VACUOUS: no menu window with a missing table to open'); await b.close(); srv.close(); return k.end(); }
    let okMsg = 0, okHome = 0, okStatus = 0, findFirst = 0, judgedN = 0; const bad = [];
    for (const x of pick) {
      await page.evaluate((n) => { const f = document.getElementById('idmp-menu-filter'); f.value = n; f.dispatchEvent(new Event('input', { bubbles: true })); }, x.name); await W(250);
      const clicked = await page.evaluate((n) => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && e.querySelector('.nm') && e.querySelector('.nm').textContent === n); if (r) { r.click(); return true; } return false; }, x.name);
      await W(900);
      const s = await page.evaluate((tn) => { const nt = document.getElementById('idmp-notable'), home = document.getElementById('idmp-home'), visible = (e) => !!e && !!e.offsetParent && getComputedStyle(e).display !== 'none';
        return { msg: !!nt && visible(nt) && nt.textContent.toLowerCase().indexOf(String(tn).toLowerCase()) >= 0, homeShown: visible(home), placeholder: !!document.querySelector('#idmp-content #idmp-placeholder'), status: (document.getElementById('idmp-status-main') || {}).textContent || '' }; }, x.table);
      const st = s.status.toLowerCase().indexOf(x.table.toLowerCase()) >= 0;
      if (init[String(x.wid)] === true && !s.msg) { findFirst++; if (!s.homeShown && !s.placeholder) okHome++; continue; }   // a HIGH-VOLUME window opens the Find dialog first and shows nothing until it answers (GridTab.initialQuery, §UDP4-INITIAL findFirst=true): legacy, not this message
      judgedN++;
      if (clicked && s.msg) okMsg++; if (clicked && !s.homeShown && !s.placeholder) okHome++; if (clicked && st) okStatus++;
      if (!(clicked && s.msg && !s.homeShown && st) && bad.length < 3) bad.push(x.name + ' ' + JSON.stringify({ clicked, ...s }));
    }
    k.L('opened ' + pick.length + ' windows: ' + pick.map((x) => x.name + '(' + x.table + ')').join(', '));
    k.chk('NT1 each opened window shows the message naming its table (' + okMsg + ' of ' + judgedN + ' judged, ' + findFirst + ' Find-first by the legacy rule, of ' + pop.missing.length + ' such windows; since W-AD-TABLES the dictionary tables exist, so the remaining ones are VIEWS)', judgedN > 0 && okMsg === judgedN, bad.join(' | '));
    k.chk('NT2 no Home dashboard is drawn under the window\'s tab (' + okHome + ' of ' + pick.length + ', Find-first ones included)', okHome === pick.length, bad.join(' | '));
    k.chk('NT3 the status line names the missing table (' + okStatus + ' of ' + judgedN + ')', judgedN > 0 && okStatus === judgedN, bad.join(' | '));
    k.chk('NT4 the load logged §IDEMPIERE_NOTABLE for each (message=shown home=not-drawn)', logs.length >= judgedN && judgedN > 0, logs.slice(0, 3));
    // RED CONTROL: the old markup -> the same judge must SEE the dashboard
    await page.evaluate(() => { document.getElementById('idmp-content').innerHTML = '<div id="idmp-placeholder">old markup</div>'; }); await W(700);
    const old = await page.evaluate(() => { const h = document.getElementById('idmp-home'); return !!h && !!h.offsetParent && getComputedStyle(h).display !== 'none'; });
    k.chk('NT-RED the old markup (#idmp-placeholder) makes the same judge see the Home dashboard (so NT2 can fail)', old, { homeShownWithOldMarkup: old });
  } catch (e) { k.chk('no-crash', false, String(e && e.stack || e).slice(0, 400)); }
  finally { await b.close(); srv.close(); }
  k.end();
})();
