// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// redact_fixture.js - the MADE documents of W-REDACT / W-AUDIT (bim-compiler prompts/PDF_EDITING_BASICS.md F1.4). NO binary in git: every file is made here, written by pdf-lib (an independent writer), the same bytes every run.
//   kitchen(o) -> { bytes, meta }: a 2-page letter in Helvetica (WinAnsi, so a raw scan CAN read the drawn text) that holds the SECRET word "Zorblat" in EVERY place a copy can sit: page 1 and page 2 text (one occurrence split over
//   two text operators), /Info (author, title), XMP, a bookmark, a comment annotation, a file attachment, a link target, an unreferenced object. Plus (o.js) a JavaScript open action, (o.ocg) a hidden layer, (o.labels) page labels,
//   (o.thumb) a thumbnail, (o.alt) none. o.objstm = true writes the objects inside object streams. meta = the known truth the audit is judged against.
//   incremental(bytes, objs) -> bytes with an INCREMENTAL UPDATE appended (a second cross-reference, /Prev): the older versions of the changed objects stay in the file. objs = [{ num, body }] (body = the object's text, after "n 0 obj").
//   history(bytes) -> bytes with `_door_history.jsonl` embedded whose genesis cell holds the secret (what the page's own history holds after an edit and an undo).
//   Nothing here is a real person's or company's.
'use strict';
var path = require('path'), ROOT = path.join(__dirname, '..', '..'), L = require(path.join(ROOT, 'pdf/lib/pdf-lib/pdf-lib.min.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js')), PW = require(path.join(ROOT, 'pdf/pdf_write.js'));
var SECRET = 'Zorblat';
async function kitchen(o) {
  o = o || {}; var d = await L.PDFDocument.create(), ctx = d.context, N = L.PDFName.of, S = function (s) { return L.PDFString.of(s); }, f = await d.embedFont(L.StandardFonts.Helvetica), fb = await d.embedFont(L.StandardFonts.HelveticaBold), meta = { secret: SECRET };
  d.setAuthor('Zorblat Dana'); d.setTitle('Zorblat quarterly note'); d.setSubject('Quarterly note'); d.setProducer('made by redact_fixture'); d.setCreator('redact_fixture'); d.setCreationDate(new Date(Date.UTC(2020, 0, 2))); d.setModificationDate(new Date(Date.UTC(2020, 0, 3)));
  var p1 = d.addPage([595, 842]), p2 = d.addPage([595, 842]);
  p1.drawText('Letter about the Zorblat Industries contract', { x: 60, y: 780, size: 14, font: fb });
  p1.drawText('Payment due 4,321.00 to account 5566778', { x: 60, y: 750, size: 12, font: f });
  p1.drawText('Quasar plan: Zor', { x: 60, y: 720, size: 12, font: f }); p1.drawText('blat to lead the work', { x: 60 + f.widthOfTextAtSize('Quasar plan: Zor', 12), y: 720, size: 12, font: f });   // ONE occurrence over TWO operators
  p1.drawText('Prepared by the finance team', { x: 60, y: 690, size: 12, font: f });
  p2.drawText('Second page: Zorblat again, and the Quasar budget', { x: 60, y: 780, size: 12, font: f });
  p2.drawText('Nothing else of note here', { x: 60, y: 750, size: 12, font: f });
  // XMP (§14.3.2)
  var xml = '<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">Zorblat quarterly note</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>Zorblat Dana</rdf:li></rdf:Seq></dc:creator><xmp:CreatorTool>redact_fixture</xmp:CreatorTool><pdf:Producer>made by redact_fixture</pdf:Producer></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
  var xs = ctx.stream(xml, { Type: N('Metadata'), Subtype: N('XML') }); d.catalog.set(N('Metadata'), ctx.register(xs));
  // a bookmark (§12.3.3) with the secret in its title, and a second one without
  var o1 = ctx.nextRef(), o2 = ctx.nextRef(), ol = ctx.nextRef();
  ctx.assign(o1, ctx.obj({ Title: S('Zorblat section'), Parent: ol, Next: o2, Dest: [p1.ref, N('Fit')] })); ctx.assign(o2, ctx.obj({ Title: S('Budget'), Parent: ol, Prev: o1, Dest: [p2.ref, N('Fit')] }));
  ctx.assign(ol, ctx.obj({ Type: N('Outlines'), First: o1, Last: o2, Count: 2 })); d.catalog.set(N('Outlines'), ol);
  // annotations: a comment (Text) holding the secret by an author, a link with a URI
  var an1 = ctx.register(ctx.obj({ Type: N('Annot'), Subtype: N('Text'), Rect: [400, 700, 420, 720], Contents: S('Call Zorblat before Friday'), T: S('Dana Reviewer'), F: 4 }));
  var an2 = ctx.register(ctx.obj({ Type: N('Annot'), Subtype: N('Link'), Rect: [60, 745, 300, 765], Border: [0, 0, 0], A: { S: N('URI'), URI: S('https://example.com/zorblat/contract') } }));
  p1.node.set(N('Annots'), ctx.obj([an1, an2]));
  // an unreferenced object: nothing reaches it
  var orphan = ctx.register(ctx.stream('Orphan note about Zorblat, kept by nobody', {})); meta.orphanNum = orphan.objectNumber;
  if (o.js) { var jsr = ctx.register(ctx.obj({ S: N('JavaScript'), JS: S('app.alert("Zorblat")') })); d.catalog.set(N('OpenAction'), jsr); }
  if (o.ocg) { var og = ctx.register(ctx.obj({ Type: N('OCG'), Name: S('Zorblat notes layer') })); d.catalog.set(N('OCProperties'), ctx.obj({ OCGs: [og], D: { OFF: [og], Order: [og] } })); }
  if (o.labels) d.catalog.set(N('PageLabels'), ctx.obj({ Nums: [0, { S: N('D'), P: S('Zorblat-') }] }));
  if (o.thumb) p1.node.set(N('Thumb'), ctx.register(ctx.stream(new Uint8Array(12), { Width: 2, Height: 2, ColorSpace: N('DeviceRGB'), BitsPerComponent: 8 })));
  if (!o.noAttach) await d.attach(new TextEncoder().encode('Zorblat internal notes\n'), 'zorblat_notes.txt', { mimeType: 'text/plain', description: 'notes about Zorblat', creationDate: new Date(Date.UTC(2020, 0, 2)), modificationDate: new Date(Date.UTC(2020, 0, 2)) });
  if (o.form) { var tf = d.getForm().createTextField('client'); tf.setText('Dana Filled'); tf.addToPage(p2, { x: 60, y: 700, width: 150, height: 20 }); }
  if (o.alt) { var root = ctx.nextRef(), el = ctx.register(ctx.obj({ Type: N('StructElem'), S: N('Figure'), Alt: S('A photo of Dana'), P: root, Pg: p1.ref })); ctx.assign(root, ctx.obj({ Type: N('StructTreeRoot'), K: [el] })); d.catalog.set(N('StructTreeRoot'), root); }
  if (o.piece) d.catalog.set(N('PieceInfo'), ctx.obj({ MyApp: { LastModified: S('D:20200102000000Z'), Private: S('Private Application Data') } }));
  if (o.id) d.context.trailerInfo.ID = ctx.obj([L.PDFHexString.of('0123456789abcdef0123456789abcdef'), L.PDFHexString.of('fedcba9876543210fedcba9876543210')]);
  meta.infoNum = d.context.trailerInfo.Info ? d.context.trailerInfo.Info.objectNumber : null;
  var bytes = new Uint8Array(await d.save({ useObjectStreams: !!o.objstm, addDefaultPage: false }));
  meta.counts = { info: 7, xmp: 1, embedded: o.noAttach ? 0 : 1, javascript: o.js ? 1 : 0, links: 1, uris: 1, annots: 1, forms: o.form ? 1 : 0, layers: o.ocg ? 1 : 0, hiddenLayers: o.ocg ? 1 : 0, bookmarks: 2, pagelabels: o.labels ? 1 : 0, thumbs: o.thumb ? 1 : 0, alt: o.alt ? 1 : 0, appdata: o.piece ? 1 : 0, unreferenced: 1 };
  return { bytes: bytes, meta: meta };
}
function latin(b) { return Buffer.from(b.buffer, b.byteOffset, b.length).toString('latin1'); }
// the object number and whole-object text of the Info and every page content stream of a classic (non-object-stream) file, found by scanning (the fixture's own business)
function numbers(bytes) {
  var s = latin(bytes), info = (/\/Info (\d+) 0 R/.exec(s) || [])[1], root = (/\/Root (\d+) 0 R/.exec(s) || [])[1], size = Number((/\/Size (\d+)/.exec(s) || [])[1]), contents = [], re = /\/Contents (\d+) 0 R/g, m; while ((m = re.exec(s))) contents.push(Number(m[1]));
  return { info: Number(info), root: Number(root), size: size, contents: contents };
}
function incremental(bytes, objs) {
  var s = latin(bytes), px = s.lastIndexOf('startxref'), prev = Number(/startxref\s+(\d+)/.exec(s.slice(px))[1]), tr = /trailer\s*<<([\s\S]*?)>>\s*startxref/.exec(s.slice(s.lastIndexOf('trailer'))), parts = [Buffer.from(bytes)], pos = bytes.length, rows = []; if (bytes[bytes.length - 1] !== 10 && bytes[bytes.length - 1] !== 13) { parts.push(Buffer.from('\n')); pos++; }
  var t = tr ? tr[1] : '', root = /\/Root (\d+ 0 R)/.exec(t)[1], info = (/\/Info (\d+ 0 R)/.exec(t) || [])[1], size = Number(/\/Size (\d+)/.exec(t)[1]), id = (/\/ID\s*(\[[^\]]*\])/.exec(t) || [])[1];
  objs.forEach(function (o) { var body = Buffer.isBuffer(o.body) ? o.body : Buffer.from(o.body, 'latin1'), head = Buffer.from(o.num + ' 0 obj\n', 'latin1'), tail = Buffer.from('\nendobj\n', 'latin1'); rows.push([o.num, pos]); parts.push(head, body, tail); pos += head.length + body.length + tail.length; if (o.num >= size) size = o.num + 1; });
  rows.sort(function (a, b) { return a[0] - b[0]; });
  var xr = 'xref\n' + rows.map(function (r) { return r[0] + ' 1\n' + ('0000000000' + r[1]).slice(-10) + ' 00000 n \n'; }).join('');
  xr += 'trailer\n<< /Size ' + size + ' /Root ' + root + (info ? ' /Info ' + info : '') + (id ? ' /ID ' + id : '') + ' /Prev ' + prev + ' >>\nstartxref\n' + pos + '\n%%EOF\n';
  parts.push(Buffer.from(xr, 'latin1')); return new Uint8Array(Buffer.concat(parts));
}
// the history the page would carry after an edit and an undo: the original text sits in a cell's value
async function history(bytes, text) {
  var r = await SH.record([], null, { '_door_text': { A1: { v: text || ('Letter about the ' + SECRET + ' Industries contract'), f: null } } }, 'you', '2026-12-02T09:00:00.000Z');
  var e = await PW.embedFile(bytes, '_door_history.jsonl', new TextEncoder().encode(r.line + '\n')); return e.bytes;
}
// a hand-written one-page file: objs = { num: body string | Buffer }, objects 1 = Catalog, 2 = Pages; the cross-reference is computed (the refusal cases: a font with no widths, text inside a Form XObject)
function rawPdf(objs) {
  var parts = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')], pos = parts[0].length, off = {}, max = 0;
  Object.keys(objs).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) { var b = Buffer.isBuffer(objs[n]) ? objs[n] : Buffer.from(objs[n], 'latin1'), h = Buffer.from(n + ' 0 obj\n', 'latin1'), t = Buffer.from('\nendobj\n', 'latin1'); off[n] = pos; parts.push(h, b, t); pos += h.length + b.length + t.length; if (n > max) max = n; });
  var x = 'xref\n0 ' + (max + 1) + '\n0000000000 65535 f \n'; for (var i = 1; i <= max; i++) x += off[i] != null ? ('0000000000' + off[i]).slice(-10) + ' 00000 n \n' : '0000000000 65535 f \n';
  parts.push(Buffer.from(x + 'trailer\n<< /Size ' + (max + 1) + ' /Root 1 0 R >>\nstartxref\n' + pos + '\n%%EOF\n', 'latin1')); return new Uint8Array(Buffer.concat(parts));
}
function stm(dict, data) { var b = Buffer.isBuffer(data) ? data : Buffer.from(data, 'latin1'); return Buffer.concat([Buffer.from('<< ' + dict + ' /Length ' + b.length + ' >>\nstream\n', 'latin1'), b, Buffer.from('\nendstream', 'latin1')]); }
// text in a font this page cannot read (no widths, not a standard font): the run is found by position only, so a rectangle over it is refused
function unreadable() { return rawPdf({ 1: '<< /Type /Catalog /Pages 2 0 R >>', 2: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', 3: '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', 4: stm('', 'BT /F1 12 Tf 60 700 Td (Zorblat in a strange font) Tj ET'), 5: '<< /Type /Font /Subtype /Type1 /BaseFont /StrangeFace >>' }); }
// the page paints a Form XObject that holds the word, and draws the word itself too
function formText() { return rawPdf({ 1: '<< /Type /Catalog /Pages 2 0 R >>', 2: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', 3: '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> /XObject << /Fm1 6 0 R >> >> >>', 4: stm('', 'BT /F1 12 Tf 60 700 Td (Zorblat on the page) Tj ET /Fm1 Do'), 5: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', 6: stm('/Type /XObject /Subtype /Form /BBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >>', 'BT /F1 12 Tf 60 650 Td (Zorblat in a form) Tj ET') }); }
async function simple(draw, o) {   // one page, Helvetica; draw(page, font, L, doc) adds what the case needs
  var d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), p = d.addPage([595, 842]); await draw(p, f, L, d); return new Uint8Array(await d.save({ useObjectStreams: false }));
}
var rotatedText = function () { return simple(function (p, f, L) { p.drawText('Zorblat sideways', { x: 300, y: 400, size: 14, font: f, rotate: L.degrees(90) }); p.drawText('Plain line with nothing rotated', { x: 60, y: 700, size: 12, font: f }); }); };
var widgetFile = function () { return simple(function (p, f, L, d) { p.drawText('Name of the client:', { x: 60, y: 700, size: 12, font: f }); var t = d.getForm().createTextField('client'); t.setText('Zorblat'); t.addToPage(p, { x: 200, y: 690, width: 150, height: 20 }); }); };
var pictured = function () { var PF = require('./pictures_fixture.js'); return simple(async function (p, f, L, d) { var im = await d.embedPng(PF.quadPng(64, 48)); p.drawImage(im, { x: 60, y: 600, width: 128, height: 96 }); p.drawText('Zorblat over a picture', { x: 70, y: 640, size: 12, font: f }); p.drawText('Zorblat beside it', { x: 300, y: 640, size: 12, font: f }); }); };
module.exports = { rawPdf: rawPdf, unreadable: unreadable, formText: formText, rotatedText: rotatedText, widgetFile: widgetFile, pictured: pictured, simple: simple, kitchen: kitchen, incremental: incremental, history: history, numbers: numbers, SECRET: SECRET };
