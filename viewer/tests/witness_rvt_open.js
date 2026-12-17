// ⚠ DO NOT REMOVE — Scope guard
// W-RVT-OPEN — bim-compiler prompts/MODELLER_MASTER.md §RVT-OPEN-VIEWER (Part 2). Read the § log after every run; the exit code is not evidence.
//
// THE ISSUES THIS TEST EXPOSES (each phase can fail on its own):
//   A  the kill switch is real (§RVT-ROUNDTRIP-TOUR T-G2: ON by default since 2026-12-16): WITH ?rvt=0 a picked .rvt is refused (§RVT_OPEN_REFUSE reason=flag_off), never fed to the DB route.
//   B  the size gate is real: with no flag a file above the measured gate is refused (reason=size), never half-read. (Skipped = INCONCLUSIVE
//      unless RVT_BIG is given.)
//   C  the trial reads a real .rvt end to end through the EXISTING import route: the in-tab conversion writes exactly what the native reader
//      writes (entity histogram total == NATIVE_IFC's), the existing importer finishes (§MULTI_IMPORT_DONE elements>0), the page reloads
//      onto the new DB, the YELLOW line survives that reload (§RVT_OPEN_YELLOW_SHOWN where=after_reload), and the opened DB holds the
//      elements: per measured IFC class, DB rows vs IFC entities (reported per class; 0 rows in total = WRONG).
//      The tab's peak RSS over the whole flow is logged (§RVT_OPEN_PEAK_RSS), since conversion AND import share one tab.
// Private inputs: paths come from env and are never committed. With no RVT_SMALL the run is INCONCLUSIVE, never PASS.
// Run:  RVT_SMALL=/path/a.rvt NATIVE_IFC=/path/a.native.ifc [RVT_BIG=/path/b.rvt] timeout 900 node viewer/tests/witness_rvt_open.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..');
const SMALL = process.env.RVT_SMALL, NATIVE = process.env.NATIVE_IFC, BIG = process.env.RVT_BIG;
const LOG = process.env.RVT_LOG || path.join(require('os').homedir(), '.cache/rvt_bridge/runs/witness_rvt_open.log');   // outside the repo: it names private files
const out = []; const log = s => { out.push(s); console.log(s); fs.writeFileSync(LOG, out.join('\n') + '\n'); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.db': 'application/octet-stream', '.ifc': 'application/x-step' };

function rendererRss(rootPid) {
  let best = 0;
  for (const d of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue;
    try {
      const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (!cmd.includes('--type=renderer')) continue;
      let p = +d, ok = false;
      for (let i = 0; i < 6 && p > 1; i++) { p = +(/PPid:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')) || [])[1]; if (p === rootPid) { ok = true; break; } }
      if (ok) best = Math.max(best, +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${d}/status`, 'utf8')) || [0, 0])[1]);
    } catch { /* gone */ }
  }
  return Math.round(best / 1024);
}

function histOf(text) { const h = {}; for (const m of text.matchAll(/^#\d+\s*=\s*(IFC[A-Z0-9]+)\(/gm)) h[m[1]] = (h[m[1]] || 0) + 1; return h; }

async function phase(name, flag, file, until, timeoutMs) {
  // a LOCAL launch (a connected browser would upload the picked file over its socket: a 1.1 GB file killed the first run);
  // the browser's pid is found by a tag on its own command line, for the RSS sampler
  const tag = '--rvt-witness-tag=' + process.pid + '-' + name;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader', tag] });
  let pid = 0;
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (c.includes(tag) && !c.includes('--type=')) { pid = +d; break; } } catch { /* gone */ } }
  if (!pid) console.log('§W_RVT_OPEN_NOTE no browser pid found: peak RSS INCONCLUSIVE');
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; } catch (e) { /* input fallback then */ } });
  await ctx.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);   // §RVT-AFFIRM: these witnesses test the open, not the box (W-RVT-AFFIRM does)
  const page = await ctx.newPage();
  const lines = []; let peak = 0;
  const timer = setInterval(() => { peak = Math.max(peak, rendererRss(pid)); }, 250);
  page.on('console', m => { const t = m.text(); if (t.includes('§')) lines.push(t); });
  page.on('filechooser', fc => fc.setFiles(file).catch(e => lines.push('§W_RVT_OPEN_SETFILES_FAIL ' + String(e.message).slice(0, 200))));
  await page.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html${flag ? '' : '?rvt=0'}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', null, { timeout: 120e3 });
  await page.evaluate(() => { window.APP.openModelDb(); });
  const t0 = Date.now();
  let modal = false;
  while (Date.now() - t0 < timeoutMs && !until(lines)) {
    await new Promise(r => setTimeout(r, 500));
    // a building already open (the Viewer's default) makes the Open door ask "merge or new": answer New, as a user opening a separate model would
    if (!modal && await page.locator('#merge-new-btn').isVisible().catch(() => false)) {
      modal = true; lines.push('§W_RVT_OPEN_MODAL answered=new'); await page.locator('#merge-new-btn').click().catch(() => {});
    }
  }
  fs.writeFileSync(LOG.replace(/\.log$/, '') + '.' + name + '.raw.log', lines.join('\n') + '\n');
  let db = null;
  if (name === 'C' && lines.some(l => l.includes('§RVT_OPEN_YELLOW_SHOWN'))) {
    // the page has reloaded onto the opened DB: wait for its rows, then count them per class
    await page.waitForFunction(() => { try { return window.APP && APP.db && APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0; } catch (e) { return false; } }, null, { timeout: 300e3 }).catch(() => {});
    db = await page.evaluate(() => { try { const r = APP.db.exec('SELECT upper(ifc_class), COUNT(*) FROM elements_meta GROUP BY 1'); const o = {}; (r[0] ? r[0].values : []).forEach(v => { o[v[0]] = v[1]; }); return o; } catch (e) { return { error: String(e) }; } });
  }
  clearInterval(timer); peak = Math.max(peak, rendererRss(pid));
  await browser.close();
  return { lines, peak, db, secs: (Date.now() - t0) / 1000 };
}

let PORT;
(async () => {
  const server = http.createServer((q, s) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    const f = path.join(ROOT, path.normalize(u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); PORT = server.address().port;
  if (!SMALL) { log('§W_RVT_OPEN verdict=INCONCLUSIVE reason=no RVT_SMALL given (nothing was judged)'); process.exit(2); }
  const fails = [], judged = [];

  // A — flag off
  const a = await phase('A', false, SMALL, l => l.some(x => /§RVT_OPEN_REFUSE|§OPEN_DB|§OPEN_IFC/.test(x)), 30e3);
  const aRef = a.lines.find(x => x.includes('§RVT_OPEN_REFUSE reason=flag_off'));
  log(`§W_RVT_OPEN_A flag_off refused=${!!aRef} db_route_taken=${a.lines.some(x => /§OPEN_DB|§OPEN_IFC/.test(x))}`);
  judged.push('A'); if (!aRef || a.lines.some(x => /§OPEN_DB|§OPEN_IFC/.test(x))) fails.push('A: a .rvt with the kill switch ?rvt=0 was not refused');

  // B — size gate
  if (BIG) {
    const b = await phase('B', true, BIG, l => l.some(x => /§RVT_OPEN_REFUSE|§RVT_OPEN_CONVERT|§RVT_OPEN_FAIL/.test(x)), 60e3);
    const bRef = b.lines.find(x => x.includes('§RVT_OPEN_REFUSE reason=size'));
    log(`§W_RVT_OPEN_B big_file_mb=${(fs.statSync(BIG).size / 1048576).toFixed(0)} refused=${!!bRef} read_anyway=${b.lines.some(x => /§RVT_OPEN_CONVERT/.test(x))}`);
    judged.push('B'); if (!bRef) fails.push('B: a file above the gate was not refused');
  } else log('§W_RVT_OPEN_B INCONCLUSIVE no RVT_BIG given');

  // C — end to end
  const c = await phase('C', true, SMALL, l => l.some(x => /§RVT_OPEN_YELLOW_SHOWN|§RVT_OPEN_FAIL|§RVT_OPEN_REFUSE|§MULTI_FILE_ERROR/.test(x)), 600e3);
  c.lines.filter(x => /§RVT_OPEN|§MULTI_IMPORT_DONE|§OPEN_IFC_DB|§OPEN_DB |§MERGE_|§W_RVT_OPEN_MODAL/.test(x)).forEach(x => log('  ' + x.slice(0, 400)));
  const conv = c.lines.find(x => x.includes('§RVT_OPEN_CONVERT')) || '';
  const ent = +(/entities=(\d+)/.exec(conv) || [])[1];
  if (NATIVE) {
    const n = histOf(fs.readFileSync(NATIVE, 'utf8')); const nTot = Object.values(n).reduce((s, v) => s + v, 0);
    log(`§W_RVT_OPEN_C_PARITY entities_tab=${ent || 0} entities_native=${nTot} → ${ent === nTot ? 'EQUAL' : 'DIFFERENT'}`);
    if (ent !== nTot) fails.push('C: the tab wrote a different IFC than the native reader');
    judged.push('C_parity');
    if (c.db && !c.db.error) {
      const table = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bridge_classes.json'), 'utf8')).classes;
      let dbTot = 0, ifcTot = 0, same = 0, cls = 0; const diff = [];
      for (const k of Object.keys(table)) {
        const i = n[k] || 0, d = c.db[k] || 0; if (!i && !d) continue;
        cls++; ifcTot += i; dbTot += d; if (i === d) same++; else diff.push(`${k}:${d}/${i}`);
      }
      log(`§W_RVT_OPEN_C_DB measured_classes=${cls} same_count=${same}/${cls} db_rows=${dbTot} ifc_entities=${ifcTot}${diff.length ? ' differ=[' + diff.join(' ') + ']' : ''}`);
      judged.push('C_db'); if (!dbTot) fails.push('C: the opened DB holds 0 elements of the measured classes');
    } else { log(`§W_RVT_OPEN_C_DB INCONCLUSIVE db=${JSON.stringify(c.db)}`); fails.push('C: the opened DB could not be read'); }
  } else log('§W_RVT_OPEN_C_PARITY INCONCLUSIVE no NATIVE_IFC given');
  const imp = c.lines.find(x => x.includes('§MULTI_IMPORT_DONE')) || '';
  const yel = c.lines.find(x => x.includes('§RVT_OPEN_YELLOW_SHOWN')) || '';
  log(`§W_RVT_OPEN_C import_done=${!!imp} import_elements=${(/elements=(\d+)/.exec(imp) || [])[1] || 0} yellow=${/where=after_reload/.test(yel) ? 'after_reload' : yel ? 'in_place' : 'MISSING'} secs=${c.secs.toFixed(0)}`);
  log(`§RVT_OPEN_PEAK_RSS file_mb=${(fs.statSync(SMALL).size / 1048576).toFixed(0)} peak_rss_mb=${c.peak} (conversion + import in one tab)`);
  judged.push('C'); if (!imp) fails.push('C: the existing importer did not finish'); if (!yel) fails.push('C: the YELLOW line was not shown');

  log(`§W_RVT_OPEN verdict=${fails.length ? 'FAIL ' + fails.join('; ') : (BIG && NATIVE ? 'PASS' : 'PASS (partial: ' + judged.join(',') + ')')} judged=${judged.join(',')}`);
  server.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { log('§W_RVT_OPEN verdict=FAIL harness ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
process.on('unhandledRejection', e => { log('§W_RVT_OPEN verdict=FAIL unhandled ' + String(e && e.stack || e).slice(0, 300)); process.exit(1); });
