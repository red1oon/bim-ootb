// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LF-REPORT (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-PROCDLG SLICE 2 part B). READ THE LOG: §REPORT_RUN.
// ad_report.js: a report process run from the dictionary alone: AD_Process -> AD_ReportView -> its table or view, restricted by the parameters, through a print format, into the one viewer (report_overlay.js foldTab).
//   Ports org.compiere.print.ReportEngine.get :1151-1310 (which view, which format), org.compiere.model.MQuery.get :69-396 with Restriction.getSQL (the parameters as conditions) and DataEngine.getPrintData :174 +
//   getPrintDataInfo's WHERE / ORDER BY :716-792. No report, view or table is named here. A format is made by ad_printformat.js, a view created by ad_report_views.js; both are loaded with this file.
(function (root) {
  'use strict';
  var MULTI = { 200161: 1, 200162: 1, 200163: 1 }, LOOKUP = { 17: 1, 18: 1, 19: 1, 21: 1, 25: 1, 30: 1, 31: 1, 35: 1 };   // DisplayType: the Chosen Multiple Selection kinds; what DataEngine joins and orders by its text
  function lit(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
  function has(v) { return v != null && v !== ''; }

  // source(host, processId) -> what the report reads: { reportViewId, where, orderBy, tableId, table, level, formatId, formatClient } | null (no report view and no print format)
  function source(host, processId) {
    var C = Number(host.clientId) || 0, P = Number(processId);
    var r = host.rows('SELECT rv.ad_reportview_id AS reportviewid, rv.whereclause AS w, rv.orderbyclause AS ob, t.ad_table_id AS tableid, t.tablename AS tn, t.accesslevel AS lvl, pf.ad_printformat_id AS pf, pf.ad_client_id AS pc FROM ad_process p JOIN ad_reportview rv ON rv.ad_reportview_id=p.ad_reportview_id ' +
      "JOIN ad_table t ON t.ad_table_id=rv.ad_table_id LEFT JOIN ad_printformat pf ON pf.ad_reportview_id=p.ad_reportview_id AND pf.isactive='Y' AND pf.ad_client_id IN (0," + C + ') WHERE p.ad_process_id=' + P + ' ORDER BY pf.ad_client_id DESC, pf.isdefault DESC, pf.ad_printformat_id')[0] ||
      host.rows('SELECT 0 AS reportviewid, NULL AS w, NULL AS ob, t.ad_table_id AS tableid, t.tablename AS tn, t.accesslevel AS lvl, pf.ad_printformat_id AS pf, ' + C + ' AS pc FROM ad_process p JOIN ad_printformat pf ON pf.ad_printformat_id=p.ad_printformat_id JOIN ad_table t ON t.ad_table_id=pf.ad_table_id WHERE p.ad_process_id=' + P)[0];
    return r ? { reportViewId: Number(r.reportviewid), where: r.w || null, orderBy: r.ob || null, tableId: Number(r.tableid), table: String(r.tn), level: r.lvl, formatId: r.pf == null ? null : Number(r.pf), formatClient: r.pc == null ? null : Number(r.pc) } : null;
  }

  // conditions(host, src, paras): paras = AD_PInstance_Para rows (AdProcess.paramsToParas) -> { sql: [..], said: [{ name, text }] }: a parameter that is no column of the view is said on the report and restricts nothing
  function conditions(host, src, paras) {
    var cols = {}, meta = {}, out = { sql: [], said: [] };
    host.rows("SELECT columnname AS c, columnsql AS s FROM ad_column WHERE isactive='Y' AND ad_table_id=" + src.tableId).forEach(function (r) { cols[String(r.c).toLowerCase()] = r.s ? String(r.s) : src.table + '.' + r.c; });
    host.rows("SELECT columnname AS c, name AS n, isrange AS r, ad_reference_id AS ref FROM ad_process_para WHERE isactive='Y' AND ad_process_id=" + Number(src.processId)).forEach(function (r) { meta[String(r.c).toLowerCase()] = r; });
    paras.forEach(function (p) {
      var k = String(p.parametername).toLowerCase(), m = meta[k] || {}, col = cols[k], range = m.r === 'Y', ref = Number(m.ref), sql = null;
      out.said.push({ name: m.n || p.parametername, text: [p.info, p.info_to].filter(has).join(' - ') });
      if (!col) return;
      var both = function (a, b, q) { return a && b ? col + '>=' + q(a) + ' AND ' + col + '<=' + q(b) : null; };
      if (has(p.p_string)) {
        if (MULTI[ref]) { var list = String(p.p_string).split(',').map(function (x) { return x.trim(); }).filter(Boolean); sql = col + ' IN (' + list.map(function (x) { return /_ID$/i.test(p.parametername) && /^-?\d+$/.test(x) ? x : lit(x); }).join(',') + ')'; }
        else if (has(p.p_string_to)) sql = both(p.p_string, p.p_string_to, lit);
        else sql = p.p_string.indexOf('%') < 0 ? col + '=' + lit(p.p_string) : col + ' GLOB ' + lit(p.p_string.replace(/[\[*?]/g, '[$&]').replace(/%/g, '*').replace(/_/g, '?'));   // PostgreSQL's LIKE minds the case, SQLite's does not: GLOB does
      } else if (p.p_number != null || p.p_number_to != null) {
        if (p.p_number_to == null) sql = col + (range ? '>=' : '=') + Number(p.p_number); else if (p.p_number == null) sql = col + '<=' + Number(p.p_number_to); else sql = col + '>=' + Number(p.p_number) + ' AND ' + col + '<=' + Number(p.p_number_to);
      } else if (has(p.p_date) || has(p.p_date_to)) {   // a date is compared by its day, a date with time as it stands
        var n = ref === 16 ? 19 : 10, c = 'substr(' + col + ',1,' + n + ')', d = function (x) { return lit(String(x).slice(0, n)); };
        if (!has(p.p_date_to)) sql = c + (range ? '>=' : '=') + d(p.p_date); else if (!has(p.p_date)) sql = c + '<=' + d(p.p_date_to); else sql = c + '>=' + d(p.p_date) + ' AND ' + c + '<=' + d(p.p_date_to);
      }
      if (sql) out.sql.push('(' + sql + ')');
    });
    return out;
  }

  // statement(host, src, cond): the rows' SQL: the parameters, the report view's own clause, what the role may read (MRole.addAccessSQL), and the view's order when the format has none
  function statement(host, src, cond, ordered) {
    var w = cond.sql.slice(); if (src.where) w.push('(' + src.where + ')');
    var a = host.access({ tableId: src.tableId, level: src.level, keyColumn: null, hasClient: true, hasOrg: true }); if (a) w.push(a);
    return 'SELECT * FROM ' + src.table + (w.length ? ' WHERE ' + w.join(' AND ') : '') + (!ordered && src.orderBy ? ' ORDER BY ' + src.orderBy : '');
  }

  // sorted: the format's order items by SortNo, a lookup by its text and a number as a number; PostgreSQL's places for an empty value (last, first when descending)
  function sorted(host, formatId, rows, show) {
    var by = host.rows('SELECT c.columnname AS c, c.ad_reference_id AS ref, c.ad_reference_value_id AS val, i.isdesc AS d FROM ad_printformatitem i JOIN ad_column c ON c.ad_column_id=i.ad_column_id WHERE i.ad_printformat_id=' + Number(formatId) + " AND i.isactive='Y' AND i.isorderby='Y' ORDER BY i.sortno, i.seqno");
    if (!by.length) return { rows: rows, n: 0 };
    var keyed = rows.map(function (r, i) { return { r: r, i: i, k: by.map(function (b) { var v = r[String(b.c).toLowerCase()]; if (v == null || v === '') return null; return LOOKUP[Number(b.ref)] ? String(show({ columnName: b.c, referenceId: b.ref, referenceValueId: b.val }, v)) : v; }) }; });
    keyed.sort(function (x, y) {
      for (var j = 0; j < by.length; j++) { var a = x.k[j], b = y.k[j], s = by[j].d === 'Y' ? -1 : 1; if (a === b) continue; if (a == null) return s; if (b == null) return -s;
        var c = typeof a === 'number' && typeof b === 'number' ? a - b : host.collate ? host.collate(String(a), String(b)) : String(a) < String(b) ? -1 : 1; if (c) return c * s; }
      return x.i - y.i;
    });
    return { rows: keyed.map(function (x) { return x.r; }), n: by.length };
  }

  // formatOf(host, src, chosen, title) -> Promise<format id | null>: the chosen one; else the view's own; else a copy of the System's for this tenant; else one made from the report view, stored as legacy stores it
  function formatOf(host, src, chosen, title) {
    if (chosen) return Promise.resolve(Number(chosen));
    if (src.formatId != null && src.formatClient === (Number(host.clientId) || 0)) return Promise.resolve(src.formatId);
    var PF = root.AdPrintFormat, made = src.formatId != null ? PF.copied(host, src.formatId) : PF.fromReportView(host, src.tableId, src.reportViewId, title); if (!made || !made.items.length) return Promise.resolve(null);
    return host.commitIds(PF.ops(host, made)).then(function (ids) { console.log('§PRINTFORMAT made for report view ' + src.reportViewId + ' how=' + (src.formatId != null ? 'copy of ' + src.formatId : 'from the view') + ' name=' + JSON.stringify(made.format.name) + ' items=' + made.items.length + ' id=' + (ids ? -Number(ids[0]) : 'none')); return ids ? -Number(ids[0]) : null; });
  }

  // run(host, proc, paras, opt) -> Promise<{ ok, message, table, formatId, rows, said }>: opt = { formatId, given } (given = the rows a report's class has already worked out)
  function run(host, proc, paras, opt) {
    opt = opt || {}; var src = source(host, proc.AD_Process_ID); if (!src) return Promise.resolve({ ok: false, message: 'Report Info NOT found' }); src.processId = proc.AD_Process_ID;
    if (!opt.given && !host.ensureView(src.table)) { console.log('§REPORT_RUN proc=' + proc.AD_Process_ID + ' table=' + src.table + ' not here'); return Promise.resolve({ ok: false, message: 'The view ' + src.table + ' of this report is not available here.' }); }
    return formatOf(host, src, opt.formatId, proc.name).then(function (fid) {
      if (fid == null) return { ok: false, message: 'No print format for ' + src.table };
      var cond = conditions(host, src, paras), n = Number((host.rows("SELECT COUNT(*) AS n FROM ad_printformatitem WHERE isactive='Y' AND isorderby='Y' AND ad_column_id IS NOT NULL AND ad_printformat_id=" + fid)[0] || {}).n), sql = opt.given ? null : statement(host, src, cond, n > 0), t0 = Date.now(), rows = opt.given || host.strict(sql), max = parseInt(host.config('GLOBAL_MAX_REPORT_RECORDS'), 10) || 100000;
      if (rows.length > max) return { ok: false, message: host.msg('ReportMaxRowsReached', 'Maximum number of rows reached').replace('{0}', max) };
      var s = sorted(host, fid, rows, host.show); console.log('§REPORT_RUN proc=' + proc.AD_Process_ID + ' table=' + src.table + ' format=' + fid + ' rows=' + rows.length + ' conditions=' + cond.sql.length + ' of ' + paras.length + ' order=' + s.n + ' ms=' + (Date.now() - t0));
      return { ok: true, table: src.table, tableId: src.tableId, formatId: fid, rows: s.rows, said: cond.said, sql: sql };
    });
  }
  var api = { source: source, conditions: conditions, statement: statement, sorted: sorted, formatOf: formatOf, run: run };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdReport = api;
})(typeof window !== 'undefined' ? window : globalThis);
