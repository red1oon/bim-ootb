// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - xhost.js: what the in-place engine (xlsx_patch.js) needs from node, supplied to a BROWSER so the SAME engine file runs in the /xls page (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.2 R2).
// (1) XHost.Buffer: the few Buffer calls the engine makes (from/alloc/concat/toString/indexOf/copy/isBuffer) on a Uint8Array subclass. (2) XHost.zlib: a SYNCHRONOUS raw inflate and a raw deflate
//   (LZ77 with hash chains + the fixed Huffman code), because the engine's byte model is synchronous and a browser only has the asynchronous streams. The deflate is plainer than zlib's level 6
//   (no dynamic Huffman tables), so a patched part can come out larger than the original's compression of it: the page logs the ratio (§XLS-ZLIB) and the witness proves the bytes round-trip
//   against node's zlib and python's zipfile. Nothing here touches the network. Loaded BEFORE xlsx_patch.js; in node this file is not used (the engine takes the real Buffer and zlib).
(function (root) {
  'use strict';
  var TE = new TextEncoder(), TD = new TextDecoder('utf-8');
  function XBuf(a, b, c) { return Reflect.construct(Uint8Array, arguments, XBuf); }
  XBuf.prototype = Object.create(Uint8Array.prototype, { constructor: { value: XBuf, writable: true, configurable: true } });
  Object.setPrototypeOf(XBuf, Uint8Array);
  XBuf.isBuffer = function (x) { return x instanceof XBuf; };
  XBuf.alloc = function (n) { return new XBuf(n); };
  XBuf.from = function (a, b, c) {
    if (typeof a === 'string') {
      var enc = b || 'utf8', r, i;
      if (enc === 'utf8') { r = TE.encode(a); return new XBuf(r.buffer, r.byteOffset, r.length); }
      if (enc === 'latin1' || enc === 'binary') { r = new XBuf(a.length); for (i = 0; i < a.length; i++) r[i] = a.charCodeAt(i) & 255; return r; }
      if (enc === 'utf16le') { r = new XBuf(a.length * 2); for (i = 0; i < a.length; i++) { var u = a.charCodeAt(i); r[2 * i] = u & 255; r[2 * i + 1] = u >> 8; } return r; }
      throw new Error('XHost.Buffer: encoding ' + enc);
    }
    if (a instanceof ArrayBuffer) return new XBuf(a, b || 0, c === undefined ? a.byteLength - (b || 0) : c);
    var out = new XBuf(a.length); out.set(a); return out;      // typed array / array: a copy, as node's Buffer.from(array) is
  };
  XBuf.concat = function (list) { var n = 0, i; for (i = 0; i < list.length; i++) n += list[i].length; var out = new XBuf(n), p = 0; for (i = 0; i < list.length; i++) { out.set(list[i], p); p += list[i].length; } return out; };
  XBuf.prototype.toString = function (enc, s, e) {
    var v = this.subarray(s || 0, e === undefined ? this.length : e); enc = enc || 'utf8';
    if (enc === 'utf8') return TD.decode(v);
    if (enc === 'latin1' || enc === 'binary') { var out = [], i; for (i = 0; i < v.length; i += 16384) out.push(String.fromCharCode.apply(null, v.subarray(i, i + 16384))); return out.join(''); }
    throw new Error('XHost.Buffer: toString ' + enc);
  };
  XBuf.prototype.indexOf = function (pat) {
    var n = this.length, m = pat.length; if (!m) return 0;
    for (var i = 0; i + m <= n; i++) { if (this[i] !== pat[0]) continue; var j = 1; while (j < m && this[i + j] === pat[j]) j++; if (j === m) return i; }
    return -1;
  };
  XBuf.prototype.copy = function (target, at) { target.set(this, at || 0); return this.length; };

  // ── inflate (RFC 1951), synchronous ──
  var LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function huff(lens, n) {   // canonical Huffman: counts per length + symbols sorted by (length, value)
    var count = new Uint16Array(16), offs = new Uint16Array(16), syms = new Uint16Array(n), i;
    for (i = 0; i < n; i++) count[lens[i]]++; count[0] = 0;
    for (i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
    for (i = 0; i < n; i++) if (lens[i]) syms[offs[lens[i]]++] = i;
    return { count: count, syms: syms };
  }
  var FIXL = null, FIXD = null;
  function inflateRawSync(src) {
    var pos = 0, bitBuf = 0, bitCnt = 0, out = new XBuf(Math.max(1024, src.length * 4)), op = 0;
    function need(n) { while (bitCnt < n) { if (pos >= src.length) throw new Error('inflate: unexpected end of data'); bitBuf |= src[pos++] << bitCnt; bitCnt += 8; } }
    function bits(n) { if (!n) return 0; need(n); var v = bitBuf & ((1 << n) - 1); bitBuf >>>= n; bitCnt -= n; return v; }
    function decode(h) {
      var code = 0, first = 0, index = 0;
      for (var len = 1; len < 16; len++) { code |= bits(1); var cnt = h.count[len]; if (code - cnt < first) return h.syms[index + (code - first)]; index += cnt; first += cnt; first <<= 1; code <<= 1; }
      throw new Error('inflate: bad code');
    }
    function room(n) { if (op + n <= out.length) return; var nl = Math.max(out.length * 2, op + n), o2 = new XBuf(nl); o2.set(out.subarray(0, op)); out = o2; }
    var last;
    do {
      last = bits(1); var type = bits(2), i;
      if (type === 0) {
        bitBuf = 0; bitCnt = 0; if (pos + 4 > src.length) throw new Error('inflate: stored header'); var len = src[pos] | (src[pos + 1] << 8); pos += 4; if (pos + len > src.length) throw new Error('inflate: stored data');
        room(len); out.set(src.subarray(pos, pos + len), op); op += len; pos += len;
      } else if (type === 1 || type === 2) {
        var hl, hd;
        if (type === 1) {
          if (!FIXL) { var fl = new Uint8Array(288); for (i = 0; i < 144; i++) fl[i] = 8; for (; i < 256; i++) fl[i] = 9; for (; i < 280; i++) fl[i] = 7; for (; i < 288; i++) fl[i] = 8; var fd = new Uint8Array(30).fill(5); FIXL = huff(fl, 288); FIXD = huff(fd, 30); }
          hl = FIXL; hd = FIXD;
        } else {
          var nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4, ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], lens = new Uint8Array(320);
          for (i = 0; i < ncode; i++) lens[ORD[i]] = bits(3);
          var lc = huff(lens.subarray(0, 19), 19); lens = new Uint8Array(320); i = 0;
          while (i < nlen + ndist) {
            var sym = decode(lc), rep, val = 0;
            if (sym < 16) lens[i++] = sym; else { if (sym === 16) { if (!i) throw new Error('inflate: repeat'); val = lens[i - 1]; rep = 3 + bits(2); } else if (sym === 17) rep = 3 + bits(3); else rep = 11 + bits(7); while (rep--) lens[i++] = val; }
          }
          hl = huff(lens.subarray(0, nlen), nlen); hd = huff(lens.subarray(nlen, nlen + ndist), ndist);
        }
        for (;;) {
          var s = decode(hl);
          if (s < 256) { room(1); out[op++] = s; }
          else if (s === 256) break;
          else {
            s -= 257; if (s >= 29) throw new Error('inflate: bad length'); var ln = LBASE[s] + bits(LEXT[s]), ds = decode(hd); if (ds >= 30) throw new Error('inflate: bad distance'); var dist = DBASE[ds] + bits(DEXT[ds]);
            if (dist > op) throw new Error('inflate: distance too far'); room(ln); for (var k = 0; k < ln; k++) { out[op] = out[op - dist]; op++; }
          }
        }
      } else throw new Error('inflate: bad block type');
    } while (!last);
    return op < out.length * 0.75 ? out.slice(0, op) : out.subarray(0, op);
  }

  // ── deflate (RFC 1951): LZ77 (hash chains, depth 24, greedy) + the FIXED Huffman code ──
  function deflateRawSync(src) {
    var n = src.length, out = new XBuf(Math.max(64, (n >> 1) + 64)), op = 0, bitBuf = 0, bitCnt = 0;
    function put(v, nb) { bitBuf |= v << bitCnt; bitCnt += nb; while (bitCnt >= 8) { if (op >= out.length) { var o2 = new XBuf(out.length * 2); o2.set(out); out = o2; } out[op++] = bitBuf & 255; bitBuf >>>= 8; bitCnt -= 8; } }
    function rev(v, nb) { var r = 0; for (var i = 0; i < nb; i++) { r = (r << 1) | (v & 1); v >>= 1; } return r; }
    function lit(s) { if (s < 144) put(rev(0x30 + s, 8), 8); else if (s < 256) put(rev(0x190 + s - 144, 9), 9); else if (s < 280) put(rev(s - 256, 7), 7); else put(rev(0xC0 + s - 280, 8), 8); }
    var LC = new Uint8Array(259), DC = new Uint8Array(32769), i;
    for (i = 0; i < 29; i++) for (var x = LBASE[i]; x < (i < 28 ? LBASE[i + 1] : 259); x++) LC[x] = i;
    LC[258] = 28; for (i = 0; i < 30; i++) for (var y = DBASE[i]; y < (i < 29 ? DBASE[i + 1] : 32769); y++) DC[y] = i;
    put(1, 1); put(1, 2);   // one final block, fixed Huffman
    var HB = 15, head = new Int32Array(1 << HB).fill(-1), prev = new Int32Array(32768), p = 0;
    function hash(q) { return ((src[q] << 10) ^ (src[q + 1] << 5) ^ src[q + 2]) & ((1 << HB) - 1); }
    function ins(q) { if (q + 2 < n) { var h = hash(q); prev[q & 32767] = head[h]; head[h] = q; } }
    while (p < n) {
      var bl = 0, bd = 0;
      if (p + 2 < n) {
        var cand = head[hash(p)], depth = 24, max = Math.min(258, n - p);
        while (cand >= 0 && p - cand <= 32768 && depth--) {
          if (src[cand + bl] === src[p + bl]) { var l = 0; while (l < max && src[cand + l] === src[p + l]) l++; if (l > bl) { bl = l; bd = p - cand; if (l === max) break; } }
          var nx = prev[cand & 32767]; if (nx >= cand) break; cand = nx;
        }
      }
      if (bl >= 3) {
        var lc = LC[bl]; lit(257 + lc); put(bl - LBASE[lc], LEXT[lc]); var dc = DC[bd]; put(rev(dc, 5), 5); put(bd - DBASE[dc], DEXT[dc]);
        for (var k = 0; k < bl; k++) ins(p + k); p += bl;
      } else { lit(src[p]); ins(p); p++; }
    }
    lit(256); if (bitCnt) put(0, 8 - bitCnt);
    return out.slice(0, op);
  }

  root.XHost = { Buffer: XBuf, zlib: { inflateRawSync: inflateRawSync, deflateRawSync: deflateRawSync } };
  if (typeof module === 'object' && module.exports) module.exports = root.XHost;
})(typeof self !== 'undefined' ? self : this);
