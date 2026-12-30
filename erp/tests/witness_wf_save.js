#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-WFSAVE (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-WORKFLOW-SAVE; TWIN CARDINAL RULE: the Kernel does what legacy iDempiere does).
//   READ THE LOG after every run: every verdict is a §WFSW line, the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
//   Break that must turn it RED: WFSAVE_BREAK=unregistered (the AD_Workflow / AD_WF_Node / AD_WF_NodeNext / PP_Product_Planning hooks removed).
// THE ISSUE: a routing or a planning row saved on the Kernel skipped legacy's MWorkflow / MWFNode / MWFNodeNext / MPPProductPlanning save logic (no hooks at
//   all): IsValid never computed, no workflow access for the role, a Document-Action node without DocAction accepted, planning Min > Max accepted.
//   Found on the Civil Works sequel's Libero setup (bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §12.4).
// Cases O1-O3 = MEASURED on legacy (pilot iDempiere 13, oracle op makedoc, rolled back, 2026-12-19). Cases J1-J3 = from the Java, not measured (said in the rule).
// Command: node erp/tests/witness_wf_save.js        (WFSAVE_ERP=<erp dir> runs against another tree)
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = process.env.WFSAVE_ERP || path.join(__dirname, '..'), BREAK = process.env.WFSAVE_BREAK || '';
var SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
if (!process.env.SQLJS) process.env.SQLJS = SQLJS_DIR;
var initSqlJs = require(SQLJS_DIR);
var _log = console.log;
console.log = function () {};
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 };
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 };
  c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §WFSW-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info)));
}
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; say('§WFSW-' + cs + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); }
function guard(cs, key, rule, fn) { try { fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.message || e.stack) || String(e))); } }

(async function main() {
  var SQL = await initSqlJs({ locateFile: function (f) { return path.join(SQLJS_DIR, 'dist', f); } });
  var db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { db.run(st); } catch (e) {} });
  var K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML;
  if (BREAK === 'unregistered') ['ad_workflow', 'ad_wf_node', 'ad_wf_nodenext', 'pp_product_planning'].forEach(function (t) { ML.unregisterModel(t, 'core'); });
  var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:wf-save' };
  say('§WFSW-LOAD erp=' + ERP + ' break=' + (BREAK || 'none'));
  function tx(fn) { return k.inTrx(S, { ws: 'wf-save' }, function (trx) { fn(trx); return { ok: true }; }); }
  function wf(v) { return k.one('SELECT * FROM ad_workflow WHERE value=?', [v]); }

  // ── O1: a new Manufacturing routing with two nodes and no start node (legacy measured) ──
  var r1 = tx(function (trx) {
    var w = ML.newRecord(trx, 'ad_workflow', { ad_client_id: 11, ad_org_id: 0, value: 'WFPROBE', name: 'Routing probe', workflowtype: 'M', accesslevel: '3', entitytype: 'U', author: 'probe', ad_table_id: 259, s_resource_id: 50001, durationunit: 'D' }).saveEx();
    ML.newRecord(trx, 'ad_wf_node', { ad_client_id: 11, ad_org_id: 0, ad_workflow_id: w.id(), value: '10', name: 'Mobilisation', action: 'Z', entitytype: 'U', setuptime: 1, duration: 0, s_resource_id: 50001 }).saveEx();
    ML.newRecord(trx, 'ad_wf_node', { ad_client_id: 11, ad_org_id: 0, ad_workflow_id: w.id(), value: '20', name: 'Driving', action: 'Z', entitytype: 'U', duration: 1, s_resource_id: 50001 }).saveEx();
  });
  var W = wf('WFPROBE');
  guard('O1', 'validate', 'legacy: no start node -> IsValid N; Manufacturing -> AD_Table_ID null (259 given)', function () {
    check('O1', 'validate', 'IsValid N, AD_Table_ID null', r1.ok && !!W && W.isvalid === 'N' && W.ad_table_id == null, { ok: r1.ok, err: r1.error, w: W && [W.isvalid, W.ad_table_id] });
  });
  guard('O1', 'access', 'legacy: AD_Workflow_Access for the session role 102, IsReadWrite Y, active', function () {
    var a = W ? k.q('SELECT ad_role_id, isreadwrite, isactive FROM ad_workflow_access WHERE ad_workflow_id=?', [W.ad_workflow_id]) : [];
    check('O1', 'access', 'one access row 102/Y/Y', a.length === 1 && Number(a[0].ad_role_id) === 102 && a[0].isreadwrite === 'Y' && a[0].isactive === 'Y', a);
  });
  guard('O1', 'nodes', 'legacy node defaults: JoinElement X, SplitElement X, Cost 0, X/YPosition 0, WaitingTime 0, IsCentrallyMaintained Y, UnitsCycles 0; Duration 0 / 1', function () {
    var n = W ? k.q('SELECT value, joinelement, splitelement, cost, xposition, yposition, waitingtime, iscentrallymaintained, unitscycles, duration FROM ad_wf_node WHERE ad_workflow_id=? ORDER BY value', [W.ad_workflow_id]) : [];
    var ok = n.length === 2 && n.every(function (x) { return x.joinelement === 'X' && x.splitelement === 'X' && Number(x.cost) === 0 && Number(x.xposition) === 0 && Number(x.yposition) === 0 && Number(x.waitingtime) === 0 && x.iscentrallymaintained === 'Y' && Number(x.unitscycles) === 0; }) && Number(n[0].duration) === 0 && Number(n[1].duration) === 1;
    check('O1', 'nodes', 'node columns as legacy', ok, n);
  });
  // ── O2: a Document-Action node without DocAction is refused (legacy measured: "Fill mandatory fields: Document Action") ──
  var r2 = W ? tx(function (trx) { ML.newRecord(trx, 'ad_wf_node', { ad_client_id: 11, ad_org_id: 0, ad_workflow_id: W.ad_workflow_id, value: '30', name: 'Bad node', action: 'D', entitytype: 'U' }).saveEx(); }) : { ok: true };
  guard('O2', 'docaction', 'legacy: Action D without DocAction -> refused (@FillMandatory@ @DocAction@), nothing saved', function () {
    check('O2', 'docaction', 'refused', !r2.ok && /FillMandatory|Fill mandatory/.test(String(r2.error)) && /DocAction|Document Action/.test(String(r2.error)) && !k.one("SELECT 1 x FROM ad_wf_node WHERE name='Bad node'"), { ok: r2.ok, err: r2.error });
  });
  // ── O3: planning (legacy measured: Min 10 > Max 5 refused "Minimum Order Qty > Maximum Order Qty"; Order_Policy empty -> LFL) ──
  var plan = { ad_client_id: 11, ad_org_id: 11, m_product_id: 133, m_warehouse_id: 103, isphantom: 'N', iscreateplan: 'Y', ismps: 'N', isrequiredmrp: 'Y', isissue: 'N', isrequireddrp: 'N' };
  var r3 = tx(function (trx) { ML.newRecord(trx, 'pp_product_planning', Object.assign({}, plan, { order_min: 10, order_max: 5 })).saveEx(); });
  guard('O3', 'minmax', 'legacy: Order_Min 10 > Order_Max 5 -> refused (@Order_Min@ > @Order_Max@)', function () {
    check('O3', 'minmax', 'refused', !r3.ok && /Order_Min|Minimum Order Qty/.test(String(r3.error)), { ok: r3.ok, err: r3.error });
  });
  var r4 = tx(function (trx) { ML.newRecord(trx, 'pp_product_planning', Object.assign({}, plan, { order_policy: null })).saveEx(); });
  guard('O3', 'lfl', 'legacy: Order_Policy empty -> LFL', function () {
    var p = k.one('SELECT order_policy FROM pp_product_planning WHERE m_product_id=133 AND m_warehouse_id=103 ORDER BY pp_product_planning_id DESC LIMIT 1');
    check('O3', 'lfl', 'policy LFL', r4.ok && !!p && p.order_policy === 'LFL', { ok: r4.ok, err: r4.error, p: p });
  });
  // ── J1: the start node set -> IsValid Y (from MWorkflow.validate, not measured) ──
  var n10 = W && k.one("SELECT ad_wf_node_id id FROM ad_wf_node WHERE ad_workflow_id=? AND value='10'", [W.ad_workflow_id]);
  if (n10) tx(function (trx) { ML.saveEx(trx, 'ad_workflow', trx.get('ad_workflow', W.ad_workflow_id), { ad_wf_node_id: n10.id }); });
  guard('J1', 'valid', 'from the Java (MWorkflow.validate, not measured): start node set -> IsValid Y', function () { var w = wf('WFPROBE'); check('J1', 'valid', 'IsValid Y', !!n10 && w.isvalid === 'Y', w && w.isvalid); });
  // ── J2: transitions numbered 10, 20 per node when SeqNo is 0 (from MWFNodeNext.beforeSave, not measured) ──
  var n20 = W && k.one("SELECT ad_wf_node_id id FROM ad_wf_node WHERE ad_workflow_id=? AND value='20'", [W.ad_workflow_id]);
  if (n10 && n20) tx(function (trx) { [0, 1].forEach(function () { ML.newRecord(trx, 'ad_wf_nodenext', { ad_client_id: 11, ad_org_id: 0, ad_wf_node_id: n10.id, ad_wf_next_id: n20.id, entitytype: 'U', seqno: 0 }).saveEx(); }); });
  guard('J2', 'seqno', 'from the Java (MWFNodeNext.beforeSave, not measured): SeqNo 0 -> MAX+10: 10 then 20', function () {
    var s = n10 ? k.q('SELECT seqno FROM ad_wf_nodenext WHERE ad_wf_node_id=? ORDER BY seqno', [n10.id]).map(function (x) { return Number(x.seqno); }) : [];
    check('J2', 'seqno', '10,20', s.join(',') === '10,20', s);
  });
  // ── J3: POQ needs Order_Period > 0, FOQ needs Order_Qty > 0 (from MPPProductPlanning.beforeSave, not measured) ──
  var r5 = tx(function (trx) { ML.newRecord(trx, 'pp_product_planning', Object.assign({}, plan, { m_product_id: 134, order_policy: 'POQ', order_period: 0 })).saveEx(); });
  var r6 = tx(function (trx) { ML.newRecord(trx, 'pp_product_planning', Object.assign({}, plan, { m_product_id: 135, order_policy: 'FOQ', order_qty: 0 })).saveEx(); });
  guard('J3', 'policy', 'from the Java (not measured): POQ with period 0 -> @Order_Period@ <= 0; FOQ with qty 0 -> @Order_Qty@ <= 0', function () {
    check('J3', 'policy', 'both refused', !r5.ok && /Order_Period/.test(String(r5.error)) && !r6.ok && /Order_Qty/.test(String(r6.error)), { poq: [r5.ok, r5.error], foq: [r6.ok, r6.error] });
  });
  ['O1', 'O2', 'O3', 'J1', 'J2', 'J3'].forEach(verdict);
  var v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS';
  say('§WFSW-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' break=' + (BREAK || 'none'));
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§WFSW-VERDICT FAIL harness: ' + (e && e.stack || e)); process.exit(2); });
