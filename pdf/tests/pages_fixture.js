// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// pages_fixture.js - the MADE multi-page documents of W-EDIT-PAGES (bim-compiler prompts/PDF_EDITING_BASICS.md E1.3). NO binary in git: every file is made here, byte for byte the same on every run.
//   ledger(): 3 pages, EACH page its own table with its own total (so the totals-follow rule can be proved on page 2); the digits 7 and 9 are printed nowhere, so the one embedded font subset lacks them
//             (a typed 7 on page 2 must take the substitution path of §18.6). Written with the repo's PDFKit writer + Liberation Sans (OFL), uncompressed streams.
//   turned(bytes, n) / shared(bytes, a, b): the same document with page n turned (/Rotate 90) / page b sharing page a's content stream, made by pdf-lib (an independent writer), for the page-level refusals.
//   Nothing here is a real person's or company's.
'use strict';
var fs = require('fs'), path = require('path');
var ROOT = path.join(__dirname, '..', '..'), PDFDocument = require(path.join(ROOT, 'common', 'pdfwriter', 'pdfkit.standalone.js'));
// per page: [account, name, amount in cents]; no 7 or 9 anywhere in any printed text
var PAGES = [
  [['1010', 'Cash at bank', 283081], ['1020', 'Petty cash', 505333], ['1100', 'Receivables', 133301], ['1200', 'Stock', 638411]],
  [['2010', 'Payables', 243040], ['2020', 'Accrued costs', 328131], ['2100', 'Tax due', 340423], ['2200', 'Loans', 300664]],
  [['3010', 'Capital', 683546], ['3020', 'Reserves', 453100], ['3100', 'Retained', 214445], ['3200', 'Drawings', 255561]]
];
function money(c) { var s = (c / 100).toFixed(2).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+$)/g, ','); return s.join('.'); }
function ledger(o) {
  o = o || {};
  return new Promise(function (resolve, reject) {
    var chunks = [], doc = new PDFDocument({ size: [595, 842], margin: 0, compress: false, autoFirstPage: true, info: { Title: 'Ledger in three pages', Creator: 'bim-ootb pdf/tests/pages_fixture.js', Producer: 'PDFKit', CreationDate: new Date(0), ModDate: new Date(0) } });
    doc.on('data', function (c) { chunks.push(c); }); doc.on('error', reject); doc.on('end', function () { resolve(new Uint8Array(Buffer.concat(chunks))); });
    doc.registerFont('r', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Regular.ttf'))); doc.registerFont('b', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Bold.ttf')));
    var SIZE = 11, PITCH = 20, put = function (t, x, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(SIZE).text(t, x, y, { lineBreak: false }); }, right = function (t, xr, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(SIZE); put(t, xr - doc.widthOfString(t), y, bold); };
    PAGES.forEach(function (rows, pi) {
      var p = pi + 1, y = 70; if (pi) doc.addPage({ size: [595, 842], margin: 0 });
      doc.font('b').fontSize(18).text('Ledger section ' + p, 60, 60, { lineBreak: false }); y = 110;
      put('Account', 60, y, true); put('Name', 140, y, true); right('Amount', 520, y, true);
      var sum = 0; rows.forEach(function (r) { y += PITCH; put(r[0], 60, y); put(r[1], 140, y); right(money(r[2]), 520, y); sum += r[2]; });
      y += PITCH; put('Total', 140, y, true); right(money(sum + (o.broken === p ? 100 : 0)), 520, y, true);   // o.broken = a page whose printed total is 1.00 more than its rows
      put('Prepared for the board', 60, y + 3 * PITCH); put('Page ' + p + ' of 3', 260, 800);
    });
    doc.end();
  });
}
// prose(): 3 pages of sentences, no table: every sentence is a RUN (no cell), the run index restarts on each page (the _door_text collision of E1.1)
var SENT = [['Notes for page one', 'The committee met early and agreed the plan.', 'Costs were reviewed without comment.', 'Next steps follow in the autumn.'],
  ['Notes for page two', 'The builders confirmed the schedule today.', 'Materials arrive before the winter break.', 'Inspection is planned after the roof.'],
  ['Notes for page three', 'The garden team finished the north border.', 'Paths were laid across the lower field.', 'A final walk is set for spring.']];
function prose() {
  return new Promise(function (resolve, reject) {
    var chunks = [], doc = new PDFDocument({ size: [595, 842], margin: 0, compress: false, autoFirstPage: true, info: { Title: 'Notes in three pages', Creator: 'bim-ootb pdf/tests/pages_fixture.js', Producer: 'PDFKit', CreationDate: new Date(0), ModDate: new Date(0) } });
    doc.on('data', function (c) { chunks.push(c); }); doc.on('error', reject); doc.on('end', function () { resolve(new Uint8Array(Buffer.concat(chunks))); });
    doc.registerFont('r', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Regular.ttf'))); doc.registerFont('b', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Bold.ttf')));
    SENT.forEach(function (ls, pi) { if (pi) doc.addPage({ size: [595, 842], margin: 0 }); doc.font('b').fontSize(16).text(ls[0], 60, 70, { lineBreak: false }); ls.slice(1).forEach(function (t, i) { doc.font('r').fontSize(11).text(t, 60, 120 + i * 30, { lineBreak: false }); }); });
    doc.end();
  });
}
function lib() { return require(path.join(ROOT, 'pdf/lib/pdf-lib/pdf-lib.min.js')); }
async function turned(bytes, n) { var L = lib(), d = await L.PDFDocument.load(bytes); d.getPages()[n - 1].setRotation(L.degrees(90)); return new Uint8Array(await d.save({ useObjectStreams: false })); }
async function shared(bytes, a, b) { var L = lib(), d = await L.PDFDocument.load(bytes), pg = d.getPages(); pg[b - 1].node.set(L.PDFName.of('Contents'), pg[a - 1].node.get(L.PDFName.of('Contents'))); return new Uint8Array(await d.save({ useObjectStreams: false })); }
module.exports = { ledger: ledger, prose: prose, SENT: SENT, turned: turned, shared: shared, PAGES: PAGES, money: money };
if (require.main === module) ledger().then(function (b) { var out = process.argv[2] || 'ledger3.pdf'; fs.writeFileSync(out, b); console.log('§PAGES_FIXTURE wrote=' + out + ' bytes=' + b.length); });
