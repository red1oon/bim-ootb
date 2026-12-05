// ⚠ DO NOT REMOVE — WITNESS W-NL-SHEET (prompts/NLP_GUIDED_CATEGORIES.md §G18 (4) "the NL on a phone = a panel inside the app"). READ THE LOG after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: on a phone the NL could not be used beside the viewer (one tab at a time; a background tab is frozen, voice stops), and the viewer had no on-screen way into any NL.
//   The "Talk" entry must open the NL as a panel INSIDE the viewer on a phone (one same-site iframe, linked over the existing bim-nl port, answering from the viewer's own DB),
//   and must still open the NL tab on a desktop.
// RUN: node nl/tests/witness_nl_sheet.js   (env: PW=<playwright path> · BLD_DIR=<dir holding Duplex_extracted.db> · NL_SHEET_LOG=<file>)
//   Headless Chromium, software GL (the launch options of viewer/tests/witness_boot_fetch.js: no GPU), service workers blocked. Numbers are read from the pages; no screenshots.
//   The entry is run through its registry row (`window._mainPillActions` id 'talk' → fn), the same function the drawer row calls.
// CHECKS:
//   H1 phone: Talk opens exactly 1 iframe whose src ends nl/index.html?sheet=1, the panel is shown, its height >= 50 % of the viewport, and window.open was NOT called
//   H2 the NL in the frame links to the viewer: its status line says "linked to the viewer: <the viewer's building>" within 60 s
//   H3 "how many doors" typed in the frame's box answers the same number as an independent SQL count over the same DB file (node + sql.js, same class rule as the decoder: IfcDoor)
//   H4 close → panel hidden; reopen → still 1 iframe and the conversation length (Talk log rows) unchanged
//   H5 inside the frame: no horizontal overflow (scrollWidth <= clientWidth) and the box + Listen button lie inside the frame's viewport
//   H6 desktop (no phone emulation): Talk calls window.open(…nl/index.html, 'bim_nl') once and makes no iframe
//   MUT (red control) ?mut=newtab on the phone forces the desktop branch → the H1 judge must FAIL on it, else NOT-DETECTED → INCONCLUSIVE
// VERDICT: §W-NL-SHEET checks=6 fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE   (INCONCLUSIVE: the viewer never got ready, or the red control was not detected)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = process.env.NL_SHEET_LOG || path.join(__dirname, 'witness_nl_sheet.log');
const BLD_DIR = process.env.BLD_DIR || path.join(os.homedir(), 'bim-ootb', 'viewer', 'buildings');
const DB = 'Duplex_extracted.db', URL_PATH = '/viewer/viewer.html?db=buildings/' + DB;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block',
  userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };
const DESK = { viewport: { width: 1600, height: 1000 }, serviceWorkers: 'block' };
const LAUNCH = { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] };   // precise: performance.memory is bucketed and cached without it, so the §NL_SHEET heap lines would read flat
const out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {   // the worktree's files; /viewer/buildings/* falls back to BLD_DIR (building DBs are never in git)
  return new Promise(res => { const srv = http.createServer((req, rsp) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    let f = path.join(ROOT, p); if (p.startsWith('/viewer/buildings/') && !fs.existsSync(f)) f = path.join(BLD_DIR, p.slice('/viewer/buildings/'.length));
    fs.readFile(f, (e, buf) => { if (e) { rsp.writeHead(404); rsp.end('404 ' + p); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); rsp.end(buf); });
  }); srv.listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port })); });
}

async function independentDoors() {   // the truth, not the decoder: COUNT of IfcDoor rows in the same file
  const initSqlJs = require(path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js'));
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(path.join(BLD_DIR, DB)));
  const r = db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class = 'IfcDoor'"); db.close();
  return r[0].values[0][0];
}

async function openViewer(browser, profile, query) {
  const ctx = await browser.newContext(profile), page = await ctx.newPage(), logs = [], errs = [];
  await page.addInitScript(() => { window.__opens = []; window.open = function (u, n) { window.__opens.push([String(u), String(n)]); return null; }; });
  page.on('console', m => { const t = m.text(); if (/§NL_SHEET|§NL_PORT|§CAPS/.test(t)) logs.push(t); });
  page.on('pageerror', e => errs.push(String(e.message)));
  await page.goto(query, { waitUntil: 'domcontentloaded' });
  let ready = false;
  for (let i = 0; i < 1500 && !ready; i++) { await sleep(100);
    ready = await page.evaluate(() => !!(window.APP && window.APP.guidMap && Object.keys(window.APP.guidMap).length > 0 && window.APP.streaming === false && window._mainPillActions && window._mainPillActions.length > 0)).catch(() => false); }
  return { ctx, page, logs, errs, ready };
}
const runTalk = page => page.evaluate(() => { const a = (window._mainPillActions || []).find(x => x.id === 'talk'); if (!a) return 'no talk row'; a.fn(); return 'ran'; });
const sheetState = page => page.evaluate(() => { const fs = document.querySelectorAll('#nl-sheet-frame'), p = document.getElementById('nl-sheet');
  const r = p ? p.getBoundingClientRect() : null;
  return { frames: fs.length, src: fs[0] ? fs[0].getAttribute('src') : null, shown: !!p && getComputedStyle(p).display !== 'none', h: r ? Math.round(r.height) : 0, vh: innerHeight, opens: window.__opens.slice(), phone: !!(window._caps && window._caps.phone) }; });
const judgeH1 = st => st.frames === 1 && /nl\/index\.html\?sheet=1$/.test(st.src || '') && st.shown && st.h >= 0.5 * st.vh && st.opens.length === 0;

(async () => {
  const here = await serve(), origin = 'http://127.0.0.1:' + here.port, browser = await chromium.launch(LAUNCH);
  const res = {}; let red = 0, inconclusive = null;
  S('§W-NL-SHEET run: ' + DB + ', phone 390x844 touch + desktop 1600x1000, service workers blocked, software GL');
  const truth = await independentDoors(); S('§W-NL-SHEET truth IfcDoor COUNT(*) = ' + truth);

  // ── phone ──
  const P = await openViewer(browser, PHONE, origin + URL_PATH);
  S('§W-NL-SHEET phone ready=' + P.ready + ' ' + (P.logs.find(l => /§CAPS/.test(l)) || '§CAPS (not logged)'));
  if (!P.ready) inconclusive = 'the phone viewer never got ready';
  else {
    S('§W-NL-SHEET phone talk ' + await runTalk(P.page));
    await sleep(500);
    const st1 = await sheetState(P.page); res.H1 = judgeH1(st1);
    S((res.H1 ? 'PASS' : 'FAIL') + ' H1 phone: ' + JSON.stringify(st1));
    const fr = P.page.frames().find(f => /nl\/index\.html\?sheet=1/.test(f.url()));
    let status = '', bld = await P.page.evaluate(() => (window.APP && window.APP.activeBuilding) || null);
    for (let i = 0; i < 600 && fr; i++) { status = await fr.evaluate(() => (document.getElementById('status') || {}).textContent || '').catch(() => ''); if (/^linked to the viewer/.test(status)) break; await sleep(100); }
    res.H2 = !!fr && /^linked to the viewer: /.test(status) && !!bld && status.indexOf(bld) >= 0;
    S((res.H2 ? 'PASS' : 'FAIL') + ' H2 frame status ' + JSON.stringify(status) + ' · viewer building ' + JSON.stringify(bld));
    let ans = '';
    if (fr && res.H2) {
      for (let i = 0; i < 300; i++) { if (await fr.evaluate(() => !document.getElementById('oq').disabled)) break; await sleep(100); }
      await fr.fill('#oq', 'how many doors'); await fr.press('#oq', 'Enter');
      for (let i = 0; i < 300; i++) { ans = await fr.evaluate(() => document.getElementById('oneAns').textContent || ''); if (ans) break; await sleep(100); }
    }
    const n = (/\b(\d[\d,]*)\b/.exec(ans) || [])[1];
    res.H3 = n != null && +n.replace(/,/g, '') === truth;
    S((res.H3 ? 'PASS' : 'FAIL') + ' H3 answer in the frame ' + JSON.stringify(ans) + ' · first number ' + n + ' · truth ' + truth);
    const rows0 = fr ? await fr.evaluate(() => document.getElementById('log').children.length) : -1;
    await P.page.click('#nl-sheet-close'); await sleep(300);
    const stC = await sheetState(P.page);
    await runTalk(P.page); await sleep(300);
    const stR = await sheetState(P.page), rows1 = fr ? await fr.evaluate(() => document.getElementById('log').children.length) : -2;
    res.H4 = !stC.shown && stR.shown && stR.frames === 1 && rows0 > 0 && rows1 === rows0;
    S((res.H4 ? 'PASS' : 'FAIL') + ' H4 closed shown=' + stC.shown + ' · reopened shown=' + stR.shown + ' frames=' + stR.frames + ' · log rows ' + rows0 + ' → ' + rows1 + ' · ' + JSON.stringify(P.logs.filter(l => /§NL_SHEET/.test(l))));
    const lay = fr ? await fr.evaluate(() => { const de = document.documentElement, W = innerWidth, H = innerHeight, inV = id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= W + 0.5 && r.bottom <= H + 0.5; };
      return { sw: de.scrollWidth, cw: de.clientWidth, W, H, box: inV('oq'), listen: inV('oneMic'), sheet: document.body.classList.contains('sheet') }; }) : null;
    res.H5 = !!lay && lay.sw <= lay.cw && lay.box === true && lay.listen === true && lay.sheet;
    S((res.H5 ? 'PASS' : 'FAIL') + ' H5 frame layout ' + JSON.stringify(lay));
  }
  if (P.ready) { await sleep(3500); S('§W-NL-SHEET phone §NL_SHEET lines (information, the frame\'s heap cost): ' + JSON.stringify(P.logs.filter(l => /§NL_SHEET/.test(l)))); }
  if (P.errs.length) S('§W-NL-SHEET phone page errors (information): ' + JSON.stringify(P.errs.slice(0, 5)));
  await P.ctx.close();

  // ── red control: ?mut=newtab on the phone ──
  const M = await openViewer(browser, PHONE, origin + URL_PATH + '&mut=newtab');
  if (M.ready) { await runTalk(M.page); await sleep(300); const stM = await sheetState(M.page); const det = !judgeH1(stM); if (det) red++;
    S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT ?mut=newtab: H1 judge ' + (det ? 'FAILS as it must' : 'passed a new-tab Talk') + ' ' + JSON.stringify(stM)); }
  else S('NOT-DETECTED MUT: the mutant viewer never got ready');
  await M.ctx.close();

  // ── desktop ──
  const Dk = await openViewer(browser, DESK, origin + URL_PATH);
  if (!Dk.ready) inconclusive = inconclusive || 'the desktop viewer never got ready';
  else { await runTalk(Dk.page); await sleep(300); const stD = await sheetState(Dk.page);
    res.H6 = !stD.phone && stD.frames === 0 && stD.opens.length === 1 && /\.\.\/nl\/index\.html$/.test(stD.opens[0][0]) && stD.opens[0][1] === 'bim_nl';
    S((res.H6 ? 'PASS' : 'FAIL') + ' H6 desktop: ' + JSON.stringify(stD)); }
  await Dk.ctx.close(); await browser.close(); here.srv.close();

  const ks = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'], fail = ks.filter(k => res[k] !== true).length;
  if (!inconclusive && red < 1) inconclusive = 'the red control was not detected';
  const v = inconclusive ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-SHEET checks=6 fail=' + fail + ' red=' + red + '/1 verdict=' + v + (inconclusive ? ' (' + inconclusive + ')' : ''));
  fs.writeFileSync(LOG, out.join('\n') + '\n');
  process.exitCode = v === 'PASS' ? 0 : 1;
})().catch(e => { S('§W-NL-SHEET ERROR ' + (e && e.stack || e)); try { fs.writeFileSync(LOG, out.join('\n') + '\n'); } catch (x) { /* log write failed */ } process.exitCode = 1; });
