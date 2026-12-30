// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_printformat.js — which print formats a tab may use, and the ones the Report button MAKES (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-TOOLBARFEAT; Witness W-LF-TOOLBARFEAT, erp/tests/witness_lf_toolbarfeat.js:
//   READ THE LOG). A port of org.compiere.print.MPrintFormat.getAccessiblePrintFormats :1330-1391, copyToClient :1137-1170, createFromTable :728-797 + createItems :911-1006, createFromGridLayout :549-683, setUniqueName :880-903
//   and MPrintFormatItem.createFromColumn :521-615 / createFromGridField :624-690 / setInitialDefaults :84-127. No table is named but the dictionary's own. Rows in, signed-op rows out: nothing is written here.
//   host = { rows(sql) -> [{col:value}] lower-cased, over the tip; clientId; std (stdDefaults of a create); msg(value, english) -> AD_Message text; stamp() -> 'yyyyMMddHHmmss'; collate(a, b) (the database's text order, optional) }
(function (root) {
  'use strict';
  var NEW = -1;   // ReportAction.getPrintFormats: the key of "** New Report **"
  function lit(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
  function num(v) { return v == null || v === '' || isNaN(Number(v)) ? null : Number(v); }
  function nullsLast(a, b) { a = num(a); b = num(b); return a === b ? 0 : a == null ? 1 : b == null ? -1 : a - b; }   // PostgreSQL's ORDER BY ... ASC
  function textOrder(host) { return host.collate || function (a, b) { a = String(a); b = String(b); return a < b ? -1 : a > b ? 1 : 0; }; }
  // accessible(host, tableId, windowId) -> { list: [{id, name}], copy: the other tenant's format to copy | null, make: true when none exists } — the list as it stands BEFORE anything is made
  function accessible(host, tableId, windowId) {
    var C = Number(host.clientId) || 0, txt = textOrder(host);
    var rows = host.rows('SELECT ad_printformat_id AS id, name, ad_client_id AS c, isdefault AS d, isform FROM ad_printformat WHERE ad_table_id=' + Number(tableId) + " AND istablebased='Y' AND isactive='Y' AND ad_client_id IN (0," + C + ')' +
      (Number(windowId) > 0 ? ' AND (ad_window_id=' + Number(windowId) + ' OR ad_window_id IS NULL)' : ''));
    rows.sort(function (a, b) { return Number(b.c) - Number(a.c) || (a.d === b.d ? 0 : a.d === 'Y' ? -1 : 1) || txt(a.name, b.name); });   // :1355 ORDER BY AD_Client_ID DESC, IsDefault DESC, Name
    var own = rows.filter(function (r) { return Number(r.c) === C; });
    return { list: own.map(function (r) { return { id: Number(r.id), name: String(r.name) }; }), copy: own.length ? null : rows[0] || null, make: !rows.length };
  }
  function translate(host, col) { var r = host.rows('SELECT name FROM ad_element WHERE upper(columnname)=' + lit(String(col).toUpperCase()))[0]; return r && r.name ? String(r.name).trim() : host.msg(col, col); }   // Msg.translate: the element, else the message, else the text itself
  function uniqueName(host, base) {
    var C = Number(host.clientId) || 0, has = function (n) { return Number(host.rows('SELECT COUNT(*) AS n FROM ad_printformat WHERE ad_client_id=' + C + ' AND name=' + lit(n))[0].n) > 0; };
    return has(base) ? base + '_' + host.stamp() : base;
  }
  // the new format's own row: everything a fresh AD_PrintFormat holds (the model's initial defaults and the column defaults, as the running legacy stores it)
  function header(host, tableId) {
    var C = Number(host.clientId) || 0, t = host.rows('SELECT tablename AS n FROM ad_table WHERE ad_table_id=' + Number(tableId))[0]; if (!t) return null;
    // one literal statement per table (the code dictionary reads them): the default of the tenant, else the System's
    var one = function (r) { return r[0] ? Number(r[0].id) : null; };
    var paper = one(host.rows("SELECT ad_printpaper_id AS id FROM ad_printpaper WHERE isdefault='Y' AND ad_client_id IN (0," + C + ') ORDER BY ad_client_id DESC'));
    var color = one(host.rows("SELECT ad_printcolor_id AS id FROM ad_printcolor WHERE isdefault='Y' AND ad_client_id IN (0," + C + ') ORDER BY ad_client_id DESC'));
    var font = one(host.rows("SELECT ad_printfont_id AS id FROM ad_printfont WHERE isdefault='Y' AND ad_client_id IN (0," + C + ') ORDER BY ad_client_id DESC'));
    var key = t.n + '_ID', base = key; if (key !== 'T_Report_ID') { base = translate(host, key); if (base === key) base = translate(host, t.n); }
    var f = { ad_client_id: C, ad_org_id: 0, isactive: 'Y', name: uniqueName(host, base), istablebased: 'Y', isform: 'N', ad_table_id: Number(tableId), ad_printpaper_id: paper, ad_printcolor_id: color, ad_printfont_id: font,
      isstandardheaderfooter: 'Y', headermargin: 0, footermargin: 0, isdefault: 'N', isbreakpageperrecord: 'Y' };
    return f.ad_printpaper_id && f.ad_printcolor_id && f.ad_printfont_id ? f : null;   // :781 "No info found" -> no format
  }
  function blankItem(C) {
    return { ad_client_id: C, ad_org_id: 0, isactive: 'Y', printareatype: 'C', printformattype: 'F', isrelativeposition: 'Y', isnextline: 'N', xspace: 0, yspace: 0, xposition: 0, yposition: 0, maxwidth: 0, isheightoneline: 'N', maxheight: 0, linealignmenttype: 'X',
      isorderby: 'N', sortno: 0, isgroupby: 'N', ispagebreak: 'N', issummarized: 'N', imageisattached: 'N', isaveraged: 'N', iscounted: 'N', issetnlposition: 'N', issuppressnull: 'N', isfixedwidth: 'N', isnextpage: 'N', ismincalc: 'N', ismaxcalc: 'N', isrunningtotal: 'N',
      isvariancecalc: 'N', isdeviationcalc: 'N', isfilledrectangle: 'N', linewidth: 1, arcdiameter: 0, shapetype: 'N', iscentrallymaintained: 'Y', isimagefield: 'N', issuppressrepeats: 'N', isdesc: 'N', isprintbarcodetext: 'Y', isprintinstanceattributes: 'N', scalefactor: 1 };
  }
  var NUMERIC = { 11: 1, 12: 1, 22: 1, 29: 1, 37: 1 }, UNPRINTED = { 13: 1, 23: 1, 26: 1, 28: 1, 32: 1, 53370: 1 };   // DisplayType.isNumeric; Button, Binary, ID, Image, RowID, Chart
  // item(host, column, seqNo, fromGrid): createFromColumn hides the key and the standard columns too; createFromGridField does not (a user put them in the grid)
  function item(host, c, seqNo, fromGrid) {
    var o = blankItem(Number(host.clientId) || 0), ref = Number(c.ref), cn = String(c.cn);
    o.ad_column_id = Number(c.id); o.name = c.name; o.printname = c.printname; o.fieldalignmenttype = NUMERIC[ref] ? 'T' : ref === 14 || ref === 34 ? 'B' : 'L';
    var hide = UNPRINTED[ref] || seqNo === 0 || (!fromGrid && (c.iskey === 'Y' || /^(Created|Updated)/.test(cn) || cn === 'AD_Client_ID' || cn === 'AD_Org_ID' || cn === 'IsActive'));
    o.isprinted = hide ? 'N' : 'Y'; o.seqno = hide ? 0 : seqNo;
    if (Number(c.seqno) > 0) { o.isorderby = 'Y'; o.sortno = Number(c.seqno); }
    if (ref === 200271) {   // ImageURL: an image of the thumbnail size (AD_SysConfig ZK_THUMBNAIL_IMAGE_WIDTH / _HEIGHT, 100)
      o.printformattype = 'I'; o.isimagefield = 'Y'; o.maxwidth = 100; o.maxheight = 100; }
    return o;
  }
  var COL = 'c.ad_column_id AS id, c.columnname AS cn, c.ad_reference_id AS ref, c.iskey AS iskey, c.seqno AS seqno, c.columnsql AS sql, c.isidentifier AS ident, c.name AS cname, e.name AS name, e.printname AS printname';
  var FROM = ' FROM ad_column c JOIN ad_element e ON e.ad_element_id=c.ad_element_id ';
  function number(host, cols, fromGrid) { var seq = 1, out = []; cols.forEach(function (c) { if (/^@SQL/.test(String(c.sql || ''))) return; out.push(item(host, c, seq++, fromGrid)); }); return out; }   // isVirtualUIColumn: skipped, no number used
  function tableItems(host, tableId, reportViewId) {   // createItems; a report view that lists its columns (AD_ReportView_Column) keeps to them
    var T = Number(tableId), txt = textOrder(host), V = Number(reportViewId) || 0;
    var only = V && host.rows("SELECT ad_column_id AS id FROM ad_reportview_column WHERE isactive='Y' AND ad_reportview_id=" + V).length ? " AND c.ad_column_id IN (SELECT ad_column_id FROM ad_reportview_column WHERE isactive='Y' AND ad_reportview_id=" + V + ')' : '';
    var rows = host.rows("SELECT f.ad_field_id AS fid, f.isdisplayed AS disp, f.sortno AS sortno, f.seqno AS fseq, f.name AS fname, " + COL + ' FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id JOIN ad_element e ON e.ad_element_id=c.ad_element_id ' +
      "WHERE f.isactive='Y' AND f.ad_tab_id=(SELECT MIN(ad_tab_id) FROM ad_tab WHERE ad_table_id=" + T + " AND isactive='Y') AND COALESCE(f.isencrypted,'N')='N' AND COALESCE(f.obscuretype,'')=''" + only);
    rows.sort(function (a, b) { var x = a.disp === 'Y', y = b.disp === 'Y'; return x !== y ? (x ? -1 : 1) : nullsLast(a.sortno, b.sortno) || nullsLast(a.fseq, b.fseq) || txt(a.fname, b.fname) || Number(a.fid) - Number(b.fid); });
    var out = number(host, rows, false); if (out.length) return out;
    rows = host.rows('SELECT ' + COL + FROM + "WHERE c.isactive='Y' AND c.ad_table_id=" + T + only);
    rows.sort(function (a, b) { return a.ident !== b.ident ? (a.ident === 'Y' ? -1 : 1) : nullsLast(a.seqno, b.seqno) || txt(a.cname, b.cname); });
    return number(host, rows, false);
  }
  // gridItems: fields = the tab's fields (ad_parser getFields); custom = AD_Tab_Customization.Custom ("fieldIds;widths") or null
  function gridItems(host, fields, custom, allColumns) {
    var list, ids = !allColumns && custom && String(custom).trim() ? String(custom).trim().split(';')[0].split(',').map(function (x) { return x.trim(); }).filter(Boolean) : null;
    if (ids) list = ids.map(function (id) { return fields.filter(function (f) { return String(f.id) === id; })[0]; }).filter(function (f) { return f && f.isDisplayedGrid; });
    else list = fields.filter(function (f) { return f.isDisplayedGrid; }).map(function (f, i) { return { f: f, i: i }; }).sort(function (a, b) { return (a.f.seqNoGrid - b.f.seqNoGrid) || a.i - b.i; }).map(function (x) { return x.f; });
    list = list.filter(function (f) { return Number(f.columnId) > 0; }); if (!list.length) return [];
    var by = {}; host.rows('SELECT ' + COL + FROM + 'WHERE c.ad_column_id IN (' + list.map(function (f) { return Number(f.columnId); }).join(',') + ')').forEach(function (r) { by[r.id] = r; });
    return number(host, list.map(function (f) { return by[f.columnId]; }).filter(Boolean), true);
  }
  // copied: another tenant's format with all it holds, but its keys, stamps and tenant (PO.copyValues); its items by SeqNo
  function copied(host, fromId) {
    var strip = function (r, own) { var o = {}; Object.keys(r).forEach(function (k) { if (!/^(created|createdby|updated|updatedby|isactive)$/.test(k) && !/_uu$/.test(k) && k !== own && r[k] != null) o[k] = r[k]; }); o.ad_client_id = Number(host.clientId) || 0; o.ad_org_id = 0; o.isactive = 'Y'; return o; };
    var src = host.rows('SELECT * FROM ad_printformat WHERE ad_printformat_id=' + Number(fromId))[0]; if (!src) return null;
    var f = strip(src, 'ad_printformat_id'); f.name = uniqueName(host, String(f.name).replace(/TEMPLATE/g, String(f.ad_client_id)) + ' - ' + String(host.msg('Copy', 'Copy')).replace(/&/g, ''));
    return { format: f, items: host.rows('SELECT * FROM ad_printformatitem WHERE ad_printformat_id=' + Number(fromId) + ' ORDER BY seqno').map(function (r) { var o = strip(r, 'ad_printformatitem_id'); delete o.ad_printformat_id; return o; }) };
  }
  // fromReportView — createFromReportView :806-872: the report's own name, the report view on the format, no window tab's place in the name
  function fromReportView(host, tableId, reportViewId, title) { var f = header(host, tableId); if (!f) return null; f.name = uniqueName(host, title || f.name); f.ad_reportview_id = Number(reportViewId); return { format: f, items: tableItems(host, tableId, reportViewId) }; }
  function fromTable(host, tableId) { var f = header(host, tableId); return f && { format: f, items: tableItems(host, tableId) }; }
  function fromGrid(host, tableId, fields, custom, allColumns) { var f = header(host, tableId); return f && { format: f, items: gridItems(host, fields, custom, allColumns) }; }
  // ops: the one signed group that writes a made format; the items point at the format's row by {__opRef:0}
  function ops(host, made) {
    var op = function (table, fields) { var o = { key: table, table: table, verb: 'create', op_type: 'CRUD_CREATE', cas: null, op_uuid: null, fields: fields }; if (host.std) o.stdDefaults = host.std; return o; };
    return [op('ad_printformat', made.format)].concat(made.items.map(function (i) { var f = { ad_printformat_id: { __opRef: 0 } }; Object.keys(i).forEach(function (k) { f[k] = i[k]; }); return op('ad_printformatitem', f); }));
  }
  // delimited: DelimitedReportRenderer.createdDelimitedOutput + addDelimitedValue: heads, then the rows, every printed field, a value with anything but letters and digits in quotes
  function delimited(heads, rows, d) {
    var cell = function (v) { v = v == null ? '' : String(v); return v === '' ? '' : /[^\p{L}\p{Nd}]/u.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return [heads].concat(rows).map(function (r) { return r.map(cell).join(d) + '\n'; }).join('');
  }
  // ── the popup under the button (panel/action/ReportAction) ──
  //   open(host, ctx, anchor): ctx = { tableId, windowId, fields, custom }; host also gives commit(ops) -> Promise<bool>, canExport, canNew (the role may open the Print Format window), nameOf(column) (the element's name),
  //   run({ formatId, currentRow, ext }) (the page prints through its one viewer, or saves the file). The list is made ready first: a table with no format of this tenant gets one HERE, before the popup shows.
  var FILES = ['ps', 'xml', 'pdf', 'html', 'txt', 'ssv', 'csv', 'xlsx', 'xls'];   // :150-158, the last one chosen
  function ready(host, ctx) {   // -> Promise<{ list, made }>
    var a = accessible(host, ctx.tableId, ctx.windowId), made = a.copy ? copied(host, a.copy.id) : a.make ? fromTable(host, ctx.tableId) : null;
    if (!made) return Promise.resolve({ list: a.list, made: 0 });
    return host.commit(ops(host, made)).then(function (ok) { console.log('§PRINTFORMAT made table=' + ctx.tableId + ' how=' + (a.copy ? 'copy of ' + a.copy.id : 'from the table') + ' name=' + JSON.stringify(made.format.name) + ' items=' + made.items.length + ' committed=' + !!ok); return { list: accessible(host, ctx.tableId, ctx.windowId).list, made: ok ? 1 : 0 }; });
  }
  function open(host, ctx, anchor) {
    var doc = root.document, old = doc.getElementById('idmp-report-pop'); if (old) { old._close(); return Promise.resolve(null); }
    var el = function (tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    return ready(host, ctx).then(function (r) {
      var pop = el('div'), sel = el('select'), files = el('select'), grid = el('div', 'rp-grid'), foot = el('div', 'rp-foot'), row = function (label, node) { grid.appendChild(el('span', 'rp-lab', label)); var c = el('div', 'rp-cell'); c.appendChild(node); grid.appendChild(c); return c; };
      var check = function (key, en, name) { var l = el('label'), i = el('input'); i.type = 'checkbox'; i.setAttribute('data-report', name); l.appendChild(i); l.appendChild(el('span', null, host.msg(key, en))); l.box = i; return l; };
      pop.id = 'idmp-report-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', host.msg('Report', 'Report'));
      r.list.forEach(function (f) { var o = el('option', null, f.name); o.value = f.id; sel.appendChild(o); }); if (host.canNew) { var n = el('option', null, '** ' + host.msg('NewReport', 'New Report') + ' **'); n.value = NEW; sel.appendChild(n); }
      sel.setAttribute('data-report', 'format'); files.setAttribute('data-report', 'type');
      FILES.forEach(function (x) { var o = el('option', null, x + ' - ' + host.msg('File' + x.toUpperCase(), x)); o.value = x; files.appendChild(o); }); files.selectedIndex = FILES.length - 1; files.style.display = 'none';
      var cur = check('CurrentRowOnly', 'Current Row Only', 'current'), exp = check('Export', 'Export', 'export'), all = check('AllColumns', 'All Columns', 'all');
      row(host.nameOf('AD_PrintFormat_ID'), sel); row('', cur); if (host.canExport) row('', exp).appendChild(files); row('', all);
      var shown = function () { all.style.visibility = Number(sel.value) === NEW ? '' : 'hidden'; }; shown(); sel.addEventListener('change', shown);
      exp.box.addEventListener('change', function () { files.style.display = exp.box.checked ? '' : 'none'; });
      pop._close = function () { doc.removeEventListener('mousedown', out, true); pop.remove(); };
      var out = function (e) { if (!pop.contains(e.target)) pop._close(); };
      var button = function (key, cls, ico, fn) { var b = el('button', cls); b.type = 'button'; b.title = host.msg(key, key); b.setAttribute('data-report', key.toLowerCase()); if (root.OverlayKit && root.OverlayKit.ico) b.innerHTML = root.OverlayKit.ico(ico, 16); else b.textContent = b.title; b.addEventListener('click', fn); foot.appendChild(b); };
      button('OK', 'ok', 'check', function () {
        var id = Number(sel.value), o = { currentRow: cur.box.checked, ext: exp.box.checked ? files.value : null }; pop._close();
        if (id !== NEW) { o.formatId = id; host.run(o); return; }
        var made = fromGrid(host, ctx.tableId, ctx.fields, ctx.custom, all.box.checked); if (!made) return;
        host.commit(ops(host, made)).then(function (ok) { console.log('§PRINTFORMAT made table=' + ctx.tableId + ' how=from the grid name=' + JSON.stringify(made.format.name) + ' items=' + made.items.length + ' committed=' + !!ok); if (!ok) return;
          var f = accessible(host, ctx.tableId, ctx.windowId).list.filter(function (x) { return x.name === made.format.name; })[0]; if (f) { o.formatId = f.id; host.run(o); } });
      });
      button('Cancel', 'cancel', 'xmark', pop._close);
      pop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); pop._close(); } });
      pop.appendChild(grid); pop.appendChild(foot); var b = anchor().getBoundingClientRect(); pop.style.left = Math.max(4, Math.min(b.left, root.innerWidth - 454)) + 'px'; pop.style.top = b.bottom + 'px';
      doc.body.appendChild(pop); sel.focus(); doc.addEventListener('mousedown', out, true);
      console.log('§REPORT_POPUP table=' + ctx.tableId + ' made=' + r.made + ' formats=' + JSON.stringify(Array.prototype.map.call(sel.options, function (x) { return x.textContent; }))); return pop;
    });
  }
  var api = { NEW: NEW, open: open, ready: ready, accessible: accessible, fromTable: fromTable, fromReportView: fromReportView, fromGrid: fromGrid, copied: copied, tableItems: tableItems, gridItems: gridItems, ops: ops, delimited: delimited };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdPrintFormat = api;
})(typeof window !== 'undefined' ? window : globalThis);
