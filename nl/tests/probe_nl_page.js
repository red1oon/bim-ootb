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
  // ── G17 (1c)(1d): the ONE view (default) ──
  const oneState = () => pg.evaluate(() => {
    const gs = [...document.querySelectorAll('#osvg g.node')], bx = gs.map(g => { const r = g.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cls: g.getAttribute('class'), t: (g.querySelector('text.lab') || {}).textContent }; });
    const box = document.getElementById('oneBox').getBoundingClientRect(); let ov = 0, ovBox = 0;
    const hit = (a, b) => a.x < b.x + b.w - 8 && b.x < a.x + a.w - 8 && a.y < b.y + b.h - 8 && b.y < a.y + a.h - 8;   // 8 px = the halo / stroke allowance
    for (let i = 0; i < bx.length; i++) { if (hit(bx[i], { x: box.left, y: box.top, w: box.width, h: box.height })) ovBox++; for (let j = i + 1; j < bx.length; j++) if (hit(bx[i], bx[j])) ov++; }
    return { view: document.getElementById('one').classList.contains('on'), n: bx.length, cand: bx.filter(b => / cand/.test(b.cls)).map(b => b.t), sel: bx.filter(b => / sel/.test(b.cls)).map(b => b.t), off: bx.filter(b => / off/.test(b.cls)).map(b => b.t + (/offact/.test(b.cls) ? ' [acts]' : '')), glow: bx.filter(b => / glow/.test(b.cls)).map(b => b.t), overlaps: ov, onBox: ovBox, oneAns: document.getElementById('oneAns').textContent };
  });
  console.log('§PAGE one default', JSON.stringify(await oneState()));
  // the box stays in the MIDDLE of the visible pane and never under the header (a small / empty tree once put it at the top, under the header)
  const boxPlace = async (tag) => { const r = await pg.evaluate(() => { const b = document.getElementById('oneBox').getBoundingClientRect(), w = document.getElementById('oneWrap').getBoundingClientRect(), h = document.querySelector('header').getBoundingClientRect();
      return { dx: Math.round((b.left + b.right) / 2 - (w.left + w.right) / 2), dy: Math.round((b.top + b.bottom) / 2 - (w.top + w.bottom) / 2), underHeader: b.top < h.bottom, top: Math.round(b.top), headerBottom: Math.round(h.bottom) }; });
    console.log('§PAGE box ' + tag + ' ' + JSON.stringify(r) + ' → ' + (Math.abs(r.dx) <= 2 && Math.abs(r.dy) <= 2 && !r.underHeader ? 'CENTRED' : 'NOT CENTRED')); };
  // zoom to fit: the scale, and how many drawn nodes lie outside the visible pane
  const fit = async (tag) => { const r = await pg.evaluate(() => { const w = document.getElementById('oneWrap').getBoundingClientRect(), st = document.getElementById('oneStage');
      const gs = [...document.querySelectorAll('#osvg g.node')], out = gs.filter(g => { const b = g.getBoundingClientRect(); return b.left < w.left - 1 || b.right > w.right + 1 || b.top < w.top - 1 || b.bottom > w.bottom + 1; }).length;
      return { s: st && st.dataset.s ? +st.dataset.s : null, nodes: gs.length, outside: out }; });
    console.log('§PAGE fit ' + tag + ' ' + JSON.stringify(r) + ' → ' + (r.s == null ? 'NO ZOOM' : r.outside === 0 ? 'ALL IN VIEW' : r.s <= 0.551 ? 'AT THE FLOOR (scrolls)' : 'NOT FITTED')); };
  await boxPlace('default');
  await pg.click('#oq'); await pg.keyboard.type('which walls are next to the stairs', { delay: 5 }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1200); await boxPlace('after a refusal (empty tree)');
  await pg.keyboard.type('sla', { delay: 30 }); await pg.waitForTimeout(400); await boxPlace('typed sla'); await fit('typed sla'); await pg.fill('#oq', ''); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  await pg.click('#oq'); await pg.keyboard.type('sla', { delay: 60 }); await pg.waitForTimeout(500);
  console.log('§PAGE one typed sla', JSON.stringify(await oneState()));
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(200); const st1 = await oneState(); console.log('§PAGE one ArrowDown sel', JSON.stringify(st1.sel));
  await pg.fill('#oq', ''); await pg.keyboard.type('how many slabs', { delay: 15 }); await pg.keyboard.press('Enter');
  for (let i = 0; i < 60; i++) { const st = await oneState(); if (st.off.length) break; await pg.waitForTimeout(200); }
  const st2 = await oneState(); console.log('§PAGE one answer', JSON.stringify({ ans: st2.oneAns, off: st2.off, n: st2.n, overlaps: st2.overlaps, onBox: st2.onBox }));
  await pg.evaluate(() => { const g = [...document.querySelectorAll('#osvg g.node.offact')][0]; if (g) g.dispatchEvent(new MouseEvent('mouseenter')); });
  for (let i = 0; i < 40; i++) { const st = await oneState(); if (st.glow.length) break; await pg.waitForTimeout(150); }
  console.log('§PAGE one hover offshoot → glow', JSON.stringify((await oneState()).glow));
  await boxPlace('after an answer + hover');
  await fit('after an answer');
  { await pg.fill('#oq', ''); await pg.click('#oq'); await pg.keyboard.type('how many doors on level 2', { delay: 5 }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500);
    await fit('after a deep answer (doors on level 2)'); await boxPlace('after a deep answer');
    const crumb = await pg.$$eval('#osvg g.node text.sub', xs => xs.map(x => x.textContent).filter(t => /\u203a/.test(t)));
    console.log('§PAGE breadcrumb ' + JSON.stringify(crumb) + ' → ' + (crumb.length ? 'SHOWN' : 'NONE')); }
  await pg.mouse.move(5, 300); await pg.mouse.move(12, 310); await pg.waitForTimeout(600);   // the pointer leaves the action for the empty pane
  console.log('§PAGE glow after the pointer left: ' + JSON.stringify((await oneState()).glow) + ' → ' + ((await oneState()).glow.length ? 'STILL LIT' : 'CLEARED'));
  await pg.fill('#oq', ''); await pg.keyboard.type('nigh', { delay: 40 }); await pg.waitForTimeout(400);
  console.log('§PAGE one action stroke', JSON.stringify(await pg.evaluate(() => { const g = document.querySelector('#osvg g.node.act'); const b = g && g.querySelector('rect.box'); return b ? { t: g.querySelector('text.lab').textContent, stroke: getComputedStyle(b).stroke, width: getComputedStyle(b).strokeWidth, title: g.querySelector('title').textContent } : null; })));
  await pg.fill('#oq', ''); await pg.keyboard.press('Escape');
  await pg.click('#tabTalk'); await pg.waitForTimeout(300);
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
    await pg.click('#q'); await pg.keyboard.type('x'); await pg.fill('#q', ''); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);   // typing clears an answer's fold (the user's own way back)
    await pg.fill('#q', ''); await pg.evaluate(() => { const g = [...document.querySelectorAll('#svg g.node')].find(x => (x.querySelector('text.lab') || {}).textContent === 'Do'); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await pg.waitForTimeout(500); const before = await openNow();
    await pg.click('#q'); await pg.keyboard.type('sla', { delay: 30 }); await pg.waitForTimeout(300); const during = await openNow();
    await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500); const after = await openNow();
    console.log('§PAGE after Enter (the answer fold): Do open before typing=' + before.includes('Do') + ' · while typing sla=' + during.includes('Do') + ' · after Enter=' + after.includes('Do') + ' → ' + (before.includes('Do') && !during.includes('Do') && after.includes('Do') ? 'RESTORED' : 'FOLDED TO THE ANSWER (by design)') + ' · open after: ' + JSON.stringify(after));
    await pg.click('#q'); await pg.keyboard.type('x'); await pg.fill('#q', ''); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); const back = await openNow();   // the user types again: the answer's fold ends, their own branches are back
    console.log('§PAGE restore after typing again: Do open=' + back.includes('Do') + ' → ' + (back.includes('Do') ? 'RESTORED' : 'NOT RESTORED') + ' · open: ' + JSON.stringify(back)); }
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
