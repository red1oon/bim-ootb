// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ninja_pdf.js — own Excel-sheet -> PDF renderer (replaces the commercial Spire PDF conversion). Input = the engine's cell model (ninja_template_xlsx.js).
// Spec: prompts/NINJAEXCEL_TEMPLATE_ENGINE.md RESULTS 16. NOT a screenshot: every rule below was MEASURED from a Spire-produced reference PDF
// (witness/pdf_geom.py + W33_PdfGeom.js) and is re-checked numerically against it.
//   PAGE   one page (Spire "fit sheet to page"): width = L + sum(col px*0.75) + R ; height = T + sum(row px*0.75) + B ; L=R=36pt (0.5in) T=B=72pt (1in) = the fork's pageSetup.
//   ROWS   px = floor(pt * 96/72) ; pt = px * 0.75 (measured: 10pt -> 9.75, 20pt -> 19.5, 12.75 -> 12.75).
//   COLS   px = f(chars) is HOST-DEPENDENT in Spire (default-font metrics of the machine). Profiles: 'excel' (digit 7px, Excel's own rule) and
//          'spire-local' (calibrated on the reference box: px ~= 7.4167*chars - 0.73, unset columns 67px). A reference PDF from the customer's server re-calibrates it.
//   TEXT   left x = colLeft+2, right x = colRight-2, centre = box centre; wrap line pitch = font line height; clipped to the cell/merge box.
//   OVERFLOW (SHEET_FRONT_DOOR §39, Excel's convention) a TEXT cell wider than its cell runs into the EMPTY cells beside it on its own row: left / general text to the right, right-aligned to the left,
//          centred to both sides; it stops at the first cell that holds anything (an empty STRING, a merge, a hidden column's value all count) and is clipped there, and never passes the printed range.
//          Numbers, wrap-text, merged, fill / justify / distributed / centerContinuous cells and booleans keep their own box. Reference: Microsoft Learn "Control settings in the Format Cells dialog box"
//          (General = text left; Fill; Justify; Center Across Selection) and Microsoft Q&A answers on overflow (text flows right until a cell that is not empty; a space in the neighbour cuts it).
//   NUMBERS a number that does not fit its cell prints as '#' fill (Excel's rule), never as clipped tail digits (§20.6 C1); numbers do not wrap.
//   PAGES  a sheet taller than the PDF page limit (14,400 pt) is cut at ROW boundaries (a merge is not split when it can be avoided; no header repeat) (§20.6 C3).
//   FONTS  each font is registered once per document and used by name (§20.6 C2); code points no loaded font holds are counted (missingGlyphs, §20.6 C4).
//   FILL   solid rect over the cell/merge box. BORDERS drawn on cell edges: thin = hairline, medium = 2pt, thick = 3pt, double = two 1.334pt lines +/-0.667 with a 0.834 white gap line.
// SEAM: PDFDocument (pdfkit) and a font resolver are injected; no file system / DOM here beyond what pdfkit does.
(function (global) {
  'use strict';
  var PROFILES = {
    'excel': { colPx: function (chars) { return Math.floor(((256 * chars + Math.floor(128 / 7)) / 256) * 7); }, defaultColPx: 64 },
    'spire-local': { colPx: function (chars) { return Math.round(chars * 7.4167 - 0.73); }, defaultColPx: 67 }
  };
  function colName(c) { var s = ''; c = c + 1; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
  function parseA1(a) { var m = /^([A-Z]+)(\d+)$/.exec(a); if (!m) return null; var c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64); return { r: parseInt(m[2], 10) - 1, c: c - 1 }; }
  function argb(c) { if (!c || !c.argb) return null; var h = String(c.argb); h = h.length === 8 ? h.slice(2) : h; return '#' + h; }
  function plainStyle(st) {
    if (!st) return true; var b = st.border || {};
    var hasB = ['left', 'right', 'top', 'bottom'].some(function (k) { return b[k] && b[k].style; });
    return !hasB && !(st.fill && st.fill.fgColor) && (!st.numFmt || st.numFmt === 'General');
  }
  // split a string into runs by script: Lao letters (U+0E80-0EFF, zero-width joiners) vs everything else, so each run gets a font that actually HAS its glyphs
  // (measured: Noto Sans Lao on the build host has no ASCII punctuation; sending whole mixed strings to it silently drops '/', '.', '(', ')', bullets)
  // Thai letters (U+0E01-0E5B) get their own run too (same reason: the Latin font has no Thai glyphs) - added with the public Thai trial-balance demo (prompts/NINJAEXCEL_TEMPLATE_ENGINE.md §TB-DEMO)
  function runsOf(t) { var out = [], cur = null; for (var i = 0; i < t.length; i++) { var ch = t[i], lao = /[຀-໿\u200B-\u200D]/.test(ch), th = !lao && /[\u0E01-\u0E5B]/.test(ch); if (cur && cur.lao === lao && cur.th === th) cur.t += ch; else { cur = { t: ch, lao: lao, th: th }; out.push(cur); } } return amRuns(out); }
  // SARA AM (Thai U+0E33, Lao U+0EB3): the font's shaping (OpenType ccmp) draws it as TWO glyphs, NIKHAHIT + SARA AA, and PDFKit's ToUnicode maps each glyph to the
  //   characters it came from - the AA glyph is the SAME glyph as a real SARA AA elsewhere, so a text reader got "จำานวน" for "จำนวน" (one extra AA; poppler and pdf.js alike).
  //   A ToUnicode entry belongs to a glyph, not to one use of it, and an EMPTY entry reads as garbage in pdf.js (U+0002) and as a space in poppler, so no glyph remap can cure it.
  //   The cure (amDraw): a cluster that holds SARA AM is DRAWN as the shaped glyph outlines (same glyphs, same positions as before - the page looks the same) and WRITTEN as
  //   fully transparent text shaped without ccmp, where SARA AM is the font's own single SARA AM glyph -> every reader gets the source characters. Measured: both readers.
  var AM = { '\u0E33': 1, '\u0EB3': 1 }, AM_MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECD]/;
  function amRuns(runs) {                                          // a Thai/Lao run holding SARA AM -> [before][base consonant + marks + SARA AM (am:true)][after]
    var out = [];
    runs.forEach(function (r) {
      if (!(r.th || r.lao)) { out.push(r); return; }
      var t = r.t, from = 0;
      for (var i = 0; i < t.length; i++) {
        if (!AM[t[i]]) continue;
        var j = i; while (j > from && AM_MARK.test(t[j - 1])) j--; if (j > from) j--;   // back over the marks to the base consonant
        if (j > from) out.push({ t: t.slice(from, j), lao: r.lao, th: r.th });
        out.push({ t: t.slice(j, i + 1), lao: r.lao, th: r.th, am: true }); from = i + 1;
      }
      if (from < t.length) out.push({ t: t.slice(from), lao: r.lao, th: r.th });
    });
    return out;
  }
  function amPrime(doc) {                                          // fontkit keeps a glyph's characters from its FIRST use: a SARA AM decomposed before any real AA would make every real AA read as nothing
    var fk = doc._font && doc._font.font; if (!fk || fk.__ninjaAmPrimed || typeof fk.glyphForCodePoint !== 'function') return;
    [0x0E32, 0x0E4D, 0x0EB2, 0x0ECD].forEach(function (cp) { if (fk.hasGlyphForCodePoint(cp)) fk.glyphForCodePoint(cp); }); fk.__ninjaAmPrimed = true;
  }
  function amDraw(doc, text, x, y) {                              // doc font + size already set for this run; x,y = the top-left pdfkit text() takes
    var ef = doc._font, fk = ef && ef.font, size = doc._fontSize;
    if (!fk || typeof fk.layout !== 'function' || !fk.unitsPerEm) { doc.text(text, x, y, { lineBreak: false }); return; }   // not an embedded TrueType face: plain text
    var run = fk.layout(text), k = size / fk.unitsPerEm, base = y + ef.ascender / 1000 * size, pen = 0;
    run.glyphs.forEach(function (g, i) {
      var p = run.positions[i], d = g.path && g.path.commands && g.path.commands.length ? g.path.toSVG() : '';
      if (d) doc.save().translate(x + (pen + p.xOffset) * k, base - p.yOffset * k).scale(k, -k).path(d).fill().restore();
      pen += p.xAdvance;
    });
    doc.save().fillOpacity(0); doc.text(text, x, y, { lineBreak: false, features: { ccmp: false } }); doc.restore();
  }


  // THE printed-text rule of one cell (§20.6 P-R3): the renderer, the pill preview and the witness all call this one function. fmt(numFmt, value) is the host's number formatter (SheetJS SSF.format).
  function cellText(c, styles, fmt) {
    if (!c || c.t === 'z' || c.v == null) return '';
    if (c.t === 'n') { var st = c.s != null && styles ? styles[c.s] : null; return (fmt || String)((st && st.numFmt) || c.z || 'General', c.v); }
    if (c.t === 'b') return c.v ? 'TRUE' : 'FALSE';
    return String(c.v);
  }
  var PAGE_MAX = 14400;                                           // PDF's page-size limit in pt (200 in)
  // rows [r0,r1) of each page: greedy by row height, never a page taller than PAGE_MAX; a cut that would split a vertical merge moves up to the merge's first row when that row is not the page's first
  function planPages(rowY, merges, nRows, cap) {
    var pages = [], r0 = 0; if (nRows <= 0) return [[0, 0]];
    while (r0 < nRows) {
      var r1 = r0 + 1; while (r1 < nRows && rowY[r1 + 1] - rowY[r0] <= cap) r1++;
      if (r1 < nRows) { var cut = r1, moved = true; while (moved && cut > r0 + 1) { moved = false; merges.forEach(function (m) { if (m.s.r < cut && m.e.r >= cut && m.s.r > r0) { cut = m.s.r; moved = true; } }); } r1 = cut; }
      pages.push([r0, r1]); r0 = r1;
    }
    return pages;
  }

  // options: { profile, margins:{l,r,t,b}, defaultRowPt, fonts:{resolve(name,bold,italic,text)->path|stdName}, sheet:'Output', formatNumber(fmt,val)->text }
  function concatBytes(chunks) {                                  // Node Buffer.concat does not exist in a plain browser page; pdfkit chunks are Uint8Array-compatible in both
    if (typeof Buffer !== 'undefined' && Buffer.concat) return Buffer.concat(chunks);
    var n = 0, i; for (i = 0; i < chunks.length; i++) n += chunks[i].length; var out = new Uint8Array(n), o = 0; for (i = 0; i < chunks.length; i++) { out.set(chunks[i], o); o += chunks[i].length; } return out;
  }
  function renderSheet(PDFDocument, model, opts) {
    opts = opts || {}; var P = PROFILES[opts.profile || 'excel'], mg = Object.assign({ l: 36, r: 36, t: 72, b: 72 }, opts.margins || {});
    var ws = model.Sheets[opts.sheet || 'Output'], styles = model._styles || {}, defRow = opts.defaultRowPt || 12.75;
    // ── used range = non-blank value OR non-plain style; hidden cols/rows removed ──
    var maxR = -1, maxC = -1, cells = {};
    Object.keys(ws).forEach(function (k) {
      if (k[0] === '!') return; var p = parseA1(k), c = ws[k], st = c.s != null ? styles[c.s] : null;
      var blank = c.t === 'z' || (c.t === 's' && c.v === ''); if (blank && plainStyle(st)) return;
      cells[k] = c; if (p.r > maxR) maxR = p.r; if (p.c > maxC) maxC = p.c;
    });
    (ws['!merges'] || []).forEach(function (m) { if (cells[colName(m.s.c) + (m.s.r + 1)]) { if (m.e.r > maxR) maxR = m.e.r; if (m.e.c > maxC) maxC = m.e.c; } });
    var colsDef = ws['!cols'] || [], rowsDef = ws['!rows'] || [];
    var colX = [mg.l], rowY = [mg.t], colHidden = [], rowHidden = [];
    for (var c = 0; c <= maxC; c++) { var cd = colsDef[c]; var hid = !!(cd && cd.hidden); var px = hid ? 0 : (cd && cd.width != null ? P.colPx(cd.width) : P.defaultColPx); colHidden[c] = hid; colX.push(colX[c] + px * 0.75); }
    for (var r = 0; r <= maxR; r++) { var rd = rowsDef[r]; var hid2 = !!(rd && rd.hidden); var pt = rd && rd.h != null ? rd.h : defRow; rowHidden[r] = hid2; rowY.push(rowY[r] + (hid2 ? 0 : Math.floor(pt * 96 / 72) * 0.75)); }
    var pageW = colX[maxC + 1] + mg.r, plan = planPages(rowY, ws['!merges'] || [], maxR + 1, PAGE_MAX - mg.t - mg.b);
    function pageH(pg) { return mg.t + rowY[pg[1]] - rowY[pg[0]] + mg.b; }
    var doc = new PDFDocument({ size: [pageW, pageH(plan[0])], margin: 0, autoFirstPage: true, compress: false }); var chunks = [];
    doc.on('data', function (d) { chunks.push(d); });
    var done = new Promise(function (res) { doc.on('end', function () { res(concatBytes(chunks)); }); });

    // merge map: master addr -> box ; slave addrs skipped
    var mergeOf = {}, slave = {};
    (ws['!merges'] || []).forEach(function (m) {
      var key = colName(m.s.c) + (m.s.r + 1); mergeOf[key] = m;
      for (var rr = m.s.r; rr <= m.e.r; rr++) for (var cc = m.s.c; cc <= m.e.c; cc++) { var a = colName(cc) + (rr + 1); if (a !== key) slave[a] = key; }
    });
    var oy = 0;                                                 // y shift of the page being drawn (0 on the first page)
    function box(p, m) { var c2 = m ? m.e.c : p.c, r2 = m ? m.e.r : p.r; return { x0: colX[p.c], y0: rowY[p.r] - oy, x1: colX[c2 + 1], y1: rowY[r2 + 1] - oy }; }
    // fonts (§20.6 C2): resolve() is asked once per distinct face; font bytes are registered once per document and used by NAME (pdfkit parses a font again on every doc.font(bytes))
    var fontReg = new Map(), fontN = 0, faces = {};
    function fontRef(src) { if (typeof src === 'string') return src; var n = fontReg.get(src); if (!n) { n = 'nf' + (++fontN); doc.registerFont(n, src); fontReg.set(src, n); } return n; }
    var fmtNum = opts.formatNumber || function (fmt, v) { return String(v); };
    var fonts = opts.fonts || { resolve: function () { return 'Helvetica'; } };
    var stat = { cells: 0, lifted: 0, overflowNumbers: 0, textOverflow: 0, missing: 0, missingCells: 0, missingCp: [] };   // §NINJA_PDF counters
    function noteMissing(fk, str, cellHit) {                    // code points the font used for this run does not hold (§20.6 C4); a standard (AFM) font cannot say, so it is not counted
      if (!fk || typeof fk.hasGlyphForCodePoint !== 'function') return cellHit;
      for (var i = 0; i < str.length; i++) {
        var cp = str.codePointAt(i); if (cp > 0xFFFF) i++;
        if (cp < 0x20 || (cp >= 0x7F && cp <= 0x9F) || /[\s\u200B-\u200D\uFEFF]/.test(String.fromCodePoint(cp)) || fk.hasGlyphForCodePoint(cp)) continue;
        stat.missing++; if (stat.missingCp.indexOf(cp) < 0) stat.missingCp.push(cp); if (!cellHit) { stat.missingCells++; cellHit = true; }
      }
      return cellHit;
    }
    function drawPage(r0, r1) {
    // pass 1: fills ; pass 2: borders ; pass 3: text (Spire order: fill, border, text)
    var order = Object.keys(cells).concat(Object.keys(slave).filter(function (k) { return !cells[k]; }));
    function styleOf(k) { var c = cells[k]; return c && c.s != null ? styles[c.s] : (cells[slave[k]] ? styles[cells[slave[k]].s] : null); }
    var fills = [];
    order.forEach(function (k) {
      var p = parseA1(k); if (p.c > maxC || p.r < r0 || p.r >= r1 || colHidden[p.c] || rowHidden[p.r] || slave[k]) return; var st = styleOf(k);
      var f = st && st.fill && st.fill.fgColor && argb(st.fill.fgColor); if (!f || (st.fill.pattern && st.fill.pattern !== 'solid')) return;
      var bx = box(p, mergeOf[k]); fills.push({ x0: bx.x0, y0: bx.y0, x1: bx.x1, y1: bx.y1, f: f });
    });
    // Spire emits ONE rectangle per horizontal run of equal colour and equal row span -> coalesce the same way
    fills.sort(function (a, b) { return a.y0 - b.y0 || a.y1 - b.y1 || a.f.localeCompare(b.f) || a.x0 - b.x0; });
    var runs = []; fills.forEach(function (r) { var t = runs[runs.length - 1]; if (t && t.f === r.f && Math.abs(t.y0 - r.y0) < 0.01 && Math.abs(t.y1 - r.y1) < 0.01 && Math.abs(t.x1 - r.x0) < 0.01) t.x1 = r.x1; else runs.push({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, f: r.f }); });
    runs.forEach(function (r) { doc.save().rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0).fill(r.f).restore(); });
    function line(x0, y0, x1, y1, lw, col) { doc.save().lineWidth(lw).strokeColor(col || '#000000').moveTo(x0, y0).lineTo(x1, y1).stroke().restore(); }
    var edges = [];
    function edge(side, b, spec) {
      if (!spec || !spec.style) return; var h = (side === 'top' || side === 'bottom'), pos = side === 'top' ? b.y0 : side === 'bottom' ? b.y1 : side === 'left' ? b.x0 : b.x1;
      edges.push({ h: h, pos: pos, a: h ? b.x0 : b.y0, b: h ? b.x1 : b.y1, s: spec.style, col: argb(spec.color) || '#000000' });
    }
    // Every DECLARED border is drawn. Known deviation D2 (measured, not reproduced): Spire omits some shared vertical borders (v2 fixture: 21 of 622 edge runs differ);
    // the hypothesis 'the right-hand neighbour object decides' was tested against the reference and REJECTED, so the declared border is kept (visually complete).
    Object.keys(cells).concat(Object.keys(slave)).forEach(function (k) {
      var p = parseA1(k); if (p.c > maxC || p.r < r0 || p.r >= r1 || colHidden[p.c] || rowHidden[p.r]) return;
      var mm = slave[k] ? null : (mergeOf[k] || null), b = box(p, mm); var st = styleOf(k); var bd = (st && st.border) || {};
      edge('top', b, bd.top); edge('left', b, bd.left); edge('bottom', b, bd.bottom); edge('right', b, bd.right);
    });
    // one line per run of touching collinear edges with the same style+colour (Spire draws 36->666.75 as ONE line); identical duplicates (shared edges) collapse
    edges.sort(function (x, y) { return (x.h === y.h ? 0 : x.h ? -1 : 1) || x.pos - y.pos || x.s.localeCompare(y.s) || x.col.localeCompare(y.col) || x.a - y.a; });
    var eruns = []; edges.forEach(function (e) { var t = eruns[eruns.length - 1]; if (t && t.h === e.h && Math.abs(t.pos - e.pos) < 0.01 && t.s === e.s && t.col === e.col && e.a <= t.b + 0.01) t.b = Math.max(t.b, e.b); else eruns.push({ h: e.h, pos: e.pos, a: e.a, b: e.b, s: e.s, col: e.col }); });
    eruns.forEach(function (e) {
      function seg(off, lw, cl, inset) { var a0 = e.a + (inset || 0); if (e.h) line(a0, e.pos + off, e.b, e.pos + off, lw, cl); else line(e.pos + off, a0, e.pos + off, e.b, lw, cl); }
      if (e.s === 'double') { seg(-0.667, 1.334, e.col); seg(0.667, 1.334, e.col); seg(0, 0.834, '#FFFFFF', 0.5); }          // Spire insets the white gap line by 0.5pt at its start
      else if (e.s === 'medium' || e.s === 'mediumDashed' || e.s === 'mediumDashDot') seg(0, 2.0, e.col);
      else if (e.s === 'thick') seg(0, 3.0, e.col);
      else seg(0, 0, e.col);                                    // thin / hair / dotted / dashed -> hairline (Spire: lw 0)
    });
    Object.keys(cells).forEach(function (k) {
      var c = cells[k], p = parseA1(k); if (slave[k] || colHidden[p.c] || rowHidden[p.r] || p.c > maxC || p.r < r0 || p.r >= r1) return;
      if (c.t === 'z' || (c.t === 's' && c.v === '')) return;
      var st = c.s != null ? styles[c.s] : null, b = box(p, mergeOf[k]);
      var text = cellText(c, styles, fmtNum); stat.cells++;
      var fnt = (st && st.font) || {}, size = fnt.size || 10, fpath = face('A');   // vertical metrics from the Latin font
      function face(probe) { var key = (fnt.name || 'Arial') + '|' + (fnt.bold ? 1 : 0) + (fnt.italic ? 1 : 0) + '|' + probe; return faces[key] || (faces[key] = fontRef(fonts.resolve(fnt.name || 'Arial', !!fnt.bold, !!fnt.italic, probe))); }
      function fontFor(run) { return face(run.lao ? 'ກ' : run.th ? 'ก' : 'A'); }
      function useFont(run) { doc.font(fontFor(run)).fontSize(size); if (run.th || run.lao) amPrime(doc); }
      function measure(str) { var w = 0; runsOf(str).forEach(function (r) { useFont(r); w += doc.widthOfString(r.t); }); return w; }
      doc.font(fpath).fontSize(size); var ascent = doc._font.ascender / 1000 * size, descent = -doc._font.descender / 1000 * size, lh = opts.lineHeightFactor ? size * opts.lineHeightFactor : (ascent + descent + (doc._font.lineGap || 0) / 1000 * size);
      var al = st && st.alignment || {}, h = (al.horizontal && al.horizontal !== 'general') ? al.horizontal : (c.t === 'n' ? 'right' : 'left'), v = al.vertical || 'bottom', wrap = !!al.wrapText;
      var inner = { x0: b.x0 + 2, x1: b.x1 - 2 }, w = inner.x1 - inner.x0;
      var lines = [text];
      if (c.t === 'n') {                                          // a number never wraps; one that does not fit prints as '#' fill (Excel's rule), not as its clipped tail digits (§20.6 C1)
        if (measure(text) > w + 0.001) { var hw = measure('#'); text = lines[0] = new Array(Math.max(1, Math.floor(w / hw)) + 1).join('#'); stat.overflowNumbers++; }
      } else if (wrap) { lines = []; text.split('\n').forEach(function (para) { var cur = ''; para.split(' ').forEach(function (wd) { var t = cur ? cur + ' ' + wd : wd; if (cur && measure(t) > w) { lines.push(cur); cur = wd; } else cur = t; }); lines.push(cur); }); }
      var boxH = lines.length * lh, top;
      if (v === 'top') top = b.y0; else if (v === 'center' || v === 'middle') top = b.y0 + ((b.y1 - b.y0) - boxH) / 2; else top = b.y1 - 1 - boxH;
      if (top < b.y0 && v !== 'top') top = b.y0;                                 // text taller than the row: top-aligned (measured)
      // TEXT OVERFLOW (§39): the clip is the cell's own box unless this text is wider than it and a neighbour on the row is EMPTY (no value at all)
      var clipX0 = b.x0, clipX1 = b.x1;
      if (c.t === 's' && !wrap && !mergeOf[k] && (h === 'left' || h === 'right' || h === 'center') && !/\n/.test(text)) {
        var tw0 = measure(text) + (h === 'left' && al.indent ? al.indent * 9 * 0.75 : 0);
        if (tw0 > w + 0.001) {
          var emptyAt = function (cc) { var a = colName(cc) + (p.r + 1), q = ws[a]; return !slave[a] && !mergeOf[a] && (!q || q.t === 'z' || q.v == null); };
          if (h !== 'right') { var cR = p.c + 1; while (cR <= maxC && emptyAt(cR)) cR++; clipX1 = colX[cR]; }
          if (h !== 'left') { var cL = p.c - 1; while (cL >= 0 && emptyAt(cL)) cL--; clipX0 = colX[cL + 1]; }
          var x0t = h === 'right' ? inner.x1 - tw0 : h === 'center' ? b.x0 + ((b.x1 - b.x0) - tw0) / 2 : inner.x0, x1t = x0t + tw0;
          if ((clipX1 > b.x1 + 0.001 && x1t > b.x1 + 0.001) || (clipX0 < b.x0 - 0.001 && x0t < b.x0 - 0.001)) stat.textOverflow++;
          else { clipX0 = b.x0; clipX1 = b.x1; }
        }
      }
      doc.save().rect(clipX0, b.y0, clipX1 - clipX0, b.y1 - b.y0).clip();
      var hit = false;
      lines.forEach(function (ln, i) {
        var tw = measure(ln), x = h === 'right' ? inner.x1 - tw : (h === 'center' || h === 'centerContinuous') ? b.x0 + ((b.x1 - b.x0) - tw) / 2 : inner.x0 + (al.indent ? al.indent * 9 * 0.75 : 0);
        var fc = fnt.color && argb(fnt.color); doc.fillColor(fc || '#000000');
        var ty = top + i * lh + (lh - (ascent + descent)) / 2, tx = x;
        runsOf(ln).forEach(function (r) {
          useFont(r); hit = noteMissing(doc._font && doc._font.font, r.t, hit);
          // ONE BASELINE per line (SHEET_FRONT_DOOR §38 B3): pdfkit puts a run's baseline at y + THAT font's ascender, and `ty` was worked out from the Latin font's. A Thai / Lao face has the taller
          //   ascender (Noto Sans Thai 1061 vs Liberation Sans 905 per 1000 em), so its runs rode (1061-905)*size/1000 lower than the Latin baseline - 2.2 pt at 14 pt - and in a row with no slack the clip cut
          //   the foot of the letters. Each run is lifted by the difference, so every run of the line sits on the Latin baseline the layout above assumed.
          var dy = ascent - doc._font.ascender / 1000 * size; if (Math.abs(dy) > 0.001) stat.lifted++;
          if (r.am) amDraw(doc, r.t, tx, ty + dy); else doc.text(r.t, tx, ty + dy, { lineBreak: false }); tx += doc.widthOfString(r.t);
        });
      });
      doc.restore();
    });
    }
    plan.forEach(function (pg, i) { if (i) doc.addPage({ size: [pageW, pageH(pg)], margin: 0 }); oy = rowY[pg[0]] - mg.t; drawPage(pg[0], pg[1]); });
    var maxH = Math.max.apply(null, plan.map(pageH)), mc = stat.missingCp.slice(0, 8).map(function (cp) { return 'U+' + ('0000' + cp.toString(16).toUpperCase()).slice(-4); }).join(',');
    var missingGlyphs = { count: stat.missing, distinct: stat.missingCp.length, cells: stat.missingCells, chars: stat.missingCp.slice(0, 12).map(function (cp) { return String.fromCodePoint(cp); }).join('') };
    if (typeof console !== 'undefined') console.log('§NINJA_PDF cells=' + stat.cells + ' pages=' + plan.length + ' maxPageH=' + maxH.toFixed(2) + ' fontParses=' + doc._fontCount + ' runsOnLatinBaseline=' + stat.lifted + ' overflowNumbers=' + stat.overflowNumbers + ' textOverflow=' + stat.textOverflow +
      ' missingGlyphs=' + stat.missing + ' missingDistinct=' + stat.missingCp.length + ' missingCells=' + stat.missingCells + (mc ? ' missing=' + mc : ''));
    doc.end();
    return done.then(function (buf) { return { pdf: buf, page: [pageW, pageH(plan[0])], pages: plan.length, maxPageH: maxH, range: { rows: maxR + 1, cols: maxC + 1 }, overflowNumbers: stat.overflowNumbers, textOverflow: stat.textOverflow, missingGlyphs: missingGlyphs, fontParses: doc._fontCount }; });
  }

  var API = { renderSheet: renderSheet, PROFILES: PROFILES, runsOf: runsOf, cellText: cellText, PAGE_MAX: PAGE_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else global.NinjaPdf = API;
})(typeof self !== 'undefined' ? self : this);
