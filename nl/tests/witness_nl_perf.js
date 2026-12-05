// ⚠ DO NOT REMOVE — WITNESS W-NL-PERF (prompts/NLP_GUIDED_CATEGORIES.md §G18 (6) "the phone panel runs smoothly"). READ THE LOG after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the Talk panel must not make the viewer stutter on a phone. As first built (G18 (5)) the pill's waveform loop ran every frame even when nothing
//   was heard, and linking grew the tree with ~215 queries on the viewer's main thread, never timed. This witness measures, on the larger served model with the CPU slowed 4x:
//   P1 pill idle for 2 s → the waveform loop ran 0 frames
//   P2 pill listening for 3 s (stub voice with a moving level) → the VIEWER page's frame interval p95 <= 34 ms (>= 30 fps) and the waveform loop ran on >= 60 % of those frames
//   P3 REPORTED, not gated (no real phone measured yet): long tasks (> 50 ms) in the viewer and in the frame for open+link+tree, the first answer, collapse, expand; §NL_TAB tree ms/queries; heap
//   MUT (red control) ?mut=waveidle in the frame keeps the loop running when idle → the P1 judge must FAIL on it, else NOT-DETECTED → INCONCLUSIVE
// RUN: node nl/tests/witness_nl_perf.js   (env: PW=<playwright path> · BLD_DIR=<dir holding the building DB> · NL_PERF_DB=<file name> · NL_PERF_LOG=<file>)
//   Headless Chromium, software GL (no GPU), service workers blocked, --enable-precise-memory-info. CPU throttling (DevTools Emulation.setCPUThrottlingRate 4) is applied AFTER the viewer
//   is ready: loading the model is not what is measured here, the panel is.
// VERDICT: §W-NL-PERF checks=2 fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = process.env.NL_PERF_LOG || path.join(__dirname, 'witness_nl_perf.log');
const BLD_DIR = process.env.BLD_DIR || path.join(os.homedir(), 'bim-ootb', 'viewer', 'buildings');
const DB = process.env.NL_PERF_DB || 'HHS_Office_Federated_extracted.db', URL_PATH = '/viewer/viewer.html?db=buildings/' + DB;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block',
  userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };
const LAUNCH = { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] };
const out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LT_INIT = () => { window.__lt = []; try { new PerformanceObserver(l => { l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)])); }).observe({ type: 'longtask', buffered: true }); } catch (e) { window.__lt = null; } };

function serve() {
  return new Promise(res => { const srv = http.createServer((req, rsp) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    let f = path.join(ROOT, p); if (p.startsWith('/viewer/buildings/') && !fs.existsSync(f)) f = path.join(BLD_DIR, p.slice('/viewer/buildings/'.length));
    fs.readFile(f, (e, buf) => { if (e) { rsp.writeHead(404); rsp.end('404 ' + p); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); rsp.end(buf); });
  }); srv.listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port })); });
}
const frameOf = page => page.frames().find(f => /nl\/index\.html\?sheet=1/.test(f.url()));
async function ltSince(fr, t) { return (await fr.evaluate(t0 => (window.__lt || []).filter(x => x[0] >= t0), t).catch(() => null)) || []; }
const sum = a => a.reduce((s, x) => s + x[1], 0), max = a => a.reduce((m, x) => Math.max(m, x[1]), 0);
const ltText = a => 'n=' + a.length + ' longest=' + max(a) + 'ms total=' + sum(a) + 'ms';

async function run(browser, origin, mut) {
  const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), logs = [];
  await page.addInitScript(LT_INIT);
  page.on('console', m => { const t = m.text(); if (/§NL_TAB tree|§NL_SHEET/.test(t)) logs.push(t); });
  await page.goto(origin + URL_PATH, { waitUntil: 'domcontentloaded' });
  let ready = false;
  for (let i = 0; i < 3000 && !ready; i++) { await sleep(100);
    ready = await page.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false && window._mainPillActions && window._mainPillActions.length > 0)).catch(() => false); }
  if (!ready) { await ctx.close(); return { ready: false }; }
  const els = await page.evaluate(() => Object.keys(APP.guidMap).length);
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const r = { ready: true, els, logs };
  // open + link + tree
  const t0 = await page.evaluate(() => performance.now());
  await page.evaluate(() => window._mainPillActions.find(a => a.id === 'talk').fn());
  let fr = null; for (let i = 0; i < 600 && !(fr = frameOf(page)); i++) await sleep(100);
  if (mut) { await page.evaluate(m => { const f = document.getElementById('nl-sheet-frame'); f.src = f.getAttribute('src') + '&mut=' + m; }, mut); await sleep(1000); fr = page.frames().find(f => new RegExp('mut=' + mut).test(f.url())); }
  let linked = false; for (let i = 0; i < 1800 && fr; i++) { linked = await fr.evaluate(() => /^linked/.test((document.getElementById('status') || {}).textContent || '')).catch(() => false); if (linked && logs.some(l => /§NL_TAB tree nodes=/.test(l))) break; await sleep(100); }
  r.linked = linked; r.tree = logs.filter(l => /§NL_TAB tree nodes=/.test(l)).pop() || 'NONE';
  r.openLt = { viewer: await ltSince(page, t0), frame: await ltSince(fr, 0) };
  // first answer
  if (!mut && linked) {
    for (let i = 0; i < 300; i++) { if (await fr.evaluate(() => !document.getElementById('oq').disabled)) break; await sleep(100); }
    const ta = await page.evaluate(() => performance.now()), tf = await fr.evaluate(() => performance.now());
    await fr.fill('#oq', 'how many doors'); await fr.press('#oq', 'Enter');
    let ans = ''; for (let i = 0; i < 600; i++) { ans = await fr.evaluate(() => document.getElementById('oneAns').textContent || ''); if (/doors/.test(ans) && /\d/.test(ans)) break; await sleep(100); }
    await sleep(500); r.answer = ans; r.ansLt = { viewer: await ltSince(page, ta), frame: await ltSince(fr, tf) };
  }
  // collapse (a real drag on the handle)
  const tc = await page.evaluate(() => performance.now()), tcf = await fr.evaluate(() => performance.now());
  const hb = await (await fr.$('#sheetHandle')).boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2 + 120, { steps: 6 }); await page.mouse.up();
  await sleep(800); r.colLt = { viewer: await ltSince(page, tc), frame: await ltSince(fr, tcf) };
  // P1: idle pill
  await fr.evaluate(() => { window.__nlWaveFrames = 0; }); await sleep(2000); r.idleFrames = await fr.evaluate(() => window.__nlWaveFrames);
  if (!mut) {
    // P2: listening — stub voice; the tap is the real pill tap
    await fr.evaluate(() => { const v = window.__nlVoice; window.__ph = 'idle'; v.state = () => ({ phase: window.__ph }); v.level = () => 0.2 + 0.6 * Math.abs(Math.sin(performance.now() / 97));
      v.start = () => { window.__ph = 'listening'; window.dispatchEvent(new CustomEvent('nlvoice', { detail: { kind: 'listening' } })); return Promise.resolve(true); };
      v.stop = () => { window.__ph = 'idle'; window.dispatchEvent(new CustomEvent('nlvoice', { detail: { kind: 'stopped' } })); }; });
    const pb = await (await fr.$('#talkPill')).boundingBox(); await page.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2); await sleep(300);
    await fr.evaluate(() => { window.__nlWaveFrames = 0; });
    const iv = await page.evaluate(() => new Promise(res => { const ts = []; const t0 = performance.now(); (function f(t) { ts.push(t); if (t - t0 < 3000) requestAnimationFrame(f); else res(ts); })(t0); }));
    const wf = await fr.evaluate(() => window.__nlWaveFrames);
    const d = []; for (let i = 1; i < iv.length; i++) d.push(iv[i] - iv[i - 1]); d.sort((a, b) => a - b);
    r.p95 = d.length ? Math.round(d[Math.floor(0.95 * (d.length - 1))] * 10) / 10 : null; r.vFrames = iv.length - 1; r.wFrames = wf;
    await page.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2); await sleep(300);   // stop listening
    // expand
    const te = await page.evaluate(() => performance.now()), tef = await fr.evaluate(() => performance.now());
    await page.evaluate(() => window._mainPillActions.find(a => a.id === 'talk').fn()); await sleep(1200);
    r.expLt = { viewer: await ltSince(page, te), frame: await ltSince(fr, tef) };
    // baseline: ONE viewer redraw with nothing else (the cost of any view change on this machine's software GL) — to attribute the collapse / expand long tasks
    const tb = await page.evaluate(() => performance.now()); await page.evaluate(() => { APP.markDirty(); }); await sleep(1000); r.redrawLt = await ltSince(page, tb);
    const tv = await page.evaluate(() => performance.now()); await page.evaluate(() => { const c = APP.camera; c.setViewOffset(innerWidth, innerHeight, 0, 100, innerWidth, innerHeight); c.updateProjectionMatrix(); APP.markDirty(); }); await sleep(1000);
    r.offsetLt = await ltSince(page, tv); await page.evaluate(() => { const c = APP.camera; c.clearViewOffset(); c.updateProjectionMatrix(); APP.markDirty(); }); await sleep(800);
    r.heap = { viewer: await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null), frame: await fr.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null) };
  }
  await ctx.close(); return r;
}

(async () => {
  const here = await serve(), origin = 'http://127.0.0.1:' + here.port, browser = await chromium.launch(LAUNCH);
  S('§W-NL-PERF run: ' + DB + ', phone 390x844, CPU x4 after ready, software GL, service workers blocked');
  const R = await run(browser, origin, null); let inconclusive = null, red = 0; const res = {};
  if (!R.ready) inconclusive = 'the viewer never got ready';
  else {
    S('§W-NL-PERF model elements=' + R.els + ' linked=' + R.linked + ' · ' + R.tree);
    S('§W-NL-PERF P3 open+link+tree: viewer ' + ltText(R.openLt.viewer) + ' · frame ' + ltText(R.openLt.frame));
    S('§W-NL-PERF P3 first answer ' + JSON.stringify(R.answer) + ': viewer ' + ltText(R.ansLt.viewer) + ' · frame ' + ltText(R.ansLt.frame));
    S('§W-NL-PERF P3 collapse: viewer ' + ltText(R.colLt.viewer) + ' · frame ' + ltText(R.colLt.frame));
    S('§W-NL-PERF P3 expand: viewer ' + ltText(R.expLt.viewer) + ' · frame ' + ltText(R.expLt.frame));
    S('§W-NL-PERF P3 baseline, ONE viewer redraw alone: ' + ltText(R.redrawLt) + ' · a view offset + redraw alone: ' + ltText(R.offsetLt) + ' (software GL: the redraw of the model, which a phone does on its GPU)');
    S('§W-NL-PERF P3 heap MB: ' + JSON.stringify(R.heap) + ' · ' + JSON.stringify(R.logs.filter(l => /§NL_SHEET (open|loaded)/.test(l)).slice(0, 3)));
    res.P1 = R.idleFrames === 0;
    S((res.P1 ? 'PASS' : 'FAIL') + ' P1 pill idle 2 s: waveform loop frames = ' + R.idleFrames);
    res.P2 = R.p95 != null && R.p95 <= 34 && R.vFrames > 0 && R.wFrames >= 0.6 * R.vFrames;
    S((res.P2 ? 'PASS' : 'FAIL') + ' P2 listening 3 s: viewer frame interval p95 = ' + R.p95 + ' ms over ' + R.vFrames + ' frames · waveform loop frames = ' + R.wFrames);
  }
  const M = await run(browser, origin, 'waveidle');
  if (M.ready) { const det = M.idleFrames > 0; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT ?mut=waveidle: idle loop frames = ' + M.idleFrames + (det ? ' → P1 FAILS as it must' : ' → P1 would pass')); }
  else S('NOT-DETECTED MUT: the viewer never got ready');
  await browser.close(); here.srv.close();
  const fail = ['P1', 'P2'].filter(k => res[k] !== true).length;
  if (!inconclusive && red < 1) inconclusive = 'the red control was not detected';
  const v = inconclusive ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-PERF checks=2 fail=' + fail + ' red=' + red + '/1 verdict=' + v + (inconclusive ? ' (' + inconclusive + ')' : ''));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1;
})().catch(e => { S('§W-NL-PERF ERROR ' + (e && e.stack || e)); try { fs.writeFileSync(LOG, out.join('\n') + '\n'); } catch (x) { /* log write failed */ } process.exitCode = 1; });
