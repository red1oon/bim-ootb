#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — MEASUREMENT, not a witness of a claim: the cost of the opaque relay (D-1, bim-compiler prompts/ERPSecurity.md §23-§25) on the REAL GitHub relay. READ THE LOG (§GHM lines).
 * ISSUE: "is D-1 hassle free?" depends on requests (5,000/hour/token), bytes, wall time and cold start on real GitHub, which the in-process stand-in cannot say. Same scripted day in two modes on the project's private test relay
 * red1oon/bim-teams-pipe (token from `gh auth token`; a FRESH space and fresh device keys per mode; writes only its own dev/<lane> branches; deletes ONLY the branches it created): mode PLAIN = ghPipe as shipped; mode OPAQUE = ghPipe(opaque, random lane)
 * under multiOpaquePipe. Keys for the stations are taken from the hub's ring (the join protocol is W-JOIN's job). Data sent = sealed synthetic test ops, no user data.
 * Reported per mode: requests, writes, commits, puts / gets / lists, bytes, wall ms, rate remaining before/after, cold-start cost of a fresh device (new pipe, empty store), carrier view (branch names, tree paths, object sizes), and fold equality of all devices.
 * Verdict: §GHM-VERDICT MEASURED | INCONCLUSIVE (no token, no network, repo unreachable, or a mode did not converge).   Run: node common/tests/measure_opaque_github.js [--gap-ms=3000] | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), fs = require('fs'), cp = require('child_process'), nodeCrypto = require('crypto');
var SQLJS = process.env.SQLJS_DIR || (fs.existsSync(path.join(__dirname, '..', '..', 'tests/node_modules/sql.js')) ? path.join(__dirname, '..', '..', 'tests/node_modules/sql.js') : 'sql.js'), initSqlJs = require(SQLJS);
var ARGS = process.argv.slice(2), GAP = Number((ARGS.filter(function (a) { return /^--gap-ms=/.test(a); })[0] || '').slice(9)) || Number(process.env.GH_GAP_MS || 3000);
var CHUNK = Number((ARGS.filter(function (a) { return /^--chunk=/.test(a); })[0] || '').slice(8)) || 16384;
var OWNER = 'red1oon', REPO = 'bim-teams-pipe', COMM = path.join(__dirname, '..', 'comm'), MODE = 'plain', TOKEN = null, SQL, CREATED = [], API = 'https://api.github.com', STAND = process.env.GHM_STANDIN === '1', STANDSRV = null;   // GHM_STANDIN=1: dry run against common/tests/gh_standin.js (script check only, numbers are NOT GitHub's)
var E = { STORE: require(path.join(COMM, 'comm_store.js')), PIPE: require(path.join(COMM, 'comm_pipe.js')) }, OPQ = require(path.join(COMM, 'comm_opaque_pipe.js')), JOIN = require(path.join(COMM, 'comm_join.js'));
function uid(s) { var h = nodeCrypto.createHash('sha1').update(s).digest('hex'); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-8' + h.slice(17, 20) + '-' + h.slice(20, 32); }
function fields(x) { return Object.assign({ ad_client_id: 11, ad_org_id: 0 }, x || {}); }

function hostCfg(w, o) {
  var cfg = {
    laneOf: function (spec) { var t = spec.target.table; if (t === 't_up') return 'hub'; if (t === 't_down') { var a = w.addr[String(spec.target.uu).toLowerCase()]; return a ? 'p_' + a : null; } return null; },
    read: function (c) { var d = c.roster.devices[c.self.kid]; if (!d) return []; if (o.all) return ['hub'].concat(w.persons.map(function (p) { return 'p_' + p; }));
      return c.roster.roleAt(c.self.kid, Infinity).ad_role_id === 102 ? ['hub'] : ['p_' + d.person]; },
    wantHead: function (kid, c) { var d = c.roster.devices[kid], me = c.roster.devices[c.self.kid]; if (!d) return false; return c.roster.roleAt(kid, Infinity).ad_role_id === 102 || (!!me && d.person === me.person) || c.roster.roleAt(c.self.kid, Infinity).ad_role_id === 102; }
  };
  if (o.holds !== false) cfg.holds = function (aud, kid, c) { var d = c.roster.devices[kid]; if (!d) return false; var hub = c.roster.roleAt(kid, Infinity).ad_role_id === 102;
    if (aud === 'hub') return hub; var m = /^p_(.+)$/.exec(String(aud)); return !!m && (hub || d.person === m[1]); };
  return cfg;
}


// a world on the REAL pipe: hub H (0), stations X (1) and Y (2); one ghPipe per device (a device writes only its own branch dev/<kid>)
async function world(E, o) {
  var devs = []; for (var i = 0; i < 3; i++) { var d = await E.STORE.newDevice(); d.person_uu = nodeCrypto.randomUUID(); devs.push(d); }
  var sp = await E.STORE.newSpace('rsgh', devs[0], devs[0].person_uu, 'HQ', 102, { plan: 'pos' });
  var w = { E: E, devs: devs, persons: [devs[1].person_uu, devs[2].person_uu], addr: {}, space: sp.space, SP: 's/' + sp.space + '/', logs: [], ts: Date.now(), o: o };
  w.pipe = devs.map(function (d) { return mkPipe(E, d.kid); });
  devs.forEach(function (d, i) { CREATED.push((w.pipe[i].branchOf || w.pipe[i].base.branchOf)(d.kid)); });
  w.open = function (i, oo, db) { oo = oo || {}; return E.STORE.open(db || new SQL.Database(), { SQL: SQL, space: sp.space, self: devs[i], access: function () { return { allowed: true }; }, log: function (m) { w.logs.push(String(m)); } }); };
  w.cfg = function (S, oo) { S.setMailbox(hostCfg(w, { holds: o.holds, all: !!(oo && oo.all) })); return S; };
  w.dbs = devs.map(function () { return new SQL.Database(); });
  w.S = devs.map(function (d, i) { return w.cfg(w.open(i, {}, w.dbs[i])); });
  var H = w.S[0]; await H.genesis(sp.params); HUBRING = function () { return epochRaw(H); };
  await H.addPerson({ person_uu: devs[1].person_uu, name: 'Station X', ad_role_id: 200, comm_admin: false }); await H.enroll(devs[1].kid, devs[1].pubJwk, devs[1].person_uu, devs[1].dhPubJwk);
  await H.addPerson({ person_uu: devs[2].person_uu, name: 'Station Y', ad_role_id: 200, comm_admin: false }); await H.enroll(devs[2].kid, devs[2].pubJwk, devs[2].person_uu, devs[2].dhPubJwk);
  await H.setPolicy({ epoch: 1, visit_ms: 600000 });
  await H.sync(w.pipe[0]); await w.S[1].sync(w.pipe[1]); await w.S[2].sync(w.pipe[2]);
  return w;
}
// both stations send UP (X: 2 ops in one bundle), H sends DOWN to each + one note, everyone collects; then X sends 3 more single-op bundles (arm G's material)
async function traffic(w, withG) {
  var H = w.S[0], X = w.S[1], Y = w.S[2], ts = w.ts, p = w.pipe;
  var ux = uid('upx' + w.space);
  await X.author({ target: { table: 't_up', uu: ux }, intent: 'K2', ts: ts++, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ documentno: 'SEALNEEDLE-UP-X1', amt: 10 }) } } });
  await X.author({ target: { table: 't_up', uu: ux }, intent: 'K2', ts: ts++, body: { op_type: 'CRUD_UPDATE', params: { changes: { amt: { old: 10, new: 11 } } } } });
  await X.sync(p[1]);
  await Y.author({ target: { table: 't_up', uu: uid('upy' + w.space) }, intent: 'K2', ts: ts++, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ documentno: 'SEALNEEDLE-UP-Y', amt: 7 }) } } });
  await Y.sync(p[2]); await H.sync(p[0]);
  var dx = uid('downx' + w.space), dy = uid('downy' + w.space); w.addr[dx] = w.devs[1].person_uu; w.addr[dy] = w.devs[2].person_uu;
  await H.author({ target: { table: 't_down', uu: dx }, intent: 'K2', ts: ts++, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ documentno: 'SEALNEEDLE-DOWN-X1' }) } } });
  await H.author({ target: { table: 't_down', uu: dy }, intent: 'K2', ts: ts++, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ documentno: 'SEALNEEDLE-DOWN-Y' }) } } });
  await H.sync(p[0]); await X.sync(p[1]); await Y.sync(p[2]); await H.sync(p[0]);
  w.hubSnap = w.dbs[0].export();        // the hub's own database BEFORE X's last three bundles: each gap scene is a copy of the hub that has not yet seen them (a device never re-reads its own o/ objects, so a blank store of the hub device would have no roster)
  if (withG) for (var i = 1; i <= 3; i++) { await X.author({ target: { table: 't_up', uu: uid('g' + i + w.space) }, intent: 'K2', ts: ts++, body: { op_type: 'CRUD_CREATE', params: { fields: fields({ documentno: 'G' + i }) } } }); await X.sync(p[1]); }
  if (withG) await H.sync(p[0]);
  w.ts = ts; return w;
}
var HUBRING = null;      // set after the hub's genesis: the lane keys every device uses in OPAQUE mode
async function epochRaw(S) { var ring = await S.keyring(), out = {}; for (var ep of Object.keys(ring)) out[ep] = new Uint8Array(await crypto.subtle.exportKey('raw', ring[ep][0])); return out; }
function mkPipe(Eng, kid) {
  var base = E.PIPE.ghPipe(Object.assign(MODE === 'opaque' ? { owner: OWNER, repo: REPO, token: TOKEN, self: kid, minGapMs: GAP, opaque: true, branch: nodeCrypto.randomBytes(32).toString('hex') } : { owner: OWNER, repo: REPO, token: TOKEN, self: kid, minGapMs: GAP }, STAND ? { api: API } : {}));
  if (MODE !== 'opaque') return base;
  return OPQ.multiOpaquePipe(base, { chunk: CHUNK, laneKeys: async function () { return HUBRING ? await JOIN.laneKeysFromEpochRaw(await HUBRING()) : []; } });
}
async function gh(p) { if (STAND && p === '/rate_limit') return { status: 200, json: { resources: { core: { remaining: 0 } } } }; var r = await fetch(API + p, { headers: { 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } }); return { status: r.status, json: await r.json().catch(function () { return null; }) }; }
async function ghDelete(p) { if (STAND) return 'standin'; var r = await fetch(API + '/repos/' + OWNER + '/' + REPO + p, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } }); return r.status; }
function sum(pipes) { var t = { reqs: 0, writes: 0, commits: 0, put: 0, get: 0, list: 0, bytesPut: 0, bytesGet: 0 }; pipes.forEach(function (p) { var s = p.stats || {}; Object.keys(t).forEach(function (k) { t[k] += s[k] || 0; }); }); return t; }
async function fold(S) { var L = await S.order(), v = {}; L.order.forEach(function (h) { v[h] = (L.verdict[h] || {}).verdict || 'MERGED'; }); return JSON.stringify({ o: L.order, v: v }); }
async function runMode(mode) {
  MODE = mode; HUBRING = null; var rl0 = (await gh('/rate_limit')).json.resources.core.remaining, t0 = Date.now(), res = { mode: mode };
  var w = await world(E, {}); HUBRING = function () { return epochRaw(w.S[0]); };
  await traffic(w, false); res.wall = Date.now() - t0;
  var st = sum(w.pipe), folds = []; for (var i = 0; i < 3; i++) folds.push(await fold(w.S[i])); res.opsEach = folds.map(function (f) { return JSON.parse(f).o.length; }); res.ops = res.opsEach[0]; res.equal = res.opsEach[0] >= 10 && res.opsEach[1] > 0 && res.opsEach[2] > 0;   // mailbox lanes: stations hold PARTIAL ledgers by design, so the check is: hub has the history, stations have some, and the cold-start device equals its own fold
  // carrier view on the REAL repo: branches this run created, tree paths and object sizes through a read-only ghPipe
  var br = CREATED.filter(function (b) { return w.pipe.some(function (p) { return (p.branchOf || p.base.branchOf)(w.devs[0].kid) === b || (p.branchOf || p.base.branchOf)(w.devs[1].kid) === b || (p.branchOf || p.base.branchOf)(w.devs[2].kid) === b; }); });
  var rd = E.PIPE.ghPipe(Object.assign({ owner: OWNER, repo: REPO, token: TOKEN, self: 'reader', minGapMs: GAP }, STAND ? { api: API } : {})), names = (await rd.list('s/' + w.space + '/')), sizes = new Set(), kids = w.devs.map(function (d) { return d.kid; });
  for (var n of names) { var b = await rd.get(n); if (b) sizes.add(b.length); }
  res.objects = names.length; res.sizes = Array.from(sizes).sort(function (a, b) { return a - b; }); res.kidInNames = names.filter(function (x) { return kids.some(function (k) { return x.indexOf(k) >= 0; }); }).length;
  res.branches = w.devs.map(function (d, i) { return (w.pipe[i].branchOf || w.pipe[i].base.branchOf)(d.kid); }); res.kidInBranches = res.branches.filter(function (x) { return kids.some(function (k) { return x.indexOf(k) >= 0; }); }).length;
  Object.assign(res, st, { bytesReadOnlyList: (rd.stats || {}).bytesGet || 0, reqsReadOnly: (rd.stats || {}).reqs || 0 });
  // cold start: a fresh device (new pipe, empty store) syncs the whole history
  var c0 = Date.now(), cold = mkPipe(E, w.devs[2].kid); CREATED.push((cold.branchOf || cold.base.branchOf)(w.devs[2].kid)); var Y2 = w.cfg(w.open(2, {}, new SQL.Database())); await Y2.sync(cold); await Y2.sync(cold);
  res.cold = { ms: Date.now() - c0, reqs: (cold.stats || {}).reqs || 0, gets: (cold.stats || {}).get || 0, bytesGet: (cold.stats || {}).bytesGet || 0, equal: (await fold(Y2)) === folds[2] };
  res.rate = rl0 - (await gh('/rate_limit')).json.resources.core.remaining; return res;
}
(async function main() {
  console.log('§GHM-HEADER chunk=' + CHUNK + (STAND ? ' STAND-IN DRY RUN (request and byte counts are protocol-determined; latency and rate are NOT GitHub\'s)' : ' REAL GITHUB') + ' measure_opaque_github repo=' + OWNER + '/' + REPO + ' gap_ms=' + GAP + ' node=' + process.version + ' at=' + new Date().toISOString());
  if (STAND) { STANDSRV = await require('./gh_standin.js').start(); API = 'http://127.0.0.1:' + STANDSRV.port; TOKEN = 'standin'; }
  else try { TOKEN = cp.execSync('gh auth token', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { TOKEN = null; }
  if (!TOKEN) { console.log('§GHM-VERDICT INCONCLUSIVE no GitHub token (gh auth token failed)'); process.exit(2); }
  var probe; try { probe = STAND ? 200 : (await gh('/repos/' + OWNER + '/' + REPO)).status; } catch (e) { console.log('§GHM-VERDICT INCONCLUSIVE no network: ' + e.message); process.exit(2); }
  if (probe !== 200) { console.log('§GHM-VERDICT INCONCLUSIVE relay repo not reachable (HTTP ' + probe + ')'); process.exit(2); }
  SQL = await initSqlJs(); var out = [];
  try { for (var m of ['plain', 'opaque']) { var r = await runMode(m); out.push(r);
      console.log('§GHM ' + m + ' chunk=' + (m === 'opaque' ? CHUNK : 'n/a') + ' ops_hub/X/Y=' + r.opsEach.join('/') + ' history_ok=' + r.equal + ' wall_ms=' + r.wall + ' requests=' + r.reqs + ' writes=' + r.writes + ' commits=' + r.commits + ' puts=' + r.put + ' gets=' + r.get + ' lists=' + r.list + ' bytesPut=' + r.bytesPut + ' bytesGet=' + r.bytesGet + ' core_rate_used=' + r.rate);
      console.log('§GHM ' + m + ' carrier: objects=' + r.objects + ' distinct_sizes=' + r.sizes.length + ' (' + r.sizes.slice(0, 6).join(',') + (r.sizes.length > 6 ? ',...' : '') + ') kid_in_tree_paths=' + r.kidInNames + ' kid_in_branch_names=' + r.kidInBranches + ' branches=' + r.branches.map(function (b) { return b.length > 28 ? b.slice(0, 28) + '...' : b; }).join(' | '));
      console.log('§GHM ' + m + ' cold_start: fresh device, empty store: ms=' + r.cold.ms + ' requests=' + r.cold.reqs + ' gets=' + r.cold.gets + ' bytesGet=' + r.cold.bytesGet + ' folds_equal=' + r.cold.equal); }
  } finally { var del = {}; for (var b of CREATED) { var st = await ghDelete('/git/refs/heads/' + b).catch(function () { return 'err'; }); del[st] = (del[st] || 0) + 1; } console.log('§GHM cleanup deleted_only_own_branches=' + JSON.stringify(del) + ' of ' + CREATED.length); }
  var ok = out.length === 2 && out.every(function (r) { return r.equal && r.cold.equal; });
  if (ok) { var p = out[0], o = out[1]; console.log('§GHM-RATIO opaque/plain: requests x' + (o.reqs / p.reqs).toFixed(2) + ' writes x' + (o.writes / p.writes).toFixed(2) + ' bytesPut x' + (o.bytesPut / p.bytesPut).toFixed(2) + ' bytesGet x' + (o.bytesGet / p.bytesGet).toFixed(2) + ' wall x' + (o.wall / p.wall).toFixed(2) + ' cold_requests x' + (o.cold.reqs / Math.max(1, p.cold.reqs)).toFixed(2) + ' cold_ms x' + (o.cold.ms / Math.max(1, p.cold.ms)).toFixed(2)); }
  console.log('§GHM-VERDICT ' + (ok ? 'MEASURED' : 'INCONCLUSIVE') + (ok ? '' : ' a mode did not converge (hub history < 10 ops, a station empty, cold start differs, or a mode did not run)')); if (STANDSRV) STANDSRV.close(); process.exit(ok ? 0 : 2);
})().catch(function (e) { console.log('§GHM-VERDICT INCONCLUSIVE threw ' + e.stack); process.exit(2); });
