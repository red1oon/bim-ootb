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
    var doc = await L.PO.open(L.pdfjs, pdf0), R = L.RR.read(doc.items, { page: 1 }), T = L.DM.template(picks, R), text = L.DM.text(T.tpl);
    // the history exactly as the page records it: the page as first read, then the marks as the text of A1 of the sheet _door_tags
    var g = await L.PH.start(L.SH, L.RR, [], null, R, 1, null, 'report-reader', AT_FIRST), history = [g.entry], lines = [g.line], snap = g.snapshot;
    var next = {}; Object.keys(snap).forEach(function (k) { next[k] = snap[k]; }); next[L.DM.SHEET] = { A1: { v: text, f: null } };
    var r = await L.SH.record(history, snap, next, 'you', AT_MARKS); history.push(r.entry); lines.push(r.line);
    var pdf = (await L.PH.save(L.PW, pdf0, lines)).bytes; pdf = (await L.PW.embedFile(pdf, L.DM.NAME, new TextEncoder().encode(text))).bytes;
    var wb = L.RR.toWorkbook(L.XLSX, R); L.PH.toWorkbook(L.XLSX, wb, lines, L.SA.splitLine, L.SA.CELL_LIMIT); L.DM.toWorkbook(L.XLSX, wb, T.tpl);
    return { pdf: pdf, xlsx: L.PH.xlsxBytes(L.XLSX, wb), tpl: T.tpl, text: text, history: lines, R: R, problems: T.problems };
  } finally { console.log = quiet; }
}
module.exports = { make: make, SAMPLE_PICKS: SAMPLE_PICKS, AT_FIRST: AT_FIRST, AT_MARKS: AT_MARKS };
if (require.main === module) make().then(function (F) {
  var out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'sample_invoice_marked.pdf'), F.pdf); fs.writeFileSync(path.join(out, 'sample_invoice_marked.xlsx'), F.xlsx);
  console.log('§PDFMARKS-FIXTURE pdf=' + F.pdf.length + ' xlsx=' + F.xlsx.length + ' history=' + F.history.length + ' marks=' + F.text.length + ' out=' + out);
  process.exit(0);
}).catch(function (e) { console.log('§PDFMARKS-FIXTURE FAIL ' + (e && e.stack || e)); process.exit(1); });
