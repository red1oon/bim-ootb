// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// report_reader.js - a PDF report becomes a CHECKED sheet: cells at the source's own addresses, numbers typed as printed,
//   a "does it add up" verdict found by arithmetic, and for every cell the box on the page it came from.
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md §7 (slice S10) - Witness: W-SHEET-READER (pdf/tests/witness_sheet_reader.js).
// §45 R-C: a TOTAL check ("E12 = E11 +/- the figures printed between") is recorded where a total below a proved SUM equals it as printed (provedStacks below; witness R13).
// §36.5 R-D: a PROD check ("D = B x C") is recorded where quantity x price was PROVED on a block whose total held (provedProducts below); the factor columns' codes become numbers there (witness R12).
// Pure and host-neutral: read(pages) takes the text runs of each page in page points, y down ({ s, x0, x1, base, h, top, bot },
//   as pdf_open.js hands them); it never touches pdf.js or a file format. Nothing is guessed: a rule that finds nothing says INCONCLUSIVE.
// read(pages, { page, textCells }) -> { ok, verdict:'ADDS_UP'|'DOES_NOT_ADD_UP'|'INCONCLUSIVE', reason, sheet:{A1:{v,t,text,f?}}, map:{A1:{page,box}}, checks, stats }
// toWorkbook(XLSX, result) -> SheetJS workbook (sheet "Report" + hidden "_door_source" = the source map).   toSnapshot(result) -> S9 snapshot.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.ReportReader = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LINE_TOL = 0.3, CELL_GAP = 0.6, SPLIT_GAP = 0.35, SPACE_GAP = 0.1, EDGE_TOL = 1.0, ANCHOR_TOL = 0.5, CENT = 0.005;
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; }
  function median(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.floor(b.length / 2)]; }
  function log(s) { if (typeof console !== 'undefined') console.log(s); }

  // 1. lines: runs whose baselines differ by at most LINE_TOL of the smaller font height
  function toLines(items) {
    var it = items.slice().sort(function (a, b) { return a.base - b.base || a.x0 - b.x0; }), lines = [], cur = null;
    it.forEach(function (r) {
      if (cur && Math.abs(r.base - cur.last) <= LINE_TOL * Math.min(r.h, cur.h)) { cur.runs.push(r); cur.last = r.base; cur.h = Math.min(cur.h, r.h); }
      else { cur = { runs: [r], last: r.base, h: r.h }; lines.push(cur); }
    });
    lines.forEach(function (l) { l.base = median(l.runs.map(function (r) { return r.base; })); l.runs.sort(function (a, b) { return a.x0 - b.x0; }); });
    return lines;
  }
  // 2. cells: neighbours closer than CELL_GAP of the font height are one cell
  function cellOf(runs) {
    var c = null;
    runs.forEach(function (r) {
      if (!c) { c = { text: r.s, x0: r.x0, x1: r.x1, top: r.top, bot: r.bot, h: r.h, runs: [r] }; return; }
      var gap = r.x0 - c.x1, h = Math.max(r.h, c.h);
      c.text += (gap > SPACE_GAP * h && !/\s$/.test(c.text) && !/^\s/.test(r.s) ? ' ' : '') + r.s; c.x1 = Math.max(c.x1, r.x1); c.top = Math.min(c.top, r.top); c.bot = Math.max(c.bot, r.bot); c.h = h; c.runs.push(r);
    });
    c.text = c.text.replace(/\s+/g, ' ').trim(); return c;
  }
  function toCells(line) {
    var groups = [], g = null, x1 = 0, h = 0;
    line.runs.forEach(function (r) { if (g && r.x0 - x1 < CELL_GAP * Math.max(r.h, h)) { g.push(r); x1 = Math.max(x1, r.x1); h = Math.max(h, r.h); } else { g = [r]; groups.push(g); x1 = r.x1; h = r.h; } });
    return groups.map(cellOf);
  }
  // 2b. columns that nearly touch: inside a cell, a gap wider than a space where the next run starts on (or the last run ends on)
  //     a cell edge that ANOTHER line shows is a column edge, so the cell is split there
  function splitAtEdges(lines) {
    var L = [], R = [], n = 0;
    lines.forEach(function (l, li) { l.cells.forEach(function (c) { L.push([c.x0, li]); R.push([c.x1, li]); }); });
    var has = function (arr, x, li) { for (var i = 0; i < arr.length; i++) if (arr[i][1] !== li && Math.abs(arr[i][0] - x) <= ANCHOR_TOL) return true; return false; };
    lines.forEach(function (l, li) {
      var out = [];
      l.cells.forEach(function (c) {
        var part = [c.runs[0]];
        for (var i = 1; i < c.runs.length; i++) { var a = c.runs[i - 1], b = c.runs[i]; /*MUT-SPLIT*/ if (b.x0 - a.x1 >= SPLIT_GAP * Math.max(a.h, b.h) && (has(L, b.x0, li) || has(R, a.x1, li))) { out.push(cellOf(part)); part = [b]; n++; } else part.push(b); }
        out.push(part.length === c.runs.length ? c : cellOf(part));
      });
      l.cells = out;
    });
    return n;
  }
  // 3. columns: the vertical bands no table cell crosses
  function toBands(tableLines) {
    var iv = []; tableLines.forEach(function (l) { l.cells.forEach(function (c) { iv.push([c.x0, c.x1]); }); });
    iv.sort(function (a, b) { return a[0] - b[0]; });
    var bands = []; iv.forEach(function (v) { var b = bands[bands.length - 1]; if (b && v[0] <= b[1]) b[1] = Math.max(b[1], v[1]); else bands.push([v[0], v[1]]); });
    return bands;
  }
  // 3b. more bands than any line has cells: a band only a few lines use (a header set apart from its column's data) joins the
  //     neighbour it never shares a line with
  function mergeWeakBands(bands, tableLines) {
    var maxCells = Math.max.apply(null, tableLines.map(function (l) { return l.cells.length; })), merged = 0;
    var inBand = function (c, b) { return c.x0 >= b[0] - EDGE_TOL && c.x0 <= b[1]; };
    var users = function (b) { return tableLines.filter(function (l) { return l.cells.some(function (c) { return inBand(c, b); }); }); };
    /*MUT-WEAK*/ while (bands.length > maxCells) {
      var best = null;
      bands.forEach(function (b, i) {
        var u = users(b);
        [i - 1, i + 1].forEach(function (j) {
          if (j < 0 || j >= bands.length) return;
          var clash = u.some(function (l) { return l.cells.some(function (c) { return inBand(c, bands[j]); }); }); if (clash) return;
          var gap = j < i ? b[0] - bands[j][1] : bands[j][0] - b[1], cand = { i: Math.min(i, j), support: u.length, gap: gap };
          if (!best || cand.support < best.support || (cand.support === best.support && cand.gap < best.gap)) best = cand;
        });
      });
      if (!best) break;
      bands.splice(best.i, 2, [bands[best.i][0], bands[best.i + 1][1]]); merged++;
    }
    return merged;
  }
  function bandOf(bands, x0) {
    var best = 0, bd = Infinity;
    for (var i = 0; i < bands.length; i++) { if (x0 >= bands[i][0] - EDGE_TOL && x0 <= bands[i][1]) return i; var d = Math.min(Math.abs(x0 - bands[i][0]), Math.abs(x0 - bands[i][1])); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  // 5. types as printed: a number, a bracketed or signed negative, a lone dash (a dash and bare digits count only in a number column),
  //    a figure printed with a CURRENCY MARK before or after it (SHEET_FRONT_DOOR §36 R-A): "RM 1,234.56", "1,234.56 MYR", "-$5", "($5.00)", "RM -5.00", "(12.34 USD)".
  //    The mark is kept (cur = as printed, mk = where it sat, for the writer); the figure is the same figure without it. One style per DOCUMENT (§36 R-A2, below): 1.234,56 is read when the page prints in that style, with or without a mark.
  var ISO = 'AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW ZWG'.split(' ');
  var WORDLIKE = /^(ALL|TOP|PEN|CUP|SOS|MAD|TRY)$/;   // ISO codes that are also English words: a mark only beside a figure that has a decimal point (ALL 12 is not money)
  var MARK = '(?:US\\$|S\\$|RM|Rp|\\$|\u20ac|\u00a3|\u00a5|\u20b9|\u0e3f|' + ISO.join('|') + ')';
  var MARK_PRE = new RegExp('^([(-]{0,2})(' + MARK + ')(\\s?)([(-]{0,2}\\d.*)$'), MARK_POST = new RegExp('^(.*\\d\\)?)(\\s?)(' + MARK + ')(\\)?)$');
  function stripMark(t) {
    var m = MARK_PRE.exec(t), r;
    if (m) r = { core: m[1] + m[4], cur: m[2], mk: { at: 'pre', sep: m[3], inside: /^[(-]/.test(m[4]) } };
    else if ((m = MARK_POST.exec(t))) r = { core: m[1] + m[4], cur: m[3], mk: { at: 'post', sep: m[2], inside: m[4] === ')' } };
    else return null;
    if (WORDLIKE.test(r.cur) && !/\./.test(r.core)) return null;
    return r;
  }
  // ONE number style per DOCUMENT (SHEET_FRONT_DOOR §36 R-A2): "dot" = 1,234.56 (today's reading, and the default), "comma" = 1.234,56 (and 9,99 EUR). parseNum takes the style the page was
  //   decided to print in; "any" is for a caller with no page (is this a figure at all?). The decision itself is styleOf(), made once per page read from the page's OWN figures.
  var FIG = { dot: /^(\()?(-)?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?)(\))?$/, comma: /^(\()?(-)?((?:[1-9]\d{0,2}(?:\.\d{3})+|\d+)(?:,(\d+))?)(\))?$/ };
  function parseAs(u, style) {
    var m = FIG[style].exec(u); if (!m || (!!m[1]) !== (!!m[5])) return null;
    var body = style === 'comma' ? m[3].replace(/\./g, '').replace(',', '.') : m[3].replace(/,/g, ''), v = Number(body); if (m[1] /*MUT-BRACKET*/) v = -v; if (m[2]) v = -v;
    return { v: v, dp: m[4] ? m[4].length : 0, dash: false, d: (!!m[1] !== !!m[2] ? '-' : '') + body, st: style };   // d: the same number as a decimal STRING (sign, integer part, fraction), never a float (SHEET_FRONT_DOOR §30)
  }
  function parseNum(text, style) {
    var t = String(text).trim(); if (t === '-' || t === '–' || t === '—') return { v: 0, dp: 0, dash: true, d: '0' };
    var mark = /*MUT-CURRENCY*/ stripMark(t), u = mark ? mark.core : t;
    var n = style === 'comma' ? /*MUT-AMBIG*/ parseAs(u, 'comma') : style === 'any' ? (parseAs(u, 'dot') || parseAs(u, 'comma')) : parseAs(u, 'dot'); if (!n) return null;
    if (mark) { n.cur = mark.cur; n.mk = mark.mk; n.core = mark.core; }
    return n;
  }
  // what ONE figure says about the style: 'dot' / 'comma' when only that style reads it, 'amb' when both read it with a separator (1,234  1.234: a thousands mark or a decimal one),
  //   null when it is not a figure or has no separator (12, -5: the same in both)
  function styleEvidence(text) {
    var t = String(text).trim(), mark = stripMark(t), u = mark ? mark.core : t, a = parseAs(u, 'dot'), b = parseAs(u, 'comma');
    if (!a && !b) return null; if (a && !b) return 'dot'; if (b && !a) return 'comma'; return /[.,]/.test(u) ? 'amb' : null;
  }
  // the page's style, from its own figures (the cells of a number column, and any cell printed with a currency mark): only dot-style figures -> dot, only comma-style -> comma,
  //   both kinds -> 'mixed-refused' (named, never guessed), none that tell -> 'undecided' (read as dot, as before). Ambiguous figures never vote: they follow the style the others decide.
  function styleOf(texts) {
    var dot = 0, comma = 0; texts.forEach(function (x) { var e = /*MUT-STYLE*/ styleEvidence(x); if (e === 'dot') dot++; else if (e === 'comma') comma++; });
    return { style: dot && comma ? /*MUT-MIXED*/ 'mixed-refused' : comma ? 'comma' : dot ? 'dot' : 'undecided', dot: dot, comma: comma };
  }
  function modeShare(vals) { var best = 0; vals.forEach(function (v) { var n = 0; vals.forEach(function (w) { if (Math.abs(w - v) <= EDGE_TOL) n++; }); if (n > best) best = n; }); return vals.length ? best / vals.length : 0; }

  function readPage(items, pageNo, textCells) {
    var st = { items: items.length, lines: 0, tableLines: 0, cols: 0, cells: 0, collisions: 0, blankRows: 0, pitch: 0, edgeSplits: 0, bandsMerged: 0 };
    if (!items.length) return { ok: false, verdict: 'INCONCLUSIVE', reason: 'no text on the page (a scan or an empty page)', sheet: {}, map: {}, checks: [], stats: st };
    var lines = toLines(items); lines.forEach(function (l) { l.cells = toCells(l); }); st.lines = lines.length; st.edgeSplits = splitAtEdges(lines);
    // boxes of neighbouring lines never overlap: where a tall font's box reaches into the next line, both stop at the middle of the overlap
    st.boxesTrimmed = 0;
    for (var li = 1; li < lines.length; li++) {
      var up = lines[li - 1], dn = lines[li], ub = Math.max.apply(null, up.cells.map(function (c) { return c.bot; })), dt = Math.min.apply(null, dn.cells.map(function (c) { return c.top; }));
      if (ub > dt) { var mid = (ub + dt) / 2; up.cells.forEach(function (c) { if (c.bot > mid) { c.bot = mid; st.boxesTrimmed++; } }); dn.cells.forEach(function (c) { if (c.top < mid) { c.top = mid; st.boxesTrimmed++; } }); }
    }
    var table = lines.filter(function (l) { return l.cells.length >= 3; }); st.tableLines = table.length;
    if (table.length < 2) {
      var none = { ok: false, verdict: 'INCONCLUSIVE', reason: 'no table found (fewer than 2 lines with 3 or more cells)', sheet: {}, map: {}, checks: [], stats: st };
      if (!textCells) return none;
      // SHEET_FRONT_DOOR §50.2b (opt-in, the marks only): a page with no table still gives its TEXT as cells - one row per printed line in reading order, the cells of a line lettered left to right (A, B, ...).
      //   Numbers are typed by the same rule as outside a number column (only a figure printed AS a figure); nothing is added, no total is looked for. The verdict stays INCONCLUSIVE.
      var tg = {}, tkeys = [];
      lines.forEach(function (l, i) { l.cells.forEach(function (c, ci) { var a = colName(ci) + (i + 1); tg[a] = c; tkeys.push(a); }); });
      var tSD = styleOf(tkeys.filter(function (a) { return stripMark(tg[a].text.trim()); }).map(function (a) { return tg[a].text; })), tStyle = tSD.style;
      if (tStyle === 'mixed-refused') return none;
      var tSheet = {}, tMap = {};
      tkeys.forEach(function (a) { var g = tg[a], n = parseNum(g.text, tStyle); if (n && !n.cur && (n.dash || !/[.,()]|^-/.test(g.text))) n = null; tSheet[a] = n ? { v: n.v, t: 'n', text: g.text } : { v: g.text, t: 's', text: g.text }; if (n && n.cur) tSheet[a].cur = n.cur; tMap[a] = { page: pageNo, box: [g.x0, g.top, g.x1, g.bot].map(function (v) { return Math.round(v * 100) / 100; }) }; });
      st.cells = tkeys.length; st.textPage = true; st.style = tStyle;
      return { ok: false, verdict: 'INCONCLUSIVE', reason: 'no table found; the page text is given as cells, one row per printed line (opt-in)', sheet: tSheet, map: tMap, checks: [], stats: st, style: tStyle };
    }
    var bands = toBands(table); st.bandsMerged = mergeWeakBands(bands, table); st.cols = bands.length;
    // 4. rows: a gap of about two pitches is one blank row
    // the pitch of ONE row, from gaps between neighbouring table lines (g1) and between a table line and a same-size neighbour (g2)
    var isT = function (l) { return l.cells.length >= 3; }, g1 = [], g2 = [], g3 = [];
    for (var i = 1; i < lines.length; i++) { var a = lines[i - 1], b2 = lines[i], g = b2.base - a.base; g3.push(g); if (isT(a) && isT(b2)) g1.push(g); else if ((isT(a) || isT(b2)) && Math.abs(a.h - b2.h) < 0.01) g2.push(g); }
    // two or more table-to-table gaps that agree ARE the pitch (wrapped header lines and blank rows are the odd ones out);
    // with fewer, the smallest gap seen next to the table is one row (a double gap is a blank row, not a pitch)
    var votes = function (g) { return g1.filter(function (x) { return Math.abs(x - g) <= 0.05 * g; }); }, top = [];
    g1.forEach(function (g) { var v = votes(g); if (v.length > top.length) top = v; });
    var gaps = g1.length || g2.length ? g1.concat(g2) : g3, gmin = Math.min.apply(null, gaps);
    var pitch = (top.length >= 2 ? median(top) : median(gaps.filter(function (g) { return g <= gmin * 1.5; }))) || 1; st.pitch = Math.round(pitch * 100) / 100;
    var row = 0, prev = null;
    lines.forEach(function (l) { var step = prev == null ? 1 : Math.max(1, Math.round((l.base - prev) / pitch)); /*MUT-BLANK*/ st.blankRows += step - 1; row += step; l.row = row; prev = l.base; });
    // place cells
    var grid = {}, colCells = bands.map(function () { return []; });
    lines.forEach(function (l) {
      l.cells.forEach(function (c) {
        var ci = bandOf(bands, c.x0), a = colName(ci) + l.row;
        if (grid[a]) { st.collisions++; grid[a].text += ' ' + c.text; grid[a].x1 = Math.max(grid[a].x1, c.x1); grid[a].top = Math.min(grid[a].top, c.top); grid[a].bot = Math.max(grid[a].bot, c.bot); }
        else { grid[a] = { text: c.text, x0: c.x0, x1: c.x1, top: c.top, bot: c.bot, row: l.row, col: ci }; colCells[ci].push(grid[a]); }
      });
    });
    // number columns: the table cells share a right edge or a centre (and do not share a left edge more)
    var numCol = bands.map(function (b, ci) { var cs = colCells[ci]; if (cs.length < 2) return false; var r = modeShare(cs.map(function (c) { return c.x1; })), l = modeShare(cs.map(function (c) { return c.x0; })), m = modeShare(cs.map(function (c) { return (c.x0 + c.x1) / 2; })), a = Math.max(r, m); return a >= 0.6 && a > l; });
    var sheet = {}, map = {}, dpMax = 0;
    // ONE style for the whole page, decided before any figure is read (SHEET_FRONT_DOOR §36 R-A2)
    var SD = styleOf(Object.keys(grid).filter(function (a) { return numCol[grid[a].col] || stripMark(grid[a].text.trim()); }).map(function (a) { return grid[a].text; })), style = SD.style;
    st.style = style; st.styleDot = SD.dot; st.styleComma = SD.comma;
    if (style === 'mixed-refused') return { ok: false, verdict: 'INCONCLUSIVE', reason: 'two number styles on one page (' + SD.dot + ' figures like 1,234.56 and ' + SD.comma + ' like 1.234,56): not read, nothing guessed', sheet: {}, map: {}, checks: [], stats: st, style: style };
    Object.keys(grid).forEach(function (a) {
      var g = grid[a], n = parseNum(g.text, style);
      if (n && !n.cur && !numCol[g.col] && (n.dash || !/[.,()]|^-/.test(g.text))) n = null;   // outside a number column only a figure printed AS a figure (decimals, separators, sign, brackets, a currency mark) is a number; bare digits are a code
      sheet[a] = n ? { v: n.v, t: 'n', text: g.text } : { v: g.text, t: 's', text: g.text };
      /*MUT-CURKEEP*/ if (n && n.cur) sheet[a].cur = n.cur;   // the currency mark as printed (RM, USD, $ ...), kept per cell for the Currency role (SHEET_FRONT_DOOR §34 / §36 R-A)
      if (n && n.dp > dpMax) dpMax = n.dp;
      map[a] = { page: pageNo, box: [g.x0, g.top /*MUT-BOX*/, g.x1, g.bot].map(function (v) { return Math.round(v * 100) / 100; }) };
    });
    st.cells = Object.keys(sheet).length; st.numCols = numCol.filter(Boolean).length;
    var checks = addsUp(sheet, numCol, row, dpMax);
    var P = provedProducts(sheet, bands, checks, style); Array.prototype.push.apply(checks, P.checks); st.prodTables = P.tables; st.prodCells = P.promoted; st.prodAmbiguous = P.ambiguous; st.prodCols = P.cols.join('');   // SHEET_FRONT_DOOR §36.5 R-D: the product PROVES the quantity and price columns
    var T = provedStacks(sheet, checks, style); Array.prototype.push.apply(checks, T.checks); st.stackTotals = T.checks.length; st.stackAmbiguous = T.ambiguous;   // SHEET_FRONT_DOOR §45 R-C: a total below a proved SUM = that SUM (+ / - the figures printed between), as printed
    var sums = checks.filter(function (c) { return c.kind === 'SUM'; }), bad = checks.filter(function (c) { return !c.ok; });
    sums.forEach(function (c) { if (c.ok) sheet[c.cell].f = 'SUM(' + c.range + ')'; });
    var verdict = !sums.length ? 'INCONCLUSIVE' : bad.length ? 'DOES_NOT_ADD_UP' : 'ADDS_UP';
    var reason = !sums.length ? 'no total row found: nothing was judged' : bad.length ? bad.map(function (c) { return c.cell + ': printed ' + c.printed.toFixed(dpMax) + (c.kind === 'ROWCELL' ? ' != ' + c.formula + ' gives ' : ' != rows sum ') + c.computed.toFixed(dpMax); }).join('; ') : sums.length + ' totals agree with their rows';
    return { ok: verdict === 'ADDS_UP', verdict: verdict, reason: reason, sheet: sheet, map: map, checks: checks, stats: st, style: style };
  }

  // 6. does it add up: found by arithmetic, never declared
  function addsUp(sheet, numCol, lastRow, dp) {
    var cols = []; numCol.forEach(function (n, ci) { if (n) cols.push(colName(ci)); });
    var num = function (c, r) { var k = sheet[c + r]; return k && k.t === 'n' ? k.v : null; }, tol = CENT;
    var isNumRow = function (r) { return cols.some(function (c) { return num(c, r) != null; }); };
    var checks = [], r = 1;
    function trySum(block, tr) {
      var per = cols.map(function (c) { var p = num(c, tr); if (p == null) return null; var s = 0; block.forEach(function (b) { s += num(c, b) || 0; }); s = Math.round(s * Math.pow(10, dp + 2)) / Math.pow(10, dp + 2); return { kind: 'SUM', cell: c + tr, range: c + block[0] + ':' + c + block[block.length - 1], printed: p, computed: s, ok: /*MUT-SUM*/ Math.abs(p - s) < tol }; }).filter(Boolean);
      var okN = per.filter(function (p) { return p.ok; }).length, real = per.some(function (p) { return p.ok && Math.abs(p.computed) >= tol; });
      return per.length && okN * 2 >= per.length && real ? per : null;
    }
    while (r <= lastRow) {
      if (!isNumRow(r)) { r++; continue; }
      var block = []; while (r <= lastRow && isNumRow(r)) block.push(r++);
      var nxt = r; while (nxt <= lastRow && !isNumRow(nxt)) nxt++;
      var per = null, body = block;
      if (nxt <= lastRow) { per = trySum(block, nxt); if (per) r = nxt + 1; }                       // total after a gap
      if (!per && block.length >= 3) { per = trySum(block.slice(0, -1), block[block.length - 1]); if (per) body = block.slice(0, -1); }   // total right under its rows
      if (per) { Array.prototype.push.apply(checks, per); var rule = rowRule(body, cols, num, tol); if (rule) Array.prototype.push.apply(checks, rule); }
    }
    return checks;
  }
  // a row rule with coefficients -1/0/+1 that holds on EVERY row of the block, and on 3+ rows with two non-zero terms
  function rowRule(block, cols, num, tol) {
    if (cols.length < 3 || block.length < 3) return null;
    // a rule may fail on a FEW rows and still be the rule: those rows are then named, not passed over (one row in a block of 5+, at most 5%)
    var allow = /*MUT-ROWBAD*/ block.length >= 5 ? Math.max(1, Math.floor(block.length * 0.05)) : 0, best = null;
    for (var t = cols.length - 1; t >= 0; t--) {
      var others = cols.filter(function (c, i) { return i !== t; }), n = others.length, combos = Math.pow(3, n);
      for (var k = 0; k < combos; k++) {
        var co = [], x = k, nz = 0; for (var j = 0; j < n; j++) { var q = (x % 3) - 1; x = Math.floor(x / 3); co.push(q); if (q) nz++; }
        if (nz < 2) continue;
        var holds = 0, real = 0, bad = [];
        for (var b = 0; b < block.length && bad.length <= allow; b++) {
          var s = 0, terms = 0; for (var j2 = 0; j2 < n; j2++) { var v = num(others[j2], block[b]) || 0; s += co[j2] * v; if (co[j2] && Math.abs(v) >= tol) terms++; }
          var p = num(cols[t], block[b]) || 0;
          if (Math.abs(p - s) < tol) { holds++; if (terms >= 2) real++; } else bad.push({ row: block[b], printed: p, computed: Math.round(s * 1e6) / 1e6 });
        }
        if (bad.length > allow || real < 3) continue;
        var formula = cols[t] + ' = ' + others.map(function (c, i) { return co[i] ? (co[i] > 0 ? '+ ' : '- ') + c : ''; }).filter(Boolean).join(' ').replace(/^\+ /, '');
        var terms = others.map(function (c, i) { return { col: c, k: co[i] }; }).filter(function (x) { return x.k; });   // the rule itself, for the totals that follow (§30): coefficient per column
        if (!bad.length) return [{ kind: 'ROW', target: cols[t], formula: formula, terms: terms, body: block.slice(), rows: holds, of: block.length, ok: true }];
        if (!best || bad.length < best.bad.length) best = { target: cols[t], formula: formula, terms: terms, holds: holds, bad: bad };
      }
    }
    if (!best) return null;
    return [{ kind: 'ROW', target: best.target, formula: best.formula, terms: best.terms, body: block.slice(), rows: best.holds, of: block.length, ok: true }].concat(best.bad.map(function (v) { return { kind: 'ROWCELL', cell: best.target + v.row, formula: best.formula, printed: v.printed, computed: v.computed, ok: false }; }));
  }

  // 7. quantity x price PROVES the quantity and price columns (SHEET_FRONT_DOOR §36.5 R-D). Arithmetic, not alignment: in the rows of a block whose total HELD (a SUM that added up), two columns of
  //    figures whose product is the summed column on EVERY row where all three are printed (to the amount's decimals, half up), on >= 2 rows with an amount, and neither factor 1 on every row, are
  //    quantity and price - a column of bare digits the reader had typed as codes, or one the alignment test could not call a number column (a column of single digits has equal edges), becomes numbers.
  //    A product that fails on one row proves nothing (no repair); two pairs that both hold prove nothing (nothing guessed); a block with no proved total is never looked at.
  function decOf(s) { var m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(s), f = m[3] || ''; return { n: BigInt(m[2] + f) * (m[1] ? BigInt(-1) : BigInt(1)), s: f.length }; }
  function decRound(x, s) {   // x rounded to s decimals, half away from zero (the printed amount's rule), as a BigInt count of 10^-s
    if (x.s <= s) return x.n * BigInt(10) ** BigInt(s - x.s);
    var d = BigInt(10) ** BigInt(x.s - s), neg = x.n < BigInt(0), a = neg ? -x.n : x.n, q = a / d, r = a % d; /*MUT-HALFUP*/ if (r * BigInt(2) >= d) q += BigInt(1); return neg ? -q : q;
  }
  function decMulRound(a, b, s) { return decRound({ n: a.n * b.n, s: a.s + b.s }, s); }
  function provedProducts(sheet, bands, checks, style) {
    var MINROWS = /*MUT-MINROWS*/ 2, out = { checks: [], promoted: 0, cols: [], ambiguous: 0, tables: 0 }, seen = {}, isNum = function (a) { return sheet[a] && sheet[a].t === 'n'; };
    var fig = function (a) { var k = sheet[a]; if (!k) return undefined; var n = parseNum(k.text, style); return n && !n.dash ? n : null; };   // undefined = nothing printed, null = printed text that is no figure
    checks.forEach(function (c) {
      if (c.kind !== 'SUM' || !c.ok /*MUT-PROVED*/ || !c.range || seen[c.range]) return; seen[c.range] = 1;
      var m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(c.range); if (!m || m[1] !== m[3]) return;
      var amt = m[1], from = Number(m[2]), to = Number(m[4]), rows = []; for (var r = from; r <= to; r++) if (isNum(amt + r) && fig(amt + r)) rows.push(r);   // a dash is a printed zero, not an amount to multiply to
      if (rows.length < MINROWS) return;
      var dp = 0; rows.forEach(function (r) { var n = fig(amt + r); if (n && n.dp > dp) dp = n.dp; });
      var cand = [];   // the columns that print a figure on at least two rows and nothing else but blanks on the amount rows
      bands.forEach(function (b, ci) {
        var L = colName(ci), n = 0, bad = false; if (L === amt) return;
        rows.forEach(function (r) { var f = fig(L + r); if (f === null) bad = true; else if (f) n++; });
        if (!bad && n >= MINROWS) cand.push(L);
      });
      var holds = [];
      for (var i = 0; i < cand.length; i++) for (var j = i + 1; j < cand.length; j++) {
        var both = rows.filter(function (r) { return fig(cand[i] + r) && fig(cand[j] + r); }), ok = both.length >= MINROWS, nz = 0, oneX = true, oneY = true;
        both.forEach(function (r) {
          if (!ok) return; var a = dec0(fig(amt + r)), x = fig(cand[i] + r), y = fig(cand[j] + r);
          if (/*MUT-PRODROW*/ decMulRound(dec0(x), dec0(y), dp) !== decRound(a, dp)) ok = false;
          if (a.n !== BigInt(0)) nz++; if (!isOne(x)) oneX = false; if (!isOne(y)) oneY = false;
        });
        if (ok && nz >= MINROWS && !/*MUT-ONES*/ (oneX || oneY)) holds.push({ x: cand[i], y: cand[j], body: both });
      }
      if (/*MUT-PRODAMB*/ holds.length > 1) { out.ambiguous++; return; }
      if (!holds.length) return;
      var h = holds[0]; out.tables++;
      [h.x, h.y].forEach(function (L) {
        if (out.cols.indexOf(L) < 0) out.cols.push(L);
        rows.forEach(function (r) { var a = L + r, n = fig(a); if (/*MUT-PROMOTE*/ n && !isNum(a)) { sheet[a] = { v: n.v, t: 'n', text: sheet[a].text }; out.promoted++; } });
      });
      out.checks.push({ kind: 'PROD', target: amt, factors: [h.x, h.y], formula: amt + ' = ' + h.x + ' x ' + h.y, dp: dp, body: h.body.slice(), rows: h.body.length, of: rows.length, ok: true });
    });
    return out;
  }
  function dec0(n) { return decOf(n.d); }
  function isOne(n) { var x = dec0(n); return x.n === BigInt(10) ** BigInt(x.s); }

  // 8. a TOTAL below a proved subtotal (SHEET_FRONT_DOOR §45 R-C, the smallest correct form). Below a SUM that HELD, the first figure of the SAME column that equals that SUM (total = subtotal), or the SUM plus / minus the figures printed
  //    between them in that column (tax, discount: z = x + y, z = x - y), is a formula of them - ONLY when it holds as printed, in exact decimals. The signs are read from the page's own figures: a figure printed negative is added as printed;
  //    a figure that is zero adds as +; when two sign choices both give the printed total the page does not say which, so NOTHING is claimed (counted). The first holding figure ends the stack; a cell that already carries a check ends it too.
  //    Only held relations are ever recorded: a total that does not equal what is above it is not a failed check (it may be a "paid", a count, a balance), so this rule can never turn an ADDS_UP verdict into DOES_NOT_ADD_UP.
  function provedStacks(sheet, checks, style) {
    var out = { checks: [], ambiguous: 0 }, used = {}, MAXFIG = 5, MAXBETWEEN = 4;
    if (/*MUT-STACKOFF*/ false) return out;
    checks.forEach(function (c) { if (c.cell) used[c.cell] = 1; });
    var fig = function (a) { var k = sheet[a]; if (!k || k.t !== 'n') return null; var n = parseNum(k.text, style); return n && !n.dash ? dec0(n) : null; };
    var add = function (a, b) { var sc = Math.max(a.s, b.s), at = function (x) { return x.n * BigInt(10) ** BigInt(sc - x.s); }; return { n: at(a) + at(b), s: sc }; };
    var neg = function (x) { return { n: -x.n, s: x.s }; }, eq = function (a, b) { var sc = Math.max(a.s, b.s); return a.n * BigInt(10) ** BigInt(sc - a.s) === b.n * BigInt(10) ** BigInt(sc - b.s); }, isZero = function (x) { return x.n === BigInt(0); };
    checks.filter(function (c) { return c.kind === 'SUM' && c.ok && c.cell; }).forEach(function (sum) {
      var m = /^([A-Z]+)(\d+)$/.exec(sum.cell); if (!m) return; var col = m[1], row = Number(m[2]), S = fig(sum.cell); if (!S || isZero(S)) return;
      var below = []; Object.keys(sheet).forEach(function (a) { var x = /^([A-Z]+)(\d+)$/.exec(a); if (x && x[1] === col && Number(x[2]) > row && fig(a)) below.push(Number(x[2])); }); below.sort(function (p, q) { return p - q; });
      for (var i = 0; i < below.length && i < MAXFIG; i++) {
        var z = col + below[i]; if (used[z]) return;   // another formula owns it: the stack stops here
        var btw = /*MUT-TAXIGN*/ below.slice(0, i).map(function (r) { return col + r; }); if (btw.length > MAXBETWEEN) return;
        if (btw.some(function (a) { return used[a]; })) return;
        var Z = fig(z), nzIdx = []; btw.forEach(function (a, j) { if (!isZero(fig(a))) nzIdx.push(j); });
        var holds = [], combos = Math.pow(2, nzIdx.length);
        for (var k = 0; k < combos; k++) {
          var ks = btw.map(function () { return 1; }), acc = S;
          nzIdx.forEach(function (j, b) { if ((k >> b) & 1) ks[j] = -1; });
          btw.forEach(function (a, j) { acc = add(acc, ks[j] < 0 ? neg(fig(a)) : fig(a)); });
          if (/*MUT-STACKHOLD*/ eq(acc, Z)) holds.push(ks);
        }
        if (!holds.length) continue;
        if (/*MUT-STACKAMB*/ holds.length > 1) { out.ambiguous++; return; }
        var ks1 = holds[0], terms = [{ cell: sum.cell, k: 1 }].concat(btw.map(function (a, j) { return { cell: a, k: ks1[j] }; })), formula = terms.map(function (t, j) { return (t.k > 0 ? (j ? '+' : '') : '-') + t.cell; }).join('');
        sheet[z].f = sheet[z].f || formula;
        out.checks.push({ kind: 'TOTAL', cell: z, formula: z + ' = ' + formula, f: formula, terms: terms, printed: sheet[z].v, computed: sheet[z].v, rows: btw.length + 1, of: btw.length + 1, ok: true });
        used[z] = 1; return;
      }
    });
    return out;
  }

  function read(pages, opts) {
    opts = opts || {}; var t0 = Date.now(), pn = opts.page || 1, items = (pages && pages[pn - 1]) || [];
    var R = readPage(items, pn, !!opts.textCells); if (!R.style) R.style = 'undecided'; R.stats.ms = Date.now() - t0; R.stats.page = pn;
    log('§SHEET_READER verdict=' + R.verdict + ' ok=' + R.ok + ' page=' + pn + ' items=' + R.stats.items + ' lines=' + R.stats.lines + ' cols=' + R.stats.cols + ' cells=' + R.stats.cells +
      ' blankRows=' + R.stats.blankRows + ' edgeSplits=' + (R.stats.edgeSplits || 0) + ' bandsMerged=' + (R.stats.bandsMerged || 0) + ' boxesTrimmed=' + (R.stats.boxesTrimmed || 0) + ' collisions=' + R.stats.collisions + ' prodTables=' + (R.stats.prodTables || 0) + ' prodCells=' + (R.stats.prodCells || 0) + ' prodAmbiguous=' + (R.stats.prodAmbiguous || 0) + ' stackTotals=' + (R.stats.stackTotals || 0) + ' stackAmbiguous=' + (R.stats.stackAmbiguous || 0) + ' style=' + R.style + ' checks=' + R.checks.length + ' ms=' + R.stats.ms + ' reason="' + R.reason + '"');
    return R;
  }
  function split(a) { var m = /^([A-Z]+)(\d+)$/.exec(a), c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64); return [c - 1, Number(m[2]) - 1]; }
  // a figure that was printed with a currency mark keeps it in the workbook as its number format ("RM "#,##0.00): the cell is a NUMBER and still shows what the page printed
  function markFormat(c, style) { var n = parseNum(c.text, style), q = function (s) { return '"' + s.replace(/"/g, '""') + '"'; }; return n && n.mk ? (n.mk.at === 'pre' ? q(n.cur + n.mk.sep) + '#,##0.00' : '#,##0.00' + q(n.mk.sep + n.cur)) : '#,##0.00'; }
  function toWorkbook(XLSX, R) {
    var ws = {}, maxR = 0, maxC = 0, src = [['cell', 'page', 'x0', 'y0', 'x1', 'y1', 'printed']];
    Object.keys(R.sheet).forEach(function (a) {
      var c = R.sheet[a], rc = split(a); /*MUT-XLSX*/ maxC = Math.max(maxC, rc[0]); maxR = Math.max(maxR, rc[1]);
      ws[a] = c.t === 'n' ? { t: 'n', v: c.v, z: c.cur ? markFormat(c, R.style) : '#,##0.00' } : { t: 's', v: c.v }; if (c.f) ws[a].f = c.f;
      var m = R.map[a]; src.push([a, m.page, m.box[0], m.box[1], m.box[2], m.box[3], c.text]);
    });
    ws['!ref'] = 'A1:' + colName(maxC) + (maxR + 1);
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Report'); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(src), '_door_source');
    wb.Workbook = { Sheets: [{ Hidden: 0 }, { Hidden: 1 }] };
    return wb;
  }
  function toSnapshot(R) { var s = {}; Object.keys(R.sheet).forEach(function (a) { s[a] = { v: R.sheet[a].v, f: R.sheet[a].f || null }; }); return { Report: s }; }
  return { read: read, toWorkbook: toWorkbook, toSnapshot: toSnapshot, parseNum: parseNum, colName: colName, decMulRound: decMulRound };   // decMulRound(a, b, s): {n:BigInt, s} x {n, s} rounded half away from zero to s decimals -> BigInt count of 10^-s (the ONE owner of the product's rounding: the reader proves with it, the writer follows with it)
});
