// ⚠ DO NOT REMOVE — PROBE P-ERP-TALK (wiring on the REAL page, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md §G18 (4b). READ ITS OUTPUT; the exit code is not evidence.
// The real erp/idempiere.html (GardenAdmin), headless desktop 1600x1000, software GL. Checks: the Talk pill sits inside #idmp-howto · a tap loads ../nl/voice.js from the ERP page ·
//   voice "Sales Order" (fed to the page's own voice adapter: there is no microphone headless) → the How To card names the window · "yes" → that window's MDI tab opens · 0 page errors.
// RUN: node erp/tests/probe_erp_talk.js   (serves this checkout; erp/ad_seed.db falls back to ~/bim-ootb/erp/ad_seed.db when the checkout's copy is a pointer stub)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), ctx = await br.newContext({ viewport: { width: 1600, height: 1000 } }), pg = await ctx.newPage();
  const errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§ERP_TALK|§NL_VOICE|§HELP_SEARCH|§HELP_LINK|§HELP_DOOR/.test(t)) logs.push(t); });
  pg.on('dialog', d => d.dismiss());   // the offline-voice download consent: dismissed (no model download in a probe)
  await pg.goto(o + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 });
  for (let i = 0; i < 120 && !(await pg.$('#erp-talk-pill')); i++) await sleep(500);
  const inBox = await pg.evaluate(() => { const p = document.getElementById('erp-talk-pill'); return !!p && !!p.closest('#idmp-howto'); });
  console.log('§PROBE pill inside #idmp-howto: ' + inBox + ' · ' + (logs.find(l => /§ERP_TALK ready/.test(l)) || 'no ready line'));
  await pg.evaluate(() => { document.documentElement.style.zoom = '1.5'; }); await sleep(500);   // the film's zoom: the help door used to scroll the document and the header left the screen (§G18 (4b) follow-up rule 6)
  await pg.evaluate(() => window.__idmpHowto.open()); await sleep(300);
  const door = await pg.evaluate(() => { const h = document.getElementById('idmp-header'), r = h.getBoundingClientRect(); return { scrollTop: document.scrollingElement.scrollTop, headerTop: Math.round(r.top), headerId: h.id || h.tagName }; });
  console.log('§PROBE help door (page zoomed 1.5): document scrollTop=' + door.scrollTop + ' header ' + door.headerId + ' top=' + door.headerTop + ' → ' + (door.scrollTop === 0 && door.headerTop >= 0 ? 'header stays on screen OK' : 'PAGE SCROLLED — WRONG'));
  await pg.click('#erp-talk-pill'); for (let i = 0; i < 60 && !(await pg.evaluate(() => !!(window.__erpTalk && window.__erpTalk.voiceReady))); i++) await sleep(250);
  const ready = await pg.evaluate(() => !!(window.__erpTalk && window.__erpTalk.voiceReady && window.NLVoice));
  console.log('§PROBE voice loaded from the ERP page: ' + ready + ' · ' + (logs.find(l => /voice ready|voice_err/.test(l)) || '') + ' · ' + (logs.filter(l => /§NL_VOICE off/.test(l)).slice(-1)[0] || ''));
  const tabsBefore = await pg.evaluate(() => [...document.querySelectorAll('.idmp-mdi-tab, .mdi-tab, [data-mdi-tab]')].map(t => t.textContent.trim()));
  const k1 = await pg.evaluate(() => window.__erpTalk.voice().final('Sales Order')); await sleep(600);
  const card = await pg.evaluate(() => (document.getElementById('idmp-howto-card') || {}).textContent || '');
  const k2 = await pg.evaluate(() => window.__erpTalk.voice().final('yes')); await sleep(2500);
  const st = await pg.evaluate(() => window.__idmpHowto.state ? window.__idmpHowto.state() : null);
  const tabsAfter = await pg.evaluate(() => [...document.querySelectorAll('.idmp-mdi-tab, .mdi-tab, [data-mdi-tab]')].map(t => t.textContent.trim()));
  console.log('§PROBE voice "Sales Order" → ' + JSON.stringify(k1) + ' · card ' + JSON.stringify(card.slice(0, 120)));
  console.log('§PROBE voice "yes" → ' + JSON.stringify(k2) + ' · state ' + JSON.stringify(st) + ' · MDI tabs ' + JSON.stringify(tabsBefore) + ' → ' + JSON.stringify(tabsAfter));
  const kM = await pg.evaluate(() => window.__erpTalk.voice().final('Menu')); await sleep(400);
  const foc = await pg.evaluate(() => ({ id: document.activeElement && document.activeElement.id, lit: !!document.querySelector('#idmp-menu-filter.erp-talk-lit') }));
  console.log('§PROBE voice "Menu" → ' + JSON.stringify(kM) + ' · focus ' + JSON.stringify(foc) + ' → ' + (foc.id === 'idmp-menu-filter' ? 'menu filter focused OK' : 'NOT FOCUSED — WRONG'));
  // NL_VOICE Part D on the REAL ERP page: D3 a miss is SHOWN (#erp-talk-line) and nothing ran · D7 a press on the pill holds the voice (the page's own hold-to-talk), a release lets go
  { const MISS = "Sorry, I didn't catch that. Say it again, or say help."; const tb = (await pg.evaluate(() => [...document.querySelectorAll('.idmp-mdi-tab, .mdi-tab, [data-mdi-tab]')].length));
    await pg.evaluate(() => window.__erpTalk.voice().final('[unk]')); await sleep(300); const ln = await pg.evaluate(() => (document.getElementById('erp-talk-line') || {}).textContent);
    const tb2 = (await pg.evaluate(() => [...document.querySelectorAll('.idmp-mdi-tab, .mdi-tab, [data-mdi-tab]')].length));
    console.log('§PROBE D3 miss → line SHOWN ' + JSON.stringify(ln) + ' · tabs ' + tb + ' → ' + tb2 + ' (nothing ran) → ' + (ln === MISS && tb === tb2 ? 'PASS' : 'FAIL — WRONG'));
    await pg.evaluate(() => document.getElementById('erp-talk-pill').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await sleep(60);
    const h1 = await pg.evaluate(() => window.__erpTalk.voice().state().held); await pg.evaluate(() => document.getElementById('erp-talk-pill').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))); await sleep(60);
    const h2 = await pg.evaluate(() => window.__erpTalk.voice().state().held);
    console.log('§PROBE D7 press → held ' + h1 + ' · release → held ' + h2 + ' → ' + (h1 === true && h2 === false ? 'PASS' : 'FAIL — WRONG')); }
  console.log('§PROBE logs ' + JSON.stringify(logs.filter(l => /§ERP_TALK (ask|act|menu|typed)|walk|§HELP_LINK|engine=/.test(l)).slice(0, 14)));
  console.log('§PROBE page errors ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  await br.close(); srv.close();
})().catch(e => { console.log('§PROBE ERROR ' + (e && e.stack || e)); process.exit(1); });
