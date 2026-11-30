#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-PDF-WRITE (bim-compiler prompts/PDF_EDITOR.md §4.3, phase P4 narrow: numbers-only in-place write-back). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a number changed in the sheet must come back in the SAME PDF, in the same place, with nothing else
//   moved and the old number really gone (KillerPDF #413 "editing text shifts the line and keeps old text parts" is the named falsifier).
//   W1  ROUND TRIP     the saved bytes re-read (pdf_open + report_reader) give the new values at the same addresses   -> wrong cell, or nothing written
//   W2  INDEPENDENT    poppler reads the new strings, one fewer of each old one, at the old place                     -> our reader agrees only with our writer
//   W3  OLD GONE       the old run is not in the content stream, nor anywhere in the file; one line changed per edit    -> old text left behind or kept in a revision
//   W4  NOTHING MOVED  every other cell / word / object / pixel is the same; the right edge is kept                    -> a neighbour shifted, alignment lost
//   W5  STILL BITES    only D10 rewritten -> the re-read says DOES_NOT_ADD_UP and names D28                              -> the check goes blind after an edit
//   W6  REFUSED        not a number, wrong old text, empty box, missing glyph, too wide, twice, bad batch: named, bytes unchanged -> a wrong write passes silently
//   W7  STATED SUB     a digit the bold subset lacks is written in the regular face of the same family, said out loud   -> a silent font change, or a dead end
//   W8  HISTORY        one S9 entry per rewrite, one CELL_SET per change, kernel-verified; replay == the re-read PDF      -> history and file disagree
//   W9  VALID FILE     poppler opens it without a word; every xref entry and /Length is exact; cost logged              -> a file only we can open
//   W10 VARIANTS       the same file Flate-compressed, and with D10 drawn as two runs (made here, checked by poppler)    -> only one stream style works
//   W11 SECOND WRITER  a ghostscript re-distilled copy: round-trips, or is refused by name                              -> the engine fits one generator only
//   W12 SHEET SIDE     the edited SHEET's verdict (reader's own rule) equals the re-read PDF's; formatLike reads the column -> sheet and PDF disagree
//   W14 REVIEW        made here: hidden scan text locked; a glyph a one-byte subset lacks substituted, not written at width 0; a shared page offered == written; reopen reads 1 page == a fresh open -> the corpus's blind spots (SHEET_FRONT_DOOR §20)
//   W13 CORPUS SWEEP   EVERY number cell of every corpus PDF, one edit each: round-trips in both readers or is refused by name  -> only the hand-picked cells work
//   W16 TOTALS FOLLOW  a figure is changed and the totals that HELD follow in one write (D10 -> D28, F10, F28); a broken total is never repaired; a total that does not fit refuses the whole edit; cents are exact; a loop is refused (SHEET_FRONT_DOOR §30)
//   W18 NUMBER STYLE  (SHEET_FRONT_DOOR §36 R-A2) a comma-style document (1.234,56) is typed over and its totals follow IN THAT STYLE (poppler reads the same); a figure typed in the other style is refused by name (0,20 in a dot document was written as 20) -> a comma document is unreadable / a silent wrong figure
//   W19 CENTRED COLUMN (SHEET_FRONT_DOOR §38 A1) an edited cell of a CENTRED column is written on its old centre (poppler's own box) and the next read still finds the column numeric; a right-aligned column stays right-aligned -> a centred column rewritten right and no longer read as numbers
//   W20 DECIMALS      (SHEET_FRONT_DOOR §38 A2) 2.5 typed in a whole-number column is written 2.5 (never 3); a followed total that needs more decimals than its column prints is refused needs-more-decimals, bytes unchanged; 1.234 over 2 decimals is still refused -> a figure rounded silently
//   W21 QUANTITY x PRICE FOLLOWS (SHEET_FRONT_DOOR §36.5 R-D) a QUANTITY (a column of single digits the reader proved by the product) is typed over: its line amount, the subtotal and the total follow in ONE write, the amount RE-COMPUTED from the new factors (half up to the amount's decimals), never added to; poppler reads all four; a product that did not hold is not followed; a total that does not fit refuses the whole edit -> a followed total off by the quantity delta, or a quantity edit that leaves its amount behind
//   W22 TOTAL FOLLOWS (SHEET_FRONT_DOOR §45 R-C + R-D on the page's SAMPLE INVOICE) the sample invoice recomputes like Excel: quantity C8 or price D8 edited -> E8, E11 (subtotal), E12 (total) follow in ONE writer call, poppler reads them; E8 edited -> E11, E12; a tax line / second rate / discount edited -> the total (z = x + y, z = x - y), each exact; a total that did not equal its subtotal as printed is never followed; typing over the total changes it only
//   W15 XREF STREAMS  PDF 1.5+ files (xref stream, object streams, Predictor, hybrid, /Prev) made HERE by an own converter: read like the original, written with ONE xref stream, object streams byte-identical -> a writer for classic files only (SHEET_FRONT_DOOR §22)
// Independent readers: poppler pdftotext / pdfinfo / pdftoppm, node zlib, and this file's own xref and stream reading (never the engine's).
// Command: node pdf/tests/witness_pdf_write.js     (PDFWR_MUTANTS=1 adds the mutant sweep: each mutant must turn its named case FAIL; a crash is not a kill)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), zlib = require('zlib');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), ERP = path.join(ROOT, 'erp');
var ENGINE = process.env.PDFWR_ENGINE || path.join(PDFD, 'pdf_write.js'), MUTANT = process.env.PDFWR_MUTANT || '';
var CAP = [], say = function (s) { process.stdout.write(s + '\n'); };
console.log = function () { CAP.push(Array.prototype.join.call(arguments, ' ')); }; console.warn = function () {};   // the engines' own §-lines are kept in CAP and echoed where they are evidence
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PO = require(process.env.PDFWR_OPEN || path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = require(ENGINE), H = require(path.join(ERP, 'sheet_history.js')), K = require(path.join(ERP, 'ws_kernel.js'));
var TF = require('./table_fixture.js'), FX = require('./xref_fixture.js'), struct = FX.struct, convert = FX.convert, appendUpdate = FX.appendUpdate, xsRead = FX.xsRead;   // the maker and the independent reader of PDF 1.5+ files (W15)
var CASES = {}, ALL = { judged: 0, failed: 0 }, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfwr_')), TOL = 0.01, seq = 0;
function J(x) { return JSON.stringify(x); }
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §PDFWR-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info)));
}
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; var v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§PDFWR-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 400)); } verdict(cs); }
var near = function (a, b, t) { return Math.abs(a - b) <= (t == null ? TOL : t); }, cent = function (a, b) { return Math.abs(a - b) < 0.005; };
function lastLog(re) { for (var i = CAP.length - 1; i >= 0; i--) if (re.test(CAP[i])) return CAP[i]; return null; }
function same(a, b) { return a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }

// ── our own reader (the pair the page uses) ──
async function reread(bytes) { var doc = await PO.open(pdfjs, bytes); if (!doc.ok) return { ok: false, doc: doc, R: { sheet: {}, map: {}, checks: [], verdict: 'NOT-OPEN', reason: J(doc) } }; return { ok: true, doc: doc, R: RR.read(doc.items) }; }
function edit(R, cell, newText, more) { return Object.assign({ cell: cell, page: R.map[cell].page, box: R.map[cell].box, oldText: R.sheet[cell].text, newText: newText }, more || {}); }

// ── independent readers: poppler ──
function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE_POPPLER = !cp.spawnSync('pdftotext', ['-v'], { encoding: 'utf8' }).error, HAVE_GS = !cp.spawnSync('gs', ['--version'], { encoding: 'utf8' }).error;
function ptext(bytes) { var o = cp.spawnSync('pdftotext', ['-raw', tmpFile(bytes), '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }); return { text: o.stdout || '', err: (o.stderr || '').trim(), status: o.status }; }
function count(text, s) { return text.split(s).length - 1; }
function pwords(bytes, page) {
  var out = cp.spawnSync('pdftotext', ['-bbox'].concat(page ? ['-f', String(page), '-l', String(page)] : []).concat([tmpFile(bytes), '-']), { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || '', words = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m;
  var un = function (s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); };
  while ((m = re.exec(out))) words.push({ x0: Number(m[1]), y0: Number(m[2]), x1: Number(m[3]), y1: Number(m[4]), w: un(m[5]) });
  return words.sort(function (a, b) { return a.y0 - b.y0 || a.x0 - b.x0; });
}
function wordIn(words, box) { return words.filter(function (w) { var cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2; return cx >= box[0] && cx <= box[2] && cy >= box[1] && cy <= box[3]; }); }
function pinfo(bytes) { var o = cp.spawnSync('pdfinfo', [tmpFile(bytes)], { encoding: 'utf8' }); return { status: o.status, err: (o.stderr || '').trim(), pages: Number((/Pages:\s+(\d+)/.exec(o.stdout || '') || [])[1]) }; }
function raster(bytes) {   // poppler's own renderer, grey, 100 dpi -> { w, h, px }
  var f = tmpFile(bytes), o = cp.spawnSync('pdftoppm', ['-r', '100', '-gray', '-f', '1', '-l', '1', f, f], { encoding: 'utf8' }), pgm = fs.readdirSync(TMP).filter(function (n) { return n.indexOf(path.basename(f) + '-') === 0 && /\.pgm$/.test(n); })[0];
  if (o.status !== 0 || !pgm) return null; var b = fs.readFileSync(path.join(TMP, pgm)), m = /^P5\s+(\d+)\s+(\d+)\s+(\d+)\s/.exec(b.subarray(0, 40).toString('latin1')); if (!m) return null;
  return { w: Number(m[1]), h: Number(m[2]), px: b.subarray(m[0].length) };
}
// ── independent readers: this file's own view of the PDF (classic xref, object slices, the page's content stream) ──
function stream(st, num) {   // dictionary text, raw stream bytes, decoded (zlib here, never the engine)
  var o = st.by[num], t = o.raw.toString('latin1'), k = t.indexOf('stream'), d = t.slice(0, k), p = k + 6; if (t[p] === '\r') p++; if (t[p] === '\n') p++;
  var e = t.lastIndexOf('endstream'), end = e; if (t[end - 1] === '\n') end--; if (t[end - 1] === '\r') end--;
  var raw = o.raw.subarray(p, end), flate = /FlateDecode/.test(d), lm = /\/Length\s+(\d+)(\s+\d+\s+R)?/.exec(d), len = lm ? (lm[2] ? Number(/obj\s+(\d+)/.exec(st.by[Number(lm[1])].raw.toString('latin1'))[1]) : Number(lm[1])) : -1;
  return { dict: d, raw: raw, flate: flate, length: len, text: (flate ? zlib.inflateSync(raw) : raw).toString('latin1') };
}
function contentNum(st) { return Number(/\/Contents\s+(\d+)\s+0\s+R/.exec(st.s)[1]); }
function fontTable(st, base) {   // char -> { code, w } of one Type0 font, read from its ToUnicode and /W here
  var f = st.objs.filter(function (o) { var t = o.raw.toString('latin1'); return /\/Type0/.test(t) && new RegExp('\\+' + base + '\\s').test(t); })[0], t = f.raw.toString('latin1');
  var cm = stream(st, Number(/\/ToUnicode\s+(\d+)/.exec(t)[1])).text, list = /beginbfrange\s*<[0-9a-f]+>\s*<[0-9a-f]+>\s*\[([^\]]*)\]/i.exec(cm)[1].match(/<[0-9a-f]+>/gi);
  var W = /\/W\s*\[\s*0\s*\[([^\]]*)\]/.exec(st.by[Number(/\/DescendantFonts\s*\[\s*(\d+)/.exec(t)[1])].raw.toString('latin1'))[1].trim().split(/\s+/).map(Number), out = {};
  list.forEach(function (h, code) { out[String.fromCharCode(parseInt(h.slice(1, -1), 16))] = { code: code, w: W[code] }; });
  return out;
}
function hexOf(tab, text) { return text.split('').map(function (c) { return ('000' + tab[c].code.toString(16)).slice(-4); }).join(''); }
// a copy of the file with its content stream changed, written by this witness (its own xref), never by the engine
function variant(bytes, change) {
  var st = struct(bytes), cn = contentNum(st), body = change(stream(st, cn).text), parts = [st.b.subarray(0, st.objs[0].off)], pos = st.objs[0].off, at = {};
  st.objs.forEach(function (o) { var piece = o.num === cn ? Buffer.concat([Buffer.from(cn + ' 0 obj\n<< /Length ' + body.data.length + (body.flate ? ' /Filter /FlateDecode' : '') + ' >>\nstream\n', 'latin1'), body.data, Buffer.from('\nendstream\nendobj\n', 'latin1')]) : o.raw; at[o.num] = pos; parts.push(piece); pos += piece.length; });
  var x = 'xref\n0 ' + st.entries + '\n'; for (var i = 0; i < st.entries; i++) x += at[i] != null ? ('0000000000' + at[i]).slice(-10) + ' 00000 n \n' : '0000000000 65535 f \n';
  parts.push(Buffer.from(x + st.trailer + 'startxref\n' + pos + '\n%%EOF\n', 'latin1'));
  return new Uint8Array(Buffer.concat(parts));
}

(async function () {
  var PDF = path.join(PDFD, 'corpus/trial_balance_th.pdf'), bytes = new Uint8Array(fs.readFileSync(PDF)), A = await reread(bytes);
  if (!A.ok || A.R.verdict !== 'ADDS_UP') { say('§PDFWR-VERDICT INCONCLUSIVE the corpus PDF did not open or read: ' + J(A.R.reason)); process.exit(2); }
  var R = A.R, cells = Object.keys(R.sheet), ST = struct(bytes), CN = contentNum(ST), SRC = stream(ST, CN), BEFORE_TXT = HAVE_POPPLER ? ptext(bytes).text : '', BEFORE_W = HAVE_POPPLER ? pwords(bytes) : [];
  say('§PDFWR-LOAD engine=' + ENGINE + ' mutant=' + (MUTANT || 'none') + ' pdf=trial_balance_th.pdf bytes=' + bytes.length + ' objects=' + ST.objs.length + ' contentObj=' + CN + ' contentBytes=' + SRC.raw.length + ' flate=' + SRC.flate + ' cells=' + cells.length + ' poppler=' + HAVE_POPPLER + ' gs=' + HAVE_GS);
  var E2 = [edit(R, 'D10', '499.09'), edit(R, 'D28', '40,393.44')], t0 = Date.now(), heap0 = process.memoryUsage().heapUsed, W = await PW.rewriteNumbers(bytes, E2), ms = Date.now() - t0, heapKB = Math.round((process.memoryUsage().heapUsed - heap0) / 1024);
  var B = W.ok ? await reread(W.bytes) : { ok: false, R: { sheet: {}, map: {}, checks: [], verdict: 'NOT-WRITTEN', reason: J(W.refused) } };
  say('  ' + lastLog(/^§PDF_WRITE ok=/));
  function othersSame(Ra, Rb, edited) { var bad = []; Object.keys(Ra.sheet).forEach(function (a) { if (edited.indexOf(a) >= 0) return; var x = Ra.sheet[a], y = Rb.sheet[a], m = Ra.map[a], n = Rb.map[a]; if (!y || y.text !== x.text || !n || m.box.some(function (v, i) { return !near(v, n.box[i]); })) bad.push(a + ' ' + J(y && y.text) + ' ' + J(n && n.box) + ' was ' + J(x.text) + ' ' + J(m.box)); }); return bad; }

  await guard('W1', async function () {
    check('W1', 'applied', 'the two edits (D10, D28, boxes from the reader\'s map) are applied: ok=true, 2 changes, 0 refused', W.ok === true && W.changes.length === 2 && W.refused.length === 0, { ok: W.ok, refused: W.refused });
    check('W1', 'new-values', 'the SAVED bytes re-read: D10 = 499.09 and D28 = 40,393.44 at the same addresses', B.ok && B.R.sheet.D10 && cent(B.R.sheet.D10.v, 499.09) && B.R.sheet.D10.text === '499.09' && B.R.sheet.D28 && cent(B.R.sheet.D28.v, 40393.44) && B.R.sheet.D28.text === '40,393.44', { D10: B.R.sheet.D10, D28: B.R.sheet.D28 });
    var changed = cells.filter(function (a) { return !B.R.sheet[a] || B.R.sheet[a].text !== R.sheet[a].text; });
    check('W1', 'only-those', 'the re-read holds the same ' + cells.length + ' cells and ONLY D10 and D28 differ (E28, the other 40,392.44, is untouched)', Object.keys(B.R.sheet).length === cells.length && J(changed) === J(['D10', 'D28']) && B.R.sheet.E28 && B.R.sheet.E28.text === '40,392.44', { n: Object.keys(B.R.sheet).length, changed: changed.slice(0, 8) });
    check('W1', 'adds-up', 'the re-read sum agrees, D28 = SUM(D6:D26) = 40393.44, and the reader names the row left stale (F10): DOES_NOT_ADD_UP, not a false pass', B.R.verdict === 'DOES_NOT_ADD_UP' && /F10/.test(B.R.reason) && B.R.checks.some(function (c) { return c.cell === 'D28' && c.ok && cent(c.computed, 40393.44); }), { verdict: B.R.verdict, reason: B.R.reason });
    say('  §PDFWR-NOTE W1 reader checks before=' + R.checks.length + ' after=' + B.R.checks.length + ' rowRuleAfter=' + J((B.R.checks.filter(function (c) { return c.kind === 'ROW'; })[0] || null)) + ' (F10 was not edited: the row rule F = C + D - E no longer holds on row 10 and the reader stops reporting it)');
    var E4 = [edit(R, 'D10', '500.09'), edit(R, 'F10', '1,020.16'), edit(R, 'D28', '40,394.44'), edit(R, 'F28', '2.00')], W4 = await PW.rewriteNumbers(bytes, E4), C = W4.ok ? await reread(W4.bytes) : { R: { checks: [], sheet: {} } }, rule = C.R.checks.filter(function (c) { return c.kind === 'ROW'; })[0];
    check('W1', 'consistent-four', 'a fully consistent edit (D10 500.09, F10 1,020.16, D28 40,394.44, F28 2.00) re-reads ADDS_UP with all 5 checks: 4 sums and the row rule on 21 of 21 rows', W4.ok && C.R.verdict === 'ADDS_UP' && C.R.checks.length === 5 && C.R.checks.every(function (c) { return c.ok; }) && !!rule && rule.rows === 21 && rule.formula === 'F = C + D - E' && C.R.sheet.F28.text === '2.00', { ok: W4.ok, refused: W4.refused, verdict: C.R.verdict, checks: C.R.checks.length, rule: rule });
  });

  await guard('W2', async function () {
    if (!HAVE_POPPLER) { say('  §PDFWR-NOTE W2 poppler is not installed: nothing judged'); return; }
    var T = ptext(W.bytes), words = pwords(W.bytes);
    check('W2', 'population', 'poppler reads the source: 498.09 once, 40,392.44 twice, ' + BEFORE_W.length + ' words', count(BEFORE_TXT, '498.09') === 1 && count(BEFORE_TXT, '40,392.44') === 2 && BEFORE_W.length > 100, { a: count(BEFORE_TXT, '498.09'), b: count(BEFORE_TXT, '40,392.44'), words: BEFORE_W.length });
    check('W2', 'new-strings', 'poppler (pdftotext -raw) on the saved bytes holds 499.09 once and 40,393.44 once', count(T.text, '499.09') === 1 && count(T.text, '40,393.44') === 1, { a: count(T.text, '499.09'), b: count(T.text, '40,393.44') });
    check('W2', 'old-strings', 'and one FEWER of each old string: 498.09 0 times, 40,392.44 once (E28)', count(T.text, '498.09') === 0 && count(T.text, '40,392.44') === 1, { a: count(T.text, '498.09'), b: count(T.text, '40,392.44') });
    var d10 = wordIn(words, R.map.D10.box), d28 = wordIn(words, R.map.D28.box), e28 = wordIn(words, R.map.E28.box);
    check('W2', 'same-place', 'poppler (pdftotext -bbox): the word inside D10\'s box is 499.09, inside D28\'s box 40,393.44, inside E28\'s box still 40,392.44', d10.length === 1 && d10[0].w === '499.09' && d28.length === 1 && d28[0].w === '40,393.44' && e28.length === 1 && e28[0].w === '40,392.44', { d10: d10, d28: d28, e28: e28 });
  });

  await guard('W3', async function () {
    var st = struct(W.bytes), cn = contentNum(st), out = stream(st, cn), a = SRC.text.split('\n'), b = out.text.split('\n'), diff = [];
    for (var i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) diff.push(i);
    check('W3', 'lines', 'the content stream keeps its ' + a.length + ' lines and exactly 2 differ (one per edit), each a TJ', a.length === b.length && diff.length === 2 && diff.every(function (i) { return / TJ$/.test(a[i]) && / TJ$/.test(b[i]); }), { before: a.length, after: b.length, diff: diff.slice(0, 6), lines: diff.slice(0, 3).map(function (i) { return [a[i], b[i]]; }) });
    var blocks = diff.map(function (i) { return a.slice(i - 2, i + 1).join('\n'); }), left = blocks.filter(function (blk) { return out.text.indexOf(blk) >= 0 || st.s.indexOf(blk) >= 0; });
    check('W3', 'old-run-gone', 'the old runs (their Tm + Tf + TJ lines, each unique in the source) occur nowhere in the saved content stream nor in the saved file', blocks.length === 2 && blocks.every(function (blk) { return / Tm\n/.test(blk) && count(SRC.text, blk) === 1; }) && left.length === 0, { blocks: blocks, left: left.length });
    var ops = function (t) { var c = {}; (t.match(/(?:^|\s)(BT|ET|Tm|Tf|TJ|Tj|Td|re|W|n|f|S|q|Q|cm|Do)(?=\s|$)/g) || []).forEach(function (k) { k = k.trim(); c[k] = (c[k] || 0) + 1; }); return c; };
    check('W3', 'operators', 'no operator was added or removed (nothing painted over, nothing hidden): the counts of BT ET Tm Tf TJ re W n f S q Q cm are the same', J(ops(SRC.text)) === J(ops(out.text)) && ops(out.text).TJ === 185, { before: ops(SRC.text), after: ops(out.text) });
    check('W3', 'one-revision', 'the saved file is ONE revision: one %%EOF, no /Prev, the same ' + ST.objs.length + ' objects (an appended revision would keep the old number)', st.eofs === 1 && !st.prev && st.objs.length === ST.objs.length, { eofs: st.eofs, prev: st.prev, objs: st.objs.length });
    say('  §PDFWR-NOTE W3 changed lines: ' + diff.map(function (i) { return J(a[i]) + ' -> ' + J(b[i]); }).join(' ; '));
  });

  await guard('W4', async function () {
    var bad = B.ok ? othersSame(R, B.R, ['D10', 'D28']) : ['not re-read'];
    check('W4', 'reader-others', 'reader map: each of the other ' + (cells.length - 2) + ' cells has the same text and the same box within ' + TOL + ' pt', bad.length === 0, bad.slice(0, 5));
    check('W4', 'reader-right-edge', 'reader map: the RIGHT edge of D10 and D28 is unchanged within ' + TOL + ' pt', B.ok && near(B.R.map.D10.box[2], R.map.D10.box[2]) && near(B.R.map.D28.box[2], R.map.D28.box[2]), { D10: [R.map.D10.box, B.R.map.D10 && B.R.map.D10.box], D28: [R.map.D28.box, B.R.map.D28 && B.R.map.D28.box] });
    var st = struct(W.bytes), cn = contentNum(st), diffObj = ST.objs.filter(function (o) { return o.num !== CN && !(st.by[o.num] && st.by[o.num].raw.toString('latin1').trimEnd() === o.raw.toString('latin1').trimEnd()); }).map(function (o) { return o.num; });
    check('W4', 'objects', 'every object but the content stream (' + (ST.objs.length - 1) + ' of ' + ST.objs.length + ') is byte-identical in the saved file', cn === CN && diffObj.length === 0, { contentObj: cn, differ: diffObj });
    // the width-changing edit: the right edge stays, the left edge moves by the font's own widths
    var tab = fontTable(ST, 'LiberationSans'), grow = (tab['1'].w + tab[','].w) / 1000 * 9, W2 = await PW.rewriteNumbers(bytes, [edit(R, 'D10', '1,498.09')]), C = W2.ok ? await reread(W2.bytes) : { ok: false, R: { sheet: {}, map: {} } };
    say('  §PDFWR-NOTE W4 width edit D10 498.09 -> 1,498.09: /W of "1" = ' + tab['1'].w + ', of "," = ' + tab[','].w + ' -> the number grows by ' + grow.toFixed(4) + ' pt at 9 pt; change=' + J(W2.changes[0] && { x0Before: W2.changes[0].x0Before, x0After: W2.changes[0].x0After, x1Before: W2.changes[0].x1Before, x1After: W2.changes[0].x1After }));
    check('W4', 'width-reader', 'reader map after 498.09 -> 1,498.09: right edge unchanged, left edge moved left by ' + grow.toFixed(2) + ' pt, both within ' + TOL + ' pt; every other cell as before', W2.ok && C.ok && C.R.sheet.D10.text === '1,498.09' && near(C.R.map.D10.box[2], R.map.D10.box[2]) && near(R.map.D10.box[0] - C.R.map.D10.box[0], grow, 0.011) && othersSame(R, C.R, ['D10']).length === 0, { ok: W2.ok, refused: W2.refused, before: R.map.D10.box, after: C.R.map.D10 && C.R.map.D10.box, others: C.ok ? othersSame(R, C.R, ['D10']).slice(0, 3) : null });
    if (!HAVE_POPPLER) { say('  §PDFWR-NOTE W4 poppler is not installed: words and pixels not judged'); return; }
    var wa = BEFORE_W, wb = pwords(W.bytes), moved = [], edge = [];
    wa.forEach(function (w, i) { var v = wb[i]; if (!v) { moved.push(w.w + ' lost'); return; } var edited = (w.w === '498.09' && v.w === '499.09') || (w.w === '40,392.44' && v.w === '40,393.44'); if (edited) { edge.push(Math.abs(w.x1 - v.x1)); if (!near(w.x1, v.x1) || !near(w.y0, v.y0) || !near(w.y1, v.y1)) moved.push(w.w + ' right edge ' + w.x1 + ' -> ' + v.x1); return; } if (v.w !== w.w || !near(w.x0, v.x0) || !near(w.x1, v.x1) || !near(w.y0, v.y0) || !near(w.y1, v.y1)) moved.push(w.w + '@' + w.x0 + ',' + w.y0 + ' -> ' + v.w + '@' + v.x0 + ',' + v.y0); });
    check('W4', 'poppler-words', 'poppler: the same ' + wa.length + ' words; the ' + (wa.length - 2) + ' unedited ones have the same text and box within ' + TOL + ' pt; the 2 edited ones keep their right edge (max shift ' + (edge.length ? Math.max.apply(null, edge).toFixed(4) : '?') + ' pt)', wa.length === wb.length && edge.length === 2 && moved.length === 0, { before: wa.length, after: wb.length, edited: edge.length, moved: moved.slice(0, 5) });
    var shrink = tab['4'].w / 1000 * 9, AL = [];
    for (var al of ['left', 'center']) { var Wa = await PW.rewriteNumbers(bytes, [edit(R, 'D10', '98.09', { align: al })]), Ca = Wa.ok ? await reread(Wa.bytes) : { ok: false, R: { sheet: {}, map: {} } }, pw = Wa.ok ? pwords(Wa.bytes).filter(function (w) { return w.w === '98.09' && Math.abs(w.y0 - wordIn(wa, R.map.D10.box)[0].y0) < 1; }) : [], was = wordIn(wa, R.map.D10.box)[0], mb = Ca.R.map.D10 ? Ca.R.map.D10.box : [0, 0, 0, 0], ob = R.map.D10.box;
      AL.push({ al: al, ok: Wa.ok, refused: Wa.refused, reader: [ob[0], ob[2], mb[0], mb[2]], poppler: pw[0] && [was.x0, was.x1, pw[0].x0, pw[0].x1],
        good: Wa.ok && Wa.changes[0].align === al && Ca.ok && Ca.R.sheet.D10.text === '98.09' && pw.length === 1 && othersSame(R, Ca.R, ['D10']).length === 0 && (al === 'left' ? near(mb[0], ob[0]) && near(ob[2] - mb[2], shrink, 0.011) && near(pw[0].x0, was.x0) && near(was.x1 - pw[0].x1, shrink) : near((mb[0] + mb[2]) / 2, (ob[0] + ob[2]) / 2, 0.011) && near(ob[2] - mb[2], shrink / 2, 0.011) && near((pw[0].x0 + pw[0].x1) / 2, (was.x0 + was.x1) / 2) && near(was.x1 - pw[0].x1, shrink / 2)) }); }
    check('W4', 'align-left-centre', 'the same cell with align left / centre (498.09 -> 98.09, ' + shrink.toFixed(2) + ' pt narrower by the /W of "4"): left keeps the LEFT edge and pulls the right edge in by ' + shrink.toFixed(2) + ' pt; centre keeps the MIDDLE and pulls each edge in by ' + (shrink / 2).toFixed(2) + ' pt, in both readers within ' + TOL + ' pt', AL.length === 2 && AL.every(function (x) { return x.good; }), AL);
    var w0 = wordIn(wa, R.map.D10.box)[0], w1 = W2.ok ? pwords(W2.bytes).filter(function (w) { return w.w === '1,498.09'; }) : [];
    check('W4', 'width-poppler', 'poppler after 498.09 -> 1,498.09: the word\'s xMax is unchanged and its xMin moved left by ' + grow.toFixed(2) + ' pt, both within ' + TOL + ' pt', !!w0 && w1.length === 1 && near(w1[0].x1, w0.x1) && near(w0.x0 - w1[0].x0, grow), { before: w0, after: w1 });
    var ra = raster(bytes), rb = raster(W.bytes);
    if (!ra || !rb) { say('  §PDFWR-NOTE W4 pdftoppm gave no image: pixels not judged'); return; }
    var k = 100 / 72, boxes = ['D10', 'D28'].map(function (a) { var m = R.map[a].box; return [Math.floor(m[0] * k) - 2, Math.floor(m[1] * k) - 2, Math.ceil(m[2] * k) + 2, Math.ceil(m[3] * k) + 2]; }), inside = 0, outside = 0;
    for (var y = 0; y < ra.h; y++) for (var x = 0; x < ra.w; x++) { var i = y * ra.w + x; if (ra.px[i] === rb.px[i]) continue; if (boxes.some(function (q) { return x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]; })) inside++; else outside++; }
    say('  §PDFWR-RASTER renderer=pdftoppm dpi=100 size=' + ra.w + 'x' + ra.h + ' pixelsChangedInsideEditedBoxes=' + inside + ' outside=' + outside);
    check('W4', 'pixels', 'rendered by poppler (grey, 100 dpi, ' + ra.w + 'x' + ra.h + '): 0 pixels differ outside the two edited boxes, more than 0 inside (the edit is on the page, nothing else is)', ra.w === rb.w && ra.h === rb.h && outside === 0 && inside > 0, { inside: inside, outside: outside });
  });

  await guard('W5', async function () {
    var W1 = await PW.rewriteNumbers(bytes, [edit(R, 'D10', '499.09')]), C = W1.ok ? await reread(W1.bytes) : { R: { verdict: 'NOT-WRITTEN', reason: J(W1.refused), sheet: {} } };
    check('W5', 'stale-total', 'only D10 rewritten (the total left as printed): the re-read verdict is DOES_NOT_ADD_UP, naming D28 and both numbers (40392.44, 40393.44)', W1.ok && C.R.verdict === 'DOES_NOT_ADD_UP' && /D28/.test(C.R.reason) && /40392\.44/.test(C.R.reason) && /40393\.44/.test(C.R.reason), { ok: W1.ok, verdict: C.R.verdict, reason: C.R.reason });
    check('W5', 'no-formula', 'and the total that no longer agrees carries no SUM formula', !!C.R.sheet.D28 && !C.R.sheet.D28.f, C.R.sheet.D28);
    say('  §PDFWR-NOTE W5 re-read: verdict=' + C.R.verdict + ' reason="' + C.R.reason + '"');
  });

  await guard('W6', async function () {
    var empty = R.map.D26.box.slice(); empty[1] += 12.75; empty[3] += 12.75;   // row 27 is the source's blank row
    var T = [
      { key: 'not-a-number', what: 'a non-number new text ("abc")', edits: [edit(R, 'D10', 'abc')], want: 'not-a-number' },
      { key: 'half-number', what: 'a half-number new text ("12a.5")', edits: [edit(R, 'D10', '12a.5')], want: 'not-a-number' },
      { key: 'text-cell', what: 'a text cell (B10 "' + R.sheet.B10.text + '")', edits: [edit(R, 'B10', '5.00')], want: 'not-a-number' },
      { key: 'old-text', what: 'an old text that is not what is in the box (D10 said to hold 111.11)', edits: [edit(R, 'D10', '499.09', { oldText: '111.11' })], want: 'old-text-not-in-box' },
      { key: 'empty-box', what: 'a box with no text (the blank row 27 under D26)', edits: [{ cell: 'D27', page: 1, box: empty, oldText: '1.00', newText: '2.00' }], want: 'no-text-in-box' },
      { key: 'glyph-missing', what: 'a glyph the bold subset lacks (D28 -> 40,395.44)', edits: [edit(R, 'D28', '40,395.44')], want: 'glyph-missing', also: function (r) { return r.refused[0].font === 'LiberationSans-Bold' && r.refused[0].missing === '5' && /"5"/.test(r.refused[0].message); } },
      { key: 'does-not-fit', what: 'a number too wide for its cell (D10 -> 999,999,999,999,999.99)', edits: [edit(R, 'D10', '999,999,999,999,999.99')], want: 'does-not-fit' },
      { key: 'duplicate', what: 'two edits on one box (D10 twice)', edits: [edit(R, 'D10', '499.09'), edit(R, 'D10', '500.09')], want: 'duplicate-edit' },
      { key: 'no-page', what: 'a page the file does not have (page 7)', edits: [edit(R, 'D10', '499.09', { page: 7 })], want: 'no-such-page' },
      { key: 'batch', what: 'one bad edit in a batch of two (D10 good, D28 -> 40,395.44 bad): the WHOLE batch', edits: [edit(R, 'D10', '499.09'), edit(R, 'D28', '40,395.44')], want: 'glyph-missing' }
    ];
    for (var t of T) {
      var r = await PW.rewriteNumbers(bytes, t.edits), names = r.refused.map(function (x) { return x.reason; });
      check('W6', t.key, t.what + ' is REFUSED as ' + t.want + ': ok=false, no change, the input bytes handed back unchanged', r.ok === false && names.indexOf(t.want) >= 0 && r.changes.length === 0 && r.bytes === bytes && same(r.bytes, new Uint8Array(fs.readFileSync(PDF))) && (!t.also || t.also(r)), { ok: r.ok, refused: r.refused, changes: r.changes.length, sameBytes: r.bytes === bytes });
      say('    ' + lastLog(/^§PDF_WRITE-REFUSED/));
    }
    var np = await PW.rewriteNumbers(new Uint8Array(Buffer.from('these are my notes, not a PDF')), [edit(R, 'D10', '499.09')]);
    check('W6', 'not-a-pdf', 'a file that is not a PDF is REFUSED as not-a-pdf', np.ok === false && np.refused[0].reason === 'not-a-pdf', np.refused);
    if (HAVE_GS) {
      var locked = path.join(TMP, 'locked.pdf'), g = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-sOwnerPassword=o', '-sUserPassword=u', '-sOutputFile=' + locked, PDF], { encoding: 'utf8' });
      if (g.status === 0 && fs.existsSync(locked)) { var lb = new Uint8Array(fs.readFileSync(locked)), lr = await PW.rewriteNumbers(lb, [edit(R, 'D10', '499.09')]); check('W6', 'encrypted', 'a password-protected copy (made here by ghostscript) is REFUSED by name (encrypted, or xref-stream), bytes unchanged', lr.ok === false && /^(encrypted|xref-stream)$/.test(lr.refused[0].reason) && lr.bytes === lb, lr.refused); say('    ' + lastLog(/^§PDF_WRITE-REFUSED/)); }
    } else say('  §PDFWR-NOTE W6 ghostscript is not installed: the encrypted copy was not judged');
  });

  await guard('W7', async function () {
    var n0 = CAP.length, S = await PW.rewriteNumbers(bytes, [edit(R, 'D28', '40,395.44')], { substitute: true }), line = CAP.slice(n0).filter(function (l) { return /^§PDFED-FONT-SUB/.test(l); })[0] || null, C = S.ok ? await reread(S.bytes) : { ok: false, R: { sheet: {}, map: {} } }, ch = S.changes[0] || {};
    say('  ' + line);
    check('W7', 'applied', 'with substitute: D28 -> 40,395.44 is written; the change carries fontSub { from LiberationSans-Bold, to LiberationSans, missing "5" }', S.ok && !!ch.fontSub && ch.fontSub.from === 'LiberationSans-Bold' && ch.fontSub.to === 'LiberationSans' && ch.fontSub.missing === '5', { ok: S.ok, refused: S.refused, fontSub: ch.fontSub });
    check('W7', 'stated', 'and it is said out loud: a §PDFED-FONT-SUB line names from, to and the missing digit', !!line && /from=LiberationSans-Bold/.test(line) && /to=LiberationSans /.test(line) && /missing="5"/.test(line) && /stated=true/.test(line), line);
    check('W7', 'reader', 'the re-read gives D28 = 40,395.44, right edge unchanged within ' + TOL + ' pt, every other cell (E28 in bold beside it) as before', C.ok && C.R.sheet.D28.text === '40,395.44' && near(C.R.map.D28.box[2], R.map.D28.box[2]) && othersSame(R, C.R, ['D28']).length === 0, { d28: C.R.sheet.D28, box: C.R.map.D28 && C.R.map.D28.box, was: R.map.D28.box, others: C.ok ? othersSame(R, C.R, ['D28']).slice(0, 3) : null });
    if (!HAVE_POPPLER) { say('  §PDFWR-NOTE W7 poppler is not installed: not judged there'); return; }
    var wb = S.ok ? pwords(S.bytes) : [], d28 = wordIn(wb, R.map.D28.box)[0], was = wordIn(BEFORE_W, R.map.D28.box)[0], e0 = wordIn(BEFORE_W, R.map.E28.box)[0], e1 = wordIn(wb, R.map.E28.box)[0];
    check('W7', 'poppler', 'poppler reads 40,395.44 in D28 with the same xMax; E28 (bold) has the same text and box: the bold font is back after the run', !!d28 && d28.w === '40,395.44' && near(d28.x1, was.x1) && !!e1 && e1.w === '40,392.44' && near(e1.x0, e0.x0) && near(e1.x1, e0.x1), { d28: d28, was: was, e28: e1, e28was: e0 });
    var fonts = cp.spawnSync('pdffonts', [tmpFile(S.bytes)], { encoding: 'utf8' }).stdout || '';
    check('W7', 'no-new-font', 'no font was added to the file: pdffonts lists the same 4 embedded subsets', (fonts.match(/\+/g) || []).length === 4, fonts);
  });

  await guard('W8', async function () {
    var snap = RR.toSnapshot(R), hist = [], g = await H.record(hist, null, snap, 'report-reader', '2026-11-27T01:00:00Z'); hist.push(g.entry);
    var rec = await PW.record(H, hist, snap, W.changes, 'clerk', '2026-11-27T02:00:00Z'), ops = rec.entry ? rec.entry.payload.ops : []; if (rec.entry) hist.push(rec.entry);
    check('W8', 'one-entry', 'the rewrite is ONE journal entry (seq 2) with one CELL_SET per applied change: Report!D10 498.09 -> 499.09 and Report!D28 40392.44 -> 40393.44', rec.verdict === 'RECORDED' && rec.entry.seq === 2 && ops.length === 2 && ops.every(function (o) { return o.op_type === 'CELL_SET' && o.sheet === 'Report'; }) && ops[0].cell === 'D10' && ops[0].before.v === 498.09 && ops[0].after.v === 499.09 && ops[1].cell === 'D28' && ops[1].before.v === 40392.44 && ops[1].after.v === 40393.44, ops);
    check('W8', 'typed-over', 'the total typed over a found SUM is flagged typedOverFormula (S9 rule H7); the plain cell D10 is not', ops.length === 2 && ops[1].typedOverFormula === true && !ops[0].typedOverFormula && ops[1].before.f === 'SUM(D6:D26)', ops);
    var v = K.verifyJournal([g.line, rec.line].join('\n'));
    check('W8', 'kernel-verify', 'the kernel\'s own verifyJournal accepts genesis + the rewrite entry (no second log format)', v.ok === true && v.entries === 2, v);
    var asof = H.asOf(hist, 2).Report || {}, off = B.ok ? Object.keys(B.R.sheet).filter(function (a) { return !asof[a] || asof[a].v !== B.R.sheet[a].v; }) : ['not re-read'];
    check('W8', 'replay-equals-file', 'the history replayed to its last entry holds the same VALUE as the re-read PDF at every one of the ' + cells.length + ' addresses', off.length === 0 && Object.keys(asof).length === cells.length, off.slice(0, 6));
    var bad = await PW.rewriteNumbers(bytes, [edit(R, 'D28', '40,395.44')]), none = await PW.record(H, hist, rec.snapshot, bad.changes, 'clerk', '2026-11-27T03:00:00Z');
    check('W8', 'refused-records-nothing', 'a refused rewrite (0 changes) records nothing: NO-OP, no entry', bad.ok === false && none.verdict === 'NO-OP' && none.entry === null && hist.length === 2, { ok: bad.ok, verdict: none.verdict });
  });

  await guard('W9', async function () {
    var st = struct(W.bytes), off = st.objs.filter(function (o) { return !new RegExp('^' + o.num + ' 0 obj').test(o.head); }).map(function (o) { return o.num + '@' + o.off + ' "' + o.head.slice(0, 10) + '"'; });
    check('W9', 'xref-exact', 'every one of the ' + st.objs.length + ' cross-reference entries points at its "N 0 obj"; the table lists ' + st.entries + ' entries as the source does', st.objs.length === ST.objs.length && off.length === 0 && st.entries === ST.entries && st.s.slice(st.xrefOff, st.xrefOff + 4) === 'xref', off.slice(0, 5));
    var out = stream(st, contentNum(st));
    check('W9', 'length-exact', '/Length of the rewritten stream (' + out.length + ') equals the bytes between stream and endstream (' + out.raw.length + ')', out.length === out.raw.length, { length: out.length, real: out.raw.length });
    say('§PDFWR-COST edits=2 bytesIn=' + bytes.length + ' bytesOut=' + W.bytes.length + ' delta=' + (W.bytes.length - bytes.length) + ' contentBytesIn=' + SRC.raw.length + ' contentBytesOut=' + out.raw.length + ' rewriteMs=' + ms + ' heapDeltaKB=' + heapKB + ' heapMB=' + Math.round(process.memoryUsage().heapUsed / 1048576));
    check('W9', 'cost', 'the cost line carries the size delta and a time', ms >= 0 && W.bytes.length > 0, ms);
    if (!HAVE_POPPLER) { say('  §PDFWR-NOTE W9 poppler is not installed: not judged there'); return; }
    var a = pinfo(bytes), b = pinfo(W.bytes), t = ptext(W.bytes);
    check('W9', 'pdfinfo', 'poppler pdfinfo opens the saved file: exit 0, no message, ' + a.pages + ' page as the source; pdftotext prints no message either', b.status === 0 && b.err === '' && b.pages === a.pages && a.pages === 1 && t.status === 0 && t.err === '', { info: b, textErr: t.err });
  });

  await guard('W10', async function () {
    if (!HAVE_POPPLER) { say('  §PDFWR-NOTE W10 poppler is not installed: the variants cannot be checked equal first, nothing judged'); return; }
    // (a) the same file, content stream Flate-compressed by node zlib
    var fl = variant(bytes, function (t) { return { data: zlib.deflateSync(Buffer.from(t, 'latin1')), flate: true }; }), stf = struct(fl), okv = ptext(fl), Af = await reread(fl);
    check('W10', 'flate-copy', 'the compressed copy (made here: content ' + SRC.raw.length + ' -> ' + stream(stf, contentNum(stf)).raw.length + ' bytes, FlateDecode) reads the same in poppler as the source and ADDS_UP in our reader', stream(stf, contentNum(stf)).flate && okv.err === '' && okv.text === BEFORE_TXT && Af.ok && Af.R.verdict === 'ADDS_UP', { err: okv.err, same: okv.text === BEFORE_TXT, verdict: Af.R.verdict });
    var Wf = await PW.rewriteNumbers(fl, [edit(Af.R, 'D10', '499.09'), edit(Af.R, 'D28', '40,393.44')]), Bf = Wf.ok ? await reread(Wf.bytes) : { ok: false, R: { sheet: {}, map: {} } };
    var sto = Wf.ok ? struct(Wf.bytes) : null, outf = sto ? stream(sto, contentNum(sto)) : { flate: false, text: '', dict: '' }, tf = Wf.ok ? ptext(Wf.bytes) : { text: '', err: 'not written' };
    check('W10', 'flate-round-trip', 'the edit round-trips on it: re-read D10 = 499.09, D28 = 40,393.44, the sum agrees and the stale row F10 is named, the other cells as before; poppler reads the new strings and no 498.09', Wf.ok && Bf.ok && Bf.R.sheet.D10.text === '499.09' && Bf.R.sheet.D28.text === '40,393.44' && Bf.R.verdict === 'DOES_NOT_ADD_UP' && /F10/.test(Bf.R.reason) && othersSame(Af.R, Bf.R, ['D10', 'D28']).length === 0 && count(tf.text, '499.09') === 1 && count(tf.text, '40,393.44') === 1 && count(tf.text, '498.09') === 0 && tf.err === '', { ok: Wf.ok, refused: Wf.refused, verdict: Bf.R.verdict, err: tf.err });
    var la = SRC.text.split('\n'), lb = outf.text.split('\n'), nd = 0; for (var i = 0; i < la.length; i++) if (la[i] !== lb[i]) nd++;
    check('W10', 'flate-kept', 'the saved stream is still FlateDecode, inflates with node zlib (not the engine), /Length exact, and differs from the source text in exactly 2 lines', outf.flate && outf.length === outf.raw.length && la.length === lb.length && nd === 2, { flate: outf.flate, length: outf.length, real: outf.raw && outf.raw.length, lines: [la.length, lb.length], differ: nd });
    // (b) D10 drawn as two runs: "49" then "8.09"
    var tab = fontTable(ST, 'LiberationSans'), whole = '[<' + hexOf(tab, '498.09') + '> 0] TJ', two = '[<' + hexOf(tab, '49') + '>] TJ\n[<' + hexOf(tab, '8.09') + '> 0] TJ';
    var sp = variant(bytes, function (t) { return { data: Buffer.from(t.replace(whole, two), 'latin1'), flate: false }; }), oks = ptext(sp), As = await reread(sp), runs = (await PW.listRuns(sp, 1)).filter(function (r) { return r.text === '49' || r.text === '8.09'; });
    check('W10', 'split-copy', 'the split copy (made here: D10\'s one TJ, unique in the source, cut into "49" and "8.09") reads the same in poppler as the source; the writer sees the two runs', count(SRC.text, whole) === 1 && oks.err === '' && oks.text === BEFORE_TXT && As.ok && As.R.sheet.D10.text === '498.09' && runs.length === 2, { unique: count(SRC.text, whole), err: oks.err, same: oks.text === BEFORE_TXT, d10: As.R.sheet.D10, runs: runs.length });
    var Ws = await PW.rewriteNumbers(sp, [edit(As.R, 'D10', '1,498.09')]), Bs = Ws.ok ? await reread(Ws.bytes) : { ok: false, R: { sheet: {}, map: {} } }, ts = Ws.ok ? ptext(Ws.bytes) : { text: '', err: 'not written' }, w0 = wordIn(BEFORE_W, R.map.D10.box)[0], w1 = Ws.ok ? pwords(Ws.bytes).filter(function (w) { return w.w === '1,498.09'; }) : [];
    check('W10', 'split-round-trip', 'a number in TWO runs is one cell: 498.09 -> 1,498.09 applied (runs=2), re-read 1,498.09 with the right edge kept and every other cell as before; poppler reads 1,498.09 once, same xMax, and its text has no error', Ws.ok && Ws.changes[0].runs === 2 && Bs.ok && Bs.R.sheet.D10.text === '1,498.09' && near(Bs.R.map.D10.box[2], As.R.map.D10.box[2]) && othersSame(As.R, Bs.R, ['D10']).length === 0 && count(ts.text, '1,498.09') === 1 && ts.err === '' && w1.length === 1 && near(w1[0].x1, w0.x1), { ok: Ws.ok, refused: Ws.refused, change: Ws.changes[0], d10: Bs.R.sheet.D10, box: Bs.R.map.D10, words: w1, was: w0 });
  });

  await guard('W11', async function () {
    if (!HAVE_GS || !HAVE_POPPLER) { say('  §PDFWR-NOTE W11 ghostscript or poppler is not installed: nothing judged'); return; }
    var f = path.join(TMP, 'gs.pdf'), g = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.4', '-sOutputFile=' + f, PDF], { encoding: 'utf8' });
    if (g.status !== 0 || !fs.existsSync(f)) { say('  §PDFWR-NOTE W11 ghostscript made no copy: nothing judged'); return; }
    var gb = new Uint8Array(fs.readFileSync(f)), Ag = await reread(gb), stg = struct(gb), cg = stream(stg, contentNum(stg)), runs = await PW.listRuns(gb, 1);
    say('  §PDFWR-NOTE W11 ghostscript copy: bytes=' + gb.length + ' objects=' + stg.objs.length + ' content flate=' + cg.flate + ' ' + cg.raw.length + ' bytes, Tj=' + count(cg.text, 'Tj') + ' TJ=' + count(cg.text, 'TJ') + ' Td=' + count(cg.text, ' Td') + ' runs=' + runs.length + ' (the source: 185 TJ, 0 Tj, 0 Td, hex strings; here literal strings, Tj and Td)');
    check('W11', 'copy', 'the ghostscript re-distilled copy (other operators, literal strings, compressed, /Length by reference) reads 144 cells and ADDS_UP in our reader', Ag.ok && Ag.R.verdict === 'ADDS_UP' && Object.keys(Ag.R.sheet).length === 144 && Ag.R.sheet.D10.text === '498.09', { verdict: Ag.R.verdict, cells: Object.keys(Ag.R.sheet).length });
    var Wg = await PW.rewriteNumbers(gb, [edit(Ag.R, 'D10', '499.09'), edit(Ag.R, 'D28', '40,393.44')]);
    say('  ' + lastLog(/^§PDF_WRITE ok=/));
    if (!Wg.ok) { check('W11', 'refused-by-name', 'the edit is REFUSED by name and the bytes are unchanged (never a silent wrong write)', Wg.refused.length > 0 && Wg.refused.every(function (r) { return !!r.reason; }) && Wg.bytes === gb, Wg.refused); say('  §PDFWR-NOTE W11 outcome=REFUSED ' + J(Wg.refused.map(function (r) { return r.reason; }))); return; }
    var Bg = await reread(Wg.bytes), tg = ptext(Wg.bytes), wa = pwords(gb), wb = pwords(Wg.bytes), moved = [], edited = 0, info = pinfo(Wg.bytes);
    wa.forEach(function (w, i) { var v = wb[i] || {}, ed = (w.w === '498.09' && v.w === '499.09') || (w.w === '40,392.44' && v.w === '40,393.44'); if (ed) edited++; if ((!ed && v.w !== w.w) || (!ed && !near(w.x0, v.x0)) || !near(w.x1, v.x1) || !near(w.y0, v.y0) || !near(w.y1, v.y1)) moved.push(w.w + ' -> ' + v.w); });
    check('W11', 'round-trip', 'the edit round-trips on it: re-read D10 = 499.09, D28 = 40,393.44, the stale row F10 named, the other cells as before', Bg.ok && Bg.R.sheet.D10.text === '499.09' && Bg.R.sheet.D28.text === '40,393.44' && Bg.R.verdict === 'DOES_NOT_ADD_UP' && /F10/.test(Bg.R.reason) && othersSame(Ag.R, Bg.R, ['D10', 'D28']).length === 0, { verdict: Bg.R.verdict, d10: Bg.R.sheet.D10, d28: Bg.R.sheet.D28, others: Bg.ok ? othersSame(Ag.R, Bg.R, ['D10', 'D28']).slice(0, 3) : null });
    check('W11', 'poppler', 'poppler: 499.09 once, 40,393.44 once, 498.09 gone, 40,392.44 once; the same ' + wa.length + ' words, 2 edited with their right edge kept, none moved; pdfinfo and pdftotext print no message', count(tg.text, '499.09') === 1 && count(tg.text, '40,393.44') === 1 && count(tg.text, '498.09') === 0 && count(tg.text, '40,392.44') === 1 && wa.length === wb.length && edited === 2 && moved.length === 0 && info.status === 0 && info.err === '' && tg.err === '', { counts: [count(tg.text, '499.09'), count(tg.text, '40,393.44'), count(tg.text, '498.09'), count(tg.text, '40,392.44')], words: [wa.length, wb.length], edited: edited, moved: moved.slice(0, 5), info: info, err: tg.err });
    say('  §PDFWR-NOTE W11 outcome=ROUND-TRIP bytesIn=' + gb.length + ' bytesOut=' + Wg.bytes.length);
  });

  await guard('W12', async function () {
    var SETS = [['D10 only', [edit(R, 'D10', '499.09')]], ['D10 + D28', E2], ['the consistent four', [edit(R, 'D10', '500.09'), edit(R, 'F10', '1,020.16'), edit(R, 'D28', '40,394.44'), edit(R, 'F28', '2.00')]]];
    for (var s of SETS) {
      var ap = PW.applyToItems(A.doc.items, s[1]), sheetV = RR.read(ap.pages), w = await PW.rewriteNumbers(bytes, s[1]), pdfV = w.ok ? (await reread(w.bytes)).R : { verdict: 'NOT-WRITTEN', reason: '' };
      check('W12', 'agree-' + s[0].replace(/\W+/g, '-'), s[0] + ': the edited SHEET (the reader\'s own rule on the edited input) and the re-read rewritten PDF give the same verdict and reason (' + pdfV.verdict + ')', ap.ok && w.ok && sheetV.verdict === pdfV.verdict && sheetV.reason === pdfV.reason && s[1].every(function (e) { return sheetV.sheet[e.cell].text === e.newText; }), { sheet: [sheetV.verdict, sheetV.reason], pdf: [pdfV.verdict, pdfV.reason] });
    }
    check('W12', 'source-untouched', 'applyToItems does not change the items it was given (D10 still reads 498.09 there)', A.doc.items[0].filter(function (i) { return i.s === '498.09'; }).length === 1 && A.doc.items[0].filter(function (i) { return i.s === '499.09'; }).length === 0, null);
    var col = function (c) { return cells.filter(function (a) { return a.replace(/\d+/, '') === c && R.sheet[a].t === 'n'; }).map(function (a) { return R.sheet[a].text; }); }, D = col('D'), F = col('F');
    var f = [PW.formatLike(D, '40393.44'), PW.formatLike(F, '-1466.15'), PW.formatLike(D, '0'), PW.formatLike(D, '499.091'), PW.formatLike(D, 'abc'), PW.formatLike(D, '1498.9'), PW.formatLike(F, '(5)')];
    var aD = PW.alignOf(R, 'D10'), fake = function (boxes) { var r = { sheet: {}, map: {} }; boxes.forEach(function (b, i) { r.sheet['A' + (i + 1)] = { t: 'n' }; r.map['A' + (i + 1)] = { box: [b[0], 0, b[1], 10] }; }); return r; };
    var aC = PW.alignOf(fake([[10, 30], [5, 35], [15, 25]]), 'A1'), aL = PW.alignOf(fake([[10, 30], [10, 40], [10, 22]]), 'A1'), aT = PW.alignOf(fake([[10, 30], [10, 30]]), 'A1');
    check('W12', 'align-of', 'alignOf reads the column from the source map: column D = right, decided (all ' + aD.cells + ' number cells share the right edge, fewer share the left or the centre); boxes sharing a centre = center; sharing a left edge = left; boxes of one width = right with decided:false (no evidence)', aD.align === 'right' && aD.decided === true && aD.right === aD.cells && aD.cells > 20 && aD.left < aD.right && aD.centre < aD.right && aC.align === 'center' && aC.decided && aL.align === 'left' && aL.decided && aT.align === 'right' && aT.decided === false, { D: aD, centre: aC, left: aL, tie: aT });
    check('W12', 'format-like', 'formatLike reads the column: 40393.44 -> "40,393.44", -1466.15 -> "(1,466.15)" (column F prints brackets), 0 -> "-" (column D prints a dash), 1498.9 -> "1,498.90", (5) -> "(5.00)"; 499.091 is refused too-many-decimals and abc not-a-number', F.some(function (x) { return x[0] === '('; }) && D.indexOf('-') >= 0 && f[0].text === '40,393.44' && f[1].text === '(1,466.15)' && f[2].text === '-' && f[3].ok === false && f[3].reason === 'too-many-decimals' && f[4].ok === false && f[4].reason === 'not-a-number' && f[5].text === '1,498.90' && f[6].text === '(5.00)', f);
  });

  // the sweep of W13, once, for any form of the corpus: conv(bytes) -> the bytes judged (identity for W13, the converter for W15)
  var SWEEP13 = null;
  async function corpusSweep(tag, conv) {
    var cs = tag ? 'W15' : 'W13';
    var files = JSON.parse(fs.readFileSync(path.join(PDFD, 'corpus/manifest.json'), 'utf8')).files.map(function (f) { return f.file; }), tot = { files: 0, cells: 0, ok: 0, refused: 0, okSub: 0, wrong: 0 }, reasons = {}, wrong = [], sq = function (t) { return String(t).replace(/\s+/g, ''); };
    var judge = async function (w, Rp, a, nw, p) {   // our reader, then poppler
      var d2 = await PO.open(pdfjs, w.bytes); if (!d2.ok) return 'did not re-open';
      var R2 = RR.read(d2.items, { page: p }); if (!R2.sheet[a] || R2.sheet[a].text !== nw) return 're-read ' + J(R2.sheet[a] && R2.sheet[a].text);
      if (!near(R2.map[a].box[2], Rp.map[a].box[2])) return 'right edge ' + Rp.map[a].box[2] + ' -> ' + R2.map[a].box[2];
      var oth = othersSame(Rp, R2, [a]); if (oth.length || Object.keys(R2.sheet).length !== Object.keys(Rp.sheet).length) return 'other cells changed: ' + oth.slice(0, 2).join(' | ');
      if (HAVE_POPPLER) { var got = wordIn(pwords(w.bytes, p), R2.map[a].box).sort(function (x, y) { return x.x0 - y.x0; }).map(function (x) { return x.w; }).join(''); if (sq(got) !== sq(nw)) return 'poppler reads ' + J(got) + ' in the box'; }
      return null;
    };
    for (var name of files) {
      var fb = await conv(new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus', name)))), d = await PO.open(pdfjs, fb), per = { cells: 0, ok: 0, okSub: 0, refused: {}, wrong: 0 };
      if (!d.ok) { say('  §PDFWR-NOTE ' + cs + ' ' + name + ' did not open: ' + d.named); continue; }
      for (var p = 1; p <= d.pages; p++) {
        var Rp = RR.read(d.items, { page: p }), nums = Object.keys(Rp.sheet).filter(function (a) { return Rp.sheet[a].t === 'n'; });
        for (var a of nums) {
          per.cells++; var old = Rp.sheet[a].text, m = /\d(?=\D*$)/.exec(old), nw = m ? old.slice(0, m.index) + ((Number(m[0]) + 1) % 10) + old.slice(m.index + 1) : '0.00', e = { cell: a, page: p, box: Rp.map[a].box, oldText: old, newText: nw }, w = await PW.rewriteNumbers(fb, [e]), why;
          if (w.ok) { why = await judge(w, Rp, a, nw, p); if (why) { per.wrong++; wrong.push(name + ' p' + p + ' ' + a + ' "' + old + '"->"' + nw + '": ' + why); } else per.ok++; continue; }
          var rs = w.refused[0] && w.refused[0].reason;
          if (!rs || w.bytes !== fb || w.changes.length) { per.wrong++; wrong.push(name + ' p' + p + ' ' + a + ': refused without a name, or the bytes changed'); continue; }
          per.refused[rs] = (per.refused[rs] || 0) + 1; reasons[rs] = reasons[rs] || { n: 0, eg: name + ' ' + a + ' "' + old + '"->"' + nw + '": ' + w.refused[0].message }; reasons[rs].n++;
          var ws = await PW.rewriteNumbers(fb, [e], { substitute: true });
          if (ws.ok) { why = await judge(ws, Rp, a, nw, p); if (why) { per.wrong++; wrong.push(name + ' p' + p + ' ' + a + ' (substituted): ' + why); } else per.okSub++; }
        }
      }
      var nref = Object.keys(per.refused).reduce(function (n, k) { return n + per.refused[k]; }, 0); if (per.cells) tot.files++; tot.cells += per.cells; tot.ok += per.ok; tot.okSub += per.okSub; tot.refused += nref; tot.wrong += per.wrong;
      say('§PDFWR-SWEEP' + tag + ' file=' + name + ' pages=' + d.pages + ' numberCells=' + per.cells + ' roundTrip=' + per.ok + ' refused=' + nref + ' ' + J(per.refused) + ' ofThoseRoundTripWithSubstitute=' + per.okSub + ' wrong=' + per.wrong);
    }
    say('§PDFWR-SWEEP' + tag + ' total corpusFiles=' + files.length + ' filesWithNumbers=' + tot.files + ' numberCells=' + tot.cells + ' roundTrip=' + tot.ok + ' refused=' + tot.refused + ' ofThoseRoundTripWithSubstitute=' + tot.okSub + ' wrong=' + tot.wrong + ' poppler=' + HAVE_POPPLER);
    Object.keys(reasons).forEach(function (k) { say('  §PDFWR-NOTE ' + cs + ' refused reason=' + k + ' n=' + reasons[k].n + ' e.g. ' + reasons[k].eg); });
    return { tot: tot, wrong: wrong, files: files.length, fileList: files };
  }
  await guard('W13', async function () {
    var SW = await corpusSweep('', function (b) { return b; }), tot = SW.tot, wrong = SW.wrong, files = SW.fileList; SWEEP13 = SW;
    if (!tot.cells) { say('  §PDFWR-NOTE W13 the corpus holds no number cell: nothing judged'); return; }
    check('W13', 'population', 'the corpus gives number cells to judge: ' + tot.cells + ' cells in ' + tot.files + ' of ' + files.length + ' PDFs (100 or more)', tot.cells >= 100 && tot.files >= 5, tot);
    check('W13', 'no-wrong-write', 'every one of the ' + tot.cells + ' edits either round-trips in both readers (' + tot.ok + ') or is refused by name with the bytes unchanged (' + tot.refused + '): 0 wrong writes', tot.wrong === 0 && tot.ok + tot.refused === tot.cells && tot.ok > 0, wrong.slice(0, 6));
    check('W13', 'with-substitute', 'of the ' + tot.refused + ' refused, ' + tot.okSub + ' round-trip once a stated substitution is allowed; the rest stay refused by name (0 wrong)', tot.wrong === 0 && tot.okSub <= tot.refused, tot);
  });

  // W14 REVIEW (SHEET_FRONT_DOOR §20.3): the four inputs the corpus does not hold, built here (no binary in git). An invalid fixture judges nothing: poppler must open each.
  await guard('W14', async function () {
    var mk = function (objs) {
      var out = '%PDF-1.4\n', off = {}, ns = Object.keys(objs).map(Number).sort(function (a, b) { return a - b; });
      ns.forEach(function (n) { off[n] = out.length; var o = objs[n]; out += n + ' 0 obj\n' + (typeof o === 'string' ? o : '<< /Length ' + o.stream.length + ' >>\nstream\n' + o.stream + '\nendstream') + '\nendobj\n'; });
      var size = ns[ns.length - 1] + 1, x = out.length; out += 'xref\n0 ' + size + '\n0000000000 65535 f \n';
      for (var n = 1; n < size; n++) out += ('0000000000' + (off[n] || 0)).slice(-10) + (off[n] ? ' 00000 n \n' : ' 00000 f \n');
      return new Uint8Array(Buffer.from(out + 'trailer\n<< /Size ' + size + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n', 'latin1'));
    };
    var HELV = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', PAGE = function (c) { return '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents ' + c + ' 0 R >>'; };
    var one = function (content, font, extra) { return mk(Object.assign({ 1: '<< /Type /Catalog /Pages 2 0 R >>', 2: '<< /Type /Pages /Kids [10 0 R] /Count 1 >>', 4: font || HELV, 5: { stream: content }, 10: PAGE(5) }, extra || {})); };
    var valid = function (key, b, pages) { if (!HAVE_POPPLER) { say('  §PDFWR-NOTE W14 poppler absent: fixture ' + key + ' not checked by an independent reader'); return true; } var i = pinfo(b); check('W14', key + '-fixture', 'poppler opens the ' + key + ' fixture made here: exit 0, ' + pages + ' page(s)', i.status === 0 && i.pages === pages, i); return i.status === 0 && i.pages === pages; };
    var live = async function (b) { return (await PW.listRuns(b, 1)); }, ed = function (r, o, n) { return { page: 1, cell: 'X1', box: [r.x0, r.y - 0.3, r.x1, r.y + 0.3], oldText: o, newText: n, align: 'left' }; };
    // plain words (SHEET_FRONT_DOOR P7): no message the page can show carries build jargon; judged on every string of the shipped files, comment lines left out
    var jar = []; ['pdf_write.js', 'edit_layer.js', 'pdf_history.js', 'pdf_open.js', 'index.html'].forEach(function (fn) { fs.readFileSync(path.join(PDFD, fn), 'utf8').split('\n').forEach(function (l, i) { if (/^\s*(\/\/|\*|<!--)/.test(l)) return; var m = l.replace(/\/\*.*?\*\//g, '').replace(/\s\/\/ .*$/, '').match(/'[^']*(slice [A-Z]\b|in this cut|phase P\d)[^']*'/); if (m) jar.push(fn + ':' + (i + 1) + ' ' + m[0].slice(0, 60)); }); });
    check('W14', 'plain-words', 'no on-screen message of the PDF page says "slice B", "in this cut" or "phase P7" (' + jar.length + ' found)', jar.length === 0, jar.slice(0, 5));
    // invisible: a mode-3 run (the hidden text of a scan) beside a drawn one
    var bi = one('BT /F1 12 Tf 100 700 Td (visible 55.00) Tj 3 Tr 0 -20 Td (123.00) Tj ET');
    if (valid('invisible', bi, 1)) {
      var ri = await live(bi), hid = ri.filter(function (r) { return r.text === '123.00'; })[0], vis = ri.filter(function (r) { return r.text === 'visible 55.00'; })[0];
      var wi = await PW.rewriteText(bi, [ed(hid, '123.00', '999.00')], { substitute: true }), wv = await PW.rewriteText(bi, [ed(vis, 'visible 55.00', 'visible 56.00')], { substitute: true });
      check('W14', 'invisible-locked', 'text of render mode 3 is locked "invisible-text" for the page and refused by the same name by the writer, bytes unchanged; the drawn run beside it stays writable and is written',
        !!hid && hid.lock === 'invisible-text' && !wi.ok && wi.refused[0].reason === 'invisible-text' && same(wi.bytes, bi) && !!vis && vis.lock === null && wv.ok && (!HAVE_POPPLER || /visible 56\.00/.test(ptext(wv.bytes).text)), { hid: hid && hid.lock, refused: wi.refused, vis: vis && vis.lock, wv: wv.ok });
    }
    // word gaps drawn as SPACING, not as space glyphs (justified text; found on real files, SHEET_FRONT_DOOR §22.5): read with their spaces, written back as the same gaps
    var bg = one('BT /F1 12 Tf 100 700 Td [(Hello) -300 (big) -300 (wor) 20 (ld)] TJ ET');
    if (valid('word-gaps', bg, 1)) {
      var rg = (await live(bg)).filter(function (r) { return r.n > 0; })[0], wg = await PW.rewriteText(bg, [ed(rg, rg.text, 'Hello new world')], { substitute: true }), sg = wg.ok ? Buffer.from(wg.bytes).toString('latin1') : '', tjg = (/\[[^\]]*\] TJ/.exec(sg) || [''])[0], pg2 = wg.ok && HAVE_POPPLER ? ptext(wg.bytes).text : '';
      check('W14', 'word-gaps-kept', 'a run whose two word gaps are spacing (-300, no space glyph) reads "Hello big world" (a kern of 20 is not a gap); "big" -> "new" is written with the SAME two gaps (' + tjg + ') and poppler reads "Hello new world"',
        !!rg && rg.text === 'Hello big world' && wg.ok && (tjg.match(/ -300 /g) || []).length === 2 && !/20(?![0-9])/.test(tjg.replace(/<[^>]*>/g, '').replace(/-300/g, '').split(' ').slice(0, 3).join(' ')) && (!HAVE_POPPLER || /Hello new world/.test(pg2)), { text: rg && rg.text, ok: wg.ok, refused: wg.refused && wg.refused[0], tj: tjg, poppler: pg2.trim() });
    }
    // subset: a one-byte WinAnsi font whose /Widths hold '.', 0, 1, 2, 3, 5 only (4 is in range at width 0, 7 is beyond LastChar)
    var FS = '<< /Type /Font /Subtype /TrueType /BaseFont /ABCDEF+Arial /Encoding /WinAnsiEncoding /FirstChar 46 /LastChar 53 /Widths [278 0 556 556 556 556 0 556] /FontDescriptor 6 0 R >>';
    var bs = one('BT /F1 12 Tf 100 700 Td (123.00) Tj ET', FS, { 6: '<< /Type /FontDescriptor /FontName /ABCDEF+Arial /Flags 32 /ItalicAngle 0 /Ascent 905 /Descent -212 /CapHeight 716 /StemV 80 /FontBBox [-665 -325 2000 1006] >>' });
    if (valid('subset', bs, 1)) {
      var rs = (await live(bs)).filter(function (r) { return r.n > 0; })[0], res = {};
      for (var nt of ['173.00', '143.00', '153.00']) { var w = await PW.rewriteText(bs, [ed(rs, '123.00', nt)], { substitute: true }), c = w.changes[0] || {}; res[nt] = { ok: w.ok, sub: c.fontSub ? c.fontSub.to : null, w0: c.x1Before - c.x0Before, w1: c.x1After - c.x0After, refused: w.refused[0] && w.refused[0].reason }; }
      var wide = 6.672 * 5 + 3.336;   // Helvetica at 12 pt: five digits of 556 and one period of 278 (Adobe AFM)
      check('W14', 'subset-missing-substituted', 'a digit the subset does not hold ("7" beyond LastChar, "4" at width 0) is written in a standard font, stated, at that font\'s width (' + wide.toFixed(2) + ' pt, not a glyph narrower)',
        ['173.00', '143.00'].every(function (k) { return res[k].ok && res[k].sub === 'Helvetica' && near(res[k].w1, wide, 0.02); }), res);
      check('W14', 'subset-carried-kept', 'a digit the subset holds ("5") is written in the font itself, no substitution, same width as before', res['153.00'].ok && res['153.00'].sub === null && near(res['153.00'].w1, res['153.00'].w0, 0.02), res['153.00']);
    }
    // shared: two pages on one content stream - what the page is offered must be what the writer writes
    var bsh = mk({ 1: '<< /Type /Catalog /Pages 2 0 R >>', 2: '<< /Type /Pages /Kids [10 0 R 11 0 R] /Count 2 >>', 4: HELV, 5: { stream: 'BT /F1 12 Tf 100 700 Td (123.00) Tj ET' }, 10: PAGE(5), 11: PAGE(5) });
    if (valid('shared', bsh, 2)) {
      var rsh = await live(bsh), wsh = await PW.rewriteText(bsh, [{ page: 1, cell: 'X1', box: [99, 141.7, 140, 142.3], oldText: '123.00', newText: '124.00', align: 'left' }], { substitute: true });
      check('W14', 'shared-offered-equals-writable', 'a page that shares its content stream: listRuns offers no run and names pageLock "shared-content"; the writer refuses by the same name',
        rsh.filter(function (r) { return !r.lock; }).length === 0 && !!rsh.pageLock && rsh.pageLock.reason === 'shared-content' && !wsh.ok && wsh.refused[0].reason === 'shared-content', { offered: rsh.length, pageLock: rsh.pageLock || null, refused: wsh.refused });
    }
    // reopen: 40 pages, one edit on page 7 - one page read, and every page equal to a full fresh open of the new bytes
    var N = 40, o4 = { 1: '<< /Type /Catalog /Pages 2 0 R >>', 4: HELV }, kids = [];
    for (var p = 0; p < N; p++) { o4[100 + 2 * p] = PAGE(101 + 2 * p); o4[101 + 2 * p] = { stream: 'BT /F1 10 Tf 1 0 0 1 60 700 Tm (Page ' + (p + 1) + ' account) Tj 1 0 0 1 420 700 Tm (' + (1000 + p) + '.00) Tj ET' }; kids.push((100 + 2 * p) + ' 0 R'); }
    o4[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>';
    var b4 = mk(o4);
    if (valid('reopen', b4, N)) {
      var prev = await PO.open(pdfjs, b4), r7 = (await PW.listRuns(b4, 7)).filter(function (r) { return r.text === '1006.00'; })[0];
      var w4 = await PW.rewriteText(b4, [{ page: 7, cell: 'X1', box: [r7.x0, r7.y - 0.3, r7.x1, r7.y + 0.3], oldText: '1006.00', newText: '1007.50', align: 'right' }], { substitute: true });
      var re = await PO.reopen(pdfjs, w4.bytes, prev, 7), fresh = await PO.open(pdfjs, w4.bytes), diff = [];
      for (var q = 0; q < N; q++) if (re.text[q] !== fresh.text[q] || J(re.items[q]) !== J(fresh.items[q])) diff.push(q + 1);
      say('  §PDFWR-NOTE W14 reopen pages=' + N + ' pagesRead=' + re.pagesRead + ' pagesDifferentFromFreshOpen=' + J(diff) + ' page7="' + String(re.text[6]).replace(/\s+/g, ' ') + '"');
      check('W14', 'reopen-one-page', 'after an edit on page 7 of ' + N + ' the reopen reads 1 page, and the text and runs of ALL ' + N + ' pages equal a full fresh open of the new bytes; page 7 shows 1007.50',
        w4.ok && re.ok && re.pagesRead === 1 && re.textDone === true && diff.length === 0 && /1007\.50/.test(re.text[6]) && !/1006\.00/.test(re.text[6]), { ok: w4.ok, pagesRead: re.pagesRead, diff: diff, p7: re.text[6] });
      var other = await PO.reopen(pdfjs, w4.bytes, { ok: true, textDone: true, pages: N - 1, text: [], items: [] }, 7);
      check('W14', 'reopen-falls-back', 'a previous reading with another page count is not carried: every page is read (' + N + ')', other.ok && other.pagesRead === N && other.text[6] === fresh.text[6], { pagesRead: other.pagesRead });
    }
  });

  // W15 XREF STREAMS (SHEET_FRONT_DOOR §22.3): PDF 1.5+ files that keep their cross-reference in a stream and their small objects in object streams. NO tool here writes
  //   such files, so the witness converts the corpus itself (convert(): its own reading, node zlib); poppler, pdf.js and ghostscript must open every fixture and read the text of the original.
  await guard('W15', async function () {
    var files = JSON.parse(fs.readFileSync(path.join(PDFD, 'corpus/manifest.json'), 'utf8')).files.map(function (f) { return f.file; }), sqz = function (t) { return String(t).replace(/\s+/g, ''); };
    var gsRun = function (b, dev) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=' + dev, dev === 'txtwrite' ? '-sOutputFile=-' : '-sOutputFile=/dev/null', tmpFile(b)], { encoding: 'utf8', maxBuffer: 1 << 26 }); return { status: o.status, said: dev === 'txtwrite' ? (o.stderr || '').replace(/Error: finalizing subclassing device while child refcount > 1\s*/g, '').trim() : ((o.stdout || '') + (o.stderr || '')).trim(), text: dev === 'txtwrite' ? o.stdout || '' : '' }; };
    var quiet = function (b) {   // the three independent readers on one file: exit codes, any word they say, and the text they read
      var i = pinfo(b), t = ptext(b), g = HAVE_GS ? gsRun(b, 'nullpage') : { status: 0, said: '' }, gt = HAVE_GS ? gsRun(b, 'txtwrite').text : '';
      return { pdfinfo: i.status, popplerWords: (i.err + t.err), gs: g.status, gsWords: g.said, text: sqz(t.text), gsText: sqz(gt), pages: i.pages };
    };
    var pdfjsOf = async function (b) { var mark = CAP.length, d = await PO.open(pdfjs, b), said = CAP.slice(mark).filter(function (l) { return /^(Warning|Error|Invalid|Unable)/i.test(l.trim()); }); return { ok: d.ok, pages: d.pages, text: sqz((d.text || []).join('')), said: said, doc: d }; };
    var T0 = Date.now(), CV = {}, base = {}, stat = { files: 0, objStreams: 0, packed: 0 }, bad = [];
    var needTools = !HAVE_POPPLER || !HAVE_GS;
    if (needTools) { say('  §PDFWR-NOTE W15 ' + (HAVE_POPPLER ? '' : 'poppler ') + (HAVE_GS ? '' : 'ghostscript ') + 'absent: the converted fixtures cannot be checked by all three independent readers, so W15 judges nothing'); CASES.W15 = CASES.W15 || { judged: 0, failed: 0 }; CASES.W15.inc = 'a reader is absent'; return; }
    // ── fixture-valid ──
    for (var name of files) {
      var ob = new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus', name))), cv = convert(ob), a0 = quiet(ob), a1 = quiet(cv.bytes), p0 = await pdfjsOf(ob), p1 = await pdfjsOf(cv.bytes), Xc = xsRead(cv.bytes), vv = Xc.valid();
      CV[name] = { orig: ob, conv: cv }; stat.files++; stat.objStreams += cv.objStreams; stat.packed += cv.packed;
      if (!(a1.pdfinfo === 0 && a1.popplerWords === '' && a1.gs === 0 && a1.gsWords === '' && a1.text.length > 20 && a1.text === a0.text && a1.gsText === a0.gsText && a1.gsText.length > 20 && p1.ok && p1.said.length === 0 && p1.text === p0.text && p1.text.length > 20 && p1.pages === p0.pages && vv.bad.length === 0 && vv.counts.t2 === cv.packed && cv.objStreams > 0))
        bad.push(name + ' ' + J({ a1: { info: a1.pdfinfo, words: a1.popplerWords, gs: a1.gs, gsWords: a1.gsWords, sameText: a1.text === a0.text, sameGsText: a1.gsText === a0.gsText }, pdfjs: { ok: p1.ok, said: p1.said.slice(0, 2), same: p1.text === p0.text }, own: vv.bad.slice(0, 2), t2: vv.counts.t2, packed: cv.packed }));
      say('  §PDFWR-NOTE W15 fixture ' + name + ' bytes=' + ob.length + '->' + cv.bytes.length + ' objStreams=' + cv.objStreams + ' packed=' + cv.packed + ' type2=' + vv.counts.t2 + ' type1=' + vv.counts.t1 + ' textChars=' + a1.text.length);
    }
    check('W15', 'fixture-valid', 'poppler (pdfinfo, pdftotext), pdf.js and ghostscript open each of the ' + files.length + ' converted corpus files without a word and read the same text as the original; the witness\'s own reader finds every offset, /Length and type-2 entry exact (' + stat.objStreams + ' object streams, ' + stat.packed + ' packed objects)',
      bad.length === 0 && stat.files === files.length && stat.objStreams >= files.length && stat.packed > 50, { bad: bad.slice(0, 3), stat: stat });
    if (bad.length) return;
    // ── reads: listRuns on the converted file == on the original, every page of every file ──
    var runsOf = async function (b, p) { try { return await PW.listRuns(b, p); } catch (e) { var r = []; r.threw = (e && e.named) || String(e); return r; } };   // a refusal is a result of this case, not a crash
    var cmp = { runs: 0, pages: 0, diff: [] };
    for (var nm of files) {
      var np = (await PO.open(pdfjs, CV[nm].orig)).pages;
      for (var pg = 1; pg <= np; pg++) {
        var ra = await runsOf(CV[nm].orig, pg), rb = await runsOf(CV[nm].conv.bytes, pg), pack = function (r) { return J({ runs: Array.prototype.slice.call(r), forms: r.forms, rotate: r.rotate, pageLock: r.pageLock, threw: r.threw }); };
        cmp.pages++; cmp.runs += ra.length; if (pack(ra) !== pack(rb)) cmp.diff.push(nm + ' p' + pg);
      }
    }
    check('W15', 'reads', 'listRuns on the converted file equals listRuns on the original (runs, boxes, locks, page lock) for every page of every corpus file: ' + cmp.pages + ' pages, ' + cmp.runs + ' runs', cmp.diff.length === 0 && cmp.runs >= 500 && cmp.pages >= 15, cmp);
    // ── sweep: the W13 sweep on the converted corpus: the same numbers as on the classic corpus ──
    var SW = await corpusSweep('-XS', function (b) { return convert(b).bytes; }), S13 = SWEEP13 && SWEEP13.tot, T = SW.tot;
    say('  §PDFWR-NOTE W15 sweep classic=' + J(S13) + ' converted=' + J(T));
    check('W15', 'sweep', 'the W13 sweep on the converted corpus: every number cell round-trips in both readers or is refused by name with the bytes unchanged, 0 wrong, and the SAME counts as on the classic corpus (' + (S13 ? S13.ok : '?') + ' round-trips of ' + (S13 ? S13.cells : '?') + ')',
      !!S13 && T.wrong === 0 && T.cells > 0 && T.ok > 0 && T.cells === S13.cells && T.ok === S13.ok && T.refused === S13.refused && T.okSub === S13.okSub && T.files === S13.files && SW.wrong.length === 0, { classic: S13, converted: T, wrong: SW.wrong.slice(0, 3) });
    // ── structure: one edit on the converted trial balance ──
    var TBc = CV['trial_balance_th.pdf'].conv, TBo = CV['trial_balance_th.pdf'].orig, XI = xsRead(TBc.bytes), WX = await PW.rewriteNumbers(TBc.bytes, E2), say15 = lastLog(/^§PDF_WRITE ok=/);
    say('  ' + say15);
    var XO = WX.ok ? xsRead(WX.bytes) : null, st15 = { ok: WX.ok };
    if (XO) {
      var oldX = Object.keys(XI.xrefObjs).map(Number), objstms = Object.keys(XI.ents).map(Number).filter(function (n) { return XI.ents[n].t === 1 && /\/Type\s*\/ObjStm/.test(XI.s.substr(XI.ents[n].off, 200)); });
      var stmSame = objstms.filter(function (n) { return XO.ents[n] && XO.ents[n].t === 1 && XI.same(XO, n); }).length;
      var t1 = Object.keys(XI.ents).map(Number).filter(function (n) { return XI.ents[n].t === 1 && oldX.indexOf(n) < 0 && objstms.indexOf(n) < 0; }), changed = t1.filter(function (n) { return !XO.ents[n] || XO.ents[n].t !== 1 || !XI.same(XO, n); });
      var t2 = Object.keys(XI.ents).map(Number).filter(function (n) { return XI.ents[n].t === 2; }), t2same = t2.filter(function (n) { return XO.ents[n] && XO.ents[n].t === 2 && XO.ents[n].stm === XI.ents[n].stm && XO.ents[n].idx === XI.ents[n].idx; }).length;
      var vo = XO.valid(), qo = quiet(WX.bytes), pj = await pdfjsOf(WX.bytes), re = await reread(WX.bytes);
      st15 = { objstms: objstms.length, stmSame: stmSame, type1Untouched: t1.length - changed.length, changed: changed, content: CN, type2: t2.length, type2Same: t2same, startxrefs: XO.startxrefs, tables: XO.tables, streams: XO.streams, prev: XO.prev, size: [XI.size, XO.size], oldXrefGone: oldX.every(function (n) { return !XO.ents[n] || XO.ents[n].t === 0; }), valid: vo.bad.slice(0, 3), counts: vo.counts, header: XO.s.slice(0, 8), poppler: [qo.pdfinfo, qo.popplerWords], gs: [qo.gs, qo.gsWords], pdfjs: pj.said.slice(0, 2), D10: re.R.sheet.D10 && re.R.sheet.D10.text, D28: re.R.sheet.D28 && re.R.sheet.D28.text };
      check('W15', 'structure', 'after the two edits on the converted trial balance: all ' + objstms.length + ' object streams byte-identical; every untouched type-1 object (' + (t1.length - changed.length) + ') byte-identical, only the content stream ' + CN + ' replaced; all ' + t2.length + ' type-2 entries unchanged; exactly ONE cross-reference, a stream, no /Prev, no table, the old one gone; every offset and /Length exact in the witness\'s own reader; poppler, pdf.js and ghostscript open it without a word and read 499.09 / 40,393.44',
        objstms.length >= 1 && stmSame === objstms.length && changed.length === 1 && changed[0] === CN && t1.length > 5 && t2.length >= 15 && t2same === t2.length && XO.startxrefs === 1 && XO.streams === 1 && XO.tables === 0 && XO.prev === 0 && !/\/XRefStm|\/Prev/.test(XO.s) && st15.oldXrefGone && XO.size === XI.size + 1 && vo.bad.length === 0 && vo.counts.t2 === t2.length && st15.header === '%PDF-1.5' &&
        qo.pdfinfo === 0 && qo.popplerWords === '' && qo.gs === 0 && qo.gsWords === '' && pj.ok && pj.said.length === 0 && re.ok && st15.D10 === '499.09' && st15.D28 === '40,393.44' && count(ptext(WX.bytes).text, '499.09') === 1 && count(ptext(WX.bytes).text, '498.09') === 0, st15);
    } else check('W15', 'structure', 'the two edits on the converted trial balance are written', false, { refused: WX.refused });
    // a packed object that has to change (a font added to a page whose resources live inside an object stream) comes out as an ordinary object
    var sub = null, tbR = (await reread(TBo)).R;
    for (var cc of Object.keys(tbR.sheet).filter(function (a) { return tbR.sheet[a].t === 'n'; })) {   // a cell whose new text needs a STANDARD font added (a new object, and the object that holds the page's fonts rewritten)
      for (var nt of ['\u20AC', '\u00E9']) { var e1 = edit(tbR, cc, nt + tbR.sheet[cc].text.slice(1)), w1 = await PW.rewriteText(TBc.bytes, [e1], { substitute: true }); if (w1.ok && w1.changes[0].fontSub && w1.changes[0].fontSub.standard) { sub = { e: e1, w: w1 }; break; } }
      if (sub) break;
    }
    if (!sub || !sub.w.ok) check('W15', 'packed-replaced-as-ordinary', 'a cell that needs a substituted font is written on the converted file', false, { found: !!sub });
    else {
      var XS = xsRead(sub.w.bytes), vs = XS.valid(),
        nowOrdinary = Object.keys(XI.ents).map(Number).filter(function (n) { return XI.ents[n].t === 2 && XS.ents[n] && XS.ents[n].t === 1; }), qs = quiet(sub.w.bytes), tsx = ptext(sub.w.bytes).text;
      check('W15', 'packed-replaced-as-ordinary', 'a font substitution changes objects that lived in an object stream: they come out as ordinary objects (' + nowOrdinary.length + ': ' + nowOrdinary.join(',') + '), the object streams stay byte-identical, one xref stream, everything exact, three readers silent, the new text read',
        nowOrdinary.length >= 1 && vs.bad.length === 0 && XS.startxrefs === 1 && XS.streams === 1 && XS.tables === 0 && Object.keys(XI.ents).map(Number).filter(function (n) { return XI.ents[n].t === 1 && /\/ObjStm/.test(XI.s.substr(XI.ents[n].off, 200)); }).every(function (n) { return XI.same(XS, n); }) && qs.pdfinfo === 0 && qs.popplerWords === '' && qs.gs === 0 && qs.gsWords === '' && sqz(tsx).indexOf(sqz(sub.e.newText.slice(1))) >= 0, { nowOrdinary: nowOrdinary, bad: vs.bad.slice(0, 3), poppler: [qs.pdfinfo, qs.popplerWords], gs: [qs.gs, qs.gsWords] });
    }
    // an xref stream with NO object stream and nothing in a type-2 entry to describe: the output is a classic table again (§22.2)
    var NP = convert(TBo, { pack: false }), XN = xsRead(NP.bytes), WN = await PW.rewriteNumbers(NP.bytes, E2), XNO = WN.ok ? xsRead(WN.bytes) : null, qn = WN.ok ? quiet(WN.bytes) : null;
    check('W15', 'no-type2-classic-table', 'an xref-stream file with no object stream (made here: ' + XN.streams + ' xref stream, 0 type-2 entries) is written back with a classic table and no xref stream: one table, one startxref, offsets exact, three readers silent',
      !!XNO && XN.streams === 1 && XN.tables === 0 && XN.valid().counts.t2 === 0 && XNO.tables === 1 && XNO.streams === 0 && XNO.startxrefs === 1 && XNO.valid().bad.length === 0 && qn.pdfinfo === 0 && qn.popplerWords === '' && qn.gs === 0 && qn.gsWords === '' && count(ptext(WN.bytes).text, '499.09') === 1, { ok: WN.ok, XN: [XN.streams, XN.tables], XNO: XNO && [XNO.tables, XNO.streams, XNO.startxrefs] });
    // ── hybrid: a classic table whose /XRefStm holds the type-2 entries (the table marks those objects free) ──
    var HY = convert(TBo, { hybrid: true }), XH = xsRead(HY.bytes), qh = quiet(HY.bytes), q0 = quiet(TBo), hv = XH.valid(), raH = await runsOf(HY.bytes, 1), raO = await runsOf(TBo, 1), WH = await PW.rewriteNumbers(HY.bytes, E2);
    var XHO = WH.ok ? xsRead(WH.bytes) : null, hs = XHO ? Object.keys(XH.ents).map(Number).filter(function (n) { return XH.ents[n].t === 1 && /\/ObjStm/.test(XH.s.substr(XH.ents[n].off, 200)); }) : [];
    check('W15', 'hybrid', 'a hybrid file (classic table + /XRefStm, made here; poppler, pdf.js and ghostscript read it: ' + hv.counts.t2 + ' type-2 entries come only from the stream) is read (same runs as the original) and written: one xref stream, no table, no /XRefStm, object streams byte-identical, offsets exact, three readers silent, 499.09 read',
      /\/XRefStm/.test(XH.s) && XH.tables === 1 && hv.bad.length === 0 && hv.counts.t2 >= 15 && qh.pdfinfo === 0 && qh.popplerWords === '' && qh.gs === 0 && qh.gsWords === '' && qh.text === q0.text && !raH.threw && raH.length > 0 && J(Array.prototype.slice.call(raH)) === J(Array.prototype.slice.call(raO)) &&
      !!XHO && XHO.streams === 1 && XHO.tables === 0 && XHO.startxrefs === 1 && !/\/XRefStm|\/Prev/.test(XHO.s) && XHO.valid().bad.length === 0 && hs.length >= 1 && hs.every(function (n) { return XH.same(XHO, n); }) && count(ptext(WH.bytes).text, '499.09') === 1 && (await reread(WH.bytes)).R.sheet.D10 && (await reread(WH.bytes)).R.sheet.D10.text === '499.09',
      { xrefStm: /\/XRefStm/.test(XH.s), tables: XH.tables, bad: hv.bad.slice(0, 2), t2: hv.counts.t2, ok: WH.ok, out: XHO && [XHO.streams, XHO.tables, XHO.startxrefs], quiet: [qh.pdfinfo, qh.popplerWords, qh.gs, qh.gsWords, qh.text === q0.text], sameRuns: J(Array.prototype.slice.call(raH)) === J(Array.prototype.slice.call(raO)), hs: hs.length, stmSame: hs.map(function (n) { return XH.same(XHO, n); }), outBad: XHO && XHO.valid().bad.slice(0, 2), rewritten: XHO && /\/XRefStm|\/Prev/.test(XHO.s) });
    // ── shapes met in REAL files (SHEET_FRONT_DOOR §22.4; found by editing the PDFs on a machine, not by a made fixture) ──
    //   (a) rows "type 1 at offset 0" for unused numbers: not an object, not a boundary (before: the file's header was cut off the output)
    var ZJ = convert(TBo, { junk: 2 }), qz = quiet(ZJ.bytes), WZ = await PW.rewriteNumbers(ZJ.bytes, E2), qzo = WZ.ok ? quiet(WZ.bytes) : null, hdr = function (b) { return Buffer.from(b.subarray(0, 9)).toString('latin1'); };
    check('W15', 'zero-offset-rows', 'an xref stream with 2 rows "type 1 at offset 0" (made here; three readers read it): the edit is written, the output begins with the same header as the input and holds it ONCE (no row taken for an object), three readers silent, 499.09 read once',
      qz.pdfinfo === 0 && qz.gs === 0 && qz.text === q0.text && WZ.ok && hdr(WZ.bytes) === hdr(ZJ.bytes) && /^%PDF-/.test(hdr(WZ.bytes)) && Buffer.from(WZ.bytes).toString('latin1').split('%PDF-').length - 1 === 1 && WZ.bytes.length < ZJ.bytes.length + 400 && !!qzo && qzo.pdfinfo === 0 && qzo.popplerWords === '' && qzo.gs === 0 && qzo.gsWords === '' && count(ptext(WZ.bytes).text, '499.09') === 1,
      { fixture: [qz.pdfinfo, qz.gs, qz.text === q0.text], ok: WZ.ok, refused: WZ.refused && WZ.refused[0], header: WZ.ok ? hdr(WZ.bytes) : null, out: qzo && [qzo.pdfinfo, qzo.popplerWords, qzo.gs, qzo.gsWords] });
    //   (b) a hybrid whose TABLE lists the packed objects as free (the real shape): they are taken from the stream, never dropped. This fixture's INPUT is not accepted by
    //       poppler / ghostscript (the real file's free-list could not be reproduced here), so only the engine's OUTPUT is judged by the three readers.
    var HF = convert(TBo, { hybrid: true, freeInTable: true }), XHF = xsRead(HF.bytes), WF = await PW.rewriteNumbers(HF.bytes, E2), XFO = WF.ok ? xsRead(WF.bytes) : null, qfo = WF.ok ? quiet(WF.bytes) : null, t2in = HF.packed;
    say('  §PDFWR-NOTE W15 hybrid-free-in-table: the INPUT fixture is not judged by an independent reader (poppler and ghostscript refuse it; the real file they accept could not be reproduced): its output is');
    check('W15', 'hybrid-free-in-table', 'a hybrid whose table marks its ' + t2in + ' packed objects FREE: every one is still reachable in the output (' + (XFO ? XFO.valid().counts.t2 : '?') + ' type-2 entries), three readers silent, same text but the edit, 499.09 read once',
      t2in >= 15 && WF.ok && !!XFO && XFO.valid().bad.length === 0 && XFO.valid().counts.t2 === t2in && !!qfo && qfo.pdfinfo === 0 && qfo.popplerWords === '' && qfo.gs === 0 && qfo.gsWords === '' && qfo.text.length === q0.text.length && count(ptext(WF.bytes).text, '499.09') === 1,
      { packed: t2in, ok: WF.ok, refused: WF.refused && WF.refused[0], t2out: XFO && XFO.valid().counts.t2, bad: XFO && XFO.valid().bad.slice(0, 2), out: qfo && [qfo.pdfinfo, qfo.popplerWords, qfo.gs, qfo.gsWords, qfo.text.length, q0.text.length] });
    //   (c) SHEET_FRONT_DOOR §38 B1 - a hybrid whose /XRefStm names object streams the FILE DOES NOT HOLD (a real 9 MB file: 15,681 such rows in 32 streams, rows of the streams
    //       themselves "type 1 at offset 0, gen 65535", one live reference into them: the catalog's /StructTreeRoot). poppler and ghostscript read it without a word; the engine refused it
    //       "object stream N is missing". MADE here (the real file cannot be committed): the corpus trial balance + 3 dead streams (9 dead type-2 rows) + a /StructTreeRoot into them.
    var DS = convert(TBo, { hybrid: true, dead: 3 }), XD = xsRead(DS.bytes), qd = quiet(DS.bytes), raD = await runsOf(DS.bytes, 1), WD = await PW.rewriteNumbers(DS.bytes, E2), XDO = WD.ok ? xsRead(WD.bytes) : null, qdo = WD.ok ? quiet(WD.bytes) : null;
    var deadIn = Object.keys(XD.ents).filter(function (n) { return XD.ents[n].t === 2 && !(XD.ents[XD.ents[n].stm] && XD.ents[XD.ents[n].stm].off > 0); }).length, liveStms = XDO ? Object.keys(XDO.ents).filter(function (n) { return XDO.ents[n].t === 1 && /\/ObjStm/.test(XDO.s.substr(XDO.ents[n].off, 200)); }) : [];
    say('  §PDFWR-NOTE W15 dead-object-streams: made hybrid ' + DS.bytes.length + ' bytes, ' + deadIn + ' type-2 rows name an object stream the file does not hold, ' + DS.packed + ' live packed objects; the catalog points /StructTreeRoot at a dead one');
    check('W15', 'dead-object-streams', 'a hybrid whose /XRefStm has ' + deadIn + ' type-2 rows naming object streams that are NOT in the file (made here; poppler and ghostscript read it silently, one live /StructTreeRoot reference into them): read (same runs as the original) and written, not refused "object stream is missing"; the output drops the dead rows (only the ' + DS.packed + ' live type-2 rows stay), live object streams byte-identical, offsets exact, three readers silent, 499.09 read once',
      deadIn === 9 && /\/StructTreeRoot\s+\d+\s+0\s+R/.test(XD.body(Number((/\/Root\s+(\d+)\s+0\s+R/.exec(XD.s.slice(XD.s.lastIndexOf('trailer'))) || [])[1]))) && qd.pdfinfo === 0 && qd.popplerWords === '' && qd.gs === 0 && qd.gsWords === '' && qd.text === q0.text && !raD.threw && raD.length > 0 && J(Array.prototype.slice.call(raD)) === J(Array.prototype.slice.call(raO)) &&
      WD.ok && !!XDO && XDO.valid().bad.length === 0 && XDO.valid().counts.t2 === DS.packed && liveStms.length >= 1 && liveStms.every(function (n) { return XD.same(XDO, n); }) && !!qdo && qdo.pdfinfo === 0 && qdo.popplerWords === '' && qdo.gs === 0 && qdo.gsWords === '' && count(ptext(WD.bytes).text, '499.09') === 1,
      { deadIn: deadIn, structRoot: /\/StructTreeRoot/.test(XD.body(Number((/\/Root\s+(\d+)\s+0\s+R/.exec(XD.s.slice(XD.s.lastIndexOf('trailer'))) || [])[1]))), fixture: [qd.pdfinfo, qd.popplerWords, qd.gs, qd.gsWords, qd.text === q0.text], threw: raD.threw, ok: WD.ok, refused: WD.refused && WD.refused[0], out: XDO && [XDO.streams, XDO.tables, XDO.valid().counts.t2, XDO.valid().bad.slice(0, 2)], quiet: qdo && [qdo.pdfinfo, qdo.popplerWords, qdo.gs, qdo.gsWords] });
    //   (c') a LIVE object stream that cannot be read stays a named refusal: its own row is a live type-1 row, but the object at that offset is not it
    var LS = convert(TBo, { hybrid: true }), XL = xsRead(LS.bytes), stm0 = Object.keys(XL.ents).map(Number).filter(function (n) { return XL.ents[n].t === 1 && /\/ObjStm/.test(XL.s.substr(XL.ents[n].off, 200)); })[0], WLr = null, LB = null;
    if (stm0 != null) { LB = new Uint8Array(LS.bytes); var nine = String(stm0).replace(/./g, '9'); for (var di = 0; di < nine.length; di++) LB[XL.ents[stm0].off + di] = 57; WLr = await PW.rewriteNumbers(LB, E2); }   // the object's number field becomes 99..: the row now points at an object that is not its own
    check('W15', 'live-object-stream-unreadable-refused', 'a live object stream whose object is damaged (its number overwritten, made here) is still refused by name and the bytes are unchanged (the dead-row rule reaches only streams the cross-reference itself calls free)',
      !!WLr && !WLr.ok && !!WLr.refused && WLr.refused.length > 0 && !!WLr.refused[0].reason && Buffer.from(WLr.bytes).equals(Buffer.from(LB)), { stm0: stm0, got: WLr && { ok: WLr.ok, refused: WLr.refused && WLr.refused[0] } });
    // ── newest wins: an incremental update (a newer xref stream with /Prev) puts an ordinary Info over the packed one ──
    var cvT = convert(TBo), PVb = appendUpdate(cvT, 'Newest Title'), XP = xsRead(PVb), qp = quiet(PVb), titleOf = function (b) { return (/Title:\s*(.*)/.exec(cp.spawnSync('pdfinfo', [tmpFile(b)], { encoding: 'utf8' }).stdout || '') || [])[1]; };
    var WP = await PW.rewriteNumbers(PVb, E2), XPO = WP.ok ? xsRead(WP.bytes) : null;
    check('W15', 'newest-wins', '/Prev: a file with an incremental xref-stream update (Info packed below, an ordinary Info above; title "' + (titleOf(TBo) || 'none') + '" -> "Newest Title") is read newest first and written with ONE xref stream, no /Prev: the Info is the newer one, in poppler too',
      XP.prev === 1 && XP.streams === 2 && XP.ents[cvT.infoNum] && XP.ents[cvT.infoNum].t === 1 && XP.valid().bad.length === 0 && titleOf(PVb) === 'Newest Title' && qp.pdfinfo === 0 && qp.popplerWords === '' && !!XPO && XPO.prev === 0 && XPO.streams === 1 && XPO.startxrefs === 1 && XPO.ents[cvT.infoNum].t === 1 && XPO.valid().bad.length === 0 && titleOf(WP.bytes) === 'Newest Title' && count(ptext(WP.bytes).text, '499.09') === 1,
      { prev: XP.prev, streams: XP.streams, info: XP.ents[cvT.infoNum], title: titleOf(PVb), ok: WP.ok, out: XPO && [XPO.prev, XPO.streams, XPO.startxrefs], outTitle: WP.ok ? titleOf(WP.bytes) : null });
    // ── history: embedFile on a converted file ──
    var HN = '_door_history.jsonl', d1 = 'one\n', d2 = 'one\ntwo\nthree\n', E1 = await PW.embedFile(TBc.bytes, HN, d1), rt = async function (b) { var o = await PO.open(pdfjs, b); return o.ok ? Object.keys(o.attachments).map(function (k) { return k + '=' + Buffer.from(o.attachments[k]).toString('utf8'); }) : null; };
    var E2b = E1.ok ? await PW.embedFile(E1.bytes, HN, d2) : { ok: false }, XE1 = E1.ok ? xsRead(E1.bytes) : null, XE2 = E2b.ok ? xsRead(E2b.bytes) : null, becameOrdinary = function (X0, X1) { return Object.keys(X0.ents).map(Number).filter(function (n) { return X0.ents[n].t === 2 && X1.ents[n] && X1.ents[n].t === 1; }); };
    var allStm = function (X) { return Object.keys(X.ents).map(Number).filter(function (n) { return X.ents[n].t === 1 && /\/Type\s*\/ObjStm/.test(X.s.substr(X.ents[n].off, 200)); }); };
    var r1 = E1.ok ? await rt(E1.bytes) : null, r2 = E2b.ok ? await rt(E2b.bytes) : null, q1 = E1.ok ? quiet(E1.bytes) : null, q2 = E2b.ok ? quiet(E2b.bytes) : null;
    check('W15', 'history', 'embedFile on a converted file: the history is inside (pdf.js reads it back), the object that held the attachment list, packed in an object stream, is now an ordinary object, saving again REPLACES it in place (one attachment, one /EmbeddedFile stream, new content), the object streams stay byte-identical, one xref stream, readers silent',
      E1.ok && E1.replaced === false && E2b.ok && E2b.replaced === true && J(r1) === J([HN + '=' + d1]) && J(r2) === J([HN + '=' + d2]) && becameOrdinary(XI, XE1).length >= 1 && XE1.valid().bad.length === 0 && XE2.valid().bad.length === 0 && XE1.streams === 1 && XE2.streams === 1 && XE1.tables + XE2.tables === 0 && XE2.startxrefs === 1 &&
      count(XE2.s, '/Type /EmbeddedFile') === 1 && allStm(XI).length >= 1 && allStm(XI).every(function (n) { return XI.same(XE1, n) && XI.same(XE2, n); }) && q1.pdfinfo === 0 && q1.popplerWords === '' && q2.pdfinfo === 0 && q2.popplerWords === '' && q2.gs === 0 && q2.gsWords === '',
      { e1: E1.ok && E1.replaced, e2: E2b.ok && E2b.replaced, r1: r1, r2: r2, became: XE1 && becameOrdinary(XI, XE1), bad: XE1 ? XE1.valid().bad.slice(0, 2) : null, refused: [E1.refused, E2b.refused] });
    // ── refused: a predictor this page does not know; an encrypted xref-stream file ──
    var TP = convert(TBo, { xpred: 2 }), ip = pinfo(TP.bytes), wp = await PW.rewriteNumbers(TP.bytes, E2), ep = await PW.embedFile(TP.bytes, HN, d1), lp = null; try { await PW.listRuns(TP.bytes, 1); } catch (e) { lp = e && e.named; }
    say('    ' + lastLog(/^§PDF_WRITE-REFUSED/));
    var encOut = path.join(TMP, 'owner_only.pdf'), ge = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.4', '-sOwnerPassword=o', '-sOutputFile=' + encOut, path.join(PDFD, 'corpus/trial_balance_th.pdf')], { encoding: 'utf8' }), EN = null, ien = null, we = null, le = null;
    if (ge.status === 0 && fs.existsSync(encOut)) { EN = convert(new Uint8Array(fs.readFileSync(encOut)), { pack: false }); ien = cp.spawnSync('pdfinfo', [tmpFile(EN.bytes)], { encoding: 'utf8' }); we = await PW.rewriteNumbers(EN.bytes, E2); try { await PW.listRuns(EN.bytes, 1); } catch (e) { le = e && e.named; } say('    ' + lastLog(/^§PDF_WRITE-REFUSED/)); }
    check('W15', 'refused', 'refused by name, bytes unchanged: (a) an xref stream with Predictor 2 (poppler opens it: pages ' + ip.pages + '): "predictor-not-supported" for the edit, listRuns and embedFile; (b) an encrypted file whose xref is a stream (ghostscript owner-password copy, converted here; poppler: ' + (ien ? (/Encrypted:\s+yes/.test(ien.stdout) ? 'Encrypted: yes' : 'not encrypted') : 'absent') + '): "encrypted"',
      ip.status === 0 && ip.pages === 1 && !wp.ok && wp.refused[0].reason === 'predictor-not-supported' && wp.bytes === TP.bytes && !ep.ok && ep.refused[0].reason === 'predictor-not-supported' && ep.bytes === TP.bytes && lp === 'predictor-not-supported' &&
      !!EN && ien.status === 0 && /Encrypted:\s+yes/.test(ien.stdout) && xsRead(EN.bytes).streams === 1 && !we.ok && we.refused[0].reason === 'encrypted' && we.bytes === EN.bytes && le === 'encrypted',
      { predictor: [ip.status, ip.pages, wp.ok, wp.refused[0] && wp.refused[0].reason, ep.refused && ep.refused[0] && ep.refused[0].reason, lp], encrypted: EN ? [ien.status, /Encrypted:\s+yes/.test(ien.stdout), we.ok, we.refused[0] && we.refused[0].reason, le] : 'no encrypted fixture' });
    // ── a second independent writer: ghostscript at -dCompatibilityLevel=1.7 (does THIS machine's gs write xref streams?) ──
    var g17 = path.join(TMP, 'gs17.pdf'), gg = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.7', '-sOutputFile=' + g17, path.join(PDFD, 'corpus/trial_balance_th.pdf')], { encoding: 'utf8' }), gver = (cp.spawnSync('gs', ['--version'], { encoding: 'utf8' }).stdout || '').trim();
    if (gg.status === 0 && fs.existsSync(g17)) {
      var g7 = new Uint8Array(fs.readFileSync(g17)), g7s = Buffer.from(g7).toString('latin1'), isStm = /\/Type\s*\/XRef\b/.test(g7s), isObjStm = /\/Type\s*\/ObjStm\b/.test(g7s);
      if (!isStm) say('  §PDFWR-NOTE W15 ghostscript ' + gver + ' at -dCompatibilityLevel=1.7 writes a classic cross-reference table (header ' + g7s.slice(0, 8) + ', no /Type /XRef, no object stream): no second independent writer of xref-stream files on this machine; the converter above is the only source of fixtures');
      else {
        var Rg = await runsOf(g7, 1), Wg7 = await PW.rewriteNumbers(g7, E2), Xg = xsRead(g7), Xgo = Wg7.ok ? xsRead(Wg7.bytes) : null;
        check('W15', 'gs-1.7', 'ghostscript ' + gver + ' at -dCompatibilityLevel=1.7 writes an xref stream' + (isObjStm ? ' and object streams' : '') + ': read, written back, offsets exact, three readers silent',
          Rg.length > 0 && Wg7.ok && Xg.streams >= 1 && Xgo.startxrefs === 1 && Xgo.valid().bad.length === 0 && quiet(Wg7.bytes).popplerWords === '' && count(ptext(Wg7.bytes).text, '499.09') === 1, { ok: Wg7.ok, refused: Wg7.refused });
      }
    } else say('  §PDFWR-NOTE W15 ghostscript did not write a -dCompatibilityLevel=1.7 copy: ' + J((gg.stderr || '').slice(0, 120)));
    say('  §PDFWR-NOTE W15 ms=' + (Date.now() - T0));
  });

  // W16 TOTALS FOLLOW (SHEET_FRONT_DOOR §30.2): a figure is changed and the totals the reader found HOLDING follow in the same write; fixtures made here (table_fixture.js), judged by our reader and by poppler.
  await guard('W16', async function () {
    var F = function (b) { return PO.open(pdfjs, b); }, texts = function (R) { var o = {}; Object.keys(R.sheet).forEach(function (a) { o[a] = R.sheet[a].text; }); return o; }, calls = function (since) { return CAP.slice(since).filter(function (l) { return /^§PDF_WRITE ok=/.test(l); }); };
    var B = ['0.10', '20.20', '300.30'], C = ['1.10', '22.20', '333.30'], rows = [['Rent', B[0], C[0]], ['Fees', B[1], C[1]], ['Tax', B[2], C[2]]];
    var mk = function (o) { return TF.ledger(Object.assign({ rows: rows, totals: [TF.sum(B), TF.sum(C)] }, o || {})); };
    var read = async function (b) { var d = await F(b); return { d: d, R: RR.read(d.items, { page: 1 }) }; };
    // ── the sample: D10 498.09 -> 499.09 ──
    var s0 = bytes, E = PW.figureEdits(R, 'D10', '499.09'), c0 = CAP.length, W = E.ok ? await PW.rewriteText(s0, E.edits, { substitute: true }) : { ok: false, refused: [E] }, wc = calls(c0);
    var Rs = W.ok ? (await read(W.bytes)).R : null, ops = E.edits.map(function (e) { return e.cell + '=' + e.newText + (e.f ? ' f=' + e.f : ''); });
    say('  §PDFWR-NOTE W16 sample follow: ' + ops.join(' | ') + ' · writer calls=' + wc.length);
    var marks = Rs ? Rs.checks.filter(function (c) { return c.kind === 'SUM' || c.kind === 'ROWCELL'; }) : [], new4 = { D10: '499.09', D28: '40,393.44', F10: '1,019.16', F28: '1.00' };
    check('W16', 'sample-follows', 'D10 498.09 -> 499.09: D28, F10 and F28 follow, in ONE writer call (4 ops, 3 carrying their formula SUM(D6:D26), C10+D10-E10, SUM(F6:F26)); the re-read says ADDS_UP with every mark green and the four new figures at their places',
      E.ok && J(E.followed) === J(['D28', 'F10', 'F28']) && E.edits.length === 4 && E.edits.filter(function (e) { return e.f; }).length === 3 && !E.edits[0].f && E.edits.filter(function (e) { return e.f === 'SUM(D6:D26)' || e.f === 'C10+D10-E10' || e.f === 'SUM(F6:F26)'; }).length === 3 &&
      W.ok && W.changes.length === 4 && wc.length === 1 && /edits=4 applied=4 refused=0/.test(wc[0]) && !!Rs && Rs.verdict === 'ADDS_UP' && marks.length >= 4 && marks.every(function (m) { return m.ok; }) && Object.keys(new4).every(function (a) { return Rs.sheet[a].text === new4[a]; }), { ok: E.ok, followed: E.followed, ops: ops, refused: W.refused, calls: wc.length, verdict: Rs && Rs.verdict });
    var oth = Rs ? othersSame(R, Rs, Object.keys(new4)) : ['not written'], pw0 = HAVE_POPPLER ? pwords(bytes) : [], pw1 = HAVE_POPPLER && W.ok ? pwords(W.bytes) : [], movedP = [], changedP = [];
    pw0.forEach(function (w, i) { var v = pw1[i] || {}; if (v.w !== w.w) changedP.push(w.w + '->' + v.w); else if (!near(w.x0, v.x0) && !near(w.x1, v.x1)) movedP.push(w.w); if (v.w === w.w && (!near(w.y0, v.y0) || !near(w.y1, v.y1))) movedP.push(w.w); });
    check('W16', 'nothing-else-moved', 'every other cell of our reader is the same text in the same box (' + (Object.keys(R.sheet).length - 4) + ' cells), and poppler reads the same ' + pw0.length + ' words with exactly the four figures changed (498.09, 40,392.44, 1,018.16, 0.00 -> the new ones), none moved',
      !oth.length && (!HAVE_POPPLER || (pw0.length === pw1.length && changedP.length === 4 && movedP.length === 0 && changedP.indexOf('498.09->499.09') >= 0 && changedP.indexOf('40,392.44->40,393.44') >= 0 && changedP.indexOf('1,018.16->1,019.16') >= 0)), { oth: oth.slice(0, 3), changed: changedP, moved: movedP.slice(0, 3) });
    // ── typing over a total: only that cell, nothing pushed into its rows ──
    var Et = PW.figureEdits(R, 'D28', '40400.44'), Wt = Et.ok ? await PW.rewriteText(bytes, Et.edits, { substitute: true }) : { ok: false }, Rt = Wt.ok ? (await read(Wt.bytes)).R : null;
    check('W16', 'typed-over-total', 'typing 40400.44 over the total D28: ONE op (D28 = 40,400.44), nothing followed, no row pushed; the re-read names D28 as not adding up and gives it no formula (typed over)',
      Et.ok && Et.edits.length === 1 && Et.followed.length === 0 && Et.edits[0].newText === '40,400.44' && Wt.ok && !!Rt && Rt.verdict === 'DOES_NOT_ADD_UP' && /D28/.test(Rt.reason) && !Rt.sheet.D28.f && othersSame(R, Rt, ['D28']).length === 0, { edits: Et.edits.map(function (e) { return e.cell; }), verdict: Rt && Rt.verdict, reason: Rt && Rt.reason });
    // ── a total that was wrong BEFORE is never followed, never repaired ──
    var bw = mk({ totals: ['321.60', TF.sum(C)] }), W0 = await read(bw), Eb = PW.figureEdits(W0.R, 'B3', '0.20'), Wb = Eb.ok ? await PW.rewriteText(bw, Eb.edits, { substitute: true }) : { ok: false }, Rb = Wb.ok ? (await read(Wb.bytes)).R : null;
    var Ec = PW.figureEdits(W0.R, 'C3', '2.10'), Wc = Ec.ok ? await PW.rewriteText(bw, Ec.edits, { substitute: true }) : { ok: false }, Rc = Wc.ok ? (await read(Wc.bytes)).R : null;
    check('W16', 'broken-stays', 'a fixture whose printed total B7 is off by 1.00 (321.60 for rows summing 320.60): a figure above it changes that figure ONLY (B3 0.10 -> 0.20), B7 stays 321.60 and red; a figure of the OTHER column (C3 1.10 -> 2.10) still moves its own total C7 (356.60 -> 357.60), B7 still untouched',
      W0.R.verdict === 'DOES_NOT_ADD_UP' && Eb.ok && J(Eb.followed) === '[]' && Eb.edits.length === 1 && !!Rb && Rb.sheet.B7.text === '321.60' && Rb.sheet.B3.text === '0.20' && Rb.verdict === 'DOES_NOT_ADD_UP' && /B7/.test(Rb.reason) &&
      Ec.ok && J(Ec.followed) === '["C7"]' && !!Rc && Rc.sheet.C7.text === '357.60' && Rc.sheet.B7.text === '321.60' && /B7/.test(Rc.reason) && !/C7/.test(Rc.reason), { b: Eb.followed, bText: Rb && Rb.sheet.B7.text, c: Ec.followed, cText: Rc && Rc.sheet.C7.text, reason: Rc && Rc.reason });
    // ── a followed total that cannot be written: the whole edit is refused, nothing changes ──
    var wide = TF.ledger({ rows: [['Rent', '0.10', '1.10'], ['Fees', '20.20', '22.20'], ['Tax', '79.30', '33.30']], totals: ['99.60', '56.60'], clip: [0] }), Wd = await read(wide), Ew = PW.figureEdits(Wd.R, 'B3', '0.50'), Ww = Ew.ok ? await PW.rewriteText(wide, Ew.edits, { substitute: true }) : { refused: [Ew] };
    check('W16', 'too-wide-refused', 'the total B7 (99.60) is clipped to its own width and the figure raises it to 100.00, one digit wider: the edit is refused by name does-not-fit for B7, the bytes handed back are the input (nothing half written)',
      Wd.R.verdict === 'ADDS_UP' && Ew.ok && J(Ew.followed) === '["B7"]' && Ww.ok === false && Ww.refused[0].reason === 'does-not-fit' && Ww.refused[0].cell === 'B7' && Ww.bytes === wide, { followed: Ew.followed, refused: Ww.refused });
    // ── exact decimals: cents that floats get wrong ──
    var cf = mk(), Cd = await read(cf), trap = String(320.6 + 0.1), traps = trap !== '320.7', bad = [], done = 0, cells = ['B3', 'B4', 'B5', 'C3', 'C4', 'C5'];
    for (var cc of cells) for (var dl of ['0.10', '0.20', '0.30', '1.10', '2.20', '-0.10']) {
      var old = Cd.R.sheet[cc].text, nv = TF.money(TF.cents(old) + TF.cents(dl)); if (TF.cents(nv) < 0) continue;
      var Ex = PW.figureEdits(Cd.R, cc, nv), col = cc[0], rowsN = ['3', '4', '5'], want = TF.money(rowsN.reduce(function (a, r) { return a + TF.cents(r === cc.slice(1) ? nv : Cd.R.sheet[col + r].text); }, 0)); done++;
      if (!Ex.ok || Ex.followed.length !== 1 || Ex.followed[0] !== col + '7' || Ex.edits[1].newText !== want) bad.push(cc + '+' + dl + ': ' + J(Ex.ok ? Ex.edits.map(function (e) { return e.newText; }) : [Ex.reason, Ex.message]) + ' want ' + want);
    }
    var Ew2 = PW.figureEdits(Cd.R, 'B3', '0.20'), Ww2 = Ew2.ok ? await PW.rewriteText(cf, Ew2.edits, { substitute: true }) : { ok: false }, Rw2 = Ww2.ok ? (await read(Ww2.bytes)).R : null;
    say('  §PDFWR-NOTE W16 float trap: 320.60 + 0.10 in floats is ' + trap + ' (a naive writer prints that or refuses it); the followed total here is ' + (Ew2.ok && Ew2.edits[1] ? Ew2.edits[1].newText : '(none followed)'));
    check('W16', 'exact-cents', 'cents that floats get wrong (320.60 + 0.10 = ' + trap + ' in a float): ' + done + ' edits of every figure of the fixture by 0.10 / 0.20 / 0.30 / 1.10 / 2.20 / -0.10 give each followed total EXACTLY the witness\'s own integer-cent sum, 0 off; written and re-read B7 = 320.70',
      traps && done >= 30 && bad.length === 0 && !!Rw2 && Rw2.sheet.B7.text === '320.70' && Rw2.verdict === 'ADDS_UP', { traps: traps, done: done, bad: bad.slice(0, 3), b7: Rw2 && Rw2.sheet.B7 && Rw2.sheet.B7.text });
    // ── a loop in the formulas is refused by name, not looped on ──
    var box = function (i) { return [10 * i, 10, 10 * i + 8, 20]; }, S = { B1: { v: 1, t: 'n', text: '1.00' }, C1: { v: 1, t: 'n', text: '1.00' }, E1: { v: 1, t: 'n', text: '1.00' } }, M = { B1: { page: 1, box: box(1) }, C1: { page: 1, box: box(2) }, E1: { page: 1, box: box(3) } };
    var loop = { sheet: S, map: M, checks: [{ kind: 'ROW', target: 'B', ok: true, terms: [{ col: 'C', k: 1 }, { col: 'E', k: 1 }], body: [1] }, { kind: 'ROW', target: 'C', ok: true, terms: [{ col: 'B', k: 1 }], body: [1] }] }, El = PW.figureEdits(loop, 'E1', '5.00');
    check('W16', 'loop-refused', 'two formulas that read each other (B1 = C1 + E1, C1 = B1) and a figure that feeds them: refused by name formulas-loop, no edit handed out', El.ok === false && El.reason === 'formulas-loop' && El.edits.length === 0, El);
  });


  // W17 CURRENCY MARK KEPT ON WRITE (SHEET_FRONT_DOOR §36 R-A): a figure printed with a currency mark is now a number, so it can be typed over and a total can follow it. The write must put
  //   the mark back (side, space, sign / bracket as the cell printed it) on the figure AND on every followed total; a write that drops it would silently change what the document says.
  await guard('W17', async function () {
    var F = function (b) { return PO.open(pdfjs, b); }, read = async function (b) { var d = await F(b); return { d: d, R: RR.read(d.items, { page: 1 }) }; }, T0 = ['0.10', '20.20', '300.30'];
    var rowsM = [['Rent', 'RM 0.10', 'RM 1.10'], ['Fees', 'RM 20.20', 'RM 22.20'], ['Tax', 'RM 300.30', 'RM 333.30']], tot = ['RM 320.60', 'RM 356.60'], fx = TF.ledger({ exact: true, rows: rowsM, totals: tot }), W0 = await read(fx);
    var E = PW.figureEdits(W0.R, 'B3', '0.20'), Wr = E.ok ? await PW.rewriteText(fx, E.edits, { substitute: true }) : { ok: false, refused: [E] }, Rr = Wr.ok ? (await read(Wr.bytes)).R : null, pt = Wr.ok ? ptext(Wr.bytes).text : '';
    say('  §PDFWR-NOTE W17 marked fixture: ' + J(E.edits.map(function (e) { return e.cell + ' ' + e.oldText + ' -> ' + e.newText; })) + ' followed=' + J(E.followed));
    check('W17', 'mark-kept-and-total-follows', 'RM 0.10 -> 0.20 typed over a marked figure: the edit is "RM 0.20", the marked total B7 follows as "RM 320.70" (the mark put back on the followed total too), one writer call; the re-read says ADDS_UP, both cells keep cur=RM',
      W0.R.verdict === 'ADDS_UP' && E.ok && E.edits.length === 2 && E.edits[0].newText === 'RM 0.20' && E.edits[1].newText === 'RM 320.70' && J(E.followed) === '["B7"]' && Wr.ok && !!Rr && Rr.verdict === 'ADDS_UP' && Rr.sheet.B3.text === 'RM 0.20' && Rr.sheet.B7.text === 'RM 320.70' && Rr.sheet.B3.cur === 'RM' && Rr.sheet.B7.cur === 'RM', { ok: E.ok, edits: E.edits.map(function (e) { return e.newText; }), refused: Wr.refused, verdict: Rr && Rr.verdict });
    var lines = pt.split('\n');
    check('W17', 'poppler-reads-it', 'poppler (pdftotext -raw) on the written file reads "RM 0.20" and "RM 320.70" and no bare "0.20" / "320.70" without the mark, and the old figures are gone', HAVE_POPPLER ? /RM 0\.20/.test(pt) && /RM 320\.70/.test(pt) && !/RM 0\.10/.test(pt) && !/RM 320\.60/.test(pt) && lines.filter(function (l) { return /(^|[^M] )0\.20\b/.test(l) && !/RM 0\.20/.test(l); }).length === 0 : null, { raw: pt.split('\n').slice(0, 14) });
    var Es = PW.figureEdits(W0.R, 'B3', '0.10');
    check('W17', 'same-figure-is-same', 'typing the figure already there (0.10 over RM 0.10) is "unchanged", not an edit that drops the mark', Es.ok && Es.same === true && Es.edits.length === 0, Es);
    var sfx = TF.ledger({ exact: true, rows: [['Rent', '0.10 MYR', '(1.10 MYR)'], ['Fees', '20.20 MYR', '22.20 MYR'], ['Tax', '300.30 MYR', '333.30 MYR']], totals: ['320.60 MYR', '354.40 MYR'] }), S0 = await read(sfx);
    var Ex = PW.figureEdits(S0.R, 'C3', '(2.10)'), Wx = Ex.ok ? await PW.rewriteText(sfx, Ex.edits, { substitute: true }) : { ok: false, refused: [Ex] }, Rx = Wx.ok ? (await read(Wx.bytes)).R : null;
    check('W17', 'suffix-and-bracket', 'a mark AFTER the figure and a bracket: (1.10 MYR) -> (2.10) is written "(2.10 MYR)" (mark inside the bracket as printed), the followed total "353.40 MYR" keeps its side; re-read ADDS_UP',
      S0.R.verdict === 'ADDS_UP' && Ex.ok && Ex.edits[0].newText === '(2.10 MYR)' && Ex.edits[1] && Ex.edits[1].newText === '353.40 MYR' && !!Rx && Rx.verdict === 'ADDS_UP' && Rx.sheet.C3.cur === 'MYR' && Rx.sheet.C7.text === '353.40 MYR', { ok: Ex.ok, edits: Ex.edits && Ex.edits.map(function (e) { return e.newText; }), refused: Wx.refused, verdict: Rx && Rx.verdict });
    var Eb = PW.figureEdits(W0.R, 'B4', '-5.00'), neg = Eb.ok ? Eb.edits[0].newText : null;
    check('W17', 'sign-with-mark', 'a negative typed over a marked figure keeps the mark: RM 20.20 -> -5.00 is written "-RM 5.00" (the sign outside the mark, the default when the old text had no sign)', neg === '-RM 5.00', { neg: neg, reason: Eb.reason, message: Eb.message });
    check('W17', 'typed-with-mark-refused', 'a typed text that is not a plain figure ("RM 0.20", "0.20 MYR") is refused by name not-a-number, nothing handed out (the page types a figure; the cell keeps its own mark)', ['RM 0.20', '0.20 MYR'].every(function (t) { var e = PW.figureEdits(W0.R, 'B3', t); return e.ok === false && e.reason === 'not-a-number' && e.edits.length === 0; }), null);
  });

  // W18 ONE NUMBER STYLE PER DOCUMENT (SHEET_FRONT_DOOR §36 R-A2): a document printed 1.234,56 is read as numbers, so its figures can be typed over and its totals follow. The write must print the
  //   typed figure and every followed total back in THE DOCUMENT'S style (comma decimals, dot thousands, the mark where it sat); a figure typed in the OTHER style is refused by name (a typed 0,20 in a
  //   dot document was read as 20 and written as 20 - a silent wrong figure).
  await guard('W18', async function () {
    var read = async function (b) { var d = await PO.open(pdfjs, b); return { d: d, R: RR.read(d.items, { page: 1 }) }; }, nz = function (l) { return l.replace(/\s+/g, ' ').trim(); }, fe = function (R, c, t) { try { return PW.figureEdits(R, c, t); } catch (e) { return { ok: false, reason: 'threw: ' + String(e && e.message).slice(0, 80), edits: [], followed: [] }; } }, tx = function (E, i) { return E && E.edits && E.edits[i] ? E.edits[i].newText : null; };   // a mutant that breaks an edit must make a check FAIL, not crash it
    var fx = TF.ledger({ exact: true, rows: [['Rent', '1.000,10', '1,10'], ['Fees', '20,20', '22,20'], ['Tax', '300,30', '333,30']], totals: ['1.320,60', '356,60'] }), C0 = await read(fx);
    check('W18', 'comma-page-is-numbers', 'the comma-style fixture is read as numbers (style=comma, B3 = 1000.10) and ADDS_UP: without the document style the writer has no figure to follow', C0.R.style === 'comma' && C0.R.sheet.B3 && C0.R.sheet.B3.t === 'n' && C0.R.sheet.B3.v === 1000.1 && C0.R.verdict === 'ADDS_UP', { style: C0.R.style, verdict: C0.R.verdict, b3: C0.R.sheet.B3 });
    var E = fe(C0.R, 'B4', '25,20'), Wr = E.ok ? await PW.rewriteText(fx, E.edits, { substitute: true }) : { ok: false, refused: [E] }, Rr = Wr.ok ? (await read(Wr.bytes)).R : null, pt = Wr.ok ? ptext(Wr.bytes).text : '';
    say('  §PDFWR-NOTE W18 comma fixture: ' + J((E.edits || []).map(function (e) { return e.cell + ' ' + e.oldText + ' -> ' + e.newText; })) + ' followed=' + J(E.followed) + ' reason=' + (E.reason || ''));
    check('W18', 'total-follows-in-comma-style', 'B4 20,20 -> typed 25,20: the edit is "25,20" and the total B7 follows as "1.325,60" (dot thousands, comma decimals), ONE writer call; the re-read says ADDS_UP with the same style', E.ok && E.edits.length === 2 && tx(E, 0) === '25,20' && tx(E, 1) === '1.325,60' && J(E.followed) === '["B7"]' && Wr.ok && !!Rr && Rr.verdict === 'ADDS_UP' && Rr.style === 'comma' && Rr.sheet.B7.text === '1.325,60', { ok: E.ok, edits: (E.edits || []).map(function (e) { return e.newText; }), reason: E.reason, verdict: Rr && Rr.verdict });
    var lines = pt.split('\n').map(nz);
    check('W18', 'poppler-reads-comma-style', 'poppler (pdftotext -raw) on the written file reads "25,20" and "1.325,60", the old "20,20" / "1.320,60" are gone, and no dot-style figure ("1,325.60", "25.20") was written', HAVE_POPPLER ? /\b25,20\b/.test(pt) && /\b1\.325,60\b/.test(pt) && !/\b20,20\b/.test(pt) && !/1\.320,60/.test(pt) && !/1,325\.60|25\.20/.test(pt) && lines.filter(function (l) { return /^Fees/.test(l); }).length === 1 : null, { raw: lines.slice(0, 12) });
    var Eg = fe(C0.R, 'B3', '2.000,10'), Ea = fe(C0.R, 'B3', '1.234'), Ec = fe(C0.R, 'C3', '1,20');
    check('W18', 'grouping-and-ambiguous', 'a typed 2.000,10 keeps its dot thousands and the total follows to 2.320,60; a typed 1.234 (ambiguous) is 1234 in a comma document: written 1.234,00, the total 1.554,50 (not 1,234)', Eg.ok && tx(Eg, 0) === '2.000,10' && tx(Eg, 1) === '2.320,60' && Ea.ok && tx(Ea, 0) === '1.234,00' && tx(Ea, 1) === '1.554,50', { eg: Eg.edits && Eg.edits.map(function (e) { return e.newText; }), ea: Ea.edits && Ea.edits.map(function (e) { return e.newText; }), reason: Ea.reason });
    check('W18', 'exact-cents', 'exact decimals in comma style: C3 1,10 -> 1,20 makes the total 356,70 (a float gives 356,70000000000005)', Ec.ok && tx(Ec, 1) === '356,70', Ec.edits && Ec.edits.map(function (e) { return e.newText; }));
    var Ew = fe(C0.R, 'B4', '0.20'), Ew2 = fe(C0.R, 'B4', '.5');
    check('W18', 'dot-typed-in-comma-refused', 'a figure typed in the other style (0.20, .5) in a comma document is refused by name wrong-style, nothing handed out, never read as 20 or 5', [Ew, Ew2].every(function (e) { return e.ok === false && e.reason === 'wrong-style' && e.edits.length === 0; }), [Ew.reason, Ew2.reason]);
    var dx = TF.ledger({ exact: true, rows: [['Rent', '1,000.10', '1.10'], ['Fees', '20.20', '22.20'], ['Tax', '300.30', '333.30']], totals: ['1,320.60', '356.60'] }), D0 = await read(dx);
    var Ed = fe(D0.R, 'B4', '0,20'), Ed2 = fe(D0.R, 'B4', '12,5'), Ek = fe(D0.R, 'B4', '0.20'), Ek2 = fe(D0.R, 'B4', '1,234');
    check('W18', 'comma-typed-in-dot-refused', 'in a DOT document a typed 0,20 (and 12,5) is refused by name wrong-style - it was read as 20 and written as 20 - while 0.20 and 1,234 are still written (the refusal is not a refuse-everything)', D0.R.style === 'dot' && [Ed, Ed2].every(function (e) { return e.ok === false && e.reason === 'wrong-style' && e.edits.length === 0; }) && Ek.ok && tx(Ek, 0) === '0.20' && tx(Ek, 1) === '1,300.60' && Ek2.ok && tx(Ek2, 0) === '1,234.00', { style: D0.R.style, ed: Ed.reason, ed2: Ed2.reason, ek: Ek.edits && Ek.edits.map(function (e) { return e.newText; }), ek2: Ek2.edits && Ek2.edits.map(function (e) { return e.newText; }) });
    var mx = TF.ledger({ exact: true, rows: [['Rent', '10,10 MYR', '1,10 MYR'], ['Fees', '20,20 MYR', '22,20 MYR'], ['Tax', '300,30 MYR', '333,30 MYR']], totals: ['330,60 MYR', '356,60 MYR'] }), M0 = await read(mx), Em = fe(M0.R, 'B3', '10,20');
    var Wm = Em.ok ? await PW.rewriteText(mx, Em.edits, { substitute: true }) : { ok: false, refused: [Em] }, Rm = Wm.ok ? (await read(Wm.bytes)).R : null;
    check('W18', 'mark-and-comma', 'a comma figure with a mark AFTER it (10,10 MYR): typed 10,20 is written "10,20 MYR", the followed total "330,70 MYR" keeps both its style and its mark; the re-read ADDS_UP', M0.R.style === 'comma' && M0.R.verdict === 'ADDS_UP' && Em.ok && tx(Em, 0) === '10,20 MYR' && tx(Em, 1) === '330,70 MYR' && !!Rm && Rm.verdict === 'ADDS_UP' && Rm.sheet.B7.cur === 'MYR', { style: M0.R.style, edits: Em.edits && Em.edits.map(function (e) { return e.newText; }), reason: Em.reason, verdict: Rm && Rm.verdict });
    var fl = [PW.formatLike(['1.234,56', '10,50'], '0,20', 'comma'), PW.formatLike(['1.234,56', '10,50'], '1234,5', 'comma'), PW.formatLike(['1,234.56', '10.50'], '0.2'), PW.formatLike(['1,234.56', '10.50'], '1234.5', 'dot')].map(function (x) { return x.text || x.reason; });
    check('W18', 'formatlike-unit', 'formatLike(column, typed, style): comma 0,20 -> "0,20"; comma 1234,5 -> "1.234,50"; (no style = dot, as before) 0.2 -> "0.20"; dot 1234.5 -> "1,234.50"', J(fl) === J(['0,20', '1.234,50', '0.20', '1,234.50']), fl);
  });


  // W19 CENTRED COLUMN (SHEET_FRONT_DOOR §38 A1): `20 Stk` -> `3 Stk` in a centred column of equal-width cells was written on the old RIGHT edge (alignOf broke the tie right), ~2 pt off the centre, and the
  //   column stopped reading as numbers. Fixtures made here (table_fixture.js `centre`), the position read by poppler's own boxes (pdftotext -bbox), never the engine's.
  await guard('W19', async function () {
    var read = async function (b) { var d = await PO.open(pdfjs, b); return { d: d, R: RR.read(d.items, { page: 1 }) }; }, hdr = ['PCS', 'Price'];
    var word = function (bytes, t, near) { var ws = pwords(bytes, 1).filter(function (w) { return w.w === t && Math.abs((w.y0 + w.y1) / 2 - near) < 3; }); return ws[0] || null; };
    var centreOf = function (w) { return (w.x0 + w.x1) / 2; };
    var cases = [['one-row', [['Bolts', '20', '1.50']], [null, '1.50']], ['three-rows-of-one-width', [['Bolts', '20', '1.50'], ['Nuts', '10', '2.50'], ['Pins', '35', '1.00']], [null, '5.00']]];
    for (var c of cases) {
      var fx = TF.ledger({ exact: true, rows: c[1], totals: c[2], header: hdr, centre: [0] }), W0 = await read(fx), cb = W0.R.map.B3.box, old = HAVE_POPPLER ? word(fx, '20', (cb[1] + cb[3]) / 2) : null, al = PW.alignOf(W0.R, 'B3');
      var E = PW.figureEdits(W0.R, 'B3', '3'), Wr = E.ok ? await PW.rewriteText(fx, E.edits, { substitute: true }) : { ok: false, refused: [E] }, Rr = Wr.ok ? (await read(Wr.bytes)).R : null, nw = Wr.ok && HAVE_POPPLER ? word(Wr.bytes, '3', (cb[1] + cb[3]) / 2) : null;
      say('  §PDFWR-NOTE W19 ' + c[0] + ': alignOf=' + J(al) + ' edit=' + (E.ok ? E.edits[0].align : E.reason) + ' oldCentre=' + (old ? centreOf(old).toFixed(2) : '?') + ' newCentre=' + (nw ? centreOf(nw).toFixed(2) : '?') + ' reread=' + (Rr && Rr.sheet.B3 ? Rr.sheet.B3.t + ':' + Rr.sheet.B3.text : '?'));
      check('W19', 'centred-' + c[0], 'a centred column (the header and the figures share a centre, ' + c[0] + '): alignOf says center, decided, from the band; B3 20 -> 3 is written centred, poppler\'s box of "3" has the centre of the old "20" (within 0.6 pt), and the next read still finds B3 a NUMBER (t=n, "3")',
        al.align === 'center' && al.decided === true && al.basis === 'band' && E.ok && E.edits[0].align === 'center' && Wr.ok && !!Rr && Rr.sheet.B3 && Rr.sheet.B3.t === 'n' && Rr.sheet.B3.text === '3' && (!HAVE_POPPLER || (!!old && !!nw && near(centreOf(nw), centreOf(old), 0.6))), { al: al, edit: E.ok ? E.edits[0].align : E.reason, old: old, nw: nw, b3: Rr && Rr.sheet.B3 });
    }
    // a right-aligned column of equal-width cells (its header is wider and ends on the same edge): stays right-aligned, the right edge kept
    var rf = TF.ledger({ exact: true, rows: [['Bolts', '20', '1.50'], ['Nuts', '10', '2.50'], ['Pins', '35', '1.00']], totals: [null, '5.00'], header: ['PCS', 'Price'] }), R0 = await read(rf), rb = R0.R.map.B3.box, rold = HAVE_POPPLER ? word(rf, '20', (rb[1] + rb[3]) / 2) : null, ra = PW.alignOf(R0.R, 'B3');
    var Er = PW.figureEdits(R0.R, 'B3', '3'), Wr2 = Er.ok ? await PW.rewriteText(rf, Er.edits, { substitute: true }) : { ok: false, refused: [Er] }, Rr2 = Wr2.ok ? (await read(Wr2.bytes)).R : null, rnew = Wr2.ok && HAVE_POPPLER ? word(Wr2.bytes, '3', (rb[1] + rb[3]) / 2) : null;
    check('W19', 'right-stays-right', 'a right-aligned column of equal-width figures under a wider header (PCS over two-digit figures): alignOf says right (nothing says centre), B3 20 -> 3 is written on the old right edge (poppler: xMax within 0.6 pt), the next read still finds B3 a number',
      ra.align === 'right' && Er.ok && Er.edits[0].align === 'right' && Wr2.ok && !!Rr2 && Rr2.sheet.B3.t === 'n' && Rr2.sheet.B3.text === '3' && (!HAVE_POPPLER || (!!rold && !!rnew && near(rnew.x1, rold.x1, 0.6))), { ra: ra, rold: rold, rnew: rnew, b3: Rr2 && Rr2.sheet.B3 });
    // the rule on boxes alone (no file): a band's cells settle a column whose number cells are one width; cells of different widths settle it themselves; nothing to go on = today's rule, said so
    var fake = function (nums, others) { var r = { sheet: {}, map: {} }, n = 0, add = function (b, t) { var a = 'A' + (++n); r.sheet[a] = { t: t }; r.map[a] = { box: [b[0], 0, b[1], 10] }; }; nums.forEach(function (b) { add(b, 'n'); }); (others || []).forEach(function (b) { add(b, 's'); }); return r; };
    var u1 = PW.alignOf(fake([[10, 30], [10, 30]], [[5, 35]]), 'A1'), u2 = PW.alignOf(fake([[10, 30], [10, 30]], [[0, 30]]), 'A1'), u3 = PW.alignOf(fake([[10, 30], [10, 30]], []), 'A1'), u4 = PW.alignOf(fake([[10, 30], [5, 35], [15, 25]], []), 'A1'), u5 = PW.alignOf(fake([[10, 30]], [[0, 30], [5, 30], [15, 30]]), 'A1');
    check('W19', 'align-of-evidence', 'alignOf on boxes: equal-width figures + a header on their centre = center (band); the same + a header on their right edge = right, decided:false basis tie; no other cell = right, tie (today\'s rule); figures of different widths on a centre = center from the cells; one figure under three cells ending on its right edge = right, tie',
      u1.align === 'center' && u1.decided && u1.basis === 'band' && u2.align === 'right' && !u2.decided && u2.basis === 'tie' && u3.align === 'right' && !u3.decided && u3.basis === 'tie' && u4.align === 'center' && u4.decided && u4.basis === 'cells' && u5.align === 'right' && !u5.decided, { u1: u1, u2: u2, u3: u3, u4: u4, u5: u5 });
    check('W19', 'tie-said-in-the-log', 'a tie is stated, not silent: figureEdits logs §PDF_WRITE-ALIGN with basis=tie for the right-aligned equal-width column and basis=band for the centred one', CAP.some(function (l) { return /^§PDF_WRITE-ALIGN cell=B3 align=right decided=false basis=tie/.test(l); }) && CAP.some(function (l) { return /^§PDF_WRITE-ALIGN cell=B3 align=center decided=true basis=band/.test(l); }), CAP.filter(function (l) { return /PDF_WRITE-ALIGN/.test(l); }).slice(-4));
  });

  // W20 DECIMALS (SHEET_FRONT_DOOR §38 A2): a typed 2.5 in a column that prints whole numbers is written 2.5 (a spreadsheet shows what was typed); a total that FOLLOWS and would need more decimals than its column prints is
  //   refused by name, never rounded; a column that prints decimals still refuses a figure with more (1.234 over 2).
  await guard('W20', async function () {
    var read = async function (b) { var d = await PO.open(pdfjs, b); return { d: d, R: RR.read(d.items, { page: 1 }) }; };
    var fx = TF.ledger({ exact: true, rows: [['Bolts', '20', '1.50'], ['Nuts', '10', '2.50'], ['Pins', '35', '1.00']], totals: [null, '5.00'], header: ['PCS', 'Price'], centre: [0] }), W0 = await read(fx);
    var E = PW.figureEdits(W0.R, 'B3', '2.5'), Wr = E.ok ? await PW.rewriteText(fx, E.edits, { substitute: true }) : { ok: false, refused: [E] }, Rr = Wr.ok ? (await read(Wr.bytes)).R : null, pt = Wr.ok ? ptext(Wr.bytes).text : '';
    check('W20', 'typed-decimals-written', 'a whole-number quantity column (20, 10, 35): typed 2.5 over B3 is written "2.5" (not 3, not refused), nothing else follows; the next read gives B3 = 2.5 as a number; poppler reads "2.5" and no "20" on that line',
      E.ok && E.edits.length === 1 && E.edits[0].newText === '2.5' && Wr.ok && !!Rr && Rr.sheet.B3.t === 'n' && Rr.sheet.B3.v === 2.5 && Rr.sheet.B3.text === '2.5' && (!HAVE_POPPLER || /\b2\.5\b/.test(pt) && !/\b20\b/.test(pt)), { ok: E.ok, edits: E.edits && E.edits.map(function (e) { return e.newText; }), reason: E.reason, b3: Rr && Rr.sheet.B3, pt: pt.slice(0, 160) });
    var E2 = PW.figureEdits(W0.R, 'B3', '2.50'), E3 = PW.figureEdits(W0.R, 'B3', '2.0'), E4 = PW.figureEdits(W0.R, 'B3', '0.25');
    check('W20', 'typed-as-typed', 'what is written is what was typed, trailing zeros dropped: 2.50 -> "2.5", 2.0 -> "2", 0.25 -> "0.25" (two decimals in a column that prints none)', E2.ok && E2.edits[0].newText === '2.5' && E3.ok && E3.edits[0].newText === '2' && E4.ok && E4.edits[0].newText === '0.25', [E2, E3, E4].map(function (e) { return e.ok ? e.edits[0].newText : e.reason; }));
    var P = PW.figureEdits(W0.R, 'C3', '1.234'), P2 = PW.figureEdits(W0.R, 'C3', '1.2');
    check('W20', 'decimals-column-still-refuses', 'a column that prints 2 decimals still refuses a figure with 3: C3 typed 1.234 is too-many-decimals, nothing handed out (never rounded); 1.2 is written "1.20"', P.ok === false && P.reason === 'too-many-decimals' && P.edits.length === 0 && P2.ok && P2.edits[0].newText === '1.20', { p: P.reason, p2: P2.ok && P2.edits[0].newText });
    var tf = TF.ledger({ exact: true, rows: [['Bolts', '20', '1.50'], ['Nuts', '11', '2.50'], ['Pins', '37', '1.00']], totals: ['68', '5.00'], header: ['PCS', 'Price'] }), T0 = await read(tf);
    var Ef = PW.figureEdits(T0.R, 'B3', '2.5'), Wf = await PW.rewriteText(tf, Ef.edits || [], { substitute: true }), Ek = PW.figureEdits(T0.R, 'B3', '3');
    check('W20', 'followed-total-refused', 'the quantities add up to a printed total 68 (whole numbers): typed 2.5 over B3 would make B7 50.5, which its column cannot print - refused by name needs-more-decimals ("B7 would be 50.5; its column prints no decimals"), no edit handed out, the bytes unchanged; typed 3 (whole) still follows to 51',
      T0.R.verdict === 'ADDS_UP' && Ef.ok === false && Ef.reason === 'needs-more-decimals' && /B7 would be 50\.5; its column prints no decimals/.test(Ef.message) && Ef.edits.length === 0 && !Wf.ok && same(Wf.bytes, tf) && Ek.ok && Ek.edits.length === 2 && Ek.edits[1].cell === 'B7' && Ek.edits[1].newText === '51', { ef: Ef.reason, msg: Ef.message, ek: Ek.ok && Ek.edits.map(function (e) { return e.cell + ' ' + e.newText; }) });
    var fc = [PW.formatCanon(['1.00', '2.50'], '12.375', 'dot'), PW.formatCanon(['1,00', '2,50'], '12.375', 'comma'), PW.formatCanon(['1.0'], '1.25', 'dot'), PW.formatCanon(['1.00'], '12.50', 'dot')];
    check('W20', 'canon-message', 'formatCanon refuses a computed figure the column cannot print, by name and in the column\'s words: 12.375 over 2 decimals "would be 12.375; its column prints 2 decimals" (comma document: 12,375), 1.25 over 1 decimal "1 decimal", and 12.50 over 2 decimals is fine (trailing zero)',
      fc[0].reason === 'needs-more-decimals' && fc[0].message === 'would be 12.375; its column prints 2 decimals' && fc[1].reason === 'needs-more-decimals' && fc[1].message === 'would be 12,375; its column prints 2 decimals' && fc[2].message === 'would be 1.25; its column prints 1 decimal' && fc[3].ok && fc[3].text === '12.50', fc);
  });

  // W21 QUANTITY x PRICE FOLLOWS (SHEET_FRONT_DOOR §36.5 R-D): the reader proves "line amount = quantity x price" on a block whose total held, so a quantity edit follows to the amount, the subtotal and the total.
  //   The product is not linear: the followed amount is RE-RUN from the new factors (report_reader.js decMulRound, the same owner that proved it), then the SUM follows by the amount's change.
  await guard('W21', async function () {
    var read = async function (b) { var d = await PO.open(pdfjs, b); return { d: d, R: RR.read(d.items, { page: 1 }) }; }, nz = function (l) { return l.replace(/\s+/g, ' ').trim(); }, fe = function (R, c, t) { try { return PW.figureEdits(R, c, t); } catch (e) { return { ok: false, reason: 'threw: ' + String(e && e.message).slice(0, 80), edits: [], followed: [] }; } }, tx = function (E, i) { return E && E.edits && E.edits[i] ? E.edits[i].newText : null; };
    var ROWS = [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.75'], ['Washer', '5', '0.10', '0.50']], HDR = ['Qty', 'Price', 'Amount'], fx = TF.ledger({ exact: true, rows: ROWS, totals: ['', '', '29.25'], header: HDR }), P0 = await read(fx);
    check('W21', 'fixture-proved', 'the fixture is read with its quantity column PROVED: B3:B5 are number cells (2, 3, 5), one PROD check D = B x C, ADDS_UP (a quantity edit has a figure to follow only if the reader proved it)', P0.R.verdict === 'ADDS_UP' && ['B3', 'B4', 'B5'].every(function (a) { return P0.R.sheet[a].t === 'n'; }) && P0.R.checks.filter(function (c) { return c.kind === 'PROD'; }).length === 1, { verdict: P0.R.verdict, b3: P0.R.sheet.B3 });
    var E = fe(P0.R, 'B3', '4'), c0 = CAP.length, Wr = E.ok ? await PW.rewriteText(fx, E.edits, { substitute: true }) : { ok: false, refused: [E] }, calls = CAP.slice(c0).filter(function (l) { return /^§PDF_WRITE ok=/.test(l); }), Rr = Wr.ok ? (await read(Wr.bytes)).R : null, pt = Wr.ok ? ptext(Wr.bytes).text : '';
    say('  §PDFWR-NOTE W21 quantity edit: ' + J((E.edits || []).map(function (e) { return e.cell + ' ' + e.oldText + ' -> ' + e.newText + (e.f ? ' [' + e.f + ']' : ''); })) + ' followed=' + J(E.followed) + ' writerCalls=' + calls.length + ' reason=' + (E.reason || ''));
    check('W21', 'quantity-follows-amount-subtotal-total', 'Bolt quantity B3 2 -> 4: the line amount D3 25.00 -> 50.00 and the total D7 29.25 -> 54.25 follow in ONE writer call (3 ops: B3, D3 carrying B3*C3, D7 carrying SUM(D3:D5)); the re-read says ADDS_UP, PROD proved again, B3 4', E.ok && E.edits.length === 3 && tx(E, 0) === '4' && tx(E, 1) === '50.00' && tx(E, 2) === '54.25' && E.edits[1].f === 'B3*C3' && E.edits[2].f === 'SUM(D3:D5)' && J(E.followed) === '["D3","D7"]' && calls.length === 1 && Wr.ok && !!Rr && Rr.verdict === 'ADDS_UP' && Rr.sheet.B3.v === 4 && Rr.sheet.D3.text === '50.00' && Rr.sheet.D7.text === '54.25' && Rr.checks.filter(function (c) { return c.kind === 'PROD'; }).length === 1, { edits: E.edits && E.edits.map(function (e) { return e.cell + ':' + e.newText; }), calls: calls.length, verdict: Rr && Rr.verdict });
    var lines = pt.split('\n').map(nz), before = ptext(fx).text.split('\n').map(nz), diff = lines.filter(function (l) { return before.indexOf(l) < 0; }), gone = before.filter(function (l) { return lines.indexOf(l) < 0; });
    check('W21', 'poppler-reads-all-four', 'poppler (pdftotext -raw) on the written file: the Bolt line reads "Bolt 4 12.50 50.00" and the Total line "Total 54.25"; exactly those 2 lines differ from the input (the old "Bolt 2 12.50 25.00" and "Total 29.25" are gone), every other line is the same', HAVE_POPPLER ? lines.indexOf('Bolt 4 12.50 50.00') >= 0 && lines.indexOf('Total 54.25') >= 0 && diff.length === 2 && gone.length === 2 && gone.indexOf('Bolt 2 12.50 25.00') >= 0 && gone.indexOf('Total 29.25') >= 0 : null, { diff: diff, gone: gone });
    var Ep = fe(P0.R, 'C4', '2.00'), Eo = fe(P0.R, 'D4', '4.00');
    check('W21', 'price-follows-and-amount-typed-over', 'the price C4 1.25 -> 2.00 makes D4 6.00 and the total 31.50 (the other factor of the same product); typing over the AMOUNT D4 (4.00) changes D4 and the total 29.50 only - it does not push a change back into the quantity or the price', Ep.ok && J(Ep.edits.map(function (e) { return e.cell + ':' + e.newText; })) === '["C4:2.00","D4:6.00","D7:31.50"]' && Eo.ok && J(Eo.edits.map(function (e) { return e.cell + ':' + e.newText; })) === '["D4:4.00","D7:29.50"]', { ep: Ep.edits && Ep.edits.map(function (e) { return e.cell + ':' + e.newText; }), eo: Eo.edits && Eo.edits.map(function (e) { return e.cell + ':' + e.newText; }) });
    var RR3 = TF.ledger({ exact: true, rows: [['Gasket', '3', '0.125', '0.38'], ['Pin', '2', '0.333', '0.67']], totals: ['', '', '1.05'], header: HDR }), Q0 = await read(RR3), Er = fe(Q0.R, 'B3', '5'), Er2 = fe(Q0.R, 'B3', '9');
    check('W21', 'rounds-half-up-and-exact', 'the amount is re-run to the amount\'s decimals, half up, in exact decimals: Gasket 3 -> 5 at 0.125 = 0.625 -> D3 0.63 and the total 1.05 -> 1.30; 9 x 0.125 = 1.125 -> 1.13, total 1.80 (a truncating or float rule says 0.62 / 1.12)', Q0.R.verdict === 'ADDS_UP' && Er.ok && tx(Er, 1) === '0.63' && tx(Er, 2) === '1.30' && Er2.ok && tx(Er2, 1) === '1.13' && tx(Er2, 2) === '1.80', { er: Er.edits && Er.edits.map(function (e) { return e.cell + ':' + e.newText; }), er2: Er2.edits && Er2.edits.map(function (e) { return e.cell + ':' + e.newText; }) });
    var fx2 = TF.ledger({ exact: true, rows: [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.80'], ['Washer', '5', '0.10', '0.50']], totals: ['', '', '29.30'], header: HDR }), N0 = await read(fx2), En = fe(N0.R, 'C3', '13.00');
    check('W21', 'unproved-product-is-not-followed', 'a table whose product fails on one row (Nut prints 3.80) has NO relation: a price edit of Bolt (C3 12.50 -> 13.00) changes the figure it was given and nothing else - the page never moves an amount it did not prove', N0.R.verdict === 'ADDS_UP' && N0.R.checks.filter(function (c) { return c.kind === 'PROD'; }).length === 0 && En.ok && En.edits.length === 1 && En.followed.length === 0, { prod: N0.R.checks.filter(function (c) { return c.kind === 'PROD'; }).length, edits: En.edits && En.edits.length });
    var cl = TF.ledger({ exact: true, rows: ROWS, totals: ['', '', '29.25'], header: HDR, clip: [2] }), K0 = await read(cl), Ek = fe(K0.R, 'B3', '9'), Wk = Ek.ok ? await PW.rewriteText(cl, Ek.edits, { substitute: true }) : { refused: [Ek] };
    check('W21', 'too-wide-refused', 'the total D7 (29.25) is clipped to its own width and Bolt 2 -> 9 makes it 116.75, wider: the edit is refused by name does-not-fit for D7, the bytes handed back are the input (nothing half written)', K0.R.verdict === 'ADDS_UP' && Ek.ok && Ek.followed.indexOf('D7') >= 0 && Wk.ok === false && Wk.refused[0].reason === 'does-not-fit' && Wk.refused[0].cell === 'D7' && Wk.bytes === cl, { followed: Ek.followed, refused: Wk.refused });
  });

  // W22 (SHEET_FRONT_DOOR §45): the SAMPLE INVOICE of the page (pdf/corpus/make_sample_invoice.js, the bytes the button opens) was edited and only part of it followed: C8 -> C8 alone, D8 -> D8 alone, E8 -> E8 + E11 (E12 never) - found live by the owner.
  await guard('W22', async function () {
    var read = async function (b) { var d = await PO.open(pdfjs, b); return { d: d, R: RR.read(d.items, { page: 1 }) }; }, nz = function (l) { return l.replace(/\s+/g, ' ').trim(); }, fe = function (R, c, t) { try { return PW.figureEdits(R, c, t); } catch (e) { return { ok: false, reason: 'threw: ' + String(e && e.message).slice(0, 80), edits: [], followed: [] }; } };
    var cellsOf = function (E) { return E && E.edits ? J(E.edits.map(function (e) { return e.cell + '=' + e.newText; })) : 'none'; };
    var SI = require(path.join(PDFD, 'corpus', 'make_sample_invoice.js')), sb = await SI.make(), S0 = await read(sb);
    check('W22', 'sample-reads-proved', 'the sample invoice as the page opens it is read with its formulas proved: ADDS_UP, SUM E11 = E8:E9, PROD E = C x D, TOTAL E12 = E11 (before: SUM:E11 only)', S0.R.verdict === 'ADDS_UP' && S0.R.checks.some(function (c) { return c.kind === 'SUM' && c.cell === 'E11' && c.ok; }) && S0.R.checks.some(function (c) { return c.kind === 'PROD' && c.target === 'E'; }) && S0.R.checks.some(function (c) { return c.kind === 'TOTAL' && c.cell === 'E12' && c.f === 'E11'; }), S0.R.checks.map(function (c) { return c.kind + ':' + (c.cell || c.target); }));
    var before = ptext(sb).text.split('\n').map(nz), cases = [['C8', '3', '["C8=3","E8=185.25","E11=215.25","E12=215.25"]', ['Oak Oak tree, 2m 3 61.75 185.25', 'Subtotal 215.25', 'Total 215.25']], ['D8', '62.75', '["D8=62.75","E8=125.50","E11=155.50","E12=155.50"]', ['Oak Oak tree, 2m 2 62.75 125.50', 'Subtotal 155.50', 'Total 155.50']], ['E8', '124.5', '["E8=124.50","E11=154.50","E12=154.50"]', ['Oak Oak tree, 2m 2 61.75 124.50', 'Subtotal 154.50', 'Total 154.50']]];
    for (var c of cases) {
      var E = fe(S0.R, c[0], c[1]), c0 = CAP.length, Wr = E.ok ? await PW.rewriteText(sb, E.edits, { substitute: true }) : { ok: false, refused: [E] }, calls = CAP.slice(c0).filter(function (l) { return /^§PDF_WRITE ok=/.test(l); }), Rr = Wr.ok ? (await read(Wr.bytes)).R : null, pt = Wr.ok ? ptext(Wr.bytes).text.split('\n').map(nz) : [];
      var diff = pt.filter(function (l) { return before.indexOf(l) < 0; }), gone = before.filter(function (l) { return pt.indexOf(l) < 0; });
      say('  §PDFWR-NOTE W22 sample ' + c[0] + '=' + c[1] + ': ' + cellsOf(E) + ' followed=' + J(E.followed) + ' writerCalls=' + calls.length);
      check('W22', 'sample-' + c[0], 'the sample invoice, ' + c[0] + ' typed ' + c[1] + ': exactly ' + c[2] + ' in ONE writer call (the figure, then each followed cell); the re-read says ADDS_UP; poppler (pdftotext -raw) reads ' + c[3].join(' | ') + ' and exactly those 3 lines differ from the original',
        E.ok && cellsOf(E) === c[2] && calls.length === 1 && !!Rr && Rr.verdict === 'ADDS_UP' && Rr.checks.some(function (x) { return x.kind === 'TOTAL' && x.ok; }) && (!HAVE_POPPLER || (c[3].every(function (l) { return pt.indexOf(l) >= 0; }) && diff.length === 3 && gone.length === 3)), { edits: cellsOf(E), calls: calls.length, verdict: Rr && Rr.verdict, diff: diff, gone: gone });
    }
    var Eo = fe(S0.R, 'E12', '200');
    check('W22', 'sample-typed-over-total', 'typing 200 over the total E12: ONE edit (E12=200.00), nothing followed, nothing pushed back into E11 / the rows; and E12 carries the formula E11 in the read, so the history flags it "typed over a formula" (a typed value with no formula where one was found)', Eo.ok && cellsOf(Eo) === '["E12=200.00"]' && Eo.followed.length === 0 && S0.R.sheet.E12.f === 'E11', { e: cellsOf(Eo), f: S0.R.sheet.E12 && S0.R.sheet.E12.f });
    var Eq = fe(S0.R, 'C9', '4');
    check('W22', 'sample-second-line', 'the second line, Elm quantity C9 3 -> 4: E9 30.00 -> 40.00, subtotal E11 163.50, total E12 163.50 (the rule is per column, not per edited row)', cellsOf(Eq) === '["C9=4","E9=40.00","E11=163.50","E12=163.50"]', cellsOf(Eq));
    // made invoices: a tax line, two rates, a discount (z = x + y, z = x - y); each total as printed
    var ROWS = [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.75'], ['Washer', '5', '0.10', '0.50']], HDR = ['Qty', 'Price', 'Amount'];
    var mk = async function (tail, o) { var b = TF.ledger(Object.assign({ exact: true, rows: ROWS, totals: ['', '', '29.25'], totalLabel: 'Subtotal', header: HDR, tail: tail }, o || {})); return { b: b, R: (await read(b)).R }; };
    var T2 = await mk([['Tax A', null, null, '1.00'], ['Tax B', null, null, '0.50'], ['Total', null, null, '30.75']]);
    var Ea = fe(T2.R, 'B3', '4'), Wa = Ea.ok ? await PW.rewriteText(T2.b, Ea.edits, { substitute: true }) : { ok: false, refused: [Ea] }, Ra = Wa.ok ? (await read(Wa.bytes)).R : null, pa = Wa.ok ? ptext(Wa.bytes).text.split('\n').map(nz) : [];
    check('W22', 'two-rates-quantity-follows-to-total', 'a two-rate invoice (subtotal 29.25, tax A 1.00, tax B 0.50, total 30.75): quantity B3 2 -> 4 moves the line D3 to 50.00, the subtotal D7 to 54.25 and the total D10 to 55.75 (the taxes stay as printed); poppler reads "Total 55.75"; re-read ADDS_UP',
      Ea.ok && cellsOf(Ea) === '["B3=4","D3=50.00","D7=54.25","D10=55.75"]' && !!Ra && Ra.verdict === 'ADDS_UP' && (!HAVE_POPPLER || pa.indexOf('Total 55.75') >= 0), { e: cellsOf(Ea), v: Ra && Ra.verdict });
    var Et = fe(T2.R, 'D8', '2.00'), Eu = fe(T2.R, 'D9', '1.00'), Wt = Et.ok ? await PW.rewriteText(T2.b, Et.edits, { substitute: true }) : { ok: false, refused: [Et] }, Rt = Wt.ok ? (await read(Wt.bytes)).R : null, pt2 = Wt.ok ? ptext(Wt.bytes).text.split('\n').map(nz) : [];
    check('W22', 'a-tax-line-edit-follows', 'the tax line is a term of the total: tax A D8 1.00 -> 2.00 moves ONLY the total D10 to 31.75 (the subtotal D7 is not a function of it); the second rate D9 0.50 -> 1.00 moves it to 31.25; poppler reads "Total 31.75"; re-read ADDS_UP', Et.ok && cellsOf(Et) === '["D8=2.00","D10=31.75"]' && Eu.ok && cellsOf(Eu) === '["D9=1.00","D10=31.25"]' && !!Rt && Rt.verdict === 'ADDS_UP' && (!HAVE_POPPLER || pt2.indexOf('Total 31.75') >= 0), { et: cellsOf(Et), eu: cellsOf(Eu), v: Rt && Rt.verdict });
    var Dq = await mk([['Discount', null, null, '2.25'], ['Total', null, null, '27.00']]), Ed = fe(Dq.R, 'D8', '3.25'), Eg = fe(Dq.R, 'B3', '4'), Wd = Ed.ok ? await PW.rewriteText(Dq.b, Ed.edits, { substitute: true }) : { ok: false, refused: [Ed] }, pd = Wd.ok ? ptext(Wd.bytes).text.split('\n').map(nz) : [];
    check('W22', 'a-discount-is-subtracted', 'a discount printed 2.25 under subtotal 29.25 with total 27.00: raising the discount to 3.25 LOWERS the total to 26.00 (z = x - y); a quantity edit B3 2 -> 4 raises the subtotal to 54.25 and the total to 52.00; poppler reads "Total 26.00"', Ed.ok && cellsOf(Ed) === '["D8=3.25","D9=26.00"]' && cellsOf(Eg) === '["B3=4","D3=50.00","D7=54.25","D9=52.00"]' && (!HAVE_POPPLER || pd.indexOf('Total 26.00') >= 0), { ed: cellsOf(Ed), eg: cellsOf(Eg) });
    var Nn = await mk([['Total', null, null, '30.00']]), En = fe(Nn.R, 'B3', '4');
    check('W22', 'not-as-printed-is-not-followed', 'a total that is not its subtotal as printed (30.00 under 29.25) is never followed and never repaired: the quantity edit moves the line and the subtotal, the printed total D8 stays 30.00', En.ok && cellsOf(En) === '["B3=4","D3=50.00","D7=54.25"]' && En.followed.indexOf('D8') < 0, { e: cellsOf(En) });
    var Cn = await PO.open(pdfjs, TF.ledger({ exact: true, rows: [['Rent', '0.10', '1.10'], ['Fees', '20.20', '22.20'], ['Tax', '300.30', '333.30']], totals: ['320.60', '356.60'], totalLabel: 'Subtotal', tail: [['Levy', '0.10', '0.20'], ['Total', '320.70', '356.80']] })), CR = RR.read(Cn.items), Ec = fe(CR, 'B3', '0.20');
    check('W22', 'exact-cents', 'exact decimals through the stack: B3 0.10 -> 0.20 makes the subtotal 320.70 and the total 320.80 (a float adds 320.6 + 0.1 = ' + String(320.6 + 0.1) + ')', String(320.6 + 0.1) !== '320.7' && Ec.ok && cellsOf(Ec) === '["B3=0.20","B7=320.70","B9=320.80"]', cellsOf(Ec));
    var Tz = await mk([['Tax', null, null, '0.00'], ['Total', null, null, '29.25']]), Ez = fe(Tz.R, 'D8', '1.50');
    check('W22', 'zero-tax-edited-follows', 'a tax printed 0.00 is a term of the total (adds as +): typing 1.50 into it moves the total D9 from 29.25 to 30.75', Ez.ok && cellsOf(Ez) === '["D8=1.50","D9=30.75"]', cellsOf(Ez));
  });

  if (process.env.PDFWR_MUTANTS === '1' && !MUTANT) {
    var src = fs.readFileSync(ENGINE, 'utf8').replace('require(\'./report_reader.js\')', 'require(' + J(path.join(PDFD, 'report_reader.js')) + ')'), killed = 0;
    var MUT = [
      { name: 'M1-old-run-kept', kills: 'W3', from: '/*MUT-KEEP*/', to: 'keep = latin1(S.bytes, sp.s, sp.e) + \'\\n\';' },
      { name: 'M2-right-edge-not-kept', kills: 'W4', from: '/*MUT-EDGE*/ -start * 1000 / unit', to: '0' },
      { name: 'M3-box-ignored-last-run-with-that-text', kills: 'W1', from: '/*MUT-BOX*/ inThis(r)', to: '(r.text === oldText && r === runs.filter(function (q) { return q.text === oldText; }).pop())' },
      { name: 'M4-missing-glyph-not-refused', kills: 'W6', from: 'missing.length /*MUT-GLYPH*/', to: 'false' },
      { name: 'M5-fit-not-checked', kills: 'W6', from: '/*MUT-FIT*/', to: 'skipFit = true;' },
      { name: 'M6-xref-offsets-not-updated', kills: 'W9', from: '/*MUT-XREF*/ pos', to: 'x.off' },
      { name: 'M7-invisible-text-offered', kills: 'W14', from: 'var hidden = r.mode === 3 || r.mode === 7; /*MUT-TR*/', to: 'var hidden = false;' },
      { name: 'M8-widths-not-read', kills: 'W14', from: 'var anyWidth = false; /*MUT-WIDTHS*/', to: 'var anyWidth = true;' },
      { name: 'M9-page-lock-not-told', kills: 'W14', from: 'out.pageLock = P.lock; /*MUT-PAGELOCK*/', to: 'out.pageLock = null;' },
      { name: 'M10-edited-page-carried', kills: 'W14', open: true, from: '/*MUT-CARRY*/ await r.readPage(page);', to: 'r.text[page - 1] = prev.text[page - 1]; r.items[page - 1] = prev.items[page - 1];' },
      { name: 'M18-follow-off', kills: 'W16', from: '/*MUT-FOLLOW*/', to: 'edits = edits.slice(0, 1); followed = [];' },
      { name: 'M19-broken-total-repaired', kills: 'W16', from: 'if (!c.ok /*MUT-REPAIR*/) return;', to: 'if (false) return;' },
      { name: 'M21-mark-dropped-on-write', kills: 'W17', from: '/*MUT-KEEPMARK*/ withMark(text, R.sheet[a].text)', to: 'text' },
      { name: 'M20-float-arithmetic', kills: 'W16', from: '/*MUT-FLOAT*/ decStr(decAdd(dec(RR.parseNum(R.sheet[a].text, R.style).d), memo[a]))', to: 'String(RR.parseNum(R.sheet[a].text, R.style).v + Number(decStr(memo[a])))' },
      { name: 'M22-writer-prints-dot-style-in-a-comma-document', kills: 'W18', from: 'gs = /*MUT-STYLEOUT*/ C ? \'.\' : \',\', ds = C ? \',\' : \'.\'', to: 'gs = \',\', ds = \'.\'' },
      { name: 'M23-typed-comma-read-in-a-dot-document', kills: 'W18', from: 'dot: /*MUT-DOTTYPED*/ /^(\\()?([-+])?(\\d+|\\d{1,3}(?:,\\d{3})+)?(?:\\.(\\d*))?(\\))?$/,', to: 'dot: /^(\\()?([-+])?(\\d[\\d,]*)?(?:\\.(\\d*))?(\\))?$/,' },
      { name: 'M29-band-evidence-off', kills: 'W19', from: '/*MUT-BANDOFF*/ if (all.length > bx.length', to: 'if (false && all.length > bx.length' },
      { name: 'M25-band-always-centre', kills: 'W19', from: 'b.c > b.r && b.c > b.l)', to: 'true)' },
      { name: 'M26-typed-decimals-refused-in-whole-column', kills: 'W20', from: 'dp !== 0 /*MUT-DECWHOLE*/', to: 'true' },
      { name: 'M27-followed-total-widened-not-refused', kills: 'W20', from: "if (kind === 'canon') return { ok: false, reason: 'needs-more-decimals'", to: "if (false) return { ok: false, reason: 'needs-more-decimals'" },
      { name: 'M28-typed-decimals-rounded-silently', kills: 'W20', from: '      dp = sig;\n', to: '\n' },
      { name: 'M30-quantity-edit-follows-nothing', kills: 'W21', from: "/*MUT-PRODFOLLOW*/ c.kind === 'PROD'", to: "false && c.kind === 'PROD'" },
      { name: 'M31-amount-follows-by-the-quantity-delta', kills: 'W21', from: '/*MUT-PRODLIN*/ x.prod', to: 'false' },
      { name: 'M32-total-equals-subtotal-not-followed', kills: 'W22', from: "/*MUT-TOTALFOLLOW*/ c.kind === 'TOTAL'", to: "false && c.kind === 'TOTAL'" },
      { name: 'M33-tax-line-ignored-by-the-total', kills: 'W22', from: '/*MUT-TAXIGNORED*/ c.terms.map(', to: 'c.terms.slice(0, 1).map(' },
      { name: 'M34-product-not-followed-on-the-sample', kills: 'W22', from: "/*MUT-PRODFOLLOW*/ c.kind === 'PROD'", to: "false && c.kind === 'PROD'" },
      { name: 'M11-predictor-not-undone', kills: 'W15', from: 'pr >= 10 && pr <= 15 /*MUT-PRED*/', to: 'pr >= 10 && pr <= 15 && false' },
      { name: 'M12-type2-read-as-type1', kills: 'W15', from: 'var tp = w[0] ? fld[0] : 1; /*MUT-TYPE2*/', to: 'var tp = 1;' },
      { name: 'M13-object-stream-rewritten', kills: 'W15', from: '/*MUT-OBJSTM*/', to: 'if (self.os[n]) piece = concat([piece, bytesOf(\'\\n\')]);' },
      { name: 'M14-xref-stream-offsets-not-updated', kills: 'W15', from: '/*MUT-XSOFF*/ at[j]', to: '(self.xref[j] && self.xref[j].off != null ? self.xref[j].off : at[j])' },
      { name: 'M17-word-gaps-closed', kills: 'W14', from: 'gapOff = false, pend = 0, gaps = [], lastSpace = false; /*MUT-GAPS*/', to: 'gapOff = true, pend = 0, gaps = [], lastSpace = false;' },
      { name: 'M15-zero-offset-row-taken-as-object', kills: 'W15', from: 'var real = fld[1] > 0; /*MUT-ZERO*/', to: 'var real = true;' },
      { name: 'M24-dead-object-stream-refused', kills: 'W15', from: 'var sx0 = this.xref[sn]; /*MUT-DEADSTM*/', to: 'var sx0 = { use: true };' },
      { name: 'M16-hybrid-table-free-wins', kills: 'W15', from: 'var tableWins = false; /*MUT-HYBRID*/', to: 'var tableWins = true;' }

    ];
    var srcOpen = fs.readFileSync(path.join(PDFD, 'pdf_open.js'), 'utf8');
    MUT.forEach(function (m) {
      var src0 = src; if (m.open) src = srcOpen;   // a mutant of pdf_open.js (PDFWR_OPEN) instead of the engine
      var n = src.split(m.from).length - 1;
      if (n !== 1) { src = src0; say('§PDFWR-MUTANT name=' + m.name + ' NOT-APPLIED matches=' + n); return; }
      var f = path.join(TMP, 'mut_' + m.name + '.js'); fs.writeFileSync(f, src.replace(m.from, m.to));
      var out = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, m.open ? { PDFWR_OPEN: f } : { PDFWR_ENGINE: f }, { PDFWR_MUTANT: m.name, PDFWR_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || '';
      var line = (out.split('\n').filter(function (l) { return l.indexOf('§PDFWR-' + m.kills + ' verdict=') === 0; })[0] || 'no verdict line (crash)'), fails = out.split('\n').filter(function (l) { return l.indexOf('§PDFWR-CHECK case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); }).map(function (l) { return /key=(\S+)/.exec(l)[1]; });
      var k = /verdict=FAIL/.test(line) && fails.length > 0 && fails.indexOf('crash') < 0;
      src = src0; if (k) killed++; say('§PDFWR-MUTANT name=' + m.name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED') + ' failedChecks=' + fails.join(',') + ' child="' + line + '"');
    });
    say('§PDFWR-MUTANTS killed=' + killed + '/' + MUT.length); ALL.judged++; if (killed !== MUT.length) ALL.failed++;
  }
  var NAMES = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16', 'W17', 'W18', 'W19', 'W20', 'W21', 'W22'], none = NAMES.filter(function (c) { return !CASES[c] || !CASES[c].judged || CASES[c].inc; });
  fs.rmSync(TMP, { recursive: true, force: true });
  say('§PDFWR-VERDICT ' + (ALL.failed ? 'FAIL' : none.length ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (none.length ? ' notJudged=' + none.join(',') : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  process.exit(ALL.failed ? 1 : none.length ? 2 : 0);
})().catch(function (e) { say('§PDFWR-VERDICT FAIL crash ' + (e && e.stack || e)); process.exit(3); });
