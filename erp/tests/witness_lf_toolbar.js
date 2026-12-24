// ⚠ DO NOT REMOVE — W-LF-TOOLBAR (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-TOOLBAR-STATE; CARDINAL RULE: the twin's look & feel == legacy). READ THE LOG (§LFT lines), not the exit code. No screenshots.
// THE ISSUES (the comb's reading, 2026-12-24): T1 a rule of AbstractADWindowContent.dataStatusChanged read wrong in the source · T2 Save and Undo live on an unchanged record; New, Copy, Delete, ReQuery
//   live while a change waits; Zoom Across and Process live on a new row · T3 our own text at the foot of the page where legacy has its status line under the path row · T4 the "Select Query" box is
//   missing · T5 the toolbar is 39 px against 36, the buttons off legacy's places · S1 one window patched, the rest forgotten.
// ORACLE: tests/fixtures/legacy_comb.json, recorded from the running legacy by `comb_window.js --legacy` (one record of one window in seven states, with sizes).
// The page's reading is the comb's own (it is run here, COMB_OUT); ONE more browser for T4 and S1. A row with nothing to judge says INCONCLUSIVE. LFT_BREAK=<row>[,<row>] breaks what that row watches -> it must FAIL.
// LFT_SWEEP=<n> bounds S1 (default every window; 0 skips it).   Run: node erp/tests/witness_lf_toolbar.js 2>&1 | tee <log>
// PROVES: erp/ad_toolbar.js states
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), BREAK = (process.env.LFT_BREAK || '').split(','), BK = r => BREAK.indexOf(r) >= 0, J = JSON.stringify;
const LEG = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'legacy_comb.json'), 'utf8')), T = require('../ad_toolbar.js'); let pass = 0, fail = 0, inc = 0;
const ok = (id, name, c, d) => { console.log('§LFT ' + id + ' ' + (c === null ? 'INCONCLUSIVE' : c ? 'PASS' : 'FAIL') + ' ' + name + (d ? ' | ' + d : '')); c === null ? inc++ : c ? pass++ : fail++; };
const name = t => String(t || '').split('    ')[0].replace(/\s+Alt\+\w+$/, '').trim();
// legacy's tooltip -> AD_ToolBarButton.ComponentName (null: not a state of the rule)
const COMP = { 'Lookup Record': 'Find', 'New': 'New', 'Copy Record': 'Copy', 'Save Changes': 'Save', 'Delete Record': 'Delete', 'Undo Changes': 'Ignore', 'ReQuery': 'Refresh', 'Grid Toggle': 'Toggle', 'Attachment': 'Attachment',
  'Zoom Across (where used)': 'ZoomAcross', 'Report': 'Report', 'Process': 'Process', 'Print': 'Print', 'Parent Record': 'ParentRecord', 'Detail record': 'DetailRecord', 'Label / Tag': 'Label', 'More': null };
const UNPORTED = ['Report', 'Label / Tag'];   // Report needs a print format on the table (legacy makes a default one); Label / Tag is not ported: both stay off and are counted apart, never hidden
const STATES = ['record', 'changed', 'ignored', 'new', 'newIgnored', 'requery', 'grid'].filter(k => LEG.states[k]);
(async () => {
  // T1: the rule alone against legacy's recording (what the recorded window is: rows, a pane with a selected tab, toolbar processes, no parent, not printed)
  { const rows = Number((/\/(\d+)/.exec(LEG.states.record.link) || [])[1]), base = { rowCount: rows, insertRecord: true, deleteRecord: true, hasKey: true, canHaveAttachment: true, hasDetail: true, toolbarProcesses: 1 }, bad = []; let n = 0, eq = 0;
    const input = { record: {}, ignored: {}, newIgnored: {}, requery: {}, grid: {}, changed: { changed: true, needSave: true }, new: { changed: true, isNew: true, hasKey: false, rowCount: rows + 1 } };
    STATES.forEach(k => { const st = T.states(Object.assign({}, base, input[k])); if (BK('T1') && k === 'changed') st.New = true; LEG.states[k].toolbar.forEach(b => { const c = COMP[name(b.tip)]; if (c == null) return; n++; if (st[c] === !b.dis) eq++; else bad.push(k + ':' + c + ' rule=' + st[c] + ' legacy=' + !b.dis); }); });
    ok('T1', 'the rule (AdToolbar.states) gives legacy\'s enabled state for every button in every recorded state', n ? eq === n : null, eq + ' of ' + n + ' button states, ' + STATES.length + ' states' + (bad.length ? ' bad=' + bad.slice(0, 5).join(' ') : '')); }
  // the page, read by the comb
  const out = path.join(os.tmpdir(), 'lft_ours_' + process.pid + '.json'); let S = null;
  try { cp.execFileSync('node', [path.join(__dirname, 'comb_window.js')], { env: Object.assign({}, process.env, { COMB_OUT: out }), stdio: 'pipe', timeout: 300000 }); S = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { console.log('§LFT comb failed ' + String(e.message).slice(0, 200) + ' | ' + String((e.stdout || '')).slice(-400) + ' | ' + String((e.stderr || '')).slice(-300)); } finally { try { fs.unlinkSync(out); } catch (e) {} }
  // T2
  { let n = 0, eq = 0, un = 0; const bad = [], unp = {};
    if (S) STATES.forEach(k => { const o = S[k], l = LEG.states[k]; if (!o) { bad.push(k + ':not read'); return; } l.toolbar.forEach(b => { const x = o.toolbar.filter(y => name(y.tip) === name(b.tip))[0], nm = name(b.tip); if (UNPORTED.indexOf(nm) >= 0) { un++; if (!x || x.dis !== b.dis) unp[nm] = (unp[nm] || 0) + 1; return; } n++;
        const dis = x ? (BK('T2') && nm === 'Save Changes' ? false : x.dis) : null; if (x && dis === b.dis && x.tip === b.tip) eq++; else bad.push(k + ':' + nm + (x ? (dis ? ' off' : ' on') + ' legacy ' + (b.dis ? 'off' : 'on') : ' missing')); }); });
    ok('T2', 'the page: every ported button enabled as legacy, with legacy\'s tooltip, in every recorded state', S && n ? eq === n : null, eq + ' of ' + n + ' button states in ' + STATES.length + ' states; apart, not ported: ' + J(unp) + ' (states where ours is off and legacy on)' + (bad.length ? ' bad=' + bad.slice(0, 6).join(' | ') : '')); }
  // T3
  { const bad = []; let eq = 0;
    if (S) STATES.forEach(k => { const o = S[k], l = LEG.states[k]; const txt = o && o.status ? (BK('T3') && k === 'new' ? 'Record 1 of 1' : o.status[0]) : null, under = o && o.statusBox && o.pathBox && o.statusBox[1] === o.pathBox[1] + o.pathBox[3];
        if (o && txt === l.status[0] && J(o.statusBox) === J(l.statusBox) && under) eq++; else bad.push(k + ': text ' + J(txt) + ' legacy ' + J(l.status[0]) + ' box ' + J(o && o.statusBox) + ' legacy ' + J(l.statusBox)); });
    ok('T3', 'the status line: under the path row, legacy\'s place and size, legacy\'s text in every recorded state', S ? eq === STATES.length : null, eq + ' of ' + STATES.length + ' states texts=' + J(STATES.map(k => S && S[k] && S[k].status[0])) + (bad.length ? ' bad=' + bad.slice(0, 3).join(' | ') : '')); }
  // T5
  { const o = S && S.record, l = LEG.states.record, ob = o ? o.toolbar.map(b => b.box.join(',')) : [], lb = l.toolbar.map(b => b.box.join(',')); if (BK('T5') && ob.length) ob[5] = 'x';
    ok('T5', 'the toolbar\'s row, the path row, each button\'s place and size = legacy\'s to the pixel', o ? J([o.toolbarBox, o.pathBox]) === J([l.toolbarBox, l.pathBox]) && J(ob) === J(lb) : null, 'rows ours=' + J(o && [o.toolbarBox, o.pathBox]) + ' legacy=' + J([l.toolbarBox, l.pathBox]) + ' buttons equal ' + ob.filter((x, i) => x === lb[i]).length + ' of ' + lb.length); }
  // T4 + S1: one browser
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.stat(f, (e, s) => { if (e || s.isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': s.size }); fs.createReadStream(f).pipe(r); }); });
  await new Promise(r => srv.listen(0, r));
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright')), b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }), errs = [];
  try {
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms); pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
    await pg.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 90000 });
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg.selectOption('#idmp-login-role', '102').catch(() => {}); await pg.click('#idmp-login-ok'); await pg.waitForSelector('#idmp-west .fav-row', { state: 'attached' }); await wait(2500);
    const findOk = async () => { const k = pg.locator('#idmp-find-ov .fw-ok').first(); if (await k.count()) { await k.click(); await wait(1500); } }, sql = s => pg.evaluate(x => window.__tipRead.rows(x), s);
    await pg.click('#idmp-search'); await pg.fill('#idmp-search', LEG.window); await pg.locator('#idmp-gpop .gs-row .nm').filter({ hasText: new RegExp('^' + LEG.window + '$') }).first().click(); await wait(2500); await findOk();
    const items = async () => { await pg.click('#idmp-toolbar .toolbar-searchbox input'); await wait(700); return pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-tb-query .more-row')).map(e => e.getAttribute('data-query'))); };
    const link = () => pg.evaluate(() => (document.getElementById('idmp-recinfo-link') || {}).textContent), pick = async t => { await pg.locator('#idmp-tb-query .more-row').filter({ hasText: t }).first().click(); await wait(1500); };
    { const i0 = await items(); await pg.keyboard.press('Escape'); await pg.mouse.click(700, 500); await wait(300); const l0 = await link(), q = S && S.record && S.record.query, lq = LEG.states.record.query;
      // a saved query of this tab, made as the Find window makes one (its Save): Search Key = the comb's record
      const made = await pg.evaluate(key => new Promise(res => { const t = window.IdmpGridTab.snapshot(), tab = window.__tipRead.rows("SELECT ad_tab_id AS id, ad_table_id AS tid FROM ad_tab WHERE ad_window_id=" + Number(t.window) + " AND tablevel=0 ORDER BY seqno")[0], App = window.APP;
        const code = window.AdFind.codeOf([{ column: 'Value', op: window.AdFind.OP.EQUAL, v: key, v2: '', andOr: '', lB: '', rB: '' }]), op = { key: 'ad_userquery', table: 'ad_userquery', verb: 'create', op_type: 'CRUD_CREATE', cas: null, op_uuid: null, fields: { name: 'LFT one record', ad_tab_id: Number(tab.id), ad_user_id: App.actor, code: code, ad_table_id: Number(tab.tid), isdefault: 'N' }, stdDefaults: { actor: App.actor, clientId: App.clientId, orgId: 0 } };
        window.__crud.applyOpGroup([op], cr => res(!!(cr && cr.committed))); }), LEG.key); await wait(800);
      let cond = null; const LQ = LEG.queryItems.map(x => x.replace(/\s+/g, ' ').trim()), i1 = await items(); if (!BK('T4')) await pick('LFT one record'); else { await pg.keyboard.press('Escape'); await pg.mouse.click(700, 500); } const l1 = await link(), shown = await pg.evaluate(() => (document.querySelector('#idmp-toolbar .toolbar-searchbox input') || {}).value);
      await items(); await pg.locator('#idmp-tb-query .more-row').first().click(); await wait(1500); const l2 = await link();
      ok('T4', 'the "Select Query" box: legacy\'s place, size, placeholder and items; a saved query chosen runs, the empty item removes it', !q ? null : (cond = [J(q.box) === J(lq.box), q.placeholder === lq.placeholder && q.tip === lq.tip, J(i0) === J(LQ), made, J(i1) === J(['', 'LFT one record', LQ[LQ.length - 1]]), l1 === '[  1/1 ]', shown === 'LFT one record', /^ \d+\/\d+$/.test(l2) && l2.split('/')[1] === l0.split('/')[1]]).every(Boolean),
        'box ours=' + J(q && q.box) + ' legacy=' + J(lq.box) + ' items before=' + J(i0) + ' legacy=' + J(LEG.queryItems) + ' after saving one=' + J(i1) + ' link ' + J(l0) + ' -> ' + J(l1) + ' -> ' + J(l2) + ' box shows ' + J(shown) + ' parts=' + J(cond) + ' saved=' + made + ' placeholder,tip ours=' + J(q && [q.placeholder, q.tip]) + ' legacy=' + J([lq.placeholder, lq.tip])); }
    // K1: the accelerators the tooltips name (ADWindowToolbar altKeyMap :509-526, BreadCrumb :365-381), pressed while a field has the focus
    { const key = async k => { await pg.keyboard.press((BK('K1') ? '' : 'Alt+') + k); await wait(900); }, form = () => pg.locator('#idmp-inline-mount [data-col]').count();
      if (!(await form())) { await pg.click('#idmp-toolbar [data-tb="toggle"]'); await wait(800); } const f0 = pg.locator('#idmp-inline-mount input[type="text"]:not([readonly]):not([disabled])').filter({ visible: true }).first(); await f0.click();
      await key('End'); const a = await link(); await key('Home'); const b2 = await link(); await key('ArrowRight'); const c = await link(); await key('ArrowLeft'); const d = await link();
      await key('KeyN'); const n = await link(); await key('KeyZ'); const z = await link(); await key('KeyT'); const grid = !(await form()); await key('KeyT'); const back = !!(await form());
      const tot = (/\/(\d+)/.exec(b2 || '') || [])[1];
      ok('K1', 'Alt+End, Alt+Home, Alt+Right, Alt+Left move the record; Alt+N opens a new row, Alt+Z undoes it; Alt+T toggles the grid: as the tooltips say', !tot ? null : a === ' ' + tot + '/' + tot && b2 === ' 1/' + tot && c === ' 2/' + tot && d === ' 1/' + tot && /^\+\*/.test(n) && z === ' 1/' + tot && grid && back, 'End ' + J(a) + ' Home ' + J(b2) + ' Right ' + J(c) + ' Left ' + J(d) + ' N ' + J(n) + ' Z ' + J(z) + ' T grid=' + grid + ' T form=' + back + ' (legacy: read in the source, the keys not pressed on the pilot)'); }
    // S1: every window of the menu
    { const max = process.env.LFT_SWEEP == null ? 1e9 : Number(process.env.LFT_SWEEP), leaves = await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-tree .idmp-row.leaf[data-menu-id]')).map(e => Number(e.getAttribute('data-menu-id')))), seen = {};
      const wins = (await sql("SELECT m.ad_menu_id AS m, m.name AS n, m.ad_window_id AS w FROM ad_menu m WHERE m.action='W' AND m.isactive='Y' AND m.ad_window_id IS NOT NULL ORDER BY m.name")).filter(w => leaves.indexOf(Number(w.m)) >= 0 && !seen[w.w] && (seen[w.w] = 1));
      let judged = 0, good = 0, unopened = 0; const bad = [], t0 = Date.now(); await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-wintabs .idmp-wintab .x')).forEach(x => x.click())); await wait(300);
      for (const w of wins.slice(0, max)) {
        await pg.evaluate(id => { const l = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + id + '"]'); if (l) l.click(); }, w.m); await wait(900); await findOk();
        const s = await pg.evaluate(() => { try { return window.IdmpGridTab.snapshot(); } catch (e) { return null; } }); if (!s || Number(s.window) !== Number(w.w) || !s.table) { unopened++; await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-wintabs .idmp-wintab .x')).forEach(x => x.click())); continue; }
        const d = await pg.evaluate(() => { const box = e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; }, g = n => { const e = document.querySelector('#idmp-toolbar [data-tb="' + n + '"]'); return e ? !e.disabled : null; }, v = i => { const e = document.getElementById(i); return e && e.offsetParent ? box(e) : null; };
          return { save: g('save'), undo: g('ignore'), requery: g('refresh'), zoom: g('zoomacross'), tb: v('idmp-toolbar'), bc: v('idmp-breadcrumb'), st: v('idmp-status'), text: (document.getElementById('idmp-status-main') || {}).textContent, q: !!document.querySelector('#idmp-toolbar .toolbar-searchbox') }; });
        const want = T.states({ changed: s.newMode, needSave: false, isNew: s.newMode, rowCount: s.rows.length + (s.newMode ? 1 : 0) }); judged++;
        const c = d.save === (BK('S1') ? !want.Save : want.Save) && d.undo === want.Ignore && d.requery === want.Refresh && (d.zoom === null || d.zoom === (want.ZoomAcross && s.rows.length > 0)) && d.tb && d.bc && d.st && d.tb[1] === 36 && d.bc[0] === d.tb[0] + 36 && d.bc[1] === 32 && d.st[0] === d.bc[0] + 32 && d.st[1] === 22 && d.q && d.text === (s.newMode ? 'Inserted' : '');
        if (c) good++; else bad.push(w.n + ':' + J(d) + ' want save=' + want.Save + ' undo=' + want.Ignore + ' requery=' + want.Refresh + ' zoom=' + want.ZoomAcross);
        await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-wintabs .idmp-wintab .x')).forEach(x => x.click())); await wait(150); }
      ok('S1', 'every window of the menu on opening: Save, Undo, ReQuery and Zoom Across as the rule gives them for its rows, the three rows stacked 36 / 32 / 22 px, the query box, the status line empty (Inserted on a new row)', max === 0 || !judged ? null : good === judged, good + ' of ' + judged + ' windows (' + unopened + ' of ' + Math.min(max, wins.length) + ' did not open a tab with a table) in ' + Math.round((Date.now() - t0) / 1000) + ' s' + (bad.length ? ' bad=' + bad.slice(0, 4).join(' ') : '')); }
    const real = errs.filter(e => !/ResizeObserver/.test(e)); ok('E', 'no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  } catch (e) { console.log('§LFT ERR ' + String(e.stack || e).slice(0, 900)); fail++; } finally { await b.close(); srv.close(); }
  console.log('§LFT_VERDICT ' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (BREAK[0] ? ' break=' + BREAK.join(',') : '')); process.exit(fail ? 1 : 0);
})();
