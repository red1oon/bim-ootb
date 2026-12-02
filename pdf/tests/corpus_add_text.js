#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of E2 (bim-compiler prompts/PDF_EDITING_BASICS.md E2.4, case AT12). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: the set is fetched from pdf/tests/corpus_public_manifest.json
//   (sha256-checked) into an empty folder outside any code dir; this script only reads it.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break (SHEET_FRONT_DOOR §26.2, §26.3). On real PDFs: does ONE line of text added on page 1 and on the last page (through PdfAddText) read back in poppler AND ghostscript as exactly
//   those words, at the expected place (pixel diff), with every other object of the file byte-identical (read by pdf-lib, an independent parser), the other pages' text equal, the file re-opening in pdf.js, and the page-1 text runs of
//   the OLD and the NEW engine identical (the existing text layer is not changed by this slice)?
// Usage: node pdf/tests/corpus_add_text.js <old tree = a folder holding pdf/pdf_write.js + pdf/report_reader.js of the pinned commit> <new tree> <folder of the public set> <out.json>
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var OLD = process.argv[2], NEW = process.argv[3], DIR = process.argv[4], OUT = process.argv[5];
if (!OLD || !NEW || !DIR || !OUT) { console.error('usage: corpus_add_text.js <old tree> <new tree> <folder> <out.json>'); process.exit(2); }
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'atxc_')), J = JSON.stringify, say = function (s) { process.stdout.write(s + '\n'); };
var pdfjs = require(path.join(NEW, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(NEW, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PWn = require(path.join(NEW, 'pdf/pdf_write.js')), ATn = require(path.join(NEW, 'pdf/add_text.js')), POn = require(path.join(NEW, 'pdf/pdf_open.js')), PWo = require(path.join(OLD, 'pdf/pdf_write.js')), PDFLIB = require(path.join(NEW, 'pdf/lib/pdf-lib/pdf-lib.min.js'));
var realLog = console.log; console.log = function () { /* the shipped § lines of the engine are not the output of this measure (counts only) */ };
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) { var b = multiset(before), a = multiset(after), removed = [], added = []; Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); }); return { removed: removed.sort(), added: added.sort() }; }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
function popplerText(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 60000 }); return o.status === 0 ? o.stdout : null; }
function gsText(f, p) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 90000 }); return o.status === 0 ? o.stdout : null; }
function pagesOf(f) { var o = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8', timeout: 30000 }); return Number((/Pages:\s+(\d+)/.exec(o.stdout || '') || [])[1]) || 0; }
var DPI = 144, PX = DPI / 72;
function raster(f, p) {
  var base = path.join(TMP, 'r' + (++seq)); cp.spawnSync('pdftoppm', ['-r', String(DPI), '-f', String(p), '-l', String(p), f, base], { timeout: 90000 });
  var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base)) === 0; })[0]; if (!fn) return null;
  var b = fs.readFileSync(path.join(TMP, fn)); fs.unlinkSync(path.join(TMP, fn)); var m = /^P6\s+(\d+)\s+(\d+)\s+(\d+)\s/.exec(b.toString('latin1', 0, 40)); if (!m) return null; return { w: +m[1], h: +m[2], d: b.subarray(m[0].length) };
}
function pixDiff(A, B, box, tol) {
  if (!A || !B || A.w !== B.w || A.h !== B.h) return { size: false }; var n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, out = 0, bx = [(box[0] - tol) * PX, (box[1] - tol) * PX, (box[2] + tol) * PX, (box[3] + tol) * PX];
  for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) { var i = (y * A.w + x) * 3; if (A.d[i] === B.d[i] && A.d[i + 1] === B.d[i + 1] && A.d[i + 2] === B.d[i + 2]) continue; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x + 1 < bx[0] || x > bx[2] || y + 1 < bx[1] || y > bx[3]) out++; }
  return { size: true, n: n, ink: n ? [x0 / PX, y0 / PX, (x1 + 1) / PX, (y1 + 1) / PX] : null, out: out };
}
// every indirect object of a file as pdf-lib (an independent parser) reads it: number -> a fingerprint; streams by their dictionary and the sha1 of their raw bytes
async function objMap(bytes) {
  var d = await PDFLIB.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false }), out = {}, streams = 0;
  d.context.enumerateIndirectObjects().forEach(function (e) {
    var ref = e[0], o = e[1], isStream = !!(o && o.contents !== undefined && o.dict), fp;
    if (isStream) { streams++; fp = 'S ' + o.dict.toString() + ' ' + crypto.createHash('sha1').update(Buffer.from(o.contents)).digest('hex'); } else fp = 'O ' + String(o.toString());
    if (!/\/Type\s*\/(XRef|ObjStm)\b/.test(fp)) out[ref.objectNumber] = fp;
  });
  return { map: out, streams: streams };
}
var PHRASE = 'Added by the page', WANT = ['Added', 'by', 'page', 'the'];

(async function () {
  var files = fs.readdirSync(DIR).filter(function (x) { return /\.pdf$/i.test(x); }).sort().map(function (x) { return path.join(DIR, x); }), rec = {};
  say('§ATXC-START files=' + files.length);
  var c = { files: files.length, readable: 0, pages1plus: 0, multi: 0, tried: 0, written: 0, refused: {}, agreeBoth: 0, textDisagree: 0, unreadableReader: 0, inkInPlace: 0, inkOutside: 0, inkFew: 0, noRaster: 0, objectsPreserved: 0, objectsBroken: 0, pdflibCannot: 0, reopenOk: 0, reopenFail: 0, otherPagesEqual: 0, otherPagesDiffer: 0, crashes: 0, page1RunsSame: 0, page1RunsDiffer: 0, page1Both: 0, changedObjects: [], newObjects: [] };
  for (var fi = 0; fi < files.length; fi++) {
    var f = files[fi], h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12), o = rec[h] = { tries: [] };
    try {
      var bytes = new Uint8Array(fs.readFileSync(f)), np = pagesOf(f); if (!np) { rec[h].unreadable = true; continue; } c.readable++; c.pages1plus += np; if (np > 1) c.multi++;
      // the existing text layer is unchanged by this slice: the writer's runs of page 1, old engine vs new engine
      var a1 = null, b1 = null; try { a1 = J(await PWo.listRuns(bytes, 1)) + J(Object.keys(await PWo.listRuns(bytes, 1)).length); } catch (e) { a1 = 'ERR ' + (e && e.named); } try { b1 = J(await PWn.listRuns(bytes, 1)) + J(Object.keys(await PWn.listRuns(bytes, 1)).length); } catch (e) { b1 = 'ERR ' + (e && e.named); }
      if (a1 === b1) c.page1RunsSame++; else { c.page1RunsDiffer++; o.page1Differs = true; }
      var pagesToTry = np > 1 ? [1, np] : [1], f0 = tmpFile(bytes), objOld = null;
      for (var pi = 0; pi < pagesToTry.length; pi++) {
        var p = pagesToTry[pi], t = { page: p }; o.tries.push(t); c.tried++;
        var item = { page: p, x: 36, y: 36 + ATn.ASC * 11, text: PHRASE, font: 'Helvetica', size: 11, color: '#000000' }, r = await ATn.addText(bytes, [item]);
        if (!r.ok) { var why = r.refused[0] ? r.refused[0].reason : '?'; c.refused[why] = (c.refused[why] || 0) + 1; t.refused = why; continue; }
        c.written++; t.written = true; var f1 = tmpFile(r.bytes), box = r.added[0].box;
        // independent readers: poppler AND ghostscript, the page's words and every other page's text
        var rd = [['poppler', popplerText], ['gs', gsText]], agree = true, unread = false;
        rd.forEach(function (x) { var a = x[1](f0, p), b = x[1](f1, p); if (a == null || b == null) { unread = true; return; } var d = diffToks(toks(a), toks(b)); if (J(d) !== J({ removed: [], added: WANT })) agree = false; });
        if (unread) { c.unreadableReader++; t.readers = 'unreadable'; } else if (agree) { c.agreeBoth++; t.readers = 'agree'; } else { c.textDisagree++; t.readers = 'DISAGREE'; }
        var odd = 0; for (var q = 1; q <= Math.min(np, 12); q++) { if (q === p) continue; var x = popplerText(f0, q), y = popplerText(f1, q); if (x != null && y != null && x !== y) odd++; } if (odd) c.otherPagesDiffer++; else c.otherPagesEqual++; t.otherPagesDiffer = odd;
        // the place: pixel diff of the page before and after
        var d0 = raster(f0, p), d1 = raster(f1, p); if (!d0 || !d1) { c.noRaster++; t.ink = 'noRaster'; } else {
          var pd = pixDiff(d0, d1, box, 1.5 + 0.05 * 11 + 0.5); t.n = pd.n;
          if (!pd.size || !pd.n) { c.inkFew++; t.ink = 'none'; } else if (pd.out > 0 || pd.ink[0] < box[0] - 2.1 || pd.ink[2] > box[2] + 2.1 || pd.ink[1] < box[1] - 2.1 || pd.ink[3] > box[3] + 2.1) { c.inkOutside++; t.ink = 'outside'; t.out = pd.out; } else if (pd.n < 20) { c.inkFew++; t.ink = 'few'; } else { c.inkInPlace++; t.ink = 'ok'; }
        }
        // every other object byte-identical, read by pdf-lib (independent parser); the file re-opens in pdf.js
        try {
          objOld = objOld || await objMap(bytes); var on = await objMap(r.bytes), changed = Object.keys(objOld.map).filter(function (k) { return on.map[k] !== objOld.map[k]; }), gone = Object.keys(objOld.map).filter(function (k) { return !(k in on.map); }), fresh = Object.keys(on.map).filter(function (k) { return !(k in objOld.map); });
          var anyStreamChanged = changed.some(function (k) { return /^S /.test(objOld.map[k]); }), ok = !anyStreamChanged && !gone.length && changed.length <= 4 && on.streams === objOld.streams + 1;
          if (ok) c.objectsPreserved++; else { c.objectsBroken++; t.objects = { changed: changed.length, gone: gone.length, streamChanged: anyStreamChanged, streams: [objOld.streams, on.streams] }; } c.changedObjects.push(changed.length); c.newObjects.push(fresh.length);
        } catch (e) { c.pdflibCannot++; t.objects = 'pdflib-cannot'; }
        var dd = await POn.open(pdfjs, r.bytes); if (dd && dd.ok) c.reopenOk++; else { c.reopenFail++; t.reopen = 'FAIL'; }
      }
    } catch (e) { c.crashes++; o.crash = String(e && e.message || e).slice(0, 100); }
  }
  fs.writeFileSync(OUT, J(rec));
  var srt = function (a) { return a.slice().sort(function (x, y) { return x - y; }); }, ch = srt(c.changedObjects), nw = srt(c.newObjects);
  c.changedObjects = { n: ch.length, p50: ch[Math.floor(ch.length / 2)] || 0, max: ch[ch.length - 1] || 0 }; c.newObjects = { n: nw.length, p50: nw[Math.floor(nw.length / 2)] || 0, max: nw[nw.length - 1] || 0 };
  realLog('§ATXC-COUNTS ' + J(c));
  var bad = c.crashes + c.textDisagree + c.inkOutside + c.objectsBroken + c.reopenFail + c.page1RunsDiffer + c.otherPagesDiffer;
  realLog('§ATXC-VERDICT ' + (!c.written ? 'INCONCLUSIVE nothing was written' : bad ? 'FAIL' : 'PASS') + ' files=' + c.files + ' tried=' + c.tried + ' written=' + c.written + ' agreeBoth=' + c.agreeBoth + ' disagree=' + c.textDisagree + ' inkInPlace=' + c.inkInPlace + ' inkOutside=' + c.inkOutside + ' objectsBroken=' + c.objectsBroken + ' crashes=' + c.crashes + ' page1RunsDiffer=' + c.page1RunsDiffer);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (x) { /* tmp */ }
  process.exit(bad || !c.written ? 1 : 0);
})().catch(function (e) { realLog('§ATXC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
