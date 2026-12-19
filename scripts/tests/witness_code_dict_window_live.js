#!/usr/bin/env node
// WITNESS W-CODE-DICT-WINDOW-LIVE — the generated Code Dictionary bundle installed in the REAL ERP page, by its URL, from the Plugins pill.
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G2 (the page arm of W1 / W5 / W6). Issue: bim-ootb #4153.
// Read the log after every run. Verdict line: §CODE_DICT_WINDOW_LIVE … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "it stages in a node harness but not in the page a person uses" (a 3.5 MB module import, the page's own
// registry and role gate, the page's live database). Judged by numbers read from the page: the registry's state, row counts of the page's
// database against the generator's rows, the active windows and their menu leaves. NOT judged here (said plainly): the grid drawn in the DOM;
// the rows a tab selects are judged by W-CODE-DICT-WINDOW through the same generic GridTab layer the page uses.
// RED CONTROL: before the install the same reads must say "not there" (0 active windows, no CF table), so the judge is not reading leftovers.
// INCONCLUSIVE, never PASS: no browser on this machine. One headless Chromium, --disable-gpu.
// PROVES: scripts/gen_code_dict.js G2
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const paths = require('../../witness_kit/paths.js'), gen = require('../gen_code_dict.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png' };
(async () => {
  let PW; try { PW = require(paths.nodeModule('playwright')); } catch (e) { say('§CODE_DICT_WINDOW_LIVE verdict=INCONCLUSIVE (no playwright: ' + e.message + ')'); process.exit(1); }
  const res = await gen.build({ root: ROOT, app: 'viewer' }), T = gen.tablesOf(res);
  const bundle = path.join(ROOT, 'devtools', 'code-facts', 'code_dictionary.bundle.mjs'); gen.writeBundle(res, bundle);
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
        state: (((window.PluginEngine._reg() || { list: () => [] }).list()).filter(b => b.id === 'org.codefacts.dictionary')[0] || {}).state || null }; }, Object.keys(T).filter(n => n !== 'CF_App'));
    await pg.evaluate(() => { const c = document.getElementById('pe-ov'); if (c) c.remove(); window.IdmpPillActions.plugin(); }); await pg.waitForSelector('#pe-url', { timeout: 20000 }); await pg.waitForTimeout(800);
    const before = await probe();
    const red = before.windows === 0 && before.state === null && before.counts.every(c => c === 'ERR' || c === 0);
    say('§CODE_DICT_WINDOW_LIVE_BEFORE ' + JSON.stringify(before) + ' red_control(not there yet)=' + (red ? 'Y' : 'N'));
    const t0 = Date.now(); await pg.fill('#pe-url', base + '/devtools/code-facts/code_dictionary.bundle.mjs'); await pg.evaluate(() => { window.APP.roleId = 0; }); await pg.click('#pe-install');   // role 0 = System Administrator, the only role the registry lets install (as witness_team_releases does)
    await pg.waitForFunction(() => ((window.PluginEngine._reg() || { list: () => [] }).list().filter(b => b.id === 'org.codefacts.dictionary')[0] || {}).state === 'ACTIVE', null, { timeout: 120000 }).catch(() => {});
    const ms = Date.now() - t0, after = await probe(), names = Object.keys(T).filter(n => n !== 'CF_App'), want = names.map(n => T[n].length);
    const staged = logs.filter(l => /§CODE_DICT_BUNDLE staged/.test(l)).pop() || '', genW = res.access.filter(a => a.table === 'element_transforms' && a.mode !== 'R').length;
    const heap = await pg.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1));
    say('§CODE_DICT_WINDOW_LIVE_AFTER ' + JSON.stringify(after) + ' want_counts=' + JSON.stringify(want) + ' install_ms=' + ms + ' heap_mb=' + heap + ' log=' + staged + (errs.length ? ' page_errors=' + errs.slice(0, 3).join(' | ') : ''));
    if (after.state !== 'ACTIVE') say('  [page] ' + logs.filter(l => /PLUGIN|ROLE|CODE_DICT|Ninja|NINJA|rror/.test(l)).slice(-8).map(l => l.slice(0, 300)).join('\n  [page] ') + '\n  [errs] ' + errs.join(' | ') + '\n  [toast] ' + (await pg.evaluate(() => (document.querySelector('.pe-toast, #pe-toast, .toast') || {}).textContent || '')));
    const ok = after.state === 'ACTIVE' && JSON.stringify(after.counts) === JSON.stringify(want) && after.windows === 2 && after.menus >= 2 && after.writers === genW && genW > 0 && !!staged;
    verdict = !red ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL';
    say(`§CODE_DICT_WINDOW_LIVE host=127.0.0.1 state=${after.state} rows=${after.counts.reduce((a, b) => a + (+b || 0), 0)}/${want.reduce((a, b) => a + b, 0)} windows=${after.windows}/2 menu_leaves=${after.menus} writers_same_as_terminal=${after.writers === genW ? 'Y' : 'N'} install_ms=${ms} heap_mb=${heap} red=${red ? '1/1' : '0/1'} verdict=${verdict}`);
  } catch (e) { say('§CODE_DICT_WINDOW_LIVE crash=' + String(e && e.message).slice(0, 300) + ' verdict=FAIL'); }
  await br.close(); srv.close();
  const logArg = process.argv.indexOf('--log'); if (logArg > 0) fs.writeFileSync(process.argv[logArg + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
