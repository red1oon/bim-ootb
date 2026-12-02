// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// forms_fixture.js - the MADE fillable PDFs of W-FORM-FILL (bim-compiler prompts/PDF_EDITING_BASICS.md E4.3). NO binary in git: every file is made here.
//   WRITERS (independent of pdf/pdf_write.js and pdf/forms.js): pdf-lib (pdf/lib/pdf-lib: its form API writes the AcroForm, the widgets and their appearance streams) and the repo's PDFKit
//   (common/pdfwriter, its AcroForm API, with an EMBEDDED Liberation Sans subset: a composite font whose glyph set is only what the page printed); ghostscript pdfwrite for an encrypted copy.
//   base(o): 2 pages. Page 1: name (text), zip (text, 5 characters, comb), notes (multiline), secret (password), agree (check box), size (radio: small, large), country (combo), extras (multi-select list),
//            ref (read-only text), sig1 (an UNSIGNED signature field), go (push button). Page 2: city (text).
//   signed / xfa / noform / turned / encrypted: variants for the refusals. The signed file is STRUCTURAL (a /Sig value with /ByteRange and /Contents), not a cryptographically valid signature:
//   the rule tested is "refused", which the structure decides. Nothing here is a real person's or company's.
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var ROOT = path.join(__dirname, '..', '..'), L = require(path.join(ROOT, 'pdf/lib/pdf-lib/pdf-lib.min.js'));
async function base(o) {
  o = o || {};
  var d = await L.PDFDocument.create(), f = d.getForm(), font = await d.embedFont(L.StandardFonts.Helvetica), p1 = d.addPage([595, 842]), p2 = d.addPage([595, 842]);
  var lab = function (pg, t, x, y) { pg.drawText(t, { x: x, y: y, size: 10, font: font }); };
  lab(p1, 'Name', 60, 726); lab(p1, 'Postcode', 60, 676); lab(p1, 'Notes', 60, 576); lab(p1, 'Secret', 320, 726); lab(p1, 'Agree', 90, 651); lab(p1, 'Size', 60, 601); lab(p1, 'Country', 60, 556); lab(p1, 'Extras', 320, 556); lab(p1, 'Reference', 320, 676); lab(p2, 'City', 60, 726);
  var t = f.createTextField('name'); t.addToPage(p1, { x: 110, y: 720, width: 180, height: 22 }); t.setFontSize(12);
  var z = f.createTextField('zip'); z.setMaxLength(5); z.enableCombing(); z.addToPage(p1, { x: 110, y: 670, width: 60, height: 22 }); z.setFontSize(12);
  var n = f.createTextField('notes'); n.enableMultiline(); n.addToPage(p1, { x: 110, y: 540, width: 160, height: 100 }); n.setFontSize(12);
  var s = f.createTextField('secret'); s.enablePassword(); s.addToPage(p1, { x: 370, y: 720, width: 150, height: 22 }); s.setFontSize(12);
  var c = f.createCheckBox('agree'); c.addToPage(p1, { x: 110, y: 646, width: 16, height: 16 });
  var r = f.createRadioGroup('size'); r.addOptionToPage('small', p1, { x: 110, y: 596, width: 14, height: 14 }); r.addOptionToPage('large', p1, { x: 170, y: 596, width: 14, height: 14 });
  var dd = f.createDropdown('country'); dd.addOptions(['Malaysia', 'Norway', 'Peru']); dd.addToPage(p1, { x: 110, y: 550, width: 150, height: 22 }); dd.setFontSize(12);
  var ol = f.createOptionList('extras'); ol.addOptions(['alpha', 'bravo', 'charlie']); ol.enableMultiselect(); ol.addToPage(p1, { x: 370, y: 500, width: 120, height: 60 }); ol.setFontSize(12);
  var ro = f.createTextField('ref'); ro.setText('R-001'); ro.enableReadOnly(); ro.addToPage(p1, { x: 370, y: 670, width: 120, height: 22 });
  var b = f.createButton('go'); b.addToPage('Send', p1, { x: 370, y: 440, width: 80, height: 24 });
  var city = f.createTextField('city'); city.addToPage(p2, { x: 110, y: 720, width: 180, height: 22 }); city.setFontSize(12);
  // an UNSIGNED signature field, written below the form API (pdf-lib has no way to make one)
  var ctx = d.context, sig = ctx.obj({ Type: 'Annot', Subtype: 'Widget', FT: 'Sig', T: L.PDFString.of('sig1'), Rect: [110, 400, 290, 440], F: 4, P: p1.ref }), sref = ctx.register(sig);
  f.acroForm.dict.get(L.PDFName.of('Fields')).push(sref); p1.node.addAnnot(sref);
  if (o.turned2) p2.setRotation(L.degrees(90));
  var save = await d.save({ useObjectStreams: !!o.objStm, updateFieldAppearances: true });
  return new Uint8Array(save);
}
async function signed(bytes) {
  var d = await L.PDFDocument.load(bytes), ctx = d.context, f = d.getForm(), fields = f.acroForm.dict.get(L.PDFName.of('Fields'));
  for (var i = 0; i < fields.size(); i++) { var fd = ctx.lookup(fields.get(i)); var ft = fd.get(L.PDFName.of('FT')); if (ft && ft.toString() === '/Sig') fd.set(L.PDFName.of('V'), ctx.obj({ Type: 'Sig', Filter: 'Adobe.PPKLite', SubFilter: 'adbe.pkcs7.detached', ByteRange: [0, 0, 0, 0], Contents: L.PDFHexString.of('00'.repeat(32)) })); }
  return new Uint8Array(await d.save({ useObjectStreams: false }));
}
async function xfa(bytes) {
  var d = await L.PDFDocument.load(bytes), ctx = d.context, af = d.catalog.lookup(L.PDFName.of('AcroForm'), L.PDFDict), st = ctx.stream('<xdp:xdp xmlns:xdp="http://ns.adobe.com/xdp/"></xdp:xdp>'); af.set(L.PDFName.of('XFA'), ctx.register(st));   // low level: getForm() would remove the XFA again
  return new Uint8Array(await d.save({ useObjectStreams: false, updateFieldAppearances: false }));
}
async function noform() { var d = await L.PDFDocument.create(), p = d.addPage([300, 200]); p.drawText('No fields here', { x: 20, y: 100, size: 12 }); return new Uint8Array(await d.save({ useObjectStreams: false })); }
function encrypted(bytes) {   // a real encrypted copy: ghostscript pdfwrite with a user and an owner password
  var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff_enc_')), a = path.join(dir, 'a.pdf'), b = path.join(dir, 'b.pdf'); fs.writeFileSync(a, bytes);
  var r = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-sUserPassword=u1', '-sOwnerPassword=o1', '-sOutputFile=' + b, a], { encoding: 'utf8' });
  var out = r.status === 0 && fs.existsSync(b) ? new Uint8Array(fs.readFileSync(b)) : null; fs.rmSync(dir, { recursive: true, force: true }); return out;
}
// PDFKit: an embedded composite font; the page prints "Ada Lovelace Grace Hopper", so those letters are the subset's glyphs
function kit() {
  var D = require(path.join(ROOT, 'common', 'pdfwriter', 'pdfkit.standalone.js'));
  return new Promise(function (resolve, reject) {
    var ch = [], doc = new D({ size: [595, 842], margin: 0, compress: false, autoFirstPage: true, info: { Title: 'PDFKit form', CreationDate: new Date(0), ModDate: new Date(0) } });
    doc.on('data', function (c) { ch.push(c); }); doc.on('error', reject); doc.on('end', function () { resolve(new Uint8Array(Buffer.concat(ch))); });
    doc.registerFont('r', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Regular.ttf')));
    doc.font('r').fontSize(11).text('Ada Lovelace Grace Hopper', 60, 100, { lineBreak: false });
    doc.initForm(); doc.font('r'); doc.formText('kname', 60, 130, 200, 22, { value: '', fontSize: 12 }); doc.formText('kauto', 60, 170, 200, 22, { value: '', fontSize: 0 });
    doc.end();
  });
}
module.exports = { base: base, signed: signed, xfa: xfa, noform: noform, encrypted: encrypted, kit: kit };
if (require.main === module) base().then(function (b) { var out = process.argv[2] || 'form.pdf'; fs.writeFileSync(out, b); console.log('§FORMS_FIXTURE wrote=' + out + ' bytes=' + b.length); });
