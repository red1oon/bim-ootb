// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// code_fixture.js - fixtures for W-INVOICE-CODES (SHEET_FRONT_DOOR.md §43): fetch the PUBLIC corpus (pdf/tests/code_corpus_manifest.json) into a new folder and check each sha256, and MAKE a page with a QR code drawn from a PAYLOAD
//   (the publisher's own example payload; the witness SAYS which pages are made). The QR is encoded by qrcode-generator 1.4.4 (MIT, fetched, hash-checked, a test-only dependency) and drawn by the vendored pdf-lib as vector squares
//   or as an embedded PNG picture (the two ways real invoices carry one).
// ensureCorpus(dir) -> Promise<{ files:{name:{path,ok,why}}, encoder:{path,ok,why}, docs }>   ·   made({ enc, title, rows, qr, as, size, x, y }) -> Promise<Uint8Array>   ·   addQr(pdfBytes, payload, opts) -> Promise<Uint8Array>
'use strict';
var fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto'), zlib = require('zlib');
var ROOT = path.join(__dirname, '..', '..'), MAN = JSON.parse(fs.readFileSync(path.join(__dirname, 'code_corpus_manifest.json'), 'utf8'));
var PDFLib = require(path.join(ROOT, 'pdf/lib/pdf-lib/pdf-lib.min.js'));
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
function get(url, n) {
  return new Promise(function (res, rej) {
    https.get(url, function (r) {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && (n || 0) < 5) { r.resume(); return res(get(new URL(r.headers.location, url).href, (n || 0) + 1)); }
      if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
      var c = []; r.on('data', function (d) { c.push(d); }); r.on('end', function () { res(Buffer.concat(c)); });
    }).on('error', rej).setTimeout(120000, function () { this.destroy(new Error('timeout')); });
  });
}
async function one(dir, it) {
  var p = path.join(dir, it.name), out = { path: p, ok: false, why: '' };
  try {
    var b = fs.existsSync(p) ? fs.readFileSync(p) : null;
    if (!b) { b = await get(it.url); fs.writeFileSync(p, b); out.fetched = true; }
    if (it.sha256 && sha(b) !== it.sha256) { out.why = 'sha256 differs: got ' + sha(b) + ', the manifest says ' + it.sha256; return out; }
    out.ok = true; out.sha256 = sha(b);
  } catch (e) { out.why = String(e && e.message || e); }
  return out;
}
async function ensureCorpus(dir) {
  fs.mkdirSync(dir, { recursive: true }); var r = { files: {}, encoder: null, docs: {} };
  for (var i = 0; i < MAN.files.length; i++) r.files[MAN.files[i].name] = await one(dir, MAN.files[i]);
  r.encoder = await one(dir, Object.assign({}, MAN.encoder, { name: 'qrcode-generator-1.4.4.js' }));
  for (var j = 0; j < MAN.docs.length; j++) r.docs[MAN.docs[j].name] = await one(dir, MAN.docs[j]);
  return r;
}
var QRG = null;
function matrix(encPath, payload, ecl) {
  if (!QRG) QRG = require(encPath);
  var q = QRG(0, ecl || 'M'), b = typeof payload === 'string' ? Buffer.from(payload, 'utf8') : Buffer.from(payload);
  q.addData(b.toString('latin1'), 'Byte');   // each byte as one character: the encoder's default byte writer takes charCode & 255
  q.make(); var n = q.getModuleCount(), m = []; for (var r = 0; r < n; r++) { m.push([]); for (var c = 0; c < n; c++) m[r].push(q.isDark(r, c)); } return m;
}
function crc32(b) { var t = crc32.t || (crc32.t = (function () { var T = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } return T; })()), c = 0xffffffff; for (var i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function png(m, scale, quiet) {   // an 8-bit grey PNG of the modules, `scale` pixels a module, `quiet` modules of white around
  var n = m.length, w = (n + 2 * quiet) * scale, raw = Buffer.alloc((w + 1) * w, 255), y, x;
  for (y = 0; y < w; y++) { raw[y * (w + 1)] = 0; for (x = 0; x < w; x++) { var r = Math.floor(y / scale) - quiet, c = Math.floor(x / scale) - quiet; raw[y * (w + 1) + 1 + x] = r >= 0 && c >= 0 && r < n && c < n && m[r][c] ? 0 : 255; } }
  var chunk = function (t, d) { var l = Buffer.alloc(4); l.writeUInt32BE(d.length); var td = Buffer.concat([Buffer.from(t), d]), cr = Buffer.alloc(4); cr.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, cr]); }, ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(w, 4); ihdr[8] = 8; ihdr[9] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// draw the QR on page `o.page` (0-based) of an existing PDF: o = { enc (path of qrcode.js), as:'vector'|'image', x, y (points from the bottom-left), size (points, the code incl. quiet zone) }
async function addQr(pdfBytes, payload, o) {
  var doc = await PDFLib.PDFDocument.load(pdfBytes, { updateMetadata: false }), page = doc.getPage(o.page || 0), m = matrix(o.enc, payload, o.ecl), n = m.length, quiet = 4, size = o.size || 110, u = size / (n + 2 * quiet);
  if ((o.as || 'vector') === 'image') { var img = await doc.embedPng(png(m, 4, quiet)); page.drawImage(img, { x: o.x, y: o.y, width: size, height: size }); }
  else { page.drawRectangle({ x: o.x, y: o.y, width: size, height: size, color: PDFLib.rgb(1, 1, 1) }); for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) page.drawRectangle({ x: o.x + (c + quiet) * u, y: o.y + size - (r + quiet + 1) * u, width: u, height: u, color: PDFLib.rgb(0, 0, 0) }); }
  return new Uint8Array(await doc.save({ useObjectStreams: false }));
}
// a one-page A4 "invoice": a title, rows of [label, value, bold?] (text only; the figures are what the page PRINTS), and optionally the QR
async function made(o) {
  var doc = await PDFLib.PDFDocument.create(), page = doc.addPage([595, 842]), f = await doc.embedFont(PDFLib.StandardFonts.Helvetica), fb = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold), y = 780;
  page.drawText(o.title || 'TAX INVOICE', { x: 60, y: y, size: 20, font: fb }); y -= 40;
  (o.rows || []).forEach(function (r) { page.drawText(r[0], { x: 60, y: y, size: 11, font: r[2] ? fb : f }); page.drawText(String(r[1]), { x: 260, y: y, size: 11, font: r[2] ? fb : f }); y -= 18; });
  var bytes = new Uint8Array(await doc.save({ useObjectStreams: false }));
  return o.qr == null ? bytes : addQr(bytes, o.qr, { enc: o.enc, as: o.as, x: o.x == null ? 400 : o.x, y: o.y == null ? 560 : o.y, size: o.size, ecl: o.ecl });
}
module.exports = { ensureCorpus: ensureCorpus, made: made, addQr: addQr, matrix: matrix, png: png, MAN: MAN, sha: sha, PDFLib: PDFLib };
