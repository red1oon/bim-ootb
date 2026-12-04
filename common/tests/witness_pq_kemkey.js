#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — W-PQ-KEMKEY (bim-compiler prompts/ERPSecurity.md §33). READ THE LOG (§PQK lines); the exit code is not evidence.
 * ISSUE: a device enrolled before the hybrid grants (§31, bim-ootb #3684) has no KEM key in the roster, so every grant to it stays classic and opens with the ECDH key alone.
 * §33: the device publishes its OWN key (KEMKEY, once); the admin's explicit pqRotate() opens a new epoch granted hybrid. Real engine, real WebCrypto, vendored ML-KEM, sql.js, in-memory carrier.
 *   K1 an old device given a KEM key publishes exactly ONE KEMKEY at its next visit; the roster's kem is set; another visit adds none
 *   K2 the roster REFUSES a KEMKEY by another device (kem-not-self), a second one (kem-exists), a malformed key (bad-kem), one from a revoked device (revoked or the generic revoke rule)
 *   K3 pqStatus lists the device in classic_newest; after pqRotate the new epoch's grant to it is hybrid, the harvest attacker (its ECDH private key) opens no grant of the new epoch,
 *      the device reads an op written after the rotation, newest_hybrid is true. The old epoch's classic grant stays on the carrier: printed as the stated limit.
 *   K4 a device with no KEM seed stays in devices_no_kem; pqRotate grants it classic, logged; newest_hybrid stays false (honest status)
 *   K5a the engine before #3684 (git archive 0c84e814) syncs the new ledger from an empty store without throwing; every non-KEMKEY op keeps its verdict
 *   K5b MEASURED (not judged since §35): what the same-day #3684 engine (8b1a2a13) makes of the ledger; with ML-KEM-1024 founders it refuses the 1024 grants (stated limit)
 * Mutants (a mutated COPY, never the product): M1 the roster accepts a KEMKEY from any author -> K2 must FAIL; M2 the engine skips the self-publish -> K1 must FAIL.
 * Verdict §PQK-VERDICT PASS | FAIL | INCONCLUSIVE.   Run: SQLJS_DIR=<sql.js dir> [PQK_PRE31_REF=<ref> PQK_3684_REF=<ref>] node common/tests/witness_pq_kemkey.js [bim-ootb dir] | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), nodeCrypto = require('crypto');
var TREE = path.resolve(process.argv[2] && !/^--/.test(process.argv[2]) ? process.argv[2] : path.join(__dirname, '..', '..'));
var SQLJS = process.env.SQLJS_DIR || (fs.existsSync(path.join(TREE, 'tests/node_modules/sql.js')) ? path.join(TREE, 'tests/node_modules/sql.js') : 'sql.js'), initSqlJs;
try { initSqlJs = require(SQLJS); } catch (e) { console.log('§PQK-VERDICT INCONCLUSIVE sql.js is not installed (set SQLJS_DIR)'); process.exit(2); }
var COMM = path.join(TREE, 'common', 'comm'), LIB = path.join(TREE, 'common', 'lib', 'noble-ml-kem.js'), SQL, judged = 0, fails = 0, TE = new TextEncoder(), sub = globalThis.crypto.subtle;
function ok(id, text, c, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §PQK-' + id + ' ' + text + (d ? ' - ' + d : '')); return c; }
var GLOBALS = ['CommEnvelope', 'CommOrder', 'CommRoster', 'CommAdmit', 'CommStore', 'CommPipe', 'CommJoin', 'NobleMlKem'];
// load an engine from a directory laid out as <d>/comm + <d>/lib, isolated from any engine loaded before it (each comm file prefers a global of its sibling)
function loadAt(d) { GLOBALS.forEach(function (n) { delete globalThis[n]; }); Object.keys(require.cache).forEach(function (k) { if (k.indexOf(d) === 0) delete require.cache[k]; });
  return { STORE: require(path.join(d, 'comm', 'comm_store.js')), ROS: require(path.join(d, 'comm', 'comm_roster.js')), PIPE: require(path.join(d, 'comm', 'comm_pipe.js')), dir: d }; }
function copyTree(mut) { var d = fs.mkdtempSync(path.join(os.tmpdir(), 'wpqk-')); fs.mkdirSync(path.join(d, 'comm')); fs.mkdirSync(path.join(d, 'lib'));
  fs.readdirSync(COMM).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) { var s = fs.readFileSync(path.join(COMM, f), 'utf8');
    if (mut && mut.file === f) { var n = s.split(mut.from).length - 1; if (n !== 1) throw new Error('mutant ' + mut.tag + ': anchor found ' + n + ' times'); s = s.replace(mut.from, mut.to); }
    fs.writeFileSync(path.join(d, 'comm', f), s); });
  fs.copyFileSync(LIB, path.join(d, 'lib', 'noble-ml-kem.js')); return d; }
var M1 = { tag: 'M1', file: 'comm_roster.js', from: "if (p.kid !== e.author) return no('kem-not-self');", to: '' };
var M2 = { tag: 'M2', file: 'comm_store.js', from: '      await selfKem();', to: '      ;' };
async function attackerOpens(dhPriv, granterDh, space, g) {     // the ECDH private key of the recipient (P-256 broken) and the public grant; no ML-KEM secret
  var pub = await sub.importKey('jwk', { kty: 'EC', crv: 'P-256', x: granterDh.x, y: granterDh.y }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  var bits = new Uint8Array(await sub.deriveBits({ name: 'ECDH', public: pub }, dhPriv, 256)), info = space + '|' + g.epoch + '|' + g.from_kid + '|' + g.kid + (g.aud ? '|' + g.aud : '');
  var tries = [{ ikm: bits, salt: 'bim-comm-keygrant', info: info }];
  if (g.kem_ct) { var ih = info + '|' + Buffer.from(new Uint8Array(await sub.digest('SHA-256', TE.encode(g.kem_ct)))).toString('hex'), z = new Uint8Array(64); z.set(bits, 0); tries.push({ ikm: bits, salt: 'bim-comm-keygrant-pq1', info: ih }, { ikm: z, salt: 'bim-comm-keygrant-pq1', info: ih }); }
  for (var t of tries) { var hk = await sub.importKey('raw', t.ikm, 'HKDF', false, ['deriveKey']), kek = await sub.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode(t.salt), info: TE.encode(t.info) }, hk, { name: 'AES-KW', length: 256 }, false, ['unwrapKey']);
    try { await sub.unwrapKey('raw', Buffer.from(g.wrapped, 'base64'), kek, 'AES-KW', { name: 'AES-GCM', length: 256 }, true, ['encrypt']); return true; } catch (e) {} }
  return false;
}
function opsOf(S, type) { var r = S.db.exec("SELECT op_hash, envelope FROM cl_op" + (type ? " WHERE op_type='" + type + "'" : '')); return r.length ? r[0].values.map(function (v) { var e = JSON.parse(v[1]); return Object.assign({ hash: v[0], author: e.author, type: e.body.op_type }, e.body.params); }) : []; }
async function verdictOf(S, h) { var L = await S.order(), v = (L.verdict || {})[h] || (L.roster && L.roster.verdicts || {})[h] || {}; return { verdict: v.verdict || (L.order.indexOf(h) >= 0 ? 'MERGED' : 'ABSENT'), reason: v.reason || '' }; }
async function fold(S) { var L = await S.order(), v = {}; L.order.forEach(function (h) { v[h] = (L.verdict[h] || {}).verdict || 'MERGED'; }); return { order: L.order.slice(), verdict: v }; }

// world A: founder H (KEM), O = an OLD device (enrolled with no KEM key), R3 = an old device that will be revoked
async function worldA(E, logs) {
  var mk = async function (kem) { var d = await E.STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); if (!kem) { delete d.kemSeed; delete d.kemPub; } return d; };
  var H = await mk(true), O = await mk(false), R3 = await mk(false), V = await mk(false), relay = E.PIPE.memPipe('pqk');
  var sp = await E.STORE.newSpace('pqk', H, H.person_uu, 'HQ', 102, { plan: 'pos' });
  var open = function (dev, lg) { return E.STORE.open(new SQL.Database(), { SQL: SQL, space: sp.space, self: dev, access: function () { return { allowed: true }; }, log: lg || function () {} }); };
  var SH = open(H, function (l) { logs.push(String(l)); }); await SH.genesis(sp.params); await SH.setPolicy({ epoch: 1, visit_ms: 600000 });
  for (var d of [O, R3, V]) { await SH.addPerson({ person_uu: d.person_uu, name: 'dev', ad_role_id: 200, comm_admin: false }); await SH.enroll(d.kid, d.pubJwk, d.person_uu, d.dhPubJwk); }   // the PRE-§31 enrol: no kem_pk
  await SH.author({ target: { table: 'c_order', uu: nodeCrypto.randomUUID() }, intent: 'K2', body: { op_type: 'CRUD_CREATE', params: { fields: { documentno: 'K-0', grandtotal: 1, ad_client_id: 11, ad_org_id: 0 } } } });
  await SH.sync(relay); var SO = open(O, function (l) { logs.push(String(l)); }), SR = open(R3); await SO.sync(relay); await SR.sync(relay); await SH.sync(relay);
  return { E: E, H: H, O: O, R3: R3, V: V, sp: sp, relay: relay, SH: SH, SO: SO, SR: SR, open: open };
}
async function k1(w) {      // returns { first, second, rosterKem }
  w.E.STORE.ensureKem(w.O); await w.SO.sync(w.relay); var first = opsOf(w.SO, 'KEMKEY').filter(function (o) { return o.author === w.O.kid; }).length;
  await w.SH.sync(w.relay); await w.SO.sync(w.relay); var second = opsOf(w.SO, 'KEMKEY').filter(function (o) { return o.author === w.O.kid; }).length;
  var R = (await w.SH.order()).roster; return { first: first, second: second, rosterKem: R.devices[w.O.kid].kem === w.O.kemPub };
}

(async function () {
  SQL = await initSqlJs();
  if (!fs.existsSync(LIB)) { console.log('§PQK-VERDICT INCONCLUSIVE ' + LIB + ' missing'); process.exit(2); }
  var E = loadAt(copyTree(null)), logs = [], KEM = globalThis.NobleMlKem.ml_kem768;
  console.log('§PQK-ENV node=' + process.version + ' engine=copy of ' + path.relative(TREE, COMM) + ' pqAvailable=' + E.STORE.pqAvailable());
  var w = await worldA(E, logs), R0 = (await w.SH.order()).roster;
  console.log('§PQK-WORLD devices=' + Object.keys(R0.devices).length + ' roster_kem H/O/R3=' + !!R0.devices[w.H.kid].kem + '/' + !!R0.devices[w.O.kid].kem + '/' + !!R0.devices[w.R3.kid].kem + ' grants=' + R0.grants.length);
  if (R0.devices[w.O.kid].kem || !R0.grants.length) { console.log('§PQK-VERDICT INCONCLUSIVE the old device already has a KEM key, or no grants: nothing to upgrade (VACUOUS)'); process.exit(2); }
  // K2a BEFORE O publishes: the admin writes a KEMKEY for O (with a valid key of its own making)
  var fakePk = Buffer.from(KEM.keygen(new Uint8Array(nodeCrypto.randomBytes(64))).publicKey).toString('base64');
  var a2 = await w.SH.author({ target: { table: 'comm_device_kem', uu: await w.E.ROS.kemUU(w.sp.space, w.O.kid) }, refs: [await w.E.ROS.devUU(w.O.kid)], body: { op_type: 'KEMKEY', params: { kid: w.O.kid, kem_pk: fakePk } } }), v2a = await verdictOf(w.SH, a2.hash);
  await w.SH.sync(w.relay);
  // K1
  var r1 = await k1(w);
  ok('K1', 'an old device given a KEM key publishes exactly ONE KEMKEY at its next visit, the roster takes ITS key, another visit adds none', r1.first === 1 && r1.second === 1 && r1.rosterKem, 'after visit 1: ' + r1.first + ', after visit 2: ' + r1.second + ', roster kem = the device\'s own key: ' + r1.rosterKem + '; log ' + logs.filter(function (l) { return /§PQ_KEMKEY published/.test(l); }).length + ' §PQ_KEMKEY line(s)');
  var st0 = await w.SH.pqStatus();          // K3's 'before': newest epoch still the one granted classic to the old device
  // K2
  var b2 = await w.SO.author({ target: { table: 'comm_device_kem', uu: await w.E.ROS.kemUU(w.sp.space, w.O.kid) }, refs: [await w.E.ROS.devUU(w.O.kid)], body: { op_type: 'KEMKEY', params: { kid: w.O.kid, kem_pk: fakePk } } }), v2b = await verdictOf(w.SO, b2.hash);
  var c2 = await w.SR.author({ target: { table: 'comm_device_kem', uu: await w.E.ROS.kemUU(w.sp.space, w.R3.kid) }, refs: [await w.E.ROS.devUU(w.R3.kid)], body: { op_type: 'KEMKEY', params: { kid: w.R3.kid, kem_pk: fakePk.slice(4) } } }), v2c = await verdictOf(w.SR, c2.hash);
  await w.SR.sync(w.relay); await w.SH.sync(w.relay); await w.SH.revoke(w.R3.kid, 0); await w.SH.sync(w.relay); await w.SR.sync(w.relay);
  var d2 = await w.SR.author({ target: { table: 'comm_device_kem', uu: await w.E.ROS.kemUU(w.sp.space, w.R3.kid) }, refs: [await w.E.ROS.devUU(w.R3.kid)], body: { op_type: 'KEMKEY', params: { kid: w.R3.kid, kem_pk: fakePk } } }); await w.SR.sync(w.relay); await w.SH.sync(w.relay);
  var v2d = await verdictOf(w.SH, d2.hash), RK = (await w.SH.order()).roster;
  console.log('§PQK-K2 verdicts: admin-for-other=' + JSON.stringify(v2a) + ' second=' + JSON.stringify(v2b) + ' malformed=' + JSON.stringify(v2c) + ' revoked=' + JSON.stringify(v2d));
  ok('K2', 'the roster REFUSES a KEMKEY by another device, a second one, a malformed key, one from a revoked device; none changes a roster key',
    v2a.verdict === 'REFUSED' && v2a.reason === 'kem-not-self' && v2b.verdict === 'REFUSED' && v2b.reason === 'kem-exists' && v2c.verdict === 'REFUSED' && v2c.reason === 'bad-kem' && v2d.verdict === 'REFUSED' && RK.devices[w.O.kid].kem === w.O.kemPub && !RK.devices[w.R3.kid].kem,
    'reasons ' + [v2a.reason, v2b.reason, v2c.reason, v2d.reason || v2d.verdict].join(' / '));
  // K3
  var stMid = await w.SH.pqStatus(); console.log('§PQK-K3-NOTE the revoke in K2 already rotated to epoch ' + stMid.epoch + ' (autoKeys REKEY); its grant to the upgraded device was ' + (stMid.classic_newest.indexOf(w.O.kid) < 0 ? 'HYBRID' : 'classic') + ' - a revoke-rotation after KEMKEY is hybrid too');
  var rot = await w.SH.pqRotate(); await w.SH.sync(w.relay); await w.SO.sync(w.relay); await w.SH.sync(w.relay);
  await w.SH.author({ target: { table: 'c_order', uu: nodeCrypto.randomUUID() }, intent: 'K2', body: { op_type: 'CRUD_CREATE', params: { fields: { documentno: 'K-after-rotate', grandtotal: 2, ad_client_id: 11, ad_org_id: 0 } } } });
  await w.SH.sync(w.relay); await w.SO.sync(w.relay);
  var st1 = await w.SH.pqStatus(), grants = opsOf(w.SO, 'KEYGRANT'), newE = grants.filter(function (g) { return g.epoch === rot.epoch && !g.aud; }), toO = newE.filter(function (g) { return g.kid === w.O.kid; }), opened = 0;
  for (var g of newE.filter(function (x) { return x.kid === w.O.kid; })) if (await attackerOpens(w.O.dhPrivateKey, w.H.dhPubJwk, w.sp.space, Object.assign({ from_kid: g.author }, g))) opened++;
  var oldClassic = grants.filter(function (x) { return x.epoch === 1 && x.kid === w.O.kid && !x.kem_ct; }).length, fH = await fold(w.SH), fO = await fold(w.SO), sealedO = w.SO.db.exec('SELECT count(*) FROM cl_sealed')[0].values[0][0], ringO = await w.SO.keyring();
  ok('K3', 'before: the old device is in classic_newest; after pqRotate its grant of the new epoch is hybrid, the harvest attacker opens none, it reads the op written after the rotation, it is no longer in classic_newest',
    st0.classic_newest.indexOf(w.O.kid) >= 0 && rot.rotated && toO.length === 1 && !!toO[0].kem_ct && opened === 0 && !!ringO[rot.epoch] && sealedO === 0 && JSON.stringify(fH) === JSON.stringify(fO) && st1.classic_newest.indexOf(w.O.kid) < 0,
    'epoch ' + st0.epoch + ' -> ' + rot.epoch + ', grants ' + rot.grants + ' (hybrid ' + rot.hybrid + '), attacker opened ' + opened + ', sealed ' + sealedO + ', ops ' + fO.order.length + '/' + fH.order.length + ', newest_hybrid ' + st1.newest_hybrid);
  console.log('§PQK-LIMIT the old epoch 1 grant to the upgraded device is still classic on the carrier (' + oldClassic + ' grant): data sealed under epoch 1 stays exposed to a P-256 break; only epoch ' + rot.epoch + ' onward is protected');
  // K4: a device with no KEM seed at all
  var logs4 = [], H4 = await E.STORE.newDevice(), N4 = await E.STORE.newDevice(); H4.person_uu = nodeCrypto.randomUUID(); N4.person_uu = nodeCrypto.randomUUID(); delete N4.kemSeed; delete N4.kemPub;
  var sp4 = await E.STORE.newSpace('pqk4', H4, H4.person_uu, 'HQ', 102, { plan: 'pos' }), S4 = E.STORE.open(new SQL.Database(), { SQL: SQL, space: sp4.space, self: H4, access: function () { return { allowed: true }; }, log: function (l) { logs4.push(String(l)); } });
  await S4.genesis(sp4.params); await S4.addPerson({ person_uu: N4.person_uu, name: 'n', ad_role_id: 200, comm_admin: false }); await S4.enroll(N4.kid, N4.pubJwk, N4.person_uu, N4.dhPubJwk);
  var s4a = await S4.pqStatus(), r4 = await S4.pqRotate(), s4b = await S4.pqStatus(), cl4 = logs4.filter(function (l) { return /§PQ_GRANT mode=classic/.test(l) && l.indexOf('to=' + N4.kid.slice(0, 12)) >= 0 && /epoch=2/.test(l); }).length;
  ok('K4', 'a device with no KEM seed stays in devices_no_kem; pqRotate grants it classic and logs it; newest_hybrid stays false (the status does not overclaim)', s4a.devices_no_kem.indexOf(N4.kid) >= 0 && r4.rotated && r4.hybrid === r4.grants - 1 && cl4 === 1 && !s4b.newest_hybrid && s4b.classic_newest.indexOf(N4.kid) >= 0,
    'grants ' + r4.grants + ' hybrid ' + r4.hybrid + ', classic log lines for it ' + cl4 + ', newest_hybrid ' + s4b.newest_hybrid);
  // K5: OLD engines read the new ledger. The realistic case: an observer device V of the same space syncs the carrier from an EMPTY store.
  var openV = function (EN) { return EN.STORE.open(new SQL.Database(), { SQL: SQL, space: w.sp.space, self: w.V, access: function () { return { allowed: true }; }, log: function () {} }); };
  var SVn = openV(E); await SVn.sync(w.relay); await SVn.sync(w.relay); var newF = await fold(SVn), tOf = {}, kemHashes = {}, upgraded = {};
  opsOf(SVn).forEach(function (o) { tOf[o.hash] = o; if (o.type === 'KEMKEY') kemHashes[o.hash] = 1; });
  opsOf(SVn, 'KEMKEY').forEach(function (o) { if (newF.verdict[o.hash] !== 'REFUSED' && o.author === o.kid) upgraded[o.kid] = 1; });
  async function oldRead(ref) {
    var od = fs.mkdtempSync(path.join(os.tmpdir(), 'wpqk-old-')), ar = cp.spawnSync('sh', ['-c', 'git -C "' + TREE + '" archive ' + ref + ' common/comm | tar -x -C "' + od + '" && mkdir -p "' + od + '/common/lib" && (git -C "' + TREE + '" archive ' + ref + ' common/lib | tar -x -C "' + od + '" 2>/dev/null; true)'], { encoding: 'utf8' });
    if (ar.status !== 0 || !fs.existsSync(path.join(od, 'common', 'comm', 'comm_store.js'))) return { err: 'archive ' + ref + ' failed: ' + (ar.stderr || '').slice(0, 160) };
    var OLD = loadAt(path.join(od, 'common')), r = { ref: ref, knowsKem: /KEMKEY/.test(fs.readFileSync(path.join(od, 'common', 'comm', 'comm_roster.js'), 'utf8')), diffs: [] };
    try { var SVo = openV(OLD); await SVo.sync(w.relay); await SVo.sync(w.relay); var oF = await fold(SVo); } catch (e) { r.err = 'threw ' + e.message; return r; }
    Object.keys(newF.verdict).forEach(function (h) { if (kemHashes[h] || newF.verdict[h] === oF.verdict[h]) return; var o = tOf[h] || {}; r.diffs.push({ h: h, type: o.type, kid: o.kid, kem_ct: !!o.kem_ct, nv: newF.verdict[h], ov: oF.verdict[h] || 'ABSENT' }); });
    r.ops = oF.order.length; r.kemPlaced = Object.keys(kemHashes).filter(function (h) { return oF.order.indexOf(h) >= 0; }).length; r.diffs.forEach(function (d) { console.log('§PQK-K5-DIFF ref=' + ref.slice(0, 8) + ' ' + d.h.slice(0, 12) + ' ' + d.type + ' to=' + String(d.kid).slice(0, 6) + (d.kem_ct ? ' hybrid' : '') + (upgraded[d.kid] ? ' (KEMKEY-upgraded device)' : '') + ' new=' + d.nv + ' old=' + d.ov); });
    return r;
  }
  var pre = await oldRead(process.env.PQK_PRE31_REF || '0c84e814'), mid = await oldRead(process.env.PQK_3684_REF || '8b1a2a13');
  ok('K5a', 'the engine every device ran BEFORE the hybrid grants (' + (pre.ref || '?').slice(0, 8) + ', pre-#3684) folds the new ledger without throwing; every non-KEMKEY op keeps its verdict; it places NO KEMKEY op, so its host page never projects one', !pre.err && pre.diffs.length === 0 && pre.kemPlaced === 0, pre.err || ('ops new/old ' + newF.order.length + '/' + pre.ops + ', differing ' + pre.diffs.length + ', KEMKEY ops ' + Object.keys(kemHashes).length + ', placed by the old engine ' + pre.kemPlaced));
  // K5b, MEASURED not judged (§35): the same-day engines (#3684 hybrid grants, #3689 KEMKEY) accept only 768-size ciphertexts; since §35 new devices hold
  // ML-KEM-1024 keys, so such an engine refuses the 1024 grants and, through them, much of a space founded by a 1024 device. Stated limit: those pages must reload.
  var onlyGrants = !mid.err && mid.diffs.every(function (d) { return d.type === 'KEYGRANT' && d.kem_ct && upgraded[d.kid]; });
  console.log('§PQK-K5b-MEASURED the same-day #3684 engine (' + (mid.ref || '?').slice(0, 8) + ') on this ledger: ' + (mid.err || (mid.diffs.length + ' differing op(s); only hybrid grants to upgraded devices: ' + onlyGrants)) + ' - stated limit (ERPSecurity §35): pages running #3684/#3689 must reload to read a space founded by an ML-KEM-1024 device');
  // mutants
  var EM1 = loadAt(copyTree(M1)), wm1 = await worldA(EM1, []), fk = Buffer.from(KEM.keygen(new Uint8Array(nodeCrypto.randomBytes(64))).publicKey).toString('base64');
  var am1 = await wm1.SH.author({ target: { table: 'comm_device_kem', uu: await EM1.ROS.kemUU(wm1.sp.space, wm1.O.kid) }, refs: [await EM1.ROS.devUU(wm1.O.kid)], body: { op_type: 'KEMKEY', params: { kid: wm1.O.kid, kem_pk: fk } } }), vm1 = await verdictOf(wm1.SH, am1.hash);
  var M1caught = !(vm1.verdict === 'REFUSED' && vm1.reason === 'kem-not-self');
  console.log('§PQK-MUTANT M1 roster accepts a KEMKEY from any author: the admin\'s KEMKEY for another device -> ' + JSON.stringify(vm1) + ' -> K2 ' + (M1caught ? 'FAILS as it must' : 'would NOT notice (BAD)'));
  var EM2 = loadAt(copyTree(M2)), wm2 = await worldA(EM2, []), rm2 = await k1(wm2), M2caught = !(rm2.first === 1 && rm2.rosterKem);
  console.log('§PQK-MUTANT M2 the engine skips the self-publish: KEMKEY ops after a visit = ' + rm2.first + ', roster kem set = ' + rm2.rosterKem + ' -> K1 ' + (M2caught ? 'FAILS as it must' : 'would NOT notice (BAD)'));
  if (!M1caught || !M2caught) { console.log('§PQK-VERDICT INCONCLUSIVE a mutant was not caught (M1 ' + M1caught + ', M2 ' + M2caught + ')'); process.exit(2); }
  console.log('§PQK-VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' mutants=2/2');
  process.exit(fails ? 3 : 0);
})().catch(function (e) { console.log('§PQK-VERDICT INCONCLUSIVE threw ' + (e && e.stack)); process.exit(2); });
