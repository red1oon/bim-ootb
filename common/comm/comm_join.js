// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* comm_join.js — the JOIN LANE of bim-compiler prompts/ERPSecurity.md §24 (design B). OFF BY DEFAULT: nothing imports it yet.
 *   invite  = <space64>.<J22>   (J = 16 random bytes, base64url). A plain 64-hex invite = a classic space (parseInvite -> J null).
 *   the join lane is an opaquePipe whose lane key is HKDF(J): requests and responses are fixed-size, sealed, hash-named like every other carrier object. J is single-use (Invites.consume).
 *   the response carries the space's epoch keys wrapped to the invitee's DH key (ECDH -> HKDF -> AES-KW, as KEYGRANT); the MAIN lane key is HKDF(epoch key): it never travels in an invite and rotates with the epoch.
 *   sas(J, kid) = 6 digits both screens show (binds the invite to the requester's key; replaces the bare device code).
 *   ERPSecurity §31 (Witness: W-PQ): an invitee/member with a KEM key gets HYBRID entries (ML-KEM-768 secret beside ECDH in the HKDF, `kem_ct` per entry); without one, classic as before.
 */
(function (global) {
  'use strict';
  var TE = new TextEncoder(), TD = new TextDecoder();
  var KEM = (function () { var m = global.NobleMlKem; if (!m && typeof require === 'function') { try { m = require('../lib/noble-ml-kem.js'); } catch (e) { m = null; } } return m && m.ml_kem768 ? m : null; })();      // §35: the module ({ml_kem768, ml_kem1024}); null = lib absent
  // §35: the algorithm follows the key. 768 = base64 of 1184 B key / 1088 B ciphertext; 1024 = 1568 B / 1568 B. New devices get 1024.
  function _kemByPk(pk) { var n = String(pk || '').length; return !KEM ? null : n === 1580 ? KEM.ml_kem768 : n === 2092 ? (KEM.ml_kem1024 || null) : null; }
  function _ctBits(ct) { var n = String(ct || '').length; return n === 1452 ? 768 : n === 2092 ? 1024 : 0; }
  function _devBits(dev) { return dev && dev.kemAlg === 'ml-kem-1024' ? 1024 : 768; }
  function _kemOfDev(dev) { return !KEM ? null : _devBits(dev) === 1024 ? (KEM.ml_kem1024 || null) : KEM.ml_kem768; }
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
  async function _shaHex(t) { return Array.prototype.map.call(new Uint8Array(await _c().subtle.digest('SHA-256', TE.encode(String(t)))), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(''); }
  // kss/kct (§31): the ML-KEM-768 shared secret and its base64 ciphertext -> hybrid KEK (ikm = ECDH bits || kss, salt '-pq1', info + '|' + sha256(kct))
  async function _kek(priv, pubDhJwk, space, kid, kss, kct) {
    var C = _c(), pub = await C.subtle.importKey('jwk', { kty: pubDhJwk.kty, crv: pubDhJwk.crv, x: pubDhJwk.x, y: pubDhJwk.y }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    var ikm = new Uint8Array(await C.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256)), salt = 'bim-join-grant', info = space + '|' + kid;
    if (kss) { var both = new Uint8Array(64); both.set(ikm, 0); both.set(kss, 32); ikm = both; salt += _ctBits(kct) === 1024 ? '-pq2' : '-pq1'; info += '|' + await _shaHex(kct); }
    var hk = await C.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveKey']);
    return C.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode(salt), info: TE.encode(info) }, hk, { name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  }
  // epochRaw = { <epoch>: Uint8Array(32 raw AES-GCM key) } -> [{ epoch, wrapped, kem_ct? }]. inviteeKemPk (§31, base64) -> one ML-KEM encapsulation per entry (hybrid); absent -> classic
  async function wrapEpochKeys(adminDev, inviteeDhJwk, space, kid, epochRaw, inviteeKemPk) {
    var C = _c(), out = [], classic = null, K = inviteeKemPk ? _kemByPk(inviteeKemPk) : null, pq = !!K;
    for (var ep of Object.keys(epochRaw).map(Number).sort(function (a, b) { return a - b; })) {
      var key = await C.subtle.importKey('raw', epochRaw[ep], { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']), kek, ent = { epoch: ep };
      if (pq) { var e = K.encapsulate(unb64(inviteeKemPk)); ent.kem_ct = b64(e.cipherText); kek = await _kek(adminDev.dhPrivateKey, inviteeDhJwk, space, kid, e.sharedSecret, ent.kem_ct); }
      else kek = classic || (classic = await _kek(adminDev.dhPrivateKey, inviteeDhJwk, space, kid));
      ent.wrapped = b64(new Uint8Array(await C.subtle.wrapKey('raw', key, kek, 'AES-KW'))); out.push(ent); }
    return out;
  }
  var _kemSkMemo = new WeakMap();
  function _kemSk(dev) { var k = _kemSkMemo.get(dev); if (!k) { k = _kemOfDev(dev).keygen(dev.kemSeed).secretKey; _kemSkMemo.set(dev, k); } return k; }
  async function unwrapEpochKeys(inviteeDev, adminDhJwk, space, kid, wrapped) {
    var C = _c(), out = {}, classic = null;
    for (var w of wrapped) { var kek;
      if (w.kem_ct) { if (!KEM || !inviteeDev.kemSeed) throw new Error('hybrid entry: no KEM secret'); if (_ctBits(w.kem_ct) !== _devBits(inviteeDev)) throw new Error('hybrid entry: ciphertext size does not match my KEM key'); kek = await _kek(inviteeDev.dhPrivateKey, adminDhJwk, space, kid, _kemOfDev(inviteeDev).decapsulate(unb64(w.kem_ct), _kemSk(inviteeDev)), w.kem_ct); }
      else kek = classic || (classic = await _kek(inviteeDev.dhPrivateKey, adminDhJwk, space, kid));
      var key = await C.subtle.unwrapKey('raw', unb64(w.wrapped), kek, 'AES-KW', { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); out[w.epoch] = new Uint8Array(await C.subtle.exportKey('raw', key)); }
    return out;
  }
  // an epoch ring from raw keys -> lane keys NEWEST FIRST (what multiOpaquePipe wants)
  async function laneKeysFromEpochRaw(epochRaw) { var eps = Object.keys(epochRaw).map(Number).sort(function (a, b) { return b - a; }), out = []; for (var e of eps) out.push(await laneKeyFromEpoch(epochRaw[e])); return out; }
  // ── ROLLOVER (ERPSecurity §29): after an epoch rotation the admin writes a SIGNED note per remaining member UNDER THE OLD LANE, so a member that only holds the old lane can learn the new epoch key and derive the new lane.
  // (Found by the rotation drill: without it the REKEY/grant bundle is written under the NEW lane and the remaining members cannot read the bundle that carries their own new key.)
  // Name: s/<space>/rk/<epoch>/<to>/<from> (the author is in the name, so a forged note can sit beside the real one and never replace it). Signed by the author's device key; the reader accepts only a note whose author is a
  // NON-REVOKED device of the roster, and wraps/unwraps with that device's roster dh key (never a key named inside the note).
  function _canon(n) { var a = [n.space, n.epoch, n.to, n.from, n.wrapped]; if (n.kem_ct) a.push(n.kem_ct); return JSON.stringify(a); }      // §31: kem_ct is signed when present; a classic note canonicalises exactly as before
  function rkName(space, epoch, to, from) { return 's/' + space + '/rk/' + epoch + '/' + to + (from ? '/' + from : ''); }
  async function _signNote(dev, n) { return b64(new Uint8Array(await _c().subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, dev.privateKey, TE.encode(_canon(n))))); }
  async function _verifyNote(jwk, n) { try { var k = await _c().subtle.importKey('jwk', { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await _c().subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb64(n.sig), TE.encode(_canon(n))); } catch (e) { return false; } }
  // oldLanePipe = an opaque pipe over the lane of epoch-1; members = [{ kid, dh, kem? }] (non-revoked devices that must follow; kem = roster KEM key -> hybrid note, §31); rawNewEpochKey = the new epoch's raw key
  async function publishRollover(adminDev, oldLanePipe, space, epoch, rawNewEpochKey, members) {
    var n = 0; for (var m of members) { var w = (await wrapEpochKeys(adminDev, m.dh, space, m.kid, (function (o) { o[epoch] = rawNewEpochKey; return o; })({}), m.kem))[0], note = { space: space, epoch: epoch, to: m.kid, from: adminDev.kid, wrapped: w.wrapped }; if (w.kem_ct) note.kem_ct = w.kem_ct;
      note.sig = await _signNote(adminDev, note); await oldLanePipe.put(rkName(space, epoch, m.kid, adminDev.kid), TE.encode(JSON.stringify(note))); n++; } return n;
  }
  // have = { <epoch>: raw } (mutated: learned epochs are added); lanePipeFor(raw) -> async pipe over that epoch's lane; memberOf(kid) -> { jwk, dh } of a NON-REVOKED roster device, else null.
  // Returns [{ epoch, from } | { epoch, refused }]. verify:false is the witness's mutant (accept any note).
  async function pollRollover(dev, space, have, lanePipeFor, memberOf, o) {
    o = o || {}; var out = [];
    for (;;) {
      var eps = Object.keys(have).map(Number); if (!eps.length) break; var top = Math.max.apply(null, eps), pipe = await lanePipeFor(have[top]), names = await pipe.list(rkName(space, top + 1, dev.kid) + '/'), took = false;
      for (var nm of names) { var b = await pipe.get(nm); if (!b) continue; var note; try { note = JSON.parse(TD.decode(b)); } catch (e) { continue; }
        if (note.space !== space || note.epoch !== top + 1 || note.to !== dev.kid) continue;
        var who = memberOf(note.from); if (o.verify !== false && (!who || !(await _verifyNote(who.jwk, note)))) { out.push({ epoch: top + 1, refused: note.from.slice(0, 8) }); continue; }
        var dhOf = who ? who.dh : null; if (!dhOf) continue;
        try { var raw = await unwrapEpochKeys(dev, dhOf, space, dev.kid, [{ epoch: top + 1, wrapped: note.wrapped, kem_ct: note.kem_ct }]); have[top + 1] = raw[top + 1]; out.push({ epoch: top + 1, from: note.from.slice(0, 8) }); took = true; break; } catch (e) { out.push({ epoch: top + 1, refused: 'unwrap-failed ' + note.from.slice(0, 8) }); }
      }
      if (!took) break;
    }
    return out;
  }
  // the admin's invite book: J is single-use and expires; pending() lists only requests under an invite that is still open
  function Invites(clock) {
    var book = Object.create(null), now = clock || function () { return Date.now(); };
    return { create: function (ttlMs) { var J = newJ(); book[b64u(J)] = { J: J, until: now() + (ttlMs || 86400000) }; return J; },
      open: function () { var t = now(); return Object.keys(book).filter(function (k) { return book[k].until > t; }).map(function (k) { return book[k].J; }); },
      consume: function (J) { delete book[b64u(J)]; }, size: function () { return Object.keys(book).length; } };
  }
  var API = { newJ: newJ, makeInvite: makeInvite, parseInvite: parseInvite, joinLaneKey: joinLaneKey, laneKeyFromEpoch: laneKeyFromEpoch, laneKeysFromEpochRaw: laneKeysFromEpochRaw, sas: sas, wrapEpochKeys: wrapEpochKeys, unwrapEpochKeys: unwrapEpochKeys, Invites: Invites, b64u: b64u, unb64u: unb64u, publishRollover: publishRollover, pollRollover: pollRollover, rkName: rkName, pqAvailable: function () { return !!KEM; } };
  global.CommJoin = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
