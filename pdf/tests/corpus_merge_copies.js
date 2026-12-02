#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of F3 (bim-compiler prompts/PDF_EDITING_BASICS.md F3.4a, case MC10). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: the set is fetched from pdf/tests/corpus_public_manifest.json
//   (pdf/tests/corpus_forms_fetch.js, sha256-checked) into an empty folder outside any code dir; this script only reads it. NEVER an owner file.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break (SHEET_FRONT_DOOR §26.2). On real PDFs: F0 = the file saved through the page after one word edit (so it carries a history); A and B are two copies of F0 saved
//   through the page after ONE DIFFERENT word each; B is merged into A by PdfMerge (the page's engine, merge_copies.js); poppler AND ghostscript read the merged file: its text differs from F0's in exactly A's word and B's word.
// Usage: node pdf/tests/corpus_merge_copies.js <folder of the public set> <out.json> [max pages examined per file = 6] [max files]
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var DIR = process.argv[2], OUT = process.argv[3], CAP = Number(process.argv[4] || 6), MAXF = Number(process.argv[5] || 0);
if (!DIR || !OUT) { console.error('usage: corpus_merge_copies.js <folder> <out.json> [max pages] [max files]'); process.exit(2); }
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc_')), J = JSON.stringify;
var MF = require('./merge_fixture.js'), sleep = MF.sleep, realLog = console.log.bind(console);
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = require(path.join(PDFD, 'pdf_write.js')), PH = require(path.join(PDFD, 'pdf_history.js')), EL = require(path.join(PDFD, 'edit_layer.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js')), PM = require(path.join(PDFD, 'merge_copies.js'));
var ENV = { SH: SH, RR: RR, PH: PH, PW: PW, EL: EL }; console.log = function () {};   // the shipped § lines of the node modules are not printed (counts only); the verdict lines below use realLog
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) { var b = multiset(before), a = multiset(after), removed = [], added = []; Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); }); return { removed: removed.sort(), added: added.sort() }; }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
function popplerText(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 60000 }); return o.status === 0 ? o.stdout : null; }
function gsText(f, p) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 90000 }); return o.status === 0 ? o.stdout : null; }
function pagesOf(f) { var o = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8', timeout: 30000 }); return Number((/Pages:\s+(\d+)/.exec(o.stdout || '') || [])[1]) || 0; }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
// three plain-word targets (a word of 3+ letters that occurs once in its target's text) on the first pages: F0's word, A's word, B's word
async function candidates(D) {
  var out = [], seenText = {};
  for (var p = 1; p <= CAP && out.length < 3; p++) {
    var info = await D.pg.evaluate(function () { return window.PdfPage.state.info ? window.PdfPage.state.info.pages : 0; }); if (p > info) break;
    if (!(await D.onPage(p))) continue; await sleep(300);
    var c = await D.pg.evaluate(function (z) {
      var S = window.PdfPage.state; if (!S.layer || S.layer.page !== z) return [];
      var list = S.layer.targets.list.filter(function (t) { return !t.lock && t.kind !== 'image' && !t.num && t.text; }), res = [];
      list.forEach(function (t) { var ws = t.text.split(/\s+/); for (var k = 0; k < ws.length; k++) if (/^[A-Za-z]{3,}$/.test(ws[k]) && ws.filter(function (x) { return x === ws[k]; }).length === 1) { res.push({ page: z, text: t.text, word: ws[k] }); return; } });
      return res;
    }, p);
    c.forEach(function (x) { var k = x.page + '|' + x.text; if (out.length < 3 && !seenText[k] && !out.some(function (o) { return o.word === x.word; })) { seenText[k] = 1; out.push(x); } });
  }
  return out;
}
async function fork(D, base, cand, newWord) { var n = cand.text.replace(cand.word, newWord), l = await D.edit(cand.page, cand.text, n); if (!l || !/ok=true/.test(l)) return { refused: (/reason=(\S+)/.exec(l || '') || [])[1] || (l ? 'refused' : 'no-answer') }; var dl = await D.download(); if (!dl.bytes || !/historyInFile=true/.test(dl.line || '')) return { refused: 'download' }; return { bytes: dl.bytes }; }
(async function () {
  var files = fs.readdirSync(DIR).filter(function (x) { return /\.pdf$/i.test(x); }).sort().map(function (x) { return path.join(DIR, x); }), seen = {}, uniq = [];
  files.forEach(function (f) { var h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12); if (!seen[h]) { seen[h] = f; uniq.push([h, f]); } }); if (MAXF) uniq = uniq.slice(0, MAXF);
  realLog('§MCC-START files=' + files.length + ' distinct=' + uniq.length + ' cap=' + CAP);
  var D = null, rec = {}, boot = async function () { if (D) await D.close().catch(function () {}); D = await MF.driver({ root: ROOT, tmp: TMP, tag: 'c' }); await D.boot(); };
  if (!MF.puppeteer) { realLog('§MCC-VERDICT INCONCLUSIVE puppeteer missing'); process.exit(1); }
  await boot();
  for (var fi = 0; fi < uniq.length; fi++) {
    var h = uniq[fi][0], f = uniq[fi][1], o = rec[h] = { opened: false, crash: false, outcome: null };
    try {
      var bytes = new Uint8Array(fs.readFileSync(f)), op = await D.open(bytes); if (!op) { o.outcome = 'not-opened'; await boot(); continue; } o.opened = true;
      var enc = await D.pg.evaluate(function () { var L = window.PdfPage.state.layer; return L && L.fileWhy ? L.fileWhy.reason : null; }); if (enc === 'encrypted') { o.outcome = 'protected'; continue; }
      var cs = await candidates(D); if (cs.length < 3) { o.outcome = 'too-few-words'; continue; }
      var F0 = await fork(D, bytes, cs[0], 'Zeta'); if (F0.refused) { o.outcome = 'fork-refused:' + F0.refused; continue; }
      await D.open(F0.bytes); var A = await fork(D, F0.bytes, cs[1], 'Alpha'); if (A.refused) { o.outcome = 'fork-refused:' + A.refused; continue; }
      await D.open(F0.bytes); var B = await fork(D, F0.bytes, cs[2], 'Bravo'); if (B.refused) { o.outcome = 'fork-refused:' + B.refused; continue; }
      o.forked = true;
      var ra = await PO.open(pdfjs, A.bytes), rb = await PO.open(pdfjs, B.bytes), Ai = { bytes: A.bytes, items: ra.items, lines: ra.history }, Bi = { bytes: B.bytes, items: rb.items, lines: rb.history };
      var I = await PM.inspect(ENV, Ai, Bi); if (!I.ok) { o.outcome = 'refused:' + I.named; continue; }
      o.conflicts = I.conflicts.length; if (I.conflicts.length) { o.outcome = 'unexpected-conflict'; continue; }
      var M = await PM.commit(ENV, Ai, Bi, {}); if (!M.ok) { o.outcome = 'commit-refused:' + M.named; continue; }
      var rm = await PO.open(pdfjs, M.bytes), R = await PM.reconcile(ENV, Ai, M, rm.items, 'you'); if (!R.ok) { o.outcome = 'reconcile-refused:' + R.named; continue; }
      var mb = (await PH.save(PW, M.bytes, ra.history.concat(R.lines))).bytes, hv = await SH.verify(ra.history.concat(R.lines)), m2 = await PO.open(pdfjs, mb), ck = await PH.check(SH, RR, m2.history, m2.items);
      var f0f = tmpFile(F0.bytes), fm = tmpFile(mb), np = pagesOf(f0f), want = J({ removed: [cs[1].word, cs[2].word].sort(), added: ['Alpha', 'Bravo'] });
      var fa = tmpFile(A.bytes), fb = tmpFile(B.bytes); o.readers = {}; o.sum = {};
      [['poppler', popplerText], ['gs', gsText]].forEach(function (rd) {
        var rem = [], add = [], ra2 = [], aa = [], rb2 = [], ab = [], bad = false;
        for (var p = 1; p <= Math.min(np, 12); p++) {
          var t0 = rd[1](f0f, p), tm = rd[1](fm, p), ta = rd[1](fa, p), tb = rd[1](fb, p); if (t0 == null || tm == null || ta == null || tb == null) { bad = true; continue; }
          var d = diffToks(toks(t0), toks(tm)), da = diffToks(toks(t0), toks(ta)), db = diffToks(toks(t0), toks(tb)); rem = rem.concat(d.removed); add = add.concat(d.added); ra2 = ra2.concat(da.removed, db.removed); aa = aa.concat(da.added, db.added);
        }
        o.readers[rd[0]] = bad ? 'unreadable' : J({ removed: rem.sort(), added: add.sort() }) === want ? 'agree' : 'DISAGREE';
        // the control: what THIS reader sees of A's own edit plus B's own edit (a reader may space the words around an edited run differently: that is the edit, not the merge)
        o.sum[rd[0]] = bad ? 'unreadable' : J({ removed: rem, added: add }) === J({ removed: ra2.sort(), added: aa.sort() }) ? 'agree' : 'DISAGREE';
      });
      o.history = hv.ok && ck.state === 'ok'; o.outcome = 'merged';
    } catch (e) { o.crash = true; o.crashWhy = String(e && e.message || e).slice(0, 100); try { await boot(); } catch (e2) { /* gone */ } }
    if (D && D.errs.length) { o.crash = true; o.errs = D.errs.length; D.errs.length = 0; }
  }
  if (D) await D.close().catch(function () {});
  fs.writeFileSync(OUT, J(rec));
  var hs = Object.keys(rec), c = { files: hs.length, opened: 0, eligible: 0, forked: 0, merged: 0, agreePoppler: 0, agreeGs: 0, agreeBoth: 0, wordOnlyDisagree: 0, sumAgreeBoth: 0, sumDisagree: 0, unreadable: 0, historyOk: 0, crashes: 0, notMerged: {} };
  hs.forEach(function (h) { var o = rec[h]; if (o.opened) c.opened++; if (o.crash) c.crashes++; if (o.outcome && o.outcome !== 'too-few-words' && o.outcome !== 'not-opened' && o.outcome !== 'protected') c.eligible++; if (o.forked) c.forked++;
    if (o.outcome === 'merged') { c.merged++; if (o.history) c.historyOk++; var r = o.readers; if (r.poppler === 'agree') c.agreePoppler++; if (r.gs === 'agree') c.agreeGs++; if (r.poppler === 'agree' && r.gs === 'agree') c.agreeBoth++; else if (r.poppler === 'DISAGREE' || r.gs === 'DISAGREE') c.wordOnlyDisagree++; else c.unreadable++; var q = o.sum; if (q.poppler === 'agree' && q.gs === 'agree') c.sumAgreeBoth++; else if (q.poppler === 'DISAGREE' || q.gs === 'DISAGREE') c.sumDisagree++; }
    else if (o.outcome) c.notMerged[o.outcome] = (c.notMerged[o.outcome] || 0) + 1; });
  realLog('§MCC-COUNTS ' + J(c));
  var bad = c.crashes + c.sumDisagree + (c.merged - c.historyOk);
  realLog('§MCC-VERDICT ' + (!c.forked ? 'INCONCLUSIVE nothing was forked' : bad ? 'FAIL' : 'PASS') + ' files=' + c.files + ' forked=' + c.forked + ' merged=' + c.merged + ' agreeBoth=' + c.agreeBoth + ' wordOnlyDisagree=' + c.wordOnlyDisagree + ' sumDisagree=' + c.sumDisagree + ' crashes=' + c.crashes);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (x) { /* tmp */ }
  process.exit(bad || !c.forked ? 1 : 0);
})().catch(function (e) { realLog('§MCC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
