#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — W-SEC-9c (+9a, 9b probes). bim-compiler prompts/ERPSecurity.md §20-§21. READ THE LOG (§RELMETA lines): the exit code is not evidence.
 * ISSUE: what does the CARRIER (relay / GitHub) see after a scripted day? §21 claims for the minimised relay: (C1) no object name holds a device key id; (C2) object sizes carry no information (few buckets);
 * (C3) a planted BUSINESS canary (a field value) is nowhere in any stored byte, as text, base64 or hex; (C4) a planted PERSON-NAME canary is nowhere (identity ops are plaintext by design today, comm_store.js:20-21).
 * EXPECTED ON THE CURRENT RELAY: C3 holds; C1, C2, C4 FAIL (that is the proof the witness can see the leak and what D-1 must fix). Control: the scanner must flag a planted plaintext object, else INCONCLUSIVE.
 * The world is the W-RESTORE-DRILL world (block below copied byte for byte from common/tests/witness_restore_drill.js lines 14-61, only the two canary insertions differ).
 * Verdict: §RELMETA-VERDICT PASS | FAIL | INCONCLUSIVE.   Run: node common/tests/witness_relay_metadata.js [bim-ootb dir] [--k 3] [--rounds 2] | tee <log> */
'use strict';
var CANARY_BIZ = 'CNR' + require('crypto').randomBytes(8).toString('hex'), CANARY_PERSON = 'Zorblax' + require('crypto').randomBytes(3).toString('hex') + '-';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), cp = require('child_process'), nodeCrypto = require('crypto');
var ARGS = process.argv.slice(2); function arg(n, d) { var i = ARGS.indexOf('--' + n); return i >= 0 ? Number(ARGS[i + 1]) : d; }
var POS = ARGS.filter(function (a, i) { return !/^--/.test(a) && !/^--/.test(ARGS[i - 1] || ''); });
var TREE = path.resolve(POS[0] || path.join(__dirname, '..', '..')), K = arg('k', 4), ROUNDS = arg('rounds', 3);
var SQLJS = process.env.SQLJS_DIR || (fs.existsSync(path.join(TREE, 'tests/node_modules/sql.js')) ? path.join(TREE, 'tests/node_modules/sql.js') : 'sql.js');
var initSqlJs; try { initSqlJs = require(SQLJS); } catch (e) { console.log('§RD_VERDICT INCONCLUSIVE sql.js is not installed: run `cd ' + TREE + '/tests && npm install`'); process.exit(2); }
var OPAQUE = ARGS.indexOf('--opaque') >= 0, CARRIER = null, LANE = new Uint8Array(require('crypto').randomBytes(32)), CHUNK = arg('chunk', 16384);
var SQL, fails = 0, judged = 0, inc = 0;
function ok(a, c, label, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §RD-' + a + ' ' + label + (d ? ' - ' + d : '')); return c; }
function vac(a, label) { inc++; console.log('   INCONCLUSIVE §RD-' + a + ' ' + label + ' (nothing was judged)'); }
var dir = process.env.RD_COMM || path.join(TREE, 'common', 'comm');
var E = { ENV: require(path.join(dir, 'comm_envelope.js')), STORE: require(path.join(dir, 'comm_store.js')), ROS: require(path.join(dir, 'comm_roster.js')), PIPE: require(path.join(dir, 'comm_pipe.js')) };
// ── host stub (same rules as W-READ-SCOPE hostCfg) ──
function hostCfg(w) { return {
  laneOf: function (spec) { var t = spec.target.table; if (t === 't_up') return 'hub'; if (t === 't_down') { var a = w.addr[String(spec.target.uu).toLowerCase()]; return a ? 'p_' + a : null; } return null; },
  read: function (c) { var d = c.roster.devices[c.self.kid]; if (!d) return []; return c.roster.roleAt(c.self.kid, Infinity).ad_role_id === 102 ? ['hub'] : ['p_' + d.person]; },
  wantHead: function (kid, c) { var d = c.roster.devices[kid], me = c.roster.devices[c.self.kid]; if (!d) return false; return c.roster.roleAt(kid, Infinity).ad_role_id === 102 || (!!me && d.person === me.person) || c.roster.roleAt(c.self.kid, Infinity).ad_role_id === 102; },
  holds: function (aud, kid, c) { var d = c.roster.devices[kid]; if (!d) return false; var hub = c.roster.roleAt(kid, Infinity).ad_role_id === 102;
    if (aud === 'hub') return hub; var m = /^p_(.+)$/.exec(String(aud)); return !!m && (hub || d.person === m[1]); } }; }
function uid(s) { var h = nodeCrypto.createHash('sha1').update(s).digest('hex'); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-8' + h.slice(17, 20) + '-' + h.slice(20, 32); }
function fields(x) { return Object.assign({ ad_client_id: 11, ad_org_id: 0 }, x || {}); }

// world: H (idx 0, hub 102) + K stations (idx 1..K, own persons) + X2 = a 2nd device of station 1's person (idx K+1). Fresh keys every world.
async function world(E) {
  var devs = []; for (var i = 0; i < K + 2; i++) { var d = await E.STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); devs.push(d); }
  devs[K + 1].person_uu = devs[0].person_uu;      // the DEPUTY: a second hub device of H's person (reads every audience, authors nothing)
  var sp = await E.STORE.newSpace('umw', devs[0], devs[0].person_uu, 'HQ', 102, { plan: 'pos' });
  var w = { E: E, devs: devs, sp: sp, addr: {}, relay: (function () { CARRIER = E.PIPE.memPipe('um'); return OPAQUE ? require(path.join(dir, 'comm_opaque_pipe.js')).opaquePipe(CARRIER, { laneKey: LANE, chunk: CHUNK }) : CARRIER; })(), ts: 1700000100000, n: 0 };
  w.open = function (i, db) { var S = E.STORE.open(db || new SQL.Database(), { SQL: SQL, space: sp.space, self: devs[i], access: function () { return { allowed: true }; }, log: function () {} });
    if (typeof S.setMailbox === 'function') S.setMailbox(hostCfg(w)); return S; };
  w.S = devs.map(function (d, i) { return w.open(i); });
  var H = w.S[0]; await H.genesis(sp.params);
  for (var j = 1; j <= K; j++) { await H.addPerson({ person_uu: devs[j].person_uu, name: CANARY_PERSON + j, ad_role_id: 200, comm_admin: false }); await H.enroll(devs[j].kid, devs[j].pubJwk, devs[j].person_uu, devs[j].dhPubJwk); }
  await H.enroll(devs[K + 1].kid, devs[K + 1].pubJwk, devs[K + 1].person_uu, devs[K + 1].dhPubJwk);
  await H.setPolicy({ epoch: 1, visit_ms: 600000 });
  await H.sync(w.relay); for (var s = 1; s < w.S.length; s++) await w.S[s].sync(w.relay); await H.sync(w.relay); for (s = 1; s < w.S.length; s++) await w.S[s].sync(w.relay);
  return w;
}
// one round: each station sends one UP, the hub collects and sends one DOWN to each person, everyone collects
async function round(w) {
  var H = w.S[0];
  for (var j = 1; j <= K; j++) { await w.S[j].author({ target: { table: 't_up', uu: uid('up' + j + '-' + w.n + w.sp.space) }, intent: 'K2', ts: w.ts++, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ amt: j, note: CANARY_BIZ }) } } }); await w.S[j].sync(w.relay); }
  await H.sync(w.relay);
  for (j = 1; j <= K; j++) { var u = uid('down' + j + '-' + w.n + w.sp.space); w.addr[u] = w.devs[j].person_uu; await H.author({ target: { table: 't_down', uu: u }, intent: 'K2', ts: w.ts++, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ qty: j }) } } }); }
  await H.sync(w.relay); for (var s = 1; s < w.S.length; s++) await w.S[s].sync(w.relay); await H.sync(w.relay);
  w.n++;
}

// ── W-SEC-9d helpers: copied byte for byte from witness_restore_drill.js (fold / rebuild / same); copyOf copies the CARRIER's objects ──
async function copyOf(src) { var dst = E.PIPE.memPipe('copy'); for (var n of src._names()) await dst.put(n, await src.get(n)); return dst; }
function wrapIf(p) { return OPAQUE ? require(path.join(dir, 'comm_opaque_pipe.js')).opaquePipe(p, { laneKey: LANE, chunk: CHUNK }) : p; }
async function fold(S) { var L = await S.order(), v = {}; L.order.forEach(function (h) { v[h] = (L.verdict[h] || {}).verdict || 'MERGED'; }); return { order: L.order.slice(), verdict: v, parked: Object.keys(L.parked || {}).length }; }
async function rebuild(w, i, pipe, self) { var S = E.STORE.open(new SQL.Database(), { SQL: SQL, space: w.sp.space, self: self || w.devs[i], access: function () { return { allowed: true }; }, log: function () {} });
  if (typeof S.setMailbox === 'function') S.setMailbox(hostCfg(w)); await S.sync(pipe); await S.sync(pipe); return S; }
function same(a, b) { return JSON.stringify(a.order) === JSON.stringify(b.order) && JSON.stringify(a.verdict) === JSON.stringify(b.verdict); }
// ── the carrier's view ──
function b64(s) { return Buffer.from(s, 'utf8').toString('base64'); }
// a needle is "seen" if it is in the bytes as text, as hex, or inside any base64 / base64url run (decoded at all 4 character alignments: base64 of a string differs with its offset)
function seen(bytes, needle) {
  var t = Buffer.from(bytes).toString('latin1'); if (t.indexOf(needle) >= 0) return true;
  if (t.toLowerCase().indexOf(Buffer.from(needle, 'utf8').toString('hex')) >= 0) return true;
  var runs = t.match(/[A-Za-z0-9+\/_-]{16,}/g) || [];
  for (var i = 0; i < runs.length; i++) for (var k = 0; k < 4; k++) if (Buffer.from(runs[i].slice(k), 'base64').toString('latin1').indexOf(needle) >= 0) return true;
  return false;
}
function say(l) { console.log(l); }
function claim(id, text, holds, detail, expectedFail) { judged++; if (!holds) fails++; say('   ' + (holds ? 'PASS' : 'FAIL') + ' §RELMETA-' + id + ' ' + text + ' - ' + detail + (!holds && expectedFail ? (OPAQUE ? '' : '  [expected on the current relay]') : '')); }
(async function () {
  SQL = await initSqlJs();
  var w = await world(E); for (var r = 0; r < ROUNDS; r++) await round(w);
  var names = CARRIER._names(), objs = [];     // the CARRIER's own store: what a relay operator sees, whatever the devices' pipe wraps
  for (var n of names) objs.push({ n: n, b: await CARRIER.get(n) });
  say('§RELMETA-WORLD mode=' + (OPAQUE ? 'OPAQUE(D-1) chunk=' + CHUNK : 'CURRENT') + ' devices=' + w.devs.length + ' rounds=' + ROUNDS + ' objects=' + objs.length + ' bytes=' + objs.reduce(function (a, o) { return a + o.b.length; }, 0));
  if (!objs.length) { say('§RELMETA-VERDICT INCONCLUSIVE no object reached the relay: nothing was judged'); process.exit(2); }
  say('§RELMETA-SAMPLE ' + names.slice(0, 4).map(function (x) { return x.length > 90 ? x.slice(0, 90) + '...' : x; }).join(' | '));
  // control: the scanner must see a planted plaintext object and a planted kid-bearing name
  var kids = w.devs.map(function (d) { return d.kid; });
  var ctlSeen = seen(Buffer.from('xx' + CANARY_BIZ + 'yy'), CANARY_BIZ) && seen(Buffer.from(b64('abc' + CANARY_BIZ)), CANARY_BIZ) && seen(Buffer.from(b64('ab' + CANARY_BIZ)), CANARY_BIZ) && seen(Buffer.from(b64('a' + CANARY_BIZ)), CANARY_BIZ) && seen(Buffer.from(Buffer.from('zz' + CANARY_BIZ).toString('hex')), CANARY_BIZ) && !seen(Buffer.from('nothing to see here at all, no canary'), CANARY_BIZ) && /./.test(String(kids[0])) && ('s/x/o/' + kids[0] + '/1').indexOf(kids[0].slice(0, 8)) >= 0;
  say('§RELMETA-CONTROL scanner finds a planted canary as text, hex and base64 at 3 offsets, and finds nothing in a clean object; kid-name test works: ' + ctlSeen);
  if (!ctlSeen) { say('§RELMETA-VERDICT INCONCLUSIVE the scanner failed its own control'); process.exit(2); }
  // C1 names carry no device key id (or an 8-hex prefix of one)
  var withKid = names.filter(function (x) { return kids.some(function (k) { return x.indexOf(k) >= 0 || x.indexOf(k.slice(0, 8)) >= 0; }); });
  claim('C1', 'no object name carries a device key id', withKid.length === 0, withKid.length + ' of ' + names.length + ' names carry one of the ' + kids.length + ' device kids (e.g. ' + (withKid[0] ? withKid[0].slice(0, 80) : 'none') + ')', true);
  // C2 sizes
  var sizes = objs.map(function (o) { return o.b.length; }), distinct = Array.from(new Set(sizes)).sort(function (a, b) { return a - b; });
  claim('C2', 'object sizes fall in at most 3 distinct values (size carries no information)', distinct.length <= 3, distinct.length + ' distinct sizes over ' + sizes.length + ' objects, min ' + distinct[0] + ' max ' + distinct[distinct.length - 1] + ' bytes', true);
  // C3 business canary
  var biz = objs.filter(function (o) { return seen(o.b, CANARY_BIZ); });
  claim('C3', 'a planted BUSINESS field value is in no stored byte (text, base64, hex)', biz.length === 0, biz.length + ' of ' + objs.length + ' objects contain it', false);
  // mutant: a relay that stored ONE business field in clear must flip C3 (else C3 could never fail)
  var mut = objs.concat([{ n: 'mutant', b: Buffer.from('{"fields":{"note":"' + CANARY_BIZ + '"}}') }]).filter(function (o) { return seen(o.b, CANARY_BIZ); }).length;
  say('§RELMETA-MUTANT one business field stored in clear is caught by C3: ' + (mut === 1) + ' (hits ' + mut + ')');
  if (mut !== 1) { say('§RELMETA-VERDICT INCONCLUSIVE C3 cannot fail on a planted leak'); process.exit(2); }
  // C4 person name canary
  var per = objs.filter(function (o) { return seen(o.b, CANARY_PERSON); });
  claim('C4', 'a planted PERSON NAME is in no stored byte', per.length === 0, per.length + ' of ' + objs.length + ' objects contain it (' + per.slice(0, 2).map(function (o) { return o.n.slice(0, 50); }).join(', ') + ')', true);
  // D (W-SEC-9d) restore through the layout: every device rebuilt from its OWN KEYS + a copy of the carrier's store folds to what it folded to before (order and verdicts equal)
  var Dv = w.devs.length - 1, REF = { H: await fold(w.S[0]), X: await fold(w.S[1]), D: await fold(w.S[Dv]) };
  var cp1 = wrapIf(await copyOf(CARRIER)), dH = await fold(await rebuild(w, 0, cp1)), dX = await fold(await rebuild(w, 1, wrapIf(await copyOf(CARRIER)))), dD = await fold(await rebuild(w, Dv, wrapIf(await copyOf(CARRIER))));
  claim('D1', 'the hub rebuilt from its keys + a copy of the carrier == its own fold before (the layout loses no history)', REF.H.order.length > 0 && same(dH, REF.H), 'ops ' + dH.order.length + '/' + REF.H.order.length, false);
  claim('D2', 'station 1 rebuilt from its keys + the carrier copy == its fold before', REF.X.order.length > 0 && same(dX, REF.X), 'ops ' + dX.order.length + '/' + REF.X.order.length, false);
  claim('D3', 'the deputy hub device rebuilt from its keys + the carrier copy == its fold before', REF.D.order.length > 0 && same(dD, REF.D), 'ops ' + dD.order.length + '/' + REF.D.order.length, false);
  // info: plaintext structure the carrier sees
  var keys = {}; objs.forEach(function (o) { try { var j = JSON.parse(Buffer.from(o.b).toString('utf8')); (function walk(x, d) { if (d > 3 || !x || typeof x !== 'object') return; Object.keys(x).forEach(function (k) { if (!Array.isArray(x)) keys[k] = (keys[k] || 0) + 1; walk(x[k], d + 1); }); })(j, 0); } catch (e) { keys['(not JSON)'] = (keys['(not JSON)'] || 0) + 1; } });
  say('§RELMETA-INFO plaintext keys the carrier can read (count of objects/levels): ' + Object.keys(keys).sort(function (a, b) { return keys[b] - keys[a]; }).slice(0, 16).map(function (k) { return k + '=' + keys[k]; }).join(' '));
  var v = fails ? 'FAIL' : 'PASS';
  say('§RELMETA-VERDICT ' + v + ' judged=' + judged + ' failed=' + fails + ' ' + (OPAQUE ? '(D-1: all four must PASS)' : '(CURRENT relay: C3 must pass; C1, C2, C4 are expected FAIL and are what D-1 must fix)') + '');
  process.exit(v === 'PASS' ? 0 : 3);
})().catch(function (e) { console.log('§RELMETA-VERDICT INCONCLUSIVE threw ' + e.stack); process.exit(2); });
