// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_detailpane.js — the pane under the form that holds the child tabs, as legacy has it (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-DETAILPANE;
//   Witness W-LF-DETAILPANE, erp/tests/witness_lf_detailpane.js). Pure rules: state in, lists and texts out; the page (idempiere.html) draws them for whatever window is open.
//   Ports, org.adempiere.ui.zk/WEB-INF/src/org/adempiere/webui/adwindow: DetailPane.java (toolbar :301-463, enabled states :940-1023, record buttons :1387-1480),
//   CompositeADTabbox.java (which tabs stand in the pane :628-650, the states with no header record :1156-1161), GridView.getDetailPageSize :290-335;
//   org.adempiere.base: GridTabVO.checkAccessAndShowPreference :224-341 (which tabs a role is shown), MToolBarButton.getToolbarButtons :87-100.
(function (root) {
  'use strict';
  function yes(v) { return v === 'Y' || v === true || v === 1; }
  // tabShown — GridTabVO.checkAccessAndShowPreference. t = { translation, advanced, info, table }, env = { showAdvanced, showAcct, multiLingual, tableAccess }.
  //   #ShowTrl is always on in the web client (AdempiereWebUI :327); Env.isBaseTranslation :1161-1167 is the first half of the translation test.
  function tabShown(t, env) {
    if (yes(t.translation) && !(/^AD/.test(String(t.table || '')) || t.table === 'C_Country_Trl') && !env.multiLingual) return false;
    if (yes(t.advanced) && !env.showAdvanced) return false;
    if (yes(t.info) && !env.showAcct) return false;
    return env.tableAccess !== false;
  }
  // panes — onPostTabSelectionChanged :628-650: every deeper tab after the open one until one of its own or a shallower level; only the next level is live. A sort tab has no pane.
  function panes(tabs, idx) {
    var out = [], lvl = Number(tabs[idx].tabLevel || 0); if (tabs[idx].isSortTab) return out;
    for (var i = idx + 1; i < tabs.length; i++) { var l = Number(tabs[i].tabLevel || 0); if (l <= lvl) break; out.push({ index: i, name: tabs[i].name, live: l === lvl + 1 }); }
    return out;
  }
  // choose — the selected tab: the one last selected while it stands and is shown, else the first live one (updateTabState :514-530, setSelectedIndex(0) :706).
  function choose(list, want) {
    var live = list.filter(function (p) { return p.live && !p.hidden; });
    return (live.filter(function (p) { return p.index === want; })[0] || live[0] || { index: -1 }).index;
  }
  // [ComponentName of the AD_ToolBarButton row of action D]: theme picture, AD_Message of the tooltip, key. Order, separators and activity are the dictionary's.
  var CATALOG = { New: { img: 'New', msg: 'SaveCreate', key: 'N' }, Edit: { img: 'EditRecord', own: '16', msg: 'EditRecord', key: 'E' }, Delete: { img: 'Delete', msg: 'Delete', key: 'D' }, Save: { img: 'Save', msg: 'Save', key: 'S' },
    Process: { img: 'Process', msg: 'Process', key: 'O' }, QuickForm: { img: 'QuickForm', msg: 'QuickForm', key: 'F' }, Customize: { img: 'Customize', msg: 'Customize' }, Toggle: { img: 'Multi', msg: 'Toggle', key: 'T' } };
  var RECORD = [['First', 'Shift+Alt+Home', 'Home'], ['Previous', 'Shift+Alt+Left', 'ArrowLeft'], ['Next', 'Shift+Alt+Right', 'ArrowRight'], ['Last', 'Shift+Alt+End', 'End']];
  function tooltip(name, msgOf) { var c = CATALOG[name], t = String(msgOf(c.msg) || c.msg).replace(/&/g, ''); return c.key ? t + '    Shift+Alt+' + c.key : t; }
  // toolbar — rows { id, comp, seqno, sep, active, action, tabId }; opts { sortTab, restricted: [comp] } -> [{ name, sepAfter }]
  function toolbar(rows, opts) {
    opts = opts || {}; var ord = function (r) { return Number(r.seqno) || Number(r.id); };
    return (rows || []).filter(function (r) { return r.action === 'D' && yes(r.active == null ? 'Y' : r.active) && (r.tabId == null || r.tabId === '') && CATALOG[r.comp] && !(opts.sortTab && r.comp === 'Process') && (opts.restricted || []).indexOf(r.comp) < 0; })
      .sort(function (a, b) { return ord(a) - ord(b) || Number(a.id) - Number(b.id); }).map(function (r) { return { name: r.comp, sepAfter: yes(r.sep) }; });
  }
  // enabled — s = { headerNew, headerRows, headerReadOnly, readOnly, sortTab, insert, deleteable, processed, changed, customize, quickForm, process }
  function enabled(s) {
    if (s.headerNew || !s.headerRows) return { New: false, Edit: false, Delete: false, Save: false, Process: false, QuickForm: false, Customize: false, Toggle: false };   // updateDetailPaneToolbar: disableToolbar()
    var ro = !!(s.headerReadOnly || s.sortTab || s.readOnly);
    return { New: !ro && !!s.insert, Edit: true, Delete: !s.changed && !ro && !!s.deleteable && !s.processed, Save: !!s.changed, Process: !s.sortTab && !!s.process, QuickForm: !!s.quickForm && !s.readOnly, Customize: !s.sortTab && !!s.customize, Toggle: !s.sortTab };
  }
  function message(n, word) { return n + ' ' + word; }   // GridView.showRecordsCount :390-405
  // recordNav — RecordToolbar.dynamicDisplay :1470-1479. row 0-based, -1 with no rows.
  function recordNav(row, total) { var c = row + 1; return { text: c + '/' + total, First: c > 1, Previous: c > 1, Next: c !== total, Last: c !== total }; }
  // pageSize — ZK_PAGING_DETAIL_SIZE: parts separated by ";", each a number or "<tab id | tab uu | table>:<number>"; the matching pair wins (GridView :290-335).
  function pageSize(value, tab) {
    var size = 10; if (value == null || !String(value).trim()) return size;
    var hit = null; String(value).split(';').forEach(function (p) { var a = p.split(':'), n = Number(a[a.length - 1]); if (!(n > 0) || a.length > 2) return;
      if (a.length === 1) size = n; else if (a[0] === String(tab.id) || a[0] === tab.uu || String(a[0]).toLowerCase() === String(tab.tableName).toLowerCase()) hit = n; });
    return hit != null ? hit : size;
  }
  function page(row, total, size) { if (!(size > 0)) return { page: 0, pages: 1, from: 0, to: total }; var p = row > 0 ? Math.floor(row / size) : 0; return { page: p, pages: Math.max(1, Math.ceil(total / size)), from: p * size, to: Math.min(total, (p + 1) * size) }; }
  var api = { tabShown: tabShown, panes: panes, choose: choose, CATALOG: CATALOG, RECORD: RECORD, tooltip: tooltip, toolbar: toolbar, enabled: enabled, message: message, recordNav: recordNav, pageSize: pageSize, page: page };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdDetailPane = api;
})(typeof window !== 'undefined' ? window : globalThis);
