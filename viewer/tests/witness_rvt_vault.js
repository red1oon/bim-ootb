// ⚠ DO NOT REMOVE — Scope guard
// W-RVT-VAULT — bim-compiler prompts/MODELLER_MASTER.md §RVT-VAULT-HELPER. Read the § log after every run; the exit code is not evidence.
//
// THE ISSUES THIS TEST EXPOSES (each phase can fail on its own):
//   H  the helper is closed to everyone but the Viewer: a foreign Origin and no Origin get 403 and their body is never read; any other
//      path gets 404; /v1/hello answers the Viewer's origin.
//   T  the size tiers hold with NO helper running: ≤ 100 MB .rvt opens in the tab with no dialog; 100 MB–browser limit shows the Vault dialog
//      WITH "Continue in browser" and WITHOUT the limit line; above the limit the dialog shows the owner's line "Definitely cannot hide in
//      vault. Install local instrument." and NO browser option; an .ifc of 100–900 MB shows the dialog with Continue.
//   I  Install then carry on: from the dialog, "Install local instrument" → the helper is started (as the user would) → the page notices it
//      by itself and converts through it, without the file being picked again (§RVT_OPEN_ROUTE via=helper reason=installed).
//   B  the big file the tab cannot read opens through a running helper: no dialog (via=helper reason=running), IFC equal to the native
//      reader's, the existing import finishes, the DB holds the elements, the YELLOW line shows after the reload; tab and helper peak RSS.
// Private inputs by env, never committed; the log is written outside the repo. Missing inputs make their phase INCONCLUSIVE, never PASS.
// Run:  VAULT_BIN=… RVT_SMALL=… RVT_MID=… RVT_BIG=… NATIVE_BIG_IFC=… [IFC_MID=…] timeout 2400 node viewer/tests/witness_rvt_vault.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..');
const E = process.env, LOG = E.RVT_LOG || path.join(require('os').homedir(), '.cache/rvt_bridge/runs/witness_rvt_vault.log');
const out = []; const log = s => { out.push(s); console.log(s); fs.writeFileSync(LOG, out.join('\n') + '\n'); };
const LINE = 'Definitely cannot hide in vault. Install local instrument.';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const histOf = t => { const h = {}; for (const m of t.matchAll(/^#\d+\s*=\s*(IFC[A-Z0-9]+)\(/gm)) h[m[1]] = (h[m[1]] || 0) + 1; return h; };
const rss = pid => { try { return Math.round(+(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, 'utf8')) || [0, 0])[1] / 1024); } catch { return 0; } };
function tabRss(tag) {
  let root = 0, best = 0; const all = fs.readdirSync('/proc').filter(d => /^\d+$/.test(d));
  for (const d of all) { try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (c.includes(tag) && !c.includes('--type=')) { root = +d; break; } } catch { /* gone */ } }
  for (const d of all) {
    try {
      if (!fs.readFileSync(`/proc/${d}/cmdline`, 'utf8').includes('--type=renderer')) continue;
      let p = +d; for (let i = 0; i < 6 && p > 1; i++) { p = +(/PPid:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')) || [])[1]; if (p === root) { best = Math.max(best, rss(d)); break; } }
    } catch { /* gone */ }
  }
  return best;
}
let helper = null;
function startHelper() {
  helper = cp.spawn(E.VAULT_BIN, [], { stdio: ['ignore', 'pipe', 'pipe'] });
  helper.lines = []; helper.stdout.on('data', b => helper.lines.push(...String(b).split('\n').filter(Boolean)));
  return new Promise(r => { const t = setInterval(() => { if (helper.lines.some(l => l.includes('§VAULT_LISTEN'))) { clearInterval(t); r(); } }, 100); });
}
function stopHelper() { if (helper) { helper.kill(); helper = null; } }
function req(method, p, origin) {
  return new Promise(r => {
    const q = http.request({ host: '127.0.0.1', port: 47800, method, path: p, headers: origin ? { Origin: origin } : {} }, s => { let b = ''; s.on('data', d => { b += d; }); s.on('end', () => r({ code: s.statusCode, body: b })); });
    q.on('error', e => r({ code: 0, body: String(e) })); q.end();
  });
}

let PORT;
async function open(name, file, opts) {
  const tag = '--rvt-vault-witness=' + process.pid + '-' + name;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader', tag] });
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; } catch (e) { /* input fallback */ } window.open = function () { console.log('§W_VAULT_WINDOW_OPEN'); return null; }; });
  await ctx.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);   // §RVT-AFFIRM: these witnesses test the open, not the box (W-RVT-AFFIRM does)
  const page = await ctx.newPage(); const lines = []; let peak = 0, hpeak = 0;
  const timer = setInterval(() => { peak = Math.max(peak, tabRss(tag)); if (helper) hpeak = Math.max(hpeak, rss(helper.pid)); }, 300);
  page.on('console', m => { const t = m.text(); if (t.includes('§')) lines.push(t); });
  page.on('filechooser', fc => fc.setFiles(file).catch(e => lines.push('§W_SETFILES_FAIL ' + e.message)));
  await page.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html?rvt=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.APP && typeof APP.openModelDb === 'function', null, { timeout: 120e3 });
  await page.evaluate(() => { APP.openModelDb(); });
  const t0 = Date.now(); let dialog = null, merged = false;
  while (Date.now() - t0 < opts.timeout && !opts.until(lines)) {
    await new Promise(r => setTimeout(r, 500));
    if (!dialog && await page.locator('#vault-dialog').isVisible().catch(() => false)) {
      dialog = await page.evaluate(() => ({ text: document.getElementById('vault-dialog').innerText, browser: !!document.getElementById('vault-browser'), install: !!document.getElementById('vault-install') }));
      if (opts.onDialog) await opts.onDialog(page); else { await page.locator('#vault-cancel').click().catch(() => {}); break; }
    }
    if (!merged && await page.locator('#merge-new-btn').isVisible().catch(() => false)) { merged = true; await page.locator('#merge-new-btn').click().catch(() => {}); }
  }
  let db = null;
  if (opts.readDb && lines.some(l => l.includes('§RVT_OPEN_YELLOW_SHOWN'))) {
    await page.waitForFunction(() => { try { return APP.db && APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0; } catch (e) { return false; } }, null, { timeout: 300e3 }).catch(() => {});
    db = await page.evaluate(() => { try { return APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]; } catch (e) { return -1; } });
  }
  clearInterval(timer); await browser.close();
  fs.writeFileSync(LOG.replace(/\.log$/, '') + '.' + name + '.raw.log', lines.join('\n') + '\n');
  return { lines, dialog, db, peak, hpeak, secs: (Date.now() - t0) / 1000 };
}
const has = (r, s) => r.lines.some(l => l.includes(s));

(async () => {
  const server = http.createServer((q, s) => {
    let u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); PORT = server.address().port;
  const fails = [], judged = [], inconc = [];
  const origin = `http://127.0.0.1:${PORT}`;
  if (!E.VAULT_BIN) { log('§W_RVT_VAULT verdict=INCONCLUSIVE no VAULT_BIN'); process.exit(2); }

  // H — the helper's door
  await startHelper();
  const h1 = await req('GET', '/v1/hello', origin), h2 = await req('GET', '/v1/hello', 'https://evil.example'), h3 = await req('GET', '/v1/hello', null),
        h4 = await req('POST', '/v1/convert', 'https://evil.example'), h5 = await req('GET', '/etc/passwd', origin), h6 = await req('GET', '/v1/convert?path=/etc/passwd', origin);
  log(`§W_RVT_VAULT_H hello=${h1.code} ${h1.body} foreign=${h2.code} no_origin=${h3.code} foreign_convert=${h4.code} other_path=${h5.code} path_param=${h6.code}`);
  judged.push('H');
  if (h1.code !== 200 || h2.code !== 403 || h3.code !== 403 || h4.code !== 403 || h5.code !== 404 || h6.code !== 404) fails.push('H: the helper answered something it must refuse');
  stopHelper();

  // T — tiers with no helper
  if (E.RVT_SMALL) {
    const r = await open('T_small', E.RVT_SMALL, { timeout: 300e3, until: l => l.some(x => /§RVT_OPEN_YELLOW_SHOWN|§VAULT_PANEL shown|§RVT_OPEN_FAIL/.test(x)) });
    log(`§W_RVT_VAULT_T small_mb=${(fs.statSync(E.RVT_SMALL).size / 1048576).toFixed(0)} route_tab=${has(r, 'via=tab reason=small')} dialog=${!!r.dialog} opened=${has(r, '§RVT_OPEN_YELLOW_SHOWN')}`);
    judged.push('T_small'); if (!has(r, 'via=tab reason=small') || r.dialog) fails.push('T: a ≤ 100 MB .rvt did not open in the tab without a dialog');
  } else inconc.push('T_small');
  if (E.RVT_MID) {
    const r = await open('T_mid', E.RVT_MID, { timeout: 60e3, until: l => l.some(x => /§VAULT_PANEL choice/.test(x)) });
    log(`§W_RVT_VAULT_T mid_mb=${(fs.statSync(E.RVT_MID).size / 1048576).toFixed(0)} dialog=${!!r.dialog} continue=${r.dialog && r.dialog.browser} limit_line=${!!(r.dialog && r.dialog.text.includes(LINE))}`);
    judged.push('T_mid'); if (!r.dialog || !r.dialog.browser || r.dialog.text.includes(LINE)) fails.push('T: a 100 MB–limit .rvt did not get the dialog with Continue and without the line');
  } else inconc.push('T_mid');
  if (E.RVT_BIG) {
    const r = await open('T_big', E.RVT_BIG, { timeout: 60e3, until: l => l.some(x => /§VAULT_PANEL choice/.test(x)) });
    log(`§W_RVT_VAULT_T big_mb=${(fs.statSync(E.RVT_BIG).size / 1048576).toFixed(0)} dialog=${!!r.dialog} continue=${r.dialog && r.dialog.browser} limit_line=${!!(r.dialog && r.dialog.text.includes(LINE))}`);
    judged.push('T_big'); if (!r.dialog || r.dialog.browser || !r.dialog.text.includes(LINE)) fails.push('T: an above-limit .rvt did not get the line without a browser option');
  } else inconc.push('T_big');
  if (E.IFC_MID) {
    const r = await open('T_ifc', E.IFC_MID, { timeout: 60e3, until: l => l.some(x => /§VAULT_PANEL choice/.test(x)) });
    log(`§W_RVT_VAULT_T ifc_mb=${(fs.statSync(E.IFC_MID).size / 1048576).toFixed(0)} dialog=${!!r.dialog} continue=${r.dialog && r.dialog.browser} limit_line=${!!(r.dialog && r.dialog.text.includes(LINE))}`);
    judged.push('T_ifc'); if (!r.dialog || !r.dialog.browser || r.dialog.text.includes(LINE)) fails.push('T: a 100–900 MB .ifc did not get the dialog with Continue');
  } else inconc.push('T_ifc');

  // I — install then carry on (the mid file, helper started only after Install is pressed)
  if (E.RVT_MID) {
    const r = await open('I', E.RVT_MID, { timeout: 900e3, readDb: false,
      until: l => l.some(x => /§RVT_OPEN_CONVERT|§RVT_OPEN_FAIL/.test(x)),
      onDialog: async page => { await page.locator('#vault-install').click(); await new Promise(res => setTimeout(res, 3000)); await startHelper(); } });
    log(`§W_RVT_VAULT_I install_clicked=${has(r, 'install_clicked')} helper_found=${has(r, 'helper_found')} route=${has(r, 'via=helper reason=installed')} converted=${has(r, 'via=helper secs')}`);
    judged.push('I'); if (!has(r, 'via=helper reason=installed') || !has(r, '§RVT_OPEN_CONVERT via=helper')) fails.push('I: the page did not carry on through the helper after Install');
    stopHelper();
  } else inconc.push('I');

  // B — the big file through a running helper
  if (E.RVT_BIG) {
    await startHelper();
    const r = await open('B', E.RVT_BIG, { timeout: +(E.B_TIMEOUT_S || 1500) * 1000, readDb: true, until: l => l.some(x => /§RVT_OPEN_YELLOW_SHOWN|§RVT_OPEN_FAIL|§MULTI_FILE_ERROR/.test(x)) });
    r.lines.filter(x => /§RVT_OPEN_(ROUTE|CONVERT|FAIL)|§MULTI_IMPORT_DONE|§RVT_OPEN_YELLOW_SHOWN/.test(x)).forEach(x => log('  ' + x.replace(/(name|building|stem|key)=\S+/g, '$1=<private>').slice(0, 300)));
    (helper ? helper.lines : []).filter(l => l.includes('§VAULT_CONVERT')).forEach(l => log('  helper ' + l));
    const conv = r.lines.find(x => x.includes('§RVT_OPEN_CONVERT')) || '', ent = +(/entities=(\d+)/.exec(conv) || [])[1];
    let parity = 'INCONCLUSIVE';
    if (E.NATIVE_BIG_IFC) { const n = Object.values(histOf(fs.readFileSync(E.NATIVE_BIG_IFC, 'utf8'))).reduce((a, b) => a + b, 0); parity = ent === n ? 'EQUAL' : `DIFFERENT(${ent} vs ${n})`; }
    log(`§W_RVT_VAULT_B route=${has(r, 'via=helper reason=running') ? 'helper' : 'NOT-helper'} dialog=${!!r.dialog} parity=${parity} import_done=${has(r, '§MULTI_IMPORT_DONE')} db_rows=${r.db} yellow=${has(r, 'where=after_reload') ? 'after_reload' : 'MISSING'} tab_peak_mb=${r.peak} helper_peak_mb=${r.hpeak} secs=${r.secs.toFixed(0)}`);
    judged.push('B');
    if (!has(r, 'via=helper reason=running') || r.dialog) fails.push('B: a running helper did not take the big file directly');
    if (parity.startsWith('DIFFERENT')) fails.push('B: the helper wrote a different IFC than the native reader');
    if (!has(r, '§MULTI_IMPORT_DONE') || !(r.db > 0)) fails.push('B: the import or the DB failed');
    if (!has(r, 'where=after_reload')) fails.push('B: no YELLOW line after the reload');
    stopHelper();
  } else inconc.push('B');

  log(`§W_RVT_VAULT verdict=${fails.length ? 'FAIL ' + fails.join('; ') : inconc.length ? 'PASS (partial; INCONCLUSIVE: ' + inconc.join(',') + ')' : 'PASS'} judged=${judged.join(',')}`);
  server.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { stopHelper(); log('§W_RVT_VAULT verdict=FAIL harness ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
process.on('unhandledRejection', e => { stopHelper(); log('§W_RVT_VAULT verdict=FAIL unhandled ' + String(e && e.stack || e).slice(0, 300)); process.exit(1); });
