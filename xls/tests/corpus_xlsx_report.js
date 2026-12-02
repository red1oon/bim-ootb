#!/usr/bin/env node
// ⚠ DO NOT REMOVE - derived counts for §X4 / §X1 scope from the per-file JSON that corpus_xlsx_measure.js wrote (no file named; reads the JSON only). READ the output.
// Usage: node xls/tests/corpus_xlsx_report.js <measure out.json>
'use strict';
var d = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')), H = Object.keys(d), J = JSON.stringify, pct = function (a, b) { return b ? Math.round(1000 * a / b) / 10 : 0; };
var readable = H.filter(function (h) { return d[h].feat && d[h].feat.ok && d[h].ext !== 'xls' && d[h].ext !== 'xlsb'; }), handled = readable.filter(function (h) { return d[h].handled; });
var MODEL = ['charts', 'chartsheets', 'pivotTables', 'tables', 'conditionalFormats', 'dataValidations', 'x14Extensions', 'images', 'drawings', 'comments', 'externalLinks', 'macros', 'sparklines', 'dataConnections', 'slicers', 'embeddedObjects', 'customXml'];
var heavy = readable.filter(function (h) { return MODEL.some(function (f) { return d[h].feat.features[f]; }); });
console.log('§XLPC-SCOPE readable=' + readable.length + ' handledInPlace=' + handled.length + ' (' + pct(handled.length, readable.length) + '%)');
console.log('§XLPC-SCOPE filesCarryingAtLeastOneFeatureAModelBasedEditorMustRebuildOrLose=' + heavy.length + ' (' + pct(heavy.length, readable.length) + '%) of which handled in place=' + heavy.filter(function (h) { return d[h].handled; }).length + ' | plain files (none of those)=' + (readable.length - heavy.length) + ' handled=' + readable.filter(function (h) { return heavy.indexOf(h) < 0 && d[h].handled; }).length + ' | features counted: ' + MODEL.join(','));
var notH = readable.filter(function (h) { return !d[h].handled; }), why = {}; notH.forEach(function (h) { var k = d[h].edits.all || d[h].edits.combined; why[k] = (why[k] || 0) + 1; });
console.log('§XLPC-SCOPE notHandled=' + notH.length + ' byReason=' + J(why));
var allFiles = H.length, outside = H.filter(function (h) { return !(d[h].feat && d[h].feat.ok) || d[h].ext === 'xls' || d[h].ext === 'xlsb'; }), why2 = {}; outside.forEach(function (h) { var k = d[h].edits.all || (d[h].feat && d[h].feat.reason) || '?'; why2[k] = (why2[k] || 0) + 1; });
console.log('§XLPC-SCOPE notXlsxPackages=' + outside.length + ' of ' + allFiles + ' files, by refusal: ' + J(why2));
// operations: per edit kind, of the files where the kind was attempted
var kinds = ['number', 'string', 'stringShared', 'formula', 'existingNumber', 'clearLastRow', 'combined'], ops = {};
kinds.forEach(function (k) { var c = { ok: 0, refused: 0, noTarget: 0, crash: 0 }; readable.forEach(function (h) { var v = d[h].edits[k]; if (v === undefined) return; if (v === 'ok') c.ok++; else if (v === 'none-found') c.noTarget++; else if (v === 'crash') c.crash++; else c.refused++; }); ops[k] = c; });
console.log('§XLPC-OPS ' + J(ops));
// the common way: any loss, excluding parts the application rebuilds on open (calcChain, printerSettings)
var BENIGN = /^(calcChain|printerSettings)/;
function content(l) { return (l || []).filter(function (x) { return !BENIGN.test(x); }); }
['openpyxl', 'sheetjs'].forEach(function (t) {
  var tried = 0, ok = 0, anyLoss = 0, contentLoss = 0, byCat = {}, ident = 0, identN = 0;
  readable.forEach(function (h) { var x = d[h][t]; if (t === 'openpyxl') { if (!x) return; } if (!x) return; tried++; var L = x.loss; if (!L) return; ok++; if (L.lost && L.lost.length) anyLoss++; var cl = content(L.lost); if (cl.length) contentLoss++; cl.forEach(function (c) { byCat[c] = (byCat[c] || 0) + 1; }); if (L.totalParts) { ident += L.identicalParts / L.totalParts; identN++; } });
  console.log('§XLPC-COMMON-' + t.toUpperCase() + ' filesMeasured=' + ok + ' anyPartOrFeatureLost=' + anyLoss + ' (' + pct(anyLoss, ok) + '%) contentLoss(excl calcChain,printerSettings)=' + contentLoss + ' (' + pct(contentLoss, ok) + '%) meanIdenticalPartsPct=' + (identN ? Math.round(1000 * ident / identN) / 10 : null) + ' byCategory=' + J(byCat));
});
var identSum = 0, identN = 0, changedMax = 0; handled.forEach(function (h) { var g = d[h].integrity; if (!g) return; identSum += 1 - (g.changed + g.gone) / g.total; identN++; changedMax = Math.max(changedMax, g.changed + g.gone); });
console.log('§XLPC-OURS meanIdenticalPartsPct=' + (identN ? Math.round(1000 * identSum / identN) / 10 : null) + ' maxPartsChangedOrRemovedInOneFile=' + changedMax + ' filesWithEveryEntryOutsideTheSheetIdentical=' + handled.filter(function (h) { return d[h].integrity && d[h].integrity.changed + d[h].integrity.gone === 1; }).length + ' of ' + handled.length + ' (the rest also changed workbook.xml / calcChain / content types / rels / sharedStrings, all named)');
// what the other (not handled) files need, by feature among the readable ones
var feat = {}; MODEL.concat(['formulas', 'sharedFormulas', 'arrayFormulas', 'definedNames', 'mergedCells', 'calcChain', 'multipleSheets', 'workbookProtection', 'sheetProtection']).forEach(function (f) { var n = readable.filter(function (h) { return d[h].feat.features[f]; }), nh = n.filter(function (h) { return d[h].handled; }); feat[f] = n.length + '/' + nh.length; });
console.log('§XLPC-FEATURE-HANDLED (files carrying it / of those handled in place) ' + J(feat));
var rs = readable.filter(function (h) { return !REF_SAFE(h); }).length; function REF_SAFE(h) { var f = d[h].feat.features; return !['formulas', 'mergedCells', 'tables', 'dataValidations', 'conditionalFormats', 'definedNames', 'drawings', 'hyperlinks', 'comments', 'autoFilter', 'pivotTables', 'charts', 'externalLinks', 'sparklines'].some(function (k) { return f[k]; }); }
console.log('§XLPC-ROWSHIFT filesWithAReferenceAThroughRowShiftWouldBreak=' + rs + ' of ' + readable.length + ' (' + pct(rs, readable.length) + '%)');
var sz = readable.map(function (h) { return d[h].insp && d[h].insp.partBytes || 0; }).sort(function (a, b) { return a - b; }), zs = readable.map(function (h) { return d[h].bytes; }).sort(function (a, b) { return a - b; });
console.log('§XLPC-SIZE-NOTE corpus zip bytes p50=' + zs[Math.floor(zs.length / 2)] + ' max=' + zs[zs.length - 1] + ' (the sample is capped at 1.5 MB per file: it is test-fixture sized, NOT a sample of big business workbooks; the size bound is measured by the witness XL13, not here)');
