// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// scrub_fixture.js - the MADE document of W-HISTORY-SCRUB (bim-compiler prompts/PDF_EDITING_BASICS.md F4.3). NO binary in git: made here, byte for byte the same on every run. Nothing here is a real person's or company's.
//   invoice(): 3 pages written by pdf-lib (an independent writer, standard Helvetica, no subset problem).
//     page 1: heading, "Bill to" line, a picture (the 64x48 quad of pictures_fixture), a text field `name` and a check box `agree`
//     page 2: a table of 4 lines with a Total (the figure edit and the totals that follow), and a free line "Prepared for the board" (a text run outside the table)
//     page 3: a second table with its Total
//   invoice({ ragged: true }): the Setup line of page 3 is 2,144.40 and PRINTS "2,144.4" (one decimal, the others two): the value does not say how a cell printed (F4.1 item 2)
'use strict';
var path = require('path'), ROOT = path.join(__dirname, '..', '..'), L = require(path.join(ROOT, 'pdf/lib/pdf-lib/pdf-lib.min.js')), PX = require('./pictures_fixture.js');
function money(c, ragged) { if (ragged && c % 10 === 0 && c % 100 !== 0) { var t = (c / 100).toFixed(1).split('.'); t[0] = t[0].replace(/\B(?=(\d{3})+$)/g, ','); return t.join('.'); } return plain(c); }
function plain(c) { var s = (c / 100).toFixed(2).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+$)/g, ','); return s.join('.'); }
var ROWS = [
  [['1010', 'Hosting fees', 283081], ['1020', 'Support plan', 505333], ['1100', 'Licences', 133301], ['1200', 'Travel', 638411]],
  [['2010', 'Consulting', 243040], ['2020', 'Training days', 328131], ['2100', 'Materials', 340423], ['2200', 'Courier', 300664]],
  [['3010', 'Design work', 683546], ['3020', 'Review time', 453100], ['3100', 'Setup', 214445], ['3200', 'Handling', 255561]]
];
async function invoice(o) {
  o = o || {};
  var d = await L.PDFDocument.create({ updateMetadata: false }), f = await d.embedFont(L.StandardFonts.Helvetica), fb = await d.embedFont(L.StandardFonts.HelveticaBold);
  d.setCreationDate(new Date(0)); d.setModificationDate(new Date(0)); d.setProducer('scrub_fixture'); d.setCreator('scrub_fixture'); d.setTitle('Invoice in three pages');
  var p1 = d.addPage([595, 842]), p2 = d.addPage([595, 842]), p3 = d.addPage([595, 842]), form = d.getForm();
  var put = function (pg, t, x, y, bold, size) { pg.drawText(t, { x: x, y: 842 - y, size: size || 11, font: bold ? fb : f }); };
  var right = function (pg, t, xr, y, bold) { var fnt = bold ? fb : f; pg.drawText(t, { x: xr - fnt.widthOfTextAtSize(t, 11), y: 842 - y, size: 11, font: fnt }); };
  put(p1, 'Invoice INV-2026-001', 60, 70, true, 18); put(p1, 'Bill to: Northfield Supplies', 60, 110); put(p1, 'Name', 60, 160); put(p1, 'Agree to terms', 90, 205);
  var im = await d.embedPng(PX.quadPng()); p1.drawImage(im, { x: 360, y: 842 - 200, width: 128, height: 96 });
  var t = form.createTextField('name'); t.addToPage(p1, { x: 110, y: 842 - 170, width: 180, height: 22 }); t.setFontSize(12);
  var c = form.createCheckBox('agree'); c.addToPage(p1, { x: 60, y: 842 - 212, width: 16, height: 16 });
  [p2, p3].forEach(function (pg, pi) {
    var rows = ROWS[pi + 1], y = 110, sum = 0; put(pg, 'Invoice lines, part ' + (pi + 1), 60, 60, true, 16);
    put(pg, 'Item', 60, y, true); put(pg, 'Description', 140, y, true); right(pg, 'Amount', 520, y, true);
    rows.forEach(function (r) { y += 20; var c = o.ragged && pi === 1 && r[0] === '3100' ? 214440 : r[2]; put(pg, r[0], 60, y); put(pg, r[1], 140, y); right(pg, money(c, o.ragged), 520, y); sum += c; });
    y += 20; put(pg, 'Total', 140, y, true); right(pg, plain(sum), 520, y, true);
    put(pg, pi === 0 ? 'Prepared for the board' : 'Payment due in thirty days', 60, y + 60); put(pg, 'Page ' + (pi + 2) + ' of 3', 260, 800);
  });
  return new Uint8Array(await d.save({ useObjectStreams: false }));
}
module.exports = { invoice: invoice, money: money, ROWS: ROWS };
if (require.main === module) invoice().then(function (b) { var out = process.argv[2] || 'invoice3.pdf'; require('fs').writeFileSync(out, b); console.log('§SCRUB_FIXTURE wrote=' + out + ' bytes=' + b.length); });
