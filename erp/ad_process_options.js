// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LF-RUNASJOB (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-PROCDLG SLICE 2). READ THE LOG: §PROC_JOB.
// ad_process_options.js: what the process dialog asks besides the parameters. Ports org.adempiere.webui.apps AbstractProcessDialog.java:396-460 (inputParameterLayout: Run as Job, Notification Type),
//   BackgroundJob.java:118-180 (run) and BackgroundJobCallable.java:97-210 (doRun). No process and no window is named here; every text, list and limit is the dictionary's.
//   A browser is its own server: the job runs in this page after legacy's one second, so a page closed inside that second leaves the instance IsProcessing = Y.
(function (g) {
  'use strict';
  var NOTIFICATION_TYPES = 344, DELAY = 1000;   // MPInstance.NOTIFICATIONTYPE_AD_Reference_ID; BackgroundJob.initialDelay
  function el(tag, text) { var e = document.createElement(tag); if (text != null) e.textContent = text; return e; }
  function line(label, input) { var d = el('div'); d.className = 'fld'; d.appendChild(el('label', label)); d.appendChild(input); return d; }

  // jobPlan — who sees the box and how it stands: { shown, checked, locked } by BACKGROUND_JOB_ALLOWED, BACKGROUND_JOB_BY_DEFAULT and AD_Process.ExecutionType (B = force background, F = force foreground)
  function jobPlan(config, executionType) {
    if (config('BACKGROUND_JOB_ALLOWED') !== 'Y') return { shown: false, checked: false, locked: false };
    if (executionType === 'B') return { shown: true, checked: true, locked: true };
    if (executionType === 'F') return { shown: false, checked: false, locked: true };
    return { shown: true, checked: config('BACKGROUND_JOB_BY_DEFAULT') === 'Y', locked: false };
  }

  // jobRow(host, proc, pane) -> { isJob(), type(), missing() }: the two rows under the parameters. host = the page's host (rows, config, msg, element, userId)
  function jobRow(host, proc, pane) {
    var plan = jobPlan(host.config, proc.executionType), box = el('input'), cap = el('label'), list = el('select'), label = host.element('NotificationType', 'Notification Type');
    if (!plan.shown) return { isJob: function () { return plan.checked; }, type: function () { return null; }, missing: function () { return null; } };
    box.type = 'checkbox'; box.checked = plan.checked; box.disabled = plan.locked; box.setAttribute('data-proc-job', '1'); cap.className = 'procchk'; cap.appendChild(box); cap.appendChild(document.createTextNode(' ' + host.element('IsRunAsJob', 'Run as Job')));
    pane.appendChild(line('', cap));
    list.setAttribute('data-proc-notify', '1'); list.appendChild(el('option', '')).value = '';
    host.rows("SELECT value, name FROM ad_ref_list WHERE ad_reference_id=" + NOTIFICATION_TYPES + " AND isactive='Y' AND value<>'X' ORDER BY name").forEach(function (r) { list.appendChild(el('option', r.name)).value = r.value; });
    var own = (host.rows('SELECT notificationtype AS t FROM ad_user WHERE ad_user_id=' + Number(host.userId))[0] || {}).t; list.value = own && own !== 'X' ? own : '';
    var row = line(label, list), show = function () { row.style.display = box.checked ? '' : 'none'; }; pane.appendChild(row); box.addEventListener('change', show); show();
    return { isJob: function () { return box.checked; }, type: function () { return list.value || null; }, missing: function () { return box.checked && !list.value ? host.msg('FillMandatory', 'Fill mandatory fields:') + ' ' + label : null; } };
  }

  // reportRow(host, proc, pane) — reportOptionLayout :485-560 for a report on a report view: View Report, Print Format, Summary; the user's last run fills them (listPrintFormat -> setReportTypeAndPrintFormat(getLastRun())).
  //   Only what comes out is offered: PDF, XLS and the document language are not in the list until each works (spec, part C). -> { values() } | null when the process is no such report
  var TYPES = [['', ''], ['HTML', 'HTML'], ['CSV', 'CSV'], ['XLSX', 'XLSX']];
  function reportRow(host, proc, pane) {
    if (!proc.isReport || !Number(proc.ad_reportview_id)) return null;
    var row = el('div'), type = el('select'), fmt = el('select'), sum = el('input'), cap = el('label'), exp = (host.rows('SELECT iscanexport AS e FROM ad_role WHERE ad_role_id=' + Number(host.roleId))[0] || {}).e !== 'N'; row.className = 'procrep';
    var put = function (label, e) { var l = el('label', label); l.appendChild(e); row.appendChild(l); };
    TYPES.forEach(function (t) { if (exp || t[0] === '' || t[0] === 'HTML') type.appendChild(el('option', t[1])).value = t[0]; }); type.setAttribute('data-proc-reptype', '1'); put(host.msg('view.report', 'View Report'), type);
    fmt.appendChild(el('option', '')).value = ''; host.rows('SELECT f.ad_printformat_id AS id, f.name AS n FROM ad_printformat f JOIN ad_reportview v ON v.ad_table_id=f.ad_table_id WHERE v.ad_reportview_id=' + Number(proc.ad_reportview_id) + " AND f.isactive='Y' AND f.ad_client_id IN (0," + Number(host.clientId) + ')')
      .sort(function (a, b) { return host.collate ? host.collate(String(a.n), String(b.n)) : String(a.n) < String(b.n) ? -1 : 1; }).forEach(function (f) { fmt.appendChild(el('option', f.n)).value = String(f.id); });
    fmt.setAttribute('data-proc-format', '1'); put(host.element('AD_PrintFormat_ID', 'Print Format'), fmt);
    sum.type = 'checkbox'; sum.setAttribute('data-proc-summary', '1'); cap.className = 'procchk'; cap.appendChild(sum); cap.appendChild(document.createTextNode(' ' + host.msg('Summary', 'Summary'))); row.appendChild(cap); pane.appendChild(row);
    var set = function (i) { if (!i) return; if (i.ad_printformat_id != null) fmt.value = String(i.ad_printformat_id); type.value = i.reporttype || ''; sum.checked = i.issummary === 'Y'; };
    set(host.rows('SELECT ad_printformat_id, reporttype, issummary FROM ad_pinstance WHERE ad_process_id=' + Number(proc.AD_Process_ID) + ' AND ad_user_id=' + Number(host.userId) + ' AND ad_client_id=' + Number(host.clientId) + " AND name IS NULL AND isactive='Y' ORDER BY created DESC LIMIT 1")[0]);
    return { set: set, values: function () { return { reporttype: type.value || null, ad_printformat_id: fmt.value ? Number(fmt.value) : null, issummary: sum.checked ? 'Y' : 'N' }; } };
  }

  // jobRefusal — BackgroundJob.run :121-142: the running jobs of the user, of the tenant, of the system against their limits -> legacy's message | null
  function jobRefusal(host) {
    var n = function (w) { return Number(host.rows("SELECT COUNT(*) AS n FROM ad_pinstance WHERE isprocessing='Y' AND isrunasjob='Y' AND isactive='Y'" + w)[0].n); }, max = function (name, d) { var v = parseInt(host.config(name), 10); return isNaN(v) ? d : v; }, client = ' AND ad_client_id=' + Number(host.clientId);
    if (n(client + ' AND COALESCE(ad_user_id,0)=' + Number(host.userId)) >= max('BACKGROUND_JOB_MAX_PER_USER', 5)) return host.msg('BackgroundJobExceedMaxPerUser', 'Exceed maximum number of running jobs allowed per user');
    if (n(client) >= max('BACKGROUND_JOB_MAX_PER_CLIENT', 10)) return host.msg('BackgroundJobExceedMaxPerClient', 'Exceed maximum number of running jobs allowed per tenant');
    if (n('') >= max('BACKGROUND_JOB_MAX_IN_SYSTEM', 20)) return host.msg('BackgroundJobExceedMaxInSystem', 'Exceed maximum number of running jobs allowed in the system');
    return null;
  }

  // logHtml — ProcessInfo.getLogInfo(true) :421-466: one table row per log line, date, number and message where it has them
  function logHtml(logs) {
    var e = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }, td = function (x) { return x == null || x === '' ? '' : '<td>' + e(x) + '</td>'; };
    return '<table width="100%" border="1" cellspacing="0" cellpadding="2">' + logs.map(function (l) { return '<tr>' + td(l.date) + td(l.number) + td(l.msg) + '</tr>'; }).join('') + '</table>';
  }

  // runJob(host, proc, type, writeInstance, start): writes the instance (IsRunAsJob, IsProcessing), tells "scheduled", starts the process a second later and reports its end.
  //   writeInstance(fields, cb(id | null)) stores the AD_PInstance with its parameters; start(done(res)) runs the process and hands its result over; options = the report's; files = what it leaves to download
  function runJob(host, proc, type, writeInstance, start, options) {
    var no = jobRefusal(host); if (no) { console.log('§PROC_JOB refused proc=' + proc.AD_Process_ID + ' ' + JSON.stringify(no)); host.show({ ok: false, message: no }); return; }
    writeInstance(Object.assign({ isrunasjob: 'Y', isprocessing: 'Y', notificationtype: type }, options || {}), function (id) {
      if (id == null) { host.show({ ok: false, message: host.msg('ProcessNoInstance', 'No Process Instance') }); return; }
      console.log('§PROC_JOB scheduled proc=' + proc.AD_Process_ID + ' instance=' + id + ' type=' + type);
      host.show({ ok: true, message: host.msg('BackgroundJobScheduled', 'The process has been scheduled as job.') });
      g.setTimeout(function () {
        try { start(function (res) { finish(host, proc, type, id, res); }); } catch (e) { finish(host, proc, type, id, { ok: false, message: String((e && e.message) || e), thrown: true }); }
      }, DELAY);
    });
  }
  // finish — BackgroundJobCallable.doRun: the mail and / or the note by the notification type, the note's line in the instance's log, IsProcessing = N in every case
  function finish(host, proc, type, id, res) {
    var text = res.message == null ? '' : String(res.message), logs = (res.result && res.result.logs) || [], end = function (msg, table, record) {
      var ops = msg ? [host.op('create', 'ad_pinstance_log', { fields: { ad_pinstance_id: id, log_id: 1, p_id: 0, p_msg: msg, ad_table_id: table || null, record_id: record || null } })] : [];
      ops.push(host.op('update', 'ad_pinstance', { id: id, changes: { isprocessing: { old: 'Y', new: 'N' } } }));
      host.commit(ops, function (ok) { console.log('§PROC_JOB done proc=' + proc.AD_Process_ID + ' instance=' + id + ' ok=' + (res.ok ? 'Y' : 'N') + ' note=' + (table ? record : 'none') + ' closed=' + ok); });
    };
    if (res.thrown) { end(text); return; }
    var mail = function (next) {
      if (type !== 'E' && type !== 'B') { next(); return; }
      var to = (host.rows('SELECT email AS e FROM ad_user WHERE ad_user_id=' + Number(host.userId))[0] || {}).e; if (!to) { console.log('§PROC_JOB mail none: the user has no address'); next(); return; }   // MClient.sendEMailAttachments :648
      host.save('ad_usermail', { ad_user_id: Number(host.userId), subject: proc.name, mailtext: text + ' ' + logs.map(function (l) { return [l.date, l.number, l.msg].filter(function (x) { return x != null && x !== ''; }).join(' \t'); }).join('\n'), recipientto: to, messageid: 'a browser has no mail server', isdelivered: 'N' }, function (r) { console.log('§PROC_JOB mail sent=false recorded=' + r.ok); next(); });
    };
    mail(function () {
      if (type !== 'N' && type !== 'B') { end(null); return; }
      var m = host.rows("SELECT ad_message_id AS i FROM ad_message WHERE value='BackgroundJob'")[0], tables = {}; host.rows("SELECT tablename AS t, ad_table_id AS i FROM ad_table WHERE tablename IN ('AD_PInstance','AD_Note')").forEach(function (r) { tables[r.t] = Number(r.i); });
      host.save('ad_note', { ad_message_id: m && m.i, ad_user_id: Number(host.userId), textmsg: proc.name + '\n' + text, ad_table_id: tables.AD_PInstance, record_id: id }, function (r) {
        if (!r.ok) { end(String(r.error)); return; }
        var files = (res.files || []).concat(logs.length ? [{ name: 'ProcessLog.html', data: new TextEncoder().encode(logHtml(logs)) }] : []), close = function () { end(host.msg('Created', 'Created') + ' ' + host.element('AD_Note_ID', 'Notice') + ' ' + r.id, tables.AD_Note, r.id); };
        if (files.length) host.attach(tables.AD_Note, r.id, files).then(close, close); else close();
      });
    });
  }

  var api = { jobPlan: jobPlan, jobRow: jobRow, reportRow: reportRow, jobRefusal: jobRefusal, logHtml: logHtml, runJob: runJob };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.AdProcessOptions = api;
})(typeof window !== 'undefined' ? window : globalThis);
