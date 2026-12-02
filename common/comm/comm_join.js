// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* comm_join.js — the JOIN LANE of bim-compiler prompts/ERPSecurity.md §24 (design B). OFF BY DEFAULT: nothing imports it yet.
 *   invite  = <space64>.<J22>   (J = 16 random bytes, base64url). A plain 64-hex invite = a classic space (parseInvite -> J null).
 *   the join lane is an opaquePipe whose lane key is HKDF(J): requests and responses are fixed-size, sealed, hash-named like every other carrier object. J is single-use (Invites.consume).
 *   the response carries the space's epoch keys wrapped to the invitee's DH key (ECDH -> HKDF -> AES-KW, as KEYGRANT); the MAIN lane key is HKDF(epoch key): it never travels in an invite and rotates with the epoch.
 *   sas(J, kid) = 6 digits both screens show (binds the invite to the requester's key; replaces the bare device code).
 */
(function (global) {
  'use strict';
  var TE = new TextEncoder(), TD = new TextDecoder();
  function _c() { var c = global.crypto || (typeof require === 'function' ? require('crypto').webcrypto : null); if (!c || !c.subtle) throw new Error('comm_join: WebCrypto not available'); return c; }
  function b64u(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(t) { t = String(t).replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function unb64(t) { var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  async function hkdf(raw, label) { var C = _c(), k = await C.subtle.importKey('raw', raw, 'HKDF', false, ['deriveBits']); return new Uint8Array(await C.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode('bim-opaque-join'), info: TE.encode(label) }, k, 256)); }
  function newJ() { return _c().getRandomValues(new Uint8Array(16)); }
  function makeInvite(space, J) { return String(space) + '.' + b64u(J); }
  function parseInvite(t) {      // '#join=...' / a bare invite -> { space, J } ; J null = a classic 64-hex invite; null = not an invite
    t = String(t || '').trim().replace(/^.*#join=/, ''); var m = /^([0-9a-fA-F]{64})(?:\.([A-Za-z0-9_-]{22}))?$/.exec(t); if (!m) return null;
    return { space: m[1].toLowerCase(), J: m[2] ? unb64u(m[2]) : null };
  }
  async function joinLaneKey(J) { return hkdf(J, 'join-lane'); }
  async function laneKeyFromEpoch(rawEpochKey) { return hkdf(rawEpochKey, 'lane-v1'); }
  async function sas(J, kid) { var C = _c(), d = new Uint8Array(await C.subtle.digest('SHA-256', new Uint8Array(Array.from(J).concat(Array.from(TE.encode(String(kid))))))), n = ((d[0] << 24) >>> 0) + (d[1] << 16) + (d[2] << 8) + d[3]; return String(n % 1000000).padStart(6, '0'); }
  async function _kek(priv, pubDhJwk, space, kid) {
    var C = _c(), pub = await C.subtle.importKey('jwk', { kty: pubDhJwk.kty, crv: pubDhJwk.crv, x: pubDhJwk.x, y: pubDhJwk.y }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    var bits = await C.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256), hk = await C.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    return C.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode('bim-join-grant'), info: TE.encode(space + '|' + kid) }, hk, { name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  }
  // epochRaw = { <epoch>: Uint8Array(32 raw AES-GCM key) } -> [{ epoch, wrapped }]
  async function wrapEpochKeys(adminDev, inviteeDhJwk, space, kid, epochRaw) {
    var C = _c(), kek = await _kek(adminDev.dhPrivateKey, inviteeDhJwk, space, kid), out = [];
    for (var ep of Object.keys(epochRaw).map(Number).sort(function (a, b) { return a - b; })) { var key = await C.subtle.importKey('raw', epochRaw[ep], { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); out.push({ epoch: ep, wrapped: b64(new Uint8Array(await C.subtle.wrapKey('raw', key, kek, 'AES-KW'))) }); }
    return out;
  }
  async function unwrapEpochKeys(inviteeDev, adminDhJwk, space, kid, wrapped) {
    var C = _c(), kek = await _kek(inviteeDev.dhPrivateKey, adminDhJwk, space, kid), out = {};
    for (var w of wrapped) { var key = await C.subtle.unwrapKey('raw', unb64(w.wrapped), kek, 'AES-KW', { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); out[w.epoch] = new Uint8Array(await C.subtle.exportKey('raw', key)); }
    return out;
  }
  // an epoch ring from raw keys -> lane keys NEWEST FIRST (what multiOpaquePipe wants)
  async function laneKeysFromEpochRaw(epochRaw) { var eps = Object.keys(epochRaw).map(Number).sort(function (a, b) { return b - a; }), out = []; for (var e of eps) out.push(await laneKeyFromEpoch(epochRaw[e])); return out; }
  // the admin's invite book: J is single-use and expires; pending() lists only requests under an invite that is still open
  function Invites(clock) {
    var book = Object.create(null), now = clock || function () { return Date.now(); };
    return { create: function (ttlMs) { var J = newJ(); book[b64u(J)] = { J: J, until: now() + (ttlMs || 86400000) }; return J; },
      open: function () { var t = now(); return Object.keys(book).filter(function (k) { return book[k].until > t; }).map(function (k) { return book[k].J; }); },
      consume: function (J) { delete book[b64u(J)]; }, size: function () { return Object.keys(book).length; } };
  }
  var API = { newJ: newJ, makeInvite: makeInvite, parseInvite: parseInvite, joinLaneKey: joinLaneKey, laneKeyFromEpoch: laneKeyFromEpoch, laneKeysFromEpochRaw: laneKeysFromEpochRaw, sas: sas, wrapEpochKeys: wrapEpochKeys, unwrapEpochKeys: unwrapEpochKeys, Invites: Invites, b64u: b64u, unb64u: unb64u };
  global.CommJoin = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
