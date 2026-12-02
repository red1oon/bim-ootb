#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PAGE half of the public-corpus measure of F1 (bim-compiler prompts/PDF_EDITING_BASICS.md F1.4, case RD9). COUNTS ONLY on stdout: no file name, path, word or text is printed. The real page (headless Chromium on pdf/index.html)
//   is driven on real public files (fetched with corpus_forms_fetch.js from corpus_public_manifest.json, never committed, never edited, NEVER an owner file): a plain word of 5+ letters from the file's first readable page is typed in the
//   Redact panel, Redact is pressed, the page reopens the copy, Download PDF is read by the raw scan + poppler + ghostscript: the word is nowhere, every other word reads back, the page count is the same, undo is empty.
// Usage: node pdf/tests/corpus_redact_page.js <folder of the public set> [how many files = 20]
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var DIR = process.argv[2], N = Number(process.argv[3] || 20); if (!DIR) { console.error('usage: corpus_redact_page.js <folder> [n]'); process.exit(2); }
var K = require('./redact_kit.js'), PW = require('../pdf_write.js'), J = JSON.stringify;
function allText(f) { var o = cp.spawnSync('pdftotext', ['-raw', f, '-'], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120000 }); return o.status === 0 ? o.stdout : null; }
function lower(s) { return String(s).toLowerCase(); }
console.log = function () {};
(async function () {
  var files = fs.readdirSync(DIR).filter(function (f) { return /\.pdf$/i.test(f); }).sort().map(function (f) { return path.join(DIR, f); }), seen = {}, C = { tried: 0, opened: 0, found: 0, redacted: 0, refusedByPanel: {}, gone: 0, notGone: 0, textOk: 0, textDiffers: 0, pagesOk: 0, undoEmpty: 0, newChainOk: 0, pageErrors: 0, crashes: 0, noWord: 0, ms: [] };
  files = files.filter(function (f) { var h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); if (seen[h]) return false; seen[h] = 1; return true; });
  var P = await K.launch(K.PDFD); if (!P) { console.error('puppeteer missing'); process.exit(2); }
  for (var f of files) {
    if (C.tried >= N) break; var bytes = new Uint8Array(fs.readFileSync(f)), fp = K.tmpFile(bytes), t0 = Date.now(), word = null;
    try {
      var runs = await PW.listRuns(bytes, 1).catch(function () { return null; }); if (!runs || runs.pageLock) { C.noWord++; continue; }
      var before = allText(fp); if (before == null) continue; var tk = {}; K.toks(before).forEach(function (t) { tk[t] = (tk[t] || 0) + 1; });
      for (var r of runs) { if (r.lock || !r.n) continue; var ws = String(r.text).split(/\s+/).filter(function (w) { return /^[A-Za-z]{5,}$/.test(w) && tk[w] >= 1; }); if (ws.length) { word = ws[0]; break; } }
      if (!word) { C.noWord++; continue; }
      C.tried++; var np = Number((/Pages:\s+(\d+)/.exec(cp.spawnSync('pdfinfo', [fp], { encoding: 'utf8' }).stdout || '') || [])[1]);
      var n = P.logs.length, op = await P.open(bytes); if (!op) { P.logs.length = 0; continue; } C.opened++;
      await P.pg.click('#rd-text'); await P.pg.keyboard.type(word); await P.pg.keyboard.press('Enter'); var pl = await P.waitLog(/^§RDX-PANEL item=text/, n, 60000);
      if (!pl || !/ ok=true /.test(pl)) { var why = pl ? (/refused=(\S+)/.exec(pl) || [, 'none'])[1] : 'timeout'; C.refusedByPanel[why] = (C.refusedByPanel[why] || 0) + 1; continue; }
      C.found++; n = P.logs.length; await P.pg.click('#rd-go'); var done = await P.waitLog(/^§RDX-PAGE reopened=true/, n, 90000); if (!done) { C.refusedByPanel.noReopen = (C.refusedByPanel.noReopen || 0) + 1; continue; } C.redacted++; await P.sleep(600);
      var st = await P.pg.evaluate(function () { var S = window.PdfPage.state; return { undo: S.undo.length, redo: S.redo.length, lines: S.lines.length, cell: S.history[0] && S.history[0].payload.ops[0] ? S.history[0].payload.ops[0].sheet + '!' + S.history[0].payload.ops[0].cell : null, text: S.lines.join('\n') }; });
      if (st.undo === 0 && st.redo === 0) C.undoEmpty++; if (st.lines === 1 && st.cell === '_door_redact!A1' && lower(st.text).indexOf(lower(word)) < 0) C.newChainOk++;
      var dl = await P.download(); if (!dl.bytes) continue; var fo = K.tmpFile(dl.bytes), w1 = [word, lower(word), word.toUpperCase()], raw = w1.some(function (w) { return K.rawFinds(dl.bytes, w).length > 0; }), pt = allText(fo), det = K.pdfdetachAll(fo).some(function (d) { return d.bytes.indexOf(Buffer.from(word, 'latin1')) >= 0; });
      var gs = K.gsText(fo), left = [pt, gs].some(function (t) { return t != null && lower(t.replace(/\s+/g, '')).indexOf(lower(word)) >= 0; });
      if (!raw && !left && !det) C.gone++; else C.notGone++;
      var strip = function (t) { var re = new RegExp(word, 'gi'); return K.toks(t).map(function (x) { return x.replace(re, ''); }).filter(Boolean); }, d = K.diffToks(strip(before), K.toks(pt || '')); if (!d.removed.length && !d.added.length) C.textOk++; else C.textDiffers++;
      if (Number((/Pages:\s+(\d+)/.exec(cp.spawnSync('pdfinfo', [fo], { encoding: 'utf8' }).stdout || '') || [])[1]) === np) C.pagesOk++;
    } catch (e) { C.crashes++; } C.ms.push(Date.now() - t0);
  }
  C.pageErrors = P.errs.length; await P.close(); C.ms.sort(function (a, b) { return a - b; }); C.perFileMs = { n: C.ms.length, p50: C.ms[C.ms.length >> 1], max: C.ms[C.ms.length - 1] }; delete C.ms;
  process.stdout.write('§RDXC-PAGE-COUNTS ' + J(C) + '\n');
  var ok = C.crashes === 0 && C.pageErrors === 0 && C.notGone === 0 && C.textDiffers === 0 && C.redacted > 0 && C.redacted === C.gone && C.undoEmpty === C.redacted && C.newChainOk === C.redacted && C.pagesOk === C.redacted;
  process.stdout.write('§RDXC-PAGE-VERDICT ' + (ok ? 'PASS' : 'FAIL') + ' tried=' + C.tried + ' redactedThroughPage=' + C.redacted + ' gone=' + C.gone + ' textOk=' + C.textOk + ' undoEmpty=' + C.undoEmpty + ' newChainOk=' + C.newChainOk + ' crashes=' + C.crashes + ' pageErrors=' + C.pageErrors + '\n'); process.exit(ok ? 0 : 1);
})().catch(function (e) { process.stdout.write('§RDXC-PAGE-CRASH ' + (e && e.stack || e) + '\n'); process.exit(2); });
