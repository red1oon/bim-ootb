// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — doc_actions.js: the legal document actions of ONE record, from the engine's own pieces (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §0.4 detail 2, lane B).
// Spec: lane B SPEC item 1-2. Read the §DOC_ACTIONS line after every run; an exit code is not evidence.
// WHAT: DocumentEngine.getValidActions (ad_docfsm.js legalActionsOrder / legalActionsFor) and then MRole.checkActionAccess (ad_access.js, the step WDocActionPanel.java:185-205 runs right after),
//   joined for one record. The join used to live only inside erp/idempiere.html _fsmCtx (:3417, browser). This module is the SAME join for any host (the seam's verbs(ctx), the door's erp.actions); it
//   adds no rule: the legality is ad_docfsm's, the role filter is ad_access's. NO table is named here (AD-LAYER LAW): the table is an AD_Table id, the walked set is ad_docfsm's DOC_FAMILY.
// DELETION DONE (2026-11-10, NEURO lane B follow-up 1): idempiere.html's _fsmCtx and _periodOpen now CALL this module (their inline copies of the join and the period probe are deleted; lines +/- in the PR); erp_seam.js verbs(ctx) answers a record's offered actions through it too.
// b = a better-sqlite3-style handle: prepare(sql).get(...args) / .all(...args), lower-case column names (idempiere.html _b3w is one; common/door/erp_cli.js builds one over sql.js).
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./ad_docfsm'), require('./ad_access'));
  else root.DocActions = factory(root.AdDocFsm, root.AdAccess);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (FSM, ACC) {
  'use strict';
  var ORDER_TABLE_ID = 259;
  // periodOf — MPeriod.get(ctx, DateAcct, AD_Org_ID) (MPeriod.java:106-115): the calendar is the org's own (MOrgInfo), else the client's (MClientInfo)
  //   (getC_Calendar_ID :981-997), then findByCalendar (active, standard). No calendar → no period (legacy returns null; there is no all-tenant fallback).
  //   FINANCIALS_GROUNDING §PERIODSCOPE-SPEC (was: a date-only lookup over every tenant's c_period). Witness: W-PERIODSCOPE.
  function periodOf(b, date, org, client) {
    var d = String(date || '').slice(0, 10), cal = 0;
    if (!d) return null;
    if (Number(org) > 0) { var oi = b.prepare('SELECT c_calendar_id AS c FROM ad_orginfo WHERE ad_org_id=?').get(Number(org)); cal = oi && oi.c ? Number(oi.c) : 0; }
    if (!cal && Number(client) > 0) { var ci = b.prepare('SELECT c_calendar_id AS c FROM ad_clientinfo WHERE ad_client_id=?').get(Number(client)); cal = ci && ci.c ? Number(ci.c) : 0; }
    if (_break() === 'unscoped') return b.prepare("SELECT c_period_id FROM c_period WHERE periodtype='S' AND date(?)>=date(startdate) AND date(?)<=date(enddate) ORDER BY c_period_id").get(d, d) || null;   // falsifier: the old query
    if (!cal) return null;
    return b.prepare("SELECT p.c_period_id FROM c_period p JOIN c_year y ON y.c_year_id=p.c_year_id WHERE y.c_calendar_id=? AND p.isactive='Y' AND p.periodtype='S' AND date(?)>=date(p.startdate) AND date(?)<=date(p.enddate) ORDER BY p.c_period_id").get(cal, d, d) || null;
  }
  function _break() { try { return (typeof process !== 'undefined' && process.env && process.env.PERIODSCOPE_BREAK) || ''; } catch (e) { return ''; } }
  // MPeriod.isOpen(ctx, DateAcct, DocBaseType, AD_Org_ID) (:291-314): the period through periodOf, then its C_PeriodControl for the doctype's DocBaseType.
  //   org/client = the record's (the session client's own record under legacy's access layer).
  function periodOpen(b, dateacct, doctypeId, org, client) {
    try {
      var d = String(dateacct || '').slice(0, 10);
      if (!d) return { open: true, why: 'no-dateacct→assume-open' };
      var p = periodOf(b, d, org, client);
      if (!p) return { open: false, why: 'no-period(' + d + ' client=' + client + ' org=' + org + ')' };
      var dbt = doctypeId ? b.prepare('SELECT docbasetype FROM c_doctype WHERE c_doctype_id=?').get(Number(doctypeId)) : null;
      if (!dbt) return { open: true, why: 'no-doctype→assume-open' };
      var pc = b.prepare('SELECT periodstatus FROM c_periodcontrol WHERE c_period_id=? AND docbasetype=?').get(Number(p.c_period_id), dbt.docbasetype);
      return { open: !!(pc && pc.periodstatus === 'O'), why: 'period=' + p.c_period_id + ' ' + dbt.docbasetype + '=' + (pc ? pc.periodstatus : 'absent') };
    } catch (e) { return { open: true, why: 'probe-error(' + e.message + ')→assume-open' }; }
  }
  // rec = the record's row (lower-case columns). opts = { roleId, clientId, rc } (rc = a role context, or a function(roleId) returning one, so a host that caches one per role keeps its cache and builds it only when the check is reached; built here from roleId otherwise).
//   Returns { walked, status, doctypeId, accessDoctypeId, period (text), po ({open, why}), legal, offered, role }.
  //   legal = DocumentEngine.getValidActions; offered = legal after the role's Document Action Access (equal to legal when no role is given or the role walk finds no access table).
  function legal(b, adTableId, rec, opts) {
    opts = opts || {};
    var status = rec.docstatus, out = { walked: false, status: status == null ? null : status, legal: [], offered: [], role: null };
    if (status == null || status === '') { out.why = 'the record carries no DocStatus'; return out; }
    var tid = Number(adTableId);
    if (tid !== ORDER_TABLE_ID && !(FSM.DOC_FAMILY && FSM.DOC_FAMILY[tid])) { out.why = 'ad_table_id ' + tid + ' is not a walked DocAction table (ad_docfsm DOC_FAMILY)'; return out; }
    var doctypeId = Number(rec.c_doctype_id) || Number(rec.c_doctypetarget_id) || null, po = periodOpen(b, rec.dateacct, doctypeId, rec.ad_org_id, rec.ad_client_id != null ? rec.ad_client_id : opts.clientId);
    var fsmRec = { docStatus: status, doctypeId: doctypeId, processing: rec.processing === 'Y' ? 'Y' : 'N', periodOpen: po.open, isBackDateTrxAllowed: true, isSOTrx: rec.issotrx || 'N' };
    out.walked = true; out.doctypeId = doctypeId; out.period = po.why; out.po = po;
    out.legal = tid === ORDER_TABLE_ID ? FSM.legalActionsOrder(b, fsmRec) : FSM.legalActionsFor(b, tid, fsmRec);
    out.offered = out.legal.slice();
    if (opts.roleId != null) {
      var accDt = Number(rec.c_doctypetarget_id) || Number(rec.c_doctype_id) || null;   // WDocActionPanel: C_DocTypeTarget_ID first, then C_DocType_ID; no doctype = no access check (:197)
      out.accessDoctypeId = accDt; out.role = Number(opts.roleId);
      if (accDt) {
        var rc = typeof opts.rc === 'function' ? opts.rc(Number(opts.roleId)) : (opts.rc || ACC.buildRole(b, Number(opts.roleId)));
        if (rc && typeof rc.checkActionAccess === 'function') out.offered = rc.checkActionAccess(Number(opts.clientId != null ? opts.clientId : rec.ad_client_id), accDt, out.legal);
      }
    }
    return out;
  }
  // dialog — what WDocActionPanel shows (dynInit :150-262): the offered actions that reference 135 names, in their order; chosen = the first, or the record's own DocAction when it is listed, and only then the description is
  //   filled at the start. nameOf(value) (optional) = the name in the page's language.
  function dialog(b, offered, docAction, nameOf) {
    var by = {}; b.prepare('SELECT value, name, description FROM ad_ref_list WHERE ad_reference_id=135').all().forEach(function (r) { by[r.value] = r; });
    var items = offered.filter(function (v) { return by[v]; }).map(function (v) { return { value: v, name: (nameOf && nameOf(v)) || by[v].name, description: by[v].description || '' }; });
    var own = items.filter(function (i) { return i.value === docAction; })[0];
    return { items: items, chosen: (own || items[0] || {}).value || null, description: own ? own.description : '' };
  }
  return { legal: legal, dialog: dialog, periodOpen: periodOpen, periodOf: periodOf };
});
