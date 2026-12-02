#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-EXPLAIN (bim-compiler prompts/PDF_EDITING_BASICS.md F2b: "Explain this figure"). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the page finds the arithmetic of a page (sums, quantity x price, a total below a subtotal, a continued table's subtotal) and shows only a tick or a gap. Does the explanation of a figure say HOW the
//   page produces it, with the right rows, the right numbers and the right verdict, with NOTHING said about a figure no relation produces, and with the contributing figures boxed where they really are?
// Independent half (pdf/tests/explain_indep.js): every number is read by poppler (`pdftotext -bbox`) at the figure's box and added / multiplied by BigInt in the witness; the page's own reader only says WHERE a figure is.
// Cases (verdict `§EX-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§EX-VERDICT`):
//   EX1 MADE FILES      the made 3-page invoice, the made 3-page ledger, the tax invoice and every file of pdf/corpus: every explanation's terms, result, difference and verdict equal the independent recomputation  -> "an explanation that does not recompute"
//   EX2 RELATIONS       the sample invoice and a made invoice with tax: the line amount = Qty x Price (2 x 61.75), the subtotal = sum of rows 8 to 9, the total, subtotal + tax - each in the page's words with its numbers        -> "relations found but never shown"
//   EX3 NO RELATION     every figure no check claims: exactly "No relation on this page produces this figure." and nothing else; the explained set = the set the checks claim (listed here from R.checks)                       -> "an explanation invented for an unexplained figure"
//   EX4 A WRONG TOTAL   a total rewritten (+1.00) outside the page: "does not add up", the difference 1.00 = the independent one; nothing is repaired                                                                  -> "a failing total reported as fine"
//   EX5 ACROSS PAGES    the 3-page invoice with marks: the subtotal on page 3 lists the amount cells of pages 1, 2 and 3 (6 lines) and its sum equals poppler's; a continuation page's line amount = Qty x Price; a wrong subtotal fails -> "a continued table explained as one page"
//   EX6 THE PAGE        the real page: a click on a total / a figure with no relation / a cross-page subtotal: the panel's DOM = the explanation; the highlight boxes = the live reader boxes (in % of the page), on every page involved; Escape clears
//                                                                                                                                                                                  -> "works in node, not in the page" / "highlight not at the live boxes"
// Command: node pdf/tests/witness_explain.js   (EX_MUTANTS=1 adds the mutant sweep)   VACUOUS (INCONCLUSIVE) when puppeteer / poppler are missing.
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ex_'));
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var MUTANT = process.env.EX_MUTANT || '';
var MUTANTS = {
  'wrong-row-included': { kills: 'EX1', file: 'pdf/explain.js', from: '/*MUT-ROWIN*/', to: 'cs = cs.concat([cell]);' },
  'off-by-one-row': { kills: 'EX1', file: 'pdf/explain.js', from: '/*MUT-ROWIN*/', to: 'cs = cs.slice(1);' },
  'explanation-for-unexplained': { kills: 'EX3', file: 'pdf/explain.js', from: '/*MUT-INVENT*/', to: "if (!o.ok && R.sheet[cell] && R.sheet[cell].t === 'n') { o = { ok: true, source: 'page', kind: 'SUM', cell: cell, page: page, printed: R.sheet[cell].text, computed: R.sheet[cell].text, holds: true, diff: '0', head: '= the total of the rows above', terms: [], lines: ['x', 'It adds up.'] }; }" },
  'highlight-stale-boxes': { kills: 'EX6', file: 'pdf/explain_ui.js', from: 'w.page /*MUT-STALEBOX*/', to: '1' },
  'failing-total-holds': { kills: 'EX4', file: 'pdf/explain.js', from: '/*MUT-HOLDS*/', to: 'holds = true;' },
  'marks-pages-dropped': { kills: 'EX5', file: 'pdf/explain.js', from: '/*MUT-PAGES*/', to: 'if (a.page !== page) continue;' }
};
function loadExplain() {   // a mutant of the engine file is written to a temp folder and required from there (the tree is never touched)
  var m = MUTANTS[MUTANT]; if (!m || m.file !== 'pdf/explain.js') return require(path.join(PDFD, 'explain.js'));
  var t = fs.readFileSync(path.join(PDFD, 'explain.js'), 'utf8'); if (t.indexOf(m.from) < 0) say('§EX-MUTANT-BROKEN marker not found: ' + m.from);
  var f = path.join(TMP, 'explain_mut.js'); fs.writeFileSync(f, t.replace(m.from, m.to)); return require(f);
}
var CAP = []; console.log = function (s) { CAP.push(String(s)); };
var CASES = {}, ORDER = ['EX1', 'EX2', 'EX3', 'EX4', 'EX5', 'EX6'], J = JSON.stringify;
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function say(s) { process.stdout.write(s + '\n'); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §EX-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 500))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §EX-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }, v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§EX-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null };

var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), EL = require(path.join(PDFD, 'edit_layer.js')), PW = require(path.join(PDFD, 'pdf_write.js')), DM = require(path.join(PDFD, 'door_marks.js')), SD = require(path.join(ROOT, 'erp/sheet_door.js')),
  IND = require('./explain_indep.js'), EX = loadExplain(), FX = require('./pages_fixture.js'), MK = require(path.join(PDFD, 'corpus/make_multipage_invoice.js')), SI = require(path.join(PDFD, 'corpus/make_sample_invoice.js'));
var DEPS = { RR: RR, cellsOf: EL.cellsOf, DM: DM, SD: SD };

// a made invoice WITH TAX (Subtotal, Tax, Total), drawn by the repo's own writer: the shape "total = subtotal + tax"
function taxInvoice() {
  var PDFDocument = require(path.join(ROOT, 'common', 'pdfwriter', 'pdfkit.standalone.js'));
  return new Promise(function (resolve, reject) {
    var chunks = [], doc = new PDFDocument({ size: [595, 842], margin: 0, compress: false, autoFirstPage: true, info: { Title: 'Tax invoice', Creator: 'pdf/tests/witness_explain.js', Producer: 'PDFKit', CreationDate: new Date(0), ModDate: new Date(0) } });
    doc.on('data', function (c) { chunks.push(c); }); doc.on('error', reject); doc.on('end', function () { resolve(new Uint8Array(Buffer.concat(chunks))); });
    doc.registerFont('r', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Regular.ttf'))); doc.registerFont('b', fs.readFileSync(path.join(ROOT, 'common', 'pdfwriter', 'fonts', 'LiberationSans-Bold.ttf')));
    var put = function (t, x, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(11).text(t, x, y, { lineBreak: false }); }, right = function (t, xr, y, bold) { doc.font(bold ? 'b' : 'r').fontSize(11); put(t, xr - doc.widthOfString(t), y, bold); };
    var y = 90; put('Item', 60, y, true); put('Description', 130, y, true); right('Qty', 330, y, true); right('Price', 410, y, true); right('Amount', 500, y, true);
    [['Oak', 'Oak tree, 2m', '2', '61.75', '123.50'], ['Elm', 'Elm tree', '3', '10.00', '30.00'], ['Ash', 'Ash tree, 3m', '1', '85.00', '85.00'], ['Fir', 'Fir tree', '4', '12.50', '50.00']].forEach(function (l) { y += 18; put(l[0], 60, y); put(l[1], 130, y); right(l[2], 330, y); right(l[3], 410, y); right(l[4], 500, y); });
    y += 36; put('Subtotal', 330, y, true); right('288.50', 500, y); y += 18; put('Tax 6%', 330, y); right('17.31', 500, y); y += 18; put('Total', 330, y, true); right('305.81', 500, y);
    doc.end();
  });
}
// ── a document: its bytes, poppler's file, the reader's result of each page (memoized, quiet) ──
async function docOf(bytes) {
  var d = await PO.open(pdfjs, bytes), file = tmpFile(bytes), memo = {}, memoT = {}, wmemo = {};
  var D = { bytes: bytes, file: file, doc: d, pages: d.pages, R: function (p) { return memo[p] || (memo[p] = RR.read(d.items, { page: p })); }, RT: function (p) { return p >= 1 && p <= d.pages ? (memoT[p] || (memoT[p] = RR.read(d.items, { page: p, textCells: true }))) : null; }, W: function (p) { return wmemo[p] || (wmemo[p] = IND.words(file, p)); } };
  D.val = function (R) { return function (page, cell) { var m = R(page) && R(page).map[cell]; if (!m) return null; var t = IND.figureAt(D.W(page), m.box); return t == null ? null : IND.parseFig(t, R(page).style); }; };
  return D;
}
// every numeric figure of the first `max` pages: explained (and recomputed independently) or "no relation"
function judgeDoc(D, max, opts) {
  var out = { figures: 0, explained: 0, none: 0, kinds: {}, fail: [], pages: Math.min(D.pages, max || 6) };
  for (var p = 1; p <= out.pages; p++) {
    var R = D.R(p), cl = IND.claimed(R), got = {}, numeric = Object.keys(R.sheet).filter(function (a) { return R.sheet[a].t === 'n'; });
    numeric.forEach(function (a) {
      out.figures++; var o = EX.explain(DEPS, R, p, a, opts);
      if (o.ok) {
        out.explained++; out.kinds[o.kind] = (out.kinds[o.kind] || 0) + 1; if (o.source === 'page') got[a] = 1;
        var v = IND.verify(o, R.style, D.val(D.R)); if (!v.ok) out.fail.push('p' + p + ' ' + a + ' ' + o.kind + ': ' + v.why.join('; '));
      } else {
        out.none++; if (o.words !== EX.NONE || o.terms) out.fail.push('p' + p + ' ' + a + ': a figure with no relation says more than the one sentence');
      }
    });
    var want = Object.keys(cl).filter(function (a) { return R.sheet[a] && R.sheet[a].t === 'n'; }).sort(), have = Object.keys(got).sort();
    if (J(want) !== J(have)) out.fail.push('p' + p + ': explained set ' + have.join(',') + ' != claimed set ' + want.join(','));
  }
  return out;
}

// ── the node half ──
async function engineHalf(F) {
  var docs = {};
  await guard('EX1', async function () {
    if (!HAVE.poppler) return inconclusive('EX1', 'poppler is not installed: no independent reader');
    var list = [['invoice3', F.mpi], ['ledger3', F.ledger], ['taxinvoice', F.tax], ['invoice-comma', F.comma]].concat(fs.readdirSync(path.join(PDFD, 'corpus')).filter(function (f) { return /\.pdf$/.test(f); }).map(function (f) { return ['corpus/' + f, new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus', f)))]; })), tot = { figures: 0, explained: 0, none: 0 }, kinds = {};
    for (var it of list) {
      var D = docs[it[0]] = await docOf(it[1]), r = judgeDoc(D, 6); tot.figures += r.figures; tot.explained += r.explained; tot.none += r.none; Object.keys(r.kinds).forEach(function (k) { kinds[k] = (kinds[k] || 0) + r.kinds[k]; });
      check('EX1', it[0], it[0] + ': ' + r.figures + ' figures, ' + r.explained + ' explained, ' + r.none + ' no relation; every explanation recomputes equal from poppler\'s numbers (terms, result, difference, verdict) and none is explained beyond the checks\' claims', r.fail.length === 0 && r.figures === r.explained + r.none, r.fail.slice(0, 4));
    }
    check('EX1', 'something-judged', 'the files hold figures AND explanations (not a vacuous pass): figures ' + tot.figures + ', explained ' + tot.explained, tot.figures > 50 && tot.explained > 20, tot);
    say('§EX-COUNTS made files=' + list.length + ' figures=' + tot.figures + ' explained=' + tot.explained + ' noRelation=' + tot.none + ' kinds=' + J(kinds));
  });
  await guard('EX2', async function () {
    if (!HAVE.poppler) return inconclusive('EX2', 'poppler is not installed');
    var D = docs['corpus/sample_invoice.pdf'] || await docOf(new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus/sample_invoice.pdf')))), R = D.R(1), x = function (a) { return EX.explain(DEPS, R, 1, a); };
    var e8 = x('E8'), e11 = x('E11'), e12 = x('E12'), c8 = x('C8');
    check('EX2', 'line', 'E8 (123.50): kind PROD, "= Qty x Price on this row (2 x 61.75)", the two factors listed, "It adds up."', e8.ok && e8.kind === 'PROD' && e8.head === '= Qty x Price on this row (2 x 61.75)' && e8.terms.map(function (t) { return t.text; }).join() === '2,61.75' && /It adds up\.$/.test(e8.lines[e8.lines.length - 1]), e8);
    check('EX2', 'subtotal', 'E11 (153.50): kind SUM, "= sum of rows 8 to 9 of Amount (2 figures)", the rows 123.50 and 30.00 listed', e11.ok && e11.kind === 'SUM' && e11.head === '= sum of rows 8 to 9 of Amount (2 figures)' && e11.terms.map(function (t) { return t.text; }).join() === '123.50,30.00', e11);
    check('EX2', 'total', 'E12 (153.50): kind TOTAL, = Subtotal (row 11), adds up', e12.ok && e12.kind === 'TOTAL' && e12.terms.length === 1 && e12.terms[0].label === 'Subtotal' && e12.holds === true, e12);
    check('EX2', 'factor-has-none', 'C8 (the quantity 2) is a factor, produced by no relation: said so', !c8.ok && c8.none === true, c8);
    var T = docs.taxinvoice || await docOf(F.tax), RT = T.R(1), s = EX.explain(DEPS, RT, 1, Object.keys(RT.sheet).filter(function (a) { return RT.sheet[a].text === '305.81'; })[0]);
    check('EX2', 'subtotal-plus-tax', 'the Total (305.81) of the made tax invoice: kind TOTAL, "= Subtotal + Tax 6% ...", two terms 288.50 + 17.31, adds up, and the terms recompute by poppler', s.ok && s.kind === 'TOTAL' && /^305\.81 \(\w+\) = Subtotal \+ Tax 6%/.test(s.lines[0]) && s.terms.map(function (t) { return t.text; }).join() === '288.50,17.31' && s.holds === true && IND.verify(s, RT.style, T.val(T.R)).ok, s);
    var C = docs['invoice-comma'] || await docOf(F.comma), RC = C.R(1), cc = RC.checks.filter(function (k) { return k.kind === 'SUM'; })[0], ec = cc ? EX.explain(DEPS, RC, 1, cc.cell) : null;
    check('EX2', 'comma-style', 'a page that prints figures like 1.234,56 (style ' + RC.style + '): the worked-out result and the difference use the page\'s decimal comma, and recompute by poppler', !!ec && ec.ok && RC.style === 'comma' && /Worked out: \d+,\d\d\./.test(ec.lines[ec.lines.length - 1]) && IND.verify(ec, RC.style, C.val(C.R)).ok, ec && ec.lines);
    say('§EX-LINES E8: ' + e8.lines.join(' | ')); say('§EX-LINES E11: ' + e11.lines.join(' | ')); say('§EX-LINES TOTAL+TAX: ' + (s.lines || []).join(' | '));
  });
  await guard('EX3', async function () {
    // the oracle is IND.claimed(R) (listed from R.checks in explain_indep.js): judged for every page of every made file inside EX1's judgeDoc (explained set == claimed set). Here: the shape of a no-relation answer, on figures that exist.
    var D = docs['corpus/sample_invoice.pdf'], R = D && D.R(1); if (!R) return inconclusive('EX3', 'EX1 made no document');
    var cl = IND.claimed(R), none = Object.keys(R.sheet).filter(function (a) { return R.sheet[a].t === 'n' && !cl[a]; });
    check('EX3', 'there-are-some', 'the sample invoice holds figures no check claims (' + none.join(',') + '): the quantities and prices', none.length >= 4, none);
    none.forEach(function (a) { var o = EX.explain(DEPS, R, 1, a); check('EX3', 'none-' + a, a + ' (' + R.sheet[a].text + '): exactly "' + EX.NONE + '", no terms, no formula', o.ok === false && o.none === true && o.words === EX.NONE && !o.terms && !o.lines, o); });
    var judged = 0, bad = []; Object.keys(docs).forEach(function (k) { var d = docs[k]; for (var p = 1; p <= Math.min(d.pages, 6); p++) { var r = d.R(p), c = IND.claimed(r); Object.keys(r.sheet).forEach(function (a) { if (r.sheet[a].t !== 'n' || c[a]) return; judged++; var o = EX.explain(DEPS, r, p, a); if (o.ok) bad.push(k + ' p' + p + ' ' + a); }); } });
    check('EX3', 'no-invention', 'across all ' + Object.keys(docs).length + ' made files, ' + judged + ' figures no check claims: not one is explained', judged > 30 && bad.length === 0, bad.slice(0, 5));
    say('§EX-NONE unclaimedFigures=' + judged + ' explainedAnyway=' + bad.length);
  });
  await guard('EX4', async function () {
    if (!HAVE.poppler) return inconclusive('EX4', 'poppler is not installed');
    var b = new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus/trial_balance_th.pdf'))), d = await PO.open(pdfjs, b), R = RR.read(d.items, { page: 1 }), c = R.checks.filter(function (k) { return k.kind === 'SUM' && k.ok; })[0], runs = await PW.listRuns(b, 1), T = EL.targets(runs, R, [], null, d.items[0]), t = T.list.filter(function (x) { return x.cell === c.cell && !x.lock; })[0];
    check('EX4', 'target', 'the trial balance\'s total ' + c.cell + ' (' + R.sheet[c.cell].text + ') is a writable cell', !!t, c.cell); if (!t) return;
    var W = await PW.rewriteText(b, [{ cell: c.cell, page: 1, box: t.box, oldText: R.sheet[c.cell].text, newText: '1.00', align: PW.alignOf(R, c.cell) }], { substitute: true }); check('EX4', 'rewritten', 'the total was rewritten to 1.00 outside the page (a total that is not its rows\' sum)', W.ok, W.refused); if (!W.ok) return;
    var D2 = await docOf(W.bytes), R2 = D2.R(1), o = EX.explain(DEPS, R2, 1, c.cell), v = o.ok ? IND.verify(o, R2.style, D2.val(D2.R)) : { ok: false, why: ['no explanation'] };
    check('EX4', 'says-fails', c.cell + ': explained as SUM, holds=false, the last line says "It does not add up: the difference is 1.00."', o.ok && o.kind === 'SUM' && o.holds === false && /It does not add up: the difference is 1\.00\.$/.test(o.lines[o.lines.length - 1]), o.ok ? o.lines.slice(-1) : o);
    check('EX4', 'independent', 'poppler\'s numbers agree: the rows sum to 0.00 (independent), the page prints 1.00, the difference is 1.00, the verdict "fails"', v.ok, v.why);
    check('EX4', 'not-repaired', 'nothing is repaired: the printed figure is still 1.00 and the explanation keeps it', o.printed === '1.00', o.printed);
    say('§EX-LINES WRONG-TOTAL: ' + (o.lines || []).slice(0, 1).concat((o.lines || []).slice(-1)).join(' | '));
  });
  await guard('EX5', async function () {
    if (!HAVE.poppler) return inconclusive('EX5', 'poppler is not installed');
    var out = await marksOf(F.mpi, '356.00'), D = docs.invoice3 || await docOf(F.mpi), rd = function (p) { return D.RT(p); }, tpl = out.tpl;
    if (!tpl) return check('EX5', 'marked', 'the marks of the 3-page invoice were made (as a person presses them)', false, out.problems);
    var sub = tpl.header.subtotal, q = DM.qual(sub), M = { tpl: tpl, rd: rd }, o = EX.explain(DEPS, D.RT(q.page), q.page, q.cell, { marks: M });
    check('EX5', 'subtotal-listed', 'the subtotal ' + sub + ': kind SUBTOTAL, 6 lines on pages 1, 2, 3', o.ok && o.kind === 'SUBTOTAL' && o.terms.length === 6 && J(o.terms.map(function (t) { return t.page; })) === J([1, 1, 2, 2, 3, 3]), o.ok ? o.terms.map(function (t) { return t.page + '!' + t.cell; }) : o);
    var v = o.ok ? IND.verify(o, D.RT(q.page).style, D.val(D.RT)) : { ok: false, why: ['none'] };
    check('EX5', 'recompute', 'the six amounts poppler reads add to the subtotal poppler reads (356.00): the explanation recomputes equal', v.ok && o.holds === true && o.printed === '356.00', v.why);
    var p2 = Object.keys(D.RT(2).sheet).filter(function (a) { return a[0] === tpl.lines.more[0].cols.amount && D.RT(2).sheet[a].t === 'n'; })[0], l2 = EX.explain(DEPS, D.RT(2), 2, p2, { marks: M }), v2 = l2.ok ? IND.verify(l2, D.RT(2).style, D.val(D.RT)) : { ok: false, why: ['none'] };
    check('EX5', 'continuation-line', 'a line amount on page 2 (' + p2 + ', no total on that page): kind LINE (= Qty x Price on this row), recomputed by poppler', l2.ok && (l2.kind === 'LINE' || l2.kind === 'PROD') && v2.ok, l2.ok ? l2.head : l2);
    var outW = await marksOf(await MK.make({ split: [2, 2, 2], subtotal: '366.00' }), '366.00'), DW = await docOf(await MK.make({ split: [2, 2, 2], subtotal: '366.00' })), qq = DM.qual(outW.tpl.header.subtotal), ow = EX.explain(DEPS, DW.RT(qq.page), qq.page, qq.cell, { marks: { tpl: outW.tpl, rd: function (p) { return DW.RT(p); } } }), vw = ow.ok ? IND.verify(ow, DW.RT(qq.page).style, DW.val(DW.RT)) : { ok: false, why: ['none'] };
    check('EX5', 'wrong-subtotal', 'a subtotal printed 366.00 over lines that add to 356.00: holds=false, the difference 10.00 equals the independent one, said "does not add up"', ow.ok && ow.holds === false && vw.ok && /does not add up: the difference is 10\.00/.test(ow.lines[ow.lines.length - 1]), ow.ok ? ow.lines.slice(-1) : ow);
    say('§EX-LINES SUBTOTAL: ' + (o.lines || []).join(' | ')); say('§EX-LINES LINE-p2: ' + (l2.lines || []).join(' | '));
  });
}
// the marks a person presses on a made invoice (the helper of witness_marks_pages.js): partner / number / date on page 1, the lines, the table found again on each later page by position, the totals on the last page
var BASE = { kind: 'customer', sheet: 'Report', header: { partner: 'B3', docno: 'B4', date: 'B5' }, cols: { product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' }, dateFormat: 'dd/MM/yyyy' };
async function marksOf(bytes, sum) {
  var D = await docOf(bytes), n = D.pages, rd = function (p) { return D.RT(p); }, ADDR = function (R, text) { return Object.keys(R.sheet).filter(function (a) { return R.sheet[a].text === text; }).sort(function (x, y) { return DM.split(x).row - DM.split(y).row; }); }, QA = function (p, a) { return p === 1 ? a : 'p' + p + '!' + a; };
  var R1 = rd(1), RL = rd(n), sums = ADDR(RL, sum), hdr = { partner: ADDR(R1, 'C&W')[0], docno: ADDR(R1, 'INV-2026-0099')[0], date: ADDR(R1, '20/11/2026')[0] }; if (sums[0]) hdr.subtotal = QA(n, sums[0]); if (sums[1]) hdr.grandtotal = QA(n, sums[1]);
  var base = Object.assign({}, BASE, { header: hdr }), t0 = DM.template(base, rd), more = [], problems = t0.problems.slice();
  for (var p = 2; p <= n; p++) { var cb = DM.continueBlock(t0.tpl, rd(1), p, rd(p)); problems = problems.concat(cb.problems); more.push(cb.block); }
  var T = DM.template(Object.assign({}, base, { more: more }), rd); return { tpl: T.ok && !problems.length ? T.tpl : null, problems: problems.concat(T.problems) };
}

// ── the page half (headless Chromium on the real pdf/index.html) ──
function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = MUTANTS[MUTANT];
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); }
      if (mut && path.relative(ROOT, p) === mut.file) { var t = b.toString('utf8'); if (t.indexOf(mut.from) < 0) say('§EX-MUTANT-BROKEN marker not found: ' + mut.from); b = Buffer.from(t.replace(mut.from, mut.to), 'utf8'); }
      s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
async function pageHalf(F) {
  if (!puppeteer) return inconclusive('EX6', 'puppeteer is not installed: the page was not driven');
  var srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html';
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'] });
  var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); });
  var waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  var waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  var open = async function (bytes, marks) { var f = tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await waitLog(/^§EDSHEET-LAYER page=1/, n, 30000); if (marks) await waitLog(/^§PDFMARKS-OPEN found=true/, n, 30000); await sleep(400); return l; };
  var scrollTo = async function (p) { var n = logs.length; await pg.evaluate(function (q) { document.querySelector('.pg[data-p="' + q + '"]').scrollIntoView({ block: 'start' }); }, p); await waitFor(function (q) { var S = window.PdfPage.state; return S.layer && S.layer.page === q; }, 10000, p); await sleep(300); };
  var clickCell = async function (page, cell) {   // a real single click on the layer's target of that cell
    var sel = await pg.evaluate(function (q, a) { var S = window.PdfPage.state; if (!S.layer || S.layer.page !== q) return null; var t = S.layer.targets.list.filter(function (x) { return x.cell === a; })[0]; return t ? '.el-layer[data-page="' + q + '"] .el-t[data-id="' + t.id + '"]' : null; }, page, cell);
    if (!sel) return null; await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(200); var c = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    var n = logs.length; await pg.mouse.click(c.x, c.y); var l = await waitLog(/^§EXPLAIN-PANEL /, n, 8000); await sleep(100); return l;
  };
  var panelDom = function () { return pg.evaluate(function () { var P = document.getElementById('ex-panel'); if (!P || P.hidden) return null; return { kind: P.dataset.kind, cell: P.dataset.cell, page: Number(P.dataset.page), holds: P.dataset.holds, eq: (P.querySelector('.ex-eq') || {}).textContent || null, rows: Array.prototype.map.call(P.querySelectorAll('tr'), function (r) { return [r.dataset.page, r.dataset.cell, r.querySelector('.v').textContent]; }), res: (P.querySelector('.ex-res') || {}).textContent || null, none: (P.querySelector('.ex-none') || {}).textContent || null, text: P.innerText }; }); };
  var boxesDom = function () { return pg.evaluate(function () { var S = window.PdfPage.state; return Array.prototype.map.call(document.querySelectorAll('.ex-hl'), function (e) { var p = Number(e.parentNode.dataset.p), sz = S.info.sizes[p - 1]; return { page: p, cell: e.dataset.cell, box: e.dataset.box, self: e.classList.contains('self'), left: parseFloat(e.style.left), top: parseFloat(e.style.top), W: sz[0], H: sz[1], w: parseFloat(e.style.width), h: parseFloat(e.style.height) }; }); }); };
  try {
    await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
    await guard('EX6', async function () {
      // A: a total on page 2 of the ledger
      await open(F.ledger); await scrollTo(2);
      var cell = await pg.evaluate(function () { var c = window.PdfPage.state.layer.R.checks.filter(function (k) { return k.kind === 'SUM'; })[0]; return c ? c.cell : null; }); check('EX6', 'a-total-cell', 'page 2 of the ledger has a total (' + cell + ')', !!cell, cell); if (!cell) return;
      var D = await docOf(F.ledger), want = EX.explain(DEPS, D.R(2), 2, cell), l = await clickCell(2, cell), P = await panelDom(), B = await boxesDom();
      check('EX6', 'a-panel-opens', 'a click on the total opens the panel (§EXPLAIN-PANEL logged, data-kind SUM, page 2)', !!l && !!P && P.kind === 'SUM' && P.page === 2 && P.cell === cell, { l: l, P: P && { kind: P.kind, page: P.page } });
      if (!P) return;
      check('EX6', 'a-panel-is-the-explanation', 'the panel\'s heading line, each row\'s page / cell / value and the result line are the node explanation\'s own (' + want.terms.length + ' rows)', P.eq === want.lines[0] && J(P.rows) === J(want.terms.map(function (t) { return [String(t.page), t.cell, t.text]; })) && P.res === want.lines[want.lines.length - 1] && P.holds === 'true', { eq: P.eq, want: want.lines[0], rows: P.rows.length, res: P.res });
      var live = await pg.evaluate(function () { var R = window.PdfPage.state.layer.R, o = {}; Object.keys(R.map).forEach(function (a) { o[a] = R.map[a].box.join(','); }); return o; });
      var cells = want.terms.map(function (t) { return t.cell; }).concat([cell]).sort();
      check('EX6', 'a-boxes-count', 'one box per contributing figure and one for the total (' + cells.length + '), all on page 2', B.length === cells.length && B.every(function (b) { return b.page === 2; }) && J(B.map(function (b) { return b.cell; }).sort()) === J(cells), B.map(function (b) { return b.page + b.cell; }));
      check('EX6', 'a-boxes-are-live', 'every box\'s data-box equals the LIVE reader box (S.layer.R.map[cell].box) AND its CSS left / top / width / height are that box in % of page 2\'s size', B.every(function (b) { var bx = live[b.cell].split(',').map(Number), near = function (x, y) { return Math.abs(x - y) < 1e-4; }; return b.box === live[b.cell] && near(b.left, bx[0] / b.W * 100) && near(b.top, bx[1] / b.H * 100) && near(b.w, (bx[2] - bx[0]) / b.W * 100) && near(b.h, (bx[3] - bx[1]) / b.H * 100); }), B.slice(0, 2));
      var nx = logs.length; await pg.keyboard.press('Escape'); await sleep(200); var P2 = await panelDom(), B2 = await boxesDom();
      check('EX6', 'a-escape', 'Escape closes the panel and removes every box', P2 === null && B2.length === 0, { P2: !!P2, boxes: B2.length });
      // B: a figure no relation produces (the quantity of the sample invoice)
      await open(new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus/sample_invoice.pdf')))); var DS = await docOf(new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus/sample_invoice.pdf'))));
      var l2 = await clickCell(1, 'C8'), P3 = await panelDom(), B3 = await boxesDom();
      check('EX6', 'b-none', 'a click on C8 (the quantity 2): the panel says exactly "' + EX.NONE + '" (page 1, C8), no rows, no formula, no box', !!l2 && !!P3 && P3.kind === 'none' && P3.none === EX.NONE + ' (page 1, C8)' && P3.rows.length === 0 && !P3.eq && B3.length === 0, { P3: P3 && { kind: P3.kind, none: P3.none, rows: P3.rows.length }, boxes: B3.length });
      var l3 = await clickCell(1, 'E8'), P4 = await panelDom(), B4 = await boxesDom(), w8 = EX.explain(DEPS, DS.R(1), 1, 'E8');
      check('EX6', 'b-product', 'a click on E8 (123.50): "' + w8.head + '", its two factors boxed (3 boxes with its own)', !!P4 && P4.kind === 'PROD' && P4.eq === w8.lines[0] && B4.length === 3, { P4: P4 && P4.eq, boxes: B4.length });
      // C: a table across pages, marks in the file
      var mk = await marksOf(F.mpi, '356.00'); if (!mk.tpl) return check('EX6', 'c-marks', 'the marks of the 3-page invoice were made', false, mk.problems);
      var withMarks = (await PW.embedFile(F.mpi, DM.NAME, new TextEncoder().encode(DM.text(mk.tpl)))).bytes, DI = await docOf(F.mpi);
      await open(withMarks, true); await scrollTo(3); var q = DM.qual(mk.tpl.header.subtotal), Mn = { tpl: mk.tpl, rd: function (p) { return DI.RT(p); } }, ws = EX.explain(DEPS, DI.RT(q.page), q.page, q.cell, { marks: Mn });
      var l4 = await clickCell(3, q.cell), P5 = await panelDom(), B5 = await boxesDom();
      check('EX6', 'c-panel', 'the subtotal on page 3 opens SUBTOTAL with the same heading and the six lines the node explanation lists (page by page)', !!l4 && !!P5 && P5.kind === 'SUBTOTAL' && P5.eq === ws.lines[0] && J(P5.rows) === J(ws.terms.map(function (t) { return [String(t.page), t.cell, t.text]; })), { kind: P5 && P5.kind, eq: P5 && P5.eq, want: ws.lines[0] });
      var byPage = {}; B5.forEach(function (b) { byPage[b.page] = (byPage[b.page] || 0) + 1; });
      var liveBoxes = function (b) { return DI.RT(b.page).map[b.cell].box.join(','); };
      check('EX6', 'c-boxes-on-three-pages', 'the boxes are on pages 1, 2 and 3 (2, 2 and 3 boxes: its lines, and the subtotal itself on page 3), each equal to that page\'s reader box', J(byPage) === J({ 1: 2, 2: 2, 3: 3 }) && B5.every(function (b) { return b.box === liveBoxes(b); }), { byPage: byPage });
      await pg.keyboard.press('Escape'); await sleep(200); check('EX6', 'c-escape', 'Escape clears the boxes on all three pages', (await boxesDom()).length === 0, null);
      say('§EX-PANEL a=' + P.kind + ' none=' + P3.kind + ' across=' + P5.kind + ' boxesA=' + B.length + ' boxesAcross=' + J(byPage));
    });
  } finally { try { await br.close(); } catch (e) { /* gone */ } srv.close(); }
  var perr = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§EX-PAGE-ERRORS count=' + perr.length + (perr.length ? ' first=' + J(perr[0]) : ''));
}

(async function () {
  say('§EX-SITE puppeteer=' + !!puppeteer + ' poppler=' + HAVE.poppler + (MUTANT ? ' mutant=' + MUTANT : ''));
  var F = { ledger: await FX.ledger(), mpi: await MK.make({ split: [2, 2, 2] }), tax: await taxInvoice(), comma: await MK.make({ split: [6], comma: [1] }) }; say('§EX-FIXTURES ledger=' + F.ledger.length + ' invoice3=' + F.mpi.length + ' tax=' + F.tax.length);
  if (!MUTANT || MUTANTS[MUTANT].kills !== 'EX6') await engineHalf(F);
  if (!MUTANT || MUTANTS[MUTANT].kills === 'EX6') await pageHalf(F);
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!CASES[cs] && MUTANT) return; var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§EX-SHIPPED-LOG node-side tags=' + J(tags));
  var killed = 0, total = 0;
  if (process.env.EX_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var m = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EX_MUTANT: name, EX_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§EX-' + m.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); }), crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), brokenM = /§EX-MUTANT-BROKEN/.test(out);
      var k = / verdict=FAIL/.test(line) && !crash && !brokenM; if (k) killed++;
      say('§EX-MUTANT name=' + name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (brokenM ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(','));
    }
    say('§EX-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§EX-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§EX-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
