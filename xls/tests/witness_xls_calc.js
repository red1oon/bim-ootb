#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-XLS-CALC (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.3). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the page writes FRESH CACHED VALUES for the dependents of an edited cell with its own tiny evaluator (xls/calc.js). Is that evaluator RIGHT on what it claims (Excel precedence and semantics),
//   and is any formula left SILENTLY wrong - i.e. can a dependent keep an old value without being reported stale? INDEPENDENT oracles: LibreOffice Calc recalculates the same formulas (their cached values are stripped, so it must compute),
//   and the cached values the corpus workbooks' own writers (Excel, LibreOffice, ...) stored. Verdicts `§XLC-<case> PASS|FAIL|INCONCLUSIVE judged=N failed=M`; INCONCLUSIVE when nothing was judged or an oracle is missing.
// Env: XLPC_DIR (the public corpus folder; else fetched into a temp folder outside the repo) - XLP_PYTHON - XLP_LO_RUN (else lo_setup.sh) - XLS_MUTANTS=1 runs the mutant sweep (XLS_MUTANT=<name> is the child mode) - XLC_CORPUS_MAX (files for XC3; default 60).
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var ROOT = path.join(__dirname, '..'), H = require('./xls_harness.js'), W = H.Harness('XLC'), FX = require('./xlsx_fixture.js'), LO = require('./lo_oracle.js');
var MUT = process.env.XLS_MUTANT || '';
var MUTANTS = {
  'wrong-precedence': { kills: 'XC1', file: 'calc.js', from: "function unary() { if (isOp('-')) { p++; return { k: 'neg', e: unary() }; }", to: "function unary() { if (isOp('-')) { p++; return { k: 'neg', e: pow() }; }" },
  'dependents-not-refreshed': { kills: 'XC3', file: 'recalc.js', from: 'recalculated++; if (!same(v, it.cached) || typeof v !== typeof it.cached) updates.push(', to: 'recalculated++; if (false) updates.push(' },
  'stale-not-reported': { kills: 'XC3', file: 'recalc.js', from: "if (it.stale) { stale.push({ sheet: sheetName, cell: addr(it.r, it.c), why: it.stale });", to: "if (it.stale) { if (false) stale.push({ sheet: sheetName, cell: addr(it.r, it.c), why: it.stale });" }
};
var DIR = ROOT;
if (MUT) { if (!MUTANTS[MUT]) { console.log('§MUTANT-BROKEN unknown ' + MUT); process.exit(3); } DIR = H.mutantTree(ROOT, ['calc.js', 'recalc.js', 'sheetread.js', 'xlsx_patch.js'], MUT, MUTANTS); }
var XP = require(path.join(DIR, 'xlsx_patch.js')), SR = require(path.join(DIR, 'sheetread.js')), CALC = require(path.join(DIR, 'calc.js')), RC = require(path.join(DIR, 'recalc.js'));
XP.log = function () {};
var PY = H.python() || 'python3', EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'xlc_e_')), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xlc_'));
function py(args) { var o = cp.spawnSync(PY, ['-I', path.join(__dirname, 'xlsx_oracle.py')].concat(args), { cwd: EMPTY, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120000 }); if (o.status !== 0) throw new Error('oracle ' + args[0] + ': ' + String(o.stderr).slice(-300)); return JSON.parse(o.stdout); }
var seq = 0; function tmp(bytes, ext) { var f = path.join(TMP, 'f' + (++seq) + (ext || '.xlsx')); fs.writeFileSync(f, bytes); return f; }
function near(a, b) { return typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) : a === b; }
// a made workbook: sheets = [{ name, cells: { A1: value | { f, v } } }]
function book(sheets) {
  var HDR = FX.HDR, NS = FX.NS, R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var E = [{ name: '[Content_Types].xml', data: HDR + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
    { name: '_rels/.rels', data: HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + T + 'officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: HDR + '<workbook ' + NS + ' ' + R + '><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + s.name + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + T + 'worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '</Relationships>' }];
  sheets.forEach(function (s, i) {
    var rows = {}; Object.keys(s.cells).forEach(function (a) { var m = /^([A-Z]+)(\d+)$/.exec(a); (rows[m[2]] = rows[m[2]] || []).push(a); });
    var body = Object.keys(rows).sort(function (a, b) { return a - b; }).map(function (r) {
      return '<row r="' + r + '">' + rows[r].sort(function (a, b) { return XP.parseAddr(a).c - XP.parseAddr(b).c; }).map(function (a) {
        var v = s.cells[a], f = v !== null && typeof v === 'object' ? v.f : null, val = v !== null && typeof v === 'object' ? v.v : v;
        var t = typeof val === 'string' ? (f ? ' t="str"' : ' t="inlineStr"') : typeof val === 'boolean' ? ' t="b"' : '', inner = (f ? '<f>' + esc(f) + '</f>' : '') + (val === undefined || val === null ? '' : typeof val === 'string' ? (f ? '<v>' + esc(val) + '</v>' : '<is><t>' + esc(val) + '</t></is>') : '<v>' + (typeof val === 'boolean' ? (val ? 1 : 0) : val) + '</v>');
        return '<c r="' + a + '"' + t + '>' + inner + '</c>'; }).join('') + '</row>'; }).join('');
    E.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: HDR + '<worksheet ' + NS + '><sheetData>' + body + '</sheetData></worksheet>' });
  });
  return FX.zip(E);
}
// our value for a formula over a sheet's typed inputs (no recalculation of other formulas: inputs only)
function ours(view, text) { var P = CALC.parse(text); if (!P.ok || P.why.length) return { notInSubset: P.why }; var model = { cell: function (r, c) { var x = view.cell(r, c); return x && x.v !== undefined ? x.v : null; }, each: function (r1, c1, r2, c2, fn) { view.each(r1, c1, r2, c2, function (x, r, c) { fn(x.v, r, c); }); } }; return { v: CALC.evaluate(P.ast, model) }; }
function same(o, lo) {   // our value vs LibreOffice's raw csv text
  if (typeof o === 'boolean') return lo === (o ? 'TRUE' : 'FALSE'); if (typeof o === 'number') return lo !== '' && near(o, Number(lo)); if (typeof o === 'string' && /^#/.test(o)) return lo === o; return String(o === null ? '' : o) === lo;
}

W.guard('XC1', async function () {   // XC1 PRECEDENCE + SEMANTICS vs LibreOffice
  var inputs = { A1: 10, A2: 3, A3: 'abc', A6: 2.675, A7: -2.5, A8: '12', A9: true }, F = ['1+2*3', '(1+2)*3', '-2^2', '2^3^2', '2^-1', '10/4', '7-3-2', '2*3%', 'A1+A2', 'A1-A2*A2', 'A1/A5', 'A1/A2', 'A3+1', 'A8+1', 'A9+1', 'A1^A2', '"ab"&"cd"', 'A1&A2', 'A1&"x"', 'A1>A2', 'A1=A2', 'A3="ABC"', 'A1<>A2', 'A1>=10', 'IF(A1>A2,"big","small")', 'IF(A1>100,1)', 'IF(A5,1,2)', 'IF(A1>5,IF(A2>5,1,2),3)',
    'SUM(A1:A8)', 'SUM(A1,A2,5)', 'AVERAGE(A1:A2)', 'AVERAGE(A3:A3)', 'MIN(A1:A8)', 'MAX(A1:A8)', 'MIN(A3:A5)', 'COUNT(A1:A8)', 'ROUND(A6,2)', 'ROUND(A7,0)', 'ROUND(1234,-2)', 'ROUND(-2.675,2)', 'ROUND(0.5,0)', 'ABS(A7)', 'ABS(-A1)', 'ROUND(A1/3,4)', '(A1+A2)*(A1-A2)/2', '-A1^2', '--A1', '1-1.1+0.1', 'A1*A2-A1/A2', 'SUM(A1:A2)*2^2', '10%^2', 'A1<A2', 'A3&A1', 'IF(A3="abc",A1,A2)', 'MAX(A1,A2,A6)', 'ROUND(2.5,0)+ROUND(3.5,0)'];
  var cells = {}, fcells = {}; Object.keys(inputs).forEach(function (a) { cells[a] = inputs[a]; });
  F.forEach(function (f, i) { cells['C' + (i + 1)] = { f: f }; });
  var bytes = book([{ name: 'S', cells: cells }]), b = SR.openBook(bytes), view = b.view(0), f = tmp(bytes);
  var csv = LO.convert([f]); if (!csv || !csv[0]) { W.inconclusive('XC1', 'no LibreOffice Calc (XLP_LO_RUN / lo_setup.sh)'); return; }
  var grid = LO.csvGrid(csv[0]), got = 0, bad = [];
  F.forEach(function (f, i) { var o = ours(view, f), lo = (grid[i] || [])[2]; if (o.notInSubset) { W.check('XC1', f, 'inside the subset', false, o); return; } got++; var ok = same(o.v, lo); if (!ok) bad.push({ f: f, ours: o.v, lo: lo }); W.check('XC1', f, 'our value = LibreOffice\'s (' + JSON.stringify(o.v) + ')', ok, { ours: o.v, lo: lo }); });
  W.say('§XLC-SUBSET formulas=' + F.length + ' judgedAgainstLibreOffice=' + got + ' disagree=' + bad.length);
});

var corpusDir = null;
function corpus() {
  if (corpusDir) return corpusDir; var d = process.env.XLPC_DIR || '/tmp/xls_corpus_auto';
  if (!fs.existsSync(d) || fs.readdirSync(d).length < 400) { if (fs.existsSync(d) && fs.readdirSync(d).length) return (corpusDir = null); var o = cp.spawnSync(process.execPath, [path.join(__dirname, 'corpus_xlsx_fetch.js'), d], { encoding: 'utf8', timeout: 900000 }); W.say('  §XLC-FETCH ' + String(o.stdout).trim().split('\n').pop()); }
  return (corpusDir = fs.existsSync(d) && fs.readdirSync(d).length >= 400 ? d : null);
}
function cachedOf(c) { return c.v === undefined ? null : c.v; }

W.guard('XC2', async function () {   // XC2 CORPUS: our evaluator vs the value the file's own writer cached, formulas inside the subset, inputs = the file's cached values
  var d = corpus(); if (!d) { W.inconclusive('XC2', 'corpus folder missing (XLPC_DIR; corpus_xlsx_fetch.js)'); return; }
  var chained = 0, badErr = 0, files = fs.readdirSync(d).filter(function (x) { return /\.xlsx$/i.test(x); }), cmp = 0, agree = 0, noCache = 0, byWriter = {}, dis = [], filesJudged = 0;
  files.forEach(function (f) {
    var bytes = fs.readFileSync(path.join(d, f)), book; try { book = SR.openBook(bytes); } catch (e) { return; } var any = false;
    book.sheets.forEach(function (sh, i) {
      if (sh.kind !== 'worksheet') return; var v; try { v = book.view(i); } catch (e) { return; } if (!v.ok || v.text.length > 8 * 1048576) return;
      v.formulas(function (c) {
        var P = CALC.parse(c.f, { dr: c.fx && c.fx.dr || 0, dc: c.fx && c.fx.dc || 0 }); if (!P.ok || P.why.length || (c.fx && (c.fx.array || c.fx.dataTable))) return;
        var plain = true; P.refs.forEach(function (q) { v.each(q.r1, q.c1, q.r2, q.c2, function (x) { if (x.f !== null) plain = false; }); }); if (!plain) { chained++; return; }   // one level only: the inputs are typed constants, so the writer's own cached value was computed from exactly these
        if (c.v === null) { noCache++; return; } if (typeof c.v === 'string' && /^#/.test(c.v) && !/^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A)$/.test(c.v)) { badErr++; return; } var model = { cell: function (r, cc) { var x = v.cell(r, cc); return x ? cachedOf(x) : null; }, each: function (r1, c1, r2, c2, fn) { v.each(r1, c1, r2, c2, function (x, r, cc) { fn(cachedOf(x), r, cc); }); } };
        var out = CALC.evaluate(P.ast, model), ok = near(out, c.v) || (typeof out === 'number' && typeof c.v === 'number' && Math.abs(out - c.v) < 1e-6 && Math.abs(out) > 1e6); cmp++; any = true; if (ok) agree++; else dis.push({ f: c.f.slice(0, 50), ours: out, file: c.v, kind: typeof out + '/' + typeof c.v });
      });
    });
    if (any) filesJudged++;
  });
  W.say('§XLC-CORPUS-CACHE formulasCompared=' + cmp + ' agree=' + agree + ' disagree=' + (cmp - agree) + ' filesJudged=' + filesJudged + ' inSubsetWithoutCachedValue=' + noCache + ' cachedValueNotAnExcelError=' + badErr + ' inSubsetWithFormulaInputsNotJudgedHere(XC3 covers chains)=' + chained);
  var kinds = {}; dis.forEach(function (x) { kinds[x.kind] = (kinds[x.kind] || 0) + 1; }); W.say('  §XLC-DISAGREE-KINDS ' + JSON.stringify(kinds)); dis.slice(0, Number(process.env.XLC_SHOW || 6)).forEach(function (x) { W.say('  §XLC-DISAGREE ' + JSON.stringify(x)); });
  W.check('XC2', 'population', 'a real population was judged (>= 500 formulas in >= 8 files)', cmp >= 500 && filesJudged >= 8, { cmp: cmp, filesJudged: filesJudged });
  W.check('XC2', 'all-agree', 'the evaluator equals the value Excel/LibreOffice/other writers stored, on every in-subset formula', cmp - agree === 0, { disagree: cmp - agree });
});

// XC3: after an edit, EVERY formula either holds the right value or is reported stale (no silent wrong value); the oracle is LibreOffice recalculating the edited file with all cached values stripped
function recomputeCheck(origBytes, tag) {
  var book = SR.openBook(origBytes), si = -1, edit = null;
  for (var i = 0; i < book.sheets.length && !edit; i++) {
    if (book.sheets[i].kind !== 'worksheet' || book.sheets[i].state !== 'visible') continue; var v = book.view(i); if (!v.ok || v.text.length > 2 * 1048576) continue; var G = RC.graph(v, null);
    for (var k = 0; k < G.items.length && !edit; k++) { var it = G.items[k]; if (!it.sub.in) continue; it.P.refs.forEach(function (q) { if (edit || q.sheet) return; v.each(q.r1, q.c1, q.r2, q.c2, function (x, r, c) { if (!edit && x.f === null && typeof x.v === 'number' && x.t === 'n') edit = { si: i, r: r, c: c, old: x.v, name: v.name }; }); }); }
  }
  if (!edit) return { skipped: 'no-edit-point' };
  var plan = RC.plan(book, edit.si, [{ r: edit.r, c: edit.c, value: edit.old + 1 }], {}), a = CALC.colLetters(edit.c) + edit.r;
  var edits = [{ sheet: edit.si + 1, cell: a, set: edit.old + 1 }].concat(plan.updates.map(function (u) { return { sheet: edit.si + 1, cell: u.cell, set: { recache: u.value } }; }));
  var res = XP.patch(origBytes, edits, {}); if (!res.ok) return { skipped: 'refused:' + res.reason };
  var fo = tmp(origBytes), fe = tmp(res.bytes), so = tmp('', '.xlsx'), se = tmp('', '.xlsx');
  var s1 = py(['strip', fo, so]), s2 = py(['strip', fe, se]); if (!s1.stripped) return { skipped: 'no-formulas' };
  var lo = LO.convert([so, se], { allSheets: true }); if (!lo) return { noLO: true }; if (!lo[0] || !lo[1]) return { skipped: 'LO-cannot-load' };
  var nb = SR.openBook(res.bytes), viol = [], judged = 0, baselineBad = 0, staleSet = new Set(plan.stale.map(function (s) { return s.sheet + '!' + s.cell; }));
  nb.sheets.forEach(function (sh, i) {
    if (sh.kind !== 'worksheet') return; var vo = book.view(i), vn = nb.view(i), go = lo[0][sh.name] && LO.csvGrid(lo[0][sh.name]), ge = lo[1][sh.name] && LO.csvGrid(lo[1][sh.name]); if (!go || !ge || !vn.ok) return;
    vn.formulas(function (c) {
      var o = vo.cell(c.r, c.c), cached0 = o ? o.v : null, loOrig = (go[c.r - 1] || [])[c.c - 1], loNew = (ge[c.r - 1] || [])[c.c - 1];
      if (cached0 === null || loOrig === undefined || !same(cached0, loOrig)) { baselineBad++; return; }          // the writer's own cached value is not LibreOffice's: no verdict on this cell
      judged++; var key = sh.name + '!' + CALC.colLetters(c.c) + c.r; if (c.v === null) return;
      if (!same(c.v, loNew) && !staleSet.has(key)) viol.push((process.env.XLC_DEBUG ? tag + ' ' : '') + key.slice(0, 40) + ' file=' + JSON.stringify(c.v) + ' lo=' + loNew + (process.env.XLC_DEBUG ? ' f=' + c.f + ' edit=' + a : ''));
    });
  });
  return { judged: judged, violations: viol, baselineBad: baselineBad, updates: plan.updates.length, stale: plan.stale.length, edit: true };
}
W.guard('XC3', async function () {
  // (a) a made chain: dependents, a cross-sheet dependent, a formula outside the subset
  var wb = book([{ name: 'S', cells: { A1: 5, A2: 7, A3: { f: 'SUM(A1:A2)', v: 12 }, A4: { f: 'A3*2', v: 24 }, A5: { f: 'IF(A4>30,"hi","lo")', v: 'lo' }, B1: { f: 'ROW()*A1', v: 5 }, B2: { f: 'B1+1', v: 6 }, C1: { f: 'SUM(A1:A5)', v: 43 }, C2: { f: 'MAX(A1:A4)', v: 24 } } }, { name: 'T', cells: { A1: { f: 'S!A1*2', v: 10 } } }]);
  var b0 = SR.openBook(wb), plan = RC.plan(b0, 0, [{ r: 1, c: 1, value: 20 }], {});
  var u = {}; plan.updates.forEach(function (x) { u[x.cell] = x.value; }); var st = plan.stale.map(function (s) { return s.sheet + '!' + s.cell; }).sort();
  W.check('XC3', 'made-updates', 'A1 5 -> 20 refreshes A3=27, A4=54, A5="hi", C1=108, C2=54', u.A3 === 27 && u.A4 === 54 && u.A5 === 'hi' && u.C1 === 108 && u.C2 === 54, u);
  W.check('XC3', 'made-stale', 'ROW()*A1 (outside the subset), its dependent B2, and the cross-sheet T!A1 are reported stale, never refreshed', JSON.stringify(st) === JSON.stringify(['S!B1', 'S!B2', 'T!A1']) && !('B1' in u) && !('B2' in u), { st: st, u: u });
  var r = recomputeCheck(wb, 'made'); if (r.noLO) { W.inconclusive('XC3', 'no LibreOffice Calc'); return; }
  W.check('XC3', 'made-vs-LO', 'LibreOffice, recalculating the edited file with every cached value stripped, equals every cached value in it except the reported stale ones (' + (r.judged || 0) + ' cells)', r.edit && r.judged >= 6 && !r.violations.length, r);
  // (b) the public corpus
  var d = corpus(); if (!d) { W.inconclusive('XC3', 'corpus folder missing'); return; }
  var files = fs.readdirSync(d).filter(function (x) { return /\.xlsx$/i.test(x); }).sort(function (a, b) { return parseInt(a) - parseInt(b); }), max = Number(process.env.XLC_CORPUS_MAX || 60), done = 0, tried = 0, judged = 0, viol = 0, skipped = {}, upd = 0, stale = 0, base = 0, all = [];
  for (var i = 0; i < files.length && done < max; i++) {
    var bytes = fs.readFileSync(path.join(d, files[i])); if (bytes.length > 400000) continue; var rr; tried++;
    try { rr = recomputeCheck(bytes, files[i]); } catch (e) { rr = { skipped: e && e.reason ? 'refused:' + e.reason : 'throw:' + String(e && e.message || e).slice(0, 60) }; if (process.env.XLC_DEBUG) console.log('  §XLC-THROW ' + files[i] + ' ' + String(e && e.stack || e).slice(0, 300)); }
    if (rr.noLO) { W.inconclusive('XC3', 'no LibreOffice Calc'); return; } if (rr.skipped) { skipped[rr.skipped] = (skipped[rr.skipped] || 0) + 1; continue; }
    done++; judged += rr.judged; viol += rr.violations.length; upd += rr.updates; stale += rr.stale; base += rr.baselineBad; rr.violations.slice(0, 2).forEach(function (x) { all.push(x); });
  }
  W.say('§XLC-CORPUS-EDIT filesEdited=' + done + ' triedFiles=' + tried + ' skipped=' + JSON.stringify(skipped) + ' cellsJudged=' + judged + ' silentWrong=' + viol + ' dependentsRefreshed=' + upd + ' reportedStale=' + stale + ' cellsWithoutAgreedBaseline=' + base);
  all.slice(0, 5).forEach(function (x) { W.say('  §XLC-SILENT-WRONG ' + x); });
  W.check('XC3', 'corpus-population', 'a real population was judged (>= 15 edited files, >= 100 cells, >= 20 refreshed dependents)', done >= 15 && judged >= 100 && upd >= 20, { done: done, judged: judged, upd: upd });
  W.check('XC3', 'corpus-no-silent-wrong', 'on every corpus file, after the edit every formula whose value LibreOffice would now compute differently is REPORTED stale (none silently wrong)', viol === 0, { silentWrong: viol, samples: all.slice(0, 3) });
});

W.main(MUTANTS, __filename).then(function (c) { process.exitCode = c; });
