// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// door_marks.js - "Mark for the ERP": which printed text on a PDF page is the partner, the date, the number, the lines. PURE (node + browser, UMD): no PDF code, no DOM, no hashing.
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md §34.1-34.2 - Witness: W-PDF-MARKS (pdf/tests/witness_pdf_marks.js).
// The marks are ONE template of erp/sheet_door.js (shape unchanged: { kind, sheet, fixed, header:{role: cell}, lines:{from, to, cols}, formats }), cell addresses = the reader's own (report_reader.js read() of that page).
//   In a PDF it is the embedded file `_door_tags.json`; in an .xlsx the hidden sheet `_door_tags` (the existing workbook readers read it as they always did). A template is DATA: nothing here names a cell.
//   The role list comes from door_roles.js, GENERATED from the dictionary (scripts/gen_door_roles.js); the judging is the engine's own (SheetDoor.check, handed in), never a second copy of its arithmetic.
// EXTRACT ONLY: nothing is defaulted. The only pre-fill is what arithmetic on the page PROVED (suggest): one total that adds its rows up AND two columns that multiply to the column it totals. Numbers are the reader's own
//   exact decimal string (parseNum().d), in the style the reader decided for the page (1,234.56 or 1.234,56, one per page); a figure of the other style is "not a number" in words, never guessed. Plain words in every message: no "template", "tag", "schema".
// §50 (SHEET_FRONT_DOOR.md): marks on ANY page and a table across pages. Optional keys, a template without them is byte-for-byte as before: a header address `p2!C5` (page 2, cell C5), `lines.page`, `lines.more:[{page,from,to,cols}]`.
//   `rd` below = ONE reader result (the page of tpl.sheet, the old call) OR a function page -> reader result. assemble(tpl, rd) lays the pages into one virtual sheet the engine reads unchanged; engine(tpl, rd) = { tpl, cells } for the engine.
// API: ROLES, NAME, SHEET, kindOf(key) role(name) bodyRows(R, cols) suggest(SD, R) template(picks, rd) picksOf(tpl) cells(tpl, rd) engine(tpl, rd) assemble(tpl, rd) pagesOf(tpl) continueBlock(tpl, R1, page, R2) judge(SD, tpl, rd) parse(text) text(tpl) toWorkbook(XLSX, wb, tpl) value(tpl, rd, where, role)
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./door_roles.js'), require('./report_reader.js')); else root.DoorMarks = factory(root.DoorRoles, root.ReportReader); })(typeof self !== 'undefined' ? self : this, function (ROLES, RR) {
  'use strict';
  var NAME = '_door_tags.json', SHEET = '_door_tags';
  function split(a) { var m = /^([A-Z]+)(\d+)$/.exec(String(a)); return m ? { col: m[1], row: Number(m[2]) } : null; }
  function def(where, role) { var L = where === 'header' ? ROLES.header.concat(ROLES.checks.filter(function (c) { return c.where === 'header'; })) : ROLES.lines.concat(ROLES.checks.filter(function (c) { return c.where === 'lines'; })); return L.filter(function (d) { return d.role === role; })[0] || null; }
  function label(where, role) { var d = def(where, role); return d ? d.label : role; }
  function kindOf(key) { return ROLES.kinds.filter(function (k) { return k.key === key; })[0] || null; }
  function kindOfFixed(fixed) { return ROLES.kinds.filter(function (k) { return fixed && k.fixed.doctypename === fixed.doctypename && k.fixed.issotrx === fixed.issotrx; })[0] || null; }

  // ── §50 marks on any page ──
  var QUAL = /^p([1-9]\d*)!([A-Z]+\d+)$/;
  function qual(a) { var m = QUAL.exec(String(a)); return m ? { page: Number(m[1]), cell: m[2] } : { page: null, cell: String(a) }; }
  function baseOf(tpl) { var m = /^Report(?: p([1-9]\d*))?$/.exec(String(tpl && tpl.sheet || 'Report')); return m ? Number(m[1] || 1) : 1; }
  function isMulti(tpl) { if (tpl && tpl.__assembled) return false; var H = tpl && tpl.header || {}, L = tpl && tpl.lines || {}; return Object.keys(H).some(function (r) { return QUAL.test(String(H[r])); }) || L.page != null || !!(L.more && L.more.length); }
  function readerOf(tpl, rd) { if (typeof rd === 'function') return rd; var b = baseOf(tpl); return function (p) { return (p === b || !isMulti(tpl)) ? rd : null; }; }   // one reader result stands for the page of tpl.sheet (the old call); a template that names other pages needs a function
  function pagesOf(tpl) {   // every page the marks name, sorted, once
    var b = baseOf(tpl), L = tpl && tpl.lines || {}, out = {}; out[b] = 1;
    Object.keys(tpl && tpl.header || {}).forEach(function (r) { var q = qual(tpl.header[r]); if (q.page) out[q.page] = 1; });
    if (L.page != null) out[L.page] = 1; (L.more || []).forEach(function (m) { out[m.page] = 1; });
    return Object.keys(out).map(Number).sort(function (x, y) { return x - y; });
  }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }); return b.length ? b[Math.floor(b.length / 2)] : 0; }
  // the engine's view of a template that names several pages: header cells copied under their own key, the line blocks laid into ONE run of rows 1..N (block 1's column letters).
  // { multi, tpl, R, problems:[words], vmap:{virtual row: {page,row}} }. A template with no page key comes back UNCHANGED (same objects).
  function assemble(tpl, rd) {
    if (!isMulti(tpl)) return { multi: false, tpl: tpl, R: typeof rd === 'function' ? rd(baseOf(tpl)) : rd, problems: [], vmap: null };   // a function is asked for the one page; a reader result stays the SAME object
    var get = readerOf(tpl, rd), base = baseOf(tpl), cache = {}, problems = [], sheet = {}, vmap = {}, styles = {};
    var R_ = function (p) { if (!(p in cache)) { var r = get(p); cache[p] = r && r.sheet && Object.keys(r.sheet).length ? r : null; if (!cache[p]) problems.push('Page ' + p + ' has no table or text this page can read, so the marks on it cannot be used.'); } return cache[p]; };
    var E = Object.assign({}, tpl, { __assembled: true }), L = tpl.lines || { cols: {}, from: 0, to: 0 };   // __assembled: this IS the engine's view, assembling it again changes nothing
    E.header = Object.assign({}, tpl.header || {});
    Object.keys(E.header).forEach(function (r) { var q = qual(E.header[r]), pg = q.page || base, key = 'p' + pg + '!' + q.cell, R = R_(pg); E.header[r] = key; if (R && R.sheet[q.cell]) sheet[key] = R.sheet[q.cell]; });   // every header cell under its page-qualified key: it can never collide with a virtual line cell (A1...)
    var first = { page: L.page != null ? L.page : base, from: L.from, to: L.to, cols: L.cols || {} }, blocks = [first].concat((L.more || []).map(function (m) { return { page: m.page, from: m.from, to: m.to, cols: m.cols || first.cols }; }));
    var vr = 0; blocks.forEach(function (b, bi) {
      var R = R_(b.page); if (!R) return;
      Object.keys(first.cols).forEach(function (role) { if (bi && !b.cols[role]) problems.push('Page ' + b.page + ': the ' + label('lines', role) + ' column was not found there; press it on that page.'); });
      for (var row = b.from; row <= b.to; row++) {
        vr++; vmap[vr] = { page: b.page, row: row };
        Object.keys(first.cols).forEach(function (role) { var k = b.cols[role] && R.sheet[b.cols[role] + row]; if (k) sheet[first.cols[role] + vr] = k; });
      }
    });
    E.lines = { from: vr ? 1 : 0, to: vr, cols: first.cols };
    pagesOf(tpl).forEach(function (p) { var R = cache[p]; if (R && (R.style === 'dot' || R.style === 'comma')) styles[p] = R.style; });
    var ps = Object.keys(styles), dot = ps.filter(function (p) { return styles[p] === 'dot'; }), comma = ps.filter(function (p) { return styles[p] === 'comma'; });
    if (dot.length && comma.length) problems.push('Page ' + dot[0] + ' prints figures like 1,234.56 but page ' + comma[0] + ' like 1.234,56: one invoice must use one style, so the marks on both pages cannot be read together.');
    var bR = cache[base] || {}; return { multi: true, tpl: E, R: { sheet: sheet, style: bR.style || (styles[ps[0]]) || 'undecided', checks: [], map: {}, stats: { page: base } }, problems: problems, vmap: vmap };
  }
  // where a virtual line row came from, in words ('Row 3' on one page, 'Page 2, row 3' when the marks span pages)
  function rowTxt(A, row, cap) { var m = A.multi && A.vmap && A.vmap[row]; return m ? (cap ? 'Page ' : 'page ') + m.page + ', row ' + m.row : (cap ? 'Row ' : 'row ') + row; }
  function addrTxt(a) { var q = qual(a); return q.page ? q.cell + ' on page ' + q.page : a; }
  // the page of a continuation: each role's column found BY POSITION - the column of page R2 whose left edge, right edge or centre is nearest the role's column on R1, within half the gap between two neighbouring role columns
  function continueBlock(tpl, R1, page, R2) {
    var L = tpl.lines || { cols: {}, from: 0, to: 0 }, cols = L.cols || {}, roles = Object.keys(cols), problems = [], out = {}, used = {};
    var edges = function (R, letter, from, to) { var xs = [], ys = [], cs = []; Object.keys(R.sheet).forEach(function (a) { var s = split(a); if (!s || s.col !== letter || (from && (s.row < from || s.row > to))) return; var m = R.map && R.map[a]; if (m) { xs.push(m.box[0]); ys.push(m.box[2]); cs.push((m.box[0] + m.box[2]) / 2); } }); return xs.length ? { l: median(xs), r: median(ys), c: median(cs) } : null; };
    var e1 = {}; roles.forEach(function (r) { e1[r] = edges(R1, cols[r], L.from, L.to); });
    var cs = roles.map(function (r) { return e1[r] && e1[r].c; }).filter(function (v) { return v != null; }).sort(function (a, b) { return a - b; }), gap = Infinity; for (var i = 1; i < cs.length; i++) if (cs[i] - cs[i - 1] > 0.5) gap = Math.min(gap, cs[i] - cs[i - 1]);
    var tol = Math.max(8, isFinite(gap) ? gap / 2 : 40), letters = {}; Object.keys(R2.sheet).forEach(function (a) { var s = split(a); if (s) letters[s.col] = 1; });
    var e2 = {}; Object.keys(letters).forEach(function (c) { e2[c] = edges(R2, c); });
    roles.forEach(function (r) {
      var a = e1[r]; if (!a) { problems.push('The ' + label('lines', r) + ' column of the first page has no printed text to compare with.'); return; }
      var best = null, bd = Infinity; Object.keys(e2).forEach(function (c) { var b = e2[c]; if (!b) return; var d = Math.min(Math.abs(a.l - b.l), Math.abs(a.r - b.r), Math.abs(a.c - b.c)); if (d < bd) { bd = d; best = c; } });
      if (!best || bd > tol) problems.push('Page ' + page + ': no column sits where the ' + label('lines', r) + ' column sits on the first page; press it on that page.'); else if (used[best]) problems.push('Page ' + page + ': the ' + label('lines', r) + ' and ' + used[best] + ' columns both match one column; press them on that page.'); else { out[r] = best; used[best] = label('lines', r); }
    });
    var numCols = ['qty', 'price', 'amount'].map(function (r) { return out[r]; }).filter(Boolean), body = numCols.length ? bodyRows(R2, numCols) : null;
    if (!body) problems.push('Page ' + page + ': no line rows were found under the columns.');
    return { ok: !problems.length, block: { page: page, from: body ? body.from : 0, to: body ? body.to : 0, cols: out }, problems: problems };
  }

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
  function template(picks, rd) {
    var P = picks || {}, K = kindOf(P.kind), problems = [], tpl = { kind: 'invoice', sheet: P.sheet || 'Report' }, get = readerOf(tpl, rd), R = get(baseOf(tpl)) || { sheet: {} };
    if (K) tpl.fixed = { issotrx: K.fixed.issotrx, doctypename: K.fixed.doctypename };
    tpl.header = {};
    ROLES.header.concat(ROLES.checks.filter(function (c) { return c.where === 'header'; })).forEach(function (d) { var a = (P.header || {})[d.role]; if (!a) return; var q = qual(a), RQ = q.page ? get(q.page) : R; if (!RQ || !RQ.sheet[q.cell]) problems.push(d.label + ' was marked at ' + addrTxt(a) + ', and the page has no text there now.'); tpl.header[d.role] = a; });
    var cols = {}; ROLES.lines.concat(ROLES.checks.filter(function (c) { return c.where === 'lines'; })).forEach(function (d) { var c = (P.cols || {})[d.role]; if (c) cols[d.role] = c; });
    var numCols = ['qty', 'price', 'amount'].map(function (r) { return cols[r]; }).filter(Boolean), RL = P.linesPage != null ? (get(P.linesPage) || { sheet: {} }) : R, body = P.from && P.to ? { from: P.from, to: P.to } : (numCols.length ? bodyRows(RL, numCols) : null);
    tpl.lines = { from: body ? body.from : 0, to: body ? body.to : 0, cols: cols };
    if (P.linesPage != null) tpl.lines.page = P.linesPage; if (P.more && P.more.length) tpl.lines.more = P.more.map(function (m) { return { page: m.page, from: m.from, to: m.to, cols: Object.assign({}, m.cols || {}) }; });
    if (P.dateFormat) tpl.formats = { date: P.dateFormat };
    return { ok: !problems.length, tpl: tpl, problems: problems };
  }
  function picksOf(tpl) {   // the other way: a file's marks back into what the panel shows
    var K = kindOfFixed(tpl && tpl.fixed);
    return { kind: K ? K.key : null, sheet: tpl && tpl.sheet || 'Report', header: Object.assign({}, tpl && tpl.header || {}), cols: Object.assign({}, tpl && tpl.lines && tpl.lines.cols || {}), dateFormat: tpl && tpl.formats && tpl.formats.date || '', from: tpl && tpl.lines && tpl.lines.from || null, to: tpl && tpl.lines && tpl.lines.to || null, linesPage: tpl && tpl.lines && tpl.lines.page != null ? tpl.lines.page : null, more: tpl && tpl.lines && tpl.lines.more ? tpl.lines.more.map(function (m) { return { page: m.page, from: m.from, to: m.to, cols: Object.assign({}, m.cols || {}) }; }) : [] };
  }

  // the engine's values from the reader's sheet, for the cells the template names and nothing else: a role that is a figure gives the reader's exact decimal string (parseNum().d), any other the text as printed
  function typeOf(tpl, where, role) { var d = def(where, role); return d ? d.type : 'text'; }
  function cells(tpl, rd) { return engine(tpl, rd).cells; }
  // what the ENGINE is handed: its template and the values of the cells it names (a template that names several pages comes back laid into one run of rows, §50)
  function engine(tpl, rd) { var A = assemble(tpl, rd); return { ok: !A.problems.length, tpl: A.tpl, cells: A.problems.length ? {} : cellsOf(A.tpl, A.R), problems: A.problems, assembled: A }; }
  function cellsOf(tpl, R) {
    var out = {}, H = tpl.header || {}, L = tpl.lines || { cols: {} }, sheet = R.sheet || {};
    var take = function (a, type) { var k = sheet[a]; if (!k) { out[a] = null; return; } if (type === 'number') { var n = RR.parseNum(k.text, R.style); out[a] = n ? n.d : k.text; } else out[a] = k.text; };
    Object.keys(H).forEach(function (r) { take(H[r], typeOf(tpl, 'header', r)); });
    Object.keys(L.cols || {}).forEach(function (r) { for (var row = L.from; row <= L.to; row++) take(L.cols[r] + row, typeOf(tpl, 'lines', r)); });
    return out;
  }
  function value(tpl, rd, where, role) { var A = assemble(tpl, rd), a = where === 'header' ? (A.tpl.header || {})[role] : null; return a && A.R.sheet[a] ? A.R.sheet[a].text : null; }

  // the verdict, in plain words. check = the engine's pure checks (SheetDoor.check) on the marked cells; the books are not touched here, so the grand total is judged by the ERP when the file is dropped
  function judge(SD, tpl, rd) {
    var A = assemble(tpl, rd), R = A.R;
    if (A.problems.length) return { ready: false, verdict: 'NOT-READY', missing: [], problems: A.problems, words: A.problems.join(' '), ran: {}, check: null, did: [], not: [] };
    var orig = tpl; tpl = A.tpl;
    var missing = [], problems = [], H = tpl.header || {}, C = (tpl.lines && tpl.lines.cols) || {}, L = tpl.lines || { from: 0, to: 0 }, sheet = R.sheet || {}, say = [];
    if (!tpl.fixed || !kindOfFixed(tpl.fixed)) missing.push('Say whether this is a customer invoice or a supplier invoice.');
    if (!H.partner) missing.push('Press the text that names the partner.');
    if (!H.date) missing.push('Press the invoice date.'); else if (!(tpl.formats && tpl.formats.date)) missing.push('Say how the date is written (for example dd/MM/yyyy).');
    if (!C.product && !C.charge) missing.push('Press a column of items (the item on each line).');
    if (!C.qty) missing.push('Press the Quantity column.');
    if (!(L.from > 0 && L.to >= L.from)) missing.push(C.qty || C.price || C.amount ? 'No line rows were found under the column you pressed.' : 'Press the Quantity, Price or Amount column so the page can find the lines.');
    Object.keys(H).forEach(function (r) { var a = H[r]; if (!sheet[a]) problems.push(label('header', r) + ' was marked at ' + addrTxt(a) + ', and the page has no text there now.'); });
    // a figure the page cannot read as a figure is said, not guessed (the page reads one style: 1,234.56 or 1.234,56)
    var figs = []; ['subtotal', 'grandtotal'].forEach(function (r) { if (H[r] && sheet[H[r]]) figs.push([label('header', r), H[r]]); });
    ['qty', 'price', 'amount'].forEach(function (r) { if (C[r] && L.from > 0) for (var row = L.from; row <= L.to; row++) if (sheet[C[r] + row]) figs.push([label('lines', r) + ' on ' + rowTxt(A, row, false), C[r] + row]); });
    figs.forEach(function (f) { var k = sheet[f[1]]; if (!RR.parseNum(k.text, R.style)) problems.push(f[0] + ' prints "' + k.text + '", which is not a number this page reads (it reads figures like ' + (R.style === 'comma' ? '1.234,56' : '1,234.56') + ').'); });
    var chk = null;
    if (!problems.length && tpl.fixed && H.partner && H.date && (C.product || C.charge) && L.from > 0 && L.to >= L.from) {
      chk = SD.check(tpl, cellsOf(tpl, R));
      if (!chk.ok) {
        var bad = (chk.checks || []).filter(function (c) { return !c.ok; }).pop(), why = String(chk.reason || '');
        if (bad && bad.check === 'line') problems.push(rowTxt(A, bad.row, true) + ': quantity x price is ' + bad.computed + ', but the page prints ' + bad.printed + '.');
        else if (bad && bad.check === 'subtotal') problems.push('The lines add up to ' + bad.computed + ', but the subtotal prints ' + bad.printed + '.');
        else if (/^a subtotal is printed but/.test(why)) problems.push('The subtotal is marked, but ' + why.replace(/^a subtotal is printed but /, '').replace('line(s)', 'lines').replace('print no amount', 'have no amount marked') + '.');
        else if (/^row \d+ not a number/.test(why)) problems.push(rowTxt(A, Number(/\d+/.exec(why)[0]), true) + ' has a value that is not a number.');
        else if (/^no filled line rows/.test(why)) problems.push(A.multi ? 'No line with an item was found in the marked lines.' : 'No line with an item was found in rows ' + L.from + ' to ' + L.to + '.');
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
  return { ROLES: ROLES, NAME: NAME, SHEET: SHEET, kindOf: kindOf, role: def, bodyRows: bodyRows, numericCols: numericCols, suggest: suggest, template: template, picksOf: picksOf, cells: cells, engine: engine, assemble: assemble, pagesOf: pagesOf, qual: qual, baseOf: baseOf, qualify: function (page, cell, base) { return page === base ? cell : 'p' + page + '!' + cell; }, continueBlock: continueBlock, value: value, judge: judge, text: text, parse: parse, toWorkbook: toWorkbook, label: label, split: split };
});
