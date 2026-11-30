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
//   R12 QUANTITY x PRICE (SHEET_FRONT_DOOR §36.5 lever R-D): in the rows of a block whose total HELD, two columns whose product is the summed column on EVERY row where all three print (to the amount's decimals, half up),
//   R13 TOTAL BELOW A SUBTOTAL (SHEET_FRONT_DOOR §45 R-C): below a proved SUM, a figure of the same column equal to it, or to it plus / minus the figures printed between (a tax line, two rates, a discount), is a formula of them, only as printed in exact decimals; zero figures add as +; two sign choices that both hold = nothing claimed; a relation that does not hold is no check at all -> the sample invoice's grand total never followed an edit
//                 on >= 2 rows with an amount, neither factor 1 on every row, are quantity and price: a column of single digits (equal edges: never a number column) becomes numbers, the invoice pre-fill is proved through it;
//                 one failing row, a column of 1s, one line, two pairs that both hold, or an unproved total prove NOTHING -> a quantity read as a code, so no real invoice's pre-fill could ever be proved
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
    check('R9', 'limit-honest', 'a layout the reader cannot rebuild is not reported as ADDS_UP', S.R.verdict !== 'ADDS_UP' && Ge.R.verdict !== 'ADDS_UP', { showcase: S.R.verdict, geometry: Ge.R.verdict });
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
    // R12 names the issue: a column of single-digit quantities is read as CODES (equal left and right edges), so no quantity x price was ever proved on a real invoice. The proof is arithmetic, not alignment.
    var G = function (Rd, a) { return Rd.sheet[a] || {}; };
    var logged = []; var l0 = console.log; console.log = function (x) { logged.push(String(x)); };
    var pr = async function (o) { var d = await PO.open(pdfjs, TF.ledger(Object.assign({ exact: true }, o))); return RR.read(d.items); }, prods = function (Rd) { return Rd.checks.filter(function (c) { return c.kind === 'PROD'; }); };
    var HDR = ['Qty', 'Price', 'Amount'];
    var M = await pr({ rows: [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.75'], ['Washer', '5', '0.10', '0.50']], totals: ['', '', '29.25'], header: HDR });
    console.log = l0;
    var line = logged.filter(function (x) { return x.indexOf('§SHEET_READER') === 0; });
    check('R12', 'single-digit-quantity-proved', 'a column of single digits (2 3 5: equal edges, never a number column) next to prices and amounts is proved by the product: B3:B5 are NUMBER cells (2, 3, 5), one PROD check "D = B x C" over rows 3,4,5; the total still ADDS_UP (SUM D3:D5 = D7 = 29.25)', M.verdict === 'ADDS_UP' && ['B3', 'B4', 'B5'].every(function (a, i) { return G(M, a).t === 'n' && G(M, a).v === [2, 3, 5][i]; }) && prods(M).length === 1 && prods(M)[0].formula === 'D = B x C' && J(prods(M)[0].body) === '[3,4,5]' && M.checks.some(function (c) { return c.kind === 'SUM' && c.ok && c.cell === 'D7' && c.range === 'D3:D5'; }), { verdict: M.verdict, b: [G(M, 'B3'), G(M, 'B4')], prods: prods(M) });
    check('R12', 'nothing-else-changes', 'only the proved column\'s codes became numbers: the labels stay text, the header "Qty" stays text, price and amount cells are the numbers they were (3 retyped cells, nothing else)', ['A1', 'A2', 'B2', 'C2', 'D2', 'A3', 'A4', 'A5', 'A7'].every(function (a) { return G(M, a).t === 's'; }) && ['C3', 'C4', 'C5', 'D3', 'D4', 'D5', 'D7'].every(function (a) { return G(M, a).t === 'n'; }) && M.stats.prodCells === 3 && M.stats.prodTables === 1, { stats: M.stats });
    check('R12', 'prefill-proved', 'DoorMarks.suggest proves the line table through it (the HEADLINE of R-D): amount D, pair [B, C], subtotal D7, rows 3-5 - a quantity read as a code could never be proved', (function () { var sg = DM.suggest(SDR, M); return !!sg && sg.amount === 'D' && J(sg.pair) === '["B","C"]' && sg.subtotal === 'D7' && sg.from === 3 && sg.to === 5; })(), DM.suggest(SDR, M));
    check('R12', 'engine-gets-decimal-strings', 'the engine receives the proved quantities as exact decimal strings ("2","3","5") next to the prices "12.50" - not codes with a different type', (function () { var v = DM.cells({ kind: 'invoice', lines: { from: 3, to: 5, cols: { product: 'A', qty: 'B', price: 'C', amount: 'D' } } }, M); return J(v).indexOf('"B3":"2"') >= 0 && J(v).indexOf('"C3":"12.50"') >= 0 && J(v).indexOf('"B5":"5"') >= 0; })(), DM.cells({ kind: 'invoice', lines: { from: 3, to: 5, cols: { product: 'A', qty: 'B', price: 'C', amount: 'D' } } }, M));
    check('R12', 'proof-in-the-log', 'the shipped §SHEET_READER line says it: prodTables=1 prodCells=3 prodAmbiguous=0 (the evidence a later session reads instead of re-measuring)', line.length === 1 && / prodTables=1 prodCells=3 prodAmbiguous=0 /.test(line[0]), line);
    var F = await pr({ rows: [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.80'], ['Washer', '5', '0.10', '0.50']], totals: ['', '', '29.30'], header: HDR });
    check('R12', 'one-failing-row-proves-nothing', 'one row off (Nut 3 x 1.25 prints 3.80, the total follows the print: 29.30 ADDS_UP): NO product is proved, B3:B5 stay codes, no PROD check - a relation that fails on a row is not repaired and not half-believed', F.verdict === 'ADDS_UP' && prods(F).length === 0 && ['B3', 'B4', 'B5'].every(function (a) { return G(F, a).t === 's'; }) && !DM.suggest(SDR, F), { verdict: F.verdict, prods: prods(F).length, b3: G(F, 'B3') });
    var O = await pr({ rows: [['Bolt', '1', '12.50', '12.50'], ['Nut', '1', '1.25', '1.25'], ['Washer', '1', '0.10', '0.10']], totals: ['', '', '13.85'], header: HDR });
    check('R12', 'a-column-of-ones-proves-nothing', 'a column of 1s (1 x price = amount on every row holds for ANY price) proves nothing: no PROD, the 1s stay codes', O.verdict === 'ADDS_UP' && prods(O).length === 0 && ['B3', 'B4', 'B5'].every(function (a) { return G(O, a).t === 's'; }), { prods: prods(O).length, b3: G(O, 'B3') });
    var L = await pr({ rows: [['Bolt', '2', '12.50', '25.00']], totals: ['', '', '25.00'], header: HDR });
    check('R12', 'one-line-proves-nothing', 'one line (2 x 12.50 = 25.00, total 25.00) is one row of evidence, not two: no PROD, the 2 stays a code', L.verdict === 'ADDS_UP' && prods(L).length === 0 && G(L, 'B3').t === 's', { verdict: L.verdict, prods: prods(L).length, b3: G(L, 'B3') });
    var H = await pr({ rows: [['Gasket', '3', '0.125', '0.38'], ['Pin', '2', '0.333', '0.67']], totals: ['', '', '1.05'], header: HDR });
    check('R12', 'half-up-to-the-amount-decimals', 'the product is compared to the amount\'s decimals, half up: 3 x 0.125 = 0.375 prints 0.38 and 2 x 0.333 = 0.666 prints 0.67 (a truncating rule says 0.37 / 0.66): proved, B3, B4 numbers', H.verdict === 'ADDS_UP' && prods(H).length === 1 && G(H, 'B3').t === 'n' && G(H, 'B4').t === 'n', { verdict: H.verdict, prods: prods(H).length, b3: G(H, 'B3') });
    var A = await pr({ rows: [['Bolt', '2', '12.50', '12.50', '25.00'], ['Nut', '3', '1.25', '1.25', '3.75'], ['Washer', '5', '0.10', '0.10', '0.50']], totals: ['', '', '', '29.25'], header: ['Qty', 'Price', 'Net', 'Amount'] });
    check('R12', 'two-pairs-hold-proves-nothing', 'price and net price are the same column of figures, so Qty x Price and Qty x Net BOTH give the amount: which one is the price is not on the page - nothing is guessed: no PROD, the quantities stay codes, the stat says prodAmbiguous=1', A.verdict === 'ADDS_UP' && prods(A).length === 0 && A.stats.prodAmbiguous === 1 && G(A, 'B3').t === 's', { verdict: A.verdict, prods: prods(A).length, amb: A.stats.prodAmbiguous });
    var U = await pr({ rows: [['Bolt', '2', '12.50', '25.00', '25.00'], ['Nut', '3', '1.25', '3.75', '3.75'], ['Washer', '5', '0.10', '0.50', '0.50']], totals: ['', '', '29.25', '30.25'], header: ['Qty', 'Price', 'Amount', 'Again'] });
    check('R12', 'only-a-proved-total', 'a block whose total did NOT hold is never looked at: column E (a copy of the amount whose printed total is 30.25 for rows summing 29.25) gets no PROD; column D, whose total held, gets exactly one', U.checks.some(function (c) { return c.kind === 'SUM' && c.cell === 'E7' && !c.ok; }) && prods(U).length === 1 && prods(U)[0].target === 'D', { checks: U.checks.map(function (c) { return c.kind + ':' + (c.cell || c.target) + ':' + c.ok; }) });
    var W = await pr({ rows: [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.75'], ['Washer', '5', '0.10', '0.50']], totals: ['', '', '29.35'], header: HDR });
    check('R12', 'no-proved-total-nothing-changes', 'a table whose total is wrong (29.35 for 29.25) has NO proved block: the quantities stay codes, no PROD (the reader does not say which of the figures is right)', W.verdict !== 'ADDS_UP' && prods(W).length === 0 && G(W, 'B3').t === 's', { verdict: W.verdict, prods: prods(W).length });
    var DS = await pr({ rows: [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.75'], ['Free', '4', '0.00', '-']], totals: ['', '', '28.75'], header: HDR });
    check('R12', 'a-dash-amount-is-not-an-amount', 'a printed dash (a zero shown as "-") is not an amount to multiply to: the read does not crash (a corpus sweep found it did), the other two rows still prove the product, the dash row\'s quantity stays a code', DS.verdict === 'ADDS_UP' && prods(DS).length === 1 && G(DS, 'B5').t === 's' && G(DS, 'B3').t === 'n', { verdict: DS.verdict, prods: prods(DS).length, b5: G(DS, 'B5') });
    var N = await pr({ rows: [['Bolt', '12', '2.50', '30.00'], ['Nut', '3', '1.00', '3.00'], ['Washer', '105', '0.10', '10.50']], totals: ['', '', '43.50'], header: HDR });
    check('R12', 'already-numbers-keep-the-relation', 'a quantity column that was ALREADY a number column (12 3 105: different widths) keeps its cells and still gets the relation (so an edit can follow): PROD "D = B x C", prodCells=0, the pre-fill is proved as before', N.verdict === 'ADDS_UP' && prods(N).length === 1 && N.stats.prodCells === 0 && !!DM.suggest(SDR, N), { verdict: N.verdict, prods: prods(N).length, cells: N.stats.prodCells });
  });

  // R13 (SHEET_FRONT_DOOR §45 R-C): a total below a proved subtotal is a FORMULA of it (+ / - the figures printed between), only as printed, in exact decimals. Names the issue: on the sample invoice the page edited a line and the
  //   subtotal followed but the grand total did not (E12 stayed), because the reader proved ONE formula, SUM:E11.
  await guard('R13', async function () {
    var logged = [], l0 = console.log; console.log = function (x) { logged.push(String(x)); };
    var HDR = ['Qty', 'Price', 'Amount'], ROWS = [['Bolt', '2', '12.50', '25.00'], ['Nut', '3', '1.25', '3.75'], ['Washer', '5', '0.10', '0.50']];
    var mk = async function (tail, o) { var d = await PO.open(pdfjs, TF.ledger(Object.assign({ exact: true, rows: ROWS, totals: ['', '', '29.25'], totalLabel: 'Subtotal', header: HDR, tail: tail }, o || {}))); return RR.read(d.items); };
    var tot = function (Rd) { return Rd.checks.filter(function (c) { return c.kind === 'TOTAL'; }); }, G = function (Rd, a) { return Rd.sheet[a] || {}; }, fm = function (Rd) { return tot(Rd).map(function (c) { return c.cell + '=' + c.f; }).join(' '); };
    var E = await mk([['Total', null, null, '29.25']]), line = logged.filter(function (x) { return x.indexOf('§SHEET_READER') === 0; });
    console.log = l0;
    check('R13', 'total-equals-subtotal', 'a total printed under the proved subtotal D7 (29.25) and equal to it is a formula of it: one TOTAL check "D8 = D7", the cell carries the formula D7, the verdict stays ADDS_UP', E.verdict === 'ADDS_UP' && fm(E) === 'D8=D7' && G(E, 'D8').f === 'D7' && tot(E)[0].ok === true, { verdict: E.verdict, f: fm(E), d8: G(E, 'D8') });
    check('R13', 'proof-in-the-log', 'the shipped §SHEET_READER line says it: stackTotals=1 stackAmbiguous=0 (the evidence a later session reads instead of re-measuring)', line.length === 1 && / stackTotals=1 stackAmbiguous=0 /.test(line[0]), line);
    var T1 = await mk([['Tax 6%', null, null, '1.76'], ['Total', null, null, '31.01']]);
    check('R13', 'tax-line', 'a tax line between: Total D9 31.01 = subtotal D7 29.25 + tax D8 1.76 -> TOTAL "D9 = D7+D8" (the tax cell itself is no total: nothing equals the subtotal there)', T1.verdict === 'ADDS_UP' && fm(T1) === 'D9=D7+D8' && !G(T1, 'D8').f && tot(T1)[0].terms.length === 2, { f: fm(T1), d8: G(T1, 'D8') });
    var T2 = await mk([['Tax A', null, null, '1.00'], ['Tax B', null, null, '0.50'], ['Total', null, null, '30.75']]);
    check('R13', 'two-rates', 'two tax lines (two rates): Total D10 30.75 = D7 + D8 + D9 (z = x + y + w)', T2.verdict === 'ADDS_UP' && fm(T2) === 'D10=D7+D8+D9', { f: fm(T2) });
    var T3 = await mk([['Discount', null, null, '2.25'], ['Total', null, null, '27.00']]), T4 = await mk([['Discount', null, null, '-2.25'], ['Total', null, null, '27.00']]);
    check('R13', 'discount-sign', 'a discount printed 2.25 and a total 27.00: D9 = D7-D8 (z = x - y); the same discount printed -2.25: D9 = D7+D8 (a printed minus is added as printed)', fm(T3) === 'D9=D7-D8' && fm(T4) === 'D9=D7+D8' && T3.verdict === 'ADDS_UP' && T4.verdict === 'ADDS_UP', { t3: fm(T3), t4: fm(T4) });
    var T5 = await mk([['Tax', null, null, '2.50'], ['Discount', null, null, '1.25'], ['Total', null, null, '30.50']]);
    check('R13', 'tax-and-discount', 'tax and a discount together: Total 30.50 = 29.25 + 2.50 - 1.25 -> "D10 = D7+D8-D9"', fm(T5) === 'D10=D7+D8-D9', { f: fm(T5) });
    var T6 = await mk([['Tax', null, null, '0.00'], ['Total', null, null, '29.25']]);
    check('R13', 'zero-tax-adds-as-plus', 'a tax of 0.00 between: Total 29.25 = D7 + D8 (a zero figure adds as +, so editing the tax later follows)', fm(T6) === 'D9=D7+D8', { f: fm(T6) });
    // the witness can say NO: a total that does not hold is not a formula, and is not a failed check either
    var N1 = await mk([['Total', null, null, '30.00']]), N2 = await mk([['Tax 6%', null, null, '1.76'], ['Total', null, null, '31.00']]);
    check('R13', 'not-as-printed-not-claimed', 'a total that is NOT the subtotal (30.00 under 29.25) and a total that is not subtotal + tax (31.00 for 31.01) are no formula: no TOTAL check, no formula on the cell, the verdict is still ADDS_UP (a relation that does not hold is never a failed check)', tot(N1).length === 0 && tot(N2).length === 0 && !G(N1, 'D8').f && !G(N2, 'D9').f && N1.verdict === 'ADDS_UP' && N2.verdict === 'ADDS_UP', { n1: fm(N1), n2: fm(N2), v: [N1.verdict, N2.verdict] });
    var A1 = await mk([['Fee A', null, null, '5.00'], ['Fee B', null, null, '5.00'], ['Total', null, null, '29.25']]);
    check('R13', 'ambiguous-signs-not-guessed', 'two equal fees (5.00, 5.00) and a total equal to the subtotal: +A-B and -A+B both give it - the page does not say which, so NOTHING is claimed (stackAmbiguous=1, no TOTAL)', tot(A1).length === 0 && A1.stats.stackAmbiguous === 1, { f: fm(A1), amb: A1.stats.stackAmbiguous });
    var W1 = await mk([['Total', null, null, '29.25']], { totals: ['', '', '29.35'] });
    check('R13', 'no-proved-subtotal-nothing', 'a subtotal that did NOT hold (29.35 for rows summing 29.25) proves nothing under it: DOES_NOT_ADD_UP, no TOTAL check (the reader does not say which figure is right)', W1.verdict !== 'ADDS_UP' && tot(W1).length === 0, { v: W1.verdict, f: fm(W1) });
    var X = await PO.open(pdfjs, TF.ledger({ exact: true, rows: [['Rent', '0.10', '1.10'], ['Fees', '20.20', '22.20'], ['Tax', '300.30', '333.30']], totals: ['320.60', '356.60'], totalLabel: 'Subtotal', tail: [['Levy', '0.10', '0.20'], ['Total', '320.70', '356.80']] })), XR = RR.read(X.items);
    check('R13', 'exact-decimals-two-columns', 'exact decimals, two columns (320.60 + 0.10 = 320.70, 356.60 + 0.20 = 356.80): each column gets its own TOTAL (B9 = B7+B8, C9 = C7+C8), no float', XR.verdict === 'ADDS_UP' && fm(XR) === 'B9=B7+B8 C9=C7+C8', { f: fm(XR), v: XR.verdict });
    var M = await mk([['Total', null, null, '29.25']]), P = M.checks.filter(function (c) { return c.kind === 'PROD'; }).length;
    check('R13', 'beside-the-product', 'the stack sits beside R-D: the same read proves the product (one PROD) and the total (one TOTAL), and the sums are unchanged (SUM D7 ok)', P === 1 && tot(M).length === 1 && M.checks.some(function (c) { return c.kind === 'SUM' && c.cell === 'D7' && c.ok; }), { prod: P, tot: tot(M).length });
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
      { name: 'M13-ambiguous-read-as-dot-on-a-comma-page', kills: 'R11', from: "style === 'comma' ? /*MUT-AMBIG*/ parseAs(u, 'comma') :", to: "style === 'comma' ? (parseAs(u, 'dot') || parseAs(u, 'comma')) :" },
      { name: 'M14-product-does-not-retype-the-codes', kills: 'R12', from: '/*MUT-PROMOTE*/ n && !isNum(a)', to: 'false' },
      { name: 'M15-a-failing-row-is-passed-over', kills: 'R12', from: '/*MUT-PRODROW*/ decMulRound(dec0(x), dec0(y), dp) !== decRound(a, dp)', to: 'false' },
      { name: 'M16-a-column-of-ones-proves', kills: 'R12', from: '!/*MUT-ONES*/ (oneX || oneY)', to: 'true' },
      { name: 'M17-one-row-proves', kills: 'R12', from: '/*MUT-MINROWS*/ 2', to: '1' },
      { name: 'M18-product-truncated-not-half-up', kills: 'R12', from: '/*MUT-HALFUP*/ if (r * BigInt(2) >= d) q += BigInt(1);', to: '' },
      { name: 'M19-ambiguous-pair-guessed', kills: 'R12', from: '/*MUT-PRODAMB*/ holds.length > 1', to: 'false' },
      { name: 'M20-unproved-total-looked-at', kills: 'R12', from: ' || !c.ok /*MUT-PROVED*/', to: '' },
      { name: 'M21-total-equals-subtotal-off', kills: 'R13', from: '/*MUT-STACKOFF*/ false', to: 'true' },
      { name: 'M22-tax-line-ignored', kills: 'R13', from: '/*MUT-TAXIGN*/ below.slice(0, i)', to: '[].slice(0, i)' },
      { name: 'M23-a-non-holding-total-claimed', kills: 'R13', from: '/*MUT-STACKHOLD*/ eq(acc, Z)', to: 'true' },
      { name: 'M24-ambiguous-signs-guessed', kills: 'R13', from: '/*MUT-STACKAMB*/ holds.length > 1', to: 'false' }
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
  var inc = Object.keys(CASES).filter(function (c) { return !CASES[c].judged; }), none = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13'].filter(function (c) { return !CASES[c]; });
  say('§SREAD-VERDICT ' + (ALL.failed ? 'FAIL' : none.length || inc.length ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (none.length ? ' notJudged=' + none.join(',') : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  process.exit(ALL.failed ? 1 : none.length ? 2 : 0);
})().catch(function (e) { console.log('§SREAD-VERDICT FAIL crash ' + (e && e.stack || e)); process.exit(3); });
