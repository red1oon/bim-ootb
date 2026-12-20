#!/usr/bin/env node
// WITNESS W-CODE-DICT-WINDOW-LIVE — the generated Code Dictionary bundle installed in the REAL ERP page, by its URL, from the Plugins pill.
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G2 (the page arm of W1 / W5 / W6). Issue: bim-ootb #4153.
// Read the log after every run. Verdict line: §CODE_DICT_WINDOW_LIVE … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "it stages in a node harness but not in the page a person uses" (a 3.5 MB module import, the page's own
// registry and role gate, the page's live database). Judged by numbers read from the page: the registry's state, row counts of the page's
// database against the generator's rows, the active windows and their menu leaves. The grid IS judged in the DOM since bim-ootb #4162: after a reload, as the client
// admin role, each window's menu leaf is in the tree, it opens with its columns and rows that carry text, and its first detail tab shows rows. Which rows belong to
// which parent is judged by W-CODE-DICT-WINDOW through the same generic GridTab layer the page uses.
// RED CONTROL: before the install the same reads must say "not there" (0 active windows, no CF table), so the judge is not reading leftovers.
// INCONCLUSIVE, never PASS: no browser on this machine. One headless Chromium, --disable-gpu.
// JASAD D1 (bim-compiler prompts/JASAD_ROADMAP.md): LIVE-RO, the page's toolbar offers no New / Copy / Delete on the dictionary windows (views).
// PROVES: scripts/gen_code_dict.js G2
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const paths = require('../../witness_kit/paths.js'), gen = require('../gen_code_dict.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png' };
(async () => {
  let PW; try { PW = require(paths.nodeModule('playwright')); } catch (e) { say('§CODE_DICT_WINDOW_LIVE verdict=INCONCLUSIVE (no playwright: ' + e.message + ')'); process.exit(1); }
  const res = await gen.buildAll({ root: ROOT }), T = gen.tablesOf(res);
  const bundle = path.join(ROOT, 'devtools', 'code-facts', 'code_dictionary.bundle.mjs'); gen.writeBundle(res, bundle);
  const STAGED = gen.bundleParts(res).model.tables.map(t => t.name);   // the tables the bundle stages (JASAD D1: CF_Step is not one)
  const srv = http.createServer((req, rs) => { const p = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { rs.writeHead(403); rs.end(); return; }
    fs.readFile(f, (e, b) => { if (e) { rs.writeHead(404); rs.end(); return; } rs.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); rs.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port, br = await PW.chromium.launch({ headless: true, args: ['--disable-gpu'] });
  let verdict = 'FAIL';
  try {
    const pg = await (await br.newContext()).newPage(), logs = [], errs = []; pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => errs.push(String(e.message).slice(0, 160)));
    await pg.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=143&record=108', { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__idmpDb && window.__crud && window.PluginEngine && window.__idmpDb.exec('SELECT count(*) FROM ad_table')[0].values[0][0] > 0, null, { timeout: 180000 });
    await pg.evaluate(() => { window.APP = window.APP || {}; window.APP.roleId = 0; window.APP.actor = window.APP.actor || 'SuperUser'; });   // the registry admits only System Administrator (W-PLUGIN-ROLE)
    const probe = () => pg.evaluate(names => { const db = window.__idmpDb, one = s => { try { const r = db.exec(s); return r.length ? r[0].values[0][0] : null; } catch (e) { return 'ERR'; } };
      return { counts: names.map(n => one('SELECT COUNT(*) FROM ' + n)), windows: one("SELECT COUNT(*) FROM AD_Window w WHERE w.IsActive='Y' AND w.AD_Window_ID IN (SELECT AD_Window_ID FROM AD_Table WHERE TableName IN ('CF_Table','CF_Module') AND IsActive='Y')"),
        menus: one("SELECT COUNT(*) FROM AD_Menu m WHERE m.IsActive='Y' AND m.AD_Window_ID IN (SELECT AD_Window_ID FROM AD_Table WHERE TableName IN ('CF_Table','CF_Module') AND IsActive='Y')"),
        writers: one("SELECT COUNT(*) FROM CF_TableAccess a JOIN CF_Table t ON t.CF_Table_ID=a.CF_Table_ID WHERE t.Name='element_transforms' AND a.Mode<>'R'"),
        state: (((window.PluginEngine._reg() || { list: () => [] }).list()).filter(b => b.id === 'org.codefacts.dictionary')[0] || {}).state || null }; }, STAGED);
    await pg.evaluate(() => { const c = document.getElementById('pe-ov'); if (c) c.remove(); window.IdmpPillActions.plugin(); }); await pg.waitForSelector('#pe-url', { timeout: 20000 }); await pg.waitForTimeout(800);
    const before = await probe();
    const red = before.windows === 0 && before.state === null && before.counts.every(c => c === 'ERR' || c === 0);
    say('§CODE_DICT_WINDOW_LIVE_BEFORE ' + JSON.stringify(before) + ' red_control(not there yet)=' + (red ? 'Y' : 'N'));
    const t0 = Date.now(); await pg.fill('#pe-url', base + '/devtools/code-facts/code_dictionary.bundle.mjs'); await pg.evaluate(() => { window.APP.roleId = 0; }); await pg.click('#pe-install');   // role 0 = System Administrator, the only role the registry lets install (as witness_team_releases does)
    await pg.waitForFunction(() => ((window.PluginEngine._reg() || { list: () => [] }).list().filter(b => b.id === 'org.codefacts.dictionary')[0] || {}).state === 'ACTIVE', null, { timeout: 120000 }).catch(() => {});
    const ms = Date.now() - t0, after = await probe(), names = STAGED, want = names.map(n => T[n].length);
    const staged = logs.filter(l => /§CODE_DICT_BUNDLE staged/.test(l)).pop() || '', genW = res.access.filter(a => a.table === 'element_transforms' && a.mode !== 'R').length;
    const heap = await pg.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1));
    say('§CODE_DICT_WINDOW_LIVE_AFTER ' + JSON.stringify(after) + ' want_counts=' + JSON.stringify(want) + ' install_ms=' + ms + ' heap_mb=' + heap + ' log=' + staged + (errs.length ? ' page_errors=' + errs.slice(0, 3).join(' | ') : ''));
    if (after.state !== 'ACTIVE') say('  [page] ' + logs.filter(l => /PLUGIN|ROLE|CODE_DICT|Ninja|NINJA|rror/.test(l)).slice(-8).map(l => l.slice(0, 300)).join('\n  [page] ') + '\n  [errs] ' + errs.join(' | ') + '\n  [toast] ' + (await pg.evaluate(() => (document.querySelector('.pe-toast, #pe-toast, .toast') || {}).textContent || '')));
    // ── what the USER sees (bim-ootb #4162): reload, log in as the client admin, the leaf is in the role's menu tree, the window opens with columns and rows ──
    const menuIds = await pg.evaluate(() => window.__idmpDb.exec("SELECT m.AD_Menu_ID, t.TableName FROM AD_Menu m JOIN AD_Table t ON t.AD_Window_ID=m.AD_Window_ID WHERE t.TableName IN ('CF_Table','CF_Module') AND m.IsActive='Y' ORDER BY 2")[0].values);
    await pg.goto(base + '/erp/idempiere.html?login=GardenAdmin', { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__idmpDb && window.__crud && window.PluginEngine && document.querySelectorAll('#idmp-tree .idmp-row.leaf[data-menu-id]').length > 50, null, { timeout: 180000 }); await pg.waitForTimeout(4000);
    const seen = { leaves: 0, wins: [] };
    for (const [mid, table] of menuIds) {
      const leaf = await pg.evaluate(m => { const e = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + m + '"]'); if (!e) return false; e.scrollIntoView(); e.click(); return true; }, mid);
      if (!leaf) { seen.wins.push({ table, leaf: false }); continue; } seen.leaves++;
      await pg.waitForTimeout(2500); await require('../../erp/tests/legacy_open.js').showAllRows(pg, { history: false });
      const grid = () => pg.evaluate(() => ({ cols: [...document.querySelectorAll('#idmp-content .idmp-grid thead th[data-ad-col]')].filter(th => th.style.display !== 'none').map(th => th.getAttribute('data-ad-col')), rows: document.querySelectorAll('#idmp-content .idmp-grid tbody tr').length,
        text: [...document.querySelectorAll('#idmp-content .idmp-grid tbody tr')].slice(0, 200).map(r => r.textContent.trim()).filter(Boolean).length, tabs: [...document.querySelectorAll('#idmp-tabstrip .idmp-adtab')].map(e => e.getAttribute('title')), labels: [...document.querySelectorAll('#idmp-tabstrip .idmp-adtab')].map(e => e.textContent.trim()) }));
      const tb = () => pg.evaluate(() => { const b = n => { const e = document.querySelector('[data-tb="' + n + '"]'); return e ? (e.disabled ? 'disabled' : 'ENABLED') : 'absent'; }; return { new: b('new'), del: b('delete'), copy: b('copy') }; });
      const m = await grid(); m.tb = await tb();
      const dbRows = await pg.evaluate(t => window.__idmpDb.exec('SELECT COUNT(*) FROM ' + t)[0].values[0][0], table);
      await pg.evaluate(() => { const t = document.querySelectorAll('#idmp-tabstrip .idmp-adtab')[1]; if (t) t.click(); }); await pg.waitForTimeout(2500);
      const d = await grid(); d.tb = await tb();
      seen.wins.push({ table, leaf: true, cols: m.cols, rows: m.rows, text: m.text, dbRows, tabs: m.tabs.length, tabNames: m.labels, dCols: d.cols, dRows: d.rows, dText: d.text, tb: m.tb, dTb: d.tb });
    }
    for (const x of seen.wins) say('  §CODE_DICT_WINDOW_LIVE_SEEN ' + JSON.stringify(x));
    const expectTabs = { CF_Table: 2, CF_Module: 5 };
    const labelsWant = { CF_Table: ['Table', 'Read and written at'], CF_Module: ['File', 'Tables it touches', 'Functions', 'Calls', 'Fields it uses'] };   // gen_code_dict.js SHEET, plain words (D1)
    const labelsOk = seen.wins.filter(x => x.leaf && JSON.stringify(x.tabNames) === JSON.stringify(labelsWant[x.table])).length;
    say(`  ${labelsOk === 2 ? 'PASS' : 'FAIL'} LIVE-NAMES the tab labels a person reads: ${JSON.stringify(seen.wins.map(x => [x.table, x.tabNames]))}`);
    // JASAD D1: the CF_ tables are views (AD_Table.IsView): New / Copy / Delete are never ENABLED on the master or the first detail tab (GridTab.java:155)
    const noWrite = t => !!t && t.new !== 'ENABLED' && t.del !== 'ENABLED' && t.copy !== 'ENABLED';
    const roSeen = seen.wins.filter(x => x.leaf && noWrite(x.tb) && noWrite(x.dTb)).length;
    say(`  ${roSeen === seen.wins.length && seen.wins.length === 2 ? 'PASS' : 'FAIL'} LIVE-RO the toolbar offers no New / Copy / Delete on ${roSeen} of ${seen.wins.length} windows (master and first detail tab): ${JSON.stringify(seen.wins.map(x => [x.table, x.tb, x.dTb]))}`);
    const seenOk = seen.wins.length === 2 && seen.wins.every(x => x.leaf && x.cols.includes('Name') && x.rows > 0 && x.text === x.rows && x.tabs === expectTabs[x.table] && x.dCols.includes('Name') && x.dRows > 0 && x.dText === x.dRows);
    const ok = seenOk && roSeen === 2 && labelsOk === 2 && after.state === 'ACTIVE' && JSON.stringify(after.counts) === JSON.stringify(want) && after.windows === 2 && after.menus >= 2 && after.writers === genW && genW > 0 && !!staged;
    verdict = !red ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL';
    say(`§CODE_DICT_WINDOW_LIVE host=127.0.0.1 state=${after.state} readonly_windows=${roSeen}/2 tab_labels=${labelsOk}/2 rows=${after.counts.reduce((a, b) => a + (+b || 0), 0)}/${want.reduce((a, b) => a + b, 0)} windows=${after.windows}/2 menu_leaves=${after.menus} writers_same_as_terminal=${after.writers === genW ? 'Y' : 'N'} install_ms=${ms} heap_mb=${heap} seen_by_role_102=${seenOk ? 'Y' : 'N'} (menu leaves in the tree=${seen.leaves}/2; each window: grid columns, rows with text, its detail tab) red=${red ? '1/1' : '0/1'} verdict=${verdict}`);
  } catch (e) { say('§CODE_DICT_WINDOW_LIVE crash=' + String(e && e.message).slice(0, 300) + ' verdict=FAIL'); }
  await br.close(); srv.close();
  const logArg = process.argv.indexOf('--log'); if (logArg > 0) fs.writeFileSync(process.argv[logArg + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
