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
//   About     createAbout :429-500 (§D12.2 U1b): the large logo, the subtitle, the version, the four links; drawn when the tab is shown. Logo and version are the sign-in page's own.
//   Credits   createCredit :413-427: a frame of credits.html, legacy's page with each organization by name, no logo; fetched when the tab is opened.
//   NOT done (SQL_DOCTOR.md §D12.2): the buttons Reload Log Props,
//             Garbage Collect and Send EMail (U1c, each its own spec).
//   Log file  createTrace :262-277, downloadAdempiereLogFile :601-622 (§D12.5): "iDempiere Log", under the level box's own gate, opens FolderBrowser.java's "File Browser" on this browser's kept logs (clog.js CLogFile).
//   Messages  the 15 AD_Message rows the window reads are in erp/ad_message_overlay.js (a boot overlay, outside the Team base hash).
//   § lines   §ABOUT-WINDOW open / tab / level / errors-only / view / save: the witness reads them; the user's log is the table, not these lines.
(function (global) {
  'use strict';
  var TOOLTIP = 'Set trace level. Warning: this will effect all session not just the current session';   // AboutWindow.java:268-269, verbatim
  var SUB_TITLE = 'Smart Suite ERP, CRM and SCM';                                                          // Adempiere.java:92
  var LINKS = [['Project Site', 'http://www.idempiere.org'], ['Community Wiki', 'http://wiki.idempiere.org'], ['Functional Forums', 'http://groups.google.com/group/idempiere'], ['Online Support', 'https://mattermost.idempiere.org']];   // createAbout :462-495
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
    + '#idmp-about .aw-main{margin:auto;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}#idmp-about .aw-main img{max-width:100%;max-height:180px}'
    + '#idmp-about pre{margin:0;font-size:12px;white-space:pre-wrap}'
    + '#idmp-about-view{position:fixed;inset:0;z-index:97;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center}'
    + '#idmp-about-view .aw{width:600px;height:500px;background:#fff;display:flex;flex-direction:column;box-shadow:0 8px 28px rgba(0,0,0,.4)}'
    + '#idmp-about-view textarea{flex:1;margin:6px;font:12px monospace}#idmp-about-view .aw-files{width:500px}#idmp-about-view .aw-files>input{margin:6px}#idmp-about-view .aw-files .aw-body{flex:1;overflow:auto;padding:6px;min-height:0}#idmp-about-view tr{cursor:pointer}#idmp-about-view tr.sel{background:#d9e8fb}#idmp-about-view .aw-foot{padding:8px 12px;text-align:right}';
  var ui = { tab: 0, errorsOnly: true };
  function el(tag, cls, text) { var e = global.document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function css() { if (global.document.getElementById('idmp-about-css')) return; var s = el('style'); s.id = 'idmp-about-css'; s.textContent = CSS; global.document.head.appendChild(s); }
  function close() { var o = global.document.getElementById('idmp-about'); if (o) { o.remove(); console.log('§ABOUT-WINDOW close'); } }
  function credits(body) { var f = el('iframe'); f.id = 'creditsFrame'; f.title = M('Credits'); f.style.cssText = 'flex:1;width:100%;border:0;overflow:auto'; f.src = 'credits.html'; body.appendChild(f); }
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
      if (i === 0) about(body);
      else if (i === 1) credits(body);
      else if (i === 2) { var pre = el('pre'); pre.textContent = getInfo(); body.appendChild(pre); }
      else if (i === 3) trace(body, tabs.children[3]);
      console.log('§ABOUT-WINDOW tab=' + i + ' label="' + tabs.children[i].textContent + '"');
    }
    tabs.children[3].textContent = tableModel(true).label;                                               // createTrace -> updateLogTable runs when the window is BUILT, so the label counts at open
    show(0);
    console.log('§ABOUT-WINDOW open=Y tabs=' + JSON.stringify([].map.call(tabs.children, function (b) { return b.textContent; })) + ' level=' + CL().CLogMgt.getLevel().getName() + ' levelEnabled=' + (levelEnabled() ? 'Y' : 'N'));
    return o;
  }
  function download(name, txt) { var a = el('a'); a.download = name; a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); global.document.body.appendChild(a); a.click(); a.remove(); }   // AMedia text/plain, Filedownload.save
  // FolderBrowser.java :90-130, :232-277: the path box (read only), the list by name, OK / Cancel; a row chosen stands in the path box, OK without a file says "Invalid file". One folder, so no Undo or folder rows. Size and last written: the twin's.
  function fileBrowser(F) {
    F.listFiles().then(function (files) {
      var v = el('div'), w = el('div', 'aw aw-files'), t = el('div', 'aw-title'), p = el('input'), b = el('div', 'aw-body'), tb = el('table', 'idmp-grid'), foot = el('div', 'aw-foot'), picked = null, shut = function () { v.remove(); };
      v.id = 'idmp-about-view'; t.appendChild(el('span', null, 'File Browser')); var x = el('button', 'aw-x', '×'); x.onclick = shut; t.appendChild(x); p.readOnly = true; p.value = F.getLogDirectory();
      files.forEach(function (f) { var tr = el('tr'); tr.setAttribute('data-log-name', f.name); [f.name, f.size + ' bytes', ts(f.last)].forEach(function (c) { tr.appendChild(el('td', null, c)); });
        tr.onclick = function () { picked = f.name; p.value = F.getLogDirectory() + '/' + f.name; [].forEach.call(tb.rows, function (r) { r.classList.toggle('sel', r === tr); }); }; tb.appendChild(tr); });
      var ok = el('button', 'run', 'OK'), no = el('button', null, 'Cancel'); ok.setAttribute('data-log-ok', '1'); no.onclick = shut;
      ok.onclick = function () { if (!picked) { env.error('Invalid file'); return; } shut(); F.read(picked).then(function (txt) { download(picked, txt); console.log('§ABOUT-WINDOW logfile name=' + picked + ' chars=' + txt.length); }); };
      b.appendChild(tb); foot.appendChild(ok); foot.appendChild(no); [t, p, b, foot].forEach(function (e) { w.appendChild(e); }); v.appendChild(w); global.document.body.appendChild(v);
      console.log('§ABOUT-WINDOW logfiles=' + files.length);
    });
  }
  function about(body) {
    var v = el('div', 'aw-main'), img = el('img'); img.alt = ''; img.src = env.logo(); v.appendChild(img);
    v.appendChild(el('div', null, SUB_TITLE)); var ver = el('div', null, env.version()); ver.setAttribute('data-about-version', '1'); v.appendChild(ver);
    LINKS.forEach(function (l) { var a = el('a', null, l[0]); a.href = l[1]; a.target = '_blank'; a.rel = 'noopener'; v.appendChild(a); });
    body.appendChild(v);
  }
  function trace(body, tabEl) {
    var C = CL(), r1 = el('div', 'aw-row'), lab = el('span', null, 'Trace Level:'), sel = el('select'); sel.setAttribute('data-about-level', '1');
    C.CLogMgt.LEVELS.forEach(function (l) { var op = el('option', null, l.getName()); op.value = l.getName(); sel.appendChild(op); });
    sel.value = C.CLogMgt.getLevel().getName();
    var en = levelEnabled(); sel.disabled = !en; if (en) { sel.title = TOOLTIP; lab.title = TOOLTIP; }
    sel.onchange = function () { var l = C.CLogMgt.saveLevel(sel.value); console.log('§ABOUT-WINDOW level=' + l.getName() + ' stored=' + C.CLogMgt.getStoredLevel()); };   // setTraceLevel :585-597
    r1.appendChild(lab); r1.appendChild(sel); body.appendChild(r1);
    if (en) { var lg = el('button', null, 'iDempiere Log'); lg.title = 'Download iDempiere log file from server'; lg.setAttribute('data-about-logfile', '1'); lg.onclick = function () { fileBrowser(C.CLogFile); }; r1.appendChild(lg); }   // :271-276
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
    save.onclick = function () {                                                                             // downloadLog: trace.log
      var txt = getErrorInfo(ui.errorsOnly); download('trace.log', txt);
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

  // env = { CLog, Msg, query(sql, params) -> rows, session() -> {user, role, client, org}, context() -> {#key: value}, seedName(), logo() -> url, version() -> text, error(text) }
  function init(e) { env = e; return API; }
  var API = { init: init, open: open, close: close, isAdministrator: isAdministrator, levelEnabled: levelEnabled, tableModel: tableModel, truncate: truncate, ts: ts,
    getInfo: getInfo, getInfoDetail: getInfoDetail, getErrorInfo: getErrorInfo, TOOLTIP: TOOLTIP, MAXLEN: MAXLEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.AboutWindow = API;
})(typeof window !== 'undefined' ? window : globalThis);
