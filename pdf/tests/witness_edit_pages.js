#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-EDIT-PAGES (bim-compiler prompts/PDF_EDITING_BASICS.md E1: edit existing text and numbers on ANY page). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the edit layer was built for page 1 only (index.html buildLayer, p = 1; SHEET_FRONT_DOOR §18.3, §52 item 1). Does a word or a number on page 2 and page 3 of a multi-page PDF
//   edit in the REAL page, save, and does an independent reader see exactly that change and nothing else - with undo, the history inside the file, totals that follow and the page-level refusals all working on that page?
// Cases (each names its issue; verdict line `§EPG-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§EPG-VERDICT`):
//   EP1 REACH          every word poppler finds on page 1..3 is under a target of that page's layer; locked ones carry a reason          -> "pages 2+ have no targets"
//   EP2 ROUND TRIP     a word on page 2 and a word on page 3 in ONE write: poppler, ghostscript and pdfminer read exactly that change     -> the edit lands on page 1 / the wrong page / only our reader sees it
//   EP3 NOTHING MOVED  objects outside the edited pages' content streams byte-identical; other pages' pixels 0 different; edited page 0 outside its box -> an edit disturbs the rest of the file
//   EP4 TOTALS FOLLOW  page 2's total follows a typed row figure in the same write; a total that did not hold is not repaired; pages 1, 3 untouched -> totals-follow works on page 1 only
//   EP5 HISTORY SHEETS a run edited on pages 1, 2, 3 at the SAME index: three sheets (_door_text, _door_text p2, _door_text p3), the chain verifies -> the A<n> collision of E1.1
//   EP6 PAGE REFUSALS  a turned page / a page sharing its content stream: every run locked with the page reason, an edit refused by it, bytes unchanged; the other pages stay editable -> a refused page silently edited
//   EP7 PAGE LAYER     real page: exactly ONE layer, on the page in view after a real scroll, its target count = the log's; the selector shows and sets the page      -> layer stuck on page 1 / two layers / selector out of step
//   EP8 PAGE EDIT      real double-click and keystrokes on page 2 and 3: Download PDF read by three independent readers = exactly those changes; the history in the file verifies -> works in node, not in the page
//   EP9 UNDO / REDO    edit page 2, view page 3, Ctrl+Z: page 2 comes into view, sha256 = the original, the history has the undo and verifies; Ctrl+Shift+Z = the edited file -> undo restores something else
//   EP10 FONT SUB      a digit page 2's font lacks: closest standard font, red box on page 2, none in the exported file                       -> the §18.6 font rule only works on page 1
//   EP11 MARKS         with the layer on a turned page 3 the marks panel still reads page 1 (as with the layer on page 1)                    -> marking changes with the page being edited
// Independent readers: poppler (pdftotext -raw / -bbox, pdftoppm), ghostscript (txtwrite), pdfminer.six (python3, cwd an empty folder), node zlib / this file's own object scan; the repo's pdf.js is the fourth.
// Command: node pdf/tests/witness_edit_pages.js   (EPG_MUTANTS=1 adds the mutant sweep: each mutant must turn its named case FAIL; a crash is not a kill)   VACUOUS (INCONCLUSIVE) when puppeteer / poppler / ghostscript are missing.
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'epg_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'epg_empty_'));
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var MUTANT = process.env.EPG_MUTANT || '';
var MUTANTS = {
  'layer-page1-only': { kills: 'EP7', file: 'pdf/index.html', from: '/*MUT-PAGE1*/', to: 'p = 1;' },
  'text-sheet-shared': { kills: 'EP5', file: 'pdf/pdf_history.js', from: "Number(page) > 1 ? '_door_text p' + Number(page) : '_door_text'; /*MUT-TEXTSHEET*/", to: "'_door_text';" },
  'undo-stays-put': { kills: 'EP9', file: 'pdf/index.html', from: 'S.editPage = u.page; /*MUT-UNDOPAGE*/ go(u.page);', to: '' },
  'marks-read-current-layer': { kills: 'EP11', file: 'pdf/index.html', from: 'layer: function () { return S.base || S.layer; }', to: 'layer: function () { return S.layer; }' },
  'edit-written-on-page-1': { kills: 'EP8', file: 'pdf/index.html', from: 'edits = edits || [{ cell: cell, page: p,', to: 'edits = edits || [{ cell: cell, page: 1,' },
  'selector-stale': { kills: 'EP7', file: 'pdf/index.html', from: "$('ep').value = String(S.layer ? S.layer.page : S.editPage);", to: "$('ep').value = '1';" },
  'turned-page-not-refused': { kills: 'EP6', file: 'pdf/pdf_write.js', from: "if (rot) { out.lock = { reason: 'rotated-page'", to: "if (false && rot) { out.lock = { reason: 'rotated-page'" },
  'layer-does-not-follow': { kills: 'EP7', file: 'pdf/index.html', from: 'var p = S.current; if (S.layer.page === p) return;', to: 'var p = S.current; return;' }
};

var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = loadWriter(), PH = require(path.join(PDFD, 'pdf_history.js')), EL = require(path.join(PDFD, 'edit_layer.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js'));
function loadWriter() {   // a mutant of the engine file is written beside a copy of report_reader.js in a temp folder and required from there (the tree is never touched)
  var m = MUTANTS_FILE_OF(process.env.EPG_MUTANT || ''); if (!m || m.file !== 'pdf/pdf_write.js') return require(path.join(PDFD, 'pdf_write.js'));
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'epg_mut_')), t = fs.readFileSync(path.join(PDFD, 'pdf_write.js'), 'utf8'); if (t.indexOf(m.from) < 0) say('§EPG-MUTANT-BROKEN marker not found: ' + m.from);
  fs.writeFileSync(path.join(d, 'pdf_write.js'), t.replace(m.from, m.to)); fs.copyFileSync(path.join(PDFD, 'report_reader.js'), path.join(d, 'report_reader.js')); return require(path.join(d, 'pdf_write.js'));
}
function MUTANTS_FILE_OF(n) { return n && MUTANTS[n] || null; }
var FX = require('./pages_fixture.js');
console.log = function (s) { CAP.push(String(s)); };   // the shipped § lines of the node modules are kept in CAP (and counted at the end), not mixed into the verdict lines
var CASES = {}, ORDER = ['EP1', 'EP2', 'EP3', 'EP4', 'EP5', 'EP6', 'EP7', 'EP8', 'EP9', 'EP10', 'EP11'], J = JSON.stringify, CAP = [];
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function say(s) { process.stdout.write(s + '\n'); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §EPG-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 600))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §EPG-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }; var v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§EPG-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } }
function quietly(fn) { return Promise.resolve().then(fn); }   // the shipped § lines are read from CAP, never thrown away
function lastLog(re) { for (var i = CAP.length - 1; i >= 0; i--) if (re.test(CAP[i])) return CAP[i]; return null; }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
function same(a, b) { return a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null, gs: cp.spawnSync('gs', ['--version']).status === 0, miner: cp.spawnSync('python3', ['-c', 'import pdfminer'], { cwd: EMPTY }).status === 0 };

// ── independent readers ──
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function popplerText(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function gsText(f, p) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function minerText(f, p) { var o = cp.spawnSync('python3', ['-c', 'import sys\nfrom pdfminer.high_level import extract_text\nsys.stdout.write(extract_text(sys.argv[1], page_numbers=[int(sys.argv[2]) - 1]))', f, String(p)], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }); return o.stdout || ''; }   // cwd an empty folder: no planted module is imported
function readers() { var r = { poppler: popplerText, gs: gsText }; if (HAVE.miner) r.pdfminer = minerText; return r; }
function words(f, p) {   // poppler's words with their boxes in page points, y down
  var o = cp.spawnSync('pdftotext', ['-bbox', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }), out = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m;
  while ((m = re.exec(o.stdout || ''))) out.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], s: m[5].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"') }); return out;
}
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) {   // the words that are gone and the words that came, as multisets
  var b = multiset(before), a = multiset(after), removed = [], added = [];
  Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); });
  return { removed: removed.sort(), added: added.sort() };
}
function raster(f, p) { var base = path.join(TMP, 'r' + (++seq)); cp.spawnSync('pdftoppm', ['-gray', '-r', '60', '-f', String(p), '-l', String(p), f, base]); var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base)) === 0; })[0]; var b = fs.readFileSync(path.join(TMP, fn)), m = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(b.toString('latin1', 0, 30)); return { w: +m[1], h: +m[2], px: b.subarray(m[0].length) }; }
// this file's own object scan (classic files: PDFKit and the engine's own output): object number -> body
function objScan(bytes) { var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b([\s\S]*?)\bendobj/g, m, out = {}; while ((m = re.exec(s))) out[m[1]] = m[3]; return out; }
function pageContentObjs(objs) {   // the content stream object numbers of each page, in page order (from /Pages /Kids)
  var pages = Object.keys(objs).filter(function (n) { return /\/Type\s*\/Pages\b/.test(objs[n]); })[0], kids = (/\/Kids\s*\[([^\]]*)\]/.exec(objs[pages]) || [, ''])[1].match(/\d+(?= 0 R)/g) || [];
  return kids.map(function (k) { return (objs[k].match(/\/Contents\s+(\d+)\s+0\s+R/) || [])[1]; });
}
function cellOf(R, text) { return Object.keys(R.sheet).filter(function (a) { return R.sheet[a].text === text; })[0]; }
async function reread(bytes) { var d = await PO.open(pdfjs, bytes); return d; }
async function layerOf(bytes, p, doc) {   // the page's layer exactly as the page builds it (index.html buildLayer): runs, the reader's sheet, no pictures
  doc = doc || await PO.open(pdfjs, bytes); var R = RR.read(doc.items, { page: p }), runs = [], fileWhy = null;
  try { runs = await PW.listRuns(bytes, p); if (runs.pageLock) { fileWhy = runs.pageLock; runs = []; } } catch (e) { fileWhy = { reason: (e && e.named) || 'damaged', message: String(e && e.message || e) }; }
  return { R: R, runs: runs, fileWhy: fileWhy, T: EL.targets(runs, R, [], fileWhy, doc.items[p - 1]), doc: doc };
}
function editOf(t, R, newText, p) { return { cell: t.cell || ('A' + (t.run + 1)), page: p, box: t.edit || t.box, oldText: t.text, newText: newText, align: 'left' }; }   // the edit index.html layerEdit builds for a text target
function inBox(w, b, m) { var cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2; m = m || 0; return cx >= b[0] - m && cx <= b[2] + m && cy >= b[1] - m && cy <= b[3] + m; }

// ── the engine half (node) ──
async function engineHalf(ledger, prose, broken) {
  var L0 = {}, docs = {};
  // EP1
  await guard('EP1', async function () {
    if (!HAVE.poppler) return inconclusive('EP1', 'poppler is not installed: nothing judged');
    var f = tmpFile(ledger), g = tmpFile(prose), total = 0, miss = [], offered = {};
    for (var fx of [[ledger, f, 'ledger'], [prose, g, 'prose']]) {
      for (var p = 1; p <= 3; p++) {
        var Lr = await layerOf(fx[0], p), ws = words(fx[1], p), tg = Lr.T.list.filter(function (t) { return t.kind !== 'image'; });
        L0[fx[2] + p] = Lr; offered[fx[2] + p] = tg.length;
        ws.forEach(function (w) { total++; if (!tg.some(function (t) { return inBox(w, t.box, 3); })) miss.push(fx[2] + ' p' + p + ' "' + w.s + '"'); });
        check('EP1', fx[2] + '-p' + p + '-locks', fx[2] + ' page ' + p + ': every locked target names its reason (none expected on this made file)', tg.every(function (t) { return !t.lock || (t.why && t.lock); }) && Lr.T.stats.locked === 0, Lr.T.stats);
        check('EP1', fx[2] + '-p' + p + '-offered', fx[2] + ' page ' + p + ' offers more than 0 targets (the §52 limit was: none above page 1)', tg.length > 0, tg.length);
      }
    }
    check('EP1', 'every-word-covered', 'every one of the ' + total + ' words poppler finds on the six pages lies under a target of that page\'s layer', total > 0 && !miss.length, miss.slice(0, 6));
    say('§EPG-REACH words=' + total + ' offered=' + J(offered) + ' missed=' + miss.length);
  });
  // EP2 + EP3: one write, two pages
  var edited = null, base = ledger;
  await guard('EP2', async function () {
    if (!HAVE.poppler || !HAVE.gs) return inconclusive('EP2', 'poppler or ghostscript missing: no independent reader');
    var L2 = L0.ledger2 || await layerOf(ledger, 2), L3 = L0.ledger3 || await layerOf(ledger, 3), t2 = L2.T.list.filter(function (t) { return t.text === 'Accrued costs'; })[0], t3 = L3.T.list.filter(function (t) { return t.text === 'Reserves'; })[0];
    check('EP2', 'targets-found', 'the layers of page 2 and page 3 offer "Accrued costs" and "Reserves"', !!t2 && !!t3 && !t2.lock && !t3.lock, [!!t2, !!t3]);
    if (!t2 || !t3) return;
    var edits = [editOf(t2, L2.R, 'Accrued fees', 2), editOf(t3, L3.R, 'Surplus', 3)];
    var W = await quietly(function () { return PW.rewriteText(ledger, edits, { substitute: true }); });
    check('EP2', 'one-write-ok', 'ONE rewriteText call holding an edit on page 2 and one on page 3 succeeds', W.ok, W.refused);
    if (!W.ok) return; edited = W.bytes;
    check('EP2', 'pages-recorded', 'the changes say page 2 and page 3', W.changes.map(function (c) { return c.page; }).sort().join() === '2,3', W.changes.map(function (c) { return c.page; }));
    var f0 = tmpFile(ledger), f1 = tmpFile(edited), rd = readers(), exp = { 1: { removed: [], added: [] }, 2: { removed: ['costs'], added: ['fees'] }, 3: { removed: ['Reserves'], added: ['Surplus'] } };
    Object.keys(rd).forEach(function (name) {
      for (var p = 1; p <= 3; p++) { var d = diffToks(toks(rd[name](f0, p)), toks(rd[name](f1, p))); check('EP2', name + '-p' + p, name + ' reads page ' + p + ': removed ' + J(exp[p].removed) + ' added ' + J(exp[p].added) + ' and nothing else', J(d) === J(exp[p]), d); }
    });
    var w1 = words(f1, 2).filter(function (w) { return w.s === 'fees'; })[0], w0 = words(f0, 2).filter(function (w) { return w.s === 'costs'; })[0];
    check('EP2', 'place', 'poppler finds "fees" on page 2 where "costs" stood (its box starts within 1.5 pt of the old one; same baseline)', !!w1 && !!w0 && Math.abs(w1.x0 - w0.x0) < 1.5 && Math.abs(w1.y1 - w0.y1) < 1.5, [w0, w1]);
    check('EP2', 'pdfjs', 'the repo\'s pdf.js reads page 2 with "Accrued fees" and page 3 with "Surplus", page 1 unchanged', await (async function () { var d = await reread(edited); return d.ok && d.text[1].indexOf('Accrued fees') >= 0 && d.text[2].indexOf('Surplus') >= 0 && d.text[0] === (await reread(ledger)).text[0]; })(), null);
    if (!HAVE.miner) say('  §EPG-NOTE pdfminer is not installed: two independent readers + pdf.js judged');
    L0.W = W; L0.edits = edits;
  });
  await guard('EP3', async function () {
    if (!edited) return inconclusive('EP3', 'EP2 made no edited file: nothing judged');
    var a = objScan(ledger), b = objScan(edited), cn = pageContentObjs(a), allowed = {}; [cn[1], cn[2]].forEach(function (n) { allowed[n] = 1; });
    var changed = Object.keys(b).filter(function (n) { return a[n] !== b[n]; }), gone = Object.keys(a).filter(function (n) { return !(n in b); }), extra = changed.filter(function (n) { return !allowed[n]; });
    say('§EPG-OBJECTS before=' + Object.keys(a).length + ' after=' + Object.keys(b).length + ' changed=' + changed.join(',') + ' pageContents=' + cn.join(',') + ' gone=' + gone.length);
    check('EP3', 'objects', 'every object except the content streams of pages 2 and 3 is byte-identical (changed = ' + changed.join(',') + '; allowed ' + Object.keys(allowed).join(',') + ')', changed.length > 0 && !extra.length && !gone.length, { extra: extra, gone: gone });
    check('EP3', 'both-changed', 'the content streams of page 2 and page 3 did change (the edit is in them)', changed.indexOf(cn[1]) >= 0 && changed.indexOf(cn[2]) >= 0, changed);
    var f0 = tmpFile(ledger), f1 = tmpFile(edited), boxes = { 2: L0.edits[0].box, 3: L0.edits[1].box };
    for (var p = 1; p <= 3; p++) {
      var r0 = raster(f0, p), r1 = raster(f1, p), diff = 0, out = 0, k = 60 / 72, bx = boxes[p];
      for (var y = 0; y < r0.h; y++) for (var x = 0; x < r0.w; x++) if (r0.px[y * r0.w + x] !== r1.px[y * r1.w + x]) { diff++; if (!bx || x < (bx[0] - 4) * k || x > (bx[2] + 40) * k || y < (bx[1] - 4) * k || y > (bx[3] + 4) * k) out++; }
      if (p === 1) check('EP3', 'raster-p1', 'poppler\'s raster of page 1 (untouched) differs in 0 pixels', diff === 0, diff);
      else check('EP3', 'raster-p' + p, 'poppler\'s raster of page ' + p + ': ' + diff + ' pixels differ, all inside the edited cell\'s box (outside: ' + out + ')', diff > 0 && out === 0, { diff: diff, out: out });
    }
  });
  // EP4 totals follow on page 2
  await guard('EP4', async function () {
    if (!HAVE.poppler) return inconclusive('EP4', 'poppler missing');
    var L2 = L0.ledger2 || await layerOf(ledger, 2), a = cellOf(L2.R, '2,430.40'), t = L2.T.list.filter(function (x) { return x.cell === a; })[0];
    check('EP4', 'verdict', 'page 2 as read ADDS_UP (its own total is a held SUM)', L2.R.verdict === 'ADDS_UP', L2.R.verdict);
    var F = PW.figureEdits(L2.R, a, '2,630.40');
    check('EP4', 'follow-set', 'typing 2,630.40 over 2,430.40 makes TWO edits (the figure and the total that held), both on page 2', F.ok && F.edits.length === 2 && F.edits.every(function (e) { return e.page === 2; }) && F.followed.length === 1, { ok: F.ok, n: F.edits && F.edits.length, followed: F.followed });
    if (!F.ok) return;
    var W = await quietly(function () { return PW.rewriteText(ledger, F.edits, { substitute: true }); }); check('EP4', 'written', 'one write of both edits succeeds', W.ok, W.refused); if (!W.ok) return;
    var f0 = tmpFile(ledger), f1 = tmpFile(W.bytes), exp = { 1: { removed: [], added: [] }, 2: { removed: ['12,122.58', '2,430.40'], added: ['12,322.58', '2,630.40'] }, 3: { removed: [], added: [] } };
    for (var p = 1; p <= 3; p++) { var d = diffToks(toks(popplerText(f0, p)), toks(popplerText(f1, p))), g = diffToks(toks(gsText(f0, p)), toks(gsText(f1, p))); check('EP4', 'p' + p, 'poppler and ghostscript read page ' + p + ': removed ' + J(exp[p].removed) + ' added ' + J(exp[p].added), J(d) === J(exp[p]) && J(g) === J(exp[p]), { poppler: d, gs: g }); }
    var after = await reread(W.bytes), R2 = RR.read(after.items, { page: 2 });
    check('EP4', 'reread', 'the re-read page 2 still ADDS_UP (12,322.58 = the new rows)', R2.verdict === 'ADDS_UP', R2.verdict);
    // a total that did NOT hold is never repaired
    var Lb = await layerOf(broken, 2), ab = cellOf(Lb.R, '2,430.40'), Fb = PW.figureEdits(Lb.R, ab, '2,630.40');
    check('EP4', 'broken-read', 'the made page 2 whose printed total is 1.00 too high is NOT read as adding up (the reader finds no total that holds: nothing is judged)', Lb.R.verdict !== 'ADDS_UP', Lb.R.verdict);
    check('EP4', 'broken-not-repaired', 'typing a row figure on it makes ONE edit: the total that does not hold is not touched, nothing is invented', Fb.ok && Fb.edits.length === 1 && Fb.followed.length === 0, { n: Fb.edits && Fb.edits.length, followed: Fb.followed });
  });
  // EP6 page refusals
  await guard('EP6', async function () {
    if (!HAVE.poppler) return inconclusive('EP6', 'poppler missing');
    var cases = [['turned', await FX.turned(ledger, 2), 'rotated-page', [2]], ['shared', await FX.shared(ledger, 1, 2), 'shared-content', [1, 2]]];
    for (var c of cases) {
      var bytes = c[1];
      for (var p = 1; p <= 3; p++) {
        var Lr = await layerOf(bytes, p), refused = c[3].indexOf(p) >= 0, tg = Lr.T.list;
        if (refused) check('EP6', c[0] + '-p' + p + '-locked', c[0] + ': page ' + p + ' has the page-level reason "' + c[2] + '", offers nothing writable, and every target it lists is locked with it (a turned page lists none: the viewer reads no upright text there)', !!Lr.fileWhy && Lr.fileWhy.reason === c[2] && tg.every(function (t) { return t.lock === c[2] && t.why; }) && Lr.T.stats.writableRuns === 0 && Lr.T.list.filter(function (t) { return !t.lock; }).length === 0, { why: Lr.fileWhy, n: tg.length });
        else check('EP6', c[0] + '-p' + p + '-open', c[0] + ': page ' + p + ' stays editable (no page reason, targets offered, none locked)', !Lr.fileWhy && tg.length > 0 && tg.every(function (t) { return !t.lock; }), { why: Lr.fileWhy, n: tg.length });
      }
      var L2 = await layerOf(bytes, 2), tw = (L2.R.sheet && cellOf(L2.R, 'Accrued costs')) || null;
      var e2 = { cell: tw || 'B3', page: 2, box: (L2.R.map[tw] || { box: [0, 0, 1, 1] }).box, oldText: 'Accrued costs', newText: 'Accrued fees', align: 'left' };
      var W = await quietly(function () { return PW.rewriteText(bytes, [e2], { substitute: true }); });
      check('EP6', c[0] + '-refused', c[0] + ': an edit typed on page 2 is refused with the reason "' + c[2] + '" (page 2 is not editable in a ' + c[0] + ' file) and writes nothing', !W.ok && (!W.bytes || same(W.bytes, bytes)) && W.refused[0] && W.refused[0].reason === (c[3].indexOf(2) >= 0 ? c[2] : 'x'), W.refused);
      if (c[3].indexOf(2) < 0) continue;
      var L3 = await layerOf(bytes, 3), t3 = L3.T.list.filter(function (t) { return t.text === 'Reserves'; })[0], W3 = await quietly(function () { return PW.rewriteText(bytes, [editOf(t3, L3.R, 'Surplus', 3)], { substitute: true }); });
      check('EP6', c[0] + '-neighbour', c[0] + ': page 3 of the same file still takes an edit', W3.ok, W3.refused);
    }
  });
  return { L0: L0 };
}

// ── the page half (headless Chromium on the real pdf/index.html) ──
function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = MUTANTS[MUTANT];
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); }
      if (mut && path.relative(ROOT, p) === mut.file) { var t = b.toString('utf8'); if (t.indexOf(mut.from) < 0) say('§EPG-MUTANT-BROKEN marker not found: ' + mut.from); b = Buffer.from(t.replace(mut.from, mut.to), 'utf8'); }
      s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
async function pageHalf(ledger, prose, turned3) {
  if (!puppeteer) { ['EP7', 'EP8', 'EP9', 'EP10', 'EP11'].forEach(function (c) { inconclusive(c, 'puppeteer is not installed: the page was not driven'); }); return; }
  var srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html';
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'] });
  var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(TMP, 'dl') }).catch(function () {});
  var waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  var waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  var open = async function (bytes) { var f = tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await waitLog(/^§EDSHEET-LAYER page=1/, n, 30000); await sleep(300); return l; };
  var bytesOf = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  var layerInfo = function () { return pg.evaluate(function () { var S = window.PdfPage.state, ls = document.querySelectorAll('.el-layer'); return { layers: Array.prototype.map.call(ls, function (x) { return { page: Number(x.dataset.page), targets: x.querySelectorAll('.el-t').length, subs: x.querySelectorAll('.el-sub').length, parent: Number(x.parentNode.dataset.p) }; }), sLayer: S.layer ? S.layer.page : null, base: S.base ? S.base.page : null, current: S.current, editPage: S.editPage, ep: document.getElementById('ep').value, epHidden: document.getElementById('ep-row').hidden, undo: S.undo.length, redo: S.redo.length, entries: S.history.length }; }); };
  var scrollTo = function (p) { return pg.evaluate(function (n) { document.querySelector('.pg[data-p="' + n + '"]').scrollIntoView({ block: 'start' }); }, p); };   // a real scroll: the observer and track() carry it, not go()
  var targetSel = async function (p, text) { return pg.evaluate(function (n, t) { var S = window.PdfPage.state; if (!S.layer || S.layer.page !== n) return null; var x = S.layer.targets.list.filter(function (q) { return q.text === t && !q.lock; })[0]; return x ? '.el-layer[data-page="' + n + '"] .el-t[data-id="' + x.id + '"]' : null; }, p, text); };
  var typeOn = async function (sel, text) {
    var n = logs.length; await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(150); var c = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await pg.mouse.click(c.x, c.y, { clickCount: 2 }); await pg.waitForSelector('.el-ed input', { timeout: 5000 });
    await pg.$eval('.el-ed input', function (i) { i.select(); }); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    var l = await waitLog(/^§EDSHEET-EDIT /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(200); return l;
  };
  var download = async function () { var n = logs.length; await pg.click('#b-pdf'); var l = await waitLog(/^§PDFWR-DOWNLOAD/, n, 20000); return { line: l, bytes: await bytesOf('lastPdf') }; };
  var cellAt = async function (p, text) { return pg.evaluate(function (n, t) { var S = window.PdfPage.state, R = S.layer && S.layer.page === n ? S.layer.R : null; if (!R) return null; return Object.keys(R.sheet).filter(function (a) { return R.sheet[a].text === t; })[0] || null; }, p, text); };
  try {
    await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
    // ── EP7 + EP8 + EP9 + EP10 on the ledger ──
    var ledgerSha = sha(ledger);
    await guard('EP7', async function () {
      var o = await open(ledger); check('EP7', 'open', 'the made 3-page ledger opens in the real page', !!o && /pages=3 /.test(o), o);
      var a = await layerInfo(); check('EP7', 'start', 'after opening: one layer, on page 1, the selector shows 1 of 3 and is visible', a.layers.length === 1 && a.layers[0].page === 1 && a.ep === '1' && !a.epHidden, a);
      var n = logs.length; await scrollTo(2); var f2 = await waitLog(/^§EDSHEET-LAYER page=2/, n, 10000); await sleep(300); var b = await layerInfo();
      var m = /cellTargets=(\d+) runTargets=(\d+) locked=(\d+)/.exec(f2 || '') || [], want = Number(m[1]) + Number(m[2]) + Number(m[3]);
      check('EP7', 'follows-scroll', 'a real scroll to page 2: the layer follows (§EDSHEET-LAYER page=2 within 10 s), ONE layer, on page 2, none left on page 1', !!f2 && b.layers.length === 1 && b.layers[0].page === 2 && b.layers[0].parent === 2 && b.sLayer === 2, { f2: f2, b: b });
      check('EP7', 'target-count', 'the layer of page 2 has exactly the log\'s count of targets (' + want + ')', !!f2 && b.layers[0] && b.layers[0].targets === want && want > 0, { want: want, got: b.layers[0] });
      check('EP7', 'selector-shows', 'the selector shows 2', b.ep === '2', b.ep);
      n = logs.length; await scrollTo(3); await waitLog(/^§EDSHEET-LAYER page=3/, n, 10000); await sleep(300); var c = await layerInfo();
      check('EP7', 'scroll-3', 'scroll to page 3: one layer, on page 3; selector 3', c.layers.length === 1 && c.layers[0].page === 3 && c.ep === '3', c);
      n = logs.length; await pg.$eval('#ep', function (e) { e.focus(); e.select(); }); await pg.keyboard.type('2'); await pg.keyboard.press('Enter'); await waitLog(/^§EDSHEET-LAYER page=2/, n, 10000); await sleep(300); var d = await layerInfo();
      check('EP7', 'selector-sets', 'typing 2 in the selector and Enter takes the layer to page 2 (§EDSHEET-PAGE-SELECT logged)', d.layers.length === 1 && d.layers[0].page === 2 && !!logs.slice(n).filter(function (x) { return /^§EDSHEET-PAGE-SELECT page=2/.test(x); })[0], { d: d, log: logs.slice(n).filter(function (x) { return /PAGE-SELECT/.test(x); }) });
      n = logs.length; await pg.$eval('#ep', function (e) { e.focus(); e.select(); }); await pg.keyboard.type('9'); await pg.keyboard.press('Enter'); await sleep(400); var e9 = await layerInfo();
      check('EP7', 'selector-refuses', 'a page that does not exist (9) moves nothing and the selector shows the layer\'s page again', e9.layers[0].page === 2 && e9.ep === '2', e9);
      await scrollTo(1); await sleep(600);
    });
    await guard('EP8', async function () {
      if (!HAVE.poppler || !HAVE.gs) return inconclusive('EP8', 'poppler or ghostscript missing');
      await scrollTo(2); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 2; }, 8000);
      var s2 = await targetSel(2, 'Accrued costs'); check('EP8', 'target-2', 'page 2\'s layer holds "Accrued costs" as an editable target', !!s2, s2); if (!s2) return;
      var e2 = await typeOn(s2, 'Accrued fees'); check('EP8', 'edit-2', 'a double-click on it, typing, Enter: §EDSHEET-EDIT ok=true (page 2)', !!e2 && /ok=true/.test(e2), e2);
      await scrollTo(3); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 3; }, 8000);
      var a3 = await cellAt(3, '6,835.46'), s3 = a3 && await pg.evaluate(function (n, a) { var S = window.PdfPage.state, x = S.layer.targets.list.filter(function (q) { return q.cell === a && !q.lock; })[0]; return x ? '.el-layer[data-page="' + n + '"] .el-t[data-id="' + x.id + '"]' : null; }, 3, a3);
      check('EP8', 'target-3', 'page 3\'s layer holds the figure 6,835.46 as an editable target', !!s3, s3); if (!s3) return;
      var e3 = await typeOn(s3, '6,835.50'); check('EP8', 'edit-3', 'typing 6,835.50 over it: §EDSHEET-EDIT ok=true (page 3), the total followed (§EDSHEET-FOLLOW followed=[...])', !!e3 && /ok=true/.test(e3) && logs.some(function (x) { return /^§EDSHEET-FOLLOW cell=\S+ followed=\[[A-Z]+\d+\]/.test(x); }), e3);
      var dl = await download(); check('EP8', 'download', 'Download PDF hands over the file (§PDFWR-DOWNLOAD, history inside)', !!dl.line && /historyInFile=true/.test(dl.line) && !!dl.bytes, dl.line); if (!dl.bytes) return;
      var f0 = tmpFile(ledger), f1 = tmpFile(dl.bytes), rd = readers(), exp = { 1: { removed: [], added: [] }, 2: { removed: ['costs'], added: ['fees'] }, 3: { removed: ['16,066.52', '6,835.46'], added: ['16,066.56', '6,835.50'] } };
      Object.keys(rd).forEach(function (name) { for (var p = 1; p <= 3; p++) { var d = diffToks(toks(rd[name](f0, p)), toks(rd[name](f1, p))); check('EP8', name + '-p' + p, name + ' reads the DOWNLOADED file, page ' + p + ': removed ' + J(exp[p].removed) + ' added ' + J(exp[p].added) + ' and nothing else', J(d) === J(exp[p]), d); } });
      // the history inside the file: carried, verified, bound to the pages
      var d1 = await PO.open(pdfjs, dl.bytes), lines = d1.history || [], v = lines.length ? await SH.verify(lines) : { ok: false }, ck = await PH.check(SH, RR, lines, d1.items);
      check('EP8', 'history-in-file', 'the downloaded file carries its history: ' + lines.length + ' entries, the kernel verifies the chain, and it matches the pages (check state ok)', lines.length >= 3 && v.ok && ck.state === 'ok', { n: lines.length, v: v, state: ck.state });
      var sheets = {}; (ck.history || []).forEach(function (e) { e.payload.ops.forEach(function (o) { sheets[o.sheet] = (sheets[o.sheet] || 0) + 1; }); });
      check('EP8', 'history-sheets', 'the edits are recorded on "Report p2" and "Report p3" (the pages they were made on)', !!sheets['Report p2'] && !!sheets['Report p3'], sheets);
      say('§EPG-DOWNLOAD bytes=' + dl.bytes.length + ' historyEntries=' + lines.length + ' sheets=' + J(sheets));
      L_edited = dl.bytes;
    });
    // ── EP9 undo / redo (on the same page, continuing from the two edits) ──
    await guard('EP9', async function () {
      var before = await bytesOf('bytes'); if (!L_edited) return inconclusive('EP9', 'EP8 made no edit to undo');
      await scrollTo(3); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 3; }, 8000);
      // two undos: page 3's edit first, then page 2's; view page 3 while undoing page 2's? first undo is page 3 (the view is there), then scroll to page 1 and undo page 2's
      var n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); var u1 = await waitLog(/^§EDSHEET-UNDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(300);
      var mid = await bytesOf('bytes'), i1 = await layerInfo(); check('EP9', 'undo-1', 'Ctrl+Z undoes the page 3 edit (§EDSHEET-UNDO), the layer is on page 3', !!u1 && i1.sLayer === 3, { u1: u1, i1: i1 });
      await scrollTo(1); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 1; }, 8000);
      n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); var u2 = await waitLog(/^§EDSHEET-UNDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER page=2/, n, 15000); await sleep(500);
      var orig = await bytesOf('bytes'), i2 = await layerInfo();
      check('EP9', 'goes-to-page-2', 'the view was on page 1; undoing the page 2 edit brings page 2 into view and its layer (S.current = 2, layer page 2, one layer, selector 2)', i2.current === 2 && i2.sLayer === 2 && i2.layers.length === 1 && i2.layers[0].page === 2 && i2.ep === '2', i2);
      check('EP9', 'sha-original', 'after both undos the file is byte-identical to the file opened (sha256 ' + ledgerSha.slice(0, 12) + ')', sha(orig) === ledgerSha, sha(orig));
      var hl = await pg.evaluate(function () { var S = window.PdfPage.state; return { actors: S.history.map(function (e) { return e.actor; }), n: S.lines.length }; }), v = await SH.verify(await pg.evaluate(function () { return window.PdfPage.state.lines; }));
      check('EP9', 'history-undo', 'the history holds the two undos as their own entries (actor "you (undo)") and still verifies', hl.actors.filter(function (a) { return a === 'you (undo)'; }).length === 2 && v.ok, { hl: hl, v: v });
      n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-REDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(300);
      var r1 = await bytesOf('bytes'); check('EP9', 'redo-1', 'Ctrl+Shift+Z re-applies page 2\'s edit: the file equals the one after the first edit only (byte-identical to the state before page 3\'s undo, differs from the original; page 2 reads "fees", page 3 still reads 6,835.46)', sha(r1) !== ledgerSha && sha(r1) === sha(mid) && toks(popplerText(tmpFile(r1), 2)).indexOf('fees') >= 0 && toks(popplerText(tmpFile(r1), 3)).indexOf('6,835.46') >= 0, sha(r1).slice(0, 12));
      n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-REDO /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(300);
      var r2 = await bytesOf('bytes'); check('EP9', 'redo-2', 'a second Ctrl+Shift+Z gives back the file as it was before the undos (byte-identical to the one that was current: sha256 equal)', sha(r2) === sha(before), [sha(r2).slice(0, 12), sha(before).slice(0, 12)]);
      L_before = before;
    });
    // ── EP10 font substitution on page 2 ──
    await guard('EP10', async function () {
      if (!HAVE.poppler) return inconclusive('EP10', 'poppler missing');
      await open(ledger); await scrollTo(2); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 2; }, 8000);
      var a = await cellAt(2, '2,430.40'), sel = a && await pg.evaluate(function (n, a) { var S = window.PdfPage.state, x = S.layer.targets.list.filter(function (q) { return q.cell === a && !q.lock; })[0]; return x ? '.el-layer[data-page="' + n + '"] .el-t[data-id="' + x.id + '"]' : null; }, 2, a);
      check('EP10', 'target', 'page 2 offers 2,430.40', !!sel, sel); if (!sel) return;
      var n = logs.length, e = await typeOn(sel, '2,730.40'); var fl = logs.slice(n).filter(function (x) { return /^§EDSHEET-FONT /.test(x); })[0] || null;
      check('EP10', 'sub-logged', 'a 7 that this document\'s font has never drawn: the edit succeeds and §EDSHEET-FONT page=2 says which font replaced it', !!e && /ok=true/.test(e) && /sub=\S+>\S+\(standard\)/.test(e) && !!fl && /page=2 /.test(fl), { e: e, fl: fl });
      var info = await layerInfo(), nsub = await pg.evaluate(function () { var n = 0; window.PdfPage.state.undo.forEach(function (u) { (u.changes || [u.change]).forEach(function (c) { if (c.fontSub) n++; }); }); return n; });
      check('EP10', 'red-box-on-2', 'one red "font not same" box per substituted change (' + nsub + ': the figure, and its total in the bold face that lacks a 4), all inside the layer of page 2 and none elsewhere', nsub >= 1 && info.layers.length === 1 && info.layers[0].page === 2 && info.layers[0].subs === nsub, { info: info, nsub: nsub });
      var dl = await download(); var f1 = tmpFile(dl.bytes), t2 = toks(popplerText(f1, 2));
      check('EP10', 'poppler-reads', 'the exported file: poppler reads 2,730.40 on page 2 and the total 12,422.58', t2.indexOf('2,730.40') >= 0 && t2.indexOf('12,422.58') >= 0, t2);
      var cs = objScan(dl.bytes), cn = pageContentObjs(cs), body = cs[cn[1]] || '';
      check('EP10', 'box-not-in-file', 'the red box is not in the exported file: page 2\'s content stream draws no stroke colour (no " RG")', body.length > 0 && !/ RG\b/.test(body), body.length);
    });
    // ── EP5 the history sheets of run edits at the same index, on the prose file ──
    await guard('EP5', async function () {
      check('EP5', 'names', 'PdfHistory.textSheetOf(1) = "_door_text" (as before), (2) = "_door_text p2", (3) = "_door_text p3"; sheetOf unchanged', PH.textSheetOf(1) === '_door_text' && PH.textSheetOf(2) === '_door_text p2' && PH.textSheetOf(3) === '_door_text p3' && PH.sheetOf(1) === 'Report' && PH.sheetOf(2) === 'Report p2', [PH.textSheetOf(1), PH.textSheetOf(2), PH.textSheetOf(3)]);
      if (!puppeteer || !HAVE.poppler) return inconclusive('EP5', 'the page or poppler is missing: only the names were judged');
      await open(prose); var plan = [[1, 'The committee met early and agreed the plan.', 'The committee met late and agreed the plan.', ['early'], ['late']], [2, 'The builders confirmed the schedule today.', 'The committee confirmed the schedule today.', ['builders'], ['committee']], [3, 'The garden team finished the north border.', 'The garden team finished the lower border.', ['north'], ['lower']]], runIdx = [];
      for (var q of plan) {
        await scrollTo(q[0]); await waitFor(function (n) { var S = window.PdfPage.state; return S.layer && S.layer.page === n; }, 8000, q[0]); await sleep(500);
        var sel = await targetSel(q[0], q[1]); if (!sel) { check('EP5', 'target-p' + q[0], 'page ' + q[0] + ' offers the sentence as a run target', false, q[1]); return; }
        runIdx.push(await pg.evaluate(function (n, t) { return window.PdfPage.state.layer.targets.list.filter(function (x) { return x.text === t; })[0].run; }, q[0], q[1]));
        var e = await typeOn(sel, q[2]); check('EP5', 'edit-p' + q[0], 'page ' + q[0] + ': the sentence is edited (ok=true)', !!e && /ok=true/.test(e) && / kind=run /.test(e), e);
      }
      check('EP5', 'same-index', 'the three runs have the SAME run index on their pages (the collision case): ' + J(runIdx), runIdx.length === 3 && runIdx[0] === runIdx[1] && runIdx[1] === runIdx[2], runIdx);
      var hist = await pg.evaluate(function () { var S = window.PdfPage.state, out = []; S.history.forEach(function (e) { e.payload.ops.forEach(function (o) { out.push(o.sheet + '!' + o.cell); }); }); return { ops: out, lines: S.lines }; }), v = await SH.verify(hist.lines);
      var want = ['_door_text!A' + (runIdx[0] + 1), '_door_text p2!A' + (runIdx[1] + 1), '_door_text p3!A' + (runIdx[2] + 1)];
      check('EP5', 'three-sheets', 'the history holds the three edits as ' + want.join(', ') + ' (three sheets, one cell address)', want.every(function (w) { return hist.ops.indexOf(w) >= 0; }) && new Set(hist.ops).size === hist.ops.length, hist.ops);
      check('EP5', 'verifies', 'the chain of ' + hist.lines.length + ' entries verifies (kernel)', v.ok && hist.lines.length >= 3, v);
      var dl = await download(), f0 = tmpFile(prose), f1 = tmpFile(dl.bytes), rd = readers();
      Object.keys(rd).forEach(function (name) { plan.forEach(function (q) { var d = diffToks(toks(rd[name](f0, q[0])), toks(rd[name](f1, q[0]))); check('EP5', name + '-p' + q[0], name + ' reads the downloaded prose file, page ' + q[0] + ': ' + J(q[3]) + ' -> ' + J(q[4]) + ' and nothing else', J(d) === J({ removed: q[3], added: q[4] }), d); }); });
      var d2 = await PO.open(pdfjs, dl.bytes), ck = await PH.check(SH, RR, d2.history || [], d2.items);
      check('EP5', 'saved-history', 'the saved prose file\'s own history verifies and is bound to its pages (check state ok; _door_ sheets are not pages)', ck.state === 'ok', ck.state);
    });
    // ── EP11 marks with the layer on a turned page 3 ──
    await guard('EP11', async function () {
      await open(turned3);
      var a = await layerInfo(); check('EP11', 'base', 'the turned-page-3 ledger opens; the page-1 base layer is page 1', a.base === 1 && a.sLayer === 1, a);
      var n = logs.length; await pg.click('#b-mark'); await waitLog(/^§PDFMARKS-LOAD/, n, 15000); await sleep(500);
      var on1 = await pg.evaluate(function () { var m = document.getElementById('mk'); return m ? m.innerText : null; });
      await pg.evaluate(function () { }); await scrollTo(3); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 3; }, 8000); await sleep(400);
      var b = await layerInfo(), on3 = await pg.evaluate(function () { var m = document.getElementById('mk'); return m ? m.innerText : null; });
      var lay3 = await pg.evaluate(function () { var S = window.PdfPage.state; return S.layer.fileWhy ? S.layer.fileWhy.reason : null; });
      var statw = await pg.evaluate(function () { return document.getElementById('stat').textContent; });
      check('EP11', 'said-in-words', 'the status line says page 3 cannot be edited and why (turned)', /Page 3 cannot be edited/.test(statw) && /turned/.test(statw), statw);
      check('EP11', 'layer-on-turned', 'with the view on the turned page 3 the layer there is locked by the page reason (rotated-page) and the base is still page 1', lay3 === 'rotated-page' && b.base === 1 && b.sLayer === 3, { lay3: lay3, b: b });
      var n2 = logs.length; await pg.click('#b-mark'); await sleep(600);
      var again = await pg.evaluate(function () { var m = document.getElementById('mk'); return m ? { text: m.innerText, hidden: m.hidden } : null; });
      check('EP11', 'panel-reads-page-1', 'the marks panel opened with the layer on turned page 3 does not say "cannot carry marks" and holds the same text as with the layer on page 1', !!on1 && !!again && !/cannot carry marks/.test(on3 || '') && !/cannot carry marks/.test(again.text || '') && !again.hidden, { on1: (on1 || '').slice(0, 120), on3: (on3 || '').slice(0, 120), again: (again && again.text || '').slice(0, 120) });
    });
  } finally {
    try { await br.close(); } catch (e) { /* gone */ } srv.close();
  }
  var perr = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§EPG-PAGE-ERRORS count=' + perr.length + (perr.length ? ' first=' + J(perr[0]) : ''));
}
var L_edited = null, L_before = null;

(async function main() {
  say('§EPG-SITE poppler=' + HAVE.poppler + ' ghostscript=' + HAVE.gs + ' pdfminer=' + HAVE.miner + ' puppeteer=' + !!puppeteer + (MUTANT ? ' mutant=' + MUTANT : ''));
  var ledger = await FX.ledger(), prose = await FX.prose(), broken = await FX.ledger({ broken: 2 }), turned3 = await FX.turned(ledger, 3);
  say('§EPG-FIXTURES ledger=' + ledger.length + ' prose=' + prose.length + ' sha=' + sha(ledger).slice(0, 12) + ',' + sha(prose).slice(0, 12));
  if (!MUTANT || /^(turned-page-not-refused)$/.test(MUTANT)) await engineHalf(ledger, prose, broken);
  if (MUTANT !== 'turned-page-not-refused') await pageHalf(ledger, prose, turned3);
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!CASES[cs] && MUTANT) return; var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§EPG-SHIPPED-LOG node-side tags=' + J(tags)); CAP.filter(function (l) { return /^§(PDFED-FONT-SUB|EDSHEET-FONT|PDF_WRITE-(FONT-ADDED|REFUSED))/.test(l); }).slice(0, 12).forEach(function (l) { say('  ' + l); });
  var killed = 0, total = 0;
  if (process.env.EPG_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var m = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EPG_MUTANT: name, EPG_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§EPG-' + m.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); }), crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), broken2 = /§EPG-MUTANT-BROKEN/.test(out);
      var k = / verdict=FAIL/.test(line) && !crash && !broken2; if (k) killed++;
      say('§EPG-MUTANT name=' + name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (broken2 ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') + ' child="' + line.trim().slice(0, 140) + '"');
    }
    say('§EPG-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§EPG-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§EPG-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
