#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-HISTORY-SCRUB (bim-compiler prompts/PDF_EDITING_BASICS.md F4: the history scrubber). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the history inside a saved PDF was one sentence and a hand-typed cell story; nobody could see the document AS IT WAS at step k. Does a vertical timeline built from the file's own entries,
//   dragged with real pointer events, show a read-only preview that an independent reader finds EQUAL to the file saved at that step - for text, numbers with totals, added text, a picture move, a form fill and an undo - while writing
//   NOTHING to the open file, refusing (never faking) a step it cannot show, restoring as ONE new forward entry that Undo takes back byte for byte, marking a broken chain, showing nothing for a file with no history, and staying light?
// Fixture: MADE (scrub_fixture.js), saved by the page's OWN path step by step (double-click + typing, Add text, a picture arrow-key move, form fills, an undo), the file captured after EVERY step (Download PDF: history inside).
// Cases (verdict line `§HS-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§HS-VERDICT`): HS1 TICKS  HS2 PREVIEW=CAPTURED  HS3 OVERLAY  HS4 NOTHING WRITTEN  HS5 RESTORE  HS6 BREAK  HS7 WALLS  HS8 FIRST FILL  HS9 KEYBOARD  HS10 LIGHT  HS11 ENGINE
// Independent readers: poppler (pdftotext -raw, pdftoppm), pdfminer.six, the repo's pdf.js. Real headless Chromium (puppeteer) on the real pdf/index.html; values from the DOM and the § log, never a picture.
// Command: node pdf/tests/witness_history_scrub.js   (HS_MUTANTS=1 adds the mutant sweep: each mutant must turn its named case FAIL; a crash is not a kill; HS_ONLY=HS2,HS4 runs those cases)   INCONCLUSIVE when puppeteer / poppler are missing.
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hs_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'hs_empty_'));
var MUTANT = process.env.HS_MUTANT || '', ONLY = process.env.HS_ONLY ? process.env.HS_ONLY.split(',') : null, J = JSON.stringify;
var MUTANTS = {
  'preview-applies-after-values': { kills: 'HS2', file: 'pdf/timeline.js', from: "newText: b, align: 'left' });", to: "newText: a, align: 'left' });", also: [{ from: 'newText: back, align: isNum', to: 'newText: str(tc.after), align: isNum' }, { from: 'var skip = opt.noVerify; /*MUT-NOVERIFY*/', to: 'var skip = true;' }] },
  'preview-off-by-one': { kills: 'HS2', file: 'pdf/timeline.js', from: 'for (var j = s; j > k; j--) {', to: 'for (var j = s; j > k + 1; j--) {', also: [{ from: 'var skip = opt.noVerify; /*MUT-NOVERIFY*/', to: 'var skip = true;' }] },
  'scrub-writes-the-file': { kills: 'HS4', file: 'pdf/timeline_ui.js', from: 'V.bytes = r.bytes; none(null);', to: 'V.bytes = r.bytes; S.bytes = r.bytes; S.lastPdf = r.bytes; none(null);' },
  'restore-truncates-history': { kills: 'HS5', file: 'pdf/timeline_ui.js', from: 'S.history.push(rec.entry); S.lines.push(rec.line); S.snap = clone(snapK);', to: 'S.history.splice(k); S.lines.splice(k); S.history.push(rec.entry); S.lines.push(rec.line); S.snap = clone(snapK);' },
  'tick-count-wrong': { kills: 'HS1', file: 'pdf/timeline_ui.js', from: 'shown = steps.slice(start, end), pitch', to: 'shown = steps.slice(start, end - 1), pitch' },
  'broken-chain-unmarked': { kills: 'HS6', file: 'pdf/timeline_ui.js', from: 'if (bad && s >= bad)', to: 'if (false && bad && s >= bad)' },
  'readback-skipped-wall-crossed': { kills: 'HS7', file: 'pdf/timeline.js', from: 'for (var w = s; w > k; w--) if (A.infos[w - 1].wall) { return', to: 'for (var w = s; w > k; w--) if (false && A.infos[w - 1].wall) { return', also: [{ from: "if (!pk.move) return fail('a picture change that is not a move cannot be turned back');", to: '' }, { from: 'var skip = opt.noVerify; /*MUT-NOVERIFY*/', to: 'var skip = true;' }] },
  'figure-print-not-recorded': { kills: 'HS2', file: 'pdf/pdf_history.js', from: 'function wasMeta(sheet, texts) { var o = {};', to: 'function wasMeta(sheet, texts) { return {}; var o = {};' },
  'text-origin-kept': { kills: 'HS2', file: 'pdf/pdf_history.js', from: 'var KEEP_TEXT_ORIGIN = false;', to: 'var KEEP_TEXT_ORIGIN = true;' },
  'first-fill-origin-not-recorded': { kills: 'HS8', file: 'pdf/pdf_history.js', from: "if (c.was !== undefined && !sh['A' + c.n] && keepOrigin(", to: "if (false && c.was !== undefined && !sh['A' + c.n] && keepOrigin(" }
};
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var NODEWARN = true;
var mut = MUTANT && MUTANTS[MUTANT] || null;
function mutatedText(file) { if (!mut || mut.file !== file) return null; var t = fs.readFileSync(path.join(ROOT, file), 'utf8'), all = [{ from: mut.from, to: mut.to }].concat(mut.also || []); all.forEach(function (m) { if (t.indexOf(m.from) < 0) say('§HS-MUTANT-BROKEN marker not found: ' + m.from); t = t.split(m.from).join(m.to); }); return t; }
function requireEngine(name, deps) {   // a mutant of the engine file is written to a temp folder and required from there (the tree is never touched)
  var t = mutatedText('pdf/' + name); if (!t) return require(path.join(PDFD, name));
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'hs_mut_')); fs.writeFileSync(path.join(d, name), t); (deps || []).forEach(function (x) { fs.copyFileSync(path.join(PDFD, x), path.join(d, x)); }); return require(path.join(d, name));
}
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = require(path.join(PDFD, 'pdf_write.js')), PH = requireEngine('pdf_history.js'), EL = require(path.join(PDFD, 'edit_layer.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js'));
var PA = require(path.join(PDFD, 'add_text.js')), PP = require(path.join(PDFD, 'pictures.js')), PF = require(path.join(PDFD, 'forms.js')), TL = requireEngine('timeline.js');
var T = TL.make({ PW: PW, PA: PA, PP: PP, PF: PF, RR: RR, EL: EL, PO: PO, PH: PH, SH: SH, pdfjs: pdfjs });
var FX = require('./scrub_fixture.js'), Dr = require('./scrub_driver.js');
var CAP = [], origLog = console.log; console.log = function (s) { CAP.push(String(s)); };
var CASES = {}, ORDER = ['HS1', 'HS2', 'HS3', 'HS4', 'HS5', 'HS6', 'HS7', 'HS8', 'HS9', 'HS10', 'HS11'], sleep = Dr.sleep, sha = Dr.sha;
function say(s) { process.stdout.write(s + '\n'); }
function on(cs) { return !ONLY || ONLY.indexOf(cs) >= 0; }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §HS-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 700))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §HS-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }, v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { if (!on(cs)) return; try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 600)); } }
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null && cp.spawnSync('pdftoppm', ['-v']).status !== null, miner: cp.spawnSync('python3', ['-c', 'import pdfminer'], { cwd: EMPTY }).status === 0 };
var seq = 0; function tmpFile(b) { var f = path.join(TMP, 'x' + (++seq) + '.pdf'); fs.writeFileSync(f, b); return f; }
function same(a, b) { return a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }

// ── independent readers ──
function ptext(f, p) { return cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || ''; }
function mtext(f, p) { return cp.spawnSync('python3', ['-c', 'import sys\nfrom pdfminer.high_level import extract_text\nsys.stdout.write(extract_text(sys.argv[1], page_numbers=[int(sys.argv[2]) - 1]))', f, String(p)], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }).stdout || ''; }
var DPI = 150, GREY = 32;
function raster(f, p) {
  var base = path.join(TMP, 'r' + (++seq)); cp.spawnSync('pdftoppm', ['-gray', '-r', String(DPI), '-f', String(p), '-l', String(p), f, base]); var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base)) === 0; })[0]; var b = fs.readFileSync(path.join(TMP, fn)); fs.unlinkSync(path.join(TMP, fn));
  var m = /^P5\s+(\d+)\s+(\d+)\s+(\d+)\s/.exec(b.slice(0, 40).toString('latin1')); return { w: +m[1], h: +m[2], px: b.slice(b.length - m[1] * m[2]) };
}
function rdiff(fa, fb, p) { var a = raster(fa, p), b = raster(fb, p); if (a.w !== b.w || a.h !== b.h) return { diff: -1, w: a.w, h: a.h }; var n = 0; for (var i = 0; i < a.px.length; i++) if (Math.abs(a.px[i] - b.px[i]) > GREY) n++; return { diff: n, w: a.w, h: a.h }; }
// do two files read the same? text by poppler and pdfminer on every page, the raster of every page; returns { text, miner, worst, perPage }
function compare(A, B, pages) {
  var fa = tmpFile(A), fb = tmpFile(B), out = { text: true, miner: HAVE.miner ? true : null, worst: 0, pages: [] };
  for (var p = 1; p <= pages; p++) { var t = ptext(fa, p) === ptext(fb, p), m = HAVE.miner ? mtext(fa, p) === mtext(fb, p) : null, r = rdiff(fa, fb, p); if (!t) out.text = false; if (m === false) out.miner = false; out.worst = Math.max(out.worst, r.diff < 0 ? 1e9 : r.diff); out.pages.push({ p: p, text: t, miner: m, diff: r.diff }); }
  return out;
}
function words(f, p) {   // poppler's words with their boxes in page points, y down
  var o = cp.spawnSync('pdftotext', ['-bbox', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }), out = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m;
  while ((m = re.exec(o.stdout || ''))) out.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], s: m[5] }); return out;
}
var TOL = 10;   // pixels (> 32 grey levels of 255, at 150 dpi) a step may differ from the captured file; every step of the made files measured 0 (§HS-PER-STEP), a ticked box is 140+ (§HS-SENS)
function oracleFor(caps, k) { var w = null; caps.forEach(function (c) { if (c.entries <= k) w = c; }); return w; }

// ── the steps, through the REAL page ──
async function flowMain(D, base) {
  var caps = [{ name: 'open', entries: 0, bytes: base }], note = function (name, l) { return D.download().then(function (dl) { return D.state().then(function (st) { caps.push({ name: name, entries: st.entries, bytes: dl.bytes, log: l }); }); }); };
  await D.load(); await D.open(base);
  await D.scrollTo(2); var l;
  l = await D.typeOn(await D.targetSel(2, '2,430.40'), '2,530.40'); await note('figure p2 (+total)', l);
  l = await D.editText(2, 'Training days', 'Training weeks'); await note('table text p2', l);
  l = await D.editText(3, 'Review time', 'Review hours'); await note('table text p3', l);
  l = await D.addText(1, 100, 260, 'Reviewed and approved'); await note('add text p1', l);   // page 1 holds no table: text added to a page whose table is already in the history reads as a new table cell there, and the saved history then does not match its page (an E2 limit, not this lane)
  l = await D.picMove(1, 'ArrowRight', true); await note('picture move p1', l);
  l = await D.fill(1, 'name', { type: 'Ann Lee' }); await note('form name', l);
  l = await D.fill(1, 'agree', { click: true }); await note('form check', l);
  l = await D.ctrlZ(false); await note('undo of the check', l);
  l = await D.typeOn(await (async function () { await D.scrollTo(3); return D.targetSel(3, '6,835.46'); })(), '6,835.50'); await note('figure p3 (+total)', l);
  return caps;
}
async function flowWall(D, base) {
  var caps = [{ name: 'open', entries: 0, bytes: base }], note = function (name, l) { return D.download().then(function (dl) { return D.state().then(function (st) { caps.push({ name: name, entries: st.entries, bytes: dl.bytes, log: l }); }); }); };
  await D.load(); await D.open(base); await D.scrollTo(2);
  var l = await D.typeOn(await D.targetSel(2, '2,430.40'), '2,530.40'); await note('figure p2', l);
  l = await D.picButton(1, 'pic-turn-r'); await note('picture turned p1', l);
  l = await D.editText(2, 'Training days', 'Training weeks'); await note('table text p2', l);
  l = await D.addText(3, 100, 300, 'Reviewed and approved'); await note('add text p3', l);
  return caps;
}
function linesOf(bytes) { return PO.open(pdfjs, bytes).then(function (d) { return d.history || []; }); }
// an old-style history (no earlier value recorded for a first fill: what the build before F4 wrote) on the made fixture
async function oldStyle(base, was) {
  var W = await PF.fill(base, [{ name: 'name', value: 'Ann Lee' }]), n = W.changes[0].n, snap = {}; snap._door_form = {}; snap._door_form['A' + n] = { v: 'name', f: null }; snap._door_form['B' + n] = { v: 'Ann Lee', f: null }; if (was) snap._door_form['C' + n] = { v: PH.originValue(''), f: null };
  var r = await SH.record([], null, snap, 'you', '2026-12-02T10:00:00.000Z'), head = (await PW.embedFile(W.bytes, '_door_history.jsonl', Buffer.from(r.line + '\n'))).bytes; return { head: head, lines: [r.line], pre: base };
}

async function pageHalf(base) {
  if (!puppeteer) { ORDER.forEach(function (c) { if (c !== 'HS11') inconclusive(c, 'puppeteer is not installed: the page was not driven'); }); return null; }
  var D = await Dr.start({ root: ROOT, mutate: mut ? { file: mut.file, from: mut.from, to: mut.to, also: mut.also } : null, height: 950 });
  var out = { };
  try {
    // ── the main flow: 9 actions, 11 entries, the file captured after each ──
    var caps = await flowMain(D, base); out.caps = caps;
    var finalB = caps[caps.length - 1].bytes, N = (await D.state()).entries;
    say('§HS-FLOW steps=' + (caps.length - 1) + ' entries=' + N + ' ' + caps.map(function (c) { return c.name + '@' + c.entries; }).join(' | '));
    check('HS4', 'flow', 'the 9 page-saved steps produced a history of 11 entries and 10 captured files', N === 11 && caps.length === 10, { N: N, caps: caps.length });
    // in-session scrub (no reload): the file the page just made, scrubbed, nothing written
    await guard('HS4', async function () {
      var s0 = await D.pg.evaluate(function () { var S = window.PdfPage.state; return { lines: S.lines.length, history: S.history.length, undo: S.undo.length, redo: S.redo.length }; }), b0 = sha(await D.bytesOf('bytes')), l0 = sha(await D.bytesOf('lastPdf'));
      var h = await D.handle(); check('HS4', 'session-timeline', 'right after the edits (no reload) the timeline is there with a handle at the newest step', !!h && h.step === 11, h);
      var ok = await D.dragTo(5); var v = await D.view(); check('HS4', 'session-view', 'dragging the handle to step 5 in the same session shows "Viewing step 5 of 11 - read-only"', !!ok && v.step === 5 && /^Viewing step 5 of 11 - read-only/.test(v.banner || '') && v.ok === true, v);
      var pb = await D.previewBytes(), want = oracleFor(caps, 5); if (pb && want) { var cmp = compare(pb, want.bytes, 3); check('HS2', 'session-equal', 'the same-session preview of step 5 reads as the file captured at that step (text by poppler and pdfminer, raster <= ' + TOL + ' px)', cmp.text && cmp.miner !== false && cmp.worst <= TOL, cmp); }
      await D.dragTo(11); var s1 = await D.pg.evaluate(function () { var S = window.PdfPage.state; return { lines: S.lines.length, history: S.history.length, undo: S.undo.length, redo: S.redo.length }; });
      check('HS4', 'session-nothing-written', 'after the drag and back: sha256 of the open file, of the last download, and the counts of lines / history / undo / redo are unchanged', sha(await D.bytesOf('bytes')) === b0 && sha(await D.bytesOf('lastPdf')) === l0 && J(s1) === J(s0), { s0: s0, s1: s1 });
    });
    // ── the file's own history, a FRESH page: open the last file saved ──
    await D.load(); var o = await D.open(finalB); say('§HS-OPEN-FINAL ' + o);
    var lines = await linesOf(finalB), hist = lines.map(JSON.parse), A = T.analyse(hist); out.lines = lines; out.hist = hist; out.A = A; out.N = hist.length;
    // HS1
    await guard('HS1', async function () {
      var ticks = await D.pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#tl .tl-t'), function (t) { return { step: Number(t.dataset.step), top: t.getBoundingClientRect().top, cls: t.className, words: t.dataset.words }; }); });
      check('HS1', 'count', 'the timeline holds ' + hist.length + ' ticks, one per line of the file\'s history', ticks.length === hist.length, { ticks: ticks.length, lines: hist.length });
      check('HS1', 'order', 'the ticks run oldest (top) to newest (bottom): steps 1..' + hist.length + ' with strictly increasing position', ticks.every(function (t, i) { return t.step === i + 1 && (i === 0 || t.top > ticks[i - 1].top); }), ticks.map(function (t) { return t.step + '@' + Math.round(t.top); }));
      check('HS1', 'start-marker', 'tick 1 (the genesis entry) carries the start marker', /\bstart\b/.test(ticks[0].cls), ticks[0].cls);
      check('HS1', 'labels-from-ops', 'each label is made from the entry\'s own ops: figure "C5: 2430.4 -> 2530.4", two table texts, "text added", "picture 11 moved", the form fills, the undo', /C5: 2430\.4 -> 2530\.4/.test(ticks[1].words) && /p2 \S+: Training days -> Training weeks/.test(ticks[2].words) && /p3 \S+: Review time -> Review hours/.test(ticks[4].words) && /p1 text added: "Reviewed and approved"/.test(ticks[5].words) && /picture 11 moved/.test(ticks[6].words) && /form "name"/.test(ticks[7].words) && /undo: form "agree"/.test(ticks[9].words), ticks.map(function (t) { return t.words; }));
      var bad = [];
      for (var k = 1; k <= hist.length; k++) {
        var t = await D.tickY(k); await D.pg.mouse.move(t.x, t.y); var n = D.logs.length, c = await D.waitLog(new RegExp('^§TL-CARD step=' + k + ' '), Math.max(0, D.logs.length - 6), 3000); await sleep(60);
        var card = await D.pg.evaluate(function () { var c = document.getElementById('tl-card'); return c && !c.hidden ? c.textContent : null; }), e = hist[k - 1], at = String(e.at).slice(0, 16).replace('T', ' ') + ' UTC';
        if (!card || card.indexOf(e.actor) < 0 || card.indexOf(at) < 0 || card.indexOf('as recorded') < 0 || card.indexOf('not proof') < 0) bad.push({ k: k, card: card, want: [e.actor, at] }); void n; void c;
      }
      check('HS1', 'who-when-as-recorded', 'hovering each of the ' + hist.length + ' ticks shows the entry\'s actor and its `at` exactly as the file records it, and says "as recorded ... not proof"', !bad.length, bad.slice(0, 3));
      var nm = await D.pg.evaluate(function () { return { tl: !!document.getElementById('tl'), on: getComputedStyle(document.querySelector('aside')).paddingRight === '30px', border: (function () { var a = document.querySelector('aside').getBoundingClientRect(), t = document.getElementById('tl').getBoundingClientRect(); return Math.abs(t.right - a.right) <= 2; })() }; });
      check('HS1', 'on-the-border', 'the strip sits on the right border of the side panel (its right edge within 2 px of the panel\'s)', nm.tl && nm.on && nm.border, nm);
    });
    // HS2 + HS3 on the file's own history: drag the handle to EVERY step, newest first, the preview against the captured file
    var shown = {}, kinds = {}, wrongShown = 0;
    await guard('HS2', async function () {
      if (!HAVE.poppler) return inconclusive('HS2', 'poppler is not installed: no independent reader');
      var sens = [], prev = null; out.caps.forEach(function (c) { if (prev) { var d = compare(prev.bytes, c.bytes, 3); sens.push({ name: c.name, worst: d.worst }); } prev = c; });
      say('§HS-SENS ' + J(sens));
      check('HS2', 'sensitivity', 'the comparison SEES every captured change: each step differs from the one before by more than ' + 3 * TOL + ' px (or by its text) - except the undo, which returns to an earlier file', sens.filter(function (s) { return s.name !== 'undo of the check'; }).every(function (s) { return s.worst > 3 * TOL; }), sens);
      var allOk = true, per = [];
      for (var k = hist.length - 1; k >= 1; k--) {
        var ok = await D.dragTo(k), v = await D.view(), pb = await D.previewBytes(), want = oracleFor(caps, k), I = A.infos[k];   // the inverse of entry k+1 made this state
        if (!ok || !pb || !v.ok || v.step !== k) { allOk = false; per.push({ k: k, shown: false, v: v }); say('§HS-DEBUG k=' + k + ' ok=' + ok + ' view=' + J(v).slice(0, 400) + ' tl=' + J(D.logs.filter(function (x) { return /§TL-/.test(x); }).slice(-4)).slice(0, 700)); continue; }
        var cmp = compare(pb, want.bytes, 3), eq = cmp.text && cmp.miner !== false && cmp.worst <= TOL; shown[k] = { eq: eq, cmp: cmp };
        var kd = Object.keys(I.kinds).join('+'); kinds[kd] = kinds[kd] || { exercised: 0, equal: 0 }; kinds[kd].exercised++; if (eq) kinds[kd].equal++; else wrongShown++;
        per.push({ k: k, eq: eq, text: cmp.text, miner: cmp.miner, worst: cmp.worst });
        // HS3: the canvas the page shows over the changed page = pdf.js's own render of the captured file
        if (k % 2 === 1 || k <= 3) {
          var pgN = (A.infos[k].page || 1), tag = await D.pg.evaluate(async function (b64, p, step) {
            var cv = document.querySelector('.pg[data-p="' + p + '"]'); if (!cv) return { err: 'no page div' }; cv.scrollIntoView({ block: 'start' }); await new Promise(function (r) { setTimeout(r, 900); });
            var ov = document.querySelector('.pg[data-p="' + p + '"] .tl-prev'); if (!ov || ov.dataset.step !== String(step)) return { err: 'no overlay for the step', have: ov ? ov.dataset.step : null };
            var u = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }), doc = await pdfjsLib.getDocument({ data: u, isEvalSupported: false, verbosity: 0 }).promise, pg = await doc.getPage(p), vp = pg.getViewport({ scale: ov.width / pg.getViewport({ scale: 1 }).width });
            var c = document.createElement('canvas'); c.width = ov.width; c.height = ov.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            var a = ov.getContext('2d').getImageData(0, 0, ov.width, ov.height).data, b = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = 0; for (var i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 32 || Math.abs(a[i + 1] - b[i + 1]) > 32 || Math.abs(a[i + 2] - b[i + 2]) > 32) n++;
            await doc.destroy(); return { w: ov.width, h: ov.height, diff: n, total: ov.width * ov.height };
          }, Buffer.from(want.bytes).toString('base64'), pgN, k);
          check('HS3', 'overlay-' + k, 'step ' + k + ': the canvas over page ' + pgN + ' (data-step=' + k + ') equals pdf.js\'s render of the file captured at that step (<= 0.05% of its pixels differ)', !tag.err && tag.diff <= tag.total * 0.0005, tag);
        }
      }
      say('§HS-PER-STEP ' + J(per));
      check('HS2', 'every-step-shown', 'every step 1..' + (hist.length - 1) + ' of the 11-entry history can be dragged to and is SHOWN (the handle, real pointer events; "Viewing step k of 11 - read-only")', allOk && Object.keys(shown).length === hist.length - 1, per.filter(function (p) { return !p.eq; }));
      check('HS2', 'never-wrong', 'every preview that is shown reads equal to the file captured at that step: text (poppler, pdfminer) on all 3 pages and the raster within ' + TOL + ' px', wrongShown === 0 && Object.keys(shown).length > 0, per.filter(function (p) { return p.eq === false; }));
      var kk = Object.keys(kinds); say('§HS-KINDS ' + J(kinds));
      check('HS2', 'every-kind', 'the inverses of figures+totals, table text, added text, a picture move, a form fill and an undo were all exercised and all matched', ['cell', 'add', 'pic', 'form'].every(function (k) { return kk.some(function (x) { return x.split('+').indexOf(k) >= 0 && kinds[x].equal === kinds[x].exercised && kinds[x].exercised > 0; }); }), kinds);
      // the way back
      var back = await D.dragTo(11); var vb = await D.view(); check('HS2', 'back-to-now', 'dragging back to the newest tick leaves the preview: no banner, no overlay canvas, the page editable again (busy false)', !!back && vb.step === null && !vb.banner && vb.canvases.length === 0 && vb.busy === false, vb);
    });
    // HS3 (outlines, R11): the items a step changed are outlined at their real boxes, read at that step
    await guard('HS3', async function () {
      if (!HAVE.poppler) return inconclusive('HS3', 'poppler is not installed');
      var plan = [[2, 2, ['2,530.40', '12,222.58'], 'C5'], [3, 2, ['weeks'], null], [5, 3, ['hours'], null], [6, 1, ['Reviewed'], null]];
      for (var pl of plan) {
        var s = pl[0], n = D.logs.length; await D.dragTo(s); var ol = await D.waitLog(new RegExp('^§TL-OUTLINE step=' + s + ' '), n, 20000); await sleep(200);
        var hl = await D.pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('.tl-hl'), function (x) { return { page: Number(x.dataset.page), box: x.dataset.box.split(',').map(Number), what: x.dataset.what, title: x.title }; }); }), f = tmpFile(oracleFor(caps, s).bytes), ws = words(f, pl[1]);
        var miss = pl[2].filter(function (w) { var wd = ws.filter(function (x) { return x.s === w; })[0]; if (!wd) return true; var cx = (wd.x0 + wd.x1) / 2, cy = (wd.y0 + wd.y1) / 2; return !hl.some(function (h) { return h.page === pl[1] && cx >= h.box[0] - 3 && cx <= h.box[2] + 3 && cy >= h.box[1] - 3 && cy <= h.box[3] + 3; }); });
        check('HS3', 'outline-' + s, 'step ' + s + ': the outline(s) on page ' + pl[1] + ' hold the changed word(s) ' + J(pl[2]) + ' where poppler finds them in the file captured at that step (' + hl.length + ' box(es))', !!ol && !miss.length && hl.length >= pl[2].length - (s === 2 ? 0 : 0), { miss: miss, hl: hl.map(function (h) { return h.what + '@' + h.box.join(','); }) });
        if (pl[3]) check('HS3', 'outline-title', 'the outline of ' + pl[3] + ' says before -> after in its title (2430.4 -> 2530.4)', hl.some(function (h) { return h.what === pl[3] && /2430\.4 -> 2530\.4/.test(h.title); }), hl.map(function (h) { return h.title; }));
      }
      var pa = caps.filter(function (c) { return /PIC-EDIT/.test(c.log || ''); })[0], pbx = (/ after=([\d.,-]+) /.exec(pa.log) || [])[1], ps = A.infos.findIndex(function (I) { return !!I.kinds.pic; }) + 1, fs0 = A.infos.findIndex(function (I) { return !!I.kinds.form; }) + 1, n6 = D.logs.length; await D.dragTo(ps); await D.waitLog(new RegExp('^§TL-OUTLINE step=' + ps + ' '), n6, 20000); await sleep(200);
      var hp = await D.pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('.tl-hl'), function (x) { return { page: Number(x.dataset.page), box: x.dataset.box.split(',').map(Number), what: x.dataset.what }; }); });
      check('HS3', 'outline-picture', 'step ' + ps + ': the picture is outlined on page 1 at the box the page logged for the move (' + pbx + ')', hp.length === 1 && hp[0].page === 1 && hp[0].box.join(',') === pbx.split(',').map(Number).join(','), { hp: hp, pbx: pbx });
      var n7 = D.logs.length; await D.dragTo(fs0); await D.waitLog(new RegExp('^§TL-OUTLINE step=' + fs0 + ' '), n7, 20000); await sleep(200); var FL = await PF.list(oracleFor(caps, fs0).bytes), fd = FL.fields.filter(function (x) { return x.name === 'name'; })[0].widgets[0].rect;
      var hf = await D.pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('.tl-hl'), function (x) { return { page: Number(x.dataset.page), box: x.dataset.box.split(',').map(Number), what: x.dataset.what }; }); });
      check('HS3', 'outline-field', 'step ' + fs0 + ': the form field "name" is outlined on its own rectangle (within 0.1 pt of the form reader\'s)', hf.length === 1 && hf[0].box.every(function (v, i) { return Math.abs(v - fd[i]) < 0.1; }), { hf: hf, fd: fd });
      await D.dragTo(11);
    });
    // HS4 on the file's own history
    await guard('HS4', async function () {
      var snapAll = function () { return D.pg.evaluate(function () { var S = window.PdfPage.state; return { lines: S.lines.length, history: S.history.length, undo: S.undo.length, redo: S.redo.length, snap: JSON.stringify(S.snap).length, edits: S.edits }; }); };
      var s0 = await snapAll(), b0 = sha(await D.bytesOf('bytes')), dl0 = D.logs.filter(function (x) { return /^§PDFWR-DOWNLOAD/.test(x); }).length;
      for (var k of [10, 7, 3, 1, 6, 9, 2, 8, 11]) await D.dragTo(k);
      var s1 = await snapAll(), b1 = sha(await D.bytesOf('bytes'));
      check('HS4', 'fresh-nothing-written', 'dragging over 9 steps (10,7,3,1,6,9,2,8, back to now): the open file\'s sha256, its history lines / entries, the undo and redo stacks and the snapshot are unchanged; no download happened', b0 === b1 && J(s0) === J(s1) && D.logs.filter(function (x) { return /^§PDFWR-DOWNLOAD/.test(x); }).length === dl0, { s0: s0, s1: s1 });
      await D.dragTo(4); var u0 = (await D.state()).undo; await D.pg.keyboard.down('Control'); await D.pg.keyboard.press('KeyZ'); await D.pg.keyboard.up('Control'); await sleep(400); var st = await D.state(), v = await D.view();
      check('HS4', 'inert-while-viewing', 'Ctrl+Z while viewing step 4 does nothing (undo stack ' + u0 + ' = ' + st.undo + ', still viewing, busy held)', st.undo === u0 && v.step === 4 && v.busy === true, { st: st, v: v });
      await D.dragTo(11);
    });
    out.fresh = true;
    // HS9 keyboard
    await guard('HS9', async function () {
      await D.pg.focus('#tl .tl-h'); await D.pg.keyboard.press('ArrowUp'); await D.settle(10); var a = await D.view();
      await D.pg.keyboard.press('ArrowLeft'); await D.settle(9); var b = await D.view(); await D.pg.keyboard.press('ArrowRight'); await D.settle(10); var c = await D.view();
      check('HS9', 'arrows', 'ArrowUp / ArrowLeft move one step older (10, 9), ArrowRight one newer (10); the banner reads "Viewing step n of 11 - read-only"', a.step === 10 && b.step === 9 && c.step === 10 && /^Viewing step 10 of 11 - read-only/.test(c.banner), { a: a.step, b: b.step, c: c.step, banner: c.banner });
      await D.pg.keyboard.press('Home'); await D.settle(1); var h = await D.view(); await D.pg.keyboard.press('End'); await D.settle(11); var e = await D.view();
      var aria = await D.pg.evaluate(function () { var h = document.querySelector('#tl .tl-h'); return { now: h.getAttribute('aria-valuenow'), max: h.getAttribute('aria-valuemax'), role: h.getAttribute('role') }; });
      check('HS9', 'home-end', 'Home goes to step 1, End leaves the preview (no banner); the handle is a slider with aria-valuenow/max', h.step === 1 && e.step === null && !e.banner && aria.role === 'slider' && aria.now === '11' && aria.max === '11', { h: h.step, e: e, aria: aria });
      await D.dragTo(6); var esc0 = await D.view(); await D.pg.keyboard.press('Escape'); await sleep(300); var esc1 = await D.view();
      check('HS9', 'escape', 'Esc while viewing = Back to now', esc0.step === 6 && esc1.step === null && !esc1.banner && esc1.busy === false, { esc0: esc0.step, esc1: esc1 });
    });
    // HS5 restore
    await guard('HS5', async function () {
      var k = 3, before = await D.bytesOf('bytes'), hash0 = hist.map(function (e) { return e.hash; });
      await D.dragTo(k); var v = await D.view(); check('HS5', 'at-step', 'viewing step 3: the "Restore to this step" button is enabled', v.step === 3 && v.restore === true, v);
      var n = D.logs.length; await D.pg.click('#tl-restore'); var rl = await D.waitLog(/^§TL-RESTORE /, n, 30000); await D.waitLog(/^§EDSHEET-LAYER/, n, 20000); await sleep(400);
      var st = await D.state(), cur = await D.bytesOf('bytes'), want = oracleFor(caps, 3), cmp = compare(cur, want.bytes, 3);
      check('HS5', 'restored', '§TL-RESTORE ok=true; the open file now reads as the file captured at step 3 (text on all pages, raster within ' + TOL + ' px)', !!rl && /ok=true/.test(rl) && cmp.text && cmp.worst <= TOL, { rl: rl, cmp: cmp });
      var ln = await D.pg.evaluate(function () { return window.PdfPage.state.lines.slice(); }), hh = ln.map(JSON.parse), vr = await SH.verify(ln);
      check('HS5', 'history-grew', 'the history has 12 entries (never truncated): the first 11 hashes unchanged, the 12th has actor "you (restore to step 3)", the chain verifies', hh.length === 12 && hh.slice(0, 11).every(function (e, i) { return e.hash === hash0[i]; }) && hh[11].actor === 'you (restore to step 3)' && vr.ok, { n: hh.length, actor: hh[hh.length - 1] && hh[hh.length - 1].actor, verify: vr });
      var snapAfter = SH.asOf(hh, 12), snap3 = SH.asOf(hh, 3), diff = SH.diff(snap3, snapAfter).filter(function (o) { return o.after != null || o.before != null; });
      check('HS5', 'entry-is-the-step', 'replaying the 12 entries gives exactly the values of step 3 (no cell differs)', diff.length === 0, diff.slice(0, 4));
      var dl = await D.download(), d2 = await linesOf(dl.bytes), ck = await PH.check(SH, RR, d2, (await PO.open(pdfjs, dl.bytes)).items);
      check('HS5', 'saved-file', 'Download PDF after the restore carries 12 verified entries matching its pages (check state ok)', d2.length === 12 && ck.state === 'ok', { n: d2.length, state: ck.state });
      n = D.logs.length; await D.ctrlZ(false); var un = await D.waitLog(/^§TL-UNDO /, n, 20000); await sleep(300); var after = await D.bytesOf('bytes'), st2 = await D.state();
      check('HS5', 'undo-exact', 'Ctrl+Z takes the restore back: the open file is BYTE-IDENTICAL (sha256) to the file before the restore, and the history records "you (undo)" (13 entries, still verifying)', sha(after) === sha(before) && st2.entries === 13 && st2.actors[12] === 'you (undo)', { same: sha(after) === sha(before), entries: st2.entries, actor: st2.actors[12] });
      n = D.logs.length; await D.ctrlZ(true); var re = await D.waitLog(/^§TL-REDO /, n, 20000); await sleep(300); var after2 = await D.bytesOf('bytes');
      check('HS5', 'redo-exact', 'Ctrl+Shift+Z does the restore again: sha256 = the restored file', sha(after2) === sha(cur), { redo: !!re });
      var vr2 = await D.pg.evaluate(async function () { return (await SheetHistory.verify(window.PdfPage.state.lines)); }); check('HS5', 'verifies-after-undo-redo', 'the history still verifies after undo and redo (15 entries)', vr2.ok && (await D.state()).entries === 14, vr2);
    });
    // HS2 runs: a plain text's earlier sentence is NOT kept in the history (F1.1, W-REDACT RD1): the second edit of a run previews, the first is a wall said on the tick
    await guard('HS2', async function () {
      if (!HAVE.poppler) return;
      await D.load(); await D.open(base); var l1 = await D.editText(1, 'Bill to: Northfield Supplies', 'Bill to: Northfield Traders'), d1 = await D.download(), l2 = await D.editText(1, 'Bill to: Northfield Traders', 'Bill to: Northfield Merchants'), d2 = await D.download();
      var ln = await linesOf(d2.bytes), h = ln.map(JSON.parse), AR = T.analyse(h), txt = ln.join('\n');
      check('HS2', 'run-original-not-kept', 'two edits of one text run: the ORIGINAL sentence ("Supplies") is nowhere in the history inside the file (privacy: the history travels in the file), the two replacements are', !!l1 && !!l2 && txt.indexOf('Supplies') < 0 && txt.indexOf('Traders') >= 0 && txt.indexOf('Merchants') >= 0, { l1: !!l1, l2: !!l2, supplies: txt.indexOf('Supplies') });
      check('HS2', 'run-wall-said', 'the analysis: entry 1 (first edit of the run) is a wall - "its earlier sentence is not kept"; entry 2 (its second edit) is not', /earlier sentence is not kept/.test(AR.infos[0].wall || '') && AR.infos[1].wall === null, { w0: AR.infos[0].wall, w1: AR.infos[1].wall });
      await D.load(); await D.open(d2.bytes); await D.dragTo(1); var v1 = await D.view(), pb = await D.previewBytes(), cmp = pb ? compare(pb, d1.bytes, 3) : null;
      check('HS2', 'run-second-edit-previews', 'step 1 (after the first edit, before the second) is shown and equals the file captured then (text on all pages, raster within ' + TOL + ' px): the second edit\'s inverse uses the earlier text its own entry holds', v1.ok === true && !!cmp && cmp.text && cmp.worst <= TOL, { ok: v1.ok, cmp: cmp });
      var t0 = await D.tickY(0); await D.pg.mouse.click(t0.x, t0.y); await sleep(600); var v0 = await D.view();
      check('HS2', 'run-first-edit-wall', 'step 0 (before the first edit): the view says "cannot be undone here" with the reason, draws NO canvas, Restore is disabled - never the nearest picture', v0.ok === false && /cannot be undone here/.test(v0.none || '') && /earlier sentence is not kept/.test(v0.none || '') && v0.canvases.length === 0 && v0.restore === false, v0);
      await D.dragTo(2);
    });
    // HS2 ragged: a number cell that printed "2,144.4" (the column prints two decimals) comes back as "2,144.4", not "2,144.40"
    await guard('HS2', async function () {
      if (!HAVE.poppler) return;
      var rb = await FX.invoice({ ragged: true }); await D.load(); await D.open(rb); await D.scrollTo(3); var sel = await D.targetSel(3, '2,144.4'); check('HS2', 'ragged-target', 'the ragged fixture offers the cell that prints "2,144.4" as a target', !!sel, sel); if (!sel) return;
      var el = await D.typeOn(sel, '2,150.50'), dl = await D.download(), h = (await linesOf(dl.bytes)).map(JSON.parse);
      check('HS2', 'ragged-recorded', 'the edit entry records what the cell printed before, in its own meta: meta.was["Report p3"] holds "2,144.4" (a string; the column prints 2,144.40)', !!el && h.some(function (e) { return e.meta && e.meta.was && e.meta.was['Report p3'] && Object.keys(e.meta.was['Report p3']).some(function (c) { return e.meta.was['Report p3'][c] === '2,144.4'; }); }), h.map(function (e) { return J(e.meta); }));
      await D.load(); await D.open(dl.bytes); await D.dragTo(1); var v = await D.view(), pb = await D.previewBytes(), cmp = pb ? compare(pb, rb, 3) : null, t3 = pb ? ptext(tmpFile(pb), 3) : '';
      check('HS2', 'ragged-exact', 'step 1 of the ragged file is shown, equals the original (text on all pages, raster within ' + TOL + ' px) and page 3 reads "2,144.4" - not the column\'s "2,144.40"', v.ok === true && !!cmp && cmp.text && cmp.worst <= TOL && /2,144\.4\s/.test(t3 + ' ') && !/2,144\.40/.test(t3), { v: v.ok, cmp: cmp, line: (t3.match(/Setup.*/) || [])[0] });
      await D.dragTo(2);
    });
    // HS6 broken / mismatch / no history
    await guard('HS6', async function () {
      var ln = lines.slice(), e4 = JSON.parse(ln[3]); e4.payload.ops[0].after = { v: 'Reviewee and approved', f: null }; ln[3] = JSON.stringify(e4);
      var tampered = (await PW.embedFile(finalB, '_door_history.jsonl', PH.toBytes(ln))).bytes, vv = await SH.verify(ln);
      check('HS6', 'tamper-detected', 'the made tamper (a value of entry 4 edited by hand) is found by the engine at entry 4', !vv.ok && vv.brokenAt === 4, vv);
      await D.load(); await D.open(tampered); var ticks = await D.pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#tl .tl-t'), function (t) { return { step: Number(t.dataset.step), bad: /\bbad\b/.test(t.className) }; }); }), ts = await D.pg.evaluate(function () { return window.TimelineUI.state(); });
      check('HS6', 'listed', 'the broken history is still LISTED: 11 ticks', ticks.length === 11, ticks.length);
      check('HS6', 'marked-at-4', 'ticks 4..11 are marked not trusted and ticks 1..3 are not (the break is at entry 4); the strip reports mode "broken", brokenAt 4', ticks.every(function (t) { return t.bad === (t.step >= 4); }) && ts.mode === 'broken' && ts.brokenAt === 4, { bad: ticks.filter(function (t) { return t.bad; }).map(function (t) { return t.step; }), ts: { mode: ts.mode, at: ts.brokenAt } });
      var t2 = await D.tickY(2); await D.pg.mouse.click(t2.x, t2.y); await sleep(500); var v = await D.view();
      check('HS6', 'no-preview', 'clicking a tick of a broken history shows NO preview (no banner, no overlay) and says why in the status line', v.step === null && !v.banner && v.canvases.length === 0 && /does not verify/.test(await D.pg.$eval('#stat', function (e) { return e.textContent; })), v);
      // verified but not the pages': the last file's history on the ORIGINAL pages
      var mism = (await PW.embedFile(base, '_door_history.jsonl', PH.toBytes(lines))).bytes; await D.load(); await D.open(mism); var tm = await D.pg.evaluate(function () { return window.TimelineUI.state(); }), n = (await D.pg.evaluate(function () { return document.querySelectorAll('#tl .tl-t').length; }));
      check('HS6', 'mismatch', 'a history that verifies but does not match the pages: listed (11 ticks), mode "mismatch", and clicking a tick shows no preview', tm.mode === 'mismatch' && n === 11, { mode: tm.mode, n: n });
      var t3 = await D.tickY(3); await D.pg.mouse.click(t3.x, t3.y); await sleep(400); var vm = await D.view(); check('HS6', 'mismatch-no-preview', 'no banner and no overlay for a mismatching history', vm.step === null && vm.canvases.length === 0, vm);
      await D.load(); await D.open(base); var none = await D.pg.evaluate(function () { return { tl: !!document.getElementById('tl'), card: !!document.getElementById('tl-card'), banner: !!document.getElementById('tl-banner'), on: getComputedStyle(document.querySelector('aside')).paddingRight !== '8px' }; });
      check('HS6', 'no-history-no-chrome', 'a file with no history: no #tl, no card, no banner in the DOM, the panel keeps its normal padding (no empty chrome)', !none.tl && !none.card && !none.banner && !none.on, none);
    });
    // HS7 walls
    await guard('HS7', async function () {
      var wc = await flowWall(D, base), wf = wc[wc.length - 1].bytes, wl = (await linesOf(wf)).map(JSON.parse), WA = T.analyse(wl), turn = WA.infos.findIndex(function (I) { return !!I.wall; }) + 1;
      say('§HS-WALL-FLOW entries=' + wl.length + ' wallAt=' + turn + ' kinds=' + WA.infos.map(function (I) { return Object.keys(I.kinds).join('+') + (I.wall ? '!' : ''); }).join(','));
      check('HS7', 'wall-found', 'the picture TURN (a real click on Turn right) is entry ' + turn + ' and the analysis marks it as a wall: ' + (WA.infos[turn - 1] && WA.infos[turn - 1].wall), turn === 3 && /turned or flipped|resized or turned/.test(WA.infos[turn - 1].wall || ''), { turn: turn });
      await D.load(); await D.open(wf);
      var tick = await D.pg.evaluate(function (s) { var t = document.querySelector('#tl .tl-t[data-step="' + s + '"]'); return { np: /\bnp\b/.test(t.className), words: t.dataset.words }; }, turn);
      check('HS7', 'tick-says-so', 'the turn\'s tick is marked np and says "no preview for this kind"', tick.np && /no preview for this kind/.test(tick.words), tick);
      var blocked = [], shownOk = [];
      for (var k = 1; k < turn; k++) { await D.dragTo(k); var v = await D.view(); blocked.push({ k: k, ok: v.ok, step: v.step, canvases: v.canvases.length, none: v.none, restore: v.restore }); }
      check('HS7', 'blocked-steps', 'steps 1..' + (turn - 1) + ' (before the wall): the view says "cannot be undone here", draws NO canvas, Restore is disabled - never the nearest picture', blocked.every(function (b) { return b.ok === false && b.canvases === 0 && /cannot be shown: step 3 .*cannot be undone here/.test(b.none || '') && b.restore === false; }), blocked);
      for (var k2 = wl.length - 1; k2 >= turn; k2--) { await D.dragTo(k2); var v2 = await D.view(), pb = await D.previewBytes(), want = oracleFor(wc, k2), cmp = pb && want ? compare(pb, want.bytes, 3) : null; shownOk.push({ k: k2, ok: v2.ok, eq: !!cmp && cmp.text && cmp.worst <= TOL, worst: cmp && cmp.worst }); }
      check('HS7', 'steps-from-the-wall', 'steps ' + turn + '..' + (wl.length - 1) + ' (the wall entry\'s own step and later) are shown and equal the captured files', shownOk.length > 0 && shownOk.every(function (s) { return s.ok && s.eq; }), shownOk);
      await D.dragTo(wl.length);
    });
    // HS8 the first fill records the earlier value; an old file does not
    await guard('HS8', async function () {
      var fi = A.infos.findIndex(function (I) { return !!I.kinds.form; }), fill = hist[fi].payload.ops.filter(function (o) { return o.sheet === '_door_form'; }).map(function (o) { return o.cell + '=' + (o.after && o.after.v); });
      check('HS8', 'recorded', 'the first fill of "name" saved by this build records its earlier value: entry ' + (fi + 1) + ' holds _door_form C1 = "" as a JSON string (' + fill.join(' ') + ')', hist[fi].payload.ops.some(function (o) { return o.sheet === '_door_form' && /^C\d+$/.test(o.cell) && o.after && o.after.v === '""'; }), fill);
      var old = await oldStyle(base, false), nw = await oldStyle(base, true), AO = T.analyse(old.lines.map(JSON.parse)), AN = T.analyse(nw.lines.map(JSON.parse));
      check('HS8', 'old-is-a-wall', 'a file whose first fill lacks the earlier value (what the build before F4 saved): the analysis marks the entry a wall, step 0 cannot be shown', /value that was not kept/.test(AO.infos[0].wall || '') && !!AN.infos[0] && AN.infos[0].wall === null, { old: AO.infos[0].wall, nw: AN.infos[0].wall });
      var R2o = RR.read((await PO.open(pdfjs, base)).items, { page: 2 }), F2 = PW.figureEdits(R2o, 'C5', '2,530.40'), W2 = await PW.rewriteText(base, F2.edits, { substitute: true }), g0 = RR.toSnapshot(R2o), r1 = await SH.record([], null, { 'Report p2': g0.Report }, 'report-reader', '2026-12-02T10:00:00.000Z'), nx = JSON.parse(JSON.stringify({ 'Report p2': g0.Report })); F2.edits.forEach(function (e) { nx['Report p2'][e.cell] = { v: RR.parseNum(e.newText, R2o.style).v, f: nx['Report p2'][e.cell].f }; });
      var r2 = await SH.record([r1.entry], { 'Report p2': g0.Report }, nx, 'you', '2026-12-02T10:01:00.000Z'), AF = T.analyse([r1.entry, r2.entry]);
      check('HS8', 'old-figure-wall', 'a figure edit whose entry lacks the text the cell printed (a history made before the scrubber): marked a wall, "its earlier print cannot be put back exactly"; the first read before it is neutral', AF.infos[0].neutral && /earlier print cannot be put back exactly/.test(AF.infos[1].wall || ''), { w: AF.infos[1].wall });
      void W2;
      await D.load(); await D.open(old.head); var s0 = await D.tickY(0); await D.pg.mouse.click(s0.x, s0.y); await sleep(600); var v = await D.view();
      check('HS8', 'old-page', 'in the page: the old-style history\'s step 0 shows "cannot be undone here" and no canvas', v.ok === false && /cannot be undone here/.test(v.none || '') && v.canvases.length === 0, v);
      await D.load(); await D.open(nw.head); var s1 = await D.tickY(0); await D.pg.mouse.click(s1.x, s1.y); await D.settle(0); var v1 = await D.view(), pb = await D.previewBytes(), cmp = pb ? compare(pb, base, 3) : null;
      check('HS8', 'new-page', 'the same history WITH the recorded earlier value: step 0 is shown and equals the unfilled original (text and raster)', v1.ok === true && !!cmp && cmp.text && cmp.worst <= TOL, { v1: v1.ok, cmp: cmp });
    });
    // HS10 light
    await guard('HS10', async function () {
      var pages = await PO.open(pdfjs, base), R2 = RR.read(pages.items, { page: 2 }), g = RR.toSnapshot(R2); var res = [], heap0 = null;
      for (var N10 of [1000, 5000]) {
        var h = [], snap0 = { 'Report p2': g.Report }, r = await SH.record(h, null, snap0, 'report-reader', '2026-12-02T09:00:00.000Z'); h.push(r.entry); var ln = [r.line], prev = JSON.parse(JSON.stringify(snap0)), t0 = Date.now();
        for (var i = 2; i <= N10; i++) { var nx = JSON.parse(JSON.stringify(prev)); nx._door_text = { A1: { v: 'draft ' + i, f: null }, B1: { v: PH.originValue('Invoice'), f: null } }; var rr = await SH.record(h, prev, nx, 'you', '2026-12-02T09:' + String(Math.floor(i / 60) % 60).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0') + '.000Z'); h.push(rr.entry); ln.push(rr.line); prev = nx; }
        if (heap0 === null) { var one = (await PW.embedFile(base, '_door_history.jsonl', PH.toBytes(ln.slice(0, 1)))).bytes; await D.load(); await D.open(one); await sleep(900); heap0 = await D.heap(); }   // the same page with a ONE-entry history: the cost below is what N entries add
        var big = (await PW.embedFile(base, '_door_history.jsonl', PH.toBytes(ln))).bytes, made = Date.now() - t0, a0 = Date.now(), AA = T.analyse(h), an = Date.now() - a0;
        await D.load(); var n = D.logs.length, o = await D.open(big), bud = D.logs.slice(n).filter(function (x) { return /^§TL-BUDGET/.test(x); }).pop(), st = D.logs.slice(n).filter(function (x) { return /^§PDFHIST-STATE/.test(x); }).pop();
        var dom = await D.pg.evaluate(function () { var tr = document.querySelector('#tl .tl-track'); return { ticks: document.querySelectorAll('#tl .tl-t').length, nodes: document.querySelectorAll('#tl *').length, older: Number(tr.dataset.older), newer: Number(tr.dataset.newer), shown: Number(tr.dataset.shown), olderTxt: document.getElementById('tl-older').textContent, olderTitle: document.getElementById('tl-older').title, first: document.querySelector('#tl .tl-t').dataset.step, last: Array.prototype.slice.call(document.querySelectorAll('#tl .tl-t')).pop().dataset.step }; });
        check('HS10', 'dom-' + N10, N10 + ' entries: at most 80 ticks in the DOM (' + dom.ticks + '), at most 92 nodes in the strip (' + dom.nodes + '), the newest tick is step ' + N10, dom.ticks <= 80 && dom.nodes <= 92 && Number(dom.last) === N10, dom);
        check('HS10', 'older-' + N10, N10 + ' entries: the strip says exactly how many are older (' + (N10 - dom.shown) + ') in its button and its title', dom.older === N10 - dom.shown && dom.olderTxt.indexOf(String(dom.older)) >= 0 && dom.olderTitle.indexOf(String(dom.older)) === 0, dom);
        await sleep(900); var ms = /ms=(\d+)/.exec(bud || ''), heap = await D.heap(); res.push({ N: N10, nodeAnalyseMs: an, nodeMakeMs: made, openMs: Number((/ ms=(\d+)/.exec(o || '') || [])[1]), buildMs: ms && Number(ms[1]), heapMBAfterGc: heap, heapMBOneEntry: heap0, heapDeltaMB: Math.round((heap - heap0) * 10) / 10, domTicks: dom.ticks, domNodes: dom.nodes, file: big.length });
        await D.pg.click('#tl-older'); await sleep(200); var pg2 = await D.pg.evaluate(function () { var tr = document.querySelector('#tl .tl-track'); return { older: Number(tr.dataset.older), first: Number(document.querySelector('#tl .tl-t').dataset.step), last: Number(Array.prototype.slice.call(document.querySelectorAll('#tl .tl-t')).pop().dataset.step), ticks: document.querySelectorAll('#tl .tl-t').length }; });
        check('HS10', 'page-back-' + N10, 'clicking "older" shows the next older page of ticks (last step ' + pg2.last + ' = the first shown before ' + dom.first + ' minus one), still <= 80 ticks', pg2.ticks <= 80 && pg2.last === Number(dom.first) - 1 && pg2.older === dom.older - pg2.ticks, pg2);
        void st; void AA;
      }
      say('§HS-BUDGET ' + J(res)); out.budget = res;
      var small = await fs.promises.readFile(path.join(PDFD, 'timeline.js')), small2 = await fs.promises.readFile(path.join(PDFD, 'timeline_ui.js'));
      var gz = require('zlib').gzipSync(Buffer.concat([small, small2])).length; say('§HS-LOAD timeline.js=' + small.length + ' timeline_ui.js=' + small2.length + ' bytes, together ' + (small.length + small2.length) + ' raw / ' + gz + ' gzip (no new dependency; both in pdf/sw.js ASSETS)');
      check('HS10', 'files-small', 'the two new files together are under 80 KB raw (unminified, comments in) and under 24 KB gzipped', small.length + small2.length < 81920 && gz < 24576, { raw: small.length + small2.length, gz: gz });
    });
    var perr = D.errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§HS-PAGE-ERRORS count=' + perr.length + (perr.length ? ' first=' + J(perr[0]) : ''));
    if (D.brokenMutant()) say('§HS-MUTANT-BROKEN ' + D.brokenMutant());
  } finally { await D.close(); }
  return out;
}

// ── the engine half: no page, every step of the page-made files ──
async function engineHalf(out) {
  await guard('HS11', async function () {
    if (!out || !out.hist) return inconclusive('HS11', 'the page half made no files: nothing judged');
    if (!HAVE.poppler) return inconclusive('HS11', 'poppler is not installed');
    var hist = out.hist, finalB = out.caps[out.caps.length - 1].bytes, cache = new Map(), A = T.analyse(hist), ms = [], bad = [];
    for (var k = hist.length - 1; k >= 1; k--) {
      var r = await T.preview(finalB, hist, k, { cache: cache, analysis: A, pages: 3 }); if (!r.ok) { bad.push({ k: k, why: r.message }); continue; }
      ms.push(r.ms); var cmp = compare(r.bytes, oracleFor(out.caps, k).bytes, 3); if (!(cmp.text && cmp.worst <= TOL)) bad.push({ k: k, cmp: cmp });
    }
    check('HS11', 'all-steps', 'in node, with no page: every step 1..' + (hist.length - 1) + ' of the 11-entry history is produced from the last file and equals the captured one (text, raster within ' + TOL + ' px)', !bad.length && ms.length === hist.length - 1, bad);
    say('§HS-ENGINE-MS steps=' + ms.length + ' perStepMs=' + J(ms));
    // a step that was never captured as a file (the neutral first read) reads as the one before it
    check('HS11', 'neutral-read', 'entry 1 (the first read of page 2) is neutral: the step-1 file equals the original (no inverse written)', A.infos[0].neutral && A.infos[0].wall === null, A.infos[0].neutral);
    // refusals are named and carry no bytes
    var r0 = await T.preview(finalB, hist, 0, { analysis: A, pages: 3 }); check('HS11', 'range', 'there is no step 0 here (entry 1 changes nothing) and no step 12: both refused as "range", no bytes', !r0.ok && r0.why === 'range' && (await T.preview(finalB, hist, 99, { analysis: A })).why === 'range', r0);
    var dr = await T.dropLastContent(finalB, 1, function () { return false; }); check('HS11', 'drop-checked', 'dropLastContent refuses (not-the-added-text) when the stream it would take off is not the one the entry names', !dr.ok && dr.reason === 'not-the-added-text', dr);
    var pix = A.infos.findIndex(function (I) { return !!I.kinds.pic; }), tam = hist.map(function (e) { return JSON.parse(JSON.stringify(e)); }); tam[pix].payload.ops.filter(function (o) { return o.sheet === '_door_pic'; }).forEach(function (o) { if (o.after) o.after.v = 'box 380,104,508,200; crop none; image 11'; });
    var rt = await T.preview(finalB, tam, pix + 1, { analysis: T.analyse(tam), pages: 3 }); check('HS11', 'readback-refuses', 'a history that claims a picture stood somewhere else than where the file has it: the preview is REFUSED by the read-back (R7), no bytes', !rt.ok && rt.why === 'refused', rt.message);
    var tamO = T.analyse(tam); void tamO;
  });
}

(async function main() {
  say('§HS-SITE poppler=' + HAVE.poppler + ' pdfminer=' + HAVE.miner + ' puppeteer=' + !!puppeteer + (MUTANT ? ' mutant=' + MUTANT : ''));
  var base = await FX.invoice(); say('§HS-FIXTURE invoice bytes=' + base.length + ' sha=' + sha(base).slice(0, 12));
  var out = null; try { out = await pageHalf(base); } catch (e) { say('§HS-PAGE-CRASH ' + String(e && e.stack || e).slice(0, 700)); ORDER.forEach(function (c) { if (on(c) && c !== 'HS11') check(c, 'crash', 'the page half runs', false, String(e && e.message || e)); }); }
  await engineHalf(out);
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!on(cs)) return; if (!CASES[cs]) { if (MUTANT) return; inconclusive(cs, 'nothing was judged'); } var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§HS-SHIPPED-LOG node-side tags=' + J(tags));
  var killed = 0, total = 0, crashed = 0;
  if (process.env.HS_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var m = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { HS_MUTANT: name, HS_MUTANTS: '', HS_ONLY: m.kills + (m.kills === 'HS2' ? ',HS4' : '') }), encoding: 'utf8', maxBuffer: 1 << 27, timeout: 1500000 });
      var o2 = ch.stdout || '', line = o2.split('\n').filter(function (l) { return l.indexOf('§' + m.kills + ' ') === 0; })[0] || '', cl = o2.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); }), crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), br2 = /§HS-MUTANT-BROKEN/.test(o2);
      var k = / verdict=FAIL/.test(line) && !crash && !br2; if (k) killed++; if (crash) crashed++;
      say('§HS-MUTANT name=' + name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : (crash ? 'CRASHED (not a kill)' : br2 ? 'BROKEN (marker missing)' : 'SURVIVED')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') + ' child="' + line.trim().slice(0, 120) + '"');
    }
    say('§HS-MUTANTS killed=' + killed + '/' + total + (crashed ? ' crashed=' + crashed : ''));
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§HS-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§HS-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
