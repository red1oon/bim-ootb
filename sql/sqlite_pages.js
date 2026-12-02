// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// sqlite_pages.js - a small READER and DIFFER of the SQLite file format (header, page types, b-tree walk, freelist, overflow, pointer map, schema rows).
// Implementing bim-compiler prompts/SQL_LOCAL_EDITOR.md §S1 (the in-place rule at PAGE level) - Witness: W-SQLITE-EDIT (sql/tests/witness_sqlite_edit.js).
// It never writes. It exists so a page can say, from the file's own bytes, WHICH pages an edit changed and which pages it MUST have changed (the minimum), and so the preflight can refuse by a named
//   reason before any WASM is loaded. Format reference: https://sqlite.org/fileformat2.html . Its output is checked against SQLite's own `dbstat` by the witness (case SQP2), not trusted on its own.
// Host-neutral: a Uint8Array/Buffer in, plain objects out. Works in node and in a page.
(function (global) {
  'use strict';
  var MAGIC = 'SQLite format 3\u0000';
  function u16(b, o) { return (b[o] << 8) | b[o + 1]; }
  function u32(b, o) { return b[o] * 16777216 + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3]; }
  function i32(b, o) { return (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]; }

  // ── header (first 100 bytes) ──
  var HDR_FIELDS = [[0, 16, 'magic'], [16, 18, 'pageSize'], [18, 19, 'writeVersion'], [19, 20, 'readVersion'], [20, 21, 'reservedBytes'], [21, 24, 'payloadFractions'], [24, 28, 'changeCounter'],
    [28, 32, 'dbPages'], [32, 36, 'freelistTrunk'], [36, 40, 'freelistCount'], [40, 44, 'schemaCookie'], [44, 48, 'schemaFormat'], [48, 52, 'cacheSize'], [52, 56, 'largestRootPage'],
    [56, 60, 'textEncoding'], [60, 64, 'userVersion'], [64, 68, 'incrementalVacuum'], [68, 72, 'applicationId'], [72, 92, 'reserved'], [92, 96, 'versionValidFor'], [96, 100, 'sqliteVersion']];
  function fieldAt(off) { for (var i = 0; i < HDR_FIELDS.length; i++) if (off >= HDR_FIELDS[i][0] && off < HDR_FIELDS[i][1]) return HDR_FIELDS[i][2]; return 'beyond-header'; }

  // header(bytes) -> { ok, reason, ... }   reason in: empty-file | too-short | not-sqlite-header | bad-page-size | size-not-page-multiple | header-page-count-exceeds-file
  function header(b) {
    if (!b || !b.length) return { ok: false, reason: 'empty-file' };
    if (b.length < 100) return { ok: false, reason: 'too-short' };
    for (var i = 0; i < 16; i++) if (b[i] !== MAGIC.charCodeAt(i)) return { ok: false, reason: 'not-sqlite-header' };
    var ps = u16(b, 16); if (ps === 1) ps = 65536;
    if (ps < 512 || ps > 65536 || (ps & (ps - 1))) return { ok: false, reason: 'bad-page-size', pageSize: ps };
    var h = { ok: true, pageSize: ps, writeVersion: b[18], readVersion: b[19], reservedBytes: b[20], changeCounter: u32(b, 24), dbPages: u32(b, 28), freelistTrunk: u32(b, 32), freelistCount: u32(b, 36),
      schemaCookie: u32(b, 40), schemaFormat: u32(b, 44), cacheSize: i32(b, 48), largestRootPage: u32(b, 52), textEncoding: u32(b, 56), userVersion: i32(b, 60), incrementalVacuum: u32(b, 64),
      applicationId: i32(b, 68), versionValidFor: u32(b, 92), sqliteVersion: u32(b, 96), fileBytes: b.length };
    h.filePages = Math.floor(b.length / ps);
    // SQLite trusts the in-header page count only when versionValidFor == changeCounter and it is non-zero; otherwise the file size decides
    h.pages = h.dbPages > 0 && h.versionValidFor === h.changeCounter ? h.dbPages : h.filePages;
    h.wal = h.writeVersion === 2 || h.readVersion === 2;
    h.autoVacuum = h.largestRootPage !== 0 ? (h.incrementalVacuum ? 'incremental' : 'full') : 'none';
    h.usable = ps - h.reservedBytes;
    if (b.length % ps) { h.ok = false; h.reason = 'size-not-page-multiple'; return h; }
    if (h.pages > h.filePages) { h.ok = false; h.reason = 'header-page-count-exceeds-file'; return h; }
    return h;
  }

  // ── varint (1..9 bytes, big-endian, the 9th byte carries 8 bits) -> [value, length]; a value past 2^53 is a BigInt ──
  function varint(b, o) {
    var v = 0, big = false, i, x;
    for (i = 0; i < 8; i++) { x = b[o + i]; if (x === undefined) return [0, 0]; v = v * 128 + (x & 127); if (!(x & 128)) return [v, i + 1]; }
    x = b[o + 8]; if (x === undefined) return [0, 0];
    var bv = 0n; for (i = 0; i < 8; i++) bv = (bv << 7n) | BigInt(b[o + i] & 127); bv = (bv << 8n) | BigInt(x);
    if (bv >= 0x8000000000000000n) bv -= 0x10000000000000000n;   // two's complement 64
    return [bv >= -9007199254740991n && bv <= 9007199254740991n ? Number(bv) : bv, 9];
  }

  // ── record decoding: header size, serial types, values. Text is returned as a JS string by the header's text encoding, a blob as a Uint8Array ──
  function decodeText(bytes, enc) {
    if (enc === 2 || enc === 3) { var s = ''; for (var i = 0; i + 1 < bytes.length; i += 2) s += String.fromCharCode(enc === 2 ? bytes[i] | (bytes[i + 1] << 8) : (bytes[i] << 8) | bytes[i + 1]); return s; }
    return Buffer.from(bytes).toString('utf8');
  }
  function record(p, enc, only) {
    var h = varint(p, 0), hs = h[0], pos = h[1], types = [], out = [], i;
    if (!hs || hs > p.length) return null;
    while (pos < hs) { var t = varint(p, pos); if (!t[1]) return null; types.push(t[0]); pos += t[1]; }
    var d = hs;
    for (i = 0; i < types.length; i++) {
      var t2 = types[i], v = null, n = 0;
      if (t2 === 0) v = null; else if (t2 === 8) v = 0; else if (t2 === 9) v = 1;
      else if (t2 >= 1 && t2 <= 6) {
        n = [0, 1, 2, 3, 4, 6, 8][t2];
        if (n <= 6) { v = 0; for (var k = 0; k < n; k++) v = v * 256 + p[d + k]; if (p[d] & 128) v -= Math.pow(2, 8 * n); }
        else { var bv = 0n; for (var k2 = 0; k2 < 8; k2++) bv = (bv << 8n) | BigInt(p[d + k2]); if (bv >= 0x8000000000000000n) bv -= 0x10000000000000000n; v = bv >= -9007199254740991n && bv <= 9007199254740991n ? Number(bv) : bv; }
      } else if (t2 === 7) { n = 8; v = Buffer.from(p.subarray(d, d + 8)).readDoubleBE(0); }
      else if (t2 >= 12) { n = t2 % 2 === 0 ? (t2 - 12) / 2 : (t2 - 13) / 2; var raw = p.subarray(d, d + n); v = t2 % 2 === 0 ? new Uint8Array(raw) : decodeText(raw, enc); }
      else return null;
      d += n; out.push(v);
    }
    return out;
  }

  // ── page access ──
  function Doc(b) {
    var h = header(b); if (!h.ok && h.reason !== 'size-not-page-multiple' && h.reason !== 'header-page-count-exceeds-file') throw new Error('sqlite_pages: ' + h.reason);
    var d = { b: b, h: h, ps: h.pageSize, usable: h.usable, n: h.pages };
    d.off = function (pno) { return (pno - 1) * d.ps; };
    d.page = function (pno) { return b.subarray(d.off(pno), d.off(pno) + d.ps); };
    return d;
  }
  // parse the b-tree page header: { type, ncells, cells:[offsets], right, hdrEnd }; page 1 starts its b-tree header at byte 100
  function bt(d, pno) {
    var p = d.page(pno), o = pno === 1 ? 100 : 0, type = p[o];
    if (type !== 2 && type !== 5 && type !== 10 && type !== 13) return { type: type, bad: true };
    var interior = type === 2 || type === 5, n = u16(p, o + 3), start = o + (interior ? 12 : 8), cells = [];
    for (var i = 0; i < n; i++) cells.push(u16(p, start + 2 * i));
    return { type: type, interior: interior, index: type === 2 || type === 10, ncells: n, cells: cells, right: interior ? u32(p, o + 8) : 0, p: p };
  }
  // local payload size for a cell with total payload P (fileformat2 §1.6)
  function localSize(d, P, index) {
    var U = d.usable, X = index ? Math.floor(((U - 12) * 64) / 255) - 23 : U - 35, M = Math.floor(((U - 12) * 32) / 255) - 23;
    if (P <= X) return P;
    var K = M + ((P - M) % (U - 4)); return K <= X ? K : M;
  }
  // cell(d, pno, i) -> { child, key (rowid for table interior), rowid (table leaf), payload (fully assembled), payloadLen, overflow:[pnos], cellOff }
  function cell(d, pno, t, i, wantPayload) {
    var p = t.p, o = t.cells[i], r = { cellOff: o }, v;
    if (t.type === 5) { r.child = u32(p, o); r.key = varint(p, o + 4)[0]; return r; }
    if (t.type === 2) { r.child = u32(p, o); o += 4; }
    v = varint(p, o); var P = v[0]; o += v[1]; r.payloadLen = P;
    if (t.type === 13) { v = varint(p, o); r.rowid = v[0]; o += v[1]; }
    var L = localSize(d, P, t.index);
    r.overflow = [];
    if (L === P) { r.payload = p.subarray(o, o + P); return r; }
    var buf = new Uint8Array(P); buf.set(p.subarray(o, o + L), 0); var got = L, next = u32(p, o + L);
    while (next && got < P && r.overflow.length < 1e7) { r.overflow.push(next); var op = d.page(next), take = Math.min(d.usable - 4, P - got); if (wantPayload !== false) buf.set(op.subarray(4, 4 + take), got); got += take; next = u32(op, 0); }
    r.payload = buf; return r;
  }

  // walk(d, root, fn) - every page of the b-tree rooted at `root`, depth-first; fn(pno, t, parent, depth). Cycles/bad pages are reported, not followed.
  function walk(d, root, fn, seen) {
    seen = seen || {}; var stack = [[root, 0, 0]];
    while (stack.length) {
      var it = stack.pop(), pno = it[0]; if (pno < 1 || pno > d.n || seen[pno]) { if (fn) fn(pno, { bad: true, type: -1 }, it[1], it[2]); continue; }
      seen[pno] = 1; var t = bt(d, pno); if (fn) fn(pno, t, it[1], it[2]); if (t.bad || !t.interior) continue;
      stack.push([t.right, pno, it[2] + 1]);
      for (var i = t.ncells - 1; i >= 0; i--) { var c = cell(d, pno, t, i, false); stack.push([c.child, pno, it[2] + 1]); }
    }
  }

  // ── schema: rows of sqlite_schema (page 1 b-tree): [{type,name,tbl_name,rootpage,sql}] ──
  function schema(d) {
    var rows = [], enc = d.h.textEncoding || 1;
    walk(d, 1, function (pno, t) {
      if (t.bad || t.type !== 13) return;
      for (var i = 0; i < t.ncells; i++) { var c = cell(d, pno, t, i), r = record(c.payload, enc); if (r && r.length >= 5) rows.push({ type: r[0], name: r[1], tbl_name: r[2], rootpage: Number(r[3]) || 0, sql: r[4], rowid: c.rowid }); }
    });
    return rows;
  }

  // freelist: [{pno, role:'trunk'|'leaf'}] from the header chain
  function freelist(d) {
    var out = [], trunk = d.h.freelistTrunk, guard = 0;
    while (trunk && trunk <= d.n && guard++ < 1e7) { out.push({ pno: trunk, role: 'trunk' }); var p = d.page(trunk), n = u32(p, 4); for (var i = 0; i < n && 8 + 4 * i + 4 <= d.ps; i++) out.push({ pno: u32(p, 8 + 4 * i), role: 'leaf' }); trunk = u32(p, 0); }
    return out;
  }
  // pointer-map pages (auto_vacuum): page 2, then every (usable/5 + 1)
  function ptrmapPages(d) {
    var out = []; if (d.h.autoVacuum === 'none') return out; var J = Math.floor(d.usable / 5);
    for (var p = 2; p <= d.n; p += J + 1) out.push(p);
    return out;
  }

  // map(d) -> { pages: [null, {kind, owner, root, parent, depth}...], schema, trees:{rootpage:{name,type,tbl}}, counts, unknown }
  //   kind: btree-interior-table | btree-leaf-table | btree-interior-index | btree-leaf-index | overflow | freelist-trunk | freelist-leaf | ptrmap | unknown
  function map(d) {
    var pages = new Array(d.n + 1).fill(null), sc = schema(d), trees = { 1: { name: 'sqlite_schema', type: 'table', tbl: 'sqlite_schema' } }, enc = d.h.textEncoding || 1;
    sc.forEach(function (r) { if (r.rootpage > 0) trees[r.rootpage] = { name: r.name, type: r.type, tbl: r.tbl_name }; });
    var KIND = { 2: 'btree-interior-index', 5: 'btree-interior-table', 10: 'btree-leaf-index', 13: 'btree-leaf-table' };
    Object.keys(trees).forEach(function (rk) {
      var root = Number(rk), tr = trees[rk];
      walk(d, root, function (pno, t, parent, depth) {
        if (pno < 1 || pno > d.n) return; if (t.bad) { if (!pages[pno]) pages[pno] = { kind: 'unknown', owner: tr.name, root: root, parent: parent }; return; }
        pages[pno] = { kind: KIND[t.type], owner: tr.name, root: root, parent: parent, depth: depth };
        if (!t.interior) for (var i = 0; i < t.ncells; i++) { var c = cell(d, pno, t, i, false); c.overflow.forEach(function (o) { if (o >= 1 && o <= d.n) pages[o] = { kind: 'overflow', owner: tr.name, root: root, parent: pno }; }); }
        else if (t.index) for (var j = 0; j < t.ncells; j++) { var c2 = cell(d, pno, t, j, false); c2.overflow.forEach(function (o) { if (o >= 1 && o <= d.n) pages[o] = { kind: 'overflow', owner: tr.name, root: root, parent: pno }; }); }
      });
    });
    freelist(d).forEach(function (f) { if (f.pno >= 1 && f.pno <= d.n) pages[f.pno] = { kind: 'freelist-' + f.role, owner: null, root: 0 }; });
    ptrmapPages(d).forEach(function (p) { if (!pages[p]) pages[p] = { kind: 'ptrmap', owner: null, root: 0 }; });
    var counts = {}, unknown = [];
    for (var p = 1; p <= d.n; p++) { if (!pages[p]) { pages[p] = { kind: 'unknown', owner: null, root: 0 }; } counts[pages[p].kind] = (counts[pages[p].kind] || 0) + 1; if (pages[p].kind === 'unknown') unknown.push(p); }
    return { pages: pages, schema: sc, trees: trees, counts: counts, unknown: unknown };
  }

  // ── locating things (for the MINIMUM an edit must change) ──
  // rowLeaf(d, root, rowid) -> { pno, i, cell } of the table-leaf cell holding rowid, or null  (rowid tables; descends the tree)
  function rowLeaf(d, root, rowid) {
    var pno = root, guard = 0;
    while (guard++ < 64) {
      var t = bt(d, pno); if (t.bad) return null;
      if (t.type === 13) { for (var i = 0; i < t.ncells; i++) { var c = cell(d, pno, t, i, false); if (c.rowid === rowid) return { pno: pno, i: i, cell: cell(d, pno, t, i) }; } return null; }
      if (t.type !== 5) return null;
      var next = t.right; for (var j = 0; j < t.ncells; j++) { var cc = cell(d, pno, t, j, false); if (rowid <= cc.key) { next = cc.child; break; } } pno = next;
    }
    return null;
  }
  // indexEntries(d, root, pred) -> [{pno, i, rec}] for every cell (leaf AND interior) of an index-type b-tree whose decoded record satisfies pred(rec); used for secondary indexes and WITHOUT ROWID tables
  function indexEntries(d, root, pred) {
    var out = [], enc = d.h.textEncoding || 1;
    walk(d, root, function (pno, t) {
      if (t.bad || !t.index) return;
      for (var i = 0; i < t.ncells; i++) { var c = cell(d, pno, t, i), r = record(c.payload, enc); if (r && pred(r)) out.push({ pno: pno, i: i, rec: r, overflow: c.overflow }); }
    });
    return out;
  }

  // ── diff ──
  // diff(a, b) -> { pageSize, pagesA, pagesB, same, changed:[pno] (pages present in both whose bytes differ), added:[pno] (only in b), removed:[pno] (only in a),
  //   header: { changedBytes:[offsets], fields:[names] } (page 1 bytes 0..99), page1BodyChanged }   a, b: raw bytes; page size must match (else { pageSizeChanged:true }).
  function diff(a, b) {
    var ha = header(a), hb = header(b); if (!ha.pageSize || !hb.pageSize) return { error: 'unreadable header' };
    if (ha.pageSize !== hb.pageSize) return { pageSizeChanged: true, pageSizeA: ha.pageSize, pageSizeB: hb.pageSize };
    var ps = ha.pageSize, na = Math.floor(a.length / ps), nb = Math.floor(b.length / ps), both = Math.min(na, nb), changed = [], added = [], removed = [];
    for (var p = 0; p < both; p++) {
      var o = p * ps, ne = false;
      for (var i = 0; i < ps; i++) if (a[o + i] !== b[o + i]) { ne = true; break; }
      if (ne) changed.push(p + 1);
    }
    for (var q = both + 1; q <= nb; q++) added.push(q);
    for (var r = both + 1; r <= na; r++) removed.push(r);
    var cb = [], fields = [], f;
    for (var k = 0; k < 100; k++) if (a[k] !== b[k]) { cb.push(k); f = fieldAt(k); if (fields.indexOf(f) < 0) fields.push(f); }
    var p1 = false; for (var m = 100; m < ps; m++) if (a[m] !== b[m]) { p1 = true; break; }
    return { pageSize: ps, pagesA: na, pagesB: nb, same: !changed.length && !added.length && !removed.length, changed: changed, added: added, removed: removed, header: { changedBytes: cb, fields: fields }, page1BodyChanged: p1 };
  }

  var api = { header: header, varint: varint, record: record, Doc: Doc, bt: bt, cell: cell, walk: walk, schema: schema, freelist: freelist, ptrmapPages: ptrmapPages, map: map, rowLeaf: rowLeaf, indexEntries: indexEntries,
    diff: diff, fieldAt: fieldAt, localSize: localSize, MAGIC: MAGIC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else global.SqlitePages = api;
})(typeof window !== 'undefined' ? window : this);
