#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SAVE-REFUSAL-STATUS (bim-compiler prompts/SQL_DOCTOR.md §D12.3 P1). READ THE LOG: every verdict is a §SRS line, the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
// THE ISSUE (found measuring the journey-2 film's case, 2026-12-05): a refused window save showed "model.beforeSave: ProductNotOnPriceList" under the first field (a raw key and a technical
//   prefix legacy never shows), and a new Order Line started at Line 0 (the @SQL= default never ran: the fold's datatype default pre-empted stage 2). Legacy: PO.save saves the error,
//   GridTable.dataSavePO reads CLogger.retrieveError() and dataStatusChanged writes the status line "Error: Product is not on Price List -> Line No:10, Product: ..." in error style.
//   The case is REAL missing data: GardenWorld's Lawn Fertilizer (M_Product 50008) has no price on the Standard list (version 104). Nothing is planted.
//   S1 STATUS   the status line (error style) == the text built HERE from the legacy DB's AD_Message / AD_Element words and the seed's product / price list, the line no 10, the order date
//   S2 CONSUMED after the save the saved error was read (CLogger.retrieveError() is null afterwards: GridTable consumed it)
//   S3 NO KEY   no field error span shows "model.beforeSave:" or the bare key
//   S4 LOGGED   the twin logger got legacy's two records: MOrderLine.save WARNING "beforeSave - MOrderLine[...]" with its trace, GridTable.fireDataStatusEEvent WARNING "Error - <info>"
//   S5 LINE     the new line's Line field defaulted to 10 (C_OrderLine.Line "@SQL=SELECT COALESCE(MAX(Line),0)+10 ...", stage 2 before the datatype default)
//   S6 REFUSED  the line was NOT saved (no c_orderline row for product 50008 on the order)
//   MUTANTS (SRS_MUTANTS=1): M1 the status-line write removed (S1 must FAIL); M2 the @SQL= deferral removed from the fold (S5 must FAIL). The unmutated run is the control.
// Command: node erp/tests/witness_save_refusal_status.js 2>&1 | tee /tmp/doctor_logs/witness_save_refusal_status.log
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.png': 'image/png' };
const T = { judged: 0, failed: 0, keys: [] };
function check(key, rule, ok, info) { T.judged++; if (!ok) { T.failed++; T.keys.push(key); } say('  §SRS-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '" got=' + JSON.stringify(info === undefined ? null : info).slice(0, 600)); return ok; }
const PRODUCT = 50008, BP = '114';

// the legacy words: the live postgres (docker container `postgres`) when reachable, else the twin's own extracted overlay rows + the seed's AD_Element names (named in the log)
function legacyWords() {
  const q = (sql) => cp.execFileSync('docker', ['exec', '-i', 'postgres', 'psql', '-U', 'postgres', '-d', 'idempiere', '-Atc', sql], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    const m = {}; q("select value||chr(9)||msgtext from adempiere.ad_message where value in ('Error','ProductNotOnPriceList')").split('\n').filter(Boolean).forEach((l) => { const i = l.indexOf('\t'); m[l.slice(0, i)] = l.slice(i + 1); });
    const e = {}; q("select columnname||chr(9)||name from adempiere.ad_element where columnname in ('Line','M_Product_ID','M_PriceList_ID')").split('\n').filter(Boolean).forEach((l) => { const i = l.indexOf('\t'); e[l.slice(0, i)] = l.slice(i + 1); });
    if (m.Error && e.Line) return { from: 'postgres', m, e };
  } catch (x) { /* not reachable */ }
  return { from: 'none' };
}
const serve = (mut) => new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; }
  if (mut && mut[p]) b = Buffer.from(mut[p](b.toString('utf8')));
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
async function newRow(pg) { await pg.click('#idmp-toolbar [data-tb="new"]'); await pg.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 15000 }); await pg.waitForTimeout(1200); }

async function probe(PW, mut) {
  const srv = await serve(mut), br = await PW.chromium.launch({ headless: true }), out = {};
  try {
    const pg = await br.newPage({ viewport: { width: 1400, height: 950 } }), logs = [], errs = [];
    pg.on('console', (m) => logs.push(m.text())); pg.on('pageerror', (e) => errs.push(String(e.message)));
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin&window=143', { waitUntil: 'networkidle', timeout: 150000 });
    await pg.waitForSelector('[data-ad-table]', { timeout: 90000 }); await pg.waitForTimeout(1500);
    // the order: New, the business partner, Save (as a user does)
    await newRow(pg); await pg.selectOption('#idmp-inline-mount [data-col="c_bpartner_id"]', BP); await pg.waitForTimeout(1500);
    await pg.click('#idmp-toolbar [data-tb="save"]'); await pg.waitForTimeout(2500);
    out.order = await pg.evaluate(() => { const v = (c) => { const e = document.querySelector('#idmp-inline-mount [data-col="' + c + '"]'); return e ? e.value : null; }; return { dateordered: window.__crud.formValues().dateordered, pricelist: v('m_pricelist_id') }; });
    // the line: Order Line tab, New, Lawn Fertilizer, qty 1, Save
    await pg.click('#idmp-tabstrip >> text=Order Line', { timeout: 10000 }); await pg.waitForTimeout(1500);
    await newRow(pg);
    out.lineDefault = await pg.evaluate(() => { const e = document.querySelector('#idmp-inline-mount [data-col="line"]'); return e ? e.value : null; });
    await pg.selectOption('#idmp-inline-mount [data-col="m_product_id"]', String(PRODUCT)); await pg.waitForTimeout(1500);
    const q = await pg.$('#idmp-inline-mount [data-col="qtyentered"]'); if (q) { await q.fill('1'); await q.evaluate((e) => e.dispatchEvent(new Event('change', { bubbles: true }))); }
    await pg.waitForTimeout(800);
    await pg.evaluate(() => { window.CLog.CLogMgt.setLevel('INFO'); window.CLog.CLogErrorBuffer.resetBuffer(false); });   // the twin logger keeps the records (buffer gate)
    const n0 = logs.length; await pg.click('#idmp-toolbar [data-tb="save"]'); await pg.waitForTimeout(3000);
    out.after = logs.slice(n0);
    out.page = await pg.evaluate((pid) => {
      const sm = document.getElementById('idmp-status-main'), spans = [].map.call(document.querySelectorAll('#idmp-inline-mount .cfe'), (s) => s.textContent).filter(Boolean);
      const recs = window.CLog.CLogErrorBuffer.getRecords(false).map((r) => ({ level: r.level.getName(), logger: r.loggerName, method: r.sourceMethodName, msg: r.message, thrown: !!r.thrown }));
      let saved = null; try { const r = window.__crud && window.__crud.withModelTrx ? window.__crud.withModelTrx((qq) => qq('SELECT count(*) AS n FROM c_orderline WHERE m_product_id=' + pid)) : null; saved = r && r[0] ? Number(r[0].n) : null; } catch (e) { saved = 'err ' + e.message; }
      return { status: sm ? sm.textContent : null, err: sm ? sm.getAttribute('data-error') : null, spans, retrieve: window.CLog.CLogger.retrieveError(), recs, saved };
    }, PRODUCT);
    out.errs = errs;
  } finally { await br.close(); srv.close(); }
  return out;
}

(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§SRS verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const L = legacyWords(); if (!L.m) { say('§SRS verdict=INCONCLUSIVE judged=0 why=the legacy DB is not reachable (the words are its own; never typed here)'); process.exit(2); }
  // the seed's facts (sqlite3 CLI, read-only)
  const seed = (sql) => cp.execFileSync('sqlite3', [path.join(ERP, 'ad_seed.db'), sql], { encoding: 'utf8' }).trim();
  const prod = seed('SELECT value||char(9)||name FROM m_product WHERE m_product_id=' + PRODUCT).split('\t'), plName = seed('SELECT name FROM m_pricelist WHERE m_pricelist_id=101');
  const unpriced = seed('SELECT count(*) FROM m_productprice WHERE m_pricelist_version_id=104 AND m_product_id=' + PRODUCT);
  say('§SRS-CASE product=' + PRODUCT + ' "' + prod.join(' - ') + '" pricelist=101 "' + plName + '" rows_on_version_104=' + unpriced + ' legacy_words=' + L.from);
  const o = await probe(PW, null);
  const d = o.order && o.order.dateordered ? o.order.dateordered.slice(0, 10).split('-') : null, date = d ? d[1] + '/' + d[2] + '/' + d[0] : '?';
  const want = L.m.Error.replace(/\s+$/, '') + ' ' + L.m.ProductNotOnPriceList + ' -> ' + L.e.Line + ':10, ' + L.e.M_Product_ID + ': ' + prod[0] + ' - ' + prod[1] + ', ' + L.e.M_PriceList_ID + ': ' + plName + ', Date: ' + date;
  say('§SRS-RUN ' + JSON.stringify({ order: o.order, lineDefault: o.lineDefault, status: o.page.status, err: o.page.err, spans: o.page.spans, saved: o.page.saved }).slice(0, 900));
  o.page.recs.forEach((r) => say('  §SRS-RECORD ' + JSON.stringify(r).slice(0, 260)));
  check('S0-case-real', 'the case is real missing data: no price row for the product on version 104 of the Standard list (nothing planted)', unpriced === '0', { unpriced });
  check('S1-status', 'the status line, error style, == "' + want + '"', o.page.status === want && o.page.err === '1', { got: o.page.status, err: o.page.err });
  check('S2-consumed', 'the saved error was read by the window (retrieveError() is null afterwards)', o.page.retrieve === null, o.page.retrieve);
  check('S3-no-key', 'no field error span carries "model.beforeSave:" or the bare key', !o.page.spans.some((t) => /model\.beforeSave|^ProductNotOnPriceList$/.test(t)), o.page.spans);
  const r1 = o.page.recs.find((r) => r.logger === 'org.compiere.model.MOrderLine' && r.method === 'save' && r.level === 'WARNING' && /^beforeSave - MOrderLine\[/.test(r.msg) && r.thrown);
  const r2 = o.page.recs.find((r) => r.logger === 'org.compiere.model.GridTable' && r.method === 'fireDataStatusEEvent' && r.level === 'WARNING' && r.msg === 'Error - ' + want.replace(/^Error: /, ''));
  check('S4-logged', 'the twin logger holds legacy\'s two records: MOrderLine.save "beforeSave - MOrderLine[...]" + trace, GridTable.fireDataStatusEEvent "Error - <info>"', !!r1 && !!r2, { r1: !!r1, r2: !!r2, n: o.page.recs.length });
  check('S5-line-default', 'the new line\'s Line defaulted to 10 (the @SQL= default ran before the datatype default)', o.lineDefault === '10', { line: o.lineDefault });
  check('S6-refused', 'the line was not saved (no c_orderline row for the product)', o.page.saved === 0, { saved: o.page.saved });
  check('S-no-page-errors', 'no page error', o.errs.length === 0, o.errs.slice(0, 3));
  let mut = '';
  if (process.env.SRS_MUTANTS === '1') {
    const base = { j: T.judged, f: T.failed }, res = [];
    const m1 = await probe(PW, { '/erp/crud_overlay.js': (s) => s.replace('if (rt) { if (s0) s0.textContent = \'\'; _statusLineError(rt); toast(rt); }', 'if (rt) { if (s0) s0.textContent = \'\'; toast(rt); }') });
    res.push(m1.page.status !== want); say('§SRS-MUTANT M1 status-write-removed caught=' + (m1.page.status !== want ? 'Y' : 'N') + ' status="' + m1.page.status + '"');
    const m2 = await probe(PW, { '/erp/crud_core.js': (s) => s.replace("if (!Object.prototype.hasOwnProperty.call(spec, 'default') && !sqlDefault) {", "if (!Object.prototype.hasOwnProperty.call(spec, 'default')) {") });
    res.push(m2.lineDefault !== '10'); say('§SRS-MUTANT M2 sql-deferral-removed caught=' + (m2.lineDefault !== '10' ? 'Y' : 'N') + ' line=' + m2.lineDefault);
    T.judged = base.j; T.failed = base.f; mut = ' mutants=' + res.filter(Boolean).length + '/2'; if (res.some((x) => !x)) T.failed++;
  }
  const V = !T.judged ? 'INCONCLUSIVE' : T.failed ? 'FAIL' : 'PASS';
  say('§SRS VERDICT ' + V + ' judged=' + T.judged + ' failed=' + T.failed + mut + (T.keys.length ? ' failing=' + T.keys.join(',') : ''));
  process.exit(V === 'PASS' ? 0 : 1);
})().catch((e) => { say('§SRS VERDICT FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
