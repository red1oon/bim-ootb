// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md WO-40 "sharing a clash also opens the Request thread" (+ its "Amended 2026-11-29 (b)" paragraph). Witness: viewer/tests/witness_clash_request.js (W-CLASH-REQUEST).
// ISSUE: the admin shares a clash link and nothing records WHO it was given to; the work has no thread. Now ONE recipient field (an email or a phone number) names the assignee: at that moment the Request thread of that
//        assignee is created or extended in the ERP's signed ledger on this device, and the share goes out ADDRESSED (mailto: / wa.me/) with the link carrying &req=<the Request's r_request_uu>.
// READ THE LOG after every run:  §CLASH_REQUEST assignee=<masked> user=<new|found|none> request=<new|thread|none> update=<0|1> [refused=...]   §CLASH_SHARE via=<mailto|wa|sheet> to=<masked> [req=1|0]
//
// TWO PARTS.  (1) PURE (no DOM, no THREE, no database; node-testable): parseRecipient, mask, shareUrl, clashTexts, planShare - the whole decision "who is the assignee, which thread, what is written, what goes out".
//             (2) the viewer side (setupClashRequest): reads the ledger through A.requestLedger() (viewer/request_ledger.js - the ONE reader/writer of Requests), runs planShare, writes the plan as signed op groups, opens the sheet.
// WHAT LEGACY DOES (org.adempiere.base/src/org/compiere/model, read 2026-11-29):
//   MRequest(ctx, SalesRep_ID, R_RequestType_ID, Summary, isSelfService, trx) :143-165 - the constructor of "a Request for this sales rep": SalesRep_ID, the type, the Summary, IsSelfService; ConfidentialType and
//     ConfidentialTypeEntry from the TYPE when it has one. The status is the default open status of the type's category (MRequest.beforeSave; here the Site Task category's, as viewer/mission_processor.js ensures it).
//   MUser.get(ctx, name, password) :223-262 looks a user up by `EMail=?` (login by email) AND IsActive='Y'; a user who is not there is created with what is known. Here the same lookup (email, case-folded; a phone
//     compared on its digits), a user created with ONLY what was typed (Name = the address, EMail or Phone) and the mandatory columns' own AD defaults (AD_Column.DefaultValue, read from the dictionary, not typed here).
//   RequestEventHandler / MRequestUpdate: an Update row is one R_RequestUpdate copied from a Request that carries a Result (erp/request_changed.js owns that rule: ONE History/Update owner). A thread grows by Updates.
// THE THREAD = the open Request (its status isOpen) of the Site Task Request Type whose SalesRep_ID is the assignee. Found -> a new Update; not found -> a new Request + its first Update.
// THE LINK gains ONE parameter, &req=<r_request_uu>, only when a Request exists for this share (viewer/measure.js A._buildClashDeepLink(c, reqUU)). It does not parse `req` (WO-44 reads it).
(function (root) {
  'use strict';

  // ───────────────────────────────────────────────── the words (the message table is _TRL[key]; this English is the fallback) ─────────────────────────────────────────────────
  var DEFAULT_MSG = {
    ui_clashreq_btn: 'To a person',
    ui_clashreq_title: 'Share this clash to a person',
    ui_clashreq_prompt: 'Their email or WhatsApp number',
    ui_clashreq_go: 'Share and open the thread',
    ui_clashreq_other: 'Share another way',
    ui_clashreq_bad: 'Type an email address, or a phone number with its country code (+ then the digits).',
    ui_clashreq_nologin: 'Sign in to the ERP on this device to open the Request thread. The link goes out without one.',
    ui_clashreq_new: 'Request thread opened for {to}.',
    ui_clashreq_added: 'Added to the Request thread of {to}.',
    ui_clashreq_send_mail: 'Send by email',
    ui_clashreq_send_wa: 'Send by WhatsApp',
    ui_clashreq_wait: 'Writing the Request…',
    ui_clashreq_failed: 'The Request could not be written: {why}. The link goes out without it.'
  };
  function fill(t, o) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }

  // ───────────────────────────────────────────────── PURE ─────────────────────────────────────────────────
  // The recipient: ONE field, an email or a phone number.
  //   email  local@domain.tld, no spaces, no , ; < > ( )   -> key = lower-cased address
  //   phone  must carry its country code (a leading + or 00): https://wa.me/<number> takes the number "without any zeroes, brackets or dashes" in full international form; a local number cannot be addressed.
  //          Spaces, dashes, dots and brackets are allowed in what is typed; digits 7..15 (E.164 allows 15) -> value = '+' + digits, key = digits
  function parseRecipient(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return { ok: false, why: 'empty' };
    if (s.indexOf('@') >= 0) {
      if (/^[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]{2,}$/.test(s)) return { ok: true, kind: 'email', value: s, key: s.toLowerCase() };
      return { ok: false, why: 'not-an-email' };
    }
    if (/^[+0-9][0-9\s\-.()]*$/.test(s)) {
      var plus = s.charAt(0) === '+', digits = s.replace(/\D/g, '');
      if (!plus && digits.slice(0, 2) === '00') { plus = true; digits = digits.slice(2); }
      if (!plus) return { ok: false, why: 'no-country-code' };
      if (digits.length < 7 || digits.length > 15) return { ok: false, why: 'phone-length' };
      return { ok: true, kind: 'phone', value: '+' + digits, key: digits };
    }
    return { ok: false, why: 'not-an-address' };
  }
  // masked for the log (a log line carries no full address or number)
  function mask(p) {
    if (!p || !p.ok) return 'none';
    if (p.kind === 'email') { var at = p.key.indexOf('@'); return p.key.charAt(0) + '***' + p.key.slice(at); }
    return '+' + p.key.slice(0, 2) + '***' + p.key.slice(-2);
  }
  function digitsOf(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }

  // the clash as people read it: { discA, discB, nameA, nameB, storey, overlap_mm, severity, tol_mm, image? }
  // title + share text = the clash share's own format (viewer/share.js quickShare); updateText = what the thread's Update says
  function clashTexts(d, link) {
    var title = 'Clash: ' + d.discA + ' vs ' + d.discB + ' — ' + d.severity;
    var body = 'Clash: ' + d.discA + ' vs ' + d.discB + '\n' + d.nameA + ' / ' + d.nameB + '\nStorey ' + d.storey + ' — ' + d.overlap_mm + 'mm (' + d.severity + ')';
    var upd = title + '\n' + d.nameA + ' / ' + d.nameB + '\nStorey ' + d.storey + ' — ' + d.overlap_mm + ' mm, tolerance ' + d.tol_mm + ' mm' + (d.image ? '\nPhoto: ' + d.image : '') + '\n' + link;
    return { title: title, text: body + '\n\n' + link, summary: ('Clash: ' + d.discA + ' vs ' + d.discB + ' — ' + d.nameA + ' / ' + d.nameB).slice(0, 255), update: upd };
  }
  // the addressed share: mailto:<address> or https://wa.me/<digits>
  function shareUrl(p, title, text) {
    if (p.kind === 'email') return 'mailto:' + p.value + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text);
    return 'https://wa.me/' + p.key + '?text=' + encodeURIComponent(title + '\n' + text);
  }
  function sortIds(a, b) { var pa = a.id > 0, pb = b.id > 0; if (pa !== pb) return pa ? -1 : 1; return Math.abs(a.id) - Math.abs(b.id); }   // a seeded (positive) row before a ledger-minted (negative) one, each oldest first

  // planShare(input) -> the plan. Nothing is read or written here.
  //   input.recipient   what was typed
  //   input.login       the ERP login on this device ({actor, clientId, orgId}) or null (no login / role refused)
  //   input.users       [{id, name, email, phone, isactive}]            (AD_User rows)
  //   input.requests    [{id, uu, salesrep_id, r_requesttype_id, isopen('Y'|'N'), created, ad_client_id, ad_org_id}]  (the Requests of the ledger; filtered here)
  //   input.site        { typeId, openStatusId, confidentialtype? } | null   (the Site Task rows)  - null with a login = the write is refused (no Request type)
  //   input.projectId   C_Project_ID of the open model's pushed Project Order, or null
  //   input.docNo       the DocumentNo a new Request takes
  //   input.userDefaults  { column: value } - the AD defaults of AD_User's mandatory columns (read from the dictionary by the caller)
  //   input.clash       the clash descriptor (clashTexts)
  //   input.linkFor     function(reqUU|null) -> the deep link (viewer/measure.js A._buildClashDeepLink(c, reqUU))
  //   input.newUU       { request, user }  fresh UUs for rows this plan may create
  //   input.now         'YYYY-MM-DD HH:MM:SS'
  // -> { ok:false, why }                                  the recipient is not an email or a phone number: nothing is written, nothing goes out
  //    { ok:true, parsed, via:'mailto'|'wa', to, write:boolean, refused, user:{mode:'found',id}|{mode:'create',uu,fields}|null, thread:{mode:'thread',id,uu,row}|{mode:'new',uu,fields}|null,
  //      reqUU:(null when nothing is written), link, title, text, url, updateText, summary }
  function planShare(inp) {
    var p = parseRecipient(inp.recipient);
    if (!p.ok) return { ok: false, why: p.why };
    var out = { ok: true, parsed: p, via: p.kind === 'email' ? 'mailto' : 'wa', to: mask(p), write: false, refused: null, user: null, thread: null, reqUU: null };
    function finish() {
      var t = clashTexts(inp.clash, out.link = inp.linkFor(out.reqUU));
      out.title = t.title; out.text = t.text; out.updateText = t.update; out.summary = t.summary; out.url = shareUrl(p, t.title, t.text);
      return out;
    }
    if (!inp.login) { out.refused = 'no-login'; return finish(); }
    if (!inp.site || inp.site.typeId == null || inp.site.openStatusId == null) { out.refused = 'no-site-task-type'; return finish(); }
    out.write = true;
    // the assignee: the active AD_User with this EMail (case-folded) or this Phone (its digits)
    var hits = (inp.users || []).filter(function (u) {
      if (u.isactive != null && u.isactive !== 'Y') return false;
      return p.kind === 'email' ? String(u.email == null ? '' : u.email).trim().toLowerCase() === p.key : digitsOf(u.phone) === p.key;
    }).sort(sortIds);
    if (hits.length) {
      out.user = { mode: 'found', id: hits[0].id };
      var open = (inp.requests || []).filter(function (r) { return String(r.salesrep_id) === String(hits[0].id) && String(r.r_requesttype_id) === String(inp.site.typeId) && r.isopen === 'Y'; })
        .sort(function (a, b) { return String(a.created) < String(b.created) ? -1 : String(a.created) > String(b.created) ? 1 : sortIds(a, b); });
      if (open.length) { out.thread = { mode: 'thread', id: open[0].id, uu: open[0].uu, row: open[0] }; out.reqUU = open[0].uu; return finish(); }
    } else {
      var uf = { name: p.value, isactive: 'Y' };   // Created/Updated/CreatedBy/UpdatedBy/client/org come from the op's own stdDefaults (the signed-in login)
      Object.keys(inp.userDefaults || {}).forEach(function (c) { uf[c] = inp.userDefaults[c]; });
      if (p.kind === 'email') uf.email = p.value; else uf.phone = p.value;
      uf.ad_user_uu = inp.newUU.user;
      out.user = { mode: 'create', uu: inp.newUU.user, fields: uf };
    }
    // a new Request, as legacy's MRequest(ctx, SalesRep_ID, R_RequestType_ID, Summary, isSelfService) :143-165 makes it (salesrep_id is filled by the caller once the user has an id)
    var ct = inp.site.confidentialtype || 'C';
    var rf = { r_requesttype_id: inp.site.typeId, r_status_id: inp.site.openStatusId, priority: '5', priorityuser: '5', duetype: '5', confidentialtype: ct, confidentialtypeentry: ct, isescalated: 'N', isselfservice: 'N',
      processed: 'N', isinvoiced: 'N', requestamt: 0, documentno: inp.docNo, startdate: inp.now, r_request_uu: inp.newUU.request };
    if (inp.projectId != null) rf.c_project_id = inp.projectId;
    var t0 = clashTexts(inp.clash, '');
    rf.summary = t0.summary;
    out.thread = { mode: 'new', uu: inp.newUU.request, fields: rf };
    out.reqUU = inp.newUU.request;
    return finish();
  }
  // the log line of one share
  function requestLine(plan, done) {
    if (!plan.ok) return '§CLASH_REQUEST refused=invalid-recipient why=' + plan.why;
    done = done || {};
    return '§CLASH_REQUEST assignee=' + plan.to + ' user=' + (plan.user ? (plan.user.mode === 'create' ? 'new' : 'found') : 'none') + ' request=' + (plan.thread ? (plan.thread.mode === 'new' ? 'new' : 'thread') : 'none') +
      ' update=' + (done.update ? 1 : 0) + (plan.refused ? ' refused=' + plan.refused : '') + (done.error ? ' error=' + done.error : '');
  }
  function shareLine(via, plan, req) { return '§CLASH_SHARE via=' + via + ' to=' + (plan && plan.ok ? plan.to : 'none') + ' req=' + (req ? 1 : 0); }

  var API = { parseRecipient: parseRecipient, mask: mask, clashTexts: clashTexts, shareUrl: shareUrl, planShare: planShare, requestLine: requestLine, shareLine: shareLine, DEFAULT_MSG: DEFAULT_MSG };

  // ───────────────────────────────────────────────── the viewer side (a browser only) ─────────────────────────────────────────────────
  function setupClashRequest(A) {
    if (A.shareClashToPerson) return;
    function msg(k) { return (typeof _TRL !== 'undefined' && _TRL[k]) || DEFAULT_MSG[k] || k; }
    function uu() { return (root.crypto && root.crypto.randomUUID) ? root.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
    function two(n) { return (n < 10 ? '0' : '') + n; }
    function nowStr() { var d = new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()); }
    async function RLp() { if (!A.requestLedger) await A.lazy('missionproc'); return A.requestLedger(); }

    // the clash as people read it (the same fields clash_snag.js / share.js print)
    function describe(c, image) {
      var overlap = (typeof c[8] === 'number') ? c[8] : 0, sev = A._clashSeverity ? A._clashSeverity(overlap, A._currentClashRules) : { label: 'clash' };
      var sr = A.dbQuery('SELECT storey FROM elements_meta WHERE guid = ?', [c[0]]), tol = A._pairTolerance ? A._pairTolerance(A._currentClashRules, c[4], c[5]) : 0;
      return { discA: c[4] || '?', discB: c[5] || '?', nameA: c[6] || c[0], nameB: c[7] || c[1], storey: sr.length ? sr[0][0] : '?', overlap_mm: Math.round(overlap * 1000), severity: sev.label || 'clash',
        tol_mm: Math.round((tol || 0) * 1000), image: image || null };
    }
    // the AD defaults of AD_User's mandatory columns, from the dictionary: a quoted literal ('N'), a plain value (Y, 0, X); an expression (@..@, SYSDATE) is not a default here
    function userDefaults(RL) {
      var d = {};
      RL.rows("SELECT c.columnname AS col, c.defaultvalue AS dv FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id WHERE t.tablename = 'AD_User' AND c.ismandatory = 'Y' AND c.isactive = 'Y' AND c.defaultvalue IS NOT NULL AND c.defaultvalue <> ''", [])
        .forEach(function (r) {
          var v = String(r.dv).trim(), col = String(r.col).toLowerCase();
          if (/^@.*@$/.test(v) || /^SYSDATE$/i.test(v) || /_id$/.test(col) || col === 'created' || col === 'updated' || col === 'isactive') return;
          var m = /^'(.*)'$/.exec(v); v = m ? m[1] : v; d[col] = /^-?\d+(\.\d+)?$/.test(v) && col === 'failedlogincount' ? Number(v) : v;
        });
      return d;
    }
    function nextDocNo(RL) {
      var m = 999999; RL.rows('SELECT documentno FROM r_request', []).forEach(function (r) { var n = /^\d+$/.test(String(r.documentno)) ? Number(r.documentno) : NaN; if (n > m) m = n; });
      return String(m + 1);
    }
    // everything the plan needs from the ledger (nothing is written here)
    async function gather(RL, G, c, recipient, image) {
      var users = RL.rows('SELECT ad_user_id AS id, name, email, phone, isactive FROM ad_user', []);
      var site = null, requests = [], projectId = null, ud = {}, docNo = null;
      if (G.ok) {
        var db = await A._siteStore(), ST = await A._siteTaskRows(db);
        var ty = RL.rows("SELECT r_requesttype_id AS id, confidentialtype AS ct FROM r_requesttype WHERE r_statuscategory_id = ? AND isactive = 'Y' ORDER BY r_requesttype_id", [ST.cat])[0];
        if (ty && ST.nw) site = { typeId: ty.id, openStatusId: ST.nw.r_status_id, confidentialtype: ty.ct };
        if (site) {
          requests = RL.rows("SELECT r.r_request_id AS id, r.r_request_uu AS uu, r.salesrep_id AS salesrep_id, r.r_requesttype_id AS r_requesttype_id, s.isopen AS isopen, r.created AS created, r.ad_client_id AS ad_client_id, r.ad_org_id AS ad_org_id " +
            'FROM r_request r JOIN r_status s ON s.r_status_id = r.r_status_id WHERE r.r_requesttype_id = ?', [site.typeId]);
          var pr = RL.rows('SELECT c_project_id AS id FROM c_project WHERE value = ?', [A.activeBuilding])[0]; projectId = pr ? pr.id : null;
          ud = userDefaults(RL); docNo = nextDocNo(RL);
        }
      }
      return { users: users, input: { recipient: recipient, login: G.ok ? G.who : null, users: users, requests: requests, site: site, projectId: projectId, docNo: docNo, userDefaults: ud, clash: describe(c, image),
        linkFor: function (reqUU) { return A._buildClashDeepLink(c, reqUU); }, newUU: { request: uu(), user: uu() }, now: nowStr() } };
    }
    async function commitOk(RL, ops, what) {
      var r = await RL.commit(ops);
      if (!r || !r.committed) throw new Error(what + ' was not committed' + (r && r.reason ? ' (' + r.reason + ')' : ''));
      return r;
    }
    function idByUU(RL, table, uuv) { var r = RL.rows('SELECT ' + table + '_id AS id FROM ' + table + ' WHERE ' + table + '_uu = ?', [uuv])[0]; if (!r) throw new Error(table + ' ' + uuv + ' not in the ledger after its commit'); return r.id; }

    // A.shareClashToPerson(c, recipient, o) -> { ok, via, url, link, title, text, plan, wrote:{user,request,update}, req:<uu|null>, refused, error }
    //   Writes the thread (when there is a login and the recipient is valid) and returns the addressed share; the caller opens `url` (a user gesture). Never throws for a refusal.
    A.shareClashToPerson = async function (c, recipient, o) {
      if (!(A.clashRequestOn && A.clashRequestOn())) { console.log('§CLASH_REQUEST refused=off'); return { ok: false, refused: 'off' }; }   // WO-49: the switch (viewer/config.js) is off - nothing is read or written
      o = o || {};
      var RL = await RLp(), G = await RL.guard();
      var g = await gather(RL, G, c, recipient, o.image), plan = planShare(g.input);
      if (!plan.ok) { console.log(requestLine(plan)); return { ok: false, refused: 'invalid-recipient', why: plan.why }; }
      var res = { ok: true, via: plan.via, plan: plan, wrote: { user: false, request: false, update: false }, req: null, refused: plan.refused || (G.ok ? null : 'no-login'), error: null };
      if (!G.ok) res.why = G.why;
      if (plan.write) {
        try {
          var userId = plan.user.mode === 'found' ? plan.user.id : null;
          if (plan.user.mode === 'create') { await commitOk(RL, RL.create('ad_user', plan.user.fields), 'the user'); userId = idByUU(RL, 'ad_user', plan.user.uu); res.wrote.user = true; }
          var reqId = plan.thread.mode === 'thread' ? plan.thread.id : null;
          if (plan.thread.mode === 'thread') {
            var gg = await RL.guard(plan.thread.row); if (!gg.ok) throw new Error(gg.why);
          } else {
            var f = Object.assign({}, plan.thread.fields, { salesrep_id: userId });
            await commitOk(RL, RL.create('r_request', f), 'the Request'); reqId = idByUU(RL, 'r_request', plan.thread.uu); res.wrote.request = true;
          }
          res.req = plan.thread.uu;    // a Request exists for this share from here on: the link may carry it
          var d = RL.ops(reqId, { result: plan.updateText });
          if (!d.ok) throw new Error('the Update: ' + d.error);
          await commitOk(RL, d.ops, 'the Update'); res.wrote.update = true;
        } catch (e) { res.error = (e && e.message) || String(e); }
      }
      // the link carries &req= only when a Request exists for it
      res.link = A._buildClashDeepLink(c, res.req); res.title = plan.title; res.text = plan.text;
      if (res.req !== plan.reqUU || !plan.write) { var t = clashTexts(g.input.clash, res.link); res.title = t.title; res.text = t.text; }
      res.url = shareUrl(plan.parsed, res.title, res.text);
      console.log(requestLine(plan, { update: res.wrote.update, error: res.error }));
      console.log(shareLine(plan.via, plan, !!res.req));
      return res;
    };

    // the "other" way: no recipient, no Request - the link as the existing clash share sends it, through the system share sheet, else copied
    A.shareClashPlain = async function (c) {
      var link = A._buildClashDeepLink(c), t = clashTexts(describe(c), link), via = 'sheet';
      try { if (navigator.share) await navigator.share({ title: t.title, text: t.text }); else if (navigator.clipboard) await navigator.clipboard.writeText(t.text); }
      catch (e) { if (e && e.name === 'AbortError') return null; }
      console.log(shareLine(via, null, false));
      return { via: via, link: link };
    };

    // the sheet: one field + the suggestions of the ERP's known users; the addressed send is a second tap (a mail/WhatsApp hand-over needs its own user gesture, which the ledger writes use up)
    A.openClashRecipient = async function (c) {
      if (!(A.clashRequestOn && A.clashRequestOn())) { console.log('§CLASH_REQUEST refused=off'); return { ok: false, refused: 'off' }; }   // WO-49: the switch (viewer/config.js) is off - no sheet
      var ID = 'clashreq-panel', p = document.getElementById(ID);
      if (p && p.parentNode) p.parentNode.removeChild(p);
      var body = document.createElement('div');
      body.innerHTML = '<div style="font:600 17px sans-serif;color:#fff;margin:0 34px 8px 0"></div>' +
        '<input id="clashreq-to" type="text" list="clashreq-users" autocomplete="off" style="width:100%;box-sizing:border-box;min-height:44px;padding:8px 10px;border-radius:8px;border:1px solid #666;background:#111;color:#fff;font:16px sans-serif">' +
        '<datalist id="clashreq-users"></datalist><div id="clashreq-msg" style="color:#ffb74d;font:14px/1.4 sans-serif;margin:8px 0;min-height:20px"></div>' +
        '<div id="clashreq-actions" style="display:flex;gap:8px;flex-wrap:wrap"></div>';
      body.firstChild.textContent = msg('ui_clashreq_title');
      var inp = body.querySelector('#clashreq-to'), msgEl = body.querySelector('#clashreq-msg'), acts = body.querySelector('#clashreq-actions');
      inp.placeholder = msg('ui_clashreq_prompt');
      p = A.createPanel(ID, { closable: true, style: { position: 'fixed', top: '90px', left: '8px', zIndex: '2200', width: '340px', padding: '14px 12px' }, content: body });
      p.style.display = 'block';
      var BTN = 'flex:1;min-height:44px;border:0;border-radius:10px;font:600 15px sans-serif;cursor:pointer;';
      function button(id, text, bg, fn) { var b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = text; b.style.cssText = BTN + 'background:' + bg + ';color:#000'; b.addEventListener('click', fn); return b; }
      var go = button('clashreq-go', msg('ui_clashreq_go'), '#ff9100', async function () {
        var parsed = parseRecipient(inp.value);
        if (!parsed.ok) { msgEl.textContent = msg('ui_clashreq_bad'); console.log(requestLine({ ok: false, why: parsed.why })); return; }
        go.disabled = true; msgEl.textContent = msg('ui_clashreq_wait');
        var r;
        try { r = await A.shareClashToPerson(c, inp.value); } catch (e) { r = { ok: false, error: (e && e.message) || String(e) }; msgEl.textContent = fill(msg('ui_clashreq_failed'), { why: r.error }); go.disabled = false; return; }
        if (!r.ok) { msgEl.textContent = msg('ui_clashreq_bad'); go.disabled = false; return; }
        var line = r.refused === 'no-login' ? msg('ui_clashreq_nologin') : r.error ? fill(msg('ui_clashreq_failed'), { why: r.error }) : fill(msg(r.wrote.request ? 'ui_clashreq_new' : 'ui_clashreq_added'), { to: r.plan.to });
        msgEl.textContent = line;
        var a = document.createElement('a'); a.id = 'clashreq-send'; a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = msg(r.via === 'mailto' ? 'ui_clashreq_send_mail' : 'ui_clashreq_send_wa');
        a.style.cssText = BTN + 'background:#4fc3f7;color:#000;display:flex;align-items:center;justify-content:center;text-decoration:none';
        acts.innerHTML = ''; acts.appendChild(a);
      });
      var other = button('clashreq-other', msg('ui_clashreq_other'), '#bbb', function () { A.shareClashPlain(c); });
      acts.appendChild(go); acts.appendChild(other);
      // suggestions: the ERP's known users that have an email or a phone (name -> address)
      try {
        var RL = await RLp(), dl = body.querySelector('#clashreq-users');
        RL.rows("SELECT name, email, phone FROM ad_user WHERE isactive = 'Y' AND (COALESCE(email,'') <> '' OR COALESCE(phone,'') <> '') ORDER BY name", []).forEach(function (u) {
          var o = document.createElement('option'); o.value = u.email || u.phone; o.label = u.name; dl.appendChild(o);
        });
      } catch (e) { /* suggestions are a help, not a need */ }
      return p;
    };
    console.log('§CLASH_REQUEST_READY');
  }

  root.ClashRequest = API; root.setupClashRequest = setupClashRequest;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
