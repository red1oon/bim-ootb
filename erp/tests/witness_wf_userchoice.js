#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-WF-USERCHOICE (bim-compiler prompts/SQLiteIDEMPIERE.md §G1-SPEC; TWIN CARDINAL RULE). READ THE LOG after every run: §WF-UC lines are the evidence, the exit code is not.
// ISSUE it proves or disproves: a Purchase Requisition could not be completed from the page — erp/model_layer.js runWorkflow aborted at the workflow's Approval node
//   (`node action C not modeled`), and the Report node after Complete (action R) was not modeled either. Legacy: MWFActivity.performWork :1302-1382 (UserChoice approval through
//   getApprovalUser :718-835) and :1155-1191 (AppsReport: an AD_Note WorkflowResult + the PDF). Expected values come from that rule over the seed's own rows
//   (AD_Role.AmtApproval / IsCanApproveOwnDoc, AD_User_Roles, AD_User.Supervisor_ID, AD_OrgInfo.Supervisor_ID), never from the code under test.
// Claims: U1 GardenAdmin (role 102: 500, may approve own) completes a 22.95 requisition through runWorkflow: path Start>Prepare>Approval>Complete>Report>Verify, CO, IsApproved Y,
//   the Approval activity CC, the process waits at Verify (OS), one WorkflowResult AD_Note on the record.
//   U2 the same user at 600.00 (> 500, own doc: role 103 cannot approve own; no supervisor; org 11's supervisor is the same user) → no approver: refused with the NoApprover message, not CO.
//   U3 GardenUser (role 103: 30, NOT own) completes its own 23.75 requisition → the Approval activity WAITS (OS) assigned to its supervisor GardenAdmin (101); the document is not CO.
//   (Control for workflows without C/R nodes = the before/after regression set named in §G1-SPEC: W-DOCACTION-4, the order/workflow witnesses; the seed holds no completable drafted order.)
//   U5 census: every active workflow node action present in the dictionary has a branch (no `not modeled` abort for C or R): C 1 of 1, R N of N.
// Premise: the seed's approval rows are as measured (role 102 = 500/Y, role 103 = 30/N, user 102's supervisor 101) — else INCONCLUSIVE.
// FALSIFIER: WF_UC_BREAK=1 (the C/R branches off = the old abort) must FAIL U1 and U3.
// Run: [WF_UC_BREAK=1] node erp/tests/witness_wf_userchoice.js > <log>
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..'), BREAK = process.env.WF_UC_BREAK || '';
var _log = console.log; console.log = function () {};
function say(s) { _log(s); }
var pass = 0, fail = 0, inc = 0;
function chk(id, rule, ok, info) { if (ok) pass++; else fail++; say('  §WF-UC-CHECK ' + id + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (info != null ? ' got=' + JSON.stringify(info) : '')); }
function incon(id, why) { inc++; say('  §WF-UC-INCONCLUSIVE ' + id + ' ' + why); }
function end() { var j = pass + fail, v = fail ? 'FAIL' : (j === 0 || inc ? 'INCONCLUSIVE' : 'PASS'); say('§WF-UC-VERDICT ' + v + ' judged=' + j + ' failed=' + fail + ' inconclusive=' + inc + (BREAK ? ' (WF_UC_BREAK=1)' : '')); process.exitCode = v === 'PASS' ? 0 : 1; }

(async function () {
  var K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), ML = k.ML;
  (fs.readFileSync(path.join(ERP, 'idempiere.html'), 'utf8').match(/<script src="(model_[a-z_]+\.js)/g) || []).forEach(function (m) { try { require(path.join(ERP, m.replace('<script src="', ''))); } catch (e) {} });
  function q(sql, p) { return k.q(sql, p || []); }
  function one(sql, p) { return q(sql, p)[0] || null; }
  function sess(user, role) { return { clientId: 11, orgId: 11, userId: user, roleId: role, warehouseId: 103, actor: 'witness:wf-uc' }; }
  function commit(S, fn) {
    var trx = new ML.Trx(k.q, k.env(S)), r;
    try { r = fn(trx) || { ok: true }; } catch (ex) { r = { ok: false, error: 'threw: ' + (ex && ex.message) }; trx.say('§MODEL-ERR ' + (ex && ex.stack || ex)); }
    var ok = r.ok !== false, ops = ok ? trx.groupOps() : []; if (ok && ops.length) k.commit(S, ops, { ws: 'wf-uc' });
    return Object.assign({}, r, { ok: ok, log: trx.log || [] });
  }
  function mk(S, table, f) {
    var r = commit(S, function (trx) { var sv = ML.save(trx, table, null, ML.newPO(trx, table, Object.assign({ ad_client_id: 11, ad_org_id: 11 }, f))); return { ok: sv.ok, error: sv.error }; });
    if (!r.ok) throw new Error('fixture ' + table + ' refused: ' + r.error);
    return one('SELECT MAX(' + table + '_id) AS m FROM ' + table).m;
  }
  // premise: the approval rows as measured
  var r102 = one('SELECT amtapproval AS a, iscanapproveowndoc AS o FROM ad_role WHERE ad_role_id=102'), r103 = one('SELECT amtapproval AS a, iscanapproveowndoc AS o FROM ad_role WHERE ad_role_id=103');
  var sup102 = one('SELECT supervisor_id AS s FROM ad_user WHERE ad_user_id=102'), sup101 = one('SELECT supervisor_id AS s FROM ad_user WHERE ad_user_id=101'), org11 = one('SELECT supervisor_id AS s FROM ad_orginfo WHERE ad_org_id=11');
  say('§WF-UC-PREMISE role102=' + JSON.stringify(r102) + ' role103=' + JSON.stringify(r103) + ' sup(102)=' + (sup102 && sup102.s) + ' sup(101)=' + (sup101 && sup101.s) + ' org11.supervisor=' + (org11 && org11.s) + ' break=' + (BREAK || 'none'));
  if (!(r102 && Number(r102.a) === 500 && r102.o === 'Y' && r103 && Number(r103.a) === 30 && r103.o === 'N' && sup102 && Number(sup102.s) === 101)) { incon('premise', 'the seed approval rows differ from the measured ones'); return end(); }
  var DAY = String(k.env(sess(101, 102)).date || '').slice(0, 10);
  var dtReq = one("SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id=11 AND docbasetype='POR' ORDER BY c_doctype_id");
  function newReq(S, user, qty, price, tag) {
    var id = mk(S, 'm_requisition', { documentno: 'WFUC-' + tag + '-' + process.pid, description: 'WF-UC ' + tag, datedoc: DAY + ' 00:00:00', daterequired: DAY + ' 00:00:00', ad_user_id: user, m_pricelist_id: 101, m_warehouse_id: 103, c_doctype_id: dtReq && dtReq.id });
    mk(S, 'm_requisitionline', { m_requisition_id: id, line: 10, m_product_id: 139, qty: qty, priceactual: price });
    return id;
  }
  function run(S, id) {
    var r = commit(S, function (trx) { var x = ML.runWorkflow(trx, 'm_requisition', id, 'CO'); return { ok: x.ok, msg: x.msg, path: x.path }; });
    var wfl = r.log.filter(function (l) { return /§MODEL-WF|§MODEL-UNPORTED-DEP workflow|NoApprover/.test(l); });
    say('  §WF-UC-LOG req=' + id + ' ok=' + r.ok + ' ' + wfl.join(' | ').slice(0, 900));
    return r;
  }
  function state(id) {
    var d = one('SELECT docstatus AS s, isapproved AS a, totallines AS t FROM m_requisition WHERE m_requisition_id=?', [id]);
    var p = one('SELECT ad_wf_process_id AS id, wfstate AS s FROM ad_wf_process WHERE ad_table_id=702 AND record_id=? ORDER BY ad_wf_process_id DESC', [id]);
    var acts = p ? q('SELECT ad_wf_node_id AS n, wfstate AS s, ad_user_id AS u FROM ad_wf_activity WHERE ad_wf_process_id=? ORDER BY ad_wf_activity_id', [p.id]) : [];
    var notes = one("SELECT count(*) AS n FROM ad_note n JOIN ad_message m ON m.ad_message_id=n.ad_message_id WHERE m.value='WorkflowResult' AND n.ad_table_id=702 AND n.record_id=?", [id]);
    return { doc: d, proc: p && p.s, acts: acts, notes: notes ? Number(notes.n) : 0 };
  }
  // U1
  var S1 = sess(101, 102), u1 = newReq(S1, 101, '3', '7.65', 'U1'), r1 = run(S1, u1), s1 = state(u1);
  say('§WF-UC-U1 ' + JSON.stringify(s1));
  var appr1 = s1.acts.filter(function (a) { return Number(a.n) === 178; })[0];
  chk('U1', 'GardenAdmin, 22.95 ≤ 500, own doc allowed → auto-approved: CO, IsApproved Y, Approval activity CC, process waits at Verify (OS), path ends 177>179>180, one WorkflowResult note',
    r1.ok && s1.doc && s1.doc.s === 'CO' && s1.doc.a === 'Y' && appr1 && appr1.s === 'CC' && s1.proc === 'OS' && (r1.path || []).join('>') === '181>176>178>177>179>180' && s1.notes === 1,
    { ok: r1.ok, msg: r1.msg || r1.error, path: r1.path, state: s1 });
  // U2
  var u2 = newReq(S1, 101, '80', '7.50', 'U2'), r2 = run(S1, u2), s2 = state(u2);
  var noAppr = (one("SELECT msgtext AS t FROM ad_message WHERE value='NoApprover'") || {}).t || 'NoApprover';
  say('§WF-UC-U2 ' + JSON.stringify({ ok: r2.ok, msg: r2.msg || r2.error, doc: s2.doc }));
  chk('U2', '600.00 > 500 with no other approver up the chain → refused with the NoApprover message, not CO',
    !r2.ok && String(r2.msg || r2.error || '').indexOf(noAppr) >= 0 && s2.doc && s2.doc.s !== 'CO', { ok: r2.ok, msg: r2.msg || r2.error, doc: s2.doc, expectMsg: noAppr });
  // U3
  var S3 = sess(102, 103), u3 = newReq(S3, 102, '1', '23.75', 'U3'), r3 = run(S3, u3), s3 = state(u3);
  say('§WF-UC-U3 ' + JSON.stringify(s3));
  var appr3 = s3.acts.filter(function (a) { return Number(a.n) === 178; })[0];
  chk('U3', 'GardenUser, own 23.75 (its role cannot approve own) → the Approval activity waits (OS) assigned to the supervisor 101; not CO; process OS',
    r3.ok && appr3 && appr3.s === 'OS' && Number(appr3.u) === 101 && s3.doc && s3.doc.s !== 'CO' && s3.proc === 'OS', { ok: r3.ok, msg: r3.msg || r3.error, state: s3 });
  // U5 census over the dictionary
  var acts = q("SELECT n.action AS a, count(*) AS n FROM ad_wf_node n JOIN ad_workflow w ON w.ad_workflow_id=n.ad_workflow_id WHERE n.isactive='Y' AND w.isactive='Y' GROUP BY n.action");
  var src = fs.readFileSync(path.join(ERP, 'model_layer.js'), 'utf8'), handled = { D: /node\.action === 'D'/.test(src), C: /node\.action === 'C'/.test(src), R: /node\.action === 'R'/.test(src), W: /node\.action === 'W'/.test(src), X: true, I: true, Z: /node\.action !== 'Z'/.test(src) };
  var missing = acts.filter(function (a) { return !handled[a.a]; });
  say('§WF-UC-U5 actions=' + JSON.stringify(acts) + ' handled=' + JSON.stringify(handled));
  chk('U5', 'every active node action in the dictionary has a runner branch (C 1 of 1, R ' + ((acts.filter(function (a) { return a.a === 'R'; })[0] || {}).n || 0) + ' of the same)', missing.length === 0, { missing: missing });
  end();
})().catch(function (e) { say('§WF-UC-ERROR ' + (e && e.stack || e)); fail++; end(); });
