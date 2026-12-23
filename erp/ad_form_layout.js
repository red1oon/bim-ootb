// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// ad_form_layout.js - where a tab's fields stand in the form view (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-SHELL item 3; Witness: W-LF-FORM).
// Port of ADTabpanel.createUI (org.adempiere.ui.zk .../adwindow/ADTabpanel.java:543-997) and GridTab.getNumColumns (GridTab.java:3506-3523). layout() is PURE: field rows in, form rows out. build() draws them; no table or window is named.
//   A form is a grid of `cols` equal columns (95% of the width) plus a 5% margin column. A field's label stands in column XPosition, its editor in the ColumnSpan columns after it;
//   a Button, a Yes-No and an IsFieldOnly field have no label cell. A field whose XPosition is not to the right of the last used column starts a new row (:796). A new field group starts a new row under its own header (:688-776).
//   The start column of a cell is COUNTED (spacer + label + editor widths, as the HTML table flows), not copied from XPosition, so a field pushed right by what stands before it lands where legacy shows it.
// layout(fields, opts) -> { cols, rows: [{ group, cells: [{ field, labelCol, col, span, heading }] } | { header, type, collapsed }] }
//   opts.limit       the most columns this screen takes (ClientInfo: 3, 6 or 1; absent = the dictionary's own count)      opts.labelAbove  ZK_FIELD_*_LABEL_ABOVE_INPUT
(function (global) {
  'use strict';
  var BUTTON = 28, YESNO = 20;
  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function toolbarOnly(f) { return num(f.referenceId) === BUTTON && f.toolbarButton === 'Y'; }
  function paintsLabel(f) { return !(num(f.referenceId) === BUTTON || num(f.referenceId) === YESNO || f.isFieldOnly); }
  // GridFieldVO.SeqNoComparator over "ORDER BY IsDisplayed DESC, SeqNo"; only what is displayed is ever placed
  function shown(fields) {
    return (fields || []).filter(function (f) { return f && f.isDisplayed && f.isColumnActive !== false; })
      .map(function (f, i) { return { f: f, i: i }; }).sort(function (a, b) { return num(a.f.seqNo) - num(b.f.seqNo) || a.i - b.i; }).map(function (x) { return x.f; });
  }
  function numColumns(fields) {
    var max = 0;
    shown(fields).forEach(function (f) { if (toolbarOnly(f)) return; var c = num(f.xPosition) + num(f.columnSpan) - (paintsLabel(f) ? 0 : 1); if (c > max) max = c; });
    return max;
  }
  function layout(fields, opts) {
    opts = opts || {};
    var above = !!opts.labelAbove, cols = numColumns(fields), diff = 0;
    if (cols <= 0) cols = 6;
    if (opts.limit && cols > opts.limit) { diff = cols - opts.limit; cols = opts.limit; }
    var rows = [], row = { group: null, cells: [] }, x = 0, used = 0, group = null, current = null;
    var flush = function () { if (row.cells.length) rows.push(row); row = { group: group, cells: [] }; x = 0; used = 0; };
    shown(fields).forEach(function (f) {
      if (toolbarOnly(f)) return;
      if (f.fieldGroup && f.fieldGroup !== current && f.fieldGroupType !== 'D') {   // FIELDGROUPTYPE_DoNothing
        current = f.fieldGroup; flush();
        group = rows.length; rows.push({ header: f.fieldGroup, type: f.fieldGroupType === 'L' || f.fieldGroupType === 'T' ? f.fieldGroupType : 'C', collapsed: f.fieldGroupType === 'C' || !f.fieldGroupType ? !!f.isCollapsedByDefault : false });
        row = { group: group, cells: [] };
      }
      var label = paintsLabel(f), span = num(f.columnSpan), xpos = num(f.xPosition);
      if (xpos + span > cols && diff > 0) { xpos -= diff; if (xpos <= 0) xpos = 1; if (xpos > 1 && cols === 3 && above) xpos = 1; else if (xpos === 1 && !label && !above) xpos = 2; }
      if (xpos <= x) flush();
      if (!above && xpos - 1 - x > 0) used += xpos - 1 - x;
      if (span > cols - x) span = cols - x - 1 > 0 ? cols - x - 1 : 1;
      if (f.isHeading) { x = xpos; row.cells.push({ field: f, labelCol: null, col: used + 2, span: 1, heading: true }); used += 2; return; }   // a spacer cell, then the text (:966-968)
      x = xpos + span - 1 + (label && !above ? 1 : 0);
      if (above) { row.cells.push({ field: f, labelCol: null, col: used + 1, span: Math.max(span, 1), heading: false }); used += Math.max(span, 1) + (cols > 1 || !label ? 1 : 0); return; }
      row.cells.push({ field: f, labelCol: label ? used + 1 : null, col: used + (label ? 2 : 1), span: Math.max(span, 1), heading: false });   // colspan 0 draws as 1
      used += Math.max(span, 1) + (label ? 1 : 0);
    });
    flush();
    return { cols: cols, labelAbove: above, rows: rows };
  }
  // ---- drawing (ADTabpanel's Grid): the ONE builder both form views use. draw(cell) -> the field's element, or null for a cell that stays empty (its place is kept, as legacy keeps it) ----
  var CSS = '.adf-row{display:grid;align-items:start}.adf-cell{min-width:0;padding:2px 3px;box-sizing:border-box}.adf-cell>*{min-width:0;margin:0!important;width:100%;box-sizing:border-box}' +
    '.adf-cell.lab>*{display:grid!important;grid-template-columns:var(--adf-in)!important;gap:0!important;align-items:start}.adf-cell.lab>*>:first-child{text-align:right;padding:5px 6px 0 0;overflow-wrap:anywhere}.adf-cell.lab>*>.cfe{grid-column:2}' +
    '.adf-cell.nolab>*{display:flex!important;align-items:center;gap:6px;flex-wrap:wrap}.adf-cell.nolab>.adf-yn>:first-child{order:2}.adf-cell.above>*{display:block!important}.adf-cell [hidden],.adf-cell>[style*="display:none"],.adf-cell>[style*="display: none"]{display:none!important}' +
    '.adf-group{padding:6px 4px;margin-top:4px;font-weight:600;border-bottom:1px solid var(--idmp-border,#c8cdd6);cursor:pointer;user-select:none}.adf-group.label{cursor:default}.adf-group.coll::before{content:"\\25BE  "}.adf-group.coll.shut::before{content:"\\25B8  "}' +
    '.adf-tabs{display:flex;gap:2px;margin-top:8px;border-bottom:1px solid var(--idmp-border,#c8cdd6)}.adf-tabs button{border:none;background:none;padding:6px 12px;cursor:pointer;font:inherit}.adf-tabs button.sel{border-bottom:2px solid var(--idmp-blue,#2f6fd6)}.adf-off{display:none!important}.adf-tabpane{padding:20px 0}';
  function css(doc) { if (doc.getElementById('adf-css')) return; var st = doc.createElement('style'); st.id = 'adf-css'; st.textContent = CSS; doc.head.appendChild(st); }
  function build(lay, draw, doc) {
    doc = doc || document; css(doc);
    var mk = function (c, t) { var e = doc.createElement('div'); e.className = c; if (t != null) e.textContent = t; return e; }, root = mk('adf'), bodies = {}, tabs = null, n = 0;
    lay.rows.forEach(function (r, i) {
      if (r.header) {
        var body = mk('adf-body'), h;
        if (r.type === 'T') {
          if (!tabs) tabs = mk('adf-tabs'); var b = doc.createElement('button'); b.type = 'button'; b.textContent = r.header; tabs.appendChild(b); h = b; body.className = 'adf-body adf-tabpane';
          b.addEventListener('click', function () { root.querySelectorAll('.adf-tabs button').forEach(function (x) { x.classList.toggle('sel', x === b); }); root.querySelectorAll('.adf-tabpane').forEach(function (x) { x.classList.toggle('adf-off', x !== body); }); });
        } else {
          h = mk('adf-group ' + (r.type === 'L' ? 'label' : 'coll'), r.header); root.appendChild(h); root.appendChild(body);
          if (r.type === 'C') { h.addEventListener('click', function () { h.classList.toggle('shut'); body.classList.toggle('adf-off'); }); if (r.collapsed) { h.classList.add('shut'); body.classList.add('adf-off'); } }
        }
        h.setAttribute('data-adf-group', r.header); h.__body = body; body.__head = h; bodies[i] = body; return;
      }
      var row = mk('adf-row'); row.style.gridTemplateColumns = lay.labelAbove ? 'repeat(' + lay.cols + ',minmax(0,1fr))' : 'repeat(' + lay.cols + ',minmax(0,95fr)) minmax(0,' + 5 * lay.cols + 'fr)';
      row.setAttribute('data-adf-row', n++);
      r.cells.forEach(function (c) {
        var f = c.field, start = c.labelCol || c.col, w = c.span + (c.labelCol ? 1 : 0), cell = mk('adf-cell ' + (lay.labelAbove ? 'above' : c.labelCol ? 'lab' : 'nolab'));
        cell.style.gridColumn = start + ' / span ' + w; if (c.labelCol) cell.style.setProperty('--adf-in', 'minmax(0,1fr) minmax(0,' + c.span + 'fr)');
        cell.setAttribute('data-adf-col', f.columnName); cell.setAttribute('data-adf-at', c.col); cell.setAttribute('data-adf-span', c.span);
        var e = c.heading ? mk('adf-heading', f.name) : draw(c); if (e) { if (num(f.referenceId) === YESNO) e.classList.add('adf-yn'); cell.appendChild(e); }
        row.appendChild(cell);
      });
      (r.group != null ? bodies[r.group] : root).appendChild(row);
    });
    if (tabs) { root.appendChild(tabs); Object.keys(bodies).forEach(function (k) { if (bodies[k].className.indexOf('adf-tabpane') >= 0) root.appendChild(bodies[k]); }); tabs.firstChild.click(); }
    sync(root); return root;
  }
  // ADTabpanel.dynamicDisplay: a row, a group and a group tab with nothing visible are hidden; a folded group holding an empty mandatory field is opened. mandatory(cell) -> bool (optional).
  function sync(root, mandatory) {
    if (!root) return;
    var live = function (row) { return Array.prototype.some.call(row.children, function (c) { return c.firstElementChild && c.firstElementChild.style.display !== 'none'; }); };
    root.querySelectorAll('.adf-row').forEach(function (r) { r.style.display = live(r) ? 'grid' : 'none'; });
    root.querySelectorAll('.adf-body').forEach(function (b) {
      var h = b.__head; if (!h) return;
      h.style.display = Array.prototype.some.call(b.children, function (r) { return r.style.display !== 'none'; }) ? '' : 'none';
      if (mandatory && h.classList.contains('shut') && Array.prototype.some.call(b.querySelectorAll('.adf-cell'), mandatory)) { h.classList.remove('shut'); b.classList.remove('adf-off'); }
    });
  }
  var API = { layout: layout, numColumns: numColumns, paintsLabel: paintsLabel, toolbarOnly: toolbarOnly, build: build, sync: sync };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdFormLayout = API;
})(typeof window !== 'undefined' ? window : globalThis);
