// ⚠ DO NOT REMOVE — PROBE P-ERP-HOWTO-MAP (wiring on the REAL page, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(a). READ ITS OUTPUT; the exit code is not evidence.
// The real erp/idempiere.html (GardenAdmin), headless desktop 1600x1000, software GL. Checks: the bands load (§ERP_TALK bands) · typing "sal" in the How To box lists ≤ 8 rows, each with a band
//   whose title / aria-label says what it is · ↓ + Enter asks row 1 through the page's own handler → the card · ONE menu row glows (its data-menu-id == the §ERP_TALK glow line), the document
//   did not scroll · the chips == the card's links in order · a chip tap runs the link (§HELP_LINK) · the glow class is gone after 2 s · 0 page errors. The node witness is W-ERP-HOWTO-MAP.
// RUN: node erp/tests/probe_erp_howto_map.js   (serves this checkout; erp/ad_seed.db falls back to ~/bim-ootb/erp/ad_seed.db when the checkout's copy is a pointer stub)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), ctx = await br.newContext({ viewport: { width: 1600, height: 1000 } }), pg = await ctx.newPage();
  const errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§ERP_TALK|§HELP_SEARCH|§HELP_LINK/.test(t)) logs.push(t); });
  pg.on('dialog', d => d.dismiss());
  await pg.goto(o + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 });
  for (let i = 0; i < 120 && !logs.some(l => /§ERP_TALK bands/.test(l)); i++) await sleep(500);
  console.log('§PROBE ' + (logs.find(l => /§ERP_TALK (ready|bands)/.test(l) && /bands/.test(l)) || 'NO BANDS LINE — WRONG') + ' · ' + (logs.find(l => /§ERP_TALK ready/.test(l)) || 'no ready line'));
  const rowsBefore = await pg.evaluate(() => document.querySelectorAll('#idmp-tree .idmp-row').length);
  await pg.evaluate(() => window.__idmpHowto.open()); await sleep(300);
  await pg.click('#idmp-howto-q'); await pg.keyboard.type('sal', { delay: 40 }); await sleep(300);
  const list = await pg.evaluate(() => [...document.querySelectorAll('#erp-talk-list .r')].map(r => { const b = r.querySelector('.erp-band'); return { t: r.textContent.trim(), cls: b ? b.className : null, bg: b ? b.style.background : '', label: b ? b.getAttribute('aria-label') : null }; }));
  const starts = list.every(x => x.t.toLowerCase().split(/\s+/).some(w => w.indexOf('sal') === 0)), labelled = list.every(x => x.label);
  console.log('§PROBE typed "sal" → ' + list.length + ' rows ' + (list.length > 0 && list.length <= 8 && starts && labelled ? 'OK' : '— WRONG') + ' · ' + list.map(x => x.t + ' [' + (x.bg ? x.bg + ' ' : '') + x.label + ']').join(' · '));
  await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await sleep(800);
  const after = await pg.evaluate(() => ({ q: document.getElementById('idmp-howto-q').value, listN: document.querySelectorAll('#erp-talk-list .r').length, card: (document.getElementById('idmp-howto-card') || {}).textContent || '',
    links: (() => { const ls = [...document.querySelectorAll('#idmp-howto-card a[data-help-win],#idmp-howto-card a[data-help-new],#idmp-howto-card a[data-help-proc],#idmp-howto-card a[data-help-menu]')], o = [];   // the probe's OWN expected labels: verb by link kind, New names its window, a repeated label once
      ls.forEach(a => { const k = ['new', 'win', 'proc', 'menu'].find(x => a.hasAttribute('data-help-' + x)), id = a.getAttribute('data-help-' + k), w = k === 'new' ? ls.find(x => x.getAttribute('data-help-win') === id) : null;
        const lab = (k === 'new' ? 'New ' + (w ? w.textContent.trim() : '') : k === 'proc' ? 'Run ' : 'Open ') + (k === 'new' ? '' : a.textContent.trim()); if (!o.includes(lab)) o.push(lab); }); return o; })(),
    chips: [...document.querySelectorAll('#erp-talk-chips button')].map(b => b.textContent.trim()), glow: [...document.querySelectorAll('#idmp-tree .idmp-row.erp-talk-glow')].map(r => r.dataset.menuId),
    scrollY: window.scrollY, docTop: document.scrollingElement.scrollTop }));
  const gl = logs.filter(l => /§ERP_TALK glow/.test(l)).slice(-1)[0] || '', glId = (/menu=(\d+)/.exec(gl) || [])[1];
  console.log('§PROBE ↓ Enter → box ' + JSON.stringify(after.q) + ' (row 1 = ' + JSON.stringify(list[0] && list[0].t) + ') ' + (after.q === (list[0] && list[0].t) ? 'OK' : '— WRONG') + ' · list closed ' + (after.listN === 0) + ' · card ' + JSON.stringify(after.card.slice(0, 90)));
  console.log('§PROBE glow ' + gl + ' · rows lit ' + JSON.stringify(after.glow) + ' → ' + (after.glow.length === 1 && after.glow[0] === glId ? 'ONE row, the logged one OK' : after.glow.length === 0 && /menu=none/.test(gl) ? 'none (card has no menu link)' : 'WRONG') + ' · document scrollY=' + after.scrollY + ' top=' + after.docTop + (after.scrollY === 0 && after.docTop === 0 ? ' OK' : ' — PAGE SCROLLED, WRONG'));
  const chipOk = after.chips.length > 0 && JSON.stringify(after.chips) === JSON.stringify(after.links);
  console.log('§PROBE chips ' + JSON.stringify(after.chips) + ' vs the card links (verb + name, repeats once) ' + JSON.stringify(after.links) + ' → ' + (chipOk ? 'equal, same order OK' : 'WRONG'));
  await pg.fill('#idmp-howto-q', 'Sales Order'); await pg.press('#idmp-howto-q', 'Enter'); await sleep(800);
  const chips2 = await pg.evaluate(() => [...document.querySelectorAll('#erp-talk-chips button')].map(b => ({ t: b.textContent.trim(), band: (b.querySelector('.erp-band') || {}).title })));
  const n0 = logs.length; await pg.click('#erp-talk-chips button'); await sleep(2500);
  const ran = logs.slice(n0).filter(l => /§ERP_TALK (chip|act)|§HELP_LINK/.test(l));
  console.log('§PROBE typed "Sales Order" → chips ' + JSON.stringify(chips2) + ' · tap chip 1 → ' + JSON.stringify(ran) + (ran.some(l => /§HELP_LINK window=\d+ onMenu=true/.test(l)) ? ' OK' : ' — WRONG'));
  const left = await pg.evaluate(() => ({ lit: document.querySelectorAll('#idmp-tree .erp-talk-glow').length, rows: document.querySelectorAll('#idmp-tree .idmp-row').length }));
  console.log('§PROBE after 2 s: glow classes left ' + left.lit + ' · menu rows ' + rowsBefore + ' → ' + left.rows + (left.lit === 0 && left.rows === rowsBefore ? ' OK (no lasting change to the legacy menu)' : ' — WRONG'));
  // §G18 (9)(a) follow-up (the ERP film v4 findings): page zoomed ×1.5 — the lit row is INSIDE the tree's visible box and is the asked report's own row; #200000 typed is asked once, spoken from the page's result
  pg.on('console', m => { const t = m.text(); if (/§HELP_DOC|§ERP_TALK glow scroll/.test(t)) logs.push(t); });
  await pg.evaluate(() => { document.documentElement.style.zoom = '1.5'; }); await sleep(500);
  const deep = await pg.evaluate(() => { const rs = [...document.querySelectorAll('#idmp-tree .idmp-row.leaf')].filter(r => r.querySelector('.ic') && r.querySelector('.ic').textContent === '▤'); const r = rs[rs.length - 1]; return r ? r.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim() : null; });   // the LAST window of the menu: the longest scroll
  for (const name of ['Open Items (Aging)', 'Trial Balance', deep].filter(Boolean)) {
    await pg.evaluate(() => { let sc = document.querySelector('#idmp-tree .idmp-row'); while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement; if (sc) sc.scrollTop = 0; });   // start from the top each time
    await pg.fill('#idmp-howto-q', name); await pg.press('#idmp-howto-q', 'Enter'); await sleep(900);
    const g = await pg.evaluate(nm => { const r = document.querySelector('#idmp-tree .idmp-row.erp-talk-glow'); if (!r) return null; let sc = r.parentElement; while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
      const a = r.getBoundingClientRect(), b = sc ? sc.getBoundingClientRect() : null, txt = r.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim();
      return { id: r.dataset.menuId, txt, inside: !!b && a.top >= b.top - 1 && a.bottom <= b.bottom + 1, own: txt.toLowerCase() === nm.toLowerCase(), docY: window.scrollY }; }, name);
    console.log('§PROBE zoom ×1.5 "' + name + '" → lit ' + JSON.stringify(g) + ' · ' + (logs.filter(l => /glow scroll/.test(l)).slice(-1)[0] || 'no scroll line') + ' → ' + (g && g.inside && g.own && g.docY === 0 ? 'inside the tree box, its own row OK' : 'WRONG'));
  }
  await pg.evaluate(() => { document.documentElement.style.zoom = ''; }); await sleep(300);
  const d0 = logs.filter(l => /§HELP_DOC open/.test(l)).length; await pg.fill('#idmp-howto-q', '#200000'); await pg.press('#idmp-howto-q', 'Enter'); await sleep(1500);
  const said = await pg.evaluate(() => window.__erpTalk.facade.typed('#200000', { listening: true, speaker: true }));   // the reply a Listening session speaks (the real cardOf: the page's last answer)
  await sleep(800); const opens = logs.filter(l => /§HELP_DOC open/.test(l)).length - d0;
  console.log('§PROBE typed "#200000" → §HELP_DOC open ' + opens + 'x · spoken ' + JSON.stringify(said && said.text) + ' → ' + (opens === 1 && said && /^Document 200000/.test(said.text) ? 'once, from the page\'s own result OK' : 'WRONG'));
  console.log('§PROBE logs ' + JSON.stringify(logs.filter(l => /§ERP_TALK (list|chips|glow|bands)/.test(l)).slice(0, 12)));
  console.log('§PROBE page errors ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  await br.close(); srv.close();
})().catch(e => { console.log('§PROBE ERROR ' + (e && e.stack || e)); process.exit(1); });
