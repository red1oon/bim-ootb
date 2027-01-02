// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-WORK-SHEET (bim-compiler prompts/datacentre_cabling.md §A, step A3; Witness: erp/tests/witness_work_sheet.js). READ THE LOG: §WORK_SHEET_OVERLAY; the exit code is not the evidence.
// ad_work_sheet_overlay.js: the report "Work Order Day Sheet": what one contractor does on one day, out of his purchase order lines. Rows only, no code of its own: a view, AD_ReportView, AD_Process with two
//   questions, AD_PrintFormat, AD_Menu. It is run and printed by the generic report (ad_report.js, report_overlay.js), as legacy runs such rows with no class (ReportEngine.get :1151-1310).
// THE DAY of a line is a REQUEST on it (JOB = REQUEST): R_Request with AD_Table_ID 260 (C_OrderLine) + Record_ID, as the Requests button fills it in (MRequest.newRequest :1160-1205); DateStartPlan = the day,
//   AD_User_ID = the contractor's person. SalesRep_ID is not taken: legacy puts whoever types the Request there. Done and percent are the order line's (QtyDelivered), never typed.
// "Start Plan" is hidden in the stock Request window. It is shown the way an administrator of legacy does it, a Window Customization (AD_UserDef_Win / Tab / Field; MUserDefWin.getAll :104-134, GridFieldVO :118-138):
//   the stock AD_Field row is not touched. Legacy reads a customization of the login's own client only, so there is one a client; a client that has its own for that window keeps it, and is named.
// A boot OVERLAY and not a line of patches/ad_seed.db.sql (hashed into the Team BASE), as ad_site_task_overlay.js says. Fixed ids and UUs, the same on every device and in a later 2Pack; idempotent.
(function (global) {
  'use strict';
  function log(m) { try { console.log(m); } catch (e) {} }
  var NODE = typeof module !== 'undefined' && !!module.exports;
  var TS = '2027-01-01 00:00:00', TS2 = '2027-01-02 00:00:00', BY = 100, ID = 990101, VIEW = 'rv_worksheet';   // TS2: the rows of pack 13.1.4, which takes the rows of its own date only
  // one text for PostgreSQL and SQLite. A row = an order line and a day on which a Request on it is planned; two Requests of one line and day are one row, "+ n" says how many more persons there are.
  function text() { return "CREATE VIEW rv_worksheet AS SELECT ol.c_orderline_id, ol.ad_client_id, ol.ad_org_id, ol.isactive, ol.created, ol.createdby, ol.updated, ol.updatedby, o.c_order_id, o.c_bpartner_id, o.documentno, pj.name AS projectname," +
    " ol.line, ol.description, p.name AS productname, ol.qtyordered, ol.qtydelivered, (ol.qtyordered - ol.qtydelivered) AS qtytodeliver, u.uomsymbol," +
    " CASE WHEN ol.qtyordered <> 0 THEN round(100.0 * ol.qtydelivered / ol.qtyordered, 2) END AS percent, r.datestartplan," +
    " CASE WHEN d.persons > 1 THEN d.person || ' + ' || (d.persons - 1) ELSE d.person END AS contactname, CAST(NULL AS numeric) AS qtyentered, COALESCE(w.n, 0) AS lineswithoutday, " + (NODE ? require('./ad_bim_link_overlay.js') : global.AdBimLinkOverlay).LINE_URL + " AS url" +
    " FROM (SELECT q.record_id, date(q.datestartplan) AS planday, MIN(q.r_request_id) AS r_request_id, MIN(c.name) AS person, COUNT(DISTINCT c.ad_user_id) AS persons" +
    "  FROM r_request q LEFT JOIN ad_user c ON c.ad_user_id = q.ad_user_id WHERE q.ad_table_id = 260 AND q.isactive = 'Y' AND date(q.datestartplan) IS NOT NULL GROUP BY q.record_id, date(q.datestartplan)) d" +
    " JOIN r_request r ON r.r_request_id = d.r_request_id JOIN c_orderline ol ON ol.c_orderline_id = d.record_id AND ol.ad_client_id = r.ad_client_id JOIN c_order o ON o.c_order_id = ol.c_order_id" +
    " LEFT JOIN c_project pj ON pj.c_project_id = COALESCE(ol.c_project_id, o.c_project_id) LEFT JOIN m_product p ON p.m_product_id = ol.m_product_id LEFT JOIN c_uom u ON u.c_uom_id = ol.c_uom_id" +
    " LEFT JOIN (SELECT o2.ad_client_id, o2.c_bpartner_id, COUNT(*) AS n FROM c_order o2 JOIN c_orderline l2 ON l2.c_order_id = o2.c_order_id" +
    "  LEFT JOIN (SELECT DISTINCT q3.record_id FROM r_request q3 WHERE q3.ad_table_id = 260 AND q3.isactive = 'Y' AND date(q3.datestartplan) IS NOT NULL) q2 ON q2.record_id = l2.c_orderline_id" +
    "  WHERE o2.issotrx = 'N' AND o2.docstatus = 'CO' AND l2.isactive = 'Y' AND l2.qtyordered > l2.qtydelivered AND q2.record_id IS NULL GROUP BY o2.ad_client_id, o2.c_bpartner_id) w" +
    "  ON w.ad_client_id = o.ad_client_id AND w.c_bpartner_id = o.c_bpartner_id WHERE o.issotrx = 'N' AND o.docstatus IN ('CO', 'CL') AND ol.isactive = 'Y'"; }   // made when it is asked for: a page may read this file before ad_bim_link_overlay.js, which holds the address of a line in its model (url)
  function uu(prefix, id) { return prefix + ('000000000000' + id).slice(-12); }   // one prefix a table, the row's id at the end
  // the view's columns: [AD_Column_ID, AD_Element_ID (name and help are the element's), AD_Reference_ID, AD_Reference_Value_ID, length]
  var COLUMNS = [[990101, 561, 30, 271, 22], [990102, 102, 19, null, 22], [990103, 113, 19, null, 22], [990104, 348, 20, null, 1], [990105, 245, 16, null, 7], [990106, 246, 30, 110, 22], [990107, 607, 16, null, 7], [990108, 608, 30, 110, 22],
    [990109, 558, 30, null, 22], [990110, 187, 30, null, 22], [990111, 290, 10, null, 30], [990112, 2161, 10, null, 60], [990113, 439, 11, null, 10], [990114, 275, 14, null, 2000], [990115, 2659, 10, null, 255], [990116, 531, 29, null, 22],
    [990117, 528, 29, null, 22], [990118, 1250, 29, null, 22], [990119, 602, 10, null, 10], [990120, 951, 22, null, 22], [990121, 2901, 15, null, 7], [990122, 1839, 10, null, 60], [990123, 2589, 29, null, 22], [990124, ID, 11, null, 10],
    [990125, 983, 40, null, 2000, TS2]];
  // the sheet's columns: [AD_PrintFormatItem_ID, AD_Column_ID, heading, place, alignment, order, suppress repeats, barcode type, widest (points), date]. The address is printed as a QR (BarcodeElement): as text it breaks over several lines and nothing reads it
  var ITEMS = [[990101, 990112, 'Project', 10, 'L', 0, 'Y'], [990102, 990111, 'Order', 20, 'L', 10, 'Y'], [990103, 990113, 'Line', 30, 'T', 20, 'N'], [990104, 990114, 'Tag', 40, 'L', 0, 'N'], [990105, 990115, 'Step', 50, 'L', 0, 'N'],
    [990106, 990116, 'Ordered', 60, 'T', 0, 'N'], [990107, 990117, 'Done so far', 70, 'T', 0, 'N'], [990108, 990118, 'Left', 80, 'T', 0, 'N'], [990109, 990119, 'Unit', 90, 'L', 0, 'N'], [990110, 990120, 'Percent', 100, 'T', 0, 'N'],
    [990111, 990122, 'Person', 110, 'L', 0, 'N'], [990112, 990123, 'Done today', 120, 'T', 0, 'N'], [990113, 990124, 'Lines without a day', 130, 'T', 0, 'Y'],
    [990114, 990125, 'Model', 140, 'L', 0, 'N', 'QRC', 60, TS2]];
  var NAME = 'Work Order Day Sheet', ABOUT = 'What one contractor does on one day: the lines of his purchase orders planned for that day, with what is done and what is left';
  // The values are those legacy's own rows hold after a Pack In (W-PACK-DAYSHEET): AD_Table.Processing N, AD_Column.IsSyncDatabase Y, AD_Process.IsServerProcess empty (its AD_Column is inactive, so it is never written).
  // [table, its key, what is there, statement, rows: [id, UU prefix, values, date when not TS]]: literal statements, two a table (the code dictionary reads them)
  var ROWS = [
    ['ad_element', 'ad_element_id', "SELECT ad_element_id, ad_element_uu FROM ad_element WHERE ad_element_id BETWEEN 990101 AND 990124 OR ad_element_uu LIKE '78f4286d-9089-4458-94a1-%'", "INSERT INTO ad_element (ad_element_id, ad_element_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, columnname, entitytype, name, printname, description) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, 'LinesWithoutDay', 'U', 'Lines without a day', 'Lines without a day', 'Lines of this contractor''s completed purchase orders that are not finished and have no planned day')",
      [[ID, '78f4286d-9089-4458-94a1-', []]]],
    ['ad_table', 'ad_table_id', "SELECT ad_table_id, ad_table_uu FROM ad_table WHERE ad_table_id BETWEEN 990101 AND 990124 OR ad_table_uu LIKE '460f7c8f-53b8-41ce-8583-%'", "INSERT INTO ad_table (ad_table_id, ad_table_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, name, description, tablename, isview, accesslevel, entitytype, loadseq, issecurityenabled, isdeleteable, ishighvolume, ischangelog, replicationtype, iscentrallymaintained, isshowindrilloptions, ispartition, processing) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, ?, ?, 'RV_WorkSheet', 'Y', '3', 'U', 0, 'N', 'N', 'N', 'N', 'L', 'Y', 'N', 'N', 'N')",
      [[ID, '460f7c8f-53b8-41ce-8583-', [NAME, ABOUT]]]],
    ['ad_column', 'ad_column_id', "SELECT ad_column_id, ad_column_uu FROM ad_column WHERE ad_column_id BETWEEN 990101 AND 990125 OR ad_column_uu LIKE '3ff680af-74f0-45a1-a3c3-%'", "INSERT INTO ad_column (ad_column_id, ad_column_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, name, description, help, columnname, ad_element_id, version, entitytype, ad_table_id, ad_reference_id, ad_reference_value_id, fieldlength, iskey, isparent, ismandatory, defaultvalue, isupdateable, isidentifier, seqno, istranslated, isencrypted, isselectioncolumn, issyncdatabase, isalwaysupdateable, isautocomplete, isallowlogging, isallowcopy, istoolbarbutton, issecure, fkconstrainttype, ishtml, ispartitionkey) " +
      "SELECT ?, ?, 0, 0, 'Y', ?, ?, ?, ?, e.name, e.description, e.help, e.columnname, e.ad_element_id, 0, 'U', 990101, ?, ?, ?, 'N', 'N', ?, ?, 'N', 'N', 0, 'N', 'N', 'N', 'Y', 'N', 'N', 'Y', 'N', 'N', 'N', 'N', 'N', 'N' FROM ad_element e WHERE e.ad_element_id = ?",
      COLUMNS.map(function (c) { var yn = c[2] === 20; return [c[0], '3ff680af-74f0-45a1-a3c3-', [c[2], c[3], c[4], yn ? 'Y' : 'N', yn ? (c[1] === 348 ? 'Y' : 'N') : null, c[1]], c[5]]; })],   // a Yes-No column is mandatory with a default, IsActive's is Y (MColumn.beforeSave :582-590)
    ['ad_reportview', 'ad_reportview_id', "SELECT ad_reportview_id, ad_reportview_uu FROM ad_reportview WHERE ad_reportview_id BETWEEN 990101 AND 990124 OR ad_reportview_uu LIKE 'be855cc7-9ee2-4b04-9a83-%'", "INSERT INTO ad_reportview (ad_reportview_id, ad_reportview_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, name, description, ad_table_id, entitytype) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, 'RV_WorkSheet', ?, 990101, 'U')",
      [[ID, 'be855cc7-9ee2-4b04-9a83-', [ABOUT]]]],
    ['ad_printformat', 'ad_printformat_id', "SELECT ad_printformat_id, ad_printformat_uu FROM ad_printformat WHERE ad_printformat_id BETWEEN 990101 AND 990124 OR ad_printformat_uu LIKE 'a3f47093-92c9-465b-8037-%'", "INSERT INTO ad_printformat (ad_printformat_id, ad_printformat_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, name, description, istablebased, isform, ad_table_id, ad_reportview_id, ad_printpaper_id, ad_printcolor_id, ad_printfont_id, ad_printtableformat_id, isstandardheaderfooter, headermargin, footermargin, isdefault, isbreakpageperrecord) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, ?, ?, 'Y', 'N', 990101, 990101, 102, 100, 130, 100, 'Y', 0, 0, 'Y', 'N')",
      [[ID, 'a3f47093-92c9-465b-8037-', [NAME, ABOUT]]]],
    ['ad_printformatitem', 'ad_printformatitem_id', "SELECT ad_printformatitem_id, ad_printformatitem_uu FROM ad_printformatitem WHERE ad_printformatitem_id BETWEEN 990101 AND 990124 OR ad_printformatitem_uu LIKE '22a2edf4-301e-466c-bdee-%'", "INSERT INTO ad_printformatitem (ad_printformatitem_id, ad_printformatitem_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_printformat_id, ad_column_id, name, printname, seqno, fieldalignmenttype, sortno, isorderby, issuppressrepeats, isprinted, printareatype, printformattype, isrelativeposition, isnextline, xspace, yspace, xposition, yposition, barcodetype, maxwidth, isheightoneline, maxheight, linealignmenttype, isgroupby, ispagebreak, issummarized, imageisattached, isaveraged, iscounted, issetnlposition, issuppressnull, isfixedwidth, isnextpage, ismincalc, ismaxcalc, isrunningtotal, isvariancecalc, isdeviationcalc, isfilledrectangle, linewidth, arcdiameter, shapetype, iscentrallymaintained, isimagefield, isdesc, isprintbarcodetext, isprintinstanceattributes, scalefactor) " +
      "VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, 990101, ?, ?, ?, ?, ?, ?, ?, ?, 'Y', 'C', 'F', 'Y', 'N', 0, 0, 0, 0, ?, ?, 'N', 0, 'X', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 1, 0, 'N', 'N', 'N', 'N', ?, 'N', 1)",
      ITEMS.map(function (i) { return [i[0], '22a2edf4-301e-466c-bdee-', [i[1], i[2], i[2], i[3], i[4], i[5], i[5] ? 'Y' : 'N', i[6], i[7] || null, i[8] || 0, i[7] ? 'N' : 'Y'], i[9]]; })],
    ['ad_process', 'ad_process_id', "SELECT ad_process_id, ad_process_uu FROM ad_process WHERE ad_process_id BETWEEN 990101 AND 990124 OR ad_process_uu LIKE '30eb6499-ffc8-4f9f-a816-%'", "INSERT INTO ad_process (ad_process_id, ad_process_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, value, name, description, help, accesslevel, entitytype, isreport, isdirectprint, ad_reportview_id, statistic_count, statistic_seconds, isbetafunctionality, showhelp, allowmultipleexecution) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, 'RV_WorkSheet', ?, ?, ?, '3', 'U', 'Y', 'N', 990101, 0, 0, 'N', 'Y', 'P')",
      [[ID, '30eb6499-ffc8-4f9f-a816-', [NAME, ABOUT, 'A line is on the sheet of a day when a Request on that order line has its Start Plan on that day (Requests button of the Purchase Order line). Done so far is what was received on the line.']]]],
    ['ad_process_para', 'ad_process_para_id', "SELECT ad_process_para_id, ad_process_para_uu FROM ad_process_para WHERE ad_process_para_id BETWEEN 990101 AND 990124 OR ad_process_para_uu LIKE '21f1d858-a5a2-46f1-9e43-%'", "INSERT INTO ad_process_para (ad_process_para_id, ad_process_para_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_process_id, name, description, seqno, ad_reference_id, ad_reference_value_id, columnname, ad_element_id, defaultvalue, iscentrallymaintained, fieldlength, ismandatory, isrange, entitytype, isencrypted, isautocomplete, daterangeoption, isshownegatebutton) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, 990101, ?, ?, ?, ?, ?, ?, ?, ?, 'N', 0, 'Y', 'N', 'U', 'N', 'N', 'D', 'N')",
      [[990101, '21f1d858-a5a2-46f1-9e43-', ['Contractor', 'The business partner of the purchase order', 10, 18, 192, 'C_BPartner_ID', 187, null]], [990102, '21f1d858-a5a2-46f1-9e43-', ['Day', 'The day the lines are planned for', 20, 15, null, 'DateStartPlan', 2901, '@#Date@']]]],
    ['ad_menu', 'ad_menu_id', "SELECT ad_menu_id, ad_menu_uu FROM ad_menu WHERE ad_menu_id BETWEEN 990101 AND 990124 OR ad_menu_uu LIKE '38644043-9981-4420-9bc1-%'", "INSERT INTO ad_menu (ad_menu_id, ad_menu_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, name, description, issummary, issotrx, isreadonly, action, ad_process_id, entitytype, iscentrallymaintained) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, ?, ?, 'N', 'N', 'N', 'R', 990101, 'U', 'Y')",
      [[ID, '38644043-9981-4420-9bc1-', [NAME, ABOUT]]]],
    ['ad_treenodemm', 'node_id', "SELECT node_id, ad_treenodemm_uu FROM ad_treenodemm WHERE node_id BETWEEN 990101 AND 990124 OR ad_treenodemm_uu LIKE '08ef2f54-ae0b-4264-9dcb-%'", "INSERT INTO ad_treenodemm (node_id, ad_treenodemm_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_tree_id, parent_id, seqno) VALUES (?, ?, 0, 0, 'Y', ?, ?, ?, ?, 10, 160, 13)",   // Project Management, after its last report
      [[ID, '08ef2f54-ae0b-4264-9dcb-', []]]]
  ];
  function q(db, sql, p) { var r = db.exec(sql, p || []); return r.length ? r[0].values : []; }
  function view(db) {   // -> 'present' | 'created' | why not; an older text of it is replaced
    var SQL = text(), was = q(db, "SELECT sql FROM sqlite_master WHERE type='view' AND lower(name)='rv_worksheet'")[0]; if (was && was[0] === SQL) return 'present';
    try { db.run('DROP VIEW IF EXISTS rv_worksheet'); db.run(SQL); db.exec('SELECT * FROM rv_worksheet LIMIT 0'); return 'created'; }
    catch (e) { db.run('DROP VIEW IF EXISTS rv_worksheet'); return 'does not resolve: ' + e.message; }
  }
  // MProcess.afterSave :515-524: a new process gives every role that is not manual its access row, with the role's own client and organisation (MProcessAccess :89-96). Its key carries ':role:', as the rows a plugin stages:
  //   ad_role_access_overlay.js, which runs after this, does not count such a row, so a role that was never given anything still gets all it is due.
  function access(db) {
    db.run("INSERT INTO ad_process_access (ad_process_id, ad_role_id, ad_client_id, ad_org_id, isactive, isreadwrite, created, createdby, updated, updatedby, ad_process_access_uu) SELECT 990101, r.ad_role_id, r.ad_client_id, r.ad_org_id, 'Y', 'Y', ?, ?, ?, ?, '30eb6499-ffc8-4f9f-a816-000000990101:role:' || r.ad_role_id FROM ad_role r " +
      "WHERE r.ismanual = 'N' AND NOT EXISTS (SELECT 1 FROM ad_process_access a WHERE a.ad_process_id = 990101 AND a.ad_role_id = r.ad_role_id)", [TS, BY, TS, BY]);
    return Number(q(db, 'SELECT COUNT(*) FROM ad_process_access WHERE ad_process_id = 990101')[0][0]);
  }
  // the Request window of the Requests button (232, its tab 402): the field 201897 "Start Plan" shown after Close Date, for everybody of the client
  function customise(db) {
    var out = { added: 0, present: 0, kept: [] };
    q(db, 'SELECT ad_client_id FROM ad_client WHERE ad_client_id > 0 ORDER BY ad_client_id').forEach(function (c) {
      var client = Number(c[0]), id = 990100000 + client, have = q(db, 'SELECT ad_userdef_win_id FROM ad_userdef_win WHERE ad_client_id = ? AND ad_window_id = 232', [client]);
      if (have.length) { if (have.some(function (h) { return Number(h[0]) === id; })) out.present++; else out.kept.push(client); return; }
      var v = function (prefix) { return [id, uu(prefix, client), client, TS, BY, TS, BY]; };
      db.run("INSERT INTO ad_userdef_win (ad_userdef_win_id, ad_userdef_win_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_window_id, isdefault, isreadonly, isuserupdateable) VALUES (?, ?, ?, 0, 'Y', ?, ?, ?, ?, 232, 'N', 'N', 'N')", v('4905e465-256e-4141-8f78-'));
      db.run("INSERT INTO ad_userdef_tab (ad_userdef_tab_id, ad_userdef_tab_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_userdef_win_id, ad_tab_id, ismultirowonly) VALUES (?, ?, ?, 0, 'Y', ?, ?, ?, ?, ?, 402, 'N')", v('6a62ea40-f2f5-4166-98cd-').concat(id));
      db.run("INSERT INTO ad_userdef_field (ad_userdef_field_id, ad_userdef_field_uu, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, ad_userdef_tab_id, ad_field_id, isdisplayed, seqno, displaylength, sortno, seqnogrid) VALUES (?, ?, ?, 0, 'Y', ?, ?, ?, ?, ?, 201897, 'Y', 335, 0, 0, 0)", v('4598ab72-2f0c-4ce9-a59a-').concat(id));
      out.added++;
    });
    return out;
  }
  // ensure(db) - a sql.js Database. Returns { view, added, present, skipped, roles, windows }. A row is added only when neither its id nor its UU is there. Idempotent.
  function ensure(db) {
    var o = { view: view(db), added: 0, present: 0, skipped: 0, roles: null, windows: null };
    if (/^does not/.test(o.view)) { log('§WORK_SHEET_OVERLAY view ' + o.view + ': no row added'); return o; }   // a report that cannot be read is not offered
    ROWS.forEach(function (t) {
      var ids = {}, uus = {};
      try { q(db, t[2]).forEach(function (x) { ids[x[0]] = 1; uus[x[1]] = 1; }); }   // one reading a table: 24 columns asked one by one took a tenth of a second at every start
      catch (e) { o.skipped += t[4].length; log('§WORK_SHEET_OVERLAY ' + t[0] + ' skipped: ' + (e && e.message)); return; }
      t[4].forEach(function (r) {
        var u = uu(r[1], r[0]); if (ids[r[0]] || uus[u]) { o.present++; return; }
        try { db.run(t[3], [r[0], u, r[3] || TS, BY, r[3] || TS, BY].concat(r[2])); o.added++; if (t[0] === 'ad_process') o.roles = access(db); }
        catch (e) { o.skipped++; log('§WORK_SHEET_OVERLAY ' + t[0] + ' ' + r[0] + ' skipped: ' + (e && e.message)); }
      });
    });
    try { o.windows = customise(db); } catch (e) { o.skipped++; log('§WORK_SHEET_OVERLAY window customisation skipped: ' + (e && e.message)); }
    var w = o.windows || { added: 0, present: 0, kept: [] };
    log('§WORK_SHEET_OVERLAY view=' + o.view + ' added=' + o.added + ' present=' + o.present + ' skipped=' + o.skipped + ' roles=' + (o.roles == null ? 'as they were' : o.roles) + ' request_window_customised=' + w.added + ' present=' + w.present +
      ' left_as_the_client_has_it=' + (w.kept.join(',') || 'none') + ' (boot overlay, outside the team base hash)');
    return o;
  }
  var API = { ensure: ensure, VIEW: VIEW, get SQL() { return text(); }, ROWS: ROWS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else global.AdWorkSheetOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
