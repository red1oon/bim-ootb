#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-MARKS-PAGES (bim-compiler prompts/SHEET_FRONT_DOOR.md §50, slice A): marks on ANY page and a table across pages. READ THE LOG after every run: every verdict is a §MARKPAGES line; the exit code is not
//   the evidence. INCONCLUSIVE when nothing was judged; a mutant that THROWS is CRASHED, not killed.
// THE ISSUES THIS PROVES OR DISPROVES (each claim names one): marks tied to page 1 only (G2) · a continuation page silently dropped (G3) · a column found by its LETTER when the reader letters each page by itself (G4) · figures in two styles read
//   together (G5) · a mark naming a page that is not there (G6) · the one-page path changed by the new code (G1).
// REAL reader (pdf_open.js + report_reader.js over pdf.js) on MADE PDFs (pdf/corpus/make_multipage_invoice.js, the repo's own writer); the engine is erp/sheet_door.js's own check. No page is read by anything but the reader.
// MUTANTS (MARKPAGES_MUTANTS=1; a copy of door_marks.js or report_reader.js with ONE line changed, a CHILD run must print FAIL for the named claim): M1 only block 1 read (G3) · M2 each block read from the wrong page (G2) · M3 columns matched by letter (G4) · M4 style check off (G5) · M5 the opt-in text cells ignored (G7)
// Command: node pdf/tests/witness_marks_pages.js | tee logs/marks_pages_$(date +%s).log        (MARKPAGES_MUTANTS=1 runs the mutants)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), MUTANT = process.env.MARKPAGES_MUTANT || '', DMDIR = process.env.MARKPAGES_DMDIR || PDFD;
var _log = console.log, say = function (s) { _log(s); }; var J = JSON.stringify;
var CH = { judged: 0, failed: 0 }, FAILED = [];
function check(key, rule, ok, info) { if (process.env.MARKPAGES_CASES && process.env.MARKPAGES_CASES.split(',').indexOf(key) < 0) return; CH.judged++; if (!ok) { CH.failed++; FAILED.push(key); } say('  §MARKPAGES-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 1400))); }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(DMDIR, 'report_reader.js')), DM = require(path.join(DMDIR, 'door_marks.js')), SD = require(path.join(ROOT, 'erp/sheet_door.js')), MK = require(path.join(PDFD, 'corpus/make_multipage_invoice.js')), ONE = require(path.join(PDFD, 'corpus/make_sample_invoice.js'));
async function pagesOf(bytes) {   // the REAL reader, quiet; rd(page) -> the reader's result of that page (read once)
  var q = console.log; console.log = function () {}; try { var d = await PO.open(pdfjs, bytes), memo = {}; return { n: d.pages, rd: function (p) { if (!(p in memo)) { var q2 = console.log; console.log = function () {}; try { memo[p] = p >= 1 && p <= d.pages ? RR.read(d.items, { page: p, textCells: true }) : null; } finally { console.log = q2; } } return memo[p]; } }; } finally { console.log = q; }
}
var BASE = { kind: 'customer', sheet: 'Report', header: { partner: 'B3', docno: 'B4', date: 'B5' }, cols: { product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' }, dateFormat: 'dd/MM/yyyy' };
var ADDR = function (R, text) { return Object.keys(R.sheet).filter(function (a) { return R.sheet[a].text === text; }).sort(function (x, y) { return DM.split(x).row - DM.split(y).row; }); };   // the cell(s) of a page that print this text, top to bottom
var QA = function (p, a) { return p === 1 ? a : 'p' + p + '!' + a; };
function marked(P, o) {   // the presses of a person: partner / number / date on page 1, the lines (page 1 unless o.linesPage), the table continues on each later page (found by position), the totals on the last page (o.sum = the printed total)
  o = o || {}; var R1 = P.rd(1), last = P.n, RL = P.rd(last), sums = ADDR(RL, o.sum || '356.00');
  var hdr = { partner: ADDR(R1, 'C&W')[0], docno: ADDR(R1, 'INV-2026-0099')[0], date: ADDR(R1, '20/11/2026')[0] }; if (sums[0]) hdr.subtotal = QA(last, sums[0]); if (sums[1]) hdr.grandtotal = QA(last, sums[1]);
  var base = Object.assign({}, BASE, { header: hdr, cols: o.cols || BASE.cols }, o.linesPage ? { linesPage: o.linesPage } : {}), t0 = DM.template(base, P.rd), more = [], problems = t0.problems.slice();
  var first = o.linesPage || 1;
  for (var p = first + 1; p <= P.n; p++) { var cb = DM.continueBlock(t0.tpl, P.rd(first), p, P.rd(p)); problems = problems.concat(cb.problems); more.push(cb.block); }
  var T = DM.template(Object.assign({}, base, { more: more }), P.rd); return { T: T, problems: problems.concat(T.problems), more: more, hdr: hdr };
}
function stagedOf(E) {   // what the engine is handed: the header values and each line's item / quantity / price / amount, in order (the real rows of a page or the virtual run, the same tuples)
  var H = E.tpl.header, C = E.tpl.lines.cols, L = E.tpl.lines, rows = [];
  for (var r = L.from; r <= L.to; r++) rows.push(['product', 'description', 'qty', 'price', 'amount'].map(function (k) { return E.cells[C[k] + r]; }));
  return { header: ['partner', 'docno', 'date', 'subtotal', 'grandtotal'].map(function (k) { return E.cells[H[k]]; }), rows: rows };
}
function engineOf(T, P) { var E = DM.engine(T.tpl, P.rd), r = SD.check(E.tpl, E.cells); return { E: E, r: r }; }

(async function () {
  // ── G1 IDENTITY: no page key -> assemble returns the SAME objects; cells / judge on the one-page sample are what they always were
  var one = await pagesOf(await ONE.make()), T1 = DM.template({ kind: 'customer', sheet: 'Report', header: { partner: 'B3', date: 'B5', docno: 'B4', subtotal: 'E11', grandtotal: 'E12' }, cols: { product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' }, dateFormat: 'dd/MM/yyyy' }, one.rd(1));
  var A1 = DM.assemble(T1.tpl, one.rd(1)), c1 = DM.cells(T1.tpl, one.rd(1)), j1 = DM.judge(SD, T1.tpl, one.rd(1));
  var GOLD = { B3: 'C&W', B5: '20/11/2026', B4: 'INV-2026-0042', E11: '153.50', E12: '153.50', A8: 'Oak', B8: 'Oak tree, 2m', C8: '2', D8: '61.75', E8: '123.50', A9: 'Elm', B9: 'Elm tree', C9: '3', D9: '10.00' };
  check('G1', 'a template with no page key: assemble returns the SAME template and reader objects (identity), the engine values are the known ones (5 header cells + 2 lines x 5 columns, as printed) and the verdict is READY with the same words', T1.ok && !DM.pagesOf(T1.tpl).some(function (p) { return p !== 1; }) && A1.tpl === T1.tpl && A1.R === one.rd(1) && !A1.multi && Object.keys(GOLD).every(function (k) { return c1[k] === GOLD[k]; }) && c1.E9 === '30.00' && Object.keys(c1).length === 15 && j1.ready && /^Ready for the ERP: drag the saved file onto it\./.test(j1.words), { A1same: A1.tpl === T1.tpl, keys: Object.keys(c1).length, j1: j1.words });
  // ── G2 HEADER p1, LINES p2: the SAME invoice made on one page and split gives the same staged invoice
  var P1 = await pagesOf(await MK.make({ split: [6] })), PS = await pagesOf(await MK.make({ split: [0, 6] }));
  var m1 = marked(P1), t2m = marked(PS, { linesPage: 2 }), t2 = t2m.T;
  var e1 = engineOf(m1.T, P1), e2 = engineOf(t2, PS), j2 = DM.judge(SD, t2.tpl, PS.rd);
  var strip = function (r, E) { return J({ ok: r.ok, lines: r.lines, staged: stagedOf(E), checks: (r.checks || []).map(function (c) { return [c.check, c.ok, c.computed, c.printed]; }) }); };
  say('§MARKPAGES-G2 onePage=' + J({ ok: e1.r.ok, reason: e1.r.reason, lines: e1.r.lines, hdr: m1.hdr, from: m1.T.tpl.lines.from, to: m1.T.tpl.lines.to, problems: m1.problems }) + ' split=' + J({ ok: e2.r.ok, lines: e2.r.lines, verdict: j2.verdict, words: j2.words, linesPage: t2.tpl.lines.page, from: t2.tpl.lines.from, to: t2.tpl.lines.to, header: t2.tpl.header, page1Cells: Object.keys(PS.rd(1).sheet).length, problems: t2m.problems }));
  check('G2', 'header on page 1, the 6 lines on page 2 (marks name two pages): ready, the engine accepts it, and the staged invoice equals the SAME invoice made on ONE page (two layouts, one result)', t2m.problems.length === 0 && j2.ready && e2.r.ok && e1.r.ok && e2.r.lines === 6 && e1.r.lines === 6 && strip(e1.r, e1.E) === strip(e2.r, e2.E), { e1: strip(e1.r, e1.E), e2: strip(e2.r, e2.E), j2: j2.words, p: t2m.problems });
  // ── G3 LINES OVER 3 PAGES
  var P3 = await pagesOf(await MK.make({ split: [2, 2, 2] })), m3 = marked(P3), j3 = DM.judge(SD, m3.T.tpl, P3.rd), e3 = engineOf(m3.T, P3);
  say('§MARKPAGES-G3 problems=' + J(m3.problems) + ' blocks=' + J([m3.T.tpl.lines.page == null ? 1 : m3.T.tpl.lines.page].concat((m3.T.tpl.lines.more || []).map(function (m) { return m.page; }))) + ' verdict=' + j3.verdict + ' lines=' + e3.r.lines + ' ran=' + J(j3.ran) + ' words="' + j3.words + '"');
  var lines0 = MK.LINES0.slice(); lines0[2] = ['Ash', 'Ash tree, 3m', '1', '85.00', '95.00'];   // page 2, row 2: 1 x 85.00 printed as 95.00
  var P3b = await pagesOf(await MK.make({ split: [2, 2, 2], lines: lines0, subtotal: '366.00' })), m3b = marked(P3b, { sum: '366.00' }), j3b = DM.judge(SD, m3b.T.tpl, P3b.rd);
  say('§MARKPAGES-G3b alteredAmount verdict=' + j3b.verdict + ' words="' + j3b.words + '"');
  check('G3', 'the table over 3 pages: 6 rows laid in order, quantity x price proved on every row, the subtotal printed on page 3 equals the sum of ALL pages (ready, "ran" both checks); one amount altered on page 2 is refused and the words say "Page 2, row 2"', m3.problems.length === 0 && j3.ready && e3.r.ok && e3.r.lines === 6 && j3.ran.line === 'ran' && j3.ran.subtotal === 'ran' && !j3b.ready && /Page 2, row 2: quantity x price is 85\.00, but the page prints 95\.00/.test(j3b.words), { m3: m3.problems, j3: j3.words, ran: j3.ran, lines: e3.r.lines, j3b: j3b.words });
  // ── G4 COLUMNS BY POSITION
  var P4 = await pagesOf(await MK.make({ split: [3, 3], extraFirst: true })), C4 = { product: 'A', description: 'B', qty: 'C', price: 'E', amount: 'F' }, m4 = marked(P4, { cols: C4 }), cb4 = { block: m4.more[0], problems: m4.problems }, t4a = DM.template(Object.assign({}, BASE, { header: m4.hdr, cols: C4 }), P4.rd), j4 = DM.judge(SD, m4.T.tpl, P4.rd);
  var R2cut = Object.assign({}, P4.rd(2), { sheet: Object.keys(P4.rd(2).sheet).filter(function (a) { return DM.split(a).col !== 'D'; }).reduce(function (o, a) { o[a] = P4.rd(2).sheet[a]; return o; }, {}) }), cb4b = DM.continueBlock(t4a.tpl, P4.rd(1), 2, R2cut);
  say('§MARKPAGES-G4 page1Letters=' + J(t4a.tpl.lines.cols) + ' page2Letters=' + J(cb4.block.cols) + ' problems=' + J(cb4.problems) + ' verdict=' + j4.verdict + ' | oneColumnMissing problems=' + J(cb4b.problems));
  check('G4', 'page 1 has an extra column, so page 2\'s letters differ (price E -> D, amount F -> E): each role is found BY POSITION and the invoice is ready across both pages; with the Price column absent from page 2 the role is reported in words and nothing is guessed', cb4.problems.length === 0 && cb4.block.cols.price === 'D' && cb4.block.cols.amount === 'E' && cb4.block.cols.qty === 'C' && j4.ready && !cb4b.ok && cb4b.problems.some(function (p) { return /Page 2: no column sits where the Price column sits/.test(p); }) && !cb4b.block.cols.price, { cb4: cb4, j4: j4.words, cb4b: cb4b.problems });
  // ── G5 STYLE
  var P5 = await pagesOf(await MK.make({ split: [2, 2], lines: [['Oak', 'Oak tree, 2m', '2', '61.75', '123.50'], ['Elm', 'Elm tree', '3', '10.00', '30.00'], ['Ash', 'Ash tree', '1', '1234.50', '1234.50'], ['Fir', 'Fir tree', '2', '10.25', '20.50']], comma: [2] })), m5 = marked(P5, { sum: '1408,50' });
  var j5 = DM.judge(SD, m5.T.tpl, P5.rd);
  say('§MARKPAGES-G5 styles=' + J([P5.rd(1).style, P5.rd(2).style]) + ' verdict=' + j5.verdict + ' words="' + j5.words + '"');
  check('G5', 'page 1 prints figures like 1,234.56 and page 2 like 1.234,56: the marks on both pages are refused together, in words that name both pages', P5.rd(1).style === 'dot' && P5.rd(2).style === 'comma' && !j5.ready && /Page 1 prints figures like 1,234\.56 but page 2 like 1\.234,56/.test(j5.words), { styles: [P5.rd(1).style, P5.rd(2).style], j5: j5.words });
  // ── G6 a page that is not there
  var tpl6 = JSON.parse(J(m3.T.tpl)); tpl6.header.subtotal = 'p5!E5'; var j6 = DM.judge(SD, tpl6, P3.rd);
  check('G6', 'a mark naming page 5 of a 3-page file: not ready, the words name page 5, and pagesOf lists the pages the marks name (1, 2, 3, 5)', !j6.ready && /Page 5 has no table or text/.test(j6.words) && J(DM.pagesOf(tpl6)) === '[1,2,3,5]', { j6: j6.words, pages: DM.pagesOf(tpl6) });
  // ── G7 the reader's opt-in text cells change NOTHING on a page that has a table, and are opt-in on a page that has none
  var q7 = console.log; console.log = function () {}; var d7 = await PO.open(pdfjs, await MK.make({ split: [0, 6] })), plainP1 = RR.read(d7.items, { page: 1 }), textP1 = RR.read(d7.items, { page: 1, textCells: true }), tbl = [2].map(function (p) { return [RR.read(d7.items, { page: p }), RR.read(d7.items, { page: p, textCells: true })]; })[0]; console.log = q7;
  check('G7', 'a page with NO table: the default read still gives an empty sheet (INCONCLUSIVE), the opt-in read gives its text as cells (still INCONCLUSIVE, one row per printed line); a page WITH a table reads identically either way (sheet, boxes, style, verdict)', Object.keys(plainP1.sheet).length === 0 && plainP1.verdict === 'INCONCLUSIVE' && Object.keys(textP1.sheet).length > 5 && textP1.verdict === 'INCONCLUSIVE' && textP1.stats.textPage === true && J(tbl[0].sheet) === J(tbl[1].sheet) && J(tbl[0].map) === J(tbl[1].map) && tbl[0].style === tbl[1].style && tbl[0].verdict === tbl[1].verdict, { plain: Object.keys(plainP1.sheet).length, text: Object.keys(textP1.sheet).length, tableSame: J(tbl[0].sheet) === J(tbl[1].sheet) });
  var v = !CH.judged ? 'INCONCLUSIVE' : CH.failed ? 'FAIL' : 'PASS';
  say('§MARKPAGES-VERDICT ' + v + ' judged=' + CH.judged + ' failed=' + CH.failed + (FAILED.length ? ' failedKeys=' + FAILED.join(',') : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  return v;
})().then(async function (v) {
  if (process.env.MARKPAGES_MUTANTS === '1' && !MUTANT) {
    var MUT = [
      ['M1-only-block-1', 'G3', 'door_marks.js', "(L.more || []).map(function (m) { return { page: m.page, from: m.from, to: m.to, cols: m.cols || first.cols }; })", "([]).map(function (m) { return m; })"],
      ['M2-block-read-from-page-1', 'G2', 'door_marks.js', "var R = R_(b.page); if (!R) return;", "var R = R_(base); if (!R) return;"],
      ['M3-columns-by-letter', 'G4', 'door_marks.js', "out[r] = best; used[best] = label('lines', r); }", "out[r] = cols[r]; used[best] = label('lines', r); }"],
      ['M4-style-check-off', 'G5', 'door_marks.js', "if (dot.length && comma.length)", "if (false)"],
      ['M5-text-cells-ignored', 'G7', 'report_reader.js', "if (!textCells) return none;", "return none;"]
    ];
    var killed = 0;
    for (var i = 0; i < MUT.length; i++) {
      var m = MUT[i], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'markpages-'));
      ['door_roles.js', 'report_reader.js', 'door_marks.js'].forEach(function (f) { fs.copyFileSync(path.join(PDFD, f), path.join(dir, f)); });
      var body = fs.readFileSync(path.join(dir, m[2]), 'utf8'), applied = body.split(m[3]).length - 1 === 1; if (applied) fs.writeFileSync(path.join(dir, m[2]), body.replace(m[3], function () { return m[4]; }));
      var r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { MARKPAGES_MUTANT: m[0], MARKPAGES_DMDIR: dir, MARKPAGES_MUTANTS: '', MARKPAGES_CASES: m[1] }), encoding: 'utf8', timeout: 300000 }), out = r.stdout || '';
      var hit = new RegExp('§MARKPAGES-CHECK key=' + m[1] + ' FAIL').test(out), crashed = r.status !== 0 && r.status !== 1; if (hit && applied && !crashed) killed++;
      say('§MARKPAGES-MUTANT ' + m[0] + ' kills=' + m[1] + ' applied=' + applied + ' ' + (crashed ? 'CRASHED' : hit ? 'KILLED' : 'SURVIVED')); fs.rmSync(dir, { recursive: true, force: true });
    }
    say('§MARKPAGES-MUTANTS killed=' + killed + '/' + MUT.length); if (killed !== MUT.length) { say('§MARKPAGES-VERDICT FAIL mutants-survived=' + (MUT.length - killed)); process.exit(1); }
  }
  process.exit(v === 'FAIL' ? 1 : 0);
}).catch(function (e) { say('§MARKPAGES-CRASH ' + (e && e.stack || e)); process.exit(2); });
