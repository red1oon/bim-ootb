// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — the shared first visit of the Beta row witnesses (bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS). Read the witness log after every run.
// A fresh browser profile, headless, software rendering only (no GPU): the front door, the red pill, "Buildings / IFC", by real mouse clicks.
// Site: env LIVE_URL ('1' = the public site) judges the released version; without it this tree is served locally (the building data still comes from where
// the front door's tile takes it). Env: LOG · LOAD_MS (default 900000) · PUPPETEER (module folder).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const puppeteer = require(process.env.PUPPETEER || path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer'));
const { liveBase, liveVersion } = require('../../witness_kit/live');
const ROOT = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.sql': 'text/plain' };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function start(name) {
  const LOG = process.env.LOG || path.join(os.tmpdir(), name + '.log'), LOAD_MS = +(process.env.LOAD_MS || 900000);
  fs.writeFileSync(LOG, '');
  const raw = (s) => fs.appendFileSync(LOG, s + '\n'), log = (s) => { console.log(s); raw(s); };
  let base = liveBase(), srv = null, site;
  if (base) { const v = await liveVersion(base, 'viewer'); log(v.line); site = { live: true, text: 'live cache=' + v.cache + ' commit=' + v.sha, versioned: v.ok }; }
  else {
    srv = http.createServer((q, r) => { let p = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])); if (p === '/') p = '/index.html';
      fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + srv.address().port + '/';
    let commit = '?'; try { commit = require('child_process').execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD']).toString().trim(); } catch (e) { /* not a checkout */ }
    site = { live: false, text: 'local commit=' + commit, versioned: true };
    log('§BETA_SITE live=NO ' + site.text);
  }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'beta-'));
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  const browser = await puppeteer.launch({ headless: true, userDataDir: profile, protocolTimeout: LOAD_MS, env,
    args: ['--no-sandbox', '--window-size=1300,860', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-crash-restore-bubble'] });
  const pageErrors = [];
  const watch = (page, tag) => { page.on('console', m => raw('[' + tag + '] ' + m.text())); page.on('pageerror', e => { pageErrors.push(e.message); raw('[' + tag + ' pageerror] ' + e.message); }); };
  const page = await browser.newPage(); watch(page, 'door'); await page.setViewport({ width: 1280, height: 800 });

  /** front door → red pill → Buildings / IFC, as a first-time visitor clicks it */
  async function openHub() {
    await page.goto(base + 'index.html', { waitUntil: 'load', timeout: 120000 });
    await page.waitForSelector('.hot.red', { visible: true, timeout: 60000 });
    await page.click('.hot.red');
    await page.waitForSelector('#por-gps', { visible: true, timeout: 60000 });
    await page.waitForFunction(() => document.getElementById('portal').classList.contains('ready'), { timeout: 60000 });
    await page.click('#por-gps');
    await page.waitForSelector('#hub.active #m-import-zone', { visible: true, timeout: 60000 });
    log('§BETA_DOOR front door → red pill → Buildings / IFC by clicks');
  }
  /** the Viewer window the next action on the front door opens */
  function nextViewer() {
    return new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error('no Viewer window opened')), LOAD_MS);
      page.once('popup', p => { clearTimeout(t); watch(p, 'viewer'); ok(p); });
    });
  }
  /** wait for the Viewer's own status line to say the model is DONE; returns that line */
  async function done(viewer) {
    const t0 = Date.now(); let said = '';
    for (;;) {
      if (!browser.connected || viewer.isClosed()) throw new Error('the browser went away before DONE; status "' + said + '"');
      const s = await viewer.evaluate(() => (window.APP && window.APP.status && window.APP.status.textContent) || '').catch(() => said);
      if (s !== said) { said = s; raw('§BETA_STATUS t=' + Math.round((Date.now() - t0) / 1000) + 's "' + s + '"'); }
      if (/^DONE — /.test(s)) { log('§BETA_LOADED seconds=' + Math.round((Date.now() - t0) / 1000)); return s; }
      if (Date.now() - t0 > LOAD_MS) throw new Error('not DONE after ' + LOAD_MS + ' ms; status "' + s + '"');
      await sleep(2000);
    }
  }
  async function end() { await browser.close().catch(() => {}); if (srv) { srv.closeAllConnections(); srv.close(); } fs.rmSync(profile, { recursive: true, force: true }); }
  return { ROOT, LOG, LOAD_MS, log, raw, site, base, page, pageErrors, openHub, nextViewer, done, end, sleep };
}
/** the one verdict line: PASS needs a judged population and, on the live site, a version that could be read */
function verdict(tag, b, res, extra) {
  const v = !res ? 'INCONCLUSIVE' : res.fail ? 'FAIL' : !b.site.versioned ? 'INCONCLUSIVE' : 'PASS';
  b.log('§' + tag + ' verdict=' + v + ' site=' + b.site.text + ' pageErrors=' + b.pageErrors.length + ' ' + extra);
  process.exitCode = v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2;
}
module.exports = { start, verdict };
