#!/usr/bin/env node
// PROVES: modeller/modeller.html the page says when a new version took over
/**
 * # ⚠ DO NOT REMOVE — W-MODELLER-SW-UPDATE (bim-compiler prompts/GLASSBOWL_SWUPDATE.md §MODELLER, 2026-12-30). Read the log after every run.
 * ISSUE it proves or disproves: a Modeller tab was never told of a release (owner: "does Modeller updates itself in the browser?"), and the first load after one ran the new page with
 * the old stored scripts. The shape of viewer/tests/witness_sw_resume.js: a fresh browser profile and this script's OWN static server over the checkout, so it can serve a new build
 * of modeller/sw.js mid-run (its CACHE_VERSION changed, as a release changes it).
 *   U1 a first visit: the worker takes the page over for the first time; the page says first-claim and shows no toast
 *   U2 the page reloaded once (now under a worker), a new build served, the tab hidden and shown, NO navigation: the update check runs, the toast appears, the page did not reload
 *   U3 a wall is drawn, then the toast is tapped: ONE reload, the page is under the new version, no toast on it, and the wall is there (the saved log is restored as on any load)
 *   U4 another new build served, then a plain reload (the first load after a release): the toast appears on that load, and the page does not reload by itself
 * INCONCLUSIVE: the page never came under a worker, or the tab's hide and show never reached the page.
 * USE: node modeller/tests/witness_sw_update.js [ROOT]   (ROOT = a bim-ootb checkout with modeller/sw.js written: node scripts/gen_manifest.js --sw). RED control: ROOT = a checkout of main before the change.
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), T = '§MODELLER-SW-UPDATE-W ';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.data': 'application/octet-stream' };
let build = 1, pass = 0, fail = 0, inc = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (build > 1 && u === '/modeller/sw.js') buf = Buffer.from(String(buf).replace(/(CACHE_VERSION\s*=\s*')([^']*)(')/, (m, a, v, c) => a + v + '-w' + build + c));   // a release: the version moves
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(buf);
  });
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  if (!fs.existsSync(path.join(ROOT, 'modeller', 'sw.js'))) { console.log(T + 'RESULT pass=0 fail=0 inconclusive=1 verdict=INCONCLUSIVE (no modeller/sw.js under ' + ROOT + ': run node scripts/gen_manifest.js --sw)'); process.exit(2); }
  const V1 = (String(fs.readFileSync(path.join(ROOT, 'modeller', 'sw.js'))).match(/CACHE_VERSION\s*=\s*'([^']*)'/) || [])[1];
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;
  const b = await puppeteer.launch({ headless: 'new', userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wmswu-')), protocolTimeout: 300000, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let why = '';
  try {
    const p = await b.newPage(); await p.setViewport({ width: 1280, height: 860 });
    const lines = []; let navs = 0; p.on('console', m => { const t = m.text(); if (/^§SW_|^§SWUPDATE|^§BUILD_VERSION/.test(t)) { lines.push(t); console.log(T + 'page: ' + t.slice(0, 200)); } });
    p.on('framenavigated', f => { if (f === p.mainFrame()) navs++; });
    const has = (re, from) => lines.slice(from || 0).some(l => re.test(l)), toast = () => p.evaluate(() => { const e = document.getElementById('swUpdateToast'); return e ? e.textContent : null; }).catch(() => null);
    const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(500); } return false; };
    const url = 'http://localhost:' + PORT + '/modeller/modeller.html';

    // U1 a first visit
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
    const claimed = await waitFor(() => p.evaluate(() => !!navigator.serviceWorker.controller), 120000); await sleep(1500);
    if (!claimed) { inc++; why = 'the page never came under a worker'; throw new Error(why); }
    chk('U1 a first visit: taken over for the first time, said as first-claim, no toast', has(/^§SWUPDATE_TOAST skip reason=first-claim/) && !(await toast()) && has(/^§BUILD_VERSION \(no active controller yet/), 'first-claim line=' + has(/^§SWUPDATE_TOAST skip reason=first-claim/) + ' toast=' + JSON.stringify(await toast()) + ' version line=' + JSON.stringify(lines.find(l => /^§BUILD_VERSION/.test(l)) || null));

    // U2 under a worker; a new build; the tab hidden and shown
    await p.reload({ waitUntil: 'domcontentloaded', timeout: 180000 }); await waitFor(() => Promise.resolve(has(/^§BUILD_VERSION .*sw-controlled/)), 30000); await sleep(3000);
    const v1line = lines.filter(l => /^§BUILD_VERSION .*sw-controlled/.test(l)).pop() || '';
    await p.evaluate(() => { window.__mark = 1; window.__vis = []; document.addEventListener('visibilitychange', () => window.__vis.push(document.visibilityState)); });
    let m = lines.length, n0 = navs; build = 2;
    const p2 = await b.newPage(); await p2.bringToFront(); await sleep(1500); await p.bringToFront();
    const t2 = await waitFor(async () => !!(await toast()), 60000), st = await p.evaluate(() => ({ mark: window.__mark || 0, vis: (window.__vis || []).join(',') })).catch(() => ({ mark: 0, vis: '' }));
    if (!/visible/.test(st.vis) && st.mark === 1) { inc++; why = 'the hide and show never reached the page'; throw new Error(why); }
    chk('U2 a new build while the tab was away: the update check ran, the toast is shown, the page did not reload', t2 && has(/^§SW_UPDATE_CHECK why=visible/, m) && has(/^§SWUPDATE_TOAST controllerchange/, m) && st.mark === 1 && navs === n0 && /Update ready/.test(await toast() || ''),
      'toast=' + JSON.stringify(await toast()) + ' check line=' + has(/^§SW_UPDATE_CHECK why=visible/, m) + ' controllerchange line=' + has(/^§SWUPDATE_TOAST controllerchange/, m) + ' same page=' + (st.mark === 1) + ' navigations=' + (navs - n0) + ' visibility=[' + st.vis + '] loaded under ' + JSON.stringify(v1line.slice(15, 60)));

    // U3 a wall drawn, the toast tapped: one reload, the new version, the wall still there
    const drew = await p.evaluate(async () => { try { const O = window.Bonsai && window.Bonsai.oplog; if (!O) return { err: 'no op-log' }; await window.Bonsai.wallGeom(); const r = await O.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[0, 0], [4, 0]] }, thickness: 0.2, height: 2.5, base: { z: 0 }, ifc_class: 'IfcWall' } }]); return { ids: r && r.ids, n: O._geomOps().slice(0, O.cursor).filter(o => o.op_type === 'GEOM_WALL').length }; } catch (e) { return { err: String(e && e.message || e) }; } });
    await sleep(2500); m = lines.length; n0 = navs;
    if (t2) { await p.click('#swUpdateToast'); await waitFor(() => Promise.resolve(has(/^§BUILD_VERSION .*sw-controlled/, m)), 60000); await sleep(6000); }
    const v2line = lines.slice(m).filter(l => /^§BUILD_VERSION/.test(l)).pop() || '', walls = await p.evaluate(() => { const O = window.Bonsai && window.Bonsai.oplog; return O ? O._geomOps().slice(0, O.cursor).filter(o => o.op_type === 'GEOM_WALL').length : -1; }).catch(() => -1);
    chk('U3 a tap reloads once, and the page is then under the new version with no toast', t2 && navs - n0 === 1 && v2line.indexOf(V1 + '-w2') >= 0 && !(await toast()) && has(/^§SWUPDATE_TOAST tapped/, m), 'navigations=' + (navs - n0) + ' version line=' + JSON.stringify(v2line.slice(0, 70)) + ' want ' + V1 + '-w2 toast=' + JSON.stringify(await toast()));
    chk('U3 the wall drawn before the tap is there after that reload', t2 && navs - n0 === 1 && drew && drew.n === 1 && walls === 1, 'drawn=' + JSON.stringify(drew) + ' reloads=' + (navs - n0) + ' walls after=' + walls);

    // U4 the first load after a release: a new build, then a plain reload
    build = 3; m = lines.length; await p.reload({ waitUntil: 'domcontentloaded', timeout: 180000 }); await p.evaluate(() => { window.__mark = 2; }); n0 = navs;
    const t4 = await waitFor(async () => !!(await toast()), 60000), mk = await p.evaluate(() => window.__mark || 0).catch(() => 0), under = lines.slice(m).filter(l => /^§BUILD_VERSION/.test(l)).pop() || '';
    chk('U4 the first load after a release says so on that load, and does not reload by itself', t4 && has(/^§SWUPDATE_TOAST controllerchange/, m) && mk === 2 && navs === n0 && under.indexOf(V1 + '-w2') >= 0, 'toast=' + JSON.stringify(await toast()) + ' that load ran under ' + JSON.stringify(under.slice(15, 60)) + ' (the old one) same page=' + (mk === 2) + ' navigations after it=' + (navs - n0));
  } catch (e) { if (!why) { fail++; console.log(T + 'FAIL ERROR | ' + String(e && e.stack || e).slice(0, 600).replace(/\n/g, ' ')); } else console.log(T + 'INCONCLUSIVE ' + why); }
  finally { await b.close().catch(() => {}); server.close(); }
  const v = fail ? 'FAIL' : inc ? 'INCONCLUSIVE' : pass ? 'PASS' : 'INCONCLUSIVE';
  console.log(T + 'RESULT pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' root=' + ROOT + ' verdict=' + v);
  process.exit(fail ? 1 : inc ? 2 : 0);
})().catch(e => { console.log(T + 'RESULT pass=0 fail=1 inconclusive=0 verdict=FAIL ' + String(e && e.message || e)); process.exit(1); });
