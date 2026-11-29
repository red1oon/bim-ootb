// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md WO-36 "Requests have ONE home: the ERP's signed ledger". Witness: viewer/tests/witness_request_one_home.js (W-REQUEST-ONE-HOME). READ THE LOG after every
//   run: §REQLEDGER_BOOT  §REQLEDGER_LOGIN  §REQLEDGER_REFUSED  §REQLEDGER_COMMIT.
// ISSUE: the viewer kept its OWN copy of every Request (the Project-Order store); the ERP kept the real ones in its signed ledger, so a Request made in the ERP was never seen by "Prepare site mission" and nothing the
//        viewer wrote showed in the ERP's Request window. Now the viewer READS r_request / r_requestaction / r_requestupdate / r_standardresponse / r_resolution / r_requesttype / r_status as the ERP shows them (the base
//        rows + the signed tip) and WRITES them as signed op groups through the SAME funnel: erp/ledger_core.js (the funnel moved out of erp/crud_overlay.js), with its OWN kernel instance (KernelOps.create) so the
//        building's op-log, which has no signer, is untouched. The Project-Order tables stay in the viewer's store (the existing overlay) - a ledger Request joins to them by id.
// WHO: every write is an HQ action pressed by a person at this device; it is recorded under the ERP user signed in on THIS device (the actor / client / org / role of the ERP login recorded in the ledger as the
//        newest open ad_session row, LedgerCore deviceLogin - the row the ERP page writes at login, erp/idempiere.html _sessionOpen). No login on record -> REFUSED with one line, nothing written, no fallback user.
//        The ERP's role gate applies (IdmpSession.accessibleWindows: the Request window; gateRecordFor: the record's org/client scope) with that login's role.
// A.requestLedger() -> Promise<RL>   RL = { who(), guard(), rows(sql, params), ops(requestId, changes, o), create(table, fields), commit(ops) }
//   find a Request: RL.rows('SELECT ... FROM r_request WHERE r_request_uu = ? / salesrep_id = ?', [..])   change it / add an Update: RL.ops(id, { r_status_id: .., result: '..' }) -> {ok, ops}   create one: RL.create('r_request', {..})   write: RL.commit(ops)
(function (root) {
  'use strict';
  var WIN_REQUEST = 232;   // AD_Window "Request"
  var NOLOGIN = 'Sign in to the ERP on this device first: no ERP login is recorded here, so nothing was written.';
  function log(s) { console.log(s); }

  function setupRequestLedger(A) {
    if (A.requestLedger) return;
    var booted = null;
    A.requestLedger = function () { return booted || (booted = boot().catch(function (e) { booted = null; throw e; })); };

    async function boot() {
      var K0 = root.KernelOps, LCm = root.LedgerCore, ES = root.ErpSigner, CORE = root.CrudCore, RC = root.RequestChanged;
      if (!K0 || !K0.create || !LCm || !ES || !CORE || !RC) throw new Error('the ledger modules (erp/kernel_ops.js, ledger_core.js, erp_signer.js, crud_core.js, request_changed.js) are not loaded');
      if (!A._siteStore) throw new Error('the ERP store is not available on this page');
      var db = await A._siteStore();
      if (!root.__idmpDb) root.__idmpDb = db;                              // CrudCore reads a table's columns (CreatedBy / UpdatedBy / UU fill of a created row) from the page's main ERP db; here that is this store
      var K = K0.create();                                                // a SECOND kernel instance: the device signer goes on it, never on the building's op-log
      if (root.ERP && root.ERP.OpUpcaster) root.ERP.OpUpcaster.install(K);
      await ES.installSigner(K, { dbName: 'bim_erp_signer' });            // the ERP's own posture (erp/idempiere.html): device key, then content-addressed v2 signatures
      K.setContentSigning(true);
      var LC = LCm.create({ global: root, core: CORE, kernel: function () { return K; }, withBundle: function (cb) { return cb(db); }, initSql: function () { return Promise.resolve(A._SQL); }, signer: function () { return ES; }, hooks: {} });
      await new Promise(function (res) { LC.withSidecar(res); });
      log('§REQLEDGER_BOOT kernel=own signer=' + (ES.pubKeyHex ? ES.pubKeyHex.slice(0, 16) : 'none') + ' sidecar=' + (LC.SIDE ? 'hydrated' : 'ABSENT') + ' sharedKernelWithBuildingLog=' + (K === K0));
      if (!LC.SIDE) throw new Error('the ledger could not be opened (IndexedDB / sql.js unavailable)');

      function tipRows(sql, params) { return LC.withTipQuery(function (q) { return q(sql, params || []); }); }   // base + signed tip, as the ERP page shows it

      // who is signed in to the ERP on this device
      async function who() {
        await new Promise(function (res) { LC.withSidecar(res); });
        // re-read the ledger: a login made on the ERP page after this page opened is in IndexedDB, not in our hydrated copy
        await new Promise(function (res) { LC.withFreshSide(K, function (fresh, done) { done(); res(); }); });
        var l = LC.deviceLogin();
        log('§REQLEDGER_LOGIN ' + (l ? 'user=' + l.actor + ' client=' + l.clientId + ' org=' + l.orgId + ' role=' + l.roleId + ' session=' + l.session : 'none'));
        return l;
      }
      // the ERP's role gate with the login's role: the Request window must be open to the role, and the record inside its org/client scope
      async function guard(record) {
        var l = await who();
        if (!l) { log('§REQLEDGER_REFUSED why=no-login'); return { ok: false, why: NOLOGIN }; }
        var SES = root.IdmpSession;
        if (!SES || !SES.accessibleWindows) return { ok: false, why: 'the ERP role gate (erp/idmp_session.js) is not loaded; nothing was written.' };
        var win = SES.accessibleWindows(db, l.roleId);
        if (!win[WIN_REQUEST]) { log('§REQLEDGER_REFUSED why=role-' + l.roleId + '-has-no-Request-window'); return { ok: false, why: 'Your ERP role does not have the Request window, so nothing was written.' }; }
        if (record) {
          var t = tipRows("SELECT accesslevel FROM ad_table WHERE lower(tablename) = 'r_request'")[0], g = SES.gateRecordFor(db, l.roleId, t ? t.accesslevel : '3', { AD_Org_ID: record.ad_org_id, AD_Client_ID: record.ad_client_id });
          if (!g.allowed) { log('§REQLEDGER_REFUSED why=record-' + g.reason); return { ok: false, why: 'Your ERP role may not change this Request (' + g.reason + '), so nothing was written.' }; }
        }
        return { ok: true, who: l };
      }
      // the rules (erp/request_changed.js requestOps) as signed ops, read over base + tip; nothing is written here
      function ops(requestId, changes, o) {
        var l = LC.deviceLogin(); o = o || {};
        return LC.withTipQuery(function (q) { return RC.requestOps(q, requestId, changes, { now: o.now, update_uu: o.update_uu, actor: l && l.actor, clientId: l && l.clientId, orgId: l && l.orgId }); });
      }
      // a NEW row (a Request, an Update, an Action) as ONE signed CRUD_CREATE op under the device login; the id is minted by the ledger (read it back by the row's UU); nothing is written here
      function create(table, fields) {
        var l = LC.deviceLogin(); if (!l) throw new Error(NOLOGIN);
        return [{ op_type: 'CRUD_CREATE', table: table, id: null, fields: fields, cas: null, stdDefaults: { actor: l.actor, clientId: l.clientId, orgId: l.orgId } }];
      }
      function commit(list) {
        return new Promise(function (res) {
          LC.applyOpGroup(list, function (r) { log('§REQLEDGER_COMMIT ops=' + list.length + ' committed=' + !!(r && r.committed) + ' verifyOk=' + !!(r && r.verifyOk) + (r && r.reason ? ' reason=' + r.reason : '') + ' gid=' + (r && r.gid)); res(r); });
        });
      }
      return { LC: LC, K: K, who: who, guard: guard, rows: tipRows, ops: ops, create: create, commit: commit, NOLOGIN: NOLOGIN };
    }
  }
  root.setupRequestLedger = setupRequestLedger;
})(typeof window !== 'undefined' ? window : this);
