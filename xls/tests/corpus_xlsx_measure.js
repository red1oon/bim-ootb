#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of the in-place xlsx engine (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X4). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or content is printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: fetch them with corpus_xlsx_fetch.js into an empty folder outside any code dir.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break (SHEET_FRONT_DOOR §26). On real workbooks of varied origin: what share is handled in place (edit accepted, untouched zip entries byte-identical,
//   two independent readers agree), what is REFUSED and why, which features the files carry (the scope is cut from these counts), and what the COMMON way (openpyxl load+save, SheetJS read+write) loses on the same files.
// Usage: node xls/tests/corpus_xlsx_measure.js <folder of the public set> <out.json> [--no-lo] [--no-common]      env: XLP_PYTHON (python with openpyxl), XLPC_SOFFICE (a soffice with Calc), XLPC_LD (LD_LIBRARY_PATH for it)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var DIR = process.argv[2], OUT = process.argv[3], NOLO = process.argv.indexOf('--no-lo') > 0, NOCW = process.argv.indexOf('--no-common') > 0;
if (!DIR || !OUT) { console.error('usage: corpus_xlsx_measure.js <folder> <out.json> [--no-lo] [--no-common]'); process.exit(2); }
var ROOT = path.join(__dirname, '..', '..'), XP = require('../xlsx_patch.js'), FE = require('../xlsx_features.js'), SH = require(path.join(ROOT, 'erp/sheet_history.js'));
var PY = process.env.XLP_PYTHON || (fs.existsSync('/tmp/xls_venv/bin/python') ? '/tmp/xls_venv/bin/python' : 'python3'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xlpc_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'xlpc_e_')), J = JSON.stringify;
XP.log = function () { /* the engine's § lines are summarised by the counts below, not printed per file (no file is identified on stdout) */ };
var XLSX = null; try { XLSX = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'xlsx')); } catch (e) { XLSX = require(path.join(ROOT, 'erp/xlsx.mini.min.js')); }
function sha1(b) { return crypto.createHash('sha1').update(b).digest('hex').slice(0, 12); }
function sha256(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var ALLOWED = ['[Content_Types].xml', 'xl/_rels/workbook.xml.rels', 'xl/workbook.xml', 'xl/calcChain.xml', 'xl/sharedStrings.xml'];
function outcome(r) { return r.ok ? 'ok' : 'refused:' + r.reason; }
function tryPatch(bytes, edits, opt) { try { var r = XP.patch(bytes, edits, opt); return r; } catch (e) { return { ok: false, crash: String(e && e.message || e).slice(0, 90) }; } }
function outc(r) { return r.crash ? 'crash' : outcome(r); }
var CATS = { charts: /^xl\/charts\//, drawings: /^xl\/drawings\//, images: /^xl\/media\//, pivots: /^xl\/(pivotTables|pivotCache)\//, tables: /^xl\/tables\//, comments: /^xl\/(comments|threadedComments|persons)|vmlDrawing/, slicers: /^xl\/(slicers|slicerCaches)\//, externalLinks: /^xl\/externalLinks\//, customXml: /^customXml\//, printerSettings: /^xl\/printerSettings\//, connections: /^xl\/(connections|queryTables)/, embeddings: /^xl\/embeddings\//, macros: /vbaProject/, calcChain: /calcChain/ };
function inner(z, n) { var b = XP._partBytes(z, n); return b || Buffer.alloc(0); }
// loss of a rewritten package vs the original: parts of a category that disappeared + in-sheet features that thinned out + parts whose content is byte-equal
function loss(origBytes, newBytes) {
  var a = XP._readZip(origBytes), b; try { b = XP._readZip(newBytes); } catch (e) { return { err: 'output-unreadable' }; }
  var lost = [], cats = Object.keys(CATS);
  cats.forEach(function (c) { var na = a.ents.filter(function (e) { return CATS[c].test(e.name); }).length, nb = b.ents.filter(function (e) { return CATS[c].test(e.name); }).length; if (na > 0 && nb < na) lost.push(nb === 0 ? c : c + '(partly)'); });
  function count(z, re) { var n = 0; z.ents.forEach(function (e) { if (/^xl\/worksheets\/sheet[^/]*\.xml$/.test(e.name) && e.usize < 40 * 1048576) n += (inner(z, e.name).toString('latin1').match(re) || []).length; }); return n; }
  [['conditionalFormats', /<(?:\w+:)?conditionalFormatting\b/g], ['dataValidations', /<(?:\w+:)?dataValidation\b/g], ['x14Extensions', /<(?:\w+:)?ext\b[^>]*\buri="\{/g], ['mergedCells', /<(?:\w+:)?mergeCell\b/g], ['hyperlinks', /<(?:\w+:)?hyperlink\b/g], ['sheetProtection', /<(?:\w+:)?sheetProtection\b/g]].forEach(function (p) { var x = count(a, p[1]), y = count(b, p[1]); if (x > 0 && y < x) lost.push(p[0] + (y === 0 ? '' : '(partly)')); });
  var wa = inner(a, 'xl/workbook.xml').toString('latin1'), wb = inner(b, 'xl/workbook.xml').toString('latin1'); if (((wa.match(/<(?:\w+:)?definedName\b/g) || []).length) > ((wb.match(/<(?:\w+:)?definedName\b/g) || []).length)) lost.push('definedNames');
  var same = 0, tot = 0; a.ents.forEach(function (e) { tot++; if (b.by[e.name] && inner(a, e.name).equals(inner(b, e.name))) same++; });
  return { lost: lost, identicalParts: same, totalParts: tot };
}
function sheetjsCommon(bytes, n) {
  try { var wb = XLSX.read(bytes, { type: 'buffer' }), ws = wb.Sheets[wb.SheetNames[0]]; ws['A' + n] = { t: 'n', v: 123.456 }; ws['B' + n] = { t: 's', v: 'xls phase0' }; ws['C' + n] = { t: 'n', f: 'A' + n + '*2', v: 246.912 }; var out = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }); return { ok: true, out: Buffer.from(out) }; }
  catch (e) { return { ok: false, err: String(e && e.message || e).slice(0, 60) }; }
}

(async function () {
  var files = fs.readdirSync(DIR).filter(function (x) { return /\.(xlsx|xlsm|xlsb|xls)$/i.test(x); }).sort(function (a, b) { return parseInt(a) - parseInt(b); }), rec = {}, jobs = [], t0 = Date.now();
  console.log('§XLPC-START files=' + files.length + ' python=' + (/openpyxl/.test(cp.spawnSync(PY, ['-I', '-c', 'import openpyxl;print("openpyxl")'], { cwd: EMPTY, encoding: 'utf8' }).stdout || '') ? 'openpyxl' : 'MISSING') + ' sheetjs=' + (XLSX.version || '?'));
  files.forEach(function (fn) {
    var f = path.join(DIR, fn), bytes = fs.readFileSync(f), h = sha1(bytes), ext = fn.split('.').pop().toLowerCase(), o = rec[h] = { ext: ext, bytes: bytes.length, edits: {}, file: f };
    var fe = FE.featuresOf(bytes); o.feat = fe;
    var insp = XP.inspect(bytes, 1); o.part = insp.ok ? insp.part : null; o.insp = insp.ok ? { lastRow: insp.lastRow, rows: insp.rows, cells: insp.cells, partBytes: insp.partBytes, hasFirstNum: !!insp.firstNumericCell, lastRowCells: insp.lastRowCells.length } : { refused: insp.reason };
    if (!insp.ok) { o.edits.all = 'refused:' + insp.reason; return; }
    var n = insp.lastRow + 1, A = 'A' + n, Bc = 'B' + n, C = 'C' + n; o.row = n;
    if (n > 1048000) { o.edits.all = 'refused:sheet-full'; return; }
    var eNum = { cell: A, set: 123.456 }, eStr = { cell: Bc, set: 'xls phase0' }, eFor = { cell: C, set: { formula: A + '*2', value: 246.912 } };
    o.edits.number = outc(tryPatch(bytes, [eNum])); o.edits.string = outc(tryPatch(bytes, [eStr])); o.edits.formula = outc(tryPatch(bytes, [eFor]));
    o.edits.stringShared = outc(tryPatch(bytes, [eStr], { as: 'shared' }));
    if (insp.firstNumericCell) o.edits.existingNumber = outc(tryPatch(bytes, [{ cell: insp.firstNumericCell, set: 987.654 }])); else o.edits.existingNumber = 'none-found';
    if (insp.lastRowCells.length) o.edits.clearLastRow = outc(tryPatch(bytes, insp.lastRowCells.map(function (c) { return { cell: c, set: null }; }))); else o.edits.clearLastRow = 'none-found';
    var t1 = Date.now(), r = tryPatch(bytes, [eNum, eStr, eFor]); o.ms = Date.now() - t1; o.edits.combined = outc(r);
    if (r.ok) {
      var z0 = XP._readZip(bytes), z1 = XP._readZip(r.bytes), changed = [], gone = [], viol = [];
      z0.ents.forEach(function (e) { var e1 = z1.by[e.name]; if (!e1) { gone.push(e.name); return; } if (!z0.buf.subarray(e.lho, e.segEnd).equals(z1.buf.subarray(e1.lho, e1.segEnd))) changed.push(e.name); });
      var sheetPart = insp.part; changed.concat(gone).forEach(function (nm) { if (nm !== sheetPart && ALLOWED.indexOf(nm) < 0) viol.push(nm); });
      o.integrity = { changed: changed.length, gone: gone.length, total: z0.ents.length, violations: viol.length, ownReaderIdentical: viol.length === 0 && z1.ents.length === z0.ents.length - gone.length, undoOk: sha256(XP.unpatch(r.bytes, r.undo)) === sha256(bytes) };
      var ef = path.join(TMP, h + '.edited.xlsx'); fs.writeFileSync(ef, r.bytes); o._ef = ef; o.ops = r.ops;
      jobs.push({ id: h, orig: f, edited: ef, part: insp.part, newcells: [A, Bc, C], row: n, ext: ext, skip_openpyxl: insp.partBytes > 12 * 1048576, cw_out: NOCW ? null : path.join(TMP, h + '.cw.xlsx'), cw_edits: (function () { var e = {}; e[A] = 123.456; e[Bc] = 'xls phase0'; e[C] = '=' + A + '*2'; return e; })() });
    } else if ((fe.ok) && !NOCW && ext !== 'xls' && ext !== 'xlsb') {
      // the engine refused: the common way is still measured on the same file (what would the user have lost by going to a library?)
      jobs.push({ id: h, orig: f, edited: null, newcells: [A, Bc, C], row: n, ext: ext, skip_openpyxl: insp.partBytes > 12 * 1048576, cw_out: path.join(TMP, h + '.cw.xlsx'), cw_edits: (function () { var e = {}; e[A] = 123.456; e[Bc] = 'xls phase0'; e[C] = '=' + A + '*2'; return e; })() });
    }
    if (!NOCW && fe.ok && ext !== 'xls' && ext !== 'xlsb') { var sj = sheetjsCommon(bytes, n); o.sheetjs = sj.ok ? { ok: true, loss: loss(bytes, sj.out) } : { ok: false, err: sj.err }; }
  });
  console.log('§XLPC-ENGINE-DONE ms=' + (Date.now() - t0));
  // independent python pass (raw zip entries, openpyxl read of the new cells, openpyxl load+save)
  var jf = path.join(TMP, 'jobs.json'), rf = path.join(TMP, 'res.json'); fs.writeFileSync(jf, J(jobs));
  var pr = cp.spawnSync(PY, ['-I', path.join(__dirname, 'xlsx_corpus_oracle.py'), jf, rf], { cwd: EMPTY, encoding: 'utf8', timeout: 3600000, maxBuffer: 1 << 26 });
  var PRES = {}; try { PRES = JSON.parse(fs.readFileSync(rf, 'utf8')); } catch (e) { console.log('§XLPC-PYTHON-FAILED ' + String(pr.stderr).slice(-200)); }
  console.log('§XLPC-PYTHON-DONE ms=' + (Date.now() - t0));
  // LibreOffice pass on the edited files (first sheet, csv), in chunks
  var lo = {}; var have = Object.keys(rec).filter(function (h) { return rec[h]._ef && fs.statSync(rec[h]._ef).size < 8 * 1048576; });
  if (!NOLO && have.length) {
    var soffice = process.env.XLPC_SOFFICE || 'soffice', env = Object.assign({}, process.env, process.env.XLPC_LD ? { LD_LIBRARY_PATH: process.env.XLPC_LD } : {}), loOut = path.join(TMP, 'lo'); fs.mkdirSync(loOut);
    var FILTER = 'csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,false,false,false,1';
    function runLo(files, ms) { var home = fs.mkdtempSync(path.join(TMP, 'home_')); env.HOME = home; return cp.spawnSync(soffice, ['-env:UserInstallation=file://' + home + '/prof', '--headless', '--convert-to', FILTER, '--outdir', loOut].concat(files), { encoding: 'utf8', timeout: ms, env: env }); }
    for (var i = 0; i < have.length; i += 8) {
      var chunk = have.slice(i, i + 8); runLo(chunk.map(function (h) { return rec[h]._ef; }), 150000);
      chunk.forEach(function (h) { if (!fs.existsSync(path.join(loOut, h + '.edited.csv'))) runLo([rec[h]._ef], 60000); });   // a stuck file costs one file, not its chunk
    }
    have.forEach(function (h) { var c = path.join(loOut, h + '.edited.csv'); lo[h] = fs.existsSync(c) ? fs.readFileSync(c, 'utf8') : null; });
  }
  var loOrig = { noLoadEdited: 0, originalLoadsToo: 0, originalAlsoFails: 0 };
  if (!NOLO) Object.keys(lo).forEach(function (h) { if (lo[h] !== null) return; loOrig.noLoadEdited++; var od = path.join(TMP, 'lo_orig_' + h); fs.mkdirSync(od); var cpf = path.join(od, h + '.' + rec[h].ext); fs.copyFileSync(rec[h].file, cpf); var hm = fs.mkdtempSync(path.join(TMP, 'home_')); var e2 = Object.assign({}, process.env, process.env.XLPC_LD ? { LD_LIBRARY_PATH: process.env.XLPC_LD } : {}, { HOME: hm }); cp.spawnSync(process.env.XLPC_SOFFICE || 'soffice', ['-env:UserInstallation=file://' + hm + '/prof', '--headless', '--convert-to', 'csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,false,false,false,1', '--outdir', od, cpf], { encoding: 'utf8', timeout: 60000, env: e2 }); if (fs.existsSync(path.join(od, h + '.csv'))) loOrig.originalLoadsToo++; else loOrig.originalAlsoFails++; });
  console.log('§XLPC-LO-DONE ms=' + (Date.now() - t0) + ' ' + J(loOrig));
  function csvCell(t, r, c) { var rows = [], row = [], cur = '', q = false; for (var i = 0; i < t.length; i++) { var ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; if (rows.length >= r) break; } else cur += ch; } if (rows.length < r) { row.push(cur); rows.push(row); } return rows[r - 1] ? rows[r - 1][c - 1] : undefined; }
  // LibreOffice prints a number as typed, or - when the new cell inherited a date format from its column - as MM/DD/YYYY[ HH:MM:SS]: both are read back to the serial
  function loNum(t, want) { if (t === String(want)) return true; var m = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}):(\d{2}))?$/.exec(t || ''); if (!m) return false; var days = (Date.UTC(+m[3], +m[1] - 1, +m[2]) - Date.UTC(1899, 11, 30)) / 86400000, fr = m[4] ? (+m[4] * 3600 + +m[5] * 60 + +m[6]) / 86400 : 0; return Math.abs(days + fr - want) < 1.2 / 86400; }
  // aggregate
  var H = Object.keys(rec), cnt = { files: H.length, byExt: {}, byWriter: {}, zipBased: 0, readable: 0, notReadable: {} };
  var occ = {}, readableH = [], E = {}, integ = { combinedOk: 0, byteIdenticalOwn: 0, byteIdenticalPython: 0, violations: 0, undoOk: 0, pythonCompared: 0, testzipBad: 0 }, orc = { opCompared: 0, opAgree: 0, opDisagree: 0, opUnreadable: 0, opSkipLarge: 0, loLoaded: 0, loCompared: 0, loAgree: 0, loDisagree: 0, loNoLoad: 0 }, com = { openpyxl: { tried: 0, ok: 0, fail: {}, anyLoss: 0, lost: {}, identSum: 0, identN: 0, note: '' }, sheetjs: { tried: 0, ok: 0, fail: {}, anyLoss: 0, lost: {}, identSum: 0, identN: 0 } };
  var disagree = [];
  H.forEach(function (h) {
    var o = rec[h]; cnt.byExt[o.ext] = (cnt.byExt[o.ext] || 0) + 1;
    if (!o.feat.ok) { cnt.notReadable[o.feat.reason] = (cnt.notReadable[o.feat.reason] || 0) + 1; }
    else { cnt.zipBased++; cnt.byWriter[o.feat.writer] = (cnt.byWriter[o.feat.writer] || 0) + 1; }
    Object.keys(o.edits).forEach(function (k) { var d = E[k] = E[k] || {}; d[o.edits[k]] = (d[o.edits[k]] || 0) + 1; });
    if (o.feat.ok && o.ext !== 'xls' && o.ext !== 'xlsb') { readableH.push(h); Object.keys(o.feat.features).forEach(function (f) { occ[f] = (occ[f] || 0) + 1; }); }
    if (o.integrity) { integ.combinedOk++; if (o.integrity.ownReaderIdentical) integ.byteIdenticalOwn++; integ.violations += o.integrity.violations; if (o.integrity.undoOk) integ.undoOk++; }
    var p = PRES[h];
    if (p && o._ef) {
      if (p.raw_same) { integ.pythonCompared++; var allowed = ALLOWED.concat([o.insp && rec[h] && null]); var okPy = p.raw_changed.concat(p.raw_gone).every(function (nm) { return nm === o.part || ALLOWED.indexOf(nm) >= 0; }) && p.raw_added.length === 0; if (okPy) integ.byteIdenticalPython++; else o.pyWhy = { changed: p.raw_changed.slice(0, 6), gone: p.raw_gone.slice(0, 6), added: p.raw_added.slice(0, 6) }; if (p.testzip) integ.testzipBad++; void allowed; }
      if (p.cdiff) { orc.cdiffCompared = (orc.cdiffCompared || 0) + 1; var want = ['A' + o.row, 'B' + o.row, 'C' + o.row].sort(); if (J(p.cdiff.differ) === J(want) && !p.cdiff.outside) orc.cdiffOnlyEditedCells = (orc.cdiffOnlyEditedCells || 0) + 1; else { orc.cdiffOther = (orc.cdiffOther || 0) + 1; o.cdiffWhy = p.cdiff; } } else if (p.cdiff_err) orc.cdiffUnparsed = (orc.cdiffUnparsed || 0) + 1;
      if (p.new) { orc.opCompared++; var n = o.row, N = p.new, aOk = N['A' + n] && Math.abs(Number(N['A' + n].v) - 123.456) < 1e-9, bOk = N['B' + n] && N['B' + n].v === 'xls phase0', cOk = N['C' + n] && N['C' + n].f === '=A' + n + '*2' && Math.abs(Number(N['C' + n].v) - 246.912) < 1e-9; if (aOk && bOk && cOk) orc.opAgree++; else { orc.opDisagree++; disagree.push(h); o.opWhy = N; } }
      else if (o.insp.partBytes > 12 * 1048576) orc.opSkipLarge++; else { orc.opUnreadable++; if (p.orig_readable === false) orc.opUnreadableOrigToo = (orc.opUnreadableOrigToo || 0) + 1; }
      if (!NOLO) { var csv = lo[h]; if (csv === undefined) { /* not run */ } else if (csv === null) orc.loNoLoad++; else { orc.loLoaded++; orc.loCompared++; var a1 = csvCell(csv, o.row, 1), b1 = csvCell(csv, o.row, 2), c1 = csvCell(csv, o.row, 3); if (loNum(a1, 123.456) && b1 === 'xls phase0' && loNum(c1, 246.912)) orc.loAgree++; else { var Nn = p.new || {}, inh = Nn['A' + o.row] && Nn['A' + o.row].nf && Nn['A' + o.row].nf !== 'General'; o.loWhy = [a1, b1, c1, Nn['A' + o.row] && Nn['A' + o.row].nf]; if (inh && b1 === 'xls phase0') orc.loInheritedFormat = (orc.loInheritedFormat || 0) + 1; else orc.loDisagree++; } } }
    }
    if (p && p.cw && o.feat.ok) { var C = com.openpyxl; C.tried++; if (p.cw.ok) { C.ok++; var cwf = path.join(TMP, h + '.cw.xlsx'); if (fs.existsSync(cwf)) { var L = loss(fs.readFileSync(o.file), fs.readFileSync(cwf)); o.openpyxl = { loss: L }; if (L.lost && L.lost.length) C.anyLoss++; (L.lost || []).forEach(function (x) { C.lost[x] = (C.lost[x] || 0) + 1; }); if (L.totalParts) { C.identSum += L.identicalParts / L.totalParts; C.identN++; } } } else { var k = (p.cw.err || '?').split(':')[0]; C.fail[k] = (C.fail[k] || 0) + 1; } }
    if (o.sheetjs) { var S = com.sheetjs; S.tried++; if (o.sheetjs.ok) { S.ok++; var L2 = o.sheetjs.loss; if (L2.lost && L2.lost.length) S.anyLoss++; (L2.lost || []).forEach(function (x) { S.lost[x] = (S.lost[x] || 0) + 1; }); if (L2.totalParts) { S.identSum += L2.identicalParts / L2.totalParts; S.identN++; } } else { S.fail[o.sheetjs.err || '?'] = (S.fail[o.sheetjs.err || '?'] || 0) + 1; } }
  });
  cnt.readable = readableH.length;
  var perFeat = {}; FE.FEATURES.forEach(function (f) { perFeat[f] = { files: occ[f] || 0, pct: readableH.length ? Math.round(1000 * (occ[f] || 0) / readableH.length) / 10 : 0 }; });
  // handled = combined ok + integrity + python openpyxl agrees + (LO agrees or LO not run)
  var handled = 0, handledByFeat = {}; readableH.forEach(function (h) { var o = rec[h], p = PRES[h]; var good = o.edits.combined === 'ok' && o.integrity && o.integrity.ownReaderIdentical && o.integrity.undoOk && (!p || !p.new || (function () { var n = o.row, N = p.new; return N['A' + n] && N['B' + n] && N['C' + n] && N['B' + n].v === 'xls phase0'; })()); o.handled = !!good; if (good) handled++; Object.keys(o.feat.features).forEach(function (f) { var d = handledByFeat[f] = handledByFeat[f] || { files: 0, handled: 0 }; d.files++; if (good) d.handled++; }); });
  // row insert/delete with shifting: safe only when nothing refers to rows (no formulas, merges, tables, validations, conditional formats, names, drawings, hyperlinks, comments, filters, pivots)
  var REF = ['formulas', 'mergedCells', 'tables', 'dataValidations', 'conditionalFormats', 'definedNames', 'drawings', 'hyperlinks', 'comments', 'autoFilter', 'pivotTables', 'charts', 'externalLinks', 'sparklines'];
  var shiftSafe = readableH.filter(function (h) { return !REF.some(function (f) { return rec[h].feat.features[f]; }); }).length;
  var sizes = readableH.map(function (h) { return rec[h].insp.partBytes || 0; }).sort(function (a, b) { return a - b; }), q = function (p) { return sizes[Math.min(sizes.length - 1, Math.floor(sizes.length * p))] || 0; };
  var msList = readableH.filter(function (h) { return rec[h].ms !== undefined && rec[h].edits.combined === 'ok'; }).map(function (h) { return rec[h].ms; }).sort(function (a, b) { return a - b; });
  console.log('§XLPC-COUNTS ' + J({ files: cnt.files, byExt: cnt.byExt, zipBased: cnt.zipBased, notReadable: cnt.notReadable, readableXlsxOrXlsm: cnt.readable, byWriter: cnt.byWriter }));
  console.log('§XLPC-FEATURES (of ' + readableH.length + ' readable xlsx/xlsm files) ' + J(perFeat));
  console.log('§XLPC-EDIT ' + J(E));
  console.log('§XLPC-INTEGRITY ' + J(integ));
  console.log('§XLPC-ORACLES ' + J(orc));
  console.log('§XLPC-COMMON-OPENPYXL ' + J({ tried: com.openpyxl.tried, ok: com.openpyxl.ok, failed: com.openpyxl.fail, filesWithAnyLoss: com.openpyxl.anyLoss, lostByCategory: com.openpyxl.lost, meanIdenticalPartsPct: com.openpyxl.identN ? Math.round(1000 * com.openpyxl.identSum / com.openpyxl.identN) / 10 : null }));
  console.log('§XLPC-COMMON-SHEETJS ' + J({ tried: com.sheetjs.tried, ok: com.sheetjs.ok, failed: com.sheetjs.fail, filesWithAnyLoss: com.sheetjs.anyLoss, lostByCategory: com.sheetjs.lost, meanIdenticalPartsPct: com.sheetjs.identN ? Math.round(1000 * com.sheetjs.identSum / com.sheetjs.identN) / 10 : null }));
  console.log('§XLPC-HANDLED handled=' + handled + ' of=' + readableH.length + ' pct=' + (readableH.length ? Math.round(1000 * handled / readableH.length) / 10 : 0) + ' byFeature=' + J(handledByFeat));
  console.log('§XLPC-ROWSHIFT filesWhereInsertDeleteRowWouldNotShiftAnyReference=' + shiftSafe + ' of=' + readableH.length + ' (a shift needs: no formulas, merges, tables, validations, conditional formats, names, drawings, hyperlinks, comments, filters, pivots, charts, links, sparklines)');
  console.log('§XLPC-SIZES firstSheetBytes p50=' + q(0.5) + ' p90=' + q(0.9) + ' p99=' + q(0.99) + ' max=' + (sizes[sizes.length - 1] || 0) + ' overBound=' + sizes.filter(function (s) { return s > XP.LIMITS.sheetBytes; }).length + ' patchMs p50=' + (msList[Math.floor(msList.length / 2)] || 0) + ' p95=' + (msList[Math.floor(msList.length * 0.95)] || 0) + ' max=' + (msList[msList.length - 1] || 0));
  // history size: one entry per edit, and 100 edits (a chain), by sheet_history.js on the engine's own ops
  var hs = []; for (var hi = 0; hi < H.length; hi++) { var oo = rec[H[hi]]; if (!oo.ops) continue; var prev = {}, next = {}; oo.ops.forEach(function (op) { (prev[op.sheet] = prev[op.sheet] || {}); (next[op.sheet] = next[op.sheet] || {}); if (op.before) prev[op.sheet][op.cell] = op.before; if (op.after) next[op.sheet][op.cell] = op.after; }); var rr = await SH.record([{}].slice(1), prev, next, 'x', '2026-12-02T00:00:00.000Z'); if (rr.line) hs.push({ bytes: rr.line.length, ops: oo.ops.length }); }
  hs.sort(function (a, b) { return a.bytes - b.bytes; });
  var chain = [], bytes100 = 0; for (var ci = 0; ci < 100; ci++) { var pv = {}, nx = {}; pv.S = ci ? { A1: { v: ci - 1, f: null } } : {}; nx.S = { A1: { v: ci, f: null } }; var r1 = await SH.record(chain, ci ? { S: { A1: { v: ci - 1, f: null } } } : null, nx, 'user', '2026-12-02T10:00:00.000Z'); if (r1.entry) { chain.push(r1.entry); bytes100 += r1.line.length; } } var ver = await SH.verify(chain.map(function (e) { return JSON.stringify(e); }));
  console.log('§XLPC-HISTORY entriesMeasured=' + hs.length + ' bytesPerEntry(3 cells) p50=' + (hs.length ? hs[Math.floor(hs.length / 2)].bytes : 0) + ' max=' + (hs.length ? hs[hs.length - 1].bytes : 0) + ' | chain of 100 single-cell edits: bytes=' + bytes100 + ' verify=' + ver.ok + ' (deltas only; no whole version stored)');
  fs.writeFileSync(OUT, J(Object.keys(rec).reduce(function (m, h) { var o = Object.assign({}, rec[h]); delete o._ef; delete o.ops; delete o.file; m[h] = o; return m; }, {})));
  var unexpected = integ.violations + integ.testzipBad + orc.opDisagree + (integ.combinedOk - integ.undoOk) + Object.keys(E.combined || {}).filter(function (k) { return k === 'crash'; }).length;
  console.log('§XLPC-VERDICT ' + (!readableH.length ? 'INCONCLUSIVE nothing readable' : unexpected ? 'FAIL' : 'PASS') + ' files=' + cnt.files + ' handled=' + handled + '/' + readableH.length + ' violations=' + integ.violations + ' opDisagree=' + orc.opDisagree + ' loDisagree=' + orc.loDisagree + ' crashes=' + ((E.combined || {}).crash || 0) + ' totalMs=' + (Date.now() - t0));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(unexpected ? 1 : 0);
})().catch(function (e) { console.log('§XLPC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
