// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// pictures_fixture.js - the MADE documents of W-PICTURES-A / W-PICTURES-B (bim-compiler prompts/PDF_EDITING_BASICS.md E3a, E3b). NO binary in git: every file is made here, byte for byte the same on every run.
//   quad(): a 64x48 picture, four flat quadrants: top-left RED, top-right GREEN, bottom-left BLUE, bottom-right YELLOW (so a rotate / flip / crop is a COLOUR at a place a reader can sample).
//   base(): 2 pages written by pdf-lib (an independent writer): text, a pale bar, and one picture per page. raw(kind): one hand-written page per locked / special case (below).
//   Nothing here is a real person's or company's.
'use strict';
var fs = require('fs'), path = require('path'), zlib = require('zlib'), cp = require('child_process'), os = require('os');
var ROOT = path.join(__dirname, '..', '..');
var RED = [255, 0, 0], GREEN = [0, 200, 0], BLUE = [0, 0, 255], YELLOW = [255, 255, 0];
function quadRGB(w, h) { var d = Buffer.alloc(w * h * 3); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var c = y < h / 2 ? (x < w / 2 ? RED : GREEN) : (x < w / 2 ? BLUE : YELLOW); d[(y * w + x) * 3] = c[0]; d[(y * w + x) * 3 + 1] = c[1]; d[(y * w + x) * 3 + 2] = c[2]; } return d; }
function crc32(b) { var t = crc32.t || (crc32.t = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })()), c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) { var l = Buffer.alloc(4); l.writeUInt32BE(data.length); var td = Buffer.concat([Buffer.from(type, 'latin1'), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); }
// a PNG: colour type 2 (RGB) or 6 (RGBA), 8 bit; px(x, y) -> [r,g,b(,a)]; interlace flag only sets the header bit (a witness uses it to prove the refusal)
function png(w, h, px, o) {
  o = o || {}; var ct = o.alpha ? 6 : 2, ch = o.alpha ? 4 : 3, raw = Buffer.alloc((w * ch + 1) * h);
  for (var y = 0; y < h; y++) { raw[y * (w * ch + 1)] = 0; for (var x = 0; x < w; x++) { var c = px(x, y); for (var k = 0; k < ch; k++) raw[y * (w * ch + 1) + 1 + x * ch + k] = c[k]; } }
  var ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = ct; ih[10] = 0; ih[11] = 0; ih[12] = o.interlace ? 1 : 0;
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
function quadPng(w, h, o) { w = w || 64; h = h || 48; return png(w, h, function (x, y) { return y < h / 2 ? (x < w / 2 ? RED : GREEN) : (x < w / 2 ? BLUE : YELLOW); }, o); }
// a wide picture of another shape (90x30): left third MAGENTA, the rest CYAN  (a replacement that must be fitted, not squashed)
function widePng() { return png(90, 30, function (x) { return x < 30 ? [255, 0, 255] : [0, 255, 255]; }); }
function alphaPng() { return png(32, 32, function (x, y) { return [10, 20, 200, (x + y) % 2 ? 255 : 0]; }, { alpha: true }); }
// a SIGNATURE on paper (E3b): 120 x 48, near-white "paper" (236..255, a fixed pattern) and a dark blue stroke (20,30,110) with a mid-tone edge; sigPx(x, y) is the truth the witness reads back
function sigPx(x, y) { var d = Math.abs(y - (8 + x * 0.3)); if (d < 2) return [20, 30, 110]; if (d < 3) return [150, 160, 200]; var v = 236 + ((x * 7 + y * 13) % 20); return [v, v, v]; }
function sigPng(alpha) { return png(120, 48, function (x, y) { var c = sigPx(x, y); return alpha ? [c[0], c[1], c[2], 255] : c; }, { alpha: !!alpha }); }
// a JPEG signature (PIL): white paper, a thick dark stroke; null when PIL is missing
function sigJpeg() {
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'picj_')), f = path.join(d, 's.jpg'), code = 'from PIL import Image, ImageDraw\nim=Image.new("RGB",(100,40),(250,250,250))\nImageDraw.Draw(im).line((5,30,95,8),fill=(10,20,90),width=4)\nim.save(__import__("sys").argv[1],"JPEG",quality=92)\n';
  var r = cp.spawnSync('python3', ['-I', '-c', code, f], { cwd: d }); if (r.status !== 0 || !fs.existsSync(f)) return null; return new Uint8Array(fs.readFileSync(f));
}
function cmykJpeg() {
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'picj_')), f = path.join(d, 'c.jpg'), code = 'from PIL import Image\nim=Image.new("CMYK",(16,16),(0,0,0,0))\nim.save(__import__("sys").argv[1],"JPEG")\n';
  var r = cp.spawnSync('python3', ['-I', '-c', code, f], { cwd: d }); if (r.status !== 0 || !fs.existsSync(f)) return null; return new Uint8Array(fs.readFileSync(f));
}
// the JPEG of the quadrants made by PIL (python3 -I, an empty folder); null when PIL is missing (the case then judges INCONCLUSIVE)
function quadJpeg() {
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'picj_')), f = path.join(d, 'q.jpg'), code = 'from PIL import Image\nim=Image.new("RGB",(80,60))\nfor y in range(60):\n for x in range(80):\n  im.putpixel((x,y),((255,0,0) if x<40 else (0,200,0)) if y<30 else ((0,0,255) if x<40 else (255,255,0)))\nim.save(__import__("sys").argv[1],"JPEG",quality=95,subsampling=0)\n';
  var r = cp.spawnSync('python3', ['-I', '-c', code, f], { cwd: d }); if (r.status !== 0 || !fs.existsSync(f)) return null; return new Uint8Array(fs.readFileSync(f));
}

// ── pdf-lib pages ──
function lib() { return require(path.join(ROOT, 'pdf/lib/pdf-lib/pdf-lib.min.js')); }
// 2 pages; page 1: picture at (100, 600) 128 x 96 pt (pdf-lib y-up), page 2: its own picture at (300, 200) 160 x 120 pt; text and a pale bar on both
async function base(o) {
  o = o || {}; var L = lib(), d = await L.PDFDocument.create({ updateMetadata: false }), f = await d.embedFont(L.StandardFonts.Helvetica); d.setCreationDate(new Date(0)); d.setModificationDate(new Date(0)); d.setProducer('pictures_fixture'); d.setCreator('pictures_fixture');
  var im1 = await d.embedPng(quadPng()), im2 = await d.embedPng(quadPng());
  [[im1, 100, 600, 128, 96, 'one'], [im2, 300, 200, 160, 120, 'two']].forEach(function (z, i) {
    var pg = d.addPage([595, 842]); pg.drawText('Delivery order page ' + z[5], { x: 60, y: 780, size: 16, font: f }); pg.drawRectangle({ x: 50, y: 50, width: 300, height: 40, color: L.rgb(0.85, 0.9, 1) });
    pg.drawText('Total 100.00 on page ' + (i + 1), { x: 60, y: 62, size: 12, font: f }); pg.drawImage(z[0], { x: z[1], y: z[2], width: z[3], height: z[4] });
  });
  return new Uint8Array(await d.save({ useObjectStreams: !!o.objStreams }));
}
// one blank page, NO content stream at all (what Organise's "insert blank" makes)
async function blank() { var L = lib(), d = await L.PDFDocument.create({ updateMetadata: false }); d.setCreationDate(new Date(0)); d.setModificationDate(new Date(0)); d.setProducer('pictures_fixture'); d.setCreator('pictures_fixture'); d.addPage([595, 842]); return new Uint8Array(await d.save({ useObjectStreams: false })); }
// where the pictures of base() stand, in page points, y DOWN (what the engine and a reader must find): [x0, y0, x1, y1]
var BASE_BOX = [[100, 842 - 600 - 96, 228, 842 - 600], [300, 842 - 200 - 120, 460, 842 - 200]];

// ── hand-written PDFs: one page (or two) per special case ──
function stm(dict, data) { data = Buffer.isBuffer(data) ? data : Buffer.from(data, 'latin1'); return Buffer.concat([Buffer.from('<< ' + dict + ' /Length ' + data.length + ' >>\nstream\n', 'latin1'), data, Buffer.from('\nendstream', 'latin1')]); }
function imgObj(w, h, extra) { return stm('/Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8' + (extra || ''), quadRGB(w, h)); }
var TEXT = 'BT /F1 14 Tf 60 780 Td (Delivery order) Tj ET\n0.85 0.9 1 rg 50 50 300 40 re f\n0 g BT /F1 12 Tf 60 62 Td (Total 100.00) Tj ET\n';
// kind -> { pages:[{ content, xo?, rotate? , sharedWith? }] , objs:{ num: Buffer } }
var KINDS = {
  ok1: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\n' }] },
  twice: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\nq 64 0 0 48 300 300 cm /Im1 Do Q\n' }] },
  shared2: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\n' }, { content: TEXT + 'q 128 0 0 96 200 400 cm /Im1 Do Q\n' }] },
  alpha: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\n' }], smask: true },
  nested: { pages: [{ content: TEXT + 'q 1 0 0 1 0 0 cm /Fm1 Do Q\n', form: true }] },
  inline: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm\nBI /W 2 /H 2 /CS /RGB /BPC 8 ID \xff\x00\x00\x00\xc8\x00\x00\x00\xff\xff\xff\x00\nEI Q\n' }] },
  fullpage: { pages: [{ content: 'q 595 0 0 842 0 0 cm /Im1 Do Q\n' + TEXT }] },
  composite: { pages: [{ content: TEXT + 'q 1 0 0 1 100 600 cm /GS0 gs 128 0 0 96 0 0 cm /Im1 Do Q\n' }] },
  sharedblock: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do 1 0 0 rg 0 0 1 1 re f Q\n' }] },
  clipafter: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm 0 0 0.5 1 re W n /Im1 Do Q\n' }] },
  clippath: { pages: [{ content: TEXT + 'q 100 600 m 228 600 l 164 696 l h W n 128 0 0 96 100 600 cm /Im1 Do Q\n' }] },
  croppedByOther: { pages: [{ content: TEXT + 'q 100 600 64 96 re W n 128 0 0 96 100 600 cm /Im1 Do Q\n' }] },
  scaledpage: { pages: [{ content: TEXT.replace(/^/, '') + '0.5 0 0 0.5 0 0 cm\nq 256 0 0 192 200 1200 cm /Im1 Do Q\n' }] },
  flippedpage: { pages: [{ content: TEXT + '1 0 0 -1 0 842 cm\nq 128 0 0 -96 100 242 cm /Im1 Do Q\n' }] },
  noq: { pages: [{ content: TEXT + '128 0 0 96 100 600 cm /Im1 Do\n' }] },
  turned: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\n', rotate: 90 }] },
  sharedcontent: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\n' }, { sharedWith: 0 }] },
  two: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\nq 64 0 0 48 300 300 cm /Im3 Do Q\n', im3: true }] },
  mixed: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\nq 64 0 0 48 300 300 cm /Im2 Do Q\n', im2: true }], smask2: true },
  twostreams: { pages: [{ content: TEXT + 'q 128 0 0 96 100 600 cm /Im1 Do Q\n', split: true }] },
  unbalanced: { pages: [{ content: TEXT + 'q 1 0 0 1 0 0 cm\n0.5 g 10 10 20 20 re f\n' }] },
  endclip: { pages: [{ content: TEXT + '0 0 100 100 re W n\n' }] },
  rotatedpic: { pages: [{ content: TEXT + 'q 0 96 -128 0 228 600 cm /Im1 Do Q\n' }] }   // the picture itself is turned 90 degrees counter-clockwise
};
function raw(kind) {
  var K = KINDS[kind]; if (!K) throw new Error('no fixture kind ' + kind);
  var objs = {}, n = 0, pageNums = [], contentNum = {};
  objs[1] = Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'); objs[3] = Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objs[100] = imgObj(64, 48, K.smask ? ' /SMask 101 0 R' : ''); if (K.pages.some(function (p) { return p.im3; })) objs[104] = imgObj(64, 48); if (K.smask2) objs[103] = imgObj(64, 48, ' /SMask 101 0 R'); if (K.smask || K.smask2) objs[101] = stm('/Type /XObject /Subtype /Image /Width 64 /Height 48 /ColorSpace /DeviceGray /BitsPerComponent 8', Buffer.alloc(64 * 48, 128));
  if (K.pages.some(function (p) { return p.form; })) { objs[102] = stm('/Type /XObject /Subtype /Form /BBox [0 0 595 842] /Resources << /XObject << /Im1 100 0 R >> >>', 'q 128 0 0 96 100 600 cm /Im1 Do Q'); }
  K.pages.forEach(function (p, i) {
    var pn = 10 + i, cn = 20 + i; pageNums.push(pn);
    var cref = cn + ' 0 R'; if (p.sharedWith != null) cn = 20 + p.sharedWith; else if (p.split) { var cut = p.content.indexOf('q 128'); objs[cn] = stm('', Buffer.from(p.content.slice(0, cut), 'latin1')); objs[cn + 40] = stm('', Buffer.from(p.content.slice(cut), 'latin1')); cref = '[' + cn + ' 0 R ' + (cn + 40) + ' 0 R]'; } else objs[cn] = stm('', Buffer.from(p.content, 'latin1'));
    objs[pn] = Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ' + (p.split ? cref : cn + ' 0 R') + ' /Resources << /Font << /F1 3 0 R >> /XObject << /Im1 100 0 R' + (p.im2 ? ' /Im2 103 0 R' : '') + (p.im3 ? ' /Im3 104 0 R' : '') + (p.form ? ' /Fm1 102 0 R' : '') + ' >> /ExtGState << /GS0 << /CA 1 >> >> >>' + (p.rotate ? ' /Rotate ' + p.rotate : '') + ' >>');
  });
  objs[2] = Buffer.from('<< /Type /Pages /Kids [' + pageNums.map(function (x) { return x + ' 0 R'; }).join(' ') + '] /Count ' + pageNums.length + ' >>');
  return writeRaw(objs);
}
function writeRaw(objs) {
  var max = Math.max.apply(null, Object.keys(objs).map(Number)), parts = [Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'latin1')], pos = parts[0].length, off = {};
  for (var k = 1; k <= max; k++) if (objs[k]) { var b = Buffer.concat([Buffer.from(k + ' 0 obj\n'), objs[k], Buffer.from('\nendobj\n')]); off[k] = pos; parts.push(b); pos += b.length; }
  var x = 'xref\n0 ' + (max + 1) + '\n0000000000 65535 f \n'; for (var j = 1; j <= max; j++) x += off[j] != null ? ('0000000000' + off[j]).slice(-10) + ' 00000 n \n' : '0000000000 00000 f \n';
  parts.push(Buffer.from(x + 'trailer\n<< /Size ' + (max + 1) + ' /Root 1 0 R >>\nstartxref\n' + pos + '\n%%EOF\n'));
  return new Uint8Array(Buffer.concat(parts));
}
module.exports = { blank: blank, sigPx: sigPx, sigPng: sigPng, sigJpeg: sigJpeg, cmykJpeg: cmykJpeg, base: base, raw: raw, KINDS: KINDS, quadPng: quadPng, widePng: widePng, alphaPng: alphaPng, quadJpeg: quadJpeg, png: png, BASE_BOX: BASE_BOX, RED: RED, GREEN: GREEN, BLUE: BLUE, YELLOW: YELLOW };
if (require.main === module) { base().then(function (b) { var out = process.argv[2] || 'pictures_base.pdf'; fs.writeFileSync(out, b); console.log('§PICTURES_FIXTURE wrote=' + out + ' bytes=' + b.length); }); }
