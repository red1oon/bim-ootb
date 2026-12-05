// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — nl_erp.js: the ERP's tree for the NL core (prompts/NLP_GUIDED_CATEGORIES.md §G17 (5) "the ERP on the same base"). READ nl/tests/witness_erp_tree.log (T15 / T16) after every change.
//   Scope: PURE helpers (no DOM, no port, no fetch). The core (nl_core.js) stays ONE core: it asks the ERP app for its `menu` and for dictionary rows through the SAME `query` port,
//   and hands them here; this file turns them into tree nodes the core's generic machinery (keys, list 2, unfold, layout, offshoots, glow, thickness) already understands.
//   NOTHING is authored: the tree = the role's scoped menu as the page built it; a window's count = rows of its first tab's table for the client; reach = AD_Process.IsReport;
//   a window's offshoots = the processes bound to its header table's button columns (AD_Column.AD_Process_ID); a DocAction button is FINAL (it posts).
//   UMD: browser global NLErp + require().
(function (root) {
  'use strict';
  var NAME_OK = /^[A-Za-z_][A-Za-z0-9_]*$/, BATCH = 40;
  var KIND_WORD = { W: 'window', P: 'process', R: 'report', X: 'form', F: 'workflow', I: 'info window', T: 'task' };
  // the dictionary reads the core runs through the port (SELECT only). Every row comes from the ERP's own AD tables; nothing is hand-listed.
  var SQL = {
    tabs: "SELECT tb.AD_Window_ID, tb.AD_Tab_ID, tb.SeqNo, tb.AD_Table_ID, t.TableName FROM AD_Tab tb JOIN AD_Table t ON t.AD_Table_ID = tb.AD_Table_ID WHERE tb.IsActive = 'Y' ORDER BY tb.AD_Window_ID, tb.SeqNo, tb.AD_Tab_ID",
    procs: "SELECT AD_Process_ID, Name, IsReport FROM AD_Process WHERE IsActive = 'Y'",
    buttons: "SELECT AD_Table_ID, ColumnName, AD_Process_ID FROM AD_Column WHERE IsActive = 'Y' AND AD_Process_ID > 0 ORDER BY AD_Table_ID, SeqNo, AD_Column_ID",
    tables: "SELECT name FROM sqlite_master WHERE type = 'table' AND lower(sql) LIKE '%ad_client_id%'"
  };
  function vals(r) { return r && r[0] ? r[0].values : []; }
  function readDict(exec) {   // tolerant of the recording exec's empty first pass
    return { tabs: vals(exec(SQL.tabs, [])), procs: vals(exec(SQL.procs, [])), buttons: vals(exec(SQL.buttons, [])), tables: vals(exec(SQL.tables, [])).map(function (r) { return String(r[0]).toLowerCase(); }) };
  }
  // window → first-tab table (AD_Tab SeqNo first, then id), every tab's table, the header table id
  function windowsOf(tabs) {
    var m = new Map();
    tabs.forEach(function (r) {
      var w = Number(r[0]), e = m.get(w); if (!e) { e = { first: null, firstId: null, tabs: [] }; m.set(w, e); }
      var t = String(r[4]).toLowerCase(); if (e.first == null) { e.first = t; e.firstId = Number(r[3]); } if (e.tabs.indexOf(t) < 0) e.tabs.push(t);
    });
    return m;
  }
  // the tables to count: each window's FIRST tab's table that has a client column, once (the NL tree and the ERP How To box's bands both count THESE, §G18 (9)(a))
  function countTables(dict) { var withCol = new Set(dict.tables || []), want = []; windowsOf(dict.tabs || []).forEach(function (w) { if (w.first && withCol.has(w.first) && want.indexOf(w.first) < 0) want.push(w.first); }); return want; }
  // one statement per batch of existing tables: SELECT 'table', COUNT(*) … UNION ALL …  (the client's rows only)
  function countBatches(tables, clientId) {
    var cid = Number(clientId); if (!isFinite(cid)) cid = 0;
    var ok = tables.filter(function (t) { return NAME_OK.test(t); }), out = [];
    for (var i = 0; i < ok.length; i += BATCH) out.push(ok.slice(i, i + BATCH).map(function (t) { return "SELECT '" + t + "' AS t, COUNT(*) AS n FROM " + t + ' WHERE AD_Client_ID = ' + cid; }).join(' UNION ALL '));
    return out;
  }
  function esc(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function leafKey(n) {
    var a = n.action;
    if (a === 'W' && n.windowId != null) return 'erp:w:' + Number(n.windowId);
    if ((a === 'P' || a === 'R') && n.processId != null) return 'erp:p:' + Number(n.processId);
    if (a === 'X' && n.formId != null) return 'erp:x:' + Number(n.formId);
    return 'erp:m:' + n.id;
  }
  function isFolder(n) { return !!(n.isSummary || (n.children && n.children.length)); }
  function walk(nodes, f, depth, parent) { (nodes || []).forEach(function (n) { f(n, depth, parent); if (isFolder(n)) walk(n.children, f, depth + 1, n); }); }
  // ONE term per target. Names that collide (case-insensitively) across DIFFERENT targets get their kind in brackets (then the menu id); the same target twice shares one term.
  function termsOf(tree) {
    var by = new Map(), term = new Map();   // lower name → [{id,key,kind}]
    walk(tree, function (n) { var k = isFolder(n) ? 'erp:d:' + n.id : leafKey(n), kw = isFolder(n) ? 'folder' : (KIND_WORD[n.action] || 'entry'), l = esc(n.name || ('#' + n.id)), g = by.get(l); if (!g) by.set(l, g = []); if (!g.some(function (x) { return x.key === k; })) g.push({ key: k, kw: kw, id: n.id }); });
    by.forEach(function (g, l) {
      if (g.length === 1) { term.set(l + '\u0000' + g[0].key, null); return; }
      var kwSeen = {}; g.forEach(function (x) { kwSeen[x.kw] = (kwSeen[x.kw] || 0) + 1; });
      g.forEach(function (x) { term.set(l + '\u0000' + x.key, ' (' + x.kw + (kwSeen[x.kw] > 1 ? ' ' + x.id : '') + ')'); });
    });
    return function (n) { var l = esc(n.name || ('#' + n.id)), suf = term.get(l + '\u0000' + (isFolder(n) ? 'erp:d:' + n.id : leafKey(n))); return (String(n.name || ('#' + n.id)).trim()) + (suf || ''); };
  }
  function fmtN(n) { return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }
  // build the tree. o = { menu:{tree,procs}, dict:{tabs,procs,buttons,tables}, counts:{table→n}, building }
  function build(o) {
    var menu = o.menu || {}, dict = o.dict || {}, counts = o.counts || {}, wins = windowsOf(dict.tabs || []), termOf = termsOf(menu.tree || []);
    var pinfo = new Map(); (dict.procs || []).forEach(function (r) { pinfo.set(Number(r[0]), { name: String(r[1] == null ? '' : r[1]).trim(), report: String(r[2]).toUpperCase() === 'Y' }); });
    var binds = new Map(), docPid = new Set();   // header table id → Map(pid → [column names]); pids bound to a DocAction column
    (dict.buttons || []).forEach(function (r) { var t = Number(r[0]), p = Number(r[2]), c = String(r[1]); if (!binds.has(t)) binds.set(t, new Map()); var m = binds.get(t); if (!m.has(p)) m.set(p, []); m.get(p).push(c); if (/^docaction$/i.test(c)) docPid.add(p); });
    var allowed = Array.isArray(menu.procs) ? new Set(menu.procs.map(Number)) : null;   // the role's accessible processes (null = not judged, as scopeMenu)
    var feats = [], featBy = new Map(), winBy = new Map(), offBy = new Map(), usedTerms = new Set(), windows = [], menuPids = new Set(), stats = { W: 0, P: 0, R: 0, X: 0, F: 0, I: 0, T: 0, folders: 0, leaves: 0 }, bandMax = 1;
    function reachOf(pid) { var p = pinfo.get(pid); return p ? (p.report ? 'safe' : 'changes') : null; }   // report = safe (looks only) · process = changes (this model)
    function featFor(term, n, key, conseq, extra) {
      var l = term.toLowerCase(), f = featBy.get(l); if (f) return f;
      f = Object.assign({ name: term, key: '', consequence: conseq, nodeKey: key, menuId: n.id, erp: true }, extra || {}); featBy.set(l, f); feats.push(f); return f;
    }
    function mk(n, parent) {
      var term = termOf(n); usedTerms.add(term.toLowerCase());
      if (isFolder(n)) {
        stats.folders++; var kids = [], leaves = 0, node = { label: term, key: 'erp:d:' + n.id, branch: true, menuId: n.id, parent: parent, open: false };
        (n.children || []).forEach(function (c) { var k = mk(c, node); kids.push(k.node); leaves += k.leaves; });
        node.sub = leaves + ' entr' + (leaves === 1 ? 'y' : 'ies'); node._kids = kids; node.kids = function () { return Promise.resolve(kids); };
        return { node: node, leaves: leaves };
      }
      stats.leaves++; var a = n.action, key = leafKey(n);
      if (a === 'W' && n.windowId != null) {
        stats.W++; var w = wins.get(Number(n.windowId)) || { first: null, firstId: null, tabs: [] }, cnt = w.first != null && Object.prototype.hasOwnProperty.call(counts, w.first) ? counts[w.first] : null;
        if (cnt != null && cnt > bandMax) bandMax = cnt;
        var wn = { label: term, q: term, win: true, key: key, wid: Number(n.windowId), menuId: n.id, parent: parent, n: cnt, sub: cnt == null ? 'no data here' : fmtN(cnt) + ' record' + (cnt === 1 ? '' : 's'), tabs: w.tabs.slice(), first: w.first, headerTable: w.firstId };
        windows.push(wn); if (!winBy.has(term.toLowerCase())) winBy.set(term.toLowerCase(), wn); return { node: wn, leaves: 1 };
      }
      if ((a === 'P' || a === 'R') && n.processId != null) {
        stats[a]++; var pid = Number(n.processId); menuPids.add(pid); var cq = reachOf(pid);
        featFor(term, n, key, cq, { processId: pid });
        return { node: { label: term, act: term, key: key, pid: pid, menuId: n.id, parent: parent, conseq: cq, sub: pinfo.has(pid) ? (pinfo.get(pid).report ? 'report' : 'process') : (a === 'R' ? 'report' : 'process') }, leaves: 1 };
      }
      if (a === 'X' && n.formId != null) { stats.X++; featFor(term, n, key, null, { formId: Number(n.formId) }); return { node: { label: term, act: term, key: key, menuId: n.id, parent: parent, conseq: null, sub: 'form' }, leaves: 1 }; }
      if (stats[a] != null) stats[a]++;
      featFor(term, n, key, null, {}); return { node: { label: term, act: term, key: key, menuId: n.id, parent: parent, conseq: null, sub: KIND_WORD[a] || 'entry' }, leaves: 1 };
    }
    var top = [], N = 0;
    var rootNode = { label: o.building || '(ERP)', sub: '', n: null, open: true, root: true };
    (menu.tree || []).forEach(function (n) { var k = mk(n, rootNode); top.push(k.node); N += k.leaves; });
    rootNode.sub = fmtN(N) + ' menu entries'; rootNode._kids = top; rootNode.kids = function () { return Promise.resolve(top); };
    // offshoots: the processes bound to the window's header table; an offshoot whose process is also a menu entry IS that action (same term, same key)
    function uniqueTerm(base, pid) { var t = base || ('process ' + pid), l = t.toLowerCase(); if (!usedTerms.has(l)) return t; t = base + ' (button)'; l = t.toLowerCase(); if (!usedTerms.has(l)) return t; return base + ' (button ' + pid + ')'; }
    function offshootsOf(wn) {
      var m = wn.headerTable != null ? binds.get(wn.headerTable) : null, out = []; if (!m) return out;
      m.forEach(function (cols, pid) {
        if (allowed && !allowed.has(pid)) return;
        var pi = pinfo.get(pid); if (!pi) return;
        var final = docPid.has(pid), cq = final ? 'final' : reachOf(pid), d = offBy.get(pid);
        if (!d) {
          var inMenu = null; featBy.forEach(function (f) { if (f.processId === pid) inMenu = f; });
          if (inMenu) d = { name: inMenu.name, processId: pid, nodeKey: inMenu.nodeKey, consequence: inMenu.consequence, erp: true, offshoot: true, viaMenu: true };
          else { var tm = uniqueTerm(pi.name, pid); usedTerms.add(tm.toLowerCase()); d = { name: tm, key: '', processId: pid, nodeKey: 'erp:p:' + pid, consequence: cq, erp: true, offshoot: true }; }
          offBy.set(pid, d);
        }
        out.push({ label: d.name, act: d.name, off: true, offAct: true, key: 'erp:p:' + pid, pid: pid, conseq: final ? 'final' : cq, docAction: final, cols: cols.slice(), sub: 'button: ' + cols.filter(function (c, i) { return cols.indexOf(c) === i; }).slice(0, 2).join(', ') + (final ? ' · posts' : ''), parent: wn });
      });
      return out;
    }
    windows.forEach(offshootsOf);   // registers every offshoot descriptor now: typing and the glow read them by term, not only after a window is answered
    return { root: rootNode, N: N, windows: windows, feats: feats, winBy: winBy, offBy: offBy, offshootsOf: offshootsOf, docPids: docPid, stats: stats, bandMax: bandMax, menuPids: menuPids, pinfo: pinfo };
  }
  var api = { SQL: SQL, readDict: readDict, windowsOf: windowsOf, countTables: countTables, countBatches: countBatches, build: build, termsOf: termsOf, leafKey: leafKey, isFolder: isFolder, KIND_WORD: KIND_WORD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NLErp = api;
})(typeof window !== 'undefined' ? window : null);
