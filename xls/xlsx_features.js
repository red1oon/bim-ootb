// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - xlsx_features.js: which features an .xlsx carries, by OCCURRENCE (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X1: the light-tier scope is cut from these counts, not from taste). READ the counts.
// Reads names and a few markers only; never edits. Names every feature once per file (presence, not how many) plus the writer application. Uses xlsx_patch.js's zip reader.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./xlsx_patch.js')); else root.XlsxFeatures = factory(root.XlsxPatch); })(typeof self !== 'undefined' ? self : this, function (XP) {
'use strict';
var FEATURES = ['charts', 'chartsheets', 'pivotTables', 'tables', 'slicers', 'conditionalFormats', 'dataValidations', 'sharedFormulas', 'arrayFormulas', 'dataTableFormulas', 'mergedCells', 'definedNames',
  'macros', 'images', 'drawings', 'comments', 'x14Extensions', 'externalLinks', 'sheetProtection', 'workbookProtection', 'hyperlinks', 'calcChain', 'richTextStrings', 'formulas', 'date1904', 'autoFilter',
  'sparklines', 'dataConnections', 'embeddedObjects', 'cellMetadata', 'hiddenSheets', 'multipleSheets', 'inlineStrings', 'customXml', 'printerSettings'];
function writerOf(app) {
  if (!app) return 'unknown';
  if (/Microsoft Excel/i.test(app)) return 'Excel'; if (/LibreOffice|OpenOffice|Calc/i.test(app)) return 'LibreOffice'; if (/POI/i.test(app)) return 'Apache POI'; if (/openpyxl/i.test(app)) return 'openpyxl'; if (/XlsxWriter/i.test(app)) return 'XlsxWriter';
  if (/ClosedXML/i.test(app)) return 'ClosedXML'; if (/WPS|Kingsoft/i.test(app)) return 'WPS'; if (/Google/i.test(app)) return 'Google'; if (/Numbers/i.test(app)) return 'Numbers'; return 'other';
}
// -> { ok:true, writer, features:{name:true}, sheets, sheetBytes } | { ok:false, reason }
function featuresOf(bytes) {
  var z; try { z = XP._readZip(bytes); } catch (e) { return { ok: false, reason: e.reason || 'unreadable' }; }
  var names = z.ents.map(function (e) { return e.name; }), has = function (re) { return names.some(function (n) { return re.test(n); }); }, F = Object.create(null);
  function bin(n) { var b = XP._partBytes(z, n); return b ? b.toString('latin1') : ''; }
  if (!z.by['xl/workbook.xml']) return { ok: false, reason: z.by['xl/workbook.bin'] ? 'xlsb-binary' : 'not-an-xlsx' };
  var app = z.by['docProps/app.xml'] ? bin('docProps/app.xml') : '', am = /<Application>([^<]*)<\/Application>/.exec(app), writer = writerOf(am && am[1]);
  var wb = bin('xl/workbook.xml');
  if (has(/^xl\/charts\/chart/)) F.charts = true; if (has(/^xl\/chartsheets\//)) F.chartsheets = true; if (has(/^xl\/pivotTables\//)) F.pivotTables = true; if (has(/^xl\/tables\/table/)) F.tables = true; if (has(/^xl\/slicers\//)) F.slicers = true;
  if (has(/vbaProject\.bin$/) || /macroEnabled/.test(bin('[Content_Types].xml')) || has(/^xl\/macrosheets\//)) F.macros = true;
  if (has(/^xl\/media\//)) F.images = true; if (has(/^xl\/drawings\/drawing/)) F.drawings = true; if (has(/^xl\/(comments|threadedComments)/) || has(/^xl\/persons\//)) F.comments = true; if (has(/^xl\/externalLinks\//)) F.externalLinks = true;
  if (has(/^xl\/calcChain\.xml$/)) F.calcChain = true; if (has(/^xl\/connections\.xml$/) || has(/^xl\/queryTables\//)) F.dataConnections = true; if (has(/^xl\/embeddings\//)) F.embeddedObjects = true; if (has(/^customXml\//)) F.customXml = true; if (has(/^xl\/printerSettings\//)) F.printerSettings = true;
  if (/<(?:\w+:)?definedName\b/.test(wb)) F.definedNames = true; if (/<(?:\w+:)?workbookProtection\b/.test(wb)) F.workbookProtection = true; if (/date1904\s*=\s*"(?:1|true)"/.test(wb)) F.date1904 = true; if (/<(?:\w+:)?sheet\b[^>]*state\s*=\s*"(?:hidden|veryHidden)"/.test(wb)) F.hiddenSheets = true;
  var sheetN = (wb.match(/<(?:\w+:)?sheet\b/g) || []).length; if (sheetN > 1) F.multipleSheets = true;
  var sst = z.by['xl/sharedStrings.xml'] ? bin('xl/sharedStrings.xml') : ''; if (/<(?:\w+:)?r>/.test(sst)) F.richTextStrings = true;
  var sheetBytes = 0, maxSheet = 0;
  z.ents.forEach(function (e) {
    if (!/^xl\/worksheets\/sheet[^/]*\.xml$/.test(e.name)) return; sheetBytes += e.usize; maxSheet = Math.max(maxSheet, e.usize);
    if (e.usize > 40 * 1048576) { F.x14Extensions = F.x14Extensions; return; }   // a huge sheet: its markers are not scanned here (named in the counts as unscanned)
    var s = bin(e.name);
    if (/<(?:\w+:)?conditionalFormatting\b/.test(s)) F.conditionalFormats = true; if (/<(?:\w+:)?dataValidation\b/.test(s)) F.dataValidations = true; if (/<(?:\w+:)?mergeCell\b/.test(s)) F.mergedCells = true;
    if (/<(?:\w+:)?f\b/.test(s)) F.formulas = true; if (/<(?:\w+:)?f\b[^>]*\bt="shared"/.test(s)) F.sharedFormulas = true; if (/<(?:\w+:)?f\b[^>]*\bt="array"/.test(s)) F.arrayFormulas = true; if (/<(?:\w+:)?f\b[^>]*\bt="dataTable"/.test(s)) F.dataTableFormulas = true;
    if (/<(?:\w+:)?hyperlink\b/.test(s)) F.hyperlinks = true; if (/<(?:\w+:)?sheetProtection\b[^>]*\bsheet="(?:1|true)"/.test(s)) F.sheetProtection = true; if (/<(?:\w+:)?autoFilter\b/.test(s)) F.autoFilter = true;
    if (/<(?:\w+:)?extLst\b/.test(s) && /<(?:\w+:)?ext\b[^>]*\buri="\{/.test(s)) F.x14Extensions = true; if (/<x14:sparkline\b|<(?:\w+:)?sparklineGroups?\b/.test(s)) F.sparklines = true;
    if (/<(?:\w+:)?c\b[^>]*\b(?:cm|vm)="/.test(s)) F.cellMetadata = true; if (/\bt="inlineStr"/.test(s)) F.inlineStrings = true;
  });
  return { ok: true, writer: writer, features: F, sheets: sheetN, sheetBytes: sheetBytes, maxSheetBytes: maxSheet, zipBytes: z.buf.length };
}
// counts of what an in-place edit keeps untouched, for the page's "kept as is" line (parts by name; in-sheet elements by pattern; read only)
var KEEP = [['charts', /^xl\/charts\/chart\d+\.xml$/, 'chart'], ['pivotTables', /^xl\/pivotTables\/pivotTable\d+\.xml$/, 'pivot table'], ['tables', /^xl\/tables\/table\d+\.xml$/, 'table'], ['images', /^xl\/media\//, 'image'], ['drawings', /^xl\/drawings\/drawing\d+\.xml$/, 'drawing'], ['comments', /^xl\/comments\d*\.xml$/, 'comments part'], ['externalLinks', /^xl\/externalLinks\/externalLink\d+\.xml$/, 'external link'], ['slicers', /^xl\/slicers\//, 'slicer']];
var KEEP_IN = [['conditionalFormats', /<(?:\w+:)?conditionalFormatting\b/g, 'conditional format'], ['dataValidations', /<(?:\w+:)?dataValidation\b/g, 'validation'], ['mergedCells', /<(?:\w+:)?mergeCell\b/g, 'merged range']];
function keptAsIs(bytes) {
  var z; try { z = XP._readZip(bytes); } catch (e) { return []; } var out = [];
  KEEP.forEach(function (k) { var n = z.ents.filter(function (e) { return k[1].test(e.name); }).length; if (n) out.push({ key: k[0], n: n, label: k[2] }); });
  var cnt = {}; z.ents.forEach(function (e) { if (!/^xl\/worksheets\/sheet[^/]*\.xml$/.test(e.name) || e.usize > 40 * 1048576) return; var s = XP._partBytes(z, e.name).toString('latin1'); KEEP_IN.forEach(function (k) { var m = s.match(k[1]); if (m) cnt[k[0]] = (cnt[k[0]] || 0) + m.length; }); });
  KEEP_IN.forEach(function (k) { if (cnt[k[0]]) out.push({ key: k[0], n: cnt[k[0]], label: k[2] }); });
  return out;
}
function keptWords(list) { return list.map(function (x) { return x.n + ' ' + x.label + (x.n === 1 ? '' : 's'); }).join(', '); }
return { featuresOf: featuresOf, FEATURES: FEATURES, writerOf: writerOf, keptAsIs: keptAsIs, keptWords: keptWords };
});
