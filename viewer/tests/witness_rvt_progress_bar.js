// ⚠ DO NOT REMOVE — Scope guard
// W-RVT-PROGRESS-BAR — bim-ootb prompts/LargeRVT.md §4g. Read the § log after every run; the exit code is not evidence.
//
// THE ISSUE THIS TEST EXPOSES: a .rvt read IN THE TAB (any file ≤ 100 MB) showed one fixed sentence for the whole read (87.6 s on a 61 MB
// file): no bar, nothing moving, a working read could not be told from a hang. Owner 2026-12-19: "When opening rvt file in Modeller or
// Viewer have a progress status bar so user knows." For EACH app (Viewer: A._openRvtFiles, Modeller: window.__openRvt — the real open
// routes, after the licensed-user box is pre-affirmed), #rvt-progress is sampled every 250 ms while the reader runs. PASS per app needs:
//   P1 the bar seen ≥ 5 times while reading     P2 ≥ 3 different texts (the reader's stages, seconds stripped)
//   P3 the long step named with a count ("recovering element records … x of y")   P4 its fill rising within that step
//   P5 the bar hidden once the reader's part ended   P6 the reader finished (§RVT_PROGRESS kind=tab stage=done)   P7 no page error
// A read served from the convert-once cache never runs the reader: that app is INCONCLUSIVE, never PASS.
// RED control: RVT_PROGRESS_BREAK=1 (the worker sends no progress) must FAIL P2-P4.
// Input: the PUBLIC MIT sample only (Magnetar 2024_Core_Interior.rvt); path from RVT_PUBLIC, default ~/.cache/rvt_bridge/public/magnetar/.
// Run:  timeout 900 node viewer/tests/witness_rvt_progress_bar.js     [RVT_PROGRESS_BREAK=1 for the RED control]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..');
const SAMPLE = process.env.RVT_PUBLIC || path.join(os.homedir(), '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt');
const BREAK = process.env.RVT_PROGRESS_BREAK === '1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };

async function runApp(app, port) {
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader'] });
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
  if (BREAK) await ctx.addInitScript(() => { self.__rvtProgressBreak = true; });
  const page = await ctx.newPage();
  const lines = [], errs = [];
  page.on('console', m => { const t = m.text(); if (t.includes('§')) lines.push(t); });
  page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  const url = app === 'viewer' ? `/viewer/viewer.html` : `/modeller/modeller.html`;
  await page.goto(`http://127.0.0.1:${port}${url}`, { waitUntil: 'domcontentloaded' });
  if (app === 'viewer') await page.waitForFunction(() => window.APP && typeof window.APP._openRvtFiles === 'function' || (window.APP && typeof window.APP.openModelDb === 'function'), null, { timeout: 120e3 });
  else await page.waitForFunction(() => typeof window.__openRvt === 'function', null, { timeout: 120e3 });
  // start the real open route with the sample as a File (what the Open door hands over)
  await page.evaluate(async (app) => {
    const buf = await (await fetch('/__sample.rvt')).arrayBuffer(), f = new File([buf], '2024_Core_Interior.rvt');
    if (app === 'viewer') {
      if (typeof window.APP._openRvtFiles !== 'function') {   // rvt_open.js is lazy: scene.js loads it when a .rvt is picked
        await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'rvt_open.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      }
      window.__wOpen = window.APP._openRvtFiles([f]);
    } else window.__wOpen = window.__openRvt(f);
  }, app);
  const samples = [], t0 = Date.now();
  const doneLine = () => lines.find(l => /§RVT_PROGRESS kind=tab stage=done|§RVT_OPEN_FAIL|§RVT_CACHE (built=)?hit/.test(l));
  while (Date.now() - t0 < 600e3 && !doneLine()) {
    const s = await page.evaluate(() => {
      const b = document.getElementById('rvt-progress'); if (!b || b.style.display === 'none') return null;
      const f = b.querySelector('.rvt-progress-fill');
      return { text: b.querySelector('.rvt-progress-text').textContent, w: f.style.width, anim: f.style.animation, now: b.getAttribute('aria-valuenow') };
    }).catch(() => null);
    if (s) samples.push(Object.assign({ t: Date.now() - t0 }, s));
    await new Promise(r => setTimeout(r, 250));
  }
  await new Promise(r => setTimeout(r, 600));
  const hiddenAfter = await page.evaluate(() => { const b = document.getElementById('rvt-progress'); return !b || b.style.display === 'none'; }).catch(() => null);
  await browser.close();
  return { app, lines, errs, samples, hiddenAfter, secs: (Date.now() - t0) / 1000 };
}

(async () => {
  if (!fs.existsSync(SAMPLE)) { console.log('§W_RVT_PROGRESS_BAR verdict=INCONCLUSIVE reason=no public sample at ' + SAMPLE + ' (nothing was judged)'); process.exit(2); }
  const server = http.createServer((q, s) => {
    let u = decodeURIComponent(q.url.split('?')[0]);
    const f = u === '/__sample.rvt' ? SAMPLE : path.join(ROOT, path.normalize(u));
    if ((u !== '/__sample.rvt' && !f.startsWith(ROOT)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port, verdicts = [];
  for (const app of ['viewer', 'modeller']) {
    const r = await runApp(app, port), fails = [];
    r.lines.filter(l => /§RVT_PROGRESS|§RVT_OPEN_(FAIL|ROUTE|CONVERT)|§RVT_CACHE/.test(l)).forEach(l => console.log('  [' + app + '] ' + l.slice(0, 300)));
    if (r.lines.some(l => /§RVT_CACHE (built=)?hit/.test(l))) { console.log(`§W_RVT_PROGRESS_BAR_${app.toUpperCase()} verdict=INCONCLUSIVE reason=cache_hit (the reader did not run)`); verdicts.push('INCONCLUSIVE'); continue; }
    const texts = [...new Set(r.samples.map(s => s.text.replace(/ · \d+ s$/, '')))];
    const longStep = r.samples.filter(s => /recovering element records/.test(s.text) && /\d+ of \d+/.test(s.text));
    const widths = longStep.map(s => parseInt(s.w, 10)).filter(n => !isNaN(n));
    const done = r.lines.find(l => /§RVT_PROGRESS kind=tab stage=done/.test(l));
    const P = {
      P1_seen: r.samples.length, P2_texts: texts.length, P3_long_step_counted: longStep.length,
      P4_rising: widths.length >= 2 ? `${Math.min(...widths)}%→${Math.max(...widths)}%` : 'none', P5_hidden_after: r.hiddenAfter, P6_reader_done: !!done, P7_page_errors: r.errs.length
    };
    if (P.P1_seen < 5) fails.push('P1 bar seen ' + P.P1_seen + ' < 5 times');
    if (P.P2_texts < 3) fails.push('P2 ' + P.P2_texts + ' < 3 different texts');
    if (!P.P3_long_step_counted) fails.push('P3 the long step was never shown with a count');
    if (!(widths.length >= 2 && Math.max(...widths) > Math.min(...widths))) fails.push('P4 the fill did not rise within the long step');
    if (P.P5_hidden_after !== true) fails.push('P5 the bar stayed after the reader ended');
    if (!P.P6_reader_done) fails.push('P6 the reader did not finish');
    if (P.P7_page_errors) fails.push('P7 page errors ' + JSON.stringify(r.errs.slice(0, 2)));
    console.log(`§W_RVT_PROGRESS_BAR_${app.toUpperCase()} ${JSON.stringify(P)} secs=${r.secs.toFixed(0)}`);
    console.log(`  [${app}] texts: ${JSON.stringify(texts.slice(0, 12)).slice(0, 900)}`);
    console.log(`§W_RVT_PROGRESS_BAR_${app.toUpperCase()} verdict=${fails.length ? 'FAIL ' + fails.join('; ') : 'PASS'}`);
    verdicts.push(fails.length ? 'FAIL' : 'PASS');
  }
  const v = verdicts.includes('FAIL') ? 'FAIL' : verdicts.every(x => x === 'PASS') ? 'PASS' : 'INCONCLUSIVE';
  console.log(`§W_RVT_PROGRESS_BAR verdict=${v} apps=${verdicts.join(',')}${BREAK ? ' (RED control RVT_PROGRESS_BREAK=1: FAIL is the expected answer)' : ''}`);
  server.close(); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2);
})().catch(e => { console.log('§W_RVT_PROGRESS_BAR verdict=FAIL harness ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
