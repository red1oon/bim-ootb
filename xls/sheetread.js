// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - sheetread.js: the READ side of the /xls page (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.2 R3). It never writes. A sheet is held as its ONE text plus a row index (3 numbers per row);
//   only the rows on screen are parsed (and cached), so the heap cost is the sheet text itself, not an object per cell. Shared strings are decoded on demand from their offsets.
//   Parsing helpers come from xlsx_patch.js (XP._u): one owner of "what is a cell in this XML". Host-neutral (browser + node, UMD).
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./xlsx_patch.js')); else root.SheetRead = factory(root.XlsxPatch); })(typeof self !== 'undefined' ? self : this, function (XP) {
  'use strict';
  var U = XP._u, R = {}, TAG = '(?:[^>"\']|"[^"]*"|\'[^\']*\')*';
  var BUILTIN_DATE = { 14: 1, 15: 1, 16: 1, 17: 1, 18: 1, 19: 1, 20: 1, 21: 1, 22: 1, 27: 1, 28: 1, 29: 1, 30: 1, 31: 1, 32: 1, 33: 1, 34: 1, 35: 1, 36: 1, 45: 1, 46: 1, 47: 1, 50: 1, 51: 1, 52: 1, 53: 1, 54: 1, 55: 1, 56: 1, 57: 1, 58: 1 };
  function isDateCode(code) {
    var t = String(code).replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/\[(?![hms]+\])[^\]]*\]/gi, '').replace(/[_*]./g, '');
    return /[dmyhs]/i.test(t) && !/^general$/i.test(t.trim());
  }
  // ── the book: which sheets, the epoch, the string table (offsets), which style ids are dates ──
  R.openBook = function (bytes, opt) {
    var P = U.openPackage(bytes, opt || {}), z = P.z, book = { P: P, z: z, sheets: P.sheets, date1904: P.date1904, views: Object.create(null) };
    var sstRel = P.rels.filter(function (r) { return /\/sharedStrings$/.test(r.type); })[0], sstName = sstRel ? U.resolve('xl/workbook.xml', sstRel.target) : null, sst = null, offs = null, cache = Object.create(null);
    function loadSst() {
      if (sst !== null) return; sst = ''; offs = [];
      if (!sstName || !z.by[sstName]) return;
      sst = U.bin(XP._partBytes(z, sstName)); var re = /<(?:\w+:)?si(?:\s[^>]*)?>|<(?:\w+:)?si\s*\/>/g, m; while ((m = re.exec(sst))) offs.push(m.index);
    }
    book.sstText = function (i) {
      loadSst(); if (i in cache) return cache[i]; if (i < 0 || i >= offs.length) return null;
      var a = offs[i], e = sst.indexOf('</', a), piece; var ends = /<\/(?:\w+:)?si>/g; ends.lastIndex = a; var em = ends.exec(sst); piece = sst.slice(a, em ? em.index : (i + 1 < offs.length ? offs[i + 1] : sst.length));
      var t = '', tr = /<(?:\w+:)?t\b[^>]*>([\s\S]*?)<\/(?:\w+:)?t>/g, mm; if (/^<(?:\w+:)?si\s*\/>$/.test(piece)) piece = '';
      var rp = piece.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, '');   // phonetic runs are not the text
      while ((mm = tr.exec(rp))) t += U.unesc(U.binutf8(mm[1])); return (cache[i] = t);
    };
    book.sstCount = function () { loadSst(); return offs.length; };
    var dateXf = null;
    function loadStyles() {
      dateXf = [];
      var rel = P.rels.filter(function (r) { return /\/styles$/.test(r.type); })[0], name = rel ? U.resolve('xl/workbook.xml', rel.target) : null; if (!name || !z.by[name]) return;
      var s = U.bin(XP._partBytes(z, name)), fm = Object.create(null), m, re = /<(?:\w+:)?numFmt\b[^>]*>/g;
      while ((m = re.exec(s))) { var a = U.attrs(m[0]); if (a.numFmtId !== undefined) fm[a.numFmtId] = U.unesc(a.formatCode || ''); }
      var cx = /<(?:\w+:)?cellXfs\b[^>]*>([\s\S]*?)<\/(?:\w+:)?cellXfs>/.exec(s); if (!cx) return;
      var xre = /<(?:\w+:)?xf\b[^>]*>/g; while ((m = xre.exec(cx[1]))) { var id = U.attrs(m[0]).numFmtId; dateXf.push(id !== undefined && (fm[id] !== undefined ? isDateCode(fm[id]) : !!BUILTIN_DATE[id])); }
    }
    book.isDate = function (sIdx) { if (dateXf === null) loadStyles(); return sIdx !== null && sIdx !== undefined && !!dateXf[sIdx]; };
    book.view = function (i) { return book.views[i] || (book.views[i] = new View(book, i)); };
    return book;
  };

  // ── one worksheet ──
  function View(book, i) {
    var sh = book.sheets[i], z = book.z; this.book = book; this.index = i; this.name = sh.name; this.part = sh.part; this.kind = sh.kind;
    if (sh.kind !== 'worksheet' || !sh.part || !z.by[sh.part]) { this.ok = false; return; }
    var s = this.text = U.bin(XP._partBytes(z, sh.part)), p = (/<(\w+:)?worksheet\b/.exec(s) || [])[1] || '';
    this.p = p; this.ok = true; this.rowNum = []; this.rowStart = []; this.rowEnd = []; this.cache = new Map(); this.masters = null;
    var sd = new RegExp('<' + p + 'sheetData\\b' + TAG + '>').exec(s); this.sdOpen = sd ? sd.index + sd[0].length : -1; this.sdSelf = !!sd && /\/>$/.test(sd[0]);
    var close = sd && !this.sdSelf ? s.indexOf('</' + p + 'sheetData>', this.sdOpen) : -1;
    var rowRe = new RegExp('<' + p + 'row\\b(' + TAG + ')>', 'g'), m, prev = 0, ct = '</' + p + 'row>';
    if (sd && !this.sdSelf && close >= 0) {
      rowRe.lastIndex = this.sdOpen;
      while ((m = rowRe.exec(s)) && m.index < close) {
        var ra = /\br="(\d+)"/.exec(m[1]), num = ra ? Number(ra[1]) : prev + 1; prev = num; var self = /\/$/.test(m[1]), end = self ? m.index + m[0].length : s.indexOf(ct, m.index + m[0].length);
        if (end < 0) break; this.rowNum.push(num); this.rowStart.push(m.index + m[0].length); this.rowEnd.push(self ? m.index + m[0].length : end); rowRe.lastIndex = self ? end : end + ct.length;
      }
    }
    var dm = new RegExp('<' + p + 'dimension\\b' + TAG + '>').exec(s), dr = dm ? U.parseRange(U.attrs(dm[0]).ref) : null;
    this.dim = dr ? { r1: dr.r1, c1: dr.c1, r2: dr.r2, c2: dr.c2 } : null;
    this.maxRow = this.rowNum.length ? this.rowNum[this.rowNum.length - 1] : 0;
    this.protectedSheet = new RegExp('<' + p + 'sheetProtection\\b[^>]*\\bsheet="(?:1|true)"').test(s);
  }
  View.prototype.bounds = function () {   // { rows, cols } to lay the grid out: the declared dimension, widened by what the rows hold (a missing or wrong <dimension> never hides a cell)
    if (this._b) return this._b; var rows = Math.max(this.maxRow, this.dim ? this.dim.r2 : 0), cols = this.dim ? this.dim.c2 : 0;
    if (!this.dim || true) { var re = /<(?:\w+:)?c\b[^>]*\br="([A-Z]+)\d+"/g, m, mx = cols; if (this.text.length < 8 * 1048576) { while ((m = re.exec(this.text))) { var c = U.colNum(m[1]); if (c > mx) mx = c; } cols = mx; } }
    return (this._b = { rows: Math.max(rows, 1), cols: Math.max(cols, 1) });
  };
  View.prototype._rowIdx = function (n) { var a = this.rowNum, lo = 0, hi = a.length - 1; while (lo <= hi) { var mid = (lo + hi) >> 1; if (a[mid] === n) return mid; if (a[mid] < n) lo = mid + 1; else hi = mid - 1; } return -(lo + 1); };
  View.prototype._sharedMasters = function () {
    if (this.masters) return this.masters; var m = this.masters = Object.create(null), p = this.p, s = this.text;
    var fre = new RegExp('<' + p + 'f\\b(' + TAG + ')>([^<]*)</' + p + 'f>', 'g'), f;
    while ((f = fre.exec(s))) { var fa = U.attrs('<f ' + f[1]); if (fa.t === 'shared' && fa.ref !== undefined && fa.si !== undefined) { var cs = s.lastIndexOf('<' + p + 'c', f.index), ca = U.attrs(s.slice(cs, s.indexOf('>', cs) + 1)), at = ca.r ? U.parseAddr(ca.r) : null; if (at) m[fa.si] = { r: at.r, c: at.c, text: U.unesc(U.binutf8(f[2])) }; } }
    return m;
  };
  View.prototype._parseCell = function (tag, inner, prevCol, rowN) {
    var a = U.attrs(tag), p = this.p, col, m;
    if (a.r) { var ad = U.parseAddr(a.r); col = ad ? ad.c : prevCol + 1; } else col = prevCol + 1;
    var cell = { r: rowN, c: col, t: a.t || 'n', s: a.s === undefined ? null : Number(a.s), v: null, f: null, fx: null, text: null, flags: 0 };
    if (inner) {
      var fm = new RegExp('<' + p + 'f\\b(' + TAG + ')(?:/>|>([\\s\\S]*?)</' + p + 'f>)').exec(inner);
      if (fm) {
        var fa = U.attrs('<f ' + fm[1]), ft = fm[2] !== undefined ? U.unesc(U.binutf8(fm[2])) : '';
        if (fa.t === 'shared') { var ms = this._sharedMasters()[fa.si]; if (fa.ref !== undefined && fm[2] !== undefined) { cell.f = ft; cell.fx = { shared: fa.si, master: true }; } else if (ms) { cell.f = ms.text; cell.fx = { shared: fa.si, dr: rowN - ms.r, dc: col - ms.c }; } else { cell.f = ''; cell.fx = { shared: fa.si, orphan: true }; } }
        else if (fa.t === 'array') { cell.f = ft; cell.fx = { array: true }; } else if (fa.t === 'dataTable') { cell.f = ft; cell.fx = { dataTable: true }; } else cell.f = ft;
      }
      var vm = new RegExp('<' + p + 'v>([\\s\\S]*?)</' + p + 'v>|<' + p + 'v\\s*/>').exec(inner), raw = vm ? (vm[1] !== undefined ? vm[1] : '') : null;
      if (a.t === 'inlineStr') { var tt = '', tr = /<(?:\w+:)?t\b[^>]*>([\s\S]*?)<\/(?:\w+:)?t>/g, mm, isx = inner.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, ''); while ((mm = tr.exec(isx))) tt += U.unesc(U.binutf8(mm[1])); cell.v = tt; cell.t = 'str'; }
      else if (raw !== null) {
        var rv = U.unesc(U.binutf8(raw));
        if (a.t === 's') { var st = this.book.sstText(Number(rv)); cell.v = st === null ? '' : st; cell.t = 'str'; cell.sst = Number(rv); }
        else if (a.t === 'str' || a.t === 'd') { cell.v = rv; cell.t = 'str'; }
        else if (a.t === 'b') { cell.v = rv === '1' || rv === 'true'; cell.t = 'b'; }
        else if (a.t === 'e') { cell.v = rv; cell.t = 'e'; }
        else { var nv = rv === '' ? null : Number(rv); cell.v = nv !== null && isFinite(nv) ? nv : null; cell.t = 'n'; }
      }
    }
    if (a.cm !== undefined || a.vm !== undefined) cell.flags |= 1;
    return cell;
  };
  View.prototype.row = function (n) {   // the parsed cells of row n (sorted by column), cached
    var hit = this.cache.get(n); if (hit) return hit; var k = this._rowIdx(n), out = [];
    if (k >= 0) {
      var s = this.text, a = this.rowStart[k], e = this.rowEnd[k], p = this.p, re = new RegExp('<' + p + 'c\\b(' + TAG + ')>', 'g'), m, prev = 0, ct = '</' + p + 'c>';
      var seg = s.slice(a, e); re.lastIndex = 0;
      while ((m = re.exec(seg))) {
        var self = /\/$/.test(m[1]), ce = self ? re.lastIndex : seg.indexOf(ct, re.lastIndex); if (ce < 0) break;
        var c = this._parseCell('<c ' + m[1], self ? '' : seg.slice(re.lastIndex, ce), prev, n); prev = c.c; out.push(c); re.lastIndex = self ? ce : ce + ct.length;
      }
    }
    this.cache.set(n, out); if (this.cache.size > 3000) this.cache.delete(this.cache.keys().next().value);
    return out;
  };
  View.prototype.cell = function (r, c) { var row = this.row(r); for (var i = 0; i < row.length; i++) if (row[i].c === c) return row[i]; return null; };
  View.prototype.each = function (r1, c1, r2, c2, fn) {   // the non-empty cells of a range, in row order (only rows that exist are visited)
    var a = this.rowNum, lo = this._rowIdx(r1); if (lo < 0) lo = -lo - 1;
    for (var k = lo; k < a.length && a[k] <= r2; k++) { var cells = this.row(a[k]); for (var j = 0; j < cells.length; j++) { var x = cells[j]; if (x.c >= c1 && x.c <= c2 && (x.v !== null || x.f !== null)) fn(x, a[k], x.c); } }
  };
  // every formula cell: { r, c, f (text, shared formulas resolved to the master's text), dr, dc (the shift to apply to relative refs), fx, v, t }
  View.prototype.formulas = function (fn) {
    var s = this.text, p = this.p, i = 0, key = '<' + p + 'f', n = 0;
    while ((i = s.indexOf(key, i)) >= 0) {
      var nc = s.charCodeAt(i + key.length); if (!(nc === 32 || nc === 62 || nc === 47 || nc === 10 || nc === 13 || nc === 9)) { i += key.length; continue; }
      var cs = s.lastIndexOf('<' + p + 'c ', i), cs2 = s.lastIndexOf('<' + p + 'c>', i); if (cs2 > cs) cs = cs2; if (cs < 0) { i += key.length; continue; }
      var tagEnd = s.indexOf('>', cs), ce = s.indexOf('</' + p + 'c>', i), tag = s.slice(cs, tagEnd + 1), ra = /\br="([A-Z]+)(\d+)"/.exec(tag), rowN, col;
      if (ce < 0) { i += key.length; continue; }
      if (ra) { rowN = Number(ra[2]); col = U.colNum(ra[1]); } else { i = ce; continue; }
      var cell = this._parseCell(tag.replace(/\/?>$/, '>'), s.slice(tagEnd + 1, ce), col - 1, rowN); cell.c = col;
      if (cell.f !== null) { n++; fn(cell); }
      i = ce;
    }
    return n;
  };
  R.isDateCode = isDateCode;
  // ── display of a stored value (a simple, honest display: numbers as stored, dates as ISO days, no other number format) ──
  function iso(serial, d1904) {
    var days = Math.floor(serial + 1e-9), frac = serial - days, base, ms;
    if (d1904) base = Date.UTC(1904, 0, 1); else if (days < 60) base = Date.UTC(1899, 11, 31); else if (days === 60) return '1900-02-29'; else base = Date.UTC(1899, 11, 30);
    ms = base + days * 86400000; var d = new Date(ms), y = d.getUTCFullYear(), mo = d.getUTCMonth() + 1, da = d.getUTCDate();
    var date = ('000' + y).slice(-4) + '-' + ('0' + mo).slice(-2) + '-' + ('0' + da).slice(-2);
    if (frac > 1e-9) { var sec = Math.round(frac * 86400), h = Math.floor(sec / 3600), mi = Math.floor((sec % 3600) / 60); return (days === 0 ? '' : date + ' ') + ('0' + h).slice(-2) + ':' + ('0' + mi).slice(-2); }
    return date;
  }
  R.display = function (book, cell) {
    if (!cell || cell.v === null) return cell && cell.f !== null ? '' : '';
    if (cell.t === 'b') return cell.v ? 'TRUE' : 'FALSE'; if (cell.t === 'e' || cell.t === 'str') return String(cell.v);
    var n = cell.v; if (book.isDate(cell.s) && n >= 0 && n < 2958466) return iso(n, book.date1904);
    return String(+n.toPrecision(15));
  };
  R.isoDate = iso;
  return R;
});
