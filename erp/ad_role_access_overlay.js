// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ROLE-ACCESS-TENANTS (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §RA). READ THE LOG: §ROLE-ACCESS-HEAL.
//   A tenant that ARRIVES (a shard, or one already inside the seed) brings roles without access rows, so every Document Action of its role is grey. Legacy never has such a role: MRole.afterSave gives a new role
//   its access, and after an import PackInHandler.updateRoleAccess (PackInHandler.java:522-536) runs MRole.updateAccessRecords(false) for every active role with IsManual='N'.
//   The level rule lives ONCE, in model_master.js updateAccessRecords; here are only WHICH roles and the host's writes. A role is healed only if it was NEVER given access (no process / form / workflow /
//   document-action / info-window row; rows a plugin staged for its own records do not count; window rows do not count, the shard generators copy those by hand): a role an administrator trimmed stays trimmed.
(function (global) {
  'use strict';
  var NODE = typeof module !== 'undefined' && !!module.exports;
  function log(m) { try { console.log(m); } catch (e) {} }
  function master() { return NODE ? require('./model_master.js') : global.ModelMaster; }
  var INSERT = {   // one literal statement per access table (the dictionary's code facts read them)
    ad_window_access: 'INSERT INTO ad_window_access (ad_window_id, ad_role_id, ad_client_id, ad_org_id, isactive, isreadwrite, created, createdby, updated, updatedby, ad_window_access_uu) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    ad_process_access: 'INSERT INTO ad_process_access (ad_process_id, ad_role_id, ad_client_id, ad_org_id, isactive, isreadwrite, created, createdby, updated, updatedby, ad_process_access_uu) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    ad_form_access: 'INSERT INTO ad_form_access (ad_form_id, ad_role_id, ad_client_id, ad_org_id, isactive, isreadwrite, created, createdby, updated, updatedby, ad_form_access_uu) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    ad_workflow_access: 'INSERT INTO ad_workflow_access (ad_workflow_id, ad_role_id, ad_client_id, ad_org_id, isactive, isreadwrite, created, createdby, updated, updatedby, ad_workflow_access_uu) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    ad_document_action_access: 'INSERT INTO ad_document_action_access (c_doctype_id, ad_ref_list_id, ad_role_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_document_action_access_uu) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    ad_infowindow_access: 'INSERT INTO ad_infowindow_access (ad_infowindow_id, ad_role_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_infowindow_access_uu) VALUES (?,?,?,?,?,?,?,?,?,?)'
  };
  var KINDS = Object.keys(INSERT);
  INSERT.ad_user_roles = 'INSERT INTO ad_user_roles (ad_user_id, ad_role_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_user_roles_uu) VALUES (?,?,?,?,?,?,?,?,?,?)';   // SuperUser's row of a new role
  function rows(db, sql, p) { var st = db.prepare(sql), out = []; try { if (p && p.length) st.bind(p); while (st.step()) { var o = st.getAsObject(), l = {}; for (var k in o) l[k.toLowerCase()] = o[k]; out.push(l); } } finally { st.free(); } return out; }
  function uuid() { var c = global.crypto; return c && c.randomUUID ? c.randomUUID() : null; }
  // the statement's values, in its column order; Created / By are the role's own (legacy writes these rows in the role's creation)
  function values(table, f, role) {
    var cols = INSERT[table].slice(INSERT[table].indexOf('(') + 1, INSERT[table].indexOf(')')).split(', ');
    var v = Object.assign({ created: role.created, createdby: role.createdby, updated: role.updated, updatedby: role.updatedby }, f);
    return cols.map(function (c) { return v[c] == null ? null : v[c]; });
  }
  // grant(read, write, role, reset): the port against a host. read = sql.js db with the dictionary, write = db the rows go to. reset=true is MRole.afterSave's call for a new role (the generators). -> { <table>: added }
  function grant(read, write, role, reset) { var added = {}; master().updateAccessRecords(hostTrx(read, write, role, added), role, !!reset); return added; }
  // hostTrx: what the port needs of a Trx, its inserts counted in `added` and written with the role's own Created / By
  function hostTrx(read, write, role, added, org) {
    return { env: { uuid: uuid() ? uuid : null, org: org }, q: function (sql, p) { return rows(read, sql, p); }, find: function () { return []; }, del: function () {}, say: function () {},
      insert: function (t, f) { write.run(INSERT[t], values(t, f, role)); added[t] = (added[t] || 0) + 1; } };
  }
  // rolesCreated(db, clientId, orgId): MRole.afterSave (MRole.java:480-505) for every role of a client that genesis just made (MSetup.java:255-303 saves Admin and User through the model).
  //   db = the sql.js Database the rows were merged into; orgId = the new org, the context's org at that moment in MSetup. -> { roles, rows, added }
  function rolesCreated(db, clientId, orgId) {
    var out = { roles: 0, rows: 0, added: {} };
    db.run('SAVEPOINT roles_created');
    try {
      rows(db, 'SELECT * FROM ad_role WHERE ad_client_id=? ORDER BY ad_role_id', [clientId]).forEach(function (r) { master().roleAfterNew(hostTrx(db, db, r, out.added, orgId), r); out.roles++; });
      db.run('RELEASE roles_created');
    } catch (e) { db.run('ROLLBACK TO roles_created'); db.run('RELEASE roles_created'); throw e; }
    Object.keys(out.added).forEach(function (t) { out.rows += out.added[t]; });
    log('§GENESIS-ROLES client=' + clientId + ' roles=' + out.roles + ' ' + Object.keys(out.added).map(function (t) { return t.replace(/^ad_|_access$/g, '') + '=+' + out.added[t]; }).join(' ') + ' (MRole.afterSave)');
    return out;
  }
  function has(db, table) { return db.exec('PRAGMA table_info(' + table + ')').length > 0; }
  var GIVEN = {   // one literal statement per kind a role can have been given (window rows do not count, see the head); a plugin's staged rows carry ':role:' in their key
    ad_process_access: "SELECT 1 AS x FROM ad_process_access WHERE ad_role_id=? AND coalesce(ad_process_access_uu,'') NOT LIKE '%:role:%' LIMIT 1",
    ad_form_access: "SELECT 1 AS x FROM ad_form_access WHERE ad_role_id=? AND coalesce(ad_form_access_uu,'') NOT LIKE '%:role:%' LIMIT 1",
    ad_workflow_access: "SELECT 1 AS x FROM ad_workflow_access WHERE ad_role_id=? AND coalesce(ad_workflow_access_uu,'') NOT LIKE '%:role:%' LIMIT 1",
    ad_document_action_access: "SELECT 1 AS x FROM ad_document_action_access WHERE ad_role_id=? AND coalesce(ad_document_action_access_uu,'') NOT LIKE '%:role:%' LIMIT 1",
    ad_infowindow_access: "SELECT 1 AS x FROM ad_infowindow_access WHERE ad_role_id=? AND coalesce(ad_infowindow_access_uu,'') NOT LIKE '%:role:%' LIMIT 1"
  };
  function given(db, roleId) {
    return Object.keys(GIVEN).some(function (t) { return has(db, t) && rows(db, GIVEN[t], [roleId]).length > 0; });
  }
  // ensure(db, opts) - a sql.js Database. opts (witness falsifiers only): skip = no heal; all = also the roles already given access. Returns { roles, healed, added, ms }.
  function ensure(db, opts) {
    var t0 = Date.now(), out = { roles: 0, healed: 0, added: {}, ms: 0 };
    if (!has(db, 'ad_role') || !has(db, 'ad_process_access') || !has(db, 'ad_window')) { log('§ROLE-ACCESS-HEAL skipped (no ad_role / ad_process_access / ad_window on this host)'); return out; }
    var list = rows(db, "SELECT * FROM ad_role WHERE ismanual='N' AND isactive='Y' ORDER BY ad_client_id, name");
    out.roles = list.length;
    var todo = (opts && opts.skip) ? [] : list.filter(function (r) { return (opts && opts.all) || !given(db, r.ad_role_id); });
    db.run('SAVEPOINT role_access');
    try {
      todo.forEach(function (r) { var a = grant(db, db, r, false), n = 0; Object.keys(a).forEach(function (t) { out.added[t] = (out.added[t] || 0) + a[t]; n += a[t]; }); if (n) out.healed++; });
      db.run('RELEASE role_access');
    } catch (e) { db.run('ROLLBACK TO role_access'); db.run('RELEASE role_access'); throw e; }
    out.ms = Date.now() - t0;
    log('§ROLE-ACCESS-HEAL roles=' + out.roles + ' healed=' + out.healed + ' ' + KINDS.map(function (t) { return t.replace(/^ad_|_access$/g, '') + '=+' + (out.added[t] || 0); }).join(' ') + ' ms=' + out.ms + ' (MRole.updateAccessRecords(false), active non-manual roles never given access)');
    return out;
  }
  var API = { ensure: ensure, grant: grant, rolesCreated: rolesCreated };
  if (NODE) module.exports = API;
  global.AdRoleAccessOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
