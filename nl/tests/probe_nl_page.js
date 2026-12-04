// ⚠ DO NOT REMOVE — PROBE (wiring, not a witness) of nl/index.html for prompts/NLP_GUIDED_CATEGORIES.md §G17 (1)(1b)(3). Serve the repo root: python3 -m http.server 8793 --bind 127.0.0.1; node nl/tests/probe_nl_page.js 8793. READ its § lines.
// Wiring check of nl/index.html (G17 (1)+(1b)+(3)) in headless Chromium: numbers read from the page, no screenshots.
const path = require('path');
const { chromium } = require(path.join(require('os').homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const PORT = process.argv[2] || '8793';
(async () => {
  const br = await chromium.launch({ headless: true }); const pg = await br.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§NL_TAB/.test(t)) logs.push(t); if (m.type() === 'error') errs.push('console: ' + t); });
  await pg.goto(`http://127.0.0.1:${PORT}/nl/index.html?db=../buildings/HHS_Office_Federated_extracted.db`);
  await pg.waitForFunction(() => /loaded|elements/i.test((document.getElementById('status') || {}).textContent || ''), null, { timeout: 120000 });
  for (let i = 0; i < 300 && !logs.some(l => /tree nodes=/.test(l)); i++) await pg.waitForTimeout(200);
  console.log('§PAGE status', JSON.stringify(await pg.$eval('#status', e => e.textContent)));
  console.log('§PAGE tree', logs.find(l => /tree nodes=/.test(l)) || 'NONE');
  console.log('§PAGE consequence', logs.find(l => /consequence_gap/.test(l)) || 'NONE');
  await pg.click('#split'); await pg.waitForTimeout(400);
  const groups = await pg.$$eval('#l2 .sec', xs => xs.map(x => x.textContent));
  console.log('§PAGE l2 groups', JSON.stringify(groups));
  await pg.click('#q'); await pg.keyboard.type('sla', { delay: 60 }); await pg.waitForTimeout(500);
  const c1 = await pg.$$eval('#svg g.node.cand', xs => xs.map(x => (x.querySelector('text.lab') || {}).textContent));
  const rows = await pg.$$eval('#l1 .row .t', xs => xs.map(x => x.textContent));
  console.log('§PAGE typed sla → list1', JSON.stringify(rows), '· map candidates', JSON.stringify(c1));
  for (let i = 0; i < 3; i++) await pg.keyboard.press('Backspace'); await pg.waitForTimeout(300);
  console.log('§PAGE cleared → candidates', await pg.$$eval('#svg g.node.cand', xs => xs.length));
  await pg.keyboard.type('how many doors', { delay: 20 }); await pg.keyboard.press('Enter');
  for (let i = 0; i < 100 && !(await pg.$('#svg g.node.off')); i++) await pg.waitForTimeout(200);
  const off = await pg.$$eval('#svg g.node.off', xs => xs.map(x => ({ t: (x.querySelector('title') || {}).textContent, cls: x.getAttribute('class') })));
  const here = await pg.$eval('#svg g.node.here', x => (x.querySelector('title') || {}).textContent).catch(() => 'NONE');
  console.log('§PAGE answer "how many doors" → here', JSON.stringify(here), '· offshoots', JSON.stringify(off));
  { // after Enter the box is empty: the branches the USER opened before typing must be back (Enter clears the box without an input event)
    const openNow = () => pg.$$eval('#svg g.node', xs => xs.filter(x => /^▾/.test((x.querySelector('text.sub') || {}).textContent || '')).map(x => (x.querySelector('text.lab') || {}).textContent));
    await pg.fill('#q', ''); await pg.evaluate(() => { const g = [...document.querySelectorAll('#svg g.node')].find(x => (x.querySelector('text.lab') || {}).textContent === 'Do'); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await pg.waitForTimeout(500); const before = await openNow();
    await pg.click('#q'); await pg.keyboard.type('sla', { delay: 30 }); await pg.waitForTimeout(300); const during = await openNow();
    await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500); const after = await openNow();
    console.log('§PAGE restore after Enter: Do open before typing=' + before.includes('Do') + ' · while typing sla=' + during.includes('Do') + ' · after Enter=' + after.includes('Do') + ' → ' + (before.includes('Do') && !during.includes('Do') && after.includes('Do') ? 'RESTORED' : 'NOT RESTORED') + ' · open after: ' + JSON.stringify(after)); }
  await pg.keyboard.type('model health', { delay: 20 }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500);
  const lastA = await pg.$$eval('#log .turn', ts => { const t = ts[ts.length - 1]; return t ? t.className + ' | ' + t.querySelector('.a').textContent : ''; });
  console.log('§PAGE asked "model health" →', JSON.stringify(lastA));
  const act = await pg.evaluate(() => { const g = [...document.querySelectorAll('#svg g.node.act')]; const b = g[0] && g[0].querySelector('rect.box'); return { n: g.length, stroke: b ? getComputedStyle(b).stroke : null, width: b ? getComputedStyle(b).strokeWidth : null, title: g[0] ? g[0].querySelector('title').textContent : null }; });
  await pg.click('#q'); await pg.fill('#q', ''); await pg.keyboard.type('nigh', { delay: 60 }); await pg.waitForTimeout(500);
  const act2 = await pg.evaluate(() => { const g = [...document.querySelectorAll('#svg g.node.act')]; const b = g[0] && g[0].querySelector('rect.box'); const band = document.querySelector('#l1 .band.act'); return { n: g.length, stroke: b ? getComputedStyle(b).stroke : null, width: b ? getComputedStyle(b).strokeWidth : null, title: g[0] ? g[0].querySelector('title').textContent : null, rowBorder: band ? getComputedStyle(band).borderTopColor + ' ' + getComputedStyle(band).borderTopWidth : null }; });
  console.log('§PAGE action outline after typing "nigh"', JSON.stringify(act2));
  console.log('§PAGE errors', errs.length, JSON.stringify(errs.slice(0, 5)));
  await br.close();
})().catch(e => { console.log('§PAGE_FAIL', e.message); process.exit(1); });
