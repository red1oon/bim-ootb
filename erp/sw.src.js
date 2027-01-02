/**
 * ERP OOTB — AD-driven ERP from SQLite WASM. No server. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// erp/sw.js — Service Worker for the ERP app's own folder home (docs/ERP_FOLDER_HOME.md).
// Scope = /erp/ (registered by erp.html / idempiere.html). Distinct cache PREFIX from the
// BIM viewer SW so the two coexist on one origin — each purges ONLY its own prefix.
// Navigation (.html) = STALE-WHILE-REVALIDATE (instant cached first paint + background refresh — the
// init-bubble must be INSTANT, ERP_INIT_BUBBLE_INSTANT.md); network-first for non-precached .js (fresh on
// deploy); cache-first for precached assets/.wasm/images. Freshness on deploy is carried by the SW version
// bump (skipWaiting+clients.claim precache the new shell), so SWR strands a user at most one load post-deploy.
// v1100 (2026-11-17) §19.5 (bim-compiler VOCAB_MESSAGE_CATALOG.md): the How To box's "Did you mean" line — help_search.js?v=4, common/help/help_dym.js?v=1, common/door/assist_core.js?v=1, chrome.json help.dym
// v1101 (2026-11-17) §19.6 (bim-compiler VOCAB_MESSAGE_CATALOG.md): the How To box's `#<number>` and New — common/help/help_grammar.js?v=1, help_actions.js?v=1, chrome.json help.doc.*/help.reserved
// v1129 (2026-11-22) B4-HASH (bim-compiler CODE_ARCHITECTURE_DESIGN.md Part B, "B4-HASH BUILD SPEC"; bim-ootb #3397): every ?v= is now the first 8 hex of the file's SHA-256, written by scripts/bump.js; the numbers are gone, so every tagged file is fetched once.
const CACHE_VERSION = 'v0';   // J6-L3 (bim-ootb #4243): 'v0' in sw.src.js is the slot; sw.js is WRITTEN from sw.src.js by node scripts/gen_manifest.js --sw with 'v' + 8 hex of the SHA-256 of the files this worker serves. Edit sw.src.js, never sw.js. History to v1063: SW_VERSION_HISTORY.md
// v810 (2026-10-03) UI locales: a machine-catalogue entry gets the same fmt as a pack hit (de/ms login title lost its
//   'Kernel-ERP — ' prefix — found by fetching the live page, ERP_UI_LOCALES.md §L7).
// v809 (2026-10-03) UI locales (bim-compiler prompts/ERP_UI_LOCALES.md, W-ERP-I18N): erp_i18n.js + i18n/chrome.json +
//   i18n/index.json precached; the 8 per-locale packs (i18n/<lang>.json, 117–349 KB) are fetched only when chosen and
//   then served cache-first.
// v793 (2026-09-15) §Phase E (PLUGIN_SYSTEM_LANE.md): ad_modelval_bridge.js bridges the real
//   ad_modelvalidator AD table (3 rows: Libero MFG/Fixed Assets/Product Price) into the already-shipped
//   plugin host — adding an ad_modelvalidator row is now the AD-native way to add a validator, install
//   only (never auto-start — Q1; plugin_release.js's existing enable/disable click still approves).
//   ad_seed.db gains the ad_modelvalidator table (erp/tests/bake_modelvalidator_seed.js) — it was
//   entirely absent from the live-loaded seed before this (verified; ad_full.db, the offline oracle,
//   is the only place these 3 rows previously existed). ad_seed_v17 -> ad_seed_v18 IDB cache key bump
//   forces re-fetch of the updated seed for returning users (same convention as v768a).
// v792 (2026-09-04) §ADFORM-TRXMATERIAL: form #2 of 49 — AD_Form 103 "Material Transactions"
//   (org.compiere.apps.form.VTrxMaterial), the read face of the M_Transaction ledger erp_engine.stockMoves
//   writes. All six TrxMaterial.refresh() restrictions, and TrxMaterial.zoom()'s five-FK source precedence.
//   _matchRowsFor renamed _appendOnlyRowsFor — the body was never match-specific, and form #2 reads
//   M_Transaction through the same two sources (bundle + signed op log).
// v791 (2026-09-04) §CALLOUT-CAMPAIGN: E-1's ranked callout gap worked. Nine new dispatching atoms —
//   CalloutInOut.orderLine/.product/.qty, CalloutPayment.invoice/.order/.charge/.docType/.amounts, and
//   CalloutEngine.dateAcct — take live dispatch on the nine O2C/P2P document tables from 3 to 51 of 78
//   bindings. The 3 is not a typo: nothing ever called AdCallout.installDefaultHandlers(), so the six
//   engine line callouts had never fired in the browser; that one missing call is fixed here too, and
//   productPrice now reads the parent document's own price list instead of any version it finds first.
// v790 (2026-09-04, revival of PR #300) §CL-1: pos_lens.js gains a 'Copy op log' button after a
// deliver-later sale — serializes the op group to a base64 blob for the clipboard, sent via any
// channel to the WH walk device (see viewer sw bump for §CL-2, the paste side).
// v789 (#1666) §HYGIENE-E14: ad_table_map.js dropped from the precache — no page loads it.
// v787 (#1664) §AD-FORM-LIVE: the Form spine — an 'X' menu leaf resolves its AD_Form row and
// dispatches on its own Classname; AD_Form 108 (VMatch) is implemented end to end.
// v772 (rebase of PR #203 onto origin/main) §INTEG-WIRE-B: disposable-host persistence in-app
// (erp_replica_client.js + erp_persist_ui.js) — back the books up to a SIGNED snapshot the user
// owns (signed by the edge key), restore on a FRESH device -> replay recomputes tip == signed
// tip + books to the cent; a tampered/forged file is rejected (no private key). Substrate
// prompts/ERP_SUBSTRATE_INTEGRATION.md Phase 2 slice B; witness erp/tests/poc_persist_wire.js.
// v771 (#429 rebase onto origin/main@e9daafa0): OK feedback dialog after both System Monitor resets
//   (erp/system_monitor.js) — merged forward past v770's independent bumps below, neither dropped.
// v770 (T-0 item 4, prompts/RESUME_ERP_T0_TRUTH_MAINTENANCE.md): commitCrud's UPDATE/DELETE path now
//   consults ad_access.js's gateRecord (canView AccessLevel + org/client scope) before sealing, not just
//   owner/CAS — idempiere.html's applySession wires window.APP.gateRecordFor; crud_core.js/crud_overlay.js
//   gain recordAccessGate/_gateRecordAccess. New witness: scripts/poc_record_gate_live.js (bim-compiler).
// v769 (2026-08-23) merge of two independent v768 bumps — both applied, neither dropped:
// v768a: ad_seed.db gains AD_Form (49) + ad_val_rule (332) — see erp/tests/bake_forms_valrules_seed.js.
//   ad_seed_v16 -> ad_seed_v17 IDB cache key bump forces re-fetch of the seed for returning users.
// v768b (ERP_PROJECT_REVIEW.md §2.1 W-ACCESS-GATE-LIVE): ad_access.js shipped as a twin of
//   build/erp/ad_access.js; idmp_session.js now delegates window/process/form access decisions to
//   it (IsReadWrite/canView/org-client gateRecord) instead of a weaker independent implementation.
const CACHE_PREFIX = 'erp-ootb-';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

// sql.js-fts5 WASM — local copy in erp/lib (self-contained home), CDN fallback.
const LOCAL_LIBS = [
  'lib/sql-wasm-fts5.js',
  'lib/sql-wasm-fts5.wasm',
  // SHEET_FRONT_DOOR.md §53.3 — the files a FIRST file drop loads (overlay/door_drop.js LOAD + PDF_LOAD + WORKER). They are lazy (nothing is requested before a drop, W-DOOR-DROP D5/P8), but the
  //   service worker fetches them at install so a drop works with the network OFF even the first time (measured 2026-12-02: with the server gone, 16 of them answered 503). They carry no ?v= code
  //   (no manifest site), so a change to one of them needs CACHE_VERSION raised by hand. ~1.8 MB, 1.5 MB of it pdf.js.
  'sheet_door.js', 'sheet_history.js', 'sheet_addin/excel_host.js', 'sheet_addin/xlsx_host.js', 'sheet_addin/host_shim.js',
  '../modeller/lib/pdfjs/pdf.min.js', '../modeller/lib/pdfjs/pdf.worker.min.js',
  '../pdf/report_reader.js', '../pdf/pdf_open.js', '../pdf/pdf_history.js', '../pdf/door_roles.js', '../pdf/door_marks.js', '../pdf/invoice_xml.js', '../pdf/door_xml.js', '../pdf/code_formats.js', '../pdf/code_scan.js',
];
const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/sql.js-fts5@1.4.0/dist/sql-wasm.js',
  'https://cdn.jsdelivr.net/npm/sql.js-fts5@1.4.0/dist/sql-wasm.wasm',
];

// ERP files resident in erp/. ad_seed.db is NOT here — .db skips the SW (fetched directly).
const PRECACHE_ASSETS = [
  // §MANIFEST:BEGIN precache (entries here are written by scripts/gen_manifest.js from erp/modules.json; comments are yours)
  '../common/sw_backfill.js',
  'erp.html',
  'idempiere.html',
  'ad_charts.js',
  'ad_data.js',
  'ad_docfsm.js',
  'doc_actions.js',    // the shared getValidActions + checkActionAccess join (idempiere.html _fsmCtx, erp_seam verbs(ctx.doc))
  'ad_evaluator.js',
  'ad_graph.js',
  'ad_modelval.js',
  'ad_rule.js',        // TEAM_REPLICATION_PLUGIN_STUDY §10.8 — stage 3 of the model-validation bus (window.AdRule), W-BUS-ROW
  'ad_official_indexes.js',   // HS3: legacy's official dictionary indexes (generated list)
  'ad_ddl_notnull.js',   // CAPEX_DASHBOARD §5.73 G2: legacy's NOT NULL columns (generated list), read by model_layer.js notNullError
  'ad_index_overlay.js',
  'ad_ctxhelp_rows.js', 'ctx_help.js', 'ad_ctxhelp_app_rows.js', 'ad_ctxhelp_overlay.js', 'ad_docvalue_wf.js', 'ad_docvalue_overlay.js', 'ad_taxcat_overlay.js', 'ad_fact_date_overlay.js', 'ad_notnull_rows.js', 'ad_seed_equal_overlay.js', 'ad_tables_overlay.js', 'ad_lookup_rows.js', 'ad_lookup_overlay.js', 'ad_printfont_overlay.js', 'ad_views_overlay.js', 'ad_work_sheet_overlay.js', 'ad_role_access_overlay.js', 'ad_tenant_company_overlay.js', 'boot_overlays.js', 'ad_site_task_overlay.js', 'ad_mfg_routing_overlay.js', 'ad_dashboard_overlay.js', 'ad_shell_rows.js', 'ad_shell_overlay.js', 'ad_search_definitions.js', 'ad_search_overlay.js', 'ad_bim_link_rows.js', 'ad_bim_link_overlay.js', 'ad_hba_seed_overlay.js',   // W-DOCVALUE-WF: document-value workflow rows, boot overlay outside the team base hash   // HS3: ... created as a boot overlay (window.AdIndexOverlay), outside the team base hash
  'seed_patch.js',   // F1: the one applier of patches/ad_seed.db.sql, heals duplicate rows
  // SHEET_FRONT_DOOR §10 (W-DOOR-ERP): the sheet door's hand-over + the journal verifier it loads; idempiere.html fetches them only when a hand-over is kept
  'ad_import_tables.js',   // TEAM_REPLICATION_PLUGIN_STUDY §13.2 B1 — the I_Order physical table as a boot overlay (window.AdImportTables), W-IMPORT-ORDER
  'borrower.html',        // W-MF-SEED / TEAMWORK_FRAMEWORK §40: the borrower page (a thin Team device over a hidden engine frame)
  'borrower.js',
  'till.html',            // W-TILL-*: the Unicenta-alike till (prompts/POS_PLUGIN_LOCAL_FIRST.md §15), a Team device over a hidden engine frame
  'page_status.js', 'till.js', 'till_lan.js', 'till_theme.js', 'till_company.js', 'till_pad.js', 'till_core.js', 'till_registry.js', 'till_ext.js', 'till_rest.js', 'till_setup.js',
  'branch_admin.html', 'branch_admin.js', 'eoda_core.js', 'soda_core.js', 'rest_core.js', 'branch_floors.js',   // §26: the Branch POS Admin (EODA)
  'kitchen.html', 'kitchen.js', 'kds_core.js', 'kds_link.js', 'till_kds.js',   // P2: the standalone kitchen screen + the till's Send Order (prompts/POS_PLUGIN_LOCAL_FIRST.md §19)
  'slipverify/slipverify.js',   // the one standard slip-verify interface; adapters load by convention (slipverify/<class>.js)
  'slipverify/slipok.js',
  'menu_name.js',       // VOCAB_MESSAGE_CATALOG §19.14 — the ONE menu-name rule (erp_i18n.js menuName + the help pack builder)
  'erp_i18n.js',        // UI locales (ERP_UI_LOCALES.md) — the switch + resolvers
  'i18n/chrome.json',   // UI locales — chrome catalogue (login card / header / toolbar)
  'i18n/index.json',    // UI locales — locale list + per-pack provenance/coverage
  'ad_parser.js',
  'field_help.js',     // VOCAB_MESSAGE_CATALOG §7 P1b — field tooltip = AD Description + the East Tool Tip panel (W-FIELD-HELP)
  'help_search.js',    // VOCAB_MESSAGE_CATALOG §10 H2 — the How To question box (help packs i18n/help/<lang>/help.json and index.json are lazy, cached on first fetch)
  'help_records_core.js', // VOCAB_MESSAGE_CATALOG §19.3 — the ONE pure builder of the help records (page + build tool)
  '../common/i18n/lang_choice.js',   // T1 (bim-compiler TRL_TRILOGY_STANDARD.md S-5): the ONE language choice 'bim.lang' shared by ERP, Viewer, Modeller
  '../common/help/help_query.js', // VOCAB_MESSAGE_CATALOG §19.2 — the ONE help query core (HelpQuery); help_search.js ranks through it
  '../common/help/help_grammar.js', // VOCAB_MESSAGE_CATALOG §19.6 — the ONE reading of the leading ? # @ of a help line
  'help_actions.js',   // VOCAB_MESSAGE_CATALOG §19.6 — #<number> (open a document) and New in the How To box
  '../common/help/help_dym.js', // VOCAB_MESSAGE_CATALOG §19.5 — the "Did you mean" line (shared with the help panel)
  '../common/door/assist_core.js', // the ONE suggester AssistCore.nearest, loaded by the page for §19.5
  'ad_form_generic.js', // generic AD_Form engine (window.AdFormGeneric): a bundle describes a form, ONE renderer draws it
  'ad_lens.js',         // opt-in operations lens registry (window.AdLens): a bundle contributes record actions, ONE lens bar (bim-compiler ERP_FRIENDLY_OPS_LENS.md §15)
  'ad_printformat.js',
  'ad_report.js', 'ad_report_views.js',   // a report run from its report view (window.AdReport) and the views the reports read, loaded on the first report, W-LF-REPORT
  'ad_labels.js', // §LF-TOOLBARFEAT the toolbar's Report formats (window.AdPrintFormat) and Label / Tag (window.AdLabels), loaded on first use, W-LF-TOOLBARFEAT
  'ad_attachment.js', // §ATT window Attachment (window.AdAttachment), loaded on first use, W-ATTACH
  '../common/file_store.js', // §ATT phase 2: the shared browser file store (window.FileStore), loaded on first use by ad_attachment.js
  'ad_toolbar.js',    // §TB-ICONS window toolbar layout (window.AdToolbar)
  'theme/default/images/Archive24.png',
  'theme/default/images/Cancel24.png',   // §FIND-LF named buttons (FindWindow south), default theme verbatim
  'theme/default/images/Ok24.png',
  'theme/default/images/Reset24.png',
  'theme/default/images/Attachment24.png',
  'theme/default/images/AttributeForm24.png',
  'theme/default/images/CSVImport24.png',
  'theme/default/images/Chat24.png',
  'theme/default/images/Copy24.png',
  'theme/default/images/Customize24.png',
  'theme/default/images/Delete24.png',
  'theme/default/images/Detail24.png',
  'theme/default/images/Export24.png',
  'theme/default/images/FileImport24.png',
  'theme/default/images/Find24.png',
  'theme/default/images/First24.png',
  'theme/default/images/Help24.png',
  'theme/default/images/Ignore24.png',
  'theme/default/images/Info24.png',
  'theme/default/images/Label24.png',
  'theme/default/images/Last24.png',
  'theme/default/images/Lock24.png',
  'theme/default/images/Multi24.png',
  'theme/default/images/New24.png',
  'theme/default/images/Next24.png',
  'theme/default/images/Parent24.png',
  'theme/default/images/PostIt24.png',
  'theme/default/images/Previous24.png',
  'theme/default/images/Print24.png',
  'theme/default/images/Process24.png',
  'theme/default/images/Product24.png',
  'theme/default/images/QuickForm24.png',
  'theme/default/images/Refresh24.png',
  'theme/default/images/Report24.png',
  'theme/default/images/Request24.png',
  'theme/default/images/Save24.png',
  'theme/default/images/SaveCreate24.png',
  'theme/default/images/ShowMore24.png',
  'theme/default/images/WorkFlow24.png',
  'theme/default/images/ZoomAcross24.png',
  'theme/default/images/Account16.png', 'theme/default/images/BPartner16.png', 'theme/default/images/Calculator16.png', 'theme/default/images/Calendar16.png', 'theme/default/images/Location16.png', 'theme/default/images/Locator16.png', 'theme/default/images/Online16.png', 'theme/default/images/PAttribute16.png', 'theme/default/images/PickOpen16.png', 'theme/default/images/Product16.png',   // §LF-FORMFIELDS the field editors' own buttons, default theme verbatim
  'ad_recent.js', 'ad_form_layout.js', 'ad_userdef.js', 'desktop_frame.js', 'desktop_user.js', 'ad_display.js', 'ad_breadcrumb.js', 'ad_detailpane.js', 'ad_theme_icons.js', 'ad_sorttab.js', 'ad_treetab.js', 'ad_helpwindow.js', 'theme/default/images/EditRecord16.png',     // §UDP-6 AD_RecentItem engine (window.AdRecent), W-UDP6-ENGINE / W-UDP6-LIVE
  'pg_view_sql.js',   // the Postgres->SQLite view translator (window.PgViewSql): core views + plugin packs (§24, W-PLUGIN-SQLFN)
  'pipo_packin.js',   // Pack In of a bundle's 2Packs (window.PipoPackIn), bim-compiler ERP_FRIENDLY_OPS_LENS.md §22, W-PLUGIN-PACKS
  'pipo_packout.js',  // Pack Out to a real 2Pack (window.PipoPackOut), §25, W-PACKOUT
  'ad_find.js',       // §UDP-3 Find window engine (window.AdFind), W-UDP3-ENGINE / W-UDP3-LIVE
  'clog.js',
  'ad_message_overlay.js',
  'about_window.js',
  'sql_lens.js',
  '../common/talk/talk_core.js',
  'howto_talk.js',
  'nl_port.js',
  'ad_process_options.js',   // the process dialog's Run as Job (window.AdProcessOptions), W-LF-RUNASJOB
  'ad_process.js',    // B-5/C-5 — process dispatch spine (window.AdProcess), W-PROC / W-AD-PROC-LIVE
  // 'ad_table_map.js' — REMOVED from the precache 2026-09-04 (E-14, prompts/AGENT_QUEUE.md §HYGIENE-E14).
  // It is the PB bridge module a caller hands to ADData.useBridge(map); the bridge is default OFF
  // (ad_data.js:8-20) and NO page carries a <script> tag for this file, so precaching it downloaded a
  // module on every install that could never run. Dormant-by-design, per TRILOGY_STALE_CODE_AUDIT.md —
  // so the FILE stays; only the unconditional download goes. Whoever turns the bridge on has to add a
  // script tag anyway, and puts this line back in the same PR.
  'db_export_safe.js', 'ad_dialog.js', 'ad_messagebox.js', 'ad_infowin.js', 'ad_field_dialogs.js', 'create_from.js', 'create_from_statement.js',   // Info Window engine (Info Product) — ERP_DEPTH_FILM.md §7
  'ad_gridtab.js',   // §GT — GridTab layer: one AD-driven tab contract (link/WhereClause/current row) for every window (W-GRIDTAB-LIVE)
  'ad_valrule.js',   // §P3 — AD_Val_Rule interpreter feeding the live FK pickers (W-PARITY-VALRULE)
  'seed_key.js',      // SEAM F10 — the ONE ERP seed IDB key owner (window.ERP_SEED_KEY)
  'vfs_detect.js',    // CONSTRAINT_MITIGATION item 3 — OPFS/IDB detection at boot (§VFS monitor)
  'error_beacon.js',  // SYSTEM_MONITOR_WIDGETS §H — minimal field-error beacon (G2 seed)
  'field_health.js',  // SYSTEM_MONITOR_WIDGETS §H — 4 field-health widgets engine (ERP.FieldHealth)
  'op_upcaster.js',   // D2 — schema_version stamp + read-time upcaster registry (default write seam)
  'ad_ui.js',
  'erp_persist.js',
  'erp_pills.js',
  'erp_replay.js',
  'erp_search.js',
  'erp_signer.js',
  'ledger_file.js',    // §55 (bim-compiler prompts/CLI_ERP_IVR.md): the page's reader/appender of the shared ledger file
  'ledger_ui.js',      // §56: the Ledger pill + folder picker
  'erp_attrib.js',     // T1 (W-T1-ATTRIB): PIN → audit-metadata attribution (device key stays the signer)
  'tip_fold.js',       // T7 (W-T7-INC) fix 3: memoized tip-folds (moveDeltaFor precedent, ERP-side)
  'erp_shard.js',      // T7 (W-T7-INC) fix 4/4b: signed shard boundary + lazy verified history
  '../common/about_diy.js',  // ABOUT_BOX_CONSOLIDATE.md — shared About/DIY modal (replaces migrate_showme.js here)
  'overlay_kit.js',    // CONSISTENCY_FINISH.md §K-1 — shared import-overlay toolbox (window.OverlayKit)
  'erp_picker.js',     // MIGRATE_ERP_PICKER.md §SPEC — pick-your-ERP Install/Migrate dialog (window.ErpPicker)
  'genesis.html',      // SYSTEM_ADMIN_LANE §5 L1 — Initial Tenant Setup wizard (W-GENESIS-WIZARD-LIVE)
  'genesis.js',        // genesis engine (UMD, window.Genesis) — births a tenant as a signed op-log
  'genesis_seed.js',   // NON-INVENT default-genesis data (311 iDempiere default accounts + 73 default-acct maps)
  'genesis_dict.js',   // GENERATED dictionary subset the genesis wizard posts over (erp/patches/build_genesis_dict.js, W-GENESIS-REAL-POSTER)
  'system_tenant.js',  // SYSTEM_ADMIN_LANE §SA1 — boot overlay: System(0) login surface (W-GENESIS-SYSADMIN)
  'system_monitor.js', // SYSTEM_ADMIN_LANE §6 — iDempiere System Monitor (serverless reframe, window.SystemMonitor)
  'plugin_release.js', // SYSTEM_ADMIN_LANE §6 — Plugin Management + gated Release/Update (window.PluginRelease)
  'erp_snapshot_sign.js', // ECDSA P-256 signer (UMD, window.ErpSnapshotSign) — signs the genesis bundle head
  'erp_key_epochs.js', // T1 (W-ROSTER-VERIFY): HQ-signed device roster + ROTATE/REVOKE key epochs on verify/import
  '14-sap-chain.json', // SAP /DMO/ Flight PoC oracle (fetch-fold-install demo data; user can replace via file-drop)
  'ad_access.js',       // W-ACCESS-GATE-LIVE — MRole-faithful gate engine, twin of build/erp/ad_access.js
  'idmp_session.js',
  'erp_descriptor.js',  // DESCRIPTOR SEAM (IDEMPIERE_2.md pivot, renderer #2) — one chrome, N dictionaries; AD = first descriptor
  'odoo_descriptor.js', // RENDERER #2 — the Odoo descriptor (?erp=odoo); reads the two pulled artifacts below
  'odoo_model.json',    // Odoo dictionary slice (menus/windows/fields/records) — pulled live via odoo_agent/extract_model.js
  'odoo_chain.json',    // Odoo folded O2C chain (provenance) — pulled live via odoo_agent/agent.js
  'user_names.js',     // ERP_AUDIT_CHANGELOG Task 2 — AD_User_ID → real AD_User.Name for the change-log (NON-INVENT)
  'erp_postings.js',   // FRONTEND_LANE_MASTER §2 Item C — frozen read-fold (UMD copy, window.ERPPostings)
  'accts_posted.js',   // Accts-Posted lens (buildCtx/buildPostedVM/mount/mountAccordion, window.AcctsPosted)
  'post_resolver.js',  // POSTING_PREVIEW_PANEL.md — token→account resolver (UMD, window.PostResolver), FOLD-frozen
  'ad_workflow.js', 'fk_rules.js', 'model_layer.js', 'model_initial_defaults.js', 'model_project.js', 'model_projectissue.js', 'invoice_open.js', 'goal_engine.js', 'model_pa.js', 'model_trade.js', 'model_ctor.js', 'model_cost.js', 'model_match.js', 'model_order.js', 'model_invoice.js', 'request_changed.js', 'model_master.js', 'model_rma.js', 'model_asi.js', 'model_dd.js', 'model_movement.js', 'model_inventory.js', 'model_post.js',   // ERP_MODEL_LAYER.md — the model layer
  'doc_peek.js',
  'doc_poster.js',     // POSTING_PREVIEW_PANEL.md — per-doc GL derivation (UMD, window.DocPoster), == fact_acct(318)
  'erp_preview.js',    // Posting-Preview seam (window.ERPPreview) — sql.js facade + gate + reuse AcctsPosted renderer
  'ad_tab_context.js',
  'ad_callout.js',
  'processes/AcctSchemaCopyAcct.js',
  'processes/PackOut.js',   // Pack Out process (org.adempiere.pipo.PackOut), §25
  'processes/PackIn.js',    // Pack In process (org.adempiere.pipo.PackIn), bim-ootb CAPEX_DASHBOARD.md §5.70
  'processes/AllocationReset.js',
  'processes/BOMVerify.js',
  'processes/BankStatementMatcher.js',
  'processes/CommissionAPInvoice.js',
  'processes/CopyFromBankStmt.js',
  'processes/CopyFromInvoice.js',
  'processes/CopyFromJournal.js',
  'processes/CopyFromJournalDoc.js',
  'processes/CopyFromOrder.js',
  'processes/CopyFromProject.js',
  'processes/CopyProduct.js',
  'processes/DunningRunCreate.js',
  'processes/InOutCreateConfirm.js',
  'processes/InOutCreateInvoice.js',
  'processes/InvoiceGenerate.js',
  'processes/InOutGenerate.js',
  'processes/ImportOrder.js',   // verbatim ImportOrder.java (AD_Process 206), W-IMPORT-ORDER
  'processes/ImportPayment.js',   // verbatim ImportPayment.java (AD_Process 343), W-IMPORT-PAYMENT
  'processes/ImportInvoice.js',   // verbatim ImportInvoice.java (AD_Process 207), W-IMPORT-INVOICE
  'processes/ImportInventory.js',   // verbatim ImportInventory.java (AD_Process 219), W-IMPORT-INVENTORY
  'processes/ImportBankStatement.js',   // verbatim ImportBankStatement.java (AD_Process 221), W-IMPORT-BANKSTATEMENT
  'processes/ImportGLJournal.js',   // verbatim ImportGLJournal.java (AD_Process 220), W-IMPORT-GLJOURNAL
  'model_journal.js',   // MJournal / MJournalBatch DocAction classes, W-IMPORT-GLJOURNAL
  'model_bankstatement.js',   // MBankStatement DocAction + MBankStatementLine hooks, W-BANKSTATEMENT
  'model_cash.js',   // MCash DocAction + MCashLine hooks, W-CASH-JOURNAL
  'model_requisition.js',   // W-DOCACTION-4
  'model_banktransfer.js',   // W-DOCACTION-4
  'model_depositbatch.js',   // W-DOCACTION-4
  'model_inoutconfirm.js',   // W-DOCACTION-4
  'processes/ImportProduct.js',   // verbatim ImportProduct.java (AD_Process 196), W-IMPORT-PRODUCT
  'processes/Recurring.js',   // verbatim Recurring.java (AD_Process 213) + MRecurring, W-RECURRING
  'processes/RecurringRun.js',   // verbatim RecurringRun.java (AD_Process 200074), W-RECURRING
  'processes/ClientAcctProcessor.js',   // verbatim ClientAcctProcessor.java (AD_Process 53187), W-ACCT-PROCESSOR
  'processes/InventoryCountCreate.js',
  'processes/InventoryCountUpdate.js',
  'processes/InvoiceCreateInOut.js',
  'processes/M_PriceList_Create.js',
  'processes/MatchInvDelete.js',
  'processes/MatchPODelete.js',
  'processes/OrderLineCreateProduction.js',
  'processes/OrderLineCreateShipment.js',
  'processes/CreateFromInOut.js',
  'processes/CreateFromInvoice.js',
  'processes/PackageCreate.js',
  'processes/PaySelectionCheckReverse.js',
  'processes/PaySelectionCreateCheck.js',
  'processes/PaySelectionCreateFrom.js',
  'processes/PaymentOnline.js',
  'processes/ProductionCreate.js',
  'processes/ReplenishReportProduction.js',
  'processes/RMACreateOrder.js',
  'processes/ProjectClose.js',
  'processes/ProjectGenOrder.js',
  'processes/ProjectGenPO.js',
  'processes/ProjectIssue.js',
  'processes/RollUpCosts.js',
  'processes/ProjectSetType.js',
  'processes/ProjectPhaseGenOrder.js',
  'processes/SalesOrderRateInquiryProcess.js',
  'processes/YearCreatePeriods.js',
  'processes/support_docgen.js',
  'processes/support_pay.js',
  'processes/support_stock_proc.js',
  'callouts/CalloutRMA.js',
  'callouts/CostAdjustmentLine.js',
  'callouts/InOutFreightCostRule.js',
  'processes/CostCreate.js',
  'processes/FactAcctReset.js',
  'processes/InvoicePayScheduleValidate.js',
  'processes/PaymentTermValidate.js',
  'processes/PeriodControlStatus.js',
  'processes/RoleAccessUpdate.js',
  'callouts/support.js',
  'callouts/support_stock.js',
  'callouts/views.js',
  'callouts/currency.js',
  'callouts/uom.js',
  'callouts/pricing.js',
  'callouts/tax.js',
  'callouts/sqlfn.js',
  'callouts/CalloutAssignment.js',
  'callouts/CalloutBankStatement.js',
  'callouts/CalloutBankTransfer.js',
  'callouts/CalloutCashJournal.js',
  'callouts/CalloutDepositBatch.js',
  'callouts/CalloutFillLocator.js',
  'callouts/CalloutGLJournal.js',
  'callouts/CalloutInOut.js',
  'callouts/CalloutInventory.js',
  'callouts/CalloutInvoice.js',
  'callouts/CalloutInvoiceBatch.js',
  'callouts/CalloutMovement.js',
  'callouts/CalloutOrder.js',
  'callouts/CalloutPaySelection.js',
  'callouts/CalloutPayment.js',
  'callouts/CalloutPaymentAllocate.js',
  'callouts/CalloutRequisition.js',
  'processes/PeriodStatus.js',     // PLUGIN_SYSTEM_LANE §Phase D — callout dispatch (window.AdCallout); gives callout bundles a live target
  'osgi_console.js',   // Host work H2: the Felix-style OSGi stack console for Plugins & Releases
  'plugin_registry.js',// PLUGIN_SYSTEM_LANE §Phase A — Fold-Engine plugin host (window.PluginRegistry), W-PLUGIN
  'plugin_overlay.js', // PLUGIN_SYSTEM_LANE §Phase D — the Plugin Engine pill overlay (window.PluginEngine); v2 = +Create face
  'ad_modelval_bridge.js', // PLUGIN_SYSTEM_LANE §Phase E — bridges ad_modelvalidator AD rows into the plugin host (window.AdModelValBridge)
  'ninja_model.js',   // NINJA CREATE (PackOut) — pure model-sheet parser (window.NinjaModel)
  'ninja_stage.js',   // NINJA CREATE — stageModels/rollbackModel into the sql.js AD (window.NinjaStage)
  'ninja_bundle.js',  // NINJA CREATE — emitBundle + makeWritableDbHost (window.NinjaBundle)
  'ninja_create.js',  // NINJA CREATE — previewSheet + emitAndInstall controller (window.NinjaCreate)
  'ninja_starter.js', // NINJA CREATE — starter-sheet generator (window.NinjaStarter; starterBlob, client-side)
  'ninja_export.js',  // NINJA EXPORT (PackOut existing window) — extractModel→workbook serialize (window.NinjaExport), W-NINJA-EXPORT
  'plugins/widget_callout.mjs',     // example bundle — M_Product.Name → upper (C-1)
  'plugins/production_validator.mjs',// example bundle — M_Production BEFORE_SAVE qty<0 reject (C-2)
  'plugins/wip_token.mjs',          // example bundle — {Production.WIP} token from seed (C-3)
  'plugins/webservices.mjs',        // built-in, INSTALLED BUT STOPPED (default off, ERP_WS_API.md S6)
  'plugins/builtins.json',          // the ONE list of built-in / install-only bundles, read by the page and by the door (common/door/door_plugins.js)
  'plugins/ninja_excel.mjs',        // built-in bundle: the Excel Report pill (ERP_FRIENDLY_OPS_LENS.md §27)
  'plugins/ninja_create.mjs',       // built-in bundle: the Ninja pill + the Plugin Engine's Create face (§27)
  'plugins/friendly_ops.mjs',       // friendly-ops lens bundle — Save & Complete, related form from the record (ERP_FRIENDLY_OPS_LENS.md §15)
  'plugins/friendly_ops_peek.json',
  'plugins/pos_integration.mjs',    // ERP-side POS integration bundle, head office (POS_PLUGIN_LOCAL_FIRST.md §9/§11, W-POS-SALES)
  'plugins/pos_import_sales.mjs',   // its hot chunk: the per-ticket import process class
  'plugins/ninja_migrate.mjs',      // Ninja data migration bundle (bim-compiler MIGRATE_INSTALL_TENANT.md §NINJA-LOADER-SPEC, W-NINJA-MIGRATE)
  'plugins/ninja_migrate_process.mjs', // its hot chunk: org.idempiere.ninja.process.MigrateExcelData
  'plugins/sql_doctor.mjs',
  'plugins/sql_doctor_process.mjs',
  'plugins/dev_tools.mjs',
  'plugins/dev_tools_process.mjs',
  'plugins/bim_document.mjs',        // the BIM Document core plugin (ERP_IDEMPIERE_UX_PARITY §BIMDOC, W-BIMDOC)
  'plugins/einvoice_my.mjs',
  'einvoice/einv_month.mjs',
  'einvoice/my/lhdn_file.mjs',
  'einvoice/my/lhdn_rules.json',
  'einvoice/my/lhdn_codes.json',
  'einvoice/my/lhdn_doc.mjs',
  'einvoice/my/lhdn_facts_books.mjs',
  'einvoice/my/lhdn_ubl.mjs',
  'einvoice/my/lhdn_batch.mjs',
  'einvoice/my/lhdn_batch_columns.json',
  'einvoice/my/lhdn_return.mjs',
  'einvoice/my/lhdn_portal_labels.json',
  'einvoice/my/lhdn_print.mjs',
  'plugins/odoo_migrate.mjs',       // "Migrate from Odoo" form bundle (bim-compiler MIGRATE_INSTALL_TENANT.md §B4-IMPL-SPEC, W-ODOO-FORM)
  'plugins/odoo_migrate_form.mjs',  // its hot chunk: the form descriptor on the generic form engine
  'plugins/bc_migrate.mjs',         // "Migrate from Business Central (alpha)" bundle (bim-compiler MIGRATE_INSTALL_TENANT.md §BC-SPEC, W-BC-MIGRATE)
  'plugins/bc_migrate_form.mjs',    // its hot chunk: the form descriptor (reuses the Odoo form's plan / load)
  'plugins/bc_migrate_convert.mjs', // BC configuration package → the Ninja workbook + manifest
  'plugins/hba_demo.mjs',           // the HBA demo party rows as a plugin, installed not started (MIGRATE_INSTALL_TENANT §HBA-SEED-SPEC, W-HBA-SEED-PLUGIN)
  'plugins/sap_migrate.mjs',        // "Migrate from SAP Business One (alpha)" bundle (bim-compiler MIGRATE_INSTALL_TENANT.md §SAP-SPEC, W-SAP-MIGRATE)
  'plugins/sap_migrate_form.mjs',   // its hot chunk: the form descriptor (reuses the Odoo form's plan / load)
  'plugins/sap_migrate_convert.mjs', // the SAP agent's sap_export.json → the Ninja workbook + manifest (engine + templates/sap-b1-10.json since v1025)
  'migrate/engine.mjs',             // ONE migration engine: a JSON template (data) → the Ninja workbook (MIGRATE_INSTALL_TENANT §ENGINE-D-SPEC, W-MIGRATE-ENGINE)
  'migrate/template_loader.mjs',    // reads a template next to the engine (fetch here, file in node)
  'migrate/connectors/export_json.mjs', // connector kind export-json: a file an agent already wrote (sap_export.json)
  'migrate/templates/sap-b1-10.json', // SAP Business One 10 template (the SAP converter as data)
  'migrate/workbook.mjs',           // the target contract every source writes (HEADERS/ORDER/LEN/uuid5/finishBook), moved from bc_migrate_convert.mjs
  'migrate/connectors/bc_package.mjs', // connector kind bc-package: BC's own Export to Excel (readPackage + enumName, moved from bc_migrate_convert.mjs)
  'migrate/templates/bc-w1.json',   // Business Central W1 template (the BC converter as data, since v1029)
  'migrate/templates/odoo-17.json', // Odoo 17 template: the open balances at the cut-over (MIGRATE_INSTALL_TENANT §E3C-SPEC, W-MIGRATE-ENGINE ODOO-OPEN-*)
  'plugins/odoo_migrate_convert.mjs', // the agent's raw odoo_export.json → the open sheets, by the engine on that template
  'plugins/open_balances.mjs',      // open balances of ANY source form: prerequisites, Import GL Journal → Complete, Import Invoice CO, the verifier (W-OPEN-BALANCES)
  'plugins/open_sources.mjs',       // the open-balances file of ANY source: detect / convert (the ONE engine) / sheets - sources are template names (MIGRATE_INSTALL_TENANT §WIRE-SPEC)
  'plugins/migrate_bundle.mjs',     // the plugin bundle of every "Migrate from <source>" form, made from data
  'plugins/idempiere_migrate.mjs',  // "Migrate from iDempiere (opening balances)" bundle (§WIRE-SPEC, W-IDEMPIERE-OPEN)
  'plugins/idempiere_migrate_form.mjs', // its hot chunk: refuses another source's file, the rest is the shared plan / load
  'migrate/templates/idempiere-open.json', // legacy iDempiere open balances (trial balance, open invoices, bank) as data
  'migrate/templates/sap-b1-10-open.json', // SAP Business One 10 open balances as data
  'migrate/templates/bc-w1-open.json',     // Business Central W1 open balances as data
  'migrate/connectors/bc_open.mjs',        // the BC package -> the neutral open-balances sets (pure)
  'plugins/bc_model.mjs',           // BC table definitions extracted from microsoft/BCApps (MIT), erp/tools/gen_bc_model.js
  'plugins/mf_lens.mjs',            // the Micro Finance lens: two dictionary rows on the Home dashboard (TEAMWORK_FRAMEWORK.md §42.5, W-MF-LENS)
  'icons.js',
  '../common/pill_builder.js',   // THE one canonical builder (PILLS_CONSOLIDATION_REVIEW_2026-07-03 — fork retired)
  'kernel_ops.js',     // shared infra — dedupe to common/ later (ERP_FOLDER_HOME.md)
  'erp_kernel.js',     // engine (window.ERPKernel) — kanban_lens.html publishes window.ERP via the seam
  'erp_seam.js',       // engine seam (window.ERPSeam.makeSeam) — ENGINE_CONTRACT §1 write path
  'kanban_lens.js',    // Kanban board chrome (buildBoard/resolveDrag/mount) — lens + idempiere
  'kanban_host.js',    // reusable Kanban host: publish window.ERP + persist/restore the op-log
  'layered_registry.js', // Host work H1: layered extension registries (plugin stop restores the core)
  'bigdecimal.js',     // exact decimal compare for the rule fold (never raw JS Number) — window.BigDecimal
  'bim_orders_overlay.js', // BIM→Project §B round-trip: overlay viewer-folded Project Orders + VO amendments from OPFS at boot
  'rule_fold.js',      // THE ONE GESTURE (window.RuleFold) — signed, reversible rule edit + re-fold (RULE_EDIT_SPEC)
  'erp_engine.js',     // POS_ADDON_SPEC — engine verbs (UMD of bim-compiler scripts/erp_engine.js, window.ERPEngine)
  'crud_core.js',      // §S60 physical split — the PURE CORE (window.CrudCore); MUST precede crud_overlay.js in page load order
  'ledger_core.js',
  '../common/comm/comm_pipe.js',     // §38: the branch-relay pipe for the till and the branch admin pages
  '../common/comm/team_panel.js',     // TEAMWORK_FRAMEWORK §13.8 / §15.15 — the Team panel, shared with the Modeller (loaded on every idempiere.html page, inert until opened)
  '../common/comm/team_avatars.js',   // §15.15.2 — the built-in avatar set
  'team_guide.html',   // §13.8 T6 — the team user guide the panel links to
  'team_developers.html',   // TEAMWORK §45.11/§51.1 — technical notes for developers, linked from the Team guide
  'guide_img/team_acct_processor_dialog.png',   // wave-1 team guide screenshot
  'guide_img/team_import_error_grid.png',   // wave-1 team guide screenshot
  'guide_img/team_import_orders_dialog.png',   // wave-1 team guide screenshot
  'guide_img/team_import_orders_result1.png',   // wave-1 team guide screenshot
  'guide_img/team_import_orders_result2.png',   // wave-1 team guide screenshot
  'guide_img/team_import_pos_sales_dialog.png',   // wave-1 team guide screenshot
  'guide_img/team_lens_home.png',   // wave-1 team guide screenshot
  'guide_img/team_menu_dataimport.png',   // wave-1 team guide screenshot
  'guide_img/team_panel_before.png',   // wave-1 team guide screenshot
  'guide_img/team_panel_bound_refused.png',   // §44 team guide screenshot
  'guide_img/team_panel_founded.png',   // wave-1 team guide screenshot
  'guide_img/team_panel_requests.png',   // wave-1 team guide screenshot
  'guide_img/team_panel_people_bound.png',   // §44 team guide screenshot
  'guide_img/team_phone_approved.png',   // wave-1 team guide screenshot
  'guide_img/team_phone_loan.png',   // wave-1 team guide screenshot
  'guide_img/team_phone_notacked.png',   // wave-1 team guide screenshot
  'guide_img/team_phone_refused.png',   // wave-1 team guide screenshot
  'guide_img/team_plugins_admin.png',   // wave-1 team guide screenshot
  'guide_img/team_plugins_readonly.png',   // wave-1 team guide screenshot
  'guide_img/team_replenish_dialog.png',   // wave-1 team guide screenshot
  '../common/comm/team_trust.js',    // TEAMWORK_FRAMEWORK §32 — the trust anchor list for signed team plans (empty by default)
  '../common/comm/team_scope.js',    // TEAMWORK_FRAMEWORK §25.1 — the one reader of the compiled plan (both hosts)
  '../common/comm/team_releases.js', // TEAMWORK_FRAMEWORK §46.5 Stage 4 — the Releases screens in the Team panel (pure models + renderer)
  '../common/comm/team_updates.js',  // TEAMWORK_FRAMEWORK §46.3/§46.5 (Stage 3) — the signed update list (pub/ area): verify, classify, publish
  '../common/comm/team_keys.js',     // TEAMWORK_FRAMEWORK §46.5 F5-F7 (Stage 2) — key roles, threshold, bundle signature check, time anchor
  '../common/comm/semver_strict.js', // TEAMWORK_FRAMEWORK §46.6 S4 — the ONE strict version + range parser (plugin_registry.js loads it first)
  '../common/comm/op_versions.js',   // TEAMWORK_FRAMEWORK §16.30 — the shape-version registry
  '../common/comm/team_versions.js', // TEAMWORK_FRAMEWORK §16.33 — host glue (TEAM_SHAPE_V, TEAM_UPCASTERS, trust = TEAM_PLAN_TRUST)
  'team_plan.js',      // §25 — the compiled team scope (GENERATED); read through TeamScope
  'team_plan_pos.js',  // §38.15 — the POS (star) plan, beside the office plan; chosen by the genesis plan:'pos' (GENERATED)
  'team_terms.js',    // TEAMWORK_FRAMEWORK §48.3 — the Test Harness button (reads team_terms.json)
  'team_terms.json',  // recorded witness run, schema terms-v1
  'team_seatbelt.js',  // TEAMWORK_FRAMEWORK §48.13 — the Seatbelt (advisory pre-flight, logged override, never gates Process)
  'team_docno.js',     // TEAMWORK_FRAMEWORK §48.11c — LOCAL NUMBERING: boot overlay + fold rule docno-station (Team only)
  'team_sync.js',      // TEAMWORK_FRAMEWORK §13.1 W1 — the team-mode adapter (written into idempiere.html only with ?team=1; inert otherwise)
  '../common/comm/team_people.js',    // TEAMWORK_FRAMEWORK §13.12.G.1 — the people strip's pure maths (rank / history / heads-up / role scope / inbox)
  '../common/comm/team_focus.js',     // §13.12.G.1 — the signed focus board over the pipe (s/<space>/f/<kid>)
  '../common/comm/team_people_ui.js', // §13.12.G.1 — the people strip DOM shared with the Modeller
  '../common/comm/team_locks.js',
  'crud_overlay.js',   // SO_FULL_CRUD_GAP.md T1-T4 — CRUD ring-of-fire + DocAction overlay (window.__crud); glassbowl + idempiere both mount it
  'erp_relay_client.js', // ERP_MULTIUSER_CONCURRENCY_POC.md — relay transport client (idempiere.html loads it; precache so cross-device sync works offline-installed)
  'erp_sync_fsm.js',   // ERP_MULTIUSER_CONCURRENCY_POC.md — engine-proven rebase loop (W-N-CONVERGE); idempiere.html loads it
  'erp_sync_relay.js', // ERP_MULTIUSER_CONCURRENCY_POC.md — wires relay+rebase into crud_overlay.js sidecar (window.__crud.syncNow); idempiere.html loads it
  'blue_future.js',    // FRONTEND_LANE_MASTER §OUTSTANDING item 0 — Blue Future UNOFFICIAL speculative-branch skin (W-BLUE-FUTURE-LIVE)
  'crud_ops.json',     // SO_FULL_CRUD_GAP.md — keyed CRUD verb/field/docAction store the overlay fetches on enable (incl. T1 docPolicy fan-out table)
  'pos_core.js',       // POS_ADDON_SPEC §P-1..§P-4 — POS fold glue (window.POSCore), == bim-compiler build/erp source
  'ninja_excel.js',   // NINJA EXCEL — Excel-as-report-binder engine (read/gate/run/verify; == bim-compiler build/erp)
  'ninja_rule.js',    // NINJA EXCEL — RULE tier: business phrase → SQL candidates from the AD dictionary (§7)
  'ninja_pill.js',    // NINJA EXCEL — the lens UI (drop/download); xlsx.mini.min.js lazy-loads, see below
  'xlsx.mini.min.js', // SheetJS (vendored) — lazy-loaded by ninja_pill.js on first open; precached for offline
  'ninja_sample.xlsx',// runnable sample workbook (generated from ad_seed.db stored columns)
  'erp_period_close.js', // §INTEG-WIRE — period-close fold = signed checkpoint = balance b/f (window.ErpPeriodClose)
  'erp_pq_seal.js',
  'pq_seal_worker.js',
  'period_close_ui.js',  // §INTEG-WIRE — in-app close/bootstrap on the live sidecar op-log (window.PeriodClose)
  'erp_replica_client.js', // §INTEG-WIRE-B — FROZEN read side: replay snapshot → recompute tip (window.ErpReplicaClient)
  'erp_persist_ui.js',     // §INTEG-WIRE-B — disposable-host persistence gesture: signed backup/restore (window.ErpPersist)
  'migrate_compare.html', // evaluator-facing comparison paper (docs/MigrateComparisonPaper.md) — linked from erp.html+idempiere.html
  'migrate_compare.md',   // its single source; deep papers (ERP/HolyGrail/OpLog/Distributed/BIMERP .md) fetch on-demand, not precached
  'qrcode.min.js',
  'manifest.json',
  'pills.json',
  'idmp_pills.js',     // §A — iDempiere bar registration layer (binds pills_idmp.json fn BY ID to IdmpPillActions)
  'teams_embed.js',    // §TEAMS-EMBED — gated Teams overlay pill (off by default = inert; lazy-loads teams/ when ON)
  'pills_idmp.json',   // §A — sibling manifest for the iDempiere renderer surface (GATE-1: separate from pills.json)
  'zoom_across.js',    // abstract cross-surface Zoom Across registry (record → related surface; window.ZoomAcross)
  'redpill.png',       // RED PILL img — the contextual "Zoom Across" pill (showWhen:zoom-across)
  'idmp_history.js',   // §B — cross-tab history scrubber (Glassbowl #scrub pattern, read-only restore)
  'glassbowl_pills.js',   // §GB-PILLS — Glassbowl+Gravity ⋯ registry binding (binds pills_glassbowl/gravity.json BY ID)
  'pills_glassbowl.json', // §GB-PILLS — Glassbowl manifest (home/trace/untangle/reset/mute/panel/edit/qr/showme/about)
  'pills_gravity.json',   // §GRV-PILLS — Gravity manifest (home/undo/redo/edit/showme)
  'initbubble.json',
  'aplus.png',
  'theme/default/images/header-logo.png',
  'theme/default/images/login-logo.png',
  'doublebubble.jpg',     // big/main brand mark (login card · header · System Monitor) — NEUTRAL, not iDempiere's logo
  'favicon.png',          // tab/favicon (small bubble) — replaces the browser's default globe
  '../common/lib/sql-wasm.js',
  '../common/lib/sql-wasm.wasm',
  // §MANIFEST:END precache
];

// §GUARANTEE (OFFLINE_HUB_SW_SCOPE_GAP.md): the whole set a chosen offline device holds; the list is written here by gen_manifest --sw.
const OFFLINE_SET = [];

// §FIRST-VISIT (OFFLINE_HUB_SW_SCOPE_GAP.md): keep what the page loaded before this worker controlled it (message KEEP_LOADED).
importScripts('../common/sw_backfill.js');

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.all(
        [...PRECACHE_ASSETS, ...LOCAL_LIBS].map(url =>
          cache.add(url).catch(err => console.warn('§SW_PRECACHE_SKIP', url, err.message))
        )
      )
    ).then(() => self.OfflineSet.onInstall([...PRECACHE_ASSETS, ...LOCAL_LIBS]))   // §GUARANTEE: a chosen device takes a version only whole
  );
  // SYSTEM_ADMIN_LANE §6 — GATED RELEASES (no auto-adopt-latest). We DON'T skipWaiting() here: a new deploy
  // installs but STAYS in `waiting` until the System admin clicks Apply in the Release page (→ SKIP_WAITING
  // message below). The running app therefore stays on its release until updated on purpose — a release/update
  // surface iDempiere has no in-app equivalent of. First-ever install still activates immediately (no prior
  // worker to supersede), so a cold visit is unaffected; only UPDATES wait. W-PLUGIN-RELEASE.
});

self.addEventListener('activate', (event) => {
  // Purge ONLY this app's old caches (prefix-scoped) — never touch the BIM viewer's caches.
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys
        .filter(k => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME)
        .map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

const _PRECACHE_SET = new Set(PRECACHE_ASSETS);

// ── MEDIA CACHE (POS_PLUGIN_LOCAL_FIRST §31/§32.1): product pictures live on the device's DISK (Cache Storage), never in the twin's heap DB.
// UNVERSIONED name that does not start with CACHE_PREFIX, so `activate` (which purges only CACHE_PREFIX caches) keeps it across deploys.
// CORS responses only (status 200): an opaque response (cross-origin no-cors <img>) has an unknowable, quota-padded size and is never stored.
const MEDIA_CACHE = 'erp-media-v1', MEDIA_INDEX = 'https://media-index.invalid/index.json';
function isMediaReq(request) {
  if (request.mode !== 'cors' || request.destination !== 'image') return false;
  try { return new URL(request.url).origin !== self.location.origin; } catch (e) { return false; }
}
async function mediaIndex(c) { const r = await c.match(MEDIA_INDEX); return r ? await r.json() : {}; }
async function mediaIndexSave(c, idx) { await c.put(MEDIA_INDEX, new Response(JSON.stringify(idx), { headers: { 'Content-Type': 'application/json' } })); }
async function mediaPut(c, url, resp) {                // returns bytes stored; refuses anything that is not a real CORS 200
  if (!resp || resp.type !== 'cors' || resp.status !== 200) return 0;
  const bytes = (await resp.clone().arrayBuffer()).byteLength;
  await c.put(url, resp);
  const idx = await mediaIndex(c); idx[url] = { bytes: bytes, t: Date.now() }; await mediaIndexSave(c, idx);
  return bytes;
}
function mediaFetch(request) {                         // cache-first on disk; a miss goes to the network once and is stored
  return caches.open(MEDIA_CACHE).then(c => c.match(request.url).then(hit => {
    if (hit) return hit;
    return fetch(request).then(resp => { const keep = resp.clone(); mediaPut(c, request.url, keep).catch(() => {}); return resp; })
      .catch(() => new Response('', { status: 503, statusText: 'Offline' }));
  }));
}
// prefetch ONLY the urls not yet cached, then evict: anything not in `urls` (product gone / URL changed), then oldest-first down to capMb.
async function mediaPrefetch(urls, capMb) {
  const c = await caches.open(MEDIA_CACHE), idx = await mediaIndex(c), live = new Set(urls); let fetched = 0, skipped = 0, refused = 0;
  for (const u of urls) {
    if (idx[u]) { skipped++; continue; }
    try { const r = await fetch(u, { mode: 'cors' }); const b = await mediaPut(c, u, r); if (b) fetched++; else refused++; } catch (e) { refused++; }
  }
  const cur = await mediaIndex(c); let evicted = 0;
  for (const u of Object.keys(cur)) if (!live.has(u)) { await c.delete(u); delete cur[u]; evicted++; }
  let total = Object.keys(cur).reduce((a, u) => a + cur[u].bytes, 0); const cap = (capMb || 50) * 1048576;
  for (const u of Object.keys(cur).sort((a, b) => cur[a].t - cur[b].t)) { if (total <= cap) break; total -= cur[u].bytes; await c.delete(u); delete cur[u]; evicted++; }
  await mediaIndexSave(c, cur);
  return { fetched: fetched, skipped: skipped, refused: refused, evicted: evicted, files: Object.keys(cur).length, bytes: total };
}
async function mediaStats() { const idx = await mediaIndex(await caches.open(MEDIA_CACHE)); const k = Object.keys(idx); return { files: k.length, bytes: k.reduce((a, u) => a + idx[u].bytes, 0) }; }

function isNetworkFirst(url) {
  var base = url.split('?')[0];
  if (base.includes('/lib/')) return false;
  for (const cdn of CDN_ASSETS) { if (url === cdn || base === cdn) return false; }
  var filename = base.split('/').pop();
  if (_PRECACHE_SET.has(filename)) return false;
  if (base.endsWith('.html') || base.endsWith('.js')) return true;
  return false;
}

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (event.request.method !== 'GET') return;
  // TEAMWORK_FRAMEWORK §13.1 (W1): a request that says cache:'no-store'/'reload' (the comm layer's pipe reads) must never be answered from a cache —
  // cacheFirst keys on the URL WITHOUT its query, so two list?prefix=… reads would otherwise get the same stale answer.
  if (event.request.cache === 'no-store' || event.request.cache === 'reload') return;
  if (isMediaReq(event.request)) { event.respondWith(mediaFetch(event.request)); return; }   // §31 pictures: disk, CORS only
  if (url.split('?')[0].endsWith('.db')) return;   // ad_seed.db handled by the page directly
  if (event.request.mode === 'navigate') { event.respondWith(staleWhileRevalidate(event.request)); return; }
  if (isNetworkFirst(url)) { event.respondWith(networkFirst(event.request)); return; }
  event.respondWith(cacheFirst(event.request));
});

function networkFirst(request) {
  var cacheUrl = request.url.split('?')[0];
  return fetch(request)
    .then(resp => {
      if (resp && resp.status === 200) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(cacheUrl, clone));
      }
      return resp;
    })
    .catch(() => caches.match(cacheUrl).then(r => {
      if (r) return r;
      if (cacheUrl.endsWith('.js')) return new Response('', { status: 503 });
      return new Response('<h1>Offline</h1><p>Open the ERP after a first online visit.</p>',
        { headers: { 'Content-Type': 'text/html' } });
    }));
}

// staleWhileRevalidate — serve the cached document INSTANTLY (no network wait) while refreshing the cache
// in the background. Used for navigations so the init-bubble shell paints immediately on a warm load
// instead of awaiting the HTML over the network (ERP_INIT_BUBBLE_INSTANT.md). First-ever visit (no cache)
// awaits the network. Query is stripped for the cache key (the precached 'erp.html'/'idempiere.html' shell),
// so deep-links (?window=…) still hit the cached shell and the page reads its own params at runtime.
function staleWhileRevalidate(request) {
  var cacheUrl = request.url.split('?')[0];
  var revalidate = fetch(request).then(resp => {
    if (resp && resp.status === 200) {
      const clone = resp.clone();
      caches.open(CACHE_NAME).then(c => c.put(cacheUrl, clone));
    }
    return resp;
  }).catch(() => null);
  return caches.match(cacheUrl).then(cached => {
    if (cached) return cached;   // instant — background revalidate already in flight
    return revalidate.then(r => r || caches.match(cacheUrl)).then(r => r ||
      new Response('<h1>Offline</h1><p>Open the ERP after a first online visit.</p>',
        { headers: { 'Content-Type': 'text/html' } }));
  });
}

function cacheFirst(request) {
  var cacheUrl = request.url.split('?')[0];
  return caches.match(cacheUrl).then(cached => cached || caches.match(request)).then(cached => {
    if (cached) return cached;
    return fetch(request).then(resp => {
      if (!resp || resp.status !== 200) return resp;
      const clone = resp.clone();
      caches.open(CACHE_NAME).then(c => c.put(cacheUrl, clone));
      return resp;
    }).catch(() => new Response('', { status: 503, statusText: 'Offline' }));
  });
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'MEDIA_PREFETCH') { const p = mediaPrefetch(event.data.urls || [], event.data.capMb).then(r => { if (event.ports && event.ports[0]) event.ports[0].postMessage(r); }); if (event.waitUntil) event.waitUntil(p); }
  if (event.data && event.data.type === 'MEDIA_STATS') { const p = mediaStats().then(r => { if (event.ports && event.ports[0]) event.ports[0].postMessage(r); }); if (event.waitUntil) event.waitUntil(p); }
  if (event.data && event.data.type === 'GET_PRECACHE') {
    event.ports[0].postMessage({ assets: PRECACHE_ASSETS, libs: LOCAL_LIBS, version: CACHE_VERSION });
  }
});
