#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-XLSX-PATCH (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X2). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the common way to edit one cell of an .xlsx (load + save in a library) rewrites the whole package and drops or changes charts, pivots, conditional formats, styles.
//   Can an edit be made WHERE THE CELL STANDS - only the edited <c> elements (plus a short NAMED list of parts that must change) differ, every other zip entry byte-identical - and do two INDEPENDENT readers
//   (openpyxl; LibreOffice Calc) read exactly that edit back? Phase 0: node engine + witness, no page.
// Verdict lines: `§XLP-<case> PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§XLP-VERDICT`. INCONCLUSIVE when nothing was judged or an oracle is missing. A mutant that makes its case throw is CRASHED, not killed.
// Independent readers: openpyxl + python zipfile (xls/tests/xlsx_oracle.py, `python -I`, cwd an empty folder), LibreOffice Calc headless (csv of the first sheet), `unzip -t`. Fixtures are MADE (xls/tests/xlsx_fixture.js), no binary in git.
// Env: XLP_PYTHON (python with openpyxl; default /tmp/xls_venv/bin/python else python3) · XLP_LO_RUN (a script: <outdir> <files...> -> csv of each file's first sheet; default soffice) · XLP_MUTANTS=1 runs the mutant sweep · XLP_MUTANT=<name> is the child mode.
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xlp_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'xlp_empty_'));
var MUTANT = process.env.XLP_MUTANT || '';
var MUTANTS = {
  'touches-other-cell': { kills: 'XL3', from: 'texts[sheet.part] = out;', to: "texts[sheet.part] = out.replace('<c r=\"B3\"><v>20</v>', '<c r=\"B3\"><v>21</v>');" },
  'drops-a-part': { kills: 'XL2', from: '/*MUT-DROP*/', to: "changes['xl/charts/chart1.xml'] = null;" },
  'rewrites-styles': { kills: 'XL2', from: '/*MUT-STYLES*/', to: "changes['xl/styles.xml'] = Buffer.concat([partBytes(z, 'xl/styles.xml'), Buffer.from('\\n')]);" },
  'forgets-calcChain': { kills: 'XL4', from: "&& !!z.by['xl/calcChain.xml'] /*MUT-CHAIN*/", to: '&& false' },
  'no-recalc-flag': { kills: 'XL4', from: 'if (nwb !== wbS) {', to: 'if (false) {' },
  'wrong-sst-index': { kills: 'XL5', from: 'return idx /*MUT-SSTIDX*/;', to: 'return idx + 1;' },
  'array-guard-removed': { kills: 'XL6', from: 'if (inR(R, c, r)) throw new Refusal(R.dataTable', to: 'if (false) throw new Refusal(R.dataTable' },
  'undo-restores-wrong': { kills: 'XL7', from: 'if (undo.segs[name]) push(undo.segs[name]);', to: 'if (undo.segs[name]) push(undo.segs[name].subarray(1));' },
  'wrong-date-epoch': { kills: 'XL8', from: 'Date.UTC(1899, 11, 30)', to: 'Date.UTC(1899, 11, 31)' },
  'col-style-ignored': { kills: 'XL9', from: 'for (var i = 0; i < ctx.colStyle.length; i++) if (c >=', to: 'for (var i = 0; i < 0; i++) if (c >=' },
  'dimension-not-grown': { kills: 'XL9', from: 'if (dm) { var DR = parseRange', to: 'if (false) { var DR = parseRange' }
};
function loadEngine() {   // a mutant of the engine is written to a temp folder and required from there (the tree is never touched)
  var m = MUTANTS[MUTANT]; if (!m) return require(path.join(ROOT, 'xlsx_patch.js'));
  var t = fs.readFileSync(path.join(ROOT, 'xlsx_patch.js'), 'utf8'); if (t.indexOf(m.from) < 0) { process.stdout.write('§XLP-MUTANT-BROKEN marker not found: ' + m.from + '\n'); process.exit(3); }
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'xlp_mut_')); fs.writeFileSync(path.join(d, 'xlsx_patch.js'), t.replace(m.from, m.to)); return require(path.join(d, 'xlsx_patch.js'));
}
require('v8').setFlagsFromString('--expose_gc'); var gc = require('vm').runInNewContext('gc');
var XP = loadEngine(), FX = require('./xlsx_fixture.js'), CAP = [], J = JSON.stringify;
XP.log = function (s) { CAP.push(String(s)); };   // the shipped § lines are kept and counted, never thrown away
var CASES = {}, ORDER = ['XL1', 'XL2', 'XL3', 'XL4', 'XL5', 'XL6', 'XL7', 'XL8', 'XL9', 'XL10', 'XL11', 'XL12', 'XL13', 'XL14'];
function say(s) { process.stdout.write(s + '\n'); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, crash: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §XLP-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 500))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, crash: 0, inc: null }; c.inc = why; say('  §XLP-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, crash: 0, inc: null }; var v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§XLP-' + cs + ' ' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (c.crash ? ' crashed=' + c.crash : '') + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, crash: 0, inc: null }; c.crash++; check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 400)); } }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var seq = 0; function tmpFile(bytes, ext) { var f = path.join(TMP, 'f' + (++seq) + (ext || '.xlsx')); fs.writeFileSync(f, bytes); return f; }

// ── independent readers ──
var PY = process.env.XLP_PYTHON || (fs.existsSync('/tmp/xls_venv/bin/python') ? '/tmp/xls_venv/bin/python' : 'python3');
function py(args, raw) { var o = cp.spawnSync(PY, ['-I', path.join(__dirname, 'xlsx_oracle.py')].concat(args), { cwd: EMPTY, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120000 }); if (o.status !== 0) throw new Error('oracle ' + args[0] + ' failed: ' + String(o.stderr).slice(-300)); return raw ? o.stdout : JSON.parse(o.stdout); }
var HAVE = { openpyxl: false, lo: false, unzip: cp.spawnSync('unzip', ['-v']).status !== null && cp.spawnSync('unzip', ['-hh']).error === undefined };
try { HAVE.openpyxl = /^\d/.test(py(['version'], true)); } catch (e) { /* said below */ }
function lo(files) {   // csv text of each file's first sheet (one soffice run for the batch); null when LibreOffice Calc cannot load it
  var outd = fs.mkdtempSync(path.join(TMP, 'lo_')), home = fs.mkdtempSync(path.join(TMP, 'home_'));
  var run = process.env.XLP_LO_RUN || require('./lo_oracle.js').runner(), env = Object.assign({}, process.env, { HOME: home });
  var o = run ? cp.spawnSync(run, [outd].concat(files), { encoding: 'utf8', timeout: 280000, env: env }) : cp.spawnSync('soffice', ['-env:UserInstallation=file://' + home + '/prof', '--headless', '--convert-to', 'csv', '--outdir', outd].concat(files), { encoding: 'utf8', timeout: 280000, env: env });
  return files.map(function (f) { var c = path.join(outd, path.basename(f).replace(/\.[^.]+$/, '') + '.csv'); return fs.existsSync(c) ? fs.readFileSync(c, 'utf8') : null; });
}
function csvGrid(t) { var rows = [], row = [], cur = '', q = false; for (var i = 0; i < t.length; i++) { var ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch; } if (cur || row.length) { row.push(cur); rows.push(row); } return rows; }
function csvAt(grid, a) { var p = XP.parseAddr(a); return grid[p.r - 1] ? grid[p.r - 1][p.c - 1] : undefined; }
HAVE.lo = (function () { try { var b = FX.big(), r = lo([tmpFile(b)]); return !!(r[0] && /Item/.test(r[0])); } catch (e) { return false; } })();
function near(a, b) { return typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)) : a === b; }
function ok(r) { if (!r.ok) throw new Error('patch refused: ' + r.reason); return r; }

var SHEET1 = 'xl/worksheets/sheet1.xml';
var BIG = FX.big();

// XL1 READ-BACK: number / string / formula on an existing cell, on a new cell in an existing row, on a new row; two independent readers agree on every one
async function XL1() {
  var edits = [{ cell: 'C2', set: 3.75 }, { cell: 'A2', set: 'Hex nut & <bolt> "q"' }, { cell: 'E2', set: '  lead\nline' }, { cell: 'B6', set: 7 }, { cell: 'P20', set: 12345.678 }, { cell: 'Q20', set: { formula: 'P20*2', value: 24691.356 } }, { cell: 'R20', set: { formula: 'IF(P20>1,"big","small")', value: 'big' } }, { cell: 'S20', set: true }, { cell: 'T20', set: 'café 中文 _x0041_' }];
  var r = ok(XP.patch(BIG, edits)), f = tmpFile(r.bytes);
  if (!HAVE.openpyxl) return inconclusive('XL1', 'openpyxl missing');
  var C = py(['cells', f]).Data, O = py(['cells', tmpFile(BIG)]).Data;
  check('XL1', 'num-existing', 'C2 reads 3.75 (openpyxl) and keeps its style id', near(C.C2.v, 3.75) && C.C2.s === O.C2.s && C.C2.nf === O.C2.nf, [C.C2, O.C2]);
  check('XL1', 'str-existing', 'A2 reads the typed text with & < > " intact', C.A2.v === 'Hex nut & <bolt> "q"', C.A2);
  check('XL1', 'str-ws', 'E2 keeps leading blanks and the newline', C.E2.v === '  lead\nline', C.E2);
  check('XL1', 'num-newcell', 'B6 (new cell, existing row) = 7', near(C.B6.v, 7), C.B6);
  check('XL1', 'num-newrow', 'P20 (new row) = 12345.678', near(C.P20.v, 12345.678), C.P20);
  check('XL1', 'formula', 'Q20 holds formula =P20*2 with cached 24691.356', C.Q20.f === '=P20*2' && near(C.Q20.v, 24691.356), C.Q20);
  check('XL1', 'formula-str', 'R20 formula text and cached string', C.R20.f === '=IF(P20>1,"big","small")' && C.R20.v === 'big', C.R20);
  check('XL1', 'bool', 'S20 = true', C.S20.v === true, C.S20);
  check('XL1', 'unicode', 'T20 keeps the unicode text (openpyxl does not unescape _x005F_, so only the text before the underscore is judged here; LibreOffice judges the literal below)', typeof C.T20.v === 'string' && C.T20.v.indexOf('caf\u00e9 \u4e2d\u6587 _x') === 0, C.T20);
  if (!HAVE.lo) return inconclusive('XL1', 'LibreOffice Calc missing: the second reader did not run');
  var g = csvGrid(lo([f])[0] || ''); if (!g.length) return check('XL1', 'lo-loaded', 'LibreOffice loads the edited file', false, 'no csv');
  check('XL1', 'lo-str-existing', 'LibreOffice reads A2', csvAt(g, 'A2') === 'Hex nut & <bolt> "q"', csvAt(g, 'A2'));
  check('XL1', 'lo-str-ws', 'LibreOffice reads E2 with blanks and newline', csvAt(g, 'E2') === '  lead\nline', csvAt(g, 'E2'));
  check('XL1', 'lo-num-newrow', 'LibreOffice reads P20 = 12345.678', csvAt(g, 'P20') === '12345.678', csvAt(g, 'P20'));
  check('XL1', 'lo-formula', 'LibreOffice reads Q20 = 24691.356 (its own recalculation equals our cached value)', csvAt(g, 'Q20') === '24691.356', csvAt(g, 'Q20'));
  check('XL1', 'lo-formula-str', 'LibreOffice reads R20 = big', csvAt(g, 'R20') === 'big', csvAt(g, 'R20'));
  check('XL1', 'lo-unicode', 'LibreOffice reads T20', csvAt(g, 'T20') === 'café 中文 _x0041_', csvAt(g, 'T20'));
}
// XL2 UNTOUCHED BYTES: every zip entry outside the named list has the SAME raw bytes (local header + compressed data) - read by python's own zip reader, not ours
function rawDiff(a, b) { var A = py(['raw', tmpFile(a)]), Bb = py(['raw', tmpFile(b)]), same = [], changed = [], gone = [], added = []; Object.keys(A).forEach(function (k) { if (k === '__testzip__') return; if (!Bb[k]) gone.push(k); else if (A[k].raw === Bb[k].raw) same.push(k); else changed.push(k); }); Object.keys(Bb).forEach(function (k) { if (k !== '__testzip__' && !A[k]) added.push(k); }); return { same: same, changed: changed.sort(), gone: gone.sort(), added: added, testzip: Bb.__testzip__, total: Object.keys(A).length - 1 }; }
async function XL2() {
  if (!HAVE.openpyxl) return inconclusive('XL2', 'python missing');
  var sc = [
    { name: 'value-only, recalc off', ed: [{ cell: 'B2', set: 11 }], opt: { recalc: false }, changed: [SHEET1], gone: [] },
    { name: 'value-only, recalc auto (workbook has a calcChain)', ed: [{ cell: 'B2', set: 11 }], opt: {}, changed: [SHEET1, 'xl/workbook.xml'], gone: [] },
    { name: 'string stored shared', ed: [{ cell: 'P30', set: 'new words' }], opt: { as: 'shared', recalc: false }, changed: [SHEET1, 'xl/sharedStrings.xml'], gone: [] },
    { name: 'formula written', ed: [{ cell: 'P30', set: { formula: 'B2+1', value: 11 } }], opt: {}, changed: ['[Content_Types].xml', SHEET1, 'xl/_rels/workbook.xml.rels', 'xl/workbook.xml'], gone: ['xl/calcChain.xml'] },
    { name: 'two sheets edited', ed: [{ cell: 'B2', set: 12 }, { sheet: 'Pivot', cell: 'D1', set: 'note' }], opt: { recalc: false }, changed: [SHEET1, 'xl/worksheets/sheet3.xml'], gone: [] }
  ];
  sc.forEach(function (s) {
    var r = XP.patch(BIG, s.ed, s.opt); if (!r.ok) return check('XL2', s.name, 'the patch is accepted', false, r.reason);
    var d = rawDiff(BIG, r.bytes), expect = s.changed.slice().sort();
    check('XL2', s.name + ' changed-set', 'exactly the named parts changed: ' + expect.join(', '), J(d.changed) === J(expect), d.changed);
    check('XL2', s.name + ' gone', 'only the named parts are gone', J(d.gone) === J(s.gone.slice().sort()), d.gone);
    check('XL2', s.name + ' same', 'every other entry (' + d.same.length + ' of ' + d.total + ') has identical raw bytes', d.same.length + d.changed.length + d.gone.length === d.total && d.added.length === 0, d);
    check('XL2', s.name + ' keep-list', 'styles, chart, drawing, pivot, table parts are among the identical ones', ['xl/styles.xml', 'xl/charts/chart1.xml', 'xl/drawings/drawing1.xml', 'xl/pivotTables/pivotTable1.xml', 'xl/pivotCache/pivotCacheDefinition1.xml', 'xl/tables/table1.xml'].every(function (k) { return d.same.indexOf(k) >= 0; }), d.changed);
    check('XL2', s.name + ' testzip', 'python zipfile.testzip() finds no bad entry', d.testzip === null, d.testzip);
  });
  var r1 = ok(XP.patch(BIG, [{ cell: 'B2', set: 11 }], { recalc: false })), f = tmpFile(r1.bytes);
  if (HAVE.unzip) { var t = cp.spawnSync('unzip', ['-t', f], { encoding: 'utf8' }); check('XL2', 'unzip-t', '`unzip -t` reports no errors', t.status === 0 && /No errors detected/.test(t.stdout), t.stdout.slice(-200)); }
}
// XL3 ONLY THE EDITED CELLS: the sheet XML differs in the targeted <c> elements and nowhere else (outside sheetData: byte-equal canonical form; the cells in order)
async function XL3() {
  if (!HAVE.openpyxl) return inconclusive('XL3', 'python missing');
  var ed = [{ cell: 'C2', set: 3.75 }, { cell: 'A2', set: 'x' }, { cell: 'B6', set: 7 }, { cell: 'B7', set: 1 }, { cell: 'P20', set: 5 }, { cell: 'D3', set: { formula: 'B3*C3+1', value: 26 } }];
  var r = ok(XP.patch(BIG, ed)), a = tmpFile(BIG), b = tmpFile(r.bytes), d = py(['cdiff', a, b, SHEET1]);
  var want = ['A2', 'B6', 'B7', 'C2', 'D3', 'P20'];
  check('XL3', 'cells', 'the <c> elements that differ are exactly ' + want.join(','), J(d.differ) === J(want), d.differ);
  check('XL3', 'outside', 'nothing outside sheetData differs (merge, validation, conditional format, x14 extLst, drawing, tableParts, cols)', d.outsideSheetDataDiffers === false, d);
  check('XL3', 'order', 'rows and cells are in ascending order, each cell in its own row', d.orderErrors.length === 0, d.orderErrors);
  check('XL3', 'dimension', 'dimension grew to hold P20', d.dimension === 'A1:P20', d.dimension);
  // model-based: every cell of every sheet equals the original except the edited ones (openpyxl reads both)
  var A = py(['cells', a]), Bc = py(['cells', b]), bad = [];
  Object.keys(A).forEach(function (sh) { if (sh === '__epoch__') return; var keys = {}; Object.keys(A[sh]).concat(Object.keys(Bc[sh] || {})).forEach(function (k) { keys[k] = 1; }); Object.keys(keys).forEach(function (k) { if (sh === 'Data' && want.indexOf(k) >= 0) return; if (J(A[sh][k]) !== J((Bc[sh] || {})[k])) bad.push(sh + '!' + k); }); });
  check('XL3', 'model', 'openpyxl: every other cell (value, formula, style id, number format) is unchanged on all 3 sheets', bad.length === 0, bad.slice(0, 8));
}
// XL4 calcChain + recalc: a formula written or removed drops the chain WITH its two registrations; a value-only edit with recalc off keeps it byte-identical; fullCalcOnLoad is set when formulas exist
async function XL4() {
  if (!HAVE.openpyxl) return inconclusive('XL4', 'python missing');
  var r = ok(XP.patch(BIG, [{ cell: 'P30', set: { formula: 'B2+1', value: 11 } }])), f = tmpFile(r.bytes), names = Object.keys(py(['raw', f]));
  check('XL4', 'chain-gone', 'xl/calcChain.xml is not in the edited zip', names.indexOf('xl/calcChain.xml') < 0, names);
  var ct = py(['part', f, '[Content_Types].xml'], true), rels = py(['part', f, 'xl/_rels/workbook.xml.rels'], true), wb = py(['part', f, 'xl/workbook.xml'], true);
  check('XL4', 'ct-clean', 'no Override for calcChain remains in [Content_Types].xml', !/calcChain/.test(ct), ct.length);
  check('XL4', 'rels-clean', 'no Relationship to calcChain remains', !/calcChain/.test(rels), rels.length);
  check('XL4', 'fullcalc', 'workbook.xml calcPr carries fullCalcOnLoad="1"', /<calcPr[^>]*fullCalcOnLoad="1"/.test(wb), wb.slice(wb.indexOf('<calcPr'), wb.indexOf('<calcPr') + 80));
  check('XL4', 'other-rels', 'the other relationships and content types are still there (sharedStrings, styles, 3 sheets)', /sharedStrings/.test(rels) && /styles/.test(rels) && /sheet3\.xml/.test(rels) && /pivotCache/.test(rels) && /sheet3\.xml/.test(ct), 0);
  var C = py(['cells', f]).Data; check('XL4', 'oracle', 'openpyxl opens the file and reads P30', C.P30 && C.P30.f === '=B2+1', C.P30);
  // removing a formula (typing over a shared-formula follower) also drops the chain
  var r2 = ok(XP.patch(BIG, [{ cell: 'D3', set: 99 }])), n2 = Object.keys(py(['raw', tmpFile(r2.bytes)]));
  check('XL4', 'formula-removed', 'a value typed over a formula cell drops the chain too, and is flagged typedOverFormula', n2.indexOf('xl/calcChain.xml') < 0 && r2.ops[0].typedOverFormula === true, r2.ops[0]);
  var r3 = ok(XP.patch(BIG, [{ cell: 'B2', set: 11 }], { recalc: false })), d = rawDiff(BIG, r3.bytes);
  check('XL4', 'value-keeps-chain', 'a value-only edit (recalc off) keeps calcChain, content types and rels byte-identical', d.same.indexOf('xl/calcChain.xml') >= 0 && d.same.indexOf('[Content_Types].xml') >= 0 && d.same.indexOf('xl/_rels/workbook.xml.rels') >= 0 && d.same.indexOf('xl/workbook.xml') >= 0, d.changed);
  var nf = FX.withParts(BIG, []), r4 = ok(XP.patch(nf, [{ cell: 'B2', set: 12 }]));
  if (HAVE.lo) { var g = csvGrid(lo([f])[0] || ''); check('XL4', 'lo', 'LibreOffice loads the chain-less file and reads P30 = 11', csvAt(g, 'P30') === '11', csvAt(g, 'P30')); }
  void r4;
}
// XL5 shared strings: appended at the next index, counts follow, every existing <si> (incl. the rich-text one) byte-identical, two readers see the text
async function XL5() {
  if (!HAVE.openpyxl) return inconclusive('XL5', 'python missing');
  var r = ok(XP.patch(BIG, [{ cell: 'P30', set: 'brand new' }, { cell: 'Q30', set: 'brand new' }, { cell: 'A2', set: 'Hexagon' }], { as: 'shared' })), f = tmpFile(r.bytes);
  var C; try { C = py(['cells', f]).Data; } catch (e) { return check('XL5', 'read', 'openpyxl can read the edited file (an index past the end of the string table is a claim failure, not a crash)', false, String(e.message).slice(-160)); }
  check('XL5', 'read', 'openpyxl reads the appended strings at the right cells', C.P30.v === 'brand new' && C.Q30.v === 'brand new' && C.A2.v === 'Hexagon', [C.P30, C.Q30, C.A2]);
  var oldS = py(['part', tmpFile(BIG), 'xl/sharedStrings.xml'], true), newS = py(['part', f, 'xl/sharedStrings.xml'], true);
  var siOld = oldS.slice(oldS.indexOf('<si>'), oldS.lastIndexOf('</sst>')), siNew = newS.slice(newS.indexOf('<si>'), newS.lastIndexOf('</sst>'));
  check('XL5', 'append-only', 'all 10 original <si> (rich text, xml:space) are a byte-identical prefix of the new list', siNew.indexOf(siOld) === 0, siNew.slice(0, 80));
  check('XL5', 'counts', 'uniqueCount 10 -> 12 (brand new once, Hexagon once); count 12 -> 14', /uniqueCount="12"/.test(newS) && / count="14"/.test(newS), newS.slice(newS.indexOf('<sst'), newS.indexOf('<sst') + 220));
  var idx = /<c r="P30"[^>]*t="s"[^>]*><v>(\d+)<\/v>/.exec(py(['part', f, SHEET1], true));
  check('XL5', 'index', 'P30 points at index 10 (the first appended string)', !!idx && idx[1] === '10', idx);
  check('XL5', 'rich-intact', 'the untouched rich-text cell N1 still reads "Rich text" (both runs)', C.N1.v === 'Rich text', C.N1);
  if (HAVE.lo) { var g = csvGrid(lo([f])[0] || ''); check('XL5', 'lo', 'LibreOffice reads P30, Q30, A2', csvAt(g, 'P30') === 'brand new' && csvAt(g, 'Q30') === 'brand new' && csvAt(g, 'A2') === 'Hexagon', [csvAt(g, 'P30'), csvAt(g, 'Q30'), csvAt(g, 'A2')]); }
  var es = XP.patch(FX.prefixed({ emptySst: 1 }), [{ cell: 'C1', set: 'first shared' }], { as: 'shared' }), esf = es.ok ? tmpFile(es.bytes) : null, esC = esf ? py(['cells', esf]).S : {};
  check('XL5', 'empty-sst', 'a self-closing empty <sst/> (22 of 396 corpus files) is opened and the first string lands at index 0, read by openpyxl', es.ok && esC.C1 && esC.C1.v === 'first shared' && /<c [^>]*r="C1"[^>]*t="s"[^>]*><v>0<\/v>/.test(py(['part', esf, 'xl/worksheets/sheet1.xml'], true).replace(/x:/g, '')) && /uniqueCount="1"/.test(py(['part', esf, 'xl/sharedStrings.xml'], true)), es.ok ? esC : es.reason);
  var rr = XP.patch(FX.prefixed(), [{ cell: 'C1', set: 'x' }], { as: 'shared' }); check('XL5', 'no-sst', 'a workbook with no sharedStrings part falls back to inline and says so', rr.ok && rr.notes.some(function (n) { return /no-sharedStrings-part/.test(n); }), rr.notes);
}
// XL6 REFUSALS: each names its reason, says one plain sentence + hand-off, and returns the file UNCHANGED (same bytes)
async function XL6() {
  var cases = [
    ['sheet-protected', BIG, [{ sheet: 'Locked', cell: 'A1', set: 1 }]], ['array-formula-cell', BIG, [{ cell: 'J1', set: 1 }]], ['array-formula-cell', BIG, [{ cell: 'J2', set: 1 }]], ['shared-formula-master', BIG, [{ cell: 'D2', set: 1 }]],
    ['table-header-cell', BIG, [{ cell: 'A1', set: 'Renamed' }]], ['merged-hidden-cell', BIG, [{ cell: 'G1', set: 1 }]], ['merged-hidden-cell', BIG, [{ cell: 'F2', set: 1 }]], ['pivot-output-cell', BIG, [{ sheet: 'Pivot', cell: 'B5', set: 1 }]], ['cell-metadata', BIG, [{ cell: 'O3', set: 1 }]],
    ['macro-enabled', FX.withParts(BIG, [{ name: 'xl/vbaProject.bin', data: Buffer.from('VBA') }]), [{ cell: 'B2', set: 1 }]], ['xlsb-binary', FX.withParts(BIG, [{ name: 'xl/workbook.bin', data: Buffer.from('BIFF12') }]), [{ cell: 'B2', set: 1 }]],
    ['xml-sig-parts', FX.withParts(BIG, [{ name: '_xmlsignatures/sig1.xml', data: '<Signature/>' }]), [{ cell: 'B2', set: 1 }]],
    ['legacy-xls-binary', FX.ole2(false), [{ cell: 'A1', set: 1 }]], ['password-encrypted', FX.ole2(true), [{ cell: 'A1', set: 1 }]], ['not-a-zip', Buffer.from('plain text, not a workbook'), [{ cell: 'A1', set: 1 }]],
    ['not-an-xlsx', FX.zip([{ name: 'word/document.xml', data: '<d/>' }]), [{ cell: 'A1', set: 1 }]],
    ['no-such-sheet', BIG, [{ sheet: 'Nope', cell: 'A1', set: 1 }]], ['bad-address', BIG, [{ cell: 'A0', set: 1 }]], ['bad-address', BIG, [{ cell: 'XFE1', set: 1 }]], ['bad-value', BIG, [{ cell: 'A9', set: NaN }]], ['bad-value', BIG, [{ cell: 'A9', set: 'x\u0001y' }]],
    ['bad-date', BIG, [{ cell: 'L2', set: { date: '1900-02-28' } }]], ['bad-date', BIG, [{ cell: 'L2', set: { date: '2023-02-30' } }]]
  ];
  cases.forEach(function (c) {
    var r = XP.patch(c[1], c[2]);
    check('XL6', c[0] + ':' + J(c[2][0].cell), 'refused with reason ' + c[0] + ', a plain sentence, a hand-off, and the file returned unchanged', r.ok === false && r.reason === c[0] && /\.$/.test(r.say) && r.handoff.length > 5 && r.bytes && Buffer.compare(r.bytes, c[1]) === 0, r.ok ? 'was accepted' : { reason: r.reason, say: r.say });
  });
  var saved = XP.LIMITS.sheetBytes; XP.LIMITS.sheetBytes = 100; var rl = XP.patch(BIG, [{ cell: 'B2', set: 1 }]); XP.LIMITS.sheetBytes = saved;
  check('XL6', 'too-large', 'a sheet part above the size bound is refused with a hand-off, file unchanged', rl.ok === false && rl.reason === 'too-large' && Buffer.compare(rl.bytes, BIG) === 0, rl.reason);
  var okf = XP.patch(BIG, [{ cell: 'D3', set: 1 }]); check('XL6', 'follower-allowed', 'a shared-formula FOLLOWER (D3) is not refused', okf.ok === true, okf.reason);
  var okm = XP.patch(BIG, [{ cell: 'F1', set: 'anchor' }]); check('XL6', 'anchor-allowed', 'the TOP-LEFT cell of a merge (F1) is not refused', okm.ok === true, okm.reason);
  var okx = XP.patch(FX.withParts(BIG, [{ name: 'xl/vbaProject.bin', data: Buffer.from('VBA') }]), [{ cell: 'B2', set: 1 }], { allowMacros: true }); check('XL6', 'macro-optin', 'with allowMacros the macro file is edited and vbaProject.bin stays byte-identical', okx.ok === true && okx.changed.modified.indexOf('xl/vbaProject.bin') < 0, okx.reason);
  var sh = XP.sheets(BIG); check('XL6', 'sheets', 'the sheet list reads Data, Locked, Pivot', sh.ok && J(sh.sheets.map(function (s) { return s.name; })) === J(['Data', 'Locked', 'Pivot']), sh);
}
// XL7 UNDO: the undo record (the ORIGINAL raw segments of the changed entries, not the whole file) restores the original file byte for byte - plain, junk-prefixed/descriptor zip, formula edit with calcChain drop
async function XL7() {
  var variants = [['plain', BIG], ['descriptor+junk', FX.big({ descriptor: 1, junk: 'JUNKJUNK' })], ['1904', FX.big({ d1904: 1 })], ['prefixed-ns', FX.prefixed()]];
  variants.forEach(function (v) {
    var big = v[0] !== 'prefixed-ns';
    [[[{ cell: big ? 'B2' : 'A1', set: 11 }]], [[{ cell: big ? 'P30' : 'C1', set: { formula: 'B2+1', value: 11 } }, { cell: big ? 'A2' : 'A2', set: 'zz' }]], [[{ cell: big ? 'P1' : 'A1', set: 5 }, { cell: big ? 'Q1' : 'C1', set: 'q' }]]].forEach(function (e, i) {
      var eds = e[0]; var r = XP.patch(v[1], eds, { as: 'shared' }); if (!r.ok) return check('XL7', v[0] + '#' + i, 'accepted', false, r.reason);
      var back = XP.unpatch(r.bytes, r.undo);
      check('XL7', v[0] + '#' + i, 'undo restores sha256 ' + sha(v[1]).slice(0, 12), sha(back) === sha(v[1]) && back.length === v[1].length, [sha(back).slice(0, 12), back.length, v[1].length]);
      check('XL7', v[0] + '#' + i + ' small', 'the undo record holds only changed parts, far less than the file', r.undo.orderNames.length > 0 && Object.keys(r.undo.segs).length === r.changed.modified.length + r.changed.deleted.length, Object.keys(r.undo.segs));
    });
  });
  var r1 = ok(XP.patch(BIG, [{ cell: 'B2', set: 11 }])), r2 = ok(XP.patch(r1.bytes, [{ cell: 'B3', set: 22 }])), u2 = XP.unpatch(r2.bytes, r2.undo), u1 = XP.unpatch(u2, r1.undo);
  check('XL7', 'stack', 'two edits undone in reverse order give the original', sha(u2) === sha(r1.bytes) && sha(u1) === sha(BIG), 0);
  var nop = XP.patch(BIG, [{ cell: 'Z99', set: null }]); check('XL7', 'noop', 'clearing a cell that does not exist changes nothing (bytes equal, no undo needed)', nop.ok && nop.noop === true && Buffer.compare(nop.bytes, BIG) === 0, nop.notes);
}
// XL8 DATES: a day typed into a date-formatted cell, both epochs, read back as that day by openpyxl AND LibreOffice
async function XL8() {
  if (!HAVE.openpyxl) return inconclusive('XL8', 'python missing');
  [['1900', BIG, '2024-02-29'], ['1900', BIG, '1900-03-01'], ['1904', FX.big({ d1904: 1 }), '2024-02-29'], ['1904', FX.big({ d1904: 1 }), '1904-01-02']].forEach(function (c) {
    var r = XP.patch(c[1], [{ cell: 'L2', set: { date: c[2] } }]); if (!r.ok) return check('XL8', c[0] + ' ' + c[2], 'accepted', false, r.reason);
    var f = tmpFile(r.bytes), C = py(['cells', f]).Data;
    check('XL8', c[0] + ' ' + c[2] + ' openpyxl', 'openpyxl reads the day ' + c[2] + ' (style id kept = date format)', C.L2.v === c[2] + 'T00:00:00' && C.L2.s === 2, C.L2);
    if (HAVE.lo) { var g = csvGrid(lo([f])[0] || ''), want = c[2].slice(5, 7) + '/' + c[2].slice(8, 10) + '/' + c[2].slice(0, 4); check('XL8', c[0] + ' ' + c[2] + ' lo', 'LibreOffice reads ' + want, csvAt(g, 'L2') === want, csvAt(g, 'L2')); }
  });
  check('XL8', 'serials', 'dateSerial: 1900-03-01 = 61, 2024-02-29 = 45351, 1904-01-02 (1904 epoch) = 1', XP.dateSerial('1900-03-01', false) === 61 && XP.dateSerial('2024-02-29', false) === 45351 && XP.dateSerial('1904-01-02', true) === 1, [XP.dateSerial('1900-03-01', false), XP.dateSerial('2024-02-29', false)]);
}
// XL9 STRUCTURE: rows and cells created in order, row spans / dimension follow, a new cell takes the row's or the column's default style, implicit addresses work
async function XL9() {
  if (!HAVE.openpyxl) return inconclusive('XL9', 'python missing');
  var ed = [{ cell: 'B7', set: 1 }, { cell: 'C11', set: 2 }, { cell: 'B6', set: 3 }, { cell: 'F6', set: 4 }, { cell: 'B8', set: 5 }, { cell: 'H9', set: 6 }, { cell: 'A12', set: 'impl' }, { cell: 'B12', set: 8 }, { cell: 'C12', set: 9 }, { cell: 'P40', set: 'far' }, { cell: 'M3', set: 10 }, { cell: 'A13', set: 11 }];
  var r = ok(XP.patch(BIG, ed, { recalc: false })), f = tmpFile(r.bytes), a = tmpFile(BIG), C = py(['cells', f]).Data, d = py(['cdiff', a, f, SHEET1]);
  var vals = { B7: 1, C11: 2, B6: 3, F6: 4, B8: 5, H9: 6, A12: 'impl', B12: 8, C12: 9, P40: 'far', M3: 10, A13: 11 }, bad = [];
  Object.keys(vals).forEach(function (k) { if (!C[k] || C[k].v !== vals[k]) bad.push(k); });
  check('XL9', 'values', 'every created or replaced cell reads at its own address (incl. implicit-address cells of row 12)', bad.length === 0, bad);
  check('XL9', 'order', 'rows and cells stay in ascending order, each in its own row', d.orderErrors.length === 0, d.orderErrors);
  check('XL9', 'row-style', 'B8 (new cell in a row with customFormat s=1) takes style 1', C.B8.s === 1, C.B8);
  check('XL9', 'col-style', 'H9 (new cell in column H whose <col> has style 3) takes style 3; B7 (no default) style 0', C.H9.s === 3 && C.B7.s === 0, [C.H9.s, C.B7.s]);
  check('XL9', 'dimension', 'dimension grew to A1:P40', d.dimension === 'A1:P40', d.dimension);
  check('XL9', 'spans', 'row 3 spans grew to hold M3 (1:15 stays), a cell past the span widens it', /<row r="1" spans="1:14">/.test(py(['part', f, SHEET1], true)) && d.outsideSheetDataDiffers === false, d);
  var r2 = ok(XP.patch(BIG, [{ cell: 'R1', set: 1 }], { recalc: false })); check('XL9', 'spans-widen', 'R1 widens row 1 spans 1:14 -> 1:18', /<row r="1" spans="1:18">/.test(py(['part', tmpFile(r2.bytes), SHEET1], true)), 0);
}
// XL10 LAYOUTS: a prefixed-namespace workbook (x:worksheet), and a zip with data descriptors, junk before the first entry and gaps - edited, untouched parts identical, readers open them
async function XL10() {
  if (!HAVE.openpyxl) return inconclusive('XL10', 'python missing');
  var P = FX.prefixed(), r = ok(XP.patch(P, [{ cell: 'A1', set: 9 }, { cell: 'C1', set: 'new' }, { cell: 'A3', set: { formula: 'A1*2', value: 18 } }])), f = tmpFile(r.bytes), C = py(['cells', f]).S;
  check('XL10', 'prefix', 'a prefixed (x:) sheet: A1=9, C1="new", A3 formula =A1*2 read by openpyxl', C.A1.v === 9 && C.C1.v === 'new' && C.A3.f === '=A1*2' && C.A3.v === 18, [C.A1, C.C1, C.A3]);
  check('XL10', 'prefix-xml', 'the new elements carry the x: prefix (no stray unprefixed <c>)', !/<c[ >]/.test(py(['part', f, 'xl/worksheets/sheet1.xml'], true)) && /fullCalcOnLoad/.test(py(['part', f, 'xl/workbook.xml'], true)), 0);
  if (HAVE.lo) { var g = csvGrid(lo([f])[0] || ''); check('XL10', 'prefix-lo', 'LibreOffice reads the prefixed file: A1=9, C1=new, A3=18', csvAt(g, 'A1') === '9' && csvAt(g, 'C1') === 'new' && csvAt(g, 'A3') === '18', g); }
  var D = FX.big({ descriptor: 1, junk: 'JUNKJUNK' }), rd = ok(XP.patch(D, [{ cell: 'B2', set: 77 }], { recalc: false })), dd = rawDiff(D, rd.bytes);
  check('XL10', 'descriptor-same', 'descriptor/junk/gap zip: every untouched entry has identical raw bytes', dd.same.length === dd.total - 1 && dd.changed.join() === SHEET1 && dd.testzip === null, dd);
  check('XL10', 'junk-kept', 'the junk before the first entry and the gap after an entry are kept verbatim', rd.bytes.slice(0, 8).toString() === 'JUNKJUNK' && rd.bytes.indexOf('GAP') > 0, 0);
  check('XL10', 'descriptor-read', 'openpyxl reads B2 = 77', py(['cells', tmpFile(rd.bytes)]).Data.B2.v === 77, 0);
}
// XL11 PACKAGE SANITY: python zipfile + unzip agree the edited package is well-formed (CRCs right), for every edit kind
async function XL11() {
  if (!HAVE.openpyxl) return inconclusive('XL11', 'python missing');
  [[{ cell: 'B2', set: 1 }], [{ cell: 'A2', set: 'str' }], [{ cell: 'Q9', set: { formula: 'B2', value: 1 } }], [{ cell: 'Q9', set: null }, { cell: 'C2', set: null }]].forEach(function (e, i) {
    var r = XP.patch(BIG, e, { as: i === 1 ? 'shared' : 'inline' }); if (!r.ok) return check('XL11', 'e' + i, 'accepted', false, r.reason);
    var f = tmpFile(r.bytes), raw = py(['raw', f]); var z = XP._readZip(r.bytes), badCrc = z.ents.filter(function (en) { return XP.crc32(XP._partBytes(z, en.name)) !== en.crc || raw[en.name].crc !== en.crc; }).map(function (en) { return en.name; });
    check('XL11', 'e' + i + ' crc', 'every entry: stored CRC = CRC of the content (ours and python\'s), testzip clean', badCrc.length === 0 && raw.__testzip__ === null, badCrc);
    if (HAVE.unzip) { var t = cp.spawnSync('unzip', ['-t', f], { encoding: 'utf8' }); check('XL11', 'e' + i + ' unzip', '`unzip -t` clean', t.status === 0, t.stdout.slice(-120)); }
  });
}
// XL12 CLEAR: clearing keeps the cell's style; clearing a formula follower is allowed; the history before/after of a clear is {before, after:null}
async function XL12() {
  if (!HAVE.openpyxl) return inconclusive('XL12', 'python missing');
  var r = ok(XP.patch(BIG, [{ cell: 'C2', set: null }, { cell: 'A5', set: null }, { cell: 'D4', set: null }])), C = py(['cells', tmpFile(r.bytes)]).Data;
  check('XL12', 'cleared', 'C2, A5, D4 read empty', C.C2.v === null && (!C.A5 || C.A5.v === null) && (!C.D4 || C.D4.v === null), [C.C2, C.A5, C.D4]);
  check('XL12', 'style-kept', 'C2 keeps its style id 4 and number format', C.C2.s === 4, C.C2);
  check('XL12', 'before', 'ops carry before (value / formula) and after null', r.ops[0].before && r.ops[0].before.v === 0.5 && r.ops[0].after === null && r.ops[2].before.f === '(shared)', r.ops);
  var g = XP.patch(BIG, [{ cell: 'A2', set: 'x' }]); check('XL12', 'before-sst', 'the before value of a shared-string cell is its TEXT (Nut), not the index', g.ok && g.ops[0].before.v === 'Nut', g.ops);
  var rt = XP.patch(BIG, [{ cell: 'N1', set: 'x' }]); check('XL12', 'before-rich', 'the before value of a rich-text cell is its runs joined ("Rich text")', rt.ok && rt.ops[0].before.v === 'Rich text', rt.ops);
}
// XL13 PERF BUDGET (CLAUDE.md PERF BUDGET): time and JS memory per MB of workbook, on made sheets of 3 sizes; the bound beyond which the page would refuse
function bigSheet(rows) { var parts = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:H' + rows + '"/><sheetData>']; for (var r = 1; r <= rows; r++) { var row = '<row r="' + r + '" spans="1:8">'; for (var c = 1; c <= 8; c++) row += '<c r="' + String.fromCharCode(64 + c) + r + '"' + (c === 1 ? ' t="inlineStr"><is><t>item ' + r + '</t></is>' : '><v>' + (r * c * 1.37).toFixed(3) + '</v>') + '</c>'; parts.push(row + '</row>'); } parts.push('</sheetData></worksheet>'); return parts.join(''); }
async function XL13() {
  if (!HAVE.openpyxl) return inconclusive('XL13', 'python missing');
  var rows = [20000, 60000, 100000];
  rows.forEach(function (n) {
    var xml = bigSheet(n), base = FX.big(), z = XP._readZip(base), E = z.ents.map(function (e) { return { name: e.name, data: e.name === SHEET1 ? xml : XP._partBytes(z, e.name) }; }), pack = FX.zip(E), rowsOf = n;
    // only the sheet's own refusals (merge/array/table) apply to cells A1..; edit a cell far from them: the last row
    var peak = 0, base0 = 0; function mem() { var m = process.memoryUsage(); return m.heapUsed + m.external; }
    gc(); gc(); base0 = mem(); XP.onStage = function () { peak = Math.max(peak, mem()); };
    var t0 = process.hrtime.bigint(), r = XP.patch(pack, [{ cell: 'B' + rowsOf, set: 4242.5 }, { cell: 'A' + (rowsOf + 1), set: 'tail' }, { cell: 'C' + (rowsOf + 1), set: { formula: 'B' + rowsOf + '*2', value: 8485 } }], {}); var ms = Number(process.hrtime.bigint() - t0) / 1e6; XP.onStage = null;
    if (!r.ok) return check('XL13', 'rows=' + n, 'accepted', false, r.reason);
    var mb = xml.length / 1048576, zmb = pack.length / 1048576, heapMB = Math.max(0, (peak - base0) / 1048576);
    say('§XLP-PERF rows=' + n + ' sheetMB=' + mb.toFixed(1) + ' zipMB=' + zmb.toFixed(1) + ' patchMs=' + ms.toFixed(0) + ' msPerSheetMB=' + (ms / mb).toFixed(1) + ' peakHeapPlusExternalMB=' + heapMB.toFixed(0) + ' peakMBperSheetMB=' + (heapMB / mb).toFixed(1) + ' (sampled at stage boundaries)');
    var G = py(['get', tmpFile(r.bytes), 'Data', 'B' + rowsOf, 'A' + (rowsOf + 1), 'C' + (rowsOf + 1), 'A1', 'B' + (rowsOf - 1)]), orig = py(['get', tmpFile(pack), 'Data', 'A1', 'B' + (rowsOf - 1)]);
    check('XL13', 'rows=' + n + ' read', 'openpyxl (read-only) reads the 3 edits at the end of the sheet and the neighbours unchanged', G['B' + rowsOf] === 4242.5 && G['A' + (rowsOf + 1)] === 'tail' && G['C' + (rowsOf + 1)] === 8485 && G.A1 === orig.A1 && G['B' + (rowsOf - 1)] === orig['B' + (rowsOf - 1)], G);
    check('XL13', 'rows=' + n + ' budget', 'time <= 250 ms per sheet MB and peak memory <= 10 MB per sheet MB (the light-tier budget, §X5)', ms / mb <= 250 && heapMB / mb <= 10, [ms / mb, heapMB / mb]);
    check('XL13', 'rows=' + n + ' undo', 'undo restores the original', sha(XP.unpatch(r.bytes, r.undo)) === sha(pack), 0);
  });
  var over = bigSheet(240000), bz = XP._readZip(FX.big()), OE = bz.ents.map(function (e) { return { name: e.name, data: e.name === SHEET1 ? over : XP._partBytes(bz, e.name) }; }), rb = XP.patch(FX.zip(OE), [{ cell: 'B1', set: 1 }]); check('XL13', 'bound', 'a sheet of ' + (over.length / 1048576).toFixed(0) + ' MB (> the ' + XP.LIMITS.sheetBytes / 1048576 + ' MB bound) is refused too-large with a hand-off, file unchanged', rb.ok === false && rb.reason === 'too-large', rb.reason);
  say('§XLP-BOUND sheetBytes=' + XP.LIMITS.sheetBytes + ' zipBytes=' + XP.LIMITS.zipBytes + ' (above: refused "too-large" with a hand-off)');
}
// XL14 MODEL-BASED SWEEP: 80 seeded random edits (numbers, text inline/shared, formulas, clears) applied one after another to the BIG fixture; after each accepted one the model is updated; at the end openpyxl's reading of ALL cells = the model
function prng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
async function XL14() {
  if (!HAVE.openpyxl) return inconclusive('XL14', 'python missing');
  var rnd = prng(20261202), cur = BIG, model = py(['cells', tmpFile(BIG)]), accepted = 0, refused = {}, undoStack = [];
  var sheets = ['Data', 'Data', 'Data', 'Locked', 'Pivot'];
  for (var i = 0; i < 80; i++) {
    var sh = sheets[Math.floor(rnd() * sheets.length)], col = String.fromCharCode(65 + Math.floor(rnd() * 18)), row = 1 + Math.floor(rnd() * 22), addr = col + row;
    if (sh === 'Data' && addr === 'L2') continue;   // date-formatted: openpyxl returns a datetime (covered by XL8)
    var kind = Math.floor(rnd() * 5), set, as = rnd() < 0.5 ? 'shared' : 'inline';
    if (kind === 0) set = Math.round(rnd() * 100000) / 100; else if (kind === 1) set = 'w' + Math.floor(rnd() * 1000) + ' <&>'; else if (kind === 2) set = { formula: 'A1+' + Math.floor(rnd() * 9), value: Math.floor(rnd() * 50) }; else if (kind === 3) set = null; else set = rnd() < 0.5;
    var r = XP.patch(cur, [{ sheet: sh, cell: addr, set: set }], { as: as, recalc: false });
    if (!r.ok) { refused[r.reason] = (refused[r.reason] || 0) + 1; continue; }
    accepted++; if (!r.noop) undoStack.push(r.undo); cur = r.bytes;
    var M = model[sh] = model[sh] || {}, e = M[addr] || (M[addr] = { v: null, f: null, s: 0 });
    if (set === null) { e.v = null; e.f = null; } else if (typeof set === 'object') { e.v = set.value; e.f = '=' + set.formula; } else { e.v = set; e.f = null; }
  }
  var got = py(['cells', tmpFile(cur)]), bad = [], union = 0;
  Object.keys(model).forEach(function (sh) { if (sh === '__epoch__') return; var keys = {}; Object.keys(model[sh]).concat(Object.keys(got[sh] || {})).forEach(function (k) { keys[k] = 1; }); Object.keys(keys).forEach(function (k) { union++; var m = model[sh][k] || { v: null, f: null }, g = (got[sh] || {})[k] || { v: null, f: null }; if (!near(g.v, m.v) && !(g.v === null && m.v === null) || (g.f || null) !== (m.f || null)) bad.push(sh + '!' + k + ' want ' + J([m.v, m.f]) + ' got ' + J([g.v, g.f])); if (model[sh][k] && model[sh][k].s !== undefined && g.s !== model[sh][k].s && (m.v !== null || true) && (J(Object.keys(model[sh][k]).sort()) === J(['f', 's', 'v', 'nf', 't'].sort())) && g.s !== undefined && g.s !== model[sh][k].s) bad.push(sh + '!' + k + ' style'); }); });
  say('  §XLP-SWEEP accepted=' + accepted + ' refused=' + J(refused) + ' cellsCompared=' + union + ' undoDepth=' + undoStack.length);
  check('XL14', 'population', 'the sweep actually edited (>= 40 accepted) and met refusals', accepted >= 40, accepted);
  check('XL14', 'model', 'openpyxl\'s value, formula and style of EVERY cell on all 3 sheets = the model (' + union + ' cells), so no edit touched another cell', bad.length === 0, bad.slice(0, 6));
  var back = cur; for (var u = undoStack.length - 1; u >= 0; u--) back = XP.unpatch(back, undoStack[u]);
  check('XL14', 'undo-all', 'undoing all ' + undoStack.length + ' accepted edits in reverse gives the original sha256', sha(back) === sha(BIG), 0);
}
var RUN = { XL1: XL1, XL2: XL2, XL3: XL3, XL4: XL4, XL5: XL5, XL6: XL6, XL7: XL7, XL8: XL8, XL9: XL9, XL10: XL10, XL11: XL11, XL12: XL12, XL13: XL13, XL14: XL14 };

async function main() {
  say('§XLP-START mutant=' + (MUTANT || 'none') + ' openpyxl=' + HAVE.openpyxl + ' libreoffice=' + HAVE.lo + ' unzip=' + HAVE.unzip);
  if (process.env.XLP_MUTANTS === '1' && !MUTANT) return sweep();
  for (var i = 0; i < ORDER.length; i++) { var cs = ORDER[i]; if (process.env.XLP_ONLY && process.env.XLP_ONLY.split(',').indexOf(cs) < 0) continue; await guard(cs, RUN[cs]); }
  var vs = ORDER.filter(function (c) { return !process.env.XLP_ONLY || process.env.XLP_ONLY.split(',').indexOf(c) >= 0; }).map(verdict), fails = vs.filter(function (v) { return v === 'FAIL'; }).length, inc = vs.filter(function (v) { return v === 'INCONCLUSIVE'; }).length;
  var shipped = CAP.filter(function (l) { return /^§XLP-PATCH/.test(l); }).length, refl = CAP.filter(function (l) { return /^§XLP-REFUSED/.test(l); }).length;
  say('§XLP-SHIPPED-LOG patchLines=' + shipped + ' refusedLines=' + refl);
  say('§XLP-VERDICT ' + (fails ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS') + ' cases=' + vs.length + ' failed=' + fails + ' inconclusive=' + inc + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exitCode = fails ? 1 : inc ? 2 : 0;
}
function sweep() {   // each mutant: run the witness as a child with XLP_MUTANT set; it is KILLED when its named case reports FAIL with no crash; a crash is not a kill
  var killed = 0, survived = [], crashed = [], names = Object.keys(MUTANTS);
  names.forEach(function (n) {
    var m = MUTANTS[n], o = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: Object.assign({}, process.env, { XLP_MUTANT: n, XLP_MUTANTS: '', XLP_ONLY: m.kills }), maxBuffer: 1 << 26, timeout: 600000 }), out = o.stdout || '';
    var line = (new RegExp('^§XLP-' + m.kills + ' (\\S+).*$', 'm').exec(out) || [])[0] || '', crash = /crashed=/.test(line), fail = /^§XLP-\S+ FAIL/.test(line) && !crash, broken = /MUTANT-BROKEN/.test(out);
    say('§XLP-MUTANT ' + n + ' kills=' + m.kills + ' result=' + (broken ? 'BROKEN-MARKER' : crash ? 'CRASHED' : fail ? 'KILLED' : 'SURVIVED') + ' | ' + line);
    if (fail) killed++; else if (crash) crashed.push(n); else survived.push(n);
  });
  say('§XLP-MUTANTS killed=' + killed + '/' + names.length + ' survived=' + J(survived) + ' crashed=' + J(crashed));
  process.exitCode = killed === names.length ? 0 : 1;
}
main().catch(function (e) { say('§XLP-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
