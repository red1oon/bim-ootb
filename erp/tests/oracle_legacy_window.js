// ⚠ DO NOT REMOVE — ORACLE for W-LF-WINDOW (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-COMB / §LF-BREADCRUMB). READ THE LOG (§LEGW lines), not the exit code.
// Reads the RUNNING legacy UI (LEGACY_URL, default http://127.0.0.1:8088/webui/; GardenAdmin) headless, ONE browser, and records numbers and texts (never a picture) into
// tests/fixtures/legacy_window.json: for the sample window the path row (path, the four record buttons, the record link) in each state, the tabs beside the open one,
// and Record Info (title, text, tabs, heads, foot, icons, size, the Time Line) for the first LFW_WALK records.
// Nothing is saved: the typed change and New are undone with Undo Changes; Record Info's tab is only read. Run (pilot shared): flock ~/.cache/bim_bridge/pilot.lock node erp/tests/oracle_legacy_window.js
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright')), fs = require('fs'), path = require('path');
const WIN = process.env.LFW_WINDOW || 'Business Partner', WALK = Number(process.env.LFW_WALK || 25), OUT = process.env.LFW_OUT || path.join(__dirname, 'fixtures', 'legacy_window.json');
const R = { capturedAt: new Date().toISOString(), viewport: [1440, 900], window: WIN, states: {}, records: [] }, log = (t, o) => console.log('§LEGW ' + t + ' ' + JSON.stringify(o));
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms);
    const idle = async () => { for (let i = 0; i < 80; i++) { await wait(250); if (await pg.evaluate(() => !window.zAu || !zAu.processing()).catch(() => false)) break; } await wait(500); };
    await pg.goto(process.env.LEGACY_URL || 'http://127.0.0.1:8088/webui/', { waitUntil: 'load', timeout: 60000 }); await pg.waitForSelector('input.z-textbox[type=password]', { timeout: 60000 });
    await pg.fill('input.z-textbox[type=text]', 'GardenAdmin'); await pg.fill('input.z-textbox[type=password]', 'GardenAdmin'); await pg.click('button.login-btn.btn-ok');
    for (let i = 0; i < 120 && !(await pg.$('.desktop-header')); i++) { await wait(1000); const ok = pg.locator('button.login-btn.btn-ok:not([disabled])').filter({ visible: true }).first(); if (i > 3 && await ok.count()) await ok.click({ timeout: 2000 }).catch(() => {}); }
    await pg.waitForSelector('.desktop-left-column .dashboard-widget', { timeout: 90000 }); await wait(2500); await idle();
    await pg.click('input.z-bandbox-input'); await pg.fill('input.z-bandbox-input', ''); await pg.type('input.z-bandbox-input', WIN, { delay: 40 }); await wait(1800); await idle();
    await pg.locator('.z-bandbox-popup .z-listitem .z-listcell').filter({ hasText: new RegExp('^\\s*' + WIN + '\\s*$') }).first().click(); await wait(3000); await idle();
    // the path row, as numbers and texts
    const row = () => pg.evaluate(() => { const vis = e => e && e.offsetParent !== null, bc = Array.from(document.querySelectorAll('.adwindow-breadcrumb')).filter(vis)[0]; if (!bc) return null;
      const box = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }, tbx = Array.from(document.querySelectorAll('.adwindow-toolbar')).filter(vis)[0];
      const kids = Array.from(bc.querySelectorAll('.adwindow-breadcrumb-paths .z-label, .adwindow-breadcrumb-paths a')).filter(vis);
      return { box: box(bc), toolbarBox: tbx ? box(tbx) : null, paths: kids.map(e => ({ t: e.textContent, link: e.tagName === 'A', bold: Number(getComputedStyle(e).fontWeight) >= 600, menu: getComputedStyle(e).cursor === 'pointer' && e.tagName !== 'A' })),
        seps: Array.from(bc.querySelectorAll('.adwindow-breadcrumb-paths .z-label')).filter(e => /^\s*>\s*$/.test(e.textContent)).length,
        nav: Array.from(bc.querySelectorAll('.adwindow-breadcrumb-toolbar .z-toolbarbutton')).map(e => ({ link: e.classList.contains('breadcrumb-record-info'), text: e.textContent, tip: e.title, dis: e.hasAttribute('disabled'), box: box(e) })) }; });
    const take = async k => { await idle(); const r = await row(); if (r) r.paths = r.paths.filter(p => !/^\s*>\s*$/.test(p.t)); R.states[k] = r; log(k, r && { paths: r.paths.map(p => p.t + (p.link ? '@' : '')), nav: r.nav.map(n => n.link ? n.text : (n.dis ? '-' : '+')) }); return r; };
    const tb = t => pg.locator('.adwindow-toolbar .toolbar-button[title^="' + t + '"]').filter({ visible: true }).first(), nav = i => pg.locator('.adwindow-breadcrumb-toolbar .z-toolbarbutton').filter({ visible: true }).nth(i);
    const fw = pg.locator('.find-window .btn-ok').filter({ visible: true }).first(); if (await fw.count()) { await take('find'); R.findParts = await pg.evaluate(() => { const o = {}; ['adwindow-toolbar', 'adwindow-breadcrumb', 'adwindow-status', 'find-window', 'adwindow-form', 'adwindow-gridview'].forEach(c => { const e = Array.from(document.querySelectorAll('.' + c)).filter(x => x.offsetParent)[0], r = e && e.getBoundingClientRect(); o[c] = e ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null; });
      const tb = Array.from(document.querySelectorAll('.adwindow-toolbar')).filter(x => x.offsetParent)[0]; o.toolbarLive = tb ? Array.from(tb.querySelectorAll('.toolbar-button')).filter(x => x.offsetParent && !x.hasAttribute('disabled')).map(x => x.title.split('   ')[0]) : null; return o; }); log('findParts', R.findParts); await fw.click(); await idle(); }
    await take('open'); await nav(3).click(); await take('next'); await nav(4).click(); await take('last'); await nav(0).click(); await take('first');
    const inp = pg.locator('.adwindow-form input.z-textbox:not([readonly]):not([disabled])').filter({ visible: true }).first();
    if (await inp.count()) { await inp.click(); await inp.type('x', { delay: 50 }); await pg.keyboard.press('Tab'); await wait(1200); await take('changed'); await tb('Undo Changes').click(); await take('ignored'); }
    await tb('New ').click(); await wait(1200); await take('new'); await tb('Undo Changes').click(); await take('newIgnored');
    // the tabs beside the open one (the menu of the bold label), then a child tab as the open tab and back by the parent link
    const cur = pg.locator('.adwindow-breadcrumb-paths .z-label').filter({ visible: true }).last(); await cur.click(); await wait(1500); await idle();
    R.links = await pg.evaluate(() => Array.from(document.querySelectorAll('.z-menupopup .z-menuitem')).filter(e => e.offsetParent).map(e => e.innerText.trim())); log('links', R.links); await pg.keyboard.press('Escape'); await wait(500); await pg.mouse.click(700, 500); await idle();
    await tb('Detail record').click(); await wait(1500); await take('child'); const pl = pg.locator('.adwindow-breadcrumb-paths a').filter({ visible: true }).first(); if (await pl.count()) { await pl.click(); await wait(1500); await take('parent'); }
    // Record Info of the first WALK records
    const info = async () => { await nav(2).click(); await wait(900); await idle(); const d = await pg.evaluate(() => { const w = Array.from(document.querySelectorAll('.record-info-dialog')).filter(e => e.offsetParent)[0]; if (!w) return null; const r = w.getBoundingClientRect(), cap = w.querySelector('.z-window-header');
        return { title: Array.from(cap.childNodes).filter(n => n.nodeType === 3).map(n => n.nodeValue).join(''), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], pre: (w.querySelector('pre') || {}).textContent, tabs: Array.from(w.querySelectorAll('.z-tab')).map(t => ({ t: t.innerText.trim(), sel: t.classList.contains('z-tab-selected') })),
          heads: Array.from(w.querySelectorAll('.z-listheader')).map(h => h.innerText.trim()), rows: Array.from(w.querySelectorAll('.z-listitem')).slice(0, 8).map(x => Array.from(x.querySelectorAll('.z-listcell')).map(c => c.innerText.trim())), nrows: w.querySelectorAll('.z-listitem').length,
          foot: Array.from(w.querySelectorAll('.dialog-footer .z-toolbarbutton, .dialog-footer button')).filter(e => e.offsetParent).map(e => ({ text: e.innerText.trim(), tip: e.title })), icons: Array.from(w.querySelectorAll('.z-window-icon')).map(i => i.title),
          cards: Array.from(w.querySelectorAll('.activity-card .help-content')).map(c => c.innerHTML) }; });
      if (d) { await pg.locator('.record-info-dialog .dialog-footer button').filter({ visible: true }).last().click(); await idle(); } return d; };
    await nav(0).click().catch(() => {}); await idle();
    for (let i = 0; i < WALK; i++) { const st = await row(), d = await info(); if (!d) { log('noDialog', i); break; } d.link = st.nav.filter(n => n.link)[0].text; R.records.push(d); log('rec' + i, { link: d.link, title: d.title, id: (/_ID=(\d+)/.exec(d.pre) || [])[1], rows: d.nrows, cards: d.cards.length });
      if (st.nav[3].dis) break; await nav(3).click(); await idle(); }
  } finally { await b.close(); if (R.records.length) { fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); console.log('§LEGW wrote ' + OUT + ' states=' + Object.keys(R.states).length + ' records=' + R.records.length); } }
})().catch(e => { console.log('§LEGW ERR ' + e.message.slice(0, 900)); process.exit(1); });
