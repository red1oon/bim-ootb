#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-MERGE-COPIES (bim-compiler prompts/PDF_EDITING_BASICS.md F3: merge another copy of the same PDF). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: SheetHistory.merge / mergeEntry merge the CELLS OF A HISTORY, never a file (F3.1). Two people forked one saved PDF and edited different figures: does the merge reach the PAGES
//   (independent readers see it), keep every other byte, record ONE verifying entry that carries the other side's, never settle a conflict in silence, let a total follow instead of asking for a pick, list what it does not
//   merge, refuse what is not a copy of this document - and undo exactly, in the real page?
// Cases (verdict `§MC-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§MC-VERDICT`):
//   MC1 DISJOINT     A: figure X p1 + text T p3, B: figure Y p2 -> poppler, ghostscript, pdfminer read X, T, Y; totals followed; nothing else        -> "the merge does not reach the pages"
//   MC2 NOTHING MOVED  merged vs A: only page 2's content stream differs; rasters of pages 1, 3, 4 identical; page 2 differs only inside the box   -> "a merge disturbs the rest of the file"
//   MC3 HISTORY      +1 entry, meta.merge.other = B's head, theirs = B's entries after the fork, verify ok, check ok on the merged bytes; a tampered carried line fails -> "history says merged, pages do not match" / "tampered entry accepted"
//   MC4 CONFLICT     both edit X: 1 conflict listed with both values; no pick -> REFUSED, bytes unchanged; pick A / pick B -> that value, readers agree, picks recorded                -> "conflict resolved silently" / "wrong pick applied"
//   MC5 TOTAL FOLLOWS  X and Y of one column: no conflict, total = base + both changes, one extra entry; a total TYPED over on both sides IS a conflict                          -> F3.1 #2
//   MC6 REFUSALS     no history / broken line / changed outside / other document / nothing new / already merged: named, words, file unchanged                                  -> F3.1 #4
//   MC7 NOT MERGED   B's added text and made _door_pic/_door_form/_door_tags cells: listed, not on any page                                                                    -> F3.1 #3
//   MC8 REFUSED WRITE  the other copy's figure is on a page this copy cannot write: NOTHING merged                                                                             -> "half a merge"
//   MC9 PAGE         real Chromium on pdf/index.html: panel words, pick buttons, Merge disabled until picked, Download read by readers, history verifies, Ctrl+Z = sha256 of A, Ctrl+Shift+Z = merged -> "works in node, not in the page"
// Forks are made by the page itself (pdf/tests/merge_fixture.js: real double-click + typing, Add text, Download PDF). Readers: poppler (pdftotext -raw / -bbox, pdftoppm), ghostscript txtwrite, pdfminer.six, this file's object scan; pdf.js is the fourth.
// Command: node pdf/tests/witness_merge_copies.js   (MC_MUTANTS=1 adds the mutant sweep; a mutant that throws is CRASHED, not killed; MC_FORKS=<dir> reuses forks already made)   INCONCLUSIVE when puppeteer / poppler / ghostscript are missing.
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mc_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'mc_empty_'));
var MUTANT = process.env.MC_MUTANT || '';
var MUTANTS = {
  'conflict-silent': { kills: 'MC4', file: 'pdf/merge_copies.js', from: 'opts.silent /*MUT-SILENT*/', to: 'true' },
  'drop-last-change': { kills: 'MC1', file: 'pdf/merge_copies.js', from: 'false /*MUT-DROPLAST*/', to: 'true' },
  'lineage-unchecked': { kills: 'MC6', file: 'pdf/merge_copies.js', from: 'if (!m.ok /*MUT-LINEAGE*/)', to: 'if (false)' },
  'broken-accepted': { kills: 'MC6', file: 'pdf/merge_copies.js', from: "c.state === 'broken' /*MUT-BROKEN*/", to: 'false' },
  'unstamped-merged': { kills: 'MC6', file: 'pdf/merge_copies.js', from: 'if (!B || !B.lines || !B.lines.length) /*MUT-UNSTAMPED*/', to: 'if (false)' },
  'wrong-pick': { kills: 'MC4', file: 'pdf/merge_copies.js', from: 'all[c.key] = p /*MUT-PICK*/;', to: "all[c.key] = p === 'a' ? 'b' : 'a';" },
  'derived-as-conflict': { kills: 'MC5', file: 'pdf/merge_copies.js', from: 'c.b.f != null /*MUT-DERIVED*/)', to: 'c.b.f != null && false)' },
  'totals-not-recorded': { kills: 'MC5', file: 'pdf/merge_copies.js', from: 'miss.length /*MUT-NOFOLLOW*/', to: 'false' },
  'not-merged-unlisted': { kills: 'MC7', file: 'pdf/merge_copies.js', from: "kd.kind === 'other' /*MUT-NOTMERGED*/", to: 'false' },
  'carried-unchecked': { kills: 'MC3', file: 'erp/sheet_history.js', from: '/*MUT-CARRIED*/ ok = (await verify(before.slice(0, m.fork).concat(th))).ok && th[th.length - 1].hash === m.other;', to: '/*MUT-CARRIED*/' },
  'undo-keeps-merge': { kills: 'MC9', file: 'pdf/merge_copies_ui.js', from: "dir === 'undo' /*MUT-UNDO*/ ? u.before : u.after", to: 'u.after' }
};
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
function loadMutated(rel, extra) {   // a mutant of one file is written to a temp folder (beside what it requires) and required from there; the tree is never touched
  var m = MUTANTS[MUTANT]; if (!m || m.file !== rel) return require(path.join(ROOT, rel));
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'mc_mut_')), t = fs.readFileSync(path.join(ROOT, rel), 'utf8'); if (t.indexOf(m.from) < 0) say('§MC-MUTANT-BROKEN marker not found: ' + m.from);
  var f = path.join(d, path.basename(rel)); fs.writeFileSync(f, t.replace(m.from, m.to)); return require(f);
}
var CAP = [];
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = require(path.join(PDFD, 'pdf_write.js')), PH = require(path.join(PDFD, 'pdf_history.js')), EL = require(path.join(PDFD, 'edit_layer.js'));
var SH = loadMutated('erp/sheet_history.js'), PM = loadMutated('pdf/merge_copies.js'), FX = require('./pages_fixture.js'), MF = require('./merge_fixture.js');
var ENV = { SH: SH, RR: RR, PH: PH, PW: PW, EL: EL };
console.log = function (s) { CAP.push(String(s)); };   // the shipped § lines of the node modules are kept in CAP (and counted), not mixed into the verdict lines
var CASES = {}, ORDER = ['MC1', 'MC2', 'MC3', 'MC4', 'MC5', 'MC6', 'MC7', 'MC8', 'MC9'], J = JSON.stringify;
var sleep = MF.sleep;
function say(s) { process.stdout.write(s + '\n'); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §MC-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 700))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §MC-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }; var v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§MC-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 600)); } }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null, gs: cp.spawnSync('gs', ['--version']).status === 0, miner: cp.spawnSync('python3', ['-c', 'import pdfminer'], { cwd: EMPTY }).status === 0 };
// ── independent readers ──
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function popplerText(f, p) { return cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || ''; }
function gsText(f, p) { return cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || ''; }
function minerText(f, p) { return cp.spawnSync('python3', ['-c', 'import sys\nfrom pdfminer.high_level import extract_text\nsys.stdout.write(extract_text(sys.argv[1], page_numbers=[int(sys.argv[2]) - 1]))', f, String(p)], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }).stdout || ''; }
function readers() { var r = { poppler: popplerText, gs: gsText }; if (HAVE.miner) r.pdfminer = minerText; return r; }
function words(f, p) { var o = cp.spawnSync('pdftotext', ['-bbox', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }), out = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m; while ((m = re.exec(o.stdout || ''))) out.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], s: m[5] }); return out; }
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) { var b = multiset(before), a = multiset(after), removed = [], added = []; Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); }); return { removed: removed.sort(), added: added.sort() }; }
function raster(f, p) { var base = path.join(TMP, 'r' + (++seq)); cp.spawnSync('pdftoppm', ['-gray', '-r', '60', '-f', String(p), '-l', String(p), f, base]); var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base)) === 0; })[0]; var b = fs.readFileSync(path.join(TMP, fn)), m = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(b.toString('latin1', 0, 30)); return { w: +m[1], h: +m[2], px: b.subarray(m[0].length) }; }
function objScan(bytes) { var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b([\s\S]*?)\bendobj/g, m, out = {}; while ((m = re.exec(s))) out[m[1]] = m[3]; return out; }
function pageContentObjs(objs) { var pages = Object.keys(objs).filter(function (n) { return /\/Type\s*\/Pages\b/.test(objs[n]); })[0], kids = (/\/Kids\s*\[([^\]]*)\]/.exec(objs[pages]) || [, ''])[1].match(/\d+(?= 0 R)/g) || []; return kids.map(function (k) { return (objs[k].match(/\/Contents\s+(\d+)\s+0\s+R/) || [])[1]; }); }
// every reader, every page: the token difference between two files must be exactly `exp[page]`
function expectDiff(cs, key, label, fa, fb, exp, pages) {
  var rd = readers(); Object.keys(rd).forEach(function (name) { pages.forEach(function (p) { var d = diffToks(toks(rd[name](fa, p)), toks(rd[name](fb, p))), want = exp[p] || { removed: [], added: [] }; check(cs, key + '-' + name + '-p' + p, label + ': ' + name + ' page ' + p + ' removed ' + J(want.removed) + ' added ' + J(want.added) + ' and nothing else', J(d) === J({ removed: want.removed.slice().sort(), added: want.added.slice().sort() }), d); }); });
}
async function opened(bytes) { var r = await PO.open(pdfjs, bytes); return { bytes: bytes, items: r.items, lines: r.history, pages: r.pages, r: r }; }
function lastLines(re) { for (var i = CAP.length - 1; i >= 0; i--) if (re.test(CAP[i])) return CAP[i]; return null; }
// the file as the page would hand it back: merged bytes + history lines inside
async function withHistory(bytes, lines) { var r = await PH.save(PW, bytes, lines); return r.bytes; }

// ── the forks: made by the page's own path, once, from ONE saved file F0 ──
var NAMES = ['f0', 'a', 'b', 'c', 'd', 'e', 'ta', 'tb', 'n', 'o', 'x0'];
async function makeForks() {
  var dir = process.env.MC_FORKS; if (dir && NAMES.every(function (n) { return fs.existsSync(path.join(dir, n + '.pdf')); })) { var F = {}; NAMES.forEach(function (n) { F[n] = new Uint8Array(fs.readFileSync(path.join(dir, n + '.pdf'))); }); say('§MC-FORKS reused dir=' + dir); return F; }
  var led = await MF.ledger4(FX), D = await MF.driver({ root: ROOT, tmp: TMP, tag: 'forks' }); if (!D) return null; await D.boot();
  var F = { x0: led }, fail = function (what, l) { throw new Error('fork edit refused: ' + what + ' ' + l); };
  var one = async function (base, edits, name, add) {
    await D.open(base);
    for (var i = 0; i < edits.length; i++) { var e = edits[i], l = await D.edit(e[0], e[1], e[2]); if (!l || !/ok=true/.test(l)) fail(name + ' ' + J(e), l); }
    if (add) { var al = await D.addText(add[0], add[1], add[2], add[3]); if (!al || !/ok=true/.test(al)) fail(name + ' add', al); }
    var dl = await D.download(); if (!dl.bytes || !/historyInFile=true/.test(dl.line || '')) fail(name + ' download', dl.line); F[name] = dl.bytes;
  };
  await one(led, [[4, 'Prepared for the board', 'Prepared for the board team']], 'f0');           // F0: the saved file both people start from
  await one(F.f0, [[1, '2,830.81', '3,030.81'], [3, 'Prepared for the board', 'Prepared by the board']], 'a');   // A: figure X (page 1) + text T (page 3)
  await one(F.f0, [[2, '2,430.40', '2,630.40']], 'b');                                          // B: figure Y (page 2)
  await one(F.f0, [[1, '2,830.81', '2,530.81'], [2, '2,430.40', '2,630.40']], 'c');             // C: X differently (a conflict with A) + Y
  await one(F.f0, [[1, '5,053.33', '5,253.33']], 'd');                                          // D: another row of X's column (a total both changed)
  await one(F.f0, [[1, '5,053.33', '5,353.33']], 'e');                                          // E: the same row with +300: the two totals DIFFER (D's equals A's)
  await one(F.f0, [[1, '15,601.26', '15,600.00']], 'ta');                                       // total typed over, one way
  await one(F.f0, [[1, '15,601.26', '15,500.00']], 'tb');                                       // total typed over, another way
  await one(F.f0, [[3, '6,835.46', '6,835.50']], 'n', [2, 300, 500, 'Draft note']);             // N: a figure AND an added text (E2): the text is not merged
  await one(led, [[2, '3,404.23', '3,404.20']], 'o');                                           // O: a copy of the same ledger, saved separately: its own first entry
  await D.close();
  if (dir) { fs.mkdirSync(dir, { recursive: true }); NAMES.forEach(function (n) { fs.writeFileSync(path.join(dir, n + '.pdf'), F[n]); }); }
  say('§MC-FORKS made=' + Object.keys(F).length + ' sizes=' + J(Object.keys(F).reduce(function (o, k) { o[k] = F[k].length; return o; }, {})));
  return F;
}
function cellOf(R, text) { return Object.keys(R.sheet).filter(function (a) { return R.sheet[a].text === text; })[0]; }

// ── the engine half ──
async function engineHalf(F) {
  var f0 = await opened(F.f0), a = await opened(F.a), b = await opened(F.b), c = await opened(F.c), d = await opened(F.d);
  say('§MC-FORK-HISTORIES f0=' + f0.lines.length + ' a=' + a.lines.length + ' b=' + b.lines.length + ' c=' + c.lines.length + ' d=' + d.lines.length + ' sameFirst=' + (JSON.parse(a.lines[0]).hash === JSON.parse(b.lines[0]).hash));
  var A = { bytes: a.bytes, items: a.items, lines: a.lines }, B = { bytes: b.bytes, items: b.items, lines: b.lines }, merged = null, lines = null, mbytes = null, mR = null;
  // MC1 + MC2 + MC3
  await guard('MC1', async function () {
    if (!HAVE.poppler || !HAVE.gs) return inconclusive('MC1', 'poppler or ghostscript missing: no independent reader');
    var I = await PM.inspect(ENV, A, B);
    check('MC1', 'inspect', 'the preview of B into A: ok, 0 conflicts, 1 figure to write (page 2), the total follows, nothing not-merged', I.ok && I.conflicts.length === 0 && I.changes.filter(function (x) { return x.status === 'write'; }).length === 1 && I.notMerged.length === 0 && I.mergeable, I.ok ? { c: I.conflicts.length, w: I.changes.filter(function (x) { return x.status === 'write'; }).length } : I);
    if (!I.ok) return;
    var w = I.changes.filter(function (x) { return x.status === 'write'; })[0];
    check('MC1', 'words', 'the change is said in plain words: page, figure, before -> after, who and when as recorded', !!w && /^Page 2, figure C4: 2,430\.40 -> 2,630\.40 \(you, \d{4}-\d\d-\d\d \d\d:\d\d\)$/.test(w.words), w && w.words);
    merged = await PM.commit(ENV, A, B, {});
    check('MC1', 'commit', 'commit with no conflicts: ok, one page written (2), entry made', merged.ok && J(merged.pages) === '[2]' && !!merged.entry, merged.ok ? merged.pages : merged);
    if (!merged.ok) return;
    var rm = await PO.open(pdfjs, merged.bytes); mR = await PM.reconcile(ENV, A, merged, rm.items, 'you');
    check('MC1', 'reconcile', 'read back from the merged BYTES: every printed figure equals the record (no total owed an extra entry)', mR.ok && mR.entries.length === 1, mR.ok ? mR.entries.length : mR);
    lines = a.lines.concat(mR.lines); mbytes = await withHistory(merged.bytes, lines);
    var fm = tmpFile(mbytes), f0f = tmpFile(F.f0), fa = tmpFile(F.a), fb = tmpFile(F.b);
    // X (page 1), T (page 3) come from A, Y (page 2) from B: against F0 exactly these, totals followed
    expectDiff('MC1', 'vsF0', 'merged against the saved file F0', f0f, fm, { 1: { removed: ['2,830.81', '15,601.26'], added: ['3,030.81', '15,801.26'] }, 2: { removed: ['2,430.40', '12,122.58'], added: ['2,630.40', '12,322.58'] }, 3: { removed: ['for'], added: ['by'] }, 4: { removed: [], added: [] } }, [1, 2, 3, 4]);
    expectDiff('MC1', 'vsA', 'merged against A (this copy): only B\'s change came in', fa, fm, { 2: { removed: ['2,430.40', '12,122.58'], added: ['2,630.40', '12,322.58'] } }, [1, 2, 3, 4]);
    var rb = readers(); Object.keys(rb).forEach(function (n) { check('MC1', 'sameAsB-p2-' + n, n + ' reads page 2 of the merged file as B printed it (the same tokens)', J(toks(rb[n](fm, 2)).sort()) === J(toks(rb[n](fb, 2)).sort()), null); });
    // MC2
    await guard('MC2', async function () {
      var oa = objScan(a.bytes), om = objScan(mbytes), cn = pageContentObjs(oa), changed = Object.keys(om).filter(function (n) { return oa[n] !== om[n]; }), gone = Object.keys(oa).filter(function (n) { return !(n in om); });
      // the embedded history is the one object that is allowed to change (it carries the merge entry): found by its name tree
      var hist = Object.keys(om).filter(function (n) { return /_door_history/.test(om[n]) || /\/EmbeddedFile\b/.test(om[n]) && /Length/.test(om[n]); });
      var extra = changed.filter(function (n) { return n !== cn[1] && hist.indexOf(n) < 0; });
      say('§MC-OBJECTS before=' + Object.keys(oa).length + ' after=' + Object.keys(om).length + ' changed=' + changed.join(',') + ' pageContents=' + cn.join(',') + ' historyObjs=' + hist.join(',') + ' gone=' + gone.length);
      check('MC2', 'objects', 'every object except page 2\'s content stream and the embedded history is byte-identical to A (changed = ' + changed.join(',') + ')', changed.indexOf(cn[1]) >= 0 && !extra.length && !gone.length, { extra: extra, gone: gone, pageContents: cn });
      var r0 = {}, r1 = {}; [1, 2, 3, 4].forEach(function (p) { r0[p] = raster(fa, p); r1[p] = raster(fm, p); });
      [1, 3, 4].forEach(function (p) { var diff = 0; for (var i = 0; i < r0[p].px.length; i++) if (r0[p].px[i] !== r1[p].px[i]) diff++; check('MC2', 'raster-p' + p, 'poppler\'s raster of page ' + p + ' (untouched by B) differs from A\'s in 0 pixels', diff === 0 && r0[p].px.length > 0, diff); });
      var diffs = 0, out = 0, k = 60 / 72, ws0 = words(fa, 2), ws1 = words(fm, 2), chg = ws0.concat(ws1).filter(function (w) { return !ws0.concat(ws1).some(function (o) { return o !== w && o.s === w.s && Math.abs(o.x0 - w.x0) < 1 && Math.abs(o.y0 - w.y0) < 1 && (ws0.indexOf(o) >= 0) !== (ws0.indexOf(w) >= 0); }); });
      for (var y = 0; y < r0[2].h; y++) for (var x = 0; x < r0[2].w; x++) if (r0[2].px[y * r0[2].w + x] !== r1[2].px[y * r1[2].w + x]) { diffs++; if (!chg.some(function (w) { return x >= (w.x0 - 4) * k && x <= (w.x1 + 4) * k && y >= (w.y0 - 4) * k && y <= (w.y1 + 4) * k; })) out++; }
      check('MC2', 'raster-p2', 'page 2: ' + diffs + ' pixels differ from A\'s, all inside the boxes of the words that changed (' + chg.length + ' words; outside: ' + out + ')', diffs > 0 && out === 0, { diffs: diffs, out: out });
    });
    // MC3
    await guard('MC3', async function () {
      var m2 = await PO.open(pdfjs, mbytes), ls = m2.history || [], v = ls.length ? await SH.verify(ls) : { ok: false }, ck = await PH.check(SH, RR, ls, m2.items), es = ls.map(function (l) { return JSON.parse(l); }), me = es[a.lines.length];
      var bh = b.lines.map(function (l) { return JSON.parse(l); }), fork = f0.lines.length;
      check('MC3', 'plus-one', 'the merged file\'s history has exactly one more entry than A\'s (' + a.lines.length + ' + 1)', ls.length === a.lines.length + 1, ls.length);
      check('MC3', 'meta', 'the entry names the other copy: meta.merge.other = B\'s head hash, otherEntries = ' + (bh.length - fork) + ', fork = ' + fork + ', no picks', !!me && !!me.meta.merge && me.meta.merge.other === bh[bh.length - 1].hash && me.meta.merge.otherEntries === bh.length - fork && me.meta.merge.fork === fork && me.meta.merge.picks.length === 0, me && me.meta);
      check('MC3', 'theirs', 'payload.theirs = B\'s entries after the fork, line for line', !!me && J(me.payload.theirs) === J(bh.slice(fork)), me && me.payload.theirs && me.payload.theirs.length);
      check('MC3', 'verify', 'the kernel\'s verify accepts the merged history (the carried check included)', v.ok, v);
      check('MC3', 'bound', 'PdfHistory.check on the merged file read back: state ok (every printed figure equals its record), pages bound: ' + (ck.pages || []).join(','), ck.state === 'ok', { state: ck.state, first: ck.first });
      var story = SH.cellStory(es, 'Report p2', 'C4');
      check('MC3', 'story', 'the story of page 2 C4 shows B\'s own line (2,430.40 -> 2,630.40) with who and when, merged at entry ' + (me && me.seq), story.some(function (s) { return s.before && s.after && s.before.v === 2430.4 && s.after.v === 2630.4 && !!s.actor && !!s.at && s.mergedAt === me.seq; }), story);
      var bad = ls.slice(); var t = JSON.parse(bad[bad.length - 1]); t.payload.theirs[0].payload.ops[0].after = { v: 'tampered', f: null }; bad[bad.length - 1] = JSON.stringify(t); var vb = await SH.verify(bad);
      check('MC3', 'tamper', 'a carried line edited by hand: verify is NOT ok, named at the merge entry (a copy accepted anyway would carry a lie)', !vb.ok && vb.brokenAt === ls.length, vb);
      var bad2 = ls.slice(); var t2 = JSON.parse(bad2[bad2.length - 1]); t2.payload.theirs.pop(); bad2[bad2.length - 1] = JSON.stringify(t2); var vb2 = await SH.verify(bad2);
      check('MC3', 'tamper-short', 'a carried entry removed: verify is NOT ok', !vb2.ok, vb2);
    });
  });
  // MC4 conflict: A and C both changed X
  await guard('MC4', async function () {
    var C = { bytes: c.bytes, items: c.items, lines: c.lines }, I = await PM.inspect(ENV, A, C);
    check('MC4', 'listed', 'the preview lists exactly ONE conflict (page 1 figure C4), 3,030.81 here and 2,530.81 there, with who and when of each, and the total of page 1 is NOT one of them', I.ok && I.conflicts.length === 1 && I.conflicts[0].cell === 'C4' && I.conflicts[0].page === 1 && I.conflicts[0].a.v === 3030.81 && I.conflicts[0].b.v === 2530.81 && !!I.conflicts[0].whoA && !!I.conflicts[0].atB && I.follows.length === 1, I.ok ? { c: I.conflicts.map(function (x) { return x.words; }), f: I.follows.length } : I);
    if (I.ok) say('§MC-CONFLICT-WORDS ' + I.conflicts[0].words);
    var none = await PM.commit(ENV, A, C, {});
    check('MC4', 'no-pick', 'Merge with no pick is REFUSED (named unresolved), the bytes are the input\'s, no entry made', !none.ok && none.named === 'unresolved' && !none.bytes && !none.entry, none.ok ? 'merged without a pick' : none.named);
    var key = I.ok ? I.conflicts[0].key : 'Report!C4', fa = tmpFile(F.a), f0f = tmpFile(F.f0);
    for (var pick of ['a', 'b']) {
      var P = {}; P[key] = pick; var M = await PM.commit(ENV, A, C, P); check('MC4', 'pick-' + pick + '-ok', 'pick ' + pick + ' merges', M.ok, M.ok ? null : M);
      if (!M.ok) continue;
      var rm = await PO.open(pdfjs, M.bytes), R = await PM.reconcile(ENV, A, M, rm.items, 'you'); check('MC4', 'pick-' + pick + '-reconcile', 'pick ' + pick + ': the merged bytes print what the record says (a total that followed may need ONE more entry: ' + (R.ok ? R.entries.length : '?') + ')', R.ok, R.ok ? null : R);
      var fm = tmpFile(await withHistory(M.bytes, a.lines.concat(R.lines))), x = pick === 'a' ? '3,030.81' : '2,530.81', tot = pick === 'a' ? '15,801.26' : '15,301.26';
      var exp = { 1: { removed: ['2,830.81', '15,601.26'], added: [x, tot] }, 2: { removed: ['2,430.40', '12,122.58'], added: ['2,630.40', '12,322.58'] }, 3: { removed: ['for'], added: ['by'] }, 4: { removed: [], added: [] } };
      expectDiff('MC4', 'pick-' + pick, 'pick ' + pick + ' against F0 (X = ' + x + ', its total ' + tot + ', Y merged, T from A)', f0f, fm, exp, [1, 2, 3]);
      var ls = a.lines.concat(R.lines), v = await SH.verify(ls), me = JSON.parse(ls[a.lines.length]);
      check('MC4', 'pick-' + pick + '-recorded', 'the pick is recorded in the entry (meta.merge.picks = [' + key + ' ' + pick + '], verify ok)', v.ok && me.meta.merge.picks.some(function (q) { return q.sheet + '!' + q.cell === key && q.pick === pick; }), { v: v.ok, picks: me.meta.merge.picks });
    }
  });
  // MC5 total follows
  await guard('MC5', async function () {
    var D2 = { bytes: d.bytes, items: d.items, lines: d.lines }, I = await PM.inspect(ENV, A, D2);
    check('MC5', 'no-conflict', 'X (Cash at bank, A) and the Petty cash row (D) of one column: 0 conflicts, the total is listed as one that follows (' + (I.ok ? I.follows.length : '?') + ')', I.ok && I.conflicts.length === 0 && I.follows.length === 1, I.ok ? { c: I.conflicts.length, f: I.follows.length } : I);
    var M = await PM.commit(ENV, A, D2, {}); check('MC5', 'commit', 'commit succeeds with no pick', M.ok, M.ok ? null : M); if (!M.ok) return;
    var rm = await PO.open(pdfjs, M.bytes), R = await PM.reconcile(ENV, A, M, rm.items, 'you');
    check('MC5', 'reconcile', 'read back: the record and the pages agree after ONE extra entry "you (merge: totals follow)"', R.ok && R.entries.length === 2 && R.entries[1].actor === 'you (merge: totals follow)' && J(R.followed) === J(['Report!C8']), R.ok ? { n: R.entries.length, a: R.entries[1] && R.entries[1].actor, f: R.followed } : R);
    if (!R.ok) return;
    var ls = a.lines.concat(R.lines), mb = await withHistory(M.bytes, ls), fm = tmpFile(mb), f0f = tmpFile(F.f0), m2 = await PO.open(pdfjs, mb), v = await SH.verify(ls), ck = await PH.check(SH, RR, m2.history, m2.items);
    expectDiff('MC5', 'total', 'page 1 total = base + both changes: 15,601.26 + 200 + 200 = 16,001.26 (poppler, ghostscript, pdfminer)', f0f, fm, { 1: { removed: ['2,830.81', '5,053.33', '15,601.26'], added: ['3,030.81', '5,253.33', '16,001.26'] }, 3: { removed: ['for'], added: ['by'] } }, [1, 3]);
    check('MC5', 'verifies', 'the merged history verifies and the merged file is bound to it (check state ok)', v.ok && ck.state === 'ok', { v: v.ok, state: ck.state, first: ck.first });
    // the same, when the two totals differ (A: +200, E: +300): not a conflict either
    var e2 = await opened(F.e), E2 = { bytes: e2.bytes, items: e2.items, lines: e2.lines }, I4 = await PM.inspect(ENV, A, E2);
    check('MC5', 'differ-no-conflict', 'A (Cash +200) and E (Petty cash +300): the totals differ (15,801.26 / 15,901.26): still 0 conflicts, the total listed as following', I4.ok && I4.conflicts.length === 0 && I4.follows.length === 1, I4.ok ? { c: I4.conflicts.map(function (x) { return x.words; }), f: I4.follows.length } : I4);
    var M4 = await PM.commit(ENV, A, E2, {}); if (M4.ok) { var rm4 = await PO.open(pdfjs, M4.bytes), R4 = await PM.reconcile(ENV, A, M4, rm4.items, 'you'), mb4 = await withHistory(M4.bytes, a.lines.concat(R4.lines || []));
      check('MC5', 'differ-reconcile', 'one extra entry "you (merge: totals follow)", history verifies', R4.ok && R4.entries.length === 2 && (await SH.verify(a.lines.concat(R4.lines))).ok, R4.ok ? R4.entries.length : R4);
      expectDiff('MC5', 'differ-total', 'page 1 total = 15,601.26 + 200 + 300 = 16,101.26', tmpFile(F.f0), tmpFile(mb4), { 1: { removed: ['2,830.81', '5,053.33', '15,601.26'], added: ['3,030.81', '5,353.33', '16,101.26'] }, 3: { removed: ['for'], added: ['by'] } }, [1, 3]); } else check('MC5', 'differ-commit', 'commit ok', false, M4);
    // a total TYPED over on both sides IS a conflict
    var ta = await opened(F.ta), tb = await opened(F.tb), I2 = await PM.inspect(ENV, { bytes: ta.bytes, items: ta.items, lines: ta.lines }, { bytes: tb.bytes, items: tb.items, lines: tb.lines });
    check('MC5', 'typed-total', 'a total typed over by hand on both sides (15,600.00 / 15,500.00) IS a conflict to pick', I2.ok && I2.conflicts.length === 1 && I2.conflicts[0].cell === 'C8' && I2.follows.length === 0, I2.ok ? { c: I2.conflicts.map(function (x) { return x.words; }), f: I2.follows.length } : I2);
  });
  // MC6 refusals
  await guard('MC6', async function () {
    var x0 = await opened(F.x0), o = await opened(F.o), mk = function (r) { return { bytes: r.bytes, items: r.items, lines: r.lines }; }, sha0 = sha(a.bytes);
    var refuse = async function (key, B2, named, re, A2) { var I = await PM.inspect(ENV, A2 || A, B2), Cm = await PM.commit(ENV, A2 || A, B2, {}); check('MC6', key, key + ': inspect AND commit refuse by name ' + named + ' in words, nothing written', !I.ok && I.named === named && !Cm.ok && Cm.named === named && re.test(I.message) && !Cm.bytes && !Cm.entry, { i: I.ok ? 'ok' : I.named, c: Cm.ok ? 'ok' : Cm.named, msg: I.message }); };
    await refuse('no-history-other', { bytes: x0.bytes, items: x0.items, lines: null }, 'no-history-other', /never saved by this page/);
    await refuse('no-history-here', mk(b), 'no-history-here', /carries no history/, { bytes: x0.bytes, items: x0.items, lines: null });
    var tl = b.lines.slice(); var te = JSON.parse(tl[tl.length - 1]); te.payload.ops[0].after = { v: 1, f: null }; tl[tl.length - 1] = JSON.stringify(te);
    await refuse('other-broken', { bytes: b.bytes, items: b.items, lines: tl }, 'other-broken', /changed by hand: entry \d+ of \d+/);
    // a figure of B rewritten OUTSIDE the page (no entry): printed and recorded differ
    var L2 = await (async function () { var R = RR.read(b.items, { page: 2 }), cell = cellOf(R, '2,630.40'), F2 = PW.figureEdits(R, cell, '2,640.40'), W = await PW.rewriteText(b.bytes, F2.edits, { substitute: true }); var ro = await PO.open(pdfjs, W.bytes); return { bytes: W.bytes, items: ro.items, lines: b.lines }; })();
    await refuse('other-changed-outside', L2, 'other-changed-outside', /changed outside this page: C4 on page 2 prints 2,?640\.4/);
    await refuse('different-lineage', mk(o), 'different-lineage', /not copies of one document/);
    await refuse('nothing-new', mk(f0), 'nothing-new', /nothing to merge/);
    var Mg = await PM.commit(ENV, A, B, {}), R = await PM.reconcile(ENV, A, Mg, (await PO.open(pdfjs, Mg.bytes)).items, 'you'), ml = a.lines.concat(R.lines), mrg = await withHistory(Mg.bytes, ml), mo = await opened(mrg);
    await refuse('already-merged', mk(b), 'already-merged', /already merged/, mk(mo));
    check('MC6', 'unchanged', 'after all the refusals A\'s bytes are as they were (sha256 ' + sha0.slice(0, 12) + ')', sha(a.bytes) === sha0, null);
  });
  // MC7 not merged
  await guard('MC7', async function () {
    var n = await opened(F.n), I = await PM.inspect(ENV, A, { bytes: n.bytes, items: n.items, lines: n.lines });
    check('MC7', 'listed', 'B added a text on page 2 (E2) and changed a figure on page 3: the added text is listed ONCE as "Changed in the other copy, not merged: added text "Draft note" on page 2", the figure is to be written', I.ok && I.notMerged.length === 1 && I.notMerged[0].what === 'added text' && I.notMerged[0].page === 2 && /^Changed in the other copy, not merged: added text "Draft note" on page 2 \(you, /.test(I.notMerged[0].words) && I.changes.filter(function (x) { return x.status === 'write'; }).length === 1, I.ok ? { n: I.notMerged.map(function (x) { return x.words; }), w: I.changes.filter(function (x) { return x.status === 'write'; }).length } : I);
    var M = await PM.commit(ENV, A, { bytes: n.bytes, items: n.items, lines: n.lines }, {}); check('MC7', 'commit', 'commit ok, pages written: 3 only', M.ok && J(M.pages) === '[3]', M.ok ? M.pages : M); if (!M.ok) return;
    var rm = await PO.open(pdfjs, M.bytes), R = await PM.reconcile(ENV, A, M, rm.items, 'you'), fm = tmpFile(await withHistory(M.bytes, a.lines.concat(R.lines))), fa = tmpFile(F.a), fn = tmpFile(F.n);
    expectDiff('MC7', 'figure-merged', 'page 3 gained B\'s figure (6,835.46 -> 6,835.50, total 16,066.52 -> 16,066.56), page 2 did NOT gain the added text', fa, fm, { 3: { removed: ['6,835.46', '16,066.52'], added: ['6,835.50', '16,066.56'] } }, [1, 2, 3, 4]);
    var rd = readers(); Object.keys(rd).forEach(function (nm) { var t2 = toks(rd[nm](fm, 2)).join(' '); check('MC7', 'no-draft-' + nm, nm + ' finds no "Draft note" on page 2 of the merged file (while B\'s own file has it: ' + /Draft note/.test(toks(rd[nm](fn, 2)).join(' ')) + ')', !/Draft|note/.test(t2) && /Draft note/.test(toks(rd[nm](fn, 2)).join(' ')), t2.slice(0, 200)); });
    // the other kinds, by name: a made history (a pictures, a form and a marks cell on top of F0)
    var hist = f0.lines.map(function (l) { return JSON.parse(l); }), snap = SH.asOf(hist, hist.length), next = JSON.parse(JSON.stringify(snap));
    next['_door_pic p3'] = { A15: { v: 'picture moved', f: null } }; next['_door_form'] = { A1: { v: 'Name', f: null }, B1: { v: 'Ada', f: null } }; next['_door_tags'] = { A1: { v: '{"x":1}', f: null } };
    var rec = await SH.record(hist, snap, next, 'someone', '2026-12-02T09:00:00.000Z'), mb = await withHistory(f0.bytes, f0.lines.concat([rec.line])), mo = await opened(mb), I3 = await PM.inspect(ENV, A, { bytes: mo.bytes, items: mo.items, lines: mo.lines });
    check('MC7', 'kinds', 'made cells on _door_pic p3, _door_form (name + value = one field), _door_tags are listed by kind, one line per row: picture change on page 3, form field, mark for the ERP; none written (' + (I3.ok ? I3.notMerged.map(function (x) { return x.what + (x.page ? ' p' + x.page : ''); }).join('; ') : '?') + ')', I3.ok && I3.notMerged.length === 3 && I3.changes.every(function (x) { return x.status !== 'write'; }) && I3.notMerged.filter(function (x) { return x.what === 'form field' && x.detail === 'Name'; }).length === 1 && I3.notMerged.some(function (x) { return x.what === 'picture change' && x.page === 3; }) && I3.notMerged.some(function (x) { return x.what === 'mark for the ERP'; }), I3.ok ? I3.notMerged.map(function (x) { return x.words; }) : I3);
  });
  // MC8 refused write
  await guard('MC8', async function () {
    var tb = await FX.turned(a.bytes, 2), tr = await PO.open(pdfjs, tb), A2 = { bytes: tb, items: tr.items, lines: a.lines }, I = await PM.inspect(ENV, A2, B), M = await PM.commit(ENV, A2, B, {});
    check('MC8', 'preview', 'page 2 of this copy is turned: the preview marks B\'s figure on page 2 "cannot be written here (rotated-page ...)", Merge not possible', I.ok && !I.mergeable && I.refused.length >= 1 && I.refused.every(function (x) { return x.reason === 'rotated-page'; }), I.ok ? I.refused.map(function (x) { return x.words; }) : I);
    check('MC8', 'commit', 'commit refuses by name (unwritable): no bytes, no entry - nothing merged', !M.ok && M.named === 'unwritable' && !M.bytes && !M.entry && /rotated-page/.test(M.message), M.ok ? 'merged' : M.message);
  });
}

// ── the page half (headless Chromium on the real pdf/index.html) ──
async function pageHalf(F) {
  if (!MF.puppeteer) return inconclusive('MC9', 'puppeteer is not installed: the page was not driven');
  var m = MUTANTS[MUTANT], muts = m && m.file !== 'erp/sheet_history.js' ? [m] : [], D = await MF.driver({ root: ROOT, tmp: TMP, tag: 'page', muts: muts }); if (!D) return inconclusive('MC9', 'no browser');
  var pg = D.pg, st = function () { return pg.evaluate(function () { var S = window.PdfPage.state; return { undo: S.undo.length, redo: S.redo.length, entries: S.history.length, busy: S.busy, len: S.bytes ? S.bytes.length : 0 }; }); };
  var shaOfState = async function (prop) { var u = await D.bytesOf(prop); return u ? sha(u) : null; };
  var panel = function () { return pg.evaluate(function () { var q = function (s) { var e = document.querySelector(s); return e ? e.textContent : null; }, go = document.getElementById('mc-go'); return { say: q('#mc-say'), list: q('#mc-list'), stat: q('#stat'), hist: q('#hist-say'), goHidden: go.hidden, goDisabled: go.disabled, conflicts: document.querySelectorAll('#mc-list .mc-c').length, picks: document.querySelectorAll('#mc-list .mc-pick').length, pressed: Array.prototype.map.call(document.querySelectorAll('#mc-list .mc-pick'), function (b) { return b.getAttribute('aria-pressed'); }), btnDisabled: document.getElementById('mc-btn').disabled }; }); };
  var load = async function (bytes) { var f = D.tmpFile(bytes), n = D.logs.length; var r = await Promise.all([pg.waitForFileChooser(), pg.click('#mc-btn')]); await r[0].accept([f]); var l = await D.waitLog(/^§MERGE-UI-(PLAN|OTHER|SAY class=bad)/, n, 30000); await sleep(300); return l; };
  var merge = async function () { var n = D.logs.length; await pg.click('#mc-go'); var l = await D.waitLog(/^§MERGE-UI-DONE/, n, 30000); await D.waitFor(function () { var S = window.PdfPage.state; return !S.busy; }, 8000); await sleep(500); return l; };
  var key = async function (k, shift) { await pg.keyboard.down('Control'); if (shift) await pg.keyboard.down('Shift'); await pg.keyboard.press(k); if (shift) await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await sleep(900); };
  try {
    await D.boot();
    await guard('MC9', async function () {
      if (!HAVE.poppler || !HAVE.gs) return inconclusive('MC9', 'poppler or ghostscript missing');
      var a = await opened(F.a), shaA = sha(F.a), p0 = await panelAtStart();
      async function panelAtStart() { await D.open(F.a); return panel(); }
      check('MC9', 'panel-present', 'the panel is in the side panel (not on the toolbar), the button enabled with A open', !!(await pg.$('aside #mc-btn')) && !(await pg.$('header #mc-btn')) && !p0.btnDisabled, p0);
      var l = await load(F.b), p1 = await panel();
      check('MC9', 'plan', 'loading B: the panel lists the change in words (Page 2, figure C4: 2,430.40 -> 2,630.40), 0 conflicts, Merge visible and enabled', /^§MERGE-UI-PLAN ok=true/.test(l || '') && /Page 2, figure C4: 2,430\.40 -> 2,630\.40 \(you, /.test(p1.list) && p1.conflicts === 0 && !p1.goHidden && !p1.goDisabled, { l: l, p1: p1 });
      var s0 = await st(), shaBefore = await shaOfState('bytes'); check('MC9', 'nothing-yet', 'nothing changed before Merge is pressed: the file is A\'s bytes (sha256), no undo step', shaBefore === shaA && s0.undo === 0, { sha: shaBefore && shaBefore.slice(0, 12), want: shaA.slice(0, 12), undo: s0.undo });
      var d1 = await merge(); check('MC9', 'merged', 'Merge: §MERGE-UI-DONE ok=true, 1 write, page 2', /ok=true writes=1 pages=2 /.test(d1 || ''), d1); var s1 = await st(), shaM = await shaOfState('bytes');
      var p2 = await panel(); check('MC9', 'status', 'the status says what happened in words and one undo step exists', /Merged: 1 change from the other copy written here/.test(p2.say) && s1.undo === 1 && s1.entries === a.lines.length + 1, { say: p2.say, s1: s1 });
      var dl = await D.download(); check('MC9', 'download', 'Download PDF hands the merged file over, history inside', !!dl.bytes && /historyInFile=true/.test(dl.line || ''), dl.line); if (!dl.bytes) return;
      var fm = D.tmpFile(dl.bytes), f0f = D.tmpFile(F.f0);
      expectDiff('MC9', 'download', 'the DOWNLOADED merged file against F0', f0f, fm, { 1: { removed: ['2,830.81', '15,601.26'], added: ['3,030.81', '15,801.26'] }, 2: { removed: ['2,430.40', '12,122.58'], added: ['2,630.40', '12,322.58'] }, 3: { removed: ['for'], added: ['by'] }, 4: { removed: [], added: [] } }, [1, 2, 3, 4]);
      var o = await opened(dl.bytes), v = o.lines ? await SH.verify(o.lines) : { ok: false }, ck = await PH.check(SH, RR, o.lines || [], o.items);
      check('MC9', 'history', 'the history inside the downloaded file: ' + (o.lines || []).length + ' entries, verifies, bound to the pages (state ok), the last entry is the merge', v.ok && ck.state === 'ok' && !!JSON.parse(o.lines[o.lines.length - 1]).meta.merge, { v: v.ok, state: ck.state });
      // the engine, same inputs: the same bytes the page wrote (determinism)
      var A2 = await opened(F.a), B2 = await opened(F.b), E = await PM.commit(ENV, { bytes: A2.bytes, items: A2.items, lines: A2.lines }, { bytes: B2.bytes, items: B2.items, lines: B2.lines }, {}, { at: undefined });
      check('MC9', 'same-bytes-as-engine', 'the page\'s merged file (before the history is embedded) = the engine\'s own merge of the same two files, byte for byte (sha256)', E.ok && sha(E.bytes) === shaM, { page: shaM && shaM.slice(0, 12), engine: E.ok && sha(E.bytes).slice(0, 12) });
      await key('z'); var s2 = await st(), shaU = await shaOfState('bytes'), ls2 = await pg.evaluate(function () { return window.PdfPage.state.lines; }), vU = await SH.verify(ls2), pu = await panel();
      check('MC9', 'undo', 'Ctrl+Z: the file is A\'s EXACT bytes again (sha256 ' + shaA.slice(0, 12) + '), history has the "you (undo)" entry and verifies', shaU === shaA && s2.undo === 0 && s2.redo === 1 && vU.ok && JSON.parse(ls2[ls2.length - 1]).actor === 'you (undo)', { sha: shaU && shaU.slice(0, 12), s2: s2, v: vU.ok, actor: JSON.parse(ls2[ls2.length - 1]).actor });
      var txtU = D.tmpFile(await D.bytesOf('bytes')); check('MC9', 'undo-readers', 'poppler reads page 2 as A printed it (2,430.40 back)', /2,430\.40/.test(popplerText(txtU, 2)) && !/2,630\.40/.test(popplerText(txtU, 2)), null);
      await key('z', true); var s3 = await st(), shaR = await shaOfState('bytes'), ls3 = await pg.evaluate(function () { return window.PdfPage.state.lines; }), vR = await SH.verify(ls3);
      check('MC9', 'redo', 'Ctrl+Shift+Z: the merged file again (sha256 = the merged one), "you (redo)" recorded, history verifies', shaR === shaM && s3.undo === 1 && s3.redo === 0 && vR.ok && JSON.parse(ls3[ls3.length - 1]).actor === 'you (redo)', { sha: shaR && shaR.slice(0, 12), s3: s3, v: vR.ok });
      var texts = [p2.say, p2.list, p2.stat, p1.say, p1.list, pu.say].join(' | ');
      // the conflict flow, in the page
      await D.open(F.a); var shaA2 = await shaOfState('bytes'); var lc = await load(F.c), pc = await panel();
      check('MC9', 'conflict-listed', 'loading C: ONE conflict row with two pick buttons, no pick pressed, Merge visible but DISABLED; the words give both values, who and when', /^§MERGE-UI-PLAN ok=true/.test(lc || '') && pc.conflicts === 1 && pc.picks === 2 && pc.pressed.every(function (x) { return x === 'false'; }) && !pc.goHidden && pc.goDisabled && /this copy has 3030\.81 \(you, .*the other copy has 2530\.81 \(you, /.test(pc.list), pc);
      await pg.click('#mc-go', { delay: 20 }).catch(function () {}); await sleep(400); var sc = await st(), shc = await shaOfState('bytes');
      check('MC9', 'disabled-does-nothing', 'pressing the disabled Merge does nothing: still A\'s bytes, no undo step, no entry', shc === shaA2 && sc.undo === 0, { sc: sc });
      await pg.click('#mc-list .mc-pick[data-pick="b"]'); await sleep(200); var pk = await panel();
      check('MC9', 'pick-enables', 'pressing "Take the other copy\'s" presses that button and enables Merge', pk.pressed.join() === 'false,true' && !pk.goDisabled, pk);
      var d2 = await merge(); check('MC9', 'conflict-merged', 'Merge with the pick: ok, 2 writes (X and Y not... X from the pick, Y from C)', /^§MERGE-UI-DONE ok=true/.test(d2 || ''), d2);
      var dl2 = await D.download(), fc = D.tmpFile(dl2.bytes);
      expectDiff('MC9', 'pick-b', 'the downloaded file: X = 2,530.81 (the pick), page 1 total 15,301.26 followed, Y merged', f0f, fc, { 1: { removed: ['2,830.81', '15,601.26'], added: ['2,530.81', '15,301.26'] }, 2: { removed: ['2,430.40', '12,122.58'], added: ['2,630.40', '12,322.58'] }, 3: { removed: ['for'], added: ['by'] }, 4: { removed: [], added: [] } }, [1, 2, 3]);
      var oc = await opened(dl2.bytes), vc = await SH.verify(oc.lines), ckc = await PH.check(SH, RR, oc.lines, oc.items), mc = JSON.parse(oc.lines[a.lines.length]);
      check('MC9', 'pick-history', 'the downloaded history verifies, check state ok, the merge entry records pick b for C4, a "totals follow" entry comes right after', vc.ok && ckc.state === 'ok' && mc.meta.merge.picks.some(function (q) { return q.cell === 'C4' && q.pick === 'b'; }) && JSON.parse(oc.lines[a.lines.length + 1]).actor === 'you (merge: totals follow)', { v: vc.ok, state: ckc.state, picks: mc.meta.merge.picks });
      // a refusal in the page
      await D.open(F.a); var shaA3 = await shaOfState('bytes'); var lo = await load(F.o), po = await panel(), so = await st();
      check('MC9', 'refusal', 'another document\'s copy: the panel says "not copies of one document", Merge hidden, file unchanged', /^§MERGE-UI-PLAN ok=false named=different-lineage/.test(lo || '') && /not copies of one document/.test(po.say) && po.goHidden && (await shaOfState('bytes')) === shaA3 && so.undo === 0, { lo: lo, say: po.say });
      var lx = await load(F.x0), px = await panel(); check('MC9', 'refusal-no-history', 'a plain PDF never saved by the page: refused in words (no history)', /named=no-history-other/.test(lx || '') && /never saved by this page/.test(px.say), { lx: lx, say: px.say });
      texts += ' | ' + po.say + ' | ' + px.say;
      check('MC9', 'words', 'no panel or status text contains "digital signature", "perfect" or "safe"', !/digital signature|perfect|\bsafe\b/i.test(texts), texts.slice(0, 300));
    });
    check('MC9', 'no-page-errors', 'the page raised no uncaught error during the run', D.errs.length === 0, D.errs.slice(0, 3));
  } finally { await D.close(); }
}

(async function main() {
  say('§MC-SITE poppler=' + HAVE.poppler + ' ghostscript=' + HAVE.gs + ' pdfminer=' + HAVE.miner + ' puppeteer=' + !!MF.puppeteer + (MUTANT ? ' mutant=' + MUTANT : ''));
  var F = await makeForks(); if (!F) { ORDER.forEach(function (c) { inconclusive(c, 'puppeteer missing: no forks made by the page'); }); }
  else {
    say('§MC-FIXTURES ledger4=' + F.x0.length + ' sha=' + sha(F.x0).slice(0, 12));
    await engineHalf(F); await pageHalf(F);
  }
  var judged = 0, failed = 0, inc = []; ORDER.forEach(function (cs) { var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§MC-SHIPPED-LOG node-side tags=' + J(tags)); CAP.filter(function (l) { return /^§MERGE-(INSPECT|COMMIT|RECONCILE|REFUSED)/.test(l); }).slice(0, 14).forEach(function (l) { say('  ' + l.slice(0, 260)); });
  var killed = 0, total = 0;
  if (process.env.MC_MUTANTS === '1' && !MUTANT) {
    var forks = process.env.MC_FORKS || fs.mkdtempSync(path.join(os.tmpdir(), 'mc_forks_')); if (!process.env.MC_FORKS && F) { NAMES.forEach(function (n) { fs.writeFileSync(path.join(forks, n + '.pdf'), F[n]); }); }
    for (var name of Object.keys(MUTANTS)) {
      total++; var mm = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { MC_MUTANT: name, MC_MUTANTS: '', MC_FORKS: forks }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§MC-' + mm.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + mm.kills + ' ') >= 0 && / FAIL /.test(l); }), crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), brk = /§MC-MUTANT-BROKEN/.test(out);
      var k = / verdict=FAIL/.test(line) && !crash && !brk; if (k) killed++;
      say('§MC-MUTANT name=' + name + ' kills=' + mm.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (brk ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') + ' child="' + line.trim().slice(0, 120) + '"');
    }
    say('§MC-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§MC-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§MC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 700)); process.exit(1); });
