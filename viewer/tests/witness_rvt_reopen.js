// ⚠ DO NOT REMOVE — Scope guard
// W-RVT-REOPEN — bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR T-G7 (RVT_LANE REDEMPTION GATE G7). Read the § log after every run;
// the exit code is not evidence.
// THE ISSUE THIS TEST EXPOSES: the round trip is only closed if the file written back reopens through the SAME Viewer Open door and OUR reader
// (rvt-rs, not RvtIO) reads the new value back into the reopened building. A value that only RvtIO sees, a reopen that drops the pset, or a
// check that would pass on the unedited file too, would make the film's last shot a lie.
//   R1 VALUE   — the edited file (REOPEN_FILE) reopened with ?rvt=1: element_psets (window 20898's GlobalId, RvtSavedParameters, Mark) = W-01.
//   R2 CONTROL — the SOURCE file through the same door gives "93" there (RED control: R1's check run on it must FAIL).
//   R3 SHOWN   — the info panel's Revit block (A._rvtInfo, the call the pick path makes after the class / name rows) shows Mark W-01 (DOM text).
//   R4 OTHERS  — a plain IFC through the same Open door (the public Duplex_ARC.ifc, a Revit export) keeps NO RvtSavedParameters rows and
//                logs no §RVT_PSETS: the import change touches .rvt-converted files only.
//   T  TEAM    — optional (RVT_TEAM_FILE, a private path from env, never logged): the same door on one real team .rvt; only counts are logged.
// Run: REOPEN_FILE=<edited.rvt> SOURCE_FILE=<src.rvt> [RVT_TEAM_FILE=…] node viewer/tests/witness_rvt_reopen.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..');
const EDITED = process.env.REOPEN_FILE, SOURCE = process.env.SOURCE_FILE || path.join(require('os').homedir(), '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt'), TEAM = process.env.RVT_TEAM_FILE;
const GID = '2vrSC4nbr48vzSSOTHS460', NEWV = 'W-01';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
let PORT, fails = [], judged = 0;
const log = s => console.log(s);
const check = (id, issue, ok, d) => { judged++; if (!ok) fails.push(id); log(`${ok ? 'PASS' : 'FAIL'} ${id} | ${issue} | ${d}`); };

async function reopen(name, file, gid) {
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader'] });
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; } catch (e) { /* input fallback */ } });
  await ctx.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);   // §RVT-AFFIRM: these witnesses test the open, not the box (W-RVT-AFFIRM does)
  const page = await ctx.newPage(), lines = [];
  page.on('console', m => { const t = m.text(); if (t.includes('§')) lines.push(t); });
  page.on('filechooser', fc => fc.setFiles(file).catch(e => lines.push('§W_RVT_REOPEN_SETFILES_FAIL ' + String(e.message).slice(0, 200))));
  await page.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', null, { timeout: 120e3 });
  const base = await page.evaluate(() => { try { return APP.db ? APP.db.exec("SELECT COUNT(*) FROM element_psets WHERE pset='RvtSavedParameters'")[0].values[0][0] : 'no_db'; } catch (e) { return 'no_table'; } });
  await page.evaluate(() => { window.APP.openModelDb(); });
  const t0 = Date.now(); let modal = false, dialog = false;
  const done = /\.ifc$/i.test(file) ? (l => /db=/.test(page.url())) : (l => /§RVT_OPEN_YELLOW_SHOWN|§RVT_OPEN_FAIL|§RVT_OPEN_REFUSE/.test(l));
  while (Date.now() - t0 < 600e3 && !lines.some(done)) {
    await new Promise(r => setTimeout(r, 500));
    if (!modal && await page.locator('#merge-new-btn').isVisible().catch(() => false)) { modal = true; await page.locator('#merge-new-btn').click().catch(() => {}); }
    if (!dialog && await page.locator('#vault-browser').isVisible().catch(() => false)) { dialog = true; await page.locator('#vault-browser').click().catch(() => {}); }   // the Vault dialog: Continue in browser
  }
  let res = { base, mark: null, rows: 0, shown: null };
  if (lines.some(l => l.includes('§RVT_OPEN_YELLOW_SHOWN')) || (/\.ifc$/i.test(file) && /db=/.test(page.url()))) {
    await page.waitForFunction(() => { try { return APP.db && APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0; } catch (e) { return false; } }, null, { timeout: 300e3 }).catch(() => {});
    res = Object.assign(res, await page.evaluate(g => {
      const q = (s, a) => { try { return APP.dbQuery(s, a); } catch (e) { return []; } };
      const m = q("SELECT value FROM element_psets WHERE guid=? AND pset='RvtSavedParameters' AND name='Mark'", [g]);
      const n = q("SELECT COUNT(*), COUNT(DISTINCT guid) FROM element_psets WHERE pset='RvtSavedParameters'");
      let shown = null; if (g && APP._rvtInfo) { APP._rvtInfo(g); const b = document.querySelector('#info-rvt [data-rvt-info="Mark"] b'); shown = b ? b.textContent : null; }
      return { mark: m.length ? m[0][0] : null, rows: n.length ? n[0][0] : 0, elements: n.length ? n[0][1] : 0, shown };
    }, gid));
  }
  res.lines = lines.filter(l => /§RVT_(OPEN|SAVED_PARAMS|PSETS|INFO)|§VAULT_PANEL|§CIVIL_PSETS/.test(l)); res.elements_meta = await page.evaluate(() => { try { return APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]; } catch (e) { return 0; } }).catch(() => 0);
  await browser.close();
  return res;
}

(async () => {
  const server = http.createServer((q, s) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    const f = path.join(ROOT, path.normalize(u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); PORT = server.address().port;
  if (!EDITED || !fs.existsSync(EDITED)) { log('§W_RVT_REOPEN verdict=INCONCLUSIVE reason=no REOPEN_FILE (nothing judged)'); process.exit(2); }
  const e = await reopen('edited', EDITED, GID);
  e.lines.forEach(l => log('  edited: ' + l.slice(0, 260)));
  check('R1 VALUE', 'our reader reads the written Mark back into the reopened DB', e.mark === NEWV, `mark=${JSON.stringify(e.mark)} rvt_pset_rows=${e.rows} elements=${e.elements}`);
  check('R3 SHOWN', 'the info panel\'s Revit block shows it', e.shown === NEWV, `shown=${JSON.stringify(e.shown)}`);
  const s = await reopen('source', SOURCE, GID);
  s.lines.filter(l => /§RVT_(SAVED_PARAMS|PSETS)/.test(l)).forEach(l => log('  source: ' + l.slice(0, 260)));
  check('R2 CONTROL', 'the unedited source reads "93" (R1 run on it would FAIL: the check can say WRONG)', s.mark === '93' && s.mark !== NEWV, `mark=${JSON.stringify(s.mark)}`);
  const o = await reopen('ifc', path.join(ROOT, 'IFC', 'Duplex_ARC.ifc'), null);
  check('R4 OTHERS', 'a plain IFC import keeps no RvtSavedParameters rows and logs no §RVT_PSETS', o.elements_meta > 0 && o.rows === 0 && !o.lines.some(l => l.includes('§RVT_PSETS')),
    `elements=${o.elements_meta} rvt_pset_rows=${o.rows} rvt_psets_line=${o.lines.some(l => l.includes('§RVT_PSETS'))}`);
  if (TEAM && fs.existsSync(TEAM)) {
    const t = await reopen('team', TEAM, null);
    const pick = re => (t.lines.find(l => re.test(l)) || '').replace(/name=\S+( \S+)*? bytes=/, 'name=<team file> bytes=').replace(/file=.*? kept=/, 'file=<team file> kept=');
    log('  team: ' + pick(/§RVT_SAVED_PARAMS/).slice(0, 220)); log('  team: ' + pick(/§RVT_PSETS/).slice(0, 220));
    check('T TEAM', 'one real team .rvt opens through the same door and its saved parameters reach the DB (counts only)', t.lines.some(l => l.includes('§RVT_OPEN_YELLOW_SHOWN')) && /§RVT_SAVED_PARAMS asked=\d+/.test(pick(/§RVT_SAVED_PARAMS/)),
      `opened=${t.lines.some(l => l.includes('§RVT_OPEN_YELLOW_SHOWN'))} rvt_pset_rows=${t.rows} elements=${t.elements}`);
  } else log('INCONCLUSIVE T TEAM | no RVT_TEAM_FILE');
  log(`§W_RVT_REOPEN judged=${judged} fail=${fails.length} ${fails.join(' ')} verdict=${judged && !fails.length ? 'PASS' : 'FAIL'}`);
  server.close(); process.exit(fails.length ? 1 : 0);
})();
