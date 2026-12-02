#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the CHANGED-SET measure of §X1.1 on the public corpus (engine only, counts only, no file named). READ the output.
// ISSUE: which zip entries does ONE edit really change, per edit kind - is "only the sheet" true for a plain value edit, and what does a formula or a recalc flag add? Usage: node xls/tests/corpus_xlsx_changedset.js <corpus folder>
'use strict';
var fs = require('fs'), path = require('path'), XP = require('../xlsx_patch.js'); XP.log = function () {};
var DIR = process.argv[2]; if (!DIR) { console.error('usage: corpus_xlsx_changedset.js <folder>'); process.exit(2); }
var files = fs.readdirSync(DIR).filter(function (x) { return /\.(xlsx)$/i.test(x); }), kinds = { 'number, recalc off': function (n) { return [[{ cell: 'A' + n, set: 123.456 }], { recalc: false }]; }, 'number, recalc auto': function (n) { return [[{ cell: 'A' + n, set: 123.456 }], {}]; },
  'string inline, recalc off': function (n) { return [[{ cell: 'A' + n, set: 'text' }], { recalc: false }]; }, 'string shared, recalc off': function (n) { return [[{ cell: 'A' + n, set: 'text' }], { as: 'shared', recalc: false }]; }, 'formula with cached value': function (n) { return [[{ cell: 'A' + n, set: { formula: '1+1', value: 2 } }], {}]; } };
var R = {}, tried = 0;
Object.keys(kinds).forEach(function (k) { R[k] = { ok: 0, onlySheet: 0, sheetPlus1: 0, sheetPlus2to4: 0, more: 0, byPart: {} }; });
files.forEach(function (fn) {
  var b = fs.readFileSync(path.join(DIR, fn)), ins = XP.inspect(b, 1); if (!ins.ok || ins.lastRow > 1048000) return; tried++;
  Object.keys(kinds).forEach(function (k) {
    var a = kinds[k](ins.lastRow + 1), r; try { r = XP.patch(b, a[0], a[1]); } catch (e) { return; } if (!r.ok) return;
    var c = R[k], names = r.changed.modified.concat(r.changed.deleted).filter(function (n) { return n !== ins.part; }); c.ok++; names.forEach(function (n) { var g = n.replace(/^xl\//, ''); c.byPart[g] = (c.byPart[g] || 0) + 1; });
    if (!names.length) c.onlySheet++; else if (names.length === 1) c.sheetPlus1++; else if (names.length <= 4) c.sheetPlus2to4++; else c.more++;
  });
});
console.log('§XLPC-CHANGEDSET xlsx files tried=' + tried + ' (the edited sheet part always changes; counted: how many OTHER entries change)');
Object.keys(R).forEach(function (k) { console.log('§XLPC-CHANGEDSET kind="' + k + '" ok=' + R[k].ok + ' onlyTheSheet=' + R[k].onlySheet + ' sheetPlus1=' + R[k].sheetPlus1 + ' sheetPlus2to4=' + R[k].sheetPlus2to4 + ' more=' + R[k].more + ' otherPartsChanged=' + JSON.stringify(R[k].byPart)); });
