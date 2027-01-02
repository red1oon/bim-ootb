// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// boot_overlays.js: the ONE ordered list of what is laid over the seed database at a start, for EVERY start-up path: the page (idempiere.html), the headless kernel (ws_kernel.js, which the web service,
//   the bridge and the witnesses start) and the command line (common/door/erp_cli.js). bim-compiler prompts/SQLiteIDEMPIERE.md §G16 - Witness: W-BOOT-ONE-LIST. READ THE LOG: §BOOT_OVERLAYS.
//   Legacy has one database for all its clients; two start-up paths with two lists gave two schemas. A new overlay is one line HERE and nowhere else.
//   PATCHES = the hashed patch files (they are the Team base: patches/ad_seed.db.sql + patches/mfg.sql); LIST = the device-local overlays, outside that hash (a patch line would make every existing
//   team 'base-mismatch', TEAM_REPLICATION_PLUGIN_STUDY §10.8). Every overlay is idempotent and logs its own § line; one that fails is named and never blocks the boot.
(function (global) {
  'use strict';
  var NODE = typeof module !== 'undefined' && !!module.exports;
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  var PATCHES = ['ad_seed.db.sql', 'mfg.sql'];
  // file = the module, of() = its API on this host, page = the reason it runs in a page only
  var LIST = [
    { file: 'ad_bim_link_overlay.js', of: function () { return NODE ? require('./ad_bim_link_overlay.js') : global.AdBimLinkOverlay; } },     // the Project window's BIM Model link field; before the pushed projects are copied (W-BIM-LINK-KERNEL)
    { file: 'bim_orders_overlay.js', page: 'it copies the projects the viewer pushed into this browser\'s own file store (OPFS); a headless start has no such store',
      of: function () { return global.BimOrdersOverlay; }, run: function (o, db, ctx) { return o.apply(ctx.SQL, db); } },                   // BIM -> Project round trip (W-BIM-OVERLAY)
    { file: 'system_tenant.js', of: function () { return NODE ? require('./system_tenant.js') : global.SystemTenant; } },         // the System tenant can log in (W-GENESIS-SYSADMIN)
    { file: 'ad_rule.js', of: function () { return NODE ? require('./ad_rule.js') : global.AdRule; } },                                       // AD_Rule + AD_Table_ScriptValidator tables (W-BUS-ROW)
    { file: 'ad_import_tables.js', of: function () { return NODE ? require('./ad_import_tables.js') : global.AdImportTables; } },             // the I_* and recurring tables (W-IMPORT-ORDER)
    { file: 'ad_index_overlay.js', of: function () { return NODE ? require('./ad_index_overlay.js') : global.AdIndexOverlay; } },             // legacy's official indexes (HS3)
    { file: 'ad_site_task_overlay.js', of: function () { return NODE ? require('./ad_site_task_overlay.js') : global.AdSiteTaskOverlay; } },   // Request Type Site Task (W-SITE-TASK-ENSURE)
    { file: 'ad_mfg_routing_overlay.js', of: function () { return NODE ? require('./ad_mfg_routing_overlay.js') : global.AdMfgRoutingOverlay; } }, // GardenWorld's routings (W-MFG-ROUTING-ENSURE)
    { file: 'ad_shell_overlay.js', of: function () { return NODE ? require('./ad_shell_overlay.js') : global.AdShellOverlay; } },             // AD_FieldGroup, the System favourites (§LF-SHELL)
    { file: 'ad_search_overlay.js', of: function () { return NODE ? require('./ad_search_overlay.js') : global.AdSearchOverlay; } },          // AD_SearchDefinition (§LF-SHELL)
    { file: 'ad_message_overlay.js', of: function () { return NODE ? require('./ad_message_overlay.js') : global.AdMessageOverlay; } },       // the AD_Message rows the ported screens show (SQL_DOCTOR §D12.2)
    { file: 'ad_dashboard_overlay.js', of: function () { return NODE ? require('./ad_dashboard_overlay.js') : global.AdDashboardOverlay; } }, // the Donate gadget off (W-DONATE-OUT); after the patch that inserts it
    { file: 'ad_taxcat_overlay.js', of: function () { return NODE ? require('./ad_taxcat_overlay.js') : global.AdTaxCatOverlay; } },          // the mandatory tax category (W-TAXCAT-OVERLAY)
    { file: 'ad_fact_date_overlay.js', of: function () { return NODE ? require('./ad_fact_date_overlay.js') : global.AdFactDateOverlay; } },  // Fact_Acct dates from legacy (W-TB1 T8)
    { file: 'ad_seed_equal_overlay.js', of: function () { return NODE ? require('./ad_seed_equal_overlay.js') : global.AdSeedEqualOverlay; } }, // seed cells equal to legacy's dictionary (W-SEED-EQUAL)
    { file: 'ad_hba_seed_overlay.js', of: function () { return NODE ? require('./ad_hba_seed_overlay.js') : global.AdHbaSeedOverlay; } },     // the HBA demo rows belong to their plugin (W-HBA-SEED-PLUGIN)
    { file: 'ad_ctxhelp_overlay.js', of: function () { return NODE ? require('./ad_ctxhelp_overlay.js') : global.AdCtxHelpOverlay; } },       // legacy's context help tables (W-CTXHELP-OVERLAY)
    { file: 'ad_docvalue_overlay.js', of: function () { return NODE ? require('./ad_docvalue_overlay.js') : global.AdDocValueOverlay; } },    // document-value workflows (W-DOCVALUE-WF)
    { file: 'ad_tables_overlay.js', of: function () { return NODE ? require('./ad_tables_overlay.js') : global.AdTablesOverlay; } },          // the dictionary's other tables, EMPTY; after every overlay above, which keeps its own shape (W-AD-TABLES)
    { file: 'ad_printfont_overlay.js', of: function () { return NODE ? require('./ad_printfont_overlay.js') : global.AdPrintFontOverlay; } },    // the System's print fonts (W-LF-TOOLBARFEAT); after the overlay that makes the table
    { file: 'ad_lookup_overlay.js', of: function () { return NODE ? require('./ad_lookup_overlay.js') : global.AdLookupOverlay; } },          // rows and tables the displayed lookups point at; after the empty tables above (§LF-FORMFIELDS g)
    { file: 'ad_views_overlay.js', of: function () { return NODE ? require('./ad_views_overlay.js') : global.AdViewsOverlay; } },             // legacy's views; after the tables they read (W-VIEWS-OVERLAY)
    { file: 'ad_work_sheet_overlay.js', of: function () { return NODE ? require('./ad_work_sheet_overlay.js') : global.AdWorkSheetOverlay; }, arrival: true }, // the report Work Order Day Sheet: a view and its rows; after the tables they stand in (W-WORK-SHEET)
    { file: 'ad_role_access_overlay.js', of: function () { return NODE ? require('./ad_role_access_overlay.js') : global.AdRoleAccessOverlay; }, arrival: true }, // an arrived tenant's roles get legacy's access rows; after every overlay that adds a window, process, workflow (W-ROLE-ACCESS-TENANTS)
    { file: 'ad_tenant_company_overlay.js', of: function () { return NODE ? require('./ad_tenant_company_overlay.js') : global.AdTenantCompanyOverlay; }, run: function (o, db) { return o.ensure(db); }, arrival: true } // the masters of a tenant that came with partners and products only; last: its document-action rows would tell the line above that the roles were given access (W-TENANT-COMPANY)
  ];
  // run(db, ctx) -> Promise {ran, missing, errors}. ctx.page = this is a page (ctx.SQL = its sql.js); ctx.skip = {file:1}, a falsifier's or a caller's named omission.
  async function run(db, ctx) {
    ctx = ctx || {}; var r = { ran: 0, missing: [], errors: [], left: [] };
    for (var i = 0; i < LIST.length; i++) {
      var e = LIST[i], o = null;
      if ((e.page && !ctx.page) || (ctx.skip && ctx.skip[e.file])) { r.left.push(e.file); continue; }
      try { o = e.of(); if (!o) { r.missing.push(e.file); continue; } if (e.run) await e.run(o, db, ctx); else o.ensure(db); r.ran++; }
      catch (x) { r.errors.push(e.file); log('§BOOT_OVERLAY_ERR ' + e.file + ' ' + (x && x.message)); }
    }
    log('§BOOT_OVERLAYS host=' + (ctx.page ? 'page' : 'headless') + ' ran=' + r.ran + ' of ' + LIST.length + ' left_out=' + (r.left.join(',') || 'none') + ' missing=' + (r.missing.join(',') || 'none') + ' errors=' + (r.errors.join(',') || 'none'));
    return r;
  }
  // arrived(db): rows of a tenant were merged in after the start (the page's shard install) - the entries marked arrival run again on them, before the page persists.
  async function arrived(db) { for (var i = 0; i < LIST.length; i++) { var e = LIST[i]; if (!e.arrival) continue; try { var p = e.of().ensure(db); if (e.run) await p; } catch (x) { log('§BOOT_OVERLAY_ERR ' + e.file + ' ' + (x && x.message)); } } }
  var api = { PATCHES: PATCHES, LIST: LIST, run: run, arrived: arrived };
  if (NODE) module.exports = api; else global.BootOverlays = api;
})(typeof window !== 'undefined' ? window : globalThis);
