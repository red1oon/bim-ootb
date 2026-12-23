// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_modelval.js — Model-validator timing-hook engine (W-MODELVAL). The "Model Validators" leg of the
// coverage matrix: dispatch registered validators around a record/document action at named TIMINGS
// (BEFORE/AFTER × NEW/SAVE/DELETE + the doc-timings PREPARE/COMPLETE/VOID). Faithful port of iDempiere's
// ModelValidationEngine.fireModelChange / fireDocValidate: a validator that returns a non-null error string
// ABORTS the operation. Self-contained, no kernel dep (mirrors ad_process.js / ad_callout.js shape).
//
// SEAM (docs/ERP_BACKEND_SEPARATION.md §2 A-4): this engine GATES an action (may BLOCK before-COMPLETE); it
// does NOT post. The GL derivation (A-1) is DOWNSTREAM and ignorant of why a doc was admitted — fireHooks
// runs FIRST on the doc-action path; only if it returns ok does derive(A-1)→fold(layer-3) proceed. A hook
// reads the record/ctx and returns a verdict; it never derives a posting or routes a workflow.
//
// EXTRACT, DON'T INVENT: the 3 registered classes come from ad_full.db (ad_modelvalidator) — their Java
// bodies are named-deferred (no port); the 2–3 hooks here are faithful ports of documented M*.beforeSave /
// completeIt invariants (qty>0; a doc must have lines), each computed from real record/db columns. An
// un-hooked (table,timing) is an explicit no-op result, never a hidden pass. Determinism: pure checks +
// read-only lookups, no Date.now/Math.random. Implementing ERP_COVERAGE_MATRIX.md §AD_ModelValidator /
// §beforeSave-afterSave (ranked GAP #9) — Witness: W-MODELVAL
(function (global) {
  'use strict';

  // iDempiere timing constants we model (ModelValidator TYPE_* + docValidate TIMING_*).
  // The FULL iDempiere set (ModelValidator.java TYPE_* + TIMING_*), so model_layer.js (prompts/ERP_MODEL_LAYER.md
  // §DESIGN 1) registers here instead of keeping a second registry. A hook may write through ctx.trx (model_layer
  // Trx) — those writes land in the caller's signed op-group. BEFORE_SAVE/AFTER_SAVE stay as the NEW∪CHANGE alias.
  var TIMINGS = ['BEFORE_NEW', 'AFTER_NEW', 'AFTER_NEW_REPLICATION', 'BEFORE_CHANGE', 'AFTER_CHANGE', 'AFTER_CHANGE_REPLICATION', 'BEFORE_SAVE', 'AFTER_SAVE', 'BEFORE_DELETE', 'BEFORE_DELETE_REPLICATION', 'AFTER_DELETE',
                 'BEFORE_PREPARE', 'AFTER_PREPARE', 'BEFORE_COMPLETE', 'AFTER_COMPLETE', 'BEFORE_VOID', 'AFTER_VOID',
                 'BEFORE_CLOSE', 'AFTER_CLOSE', 'BEFORE_REACTIVATE', 'AFTER_REACTIVATE', 'BEFORE_REVERSECORRECT',
                 'AFTER_REVERSECORRECT', 'BEFORE_REVERSEACCRUAL', 'AFTER_REVERSEACCRUAL', 'BEFORE_POST', 'AFTER_POST'];

  // ══ THE TOPIC BUS (prompts/TEAM_REPLICATION_PLUGIN_STUDY.md §10.3, Phase 1 — Witness: W-EVENT-BUS) ═════════════════════════════════════════════
  // ONE dispatcher, legacy's. ModelValidationEngine.fireModelChange (ModelValidationEngine.java:387-503) / fireDocValidate (:581-671) run, in this order, stopping at the first error:
  //   (1) validators registered for the table on every client  (2) validators of THIS client  (3) AD_Table_ScriptValidator rules  (4) the OSGi event, whose handlers' errors are COLLECTED,
  //   reversed and joined "<br>" (:489-497). Here: (1)(2) = registerValidator (REGISTRY, unchanged shape; an entry with opts.client is stage 2) · (3) = setScriptStage: ad_rule.js (AD_Table_ScriptValidator rows ->
  //   AD_Rule 'twin:<name>' / 'twin:process:<ref>', §10.8) reads its rows through ctx.trx.q / ctx.q and runs them HERE, in legacy's position; groovy:/beanshell:/javascript: rules are named-unported, never run ·
  //   (4) = subscribe (AbstractEventHandler.registerTableEvent).
  // Topic strings are IEventTopics.java:24-74 VERBATIM (legacy's constant PO_POST_UPADTE is misspelt, its STRING is ".../postUpdate"). The twin's BEFORE_SAVE/AFTER_SAVE are not legacy timings (a NEW-or-CHANGE alias that
  //   PO.save here fires after the specific one): they get twin/ topics so no legacy topic is ever mis-named.
  // TWO CLASSES of topic. GATE = every timing in TOPIC_OF (before*/after*/doc*, the replica timings): synchronous inside the save, may veto or write in the save's own op group.
  //   OBSERVE = postCreate/postUpdate/postDelete, and ANY subscription made with {observe:true}: delivered once per committed op group AFTER it committed (deliverObserved), read-only (frozen copy),
  //   a throw or error text cannot veto (logged as §BUS_OBSERVE_ERR). Legacy posts these asynchronously at save success INSIDE the trx (PO.java:2799-2804 postEvent, delete :4544); the twin's delivery
  //   after the group's commitGroup succeeded is exact and never fires for a rolled-back group - a sharpening of legacy, not a divergence a user can see.
  var TOPIC_OF = {
    BEFORE_NEW: 'adempiere/po/beforeNew', AFTER_NEW: 'adempiere/po/afterNew', AFTER_NEW_REPLICATION: 'adempiere/po/afterNewReplication',
    BEFORE_CHANGE: 'adempiere/po/beforeChange', AFTER_CHANGE: 'adempiere/po/afterChange', AFTER_CHANGE_REPLICATION: 'adempiere/po/afterChangeReplication',
    BEFORE_DELETE: 'adempiere/po/beforeDelete', AFTER_DELETE: 'adempiere/po/afterDelete', BEFORE_DELETE_REPLICATION: 'adempiere/po/beforeDeleteReplication',
    POST_CREATE: 'adempiere/po/postCreate', POST_UPDATE: 'adempiere/po/postUpdate', POST_DELETE: 'adempiere/po/postDelete',
    BEFORE_SAVE: 'twin/po/beforeSave', AFTER_SAVE: 'twin/po/afterSave',
    BEFORE_PREPARE: 'adempiere/doc/beforePrepare', AFTER_PREPARE: 'adempiere/doc/afterPrepare', BEFORE_COMPLETE: 'adempiere/doc/beforeComplete', AFTER_COMPLETE: 'adempiere/doc/afterComplete',
    BEFORE_VOID: 'adempiere/doc/beforeVoid', AFTER_VOID: 'adempiere/doc/afterVoid', BEFORE_CLOSE: 'adempiere/doc/beforeClose', AFTER_CLOSE: 'adempiere/doc/afterClose',
    BEFORE_REACTIVATE: 'adempiere/doc/beforeReactivate', AFTER_REACTIVATE: 'adempiere/doc/afterReactivate', BEFORE_REVERSECORRECT: 'adempiere/doc/beforeReverseCorrect',
    AFTER_REVERSECORRECT: 'adempiere/doc/afterReverseCorrect', BEFORE_REVERSEACCRUAL: 'adempiere/doc/beforeReverseAccrual', AFTER_REVERSEACCRUAL: 'adempiere/doc/afterReverseAccrual',
    BEFORE_POST: 'adempiere/doc/beforePost', AFTER_POST: 'adempiere/doc/afterPost'
  };
  var TIMING_OF = {}; Object.keys(TOPIC_OF).forEach(function (k) { TIMING_OF[TOPIC_OF[k]] = k; });
  var OBSERVE_TOPICS = {}; ['POST_CREATE', 'POST_UPDATE', 'POST_DELETE'].forEach(function (k) { OBSERVE_TOPICS[TOPIC_OF[k]] = 1; });
  function topicOf(timing) { return Object.prototype.hasOwnProperty.call(TOPIC_OF, timing) ? TOPIC_OF[timing] : null; }
  function timingOf(topic) { return Object.prototype.hasOwnProperty.call(TIMING_OF, topic) ? TIMING_OF[topic] : null; }
  function isObserveTopic(topic) { return !!OBSERVE_TOPICS[topic]; }
  // twin/trx/afterCommit - the TRANSACTION's after-commit observer (TEAM_REPLICATION_PLUGIN_STUDY §13.2, sub-step 2.4): legacy TrxEventListener.afterCommit(trx, success) (Trx.java:450-452;
  //   PO.java:2843 registers one per saved PO). Legacy has no OSGi topic for it, so it is a twin/ topic (as twin/po/afterSave). OBSERVE class. Delivered by the host once per PERSISTED op group
  //   (crud_overlay _sidePersist) with every committed kernel row - raw Trx writes and host ops (SET_STATUS, sequence bumps) included, which have no PO event (§12.2: 0 of 5).
  var TRX_AFTER_COMMIT = 'twin/trx/afterCommit'; OBSERVE_TOPICS[TRX_AFTER_COMMIT] = 1;

  // REGISTRY[table][timing] = [ {name, fn, client?, owner?} ]  — fn(ctx, info) -> null | "error string" (iDempiere semantics). Stage 1 = entries without a client, stage 2 = entries with one.
  //   The shape is unchanged (witnesses and plugins read it directly); registerValidator is the adapter that maps its timing to a topic.
  var REGISTRY = {};
  function registerValidator(table, timing, name, fn, opts) {
    var t = table.toLowerCase(), e = { name: name, fn: fn };
    if (opts && opts.client != null) e.client = Number(opts.client);
    if (opts && opts.owner != null) e.owner = opts.owner;
    (REGISTRY[t] = REGISTRY[t] || {});
    (REGISTRY[t][timing] = REGISTRY[t][timing] || []).push(e);
  }
  // unregisterValidator(table, timing, name) - remove the LAST validator registered under that name in that slot (a bundle's stop). Returns the number removed (0 or 1).
  function unregisterValidator(table, timing, name) {
    var t = table.toLowerCase(), a = REGISTRY[t] && REGISTRY[t][timing]; if (!a) return 0;
    for (var i = a.length - 1; i >= 0; i--) if (a[i].name === name) { a.splice(i, 1); if (!a.length) { delete REGISTRY[t][timing]; if (!Object.keys(REGISTRY[t]).length) delete REGISTRY[t]; } return 1; }
    return 0;
  }
  function registeredCount() {
    var n = 0, t, ti; for (t in REGISTRY) for (ti in REGISTRY[t]) n += REGISTRY[t][ti].length; return n;
  }

  // SUBS[topic] = [ {table:'c_order'|'*', name, fn, observe, owner} ] — stage 4 handlers (gate) and observers, in registration order (OSGi Event Admin delivers in registration order here).
  var SUBS = {}, _groupSeq = 0;
  // stage 3 provider (AD_Table_ScriptValidator): ad_rule.js installs stage3(timing, info, ctx) -> null | { fired, unported[], error, blocked }. None installed = stage 3 is empty (a host without ad_rule.js).
  var SCRIPT_STAGE = null;
  function setScriptStage(fn) { var prev = SCRIPT_STAGE; SCRIPT_STAGE = typeof fn === 'function' ? fn : null; return prev; }
  function subscribe(topic, table, name, fn, opts) {
    if (typeof topic !== 'string' || !topic) throw new Error('subscribe: a topic string is required');
    if (typeof fn !== 'function') throw new Error('subscribe: ' + name + ' needs a function');
    var e = { table: (table == null || table === '' ? '*' : String(table).toLowerCase()), name: name, fn: fn, observe: isObserveTopic(topic) || !!(opts && opts.observe) };
    if (opts && opts.owner != null) e.owner = opts.owner;
    (SUBS[topic] = SUBS[topic] || []).push(e);
    return e;
  }
  // unsubscribe(topic, table, name) - remove the LAST subscription of that name on that topic+table. Returns the number removed (0 or 1).
  function unsubscribe(topic, table, name) {
    var a = SUBS[topic], t = (table == null || table === '' ? '*' : String(table).toLowerCase()); if (!a) return 0;
    for (var i = a.length - 1; i >= 0; i--) if (a[i].name === name && a[i].table === t) { a.splice(i, 1); if (!a.length) delete SUBS[topic]; return 1; }
    return 0;
  }
  function unsubscribeOwner(owner) {
    var n = 0; Object.keys(SUBS).forEach(function (tp) { var a = SUBS[tp]; for (var i = a.length - 1; i >= 0; i--) if (a[i].owner === owner) { a.splice(i, 1); n++; } if (!a.length) delete SUBS[tp]; });
    return n;
  }
  function subscriptions() { var out = []; Object.keys(SUBS).forEach(function (tp) { SUBS[tp].forEach(function (e) { out.push({ topic: tp, table: e.table, name: e.name, observe: e.observe, owner: e.owner }); }); }); return out; }
  function _subsFor(topic, t, observe) { return (SUBS[topic] || []).filter(function (e) { return e.observe === observe && (e.table === '*' || e.table === t); }); }
  // hasSubscribers(table[, topic]) - is anything on the bus for this table (any topic, or one)? Hosts use it to skip work no one will see.
  function hasSubscribers(table, topic) {
    var t = (table || '').toLowerCase();
    return Object.keys(SUBS).some(function (tp) { return (!topic || tp === topic) && SUBS[tp].some(function (e) { return e.table === '*' || e.table === t; }); });
  }
  function hasObservers(table, topic) { var t = (table || '').toLowerCase(); return (SUBS[topic] || []).some(function (e) { return e.observe && (e.table === '*' || e.table === t); }); }

  // the po's client (legacy po.getAD_Client_ID()): the record's column, else the session's
  function _clientOf(info, ctx) {
    var r = info.record || {}, v = r.ad_client_id != null ? r.ad_client_id : (info.recordOld && info.recordOld.ad_client_id != null ? info.recordOld.ad_client_id : (ctx && ctx.client != null ? ctx.client : (ctx && ctx.trx && ctx.trx.env ? ctx.trx.env.client : null)));
    return v == null ? null : Number(v);
  }

  // §DEFSCOPE (bim-compiler prompts/FINANCIALS_GROUNDING.md §DEFSCOPE-SPEC) - ONE owner for "the client's default row" (AD-LAYER LAW: no per-window / per-doctype copy).
  //   Legacy resolves every default in the SESSION client: MDocType.getOfDocBaseType :70 (AD_Client_ID=? AND DocBaseType=?), MPriceList.getDefault :111-131, MOrder.java:1322 (payment term),
  //   MConversionType.getDefault :53-72 and MUOM.getDefault_UOM_ID :90-97 (AD_Client_ID IN (0,?)). The twin's inline `ORDER BY id LIMIT 1` took GardenWorld's (or a migrated tenant's synthetic) row.
  //   Client = the po's (_clientOf), else the session's (window.APP.clientId, the same source crud_overlay._docCtx reads). Unresolvable client => NO default (never an unscoped scan).
  function _sessionClient(info, ctx) {
    var c = _clientOf(info, ctx);
    if (c == null && typeof window !== 'undefined' && window.APP && window.APP.clientId != null) c = Number(window.APP.clientId);
    return c == null || isNaN(c) ? null : c;
  }
  // sys=true: the legacy query is `AD_Client_ID IN (0,?)` (rows of System are visible); else strictly the client's own rows.
  function clientDefault(db, info, ctx, table, cols, where, params, order, sys) {
    var c = _sessionClient(info, ctx); if (c == null) return undefined;
    var st = db.prepare('SELECT ' + cols + ' FROM ' + table + ' WHERE ' + (sys ? 'ad_client_id IN (0,?)' : 'ad_client_id=?') + (where ? ' AND ' + where : '') + ' ORDER BY ' + order);
    return st.get.apply(st, [c].concat(params || []));
  }
  function _run(timing, topic, info, ctx, withTopic) {
    ctx = ctx || {};
    var t = (info.table || '').toLowerCase(), all = (REGISTRY[t] && REGISTRY[t][timing]) || [], fired = 0, i, err, h, unported = null;
    function res(o) { var r = { timing: timing, table: info.table, fired: o.fired, ok: o.ok }; if (!o.ok) { r.blocked = o.blocked; r.error = o.error; if (o.errors) r.errors = o.errors; } if (unported) r.unported = unported; if (withTopic) r.topic = topic; return r; }
    function exec(e) { try { return e.fn(ctx, info); } catch (x) { return 'hook threw: ' + (x && x.message); } }
    // (1) validators of every client - registration order, the first error aborts (:395-405 / fireModelChange(po,type,list) :506-540)
    for (i = 0; i < all.length; i++) { h = all[i]; if (h.client != null) continue; fired++; err = exec(h); if (err) return res({ ok: false, fired: fired, blocked: h.name, error: err }); }
    // (2) validators of THIS client only (m_modelChangeListeners.get(table + AD_Client_ID), :407-415)
    var cl = null;
    for (i = 0; i < all.length; i++) { h = all[i]; if (h.client == null) continue; if (cl === null) cl = _clientOf(info, ctx); if (h.client !== cl) continue; fired++; err = exec(h); if (err) return res({ ok: false, fired: fired, blocked: h.name, error: err }); }
    // (3) AD_Table_ScriptValidator rules (:417-466 / fireDocValidate :605-655), ad_rule.js: rows of this table+event ORDER BY SeqNo; the first error stops here like a validator's (:456-457).
    if (SCRIPT_STAGE) {
      var sr = SCRIPT_STAGE(timing, info, ctx);
      if (sr) {
        fired += sr.fired || 0; if (sr.unported && sr.unported.length) unported = sr.unported;
        if (sr.error) return res({ ok: false, fired: fired, blocked: sr.blocked || 'AD_Table_ScriptValidator', error: sr.error });
      }
    }
    // (4) event handlers of the topic: ALL run, every error collected, reversed, joined with "<br>" (:469-497)
    var hs = topic ? _subsFor(topic, t, false) : [];
    if (hs.length) {
      var errs = [], names = [];
      hs.forEach(function (e) { fired++; var x = exec(e); if (x) { errs.push(String(x)); names.push(e.name); } });
      if (errs.length) return res({ ok: false, fired: fired, blocked: names.join(','), error: errs.slice().reverse().map(function (x) { return x + '<br>'; }).join(''), errors: errs });
    }
    // observers of this gate topic (opts.observe): queued on the Trx, delivered after its group commits (deliverObserved)
    if (topic && ctx.trx && hasObservers(t, topic)) queueObserve(ctx.trx._observed || (ctx.trx._observed = []), topic, info);
    return res({ ok: true, fired: fired });
  }
  // dispatch(topic, info, ctx) - the bus entry by topic string. Returns { timing, table, fired, ok, blocked?, error?, topic }.
  function dispatch(topic, info, ctx) { return _run(timingOf(topic), topic, info, ctx, true); }
  // fireHooks(timing, info, ctx) - the original entry by twin timing; the result shape is exactly the pre-bus one.
  function fireHooks(timing, info, ctx) { return _run(timing, topicOf(timing), info, ctx, false); }

  // ── OBSERVE delivery ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // queueObserve(bag, topic, info) puts one event on a group's bag (the Trx's _observed). deliverObserved(bag, ctx, resolve) is called by the host AFTER commitGroup succeeded: it takes every
  //   queued event out of the bag (so a second call delivers nothing: exactly once), and gives each observer a FROZEN copy. resolve(finalOpIndex) -> the committed key of a row that was new in
  //   the group ('#new:i' placeholder; bag.opMap maps Trx index -> final group index); without it the placeholder stays and info.unresolved is true. Observers never veto: a throw is logged.
  function _snap(o) { if (o == null || typeof o !== 'object') return o; var c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; }); return c; }
  function queueObserve(bag, topic, info) {
    if (!bag || !topic) return;
    bag.push({ topic: topic, info: { table: info.table, record: _snap(info.record), recordOld: _snap(info.recordOld), isReplication: !!info.isReplication, idCol: info.idCol || null } });
  }
  function deliverObserved(bag, ctx, resolve) {
    var out = { delivered: 0, errors: 0, events: 0, group: null };
    if (!bag || !bag.length) return out;
    var events = bag.splice(0, bag.length), gid = ++_groupSeq, opMap = bag.opMap;
    out.events = events.length; out.group = gid;
    events.forEach(function (ev, idx) {
      var info = ev.info, t = (info.table || '').toLowerCase(), unresolved = false;
      function fix(v) {
        if (typeof v === 'string' && /^#new:\d+$/.test(v)) {
          var i = Number(v.slice(5)), f = opMap && opMap[i] != null ? opMap[i] : i, k = typeof resolve === 'function' ? resolve(f, t) : null;
          if (k != null) return k; unresolved = true;
        }
        return v;
      }
      function copy(o) { if (!o) return o; var c = {}; Object.keys(o).forEach(function (k) { c[k] = fix(o[k]); }); return Object.freeze(c); }
      var view = Object.freeze({ table: info.table, record: copy(info.record), recordOld: copy(info.recordOld), isReplication: info.isReplication, topic: ev.topic, unresolved: unresolved, group: Object.freeze({ id: gid, n: events.length, i: idx }) });
      var subs = _subsFor(ev.topic, t, true), errs = 0;
      subs.forEach(function (e) {
        var x;
        try { x = e.fn(Object.freeze({ observe: true, group: view.group }), view); }
        catch (er) { errs++; try { console.log('§BUS_OBSERVE_ERR topic=' + ev.topic + ' table=' + t + ' subscriber=' + e.name + ' msg=' + (er && er.message) + ' (an observer cannot veto: the save stands)'); } catch (z) {} return; }
        if (x) { errs++; try { console.log('§BUS_OBSERVE_ERR topic=' + ev.topic + ' table=' + t + ' subscriber=' + e.name + ' returned an error text, ignored (an observer cannot veto): ' + String(x).slice(0, 120)); } catch (z) {} }
      });
      out.delivered += subs.length ? 1 : 0; out.errors += errs;
    });
    try { console.log('§BUS_OBSERVE group=' + gid + ' events=' + out.events + ' deliveredToObservers=' + out.delivered + ' errors=' + out.errors); } catch (z) {}
    return out;
  }

  // deliverCommitted(rows, ctx) -> Promise<{rows, subscribers, errors, group}>: every subscriber of twin/trx/afterCommit, in registration order, each AWAITED (commits are persisted in order and an
  //   observer that authors from them keeps that order); a table subscriber gets only the rows whose parameters name its table. Each gets frozen copies and ctx.db (the sidecar, to READ). A throw,
  //   a rejection or an error text is logged §BUS_OBSERVE_ERR and never stops the next subscriber or the persist: this never rejects.
  function _rowTable(r) { try { return String((JSON.parse(r.parameters) || {}).table || '').toLowerCase(); } catch (e) { return ''; } }
  function deliverCommitted(rows, ctx) {
    var subs = (SUBS[TRX_AFTER_COMMIT] || []).slice(), out = { rows: rows ? rows.length : 0, subscribers: 0, errors: 0, group: null };
    if (!subs.length || !rows || !rows.length) return Promise.resolve(out);
    var gid = ++_groupSeq, all = Object.freeze(rows.map(function (r) { return Object.freeze(_snap(r)); })), db = ctx && ctx.db || null;
    out.group = gid;
    function err(e, msg) { out.errors++; try { console.log('§BUS_OBSERVE_ERR topic=' + TRX_AFTER_COMMIT + ' subscriber=' + e.name + ' ' + msg + ' (an observer cannot stop the persist)'); } catch (z) {} }
    return subs.reduce(function (p, e) {
      return p.then(function () {
        var mine = e.table === '*' ? all : Object.freeze(all.filter(function (r) { return _rowTable(r) === e.table; }));
        if (!mine.length) return;
        out.subscribers++;
        var view = Object.freeze({ topic: TRX_AFTER_COMMIT, rows: mine, db: db, group: Object.freeze({ id: gid, n: all.length }) }), x;
        try { x = e.fn(Object.freeze({ observe: true, group: view.group }), view); } catch (er) { err(e, 'msg=' + (er && er.message)); return; }
        return Promise.resolve(x).then(function (v) { if (typeof v === 'string' && v) err(e, 'returned an error text, ignored: ' + v.slice(0, 120)); },
                                       function (er) { err(e, 'rejected msg=' + (er && er.message)); });
      });
    }, Promise.resolve()).then(function () {
      try { console.log('§BUS_COMMITTED group=' + gid + ' rows=' + all.length + ' subscribers=' + out.subscribers + ' errors=' + out.errors); } catch (z) {}
      return out;
    });
  }

  // readValidators(db) — the AD source: the registered ModelValidator classes (Java bodies named-deferred).
  function readValidators(db) {
    return db.prepare('SELECT ad_modelvalidator_id,name,modelvalidationclass,entitytype FROM ad_modelvalidator ORDER BY ad_modelvalidator_id').all();
  }

  // idSet(db, col, v) - legacy "get<Col>_ID() > 0" (MPayment.java:696 `<= 0`, MOrder, MInvoice ...: a legacy id is never negative, <= 0 = no value).
  //   The twin's page gives every row made through the op log the SYNTHETIC pk -opId (crud_core.listTip, crud_overlay._resolveOpRefs), so a migrated / session-created
  //   FK is negative and IS a value. Rule (one owner, no per-table branch; the same one as ad_callout sessionRow and FS-13): positive = set; negative = set ONLY when
  //   it is a row of the table the column references (read through `db`, the tip-shadowed reader); 0, null and a negative that is no row = not set (still Mandatory).
  //   PAYSAVE-SPEC (bim-compiler prompts/MIGRATE_INSTALL_TENANT.md): migrated C_BankAccount ids are negative in the page and every one failed "Mandatory: C_BankAccount_ID".
  var IDSET_TABLE = { salesrep_id: 'ad_user', bill_location_id: 'c_bpartner_location', bill_bpartner_id: 'c_bpartner', c_doctypetarget_id: 'c_doctype', inout_id: 'm_inout' };
  function idSet(db, col, v) {
    var n = Number(v); if (!n) return false; if (n > 0) return true;
    if (typeof process !== 'undefined' && process.env && process.env.PAYSAVE_MUT === 'oldcheck') return false;   // witness mutant only (witness_migration_paysave MUT=oldcheck): the plain `> 0`
    var t = IDSET_TABLE[col] || String(col).replace(/_id$/, '');
    try { return !!(db && db.prepare('SELECT 1 AS x FROM ' + t + ' WHERE ' + t + '_id=?').get(n)); } catch (e) { return false; }
  }

  // installDefaultHooks - NONE. The twin-only 'MOrder.hasLines' BEFORE_COMPLETE hook (refusal 'Cannot complete an order with no lines') is DELETED: legacy has no such validator, the
  //   no-line refusal is MOrder.prepareIt's @NoLines@ (model_order.js:141 -> AD_Message "No Document Lines found"). W-VOID case NOLINES. Kept as an empty function so callers (crud_overlay.js:1493) are unchanged.
  function installDefaultHooks() { }

  // installMOrderSaveHooks(db) — faithful port of MOrder.beforeSave (MOrder.java:1183-1396), the H-1.3
  // archetype delta. Each hook cites its Java lines. iDempiere's beforeSave BOTH derives defaults (setters)
  // and gates (return false): here a hook writes derived values into info.derived (the caller applies them —
  // same seam as the callout's derived map) and returns an error string only for the Java reject paths.
  // Non-blocking Java log.saveWarning paths land in info.warnings. ADDITIVE: registers under
  // ('C_Order','BEFORE_SAVE'); the existing generic hooks are untouched. Reads ONLY layer-1 (db) — no sibling.
  function installMOrderSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    function w(info) { return (info.warnings = info.warnings || []); }
    function chg(info, col) { // is_ValueChanged: only meaningful on a non-new record with an old image
      return !!(info.recordOld && info.record && String(info.recordOld[col]) !== String(info.record[col]));
    }
    var H = [
      ['MOrder.issotrxFromWindow', function (ctx, info) {
        // Implementing prompts/AGENT_QUEUE.md §KIND2-READBACK — Witness: W-KIND2-READBACK.
        // The C_Order sibling of MInvoice.issotrxFromWindow (§Fix 4) and MInOut.movementTypeFromWindow
        // (§Fix 2): the per-window Sales/Purchase signal reaching the NEW record itself. C_Order was the
        // one of the three that never got it — its only IsSOTrx seam was docTypeTargetDefault below, and
        // that derives IsSOTrx **only inside `if (!Number(r.c_doctypetarget_id))`**. C_DocTypeTarget_ID is
        // IsDisplayed='Y' + IsMandatory='Y' on tab 186, so a user filling the form the normal way SETS it,
        // the branch never runs, and the order persists with NO IsSOTrx at all.
        // MEASURED (W-KIND2-READBACK first run, 2026-09-04, plain origin/main): a Sales Order authored
        // through window 143 and Completed to CO was then REFUSED by both KIND-2 generators —
        //   §AD-PROC-LIVE proc=118 … ok=N reason=order-not-shippable  message="Order is not a Sales Order"
        //   §AD-PROC-LIVE proc=119 … ok=N reason=order-not-invoiceable message="Order is not a Sales Order"
        // …because inoutGenGate/invoiceGenGate test `o.issotrx !== 'Y'`, and §CRUD-PERSIST's own column
        // list for that create carries no `issotrx`.
        // Java home (EXTRACT, do NOT invent): a new MOrder gets IsSOTrx from the window it is authored in —
        // MOrder.setInitialDefaults():455 `setIsSOTrx(true)` for the Sales-Order case, and the ctx path
        // Env.getContext(ctx,WindowNo,"IsSOTrx"). CalloutOrder.docType reads C_DocType.IsSOTrx but only to
        // pick SO-vs-PO payment/term defaults — it never writes IsSOTrx back onto the tab, so it is NOT
        // this seam (it is also one of the 139 named-deferred atoms: §CRUD-CALLOUT … absent=[CalloutOrder.docType]).
        // ctx.issotrx is already threaded by crud_overlay._docCtx from window.APP._createIsSOTrx, which
        // idempiere.html's buildForm() extracts from the active AD_Tab's own WhereClause
        // (tab 186 "C_Order.IsSOTrx='Y'" vs tab 294 "…='N'"). Nothing new is read and nothing is invented.
        var r = info.record;
        if (!r.issotrx && (ctx && (ctx.issotrx === 'Y' || ctx.issotrx === 'N'))) d(info).issotrx = ctx.issotrx;
        return null;
      }],
      ['MOrder.clientNotZero', function (ctx, info) {        // :1195-1199  "AD_Client_ID = 0" → reject
        return Number(info.record.ad_client_id) === 0 ? 'AD_Client_ID = 0' : null;
      }],
      ['MOrder.warehouseMandatory', function (ctx, info) {   // :1206-1215  ctx fallback else FillMandatoryException
        if (idSet(db, 'm_warehouse_id', info.record.m_warehouse_id)) return null;
        if (ctx && Number(ctx.m_warehouse_id) > 0) { d(info).m_warehouse_id = Number(ctx.m_warehouse_id); return null; }
        return 'FillMandatory M_Warehouse_ID';
      }],
      ['MOrder.warehouseOrgCheck', function (ctx, info) {    // :1216-1223  org conflict = WARNING, not reject
        var wh = db.prepare('SELECT ad_org_id FROM m_warehouse WHERE m_warehouse_id=?').get(Number(info.record.m_warehouse_id));
        if (wh && Number(wh.ad_org_id) !== Number(info.record.ad_org_id)) w(info).push('WarehouseOrgConflict');
        return null;
      }],
      ['MOrder.bpLocationConsistency', function (ctx, info) {// :1239-1252  cleared (set null), not rejected
        var r = info.record;
        // FS-13: a session-created row carries a NEGATIVE synthetic id (crud_core.listTip -opId) — "is set" is != 0, not > 0.
        if (Number(r.c_bpartner_location_id)) {
          var loc = db.prepare('SELECT c_bpartner_id FROM c_bpartner_location WHERE c_bpartner_location_id=?').get(Number(r.c_bpartner_location_id));
          if (!loc || Number(loc.c_bpartner_id) !== Number(r.c_bpartner_id)) d(info).c_bpartner_location_id = null;
        }
        if (idSet(db, 'ad_user_id', r.ad_user_id)) {
          var u = db.prepare('SELECT c_bpartner_id FROM ad_user WHERE ad_user_id=?').get(Number(r.ad_user_id));
          if (!u || Number(u.c_bpartner_id) !== Number(r.c_bpartner_id)) d(info).ad_user_id = null;
        }
        return null;
      }],
      ['MOrder.bpLocationDefault', function (ctx, info) {    // :1269-1270 ∘ setBPartner :752-774 — location 0 → the BP's own
        // §P1 P1.5 (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §IMPL — W-PARITY-FIELDSET / W-MORDER-SAVE).
        // Java: `if (getC_BPartner_Location_ID() == 0) setBPartner(new MBPartner(...))` (:1269-1270) — it also runs
        // right after :1239-1252 cleared a foreign location. setBPartner: BP SalesRep_ID if non-zero (:752-753);
        // loop over the BP's locations — isShipTo → C_BPartner_Location_ID, isBillTo → Bill_Location_ID, each
        // iteration overwriting (:756-763, so the LAST match wins); still 0 → the first location (:766-769);
        // no location at all → BPartnerNoShipToAddressException (:772-774). ONLY this slice is ported here — the
        // payment-term / price-list parts of setBPartner ride the existing :1282/:1315 hooks below.
        var r = info.record, dd = d(info);
        var locNow = (dd.c_bpartner_location_id !== undefined) ? dd.c_bpartner_location_id : r.c_bpartner_location_id;
        if (Number(locNow)) return null;   // FS-13: synthetic (negative) ids count as set
        if (!Number(r.c_bpartner_id)) return 'Business Partner has no Ship To Address - null_null';   // :1269-1270 `new MBPartner(ctx, 0)` has no location -> :772-774 throws (BPartnerNoShipToAddress, args = the blank partner's Value_Name)
        var bp = null;   // a slimmed bundle without c_bpartner.salesrep_id (bim-compiler's glassbowl_data.db fixture) → no BP sales rep: conservative, never invented
        try { bp = db.prepare('SELECT salesrep_id FROM c_bpartner WHERE c_bpartner_id=?').get(Number(r.c_bpartner_id)); } catch (eGap) { bp = null; }
        if (bp && idSet(db, 'salesrep_id', bp.salesrep_id) && !(idSet(db, 'salesrep_id', r.salesrep_id))) dd.salesrep_id = Number(bp.salesrep_id);
        var locs = db.prepare("SELECT c_bpartner_location_id, isshipto, isbillto FROM c_bpartner_location WHERE c_bpartner_id=? AND isactive='Y' ORDER BY c_bpartner_location_id").all(Number(r.c_bpartner_id)) || [];
        if (!locs.length) return 'BPartnerNoShipToAddress';
        var ship = null, bill = null;
        locs.forEach(function (l) {
          if (String(l.isshipto) === 'Y') ship = Number(l.c_bpartner_location_id);
          if (String(l.isbillto) === 'Y') bill = Number(l.c_bpartner_location_id);
        });
        dd.c_bpartner_location_id = ship != null ? ship : Number(locs[0].c_bpartner_location_id);
        if (bill != null) dd.bill_location_id = bill;
        else if (!(idSet(db, 'bill_location_id', r.bill_location_id))) dd.bill_location_id = Number(locs[0].c_bpartner_location_id);
        return null;
      }],
      ['MOrder.billDefaults', function (ctx, info) {         // :1272-1279  Bill_* default to the BP/location
        var r = info.record, dd = d(info);
        // §P1: read the EFFECTIVE location — Java's :1269 setBPartner already set it before :1272 reads it.
        var loc = (dd.c_bpartner_location_id !== undefined && dd.c_bpartner_location_id !== null) ? dd.c_bpartner_location_id : r.c_bpartner_location_id;
        var billLoc = (dd.bill_location_id !== undefined && dd.bill_location_id !== null) ? dd.bill_location_id : r.bill_location_id;
        if (!Number(r.bill_bpartner_id)) { dd.bill_bpartner_id = Number(r.c_bpartner_id); dd.bill_location_id = Number(loc); }
        else if (!Number(billLoc)) dd.bill_location_id = Number(loc);
        return null;
      }],
      ['MOrder.priceListDefault', function (ctx, info) {     // :1282-1290  IsSOPriceList=IsSOTrx ORDER BY IsDefault DESC
        var r = info.record;                                 //   (tie past IsDefault is unspecified in Java; pk-ordered here)
        if (!Number(r.m_pricelist_id)) {
          // FS-12 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2j): MOrder.java:1285-1286 is CLIENT-scoped
          // (WHERE AD_Client_ID=? AND IsSOPriceList=? AND IsActive=?) — without it a tenant with no SO list borrowed another's.
          var pl = idSet(db, 'ad_client_id', r.ad_client_id)
            ? db.prepare("SELECT m_pricelist_id FROM m_pricelist WHERE ad_client_id=? AND issopricelist=? AND isactive='Y' ORDER BY isdefault DESC, m_pricelist_id").get(Number(r.ad_client_id), ((info.derived && info.derived.issotrx) || r.issotrx) === 'Y' ? 'Y' : 'N')   // FS-12: the EFFECTIVE IsSOTrx (MOrder.java:1283 reads the field the hook above just derived)
            : null;
          if (pl) d(info).m_pricelist_id = pl.m_pricelist_id;
        }
        return null;
      }],
      ['MOrder.currencyFromPriceList', function (ctx, info) {// :1292-1300  currency follows the price list
        var r = info.record;
        if (!Number(r.c_currency_id)) {
          var plId = (info.derived && info.derived.m_pricelist_id) || Number(r.m_pricelist_id);
          var pl = db.prepare('SELECT c_currency_id FROM m_pricelist WHERE m_pricelist_id=?').get(Number(plId));
          if (pl && pl.c_currency_id) d(info).c_currency_id = pl.c_currency_id;
        }
        return null;
      }],
      ['MOrder.salesRepFromCtx', function (ctx, info) {      // :1302-1307  SalesRep 0 → Env.SALESREP_ID (the login user); ctx fallback only
        // §P1 P1.5 — the MOrder twin of MInvoice.salesRepFromCtx (:1183-1188) below; the host feeds ctx.salesrep_id
        // from window.APP.actor (crud_overlay.js _docCtx). Never overrides a set value (Java defaults ONLY a zero column).
        var r = info.record, dd = d(info);
        var srNow = (dd.salesrep_id !== undefined && dd.salesrep_id !== null) ? dd.salesrep_id : r.salesrep_id;
        if (!((Number(srNow) || 0) !== 0) && ctx && Number(ctx.salesrep_id) > 0) dd.salesrep_id = Number(ctx.salesrep_id);
        return null;
      }],
      ['MOrder.docTypeTargetDefault', function (ctx, info) { // :1311-1312  default = the Standard SO doctype ('SO')
        // §DOCTYPE-PER-WINDOW (ERP_BUSINESS_CYCLE_E2E.md §Fix 2026-07-21) — real iDempiere lets the WINDOW
        // (via its AD_Window/tab context) override this default to the Purchase side; this port previously
        // always fell back to the client's Standard SALES doctype regardless of which window authored the
        // record, so a "Purchase Order" created here got a Sales doctype (and thus a wrong/absent IsSOTrx)
        // underneath. ctx.issotrx (threaded from the AD_Tab's own WhereClause, e.g. window 181's
        // "C_Order.IsSOTrx='N'") picks the matching side; absent/ambiguous ctx keeps the original
        // Standard-Sales fallback (never a behavior change for a caller that supplies no hint).
        var r = info.record;
        if (!Number(r.c_doctypetarget_id)) {
          var dt = (ctx && ctx.issotrx === 'N')   // MDocType.getOfDocBaseType :70 - the session client's own doctype (§DEFSCOPE)
            ? clientDefault(db, info, ctx, 'c_doctype', 'c_doctype_id, issotrx', "docbasetype='POO' AND docsubtypeso IS NULL AND isactive='Y'", [], 'c_doctype_id')
            : clientDefault(db, info, ctx, 'c_doctype', 'c_doctype_id, issotrx', "docbasetype='SOO' AND docsubtypeso='SO' AND isactive='Y'", [], 'c_doctype_id');
          if (dt) {
            d(info).c_doctypetarget_id = dt.c_doctype_id;
            // IsSOTrx has no form field anywhere in this UI (crud_ops.json's c_order entry never declares it) —
            // this beforeSave slice is the ONLY place it can ever be derived in this engine. Real iDempiere sets
            // it from the chosen DocType at record construction; ported here since that seam doesn't exist yet.
            if (!r.issotrx) d(info).issotrx = dt.issotrx;
          }
        }
        return null;
      }],
      ['MOrder.deliveryInvoiceRuleDefault', function (ctx, info) {
        // §DR-IR-LAST-MILE (ERP_BUSINESS_CYCLE_E2E.md §Fix 2026-07-21, "DeliveryRule/InvoiceRule undeclared") —
        // NOT a beforeSave line in real MOrder.java: DeliveryRule/InvoiceRule are AD_Column DefaultValue
        // fields, applied at NEW-record time by the window layer, not by the model's beforeSave. This engine
        // has no such "apply AD_Column default at NEW" seam yet, and c_order's crud_ops.json entry (like
        // M_Warehouse_ID/IsSOTrx above) declares no visible field for either — genShipmentLines/
        // genInvoiceLines (ad_process.js) silently treat an undefined rule as "named-deferred", so every
        // freshly-created order produced zero shippable/invoiceable lines regardless of DocStatus/IsSOTrx/
        // Warehouse all being correct. Values are the REAL AD_Column.DefaultValue rows for C_Order in the
        // seed (queried live: DeliveryRule='F' Force, InvoiceRule='I' Immediate — confirmed, not assumed;
        // Availability was the initial guess and would have been WRONG).
        var r = info.record;
        if (!r.deliveryrule) d(info).deliveryrule = 'F';
        if (!r.invoicerule) d(info).invoicerule = 'I';
        return null;
      }],
      ['MOrder.paymentTermDefault', function (ctx, info) {   // :1315-1327  IsDefault='Y' payment term
        var r = info.record;
        if (!Number(r.c_paymentterm_id)) {
          var pt = clientDefault(db, info, ctx, 'c_paymentterm', 'c_paymentterm_id', "isdefault='Y' AND isactive='Y'", [], 'c_paymentterm_id');   // MOrder.java:1322 AD_Client_ID=? (§DEFSCOPE)
          if (pt) d(info).c_paymentterm_id = pt.c_paymentterm_id;
        }
        return null;
      }],
      ['MOrder.prepayNoCash', function (ctx, info) {         // :1373-1379  PrepayOrder('PR') + PAYMENTRULE_Cash('B') → reject
        var r = info.record;
        var dt = db.prepare('SELECT docsubtypeso FROM c_doctype WHERE c_doctype_id=?').get(Number(r.c_doctypetarget_id));
        if (dt && dt.docsubtypeso === 'PR' && r.paymentrule === 'B') return 'Invalid PaymentRule (Prepay Order must not be Cash)';
        return null;
      }],
      ['MOrder.priceListImmutable', function (ctx, info) {   // :1352-1359  IDEMPIERE-1597 CannotChangePl when product lines exist
        if (!info.recordOld || !chg(info, 'm_pricelist_id')) return null;
        var n = db.prepare('SELECT count(*) n FROM c_orderline WHERE c_order_id=? AND m_product_id<>0').get(Number(info.record.c_order_id)).n;
        return n > 0 ? 'CannotChangePl' : null;
        // the :1361-1369 DateOrdered/price-list-VERSION twin needs m_pricelist_version (not in capture) — named-deferred
      }]
    ];
    H.forEach(function (h) { registerValidator('C_Order', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // ── H-2 deep-delta beforeSave ports (prompts/FABLE5_H2_DELTAS.md) — ADDITIVE, one installer per class,
  // every hook citing its Java lines; same derived/warnings seam as installMOrderSaveHooks. ──────────────

  // installMInOutSaveHooks(db) — faithful port of MInOut.beforeSave (MInOut.java:1304-1370).
  function installMInOutSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    function w(info) { return (info.warnings = info.warnings || []); }
    function chg(info, col) { return !!(info.recordOld && info.record && String(info.recordOld[col]) !== String(info.record[col])); }
    var H = [
      ['MInOut.movementTypeFromWindow', function (ctx, info) {
        // Implementing ERP_P2P_INVOICE_MATCH.md §Fix 2 — Witness: W-RECEIPT-MOVEMENTTYPE. Mirrors
        // MOrder.docTypeTargetDefault's ctx.issotrx thread (ad_modelval.js ~line 131): crud_ops.json's
        // m_inout entry declares no C_DocType_ID field, so movementTypeDerive below (which reads an
        // already-set C_DocType_ID) can never fire for a manually-created record — this is the ONLY seam
        // where the per-window signal (ctx.movementtype, threaded from the AD_Tab's own WhereClause, e.g.
        // Material Receipt tab 296's "MovementType IN ('V+')") can reach the new row at all.
        // §INOUT-CALLOUTS (prompts/AGENT_QUEUE.md §INOUT-CALLOUTS) — IsSOTrx was NESTED inside "MovementType
        // was empty", so the moment anything ELSE filled MovementType this branch stopped running and the
        // receipt persisted with NO IsSOTrx. MEASURED the hour CalloutInOut.docType started filling it:
        //   §RECEIPT-FANOUT receipt=-4 issotrx=undefined …   →   §P2P stage=3 FAIL, "the CreateFrom pane did
        //   not offer the fresh receipt line -5" (renderCreateFromPicker keeps `String(h.issotrx)==='N'`).
        // The two facts are independent in the Java too: CalloutInOut.docType sets IsSOTrx from the DocType
        // (:214-227) and MovementType (:229) as two separate mTab.setValue calls. So derive IsSOTrx from
        // whatever MovementType the record ENDS UP with, whoever set it — record first, then this pass's own
        // derivation, then the window signal.
        var r = info.record;
        if (!r.movementtype && /^[A-Z][+-]$/.test((ctx && ctx.movementtype) || '')) d(info).movementtype = ctx.movementtype;
        var mtEff = String(r.movementtype || (info.derived && info.derived.movementtype) || (ctx && ctx.movementtype) || '');
        if (!r.issotrx && /^[A-Z][+-]$/.test(mtEff)) d(info).issotrx = mtEff.charAt(0) === 'C' ? 'Y' : 'N';
        return null;
      }],
      ['MInOut.movementTypeDerive', function (ctx, info) {   // :1306-1308 ∘ getMovementType:1275-1287
        var r = info.record;
        if (info.recordOld && !chg(info, 'c_doctype_id')) return null;   // fires on new record or doctype change
        if (!(idSet(db, 'c_doctype_id', r.c_doctype_id))) { w(info).push('FillMandatory C_DocType_ID'); return null; }  // :1294-1297 logs, does not abort
        var dt = db.prepare('SELECT docbasetype,issotrx FROM c_doctype WHERE c_doctype_id=?').get(Number(r.c_doctype_id));
        var mt = null;
        if (dt && dt.docbasetype === 'MMS') mt = dt.issotrx === 'Y' ? 'C-' : 'V-';        // :1281-1282 Delivery → CustomerShipment/VendorReturns
        else if (dt && dt.docbasetype === 'MMR') mt = dt.issotrx === 'Y' ? 'C+' : 'V+';   // :1283-1284 Receipt → CustomerReturns/VendorReceipts
        if (mt) d(info).movementtype = mt;
        return null;
      }],
      ['MInOut.warehouseOrgConflict', function (ctx, info) { // :1310-1318 NEW record only → reject
        if (info.recordOld) return null;
        var wh = db.prepare('SELECT ad_org_id FROM m_warehouse WHERE m_warehouse_id=?').get(Number(info.record.m_warehouse_id));
        return (wh && Number(wh.ad_org_id) !== Number(info.record.ad_org_id)) ? 'WarehouseOrgConflict' : null;
      }],
      ['MInOut.deliveryRuleDefault', function (ctx, info) {  // :1319-1324 Force→Availability when neg-inv disallowed; empty→Availability
        var r = info.record;
        var wh = db.prepare('SELECT isdisallownegativeinv FROM m_warehouse WHERE m_warehouse_id=?').get(Number(r.m_warehouse_id));
        var rule = r.deliveryrule;
        if ((wh && wh.isdisallownegativeinv === 'Y' && rule === 'F') || rule == null || rule === '') d(info).deliveryrule = 'A';
        return null;
      }],
      ['MInOut.orderXorRMA', function (ctx, info) {          // :1326-1331 Order and RMA are mutually exclusive
        var r = info.record;
        return (idSet(db, 'c_order_id', r.c_order_id) && idSet(db, 'm_rma_id', r.m_rma_id)) ? 'OrderOrRMA' : null;
      }],
      ['MInOut.salesRepFromOrder', function (ctx, info) {    // :1356-1366 SalesRep defaults from the order (RMA leg n/a in seed, named)
        var r = info.record;
        if (idSet(db, 'salesrep_id', r.salesrep_id) || !(idSet(db, 'c_order_id', r.c_order_id))) return null;
        var o = db.prepare('SELECT salesrep_id FROM c_order WHERE c_order_id=?').get(Number(r.c_order_id));
        if (o && idSet(db, 'salesrep_id', o.salesrep_id)) d(info).salesrep_id = Number(o.salesrep_id);
        return null;
      }]
      // :1333-1338 RMA→shipment-doctype derive + :1340-1355 shipper-account/freight = data-absent in seed (no m_rma,
      // no CustomerAccount freightcostrule) — named-deferred, never synthesized.
    ];
    H.forEach(function (h) { registerValidator('M_InOut', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMInvoiceSaveHooks(db) — faithful port of MInvoice.beforeSave (MInvoice.java:1144-1283).
  function installMInvoiceSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    function chg(info, col) { return !!(info.recordOld && info.record && String(info.recordOld[col]) !== String(info.record[col])); }
    function pick(r, info, col) { var dv = info.derived && info.derived[col]; return dv != null ? dv : r[col]; }
    var H = [
      ['MInvoice.issotrxFromWindow', function (ctx, info) {
        // Implementing ERP_P2P_INVOICE_MATCH.md §Fix 4 — Witness: W-INVOICE-ISSOTRX. c_invoice's real
        // AD_Tab family (263 "IsSOTrx='Y'", 290/470 "IsSOTrx='N'") already matches the EXISTING
        // window.APP._createIsSOTrx regex (ERP_BUSINESS_CYCLE_E2E.md §Fix 2026-07-21) — but crud_ops.json's
        // c_invoice entry declares no IsSOTrx field, so nothing ever wrote ctx.issotrx onto the new record
        // itself (MOrder's docTypeTargetDefault derives BOTH doctype AND issotrx together; MInvoice's own
        // docTypeTargetDefault below only READS r.issotrx, assuming something upstream already set it — for
        // an auto-generated invoice that's DOC_SPECS.createInvoice's header(); for a MANUAL create (only
        // possible via the Create-Lines-From-PO/Receipt picker, §Fix 4) this hook is that missing seam.
        var r = info.record;
        if (!r.issotrx && (ctx && (ctx.issotrx === 'Y' || ctx.issotrx === 'N'))) d(info).issotrx = ctx.issotrx;
        return null;
      }],
      ['MInvoice.bpDefaults', function (ctx, info) {         // :1147-1149 ∘ setBPartner:631-673 — location + term/pricelist/rule from the BP
        var r = info.record;
        if (idSet(db, 'c_bpartner_location_id', r.c_bpartner_location_id)) return null;
        // Implementing ERP_P2P_INVOICE_MATCH.md §Fix 4 — pick() (not bare r.issotrx) sees issotrxFromWindow's
        // derived value too, same-pass (hooks share one `info`, only `info.record` itself stays the static
        // pre-hook snapshot — this is the existing derived-fallback convention priceListDefault already uses).
        var so = pick(r, info, 'issotrx') === 'Y';
        var bp = db.prepare('SELECT paymentrule,c_paymentterm_id,po_paymentterm_id,m_pricelist_id,po_pricelist_id FROM c_bpartner WHERE c_bpartner_id=?').get(Number(r.c_bpartner_id));
        if (!bp) return null;
        var pt = so ? bp.c_paymentterm_id : bp.po_paymentterm_id;      // :638-644
        if (Number(pt) > 0) d(info).c_paymentterm_id = Number(pt);
        var pl = so ? bp.m_pricelist_id : bp.po_pricelist_id;          // :646-651
        if (Number(pl) > 0) d(info).m_pricelist_id = Number(pl);
        if (bp.paymentrule) d(info).paymentrule = bp.paymentrule;      // :653-655
        var locs = db.prepare("SELECT c_bpartner_location_id,isbillto,ispayfrom FROM c_bpartner_location WHERE c_bpartner_id=? AND isactive='Y' ORDER BY c_bpartner_location_id").all(Number(r.c_bpartner_id));
        var loc = 0;                                                   // :659-667 ascending loop overwrites → LAST match wins
        locs.forEach(function (l) { if ((l.isbillto === 'Y' && so) || (l.ispayfrom === 'Y' && !so)) loc = l.c_bpartner_location_id; });
        if (!loc && locs.length) loc = locs[0].c_bpartner_location_id; // :669-670 fall back to first
        if (loc) d(info).c_bpartner_location_id = Number(loc);
        return null;                                                   // :675+ contact (AD_User) derive = named residual
      }],
      ['MInvoice.priceListDefault', function (ctx, info) {   // :1151-1169 ctx (SO-flag must match) else client default
        var r = info.record;
        if (Number(pick(r, info, 'm_pricelist_id')) > 0) return null;
        if (ctx && Number(ctx.m_pricelist_id) > 0) {
          var cpl = db.prepare('SELECT issopricelist FROM m_pricelist WHERE m_pricelist_id=?').get(Number(ctx.m_pricelist_id));
          if (cpl && (cpl.issopricelist === 'Y') === (r.issotrx === 'Y')) { d(info).m_pricelist_id = Number(ctx.m_pricelist_id); return null; }
        }
        var pl = clientDefault(db, info, ctx, 'm_pricelist', 'm_pricelist_id', "issopricelist=? AND isactive='Y'", [r.issotrx === 'Y' ? 'Y' : 'N'], 'isdefault DESC, m_pricelist_id');   // MPriceList.getDefault :111-131 AD_Client_ID=? (§DEFSCOPE)
        if (pl) d(info).m_pricelist_id = pl.m_pricelist_id;            // tie past IsDefault unspecified in Java; pk-ordered (H-1 convention)
        return null;
      }],
      ['MInvoice.currencyFromPriceList', function (ctx, info) {  // :1171-1180 currency follows the price list, else ctx
        var r = info.record;
        if (idSet(db, 'c_currency_id', r.c_currency_id)) return null;
        var plId = pick(r, info, 'm_pricelist_id');
        var pl = db.prepare('SELECT c_currency_id FROM m_pricelist WHERE m_pricelist_id=?').get(Number(plId));
        if (pl && pl.c_currency_id) d(info).c_currency_id = pl.c_currency_id;
        else if (ctx && Number(ctx.c_currency_id) > 0) d(info).c_currency_id = Number(ctx.c_currency_id);
        return null;
      }],
      ['MInvoice.salesRepFromCtx', function (ctx, info) {    // :1183-1188 ctx fallback only
        var r = info.record;
        if (!(idSet(db, 'salesrep_id', r.salesrep_id)) && ctx && Number(ctx.salesrep_id) > 0) d(info).salesrep_id = Number(ctx.salesrep_id);
        return null;
      }],
      ['MInvoice.docTypeTargetDefault', function (ctx, info) {  // :1190-1194 ∘ setC_DocTypeTarget_ID:804-822 — ARI/API by SO flag
        var r = info.record;
        if (idSet(db, 'c_doctypetarget_id', r.c_doctypetarget_id)) return null;
        // Implementing ERP_P2P_INVOICE_MATCH.md §Fix 4 — pick() sees issotrxFromWindow's derived value (same
        // convention as bpDefaults above); without it a manually-created Purchase invoice always fell through
        // to the bare r.issotrx (undefined) branch, which is truthy-false too but for the WRONG reason.
        var dt = clientDefault(db, info, ctx, 'c_doctype', 'c_doctype_id', "docbasetype=? AND ad_org_id IN (0,?) AND isactive='Y'", [pick(r, info, 'issotrx') === 'Y' ? 'ARI' : 'API', Number(r.ad_org_id)], 'isdefault DESC, ad_org_id DESC, c_doctype_id');   // MDocType.getOfDocBaseType :70 (§DEFSCOPE)
        if (dt) d(info).c_doctypetarget_id = dt.c_doctype_id;
        return null;
      }],
      ['MInvoice.paymentTermDefault', function (ctx, info) { // :1196-1209 ctx else IsDefault='Y'
        var r = info.record;
        if (Number(pick(r, info, 'c_paymentterm_id')) > 0) return null;
        if (ctx && Number(ctx.c_paymentterm_id) > 0) { d(info).c_paymentterm_id = Number(ctx.c_paymentterm_id); return null; }
        var pt = clientDefault(db, info, ctx, 'c_paymentterm', 'c_paymentterm_id', "isdefault='Y' AND isactive='Y'", [], 'c_paymentterm_id');   // MOrder.java:1322 AD_Client_ID=? (§DEFSCOPE)
        if (pt) d(info).c_paymentterm_id = pt.c_paymentterm_id;
        return null;
      }],
      ['MInvoice.priceListImmutable', function (ctx, info) { // :1219-1239 IDEMPIERE-1597 CannotChangePlIn when product lines exist
        if (!info.recordOld || !chg(info, 'm_pricelist_id')) return null;
        var n = db.prepare('SELECT count(*) n FROM c_invoiceline WHERE c_invoice_id=? AND m_product_id<>0').get(Number(info.record.c_invoice_id)).n;
        return n > 0 ? 'CannotChangePlIn' : null;
        // the :1230-1237 DateInvoiced/price-list-VERSION twin needs m_pricelist_version (not in capture) — named-deferred (H-1 pattern)
      }],
      ['MInvoice.currencyRateOverride', function (ctx, info) {  // :1256-1283 primary-schema FX override gate (skipped when Processed)
        var r = info.record;
        if (r.processed === 'Y') return null;
        var s1 = db.prepare('SELECT c_acctschema1_id FROM ad_clientinfo WHERE ad_client_id=?').get(Number(r.ad_client_id));
        if (!s1) return null;
        var sc = db.prepare('SELECT c_currency_id FROM c_acctschema WHERE c_acctschema_id=?').get(Number(s1.c_acctschema1_id));
        if (sc && Number(sc.c_currency_id) !== Number(r.c_currency_id)) {
          if (r.isoverridecurrencyrate === 'Y') {
            if (!(Number(r.currencyrate) > 0)) return 'FillMandatory CurrencyRate';   // :1267-1271
          } else d(info).currencyrate = null;                                          // :1274-1276
        } else d(info).currencyrate = null;                                            // :1279-1281
        return null;
      }]
      // :1211-1217 cash-plan line (no c_cashplanline in seed) + :1242-1254 payment-term re-apply (write-path
      // schedule rebuild, out of beforeSave verdict scope) = named residuals.
    ];
    H.forEach(function (h) { registerValidator('C_Invoice', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMPaymentSaveHooks(db) — faithful port of MPayment.beforeSave (MPayment.java:670-830).
  function installMPaymentSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    function chg(info, col) { return !!(info.recordOld && info.record && String(info.recordOld[col]) !== String(info.record[col])); }
    function cashAsPayment(r) {  // MSysConfig.CASH_AS_PAYMENT, Java default true (MPayment.java:238)
      var row = db.prepare('SELECT value FROM ad_sysconfig WHERE name=? AND ad_client_id IN (0,?) ORDER BY ad_client_id DESC').get('CASH_AS_PAYMENT', Number(r.ad_client_id));
      return row ? row.value === 'Y' : true;
    }
    function isCashTrx(r) { return r.tendertype === 'X'; }              // :228-231 TENDERTYPE_Cash
    function isCashbookTrx(r) { return isCashTrx(r) && !cashAsPayment(r); }  // :237-239
    var H = [
      ['MPayment.processedImmutable', function (ctx, info) { // :672-687 financial fields frozen once Processed
        var r = info.record;
        if (r.processed !== 'Y' || chg(info, 'processed')) return null;
        var cols = ['c_bankaccount_id', 'c_bpartner_id', 'c_charge_id', 'c_currency_id', 'c_doctype_id', 'dateacct', 'datetrx', 'discountamt', 'payamt', 'writeoffamt'];
        for (var i = 0; i < cols.length; i++) if (chg(info, cols[i])) return 'PaymentAlreadyProcessed';
        return null;
      }],
      ['MPayment.bankOrCashbookMandatory', function (ctx, info) {  // :689-701 cashbook XOR bank account
        var r = info.record;
        if (isCashbookTrx(r)) return idSet(db, 'c_cashbook_id', r.c_cashbook_id) ? null : 'Mandatory: C_CashBook_ID';
        return idSet(db, 'c_bankaccount_id', r.c_bankaccount_id) ? null : 'Mandatory: C_BankAccount_ID';
      }],
      ['MPayment.chargeResets', function (ctx, info) {       // :705-717 charge payment resets order/invoice/amount flags
        var r = info.record;
        if (!(idSet(db, 'c_charge_id', r.c_charge_id)) || (info.recordOld && !chg(info, 'c_charge_id'))) return null;
        d(info).c_order_id = 0; d(info).c_invoice_id = 0; d(info).writeoffamt = 0; d(info).discountamt = 0;
        d(info).isoverunderpayment = 'N'; d(info).overunderamt = 0; d(info).isprepayment = 'N';
        return null;
      }],
      ['MPayment.bpartnerRequired', function (ctx, info) {   // :719-730 BP or invoice/order required (non-cash)
        var r = info.record;
        if (idSet(db, 'c_charge_id', r.c_charge_id) || idSet(db, 'c_bpartner_id', r.c_bpartner_id) || isCashTrx(r)) return null;
        return (idSet(db, 'c_invoice_id', r.c_invoice_id) || idSet(db, 'c_order_id', r.c_order_id)) ? null : 'NotFound: C_BPartner_ID';
      }],
      ['MPayment.prepaymentDerive', function (ctx, info) {   // :732-749 IsPrepayment from charge/BP/order/project (reversal leg n/a in seed)
        var r = info.record;
        if (info.recordOld && !(chg(info, 'c_charge_id') || chg(info, 'c_invoice_id') || chg(info, 'c_order_id') || chg(info, 'c_project_id'))) return null;
        if ((Number(r.reversal_id) || 0) !== 0) return null;          // :737-741 copies the reversal's flag — no reversal in seed, named
        var pre = !(idSet(db, 'c_charge_id', r.c_charge_id)) && idSet(db, 'c_bpartner_id', r.c_bpartner_id) &&
                  (idSet(db, 'c_order_id', r.c_order_id) || (idSet(db, 'c_project_id', r.c_project_id) && !(idSet(db, 'c_invoice_id', r.c_invoice_id))));
        d(info).isprepayment = pre ? 'Y' : 'N';
        return null;
      }],
      ['MPayment.docTypeReceipt', function (ctx, info) {     // :763-770 ∘ setC_DocType_ID(boolean):1545-1563
        var r = info.record;
        if (!(idSet(db, 'c_doctype_id', r.c_doctype_id))) {
          var dt = clientDefault(db, info, ctx, 'c_doctype', 'c_doctype_id', "isactive='Y' AND docbasetype=?", [r.isreceipt === 'Y' ? 'ARR' : 'APP'], 'isdefault DESC, c_doctype_id');   // MDocType.getOfDocBaseType :70 (§DEFSCOPE)
          if (dt) d(info).c_doctype_id = dt.c_doctype_id;
        } else {
          var dt2 = db.prepare('SELECT issotrx FROM c_doctype WHERE c_doctype_id=?').get(Number(r.c_doctype_id));
          if (dt2) d(info).isreceipt = dt2.issotrx;
        }
        return null;
      }],
      ['MPayment.dateAcctDefault', function (ctx, info) {    // :773-774 DateAcct defaults to DateTrx
        var r = info.record;
        if (r.dateacct == null || r.dateacct === '') d(info).dateacct = r.datetrx;
        return null;
      }],
      ['MPayment.overUnderZero', function (ctx, info) {      // :776-777 not over/under → amount zeroed
        var r = info.record;
        if (r.isoverunderpayment !== 'Y' && Number(r.overunderamt) !== 0) d(info).overunderamt = 0;
        return null;
      }],
      ['MPayment.orgFromBankAccount', function (ctx, info) { // :780-787 payment org follows the bank account's org (when set)
        var r = info.record;
        if (idSet(db, 'c_charge_id', r.c_charge_id) || (info.recordOld && !chg(info, 'c_bankaccount_id'))) return null;
        var ba = db.prepare('SELECT ad_org_id FROM c_bankaccount WHERE c_bankaccount_id=?').get(Number(r.c_bankaccount_id));
        if (ba && Number(ba.ad_org_id) !== 0) d(info).ad_org_id = Number(ba.ad_org_id);
        return null;
      }],
      ['MPayment.bpMatchesInvoiceOrder', function (ctx, info) {  // :790-806 BP must equal the invoice's / order's BP
        var r = info.record;
        if (!(idSet(db, 'c_bpartner_id', r.c_bpartner_id))) return null;
        if (idSet(db, 'c_invoice_id', r.c_invoice_id)) {
          var inv = db.prepare('SELECT c_bpartner_id FROM c_invoice WHERE c_invoice_id=?').get(Number(r.c_invoice_id));
          if (inv && Number(inv.c_bpartner_id) !== Number(r.c_bpartner_id)) return 'BPDifferentFromBPInvoice';
        }
        if (idSet(db, 'c_order_id', r.c_order_id)) {
          var ord = db.prepare('SELECT c_bpartner_id FROM c_order WHERE c_order_id=?').get(Number(r.c_order_id));
          if (ord && Number(ord.c_bpartner_id) !== Number(r.c_bpartner_id)) return 'BPDifferentFromBPOrder';
        }
        return null;
      }],
      ['MPayment.noOverrideNoCard', function (ctx, info) {   // :828-893 - no FX override -> no CurrencyRate / ConvertedAmt; a tender that is not a credit card carries no card fields (same rule as model_invoice's beforeSave)
        var r = info.record;
        if (r.processed === 'Y') return null;
        if (r.isoverridecurrencyrate !== 'Y') { d(info).currencyrate = null; d(info).convertedamt = null; }
        if (r.tendertype !== 'C') { d(info).creditcardtype = null; d(info).creditcardnumber = null; d(info).creditcardvv = null; d(info).creditcardexpmm = null; d(info).creditcardexpyy = null; }
        return null;
      }]
      // :751-761 prepay resets (no prepayment in seed) · :758-762 setDocumentNo (write-path numbering) ·
      // :808-830 credit-card encryption (crypto write-path) = named residuals.
    ];
    H.forEach(function (h) { registerValidator('C_Payment', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMMovementSaveHooks(db) — faithful port of MMovement.beforeSave (MMovement.java:210-224).
  function installMMovementSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    var H = [
      ['MMovement.docTypeDefault', function (ctx, info) {    // :212-222 ∘ MDocType.getOfDocBaseType:68-77 — first MMM doctype
        var r = info.record;
        if (idSet(db, 'c_doctype_id', r.c_doctype_id)) return null;
        var dt = clientDefault(db, info, ctx, 'c_doctype', 'c_doctype_id', "docbasetype='MMM' AND isactive='Y'", [], 'isdefault DESC, c_doctype_id');   // MDocType.getOfDocBaseType :70 (§DEFSCOPE)
        if (!dt) return 'NotFound C_DocType_ID';             // :218-221 (unreachable in this seed — MMM exists)
        d(info).c_doctype_id = dt.c_doctype_id;
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('M_Movement', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // ── H2_ISOMORPH_TAIL beforeSave ports (prompts/H2_ISOMORPH_TAIL.md) — ADDITIVE, one installer per
  // class, every hook citing its Java lines; same derived/warnings seam as the H-1/H-2 installers. ──────

  // shared cent-exact add (REAL columns; the balances are 2dp money columns)
  function addMoney(a, b) { return (Math.round(Number(a || 0) * 100) + Math.round(Number(b || 0) * 100)) / 100; }
  // shared standard-period lookup (MPeriod.getC_Period_ID: the client-calendar period containing the date)
  function periodOf(db, date, org, client) {
    if (date == null || date === '') return null;
    var d = String(date).slice(0, 10), cal = 0;                                   // MPeriod.getC_Calendar_ID :981-997 — org's own calendar wins, else the client's
    if (Number(org) > 0) { var oi = db.prepare('SELECT c_calendar_id AS c FROM ad_orginfo WHERE ad_org_id=?').get(Number(org)); cal = oi && oi.c ? Number(oi.c) : 0; }
    if (!cal && Number(client) > 0) { var ci = db.prepare('SELECT c_calendar_id AS c FROM ad_clientinfo WHERE ad_client_id=?').get(Number(client)); cal = ci && ci.c ? Number(ci.c) : 0; }
    if (!cal) return null;   // MPeriod.getC_Period_ID :232-237 → get() null → 0: no calendar, no period (FINANCIALS_GROUNDING §PERIODSCOPE; the old all-tenant date lookup is gone)
    return db.prepare("SELECT p.c_period_id FROM c_period p JOIN c_year y ON y.c_year_id=p.c_year_id WHERE y.c_calendar_id=? AND p.isactive='Y' AND p.periodtype='S' AND date(?)>=date(p.startdate) AND date(?)<=date(p.enddate) ORDER BY p.c_period_id").get(cal, d, d);
  }

  // installMJournalSaveHooks(db) — faithful port of MJournal.beforeSave (MJournal.java:298-380).
  function installMJournalSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    function chg(info, col) { return !!(info.recordOld && info.record && String(info.recordOld[col]) !== String(info.record[col])); }
    var H = [
      ['MJournal.parentNotProcessed', function (ctx, info) { // :300-306 new journal in a Processed batch → reject
        var r = info.record;
        if (info.recordOld || !(idSet(db, 'gl_journalbatch_id', r.gl_journalbatch_id))) return null;
        var b = db.prepare('SELECT processed FROM gl_journalbatch WHERE gl_journalbatch_id=?').get(Number(r.gl_journalbatch_id));
        return (b && b.processed === 'Y') ? 'ParentComplete GL_JournalBatch_ID' : null;
      }],
      ['MJournal.dateDocDefault', function (ctx, info) {     // :308-315 DateDoc ← DateAcct (the today-arm needs the clock — named)
        var r = info.record;
        if ((r.datedoc == null || r.datedoc === '') && r.dateacct != null && r.dateacct !== '') d(info).datedoc = r.dateacct;
        return null;
      }],
      ['MJournal.dateAcctDefault', function (ctx, info) {    // :316-321 DateAcct ← DateDoc
        var r = info.record;
        if (r.dateacct == null || r.dateacct === '') d(info).dateacct = r.datedoc;
        return null;
      }],
      ['MJournal.periodValidate', function (ctx, info) {     // :322-338 PeriodNotFound reject + standard-period reassign
        var r = info.record;
        if (r.processed === 'Y') return null;
        var da = (info.derived && info.derived.dateacct) != null ? info.derived.dateacct : r.dateacct;
        var p = periodOf(db, da, r.ad_org_id, r.ad_client_id);
        if (!p) return 'PeriodNotFound: ' + da;
        if (Number(p.c_period_id) !== Number(r.c_period_id)) {  // :333-337 reassign ONLY off a standard period
          var cur = db.prepare('SELECT periodtype FROM c_period WHERE c_period_id=?').get(Number(r.c_period_id));
          if (!cur || cur.periodtype === 'S') d(info).c_period_id = Number(p.c_period_id);
        }
        return null;
      }],
      ['MJournal.glCategoryDefault', function (ctx, info) {  // :340-342 GL_Category ← doctype's
        var r = info.record;
        if (idSet(db, 'gl_category_id', r.gl_category_id) || !(idSet(db, 'c_doctype_id', r.c_doctype_id))) return null;
        var dt = db.prepare('SELECT gl_category_id FROM c_doctype WHERE c_doctype_id=?').get(Number(r.c_doctype_id));
        if (dt && idSet(db, 'gl_category_id', dt.gl_category_id)) d(info).gl_category_id = Number(dt.gl_category_id);
        return null;
      }],
      ['MJournal.acctSchemaDefault', function (ctx, info) {  // :343-345 C_AcctSchema ← client's primary
        var r = info.record;
        if (idSet(db, 'c_acctschema_id', r.c_acctschema_id)) return null;
        var ci = db.prepare('SELECT c_acctschema1_id FROM ad_clientinfo WHERE ad_client_id=?').get(Number(r.ad_client_id));
        if (ci) d(info).c_acctschema_id = Number(ci.c_acctschema1_id);
        return null;
      }],
      ['MJournal.conversionTypeDefault', function (ctx, info) {  // :346-348 ∘ MConversionType.getDefault — IsDefault row
        var r = info.record;
        if (idSet(db, 'c_conversiontype_id', r.c_conversiontype_id)) return null;
        var ct = clientDefault(db, info, ctx, 'c_conversiontype', 'c_conversiontype_id', "isactive='Y'", [], 'isdefault DESC, ad_client_id DESC', true);   // MConversionType.getDefault :53-72 AD_Client_ID IN (0,?) (§DEFSCOPE)
        if (ct) d(info).c_conversiontype_id = Number(ct.c_conversiontype_id);
        return null;
      }],
      ['MJournal.processedDocFrozen', function (ctx, info) { // :350-370 IDEMPIERE-63 doctype/date frozen once ProcessedOn
        if (!info.recordOld || !(Number(info.recordOld.processedon) > 0)) return null;
        var prev = db.prepare('SELECT isoverwriteseqoncomplete,isoverwritedateoncomplete FROM c_doctype WHERE c_doctype_id=?').get(Number(info.recordOld.c_doctype_id));
        if (chg(info, 'c_doctype_id') && prev && prev.isoverwriteseqoncomplete === 'Y') return 'CannotChangeProcessedDocType';
        if (chg(info, 'datedoc') && prev && prev.isoverwritedateoncomplete === 'Y') return 'CannotChangeProcessedDate';
        return null;
      }]
      // :372-379 DateAcct propagation to lines = write-path (UPDATE GL_JournalLine) — named residual.
    ];
    H.forEach(function (h) { registerValidator('GL_Journal', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMJournalBatchSaveHooks(db) — faithful port of MJournalBatch.beforeSave (MJournalBatch.java:946-978):
  // the SAME date-default + period-validate spine as the journal, nothing else (batch = header-of-headers).
  function installMJournalBatchSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    var H = [
      ['MJournalBatch.dateDocDefault', function (ctx, info) {   // :948-955 DateDoc ← DateAcct (today-arm named)
        var r = info.record;
        if ((r.datedoc == null || r.datedoc === '') && r.dateacct != null && r.dateacct !== '') d(info).datedoc = r.dateacct;
        return null;
      }],
      ['MJournalBatch.dateAcctDefault', function (ctx, info) {  // :956-961 DateAcct ← DateDoc
        var r = info.record;
        if (r.dateacct == null || r.dateacct === '') d(info).dateacct = r.datedoc;
        return null;
      }],
      ['MJournalBatch.periodValidate', function (ctx, info) {   // :962-977 PeriodNotFound + standard-period reassign
        var r = info.record;
        if (r.processed === 'Y') return null;
        var da = (info.derived && info.derived.dateacct) != null ? info.derived.dateacct : r.dateacct;
        var p = periodOf(db, da, r.ad_org_id, r.ad_client_id);
        if (!p) return 'PeriodNotFound: ' + da;
        if (Number(p.c_period_id) !== Number(r.c_period_id)) {
          var cur = db.prepare('SELECT periodtype FROM c_period WHERE c_period_id=?').get(Number(r.c_period_id));
          if (!cur || cur.periodtype === 'S') d(info).c_period_id = Number(p.c_period_id);
        }
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('GL_JournalBatch', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMAllocationHdrSaveHooks(db) — faithful port of MAllocationHdr.beforeSave (MAllocationHdr.java:305-313).
  // K=1 IS the whole override: the IsActive re-activation guard. STATED, not padded.
  function installMAllocationHdrSaveHooks(db) {
    function chg(info, col) { return !!(info.recordOld && info.record && String(info.recordOld[col]) !== String(info.record[col])); }
    var H = [
      ['MAllocationHdr.noReactivate', function (ctx, info) {  // :307-312 deactivated allocation cannot be re-activated
        if (info.recordOld && chg(info, 'isactive') && info.record.isactive === 'Y') return 'Cannot Re-Activate deactivated Allocations';
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('C_AllocationHdr', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMCashSaveHooks(db) — faithful port of MCash.beforeSave (MCash.java:321-331).
  function installMCashSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    var H = [
      ['MCash.orgFromCashbook', function (ctx, info) {       // :323-328 AD_Org ← cashbook's; 0 → reject @AD_Org_ID@
        var r = info.record;
        var cb = db.prepare('SELECT ad_org_id FROM c_cashbook WHERE c_cashbook_id=?').get(Number(r.c_cashbook_id));
        var org = cb ? Number(cb.ad_org_id) : 0;
        if (org === 0) return 'AD_Org_ID mandatory (cashbook org is 0)';
        if (org !== Number(r.ad_org_id)) d(info).ad_org_id = org;
        return null;
      }],
      ['MCash.endingBalance', function (ctx, info) {         // :330 EndingBalance = Beginning + StatementDifference
        var r = info.record;
        var end = addMoney(r.beginningbalance, r.statementdifference);
        if (end !== Number(r.endingbalance)) d(info).endingbalance = end;
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('C_Cash', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMBankStatementSaveHooks(db) — faithful port of MBankStatement.beforeSave (MBankStatement.java:258-272).
  function installMBankStatementSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    var H = [
      ['MBankStatement.docTypeDefault', function (ctx, info) {  // :260-262 ∘ MDocType.getDocType(CMB)
        var r = info.record;
        if (idSet(db, 'c_doctype_id', r.c_doctype_id)) return null;
        var dt = clientDefault(db, info, ctx, 'c_doctype', 'c_doctype_id', "docbasetype='CMB' AND isactive='Y'", [], 'isdefault DESC, c_doctype_id');   // MDocType.getOfDocBaseType :70 (§DEFSCOPE)
        if (dt) d(info).c_doctype_id = Number(dt.c_doctype_id);
        return null;
      }],
      ['MBankStatement.beginningBalance', function (ctx, info) {  // :264-269 ← bank account CurrentBalance (unprocessed + zero)
        var r = info.record;
        if (r.processed === 'Y' || Number(r.beginningbalance) !== 0) return null;
        var ba = db.prepare('SELECT currentbalance FROM c_bankaccount WHERE c_bankaccount_id=?').get(Number(r.c_bankaccount_id));
        if (ba && Number(ba.currentbalance) !== 0) d(info).beginningbalance = Number(ba.currentbalance);
        return null;
      }],
      ['MBankStatement.endingBalance', function (ctx, info) {  // :271 Ending = Beginning(+derived) + StatementDifference
        var r = info.record;
        var beg = (info.derived && info.derived.beginningbalance != null) ? info.derived.beginningbalance : r.beginningbalance;
        var end = addMoney(beg, r.statementdifference);
        if (end !== Number(r.endingbalance)) d(info).endingbalance = end;
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('C_BankStatement', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMRMASaveHooks(db) — faithful port of MRMA.beforeSave (MRMA.java:256-297). The shipment
  // (m_rma.inout_id → m_inout, captured FULL) is the derive source for BP/currency/salesrep.
  function installMRMASaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    function shipment(r) { return idSet(db, 'inout_id', r.inout_id) ? db.prepare('SELECT c_bpartner_id,c_order_id,c_invoice_id,issotrx,salesrep_id FROM m_inout WHERE m_inout_id=?').get(Number(r.inout_id)) : null; }
    var H = [
      ['MRMA.orderCleared', function (ctx, info) {           // :258-259 a NEW RMA never carries C_Order_ID
        if (!info.recordOld && Number(info.record.c_order_id) !== 0) d(info).c_order_id = 0;
        return null;
      }],
      ['MRMA.bpFromShipment', function (ctx, info) {         // :262-266 BP ← shipment's
        var r = info.record, io = shipment(r);
        if (!(idSet(db, 'c_bpartner_id', r.c_bpartner_id)) && io && idSet(db, 'c_bpartner_id', io.c_bpartner_id)) d(info).c_bpartner_id = Number(io.c_bpartner_id);
        return null;
      }],
      ['MRMA.currencyFromShipment', function (ctx, info) {   // :268-283 currency ← order else invoice (through the shipment)
        var r = info.record, io = shipment(r);
        if (idSet(db, 'c_currency_id', r.c_currency_id) || !io) return null;
        if (idSet(db, 'c_order_id', io.c_order_id)) {
          var o = db.prepare('SELECT c_currency_id FROM c_order WHERE c_order_id=?').get(Number(io.c_order_id));
          if (o) d(info).c_currency_id = Number(o.c_currency_id);
        } else if (idSet(db, 'c_invoice_id', io.c_invoice_id)) {
          var inv = db.prepare('SELECT c_currency_id FROM c_invoice WHERE c_invoice_id=?').get(Number(io.c_invoice_id));
          if (inv) d(info).c_currency_id = Number(inv.c_currency_id);
        }
        return null;
      }],
      ['MRMA.soTrxMatchesShipment', function (ctx, info) {   // :285-290 RMA.IsSOTrx must equal InOut.IsSOTrx → reject
        var r = info.record, io = shipment(r);
        return (io && io.issotrx !== r.issotrx) ? 'RMA.IsSOTrx <> InOut.IsSOTrx' : null;
      }],
      ['MRMA.salesRepFromShipment', function (ctx, info) {   // :292-295 SalesRep ← shipment's (when set there)
        var r = info.record, io = shipment(r);
        if (!(idSet(db, 'salesrep_id', r.salesrep_id)) && io && idSet(db, 'salesrep_id', io.salesrep_id)) d(info).salesrep_id = Number(io.salesrep_id);
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('M_RMA', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // installMRequisitionSaveHooks(db) — faithful port of MRequisition.beforeSave (MRequisition.java:198-203
  // ∘ MPriceList.getDefault:111-140: IsDefault='Y' + IsSOPriceList=N first, FALLBACK to the SO default).
  // K=1 IS the whole override. (MTimeExpense has NO beforeSave override — no installer exists, stated.)
  function installMRequisitionSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    var H = [
      ['MRequisition.priceListDefault', function (ctx, info) {
        var r = info.record;
        if (idSet(db, 'm_pricelist_id', r.m_pricelist_id)) return null;
        var pl = clientDefault(db, info, ctx, 'm_pricelist', 'm_pricelist_id', "isdefault='Y' AND issopricelist='N' AND isactive='Y'", [], 'm_pricelist_id')   // MPriceList.getDefault :111-131 AD_Client_ID=? (§DEFSCOPE)
              || clientDefault(db, info, ctx, 'm_pricelist', 'm_pricelist_id', "isdefault='Y' AND issopricelist='Y' AND isactive='Y'", [], 'm_pricelist_id');
        if (pl) d(info).m_pricelist_id = Number(pl.m_pricelist_id);
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('M_Requisition', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  // hooksFor(table) — which timings carry a hook (coverage introspection).
  function hooksFor(table) {
    var t = (table || '').toLowerCase(), r = REGISTRY[t] || {}, out = {};
    Object.keys(r).forEach(function (ti) { out[ti] = r[ti].map(function (h) { return h.name; }); });
    return out;
  }

  // FS-13 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2k — Witness: W-ERP-FIRST-SETUP S10b) — MBPartnerLocation.beforeSave
  // (MBPartnerLocation.java:207-217): no C_Location_ID → reject; Name '.' (and not IsPreserveCustomName) → getBPLocName
  // (:275-305) → makeUnique (:225-268): level 0 City; empty → + Address1, + Address2, + Region name; still empty / a clash
  // with another location of the same BP → raise the level (1: City Address1, …, 4: + '#'+id). START_VALUE_BPLOCATION_NAME
  // sysconfig not in the bundle → its default 0. The location row is read from the db the host hands in (the tip-shadowed
  // bundle, crud_overlay FS-13), so a session-created C_Location is visible.
  function installMBPartnerLocationSaveHooks(db) {
    function d(info) { return (info.derived = info.derived || {}); }
    var H = [
      // a C_Location saved earlier in the SAME transaction carries its pending id '#new:n' (legacy: a real id, same trx) - set, not missing (found by W-NINJA-MIGRATE)
      ['MBPartnerLocation.locationMandatory', function (ctx, info) { var v = info.record.c_location_id; return (Number(v) || /^#new:\d+$/.test(String(v))) ? null : 'C_Location_ID mandatory (MBPartnerLocation.java:208-209)'; }],
      ['MBPartnerLocation.nameFromAddress', function (ctx, info) {
        var r = info.record;
        if (String(r.name == null ? '.' : r.name) !== '.' || String(r.ispreservecustomname || 'N') === 'Y') return null;
        // read through the caller's transaction when it is there (ctx.trx, ModelLayer.fire): legacy reads the location inside the SAME trx, so a location saved a moment ago is seen
        var T = ctx && ctx.trx, a;
        if (T) { var L = T.get('c_location', r.c_location_id), G = L && L.c_region_id ? T.get('c_region', L.c_region_id) : null;
          a = L ? { city: L.city, address1: L.address1, address2: L.address2, region: G ? G.name : null, id: L.c_location_id } : null; }
        else a = db.prepare('SELECT l.city, l.address1, l.address2, g.name AS region, l.c_location_id AS id FROM c_location l LEFT JOIN c_region g ON g.c_region_id=l.c_region_id WHERE l.c_location_id=?').get(Number(r.c_location_id));
        if (!a) return null;
        var others = (T ? T.find('c_bpartner_location', { c_bpartner_id: r.c_bpartner_id }).filter(function (o) { return String(o.c_bpartner_location_id) !== String(r.c_bpartner_location_id || 0); })
          : (db.prepare('SELECT name FROM c_bpartner_location WHERE c_bpartner_id=? AND c_bpartner_location_id<>?').all(Number(r.c_bpartner_id), Number(r.c_bpartner_location_id || 0)) || [])).map(function (o) { return o.name; });
        function mk(level) {
          var n = '';
          if (level >= 0 || !n.length) { if (a.city) n = String(a.city); }
          if (level >= 1 || !n.length) { if (a.address1) n += (n.length ? ' ' : '') + a.address1; }
          if (level >= 2 || !n.length) { if (a.address2) n += (n.length ? ' ' : '') + a.address2; }
          if (level >= 3 || !n.length) { if (a.region) n += (n.length ? ' ' : '') + a.region; }
          if (level >= 4 || !n.length) n += '#' + (Number(r.c_bpartner_location_id) || a.id);
          return n;
        }
        var lvl = 0, nm = mk(0);
        while (others.indexOf(nm) >= 0 && lvl < 4) nm = mk(++lvl);
        d(info).name = nm;
        return null;
      }]
    ];
    H.forEach(function (h) { registerValidator('C_BPartner_Location', 'BEFORE_SAVE', h[0], h[1]); });
    return H.length;
  }

  var API = {
    TIMINGS: TIMINGS, REGISTRY: REGISTRY, registerValidator: registerValidator, unregisterValidator: unregisterValidator, registeredCount: registeredCount,
    setScriptStage: setScriptStage, TOPIC_OF: TOPIC_OF, topicOf: topicOf, timingOf: timingOf, isObserveTopic: isObserveTopic, subscribe: subscribe, unsubscribe: unsubscribe, unsubscribeOwner: unsubscribeOwner,
    subscriptions: subscriptions, hasSubscribers: hasSubscribers, hasObservers: hasObservers, dispatch: dispatch, queueObserve: queueObserve, deliverObserved: deliverObserved, deliverCommitted: deliverCommitted, TRX_AFTER_COMMIT: TRX_AFTER_COMMIT,
    readValidators: readValidators, installDefaultHooks: installDefaultHooks,
    installMOrderSaveHooks: installMOrderSaveHooks, fireHooks: fireHooks, hooksFor: hooksFor,
    installMInOutSaveHooks: installMInOutSaveHooks, installMInvoiceSaveHooks: installMInvoiceSaveHooks,
    installMPaymentSaveHooks: installMPaymentSaveHooks, installMMovementSaveHooks: installMMovementSaveHooks,
    installMJournalSaveHooks: installMJournalSaveHooks, installMJournalBatchSaveHooks: installMJournalBatchSaveHooks,
    installMAllocationHdrSaveHooks: installMAllocationHdrSaveHooks, installMCashSaveHooks: installMCashSaveHooks,
    installMBankStatementSaveHooks: installMBankStatementSaveHooks, installMRMASaveHooks: installMRMASaveHooks,
    installMRequisitionSaveHooks: installMRequisitionSaveHooks, installMBPartnerLocationSaveHooks: installMBPartnerLocationSaveHooks
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;   // node witness
  if (typeof window !== 'undefined') window.AdModelVal = API;                   // browser
  else if (global) global.AdModelVal = API;
  // a node host gets stage 3 without wiring it: ad_rule.js attaches itself to THIS instance (the browser page loads ad_rule.js after this file, which attaches to window.AdModelVal)
  if (typeof module !== 'undefined' && module.exports && typeof require === 'function') { try { require('./ad_rule.js').attach(API); } catch (e) { if (!e || e.code !== 'MODULE_NOT_FOUND') console.log('§RULE_ATTACH_ERR ' + (e && e.message)); } }
})(typeof globalThis !== 'undefined' ? globalThis : this);
