#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — MEASUREMENT W-SCALE-OPAQUE (bim-compiler prompts/ERPSecurity.md §30, F2). READ THE LOG (§SCALEOPQ lines). Not a witness of a claim: it measures what the opaque relay costs a device as the number of stations grows.
 * ISSUE: in the opaque relay `list(prefix)` cannot filter by prefix on the carrier (names are hashed), so a device that wants its own mailbox must OPEN the objects it has not seen, of EVERY lane. Plain mode lists its own prefix only.
 * Workload (same in both modes, REAL engine, mailbox lanes as the product: a station reads only the hub's heads and its own box): hub H + N stations; each station sends one UP, the hub collects and sends one DOWN to each station, every station collects.
 * Counted on the carrier (the pipe's own get / list / bytes counters, per device phase): HUB (the hub's visit that collects N UPs) · ST (a station's first visit after the day: first and last station) · COLD (a fresh device with an empty store and no name map) · STEADY (one new op each side, the visit of a device that kept its name map).
 * A "get" is a blob read: on GitHub one request per distinct object (blobs are cached by sha), so gets = requests for the objects a visit opens. The stations take the hub's lane keys (the join protocol is W-JOIN's job).
 * Verdict §SCALEOPQ-VERDICT MEASURED | INCONCLUSIVE (a point that did not finish inside its box, or whose history check failed).   Run: SQLJS_DIR=<sql.js dir> node common/tests/measure_opaque_scale.js --n 10,100 [--box-min 15] | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), nodeCrypto = require('crypto');
var ARGS = process.argv.slice(2); function arg(n, d) { var i = ARGS.indexOf('--' + n); return i >= 0 ? ARGS[i + 1] : d; }
var NS = String(arg('n', '10,100')).split(',').map(Number), BOX = Number(arg('box-min', 15)) * 60000, TREE = path.resolve(path.join(__dirname, '..', '..'));
var SQLJS = process.env.SQLJS_DIR || (fs.existsSync(path.join(TREE, 'tests/node_modules/sql.js')) ? path.join(TREE, 'tests/node_modules/sql.js') : 'sql.js'), initSqlJs;
try { initSqlJs = require(SQLJS); } catch (e) { console.log('§SCALEOPQ-VERDICT INCONCLUSIVE sql.js is not installed (set SQLJS_DIR)'); process.exit(2); }
var dir = path.join(TREE, 'common', 'comm'), STORE = require(path.join(dir, 'comm_store.js')), PIPE = require(path.join(dir, 'comm_pipe.js')), OPQ = require(path.join(dir, 'comm_opaque_pipe.js')), JOIN = require(path.join(dir, 'comm_join.js'));
var SQL, CH = 16384;
function uid(s) { var h = nodeCrypto.createHash('sha1').update(s).digest('hex'); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-8' + h.slice(17, 20) + '-' + h.slice(20, 32); }
function fields(x) { return Object.assign({ ad_client_id: 11, ad_org_id: 0 }, x || {}); }
function hostCfg(w) { return {
  laneOf: function (spec) { var t = spec.target.table; if (t === 't_up') return 'hub'; if (t === 't_down') { var a = w.addr[String(spec.target.uu).toLowerCase()]; return a ? 'p_' + a : null; } return null; },
  read: function (c) { var d = c.roster.devices[c.self.kid]; if (!d) return []; return c.roster.roleAt(c.self.kid, Infinity).ad_role_id === 102 ? ['hub'] : ['p_' + d.person]; },
  wantHead: function (kid, c) { var d = c.roster.devices[kid], me = c.roster.devices[c.self.kid]; if (!d) return false; return c.roster.roleAt(kid, Infinity).ad_role_id === 102 || (!!me && d.person === me.person) || c.roster.roleAt(c.self.kid, Infinity).ad_role_id === 102; },
  holds: function (aud, kid, c) { var d = c.roster.devices[kid]; if (!d) return false; var hub = c.roster.roleAt(kid, Infinity).ad_role_id === 102;
    if (aud === 'hub') return hub; var m = /^p_(.+)$/.exec(String(aud)); return !!m && (hub || d.person === m[1]); } }; }
function uid(s) { var h = nodeCrypto.createHash('sha1').update(s).digest('hex'); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-8' + h.slice(17, 20) + '-' + h.slice(20, 32); }
function fields(x) { return Object.assign({ ad_client_id: 11, ad_org_id: 0 }, x || {}); }


async function ringRaw(S) { var ring = await S.keyring(), out = {}; for (var ep of Object.keys(ring)) out[ep] = new Uint8Array(await crypto.subtle.exportKey('raw', ring[ep][0])); return out; }
function snap(base) { var s = base.stats; return { get: s.get, list: s.list, put: s.put, bytesGet: s.bytesGet, bytesPut: s.bytesPut }; }
function delta(a, b) { return { gets: b.get - a.get, lists: b.list - a.list, puts: b.put - a.put, bytesGet: b.bytesGet - a.bytesGet }; }
async function fold(S) { var L = await S.order(); return L.order.length; }
async function point(mode, N, deadline) {
  var t0 = Date.now(), over = function (phase) { if (Date.now() > deadline) throw new Error('BOX ' + phase); };
  var base = PIPE.memPipe('c'), devs = [], known = {}, hubRing = null;
  for (var i = 0; i <= N; i++) { var d = await STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); devs.push(d); }
  var sp = await STORE.newSpace('scale', devs[0], devs[0].person_uu, 'HQ', 102, { plan: 'pos' }), w = { addr: {}, persons: devs.slice(1).map(function (x) { return x.person_uu; }) };
  function open(i, db) { var S = STORE.open(db || new SQL.Database(), { SQL: SQL, space: sp.space, self: devs[i], access: function () { return { allowed: true }; }, log: function () {} }); S.setMailbox(hostCfg(w)); return S; }
  function pipeOf(i, fresh) { if (mode === 'plain') return base; known[i] = fresh ? {} : (known[i] || {}); return OPQ.multiOpaquePipe(base, { chunk: CH, knownBy: known[i], laneKeys: async function () { return JOIN.laneKeysFromEpochRaw(hubRing ? await hubRing() : {}); } }); }
  var S = [open(0)], P = [null]; await S[0].genesis(sp.params); hubRing = function () { return ringRaw(S[0]); }; P[0] = pipeOf(0);
  await S[0].setPolicy({ epoch: 1, visit_ms: 600000 });
  for (var j = 1; j <= N; j++) { await S[0].addPerson({ person_uu: devs[j].person_uu, name: 'St' + j, ad_role_id: 200, comm_admin: false }); await S[0].enroll(devs[j].kid, devs[j].pubJwk, devs[j].person_uu, devs[j].dhPubJwk); }
  await S[0].sync(P[0]); over('found');
  for (j = 1; j <= N; j++) { S[j] = open(j); P[j] = pipeOf(j); await S[j].sync(P[j]); } over('join');
  for (j = 1; j <= N; j++) { await S[j].author({ target: { table: 't_up', uu: uid('up' + j + sp.space) }, intent: 'K2', ts: 1700000000000 + j, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ amt: j }) } } }); await S[j].sync(P[j]); } over('up');
  var r = { mode: mode, n: N }, a = snap(base); await S[0].sync(P[0]); r.hub = delta(a, snap(base));                                           // HUB: the visit that collects N UPs
  for (j = 1; j <= N; j++) { var u = uid('down' + j + sp.space); w.addr[u] = devs[j].person_uu; await S[0].author({ target: { table: 't_down', uu: u }, intent: 'K2', ts: 1700000100000 + j, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ amt: j }) } } }); }
  await S[0].sync(P[0]); over('down');
  var stFirst, stLast; for (j = 1; j <= N; j++) { var b0 = snap(base); await S[j].sync(P[j]); var dd = delta(b0, snap(base)); if (j === 1) stFirst = dd; if (j === N) stLast = dd; if (j > 1 && j < N) {} } over('collect');
  r.stFirst = stFirst; r.stLast = stLast;
  r.objects = base._names().length; r.storeBytes = base._names().reduce(function (acc, n2) { return acc; }, 0); var tb = 0; for (var nm of base._names()) tb += (await base.get(nm)).length; r.storeBytes = tb;
  r.hubOps = await fold(S[0]); r.stOps = await fold(S[N]);
  // COLD: a fresh device (the last station again), empty store, no name map
  var c0 = snap(base), SC = open(N), PC = pipeOf(N, true); await SC.sync(PC); await SC.sync(PC); r.cold = delta(c0, snap(base)); r.coldOps = await fold(SC); r.coldOpened = mode === 'opaque' ? PC.opened() : null;
  // STEADY: one new UP from station 1 and one new DOWN to the last station; then the last station (which kept its name map) visits
  await S[1].author({ target: { table: 't_up', uu: uid('up-again' + sp.space) }, intent: 'K2', ts: 1700000200000, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ amt: 9 }) } } }); await S[1].sync(P[1]); await S[0].sync(P[0]);
  var u2 = uid('down-again' + sp.space); w.addr[u2] = devs[N].person_uu; await S[0].author({ target: { table: 't_down', uu: u2 }, intent: 'K2', ts: 1700000300000, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ amt: 9 }) } } }); await S[0].sync(P[0]);
  var s0 = snap(base); await S[N].sync(P[N]); r.steady = delta(s0, snap(base)); var s1 = snap(base); await S[0].sync(P[0]); r.steadyHub = delta(s1, snap(base));
  r.history_ok = r.hubOps >= 2 * N && r.stOps >= 2 && r.coldOps === r.stOps; r.ms = Date.now() - t0; return r;
}
function slope(x1, y1, x2, y2) { return (y1 > 0 && y2 > 0) ? (Math.log10(y2) - Math.log10(y1)) / (Math.log10(x2) - Math.log10(x1)) : null; }
(async function main() {
  SQL = await initSqlJs(); var deadline = Date.now() + BOX, res = { plain: {}, opaque: {} }, bad = 0;
  console.log('§SCALEOPQ-HEADER n=' + NS.join(',') + ' chunk=' + CH + ' box_min=' + BOX / 60000 + ' node=' + process.version + ' at=' + new Date().toISOString());
  for (var N of NS) for (var mode of ['plain', 'opaque']) {
    try { var r = await point(mode, N, deadline); res[mode][N] = r;
      var f = function (x) { return 'gets=' + x.gets + ' lists=' + x.lists + ' bytesGet=' + x.bytesGet; };
      console.log('§SCALEOPQ ' + mode + ' N=' + N + ' history_ok=' + r.history_ok + ' ms=' + r.ms + ' carrier_objects=' + r.objects + ' carrier_bytes=' + r.storeBytes + ' hub_ops=' + r.hubOps);
      console.log('§SCALEOPQ ' + mode + ' N=' + N + ' HUB    ' + f(r.hub) + '   | ST first ' + f(r.stFirst) + '   | ST last ' + f(r.stLast));
      console.log('§SCALEOPQ ' + mode + ' N=' + N + ' COLD   ' + f(r.cold) + (r.coldOpened != null ? ' opened=' + r.coldOpened : '') + '   | STEADY (station, map kept) ' + f(r.steady) + '   | STEADY hub ' + f(r.steadyHub));
      if (!r.history_ok) { bad++; console.log('§SCALEOPQ ' + mode + ' N=' + N + ' HISTORY CHECK FAILED (hub ' + r.hubOps + ' ops, station ' + r.stOps + ', cold ' + r.coldOps + ')'); }
    } catch (e) { bad++; console.log('§SCALEOPQ ' + mode + ' N=' + N + ' INCONCLUSIVE ' + String(e.message).slice(0, 120)); }
  }
  if (NS.length >= 2) { var n1 = NS[0], n2 = NS[NS.length - 1];
    ['plain', 'opaque'].forEach(function (m) { var a = res[m][n1], b = res[m][n2]; if (!a || !b) return;
      var sl = function (k, f) { var s = slope(n1, a[k][f], n2, b[k][f]); return s == null ? 'n/a' : s.toFixed(2); };
      console.log('§SCALEOPQ-FIT ' + m + ' N=' + n1 + '->' + n2 + ' slope of gets (0=flat, 1=linear, 2=quadratic): HUB ' + sl('hub', 'gets') + ' | ST last ' + sl('stLast', 'gets') + ' | COLD ' + sl('cold', 'gets') + ' | STEADY ' + sl('steady', 'gets') + '   bytesGet: ST last ' + sl('stLast', 'bytesGet') + ' COLD ' + sl('cold', 'bytesGet') + ' STEADY ' + sl('steady', 'bytesGet')); });
  }
  console.log('§SCALEOPQ-VERDICT ' + (bad || !Object.keys(res.plain).length || !Object.keys(res.opaque).length ? 'INCONCLUSIVE' : 'MEASURED') + ' points_bad=' + bad);
  process.exit(bad ? 2 : 0);
})().catch(function (e) { console.log('§SCALEOPQ-VERDICT INCONCLUSIVE threw ' + e.stack); process.exit(2); });
