#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — W-PQ-BADGE (bim-ootb prompts/SPEC_COORDINATION.md §C6; lane: bim-compiler prompts/ERPSecurity.md §31-§35). READ THE LOG (§PQB lines); the exit code is not evidence.
 * ISSUE: keys are never shown ("Nothing changes on screen", bim-compiler docs/PostQuantumSecurity.md), so a user cannot see whether a device's key is locked twice.
 * The badge (common/comm/team_locks.js) is DISPLAY ONLY: it reads the roster the REAL engine folded and must equal the lock structure of the stored grant.
 * Real engine (common/comm/*, unmodified), real WebCrypto, vendored ML-KEM, sql.js, in-memory carrier. Four devices besides the founder:
 *   N  enrolled with an ML-KEM-1024 key          -> its grant must carry a 1024-size ML-KEM ciphertext -> "2 locks · ML-KEM-1024 + ECDH"
 *   O  enrolled with an ML-KEM-768 key (older)   -> 768-size ciphertext                                -> "2 locks · ML-KEM-768"
 *   C  enrolled with no ML-KEM key               -> classic grant                                      -> "1 lock (classical) — upgrades on next visit"
 *   U  enrolled with no key, then publishes its own (KEMKEY) at a visit: its CURRENT period grant stays classic -> 1 lock, and the admin sees the
 *      "start a new key period" note (limit 2 of the guide); a non-admin does not.
 * ORACLE: the KEYGRANT envelopes read straight from the store's op table (cl_op), not the roster: per device, the kem_ct length of its grant of the newest epoch.
 *   B1 every badge's lock count + ML-KEM level equals the oracle's (X of N devices, the founder included: it grants the key to itself)
 *   B3 admin note shown to the admin, not to a non-admin                             B4 after pqRotate (admin, explicit) U's new grant is hybrid -> its badge says 2 locks
 *   F1 FALSIFIER: the ML-KEM part stripped from N's grant in a copy of the roster -> N's badge drops to 1 lock (a badge that ignored the grant would stay at 2)
 * Verdict §PQB-VERDICT PASS | FAIL | INCONCLUSIVE.   Run: node common/tests/witness_pq_badge.js | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), nodeCrypto = require('crypto');
var TREE = path.join(__dirname, '..', '..'), initSqlJs;
try { initSqlJs = require(process.env.SQLJS_DIR || 'sql.js'); } catch (e) { console.log('§PQB-VERDICT INCONCLUSIVE sql.js is not installed (set SQLJS_DIR)'); process.exit(2); }
var judged = 0, fails = 0;
function ok(id, text, c, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §PQB-' + id + ' ' + text + (d ? ' - ' + d : '')); return c; }
var STORE = require(path.join(TREE, 'common', 'comm', 'comm_store.js')), PIPE = require(path.join(TREE, 'common', 'comm', 'comm_pipe.js'));
var TL = null; try { TL = require(path.join(TREE, 'common', 'comm', 'team_locks.js')); } catch (e) { TL = null; }
var KEM = globalThis.NobleMlKem || require(path.join(TREE, 'common', 'lib', 'noble-ml-kem.js'));
function b64(u8) { return Buffer.from(u8).toString('base64'); }
function grantsOf(S, epoch) {   // the oracle: KEYGRANT envelopes as stored (cl_op), not the roster's reading of them
  var r = S.db.exec("SELECT envelope FROM cl_op WHERE op_type='KEYGRANT'"), out = {};
  (r.length ? r[0].values : []).forEach(function (v) { var p = JSON.parse(v[0]).body.params; if (p.epoch !== epoch || p.aud) return; var n = p.kem_ct ? p.kem_ct.length : 0;
    (out[p.kid] = out[p.kid] || []).push(n === 2092 ? 1024 : n === 1452 ? 768 : n ? -1 : 0); });
  return out;
}
(async function () {
  var SQL = await initSqlJs();
  if (!TL) { ok('B0', 'common/comm/team_locks.js exists (the badge)', false, 'not on disk: no device shows its locks'); console.log('§PQB-VERDICT FAIL judged=' + judged + ' fails=' + fails); process.exit(1); }
  var mk = async function () { var d = await STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); return d; };
  var H = await mk(), N = await mk(), O = await mk(), C = await mk(), U = await mk(), relay = PIPE.memPipe('pqb');
  if (!H.kemPub || H.kemAlg !== 'ml-kem-1024') { console.log('§PQB-VERDICT INCONCLUSIVE the engine made no ML-KEM-1024 key (lib missing?)'); process.exit(2); }
  var s768 = new Uint8Array(nodeCrypto.randomBytes(64)); O.kemSeed = s768; O.kemPub = b64(KEM.ml_kem768.keygen(s768).publicKey); delete O.kemAlg;   // an older device: a 768 key (§35)
  [C, U].forEach(function (d) { delete d.kemSeed; delete d.kemPub; delete d.kemAlg; });
  var sp = await STORE.newSpace('pqb', H, H.person_uu, 'HQ', 102, { plan: 'pos' });
  var open = function (dev) { return STORE.open(new SQL.Database(), { SQL: SQL, space: sp.space, self: dev, access: function () { return { allowed: true }; }, log: function () {} }); };
  var SH = open(H); await SH.genesis(sp.params); await SH.setPolicy({ epoch: 1, visit_ms: 600000 });
  for (var d of [N, O, C, U]) { await SH.addPerson({ person_uu: d.person_uu, name: 'dev', ad_role_id: 200, comm_admin: false }); await SH.enroll(d.kid, d.pubJwk, d.person_uu, d.dhPubJwk, d.kemPub); }
  await SH.sync(relay); var SU = open(U); await SU.sync(relay); await SH.sync(relay);
  STORE.ensureKem(U); await SU.sync(relay); await SH.sync(relay);   // U publishes its own key (KEMKEY) at its next visit: its current grant stays classic
  var R = (await SH.order()).roster, ep = R.epoch, G = grantsOf(SH, ep);
  console.log('§PQB-WORLD epoch=' + ep + ' devices=' + Object.keys(R.devices).length + ' oracle=' + JSON.stringify(Object.keys(G).map(function (k) { return k.slice(0, 8) + ':' + G[k].join('/'); })));
  var L = TL.locksOf(R, { selfKid: H.kid }), by = {}; L.devices.forEach(function (r) { by[r.kid] = r; });
  L.devices.forEach(function (r) { console.log('§PQB-BADGE kid=' + r.kid.slice(0, 8) + ' locks=' + r.locks + ' kemBits=' + r.kemBits + ' grantBits=' + r.grantBits + ' badge="' + r.badge + '"'); });
  var want = {}; want[H.kid] = [2, 1024, '2 locks · ML-KEM-1024 + ECDH']; want[N.kid] = [2, 1024, '2 locks · ML-KEM-1024 + ECDH']; want[O.kid] = [2, 768, '2 locks · ML-KEM-768']; want[C.kid] = [1, 0, '1 lock (classical) — upgrades on next visit']; want[U.kid] = [1, 0, null];
  var n = 0, x = 0, why = [];
  Object.keys(want).forEach(function (k) {
    n++; var g = G[k] || [], oracleLocks = g.length && g.every(function (b) { return b > 0; }) ? 2 : g.length ? 1 : null, oracleBits = oracleLocks === 2 ? g[0] : 0, r = by[k];
    var good = !!r && r.locks === oracleLocks && (r.grantBits || 0) === oracleBits && r.locks === want[k][0] && (want[k][2] == null || r.badge === want[k][2]);
    if (good) x++; else why.push(k.slice(0, 8) + ' oracle=' + oracleLocks + '@' + oracleBits + ' badge=' + (r && r.locks) + '@' + (r && r.grantBits) + ' "' + (r && r.badge) + '"');
  });
  ok('B1', 'each device\'s badge equals the lock structure of its stored grant: ' + x + ' of ' + n, x === n && n === 5, why.join('; '));
  var Lnon = TL.locksOf(R, { selfKid: N.kid });
  ok('B3', 'the "start a new key period" note shows for the admin (U has a key, its grant is classical) and not for a non-admin', !!L.adminNote && !Lnon.adminNote, 'admin="' + L.adminNote + '" nonAdmin=' + Lnon.adminNote);
  // F1 falsifier: strip the ML-KEM part of N's grant in a COPY of the roster
  var R2 = JSON.parse(JSON.stringify(R)); R2.grants.forEach(function (g) { if (g.kid === N.kid && g.epoch === ep) delete g.kem_ct; });
  var f = TL.locksOf(R2, { selfKid: H.kid }).devices.filter(function (r) { return r.kid === N.kid; })[0];
  ok('F1', 'FALSIFIER: N\'s grant with its ML-KEM part stripped -> its badge drops to 1 lock', !!f && f.locks === 1, f && f.badge);
  // B4: the admin's explicit new key period: U's new grant is hybrid -> 2 locks
  await SH.pqRotate(); await SH.sync(relay);
  var R3 = (await SH.order()).roster, G3 = grantsOf(SH, R3.epoch), u3 = TL.locksOf(R3, { selfKid: H.kid }).devices.filter(function (r) { return r.kid === U.kid; })[0];
  ok('B4', 'after pqRotate (epoch ' + R3.epoch + ') U\'s grant carries a 1024 ciphertext and its badge says 2 locks', !!u3 && u3.locks === 2 && (G3[U.kid] || []).every(function (b) { return b === 1024; }) && (G3[U.kid] || []).length > 0, u3 && u3.badge);
  console.log('§PQB-VERDICT ' + (judged === 0 ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' fails=' + fails);
  process.exit(fails ? 1 : 0);
})().catch(function (e) { console.log('§PQB-VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
