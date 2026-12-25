// idmp_session.js — iDempiere login / Role·Client·Org session fold (renderer #1).
// Implementing docs/IDEMPIERE_RENDERER_SPEC.md §3b + §3b.1 — Witness: §IDEMPIERE-LOGIN.
// Pure folds over ad_seed.db (AD_User, AD_User_Roles, AD_Role, AD_Client, AD_Role_OrgAccess,
// AD_Org, AD_Window_Access). No DOM, no writes — the SAME calls the headless witness makes.
// HONEST: no server → identity/context SELECTION, not password auth (docs §3b honest framing).
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
(function () {
  'use strict';

  // db.exec → array of {column,value} row objects (mirrors ad_data.readRecords shape).
  function rows(db, sql, params) {
    var r = db.exec(sql, params || []);
    if (!r.length) return [];
    var cols = r[0].columns;
    return r[0].values.map(function (v) {
      var o = {}; for (var i = 0; i < cols.length; i++) o[cols[i]] = v[i]; return o;
    });
  }
  function num(v) { return v == null ? null : Number(v); }

  // ── W-ACCESS-HARDEN (ERP_PROJECT_REVIEW.md §2.1) ────────────────────────────────────────────
  // better-sqlite3-shaped adapter over the live sql.js db, same shim shape idempiere.html's own
  // _b3w() and erp/doc_cycle_validator.js's mkAdapter() already use elsewhere in this codebase —
  // AdAccess.buildRole() is written once, node-shaped (db.prepare(sql).get/.all), and this is the
  // browser-side loader that feeds it real rows instead of porting/duplicating its logic.
  function toB3(db) {
    function lc(o) { if (!o) return o; var r = {}; for (var k in o) r[k.toLowerCase()] = o[k]; return r; }
    return { prepare: function (sql) { return {
      get: function (p) {
        var st = db.prepare(sql); try { if (p !== undefined) st.bind([p]); return st.step() ? lc(st.getAsObject()) : undefined; } finally { st.free(); }
      },
      all: function (p) {
        var st = db.prepare(sql), out = []; try { if (p !== undefined) st.bind([p]); while (st.step()) out.push(lc(st.getAsObject())); return out; } finally { st.free(); }
      }
    }; } };
  }
  // roleContextFor(db, roleId) → a real AdAccess.RoleContext (IsReadWrite/canView/org-client scope),
  // or null with a §-logged reason if AdAccess isn't loaded or the role row is missing — NEVER a
  // silent fallback to a weaker gate (that is exactly the bug this fix closes).
  function roleContextFor(db, roleId) {
    if (!(typeof window !== 'undefined' && window.AdAccess)) {
      console.log('§IDMP-SESSION §ACCESS_GATE_MISSING AdAccess not loaded — access decisions cannot be computed');
      return null;
    }
    try { return window.AdAccess.buildRole(toB3(db), roleId); }
    catch (e) { console.log('§IDMP-SESSION §ACCESS_GATE_ERR role=' + roleId + ' ' + e.message); return null; }
  }

  // ── Step 1: the login user list (all 8 AD_User rows; hasRoles flags seed reality) ──
  // Only users with an AD_User_Roles row can proceed (faithful to iDempiere). Role-less
  // users are returned too so the UI can NAME them disabled, not silently drop them.
  function listUsers(db) {
    var us = rows(db,
      'SELECT u.AD_User_ID AS id, u.Name AS name, u.AD_Client_ID AS clientId, ' +
      '  (SELECT COUNT(*) FROM AD_User_Roles ur WHERE ur.AD_User_ID = u.AD_User_ID) AS nRoles ' +
      'FROM AD_User u WHERE u.IsActive = \'Y\' ORDER BY u.AD_User_ID');
    var out = us.map(function (u) {
      return { id: num(u.id), name: (u.name || '').trim(), clientId: num(u.clientId), hasRoles: num(u.nRoles) > 0 };
    });
    var withRoles = out.filter(function (u) { return u.hasRoles; }).length;
    console.log('§IDMP-SESSION listUsers users=' + out.length + ' withRoles=' + withRoles + ' source=ad_user/ad_user_roles');
    return out;
  }

  // ── Step 0: installed TENANTS (the client switcher, NEW_CLIENT_MGMT.md P3) ──
  // A login-able tenant = an AD_Client that has ≥1 active AD_Role granted (AD_User_Roles) to ≥1 active AD_User.
  // This is exactly "which clients can someone enter" — the set a multi-tenant picker chooses among. NON-INVENT:
  // folded from the same AD tables the user/role steps use; a client with no role+user grant never appears.
  function listClients(db) {
    var cs = rows(db,
      'SELECT cl.AD_Client_ID AS id, cl.Name AS name, COUNT(DISTINCT ur.AD_User_ID) AS users ' +
      'FROM AD_Client cl ' +
      'JOIN AD_Role r ON r.AD_Client_ID = cl.AD_Client_ID AND r.IsActive = \'Y\' ' +
      'JOIN AD_User_Roles ur ON ur.AD_Role_ID = r.AD_Role_ID ' +
      'JOIN AD_User u ON u.AD_User_ID = ur.AD_User_ID AND u.IsActive = \'Y\' ' +
      'WHERE cl.IsActive = \'Y\' ' +
      'GROUP BY cl.AD_Client_ID, cl.Name ORDER BY cl.AD_Client_ID');
    var out = cs.map(function (c) { return { id: num(c.id), name: (c.name || '').trim(), users: num(c.users) }; });
    console.log('§IDMP-SESSION listClients tenants=' + out.length + ' [' + out.map(function (c) { return c.name + '(' + c.id + '):' + c.users; }).join(',') + '] source=ad_client/ad_role/ad_user_roles');
    return out;
  }

  // ── tenant teardown (NEW_CLIENT_MGMT.md — the reverse of installShard) ──────────────────────────
  // A tenant's rows are tagged AD_Client_ID across every table that carries that column (exactly the
  // surface installShard merges INTO). These three introspect that surface so count + delete stay
  // symmetric to install and need no hardcoded table list. NON-INVENT: we read what's there, delete by id.
  var FRAME_TABLES = { ad_client: 1, ad_org: 1, ad_role: 1, ad_user: 1, ad_user_roles: 1,
    ad_role_orgaccess: 1, ad_window_access: 1, ad_process_access: 1, ad_form_access: 1 };
  function clientTables(db) {
    var ts = rows(db, "SELECT name FROM sqlite_master WHERE type='table'");
    var out = [];
    ts.forEach(function (t) {
      var n = t.name; if (!n) return;
      try {
        var pi = db.exec('PRAGMA table_info("' + n + '")'); if (!pi.length) return;
        if (pi[0].values.some(function (c) { return String(c[1]).toLowerCase() === 'ad_client_id'; })) out.push(n);
      } catch (e) {}
    });
    return out;
  }
  // business-record count for a tenant (excludes the login FRAME — what the user thinks of as "their data").
  // Returns { total, byTable:[{table,n}] } so the delete-warning can say "N records · Open to see".
  function countClientRecords(db, clientId) {
    var id = Number(clientId), total = 0, byTable = [];
    clientTables(db).forEach(function (t) {
      if (FRAME_TABLES[t.toLowerCase()]) return;
      try {
        var r = db.exec('SELECT COUNT(*) FROM "' + t + '" WHERE AD_Client_ID=' + id);
        var n = r.length ? Number(r[0].values[0][0]) : 0;
        if (n > 0) { total += n; byTable.push({ table: t, n: n }); }
      } catch (e) {}
    });
    byTable.sort(function (a, b) { return b.n - a.n; });
    console.log('§IDMP-SESSION countClientRecords client=' + id + ' records=' + total + ' tables=' + byTable.length
      + ' top=[' + byTable.slice(0, 4).map(function (x) { return x.table + ':' + x.n; }).join(',') + ']');
    return { total: total, byTable: byTable };
  }
  // remove a tenant entirely: DELETE its rows from EVERY AD_Client_ID-bearing table (frame included, so it
  // leaves the switcher). System(0) + GardenWorld(11) are PROTECTED — framework/seed, never deletable.
  function deleteClient(db, clientId) {
    var id = Number(clientId);
    if (id === 0 || id === 11) { console.log('§IDMP-SESSION deleteClient REFUSED client=' + id + ' (protected framework/seed)'); return { ok: false, protected: true, deleted: 0, tables: 0 }; }
    var deleted = 0, tCount = 0;
    clientTables(db).forEach(function (t) {
      try {
        var b = db.exec('SELECT COUNT(*) FROM "' + t + '" WHERE AD_Client_ID=' + id);
        var n = b.length ? Number(b[0].values[0][0]) : 0;
        if (n > 0) { db.run('DELETE FROM "' + t + '" WHERE AD_Client_ID=' + id); deleted += n; tCount++; }
      } catch (e) {}
    });
    console.log('§IDMP-SESSION deleteClient client=' + id + ' deleted=' + deleted + ' tables=' + tCount);
    return { ok: true, deleted: deleted, tables: tCount };
  }

  // ── users who can log into a given tenant (have an active role IN that client). Filters Step 1. ──
  function usersForClient(db, clientId) {
    var us = rows(db,
      'SELECT DISTINCT u.AD_User_ID AS id, u.Name AS name FROM AD_User u ' +
      'JOIN AD_User_Roles ur ON ur.AD_User_ID = u.AD_User_ID ' +
      'JOIN AD_Role r ON r.AD_Role_ID = ur.AD_Role_ID AND r.IsActive = \'Y\' ' +
      'WHERE u.IsActive = \'Y\' AND r.AD_Client_ID = ? ORDER BY u.AD_User_ID', [clientId]);
    var out = us.map(function (u) { return { id: num(u.id), name: (u.name || '').trim(), clientId: num(clientId), hasRoles: true }; });
    console.log('§IDMP-SESSION usersForClient client=' + clientId + ' users=' + out.length + ' source=ad_user_roles/ad_role');
    return out;
  }

  // ── Step 2: roles for a user (the Role dropdown) ──
  function rolesForUser(db, userId) {
    var rs = rows(db,
      'SELECT r.AD_Role_ID AS id, r.Name AS name, r.AD_Client_ID AS clientId ' +
      'FROM AD_User_Roles ur JOIN AD_Role r ON ur.AD_Role_ID = r.AD_Role_ID ' +
      'WHERE ur.AD_User_ID = ? AND r.IsActive = \'Y\' ORDER BY r.Name', [userId]);
    var out = rs.map(function (r) { return { id: num(r.id), name: (r.name || '').trim(), clientId: num(r.clientId) }; });
    console.log('§IDMP-SESSION rolesForUser user=' + userId + ' roles=' + out.length + ' source=ad_user_roles/ad_role');
    return out;
  }

  // ── Step 3: the client a role fixes (AD_Role.AD_Client_ID → AD_Client) ──
  function clientFor(db, roleId) {
    var c = rows(db,
      'SELECT cl.AD_Client_ID AS id, cl.Name AS name FROM AD_Role r ' +
      'JOIN AD_Client cl ON r.AD_Client_ID = cl.AD_Client_ID WHERE r.AD_Role_ID = ?', [roleId]);
    var out = c.length ? { id: num(c[0].id), name: (c[0].name || '').trim() } : null;
    console.log('§IDMP-SESSION clientFor role=' + roleId + ' client=' + (out ? out.name + '(' + out.id + ')' : 'none') + ' source=ad_role/ad_client');
    return out;
  }

  // ── Step 4: orgs a role may access (AD_Role_OrgAccess LEFT JOIN AD_Org). ──
  // Org 0 = "*" (All accessible) is a real grant row in AD_Role_OrgAccess but has NO AD_Org row
  // (the iDempiere "*" convention, like client 0 = System) — so it is LEFT-joined and kept, named
  // "*" from convention, not invented. AD_Role_OrgAccess is the driver so org 0 is never dropped.
  function orgsForRole(db, roleId) {
    var os = rows(db,
      'SELECT oa.AD_Org_ID AS id, o.Name AS name FROM AD_Role_OrgAccess oa ' +
      'LEFT JOIN AD_Org o ON oa.AD_Org_ID = o.AD_Org_ID ' +
      'WHERE oa.AD_Role_ID = ? AND oa.IsActive = \'Y\' ORDER BY oa.AD_Org_ID', [roleId]);
    var out = os.map(function (o) {
      var id = num(o.id);
      return { id: id, name: id === 0 ? '* (All accessible)' : (o.name || '').trim() };
    });
    console.log('§IDMP-SESSION orgsForRole role=' + roleId + ' orgs=' + out.length + ' source=ad_role_orgaccess/ad_org');
    return out;
  }

  // ── the role page's lists (RolePanel.java) ──
  // Login.getOrgs :208-285: the active organisations of the role's client and System the role reaches (all, its own list, or the user's list), summary ones left out, by name
  function loginOrgs(db, roleId, userId) {
    var os = rows(db, "SELECT o.AD_Org_ID AS id, o.Name AS name FROM AD_Org o JOIN AD_Role r ON r.AD_Role_ID=? WHERE o.IsActive='Y' AND COALESCE(o.IsSummary,'N')<>'Y' AND o.AD_Client_ID IN (0,r.AD_Client_ID) AND (r.IsAccessAllOrgs='Y' " +
      "OR (COALESCE(r.IsUseUserOrgAccess,'N')='N' AND o.AD_Org_ID IN (SELECT AD_Org_ID FROM AD_Role_OrgAccess WHERE AD_Role_ID=r.AD_Role_ID AND IsActive='Y'))" + (hasTable(db, 'ad_user_orgaccess') ? " OR (r.IsUseUserOrgAccess='Y' AND o.AD_Org_ID IN (SELECT AD_Org_ID FROM AD_User_OrgAccess WHERE AD_User_ID=" + Number(userId) + " AND IsActive='Y'))" : '') + ')', [roleId]);
    var out = os.map(function (o) { return { id: num(o.id), name: num(o.id) === 0 ? '*' : (o.name || '').trim() }; });
    if (!out.some(function (o) { return o.id === 0; }) && orgsForRole(db, roleId).some(function (o) { return o.id === 0; })) out.push({ id: 0, name: '*' });   // the seed may lack the '*' organisation's row
    return out.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
  }
  // Login.getWarehouses :375-427: the organisation's own active warehouses, not the in-transit ones, by name
  function warehousesForOrg(db, orgId) {
    if (!hasTable(db, 'm_warehouse')) return [];
    return rows(db, "SELECT M_Warehouse_ID AS id, Name AS name FROM M_Warehouse WHERE AD_Org_ID=? AND IsActive='Y' AND COALESCE(IsInTransit,'N')='N' ORDER BY Name", [Number(orgId)]).map(function (w) { return { id: num(w.id), name: w.name }; });
  }
  // MRole.loadOrgAccess: the role's organisation rows as Role Info prints them
  function roleOrgAccess(db, roleId) {
    return rows(db, "SELECT oa.AD_Client_ID AS client, oa.AD_Org_ID AS id, o.Name AS name, oa.IsReadOnly AS ro FROM AD_Role_OrgAccess oa LEFT JOIN AD_Org o ON o.AD_Org_ID=oa.AD_Org_ID WHERE oa.AD_Role_ID=? AND oa.IsActive='Y' ORDER BY oa.AD_Org_ID", [roleId])
      .map(function (o) { return { client: num(o.client), id: num(o.id), name: o.name, readOnly: o.ro === 'Y' }; });
  }
  function hasTable(db, t) { return rows(db, "SELECT 1 AS x FROM sqlite_master WHERE type IN ('table','view') AND lower(name)=?", [t]).length > 0; }

  // ── role-scope: the set of AD_Window_IDs the role may open (AD_Window_Access) ──
  // W-ACCESS-HARDEN: delegates to AdAccess.RoleContext.gateWindow (MRole.getWindowAccess-faithful:
  // IsReadWrite carried, no-row = not visible) instead of a presence-only local query. Return shape
  // is UNCHANGED for callers (a map keyed by id, truthy = visible — scopeMenu/idempiere.html only
  // ever test truthiness) — the value is now {rw:bool} instead of a bare 1, still truthy either way.
  function accessibleWindows(db, roleId) {
    var ctx = roleContextFor(db, roleId), set = {};
    if (ctx) {
      ctx.win.forEach(function (rw, id) { set[id] = { rw: !!rw }; });
      console.log('§IDMP-SESSION accessibleWindows role=' + roleId + ' windows=' + Object.keys(set).length +
        ' rw=' + Object.keys(set).filter(function (k) { return set[k].rw; }).length + ' source=AdAccess/ad_window_access');
      return set;
    }
    // Fallback ONLY when AdAccess failed to load/build — presence-only, matches pre-fix behaviour,
    // logged loudly above so this is never a silent downgrade.
    var ws = rows(db, 'SELECT DISTINCT AD_Window_ID AS id FROM AD_Window_Access WHERE AD_Role_ID = ? AND IsActive = \'Y\'', [roleId]);
    ws.forEach(function (w) { if (w.id != null) set[Number(w.id)] = { rw: false }; });
    console.log('§IDMP-SESSION accessibleWindows role=' + roleId + ' windows=' + Object.keys(set).length + ' source=FALLBACK(no-AdAccess)');
    return set;
  }

  // ── role-scope: the AD_Process_IDs / AD_Form_IDs the role may run (§3b.1 P/R/F residual) ──
  // Same W-ACCESS-HARDEN delegation as accessibleWindows.
  function accessibleProcesses(db, roleId) {
    var ctx = roleContextFor(db, roleId), set = {};
    if (ctx) {
      ctx.proc.forEach(function (rw, id) { set[id] = { rw: !!rw }; });
      console.log('§IDMP-SESSION accessibleProcesses role=' + roleId + ' processes=' + Object.keys(set).length + ' source=AdAccess/ad_process_access');
      return set;
    }
    var ps = rows(db, 'SELECT DISTINCT AD_Process_ID AS id FROM AD_Process_Access WHERE AD_Role_ID = ? AND IsActive = \'Y\'', [roleId]);
    ps.forEach(function (p) { if (p.id != null) set[Number(p.id)] = { rw: false }; });
    console.log('§IDMP-SESSION accessibleProcesses role=' + roleId + ' processes=' + Object.keys(set).length + ' source=FALLBACK(no-AdAccess)');
    return set;
  }
  function accessibleForms(db, roleId) {
    var ctx = roleContextFor(db, roleId), set = {};
    if (ctx) {
      ctx.form.forEach(function (rw, id) { set[id] = { rw: !!rw }; });
      console.log('§IDMP-SESSION accessibleForms role=' + roleId + ' forms=' + Object.keys(set).length + ' source=AdAccess/ad_form_access');
      return set;
    }
    var fs = rows(db, 'SELECT DISTINCT AD_Form_ID AS id FROM AD_Form_Access WHERE AD_Role_ID = ? AND IsActive = \'Y\'', [roleId]);
    fs.forEach(function (f) { if (f.id != null) set[Number(f.id)] = { rw: false }; });
    console.log('§IDMP-SESSION accessibleForms role=' + roleId + ' forms=' + Object.keys(set).length + ' source=FALLBACK(no-AdAccess)');
    return set;
  }

  // ── §19.14: the workflows / info windows / tasks the role may open (MRole.getWorkflowAccess / getInfoAccess / getTaskAccess; tasks §19.16 C1) ──
  // {workflow, info, task}: each a map keyed by id, or null when the DB has no such access table (that kind is then not judged).
  function accessibleLeaves(db, roleId) {
    var ctx = roleContextFor(db, roleId), out = { workflow: null, info: null, task: null };
    if (!ctx) { console.log('§IDMP-SESSION accessibleLeaves role=' + roleId + ' source=NONE(no-AdAccess) workflow/info/task not judged'); return out; }
    ['workflow', 'info', 'task'].forEach(function (k) { if (ctx[k]) { var set = {}; ctx[k].forEach(function (rw, id) { set[id] = { rw: !!rw }; }); out[k] = set; } });
    console.log('§IDMP-SESSION accessibleLeaves role=' + roleId + ' workflows=' + (out.workflow ? Object.keys(out.workflow).length : 'n/a') + ' infos=' + (out.info ? Object.keys(out.info).length : 'n/a') + ' tasks=' + (out.task ? Object.keys(out.task).length : 'n/a') + ' source=AdAccess');
    return out;
  }

  // ── record-level gate (MRole.canView + org/client scope) — exposed for callers that read/write
  // an actual record, not just a menu entry. NOT wired into every CRUD call site in this pass (that
  // is a whole-app integration, out of scope for the 4 Role/Window/Process/Form access rows this
  // fix closes) — named here so it exists as real, callable, witnessed infrastructure rather than
  // a promise. tableAccessLevel = ad_table.accesslevel string ('1'..'7'); record = {AD_Org_ID,AD_Client_ID}.
  function gateRecordFor(db, roleId, tableAccessLevel, record) {
    var ctx = roleContextFor(db, roleId);
    if (!ctx) return { allowed: false, reason: 'access-gate-unavailable' };
    return ctx.gateRecord(tableAccessLevel, record);
  }

  // ── prune the AD_Menu tree to the role's accessible windows/processes/forms/workflows/info windows ──
  // Hide action='W' leaves whose windowId ∉ winSet; with procSet/formSet given (§AD-MENU-PRF-LIVE),
  // also hide 'P'/'R' leaves whose processId ∉ procSet and 'X' leaves whose formId ∉ formSet; with leafSets
  // given (VOCAB_MESSAGE_CATALOG §19.14, MTree.java:663-670), 'F' leaves whose workflowId ∉ leafSets.workflow
  // 'I' leaves whose infoWindowId ∉ leafSets.info and 'T' leaves whose taskId ∉ leafSets.task (§19.16 C1: AD_Task_Access arrives
  // with the ad_ctxhelp_overlay.js boot overlay); then drop summary folders left empty. A kind whose set is null is not judged.
  // Returns a new pruned tree (input is not mutated) plus visible/total counts per gated kind.
  function scopeMenu(roots, winSet, procSet, formSet, leafSets) {
    var total = {}, visible = {}, ls = leafSets || {}, leafGate = { F: ['workflowId', ls.workflow], I: ['infoWindowId', ls.info], T: ['taskId', ls.task] }, totalL = { F: {}, I: {}, T: {} }, visibleL = { F: {}, I: {}, T: {} };
    var totalP = {}, visibleP = {}, totalF = {}, visibleF = {};
    function prune(node) {
      var isFolder = node.isSummary || (node.children && node.children.length);
      if (isFolder) {
        var kids = (node.children || []).map(prune).filter(Boolean);
        if (!kids.length) return null;                       // empty folder → drop
        var copy = {}; for (var k in node) copy[k] = node[k];
        copy.children = kids; return copy;
      }
      if (node.action === 'W' && node.windowId != null) {
        var wid = Number(node.windowId); total[wid] = 1;
        if (!winSet[wid]) return null;                       // window the role can't open → drop
        visible[wid] = 1;
      }
      if (procSet && (node.action === 'P' || node.action === 'R') && node.processId != null) {
        var pid = Number(node.processId); totalP[pid] = 1;
        if (!procSet[pid]) return null;                      // process/report the role can't run → drop
        visibleP[pid] = 1;
      }
      if (formSet && node.action === 'X' && node.formId != null) {
        var fid = Number(node.formId); totalF[fid] = 1;
        if (!formSet[fid]) return null;                      // form the role can't open → drop
        visibleF[fid] = 1;
      }
      var lg = leafGate[node.action];
      if (lg && lg[1] && node[lg[0]] != null) {
        var lid = Number(node[lg[0]]); totalL[node.action][lid] = 1;
        if (!lg[1][lid]) return null;                        // workflow / info window / task the role can't open → drop
        visibleL[node.action][lid] = 1;
      }
      return node;
    }
    var tree = (roots || []).map(prune).filter(Boolean);
    var out = { tree: tree, visible: Object.keys(visible).length, total: Object.keys(total).length,
                visibleProcs: Object.keys(visibleP).length, totalProcs: Object.keys(totalP).length,
                visibleForms: Object.keys(visibleF).length, totalForms: Object.keys(totalF).length,
                visibleWorkflows: Object.keys(visibleL.F).length, totalWorkflows: Object.keys(totalL.F).length,
                visibleInfos: Object.keys(visibleL.I).length, totalInfos: Object.keys(totalL.I).length,
                visibleTasks: Object.keys(visibleL.T).length, totalTasks: Object.keys(totalL.T).length };
    console.log('§IDMP-SESSION scopeMenu visibleWindows=' + out.visible + '/' + out.total +
      (procSet ? ' visibleProcs=' + out.visibleProcs + '/' + out.totalProcs : '') +
      (formSet ? ' visibleForms=' + out.visibleForms + '/' + out.totalForms : '') +
      (ls.workflow ? ' visibleWorkflows=' + out.visibleWorkflows + '/' + out.totalWorkflows : '') +
      (ls.info ? ' visibleInfos=' + out.visibleInfos + '/' + out.totalInfos : '') +
      (ls.task ? ' visibleTasks=' + out.visibleTasks + '/' + out.totalTasks : '') +
      ' roots=' + tree.length);
    return out;
  }

  // ── compose the full login context (used by the page + the witness) ──
  // Picks the user's first role unless roleId given; client is fixed by the role; org defaults
  // to the first accessible (often 0=All). Returns the session object + the scoped menu counts.
  function buildContext(db, userId, opts) {
    opts = opts || {};
    var roles = rolesForUser(db, userId);
    if (!roles.length) { console.log('§IDMP-SESSION buildContext user=' + userId + ' NO-ROLES (cannot log in)'); return null; }
    var role = roles.filter(function (r) { return r.id === opts.roleId; })[0] || roles[0];
    var client = clientFor(db, role.id);
    var orgs = orgsForRole(db, role.id);
    var org = orgs.filter(function (o) { return o.id === opts.orgId; })[0] || (opts.orgId != null ? loginOrgs(db, role.id, userId).filter(function (o) { return o.id === opts.orgId; })[0] : null) || orgs[0] || null;
    var warehouse = org ? warehousesForOrg(db, org.id).filter(function (w) { return opts.warehouseId == null || w.id === opts.warehouseId; })[0] || null : null;   // none picked (a sign-in by address) = the first of the organisation, as the page would show
    var users = listUsers(db);
    var user = users.filter(function (u) { return u.id === Number(userId); })[0] || { id: Number(userId), name: '#' + userId };
    var winSet = accessibleWindows(db, role.id);
    var procSet = accessibleProcesses(db, role.id);            // §AD-MENU-PRF-LIVE
    var formSet = accessibleForms(db, role.id);
    var leafSets = accessibleLeaves(db, role.id);              // §19.14 F / I menu leaves, §19.16 C1 T
    // ROLE GATE for accounting (iDempiere MRole.isShowAcct): a role WITHOUT IsShowAcct sees NO accounting —
    // no Posted column/button, no acct tabs. Read it onto the role so the host can gate the Posted affordance.
    // Defensive: some col-intersect tenant shards may lack the column → default N (hide), never throw.
    try {
      var acctR = rows(db, 'SELECT IsShowAcct AS v FROM AD_Role WHERE AD_Role_ID = ?', [role.id]);
      role.isShowAcct = acctR.length ? (String(acctR[0].v).toUpperCase() === 'Y') : false;
    } catch (e) { role.isShowAcct = false; }
    console.log('§IDMP-SESSION acctGate role=' + role.id + ' isShowAcct=' + role.isShowAcct + ' source=ad_role.isshowacct');
    return {
      user: user, role: role, client: client, org: org, warehouse: warehouse,
      roles: roles, orgs: orgs, winSet: winSet, procSet: procSet, formSet: formSet, leafSets: leafSets
    };
  }

  var IdmpSession = {
    listUsers: listUsers,
    listClients: listClients,
    clientTables: clientTables,
    countClientRecords: countClientRecords,
    deleteClient: deleteClient,
    usersForClient: usersForClient,
    rolesForUser: rolesForUser,
    clientFor: clientFor,
    orgsForRole: orgsForRole, loginOrgs: loginOrgs, warehousesForOrg: warehousesForOrg, roleOrgAccess: roleOrgAccess,
    accessibleWindows: accessibleWindows,
    accessibleProcesses: accessibleProcesses,
    accessibleForms: accessibleForms,
    accessibleLeaves: accessibleLeaves,
    scopeMenu: scopeMenu,
    buildContext: buildContext,
    roleContextFor: roleContextFor,   // W-ACCESS-HARDEN: the real AdAccess.RoleContext, for callers that need canView/orgs/clients directly
    gateRecordFor: gateRecordFor      // W-ACCESS-HARDEN: record-level MRole.canView + org/client scope
  };

  if (typeof window !== 'undefined') window.IdmpSession = IdmpSession;
  if (typeof module !== 'undefined' && module.exports) module.exports = IdmpSession;

  console.log('§IDMP-SESSION_LOADED v3');
})();
