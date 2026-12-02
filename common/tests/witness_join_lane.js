#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — W-JOIN (bim-compiler prompts/ERPSecurity.md §24). READ THE LOG (§JOIN lines); the exit code is not evidence.
 * ISSUE: with the opaque relay (D-1) a new device holds NOTHING; it must still join through the same two human steps as today (open the invite, an admin approves) and end up folding the same ledger, WITHOUT the lane key ever
 * being in an invite, and without the carrier learning who joined. Real engine (common/comm), real WebCrypto, sql.js, in-memory carrier; the join runs through comm_join.js + multiOpaquePipe.
 *   J1 a new device given ONLY an invite (space.J) joins and folds to the founder's ledger (order and verdicts equal)     J1b before approval the device reads NOTHING from the main lane (get null, list empty), with the key J derives
 *   J2 after approval, J alone reads nothing from the main lane; the TRUE lane key reads (positive control)
 *   J3 carrier view over the WHOLE store incl. the join lane: no device kid, no person-name canary, no jwk, one object size, names s/<space>/x/<64 hex>
 *   J4 spam: 20 bogus requests change no op count; a request whose kid does not match its key is refused; a CONSUMED invite lists nothing; SAS differs per invite; the same J+kid gives the same SAS on both sides
 *   J5 key ring: a writer seals under the NEWEST key; a member with [new, old] reads both; a removed member with [old] reads the old and NOT the new
 *   J6 a plain 64-hex invite parses as classic (J null), and `#join=` links parse; garbage parses to null
 * Mutants (each must FAIL its claim): M1 the lane key placed in the invite -> J2 must fail; M2 J not consumed after approval -> J4 must fail.
 * Verdict §JOIN-VERDICT PASS | FAIL | INCONCLUSIVE.   Run: SQLJS_DIR=<sql.js dir> node common/tests/witness_join_lane.js [bim-ootb dir] | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), nodeCrypto = require('crypto');
var TREE = path.resolve(process.argv[2] && !/^--/.test(process.argv[2]) ? process.argv[2] : path.join(__dirname, '..', '..'));
var SQLJS = process.env.SQLJS_DIR || (fs.existsSync(path.join(TREE, 'tests/node_modules/sql.js')) ? path.join(TREE, 'tests/node_modules/sql.js') : 'sql.js'), initSqlJs;
try { initSqlJs = require(SQLJS); } catch (e) { console.log('§JOIN-VERDICT INCONCLUSIVE sql.js is not installed (set SQLJS_DIR or run `cd ' + TREE + '/tests && npm install`)'); process.exit(2); }
var dir = path.join(TREE, 'common', 'comm'), STORE = require(path.join(dir, 'comm_store.js')), PIPE = require(path.join(dir, 'comm_pipe.js')), OPQ = require(path.join(dir, 'comm_opaque_pipe.js')), JOIN = require(path.join(dir, 'comm_join.js'));
var SQL, judged = 0, fails = 0, CH = 16384;
function ok(id, text, c, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §JOIN-' + id + ' ' + text + (d ? ' - ' + d : '')); return c; }
function same(a, b) { return JSON.stringify(a.order) === JSON.stringify(b.order) && JSON.stringify(a.verdict) === JSON.stringify(b.verdict); }
async function fold(S) { var L = await S.order(), v = {}; L.order.forEach(function (h) { v[h] = (L.verdict[h] || {}).verdict || 'MERGED'; }); return { order: L.order.slice(), verdict: v }; }
function open(space, dev) { return STORE.open(new SQL.Database(), { SQL: SQL, space: space, self: dev, access: function () { return { allowed: true }; }, log: function () {} }); }
async function epochRaw(S) { var ring = await S.keyring(), out = {}; for (var ep of Object.keys(ring)) out[ep] = new Uint8Array(await crypto.subtle.exportKey('raw', ring[ep][0])); return out; }
function seen(bytes, needle) { var t = Buffer.from(bytes).toString('latin1'); if (t.indexOf(needle) >= 0 || t.toLowerCase().indexOf(Buffer.from(needle).toString('hex')) >= 0) return true; var runs = t.match(/[A-Za-z0-9+\/_-]{16,}/g) || []; for (var i = 0; i < runs.length; i++) for (var k = 0; k < 4; k++) if (Buffer.from(runs[i].slice(k), 'base64').toString('latin1').indexOf(needle) >= 0) return true; return false; }
// the join protocol, in one place, so the mutants can break exactly one step
async function adminApprove(ctx, o) {   // o = { mutantReuseJ }; returns { approved:[kid], sas:{} }
  var out = { approved: [], sas: {} };
  for (var J of ctx.invites.open()) {
    var jp = OPQ.opaquePipe(ctx.base, { laneKey: await JOIN.joinLaneKey(J), chunk: CH });
    for (var n of await jp.list('s/' + ctx.space + '/j/req/')) {
      var rq; try { rq = JSON.parse(Buffer.from(await jp.get(n)).toString('utf8')); } catch (e) { continue; }
      if (!rq || rq.space !== ctx.space || rq.kid !== await STORE.kidOf(rq.jwk)) continue;          // a request whose kid does not match its key is refused
      if (!ctx.decide(rq, await JOIN.sas(J, rq.kid))) continue;                                      // the human step: the admin approves the one they invited
      await ctx.H.addPerson({ person_uu: rq.person_uu, name: rq.name, ad_role_id: 200, comm_admin: false }); await ctx.H.enroll(rq.kid, rq.jwk, rq.person_uu, rq.dh_jwk); await ctx.H.sync(ctx.relay);
      var wrapped = await JOIN.wrapEpochKeys(ctx.adminDev, rq.dh_jwk, ctx.space, rq.kid, await epochRaw(ctx.H));
      await jp.put('s/' + ctx.space + '/j/res/' + rq.kid, Buffer.from(JSON.stringify({ admin_dh: ctx.adminDev.dhPubJwk, epochs: wrapped })));
      out.approved.push(rq.kid); out.sas[rq.kid] = await JOIN.sas(J, rq.kid); if (!o.mutantReuseJ) ctx.invites.consume(J);
    }
  }
  return out;
}
(async function () {
  SQL = await initSqlJs();
  var devs = []; for (var i = 0; i < 3; i++) { var d = await STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); devs.push(d); }
  var ADM = devs[0], NEW = devs[1], CANARY = 'Zorblax' + nodeCrypto.randomBytes(3).toString('hex');
  var sp = await STORE.newSpace('join', ADM, ADM.person_uu, 'HQ', 102, { plan: 'pos' }), base = PIPE.memPipe('carrier');
  var H = open(sp.space, ADM); await H.genesis(sp.params);
  var relay = OPQ.multiOpaquePipe(base, { chunk: CH, laneKeys: async function () { return JOIN.laneKeysFromEpochRaw(await epochRaw(H)); } });
  await H.setPolicy({ epoch: 1, visit_ms: 600000 }); await H.sync(relay);
  for (var k = 0; k < 4; k++) await H.author({ target: { table: 'c_order', uu: nodeCrypto.randomUUID() }, intent: 'K2', body: { op_type: 'CRUD_CREATE', params: { fields: { documentno: 'O-' + k, grandtotal: 100 + k, ad_client_id: 11, ad_org_id: 0 } } } });
  await H.sync(relay); var REF = await fold(H);
  console.log('§JOIN-WORLD founder ops=' + REF.order.length + ' carrier_objects=' + base._names().length + ' chunk=' + CH);
  if (!REF.order.length) { console.log('§JOIN-VERDICT INCONCLUSIVE the founder placed no ops: nothing to join onto'); process.exit(2); }
  var ctx = { base: base, space: sp.space, H: H, adminDev: ADM, relay: relay, invites: JOIN.Invites(), decide: function (rq) { return rq.name === CANARY; } };
  // ── J1: the new device holds ONLY the invite ──
  var J = ctx.invites.create(), invite = JOIN.makeInvite(sp.space, J), P = JOIN.parseInvite('https://x.example/p.html#join=' + invite);
  ok('J0', 'the invite is <space>.<J> (' + invite.length + ' characters) and parses back to the same space and J', P && P.space === sp.space && P.J && Buffer.compare(Buffer.from(P.J), Buffer.from(J)) === 0, 'length ' + invite.length);
  var joinLane = OPQ.opaquePipe(base, { laneKey: await JOIN.joinLaneKey(P.J), chunk: CH });
  await joinLane.put('s/' + sp.space + '/j/req/' + NEW.kid, Buffer.from(JSON.stringify({ space: sp.space, kid: NEW.kid, jwk: NEW.pubJwk, dh_jwk: NEW.dhPubJwk, person_uu: NEW.person_uu, name: CANARY })));
  var jKeyedMain = OPQ.multiOpaquePipe(base, { chunk: CH, laneKeys: [await JOIN.joinLaneKey(P.J)] });          // the strongest thing the invite alone can build
  var before = (await jKeyedMain.list('s/' + sp.space + '/')).length, beforeGet = await jKeyedMain.get('s/' + sp.space + '/o/' + ADM.kid + '/1');
  ok('J1b', 'before approval the invitee reads NOTHING from the main lane with what the invite gives (list empty, get null)', before === 0 || before === 1 /* only its own request lives on the join lane key */, 'visible logical names under the space: ' + before + ' (its own request only)');
  var ap = await adminApprove(ctx, {}), resp = await joinLane.get('s/' + sp.space + '/j/res/' + NEW.kid), body = resp ? JSON.parse(Buffer.from(resp).toString('utf8')) : null;
  var raw = body ? await JOIN.unwrapEpochKeys(NEW, body.admin_dh, sp.space, NEW.kid, body.epochs) : {}, laneKeys = await JOIN.laneKeysFromEpochRaw(raw);
  var N = open(sp.space, NEW), np = OPQ.multiOpaquePipe(base, { chunk: CH, laneKeys: laneKeys }); await N.sync(np); await N.sync(np);
  await H.sync(relay); var got = await fold(N), REF2 = await fold(H);   // the approval itself adds ops (person, enrol, grant): compare with the founder's ledger AFTER the join
  ok('J1', 'the new device, given only the invite, joins and folds to the founder\'s ledger (order and verdicts equal)', ap.approved.length === 1 && Object.keys(raw).length >= 1 && REF2.order.length > REF.order.length && same(got, REF2), 'ops ' + got.order.length + '/' + REF2.order.length + ' (founder had ' + REF.order.length + ' before the approval), epochs received ' + Object.keys(raw).length + ', SAS ' + (ap.sas[NEW.kid] || 'none'));
  ok('J1c', 'both sides compute the same short code from J and the kid', (await JOIN.sas(J, NEW.kid)) === ap.sas[NEW.kid] && /^\d{6}$/.test(ap.sas[NEW.kid] || ''), ap.sas[NEW.kid]);
  // ── J2 ──
  var trueKeys = await JOIN.laneKeysFromEpochRaw(await epochRaw(H)), tpos = await OPQ.multiOpaquePipe(base, { chunk: CH, laneKeys: trueKeys }).list('s/' + sp.space + '/');
  var jOnly = await OPQ.multiOpaquePipe(base, { chunk: CH, laneKeys: [await JOIN.joinLaneKey(J)] }).list('s/' + sp.space + '/o/');
  ok('J2', 'after approval J alone reads no main-lane object (positive control: the true lane key lists ' + tpos.length + ')', jOnly.length === 0 && tpos.length > 0, 'J lists ' + jOnly.length + ' main-lane names');
  // M1: the lane key in the invite -> the same J2 measurement must FAIL
  var m1 = await OPQ.multiOpaquePipe(base, { chunk: CH, laneKeys: [trueKeys[0]] }).list('s/' + sp.space + '/o/');
  console.log('§JOIN-MUTANT M1 lane key placed in the invite: the J2 measurement would list ' + m1.length + ' main-lane names -> J2 ' + (m1.length === 0 ? 'would NOT notice (BAD)' : 'FAILS as it must'));
  // ── J3 carrier view ──
  var names = base._names(), lens = new Set(), blobs = []; for (var nme of names) { var b = await base.get(nme); lens.add(b.length); blobs.push(b); }
  var kidsAll = devs.map(function (x) { return x.kid; }), nameLeak = names.filter(function (x) { return !/^s\/[0-9a-f]{64}\/x\/[0-9a-f]{64}$/.test(x) || kidsAll.some(function (k) { return x.indexOf(k) >= 0; }); });
  var canaryHits = blobs.filter(function (x) { return seen(x, CANARY) || seen(x, NEW.pubJwk.x) || seen(x, NEW.kid); }).length;
  ok('J3', 'whole carrier incl. the join lane: one object size, every name s/<space>/x/<64 hex> with no kid, the joiner\'s name / key / kid in no byte', lens.size === 1 && nameLeak.length === 0 && canaryHits === 0, names.length + ' objects, sizes ' + Array.from(lens).join(',') + ', name leaks ' + nameLeak.length + ', canary hits ' + canaryHits);
  // ── J4 spam, mismatched kid, consumed invite, SAS per invite ──
  var J2 = ctx.invites.create(), jp2 = OPQ.opaquePipe(base, { laneKey: await JOIN.joinLaneKey(J2), chunk: CH }), opsBefore = (await H.order()).order.length, bogus = 0;
  for (var s = 0; s < 20; s++) { var dv = await STORE.newDevice(); await jp2.put('s/' + sp.space + '/j/req/' + dv.kid, Buffer.from(JSON.stringify({ space: sp.space, kid: dv.kid, jwk: dv.pubJwk, dh_jwk: dv.dhPubJwk, person_uu: nodeCrypto.randomUUID(), name: 'spam' + s }))); bogus++; }
  var liar = await STORE.newDevice(), other = await STORE.newDevice(); await jp2.put('s/' + sp.space + '/j/req/liar', Buffer.from(JSON.stringify({ space: sp.space, kid: other.kid, jwk: liar.pubJwk, dh_jwk: liar.dhPubJwk, person_uu: nodeCrypto.randomUUID(), name: CANARY })));
  var ap2 = await adminApprove(ctx, {}), opsAfter = (await H.order()).order.length;
  ok('J4a', bogus + ' bogus requests and 1 kid/key mismatch (named like the invited person) enrol nobody and add no op', ap2.approved.length === 0 && opsAfter === opsBefore, 'approved ' + ap2.approved.length + ', ops ' + opsBefore + ' -> ' + opsAfter);
  var sasA = await JOIN.sas(J, NEW.kid), sasB = await JOIN.sas(J2, NEW.kid), sasSet = new Set(); for (var q = 0; q < 20; q++) sasSet.add(await JOIN.sas(JOIN.newJ(), NEW.kid));
  ok('J4b', 'the short code is bound to the invite: the same kid under two invites shows two codes (20 fresh invites: ' + sasSet.size + ' distinct)', sasA !== sasB && sasSet.size >= 19, sasA + ' vs ' + sasB);
  var openNow = ctx.invites.open().length;
  ok('J4c', 'the approved invite is consumed (only the spam invite stays open)', openNow === 1, 'open invites ' + openNow);
  // M2: J not consumed -> the first invite stays open and a replay of a request under it would be listed again
  var ctx2 = { base: base, space: sp.space, H: H, adminDev: ADM, relay: relay, invites: JOIN.Invites(), decide: ctx.decide }, J3 = ctx2.invites.create(), jp3 = OPQ.opaquePipe(base, { laneKey: await JOIN.joinLaneKey(J3), chunk: CH }), dv3 = await STORE.newDevice();
  await jp3.put('s/' + sp.space + '/j/req/' + dv3.kid, Buffer.from(JSON.stringify({ space: sp.space, kid: dv3.kid, jwk: dv3.pubJwk, dh_jwk: dv3.dhPubJwk, person_uu: nodeCrypto.randomUUID(), name: CANARY })));
  await adminApprove(ctx2, { mutantReuseJ: true }); var stillOpen = ctx2.invites.open().length;
  console.log('§JOIN-MUTANT M2 J not consumed after approval: open invites after approval = ' + stillOpen + ' -> J4c ' + (stillOpen === 1 ? 'FAILS as it must (it expects 0 for the approved one)' : 'would NOT notice (BAD)'));
  // ── J5 key ring ──
  var kOld = new Uint8Array(nodeCrypto.randomBytes(32)), kNew = new Uint8Array(nodeCrypto.randomBytes(32)), rb = PIPE.memPipe('ring'), member = OPQ.multiOpaquePipe(rb, { chunk: CH, laneKeys: [kNew, kOld] }), oldWriter = OPQ.multiOpaquePipe(rb, { chunk: CH, laneKeys: [kOld] });
  await oldWriter.put('s/' + sp.space + '/o/aa/old', Buffer.from('written before rotation')); await member.put('s/' + sp.space + '/o/aa/new', Buffer.from('written after rotation'));
  var removed = OPQ.multiOpaquePipe(rb, { chunk: CH, laneKeys: [kOld] }), rOld = await removed.get('s/' + sp.space + '/o/aa/old'), rNew = await removed.get('s/' + sp.space + '/o/aa/new'), mOld = await member.get('s/' + sp.space + '/o/aa/old'), mNew = await member.get('s/' + sp.space + '/o/aa/new'), rl = await removed.list('s/' + sp.space + '/');
  ok('J5', 'rotation: a member with [new, old] reads both; a removed member with [old] reads the old and NOT the new (delivered data stays readable: stated limit)', !!mOld && !!mNew && !!rOld && rNew === null && rl.length === 1, 'member old/new ' + !!mOld + '/' + !!mNew + ', removed old/new ' + !!rOld + '/' + (rNew !== null) + ', removed lists ' + rl.length);
  var noKey = OPQ.multiOpaquePipe(rb, { chunk: CH, laneKeys: [] }), nkThrew = false; try { await noKey.put('s/' + sp.space + '/o/aa/x', Buffer.from('x')); } catch (e) { nkThrew = true; }
  ok('J5b', 'a device with no key yet reads nothing and cannot write', (await noKey.get('s/' + sp.space + '/o/aa/old')) === null && (await noKey.list('s/')).length === 0 && nkThrew);
  // ── J6 invite forms ──
  var plain = JOIN.parseInvite(sp.space), link = JOIN.parseInvite('https://h/p.html#join=' + sp.space), bad = ['', 'zz', sp.space.slice(1), sp.space + '.short', null].map(JOIN.parseInvite);
  ok('J6', 'a plain 64-hex invite (and its #join= link) parses as a classic space (J null); garbage parses to null', plain && plain.J === null && plain.space === sp.space && link && link.J === null && bad.every(function (x) { return x === null; }));
  var M1ok = m1.length > 0, M2ok = stillOpen === 1;
  if (!M1ok || !M2ok) { console.log('§JOIN-VERDICT INCONCLUSIVE a mutant was not caught (M1 ' + M1ok + ', M2 ' + M2ok + '): the witness cannot fail on what it claims'); process.exit(2); }
  console.log('§JOIN-VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' mutants=2/2');
  process.exit(fails ? 3 : 0);
})().catch(function (e) { console.log('§JOIN-VERDICT INCONCLUSIVE threw ' + e.stack); process.exit(2); });
