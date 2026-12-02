#!/usr/bin/env node
// ⚠ DO NOT REMOVE - corpus_xls_formulas.js: HOW MUCH of the formulas in real workbooks the page's tiny evaluator (xls/calc.js) covers - the Pareto cut of bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.2 R5, measured, not chosen by taste.
// COUNTS ONLY on stdout (no file name, path or content). Usage: node xls/tests/corpus_xls_formulas.js <corpus folder (corpus_xlsx_fetch.js)>. READ the §XLSF lines: the exit code is not evidence.
// A formula CELL is counted once (a shared-formula follower counts, resolved through its master). "in subset" = parses AND every function is in calc.js FUNCS AND no cross-sheet / name / whole-column / structured / array / spill.
// Also measured: which single feature or function would add the most cells if the subset grew (the evidence for the cut).
'use strict';
var fs = require('fs'), path = require('path'), XP = require('../xlsx_patch.js'), SR = require('../sheetread.js'), CALC = require('../calc.js');
var DIR = process.argv[2]; if (!DIR) { console.error('usage: corpus_xls_formulas.js <folder>'); process.exit(2); }
XP.log = function () {};
var files = fs.readdirSync(DIR).filter(function (x) { return /\.(xlsx|xlsm)$/i.test(x); }).sort(function (a, b) { return parseInt(a) - parseInt(b); });
var T = { files: 0, filesWithFormulas: 0, cells: 0, inSubset: 0, unreadable: 0, filesAllIn: 0, filesNoneIn: 0, shared: 0, sharedIn: 0, array: 0, perFileShareSum: 0, bigFileCells: 0 }, why = Object.create(null), fnAll = Object.create(null), fnOut = Object.create(null), feat = Object.create(null), filesFeat = Object.create(null);
var only = Object.create(null);   // cells that fail ONLY for one reason (adding that one thing would admit them)
var t0 = Date.now(), fcells = [];
files.forEach(function (f) {
  var bytes = fs.readFileSync(path.join(DIR, f)), book; T.files++;
  try { book = SR.openBook(bytes, { allowMacros: true }); } catch (e) { T.unreadable++; return; }
  var nF = 0, nIn = 0, fileWhy = Object.create(null);
  book.sheets.forEach(function (sh, i) {
    if (sh.kind !== 'worksheet') return; var v; try { v = book.view(i); } catch (e) { return; } if (!v.ok || v.text.length > 40 * 1048576) return;
    v.formulas(function (c) {
      nF++; T.cells++; var why1 = [];
      if (c.fx && c.fx.shared !== undefined) T.shared++;
      if (c.fx && c.fx.array) { T.array++; }
      var P = CALC.parse(c.f, { dr: c.fx && c.fx.dr || 0, dc: c.fx && c.fx.dc || 0 }), reasons = P.why.map(function (w) { return w.replace(/^parse: .*/, 'parse'); });
      if (c.fx && (c.fx.array || c.fx.dataTable)) reasons.push('array-formula');
      if (c.f === '') reasons.push('orphan-shared');
      var uniq = Array.from(new Set(reasons));
      P.funcs.forEach(function (fn) { fnAll[fn] = (fnAll[fn] || 0) + 1; });
      if (!uniq.length) { T.inSubset++; nIn++; if (c.fx && c.fx.shared !== undefined) T.sharedIn++; }
      else { uniq.forEach(function (w) { why[w] = (why[w] || 0) + 1; fileWhy[w] = 1; }); if (uniq.length === 1) only[uniq[0]] = (only[uniq[0]] || 0) + 1; P.funcs.forEach(function (fn) { if (!CALC.FUNCS[fn]) fnOut[fn] = (fnOut[fn] || 0) + 1; }); }
      // features used inside in-subset formulas (what each part of the subset is worth)
      if (!uniq.length && P.ast) (function walk(n) { if (!n) return; if (n.k === 'str') feat.string = (feat.string || 0) + 1; if (n.k === 'bool') feat.boolean = (feat.boolean || 0) + 1; if (n.k === 'pct') feat.percent = (feat.percent || 0) + 1; if (n.k === 'bin' && n.o === '&') feat.concat = (feat.concat || 0) + 1; if (n.k === 'bin' && /^(=|<>|<|>|<=|>=)$/.test(n.o)) feat.comparison = (feat.comparison || 0) + 1; if (n.k === 'bin' && n.o === '^') feat.power = (feat.power || 0) + 1; if (n.k === 'fn') feat['fn:' + n.n] = (feat['fn:' + n.n] || 0) + 1; ['l', 'r', 'e'].forEach(function (k) { walk(n[k]); }); (n.a || []).forEach(walk); })(P.ast);
    });
  });
  Object.keys(fileWhy).forEach(function (w) { filesFeat[w] = (filesFeat[w] || 0) + 1; });
  if (nF) { T.filesWithFormulas++; T.perFileShareSum += nIn / nF; if (nIn === nF) T.filesAllIn++; if (nIn === 0) T.filesNoneIn++; }
});
function top(o, n) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).slice(0, n).map(function (k) { return k + ':' + o[k]; }).join(' '); }
console.log('§XLSF-COUNTS packages=' + T.files + ' unreadable=' + T.unreadable + ' filesWithFormulas=' + T.filesWithFormulas + ' formulaCells=' + T.cells + ' (sharedFollowersAndMasters=' + T.shared + ' arrayOrDataTable=' + T.array + ')');
console.log('§XLSF-COVERAGE cellsInSubset=' + T.inSubset + ' of=' + T.cells + ' pct=' + (T.cells ? (100 * T.inSubset / T.cells).toFixed(1) : 'n/a') + '  filesAllInSubset=' + T.filesAllIn + ' of=' + T.filesWithFormulas + ' pct=' + (T.filesWithFormulas ? (100 * T.filesAllIn / T.filesWithFormulas).toFixed(1) : 'n/a') + '  filesNoneInSubset=' + T.filesNoneIn + '  meanPerFileShare=' + (T.filesWithFormulas ? (100 * T.perFileShareSum / T.filesWithFormulas).toFixed(1) : 'n/a') + '%');
console.log('§XLSF-OUT-REASONS (cells, a cell may have several): ' + top(why, 14));
console.log('§XLSF-OUT-REASONS-BY-FILES (files holding at least one such formula): ' + top(filesFeat, 18));
console.log('§XLSF-OUT-ONLY-ONE-REASON (cells that one change would admit): ' + top(only, 14));
console.log('§XLSF-OUT-FUNCTIONS (cells using a function outside FUNCS): ' + top(fnOut, 20));
console.log('§XLSF-IN-FEATURES (inside in-subset cells): ' + top(feat, 20));
console.log('§XLSF-FUNCS-ALL (every function used, by cells): ' + top(fnAll, 25));
console.log('§XLSF-VERDICT ' + (T.cells ? 'MEASURED' : 'INCONCLUSIVE nothing judged') + ' ms=' + (Date.now() - t0));
process.exit(T.cells ? 0 : 2);
