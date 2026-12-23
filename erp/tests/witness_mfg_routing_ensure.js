#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-MFG-ROUTING-ENSURE (bim-ootb prompts/mfg/LIBERO_MRP_SPEC.md §ROUTING-OVERLAY). READ THE LOG after every run: the exit code is not evidence. An arm that judged nothing prints INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: 17e387ef put 16 statements (GardenWorld's manufacturing routings 50015, 50016, 50018 and their nodes) INTO erp/patches/mfg.sql. That file is hashed into the
//   Team BASE (erp/team_sync.js hashBase: seed file + patches/ad_seed.db.sql + patches/mfg.sql) and no base-upgrade path exists, so every already-paired team would go 'base-mismatch'.
//   The rows are a boot overlay (erp/ad_mfg_routing_overlay.js ensure(db)), outside the base.
//   R1  the base hash of THIS tree == the base hash of the files at 17e387ef^ (read with git show) == the pin, and != the one at 17e387ef (RED CONTROL: the defect is detected)
//   R2  fresh store (seed + the two hashed patches): none of the overlay's rows; ensure adds exactly all of them, each with its FIXED id and UU; a 2nd ensure adds 0
//   R3  a store made the old way (mfg.sql AS IT WAS at 17e387ef applied): ensure adds 0 and changes nothing; the rows ensure makes on a fresh store equal the old route's rows column for
//       column (AD_Workflow of client 11 WorkflowType M, their AD_WF_Node, their AD_WF_NodeNext); the old patch added no row the overlay does not make (denominator printed)
//   R4  a kernel booted the shipped way (ws_kernel.js load: seed, the two patches, the boot overlays) holds the four manufacturing routings and their nodes. MFGR_BREAK=nocall (the overlay made a no-op) must FAIL here.
// Run: node erp/tests/witness_mfg_routing_ensure.js      break: MFGR_BREAK=nocall node erp/tests/witness_mfg_routing_ensure.js
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..'), ERP = path.join(ROOT, 'erp');
var initSqlJs; try { initSqlJs = require('sql.js'); } catch (e) { initSqlJs = require(process.env.SQLJS_DIR || '/home/red1/bim-ootb/node_modules/sql.js'); }
var POST = '17e387efa', PRE = '17e387efa^', PIN = '39b429646e85119ea4da899c329fd0c72378445ffa19fd6112327e88167de30a';   // the pin W-SCRIPT-VALIDATOR BASE and eight other witnesses hold
var BREAK = process.env.MFGR_BREAK || '';
var judged = 0, fails = 0, inconc = [];
function say(s) { console.log(s); }
function check(id, ok, rule, info) { judged++; if (!ok) fails++; say('  §MFGR-CHECK ' + id + ' ' + (ok ? 'OK' : 'FAIL') + ' ' + rule + (info ? ' ' + JSON.stringify(info).slice(0, 900) : '')); }
function sha256(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
function git(args) { return cp.execFileSync('git', ['-C', ROOT].concat(args), { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); }
// the team base as erp/team_sync.js hashBase computes it (an independent oracle: node): the seed file's sha256 + size, then the two patches by POSITION (text, or MISSING)
function baseOf(buf, p0, p1) {
  var man = 'seed ' + sha256(buf) + ' ' + buf.length + '\n';
  [p0, p1].forEach(function (t, i) { man += '--patch ' + i + (t == null ? ' MISSING' : '\n' + t) + '\n'; });
  return sha256(Buffer.from(man, 'utf8'));
}
function atRev(rev, f) { try { return git(['show', rev + ':' + f]); } catch (e) { return null; } }
function baseAtRev(rev) { var s = atRev(rev, 'erp/ad_seed.db'), a = atRev(rev, 'erp/patches/ad_seed.db.sql'), m = atRev(rev, 'erp/patches/mfg.sql'); return s == null ? null : baseOf(s, a == null ? null : a.toString('utf8'), m == null ? null : m.toString('utf8')); }
function baseOfTree() { var rd = function (f) { var p = path.join(ERP, f); return fs.existsSync(p) ? fs.readFileSync(p) : null; };
  var a = rd('patches/ad_seed.db.sql'), m = rd('patches/mfg.sql'); return baseOf(rd('ad_seed.db'), a == null ? null : a.toString('utf8'), m == null ? null : m.toString('utf8')); }
function runStatements(db, txt) { txt.split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* the page's per-statement tolerance */ } }); }
function rowsOf(db, sql) { var r = db.exec(sql); return r.length ? r[0].values : []; }
// every manufacturing routing of GardenWorld, its nodes and its transitions: every column, in key order (a fingerprint of what is in the store)
var WF = "SELECT ad_workflow_id FROM ad_workflow WHERE ad_client_id=11 AND workflowtype='M'";
var SETS = [['ad_workflow', 'SELECT * FROM ad_workflow WHERE ad_workflow_id IN (' + WF + ') ORDER BY ad_workflow_id'],
  ['ad_wf_node', 'SELECT * FROM ad_wf_node WHERE ad_workflow_id IN (' + WF + ') ORDER BY ad_wf_node_id'],
  ['ad_wf_nodenext', 'SELECT * FROM ad_wf_nodenext WHERE ad_wf_node_id IN (SELECT ad_wf_node_id FROM ad_wf_node WHERE ad_workflow_id IN (' + WF + ')) ORDER BY ad_wf_nodenext_id']];
function dump(db) { return SETS.map(function (s) { return rowsOf(db, s[1]); }); }
function counts(d) { return d.map(function (v, i) { return SETS[i][0] + ':' + v.length; }).join(' '); }

(async function main() {
  say('═══ W-MFG-ROUTING-ENSURE — the GardenWorld routing rows outside the Team base ═══' + (BREAK ? ' break=' + BREAK : ''));
  var OV = require(path.join(ERP, 'ad_mfg_routing_overlay.js'));
  var quiet = function (fn) { var _l = console.log, logs = []; console.log = function () { logs.push(Array.prototype.join.call(arguments, ' ')); }; try { return { r: fn(), logs: logs }; } finally { console.log = _l; } };

  // ── R1 ──
  var hPre = null, hPost = null, hTree = baseOfTree();
  try { hPre = baseAtRev(PRE); hPost = baseAtRev(POST); } catch (e) { /* a checkout without that history */ }
  say('§MFGR-BASE pre(' + PRE + ')=' + hPre + ' post(' + POST + ')=' + hPost + ' tree=' + hTree + ' pin=' + PIN);
  if (hPre == null || hPost == null) { inconc.push('R1 (commit ' + POST + ' is not in this checkout: the red control cannot be read)'); check('R1-pin', hTree === PIN, 'the base hash of this tree == the pin', { tree: hTree.slice(0, 12), pin: PIN.slice(0, 12) }); }
  else check('R1', hTree === hPre && hTree === PIN && hPre !== hPost, 'the base hash of this tree == the one at ' + PRE + ' == the pin (the base did not move) and != the one at ' + POST + ' (the defect is detected)', { tree: hTree.slice(0, 12), pre: hPre.slice(0, 12), post: hPost.slice(0, 12), pin: PIN.slice(0, 12) });

  // ── R2 ──
  var SQL = await initSqlJs();
  function fresh(mfgText) {   // seed file + the two hashed patches, nothing else = what a team member's base is
    var db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
    runStatements(db, fs.readFileSync(path.join(ERP, 'patches', 'ad_seed.db.sql'), 'utf8'));
    runStatements(db, mfgText != null ? mfgText : fs.readFileSync(path.join(ERP, 'patches', 'mfg.sql'), 'utf8'));
    return db;
  }
  function have(db) { return OV.rows.filter(function (r) { return rowsOf(db, 'SELECT count(*) FROM ' + r.table + ' WHERE ' + r.idCol + ' = ' + r.id + ' AND ' + r.uuCol + " = '" + r.uu + "'")[0][0] === 1; }).length; }
  var db2 = fresh(), before = have(db2), e1 = quiet(function () { return OV.ensure(db2); }), after = have(db2), e2 = quiet(function () { return OV.ensure(db2); });
  say('§MFGR-ENSURE fresh store: rows before=' + before + ' first ensure=' + JSON.stringify(e1.r) + ' rows after=' + after + ' second ensure=' + JSON.stringify(e2.r) + ' log=' + JSON.stringify(e1.logs.slice(-1)));
  if (!OV.rows.length) inconc.push('R2 (the overlay holds no row)');
  else check('R2', before === 0 && e1.r.added === OV.rows.length && e1.r.skipped === 0 && after === OV.rows.length && e2.r.added === 0 && e2.r.present === OV.rows.length,
    'a fresh base has none of the ' + OV.rows.length + ' rows; ensure adds all of them with their fixed ids and UUs; a second ensure adds 0', { before: before, first: e1.r, after: after, second: e2.r });

  // ── R3 ──
  var oldMfg = atRev(POST, 'erp/patches/mfg.sql');
  if (oldMfg == null) inconc.push('R3 (erp/patches/mfg.sql at ' + POST + ' cannot be read: no old route to compare with)');
  else {
    var dbOld = fresh(oldMfg.toString('utf8')), dOld = dump(dbOld), dBase = dump(fresh()), dNew = dump(db2);
    var e3 = quiet(function () { return OV.ensure(dbOld); }), dOld2 = dump(dbOld);
    var addedByOld = dOld.map(function (v, i) { return v.length - dBase[i].length; }), addedByNew = dNew.map(function (v, i) { return v.length - dBase[i].length; });
    say('§MFGR-ROUTES base(' + counts(dBase) + ') old route(' + counts(dOld) + ') overlay route(' + counts(dNew) + ') rows added old=' + JSON.stringify(addedByOld) + ' overlay=' + JSON.stringify(addedByNew) + ' ensure on the old store=' + JSON.stringify(e3.r));
    var denom = addedByOld.reduce(function (a, b) { return a + b; }, 0);
    if (!denom) inconc.push('R3 (the old route added no row: nothing to compare)');
    else {
      check('R3-same', JSON.stringify(dNew) === JSON.stringify(dOld), 'the routings, nodes and transitions of the overlay route equal the old patch route column for column (' + counts(dOld) + '; the old patch added ' + denom + ' rows)', { old: counts(dOld), overlay: counts(dNew) });
      check('R3-noop', e3.r.added === 0 && e3.r.present === OV.rows.length && JSON.stringify(dOld2) === JSON.stringify(dOld), 'on a store that already has the rows from the old patch, ensure adds 0 and changes nothing', e3.r);
    }
  }

  // ── R4 ──
  if (BREAK === 'nocall') OV.ensure = function () { return { added: 0, present: 0, skipped: 0 }; };   // the boot call made a no-op: what a kernel that never calls the overlay holds
  var db4 = null, bErr = null, _l4 = console.log; console.log = function () {};
  try { db4 = (await require(path.join(ERP, 'ws_kernel.js')).load([path.join(ERP, 'patches', 'mfg.sql')])).db; } catch (e) { bErr = e && e.message; } finally { console.log = _l4; }
  if (!db4) inconc.push('R4 (ws_kernel.js load threw: ' + bErr + ')');
  else {
    var wf = rowsOf(db4, 'SELECT ad_workflow_id FROM ad_workflow WHERE ad_workflow_id IN (' + WF + ') ORDER BY 1').map(function (r) { return Number(r[0]); });
    var orphan = rowsOf(db4, "SELECT COUNT(*) FROM pp_product_planning p WHERE p.ad_client_id=11 AND p.ad_workflow_id IS NOT NULL AND p.ad_workflow_id<>0 AND NOT EXISTS (SELECT 1 FROM ad_workflow w WHERE w.ad_workflow_id=p.ad_workflow_id)")[0][0];
    var plan = rowsOf(db4, 'SELECT COUNT(*) FROM pp_product_planning WHERE ad_client_id=11 AND ad_workflow_id IS NOT NULL AND ad_workflow_id<>0')[0][0];
    var nodes = rowsOf(db4, 'SELECT COUNT(*) FROM ad_wf_node WHERE ad_workflow_id IN (' + WF + ')')[0][0], startOk = rowsOf(db4, 'SELECT COUNT(*) FROM ad_workflow w WHERE w.ad_workflow_id IN (' + WF + ') AND EXISTS (SELECT 1 FROM ad_wf_node n WHERE n.ad_wf_node_id=w.ad_wf_node_id)')[0][0];
    say('§MFGR-KERNEL ws_kernel load (seed + patches + boot overlays): routings=' + JSON.stringify(wf) + ' nodes=' + nodes + ' routings whose start node exists=' + startOk + ' planning rows with a routing=' + plan + ' of them without the routing row=' + orphan);
    if (!plan) inconc.push('R4 (no planning row names a routing: nothing depends on the rows)');
    else check('R4', JSON.stringify(wf) === JSON.stringify([50015, 50016, 50017, 50018]) && startOk === 4 && orphan === 0,
      'a kernel booted the shipped way holds the four GardenWorld manufacturing routings, each with its start node, and no planning row names a missing routing (' + plan + ' planning rows)', { routings: wf, startOk: startOk, orphan: orphan });
  }

  inconc.forEach(function (s) { say('§MFGR-INCONCLUSIVE ' + s); });
  var verdict = fails ? 'FAIL' : (inconc.length || !judged) ? 'INCONCLUSIVE' : 'PASS';
  say('§W-MFG-ROUTING-ENSURE checks=' + judged + ' fail=' + fails + ' inconclusive=' + inconc.length + (BREAK ? ' break=' + BREAK : '') + ' verdict=' + verdict);
  process.exit(fails ? 1 : verdict === 'PASS' ? 0 : 2);
})().catch(function (e) { say('§W-MFG-ROUTING-ENSURE CRASH ' + (e && e.stack || e)); process.exit(3); });
