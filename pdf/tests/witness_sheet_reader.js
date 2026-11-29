#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-SHEET-READER (bim-compiler prompts/SHEET_FRONT_DOOR.md §7, slice S10). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a report that arrives as a PDF cannot be reused without retyping it, and a retyped or
//   mis-read report is trusted blindly. Does pdf/report_reader.js turn our own trial-balance PDF back into the sheet that printed it?
//   R1 CELLS      all oracle cells at the SAME address with the same text, no extra cell            -> cells lost, merged, split, shifted
//   R2 NUMBERS    oracle numbers equal within 0.005; brackets negative; dash 0; codes stay text      -> wrong signs, codes as numbers
//   R3 ADDS UP    the total row is found by arithmetic and agrees; ONE changed digit is caught        -> a report that does not add up is accepted
//   R4 SOURCE MAP each poppler word's centre lies in exactly one cell box whose text holds the word   -> a write-back would hit the wrong place
//   R5 VACUOUS    no text / no table -> INCONCLUSIVE, never a sheet                                  -> an empty or prose page "passes"
//   R6 XLSX       written by the ERP's SheetJS and read back: same cells, SUM formulas, source map    -> the hand-off file differs
//   R7 HISTORY    the read sheet is an S9 genesis entry the kernel verifies; one edit = one CELL_SET  -> a second core
//   R8 COST       ms, cells, items, heap
//   R9 LAYOUTS    the denominator beyond one file: a sales register (header set apart from its column, one-row total) and a cross-tab
//                 are rebuilt; two LIMIT layouts (merged/centred/wrapped cells; columns that nearly touch) are MEASURED, with a floor -> one layout passes, the next silently breaks
//   R10 CURRENCY MARK (SHEET_FRONT_DOOR §36 lever R-A): a figure printed with a currency mark (RM 1,234.56 / 1,234.56 MYR / $5 / (RM 5.00)) is a NUMBER, the mark is kept per cell,
//                 its column's total ADDS_UP, the invoice pre-fill is proved through it; a wrong total still says so -> a real invoice's figures read as text, nothing judged
//   R11 NUMBER STYLE PER DOCUMENT (SHEET_FRONT_DOOR §36 lever R-A2): a page printed 1.234,56 / 9,99 EUR is read as numbers (style decided from the page's OWN figures, once per read, in the §SHEET_READER line),
//                 its totals ADD_UP, exact decimal strings, the invoice pre-fill is proved through it; a page with BOTH styles is refused by name (style=mixed-refused, nothing read); an ambiguous figure
//                 (1,234 / 1.234) follows the decided style; nothing decided = today's dot reading -> a European invoice's columns read as text, nothing judged; or a guess that is wrong on half of them
//   R12 MERGED FIGURES + UNITS (SHEET_FRONT_DOOR §36.3 lever R-B): two figures that shared one cell (a header cell, or a weak-band join, bridged their columns; or one cell of two runs) are SPLIT back into their own cells when each lands in its own
//                 piece of the band, and left as text, counted (mergedKept), when not; a quantity with a unit from a short table (1.00 kg, 2 Stk, 10 m2) is a number in a number column with the unit kept per cell, never outside one, never any letters
//                 -> an invoice's price and amount read as ONE text cell ("2.50 30.00"), a quantity "12 kg" as text, so no column adds up and no pre-fill is proved
// Oracle: pdf/corpus/trial_balance_th.cells.json = the sheet that printed the PDF (dumped from the engine that made it). Independent box reader: poppler.
// Command: node pdf/tests/witness_sheet_reader.js     (SREAD_MUTANTS=1 adds the mutant sweep: each mutant must turn its named case FAIL; a crash is not a kill)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), ERP = path.join(ROOT, 'erp');
var ENGINE = process.env.SREAD_ENGINE || path.join(PDFD, 'report_reader.js'), MUTANT = process.env.SREAD_MUTANT || '';
var log0 = console.log, warn0 = console.warn; console.log = function () {}; console.warn = function () {};
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
console.log = log0; console.warn = warn0;
var TF = require(path.join(PDFD, 'tests/table_fixture.js')), DM = require(path.join(PDFD, 'door_marks.js')), SDR = require(path.join(ERP, 'sheet_door.js'));
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(ENGINE), XLSX = require(path.join(ERP, 'xlsx.mini.min.js')), H = require(path.join(ERP, 'sheet_history.js')), K = require(path.join(ERP, 'ws_kernel.js'));
var CASES = {}, ALL = { judged: 0, failed: 0 };
function J(x) { return JSON.stringify(x); }
function say(s) { console.log(s); }
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §SREAD-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info)));
}
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; var v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§SREAD-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 300)); } verdict(cs); }
function clone(x) { return JSON.parse(J(x)); }
var near = function (a, b) { return Math.abs(a - b) < 0.005; }, squash = function (s) { return String(s).replace(/\s+/g, ''); };

(async function () {
  var PDF = path.join(PDFD, 'corpus/trial_balance_th.pdf'), ORA = JSON.parse(fs.readFileSync(path.join(PDFD, 'corpus/trial_balance_th.cells.json'), 'utf8'));
  var bytes = new Uint8Array(fs.readFileSync(PDF)), doc = await PO.open(pdfjs, bytes);
  if (!doc.ok) { say('§SREAD-VERDICT INCONCLUSIVE the corpus PDF did not open: ' + J(doc)); process.exit(2); }
  var want = {}; ORA.cells.forEach(function (c) { want[c.cell] = c; });
  var heap0 = process.memoryUsage().heapUsed, t0 = Date.now(), R = RR.read(doc.items), ms = Date.now() - t0;
  say('§SREAD-LOAD engine=' + ENGINE + ' mutant=' + (MUTANT || 'none') + ' pdf=trial_balance_th.pdf bytes=' + bytes.length + ' pages=' + doc.pages + ' items=' + doc.items[0].length + ' oracleCells=' + ORA.cells.length);

  await guard('R1', async function () {
    var miss = [], extra = [];
    Object.keys(want).forEach(function (a) { var g = R.sheet[a]; if (!g || g.text !== want[a].text.trim()) miss.push(a + ' want "' + want[a].text.trim() + '" got ' + (g ? '"' + g.text + '"' : 'nothing')); });
    Object.keys(R.sheet).forEach(function (a) { if (!want[a]) extra.push(a + '="' + R.sheet[a].text + '"'); });
    check('R1', 'population', 'the oracle holds cells to judge (144)', ORA.cells.length === 144, ORA.cells.length);
    check('R1', 'same-address', 'every oracle cell is read at the same address with the same text (' + (ORA.cells.length - miss.length) + ' of ' + ORA.cells.length + ')', miss.length === 0, miss.slice(0, 8));
    check('R1', 'no-extra', 'no cell is read that the source sheet does not hold', extra.length === 0, extra.slice(0, 8));
    check('R1', 'blank-rows', 'the source\'s blank rows 4, 27, 29 are kept (3 blank rows found)', R.stats.blankRows === 3 && !R.sheet.A4 && !R.sheet.A27 && !R.sheet.A29, R.stats);
  });

  await guard('R2', async function () {
    var nums = ORA.cells.filter(function (c) { return c.t === 'n'; }), bad = [], neg = 0, dash = 0;
    nums.forEach(function (c) { var g = R.sheet[c.cell]; if (!g || g.t !== 'n' || !near(g.v, c.v)) bad.push(c.cell + ' want ' + c.v + ' got ' + J(g)); if (/^\(/.test(c.text)) neg++; if (c.text === '-') dash++; });
    check('R2', 'numbers', 'every oracle number is a number within 0.005 (' + (nums.length - bad.length) + ' of ' + nums.length + ')', nums.length > 0 && bad.length === 0, bad.slice(0, 8));
    var negBad = nums.filter(function (c) { return /^\(/.test(c.text) && !(R.sheet[c.cell] && R.sheet[c.cell].v < 0); });
    check('R2', 'brackets', 'the ' + neg + ' bracketed figures are negative', neg > 0 && negBad.length === 0, negBad.slice(0, 5));
    var dashBad = nums.filter(function (c) { return c.text === '-' && !(R.sheet[c.cell] && R.sheet[c.cell].t === 'n' && R.sheet[c.cell].v === 0); });
    check('R2', 'dash', 'the ' + dash + ' dashes in number columns are 0', dash > 0 && dashBad.length === 0, dashBad.slice(0, 5));
    var txt = ORA.cells.filter(function (c) { return c.t === 's'; }), tb = txt.filter(function (c) { var g = R.sheet[c.cell]; return !g || g.t !== 's'; });
    check('R2', 'codes', 'the ' + txt.length + ' text cells stay text; account code A6 is "11100", not a number', tb.length === 0 && R.sheet.A6 && R.sheet.A6.v === '11100', tb.slice(0, 5));
  });

  await guard('R3', async function () {
    var sums = R.checks.filter(function (c) { return c.kind === 'SUM'; }), rule = R.checks.filter(function (c) { return c.kind === 'ROW'; })[0];
    check('R3', 'total-row', 'the total row is found by arithmetic at row 28, 4 of 4 columns agree', sums.length === 4 && sums.every(function (c) { return c.ok && /28$/.test(c.cell); }), sums);
    var d = sums.filter(function (c) { return c.cell === 'D28'; })[0], e = sums.filter(function (c) { return c.cell === 'E28'; })[0];
    check('R3', 'figure', 'debit = credit = 40,392.44, printed and summed from the 21 rows', !!d && !!e && near(d.printed, 40392.44) && near(d.computed, 40392.44) && near(e.printed, 40392.44) && near(e.computed, 40392.44) && d.range === 'D6:D26', [d, e]);
    check('R3', 'row-rule', 'the row rule F = C + D - E is found and holds on 21 of 21 rows', !!rule && rule.formula === 'F = C + D - E' && rule.rows === 21 && rule.of === 21, rule);
    check('R3', 'verdict', 'verdict ADDS_UP', R.verdict === 'ADDS_UP' && R.ok === true, R.verdict);
    var items = clone(doc.items), hit = items[0].filter(function (i) { return i.s === '498.09'; });
    check('R3', 'tamper-applied', 'the printed figure 498.09 (D10) exists once and is changed to 499.09', hit.length === 1, hit.length);
    if (hit.length === 1) hit[0].s = '499.09';
    var T = RR.read(items);
    check('R3', 'tamper-caught', 'one changed digit -> DOES_NOT_ADD_UP, naming D28 and both numbers (40392.44, 40393.44)', T.verdict === 'DOES_NOT_ADD_UP' && T.ok === false && /D28/.test(T.reason) && /40392\.44/.test(T.reason) && /40393\.44/.test(T.reason), { verdict: T.verdict, reason: T.reason });
    // the edit that keeps the column total right but leaves the row's own balance stale: the sums agree, the ROW does not
    var it2 = clone(doc.items), h10 = it2[0].filter(function (i) { return i.s === '498.09'; }), h28 = it2[0].filter(function (i) { return i.s === '40,392.44'; }).sort(function (a, b) { return a.x0 - b.x0; });
    if (h10.length === 1 && h28.length === 2) { h10[0].s = '499.09'; h28[0].s = '40,393.44'; }
    var T2 = RR.read(it2), rc = T2.checks.filter(function (c) { return c.kind === 'ROWCELL'; });
    check('R3', 'stale-row', 'debit D10 and its total D28 changed together, closing balance F10 left stale -> DOES_NOT_ADD_UP naming F10 (printed 1018.16, the row rule gives 1019.16); the rule is still reported, on 20 of 21 rows', h10.length === 1 && h28.length === 2 && T2.verdict === 'DOES_NOT_ADD_UP' && rc.length === 1 && rc[0].cell === 'F10' && near(rc[0].printed, 1018.16) && near(rc[0].computed, 1019.16) && /F10/.test(T2.reason) && T2.checks.some(function (c) { return c.kind === 'ROW' && c.rows === 20 && c.of === 21; }) && T2.checks.filter(function (c) { return c.kind === 'SUM' && c.cell === 'D28'; })[0].ok === true, { verdict: T2.verdict, reason: T2.reason, rc: rc });
    check('R3', 'tamper-no-formula', 'the total that does not agree gets no SUM formula', !T.sheet.D28 || !T.sheet.D28.f, T.sheet.D28);
  });

  await guard('R4', async function () {
    var out = cp.spawnSync('pdftotext', ['-bbox', PDF, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (out.error || out.status !== 0) { say('  §SREAD-NOTE R4 poppler pdftotext not available: nothing judged'); return; }
    var words = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m;
    var un = function (s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); };
    while ((m = re.exec(out.stdout))) words.push({ x: (Number(m[1]) + Number(m[3])) / 2, y: (Number(m[2]) + Number(m[4])) / 2, w: un(m[5]) });
    var cells = Object.keys(R.map), hold = {}, stray = [], wrong = [];
    words.forEach(function (w) {
      var inside = cells.filter(function (a) { var b = R.map[a].box; return w.x >= b[0] && w.x <= b[2] && w.y >= b[1] && w.y <= b[3]; });
      if (inside.length !== 1) { stray.push(w.w + '@' + w.x.toFixed(1) + ',' + w.y.toFixed(1) + ' in ' + inside.length); return; }
      hold[inside[0]] = (hold[inside[0]] || 0) + 1;
      if (squash(R.sheet[inside[0]].text).indexOf(squash(w.w)) < 0) wrong.push(w.w + ' in ' + inside[0] + '="' + R.sheet[inside[0]].text + '"');
    });
    var empty = cells.filter(function (a) { return !hold[a]; });
    check('R4', 'population', 'poppler gives words to judge', words.length > 100, words.length);
    check('R4', 'one-box', 'each of the ' + words.length + ' poppler word centres lies inside exactly one cell box', stray.length === 0, stray.slice(0, 6));
    check('R4', 'right-cell', 'that cell\'s text holds the word', wrong.length === 0, wrong.slice(0, 6));
    check('R4', 'every-cell', 'every one of the ' + cells.length + ' cell boxes holds a word', empty.length === 0, empty.slice(0, 8));
  });

  await guard('R5', async function () {
    var E = RR.read([[]]);
    check('R5', 'no-text', 'a page with no text -> INCONCLUSIVE, no sheet', E.verdict === 'INCONCLUSIVE' && E.ok === false && Object.keys(E.sheet).length === 0 && /no text/.test(E.reason), E);
    var prose = await PO.open(pdfjs, new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus/market_impact_report.pdf'))));
    var Pz = RR.read(prose.items, { page: 1 });
    check('R5', 'no-table', 'a cover page (text, no table) -> INCONCLUSIVE "no table found", no sheet', prose.ok && prose.items[0].length > 0 && Pz.verdict === 'INCONCLUSIVE' && Pz.ok === false && Object.keys(Pz.sheet).length === 0 && /no table/.test(Pz.reason), { items: prose.ok && prose.items[0].length, verdict: Pz.verdict, reason: Pz.reason });
  });

  await guard('R6', async function () {
    var wb = RR.toWorkbook(XLSX, R), buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }), back = XLSX.read(buf, { type: 'buffer' }), ws = back.Sheets.Report || {}, bad = [];
    Object.keys(R.sheet).forEach(function (a) { var c = ws[a], g = R.sheet[a]; if (!c || (g.t === 'n' ? !(c.t === 'n' && near(c.v, g.v)) : String(c.v) !== g.v)) bad.push(a + ' ' + J(c && { t: c.t, v: c.v })); });
    var n = Object.keys(ws).filter(function (k) { return k[0] !== '!'; }).length;
    check('R6', 'same-cells', 'the .xlsx re-read holds the same ' + Object.keys(R.sheet).length + ' cells with the same values (file ' + buf.length + ' bytes)', bad.length === 0 && n === Object.keys(R.sheet).length, { bad: bad.slice(0, 6), n: n });
    var f = ['C28', 'D28', 'E28', 'F28'].map(function (a) { return ws[a] && ws[a].f; });
    check('R6', 'formulas', 'the four totals carry SUM formulas over their rows', J(f) === J(['SUM(C6:C26)', 'SUM(D6:D26)', 'SUM(E6:E26)', 'SUM(F6:F26)']), f);
    var src = back.Sheets._door_source ? XLSX.utils.sheet_to_json(back.Sheets._door_source) : [], d28 = src.filter(function (r) { return r.cell === 'D28'; })[0];
    check('R6', 'source-map', 'the hidden sheet _door_source lists every cell with its page and box (D28 equal to the read map)', src.length === Object.keys(R.map).length && !!d28 && d28.page === 1 && near(d28.x0, R.map.D28.box[0]) && near(d28.y1, R.map.D28.box[3]) && (back.Workbook.Sheets[1] || {}).Hidden === 1, { rows: src.length, d28: d28 });
  });

  await guard('R7', async function () {
    var snap = RR.toSnapshot(R), hist = [], g = await H.record(hist, null, snap, 'report-reader', '2026-11-27T01:00:00Z'); hist.push(g.entry);
    var next = clone(snap); next.Report.D10.v = 499.09; var e2 = await H.record(hist, snap, next, 'clerk', '2026-11-27T02:00:00Z');
    var v = K.verifyJournal([g.line, e2.line].join('\n'));
    check('R7', 'genesis', 'the read sheet is one genesis entry holding all ' + Object.keys(R.sheet).length + ' cells', g.verdict === 'RECORDED' && g.entry.ops === Object.keys(R.sheet).length, g.entry && g.entry.ops);
    check('R7', 'kernel-verify', 'the kernel\'s own verifyJournal verifies it (2 entries)', v.ok === true && v.entries === 2, v);
    var ops = e2.entry ? e2.entry.payload.ops : [];
    check('R7', 'one-edit', 'one later edit records exactly one CELL_SET (Report!D10 498.09 -> 499.09)', ops.length === 1 && ops[0].sheet === 'Report' && ops[0].cell === 'D10' && ops[0].before.v === 498.09 && ops[0].after.v === 499.09, ops);
  });

  await guard('R8', async function () {
    say('§SREAD-COST items=' + R.stats.items + ' lines=' + R.stats.lines + ' cells=' + R.stats.cells + ' readMs=' + ms + ' pdfBytes=' + bytes.length + ' heapDeltaKB=' + Math.round((process.memoryUsage().heapUsed - heap0) / 1024) + ' heapMB=' + Math.round(process.memoryUsage().heapUsed / 1048576));
    check('R8', 'logged', 'the cost line carries a cell count and a time', R.stats.cells > 0 && ms >= 0, R.stats);
  });

  await guard('R9', async function () {
    var load = async function (n) { var d = await PO.open(pdfjs, new Uint8Array(fs.readFileSync(path.join(PDFD, 'corpus', n + '.pdf')))), O = JSON.parse(fs.readFileSync(path.join(PDFD, 'corpus', n + '.cells.json'), 'utf8')); return { R: RR.read(d.items), O: O, pdf: path.join(PDFD, 'corpus', n + '.pdf') }; };
    var tx = function (t) { return String(t).replace(/\s+/g, ' ').trim(); }, sp = function (a) { var m = /^([A-Z]+)(\d+)$/.exec(a), c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + m[1].charCodeAt(i) - 64; return [Number(m[2]), c]; };
    var rank = function (cells) { var rs = {}, cs = {}, o = {}; Object.keys(cells).forEach(function (a) { var q = sp(a); rs[q[0]] = 1; cs[q[1]] = 1; }); var R2 = Object.keys(rs).map(Number).sort(function (x, y) { return x - y; }), C2 = Object.keys(cs).map(Number).sort(function (x, y) { return x - y; }); Object.keys(cells).forEach(function (a) { var q = sp(a); o[R2.indexOf(q[0]) + ',' + C2.indexOf(q[1])] = tx(cells[a].text); }); return o; };
    var cmp = function (L) { var want = {}, same = 0, diff = [], extra = 0; L.O.cells.forEach(function (c) { want[c.cell] = c; }); Object.keys(want).forEach(function (a) { var g = L.R.sheet[a]; if (g && g.text === tx(want[a].text)) same++; else diff.push({ cell: a, want: tx(want[a].text), got: g ? g.text : null }); }); Object.keys(L.R.sheet).forEach(function (a) { if (!want[a]) extra++; });
      var A = rank(want), B = rank(L.R.sheet), eq = 0; Object.keys(A).forEach(function (k) { if (B[k] === A[k]) eq++; }); return { n: L.O.cells.length, same: same, diff: diff, extra: extra, rankEq: eq, read: Object.keys(L.R.sheet).length }; };
    // the sales register: its customer header stands apart from the customer names; the total is the sum of ONE row
    var G = await load('sales_register_th'), g = cmp(G), raw = (cp.spawnSync('pdftotext', ['-raw', G.pdf, '-'], { encoding: 'utf8' }).stdout || '').replace(/\s+/g, '');
    var asPdf = g.diff.filter(function (d) { return d.got != null && raw && raw.indexOf(squash(d.got)) >= 0 && raw.indexOf(squash(d.want)) < 0; });
    say('§SREAD-LAYOUT file=sales_register_th cells=' + g.n + ' sameAddressAndText=' + g.same + ' differsAsThePdfItselfReads=' + asPdf.length + ' extra=' + g.extra + ' cols=' + G.R.stats.cols + ' bandsMerged=' + G.R.stats.bandsMerged + ' verdict=' + G.R.verdict);
    check('R9', 'register-cells', 'sales register: every one of the 17 cells is read at its own address; ' + g.same + ' with the same text, the rest (' + asPdf.length + ') differ only where the PDF itself carries other text (poppler reads the same)', g.n === 17 && g.extra === 0 && g.same + asPdf.length === g.n && g.same >= 16, g);
    check('R9', 'register-columns', 'the header that stands apart from its column joins it: 4 columns, not more', G.R.stats.cols === 4 && G.R.stats.bandsMerged >= 1, G.R.stats);
    var gs = G.R.checks.filter(function (c) { return c.kind === 'SUM'; })[0];
    check('R9', 'register-total', 'the total 228.85 is found as the sum of its one row (D8 = SUM(D6:D6)), typed as a number, verdict ADDS_UP', G.R.verdict === 'ADDS_UP' && !!gs && gs.cell === 'D8' && gs.range === 'D6:D6' && near(gs.printed, 228.85) && G.R.sheet.D6.t === 'n', { verdict: G.R.verdict, sum: gs });
    // the cross-tab: an EMPTY sheet column leaves no trace on the page, so addresses right of it shift; the ORDER of rows and columns is kept
    var X = await load('crosstab'), x = cmp(X), negs = Object.keys(X.R.sheet).filter(function (a) { return X.R.sheet[a].t === 'n' && X.R.sheet[a].v < 0; }).map(function (a) { return X.R.sheet[a].v; }).sort(function (a, b) { return a - b; });
    say('§SREAD-LAYOUT file=crosstab cells=' + x.n + ' sameOrder=' + x.rankEq + ' sameAddress=' + x.same + ' read=' + x.read + ' verdict=' + X.R.verdict);
    check('R9', 'crosstab-order', 'cross-tab: all 12 cells in the same row and column ORDER with the same text (an empty sheet column cannot be seen in a PDF: stated)', x.n === 12 && x.rankEq === 12 && x.read === 12, x);
    check('R9', 'crosstab-minus', 'a leading minus is negative: -1,023.98 and -633.41 are read as numbers', J(negs) === J([-1023.98, -633.41]), negs);
    check('R9', 'crosstab-not-judged', 'a table with no total row is INCONCLUSIVE, never ADDS_UP', X.R.verdict === 'INCONCLUSIVE' && X.R.ok === false, X.R.verdict);
    // LIMIT layouts: measured and logged, never passed; the floor only stops them getting worse unseen
    var S = await load('showcase'), sc = cmp(S), Ge = await load('geometry_fixture'), ge = cmp(Ge);
    say('§SREAD-LIMIT file=showcase (merged, centred, wrapped cells) cells=' + sc.n + ' sameOrder=' + sc.rankEq + ' sameAddress=' + sc.same + ' read=' + sc.read + ' collisions=' + S.R.stats.collisions + ' verdict=' + S.R.verdict);
    say('§SREAD-LIMIT file=geometry_fixture (columns that nearly touch, a merged cell, a wrapped cell) cells=' + ge.n + ' sameOrder=' + ge.rankEq + ' sameAddress=' + ge.same + ' read=' + ge.read + ' edgeSplits=' + Ge.R.stats.edgeSplits + ' verdict=' + Ge.R.verdict);
    check('R9', 'limit-floor', 'the two LIMIT layouts are not rebuilt (stated) and have not got worse: showcase same-order >= 7 of 41, geometry >= 14 of 18', sc.rankEq >= 7 && ge.rankEq >= 14, { showcase: sc.rankEq, geometry: ge.rankEq });
    // RESTATED 2026-11-29 (SHEET_FRONT_DOOR §36.3 R-B): the showcase's two figures that shared a cell (966.41 333.00) are now two cells, and ONE column then adds up (37.75 + 333.00 - 615.88 = -245.13). The old claim ("never ADDS_UP") would now
    //   call that true sum a lie. It says what it always meant: a layout that is not rebuilt (limit-floor above) may be called ADDS_UP only for a total that is true on the cells READ - recomputed here in whole cents, not by the engine - and for nothing else.
    var cents = function (v) { return Math.round(v * 100); }, trueSums = function (Rd) { var sums = Rd.checks.filter(function (c) { return c.kind === 'SUM'; }); return sums.length > 0 && sums.every(function (c) { var m = /^([A-Z]+)(\d+):[A-Z]+(\d+)$/.exec(c.range || ''), t = 0; if (!m || !c.ok) return false; for (var r = Number(m[2]); r <= Number(m[3]); r++) if (Rd.sheet[m[1] + r] && Rd.sheet[m[1] + r].t === 'n') t += cents(Rd.sheet[m[1] + r].v); return Rd.sheet[c.cell] && t === cents(Rd.sheet[c.cell].v); }); };
    check('R9', 'limit-honest', 'a layout the reader cannot rebuild is not reported as ADDS_UP, except for a total that is TRUE on the cells it read (recomputed here in whole cents): geometry stays INCONCLUSIVE; the showcase says ADDS_UP only through one true SUM (' + S.R.checks.filter(function (c) { return c.kind === 'SUM'; }).length + ' judged)', Ge.R.verdict !== 'ADDS_UP' && (S.R.verdict !== 'ADDS_UP' || (trueSums(S.R) && S.R.checks.filter(function (c) { return c.kind === 'SUM'; }).length === 1)), { showcase: S.R.verdict, geometry: Ge.R.verdict, sums: S.R.checks.length });
  });


  await guard('R10', async function () {
    // R10 names the issue: a figure printed with a currency mark was TEXT, so a real invoice's column had no numbers, nothing was judged, and no total could add up.
    var G = function (Rd, a) { return Rd.sheet[a] || {}; }, W = function (w, a) { return w[a] || {}; };   // a mutant that shifts the cells must make a check FAIL, not crash it
    var forms = [['RM 1,234.56', '1234.56', 'RM'], ['RM1,234.56', '1234.56', 'RM'], ['1,234.56 MYR', '1234.56', 'MYR'], ['1,234.56MYR', '1234.56', 'MYR'], ['USD 99.00', '99.00', 'USD'], ['EUR 5.00', '5.00', 'EUR'], ['$5', '5', '$'], ['$ 5.50', '5.50', '$'],
      ['€3.20', '3.20', '€'], ['£0.50', '0.50', '£'], ['¥1,000', '1000', '¥'], ['₹ 5.5', '5.5', '₹'], ['฿100.00', '100.00', '฿'], ['S$ 9.50', '9.50', 'S$'], ['US$9.50', '9.50', 'US$'],
      ['-RM 12.34', '-12.34', 'RM'], ['RM -12.34', '-12.34', 'RM'], ['(RM 12.34)', '-12.34', 'RM'], ['RM (12.34)', '-12.34', 'RM'], ['(12.34) MYR', '-12.34', 'MYR'], ['(12.34 USD)', '-12.34', 'USD'], ['-$5', '-5', '$'], ['($5.00)', '-5.00', '$'], ['Rp 1,000.00', '1000.00', 'Rp'], ['ALL 12.00', '12.00', 'ALL']];
    var badForm = forms.filter(function (f) { var n = RR.parseNum(f[0]); return !n || n.d !== f[1] || n.cur !== f[2] || typeof n.d !== 'string'; }).map(function (f) { return f[0] + ' -> ' + J(RR.parseNum(f[0])); });
    check('R10', 'forms', 'every currency-marked form (' + forms.length + ': mark before / after, with / without a space, signed, bracketed, S$ US$ RM Rp ISO codes) is a number, its exact decimal STRING and its mark kept (' + (forms.length - badForm.length) + ' of ' + forms.length + ')', badForm.length === 0, badForm.slice(0, 4));
    var refuse = ['1.234,56', 'EUR 1.234,56', '1.234,56 EUR', '€ 3,00', '1 234,56 EUR', 'RM RM 5', 'RM 5 MYR', 'ALL 12', '12 PCS', 'USDA 5', 'RM', '$', 'RM-', '5 RM 5'].filter(function (t) { return RR.parseNum(t) !== null; });
    check('R10', 'refused-by-name', '1.234,56 (with or without a mark), two marks, a mark with no figure, a unit, and ALL 12 (an English word, no decimal) stay NOT numbers (' + (14 - refuse.length) + ' of 14 refused)', refuse.length === 0, refuse);
    check('R10', 'no-mark-no-change', 'a plain figure is read as before: no mark, no cur: 1,234.56 / (5) / - / -3', ['1,234.56', '(5)', '-', '-3'].every(function (t) { var n = RR.parseNum(t); return n && n.cur === undefined && n.mk === undefined; }), null);
    var pr = async function (o) { var d = await PO.open(pdfjs, TF.ledger(Object.assign({ exact: true }, o))); return RR.read(d.items); }, sumOf = function (Rd) { return Rd.checks.filter(function (c) { return c.kind === 'SUM' && c.ok; }); };
    // a made invoice, in the three styles of a real one: qty bare, price and amount marked, subtotal marked
    var ROWS = [['Bolt', '12', 'RM 2.50', 'RM 30.00'], ['Nut', '3', 'RM 1,000.25', 'RM 3,000.75'], ['Washer', '105', 'RM 0.10', 'RM 10.50']], TOT = ['', '', 'RM 3,041.25'], HDR = ['Qty', 'Price', 'Amount'];
    var A = await pr({ rows: ROWS, totals: TOT, header: HDR }), plain = await pr({ rows: ROWS.map(function (r) { return r.map(function (t) { return t.replace(/^RM /, ''); }); }), totals: TOT.map(function (t) { return t.replace(/^RM /, ''); }), header: HDR });
    var marked = Object.keys(A.sheet).filter(function (a) { return A.sheet[a].cur; });
    check('R10', 'column-is-number', 'a column of RM-marked figures becomes a NUMBER column: all 7 marked cells are numbers (t=n) with the exact value, bare quantities are not touched', marked.length === 7 && marked.every(function (a) { return A.sheet[a].t === 'n'; }) && near(G(A, 'C4').v, 1000.25) && near(G(A, 'D4').v, 3000.75), { marked: marked });
    check('R10', 'total-adds-up', 'the marked column\'s total adds up: verdict ADDS_UP, SUM(D3:D5) = D7 = 3,041.25 (the engine\'s own sum, not declared)', A.verdict === 'ADDS_UP' && sumOf(A).some(function (c) { return c.cell === 'D7' && c.range === 'D3:D5' && near(c.printed, 3041.25); }), { verdict: A.verdict, reason: A.reason });
    check('R10', 'mark-kept', 'the mark is kept per cell (cur = RM) on every marked cell and on no other cell; the total, printed with its mark, carries it too', marked.every(function (a) { return A.sheet[a].cur === 'RM'; }) && Object.keys(A.sheet).every(function (a) { return A.sheet[a].cur === undefined || A.sheet[a].text.indexOf('RM') >= 0; }) && G(A, 'D7').cur === 'RM' && G(A, 'A3').cur === undefined, marked);
    check('R10', 'same-as-unmarked', 'the mark changes nothing but the mark: the same figures printed bare give the same values and the same verdict and checks', plain.verdict === 'ADDS_UP' && J(sumOf(plain).map(function (c) { return [c.cell, c.range, c.printed, c.computed]; })) === J(sumOf(A).map(function (c) { return [c.cell, c.range, c.printed, c.computed]; })) && Object.keys(plain.sheet).every(function (a) { return A.sheet[a] && A.sheet[a].t === plain.sheet[a].t && A.sheet[a].v === plain.sheet[a].v; }), { plain: plain.verdict });
    var bad = await pr({ rows: ROWS, totals: ['', 'RM 1,002.85', 'RM 3,041.26'], header: HDR });   // two totals, one off by a cent (a lone wrong total is not recognised as a total at all: INCONCLUSIVE, the reader's existing rule)
    check('R10', 'wrong-total-says-no', 'the witness can say NO: the same invoice with one total off by one cent is DOES_NOT_ADD_UP and names D7 (a mark does not make a total pass)', bad.verdict === 'DOES_NOT_ADD_UP' && /D7/.test(bad.reason) && /3,041|3041/.test(bad.reason), { verdict: bad.verdict, reason: bad.reason });
    var suf = await pr({ rows: [['Bolt', '12', '2.50 MYR', '30.00 MYR'], ['Nut', '3', '1,000.25 MYR', '3,000.75 MYR'], ['Washer', '105', '0.10 MYR', '10.50 MYR']], totals: ['', '', '3,041.25 MYR'], header: HDR }), dol = await pr({ rows: [['Bolt', '12', '$2.50', '$30.00'], ['Nut', '3', '$1,000.25', '$3,000.75'], ['Washer', '105', '$0.10', '$10.50']], totals: ['', '', '$3,041.25'], header: HDR });
    check('R10', 'suffix-and-symbol', 'a mark AFTER the figure (1,234.56 MYR) and a symbol with no space ($1,000.25) read the same: ADDS_UP, marks kept', suf.verdict === 'ADDS_UP' && G(suf, 'D4').cur === 'MYR' && dol.verdict === 'ADDS_UP' && G(dol, 'D4').cur === '$', { suf: suf.verdict, dol: dol.verdict });
    var neg = await pr({ rows: [['Sale', 'RM 100.00', 'RM 100.00'], ['Refund', '(RM 25.00)', '(RM 25.00)'], ['Credit', '-RM 5.00', '-RM 5.00']], totals: ['', 'RM 70.00'], header: ['Price', 'Amount'] });
    check('R10', 'negative-marks-add', 'bracketed and minus-signed marked figures are negative and the column adds up (100.00 - 25.00 - 5.00 = 70.00)', neg.verdict === 'ADDS_UP' && near(G(neg, 'C4').v, -25) && near(G(neg, 'C5').v, -5), { verdict: neg.verdict, c4: G(neg, 'C4') });
    // 1.234,56 is not a figure of the DOT style: with no page style given parseNum still says so (the page-level reading of a comma-style document is R11, SHEET_FRONT_DOOR §36 R-A2)
    var eu = ['1.234,56', 'EUR 1.234,56', '1.234,56 EUR'].filter(function (t) { return RR.parseNum(t) !== null; });
    check('R10', 'comma-style-is-not-dot', 'parseNum with no document style reads the dot style only: 1.234,56 (with or without a mark) is still NOT a figure there (the comma style is decided per document, R11)', eu.length === 0, eu);
    // the pre-fill of the ERP drop (SHEET_FRONT_DOOR §34): the page's own arithmetic proves qty x price = amount and a subtotal through the marks
    var sg = DM.suggest(SDR, A), sgPlain = DM.suggest(SDR, plain);
    check('R10', 'prefill-proved', 'DoorMarks.suggest proves the line table through the marks (one subtotal, qty x price = amount) exactly as for the bare figures: amount D, subtotal D7', !!sg && !!sgPlain && sg.amount === 'D' && sg.subtotal === 'D7' && J(sg) === J(sgPlain), { sg: sg, plain: sgPlain });
    var vals = DM.cells ? DM.cells({ kind: 'invoice', lines: { from: 3, to: 5, cols: { product: 'A', qty: 'B', price: 'C', amount: 'D' } } }, A) : null;
    check('R10', 'engine-gets-decimal-string', 'the engine receives the price as the exact decimal string 1000.25 (not the marked text, not a float)', !!vals && J(vals).indexOf('"1000.25"') >= 0 && J(vals).indexOf('RM') < 0 || (vals && J(vals).indexOf('1000.25') >= 0 && J(vals).indexOf('RM 1,000') < 0), vals && J(vals).slice(0, 300));
    // the workbook keeps what the page printed: a number cell whose FORMAT carries the mark
    var wb = RR.toWorkbook(XLSX, A), ws = wb.Sheets.Report;
    check('R10', 'workbook-number-with-mark', 'in the .xlsx the marked figure is a NUMBER cell (t=n, v=1000.25) with the mark in its number format ("RM "#,##0.00); an unmarked number cell keeps #,##0.00', W(ws, 'C4').t === 'n' && W(ws, 'C4').v === 1000.25 && /RM/.test(W(ws, 'C4').z) && /#,##0\.00/.test(W(ws, 'C4').z) && W(ws, 'B3').t === 'n' && W(ws, 'B3').z === '#,##0.00', [W(ws, 'C4'), W(ws, 'B3')]);
  });

  await guard('R11', async function () {
    // R11 names the issue: a page printed 1.234,56 / 9,99 EUR had NO number column (every figure was text), so nothing could be judged. The style is the PAGE's, decided from its own figures.
    var G = function (Rd, a) { return Rd.sheet[a] || {}; };
    var logged = []; var l0 = console.log; console.log = function (x) { logged.push(String(x)); };
    var pr = async function (o) { var d = await PO.open(pdfjs, TF.ledger(Object.assign({ exact: true }, o))); return RR.read(d.items); }, sumOf = function (Rd) { return Rd.checks.filter(function (c) { return c.kind === 'SUM' && c.ok; }); };
    var HDR = ['Qty', 'Price', 'Amount'];
    var CROWS = [['Bolt', '12', '2,50', '30,00'], ['Nut', '3', '1.000,25', '3.000,75'], ['Washer', '105', '0,10', '10,50']], DROWS = CROWS.map(function (r) { return r.map(function (t, i) { return i < 2 ? t : t.replace(/\./g, '#').replace(/,/g, '.').replace(/#/g, ','); }); });
    var C = await pr({ rows: CROWS, totals: ['', '', '3.041,25'], header: HDR }), D = await pr({ rows: DROWS, totals: ['', '', '3,041.25'], header: HDR });
    console.log = l0;
    var line = logged.filter(function (x) { return x.indexOf('§SHEET_READER') === 0; });
    check('R11', 'comma-page-columns-are-numbers', 'a comma-style page (2,50  1.000,25  3.000,75) has NUMBER cells with the exact values (C4 = 1000.25, D4 = 3000.75, C5 = 0.1) and style=comma', C.style === 'comma' && G(C, 'C4').t === 'n' && near(G(C, 'C4').v, 1000.25) && near(G(C, 'D4').v, 3000.75) && near(G(C, 'C5').v, 0.1) && C.stats.numCols >= 3, { style: C.style, c4: G(C, 'C4'), numCols: C.stats.numCols });
    check('R11', 'comma-page-adds-up', 'its total adds up, found by the engine\'s own arithmetic: verdict ADDS_UP, SUM(D3:D5) = D7 = 3041.25', C.verdict === 'ADDS_UP' && sumOf(C).some(function (c) { return c.cell === 'D7' && c.range === 'D3:D5' && near(c.printed, 3041.25); }), { verdict: C.verdict, reason: C.reason });
    check('R11', 'same-as-dot-page', 'the same figures printed in the DOT style give the same cells, values and checks (the style changes how a figure is spelled, nothing else): style=dot', D.style === 'dot' && D.verdict === 'ADDS_UP' && J(Object.keys(C.sheet).map(function (a) { return [a, C.sheet[a].t, C.sheet[a].v]; })) === J(Object.keys(D.sheet).map(function (a) { return [a, D.sheet[a].t, D.sheet[a].v]; })) && J(sumOf(C).map(function (c) { return [c.cell, c.range, c.printed, c.computed]; })) === J(sumOf(D).map(function (c) { return [c.cell, c.range, c.printed, c.computed]; })), { c: C.style, d: D.style });
    check('R11', 'style-in-the-log', 'the shipped §SHEET_READER line says the decision: style=comma for the comma page, style=dot for the dot page (two reads, two lines)', line.length === 2 && / style=comma /.test(line[0]) && / style=dot /.test(line[1]), line);
    var exact = RR.parseNum('1.000,25', 'comma'), neg = RR.parseNum('(1.234,50)', 'comma'), neg2 = RR.parseNum('-9,99 EUR', 'comma'), dflt = RR.parseNum('1.234,56'), any = RR.parseNum('1.234,56', 'any');
    check('R11', 'exact-decimal-strings', 'parseNum(.., "comma") gives the exact decimal STRING d (1.000,25 -> "1000.25", (1.234,50) -> "-1234.50", -9,99 EUR -> "-9.99" with cur EUR); with no style 1.234,56 is still refused; "any" reads it only for a caller with no page', !!exact && exact.d === '1000.25' && !!neg && neg.d === '-1234.50' && !!neg2 && neg2.d === '-9.99' && neg2.cur === 'EUR' && dflt === null && !!any && any.d === '1234.56', { exact: exact, neg: neg, neg2: neg2, dflt: dflt });
    // marks and a mixed-in plain column, as a real European invoice prints them
    var EU = await pr({ rows: [['Bolt', '12', '2,50 EUR', '30,00 EUR'], ['Nut', '3', '1.000,25 EUR', '3.000,75 EUR'], ['Washer', '105', '0,10 EUR', '10,50 EUR']], totals: ['', '', '3.041,25 EUR'], header: HDR }), EUp = await pr({ rows: [['Bolt', '12', 'EUR 2,50', 'EUR 30,00'], ['Nut', '3', 'EUR 1.000,25', 'EUR 3.000,75'], ['Washer', '105', 'EUR 0,10', 'EUR 10,50']], totals: ['', '', 'EUR 3.041,25'], header: HDR });
    check('R11', 'marked-comma-figures', 'a comma figure with a mark after (9,99 EUR) or before (EUR 9,99) is a number with the mark kept (cur=EUR): ADDS_UP on both pages', EU.verdict === 'ADDS_UP' && EUp.verdict === 'ADDS_UP' && EU.style === 'comma' && G(EU, 'D4').cur === 'EUR' && near(G(EU, 'D4').v, 3000.75) && G(EUp, 'D4').cur === 'EUR' && near(G(EUp, 'D4').v, 3000.75), { eu: EU.verdict, eup: EUp.verdict });
    var bad = await pr({ rows: CROWS, totals: ['', '1.002,85', '3.041,26'], header: HDR });
    check('R11', 'wrong-total-says-no', 'the witness can say NO: the comma page with one total off by one cent is DOES_NOT_ADD_UP and names D7 (a style does not make a total pass)', bad.verdict === 'DOES_NOT_ADD_UP' && /D7/.test(bad.reason), { verdict: bad.verdict, reason: bad.reason });
    // BOTH styles on one page: refused by name, nothing read, nothing guessed
    var MX = await pr({ rows: [['Bolt', '12', '2,50', '30,00'], ['Nut', '3', '1,000.25', '3,000.75'], ['Washer', '105', '0,10', '10,50']], totals: ['', '', '3.041,25'], header: HDR });
    check('R11', 'mixed-refused-by-name', 'a page whose number columns hold figures of BOTH styles (2,50 and 1,000.25) is refused: style=mixed-refused, INCONCLUSIVE (never ADDS_UP), the reason names the two styles, no cell is read', MX.style === 'mixed-refused' && MX.verdict === 'INCONCLUSIVE' && MX.ok === false && /two number styles/.test(MX.reason) && Object.keys(MX.sheet).length === 0, { style: MX.style, verdict: MX.verdict, reason: MX.reason, cells: Object.keys(MX.sheet).length });
    // an ambiguous figure (1,234 / 1.234) follows the style the unambiguous ones decide
    var AC = await pr({ rows: [['Bolt', '1.000', '2,50', '2.500,00'], ['Nut', '3', '1,00', '3,00']], totals: ['', '', '2.503,00'], header: HDR }), AD = await pr({ rows: [['Bolt', '1,000', '2.50', '2,500.00'], ['Nut', '3', '1.00', '3.00']], totals: ['', '', '2,503.00'], header: HDR });
    check('R11', 'ambiguous-follows-the-style', 'the SAME spelling reads differently by page: 1.000 is 1000 on a comma page (style=comma) and 1,000 is 1000 on a dot page (style=dot); both pages ADD_UP', AC.style === 'comma' && near(G(AC, 'B3').v, 1000) && AD.style === 'dot' && near(G(AD, 'B3').v, 1000) && AC.verdict === 'ADDS_UP' && AD.verdict === 'ADDS_UP', { ac: [AC.style, G(AC, 'B3').v, AC.verdict], ad: [AD.style, G(AD, 'B3').v, AD.verdict] });
    var UN = await pr({ rows: [['Bolt', '1,234', '5.678'], ['Nut', '2,345', '6.789']], totals: ['', ''], header: ['Qty', 'Price'] });
    check('R11', 'nothing-decides-keeps-today', 'a page whose only figures are ambiguous (1,234  5.678) decides NOTHING: style=undecided and it is read exactly as before (dot: 1,234 = 1234, 5.678 = 5.678) - never a guess that changes today\'s reading', UN.style === 'undecided' && near(G(UN, 'B3').v, 1234) && near(G(UN, 'C3').v, 5.678), { style: UN.style, b3: G(UN, 'B3'), c3: G(UN, 'C3') });
    // the pre-fill of the ERP drop (§34) on a comma page: the same proof as the dot page, the engine gets exact decimal strings
    var IC = await pr({ rows: [['Bolt', '12', '2,50', '30,00'], ['Nut', '3', '1.000,25', '3.000,75'], ['Washer', '105', '0,10', '10,50']], totals: ['', '', '3.041,25'], header: HDR }), sg = DM.suggest(SDR, IC), sgD = DM.suggest(SDR, D);
    var vals = DM.cells({ kind: 'invoice', lines: { from: 3, to: 5, cols: { product: 'A', qty: 'B', price: 'C', amount: 'D' } } }, IC);
    check('R11', 'prefill-proved-comma', 'DoorMarks.suggest proves qty x price = amount and the subtotal D7 through the comma style exactly as for the dot page, and the engine receives "1000.25" (not "1.000,25")', !!sg && !!sgD && J(sg) === J(sgD) && sg.amount === 'D' && sg.subtotal === 'D7' && !!vals && J(vals).indexOf('"1000.25"') >= 0 && J(vals).indexOf('1.000,25') < 0, { sg: sg, sgD: sgD, vals: vals && J(vals).slice(0, 200) });
    var wb = RR.toWorkbook(XLSX, EU), ws = wb.Sheets.Report;
    check('R11', 'workbook-number', 'in the .xlsx the comma figure is a NUMBER cell (t=n, v=1000.25) with the mark kept in its format; the cell is not the text "1.000,25 EUR"', ws.C4 && ws.C4.t === 'n' && ws.C4.v === 1000.25 && /EUR/.test(ws.C4.z), ws.C4);
  });


  await guard('R12', async function () {
    // R12 names the issue: two figures that collided in one cell ("2.50 30.00") and a quantity printed with its unit ("12 kg") were TEXT, so the price / amount columns held no numbers and the table was never judged.
    //   Items are made here in page points (the reader is pure: it takes the runs a PDF page gives); a right edge per figure, 5 pt a character, 10 pt type.
    var it = function (t, x1, base, w) { return { s: t, x0: x1 - (w || t.length * 5), x1: x1, base: base, h: 10, top: base - 8, bot: base + 2 }; };
    var page = function (rows) { var items = []; rows.forEach(function (r, i) { r.forEach(function (c) { items.push(it(c[0], c[1], 100 + 14 * i, c[2])); }); }); return [items]; };
    var read = function (rows) { var logged = [], l0 = console.log; console.log = function (x) { logged.push(String(x)); }; var Rd = RR.read(page(rows)); console.log = l0; Rd.logLine = logged.filter(function (x) { return x.indexOf('§SHEET_READER') === 0; })[0] || ''; return Rd; };
    var G = function (Rd, a) { return Rd.sheet[a] || {}; }, cellsOf = function (Rd) { return Object.keys(Rd.sheet).map(function (a) { return a + '=' + Rd.sheet[a].text; }).join('|'); };
    var HB = [['Item', 70], ['Qty', 320], ['Unit price Amount', 470, 110]];   // one header cell stands over BOTH figure columns: the band-making joins them
    var BODY = [[['Bolt', 70], ['12', 310], ['2.50', 400], ['30.00', 466]], [['Nut', 70], ['3', 310], ['1,000.25', 400], ['3,000.75', 466]], [['Washer', 70], ['105', 310], ['0.10', 400], ['10.50', 466]]], TOT = [['Total', 70], ['3,041.25', 466]];
    var M = read([HB].concat(BODY, [TOT])), CLEAN = read([[['Item', 70], ['Qty', 320], ['Price', 400], ['Amount', 466]]].concat(BODY, [TOT]));
    var sumD = M.checks.filter(function (c) { return c.kind === 'SUM' && c.ok && c.cell === 'D5' && c.range === 'D2:D4'; });
    check('R12', 'merged-split', 'price and amount that shared one cell are read as TWO numbers each (C2 2.50, D2 30.00, C3 1000.25, D3 3000.75, C4 0.10, D4 10.50, exact), the total D5 = SUM(D2:D4) = 3,041.25 is found by the engine\'s own sum: ADDS_UP; the log says mergedSplit=3 mergedKept=0',
      M.verdict === 'ADDS_UP' && sumD.length === 1 && near(G(M, 'C2').v, 2.5) && near(G(M, 'D2').v, 30) && near(G(M, 'C3').v, 1000.25) && near(G(M, 'D3').v, 3000.75) && near(G(M, 'C4').v, 0.1) && near(G(M, 'D4').v, 10.5) && G(M, 'D5').t === 'n' && / mergedSplit=3 mergedKept=0 /.test(M.logLine), { verdict: M.verdict, reason: M.reason, cells: cellsOf(M), log: M.logLine.slice(0, 200) });
    check('R12', 'same-as-clean-layout', 'the cut reads what a layout that was never joined reads: the same cells, values and checks as the same figures under two header cells (Price, Amount) apart from the one header cell', CLEAN.verdict === 'ADDS_UP' && ['A2', 'B2', 'C2', 'D2', 'A3', 'C3', 'D3', 'A4', 'C4', 'D4', 'A5', 'D5'].every(function (a) { return G(CLEAN, a).text === G(M, a).text && G(CLEAN, a).t === G(M, a).t; }) && J(CLEAN.checks.map(function (c) { return [c.kind, c.cell, c.range, c.printed]; })) === J(M.checks.map(function (c) { return [c.kind, c.cell, c.range, c.printed]; })), { m: cellsOf(M), c: cellsOf(CLEAN) });
    var bad = read([HB].concat(BODY, [[['Total', 70], ['1,002.85', 400], ['3,041.26', 466]]]));   // two totals, one off by a cent (a lone wrong total is not recognised as a total at all: the reader's existing rule)
    check('R12', 'wrong-total-says-no', 'the witness can say NO: the same table with the total off by one cent is DOES_NOT_ADD_UP and names D5 (a split does not make a total pass)', bad.verdict === 'DOES_NOT_ADD_UP' && /D5/.test(bad.reason), { verdict: bad.verdict, reason: bad.reason });
    var sg = DM.suggest(SDR, M);
    check('R12', 'prefill-proved-through-the-split', 'DoorMarks.suggest proves the line table through the split: qty B x price C = amount D on every row and the subtotal D5 (it proved nothing while price and amount were one text cell)', !!sg && sg.amount === 'D' && sg.subtotal === 'D5' && J(sg.pair) === J(['B', 'C']), sg);
    // one cell of TWO runs three points apart (a cell of one price and one amount); the other rows' figures are further apart
    var P = function (p, a, n, q) { return [[n, 70], [q, 320], [p, 420], [a, 463]]; };
    var C2 = read([[['Item', 70], ['Qty', 320], ['Price Amount', 463, 80]], P('12.50', '1,250.00', 'Bolt', '100'), P('25.00', '2,500.00', 'Nut', '20'), P('10.00', '100.00', 'Washer', '3'), [['Total', 70], ['3,850.00', 463]]]);
    check('R12', 'two-runs-one-cell', 'a cell made of two figure runs (12.50 then 1,250.00, 3 pt apart) is taken apart: C2 12.50, D2 1250.00, C3 25.00, D3 2500.00 and the row whose figures were already apart (10.00, 100.00) reads the same, in the same columns; D5 = 3,850.00 adds up: ADDS_UP, mergedSplit=3 (the three rows shared one band)',
      C2.verdict === 'ADDS_UP' && near(G(C2, 'C2').v, 12.5) && near(G(C2, 'D2').v, 1250) && near(G(C2, 'C3').v, 25) && near(G(C2, 'D3').v, 2500) && near(G(C2, 'C4').v, 10) && near(G(C2, 'D4').v, 100) && /mergedSplit=3 /.test(C2.logLine), { verdict: C2.verdict, cells: cellsOf(C2), log: C2.logLine.slice(0, 200) });
    // REFUSED: a band whose figures do not fall one to a piece. Row 4 prints THREE figures where the others print two: two of them (5, 1.5) fall in one piece.
    var B2 = read([HB, BODY[0], BODY[1], [['Gear', 70], ['7', 310], ['5', 384], ['1.5', 406], ['5.00', 466]], TOT]), B3 = read([HB, BODY[0], BODY[1], [['Gear', 70], ['7', 310], ['99,999.00', 440], ['5.00', 466]], TOT]);
    check('R12', 'one-band-refused', 'two figures that would land in ONE band are not split: with a row of three figures (5, 1.5, 5.00 against columns of two) or a figure running into the next (99,999.00 then 5.00), NO cell of the table is cut: C2 stays the text "2.50 30.00", the stuck cells stay text, mergedSplit=0, mergedKept counts them (>= 1), nothing is ADDS_UP',
      [B2, B3].every(function (Rd) { return G(Rd, 'C2').text === '2.50 30.00' && G(Rd, 'C2').t === 's' && / mergedSplit=0 /.test(Rd.logLine) && Number((/ mergedKept=(\d+) /.exec(Rd.logLine) || [0, 0])[1]) >= 1 && Rd.verdict !== 'ADDS_UP'; }) && G(B2, 'C4').text === '5 1.5 5.00', { b2: cellsOf(B2), b3: cellsOf(B3), l2: B2.logLine.slice(0, 220), l3: B3.logLine.slice(0, 220) });
    var SR = read([HB, [['Bolt', 70], ['12', 310], ['2.50 30.00', 466, 52]], [['Nut', 70], ['3', 310], ['1,000.25 3,000.75', 466, 85]], [['Washer', 70], ['105', 310], ['0.10 10.50', 466, 50]], TOT]);
    check('R12', 'one-run-kept-and-counted', 'two figures printed as ONE run ("2.50 30.00" in a single string) cannot be taken apart (the writer edits whole runs): the cell stays text and the log counts it: mergedKept=3, mergedSplit=0', G(SR, 'C2').text === '2.50 30.00' && G(SR, 'C2').t === 's' && / mergedSplit=0 mergedKept=3 /.test(SR.logLine), { cells: cellsOf(SR), log: SR.logLine.slice(0, 220) });
    var plainLine = read([[['Item', 70], ['Qty', 320], ['Price', 400], ['Amount', 466]]].concat(BODY, [TOT])).logLine;
    check('R12', 'nothing-to-split-nothing-changes', 'a table with no merged figure and no unit logs mergedSplit=0 mergedKept=0 units=0 and reads exactly as before (the 63 earlier claims stay green; this one says the counts are really printed)', / mergedSplit=0 mergedKept=0 units=0 /.test(plainLine), plainLine.slice(0, 220));
    // ── a quantity with a unit
    var UROWS = [[['Item', 70], ['Qty', 320], ['Amount', 466]], [['Bolt', 70], ['12 kg', 320], ['30.00', 466]], [['Nut', 70], ['3 kg', 320], ['9.00', 466]], [['Washer', 70], ['105 kg', 320], ['11.50', 466]], [['Total', 70], ['120 kg', 320], ['50.50', 466]]];
    var U = read(UROWS);
    check('R12', 'unit-is-a-number-and-kept', '"12 kg" / "3 kg" / "105 kg" in a number column are NUMBERS (12, 3, 105) with the unit kept per cell (unit = kg, the text as printed); their total "120 kg" adds up (SUM(B2:B4) = B5, the engine\'s own sum): ADDS_UP; the log says units=4',
      U.verdict === 'ADDS_UP' && ['B2', 'B3', 'B4', 'B5'].every(function (a) { return G(U, a).t === 'n' && G(U, a).unit === 'kg'; }) && G(U, 'B2').v === 12 && G(U, 'B4').v === 105 && G(U, 'B2').text === '12 kg' && U.checks.some(function (c) { return c.kind === 'SUM' && c.ok && c.cell === 'B5' && c.range === 'B2:B4'; }) && G(U, 'C2').unit === undefined && / units=4 /.test(U.logLine), { verdict: U.verdict, cells: cellsOf(U) });
    var forms = [['1.00 kg', '1.00', 'kg'], ['2 Stk', '2', 'Stk'], ['2 Stk.', '2', 'Stk.'], ['3 pcs', '3', 'pcs'], ['10 m2', '10', 'm2'], ['10 m²', '10', 'm²'], ['1 h', '1', 'h'], ['5kg', '5', 'kg'], ['1,234.50 l', '1234.50', 'l'], ['-2.5 m', '-2.5', 'm'], ['(5) kg', '-5', 'kg']];
    var badUnit = forms.filter(function (f) { var n = RR.parseNum(f[0]); return !n || n.d !== f[1] || n.unit !== f[2] || typeof n.d !== 'string'; }).map(function (f) { return f[0] + ' -> ' + J(RR.parseNum(f[0])); });
    check('R12', 'unit-forms', 'every form of the unit table is a number with its exact decimal STRING and its unit kept (' + (forms.length - badUnit.length) + ' of ' + forms.length + ': kg, Stk, Stk., pcs, m2, m², h, no space, grouped, signed, bracketed)', badUnit.length === 0, badUnit.slice(0, 4));
    var notUnit = ['3 xyz', 'A-1.2b', '12 PCS', '2 widgets', '1.00 kgs', '12 Stkx', 'kg', '5 k g', '12 x'].filter(function (t) { return RR.parseNum(t) !== null; });
    check('R12', 'not-any-letters', 'the unit is DATA, not any letters: "3 xyz", "A-1.2b", "12 PCS" (a word the table does not hold), "2 widgets", "1.00 kgs", a unit alone and a stray letter are NOT numbers (' + (9 - notUnit.length) + ' of 9 refused)', notUnit.length === 0, notUnit);
    var LAB = read([[['Part', 90], ['Note', 230], ['Weight', 430]], [['A-1.2b', 90], ['2.00 kg', 235], ['x', 430]], [['Cover', 90], ['1 Stk', 225], ['y', 430]], [['B-7', 90], ['3 xyz', 225], ['z', 430]]]);
    check('R12', 'unit-outside-number-column-stays-text', 'a drawing\'s labels in a TEXT column ("2.00 kg", "1 Stk": left-aligned, no number column) stay text, no unit is kept, units=0; "A-1.2b" and "3 xyz" stay text', ['B2', 'B3', 'B4'].every(function (a) { return G(LAB, a).t === 's' && G(LAB, a).unit === undefined; }) && G(LAB, 'A2').t === 's' && / units=0 /.test(LAB.logLine), { cells: cellsOf(LAB), log: LAB.logLine.slice(0, 200) });
    var Uw = read(UROWS.slice(0, 4).concat([[['Total', 70], ['121 kg', 320], ['50.50', 466]]]));
    check('R12', 'unit-wrong-total-says-no', 'the witness can say NO through a unit: the same table with the quantity total 121 kg (not 120) is DOES_NOT_ADD_UP and names B5', Uw.verdict === 'DOES_NOT_ADD_UP' && /B5/.test(Uw.reason), { verdict: Uw.verdict, reason: Uw.reason });
    var UP = [[['Item', 70], ['Qty', 320], ['Price', 400], ['Amount', 466]], [['Bolt', 70], ['12 pcs', 320], ['2.50', 400], ['30.00', 466]], [['Nut', 70], ['3 pcs', 320], ['1,000.25', 400], ['3,000.75', 466]], [['Washer', 70], ['105 pcs', 320], ['0.10', 400], ['10.50', 466]], [['Total', 70], ['3,041.25', 466]]];
    var UPR = read(UP), sgU = DM.suggest(SDR, UPR), vals = DM.cells ? DM.cells({ kind: 'invoice', lines: { from: 2, to: 4, cols: { product: 'A', qty: 'B', price: 'C', amount: 'D' } } }, UPR) : null;
    check('R12', 'prefill-proved-through-the-unit', 'DoorMarks.suggest proves qty (12 pcs, 3 pcs, 105 pcs) x price = amount and the subtotal D5 through the unit, and the engine receives the quantity as the exact decimal string "12" (not "12 pcs")', !!sgU && sgU.amount === 'D' && sgU.subtotal === 'D5' && J(sgU.pair) === J(['B', 'C']) && !!vals && vals.B2 === '12' && vals.B3 === '3' && vals.B4 === '105', { sg: sgU, vals: vals });
    // a unit must agree between a column's rows and the total under them: a net total sitting in a quantity column ("1 Stk" above a bare 1.00) is not the sum of the quantities, only an equal figure (seen on a real public invoice)
    var HQ = [['Item', 70], ['Qty', 320], ['Amount', 466]], UC = read([HQ, [['Bolt', 70], ['1 Stk', 320], ['1.00', 466]], [], [['Total', 70], ['1.00', 320], ['0.00', 466]]]), UCok = read([HQ, [['Bolt', 70], ['1 Stk', 320], ['1.00', 466]], [], [['Total', 70], ['1 Stk', 320], ['1.00', 466]]]);
    check('R12', 'unit-must-agree-with-its-total', 'a bare 1.00 under "1 Stk" is NOT a total of the quantities (the equal figure is a coincidence): no SUM on column B, so the table is INCONCLUSIVE - never a "your total is wrong" on the amount column beside it; the same table with the total printed "1 Stk" is ADDS_UP through B and C (the rule is not refuse-everything)',
      UC.verdict === 'INCONCLUSIVE' && !UC.checks.some(function (c) { return c.cell === 'B4'; }) && UCok.verdict === 'ADDS_UP' && UCok.checks.some(function (c) { return c.kind === 'SUM' && c.cell === 'B4' && c.ok; }) && UCok.checks.some(function (c) { return c.kind === 'SUM' && c.cell === 'C4' && c.ok; }), { uc: UC.verdict, ucChecks: UC.checks.map(function (c) { return c.cell; }), ok: UCok.verdict, okChecks: UCok.checks.map(function (c) { return c.cell + c.ok; }) });
    var wbU = RR.toWorkbook(XLSX, U).Sheets.Report;
    check('R12', 'workbook-keeps-the-unit', 'in the .xlsx the quantity is a NUMBER cell (t=n, v=12) whose format carries the unit ("# ##0.00 kg" as printed: #,##0.00" kg"); a cell with no unit keeps #,##0.00', wbU.B2 && wbU.B2.t === 'n' && wbU.B2.v === 12 && /kg/.test(wbU.B2.z) && wbU.C2.z === '#,##0.00', [wbU.B2, wbU.C2]);
  });

  if (process.env.SREAD_MUTANTS === '1' && !MUTANT) {
    var src = fs.readFileSync(ENGINE, 'utf8'), killed = 0;
    var MUT = [
      { name: 'M1-blank-rows-dropped', kills: 'R1', from: '/*MUT-BLANK*/', to: 'step = 1;' },
      { name: 'M2-brackets-not-negative', kills: 'R2', from: 'm[1] /*MUT-BRACKET*/', to: 'false' },
      { name: 'M3-sums-not-compared', kills: 'R3', from: '/*MUT-SUM*/ Math.abs(p - s) < tol', to: 'true' },
      { name: 'M4-boxes-shifted-a-row', kills: 'R4', from: '[g.x0, g.top /*MUT-BOX*/, g.x1, g.bot]', to: '[g.x0, g.top + 12.75, g.x1, g.bot + 12.75]' },
      { name: 'M5-column-dropped-on-write', kills: 'R6', from: '/*MUT-XLSX*/', to: 'if (rc[0] === 4) return;' },
      { name: 'M8-stale-row-passed-over', kills: 'R3', from: '/*MUT-ROWBAD*/ block.length >= 5 ? Math.max(1, Math.floor(block.length * 0.05)) : 0', to: '0' },
      { name: 'M6-apart-header-not-joined', kills: 'R9', from: '/*MUT-WEAK*/ while (bands.length > maxCells)', to: 'while (false)' },
      { name: 'M7-touching-columns-not-split', kills: 'R9', from: '/*MUT-SPLIT*/ if (', to: 'if (false && ' },
      { name: 'M9-currency-rule-off', kills: 'R10', from: 'var mark = /*MUT-CURRENCY*/ stripMark(t)', to: 'var mark = null' },
      { name: 'M10-mark-not-kept', kills: 'R10', from: '/*MUT-CURKEEP*/ if (n && n.cur)', to: 'if (false)' },
      { name: 'M11-style-decision-off-always-dot', kills: 'R11', from: 'var e = /*MUT-STYLE*/ styleEvidence(x);', to: 'var e = null;' },
      { name: 'M12-mixed-not-refused', kills: 'R11', from: "dot && comma ? /*MUT-MIXED*/ 'mixed-refused' :", to: "dot && comma ? 'comma' :" },
      { name: 'M14-merged-split-off', kills: 'R12', from: 'if (firstFig.length && /*MUT-MERGED*/ true) {', to: 'if (false) {' },
      { name: 'M15-split-made-even-when-two-figures-fall-in-one-band', kills: 'R12', from: 'if (k < 0 || /*MUT-ONEBAND*/ seen[k]) return false;', to: 'if (k < 0) return false;' },
      { name: 'M16-unit-not-kept', kills: 'R12', from: '{ /*MUT-UNITKEEP*/ sheet[a].unit = n.unit;', to: '{ ' },
      { name: 'M17-unit-accepted-outside-a-number-column', kills: 'R12', from: 'if (n && n.unit && /*MUT-UNITCOL*/ !numCol[g.col]) n = null;', to: '' },
      { name: 'M18-unit-is-any-letters', kills: 'R12', from: '/*MUT-ANYUNIT*/', to: "var AM = /^(.*\\d\\)?)(\\s?)([A-Za-z][A-Za-z0-9.]*)$/.exec(t); if (AM && /^[(-]{0,2}\\d/.test(AM[1])) return { core: AM[1], unit: AM[3], uk: { sep: AM[2] } };" },
      { name: 'M19-unit-disagreement-with-the-total-ignored', kills: 'R12', from: 'if (/*MUT-UNITSUM*/ Object.keys(us).length > 1) return null;', to: '' },
      { name: 'M13-ambiguous-read-as-dot-on-a-comma-page', kills: 'R11', from: "style === 'comma' ? /*MUT-AMBIG*/ parseAs(u, 'comma') :", to: "style === 'comma' ? (parseAs(u, 'dot') || parseAs(u, 'comma')) :" }
    ];
    MUT.forEach(function (m) {
      var n = src.split(m.from).length - 1;
      if (n !== 1) { say('§SREAD-MUTANT name=' + m.name + ' NOT-APPLIED matches=' + n); return; }
      var f = path.join(os.tmpdir(), 'sread_' + process.pid + '_' + m.name + '.js'); fs.writeFileSync(f, src.replace(m.from, m.to));
      var out = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { SREAD_ENGINE: f, SREAD_MUTANT: m.name, SREAD_MUTANTS: '' }), encoding: 'utf8' }).stdout || '';
      fs.unlinkSync(f);
      var line = (out.split('\n').filter(function (l) { return l.indexOf('§SREAD-' + m.kills + ' verdict=') === 0; })[0] || 'no verdict line (crash)'), k = /verdict=FAIL/.test(line) && !/key=crash FAIL/.test(out);
      if (k) killed++; say('§SREAD-MUTANT name=' + m.name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"');
    });
    say('§SREAD-MUTANTS killed=' + killed + '/' + MUT.length); ALL.judged++; if (killed !== MUT.length) ALL.failed++;
  }
  var inc = Object.keys(CASES).filter(function (c) { return !CASES[c].judged; }), none = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12'].filter(function (c) { return !CASES[c]; });
  say('§SREAD-VERDICT ' + (ALL.failed ? 'FAIL' : none.length || inc.length ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (none.length ? ' notJudged=' + none.join(',') : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  process.exit(ALL.failed ? 1 : none.length ? 2 : 0);
})().catch(function (e) { console.log('§SREAD-VERDICT FAIL crash ' + (e && e.stack || e)); process.exit(3); });
