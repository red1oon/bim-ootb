// ⚠ DO NOT REMOVE — W-LF-WINDOWBODY (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-WINDOWBODY; CARDINAL RULE: the twin's look & feel == legacy). READ THE LOG (§LFB lines), not the exit code. No screenshots.
// THE ISSUES, one row each: A1 / A2 a window whose first tab has no row opens on an empty form (legacy: on a new row, in every window) · K2 a key that moves the record where legacy's does nothing, or the other way round ·
//   Q1 the record stands elsewhere after a saved query is removed · S1..S5 a sort tab drawn as a grid (legacy: two lists and four buttons, saved together) · T1..T6 a tree tab without its tree ·
//   D1 / D2 the pane's height cannot be dragged, or is forgotten · V1 a row's unsaved change saved on the way into the child tab (legacy takes it along) · I1 the buttons' pictures are not the theme's glyphs.
// ORACLE: tests/fixtures/legacy_windowbody.json, recorded from the running legacy by oracle_legacy_windowbody.js. ONE browser. A row with nothing to judge says INCONCLUSIVE.
// LFB_BREAK=<row>[,<row>] breaks what that row watches -> it must FAIL. LFB_ONLY=<row>[,<row>] runs those rows only (their first letter is enough). LFB_SWEEP=<n> bounds A2 (default: every window; 0 skips it).
// Run: node erp/tests/witness_lf_windowbody.js 2>&1 | tee <log>
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), BREAK = (process.env.LFB_BREAK || '').split(','), BK = r => BREAK.indexOf(r) >= 0, ONLY = (process.env.LFB_ONLY || '').split(',').filter(Boolean), on = r => !ONLY.length || ONLY.some(o => r.indexOf(o) === 0);
const LEG = JSON.parse(fs.readFileSync(process.env.LFB_FIXTURE || path.join(__dirname, 'fixtures', 'legacy_windowbody.json'), 'utf8')), J = JSON.stringify; let pass = 0, fail = 0, inc = 0;
const ok = (r, t, v, d) => { if (v === null) { inc++; console.log('§LFB ' + r + ' INCONCLUSIVE ' + t + ' :: ' + (d || '')); return; } v ? pass++ : fail++; console.log('§LFB ' + r + ' ' + (v ? 'PASS ' : 'FAIL ') + t + ' :: ' + (d || '')); };
(async () => {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.stat(f, (e, s) => { if (e || s.isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': s.size }); fs.createReadStream(f).pipe(r); }); });
  await new Promise(r => srv.listen(0, r));
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright')), b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }), errs = [];
  try {
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms), lines = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { const t = m.text(); if (/§(SORTTAB|TREETAB|UDP4|TB-KEY|DETAILPANE|TABMOD)/.test(t)) lines.push(t); if (process.env.LFB_LOG) console.log('  page ' + t.slice(0, 300)); });
    const login = async () => { await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
      await pg.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 90000 });
      await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg.selectOption('#idmp-login-role', '102').catch(() => {}); await pg.click('#idmp-login-ok'); await pg.waitForSelector('#idmp-west .fav-row', { state: 'attached' }); await wait(2500); };
    await login();
    const sql = s => pg.evaluate(x => window.__tipRead.rows(x), s), snap = () => pg.evaluate(() => window.IdmpGridTab.snapshot());
    const findOk = async () => { const k = pg.locator('#idmp-find-ov .fw-ok').first(); if (await k.count()) { await k.click(); await wait(900); return true; } return false; };
    const closeAll = async () => { for (let i = 0; i < 6 && await pg.locator('#idmp-wintabs .idmp-wintab .x').count(); i++) { await pg.evaluate(() => { const x = document.querySelector('#idmp-wintabs .idmp-wintab .x'); if (x) x.click(); }); await wait(120); const d = pg.locator('#idmp-dirty-ov button').last(); if (await d.count()) { await d.click(); await wait(120); } } };
    const openMenu = async m => { await pg.evaluate(id => { const l = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + id + '"]'); if (l) l.click(); }, m); await wait(700); };
    const menus = await sql("SELECT m.ad_menu_id AS m, m.name AS n, m.ad_window_id AS w FROM ad_menu m WHERE m.action='W' AND m.isactive='Y' AND m.ad_window_id IS NOT NULL ORDER BY m.name"), leaves = await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-tree .idmp-row.leaf[data-menu-id]')).map(e => Number(e.getAttribute('data-menu-id')))), mine = menus.filter(w => leaves.indexOf(Number(w.m)) >= 0);
    const openName = async (n, noFind) => { await closeAll(); const m = mine.filter(x => x.n === n)[0]; if (!m) return false; await openMenu(m.m); if (!noFind) await findOk(); await wait(300); return true; };
    const zoom = async (t, id) => { await closeAll(); const w = await pg.evaluate(a => { const r = window.__tipRead.rows("SELECT ad_window_id AS w FROM ad_table WHERE lower(tablename)='" + a[0].toLowerCase() + "'")[0]; return window.IdmpHost.zoom(Number(r.w), null, Number(a[1])); }, [t, id]); await wait(1500); return w; };
    const state = () => pg.evaluate(() => { const v = e => e && e.offsetParent !== null, q = s => document.querySelector(s), l = q('#idmp-recinfo-link'), P = window.IdmpGridTab.pane && window.IdmpGridTab.pane();
      return { path: (q('#idmp-breadcrumb .bc-paths') || {}).textContent, rec: v(l) ? l.textContent : null, status: (q('#idmp-status-main') || {}).textContent, view: q('#idmp-content .idmp-grid') ? 'grid' : 'form', live: Array.from(document.querySelectorAll('#idmp-toolbar [data-tb]')).filter(e => !e.disabled).map(e => e.title.split('   ')[0].trim()), find: !!q('#idmp-find-ov'), pane: P ? P.tab : null }; });
    const tb = n => '#idmp-toolbar [data-tb="' + n + '"]', isLive = async s => { const l = pg.locator(s).first(); return await l.count() > 0 && !(await l.isDisabled()); };

    // ---- A1: the recorded windows ----
    if (on('A1')) { const A = LEG.autonew || {}, bad = [], other = [], gone = []; let n = 0, good = 0;
      for (const W of Object.keys(A)) { const l = A[W]; if (!(await openName(W, true))) { gone.push(W); continue; } const f = await findOk(), s = await state(), num = x => (/^(\+?)[ *]*(-?\d+)\/(\d+)/.exec(String(x).replace(/^\[ | \]$/g, '')) || []).slice(1), a = num(l.rec), z = num(s.rec), empty = x => x[0] === '+' || x[2] === '0';
        if (!a.length || empty(a) !== empty(z)) { other.push(W + ' ' + l.rec + ' / ' + s.rec); continue; } n++; const lf = l.how === 'find';
        if (lf === f && (!empty(a) || (l.rec.trim() === String(BK('A1') ? ' 0/0' : s.rec).trim() && l.view === s.view && l.status === s.status))) good++; else bad.push(W + ' ours=' + J([f, s.rec, s.view, s.status]) + ' legacy=' + J([lf, l.rec, l.view, l.status])); }
      ok('A1', 'the recorded windows open as legacy: the Find window or not, on a new row or not, the record link, the view, the status line', n ? !bad.length : null, good + ' of ' + n + ' windows (new row in legacy: ' + Object.keys(A).filter(W => /^\+/.test(A[W].rec || '')).length + '); not compared, one side has rows: ' + other.length + (other.length ? ' ' + other.slice(0, 5).join('; ') : '') + '; not in our menu: ' + gone.length + (bad.length ? ' bad=' + bad.slice(0, 8).join(' ; ') : '')); }
    // ---- A2: every window of the menu ----
    if (on('A2')) { const max = process.env.LFB_SWEEP == null ? 1e9 : Number(process.env.LFB_SWEEP), seen = {}, wins = mine.filter(w => !seen[w.w] && (seen[w.w] = 1)).slice(0, max), bad = []; let judged = 0, good = 0, news = 0, shut = 0, noTable = 0; const t0 = Date.now();
      for (const w of wins) { await closeAll(); await openMenu(w.m); const f = await findOk(), s = await snap().catch(() => null); if (!s || Number(s.window) !== Number(w.w) || !s.table) { noTable++; continue; } if (s.rows.length) continue; judged++;
        const t = (await sql("SELECT t.isinsertrecord AS i, t.isreadonly AS r, tb.isview AS v FROM ad_tab t JOIN ad_table tb ON tb.ad_table_id=t.ad_table_id WHERE t.ad_window_id=" + Number(w.w) + " AND t.isactive='Y' ORDER BY t.seqno LIMIT 1"))[0], want = !f && t.i !== 'N' && t.r !== 'Y' && t.v !== 'Y'; if (want) news++; else shut++;
        if (!!s.newMode === (BK('A2') ? !want : want)) good++; else bad.push(w.n + ' new=' + s.newMode + ' want=' + want); }
      ok('A2', 'every window of the menu whose first tab has no row: on a new row when the tab takes one, else empty', judged ? good === judged : null, good + ' of ' + judged + ' windows without a row (' + news + ' take a new row, ' + shut + ' do not or asked first) among ' + wins.length + '; ' + noTable + ' did not open a tab with a table; ' + Math.round((Date.now() - t0) / 1000) + ' s' + (bad.length ? ' bad=' + bad.slice(0, 8).join('; ') : '')); }
    //ROWS
    const real = errs.filter(e => !/ResizeObserver/.test(e)); ok('E', 'no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  } catch (e) { console.log('§LFB ERR ' + String(e.stack || e).slice(0, 900)); fail++; } finally { await b.close(); srv.close(); }
  console.log('§LFB_VERDICT ' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (BREAK[0] ? ' break=' + BREAK.join(',') : '') + (ONLY.length ? ' only=' + ONLY.join(',') : '')); process.exit(fail ? 1 : 0);
})();
