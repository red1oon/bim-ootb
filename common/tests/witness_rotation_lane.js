#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — W-ROTATE (bim-compiler prompts/ERPSecurity.md §29). READ THE LOG (§ROT lines); the exit code is not evidence.
 * ISSUE: the opaque relay's lane key is derived from the EPOCH key, so removing a member (the engine's REVOKE -> REKEY epoch n+1) must (a) keep every REMAINING member able to follow, including one that was offline across two rotations,
 * and (b) leave the removed member unable to read anything written after the rotation. The first probe found a DEADLOCK: the REKEY/grant bundle is written under the NEW lane, so remaining members could not read the bundle carrying their own new key.
 * The fix under test: a SIGNED ROLLOVER NOTE under the OLD lane (comm_join.js publishRollover / pollRollover). Real engine (revoke, REKEY, grants), real WebCrypto, sql.js; carrier = memory (default) | --standin (ghPipe vs the in-process GitHub stand-in) | --github (red1oon/bim-teams-pipe, own branches only, deleted after).
 *   CTL  without the note (the old behaviour) the remaining member A is STUCK: ring {1}, post-rotation op unseen        (proves the witness can see the deadlock)
 *   R1   after revoking M: A (and B offline across TWO rotations, and X until it is revoked) end with ring {1,2,3}/{1,2,3}/{1,2} and read every op they were entitled to; H, A, B fold equal
 *   R2   M reads none of AFTER-R1 / AFTER-R2; X reads AFTER-R1 but not AFTER-R2; neither can LIST a post-rotation bundle (only the rollover notes sit on the old lane)
 *   R3   a note is wrapped to its addressee: M cannot unwrap A's note
 *   R4   a note from a REVOKED author is refused (ring unchanged); MUTANT: the same note with the roster check removed poisons the ring (must be caught)
 *   R5   carrier view after both rotations: one object size, names s/<space>/x/<64 hex>, no kid, a planted business canary and person name in no byte
 * Verdict §ROT-VERDICT PASS | FAIL | INCONCLUSIVE.   Run: SQLJS_DIR=<sql.js dir> node common/tests/witness_rotation_lane.js [--standin|--github] [--gap-ms=3000] | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), cp = require('child_process'), nodeCrypto = require('crypto');
var ARGS = process.argv.slice(2), MODE = ARGS.indexOf('--github') >= 0 ? 'github' : ARGS.indexOf('--standin') >= 0 ? 'standin' : 'mem', GAP = Number((ARGS.filter(function (a) { return /^--gap-ms=/.test(a); })[0] || '').slice(9)) || (MODE === 'github' ? 3000 : 0);
var TREE = path.resolve(path.join(__dirname, '..', '..')), SQLJS = process.env.SQLJS_DIR || (fs.existsSync(path.join(TREE, 'tests/node_modules/sql.js')) ? path.join(TREE, 'tests/node_modules/sql.js') : 'sql.js'), initSqlJs;
try { initSqlJs = require(SQLJS); } catch (e) { console.log('§ROT-VERDICT INCONCLUSIVE sql.js is not installed (set SQLJS_DIR)'); process.exit(2); }
var dir = path.join(TREE, 'common', 'comm'), STORE = require(path.join(dir, 'comm_store.js')), PIPE = require(path.join(dir, 'comm_pipe.js')), OPQ = require(path.join(dir, 'comm_opaque_pipe.js')), JOIN = require(path.join(dir, 'comm_join.js'));
var SQL, CH = 16384, judged = 0, fails = 0, TOKEN = null, API = 'https://api.github.com', STANDSRV = null, CREATED = [];
function ok(id, text, c, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §ROT-' + id + ' ' + text + (d ? ' - ' + d : '')); return c; }
function open(space, dev) { return STORE.open(new SQL.Database(), { SQL: SQL, space: space, self: dev, access: function () { return { allowed: true }; }, log: function () {} }); }
async function raw(S) { var ring = await S.keyring(), out = {}; for (var ep of Object.keys(ring)) out[ep] = new Uint8Array(await crypto.subtle.exportKey('raw', ring[ep][0])); return out; }
function seen(bytes, needle) { var t = Buffer.from(bytes).toString('latin1'); if (t.indexOf(needle) >= 0) return true; var runs = t.match(/[A-Za-z0-9+\/_-]{16,}/g) || []; for (var i = 0; i < runs.length; i++) for (var k = 0; k < 4; k++) if (Buffer.from(runs[i].slice(k), 'base64').toString('latin1').indexOf(needle) >= 0) return true; return false; }
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
async function fold(S) { var L = await S.order(), v = {}; L.order.forEach(function (h) { v[h] = (L.verdict[h] || {}).verdict || 'MERGED'; }); return { o: L.order.slice(), v: v }; }

async function world() {
  var W = { D: {}, S: {}, P: {}, boot: {}, base: {}, ring: function (n) { return Object.keys(W.have[n] || {}).sort().join(','); }, have: {} };
  for (var n of ['H', 'A', 'M', 'B', 'X']) { var d = await STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); W.D[n] = d; }
  var sp = await STORE.newSpace('rot', W.D.H, W.D.H.person_uu, 'HQ', 102, { plan: 'pos' }); W.space = sp.space;
  var shared = PIPE.memPipe('carrier'); W.shared = shared;
  Object.keys(W.D).forEach(function (n) {
    if (MODE === 'mem') W.base[n] = shared;
    else { W.base[n] = PIPE.ghPipe({ owner: 'red1oon', repo: 'bim-teams-pipe', token: TOKEN, self: W.D[n].kid, minGapMs: GAP, api: API, opaque: true, branch: nodeCrypto.randomBytes(32).toString('hex') }); CREATED.push(W.base[n].branchOf(W.D[n].kid)); }
  });
  W.S.H = open(sp.space, W.D.H); await W.S.H.genesis(sp.params);
  Object.keys(W.D).forEach(function (n) { W.P[n] = OPQ.multiOpaquePipe(W.base[n], { chunk: CH, laneKeys: async function () { return JOIN.laneKeysFromEpochRaw(Object.assign({}, W.boot[n] || {}, W.S[n] ? await raw(W.S[n]) : {})); } }); });
  await W.S.H.setPolicy({ epoch: 1, visit_ms: 600000 });
  for (var m of ['A', 'M', 'B', 'X']) { await W.S.H.addPerson({ person_uu: W.D[m].person_uu, name: 'Person-' + m, ad_role_id: 200, comm_admin: false }); await W.S.H.enroll(W.D[m].kid, W.D[m].pubJwk, W.D[m].person_uu, W.D[m].dhPubJwk); }
  await W.S.H.sync(W.P.H); var e1 = await raw(W.S.H);
  for (var m2 of ['A', 'M', 'B', 'X']) { W.S[m2] = open(sp.space, W.D[m2]); W.boot[m2] = Object.assign({}, e1); await W.S[m2].sync(W.P[m2]); await W.S[m2].sync(W.P[m2]); }
  W.op = async function (who, tag, extra) { await W.S[who].author({ target: { table: 'c_order', uu: nodeCrypto.randomUUID() }, intent: 'K2', body: { op_type: 'CRUD_CREATE', params: { fields: Object.assign({ documentno: tag, grandtotal: 1, ad_client_id: 11, ad_org_id: 0 }, extra || {}) } } }); };
  W.sees = async function (who, tag) { return W.S[who].query("SELECT COUNT(*) n FROM cl_op WHERE envelope LIKE ?", ['%' + tag + '%'])[0].n; };
  W.laneFor = function (n) { return async function (rawKey) { return OPQ.opaquePipe(W.base[n], { laneKey: await JOIN.laneKeyFromEpoch(rawKey), chunk: CH }); }; };
  W.memberOfFor = function (R, includeRevoked) { return function (kid) { var d = R.devices[kid]; return d && (includeRevoked || R.revokes[kid] == null) && d.jwk && d.dh ? { jwk: d.jwk, dh: d.dh } : null; }; };
  W.visit = async function (n, poll) { var learned = []; if (poll) { var R = (await W.S[n].order()).roster, have = Object.assign({}, W.boot[n], await raw(W.S[n])); learned = await JOIN.pollRollover(W.D[n], W.space, have, W.laneFor(n), W.memberOfFor(R, false)); W.boot[n] = have; } await W.S[n].sync(W.P[n]); await W.S[n].sync(W.P[n]); return learned; };
  W.ringOf = async function (n) { return Object.keys(Object.assign({}, W.boot[n] || {}, await raw(W.S[n]))).sort().join(','); };
  W.rotate = async function (kid, publish) {            // the admin's side: revoke, visit (the engine REKEYs), then the signed notes under the OLD lane
    var fr = await W.S.H.frontier(); await W.S.H.revoke(kid, fr[kid] || 1); await W.S.H.sync(W.P.H); await W.S.H.sync(W.P.H);
    var rawH = await raw(W.S.H), top = Math.max.apply(null, Object.keys(rawH).map(Number)), R = (await W.S.H.order()).roster;
    var members = Object.keys(R.devices).filter(function (k) { return k !== W.D.H.kid && R.revokes[k] == null && R.devices[k].dh; }).map(function (k) { return { kid: k, dh: R.devices[k].dh }; });
    var n = publish ? await JOIN.publishRollover(W.D.H, await W.laneFor('H')(rawH[top - 1]), W.space, top, rawH[top], members) : 0;
    return { epoch: top, notes: n, members: members.length };
  };
  return W;
}
async function logicalNames(W) { return OPQ.multiOpaquePipe(W.base.H, { chunk: CH, laneKeys: async function () { return JOIN.laneKeysFromEpochRaw(await raw(W.S.H)); } }).list('s/' + W.space + '/'); }

(async function main() {
  console.log('§ROT-HEADER mode=' + MODE + ' gap_ms=' + GAP + ' node=' + process.version + ' at=' + new Date().toISOString());
  SQL = await initSqlJs();
  if (MODE === 'standin') { STANDSRV = await require('./gh_standin.js').start(); API = 'http://127.0.0.1:' + STANDSRV.port; TOKEN = 'standin'; }
  if (MODE === 'github') { try { TOKEN = cp.execSync('gh auth token', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { TOKEN = null; } if (!TOKEN) { console.log('§ROT-VERDICT INCONCLUSIVE no GitHub token'); process.exit(2); } }
  var CAN = 'CNR' + nodeCrypto.randomBytes(6).toString('hex');
  try {
    // ── CTL: the old behaviour (no note) ──
    var C = await world(); await C.op('H', 'C-BEFORE'); for (var w0 of ['H', 'A', 'H']) await C.visit(w0, false);
    var rc = await C.rotate(C.D.M.kid, false); await C.op('H', 'C-AFTER'); await C.S.H.sync(C.P.H); await C.visit('A', false);
    var ctlStuck = (await C.ringOf('A')) === '1' && (await C.sees('A', 'C-AFTER')) === 0 && rc.epoch === 2;
    ok('CTL', 'WITHOUT the rollover note the remaining member A is stuck: ring {1}, the post-rotation op unseen (the deadlock this design fixes)', ctlStuck, 'rotated to epoch ' + rc.epoch + ', A ring {' + await C.ringOf('A') + '}, A sees C-AFTER ' + await C.sees('A', 'C-AFTER'));
    // ── the scenario: two rotations, B offline across both ──
    var W = await world(); await W.op('H', 'E1-H'); await W.op('M', 'E1-M'); await W.op('X', 'E1-X'); for (var w1 of ['H', 'A', 'M', 'X', 'H', 'A', 'M', 'X']) await W.visit(w1, false);
    var pre = await logicalNames(W), r1 = await W.rotate(W.D.M.kid, true);
    await W.op('H', 'AFTER-R1', { note: CAN }); await W.S.H.sync(W.P.H);
    var lA = await W.visit('A', true), lX = await W.visit('X', true), lM = await W.visit('M', true);
    var r2 = await W.rotate(W.D.X.kid, true); await W.op('H', 'AFTER-R2', { note: CAN }); await W.S.H.sync(W.P.H);
    var lA2 = await W.visit('A', true), lX2 = await W.visit('X', true), lM2 = await W.visit('M', true), lB = await W.visit('B', true);   // B was offline across both rotations
    console.log('§ROT-STEPS rotation1 epoch=' + r1.epoch + ' notes=' + r1.notes + ' | rotation2 epoch=' + r2.epoch + ' notes=' + r2.notes + ' | A learned ' + JSON.stringify(lA.concat(lA2)) + ' | B learned (offline across both) ' + JSON.stringify(lB));
    var ring = {}; for (var n of ['H', 'A', 'B', 'X', 'M']) ring[n] = await W.ringOf(n);
    var fH = await fold(W.S.H), fA = await fold(W.S.A), fB = await fold(W.S.B);
    ok('R1', 'remaining members follow: ring H/A/B = {1,2,3}, B (offline across two rotations) caught up through the chain, A and B read every op, and H, A, B fold equal',
       ring.H === '1,2,3' && ring.A === '1,2,3' && ring.B === '1,2,3' && (await W.sees('A', 'AFTER-R2')) === 1 && (await W.sees('B', 'AFTER-R1')) === 1 && (await W.sees('B', 'AFTER-R2')) === 1 && same(fA, fB) && same(fA, fH),
       'rings H ' + ring.H + ' A ' + ring.A + ' B ' + ring.B + '; ops folded ' + fA.o.length + '/' + fB.o.length + '/' + fH.o.length);
    var mR1 = await W.sees('M', 'AFTER-R1'), mR2 = await W.sees('M', 'AFTER-R2'), xR1 = await W.sees('X', 'AFTER-R1'), xR2 = await W.sees('X', 'AFTER-R2');
    var all = await logicalNames(W), post = all.filter(function (x) { return pre.indexOf(x) < 0; }), postBundles = post.filter(function (x) { return x.indexOf('/rk/') < 0; });
    var mList = await OPQ.multiOpaquePipe(W.base.M, { chunk: CH, laneKeys: async function () { return JOIN.laneKeysFromEpochRaw(W.boot.M); } }).list('s/' + W.space + '/'), mSeesPost = mList.filter(function (x) { return post.indexOf(x) >= 0 && x.indexOf('/rk/') < 0; });
    var xList = await OPQ.multiOpaquePipe(W.base.X, { chunk: CH, laneKeys: async function () { return JOIN.laneKeysFromEpochRaw(Object.assign({}, W.boot.X, await raw(W.S.X))); } }).list('s/' + W.space + '/'), xPostR2 = postBundles.filter(function (x) { return xList.indexOf(x) >= 0; }).length;
    ok('R2', 'the removed members read only what they were entitled to: M reads neither AFTER-R1 nor AFTER-R2 and lists no post-rotation bundle; X (removed in rotation 2) reads AFTER-R1 but not AFTER-R2; rings M {' + ring.M + '} X {' + ring.X + '}',
       mR1 === 0 && mR2 === 0 && mSeesPost.length === 0 && postBundles.length > 2 && xR1 === 1 && xR2 === 0 && ring.M === '1' && ring.X === '1,2',
       'M sees R1/R2 ' + mR1 + '/' + mR2 + ', M lists ' + mSeesPost.length + ' of ' + postBundles.length + ' post-rotation bundles; X sees R1/R2 ' + xR1 + '/' + xR2 + ', X lists ' + xPostR2 + ' of ' + postBundles.length + ' (a bundle written under lane 3 is unlistable by it; those under lane 2 it could still list)');
    // R3 a note is wrapped to its addressee
    var lane1A = await W.laneFor('M')(W.boot.M[1]), notesToA = await lane1A.list(JOIN.rkName(W.space, 2, W.D.A.kid) + '/'), noteA = notesToA.length ? JSON.parse(Buffer.from(await lane1A.get(notesToA[0])).toString('utf8')) : null, mUnwrap = 'not tried', Rm = (await W.S.A.order()).roster;
    if (noteA) { try { await JOIN.unwrapEpochKeys(W.D.M, Rm.devices[noteA.from].dh, W.space, W.D.M.kid, [{ epoch: 2, wrapped: noteA.wrapped }]); mUnwrap = 'OPENED (bad)'; } catch (e) { mUnwrap = 'refused'; } }
    ok('R3', 'a rollover note is wrapped to its addressee: M can LIST A\'s note on the old lane (it holds that lane) but cannot unwrap it', !!noteA && mUnwrap === 'refused', 'notes for A on lane 1: ' + notesToA.length + ', M unwrap ' + mUnwrap);
    // R4 a note from a REVOKED author is refused; the same note with the roster check removed poisons the ring (mutant)
    var fb = PIPE.memPipe('forge'), haveA = Object.assign({}, W.boot.A, await raw(W.S.A)), topA = Math.max.apply(null, Object.keys(haveA).map(Number)), bogus = new Uint8Array(nodeCrypto.randomBytes(32));
    var fbLane = OPQ.opaquePipe(fb, { laneKey: await JOIN.laneKeyFromEpoch(haveA[topA]), chunk: CH }); await JOIN.publishRollover(W.D.M, fbLane, W.space, topA + 1, bogus, [{ kid: W.D.A.kid, dh: Rm.devices[W.D.A.kid].dh }]);
    var good = Object.assign({}, haveA), refused = await JOIN.pollRollover(W.D.A, W.space, good, async function (k) { return OPQ.opaquePipe(fb, { laneKey: await JOIN.laneKeyFromEpoch(k), chunk: CH }); }, W.memberOfFor(Rm, false));
    var bad = Object.assign({}, haveA), poisoned = await JOIN.pollRollover(W.D.A, W.space, bad, async function (k) { return OPQ.opaquePipe(fb, { laneKey: await JOIN.laneKeyFromEpoch(k), chunk: CH }); }, W.memberOfFor(Rm, true));
    ok('R4', 'a note from a REVOKED author (M, valid signature) is refused: A\'s ring is unchanged', refused.length === 1 && !!refused[0].refused && Object.keys(good).length === Object.keys(haveA).length, JSON.stringify(refused));
    var mutantCaught = Object.keys(bad).length > Object.keys(haveA).length && Buffer.compare(Buffer.from(bad[topA + 1]), Buffer.from(bogus)) === 0;
    console.log('§ROT-MUTANT the same note with the roster/revocation check removed poisons A\'s ring with the attacker\'s key: ' + mutantCaught + ' -> R4 ' + (mutantCaught ? 'FAILS as it must' : 'would NOT notice (BAD)'));
    // R5 carrier view
    var names = MODE === 'mem' ? W.shared._names() : await PIPE.ghPipe({ owner: 'red1oon', repo: 'bim-teams-pipe', token: TOKEN, self: 'reader', minGapMs: GAP, api: API }).list('s/' + W.space + '/'), rd = MODE === 'mem' ? W.shared : PIPE.ghPipe({ owner: 'red1oon', repo: 'bim-teams-pipe', token: TOKEN, self: 'reader', minGapMs: GAP, api: API });
    var lens = new Set(), leaks = 0, kids = Object.keys(W.D).map(function (k) { return W.D[k].kid; }); for (var nm of names) { var b = await rd.get(nm); if (b) { lens.add(b.length); if (seen(b, CAN) || seen(b, 'Person-A') || kids.some(function (k) { return seen(b, k); })) leaks++; } }
    var nameLeak = names.filter(function (x) { return !/^s\/[0-9a-f]{64}\/x\/[0-9a-f]{64}$/.test(x) || kids.some(function (k) { return x.indexOf(k) >= 0; }); }).length;
    ok('R5', 'carrier after two rotations (' + MODE + '): one object size, every name s/<space>/x/<64 hex>, no kid, the business canary and a person name in no byte', lens.size === 1 && lens.has(CH) && nameLeak === 0 && leaks === 0 && names.length > 10, names.length + ' objects, sizes ' + Array.from(lens).join(',') + ', name leaks ' + nameLeak + ', plaintext objects ' + leaks);
    if (MODE !== 'mem') { var rq = 0, wr = 0, cm = 0; [W, C].forEach(function (x) { Object.keys(x.base).forEach(function (k) { var t = x.base[k].stats || {}; rq += t.reqs || 0; wr += t.writes || 0; cm += t.commits || 0; }); }); console.log('§ROT-COST ' + MODE + ' requests=' + rq + ' writes=' + wr + ' commits=' + cm + ' (both worlds: control + the two-rotation scenario, 10 devices)'); }
    var bad2 = !ctlStuck || !mutantCaught;
    if (bad2) { console.log('§ROT-VERDICT INCONCLUSIVE a control or mutant did not fire (ctl ' + ctlStuck + ', mutant ' + mutantCaught + '): the witness cannot fail on what it claims'); process.exitCode = 2; }
    else { console.log('§ROT-VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' mode=' + MODE + ' mutants=1/1 control=deadlock-reproduced'); process.exitCode = fails ? 3 : 0; }
  } finally {
    if (MODE === 'github') { var del = {}; for (var b2 of CREATED) { var r = await fetch(API + '/repos/red1oon/bim-teams-pipe/git/refs/heads/' + b2, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/vnd.github+json' } }).then(function (x) { return x.status; }).catch(function () { return 'err'; }); del[r] = (del[r] || 0) + 1; } console.log('§ROT cleanup deleted_only_own_branches=' + JSON.stringify(del) + ' of ' + CREATED.length); }
    if (STANDSRV) STANDSRV.close();
  }
})().catch(function (e) { console.log('§ROT-VERDICT INCONCLUSIVE threw ' + e.stack); process.exit(2); });
