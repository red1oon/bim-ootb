// ⚠ DO NOT REMOVE — ORACLE for W-LF-SHELL (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-SHELL). READ THE LOG (§LEGS lines), not the exit code.
// Reads the RUNNING legacy UI (LEGACY_URL, default http://127.0.0.1:8088/webui/; GardenAdmin) headless, ONE browser, and records numbers and texts (never a picture) into
// tests/fixtures/legacy_shell.json: panel widths, header parts, left-panel gadgets, search popup, menu popup, Manage Gadgets lists, tab titles, and row + column of every form field on the sample windows.
// Nothing is saved: New and the typed change are undone with Ignore, Manage Gadgets is closed with Cancel. Opening a window does move legacy's own RecentMenuItems row, as any use does.
// Run (pilot shared): flock ~/.cache/bim_bridge/pilot.lock node erp/tests/oracle_legacy_shell.js
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright')), fs = require('fs'), path = require('path');
const SAMPLE = (process.env.LF_SAMPLE || 'Purchase Order|Payment and Receipt|Requisition|System Configurator|Product').split('|');
const OUT = process.env.LF_OUT || path.join(__dirname, 'fixtures', 'legacy_shell.json'), ONLY = process.env.LF_PART === 'windows';   // windows: keep the recorded frame, read only the sample windows
const R = ONLY ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { capturedAt: new Date().toISOString(), viewport: [1440, 900], states: {}, forms: {}, titles: {} }, log = (t, o) => console.log('§LEGS ' + t + ' ' + JSON.stringify(o));
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms);
    const idle = async () => { for (let i = 0; i < 60; i++) { await wait(250); if (await pg.evaluate(() => !window.zAu || !zAu.processing()).catch(() => false)) break; } await wait(300); };
    const state = () => pg.evaluate(() => { const w = s => { const e = document.querySelector(s); return e && getComputedStyle(e).display !== 'none' ? Math.round(e.getBoundingClientRect().width) : 0; }; return { west: w('.desktop-left-column.z-west'), east: w('.desktop-right-column.z-east'), center: w('.desktop-center'), tabs: Array.from(document.querySelectorAll('.desktop-tabbox > .z-tabs .z-tab')).map(t => ({ text: t.innerText.trim(), tip: t.title, sel: t.classList.contains('z-tab-selected') })) }; });
    const title = async () => { const t = (await state()).tabs.filter(x => x.sel)[0]; return t ? { text: t.text, tip: t.tip } : null; };
    await pg.goto(process.env.LEGACY_URL || 'http://127.0.0.1:8088/webui/', { waitUntil: 'load', timeout: 60000 }); await pg.waitForSelector('input.z-textbox[type=password]'); R.states.signin = await state(); log('signin', R.states.signin);
    await pg.fill('input.z-textbox[type=text]', 'GardenAdmin'); await pg.fill('input.z-textbox[type=password]', 'GardenAdmin'); await pg.click('button.login-btn.btn-ok');
    await pg.waitForSelector('.desktop-header, button.login-btn.btn-ok', { timeout: 60000 }); await wait(4000); const ok2 = await pg.$('button.login-btn.btn-ok'); if (ok2) await ok2.click();
    await pg.waitForSelector('.desktop-left-column .dashboard-widget', { timeout: 60000 }); await wait(2500); await idle();
    R.states.home = await state(); log('home', R.states.home);
    if (!ONLY) {
    R.header = await pg.evaluate(() => { const l = document.querySelector('.desktop-header-left'); return Array.from(l.querySelectorAll('img, input, button, a')).filter(e => e.getBoundingClientRect().width > 3).map(e => ({ tag: e.tagName.toLowerCase(), cls: String(e.className).split(' ').slice(0, 2).join('.'), ph: e.placeholder || '', tip: e.title || (e.closest('[title]') || {}).title || '', icon: (e.querySelector('i') || {}).className || '' })); }); log('header', R.header);
    R.userLinks = await pg.evaluate(() => Array.from(document.querySelectorAll('.desktop-user-panel a')).map(a => a.innerText.trim())); log('userLinks', R.userLinks);
    R.west = await pg.evaluate(() => Array.from(document.querySelectorAll('.desktop-left-column .dashboard-widget')).map(p => ({ name: (p.querySelector('.z-caption, .z-panel-header') || {}).innerText.trim().split('\n')[0], rows: Array.from(p.querySelectorAll('.z-treerow, a.menu-href')).filter(e => e.offsetParent).map(e => e.innerText.trim()), buttons: Array.from(p.querySelectorAll('.fav-toolbar .z-toolbarbutton, .z-toolbar .z-toolbarbutton, .trash-font-icon')).map(e => e.title || (e.closest('[title]') || {}).title || '') }))); log('west', R.west);
    // the search popup
    const rows = () => pg.evaluate(() => { const p = document.querySelector('.z-bandbox-popup.z-bandbox-open') || document.querySelector('.z-bandbox-popup'); return p ? { tabs: Array.from(p.querySelectorAll('.z-tab')).map(t => t.innerText.trim()), rows: Array.from(p.querySelectorAll('.z-listitem')).map(r => ({ t: r.querySelector('.z-listcell').innerText.replace(/\s+/g, ' ').trim(), b: Array.from(r.querySelectorAll('.fav-new-btn')).map(x => x.title) })) } : null; });
    await pg.click('input.z-bandbox-input'); await wait(1500); await idle(); R.search = { '': await rows() };
    for (const q of ['pu', 'order', 'zzzz']) { await pg.fill('input.z-bandbox-input', ''); await pg.type('input.z-bandbox-input', q, { delay: 80 }); await wait(1800); await idle(); R.search[q] = await rows(); }
    Object.keys(R.search).forEach(q => { const s = R.search[q]; log('search "' + q + '"', { tabs: s && s.tabs, n: s && s.rows.length, first: s && s.rows.slice(0, 9).map(r => r.t + ' [' + r.b.join('/') + ']') }); });
    await pg.fill('input.z-bandbox-input', ''); await pg.keyboard.press('Escape'); await wait(500);
    // the menu popup
    await pg.click('.desktop-header-left button.btn-small'); await wait(1200); await idle();
    R.menu = await pg.evaluate(() => { const p = document.querySelector('.desktop-menu-popup'), r = p.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Array.from(p.querySelectorAll('.z-treerow')).filter(e => e.offsetParent).map(e => e.innerText.trim()), toolbar: Array.from(p.querySelectorAll('.desktop-menu-toolbar .z-toolbarbutton')).map(e => e.innerText.trim() || (e.querySelector('i') || {}).className) }; }); log('menu', R.menu);
    await pg.mouse.click(700, 890); await wait(500);
    // Preference -> Manage Gadgets, Cancel
    await pg.click('.desktop-user-panel a:has-text("Preference")'); await wait(1500); await idle();
    R.preference = await pg.evaluate(() => { const w = Array.from(document.querySelectorAll('.z-window')).filter(e => e.offsetParent).pop(); return w ? { links: Array.from(w.querySelectorAll('a')).map(a => a.innerText.trim()).filter(Boolean), labels: Array.from(w.querySelectorAll('.z-label, .z-checkbox-content')).map(a => a.innerText.trim()).filter(Boolean) } : null; }); log('preference', R.preference);
    await pg.click('a:has-text("Manage Gadgets")'); await wait(1500); await idle();
    R.gadgets = await pg.evaluate(() => { const w = Array.from(document.querySelectorAll('.z-window')).filter(e => e.offsetParent && e.querySelectorAll('.z-listbox').length === 2).pop(); return w ? { title: w.querySelector('.z-window-header').innerText.trim(), lists: Array.from(w.querySelectorAll('.z-listbox')).map(l => ({ head: l.querySelector('.z-listheader').innerText.trim(), items: Array.from(l.querySelectorAll('.z-listitem')).map(i => i.innerText.trim()) })) } : null; }); log('gadgets', R.gadgets);
    const cn = pg.locator('.popup-dialog .btn-cancel').last(); if (await cn.count()) await cn.click(); await idle(); await pg.mouse.click(700, 890); await wait(400);
    }
    // the windows: title and form
    const form = () => pg.evaluate(() => { const forms = Array.from(document.querySelectorAll('.adwindow-form')).filter(f => f.offsetParent), f = forms[0]; if (!f) return null; const out = []; let rn = 0;
      Array.from(f.querySelectorAll('tr')).forEach(tr => { const cls = String(tr.className); if (/z-group\b/.test(cls)) { out.push({ group: tr.innerText.trim(), shown: tr.offsetParent !== null }); return; } if (!/z-row\b/.test(cls)) return;
        let c = 1; const cells = []; Array.from(tr.children).forEach(td => { const span = td.colSpan || 1, lab = td.querySelector('.form-label'); let id = null; if (!lab) { let e = td.firstElementChild; while (e && !id) { const w = window.zk && zk.Widget.$(e, { exact: true }); if (w && w.id && !/-popup$/.test(w.id)) id = w.id; e = e.firstElementChild; } }
          if (lab) cells.push({ label: lab.innerText.trim(), col: c }); else if (id) cells.push({ id, col: c, span, vis: td.firstElementChild.offsetParent !== null }); c += span; });
        if (cells.length) out.push({ row: rn++, shown: tr.offsetParent !== null, cells }); });
      return { cols: f.querySelectorAll('colgroup')[0] ? Array.from(f.querySelectorAll('colgroup')[0].children).filter(c => !/-bar$/.test(c.id)).length : null, bars: f.querySelectorAll('colgroup')[0] ? Array.from(f.querySelectorAll('colgroup')[0].children).map(c => c.id + ':' + c.style.width) : null, rows: out }; });
    for (const name of SAMPLE) {
      await pg.click('input.z-bandbox-input'); await pg.fill('input.z-bandbox-input', ''); await pg.type('input.z-bandbox-input', name, { delay: 40 }); await wait(1800); await idle();
      const it = pg.locator('.z-bandbox-popup .z-listitem .z-listcell').filter({ hasText: new RegExp('^\\s*' + name.replace(/[&]/g, '.') + '\\s*$') }).first(); if (!(await it.count())) { log('MISS ' + name, {}); continue; } await it.click();
      await pg.waitForFunction(() => document.querySelectorAll('.desktop-tabbox > .z-tabs .z-tab').length > 1, null, { timeout: 30000 }); await wait(3500); await idle();
      const fd = pg.locator('.find-window button:has(.z-icon-Ok), .find-window .btn-ok').filter({ visible: true }).first(); if (await fd.count()) { await fd.click(); await wait(2500); await idle(); }
      const t = { open: await title() }; if (!R.states.window) { R.states.window = await state(); log('window', R.states.window); }
      const btn = async (icon) => { const x = pg.locator((/^NextRecord$/.test(icon) ? '' : '.adwindow-toolbar ') + '.z-toolbarbutton:has(i.z-icon-' + icon + ')')   /* the toolbar's own New, not the Favorites panel's */.filter({ visible: true }).first(); if (!(await x.count())) return false; await x.click(); await wait(1500); await idle(); return true; };
      if (!(await form())) await btn('Multi');
      R.forms[name] = await form();
      if (!R.toolbarIcons) { R.toolbarIcons = await pg.evaluate(() => Array.from(document.querySelectorAll('.adwindow-toolbar .z-toolbarbutton i, .adwindow-status .z-toolbarbutton i, .adwindow-breadcrumb .z-toolbarbutton i')).filter(e => e.offsetParent).map(e => e.className)); log('icons', R.toolbarIcons); }
      if (await btn('NextRecord')) t.next = await title();
      if (await btn('New')) { t.new = await title(); t.ignored = (await btn('Ignore')) ? await title() : null; }
      R.titles[name] = t; log('title ' + name, t); const f = R.forms[name]; log('form ' + name, f && { cols: f.cols, rows: f.rows.length, fields: f.rows.reduce((a, r) => a + (r.cells ? r.cells.filter(c => c.id).length : 0), 0) });
    }
    fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); console.log('§LEGS wrote fixture');
  } finally { await b.close(); }
})().catch(e => { console.log('§LEGS ERR ' + e.stack); process.exit(1); });
