#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — W-PQ (bim-compiler prompts/ERPSecurity.md §31). READ THE LOG (§PQ lines); the exit code is not evidence.
 * ISSUE: every epoch key on the relay travelled wrapped by static ECDH P-256 only, stored on the carrier for years: "harvest now, decrypt later" - a copy of the carrier taken
 * today opens every op once P-256 falls. §31 makes the grant HYBRID (ML-KEM-768 secret beside the ECDH bits in the HKDF). Real engine (common/comm), real WebCrypto, vendored
 * noble ML-KEM, sql.js, in-memory carrier.
 *   PQ1 founder + an enrolled device, both with KEM keys: EVERY KEYGRANT to a KEM device carries kem_ct (denominator = those grants; VACUOUS if 0)
 *   PQ2 the harvest test: an attacker holding the recipient's ECDH PRIVATE key (= P-256 broken) and the grant opens NO hybrid grant, by the classic formula, the hybrid formula
 *       without the KEM secret, or a zero KEM secret. CONTROL: the same attacker DOES open a classic grant (the test can see a break)
 *   PQ3 the hybrid device folds the founder's ledger (order + verdicts equal) and holds the epoch key (reading is not broken)
 *   PQ4 mixed space: a device with no KEM key gets classic grants; the engine's `§PQ_GRANT mode=classic` lines for it == its classic grants on the carrier
 *   PQ5 a hybrid grant with its kem_ct swapped for another VALID ciphertext to the same device does not open (CONTROL: the original opens); the roster refuses a malformed kem_ct
 *   PQ6 join lane + rollover: hybrid entries for a KEM invitee open for it and not for the ECDH-only attacker; a hybrid rollover note verifies + opens; its kem_ct is signed
 *       (swapped -> refused); an old CLASSIC note still verifies + opens (back-compat)
 *   PQ7 (§35) mixed levels: new devices hold ML-KEM-1024 keys, a device made before holds 768; both open their hybrid grants, the harvest attacker opens neither
 *   PQ8 (§35) a grant whose ciphertext size does not match its recipient's key is refused by the roster, and the recipient's unwrap refuses it too
 * Mutants (a mutated COPY of common/comm, never the product): M1 the KEK drops the ML-KEM secret -> PQ2 must FAIL; M2 the sender ignores the recipient's KEM key -> PQ1 must FAIL.
 * Cost: §PQ_COST bytes per KEYGRANT op classic vs hybrid, encapsulate / decapsulate ms, join-response bytes.
 * Verdict §PQ-VERDICT PASS | FAIL | INCONCLUSIVE.   Run: SQLJS_DIR=<sql.js dir> node common/tests/witness_pq_keygrant.js [bim-ootb dir] | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), os = require('os'), nodeCrypto = require('crypto');
var TREE = path.resolve(process.argv[2] && !/^--/.test(process.argv[2]) ? process.argv[2] : path.join(__dirname, '..', '..'));
var SQLJS = process.env.SQLJS_DIR || (fs.existsSync(path.join(TREE, 'tests/node_modules/sql.js')) ? path.join(TREE, 'tests/node_modules/sql.js') : 'sql.js'), initSqlJs;
try { initSqlJs = require(SQLJS); } catch (e) { console.log('§PQ-VERDICT INCONCLUSIVE sql.js is not installed (set SQLJS_DIR or run `cd ' + TREE + '/tests && npm install`)'); process.exit(2); }
var COMM = path.join(TREE, 'common', 'comm'), LIB = path.join(TREE, 'common', 'lib', 'noble-ml-kem.js');
if (!fs.existsSync(LIB)) { console.log('§PQ-VERDICT INCONCLUSIVE ' + LIB + ' missing: nothing to judge'); process.exit(2); }
var KEMM = require(LIB), KEM = KEMM.ml_kem768, PIPE = require(path.join(COMM, 'comm_pipe.js')), SQL, judged = 0, fails = 0;
var TE = new TextEncoder(), sub = globalThis.crypto.subtle;
function ok(id, text, c, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §PQ-' + id + ' ' + text + (d ? ' - ' + d : '')); return c; }
function b64(u8) { return Buffer.from(u8).toString('base64'); } function unb64(t) { return new Uint8Array(Buffer.from(String(t), 'base64')); }
function kemFor(pk) { return String(pk).length === 2092 ? KEMM.ml_kem1024 : KEMM.ml_kem768; }
function hex(u8) { return Buffer.from(u8).toString('hex'); }
async function shaHex(t) { return hex(new Uint8Array(await sub.digest('SHA-256', TE.encode(String(t))))); }

// a COPY of common/comm (+ the lib) with one textual mutation, so a mutant never touches the product files
function engineAt(mut) {
  if (!mut) return { STORE: require(path.join(COMM, 'comm_store.js')), JOIN: require(path.join(COMM, 'comm_join.js')), tag: 'product' };
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'wpq-')), cd = path.join(d, 'comm'); fs.mkdirSync(cd); fs.mkdirSync(path.join(d, 'lib'));
  fs.readdirSync(COMM).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) { fs.copyFileSync(path.join(COMM, f), path.join(cd, f)); });
  fs.copyFileSync(LIB, path.join(d, 'lib', 'noble-ml-kem.js'));
  var f = path.join(cd, 'comm_store.js'), s = fs.readFileSync(f, 'utf8'), n = s.split(mut.from).length - 1;
  if (n !== 1) throw new Error('mutant ' + mut.tag + ': anchor found ' + n + ' times (needs exactly 1)');
  fs.writeFileSync(f, s.replace(mut.from, mut.to));
  return { STORE: require(f), JOIN: require(path.join(cd, 'comm_join.js')), tag: mut.tag, dir: d };
}
var M1 = { tag: 'M1', from: 'both.set(kss, ikm.length); ikm = both;', to: 'both.set(kss, ikm.length); ikm = ikm;' };          // the KEM secret never reaches the HKDF
var M2 = { tag: 'M2', from: "var w = await _grantWrap(key, self.dhPrivateKey, dhJwk, space, epoch, self.kid, kid, aud, kemPk);", to: "var w = await _grantWrap(key, self.dhPrivateKey, dhJwk, space, epoch, self.kid, kid, aud, null);" };   // the sender ignores the recipient's KEM key

// the attacker: holds the recipient's ECDH private key (P-256 assumed broken) and the public grant; it does NOT hold the ML-KEM secret
async function attackerOpens(dhPriv, granterDh, space, g) {
  var pub = await sub.importKey('jwk', { kty: 'EC', crv: 'P-256', x: granterDh.x, y: granterDh.y }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  var bits = new Uint8Array(await sub.deriveBits({ name: 'ECDH', public: pub }, dhPriv, 256)), info = space + '|' + g.epoch + '|' + g.from_kid + '|' + g.kid + (g.aud ? '|' + g.aud : '');
  var tries = [{ how: 'classic formula', ikm: bits, salt: 'bim-comm-keygrant', info: info }];
  if (g.kem_ct) { var ih = info + '|' + await shaHex(g.kem_ct), z = new Uint8Array(64); z.set(bits, 0);
    tries.push({ how: 'hybrid formula, ECDH bits only', ikm: bits, salt: 'bim-comm-keygrant-pq1', info: ih }, { how: 'hybrid formula, zero KEM secret', ikm: z, salt: 'bim-comm-keygrant-pq1', info: ih },
      { how: 'hybrid-1024 formula, ECDH bits only', ikm: bits, salt: 'bim-comm-keygrant-pq2', info: ih }, { how: 'hybrid-1024 formula, zero KEM secret', ikm: z, salt: 'bim-comm-keygrant-pq2', info: ih }); }
  for (var t of tries) {
    var hk = await sub.importKey('raw', t.ikm, 'HKDF', false, ['deriveKey']), kek = await sub.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode(t.salt), info: TE.encode(t.info) }, hk, { name: 'AES-KW', length: 256 }, false, ['unwrapKey']);
    try { var k = await sub.unwrapKey('raw', unb64(g.wrapped), kek, 'AES-KW', { name: 'AES-GCM', length: 256 }, true, ['encrypt']); return { opened: true, how: t.how, raw: new Uint8Array(await sub.exportKey('raw', k)) }; } catch (e) { /* AES-KW integrity check refused this KEK */ }
  }
  return { opened: false, tried: tries.length };
}
function grantsIn(S) { var r = S.db.exec("SELECT envelope, length(envelope) FROM cl_op WHERE op_type='KEYGRANT'"); return r.length ? r[0].values.map(function (v) { var e = JSON.parse(v[0]); return Object.assign({ bytes: v[1], from_kid: e.author }, e.body.params); }) : []; }
async function fold(S) { var L = await S.order(), v = {}; L.order.forEach(function (h) { v[h] = (L.verdict[h] || {}).verdict || 'MERGED'; }); return { order: L.order.slice(), verdict: v }; }

// one world: founder H (KEM), device B (KEM), device C (NO KEM key); classic memPipe carrier
async function world(E) {
  var logs = [], devs = [];
  for (var i = 0; i < 3; i++) { var d = await E.STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); devs.push(d); }
  var H = devs[0], B = devs[1], C = devs[2]; delete C.kemSeed; delete C.kemPub; delete C.kemAlg;
  var D = await E.STORE.newDevice(); D.person_uu = nodeCrypto.randomUUID(); var dSeed = new Uint8Array(nodeCrypto.randomBytes(64)); D.kemSeed = dSeed; delete D.kemAlg; D.kemPub = Buffer.from(KEMM.ml_kem768.keygen(dSeed).publicKey).toString('base64');   // a device made before §35: a 768 key
  function open(dev, lg) { return E.STORE.open(new SQL.Database(), { SQL: SQL, space: sp.space, self: dev, access: function () { return { allowed: true }; }, log: lg || function () {} }); }
  var sp = await E.STORE.newSpace('pq', H, H.person_uu, 'HQ', 102, { plan: 'pos' }), relay = PIPE.memPipe('pq');
  var SH = open(H, function (l) { logs.push(String(l)); }); await SH.genesis(sp.params); await SH.setPolicy({ epoch: 1, visit_ms: 600000 });
  await SH.addPerson({ person_uu: B.person_uu, name: 'B', ad_role_id: 200, comm_admin: false }); await SH.enroll(B.kid, B.pubJwk, B.person_uu, B.dhPubJwk, B.kemPub);
  await SH.addPerson({ person_uu: C.person_uu, name: 'C', ad_role_id: 200, comm_admin: false }); await SH.enroll(C.kid, C.pubJwk, C.person_uu, C.dhPubJwk, C.kemPub);
  await SH.addPerson({ person_uu: D.person_uu, name: 'D', ad_role_id: 200, comm_admin: false }); await SH.enroll(D.kid, D.pubJwk, D.person_uu, D.dhPubJwk, D.kemPub);
  for (var k = 0; k < 3; k++) await SH.author({ target: { table: 'c_order', uu: nodeCrypto.randomUUID() }, intent: 'K2', body: { op_type: 'CRUD_CREATE', params: { fields: { documentno: 'PQ-' + k, grandtotal: 100 + k, ad_client_id: 11, ad_org_id: 0 } } } });
  await SH.sync(relay); var SB = open(B), SC = open(C), SD = open(D); await SB.sync(relay); await SC.sync(relay); await SD.sync(relay); await SH.sync(relay); await SB.sync(relay); await SC.sync(relay); await SD.sync(relay);
  return { E: E, sp: sp, relay: relay, H: H, B: B, C: C, D: D, SH: SH, SB: SB, SC: SC, SD: SD, logs: logs, grants: grantsIn(SB) };      // the grants AS RECEIVED by B over the carrier
}
async function pq1(w) { var toKem = w.grants.filter(function (g) { return g.kid === w.B.kid || g.kid === w.H.kid || g.kid === w.D.kid; }); return { n: toKem.length, hybrid: toKem.filter(function (g) { return !!g.kem_ct; }).length }; }
async function pq2(w) {
  var hy = w.grants.filter(function (g) { return (g.kid === w.B.kid || g.kid === w.D.kid) && g.kem_ct; }), opened = [];
  for (var g of hy) { var a = await attackerOpens(g.kid === w.B.kid ? w.B.dhPrivateKey : w.D.dhPrivateKey, w.H.dhPubJwk, w.sp.space, g); if (a.opened) opened.push(a.how); }
  var cl = w.grants.filter(function (g) { return g.kid === w.C.kid && !g.kem_ct; }), ctl = cl.length ? await attackerOpens(w.C.dhPrivateKey, w.H.dhPubJwk, w.sp.space, cl[0]) : { opened: false };
  return { n: hy.length, opened: opened, controlN: cl.length, control: ctl.opened };
}

(async function () {
  SQL = await initSqlJs();
  console.log('§PQ-ENV node=' + process.version + ' lib=' + path.relative(TREE, LIB) + ' sha256=' + hex(nodeCrypto.createHash('sha256').update(fs.readFileSync(LIB)).digest()).slice(0, 16));
  var E = engineAt(null), w = await world(E), R = (await w.SH.order()).roster;
  console.log('§PQ-WORLD grants_on_carrier=' + w.grants.length + ' ops_H=' + (await w.SH.order()).order.length + ' roster_kem H/B/C=' + !!R.devices[w.H.kid].kem + '/' + !!R.devices[w.B.kid].kem + '/' + !!R.devices[w.C.kid].kem);
  if (!w.grants.length) { console.log('§PQ-VERDICT INCONCLUSIVE no KEYGRANT reached the carrier: nothing was judged (VACUOUS)'); process.exit(2); }
  // PQ1
  var p1 = await pq1(w);
  if (!p1.n) { console.log('§PQ-VERDICT INCONCLUSIVE no grant to a KEM device: PQ1 is VACUOUS'); process.exit(2); }
  ok('PQ1', 'every KEYGRANT to a device with a KEM key carries kem_ct', p1.hybrid === p1.n, p1.hybrid + ' of ' + p1.n + ' hybrid');
  // PQ2
  var p2 = await pq2(w);
  ok('PQ2', 'harvest: ECDH private key + carrier opens NO hybrid grant (5 formulas tried each); CONTROL the same attacker opens a classic grant', p2.n > 0 && p2.opened.length === 0 && p2.control,
    'hybrid grants ' + p2.n + ', opened ' + p2.opened.length + (p2.opened.length ? ' via ' + p2.opened.join(',') : '') + '; control classic grants ' + p2.controlN + ', opened ' + p2.control);
  // PQ3
  var fH = await fold(w.SH), fB = await fold(w.SB), ringB = await w.SB.keyring(), sealedB = w.SB.db.exec('SELECT count(*) FROM cl_sealed')[0].values[0][0];
  ok('PQ3', 'the hybrid device folds the founder\'s ledger (order + verdicts equal), holds epoch 1, nothing left sealed', JSON.stringify(fH) === JSON.stringify(fB) && !!ringB[1] && sealedB === 0, 'ops ' + fB.order.length + '/' + fH.order.length + ', epochs ' + Object.keys(ringB).join(',') + ', sealed ' + sealedB);
  var fC = await fold(w.SC), ringC = await w.SC.keyring();
  ok('PQ3b', 'the classic device (no KEM key) still folds the same ledger and holds epoch 1 (no regression for old devices)', JSON.stringify(fH) === JSON.stringify(fC) && !!ringC[1], 'ops ' + fC.order.length);
  // PQ4
  var clC = w.grants.filter(function (g) { return g.kid === w.C.kid && !g.kem_ct; }).length, hyC = w.grants.filter(function (g) { return g.kid === w.C.kid && g.kem_ct; }).length;
  var logC = w.logs.filter(function (l) { return /§PQ_GRANT mode=classic/.test(l) && l.indexOf('to=' + w.C.kid.slice(0, 12)) >= 0 && /reason=recipient-no-kem/.test(l); }).length;
  ok('PQ4', 'a device with no KEM key gets classic grants and every one is logged (§PQ_GRANT mode=classic reason=recipient-no-kem)', clC > 0 && hyC === 0 && logC === clC, 'classic grants to C ' + clC + ', hybrid ' + hyC + ', log lines ' + logC);
  // PQ5
  var g5 = w.grants.filter(function (g) { return g.kid === w.B.kid && g.kem_ct; })[0], T = E.STORE._t, okOrig = false, okSwap = false;
  try { await T.unwrap(g5.wrapped, w.B.dhPrivateKey, w.H.dhPubJwk, w.sp.space, g5.epoch, g5.from_kid, g5.kid, g5.aud, g5.kem_ct, w.B); okOrig = true; } catch (e) {}
  var swapCt = b64(kemFor(w.B.kemPub).encapsulate(unb64(w.B.kemPub)).cipherText);
  try { await T.unwrap(g5.wrapped, w.B.dhPrivateKey, w.H.dhPubJwk, w.sp.space, g5.epoch, g5.from_kid, g5.kid, g5.aud, swapCt, w.B); okSwap = true; } catch (e) {}
  var kemOf = require(path.join(COMM, 'comm_roster.js')).kemOf, badPk = [w.B.kemPub.slice(1), w.B.kemPub + 'A', '', null, 42].filter(kemOf).length;
  ok('PQ5', 'a valid but SWAPPED kem_ct does not open the grant (CONTROL: the original opens); a malformed KEM key is not a roster key', okOrig && !okSwap && badPk === 0 && kemOf(w.B.kemPub) === w.B.kemPub, 'original ' + okOrig + ', swapped ' + okSwap + ', malformed accepted ' + badPk);
  // PQ6 join lane + rollover
  var J = E.JOIN, NEW = await E.STORE.newDevice(), raw = { 1: new Uint8Array(nodeCrypto.randomBytes(32)), 2: new Uint8Array(nodeCrypto.randomBytes(32)) };
  var ents = await J.wrapEpochKeys(w.H, NEW.dhPubJwk, w.sp.space, NEW.kid, raw, NEW.kemPub), back = await J.unwrapEpochKeys(NEW, w.H.dhPubJwk, w.sp.space, NEW.kid, ents);
  var stolen = { dhPrivateKey: NEW.dhPrivateKey }, sOpen = 0; for (var en of ents) { try { await J.unwrapEpochKeys(stolen, w.H.dhPubJwk, w.sp.space, NEW.kid, [{ epoch: en.epoch, wrapped: en.wrapped }]); sOpen++; } catch (e) {} }
  var resBytes = Buffer.byteLength(JSON.stringify({ admin_dh: w.H.dhPubJwk, epochs: ents })), resClassic = Buffer.byteLength(JSON.stringify({ admin_dh: w.H.dhPubJwk, epochs: await J.wrapEpochKeys(w.H, NEW.dhPubJwk, w.sp.space, NEW.kid, raw) }));
  ok('PQ6a', 'join response: every entry hybrid, the invitee opens all, the ECDH-only attacker (entry read as classic) opens none', ents.every(function (e) { return !!e.kem_ct; }) && hex(back[1]) === hex(raw[1]) && hex(back[2]) === hex(raw[2]) && sOpen === 0, ents.length + ' entries, attacker opened ' + sOpen);
  var lane = PIPE.memPipe('rk'), sp6 = w.sp.space, roster = {}; roster[w.H.kid] = { jwk: w.H.pubJwk, dh: w.H.dhPubJwk, kem: w.H.kemPub };
  function memberOf(k) { return roster[k] || null; }
  var rNew = new Uint8Array(nodeCrypto.randomBytes(32)), rOld = new Uint8Array(nodeCrypto.randomBytes(32));
  await J.publishRollover(w.H, lane, sp6, 2, rNew, [{ kid: w.B.kid, dh: w.B.dhPubJwk, kem: w.B.kemPub }]);
  await J.publishRollover(w.H, lane, sp6, 2, rNew, [{ kid: w.C.kid, dh: w.C.dhPubJwk }]);                  // C: classic note, exactly as before §31
  var hB = { 1: rOld }, hC = { 1: rOld }, pB = await J.pollRollover(w.B, sp6, hB, async function () { return lane; }, memberOf), pC = await J.pollRollover(w.C, sp6, hC, async function () { return lane; }, memberOf);
  var nB = JSON.parse(Buffer.from(await lane.get(J.rkName(sp6, 2, w.B.kid, w.H.kid))).toString()), nC = JSON.parse(Buffer.from(await lane.get(J.rkName(sp6, 2, w.C.kid, w.H.kid))).toString());
  ok('PQ6b', 'a hybrid rollover note verifies and opens for its member; an old CLASSIC note still verifies and opens (back-compat)', !!nB.kem_ct && !nC.kem_ct && hB[2] && hex(hB[2]) === hex(rNew) && hC[2] && hex(hC[2]) === hex(rNew), 'B ' + JSON.stringify(pB) + ', C ' + JSON.stringify(pC));
  var lane2 = PIPE.memPipe('rk2'), forged = Object.assign({}, nB, { kem_ct: b64(kemFor(w.B.kemPub).encapsulate(unb64(w.B.kemPub)).cipherText) }); await lane2.put(J.rkName(sp6, 2, w.B.kid, w.H.kid), Buffer.from(JSON.stringify(forged)));
  var hB2 = { 1: rOld }, pB2 = await J.pollRollover(w.B, sp6, hB2, async function () { return lane2; }, memberOf);
  ok('PQ6c', 'the note\'s kem_ct is under its signature: a note with a swapped kem_ct is REFUSED', !hB2[2] && pB2.some(function (x) { return x.refused; }), JSON.stringify(pB2));
  // PQ7 (§35): mixed levels in one space
  var gB1 = w.grants.filter(function (g) { return g.kid === w.B.kid && g.kem_ct; }), gD1 = w.grants.filter(function (g) { return g.kid === w.D.kid && g.kem_ct; }), fD = await fold(w.SD), ringD = await w.SD.keyring();
  var oB = 0, oD = 0; for (var g7 of gB1) if ((await attackerOpens(w.B.dhPrivateKey, w.H.dhPubJwk, w.sp.space, g7)).opened) oB++; for (var g8 of gD1) if ((await attackerOpens(w.D.dhPrivateKey, w.H.dhPubJwk, w.sp.space, g8)).opened) oD++;
  ok('PQ7', 'mixed levels: the new device holds an ML-KEM-1024 key and its grant ciphertext is 1024-size; the older device holds 768; both read the ledger; the harvest attacker opens neither',
    w.B.kemAlg === 'ml-kem-1024' && w.B.kemPub.length === 2092 && gB1.length > 0 && gB1.every(function (g) { return g.kem_ct.length === 2092; }) && gD1.length > 0 && gD1.every(function (g) { return g.kem_ct.length === 1452; }) && JSON.stringify(fD) === JSON.stringify(fH) && !!ringD[1] && oB === 0 && oD === 0,
    'B ' + (w.B.kemAlg || '768') + ' ct ' + (gB1[0] || {}).kem_ct.length + ' chars, D 768 ct ' + (gD1[0] || {}).kem_ct.length + ' chars, D ops ' + fD.order.length + '/' + fH.order.length + ', attacker opened ' + oB + '+' + oD);
  // PQ8 (§35): a ciphertext of the wrong size for its recipient
  var wrongCt = b64(KEMM.ml_kem1024.encapsulate(unb64(w.B.kemPub)).cipherText), refusedU = false;
  try { await T.unwrap(gD1[0].wrapped, w.D.dhPrivateKey, w.H.dhPubJwk, w.sp.space, gD1[0].epoch, gD1[0].from_kid, gD1[0].kid, gD1[0].aud, wrongCt, w.D); } catch (e) { refusedU = /size/.test(e.message); }
  var bad = await w.SH.author({ target: { table: 'comm_device', uu: await require(path.join(COMM, 'comm_roster.js')).devUU(w.D.kid) }, refs: [await require(path.join(COMM, 'comm_roster.js')).epochUU(w.sp.space, 1)], body: { op_type: 'KEYGRANT', params: { kid: w.D.kid, epoch: 1, from_kid: w.H.kid, wrapped: gD1[0].wrapped, kem_ct: wrongCt } } });
  var L8 = await w.SH.order(), v8 = (L8.verdict || {})[bad.hash] || (L8.roster.verdicts || {})[bad.hash] || {};
  ok('PQ8', 'a grant whose ciphertext is the wrong size for its recipient is REFUSED by the roster (bad-kem-ct) and by the recipient\'s unwrap', v8.verdict === 'REFUSED' && v8.reason === 'bad-kem-ct' && refusedU, 'roster ' + JSON.stringify(v8) + ', unwrap refused ' + refusedU);
  // cost
  var gB = w.grants.filter(function (g) { return g.kid === w.B.kid && g.kem_ct; }), gC = w.grants.filter(function (g) { return g.kid === w.C.kid; }), avg = function (a) { return a.length ? Math.round(a.reduce(function (s, g) { return s + g.bytes; }, 0) / a.length) : 0; };
  var KB = kemFor(w.B.kemPub), t0 = process.hrtime.bigint(); for (var q = 0; q < 50; q++) KB.encapsulate(unb64(w.B.kemPub)); var tE = Number(process.hrtime.bigint() - t0) / 50e6;
  var sk = KB.keygen(w.B.kemSeed).secretKey, ct = unb64(gB[0].kem_ct); t0 = process.hrtime.bigint(); for (q = 0; q < 50; q++) KB.decapsulate(ct, sk); var tD = Number(process.hrtime.bigint() - t0) / 50e6;
  var gD = w.grants.filter(function (g) { return g.kid === w.D.kid && g.kem_ct; });
  console.log('§PQ_COST level=ML-KEM-' + (w.B.kemPub.length === 2092 ? 1024 : 768) + ' keygrant_op_bytes classic=' + avg(gC) + ' hybrid=' + avg(gB) + ' (+' + (avg(gB) - avg(gC)) + ') hybrid_768=' + avg(gD) + ' encapsulate_ms=' + tE.toFixed(2) + ' decapsulate_ms=' + tD.toFixed(2) + ' join_response_bytes(2 epochs) classic=' + resClassic + ' hybrid=' + resBytes + ' kem_pk_b64=' + w.B.kemPub.length);
  // mutants
  var m1 = await pq2(await world(engineAt(M1))), m2 = await pq1(await world(engineAt(M2)));
  var M1caught = m1.n > 0 && m1.opened.length > 0, M2caught = m2.n > 0 && m2.hybrid < m2.n;
  console.log('§PQ-MUTANT M1 the KEK drops the ML-KEM secret: the harvest attacker opened ' + m1.opened.length + ' of ' + m1.n + ' "hybrid" grants (' + (m1.opened[0] || '-') + ') -> PQ2 ' + (M1caught ? 'FAILS as it must' : 'would NOT notice (BAD)'));
  console.log('§PQ-MUTANT M2 the sender ignores the recipient\'s KEM key: ' + m2.hybrid + ' of ' + m2.n + ' grants to KEM devices hybrid -> PQ1 ' + (M2caught ? 'FAILS as it must' : 'would NOT notice (BAD)'));
  if (!M1caught || !M2caught) { console.log('§PQ-VERDICT INCONCLUSIVE a mutant was not caught (M1 ' + M1caught + ', M2 ' + M2caught + '): the witness cannot fail on what it claims'); process.exit(2); }
  console.log('§PQ-VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' mutants=2/2');
  process.exit(fails ? 3 : 0);
})().catch(function (e) { console.log('§PQ-VERDICT INCONCLUSIVE threw ' + (e && e.stack)); process.exit(2); });
