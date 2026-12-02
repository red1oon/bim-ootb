#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-REDACT (bim-compiler prompts/PDF_EDITING_BASICS.md F1: real redaction). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: "editing out a word (DEL, a blank, a replacement) redacts it" - it does not: DEL is refused, and a replacement leaves the old text in the history the saved file carries (F1.1).
//   Does Redact take the text out of EVERYWHERE in the file, leave the rest where it was, refuse by name what it cannot do, and reset the history and undo of the page?
// Cases (verdict `§RDX-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§RDX-VERDICT`):
//   RD1 DELETION LEAKS  the F1.1 experiment through the real page: DEL refused; a replacement leaves the old text in the history stream; the raw scan can see a leak (positive control) and sees none where there is none   -> "editing out a word redacts it"
//   RD2 GONE EVERYWHERE the word in every place a copy can sit: after Redact the raw scan (inflating every stream) and poppler / ghostscript / pdfminer / pdfdetach / pdfinfo find it nowhere; the same scan finds it in the input and in a file merely edited
//   RD3 NOTHING MOVED   objects byte-identical outside the ones that held the word; the other page's pixels; the text elsewhere = exactly the removed words                                                   -> "redaction disturbs the rest"
//   RD4 SPANS AND PARTS an occurrence over two runs, the middle of a run, half a run: removed, every kept word within 0.01 pt                                                                              -> "only the first run" / "the line shifts"
//   RD5 REFUSALS        each named reason on a made file, bytes = the input; one good + one bad target = whole refusal                                                                                     -> "silently half-redacted"
//   RD6 CLEAN COPY      no object stream, no unreferenced object, no revision, no /ID, no history file; opens in poppler, ghostscript and pdf.js with the same page count                                     -> "orphans and old revisions survive the rewrite"
//   RD7 PAGE            real Chromium, real mouse and keys: text + dragged box; counts shown; Redact; undo gone, history a new chain of ONE cell with no needle; download read by the readers; editing goes on     -> "the page keeps the unredacted copy"
// Independent readers: redact_kit.js (raw byte scan that inflates every stream, poppler, ghostscript, pdfminer, pdfdetach, pdfinfo), the repo's pdf.js; a real headless Chromium on pdf/index.html. VACUOUS (INCONCLUSIVE) when a reader is missing.
// Command: node pdf/tests/witness_redact.js   (RDX_MUTANTS=1 adds the mutant sweep: each mutant must turn its named case FAIL; a crash is not a kill)
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var K = require('./redact_kit.js'), ROOT = K.ROOT, FX = require('./redact_fixture.js'), PF = require('./pages_fixture.js');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var RESOFF = { file: 'redact.js', from: '/*MUT-RESIDUE*/ rs.found.length', to: 'false' };
var MUTANTS = {
  'history-kept': { kills: 'RD2', edits: [{ file: 'redact.js', from: 'var keepH = !!opts.keepHistory; /*MUT-HISTORY*/', to: 'var keepH = true;' }] },
  'box-only': { kills: 'RD2', edits: [{ file: 'redact.js', from: '/*MUT-BOXONLY*/ ov[st.obj.num]', to: 'if (false) ov[st.obj.num]' }, RESOFF] },
  'first-run-only': { kills: 'RD4', edits: [{ file: 'redact.js', from: '/*MUT-FIRSTRUN*/', to: '.filter(function (c) { return c.ri === chars[at].ri; })' }, RESOFF] },
  'kern-ignored': { kills: 'RD4', edits: [{ file: 'redact.js', from: 'pend += g.num /*MUT-KERN*/;', to: 'pend += 0;' }] },
  'orphans-kept': { kills: 'RD6', edits: [{ file: 'redact.js', from: '/*MUT-ORPHANS*/', to: "Object.keys(F.xref).forEach(function (k) { var x = F.xref[k]; if (!nodes[k] && x.use && x.type === 1 && Number(k) > 0) { var o = F.obj(Number(k)); if (o) nodes[k] = { val: o.val, changed: false, o: o, data: null }; } });" }, RESOFF] },
  'meta-kept': { kills: 'RD2', edits: [{ file: 'redact.js', from: '/*MUT-META*/', to: 'needles = [];' }, RESOFF] },
  'undo-kept': { kills: 'RD7', edits: [{ file: 'index.html', from: "var held = (S.snap && S.snap['_door_redact']) || {}, name = S.name,", to: "window.__u = S.undo; var held = (S.snap && S.snap['_door_redact']) || {}, name = S.name," }, { file: 'index.html', from: '/*MUT-UNDO*/', to: 'S.undo = window.__u; undoButtons();' }] },
  'genesis-keeps-page': { kills: 'RD7', edits: [{ file: 'index.html', from: "var held = (S.snap && S.snap['_door_redact']) || {}, name = S.name,", to: "window.__s = S.snap; var held = (S.snap && S.snap['_door_redact']) || {}, name = S.name," }, { file: 'index.html', from: "SheetHistory.record([], null, { '_door_redact': cells }, 'you')", to: "SheetHistory.record([], null, Object.assign({}, window.__s, { '_door_redact': cells }), 'you')" }] }
};
var ORDER = ['RD1', 'RD2', 'RD3', 'RD4', 'RD5', 'RD6', 'RD7'], H = K.harness('RDX', ORDER, MUTANTS), check = H.check, J = H.J, CAP = [];
var D = H.mutantDir(), RX = require(path.join(D, 'redact.js')), AU = require(path.join(D, 'audit.js')), PW = require(path.join(D, 'pdf_write.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js'));
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
console.log = function (s) { CAP.push(String(s)); };   // the shipped § lines of the node modules are kept in CAP and counted at the end, not mixed into the verdict lines
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null, gs: cp.spawnSync('gs', ['--version']).status === 0, miner: cp.spawnSync('python3', ['-c', 'import pdfminer'], { cwd: K.EMPTY }).status === 0 };
var SECRET = FX.SECRET, sha = K.sha, tf = K.tmpFile;
function places(bytes, w) { var e = K.everywhere(bytes, w); return e.raw.concat(e.readers); }
function nowhere(bytes) { return [SECRET, SECRET.toLowerCase(), SECRET.toUpperCase()].every(function (w) { var e = K.everywhere(bytes, w); return !e.raw.length && !e.readers.length; }); }
function words(bytes, p) { var o = cp.spawnSync('pdftotext', ['-bbox', '-f', String(p), '-l', String(p), tf(bytes), '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }), out = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m; while ((m = re.exec(o.stdout || ''))) out.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], s: m[5] }); return out; }
function shifts(a, b) { var A = {}, mx = 0, n = 0; a.forEach(function (w) { A[w.s + '@' + Math.round(w.y0)] = w; }); b.forEach(function (w) { var o = A[w.s + '@' + Math.round(w.y0)]; if (o) { n++; mx = Math.max(mx, Math.abs(o.x0 - w.x0), Math.abs(o.x1 - w.x1), Math.abs(o.y0 - w.y0)); } }); return { n: n, max: mx }; }
function pagesOf(b) {   // the page objects in page order and the content stream numbers of each (read from the raw objects; the witness's own scan)
  var o = K.objScan(b), tree = Object.keys(o).filter(function (n) { return /\/Type\s*\/Pages\b/.test(o[n]); })[0], kids = (/\/Kids\s*\[([^\]]*)\]/.exec(o[tree]) || [, ''])[1].match(/\d+(?= 0 R)/g) || [];
  return { objs: o, tree: tree, pages: kids.map(function (n) { var m = /\/Contents\s*(\[[^\]]*\]|\d+ 0 R)/.exec(o[n]) || [, '']; return { n: n, contents: m[1].match(/\d+(?= 0 R)/g) || [] }; }) };
}
async function mkInput(o) { var k = await FX.kitchen(Object.assign({ js: 1, ocg: 1, labels: 1, thumb: 1, id: 1, noAttach: 1 }, o || {})); var b = await FX.history(k.bytes); return { k: k, bytes: o && o.objstm ? b : FX.incremental(b, [{ num: k.meta.infoNum, body: '<< /Title (Plain note) /Producer (other tool) >>' }]) }; }

async function main() {
  if (!HAVE.poppler || !HAVE.gs) { ORDER.forEach(function (c) { H.inconclusive(c, 'poppler or ghostscript is missing: nothing was judged'); }); return H.finish(); }
  // ── RD2 (first: the engine's decisive claim, and its fixtures are reused) ──
  var A = null, B = null, EDITED = null;
  await H.guard('RD2', async function () {
    A = await mkInput(); B = await mkInput({ objstm: 1 });
    var inA = K.everywhere(A.bytes, SECRET), inB = K.everywhere(B.bytes, SECRET);
    check('RD2', 'positive-control', 'the raw scan finds the word in the input in several places (drawn text of both pages, the history stream, the file\'s own strings): ' + inA.raw.length + ' places, readers ' + J(inA.readers), inA.raw.some(function (x) { return /drawn text/.test(x); }) && inA.raw.some(function (x) { return /inflated/.test(x); }) && inA.raw.some(function (x) { return /^file:/.test(x); }) && inA.readers.indexOf('pdfdetach:_door_history.jsonl') >= 0 && inA.readers.indexOf('poppler') >= 0, inA);
    check('RD2', 'negative-control', 'the same scan finds a string that is not in the file nowhere (so "nowhere" can be said)', K.everywhere(A.bytes, 'Quokkaz Frobnitz').raw.length === 0 && K.everywhere(A.bytes, 'Quokkaz Frobnitz').readers.length === 0, null);
    // the file merely EDITED (the page's replacement of the title line, then its history): the word is still all over it
    var runs = await PW.listRuns(B.k.bytes, 1), r0 = runs[0], ed = await PW.rewriteText(B.k.bytes, [{ page: 1, box: [r0.x0 - 1, r0.y - 1, r0.x1 + 1, r0.y + 1], oldText: r0.text, newText: 'Letter about the client Industries contract', align: 'left' }], { substitute: true });
    EDITED = ed.ok ? await FX.history(ed.bytes) : null; var eP = EDITED ? K.everywhere(EDITED, SECRET) : null;
    check('RD2', 'edited-only-leaks', 'a file only EDITED (the title line replaced, history embedded): the same scan still finds the word in ' + (eP ? eP.raw.length : '?') + ' places (Info, XMP, bookmark, history, page 2)', !!eP && eP.raw.length >= 3 && eP.raw.some(function (x) { return /^file:/.test(x); }) && eP.readers.indexOf('pdfdetach:_door_history.jsonl') >= 0, eP);
    for (var v of [['classic + incremental revision + history', A], ['object streams + history', B]]) {
      var r = await RX.redact(v[1].bytes, [{ text: SECRET }]);
      check('RD2', 'ok-' + v[0].slice(0, 6), 'Redact "' + SECRET + '" everywhere (' + v[0] + '): ok, 3 items on pages 1 and 2', r.ok && r.items === 3 && r.pages.join() === '1,2', { ok: r.ok, items: r.items, refused: r.refused });
      if (!r.ok) continue;
      check('RD2', 'nowhere-' + v[0].slice(0, 6), 'the raw scan (every stream inflated; raw, UTF-16, hex, drawn text) AND poppler, ghostscript, pdfminer, pdfdetach, pdfinfo find "' + SECRET + '" (any case) NOWHERE in the redacted file', nowhere(r.bytes), { still: places(r.bytes, SECRET) });
      var nothing = K.diffToks(K.toks(K.popplerText(tf(v[1].bytes))), K.toks(K.popplerText(tf(r.bytes))));
      check('RD2', 'text-kept-' + v[0].slice(0, 6), 'every other word still reads back: the only words gone are pieces of the secret (' + J(nothing.removed) + '), none added', nothing.removed.length >= 3 && nothing.removed.every(function (t) { return SECRET.toLowerCase().indexOf(t.toLowerCase().replace(/[^a-z]/g, '')) >= 0 || t.toLowerCase().indexOf(SECRET.toLowerCase()) >= 0; }) && !nothing.added.length, nothing);
    }
    // a rectangle over the word (the user's selection): the copies outside the page content go; the word elsewhere on the pages stays (it was not asked for)
    var w = words(A.k.bytes, 1).filter(function (x) { return x.s === SECRET; })[0], rr = await RX.redact(A.bytes, [{ page: 1, box: [w.x0, w.y0, w.x1, w.y1] }]);
    check('RD2', 'rect-ok', 'a rectangle drawn over the word on page 1: ok, 1 item', rr.ok && rr.items === 1, { ok: rr.ok, refused: rr.refused });
    if (rr.ok) {
      var left = K.everywhere(rr.bytes, SECRET), cont = pagesOf(rr.bytes).pages.reduce(function (a, p) { return a.concat(p.contents); }, []), inContent = function (x) { var m = /^stream (\d+) /.exec(x); return !!m && cont.indexOf(m[1]) >= 0; };
      check('RD2', 'rect-outside-content', 'no copy outside the page content is left: every place the raw scan still finds the word is a page content stream (the occurrences that were not selected): ' + J(left.raw), left.raw.length > 0 && left.raw.every(inContent), { left: left, cont: cont });
    }
  });
  // ── RD3 nothing else moved ──
  await H.guard('RD3', async function () {
    var k = await FX.kitchen({ noAttach: 1 }), r = await RX.redact(k.bytes, [{ text: SECRET, pages: [1] }]); check('RD3', 'ok', 'Redact "' + SECRET + '" on page 1 of the plain kitchen file: ok', r.ok, r.refused); if (!r.ok) return;
    var oi = K.objScan(k.bytes), oo = K.objScan(r.bytes), changed = [], same = [], gone = [], PI = pagesOf(k.bytes);
    Object.keys(oi).forEach(function (n) { if (!(n in oo)) gone.push(n); else if (oi[n] === oo[n]) same.push(n); else changed.push(n); });
    var fonts = Object.keys(oi).filter(function (n) { return /\/Type\s*\/Font\b/.test(oi[n]); }), p2 = PI.pages[1], c1 = PI.pages[0].contents, c2 = p2.contents;
    check('RD3', 'untouched', 'the fonts (' + fonts.join(',') + '), the page tree (' + PI.tree + ') and page 2 (object ' + p2.n + ') are byte-for-byte the input\'s objects of the same number', fonts.concat([PI.tree, p2.n]).every(function (n) { return same.indexOf(n) >= 0; }) && fonts.length > 0, { changed: changed, same: same });
    check('RD3', 'page2-content', 'page 2\'s content stream (object ' + c2.join(',') + ') is byte-identical to the input\'s', c2.length > 0 && c2.every(function (n) { return same.indexOf(n) >= 0; }), { c2: c2, same: same });
    check('RD3', 'changed-set', 'the objects that changed are only page 1\'s content (' + c1.join(',') + ') and those that held the word or must change with it (the page object for its annotations, the catalog for the dropped metadata, the info, a bookmark): ' + changed.join(','), changed.length >= 1 && changed.length <= 7 && c1.every(function (n) { return changed.indexOf(n) >= 0; }), { changed: changed, gone: gone });
    // pixels: page 2 identical; page 1 differs only inside the removed words' boxes
    var f0 = tf(k.bytes), f1 = tf(r.bytes), r2a = K.raster(f0, 2, 80), r2b = K.raster(f1, 2, 80); check('RD3', 'page2-pixels', 'page 2 renders pixel-identical (poppler 80 dpi)', !!r2a && !!r2b && Buffer.compare(r2a, r2b) === 0, null);
    var pa = K.raster(f0, 1, 80), pb = K.raster(f1, 1, 80), wd = words(k.bytes, 1).filter(function (x) { return /zor|blat|Zorblat/i.test(x.s); });
    // find the pixels that differ and test they lie in a removed word's box (the kept words' boxes are not touched)
    var hdr = function (b) { var m = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(b.slice(0, 40).toString('latin1')); return { w: +m[1], h: +m[2], off: m[0].length }; }, ha = hdr(pa), outside = 0, diff = 0, k80 = 80 / 72;
    for (var y = 0; y < ha.h; y++) for (var x = 0; x < ha.w; x++) { var i = ha.off + y * ha.w + x; if (pa[i] !== pb[i]) { diff++; var px = x / k80, py = y / k80; if (!wd.concat([{ x0: 400, y0: 842 - 720, x1: 420, y1: 842 - 700 }]).some(function (b) { return px >= b.x0 - 2 && px <= b.x1 + 2 && py >= b.y0 - 2 && py <= b.y1 + 2; })) outside++; } }
    check('RD3', 'page1-pixels', 'page 1: ' + diff + ' pixels differ, ' + outside + ' of them outside the removed words\' boxes and the removed comment\'s icon (must be 0, and some must differ)', diff > 0 && outside === 0, { diff: diff, outside: outside, words: wd.length });
  });
  // ── RD4 spans and parts ──
  await H.guard('RD4', async function () {
    var k = await FX.kitchen({ noAttach: 1 }), r = await RX.redact(k.bytes, [{ text: SECRET, pages: [1] }]); check('RD4', 'span-ok', 'the word split over two text operators ("Zor" + "blat") and once whole on page 1: ok, 2 items', r.ok && r.items === 2, { ok: r.ok, items: r.items, refused: r.refused }); if (!r.ok) return;
    var t0 = K.popplerText(tf(k.bytes), 1), t1 = K.popplerText(tf(r.bytes), 1), L = function (t) { return t.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); };
    check('RD4', 'span-line', 'the split occurrence is gone from BOTH operators: the line now reads "Quasar plan: to lead the work" (poppler) and nothing of the word is left on page 1', L(t1).indexOf('Quasar plan: to lead the work') >= 0 || K.toks(t1).join(' ').indexOf('Quasar plan: to lead the work') >= 0, L(t1));
    var s = shifts(words(k.bytes, 1), words(r.bytes, 1)); check('RD4', 'span-kept-in-place', 'every kept word of page 1 stays where it was: ' + s.n + ' words compared, largest shift ' + s.max.toFixed(4) + ' pt (< 0.01)', s.n >= 12 && s.max < 0.01, s);
    // part of a run (the ledger's subset font): "cash" out of "Petty cash" and "Cash at bank" (case ignored)
    var led = await PF.ledger(), r2 = await RX.redact(led, [{ text: 'cash', pages: [1] }]), d2 = r2.ok ? K.diffToks(K.toks(K.popplerText(tf(led), 1)), K.toks(K.popplerText(tf(r2.bytes), 1))) : null;
    check('RD4', 'part-of-run', 'only the word "cash" goes out of "Petty cash" and "Cash at bank" (a subset font): ' + J(d2 && d2.removed), !!d2 && J(d2) === J({ removed: ['Cash', 'cash'], added: [] }), d2);
    var s2 = r2.ok ? shifts(words(led, 1), words(r2.bytes, 1)) : { n: 0, max: 99 }; check('RD4', 'part-kept-in-place', 'the rest of those two lines stays in place: ' + s2.n + ' words, largest shift ' + s2.max.toFixed(4) + ' pt', s2.n >= 25 && s2.max < 0.01, s2);
    // half a run by a rectangle: "bank" out of "Cash at bank"
    var wb = words(led, 1).filter(function (x) { return x.s === 'bank'; })[0], r3 = await RX.redact(led, [{ page: 1, box: [wb.x0, wb.y0, wb.x1, wb.y1] }]), d3 = r3.ok ? K.diffToks(K.toks(K.popplerText(tf(led), 1)), K.toks(K.popplerText(tf(r3.bytes), 1))) : null;
    check('RD4', 'half-run-rect', 'a rectangle over "bank" removes "bank" and nothing else from "Cash at bank": ' + J(d3), !!d3 && J(d3) === J({ removed: ['bank'], added: [] }), d3);
    var s3 = r3.ok ? shifts(words(led, 1), words(r3.bytes, 1)) : { n: 0, max: 99 }; check('RD4', 'half-kept-in-place', '"Cash" and "at" stay in place: ' + s3.n + ' words, largest shift ' + s3.max.toFixed(4), s3.n >= 25 && s3.max < 0.01, s3);
    // all three raster pages of the ledger other than page 1 are identical for a page-1 target
    var a2 = K.raster(tf(led), 2, 60), b2 = r2.ok ? K.raster(tf(r2.bytes), 2, 60) : null; check('RD4', 'other-page', 'a target on page 1 leaves page 2 pixel-identical', !!a2 && !!b2 && Buffer.compare(a2, b2) === 0, null);
  });
  // ── RD5 refusals ──
  await H.guard('RD5', async function () {
    var refuse = async function (name, bytes, targets, reason, opts) { var r = await RX.redact(bytes, targets, opts); check('RD5', name, name + ': refused "' + reason + '", ok=false, the bytes are the input\'s (sha256 equal), a message is given', !r.ok && r.refused.some(function (x) { return x.reason === reason && x.message; }) && sha(r.bytes) === sha(bytes), { ok: r.ok, refused: r.refused.map(function (x) { return x.reason; }) }); return r; };
    var rot = await FX.rotatedText(); await refuse('rotated-text', rot, [{ page: 1, box: [285, 300, 330, 460] }], 'rotated-text');
    await refuse('unreadable-text', await FX.unreadable(), [{ page: 1, box: [50, 130, 300, 150] }], 'unreadable-text');
    await refuse('form-field-under-box', await FX.widgetFile(), [{ page: 1, box: [190, 130, 360, 160] }], 'form-field-under-box');
    await refuse('form-field-text', await FX.widgetFile(), [{ text: SECRET }], 'form-field-under-box');
    var pic = await FX.pictured(); await refuse('picture-under-box', pic, [{ page: 1, box: [60, 190, 200, 210] }], 'picture-under-box');
    var pa = await RX.redact(pic, [{ page: 1, box: [60, 190, 200, 210] }], { allowPictures: true }); check('RD5', 'picture-allowed', 'with allowPictures the text goes and the picture stays, said as notReached "picture-under-box" (text only)', pa.ok && pa.notReached.some(function (n) { return n.reason === 'picture-under-box'; }) && K.popplerText(tf(pa.bytes)).indexOf('over a picture') < 0 && K.everywhere(pa.bytes, 'over a picture').readers.length === 0, { ok: pa.ok, nr: pa.notReached });
    var k = await FX.kitchen({}); await refuse('attachment-holds-it', k.bytes, [{ text: SECRET }], 'still-in-file');
    await refuse('form-xobject-text', await FX.formText(), [{ text: SECRET }], 'still-in-file');
    var led = await PF.ledger(); await refuse('rotated-page', await PF.turned(led, 2), [{ page: 2, box: [50, 100, 500, 200] }], 'rotated-page'); await refuse('shared-content', await PF.shared(led, 1, 2), [{ page: 2, box: [50, 100, 500, 200] }], 'shared-content');
    await refuse('no-text-found-box', led, [{ page: 1, box: [500, 500, 520, 520] }], 'no-text-found'); await refuse('no-text-found-text', led, [{ text: 'Quokka' }], 'no-text-found');
    await refuse('bad-target-empty', led, [{ text: '   ' }], 'bad-target'); await refuse('bad-target-box', led, [{ page: 1, box: [100, 100, 50, 50] }], 'bad-target'); await refuse('no-such-page', led, [{ page: 9, box: [1, 1, 5, 5] }], 'no-such-page');
    var good = await RX.redact(led, [{ text: 'Petty cash' }, { page: 9, box: [1, 1, 5, 5] }]); check('RD5', 'all-or-nothing', 'one good target (a word that exists) + one refused target (page 9) in one call: the whole call is refused, nothing written, bytes = the input', !good.ok && sha(good.bytes) === sha(led) && good.refused.some(function (x) { return x.reason === 'no-such-page'; }), good.refused);
    var enc = await RX.redact(new Uint8Array(Buffer.from('not a pdf at all')), [{ text: 'x' }]); check('RD5', 'not-a-pdf', 'bytes that are not a PDF: refused by name, no crash', !enc.ok && !!enc.refused[0].reason, enc.refused);
  });
  // ── RD6 the clean copy ──
  await H.guard('RD6', async function () {
    for (var v of [['classic + incremental', A], ['object streams', B]]) {
      var bytes = v[1].bytes, before = await AU.scan(bytes), r = await RX.redact(bytes, [{ text: SECRET }]); if (!r.ok) { check('RD6', 'ok', 'redacted', false, r.refused); continue; }
      var after = await AU.scan(r.bytes), c = function (k) { return AU.item(after, k).count; }, bc = function (k) { return AU.item(before, k).count; };
      check('RD6', 'before-' + v[0].slice(0, 5), 'the input had what the copy must lose (' + v[0] + '): revisions ' + bc('revisions') + ', object streams ' + bc('objstreams') + ', unreferenced ' + bc('unreferenced') + ', /ID ' + bc('id') + ', history file', (bc('revisions') > 0 || bc('objstreams') > 0) && bc('unreferenced') > 0 && bc('id') > 0 && AU.item(before, 'embedded').detail.files.some(function (f) { return f.history; }), before.items.map(function (i) { return i.kind + '=' + i.count; }));
      check('RD6', 'after-' + v[0].slice(0, 5), 'the copy: 0 revisions, 0 object streams, 0 unreferenced, no /ID, no embedded history, no trailing bytes', c('revisions') === 0 && c('objstreams') === 0 && c('unreferenced') === 0 && c('id') === 0 && !AU.item(after, 'embedded').detail.files.some(function (f) { return f.history; }) && c('trailing') === 0, after.items.map(function (i) { return i.kind + '=' + i.count; }));
      var f = tf(r.bytes), det = K.pdfdetachList(f), info = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8' }).stdout || '', gs = cp.spawnSync('gs', ['-q', '-dNODISPLAY', '-dNOSAFER', '-c', '(' + f + ') (r) file runpdfbegin pdfpagecount = quit'], { encoding: 'utf8' }).stdout || '';
      var doc = await pdfjs.getDocument({ data: new Uint8Array(r.bytes), disableFontFace: true }).promise, np = doc.numPages; await doc.destroy();
      check('RD6', 'opens-' + v[0].slice(0, 5), 'poppler (pdfinfo), ghostscript and pdf.js open the copy with the input\'s 2 pages; pdfdetach lists no history file', /Pages:\s+2/.test(info) && gs.trim() === '2' && np === 2 && det.indexOf('_door_history') < 0, { info: info.match(/Pages:.*/), gs: gs.trim(), np: np, det: det });
      check('RD6', 'header-' + v[0].slice(0, 5), 'the copy begins %PDF-1., ends %%EOF, one cross-reference (one startxref)', /^%PDF-1\.\d/.test(Buffer.from(r.bytes.subarray(0, 8)).toString('latin1')) && Buffer.from(r.bytes.subarray(r.bytes.length - 6)).toString('latin1').indexOf('%%EOF') >= 0 && (Buffer.from(r.bytes).toString('latin1').match(/startxref/g) || []).length === 1, null);
    }
  });
  // ── the page: RD1 and RD7 ──
  var P = null;
  if (HAVE.poppler) P = await K.launch(D);
  await H.guard('RD1', async function () {
    var k = await FX.kitchen({ noAttach: 1 });
    check('RD1', 'positive-control', 'the raw scan finds a known string ("' + SECRET + '") in a file that holds it, in drawn text and in the file\'s own strings', K.rawFinds(k.bytes, SECRET).some(function (x) { return /drawn text/.test(x); }) && K.rawFinds(k.bytes, SECRET).some(function (x) { return /^file:/.test(x); }), K.rawFinds(k.bytes, SECRET));
    check('RD1', 'negative-control', 'it finds a string that is not there nowhere', K.rawFinds(k.bytes, 'Quokkaz Frobnitz').length === 0, null);
    if (!P) return H.inconclusive('RD1', 'puppeteer is missing: only the controls were judged');
    var led = await PF.ledger(); await P.open(led); var sel = await P.targetSel(1, 'Petty cash'); check('RD1', 'target', 'the page offers "Petty cash" (cell B5) as an editable target', !!sel, sel); if (!sel) return;
    var before = await P.bytesOf('bytes'), del = await P.typeOn(sel, ''), after = await P.bytesOf('bytes');
    check('RD1', 'del-refused', 'Delete + Enter in the cell editor is REFUSED by name (reason=empty-text) and the file is unchanged (sha256 equal): deleting a word is not possible, so DEL cannot redact', /ok=false reason=empty-text/.test(del || '') && sha(before) === sha(after), del);
    var ed = await P.typeOn(sel, 'Cash box'); check('RD1', 'replace-ok', 'typing "Cash box" over it is accepted (ok=true): this is the only way to remove a word in the editor', /ok=true/.test(ed || ''), ed);
    var dl = await P.download(); check('RD1', 'download', 'Download PDF hands over the edited file with the history inside it (historyInFile=true)', !!dl.bytes && /historyInFile=true/.test(dl.line || ''), dl.line); if (!dl.bytes) return;
    var inO = K.everywhere(led, 'Petty cash'), inE = K.everywhere(dl.bytes, 'Petty cash');
    check('RD1', 'original', 'the ORIGINAL file: the text readers see "Petty cash" (poppler, ghostscript, pdfminer); the raw scan finds none (the font subset stores glyph numbers, not letters)', ['poppler', 'ghostscript', 'pdfminer'].every(function (r) { return inO.readers.indexOf(r) >= 0; }) && inO.raw.length === 0, inO);
    check('RD1', 'edited-page-clean', 'the EDITED file: no text reader sees "Petty cash" any more (poppler, ghostscript, pdfminer) - the content stream really was rewritten', ['poppler', 'ghostscript', 'pdfminer'].every(function (r) { return inE.readers.indexOf(r) < 0; }), inE);
    check('RD1', 'edited-history-leaks', 'the EDITED file still holds "Petty cash": the raw scan finds it inside an inflated stream and pdfdetach finds it in _door_history.jsonl', inE.raw.some(function (x) { return /inflated/.test(x); }) && inE.readers.indexOf('pdfdetach:_door_history.jsonl') >= 0, inE);
    var hist = K.pdfdetachAll(tf(dl.bytes)).filter(function (d) { return d.name === '_door_history.jsonl'; })[0], txt = hist ? hist.bytes.toString('utf8') : '', cells = ['Cash at bank', 'Receivables', 'Stock'].filter(function (c) { return txt.indexOf(c) >= 0; });
    check('RD1', 'history-is-a-copy', 'the history is a second copy of the WHOLE page, not only of the edit: its genesis holds the other cells as first read (' + cells.join(', ') + ')', cells.length >= 2, cells);
    // a text run (not a table cell): ONE edit leaves the original out of the history (before is empty), but edit + undo + edit puts it in (the undo entry carries it back)
    var pro = await PF.prose(); await P.open(pro); var T1 = 'The committee met early and agreed the plan.', rs = await P.targetSel(1, T1), r1 = rs ? await P.typeOn(rs, 'The committee met late and agreed the plan.') : null, d1 = await P.download();
    var hist1 = function (b) { var h = K.pdfdetachAll(tf(b)).filter(function (d) { return d.name === '_door_history.jsonl'; })[0]; return h ? h.bytes.toString('utf8') : ''; };
    check('RD1', 'one-run-edit', 'a text RUN edited once: the original sentence is NOT in the history (the cell\'s before is empty), the replacement is', /ok=true/.test(r1 || '') && hist1(d1.bytes).indexOf('met early') < 0 && hist1(d1.bytes).indexOf('met late') >= 0, { r1: r1 });
    await P.pg.keyboard.down('Control'); await P.pg.keyboard.press('KeyZ'); await P.pg.keyboard.up('Control'); await P.sleep(1500); var rs2 = await P.targetSel(1, T1), r2 = rs2 ? await P.typeOn(rs2, 'The committee met soon and agreed the plan.') : null, d2 = await P.download(), e2 = K.everywhere(d2.bytes, 'met early');
    check('RD1', 'edit-undo-edit-leaks', 'edit, Ctrl+Z, edit again: the original sentence is in the history inside the downloaded file (raw scan: ' + e2.raw.length + ' places) while no text reader finds it in the pages', /ok=true/.test(r2 || '') && hist1(d2.bytes).indexOf('met early') >= 0 && e2.raw.some(function (x) { return /inflated/.test(x); }) && !['poppler', 'ghostscript', 'pdfminer'].some(function (r) { return e2.readers.indexOf(r) >= 0; }), { r2: r2, raw: e2.raw, readers: e2.readers });
    H.say('§RDX-EXP file=ledger edit="Petty cash"->"Cash box" delRefused=true original: raw=' + J(inO.raw) + ' readers=' + J(inO.readers) + ' edited: raw=' + J(inE.raw) + ' readers=' + J(inE.readers) + ' historyBytes=' + (hist ? hist.bytes.length : 0));
  });
  await H.guard('RD7', async function () {
    if (!P) return H.inconclusive('RD7', 'puppeteer is missing: the page was not driven');
    var pg = P.pg, logs = P.logs, led = await PF.ledger(); await P.open(led);
    var s1 = await P.targetSel(1, 'Cash at bank'); var e1 = await P.typeOn(s1, 'Cash box'); check('RD7', 'edit-first', 'an ordinary edit first ("Cash at bank" -> "Cash box"): ok, one undo step, the history holds the page\'s cells (so "Petty cash" is in S.lines)', /ok=true/.test(e1 || ''), e1);
    var pre = await pg.evaluate(function () { var S = window.PdfPage.state; return { undo: S.undo.length, lines: S.lines.join('\n'), n: S.lines.length }; }); check('RD7', 'precondition', 'before Redact: undo steps = 1 and the history text contains "Petty cash" (the leak the page must remove)', pre.undo === 1 && pre.lines.indexOf('Petty cash') >= 0, { undo: pre.undo, has: pre.lines.indexOf('Petty cash') });
    // the words, typed in the panel
    await pg.click('#rd-text'); await pg.keyboard.type('Petty cash'); await pg.keyboard.press('Enter'); await P.waitFor(function () { var i = document.querySelector('#rd-list .rd-item'); return i && /on page 1/.test(i.textContent); }, 10000);
    var item1 = await pg.$eval('#rd-list', function (e) { return e.textContent; }); check('RD7', 'panel-counts', 'the panel says what the words would remove before anything is done: "' + item1 + '"', /Petty cash.*1 on page 1/.test(item1), item1);
    // a box dragged with the real mouse over the figure 5,053.33? no: over "Receivables" figure 1,333.01
    var a = await pg.evaluate(function () { var S = window.PdfPage.state, t = S.layer.targets.list.filter(function (x) { return x.text === '1,333.01'; })[0]; var e = document.querySelector('.el-layer[data-page="1"] .el-t[data-id="' + t.id + '"]'); e.scrollIntoView({ block: 'center' }); var r = e.getBoundingClientRect(); return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; });
    await pg.click('#rd-box'); await P.sleep(200); await pg.mouse.move(a.x0 - 3, a.y0 - 2); await pg.mouse.down(); await pg.mouse.move((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2, { steps: 4 }); await pg.mouse.move(a.x1 + 3, a.y1 + 2, { steps: 4 }); await pg.mouse.up();
    await P.waitFor(function () { return document.querySelectorAll('#rd-list .rd-item').length >= 2 && /on page 1/.test(document.querySelectorAll('#rd-list .rd-item')[1].textContent); }, 10000);
    var list = await pg.$$eval('#rd-list .rd-item', function (es) { return es.map(function (e) { return e.textContent; }); }), ov = await pg.$$eval('.rd-pend', function (es) { return es.length; });
    check('RD7', 'drag-box', 'a real mouse drag over the figure adds a second item with its count, and its box is shown on the page: ' + J(list), list.length === 2 && /box: 1 on page 1/.test(list[1]) && ov === 1, { list: list, overlays: ov });
    var n = logs.length; await pg.click('#rd-go'); var pgl = await P.waitLog(/^§RDX-PAGE reopened=true/, n, 40000); await P.waitLog(/^§EDSHEET-LAYER page=1/, n, 20000); await P.sleep(500);
    await P.waitFor(function () { return /Removed \d+ item/.test(document.getElementById('rd-say').textContent); }, 8000);
    var st = await pg.evaluate(function () { var S = window.PdfPage.state; return { undo: S.undo.length, redo: S.redo.length, lines: S.lines, ents: S.history.length, say: document.getElementById('rd-say').textContent, undoDis: document.getElementById('b-undo').disabled, bytes: S.bytes.length }; });
    check('RD7', 'reopened', 'Redact removed 2 items and the page reopened the copy (§RDX-PAGE logged)', !!pgl && /redacted 2 items on page 1 at \d{4}-/.test(pgl), pgl);
    check('RD7', 'undo-gone', 'the undo and redo steps are gone (they held the unredacted file): undo=' + st.undo + ' redo=' + st.redo + ', the Undo button is disabled', st.undo === 0 && st.redo === 0 && st.undoDis, st);
    var lines = st.lines.join('\n'), v = await SH.verify(st.lines), ops = st.lines.map(function (l) { return JSON.parse(l); }).reduce(function (o, e) { return o.concat(e.payload.ops); }, []);
    check('RD7', 'new-chain', 'the history is a NEW chain of one entry, one cell "_door_redact!A1" that says what was done and when, and the kernel verifies it', st.lines.length === 1 && ops.length === 1 && ops[0].sheet === '_door_redact' && ops[0].cell === 'A1' && /^redacted 2 items on page 1 at \d{4}-\d\d-\d\dT/.test(ops[0].after.v) && v.ok, { ops: ops, v: v });
    check('RD7', 'no-needle-in-history', 'nothing of the removed text (nor the figure) is in the new chain\'s lines (bytes searched), and none of the page\'s old cells either', ['Petty cash', 'Petty', '1,333.01', 'Cash at bank', 'Receivables'].every(function (w) { return lines.indexOf(w) < 0; }), lines.slice(0, 300));
    check('RD7', 'say', 'the panel says it in words: what was removed and that the history and undo steps from before are gone', /Removed 2 items/.test(st.say) && /history and undo steps from before are gone/.test(st.say), st.say);
    n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); await P.sleep(600); var after = await P.bytesOf('bytes'), live = await P.bytesOf('lastPdf');
    check('RD7', 'ctrl-z-nothing', 'Ctrl+Z after Redact changes nothing: the file is the redacted one (no text reader finds "Petty cash"), no undo was logged', ['poppler', 'ghostscript', 'pdfminer'].every(function (r) { return K.everywhere(after, 'Petty cash').readers.indexOf(r) < 0; }) && !logs.slice(n).some(function (x) { return /^§EDSHEET-UNDO /.test(x); }), logs.slice(n).filter(function (x) { return /UNDO/.test(x); }));
    var dl = await P.download(); check('RD7', 'download-name', 'Download PDF names the file *_redacted.pdf and carries the new history', !!dl.bytes && /file="[^"]*_redacted\.pdf"/.test(dl.line || '') && /historyInFile=true/.test(dl.line || ''), dl.line); if (!dl.bytes) return;
    var f0 = tf(led), f1 = tf(dl.bytes), t0 = K.toks(K.popplerText(f0, 1)), t1 = K.toks(K.popplerText(f1, 1)), d = K.diffToks(t0, t1);
    var gone = ['Petty cash', '1,333.01'].every(function (w) { var e = K.everywhere(dl.bytes, w); return !e.raw.length && !e.readers.length; }), want = ['1,333.01', 'Petty', 'at', 'bank', 'cash'].sort();
    check('RD7', 'readers-downloaded', 'the DOWNLOADED file: no reader and no raw scan finds "Petty cash" or the redacted figure "1,333.01"; every other word reads back: the only words gone are those two removals and the words the earlier edit replaced (' + J(want) + '), the only word added is "box"', gone && J(d.removed.slice().sort()) === J(want) && J(d.added) === J(['box']), { gone: gone, d: d });
    var hist = K.pdfdetachAll(f1).filter(function (x) { return x.name === '_door_history.jsonl'; })[0], htxt = hist ? hist.bytes.toString('utf8') : '';
    check('RD7', 'history-in-file', 'the history inside the downloaded file is the new chain: it verifies and holds no "Petty cash", no "1,333.01" and no "Receivables"', !!hist && (await SH.verify(htxt.split('\n').filter(Boolean))).ok && ['Petty cash', '1,333.01', 'Receivables'].every(function (w) { return htxt.indexOf(w) < 0; }), htxt.slice(0, 200));
    // editing goes on after a redaction, and still leaks nothing of it
    var s2 = await P.targetSel(1, 'Stock'); var e2 = s2 ? await P.typeOn(s2, 'Stores') : null; check('RD7', 'edit-after', 'an ordinary edit after the redaction works (ok=true) and has its own undo step', !!e2 && /ok=true/.test(e2) && (await pg.evaluate(function () { return window.PdfPage.state.undo.length; })) === 1, e2);
    var dl2 = await P.download(), h2 = K.pdfdetachAll(tf(dl2.bytes)).filter(function (x) { return x.name === '_door_history.jsonl'; })[0], t2 = h2 ? h2.bytes.toString('utf8') : '';
    check('RD7', 'still-nothing', 'after that edit the downloaded file still holds nothing of the removed text (raw scan + readers + history), and its history (the redaction note + the edit) verifies', ['Petty cash', '1,333.01'].every(function (w) { var e = K.everywhere(dl2.bytes, w); return !e.raw.length && !e.readers.length; }) && !!h2 && (await SH.verify(t2.split('\n').filter(Boolean))).ok && t2.indexOf('_door_redact') >= 0 && t2.indexOf('Stores') >= 0, t2.slice(0, 200));
    // a file whose attachment holds the word: the panel says so BEFORE Redact is pressed, and Redact stays disabled
    var kat = await FX.kitchen({}); await P.open(kat.bytes); await pg.click('#rd-text'); await pg.keyboard.type(SECRET); await pg.keyboard.press('Enter'); await P.waitFor(function () { var i = document.querySelector('#rd-list .rd-item'); return i && !/checking/.test(i.textContent); }, 10000);
    var it = await pg.$eval('#rd-list .rd-item', function (e) { return e.textContent; }), goDis = await pg.$eval('#rd-go', function (e) { return e.disabled; });
    check('RD7', 'preview-refuses', 'a file whose ATTACHED FILE holds the word: the panel says it before anything is done ("' + it.slice(0, 120) + '...") and the Redact button is disabled', /attached file holds it/.test(it) && goDis === true, { it: it, goDis: goDis });
    check('RD7', 'no-page-errors', 'no page error was raised during the whole flow', P.errs.length === 0, P.errs);
  });
  if (P) await P.close();
  var shipped = CAP.filter(function (x) { return /^§RDX-WRITE ok=true/.test(x); }).length, refusedLines = CAP.filter(function (x) { return /^§RDX-REFUSED/.test(x); }).length;
  H.say('§RDX-LOG shippedWriteOk=' + shipped + ' refusedLines=' + refusedLines + ' sample=' + J(CAP.filter(function (x) { return /^§RDX-WRITE ok=true/.test(x); }).slice(-1)[0] || '').slice(0, 300));
  return H.finish();
}
function sweep() {
  var names = Object.keys(MUTANTS), killed = 0;
  names.forEach(function (n) {
    var o = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { RDX_MUTANT: n, RDX_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 }), out = o.stdout || '', line = (out.split('\n').filter(function (l) { return new RegExp('^§RDX-' + MUTANTS[n].kills + ' verdict=').test(l); })[0]) || '', crashed = !/§RDX-VERDICT/.test(out) || /key=crash/.test(out.split('\n').filter(function (l) { return /case=/.test(l) && new RegExp('case=' + MUTANTS[n].kills + ' ').test(l); }).join('\n'));
    var st = /verdict=FAIL/.test(line) && !crashed ? 'KILLED' : crashed ? 'CRASHED' : 'SURVIVED'; if (st === 'KILLED') killed++; process.stdout.write('§RDX-MUTANT ' + n + ' kills=' + MUTANTS[n].kills + ' ' + st + ' (' + line.replace(/^§RDX-\S+ /, '') + ')\n');
  });
  process.stdout.write('§RDX-MUTANTS killed=' + killed + '/' + names.length + '\n');
}
main().then(function (code) { if (process.env.RDX_MUTANTS) sweep(); process.exit(code); }).catch(function (e) { process.stdout.write('§RDX-CRASH ' + (e && e.stack || e) + '\n'); process.exit(2); });
