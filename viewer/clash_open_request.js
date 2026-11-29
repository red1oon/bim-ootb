// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md WO-50 "opening a clash link makes or extends the opener's Request (switch on)". Witness: viewer/tests/witness_clash_open_request.js (W-CLASH-OPEN-REQUEST).
// ISSUE: a shared clash became tracked work only when the SENDER picked "To a person" and typed an address (WO-40, now deleted). The owner's settled model (2026-11-29 (f)): the clash link is shared plainly,
//        as always; when it is OPENED on a device with the switch on (WO-49, viewer/config.js A.clashRequestOn), the person signed in to the ERP on THAT device is the assignee — their Request thread is created,
//        or extended with this clash, in that device's own ERP ledger (A.requestLedger(), viewer/request_ledger.js). Reply (viewer/clash_reply.js) then adds its Update to the same thread. The team relay that
//        carries those rows to other devices is a separate piece (WO-48); nothing here knows about it.
// READ THE LOG after every run:  §CLASH_OPEN_REQUEST flag=<0|1> user=<id|none> request=<new|thread|none> update=<1|0-dup|0> why=<...>   (once per landing of a clash link)
//
// TWO PARTS.  (1) PURE (no DOM, no THREE, no database; node-testable): findThread, isDup, updateText, planOpen.
//             (2) the viewer side (setupClashOpenRequest): A.clashOpenRequest(c) — called ONLY by the `#clash=` landing in viewer/main.js (a tap in one's own clash list never calls it). Reads and writes through
//                 A.requestLedger() (the ONE reader/writer of Requests) and the one Request-history owner erp/request_changed.js (RL.ops). Keeps the thread on A._clashThread for the Reply button.
// WHAT LEGACY DOES (org.adempiere.base/src/org/compiere/model, read 2026-11-29 for WO-40, unchanged here): MRequest(ctx, SalesRep_ID, R_RequestType_ID, Summary, isSelfService, trx) :143-165 makes "a Request for this
//   sales rep"; the status is the default open status of the type's category (here the Site Task category's, viewer/mission_processor.js A._siteTaskRows — the one owner of those rows). A thread grows by
//   R_RequestUpdate rows, written from R_Request.Result (RequestEventHandler.java:186-192; erp/request_changed.js owns that rule).
// THE THREAD = the oldest open Request of the Site Task type whose SalesRep_ID is the signed-in user. Found -> extended; none -> created (Summary = the clash pair text, SalesRep_ID = that user, C_Project_ID when the model
//   has a pushed Project Order).  THE UPDATE = `clash: <A> vs <B> · <storey>` (ClashReply.clashLine — ONE owner, not copied) + '\n' + the link.  OPENED TWICE = WRITTEN ONCE: an Update of the thread whose first line
//   is this clash's line AND that names this clash's element pair (`#clash=<a>~<b>`, either order) means this clash is already on the thread (two different clashes of the same disciplines on one storey share
//   the first line, so the pair decides).
(function (root) {
  'use strict';

  function _s(v) { return v == null ? '' : String(v).trim(); }
  // the line owner: viewer/clash_reply.js (loaded before this file in the `reply` lazy row; in node, required beside it)
  function _clashLine(c) {
    var CR = root.ClashReply || (typeof require === 'function' ? require('./clash_reply.js') : null);
    if (!CR || !CR.clashLine) throw new Error('viewer/clash_reply.js (ClashReply.clashLine) is not loaded');
    return CR.clashLine(c);
  }

  // ───────────────────────────────────────────────── PURE ─────────────────────────────────────────────────
  // the thread: the oldest open Request of the Site Task type assigned to userId (seeded rows, positive ids, before ledger-minted ones)
  //   requests: [{id, uu, salesrep_id, r_requesttype_id, isopen('Y'|'N'), created}]
  function findThread(requests, userId, typeId) {
    var open = (requests || []).filter(function (r) { return String(r.salesrep_id) === String(userId) && String(r.r_requesttype_id) === String(typeId) && r.isopen === 'Y'; });
    open.sort(function (a, b) {
      var ca = String(a.created), cb = String(b.created); if (ca !== cb) return ca < cb ? -1 : 1;
      var pa = a.id > 0, pb = b.id > 0; if (pa !== pb) return pa ? -1 : 1; return Math.abs(a.id) - Math.abs(b.id);
    });
    return open[0] || null;
  }
  // the Update text of this clash: its line, then the link
  function updateText(clash) { return [_clashLine({ pair: clash.pairText, storey: clash.storey }), _s(clash.link)].filter(Boolean).join('\n'); }
  // is this clash already on the thread? first line equal AND the element pair named (a~b or b~a)
  function isDup(updates, clash) {
    var line = _clashLine({ pair: clash.pairText, storey: clash.storey }), k = _s(clash.pairKey), parts = k.split('~'), keys = [k];
    if (parts.length === 2) keys.push(parts[1] + '~' + parts[0]);
    return (updates || []).some(function (t) {
      t = String(t == null ? '' : t);
      if (t.split('\n')[0] !== line) return false;
      return keys.some(function (x) { return x && t.indexOf('#clash=' + x) >= 0; });
    });
  }
  // planOpen(ctx) -> { create: fields|null, update: text|null, why }        nothing is read or written here
  //   ctx.login     { userId, clientId, orgId } | null    the ERP login on this device
  //   ctx.clash     { pairKey:'<guidA>~<guidB>', pairText:'<discA> vs <discB>', storey, link }
  //   ctx.thread    { id, uu, updates:[text...] } | null   the open Site Task Request of that user (findThread), with its Updates' texts
  //   ctx.siteTask  { typeId, openStatusId, confidentialtype? } | null
  //   ctx.projectId C_Project_ID of the open model's pushed Project Order | null;  ctx.docNo the DocumentNo of a new Request;  ctx.newUU the r_request_uu of a new Request;  ctx.now 'YYYY-MM-DD HH:MM:SS'
  // why: 'no-login' | 'no-site-task-type' | 'dup' (thread found, this clash already on it) | 'thread' (extend) | 'new' (create + first Update)
  function planOpen(ctx) {
    ctx = ctx || {};
    if (!ctx.login || ctx.login.userId == null) return { create: null, update: null, why: 'no-login' };
    var st = ctx.siteTask;
    if (!st || st.typeId == null || st.openStatusId == null) return { create: null, update: null, why: 'no-site-task-type' };
    var c = ctx.clash || {}, text = updateText(c);
    if (ctx.thread) {
      if (isDup(ctx.thread.updates, c)) return { create: null, update: null, why: 'dup' };
      return { create: null, update: text, why: 'thread' };
    }
    var ct = st.confidentialtype || 'C';
    var f = { r_requesttype_id: st.typeId, r_status_id: st.openStatusId, salesrep_id: ctx.login.userId, summary: _s(c.pairText ? 'Clash: ' + c.pairText : 'Clash').slice(0, 255),
      priority: '5', priorityuser: '5', duetype: '5', confidentialtype: ct, confidentialtypeentry: ct, isescalated: 'N', isselfservice: 'N', processed: 'N', isinvoiced: 'N', requestamt: 0,
      documentno: ctx.docNo, startdate: ctx.now, r_request_uu: ctx.newUU };
    if (ctx.projectId != null) f.c_project_id = ctx.projectId;
    return { create: f, update: text, why: 'new' };
  }
  function line(o) {
    return '§CLASH_OPEN_REQUEST flag=' + (o.flag ? 1 : 0) + ' user=' + (o.user == null ? 'none' : o.user) + ' request=' + (o.request || 'none') + ' update=' + (o.update == null ? 0 : o.update) + ' why=' + (o.why || '');
  }

  var API = { findThread: findThread, updateText: updateText, isDup: isDup, planOpen: planOpen, line: line };

  // ───────────────────────────────────────────────── the viewer side (a browser only) ─────────────────────────────────────────────────
  function setupClashOpenRequest(A) {
    if (A.clashOpenRequest) return;
    function uu() { return (root.crypto && root.crypto.randomUUID) ? root.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
    function two(n) { return (n < 10 ? '0' : '') + n; }
    function nowStr() { var d = new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()); }
    function nextDocNo(RL) {
      var m = 999999; RL.rows('SELECT documentno FROM r_request', []).forEach(function (r) { var n = /^\d+$/.test(String(r.documentno)) ? Number(r.documentno) : NaN; if (n > m) m = n; });
      return String(m + 1);
    }
    async function commitOk(RL, ops, what) {
      var r = await RL.commit(ops);
      if (!r || !r.committed) throw new Error(what + ' was not committed' + (r && r.reason ? ' (' + r.reason + ')' : ''));
      return r;
    }
    // the link as it was opened: this page's address with only ?db= kept, and the hash's clash pair written a~b (the shared link format, viewer/measure.js A._buildClashDeepLink) — any old `req` dropped
    function openedLink(pairKey) {
      var db = new URLSearchParams(location.search).get('db') || '';
      var rest = location.hash.slice(1).split('&').filter(function (p) { var k = p.split('=')[0]; return k && k !== 'clash' && k !== 'req'; });
      return location.origin + location.pathname + (db ? '?db=' + encodeURIComponent(db) : '') + '#clash=' + pairKey + (rest.length ? '&' + rest.join('&') : '');
    }

    // A.clashOpenRequest(c) — c = the clash entry the landing built ([guidA, guidB, clsA, clsB, discA, discB, nameA, nameB, overlap]). Never throws; returns what it did.
    A.clashOpenRequest = async function (c) {
      var out = { flag: !!(A.clashRequestOn && A.clashRequestOn()), user: null, request: null, update: 0, why: '' };
      try {
        // the switch is judged in ONE place, the landing in viewer/main.js: with it off this file is never loaded (flag is still reported in the log line)
        if (!A.requestLedger) await A.lazy('missionproc');
        var RL = await A.requestLedger(), G = await RL.guard();
        if (!G.ok) { out.why = 'no-login'; return out; }
        out.user = G.who.actor;
        var db = await A._siteStore(), ST = await A._siteTaskRows(db);
        var ty = RL.rows("SELECT r_requesttype_id AS id, confidentialtype AS ct FROM r_requesttype WHERE r_statuscategory_id = ? AND isactive = 'Y' ORDER BY r_requesttype_id", [ST.cat])[0];
        var site = ty && ST.nw ? { typeId: ty.id, openStatusId: ST.nw.r_status_id, confidentialtype: ty.ct } : null;
        var requests = site ? RL.rows('SELECT r.r_request_id AS id, r.r_request_uu AS uu, r.salesrep_id AS salesrep_id, r.r_requesttype_id AS r_requesttype_id, s.isopen AS isopen, r.created AS created, r.ad_client_id AS ad_client_id, r.ad_org_id AS ad_org_id ' +
          'FROM r_request r JOIN r_status s ON s.r_status_id = r.r_status_id WHERE r.r_requesttype_id = ?', [site.typeId]) : [];
        var th = site ? findThread(requests, out.user, site.typeId) : null;
        if (th) { var g2 = await RL.guard(th); if (!g2.ok) { out.why = 'record-refused'; return out; } }
        var sr = A.dbQuery('SELECT storey FROM elements_meta WHERE guid = ?', [c[0]]);
        var pairKey = (A._clashPair ? A._clashPair.link(c[0], c[1]) : c[0] + '~' + c[1]);
        var clash = { pairKey: pairKey, pairText: (c[4] || '?') + ' vs ' + (c[5] || '?'), storey: sr.length ? sr[0][0] : '', link: openedLink(pairKey) };
        var pr = site ? RL.rows('SELECT c_project_id AS id FROM c_project WHERE value = ?', [A.activeBuilding])[0] : null;
        var plan = planOpen({ login: { userId: out.user }, clash: clash, siteTask: site, projectId: pr ? pr.id : null, docNo: site ? nextDocNo(RL) : null, newUU: uu(), now: nowStr(),
          thread: th ? { id: th.id, uu: th.uu, updates: RL.rows('SELECT result FROM r_requestupdate WHERE r_request_id = ?', [th.id]).map(function (r) { return r.result; }) } : null });
        out.why = plan.why;
        if (plan.why === 'no-site-task-type') return out;
        var reqId = th ? th.id : null, reqUU = th ? th.uu : null;
        if (plan.create) {
          await commitOk(RL, RL.create('r_request', plan.create), 'the Request');
          var row = RL.rows('SELECT r_request_id AS id FROM r_request WHERE r_request_uu = ?', [plan.create.r_request_uu])[0];
          if (!row) throw new Error('the Request ' + plan.create.r_request_uu + ' is not in the ledger after its commit');
          reqId = row.id; reqUU = plan.create.r_request_uu; out.request = 'new';
        } else out.request = 'thread';
        if (plan.update) {
          var d = RL.ops(reqId, { result: plan.update });
          if (!d.ok) throw new Error('the Update: ' + d.error);
          await commitOk(RL, d.ops, 'the Update'); out.update = 1;
        } else out.update = '0-dup';
        var tr = RL.rows('SELECT r_request_id AS id, r_request_uu AS uu, ad_client_id, ad_org_id FROM r_request WHERE r_request_id = ?', [reqId])[0];
        A._clashThread = tr || { id: reqId, uu: reqUU };   // the Reply on this clash view writes to THIS thread (viewer/clash_reply.js)
        if (A._replyButton && A.measureActive !== false) A._replyButton(true);
        return out;
      } catch (e) {
        out.why = 'error:' + ((e && e.message) || String(e)).replace(/\s+/g, '_').slice(0, 120);
        return out;
      } finally {
        console.log(line(out));
      }
    };
    console.log('§CLASH_OPEN_REQUEST_READY');
  }

  root.ClashOpenRequest = API; root.setupClashOpenRequest = setupClashOpenRequest;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
