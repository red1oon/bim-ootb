// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md WO-25 "The desktop processor", build step 3 (status move + History). Witness: viewer/tests/witness_mission_processor.js (W-MISSION-PREPARE, Q7).
// ISSUE: a Request changes (here: its Status moves New -> Prepared) and legacy writes its History: one R_RequestAction row that holds the PREVIOUS value of every column that changed.
//        The Kernel's R_Request save rules (erp/model_master.js requestBefore) port only the "Current Info" block; the change log (R2 there) is not ported. This is ONE small function that does it on a
//        plain sql.js database; WO-27 will make it the Kernel's generic handler (the generic save layer calls it from requestBefore instead of the caller calling it by hand).
// requestChanged(db, requestId, changes[, o]) -> { ok, error?, action_id, update_id, changed:[col...], null_columns }
//   changes = { <column>: <new value>, ... } (column names as in the Kernel table, any case). Nothing is written when no tracked column changes (legacy: `if (r.is_Changed()) ra.saveEx()`).
//   o = { now:'YYYY-MM-DD HH:MM:SS', user:<AD_User_ID>, alloc:function(table, idCol)->id, uu:function()->uuid, update_uu:<uuid of the R_RequestUpdate row> }  (all optional)
// WHAT LEGACY DOES (org.adempiere.base/src/org/, read 2026-11-28):
//   adempiere/base/event/RequestEventHandler.java beforeSaveRequest :109-219 — on a CHANGE (not a new request) `MRequestAction ra = new MRequestAction(r, false)` (:118) copies only client, org and R_Request_ID
//     (compiere/model/MRequestAction.java:77-82); each tracked column is passed to checkChange (:242-262): changed -> the OLD value is put in the action (`set_ValueNoCheck`), or, when the old value was NULL,
//     the column NAME is appended to NullColumns (`addNullColumn`, MRequestAction.java:87-93, ';'-joined); the list is :120-186, in that order. `if (r.is_Changed()) ra.saveEx()` (:188-189).
//     R_RequestAction has NO CloseDate column: a changed CloseDate leaves only its NullColumns entry (set_ValueNoCheck of an unknown column stores nothing).
//   compiere/model/MRequest.java beforeSave :725-805 runs BEFORE the event, so its effects are part of "changed": status Open -> StartDate if empty, CloseDate cleared; status Closed -> CloseDate if empty;
//     status FinalClose -> Processed = Y (:756-770).
//   The same handler's "Current Info" block (:198-215) runs when the status or another notified column changed: DateLastAction = the row's Updated (before this save stamps it), LastResult = Result,
//     ConfidentialTypeEntry = ConfidentialType, EndTime / R_StandardResponse_ID / R_MailText_ID / Result cleared. The Kernel's requestBefore does the same for a Result (model_master.js requestCurrentInfo).
//   A REQUEST THAT CARRIES A RESULT (WO-31; read 2026-11-28): legacy does NOT refuse a change of such a request. After the History row (:188-189) `MRequestUpdate update = new MRequestUpdate(r); if (update.isNewInfo()) update.saveEx();`
//     (:192-194) — isNewInfo = `getResult() != null` (MRequestUpdate.java) — writes one R_RequestUpdate row copied from the request (every non-standard, non-key, non-UU column of R_RequestUpdate that the request has:
//     ConfidentialTypeEntry, StartTime, EndTime, QtySpent, QtyInvoiced, M_ProductSpent_ID, Result; ConfidentialTypeEntry defaults to 'A' = Public, MRequestUpdate.beforeSave), and the Current Info block (:198-215) then runs
//     (`update != null || sendInfo.size() > 0`) and clears Result. So a Standard Response pasted into Result (CalloutRequest.copyResponse :88-103) is carried into an Update row by the first change of the request. (On a NEW
//     request legacy already wrote that row, MRequest.afterSave :827-831; creating requests is not this function.) The Kernel does the same here, in the same savepoint as the History row.
//   NOT PORTED, refused by name (never silently half-done): a change of SalesRep_ID (:131-154 writes a transfer message through Msg/MUser). Notifications (sendNotices :204) are not sent.
// Everything runs inside one SAVEPOINT: a failure rolls the request and its History back together.
// LOG: §REQ_CHANGED request= changed=[...] null_columns= action= (and §REQ_CHANGED_REFUSED request= why=)
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.RequestChanged = factory();
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  // RequestEventHandler.java :120-186, in the order of the checkChange calls (legacy column names; used verbatim in NullColumns)
  var TRACKED = ['R_RequestType_ID', 'R_Group_ID', 'R_Category_ID', 'R_Status_ID', 'R_Resolution_ID', 'SalesRep_ID', 'AD_Role_ID', 'Priority', 'PriorityUser', 'IsEscalated', 'ConfidentialType', 'Summary',
    'IsSelfService', 'C_BPartner_ID', 'AD_User_ID', 'C_Project_ID', 'A_Asset_ID', 'C_Order_ID', 'C_Invoice_ID', 'M_Product_ID', 'C_Payment_ID', 'M_InOut_ID', 'M_RMA_ID', 'IsInvoiced', 'C_Activity_ID',
    'DateNextAction', 'M_ProductSpent_ID', 'QtySpent', 'QtyInvoiced', 'StartDate', 'CloseDate', 'TaskStatus', 'DateStartPlan', 'DateCompletePlan'];

  function _two(n) { return (n < 10 ? '0' : '') + n; }
  function _now() { var d = new Date(); return d.getFullYear() + '-' + _two(d.getMonth() + 1) + '-' + _two(d.getDate()) + ' ' + _two(d.getHours()) + ':' + _two(d.getMinutes()) + ':' + _two(d.getSeconds()); }   // legacy stamps server-local time
  function _uu() {
    try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* fall through */ }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }
  function _rows(db, sql, p) { var r = db.exec(sql, p || []); if (!r.length) return []; var cols = r[0].columns; return r[0].values.map(function (v) { var o = {}; cols.forEach(function (c, i) { o[c.toLowerCase()] = v[i]; }); return o; }); }
  function _empty(v) { return v == null || v === ''; }
  function _same(a, b) { return (_empty(a) && _empty(b)) || String(a) === String(b); }
  function _log(s) { if (typeof console !== 'undefined') console.log(s); }
  function _refuse(id, why) { _log('§REQ_CHANGED_REFUSED request=' + id + ' why=' + why); return { ok: false, error: why }; }

  // plan(q, old, neu0, o) — THE rules, on plain rows, writing nothing. q(sql, params) -> [row] (lower-case keys; a sql.js db, the model layer's trx.q, or the ledger's tip-shadowed query all fit).
  //   old = the row as stored, neu0 = the row as the caller wants it saved (both lower-case keys). Returns { ok, error?, noop, neu (the row after the status rules + Current Info), changed, nulls, ra (the History
  //   row's old-value columns), updRow (the Update row's columns, or null), notified, hasResult }. requestChanged (writes a sql.js db), requestOps (emits ledger ops) and the Kernel's R_Request save
  //   (model_master.js requestBefore) are the three callers: ONE owner of the Request rules.
  function plan(q, old, neu0, o) {
    o = o || {}; var id = old.r_request_id, now = o.now || _now(), neu = {};
    Object.keys(neu0).forEach(function (c) { neu[c] = neu0[c]; });
    if (!_same(neu.salesrep_id, old.salesrep_id)) return _refuse(id, 'SalesRep_ID transfer is not ported (RequestEventHandler.java :131-154)');
    var hasResult = !_empty(neu.result);   // MRequestUpdate.isNewInfo (getResult() != null)
    // MRequest.beforeSave :756-770 (the status rules; it runs before the change log, so what it sets is logged too)
    var st = _empty(neu.r_status_id) ? null : q('SELECT * FROM r_status WHERE r_status_id=?', [neu.r_status_id])[0];
    if (st) {
      if (st.isopen === 'Y') { if (_empty(neu.startdate)) neu.startdate = now; if (!_empty(neu.closedate)) neu.closedate = null; }
      if (st.isclosed === 'Y' && _empty(neu.closedate)) neu.closedate = now;
      if (st.isfinalclose === 'Y') neu.processed = 'Y';
    }
    // RequestEventHandler.beforeSaveRequest :120-186 -> checkChange :242-262
    var haveCols = {}; q('PRAGMA table_info(r_requestaction)').forEach(function (c) { haveCols[String(c.name).toLowerCase()] = 1; });
    var ra = {}, nulls = [], changed = [];
    TRACKED.forEach(function (name) {
      var c = name.toLowerCase();
      if (_same(neu[c], old[c])) return;
      changed.push(name);
      if (_empty(old[c])) nulls.push(name);                 // addNullColumn
      else if (haveCols[c]) ra[c] = old[c];                  // set_ValueNoCheck(column, old value)
    });
    if (!changed.length && !hasResult) return { ok: true, noop: true, neu: neu, changed: [], nulls: [], ra: {}, updRow: null, notified: false, hasResult: false };
    // the "Current Info" block :198-215 (a notified column changed: here the Status)
    var notified = changed.indexOf('R_Status_ID') >= 0 || changed.indexOf('R_RequestType_ID') >= 0 || changed.indexOf('R_Group_ID') >= 0 || changed.indexOf('R_Category_ID') >= 0 || changed.indexOf('R_Resolution_ID') >= 0 ||
      changed.indexOf('PriorityUser') >= 0 || changed.indexOf('IsEscalated') >= 0;
    var updRow = null;   // :192-194 MRequestUpdate(r) — taken BEFORE the reset below, from the request as it is saved
    if (hasResult) {
      var haveUpd = {}; q('PRAGMA table_info(r_requestupdate)').forEach(function (c) { haveUpd[String(c.name).toLowerCase()] = 1; });
      var STD = { r_requestupdate_id: 1, ad_client_id: 1, ad_org_id: 1, isactive: 1, created: 1, createdby: 1, updated: 1, updatedby: 1, r_request_id: 1, r_requestupdate_uu: 1 };
      updRow = {}; Object.keys(haveUpd).forEach(function (c) { if (!STD[c] && c in neu) updRow[c] = neu[c]; });
      if (_empty(updRow.confidentialtypeentry)) updRow.confidentialtypeentry = 'A';   // MRequestUpdate.beforeSave: PublicInformation
    }
    if (notified || hasResult) { neu.datelastaction = old.updated; neu.lastresult = neu.result; neu.confidentialtypeentry = neu.confidentialtype; neu.endtime = null; neu.r_standardresponse_id = null; neu.r_mailtext_id = null; neu.result = null; }
    return { ok: true, noop: false, neu: neu, changed: changed, nulls: nulls, ra: ra, updRow: updRow, notified: notified, hasResult: hasResult };
  }

  function requestChanged(db, id, changes, o) {
    o = o || {}; changes = changes || {};
    var q = function (sql, p) { return _rows(db, sql, p); };
    var rows = q('SELECT * FROM r_request WHERE r_request_id=?', [id]);
    if (!rows.length) return _refuse(id, 'no such request');
    var old = rows[0], now = o.now || _now(), neu0 = {}, k;
    Object.keys(old).forEach(function (c) { neu0[c] = old[c]; });
    for (k in changes) if (Object.prototype.hasOwnProperty.call(changes, k)) { if (!(k.toLowerCase() in old)) return _refuse(id, 'unknown column ' + k); neu0[k.toLowerCase()] = changes[k]; }
    var pl = plan(q, old, neu0, { now: now });
    if (!pl.ok) return pl;
    if (pl.noop) { _log('§REQ_CHANGED request=' + id + ' changed=[] null_columns= action=none (nothing tracked changed: no History row)'); return { ok: true, action_id: null, update_id: null, changed: [], null_columns: '' }; }
    var neu = pl.neu, changed = pl.changed, nulls = pl.nulls, ra = pl.ra, updRow = pl.updRow;
    neu.updated = now; if (o.user != null) neu.updatedby = o.user;
    var alloc = o.alloc || function (table, idCol) { var m = Number((db.exec('SELECT COALESCE(MAX("' + idCol + '"),0) FROM "' + table + '"')[0].values[0][0]) || 0); return Math.max(m, 989999) + 1; };
    var uu = o.uu || _uu;
    db.run('SAVEPOINT req_changed');
    try {
      var aid = null;
      if (changed.length) {   // :188-189 `if (r.is_Changed()) ra.saveEx()`
        aid = alloc('r_requestaction', 'r_requestaction_id');
        var cols = ['r_requestaction_id', 'ad_client_id', 'ad_org_id', 'isactive', 'created', 'createdby', 'updated', 'updatedby', 'r_request_id', 'nullcolumns', 'r_requestaction_uu'],
          vals = [aid, old.ad_client_id, old.ad_org_id, 'Y', now, o.user != null ? o.user : old.updatedby, now, o.user != null ? o.user : old.updatedby, id, nulls.length ? nulls.join(';') : null, uu()];
        Object.keys(ra).forEach(function (c) { cols.push(c); vals.push(ra[c]); });
        db.run('INSERT INTO r_requestaction (' + cols.join(',') + ') VALUES (' + cols.map(function () { return '?'; }).join(',') + ')', vals);
      }
      var uid = null;
      if (updRow) {
        uid = alloc('r_requestupdate', 'r_requestupdate_id');
        var ucols = ['r_requestupdate_id', 'ad_client_id', 'ad_org_id', 'isactive', 'created', 'createdby', 'updated', 'updatedby', 'r_request_id', 'r_requestupdate_uu'],
          uvals = [uid, old.ad_client_id, old.ad_org_id, 'Y', now, o.user != null ? o.user : old.updatedby, now, o.user != null ? o.user : old.updatedby, id, o.update_uu || uu()];   // WO-15: o.update_uu = the UU the caller gives the Update row (a site report's own id: a second Get from team cannot add a second Update row)
        Object.keys(updRow).forEach(function (c) { ucols.push(c); uvals.push(updRow[c]); });
        db.run('INSERT INTO r_requestupdate (' + ucols.join(',') + ') VALUES (' + ucols.map(function () { return '?'; }).join(',') + ')', uvals);
      }
      var sets = [], params = [];
      Object.keys(neu).forEach(function (c) { if (c === 'r_request_id' || _same(neu[c], old[c]) && !(c === 'updated')) return; sets.push('"' + c + '"=?'); params.push(neu[c]); });
      params.push(id);
      db.run('UPDATE r_request SET ' + sets.join(',') + ' WHERE r_request_id=?', params);
      db.run('RELEASE req_changed');
      _log('§REQ_CHANGED request=' + id + ' changed=[' + changed.join(',') + '] null_columns=' + nulls.join(';') + ' action=' + aid + ' update=' + uid + (updRow ? ' update_result_chars=' + String(updRow.result).length : '') + ' previous=' + JSON.stringify(ra));
      return { ok: true, action_id: aid, update_id: uid, changed: changed, null_columns: nulls.join(';'), previous: ra };
    } catch (e) {
      try { db.run('ROLLBACK TO req_changed'); db.run('RELEASE req_changed'); } catch (e2) { /* nothing open */ }
      return _refuse(id, 'write failed: ' + (e && e.message));
    }
  }

  // requestOps(q, id, changes, o) — the same rules as the LEDGER'S OPS (the spike's form): q reads the request as a reader sees it (base + signed tip), nothing is written.
  //   o = { now, update_uu, actor, clientId, orgId }. Returns { ok, ops:[CRUD_UPDATE r_request, CRUD_CREATE r_requestaction?, CRUD_CREATE r_requestupdate?], changed, null_columns } | { ok:false, error }.
  //   A created row's pk is -opId and its UU the op's uuid (crud_core listTip), so the rows carry no key, no standard column and no UU (except the report's own update_uu: WO-15 de-dup).
  var SKIP = { updated: 1, updatedby: 1 };
  function requestOps(q, id, changes, o) {
    o = o || {}; changes = changes || {};
    var rows = q('SELECT * FROM r_request WHERE r_request_id=?', [id]);
    if (!rows.length) return _refuse(id, 'no such request in base+tip');
    var old = rows[0], neu0 = {}, k;
    Object.keys(old).forEach(function (c) { neu0[c] = old[c]; });
    for (k in changes) if (Object.prototype.hasOwnProperty.call(changes, k)) { if (!(k.toLowerCase() in old)) return _refuse(id, 'unknown column ' + k); neu0[k.toLowerCase()] = changes[k]; }
    var pl = plan(q, old, neu0, { now: o.now });
    if (!pl.ok) return pl;
    if (pl.noop) return { ok: true, ops: [], changed: [], null_columns: '' };
    var chg = {};
    Object.keys(pl.neu).forEach(function (c) { if (SKIP[c]) return; if (String(pl.neu[c] == null ? '' : pl.neu[c]) !== String(old[c] == null ? '' : old[c])) chg[c] = { old: old[c] == null ? null : old[c], 'new': pl.neu[c] == null ? null : pl.neu[c] }; });
    var std = { actor: o.actor, clientId: o.clientId != null ? o.clientId : old.ad_client_id, orgId: o.orgId != null ? o.orgId : old.ad_org_id };
    var ops = [{ op_type: 'CRUD_UPDATE', table: 'r_request', id: id, changes: chg, actor: o.actor }];
    if (pl.changed.length) {
      var f = { r_request_id: id }; if (pl.nulls.length) f.nullcolumns = pl.nulls.join(';');
      Object.keys(pl.ra).forEach(function (c) { if (pl.ra[c] != null) f[c] = pl.ra[c]; });
      ops.push({ op_type: 'CRUD_CREATE', table: 'r_requestaction', id: null, fields: f, cas: null, stdDefaults: std });
    }
    if (pl.updRow) {
      var u = { r_request_id: id }; Object.keys(pl.updRow).forEach(function (c) { if (pl.updRow[c] != null) u[c] = pl.updRow[c]; });
      if (o.update_uu) u.r_requestupdate_uu = o.update_uu;
      ops.push({ op_type: 'CRUD_CREATE', table: 'r_requestupdate', id: null, fields: u, cas: null, stdDefaults: std });
    }
    return { ok: true, ops: ops, changed: pl.changed, null_columns: pl.nulls.join(';') };
  }

  return { requestChanged: requestChanged, requestOps: requestOps, plan: plan, TRACKED: TRACKED };
});
