#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-MATCHSCOPE (bim-compiler prompts/FINANCIALS_GROUNDING.md §MATCHSCOPE-SPEC; Q8 finding; TWIN CARDINAL RULE). READ THE §-LOG after every run; an exit code is not evidence.
// ISSUE it proves or disproves: the Matching PO-Receipt-Invoice form (AD_Form 108, idempiere.html run()) listed the completed documents of EVERY tenant; legacy builds the list through
//   MRole.addAccessSQL(sql, "hdr", …) (org.adempiere.ui/src/org/compiere/apps/form/Match.java:371-372) = the header's AD_Client_ID IN (0, session client) + the role's org access.
//   The shipped seed already has a second tenant with matchable documents (client 13: 4 completed API invoices and 4 completed POO orders), so no fixture is needed.
// Claims (GardenWorld login, the page as the user sees it; expected values by independent SQL over ad_seed.db, never from the page):
//   M1 per direction I>S (c_invoice API/APC) and O>S (c_order POO): the form's "headers in scope" == the CO/CL headers of client {0,11} with that DocBaseType (independent count).
//   M2 every document number shown in the result table belongs to a client-{0,11} header of that table.
//      MEASURED LIMIT (2026-12-11): client 13's documents are a clone of GardenWorld's and carry the SAME DocumentNos, so M2 cannot see them (the falsifier run shows 18 rows,
//      stray=[]); M1's header count is the discriminating check. Also seen in the falsifier run: client 12's 4 invoices with NO doctype pass the page's base filter
//      (`base != null &&`), where legacy's INNER JOIN C_DocType drops them — recorded in FINANCIALS_GROUNDING §MATCHSCOPE RESULT, not changed here.
//   M4 a completed vendor invoice of this client whose document type row does not exist is not listed: legacy's list INNER JOINs C_DocType (MInvoice.java:95). Fixture made in the page's database.
//   M3 control: S>I (m_inout, only GardenWorld holds receipts) shows the same header count as the independent count — the fix changes nothing where there is no other tenant.
//   Premise: client 13 holds ≥1 header that passes the status/base filter in I>S and O>S (else the witness cannot discriminate → INCONCLUSIVE).
// FALSIFIER: MATCHSCOPE_BREAK=1 (the access clauses dropped) must FAIL M1.
// Run: [MATCHSCOPE_BREAK=1] node erp/tests/witness_matchscope.js > <log>
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), REPO = path.join(ROOT, '..'), BREAK = process.env.MATCHSCOPE_BREAK || '';
let pass = 0, fail = 0, inc = 0;
const chk = (id, rule, ok, info) => { if (ok) pass++; else fail++; console.log('  §MATCHSCOPE-CHECK ' + id + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (info != null ? ' got=' + JSON.stringify(info) : '')); };
const incon = (id, why) => { inc++; console.log('  §MATCHSCOPE-INCONCLUSIVE ' + id + ' ' + why); };
const end = () => { const j = pass + fail, v = fail ? 'FAIL' : (j === 0 || inc ? 'INCONCLUSIVE' : 'PASS'); console.log('§MATCHSCOPE-VERDICT ' + v + ' judged=' + j + ' failed=' + fail + ' inconclusive=' + inc + (BREAK ? ' (MATCHSCOPE_BREAK=' + BREAK + ')' : '')); process.exitCode = v === 'PASS' ? 0 : 1; };
const SEED = path.join(ROOT, 'ad_seed.db');
const sq = (sql) => { const r = spawnSync('sqlite3', ['-readonly', SEED, sql], { encoding: 'utf8' }); return (r.stdout || '').trim(); };
const DIRS = {
  'I>S': { table: 'c_invoice', where: "d.docbasetype IN ('API','APC')" },
  'O>S': { table: 'c_order', where: "d.docbasetype='POO'" },
  'S>I': { table: 'm_inout', where: "(d.docbasetype='MMR' OR (d.docbasetype='MMS' AND h.issotrx='N'))" },
};
const expect = (dir, clients) => Number(sq('SELECT count(*) FROM ' + DIRS[dir].table + ' h JOIN c_doctype d ON d.c_doctype_id=h.c_doctype_id WHERE h.docstatus IN (\'CO\',\'CL\') AND ' + DIRS[dir].where + ' AND h.ad_client_id IN (' + clients + ')'));
const docnos = (dir) => new Set(sq('SELECT h.documentno FROM ' + DIRS[dir].table + ' h WHERE h.ad_client_id IN (0,11)').split('\n').filter(Boolean));

(async () => {
  const want = {}, other = {};
  Object.keys(DIRS).forEach((d) => { want[d] = expect(d, '0,11'); other[d] = expect(d, '13'); });
  console.log('§MATCHSCOPE-EXPECT own(0,11)=' + JSON.stringify(want) + ' client13=' + JSON.stringify(other) + ' break=' + (BREAK || 'none'));
  const { chromium } = require(process.env.PW || path.join(os.homedir(), 'bim-ootb/tests/node_modules/playwright'));
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]);   // served from the REPO root (the page loads ../common/*)
    fs.readFile(path.join(REPO, p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(buf); });
  });
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch(), page = await browser.newPage(), logs = [], errs = [];
  if (BREAK) await page.addInitScript(() => { window.MATCHSCOPE_BREAK = 1; });
  page.on('console', m => logs.push(m.text())); page.on('pageerror', e => errs.push(e.message));
  try {
    await page.goto('http://localhost:' + server.address().port + '/erp/idempiere.html?client=garden&window=143', { waitUntil: 'networkidle' });
    await page.waitForSelector('#idmp-login-users .idmp-login-user:not(.disabled)', { timeout: 20000 });
    await page.click('#idmp-login-users .idmp-login-user:not(.disabled)'); await page.waitForSelector('#idmp-login-ok', { timeout: 5000 }); await page.click('#idmp-login-ok');
    await page.waitForSelector('[data-ad-table]', { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(1200);
    console.log('§MATCHSCOPE-MENU leaves=' + await page.evaluate(() => document.querySelectorAll('.idmp-row.leaf').length));
    const sess = await page.evaluate(() => window.__idmpClient || null);
    console.log('§MATCHSCOPE-SESSION client=' + JSON.stringify(sess));
    const opened = await page.evaluate(() => { const r = Array.from(document.querySelectorAll('.idmp-row.leaf')).find(e => /^matching po-receipt-invoice/.test(e.dataset.name || '')); if (!r) return false; r.click(); return true; });
    if (!opened) { incon('open', 'no "Matching PO-Receipt-Invoice" leaf in this role\'s menu'); return; }
    await page.waitForSelector('[data-match-from]', { timeout: 15000 });
    // M4 fixture (bim-compiler prompts/SQLiteIDEMPIERE.md G8): a completed vendor invoice of THIS client whose document type row does not exist. Legacy never lists it:
    //   MInvoice.MATCH_TO_RECEIPT_SQL (MInvoice.java:95) INNER JOINs C_DocType. Made in the page's own database from a real completed vendor invoice, before any direction is read.
    const fx = await page.evaluate(() => { const db = window.__idmpDb; if (!db) return { err: 'no page database' };
      try { const src = db.exec("SELECT i.c_invoice_id FROM c_invoice i JOIN c_doctype d ON d.c_doctype_id=i.c_doctype_id WHERE i.ad_client_id=11 AND i.docstatus='CO' AND d.docbasetype='API' ORDER BY 1 LIMIT 1");
        if (!src.length) return { err: 'no completed vendor invoice to copy' };
        db.run('CREATE TEMP TABLE _g8 AS SELECT * FROM c_invoice WHERE c_invoice_id=' + src[0].values[0][0]);
        db.run("UPDATE _g8 SET c_invoice_id=9990801, c_doctype_id=9990899, documentno='G8-NODOCTYPE', c_invoice_uu='00000000-0000-4000-8000-0000000g8001'");
        db.run('INSERT INTO c_invoice SELECT * FROM _g8'); db.run('DROP TABLE _g8');
        return { n: db.exec("SELECT COUNT(*) FROM c_invoice WHERE c_invoice_id=9990801 AND docstatus='CO' AND ad_client_id=11")[0].values[0][0], dt: db.exec('SELECT COUNT(*) FROM c_doctype WHERE c_doctype_id=9990899')[0].values[0][0] };
      } catch (e) { return { err: String(e && e.message) }; } });
    console.log('§MATCHSCOPE-FIXTURE doctype-less completed vendor invoice ' + JSON.stringify(fx));
    for (const dir of Object.keys(DIRS)) {
      const n0 = logs.length;
      await page.evaluate((d) => { const f = document.querySelector('[data-match-from]'), t = document.querySelector('[data-match-to]');
        f.value = d[0]; f.dispatchEvent(new Event('change')); t.value = d[2]; t.dispatchEvent(new Event('change')); }, dir);
      for (let i = 0; i < 80 && !logs.slice(n0).some(l => l.indexOf('§AD-FORM-MATCH dir=' + dir + ' mode=') === 0); i++) await page.waitForTimeout(250);
      const line = logs.slice(n0).filter(l => l.indexOf('§AD-FORM-MATCH dir=' + dir + ' mode=') === 0).pop(), scope = logs.slice(n0).filter(l => l.indexOf('§MATCHSCOPE dir=' + dir) === 0).pop();
      const rows = await page.evaluate(() => Array.from(document.querySelectorAll('[data-match-host] table tr')).slice(1).map(tr => tr.cells[0] && tr.cells[0].textContent));
      console.log('§MATCHSCOPE-DIR ' + dir + ' page="' + (line || 'none') + '" scope="' + (scope || 'none') + '" rows=' + rows.length);
      const got = line ? Number((line.match(/headers=(\d+)/) || [])[1]) : null;
      if (dir !== 'S>I' && !(other[dir] > 0)) { incon('M1 ' + dir, 'client 13 has no header that passes the filter: cannot discriminate'); continue; }
      if (dir === 'S>I') chk('M3 ' + dir, 'control: headers in scope == independent count of client {0,11} (no other tenant holds receipts)', got === want[dir], { got, want: want[dir] });
      else chk('M1 ' + dir, 'headers in scope == the CO/CL ' + DIRS[dir].table + ' headers of client {0,11} only (Match.java:372 addAccessSQL)', got === want[dir], { got, want: want[dir], allTenants: want[dir] + other[dir] });
      if (dir === 'I>S') { if (fx.err || fx.n !== 1 || fx.dt !== 0) incon('M4 ' + dir, 'the doctype-less fixture could not be made: ' + JSON.stringify(fx));
        else chk('M4 ' + dir, 'a completed vendor invoice whose document type row does not exist is not listed (MInvoice.java:95 INNER JOIN C_DocType)', got === want[dir] && rows.indexOf('G8-NODOCTYPE') < 0, { got, want: want[dir], shown: rows.indexOf('G8-NODOCTYPE') >= 0 }); }
      const own = docnos(dir), stray = rows.filter(r => r && !own.has(r));
      if (rows.length) chk('M2 ' + dir, 'every document shown belongs to client {0,11}', stray.length === 0, { rows: rows.length, stray });
      else console.log('§MATCHSCOPE-NOTE ' + dir + ' no result rows in the default mode: M2 not judged here');
    }
    console.log('§MATCHSCOPE pageErrors=' + (errs.length ? errs.slice(0, 3).join(' | ') : 0));
  } catch (e) { console.log('§MATCHSCOPE-ERROR ' + (e && e.message)); fail++; }
  finally { await browser.close(); server.close(); end(); }
})();
