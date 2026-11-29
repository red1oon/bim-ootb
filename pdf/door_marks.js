// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// door_marks.js - "Mark for the ERP": which printed text on a PDF page is the partner, the date, the number, the lines. PURE (node + browser, UMD): no PDF code, no DOM, no hashing.
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md §34.1-34.2 - Witness: W-PDF-MARKS (pdf/tests/witness_pdf_marks.js).
// The marks are ONE template of erp/sheet_door.js (shape unchanged: { kind, sheet, fixed, header:{role: cell}, lines:{from, to, cols}, formats }), cell addresses = the reader's own (report_reader.js read() of that page).
//   In a PDF it is the embedded file `_door_tags.json`; in an .xlsx the hidden sheet `_door_tags` (the existing workbook readers read it as they always did). A template is DATA: nothing here names a cell.
//   The role list comes from door_roles.js, GENERATED from the dictionary (scripts/gen_door_roles.js); the judging is the engine's own (SheetDoor.check, handed in), never a second copy of its arithmetic.
// EXTRACT ONLY: nothing is defaulted. The only pre-fill is what arithmetic on the page PROVED (suggest): one total that adds its rows up AND two columns that multiply to the column it totals. Numbers are the reader's own
//   exact decimal string (parseNum().d), in the style the reader decided for the page (1,234.56 or 1.234,56, one per page); a figure of the other style is "not a number" in words, never guessed. Plain words in every message: no "template", "tag", "schema".
// API: ROLES, NAME, SHEET, kindOf(key) role(name) bodyRows(R, cols) suggest(SD, R) template(picks, R) picksOf(tpl) cells(tpl, R) judge(SD, tpl, R) parse(text) text(tpl) toWorkbook(XLSX, wb, tpl) value(tpl, R, where, role)
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./door_roles.js'), require('./report_reader.js')); else root.DoorMarks = factory(root.DoorRoles, root.ReportReader); })(typeof self !== 'undefined' ? self : this, function (ROLES, RR) {
  'use strict';
  var NAME = '_door_tags.json', SHEET = '_door_tags';
  function split(a) { var m = /^([A-Z]+)(\d+)$/.exec(String(a)); return m ? { col: m[1], row: Number(m[2]) } : null; }
  function def(where, role) { var L = where === 'header' ? ROLES.header.concat(ROLES.checks.filter(function (c) { return c.where === 'header'; })) : ROLES.lines.concat(ROLES.checks.filter(function (c) { return c.where === 'lines'; })); return L.filter(function (d) { return d.role === role; })[0] || null; }
  function label(where, role) { var d = def(where, role); return d ? d.label : role; }
  function kindOf(key) { return ROLES.kinds.filter(function (k) { return k.key === key; })[0] || null; }
  function kindOfFixed(fixed) { return ROLES.kinds.filter(function (k) { return fixed && k.fixed.doctypename === fixed.doctypename && k.fixed.issotrx === fixed.issotrx; })[0] || null; }

  // the rows of the table body: the rows from the first row where a marked number column holds a figure, going down while one still does; a total the reader proved (a SUM cell, or a cell holding a formula) ends it
  function bodyRows(R, cols) {
    var sheet = R.sheet || {}, tot = {};
    (R.checks || []).forEach(function (c) { if (c.kind === 'SUM' && c.cell) tot[c.cell] = 1; });
    var has = function (r) { return cols.some(function (c) { var k = sheet[c + r]; return k && k.t === 'n' && !k.f && !tot[c + r]; }); };
    var max = 0; Object.keys(sheet).forEach(function (a) { var s = split(a); if (s && s.row > max) max = s.row; });
    for (var r = 1; r <= max; r++) if (has(r)) { var to = r; while (to + 1 <= max && has(to + 1)) to++; return { from: r, to: to }; }
    return null;
  }
  function numericCols(R, from, to) {   // the columns whose every cell in the rows is a figure
    var cols = {}, bad = {};
    Object.keys(R.sheet).forEach(function (a) { var s = split(a); if (!s || s.row < from || s.row > to) return; if (R.sheet[a].t === 'n') cols[s.col] = (cols[s.col] || 0) + 1; else bad[s.col] = 1; });
    return Object.keys(cols).filter(function (c) { return !bad[c] && cols[c] === to - from + 1; }).sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); });
  }
  // what the page's own arithmetic proved (and nothing else): ONE total that adds its rows up whose column is the product of two other columns on every row (judged by the engine's own line check)
  function suggest(SD, R) {
    var sums = (R.checks || []).filter(function (c) { return c.kind === 'SUM' && c.ok && c.range; }), found = [];
    sums.forEach(function (s) {
      var m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(s.range); if (!m || m[1] !== m[3]) return;
      var col = m[1], from = Number(m[2]), to = Number(m[4]), nums = numericCols(R, from, to).filter(function (c) { return c !== col; }), text = Object.keys(R.sheet).map(split).filter(function (x) { return x && x.row >= from && x.row <= to && R.sheet[x.col + x.row].t !== 'n'; })[0];
      if (!text) return;   // a row with no printed item is not a line to the engine (it skips it), so nothing could be judged
      for (var i = 0; i < nums.length; i++) for (var j = i + 1; j < nums.length; j++) {
        var tpl = { kind: 'invoice', header: {}, lines: { from: from, to: to, cols: { product: text.col, qty: nums[i], price: nums[j], amount: col } } };
        var r = SD.check(tpl, cells(tpl, R)); if (r.ok && r.ran.line === 'ran') found.push({ amount: col, pair: [nums[i], nums[j]], subtotal: s.cell, from: from, to: to });
      }
    });
    return found.length === 1 ? found[0] : null;
  }

  // picks -> the engine's template. picks = { kind:'customer'|'supplier', sheet:'Report', header:{role: cell}, cols:{role: column letter}, dateFormat, from?, to? }
  function template(picks, R) {
    var P = picks || {}, K = kindOf(P.kind), problems = [], tpl = { kind: 'invoice', sheet: P.sheet || 'Report' };
    if (K) tpl.fixed = { issotrx: K.fixed.issotrx, doctypename: K.fixed.doctypename };
    tpl.header = {};
    ROLES.header.concat(ROLES.checks.filter(function (c) { return c.where === 'header'; })).forEach(function (d) { var a = (P.header || {})[d.role]; if (!a) return; if (!R.sheet[a]) problems.push(d.label + ' was marked at ' + a + ', and the page has no text there now.'); tpl.header[d.role] = a; });
    var cols = {}; ROLES.lines.concat(ROLES.checks.filter(function (c) { return c.where === 'lines'; })).forEach(function (d) { var c = (P.cols || {})[d.role]; if (c) cols[d.role] = c; });
    var numCols = ['qty', 'price', 'amount'].map(function (r) { return cols[r]; }).filter(Boolean), body = P.from && P.to ? { from: P.from, to: P.to } : (numCols.length ? bodyRows(R, numCols) : null);
    tpl.lines = { from: body ? body.from : 0, to: body ? body.to : 0, cols: cols };
    if (P.dateFormat) tpl.formats = { date: P.dateFormat };
    return { ok: !problems.length, tpl: tpl, problems: problems };
  }
  function picksOf(tpl) {   // the other way: a file's marks back into what the panel shows
    var K = kindOfFixed(tpl && tpl.fixed);
    return { kind: K ? K.key : null, sheet: tpl && tpl.sheet || 'Report', header: Object.assign({}, tpl && tpl.header || {}), cols: Object.assign({}, tpl && tpl.lines && tpl.lines.cols || {}), dateFormat: tpl && tpl.formats && tpl.formats.date || '', from: tpl && tpl.lines && tpl.lines.from || null, to: tpl && tpl.lines && tpl.lines.to || null };
  }

  // the engine's values from the reader's sheet, for the cells the template names and nothing else: a role that is a figure gives the reader's exact decimal string (parseNum().d), any other the text as printed
  function typeOf(tpl, where, role) { var d = def(where, role); return d ? d.type : 'text'; }
  function cells(tpl, R) {
    var out = {}, H = tpl.header || {}, L = tpl.lines || { cols: {} }, sheet = R.sheet || {};
    var take = function (a, type) { var k = sheet[a]; if (!k) { out[a] = null; return; } if (type === 'number') { var n = RR.parseNum(k.text, R.style); out[a] = n ? n.d : k.text; } else out[a] = k.text; };
    Object.keys(H).forEach(function (r) { take(H[r], typeOf(tpl, 'header', r)); });
    Object.keys(L.cols || {}).forEach(function (r) { for (var row = L.from; row <= L.to; row++) take(L.cols[r] + row, typeOf(tpl, 'lines', r)); });
    return out;
  }
  function value(tpl, R, where, role) { var a = where === 'header' ? (tpl.header || {})[role] : null; return a && R.sheet[a] ? R.sheet[a].text : null; }

  // the verdict, in plain words. check = the engine's pure checks (SheetDoor.check) on the marked cells; the books are not touched here, so the grand total is judged by the ERP when the file is dropped
  function judge(SD, tpl, R) {
    var missing = [], problems = [], H = tpl.header || {}, C = (tpl.lines && tpl.lines.cols) || {}, L = tpl.lines || { from: 0, to: 0 }, sheet = R.sheet || {}, say = [];
    if (!tpl.fixed || !kindOfFixed(tpl.fixed)) missing.push('Say whether this is a customer invoice or a supplier invoice.');
    if (!H.partner) missing.push('Press the text that names the partner.');
    if (!H.date) missing.push('Press the invoice date.'); else if (!(tpl.formats && tpl.formats.date)) missing.push('Say how the date is written (for example dd/MM/yyyy).');
    if (!C.product && !C.charge) missing.push('Press a column of items (the item on each line).');
    if (!C.qty) missing.push('Press the Quantity column.');
    if (!(L.from > 0 && L.to >= L.from)) missing.push(C.qty || C.price || C.amount ? 'No line rows were found under the column you pressed.' : 'Press the Quantity, Price or Amount column so the page can find the lines.');
    Object.keys(H).forEach(function (r) { var a = H[r]; if (!sheet[a]) problems.push(label('header', r) + ' was marked at ' + a + ', and the page has no text there now.'); });
    // a figure the page cannot read as a figure is said, not guessed (the page reads one style: 1,234.56 or 1.234,56)
    var figs = []; ['subtotal', 'grandtotal'].forEach(function (r) { if (H[r] && sheet[H[r]]) figs.push([label('header', r), H[r]]); });
    ['qty', 'price', 'amount'].forEach(function (r) { if (C[r] && L.from > 0) for (var row = L.from; row <= L.to; row++) if (sheet[C[r] + row]) figs.push([label('lines', r) + ' on row ' + row, C[r] + row]); });
    figs.forEach(function (f) { var k = sheet[f[1]]; if (!RR.parseNum(k.text, R.style)) problems.push(f[0] + ' prints "' + k.text + '", which is not a number this page reads (it reads figures like ' + (R.style === 'comma' ? '1.234,56' : '1,234.56') + ').'); });
    var chk = null;
    if (!problems.length && tpl.fixed && H.partner && H.date && (C.product || C.charge) && L.from > 0 && L.to >= L.from) {
      chk = SD.check(tpl, cells(tpl, R));
      if (!chk.ok) {
        var bad = (chk.checks || []).filter(function (c) { return !c.ok; }).pop(), why = String(chk.reason || '');
        if (bad && bad.check === 'line') problems.push('Row ' + bad.row + ': quantity x price is ' + bad.computed + ', but the page prints ' + bad.printed + '.');
        else if (bad && bad.check === 'subtotal') problems.push('The lines add up to ' + bad.computed + ', but the subtotal prints ' + bad.printed + '.');
        else if (/^a subtotal is printed but/.test(why)) problems.push('The subtotal is marked, but ' + why.replace(/^a subtotal is printed but /, '').replace('line(s)', 'lines').replace('print no amount', 'have no amount marked') + '.');
        else if (/^row \d+ not a number/.test(why)) problems.push('Row ' + /\d+/.exec(why)[0] + ' has a value that is not a number.');
        else if (/^no filled line rows/.test(why)) problems.push('No line with an item was found in rows ' + L.from + ' to ' + L.to + '.');
        else problems.push(why.charAt(0).toUpperCase() + why.slice(1) + (/[.!?]$/.test(why) ? '' : '.'));
      }
    }
    var ready = !missing.length && !problems.length && !!chk && !!chk.ok, ran = chk && chk.ran || {}, did = [], not = [];
    if (ready) {
      if (ran.line === 'ran') did.push('quantity x price on each row'); else not.push('quantity x price (the page marks no price or amount to compare)');
      if (ran.subtotal === 'ran') did.push('the lines against the subtotal'); else not.push('the subtotal (none marked)');
      say.push('Ready for the ERP: drag the saved file onto it.' + (did.length ? ' The page checked ' + did.join(' and ') + '.' : '') + (not.length ? ' Not checked: ' + not.join('; ') + '.' : '') + (H.grandtotal ? ' The ERP checks the total itself.' : ''));
    }
    return { ready: ready, verdict: ready ? 'READY' : (problems.length ? 'NOT-READY' : 'INCOMPLETE'), missing: missing, problems: problems, words: ready ? say[0] : (problems.concat(missing)).join(' '), ran: ran, check: chk, did: did, not: not };
  }

  function text(tpl) { return JSON.stringify(tpl); }
  function parse(t) { var j; try { j = JSON.parse(typeof t === 'string' ? t : new TextDecoder('utf-8').decode(t)); } catch (e) { return null; } return j && j.kind === 'invoice' && j.header && j.lines && j.lines.cols ? j : null; }
  // the .xlsx half: the hidden sheet the existing workbook readers read (host_shim.js TAGS = '_door_tags': the template as ONE text line in A1, the sheet very hidden)
  function toWorkbook(XLSX, wb, tpl) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[{ t: 's', v: text(tpl) }]]), SHEET);
    wb.Workbook = wb.Workbook || {}; wb.Workbook.Sheets = wb.Workbook.Sheets || []; while (wb.Workbook.Sheets.length < wb.SheetNames.length) wb.Workbook.Sheets.push({ Hidden: 0 });
    wb.Workbook.Sheets[wb.SheetNames.indexOf(SHEET)] = { Hidden: 2 };
    return wb;
  }
  return { ROLES: ROLES, NAME: NAME, SHEET: SHEET, kindOf: kindOf, role: def, bodyRows: bodyRows, numericCols: numericCols, suggest: suggest, template: template, picksOf: picksOf, cells: cells, value: value, judge: judge, text: text, parse: parse, toWorkbook: toWorkbook, label: label, split: split };
});
