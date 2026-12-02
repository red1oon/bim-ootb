#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of F4 (bim-compiler prompts/PDF_EDITING_BASICS.md F4.4, case HS12). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: the set is fetched from pdf/tests/corpus_public_manifest.json
//   (sha256-checked, corpus_forms_fetch.js) into an empty folder outside any code dir; this script only reads it. NEVER an owner file.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break. On real PDFs, three edits saved through the REAL page (a figure of a table when one can be written, then plain words), each captured by Download PDF;
//   the last file opened fresh; the timeline dragged to the earlier steps: is every preview that is SHOWN equal (poppler text, every page) to the file captured at that step, and is every one that is not shown refused by name?
// Usage: node pdf/tests/corpus_history_scrub.js <tree> <folder of the public set> <out.json> [workers = 3] [max pages compared = 12]
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var TREE = process.argv[2], DIR = process.argv[3], OUT = process.argv[4], WORKERS = Number(process.argv[5] || 3), PAGES = Number(process.argv[6] || 12);
if (!TREE || !DIR || !OUT) { console.error('usage: corpus_history_scrub.js <tree> <folder> <out.json> [workers] [pages]'); process.exit(2); }
var Dr = require(path.join(TREE, 'pdf/tests/scrub_driver.js')), sleep = Dr.sleep, J = JSON.stringify;
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hsc_')), seq = 0;
function tmpFile(b) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, b); return f; }
function ptext(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 60000 }); return o.status === 0 ? o.stdout : null; }
function pagesOf(f) { var o = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8', timeout: 30000 }); return Number((/Pages:\s+(\d+)/.exec(o.stdout || '') || [])[1]) || 0; }
function sameText(A, B) { var fa = tmpFile(A), fb = tmpFile(B), np = Math.min(pagesOf(fa), PAGES); if (pagesOf(fa) !== pagesOf(fb)) return { eq: false, why: 'pages' }; for (var p = 1; p <= np; p++) { var x = ptext(fa, p), y = ptext(fb, p); if (x == null || y == null) return { eq: null, why: 'unreadable' }; if (x !== y) return { eq: false, why: 'page' + p }; } return { eq: true }; }
function cls(msg) {   // a refusal sorted into a class WITHOUT any file text (no quote, no digit survives)
  var m = String(msg || ''); if (/cannot be undone here/.test(m)) return 'wall: ' + (/earlier sentence is not kept/.test(m) ? 'a text run edited for the first time (its earlier sentence is not kept, by design)' : /text field/.test(m) ? 'a text field filled over a value' : /earlier print cannot be put back/.test(m) ? 'a figure edited before its print was recorded' : /picture/.test(m) ? 'a picture change that is not a move' : /Organise/.test(m) ? 'Organise' : 'another kind with no inverse');
  if (/does not read as recorded/.test(m)) return 'readback: the preview does not read as recorded'; if (/could not be undone/.test(m)) { var t = /could not be undone \((.*)\)$/.exec(m); var w = t ? t[1].replace(/"[^"]*"/g, '"_"').replace(/\d+(\.\d+)?/g, 'N').slice(0, 60) : ''; return 'inverse: ' + w; }
  return 'other: ' + m.replace(/"[^"]*"/g, '"_"').replace(/\d+/g, 'N').slice(0, 50);
}
async function one(D, f, rec) {
  var bytes = fs.readFileSync(f), b0 = new Uint8Array(bytes), logs = D.logs; await D.load(); var op = await D.open(b0);
  if (!op) { rec.opened = false; var o2 = logs.filter(function (x) { return /^§PDFED-OPEN /.test(x); })[0]; rec.openLine = o2 ? (/named=(\S+)/.exec(o2) || [])[1] || 'refused' : 'timeout'; return; }
  rec.opened = true; rec.pages = Number((/ pages=(\d+)/.exec(op) || [])[1]);
  var caps = [{ entries: 0, bytes: b0 }], used = {}, made = [];
  var find = async function (wantNum) {   // the first target of pages 1..4 that suits: a table figure (its last digit moved) or a plain word of a run / table text
    for (var q = 1; q <= Math.min(rec.pages, 4); q++) {
      await D.scrollTo(q).catch(function () {}); await sleep(300);
      var cand = await D.pg.evaluate(function (z, used, wantNum, cellsOnly) {
        var S = window.PdfPage.state; if (!S.layer || S.layer.page !== z) return null; var L = S.layer.targets.list.filter(function (t) { return !t.lock && t.kind !== 'image' && t.text && !used[t.id]; });
        if (wantNum) { var n = L.filter(function (t) { return t.num && /\d$/.test(t.text); })[0]; if (n) { var m = /^(.*?)(\(?-?[\d][\d.,]*\)?)(\D*)$/.exec(n.text.trim()); if (!m) return null; var core = m[2], d = Number(core.replace(/\D*$/, '').slice(-1)), at = core.search(/\d\D*$/); return { page: z, id: n.id, text: n.text, newText: core.slice(0, at) + String((d + 1) % 10) + core.slice(at + 1), kind: 'number' }; } return null; }
        for (var i = 0; i < L.length; i++) { if (L[i].num) continue; var ws = L[i].text.split(/\s+/), cnt = {}; ws.forEach(function (w) { cnt[w] = (cnt[w] || 0) + 1; }); for (var k = 0; k < ws.length; k++) if (/^[A-Za-z]{3,}$/.test(ws[k]) && cnt[ws[k]] === 1 && (!cellsOnly || L[i].kind === 'cell')) return { page: z, id: L[i].id, text: L[i].text, word: ws[k], newText: L[i].text.replace(ws[k], 'Edited' + String.fromCharCode(97 + (Object.keys(used).length % 20))), kind: L[i].kind === 'cell' ? 'cell-text' : 'run-text' }; }
        return null;
      }, q, used, wantNum, !!process.env.HSC_CELLS_ONLY);
      if (cand) return cand;
    }
    return null;
  };
  for (var e = 0; e < 3; e++) {
    var cand = e === 0 ? await find(true) : null; if (!cand) cand = await find(false); if (!cand) break;
    used[cand.id] = 1; var sel = '.el-layer[data-page="' + cand.page + '"] .el-t[data-id="' + cand.id + '"]'; var l = null;
    try { l = await D.typeOn(sel, cand.newText); } catch (x) { rec.editorNotOpened = (rec.editorNotOpened || 0) + 1; continue; }
    if (!l || !/ ok=true/.test(l)) { rec.refused = (rec.refused || []).concat([cls((/message="([^"]*)"/.exec(l || '') || [, 'refused'])[1] || (/reason=(\S+)/.exec(l || '') || [])[1])]); continue; }
    var dl = await D.download(); if (!dl.bytes) { rec.noDownload = true; continue; } if (!/historyInFile=true/.test(dl.line || '')) rec.historyNotInFile = true; var st = await D.state(), sub = /sub=(\S+)/.exec(l) ? /sub=(\S+)/.exec(l)[1] : 'none';
    caps.push({ entries: st.entries, bytes: dl.bytes, kind: cand.kind, sub: sub !== 'none' }); made.push(cand.kind);
  }
  rec.edits = made.length; rec.kinds = made; if (made.length < 2) return; if (rec.historyNotInFile) return;   // the page said so by name (the file keeps its attachments in a split name tree): there is no history in the saved file to scrub
  var fin = caps[caps.length - 1].bytes; await D.load(); var o3 = await D.open(fin); if (!o3) { rec.reopenFailed = true; return; }
  rec.mode = await D.pg.evaluate(function () { return window.TimelineUI.state().mode; }); if (rec.mode !== 'ok') return;   // the saved file's own history verifies but does not match its own pages (or does not verify): the page lists it and offers NO preview (R4); counted, not scrubbed
  rec.scrubs = [];
  for (var c = caps.length - 2; c >= 0; c--) {   // every captured state before the last one; c = 0 is the file as opened (the step before the first edit)
    var k = c ? caps[c].entries : caps[1].entries - 1, t = await D.tickY(k), r = { step: k, kind: caps[c + 1].kind, sub: !!caps[c + 1].sub };
    if (!t) { r.out = 'no-tick'; rec.scrubs.push(r); continue; }
    var ok = null, v = null; for (var tries = 0; tries < 3 && !ok; tries++) { t = await D.tickY(k) || t; await D.pg.mouse.click(t.x, t.y); ok = await D.settle(k).catch(function () { return null; }); v = await D.view(); if (!ok || v.step !== k) { ok = null; r.retried = (r.retried || 0) + 1; await sleep(500); } }
    if (!ok || v.step !== k) { r.out = 'timeout'; if (process.env.HSC_DEBUG) console.log('DEBUG-TIMEOUT k=' + k + ' view=' + JSON.stringify(v) + ' logs=' + JSON.stringify(D.logs.filter(function (x) { return /§TL-/.test(x); }).slice(-6)) + ' errs=' + JSON.stringify(D.errs.slice(0, 2))); rec.scrubs.push(r); continue; }
    if (v.ok === false) { r.out = 'refused'; r.why = cls(v.none); if (process.env.HSC_DEBUG) console.log('DEBUG-REFUSED ' + v.none); rec.scrubs.push(r); continue; }
    var pb = await D.previewBytes(); var cmp = pb ? sameText(pb, caps[c].bytes) : { eq: null }; r.out = cmp.eq === true ? 'equal' : cmp.eq === false ? 'DISAGREE' : 'unreadable'; if (cmp.eq === false) { r.differ = cmp.why; if (process.env.HSC_DEBUG) { var pn = Number(/\d+/.exec(cmp.why)[0]), A1 = ptext(tmpFile(pb), pn), B1 = ptext(tmpFile(caps[c].bytes), pn); fs.writeFileSync(process.env.HSC_DEBUG + '_preview.txt', A1); fs.writeFileSync(process.env.HSC_DEBUG + '_captured.txt', B1); fs.writeFileSync(process.env.HSC_DEBUG + '_preview.pdf', pb); fs.writeFileSync(process.env.HSC_DEBUG + '_captured.pdf', caps[c].bytes); fs.writeFileSync(process.env.HSC_DEBUG + '_final.pdf', fin); } } rec.scrubs.push(r);
  }
  var errs = D.errs.filter(function (x) { return !/serviceWorker|ERR_/.test(x); }); if (errs.length) rec.crash = true;
}
(async function () {
  var files = fs.readdirSync(DIR).filter(function (x) { return /\.pdf$/i.test(x); }).sort().map(function (x) { return path.join(DIR, x); }).filter(function (x) { return !process.env.HSC_ONLY || crypto.createHash('sha1').update(fs.readFileSync(x)).digest('hex').slice(0, 12) === process.env.HSC_ONLY; }).filter(function (x, i) { return !process.env.HSC_EVERY || i % Number(process.env.HSC_EVERY) === 0; }), rec = {}, next = 0;
  console.log('§HSC-START files=' + files.length + ' workers=' + WORKERS);
  async function worker() {
    var D = await Dr.start({ root: TREE, width: 1400, height: 900 });
    try {
      while (next < files.length) {
        var f = files[next++], h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12), r = rec[h] = rec[h] || { opened: false };
        try { D.errs.length = 0; await Promise.race([one(D, f, r), new Promise(function (_, rj) { setTimeout(function () { rj(new Error('file timeout')); }, 240000); })]); } catch (e) { r.crash = true; r.crashWhy = String(e && e.message || e).slice(0, 80); if (/timeout/.test(r.crashWhy)) { try { await D.pg.reload(); } catch (x) { /* gone */ } } }
      }
    } finally { await D.close(); }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
  fs.writeFileSync(OUT, J(rec));
  var hs = Object.keys(rec), c = { files: hs.length, historyNotInFile: 0, retried: 0, opened: 0, notOpened: 0, edits0: 0, edits1: 0, edits2: 0, edits3: 0, scrubbed: 0, equal: 0, refused: 0, disagree: 0, timeout: 0, unreadable: 0, crashes: 0, filesWithPreview: 0 }, kinds = {}, refused = {}, editRefused = {}, subs = { n: 0, equal: 0, refused: 0, disagree: 0 };
  hs.forEach(function (h) {
    var r = rec[h]; if (r.crash) c.crashes++; if (!r.opened) { c.notOpened++; return; } c.opened++; if (r.historyNotInFile) c.historyNotInFile++; if (r.mode && r.mode !== 'ok') c['mode_' + r.mode] = (c['mode_' + r.mode] || 0) + 1; c['edits' + (r.edits || 0)] = (c['edits' + (r.edits || 0)] || 0) + 1; (r.refused || []).forEach(function (w) { editRefused[w] = (editRefused[w] || 0) + 1; });
    var any = false; (r.scrubs || []).forEach(function (s) {
      c.scrubbed++; if (s.retried) c.retried++; var k = kinds[s.kind] = kinds[s.kind] || { tried: 0, equal: 0, refused: 0, disagree: 0, other: 0 }; k.tried++;
      if (s.sub) { subs.n++; if (s.out === 'equal') subs.equal++; else if (s.out === 'refused') subs.refused++; else if (s.out === 'DISAGREE') subs.disagree++; }
      if (s.out === 'equal') { c.equal++; k.equal++; any = true; } else if (s.out === 'refused') { c.refused++; k.refused++; refused[s.why] = (refused[s.why] || 0) + 1; } else if (s.out === 'DISAGREE') { c.disagree++; k.disagree++; } else { if (s.out === 'timeout') c.timeout++; else c.unreadable++; k.other++; }
    }); if (any) c.filesWithPreview++;
  });
  console.log('§HSC-COUNTS ' + J(c)); console.log('§HSC-KINDS ' + J(kinds)); console.log('§HSC-SUBSTITUTED-FONT ' + J(subs)); console.log('§HSC-REFUSED-BY-NAME ' + J(refused)); console.log('§HSC-EDIT-REFUSED ' + J(editRefused));
  var bad = c.crashes + c.disagree + c.timeout;
  console.log('§HSC-VERDICT ' + (!c.opened || !c.scrubbed ? 'INCONCLUSIVE nothing was scrubbed' : bad ? 'FAIL' : 'PASS') + ' files=' + c.files + ' scrubbed=' + c.scrubbed + ' equal=' + c.equal + ' refused=' + c.refused + ' disagree=' + c.disagree + ' crashes=' + c.crashes);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (x) { /* tmp */ }
  process.exit(bad || !c.opened || !c.scrubbed ? 1 : 0);
})().catch(function (e) { console.log('§HSC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
