// ⚠ DO NOT REMOVE — PROBE (wiring, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md "G17 (B) — declared panel controls as twigs". Serve the repo root: python3 -m http.server 8821 --bind 127.0.0.1; node nl/tests/probe_controls_page.js 8821 [db]. READ its § lines.
// The REAL viewer/viewer.html + the REAL nl/index.html in headless Chromium, ONE browser context (BroadcastChannel is per profile). Numbers from the page, no screenshots:
//   NL set (Palette › Sun = 3, Night on, Section axis) → the viewer's own value / slider / lighting changed · a canvas-side change (the slider's input event, a key) → the twig shows it · the dot is blue ON / brown OFF · 0 page errors in both.
const path = require('path');
const { chromium } = require(path.join(require('os').homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const PORT = process.argv[2] || '8821', DB = process.argv[3] || '/modeller/Duplex_extracted.db';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader'] }), ctx = await br.newContext({ viewport: { width: 1600, height: 1000 }, serviceWorkers: 'block' }), errs = [], vlog = [], nlog = [];
  const vp = await ctx.newPage(); vp.on('pageerror', e => errs.push('VIEWER: ' + e.message)); vp.on('console', m => { const t = m.text(); if (/§NL_PORT (controls|set)|§LIGHTING|§SUNGLASS|§SECTION/.test(t)) vlog.push(t); });
  await vp.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html?db=${DB}&bld=Duplex`, { waitUntil: 'domcontentloaded' });
  await vp.waitForFunction(() => { const A = window.A || window.APP; return A && A.db && A.activeBuilding && A.sun && A.renderer; }, null, { timeout: 180000 }).catch(e => console.log('§PROBE VIEWER_WAIT_FAIL ' + e.message));
  await sleep(2500);
  const V = f => vp.evaluate(f);
  console.log('§PROBE viewer loaded: ' + JSON.stringify(await V(() => { const A = window.A || window.APP; return { building: A.activeBuilding, sun: A.sun && A.sun.intensity, ambient: A.ambient && A.ambient.intensity, pc: !!window.PanelControls, declared: window.PanelControls ? Object.keys(PanelControls.reg).map(k => k + ':' + PanelControls.reg[k].length).join(',') : null, nlControlsLoadedBeforeNL: !!window.NlControls }; })));
  const nl = await ctx.newPage(); nl.on('pageerror', e => errs.push('NL: ' + e.message)); nl.on('console', m => { const t = m.text(); if (/§NL_TAB/.test(t)) nlog.push(t); if (m.type() === 'error') errs.push('NL console: ' + t); });
  await nl.goto(`http://127.0.0.1:${PORT}/nl/index.html`);
  await nl.waitForFunction(() => /linked to the viewer/i.test((document.getElementById('status') || {}).textContent || ''), null, { timeout: 120000 }).catch(() => {});
  for (let i = 0; i < 400 && !nlog.some(l => /controls features=/.test(l) || /controls none/.test(l)); i++) await sleep(200);
  console.log('§PROBE after the NL tab linked: lazy port loaded = ' + (await V(() => !!window.NlControls)));
  console.log('§PROBE nl ' + (nlog.find(l => /controls (features|none)/.test(l)) || 'NO controls line'));
  const twig = label => nl.evaluate(l => { const g = [...document.querySelectorAll('#osvg g.node.ctl')].find(x => (x.querySelector('text.lab') || {}).textContent === l); if (!g) return null; const d = g.querySelector('circle.dot'); return { sub: (g.querySelector('text.sub') || {}).textContent, dot: d ? d.getAttribute('class') + ' fill=' + getComputedStyle(d).fill : null }; }, label);
  const type = async t => { await nl.fill('#oq', ''); await nl.click('#oq'); await nl.keyboard.type(t, { delay: 25 }); await sleep(500); };
  const cands = () => nl.evaluate(() => [...document.querySelectorAll('#osvg g.node.cand')].map(g => (g.querySelector('text.lab') || {}).textContent));
  const pickFirst = async () => { await nl.keyboard.press('ArrowDown'); await nl.keyboard.press('Enter'); await sleep(400); };
  // 1 typing a control word grows its twig (the bubble)
  await type('ambient'); console.log('§PROBE typed "ambient" → candidates ' + JSON.stringify(await cands()) + ' · twig Ambient ' + JSON.stringify(await twig('Ambient')));
  // 2 NL set → viewer: Palette › Sun = 3
  await type('sun palette'); console.log('§PROBE typed "sun palette" → candidates ' + JSON.stringify(await cands()));
  await pickFirst(); const ed = await nl.evaluate(() => ({ on: document.getElementById('oneEd').classList.contains('on'), head: (document.querySelector('#oneEd .hd b') || {}).textContent, range: !!document.querySelector('#oneEd input[data-ctl=range]') }));
  console.log('§PROBE picked the twig → editor ' + JSON.stringify(ed));
  const before = await V(() => { const A = window.A || window.APP; return { sun: A.sun.intensity, slider: document.getElementById('sl-sun').value, val: document.getElementById('sl-sun-val').textContent }; });
  await nl.$eval('#oneEd input[data-ctl=range]', el => { el.value = '3'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(1200);
  const after = await V(() => { const A = window.A || window.APP; return { sun: A.sun.intensity, slider: document.getElementById('sl-sun').value, val: document.getElementById('sl-sun-val').textContent }; });
  console.log('§PROBE NL set Palette › Sun = 3 → viewer before ' + JSON.stringify(before) + ' after ' + JSON.stringify(after) + ' → ' + (after.sun === 3 && +after.slider === 3 ? 'VIEWER VALUE CHANGED' : 'NOT CHANGED'));
  console.log('§PROBE twig Sun now ' + JSON.stringify(await twig('Sun')) + ' · last turn ' + JSON.stringify(await nl.$eval('#oneAns', e => e.textContent)));
  // 3 canvas → NL: the viewer's own slider input event
  await V(() => { const s = document.getElementById('sl-sun'); s.value = '2'; s.dispatchEvent(new Event('input', { bubbles: true })); });
  await sleep(800); const t2 = await twig('Sun');
  console.log('§PROBE canvas slider → 2 : viewer sun ' + (await V(() => (window.A || window.APP).sun.intensity)) + ' · twig Sun ' + JSON.stringify(t2) + ' → ' + (t2 && t2.sub === '2.00' ? 'TWIG FOLLOWED THE CANVAS' : 'TWIG STALE'));
  // 4 a toggle: Night — dot blue/brown, set from NL, flipped on the canvas by its own key
  await type('night palette'); await pickFirst();
  const n0 = await twig('Night'); const nb = await nl.$eval('#oneEd button[data-ctl=toggle]', b => b.textContent);
  await nl.click('#oneEd button[data-ctl=toggle]'); await sleep(900);
  const n1 = await twig('Night'), vOn = await V(() => !!(window.A || window.APP)._nightMode);
  console.log('§PROBE Night: twig ' + JSON.stringify(n0) + ' (button "' + nb + '") → NL click → viewer _nightMode=' + vOn + ' · twig ' + JSON.stringify(n1) + ' → ' + (vOn && /on/.test(n1 && n1.dot) ? 'ON = blue dot' : 'NOT ON'));
  await vp.bringToFront(); await vp.mouse.click(5, 500); await vp.keyboard.press('n');   // the app's own key (a canvas-side flip: no NL involved)
  await sleep(1200); const n2 = await twig('Night'), vN = await V(() => !!(window.A || window.APP)._nightMode);
  console.log('§PROBE Night flipped on the canvas by the key n → viewer _nightMode=' + vN + ' · twig ' + JSON.stringify(n2) + ' → ' + (!vN && n2 && /off/.test(n2.dot) ? 'TWIG FOLLOWED (brown OFF dot)' : 'TWIG STALE'));
  // 5 Section Cut: axis from NL (works with the cut off), the position twig is "not available" until the cut is on
  await type('axis section'); await pickFirst();
  const choiceBtns = await nl.$$eval('#oneEd button[data-ctl=choice]', bs => bs.map(b => b.textContent));
  await nl.click('#oneEd button[data-ctl=choice]:nth-of-type(3)').catch(() => {}); await sleep(800);
  console.log('§PROBE Section axis options ' + JSON.stringify(choiceBtns) + ' → NL picked the 3rd → viewer sectionAxis=' + (await V(() => (window.A || window.APP).sectionAxis)) + ' · twig ' + JSON.stringify(await twig('Axis')));
  await vp.mouse.click(5, 500); await vp.keyboard.press('x'); await sleep(1000);   // the app's own key turns the cut ON
  const sr = await V(() => { const A = window.A || window.APP; return { on: A.sectionOn, min: A.sectionMin, max: A.sectionMax }; }), mid = Math.round((sr.min + 0.7 * (sr.max - sr.min)) * 10) / 10;
  await type('cut position'); await pickFirst();
  const avail = await nl.evaluate(() => { const r = document.querySelector('#oneEd input[data-ctl=range]'); return r ? { min: r.min, max: r.max } : null; });
  await nl.$eval('#oneEd input[data-ctl=range]', (el, v) => { el.value = String(v); el.dispatchEvent(new Event('change', { bubbles: true })); }, mid); await sleep(800);
  const sp = await V(() => { const A = window.A || window.APP; return { constant: A.sectionPlane.constant, slider: document.getElementById('section-slider').value, val: document.getElementById('section-val').textContent }; });
  console.log('§PROBE Section Cut ON by the key x ' + JSON.stringify(sr) + ' → editor range ' + JSON.stringify(avail) + ' → NL set Cut position = ' + mid + ' → viewer ' + JSON.stringify(sp) + ' · twig ' + JSON.stringify(await twig('Cut position')) + ' → ' + (Math.abs(sp.constant - mid) < 0.06 ? 'VIEWER CUT MOVED' : 'NOT MOVED'));
  // 6 the canvas works as before: the panel's own slider still drives the lighting with the NL tab closed to it
  await nl.close(); await V(() => { const s = document.getElementById('sl-ambient'); s.value = '1.5'; s.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(400);
  console.log('§PROBE NL tab closed; panel slider ambient → 1.5 : viewer ambient ' + (await V(() => (window.A || window.APP).ambient.intensity)));
  console.log('§PROBE viewer § ' + vlog.slice(0, 12).join(' | '));
  console.log('§PROBE errors ' + errs.length + ' ' + JSON.stringify(errs.slice(0, 6)));
  await br.close();
})().catch(e => { console.log('§PROBE_FAIL', e.stack || e.message); process.exit(1); });
