#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-PQ-SEAL (bim-compiler prompts/ERPSecurity.md §34). READ THE LOG (§PQSEAL lines); the exit code is not evidence.
//   THE ISSUE: the books are signed with ECDSA P-256 only, so a forger who can fake ECDSA (a future quantum computer) can re-sign an edited
//   history; and the period-close signature was never stored. §34: one HYBRID seal per closed period (ECDSA + hash-based SLH-DSA-SHA2-256s)
//   stored in the books, valid only if both verify under an SLH-DSA key pinned from outside the DB.
//   S1 a closed period gets ONE PERIOD_SEAL op in the books (right after its checkpoint); both signatures verify; verdict OK under the device pin
//   S2 the post-quantum forger (holds the ECDSA key) edits a closing balance, re-seals the chain, re-signs the tip with ECDSA:
//      the hybrid verifier REFUSES; CONTROL: an ECDSA-only verifier ACCEPTS the same forgery (the threat is real)
//   S3 a forger who re-seals everything with its OWN SLH-DSA key is REFUSED by the pin; with no pin the verdict is UNANCHORED, never OK
//   S4 one op changed inside the period without re-sealing breaks the chain: REFUSED
//   S5 a second close gets its own seal under the same key; both verify
//   Mutants (a mutated COPY of erp_pq_seal.js): M1 the verifier ignores the SLH-DSA result -> S2 must FAIL; M2 the pin is not checked -> S3 must FAIL
//   NON-INVENT: real erp/kernel_ops.js + erp/erp_period_close.js + erp/erp_signer.js over sql.js; POSTs in the app's §13.1 shape (as witness_pclose_archive).
//   Run (cwd = bim-ootb): node erp/tests/witness_pq_seal.js 2>&1 | tee <log>
'use strict';
var path = require('path'), fs = require('fs'), os = require('os');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
function reqSql() { var tries = [process.env.SQLJS_DIR, 'sql.js', '/home/red1/bim-ootb/node_modules/sql.js', path.join(__dirname, '..', '..', 'node_modules', 'sql.js')];
  for (var i = 0; i < tries.length; i++) { if (!tries[i]) continue; try { return require(tries[i]); } catch (e) {} } return null; }
var ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..');
require(path.join(ERP, 'kernel_ops.js')); require(path.join(ERP, 'erp_signer.js'));
var KernelOps = global.window.KernelOps, Signer = global.window.ErpSigner, PClose = require(path.join(ERP, 'erp_period_close.js')), SEAL = require(path.join(ERP, 'erp_pq_seal.js'));
var judged = 0, fails = 0;
function ok(id, text, c, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §PQSEAL-' + id + ' ' + text + (d ? ' - ' + d : '')); return c; }
var POSTS = [
  { lines: [{ account_id: '101', amtacctdr: 434.13, amtacctcr: 0 }, { account_id: '400', amtacctdr: 0, amtacctcr: 434.13 }] },
  { lines: [{ account_id: '108', amtacctdr: 434.13, amtacctcr: 0 }, { account_id: '101', amtacctdr: 0, amtacctcr: 434.13 }] }
];
function mutantSeal(tag, from, to) {
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'wpqseal-')); fs.mkdirSync(path.join(d, 'erp')); fs.mkdirSync(path.join(d, 'common', 'lib'), { recursive: true });
  var src = fs.readFileSync(path.join(ERP, 'erp_pq_seal.js'), 'utf8'), n = src.split(from).length - 1; if (n !== 1) throw new Error('mutant ' + tag + ': anchor found ' + n + ' times');
  fs.writeFileSync(path.join(d, 'erp', 'erp_pq_seal.js'), src.replace(from, to)); fs.copyFileSync(path.join(ROOT, 'common', 'lib', 'noble-slh-dsa.js'), path.join(d, 'common', 'lib', 'noble-slh-dsa.js'));
  return require(path.join(d, 'erp', 'erp_pq_seal.js'));
}
// the forger who can fake ECDSA: edits the checkpoint's closing balance, re-hashes and re-signs every op, re-signs the seal's tip with ECDSA
async function forge(SQL, db, signer, seal, ownKey) {
  var f = new SQL.Database(db.export());
  var r = f.exec("SELECT id, parameters FROM kernel_ops WHERE op_type='" + PClose.CKPT_TYPE + "' ORDER BY id DESC LIMIT 1"), id = r[0].values[0][0], p = JSON.parse(r[0].values[0][1]);
  var acct = Object.keys(p.closing_balances)[0], was = p.closing_balances[acct]; p.closing_balances[acct] = was + 100000;          // +1,000.00 on one account
  f.run('UPDATE kernel_ops SET parameters=? WHERE id=?', [JSON.stringify(p), id]); f.run('UPDATE kernel_ops SET sig=NULL');
  var sr = f.exec("SELECT id, parameters FROM kernel_ops WHERE op_type='" + SEAL.SEAL_TYPE + "' AND id > ? ORDER BY id LIMIT 1", [id]), sid = sr[0].values[0][0], sp = JSON.parse(sr[0].values[0][1]);
  f.run('UPDATE kernel_ops SET parameters=? WHERE id=?', [JSON.stringify(Object.assign({}, sp, { sealed_tip: 'pending' })), sid]);
  await KernelOps.sealChain(f); var tip = f.exec('SELECT op_hash FROM kernel_ops WHERE id < ? ORDER BY id DESC LIMIT 1', [sid])[0].values[0][0];   // the forged chain's tip just before the seal op
  if (ownKey) { f.run('DELETE FROM kernel_ops WHERE id=?', [sid]); await KernelOps.sealChain(f); await SEAL.sealPeriod(f, KernelOps, { period: seal.period, tip: tip }, { sign: function (m) { return signer.sign(m); } }, ownKey); }
  else { sp.sealed_tip = tip; sp.ecdsa_sig = await signer.sign(SEAL.message(seal.period, tip)); f.run('UPDATE kernel_ops SET parameters=?, sig=NULL WHERE id=?', [JSON.stringify(sp), sid]); }   // keeps the old SLH-DSA signature: it cannot make a new one
  f.run('UPDATE kernel_ops SET sig=NULL'); await KernelOps.sealChain(f);
  return { db: f, acct: acct, was: was, tip: tip };
}
function sealOps(db) { return db.exec("SELECT COUNT(*) FROM kernel_ops WHERE op_type='" + SEAL.SEAL_TYPE + "'")[0].values[0][0]; }
(async function () {
  var initSql = reqSql(); if (!initSql) { console.log('§PQSEAL-VERDICT INCONCLUSIVE sql.js is not installed'); process.exit(2); }
  if (!SEAL.available()) { console.log('§PQSEAL-VERDICT INCONCLUSIVE common/lib/noble-slh-dsa.js missing: nothing to judge'); process.exit(2); }
  var SQL = await initSql(), kp = await Signer.mintKeypair(), signer = Signer.makeSigner(kp); KernelOps.setSigner(signer, 'edge-test');
  var ecdsa = { sign: function (m) { return signer.sign(m); } }, ecdsaVerify = function (m, s) { return signer.verify(m, s); };
  var db = new SQL.Database(); KernelOps.ensureTable(db); POSTS.forEach(function (p, i) { KernelOps.commitOp(db, 'POST', p, null, null, 'u-post-' + i, 1000 + i); });
  var c1 = await PClose.closePeriod(db, KernelOps, { signTip: function (t) { return signer.sign(t); }, signed_by: 'edge' }, { period: 1, ts: 2000 });
  console.log('§PQSEAL-WORLD period=1 ops=' + c1.archived + ' tip=' + String(c1.tip).slice(0, 12) + '… closing=' + JSON.stringify(c1.closing_balances) + ' close_sig_returned=' + !!c1.sig);
  var key = SEAL.newKey(), pin = SEAL.hex(key.pk), t0 = Date.now(), s1row = await SEAL.sealPeriod(db, KernelOps, c1, ecdsa, key, { ts: 2001 }), signMs = Date.now() - t0;
  // S1
  var v1 = await SEAL.verifySeals(db, KernelOps, { pin: pin, ecdsaVerify: ecdsaVerify }), rows1 = sealOps(db), nextIsSeal = db.exec("SELECT op_type FROM kernel_ops WHERE id > (SELECT MAX(id) FROM kernel_ops WHERE op_type='" + PClose.CKPT_TYPE + "') ORDER BY id LIMIT 1")[0].values[0][0] === SEAL.SEAL_TYPE;
  ok('S1', 'a closed period gets ONE PERIOD_SEAL op in the books, right after its checkpoint; ECDSA and SLH-DSA both verify; verdict OK under the device pin', rows1 === 1 && nextIsSeal && v1.n === 1 && v1.ok === 1 && v1.results[0].ecdsa && v1.results[0].slh && v1.results[0].verdict === 'OK', 'seal ops ' + rows1 + ', right after the checkpoint ' + nextIsSeal + ', ' + JSON.stringify(v1.results[0]));
  // S2
  var F = await forge(SQL, db, signer, s1row, null), vh = await SEAL.verifySeals(F.db, KernelOps, { pin: pin, ecdsaVerify: ecdsaVerify }), vc = await SEAL.verifySeals(F.db, KernelOps, { ecdsaOnly: true, ecdsaVerify: ecdsaVerify });
  ok('S2', 'the post-quantum forger (ECDSA key in hand) edits account ' + F.acct + ' by +1,000.00 and re-signs: hybrid REFUSES; CONTROL ECDSA-only ACCEPTS the forgery', vh.results[0].verdict === 'REFUSED' && !vh.results[0].slh && vh.results[0].ecdsa && vc.results[0].verdict === 'OK',
    'hybrid ' + vh.results[0].verdict + ' (ecdsa ' + vh.results[0].ecdsa + ', slh ' + vh.results[0].slh + ', chain ' + vh.results[0].chain + '); ECDSA-only ' + vc.results[0].verdict);
  // S3
  var keyF = SEAL.newKey(), G = await forge(SQL, db, signer, s1row, keyF), vp = await SEAL.verifySeals(G.db, KernelOps, { pin: pin, ecdsaVerify: ecdsaVerify }), vn = await SEAL.verifySeals(G.db, KernelOps, { ecdsaVerify: ecdsaVerify });
  ok('S3', 'a forger re-sealing with its OWN SLH-DSA key is REFUSED by the pin (its signatures are internally valid); with no pin the verdict is UNANCHORED, never OK', vp.results[0].verdict === 'REFUSED' && vp.results[0].slh && !vp.results[0].pinned && vn.results[0].verdict === 'UNANCHORED',
    'pinned ' + vp.results[0].verdict + ' (slh ' + vp.results[0].slh + ', pinned ' + vp.results[0].pinned + '); no pin ' + vn.results[0].verdict);
  // S4
  var H = new SQL.Database(db.export()), r4 = H.exec("SELECT id, parameters FROM kernel_ops WHERE op_type='POST' ORDER BY id LIMIT 1"), p4 = JSON.parse(r4[0].values[0][1]); p4.lines[0].amtacctdr = 1; p4.lines[1].amtacctcr = 1;
  H.run('UPDATE kernel_ops SET parameters=? WHERE id=?', [JSON.stringify(p4), r4[0].values[0][0]]);
  var v4 = await SEAL.verifySeals(H, KernelOps, { pin: pin, ecdsaVerify: ecdsaVerify });
  ok('S4', 'one op changed inside the period without re-sealing breaks the chain: REFUSED', v4.results[0].verdict === 'REFUSED' && v4.results[0].chain === 'chain-broken', JSON.stringify(v4.results[0]));
  var bf = PClose.bootstrapFromCheckpoint(db, KernelOps);
  ok('S1b', 'the seal op is a control op: the brought-forward balances are unchanged by it', PClose.balEqual(bf.current, c1.closing_balances).equal, 'current ' + JSON.stringify(bf.current));
  // S5
  KernelOps.commitOp(db, 'POST', POSTS[0], null, null, 'u-post-2', 3000);
  var c2 = await PClose.closePeriod(db, KernelOps, { signTip: function (t) { return signer.sign(t); }, signed_by: 'edge' }, { period: 2, ts: 4000 });
  await SEAL.sealPeriod(db, KernelOps, c2, ecdsa, key, { ts: 4001 });
  var v5 = await SEAL.verifySeals(db, KernelOps, { pin: pin, ecdsaVerify: ecdsaVerify });
  ok('S5', 'a second close gets its own seal under the same key; both verify', v5.n === 2 && v5.ok === 2, v5.results.map(function (x) { return 'p' + x.period + '=' + x.verdict; }).join(', '));
  // cost
  var t1 = Date.now(); for (var q = 0; q < 20; q++) await SEAL.verifySeals(db, null, { pin: pin, ecdsaVerify: ecdsaVerify }); var verMs = (Date.now() - t1) / 40;
  console.log('§PQSEAL_COST scheme=' + SEAL.SCHEME + ' sign_ms=' + signMs + ' verify_ms_per_seal=' + verMs.toFixed(1) + ' slh_sig_bytes=' + s1row.slh_sig.length / 2 + ' slh_pub_bytes=' + s1row.slh_pub.length / 2 + ' ecdsa_sig_bytes=' + String(s1row.ecdsa_sig).length / 2 + ' seal_op_bytes=' + JSON.stringify(s1row).length + ' (one seal per closed period)');
  // mutants
  var M1 = mutantSeal('M1', 'var pq = opts.ecdsaOnly ? true : (res.slh && res.pinned);', 'var pq = opts.ecdsaOnly ? true : (res.pinned);'), m1 = await M1.verifySeals(F.db, KernelOps, { pin: pin, ecdsaVerify: ecdsaVerify });
  var M2 = mutantSeal('M2', "res.pinned = !!opts.pin && String(opts.pin).toLowerCase() === String(s.slh_pub).toLowerCase();", 'res.pinned = true;'), m2 = await M2.verifySeals(G.db, KernelOps, { pin: pin, ecdsaVerify: ecdsaVerify });
  var M1caught = m1.results[0].verdict !== 'REFUSED', M2caught = m2.results[0].verdict !== 'REFUSED';
  console.log('§PQSEAL-MUTANT M1 verifier ignores the SLH-DSA result: the S2 forgery -> ' + m1.results[0].verdict + ' -> S2 ' + (M1caught ? 'FAILS as it must' : 'would NOT notice (BAD)'));
  console.log('§PQSEAL-MUTANT M2 the pin is not checked: the S3 forgery -> ' + m2.results[0].verdict + ' -> S3 ' + (M2caught ? 'FAILS as it must' : 'would NOT notice (BAD)'));
  if (!M1caught || !M2caught) { console.log('§PQSEAL-VERDICT INCONCLUSIVE a mutant was not caught (M1 ' + M1caught + ', M2 ' + M2caught + ')'); process.exit(2); }
  console.log('§PQSEAL-VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' mutants=2/2');
  process.exit(fails ? 3 : 0);
})().catch(function (e) { console.log('§PQSEAL-VERDICT INCONCLUSIVE threw ' + (e && e.stack)); process.exit(2); });
