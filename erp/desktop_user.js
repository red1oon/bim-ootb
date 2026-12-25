// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
//
// desktop_user.js - the header's right end and what its links open, as legacy's desktop has it (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-SHELL open list; Witness: W-LF-SHELL H1-H4, A1). READ THE LOG: §USERPANEL lines.
//   label, links   UserPanel.java:90-150 (user, tenant, organisation, role; Feedback, Preference, Change Role, Log Out), on a phone the user's name and the links in a popup (:352-400)
//   Role Info      UserPanel.java:225-240 -> MRole.toStringX (MRole.java:721-749)
//   Feedback       UserPanel.java:125-145 -> DefaultFeedbackService: FeedbackRequestWindow (a R_Request with its attachment), WEMailDialog
//   sign-in rows   UserPreference.savePreference (UserPreference.java:115-140), MUserPreference.getUserPreference (:80-105), DashboardController.updatePreferences (:1329-1367)
// The page hands in what it owns through DesktopFrame.init(host); this file reads that host (DesktopFrame.host()). No window or tenant is named here.
(function (global) {
  'use strict';
  var D = global.document, $ = function (id) { return D.getElementById(id); };
  function F() { return global.DesktopFrame; }
  function H() { return F().host(); }
  function q(sql) { return H().rows(sql); }   // the host's reader under the name desktop_frame.js and ad_userdef.js read through (a handle the code dictionary knows)
  function app() { return global.APP || {}; }
  function log(m) { console.log('§USERPANEL ' + m); }
  function el(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function phone() { return global.innerWidth <= 760; }

  // ---- the label and the links ----
  function where(s) { return s.client.name + '.' + (s.org && Number(s.org.id) ? s.org.name : '*'); }
  function draw() {
    var s = H().session(); if (!s) return;
    $('idmp-ctx').textContent = phone() ? s.user.name : s.user.name + '@' + where(s) + '/' + s.role.name;
    [['idmp-feedback-btn', 'Feedback', 'Feedback'], ['idmp-pref-btn', 'Preference', 'Preference'], ['idmp-role-btn', 'changeRole', 'Change Role'], ['idmp-switch-btn', 'Logout', 'Log Out']].forEach(function (l) { $(l[0]).textContent = H().msg(l[1], l[2]); });
    var m = H().config('ZK_DESKTOP_HEADER_MESSAGE_VALUE'); $('idmp-sysmsg').textContent = m && String(m).trim() ? H().msg(m, m) : '';   // header.zul: the message after the Menu button
  }
  function roleInfo() {
    var s = H().session(), r = q('SELECT iscanexport AS x, iscanreport AS p FROM ad_role WHERE ad_role_id=' + Number(s.role.id))[0] || {}, yn = function (v) { return H().msg(v === 'Y' ? 'Yes' : 'No', v === 'Y' ? 'Yes' : 'No'); }, E = H().element;
    var out = [E('AD_Role_ID') + '=' + s.role.name + ' - ' + E('IsCanExport') + '=' + yn(r.x) + ' - ' + E('IsCanReport') + '=' + yn(r.p), ''];
    H().roleOrgs().forEach(function (o) { out.push(E('AD_Client_ID') + '=' + (Number(o.client) ? s.client.name : 'System') + ' - ' + E('AD_Org_ID') + '=' + (Number(o.id) ? o.name : '*') + (o.readOnly ? ' r/o' : '')); });
    out.push('');
    q("SELECT t.tablename AS t, a.accesstyperule AS k, a.isreadonly AS ro, a.isexclude AS x FROM ad_table_access a JOIN ad_table t ON t.ad_table_id=a.ad_table_id WHERE a.isactive='Y' AND a.ad_role_id=" + Number(s.role.id)).forEach(function (a) {   // MTableAccess.toStringX :101-116
      out.push(E('AD_Table_ID') + '=' + a.t + ' - ' + (a.k === 'E' ? 'CanExport=' + (a.x !== 'Y') : a.k === 'R' ? 'CanReport=' + (a.x !== 'Y') : E('IsReadOnly') + '=' + (a.ro === 'Y')) + ' - ' + (a.x === 'Y' ? H().msg('Exclude', 'Exclude') : H().msg('Include', 'Include'))); });
    return out.join('\n').replace(/\n+$/, '');
  }
  function clickLabel() {
    if (phone()) return phonePopup();
    var d = F().dialog(H().msg('RoleInfo', 'Role Info')); d.box.id = 'idmp-roleinfo'; d.body.appendChild(el('div', 'df-text', roleInfo())); d.ok(function () {}, true); log('role info');
  }
  function phonePopup() {   // openMobileUserPanelPopup: name <address>, role, tenant.organisation, warehouse, then the links
    var old = $('idmp-userpop'); if (old) { old.remove(); return; }
    var s = H().session(), u = q('SELECT email AS e FROM ad_user WHERE ad_user_id=' + Number(s.user.id))[0] || {}, p = el('div', 'df-pop'), r = $('idmp-ctx').getBoundingClientRect(); p.id = 'idmp-userpop'; p.style.right = '4px'; p.style.top = r.bottom + 4 + 'px';
    [s.user.name + (u.e ? ' <' + u.e + '>' : ''), s.role.name, where(s), s.warehouse && s.warehouse.name].filter(Boolean).forEach(function (t) { p.appendChild(el('div', 'df-line', t)); });
    D.querySelectorAll('#idmp-user-links button').forEach(function (b) { var c = el('button', 'df-link', b.textContent); c.type = 'button'; c.addEventListener('click', function () { p.remove(); b.click(); }); p.appendChild(c); }); D.body.appendChild(p);
  }

  // ---- Feedback ----
  function feedbackMenu(anchor) {
    var old = $('idmp-feedback'); if (old) { old.remove(); return; } var p = el('div', 'df-pop'), r = anchor.getBoundingClientRect(); p.id = 'idmp-feedback'; p.style.left = r.left + 'px'; p.style.top = r.bottom + 'px';
    [['RequestNew', 'Create New Request', '\ud83d\udcac', createRequest], ['EMailSupport', 'EMail to Support', '\u2709', emailSupport]].forEach(function (m) { var b = el('button', 'df-link'); b.type = 'button'; b.appendChild(el('span', 'ic', m[2])); b.appendChild(el('span', 'nm', H().msg(m[0], m[1]))); b.addEventListener('click', function () { p.remove(); m[3](); }); p.appendChild(b); });
    D.body.appendChild(p);
  }
  function drawnPage() {   // the page itself drawn into a canvas (legacy's fallback is html2canvas): an SVG that holds the document
    var w = global.innerWidth, h = global.innerHeight, c = D.documentElement.cloneNode(true); c.querySelectorAll('script, iframe, img, link, #idmp-loading').forEach(function (e) { e.remove(); }); c.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject width="100%" height="100%">' + new XMLSerializer().serializeToString(c) + '</foreignObject></svg>', i = new Image();
    return new Promise(function (ok, no) { i.onload = function () { var k = D.createElement('canvas'); k.width = w; k.height = h; var g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(i, 0, 0); k.toBlob(function (b) { b ? ok(b) : no(new Error('no picture')); }, 'image/png'); }; i.onerror = function () { no(new Error('the page could not be drawn')); }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  }
  function screenshot() {   // DefaultFeedbackService.getCaptureScreenshotScript: the browser's own capture of this tab, else the drawn page; none = no picture entry
    var md = global.navigator.mediaDevices, live = md && md.getDisplayMedia ? md.getDisplayMedia({ preferCurrentTab: true, displaySurface: 'browser' }).then(function (st) {
      var v = D.createElement('video'); v.srcObject = st; return new Promise(function (ok) { v.onloadedmetadata = ok; }).then(function () { return v.play(); }).then(function () { var k = D.createElement('canvas'); k.width = v.videoWidth; k.height = v.videoHeight; k.getContext('2d').drawImage(v, 0, 0); st.getTracks().forEach(function (t) { t.stop(); }); return new Promise(function (ok) { k.toBlob(ok, 'image/png'); }); }); }) : Promise.reject(new Error('no capture'));
    return live.catch(drawnPage).then(function (b) { return b.arrayBuffer(); }).then(function (a) { return { name: 'screenshot.png', data: new Uint8Array(a), removable: true }; }).catch(function (e) { log('no screenshot: ' + e.message); return null; });
  }
  function logFile() { var A = global.AboutWindow; return { name: 'idempiere-log.txt', data: new TextEncoder().encode(A ? A.getErrorInfo(false) : ''), removable: false }; }   // FeedbackManager.getLogAttachment
  function gather(open) { screenshot().then(function (pic) { open([logFile()].concat(pic ? [pic] : [])); }); }
  function attachments(host, foot, files) {   // AttachmentItem per file, and the upload button at the footer's left
    var fill = function () { host.textContent = ''; files.forEach(function (f, i) { var s = el('span', 'df-file'); s.appendChild(el('span', 'nm', f.name)); if (f.removable) { var x = el('button', 'df-filex', '\u00d7'); x.type = 'button'; x.addEventListener('click', function () { files.splice(i, 1); fill(); }); s.appendChild(x); } host.appendChild(s); }); }; fill();
    var b = el('button', 'df-attach', '\ud83d\udcce'), inp = el('input'); b.type = 'button'; b.title = H().msg('Attachment', 'Attachment'); inp.type = 'file'; inp.hidden = true; b.addEventListener('click', function () { inp.click(); });
    inp.addEventListener('change', function () { var f = inp.files[0]; if (f) f.arrayBuffer().then(function (a) { files.push({ name: f.name, data: new Uint8Array(a), removable: true }); fill(); inp.value = ''; }); }); foot.prepend(b, inp, el('span', 'df-gap'));
  }
  function createRequest() { gather(function (files) {   // FeedbackRequestWindow
    var t = q("SELECT ad_table_id AS id, accesslevel AS a FROM ad_table WHERE lower(tablename)='r_request'")[0]; if (!t || !H().canUpdate(t.id, t.a)) { H().tell(H().msg('AccessTableNoUpdate', 'With your current role, you cannot update this information')); return; }
    var d = F().dialog(H().msg('RequestNew', 'Create New Request')), E = H().element, f = {}; d.box.id = 'idmp-request'; d.box.classList.add('df-request');
    var field = function (col, tag) { d.body.appendChild(el('label', 'df-l', E(col))); var i = el(tag); i.setAttribute('data-col', col.toLowerCase()); d.body.appendChild(i); return (f[col] = i); };
    var pick = function (col, first) { var s = field(col, 'select'), ls = H().lookup('r_request', col); ls.forEach(function (o) { var p = el('option', null, o.name); p.value = o.id; s.appendChild(p); }); if (first != null) s.value = String(first); else s.selectedIndex = ls.length > 1 ? 1 : -1; };   // the context value, else getItemAtIndex(1), as legacy
    pick('R_RequestType_ID'); pick('Priority'); field('Summary', 'textarea'); pick('SalesRep_ID', app().actor);   // #SalesRep_ID = the signed-in user (RolePanel.setUserID)
   
    d.body.appendChild(el('label', 'df-l', H().msg('Attachment', 'Attachment'))); var box = el('div', 'df-files'); d.body.appendChild(box);
    d.ok(function () {
      var empty = ['R_RequestType_ID', 'Priority', 'Summary', 'SalesRep_ID'].filter(function (c) { return f[c].value === ''; })[0];
      if (empty) { f[empty].setCustomValidity(H().msg('FillMandatory', 'Fill mandatory fields: ')); f[empty].reportValidity(); f[empty].oninput = function () { this.setCustomValidity(''); }; log('request refused empty=' + empty); return false; }
      H().save('r_request', { ad_org_id: Number(app().orgId) || 0, r_requesttype_id: Number(f.R_RequestType_ID.value), priority: f.Priority.value, summary: f.Summary.value, salesrep_id: Number(f.SalesRep_ID.value) }, function (r) {
        if (!r.ok) { H().tell(H().msg('SaveError', 'Could not save changes: ') + (r.error || '')); log('request saved=false ' + (r.error || '')); return; }
        H().attach(t.id, r.id, files).then(function (a) { log('request saved=true id=' + r.id + ' attachment=' + a); H().tell(H().msg('Saved', 'Record saved')); });
      });
    });
    attachments(box, d.foot, files); log('request open files=' + files.map(function (x) { return x.name; }).join(','));
  }); }

  // the message editor's toolbar: [tooltip, command, glyph] in the order legacy's CKEditor shows them
  var EDIT = [['Undo (Ctrl+Z)', 'undo', '\u21b6'], ['Redo (Ctrl+Y)', 'redo', '\u21b7'], ['Select All', 'selectAll', '\u25a3'], ['Bold (Ctrl+B)', 'bold', 'B'], ['Italic (Ctrl+I)', 'italic', 'I'], ['Underline (Ctrl+U)', 'underline', 'U'], ['Strikethrough', 'strikeThrough', 'S'], ['Subscript', 'subscript', 'x\u2082'], ['Superscript', 'superscript', 'x\u00b2'], ['Remove Format', 'removeFormat', 'T\u2093'],
    ['Insert/Remove Numbered List', 'insertOrderedList', '1.'], ['Insert/Remove Bulleted List', 'insertUnorderedList', '\u2022'], ['Decrease Indent', 'outdent', '\u21e4'], ['Increase Indent', 'indent', '\u21e5'], ['Align Left', 'justifyLeft', '\u2261'], ['Center', 'justifyCenter', '\u2263'], ['Align Right', 'justifyRight', '\u2262'], ['Justify', 'justifyFull', '\u2630'], ['Unlink', 'unlink', '\u2702'], ['Insert Horizontal Line', 'insertHorizontalRule', '\u2015']];
  function emailSupport() { gather(function (files) {   // DefaultFeedbackService.EmailSupportAction -> WEMailDialog
    var s = H().session(), u = q('SELECT email AS e, emailuser AS u FROM ad_user WHERE ad_user_id=' + Number(s.user.id))[0] || {}, sys = q('SELECT name AS n, supportemail AS e FROM ad_system')[0] || {}, d = F().dialog(H().msg('EMailSupport', 'EMail to Support')), g = el('div', 'df-mail'); d.box.id = 'idmp-email'; d.box.classList.add('df-email'); d.body.appendChild(g);
    var valid = function (a) { return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(String(a || '')); }, line = function (lab, c) { g.appendChild(el('span', 'df-ml', lab)); g.appendChild(c); return c; }, text = function (lab, col, v) { var i = el('input'); i.type = 'text'; i.value = v || ''; i.setAttribute('data-col', col); return line(lab, i); }, M = function (v, en) { return H().msg(v, en) + ':'; };
    text(M('From', 'From'), 'from', valid(u.e) && u.u ? u.e : '').disabled = true;   // MUser.isEMailValid and isCanSendEMail
    var person = function (lab, col) {   // the user search; a picked user's address goes in front of what is there (addTo / addCC, first = true)
      var w = el('span', 'df-search'), toInput = el('input'), b = el('button', null, '\u22ef'), ls = el('datalist'); ls.id = 'idmp-mail-' + col; toInput.setAttribute('list', ls.id); toInput.setAttribute('data-col', col + '_user'); b.type = 'button'; b.addEventListener('click', function () { toInput.focus(); if (toInput.showPicker) toInput.showPicker(); });
      var us = q("SELECT name AS n, email AS e FROM ad_user WHERE isactive='Y' AND email IS NOT NULL AND ad_client_id IN (0," + Number(app().clientId) + ') ORDER BY name'); us.forEach(function (x) { var o = el('option'); o.value = x.n; ls.appendChild(o); }); w.appendChild(toInput); w.appendChild(b); w.appendChild(ls); line(lab, w); var t = text('', col, '');
      toInput.addEventListener('change', function () { var x = us.filter(function (y) { return y.n === toInput.value; })[0]; if (x) t.value = t.value ? x.e + ',' + t.value : x.e; }); return t; };
    var to = person(M('To', 'To'), 'to'), cc = person(M('Cc', 'Cc'), 'cc'), list = function (n) { return String(H().config(n) || '').split(',').map(function (x) { return x.trim(); }).filter(valid).join(','); };
    to.value = list('FEEDBACK_EMAIL_TO') || sys.e || ''; cc.value = list('FEEDBACK_EMAIL_CC');
    var rr = el('label', 'df-chk'), rc = el('input'); rc.type = 'checkbox'; rr.appendChild(rc); rr.appendChild(D.createTextNode(' ' + H().msg('RequestReadReceipt', 'Request a Read Receipt'))); line('', rr);
    var subj = text(M('Subject', 'Subject'), 'subject', H().msg('FeedBackHeader', '').replace(/@#System_Name@/g, sys.n || '').trim()), box = line(M('Attachment', 'Attachment'), el('div', 'df-files'));
    var bar = el('div', 'df-edbar'), ed = el('div', 'df-editor'); ed.contentEditable = 'true'; ed.setAttribute('data-col', 'message'); EDIT.forEach(function (c) { var b = el('button', null, c[2]); b.type = 'button'; b.title = c[0]; b.addEventListener('mousedown', function (e) { e.preventDefault(); ed.focus(); D.execCommand(c[1]); }); bar.appendChild(b); }); d.body.appendChild(bar); d.body.appendChild(ed);
    d.ok(function () {
      if (!to.value) return false;   // onEvent A_OK: no address, nothing happens
      var why = 'a browser has no mail server'; H().save('ad_usermail', { ad_user_id: Number(s.user.id), subject: subj.value, mailtext: ed.innerHTML, emailfrom: valid(u.e) ? u.e : null, recipientto: to.value, recipientcc: cc.value || null, messageid: why, isdelivered: 'N' }, function (r) { log('email sent=false recorded=' + r.ok); H().tell(H().msg('MessageNotSent', 'Message not sent.\n\nProblem: ') + ' ' + why); });
      return false;
    });
    attachments(box, d.foot, files); log('email open files=' + files.map(function (x) { return x.name; }).join(','));
  }); }

  // ---- what a sign-in writes ----
  function signinRows(choice) {
    var A = app(), user = Number(A.actor), u = q('SELECT ad_client_id AS c FROM ad_user WHERE ad_user_id=' + user)[0], own = Number(u ? u.c : A.clientId), ops = [], n = {};
    var have = {}; q("SELECT ad_preference_id AS id, attribute AS a, value AS v FROM ad_preference WHERE preferencefor='W' AND ad_window_id IS NULL AND ad_process_id IS NULL AND ad_user_id=" + user + ' AND ad_client_id=' + own).forEach(function (r) { have[r.a] = r; });
    var DEF = { MenuCollapsed: 'N', HelpCollapsed: 'N', HeaderCollapsed: 'N', RecordInfoDefaultTab: 'C' };   // UserPreference.VALUES
    ['Language', 'Role', 'Client', 'Organization', 'Warehouse', 'MenuCollapsed', 'HelpCollapsed', 'HeaderCollapsed', 'RecordInfoDefaultTab'].forEach(function (a) {
      var r = have[a], v = a in DEF ? (r && r.v != null ? String(r.v) : DEF[a]) : String(choice[a]); if (v === '' || (r && String(r.v) === v)) return;
      ops.push(r ? H().op('update', 'ad_preference', { id: r.id, changes: { value: { old: r.v, new: v } } }) : H().op('create', 'ad_preference', { fields: { ad_client_id: own, ad_org_id: 0, ad_user_id: user, attribute: a, value: v, preferencefor: 'W', isactive: 'Y' } }));
    }); n.preference = ops.length;
    if (!q('SELECT ad_userpreference_id AS id FROM ad_userpreference WHERE ad_user_id=' + user + ' AND ad_client_id=' + Number(A.clientId)).length) ops.push(H().op('create', 'ad_userpreference', { fields: { ad_org_id: 0, ad_user_id: user, autocommit: 'Y', autonew: 'Y', automaticdecimalplacesforamoun: 0, toggleondoubleclick: 'N', isdetailedzoomacross: 'N', isusesimilarto: 'N', viewfindresult: '0', isreadonlysession: 'N', isshowtechnicalinfonhelp: 'N', isactive: 'Y' } }));
    n.userpreference = ops.length - n.preference;
    var g = F().gadgets(), ps = F().prefs(), at = ops.length;
    if (g) { g.allowed.forEach(function (x) { if (!ps.some(function (p) { return Number(p.content) === Number(x.id); })) ops.push(H().op('create', 'pa_dashboardpreference', { fields: F().gadgetRow(x, 'Y') })); });
      ps.forEach(function (p) { if (!g.allowed.some(function (x) { return Number(p.content) === Number(x.id); })) ops.push(H().op('delete', 'pa_dashboardpreference', { id: p.id })); }); }
    n.dashboard = ops.length - at;
    if (ops.length) H().write(ops, function (ok) { log('sign-in rows ' + JSON.stringify(n) + ' saved=' + ok); }); else log('sign-in rows {} nothing differs');
  }

  function init() {
    $('idmp-ctx').addEventListener('click', clickLabel); $('idmp-feedback-btn').addEventListener('click', function (e) { e.stopPropagation(); feedbackMenu(e.currentTarget); }); $('idmp-role-btn').addEventListener('click', function () { H().changeRole(); }); $('idmp-switch-btn').addEventListener('click', function () { H().logout(); });
    D.addEventListener('mousedown', function (e) { ['idmp-feedback', 'idmp-userpop'].forEach(function (i) { var p = $(i); if (p && !e.target.closest('#' + i + ', #idmp-feedback-btn, #idmp-ctx')) p.remove(); }); });
    D.addEventListener('keydown', function (e) { if (e.code !== 'KeyU' || !H().session() || D.body.classList.contains('idmp-signin') || e.altKey === e.ctrlKey) return; e.preventDefault(); if (e.altKey) emailSupport(); else createRequest(); });   // UserPanel.onEvent: Alt+U, Ctrl+U
    global.addEventListener('resize', function () { if (H().session()) draw(); });
  }
  global.DesktopUser = { init: init, draw: draw, roleInfo: roleInfo, signinRows: signinRows };
})(typeof window !== 'undefined' ? window : globalThis);
