// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// erp/about_window.js - the twin of org.adempiere.webui.window.AboutWindow (org.adempiere.ui.zk/WEB-INF/src/org/adempiere/webui/window/AboutWindow.java).
// Spec: bim-compiler prompts/SQL_DOCTOR.md §D12.2 (U1a) - Witness: W-ERRORS-TAB (erp/tests/witness_errors_tab.js). TWIN CARDINAL RULE: same door, same tabs, same Errors tab.
//   Door      the header logo opens it highlighted (HeaderPanel.java:146-151); the page calls AboutWindow.open() from #idmp-logo.
//   Window    title = the browser title, OK in the footer closes it, 800 x 600 (init); tabs About, Credits, Info, Errors in that order (initTabs).
//   Errors    createTrace :229-360: "Trace Level:" + the 9 CLogMgt.LEVELS, enabled only for MUser.isAdministrator() (role 0 System, MUser.java:865-881) AND client 0,
//             with legacy's tooltip; Errors Only checked by default; Save to File (trace.log) and View ("View Log", 600 x 500) of getErrorInfo; the table of
//             CLogErrorBuffer.getColumnNames / getLogData, Message and Trace cut at 200 (setMaxLength {0,0,0,200,0,200}, SimpleListModel.truncate :92-98 + the full
//             text as the tooltip :118-127); the tab label Msg Errors / TraceInfo + " (n)" (updateLogTable).
//   Info      CLogMgt.getInfo (CLogMgt.java:555-622) and getInfoDetail (:651-690): legacy's labels in legacy's order, each value the twin's own fact:
//               Host = location.host (cc.getAppsHost) · Database = <seed file> (SQLite <sqlite_version()>) (dbHost:port/dbName (db name)) · Schema = main (SQLite's schema)
//               AD_User_ID / AD_Role_ID / AD_Client_ID / AD_Org_ID = the session's names · Date = #Date · Printer = #Printer
//               ImplementationVendor / ImplementationVersion = null (legacy prints null when not run from a built jar manifest; the twin has none)
//               iDempiereHome = the page's folder URL · iDempiereProperties = localStorage idmp.ini (the twin's properties file, clog.js)
//               the language line, MClient[id-value] (MClient.java:299-305), IsMultiLingualDocument, BaseLanguage = AD_Window/C_UOM base-language flags
//               Java info -> navigator.userAgent · OS info -> navigator.platform · Max / Allocated / Free Heap = performance.memory jsHeapSizeLimit / totalJSHeapSize /
//               total - used, in formatMemoryInfo's K / M (:629-643), "n/a" when the browser has no performance.memory
//               NOT printed (no twin fact): java.io.tmpdir, Active Threads, Key Store, Cluster Nodes; getInfoDetail's DB Connection Pool block.
//   NOT done (U1b / U1c, SQL_DOCTOR.md §D12.2): the About and Credits tabs' content (they show their label over an empty panel); the buttons iDempiere Log,
//             Reload Log Props, Garbage Collect and Send EMail (not drawn until U1c's own spec).
//   Messages  the 15 AD_Message rows the window reads are this file's boot overlay ensure(db) (below), outside the Team base hash.
//   § lines   §ABOUT-WINDOW open / tab / level / errors-only / view / save: the witness reads them; the user's log is the table, not these lines.
(function (global) {
  'use strict';
  var TOOLTIP = 'Set trace level. Warning: this will effect all session not just the current session';   // AboutWindow.java:268-269, verbatim
  var MAXLEN = [0, 0, 0, 200, 0, 200];                                                                    // updateLogTable :315
  var env = null;                                                                                         // set once by the page: init(env)

  function M(key) { try { var t = env && env.Msg ? env.Msg.getMsg(null, key) : key; return t == null ? key : String(t).trim(); } catch (e) { return key; } }
  function T(key) { try { var t = env && env.Msg ? env.Msg.translate(null, key) : key; return t == null ? key : String(t); } catch (e) { return key; } }
  function CL() { return (env && env.CLog) || global.CLog; }

  // MUser.isAdministrator (MUser.java:865-881): the user holds role 0 (SystemIDs.ROLE_SYSTEM) among its roles
  function isAdministrator() {
    try { var s = env.session(); if (!s || !s.user) return false;
      var r = env.query("SELECT 1 AS x FROM ad_user_roles WHERE ad_user_id=? AND ad_role_id=0 AND isactive='Y'", [s.user.id]); return !!(r && r.length);
    } catch (e) { return false; }
  }
  function levelEnabled() { var s = env && env.session ? env.session() : null; return isAdministrator() && !!s && Number(s.client && s.client.id) === 0; }

  // SimpleListModel.truncate :92-98 - cut at max, drop trailing whitespace, add "..."
  function truncate(src, max) { var j = max; while (j > 0 && /\s/.test(src.charAt(j - 1))) --j; return src.substring(0, j) + '...'; }
  // java.sql.Timestamp.toString: yyyy-mm-dd hh:mm:ss.f (nanos without trailing zeros, at least one digit)
  function ts(millis) {
    var d = new Date(millis), p = function (n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; };
    var f = p(d.getMilliseconds(), 3).replace(/0+$/, ''); if (!f) f = '0';
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + f;
  }
  function cellText(v, col) {
    if (v == null) return '';
    return col === 0 && typeof v === 'number' ? ts(v) : (v instanceof Error ? String(v.stack || v) : String(v));
  }
  // the table model = CLogErrorBuffer.getLogData(errorsOnly), rendered as SimpleListModel.renderCell (cut + tooltip)
  function tableModel(errorsOnly) {
    var B = CL().CLogErrorBuffer, data = B.getLogData(errorsOnly);
    return { columns: B.getColumnNames(M), label: M(errorsOnly ? 'Errors' : 'TraceInfo') + ' (' + data.length + ')',
      rows: data.map(function (r) { return r.map(function (v, i) { var full = cellText(v, i), shown = MAXLEN[i] > 0 && full.length > MAXLEN[i] ? truncate(full, MAXLEN[i]) : full;
        return { text: shown, tip: shown !== full ? full : null }; }); }) };
  }

  function formatMemoryInfo(amount) { var unit = '', size = Math.floor(amount / 1024); if (size > 1024) { size = Math.floor(size / 1024); unit = 'M'; } else unit = 'K'; return size + unit; }
  // CLogMgt.getInfo (:555-622), the twin's facts (header of this file)
  function getInfo() {
    var NL = '\n', eq = ' = ', s = env.session() || {}, c = env.context ? env.context() : {}, sb = '';
    var ver = ''; try { var v = env.query('SELECT sqlite_version() AS v', []); ver = v && v[0] ? v[0].v : ''; } catch (e) { ver = ''; }
    var nm = function (o) { return o && o.name != null ? o.name : ''; };
    sb += T('Host') + eq + (global.location ? global.location.host : '') + NL;
    sb += T('Database') + eq + (env.seedName ? env.seedName() : '') + ' (SQLite ' + ver + ')' + NL;
    sb += T('Schema') + eq + 'main' + NL;
    sb += T('AD_User_ID') + eq + nm(s.user) + NL + T('AD_Role_ID') + eq + nm(s.role) + NL;
    sb += T('AD_Client_ID') + eq + nm(s.client) + NL + T('AD_Org_ID') + eq + nm(s.org) + NL;
    sb += T('Date') + eq + (c['#Date'] != null ? c['#Date'] : '') + NL + T('Printer') + eq + (c['#Printer'] != null ? c['#Printer'] : '') + NL;
    sb += T('ImplementationVendor') + eq + 'null' + NL + T('ImplementationVersion') + eq + 'null' + NL;
    var href = global.location ? String(global.location.href).split('?')[0] : '';
    sb += 'iDempiereHome = ' + href.substring(0, href.lastIndexOf('/') + 1) + NL + 'iDempiereProperties = localStorage idmp.ini' + NL;
    var lang = c['#AD_Language'] || 'en_US'; sb += lang + NL;
    var cl = null; try { cl = env.query('SELECT ad_client_id AS id, value AS v, ismultilingualdocument AS ml FROM ad_client WHERE ad_client_id=?', [s.client ? s.client.id : -1])[0]; } catch (e) { cl = null; }
    sb += 'MClient[' + (cl ? cl.id + '-' + cl.v : '') + ']' + NL;
    sb += T('IsMultiLingualDocument') + eq + (cl ? String(cl.ml === 'Y') : 'false') + NL;
    var base = String(lang === 'en_US'); sb += 'BaseLanguage = ' + base + '/' + base + NL;
    var nav = global.navigator || {}; sb += (nav.userAgent || '') + NL + (nav.platform || '') + NL;
    var pm = global.performance && global.performance.memory;
    sb += 'Max Heap = ' + (pm ? formatMemoryInfo(pm.jsHeapSizeLimit) : 'n/a') + NL;
    sb += 'Allocated Heap = ' + (pm ? formatMemoryInfo(pm.totalJSHeapSize) : 'n/a') + NL;
    sb += 'Free Heap = ' + (pm ? formatMemoryInfo(pm.totalJSHeapSize - pm.usedJSHeapSize) : 'n/a') + NL;
    return sb;
  }
  // CLogMgt.getInfoDetail (:651-690): Environment, Context (sorted), System (the browser's properties)
  function getInfoDetail() {
    var NL = '\n', c = env.context ? env.context() : {}, sb = NL + NL + '=== Environment === ' + NL;
    sb += (global.location ? global.location.href : '') + NL + (env.seedName ? env.seedName() : '') + NL;
    var keys = Object.keys(c).map(function (k) { return k + '=' + c[k]; }).sort();
    sb += NL + '=== Context (' + keys.length + ') ===' + NL + keys.join(NL) + (keys.length ? NL : '');
    var nav = global.navigator || {}, props = { language: nav.language, platform: nav.platform, userAgent: nav.userAgent, hardwareConcurrency: nav.hardwareConcurrency };
    sb += NL + '=== System ===' + NL + Object.keys(props).sort().map(function (k) { return k + '=' + props[k]; }).join(NL) + NL;
    return sb;
  }
  // CLogErrorBuffer.getErrorInfo (:400-436)
  function getErrorInfo(errorsOnly) {
    var C = CL(), F = C.CLogFormatter, sb = '';
    if (errorsOnly) C.CLogErrorBuffer.getHistory().forEach(function (h) { sb += '-------------------------------\n'; h.forEach(function (r) { sb += F.format(r); }); });
    else C.CLogErrorBuffer.getRecords(false).forEach(function (r) { sb += F.format(r); });
    return sb + '\n' + getInfo() + getInfoDetail();
  }

  // ── the DOM (the page only) ──
  var CSS = '#idmp-about{position:fixed;inset:0;z-index:96;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}'
    + '#idmp-about .aw{width:800px;height:600px;max-width:96vw;max-height:92vh;background:#fff;display:flex;flex-direction:column;box-shadow:0 8px 28px rgba(0,0,0,.4);border-radius:4px}'
    + '#idmp-about .aw-title{padding:8px 12px;font-weight:600;border-bottom:1px solid #d6dbe3;display:flex;justify-content:space-between}'
    + '#idmp-about .aw-x{cursor:pointer;border:none;background:none;font-size:16px}'
    + '#idmp-about .aw-tabs{display:flex;gap:2px;padding:7px 8px 0;border-bottom:1px solid #d6dbe3}'
    + '#idmp-about .aw-body{flex:1;overflow:auto;padding:10px;min-height:0;display:flex;flex-direction:column;gap:8px}'
    + '#idmp-about .aw-row{display:flex;align-items:center;gap:10px}'
    + '#idmp-about .aw-foot{padding:8px 12px;border-top:1px solid #d6dbe3;text-align:right}'
    + '#idmp-about pre{margin:0;font-size:12px;white-space:pre-wrap}'
    + '#idmp-about-view{position:fixed;inset:0;z-index:97;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center}'
    + '#idmp-about-view .aw{width:600px;height:500px;background:#fff;display:flex;flex-direction:column;box-shadow:0 8px 28px rgba(0,0,0,.4)}'
    + '#idmp-about-view textarea{flex:1;margin:6px;font:12px monospace}';
  var ui = { tab: 0, errorsOnly: true };
  function el(tag, cls, text) { var e = global.document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function css() { if (global.document.getElementById('idmp-about-css')) return; var s = el('style'); s.id = 'idmp-about-css'; s.textContent = CSS; global.document.head.appendChild(s); }
  function close() { var o = global.document.getElementById('idmp-about'); if (o) { o.remove(); console.log('§ABOUT-WINDOW close'); } }
  function open() {
    if (!env) { console.log('§ABOUT-WINDOW open=N why=not initialised'); return null; }
    css(); close(); ui.errorsOnly = true;                                                                // a new AboutWindow each click (HeaderPanel :148); Errors Only checked (:313)
    var o = el('div'); o.id = 'idmp-about'; var w = el('div', 'aw'); o.appendChild(w);
    var t = el('div', 'aw-title'); t.appendChild(el('span', null, global.document.title)); var x = el('button', 'aw-x', '×'); x.title = 'Close'; x.onclick = close; t.appendChild(x); w.appendChild(t);
    var tabs = el('div', 'aw-tabs'), body = el('div', 'aw-body'); w.appendChild(tabs); w.appendChild(body);
    [M('About'), M('Credits'), M('Info'), 'Errors'].forEach(function (lb, i) { var b = el('div', 'idmp-adtab', lb); b.setAttribute('data-about-tab', String(i)); b.onclick = function () { show(i); }; tabs.appendChild(b); });
    var foot = el('div', 'aw-foot'), ok = el('button', 'run', 'OK'); ok.setAttribute('data-about-ok', '1'); ok.onclick = close; foot.appendChild(ok); w.appendChild(foot);
    global.document.body.appendChild(o);
    function show(i) {
      ui.tab = i; [].forEach.call(tabs.children, function (b, k) { b.classList.toggle('active', k === i); });
      body.innerHTML = '';
      if (i === 2) { var pre = el('pre'); pre.textContent = getInfo(); body.appendChild(pre); }
      else if (i === 3) trace(body, tabs.children[3]);
      console.log('§ABOUT-WINDOW tab=' + i + ' label="' + tabs.children[i].textContent + '"');
    }
    tabs.children[3].textContent = tableModel(true).label;                                               // createTrace -> updateLogTable runs when the window is BUILT, so the label counts at open
    show(0);
    console.log('§ABOUT-WINDOW open=Y tabs=' + JSON.stringify([].map.call(tabs.children, function (b) { return b.textContent; })) + ' level=' + CL().CLogMgt.getLevel().getName() + ' levelEnabled=' + (levelEnabled() ? 'Y' : 'N'));
    return o;
  }
  function trace(body, tabEl) {
    var C = CL(), r1 = el('div', 'aw-row'), lab = el('span', null, 'Trace Level:'), sel = el('select'); sel.setAttribute('data-about-level', '1');
    C.CLogMgt.LEVELS.forEach(function (l) { var op = el('option', null, l.getName()); op.value = l.getName(); sel.appendChild(op); });
    sel.value = C.CLogMgt.getLevel().getName();
    var en = levelEnabled(); sel.disabled = !en; if (en) { sel.title = TOOLTIP; lab.title = TOOLTIP; }
    sel.onchange = function () { var l = C.CLogMgt.saveLevel(sel.value); console.log('§ABOUT-WINDOW level=' + l.getName() + ' stored=' + C.CLogMgt.getStoredLevel()); };   // setTraceLevel :585-597
    r1.appendChild(lab); r1.appendChild(sel); body.appendChild(r1);
    var r3 = el('div', 'aw-row'), cbl = el('label'), cb = el('input'); cb.type = 'checkbox'; cb.checked = ui.errorsOnly; cb.setAttribute('data-about-errorsonly', '1');
    cbl.appendChild(cb); cbl.appendChild(global.document.createTextNode(' ' + M('ErrorsOnly'))); r3.appendChild(cbl);
    var save = el('button', null, M('SaveFile')); save.title = 'Download session log'; save.setAttribute('data-about-save', '1');
    var view = el('button', null, M('View')); view.title = 'View session log'; view.setAttribute('data-about-view', '1');
    r3.appendChild(save); r3.appendChild(view); body.appendChild(r3);
    var tbl = el('table', 'idmp-grid'); tbl.setAttribute('data-about-log', '1'); body.appendChild(tbl);
    function update() {
      var m = tableModel(ui.errorsOnly); tbl.innerHTML = '';
      var hr = el('tr'); m.columns.forEach(function (c) { hr.appendChild(el('th', null, c)); }); var th = el('thead'); th.appendChild(hr); tbl.appendChild(th);
      var tb = el('tbody'); m.rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (c) { var td = el('td', null, c.text); if (c.tip) td.title = c.tip; tr.appendChild(td); }); tb.appendChild(tr); }); tbl.appendChild(tb);
      tabEl.textContent = m.label;
      console.log('§ABOUT-WINDOW errors-only=' + (ui.errorsOnly ? 'Y' : 'N') + ' rows=' + m.rows.length + ' label="' + m.label + '"');
    }
    cb.onchange = function () { ui.errorsOnly = cb.checked; update(); };
    save.onclick = function () {                                                                             // downloadLog: trace.log, text/plain
      var txt = getErrorInfo(ui.errorsOnly), a = el('a'); a.download = 'trace.log'; a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); global.document.body.appendChild(a); a.click(); a.remove();
      console.log('§ABOUT-WINDOW save file=trace.log bytes=' + txt.length);
    };
    view.onclick = function () {                                                                             // viewLog: "View Log", 600 x 500, read-only
      var v = el('div'); v.id = 'idmp-about-view'; var w = el('div', 'aw'), t = el('div', 'aw-title'); t.appendChild(el('span', null, 'View Log'));
      var x = el('button', 'aw-x', '×'); x.onclick = function () { v.remove(); }; t.appendChild(x); w.appendChild(t);
      var ta = el('textarea'); ta.readOnly = true; ta.value = getErrorInfo(ui.errorsOnly); w.appendChild(ta); v.appendChild(w); global.document.body.appendChild(v);
      console.log('§ABOUT-WINDOW view chars=' + ta.value.length);
    };
    update();
  }

  // ── the About window's AD_Message rows (15): a boot OVERLAY, NOT a line of patches/ad_seed.db.sql. That file is hashed into the Team BASE (team_sync.js hashBase) and a line there
  //   turns every paired team 'base-mismatch' (the e2a78d18 / ad_site_task_overlay.js precedent; W-SCRIPT-VALIDATOR BASE pins it). EXTRACTED, never typed: the legacy `idempiere` DB,
  //   select * from adempiere.ad_message where value in (About, Credits, Info, ErrorsOnly, Errors, TraceInfo, SaveFile, SendEMail, View, DateTime, Level, Class.Method, Message,
  //   Parameter, Trace) order by ad_message_id (2026-12-05); legacy's ids and UUs, so every device holds the same rows with no synced op. W-ERRORS-TAB E2 compares them with the live DB.
  var MSG_ROWS = [
    [111, "28ce9774-da66-4f31-8289-03ccbb4b9463", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (111, 0, 0, 'Y', '1999-07-25 00:00:00', 0, '2000-01-02 00:00:00', 0, 'About', 'About ', NULL, 'M', 'D', '28ce9774-da66-4f31-8289-03ccbb4b9463');"],
    [298, "2dc84c17-2c29-4043-975d-03fd840f9303", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (298, 0, 0, 'Y', '2000-01-13 09:26:44', 0, '2000-01-02 00:00:00', 0, 'Info', 'Info', NULL, 'M', 'D', '2dc84c17-2c29-4043-975d-03fd840f9303');"],
    [320, "569db117-d116-48a8-988c-5a4e823c1e31", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (320, 0, 0, 'Y', '2000-04-11 15:55:35', 0, '2000-01-02 00:00:00', 0, 'Level', 'Level', NULL, 'E', 'D', '569db117-d116-48a8-988c-5a4e823c1e31');"],
    [386, "895a5389-1aeb-4dc1-b537-cf1480260530", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (386, 0, 0, 'Y', '2000-05-03 20:44:26', 0, '2000-01-02 00:00:00', 0, 'Parameter', 'Parameter', NULL, 'I', 'D', '895a5389-1aeb-4dc1-b537-cf1480260530');"],
    [535, "b3d769db-81c8-4e37-97de-d17906dc36e3", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (535, 0, 0, 'Y', '1999-08-18 00:00:00', 0, '2000-01-02 00:00:00', 0, 'SendEMail', 'Send EMail', NULL, 'M', 'D', 'b3d769db-81c8-4e37-97de-d17906dc36e3');"],
    [599, "fffb4bce-f15d-42b8-bfe2-c07cbf4efeb7", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (599, 0, 0, 'Y', '2000-07-06 20:56:56', 0, '2000-01-02 00:00:00', 0, 'View', 'View', NULL, 'M', 'D', 'fffb4bce-f15d-42b8-bfe2-c07cbf4efeb7');"],
    [661, "d7b2170d-c80d-4a25-a786-65acedbe90a3", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (661, 0, 0, 'Y', '2003-01-13 18:02:28', 0, '2000-01-02 00:00:00', 0, 'Errors', 'Errors', NULL, 'E', 'D', 'd7b2170d-c80d-4a25-a786-65acedbe90a3');"],
    [809, "09fbf592-4f0f-4174-a689-30a33305a4aa", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (809, 0, 0, 'Y', '2005-01-02 00:51:45', 100, '2005-01-02 00:51:45', 100, 'SaveFile', 'Save to File', NULL, 'I', 'D', '09fbf592-4f0f-4174-a689-30a33305a4aa');"],
    [810, "f4f0ba49-500d-44d5-abaa-23af05f39d48", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (810, 0, 0, 'Y', '2005-01-02 00:54:45', 100, '2005-01-02 00:54:45', 100, 'ErrorsOnly', 'Errors Only', NULL, 'I', 'D', 'f4f0ba49-500d-44d5-abaa-23af05f39d48');"],
    [812, "dfaaed8c-ce69-4add-98a7-263b943670fc", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (812, 0, 0, 'Y', '2005-01-02 00:58:14', 100, '2005-01-02 00:58:14', 100, 'TraceInfo', 'Trace Information', NULL, 'I', 'D', 'dfaaed8c-ce69-4add-98a7-263b943670fc');"],
    [53127, "ca2520c2-0c18-4797-aff1-6cb239c40f41", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (53127, 0, 0, 'Y', '2010-12-16 14:08:26', 100, '2010-12-16 14:08:26', 100, 'Credits', 'Credit', NULL, 'I', 'D', 'ca2520c2-0c18-4797-aff1-6cb239c40f41');"],
    [53128, "395de481-82b9-4af5-9ac1-7c16d6ce8bcf", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (53128, 0, 0, 'Y', '2010-12-16 14:33:47', 100, '2010-12-16 14:34:00', 100, 'DateTime', 'Date/Time', NULL, 'I', 'D', '395de481-82b9-4af5-9ac1-7c16d6ce8bcf');"],
    [53129, "51630daa-0e79-42f1-9e9b-4559096ed4eb", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (53129, 0, 0, 'Y', '2010-12-16 14:34:29', 100, '2010-12-16 14:34:29', 100, 'Class.Method', 'Class.Method', NULL, 'I', 'D', '51630daa-0e79-42f1-9e9b-4559096ed4eb');"],
    [53130, "7698d863-7f25-4c4d-b7c0-f3bf36ebdf80", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (53130, 0, 0, 'Y', '2010-12-16 14:34:55', 100, '2010-12-16 14:34:55', 100, 'Message', 'Message', NULL, 'I', 'D', '7698d863-7f25-4c4d-b7c0-f3bf36ebdf80');"],
    [53131, "97bf9a37-b422-466c-999a-52cdb36a2fa6", "INSERT OR IGNORE INTO ad_message (\"ad_message_id\", \"ad_client_id\", \"ad_org_id\", \"isactive\", \"created\", \"createdby\", \"updated\", \"updatedby\", \"value\", \"msgtext\", \"msgtip\", \"msgtype\", \"entitytype\", \"ad_message_uu\") VALUES (53131, 0, 0, 'Y', '2010-12-16 14:35:30', 100, '2010-12-16 14:35:30', 100, 'Trace', 'Trace', NULL, 'I', 'D', '97bf9a37-b422-466c-999a-52cdb36a2fa6');"]
  ];
  // ensure(db): idempotent, device-local; a row is added only when neither its id nor its UU is there (ad_site_task_overlay.js's rule)
  function ensure(db) {
    var added = 0, present = 0, skipped = 0;
    MSG_ROWS.forEach(function (r) {
      try { var have = db.exec("SELECT 1 FROM ad_message WHERE ad_message_uu = '" + r[1] + "' OR ad_message_id = " + r[0] + ' LIMIT 1');
        if (have.length) { present++; return; } db.run(r[2]); added++; }
      catch (e) { skipped++; console.log('§ABOUT-WINDOW ensure ad_message ' + r[0] + ' skipped: ' + (e && e.message)); }
    });
    console.log('§ABOUT-WINDOW ensure added=' + added + ' present=' + present + ' skipped=' + skipped + ' (AD_Message rows of the About window; boot overlay, outside the team base hash)');
    return { added: added, present: present, skipped: skipped };
  }
  // env = { CLog, Msg, query(sql, params) -> rows, session() -> {user, role, client, org}, context() -> {#key: value}, seedName() }
  function init(e) { env = e; return API; }
  var API = { ensure: ensure, MSG_ROWS: MSG_ROWS, init: init, open: open, close: close, isAdministrator: isAdministrator, levelEnabled: levelEnabled, tableModel: tableModel, truncate: truncate, ts: ts,
    getInfo: getInfo, getInfoDetail: getInfoDetail, getErrorInfo: getErrorInfo, TOOLTIP: TOOLTIP, MAXLEN: MAXLEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.AboutWindow = API;
})(typeof window !== 'undefined' ? window : globalThis);
