// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - xlsx_patch.js: the IN-PLACE engine of the planned /xls page (bim-compiler prompts/XLS_LOCAL_EDITOR.md, PHASE 0: engine + witness, no page).
// Spec first (§X1 the in-place rule, §X5 the light-tier contract). READ THE LOG after every run (the `§XLP-*` lines); the exit code is not evidence.
// WHAT: edit cells of an .xlsx WHERE THEY STAND. Only the edited <c> elements of the sheet part change; every other zip entry is copied as its ORIGINAL RAW BYTES
//   (local header + compressed data), so styles, charts, pivots, conditional formats, validations, x14 extensions are untouched by construction. The minimum other parts that
//   MUST change are named in `changed`: sharedStrings.xml (only when a string is stored shared), workbook.xml calcPr (recalc on load), and - when a formula is written or removed -
//   xl/calcChain.xml is DROPPED together with its [Content_Types].xml Override and workbook.xml.rels Relationship (Excel rebuilds it).
// WHAT IT IS NOT: a spreadsheet. It does not evaluate formulas (the caller hands in the cached value), does not shift references (no row/column insert or delete),
//   does not author formatting, charts, pivots or macros. Anything outside the light tier is REFUSED with one plain sentence + a hand-off (REFUSALS below); the file is returned unchanged.
// Host-neutral (node `zlib` here; a browser host injects inflateRaw/deflateRaw with XlsxPatch.setZlib). Works on Buffer/Uint8Array. Prior art: see §X0b (sheetpatch, xlsxedit, omnidoc ...).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(typeof require === 'function' ? require('zlib') : null, root);
  else root.XlsxPatch = factory(null, root);
})(typeof self !== 'undefined' ? self : this, function (zlibIn, root) {
  'use strict';
  // node: the real Buffer and zlib. A browser: xhost.js (loaded first) supplies a Buffer-shaped Uint8Array and a synchronous inflate/deflate (same engine, same bytes).
  var Buf = typeof Buffer !== 'undefined' ? Buffer : (root.XHost && root.XHost.Buffer);
  var zlib = zlibIn || (root.XHost && root.XHost.zlib) || null, XP = {}, J = JSON.stringify;
  if (!Buf) throw new Error('xlsx_patch: no Buffer (load xhost.js first in a browser)');
  XP.setZlib = function (z) { zlib = z; };
  XP.log = function (s) { console.log(s); };
  XP.onStage = null;   // optional probe(stageName): the perf witness samples memory at the stage boundaries
  function stage(n) { if (XP.onStage) XP.onStage(n); }
  // light-tier bounds (§X5): above these the engine REFUSES with a hand-off instead of trying. Measured in witness case XL13; the page never designs for more.
  XP.LIMITS = { zipBytes: 32 * 1048576, sheetBytes: 32 * 1048576 };

  // ── refusals: reason -> one plain sentence + hand-off (owner charter 2026-12-02: a refusal is a designed outcome) ──
  var FULL = 'open it in a full spreadsheet app';
  var REFUSALS = {
    'not-a-zip': ['this file is not an .xlsx package (not a zip)', 'open it with the app that made it'],
    'not-an-xlsx': ['this zip is not an Excel workbook (no xl/workbook.xml)', 'open it with the app that made it'],
    'password-encrypted': ['this workbook is password-protected (encrypted); its cells cannot be read without the password', 'open it in a full spreadsheet app, remove the password, then bring it back'],
    'legacy-xls-binary': ['this is an old binary .xls file, not an .xlsx', 'save it as .xlsx in a full spreadsheet app first'],
    'xlsb-binary': ['this is a binary .xlsb workbook, not an .xlsx', 'save it as .xlsx in a full spreadsheet app first'],
    'macro-enabled': ['this workbook carries macros (.xlsm); editing it is outside the light tier', FULL],
    'xml-sig-parts': ['this package carries signed parts (_xmlsignatures); any edit would invalidate them', FULL],
    'zip64': ['this zip uses ZIP64 or several disks (a very large package)', FULL],
    'zip-encrypted-entry': ['this zip has encrypted entries', FULL],
    'zip-method': ['this zip uses a compression method other than stored/deflate', FULL],
    'too-large': ['this workbook is beyond the light tier size bound', FULL],
    'not-a-worksheet': ['this sheet is a chart sheet, dialog or macro sheet, not a worksheet', FULL],
    'no-such-sheet': ['this workbook has no sheet by that name or number', 'pick a sheet that exists'],
    'bad-address': ['that is not a valid cell address', 'type a cell like B7'],
    'bad-value': ['that value cannot be stored (not a finite number, or a character XML cannot hold)', 'enter a plain number or text'],
    'bad-date': ['that date is not a valid day on or after 1900-03-01', 'enter a day as YYYY-MM-DD'],
    'sheet-protected': ['this sheet is protected', 'unprotect it in a full spreadsheet app'],
    'array-formula-cell': ['this cell is part of an array formula', 'edit the whole array in a full spreadsheet app'],
    'shared-formula-master': ['this cell holds a formula that other cells share; changing it would orphan them', 'edit it in a full spreadsheet app, which re-spreads the formula'],
    'data-table-cell': ['this cell is part of a what-if data table', FULL],
    'merged-hidden-cell': ['this cell is covered by a merged range; only the top-left cell holds the value', 'edit the top-left cell of the merge'],
    'table-header-cell': ['this cell is a header of an Excel table; renaming it must also rename the table column', 'edit it in a full spreadsheet app'],
    'pivot-output-cell': ['this cell is inside a pivot table; it is computed, not typed', 'change the pivot or its source in a full spreadsheet app'],
    'cell-metadata': ['this cell carries dynamic-array or value metadata (cm/vm) that an in-place edit cannot keep consistent', FULL],
    'sheet-full': ['this sheet has no room for a new last row (it already reaches the last rows Excel allows)', FULL],
    'sheet-xml-odd': ['the sheet XML is laid out in a way this light editor does not handle', FULL],
    'sst-odd': ['the shared strings part is laid out in a way this light editor does not handle', FULL]
  };
  function refuse(reason, detail, bytes) {
    var r = REFUSALS[reason] || [reason, FULL];
    var out = { ok: false, reason: reason, say: r[0] + (detail ? ' (' + detail + ')' : '') + '.', handoff: r[1], bytes: bytes || null };
    XP.log('§XLP-REFUSED reason=' + reason + ' say="' + out.say + '" handoff="' + out.handoff + '"');
    return out;
  }
  function Refusal(reason, detail) { this.reason = reason; this.detail = detail || ''; }
  XP.REFUSALS = REFUSALS; XP.refuse = refuse;

  // ── bytes helpers ──
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return ((b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0); }
  function w16(b, o, v) { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; }
  function w32(b, o, v) { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; b[o + 2] = (v >>> 16) & 255; b[o + 3] = (v >>> 24) & 255; }
  var CRC = null;
  function crc32(buf) {
    if (!CRC) { CRC = new Int32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); CRC[n] = c; } }
    var x = -1; for (var i = 0; i < buf.length; i++) x = CRC[(x ^ buf[i]) & 255] ^ (x >>> 8); return (x ^ -1) >>> 0;
  }
  XP.crc32 = crc32;
  function B(x) { return Buf.isBuffer(x) ? x : Buf.from(x.buffer, x.byteOffset, x.length); }
  function bin(buf) { return B(buf).toString('latin1'); }          // bytes <-> 1 char each: markers are ASCII, round trip is exact for any bytes
  function unbin(s) { return Buf.from(s, 'latin1'); }
  function utf8bin(s) { return Buf.from(s, 'utf8').toString('latin1'); }
  function binutf8(s) { return Buf.from(s, 'latin1').toString('utf8'); }

  // ── the zip: a model that keeps every ORIGINAL byte (prefix, each entry's whole segment incl. descriptor/gap, central records, EOCD) ──
  function readZip(input) {
    var buf = B(input), n = buf.length;
    if (n >= 8 && buf[0] === 0xD0 && buf[1] === 0xCF && buf[2] === 0x11 && buf[3] === 0xE0) {
      var enc = Buf.from('EncryptedPackage', 'utf16le');
      throw new Refusal(buf.indexOf(enc) >= 0 ? 'password-encrypted' : 'legacy-xls-binary');
    }
    var e = -1; for (var i = n - 22; i >= Math.max(0, n - 22 - 65535); i--) if (u32(buf, i) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Refusal('not-a-zip');
    var disk = u16(buf, e + 4), cdDisk = u16(buf, e + 6), count = u16(buf, e + 10), cdSize = u32(buf, e + 12), cdOff = u32(buf, e + 16);
    if (disk || cdDisk || count === 0xFFFF || cdOff === 0xFFFFFFFF || cdSize === 0xFFFFFFFF || (e >= 20 && u32(buf, e - 20) === 0x07064b50)) throw new Refusal('zip64');
    if (cdOff + cdSize > e) throw new Refusal('not-a-zip', 'central directory out of range');
    var ents = [], p = cdOff;
    for (var k = 0; k < count; k++) {
      if (p + 46 > n || u32(buf, p) !== 0x02014b50) throw new Refusal('not-a-zip', 'bad central record');
      var nl = u16(buf, p + 28), el = u16(buf, p + 30), cl = u16(buf, p + 32);
      var en = { name: buf.toString('utf8', p + 46, p + 46 + nl), flags: u16(buf, p + 8), method: u16(buf, p + 10), crc: u32(buf, p + 16), csize: u32(buf, p + 20), usize: u32(buf, p + 24), lho: u32(buf, p + 42), cen: p, cenLen: 46 + nl + el + cl, idx: k };
      if (en.csize === 0xFFFFFFFF || en.usize === 0xFFFFFFFF || en.lho === 0xFFFFFFFF) throw new Refusal('zip64');
      if (en.flags & 1) throw new Refusal('zip-encrypted-entry');
      if (en.method !== 0 && en.method !== 8) throw new Refusal('zip-method', 'method ' + en.method);
      ents.push(en); p += en.cenLen;
    }
    var order = ents.slice().sort(function (a, b) { return a.lho - b.lho; });
    for (var q = 0; q < order.length; q++) { order[q].segEnd = q + 1 < order.length ? order[q + 1].lho : cdOff; if (order[q].segEnd < order[q].lho + 30) throw new Refusal('not-a-zip', 'overlapping entries'); }
    var by = Object.create(null); ents.forEach(function (x) { by[x.name] = x; });
    return { buf: buf, ents: ents, order: order, by: by, prefixEnd: order.length ? order[0].lho : cdOff, cdOff: cdOff, cdSize: cdSize, cdEnd: cdOff + cdSize, eocd: e };
  }
  function partBytes(z, name) {
    var en = z.by[name]; if (!en) return null;
    var b = z.buf, nl = u16(b, en.lho + 26), el = u16(b, en.lho + 28), s = en.lho + 30 + nl + el, raw = b.subarray(s, s + en.csize);
    if (en.method === 0) return Buf.from(raw);
    if (!zlib) throw new Error('xlsx_patch: no zlib (call XlsxPatch.setZlib)');
    return zlib.inflateRawSync(raw);
  }
  XP._readZip = readZip; XP._partBytes = partBytes;
  function segOf(z, en) { return z.buf.subarray(en.lho, en.segEnd); }

  // changes: name -> Buffer (new content) | null (delete). Returns { bytes, undo }.
  function writeZip(z, changes, adds) {
    /*MUT-DROP*/
    var out = [], pos = 0, newLho = Object.create(null), undo = { segs: Object.create(null), cen: Object.create(null), orderNames: z.order.map(function (x) { return x.name; }), cenNames: z.ents.map(function (x) { return x.name; }), added: [] };
    function push(b) { out.push(b); pos += b.length; }
    push(z.buf.subarray(0, z.prefixEnd));
    var patched = Object.create(null);
    z.order.forEach(function (en) {
      if (!(en.name in changes)) { newLho[en.name] = pos; push(segOf(z, en)); return; }
      undo.segs[en.name] = Buf.from(segOf(z, en)); undo.cen[en.name] = Buf.from(z.buf.subarray(en.cen, en.cen + en.cenLen));
      var data = changes[en.name]; if (data === null) return;                       // deleted entry: no segment, no central record
      var raw = data, method = 0;
      if (data.length) { var d = zlib.deflateRawSync(data, { level: 6 }); if (d.length < data.length) { raw = d; method = 8; } }
      var nameB = Buf.from(en.name, 'utf8'), h = Buf.alloc(30);
      w32(h, 0, 0x04034b50); w16(h, 4, 20); w16(h, 6, en.flags & ~8); w16(h, 8, method); w16(h, 10, u16(z.buf, en.cen + 12)); w16(h, 12, u16(z.buf, en.cen + 14));
      w32(h, 14, crc32(data)); w32(h, 18, raw.length); w32(h, 22, data.length); w16(h, 26, nameB.length); w16(h, 28, 0);
      newLho[en.name] = pos; push(h); push(nameB); push(raw);
      patched[en.name] = { flags: en.flags & ~8, method: method, crc: crc32(data), csize: raw.length, usize: data.length };
    });
    var addNames = Object.keys(adds || {}), addRecs = [];   // NEW entries (the hidden history sheet's first creation): stored after the last original segment, deflated, fixed 1980-01-01 time
    addNames.forEach(function (name) {
      var data = adds[name], raw = data, method = 0; if (data.length) { var d = zlib.deflateRawSync(data, { level: 6 }); if (d.length < data.length) { raw = d; method = 8; } }
      var nameB = Buf.from(name, 'utf8'), h = Buf.alloc(30), c = crc32(data);
      w32(h, 0, 0x04034b50); w16(h, 4, 20); w16(h, 6, 0); w16(h, 8, method); w16(h, 10, 0); w16(h, 12, 0x21); w32(h, 14, c); w32(h, 18, raw.length); w32(h, 22, data.length); w16(h, 26, nameB.length); w16(h, 28, 0);
      var lho = pos; push(h); push(nameB); push(raw);
      var rec = Buf.alloc(46 + nameB.length); w32(rec, 0, 0x02014b50); w16(rec, 4, 20); w16(rec, 6, 20); w16(rec, 8, 0); w16(rec, 10, method); w16(rec, 12, 0); w16(rec, 14, 0x21); w32(rec, 16, c); w32(rec, 20, raw.length); w32(rec, 24, data.length); w16(rec, 28, nameB.length); w32(rec, 42, lho); nameB.copy ? nameB.copy(rec, 46) : rec.set(nameB, 46);
      addRecs.push(rec); undo.added.push(name);
    });
    var cdStart = pos, kept = 0;
    z.ents.forEach(function (en) {
      if (changes[en.name] === null) return;
      var rec = Buf.from(z.buf.subarray(en.cen, en.cen + en.cenLen));
      w32(rec, 42, newLho[en.name]);
      var pt = patched[en.name]; if (pt) { w16(rec, 8, pt.flags); w16(rec, 10, pt.method); w32(rec, 16, pt.crc); w32(rec, 20, pt.csize); w32(rec, 24, pt.usize); }
      push(rec); kept++;
    });
    addRecs.forEach(function (rec) { push(rec); kept++; });
    var cdSize = pos - cdStart;
    push(z.buf.subarray(z.cdEnd, z.eocd));                                              // anything between the central directory and the end record, kept
    var eo = Buf.from(z.buf.subarray(z.eocd)); w16(eo, 8, kept); w16(eo, 10, kept); w32(eo, 12, cdSize); w32(eo, 16, cdStart); push(eo);
    return { bytes: Buf.concat(out), undo: undo };
  }
  // unpatch(editedBytes, undo): the original file, byte for byte (the undo record holds the ORIGINAL raw segments of the changed entries, not the whole file)
  XP.unpatch = function (edited, undo) {
    var z = readZip(edited), out = [], pos = 0, newLho = Object.create(null);
    function push(b) { out.push(b); pos += b.length; }
    push(z.buf.subarray(0, z.prefixEnd));
    var edByName = z.by, orig = undo.orderNames;
    orig.forEach(function (name) {
      newLho[name] = pos;
      if (undo.segs[name]) push(undo.segs[name]); else { var en = edByName[name]; push(segOf(z, en)); }
    });
    var cdStart = pos;
    undo.cenNames.forEach(function (name) {
      var rec = undo.cen[name] ? Buf.from(undo.cen[name]) : Buf.from(z.buf.subarray(edByName[name].cen, edByName[name].cen + edByName[name].cenLen));
      w32(rec, 42, newLho[name]); push(rec);
    });
    var cdSize = pos - cdStart; push(z.buf.subarray(z.cdEnd, z.eocd));
    var eo = Buf.from(z.buf.subarray(z.eocd)); w16(eo, 8, undo.cenNames.length); w16(eo, 10, undo.cenNames.length); w32(eo, 12, cdSize); w32(eo, 16, cdStart); push(eo);
    return Buf.concat(out);
  };

  // ── xml small helpers (on binary strings) ──
  function attrs(tag) { var o = Object.create(null), re = /([\w:.\-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, m; tag = tag.replace(/^<[\w:.\-]+/, ''); while ((m = re.exec(tag))) o[m[1]] = m[2] !== undefined ? m[2] : m[3]; return o; }
  function unesc(s) { return s.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|lt|gt|amp|quot|apos);/g, function (_, e) { if (e === 'lt') return '<'; if (e === 'gt') return '>'; if (e === 'amp') return '&'; if (e === 'quot') return '"'; if (e === 'apos') return "'"; return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)); }); }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escAttr(s) { return esc(s).replace(/"/g, '&quot;'); }
  var TAG = '(?:[^>"\']|"[^"]*"|\'[^\']*\')*';
  function colNum(L) { var n = 0; for (var i = 0; i < L.length; i++) n = n * 26 + (L.charCodeAt(i) & 31); return n; }
  function colLetters(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; }
  function parseAddr(a) { var m = /^\$?([A-Za-z]{1,3})\$?([0-9]{1,7})$/.exec(String(a)); if (!m) return null; var c = colNum(m[1].toUpperCase()), r = Number(m[2]); if (c < 1 || c > 16384 || r < 1 || r > 1048576) return null; return { c: c, r: r }; }
  function parseRange(ref) { var p = String(ref).split(':'), a = parseAddr(p[0]), b = parseAddr(p[1] || p[0]); return a && b ? { c1: Math.min(a.c, b.c), r1: Math.min(a.r, b.r), c2: Math.max(a.c, b.c), r2: Math.max(a.r, b.r) } : null; }
  function inR(R, c, r) { return c >= R.c1 && c <= R.c2 && r >= R.r1 && r <= R.r2; }
  XP.parseAddr = parseAddr; XP.colLetters = colLetters;

  // ── the package: sheets and where parts live ──
  function relsOf(z, relsName) {
    var b = partBytes(z, relsName), out = []; if (!b) return out;
    var s = bin(b), re = /<(?:\w+:)?Relationship\b[^>]*>/g, m; while ((m = re.exec(s))) { var a = attrs(m[0]); out.push({ id: a.Id, type: a.Type || '', target: a.Target, mode: a.TargetMode, tag: m[0] }); }
    return out;
  }
  function resolve(base, target) {   // base = the part name the rels belong to; returns a zip entry name
    if (target[0] === '/') return target.slice(1);
    var parts = base.split('/'); parts.pop(); target.split('/').forEach(function (t) { if (t === '..') parts.pop(); else if (t !== '.') parts.push(t); }); return parts.join('/');
  }
  function openPackage(input, opt) {
    opt = opt || {};
    var z = readZip(input);
    if (z.buf.length > XP.LIMITS.zipBytes) throw new Refusal('too-large', 'zip ' + z.buf.length + ' bytes');
    if (!z.by['xl/workbook.xml']) { if (z.by['xl/workbook.bin']) throw new Refusal('xlsb-binary'); throw new Refusal('not-an-xlsx'); }
    if (z.by['xl/workbook.bin']) throw new Refusal('xlsb-binary');
    var sigs = z.ents.some(function (e) { return /^_xmlsignatures\//.test(e.name); }); if (sigs) throw new Refusal('xml-sig-parts');
    var ct = partBytes(z, '[Content_Types].xml'), cts = ct ? bin(ct) : '';
    if (!opt.allowMacros && (z.by['xl/vbaProject.bin'] || /macroEnabled/.test(cts))) throw new Refusal('macro-enabled');
    var wb = bin(partBytes(z, 'xl/workbook.xml')), rels = relsOf(z, 'xl/_rels/workbook.xml.rels'), byId = Object.create(null); rels.forEach(function (r) { byId[r.id] = r; });
    var sheets = [], re = /<(?:\w+:)?sheet\b[^>]*>/g, m;
    while ((m = re.exec(wb))) { var a = attrs(m[0]), rid = a['r:id'] || Object.keys(a).filter(function (k) { return /:id$/.test(k); }).map(function (k) { return a[k]; })[0], rel = byId[rid]; sheets.push({ name: unesc(binutf8(a.name)), state: a.state || 'visible', rid: rid, part: rel ? resolve('xl/workbook.xml', rel.target) : null, kind: rel ? rel.type.replace(/^.*\//, '') : '?' }); }
    var d1904 = /<(?:\w+:)?workbookPr\b[^>]*\bdate1904\s*=\s*"(?:1|true)"/.test(wb);
    return { z: z, wb: wb, rels: rels, sheets: sheets, date1904: d1904, cts: cts };
  }
  XP.sheets = function (bytes, opt) { try { var P = openPackage(bytes, opt); return { ok: true, sheets: P.sheets.map(function (s) { return { name: s.name, part: s.part, kind: s.kind, state: s.state }; }), date1904: P.date1904 }; } catch (e) { if (e instanceof Refusal) return refuse(e.reason, e.detail); throw e; } };

  // ── sheet context: the structure facts an edit must respect ──
  function sheetCtx(P, sheet, s) {
    var ctx = { prefix: '', merges: [], arrays: [], sharedMasters: [], tableHeaders: [], pivots: [], protected: false, colStyle: [] };
    var root = /<(\w+:)?worksheet\b/.exec(s); ctx.prefix = root && root[1] ? root[1] : '';
    var p = ctx.prefix, m, re;
    var sp = new RegExp('<' + p + 'sheetProtection\\b' + TAG + '>').exec(s); if (sp) { var sa = attrs(sp[0]); ctx.protected = sa.sheet === '1' || sa.sheet === 'true'; }
    re = new RegExp('<' + p + 'mergeCell\\b' + TAG + '>', 'g'); while ((m = re.exec(s))) { var R = parseRange(attrs(m[0]).ref); if (R) ctx.merges.push(R); }
    re = new RegExp('<' + p + 'col\\b' + TAG + '>', 'g'); while ((m = re.exec(s))) { var ca = attrs(m[0]); if (ca.style !== undefined) ctx.colStyle.push({ min: Number(ca.min), max: Number(ca.max), style: ca.style }); }
    // formulas that span cells: <f t="array" ref=..>, <f t="shared" ref=.. si=..> (master), t="dataTable"
    re = new RegExp('<' + p + 'f\\b' + TAG + '>', 'g'); var hasF = false;
    while ((m = re.exec(s))) { hasF = true; var fa = attrs(m[0]); if (fa.t === 'array' && fa.ref) { var AR = parseRange(fa.ref); if (AR) ctx.arrays.push(AR); } else if (fa.t === 'dataTable' && fa.ref) { var DR = parseRange(fa.ref); if (DR) ctx.arrays.push(Object.assign(DR, { dataTable: true })); } }
    ctx.hasFormula = hasF;
    var relName = sheet.part.replace(/([^/]+)$/, '_rels/$1.rels');
    relsOf(P.z, relName).forEach(function (r) {
      var tp = r.mode === 'External' ? null : resolve(sheet.part, r.target), tb;
      if (/\/table$/.test(r.type) && tp && (tb = partBytes(P.z, tp))) { var t = bin(tb), tm = /<(?:\w+:)?table\b[^>]*>/.exec(t); if (tm) { var ta = attrs(tm[0]), TR = parseRange(ta.ref); var hdr = ta.headerRowCount === undefined ? 1 : Number(ta.headerRowCount); if (TR && hdr > 0) ctx.tableHeaders.push({ c1: TR.c1, c2: TR.c2, r1: TR.r1, r2: TR.r1 + hdr - 1 }); } }
      if (/\/pivotTable$/.test(r.type) && tp && (tb = partBytes(P.z, tp))) { var pt = bin(tb), pm = /<(?:\w+:)?location\b[^>]*>/.exec(pt); if (pm) { var PR = parseRange(attrs(pm[0]).ref); if (PR) ctx.pivots.push(PR); } }
    });
    return ctx;
  }

  // ── locate a row and a cell in the sheet text ──
  function sheetDataBounds(s, p) {
    var o = new RegExp('<' + p + 'sheetData\\b' + TAG + '>').exec(s); if (!o) return null;
    var self = /\/>$/.test(o[0]); var close = self ? o.index + o[0].length : s.indexOf('</' + p + 'sheetData>', o.index);
    if (close < 0) return null; return { open: o.index, openEnd: o.index + o[0].length, selfClose: self, close: close };
  }
  function findRow(s, p, sd, N) {
    var rowRe = new RegExp('<' + p + 'row\\b' + TAG + '>', 'g'), closeTag = '</' + p + 'row>';
    function info(m) { var self = /\/>$/.test(m[0]), cs = self ? -1 : s.indexOf(closeTag, m.index + m[0].length); if (!self && cs < 0) return null; return { open: m.index, openEnd: m.index + m[0].length, self: self, closeStart: cs, end: self ? m.index + m[0].length : cs + closeTag.length, tag: m[0], attrs: attrs(m[0]) }; }
    if (sd.selfClose) return { found: false, insertAt: -1 };
    var key = '<' + p + 'row r="' + N + '"', i = s.indexOf(key, sd.openEnd);
    if (i >= 0 && i < sd.close) { rowRe.lastIndex = i; var m0 = rowRe.exec(s); if (m0 && m0.index === i) { var inf = info(m0); if (!inf) return null; inf.found = true; inf.num = N; return inf; } }
    rowRe.lastIndex = sd.openEnd; var prev = 0, m, last = 0;
    while ((m = rowRe.exec(s)) && m.index < sd.close) {
      var inf2 = info(m); if (!inf2) return null; var a = inf2.attrs, num = a.r !== undefined ? Number(a.r) : prev + 1; prev = num; last = num; inf2.num = num;
      if (num === N) { inf2.found = true; return inf2; }
      if (num > N) return { found: false, insertAt: m.index };
      rowRe.lastIndex = inf2.end;
    }
    return { found: false, insertAt: sd.close };
  }
  function findCell(s, p, row, C) {
    var re = new RegExp('<' + p + 'c\\b' + TAG + '>', 'g'), closeTag = '</' + p + 'c>', prev = 0, m;
    re.lastIndex = row.openEnd;
    while ((m = re.exec(s)) && m.index < row.closeStart) {
      var self = /\/>$/.test(m[0]), end = self ? m.index + m[0].length : s.indexOf(closeTag, m.index + m[0].length); if (!self && end < 0) return null;
      var a = attrs(m[0]), col = a.r !== undefined ? colNum(/^[A-Za-z]+/.exec(a.r)[0].toUpperCase()) : prev + 1; prev = col;
      var cell = { start: m.index, tagEnd: m.index + m[0].length, tag: m[0], self: self, end: self ? m.index + m[0].length : end + closeTag.length, inner: self ? '' : s.slice(m.index + m[0].length, end), attrs: a, col: col };
      if (col === C) { cell.found = true; return cell; }
      if (col > C) return { found: false, insertAt: m.index };
      re.lastIndex = cell.end;
    }
    return { found: false, insertAt: row.closeStart };
  }

  // ── values -> cell XML ──
  function bad(why) { throw new Refusal('bad-value', why); }
  function xmlText(str) {
    for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); if (c < 32 && c !== 9 && c !== 10 && c !== 13) bad('control character'); if (c === 0xFFFE || c === 0xFFFF) bad('non-character'); }
    var t = esc(str).replace(/_x([0-9A-Fa-f]{4})_/g, '_x005F_x$1_').replace(/\r/g, '_x000D_'); return utf8bin(t);   // binary-string form: the sheet text is held one byte per char
  }
  function textElem(tag, str) { var sp = /^\s|\s$|\n|\t|  /.test(str) ? ' xml:space="preserve"' : ''; return '<' + tag + sp + '>' + xmlText(str) + '</' + tag + '>'; }
  function dateSerial(iso, d1904) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?)?$/.exec(String(iso)); if (!m) throw new Refusal('bad-date', String(iso));
    var Y = +m[1], Mo = +m[2], D = +m[3], ms = Date.UTC(Y, Mo - 1, D); var chk = new Date(ms); if (chk.getUTCFullYear() !== Y || chk.getUTCMonth() !== Mo - 1 || chk.getUTCDate() !== D) throw new Refusal('bad-date', String(iso));
    var base = d1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30); if (!d1904 && ms < Date.UTC(1900, 2, 1)) throw new Refusal('bad-date', 'before 1900-03-01'); if (d1904 && ms < base) throw new Refusal('bad-date', 'before 1904-01-01');
    var days = Math.round((ms - base) / 86400000), frac = m[4] ? (+m[4] * 3600 + +m[5] * 60 + +(m[6] || 0)) / 86400 : 0; return days + frac;
  }
  XP.dateSerial = dateSerial;
  function numText(n) { if (typeof n !== 'number' || !isFinite(n)) bad('not a finite number'); return String(n); }
  // returns { t: attr or null, body: inner xml, kind }
  function render(set, ctxp) {   // ctxp: { date1904, sst: {add(str)->idx} | null }
    if (set === null || set === undefined) return { t: null, body: '', kind: 'clear' };
    if (typeof set === 'number') return { t: null, body: '<v>' + numText(set) + '</v>', kind: 'number' };
    if (typeof set === 'boolean') return { t: 'b', body: '<v>' + (set ? 1 : 0) + '</v>', kind: 'bool' };
    if (typeof set === 'string') {
      if (ctxp.sst) { var i = ctxp.sst.add(set); return { t: 's', body: '<v>' + i + '</v>', kind: 'string', shared: true }; }
      return { t: 'inlineStr', body: '<is>' + textElem('t', set) + '</is>', kind: 'string' };
    }
    if (set && typeof set === 'object') {
      if (set.recache !== undefined) {   // a dependent's fresh CACHED value: the cell's own <f> element is kept byte for byte, only <v> and t change
        var rv = set.recache, rt = null, rb = '';
        if (rv === null) { /* no value */ } else if (typeof rv === 'number') rb = '<v>' + numText(rv) + '</v>'; else if (typeof rv === 'boolean') { rt = 'b'; rb = '<v>' + (rv ? 1 : 0) + '</v>'; }
        else if (typeof rv === 'string' && /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A)$/.test(rv)) { rt = 'e'; rb = '<v>' + esc(rv) + '</v>'; } else if (typeof rv === 'string') { rt = 'str'; rb = '<v>' + xmlText(rv) + '</v>'; } else bad('cached value type');
        return { t: rt, body: rb, kind: 'recache' };
      }
      if (set.date !== undefined) return { t: null, body: '<v>' + numText(dateSerial(set.date, ctxp.date1904)) + '</v>', kind: 'date' };
      if (set.formula !== undefined) {
        var f = String(set.formula).replace(/^=/, ''); if (!f.length) bad('empty formula'); var body = '<f>' + xmlText(f) + '</f>', t = null, v = set.value;
        if (v === undefined || v === null) { /* no cached value: the file recalculates on load */ }
        else if (typeof v === 'number') body += '<v>' + numText(v) + '</v>';
        else if (typeof v === 'boolean') { t = 'b'; body += '<v>' + (v ? 1 : 0) + '</v>'; }
        else if (typeof v === 'string' && /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A)$/.test(v)) { t = 'e'; body += '<v>' + esc(v) + '</v>'; }
        else if (typeof v === 'string') { t = 'str'; body += '<v>' + xmlText(v) + '</v>'; }
        else bad('cached value type');
        return { t: t, body: body, kind: 'formula', noCache: v === undefined || v === null };
      }
    }
    bad('unsupported value');
  }

  // ── shared strings (append only; existing <si> untouched) ──
  function sstFor(P, changes, notes) {
    var rel = P.rels.filter(function (r) { return /\/sharedStrings$/.test(r.type); })[0], name = rel ? resolve('xl/workbook.xml', rel.target) : null;
    if (!name || !P.z.by[name]) return null;
    var cur = changes[name] !== undefined ? bin(changes[name]) : bin(partBytes(P.z, name));
    var rootM = /<(\w+:)?sst\b[^>]*>/.exec(cur); if (!rootM) throw new Refusal('sst-odd');
    if (/\/>$/.test(rootM[0])) cur = cur.slice(0, rootM.index) + rootM[0].replace(/\s*\/>$/, '>') + '</' + (rootM[1] || '') + 'sst>' + cur.slice(rootM.index + rootM[0].length);   // an empty table written as <sst .../>: opened so the new <si> has a parent
    var pfx = rootM[1] || '', closeIdx = cur.lastIndexOf('</' + pfx + 'sst>');
    var si = (cur.match(new RegExp('<' + pfx + 'si[\\s>/]', 'g')) || []).length, st = { name: name, text: cur, pfx: pfx, count: si, added: 0, refDelta: 0, idxOf: Object.create(null), closeIdx: closeIdx };
    if (closeIdx < 0) throw new Refusal('sst-odd');
    st.add = function (str) {
      if (str in st.idxOf) { st.refDelta++; return st.idxOf[str]; }
      var idx = st.count + st.added; st.added++; st.refDelta++; st.idxOf[str] = idx; st.append += '<' + pfx + 'si>' + textElem(pfx + 't', str) + '</' + pfx + 'si>'; return idx /*MUT-SSTIDX*/;
    };
    st.append = '';
    st.finish = function () {
      if (!st.added && !st.refDelta) return null;
      var t = st.text.slice(0, st.closeIdx) + st.append + st.text.slice(st.closeIdx);
      t = t.replace(new RegExp('^([\\s\\S]*?<' + pfx + 'sst\\b' + TAG + '>)'), function (h) {
        var a = attrs(h);
        function setA(hh, k, v) { return new RegExp('\\b' + k + '="\\d+"').test(hh) ? hh.replace(new RegExp('\\b' + k + '="\\d+"'), k + '="' + v + '"') : hh.replace(/(\/?>)$/, ' ' + k + '="' + v + '"$1'); }
        var h2 = a.uniqueCount !== undefined ? setA(h, 'uniqueCount', Number(a.uniqueCount) + st.added) : h;
        return a.count !== undefined ? setA(h2, 'count', Math.max(0, Number(a.count) + st.refDelta)) : h2;
      });
      return unbin(t);
    };
    return st;
  }
  function sstTextAt(P, idx) {   // for the "before" side of a history op: the plain text of shared string #idx (rich-text runs concatenated)
    var rel = P.rels.filter(function (r) { return /\/sharedStrings$/.test(r.type); })[0], name = rel ? resolve('xl/workbook.xml', rel.target) : null; if (!name || !P.z.by[name]) return null;
    var s = bin(partBytes(P.z, name)), re = /<(?:\w+:)?si[\s>]/g, m, k = 0;
    while ((m = re.exec(s))) {
      if (k++ !== idx) continue;
      var e2 = s.search(/<\/(?:\w+:)?si>/g), piece, ends = /<\/(?:\w+:)?si>/g; ends.lastIndex = m.index; var em = ends.exec(s); e2 = em ? em.index : s.length; piece = s.slice(m.index, e2);
      var t = '', tr = /<(?:\w+:)?t\b[^>]*>([\s\S]*?)<\/(?:\w+:)?t>/g, mm; while ((mm = tr.exec(piece))) t += unesc(binutf8(mm[1])); return t;
    }
    return null;
  }

  // ── before-side of a cell, for the history layer ──
  function cellBefore(P, cell) {
    if (!cell || !cell.found) return null;
    var inner = cell.inner, a = cell.attrs, f = null, v = null, m;
    if ((m = /<(?:\w+:)?f\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?f>)/.exec(inner))) f = m[1] !== undefined ? unesc(binutf8(m[1])) : (attrs(m[0]).t === 'shared' ? '(shared)' : '');
    if ((m = /<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/.exec(inner))) v = unesc(binutf8(m[1]));
    if (a.t === 'inlineStr') { var tt = '', tr = /<(?:\w+:)?t\b[^>]*>([\s\S]*?)<\/(?:\w+:)?t>/g, mm; while ((mm = tr.exec(inner))) tt += unesc(binutf8(mm[1])); v = tt; }
    else if (a.t === 's' && v !== null) { var st = sstTextAt(P, Number(v)); v = st === null ? v : st; }
    else if ((a.t === undefined || a.t === 'n') && v !== null && v !== '' && isFinite(Number(v))) v = Number(v);
    if (v === null && f === null) return null; return { v: v, f: f };
  }

  // ── the patch ──
  // edits: [{ sheet?: name|1-based number (default first), cell: 'B7', set: number|string|boolean|null|{date}|{formula,value} }]
  // opt: { as: 'inline'|'shared' (string storage; default 'inline'), recalc: 'auto'|true|false, ignoreProtection, allowMacros }
  XP.patch = function (input, edits, opt) {
    opt = opt || {}; var t0 = Date.now(), original = Buf.from(B(input));
    try { return doPatch(original, edits, opt, t0); }
    catch (e) { if (e instanceof Refusal) return refuse(e.reason, e.detail, original); throw e; }
  };
  function doPatch(original, edits, opt, t0) {
    var P = openPackage(original, opt), z = P.z, changes = Object.create(null), texts = Object.create(null), ctxs = Object.create(null), ops = [], notes = [], wroteFormula = false, removedFormula = false, st = null, usedSst = false;
    var sstMode = opt.as === 'shared';
    if (sstMode) { st = sstFor(P, changes, notes); if (!st) notes.push('no-sharedStrings-part: strings stored inline'); }
    edits.forEach(function (ed) {
      var shn = ed.sheet === undefined ? 1 : ed.sheet, sheet = typeof shn === 'number' ? P.sheets[shn - 1] : P.sheets.filter(function (x) { return x.name === shn; })[0];
      if (!sheet || !sheet.part || !z.by[sheet.part]) throw new Refusal('no-such-sheet', String(shn));
      if (sheet.kind !== 'worksheet') throw new Refusal('not-a-worksheet', sheet.kind);
      var at = parseAddr(ed.cell); if (!at) throw new Refusal('bad-address', String(ed.cell));
      var s = texts[sheet.part];
      if (s === undefined) {
        if (z.by[sheet.part].usize > XP.LIMITS.sheetBytes) throw new Refusal('too-large', 'sheet part ' + z.by[sheet.part].usize + ' bytes');
        stage('inflate'); s = texts[sheet.part] = bin(partBytes(z, sheet.part)); stage('binary-string'); ctxs[sheet.part] = sheetCtx(P, sheet, s); stage('ctx');
      }
      var ctx = ctxs[sheet.part], p = ctx.prefix;
      if (ctx.protected && !opt.ignoreProtection) throw new Refusal('sheet-protected');
      var c = at.c, r = at.r;
      ctx.merges.forEach(function (R) { if (inR(R, c, r) && !(c === R.c1 && r === R.r1)) throw new Refusal('merged-hidden-cell', ed.cell); });
      ctx.arrays.forEach(function (R) { if (inR(R, c, r)) throw new Refusal(R.dataTable ? 'data-table-cell' : 'array-formula-cell', ed.cell); });
      ctx.tableHeaders.forEach(function (R) { if (inR(R, c, r)) throw new Refusal('table-header-cell', ed.cell); });
      ctx.pivots.forEach(function (R) { if (inR(R, c, r)) throw new Refusal('pivot-output-cell', ed.cell); });
      var sd = sheetDataBounds(s, p); if (!sd) throw new Refusal('sheet-xml-odd', 'no sheetData');
      var rendered = render(ed.set, { date1904: P.date1904, sst: sstMode && st ? st : null });
      if (rendered.shared) usedSst = true;
      var row = findRow(s, p, sd, r); if (row === null) throw new Refusal('sheet-xml-odd', 'row');
      var cell = null, before = null, newCellXml, out;
      var sty = null;
      function styleForNew() {
        if (row.found && row.attrs.customFormat !== undefined && /^(1|true)$/.test(row.attrs.customFormat) && row.attrs.s !== undefined) return row.attrs.s;
        for (var i = 0; i < ctx.colStyle.length; i++) if (c >= ctx.colStyle[i].min && c <= ctx.colStyle[i].max) return ctx.colStyle[i].style; return null;
      }
      function build(openTagBase, attrsExtra) {
        var tag = openTagBase.replace(/\s+t\s*=\s*(?:"[^"]*"|'[^']*')/, '').replace(/\/?>$/, '') + (rendered.t ? ' t="' + rendered.t + '"' : '') + (attrsExtra || '');
        var body = p ? rendered.body.replace(/<(\/?)(v|f|is|t)(?=[\s>\/])/g, '<$1' + p + '$2') : rendered.body;   // a prefixed namespace (x:) prefixes the children too
        return body ? tag + '>' + body + '</' + p + 'c>' : tag + '/>';
      }
      if (row.found) {
        if (row.self) { // <row .../> : expand to a row with the one cell
          if (rendered.kind === 'recache') throw new Refusal('bad-value', 'recache needs a formula cell');
          before = null; sty = styleForNew();
          newCellXml = build('<' + p + 'c r="' + colLetters(c) + r + '"' + (sty !== null ? ' s="' + sty + '"' : '') + '>');
          if (rendered.kind === 'clear') { ops.push({ sheet: sheet.name, cell: ed.cell, before: null, after: null, noop: true }); return; }
          var rt = row.tag.replace(/\/>$/, '>'); out = s.slice(0, row.open) + rt + newCellXml + '</' + p + 'row>' + s.slice(row.end);
        } else {
          cell = findCell(s, p, row, c); if (cell === null) throw new Refusal('sheet-xml-odd', 'cell');
          if (cell.found && rendered.kind === 'recache') {
            if (cell.attrs.cm !== undefined || cell.attrs.vm !== undefined) throw new Refusal('cell-metadata', ed.cell);
            var rf = new RegExp('<' + p + 'f\\b' + TAG + '>').exec(cell.inner); if (!rf) throw new Refusal('bad-value', 'recache needs a formula cell');
            var fEnd = /\/>$/.test(rf[0]) ? rf.index + rf[0].length : cell.inner.indexOf('</' + p + 'f>', rf.index);
            if (fEnd < 0) throw new Refusal('sheet-xml-odd', 'formula'); if (!/\/>$/.test(rf[0])) fEnd += ('</' + p + 'f>').length;
            before = cellBefore(P, cell);
            var rbody = cell.inner.slice(rf.index, fEnd) + (p ? rendered.body.replace(/<(\/?)v(?=[\s>\/])/g, '<$1' + p + 'v') : rendered.body);
            var rtag = cell.tag.replace(/\/>$/, '>').replace(/\s+t\s*=\s*(?:"[^"]*"|'[^']*')/, '').replace(/>$/, (rendered.t ? ' t="' + rendered.t + '"' : '') + '>');
            newCellXml = rtag + rbody + '</' + p + 'c>';
            out = s.slice(0, cell.start) + newCellXml + s.slice(cell.end);
          } else if (cell.found) {
            if (cell.attrs.cm !== undefined || cell.attrs.vm !== undefined) throw new Refusal('cell-metadata', ed.cell);
            var fm = new RegExp('<' + p + 'f\\b' + TAG + '>').exec(cell.inner);
            if (fm) { var fa = attrs(fm[0]); if (fa.t === 'shared' && fa.ref) throw new Refusal('shared-formula-master', ed.cell); if (fa.t === 'array') throw new Refusal('array-formula-cell', ed.cell); if (fa.t === 'dataTable') throw new Refusal('data-table-cell', ed.cell); removedFormula = true; }
            before = cellBefore(P, cell);
            newCellXml = build(cell.tag.replace(/\/>$/, '>'));
            out = s.slice(0, cell.start) + newCellXml + s.slice(cell.end);
            if (cell.attrs.t === 's' && st && usedSst) { /* count handled below */ }
            if (cell.attrs.t === 's' && st) st.refDelta -= 1;
          } else {
            if (rendered.kind === 'recache') throw new Refusal('bad-value', 'recache needs a formula cell');
            if (rendered.kind === 'clear') { ops.push({ sheet: sheet.name, cell: ed.cell, before: null, after: null, noop: true }); return; }
            sty = styleForNew();
            newCellXml = build('<' + p + 'c r="' + colLetters(c) + r + '"' + (sty !== null ? ' s="' + sty + '"' : '') + '>');
            out = s.slice(0, cell.insertAt) + newCellXml + s.slice(cell.insertAt);
          }
          var a2 = row.attrs; if (a2.spans && /^\d+:\d+$/.test(a2.spans)) { var sp = a2.spans.split(':').map(Number); if (c < sp[0] || c > sp[1]) { var nsp = Math.min(sp[0], c) + ':' + Math.max(sp[1], c); out = out.slice(0, row.open) + row.tag.replace(/\bspans="[^"]*"/, 'spans="' + nsp + '"') + out.slice(row.open + row.tag.length); } }
        }
      } else {
        if (rendered.kind === 'recache') throw new Refusal('bad-value', 'recache needs a formula cell');
        if (rendered.kind === 'clear') { ops.push({ sheet: sheet.name, cell: ed.cell, before: null, after: null, noop: true }); return; }
        sty = styleForNew();
        newCellXml = build('<' + p + 'c r="' + colLetters(c) + r + '"' + (sty !== null ? ' s="' + sty + '"' : '') + '>');
        var rowXml = '<' + p + 'row r="' + r + '">' + newCellXml + '</' + p + 'row>';
        if (sd.selfClose) out = s.slice(0, sd.open) + s.slice(sd.open, sd.openEnd).replace(/\/>$/, '>') + rowXml + '</' + p + 'sheetData>' + s.slice(sd.openEnd);
        else out = s.slice(0, row.insertAt) + rowXml + s.slice(row.insertAt);
      }
      // <dimension> grows when the cell is outside it
      var dm = new RegExp('<' + p + 'dimension\\b' + TAG + '>').exec(out);
      if (dm) { var DR = parseRange(attrs(dm[0]).ref); if (DR && (c < DR.c1 || c > DR.c2 || r < DR.r1 || r > DR.r2)) { var nr = colLetters(Math.min(DR.c1, c)) + Math.min(DR.r1, r) + ':' + colLetters(Math.max(DR.c2, c)) + Math.max(DR.r2, r); out = out.slice(0, dm.index) + dm[0].replace(/\bref="[^"]*"/, 'ref="' + nr + '"') + out.slice(dm.index + dm[0].length); } }
      texts[sheet.part] = out;
      if (rendered.kind === 'formula') wroteFormula = true;
      var after = rendered.kind === 'clear' ? null : rendered.kind === 'recache' ? { v: ed.set.recache, f: before ? before.f : null } : { v: rendered.kind === 'formula' ? (ed.set.value === undefined ? null : ed.set.value) : (rendered.kind === 'date' ? dateSerial(ed.set.date, P.date1904) : ed.set), f: rendered.kind === 'formula' ? String(ed.set.formula).replace(/^=/, '') : null };
      var op = { sheet: sheet.name, cell: ed.cell, before: before, after: after }; if (rendered.kind === 'recache') op.recache = true;
      if (before && before.f != null && after && after.f == null && after.v != null) op.typedOverFormula = true;
      ops.push(op);
    });
    var touched = Object.keys(texts).filter(function (k) { return k; });
    var changedOps = ops.filter(function (o) { return !o.noop; });
    if (!changedOps.length) { var r0 = { ok: true, bytes: original, undo: null, changed: { modified: [], deleted: [] }, ops: ops, notes: notes.concat(['no-op']), noop: true, ms: Date.now() - t0 }; XP.log('§XLP-PATCH ok=true noop=true cells=' + ops.length); return r0; }
    touched.forEach(function (name) { changes[name] = unbin(texts[name]); });
    if (st) { var sb = st.finish(); if (sb) changes[st.name] = sb; }
    // calcChain: a formula written or removed makes the chain stale -> drop it with its two registrations
    var dropChain = (wroteFormula || removedFormula) && !!z.by['xl/calcChain.xml'] /*MUT-CHAIN*/;
    if (dropChain) {
      changes['xl/calcChain.xml'] = null;
      var cts = bin(partBytes(z, '[Content_Types].xml')); var cts2 = cts.replace(/<(?:\w+:)?Override\b[^>]*PartName="\/xl\/calcChain\.xml"[^>]*\/>/, ''); if (cts2 === cts) cts2 = cts.replace(/<(?:\w+:)?Override\b[^>]*PartName='\/xl\/calcChain\.xml'[^>]*\/>/, '');
      changes['[Content_Types].xml'] = unbin(cts2);
      var rb = bin(partBytes(z, 'xl/_rels/workbook.xml.rels')), rb2 = rb.replace(/<(?:\w+:)?Relationship\b[^>]*\/calcChain"[^>]*\/>/, ''); changes['xl/_rels/workbook.xml.rels'] = unbin(rb2);
      notes.push('calcChain-dropped');
    }
    // recalc on load: when a formula is written/removed, a cached result is missing, or the workbook has formulas (calcChain present or the edited sheet has any)
    var anyF = wroteFormula || removedFormula || !!z.by['xl/calcChain.xml'] || touched.some(function (k) { return ctxs[k] && ctxs[k].hasFormula; });
    var noCache = ops.some(function (o) { return o.after && o.after.f != null && (o.after.v === null); });
    var wantRecalc = opt.recalc === true || (opt.recalc !== false && (anyF || noCache));
    if (wantRecalc) {
      var wbS = P.wb, cp = /<(\w+:)?calcPr\b[^>]*>/.exec(wbS), nwb;
      if (cp) { var tag = cp[0], ntag = /\bfullCalcOnLoad="[^"]*"/.test(tag) ? tag.replace(/\bfullCalcOnLoad="[^"]*"/, 'fullCalcOnLoad="1"') : tag.replace(/(\s*\/?>)$/, ' fullCalcOnLoad="1"$1'); nwb = wbS.slice(0, cp.index) + ntag + wbS.slice(cp.index + tag.length); }
      else {
        var pfx = (/<(\w+:)?workbook\b/.exec(wbS) || [])[1] || '', after = new RegExp('<' + pfx + '(?:oleSize|customWorkbookViews|pivotCaches|smartTagPr|smartTagTypes|webPublishing|fileRecoveryPr|webPublishObjects|extLst)\\b').exec(wbS), at2 = after ? after.index : wbS.lastIndexOf('</' + pfx + 'workbook>');
        if (at2 < 0) throw new Refusal('sheet-xml-odd', 'workbook.xml');
        nwb = wbS.slice(0, at2) + '<' + pfx + 'calcPr fullCalcOnLoad="1"/>' + wbS.slice(at2);
      }
      if (nwb !== wbS) { changes['xl/workbook.xml'] = unbin(nwb); notes.push('fullCalcOnLoad-set'); }
    }
    /*MUT-STYLES*/
    stage('edited');
    var res = writeZip(z, changes); stage('rezipped');
    var modified = Object.keys(changes).filter(function (k) { return changes[k] !== null; }), deleted = Object.keys(changes).filter(function (k) { return changes[k] === null; });
    var out = { ok: true, bytes: res.bytes, undo: res.undo, changed: { modified: modified.sort(), deleted: deleted.sort() }, ops: ops, notes: notes, ms: Date.now() - t0 };
    XP.log('§XLP-PATCH ok=true cells=' + changedOps.length + ' modified=' + modified.sort().join(',') + ' deleted=' + (deleted.join(',') || '-') + ' notes=' + (notes.join(',') || '-') + ' ms=' + out.ms + ' in=' + original.length + ' out=' + res.bytes.length);
    return out;
  }

  // ── read-only facts for the caller (last used row, first plain numeric cell, formula presence): the corpus measure and the page's cursor ──
  XP.inspect = function (input, sheetNo, opt) {
    try {
      var P = openPackage(input, opt), sheet = P.sheets[(sheetNo || 1) - 1]; if (!sheet || !sheet.part || !P.z.by[sheet.part]) return { ok: false, reason: 'no-such-sheet' };
      if (sheet.kind !== 'worksheet') return refuse('not-a-worksheet', sheet.kind);
      if (P.z.by[sheet.part].usize > XP.LIMITS.sheetBytes) return refuse('too-large', 'sheet part ' + P.z.by[sheet.part].usize + ' bytes');
      var s = bin(partBytes(P.z, sheet.part)), ctx = sheetCtx(P, sheet, s), p = ctx.prefix, sd = sheetDataBounds(s, p), lastRow = 0, firstNum = null, prev = 0, lastCells = [], rows = 0, cells = 0;
      if (sd && !sd.selfClose) {
        var rr = new RegExp('<' + p + 'row\\b' + TAG + '>', 'g'), cre = new RegExp('<' + p + 'c\\b(' + TAG + ')>', 'g'), m; rr.lastIndex = sd.openEnd;
        while ((m = rr.exec(s)) && m.index < sd.close) {
          var a = attrs(m[0]), num = a.r !== undefined ? Number(a.r) : prev + 1; prev = num; rows++; lastRow = num; lastCells = [];
          if (/\/>$/.test(m[0])) continue;
          var ce = s.indexOf('</' + p + 'row>', rr.lastIndex); if (ce < 0) break;
          var rowS = s.slice(rr.lastIndex, ce), cm, pc = 0; cre.lastIndex = 0;
          while ((cm = cre.exec(rowS))) { var ca = attrs('<c ' + cm[1]), colN = ca.r ? colNum(/^[A-Za-z]+/.exec(ca.r)[0].toUpperCase()) : pc + 1; pc = colN; cells++; var addr = colLetters(colN) + num; lastCells.push(addr);
            if (!firstNum && (ca.t === undefined || ca.t === 'n') && ca.cm === undefined && ca.vm === undefined && !/\/>$/.test(cm[0])) { var inner = rowS.slice(cm.index + cm[0].length, rowS.indexOf('</' + p + 'c>', cm.index)); if (/^\s*<(?:\w+:)?v>[^<]+<\/(?:\w+:)?v>\s*$/.test(inner)) firstNum = addr; } }
          rr.lastIndex = ce;
        }
      }
      return { ok: true, sheet: sheet.name, part: sheet.part, lastRow: lastRow, lastRowCells: lastCells.slice(0, 200), firstNumericCell: firstNum, hasFormula: ctx.hasFormula, protectedSheet: ctx.protected, date1904: P.date1904, partBytes: P.z.by[sheet.part].usize, rows: rows, cells: cells };
    } catch (e) { if (e instanceof Refusal) return refuse(e.reason, e.detail); throw e; }
  };

  // ── what differs between two packages, entry by entry, by RAW bytes (compressed data + method + crc): the page's "Changed in your file" line and the witness read this ──
  XP.partsDiff = function (a, b) {
    var za = readZip(a), zb = readZip(b), mod = [], added = [], deleted = [], same = 0;
    function raw(z, en) { var nl = u16(z.buf, en.lho + 26), el = u16(z.buf, en.lho + 28), st = en.lho + 30 + nl + el; return z.buf.subarray(st, st + en.csize); }
    function eq(x, y) { if (x.length !== y.length) return false; for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; }
    za.ents.forEach(function (ea) { var eb = zb.by[ea.name]; if (!eb) { deleted.push(ea.name); return; } if (ea.method === eb.method && ea.crc === eb.crc && ea.usize === eb.usize && ea.csize === eb.csize && eq(raw(za, ea), raw(zb, eb))) same++; else mod.push(ea.name); });
    zb.ents.forEach(function (eb) { if (!za.by[eb.name]) added.push(eb.name); });
    return { modified: mod.sort(), added: added.sort(), deleted: deleted.sort(), identical: same, total: zb.ents.length };
  };

  // ── a hidden sheet of the page's own (the history): create it, or replace its content. rows = arrays of strings (one entry per row, chunks across columns: the sheet-door convention, host_shim.js) ──
  // FIRST creation changes FOUR parts (§X6.2 R9): xl/workbook.xml (the <sheet> element), xl/_rels/workbook.xml.rels, [Content_Types].xml, and the NEW sheet part; later calls change only that sheet part.
  var HDRX = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n', NSM = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', NSR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  function hiddenXml(rows) {
    var out = [HDRX, '<worksheet xmlns="' + NSM + '"><sheetData>'];
    rows.forEach(function (row, i) {
      if (!row.length) return;
      out.push('<row r="' + (i + 1) + '">');
      row.forEach(function (cell, j) { out.push('<c r="' + colLetters(j + 1) + (i + 1) + '" t="inlineStr"><is>' + textElem('t', String(cell)) + '</is></c>'); });
      out.push('</row>');
    });
    out.push('</sheetData></worksheet>'); return out.join('');
  }
  XP.setHiddenSheet = function (input, name, rows, opt) {
    var original = Buf.from(B(input)), t0 = Date.now();
    try {
      var P = openPackage(original, opt || {}), z = P.z, changes = Object.create(null), adds = Object.create(null), notes = [];
      var ex = P.sheets.filter(function (x) { return x.name === name; })[0], xml = hiddenXml(rows);   // already one-byte-per-char: textElem writes the UTF-8 bytes (a second utf8bin would double-encode every non-ASCII character)
      if (ex) { if (ex.kind !== 'worksheet' || !ex.part || !z.by[ex.part]) throw new Refusal('not-a-worksheet', name); changes[ex.part] = unbin(xml); }
      else {
        var n = 1; while (z.by['xl/worksheets/sheet' + n + '.xml']) n++;
        var part = 'xl/worksheets/sheet' + n + '.xml', wb = P.wb, pfx = (/<(\w+:)?sheets\b/.exec(wb) || [])[1] || '', close = wb.lastIndexOf('</' + pfx + 'sheets>'); if (close < 0) throw new Refusal('sheet-xml-odd', 'workbook.xml sheets');
        var maxId = 0, re = /<(?:\w+:)?sheet\b[^>]*>/g, m; while ((m = re.exec(wb))) { var sid = Number(attrs(m[0]).sheetId); if (sid > maxId) maxId = sid; }
        var rb = bin(partBytes(z, 'xl/_rels/workbook.xml.rels')), ids = Object.create(null); P.rels.forEach(function (r) { ids[r.id] = 1; }); var k = 1; while (ids['rId' + k]) k++; var rid = 'rId' + k;
        var rootTag = (/<(?:\w+:)?workbook\b[^>]*>/.exec(wb) || [''])[0], rp = (new RegExp('xmlns:(\\w+)="' + NSR.replace(/[.\/]/g, '\\$&') + '"').exec(rootTag) || [])[1], rattr = rp ? rp + ':id' : 'r:id', decl = rp ? '' : ' xmlns:r="' + NSR + '"';   // the prefix must be declared on the ROOT: a sibling's local declaration (found in the corpus) does not bind it here
        var el = '<' + pfx + 'sheet name="' + escAttr(name) + '" sheetId="' + (maxId + 1) + '" state="veryHidden"' + decl + ' ' + rattr + '="' + rid + '"/>';
        changes['xl/workbook.xml'] = unbin(wb.slice(0, close) + el + wb.slice(close));
        var rclose = rb.lastIndexOf('</'); var rpf = (/<(\w+:)?Relationships\b/.exec(rb) || [])[1] || ''; rclose = rb.lastIndexOf('</' + rpf + 'Relationships>'); if (rclose < 0) throw new Refusal('sheet-xml-odd', 'workbook.xml.rels');
        changes['xl/_rels/workbook.xml.rels'] = unbin(rb.slice(0, rclose) + '<' + rpf + 'Relationship Id="' + rid + '" Type="' + NSR + '/worksheet" Target="worksheets/sheet' + n + '.xml"/>' + rb.slice(rclose));
        var ct = P.cts, cpf = (/<(\w+:)?Types\b/.exec(ct) || [])[1] || '', cclose = ct.lastIndexOf('</' + cpf + 'Types>'); if (cclose < 0) throw new Refusal('sheet-xml-odd', '[Content_Types].xml');
        changes['[Content_Types].xml'] = unbin(ct.slice(0, cclose) + '<' + cpf + 'Override PartName="/' + part + '" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' + ct.slice(cclose));
        adds[part] = unbin(xml); notes.push('history-sheet-created');
      }
      var res = writeZip(z, changes, adds);
      var modified = Object.keys(changes).sort(), added = Object.keys(adds).sort();
      XP.log('§XLP-HIDDEN-SHEET ok=true name=' + name + ' rows=' + rows.length + ' modified=' + modified.join(',') + ' added=' + (added.join(',') || '-') + ' ms=' + (Date.now() - t0));
      return { ok: true, bytes: res.bytes, undo: res.undo, changed: { modified: modified, added: added, deleted: [] }, notes: notes };
    } catch (e) { if (e instanceof Refusal) return refuse(e.reason, e.detail, original); throw e; }
  };

  // ── CLEAN COPY (§X6.2 R12): the workbook WITHOUT the hidden sheet, and without the old text an in-place edit leaves behind ──
  //   (1) the sheet's four registrations + its part (+ its own rels part) are removed; names/views that counted sheets by position are renumbered;
  //   (2) every shared string no cell of any worksheet refers to is BLANKED IN PLACE (the <si> stays, its text goes; indexes do not move, so no sheet is rewritten): an overwritten value or the history's own old chunks cannot survive in sharedStrings.xml.
  XP.cleanCopy = function (input, name, opt) {
    var original = Buf.from(B(input)), t0 = Date.now();
    try {
      var P = openPackage(original, opt || {}), z = P.z, changes = Object.create(null), notes = [], blanked = 0;
      var idx = -1; P.sheets.forEach(function (x, i) { if (x.name === name) idx = i; });
      if (idx >= 0) {
        var sh = P.sheets[idx], wb = P.wb, wm = null, re = /<(?:\w+:)?sheet\b[^>]*>/g, m, k = -1;
        while ((m = re.exec(wb))) { k++; if (k === idx) { wm = m; break; } }
        var wb2 = wb.slice(0, wm.index) + wb.slice(wm.index + wm[0].length);
        wb2 = wb2.replace(/<((?:\w+:)?)definedName\b[^>]*\blocalSheetId="(\d+)"[^>]*>[\s\S]*?<\/\1definedName>/g, function (all, p1, n) { return Number(n) === idx ? '' : all; });
        wb2 = wb2.replace(/\blocalSheetId="(\d+)"/g, function (all, n) { return Number(n) > idx ? 'localSheetId="' + (Number(n) - 1) + '"' : all; });
        wb2 = wb2.replace(/\b(activeTab|firstSheet)="(\d+)"/g, function (all, a, n) { return Number(n) > idx ? a + '="' + (Number(n) - 1) + '"' : Number(n) === idx ? a + '="0"' : all; });
        changes['xl/workbook.xml'] = unbin(wb2);
        var rb = bin(partBytes(z, 'xl/_rels/workbook.xml.rels')); P.rels.forEach(function (r) { if (r.id === sh.rid) rb = rb.replace(r.tag, ''); }); changes['xl/_rels/workbook.xml.rels'] = unbin(rb);
        if (sh.part) {
          var ct2 = P.cts.replace(new RegExp('<(?:\\w+:)?Override\\b[^>]*PartName="/' + sh.part.replace(/[.\/]/g, '\\$&') + '"[^>]*/>'), ''); changes['[Content_Types].xml'] = unbin(ct2);
          changes[sh.part] = null; var relPart = sh.part.replace(/([^/]+)$/, '_rels/$1.rels'); if (z.by[relPart]) changes[relPart] = null;
        }
        notes.push('history-sheet-removed');
      }
      // orphan shared strings (indexes read from EVERY worksheet that holds cells; the removed sheet's own cells do not count)
      var sstRel = P.rels.filter(function (r) { return /\/sharedStrings$/.test(r.type); })[0], sstName = sstRel ? resolve('xl/workbook.xml', sstRel.target) : null;
      if (sstName && z.by[sstName]) {
        var used = Object.create(null);
        P.sheets.forEach(function (sx, i) {
          if (i === idx || sx.kind !== 'worksheet' || !sx.part || !z.by[sx.part]) return;
          if (z.by[sx.part].usize > XP.LIMITS.sheetBytes) throw new Refusal('too-large', 'sheet part ' + z.by[sx.part].usize + ' bytes');
          var t = bin(partBytes(z, sx.part)), cre = /<(?:\w+:)?c\b[^>]*\bt="s"[^>]*>(?:(?!<\/(?:\w+:)?c>)[\s\S])*?<(?:\w+:)?v>(\d+)<\/(?:\w+:)?v>/g, cm; while ((cm = cre.exec(t))) used[cm[1]] = 1;
        });
        var st = bin(partBytes(z, sstName)), sre = /<((?:\w+:)?)si(?:\s[^>]*)?>[\s\S]*?<\/\1si>|<((?:\w+:)?)si\s*\/>/g, sm, n2 = 0, out = [], last = 0;
        while ((sm = sre.exec(st))) {
          out.push(st.slice(last, sm.index)); var pf = sm[1] !== undefined && sm[1] !== null ? sm[1] : (sm[2] || '');
          if (!used[n2] && !/^<(?:\w+:)?si\s*\/>$/.test(sm[0]) && !/^<(?:\w+:)?si>\s*<(?:\w+:)?t\s*\/>\s*<\/(?:\w+:)?si>$/.test(sm[0])) { out.push('<' + pf + 'si><' + pf + 't/></' + pf + 'si>'); blanked++; } else out.push(sm[0]);
          last = sm.index + sm[0].length; n2++;
        }
        out.push(st.slice(last));
        if (blanked) { changes[sstName] = unbin(out.join('')); notes.push('orphan-strings-blanked'); }
      }
      if (!Object.keys(changes).length) return { ok: true, bytes: original, undo: null, changed: { modified: [], added: [], deleted: [] }, notes: ['nothing-to-clean'], blanked: 0, noop: true };
      var res = writeZip(z, changes), modified = Object.keys(changes).filter(function (x) { return changes[x] !== null; }).sort(), deleted = Object.keys(changes).filter(function (x) { return changes[x] === null; }).sort();
      XP.log('§XLP-CLEAN-COPY ok=true historySheet=' + (idx >= 0) + ' orphanStringsBlanked=' + blanked + ' modified=' + modified.join(',') + ' deleted=' + (deleted.join(',') || '-') + ' ms=' + (Date.now() - t0));
      return { ok: true, bytes: res.bytes, undo: res.undo, changed: { modified: modified, added: [], deleted: deleted }, notes: notes, blanked: blanked };
    } catch (e) { if (e instanceof Refusal) return refuse(e.reason, e.detail, original); throw e; }
  };
  XP.Refusal = Refusal;
  XP._u = { bin: bin, unbin: unbin, binutf8: binutf8, attrs: attrs, unesc: unesc, colNum: colNum, colLetters: colLetters, parseAddr: parseAddr, parseRange: parseRange, resolve: resolve, relsOf: relsOf, openPackage: openPackage, sheetCtx: sheetCtx, B: B };
  return XP;
});
