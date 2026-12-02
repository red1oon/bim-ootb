#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of F2b (bim-compiler prompts/PDF_EDITING_BASICS.md F2.4, case EX7). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: the set is fetched from pdf/tests/corpus_public_manifest.json (sha256-checked) into an empty folder
//   outside any code dir (node pdf/tests/corpus_forms_fetch.js <manifest> <empty folder>); this script only reads it.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break (SHEET_FRONT_DOOR §26.2, §26.3). On real PDFs: how many figures exist, how many does the page explain, and does EVERY explanation recompute equal from poppler's numbers
//   (explain_indep.js)? A figure no check claims must get "no relation" and nothing else; the explained set must equal the set the checks claim. Engine level (pdf_open + report_reader + explain, the code the page runs); the page itself is EX6.
// Usage: node pdf/tests/corpus_explain.js <folder of the public set> <out.json> [max pages examined per file = 6]
'use strict';
var fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var DIR = process.argv[2], OUT = process.argv[3], CAP = Number(process.argv[4] || 6);
if (!DIR || !OUT) { console.error('usage: corpus_explain.js <folder> <out.json> [max pages]'); process.exit(2); }
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), q = console.log; console.log = function () {}; console.warn = function () {};
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), EL = require(path.join(PDFD, 'edit_layer.js')), EX = require(path.join(PDFD, 'explain.js')), IND = require('./explain_indep.js');
var DEPS = { RR: RR, cellsOf: EL.cellsOf };
(async function () {
  var files = fs.readdirSync(DIR).filter(function (f) { return /\.pdf$/i.test(f); }).sort(), rec = {}, T = { files: 0, opened: 0, multi: 0, pagesExamined: 0, figures: 0, explained: 0, noRelation: 0, bySource: {}, byKind: {}, verifiedAgree: 0, disagree: 0, unreadableByPoppler: 0, claimSetMismatchPages: 0, noRelationNotExactlyOneSentence: 0, crashes: 0, notOpened: {}, filesWithAnExplanation: 0, ms: 0 };
  var t0 = Date.now();
  for (var f of files) {
    T.files++; var full = path.join(DIR, f), bytes = new Uint8Array(fs.readFileSync(full)), h = crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 12), o = rec[h] = { pages: 0, figures: 0, explained: 0, none: 0, disagree: 0, unreadable: 0, crash: false };
    try {
      var d = await PO.open(pdfjs, bytes); if (!d.ok) { T.notOpened[d.named] = (T.notOpened[d.named] || 0) + 1; o.notOpened = d.named; continue; }
      T.opened++; if (d.pages > 1) T.multi++; var n = Math.min(d.pages, CAP), words = {};
      for (var p = 1; p <= n; p++) {
        T.pagesExamined++; o.pages++; var R = RR.read(d.items, { page: p }), cl = IND.claimed(R), got = {}, ws = null;
        var val = function (page, cell) { if (page !== p) return null; var m = R.map[cell]; if (!m) return null; if (ws === null) ws = IND.words(full, p) || false; if (!ws) return null; var t = IND.figureAt(ws, m.box); return t == null ? null : IND.parseFig(t, R.style); };
        Object.keys(R.sheet).forEach(function (a) {
          if (R.sheet[a].t !== 'n') return; T.figures++; o.figures++; var ex = EX.explain(DEPS, R, p, a);
          if (!ex.ok) { T.noRelation++; o.none++; if (ex.words !== EX.NONE || ex.terms) T.noRelationNotExactlyOneSentence++; return; }
          T.explained++; o.explained++; T.bySource[ex.source] = (T.bySource[ex.source] || 0) + 1; T.byKind[ex.kind] = (T.byKind[ex.kind] || 0) + 1; got[a] = 1;
          var v = IND.verify(ex, R.style, val);
          if (v.ok) T.verifiedAgree++; else if (/unreadable by poppler/.test(v.why[0])) { T.unreadableByPoppler++; o.unreadable++; } else { T.disagree++; o.disagree++; (o.why = o.why || []).push(p + ':' + a + ':' + v.why.join(';').slice(0, 120)); }
        });
        var want = Object.keys(cl).filter(function (a) { return R.sheet[a] && R.sheet[a].t === 'n'; }).sort(), have = Object.keys(got).sort(); if (JSON.stringify(want) !== JSON.stringify(have)) T.claimSetMismatchPages++;
      }
      if (o.explained) T.filesWithAnExplanation++;
    } catch (e) { T.crashes++; o.crash = String(e && e.message || e).slice(0, 120); }
  }
  T.ms = Date.now() - t0; fs.writeFileSync(OUT, JSON.stringify({ totals: T, files: rec }, null, 1));
  q('§EXC-COUNTS ' + JSON.stringify(T));
  var bad = T.disagree + T.crashes + T.claimSetMismatchPages + T.noRelationNotExactlyOneSentence;
  q('§EXC-VERDICT ' + (!T.figures ? 'INCONCLUSIVE no figures judged' : !T.explained ? 'INCONCLUSIVE no explanation judged' : bad ? 'FAIL' : 'PASS') + ' files=' + T.files + ' figures=' + T.figures + ' explained=' + T.explained + ' noRelation=' + T.noRelation + ' agree=' + T.verifiedAgree + ' disagree=' + T.disagree + ' unreadableByPoppler=' + T.unreadableByPoppler + ' crashes=' + T.crashes);
  process.exit(bad || !T.explained ? 1 : 0);
})().catch(function (e) { q('§EXC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 300)); process.exit(1); });
