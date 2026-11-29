#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// make_sample_invoice.js - the PDF page's "Try a sample invoice": ONE small invoice page drawn by the repo's own PDF writer (common/pdfwriter, PDFKit + Liberation Sans, OFL).
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md §34.2 (sample) - Witness: W-PDF-MARKS (pdf/tests/witness_pdf_marks.js, which makes it again and compares).
// The content is the S1 invoice of erp/sheet_addin/sample_invoice.js (GardenWorld demo customer C&W, Oak 2 x 61.75, Elm 3 x 10.00; the books' tax is 0%): nothing here is a real person's or company's.
// make(over) -> Promise<Uint8Array>, byte-for-byte the same on every run (fixed document dates, uncompressed streams). `over` (optional, for witnesses: other customer / number / lines / a printed currency or country) replaces fields of FIX;
//   with none, the file is exactly the committed sample. Command: node pdf/corpus/make_sample_invoice.js [out.pdf]
'use strict';
var fs = require('fs'), path = require('path');
var ROOT = path.join(__dirname, '..', '..'), PDFDocument = require(path.join(ROOT, 'common', 'pdfwriter', 'pdfkit.standalone.js'));
var FIX0 = { number: 'INV-2026-0042', date: '20/11/2026', customer: 'C&W', lines: [['Oak', 'Oak tree, 2m', '2', '61.75', '123.50'], ['Elm', 'Elm tree', '3', '10.00', '30.00']], subtotal: '153.50', total: '153.50' };
function make(over) {
  var FIX = Object.assign({}, FIX0, over || {});
  return new Promise(function (resolve, reject) {
    var doc = new PDFDocument({ size: [595, 842], margin: 0, compress: false, autoFirstPage: true, info: { Title: 'Sample invoice', Creator: 'bim-ootb pdf/corpus/make_sample_invoice.js', Producer: 'PDFKit', CreationDate: new Date(0), ModDate: new Date(0) } }), chunks = [];
    doc.on('data', function (c) { chunks.push(c); }); doc.on('error', reject);
    doc.on('end', function () { resolve(new Uint8Array(Buffer.concat(chunks))); });
    doc.registerFont('r', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Regular.ttf')));
    doc.registerFont('b', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Bold.ttf')));
    var SIZE = 11, PITCH = 18, put = function (t, x, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(SIZE).text(t, x, y, { lineBreak: false }); }, right = function (t, xr, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(SIZE); put(t, xr - doc.widthOfString(t), y, bold); };
    doc.font('b').fontSize(20).text('INVOICE', 60, 60, { lineBreak: false });
    var y = 110; put('Customer', 60, y); put(FIX.customer, 130, y); y += PITCH; put('Number', 60, y); put(FIX.number, 130, y); if (FIX.country) { put('Country', 330, y); put(FIX.country, 410, y); } y += PITCH; put('Date', 60, y); put(FIX.date, 130, y); if (FIX.currency) { put('Currency', 330, y); put(FIX.currency, 410, y); }
    y += PITCH * 2; put('Item', 60, y, true); put('Description', 130, y, true); right('Qty', 330, y, true); right('Price', 410, y, true); right('Amount', 500, y, true);
    FIX.lines.forEach(function (l) { y += PITCH; put(l[0], 60, y); put(l[1], 130, y); right(l[2], 330, y); right(l[3], 410, y); right(l[4], 500, y); });
    y += PITCH * 2; put('Subtotal', 330, y, true); right(FIX.subtotal, 500, y); y += PITCH; put('Total', 330, y, true); right(FIX.total, 500, y);
    doc.end();
  });
}
module.exports = { make: make, FIX: FIX0 };
if (require.main === module) make().then(function (b) { var out = process.argv[2] || path.join(__dirname, 'sample_invoice.pdf'); fs.writeFileSync(out, b); console.log('§SAMPLE_INVOICE wrote=' + out + ' bytes=' + b.length); });
