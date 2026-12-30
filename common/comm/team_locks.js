// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// team_locks.js — the "locks" badge of each device in the team list: DISPLAY ONLY (bim-ootb prompts/SPEC_COORDINATION.md §C6, owner 2026-12-14 "Yes put that 2 badge in").
// Witness: W-PQ-BADGE (common/tests/witness_pq_badge.js). PURE (node + browser, UMD, window.TeamLocks). It reads the roster the store has ALREADY folded
// (CommRoster.fold -> {devices, grants, revokes, persons, epoch}) and derives, per device, the lock structure of the CURRENT key period's grant to it, as stored:
//   a grant that carries an ML-KEM ciphertext of the size of the device's own ML-KEM key  -> 2 locks (ML-KEM + ECDH, bim-compiler prompts/ERPSecurity.md §31/§35)
//   a grant with no ML-KEM ciphertext                                                     -> 1 lock (classical ECDH)
//   anything else (a ciphertext whose size does not match the key, no grant of the current period) -> no badge claim: "not checked" with the reason
// It never generates, grants, signs, decrypts or sends anything, and it never says a lock it has not read from the stored grant. No "quantum-safe" wording (ERPSecurity Limits).
// API: locksOf(roster, opts?:{ selfKid }) -> { epoch, adminNote|null, devices:[{ kid, person, revoked, kemBits:0|768|1024, grantBits:0|768|1024|null, locks:2|1|null, badge, why }] }
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.TeamLocks = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // sizes of the stored base64 text (comm_roster.js kemOf / kemCtOk / kemBits: ML-KEM-768 key 1,184 B, ciphertext 1,088 B; ML-KEM-1024 key and ciphertext 1,568 B)
  function bitsOfKey(t) { var n = typeof t === 'string' ? t.length : 0; return n === 1580 ? 768 : n === 2092 ? 1024 : 0; }
  function bitsOfCt(t) { var n = typeof t === 'string' ? t.length : 0; return n === 1452 ? 768 : n === 2092 ? 1024 : 0; }
  function isAdmin(R, kid) {
    var d = R.devices && R.devices[kid], p = d && R.persons ? R.persons[d.person] : null, h = p && p.hist && p.hist.length ? p.hist[p.hist.length - 1] : null;
    return !!(h && h.comm_admin);
  }
  function locksOf(R, opts) {
    opts = opts || {};
    var ep = R && R.epoch || 0, out = { epoch: ep, adminNote: null, devices: [] };
    if (!R || !R.devices) return out;
    var kids = Object.keys(R.devices).sort();
    kids.forEach(function (kid) {
      var d = R.devices[kid], revoked = !!(R.revokes && R.revokes[kid] != null), kb = bitsOfKey(d.kem);
      var gs = (R.grants || []).filter(function (g) { return g.epoch === ep && g.kid === kid && !g.aud; });
      var row = { kid: kid, person: d.person, revoked: revoked, kemBits: kb, grantBits: null, locks: null, badge: '', why: null };
      if (revoked) { row.badge = 'removed'; row.why = 'revoked'; }
      else if (!ep) { row.badge = 'not checked'; row.why = 'the team has no key period (not encrypted)'; }
      else if (!gs.length && R.holdersAll && R.holdersAll[ep] && R.holdersAll[ep][kid]) { row.badge = 'made key period ' + ep + ' (holds it, no grant)'; row.why = null; }
      else if (!gs.length) { row.badge = 'not checked'; row.why = 'no grant of key period ' + ep + ' to this device yet'; }
      else {
        // every grant of the current period to this device must show the same structure; one classic grant is enough to say 1 lock
        var cls = gs.filter(function (g) { return g.kem_ct == null; }).length, cts = gs.filter(function (g) { return g.kem_ct != null; }).map(function (g) { return bitsOfCt(g.kem_ct); });
        if (cls) { row.grantBits = 0; row.locks = 1; }
        else if (cts.every(function (b) { return b && b === kb; })) { row.grantBits = kb; row.locks = 2; }
        else { row.badge = 'not checked'; row.why = 'the grant\'s ML-KEM part does not match this device\'s key'; }
        if (row.locks === 2) row.badge = kb === 1024 ? '2 locks · ML-KEM-1024 + ECDH' : '2 locks · ML-KEM-768';
        else if (row.locks === 1) row.badge = kb ? '1 lock (classical) — this device has an ML-KEM key; a new key period locks it twice' : '1 lock (classical) — upgrades on next visit';
      }
      out.devices.push(row);
    });
    // limit 2 of docs/PostQuantumSecurity.md: a key period granted before the upgrade stays classical; only a NEW key period (pqRotate) locks new data twice
    var stale = out.devices.filter(function (r) { return r.locks === 1 && r.kemBits; }).length;
    if (stale && opts.selfKid && isAdmin(R, opts.selfKid)) out.adminNote = 'The current key period ' + ep + ' was granted before ' + stale + ' device(s) got their ML-KEM key: start a new key period to lock new data twice.';
    return out;
  }
  return { locksOf: locksOf, bitsOfKey: bitsOfKey, bitsOfCt: bitsOfCt };
});
