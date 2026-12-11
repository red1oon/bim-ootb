#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-SW-RESUME (bim-compiler prompts/GLASSBOWL_SWUPDATE.md §SW_RESUME_CHECK, 2026-12-12)
// ISSUE it proves or disproves: "desktop gets auto updated … but mobile doesn't" (owner) — the browser checks sw.js only on a
// navigation, and a phone resumes a backgrounded tab without one, so a new build is never seen and the update toast never shows.
// Pixel 5 emulation, fresh profile, this script's OWN static server over ROOT (so it can change sw.js mid-run):
//   1 load viewer/viewer.html, wait for the service worker, reload once → the page is SW-controlled (toast needs a prior controller)
//   2 the server starts serving sw.js with one extra byte (a new build, as a deploy would)
//   3 the tab is hidden and shown again (another tab brought to front, then this one) — NO reload, NO navigation
//   PASS  within 30 s: §SW_UPDATE_CHECK why=visible, §SWUPDATE_TOAST controllerchange, and the toast element present; no reload.
//   WRONG no toast within 30 s (= the issue; expected on a build without §SW_RESUME_CHECK), or the page reloaded by itself.
//   INCONCLUSIVE  the page never became SW-controlled in step 1, or the visibility change never reached the page.
// USE: node viewer/tests/witness_sw_resume.js ROOT LOGFILE [PORT]     (ROOT = a bim-ootb checkout). Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const [ROOT, LOG, PORT = '8690'] = process.argv.slice(2);
if (!ROOT || !LOG) { console.log('USE: ROOT LOGFILE [PORT]'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.sql': 'text/plain' };
let newBuild = false;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u);
  if (!f.startsWith(path.resolve(ROOT))) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (newBuild && u === '/viewer/sw.js') buf = Buffer.concat([buf, Buffer.from('\n// W-SW-RESUME new build\n')]);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(buf);
  });
});
(async () => {
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  await new Promise(r => server.listen(+PORT, '127.0.0.1', r));
  const out = fs.createWriteStream(LOG), log = (s) => { out.write(s + '\n'); };
  const lines = [];
  const b = await puppeteer.launch({ headless: 'new', userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wswr-')),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
  let v = 'INCONCLUSIVE', why = '';
  try {
    const p = await b.newPage(); await p.emulate(puppeteer.KnownDevices['Pixel 5']);
    p.on('console', m => { const t = m.text(); if (/§SW_|§SWUPDATE|§BUILD_VERSION/.test(t)) { lines.push(t); log(t.slice(0, 240)); } });
    const url = `http://localhost:${PORT}/viewer/viewer.html`;
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
    await p.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
    const controlled = await p.evaluate(() => !!navigator.serviceWorker.controller);
    log('§W_SWR step1 controlled=' + controlled);
    if (!controlled) { why = 'not SW-controlled after reload'; throw new Error(why); }
    await new Promise(r => setTimeout(r, 3000));
    await p.evaluate(() => { window.__wswrMark = 1; window.__wswrVis = []; document.addEventListener('visibilitychange', () => window.__wswrVis.push(document.visibilityState)); });
    newBuild = true; log('§W_SWR step2 server now serves a new sw.js');
    const p2 = await b.newPage(); await p2.bringToFront(); await new Promise(r => setTimeout(r, 1500));
    await p.bringToFront(); log('§W_SWR step3 tab hidden + shown');
    let toast = false, t0 = Date.now();
    while (Date.now() - t0 < 30000 && !toast) { await new Promise(r => setTimeout(r, 1000)); toast = await p.evaluate(() => !!document.getElementById('swUpdateToast')).catch(() => false); }
    const st = await p.evaluate(() => ({ mark: window.__wswrMark || 0, vis: (window.__wswrVis || []).join(',') })).catch(() => ({ mark: 0, vis: '' }));
    const check = lines.some(l => /§SW_UPDATE_CHECK why=visible/.test(l)), cc = lines.some(l => /§SWUPDATE_TOAST controllerchange/.test(l));
    log(`§W_SWR result visEvents=[${st.vis}] stillSamePage=${st.mark === 1} checkLine=${check} controllerchange=${cc} toast=${toast} secs=${((Date.now() - t0) / 1000).toFixed(0)}`);
    if (st.mark !== 1) { v = 'WRONG'; why = 'the page reloaded by itself'; }
    else if (!/visible/.test(st.vis)) { v = 'INCONCLUSIVE'; why = 'no visibilitychange reached the page'; }
    else if (toast && cc && check) v = 'PASS';
    else { v = 'WRONG'; why = 'no update toast within 30 s of the resume (check=' + check + ' controllerchange=' + cc + ')'; }
  } catch (e) { if (!why) why = e.message; } finally { await b.close(); server.close(); }
  log(`§W_SW_RESUME_VERDICT ${v}` + (why ? ' reason=' + why : ''));
  console.log(`§W_SW_RESUME_VERDICT ${v}` + (why ? ' reason=' + why : ''));
  await new Promise(r => out.end(r));
  process.exit(v === 'PASS' ? 0 : v === 'WRONG' ? 1 : 2);
})().catch(e => { console.error(e); process.exit(2); });
