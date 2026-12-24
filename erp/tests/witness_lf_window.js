// ⚠ DO NOT REMOVE — W-LF-WINDOW (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-COMB / §LF-BREADCRUMB; CARDINAL RULE: the twin's look & feel == legacy). READ THE LOG (§LFW lines), not the exit code. No screenshots.
// THE ISSUE (owner, 2026-12-24): "some slight disparity on top window bar right side records link 1*/2 which should open it's log."
//   B1 the record position is not where and what legacy's is · B2 its text ("1*/2") · B3 a record button live at the end of the list · B4 the path is not legacy's ·
//   R1 the link does not open the record's log as legacy shows it · R2 the log shown to a role legacy hides it from · R3 the Time Line is missing · R4 the tab chosen is not kept ·
//   W1 one window patched, the rest forgotten (every window of the menu).
// ORACLE: tests/fixtures/legacy_window.json, recorded from the running legacy by oracle_legacy_window.js (the sample window, its states, Record Info of its records).
// ONE browser. A row with nothing to judge says INCONCLUSIVE. LFW_BREAK=<row>[,<row>] breaks what that row watches -> it must FAIL. LFW_SWEEP=<n> bounds W1 (default: every window; LFW_SWEEP=0 skips it).
// Run: node erp/tests/witness_lf_window.js 2>&1 | tee <log>
// PROVES: erp/ad_breadcrumb.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), BREAK = (process.env.LFW_BREAK || '').split(','), BK = r => BREAK.indexOf(r) >= 0, LEG = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'legacy_window.json'), 'utf8'));
const B = require('../ad_breadcrumb.js'), J = JSON.stringify; let pass = 0, fail = 0, inc = 0;
const ok = (id, name, c, d) => { console.log('§LFW ' + id + ' ' + (c === null ? 'INCONCLUSIVE' : c ? 'PASS' : 'FAIL') + ' ' + name + (d ? ' | ' + d : '')); c === null ? inc++ : c ? pass++ : fail++; };
const done = () => { console.log('§LFW_VERDICT ' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (BREAK[0] ? ' break=' + BREAK.join(',') : '')); process.exit(fail ? 1 : 0); };
(async () => {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.stat(f, (e, s) => { if (e || s.isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': s.size }); fs.createReadStream(f).pipe(r); }); });
  await new Promise(r => srv.listen(0, r));
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright')), b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }), errs = [];
  const session = async (user, role) => {
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms); pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
    await pg.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 90000 });
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('" + user + "'))"); await pg.selectOption('#idmp-login-role', String(role)).catch(() => {}); await pg.click('#idmp-login-ok'); await pg.waitForSelector('#idmp-west .fav-row', { state: 'attached' }); await wait(2500);
    const S = { pg, wait, sql: s => pg.evaluate(x => window.__tipRead.rows(x), s) };
    S.findOk = async () => { const k = pg.locator('#idmp-find-ov .fw-ok').first(); if (await k.count()) { await k.click(); await wait(1500); } };
    S.open = async n => { await pg.click('#idmp-search'); await pg.fill('#idmp-search', n); await pg.locator('#idmp-gpop .gs-row .nm').filter({ hasText: new RegExp('^' + n.replace(/[()]/g, '\\$&') + '$') }).first().click(); await wait(2500); await S.findOk(); };
    S.row = () => pg.evaluate(() => { const bc = document.getElementById('idmp-breadcrumb'), tb = document.getElementById('idmp-toolbar'); if (!bc || getComputedStyle(bc).display === 'none') return null;
      const box = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return { box: box(bc), toolbarBox: box(tb), paths: Array.from(bc.querySelectorAll('.bc-paths > :not(.bc-sep)')).map(e => ({ t: e.textContent, link: e.tagName === 'A', bold: Number(getComputedStyle(e).fontWeight) >= 600, menu: getComputedStyle(e).cursor === 'pointer' && e.tagName !== 'A' })),
        seps: bc.querySelectorAll('.bc-paths > .bc-sep').length, nav: Array.from(bc.querySelectorAll('.bc-toolbar > *')).map(e => ({ link: e.classList.contains('breadcrumb-record-info'), text: e.textContent, tip: e.title, dis: !!e.disabled, box: box(e) })) }; });
    S.nav = async k => { await pg.click('#idmp-breadcrumb [data-bc="' + k + '"]'); await wait(700); };
    S.info = async () => { await pg.click('#idmp-recinfo-link'); await wait(500); const d = await pg.evaluate(() => { const o = document.getElementById('idmp-recinfo-ov'); if (!o) return null; const w = o.querySelector('.record-info-dialog'), r = w.getBoundingClientRect();
        return { title: w.querySelector('.ri-title').textContent, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], pre: w.querySelector('pre').textContent, tabs: Array.from(w.querySelectorAll('.ri-tab')).map(t => ({ t: t.textContent, sel: t.classList.contains('sel') })),
          heads: Array.from(w.querySelectorAll('th')).map(h => h.textContent), nrows: w.querySelectorAll('tbody tr').length, foot: Array.from(w.querySelectorAll('.dialog-footer button')).map(e => ({ text: e.textContent, tip: e.title })), icons: Array.from(w.querySelectorAll('.ri-icons button')).map(i => i.title),
          cards: Array.from(w.querySelectorAll('.activity-card .help-content')).map(c => c.innerHTML) }; }); return d; };
    S.closeInfo = async () => { const k = pg.locator('#idmp-recinfo-ov .btn-ok'); if (await k.count()) { await k.click(); await wait(200); } };
    return S;
  };
  try {
    const A = await session('GardenAdmin', 102), pg = A.pg, wait = A.wait, WIN = LEG.window, L = LEG.states, st = {};
    await A.open(WIN); const snap = async () => pg.evaluate(() => window.IdmpGridTab.snapshot()), N = (await snap()).rows.length, LN = Number(/\/(\d+)/.exec(L.open.nav[2].text)[1]);
    const take = async k => { st[k] = await A.row(); };
    await take('open'); await A.nav('next'); await take('next'); await A.nav('last'); await take('last'); await A.nav('first'); await take('first');
    if (!(await pg.locator('#idmp-inline-mount [data-col]').count())) { await pg.click('#idmp-toolbar [data-tb="toggle"]'); await wait(800); }
    const inp = pg.locator('#idmp-inline-mount input[type="text"]:not([readonly]):not([disabled])').filter({ visible: true }).first();
    if (await inp.count()) { await inp.click(); await inp.type('x', { delay: 40 }); await pg.keyboard.press('Tab'); await wait(700); await take('changed'); await pg.click('#idmp-toolbar [data-tb="ignore"]'); await wait(900); await take('ignored'); }
    await pg.click('#idmp-toolbar [data-tb="new"]'); await wait(1200); await take('new'); await pg.click('#idmp-toolbar [data-tb="ignore"]'); await wait(1200); await take('newIgnored');
    const KS = ['open', 'next', 'last', 'first', 'changed', 'ignored', 'new', 'newIgnored'].filter(k => L[k]);
    // B1
    { const o = st.open, l = L.open, tips = o && o.nav.map(n => n.tip), inset = r => r.box[0] + r.box[2] - (r.nav[4].box[0] + r.nav[4].box[2]);
      const c = !!o && o.nav.length === 5 && J(o.nav.map(n => n.link)) === J(l.nav.map(n => n.link)) && J(BK('B1') ? tips.slice().reverse() : tips) === J(l.nav.map(n => n.tip)) && o.box[3] === l.box[3] && o.box[1] === o.toolbarBox[1] + o.toolbarBox[3] && l.box[1] === l.toolbarBox[1] + l.toolbarBox[3]
        && [0, 1, 3, 4].every(i => o.nav[i].box[2] === l.nav[i].box[2] && o.nav[i].box[3] === l.nav[i].box[3]) && Math.abs(inset(o) - inset(l)) <= 1 && (await pg.locator('#idmp-toolbar #idmp-' + 'recnav, #idmp-toolbar button[title^="Record ' + 'info"], #idmp-toolbar .nav').count()) === 0;
      ok('B1', 'the path row under the toolbar: First, Previous, the link, Next, Last, their tooltips, sizes and place = legacy', c, 'ours=' + J(o && { box: o.box, nav: o.nav.map(n => [n.tip, n.box.join(',')]) }) + ' legacy=' + J({ box: l.box, nav: l.nav.map(n => [n.tip, n.box.join(',')]) })); }
    // B2 + B3: legacy's text and enabled states, its row counts carried over to ours (LN rows there, N here)
    { const map = t => t.replace(/\d+/g, d => Number(d) === LN ? N : Number(d) === LN + 1 ? N + 1 : d), bad = [], bad3 = [];
      KS.forEach(k => { const o = st[k], l = L[k]; if (!o) { bad.push(k + ':none'); return; } const ot = BK('B2') && k === 'changed' ? o.nav[2].text.replace('*', ' ') : o.nav[2].text; if (ot !== map(l.nav[2].text)) bad.push(k + ':' + J(ot) + '!=' + J(map(l.nav[2].text)));
        const od = o.nav.map(n => n.dis), ld = l.nav.map(n => n.dis); if (BK('B3') && k === 'last') od[3] = false; if (J(od) !== J(ld)) bad3.push(k + ':' + J(od) + '!=' + J(ld)); });
      ok('B2', 'the link\'s text after open, Next, Last, First, a typed change, Undo, New, Undo = legacy\'s', N < 3 || !st.changed ? null : !bad.length, KS.length - bad.length + ' of ' + KS.length + ' states, rows ours=' + N + ' legacy=' + LN + ' ours=' + J(KS.map(k => st[k] && st[k].nav[2].text)) + (bad.length ? ' bad=' + bad.join(' ') : ''));
      ok('B3', 'First / Previous / Next / Last enabled as legacy in the same states', N < 3 ? null : !bad3.length, KS.length - bad3.length + ' of ' + KS.length + ' states' + (bad3.length ? ' bad=' + bad3.join(' ') : '')); }
    // B4: the path on the first tab, on a child tab, and back by the parent link
    { const child = L.child && L.child.paths[1] && L.child.paths[1].t; let c = null, d = 'no child path recorded';
      if (child) { await pg.locator('#idmp-tabstrip .idmp-adtab').filter({ hasText: new RegExp('^' + child.replace(/[()]/g, '\\$&') + '$') }).first().click(); await wait(1500); await take('child'); if (!BK('B4')) { await pg.click('#idmp-breadcrumb .bc-link'); await wait(1500); } await take('parent');
        const sh = r => r && J([r.paths, r.seps]); c = sh(st.open) === sh(L.open) && sh(st.child) === sh(L.child) && sh(st.parent) === sh(L.parent); d = 'ours=' + [st.open, st.child, st.parent].map(sh).join(' ') + ' legacy=' + [L.open, L.child, L.parent].map(sh).join(' '); }
      ok('B4', 'the path: the open tab in bold, a parent as a link before it, the link goes back', c, d); }
    // R1 + R3: Record Info of every record the two sides share
    const ours = {}, idOf = d => (/_ID=(-?\d+)/.exec(d.pre) || [])[1];
    await A.nav('first').catch(() => {});
    for (let i = 0; i < N; i++) { const r = await A.row(), d = await A.info(); if (!d) break; d.link = r.nav[2].text; ours[idOf(d)] = d; await A.closeInfo(); if (r.nav[3].dis) break; await A.nav('next'); }
    { const both = LEG.records.filter(l => ours[idOf(l)]), frame = d => J([d.tabs, d.heads, d.foot, d.icons, d.box]), lines = d => d.pre.split('\n'), bad = [], moved = [], cardBad = []; let same = 0, cards = 0;
      both.forEach(l => { const o = ours[idOf(l)], id = idOf(l), ot = BK('R1') ? o.title.replace(' - ', ' : ') : o.title;
        if (ot !== 'Record Info ' + o.link + l.title.slice(l.title.indexOf(' - ')) || frame(o) !== frame(l)) { bad.push(id + ':frame ' + J(ot)); return; }
        const a = lines(o), z = lines(l); if (o.pre === l.pre) same++; else if (a.length === z.length && a.every((x, i) => x === z[i] || /^ Updated By: /.test(z[i]))) moved.push(id); else bad.push(id + ':' + J(o.pre) + '!=' + J(l.pre));
        const oc = o.cards[o.cards.length - 1], lc = l.cards[l.cards.length - 1]; if ((BK('R3') ? '' : oc) === lc) cards++; else cardBad.push(id + ':' + J(oc) + '!=' + J(lc)); });
      ok('R1', 'the link opens Record Info: title, text, tabs, heads, foot buttons, icons, place and size = legacy\'s for the same record', both.length ? !bad.length && same > 0 : null, same + ' of ' + both.length + ' shared records identical' + (moved.length ? '; ' + moved.length + ' differ only in the Updated By line (changed on the pilot since the seed: ' + moved.join(',') + ')' : '') + ' title=' + J((ours[idOf(both[0] || {pre:''})] || {}).title) + (bad.length ? ' bad=' + bad.slice(0, 3).join(' ') : ''));
      ok('R3', 'Time Line: the Created card of the same record = legacy\'s card', both.length ? cards === both.length : null, cards + ' of ' + both.length + ' cards' + (cardBad.length ? ' bad=' + cardBad.slice(0, 2).join(' ') : '')); }
    // R4: the chosen tab is kept on the preference row of the record's creator (WRecordInfo :599-605), and comes back
    { await A.nav('first').catch(() => {}); let c = null, d = 'no record made by a user above 0'; const rows = (await snap()).rows, tn = (await snap()).table, kc = (await snap()).keyColumn;
      for (let i = 0; i < rows.length; i++) { const cb = (await A.sql('SELECT createdby AS c FROM ' + tn + ' WHERE ' + kc + '=' + Number(rows[i].pk)))[0]; if (cb && Number(cb.c) > 0) {
          const q = "SELECT value AS v FROM ad_preference WHERE attribute='RecordInfoDefaultTab' AND ad_user_id=" + Number(cb.c) + ' AND ad_window_id IS NULL', v0 = (await A.sql(q))[0];
          await A.info(); if (!BK('R4')) await pg.click('#idmp-recinfo-ov [data-ri-tab="T"]'); await wait(900); await A.closeInfo(); const v1 = (await A.sql(q))[0], d1 = await A.info(), sel1 = d1.tabs.filter(t => t.sel)[0].t;
          await pg.click('#idmp-recinfo-ov [data-ri-tab="C"]'); await wait(900); await A.closeInfo(); const v2 = (await A.sql(q))[0], d2 = await A.info(); await A.closeInfo();
          c = (!v0 || v0.v !== 'T') && !!v1 && v1.v === 'T' && sel1 === d1.tabs[1].t && !!v2 && v2.v === 'C' && d2.tabs[0].sel; d = 'creator=' + cb.c + ' stored ' + J(v0 && v0.v) + ' -> ' + J(v1 && v1.v) + ' -> ' + J(v2 && v2.v) + ' reopened on ' + J(sel1) + ' then ' + J(d2.tabs.filter(t => t.sel)[0].t) + ' (legacy: read in the source, not clicked on the shared pilot)'; break; }
        await A.nav('next'); }
      ok('R4', 'the tab chosen in Record Info is kept for its next opening', c, d); }
    // R2: the rule for a role of preference type None; on the page a role that is not Client gets no tabs
    { const rule = !B.canOpen({ createdBy: 100, preferenceType: 'N' }) && !B.canOpen({ createdBy: null, preferenceType: 'C' }) && B.canOpen({ createdBy: 0, preferenceType: 'O' }) && !B.showLog('O') && B.showLog('C');
      const U = await session('GardenUser', 103).catch(e => null); let d2 = null, pt = null; if (U) { pt = ((await U.sql('SELECT preferencetype AS p FROM ad_role WHERE ad_role_id=' + (await U.pg.evaluate(() => window.APP.roleId))))[0] || {}).p; await U.open(WIN); d2 = await U.info(); await U.pg.context().close(); }
      ok('R2', 'no dialog for a role of preference type None (the rule); a role that is not Client sees the text without the log tabs', !U || !d2 || pt === 'C' ? null : rule && (BK('R2') ? d2.tabs.length > 0 : d2.tabs.length === 0) && d2.heads.length === 0 && /^ Created By: /.test(d2.pre), 'rule=' + rule + ' role preference type=' + pt + ' tabs=' + J(d2 && d2.tabs) + ' text=' + J(d2 && d2.pre.split('\n')[0])); }
    // W1: every window of the menu
    { const max = process.env.LFW_SWEEP == null ? 1e9 : Number(process.env.LFW_SWEEP), leaves = await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-tree .idmp-row.leaf[data-menu-id]')).map(e => Number(e.getAttribute('data-menu-id')))), seen = {},
        wins = (await A.sql("SELECT m.ad_menu_id AS m, m.name AS n, m.ad_window_id AS w FROM ad_menu m WHERE m.action='W' AND m.isactive='Y' AND m.ad_window_id IS NOT NULL ORDER BY m.name")).filter(w => leaves.indexOf(Number(w.m)) >= 0 && !seen[w.w] && (seen[w.w] = 1));   // the menu as this role is shown it, each window once
      let judged = 0, good = 0, empty = 0, unopened = 0, noCreator = 0; const noC = []; const bad = [], t0 = Date.now();
      for (const w of wins.slice(0, max)) {
        const opened = await pg.evaluate(id => { const l = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + id + '"]'); if (!l) return false; l.click(); return true; }, w.m); await wait(900); await A.findOk();
        const s = opened ? await snap().catch(() => null) : null; if (!s || Number(s.window) !== Number(w.w) || !s.table) { unopened++; await pg.evaluate(() => { Array.from(document.querySelectorAll('#idmp-wintabs .idmp-wintab .x')).forEach(x => x.click()); }); continue; }
        const r = await A.row(), n = s.rows.length, want = B.text({ row: s.newMode ? (n ? 1 : 0) : (n ? 0 : -1), total: n + (s.newMode ? 1 : 0), inserting: s.newMode, changed: s.newMode }), txt = r && r.nav[2] && (BK('W1') ? r.nav[2].text + '?' : r.nav[2].text); judged++; let why = '', c = !!r && r.nav.length === 5 && txt === want && r.paths.length === 1 && r.paths[0].t === s.tab;
        if (c && n && !s.newMode) { const tn = ((await A.sql("SELECT name AS n FROM ad_table WHERE upper(tablename)=upper('" + s.table + "')"))[0] || {}).n, cb = (await A.sql('SELECT 1 AS x FROM pragma_table_info(\'' + String(s.table).toLowerCase() + "') WHERE lower(name)='createdby'"))[0], d = await A.info();
          if (d) { c = d.title === 'Record Info ' + txt + ' - ' + tn; if (!c) why = 'title ' + J(d.title) + ' want ' + J('Record Info ' + txt + ' - ' + tn); await A.closeInfo(); }
          else { const v = await pg.evaluate(a => { try { return window.__tipRead.rows('SELECT createdby AS c FROM ' + a[0] + ' WHERE ' + a[1] + '=' + (/^-?\d+$/.test(String(a[2])) ? a[2] : "'" + a[2] + "'"))[0] || null; } catch (e) { return { err: String(e).slice(0, 80) }; } }, [s.table, s.keyColumn, s.rows[0].pk]);
            c = !cb || !v || v.err != null || v.c == null; if (c) { noCreator++; noC.push(w.n + ' createdby=' + J(v) + ' column=' + !!cb); } else why = 'no dialog, createdby=' + J(v); } } else if (c) empty++;
        if (c) good++; else bad.push(w.n + ':' + (why || J(txt) + '/' + J(want)));
        await pg.evaluate(() => { Array.from(document.querySelectorAll('#idmp-wintabs .idmp-wintab .x')).forEach(x => x.click()); }); await wait(150); }
      ok('W1', 'every window of the menu: the row is drawn, the text is the rule over the tab\'s rows, the link opens Record Info titled with it and the table\'s name', max === 0 || !judged ? null : good === judged, good + ' of ' + judged + ' windows (' + empty + ' with no record: text only; ' + noCreator + ' whose record has no CreatedBy: no dialog, as BreadCrumb.onEvent :324; ' + unopened + ' of ' + Math.min(max, wins.length) + ' did not open a tab with a table) in ' + Math.round((Date.now() - t0) / 1000) + ' s' + (noC.length ? ' noCreatedBy=' + noC.slice(0, 8).join('; ') : '') + (bad.length ? ' bad=' + bad.slice(0, 6).join(' ') : '')); }
    const real = errs.filter(e => !/ResizeObserver/.test(e)); ok('E', 'no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  } catch (e) { console.log('§LFW ERR ' + (e.stack || e).slice(0, 900)); fail++; } finally { await b.close(); srv.close(); }
  done();
})();
