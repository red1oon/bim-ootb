#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of F1 (bim-compiler prompts/PDF_EDITING_BASICS.md F1.4, cases RD9 and AU5). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path, word or text is printed or kept
//   (the per-file record, keyed by a content hash and holding only numbers, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: fetch them with corpus_forms_fetch.js
//   (pdf/tests/corpus_public_manifest.json, sha256-checked) into an empty folder outside any code dir; this script only reads them. NEVER point it at an owner's file.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real PDFs leak or break. (RD9) On every real file with text, ONE word (a plain word of 5+ letters taken from the file's first readable page) is redacted everywhere: is it gone from
//   the whole file (raw scan inflating every stream + poppler + ghostscript [+ pdfminer on small files]), does every other word read back, is the page count the same, was nothing refused without a name? (AU5) What do real files hold
//   (counts of files per audit kind), and does Remove-all leave every removable kind at 0 with every page's text unchanged?
// Usage: node pdf/tests/corpus_redact.js <folder of the public set> <out.json> [tree = this checkout's pdf/]
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var DIR = process.argv[2], OUT = process.argv[3], TREE = process.argv[4] || path.join(__dirname, '..');
if (!DIR || !OUT) { console.error('usage: corpus_redact.js <folder> <out.json> [pdf tree]'); process.exit(2); }
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var K = require('./redact_kit.js'), PW = require(path.join(TREE, 'pdf_write.js')), AU = require(path.join(TREE, 'audit.js')), RX = require(path.join(TREE, 'redact.js')), J = JSON.stringify;
console.log = function () {};   // the shipped § lines are not counted here; the counts below are
function say(s) { process.stdout.write(s + '\n'); }
function norm(t) { return K.toks(t); }
function pagesOf(f) { var o = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8', timeout: 30000 }); return Number((/Pages:\s+(\d+)/.exec(o.stdout || '') || [])[1]) || 0; }
function allText(f) { var o = cp.spawnSync('pdftotext', ['-raw', f, '-'], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120000 }); return o.status === 0 ? o.stdout : null; }
function gsAll(f) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180000 }); return o.status === 0 ? o.stdout : null; }
function lower(s) { return String(s).toLowerCase(); }
var REMOVABLE = ['info', 'xmp', 'id', 'embedded', 'javascript', 'links', 'annots', 'bookmarks', 'pagelabels', 'thumbs', 'alt', 'appdata', 'revisions', 'unreferenced', 'objstreams', 'trailing'], DROP = ['info', 'xmp', 'id', 'embedded', 'javascript', 'links', 'annots', 'bookmarks', 'pagelabels', 'thumbs', 'alt', 'appdata'];
(async function () {
  var files = fs.readdirSync(DIR).filter(function (f) { return /\.pdf$/i.test(f); }).sort().map(function (f) { return path.join(DIR, f); }), seen = {}, rec = {}, T0 = Date.now();
  files = files.filter(function (f) { var h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); if (seen[h]) return false; seen[h] = 1; return true; });
  var C = { files: files.length, scanned: 0, scanFailed: {}, kinds: {}, withText: 0, redactTried: 0, redactOk: 0, refused: {}, gone: 0, notGone: 0, textOk: 0, textDiffers: 0, pagesOk: 0, pagesDiffer: 0, crashes: 0, revisionsAfter: 0, unrefAfter: 0, objstmAfter: 0, readersAgree: 0, minerRun: 0, notReached: 0, cleanTried: 0, cleanOk: 0, cleanKindsLeft: 0, cleanTextOk: 0, cleanTextDiffers: 0, cleanPagesDiffer: 0, cleanPixelTried: 0, cleanPixelSame: 0, cleanRefused: {}, ms: [] };
  for (var f of files) {
    var h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12), o = rec[h] = {}, bytes = new Uint8Array(fs.readFileSync(f)), t0 = Date.now();
    try {
      var a = await AU.scan(bytes); if (!a.ok) { C.scanFailed[a.reason] = (C.scanFailed[a.reason] || 0) + 1; o.scan = a.reason; continue; }
      C.scanned++; var cn = {}; a.items.forEach(function (i) { cn[i.kind] = i.count; if (i.count) C.kinds[i.kind] = (C.kinds[i.kind] || 0) + 1; }); o.counts = cn;
      var hidden = (AU.item(a, 'layers').detail.hidden || []).length; if (hidden) C.kinds.hiddenLayers = (C.kinds.hiddenLayers || 0) + 1; if (AU.item(a, 'links').detail.uris) C.kinds.uriLinks = (C.kinds.uriLinks || 0) + 1; if (AU.item(a, 'revisions').detail.olderObjects) C.kinds.olderObjects = (C.kinds.olderObjects || 0) + 1;
      var emb = AU.item(a, 'embedded').detail.files || []; if (emb.some(function (e) { return e.history; })) C.kinds.ownHistory = (C.kinds.ownHistory || 0) + 1;
      var fp = K.tmpFile(bytes), np = pagesOf(fp), before = allText(fp); if (!np || before == null) { o.reader = 'unreadable'; continue; }
      // ── RD9: one word, everywhere ──
      var word = null, runs = null;
      for (var p = 1; p <= Math.min(np, 6) && !word; p++) { try { runs = await PW.listRuns(bytes, p); } catch (e) { continue; } if (runs.pageLock) continue; var tk = {}; norm(before).forEach(function (t) { tk[t] = (tk[t] || 0) + 1; });
        for (var r of runs) { if (r.lock || !r.n) continue; var ws = String(r.text).split(/\s+/).filter(function (w) { return /^[A-Za-z]{5,}$/.test(w) && tk[w] >= 1; }); if (ws.length) { word = ws[0]; break; } } }
      if (!word) { o.redact = 'no-word'; }
      else {
        C.withText++; C.redactTried++; var r2 = await RX.redact(bytes, [{ text: word }]);
        if (!r2.ok) {
          var rs = r2.refused.map(function (x) { return x.reason; }).sort().join('+'); C.refused[rs] = (C.refused[rs] || 0) + 1; o.redact = 'refused:' + rs;
          var kinds = []; r2.refused.forEach(function (x) { (x.where || []).forEach(function (w) { if (kinds.indexOf(w.kind) < 0) kinds.push(w.kind); }); }); kinds.forEach(function (k) { C.refusedHeldIn = C.refusedHeldIn || {}; C.refusedHeldIn[k] = (C.refusedHeldIn[k] || 0) + 1; });
          if (kinds.indexOf('EmbeddedFile') >= 0) {   // the documented way on: remove the attached files, then redact again
            C.attachTried = (C.attachTried || 0) + 1; var cl0 = await RX.clean(bytes, { drop: ['embedded'] }), r3 = cl0.ok ? await RX.redact(cl0.bytes, [{ text: word }]) : null;
            if (r3 && r3.ok && ![word, lower(word), word.toUpperCase()].some(function (w) { return K.rawFinds(r3.bytes, w).length > 0; })) C.attachThenOk = (C.attachThenOk || 0) + 1; else { C.attachThenStill = (C.attachThenStill || 0) + 1; }
          }
        }
        else {
          C.redactOk++; var out = r2.bytes, fo = K.tmpFile(out), w1 = [word, lower(word), word.toUpperCase()], rawLeft = w1.some(function (w) { return K.rawFinds(out, w).length > 0; });
          var pt = allText(fo), gs = gsAll(fo), gsBefore = gsAll(fp), left = [pt, gs].map(function (t, i) { return t == null ? null : lower(t.replace(/\s+/g, '')).indexOf(lower(word)) >= 0; });
          var small = bytes.length < 400000, miner = small ? K.minerText(fo) : null; if (small) C.minerRun++; var minerLeft = miner != null && lower(miner.replace(/\s+/g, '')).indexOf(lower(word)) >= 0;
          var det = K.pdfdetachAll(fo).some(function (d) { return d.bytes.indexOf(Buffer.from(word, 'latin1')) >= 0; });
          if (!rawLeft && !left[0] && !left[1] && !minerLeft && !det) C.gone++; else { C.notGone++; o.notGone = { raw: rawLeft, poppler: left[0], gs: left[1], miner: minerLeft, det: det }; }
          // every other word reads back: the before text with the word taken out of each token = the after text, as multisets
          var strip = function (t) { var re = new RegExp(word, 'gi'); return norm(t).map(function (x) { return x.replace(re, ''); }).filter(Boolean); }, d = K.diffToks(strip(before), norm(pt || ''));
          if (!d.removed.length && !d.added.length) C.textOk++; else { C.textDiffers++; o.textDiff = { removed: d.removed.length, added: d.added.length }; }
          if (pagesOf(fo) === np) C.pagesOk++; else { C.pagesDiffer++; o.pages = [np, pagesOf(fo)]; }
          var a2 = await AU.scan(out); if (AU.item(a2, 'revisions').count) C.revisionsAfter++; if (AU.item(a2, 'unreferenced').count) C.unrefAfter++; if (AU.item(a2, 'objstreams').count) C.objstmAfter++;
          if (r2.notReached.length) C.notReached++;
          o.redact = 'ok'; o.items = r2.items; o.bytes = [bytes.length, out.length];
        }
      }
      // ── AU5: remove everything removable ──
      C.cleanTried++; var cl = await RX.clean(bytes, { drop: DROP });
      if (!cl.ok) { var rr = cl.refused.map(function (x) { return x.reason; }).join('+'); C.cleanRefused[rr] = (C.cleanRefused[rr] || 0) + 1; o.clean = 'refused:' + rr; }
      else {
        C.cleanOk++; var ac = await AU.scan(cl.bytes), left2 = REMOVABLE.filter(function (k) { return k !== 'trailing' && AU.item(ac, k).count > 0; }); if (left2.length) { C.cleanKindsLeft++; o.cleanLeft = left2; }
        var fc = K.tmpFile(cl.bytes), tc = allText(fc); if (tc != null && J(norm(before)) === J(norm(tc))) C.cleanTextOk++; else { C.cleanTextDiffers++; o.cleanTextDiff = true; } if (pagesOf(fc) !== np) C.cleanPagesDiffer++;
        if (!cn.annots && !cn.links && !cn.forms && np <= 30) { C.cleanPixelTried++; var p1 = K.raster(fp, 1, 50), p2 = K.raster(fc, 1, 50); if (p1 && p2 && Buffer.compare(p1, p2) === 0) C.cleanPixelSame++; else o.cleanPixel = 'differs'; }
      }
    } catch (e) { C.crashes++; o.crash = String(e && e.message || e).slice(0, 120); }
    C.ms.push(Date.now() - t0);
  }
  C.ms.sort(function (a, b) { return a - b; }); var ms = { n: C.ms.length, p50: C.ms[Math.floor(C.ms.length / 2)], p95: C.ms[Math.floor(C.ms.length * 0.95)], max: C.ms[C.ms.length - 1] }; delete C.ms; C.perFileMs = ms; C.totalS = Math.round((Date.now() - T0) / 1000);
  fs.writeFileSync(OUT, J({ counts: C, files: rec }, null, 1));
  say('§RDXC-COUNTS ' + J(C));
  var ok = C.crashes === 0 && C.notGone === 0 && C.textDiffers === 0 && C.pagesDiffer === 0 && C.cleanKindsLeft === 0 && C.cleanTextDiffers === 0 && C.cleanPagesDiffer === 0 && C.redactOk > 0;
  say('§RDXC-VERDICT ' + (ok ? 'PASS' : 'FAIL') + ' files=' + C.files + ' redacted=' + C.redactOk + '/' + C.redactTried + ' gone=' + C.gone + ' notGone=' + C.notGone + ' textDiffers=' + C.textDiffers + ' pagesDiffer=' + C.pagesDiffer + ' crashes=' + C.crashes + ' cleanOk=' + C.cleanOk + '/' + C.cleanTried + ' cleanKindsLeft=' + C.cleanKindsLeft + ' cleanTextDiffers=' + C.cleanTextDiffers);
  process.exit(ok ? 0 : 1);
})().catch(function (e) { process.stdout.write('§RDXC-CRASH ' + (e && e.stack || e) + '\n'); process.exit(2); });
