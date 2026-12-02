#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-ADD-TEXT (bim-compiler prompts/PDF_EDITING_BASICS.md E2: ADD NEW TEXT anywhere on any page). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the page edits text that is already there (E1) but cannot put NEW text on a page (§52 item 2; no function appends a content stream). Does text typed at a chosen point on page N of a PDF
//   (made multi-page files, pages whose own graphics state is unusual, and - separately - the public corpus) come out as REAL PDF text that independent readers find, at the chosen place, in the chosen font size and colour,
//   with every existing object byte-identical, an undo that restores the file exactly, a history that verifies, and a refusal - in words, file unchanged - for what the standard fonts cannot show or a page cannot take?
// Cases (verdict line `§ATX-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§ATX-VERDICT`):
//   AT1 ROUND TRIP    poppler / ghostscript / pdfminer / pdf.js read exactly the added words on exactly those pages; pixel diff puts the ink in the expected box, 0 pixels outside; the colour is the requested one
//   AT2 NOTHING MOVED only the page objects (+ resource holders), new stream/font objects differ; every existing content stream byte-identical; other pages' rasters 0 pixels different
//   AT3 EDITABLE NEXT the layer built from the edited file offers the added lines as writable runs; one edited by rewriteText: readers see the fix                                  (R9)
//   AT4 REFUSALS      Thai, Arabic, emoji, CJK, a-macron, tab, empty, bad font/size/colour, off the page, no such page: named + words, bytes unchanged; one bad item = none applied      (R6)
//   AT5 GRAPHICS STATE unbalanced q + scale, top-level cm, render mode 3, open BT, no /Contents, split streams: the text still lands in place and is visible; a clip that hides it refuses  (defect a, R4)
//   AT6 PAGE REFUSALS turned page, shared content stream, an encrypted file: refused by their reasons, bytes unchanged; the other pages still take text                            (R6, R10)
//   AT7 HISTORY       sheet names per page; a chain of adds, an undo and a redo verifies; the saved file's own history is bound to its pages                                          (R8)
//   AT8-AT10          the REAL page (headless Chromium): add on page 2 by a real click and keystrokes, download read by three readers, the layer offers it, a double-click fixes a typo, undo/redo sha256, refusals in words
//   AT11 PAGE 1 UNCHANGED  (run by hand: every other pdf witness before/after; see the spec's results)      AT12 PUBLIC CORPUS (pdf/tests/corpus_add_text.js)
// Independent readers: poppler (pdftotext -raw, pdftoppm), ghostscript (txtwrite), pdfminer.six (python3, cwd an empty folder), pdf.js, this file's own object scan.
// Command: node pdf/tests/witness_add_text.js   (ATX_MUTANTS=1 adds the mutant sweep: each mutant must turn its named case FAIL; a crash is not a kill)   INCONCLUSIVE when puppeteer / poppler / ghostscript are missing.
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'atx_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'atx_empty_'));
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var MUTANT = process.env.ATX_MUTANT || '';
var MUTANTS = {
  'y-not-flipped': { kills: 'AT1', file: 'pdf/add_text.js', from: '/*MUT-Y*/ ctx.ymax - L.y', to: 'L.y' },
  'q-depth-not-closed': { kills: 'AT5', file: 'pdf/pdf_write.js', from: "/*MUT-QDEPTH*/ new Array((runs.depth || 0) + 1).join('Q\\n')", to: "''" },
  'contents-replaced': { kills: 'AT2', file: 'pdf/pdf_write.js', from: '/*MUT-APPEND*/', to: 'if (cv != null) d2.Contents = nref;' },
  'unencodable-dropped': { kills: 'AT4', file: 'pdf/add_text.js', from: 'if (c == null) { if (miss.indexOf(ch) < 0) miss.push(ch); }', to: 'if (c == null) { }' },
  'one-sheet-for-all-pages': { kills: 'AT7', file: 'pdf/pdf_history.js', from: "Number(page) > 1 ? '_door_add p' + Number(page) : '_door_add'; /*MUT-ADDSHEET*/", to: "'_door_add';" },
  'colour-ignored': { kills: 'AT1', file: 'pdf/add_text.js', from: 'font: font, size: size, color: color, col: col,', to: 'font: font, size: size, color: color, col: [0, 0, 0],' },
  'parens-not-escaped': { kills: 'AT1', file: 'pdf/add_text.js', from: 'c === 40 || c === 41 || c === 92 ?', to: 'c === 92 ?' },
  'page-ignored': { kills: 'AT1', file: 'pdf/add_text.js', from: 'page: /*MUT-PAGE*/ L.page', to: 'page: 1' },
  'inverse-ctm-omitted': { kills: 'AT5', file: 'pdf/pdf_write.js', from: '(ident /*MUT-INVCTM*/ ?', to: '(true ?' },
  'undo-restores-after': { kills: 'AT9', file: 'pdf/index.html', from: "swapTo(dir === 'undo' ? u.before : u.after, u.page)", to: 'swapTo(u.after, u.page)' },
  'outside-page-allowed': { kills: 'AT4', file: 'pdf/add_text.js', from: 'b[3] > ctx.H + 0.01 /*MUT-OUTSIDE*/', to: 'b[3] > ctx.H + 0.01 && false' }
};
var NODE_MODS = ['pdf_write.js', 'report_reader.js', 'add_text.js', 'pdf_history.js', 'pdf_open.js', 'edit_layer.js'];
function loadMods() {   // a mutant of a node-side module: a temp copy of the module folder, the mutated file replaced; the tree is never touched
  var m = MUTANT && MUTANTS[MUTANT], dir = PDFD;
  if (m && NODE_MODS.indexOf(path.basename(m.file)) >= 0) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx_mut_')); NODE_MODS.forEach(function (f) { fs.copyFileSync(path.join(PDFD, f), path.join(dir, f)); });
    var t = fs.readFileSync(path.join(dir, path.basename(m.file)), 'utf8'); if (t.indexOf(m.from) < 0) say('§ATX-MUTANT-BROKEN marker not found: ' + m.from); fs.writeFileSync(path.join(dir, path.basename(m.file)), t.replace(m.from, m.to));
  }
  return { PW: require(path.join(dir, 'pdf_write.js')), AT: require(path.join(dir, 'add_text.js')), PH: require(path.join(dir, 'pdf_history.js')), EL: require(path.join(dir, 'edit_layer.js')), PO: require(path.join(dir, 'pdf_open.js')), RR: require(path.join(dir, 'report_reader.js')) };
}
var CASES = {}, ORDER = ['AT1', 'AT2', 'AT3', 'AT4', 'AT5', 'AT6', 'AT7', 'AT8', 'AT9', 'AT10'], J = JSON.stringify, CAP = [];
console.log = function (s) { CAP.push(String(s)); };   // the shipped § lines of the node modules are kept in CAP (and counted at the end), not mixed into the verdict lines
function say(s) { process.stdout.write(s + '\n'); }
var M = loadMods(), PW = M.PW, AT = M.AT, PH = M.PH, EL = M.EL, PO = M.PO, RR = M.RR, SH = require(path.join(ROOT, 'erp/sheet_history.js')), FX = require('./pages_fixture.js'), AF = require('./add_text_fixture.js');
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §ATX-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' info=' + J(info === undefined ? null : info).slice(0, 400))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §ATX-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }, v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§ATX-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
function same(a, b) { return a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null, gs: cp.spawnSync('gs', ['--version']).status === 0, miner: cp.spawnSync('python3', ['-c', 'import pdfminer'], { cwd: EMPTY }).status === 0 };

// ── independent readers ──
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function popplerText(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function gsText(f, p) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function minerText(f, p) { var o = cp.spawnSync('python3', ['-c', 'import sys\nfrom pdfminer.high_level import extract_text\nsys.stdout.write(extract_text(sys.argv[1], page_numbers=[int(sys.argv[2]) - 1]))', f, String(p)], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }); return o.stdout || ''; }
function readers() { var r = { poppler: popplerText, gs: gsText }; if (HAVE.miner) r.pdfminer = minerText; return r; }
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) {
  var b = multiset(before), a = multiset(after), removed = [], added = [];
  Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); });
  return { removed: removed.sort(), added: added.sort() };
}
// a page as pixels (poppler, 144 dpi = 2 px per point, rgb): { w, h, d }
var DPI = 144, PX = DPI / 72;
function raster(f, p) {
  var base = path.join(TMP, 'r' + (++seq)); cp.spawnSync('pdftoppm', ['-r', String(DPI), '-f', String(p), '-l', String(p), f, base]);
  var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base)) === 0; })[0]; if (!fn) return null;
  var b = fs.readFileSync(path.join(TMP, fn)); fs.unlinkSync(path.join(TMP, fn)); var s = b.toString('latin1', 0, 40), m = /^P6\s+(\d+)\s+(\d+)\s+(\d+)\s/.exec(s); if (!m) return null;
  return { w: +m[1], h: +m[2], d: b.subarray(m[0].length) };
}
// the pixels that differ between two rasters of one page: count, ink bbox (page points, y down), count outside a box (points) expanded by tol, and the most saturated changed pixel
function pixDiff(A, B, box, tol) {
  if (!A || !B || A.w !== B.w || A.h !== B.h) return { size: false };
  var n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, out = 0, best = { sat: -1, rgb: null }, mono = 0, bx = box ? [(box[0] - tol) * PX, (box[1] - tol) * PX, (box[2] + tol) * PX, (box[3] + tol) * PX] : null;
  for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) {
    var i = (y * A.w + x) * 3, dr = A.d[i] !== B.d[i] || A.d[i + 1] !== B.d[i + 1] || A.d[i + 2] !== B.d[i + 2]; if (!dr) continue;
    n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (bx && (x + 1 < bx[0] || x > bx[2] || y + 1 < bx[1] || y > bx[3])) out++;
    var r = B.d[i], g = B.d[i + 1], b = B.d[i + 2], sat = r - Math.max(g, b), neu = Math.max(Math.abs(r - g), Math.abs(g - b)); if (sat > best.sat) best = { sat: sat, rgb: [r, g, b] }; if (neu <= 14) mono++;
  }
  return { size: true, n: n, ink: n ? [x0 / PX, y0 / PX, (x1 + 1) / PX, (y1 + 1) / PX] : null, out: out, red: best, mono: mono };
}
// this file's own object scan (classic files: PDFKit, plain(), and the engine's own output): object number -> body
function objScan(bytes) { var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b([\s\S]*?)\bendobj/g, m, out = {}; while ((m = re.exec(s))) out[m[1]] = m[3]; return out; }
function pageObjs(objs) {   // page object numbers in page order (from /Pages /Kids)
  var pages = Object.keys(objs).filter(function (n) { return /\/Type\s*\/Pages\b/.test(objs[n]); })[0]; return ((/\/Kids\s*\[([^\]]*)\]/.exec(objs[pages]) || [, ''])[1].match(/\d+(?= 0 R)/g) || []);
}
function contentsOf(body) { var m = /\/Contents\s*(\[[^\]]*\]|\d+\s+0\s+R)/.exec(body || ''); return m ? (m[1].match(/\d+(?= 0 R)/g) || []) : []; }
function resHolders(objs, pn) {   // the objects that hold a page's /Resources and /Font dictionary when they are not the page itself
  var out = [], b = objs[pn] || '', r = /\/Resources\s+(\d+)\s+0\s+R/.exec(b); if (r) { out.push(r[1]); var f = /\/Font\s+(\d+)\s+0\s+R/.exec(objs[r[1]] || ''); if (f) out.push(f[1]); } else { var f2 = /\/Font\s+(\d+)\s+0\s+R/.exec(b); if (f2) out.push(f2[1]); } return out;
}
async function reread(bytes) { return PO.open(pdfjs, bytes); }
async function layerOf(bytes, p, doc) {   // the page's layer exactly as the page builds it (index.html buildLayer)
  doc = doc || await PO.open(pdfjs, bytes); var R = RR.read(doc.items, { page: p }), runs = [], fileWhy = null;
  try { runs = await PW.listRuns(bytes, p); if (runs.pageLock) { fileWhy = runs.pageLock; runs = []; } } catch (e) { fileWhy = { reason: (e && e.named) || 'damaged', message: String(e && e.message || e) }; }
  return { R: R, runs: runs, fileWhy: fileWhy, T: EL.targets(runs, R, [], fileWhy, doc.items[p - 1]), doc: doc };
}
// where the ink of one added item must be (page points, y down): its box, widened by tol = 1.5 pt + 0.05 x size
function tolOf(a) { return 1.5 + 0.05 * a.size; }
function judgeInk(cs, key, a, d, label) {   // the pixel claims of one item against its pixel diff
  var tol = tolOf(a), inkOk = d.size && d.n > 0 && d.ink, b = a.box;
  check(cs, key + '-ink', label + ': pixels changed (the text is visible), ' + (d.n || 0), !!inkOk && d.n > 20, d);
  if (!inkOk) return;
  check(cs, key + '-box', label + ': the ink bbox [' + d.ink.map(function (v) { return Math.round(v * 10) / 10; }) + '] lies inside the expected box [' + b.map(function (v) { return Math.round(v * 10) / 10; }) + '] +/- ' + tol.toFixed(2) + ' pt', d.ink[0] >= b[0] - tol && d.ink[1] >= b[1] - tol && d.ink[2] <= b[2] + tol && d.ink[3] <= b[3] + tol, { ink: d.ink, box: b, tol: tol });
  check(cs, key + '-left', label + ': the ink starts at the chosen x: left edge within [x - 0.5, x + 0.2 size] (a glyph\'s own left bearing)', d.ink[0] >= a.x - 0.5 && d.ink[0] <= a.x + 0.2 * a.size + 0.5, { left: d.ink[0], x: a.x, size: a.size });
  check(cs, key + '-width', label + ': the ink reaches the predicted right end (AFM widths): right edge within 0.15 size + 1 pt of x + width', Math.abs(d.ink[2] - b[2]) <= 0.15 * a.size + 1, { right: d.ink[2], want: b[2] });
  check(cs, key + '-outside', label + ': 0 changed pixels outside the expected box + tolerance', d.out === 0, d.out);
}

async function engineHalf(ledger, prose) {
  var f0 = tmpFile(ledger), edited = null, A = null, ITEMS = null;
  // ── AT1 + AT2 + AT3 ──
  await guard('AT1', async function () {
    if (!HAVE.poppler || !HAVE.gs) return inconclusive('AT1', 'poppler or ghostscript missing: no independent reader');
    ITEMS = [{ page: 2, x: 72, y: 600, text: 'HOME ALONE 2025', font: 'Helvetica', size: 14 }, { page: 3, x: 90, y: 540.5, text: 'Pay (net) by C:\\files\nSecond (line) Tg :)', font: 'Times-Bold', size: 16, color: '#cc0000' }];
    var W = await AT.addText(ledger, ITEMS); check('AT1', 'one-write-ok', 'ONE addText call holding a text on page 2 and one on page 3 succeeds', W.ok, W.refused); if (!W.ok) return;
    edited = W.bytes; A = W.added; var f1 = tmpFile(edited), rd = readers();
    check('AT1', 'pages-recorded', 'the result says page 2 and page 3, with their fonts', J(A.map(function (a) { return [a.page, a.font]; })) === J([[2, 'Helvetica'], [3, 'Times-Bold']]), A.map(function (a) { return a.page; }));
    var exp = { 1: { removed: [], added: [] }, 2: { removed: [], added: ['2025', 'ALONE', 'HOME'] }, 3: { removed: [], added: [':)', '(line)', '(net)', 'C:\\files', 'Pay', 'Second', 'Tg', 'by'].sort() } };
    Object.keys(rd).forEach(function (name) { for (var p = 1; p <= 3; p++) { var d = diffToks(toks(rd[name](f0, p)), toks(rd[name](f1, p))); check('AT1', name + '-p' + p, name + ' reads page ' + p + ': added ' + J(exp[p].added) + ', removed nothing, and nothing else', J(d) === J(exp[p]), d); } });
    var d1 = await reread(edited), d0 = await reread(ledger);
    check('AT1', 'pdfjs', 'the repo\'s pdf.js reads page 2 with "HOME ALONE 2025" and page 3 with "Pay (net) by C:\\files", page 1 unchanged', d1.ok && d1.text[1].indexOf('HOME ALONE 2025') >= 0 && d1.text[2].indexOf('Pay (net) by C:\\files') >= 0 && d1.text[0] === d0.text[0], d1.ok ? d1.text[2].slice(-80) : d1);
    // position, size, colour: the pixel diff of the page before and after
    var r2 = raster(f1, 2), r3 = raster(f1, 3), o2 = raster(f0, 2), o3 = raster(f0, 3), o1 = raster(f0, 1), n1 = raster(f1, 1);
    var d2 = pixDiff(o2, r2, A[0].box, tolOf(A[0])), d3 = pixDiff(o3, r3, A[1].box, tolOf(A[1]));
    judgeInk('AT1', 'p2', A[0], d2, 'page 2 black Helvetica 14 pt'); judgeInk('AT1', 'p3', A[1], d3, 'page 3 red Times-Bold 16 pt, two lines');
    check('AT1', 'colour-black', 'page 2: every changed pixel is a grey (R=G=B within 14): the default black', d2.size && d2.n > 0 && d2.mono === d2.n, { n: d2.n, mono: d2.mono });
    check('AT1', 'colour-red', 'page 3: the most saturated changed pixel is red (#cc0000: R - max(G,B) >= 100)', d3.size && d3.red.sat >= 100, d3.red);
    var dp1 = pixDiff(o1, n1, null, 0); check('AT1', 'page1-pixels', 'page 1 is pixel-identical (0 pixels differ)', dp1.size && dp1.n === 0, dp1);
    say('§ATX-PLACE p2 ink=' + J(d2.ink) + ' box=' + J(A[0].box) + ' px=' + d2.n + ' | p3 ink=' + J(d3.ink) + ' box=' + J(A[1].box) + ' px=' + d3.n + ' red=' + J(d3.red));
  });
  await guard('AT2', async function () {
    if (!edited) return inconclusive('AT2', 'AT1 made no edited file: nothing judged');
    var a = objScan(ledger), b = objScan(edited), pgs = pageObjs(a), allowed = {}, why = {};
    [2, 3].forEach(function (p) { allowed[pgs[p - 1]] = 1; why[pgs[p - 1]] = 'page ' + p + ' object'; resHolders(a, pgs[p - 1]).forEach(function (n) { allowed[n] = 1; why[n] = 'resource holder of page ' + p; }); });
    var changed = Object.keys(a).filter(function (n) { return n in b && a[n] !== b[n]; }), gone = Object.keys(a).filter(function (n) { return !(n in b); }), fresh = Object.keys(b).filter(function (n) { return !(n in a); }), extra = changed.filter(function (n) { return !allowed[n]; });
    say('§ATX-OBJECTS before=' + Object.keys(a).length + ' after=' + Object.keys(b).length + ' changed=' + changed.join(',') + ' allowed=' + J(why) + ' new=' + fresh.join(',') + ' gone=' + gone.length);
    check('AT2', 'objects', 'every existing object except the pages\' own objects and their resource holders is byte-identical (changed = ' + changed.join(',') + ')', changed.length > 0 && !extra.length && !gone.length, { extra: extra, gone: gone });
    var cn = []; pgs.forEach(function (pn) { contentsOf(a[pn]).forEach(function (c) { cn.push(c); }); });
    check('AT2', 'content-streams', 'EVERY existing content stream (' + cn.length + ' of them, all three pages) is byte-identical', cn.length >= 3 && cn.every(function (c) { return a[c] === b[c]; }), cn.filter(function (c) { return a[c] !== b[c]; }));
    check('AT2', 'new-objects', 'the new objects are 2 content streams and 2 fonts (' + fresh.length + ' new), each page\'s /Contents ends with its new stream and still lists the old ones', fresh.length === 4 && [2, 3].every(function (p) { var o = contentsOf(a[pgs[p - 1]]), n = contentsOf(b[pgs[p - 1]]); return n.length === o.length + 1 && J(n.slice(0, o.length)) === J(o) && fresh.indexOf(n[n.length - 1]) >= 0; }), { fresh: fresh, p2: contentsOf(b[pgs[1]]), p3: contentsOf(b[pgs[2]]) });
    var f1 = tmpFile(edited), r1 = pixDiff(raster(f0, 1), raster(f1, 1), null, 0);
    check('AT2', 'other-page-pixels', 'the page that was not edited (1) is pixel-identical', r1.size && r1.n === 0, r1);
    var st = Object.keys(b).filter(function (n) { return /\/Type\s*\/Font\b/.test(b[n]) && !(n in a); }).map(function (n) { return b[n].replace(/\s+/g, ' ').trim(); });
    check('AT2', 'font-objects', 'the new fonts are standard WinAnsi fonts (no font file embedded): ' + J(st), st.length === 2 && st.every(function (s) { return /\/BaseFont \/(Helvetica|Times-Bold)\b/.test(s) && /WinAnsiEncoding/.test(s) && !/FontFile/.test(s); }), st);
  });
  await guard('AT3', async function () {
    if (!edited || !HAVE.poppler) return inconclusive('AT3', 'no edited file or no poppler: nothing judged');
    var L2 = await layerOf(edited, 2), L3 = await layerOf(edited, 3), t2 = L2.T.list.filter(function (t) { return t.text === 'HOME ALONE 2025'; })[0], t3a = L3.T.list.filter(function (t) { return t.text === 'Pay (net) by C:\\files'; })[0], t3b = L3.T.list.filter(function (t) { return t.text === 'Second (line) Tg :)'; })[0];
    check('AT3', 'targets', 'the layers built from the EDITED file offer the added lines as writable run targets: page 2 "HOME ALONE 2025", page 3 both lines of the two-line text', !!t2 && !t2.lock && !!t3a && !t3a.lock && !!t3b && !t3b.lock, [!!t2, !!t3a, !!t3b, t2 && t2.lock, t3a && t3a.lock, t3b && t3b.lock]);
    if (!t2 || t2.lock) return;
    var edit = { cell: 'A' + (t2.run + 1), page: 2, box: t2.edit || t2.box, oldText: t2.text, newText: 'HOME ALONE 2026', align: 'left' }, W = await PW.rewriteText(edited, [edit], { substitute: true });
    check('AT3', 'typo-fixed', 'a double-click-style edit of the added text (rewriteText on the layer\'s own target, "2025" -> "2026") succeeds', W.ok, W.refused); if (!W.ok) return;
    var f2 = tmpFile(W.bytes), f1 = tmpFile(edited), rd = readers();
    Object.keys(rd).forEach(function (name) { var d = diffToks(toks(rd[name](f1, 2)), toks(rd[name](f2, 2))); check('AT3', name + '-fix', name + ' reads page 2 after the fix: "2025" gone, "2026" there, nothing else changed', J(d) === J({ removed: ['2025'], added: ['2026'] }), d); });
  });
  // ── AT4 refusals ──
  await guard('AT4', async function () {
    var good = { page: 2, x: 72, y: 600, text: 'ok' }, want = [
      ['thai', { text: 'สวัสดี' }, 'script-not-supported', /Thai/], ['arabic', { text: 'مرحبا' }, 'script-not-supported', /Arabic/], ['emoji', { text: 'ok \u{1F600}' }, 'no-glyph', /1F600/], ['cjk', { text: '\u6F22\u5B57' }, 'no-glyph', /6F22/], ['a-macron', { text: 'T\u0101man' }, 'no-glyph', /0101/],
      ['tab', { text: 'a\tb' }, 'control-character', /tab/], ['empty', { text: '' }, 'no-text', /no text/], ['spaces', { text: '   \n ' }, 'no-text', /no text/], ['bad-font', { text: 'x', font: 'Comic Sans' }, 'bad-font', /Comic Sans/], ['bad-size-small', { text: 'x', size: 2 }, 'bad-size', /4 to 144/], ['bad-size-big', { text: 'x', size: 500 }, 'bad-size', /4 to 144/],
      ['bad-color', { text: 'x', color: 'red' }, 'bad-color', /#rrggbb/], ['off-right', { text: 'a long line that cannot fit when it starts at the right edge', x: 560, size: 14 }, 'outside-page', /inside the page/], ['off-top', { text: 'x', y: 3 }, 'outside-page', /inside the page/], ['off-bottom', { text: 'x', y: 900 }, 'outside-page', /inside the page/], ['no-such-page', { text: 'x', page: 9 }, 'no-such-page', /3 page/]
    ], bad = [];
    for (var w of want) {
      var it = Object.assign({}, good, w[1]), r = await AT.addText(ledger, [it]);
      var okk = !r.ok && r.refused.length === 1 && r.refused[0].reason === w[2] && w[3].test(r.refused[0].message || '') && r.bytes === ledger && same(r.bytes, ledger) && r.added.length === 0;
      if (!okk) bad.push([w[0], r.ok, r.refused.map(function (x) { return x.reason + ': ' + x.message; })]);
      check('AT4', w[0], w[0] + ': refused as "' + w[2] + '" with its reason in words, nothing written, the file returned unchanged', okk, [r.ok, r.refused]);
    }
    var two = await AT.addText(ledger, [{ page: 2, x: 72, y: 600, text: 'fine' }, { page: 3, x: 72, y: 600, text: 'สวัสดี' }]);
    check('AT4', 'all-or-nothing', 'two items, the second Thai: NEITHER is written (ok false, bytes = input, sha256 equal)', !two.ok && two.added.length === 0 && sha(two.bytes) === sha(ledger), two.refused);
    var two2 = await AT.addText(ledger, [{ page: 2, x: 72, y: 600, text: 'fine' }, { page: 3, x: 590, y: 600, text: 'far too long to fit here', size: 20 }]);
    check('AT4', 'all-or-nothing-page-level', 'two items, the second off the page (found only once the file is read): NEITHER is written', !two2.ok && two2.added.length === 0 && sha(two2.bytes) === sha(ledger) && two2.refused[0].reason === 'outside-page', two2.refused);
    var ok2 = await AT.addText(ledger, [{ page: 2, x: 72, y: 600, text: 'caf\u00E9 \u20AC5 \u201Cquoted\u201D \u00DC' }]);   // what WinAnsi CAN show is accepted (the other side of the refusals)
    check('AT4', 'winansi-accepted', 'e-acute, the euro sign, curly quotes and U-umlaut are accepted (WinAnsi shows them): the refusals are not blanket', ok2.ok, ok2.refused);
    if (ok2.ok && HAVE.poppler) { var t = toks(popplerText(tmpFile(ok2.bytes), 2)); check('AT4', 'winansi-read', 'poppler reads them back: "caf\u00E9", "\u20AC5", "\u201Cquoted\u201D", "\u00DC"', ['caf\u00E9', '\u20AC5', '\u201Cquoted\u201D', '\u00DC'].every(function (x) { return t.indexOf(x) >= 0; }), t.slice(-8)); }
    say('§ATX-REFUSALS tried=' + want.length + ' badOnes=' + J(bad));
  });
  // ── AT5 graphics state ──
  await guard('AT5', async function () {
    if (!HAVE.poppler) return inconclusive('AT5', 'poppler missing');
    var SP = AF.statePages(), file = AF.plain(SP.map(function (x) { return x[1]; })), ff = tmpFile(file);
    for (var i = 0; i < SP.length; i++) {
      var name = SP[i][0], p = i + 1, it = { page: p, x: 100, y: 400, text: 'STATE TEST ' + name.slice(0, 1), size: 14 }, r = await AT.addText(file, [it]);
      if (/^f-clip/.test(name)) {   // a clip at depth 0 (0 0 200 200 re W n: the lower-left 200 pt square): outside -> refused, inside -> written
        check('AT5', name + '-hidden-refused', name + ': text at (100,400) lies outside the page\'s own clip: refused as page-clip, file unchanged', !r.ok && r.refused[0].reason === 'page-clip' && same(r.bytes, file), r.refused);
        var r2 = await AT.addText(file, [{ page: p, x: 20, y: 800, text: 'INSIDE', size: 14 }]), f2 = tmpFile(r2.bytes);
        check('AT5', name + '-inside-written', name + ': text at (20,800) lies inside the clip: written', r2.ok, r2.refused);
        if (r2.ok) { var dd = pixDiff(raster(ff, p), raster(f2, p), r2.added[0].box, tolOf(r2.added[0])); judgeInk('AT5', name + '-inside', r2.added[0], dd, name + ' inside the clip'); }
        continue;
      }
      check('AT5', name + '-ok', name + ': written (depth ' + (r.ok ? 'see log' : '-') + ')', r.ok, r.refused); if (!r.ok) continue;
      var f1 = tmpFile(r.bytes), d = pixDiff(raster(ff, p), raster(f1, p), r.added[0].box, tolOf(r.added[0]));
      judgeInk('AT5', name, r.added[0], d, name);
      var t = toks(popplerText(f1, p)); check('AT5', name + '-text', name + ': poppler reads "STATE TEST ' + name.slice(0, 1) + '"', t.slice(-3).join(' ') === 'STATE TEST ' + name.slice(0, 1) || t.join(' ').indexOf('STATE TEST ' + name.slice(0, 1)) >= 0, t.slice(-4));
    }
    var lg = CAP.filter(function (l) { return /^§PDF_APPEND ok=true/.test(l); }).map(function (l) { return (/p\d+:stream=.*$/.exec(l) || [''])[0]; }); say('§ATX-STATES ' + lg.join(' | '));
  });
  // ── AT6 page refusals ──
  await guard('AT6', async function () {
    var t2 = await FX.turned(ledger, 2), sh = await FX.shared(ledger, 1, 2);
    var r = await AT.addText(t2, [{ page: 2, x: 72, y: 600, text: 'x' }]); check('AT6', 'turned', 'turned page 2: refused as rotated-page, in words, file unchanged', !r.ok && r.refused[0].reason === 'rotated-page' && /turned/.test(r.refused[0].message) && same(r.bytes, t2), r.refused);
    var r3 = await AT.addText(t2, [{ page: 3, x: 72, y: 600, text: 'still fine' }]); check('AT6', 'turned-neighbour', 'the turned file\'s page 3 still takes text', r3.ok, r3.refused);
    var s1 = await AT.addText(sh, [{ page: 1, x: 72, y: 600, text: 'x' }]), s2 = await AT.addText(sh, [{ page: 2, x: 72, y: 600, text: 'x' }]);
    check('AT6', 'shared', 'pages 1 and 2 share one content stream: each refused as shared-content, file unchanged', !s1.ok && !s2.ok && s1.refused[0].reason === 'shared-content' && s2.refused[0].reason === 'shared-content' && same(s1.bytes, sh) && same(s2.bytes, sh), [s1.refused, s2.refused]);
    var s3 = await AT.addText(sh, [{ page: 3, x: 72, y: 600, text: 'still fine' }]); check('AT6', 'shared-neighbour', 'the shared-stream file\'s page 3 still takes text', s3.ok, s3.refused);
    if (HAVE.gs) {
      var f = tmpFile(ledger), enc = path.join(TMP, 'enc.pdf'), g = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-sOwnerPassword=owner1', '-sUserPassword=user1', '-dEncryptionR=3', '-dKeyLength=128', '-dPermissions=-4', '-sOutputFile=' + enc, f]);
      if (g.status === 0 && fs.existsSync(enc)) { var eb = new Uint8Array(fs.readFileSync(enc)), re = await AT.addText(eb, [{ page: 1, x: 72, y: 600, text: 'x' }]); check('AT6', 'encrypted', 'a file encrypted by ghostscript (an independent writer): refused as encrypted, in words, unchanged', !re.ok && re.refused[0].reason === 'encrypted' && /encrypted/.test(re.refused[0].message) && same(re.bytes, eb), re.refused); }
      else inconclusive('AT6', 'ghostscript could not make an encrypted file: the encrypted case was not judged');
    } else inconclusive('AT6', 'ghostscript missing: the encrypted case was not judged');
  });
  // ── AT7 history ──
  await guard('AT7', async function () {
    check('AT7', 'names', 'addSheetOf(1) = "_door_add", (2) = "_door_add p2", (3) = "_door_add p3"; sheetOf and textSheetOf unchanged', PH.addSheetOf(1) === '_door_add' && PH.addSheetOf(2) === '_door_add p2' && PH.addSheetOf(3) === '_door_add p3' && PH.sheetOf(2) === 'Report p2' && PH.textSheetOf(2) === '_door_text p2', [PH.addSheetOf(1), PH.addSheetOf(2), PH.addSheetOf(3)]);
    var hist = [], lines = [], snap = null, ops = [], add = async function (page, row, text, where, actor) {
      var rec = await PW.record(SH, hist, snap, [{ cell: 'A' + row, newText: text }, { cell: 'B' + row, newText: where }], actor || 'you', undefined, PH.addSheetOf(page));
      if (rec.entry) { hist.push(rec.entry); lines.push(rec.line); snap = rec.snapshot; rec.entry.payload.ops.forEach(function (o) { ops.push(o.sheet + '!' + o.cell); }); } return rec;
    };
    await add(1, 1, 'first', '72 600 Helvetica 14 #000000'); await add(2, 1, 'second', '72 600 Helvetica 14 #000000'); await add(2, 2, 'third', '72 650 Times-Bold 12 #cc0000'); await add(3, 1, 'fourth', '1 2 Courier 9 #000000');
    check('AT7', 'sheets', 'four adds: "_door_add!A1", "_door_add p2!A1", "_door_add p2!A2", "_door_add p3!A1" (+ the B cells): distinct cells, one sheet per page', ['_door_add!A1', '_door_add p2!A1', '_door_add p2!A2', '_door_add p3!A1', '_door_add!B1', '_door_add p2!B2'].every(function (w) { return ops.indexOf(w) >= 0; }) && new Set(ops).size === ops.length, ops);
    await add(2, 2, '', '', 'you (undo)'); await add(2, 2, 'third', '72 650 Times-Bold 12 #cc0000', 'you (redo)');
    var v = await SH.verify(lines); check('AT7', 'verifies', 'the chain of ' + lines.length + ' entries (4 adds, an undo, a redo) verifies (kernel)', v.ok && lines.length === 6, v);
    var s = SH.asOf(hist, hist.length); check('AT7', 'redo-restores', 'after the undo and the redo "_door_add p2" A2 reads "third" again and B2 the place', s['_door_add p2'].A2.v === 'third' && /Times-Bold/.test(s['_door_add p2'].B2.v), s['_door_add p2']);
    // the saved file's history is bound to its pages: the _door_add sheets do not break the binding
    var W = await AT.addText(ledger, [{ page: 2, x: 72, y: 600, text: 'third' }]), saved = await PH.save(PW, W.bytes, lines), d = await PO.open(pdfjs, saved.bytes), ck = await PH.check(SH, RR, d.history || [], d.items);
    check('AT7', 'saved-bound', 'the PDF with its history inside re-opens, the history verifies and is bound to the pages (check state "ok": _door_ sheets are not pages)', saved.ok && (d.history || []).length === 6 && ck.state === 'ok', { n: (d.history || []).length, state: ck.state });
  });
}

// ── the page half (headless Chromium on the real pdf/index.html) ──
function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = MUTANTS[MUTANT];
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); }
      if (mut && path.relative(ROOT, p) === mut.file) { var t = b.toString('utf8'); if (t.indexOf(mut.from) < 0) say('§ATX-MUTANT-BROKEN marker not found: ' + mut.from); b = Buffer.from(t.replace(mut.from, mut.to), 'utf8'); }
      s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
async function pageHalf(ledger, prose) {
  if (!puppeteer) { ['AT8', 'AT9', 'AT10'].forEach(function (c) { inconclusive(c, 'puppeteer is not installed: the page was not driven'); }); return; }
  var srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', turned3 = await FX.turned(ledger, 3);
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'] });
  var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(TMP, 'dl') }).catch(function () {});
  var waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  var waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  var open = async function (bytes) { var f = tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await waitLog(/^§EDSHEET-LAYER page=1/, n, 30000); await sleep(300); return l; };
  var bytesOf = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  var scrollTo = function (p) { return pg.evaluate(function (n) { document.querySelector('.pg[data-p="' + n + '"]').scrollIntoView({ block: 'start' }); }, p); };
  var download = async function () { var n = logs.length; await pg.click('#b-pdf'); var l = await waitLog(/^§PDFWR-DOWNLOAD/, n, 20000); return { line: l, bytes: await bytesOf('lastPdf') }; };
  var modeOn = async function () { var on = await pg.evaluate(function () { return document.getElementById('at-btn').getAttribute('aria-pressed') === 'true'; }); if (!on) { var n = logs.length; await pg.click('#at-btn'); await waitLog(/^§ADDTEXT-MODE on=true/, n, 5000); } };
  var modeOff = async function () { var on = await pg.evaluate(function () { return document.getElementById('at-btn').getAttribute('aria-pressed') === 'true'; }); if (on) { await pg.click('#at-btn'); await sleep(150); } };
  var clientOf = function (p, x, y) { return pg.evaluate(function (n, x, y) { var d = document.querySelector('.pg[data-p="' + n + '"]'), r = d.getBoundingClientRect(), s = window.PdfPage.state.info.sizes[n - 1]; return { x: r.left + x / s[0] * r.width, y: r.top + y / s[1] * r.height, k: r.width / s[0] }; }, p, x, y); };
  // a real click on page p at page point (x, y) in Add text mode, the text typed, Enter (or the text set when it holds a character the keyboard cannot type)
  var addAt = async function (p, x, y, text, o) {
    o = o || {}; await modeOn(); await scrollTo(p); await sleep(400); var c = await clientOf(p, x, y);
    await pg.evaluate(function (n, c) { var d = document.querySelector('.pg[data-p="' + n + '"]'), r = d.getBoundingClientRect(); if (c.y < 100 || c.y > window.innerHeight - 100) { var sc = document.getElementById('pages'); sc.scrollTop += c.y - window.innerHeight / 2; window.scrollBy(0, 0); } }, p, c); await sleep(200); c = await clientOf(p, x, y);
    var n = logs.length; await pg.mouse.click(c.x, c.y); try { await pg.waitForSelector('.at-ed textarea', { timeout: 5000 }); } catch (e) { var dbg = await pg.evaluate(function (x, y) { var el = document.elementFromPoint(x, y); return { el: el ? el.className + '/' + el.tagName : null, caps: document.querySelectorAll('.at-cap').length, pressed: document.getElementById('at-btn').getAttribute('aria-pressed'), scroll: window.scrollY, ih: window.innerHeight }; }, c.x, c.y); say('  §ATX-DEBUG addAt page=' + p + ' client=' + J(c) + ' ' + J(dbg) + ' logs=' + J(logs.slice(n).slice(-4))); throw e; }
    if (o.set) await pg.$eval('.at-ed textarea', function (t, v) { t.value = v; t.dispatchEvent(new Event('input')); }, text); else { var lines = text.split('\n'); for (var i = 0; i < lines.length; i++) { if (i) { await pg.keyboard.down('Shift'); await pg.keyboard.press('Enter'); await pg.keyboard.up('Shift'); } await pg.keyboard.type(lines[i]); } }
    await pg.keyboard.press('Enter'); var l = await waitLog(/^§ADDTEXT-PAGE /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(250);
    return { line: l, ui: logs.slice(n).filter(function (x) { return /^§ADDTEXT-UI /.test(x); })[0] || null, want: { x: x, y: y } };
  };
  var uiPoint = function (r) { var m = /click=([\d.-]+),([\d.-]+) baseline=([\d.-]+)/.exec(r.ui || '') || []; return { x: +m[1], y: +m[2], base: +m[3] }; };
  var statText = function () { return pg.evaluate(function () { return document.getElementById('stat').textContent; }); };
  var state = function () { return pg.evaluate(function () { var S = window.PdfPage.state; return { layer: S.layer ? S.layer.page : null, current: S.current, undo: S.undo.length, redo: S.redo.length, entries: S.history.length, lines: S.lines, actors: S.history.map(function (e) { return e.actor; }), snap: Object.keys(S.snap || {}), targets: S.layer ? S.layer.targets.list.map(function (t) { return { id: t.id, text: t.text, lock: t.lock, kind: t.kind }; }) : [] }; }); };
  var origSha = sha(ledger), f0 = tmpFile(ledger);
  var edited = null;
  try {
    await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
    // ── AT8 a real add on page 2, read back, then fixed through the same page ──
    await guard('AT8', async function () {
      if (!HAVE.poppler || !HAVE.gs) return inconclusive('AT8', 'poppler or ghostscript missing');
      var o = await open(ledger); check('AT8', 'open', 'the made 3-page ledger opens in the real page', !!o && /pages=3 /.test(o), o);
      var vis = await pg.evaluate(function () { var b = document.getElementById('at-btn'); return { disabled: b.disabled, shown: b.offsetParent !== null }; });
      check('AT8', 'panel', 'the Add text panel is present and enabled with a file open (it sits in the side panel, not on the toolbar)', !vis.disabled && vis.shown && !!(await pg.$('aside #at-btn')) && !(await pg.$('header #at-btn')), vis);
      var r = await addAt(2, 200, 450, 'Added in the page');
      check('AT8', 'add-ok', 'Add text on, a real click on page 2, typing, Enter: §ADDTEXT-PAGE ok=true page=2 (the sheet "_door_add p2")', !!r.line && /ok=true page=2 cell=_door_add p2!A1/.test(r.line), r.line);
      var up = uiPoint(r); check('AT8', 'click-maps', 'the click was mapped to the page point asked for: (' + up.x + ', ' + up.y + ') within 0.7 pt of (200, 450) (a screen pixel is about 0.6 pt here)', Math.abs(up.x - 200) <= 0.7 && Math.abs(up.y - 450) <= 0.7, up);
      var dl = await download(); check('AT8', 'download', 'Download PDF hands over the file (§PDFWR-DOWNLOAD, history inside)', !!dl.line && /historyInFile=true/.test(dl.line) && !!dl.bytes, dl.line); if (!dl.bytes) return;
      var f1 = tmpFile(dl.bytes), rd = readers(), exp = { 1: { removed: [], added: [] }, 2: { removed: [], added: ['Added', 'in', 'page', 'the'] }, 3: { removed: [], added: [] } };
      Object.keys(rd).forEach(function (name) { for (var p = 1; p <= 3; p++) { var d = diffToks(toks(rd[name](f0, p)), toks(rd[name](f1, p))); check('AT8', name + '-p' + p, name + ' reads the DOWNLOADED file, page ' + p + ': added ' + J(exp[p].added) + ' and nothing else', J(d) === J(exp[p]), d); } });
      var item = AT.layout({ page: 2, x: up.x, y: up.base, text: 'Added in the page', size: 12 }), d = pixDiff(raster(f0, 2), raster(f1, 2), item.box, tolOf(item));
      judgeInk('AT8', 'place', { x: up.x, y: up.base, size: 12, box: item.box }, d, 'the text typed at the clicked point of page 2 (the click is the top-left; the baseline is 0.8 x 12 pt below it)');
      var info = await state(); var mine = info.targets.filter(function (t) { return t.text === 'Added in the page' && !t.lock; });
      check('AT8', 'layer-offers-it', 'the layer on page 2 (layer page ' + info.layer + ') offers "Added in the page" as an editable target (R9)', info.layer === 2 && mine.length === 1, { layer: info.layer, mine: mine.length });
      var ck = await (async function () { var d1 = await PO.open(pdfjs, dl.bytes), lines = d1.history || [], v = lines.length ? await SH.verify(lines) : { ok: false }, c = await PH.check(SH, RR, lines, d1.items), ops = []; (c.history || []).forEach(function (e) { e.payload.ops.forEach(function (o) { ops.push(o.sheet + '!' + o.cell); }); }); return { n: lines.length, v: v, state: c.state, ops: ops }; })();
      check('AT8', 'history-in-file', 'the downloaded file carries its history: the kernel verifies the chain, it matches the pages, and it holds _door_add p2!A1 (the text) and _door_add p2!B1 (where)', ck.n >= 1 && ck.v.ok && ck.state === 'ok' && ck.ops.indexOf('_door_add p2!A1') >= 0 && ck.ops.indexOf('_door_add p2!B1') >= 0, ck);
      check('AT8', 'stat-words', 'the status line says what was added, on which page, in which font', /Added "Added in the page" on page 2 in Helvetica 12 pt/.test(await statText()), await statText());
      // R9 through the page: leave Add mode, double-click the added text, fix it
      await modeOff(); var tg = mine[0], sel = '.el-layer[data-page="2"] .el-t[data-id="' + tg.id + '"]';
      await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(200); var cc = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      var n = logs.length; await pg.mouse.click(cc.x, cc.y, { clickCount: 2 }); await pg.waitForSelector('.el-ed input', { timeout: 5000 }); await pg.$eval('.el-ed input', function (i) { i.select(); }); await pg.keyboard.type('Added on the page'); await pg.keyboard.press('Enter');
      var e2 = await waitLog(/^§EDSHEET-EDIT /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(250);
      check('AT8', 'typo-fixed-in-page', 'a double-click on the added text and typing "Added on the page": §EDSHEET-EDIT ok=true', !!e2 && /ok=true/.test(e2), e2);
      var dl2 = await download(), f2 = tmpFile(dl2.bytes);
      Object.keys(rd).forEach(function (name) { var d = diffToks(toks(rd[name](f0, 2)), toks(rd[name](f2, 2))); check('AT8', name + '-fixed', name + ' reads the file after the fix, page 2: added ["Added","on","page","the"], nothing else (the typo fix replaced "in")', J(d) === J({ removed: [], added: ['Added', 'on', 'page', 'the'] }), d); });
      var d2 = await PO.open(pdfjs, dl2.bytes), ck2 = await PH.check(SH, RR, d2.history || [], d2.items); check('AT8', 'history-after-fix', 'after the fix the downloaded file\'s history still verifies and is bound to its pages', ck2.state === 'ok', ck2.state);
      edited = dl.bytes;
    });
    // ── AT9 two adds, undo twice, redo twice ──
    await guard('AT9', async function () {
      if (!HAVE.poppler) return inconclusive('AT9', 'poppler missing');
      await open(ledger); var r2 = await addAt(2, 150, 500, 'Second page note'), r3 = await addAt(3, 100, 520, 'Third page note');
      check('AT9', 'two-adds', 'two adds in one session: page 2 then page 3 (§ADDTEXT-PAGE ok=true twice; sheets "_door_add p2" and "_door_add p3")', !!r2.line && !!r3.line && /ok=true page=2 cell=_door_add p2!A1/.test(r2.line) && /ok=true page=3 cell=_door_add p3!A1/.test(r3.line), [r2.line, r3.line]);
      var both = await bytesOf('bytes'), s0 = await state(); await modeOff(); await scrollTo(1); await sleep(500); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 1; }, 8000);
      var n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); var u1 = await waitLog(/^§EDSHEET-UNDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(400);
      var mid = await bytesOf('bytes'), i1 = await state(); check('AT9', 'undo-1', 'Ctrl+Z from page 1 takes back the page 3 text: page 3 comes into view, its layer is built (layer page ' + i1.layer + ', current ' + i1.current + ')', !!u1 && i1.layer === 3 && i1.current === 3, { u1: u1, i1: { layer: i1.layer, current: i1.current } });
      check('AT9', 'undo-1-text', 'poppler: page 3 no longer reads "Third", page 2 still reads "Second"', toks(popplerText(tmpFile(mid), 3)).indexOf('Third') < 0 && toks(popplerText(tmpFile(mid), 2)).indexOf('Second') >= 0, null);
      n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-UNDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(400);
      var orig = await bytesOf('bytes'), i2 = await state();
      check('AT9', 'goes-to-page-2', 'the second undo brings page 2 into view (layer page ' + i2.layer + ')', i2.layer === 2 && i2.current === 2, { layer: i2.layer, current: i2.current });
      check('AT9', 'sha-original', 'after both undos the file is byte-identical to the file opened (sha256 ' + origSha.slice(0, 12) + ')', sha(orig) === origSha, sha(orig));
      var v = await SH.verify(i2.lines); check('AT9', 'history-undo', 'the history holds two "you (undo)" entries and still verifies (' + i2.lines.length + ' entries)', i2.actors.filter(function (a) { return a === 'you (undo)'; }).length === 2 && v.ok, { actors: i2.actors, v: v });
      n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-REDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(400);
      var r1 = await bytesOf('bytes'); check('AT9', 'redo-1', 'Ctrl+Shift+Z re-applies the page 2 text: byte-identical to the file after the first add only (the state before the page 3 undo)', sha(r1) === sha(mid), [sha(r1).slice(0, 12), sha(mid).slice(0, 12)]);
      n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-REDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(400);
      var r2b = await bytesOf('bytes'), s2 = await state(); check('AT9', 'redo-2', 'the second redo gives back the file with both texts (sha256 equal to the one before the undos)', sha(r2b) === sha(both), [sha(r2b).slice(0, 12), sha(both).slice(0, 12)]);
      var v2 = await SH.verify(s2.lines), sheets = {}; s2.lines.forEach(function (l) { JSON.parse(l).payload.ops.forEach(function (o) { sheets[o.sheet] = (sheets[o.sheet] || 0) + 1; }); });
      check('AT9', 'history-redo', 'after the redos the chain of ' + s2.lines.length + ' entries verifies; undo and redo are recorded as "_door_add p2"/"_door_add p3" cells', v2.ok && !!sheets['_door_add p2'] && !!sheets['_door_add p3'] && s2.actors.filter(function (a) { return a === 'you (redo)'; }).length === 2, { v: v2, sheets: sheets, actors: s2.actors });
    });
    // ── AT10 refusals shown in words ──
    await guard('AT10', async function () {
      await open(ledger); var n0 = (await state()), r = await addAt(2, 150, 500, 'สวัสดี', { set: true }), st = await statText(), after = await bytesOf('bytes'), s1 = await state();
      check('AT10', 'thai-said', 'Thai text typed on page 2: the status line says nothing was added and why (Thai; no standard PDF font has the letters), §ADDTEXT-PAGE ok=false reason=script-not-supported', /Nothing was added/.test(st) && /Thai/.test(st) && /no standard PDF font/.test(st) && /ok=false page=2 reason=script-not-supported/.test(r.line || ''), { st: st, line: r.line });
      check('AT10', 'thai-unchanged', 'the file is byte-identical (sha256), no history entry, no undo step', sha(after) === origSha && s1.entries === n0.entries && s1.undo === 0, { entries: s1.entries, undo: s1.undo });
      var r2 = await addAt(2, 150, 500, 'Tāman', { set: true }), st2 = await statText(); check('AT10', 'a-macron-said', 'a letter the standard fonts lack (a-macron) is said in words with its code (U+0101), nothing written', /U\+0101/.test(st2) && sha(await bytesOf('bytes')) === origSha, st2);
      await modeOff(); await open(turned3); var t3 = await addAt(3, 150, 500, 'x'), st3 = await statText(), s3 = await state();
      check('AT10', 'turned-said', 'page 3 of a file whose page 3 is turned: refused in words ("turned"), unchanged, no history entry', /Nothing was added/.test(st3) && /turned/.test(st3) && /reason=rotated-page/.test(t3.line || '') && sha(await bytesOf('bytes')) === sha(turned3) && s3.entries === 0, { st: st3, line: t3.line });
      var t1 = await addAt(1, 150, 500, 'page one still works'), s4 = await state(); check('AT10', 'neighbour-works', 'the same file\'s page 1 still takes text (ok=true), one history entry on "_door_add"', !!t1.line && /ok=true page=1 cell=_door_add!A1/.test(t1.line) && s4.entries === 1, t1.line);
      await modeOff();
    });
  } finally {
    try { await br.close(); } catch (e) { /* gone */ } srv.close();
  }
  var perr = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§ATX-PAGE-ERRORS count=' + perr.length + (perr.length ? ' first=' + J(perr[0]) : ''));
}

(async function main() {
  say('§ATX-SITE poppler=' + HAVE.poppler + ' ghostscript=' + HAVE.gs + ' pdfminer=' + HAVE.miner + ' puppeteer=' + !!puppeteer + (MUTANT ? ' mutant=' + MUTANT : ''));
  var ledger = await FX.ledger(), prose = await FX.prose();
  say('§ATX-FIXTURES ledger=' + ledger.length + ' prose=' + prose.length + ' sha=' + sha(ledger).slice(0, 12) + ',' + sha(prose).slice(0, 12));
  await engineHalf(ledger, prose);
  if (typeof pageHalf === 'function' && !(MUTANT && MUTANTS[MUTANT] && /^AT[1-7]$/.test(MUTANTS[MUTANT].kills))) await pageHalf(ledger, prose);
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!CASES[cs] && MUTANT) return; var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§ATX-SHIPPED-LOG node-side tags=' + J(tags));
  var killed = 0, total = 0;
  if (process.env.ATX_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var m = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { ATX_MUTANT: name, ATX_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§ATX-' + m.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); }), crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), broken2 = /§ATX-MUTANT-BROKEN/.test(out);
      var k = / verdict=FAIL/.test(line) && !crash && !broken2; if (k) killed++;
      say('§ATX-MUTANT name=' + name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (broken2 ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') + ' child="' + line.trim().slice(0, 140) + '"');
    }
    say('§ATX-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§ATX-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§ATX-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
