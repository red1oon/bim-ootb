#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DOOR-DROP (bim-compiler prompts/SHEET_FRONT_DOOR.md §29.5, slice 1+2: a marked workbook dropped on the ERP becomes a draft with the file attached). READ THE LOG after every run:
//   every verdict is a §DOORDROP line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged (no browser = nothing of the page is judged). A mutant that makes its case THROW is CRASHED, not a kill.
// WHAT IS JUDGED: headless Chromium on the REAL erp/idempiere.html served from this tree; a synthetic DragEvent carrying a real File (the drop event reaches the page the way a user's drop does; a real OS drag is NOT
//   reproduced here). Every claim reads what the user would see (the window's grid rows + record ids, the form, the line tab, the Attachment dialog's own list, the Home screen's count, the words on screen) AND the books.
// LEGACY FACTS the claims lean on (cited, never softened): Import Invoice default DocAction PR -> In Progress, nothing posted (ImportInvoice.java:53, MInvoice.prepareIt / MInvoice.java:1811-1814; AD_Process_Para 207 default);
//   organisation * refused by Import Invoice ("Invalid Org": a document needs a real AD_Org_ID); a second invoice of the same DocumentNo / partner / type refused by legacy's unique index
//   c_invoice_documentno_target (psql: pg_indexes c_invoice); AD_Attachment (AD_Table_ID 254, Record_ID, Title 'zip' = AttachmentDBSystem), toolbar Attachment (AD_ToolBarButton 200039);
//   Home "Unprocessed Documents" = PA_DocumentStatus 200005 over RV_Unprocessed with CreatedBy=@#AD_User_ID@ (MDocumentStatus.java); a window's own Complete = the DocAction bar.
// SPEC (claims, each names the issue it exposes and can fail):
//   D1 DRAFT     one drop -> ONE new invoice In Progress, Posted N, Processed N, 0 Fact_Acct rows, lines + totals == the node oracle's fingerprint; the dragover and drop were taken (default cancelled)  -> nothing / two / a completed document
//   D2 WINDOW    the standard Invoice window is in front on that record, with NO Find panel over the form (count of #idmp-find-ov / #idmp-find-mask = 0): tabs = the dictionary's, form = the draft, grid row id = the committed id, the line tab shows the 2 lines WITHOUT Save;
//                (after a reload) the window's own Complete completes + posts the entries the §24 oracle makes                                         -> in the books but not in the window / a door-only button
//   D3 ATTACHED  the Attachment dialog's own list names the dropped file, its size is shown, the bytes read back == the dropped bytes, the row is C_Invoice + this record, Title zip     -> the file is not kept with the record
//   D4 REFUSALS  each of: not logged in, organisation *, no marks (workbook without _door_tags, a text file, a PDF), the engine's own refusals (subtotal off, unknown partner, a CO template), a duplicate DocumentNo
//                -> its words on screen, 0 ops committed, 0 attachment, the books unchanged; several files in one drop are each judged on their own  -> a refusal that commits / leaves a trace / says nothing
//   D5 LAZY      nothing of the door is requested before a drop; the first drop's cost (requests, bytes, ms, heap) is a § line                         -> every user pays for a feature they did not use
//   D6 ZONES     the existing drop zones that the page can reach still take their own drops with the overlay listening (the overlay stays out; the zone answers)   -> the new listener breaks an old drop zone
//   D7 RELOAD    after a reload the draft and its attachment are still there                                                                          -> kept in memory only
//   D10 DIALOG   an unknown partner and two unknown products: ONE dialog BEFORE any op (0 groups while it is open, books unchanged), naming all three in plain words, keyboard reachable             -> master data written without asking
//   D11 CANCEL   Escape = Cancel: 0 ops, no partner, no product, no draft, no attachment, counts + op-log size unchanged, the line says nothing was created                                          -> a Cancel that still writes
//   D12 OK       OK: the products, then the partner with its location and contact, then the draft, then the attachment - legacy's own commit order, each a signed group; every created row equals what legacy gives (the
//                defaults are read from the Java, cited in the claims; the oracle comparison against the legacy pilot is INCONCLUSIVE, said so); the standard windows show the new partner and product    -> invented defaults / a half-made document
//   D13 KNOWN    all known: NO dialog, slice 1's shape and fingerprint unchanged                                                                                                                    -> every drop asks
//   D8 ACTIVITY  Home "Unprocessed Documents" rises by one after the drop and falls after Complete, read from the Home screen                         -> the user cannot see the new document waiting
// MUTANTS (DOORDROP_MUTANTS=1; each rewrites the file the page is served, the text must match exactly once, else NOT-APPLIED; a child run must print FAIL for its case without a throw):
//   M1 the drop does nothing (D1) · M2 a second draft per drop (D1) · M3 the draft is completed by the drop (D1) · M4 the attachment skipped (D3) · M5 a refusal that commits (D4)
//   M6 the dialog skipped (D10) · M7 Cancel still writes (D11) · M8 a default invented (a staged product of another type, D12) · M9 the product import skipped (D12)
//   M10-M13 the PDF drop (P1/P5/P7/P3) · M14 pdf_open.js loaded AT BOOT (P8 lazy must FAIL on the local-server instrument AND the resource-timing instrument: proves the timing instrument can see a request)
// LIVE (§35, SHEET_FRONT_DOOR.md): DOORDROP_BASE=<site url> judges the live site. P8 counts PDF files with two instruments: SERVER (local only) and TIMING (a PerformanceObserver installed before any page script, buffer enlarged).
//   MEASURED 2026-11-29 (DOORDROP_NOBUF=1 DOORDROP_ONLY=P8, live): performance.getEntriesByType('resource') is stuck at 250 entries (resourcetimingbufferfull fired 36-49 times) so it lists 0 of the 8 PDF files the drop
//   fetched as script tags (7 of them through the ERP's service worker); the observer sees all 8. A count an instrument cannot take (the page's own cost line says N requests, timing lists < 5) is INCONCLUSIVE and the verdict is PASS-PARTIAL.
// "FAILS BEFORE": DOORDROP_NO_OVERLAY=1 serves boot.js without the overlay in its list: D1 must FAIL.
// Command: env -u DBUS_SESSION_BUS_ADDRESS node erp/tests/witness_door_drop.js      (DOORDROP_MUTANTS=1 adds the mutant sweep; DOORDROP_SKIP_OLD=1 skips the regression list)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http'), crypto = require('crypto');
var ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..');
var BASE = process.env.DOORDROP_BASE ? String(process.env.DOORDROP_BASE).replace(/\/*$/, '/') : '', MUTANT = process.env.DOORDROP_MUTANT || '', NO_OVERLAY = process.env.DOORDROP_NO_OVERLAY === '1', ONLY = (process.env.DOORDROP_ONLY || '').split(',').filter(Boolean);
if (!process.env.SQLJS) process.env.SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
var _log = console.log; console.log = function () { /* the kernel's own lines: the pages' are captured per page */ };
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 }, INCONC = [];   // INCONC: claims the instrument could not judge (§35) - printed, and they turn PASS into PASS-PARTIAL
function J(x) { return JSON.stringify(x); }
function on(cs) { return !ONLY.length || ONLY.indexOf(cs) >= 0; }
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, threw: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §DOORDROP-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 1100)));
}
async function guard(cs, key, rule, fn) { try { await fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.stack || e.message) || String(e))); CASES[cs].threw++; } }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, threw: 0 }; var v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : INCONC.some(function (k) { return k.indexOf(cs + '.') === 0; }) ? 'PASS-PARTIAL' : 'PASS'; say('§DOORDROP-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + ' threw=' + c.threw + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function cents(x) { return Math.round(Number(x) * 100); }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }

var K = require(path.join(ERP, 'ws_kernel.js')), AP = require(path.join(ERP, 'ad_process.js')), XLSX = require(path.join(ERP, 'xlsx.mini.min.js')), SAMPLE = require(path.join(ERP, 'sheet_addin/sample_invoice.js'));
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'doordrop-')), DATE = '2026-11-20', DOCNO = 'DROP-0001';
var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103 };
function wbBytes(o) { var wb = SAMPLE.build(XLSX, o || {}); return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })); }

// a workbook for slice 2b: an invoice whose partner and products are NOT in the books, with the optional header cells legacy's Import Invoice reads to create a partner (SHEET_FRONT_DOOR.md 29.8).
function mdBytes(o) {
  o = o || {};
  var tpl = JSON.parse(JSON.stringify(SAMPLE.TPL)); Object.assign(tpl.header, { partnername: 'B4', countrycode: 'B5', address1: 'D4', city: 'D5', postal: 'D6', contactname: 'F4', email: 'F5', phone: 'F6' });
  var lines = o.lines || [{ product: 'MD-PRD-1', description: 'MD Product One', qty: 2, price: 5 }, { product: 'MD-PRD-2', description: 'MD Product Two', qty: 4, price: 5 }];
  var wb = SAMPLE.build(XLSX, { docno: o.docno || 'MD-0001', partner: o.partner || 'MD-NEWBP', tpl: tpl, lines: lines, grandtotal: null }), ws = wb.Sheets.Invoice;
  var put = function (a, v) { ws[a] = { t: 's', v: v }; };
  put('B4', o.name || 'MD New Partner Sdn Bhd'); put('B5', o.country || 'FR'); put('D4', '1 Rue du Test'); put('D5', 'Testville'); put('D6', '75001');
  put('F4', o.contact || 'Mia Contact'); put('F5', o.email || 'mia@md-newbp.example.test'); put('F6', '555-0199');
  put('A4', 'Name'); put('A5', 'Country'); put('C4', 'Address'); put('C5', 'City'); put('C6', 'Postal'); put('E4', 'Contact'); put('E5', 'E-mail'); put('E6', 'Phone');
  return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
function noTags(o) { var wb = SAMPLE.build(XLSX, o || {}); var i = wb.SheetNames.indexOf('_door_tags'); wb.SheetNames.splice(i, 1); delete wb.Sheets._door_tags; wb.Workbook.Sheets.splice(i, 1); return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })); }

// ── mutants: a rewritten copy of the served file(s) ──
var MUT = [
  { name: 'M1-drop-does-nothing', kills: 'D1', file: 'erp/overlay/door_drop.js', edits: [['    take(e.dataTransfer.files);', '    void e;']] },
  { name: 'M2-second-draft-per-drop', kills: 'D1', file: 'erp/overlay/door_drop.js',
    edits: [["      res = await shim.fileIt();", "      res = await shim.fileIt(); await (async function () { delete wb.Sheets.Invoice.F2; try { await window.SheetAddin.create(host, { SheetDoor: window.SheetDoor, runner: runner({}) }).fileIt(); } catch (e) { /* mutant */ } })();"]] },
  { name: 'M3-draft-completed-by-the-drop', kills: 'D1', file: 'erp/sheet_door.js', edits: [["{ params: { AD_Client_ID: C, AD_Org_ID: O }, stopAt: stopAt }", "{ params: { AD_Client_ID: C, AD_Org_ID: O, DocAction: 'CO' }, stopAt: stopAt }"]] },
  { name: 'M4-attachment-skipped', kills: 'D3', file: 'erp/overlay/door_drop.js', edits: [["att = await attach(rec, at, file, bytes);", "att = { ok: true }; void attach;"]] },
  { name: 'M5-refusal-commits', kills: 'D4', file: 'erp/overlay/door_drop.js',
    edits: [["box = { r: r, ops: r.ok ? trx.groupOps() : [], log: trx.log };", "box = { r: r, ops: trx.groupOps(), log: trx.log };"], ["      if (r.ok) {\n        var cr = await commit(box.ops); out.cr = cr;", "      if (true) {\n        var cr = await commit(box.ops); out.cr = cr;"]] },
  { name: 'M6-dialog-skipped', kills: 'D10', file: 'erp/overlay/door_drop.js', edits: [["if (!(await ask(fileName, r.needs))) {", "if (false) {"]] },
  { name: 'M7-cancel-still-writes', kills: 'D11', file: 'erp/overlay/door_drop.js', edits: [["if (!(await ask(fileName, r.needs))) { out.cancelled = true; return fail({ writes: [], checks: [] }, 'cancelled'); }", "if (!(await ask(fileName, r.needs))) { out.cancelled = true; }"]] },
  { name: 'M8-default-invented', kills: 'D12', file: 'erp/sheet_door.js', edits: [["i_isimported: 'N', value: u.value, name: u.name }", "i_isimported: 'N', value: u.value, name: u.name, producttype: 'S' }"]] },
  { name: 'M9-product-import-skipped', kills: 'D12', file: 'erp/overlay/door_drop.js', edits: [["var steps = [r.needs.products.length ? 'products' : null,", "var steps = [null,"]] },
  // slice B (§34.3): the four mutants of the PDF drop
  { name: 'M10-printed-page-not-read-again', kills: 'P1', file: 'erp/overlay/door_drop.js',
    edits: [["return { tpl: tpl2, cells: E.cells };", "return { tpl: tpl2, cells: window.DoorMarks.cells(tpl, { sheet: c.snap && c.snap.Report ? Object.keys(c.snap.Report).reduce(function (o, a) { o[a] = { text: String(c.snap.Report[a].v) }; return o; }, {}) : {} }) };"]] },
  { name: 'M15-only-the-first-page-read', kills: 'P10', file: 'erp/overlay/door_drop.js', edits: [["(memo[q] = window.ReportReader.read(r.items, { page: q, textCells: true }))", "(memo[q] = window.ReportReader.read(r.items, { page: page, textCells: true }))"]] },
  { name: 'M11-history-check-skipped', kills: 'P5', file: 'erp/overlay/door_drop.js', edits: [["var c = await window.PdfHistory.check(window.SheetHistory, window.ReportReader, r.history, r.items);", "var c = { state: 'ok', entries: 0 };"]] },
  { name: 'M12-use-does-not-use', kills: 'P7', file: 'erp/overlay/door_drop.js', edits: [["cells = Object.assign({}, cells0); cells[tpl.header.partner] = same.rows[0].value; out.used", "cells = Object.assign({}, cells0); out.used"]] },
  { name: 'M13-pdf-not-attached', kills: 'P3', file: 'erp/overlay/door_drop.js', edits: [["att = await attach(rec, at, file, bytes);", "att = { ok: true }; void attach;"]] },
  // §35: the witness of the witness for the instruments - a page that loads pdf_open.js AT BOOT (before any drop): P8 lazy must FAIL on BOTH instruments (the local server's log AND the page's resource timing), else the timing instrument cannot see a request
  { name: 'M14-pdf-file-loaded-at-boot', kills: 'P8', file: 'erp/overlay/door_drop.js', edits: [["log('§DOOR-DROP overlay ready (nothing loaded until a file is dropped)');", "loadScript('../../pdf/pdf_open.js'); log('§DOOR-DROP overlay ready (nothing loaded until a file is dropped)');"]], needFail: ['lazy', 'lazy-server', 'lazy-timing'] },
  // §53 (P11): the file's identity
  { name: 'M16-identity-not-kept', kills: 'P11', file: 'erp/overlay/door_drop.js', edits: [["    at.note = identityNote(sha, root);", "    at.note = '';"]] },
  { name: 'M17-identity-lookup-skipped', kills: 'P11', file: 'erp/overlay/door_drop.js', edits: [["prior = priorFile(sha, root);", "prior = null;"]] },
  { name: 'M18-status-ignored', kills: 'P11', file: 'erp/overlay/door_drop.js', edits: [["if (r.status === 'VO' || r.status === 'RE') continue;", "void 0;"]] },
  { name: 'M19-history-root-ignored', kills: 'P11', file: 'erp/overlay/door_drop.js', edits: [["if (!hits.length && root) {", "if (false) {"]] },
  { name: 'M20-completed-treated-as-draft', kills: 'P11', file: 'erp/overlay/door_drop.js', edits: [["if (ST_DONE[r.status]) return", "if (false) return"]] },
  { name: 'M0-overlay-not-in-the-list', kills: 'D1', file: 'erp/overlay/boot.js', edits: [[/, 'door_drop\.js\?v=[0-9a-f]{8}'\];/, '];']], failsBefore: true }
];
var ACTIVE = MUT.filter(function (m) { return m.name === MUTANT; })[0] || (NO_OVERLAY ? MUT[5] : null);
var TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.db': 'application/octet-stream', '.sql': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.xlsx': 'application/octet-stream' };
var NET = { requests: 0, notGet: [], mutantApplied: null, urls: [] };   // urls: every file the local server handed out, in order (the ERP's service worker fetches for the page, so the page's own request events do not see them all)
function serve() {
  if (BASE) return Promise.resolve({ srv: { close: function () { /* a live site: nothing to stop */ } }, base: BASE });   // DOORDROP_BASE=<site url>: the same claims against the live site (no mutants, no local-only claims)
  return new Promise(function (res) {
    var srv = http.createServer(function (req, rsp) {
      var rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
      if (req.method !== 'GET') { NET.notGet.push(req.method + ' ' + rel); req.resume(); rsp.writeHead(405); rsp.end(); return; }
      var f = path.join(ROOT, rel);
      if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rsp.writeHead(404); rsp.end(); return; }
      var body = fs.readFileSync(f);
      if (ACTIVE && rel === ACTIVE.file) {
        var txt = body.toString('utf8'), ok = true;
        ACTIVE.edits.forEach(function (e) { var n = e[0] instanceof RegExp ? (txt.match(new RegExp(e[0].source, 'g')) || []).length : txt.split(e[0]).length - 1; if (n !== 1) ok = false; });
        NET.mutantApplied = ok ? 1 : 0;
        if (ok) { ACTIVE.edits.forEach(function (e) { txt = txt.replace(e[0], function () { return e[1]; }); }); body = Buffer.from(txt); }
      }
      NET.requests++; if (req.headers['sec-fetch-dest'] !== 'empty') NET.urls.push(rel);   // Sec-Fetch-Dest 'empty' = a fetch() with no destination: the service worker's install precache (SHEET_FRONT_DOOR §53.3), not the page asking for a script/worker
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' }); rsp.end(body);
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }); });
  });
}

// ── node side: the oracles (rows straight into I_Invoice + AD_Process 207, no door) ──
async function fingerprint(q, docno) {   // C_Invoice + lines + Fact_Acct, ids stripped; q sync (node) or async (a page)
  var inv = await q('SELECT * FROM c_invoice WHERE documentno=?', [docno]), out = [];
  for (var n = 0; n < inv.length; n++) {
    var i = inv[n];
    var ls = await q('SELECT line, m_product_id, c_charge_id, qtyinvoiced, priceactual, linenetamt, c_tax_id, description FROM c_invoiceline WHERE c_invoice_id=? ORDER BY line', [i.c_invoice_id]);
    var fa = await q('SELECT account_id, amtacctdr, amtacctcr FROM fact_acct WHERE ad_table_id=318 AND record_id=? ORDER BY account_id, amtacctdr, amtacctcr', [i.c_invoice_id]);
    out.push({ h: [i.c_bpartner_id, i.c_doctype_id, i.issotrx, i.documentno, String(i.dateinvoiced).slice(0, 10), i.docstatus, i.totallines, i.grandtotal, i.c_currency_id, i.posted], l: ls, f: fa });
  }
  return J(out);
}
function oracleRun(k, docno, docAction, lines) {   // lines: another invoice's lines (default the sample's two)
  var rows = (lines || SAMPLE.LINES).map(function (l) { return { i_isimported: 'N', qtyordered: String(l.qty), issotrx: 'Y', doctypename: 'AR Invoice', iso_code: 'USD', bpartnervalue: 'C&W', dateinvoiced: DATE + ' 00:00:00', dateacct: DATE + ' 00:00:00', documentno: docno, productvalue: l.product, description: l.description, priceactual: String(l.price) }; });
  return k.inTrx(S, { ws: 'oracle' }, function (trx, ML) {
    for (var i = 0; i < rows.length; i++) { var sv = ML.save(trx, 'i_invoice', null, ML.newPO(trx, 'i_invoice', rows[i])); if (!sv.ok) return { ok: false, error: sv.error }; }
    var prm = { AD_Client_ID: 11, AD_Org_ID: 11 }; if (docAction) prm.DocAction = docAction;
    var p = AP.runInTrx(trx, 207, { params: prm }); return { ok: p.ok, error: p.summary };
  });
}

// ── browser side ──
var PUP = null; try { PUP = require(process.env.DOORDROP_PUPPETEER || path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); } catch (e) { PUP = null; }
var B = { browser: null, base: null, external: [], pageErrors: [] };
async function newPage(ctx, rel) {
  var page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 810 });
  if (!BASE) await page.setBypassServiceWorker(true);   // SHEET_FRONT_DOOR §53.3: the worker now precaches the door's files, so it would answer a page's script request from its cache and the local server could not see it (P8's server instrument); offline is W-DOOR-OFFLINE's claim, not this one
  page.__reqs = []; page.__log = [];
  // §35 (SHEET_FRONT_DOOR.md): the page's resource-timing buffer holds 250 entries by default and the ERP loads more than that before a drop, so the files of a LATER drop fall off the end of
  // performance.getEntriesByType('resource'). Two instruments that do not depend on that buffer, installed before any page script runs: a bigger buffer, and an observer that keeps every entry as it arrives.
  await page.evaluateOnNewDocument(function (noBuf) {
    try { window.__rtAll = []; window.__rtFull = 0; window.__rtSeen = {};
      new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { window.__rtAll.push({ n: e.name, i: e.initiatorType, sw: e.workerStart || 0 }); }); }).observe({ type: 'resource', buffered: true });
      performance.addEventListener('resourcetimingbufferfull', function () { window.__rtFull++; });
      if (!noBuf) performance.setResourceTimingBufferSize(100000); } catch (e) { window.__rtErr = String(e && e.message || e); }
  }, process.env.DOORDROP_NOBUF === '1');   // DOORDROP_NOBUF=1: the measurement mode - leave the default 250-entry buffer so the OLD reading can be compared with the new one
  page.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) page.__log.push(t); });
  page.on('pageerror', function (e) { B.pageErrors.push(String(e && e.message).slice(0, 200)); });
  await page.setRequestInterception(true);
  page.on('request', function (rq) { var u = rq.url(); page.__reqs.push(rq.method() + ' ' + u); if (u.indexOf(B.base) !== 0 && !/^(data|blob):/.test(u)) { B.external.push(rq.method() + ' ' + u.slice(0, 120)); return rq.abort(); } rq.continue(); });
  if (rel) await page.goto(B.base + rel, { waitUntil: 'load', timeout: 120000 });
  return page;
}
function logOf(page, re, from) { return page.__log.slice(from || 0).filter(function (l) { return re.test(l); }); }
async function waitLog(page, re, from, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 120000)) { var l = logOf(page, re, from); if (l.length) return l[l.length - 1]; await sleep(100); } throw new Error('no page line ' + re + ' within ' + (ms || 120000) + ' ms; last lines: ' + page.__log.slice(-6).join(' | ').slice(0, 600)); }
function erpQ(page) { return function (sql, params) { return page.evaluate(function (s, p) { var st = window.__idmpDb.prepare(s), out = []; try { if (p && p.length) st.bind(p); while (st.step()) { var o = st.getAsObject(), r = {}; for (var k in o) r[k.toLowerCase()] = o[k]; out.push(r); } } finally { st.free(); } return out; }, sql, params || []); }; }
function erpQT(page) { return function (sql, params) { return page.evaluate(function (s, p) { return window.__crud.withTipQuery(function (q) { return q(s, p || []); }); }, sql, params || []); }; }   // base + the signed tip: the committed state the user sees
async function erpOpen(ctx, rel) { var page = await newPage(ctx, rel); await waitLog(page, /^§IDEMPIERE boot db=/, 0, 180000); await waitLog(page, /^§DOOR-DROP overlay ready/, 0, 60000).catch(function () { page.__noOverlay = true; }); return page; }
async function erpLogin(page, org) {   // the page's own login card: GardenWorld / GardenAdmin; org = the AD_Org_ID to pick on step 2 (omit: the card's default, which is *)
  var pick = function (list, nm) { return page.evaluate(function (l, n) { var e = Array.prototype.filter.call(document.querySelectorAll(l + ' .idmp-login-user'), function (x) { var m = x.querySelector('.nm'); return m && m.textContent.trim() === n; })[0]; if (e) e.click(); return !!e; }, list, nm); };
  await page.waitForFunction(function () { return document.getElementById('idmp-login').style.display === 'flex'; }, { timeout: 60000 });
  if (await pick('#idmp-login-clients', 'GardenWorld')) await sleep(300);
  await page.waitForFunction(function () { return document.querySelectorAll('#idmp-login-users .idmp-login-user').length > 0; }, { timeout: 30000 });
  if (!(await pick('#idmp-login-users', 'GardenAdmin'))) throw new Error('GardenAdmin is not on the login card');
  await page.waitForFunction(function () { var e = document.getElementById('idmp-login-step2'); return e && e.style.display !== 'none'; }, { timeout: 30000 });
  if (org) await page.evaluate(function (o) { var s = document.getElementById('idmp-login-org'); s.value = String(o); s.dispatchEvent(new Event('change')); }, org);
  await page.click('#idmp-login-ok');
  await page.waitForFunction(function () { var t = document.getElementById('idmp-tree'); return t && t.children.length > 0; }, { timeout: 60000 });
  await page.evaluate(function () { return new Promise(function (r) { window.__crud.withSidecar(function () { r(1); }); }); });
  await sleep(1500);
}
// a synthetic drop of REAL Files on `sel`: dragenter, dragover, drop; returns whether the page took each (a taken event is default-cancelled: the browser would not open the file in place of the ERP)
async function dropFiles(page, files, sel) {
  return page.evaluate(function (fs, s) {
    var dt = new DataTransfer(); fs.forEach(function (f) { var u = Uint8Array.from(atob(f.b64), function (c) { return c.charCodeAt(0); }); dt.items.add(new File([u], f.name, { type: f.type || '' })); });
    var el = document.querySelector(s) || document.body, r = {};
    ['dragenter', 'dragover', 'drop'].forEach(function (n) { r[n] = !el.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); });
    return r;
  }, files.map(function (f) { return { name: f.name, type: f.type, b64: f.bytes.toString('base64') }; }), sel || 'body');
}
async function waitDone(page, names, from) { for (var i = 0; i < names.length; i++) await waitLog(page, new RegExp('^§DOOR-DROP file="' + names[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '" bytes=\\d+ state='), from, 90000); await sleep(400); }
function noteRows(page) { return page.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#door-drop-note [data-door-drop-file]'), function (r) { return { file: r.getAttribute('data-door-drop-file'), state: r.getAttribute('data-state'), text: r.textContent }; }); }); }
async function sig(page) {   // everything a refused drop could leave a trace in: rows (tip), the op log, the attachments
  var q = erpQT(page), o = {}, ts = ['c_invoice', 'c_invoiceline', 'c_invoicetax', 'fact_acct', 'i_invoice', 'ad_attachment', 'c_order'];
  for (var i = 0; i < ts.length; i++) o[ts[i]] = Number((await q('SELECT count(*) AS n FROM ' + ts[i], []))[0].n);
  o.ops = await page.evaluate(function () { var d = window.__crud.kernelDb(); var r = d ? d.exec('SELECT count(*) FROM kernel_ops') : []; return r.length ? Number(r[0].values[0][0]) : -1; });
  return J(o);
}
async function snap(page) {
  return page.evaluate(function () {
    var cellsOf = function (tr) { var o = {}; Array.prototype.forEach.call(tr.querySelectorAll('td[data-ad-col]'), function (td) { o[td.getAttribute('data-ad-col')] = td.textContent.trim(); }); return o; };
    var form = {}; Array.prototype.forEach.call(document.querySelectorAll('#idmp-inline-mount input[data-col], #idmp-inline-mount select[data-col]'), function (e) { form[e.getAttribute('data-col')] = e.value; });
    return { tabs: Array.prototype.map.call(document.querySelectorAll('#idmp-tabstrip .idmp-adtab'), function (e) { return e.textContent.trim(); }), wins: Array.prototype.map.call(document.querySelectorAll('#idmp-wintabs .idmp-wintab .lbl'), function (e) { return e.textContent.trim(); }),
      active: (document.querySelector('#idmp-tabstrip .idmp-adtab.active') || { textContent: '' }).textContent.trim(),
      rows: Array.prototype.map.call(document.querySelectorAll('tr[data-ad-record]'), function (tr) { return { table: tr.getAttribute('data-ad-table'), id: tr.getAttribute('data-ad-record'), cells: cellsOf(tr) }; }),
      form: form, status: document.getElementById('idmp-status-main').textContent, finds: document.querySelectorAll('#idmp-find-ov').length + document.querySelectorAll('#idmp-find-mask').length };   // finds: a Find panel on screen (W-ZOOM-REOPEN: a form under a stale panel is not 'the form is shown')
  });
}
async function grid(page) { var s = await snap(page); if (!s.rows.length) { await page.click('#idmp-toolbar [data-tb="toggle"]'); await sleep(900); s = await snap(page); } return s; }
async function tab(page, name) {
  var ok = await page.evaluate(function (n) { var e = Array.prototype.filter.call(document.querySelectorAll('#idmp-tabstrip .idmp-adtab'), function (x) { return x.textContent.trim() === n; })[0]; if (e) e.click(); return !!e; }, name);
  if (!ok) throw new Error('no tab ' + name);
  await page.waitForFunction(function (n) { return (document.querySelector('#idmp-tabstrip .idmp-adtab.active') || { textContent: '' }).textContent.trim() === n; }, { timeout: 20000 }, name); await sleep(1100);
}
async function homeCount(page, label) {   // the Home screen's tile, as the user reads it
  await page.waitForFunction(function () { return !!document.querySelector('#idmp-home .ds'); }, { timeout: 60000 }); await sleep(1800);
  return page.evaluate(function (l) { var t = Array.prototype.filter.call(document.querySelectorAll('#idmp-home .ds'), function (x) { var d = x.querySelector('.dl'); return d && d.textContent.trim() === l; })[0]; return t ? Number(t.getAttribute('data-ds-count')) : null; }, label);
}
async function closeWindow(page) { await page.evaluate(function () { var x = document.querySelector('#idmp-wintabs .idmp-wintab.active .x'); if (x) x.click(); }); await page.waitForFunction(function () { return !!document.getElementById('idmp-placeholder'); }, { timeout: 20000 }); }

(async function main() {
  say('§DOORDROP-LOAD tree=' + ROOT + ' mutant=' + (MUTANT || (NO_OVERLAY ? 'M0 (fails-before run)' : 'none')) + ' only=' + (ONLY.join(',') || 'all') + ' puppeteer=' + (PUP ? 'yes' : 'NO (the page judges nothing)'));
  var W1 = wbBytes({ docno: DOCNO }), FACTS_CO = [], FP_DIRECT = '[]', oracleOk = false;
  if (on('D1') || on('D2')) {
    var KO = await K.load(), oRun = oracleRun(KO, DOCNO); FP_DIRECT = await fingerprint(KO.q, DOCNO);
    var oInv = KO.one('SELECT docstatus, posted FROM c_invoice WHERE documentno=?', [DOCNO]) || {};
    oracleOk = oRun.ok && FP_DIRECT !== '[]' && oInv.docstatus === 'IP' && oInv.posted === 'N';
    var KC = await K.load(), cRun = oracleRun(KC, DOCNO, 'CO');   // the entries a Complete makes (the §24 oracle: Import Invoice with DocAction CO)
    FACTS_CO = KC.q('SELECT account_id AS a, amtacctdr AS d, amtacctcr AS c FROM fact_acct WHERE ad_table_id=318 AND record_id=(SELECT c_invoice_id FROM c_invoice WHERE documentno=?) ORDER BY account_id, amtacctdr, amtacctcr', [DOCNO]).map(function (r) { return [Number(r.a), cents(r.d), cents(r.c)]; });
    say('§DOORDROP-ORACLE direct(default DocAction) ok=' + oRun.ok + ' status=' + J(oInv) + ' fingerprintBytes=' + FP_DIRECT.length + ' completeOracle ok=' + cRun.ok + ' factRows=' + FACTS_CO.length);
  }
  var srv = await serve(); B.base = srv.base;
  if (PUP) B.browser = await PUP.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, process.env); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });

  if (B.browser) {
    var c1 = await B.browser.createBrowserContext(), p1 = null, ID = null, WIN = null, u0 = null, EQ = null, EQT = null, dictTabs = [], sig0 = null, fromLog = 0;
    // ═════════ S1: login (HQ), the Home count, then ONE drop ═════════
    var needS1 = ['D1', 'D2', 'D3', 'D5', 'D7', 'D8'].some(on);
    if (needS1) await guard('D1', 'boot', 'the ERP page boots with the overlay listening and logs in', async function () {
      p1 = await erpOpen(c1, 'erp/idempiere.html'); await erpLogin(p1, 11); EQ = erpQ(p1); EQT = erpQT(p1);
      WIN = (await EQ("SELECT AD_Window_ID AS w FROM AD_Table WHERE lower(TableName)='c_invoice'", []))[0].w;   // the dictionary's window of the table: the sales side (the sample is an AR invoice)
      dictTabs = (await EQ("SELECT Name AS n FROM AD_Tab WHERE AD_Window_ID=? AND IsActive='Y' ORDER BY SeqNo", [WIN])).map(function (r) { return r.n; });
      u0 = on('D8') ? await homeCount(p1, 'Unprocessed Documents') : null; sig0 = await sig(p1);
    });
    if (p1) {
      var scriptsBefore = await p1.evaluate(function () { return { xlsx: typeof window.XLSX, sd: typeof window.SheetDoor, shim: typeof window.SheetAddin, dd: typeof window.DoorDrop }; });
      var reqsBefore = p1.__reqs.filter(function (r) { return /sheet_door|host_shim|xlsx_host|excel_host|xlsx\.mini/.test(r); });
      say('§DOORDROP-BEFORE overlay=' + scriptsBefore.dd + ' xlsx=' + scriptsBefore.xlsx + ' SheetDoor=' + scriptsBefore.sd + ' requestsForTheDoor=' + reqsBefore.length + ' homeUnprocessed=' + u0 + ' window=' + WIN + ' tabs=' + J(dictTabs));
      var nInv0 = Number((await EQT('SELECT count(*) AS n FROM c_invoice', []))[0].n);
      fromLog = p1.__log.length;
      var tk = await dropFiles(p1, [{ name: 'door_invoice.xlsx', bytes: W1 }], '#idmp-content');
      await waitDone(p1, ['door_invoice.xlsx'], fromLog).catch(function (e) { say('§DOORDROP-NOTE ' + String(e.message).slice(0, 300)); });
      await sleep(2500);
      var inv = (await EQT('SELECT * FROM c_invoice WHERE documentno=?', [DOCNO])), I = inv[0] || {}; ID = I.c_invoice_id;
      var nInv1 = Number((await EQT('SELECT count(*) AS n FROM c_invoice', []))[0].n), fa = Number((await EQT('SELECT count(*) AS n FROM fact_acct WHERE ad_table_id=318 AND record_id=?', [ID == null ? -999999 : ID]))[0].n);
      var groups = logOf(p1, /^§CRUD-GROUP-PERSIST ops=\d+/, fromLog).map(function (l) { return Number((l.match(/ops=(\d+)/) || [])[1]); }), bigGroups = groups.filter(function (n) { return n > 1; });
      var fp = ID != null ? await fingerprint(EQT, DOCNO) : '[]', say1 = logOf(p1, /^§DOOR-DROP-DRAFT/, fromLog)[0] || '(no §DOOR-DROP-DRAFT line)';
      say('  page: ' + say1); say('  page: ' + (logOf(p1, /^§DOOR-DROP-SAY/, fromLog)[0] || '(no §DOOR-DROP-SAY line)'));
      if (on('D1')) {
        await guard('D1', 'one', 'after ONE drop of door_invoice.xlsx the books (base + signed tip) hold exactly ONE new invoice ' + DOCNO + ' (count ' + nInv0 + ' -> ' + (nInv0 + 1) + '), ONE signed group of record changes (the draft; others are the attachment), the page took dragover and drop (default cancelled)',
          function () { check('D1', 'one', 'after ONE drop the books hold exactly ONE new invoice ' + DOCNO + ' (count ' + nInv0 + ' -> ' + (nInv0 + 1) + '), one signed group for the draft, and the page took dragover and drop (default cancelled: the browser does not open the file instead)',
            inv.length === 1 && nInv1 === nInv0 + 1 && bigGroups.length === 1 && tk.dragover === true && tk.drop === true, { n: inv.length, before: nInv0, after: nInv1, groups: groups, taken: tk }); });
        check('D1', 'status', 'the draft is In Progress (DocStatus IP, DocAction CO), Posted N, Processed N, with 0 Fact_Acct rows - the unposted state legacy\'s Import Invoice default PR gives (MInvoice.java:1811-1814); the door completed nothing',
          I.docstatus === 'IP' && I.docaction === 'CO' && I.posted === 'N' && I.processed === 'N' && fa === 0, { docstatus: I.docstatus, docaction: I.docaction, posted: I.posted, processed: I.processed, facts: fa });
        check('D1', 'oracle', 'the draft\'s header, its 2 lines (product, qty, price, net, tax) and totals are, ids stripped, the node oracle\'s fingerprint (the same rows declared straight into I_Invoice and imported by AD_Process 207): ' + FP_DIRECT.length + ' bytes',
          oracleOk && fp === FP_DIRECT, { oracleOk: oracleOk, same: fp === FP_DIRECT, page: fp.slice(0, 300), oracle: FP_DIRECT.slice(0, 300) });
        check('D1', 'createdby', 'the draft belongs to the logged-in user (CreatedBy = the session\'s AD_User_ID, GardenAdmin), not to a door identity, and to the session\'s organisation HQ',
          Number(I.createdby) === Number(await p1.evaluate(function () { return window.APP.actor; })) && Number(I.ad_org_id) === 11, { createdby: I.createdby, org: I.ad_org_id });
      }
      if (on('D2')) await guard('D2', 'window', 'the window in front', async function () {
        var s0 = await snap(p1);
        check('D2', 'landed', 'the standard window ' + WIN + ' is in front, its tabs are the dictionary\'s tabs in order (' + J(dictTabs) + '), its form shows the draft (DocumentNo, grand total 153.5, DocStatus IP), "Record 1 of 1", and NO Find panel (#idmp-find-ov / #idmp-find-mask count 0) is over the form',
          J(s0.tabs) === J(dictTabs) && dictTabs.length > 1 && s0.form.documentno === DOCNO && Number(s0.form.grandtotal) === 153.5 && s0.form.docstatus === 'IP' && /Record 1 of 1/.test(s0.status) && s0.finds === 0, { tabs: s0.tabs, wins: s0.wins, form: s0.form, status: s0.status, findPanels: s0.finds });
        var g = await grid(p1), r0 = g.rows[0] || { cells: {} }, dbRow = (await EQT('SELECT documentno FROM c_invoice WHERE c_invoice_id=?', [Number(r0.id) || -999999]))[0];
        check('D2', 'grid', 'the grid shows exactly 1 row, its record id == the committed C_Invoice_ID (' + ID + '), the books hold the row at the id the grid shows, and the DocumentNo cell is the books\'',
          g.rows.length === 1 && r0.table === 'C_Invoice' && Number(r0.id) === Number(ID) && !!dbRow && dbRow.documentno === r0.cells.DocumentNo && r0.cells.DocumentNo === DOCNO, { rows: g.rows.map(function (r) { return [r.table, r.id, r.cells.DocumentNo]; }), id: ID });
        var saves0 = logOf(p1, /^§CRUD-(PERSIST|GROUP-PERSIST)/).length;
        await tab(p1, dictTabs[1]); var gl = await grid(p1);
        var lDb = await EQT('SELECT c_invoiceline_id, c_invoice_id, line, linenetamt FROM c_invoiceline WHERE c_invoice_id=? ORDER BY line', [ID]), parentOf = {};
        for (var i = 0; i < gl.rows.length; i++) { var pr = (await EQT('SELECT c_invoice_id FROM c_invoiceline WHERE c_invoiceline_id=?', [Number(gl.rows[i].id)]))[0]; parentOf[gl.rows[i].id] = pr ? pr.c_invoice_id : null; }
        check('D2', 'lines', 'tab "' + dictTabs[1] + '" shows the 2 lines WITHOUT any Save: 2 grid rows, their record ids == the books\' C_InvoiceLine ids of the draft, every shown row\'s parent id == the draft, no save happened in the page',
          gl.rows.length === 2 && lDb.length === 2 && J(gl.rows.map(function (r) { return Number(r.id); }).sort()) === J(lDb.map(function (r) { return Number(r.c_invoiceline_id); }).sort()) && gl.rows.every(function (r) { return r.table === 'C_InvoiceLine' && Number(parentOf[r.id]) === Number(ID); }) && logOf(p1, /^§CRUD-(PERSIST|GROUP-PERSIST)/).length === saves0,
          { rows: gl.rows.map(function (r) { return [r.table, r.id]; }), parentOf: parentOf, db: lDb });
        await tab(p1, dictTabs[0]);
      });
      if (on('D3')) await guard('D3', 'dialog', 'the Attachment dialog', async function () {
        var btn = await p1.evaluate(function () { var b = document.querySelector('#idmp-toolbar [data-tb="attachment"]'); return b ? { disabled: !!b.disabled, active: b.classList.contains('active') } : null; });
        if (btn && !btn.disabled) await p1.click('#idmp-toolbar [data-tb="attachment"]');
        await p1.waitForSelector('#att-ov', { timeout: 20000 }).catch(function () { /* judged below */ }); await sleep(600);
        var dlg = await p1.evaluate(function () { var s = document.querySelector('#att-ov select[data-att="entries"]'); return s ? { opts: Array.prototype.map.call(s.options, function (o) { return o.textContent; }), size: (document.querySelector('#att-ov [data-att="size"]') || {}).textContent } : null; });
        var back = await p1.evaluate(async function (id) {
          var A = window.__idmpAttach, AT = await A.load(), host = A.host(), tid = window.__crud.withTipQuery(function (q) { return q("SELECT ad_table_id FROM ad_table WHERE lower(tablename)='c_invoice'", []); })[0].ad_table_id;
          var uu = window.__crud.withTipQuery(function (q) { return q('SELECT c_invoice_uu AS u FROM c_invoice WHERE c_invoice_id=?', [id]); })[0].u, row = AT.lookup(host, { tableId: tid, recordId: id, recordUU: uu }); if (!row) return null; var ld = await AT.load(row), e = ld.entries[0]; if (!e) return { row: { title: row.title, table: row.ad_table_id, record: row.record_id }, entries: 0 };
          var full = window.__crud.withTipQuery(function (q) { return q('SELECT ad_table_id, record_id FROM ad_attachment WHERE ad_attachment_id=?', [row.ad_attachment_id]); })[0] || {}; return { row: { title: row.title, table: full.ad_table_id, record: full.record_id }, entries: ld.entries.length, name: e.name, hash: await AT.sha256(e.data), size: e.data.length };
        }, ID);
        await p1.evaluate(function () { var c = document.querySelector('#att-ov [data-att="cancel"]'); if (c) c.click(); });
        say('  page: ' + (logOf(p1, /^§DOOR-DROP-ATTACH/, fromLog)[0] || '(no §DOOR-DROP-ATTACH line)')); say('  page: ' + J(logOf(p1, /^§ATT (open|close|tabs|toolbar)/, fromLog)));
        check('D3', 'list', 'the toolbar\'s Attachment button is enabled on the draft and the dialog\'s own list names exactly "door_invoice.xlsx", with its size shown', !!btn && !btn.disabled && !!dlg && J(dlg.opts) === J(['door_invoice.xlsx']) && /KB|MB/.test(String(dlg.size)), { btn: btn, dlg: dlg });
        check('D3', 'bytes', 'the bytes read back from the attachment == the dropped file (sha256 ' + sha(W1).slice(0, 12) + '..., ' + W1.length + ' bytes); the row is AD_Table_ID 318 (C_Invoice) + Record_ID ' + ID + ', Title zip (AttachmentDBSystem), one entry',
          !!back && back.entries === 1 && back.hash === sha(W1) && back.size === W1.length && Number(back.row.table) === 318 && Number(back.row.record) === Number(ID) && back.row.title === 'zip', { back: back });
      });
      if (on('D5')) {
        var cost = logOf(p1, /^§DOOR-DROP-COST/, fromLog)[0] || '', ld = (cost.match(/loaded=(\S*)/) || [])[1] || '', cb = Number((cost.match(/bytes=(\d+)/) || [])[1]), cr = Number((cost.match(/requests=(\d+)/) || [])[1]);
        say('§DOORDROP-COST ' + (cost || '(no §DOOR-DROP-COST line)').replace(/^§DOOR-DROP-COST /, ''));
        check('D5', 'lazy', 'BEFORE the drop the page had requested none of the door\'s files (SheetJS, the engine, the readers: ' + J(reqsBefore) + ') and held none of them (xlsx=' + scriptsBefore.xlsx + ', SheetDoor=' + scriptsBefore.sd + ', SheetAddin=' + scriptsBefore.shim + ')', reqsBefore.length === 0 && scriptsBefore.xlsx === 'undefined' && scriptsBefore.sd === 'undefined' && scriptsBefore.shim === 'undefined' && scriptsBefore.dd === 'object', { reqs: reqsBefore, scripts: scriptsBefore });
        check('D5', 'cost', 'the first drop\'s cost is measured: a § line with its requests (' + cr + '), bytes (' + cb + '), ms and heap, naming the files that came with it (' + ld + ')', /ms=\d+ heapMB=-?\d+/.test(cost) && cr >= 4 && cb > 100000 && /xlsx\.mini\.min/.test(ld) && /sheet_door/.test(ld), { cost: cost });
      }
      // ═════════ the duplicate, in the same page: the same file again ═════════
      if (on('D4')) await guard('D4', 'duplicate', 'the same DocumentNo again', async function () {
        var s0 = await sig(p1), n0 = p1.__log.length;
        await dropFiles(p1, [{ name: 'door_invoice_again.xlsx', bytes: wbBytes({ docno: DOCNO, date: '2026-11-21' }) }]); await waitDone(p1, ['door_invoice_again.xlsx'], n0); var rows = await noteRows(p1), s1 = await sig(p1);
        var persisted = logOf(p1, /^§CRUD-GROUP-PERSIST/, n0).length;
        say('  page: ' + J(rows));
        check('D4', 'duplicate', 'a second drop of ANOTHER file (its date differs, so its bytes do) with the same DocumentNo, partner and type is refused with legacy\'s unique index said in words ("document number ' + DOCNO + ' already exists for this business partner and document type"); 0 groups committed, no attachment, the books unchanged (' + s0 + ')',
          rows.length === 1 && rows[0].state === 'refused' && /document number DROP-0001 already exists for this business partner and document type/.test(rows[0].text) && persisted === 0 && s0 === s1, { rows: rows, persisted: persisted, before: s0, after: s1 });
        { var t0 = await sig(p1), m0 = p1.__log.length;
          await dropFiles(p1, [{ name: 'door_invoice_same_bytes.xlsx', bytes: W1 }]); await waitDone(p1, ['door_invoice_same_bytes.xlsx'], m0); var r2 = await noteRows(p1), t1 = await sig(p1);
          check('D4', 'same-file', 'the IDENTICAL file dropped again is answered by the file\'s identity (SHEET_FRONT_DOOR §53) - "Already drafted as ... ' + DOCNO + ' (In Progress). Nothing new was made." - 0 groups committed, the books unchanged', r2.length === 1 && r2[0].state === 'refused' && /Already drafted as .*DROP-0001 \(In Progress\)\. Nothing new was made\./.test(r2[0].text) && logOf(p1, /^§CRUD-GROUP-PERSIST/, m0).length === 0 && t0 === t1, { rows: r2, same: t0 === t1 }); }
      });
      // ═════════ D8 fall/rise, D7 reload ═════════
      var u1 = null;
      if (on('D8')) await guard('D8', 'rise', 'the Home count after the drop', async function () {
        await closeWindow(p1); u1 = await homeCount(p1, 'Unprocessed Documents');
        check('D8', 'rise', 'Home "Unprocessed Documents" (PA_DocumentStatus 200005, CreatedBy = this user) read from the Home screen: ' + u0 + ' before the drop, ' + u1 + ' after it (+1)', u0 != null && u1 === u0 + 1, { before: u0, after: u1 });
      });
      var p2 = null, id2 = null;
      if (on('D7') || on('D2') || on('D8')) await guard('D7', 'reload', 'a reload', async function () {
        await sleep(2000); await p1.close();
        p2 = await erpOpen(c1, 'erp/idempiere.html'); await erpLogin(p2, 11); var EQT2 = erpQT(p2);
        var inv2 = (await EQT2('SELECT c_invoice_id, docstatus, posted FROM c_invoice WHERE documentno=?', [DOCNO])), n2 = Number((await EQT2('SELECT count(*) AS n FROM c_invoice WHERE documentno=?', [DOCNO]))[0].n); id2 = inv2[0] && inv2[0].c_invoice_id;
        var att = await p2.evaluate(async function (id) { var A = window.__idmpAttach, AT = await A.load(), host = A.host(), tid = window.__crud.withTipQuery(function (q) { return q("SELECT ad_table_id FROM ad_table WHERE lower(tablename)='c_invoice'", []); })[0].ad_table_id, uu = window.__crud.withTipQuery(function (q) { return q('SELECT c_invoice_uu AS u FROM c_invoice WHERE c_invoice_id=?', [id]); })[0].u, row = AT.lookup(host, { tableId: tid, recordId: id, recordUU: uu }); if (!row) return null; var ld = await AT.load(row); return { entries: ld.entries.map(function (e) { return e.name; }), hash: ld.entries[0] ? await AT.sha256(ld.entries[0].data) : null }; }, id2);
        if (on('D7')) check('D7', 'reload', 'after a reload (a new page, the same browser storage): exactly one invoice ' + DOCNO + ' (In Progress, not posted) and its attachment (door_invoice.xlsx, same bytes) are still there, read from the books', n2 === 1 && !!inv2[0] && inv2[0].docstatus === 'IP' && inv2[0].posted === 'N' && !!att && J(att.entries) === J(['door_invoice.xlsx']) && att.hash === sha(W1), { n: n2, inv: inv2, att: att });
        if (on('D8')) { var u2 = await homeCount(p2, 'Unprocessed Documents'); check('D8', 'reload', 'after the reload the Home still counts it (' + u2 + ' = ' + u1 + ')', u1 != null && u2 === u1, { u1: u1, u2: u2 }); }
      });
      if (p2 && on('D2')) await guard('D2', 'complete', 'the window\'s own Complete', async function () {
        var EQT2 = erpQT(p2), n0 = p2.__log.length;
        var shown = await p2.evaluate(function (w, id) { return window.IdmpHost.zoom(w, null, id); }, WIN, id2); await waitLog(p2, /^§ZOOM window=/, n0, 60000); await sleep(1500);
        var legal = await p2.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('[data-doc-action]'), function (b) { return b.getAttribute('data-doc-action'); }); }), nC = p2.__log.length;
        await p2.evaluate(function () { var b = document.querySelector('[data-doc-action="CO"]'); if (b) b.click(); });
        var committed = await waitLog(p2, /^§CRUD process committed key=c_invoice/, nC, 60000).catch(function () { return '(no signed commit line within 60 s)'; }); await sleep(1500);
        var wf = logOf(p2, /^§MODEL-DOCACTION table=c_invoice/, nC)[0] || '', post = logOf(p2, /^§MODEL-POST table=c_invoice/, nC)[0] || '', sC = await snap(p2);
        var tipInv = (await EQT2('SELECT docstatus, posted, processed FROM c_invoice WHERE c_invoice_id=?', [id2]))[0] || {};
        var facts = (await EQT2('SELECT account_id AS a, amtacctdr AS d, amtacctcr AS c FROM fact_acct WHERE ad_table_id=318 AND record_id=? ORDER BY account_id, amtacctdr, amtacctcr', [id2])).map(function (r) { return [Number(r.a), cents(r.d), cents(r.c)]; });
        say('  page: ' + wf.slice(0, 220)); say('  page: ' + post);
        check('D2', 'complete', 'the window (zoomed to the draft: ' + shown + ') offers its OWN Complete (data-doc-action CO among ' + J(legal) + '); pressing it: DocStatus CO, Posted Y, Processed Y and the Fact_Acct rows (account, debit, credit) are EXACTLY the ' + FACTS_CO.length + ' the §24 oracle makes (Import Invoice with DocAction CO)',
          shown === true && legal.indexOf('CO') >= 0 && /action=CO ok=true status=CO/.test(wf) && /verifyChain=ok/.test(committed) && sC.form.docstatus === 'CO' && tipInv.docstatus === 'CO' && tipInv.posted === 'Y' && tipInv.processed === 'Y' && FACTS_CO.length === 6 && J(facts) === J(FACTS_CO), { legal: legal, wf: wf.slice(0, 160), committed: committed.slice(0, 120), form: sC.form.docstatus, tip: tipInv, facts: facts, oracle: FACTS_CO });
        if (on('D8')) {
          await closeWindow(p2); var u3 = await homeCount(p2, 'Unprocessed Documents');
          check('D8', 'fall', 'after the window\'s Complete the Home count falls back: ' + u1 + ' -> ' + u3 + ' (the baseline was ' + u0 + ')', u0 != null && u3 === u0 && u3 === u1 - 1, { u0: u0, u1: u1, u3: u3 });
        }
      });
      if (p2) await p2.close().catch(function () { /* gone */ }); else if (p1 && !p1.isClosed()) await p1.close().catch(function () { /* gone */ });
    }
    ['D1', 'D2', 'D3', 'D5', 'D7', 'D8'].forEach(function (c) { if (on(c)) verdict(c); });

    // ═════════ S2: refusals (D4) - each in a page of its own, the books judged before and after ═════════
    if (on('D4')) {
      var c2 = await B.browser.createBrowserContext(), U = { log: 'Log in first, then drop the file.' };
      async function refuse(page, key, rule, files, rx, states) {
        var s0 = await sig(page).catch(function () { return '(no books yet)'; }), n0 = page.__log.length;
        await dropFiles(page, files); await waitDone(page, files.map(function (f) { return f.name; }), n0); var rows = await noteRows(page), s1 = await sig(page).catch(function () { return '(no books yet)'; });
        var persisted = logOf(page, /^§CRUD-GROUP-PERSIST/, n0).length; say('  page: ' + J(rows));
        check('D4', key, rule + '; 0 groups committed, no attachment, the books unchanged (' + s0 + ')', rows.length === files.length && rows.every(function (r, i) { return r.state === states[i] && rx[i].test(r.text); }) && persisted === 0 && s0 === s1, { rows: rows, persisted: persisted, before: s0, after: s1 });
        return rows;
      }
      await guard('D4', 'not-logged-in', 'not logged in', async function () {
        var p = await erpOpen(c2, 'erp/idempiere.html'); await p.waitForFunction(function () { return document.getElementById('idmp-login').style.display === 'flex'; }, { timeout: 60000 });
        var n0 = p.__log.length; await dropFiles(p, [{ name: 'early.xlsx', bytes: W1 }]); await waitDone(p, ['early.xlsx'], n0); var rows = await noteRows(p);
        check('D4', 'not-logged-in', 'a file dropped on the login screen is refused: "' + U.log + '"; nothing committed (no signed group, no draft)', rows.length === 1 && rows[0].state === 'refused' && /Log in first, then drop the file\./.test(rows[0].text) && logOf(p, /^§CRUD-GROUP-PERSIST/, n0).length === 0 && logOf(p, /^§DOOR-DROP-DRAFT/, n0).length === 0, { rows: rows });
        await p.close();
      });
      await guard('D4', 'org-star', 'organisation *', async function () {
        var p = await erpOpen(c2, 'erp/idempiere.html'); await erpLogin(p, null);
        var org = await p.evaluate(function () { return window.APP.orgId; });
        await refuse(p, 'org-star', 'logged in with organisation * (AD_Org_ID ' + org + ') a marked workbook is refused in words ("Choose an organisation at login: a document cannot be filed under *.") - legacy Import Invoice refuses AD_Org_ID 0 (Invalid Org)', [{ name: 'door_invoice.xlsx', bytes: wbBytes({ docno: 'DROP-0020' }) }], [/Choose an organisation at login: a document cannot be filed under \*\./], ['refused']);
        await p.close();
      });
      await guard('D4', 'hq', 'logged in at HQ', async function () {
        var p = await erpOpen(c2, 'erp/idempiere.html'); await erpLogin(p, 11);
        await refuse(p, 'no-marks', 'a workbook without _door_tags, a text file and a PDF are each refused: "This file is not marked for the ERP yet."', [{ name: 'plain.xlsx', bytes: noTags({ docno: 'DROP-0021' }) }, { name: 'notes.txt', bytes: Buffer.from('hello') }, { name: 'bill.pdf', bytes: Buffer.from(await require(path.join(ROOT, 'pdf/corpus/make_sample_invoice.js')).make()) }],
          [/not marked for the ERP yet/, /not marked for the ERP yet/, /not marked for the ERP yet/], ['refused', 'refused', 'refused']);
        await refuse(p, 'subtotal', 'a marked workbook whose subtotal prints 153.51 (the lines add up to 153.5) is refused with the engine\'s own words', [{ name: 'bad_subtotal.xlsx', bytes: wbBytes({ docno: 'DROP-0022', subtotal: 153.51 }) }], [/add up to 153\.5 but the subtotal prints 153\.51/], ['refused']);
        var r = await refuse(p, 'partner', 'an unknown business partner is refused with Import Invoice\'s own error, said without its markup', [{ name: 'nobody.xlsx', bytes: wbBytes({ docno: 'DROP-0023', partner: 'NoSuchPartnerXYZ' }) }], [/Not filed: .*BPartner/i], ['refused']);
        say('§DOORDROP-NOTE unknown partner words: ' + J(r.map(function (x) { return x.text; })));
        await refuse(p, 'co-template', 'a template that asks for document action CO is refused: "this page files a document for review; complete it in the ERP"', [{ name: 'co.xlsx', bytes: wbBytes({ docno: 'DROP-0024', tpl: Object.assign({}, SAMPLE.TPL, { docAction: 'CO' }) }) }], [/complete it in the ERP/], ['refused']);
        // several files in ONE drop: each judged on its own
        var s0 = await sig(p), n0 = p.__log.length, nI0 = Number((await erpQT(p)('SELECT count(*) AS n FROM c_invoice', []))[0].n);
        var files = [{ name: 'good.xlsx', bytes: wbBytes({ docno: 'DROP-0025' }) }, { name: 'plain2.xlsx', bytes: noTags({ docno: 'DROP-0026' }) }, { name: 'bad2.xlsx', bytes: wbBytes({ docno: 'DROP-0027', subtotal: 1 }) }];
        await dropFiles(p, files); await waitDone(p, files.map(function (f) { return f.name; }), n0); await sleep(2000);
        var rows = await noteRows(p), nI1 = Number((await erpQT(p)('SELECT count(*) AS n FROM c_invoice', []))[0].n), have = (await erpQT(p)("SELECT documentno FROM c_invoice WHERE documentno IN ('DROP-0025','DROP-0026','DROP-0027')", [])).map(function (x) { return x.documentno; });
        say('  page: ' + J(rows));
        check('D4', 'several', 'three files in one drop are each judged on their own: good.xlsx -> a draft ("Drafted: AR Invoice DROP-0025, In Progress. Open it and press Complete."), plain2.xlsx -> not marked, bad2.xlsx -> not filed; the books gained exactly the one invoice DROP-0025',
          rows.length === 3 && rows[0].state === 'drafted' && /^good\.xlsx: Drafted: AR Invoice DROP-0025, In Progress\. Open it and press Complete\.$/.test(rows[0].text) && rows[1].state === 'refused' && /not marked for the ERP yet/.test(rows[1].text) && rows[2].state === 'refused' && /subtotal prints 1/.test(rows[2].text) && nI1 === nI0 + 1 && J(have) === J(['DROP-0025']), { rows: rows, before: nI0, after: nI1, have: have, sig0: s0 });
        await p.close();
      });
      await c2.close();
    }
    if (on('D4')) verdict('D4');


    // ═════════ S3 (D10-D13): master data at the drop, after an OK (SHEET_FRONT_DOOR §29.8) ═════════
    if (on('D10') || on('D11') || on('D12') || on('D13')) {
      var c4 = await B.browser.createBrowserContext(), p4 = null, MDB = mdBytes(), MDN = 'md_invoice.xlsx';
      var ask = function (pg) { return pg.evaluate(function () { var d = document.getElementById('door-drop-ask'); return d ? { text: (d.querySelector('[data-ask="text"]') || {}).textContent, focus: (document.activeElement && document.activeElement.getAttribute('data-ask')) || null, buttons: Array.prototype.map.call(d.querySelectorAll('button'), function (b) { return b.getAttribute('data-ask') + ':' + b.textContent; }) } : null; }); };
      var waitAsk = async function (pg, from) { await waitLog(pg, /^§DOOR-DROP-ASK-SHOWN/, from, 60000).catch(function () { /* judged by the claim */ }); await sleep(300); return ask(pg); };
      var groupsSince = function (pg, from) { return logOf(pg, /^§CRUD-GROUP-PERSIST ops=\d+/, from).map(function (l) { return Number((l.match(/ops=(\d+)/) || [])[1]); }); };
      var cnt = async function (pg, sql, args) { return Number((await erpQT(pg)(sql, args || []))[0].n); };
      await guard('D10', 'boot', 'S3 boot', async function () { p4 = await erpOpen(c4, 'erp/idempiere.html'); await erpLogin(p4, 11); });
      if (p4) {
        var sA = await sig(p4), n0 = p4.__log.length, askA = null, groupsOpen = null, sOpen = null;
        await guard('D10', 'dialog', 'the dialog', async function () {
          await dropFiles(p4, [{ name: MDN, bytes: MDB }], '#idmp-content'); askA = await waitAsk(p4, n0); groupsOpen = groupsSince(p4, n0); sOpen = await sig(p4);
          if (on('D10')) check('D10', 'dialog', 'an unknown partner and two unknown products: ONE dialog is shown BEFORE any op - while it is open 0 signed groups were committed and the books (counts + op-log size) are unchanged - and it names all three in plain words, with OK and Cancel, focus on Cancel',
            !!askA && askA.text === MDN + ': This document needs 1 new Business Partner (MD New Partner Sdn Bhd) and 2 new Products (MD-PRD-1, MD-PRD-2). Create them and draft the invoice?' && askA.buttons.indexOf('ok:OK') >= 0 && askA.buttons.indexOf('cancel:Cancel') >= 0 && askA.focus === 'cancel' && groupsOpen.length === 0 && sOpen === sA, { ask: askA, groups: groupsOpen, before: sA, open: sOpen });
        });
        if (on('D10')) await guard('D10', 'keyboard', 'keyboard', async function () {
          await p4.keyboard.press('Tab'); var afterTab = await ask(p4); await p4.keyboard.press('Tab'); var back = await ask(p4);
          check('D10', 'keyboard', 'the dialog is reachable by keyboard: Tab moves focus Cancel -> OK -> Cancel (it stays inside the dialog)', !!afterTab && afterTab.focus === 'ok' && !!back && back.focus === 'cancel', { afterTab: afterTab && afterTab.focus, back: back && back.focus });
        });
        // D11 Cancel by Escape: nothing at all
        await guard('D11', 'cancel', 'Escape = Cancel', async function () {
          await p4.keyboard.press('Escape'); await waitDone(p4, [MDN], n0); var rows = await noteRows(p4), sC = await sig(p4);
          var persisted = groupsSince(p4, n0), bpN = await cnt(p4, "SELECT count(*) AS n FROM c_bpartner WHERE value='MD-NEWBP'"), prN = await cnt(p4, "SELECT count(*) AS n FROM m_product WHERE value IN ('MD-PRD-1','MD-PRD-2')"), inN = await cnt(p4, "SELECT count(*) AS n FROM c_invoice WHERE documentno='MD-0001'"), dlg = await ask(p4);
          if (on('D11')) check('D11', 'cancel', 'Escape in the dialog is Cancel: the dialog is gone, 0 signed groups, no partner, no product, no draft, no attachment, the books\' counts and op-log size equal to before the drop (' + sA + '), and the line says nothing was created',
            dlg === null && persisted.length === 0 && bpN === 0 && prN === 0 && inN === 0 && sC === sA && rows.length === 1 && rows[0].state === 'cancelled' && /Cancelled: nothing was created\./.test(rows[0].text), { dlg: dlg, persisted: persisted, bp: bpN, pr: prN, inv: inN, before: sA, after: sC, rows: rows });
        });
        // D12 OK (Tab to OK, Enter): the master data, then the draft
        var n1 = p4.__log.length, sB = null;
        await guard('D12', 'ok', 'OK', async function () {
          await dropFiles(p4, [{ name: MDN, bytes: MDB }], '#idmp-content'); var a2 = await waitAsk(p4, n1);
          await p4.keyboard.press('Enter'); var still = await ask(p4);   // Enter with focus on CANCEL acts on Cancel only - so a second drop is needed to answer OK
          await waitDone(p4, [MDN], n1); var rowsC = await noteRows(p4);
          var n2 = p4.__log.length; await dropFiles(p4, [{ name: MDN, bytes: MDB }], '#idmp-content'); var a3 = await waitAsk(p4, n2);
          await p4.keyboard.press('Tab'); var onOk = await ask(p4); await p4.keyboard.press('Enter');
          await waitDone(p4, [MDN], n2); await sleep(2500);
          var rows = await noteRows(p4), groups = groupsSince(p4, n2), bp = (await erpQT(p4)("SELECT * FROM c_bpartner WHERE value='MD-NEWBP'", []))[0], prods = await erpQT(p4)("SELECT * FROM m_product WHERE value IN ('MD-PRD-1','MD-PRD-2') ORDER BY value", []);
          var inv = (await erpQT(p4)("SELECT * FROM c_invoice WHERE documentno='MD-0001'", []))[0] || {}, lns = inv.c_invoice_id != null ? await erpQT(p4)('SELECT * FROM c_invoiceline WHERE c_invoice_id=? ORDER BY line', [inv.c_invoice_id]) : [];
          var fa = inv.c_invoice_id != null ? await cnt(p4, 'SELECT count(*) AS n FROM fact_acct WHERE ad_table_id=318 AND record_id=?', [inv.c_invoice_id]) : -1;
          check('D12', 'keys', 'Enter with focus on Cancel cancels (a second dialog was needed); Tab moves focus to OK and Enter there is OK; the note line names what was created: "' + (rows[0] && rows[0].text) + '"',
            !!a2 && a2.focus === 'cancel' && still === null && rowsC.length === 1 && rowsC[0].state === 'cancelled' && !!a3 && !!onOk && onOk.focus === 'ok' && rows.length === 1 && rows[0].state === 'drafted' && /Created: 1 Business Partner \(MD New Partner Sdn Bhd\) and 2 Products \(MD-PRD-1, MD-PRD-2\)\./.test(rows[0].text), { a2: a2 && a2.focus, still: still, rowsC: rowsC, onOk: onOk && onOk.focus, rows: rows });
          check('D12', 'groups', 'legacy\'s own commit order, each its own signed group: Import Product commits the products (ImportProduct.java:435, :652), Import Invoice commits the new partner with its location and contact at :649, then the document, then the attachment: 4 groups - the products\' (rows > 5), the partner\'s, the draft\'s, the attachment\'s (1 op)',
            groups.length === 4 && groups[0] > 5 && groups[1] > 5 && groups[2] > 5 && groups[3] === 1, { groups: groups });
          // the products as Import Product makes them (independent expectations: MProduct.setInitialDefaults MProduct.java:~140-160, ImportProduct.java:127-136, :215-226 default category, :307-315 default UOM)
          var cat = (await erpQT(p4)("SELECT MAX(m_product_category_id) AS id FROM m_product_category WHERE isdefault='Y' AND ad_client_id=11", []))[0].id, uom = (await erpQT(p4)("SELECT c_uom_id AS id FROM c_uom WHERE x12de355=(SELECT MAX(x12de355) FROM c_uom WHERE isdefault='Y' AND ad_client_id IN (0,11)) AND ad_client_id IN (0,11)", []))[0].id;
          var okP = prods.length === 2 && prods.every(function (p, i) { return p.name === (i ? 'MD Product Two' : 'MD Product One') && Number(p.m_product_category_id) === Number(cat) && Number(p.c_uom_id) === Number(uom) && p.producttype === 'I' && p.issold === 'Y' && p.ispurchased === 'Y' && p.isstocked === 'Y' && p.isbom === 'N' && p.issummary === 'N' && p.isactive === 'Y' && Number(p.ad_client_id) === 11; });
          var pacct = prods[0] ? await cnt(p4, 'SELECT count(*) AS n FROM m_product_acct WHERE m_product_id=?', [prods[0].m_product_id]) : 0, pcat = await cnt(p4, 'SELECT count(*) AS n FROM m_product_category_acct WHERE m_product_category_id=?', [cat]);
          check('D12', 'products', 'two new Products "MD Product One"/"Two": value from the printed code, name from the printed description, category ' + cat + ' (the client\'s default), unit ' + uom + ' (the default unit), type Item, sold/purchased/stocked Y, not BOM, not summary - and the product accounting rows == the category\'s (' + pcat + ')', okP && pacct === pcat && pcat > 0, { prods: prods.map(function (p) { return [p.value, p.name, p.m_product_category_id, p.c_uom_id, p.producttype, p.issold, p.ispurchased, p.isstocked]; }), cat: cat, uom: uom, pacct: pacct, pcat: pcat });
          // the partner as ImportInvoice.java:512-626 creates it (the column-by-column proof is W-IMPORT-INVOICE P9; here: the fields of the drop's own data and the children)
          var tpl0 = (await erpQT(p4)('SELECT * FROM c_bpartner WHERE c_bpartner_id=(SELECT c_bpartnercashtrx_id FROM ad_clientinfo WHERE ad_client_id=11)', []))[0] || {};
          var bpl = bp ? (await erpQT(p4)('SELECT * FROM c_bpartner_location WHERE c_bpartner_id=?', [bp.c_bpartner_id])) : [], loc = bpl[0] ? (await erpQT(p4)('SELECT * FROM c_location WHERE c_location_id=?', [bpl[0].c_location_id]))[0] : null, us = bp ? await erpQT(p4)('SELECT * FROM ad_user WHERE c_bpartner_id=?', [bp.c_bpartner_id]) : [];
          var fr = (await erpQT(p4)("SELECT c_country_id AS id FROM c_country WHERE countrycode='FR' AND ad_client_id IN (0,11)", []))[0].id;
          check('D12', 'partner', 'the new partner "MD New Partner Sdn Bhd" (Value MD-NEWBP) as the cash-trx template + setInitialDefaults (customer Y, prospect Y, vendor N, credit 0, status X) in the session\'s client/org; ONE BP Location named by its city "Testville", Bill/Ship/Pay/Remit Y, ONE Location (1 Rue du Test, 75001, FR, org 0), ONE contact "Mia Contact" (Value "mcontact" = MUser.setValue: 10 letters > 8, so first initial + last name, MUser.java:466-496, :592-640; e-mail, phone), and its accounting + tree rows',
            !!bp && bp.name === 'MD New Partner Sdn Bhd' && bp.iscustomer === 'Y' && bp.isprospect === 'Y' && bp.isvendor === 'N' && Number(bp.so_creditlimit) === 0 && bp.socreditstatus === 'X' && String(bp.c_bp_group_id) === String(tpl0.c_bp_group_id) && Number(bp.ad_client_id) === 11 && Number(bp.ad_org_id) === 11 &&
              bpl.length === 1 && bpl[0].name === 'Testville' && ['isbillto', 'isshipto', 'ispayfrom', 'isremitto'].every(function (c) { return bpl[0][c] === 'Y'; }) && !!loc && loc.address1 === '1 Rue du Test' && loc.postal === '75001' && loc.city === 'Testville' && Number(loc.c_country_id) === Number(fr) && Number(loc.ad_org_id) === 0 &&
              us.length === 1 && us[0].name === 'Mia Contact' && us[0].value === 'mcontact' && us[0].email === 'mia@md-newbp.example.test' && us[0].phone === '555-0199' && us[0].isfullbpaccess === 'Y',
            { bp: bp && [bp.value, bp.name, bp.iscustomer, bp.isvendor, bp.c_bp_group_id, bp.ad_org_id], tplGroup: tpl0.c_bp_group_id, bpl: bpl.map(function (x) { return [x.name, x.isbillto]; }), loc: loc && [loc.address1, loc.postal, loc.city, loc.c_country_id, loc.ad_org_id], us: us.map(function (x) { return [x.name, x.value, x.email, x.phone]; }) });
          check('D12', 'draft', 'the draft MD-0001: In Progress, Posted N, 0 Fact_Acct; on the NEW partner (and its location + contact), its 2 lines on the NEW products, in that order',
            !!inv.c_invoice_id && inv.docstatus === 'IP' && inv.posted === 'N' && fa === 0 && !!bp && String(inv.c_bpartner_id) === String(bp.c_bpartner_id) && !!bpl[0] && String(inv.c_bpartner_location_id) === String(bpl[0].c_bpartner_location_id) && !!us[0] && String(inv.ad_user_id) === String(us[0].ad_user_id) &&
              lns.length === 2 && prods.length === 2 && String(lns[0].m_product_id) === String(prods[0].m_product_id) && String(lns[1].m_product_id) === String(prods[1].m_product_id), { inv: [inv.docstatus, inv.posted, inv.c_bpartner_id, inv.c_bpartner_location_id, inv.ad_user_id], fa: fa, lines: lns.map(function (l) { return l.m_product_id; }), prods: prods.map(function (p) { return p.m_product_id; }) });
          // what the user sees: the standard windows hold the new partner and products
          var win = async function (table, id) { var w = (await erpQT(p4)("SELECT ad_window_id AS w FROM ad_table WHERE lower(tablename)=?", [table]))[0].w, n = p4.__log.length; var ok = await p4.evaluate(function (w0, id0) { return window.IdmpHost.zoom(w0, null, id0); }, w, id); await waitLog(p4, /^§ZOOM window=/, n, 60000).catch(function () { /* judged */ }); await sleep(1500); var sn = await snap(p4); return { ok: ok, w: w, form: sn.form, status: sn.status }; };
          var wb2 = bp ? await win('c_bpartner', bp.c_bpartner_id) : null, wp = prods[0] ? await win('m_product', prods[0].m_product_id) : null;
          check('D12', 'windows', 'the Business Partner window opens on the new partner (form: Value MD-NEWBP, Name "MD New Partner Sdn Bhd", Record 1 of 1) and the Product window on the first new product (Value MD-PRD-1, Name "MD Product One")',
            !!wb2 && wb2.ok === true && wb2.form.value === 'MD-NEWBP' && wb2.form.name === 'MD New Partner Sdn Bhd' && /Record 1 of 1/.test(wb2.status) && !!wp && wp.ok === true && wp.form.value === 'MD-PRD-1' && wp.form.name === 'MD Product One', { bp: wb2 && [wb2.form.value, wb2.form.name, wb2.status], pr: wp && [wp.form.value, wp.form.name, wp.status] });
        });
        // D13 everything known: no dialog, slice 1's result
        if (on('D13')) await guard('D13', 'known', 'a document that needs nothing new', async function () {
          var n3 = p4.__log.length, KO2 = await K.load(); oracleRun(KO2, 'MD-0002'); var fpO = await fingerprint(KO2.q, 'MD-0002');
          await dropFiles(p4, [{ name: 'known.xlsx', bytes: wbBytes({ docno: 'MD-0002' }) }], '#idmp-content'); await waitDone(p4, ['known.xlsx'], n3).catch(function () { /* judged */ }); await sleep(1500);
          var asked = logOf(p4, /^§DOOR-DROP-ASK-SHOWN/, n3).length, groups = groupsSince(p4, n3), rows = await noteRows(p4), fpP = await fingerprint(erpQT(p4), 'MD-0002');
          check('D13', 'known', 'all known (customer C&W, products Oak and Elm): NO dialog, ONE group for the draft + ONE for the attachment (slice 1\'s shape), and the draft is, ids stripped, the node oracle\'s fingerprint (' + fpO.length + ' bytes)', asked === 0 && groups.length === 2 && groups[0] > 5 && groups[1] === 1 && rows.length === 1 && rows[0].state === 'drafted' && fpO !== '[]' && fpP === fpO, { asked: asked, groups: groups, rows: rows, same: fpP === fpO });
        });
        say('§DOORDROP-D12L verdict=INCONCLUSIVE judged=0 reason="the legacy pilot (http://localhost:8088) has no WebService type for I_Invoice / I_Product / Import_Invoice / Import_Product (ws_webservicetype holds 16 types, none of them), and adding one is a write to the pilot database that this session may not make; the comparison of the created rows against legacy\'s own import is therefore NOT run: the legacy source citations (the code header of erp/processes/ImportInvoice.js, model_master.js, the claims above) stand in, and nothing here says PASS for it"');
        await p4.close().catch(function () { /* gone */ });
      }
      await c4.close();
      ['D10', 'D11', 'D12', 'D13'].forEach(function (c) { if (on(c)) verdict(c); });
    }

    // ═════════ S4 (P1-P9): a MARKED PDF dropped on the ERP (SHEET_FRONT_DOOR §34.3, slice B) ═════════
    // P1 DRAFT      slice A's saved PDF dropped -> ONE draft, In Progress, not posted, 0 Fact_Acct, ids stripped == the node oracle's fingerprint (the same invoice declared straight into I_Invoice); a marked PDF with NO history is read from its printed page and drafts the same way
    // P2 WINDOW     the standard window on it, its lines WITHOUT Save, the window's own Complete posts the §24 oracle's entries
    // P3 ATTACHED   the PDF is attached (the Attachment dialog's own list; bytes read back equal the dropped bytes)
    // P4 WORKBOOK   slice A's saved .xlsx dropped -> the same draft fingerprint, on the EXISTING workbook path (no PDF file requested)
    // P5 REFUSALS   unmarked PDF; marked PDF whose figures were changed (consistently) by another tool; a damaged PDF; organisation *: words on screen, 0 ops, 0 attachment, books unchanged
    // P6 SUPPLIER   a supplier invoice opens in the PURCHASE window (the dictionary's PO window of C_Invoice), a customer invoice in the sales window
    // P7 USE        "Use <Name>": offered for exactly ONE equal name (Use / Create new / Cancel, focus on Use); Use drafts on THAT partner and creates nothing; Cancel writes nothing; two equal names -> no offer, said in words
    // P8 LAZY       0 PDF requests (pdf.js, readers, marks, worker) before the first PDF drop; the first PDF drop's cost is a § line (requests, bytes, ms, heap)
    // P10 PAGES    (§50) a MADE 3-page invoice (header and 2 lines on page 1, 2 lines on each of pages 2-3, the totals on page 3; marks over all three pages) -> ONE draft with all 6 lines equal to the oracle's; a figure changed on page 3 by another tool -> refused naming the page; a mark naming a page the file lacks -> refused, 0 groups
    // P9 CURRENCY   a printed ISO code marked as Currency -> the draft is in that currency; unmarked -> the price list's currency as before
    var anyP = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11'].some(on);
    if (anyP) {
      var PW = require(path.join(ROOT, 'pdf/pdf_write.js')), DMn = require(path.join(ROOT, 'pdf/door_marks.js')), MFX = require(path.join(ROOT, 'pdf/tests/marks_fixture.js')), MSI = require(path.join(ROOT, 'pdf/corpus/make_sample_invoice.js'));
      var PDFREQ = /pdf\.min\.js|pdf\.worker|pdf_open\.js|report_reader\.js|pdf_history\.js|door_marks\.js|door_roles\.js|sheet_history\.js/;
      var picksWith = function (o) { var p = JSON.parse(JSON.stringify(MFX.SAMPLE_PICKS)); Object.keys(o || {}).forEach(function (k) { if (k === 'header') Object.assign(p.header, o.header); else p[k] = o[k]; }); return p; };
      // a marked invoice as the PDF page's Mark panel hands it back (the same fixture W-PDF-MARKS proves equals what the real page downloads)
      var mk = async function (over, picks) { var pdf = await MSI.make(over), F = await MFX.make({ pdf: pdf, picks: picksWith(picks) }); return { pdf: Buffer.from(F.pdf), xlsx: Buffer.from(F.xlsx), tpl: F.tpl, text: F.text, R: F.R, plain: Buffer.from(pdf), problems: F.problems }; };
      var withoutHistory = async function (M) { return Buffer.from((await PW.embedFile(M.plain, '_door_tags.json', new TextEncoder().encode(M.text))).bytes); };   // the marks alone: no history inside
      var settle = async function (page, name, from) {   // wait for the file's line; if the answer never comes (a mutant), close the dialog that is still open, so the claim FAILS instead of the case hanging
        await waitDone(page, [name], from).catch(async function () { await page.keyboard.press('Escape'); await sleep(500); await waitDone(page, [name], from).catch(function () { /* the claim below says what it saw */ }); });
      };
      var PNO = 'INV-2026-0042', M1 = await mk();
      var oracleP = async function (docno) { var Ko = await K.load(); oracleRun(Ko, docno); return { fp: await fingerprint(Ko.q, docno), K: Ko }; };
      var fpP1 = null, fpOracle = null, pcost = null;
      // ── A: the first PDF drop on a fresh page (HQ) ──
      var cP = await B.browser.createBrowserContext(), pa = null, idA = null, urls0 = NET.urls.length;
      await guard('P1', 'boot', 'the ERP boots and logs in at HQ', async function () { pa = await erpOpen(cP, 'erp/idempiere.html'); await erpLogin(pa, 11); });
      if (pa) {
        var qa = erpQT(pa), qe = erpQ(pa), WINA = (await qe("SELECT AD_Window_ID AS w FROM AD_Table WHERE lower(TableName)='c_invoice'", []))[0].w;
        var dictTabsA = (await qe("SELECT Name AS n FROM AD_Tab WHERE AD_Window_ID=? AND IsActive='Y' ORDER BY SeqNo", [WINA])).map(function (r) { return r.n; });
        // §35: two instruments, named. SERVER = what the local server handed out since this page opened (local only: a live site has no server log). TIMING = the page's own resource timing, read from an observer
        // that is installed before any page script runs (newPage) and keeps every entry, so a full 250-entry buffer cannot hide a later drop. A count neither can take is INCONCLUSIVE, never a 0.
        var timing = function () { return pa.evaluate(function () { return (window.__rtAll || []).map(function (e) { return e.n; }); }); };
        var pdfFiles = async function () { return { timing: await timing(), server: BASE ? null : NET.urls.slice(urls0) }; };
        var instrument = async function (tag) {   // §DOORDROP-NET-INSTRUMENT: the facts that say whether the timing instrument can see the PDF files
          var o = await pa.evaluate(function (rx) { var re = new RegExp(rx), all = window.__rtAll || [], ge = performance.getEntriesByType('resource'), pdf = all.filter(function (e) { return re.test(e.n); });
            return { getEntries: ge.length, getEntriesPdf: ge.filter(function (e) { return re.test(e.name); }).length, observed: all.length, observedPdf: pdf.length, bufferFull: window.__rtFull || 0, err: window.__rtErr || '',
              controller: !!(navigator.serviceWorker && navigator.serviceWorker.controller), fromSW: pdf.filter(function (e) { return e.sw > 0; }).length, initiators: Array.from(new Set(pdf.map(function (e) { return e.i; }))).join('+') || '-' }; }, PDFREQ.source);
          var ev = pa.__reqs.filter(function (r) { return PDFREQ.test(r); }).length;
          say('§DOORDROP-NET-INSTRUMENT ' + tag + ' getEntries=' + o.getEntries + ' getEntriesPdf=' + o.getEntriesPdf + ' observed=' + o.observed + ' observedPdf=' + o.observedPdf + ' bufferFullEvents=' + o.bufferFull + ' swController=' + o.controller + ' pdfFromSW=' + o.fromSW +
            ' pdfInitiators=' + o.initiators + ' cdpPageRequestEventsPdf=' + ev + ' serverPdf=' + (BASE ? 'n/a' : NET.urls.slice(urls0).filter(function (r) { return PDFREQ.test(r); }).length) + (o.err ? ' error=' + o.err : '') + ' buffer=' + (process.env.DOORDROP_NOBUF === '1' ? 'default(measurement)' : 'enlarged'));
          return o;
        };
        var F0 = await pdfFiles(), reqsBeforeP = F0.timing.filter(function (r) { return PDFREQ.test(r); }), reqsBeforeS = F0.server ? F0.server.filter(function (r) { return PDFREQ.test(r); }) : null, globalsBefore = await pa.evaluate(function () { return { pdfjs: typeof window.pdfjsLib, open: typeof window.PdfOpen, marks: typeof window.DoorMarks, reader: typeof window.ReportReader }; });
        await instrument('before-drop');
        say('§DOORDROP-PBEFORE pdfRequests=' + reqsBeforeP.length + ' serverPdfRequests=' + (reqsBeforeS ? reqsBeforeS.length : 'n/a') + ' globals=' + J(globalsBefore));
        var oA = (await oracleP(PNO)); fpOracle = oA.fp;
        var nA0 = Number((await qa('SELECT count(*) AS n FROM c_invoice', []))[0].n), fromA = pa.__log.length;
        var tkA = await dropFiles(pa, [{ name: 'inv_marked.pdf', bytes: M1.pdf }], '#idmp-content');
        await waitDone(pa, ['inv_marked.pdf'], fromA).catch(function (e) { say('§DOORDROP-NOTE ' + String(e.message).slice(0, 300)); }); await sleep(2500);
        var invA = await qa('SELECT * FROM c_invoice WHERE documentno=?', [PNO]), IA = invA[0] || {}; idA = IA.c_invoice_id;
        var nA1 = Number((await qa('SELECT count(*) AS n FROM c_invoice', []))[0].n), faA = Number((await qa('SELECT count(*) AS n FROM fact_acct WHERE ad_table_id=318 AND record_id=?', [idA == null ? -999999 : idA]))[0].n);
        var groupsA = logOf(pa, /^§CRUD-GROUP-PERSIST ops=\d+/, fromA).map(function (l) { return Number((l.match(/ops=(\d+)/) || [])[1]); }), bigA = groupsA.filter(function (n) { return n > 1; });
        fpP1 = idA != null ? await fingerprint(qa, PNO) : '[]';
        say('  page: ' + (logOf(pa, /^§DOOR-DROP-PDF /, fromA).join(' | ') || '(no §DOOR-DROP-PDF line)')); say('  page: ' + (logOf(pa, /^§DOOR-DROP-DRAFT/, fromA)[0] || '(no §DOOR-DROP-DRAFT line)')); say('  page: ' + (logOf(pa, /^§DOOR-DROP-SAY/, fromA)[0] || '(no §DOOR-DROP-SAY line)'));
        if (on('P1')) {
          check('P1', 'one', 'after ONE drop of slice A\'s saved PDF the books (base + signed tip) hold exactly ONE new invoice ' + PNO + ' (count ' + nA0 + ' -> ' + (nA0 + 1) + '), ONE signed group of record changes for the draft, and the page took dragover and drop (default cancelled)',
            invA.length === 1 && nA1 === nA0 + 1 && bigA.length === 1 && tkA.dragover === true && tkA.drop === true, { n: invA.length, before: nA0, after: nA1, groups: groupsA, taken: tkA });
          check('P1', 'status', 'the draft is In Progress (IP, DocAction CO), Posted N, Processed N, with 0 Fact_Acct rows: the unposted state of legacy\'s Import Invoice default PR (MInvoice.java:1811-1814); the drop completed nothing',
            IA.docstatus === 'IP' && IA.docaction === 'CO' && IA.posted === 'N' && IA.processed === 'N' && faA === 0, { docstatus: IA.docstatus, docaction: IA.docaction, posted: IA.posted, processed: IA.processed, facts: faA });
          check('P1', 'oracle', 'ids stripped, the draft\'s header, its 2 lines and totals are the node oracle\'s fingerprint (the same rows declared straight into I_Invoice and imported by AD_Process 207): ' + fpOracle.length + ' bytes - the values the ERP took are the PRINTED page\'s',
            fpOracle !== '[]' && fpP1 === fpOracle, { same: fpP1 === fpOracle, page: fpP1.slice(0, 260), oracle: fpOracle.slice(0, 260) });
          check('P1', 'createdby', 'the draft belongs to the logged-in user and the session\'s organisation HQ (not a door identity)', Number(IA.createdby) === Number(await pa.evaluate(function () { return window.APP.actor; })) && Number(IA.ad_org_id) === 11, { createdby: IA.createdby, org: IA.ad_org_id });
        }
        if (on('P3')) await guard('P3', 'dialog', 'the Attachment dialog', async function () {
          var btn = await pa.evaluate(function () { var b = document.querySelector('#idmp-toolbar [data-tb="attachment"]'); return b ? { disabled: !!b.disabled } : null; });
          if (btn && !btn.disabled) await pa.click('#idmp-toolbar [data-tb="attachment"]');
          await pa.waitForSelector('#att-ov', { timeout: 20000 }).catch(function () { /* judged below */ }); await sleep(600);
          var dlg = await pa.evaluate(function () { var s = document.querySelector('#att-ov select[data-att="entries"]'); return s ? { opts: Array.prototype.map.call(s.options, function (o) { return o.textContent; }), size: (document.querySelector('#att-ov [data-att="size"]') || {}).textContent } : null; });
          var back = await pa.evaluate(async function (id) {
            var A = window.__idmpAttach, AT = await A.load(), host = A.host(), tid = window.__crud.withTipQuery(function (q) { return q("SELECT ad_table_id FROM ad_table WHERE lower(tablename)='c_invoice'", []); })[0].ad_table_id;
            var uu = window.__crud.withTipQuery(function (q) { return q('SELECT c_invoice_uu AS u FROM c_invoice WHERE c_invoice_id=?', [id]); })[0].u, row = AT.lookup(host, { tableId: tid, recordId: id, recordUU: uu }); if (!row) return null; var ld = await AT.load(row), e = ld.entries[0]; if (!e) return { entries: 0 };
            var full = window.__crud.withTipQuery(function (q) { return q('SELECT ad_table_id, record_id FROM ad_attachment WHERE ad_attachment_id=?', [row.ad_attachment_id]); })[0] || {}; return { title: row.title, table: full.ad_table_id, record: full.record_id, entries: ld.entries.length, name: e.name, hash: await AT.sha256(e.data), size: e.data.length };
          }, idA);
          await pa.evaluate(function () { var c = document.querySelector('#att-ov [data-att="cancel"]'); if (c) c.click(); });
          check('P3', 'list', 'the toolbar\'s Attachment button is enabled on the draft and the dialog\'s own list names exactly "inv_marked.pdf", its size shown', !!btn && !btn.disabled && !!dlg && J(dlg.opts) === J(['inv_marked.pdf']) && /KB|MB/.test(String(dlg.size)), { btn: btn, dlg: dlg });
          check('P3', 'bytes', 'the bytes read back from the attachment == the dropped PDF (sha256 ' + sha(M1.pdf).slice(0, 12) + '..., ' + M1.pdf.length + ' bytes); the row is C_Invoice (318) + Record_ID ' + idA + ', one entry',
            !!back && back.entries === 1 && back.hash === sha(M1.pdf) && back.size === M1.pdf.length && Number(back.table) === 318 && Number(back.record) === Number(idA) && back.name === 'inv_marked.pdf', { back: back });
        });
        if (on('P2')) await guard('P2', 'window', 'the window in front', async function () {
          var s0 = await snap(pa);
          check('P2', 'landed', 'the standard window ' + WINA + ' is in front, its tabs are the dictionary\'s in order (' + J(dictTabsA) + '), its form shows the draft (DocumentNo ' + PNO + ', grand total 153.5, DocStatus IP), "Record 1 of 1"',
            J(s0.tabs) === J(dictTabsA) && dictTabsA.length > 1 && s0.form.documentno === PNO && Number(s0.form.grandtotal) === 153.5 && s0.form.docstatus === 'IP' && /Record 1 of 1/.test(s0.status), { tabs: s0.tabs, form: s0.form, status: s0.status });
          var g = await grid(pa), r0 = g.rows[0] || { cells: {} };
          check('P2', 'grid', 'the grid shows exactly 1 row whose record id == the committed C_Invoice_ID (' + idA + ') and whose DocumentNo is ' + PNO, g.rows.length === 1 && r0.table === 'C_Invoice' && Number(r0.id) === Number(idA) && r0.cells.DocumentNo === PNO, { rows: g.rows.map(function (r) { return [r.table, r.id, r.cells.DocumentNo]; }), id: idA });
          var saves0 = logOf(pa, /^§CRUD-(PERSIST|GROUP-PERSIST)/).length;
          await tab(pa, dictTabsA[1]); var gl = await grid(pa), lDb = await qa('SELECT c_invoiceline_id FROM c_invoiceline WHERE c_invoice_id=? ORDER BY line', [idA]);
          check('P2', 'lines', 'tab "' + dictTabsA[1] + '" shows the 2 lines WITHOUT any Save: 2 grid rows whose ids are the books\' C_InvoiceLine ids of the draft; no save happened in the page', gl.rows.length === 2 && lDb.length === 2 && J(gl.rows.map(function (r) { return Number(r.id); }).sort()) === J(lDb.map(function (r) { return Number(r.c_invoiceline_id); }).sort()) && logOf(pa, /^§CRUD-(PERSIST|GROUP-PERSIST)/).length === saves0, { rows: gl.rows.map(function (r) { return [r.table, r.id]; }), db: lDb });
          await tab(pa, dictTabsA[0]);
          var n0z = pa.__log.length; await pa.evaluate(function (w, id) { return window.IdmpHost.zoom(w, null, id); }, WINA, idA); await waitLog(pa, /^§ZOOM window=/, n0z, 60000); await sleep(1500);   // back to the form of the draft (the grid view has no document action bar)
          var legal = await pa.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('[data-doc-action]'), function (b) { return b.getAttribute('data-doc-action'); }); }), nC = pa.__log.length;
          await pa.evaluate(function () { var b = document.querySelector('[data-doc-action="CO"]'); if (b) b.click(); });
          var committed = await waitLog(pa, /^§CRUD process committed key=c_invoice/, nC, 60000).catch(function () { return '(no signed commit line within 60 s)'; }); await sleep(1500);
          var tipInv = (await qa('SELECT docstatus, posted, processed FROM c_invoice WHERE c_invoice_id=?', [idA]))[0] || {};
          var facts = (await qa('SELECT account_id AS a, amtacctdr AS d, amtacctcr AS c FROM fact_acct WHERE ad_table_id=318 AND record_id=? ORDER BY account_id, amtacctdr, amtacctcr', [idA])).map(function (r) { return [Number(r.a), cents(r.d), cents(r.c)]; });
          var oc = await K.load(), cRun = oracleRun(oc, 'PCO-1', 'CO'), FACTS = oc.q('SELECT account_id AS a, amtacctdr AS d, amtacctcr AS c FROM fact_acct WHERE ad_table_id=318 AND record_id=(SELECT c_invoice_id FROM c_invoice WHERE documentno=?) ORDER BY account_id, amtacctdr, amtacctcr', ['PCO-1']).map(function (r) { return [Number(r.a), cents(r.d), cents(r.c)]; });
          check('P2', 'complete', 'the window\'s OWN Complete (data-doc-action CO among ' + J(legal) + ') completes it: DocStatus CO, Posted Y, and the Fact_Acct rows (account, debit, credit) are EXACTLY the ' + FACTS.length + ' the §24 oracle makes (Import Invoice with DocAction CO)',
            legal.indexOf('CO') >= 0 && cRun.ok && /verifyChain=ok/.test(committed) && tipInv.docstatus === 'CO' && tipInv.posted === 'Y' && tipInv.processed === 'Y' && FACTS.length === 6 && J(facts) === J(FACTS), { legal: legal, committed: String(committed).slice(0, 120), tip: tipInv, facts: facts, oracle: FACTS });
        });
        // P1b: the marks alone (no history inside): the ERP reads the PRINTED page - it has nothing else to read from
        if (on('P1')) await guard('P1', 'no-history', 'marks, no history', async function () {
          var nh = await withoutHistory(await mk({ number: 'INV-2026-0043' })), n0 = pa.__log.length, o2 = await oracleP('INV-2026-0043');
          await dropFiles(pa, [{ name: 'inv_marks_only.pdf', bytes: nh }], '#idmp-content'); await waitDone(pa, ['inv_marks_only.pdf'], n0).catch(function () { /* judged */ }); await sleep(2500);
          var rows = await noteRows(pa), fp = await fingerprint(qa, 'INV-2026-0043'), st = logOf(pa, /^§DOOR-DROP-PDF .* history=/, n0)[0] || '';
          say('  page: ' + st);
          check('P1', 'no-history', 'a PDF that carries the marks but NO history is read from its printed page: its draft INV-2026-0043 is the node oracle\'s fingerprint (' + o2.fp.length + ' bytes), the page says history=none', rows.length === 1 && rows[0].state === 'drafted' && o2.fp !== '[]' && fp === o2.fp && /history=none/.test(st), { rows: rows, same: fp === o2.fp, st: st });
        });
        // P10 (§50): a MADE 3-page invoice marked over all its pages: header + 2 lines on page 1, 2 lines on each of pages 2 and 3, the totals on page 3
        if (on('P10')) await guard('P10', 'pages', 'a marked 3-page invoice', async function () {
          var LN6 = [['Oak', 'Oak tree, 2m', '2', '61.75', '123.50'], ['Elm', 'Elm tree', '3', '10.00', '30.00'], ['Oak', 'Oak tree, 2m', '1', '61.75', '61.75'], ['Elm', 'Elm tree', '4', '10.00', '40.00'], ['Oak', 'Oak tree, 2m', '3', '61.75', '185.25'], ['Elm', 'Elm tree', '5', '10.00', '50.00']];
          var NO = 'INV-2026-0060', MM = await MFX.makeMulti({ over: { number: NO, lines: LN6, split: [2, 2, 2] }, sum: '490.50' }), embed = async function (plainBytes, text) { return Buffer.from((await PW.embedFile(plainBytes, '_door_tags.json', new TextEncoder().encode(text))).bytes); };
          var Ko = await K.load(); oracleRun(Ko, NO, undefined, LN6.map(function (l) { return { product: l[0], description: l[1], qty: Number(l[2]), price: Number(l[3]) }; })); var ofp = await fingerprint(Ko.q, NO);
          say('§DOORDROP-P10-MADE pages=' + MM.pages + ' marksProblems=' + J(MM.problems) + ' pagesNamed=' + J(DMn.pagesOf(MM.tpl)) + ' blocks=' + (1 + (MM.tpl.lines.more || []).length) + ' header=' + J(MM.tpl.header));
          var n0 = pa.__log.length; await dropFiles(pa, [{ name: 'inv_three_pages.pdf', bytes: Buffer.from(MM.pdf) }], '#idmp-content'); await waitDone(pa, ['inv_three_pages.pdf'], n0).catch(function () { /* judged */ }); await sleep(2500);
          var rows = await noteRows(pa), fp = await fingerprint(qa, NO), st = logOf(pa, /^§DOOR-DROP-PDF .* ready=/, n0)[0] || '', lines6 = (JSON.parse(fp)[0] || { l: [] }).l.length;
          say('  page: ' + st + ' | rows=' + J(rows) + ' | lines in the draft=' + lines6);
          check('P10', 'one', 'a 3-page invoice whose marks name pages 1, 2 and 3 is dropped ONCE: ONE draft ' + NO + ' with all 6 lines, and its header, lines and totals equal the oracle\'s (the same 6 rows declared straight into I_Invoice and imported by AD_Process 207; ' + ofp.length + ' bytes)', MM.problems.length === 0 && MM.pages === 3 && rows.length === 1 && rows[0].state === 'drafted' && lines6 === 6 && ofp !== '[]' && fp === ofp && /pages=1,2,3/.test(st), { rows: rows, same: fp === ofp, lines: lines6, st: st, problems: MM.problems });
          // a figure of line 6 (page 3) and the totals changed together by another tool: the pages are read AGAIN, the arithmetic on page 3 no longer holds
          var R3 = MM.rd(3), E3 = [['E3', '55.00'], ['E5', '495.50'], ['E6', '495.50']].map(function (e) { return { cell: e[0], page: 3, box: R3.map[e[0]].box, oldText: R3.sheet[e[0]].text, newText: e[1] }; }), W3 = await PW.rewriteNumbers(MM.plain, E3, { substitute: true });
          if (!W3.ok) throw new Error('the test file could not be made: ' + J(W3.refused));
          var altered = await embed(W3.bytes, MM.text), n1 = pa.__log.length, s0 = await sig(pa).catch(function () { return '(no books yet)'; });
          await dropFiles(pa, [{ name: 'inv_p3_changed.pdf', bytes: altered }], '#idmp-content'); await waitDone(pa, ['inv_p3_changed.pdf'], n1).catch(function () { /* judged */ }); await sleep(1500);
          var r3 = await noteRows(pa), s1 = await sig(pa).catch(function () { return '(no books yet)'; }), per = logOf(pa, /^§CRUD-GROUP-PERSIST/, n1).length;
          say('  page: ' + J(r3));
          check('P10', 'page3-changed', 'a figure on page 3 (line 6\'s amount and the totals, moved together) changed by another tool is refused in words that name the page - "Page 3, row 3: quantity x price is 50.00, but the page prints 55.00" - 0 groups committed, the books unchanged', r3.length === 1 && r3[0].state === 'refused' && /Page 3, row 3: quantity x price is 50\.00, but the page prints 55\.00/.test(r3[0].text) && per === 0 && s0 === s1, { rows: r3, persisted: per, before: s0, after: s1 });
          // marks that name a page the file does not have
          var T5 = JSON.parse(MM.text); T5.header.subtotal = 'p5!E5'; var missing = await embed(MM.plain, J(T5)), n2 = pa.__log.length;
          await dropFiles(pa, [{ name: 'inv_page5.pdf', bytes: missing }], '#idmp-content'); await waitDone(pa, ['inv_page5.pdf'], n2).catch(function () { /* judged */ }); await sleep(1500);
          var r5 = await noteRows(pa), per5 = logOf(pa, /^§CRUD-GROUP-PERSIST/, n2).length;
          check('P10', 'no-such-page', 'marks that name page 5 of a 3-page PDF are refused in words ("The marks name a page this PDF does not have (page 5)"), 0 groups committed', r5.length === 1 && r5[0].state === 'refused' && /The marks name a page this PDF does not have \(page 5\)/.test(r5[0].text) && per5 === 0, { rows: r5, persisted: per5 });
        });
        // P11 (§53): the file's identity - the same file again, a completed / voided draft, an edited copy, a different file
        if (on('P11')) await guard('P11', 'identity', 'the file identity', async function () {
          var NO11 = 'INV-2026-0070', M11 = await mk({ number: NO11 }), F11 = await withoutHistory(M11), q11 = erpQT(pa);
          var drop1 = async function (nm, bytes) { var n = pa.__log.length; await dropFiles(pa, [{ name: nm, bytes: bytes }], '#idmp-content'); await waitDone(pa, [nm], n).catch(function () { /* judged */ }); await sleep(1500); return { rows: await noteRows(pa), n: n }; };
          var cntInv = async function () { return Number((await q11('SELECT count(*) AS n FROM c_invoice WHERE documentno=?', [NO11]))[0].n); };
          var note = async function () { return (await q11("SELECT ad_attachment_id AS a, record_id AS r, textmsg FROM ad_attachment WHERE textmsg LIKE '%File identity%' ORDER BY ad_attachment_id", [])).map(function (r) { return r.textmsg; }); };
          var A1 = await drop1('inv_identity.pdf', F11), c1 = await cntInv(), notes = await note(), shaHex = sha(F11);
          check('P11', 'note', 'the first drop drafts ONE invoice and the attachment\'s text note holds "File identity: sha256 <the dropped bytes\' own sha256>" (issue: nothing to look up)', A1.rows.length === 1 && A1.rows[0].state === 'drafted' && c1 === 1 && notes.some(function (t) { return t.indexOf('File identity: sha256 ' + shaHex) === 0; }), { rows: A1.rows, count: c1, notes: notes, sha: shaHex });
          var s0 = await sig(pa), A2 = await drop1('inv_identity_again.pdf', F11), s1 = await sig(pa), c2 = await cntInv();
          check('P11', 'twice', 'the SAME file dropped again says "Already drafted as ' + NO11 + ' (In Progress). Nothing new was made.", still ONE invoice, the op log and attachments unchanged (issue: two drafts from one file)', A2.rows.length === 1 && A2.rows[0].state === 'refused' && /Already drafted as .*INV-2026-0070 \(In Progress\)\. Nothing new was made\./.test(A2.rows[0].text) && c2 === 1 && s0 === s1, { rows: A2.rows, count: c2, same: s0 === s1 });
          var other = await mk({ number: 'INV-2026-0071' }), A3 = await drop1('inv_other.pdf', await withoutHistory(other));
          check('P11', 'different', 'a DIFFERENT file still drafts (issue: the check refuses everything)', A3.rows.length === 1 && A3.rows[0].state === 'drafted', { rows: A3.rows });
          // an edited copy: the same history root, other bytes (an unrelated embedded file added; the printed page is unchanged)
          var M12 = await mk({ number: 'INV-2026-0072' }), Hroot = Buffer.from((await PW.embedFile(M12.pdf, 'note.txt', new TextEncoder().encode('an edited copy'))).bytes), AH = await drop1('inv_hist.pdf', M12.pdf), s2 = await sig(pa), AE = await drop1('inv_hist_edited.pdf', Hroot), s3 = await sig(pa), hnotes = (await note()).filter(function (t) { return t.indexOf('File identity: sha256 ' + sha(M12.pdf) + '; history root ') === 0; });
          say('  page: first-with-history=' + J(AH.rows) + ' edited=' + J(AE.rows) + ' notes=' + J(await note()));
          say('  §DOORDROP-P11-IDENTITY ' + J(logOf(pa, /^§DOOR-DROP-IDENTITY/, 0)));
          check('P11', 'edited-copy', 'a file with the same history root as one already drafted but other bytes is refused with "An earlier copy of this file became ... Updating a draft from an edited copy is not built yet", 0 ops (issue: a silent duplicate); the first file\'s note carries "history root"', AH.rows.length === 1 && AH.rows[0].state === 'drafted' && hnotes.length === 1 && AE.rows.length === 1 && AE.rows[0].state === 'refused' && /An earlier copy of this file became/.test(AE.rows[0].text) && /not built yet/.test(AE.rows[0].text) && s2 === s3, { first: AH.rows, edited: AE.rows, same: s2 === s3, roots: hnotes.length });
          // the status decides: Completed -> refused in words; Voided -> free again
          var setStatus = async function (st) { await pa.evaluate(function (docno, st) { return new Promise(function (res) { var d = window.__crud.withTipQuery(function (q) { return q('SELECT c_invoice_id, docstatus FROM c_invoice WHERE documentno=?', [docno]); })[0]; window.__crud.applyOpGroup([{ key: 'c_invoice', table: 'c_invoice', verb: 'update', op_type: 'CRUD_UPDATE', id: d.c_invoice_id, changes: { docstatus: { old: d.docstatus, new: st } } }], function (cr) { res(cr); }); }); }, NO11, st); await sleep(600); };
          await setStatus('CO'); var s4 = await sig(pa), AC = await drop1('inv_identity_completed.pdf', F11), s5 = await sig(pa);
          check('P11', 'completed', 'after the draft is Completed the same file says "Already filed as ... Completed: a completed document is not changed by a file.", 0 ops (issue: re-filing a posted document)', AC.rows.length === 1 && AC.rows[0].state === 'refused' && /Already filed as .*INV-2026-0070 and it is Completed/.test(AC.rows[0].text) && s4 === s5, { rows: AC.rows, same: s4 === s5 });
          await setStatus('VO'); var AV = await drop1('inv_identity_voided.pdf', F11), cv = await cntInv();
          say('  §DOORDROP-P11-VOIDED ' + J(AV.rows) + ' count=' + cv);
          check('P11', 'voided', 'after the draft is Voided the same file is filed again (a second record of that DocumentNo exists only when the unique index allows it - the claim is that the identity check does NOT refuse it) (issue: a file locked for ever)', AV.rows.length === 1 && !/Already (drafted|filed)/.test(AV.rows[0].text), { rows: AV.rows, count: cv });
        });
        if (on('P8')) {
          pcost = logOf(pa, /^§DOOR-DROP-COST-PDF/, fromA)[0] || '';
          var FA = await pdfFiles(), reqsAfter = FA.timing.filter(function (r) { return PDFREQ.test(r); }), reqsAfterS = FA.server ? FA.server.filter(function (r) { return PDFREQ.test(r); }) : null, ins = await instrument('after-drop');
          var pl = (pcost.match(/loaded=(\S*)/) || [])[1] || '', pcb = Number((pcost.match(/bytes=(\d+)/) || [])[1]), pcr = Number((pcost.match(/requests=(\d+)/) || [])[1]);
          say('§DOORDROP-COSTPDF ' + (pcost || '(no §DOOR-DROP-COST-PDF line)').replace(/^§DOOR-DROP-COST-PDF /, ''));
          // the timing instrument is BLIND when the page says it fetched files and the timing saw (almost) none: that count is not a measurement, so it is not judged (INCONCLUSIVE), never a 0 that passes or fails a claim
          var blind = pcr >= 6 && reqsAfter.length < 5, why = 'the page\'s own §DOOR-DROP-COST-PDF line says ' + pcr + ' requests but resource timing lists ' + reqsAfter.length + ' PDF files (bufferFullEvents=' + ins.bufferFull + ' swController=' + ins.controller + ' pdfFromSW=' + ins.fromSW + ')';
          var inconclusive = function (key, rule) { INCONC.push('P8.' + key); say('  §DOORDROP-CHECK case=P8 key=' + key + ' INCONCLUSIVE rule="' + rule + '" why="' + why + '"'); };
          var rLazy = 'BEFORE the first PDF drop the page had requested none of the PDF files (pdf.js, its worker, the readers, the marks) and held none';
          check('P8', 'lazy', rLazy + ': globals ' + J(globalsBefore), globalsBefore.pdfjs === 'undefined' && globalsBefore.open === 'undefined' && globalsBefore.marks === 'undefined' && globalsBefore.reader === 'undefined', { globals: globalsBefore });
          if (reqsBeforeS) check('P8', 'lazy-server', rLazy + ' - instrument SERVER (the local server\'s own log of what it handed out): ' + J(reqsBeforeS), reqsBeforeS.length === 0, { server: reqsBeforeS });
          if (blind) inconclusive('lazy-timing', rLazy + ' - instrument TIMING (the page\'s resource timing)');
          else check('P8', 'lazy-timing', rLazy + ' - instrument TIMING (resource timing, which after the drop saw ' + reqsAfter.length + ' PDF files, so it can see them): ' + J(reqsBeforeP), reqsBeforeP.length === 0, { timing: reqsBeforeP });
          var costLine = /ms=\d+ heapMB=-?\d+/.test(pcost) && /pdf\.min/.test(pl) && /pdf_open/.test(pl) && /report_reader/.test(pl) && /pdf_history/.test(pl) && /door_marks/.test(pl) && pcr >= 6 && pcb > 100000;
          check('P8', 'cost', 'the first PDF drop\'s cost is a § line (requests ' + pcr + ', bytes ' + pcb + ', ms, heap) and the files that came with it include pdf.min.js, pdf_open.js, report_reader.js, pdf_history.js, door_marks.js', costLine, { cost: pcost });
          if (blind) inconclusive('cost-requests', 'the files that came with the first drop are seen by the instrument (>= 5 PDF files: ' + (reqsAfterS ? 'server ' + reqsAfterS.length + ', ' : '') + 'timing ' + reqsAfter.length + ')');
          else check('P8', 'cost-requests', 'the instruments see the files that came with the first PDF drop: timing ' + reqsAfter.length + (reqsAfterS ? ', server ' + reqsAfterS.length : '') + ' PDF files (>= 5 each)', reqsAfter.length >= 5 && (!reqsAfterS || reqsAfterS.length >= 5), { timing: reqsAfter.length, server: reqsAfterS ? reqsAfterS.length : 'n/a' });
        }
        await pa.close().catch(function () { /* gone */ });
      }
      await cP.close();

      // ── B: refusals (P5), each judged on the books before and after ──
      if (on('P5')) {
        var cB = await B.browser.createBrowserContext(), UNM = await mk({ number: 'INV-2026-0050' });
        var refuseP = async function (page, key, rule, files, rx) {
          var s0 = await sig(page).catch(function () { return '(no books yet)'; }), n0 = page.__log.length;
          await dropFiles(page, files); await waitDone(page, files.map(function (f) { return f.name; }), n0); var rows = await noteRows(page), s1 = await sig(page).catch(function () { return '(no books yet)'; }), persisted = logOf(page, /^§CRUD-GROUP-PERSIST/, n0).length;
          say('  page: ' + J(rows)); check('P5', key, rule + '; 0 groups committed, no attachment, the books unchanged (' + s0 + ')', rows.length === files.length && rows.every(function (r, i) { return r.state === 'refused' && rx[i].test(r.text); }) && persisted === 0 && s0 === s1, { rows: rows, persisted: persisted, before: s0, after: s1 });
        };
        await guard('P5', 'hq', 'logged in at HQ', async function () {
          var p = await erpOpen(cB, 'erp/idempiere.html'); await erpLogin(p, 11);
          await refuseP(p, 'unmarked', 'a PDF with no marks (the plain page) is refused: "This file is not marked for the ERP yet."', [{ name: 'plain.pdf', bytes: UNM.plain }], [/^plain\.pdf: This file is not marked for the ERP yet\.$/]);
          // a figure changed by ANOTHER tool, consistently (price, line amount, subtotal and total all move together): every arithmetic check would pass; only the history carried inside the file notices
          var R = M1.R, edits = [['D8', '62.75'], ['E8', '125.50'], ['E11', '155.50'], ['E12', '155.50']].map(function (e) { return { cell: e[0], page: 1, box: R.map[e[0]].box, oldText: R.sheet[e[0]].text, newText: e[1] }; });
          var W = await PW.rewriteNumbers(M1.pdf, edits, { substitute: true }); if (!W.ok) throw new Error('the test file could not be made: ' + J(W.refused));
          await refuseP(p, 'changed-outside', 'a marked PDF whose price, line amount, subtotal and total were changed together by another tool (it still adds up) is refused: its history does not match the printed page - "changed outside the PDF page ... Open it on the PDF page and save it again"', [{ name: 'changed.pdf', bytes: Buffer.from(W.bytes) }], [/^changed\.pdf: This PDF was changed outside the PDF page: D8 prints 62\.75, but the history kept inside it says 61\.75\. Open it on the PDF page and save it again\.$/]);
          await refuseP(p, 'damaged', 'a damaged PDF (the first 600 bytes of a marked one) and a bare header are each refused in words: "This PDF is damaged and could not be opened"', [{ name: 'cut.pdf', bytes: M1.pdf.subarray(0, 600) }, { name: 'bare.pdf', bytes: Buffer.from('%PDF-1.4\n%x\n') }], [/^cut\.pdf: This PDF is damaged and could not be opened/, /^bare\.pdf: This PDF is damaged and could not be opened/]);
          await refuseP(p, 'not-ready', 'marks that no longer fit the page (the lines add up to 153.5 but the subtotal prints 99.00: an unmarked-history PDF made by another tool) are refused in the page\'s plain words, not the engine\'s',
            [{ name: 'bad_sub.pdf', bytes: await withoutHistory(await mk({ number: 'INV-2026-0051', subtotal: '99.00' })) }], [/^bad_sub\.pdf: Not filed: The lines add up to 153\.50, but the subtotal prints 99\.00\.$/]);
          await p.close();
        });
        await guard('P5', 'org-star', 'organisation *', async function () {
          var p = await erpOpen(cB, 'erp/idempiere.html'); await erpLogin(p, null);
          await refuseP(p, 'org-star', 'logged in with organisation * a marked PDF is refused in words ("Choose an organisation at login: a document cannot be filed under *.")', [{ name: 'inv_marked.pdf', bytes: M1.pdf }], [/^inv_marked\.pdf: Choose an organisation at login: a document cannot be filed under \*\.$/]);
          await p.close();
        });
        await cB.close();
      }

      // ── C: slice A's .xlsx on the EXISTING workbook path (P4) ──
      if (on('P4')) {
        var cC = await B.browser.createBrowserContext();
        await guard('P4', 'xlsx', 'the marked workbook', async function () {
          var p = await erpOpen(cC, 'erp/idempiere.html'); await erpLogin(p, 11); var q = erpQT(p), n0 = p.__log.length;
          await dropFiles(p, [{ name: 'inv_marked.xlsx', bytes: M1.xlsx }], '#idmp-content'); await waitDone(p, ['inv_marked.xlsx'], n0).catch(function () { /* judged */ }); await sleep(2500);
          var inv = await q('SELECT docstatus, posted FROM c_invoice WHERE documentno=?', [PNO]), fp = inv.length ? await fingerprint(q, PNO) : '[]', rows = await noteRows(p), cost = logOf(p, /^§DOOR-DROP-COST /, n0)[0] || '', ld = (cost.match(/loaded=(\S*)/) || [])[1] || '';
          say('  page: ' + J(rows));
          if (!fpOracle) fpOracle = (await oracleP(PNO)).fp;
          check('P4', 'same', 'slice A\'s saved .xlsx, dropped, drafts ONE invoice ' + PNO + ' In Progress (not posted) whose fingerprint is the node oracle\'s' + (fpP1 ? ' AND the PDF drop\'s (P1)' : '') + ', through the EXISTING workbook readers (no PDF file requested: ' + ld + ')',
            inv.length === 1 && inv[0].docstatus === 'IP' && inv[0].posted === 'N' && fp === fpOracle && (!fpP1 || fp === fpP1) && rows.length === 1 && rows[0].state === 'drafted' && !PDFREQ.test(ld.replace(/sheet_history\.js/, '')) && /xlsx\.mini/.test(ld), { inv: inv, same: fp === fpOracle, samePdf: fpP1 ? fp === fpP1 : 'n/a', rows: rows, loaded: ld });
          await p.close();
        });
        await cC.close();
      }

      // ── D: a supplier invoice -> the purchase window (P6); a printed currency -> the draft's currency (P9) ──
      if (on('P6') || on('P9')) {
        var cD = await B.browser.createBrowserContext();
        await guard('P6', 'supplier', 'the supplier invoice', async function () {
          var p = await erpOpen(cD, 'erp/idempiere.html'); await erpLogin(p, 11); var q = erpQT(p), qd = erpQ(p);
          if (on('P6')) {
            var SUP = await mk({ number: 'SUP-2026-0001', customer: 'C&W' }, { kind: 'supplier', header: { grandtotal: null } }), dt = (await qd("SELECT ad_window_id AS so, po_window_id AS po FROM ad_table WHERE lower(tablename)='c_invoice'", []))[0];
            var wn = async function (id) { return (await qd('SELECT name FROM ad_window WHERE ad_window_id=?', [id]))[0].name; }, soName = await wn(dt.so), poName = await wn(dt.po), n0 = p.__log.length;
            await dropFiles(p, [{ name: 'supplier.pdf', bytes: SUP.pdf }], '#idmp-content'); await waitDone(p, ['supplier.pdf'], n0).catch(function () { /* judged */ }); await sleep(2500);
            var inv = (await q('SELECT * FROM c_invoice WHERE documentno=?', ['SUP-2026-0001']))[0] || {}, s = await snap(p), dr = logOf(p, /^§DOOR-DROP-DRAFT/, n0)[0] || '', rows = await noteRows(p);
            var poTabs = (await qd("SELECT Name AS n FROM AD_Tab WHERE AD_Window_ID=? AND IsActive='Y' ORDER BY SeqNo", [dt.po])).map(function (r) { return r.n; });
            say('  page: ' + dr); say('  page: ' + J(rows));
            check('P6', 'purchase-window', 'a SUPPLIER invoice (AP Invoice, IsSOTrx N) is drafted In Progress and opens in the PURCHASE window of the dictionary (AD_Table.PO_Window_ID ' + dt.po + ' "' + poName + '", not the sales window ' + dt.so + ' "' + soName + '"): the open window\'s tab is "' + poName + '", its tabs are that window\'s, its form shows the draft',
              inv.issotrx === 'N' && inv.docstatus === 'IP' && inv.posted === 'N' && dt.po !== dt.so && s.wins.indexOf(poName) >= 0 && s.wins.indexOf(soName) < 0 && J(s.tabs) === J(poTabs) && s.form.documentno === 'SUP-2026-0001' && new RegExp('window=' + dt.po + ' ').test(dr), { issotrx: inv.issotrx, status: inv.docstatus, wins: s.wins, tabs: s.tabs, po: poTabs, form: s.form, line: dr });
          }
          if (on('P9')) {
            var n1 = p.__log.length, pk = { header: { currency: 'D5' } }, EUR = await mk({ number: 'CUR-2026-0001', currency: 'EUR' }, pk), USD0 = await mk({ number: 'CUR-2026-0002', currency: 'EUR' });
            var eur = (await qd("SELECT c_currency_id AS id FROM c_currency WHERE iso_code='EUR'", []))[0].id, usd = (await qd("SELECT c_currency_id AS id FROM c_currency WHERE iso_code='USD'", []))[0].id;
            await dropFiles(p, [{ name: 'cur_eur.pdf', bytes: EUR.pdf }], '#idmp-content'); await waitDone(p, ['cur_eur.pdf'], n1).catch(function () { /* judged */ }); await sleep(2000);
            var n2 = p.__log.length; await dropFiles(p, [{ name: 'cur_unmarked.pdf', bytes: USD0.pdf }], '#idmp-content'); await waitDone(p, ['cur_unmarked.pdf'], n2).catch(function () { /* judged */ }); await sleep(2000);
            var ie = (await q('SELECT c_currency_id, docstatus FROM c_invoice WHERE documentno=?', ['CUR-2026-0001']))[0] || {}, iu = (await q('SELECT c_currency_id, docstatus FROM c_invoice WHERE documentno=?', ['CUR-2026-0002']))[0] || {};
            say('  page: ' + J(await noteRows(p)));
            check('P9', 'currency', 'the printed code EUR marked as Currency drafts the invoice in EUR (C_Currency_ID ' + eur + ') through Import Invoice\'s own "Set Currency" (ImportInvoice.java:205-212); the same page with the code NOT marked drafts in the price list\'s currency USD (' + usd + ') as before',
              Number(ie.c_currency_id) === Number(eur) && ie.docstatus === 'IP' && Number(iu.c_currency_id) === Number(usd) && iu.docstatus === 'IP' && eur !== usd, { marked: ie, unmarked: iu, eur: eur, usd: usd });
          }
          await p.close();
        });
        await cD.close();
      }

      // ── E: "Use <Name>" (P7) ──
      if (on('P7')) {
        var cE = await B.browser.createBrowserContext();
        await guard('P7', 'use', 'Use <Name>', async function () {
          var p = await erpOpen(cE, 'erp/idempiere.html'); await erpLogin(p, 11); var q = erpQT(p), cnt = async function (sql, a) { return Number((await q(sql, a || []))[0].n); };
          var askU = function () { return p.evaluate(function () { var d = document.getElementById('door-drop-ask'); return d ? { text: (d.querySelector('[data-ask="text"]') || {}).textContent, focus: (document.activeElement && document.activeElement.getAttribute('data-ask')) || null, buttons: Array.prototype.map.call(d.querySelectorAll('button'), function (b) { return b.getAttribute('data-ask') + ':' + b.textContent; }) } : null; }); };
          var waitU = async function (from, re) { await waitLog(p, re || /^§DOOR-DROP-USE-SHOWN/, from, 60000).catch(function () { /* judged */ }); await sleep(300); return askU(); };
          var gSince = function (from) { return logOf(p, /^§CRUD-GROUP-PERSIST ops=\d+/, from).length; };
          var bpAll = function () { return cnt('SELECT count(*) AS n FROM c_bpartner'); }, cw = (await q("SELECT c_bpartner_id AS id, value, name FROM c_bpartner WHERE value='C&W'", []))[0];
          var CW = await mk({ number: 'USE-0001', customer: 'C&W Construction' });
          // 1. the offer: exactly one active partner is named "C&W Construction" (key C&W); Escape = Cancel writes nothing
          var s0 = await sig(p), bp0 = await bpAll(), n0 = p.__log.length;
          await dropFiles(p, [{ name: 'use1.pdf', bytes: CW.pdf }], '#idmp-content'); var a1 = await waitU(n0), open1 = gSince(n0), sOpen = await sig(p);
          check('P7', 'offer', 'a PDF printing the partner as "C&W Construction" (not a search key; the one active partner of that Name has the key C&W) shows ONE dialog BEFORE any op naming both, with Cancel / Create new / Use C&W Construction, focus on Use; while it is open 0 groups, books unchanged',
            !!a1 && a1.text === 'use1.pdf: The partner "C&W Construction" is not in the books under that key, but a Business Partner named "C&W Construction" is (key C&W). Use C&W Construction, or create a new partner?' && J(a1.buttons) === J(['cancel:Cancel', 'create:Create new', 'use:Use C&W Construction']) && a1.focus === 'use' && open1 === 0 && sOpen === s0, { ask: a1, groups: open1, same: sOpen === s0 });
          await p.keyboard.press('Escape'); await waitDone(p, ['use1.pdf'], n0); var r1 = await noteRows(p), s1 = await sig(p);
          check('P7', 'cancel', 'Escape = Cancel: the dialog is gone, 0 groups, no partner, no draft, no attachment, the books equal to before, and the line says nothing was created', (await askU()) === null && gSince(n0) === 0 && s1 === s0 && (await bpAll()) === bp0 && r1.length === 1 && r1[0].state === 'cancelled' && /Cancelled: nothing was created\./.test(r1[0].text), { rows: r1, same: s1 === s0 });
          // 2. Create new: the engine's ordinary answer (no country is printed, so legacy cannot make the partner), nothing created
          var n2 = p.__log.length; await dropFiles(p, [{ name: 'use1.pdf', bytes: CW.pdf }], '#idmp-content'); await waitU(n2); await p.click('#door-drop-ask [data-ask="create"]'); await settle(p, 'use1.pdf', n2); var r2 = await noteRows(p);
          check('P7', 'create-new', 'Create new takes the printed text as the key as before: legacy\'s Import Invoice cannot make a partner without a country and says so in words; 0 groups, 0 partners created', r2.length === 1 && r2[0].state === 'refused' && /Invalid Country, No BPartner/.test(r2[0].text) && gSince(n2) === 0 && (await bpAll()) === bp0, { rows: r2 });
          // 3. Use (Enter on the focused button): the draft is on THAT partner; the staged row's key is the only thing changed; nothing created
          var n3 = p.__log.length; await dropFiles(p, [{ name: 'use1.pdf', bytes: CW.pdf }], '#idmp-content'); await waitU(n3); await p.keyboard.press('Enter'); await settle(p, 'use1.pdf', n3); await sleep(2000);
          var r3 = await noteRows(p), inv = (await q('SELECT c_invoice_id, c_bpartner_id, docstatus, posted FROM c_invoice WHERE documentno=?', ['USE-0001']))[0] || {}, newLogs = logOf(p, /^§IMPORT_INVOICE_NEW-BP/, n3).length, g3 = logOf(p, /^§CRUD-GROUP-PERSIST ops=\d+/, n3).map(function (l) { return Number((l.match(/ops=(\d+)/) || [])[1]); });
          check('P7', 'use', 'Use (Enter on the focused button): ONE draft USE-0001 In Progress on the existing partner C&W (C_BPartner_ID ' + (cw && cw.id) + '), 0 partners created (the partner count stays ' + bp0 + ', no new-partner step ran), 2 groups (the draft, the attachment), the words say which partner was used',
            !!cw && Number(inv.c_bpartner_id) === Number(cw.id) && inv.docstatus === 'IP' && inv.posted === 'N' && (await bpAll()) === bp0 && newLogs === 0 && g3.length === 2 && r3.length === 1 && r3[0].state === 'drafted' && /Used the existing Business Partner C&W Construction \(key C&W\)\./.test(r3[0].text) && !/Created:/.test(r3[0].text), { inv: inv, cw: cw, bp: [bp0, await bpAll()], newLogs: newLogs, groups: g3, rows: r3 });
          // 4. the same offer when legacy COULD make the partner (a country is printed): Use still creates nothing
          var CW2 = await mk({ number: 'USE-0002', customer: 'C&W Construction', country: 'FR' }, { header: { countrycode: 'D4' } }), n4 = p.__log.length;
          await dropFiles(p, [{ name: 'use2.pdf', bytes: CW2.pdf }], '#idmp-content'); var a4 = await waitU(n4); await p.click('#door-drop-ask [data-ask="use"]'); await settle(p, 'use2.pdf', n4); await sleep(2000);
          var inv4 = (await q('SELECT c_bpartner_id, docstatus FROM c_invoice WHERE documentno=?', ['USE-0002']))[0] || {}, r4 = await noteRows(p);
          check('P7', 'use-needs-master', 'with a country printed (legacy would create the partner) the same offer appears and Use drafts USE-0002 on C&W with 0 partners created, no "Create them" dialog', !!a4 && /Use C&W Construction/.test(a4.text) && Number(inv4.c_bpartner_id) === Number(cw.id) && inv4.docstatus === 'IP' && (await bpAll()) === bp0 && r4[0].state === 'drafted' && !(await askU()), { ask: a4 && a4.text, inv: inv4, rows: r4 });
          // 5. two equal names: no offer. Two partners named "Twin Partner Ltd" are made the way a user makes them (a workbook drop, then OK); a PDF printing that name is then NOT offered "Use"
          var lines = SAMPLE.LINES.map(function (l) { return { product: l.product, description: l.description, qty: l.qty, price: l.price }; });
          var mkTwin = async function (key, docno, contact, email) {
            var nn = p.__log.length; await dropFiles(p, [{ name: docno + '.xlsx', bytes: mdBytes({ partner: key, name: 'Twin Partner Ltd', docno: docno, lines: lines, contact: contact, email: email }) }], '#idmp-content');
            var a = await waitLog(p, /^§DOOR-DROP-(ASK|USE)-SHOWN/, nn, 60000).catch(function () { return ''; }); await sleep(300);
            if (/USE-SHOWN/.test(a)) { await p.click('#door-drop-ask [data-ask="create"]'); await waitLog(p, /^§DOOR-DROP-ASK-SHOWN/, nn, 60000); await sleep(300); }
            await p.click('#door-drop-ask [data-ask="ok"]'); await waitDone(p, [docno + '.xlsx'], nn); await sleep(1500); return /USE-SHOWN/.test(a);
          };
          var offeredA = await mkTwin('TW-A', 'TW-0001', 'Tina Twin', 'tina@twin.example.test'), offeredB = await mkTwin('TW-B', 'TW-0002', 'Tom Twin', 'tom@twin.example.test');
          var twins = await cnt("SELECT count(*) AS n FROM c_bpartner WHERE name='Twin Partner Ltd'");
          check('P7', 'twin-setup', 'the second partner of the same Name is made through the dialogs: the first drop (no partner of that name) is NOT offered Use, the second IS (one equal name) and Create new makes it: two partners named "Twin Partner Ltd"', offeredA === false && offeredB === true && twins === 2, { offeredA: offeredA, offeredB: offeredB, twins: twins });
          var TW = await mk({ number: 'TW-0003', customer: 'Twin Partner Ltd' }), s5 = await sig(p), n5 = p.__log.length;
          await dropFiles(p, [{ name: 'twin.pdf', bytes: TW.pdf }], '#idmp-content'); await waitDone(p, ['twin.pdf'], n5); var r5 = await noteRows(p), s6 = await sig(p);
          check('P7', 'two-equal', 'a PDF printing "Twin Partner Ltd" (TWO active partners have that Name) is NOT offered Use (0 Use dialogs), is refused in words that say why ("2 Business Partners are already named ... so none can be picked for you"); nothing written', logOf(p, /^§DOOR-DROP-USE-SHOWN/, n5).length === 0 && r5.length === 1 && r5[0].state === 'refused' && /2 Business Partners are already named "Twin Partner Ltd", so none can be picked for you\./.test(r5[0].text) && s5 === s6, { rows: r5, same: s5 === s6 });
          var TW2 = await mk({ number: 'TW-0004', customer: 'Twin Partner Ltd', country: 'FR' }, { header: { countrycode: 'D4' } }), n6 = p.__log.length;
          await dropFiles(p, [{ name: 'twin2.pdf', bytes: TW2.pdf }], '#idmp-content'); var a6 = await waitLog(p, /^§DOOR-DROP-ASK-SHOWN/, n6, 60000).catch(function () { return ''; }); await sleep(300); var d6 = await askU(); await p.keyboard.press('Escape'); await waitDone(p, ['twin2.pdf'], n6);
          check('P7', 'two-equal-ask', 'with a country printed the dialog is the ordinary "Create them" one (OK / Cancel only, no Use) and it says that 2 Business Partners are already named "Twin Partner Ltd"', !!d6 && /^twin2\.pdf: This document needs 1 new Business Partner \(Twin Partner Ltd\)\. Create it and draft the invoice\? 2 Business Partners are already named "Twin Partner Ltd", so none can be picked for you\.$/.test(d6.text) && J(d6.buttons) === J(['cancel:Cancel', 'ok:OK']) && logOf(p, /^§DOOR-DROP-USE-SHOWN/, n6).length === 0, { ask: d6 });
          await p.close();
        });
        await cE.close();
      }
      ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11'].forEach(function (c) { if (on(c)) verdict(c); });
    }

    // ═════════ D6: the existing drop zones still take their own drops with the overlay listening ═════════
    if (on('D6')) {
      var c3 = await B.browser.createBrowserContext();
      await guard('D6', 'zones', 'the reachable drop zones', async function () {
        var p = await erpOpen(c3, 'erp/idempiere.html'); await erpLogin(p, 11); var n0 = p.__log.length, tb = fs.readFileSync(path.join(ERP, 'overlay/ninja/samples/ninja_tb_sample.xlsx'));
        var zone = async function (sel, files, text) {   // a drop ON the zone: returns whether the zone took it (default cancelled) and whether the overlay claimed any file
          var m = p.__log.length;
          var r = await p.evaluate(function (s, fs, txt) {
            var el = document.querySelector(s); if (!el) return null; var dt = new DataTransfer();
            fs.forEach(function (f) { var u = Uint8Array.from(atob(f.b64), function (c) { return c.charCodeAt(0); }); dt.items.add(new File([u], f.name)); }); if (txt) dt.setData('text/plain', txt);
            var o = {}; ['dragover', 'drop'].forEach(function (n) { o[n] = !el.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); }); return o;
          }, sel, (files || []).map(function (f) { return { name: f.name, b64: f.bytes.toString('base64') }; }), text || '');
          await sleep(2500); return { took: r, overlayLines: logOf(p, /^§DOOR-DROP file=|^§DOOR-DROP-DRAFT/, m).length, m: m };
        };
        // 1. the Excel Report pill's drop zone (ninja_pill.js np-drop; overlay/ninja/report_pill.js captures it): a report template goes to the report flow, nothing is drafted
        await p.evaluate(function () { window.NinjaPill.open({ db: window.__idmpDb }); }); await p.waitForSelector('#np-drop', { timeout: 20000 });
        var z1 = await zone('#np-drop', [{ name: 'ninja_tb_sample.xlsx', bytes: tb }]); var np = await p.evaluate(function () { return { run: !!document.getElementById('np-run'), out: (document.getElementById('np-out') || {}).textContent }; });
        check('D6', 'excel-report', 'the Excel Report pill\'s own drop zone took a report workbook (default cancelled), its report flow started (Run report offered), and the overlay claimed nothing (0 door lines)', !!z1.took && z1.took.drop === true && np.run === true && z1.overlayLines === 0, { z: z1, np: np });
        await p.evaluate(function () { var c = document.getElementById('np-close'); if (c) c.dispatchEvent(new Event('pointerup')); });
        // 2. the Home screen's Recent Items trash (overlay/home.js): a text drag, no file
        var tr = await p.evaluate(function () { return !!document.querySelector('.ri-trash'); });
        if (tr) { var z2 = await zone('.ri-trash', [], '12345'); check('D6', 'recent-trash', 'the Home\'s Recent Items trash took its text drop (§DASH-RECENT drop id=12345 logged) and the overlay (which acts only on files) claimed nothing', !!z2.took && z2.took.drop === true && logOf(p, /^§DASH-RECENT drop id=12345/, z2.m).length === 1 && z2.overlayLines === 0, { z: z2 }); }
        else say('§DOORDROP-NOTE D6 recent-trash: the Home screen was not showing (no .ri-trash): not exercised');
        // 3. the ERP picker's chain-file zone (erp_picker.js ep-drop): open the migrate dialog, choose Odoo, go to step 3
        await p.evaluate(function () { window.ErpPicker.open({ mode: 'migrate' }); }); await sleep(800);
        await p.evaluate(function () { var e = document.querySelector('#ep-overlay [data-erp="odoo"], #ep-overlay [data-key="odoo"]') || Array.prototype.filter.call(document.querySelectorAll('#ep-overlay .ep-erp, #ep-overlay button, #ep-overlay div'), function (x) { return /^Odoo/.test((x.textContent || '').trim()); })[0]; if (e) e.click(); }); await sleep(600);
        await p.evaluate(function () { var g = document.getElementById('ep-go'); if (g && !g.disabled) g.click(); }); await sleep(1500);
        var hasEp = await p.evaluate(function () { return !!document.getElementById('ep-drop'); });
        if (hasEp) { var z3 = await zone('#ep-drop', [{ name: 'chain.json', bytes: Buffer.from('not json') }]); var ept = await p.evaluate(function () { return (document.getElementById('ep-droptxt') || {}).textContent; });
          check('D6', 'erp-picker', 'the ERP picker\'s chain-file zone took a dropped file (default cancelled) and answered with its own words ("Not a valid chain file"), the overlay claimed nothing', !!z3.took && z3.took.drop === true && /Not a valid chain file/.test(String(ept)) && z3.overlayLines === 0, { z: z3, text: ept }); }
        else say('§DOORDROP-NOTE D6 erp-picker: the picker did not reach its step-3 drop zone through the page\'s own dialog: not exercised');
        await p.evaluate(function () { if (window.ErpPicker && window.ErpPicker.close) window.ErpPicker.close(); });
        say('§DOORDROP-NOTE D6 not exercised: the plugin engine\'s model-sheet zone (#pe-drop exists only for the System Administrator role: this login has none: ' + (await p.evaluate(function () { return !document.getElementById('pe-drop'); })) + ') and the kanban columns (KanbanLens.mount needs the lens page)');
        await p.close();
      });
      verdict('D6');
    }
    if (B.pageErrors.length) say('§DOORDROP-PAGEERRORS n=' + B.pageErrors.length + ' ' + J(B.pageErrors.filter(function (e, i, a) { return a.indexOf(e) === i; }).slice(0, 5)));
    say('§DOORDROP-NET serverRequests=' + NET.requests + ' notGET=' + NET.notGet.length + ' pageRequestsToOtherHosts=' + B.external.length);
    await B.browser.close();
  } else ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9'].forEach(function (c) { if (on(c)) verdict(c); });
  srv.srv.close();
  if (ACTIVE) say('§DOORDROP-MUTANT-SERVED name=' + ACTIVE.name + ' file=' + ACTIVE.file + ' matches=' + NET.mutantApplied);

  // ═══ the lane's older witnesses must print their verdict lines unchanged ═══
  if (!MUTANT && !NO_OVERLAY && !BASE && !ONLY.length && process.env.DOORDROP_SKIP_OLD !== '1') {
    await guard('D9', 'old', 'the older witnesses of this lane', async function () {
      [['witness_sheet_door.js', /§SDOOR-VERDICT PASS judged=44 failed=0/], ['witness_sheet_addin.js', /§SADDIN-VERDICT PASS/], ['witness_sheet_history.js', /§SHIST-VERDICT PASS/]].forEach(function (w) {
        var env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
        var out = cp.spawnSync(process.execPath, [path.join(__dirname, w[0])], { encoding: 'utf8', maxBuffer: 64 << 20, env: env }).stdout || '', line = (out.match(new RegExp(String(w[1]).slice(1, -1).replace(/ PASS.*$/, ' \\w+.*'))) || [''])[0];
        say('  §DOORDROP-OLD ' + w[0] + ' -> ' + line.slice(0, 170)); check('D9', w[0], w[0] + ' prints ' + String(w[1]).slice(1, -1), w[1].test(line), line);
      });
    });
    verdict('D9');
  }

  // ═══ MUTANTS ═══
  if (process.env.DOORDROP_MUTANTS === '1' && !MUTANT && !BASE) {
    var killed = 0, list = MUT.filter(function (m) { return !m.failsBefore; });
    list.forEach(function (m) {
      var env = Object.assign({}, process.env, { DOORDROP_MUTANT: m.name, DOORDROP_MUTANTS: '', DOORDROP_ONLY: m.kills }); delete env.DBUS_SESSION_BUS_ADDRESS;
      var out = cp.spawnSync(process.execPath, [__filename], { env: env, encoding: 'utf8', maxBuffer: 64 << 20 }).stdout || '';
      var line = (out.match(new RegExp('§DOORDROP-' + m.kills + ' verdict=\\w+[^\\n]*')) || [''])[0], applied = (out.match(/§DOORDROP-MUTANT-SERVED[^\n]*matches=(\w+)/) || [])[1];
      var missing = (m.needFail || []).filter(function (k) { return !new RegExp('§DOORDROP-CHECK case=' + m.kills + ' key=' + k + ' FAIL').test(out); });   // a kill must come from EVERY named claim (e.g. both instruments), not from one of them
      var state = applied !== '1' ? 'NOT-APPLIED' : !/verdict=FAIL/.test(line) ? 'SURVIVED' : !/threw=0/.test(line) ? 'CRASHED' : missing.length ? 'PARTIAL-KILL(' + missing.join(',') + ' did not fail)' : 'KILLED';
      if (state === 'KILLED') killed++;
      var first = (out.match(new RegExp('§DOORDROP-CHECK case=' + m.kills + ' key=\\S+ FAIL')) || [''])[0];
      if (m.needFail) say('  §DOORDROP-MUTANT-NEEDS ' + m.name + ' every one of ' + J(m.needFail) + ' must FAIL: ' + J(m.needFail.map(function (k) { return k + '=' + (missing.indexOf(k) < 0 ? 'FAIL' : 'not-failed'); })));
      say('§DOORDROP-MUTANT name=' + m.name + ' kills=' + m.kills + ' ' + state + ' matches=' + applied + ' child="' + line + '" first="' + first + '"');
    });
    say('§DOORDROP-MUTANTS killed=' + killed + '/' + list.length);
    if (killed !== list.length) ALL.failed++;
  }
  var names = Object.keys(CASES), vs = names.map(function (c) { return CASES[c].failed ? 'FAIL' : INCONC.some(function (k) { return k.indexOf(c + '.') === 0; }) ? 'PASS-PARTIAL' : 'PASS'; });
  var overall = !ALL.judged || !B.browser ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : INCONC.length ? 'PASS-PARTIAL' : 'PASS';
  if (INCONC.length) say('§DOORDROP-NOT-JUDGED ' + INCONC.length + ' claim(s) could not be judged by the instrument and are NOT counted as passed: ' + J(INCONC));
  say('§DOORDROP-VERDICT ' + overall + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' cases=' + J(names) + ' ' + J(vs) + (B.browser ? ' (headless Chromium on the real idempiere.html, synthetic DragEvent with real Files)' : ' (NO browser: the page judged nothing)'));
  process.exit(overall === 'PASS' || overall === 'PASS-PARTIAL' ? 0 : 1);
})().catch(function (e) { say('§DOORDROP-VERDICT FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
