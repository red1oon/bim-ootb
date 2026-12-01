// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// marks_fixture.js - the MARKED sample invoice, made in node, byte for byte the same on every run (NO binary in git): the PDF and the .xlsx that the PDF page's "Mark for the ERP" hands back for the sample invoice.
// For the next builder (SHEET_FRONT_DOOR.md §34.3, slice B: the ERP reads a dropped PDF): a witness calls
//     var F = await require('<repo>/pdf/tests/marks_fixture.js').make();          // F.pdf, F.xlsx = Uint8Array; F.tpl = the marks; F.history = the file's history lines; F.text = the marks as embedded
//   and drops F.pdf / F.xlsx on the ERP. W-PDF-MARKS (pdf/tests/witness_pdf_marks.js) proves that what the real page downloads carries the SAME marks and a verifying history (case M2/M3), so this is the page's file,
//   not a second idea of it. It uses only the page's own modules (pdf_open, report_reader, door_marks, pdf_history, pdf_write, erp/sheet_history, SheetJS): no PDF or hashing code of its own.
//   make({ picks }) takes other marks (default SAMPLE_PICKS); make({ pdf }) another page (default the sample invoice made by pdf/corpus/make_sample_invoice.js).
'use strict';
var fs = require('fs'), path = require('path');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), ERP = path.join(ROOT, 'erp');
var AT_FIRST = '2026-11-29T00:00:00.000Z', AT_MARKS = '2026-11-29T00:00:01.000Z';
// the presses a person makes on the sample invoice (cells of the reader's own sheet of page 1, rows 8 to 9 = the two lines), in the order of the panel
var SAMPLE_PICKS = { kind: 'customer', sheet: 'Report', header: { partner: 'B3', date: 'B5', docno: 'B4', subtotal: 'E11', grandtotal: 'E12' }, cols: { product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' }, dateFormat: 'dd/MM/yyyy' };
function libs() {
  var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
  return { pdfjs: pdfjs, PO: require(path.join(PDFD, 'pdf_open.js')), RR: require(path.join(PDFD, 'report_reader.js')), PW: require(path.join(PDFD, 'pdf_write.js')), PH: require(path.join(PDFD, 'pdf_history.js')), DM: require(path.join(PDFD, 'door_marks.js')),
    SH: require(path.join(ERP, 'sheet_history.js')), SA: require(path.join(ERP, 'sheet_addin/host_shim.js')), XLSX: require(path.join(ERP, 'xlsx.mini.min.js')) };
}
async function make(o) {
  o = o || {}; var L = libs(), picks = o.picks || SAMPLE_PICKS, quiet = console.log; console.log = function () {};   // the reader's own § line is not this file's
  try {
    var pdf0 = o.pdf || await require(path.join(PDFD, 'corpus/make_sample_invoice.js')).make();
    var doc = await L.PO.open(L.pdfjs, pdf0), R = L.RR.read(doc.items, { page: 1 }), rdn = function (p) { return L.RR.read(doc.items, { page: p, textCells: true }); }, T = L.DM.template(picks, (picks.more && picks.more.length) || picks.linesPage != null || Object.keys(picks.header || {}).some(function (r) { return /^p[1-9]\d*!/.test(picks.header[r]); }) ? rdn : R), text = L.DM.text(T.tpl);   // §50: marks over several pages are read through a page -> reader function
    // the history exactly as the page records it: the page as first read, then the marks as the text of A1 of the sheet _door_tags
    var g = await L.PH.start(L.SH, L.RR, [], null, R, 1, null, 'report-reader', AT_FIRST), history = g.entry ? [g.entry] : [], lines = g.entry ? [g.line] : [], snap = g.snapshot || null;   // a page 1 with no table has nothing to snapshot: the history then starts with the marks
    var next = {}; Object.keys(snap || {}).forEach(function (k) { next[k] = snap[k]; }); next[L.DM.SHEET] = { A1: { v: text, f: null } };
    var r = await L.SH.record(history, snap, next, 'you', AT_MARKS); history.push(r.entry); lines.push(r.line);
    var pdf = (await L.PH.save(L.PW, pdf0, lines)).bytes; pdf = (await L.PW.embedFile(pdf, L.DM.NAME, new TextEncoder().encode(text))).bytes;
    var wb = L.RR.toWorkbook(L.XLSX, R); L.PH.toWorkbook(L.XLSX, wb, lines, L.SA.splitLine, L.SA.CELL_LIMIT); L.DM.toWorkbook(L.XLSX, wb, T.tpl);
    return { pdf: pdf, xlsx: L.PH.xlsxBytes(L.XLSX, wb), tpl: T.tpl, text: text, history: lines, R: R, problems: T.problems };
  } finally { console.log = quiet; }
}
// §50: the MARKED multi-page invoice, made the way a person marks it on the PDF page: partner / number / date on page 1, the lines' columns pressed on page 1, the table continuing on each later page (columns found BY POSITION, DoorMarks.continueBlock),
//   the totals pressed on the last page. o.over = the made invoice (pdf/corpus/make_multipage_invoice.js options), o.sum = the printed total, o.cols = page 1's line columns. Returns what make() returns, plus .picks and .rd (page -> the reader's result, text cells on).
async function makeMulti(o) {
  o = o || {}; var L = libs(), quiet = console.log; console.log = function () {};
  try {
    var MP = require(path.join(PDFD, 'corpus/make_multipage_invoice.js')), over = Object.assign({ customer: 'C&W', number: 'INV-2026-0099', date: '20/11/2026' }, o.over || {}), pdf0 = await MP.make(over), doc = await L.PO.open(L.pdfjs, pdf0), memo = {};
    var rd = function (p) { return memo[p] || (memo[p] = L.RR.read(doc.items, { page: p, textCells: true })); };
    var at = function (R, text) { return Object.keys(R.sheet).filter(function (a) { return R.sheet[a].text === text; }).sort(function (x, y) { return L.DM.split(x).row - L.DM.split(y).row; }); };
    var n = doc.pages, R1 = rd(1), sums = at(rd(n), o.sum || over.total || over.subtotal || ''), q = function (p, a) { return p === 1 ? a : 'p' + p + '!' + a; };
    var hdr = { partner: at(R1, over.customer)[0], docno: at(R1, over.number)[0], date: at(R1, over.date)[0] }; if (sums[0]) hdr.subtotal = q(n, sums[0]); if (sums[1]) hdr.grandtotal = q(n, sums[1]);
    var first = o.linesPage || 1, base = Object.assign({ kind: o.kind || 'customer', sheet: 'Report', header: hdr, cols: o.cols || { product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' }, dateFormat: 'dd/MM/yyyy' }, first !== 1 ? { linesPage: first } : {}), t0 = L.DM.template(base, rd), more = [], problems = t0.problems.slice();
    for (var p = first + 1; p <= n; p++) { var cb = L.DM.continueBlock(t0.tpl, rd(first), p, rd(p)); problems = problems.concat(cb.problems); more.push(cb.block); }
    var picks = Object.assign({}, base, { more: more }), T = L.DM.template(picks, rd), text = L.DM.text(T.tpl), R = L.RR.read(doc.items, { page: 1 });
    var g = await L.PH.start(L.SH, L.RR, [], null, R, 1, null, 'report-reader', AT_FIRST), history = g.entry ? [g.entry] : [], lines = g.entry ? [g.line] : [], snap = g.snapshot || null;   // a page 1 with no table has nothing to snapshot: the history then starts with the marks
    var next = {}; Object.keys(snap || {}).forEach(function (k) { next[k] = snap[k]; }); next[L.DM.SHEET] = { A1: { v: text, f: null } };
    var r = await L.SH.record(history, snap, next, 'you', AT_MARKS); history.push(r.entry); lines.push(r.line);
    var pdf = (await L.PH.save(L.PW, pdf0, lines)).bytes; pdf = (await L.PW.embedFile(pdf, L.DM.NAME, new TextEncoder().encode(text))).bytes;
    return { pdf: pdf, plain: pdf0, tpl: T.tpl, text: text, history: lines, picks: picks, rd: rd, doc: doc, problems: problems.concat(T.problems), pages: n };
  } finally { console.log = quiet; }
}
module.exports = { make: make, makeMulti: makeMulti, SAMPLE_PICKS: SAMPLE_PICKS, AT_FIRST: AT_FIRST, AT_MARKS: AT_MARKS };
if (require.main === module) make().then(function (F) {
  var out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'sample_invoice_marked.pdf'), F.pdf); fs.writeFileSync(path.join(out, 'sample_invoice_marked.xlsx'), F.xlsx);
  console.log('§PDFMARKS-FIXTURE pdf=' + F.pdf.length + ' xlsx=' + F.xlsx.length + ' history=' + F.history.length + ' marks=' + F.text.length + ' out=' + out);
  process.exit(0);
}).catch(function (e) { console.log('§PDFMARKS-FIXTURE FAIL ' + (e && e.stack || e)); process.exit(1); });
