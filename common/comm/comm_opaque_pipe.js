// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* comm_opaque_pipe.js — D-1 of bim-compiler prompts/ERPSecurity.md §21: "the relay holds only pieces that mean nothing". OFF BY DEFAULT: nothing uses it unless a caller wraps a pipe.
 *   opaquePipe(base, { laneKey: Uint8Array(>=32), chunk?: 16384 })  -> a pipe with the SAME verbs as `base` (put / putIfAbsent / get / list / putMany, id, stats, ifAbsent).
 * What the carrier (base) then holds, for every logical object the store writes:
 *   - EVERY stored object is exactly `chunk` bytes (small ones padded with random bytes, large ones split): sizes carry no information.
 *   - NAMES are s/<space>/x/<hex HMAC-SHA256(nameKey, ...)>: no device key id, no author, no seq, no path of the logical name. (The 64-hex space id stays, it is the hash the carrier already routes by.)
 *   - CONTENT is sealed AES-GCM-256 with a key derived from laneKey, AAD = the object's own name. The logical name lives INSIDE the sealed header of chunk 0: so the plaintext identity ops (person names),
 *     timestamps, author / seq / frontier and audience lanes the relay used to show are all inside the seal.
 * list(prefix) cannot be computed from hashed names: it lists the carrier's opaque objects and OPENS the ones it has not seen (mapping physical -> logical is immutable). Cost: one get per unseen object.
 * opts.known (an object { <physical name>: <logical name | null> }) is that mapping: pass the SAME object back after a page reload (the host persists it) and only NEW objects are opened; the pipe fills it in place. It holds names (kids included) and lives only on the device that holds the key.
 * laneKey is a space-wide secret every device must hold BEFORE it can discover anything: it has to travel with the invite (not designed here). Whoever holds it sees names + timestamps (never content: that is the epoch key's job).
 * KNOWN RESIDUALS (stated, witnessed by W-SEC-9c/9d): a re-written logical name (a head) re-uses its chunk-0 name, so the carrier can see WHICH opaque object is re-written and how often; a tail of a re-put value is orphaned (not deleted);
 * the number of objects and the request timing still leak volume; a revoked member keeps laneKey until it is rotated (no rotation here).
 */
(function (global) {
  'use strict';
  var HEADER = 3 + 2 + 2 + 4 + 2 + 16, GCM_OVERHEAD = 12 + 16;
  function _sub() { var c = global.crypto || (typeof require === 'function' ? require('crypto').webcrypto : null); if (!c || !c.subtle) throw new Error('opaquePipe: WebCrypto not available'); return c; }
  function _hex(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += (u8[i] < 16 ? '0' : '') + u8[i].toString(16); return s; }
  var TE = new TextEncoder(), TD = new TextDecoder();

  function opaquePipe(base, opts) {
    opts = opts || {};
    var S = opts.chunk || 16384, lane = opts.laneKey;
    if (!(lane instanceof Uint8Array) || lane.length < 32) throw new Error('opaquePipe: opts.laneKey (Uint8Array, >= 32 bytes) is required');
    if (S < 1024) throw new Error('opaquePipe: chunk must be >= 1024');
    var C = _sub(), SUB = C.subtle, PLAIN = S - GCM_OVERHEAD, keys = null, known = opts.known || Object.create(null), stat = { chunksPut: 0, chunksGot: 0, opened: 0, badChunks: 0 };
    async function K() {
      if (keys) return keys;
      var hk = await SUB.importKey('raw', lane, 'HKDF', false, ['deriveKey']);
      var nameKey = await SUB.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode('bim-opaque-pipe'), info: TE.encode('name') }, hk, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
      var sealKey = await SUB.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode('bim-opaque-pipe'), info: TE.encode('seal') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      return (keys = { nameKey: nameKey, sealKey: sealKey });
    }
    function spaceOf(logical) { var m = /^s\/([0-9a-f]{64})\//.exec(String(logical)); return m ? 's/' + m[1] + '/x/' : 'x/'; }
    async function phys(logical, idx, digestHex) { var k = await K(); var mac = new Uint8Array(await SUB.sign('HMAC', k.nameKey, TE.encode(idx + '|' + logical + '|' + (idx ? digestHex : '')))); return spaceOf(logical) + _hex(mac); }
    async function seal(physName, plain) {
      var k = await K(), iv = C.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await SUB.encrypt({ name: 'AES-GCM', iv: iv, additionalData: TE.encode(physName) }, k.sealKey, plain));
      var out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12); return out;
    }
    async function open(physName, bytes) {
      if (!bytes || bytes.length !== S) return null;
      try { var k = await K(), pt = new Uint8Array(await SUB.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: TE.encode(physName) }, k.sealKey, bytes.subarray(12)));
        if (pt[0] !== 79 || pt[1] !== 80 || pt[2] !== 49) return null;         // 'OP1'
        var dv = new DataView(pt.buffer, pt.byteOffset, pt.byteLength), idx = dv.getUint16(3), total = dv.getUint16(5), dlen = dv.getUint32(7), nlen = dv.getUint16(11), dig = _hex(pt.subarray(13, 29)), p = 29, name = null;
        if (idx === 0) { name = TD.decode(pt.subarray(p, p + nlen)); p += nlen; }
        return { idx: idx, total: total, digest: dig, name: name, data: pt.subarray(p, p + dlen) };
      } catch (e) { stat.badChunks++; return null; }
    }
    async function frames(logical, payload) {        // -> [{ name, bytes }] each exactly S bytes; chunk 0 LAST in the returned order is the caller's job
      var nameB = TE.encode(logical), dig = new Uint8Array(await SUB.digest('SHA-256', payload)).subarray(0, 16), digestHex = _hex(dig);
      var cap0 = PLAIN - HEADER - nameB.length, cap1 = PLAIN - HEADER; if (cap0 < 1) throw new Error('opaquePipe: logical name too long for the chunk size');
      var n = 1 + (payload.length > cap0 ? Math.ceil((payload.length - cap0) / cap1) : 0), out = [], off = 0;
      for (var i = 0; i < n; i++) {
        var take = Math.min(i === 0 ? cap0 : cap1, payload.length - off), pt = C.getRandomValues(new Uint8Array(PLAIN)), dv = new DataView(pt.buffer), p = 29;   // random padding by construction
        pt[0] = 79; pt[1] = 80; pt[2] = 49; dv.setUint16(3, i); dv.setUint16(5, n); dv.setUint32(7, take); dv.setUint16(11, i === 0 ? nameB.length : 0); pt.set(dig, 13);
        if (i === 0) { pt.set(nameB, p); p += nameB.length; }
        pt.set(payload.subarray(off, off + take), p); off += take;
        var pn = await phys(logical, i, digestHex); out.push({ name: pn, bytes: await seal(pn, pt), idx: i });
      }
      return out;
    }
    async function put(logical, bytes) { var fr = await frames(logical, new Uint8Array(bytes)); for (var i = fr.length - 1; i >= 0; i--) { stat.chunksPut++; await base.put(fr[i].name, fr[i].bytes); } return true; }   // tails first, chunk 0 last
    async function putIfAbsent(logical, bytes) {
      var fr = await frames(logical, new Uint8Array(bytes));
      for (var i = fr.length - 1; i >= 1; i--) { stat.chunksPut++; await base.put(fr[i].name, fr[i].bytes); }        // tail names carry the payload digest: a losing writer's tails never overwrite the winner's
      stat.chunksPut++; return base.putIfAbsent(fr[0].name, fr[0].bytes);
    }
    async function putMany(entries) {
      var flat = []; for (var e of entries) { var fr = await frames(e.name, new Uint8Array(e.bytes)); for (var i = fr.length - 1; i >= 0; i--) flat.push({ name: fr[i].name, bytes: fr[i].bytes }); }
      stat.chunksPut += flat.length;
      if (typeof base.putMany === 'function') return base.putMany(flat);
      for (var f of flat) await base.put(f.name, f.bytes); return true;
    }
    async function get(logical) {
      var p0 = await phys(logical, 0, ''), b0 = await base.get(p0); if (!b0) return null; stat.chunksGot++;
      var c0 = await open(p0, b0); if (!c0 || c0.idx !== 0 || c0.name !== logical) return null;
      var parts = [c0.data];
      for (var i = 1; i < c0.total; i++) { var pn = await phys(logical, i, c0.digest), bt = await base.get(pn); if (!bt) return null; stat.chunksGot++; var ci = await open(pn, bt); if (!ci || ci.idx !== i || ci.digest !== c0.digest) return null; parts.push(ci.data); }
      var len = parts.reduce(function (a, x) { return a + x.length; }, 0), out = new Uint8Array(len), o = 0; parts.forEach(function (x) { out.set(x, o); o += x.length; });
      var dg = _hex(new Uint8Array(await SUB.digest('SHA-256', out)).subarray(0, 16)); if (dg !== c0.digest) { stat.badChunks++; return null; }
      return out;
    }
    async function list(prefix) {
      prefix = String(prefix || ''); var m = /^s\/([0-9a-f]{64})\//.exec(prefix), bp = m ? 's/' + m[1] + '/x/' : '';
      var names = (await base.list(bp)).filter(function (n) { return /(^|\/)x\/[0-9a-f]{64}$/.test(n); }), out = [];
      for (var n of names) {
        if (!(n in known)) { var b = await base.get(n); if (!b) continue; var c = await open(n, b); if (!c) continue; stat.opened++; known[n] = c.idx === 0 ? c.name : null; }   // an object that does not open is NOT cached: retried next list
        if (known[n] !== null && known[n].indexOf(prefix) === 0) out.push(known[n]);
      }
      return Array.from(new Set(out)).sort();
    }
    var api = { id: (base.id || 'pipe') + '+opaque', stats: base.stats, ifAbsent: base.ifAbsent, base: base, opaque: stat, chunk: S, put: put, putIfAbsent: putIfAbsent, get: get, list: list };
    if (typeof base.putMany === 'function') api.putMany = putMany;
    return api;
  }
  // multiOpaquePipe: the key RING version (rotation). laneKeys = [Uint8Array, ...] NEWEST FIRST, or a function returning that (sync or async; called on every operation, so a ring that grows is picked up).
  // Writes use the newest key; get / list try every key, newest first. A device that holds no key yet reads nothing (get null, list empty) and cannot write (throws).
  // putIfAbsent also checks the older keys first, so first-writer-wins holds across a rotation boundary.
  function multiOpaquePipe(base, opts) {
    opts = opts || {}; var provider = opts.laneKeys, insts = Object.create(null), S = opts.chunk || 16384, knownBy = opts.knownBy || {};   // knownBy: { <lane key id>: known-map }, persisted by the host
    async function keys() { var ks = typeof provider === 'function' ? await provider() : provider; return Array.isArray(ks) ? ks : []; }
    function inst(k) { var id = _hex(k); return insts[id] || (insts[id] = opaquePipe(base, { laneKey: k, chunk: S, known: knownBy[id] || (knownBy[id] = {}) })); }
    async function newest() { var ks = await keys(); if (!ks.length) throw new Error('multiOpaquePipe: no lane key yet (not admitted)'); return { head: inst(ks[0]), rest: ks.slice(1).map(inst) }; }
    var api = { id: (base.id || 'pipe') + '+opaque-ring', stats: base.stats, ifAbsent: base.ifAbsent, base: base, chunk: S,
      put: async function (n, b) { return (await newest()).head.put(n, b); },
      putIfAbsent: async function (n, b) { var x = await newest(); for (var o of x.rest) if ((await o.get(n)) !== null) return false; return x.head.putIfAbsent(n, b); },
      get: async function (n) { for (var k of await keys()) { var v = await inst(k).get(n); if (v !== null) return v; } return null; },
      list: async function (prefix) { var all = []; for (var k of await keys()) all = all.concat(await inst(k).list(prefix)); return Array.from(new Set(all)).sort(); },
      opened: function () { return Object.keys(insts).reduce(function (a, id) { return a + insts[id].opaque.opened; }, 0); } };   // objects this pipe had to OPEN (get + decrypt) since it was made
    if (typeof base.putMany === 'function') api.putMany = async function (e) { return (await newest()).head.putMany(e); };
    return api;
  }
  var API = { opaquePipe: opaquePipe, multiOpaquePipe: multiOpaquePipe };
  global.CommOpaquePipe = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
