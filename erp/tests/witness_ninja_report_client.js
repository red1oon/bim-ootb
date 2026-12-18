#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-NINJA-REPORT-CLIENT. READ THE LOG after every run: every verdict is a §NRC line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
// SPEC (2026-12-18, found making the Civil Works film, bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §10):
//   THE ISSUE: the Excel Report pill (erp/overlay/ninja/report_pill.js) ran every report for ninja_report.js clientOf(db) = the LOWEST ad_client_id > 0 in the
//   database, not the tenant the user is logged in to. In a database with more than one tenant a user of tenant B got tenant A's rows (the engine's
//   statements filter a.AD_Client_ID=<that id>): wrong numbers AND a cross-tenant read. Legacy iDempiere runs a report for the session's client (Env #AD_Client_ID).
//   RULE: the pill passes the session client (window.APP.clientId, the login's tenant — the same value the AD context's #AD_Client_ID reads) as run()'s
//   opts.clientId; with no session it keeps clientOf (unchanged for callers without a login). ninja_report.js is a byte copy of bim-compiler build/erp (W-NINJA-PDF
//   N6) and is NOT edited: run() already takes opts.clientId.
//   §-log: §NINJA-PILL report client=<id> source=session|db.
// CASES: SESSION — log in to GardenWorld with a DECOY tenant planted at a lower id (a copy of GardenWorld's ad_client row, id 1, no data): the register sample
//   must run for GardenWorld (client == the session's) and paint its invoices (rows > 0). FALS (BREAK=nosession): the same run with the session client
//   hidden from the pill must pick the decoy and paint 0 rows — the check can fail, and it fails exactly the way the defect did.
// Command: node erp/tests/witness_ninja_report_client.js     (PW=<playwright module> optional)
'use strict';
const { chromium } = require(process.env.PW || require('path').join(__dirname, '..', '..', 'tests', 'node_modules', 'playwright'));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.sql': 'text/plain', '.xlsx': 'application/octet-stream', '.ttf': 'font/ttf', '.otf': 'font/otf' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]), fp = path.join(ROOT, p);
  fs.stat(fp, (e, st) => { if (e || st.isDirectory()) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Content-Length': st.size }); fs.createReadStream(fp).pipe(res); });
});
const LOG = []; let judged = 0, failed = 0;
const say = s => { LOG.push(s); console.log(s); };
const check = (k, rule, ok, info) => { judged++; if (!ok) failed++; say('  §NRC-CHECK ' + k + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (info != null ? ' got=' + JSON.stringify(info) : '')); };
async function run(base, hideSession) {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 810 } })).newPage(); const PL = [];
  page.on('console', m => PL.push(m.text())); page.on('pageerror', e => PL.push('PAGEERR ' + e));
  try {
    await page.goto(base + '/erp/idempiere.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 60000 });
    await page.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await page.waitForSelector('#idmp-login-step1:visible');
    await page.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await page.waitForSelector('#idmp-login-step2:visible'); await page.click('#idmp-login-ok');
    await page.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 30000 });
    // the decoy tenant: GardenWorld's ad_client row copied to id 1 (lower than every real tenant), owning no data
    const decoy = await page.evaluate(() => { const db = window.__idmpDb, r = db.exec('SELECT * FROM ad_client WHERE ad_client_id=11')[0]; const row = {};
      r.columns.forEach((c, i) => { row[c.toLowerCase()] = r.values[0][i]; }); row.ad_client_id = 1; row.name = 'Decoy (no data)'; row.value = 'DECOY';
      Object.keys(row).filter(k => /_uu$/.test(k)).forEach(k => { row[k] = 'w-nrc-decoy'; });
      const ks = Object.keys(row); db.run('INSERT INTO ad_client (' + ks.join(',') + ') VALUES (' + ks.map(() => '?').join(',') + ')', ks.map(k => row[k]));
      return { session: window.APP && window.APP.clientId, lowest: db.exec('SELECT MIN(ad_client_id) FROM ad_client WHERE ad_client_id>0')[0].values[0][0] }; });
    say('  §NRC-SETUP session_client=' + decoy.session + ' lowest_client_in_db=' + decoy.lowest + (hideSession ? ' (BREAK=nosession: the session client is hidden from the pill)' : ''));
    if (hideSession) await page.evaluate(() => { window.__nrcSaved = window.APP.clientId; window.APP.clientId = undefined; });
    await page.waitForSelector('#pill-ninja', { state: 'attached', timeout: 20000 });
    if (await page.evaluate(() => { const d = document.getElementById('idmp-pill'); return !!d && getComputedStyle(d).display === 'none'; })) await page.evaluate(() => { const t = document.querySelector('#idmp-pill-trigger,[data-pill-trigger]'); if (t) t.click(); });
    await page.evaluate(() => document.getElementById('pill-ninja').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
    await page.waitForSelector('#np-sample-reg', { timeout: 15000 }); await page.click('#np-sample-reg');
    await page.waitForSelector('#np-run', { timeout: 20000 });
    await page.fill('#np-from', '2000-01-01'); await page.fill('#np-to', '2030-12-31'); await page.click('#np-run');
    for (let i = 0; i < 240 && !PL.some(l => /§NINJA-PILL report done|§NINJA-REPORT-PILL ERROR/.test(l)); i++) await page.waitForTimeout(500);
    const ran = (PL.find(l => /§NINJA_REPORT_RUN client=/.test(l)) || '').match(/client=(\d+)/), src = (PL.find(l => /§NINJA-PILL report client=/.test(l)) || '').trim();
    // painted invoice rows = rows of the Output preview whose first cell is a document number (the register's list, sample Input A6)
    const rows = await page.evaluate(() => Array.from(document.querySelectorAll('#np-preview tr')).filter(tr => { const t = tr.cells[0] && tr.cells[0].textContent.trim(); return /^\d+$/.test(t || ''); }).length);
    const errs = PL.filter(l => /^PAGEERR/.test(l));
    return { session: decoy.session, lowest: decoy.lowest, client: ran ? +ran[1] : null, src, rows, errs };
  } finally { await browser.close(); }
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = 'http://127.0.0.1:' + server.address().port;
  say('§NRC W-NINJA-REPORT-CLIENT — a report runs for the logged-in tenant, not the lowest client id in the database');
  const a = await run(base, process.env.BREAK === 'nosession');
  say('  §NRC-FACT ' + JSON.stringify(a));
  if (a.client == null) { say('§NRC verdict=INCONCLUSIVE (the report never ran)'); server.close(); return finish(); }
  check('SESSION-CLIENT', 'the report ran for the session tenant, not the decoy at the lowest id', a.client === a.session && a.client !== a.lowest, { client: a.client, session: a.session, lowest: a.lowest });
  check('SESSION-ROWS', 'it painted the session tenant\'s invoices (rows > 0)', a.rows > 0, a.rows);
  check('SOURCE-LOGGED', 'the pill logs where the client came from', /source=session/.test(a.src), a.src);
  check('NO-PAGEERR', '0 page errors', a.errs.length === 0, a.errs.slice(0, 2));
  server.close(); finish();
})().catch(e => { say('  [error] ' + (e.stack || e)); failed++; finish(); });
function finish() { say('§NRC verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed); fs.writeFileSync(path.join(__dirname, 'witness_ninja_report_client.log'), LOG.join('\n') + '\n'); process.exit(!judged ? 2 : failed ? 1 : 0); }
