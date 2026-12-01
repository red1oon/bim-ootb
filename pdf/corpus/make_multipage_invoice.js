#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// make_multipage_invoice.js - a MADE invoice over several pages, drawn by the repo's own PDF writer (common/pdfwriter, PDFKit + Liberation Sans, OFL), for W-MARKS-PAGES (bim-compiler prompts/SHEET_FRONT_DOOR.md §50).
// Page 1 carries the header (customer, number, date) and the first lines; every later page repeats the column heads and carries the next lines; the subtotal and total print on the LAST page. Nothing here is a real person's or company's.
// make(o) -> Promise<Uint8Array>, byte-for-byte the same on every run. o = { customer, number, date, lines:[[item, description, qty, price, amount], ...], split:[lines on page 1, page 2, ...], subtotal, total,
//   extraFirst: true -> page 1 has an extra 'Disc' column between Qty and Price (page 2+ do not: the reader's column letters shift), comma: [page numbers] -> that page prints figures like 1.234,56 }
'use strict';
var fs = require('fs'), path = require('path');
var ROOT = path.join(__dirname, '..', '..'), PDFDocument = require(path.join(ROOT, 'common', 'pdfwriter', 'pdfkit.standalone.js'));
var LINES0 = [['Oak', 'Oak tree, 2m', '2', '61.75', '123.50'], ['Elm', 'Elm tree', '3', '10.00', '30.00'], ['Ash', 'Ash tree, 3m', '1', '85.00', '85.00'], ['Fir', 'Fir tree', '4', '12.50', '50.00'], ['Yew', 'Yew hedge', '5', '8.40', '42.00'], ['Box', 'Box shrub', '6', '4.25', '25.50']];
function make(o) {
  o = o || {}; var F = Object.assign({ customer: 'C&W', number: 'INV-2026-0099', date: '20/11/2026', lines: LINES0, split: [2, 2, 2] }, o), comma = F.comma || [];
  var fig = function (p, t) { return comma.indexOf(p) >= 0 ? String(t).replace(/(\d+)\.(\d{2})$/, '$1,$2') : t; };
  var sum = F.lines.reduce(function (s, l) { return s + Math.round(Number(l[4]) * 100); }, 0) / 100, subtotal = F.subtotal || sum.toFixed(2), total = F.total || subtotal;
  return new Promise(function (resolve, reject) {
    var doc = new PDFDocument({ size: [595, 842], margin: 0, compress: false, autoFirstPage: true, info: { Title: 'Multi-page invoice', Creator: 'bim-ootb pdf/corpus/make_multipage_invoice.js', Producer: 'PDFKit', CreationDate: new Date(0), ModDate: new Date(0) } }), chunks = [];
    doc.on('data', function (c) { chunks.push(c); }); doc.on('error', reject); doc.on('end', function () { resolve(new Uint8Array(Buffer.concat(chunks))); });
    doc.registerFont('r', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Regular.ttf'))); doc.registerFont('b', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Bold.ttf')));
    var SIZE = 11, PITCH = 18, put = function (t, x, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(SIZE).text(t, x, y, { lineBreak: false }); }, right = function (t, xr, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(SIZE); put(t, xr - doc.widthOfString(t), y, bold); };
    var n = F.split.length, at = 0;
    F.split.forEach(function (cnt, pi) {
      var p = pi + 1, y = 60; if (pi) doc.addPage({ size: [595, 842], margin: 0 });
      if (p === 1) { doc.font('b').fontSize(20).text('INVOICE', 60, 60, { lineBreak: false }); y = 110; put('Customer', 60, y); put(F.customer, 130, y); y += PITCH; put('Number', 60, y); put(F.number, 130, y); y += PITCH; put('Date', 60, y); put(F.date, 130, y); y += PITCH * 2; }
      else y = 90;
      var X = F.extraFirst && p === 1 ? { qty: 300, disc: 370, price: 430, amt: 510 } : { qty: 330, price: 410, amt: 500 };
      put('Item', 60, y, true); put('Description', 130, y, true); right('Qty', X.qty, y, true); if (X.disc) right('Disc', X.disc, y, true); right('Price', X.price, y, true); right('Amount', X.amt, y, true);
      for (var i = 0; i < cnt; i++) { var l = F.lines[at++]; y += PITCH; put(l[0], 60, y); put(l[1], 130, y); right(l[2], X.qty, y); if (X.disc) right('0%', X.disc, y); right(fig(p, l[3]), X.price, y); right(fig(p, l[4]), X.amt, y); }
      if (p === n) { y += PITCH * 2; put('Subtotal', 330, y, true); right(fig(p, subtotal), 500, y); y += PITCH; put('Total', 330, y, true); right(fig(p, total), 500, y); }
      put('Page ' + p + ' of ' + n, 260, 800);
    });
    doc.end();
  });
}
module.exports = { make: make, LINES0: LINES0 };
if (require.main === module) make().then(function (b) { var out = process.argv[2] || 'multipage_invoice.pdf'; fs.writeFileSync(out, b); console.log('§MULTIPAGE_INVOICE wrote=' + out + ' bytes=' + b.length); });
