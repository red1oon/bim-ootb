// ⚠ DO NOT REMOVE — ORACLE for W-LF-DETAILPANE (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-DETAILPANE). READ THE LOG (§LEGD lines), not the exit code.
// Reads the RUNNING legacy UI (LEGACY_URL, default http://127.0.0.1:8088/webui/; GardenAdmin) headless, ONE browser, and records numbers and texts (never a picture) into
// tests/fixtures/legacy_detailpane.json: for each sample window the pane under the form (tab box, its toolbar, its message, its grid, its record buttons) in each state.
// Nothing is saved: every typed change and every New is undone with Undo Changes before the next step. Run (pilot shared): flock ~/.cache/bim_bridge/pilot.lock node erp/tests/oracle_legacy_detailpane.js
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright')), fs = require('fs'), path = require('path');
const WALK = Number(process.env.LFD_WALK || 60), WINS = (process.env.LFD_WINDOWS || 'Purchase Order,Business Partner,Product,Account Element (Chart of Accounts),Asset,Order Source,Document Sequence,Performance Measure,Project').split(','), OUT = process.env.LFD_OUT || path.join(__dirname, 'fixtures', 'legacy_detailpane.json');
const R = { capturedAt: new Date().toISOString(), viewport: [1440, 900], windows: {} }, log = (t, o) => console.log('§LEGD ' + t + ' ' + JSON.stringify(o));
if (process.env.LFD_WINDOWS && fs.existsSync(OUT)) R.windows = JSON.parse(fs.readFileSync(OUT, 'utf8')).windows;   // a run over some windows keeps the others' recording
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms);
    const idle = async () => { for (let i = 0; i < 80; i++) { await wait(250); if (await pg.evaluate(() => !window.zAu || !zAu.processing()).catch(() => false)) break; } await wait(500); };
    await pg.goto(process.env.LEGACY_URL || 'http://127.0.0.1:8088/webui/', { waitUntil: 'load', timeout: 60000 }); await pg.waitForSelector('input.z-textbox[type=password]', { timeout: 60000 });
    await pg.fill('input.z-textbox[type=text]', 'GardenAdmin'); await pg.fill('input.z-textbox[type=password]', 'GardenAdmin'); await pg.click('button.login-btn.btn-ok');
    for (let i = 0; i < 120 && !(await pg.$('.desktop-header')); i++) { await wait(1000); const ok = pg.locator('button.login-btn.btn-ok:not([disabled])').filter({ visible: true }).first(); if (i > 3 && await ok.count()) await ok.click({ timeout: 2000 }).catch(() => {}); }
    await pg.waitForSelector('.desktop-left-column .dashboard-widget', { timeout: 90000 }); await wait(2500); await idle();
    // the window's path, toolbar and pane, as numbers and texts
    const read = () => pg.evaluate(() => {
      const vis = e => !!e && e.offsetParent !== null && e.getBoundingClientRect().width > 0, all = (r, s) => Array.from((r || document).querySelectorAll(s)).filter(vis), box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
      const btn = e => ({ tip: e.title, dis: e.hasAttribute('disabled'), box: box(e) }), wt = all(document, '.adwindow-toolbar')[0], bc = all(document, '.adwindow-breadcrumb')[0], st = all(document, '.adwindow-status')[0];
      const o = { win: { live: all(wt, '.toolbar-button').filter(e => !e.hasAttribute('disabled')).map(e => e.title.split('   ')[0].trim()), path: all(bc, '.adwindow-breadcrumb-paths .z-label, .adwindow-breadcrumb-paths a').map(e => e.textContent).join(''), rec: (all(bc, '.breadcrumb-record-info')[0] || {}).textContent, status: st ? st.innerText.trim() : null, view: null }, pane: null };
      const d = all(document, '.adwindow-gridview-detail')[0], outer = all(document, '.adtab-content').filter(e => !e.closest('.adwindow-gridview-detail'))[0]; if (outer) { o.outer = box(outer); o.win.view = Array.from(outer.querySelectorAll('.adtab-grid')).filter(e => vis(e) && !e.closest('.adwindow-gridview-detail')).length ? 'grid' : 'form'; }
      if (!d) return o; const tp = all(d, '.adwindow-detailpane-tabpanel')[0], tb = all(tp, '.adwindow-detailpane-toolbar')[0], sp = d.parentElement.querySelector('.z-south-splitter');
      const g = all(tp, '.adtab-grid')[0], msg = tb && all(tb, '.docstatus-normal, .docstatus-error, .adwindow-detailpane-message')[0], pag = tb && all(tb, '.z-paging')[0], nav = tb ? all(tb, '.breadcrumb-toolbar-button, .breadcrumb-record-info') : [];
      o.pane = { box: box(d), splitter: vis(sp) ? box(sp) : null, tabs: all(d, '.z-tab').map(t => ({ t: t.textContent.trim(), sel: t.classList.contains('z-tab-selected'), dis: t.classList.contains('z-tab-disabled'), box: box(t) })),
        toolbarBox: tb && box(tb), buttons: tb ? all(tb, '.z-toolbarbutton').filter(e => !e.classList.contains('breadcrumb-toolbar-button') && !e.classList.contains('breadcrumb-record-info')).map(btn) : [],
        message: msg ? msg.textContent.trim() : null, messageClass: msg ? msg.className : null, paging: pag ? { text: pag.innerText.trim(), box: box(pag), input: (pag.querySelector('input') || {}).value } : null, nav: nav.map(e => Object.assign(btn(e), { text: e.textContent, link: e.classList.contains('breadcrumb-record-info') })),
        view: g ? 'grid' : all(tp, '.adtab-form').length ? 'form' : 'other', sort: all(tp, '.adsorttab, .z-listbox').length > 0, fields: g ? null : all(tp, '.adtab-form .z-row .z-label, .field-label').length };
      if (g) { const rows = all(g, '.z-grid-body .z-row'), cur = rows.findIndex(r => !!r.querySelector('.row-indicator-selected') || r.classList.contains('highlight'));
        o.pane.grid = { box: box(g), heads: all(g, '.z-column').map(c => c.textContent.trim()), headBox: all(g, '.z-column').slice(0, 5).map(box), nrows: rows.length, cur: cur, curClass: cur >= 0 ? rows[cur].className : null, editors: cur >= 0 ? all(rows[cur], 'input:not([type=checkbox]), textarea').length : 0, colBox: all(g, '.z-column').map(c => box(c)[2]), firstFull: rows[0] ? Array.from(rows[0].children).map(c => c.textContent.trim().slice(0, 40)) : null, rowH: rows[0] ? box(rows[0])[3] : null,
          first: rows[0] ? Array.from(rows[0].children).slice(0, 12).map(c => c.textContent.trim().slice(0, 40)) : null }; }
      const bold = getComputedStyle(d.querySelector('.z-tab-selected .z-tab-text') || d); o.pane.tabFont = [bold.fontSize, bold.fontWeight, bold.color]; return o; });
    const tb = t => pg.locator('.adwindow-toolbar .toolbar-button[title^="' + t + '"]').filter({ visible: true }).first(), pb = t => pg.locator('.adwindow-detailpane-toolbar .z-toolbarbutton[title^="' + t + '"]').filter({ visible: true }).first(), nav = i => pg.locator('.adwindow-breadcrumb-toolbar .z-toolbarbutton').filter({ visible: true }).nth(i);
    const live = async l => await l.count() > 0 && !(await l.evaluate(e => e.hasAttribute('disabled')));
    for (const W of WINS) {
      const S = R.windows[W] = { states: {} };
      const take = async k => { await idle(); const r = await read(); S.states[k] = r; const p = r.pane; log(W + ' ' + k, { path: r.win.path, rec: r.win.rec, view: r.win.view, live: r.win.live.join('|'), pane: p && { sel: (p.tabs.filter(t => t.sel)[0] || {}).t, off: p.tabs.filter(t => t.dis).length + '/' + p.tabs.length, btn: p.buttons.map(x => x.dis ? '-' : '+').join(''), msg: p.message, paging: p.paging && p.paging.text, nav: p.nav.map(n => n.link ? n.text : n.dis ? '-' : '+').join(' '), view: p.view, rows: p.grid && [p.grid.nrows, p.grid.cur, p.grid.editors] } }); return r; };
      const undo = async () => { if (await live(tb('Undo Changes'))) { await tb('Undo Changes').click(); await wait(900); await idle(); } };
      await pg.click('input.z-bandbox-input'); await pg.fill('input.z-bandbox-input', ''); await pg.type('input.z-bandbox-input', W, { delay: 40 }); await wait(1800); await idle();
      await pg.locator('.z-bandbox-popup .z-listitem .z-listcell').filter({ hasText: new RegExp('^\\s*' + W.replace(/[()&]/g, '\\$&') + '\\s*$') }).first().click(); await wait(3000); await idle();
      const fw = pg.locator('.find-window .btn-ok').filter({ visible: true }).first(); if (await fw.count()) { await fw.click(); await wait(1500); await idle(); }
      let r = await take('open'); if (!r.pane) { log(W + ' noPane', r.outer); continue; }
      if (r.win.view === 'grid') { await tb('Grid Toggle').click(); await take('openForm'); }
      // a record whose first child tab holds two rows or more, one that takes a new row when there is one (walked from the last record back, at most WALK records)
      const many = x => /^([2-9]|\d\d+) /.test((x.pane && x.pane.message) || ''), ins = x => x.pane && x.pane.buttons[0] && !x.pane.buttons[0].dis; r = await read();
      if (!(many(r) && ins(r))) { if (await live(nav(4))) { await nav(4).click(); await idle(); r = await read(); } for (let i = 0; i < WALK && !(many(r) && ins(r)); i++) { if (!(await live(nav(1)))) break; await nav(1).click(); await idle(); r = await read(); } }
      r = await take('withRows');
      const dir = r.pane.tabs.map((t, i) => [t, i]).filter(x => !x[0].dis && !x[0].sel)[0]; if (dir) { await pg.locator('.adwindow-gridview-detail .z-tab').filter({ visible: true }).nth(dir[1]).click(); await wait(900); await take('otherTab'); await pg.locator('.adwindow-gridview-detail .z-tab').filter({ visible: true }).nth(r.pane.tabs.findIndex(t => t.sel)).click(); await wait(900); await take('firstTab'); }
      const row = i => pg.locator('.adwindow-gridview-detail .adtab-grid .z-grid-body .z-row').filter({ visible: true }).nth(i);
      if (r.pane.grid && r.pane.grid.nrows > 1) { await row(1).locator('> td').nth(3).click(); await wait(700); await take('row2'); await row(1).locator('> td').nth(3).click(); await wait(900); r = await take('rowEdit');
        const inp = pg.locator('.adwindow-gridview-detail .adtab-grid .z-grid-body .z-row input:not([type=checkbox]):not([readonly]):not([disabled]), .adwindow-gridview-detail .adtab-grid .z-grid-body .z-row textarea:not([readonly]):not([disabled])').filter({ visible: true });
        const n = await inp.count(); for (let i = 0; i < n; i++) { const e = inp.nth(i); if (!(await e.evaluate(x => /z-textbox/.test(x.className)))) continue; await e.click(); await e.type('x', { delay: 50 }); await pg.keyboard.press('Tab'); await wait(1200); await take('typed'); break; } await undo(); await take('typedUndone'); }
      if (await live(pb('Save and Create New'))) { await pb('Save and Create New').click(); await wait(1500); await take('childNew'); await undo(); r = await take('childNewUndone'); if (/ > /.test(r.win.path)) { await tb('Parent Record').click(); await wait(1200); await take('childNewBack'); } }
      if (await live(pb('Grid Toggle'))) { await pb('Grid Toggle').click(); await wait(1200); r = await take('paneForm'); const nx = pg.locator('.adwindow-detailpane-toolbar .breadcrumb-toolbar-button').filter({ visible: true }).nth(2); if (r.pane.nav.length && await live(nx)) { await nx.click(); await wait(900); await take('paneFormNext'); } await pb('Grid Toggle').click(); await wait(1200); await take('paneGrid'); }
      if (await live(pb('Edit Record'))) { await pb('Edit Record').click(); await wait(1500); await take('edit'); if (await live(tb('Parent Record'))) { await tb('Parent Record').click(); await wait(1500); await take('parent'); } }
      if (await live(tb('Detail record'))) { await tb('Detail record').click(); await wait(1500); r = await take('detail'); const pl = pg.locator('.adwindow-breadcrumb-paths a').filter({ visible: true }).first(); if (await pl.count()) { await pl.click(); await wait(1500); await take('parentLink'); } }
      await tb('Grid Toggle').click(); await wait(1200); await take('headerGrid'); await tb('Grid Toggle').click(); await wait(900); await idle();
      if (await live(tb('New '))) { await tb('New ').click(); await wait(1200); await take('headerNew'); await undo(); }
    }
  } finally { await b.close(); fs.writeFileSync(OUT, JSON.stringify(R)); console.log('§LEGD wrote ' + OUT + ' windows=' + Object.keys(R.windows).map(k => k + ':' + Object.keys(R.windows[k].states).length).join(', ')); }
})().catch(e => { console.log('§LEGD ERR ' + e.message.slice(0, 900)); process.exit(1); });
