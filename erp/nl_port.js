// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — erp/nl_port.js: the ERP joins the NL tab's port (bim-compiler prompts/NLP_GUIDED_CATEGORIES.md §G17 (5) "the ERP on the same base"; witness nl/tests/witness_erp_tree.js T15 / T16).
//   READ nl/tests/witness_erp_tree.log after every change. The port adds NO visible UI: it only ANSWERS on BroadcastChannel('bim-nl') (same browser); the page looks and behaves as before (the twin rule).
//   The G16 fixed set, as the viewer answers it (viewer/nlp.js): hello → hello-back · `state` when the menu is (re)built · query (SELECT only, capped 5,000, through the ERP's own classifier erp/sql_lens.js
//   Lens.classify plus the G16 extras) · select → unsupported · run {name, menuId?, processId?} → the page's OWN menu-row branch (openWindow / openProcess / openAdForm, _dirtyGuard kept), then asked.
//   NEW: `menu` → menu-result: the CURRENT ROLE's scoped menu exactly as the page built it, the client, and the role's accessible process ids (the dictionary's own AD_Process_Access).
//   No hello-back / state / menu answer before a role and a menu exist (never an empty tree). Nothing here knows a window, a table or a process by name: the host (the page) hands in what it already has.
//   UMD: browser global ErpNlPort + require() (the witness drives it with a fake channel over the real ad_seed.db).
(function (root) {
  'use strict';
  var CAP = 5000;
  var EXTRA = /\b(pragma|attach|detach|vacuum|insert|update|delete|create|drop|alter)\b/i, REPL = /\breplace\b(?!\s*\()/i;   // the G16 extras (viewer/nlp.js _portClassify)
  function esc(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function isFolder(n) { return !!(n.isSummary || (n.children && n.children.length)); }
  function slim(n) {   // plain, structured-clone-safe: the fields the NL core reads
    var o = { id: n.id, name: n.name, en: n._en || null, isSummary: !!n.isSummary, action: n.action == null ? null : n.action, windowId: n.windowId == null ? null : n.windowId, processId: n.processId == null ? null : n.processId,
      formId: n.formId == null ? null : n.formId, workflowId: n.workflowId == null ? null : n.workflowId, taskId: n.taskId == null ? null : n.taskId, infoWindowId: n.infoWindowId == null ? null : n.infoWindowId };
    o.children = (n.children || []).map(slim); return o;
  }
  function leaves(tree) { var out = []; (function w(ns) { (ns || []).forEach(function (n) { if (isFolder(n)) w(n.children); else out.push(n); }); })(tree); return out; }
  function create(o) {
    o = o || {};
    var ch = o.channel || null, host = o.host || {}, Lens = o.SqlLens || null, log = o.log || function () {}, closed = false;
    function post(m) { if (ch && !closed) { m.from = 'erp'; ch.postMessage(m); } }
    function menuNow() { var m = host.menu && host.menu(); return m && Array.isArray(m.tree) ? m : null; }
    function ready() { return !!(host.session && host.session() && menuNow()); }
    function stampOf(tree, ses) {   // a role / client / menu change = a new stamp (the NL core reloads on it); cheap FNV over the leaves' ids and names
      var h = 2166136261 >>> 0, s = String((ses.role && ses.role.id) + '|' + (ses.client ? ses.client.id : 0) + '|');
      leaves(tree).forEach(function (n) { s += n.id + ':' + n.name + ';'; });
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      return (ses.role && ses.role.id) + '.' + h.toString(16);
    }
    function announce(type) {
      var ses = host.session(), m = menuNow(), cl = ses.client || { id: 0, name: 'System' };
      var msg = { type: type, app: 'erp', building: cl.name, dbUrl: null, elements: leaves(m.tree).length, stamp: stampOf(m.tree, ses) };
      post(msg); log('§ERP_NL_PORT ' + type + ' client=' + cl.name + ' role=' + (ses.role && ses.role.name) + ' entries=' + msg.elements + ' stamp=' + msg.stamp); return msg;
    }
    // ── query: SELECT only, capped, one statement ──
    function classify(sql) {
      if (typeof sql !== 'string') return { ok: false, why: 'no sql text' };
      if (!Lens || typeof Lens.classify !== 'function') return { ok: false, why: 'the ERP classifier (sql_lens.js) is not loaded' };   // fail closed
      var c = Lens.classify(sql); if (!c.ok) return c;
      var t = String(sql).replace(/'(?:[^']|'')*'/g, "''").replace(/"[^"]*"/g, '"x"').replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ');   // quoted text and comments out of the way before the extras
      var w = EXTRA.exec(t) || REPL.exec(t); return w ? { ok: false, why: w[0].toUpperCase() + ' is not read-only' } : c;
    }
    function plain(p) { if (p == null) return []; var ok = function (v) { return v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean'; }; return Array.isArray(p) ? (p.every(ok) ? p : null) : null; }
    function query(m) {
      var id = m.id, head = String(m.sql == null ? '' : m.sql).replace(/\s+/g, ' ').substring(0, 80);
      var reply = function (r) { r.type = 'result'; r.id = id; post(r); };
      var cls = classify(m.sql), params = plain(m.params), why = !cls.ok ? cls.why : params === null ? 'params must be plain values' : null;
      if (why) { log('§ERP_NL_PORT query "' + head + '" refused=' + why); return reply({ error: 'refused: ' + why }); }
      var useOps = /\bkernel_ops\b/i.test(m.sql), db = useOps ? (host.kernelDb && host.kernelDb()) : (host.db && host.db());   // the op log lives in the ledger's sidecar, not in the dictionary DB
      if (!db) return reply({ error: useOps ? 'no such table: kernel_ops' : 'no database loaded' });
      var st = null;
      try {
        st = db.prepare(m.sql); st.bind(params);
        var columns = st.getColumnNames(), rows = [], total = 0;
        while (st.step()) { total++; if (total <= CAP) rows.push(st.get()); }
        var r = { columns: columns, rows: rows }; if (total > CAP) { r.capped = true; r.total = total; }
        log('§ERP_NL_PORT query "' + head + '" rows=' + rows.length + ' total=' + total + (r.capped ? ' CAPPED' : '') + (useOps ? ' on=kernel_ops' : '')); reply(r);
      } catch (err) { var msg = String(err && err.message || err); log('§ERP_NL_PORT query "' + head + '" error=' + msg.substring(0, 80)); reply({ error: msg }); }
      finally { if (st) try { st.free(); } catch (x) { /* already freed */ } }
    }
    // ── menu ──
    function menuReply(m) {
      if (!ready()) { log('§ERP_NL_PORT menu error=no menu yet'); return post({ type: 'menu-result', id: m.id, error: 'no role or menu yet' }); }
      var ses = host.session(), mn = menuNow(), procs = ses.procSet ? Object.keys(ses.procSet).filter(function (k) { return ses.procSet[k]; }).map(Number) : null;
      log('§ERP_NL_PORT menu entries=' + leaves(mn.tree).length + ' procs=' + (procs ? procs.length : 'not judged'));
      post({ type: 'menu-result', id: m.id, tree: mn.tree.map(slim), clientId: ses.client ? ses.client.id : 0, client: ses.client ? ses.client.name : 'System', role: ses.role ? ses.role.name : null, procs: procs });
    }
    // ── run: the SAME branch as a menu-row click ──
    function runReply(m) {
      var name = String(m.name == null ? '' : m.name), asked = function (x) { x.type = 'asked'; x.q = name; post(x); };
      if (!ready()) return asked({ error: 'no role or menu yet' });
      var ses = host.session(), mn = menuNow(), ls = leaves(mn.tree), node = null, via = '';
      if (m.menuId != null) { node = ls.filter(function (n) { return Number(n.id) === Number(m.menuId); })[0] || null; via = 'menu id ' + m.menuId; }
      else if (m.processId != null) {   // a process bound to a window's button: not a menu entry; the role's process access gates it, as the dictionary says
        var pid = Number(m.processId);
        if (ses.procSet && !ses.procSet[pid]) { log('§ERP_NL_PORT run "' + name + '" process=' + pid + ' refused=not accessible'); return asked({ error: 'this role cannot run that process' }); }
        log('§ERP_NL_PORT run "' + name + '" process=' + pid + ' -> openProcess'); try { host.openProcess(pid, name); } catch (e) { return asked({ error: 'failed: ' + e.message }); }
        return asked({ summary: 'opened process ' + pid + ' (its parameter dialog is in the ERP)' });
      } else { var hit = ls.filter(function (n) { return esc(n.name) === esc(name) || (n._en && esc(n._en) === esc(name)); }); if (hit.length > 1) return asked({ error: 'more than one menu entry is named "' + name + '"' }); node = hit[0] || null; via = 'name'; }
      if (!node) { log('§ERP_NL_PORT run "' + name + '" -> none'); return asked({ error: 'no such menu entry' }); }
      var what = null; try { what = host.open(node); } catch (e) { log('§ERP_NL_PORT run "' + name + '" failed ' + e.message); return asked({ error: 'failed: ' + e.message }); }
      log('§ERP_NL_PORT run "' + name + '" via=' + via + ' action=' + node.action + ' -> ' + (what || 'status line'));
      asked({ summary: what ? 'opened ' + what + ' "' + node.name + '"' : 'selected "' + node.name + '" (action ' + node.action + ': the menu only shows a status line for it)' });
    }
    function onMessage(e) {
      var m = (e && e.data) || {}; if (!m || typeof m !== 'object' || m.from === 'erp') return;
      if (m.to && m.to !== 'erp') return;   // addressed to another app (the viewer): never answer it (two apps open = one answer each, G17 (6))
      if (m.type === 'hello') { if (ready()) announce('hello-back'); else log('§ERP_NL_PORT hello ignored (no role or menu yet)'); return; }
      if (m.type === 'query') return query(m);
      if (m.type === 'menu') return menuReply(m);
      if (m.type === 'run' && typeof m.name === 'string' && m.name.trim()) return runReply(m);
      if (m.type === 'close') {   // G18 (7) (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md): "shutdown" said twice in the NL — close this tab, or (the browser refuses a tab a script did not open) replace it with the Closed page
        var W = typeof window !== 'undefined' ? window : null; log('§ERP_NL_PORT close');
        if (W && typeof W.close === 'function' && typeof setTimeout === 'function') setTimeout(function () { try { W.close(); } catch (x) { /* refused */ } setTimeout(function () { log('§ERP_NL_PORT close closed=' + !!W.closed); if (!W.closed && W.location && W.location.replace) W.location.replace('../nl/closed.html'); }, 400); }, 1200);   // 1.2 s: the NL's "Closing." is heard first
        return; }
      if (m.type === 'help') {   // "Help me" (G17): the page's ONE help door, its How To question box focused
        var hAsk = function (x) { x.type = 'asked'; x.q = 'help me'; post(x); }, hw = null;
        try { hw = host.help ? host.help() : null; } catch (e) { log('§ERP_NL_PORT help failed ' + e.message); return hAsk({ error: 'help failed: ' + e.message }); }
        log('§ERP_NL_PORT help -> ' + hw); return hAsk(hw ? { summary: 'opened ' + hw + ' (context help for the window in view)' } : { error: 'no help panel here' }); }
      if (m.type === 'select') { log('§ERP_NL_PORT select unsupported'); post({ type: 'select-result', error: 'unsupported' }); }
    }
    if (ch) ch.onmessage = onMessage;
    if (ch && typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', function () { post({ type: 'bye', app: 'erp' }); });   // G17: the NL tab may relink to another app
    return { ready: ready, menuChanged: function () { if (ready()) return announce('state'); log('§ERP_NL_PORT state not sent (no role or menu yet)'); return null; }, onMessage: onMessage, classify: classify, close: function () { closed = true; if (ch && ch.close) ch.close(); } };
  }
  var api = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ErpNlPort = api;
})(typeof window !== 'undefined' ? window : null);
