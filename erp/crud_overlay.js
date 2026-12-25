// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// crud_overlay.js — CRUD "ring of fire" overlay (prompts/CRUD_OVERLAY.md — E2 dry-run).
// A SECOND peer overlay on the same keyed-hook mechanism as help_overlay.js (UI_OVERLAY_GOVERNANCE.md):
// it attaches to glassbowl's bubbles BY KEY, reads the keyed crud_ops.json store, renders the Edit-mode
// ring (＋ New · 👁 View · ✎ Edit · – Delete) and the kind-dispatched form, ENFORCES each element's own
// rules (type/readonly/required/default + validation — the AD_Column/AD_Val_Rule model) BEFORE apply,
// and never edits the renderer. E2 is DRY-RUN: it logs the op it WOULD apply; E3 swaps applyOp() for the
// signed kernel (commitOp/sealChain/verifyChain). Reuses page globals: N/idx/project/px/py/k/radius +
// withBundle/curChain/fname (best-effort, all typeof-guarded).
function idSet(v) { return (Number(v) || 0) !== 0; }   // legacy `get<Col>_ID() > 0` for the twin's id law: a row made through the op log has a NEGATIVE synthetic pk (crud_core listTip -opId), so "an id is set" = non-zero (same rule as ModelLayer.idSet; MIGRATE_INSTALL_TENANT §IDLAW-SPEC)
(function (global) {
  'use strict';

  // ════════════════════════════════════════════════════════════════════════
  // PURE CORE — physically split out to crud_core.js (bim-compiler
  // prompts/SCRIPT_LENGTH_REFACTOR_SEAMS.md §S60 item 1; precedent: viewer/gantt_model.js PR #1446).
  // Node: require it here and re-export, so require('../crud_overlay.js') keeps returning the SAME
  // CORE object for every existing caller. Browser: crud_core.js MUST be <script>-loaded before this
  // file (glassbowl.html + idempiere.html both do; erp/sw.js precaches it).
  // ════════════════════════════════════════════════════════════════════════
  var CORE = (typeof module !== 'undefined' && module.exports) ? require('./crud_core.js')
                                                               : global.CrudCore;

  // node (headless witness): export the core and stop — no DOM to attach.
  if (typeof module !== 'undefined' && module.exports) { module.exports = CORE; return; }
  if (typeof document === 'undefined') return;

  if (!CORE) { console.error('§CRUD crud_core.js not loaded before crud_overlay.js — overlay cannot mount'); return; }

  // ── §S60 aliases — the DOM half below predates the physical split and calls these bare; bind them
  // from CORE so every call site stays verbatim. (CORE.<name> call sites need nothing — same object.)
  var _getTableCols = CORE._getTableCols, isMeta = CORE.isMeta,
      _readBranch = CORE._readBranch, _commitMeta = CORE._commitMeta, sessionActor = CORE.sessionActor,
      verbEnabled = CORE.verbEnabled, defaultsFor = CORE.defaultsFor, validate = CORE.validate,
      buildOp = CORE.buildOp, buildDocActionGroup = CORE.buildDocActionGroup,
      listTip = CORE.listTip, readTip = CORE.readTip, tipValues = CORE.tipValues,
      normDateValue = CORE.normDateValue, splitStatusChange = CORE.splitStatusChange,
      changeLog = CORE.changeLog, recordInfo = CORE.recordInfo, fieldLineage = CORE.fieldLineage,
      draftPut = CORE.draftPut, draftGet = CORE.draftGet, draftClear = CORE.draftClear,
      draftDrift = CORE.draftDrift;

  // ── WO-36: the signed-ledger FUNNEL (sidecar hydrate, base+tip read, locked commit, verify, persist, ledger file) lives in ledger_core.js, DOM-free, ONE instance per page. This file
  // keeps what touches the DOM (toast, dots, events, forms) and passes the page's inputs + the commit fan-out in as arguments (bim-compiler prompts/MOBILE_PERF.md §WO-36).
  var LC = global.LedgerCore && global.LedgerCore.create({
    global: global, core: CORE,
    kernel: function () { return (typeof global.KernelOps !== 'undefined') ? global.KernelOps : null; },
    withBundle: function (cb) { return withBundle(cb); },
    hooks: { toast: function (m) { toast(m); }, bimStoreSync: function (rows) { _bimStoreSync(rows); }, relayPush: function (rows) { return _relayPush(rows); }, deliverCommitted: function (rows, db) { return _deliverCommitted(rows, db); } }
  });
  if (!LC) { console.error('§CRUD ledger_core.js not loaded before crud_overlay.js — overlay cannot mount'); return; }
  var withSidecar = LC.withSidecar, _withFreshSide = LC.withFreshSide, _sidePersist = LC.sidePersist, _serializeCommit = LC.serializeCommit, _resolveOpRefs = LC.resolveOpRefs,
      rebuildSide = LC.rebuildSide, _ledgerMark = LC.ledgerMark, _unsupported = LC.unsupported, OPS_STORE = LC.OPS_STORE,
      _sidecarTouches = LC.sidecarTouches, _tipShadowOn = LC.tipShadowOn, _tipShadowOff = LC.tipShadowOff, _tipTablesFor = LC.tipTablesFor, _sideTables = LC.sideTables, _modelQuery = LC.modelQuery, withTipQuery = LC.withTipQuery,
      attachLedger = LC.attachLedger, detachLedger = LC.detachLedger, ledgerInfo = LC.ledgerInfo, ledgerSetRoster = LC.ledgerSetRoster, ledgerPin = LC.ledgerPin, ledgerUnpin = LC.ledgerUnpin, ledgerRoster = LC.ledgerRoster, _fp = LC.ledgerFp;
  function kernel() { return LC.kernel(); }

  // ════════════════════════════════════════════════════════════════════════
  // DOM OVERLAY — Edit-mode toggle + animated semicircle ring + form (browser).
  // ════════════════════════════════════════════════════════════════════════
  injectCss();
  var STORE = null, on = false, raf = 0, hots = [], ring = null, ringKey = null, form = null;
  // INLINE CRUD (P2 — prompts/CRUD_INPLACE_EDIT_SESSION.md). fhost = the element that currently HOLDS the open
  // form's field rows. The shared helpers (fieldInput/populateRefs/applyAdLogic/gatherVals/saveForm/restoreDraft)
  // all query fhost, so the SAME engine serves two mounts: the modal #crudForm (Glass/Gravity ring) and the
  // iDempiere form view rendered INLINE (no modal, no ✎ Edit). _inlineHost!=null ⇒ the open form is the inline one.
  var fhost = null, _inlineHost = null, _inlineBaseline = null, _inlineOpts = null, _inlinePendingNew = false;
  // Item 1 (PRIVATE DRAFT RESTORE, W-DRAFT-RESTORE-LIVE) — the OPEN form's context, so closeForm/beforeunload can
  // buffer the unsaved typing for (table,id) WITHOUT committing an official op. Cleared by closeForm. _draftSeq is
  // a monotonic ts (no Date.now — the draft buffer is not the op-log but we keep determinism anyway).
  var _formCtx = null, _draftSeq = 0;
  function _draftStore() { return _durStore(); }
  // ── §52.1a (d) DURABLE MIRROR (bim-compiler prompts/TEAMWORK_FRAMEWORK.md §52.1a — Witness: W-RESUME-AS-IT-WAS R1a).
  //   MEASURED: Chromium had NOT written localStorage to disk 1 s after typing — a SIGKILL then lost the draft (run of
  //   2026-11-02); an IndexedDB commit survives a 200 ms kill (W-POWER-CUT E1, 3/3). So the draft (erpdraft:*) and the
  //   resume (erpresume:*) keys are written THROUGH to an IndexedDB mirror; localStorage stays the synchronous read path
  //   Item 1 already uses. On boot the mirror is copied back over localStorage (the mirror is the newer copy after a
  //   crash), except an erpresume entry whose tab closed CLEANLY (its localStorage tombstone erpresume-closed:<tab>,
  //   written on pagehide, is flushed by a normal quit even when the last IndexedDB delete is not).
  var _DUR = { db: null, q: [], ready: null, done: false };
  function _durMirrored(k) { return typeof k === 'string' && (k.indexOf('erpdraft:') === 0 || k.indexOf('erpresume:') === 0); }
  function _durTx(fn) { if (_DUR.db) { try { var tx = _DUR.db.transaction('kv', 'readwrite'); fn(tx.objectStore('kv')); } catch (e) {} } else _DUR.q.push(fn); }
  var _durLS = null;
  function _durStore() {
    if (_durLS) return _durLS;
    var ls = null; try { ls = (typeof localStorage !== 'undefined') ? localStorage : null; } catch (e) {}
    if (!ls) return null;
    _durLS = {
      getItem: function (k) { return ls.getItem(k); },
      setItem: function (k, v) { ls.setItem(k, v); if (_durMirrored(k)) _durTx(function (os) { os.put(String(v), k); }); },
      removeItem: function (k) { ls.removeItem(k); if (_durMirrored(k)) _durTx(function (os) { os['delete'](k); }); },
      key: function (i) { return ls.key(i); },
      get length() { return ls.length; },
      raw: ls
    };
    return _durLS;
  }
  function _durInit() {
    if (_DUR.ready) return _DUR.ready;
    _DUR.ready = new Promise(function (resolve) {
      var t0 = (typeof performance !== 'undefined' ? performance.now() : 0), ls = _durStore() && _durStore().raw;
      var finish = function (n, restored, closed) {
        _DUR.done = true; var q = _DUR.q; _DUR.q = []; q.forEach(function (fn) { _durTx(fn); });
        console.log('§DURABLE-KV hydrate mirror=' + n + ' restored=' + restored + ' skippedClosed=' + closed + ' ms=' + Math.round((typeof performance !== 'undefined' ? performance.now() : 0) - t0) + (_DUR.db ? '' : ' (no IndexedDB — localStorage only)'));
        resolve();
      };
      if (!ls || typeof indexedDB === 'undefined') { finish(0, 0, 0); return; }
      var rq; try { rq = indexedDB.open('erp_durable_kv', 1); } catch (e) { finish(0, 0, 0); return; }
      rq.onupgradeneeded = function () { try { rq.result.createObjectStore('kv'); } catch (e) {} };
      rq.onerror = function () { finish(0, 0, 0); };
      rq.onsuccess = function () {
        _DUR.db = rq.result;
        var n = 0, restored = 0, closed = 0, tx = _DUR.db.transaction('kv', 'readwrite'), os = tx.objectStore('kv');
        var cur = os.openCursor();
        cur.onsuccess = function () {
          var c = cur.result; if (!c) return;
          var k = String(c.key), v = c.value; n++;
          if (k.indexOf('erpresume:') === 0 && ls.getItem('erpresume-closed:' + k.slice(10))) { c['delete'](); ls.removeItem('erpresume-closed:' + k.slice(10)); ls.removeItem(k); closed++; }
          else if (ls.getItem(k) !== v) { try { ls.setItem(k, v); restored++; } catch (e) {} }
          c['continue']();
        };
        tx.oncomplete = function () {   // tombstones mean something only to this hydrate
          try { for (var i = ls.length - 1; i >= 0; i--) { var tk = ls.key(i); if (tk && tk.indexOf('erpresume-closed:') === 0) ls.removeItem(tk); } } catch (e) {}
          finish(n, restored, closed);
        };
        tx.onerror = function () { finish(n, restored, closed); };
      };
    });
    return _DUR.ready;
  }
  if (typeof window !== 'undefined') _durInit();
  var ICONS = [
    { verb: 'create', glyph: '＋', cls: 'new',  title: 'New' },
    { verb: 'view',   glyph: '👁', cls: 'view', title: 'View data' },
    { verb: 'update', glyph: '✎',  cls: 'edit', title: 'Edit' },
    { verb: 'delete', glyph: '–',  cls: 'del',  title: 'Delete' },
    { verb: 'process', glyph: '▶', cls: 'proc', title: 'Process (DocAction)' },
    { verb: 'report',  glyph: '▤', cls: 'rpt',  title: 'Report (receipt)' }   // read face — always on (CRUD_P_R_REPORT.md R1)
  ];
  var RING_R = 50, FAB = 30, ARC0 = -68, ARC1 = 68;   // semicircle fan on the bubble's right

  // Edit-mode pill (peer to NeedHelp?, sits to its left). OFF by default — CRUD mutates.
  var wrap = document.createElement('label'); wrap.id = 'crudModeWrap';
  wrap.innerHTML = '<input type="checkbox" id="crudModeCk"><span>✎ Edit mode</span>';
  document.body.appendChild(wrap);
  ring = document.createElement('div'); ring.id = 'crudRing'; document.body.appendChild(ring);
  // STICKY ring (R, 2026-06-01): once revealed, the ring of fire STAYS — the small fabs must not vanish
  // while the user reaches for them (and the Guide's pulse-reveal must persist too). It is dismissed ONLY by
  // an EXPLICIT act: picking a verb (onVerb→closeRing), opening another bubble's ring (openRing replaces),
  // or a pointerdown OUTSIDE the ring + hotzones. No hover-leave auto-close.
  document.addEventListener('pointerdown', function (ev) {
    if (!ring.classList.contains('open')) return;
    if (ev.target && ev.target.closest && (ev.target.closest('#crudRing') || ev.target.closest('.crud-hot'))) return;
    closeRing();
  });
  form = document.createElement('div'); form.id = 'crudForm'; document.body.appendChild(form); fhost = form;
  // #docStatusBar — the statusbar element-kind TARGET the Help guide highlights ("note the status").
  // Reflects the lit / last-processed document's docstatus; hidden until a Process runs (CRUD_OVERLAY.md §Process).
  var statusBar = document.createElement('div'); statusBar.id = 'docStatusBar';
  statusBar.innerHTML = '<span class=dsbk>—</span><span class=dsbv>no document processed</span>';
  document.body.appendChild(statusBar);
  var ck = document.getElementById('crudModeCk');

  // setDocStatus — paint the bar from a DocAction outcome (DR/IP/CO/CL). IP shows amber (unsatisfied condition).
  function setDocStatus(key, status, outcome, unmet) {
    var label = (STORE && STORE.__meta && STORE.__meta.docStatus && STORE.__meta.docStatus[status]) || status;
    statusBar.className = 'show s-' + status + (outcome === 'in-progress' ? ' ip' : '');
    var note = (outcome === 'in-progress' && unmet && unmet.length) ? ' — needs: ' + unmet.join(', ') : '';
    statusBar.innerHTML = '<span class=dsbk>' + esc(fname(key)) + '</span><span class=dsbv>' + esc(status + ' · ' + label + note) + '</span>';
  }
  ck.addEventListener('change', function () { if (ck.checked) enable(); else disable(); });
  // Item 1 + Leg 4 (W-DIRTY-GATE) — leaving the PAGE with real unsaved content: iDempiere prompts on exit, so we
  //   trigger the browser's native "leave site?" prompt (preventDefault + returnValue) AND still buffer the typing
  //   as a private restore-point (the two coexist — the gate is the publish-honesty, the buffer is the safety net).
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', function (ev) {
    try {
      if (_inlineContentDirty()) { ev.preventDefault(); ev.returnValue = ''; }
      _bufferDraft();
      _parked.map(function (p) { return p.host; }).forEach(function (h) { if (_useHost(h)) { if (_inlineContentDirty()) { ev.preventDefault(); ev.returnValue = ''; } _bufferDraft(); } });   // the other editor on the page
    } catch (e) {}
  });

  function today() { try { return CORE.localDay(Date.now()); } catch (e) { return ''; } }   // §LOCAL-TIME: legacy #Date = the local day
  // S2B — FOLDED holds host-registered AD-folded specs (one per non-curated table). entryFor prefers the CURATED
  //   crud_ops entry (it carries docPolicy fan-out / ownerGate / docAction); else falls back to the folded spec so
  //   ANY window is editable per its own dictionary. Lower-cased key, mirrors crud_ops keys.
  var FOLDED = {};
  function registerFolded(key, entry) { if (key && entry) FOLDED[String(key).toLowerCase()] = entry; }
  // §P1 (ERP_IDEMPIERE_UX_PARITY.md §IMPL P1.2 — Witness: W-PARITY-FIELDSET). PRECEDENCE INVERTED 2026-09-02:
  //   curated ∧ folded → CORE.mergeCuratedWithFold — the AD fold is the FIELD SET, the curated entry keeps only
  //   what the AD cannot express (verbs · docAction · ownerGated · cas · docPolicy) plus the PIN ORDER of its own
  //   columns (so the O2C field positions never move under the user). Re-merged whenever the host re-registers
  //   the fold (per verb — create/update shape the readonly set differently). curated-only (glassbowl.html, which
  //   registers no fold) and folded-only (any non-curated window) are unchanged.
  var _mergedCache = {};
  function _hasLogic(f) { return [f.displaylogic, f.readonlylogic, f.mandatorylogic].some(function (s) { return s != null && String(s).trim() !== ''; }); }
  function entryFor(key) {
    var lk = String(key == null ? '' : key).toLowerCase();
    var cur = (STORE && !isMeta(key) && STORE[key]) ? STORE[key] : null;
    var f = FOLDED[lk] || null;
    if (cur && f) {
      var c = _mergedCache[lk];
      if (!c || c.fold !== f || c.curated !== cur) {
        var m = CORE.mergeCuratedWithFold(cur, f); m.key = key;
        console.log('§PARITY-FIELDSET key=' + key + ' curated=' + m.curatedFields + ' ad=' + m.adFields + ' merged=' + m.fields.length +
                    ' pinned=' + m.pinned + ' appended=' + m.appended + ' withLogic=' + m.fields.filter(_hasLogic).length + ' source=AD-fold+curated-pins');
        c = _mergedCache[lk] = { fold: f, curated: cur, entry: m };
      }
      return c.entry;
    }
    if (cur) { cur.key = key; return cur; }
    if (f) { f.key = lk; return f; }
    return null;
  }
  function hasEntry(key) { return !!(STORE && !isMeta(key) && STORE[key]) || !!FOLDED[String(key).toLowerCase()]; }

  // _ensureStore — load the keyed crud_ops.json store once (idempotent). Shared by Edit-mode enable AND the
  // host DocAction lane (hostProcess), which fires WITHOUT enabling Edit mode and still needs the store's
  // entry config + __meta.docPolicy. cb runs once STORE is available (or on load-error, with STORE still null).
  function _ensureStore(cb) {
    if (STORE) { cb(); return; }
    fetch('crud_ops.json').then(function (r) { return r.json(); }).then(function (j) { STORE = j; cb(); })
      .catch(function (e) { console.warn('§CRUD store load-error', e && e.message); cb(); });
  }

  // ── enable/disable ────────────────────────────────────────────────────────
  function enable() {
    on = true;
    _ensureStore(function () {
      buildHots();
      if (!raf) raf = requestAnimationFrame(loop);
      console.log('§CRUD mode=on rings=' + hots.length);
    });
  }
  function disable() { on = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } clearHots(); closeRing(); closeForm(); statusBar.className = ''; console.log('§CRUD mode=off'); }

  // ── hover hotzones (one per qualifying, on-screen bubble) ──────────────────
  function buildHots() {
    clearHots();
    CORE.entriesOf(STORE).forEach(function (e) {
      if (typeof idx === 'undefined' || idx[e.key] == null) return;     // entry points at an absent bubble — skip (drift caught by witness)
      var h = document.createElement('div'); h.className = 'crud-hot'; h.setAttribute('data-key', e.key);
      h.addEventListener('pointerenter', function () { openRing(e.key); });   // reveal on hover…
      h.addEventListener('click', function () { openRing(e.key); });          // …or tap (mobile). Ring is STICKY — no leave-close.
      document.body.appendChild(h); hots.push({ el: h, key: e.key });
    });
  }
  function clearHots() { hots.forEach(function (h) { if (h.el.parentNode) h.el.parentNode.removeChild(h.el); }); hots = []; }

  // bubbleXY — where the ring/hotzone anchors for `key`. Glassbowl: the projected bubble center.
  // HOST-ANCHORED (SO_FULL_CRUD_GAP.md T3 / GAP 3): on a surface with no bubble model (e.g. the iDempiere
  // renderer — no N/idx/project), the host supplies the anchor via global.__crudHostAnchor(key) → {x,y,r}
  // (e.g. the focused record's row/edit-button rect). ONE overlay, two anchors — no fork. Returns null when
  // neither is available (ring/hot self-hides).
  function bubbleXY(key) {
    if (typeof idx !== 'undefined' && idx[key] != null && typeof N !== 'undefined') {
      var n = N[idx[key]]; if (n) { project(n);
        var r = (typeof radius === 'function' ? radius(n) : 14);
        return { x: px + n.sx * k, y: py + n.sy * k, r: Math.max(13, r * k) }; }
    }
    if (typeof global.__crudHostAnchor === 'function') {
      try { var a = global.__crudHostAnchor(key); if (a && a.x != null && a.y != null) return { x: a.x, y: a.y, r: a.r || 16 }; } catch (e) {}
    }
    return null;
  }
  function positionHots() {
    hots.forEach(function (h) {
      var p = bubbleXY(h.key);
      if (!p) { h.el.style.display = 'none'; return; }
      var d = Math.max(26, Math.min(120, p.r * 2));
      h.el.style.display = 'block'; h.el.style.width = d + 'px'; h.el.style.height = d + 'px';
      h.el.style.left = p.x + 'px'; h.el.style.top = p.y + 'px';
    });
  }

  // ── the animated ring of fire ──────────────────────────────────────────────
  function openRing(key) {
    var e = entryFor(key); if (!e) return;
    if (ringKey === key && ring.classList.contains('open')) return;
    ringKey = key; ring.innerHTML = '';
    var enabledVerbs = (e.verbs || []);
    ICONS.forEach(function (ic, i) {
      var enabled = (ic.verb === 'view' || ic.verb === 'report') || CORE.verbEnabled(e, ic.verb);  // read verbs are free
      var fab = document.createElement('button');
      fab.className = 'crud-fab ' + ic.cls + (enabled ? '' : ' dis');
      fab.textContent = ic.glyph;
      fab.title = enabled ? (ic.title + ' ' + fname(key)) : (ic.title + ' — not permitted on this document');
      fab.disabled = !enabled;
      var th = (ARC0 + i * (ARC1 - ARC0) / (ICONS.length - 1)) * Math.PI / 180;
      fab.setAttribute('data-x', Math.round(Math.cos(th) * RING_R));
      fab.setAttribute('data-y', Math.round(Math.sin(th) * RING_R));
      fab.style.transitionDelay = (i * 45) + 'ms';
      if (enabled) fab.addEventListener('click', function (ev) { ev.stopPropagation(); onVerb(ic.verb, key); });
      ring.appendChild(fab);
    });
    ring.classList.add('open');
    positionRing(); requestAnimationFrame(fanOut);
    console.log('§CRUD ring key=' + key + ' verbs=[' + enabledVerbs.join(',') + '] view=on');
  }
  function fanOut() {
    Array.prototype.forEach.call(ring.children, function (fab) {
      fab.style.transform = 'translate(-50%,-50%) translate(' + fab.getAttribute('data-x') + 'px,' + fab.getAttribute('data-y') + 'px) scale(1)';
      fab.style.opacity = fab.classList.contains('dis') ? '.4' : '1';
    });
  }
  function positionRing() {
    if (!ringKey) return; var p = bubbleXY(ringKey);
    if (!p) { closeRing(); return; }
    ring.style.left = (p.x + p.r * 0.55) + 'px'; ring.style.top = p.y + 'px';
  }
  function closeRing() { if (!ring.classList.contains('open')) { ringKey = null; return; } ring.classList.remove('open'); ringKey = null; ring.innerHTML = ''; }

  // ── key-addressed intent bus (governance: neither overlay imports the other) ──
  // Announce every verb gesture BY KEY so the Help guide can detect an off-path veer (§veer).
  function emitAction(verb, key) {
    try { global.dispatchEvent(new CustomEvent('overlay:action', { detail: { verb: verb, key: key } })); } catch (e) {}
  }

  // ── verb dispatch (kind-aware) ──────────────────────────────────────────────
  function onVerb(verb, key) {
    closeRing();
    emitAction(verb, key);
    var e = entryFor(key); if (!e) return;
    if (verb === 'view') { if (window.openDossier) window.openDossier(key); console.log('§CRUD view key=' + key + ' drove=[openDossier]'); return; }
    if (verb === 'report') {                               // read face — hand off to report_overlay via the bus (no import; CRUD_P_R_REPORT.md R1)
      try { global.dispatchEvent(new CustomEvent('overlay:report', { detail: { key: key } })); } catch (er) {}
      console.log('§CRUD report key=' + key + ' drove=[overlay:report]'); return;
    }
    if (verb === 'delete') { openDeleteConfirm(e); return; }
    if (verb === 'process') { doProcess(e); return; }
    openForm(verb, e);                     // create | update
  }

  // doProcess — DocAction (Process): runs the document state machine, NOT a row write. Reads the
  // lit/first row's values, READS-THE-TIP for the current docstatus (`from`, from the signed sidecar log,
  // else the descriptor default), derives the outcome (CO success | IP unsatisfied) via CORE, then commits
  // it as a REAL signed op (GP3). glassbowl_data.db is never mutated — the op-log is the only truth.
  function doProcess(e) {
    getRecord(e.key, function (rec) {
      var vals = assignVals(e, rec), id = recId(e.key, rec);
      withSidecar(function (db) {
        var from = (db ? CORE.readTip(db, e.key, id, _readBranch()) : null) || (e.docAction && e.docAction.from) || 'DR';
        applyOp(CORE.buildOp('process', e, vals, rec, { id: id, from: from }), e);
      });
    });
  }

  // ── hostProcess (S1/J5 — ERP_CRITIC_UX_LANE) — the host-callable parameterized doProcess. iDempiere's OWN
  // DocAction surfaces (form Process ▶ pill, DocAction bar, grid gear-batch) call this to EXECUTE + SIGN a
  // chosen action on the SHARED signed lane: applyOp → commitProcess → completeFanout → signed commitGroup →
  // persist. NO ring STORE entry is required and the ring NEVER opens — the op is built from explicit params.
  // The host FSM (AdDocFsm via _fsmCtx) decides WHICH action is legal + its transition; this lane signs EXACTLY
  // that one (no split-brain — `to`/`outcome` come from the caller). ownerGated/oracle reuse the SAME crud_ops
  // entry the ring path uses (entryFor), so behaviour is identical to the proven W-SO-COMPLETE-UI ring path.
  // opts = { from, to, outcome, doctypeId, ownerGated, oracle }. Returns the DOC_ACTION op (already fired).
  function hostProcess(table, id, action, opts) {
    opts = opts || {};
    // ensure the crud_ops store is loaded BEFORE building/committing: it carries the entry (ownerGated/oracle)
    // AND __meta.docPolicy (the fan-out decision table). It is otherwise loaded lazily only on Edit-mode enable —
    // the ring path toggled ✎ first; iDempiere's pill/bar/batch do NOT, so without this the fan-out would always
    // gate "no DOCPOLICY" and the owner-gate would be skipped. Idempotent; cached after the first call.
    _ensureStore(function () {
      var key = String(table || '').toLowerCase();
      var e = entryFor(key);
      var from = opts.from || 'DR';
      var to = opts.to != null ? opts.to : from;
      var outcome = opts.outcome || 'success';
      // ownerGated defaults FALSE for a host DocAction: iDempiere governs Complete/Void/Close by ROLE access +
      // FSM legality + period — NOT by "only the document's creator" (the createdby owner-gate is the glassbowl
      // field-edit lane's single-writer rule, and it would here read the lit/first row, not op.id). The signed
      // commit + chain verification still apply (integrity intact). A caller may opt INTO owner-gating via opts.
      var op = { key: key, table: key, verb: 'process', op_type: 'DOC_ACTION',
                 ownerGated: !!opts.ownerGated,
                 op_uuid: null, id: id == null ? null : id,
                 action: action, from: from, to: to, outcome: outcome, unmet: [],
                 oracle: opts.oracle || (e && e.docAction && e.docAction.oracle) || null };
      if (action === 'RC' || action === 'RA') op.reversal = true;
      if (typeof opts.settled === 'function') Object.defineProperty(op, 'settled', { value: opts.settled, enumerable: false, writable: true, configurable: true });   // bim-compiler prompts/CLI_ERP_IVR.md §38 K2: the engine's verdict goes back to the caller
      console.log('§CRUD-HOSTPROCESS table=' + key + ' id=' + op.id + ' action=' + action + ' from=' + from + ' to=' + to + ' outcome=' + outcome + ' ownerGated=' + op.ownerGated);
      applyOp(op);
    });
  }

  // ── hostCreate (S2/J4 — ERP_CRITIC_UX_LANE) — the host-callable New. iDempiere's OWN New pill calls this to
  // open the SAME create form the ring's ＋ verb opens (openForm('create', …)) WITHOUT fanning the visual ring
  // (doctrine §0: the ring is Glass/Gravity-only; iDempiere keeps its own surface). _ensureStore first so the
  // crud_ops entry (fields + validation) is present even though Edit-mode was never toggled — same reason
  // hostProcess pre-loads it. Save = the form's #cfSave → saveForm → ONE signed CRUD_CREATE (commitCrud), the
  // proven write lane. Returns nothing; the form drives the rest.
  function hostCreate(table) {
    _ensureStore(function () {
      var key = String(table || '').toLowerCase();
      var e = entryFor(key);
      if (!e) { console.log('§CRUD-HOSTCREATE table=' + key + ' skipped (not in crud_ops)'); return; }
      if (!CORE.verbEnabled(e, 'create')) { console.log('§CRUD-HOSTCREATE table=' + key + ' skipped (create not permitted)'); return; }
      console.log('§CRUD-HOSTCREATE table=' + key + ' open=create-form (ring not fanned)');
      openForm('create', e);
    });
  }
  // ── hostUpdate / hostDelete (S2/J4 full-CRUD) — the host-callable Edit + Delete, the change-twin of hostCreate.
  // iDempiere's OWN Edit/Delete pills call these to open the edit form / delete-confirm DIRECTLY on a SPECIFIC
  // record id (the open record), WITHOUT fanning the visual ring (doctrine §0). Same proven write lane:
  // openForm('update') → #cfSave → saveForm → signed CRUD_UPDATE; openDeleteConfirm → signed CRUD_DELETE. The
  // _overlayListTip fold then overlays the edit / tombstones the row in the grid (survives reload). Change is the
  // most basic AD usage — re-pointed off the ring so it works on iDempiere's surface, not just the Glass ring.
  function hostUpdate(table, id) {
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e) { console.log('§CRUD-HOSTUPDATE table=' + key + ' skipped (not in crud_ops)'); return; }
      if (!CORE.verbEnabled(e, 'update')) { console.log('§CRUD-HOSTUPDATE table=' + key + ' skipped (update not permitted)'); return; }
      console.log('§CRUD-HOSTUPDATE table=' + key + ' id=' + (id == null ? 'null' : id) + ' open=edit-form (ring not fanned)');
      openForm('update', e, id == null ? null : id);
    });
  }
  // deleteNow - the toolbar's Delete after legacy's Dialog.ask "DeleteRecord?" (AbstractADWindowContent.onDeleteCallback): commits, then cb({ok,error}). §DEL
  function deleteNow(table, id, cb) {
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e || !CORE.verbEnabled(e, 'delete')) { console.log('§CRUD-DELETE table=' + key + ' skipped (delete not permitted)'); if (cb) cb({ ok: false, error: 'You cannot delete records of this file for audit reasons' }); return; }
      getRecord(key, function (rec) { var op = CORE.buildOp('delete', e, {}, rec || {}, { id: id }); op._onDone = cb; applyOp(op, e); }, id);
    });
  }
  function hostDelete(table, id) {
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e) { console.log('§CRUD-HOSTDELETE table=' + key + ' skipped (not in crud_ops)'); return; }
      if (!CORE.verbEnabled(e, 'delete')) { console.log('§CRUD-HOSTDELETE table=' + key + ' skipped (delete not permitted)'); return; }
      console.log('§CRUD-HOSTDELETE table=' + key + ' id=' + (id == null ? 'null' : id) + ' open=delete-confirm (ring not fanned)');
      openDeleteConfirm(e, id == null ? null : id);
    });
  }

  // ══ CALLOUT ENGINE BRIDGE (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP — Witness: W-CP-CALLOUT-LIVE) ═══════════
  // The open form is a VIEW of ONE AdCallout.GridTab (erp/ad_callout.js, a port of GridTab/GridTable/GridField + the ZK
  // ADTabpanel.dataStatusChanged cascade). A user field change → tab.setValue → processFieldChange → the AD_Column.Callout
  // classes (erp/callouts/*.js, verbatim ports); every value a callout sets comes back through onSet into the form. A
  // column the callout sets that has no form field rides the save as an EXTRA column (GridTable saves the whole row).
  // A New runs GridTab.dataNew's callout fan (M/GridTab.java:1179-1181). Generic over the dictionary: no table or column
  // is named here. Supersedes the 14 hand-written host handlers + 9 bundle accessors this block used to carry.
  var _co = null, _coUdfDb = null;
  // bind the AD runtime to this db AND register the stored-function UDFs on it (once per db). Shared by the callout path and every model transaction (withModelTrx), so an
  // @SQL default, an info window or a process port can call bomQtyOnHand()/invoiceOpen()/... exactly as the legacy DB lets any SQL call its PL/pgSQL functions.
  function _coBindUdf(db) {
    var A = global.AdCallout; if (!A || !A.bind) return;
    A.bind(_modelQuery(db));   // no clock of its own: RUNTIME.now is the local wall clock (§5.33 CAPEX_DASHBOARD.md: a Date.now() here undid it, SQL SYSDATE was the UTC day)
    // sql.js db.export() (every persist: tenant birth, op-group sealing) closes and reopens the connection and DROPS every create_function registration while the JS handle stays the same, so "already bound to this handle" is not
    //   proof: re-register whenever the handle carries none (found: bomPriceStd missing after a tenant was born -> MProductPricing 'no such function' -> every line save ProductNotOnPriceList; W-LOOKUP-IDLAW)
    var _udfLost = !db.functions || Object.keys(db.functions).length === 0;
    if ((_coUdfDb !== db || _udfLost) && A.RUNTIME.registerSqlFunctions) { _coUdfDb = db; try { A.RUNTIME.registerSqlFunctions(function (n, f) { db.create_function(n, f); }); } catch (eu) { console.log('§CALLOUT-UDF failed ' + (eu && eu.message)); } }
  }
  function _coDb(fn) {
    var A = global.AdCallout;
    if (!A || !A.bind || typeof withBundle !== 'function') return;
    withBundle(function (db) {
      if (!db) return;
      var sh = LC.SIDE ? _tipShadowOn(db, _sideTables(LC.SIDE)) : [];
      try {
        _coBindUdf(db);
        fn(A);
      } catch (e) { console.log('§CALLOUT-ERR ' + ((e && e.message) || e)); }
      finally { _tipShadowOff(db, sh); }
    });
  }
  // the session's login context (Env.getCtx(): Login.loadPreferences port) - ad_callout sessionContext keeps ONE per holder and rebuilds it only when the session identity changes (HS1, TEAMWORK_FRAMEWORK §45.7)
  var _coSession = {}, _modelSession = {};
  function _coLoginCtx(A) {
    var app = global.APP || {}, d = new Date(), day = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), wh = null;
    try { var w = A.RUNTIME.DB.query('SELECT m_warehouse_id AS w FROM ad_orginfo WHERE ad_org_id=?', [Number(app.orgId) || 0])[0]; wh = w && w.w != null ? Number(w.w) : null; } catch (e) {}
    return A.sessionContext({ client: Number(app.clientId) || 0, org: Number(app.orgId) || 0, role: Number(app.roleId) || 0, user: Number(app.actor) || 0, wh: wh, date: day, session: _coSession });
  }
  function _coEl(col) { return fhost ? (fhost.querySelector('[data-col="' + col + '"]') || fhost.querySelector('[data-col="' + String(col).toLowerCase() + '"]')) : null; }
  function _coOnSet(col, v) {
    if (!_co) return;
    var el = _coEl(col);
    if (!el) { _co.extra[col] = v; return; }
    var sv = v == null ? '' : String(v);
    // a value the current list lacks gets its option (the editor's getDirect re-append); _coLookupReset then refreshes the list and
    //   clears it only if the REFRESHED list still excludes it — guarding here instead blanked valid dependent values (Bill_Location_ID)
    if (el.tagName === 'SELECT' && sv !== '' && !Array.prototype.some.call(el.options, function (o) { return o.value === sv; })) {
      var o = document.createElement('option'); o.value = sv; o.textContent = _fkText(_co.e, col, sv); el.appendChild(o);
    }
    _setVal(el, sv);
    _co.set.push(col);
  }
  function _coOnError(msg, col) {
    var s = fhost && (fhost.querySelector('.cfe[data-col="' + col + '"]') || fhost.querySelector('.cfe'));
    if (s) s.textContent = msg;
    try { toast(msg); } catch (e) {}
    console.log('§CALLOUT-MSG col=' + col + ' msg="' + msg + '"');
  }
  // _coOpen — bind the open form to a GridTab. cc (host opts.calloutCtx()) = {AD_Tab_ID, tabNo, isSOTrx, parents:[{AD_Tab_ID, tabNo, row}]}
  function _coOpen(verb, e, vals, orig, opts) {
    _coOpen0(verb, e, vals, orig, opts);
    if (_co) _co.form = _formCtx;
    if (_co && verb === 'create') { _coLookupReset(e, _coLookupCols(e, null)); applyAdLogic(e); }   // ZK editors get the New row's values the same way, then the logic reads them (ADTabpanel.dynamicDisplay after dataNew)
  }
  function _coOpen0(verb, e, vals, orig, opts) {
    _co = null;
    var cc = (opts && typeof opts.calloutCtx === 'function') ? opts.calloutCtx() : null;
    _coDb(function (A) {
      var login = _coLoginCtx(A), ctx = new A.Ctx(), W = 1, parent = null;
      login.keys().forEach(function (k) { ctx.setProperty(k, login.getProperty(k)); });
      var tabId = cc && cc.AD_Tab_ID;
      if (!tabId) { var t = A.RUNTIME.DB.query('SELECT t.AD_Tab_ID AS id FROM AD_Tab t JOIN AD_Table tb ON tb.AD_Table_ID=t.AD_Table_ID WHERE lower(tb.TableName)=? AND t.IsActive=? ORDER BY t.TabLevel, t.AD_Tab_ID', [String(e.key).toLowerCase(), 'Y'])[0]; tabId = t && t.id; }
      if (!tabId) { console.log('§CALLOUT-OPEN table=' + e.key + ' no AD_Tab — callouts off for this form'); return; }
      if (cc && cc.isSOTrx != null) A.Env.setContext(ctx, W, 'IsSOTrx', String(cc.isSOTrx));
      ((cc && cc.parents) || []).forEach(function (p) {
        var pt = A.openTab(p.AD_Tab_ID, { ctx: ctx, windowNo: W, tabNo: p.tabNo, parentTab: parent });
        if (pt) { pt.load(p.row || {}, false); pt.updateWindowContext = false; parent = pt; }
      });
      var tab = A.openTab(tabId, { ctx: ctx, windowNo: W, tabNo: cc ? cc.tabNo : 0, parentTab: parent, onSet: _coOnSet, onError: _coOnError });
      if (!tab) return;
      var row = {}, k;
      if (orig) for (k in orig) row[k] = orig[k];
      for (k in vals) row[k] = vals[k];
      if (verb === 'create' && cc && cc.current) { tab.load(cc.current, false); console.log('§GRIDTAB-NEW-FROM-CURRENT table=' + e.key + ' (window ctx carries the on-screen record, GridTable.dataNew :2134)'); }
      tab.load(row, verb === 'create');
      _co = { tab: tab, e: e, extra: {}, set: [], verb: verb, orig: orig };
      if (verb === 'create') {   // GridTable.dataNew :2129-2143 — every column the form left empty gets GridField.getDefault()
        var given = {}; Object.keys(row).forEach(function (c) { if (row[c] != null && String(row[c]) !== '') given[String(c).toLowerCase()] = 1; });
        var ds = tab.lastDefaults || {};                        // filled by tab.load(row, true) above
        Object.keys(ds).forEach(function (c) { _coOnSet(c, ds[c]); });
        _co.set = [];
        console.log('§GRIDTAB-DEFAULTS table=' + e.key + ' tab=' + tabId + ' given=' + Object.keys(given).length + ' defaulted=' + Object.keys(ds).length + ' ' + JSON.stringify(ds).slice(0, 400));
      }
      if (verb === 'create') { tab.dataNewCallouts(); console.log('§CALLOUT-NEW table=' + e.key + ' tab=' + tabId + ' fan fields=' + tab.getFieldCount() + ' set=[' + _co.set.join(',') + '] extra=' + JSON.stringify(_co.extra) + (tab.msgs.length ? ' msgs=' + JSON.stringify(tab.msgs) : '')); }
      else console.log('§CALLOUT-OPEN table=' + e.key + ' tab=' + tabId + ' fields=' + tab.getFieldCount() + ' verb=' + verb);
    });
  }
  function _coField(col) { var lc = String(col).toLowerCase(); return _co && (_co.e.fields || []).filter(function (f) { return String(f.col).toLowerCase() === lc; })[0]; }
  // _coLookupReset — WTableDirEditor.setValue (org.adempiere.ui.zk/WEB-INF/src/org/adempiere/webui/editor/WTableDirEditor.java,
  //   setValue: `if (!isSelected(value)) { lookup.refresh(); … still not in list → setValue(null); fireValueChange(cur→null) }`):
  //   a callout-set lookup value the REFRESHED (val-rule + access) list does not hold is cleared in the field AND in the row.
  //   DisplayType ID is exempt (`gridField.getDisplayType() != DisplayType.ID`); our fk fields are lookups, never ID.
  // every editable fk lookup on the form except the one the user just picked (its value came FROM the list)
  function _coLookupCols(e, except) { return (e.fields || []).filter(function (f) { return f.type === 'fk' && !f.readonly && String(f.col).toLowerCase() !== String(except || '').toLowerCase(); }).map(function (f) { return f.col; }); }
  function _coLookupReset(e, cols) {
    if (!_co || !cols.length) return;
    populateRefs(e, _co.orig, { valRuleOnly: true });          // lookup.refresh() with the context the cascade just set
    // a Search field (WSearchEditor) shows its value whatever the list holds (getDirect) — the refresh above must not blank it
    (e.fields || []).forEach(function (f) {
      var gf = _co.tab.getField(f.col); if (!gf || gf.getDisplayType() !== 30) return;
      var v = gf.getValue(), el = _coEl(f.col); if (v == null || !el || el.tagName !== 'SELECT') return;
      var sv = String(v); if (!Array.prototype.some.call(el.options, function (o) { return o.value === sv; })) { var o = document.createElement('option'); o.value = sv; o.textContent = _fkText(e, f.col, sv); el.appendChild(o); }
      _setVal(el, sv);
    });
    cols.forEach(function (col) {
      var f = _coField(col), v = _co.tab.getValue(col), gf = _co.tab.getField(col), dt = gf ? gf.getDisplayType() : null;
      if (!f || f.type !== 'fk' || f.readonly || !f.admitted || v == null || v === '') return;
      if (dt !== 17 && dt !== 18 && dt !== 19) return;          // WTableDirEditor = combo lookups (List/Table/TableDir); Search uses WSearchEditor
      if (Object.prototype.hasOwnProperty.call(f.admitted, String(v))) return;
      // a field hidden by display logic has no editor to clear its value: legacy stores what the callout set (C_Order_ID -> AD_OrgTrx_ID 0 on a Material Receipt, hidden without the Trx Org element; W-P2P-UI P2)
      var el = _coEl(col), row = fhost.querySelector('.cfrow[data-row="' + col + '"]'); if (row && row.style.display === 'none') { console.log('§CALLOUT-LOOKUP-KEPT table=' + e.key + ' col=' + col + ' value=' + v + ' (field hidden by display logic)'); return; }
      if (el) _setVal(el, '');
      _coDb(function () { _co.tab.setValue(col, null); });
      console.log('§CALLOUT-LOOKUP-RESET table=' + e.key + ' col=' + col + ' value=' + v + ' admitted=' + Object.keys(f.admitted).length + ' (WTableDirEditor.setValue: not in refreshed list → null)');
    });
  }
  // _coFieldChange — the user changed `col` in the form: GridTab.setValue (fires the callouts + the cascade)
  function _coFieldChange(e, col) {
    if (!_co || _co.e !== e || !col) return;
    var el = _coEl(col); if (!el) return;
    var v = _getVal(el);
    _coDb(function () {
      var tab = _co.tab; tab.trace = []; tab.msgs = []; _co.set = [];
      tab.setValue(col, v);
      console.log('§CALLOUT-CHANGE table=' + e.key + ' col=' + col + ' value=' + v + ' trace=[' + tab.trace.join(',') + '] set=[' + _co.set.join(',') + '] extra=' + JSON.stringify(_co.extra) + (tab.msgs.length ? ' msgs=' + JSON.stringify(tab.msgs) : ''));
    });
    _coLookupReset(e, _coLookupCols(e, col));
    if (_co.set.length && typeof applyAdLogic === 'function') try { applyAdLogic(e); } catch (er) {}
  }
  // the save takes the GridTab's whole row: callout-set columns with no form field (GridTable.dataSave writes every column)
  function _coExtras(e) { return (_co && _co.e === e) ? _co.extra : {}; }

  // ── the form (bubble kind -> document form of its fields[]) ─────────────────
  function openForm(verb, e, wantId) {
    var isEdit = verb === 'update';
    getRecord(e.key, function (rec) {
      var orig = isEdit ? (rec || {}) : null;
      var vals = isEdit ? assignVals(e, rec) : CORE.defaultsFor(e, today());
      if (!isEdit) _seedDocNoPreview(e, vals);                 // pre-fill DocumentNo with the sequence preview (iDempiere New convention)
      renderForm(verb, e, vals, orig, isEdit ? recId(e.key, rec) : null);
    }, wantId);
  }
  // _seedDocNoPreview — fill an empty DocumentNo on a New form with the sequence preview (the real next number,
  //   so the numeric val rule passes); _allocDocNo finalises (consumes the sequence) on Save. NON-INVENT: the
  //   number comes from AD_Sequence, never fabricated; if the table has no documentno field or no sequence, no-op.
  function _seedDocNoPreview(e, vals) {
    if (!e || !(e.fields || []).some(function (f) { return String(f.col).toLowerCase() === 'documentno'; })) return;
    var cur = vals.documentno;
    if (cur != null && String(cur) !== '' && String(cur) !== 'auto') return;   // a real default already present → keep
    var pv = _previewDocNo(e.key, vals);                       // GAP (c): honour the doctype's controlled sequence when vals carry a C_DocType
    vals.documentno = pv != null ? pv : '';
    if (pv != null) console.log('§DOCNO-PREVIEW table=' + e.key + ' documentno=' + pv + ' (sequence preview, finalised on Save)');
  }
  function renderForm(verb, e, vals, orig, id) {
    var title = (verb === 'create' ? '＋ New ' : '✎ Edit ') + fname(e.key);
    var h = '<span class=cfx title=close>✕</span><div class=cfh>' + title + '</div><div class=cfbody>';
    (e.fields || []).forEach(function (f) {
      h += '<label class=cfrow data-row="' + f.col + '"><span class=cfl>' + esc(f.label || f.col) + _starHtml(f) + '</span>' + fieldInput(f, vals[f.col]) + '<span class="cfe" data-col="' + f.col + '"></span></label>';
    });
    h += '</div><div class=cfnav><span class=cfnote>dry-run — logs the op it would apply (E3 wires the signed kernel)</span><span class=cfgrow></span>' +
         '<button class=cfb id=cfCancel>Cancel</button><button class="cfb cfsave" id=cfSave>' + (verb === 'create' ? 'Create' : 'Save') + '</button></div>';
    fhost = form; _inlineHost = null;                           // modal mount (Glass/Gravity ring path)
    form.innerHTML = h; form.className = 'open';
    _formCtx = { verb: verb, e: e, id: id, baseline: orig || {} };
    populateRefs(e, orig);                                      // §P3 — orig is the window context the @token@ feed reads
    applyAdLogic(e);                                            // §AD-LOGIC-LIVE — initial show/hide/enable/require off the AD
    var body = form.querySelector('.cfbody');                   // …and re-apply on every edit so the form REACTS like iDempiere
    if (body) { body.addEventListener('input', function () { applyAdLogic(e); });
                body.addEventListener('change', function () { applyAdLogic(e); populateRefs(e, orig, { valRuleOnly: true }); }); }
    // §CP — the form is a GridTab view: New runs the dataNew callout fan, every change runs GridTab.setValue (create AND edit)
    _coOpen(verb, e, vals, orig, null);
    if (body) body.addEventListener('change', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('[data-col]') : null;
      var col = el ? el.getAttribute('data-col') : null;
      if (col) _coFieldChange(e, col);
    });
    form.querySelector('.cfx').addEventListener('click', closeForm);
    form.querySelector('#cfCancel').addEventListener('click', closeForm);
    form.querySelector('#cfSave').addEventListener('click', function () { saveForm(verb, e, orig, id); });
    // Item 1 — the open form (_formCtx, set above) is tracked so a leave (close/nav) buffers the unsaved typing; offer restore on reopen.
    if (verb === 'update') _offerDraftRestore(e, id);
  }
  // ── Item 1 (PRIVATE DRAFT RESTORE) — Save is the publish boundary: an unsaved edit is PRIVATE/local and must
  // NEVER become an official dot or leak to other docs (they read the committed tip). On leave we refresh a private
  // buffer + an amber dirty-pip (distinct from committed dots); on return the form DEFAULTS to the saved tip and the
  // pip lets the user OPT IN to restore their typing. Witness: W-DRAFT-RESTORE-LIVE. Engine: W-DRAFT-RESTORE 14/14.
  function _bufferDraft(bopts) {
    var quiet = !!(bopts && bopts.quiet === true);   // §52.1a (a): the while-typing buffer — no amber pip while working
    if (!_formCtx || _formCtx.verb !== 'update') return null;
    var st = _draftStore(); if (!st) return null;
    var vals = gatherVals(_formCtx.e);
    // P5 (phantom-draft-pip fix): diff against the POST-RENDER baseline on an inline form — `_formCtx.baseline` is the
    //   RAW record, but populateRefs/fieldInput normalize on render (date→yyyy-MM-dd, an fk select landing on another
    //   option, number coercion), so an UNTOUCHED open would read those as "changed" → a spurious AMBER pip + a
    //   §DRAFT-PUT the user never typed. `_inlineBaseline` is the same as-rendered baseline _inlineDirty/validate use,
    //   so an untouched inline open now buffers NOTHING. The modal path keeps the raw baseline (unchanged).
    var baseDraft = (_formCtx.inline && _inlineBaseline) ? _inlineBaseline : _formCtx.baseline;
    var rec = draftPut(st, _formCtx.e.key, _formCtx.id, vals,
      { baseline: baseDraft, tipSnapshot: baseDraft, ts: ++_draftSeq, quiet: quiet });
    if (rec) { if (!quiet) _setDraftPip(_formCtx.e.key, _formCtx.id, rec.cols); }   // quiet never touches the pip (neither raises nor drops it)
    else _clearDraftPip(_formCtx.e.key, _formCtx.id);   // clean leave → strand no stale pip
    return rec;
  }
  // ── §52.1a RESUME-AS-IT-WAS (bim-compiler prompts/TEAMWORK_FRAMEWORK.md §52.1a — Witness: W-RESUME-AS-IT-WAS).
  // (a) the while-typing buffer: a hang/crash fires no leave event, so the edit form also buffers its typing QUIETLY
  //   (no pip) 400 ms after typing pauses, capped at 1 s after the first unbuffered change (continuous typing must not
  //   postpone it forever — the flaw W-POWER-CUT measured in the kernel's 2 s debounce). Save/Ignore/revert still own it.
  var _qbT = 0, _qbFirst = 0;
  function _scheduleQuietBuffer() {
    if (!_formCtx || _formCtx.verb !== 'update') return;
    var now = Date.now(); if (!_qbT) _qbFirst = now;
    var wait = Math.max(0, Math.min(400, _qbFirst + 1000 - now));
    if (_qbT) clearTimeout(_qbT);
    _qbT = setTimeout(function () { _qbT = 0; try { _bufferDraft({ quiet: true }); } catch (e) {} }, wait);
  }
  function _cancelQuietBuffer() { if (_qbT) { clearTimeout(_qbT); _qbT = 0; } }
  // (c) the resume: the host arms (table,id) after an UNCLEAN exit; when THAT edit form mounts, its draft is applied as
  //   ordinary unsaved changes (fields filled, Save/Ignore lit, legacy's own unsaved mark) — no dialog, no pip. If the
  //   record moved since the draft was typed (draftDrift) nothing is applied: Item 1's opt-in pip is offered instead
  //   (the generic save path has no ReQuery check yet — §52.1a finding (2) — so applying would clobber silently).
  var _resumeArm = null;
  function armResume(table, id) {
    _resumeArm = table == null ? null : { table: String(table).toLowerCase(), id: String(id), until: Date.now() + 20000, applied: 0 };
    if (_resumeArm) console.log('§RESUME armed table=' + _resumeArm.table + ' id=' + _resumeArm.id);
  }
  function _tryResume(e, id) {
    var a = _resumeArm; if (!a) return false;
    if (Date.now() > a.until) { _resumeArm = null; console.log('§RESUME applied=0 table=' + a.table + ' id=' + a.id + ' reason=not-found (form never mounted)'); return false; }
    if (a.table !== String(e.key).toLowerCase() || a.id !== String(id)) return false;   // another form on the way (e.g. the header before its line)
    // The arm stays for its window, not one mount: after login the page re-draws the landed form more than once (measured:
    //   3 mounts of the same record within ~2 s of the zoom), and each re-draw starts from the saved tip.
    var st = _draftStore(), d = st ? draftGet(st, e.key, id) : null;
    if (!d || !d.cols || !d.cols.length) { _resumeArm = null; if (!a.applied) console.log('§RESUME applied=0 table=' + a.table + ' id=' + a.id + ' reason=no-draft'); return false; }
    var drift = draftDrift(d, _inlineBaseline || _formCtx.baseline);
    if (drift.drifted) { _resumeArm = null; console.log('§RESUME applied=0 table=' + a.table + ' id=' + a.id + ' cols=' + d.cols.join(',') + ' reason=drift(' + drift.cols.join(',') + ')'); return false; }
    (_formCtx.e.fields || []).forEach(function (f) {
      if (!Object.prototype.hasOwnProperty.call(d.vals || {}, f.col)) return;
      var el = fhost.querySelector('[data-col="' + f.col + '"]'); if (el) _setVal(el, d.vals[f.col]);
    });
    try { applyAdLogic(_formCtx.e); } catch (er) {}
    a.applied++;
    console.log('§RESUME applied=1 table=' + a.table + ' id=' + a.id + ' cols=' + d.cols.join(',') + ' reason=ok' + (a.applied > 1 ? ' remount=' + a.applied : ''));
    return true;
  }
  // offer the restore pip when reopening a form that has a buffered draft (default view stays the saved tip).
  function _offerDraftRestore(e, id) {
    var st = _draftStore(); if (!st) return;
    var d = draftGet(st, e.key, id);
    if (d && d.cols && d.cols.length) { _setDraftPip(e.key, id, d.cols); console.log('§DRAFT-OFFER key=' + e.key + ':' + id + ' cols=' + d.cols.join(',') + ' (default=saved tip; pip=opt-in restore)'); }
  }
  // restoreDraft — the opt-in: fill the OPEN form with the buffered typing, and WARN if the tip moved underneath
  // (draftDrift — the item-1 decision: single-user default keeps the draft, never silently clobbers; we flag it).
  function restoreDraft() {
    if (!_formCtx) return false;
    var st = _draftStore(); if (!st) return false;
    var d = draftGet(st, _formCtx.e.key, _formCtx.id); if (!d) return false;
    var drift = draftDrift(d, _formCtx.baseline);
    (_formCtx.e.fields || []).forEach(function (f) {
      if (!Object.prototype.hasOwnProperty.call(d.vals || {}, f.col)) return;
      var el = fhost.querySelector('[data-col="' + f.col + '"]'); if (el) _setVal(el, d.vals[f.col]);
    });
    try { applyAdLogic(_formCtx.e); } catch (er) {}
    if (drift.drifted) { toast('Restored your draft — note: ' + drift.cols.join(', ') + ' changed underneath since'); }
    console.log('§DRAFT-RESTORE key=' + _formCtx.e.key + ':' + _formCtx.id + ' cols=' + (d.cols || []).join(',') + ' drift=' + drift.drifted + (drift.drifted ? '(' + drift.cols.join(',') + ')' : ''));
    return true;
  }
  // pip plumbing — render on the shared history bar (idmp_history) when present; guarded for glassbowl (no bar).
  function _setDraftPip(table, id, cols) {
    try { if (window.IdmpHistory && typeof window.IdmpHistory.setDraftPip === 'function')
      window.IdmpHistory.setDraftPip({ table: table, id: id, cols: cols || [] }, function () { restoreDraft(); }); } catch (e) {}
  }
  function _clearDraftPip(table, id) {
    try { if (window.IdmpHistory && typeof window.IdmpHistory.clearDraftPip === 'function') window.IdmpHistory.clearDraftPip(table, id); } catch (e) {}
  }
  // applyAdLogic — drive the live DOM from each field's AD logic (DisplayLogic/ReadOnlyLogic/MandatoryLogic) via
  // CORE.effectiveFlags (→ window.AdEvaluator). The record AND context = the form's own current field values, so
  // same-record @Col@ references resolve. visible=false→hide the row · readonly=true→disable · required=true→mark.
  // _logicCtx — what a field's logic reads behind the row (Env.getContext): the window's context, then the login's '$' keys ($Element_XX, $C_Currency_ID: Login.loadPreferences), #ShowAcct (the role's, :526) and #ShowAdvanced. Read once per sign-in.
  var _lgKey = null, _lgCtx = {};
  function _logicCtx() {
    var app = global.APP || {}, key = [app.clientId, app.orgId, app.roleId, app.actor].join('|'), out = {}, k;
    if (_lgKey !== key && app.clientId != null) _coDb(function (A) { var c = _coLoginCtx(A), m = {}; c.keys().forEach(function (n) { if (n.charAt(0) === '$') m[n] = c.getProperty(n); }); try { var ra = A.RUNTIME.DB.query('SELECT isshowacct AS s FROM ad_role WHERE ad_role_id=?', [Number(app.roleId) || 0])[0]; if (ra && ra.s === 'Y') m['#ShowAcct'] = 'Y'; } catch (er) {} _lgCtx = m; _lgKey = key; });
    for (k in _lgCtx) out[k] = _lgCtx[k]; if (app.showAdvanced != null) out['#ShowAdvanced'] = app.showAdvanced;
    if (app._winCtx) for (k in app._winCtx) out[k] = app._winCtx[k];
    // what the form's own GridTab set beside its columns (loadDependentInfo, then a callout: CalloutOrder.java:114) is the window's value now
    if (_co && _co.form === _formCtx && global.AdTabContext) global.AdTabContext.names().forEach(function (n) { var v = _co.tab.ctx.getProperty(_co.tab.windowNo + '|' + n); if (v != null || n.toLowerCase() in out) out[n.toLowerCase()] = v; });
    return out;
  }
  function applyAdLogic(e) {
    var rec = gatherVals(e), flips = 0, withLogic = 0;
    var base = (_formCtx && _formCtx.verb === 'update' && _formCtx.baseline) || null;   // §GT.7: the record's own state (Processed/IsActive…)
    // one key per column, lower case: the stored row carries a column under the dictionary's spelling too, and that one won over the value just typed in the form
    if (base) { var m = {}, k; for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) m[String(k).toLowerCase()] = base[k]; for (k in rec) if (Object.prototype.hasOwnProperty.call(rec, k)) m[String(k).toLowerCase()] = rec[k]; rec = m; }
    // GridField.get_ValueAsString -> Env.getContext(WindowNo, TabNo, name): the row, then the window, i.e. the shallower tabs' current rows. Row values win (ad_evaluator resolveVar reads the record first).
    //   Only the row was passed, so a field's DisplayLogic on a parent column (Task Line @IsCommitment@) never saw it (W-DELETE-PO C14).
    var ctx = _logicCtx(), link = _formCtx && _formCtx.inline && _inlineOpts && _inlineOpts.linkColumn ? String(_inlineOpts.linkColumn() || '').toLowerCase() : '';
    if (global.AdTabContext) rec = global.AdTabContext.row(rec, ctx, function (n) { return (e.fields || []).some(function (f) { return String(f.col).toLowerCase() === n.toLowerCase(); }); });
    (e.fields || []).forEach(function (f) {
      var hasLogic = [f.displaylogic, f.readonlylogic, f.mandatorylogic].some(function (s) { return s != null && String(s).trim() !== ''; });
      if (hasLogic) withLogic++;
      var eff = CORE.effectiveFlags(f, rec, ctx);
      if (link && !f.alwaysupdateable && String(f.col).toLowerCase() === link) eff.readonly = true;   // the tab's link column (GridField.isEditable :508-513)
      var row = fhost.querySelector('.cfrow[data-row="' + f.col + '"]'); if (!row) return;
      var wasHidden = row.style.display === 'none';
      row.style.display = eff.visible ? '' : 'none';
      if (hasLogic && wasHidden !== !eff.visible) flips++;
      var input = row.querySelector('[data-col="' + f.col + '"]'); if (input) { input.disabled = !!eff.readonly; var tmb = row.querySelector('[data-col-time]'); if (tmb) tmb.disabled = input.disabled; tmb = row.querySelector('[data-box-txt]'); if (tmb) tmb.disabled = input.disabled; }
      var mark = row.querySelector('[data-req="' + f.col + '"]'); if (mark) mark.style.display = eff.required ? '' : 'none';
    });
    if (_formCtx && _formCtx.inline) _inlineBtns.forEach(function (x) { var ef = CORE.effectiveFlags(x.f, rec, ctx); x.el.style.display = ef.visible ? '' : 'none'; var b = x.el.querySelector('button.idmp-procbtn'); if (b) b.disabled = !!ef.readonly; });   // a Button field obeys the same logic
    if (global.AdFormLayout) global.AdFormLayout.sync(fhost.querySelector('.adf'), function (cell) { var m = cell.querySelector('.req'), i = cell.querySelector('.cfi'); return !!(m && m.style.display !== 'none' && i && i.type !== 'checkbox' && !i.value); });
    console.log('§AD-LOGIC-LIVE key=' + e.key + ' fields=' + (e.fields || []).length + ' withLogic=' + withLogic + ' visibilityFlips=' + flips + ' applied=DOM');
  }
  // ── §P2 value seam (ERP_IDEMPIERE_UX_PARITY.md §IMPL P2.6 — Witness: W-PARITY-REFLIST) ─────────────────────
  // A DisplayType-20 (Yes-No) field is a checkbox, so a field's value is no longer always `el.value`. EVERY read
  // and write of a form control goes through these two: checked → 'Y'; unchecked EDITABLE → 'N' (iDempiere
  // GridField.getDefault:1033-1035 — a Yes-No with no default reads N); unchecked DISABLED with no value → ''
  // (a read-only Yes-No the engine derives — e.g. C_Payment.IsReceipt — is never force-written as N).
  // §LF-FORMFIELDS (ad_display.js; Witness W-LF-FORMFIELDS): a number, a date, a date+time and a time box hold legacy's TEXT ("1,234.50", "02/22/2002"); the value handed to the engine stays the stored one.
  //   data-raw = the stored value, data-shown = its text. While the text is the one we wrote, the stored value is returned untouched (no precision lost, an untouched form is clean); a typed text is read back.
  function _edTime(el) { return el.parentNode ? el.parentNode.querySelector('[data-col-time]') : null; }
  function _edGet(el) {
    var D = global.AdDisplay, k = el.getAttribute('data-ed'), t = _edTime(el), raw = el.getAttribute('data-raw') || '', d;
    if (el.value === el.getAttribute('data-shown') && (!t || t.value === t.getAttribute('data-shown'))) return raw;
    if (k === 'number') return D.parseNumber(el.value, el.getAttribute('data-ref'));
    if (k === 'time') { d = D.parseTime(el.value); return d ? (/^\d{4}-\d\d-\d\d/.test(raw) ? raw.slice(0, 10) : '1970-01-01') + ' ' + d : ''; }
    d = D.parseDate(el.value); return !t || !/^\d{4}-\d\d-\d\d$/.test(d) ? d : d + ' ' + (D.parseTime(t.value) || '00:00:00');
  }
  function _edSet(el, v) {
    var D = global.AdDisplay, k = el.getAttribute('data-ed'), t = _edTime(el), raw = v == null ? '' : String(v); if (k === 'date') raw = normDateValue('date', raw) || raw;
    var x = k === 'number' ? D.number(el.getAttribute('data-ref'), raw) : k === 'time' ? D.time(raw) : D.date(raw);
    el.setAttribute('data-raw', raw); el.setAttribute('data-shown', x); el.value = x; if (t) { var y = raw === '' ? '' : D.time(raw) || D.time('00:00'); t.setAttribute('data-shown', y); t.value = y; }
  }
  // leaving a changed box rewrites it in legacy's text (Decimalbox / Datebox onBlur) before the form's own change handler reads it; a text that is no number or date stays as typed and the field check refuses it
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('change', function (ev) {
      var el = ev.target, m; if (!el || !el.getAttribute) return;
      if (el.getAttribute('data-pick') != null && (m = el.parentNode.querySelector('[data-ed]'))) { m.value = global.AdDisplay.date(el.value); ev.stopPropagation(); }
      else if (el.getAttribute('data-col-time') != null) { m = el.parentNode.querySelector('[data-ed]'); ev.stopPropagation(); }
      if (m) { m.dispatchEvent(new Event('input', { bubbles: true })); m.dispatchEvent(new Event('change', { bubbles: true })); return; }
      if (el.getAttribute('data-ed')) { var v = _edGet(el), k = el.getAttribute('data-ed'); if (v === '' || (k === 'number' ? isFinite(Number(v)) : /^\d{4}-\d\d-\d\d/.test(v))) _edSet(el, v); }
    }, true);
    document.addEventListener('beforeinput', function (ev) { var el = ev.target; if (el && el.getAttribute && el.getAttribute('data-ed') === 'number' && ev.data && ev.inputType === 'insertText' && !/^[\d.,+\-\s\u00a0\u202f]*$/.test(ev.data)) ev.preventDefault(); }, true);   // Decimalbox takes digits, the separators and a sign
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-cal],[data-pickopen],[data-calc]') : null; if (!b) return; ev.preventDefault();
      if (b.hasAttribute('data-calc')) { _calcOpen(b); return; }
      if (b.hasAttribute('data-pickopen')) { var sl = b.parentNode.querySelector('select'); sl.focus(); try { sl.showPicker(); } catch (e0) {} return; }
      var w = b.parentNode, m = w.querySelector('[data-ed]'), p = w.querySelector('[data-pick]'), d = global.AdDisplay.parseDate(m.value); p.value = /^\d{4}-\d\d-\d\d$/.test(d) ? d : ''; try { p.showPicker(); } catch (e) { p.focus(); }
    });
  }
  var IMG = 'theme/default/images/';   // the default theme's own pictures (ThemeManager.getThemeResource)
  function _btnHtml(attr, img, title) { return '<button type=button class="cfb cfbtn" tabindex=-1 ' + attr + ' title="' + esc(title) + '"><img src="' + IMG + img + '16.png" alt=""></button>'; }
  // _boxText — the text of a box over an id: an address, an attribute set instance (WLocationEditor.setValue :139-152, WPAttributeEditor :126-137): "<id>" when the record is not there, nothing for 0
  function _boxText(ref, col, v) {
    if (v == null || v === '' || Number(v) === 0) return ''; var t = null, A = global.ADData; if (!A || typeof withBundle !== 'function') return '';
    withBundle(function (db) { t = _withTip(db, null, function () { return A.resolveFK(db, col, v, { refId: Number(ref), valId: null }); }); });
    return t == null ? '<' + v + '>' : t;
  }
  function _boxHtml(f, v, ro, ref, attr) { return '<input type=hidden class=cfid data-col="' + f.col + '" data-box="' + ref + '" ' + attr + ' value="' + esc(v) + '"' + ro + '><input class=cfi type=text readonly data-box-txt="' + f.col + '" value="' + esc(_boxText(ref, f.col, v)) + '"' + ro + '>'; }
  function _imgFieldHtml(f, v, ro) {   // WImageEditor: the picture of the AD_Image row, a blank box without one
    var u = null; if (v !== '' && typeof withBundle === 'function') withBundle(function (db) { try { var q = db.exec('SELECT imageurl FROM ad_image WHERE ad_image_id=' + Number(v)); u = q.length && q[0].values.length ? q[0].values[0][0] : null; } catch (e) {} });
    return '<span class=cfimg><input type=hidden class=cfid data-col="' + f.col + '" value="' + esc(v) + '"' + ro + '>' + (u ? '<img src="' + esc(u) + '" alt="">' : '') + '</span>';
  }
  // the number box's calculator (component/NumberBox.getCalculatorPopup): a line, four rows of keys, "=" or Enter puts the result in the box
  function _calcOpen(b) {
    var old = document.querySelector('.cfcalc'), m = b.parentNode.querySelector('[data-ed]'); if (old) { old.remove(); if (old._for === m) return; }
    var D = global.AdDisplay, d = document.createElement('div'), sep = D.locale().dec, v = _edGet(m); d.className = 'cfcalc'; d._for = m;
    d.innerHTML = '<input type=text maxlength=250 size=30>' + [['AC', '7', '8', '9', '*'], ['C', '4', '5', '6', '/'], ['%', '1', '2', '3', '-'], ['$', sep, '0', '=', '+']].map(function (r) { return '<div>' + r.map(function (k) { return '<button type=button data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>'; }).join('');
    var i = d.firstChild, put = function () { var x = D.calc(i.value); if (x == null) return; i.value = x; m.value = x; d.remove(); m.focus(); m.dispatchEvent(new Event('input', { bubbles: true })); m.dispatchEvent(new Event('change', { bubbles: true })); };
    i.value = v === '' || v === '0' ? '' : String(v).replace('.', sep);
    d.addEventListener('click', function (ev) { ev.stopPropagation(); ev.preventDefault(); var k = ev.target.getAttribute('data-k'); if (!k) return; if (k === '=') { put(); return; } if (k === 'AC') i.value = ''; else if (k === 'C') i.value = i.value.slice(0, -1); else if (k !== '$') i.value += /[-+*/%]/.test(k) ? ' ' + k + ' ' : k; i.focus(); });
    d.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); put(); } else if (ev.key === 'Escape') d.remove(); });
    ['input', 'change'].forEach(function (n) { d.addEventListener(n, function (ev) { ev.stopPropagation(); }); });
    var q = m.getBoundingClientRect(); d.style.left = Math.max(4, Math.min(q.left, global.innerWidth - 250)) + 'px'; d.style.top = q.bottom + 2 + 'px'; document.body.appendChild(d); i.focus();
    setTimeout(function () { document.addEventListener('mousedown', function off(ev) { if (d.contains(ev.target)) return; d.remove(); document.removeEventListener('mousedown', off, true); }, true); }, 0);
  }
  function _starHtml(f) { return f.type === 'yesno' ? '' : ' <i class=req data-req="' + f.col + '" style="display:none">*</i>'; }   // AdDisplay.starred: a Yes-No's label is blank (WYesNoEditor.init), so no star
  function _edHtml(f, v, ro) {
    var D = global.AdDisplay, ref = Number(f.displaytype) || (f.type === 'number' ? 22 : 15), k = D.editor(ref), raw = v == null ? '' : String(v); if (k === 'text') { k = f.type === 'number' ? 'number' : 'date'; }
    if (k === 'date') raw = normDateValue('date', raw);
    var x = k === 'number' ? D.number(ref, raw) : k === 'time' ? D.time(raw) : D.date(raw), tm = raw === '' ? '' : D.time(raw) || D.time('00:00');
    if (k !== 'number') console.log('§CRUD-DATE col=' + f.col + ' raw="' + (v == null ? '' : v) + '" shown="' + x + (k === 'datetime' ? ' ' + tm : '') + '" widget=' + k);
    return '<span class="cfed cf' + (k === 'number' ? 'num' : k) + '"><input class=cfi type=text autocomplete=off' + (k === 'number' ? ' inputmode=decimal' : '') + ' data-ed="' + k + '" data-ref="' + ref + '" data-col="' + f.col + '" data-raw="' + esc(raw) + '" data-shown="' + esc(x) + '" value="' + esc(x) + '"' + ro + '>' +
      (k === 'number' ? _btnHtml('data-calc="' + f.col + '"', 'Calculator', f.label || f.col) : '') +
      (k === 'date' || k === 'datetime' ? _btnHtml('data-cal="' + f.col + '"', 'Calendar', f.label || f.col) + '<input type=date class=cfpick tabindex=-1 aria-hidden=true data-pick="' + f.col + '">' : '') +
      (k === 'datetime' ? '<input class="cfi cftm" type=text autocomplete=off data-col-time="' + f.col + '" data-shown="' + esc(tm) + '" value="' + esc(tm) + '"' + ro + '>' : '') + '</span>';
  }
  function _getVal(el) {
    if (!el) return '';
    if (el.getAttribute('data-ed') && global.AdDisplay) return _edGet(el);
    if (el.type === 'checkbox') {
      if (el.checked) return 'Y';
      return (el.disabled && el.getAttribute('data-unset') === '1') ? '' : 'N';
    }
    return el.value;
  }
  function _setVal(el, v) {
    if (!el) return;
    if (el.type === 'checkbox') {
      var s = v == null ? '' : String(v).toUpperCase();
      el.checked = (s === 'Y' || s === 'TRUE' || s === '1');
      if (s === '') el.setAttribute('data-unset', '1'); else el.removeAttribute('data-unset');
      return;
    }
    if (el.getAttribute('data-ed') && global.AdDisplay) { _edSet(el, v); return; }
    el.value = v == null ? '' : v;
    if (el.getAttribute('data-box')) { var bt = el.parentNode.querySelector('[data-box-txt]'); if (bt) bt.value = _boxText(el.getAttribute('data-box'), el.getAttribute('data-col'), el.value); }
  }
  function fieldInput(f, val) {
    var v = (val == null ? '' : val), ro = f.readonly ? ' disabled' : '';
    if (f.type === 'list') return '<select class=cfi data-col="' + f.col + '" data-cur="' + esc(v) + '"' + ro + '></select>';   // W-CRUD-DOCSTATUS: carry the CURRENT value to populateRefs
    if (f.type === 'yesno') {                                 // §P2 — DisplayType 20: a Y/N control, never free text
      var ys = String(v).toUpperCase(), on = (ys === 'Y' || ys === 'TRUE' || ys === '1');
      console.log('§YESNO col=' + f.col + ' cur="' + esc(v) + '" editable=' + !f.readonly);
      return '<input class="cfi cfyn" type="checkbox" data-col="' + f.col + '" data-yesno="1"' + (on ? ' checked' : '') + (ys === '' ? ' data-unset="1"' : '') + ro + '>';
    }
    if (f.type === 'fk' && global.AdDisplay && AdDisplay.editor(f.displaytype) === 'box') return '<span class="cfbox cfsearch' + (Number(f.displaytype) === 31 ? ' cfdlg' : '') + '"><select class=cfi data-col="' + f.col + '" data-fk="' + esc(f.ref || '') + '"' + ro + '><option value="' + esc(v) + '"></option></select>' +
      _btnHtml('data-pickopen="' + f.col + '"', AdDisplay.buttonImage(f.displaytype, f.ref), f.label || f.col) + '</span>';
    if (f.displaytype === 32) return _imgFieldHtml(f, v, ro);
    if (f.type === 'fk')   return '<select class=cfi data-col="' + f.col + '" data-fk="' + esc(f.ref || '') + '"' + ro + '><option value="' + esc(v) + '"></option></select>';   // populateRefs writes the text: the key is never shown
    if (f.type === 'location') return _locFieldHtml(f, v, ro);   // FS-13 — WLocationEditor
    if (f.type === 'pattribute') return _asiFieldHtml(f, v, ro); // AS-1 — WPAttributeEditor / WPAttributeDialog
    if (f.type === 'url') return _urlFieldHtml(f, v, ro);        // §8.10 — WUrlEditor / Urlbox (display type 40)
    if ((f.type === 'number' || f.type === 'date') && global.AdDisplay) return _edHtml(f, v, ro);
    var t = f.type === 'number' ? 'number' : (f.type === 'date' ? 'date' : 'text');
    if (f.type === 'date') {                                  // §CRUD-DATE: strip any time component → strict yyyy-MM-dd, else type=date renders blank
      var raw = v; v = normDateValue('date', v);
      console.log('§CRUD-DATE col=' + f.col + ' raw="' + raw + '" normalized="' + v + '" widget=date');
    }
    if (t === 'text' && f.lines > 1) return '<textarea class=cfi rows="' + Number(f.lines) + '" data-col="' + f.col + '"' + ro + '>\n' + esc(v) + '</textarea>';   // AD_Field.NumLines (WStringEditor: multi-line)
    return '<input class=cfi type="' + t + '" data-col="' + f.col + '" value="' + esc(v) + '"' + ro + '>';
  }
  // ══ §8.10 (bim-compiler prompts/BIM_OOTB_LEGACY_IDEMPIERE_INTEGRATION.md — Witness: W-BIM-LINK-KERNEL) — the URL editor, as legacy's Urlbox (org.adempiere.webui.component.Urlbox):
  // a text box (the field: [data-col]) + a button that is an <a target="_blank"> (Urlbox.initComponents :67-68) whose href is the value — trimmed, 'about:blank' when empty, 'http://'
  // prepended when it has no '://' (Urlbox.setText :98-111). Read-only locks only the text (Urlbox.setEnabled :120-127): the button always opens. A changed text moves the href (WUrlEditor ON_CHANGE).
  // the WUrlEditor ON_CHANGE -> setValue -> setText path: one delegated listener (no inline handler), the href follows a changed text
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', function (ev) {
    var t = ev.target; if (!t || !t.getAttribute || t.getAttribute('data-url') !== '1') return;
    var a = t.parentNode && t.parentNode.querySelector('a[data-url-open]'); if (a) a.setAttribute('href', _urlHref(t.value));
  }, true);
  function _urlHref(v) { var u = v == null ? '' : String(v).trim(); return !u ? 'about:blank' : (u.indexOf('://') < 0 ? 'http://' + u : u); }
  function _urlFieldHtml(f, v, ro) {
    return '<span class=cfurl data-url-wrap="' + f.col + '"><input class=cfi type="text" data-col="' + f.col + '" data-url="1" value="' + esc(v) + '"' + ro +
      '>' +
      ' <a class="cfb cfurl-btn" data-url-open="' + f.col + '" target="_blank" rel="noopener" tabindex="-1" href="' + esc(_urlHref(v)) + '" title="' + esc(f.label || f.col) + '"><img src="' + IMG + 'Online16.png" alt=""></a></span>';
  }
  // ══ FS-13 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2k — Witness: W-ERP-FIRST-SETUP S10b) — the Location
  // editor. iDempiere's WLocationEditor shows the address text and opens WLocationDialog (Address1..4, City, Postal,
  // Country, Region when C_Country.HasRegion='Y'); OK SAVES the MLocation in its own transaction and sets the field to
  // its C_Location_ID; the parent row is saved separately. Here: the id input stays the field ([data-col]); the address
  // panel's controls carry data-loc (so gatherVals never reads them); OK commits ONE signed CRUD_CREATE c_location
  // group (applyOpGroup) and sets the field to the new synthetic id. MLocation.beforeSave (MLocation.java:719-764)
  // ported: AD_Org_ID=0; a region on a country without regions is cleared. NOT ported, named: C_City lookup and
  // CityNotFound (the bundle carries no C_City table and no C_Country.IsAllowCitiesOutOfList column), address
  // validation, the per-country DisplaySequence layout.
  var LOC_FIELDS = ['address1', 'address2', 'address3', 'address4', 'city', 'postal'];
  function _locFieldHtml(f, v, ro) {
    var h = '<span class="cfbox cfdlg cfloc" data-loc-wrap="' + f.col + '">' + _boxHtml(f, v, ro, 21, 'data-loc-ref="1"') +
      (f.readonly ? '' : _btnHtml('data-loc-edit="' + f.col + '"', 'Location', f.label || f.col)) +
      '<span class=cfloc-panel data-loc-for="' + f.col + '" style="display:none;flex-direction:column;gap:3px;margin-top:4px">';
    LOC_FIELDS.forEach(function (k) {
      h += '<span><span class=cfdim style="display:inline-block;width:6em">' + esc(k.charAt(0).toUpperCase() + k.slice(1)) + '</span><input class=cfi type="text" data-loc="' + k + '"></span>';
    });
    h += '<span><span class=cfdim style="display:inline-block;width:6em">Country</span><select class=cfi data-loc="c_country_id"></select></span>' +
         '<span data-loc-regionrow style="display:none"><span class=cfdim style="display:inline-block;width:6em">Region</span><select class=cfi data-loc="c_region_id"></select></span>' +
         '<span><button type=button class=cfb data-loc-ok="' + f.col + '">OK</button> <button type=button class=cfb data-loc-cancel="' + f.col + '">Cancel</button></span></span></span>';
    return h;
  }
  function _locDefaultCountry(db) {          // MCountry.getDefault (MCountry.java:174-202): client language's country, else US 100
    var cli = (global.APP && global.APP.clientId != null) ? Number(global.APP.clientId) : null, lang = null;
    try { var r = db.exec('SELECT AD_Language FROM AD_Client WHERE AD_Client_ID=' + Number(cli)); lang = r.length && r[0].values.length ? r[0].values[0][0] : null; } catch (e) {}
    var cc = String(lang || 'en_US').split('_')[1] || 'US';
    try { var c = db.exec("SELECT C_Country_ID FROM C_Country WHERE CountryCode='" + cc.replace(/'/g, '') + "' ORDER BY C_Country_ID LIMIT 1");
      if (c.length && c[0].values.length) return Number(c[0].values[0][0]); } catch (e2) {}
    return 100;
  }
  function _locFillRegions(db, panel, countryId) {
    var row = panel.querySelector('[data-loc-regionrow]'), sel = panel.querySelector('[data-loc="c_region_id"]');
    var has = false;
    try { var h = db.exec('SELECT HasRegion FROM C_Country WHERE C_Country_ID=' + Number(countryId)); has = h.length && String(h[0].values[0][0]) === 'Y'; } catch (e) {}
    sel.innerHTML = '<option value=""></option>';
    if (has) { try { var r = db.exec("SELECT C_Region_ID, Name FROM C_Region WHERE IsActive='Y' AND C_Country_ID=" + Number(countryId) + ' ORDER BY Name');
      (r.length ? r[0].values : []).forEach(function (v) { sel.innerHTML += '<option value="' + esc(v[0]) + '">' + esc(v[1]) + '</option>'; }); } catch (e2) {} }
    row.style.display = has ? '' : 'none';
  }
  function _locOpen(col, root) {
    var panel = root.querySelector('[data-loc-for="' + col + '"]'); if (!panel) return;
    if (panel.style.display !== 'none') { panel.style.display = 'none'; return; }
    withBundle(function (db) {
      var cs = panel.querySelector('[data-loc="c_country_id"]');
      if (db && !cs.options.length) {
        var def = _locDefaultCountry(db), n = 0;
        try { var r = db.exec("SELECT C_Country_ID, Name, CountryCode FROM C_Country WHERE IsActive='Y' ORDER BY Name");
          cs.innerHTML = (r.length ? r[0].values : []).map(function (v) { n++; return '<option value="' + esc(v[0]) + '"' + (Number(v[0]) === def ? ' selected' : '') + '>' + esc(v[1] + ' (' + v[2] + ')') + '</option>'; }).join(''); } catch (e) {}
        cs.onchange = function () { _locFillRegions(db, panel, cs.value); };
        _locFillRegions(db, panel, cs.value);
        console.log('§LOC-EDITOR open col=' + col + ' countries=' + n + ' default=' + def + ' (MCountry.getDefault)');
      }
      panel.style.display = 'flex';
    });
  }
  function _locOk(col, root) {
    var panel = root.querySelector('[data-loc-for="' + col + '"]'), idEl = root.querySelector('[data-col="' + col + '"]');
    if (!panel || !idEl) return;
    var row = {}, any = false;
    LOC_FIELDS.forEach(function (k) { var v = (panel.querySelector('[data-loc="' + k + '"]') || {}).value || ''; if (String(v).trim() !== '') { row[k] = String(v).trim(); any = true; } });
    var cty = Number((panel.querySelector('[data-loc="c_country_id"]') || {}).value || 0), reg = Number((panel.querySelector('[data-loc="c_region_id"]') || {}).value || 0);
    if (!cty) { toast('Location — choose a country'); return; }
    row.c_country_id = cty;
    var regionRowShown = panel.querySelector('[data-loc-regionrow]').style.display !== 'none';
    if (reg && regionRowShown) row.c_region_id = reg;        // MLocation.beforeSave :724-729 — no region unless the country has regions
    row.ad_org_id = 0;                                        // :721-722
    var e = { key: 'c_location', fields: LOC_FIELDS.concat(['c_country_id', 'c_region_id', 'ad_org_id']).map(function (k) {
      return { col: k, type: /_id$/.test(k) ? 'number' : 'string' }; }) };
    var op = CORE.buildOp('create', e, row, null, { orgId: 0 });
    applyOpGroup([op], function (res) {
      if (!res || !res.committed || !res.ids || !res.ids.length) { console.log('§LOC-EDITOR create FAIL reason=' + (res && res.reason)); toast('Location not saved'); return; }
      var newId = -Number(res.ids[0]);                         // crud_core.listTip: a CRUD_CREATE row's pk is -opId
      _setVal(idEl, newId);
      try { idEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (ev) {}
      panel.style.display = 'none';
      console.log('§LOC-EDITOR created id=' + newId + ' col=' + col + ' fields=' + JSON.stringify(row) + ' anyAddress=' + any + ' gid=' + res.gid + ' verifyChain=' + (res.verifyOk ? 'ok' : 'FAIL'));
    });
  }
  if (global.document && !global.__locEditorBound) {
    global.__locEditorBound = true;
    global.document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target : null; if (!t) return;
      var b = t.closest('[data-loc-edit],[data-loc-ok],[data-loc-cancel]'); if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var root = b.closest('[data-loc-wrap]') || global.document;
      if (b.hasAttribute('data-loc-edit')) _locOpen(b.getAttribute('data-loc-edit'), root);
      else if (b.hasAttribute('data-loc-ok')) _locOk(b.getAttribute('data-loc-ok'), root);
      else { var p = root.querySelector('[data-loc-for]'); if (p) p.style.display = 'none'; }
    }, true);
  }
  // ── AS-1 PAttribute editor (bim-compiler prompts/ERP_PRODUCT_ATTRIBUTE_ASI.md §4 AS-1 - Witness: W-ASI-CREATE) ──────────────────────────────────────────
  // ONE generic editor for EVERY column of AD_Reference 35 (DisplayType.PAttribute -> WPAttributeEditor -> WPAttributeDialog): the field shows the instance id + its Description and an
  // "Attribute..." button; the panel is built from the product's Attribute Set by ModelAsi.form (Lot / Serial No / Guarantee Date / attributes, "New" where the set has a lot or serial
  // counter) or picks an EXISTING instance of the same set. OK commits ONE signed op group (the instance, its M_Lot, its M_AttributeInstance rows, the counter update) from
  // ModelAsi.plan - the same plan the model layer uses, so a receipt-line auto-generated lot and a dialog save cannot differ. NOT ported, named: Reference / multi-select attribute types.
  function _asiFieldHtml(f, v, ro) {
    return '<span class="cfbox cfdlg cfasi" data-asi-wrap="' + f.col + '">' + _boxHtml(f, v, ro, 35, 'data-asi-ref="1"') + (f.readonly ? '' : _btnHtml('data-asi-edit="' + f.col + '"', 'PAttribute', f.label || f.col)) +
      '<span class=cfasi-panel data-asi-for="' + f.col + '" style="display:none;flex-direction:column;gap:3px;margin-top:4px"></span></span>';
  }
  function _asiReader(db) {
    return { q: function (sql, p) { var r = db.exec(sql, p || []); if (!r.length) return []; return r[0].values.map(function (vv) { var o = {}; r[0].columns.forEach(function (c, i) { o[String(c).toLowerCase()] = vv[i]; }); return o; }); } };
  }
  function _asiRow(label, html) { return '<span><span class=cfdim style="display:inline-block;width:9em">' + esc(label) + '</span>' + html + '</span>'; }
  function _asiProduct(wrap, productWindow) {   // the Product of the form: the M_Product_ID control (on the Product window itself, its own key)
    var host = wrap.closest('#crudForm,.cfhost') || fhost || global.document, el = host.querySelector('[data-col="m_product_id"]');
    return Number(el && el.value || 0);
  }
  function _asiTable(wrap) { var rowEl = wrap.closest('[data-ad-table]'); return rowEl ? String(rowEl.getAttribute('data-ad-table')).toLowerCase() : ''; }
  function _asiOpen(col, wrap) {
    var panel = wrap.querySelector('[data-asi-for="' + col + '"]'); if (!panel) return;
    if (panel.style.display !== 'none') { panel.style.display = 'none'; return; }
    var MA = global.ModelAsi; if (!MA) { toast('Attribute editor not loaded'); return; }
    withBundle(function (db) {
      var r = _asiReader(db), tbl = _asiTable(wrap), productWindow = tbl === 'm_product', pid = _asiProduct(wrap, productWindow);
      if (!pid) { panel.innerHTML = '<span class=cfdim>Choose the Product first</span>'; panel.style.display = 'flex'; return; }
      var fm = MA.form(r, pid, productWindow);
      if (!fm.ok) { panel.innerHTML = '<span class=cfdim>' + esc(fm.reason) + '</span>'; panel.style.display = 'flex'; console.log('§ASI-EDITOR open col=' + col + ' product=' + pid + ' ' + fm.reason); return; }
      var today = new Date().toISOString().slice(0, 10), h = '';
      var ex = r.q('SELECT m_attributesetinstance_id AS id, description FROM m_attributesetinstance WHERE m_attributeset_id=? AND m_attributesetinstance_id<>0 ORDER BY m_attributesetinstance_id DESC LIMIT 200', [fm.setId]);
      h += _asiRow('Existing', '<select class=cfi data-asi="existing"><option value="">(new instance)</option>' + ex.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.description || '') + '</option>'; }).join('') + '</select>');
      if (fm.lot) h += _asiRow('Lot', '<input class=cfi type="text" data-asi="lot">' + (fm.lotCounter ? ' <button type=button class=cfb data-asi-new="lot">New</button>' : ''));
      if (fm.serno) h += _asiRow('Serial No', '<input class=cfi type="text" data-asi="serno">' + (fm.sernoCounter ? ' <button type=button class=cfb data-asi-new="serno">New</button>' : ''));
      if (fm.guaranteedate) { var gd = fm.guaranteeDays > 0 ? new Date(Date.parse(today + 'T00:00:00Z') + fm.guaranteeDays * 86400000).toISOString().slice(0, 10) : ''; h += _asiRow('Guarantee Date', '<input class=cfi type="date" data-asi="guaranteedate" value="' + gd + '">'); }
      fm.attributes.forEach(function (a) {
        var c = a.type === 'L' ? '<select class=cfi data-asi-attr="' + a.id + '"><option value=""></option>' + (a.options || []).map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.name) + '</option>'; }).join('') + '</select>'
          : '<input class=cfi type="' + (a.type === 'N' ? 'number' : a.type === 'D' ? 'date' : 'text') + '" step="any" data-asi-attr="' + a.id + '">';
        h += _asiRow(a.name + (a.mandatory ? ' *' : ''), c);
      });
      h += '<span><button type=button class=cfb data-asi-ok="' + col + '">OK</button> <button type=button class=cfb data-asi-cancel="' + col + '">Cancel</button></span>';
      panel.innerHTML = h; panel.style.display = 'flex'; panel._asiForm = fm; panel._newLot = false; panel._newSerNo = false;
      console.log('§ASI-EDITOR open col=' + col + ' table=' + tbl + ' product=' + pid + ' set=' + fm.setId + ' lot=' + fm.lot + ' serno=' + fm.serno + ' guarantee=' + fm.guaranteedate + ' attributes=' + fm.attributes.length + ' existing=' + ex.length);
    });
  }
  function _asiOk(col, wrap) {
    var panel = wrap.querySelector('[data-asi-for="' + col + '"]'), idEl = wrap.querySelector('[data-col="' + col + '"]'), MA = global.ModelAsi;
    if (!panel || !idEl || !MA || !panel._asiForm) return;
    var g = function (k) { var x = panel.querySelector('[data-asi="' + k + '"]'); return x ? x.value : ''; };
    var done = function (id, text) { _setVal(idEl, id); try { idEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (ev) {} if (text) wrap.querySelector('[data-box-txt]').value = text; panel.style.display = 'none'; };
    var exist = g('existing');
    if (exist) { done(Number(exist), (panel.querySelector('[data-asi="existing"] option:checked') || {}).textContent); console.log('§ASI-EDITOR picked existing id=' + exist); return; }
    withBundle(function (db) {
      var r = _asiReader(db), fm = panel._asiForm, pid = _asiProduct(wrap, fm.productWindow);
      var attrs = {}; panel.querySelectorAll('[data-asi-attr]').forEach(function (x) { attrs[x.getAttribute('data-asi-attr')] = x.value; });
      var vals = { lot: panel._newLot ? '' : g('lot'), serno: panel._newSerNo ? '' : g('serno'), guaranteedate: g('guaranteedate'), newLot: !!panel._newLot, newSerNo: !!panel._newSerNo, attrs: attrs };
      var pl = MA.plan(r, { productId: pid, mode: 'dialog', productWindow: fm.productWindow, today: global.AdCallout.Env.stamp(Date.now()).day, values: vals, org: (global.APP && global.APP.orgId) != null ? global.APP.orgId : 0 });
      if (!pl.ok) { toast(pl.errors.join('; ')); console.log('§ASI-EDITOR refused ' + pl.errors.join('; ')); return; }
      var ops = [], asiRow = pl.rows[0], lotIdx = -1, asiIdx;
      var mk = function (table, fields) {
        var keys = Object.keys(fields), e = { key: table, fields: keys.map(function (k) { return { col: k, type: /_id$/.test(k) || /^(valuenumber|currentnext)$/.test(k) ? 'number' : 'string' }; }) };
        var op = CORE.buildOp('create', e, fields, null, { orgId: fields.ad_org_id != null ? fields.ad_org_id : 0 });
        keys.forEach(function (k) { if (fields[k] && typeof fields[k] === 'object') op.fields[k] = fields[k]; });
        return op;
      };
      if (asiRow.lotRef) { ops.push(mk('m_lot', pl.rows[1].fields)); lotIdx = ops.length - 1; }
      var af = Object.assign({}, asiRow.fields); Object.keys(af).forEach(function (k) { if (af[k] == null) delete af[k]; });
      if (lotIdx >= 0) af.m_lot_id = { __opRef: lotIdx };
      ops.push(mk('m_attributesetinstance', af)); asiIdx = ops.length - 1;
      pl.rows.forEach(function (rw) {
        if (rw.table === 'm_attributeinstance') ops.push(mk('m_attributeinstance', Object.assign({ m_attributesetinstance_id: { __opRef: asiIdx } }, rw.fields)));
        else if (rw.update) {
          var cur = r.q('SELECT currentnext FROM ' + rw.update.key + ' WHERE ' + rw.update.key + '_id=?', [rw.update.id])[0];
          ops.push({ op_type: 'CRUD_UPDATE', key: rw.update.key, table: rw.update.key, verb: 'update', id: rw.update.id, changes: { currentnext: { old: cur ? cur.currentnext : null, new: rw.update.fields.currentnext } } });
        }
      });
      applyOpGroup(ops, function (res) {
        if (!res || !res.committed || !res.ids || !res.ids.length) { console.log('§ASI-EDITOR create FAIL reason=' + (res && res.reason)); toast('Attribute Set Instance not saved'); return; }
        var newId = -Number(res.ids[asiIdx]);   // crud_core.listTip: a CRUD_CREATE row's pk is -opId
        done(newId, pl.description);
        console.log('§ASI-EDITOR created id=' + newId + ' set=' + fm.setId + ' desc="' + pl.description + '" ops=' + ops.length + ' gid=' + res.gid + ' verifyChain=' + (res.verifyOk ? 'ok' : 'FAIL'));
      });
    });
  }
  function _asiNew(kind, wrap) {   // the "New" button: show the next number the counter will hand out (MLotCtl / MSerNoCtl); the counter itself moves only when OK commits
    var panel = wrap.querySelector('[data-asi-for]'), fm = panel && panel._asiForm, MA = global.ModelAsi; if (!fm || !MA) return;
    withBundle(function (db) {
      var r = _asiReader(db), set = r.q('SELECT m_lotctl_id, m_sernoctl_id FROM m_attributeset WHERE m_attributeset_id=?', [fm.setId])[0] || {};
      var ctl = kind === 'lot' ? r.q('SELECT * FROM m_lotctl WHERE m_lotctl_id=?', [set.m_lotctl_id])[0] : r.q('SELECT * FROM m_sernoctl WHERE m_sernoctl_id=?', [set.m_sernoctl_id])[0];
      if (!ctl) return;
      var inp = panel.querySelector('[data-asi="' + kind + '"]'); if (inp) { inp.value = MA.counter(ctl).name; inp.readOnly = true; }
      if (kind === 'lot') panel._newLot = true; else panel._newSerNo = true;
    });
  }
  if (global.document && !global.__asiEditorBound) {
    global.__asiEditorBound = true;
    global.document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target : null; if (!t) return;
      var b = t.closest('[data-asi-edit],[data-asi-ok],[data-asi-cancel],[data-asi-new]'); if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var wrap = b.closest('[data-asi-wrap]'); if (!wrap) return;
      if (b.hasAttribute('data-asi-edit')) _asiOpen(b.getAttribute('data-asi-edit'), wrap);
      else if (b.hasAttribute('data-asi-ok')) _asiOk(b.getAttribute('data-asi-ok'), wrap);
      else if (b.hasAttribute('data-asi-new')) _asiNew(b.getAttribute('data-asi-new'), wrap);
      else { var p = wrap.querySelector('[data-asi-for]'); if (p) p.style.display = 'none'; }
    }, true);
  }
  // ── §P3 AD_Val_Rule (ERP_IDEMPIERE_UX_PARITY.md §IMPL-P3 — Witness: W-PARITY-VALRULE) ────────────────────
  // _valRuleCtx — the @token@ context feed, and the ONLY new logic this item adds; the evaluator itself is the
  // already-witnessed build/erp/ad_valrule.js (W-VALRULE), run verbatim below. iDempiere's window context is
  // EVERY column of the row under edit plus the Env globals, so the RECORD comes first and the globals fill
  // only what it lacks. AD tokens are CamelCase and our rows are lowercase, so that case mapping lives HERE —
  // it is our storage detail, not the engine's — resolved against the rule's own token list.
  // A token whose value is absent OR EMPTY is deliberately left OUT, so the engine reports it unresolved and
  // the E3 arm fires (Env.java:1641-1645 + MLookup.java:1128-1140: an unparsable token empties the clause and
  // the lookup is CLEARED). Never defaulted to something plausible — that would offer rows iDempiere hides.
  function _valRuleCtx(code, e, rec) {
    var VR = global.AdValRule, low = {}, k;
    if (rec) for (k in rec) if (rec[k] != null) low[String(k).toLowerCase()] = rec[k];
    var vals = gatherVals(e);
    for (k in vals) if (vals[k] != null && String(vals[k]) !== '') low[String(k).toLowerCase()] = vals[k];
    var app = global.APP || {};
    var fill = function (n, v) { if (v != null && String(v) !== '' && (low[n] == null || String(low[n]) === '')) low[n] = v; };
    // §P7 P7.8 — the PARENT tab's row is part of the same WINDOW context. iDempiere resolves a val rule with
    // Env.parseContext(ctx, WindowNo, TabNo, …), and Env.getContext falls back from "WindowNo|TabNo|Column" to
    // "WindowNo|Column" (the window-wide value the parent tab pushed via GridTab.setCurrentRow → updateContext),
    // so a DETAIL tab's rule sees its header's columns. Measured: without this, C_OrderLine's
    // C_BPartner_Location_ID (AD_Val_Rule 167 `…C_BPartner_ID=@C_BPartner_ID@…`) can never resolve — the line's
    // own C_BPartner_ID is IsReadOnly='Y' with an `@SQL=` default we do not run — so the picker offered 0 rows
    // and the AD-mandatory column was unfillable. Row first, window second: the record under edit always wins.
    var win = app._winCtx;
    if (win) for (k in win) fill(String(k).toLowerCase(), win[k]);
    fill('ad_client_id', app.clientId); fill('ad_org_id', app.orgId);
    fill('ad_user_id', app.actor); fill('salesrep_id', app.actor); fill('date', today()); fill('showadvanced', app.showAdvanced);   // #ShowAdvanced (Login.java:531)
    // window context IsSOTrx = AD_Window.IsSOTrx (host sets APP._createIsSOTrx; _docCtx owns this question).
    if (app._createIsSOTrx === 'Y' || app._createIsSOTrx === 'N') fill('issotrx', app._createIsSOTrx);
    var ctx = {};
    ((VR && VR.tokensIn(code)) || []).forEach(function (tok) {
      var v = low[String(tok).toLowerCase().replace(/^[#$]/, '')];
      if (v != null && String(v) !== '') ctx[tok] = v;
    });
    return ctx;
  }
  // §D12.4 V1 (bim-compiler prompts/SQL_DOCTOR.md) - a lookup whose validation (AD_Val_Rule) or query FAILED is a SEVERE line in legacy's log, never a silent degrade: MLookup.MLoader.doRun catch
  //   SQLException -> logLookup(Level.SEVERE, e.getLocalizedMessage()) (MLookup.java:1298-1304); logLookup's message = "<KeyColumn>: Loader - <problem>, Column=<col>, Table=<table>" (:1321-1330).
  //   Generic: every lookup of every window, no per-rule code. The § line stays (the test instrument).
  function _lookupSevere(f, srcTable, err) {
    var C = global.CLog; if (!C || !C.CLogger) return;
    try {
      var col = String(f.col || ''), key = (f.ref ? f.ref : '?') + '.' + (f.refkey || ((f.ref || '?') + '_id')), names = {};
      try { var b3 = _mvB3(global.__idmpDb), r = b3.prepare('SELECT c.columnname AS c, t.tablename AS t FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND lower(c.columnname)=?').get(String(srcTable || '').toLowerCase(), col.toLowerCase());
        if (r) names = { col: r.c, table: r.t }; var k = b3.prepare('SELECT tablename AS t FROM ad_table WHERE lower(tablename)=?').get(String(f.ref || '').toLowerCase()); if (k && names.col) key = k.t + '.' + names.col; } catch (eN) { /* the names stay lower-case */ }
      var problem = String((err && err.message) || err);
      C.CLogger.getCLogger('org.compiere.model.MLookup').logp(C.Level.SEVERE, null, 'logLookup', key + ': Loader - ' + problem + ', Column=' + (names.col || col) + ', Table=' + (names.table || srcTable), err instanceof Error ? err : new Error(problem));
    } catch (e) { /* the log never breaks the lookup */ }
  }
  // §P8 P8.5 — _valRuleListFilter: apply a column's AD_Val_Rule to its AD_Ref_List option set. iDempiere runs
  //   the SAME ValidationCode against the AD_Ref_List query (MLookupFactory.getLookup_List), so the clause is
  //   evaluated by the SAME shipped engine over ad_ref_list scoped to this reference — not a second evaluator,
  //   and not a hand-rolled string match. Returns { verdict, admitted:{value:1} } or a named degrade.
  function _valRuleListFilter(db, f) {
    var VR = global.AdValRule;
    if (!VR || f.valruleid == null || f.refListId == null) return { verdict: 'no-engine', admitted: null };
    var b3 = _mvB3(db), row = null;
    try { row = b3.prepare('SELECT ad_val_rule_id,name,type,code FROM ad_val_rule WHERE ad_val_rule_id=?').get(Number(f.valruleid)); } catch (e0) {}
    if (!row || row.code == null) return { verdict: 'no-rule-row', admitted: null };
    var res;
    try { res = VR.evalValRule(b3, Number(f.valruleid), { ctx: _valRuleCtx(row.code, f._entry || { fields: [] }, null), table: 'ad_ref_list' }); }
    catch (e1) { _lookupSevere(f, f._entry && f._entry.key, e1); return { verdict: 'engine-error:' + String((e1 && e1.message) || e1).slice(0, 50), admitted: null }; }
    if (!res || !res.ok) return { verdict: (res && res.deferred) || 'deferred', admitted: null };
    try {
      var q = b3.prepare('SELECT value FROM ad_ref_list WHERE ad_reference_id=? AND UPPER(isactive)=\'Y\' AND (' + res.sql + ')')   /* b3 converts (§D12.4) */
                .all(Number(f.refListId));
      var am = {}; (q || []).forEach(function (r) { am[String(r.value)] = 1; });
      return { verdict: 'applied', admitted: am, sql: res.sql };
    } catch (e2) { _lookupSevere(f, f._entry && f._entry.key, e2); return { verdict: 'where-failed:' + String((e2 && e2.message) || e2).slice(0, 50), admitted: null }; }
  }
  // _valRuleFilter — run the SHIPPED interpreter through the SAME better-sqlite3 shim the beforeSave hooks
  // use (_mvB3), so the witnessed engine executes verbatim in the browser and there is no second evaluator.
  function _valRuleFilter(db, f, e, rec) {
    var VR = global.AdValRule;
    if (!VR || f.valruleid == null || !f.ref) return null;
    var b3 = _mvB3(db), row = null;
    try { row = b3.prepare('SELECT ad_val_rule_id,name,type,code FROM ad_val_rule WHERE ad_val_rule_id=?').get(Number(f.valruleid)); } catch (e0) {}
    if (!row || row.code == null) return { verdict: 'no-rule-row', id: f.valruleid, ctx: {} };
    var ctx = _valRuleCtx(row.code, e, rec), res;
    try { res = VR.evalValRule(b3, Number(f.valruleid), { ctx: ctx, table: f.ref }); }
    catch (e1) { _lookupSevere(f, e && e.key, e1); return { verdict: 'engine-error:' + String((e1 && e1.message) || e1).slice(0, 60), id: f.valruleid, name: row.name, ctx: ctx }; }
    if (!res.ok) return { verdict: res.deferred, id: res.id, name: res.name, unresolved: res.unresolved || [], ctx: ctx };
    var Ac = global.AdCallout;   // §D12.4: the clause the lookup query appends goes through the ONE convertSql too (legacy converts the whole lookup SQL: DB.prepareStatement -> Convert)
    return { verdict: 'applied', id: res.id, name: res.name, sql: Ac && typeof Ac.convertSql === 'function' ? Ac.convertSql(res.sql) : res.sql, ctx: ctx };
  }

  // list options from __meta; fk options from the ref table via the page bundle (truth-bound).
  // rec (§P3) = the row under edit, the window context the @token@ feed reads. opts.valRuleOnly re-runs ONLY
  // the val-rule'd fk pickers (a dependent lookup refresh, e.g. C_BPartner_ID → C_BPartner_Location_ID) —
  // a full re-run would reset every list select back to its render-time data-cur and lose the user's choice.
  // Display column of a table lookup. Name when the table has one (unchanged); else the table's FIRST IsIdentifier column by SeqNo (MLookupFactory.getLookup_TableDir: the identifiers ARE the label —
  // C_Currency shows ISO_Code "USD", not its id); else DocumentNo; else the key.
  function refNameCol(db, t, pk) {
    if (recHasCol(db, t, 'name')) return 'name';
    try {
      var r = db.exec("SELECT c.columnname FROM ad_column c JOIN ad_table tb ON tb.ad_table_id=c.ad_table_id WHERE lower(tb.tablename)=lower('" + String(t).replace(/'/g, '') + "') AND c.isidentifier='Y' AND c.isactive='Y' ORDER BY c.seqno");
      if (r.length) { for (var i = 0; i < r[0].values.length; i++) { var cn = String(r[0].values[i][0]); if (recHasCol(db, t, cn.toLowerCase())) return cn.toLowerCase(); } }
    } catch (e) { /* no dictionary in this bundle -> old fallback */ }
    return recHasCol(db, t, 'documentno') ? 'documentno' : pk;
  }
  // _withTip(db, tables, fn) — fn reads the written tables (null = every one) folded with this session's rows. It runs INSIDE a callout or a save as well, whose shadows must stand: only what is not shadowed yet is added and dropped again.
  function _withTip(db, tables, fn) {
    var want = LC.SIDE ? _sideTables(LC.SIDE) : [], on = {}; if (tables) want = want.filter(function (t) { return tables.indexOf(String(t).toLowerCase()) >= 0; });
    if (want.length) { var h = db.exec("SELECT lower(name) FROM sqlite_temp_master WHERE type='table'"); if (h.length) h[0].values.forEach(function (r) { on[r[0]] = 1; }); want = want.filter(function (t) { return !on[String(t).toLowerCase()]; }); }
    var sh = want.length ? _tipShadowOn(db, want) : [];
    try { return fn(); } finally { _tipShadowOff(db, sh); }
  }
  // _lookupOf(db, f) — the field's own lookup { table, key, expr } (ADData.lookupInfo = MLookupFactory); _lookupLabels — its rows' texts, read over the signed tip so a record of this session resolves.
  //   No dictionary in this bundle -> null / {} and the caller shows the name column.
  function _lookupOf(db, f) { var A = global.ADData; return A && A.lookupInfo ? A.lookupInfo(db, f.col, f.displaytype || 19, f.refvalueid) : null; }
  function _lookupLabels(db, f, info, ids) {
    if (!info || !ids.length) return {}; var out = _withTip(db, info.tables, function () { return global.ADData.lookupTexts(db, info, ids); });
    if (Number(f.displaytype) === 30) Object.keys(out).forEach(function (k) { out[k] = out[k].replace(/^_/, ''); });   // WSearchEditor.setValue :320-326
    return out;
  }
  // the text of one value of a field's own lookup, for an option added outside the list
  function _fkText(e, col, v) { var f = ((e && e.fields) || []).filter(function (x) { return String(x.col).toLowerCase() === String(col).toLowerCase(); })[0], t = ''; if (f && f.type === 'fk' && typeof withBundle === 'function') withBundle(function (db) { t = _lookupLabels(db, f, _lookupOf(db, f), [v])[String(v)] || ''; }); return t; }
  function populateRefs(e, rec, opts) {
    var only = !!(opts && opts.valRuleOnly);
    (e.fields || []).forEach(function (f) {
      if (only && !(f.type === 'fk' && f.valruleid != null && !f.readonly)) return;
      var el = fhost.querySelector('[data-col="' + f.col + '"]'); if (!el || el.tagName !== 'SELECT') return;
      if (f.type === 'list') {
        // W-CRUD-DOCSTATUS render arm: the record's CURRENT value must render SELECTED (pre-fix the select
        // landed on the first __meta key → a CO order silently read back as DR).
        // §P2 (W-PARITY-REFLIST): an AD-folded List carries its own ORDERED AD_Ref_List set (f.optionList);
        // the curated __meta map is the legacy source. A blank leading option is offered when the field is not
        // mandatory OR has no value yet (MLookup adds "" for non-mandatory; an empty mandatory field must read
        // '' so the validator reports `required` instead of silently persisting the first option).
        var opts = f.optionList || (STORE && STORE.__meta && STORE.__meta[f.ref]) || {}; var cur = el.getAttribute('data-cur') || '';
        // §P8 P8.5 (ERP_IDEMPIERE_UX_PARITY.md §P8-SPEC — W-PARITY-REFTABLE): a LIST can carry an AD_Val_Rule
        // too, and iDempiere appends it to the AD_Ref_List query exactly as it does for a table lookup
        // (MLookupFactory.getLookup_List: the rule's Code IS the lookup's ValidationCode). Measured: `trxtype`
        // on tab 330 (ref 17, AD_Val_Rule 200012 `AD_Ref_List.Value NOT IN ('A','F')`) is the one val-ruled
        // list on the five document tabs, and it BITES 6 options → 4. Filtered through the SAME shipped engine
        // (ad_valrule.js over the AD_Ref_List rows) — no second evaluator. A clause the engine cannot apply
        // DEGRADES to the unfiltered set and says so, never silently narrows.
        var listVr = null;
        if (f.valruleid != null && Array.isArray(f.optionList) && f.optionList.length && typeof withBundle === 'function') {
          withBundle(function (ldb) {
            if (!ldb) return;
            listVr = _valRuleListFilter(ldb, f);
            if (listVr && listVr.verdict === 'applied') {
              var keepSet = listVr.admitted;
              var kept = f.optionList.filter(function (o) { return Object.prototype.hasOwnProperty.call(keepSet, String(o.value)); });
              if (kept.length) {
                opts = {}; kept.forEach(function (o) { opts[o.value] = o.name; });
                // P8.6 — validateField reads the SAME map the picker was built from, so the OFFERED set and
                // the ACCEPTED set are one set by construction (the §P3.6 invariant, extended to lists).
                f.options = opts;
              }
            }
          });
          console.log('§REFLIST-VALRULE col=' + f.col + ' vr=' + f.valruleid +
                      ' before=' + f.optionList.length + ' after=' + Object.keys(opts).length +
                      ' verdict=' + (listVr ? listVr.verdict : 'no-engine'));
        }
        var lo = CORE.listOptions(opts, cur);
        var blank = (!f.required || cur === '') ? '<option value=""' + (cur === '' ? ' selected' : '') + '></option>' : '';
        el.innerHTML = blank + lo.map(function (o) { return '<option value="' + esc(o.value) + '"' + (o.selected ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('');
        var sel = lo.filter(function (o) { return o.selected; }).map(function (o) { return o.value; })[0];
        if (f.optionList) console.log('§REFLIST col=' + f.col + ' refId=' + f.refListId + ' options=' + f.optionList.length + ' cur="' + cur + '" selected="' + (sel || (cur === '' ? '(blank)' : '(first)')) + '" source=AD_Ref_List');
        console.log('§CRUD-LIST col=' + f.col + ' cur="' + cur + '" options=' + lo.length + ' selected="' + (sel || (blank ? '(blank)' : '(first)')) + '"');
      } else if (f.type === 'fk' && typeof withBundle === 'function') {
        var keep = el.value;
        // A read-only fk, or the child tab's parent LINK (§GT, _inlineSeed), keeps its value verbatim: the list below reads the
        //   base table only and cannot hold a session-created parent (synthetic negative pk).
        if (f.readonly || (_inlineSeed && _inlineSeed[f.col] != null && String(_inlineSeed[f.col]) === String(keep))) {
          if (keep === '' || keep == null) return;
          withBundle(function (db) {
            try {
              var info = _lookupOf(db, f), label = _lookupLabels(db, f, info, [keep])[String(keep)];
              if (!info) { var t = f.ref, pk = f.refkey || (t + '_id'), res = db.exec('SELECT ' + refNameCol(db, t, pk) + ' FROM ' + t + ' WHERE ' + pk + '=' + _keyLit(keep)); label = res.length && res[0].values.length ? res[0].values[0][0] : null; }
              if (label == null) label = '';   // a key the table does not hold shows nothing (WTableDirEditor / WSearchEditor.setValue)
              el.innerHTML = '<option value="' + esc(keep) + '" selected>' + esc(label) + '</option>';
            } catch (er) {}
          });
          return;
        }
        withBundle(function (db) {
          var _shadows = [];
          try {
            // §P8 P8.4 (W-PARITY-REFTABLE): the pk is the AD_Ref_Table AD_Key when there is one
            // (MLookupFactory.getLookup_Table), else the TableDIR convention.
            var info = _lookupOf(db, f); if (info && info.table.toLowerCase() !== f.ref) { f.ref = info.table.toLowerCase(); f.refkey = info.key.toLowerCase(); }   // MQuery.getZoomTableName: a column not called after its table
            var t = f.ref, pk = f.refkey || (t + '_id'), nameCol = refNameCol(db, t, pk);
            // ── §P3 (§P3-SPEC P3.4 — W-PARITY-VALRULE): narrow the candidate set to exactly the rows this
            // column's AD_Val_Rule admits. MLookupFactory.java:122-125 — the rule's Code IS the lookup's
            // ValidationCode, appended to the lookup query; that is all this does.
            var vr = _valRuleFilter(db, f, e, rec), where = '', noRows = false, before = null, admitted = null;
            // §P8 P8.4 — AD_Ref_Table.WhereClause is a SECOND narrowing iDempiere appends to the lookup query,
            // independent of AD_Val_Rule (ref 190 → AD_User restricted to IsSalesRep='Y' partners; ref 138 →
            // non-summary active partners; ref 130 → AD_Org <> 0). Substituted through the SAME engine as the
            // val rule (AdValRule.substitute — ONE owner, no second substituter); an unresolved @token@ empties
            // the clause exactly as Env.java:1641-1645 + MLookup.java:1128-1140 say, and we then decline to
            // apply it rather than invent a narrowing.
            var refWhere = null, refWhereState = 'none';
            if (f.refwhere) {
              refWhereState = 'unresolved';
              try {
                var VRe = global.AdValRule;
                if (VRe && typeof VRe.substitute === 'function') {
                  var sub = VRe.substitute(String(f.refwhere), _valRuleCtx(String(f.refwhere), e, rec));
                  var subSql = (sub && sub.sql != null) ? sub.sql : (typeof sub === 'string' ? sub : null);
                  var unresolved = sub && sub.unresolved && sub.unresolved.length;
                  if (subSql && String(subSql).trim() !== '' && !unresolved) { refWhere = subSql; refWhereState = 'applied'; }
                } else if (String(f.refwhere).indexOf('@') < 0) { refWhere = String(f.refwhere); refWhereState = 'applied'; }
              } catch (eRw) { refWhereState = 'error'; }
              if (!refWhere && String(f.refwhere).indexOf('@') < 0) { refWhere = String(f.refwhere); refWhereState = 'applied'; }
            }
            _shadows = _fkShadows(db, [vr && vr.sql, refWhere], t);   // §LOOKUP-IDLAW: sub-selects of the rule see the op-log rows too
            var andRef = function (clause) {
              if (!refWhere) return clause;
              return clause ? '(' + clause + ') AND (' + refWhere + ')' : refWhere;
            };
            if (vr) {
              try { var bq = db.exec('SELECT COUNT(*) FROM ' + t); before = bq.length ? bq[0].values[0][0] : null; } catch (eb) {}
              if (vr.verdict === 'applied') where = ' WHERE (' + andRef(vr.sql) + ')';
              // E3 — an unresolved @token@ CLEARS the lookup (MLookup.java:1128-1140, "Loader NOT Validated").
              // iDempiere shows NO rows here; it does not silently show all of them. Matching that IS the item.
              else if (vr.verdict === 'unresolved-tokens') noRows = true;
              // any other verdict (empty/unsafe/sql-token/no-bound-table/engine-error) is OUR interpreter's
              // limit, not iDempiere's verdict — degrade to the UNFILTERED picker and say so in the log, rather
              // than hiding rows iDempiere does show. Named, never silent.
            }
            if (!vr && refWhere) where = ' WHERE (' + refWhere + ')';
            // FS-5 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2d — Witness: W-ERP-FIRST-SETUP S14).
            // Every iDempiere table lookup runs MRole.addAccessSQL (MLookupFactory.java:270,626,902), which ANDs
            // getClientWhere(rw=false) (MRole.java:2120-2124): AD_Client_ID IN (0,<client>), or AD_Client_ID=0 for
            // the System client (MRole.java:1110-1117), and getOrgWhere(false) (MRole.java:1192-1230) = the host's role org list (§GT).
            // The SAME clause narrows the offered SELECT and the admitted set (§P3.6: one set by construction).
            var accCli = (global.APP && global.APP.clientId != null && String(global.APP.clientId) !== '') ? Number(global.APP.clientId) : null;
            var acc = (accCli != null && !isNaN(accCli) && recHasCol(db, t, 'ad_client_id'))
              ? (accCli === 0 ? 'ad_client_id=0' : 'ad_client_id IN (0,' + accCli + ')') : null;
            var accOrg = global.APP && global.APP.roleOrgWhere;
            if (accOrg && recHasCol(db, t, 'ad_org_id')) acc = acc ? acc + ' AND ' + accOrg : accOrg;
            if (acc) where = where ? where + ' AND (' + acc + ')' : ' WHERE (' + acc + ')';
            // §FKFOLD — query the TIP-FOLDED row set, so a row the user just created is offerable.
            var src = _fkFoldSource(db, t, pk);
            var res = [];
            if (!noRows) {
              try { res = db.exec('SELECT ' + pk + ',' + nameCol + ' FROM ' + src + where + ' ORDER BY ' + pk + ' LIMIT 200'); }
              catch (ew) {                                    // a clause naming a column this narrower seed lacks
                if (vr) vr.verdict = 'where-failed:' + String((ew && ew.message) || ew).slice(0, 60); _lookupSevere(f, e && e.key, ew);
                where = ''; res = db.exec('SELECT ' + pk + ',' + nameCol + ' FROM ' + src + ' ORDER BY ' + pk + ' LIMIT 200');
              }
            }
            // f.admitted — the UNLIMITED admitted id-set, so validateField (P3.6) still rejects an excluded row
            // when a legal one sorts past the picker's LIMIT 200. Same clause, so the OFFERED set and the
            // ACCEPTED set are one set by construction and cannot drift apart.
            if (vr && vr.verdict === 'applied') {
              try {
                // the ADMITTED set must come from the SAME source as the OFFERED set, or §P3.6's
                // "one set by construction" invariant breaks the moment a folded row is offered.
                var ar = db.exec('SELECT ' + pk + ' FROM ' + src + ' WHERE (' + andRef(vr.sql) + ')' + (acc ? ' AND (' + acc + ')' : '')), am = {};
                if (ar.length) ar[0].values.forEach(function (r) { am[String(r[0])] = 1; });
                admitted = am;
              } catch (ea) {}
            } else if (noRows) admitted = {};                 // nothing is admitted while the lookup is not validated
            else if (acc && where) {                          // FS-5: no val rule, but the access clause still bounds
              try {                                           // what validateField may accept — same WHERE as offered
                var ar2 = db.exec('SELECT ' + pk + ' FROM ' + src + where), am2 = {};
                if (ar2.length) ar2[0].values.forEach(function (r) { am2[String(r[0])] = 1; });
                admitted = am2;
              } catch (ea2) {}
            }
            if (acc) console.log('§FK-ACCESS col=' + f.col + ' table=' + t + ' client=' + accCli + ' clause="' + acc + '" admitted=' +
              (admitted ? Object.keys(admitted).length : 'n/a') + ' (MRole.addAccessSQL via MLookupFactory.java:270)');
            f.admitted = admitted;
            var rows = res.length ? res[0].values : [];
            // §P2/§P1 (§IMPL F5), PRESERVED and strengthened: a lookup ALWAYS offers an empty choice when the
            // field is not mandatory, has no value yet, OR its current value is not in the offered set — pre-fix
            // an empty fk landed on row 1 and cleanVals persisted it on CREATE (harmless at 8 curated fields,
            // catastrophic at 81: a payment against the first invoice/charge/project…). Filtering can now make a
            // previously-shown value unmatched, so that third case must offer the blank too, never fall to row 1.
            var kEmpty = (keep === '' || keep == null);
            var hasKeep = !kEmpty && rows.some(function (r) { return String(r[0]) === String(keep); });
            // the STORED value of an existing record stays the value whatever the list holds (WTableDirEditor.refreshList :570-585 appends lookup.getDirect); a changed parent clears it (_coLookupReset)
            if (!kEmpty && !hasKeep && rec && String(rec[f.col] == null ? '' : rec[f.col]) === String(keep)) { rows = rows.concat([[isFinite(Number(keep)) ? Number(keep) : keep, null]]); hasKeep = true; }
            // an ADMITTED value past the picker's LIMIT 200 is still a valid value (MLookup holds the whole validated set) —
            //   keep it offered and selected rather than blank it (GL_Journal C_Period_ID 200170 sorts after the first 200 periods)
            if (!kEmpty && !hasKeep && admitted && Object.prototype.hasOwnProperty.call(admitted, String(keep))) {
              try { var kr = db.exec('SELECT ' + pk + ',' + nameCol + ' FROM ' + src + ' WHERE ' + pk + '=' + _keyLit(keep)); if (kr.length && kr[0].values.length) { rows = rows.concat(kr[0].values); hasKeep = true; } } catch (ek) {}
            }
            var blankSel = (kEmpty || !hasKeep);
            var blankFk = (!f.required || blankSel) ? '<option value=""' + (blankSel ? ' selected' : '') + '></option>' : '';
            if (f.refsource) console.log('§REFTABLE col=' + f.col + ' src=' + f.refsource + ' table=' + t + ' key=' + pk +
              ' refWhere=' + refWhereState + ' rows=' + (res.length ? res[0].values.length : 0));
            if (vr) console.log('§VALRULE col=' + f.col + ' vr=' + vr.id + ' rule="' + (vr.name || '') + '" table=' + t +
              ' before=' + before + ' after=' + (admitted ? Object.keys(admitted).length : (noRows ? 0 : before)) +
              ' offered=' + rows.length + ' verdict=' + vr.verdict +
              (vr.unresolved && vr.unresolved.length ? ' unresolved=[' + vr.unresolved.join(',') + ']' : '') +
              ' ctx=' + JSON.stringify(vr.ctx || {}) + ' kept=' + (hasKeep ? keep : '(blank)'));
            // FS-12 (§FS2j): a value the lookup does NOT contain is set to null — GridField.validateValue :1266-1278
            // (a stage-5 #default such as a BP's M_PriceList_ID = the setup list, which val rule 'IsSOPriceList=Y' excludes).
            if (!rows.length && !kEmpty && vr && vr.verdict === 'applied' && admitted && !admitted[String(keep)]) {
              el.innerHTML = '<option value="" selected></option>';
              console.log('§FK-INVALID-VALUE col=' + f.col + ' value=' + keep + ' admitted=0 → null (GridField.validateValue :1266-1278)');
              return;
            }
            if (!rows.length && !noRows) return;              // no data at all → leave the raw-value option as-is
            _tipShadowOff(db, _shadows); _shadows = [];
            var texts = _lookupLabels(db, f, info, rows.map(function (r) { return r[0]; })), items = rows.map(function (r) { var x = texts[String(r[0])]; return { k: r[0], t: x != null ? x : info || r[1] == null ? '' : String(r[1]) }; });
            items = items.filter(function (o) { return !/^~[^]*~$/.test(o.t) || String(o.k) === String(keep); });   // an inactive row is offered only while it is the value (MLookup.getData onlyActive)
            if (!f.reforder) items.sort(function (a, b) { return a.t.localeCompare(b.t, 'en'); });                    // ORDER BY 3 = the text (MLookupFactory :876)
            el.innerHTML = blankFk + items.map(function (o) { return '<option value="' + esc(o.k) + '"' + (String(o.k) === String(keep) ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('');
          } catch (er) {} finally { _tipShadowOff(db, _shadows); }
        });
      }
    });
  }
  // ── §FKFOLD (prompts/ERP_FK_PICKER_SIDECAR.md) — Witness: W-FK-PICKER-SIDECAR ────────────────────────
  // _fkFoldSource(db, t, pk) — the table name the FK picker should QUERY.
  // The picker's candidate SELECT runs against the raw bundle, so a row the user just created (sidecar-only,
  // negative pk) can never be offered. This file already documents that for the READ-ONLY parent-FK case
  // (§ORDERLINE-PARENT-FK above: "the full LIST query below is scoped to the raw base table and can NEVER
  // include a synthetic/overlay-only row"); the EDITABLE case was still raw-only, and an AD_Val_Rule makes
  // it fatal rather than merely incomplete. MEASURED on the P2P lane's own witness:
  //   §VALRULE col=c_orderline_id vr=203 rule="C_OrderLine of Order" table=c_orderline
  //            before=117 after=0 offered=0 verdict=applied ctx={"C_Order_ID":-1}
  // — the rule correctly filters to the order the user is receiving against, that order is the one they
  // just created, and the bundle has no such row, so the picker is EMPTY and the receipt line cannot be
  // linked at all. Create a PO → receive against it → the PO-line picker offers nothing.
  //
  // Fix: when (and only when) the sidecar carries CRUD ops for this table, materialise CORE.listTip's
  // FOLDED rows into a TEMP table and point the SAME query — same val-rule SQL, same refWhere, same LIMIT —
  // at that instead. One code path, one predicate; creates/updates/tombstones all honoured because listTip
  // already folds them. No sidecar ops for the table ⇒ returns `t` unchanged and costs one indexed query,
  // so the overwhelmingly common case is byte-identical to before.
  var FKFOLD_TMP = '__fk_fold';
  //   M_PriceList_Version WHERE ...)>0`). Legacy runs it over the whole database; here only the picker's own table was folded (_fkFoldSource), so a sub-select could not see a row made
  //   through the op log (synthetic negative pk) and the rule admitted nothing: the Price List of a migrated tenant offered 0 rows. The tables the SQL names in FROM/JOIN are shadowed by
  //   their folded rows for the length of the lookup with the ONE existing tip-shadow (_tipShadowOn: temp tables + views, dropped by _tipShadowOff). No table list.
  function _fkShadows(db, sqls, t) {
    if (global.__fkNoShadow) return [];   // witness mutant only (witness_lookup_idlaw): the old lookup, only the picker's own table folded
    var names = [], seen = {}; seen[String(t).toLowerCase()] = 1;
    (sqls || []).forEach(function (q) { if (q) String(q).replace(/\b(?:FROM|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)/gi, function (m, nm) { var k = nm.toLowerCase(); if (!seen[k]) { seen[k] = 1; names.push(k); } return m; }); });
    var done = names.length ? _tipShadowOn(db, names) : [];
    if (done.length) console.log('§FKSHADOW lookup of ' + t + ' reads [' + done.join(',') + '] folded with the op log');
    return done;
  }
  function _fkFoldSource(db, t, pk) {
    var sdb = LC.SIDE;                                   // sync handle; null before hydration → degrade to raw
    if (!sdb || !CORE || typeof CORE.listTip !== 'function') return t;
    if (!_sidecarTouches(sdb, t)) return t;           // nothing overlay-side for this table → nothing to fold
    try {
      var baseRes = db.exec('SELECT * FROM ' + t);
      if (!baseRes.length) return t;
      var cols = baseRes[0].columns, base = baseRes[0].values.map(function (v) {
        var o = {}; cols.forEach(function (c, i) { o[c] = v[i]; }); return o;
      });
      var folded = CORE.listTip(sdb, t, pk, base, null);
      var rows = (folded && folded.rows) || base;
      // Rebuild the temp table from the REAL schema, never `AS SELECT … WHERE 0`: that form gives every
      // column NO declared type, i.e. BLOB affinity, and a val rule comparing an INTEGER key against a
      // substituted string ('-1') then stops matching rows the base table would have matched. Measured:
      // with `AS SELECT` the fold contained the row (folded=118 created=1) and the rule STILL returned
      // after=0 offered=0. PRAGMA table_info gives back the declared types, so affinity is preserved.
      var ti = db.exec('PRAGMA table_info(' + t + ')');
      if (!ti.length || !ti[0].values.length) return t;
      var decl = ti[0].values.map(function (r) { return '"' + r[1] + '" ' + (r[2] || ''); }).join(',');   // §TIPREAD: quoted (keyword-named column)
      db.run('DROP TABLE IF EXISTS ' + FKFOLD_TMP);
      db.run('CREATE TEMP TABLE ' + FKFOLD_TMP + ' (' + decl + ')');
      var ph = cols.map(function () { return '?'; }).join(',');
      var ins = 'INSERT INTO ' + FKFOLD_TMP + ' (' + cols.map(function (c) { return '"' + c + '"'; }).join(',') + ') VALUES (' + ph + ')';
      // CASE-INSENSITIVE COLUMN BIND. `cols` are the BUNDLE's column names, which carry the AD's own
      // CamelCase (C_OrderLine_ID); a listTip-created row's keys are the op's lowercase field names
      // (c_orderline_id). A direct r[c] lookup therefore binds NULL for EVERY column of a folded row —
      // measured: the folded row landed as [null,"null",null,"null"] while the JS row read
      // c_orderline_id=-2 c_order_id=-1, so the row was present and yet matched no predicate.
      // Base rows were unaffected (they are built from these same `cols`), which is exactly why the
      // count looked right — inserted=118, tableCount=118 — while the fold did nothing.
      var st = db.prepare(ins), okN = 0, badN = 0, firstErr = null;
      rows.forEach(function (r) {
        var lower = {}; for (var k in r) if (Object.prototype.hasOwnProperty.call(r, k)) lower[String(k).toLowerCase()] = r[k];
        try {
          st.run(cols.map(function (c) {
            var v = (r[c] !== undefined) ? r[c] : lower[String(c).toLowerCase()];
            return (v === undefined || v === null) ? null : v;
          }));
          okN++;
        } catch (ei) { badN++; if (!firstErr) firstErr = (ei && ei.message) || String(ei); }
      });
      st.free();
      if (badN) console.log('§FKFOLD-INS table=' + t + ' inserted=' + okN + ' FAILED=' + badN + ' firstErr=' + firstErr);
      // ALIAS IT BACK TO `t`. An AD_Val_Rule's Code is real iDempiere SQL and is routinely
      // TABLE-QUALIFIED (vr 203 is literally `C_OrderLine.C_Order_ID=@C_Order_ID@`), so a bare temp-table
      // name makes the qualifier unresolvable and the whole rule degrades to unfiltered. Measured, by the
      // app's own log, on the first run of this fix:
      //   §VALRULE … offered=118 verdict=where-failed:no such column: C_OrderLine.C_Order_ID
      // — i.e. it silently OFFERED all 117 unrelated lines. Aliasing keeps every qualifier resolving
      // (SQLite identifiers are case-insensitive, so `C_OrderLine.` binds to the alias).
      var srcExpr = FKFOLD_TMP + ' AS ' + t;
      console.log('§FKFOLD table=' + t + ' base=' + base.length + ' folded=' + rows.length +
                  ' created=' + ((folded && folded.created) || []).length +
                  ' hidden=' + ((folded && folded.hidden) || []).length + ' source=' + srcExpr);
      return srcExpr;
    } catch (e) {
      console.log('§FKFOLD table=' + t + ' FAILED ' + ((e && e.message) || e) + ' → raw bundle (never worse than before)');
      try { db.run('DROP TABLE IF EXISTS ' + FKFOLD_TMP); } catch (e2) {}
      return t;
    }
  }
  function _keyLit(v) { return /^-?\d+$/.test(String(v)) ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; }
  function recHasCol(db, t, c) { try { var pr = db.exec('PRAGMA table_info(' + t + ')'); return pr.length && pr[0].values.some(function (v) { return String(v[1]).toLowerCase() === c; }); } catch (e) { return false; } }

  function gatherVals(e) {
    var vals = {};
    (e.fields || []).forEach(function (f) { var el = fhost.querySelector('[data-col="' + f.col + '"]'); vals[f.col] = el ? _getVal(el) : ''; });
    return vals;
  }
  // §P1 P1.4 / §P5 (ERP_IDEMPIERE_UX_PARITY.md §IMPL F4 — Witness: W-PARITY-FIELDSET): SEQUENCE INVERTED
  // 2026-09-02 — beforeSave hooks FIRST, then the field validator over the derived row. iDempiere's mandatory
  // check (GridTable.dataSave:1647-1650 → getMandatory:1973-2001, "FillMandatory") runs over a row that dataNew's
  // defaults and the callouts have already filled; this stack's equivalents of those fills are the faithful
  // M*.beforeSave ports (ad_modelval.js — C_DocTypeTarget/C_BPartner_Location/SalesRep/C_PaymentTerm/C_Currency/
  // M_Warehouse). With the full AD field set live (§P1) those columns are visible + mandatory, so the validator
  // must see what the engine derives — the validator itself is unchanged and still runs over EVERY field.
  // §GT (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §GT.2 — W-GRIDTAB-LIVE): saveInline(cb) — the host's
  //   AbstractADWindowContent.onSave0 seam (Z :2927-2945): run the inline form's Save and report the OUTCOME, so a tab change /
  //   record navigation can proceed only on success and stay put on a REJECT (the save error is already on the form).
  //   cb({ ok, reason, error, op_type, createdId }) — createdId = the exact synthetic pk (-opId) listTip gives the new row.
  var _saveWaiter = null, _saveWaiterT = null;
  function _settleSave(res) {
    var w = _saveWaiter; if (!w) return;
    _saveWaiter = null; if (_saveWaiterT) { clearTimeout(_saveWaiterT); _saveWaiterT = null; }
    console.log('§GT-SAVE result ok=' + !!res.ok + (res.reason ? ' reason=' + res.reason : '') + (res.createdId != null ? ' createdId=' + res.createdId : '') + (res.error ? ' error="' + String(res.error).slice(0, 120) + '"' : ''));
    try { w(res); } catch (e) {}
  }
  function saveInline(cb) {
    var b = _inlineHost ? _inlineHost.querySelector('.ic-vb[data-v="save"]') : null;
    if (!b || !_formCtx) { cb({ ok: true, reason: 'no-open-form' }); return; }
    if (_saveWaiter) _settleSave({ ok: false, reason: 'superseded' });
    _saveWaiter = cb;
    _saveWaiterT = setTimeout(function () { _settleSave({ ok: false, reason: 'timeout' }); }, 15000);
    var v = _formCtx.verb, e = _formCtx.e, id = _formCtx.id;
    saveForm(v, e, v === 'create' ? null : (_inlineBaseline || _formCtx.baseline), id);   // the SAME call the inline Save button makes
  }
  // §SAVE-PREVIEW (bim-compiler prompts/ERP_FRIENDLY_OPS_LENS.md §16 FO-M1): previewInline(cb) runs the SAME saveForm chain as Save (beforeSave hooks, derived
  //   values, validation, buildOp) and stops before applyOp: the model's afterSave runs in a transaction that is never committed (_modelAfterSave), so nothing is
  //   sealed and no DocumentNo is allocated (commitCrud does that, and it is not reached). cb({ ok, preview, op, ops, refusal | reason, error }).
  var _previewMode = false;
  function previewInline(cb) {
    var b = _inlineHost ? _inlineHost.querySelector('.ic-vb[data-v="save"]') : null;
    if (!b || !_formCtx) { cb({ ok: false, reason: 'no-open-form' }); return; }
    if (_saveWaiter) _settleSave({ ok: false, reason: 'superseded' });
    _previewMode = true;
    _saveWaiter = function (res) { _previewMode = false; cb(res); };
    _saveWaiterT = setTimeout(function () { _settleSave({ ok: false, reason: 'timeout' }); }, 15000);
    var v = _formCtx.verb, e = _formCtx.e, id = _formCtx.id;
    saveForm(v, e, v === 'create' ? null : (_inlineBaseline || _formCtx.baseline), id);
  }
  function _previewRun(op0) {
    // Save allocates the DocumentNo BEFORE the model's afterSave runs (commitCrud -> _allocDocNo -> _commitCrudSealed), and children copy it (e.g. PP_MRP.Name);
    //   the preview gets that same number from the NON-consuming _previewDocNo, on a copy of the op, so what it shows is what Save writes.
    var op = JSON.parse(JSON.stringify(op0));
    if (op.op_type === 'CRUD_CREATE' && op.fields) {
      var dk = Object.keys(op.fields).filter(function (k) { return k.toLowerCase() === 'documentno'; })[0], cur = dk ? op.fields[dk] : null;
      if (cur == null || cur === '' || _previewIssued[String(cur)] || /^<.*>$/.test(String(cur))) { var pdn = _previewDocNo(op.table, op.fields); if (pdn != null) op.fields[dk || 'documentno'] = pdn; }
    }
    withSidecar(function (db) {
      _modelAfterSave(op, db, function (ops, refusal) {
        var tables = (ops || []).reduce(function (m, x) { m[x.table] = (m[x.table] || 0) + 1; return m; }, {});
        console.log('§SAVE-PREVIEW table=' + op.table + ' op=' + op.op_type + ' ok=' + (refusal ? 'N refused="' + String(refusal).slice(0, 160) + '"' : 'Y') + ' ops=' + (ops || []).length + ' tables=' + JSON.stringify(tables) + ' (nothing committed)');
        _settleSave(refusal ? { ok: false, preview: true, op: op, ops: [], refusal: refusal, reason: 'refused', error: refusal } : { ok: true, preview: true, op: op, ops: ops || [] });
      });
    });
  }
  function saveForm(verb, e, orig, id) {
    var _ownHost = _inlineHost;   // the hooks below may answer later: the save ends on the editor it began on
    var vals = gatherVals(e);
    var _cx = _coExtras(e); Object.keys(_cx).forEach(function (c) { if (!Object.prototype.hasOwnProperty.call(vals, c)) vals[c] = _cx[c]; });   // §CP callout-set columns with no form field
    if (verb === 'create' && _inlineHost && _inlineSeed) Object.keys(_inlineSeed).forEach(function (k) { if (vals[k] == null || vals[k] === '') vals[k] = _inlineSeed[k]; });
    Array.prototype.forEach.call(fhost.querySelectorAll('.cfe'), function (s) { s.textContent = ''; });
    var typedCols = Object.keys(vals).filter(function (c) { return vals[c] != null && String(vals[c]).trim() !== ''; });
    // §AD-MODELVAL-LIVE (UI_UNPARK_RESUME.md B-3) — fire the PROVEN beforeSave hook engine (ad_modelval.js,
    // W-*-SAVE: faithful M*.beforeSave ports): a hook REJECT blocks the save with the hook's error string;
    // hook-DERIVED values fill the form/op (the info.derived seam) BEFORE the field-level checks (see above).
    fireBeforeSaveHooks(e, vals, orig, function (mv) {
      if (_ownHost) _useHost(_ownHost);
      if (mv && !mv.ok) {
        var rt = _refusalText(), s0 = fhost.querySelector('.cfe');                                   // §D12.3 P1: legacy's status line when the model saved its error (GridTable.dataSavePO)
        if (rt) { if (s0) s0.textContent = ''; _statusLineError(rt); toast(rt); }
        else { if (s0) s0.textContent = mv.blocked + ': ' + mv.error; toast('Save rejected — ' + mv.error); }   // a refusal whose port saves no error yet keeps today's text (stated)
        console.log('§AD-MODELVAL-LIVE table=' + e.key + ' verb=' + verb + ' hook=' + mv.blocked + ' verdict=REJECT error="' + mv.error + '"');
        _settleSave({ ok: false, reason: 'modelval', error: mv.blocked + ': ' + mv.error });
        return;
      }
      var derivedCols = [], appliedCols = [];
      if (mv && mv.derived && Object.keys(mv.derived).length) {
        Object.keys(mv.derived).forEach(function (c) {
          var inEl = fhost.querySelector('[data-col="' + c + '"]');
          if (inEl) _setVal(inEl, mv.derived[c]);
          // a hook-derived value rides the op when it maps to a form field/val; on CREATE, a beforeSave-filled
          // MANDATORY default that has NO visible field (e.g. M_Warehouse_ID defaulted from session context) must
          // STILL persist on the new row — iDempiere saves what beforeSave derived. (UPDATE keeps the tight guard.)
          if (Object.prototype.hasOwnProperty.call(vals, c) || (e.fields || []).some(function (f) { return f.col === c; }) || verb === 'create') {
            vals[c] = mv.derived[c]; appliedCols.push(c);
            if (mv.derived[c] != null && String(mv.derived[c]).trim() !== '' && typedCols.indexOf(c) < 0) derivedCols.push(c);
          }
        });
        console.log('§AD-MODELVAL-LIVE table=' + e.key + ' verb=' + verb + ' verdict=OK derived=' + JSON.stringify(mv.derived) + ' fired=' + mv.fired);
      } else if (mv) {
        console.log('§AD-MODELVAL-LIVE table=' + e.key + ' verb=' + verb + ' verdict=OK fired=' + mv.fired);
      }
      // The validator judges the USER's row: an engine-derived value is not a user edit, so a derived column is
      // folded into the comparison baseline (unchanged → skipped, exactly like an untouched field). Without this
      // a derivation onto an AD-read-only column (MOrder.currencyFromPriceList → C_Currency_ID, IsReadOnly=Y)
      // read as a forbidden edit and REJECTED every Sales Order create (found by the O2C regression run).
      var origV = orig;
      if (orig && appliedCols.length) { origV = {}; var ok0; for (ok0 in orig) origV[ok0] = orig[ok0]; appliedCols.forEach(function (c) { origV[c] = vals[c]; }); }
      // §P7 P7.4 — the SAME rule on a CREATE, where `orig` is now null (the whole new row is checked). A
      // hook-derived value is written by the MODEL layer (MOrder.setBPartner → set_Value), never through the
      // grid — iDempiere's lookup validation (GridField.validateValueNoDirect:1141-1229) runs at dataNew /
      // setValue time on GRID values and never re-inspects what beforeSave wrote afterwards. So a derived
      // column is folded into the baseline here too: `orig === val` → unchanged → skipped, exactly as on an
      // update, while EVERY other column still sees `orig === undefined` → fully checked (crud_core.js:126).
      // Without this the create check rejected MOrder.billDefaults' own Bill_Location_ID as
      // `valrule:not-admitted` — the derived id is legal for the model and simply is not in the picker's set.
      // Only a NON-EMPTY derivation is folded in: a hook that derived nothing must still let `required` fire.
      else if (!orig && appliedCols.length) {
        origV = {};
        appliedCols.forEach(function (c) { if (vals[c] != null && String(vals[c]).trim() !== '') origV[c] = vals[c]; });
        if (!Object.keys(origV).length) origV = null;
      }
      var res = CORE.validate(STORE, e, vals, origV);
      // §PARITY-MANDATORY — the §P5 consequence made witnessable: which required fields the user typed, which the
      // engine derived (iDempiere's defaults/callouts equivalent), and which are still missing (→ REJECT required).
      var recNow = {}, kk; if (orig) for (kk in orig) recNow[kk] = orig[kk]; for (kk in vals) recNow[kk] = vals[kk];
      var reqCols = (e.fields || []).filter(function (f) { var ef = CORE.effectiveFlags(f, recNow, recNow); return ef.visible && !ef.readonly && ef.required; }).map(function (f) { return f.col; });
      var missing = res.errors.filter(function (er) { return er.why === 'required'; }).map(function (er) { return er.col; });
      console.log('§PARITY-MANDATORY key=' + e.key + ' verb=' + verb + ' required=[' + reqCols.join(',') + '] typed=[' + reqCols.filter(function (c) { return typedCols.indexOf(c) >= 0; }).join(',') +
                  '] derived=[' + reqCols.filter(function (c) { return derivedCols.indexOf(c) >= 0; }).join(',') + '] missing=[' + missing.join(',') + ']');
      if (!res.ok) {
        res.errors.forEach(function (er) { var s = fhost.querySelector('.cfe[data-col="' + er.col + '"]'); if (s) s.textContent = er.why; });
        if (missing.length && global.AdCallout && AdCallout.Msg) _statusLineError(String(AdCallout.Msg.getMsg(null, 'FillMandatory')) + (e.fields || []).filter(function (f) { return missing.indexOf(f.col) >= 0; }).map(function (f) { return f.label || f.col; }).join(', '));   // GridTable.dataSave :1647, getMandatory :1973
        console.log('§CRUD validate key=' + e.key + ' verb=' + verb + ' REJECT errors=' + JSON.stringify(res.errors));
        _settleSave({ ok: false, reason: 'validate', error: res.errors.map(function (er) { return er.col + ':' + er.why; }).join(', ') });
        return;
      }
      console.log('§CRUD validate key=' + e.key + ' verb=' + verb + ' ok');
      var op = CORE.buildOp(verb, e, vals, orig, { id: id, derived: appliedCols });
      if (_previewMode) { _previewRun(op); return; }   // §SAVE-PREVIEW: stop before applyOp
      if (op.op_type === 'CRUD_UPDATE') {
        // §CP — a callout-set column with no form field is part of the GridTab row; it is saved like any changed column
        Object.keys(_cx).forEach(function (c) { var ov = orig ? (orig[c] !== undefined ? orig[c] : orig[String(c).toLowerCase()]) : undefined;
          if (!op.changes[c] && String(ov == null ? '' : ov) !== String(_cx[c] == null ? '' : _cx[c])) op.changes[c] = { old: ov == null ? null : ov, new: _cx[c] }; });
        // W-CRUD-DOCSTATUS diff arm: docstatus rides the DOC_ACTION lane (SET_STATUS) — never a silent
        // column write; and a save with ZERO changed columns commits NOTHING (no-op suppression).
        var sp = CORE.splitStatusChange(e, op, vals);
        if (!sp.statusOp && (!sp.fieldOp || !Object.keys(sp.fieldOp.changes).length)) {
          console.log('§CRUD update key=' + e.key + ' no-op (0 changed columns) — nothing committed');
          toast('No changes — nothing to save');
          _settleSave({ ok: true, reason: 'no-op' });
          if (_inlineHost) { _refreshInlineDirty(); return; }   // inline: keep the editor alive, just reset dirty
          closeForm(); return;
        }
        if (sp.statusOp) {
          console.log('§CRUD-STATUS-SPLIT key=' + e.key + ' docstatus ' + (sp.statusOp.from || '?') + '→' + (sp.statusOp.to || '?') + ' lane=DOC_ACTION fieldCols=' + (sp.fieldOp ? Object.keys(sp.fieldOp.changes).join(',') : '(none)'));
          applyOp(sp.statusOp, e);
        }
        if (sp.fieldOp) applyOp(sp.fieldOp, e); else _settleSave({ ok: true, reason: 'status-only' });
        closeForm({ saved: true }); return;        // Item 1: committed → draft cleared, no buffering
      }
      applyOp(op, e);
      closeForm({ saved: true });                  // Item 1: committed → draft cleared, no buffering
    }, id);
  }

  // ════════════════════════════════════════════════════════════════════════
  // INLINE CRUD (P2 — prompts/CRUD_INPLACE_EDIT_SESSION.md §P2; ZK ADWindowToolbar/AbstractADWindowContent).
  // The iDempiere form view IS the editable surface (no #crudForm modal, no ✎ Edit button). renderInline mounts the
  // SAME field rows + engine (fieldInput/populateRefs/applyAdLogic/validate/buildOp/applyOp/commitCrud) into a host
  // element; the verb bar carries iDempiere's real set (Save/Ignore/Refresh in P2; New/Copy/Save&New/Delete in P3),
  // Save+Ignore DIRTY-GATED (dataStatusChanged parity), Ignore = dataIgnore() reverting the unsaved delta to the
  // saved tip. Save is the hard boundary before Process (T3 — dirty blocks DocAction). Witness W-INPLACE-EDIT-LIVE.
  function _inlineDirty() {
    if (!_inlineBaseline || !_formCtx) return false;
    if (_formCtx.verb === 'create') return true;   // a new record (New/Copy) is a pending insert — Save/Save&New/Ignore live from the start (iDempiere parity); validate gates mandatory on Save, nav auto-discards an untouched New
    var vals = gatherVals(_formCtx.e);
    return (_formCtx.e.fields || []).some(function (f) {
      return String(vals[f.col] == null ? '' : vals[f.col]) !== String(_inlineBaseline[f.col] == null ? '' : _inlineBaseline[f.col]);
    });
  }
  // Leg 4 (W-DIRTY-GATE) — CONTENT-aware dirty: unlike _inlineDirty (which reports a New dirty from the start so
  //   Save lights up), this compares the gathered values to the POST-RENDER baseline for BOTH verbs. So an UNTOUCHED
  //   New reads CLEAN (nav auto-discards it, iDempiere parity) while a TYPED New / changed Edit reads dirty → the
  //   host's dirty-exit gate prompts. The host/witness seam for "does leaving here lose real work?".
  function _inlineContentDirty() {
    if (!_inlineBaseline || !_formCtx) return false;
    var vals = gatherVals(_formCtx.e);
    return (_formCtx.e.fields || []).some(function (f) {
      return String(vals[f.col] == null ? '' : vals[f.col]) !== String(_inlineBaseline[f.col] == null ? '' : _inlineBaseline[f.col]);
    });
  }
  function _refreshInlineDirty() {
    if (!_inlineHost) return;
    var dirty = _inlineDirty();
    ['save', 'savenew', 'ignore'].forEach(function (v) { var b = _inlineHost.querySelector('.ic-vb[data-v="' + v + '"]'); if (b) b.disabled = !dirty; });
    var pip = _inlineHost.querySelector('.ic-dirty'); if (pip) pip.style.display = dirty ? '' : 'none';
    if (_inlineOpts && typeof _inlineOpts.onDirty === 'function') { try { _inlineOpts.onDirty(dirty); } catch (e) {} }   // T3 — host disables Process while dirty
  }
  // _inlineVerbBar — iDempiere's real toolbar set (ADWindowToolbar), folded per AD verbEnabled, verb-aware:
  //   New · Copy · Save · Save&New · Delete · Ignore · Refresh. NO Edit button (the form IS editable). On a
  //   create form Copy/Delete are absent (nothing saved yet to copy/delete); Save/Save&New/Ignore are dirty-gated.
  function _inlineVerbBar(verb, e) {
    // UI locale (bim-compiler prompts/ERP_UI_LOCALES.md §L3): labels from the iDempiere AD_Message pack via ErpI18n.
    var I = global.ErpI18n, T = function (k, en) { return (I && I.lang !== I.BASE && I.has(k)) ? I.t(k) : en; };   // English byte-identical
    var canC = CORE.verbEnabled(e, 'create'), canD = CORE.verbEnabled(e, 'delete');
    var isCreate = verb === 'create', b = [];
    if (canC)               b.push('<button class="ic-vb" data-v="new" title="' + esc(T('tb.new', 'New')) + ' (Alt+N)">' + esc(T('tb.new', 'New')) + '</button>');
    if (canC && !isCreate)  b.push('<button class="ic-vb" data-v="copy" title="' + esc(T('tb.copy', 'Copy')) + ' (Alt+C)">' + esc(T('tb.copy', 'Copy')) + '</button>');
    b.push('<button class="ic-vb ic-save" data-v="save" disabled title="' + esc(T('tb.save', 'Save')) + ' (Alt+S)">' + esc(T('tb.save', 'Save')) + '</button>');
    if (canC)               b.push('<button class="ic-vb" data-v="savenew" disabled title="' + esc(T('tb.saveNew', 'Save & New')) + ' (Alt+A)">' + esc(T('tb.saveNew', 'Save&New')) + '</button>');
    b.push('<button class="ic-vb" data-v="ignore" disabled title="' + esc(T('tb.ignore', 'Ignore — discard unsaved edits')) + ' (Alt+Z)">' + esc(T('tb.ignore', 'Ignore')) + '</button>');
    b.push('<button class="ic-vb" data-v="refresh" title="' + esc(T('tb.refresh', 'Refresh')) + ' (Alt+E)">' + esc(T('tb.refresh', 'Refresh')) + '</button>');
    return '<div class="ic-bar" role=toolbar>' + b.join('') + '<span class=ic-grow></span><span class=ic-dirty style="display:none">' + esc(T('inline.unsaved', '● unsaved')) + '</span></div>';
  }
  // §LF-DETAILPANE: two inline editors can stand on the page at once (the header's form and the detail pane's row or form). The variables above are the CURRENT one's; the other's are parked here
  //   whole and come back when its host is used again: by a seam call (useInline) or by an event inside it.
  var _parked = [];
  function _useHost(host) {
    if (!host) return false; if (host === _inlineHost) return true;
    var i = _parked.findIndex(function (p) { return p.host === host; }); if (i < 0) return false;
    var p = _parked.splice(i, 1)[0]; _park();
    _inlineHost = fhost = p.host; _inlineOpts = p.opts; _inlineBaseline = p.baseline; _inlinePendingNew = p.pendingNew; _inlineSeed = p.seed; _formCtx = p.ctx; _co = p.co; _inlineBtns = p.btns; if (global.APP) global.APP._winCtx = p.winCtx; return true;
  }
  function _park() {
    if (_inlineHost && _formCtx && _formCtx.inline) _parked.push({ host: _inlineHost, opts: _inlineOpts, baseline: _inlineBaseline, pendingNew: _inlinePendingNew, seed: _inlineSeed, ctx: _formCtx, co: _co, btns: _inlineBtns, winCtx: _formCtx.winCtx });
    // an editor whose host left the page is gone; one drawn before its host is put on the page is not
    _parked = _parked.filter(function (p) { var on = document.contains(p.host); if (on) p.host._icSeen = true; return on || !p.host._icSeen; }).slice(-4);
  }
  // viewForm(e, rec, host, opts) — the SAME form with nothing to edit: a read-only tab, a view, or no record at all (ADTabpanel.dynamicDisplay noData :1119-1122). It is not the open form: the engine's own is put back.
  function viewForm(e, rec, host, opts) {
    var keep = [fhost, _formCtx, _inlineOpts, _inlineBtns], lc = {}, k; for (k in rec || {}) lc[k.toLowerCase()] = rec[k];
    var ro = {}; for (k in e) ro[k] = e[k]; ro.viewOnly = true; ro.fields = (e.fields || []).map(function (f) { var o = {}; for (var j in f) o[j] = f[j]; o.readonly = true; o.alwaysupdateable = false; return o; });
    try {
      fhost = host; _inlineOpts = opts || {}; _formCtx = { verb: 'update', e: ro, id: null, baseline: lc, inline: true };
      _drawRows(host, 'update', ro, assignVals(ro, lc)); populateRefs(ro, lc); applyAdLogic(ro);
      _asText(host); if (window.FieldHelp) window.FieldHelp.attachIn(host, _inlineOpts.fieldFor);
    } finally { fhost = keep[0]; _formCtx = keep[1]; _inlineOpts = keep[2]; _inlineBtns = keep[3]; if (_formCtx && _formCtx.winCtx && global.APP) global.APP._winCtx = _formCtx.winCtx; }
    return host;
  }
  // _asText — the read-only form's boxes: texts that take the focus (the Tool Tip panel, copying) and no change; no buttons (Combobox / Textbox.setReadonly, setButtonVisible(false))
  function _asText(host) {
    host.querySelectorAll('.cfbtn,.cfpick,.cfurl-btn[href="about:blank"]').forEach(function (b) { b.remove(); });
    host.querySelectorAll('select.cfi').forEach(function (s) { var i = document.createElement('input'), o = s.selectedOptions[0]; i.type = 'text'; i.className = 'cfi cfcombo'; i.setAttribute('data-col', s.getAttribute('data-col')); i.setAttribute('data-raw', s.value); i.value = o ? o.textContent : ''; s.replaceWith(i); });
    host.querySelectorAll('.cfi').forEach(function (i) { i.disabled = false; i.readOnly = true; i.classList.add('cfro'); if (i.type === 'checkbox') i.addEventListener('click', function (ev) { ev.preventDefault(); }); });
  }
  // _drawRows — the form's rows: every field in its dictionary row and column, label, star, editor. ONE builder for the editable form and the read-only one.
  function _drawRows(host, verb, e, vals) {
    var rowHtml = function (f) {
      // data-ad-table/data-ad-column keep the host contract (IdmpHost.locate / ShowMe / lens field-targeting,
      //   _adMatch is case-insensitive); data-col is the engine's own field handle.
      var lbl = (_inlineOpts && typeof _inlineOpts.labelFor === 'function' && _inlineOpts.labelFor(f.col)) || f.label || f.col;   // UI locale (ERP_UI_LOCALES.md)
      lbl = String(lbl).replace(/&/g, '');   // component/Label :52
      return '<label class=cfrow data-row="' + f.col + '" data-ad-table="' + esc(e.key) + '" data-ad-column="' + esc(f.col) + '"><span class=cfl>' + esc(lbl) + _starHtml(f) + '</span>' + fieldInput(f, vals[f.col]) + '<span class="cfe" data-col="' + f.col + '"></span></label>';
    };
    _inlineBtns = []; host.classList.add('idmp-inline-crud');
    // §LF-SHELL item 3: each field in its dictionary row and column (ad_form_layout.js); a cell the engine has no input for (a Button) is the host's. A field the tab does not display is kept off the screen, its value with it.
    var lay = typeof _inlineOpts.layout === 'function' ? _inlineOpts.layout() : null, byCol = {}, rest = document.createElement('div'), frag = function (html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
    (e.fields || []).forEach(function (f) { byCol[String(f.col).toLowerCase()] = f; });
    if (lay) host.appendChild((_inlineOpts.build || global.AdFormLayout.build)(lay, function (c) {
      var lc = String(c.field.columnName).toLowerCase(), f = byCol[lc]; if (!f) { var bt = _inlineOpts.cellFor ? _inlineOpts.cellFor(c.field) : null, a = c.field, live = /^(posted|record_id)$/.test(lc), free = live || !!a.isAlwaysUpdateable;   // GridField.isEditable :448-463: Posted and a zoom are always live
        if (bt) _inlineBtns.push({ el: bt, f: { col: lc, displaylogic: a.displayLogic, readonlylogic: free ? null : a.readOnlyLogic, alwaysupdateable: free, readonly: !!bt._off || (!live && (!!a.isReadOnly || e.viewOnly || (!free && (!!bt._noRun || (verb === 'update' && a.isUpdateable === false))))) } }); return bt; }
      delete byCol[lc]; f.lines = c.field.numLines; return frag(rowHtml(f));
    }));
    var left = (e.fields || []).filter(function (f) { return byCol[String(f.col).toLowerCase()] === f; });
    left.forEach(function (f) { rest.appendChild(frag(rowHtml(f))); }); if (lay) rest.className = 'adf-rest', rest.style.display = 'none'; host.appendChild(rest);
    if (lay) console.log('§FORM-LAYOUT table=' + e.key + ' cols=' + lay.cols + ' rows=' + lay.rows.filter(function (r) { return r.cells; }).length + ' notDisplayed=[' + left.map(function (f) { return f.col; }).join(',') + ']');
  }
  var _inlineBtns = [];   // the Button cells of the open form with their logic: [{ el, f }]
  function renderInline(verb, e, vals, orig, id, host, opts) {
    var seed = _inlineSeed; _parked = _parked.filter(function (p) { return p.host !== host; }); if (_inlineHost !== host) { _inlineSeed = _seedBefore; _park(); _inlineSeed = seed; }
    fhost = host; _inlineHost = host; _inlineOpts = opts || {}; _inlinePendingNew = false;
    host.innerHTML = _inlineVerbBar(verb, e); _drawRows(host, verb, e, vals);
    if (window.FieldHelp) window.FieldHelp.attachIn(host, _inlineOpts.fieldFor);   // §7 P1b: tooltip = the AD field's Description + the Tool Tip panel (W-FIELD-HELP F1/F3)
    _formCtx = { verb: verb, e: e, id: id, baseline: orig || {}, inline: true, winCtx: global.APP && global.APP._winCtx };   // before the logic runs: it reads the record's own state from here (it read the PREVIOUS record's while stepping, §LF-FORMFIELDS)
    populateRefs(e, orig);                                      // §P3 — see renderForm
    applyAdLogic(e);
    // §CP — bind the GridTab (and on New run the dataNew callout fan) BEFORE the baseline: iDempiere's dataNew ends with
    //   m_mTable.setChanged(false) (M/GridTab.java:1182), so the fan's values are not a user edit.
    _coOpen(verb, e, vals, orig, opts);
    // baseline = the values AS RENDERED (populateRefs picks the selected option, fieldInput normalizes dates/numbers),
    //   so a freshly-mounted form reads CLEAN — dirty is a true user delta, not a render-normalization artifact.
    _inlineBaseline = gatherVals(e);
    host.addEventListener('input', function () { _useHost(host); applyAdLogic(e); _refreshInlineDirty(); _scheduleQuietBuffer(); });
    host.addEventListener('change', function (ev) {
      _useHost(host); applyAdLogic(e);
      // §P3 — a DEPENDENT lookup refresh: changing @C_BPartner_ID@ must re-narrow C_BPartner_Location_ID.
      // valRuleOnly, because a full re-run would reset every list select to its render-time data-cur.
      populateRefs(e, orig, { valRuleOnly: true });
      { var el = ev.target && ev.target.closest ? ev.target.closest('[data-col]') : null; var col = el ? el.getAttribute('data-col') : null; if (col) _coFieldChange(e, col); }   // §CP create AND edit
      _refreshInlineDirty(); _scheduleQuietBuffer();
    });
    // Save validates + diffs against the POST-RENDER baseline (the true user delta) — so untouched fields that the
    //   spec/render handles imperfectly (a readonly fk select that fell to another option, a string-coded fk) never
    //   trip validation and are never written; only what the user actually changed is checked + committed.
    // §P7 P7.4 (ERP_IDEMPIERE_UX_PARITY.md §P7-SPEC — Witness: W-PARITY-MANDATORY-CREATE) — GAP CLOSED
    //   2026-09-03. A CREATE now hands validate() `null`, validateField's own documented create contract
    //   (crud_core.js:126, `orig===undefined` → EVERY field checked), so an untouched EMPTY mandatory field is
    //   finally required-checked — iDempiere's GridTable.dataSave:1647-1653 → getMandatory:1973-2001 runs over
    //   the WHOLE new row, not over a user delta. An UPDATE keeps the post-render baseline (only what the user
    //   actually changed is checked + committed), which is GridField's unchanged-field rule and is unaffected.
    //   The earlier attempt at this one-liner failed on C_OrderLine/M_InOut only because three faithful New-time
    //   behaviours were missing; they are now ported, so the reject set is iDempiere's, not ours:
    //     P7.1 GridField.isMandatory:377-385  — DocumentNo and M_AttributeSetInstance_ID are NEVER window-mandatory
    //     P7.2 GridField.defaultFromDatatype:1022-1051 — YesNo→'N', numeric→'0' (and '0'/'N' are not empty at :1985)
    //     P7.3 DisplayType 37 CostPrice is numeric — PriceEntered/PriceActual/PriceList get their 0
    //   What remains rejectable is what a real iDempiere user must type (C_BPartner_ID, Warehouse, …); the
    //   validator is NOT weakened anywhere (§P5). §P7-NOT-BUILT names the three stages still absent
    //   (@token@ DefaultValue, preference defaults, GridTab.dataNew:1179-1181's New-time callout fan).
    var baselineFor = function (v) { return v === 'create' ? null : (_inlineBaseline || orig); };
    var save = function () { if (!_inlineDirty()) return; saveForm(verb, e, baselineFor(verb), id); };
    var wire = function (v, fn) { var b = host.querySelector('.ic-vb[data-v="' + v + '"]'); if (b) b.addEventListener('click', function () { _useHost(host); fn(); }); };
    wire('save', save);
    wire('savenew', function () { if (!_inlineDirty()) return; _inlinePendingNew = true; saveForm(verb, e, baselineFor(verb), id); });
    wire('ignore', function () { ignoreInline(verb); });
    wire('refresh', function () { if (_inlineOpts && typeof _inlineOpts.refresh === 'function') _inlineOpts.refresh(); });
    wire('new', function () { if (_inlineOpts && typeof _inlineOpts.onNew === 'function') _inlineOpts.onNew(); });
    wire('copy', function () { if (_inlineOpts && typeof _inlineOpts.onCopy === 'function') _inlineOpts.onCopy(); });
    _cancelQuietBuffer();
    if (verb === 'update' && !_tryResume(e, id)) _offerDraftRestore(e, id);
    _refreshInlineDirty();
    console.log('§INPLACE-' + (verb === 'create' ? 'NEW' : 'EDIT') + ' table=' + e.key + ' id=' + (id == null ? 'new' : id) + ' verb=' + verb + ' fields=' + (e.fields || []).length + ' mount=inline (no modal, no ✎ Edit)');
  }
  // ignoreInline — iDempiere dataIgnore(): discard the unsaved delta. On UPDATE revert inputs to the saved tip; on
  //   a CREATE (a not-yet-saved new record) the whole record is thrown away (auto-discard of an untouched/abandoned New).
  function ignoreInline(verb) {
    if (!_inlineHost || !_formCtx) return;
    _cancelQuietBuffer();
    var v = verb || _formCtx.verb;
    if (v === 'create') {
      console.log('§INPLACE-IGNORE table=' + _formCtx.e.key + ' verb=create discarded=new-record (nothing committed)');
      if (_inlineOpts && typeof _inlineOpts.afterDiscardNew === 'function') _inlineOpts.afterDiscardNew();
      return;
    }
    (_formCtx.e.fields || []).forEach(function (f) {
      var el = fhost.querySelector('[data-col="' + f.col + '"]'); if (el) _setVal(el, _inlineBaseline[f.col]);
    });
    try { applyAdLogic(_formCtx.e); } catch (e) {}
    var st = _draftStore(); if (st) draftClear(st, _formCtx.e.key, _formCtx.id); _clearDraftPip(_formCtx.e.key, _formCtx.id);   // unsaved → strand no private draft
    _refreshInlineDirty();
    console.log('§INPLACE-IGNORE table=' + _formCtx.e.key + ' id=' + (_formCtx.id == null ? 'new' : _formCtx.id) + ' reverted=tip (unsaved delta discarded)');
  }
  // _inlineConfirmDelete — iDempiere Delete with an INLINE confirm (no modal): the verb bar becomes a confirm strip.
  //   Delete commits the SAME signed reversible-tombstone op (CRUD_DELETE); Cancel restores the editor.
  // editInline / createInline / copyInline — host-callable inline mounts (the form view calls these instead of the
  //   modal). opts: {onDirty(d) [T3 host blocks Process], refresh() [re-mount from tip], onNew()/onCopy() [host swaps
  //   to a fresh/cloned create], afterSaveCreate()/afterDelete()/afterDiscardNew() [host leaves new-mode], onUnsupported()}.
  // §GT: the new row's parent LINK (GridField.defaultFromParent) — set even when the link field is not displayed.
  var _inlineSeed = null;
  // The newest mount request wins. The host re-renders while a form's record read is still pending, and those reads can finish out of order: an older one landing last made its abandoned mount the form, so every later read of the
  //   fields went to inputs nobody can see and a real edit answered "No changes" (W-DELETE-PO C13: edit a record, reload, edit it again).
  var _inlineReq = {}, _seedBefore = null;   // one counter per place an editor stands in (opts.slot): the pane's mount never makes the header's stale
  function editInline(table, id, host, opts) {
    opts = opts || {}; var slot = opts.slot || 'form', req = _inlineReq[slot] = (_inlineReq[slot] || 0) + 1;
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e) { console.log('§INPLACE-EDIT table=' + key + ' skipped (no crud spec)'); if (typeof opts.onUnsupported === 'function') opts.onUnsupported(); return; }
      getRecord(key, function (rec) {
        if (req !== _inlineReq[slot]) { console.log('§INLINE-STALE-MOUNT table=' + key + ' id=' + (id == null ? 'null' : id) + ' req=' + req + ' newest=' + _inlineReq[slot] + ' skipped'); return; }
        var vals = assignVals(e, rec || {}); _seedBefore = _inlineSeed; _inlineSeed = null;
        renderInline('update', e, vals, rec || {}, id == null ? null : id, host, opts);
      }, id == null ? null : id);
    });
  }
  function createInline(table, host, opts) {
    opts = opts || {}; _inlineReq[opts.slot || 'form'] = (_inlineReq[opts.slot || 'form'] || 0) + 1;
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e || !CORE.verbEnabled(e, 'create')) { console.log('§INPLACE-NEW table=' + key + ' skipped (create not permitted)'); if (typeof opts.onUnsupported === 'function') opts.onUnsupported(); return; }
      var vals = CORE.defaultsFor(e, today());
      _seedDocNoPreview(e, vals);
      _seedBefore = _inlineSeed; _inlineSeed = opts.seedVals || null;   // §GT: host-supplied parent link (child tab)
      if (opts.seedVals) { var _sk = Object.keys(opts.seedVals); for (var _si = 0; _si < _sk.length; _si++) vals[_sk[_si]] = opts.seedVals[_sk[_si]]; }
      renderInline('create', e, vals, null, null, host, opts);
    });
  }
  function copyInline(table, fromId, host, opts) {
    opts = opts || {}; _inlineReq[opts.slot || 'form'] = (_inlineReq[opts.slot || 'form'] || 0) + 1; _seedBefore = _inlineSeed; _inlineSeed = opts.seedVals || null;
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e || !CORE.verbEnabled(e, 'create')) { console.log('§INPLACE-COPY table=' + key + ' skipped (create not permitted)'); if (typeof opts.onUnsupported === 'function') opts.onUnsupported(); return; }
      getRecord(key, function (rec) {
        var vals = assignVals(e, rec || {});                                   // clone the source values as a starting point
        (e.fields || []).forEach(function (f) { if (String(f.col).toLowerCase() === 'documentno') vals[f.col] = ''; });   // iDempiere Copy clears DocumentNo (new sequence)
        _seedDocNoPreview(e, vals);
        renderInline('create', e, vals, null, null, host, opts);
        console.log('§INPLACE-COPY table=' + key + ' from=' + (fromId == null ? 'null' : fromId) + ' (cloned into a new inline record)');
      }, fromId == null ? null : fromId);
    });
  }
  // _writeFieldOp — the ONE write of a single-column edit: the full row with ONE column overridden -> buildOp('update') -> splitStatusChange (a docstatus cell rides the DOC_ACTION lane) -> applyOp
  //   (signed CRUD_UPDATE: gate, model save rules, seal). editCell (the grid cell) and setField (a Kanban card drop) both end here. onDone (optional) gets {ok, error?} once, from the commit's own verdict.
  //   noStatus: a docstatus column is NOT written (-> 'status'): only its document action moves it. -> true when an op was sent, false when the value changed nothing (nothing sent, onDone not called).
  function _writeFieldOp(e, f, orig, nv, id, onDone, logLine, noStatus) {
    var vals = {}; for (var c in orig) vals[c] = orig[c]; vals[f.col] = nv;   // full row, one col overridden
    var op = CORE.buildOp('update', e, vals, orig, { id: id });
    var sp = CORE.splitStatusChange(e, op, vals);      // docstatus cell → DOC_ACTION lane, never a column write
    if (noStatus && sp.statusOp) return 'status';
    if (!sp.statusOp && (!sp.fieldOp || !Object.keys(sp.fieldOp.changes).length)) return false;
    if (logLine) console.log(logLine);
    if (sp.statusOp) applyOp(sp.statusOp, e);
    if (sp.fieldOp) { if (typeof onDone === 'function') sp.fieldOp._onDone = onDone; applyOp(sp.fieldOp, e); }
    return true;
  }
  // setField(table, id, col, value, cb) — a field edit with no editor on screen (bim-compiler prompts/CLI_ERP_IVR.md §38b F3: a Kanban card dropped on a LIST / TABLE column; legacy MKanbanCard.changeStatus
  //   :159-171 set_ValueOfColumn + saveEx). The SAME checks and the SAME write as a grid cell commit (editCell): AD field validation, then _writeFieldOp. cb({ok:true}) once the signed group is committed,
  //   cb({ok:false, error}) on any refusal (not permitted / read-only / AD validation / owner-CAS gate / the model's save rules / not committed); a status column is refused (its document action is the way).
  function setField(table, id, col, value, cb) {
    var fin = function (v) { if (typeof cb === 'function') { var c = cb; cb = null; c(v); } };
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e || !CORE.verbEnabled(e, 'update')) { console.log('§SETFIELD table=' + key + ' col=' + col + ' refused (update not permitted)'); fin({ ok: false, error: 'update not permitted' }); return; }
      var lc = String(col).toLowerCase();
      var f = (e.fields || []).filter(function (ff) { return String(ff.col).toLowerCase() === lc; })[0];
      if (!f || f.readonly || f.type === 'id' || f.type === 'button') { console.log('§SETFIELD table=' + key + ' col=' + col + ' refused (read-only / not a field)'); fin({ ok: false, error: 'read-only / not a field' }); return; }
      getRecord(key, function (rec) {
        var orig = assignVals(e, rec || {}), nv = value == null ? '' : String(value);
        var why = CORE.validateField(STORE, f, nv, orig[f.col], rec || {}, {});
        if (why) { console.log('§SETFIELD table=' + key + ' id=' + id + ' col=' + f.col + ' REJECT why="' + why + '"'); fin({ ok: false, error: why }); return; }
        var sent = _writeFieldOp(e, f, orig, nv, id, fin, '§SETFIELD table=' + key + ' id=' + (id == null ? 'null' : id) + ' col=' + f.col + ' "' + orig[f.col] + '"→"' + nv + '" commit=signed-CRUD_UPDATE (same write as the grid cell)', true);
        if (sent === 'status') { fin({ ok: false, error: 'a status column moves by its document action' }); return; }
        if (!sent) fin({ ok: true, noop: true });
      }, id == null ? null : id);
    });
  }
  // editCell — P4 (T5) GRID INLINE EDIT, the SINGLE-COLUMN peer of editInline. iDempiere GridView/GridTabRowRenderer
  //   parity: a grid cell is a per-cell WEditor — click → an inline input → commit ONE signed CRUD_UPDATE for {that
  //   col} on that row's pk, the SAME signed write the form uses (buildOp('update')→applyOp→commitCrud→overlay:
  //   committed → host repaints). NO modal, ring NOT fanned, NO new verb. Read-only per AD (IsUpdateable=N / view
  //   table / not a field) → onUnsupported (host opens the form — a read-only cell is not a dead click). A docstatus
  //   cell rides the DOC_ACTION lane via splitStatusChange, never a column write. opts:{onCommit,onCancel,onUnsupported}.
  function editCell(table, id, col, hostTd, opts) {
    opts = opts || {};
    var unsup = function () { if (typeof opts.onUnsupported === 'function') opts.onUnsupported(); };
    _ensureStore(function () {
      var key = String(table || '').toLowerCase(), e = entryFor(key);
      if (!e || !CORE.verbEnabled(e, 'update')) { console.log('§INPLACE-CELL table=' + key + ' col=' + col + ' skipped (update not permitted)'); unsup(); return; }
      var lc = String(col).toLowerCase();
      var f = (e.fields || []).filter(function (ff) { return String(ff.col).toLowerCase() === lc; })[0];
      if (!f || f.readonly || f.type === 'id' || f.type === 'button') { console.log('§INPLACE-CELL table=' + key + ' col=' + col + ' skipped (read-only / not a field)'); unsup(); return; }
      getRecord(key, function (rec) {
        var orig = assignVals(e, rec || {});                 // full-row baseline → buildOp diffs to exactly {col}
        // render ONE inline editor into the cell, reusing the form's fieldInput + populateRefs (borrow fhost, restore)
        var prevFhost = fhost; fhost = hostTd;
        hostTd.innerHTML = '<div class="ic-cell">' + fieldInput(f, orig[f.col]) + '<span class="cfe" data-col="' + esc(f.col) + '"></span></div>';
        if (window.FieldHelp) window.FieldHelp.attachIn(hostTd, opts.fieldFor);   // §7 P1b: a grid editor on focus = the same tooltip + panel (GridTabRowRenderer.java:637-641)
        hostTd.classList.add('idmp-cell-edit');
        populateRefs(e, orig);                               // list/fk options (every col but ours → el null → skipped)
        var input = hostTd.querySelector('[data-col="' + f.col + '"]');
        var baseline = input ? _getVal(input) : (orig[f.col] == null ? '' : orig[f.col]);   // AS-RENDERED (selected option / normalized date / Y-N)
        fhost = prevFhost;                                   // references captured — restore the module host immediately
        if (!input) { hostTd.classList.remove('idmp-cell-edit'); if (typeof opts.onCancel === 'function') opts.onCancel(); return; }
        try { input.focus(); if (input.select) input.select(); } catch (e0) {}
        var done = false;
        var cancel = function () { if (done) return; done = true; if (typeof opts.onCancel === 'function') opts.onCancel(); };
        var commit = function (viaBlur) {
          if (done) return;
          var nv = _getVal(input);
          if (String(nv == null ? '' : nv) === String(baseline == null ? '' : baseline)) { cancel(); return; }   // unchanged → revert, commit nothing
          var why = CORE.validateField(STORE, f, nv, orig[f.col], rec || {}, {});
          if (why) {                                         // AD reject: Enter keeps the editor + shows it; blur reverts (focus is gone)
            if (viaBlur) { cancel(); return; }
            var errEl = hostTd.querySelector('.cfe'); if (errEl) errEl.textContent = why;
            console.log('§INPLACE-CELL table=' + key + ' col=' + f.col + ' REJECT why="' + why + '"');
            return;
          }
          done = true;
          var sent = _writeFieldOp(e, f, orig, nv, id, null, '§INPLACE-CELL table=' + key + ' id=' + (id == null ? 'null' : id) + ' col=' + f.col + ' "' + baseline + '"→"' + nv + '" commit=signed-CRUD_UPDATE (row-wise, no modal)');
          if (!sent) { console.log('§INPLACE-CELL table=' + key + ' col=' + f.col + ' no-op'); done = false; cancel(); return; }
          if (typeof opts.onCommit === 'function') opts.onCommit();   // overlay:committed already refolds the grid; this is a host hook
        };
        hostTd.firstElementChild.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') { ev.preventDefault(); commit(false); }
          else if (ev.key === 'Escape') { ev.preventDefault(); cancel(); }
        });
        hostTd.firstElementChild.addEventListener('focusout', function (ev) { if (ev.relatedTarget && (hostTd.contains(ev.relatedTarget) || ev.relatedTarget.closest('.cfcalc'))) return; setTimeout(function () { commit(true); }, 0); });   // focus-out = commit-or-revert (GridView leaves the editor)
        if (input.type === 'checkbox') input.addEventListener('change', function () { commit(false); });   // §P2: a Yes-No cell commits on the click itself
        console.log('§INPLACE-CELL-OPEN table=' + key + ' id=' + (id == null ? 'null' : id) + ' col=' + f.col + ' type=' + f.type + ' editor=inline');
      }, id == null ? null : id);
    });
  }
  // ── §AD-MODELVAL-LIVE plumbing — lazy per-table installer over the page bundle (sql.js → b3 shim) ──
  // AUDIT GAP (d) — general not custom: DISCOVER the model-validator installers from the AdModelVal registry instead
  //   of a hardcoded 4-table map. Every `install<Model>SaveHooks` export is invoked once (idempotent); each registers
  //   its own BEFORE_SAVE hooks under its table (registerValidator). fireHooks then resolves coverage from REGISTRY —
  //   so ALL ~13 ported model validators apply (the old map wired only 4), and a table with no ported hook is a clean
  //   no-op. Install is pure registration (db is captured in hook closures, touched only when a hook fires) → safe.
  var _mvAllInstalled = false;
  function _installAllModelVal(b, rawDb) {
    var MV = global.AdModelVal; if (!MV) return [];
    var installed = [];
    Object.keys(MV).forEach(function (m) {
      if (/^install[A-Z].*SaveHooks$/.test(m) && typeof MV[m] === 'function') {
        try { MV[m](b); installed.push(m); } catch (e) { console.log('§AD-MODELVAL-LIVE installer ' + m + ' skipped (' + (e && e.message) + ')'); }
      }
    });
    if (typeof MV.installDefaultHooks === 'function') { try { MV.installDefaultHooks(); installed.push('installDefaultHooks'); } catch (e) {} }
    // PLUGIN_SYSTEM_LANE.md §Phase E — bridge the real ad_modelvalidator AD table into the live plugin
    // host (install-only, never auto-start — Q1; the existing plugin_release.js/plugin_overlay.js
    // enable/disable click is still the approval step). Fire-and-forget: this lazy pass already runs
    // exactly once per page session (the _mvAllInstalled guard around this function's only call site).
    if (global.AdModelValBridge && global.PluginEngine && rawDb) {
      var glue = {
        db: rawDb, KO: global.KernelOps,
        engines: { modelval: MV, callout: global.AdCallout, process: global.AdProcess,
                   postTokens: (global.PostResolver && global.PostResolver.TOKENS) || null }
      };
      global.AdModelValBridge.installFromAdModelValidator(b, glue)
        .then(function (res) { console.log('§MODELVAL_AUTOINSTALL-PASS rows=' + res.length); })
        .catch(function (e) { console.log('§MODELVAL_AUTOINSTALL-PASS error=' + (e && e.message)); });
    }
    return installed;
  }
  function _mvB3(dbh) {   // better-sqlite3-shaped shim over sql.js; lowercase keys (engines proven on ad_full.db);
    function lc(o) { if (!o) return o; var r = {}; for (var k in o) r[k.toLowerCase()] = o[k]; return r; }
    function run(sql, args, all) {                              // absent table/column in this bundle slice → no-row
      var st, A = global.AdCallout;
      // §D12.4 (bim-compiler prompts/SQL_DOCTOR.md; found by the SQL Doctor's Inspect): every statement goes through the ONE convertSql, as legacy's DB.prepareStatement -> Convert does
      //   (Convert_PostgreSQL + ConvertMap_PostgreSQL.java:71 SYSDATE). This shim had bypassed it: AD_Val_Rule 52100's "DateTrx>=SYSDATE" failed with "no such column: SYSDATE" on every new
      //   Sales Order, which the no-row fallback below turned into "Cannot read properties of undefined (reading 'n')".
      if (A && typeof A.convertSql === 'function') sql = A.convertSql(sql);
      try { st = dbh.prepare(sql); }
      catch (er) {
        var es = String((er && er.message) || er);
        if (es.indexOf('no such column') >= 0 || es.indexOf('no such table') >= 0) {
          console.log('§AD-MODELVAL-LIVE bundle-gap (' + es + ') → no-row conservative default');
          return all ? [] : undefined;
        }
        throw er;
      }
      var out = all ? [] : undefined;
      try {
        if (args.length) st.bind(args);
        if (all) { while (st.step()) out.push(lc(st.getAsObject())); }
        else if (st.step()) out = lc(st.getAsObject());
      } finally { st.free(); }
      return out;
    }
    return { prepare: function (sql) { return {
      get: function () { return run(sql, Array.prototype.slice.call(arguments), false); },
      all: function () { return run(sql, Array.prototype.slice.call(arguments), true); }
    }; } };
  }
  // _docCtx — the session document context the beforeSave hooks consult (iDempiere Env). The default Warehouse.
  //   AUDIT GAP (b) — general not custom: iDempiere reads the org's DEFAULT warehouse from AD_OrgInfo.M_Warehouse_ID
  //   (MOrgInfo.getM_Warehouse_ID), NOT "the lowest active warehouse id". Read that FIRST; only if AD_OrgInfo carries
  //   none fall back to the org's first active warehouse, then the client's. Always a real m_warehouse, never invented.
  function _docCtx(b) {
    var ctx = {};
    try {
      var app = global.APP || {}, org = Number(app.orgId) || 0, cli = Number(app.clientId) || 0, wh = null;
      // §P1 P1.5 (ERP_IDEMPIERE_UX_PARITY.md §IMPL) — Env.SALESREP_ID ("#SalesRep_ID", Env.java:133) is the login
      // user's AD_User_ID; MOrder.beforeSave:1302-1307 / MInvoice:1183-1188 default SalesRep_ID from it. APP.actor
      // IS that id (applySession: window.APP.actor = _session.user.id). Read, never invented.
      if (Number(app.actor) > 0) ctx.salesrep_id = Number(app.actor);
      if (org) { try { var oi = b.prepare("SELECT m_warehouse_id FROM ad_orginfo WHERE ad_org_id=? LIMIT 1").get(org);
        if (oi && oi.m_warehouse_id != null) wh = { m_warehouse_id: oi.m_warehouse_id }; } catch (e0) {} }
      if ((!wh || wh.m_warehouse_id == null) && org) wh = b.prepare("SELECT m_warehouse_id FROM m_warehouse WHERE ad_org_id=? AND isactive='Y' ORDER BY m_warehouse_id LIMIT 1").get(org);
      if ((!wh || wh.m_warehouse_id == null) && cli) wh = b.prepare("SELECT m_warehouse_id FROM m_warehouse WHERE ad_client_id=? AND isactive='Y' ORDER BY m_warehouse_id LIMIT 1").get(cli);
      if (wh && wh.m_warehouse_id != null) ctx.m_warehouse_id = Number(wh.m_warehouse_id);
      // §DOCTYPE-PER-WINDOW (ERP_BUSINESS_CYCLE_E2E.md §Fix 2026-07-21) — window.APP._createIsSOTrx is set
      // by idempiere.html's buildForm() right before a CREATE, from the active AD_Tab's own WhereClause
      // (the real per-window Sales/Purchase signal). MOrder.docTypeTargetDefault reads ctx.issotrx to pick
      // the right-side default doctype instead of always the client's Standard Sales doctype. Only ever read
      // for the derivation-if-unset case (existing docTypeTarget on an UPDATE is left alone regardless).
      if (app._createIsSOTrx === 'Y' || app._createIsSOTrx === 'N') ctx.issotrx = app._createIsSOTrx;
      // Implementing ERP_P2P_INVOICE_MATCH.md §Fix 2 — the M_InOut sibling of the IsSOTrx thread above:
      // window.APP._createMovementType is set by idempiere.html's buildForm() from the active AD_Tab's own
      // WhereClause (M_InOut's real per-window signal is MovementType, e.g. Material Receipt tab 296's
      // "MovementType IN ('V+')" — verified against ad_seed.db, not assumed).
      if (/^[A-Z][+-]$/.test(app._createMovementType || '')) ctx.movementtype = app._createMovementType;
    } catch (e) {}
    return ctx;
  }
  // §TIPR (TEAMWORK_FRAMEWORK.md §41.2 L3; witness W-TIP-READERS TR3/TR4) - the host's ONE reader of "what this device holds" (idempiere.html _sqlRows) runs here for every data read, so it must be cheap and re-entrant.
  //   _tipTablesFor: the written tables a statement can see. No hint = all of them (a Trx runs arbitrary SQL). With the statement: only the written tables it names; a statement that names a VIEW gets all of them (a view reads tables
  //   this scan cannot see). Before this, every read re-materialised every written table (35 ms with 4 written; ad_session alone is written at login and cost 1.1 ms a call) and logged one §MV-TIP-SHADOW line each.
  //   _tipHeld: while a tip read is open, a nested one shadows only what the outer lacks and never drops the outer's temp tables (the inner Off used to).
  var _tipHeld = null;
  // ══ MODEL LAYER seam (bim-compiler prompts/ERP_MODEL_LAYER.md §Seams — Witness: W-MODEL-ORACLE, pilot replay) ══════
  // modelRun(spec, cb): ModelLayer.run over the bundle with EVERY session-written table tip-shadowed (so the model
  // reads what the user sees), env = the session's client/org/user + the recorded clock. cb(result|null).
  // A-2/A-6 (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md A2-EDGE-2): the trx env is a VIEW of the one edge clock. The instant and the id come from the edge
  // the page installs (Env.edge(): erp/idempiere.html); the text from Env.stamp (the one local-stamp implementation). No edge = §ENV_NO_DATE + throw (A-3).
  //   atMs (optional, SQL Doctor Prove, bim-compiler prompts/SQL_DOCTOR.md §D11.21): the RECORDED instant of a transaction being re-derived, so a replay is deterministic; default the edge clock (every caller unchanged)
  function _modelEnv(atMs) {
    var A = global.APP || {}, E = global.AdCallout && global.AdCallout.Env;
    if (!E) { console.log('§ENV_NO_DATE crud_overlay._modelEnv: AdCallout.Env not loaded'); throw new Error('crud_overlay._modelEnv: no AdCallout.Env (A-3)'); }
    var edge = E.edge(), ms = atMs != null ? Number(atMs) : edge.nowMs(), st = E.stamp(ms);
    return { client: A.clientId != null ? Number(A.clientId) : null, org: A.orgId != null ? Number(A.orgId) : 0, user: A.actor != null ? A.actor : null, role: A.roleId || 0,
             date: st.day + ' 00:00:00', now: st.now, nowMillis: ms,
             session: _modelSession,   // the holder of this tab's login context (ad_callout sessionContext: built once per login identity, HS1)
             std: (A.actor != null || A.clientId != null) ? { actor: A.actor, clientId: A.clientId, orgId: A.orgId != null ? A.orgId : 0 } : null,
             eventSeq: !!global.__eventSeq,   // §EVENT_SEQ trace (ERP_FRIENDLY_OPS_LENS.md §15.6): off unless a witness sets window.__eventSeq
             uuid: function () { return edge.uuid(); } };
  }
  // _needThen(table, run) - the OSGi lazy-activation seam (Host work H2): if a lazy plugin bundle declares `table` as a trigger and is still STARTING, activate it FIRST (async, before the synchronous model layer runs), then run.
  //   Nothing pending => run() synchronously, exactly as before. An activation failure is atomic in the registry and is logged here; the run proceeds without that bundle (legacy: a bundle that failed to activate registers no factory).
  function _needThen(table, run) {
    var PE = global.PluginEngine, t = table == null ? null : String(table).toLowerCase();
    if (!PE || typeof PE.hasPending !== 'function' || !t || !PE.hasPending({ table: t })) { run(); return; }
    var fired = false; function go() { if (!fired) { fired = true; run(); } }
    Promise.resolve(PE.need({ table: t })).then(go, function (e) { console.log('§PLUGIN-NEED-ERR table=' + t + ' ' + (e && e.message)); go(); });
  }
  function _noteTouched(r) {   // a run that wrote a trigger table of a still-STARTING bundle (cascade) is reported by the registry, never silent
    var PE = global.PluginEngine; if (!PE || typeof PE.noteTouched !== 'function' || !r || !r.ops) return;
    var seen = {}, tabs = []; r.ops.forEach(function (o) { var t = o && (o.table || (o.params && o.params.table)); if (t && !seen[t]) { seen[t] = 1; tabs.push(t); } });
    if (tabs.length) PE.noteTouched(tabs);
  }
  function modelRun(spec, cb) {
    var ML = global.ModelLayer;
    if (!ML || typeof withBundle !== 'function') { cb(null); return; }
    _needThen(spec && spec.table, function () { _modelRunNow(spec, cb, ML); });
  }
  function _modelRunNow(spec, cb, ML) {
    // §TIP_READ_HYDRATED: the tip shadow needs the sidecar; LC.SIDE is hydrated lazily (withSidecar), so a read that
    // lands before the first commit/hydration used to see the raw bundle (a saved tax edit read back as the seed 0%).
    // Wait for the sidecar (cb(null) if absent -> raw bundle, as before) so every model read folds the op log.
    withSidecar(function () { withBundle(function (db) {
      if (typeof _coBindUdf === "function") _coBindUdf(db);   // the stored-function UDFs (bomPriceStd, invoiceOpen ...) are on THIS db before any model transaction reads it (MProductPricing: 'no such function: bomPriceStd' rejected every line save as ProductNotOnPriceList)
      var sh = LC.SIDE ? _tipShadowOn(db, _sideTables(LC.SIDE)) : [], r = null;
      try { r = ML.run(_modelQuery(db), _modelEnv(), spec); }
      catch (e) { console.log('§MODEL-ERR ' + (e && e.message)); r = null; }
      finally { _tipShadowOff(db, sh); }
      if (r && r.log) r.log.forEach(function (l) { console.log(l); });
      _noteTouched(r);
      cb(r);
    }); });
  }
  // §19.21 (bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md, W-HELP-PEEK): the help peek's run. The SAME setup as a model transaction (_modelRunNow: the sidecar folded in,
  //   the UDFs bound, the tip shadow on), but fn gets the database itself so DocPeek.peek can wrap its trial in BEGIN … ROLLBACK. Nothing is committed, appended or persisted.
  function peekRun(fn, cb) {
    if (typeof withBundle !== 'function') { cb(null); return; }
    withSidecar(function () { withBundle(function (db) {
      if (!db) { cb(null); return; }
      if (typeof _coBindUdf === "function") _coBindUdf(db);
      var sh = LC.SIDE ? _tipShadowOn(db, _sideTables(LC.SIDE)) : [], r = null;
      try { r = fn(db, _modelQuery(db), _modelEnv()); }
      catch (e) { console.log('§HELP_PEEK error ' + (e && e.message)); r = null; }
      finally { _tipShadowOff(db, sh); }
      cb(r);
    }); });
  }
  function fireBeforeSaveHooks(e, vals, orig, cb, id) {
    var MV = global.AdModelVal;
    if (!MV || typeof withBundle !== 'function') { cb(null); return; }
    _needThen(e && e.key, function () { _fireBeforeSaveNow(e, vals, orig, cb, MV, id); });
  }
  function _fireBeforeSaveNow(e, vals, orig, cb, MV, id) {
    withBundle(function (db) {
      var out = null;
      if (typeof _coBindUdf === "function") _coBindUdf(db);   // same: the model beforeSave (MOrderLine pricing) calls the stored-function UDFs
      try {
        var b = _mvB3(db);
        if (!_mvAllInstalled) { _mvAllInstalled = true; var ins = _installAllModelVal(b, db); console.log('§AD-MODELVAL-LIVE installed-all registry=' + ins.length + ' [' + ins.join(',') + ']'); }
        // GAP (d): no ported hook for this table → fireHooks returns fired=0, ok=true (a clean no-op, not a gate).
        var rec = {}, k;
        if (orig) for (k in orig) rec[k.toLowerCase()] = orig[k];
        for (k in vals) rec[k.toLowerCase()] = vals[k];
        // WO-36: the record's key travels with the record (PO.get_ID() is known inside beforeSave): a changed row's hook that writes a CHILD (RequestEventHandler's History / Update row) needs its parent id
        var pkc = String(e.key).toLowerCase() + '_id'; if (orig && id != null && rec[pkc] == null) { rec[pkc] = id; orig = Object.assign({}, orig); orig[pkc] = id; }
        var info = { table: e.key, record: rec, recordOld: orig || null };
        // ctx = the session document defaults the beforeSave hooks read (iDempiere's Env #context): chiefly the
        //   default Warehouse, which MOrder.warehouseMandatory fills from ctx when the order carries none. NON-INVENT:
        //   the warehouse is the session org's own active warehouse (else the client's first), read from m_warehouse.
        // FS-13 (§FS2k): the hooks read the TIP, not the raw bundle — MOrder.setBPartner (MOrder.java:752-774) must
        // see a location the user just created. Session-written tables are shadowed for this call only.
        var shadowed = _tipShadowOn(db, LC.SIDE ? _sideTables(LC.SIDE) : ['c_bpartner_location', 'c_location', 'ad_user', 'c_bpartner']);
        var v;
        try {
          v = MV.fireHooks('BEFORE_SAVE', info, _docCtx(b));
          // the model class's own beforeSave (MOrderLine/MInvoiceLine/MPayment … — model_*.js) + BEFORE_NEW|CHANGE validators
          var ML = global.ModelLayer;
          if (v.ok && ML && typeof ML.run === 'function') {
            var mr = ML.run(_modelQuery(db), _modelEnv(), { table: e.key, timing: 'BEFORE_SAVE', record: Object.assign({}, rec, info.derived || {}), old: orig || null, isNew: !orig });
            if (!mr.ok) { v = { ok: false, fired: v.fired, blocked: 'model.beforeSave', error: mr.error || mr.msg }; (mr.log || []).forEach(function (l) { console.log(l); }); }   // the model's own §MODEL-SEVERE lines say WHY (primary evidence)
            else if (mr.derived && Object.keys(mr.derived).length) { info.derived = Object.assign(info.derived || {}, mr.derived); console.log('§MODEL-BEFORE-SAVE table=' + e.key + ' derived=' + JSON.stringify(mr.derived)); }
          }
        } finally { _tipShadowOff(db, shadowed); }
        out = { ok: v.ok, fired: v.fired, blocked: v.blocked, error: v.error, derived: info.derived || null };
      } catch (er) { console.log('§AD-MODELVAL-LIVE error ' + (er && er.message) + ' → hooks skipped'); out = null; }
      cb(out);
    });
  }
  function openDeleteConfirm(e, wantId) {
    getRecord(e.key, function (rec) {
      var id = recId(e.key, rec);
      form.innerHTML = '<span class=cfx title=close>✕</span><div class=cfh>🗑 Delete ' + esc(fname(e.key)) + '</div>' +
        '<div class=cfbody><p class=cfwarn>This records a <b>reversible tombstone</b> op — the row is not erased; the History ↶ can reverse it.</p>' +
        '<p class=cfdim>target id: ' + esc(id == null ? '(new/none)' : id) + '</p></div>' +
        '<div class=cfnav><span class=cfnote>dry-run</span><span class=cfgrow></span><button class=cfb id=cfCancel>Cancel</button><button class="cfb cfdel" id=cfDel>Delete (tombstone)</button></div>';
      form.className = 'open';
      form.querySelector('.cfx').addEventListener('click', closeForm);
      form.querySelector('#cfCancel').addEventListener('click', closeForm);
      form.querySelector('#cfDel').addEventListener('click', function () { applyOp(CORE.buildOp('delete', e, {}, rec, { id: id }), e); closeForm(); });
    }, wantId);
  }
  // closeForm(opts) — opts.saved===true after a committed Save: clear the draft (it's now official), no buffering.
  // A plain close/cancel/nav (or an Event from an onclick listener — no .saved) BUFFERS the dirty typing first.
  function closeForm(opts) {
    _cancelQuietBuffer();
    var saved = opts && opts.saved === true;
    var inline = !!_inlineHost;
    var fverb = _formCtx ? _formCtx.verb : null;
    if (_formCtx && _formCtx.verb === 'update') {
      if (saved) { var st = _draftStore(); if (st) draftClear(st, _formCtx.e.key, _formCtx.id); _clearDraftPip(_formCtx.e.key, _formCtx.id); }
      else if (!inline) _bufferDraft();   // inline nav-buffer = beforeunload (P5 wires the explicit needSave flush)
    }
    _formCtx = null;
    if (inline) {
      var io = _inlineOpts, pend = _inlinePendingNew, ih = _inlineHost;
      _inlineHost = null; _inlineBaseline = null; _inlineOpts = null; _inlinePendingNew = false; fhost = form;   // let go first: onDirty below may make the page's other editor the current one
      // inline saved → clear dirty in place; the host's overlay:committed refold re-mounts the editor from the new tip.
      if (saved) {
        ['save', 'savenew', 'ignore'].forEach(function (v) { var b = ih.querySelector('.ic-vb[data-v="' + v + '"]'); if (b) b.disabled = true; });
        var p2 = ih.querySelector('.ic-dirty'); if (p2) p2.style.display = 'none';
        if (io && typeof io.onDirty === 'function') { try { io.onDirty(false); } catch (e) {} }
      }
      // a saved CREATE leaves new-mode: Save&New → a fresh blank record (pend); plain Save → host shows the new row.
      if (saved && fverb === 'create' && io) {
        if (pend && typeof io.onNew === 'function') io.onNew();
        else if (typeof io.afterSaveCreate === 'function') io.afterSaveCreate();
      }
      return;
    }
    form.className = ''; form.innerHTML = '';
  }

  // ════════════════════════════════════════════════════════════════════════
  // GP3 SIGNED-WRITE SEAM — the deployed Process ▶ becomes a REAL signed write (W-CRUD-WRITELOOP-OVERLAY).
  // DECIDED (GUIDE_SHOWME_PROCESS GP3): sidecar log + read-the-tip. Ops commit to a SEPARATE in-memory
  // kernel_ops DB persisted under its OWN IndexedDB key; glassbowl_data.db stays the IMMUTABLE baseline.
  // The signed kernel is the production W-CHAIN one (kernel_ops.js → window.KernelOps), loaded as a peer
  // <script>. If it (or sql.js) is absent we fall back to the E2 dry-run — never a silent failure.
  // ════════════════════════════════════════════════════════════════════════
  // _bimStoreSync — every commit and every History reversal passes _sidePersist: a pushed Project Order row they touched is copied to the viewer's store (bim_orders_overlay.js syncRows). Never fails the commit. §DEL
  function _bimStoreSync(rows) {
    var B = global.BimOrdersOverlay, list = B && B.touched ? B.touched(rows) : [];
    if (!list.length || !global.SQL) return;
    try { withTipQuery(function (q) { B.syncRows(global.SQL, q, list); }); } catch (e) { console.log('§BIM_PUSH_WRITE error ' + (e && e.message)); }
  }
  // _relayPush — Implementing ERP_MULTIUSER_CONCURRENCY_POC.md §Relay Wiring item 1 — Witness: W-N-CONVERGE.
  // Best-effort, fire-and-forget: register the just-appended row(s) with the relay (erp_sync_relay.js's
  // pushRows, dedup by op_uuid at the relay — W-RELAY). No-op (Promise.resolve) if erp_sync_relay.js isn't
  // loaded or no ?relay= was given — the whole append-only fix behaves exactly as before with no relay.
  // NEVER throws into the commit path: a relay-down/unreachable failure is logged, not fatal to the save.
  function _relayPush(rows) {
    var S = (typeof global.ErpSyncRelay !== 'undefined') ? global.ErpSyncRelay : null;
    if (!S || !S.isEnabled || !S.isEnabled()) return Promise.resolve();
    return S.pushRows(rows).catch(function (e) { console.warn('§SYNC_RELAY push error', e && e.message); });
  }
  // _deliverCommitted - the transaction's after-commit OBSERVE moment (bim-compiler prompts/TEAM_REPLICATION_PLUGIN_STUDY.md §13.2, 2.4; legacy TrxEventListener.afterCommit): the rows this commit
  //   just appended (the same ones _relayPush sees) + the live sidecar to read, to every subscriber of twin/trx/afterCommit on the bus (ad_modelval deliverCommitted), awaited in order. Generic: the
  //   host names no subscriber (the Team adapter, erp/team_sync.js, is one). Without the bus or a subscriber it is one resolved promise. Never throws into the commit path.
  function _deliverCommitted(rows, db) {
    var MV = global.AdModelVal;
    if (!MV || typeof MV.deliverCommitted !== 'function') return Promise.resolve();
    return Promise.resolve(MV.deliverCommitted(rows, { db: db })).catch(function (e) { console.warn('§BUS_COMMITTED error', e && e.message); });
  }
  // syncNow — Implementing ERP_MULTIUSER_CONCURRENCY_POC.md §Relay Wiring item 2 — Witness: W-N-CONVERGE.
  // The manual Sync trigger's ACTUAL orchestration (crud_overlay.js is the caller, per the spec's
  // separation of concern — erp_sync_relay.js is transport-only). Reuses, verbatim, the SAME cross-tab
  // commit lock (_withFreshSide) + fresh-hydrate a commit already uses, so a sync can never interleave
  // with a same-tab-group commit mid-flight; and reuses, verbatim, window.ErpSyncFSM.rebase() — the
  // PROVEN rewind→apply-canonical→replay-pending→re-seal loop (scripts/test_kernel_relay.js W-RELAY,
  // scripts/test_kernel_rebase.js W-REBASE) — no new merge/seal logic is written here. After rebase
  // rewrites+reseals the in-memory LC.SIDE table, the merged canonical state is snapshotted
  // (K.allRowsPlain, the SAME primitive F10's legacy-blob migration already uses) and appended as NEW
  // records into the append-only `ops` IDB store (K.appendOpsRecords, add()-only — never a put()/blob
  // overwrite) so a reload or a sibling tab's next hydrate replays to the SAME merged tip too.
  function syncNow(cb) {
    var K = kernel();
    var S = (typeof global.ErpSyncRelay !== 'undefined') ? global.ErpSyncRelay : null;
    var FSM = (typeof global.ErpSyncFSM !== 'undefined') ? global.ErpSyncFSM : null;
    var RC = (typeof global.ErpRelayClient !== 'undefined') ? global.ErpRelayClient : null;
    var relayUrl = S && S.relayUrl();
    if (!relayUrl || !K || !FSM || !RC) {
      console.log('§SYNC_RELAY syncNow SKIP relay=' + !!relayUrl + ' kernel=' + !!K + ' fsm=' + !!FSM + ' client=' + !!RC);
      if (cb) cb({ ok: false, reason: 'relay not configured/loaded' });
      return;
    }
    withSidecar(function (db) {
      if (!db) { console.log('§SYNC_RELAY syncNow SKIP sidecar-absent'); if (cb) cb({ ok: false, reason: 'sidecar absent' }); return; }
      if (LC.LEDGER && _unsupported('syncNow (relay rebase)')) { if (cb) cb({ ok: false, reason: 'ledger file mode' }); return; }
      _withFreshSide(K, function (freshDb, done) {
        var relayClient = RC.createRelayClient(relayUrl);
        Promise.resolve(FSM.rebase(freshDb, K, relayClient)).then(function (r) {
          var allRows = K.allRowsPlain(freshDb);
          return K.appendOpsRecords(LC.IDB, OPS_STORE, allRows).then(function () {
            return Promise.resolve(K.verifyChain(freshDb)).then(function (v) {
              console.log('§SYNC_RELAY syncNow applied=' + r.applied + ' tip=' + (v && v.tip) + ' len=' + (v && v.len) + ' verifyChain=' + (v && v.ok ? 'ok' : 'FAIL'));
              done();
              if (cb) cb({ ok: true, applied: r.applied, tip: v && v.tip, len: v && v.len, verify: v });
            });
          });
        }).catch(function (e) {
          console.warn('§SYNC_RELAY syncNow error', e && e.message);
          done();
          if (cb) cb({ ok: false, error: e && e.message });
        });
      });
    });
  }
  global.crudSyncNow = syncNow;   // witness/host seam — a real button click (or a host affordance) calls this

  // dryProcess — the E2 fallback (kernel/sql.js absent): log the op, paint the bar, mark dry-run.
  function dryProcess(op) {
    console.log('§CRUD process key=' + op.key + ' action=' + op.action + ' from=' + op.from + ' to=' + op.to + ' (dry) op=DOC_ACTION outcome=' + op.outcome + (op.unmet && op.unmet.length ? ' unmet=' + op.unmet.join(',') : ''));
    setDocStatus(op.key, op.to, op.outcome, op.unmet);
    docDot(CORE.docLabel(op, fname(op.key)) + ' (dry)', op);
    toast('PROCESS ' + fname(op.key) + ' → ' + op.to + (op.outcome === 'in-progress' ? ' (In Progress — unmet condition)' : ' (Completed)') + ' — dry-run');
  }
  // Implementing SO_FULL_CRUD_GAP.md T1 (GAP 1) — Witness: W-SO-COMPLETE-UI.
  // completeFanout — EXTRACT the completeIt consequence set for a c_order Complete from the PROVEN engine
  // (window.ERPEngine.completeOrder — W-FOLD-COMPLETE, oracle-equivalent to the cent headless): order
  // header + lines read from the IMMUTABLE bundle, fan-out flags from the EXTRACTED DOCPOLICY decision
  // table (crud_ops.json __meta.docPolicy ← erp_rules.db ← real c_doctype). The overlay only ASSEMBLES —
  // the engine supplies every quantity; nothing is re-derived here (non-invent).
  // GL postings (fact_acct) are COVERAGE-GATED on this surface, honestly (the posting-preview data-gate
  // pattern): the bundle carries no c_ordertax (a fresh order's invoice tax legs are non-derivable) and
  // post_resolver is not mounted — the omission is LOGGED, never faked. Ship/Invoice creation still works.
  // cb(fanout|null): null → the honest status-only group (engine absent / non-CO / no policy / re-complete).
  // Implementing ERP_P2P_INVOICE_MATCH.md §Fix 3/5 — Witness: W-FOLD-MATCHPO/W-FOLD-MATCHINV. Generalized
  // from c_order-only to also dispatch m_inout (Receipt CO → M_MatchPO, completeReceipt) and c_invoice
  // (Invoice CO → M_MatchInv, completeInvoice — already written in erp_engine.js, just never reached this
  // dispatcher before). Same CO/success/re-complete gate, same withBundle/SELECT*/lower-case convention —
  // only the per-table body differs (each table's own completeFanout<X> below).
  function completeFanout(op, cb) {
    // ONE generic DocAction for every table that has a registered DocAction class (ModelLayer — the iDempiere
    // DocumentEngine/workflow path, bim-compiler prompts/ERP_MODEL_LAYER.md §Seams). The per-table branches below
    // remain only for hosts that do not load the model layer (glassbowl.html).
    var ML = global.ModelLayer;
    if (ML && typeof ML.docActionFor === 'function' && ML.docActionFor(op.key) && op.outcome !== 'illegal' && op.action && op.id != null) {
      var impl = ML.docActionFor(op.key);
      var meth = { PR: 'prepareIt', CO: 'completeIt', WC: 'completeIt', AP: 'approveIt', RJ: 'rejectIt', VO: 'voidIt', CL: 'closeIt', RC: 'reverseCorrectIt', RA: 'reverseAccrualIt', RE: 'reActivateIt' }[op.action];
      if (meth && typeof impl[meth] === 'function') {
        modelRun({ table: op.key, timing: 'DOCACTION', id: op.id, action: op.action }, function (r) {
          if (!r) { cb(null); return; }
          console.log('§MODEL-DOCACTION table=' + op.key + ' id=' + op.id + ' action=' + op.action + ' ok=' + r.ok + ' status=' + r.status + ' ops=' + r.ops.length +
            ' tables=' + JSON.stringify(r.ops.reduce(function (m, x) { var k = x.table + ':' + String(x.op_type).replace('CRUD_', ''); m[k] = (m[k] || 0) + 1; return m; }, {})) + (r.msg ? ' msg="' + r.msg + '"' : ''));
          if (!r.ok) { cb({ abort: r.msg || ('DocAction ' + op.action + ' → ' + r.status) }); return; }
          op.to = r.status; op.outcome = r.status === 'IP' ? 'in-progress' : 'success';
          cb({ ops: r.ops, model: true, observed: r.observed });
        });
        return;
      }
      console.log('§MODEL-NAMED table=' + op.key + ' action=' + op.action + ' — the ' + op.key + ' DocAction class does not implement it yet → status-only (FSM) group');
    }
    if (!(op.action === 'CO' && op.to === 'CO' && op.outcome === 'success')) { cb(null); return; }
    if (op.from === 'CO') { console.log('§' + fname(op.key) + '-COMPLETE fan-out skipped: already CO (no duplicate consequence docs)'); cb(null); return; }
    if (op.key === 'c_order')  { completeFanoutOrder(op, cb);   return; }
    if (op.key === 'm_inout')  { completeFanoutReceipt(op, cb); return; }
    if (op.key === 'c_invoice') { completeFanoutInvoice(op, cb); return; }
    cb(null);
  }

  // ══ FS-15 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2m — Witness: W-ERP-FIRST-SETUP S20b) ═══════════════════
  function _fs15Today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function _fs15Std() {
    var A = global.APP || {};
    return (A.actor != null || A.clientId != null) ? { actor: A.actor, clientId: A.clientId, orgId: A.orgId != null ? A.orgId : 0 } : null;
  }
  function completeFanoutOrder(op, cb) {
    var E = (typeof global.ERPEngine !== 'undefined') ? global.ERPEngine : null;
    if (!E || typeof E.completeOrder !== 'function' || typeof withBundle !== 'function' || op.id == null) {
      console.log('§SO-COMPLETE fan-out gated: ' + (E ? 'bundle/id absent' : 'ERPEngine not mounted') + ' → status-only group (honest)');
      cb(null); return;
    }
    // FS-7 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2f — Witness: W-ERP-FIRST-SETUP S20). The header and
    // lines are read through CORE.listTip (bundle base + the signed sidecar's CRUD ops) — the read
    // completeFanoutReceipt already uses — so an order typed THIS session reaches the fan-out instead of being
    // gated as "not in bundle". Raw SELECT * keys are lower-cased (the engine reads lower-case fields).
    withBundle(function (db) {
      var baseHdr = _rawRows(db, 'SELECT * FROM c_order WHERE c_order_id=' + Number(op.id));
      var baseLines = _rawRows(db, 'SELECT * FROM c_orderline WHERE c_order_id=' + Number(op.id));
      var run = function (sdb) {
        var fanout = null;
        try {
          var hdrRows = baseHdr, lineRows = baseLines;
          if (sdb) {
            try { var f1 = CORE.listTip(sdb, 'c_order', 'c_order_id', baseHdr, null); hdrRows = (f1 && f1.rows) || baseHdr; } catch (e1) {}
            try { var f2 = CORE.listTip(sdb, 'c_orderline', 'c_orderline_id', baseLines, null); lineRows = (f2 && f2.rows) || baseLines; } catch (e2) {}
          }
          var lcRow = function (r) { var o = {}; for (var k in r) if (Object.prototype.hasOwnProperty.call(r, k)) o[String(k).toLowerCase()] = r[k]; return o; };
          var order = hdrRows.map(lcRow).filter(function (r) { return String(r.c_order_id) === String(op.id); })[0];
          if (!order) { console.log('§SO-COMPLETE fan-out gated: order ' + op.id + ' not found (bundle+sidecar) → status-only'); cb(null); return; }
          var lines = lineRows.map(lcRow).filter(function (r) { return String(r.c_order_id) === String(op.id); })
            .map(function (r) { return { c_orderline_id: r.c_orderline_id, m_product_id: r.m_product_id, qtyordered: r.qtyordered }; });
          // MOrder.prepareIt copies C_DocTypeTarget_ID into C_DocType_ID (MOrder.java:1619,1624; 0 = not yet set)
          var tgt = idSet(order.c_doctypetarget_id) ? order.c_doctypetarget_id : null;
          var dtId = (tgt != null && (/^(DR|IP|IN)$/.test(String(op.from || 'DR')) || !(idSet(order.c_doctype_id)))) ? tgt : order.c_doctype_id;
          var policy = CORE.docPolicyFor(STORE, dtId), psrc = 'docPolicy';
          if (!policy) {
            // A doc type minted at run time (a born tenant's, FS-1) cannot be in the static table: read the SAME
            // flags from its own C_DocType row and apply MOrder.completeIt's rule — shipment when DocSubTypeSO is
            // WI/WP/WR or (PR and IsAutoGenerateInout) (MOrder.java:2178, :2254-2259); invoice when WR/WI or
            // (PR and IsAutoGenerateInvoice) (:2198-2200). No row → gated, never a defaulted 'Y'.
            var dr = _rawRows(db, 'SELECT docsubtypeso, isautogenerateinout, isautogenerateinvoice FROM c_doctype WHERE c_doctype_id=' + Number(dtId))[0];
            if (dr) {
              var st = String(dr.docsubtypeso || ''), yi = String(dr.isautogenerateinout || 'N') === 'Y', yv = String(dr.isautogenerateinvoice || 'N') === 'Y';
              policy = { isautogenerateinout: (/^(WI|WP|WR)$/.test(st) || (st === 'PR' && yi)) ? 'Y' : 'N',
                         isautogenerateinvoice: (/^(WR|WI)$/.test(st) || (st === 'PR' && yv)) ? 'Y' : 'N', docsubtypeso: st || null };
              psrc = 'c_doctype-row(MOrder rule)';
            }
          }
          if (!policy) { console.log('§SO-COMPLETE fan-out gated: no DOCPOLICY for c_doctype_id=' + dtId + ' (extract gap — never defaulted to Y)'); cb(null); return; }
          var ops = E.completeOrder(order, lines, policy).filter(function (o) { return o.op_type !== 'SET_STATUS'; });
          // FS-15 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2m — Witness: W-ERP-FIRST-SETUP S20/S20b): the engine
          // DECIDES (its skeleton op count stays `engineOps`); the documents themselves are BUILT here as CRUD_CREATE rows
          // (MInOut(order)/MInvoice(order) + setShipLine/setOrderLine + calculateTaxTotal) so every window can read them.
          var built = null;   // FS-15 document builder superseded by model_order.js (hosts with ModelLayer never reach here)
          console.log('§SO-FANOUT order=' + op.id + ' doctype=' + dtId + ' policy(io,inv)=' + policy.isautogenerateinout + ',' + policy.isautogenerateinvoice +
                      ' policySrc=' + psrc + ' header=' + (baseHdr.length ? 'bundle' : 'sidecar') + ' lines=' + lines.length + ' engineOps=' + ops.length +
                      ' crudOps=' + (built ? built.ops.length : 0) + (built && built.note ? ' note="' + built.note + '"' : '') + ' gl=post-after-commit');
          fanout = built && built.ops.length ? { ops: built.ops, docs: built.docs, glGate: 'post-after-commit' } : (ops.length ? { ops: ops, glGate: 'skeleton' } : null);
        } catch (er) { console.log('§SO-COMPLETE fan-out error ' + (er && er.message) + ' → status-only group'); fanout = null; }
        cb(fanout);
      };
      if (typeof withSidecar === 'function') withSidecar(run); else run(null);
    });
  }

  // _rawRows — SELECT * against the raw bundle, lower-cased columns, plain array of objects. Shared by the
  // two fold-based fanouts below (Implementing ERP_P2P_INVOICE_MATCH.md §Fix 3/5).
  function _rawRows(db, sql) {
    var r = db.exec(sql);
    if (!r.length) return [];
    return r[0].values.map(function (v) { var o = {}; r[0].columns.forEach(function (c, i) { o[String(c).toLowerCase()] = v[i]; }); return o; });
  }

  // completeFanoutReceipt — M_InOut Complete → M_MatchPO (Implementing ERP_P2P_INVOICE_MATCH.md §Fix 3).
  // Unlike completeFanoutOrder's raw-bundle SELECT (which only ever finds a SEED row — a manually-created
  // Receipt lives ONLY as CRUD_CREATE ops in the sidecar's kernel_ops, per §Fix 2026-07-21's own listTip/
  // readTip discovery for renderOrderPicker), this reads via CORE.listTip fold — baseRows (raw, usually
  // empty for a fresh tenant) overlaid with every CRUD_CREATE for m_inout/m_inoutline. No DOCPOLICY gate —
  // real Java (MInOut.completeIt()) gates purely on IsSOTrx, which completeReceipt() itself checks.
  function completeFanoutReceipt(op, cb) {
    var E = (typeof global.ERPEngine !== 'undefined') ? global.ERPEngine : null;
    if (!E || typeof E.completeReceipt !== 'function' || typeof withBundle !== 'function' || typeof withSidecar !== 'function' || op.id == null) {
      console.log('§RECEIPT-COMPLETE fan-out gated: ' + (E ? 'bundle/sidecar/id absent' : 'ERPEngine not mounted') + ' → status-only group (honest)');
      cb(null); return;
    }
    withBundle(function (db) {
      var baseHdr = _rawRows(db, 'SELECT * FROM m_inout');
      var baseLines = _rawRows(db, 'SELECT * FROM m_inoutline');
      withSidecar(function (sdb) {
        var fanout = null;
        try {
          var hdrRows = baseHdr, lineRows = baseLines;
          if (sdb) {
            try { var f1 = CORE.listTip(sdb, 'm_inout', 'm_inout_id', baseHdr, null); hdrRows = (f1 && f1.rows) || baseHdr; } catch (e1) {}
            try { var f2 = CORE.listTip(sdb, 'm_inoutline', 'm_inoutline_id', baseLines, null); lineRows = (f2 && f2.rows) || baseLines; } catch (e2) {}
          }
          var receipt = hdrRows.filter(function (r) { return String(r.m_inout_id) === String(op.id); })[0];
          if (!receipt) { console.log('§RECEIPT-COMPLETE fan-out gated: receipt ' + op.id + ' not found (bundle+sidecar) → status-only'); cb(null); return; }
          var lines = lineRows.filter(function (r) { return String(r.m_inout_id) === String(op.id); });
          // §E4 (prompts/ERP_STOCK_EFFECT.md) — the STOCK EFFECT needs the doctype's DocBaseType, which is
          // MInOut.getMovementType's only input besides IsSOTrx. Read from the bundle's own c_doctype; when
          // it cannot be read, stockMoves emits ZERO ops and says why — never a guessed inventory sign.
          var dbt = null;
          try {
            var dtr = _rawRows(db, 'SELECT docbasetype FROM c_doctype WHERE c_doctype_id=' + Number(receipt.c_doctype_id));
            dbt = dtr.length ? dtr[0].docbasetype : null;
          } catch (edt) { dbt = null; }
          var all = E.completeReceipt(receipt, lines, { docBaseType: dbt });
          var ops = all.filter(function (o) { return o.op_type !== 'SET_STATUS'; });
          var trx = ops.filter(function (o) { return o.table === 'M_Transaction'; });
          console.log('§RECEIPT-FANOUT receipt=' + op.id + ' issotrx=' + receipt.issotrx + ' lines=' + lines.length +
                      ' matchPoOps=' + ops.filter(function (o) { return o.table === 'M_MatchPO'; }).length +
                      ' docBaseType=' + JSON.stringify(dbt) + ' stockOps=' + trx.length +
                      ' movementtype=' + (trx.length ? trx[0].movementtype : 'none') +
                      ' netQty=' + trx.reduce(function (a, o) { return a + Number(o.movementqty || 0); }, 0));
          fanout = ops.length ? { ops: ops, glGate: 'none' } : null;
        } catch (er) { console.log('§RECEIPT-COMPLETE fan-out error ' + (er && er.message) + ' → status-only group'); fanout = null; }
        cb(fanout);
      });
    });
  }

  // completeFanoutInvoice — C_Invoice Complete → M_MatchInv (Implementing ERP_P2P_INVOICE_MATCH.md §Fix 5).
  // erp_engine.js's completeInvoice() was written earlier (O2C lane) but never reached the live UI's
  // dispatcher until this fix — same listTip-fold convention as completeFanoutReceipt above (a manually-
  // created vendor invoice is equally sidecar-only, never in the raw bundle).
  function completeFanoutInvoice(op, cb) {
    var E = (typeof global.ERPEngine !== 'undefined') ? global.ERPEngine : null;
    if (!E || typeof E.completeInvoice !== 'function' || typeof withBundle !== 'function' || typeof withSidecar !== 'function' || op.id == null) {
      console.log('§INVOICE-COMPLETE fan-out gated: ' + (E ? 'bundle/sidecar/id absent' : 'ERPEngine not mounted') + ' → status-only group (honest)');
      cb(null); return;
    }
    withBundle(function (db) {
      var baseHdr = _rawRows(db, 'SELECT * FROM c_invoice');
      var baseLines = _rawRows(db, 'SELECT * FROM c_invoiceline');
      withSidecar(function (sdb) {
        var fanout = null;
        try {
          var hdrRows = baseHdr, lineRows = baseLines;
          if (sdb) {
            try { var f1 = CORE.listTip(sdb, 'c_invoice', 'c_invoice_id', baseHdr, null); hdrRows = (f1 && f1.rows) || baseHdr; } catch (e1) {}
            try { var f2 = CORE.listTip(sdb, 'c_invoiceline', 'c_invoiceline_id', baseLines, null); lineRows = (f2 && f2.rows) || baseLines; } catch (e2) {}
          }
          var invoice = hdrRows.filter(function (r) { return String(r.c_invoice_id) === String(op.id); })[0];
          if (!invoice) { console.log('§INVOICE-COMPLETE fan-out gated: invoice ' + op.id + ' not found (bundle+sidecar) → status-only'); cb(null); return; }
          var lines = lineRows.filter(function (r) { return String(r.c_invoice_id) === String(op.id); });
          var ops = E.completeInvoice(invoice, lines, null).filter(function (o) { return o.op_type !== 'SET_STATUS'; });
          console.log('§INVOICE-FANOUT invoice=' + op.id + ' issotrx=' + invoice.issotrx + ' lines=' + lines.length + ' matchInvOps=' + ops.length);
          fanout = ops.length ? { ops: ops, glGate: 'none' } : null;
        } catch (er) { console.log('§INVOICE-COMPLETE fan-out error ' + (er && er.message) + ' → status-only group'); fanout = null; }
        cb(fanout);
      });
    });
  }


  // commitProcess — the REAL signed write loop (W-CHAIN), now via §I-K commitGroup (Phase 3, UI tier):
  // completeFanout → buildDocActionGroup → commitGroup(db, groupOps, {gid}) → verifyChain → persist
  // sidecar → paint #docStatusBar from the COMMITTED `to`. commitGroup folds the ops all-or-none and
  // SEALS ONCE from the tip (the I-D win — not a whole-log reseal). T1 (W-SO-COMPLETE-UI): a c_order
  // Complete now carries the engine's consequence ops (ship + invoice creates) ahead of SET_STATUS; the
  // committed op is stamped with the gid so the history MOMENT carries the WHOLE group (Part B).
  function _settleProcess(op, v) { if (op && typeof op.settled === 'function') { var f = op.settled; op.settled = null; try { f(v); } catch (e) { console.log('§CRUD process settled-callback error ' + (e && e.message)); } } }   // §38 K2, once per op
  function commitProcess(op) {
    var K = kernel();
    withSidecar(function (db) {
      if (!db || !K || typeof K.commitGroup !== 'function') { console.log('§CRUD process key=' + op.key + ' kernel/sql.js/commitGroup absent → DRY fallback'); dryProcess(op); return; }
      // Implementing ERP_OPLOG_APPEND_ONLY_FIX.md F3/F4 — Witness: W-COMMIT-LOCK (see commitCrud /
      // _withFreshSide's own header for the full rationale — same cross-tab mutex, same DocAction path).
      _withFreshSide(K, function (freshDb, done) {
      // T4 (GAP 4): a DocAction (Complete/Close/Void) is an ownerGated mutation of an owned document —
      // gate owner+CAS BEFORE the seal; a non-owner / stale-CAS process is REJECTED (toast, no dot, no
      // fan-out), never silently sealed. Non-gated doctypes pass through unchanged.
      _gateForOwnedWrite(op.ownerGated ? op : { ownerGated: false }, freshDb, function (gate) {
        if (!gate.ok) { _gateReject(op, gate); _settleProcess(op, { ok: false, reason: 'refused: ' + gate.reason }); done(); return; }
      completeFanout(op, function (fanout) {
      if (fanout && fanout.abort) {                             // DocumentEngine.processIt returned false → nothing is written (trx rollback)
        console.log('§CRUD process key=' + op.key + ' id=' + op.id + ' action=' + op.action + ' REFUSED by the model: ' + fanout.abort);
        toast('PROCESS ' + fname(op.key) + ' — ' + fanout.abort); _settleProcess(op, { ok: false, reason: String(fanout.abort) }); done(); return;
      }
      _serializeCommit(function () {                            // EXCLUSIVE: no interleaved async seal (batch-safe, same-tab)
        if (fanout && (fanout.docs || fanout.model)) fanout.ops = _resolveOpRefs(freshDb, fanout.ops);   // FS-15/model: FK = the creating op's synthetic pk
        var groupOps = CORE.buildDocActionGroup(op, fanout);   // PURE assembly: engine consequences + SET_STATUS last
        return Promise.resolve(K.commitGroup(freshDb, groupOps, _commitMeta())).then(function (res) {
          if (!res || res.committed !== true) { console.warn('§CRUD process commitGroup not-committed reason=' + (res && res.reason || '?')); _settleProcess(op, { ok: false, reason: 'not committed: ' + (res && res.reason || '?') }); dryProcess(op); return; }
          // T7 fix 2 (W-T7-INC): hot-path verify is tip-cached incremental (first call of a session is full).
          return Promise.resolve((K.verifyChainIncremental || K.verifyChain)(freshDb)).then(function (v) {
            return _sidePersist(K, freshDb, res.ids).then(function () {
              var lastId = res.ids[res.ids.length - 1];
              var row = freshDb.exec('SELECT op_uuid FROM kernel_ops WHERE id=' + lastId);
              var uuid = (row.length && row[0].values.length) ? row[0].values[0][0] : null;
              // T1 Part B: stamp the group onto the op BEFORE docDot — recordDocMoment stores the op
              // verbatim (v.docOp), so the ONE history dot carries the whole consequence group.
              op.gid = res.gid; op.groupN = res.ids.length;
              if (fanout && fanout.ops) {
                var nShip = 0, nInv = 0;
                fanout.ops.forEach(function (o) { if (o.op_type === 'CREATE_DOCUMENT') { if (o.table === 'M_InOut') nShip++; else if (o.table === 'C_Invoice') nInv++; } });
                if (fanout.docs) fanout.ops.forEach(function (o) { if (o.op_type === 'CRUD_CREATE' && !(o.fields && (o.fields.m_inout_id || o.fields.c_invoice_id))) { if (o.table === 'm_inout') nShip++; else if (o.table === 'c_invoice') nInv++; } });
                console.log('§SO-COMPLETE order=' + op.id + ' ship=' + nShip + ' invoice=' + nInv + ' gl=' + (fanout.docs ? 'post-after-commit' : 'gated') + ' sealed=Y gid=' + res.gid);
              }
              console.log('§CRUD process committed key=' + op.key + ' viaGroup=Y gid=' + res.gid + ' ops=' + res.ids.length + ' sealed=' + res.sealed + ' op_uuid=' + (uuid || 'null') + ' to=' + op.to + ' verifyChain=' + (v && v.ok ? 'ok' : 'FAIL'));
              if (fanout && fanout.observed) _deliverObserved(fanout.observed, res, 0, groupOps);   // post* of the saves the DocAction made, after its group committed
              setDocStatus(op.key, op.to, op.outcome, op.unmet);
              docDot(CORE.docLabel(op, fname(op.key)), op);
              var _tip = null; try { _tip = CORE.readTip(freshDb, String(op.key), op.id, _readBranch()); } catch (e) {}   // the status the committed group wrote (the op-log tip), else the op's own
              _settleProcess(op, { ok: true, to: _tip || op.to, gid: res.gid });
              toast('PROCESS ' + fname(op.key) + ' → ' + op.to + (op.outcome === 'in-progress' ? ' (In Progress)' : ' (Completed)') + ' — signed' + (v && v.ok ? '' : ' (verify FAIL!)'));
              // S1/J5 — announce the committed DOCUMENT action so a host (iDempiere chrome) re-reads the now-signed
              // DocStatus through its readTip overlay: the persisted CO shows + survives reload (op-log is the truth).
              try { global.dispatchEvent(new CustomEvent('overlay:committed',
                { detail: { table: op.table, op_type: 'DOC_ACTION', id: op.id == null ? null : op.id, to: op.to, action: op.action } })); } catch (ev) {}
            });
          });
        }).catch(function (er) { console.warn('§CRUD process commitGroup/verify error', er && er.message); _settleProcess(op, { ok: false, reason: 'not committed: ' + (er && er.message) }); dryProcess(op); });
      }).catch(function (er) { console.warn('§CRUD process commit error', er && er.message); _settleProcess(op, { ok: false, reason: 'not committed: ' + (er && er.message) }); dryProcess(op); }).then(function () { done(); }, function () { done(); });
      });
      });
      });
    });
  }

  // Implementing HISTORY_SESSION_EVENTS.md §A1-DOC — Witness: W-DOC-DOTS. One Z dot per COMMITTED doc
  // change; called ONLY from the commit funnel (applyOp / commitProcess / dryProcess), never from a
  // field/keystroke path — typing between commits stays in the input's native undo.
  // op (optional) carries {op_type, key, from, to} for A-GRAIL fold-back (§A-GRAIL).
  function docDot(label, op) { try { if (typeof global.recordDocMoment === 'function') global.recordDocMoment(label, op || null); } catch (e) {} }

  // A-GRAIL (HISTORY_SESSION_EVENTS.md §A-GRAIL) — Witness: W-FOLD-BACK.
  // foldBackDocOp: called by glassbowl.html scrubTo when moving BACKWARD past a DOC_ACTION dot.
  // T1 Part B (SO_FULL_CRUD_GAP.md, W-SO-COMPLETE-UI): the dot's gesture may be a GROUP (Complete =
  // ship + invoice + status sharing one gid) — CORE.foldBackGroup undoes the WHOLE gid in REVERSE
  // commit order (un-status, un-invoice, un-ship); a gid-less single op folds exactly as before.
  // glassbowl.html's foldDocOps → crudFoldBack(key,from,to) plumbing is REUSED UNCHANGED.
  function foldBackDocOp(key, fromStatus, toStatus) {
    var K = kernel();
    if (LC.LEDGER && K && K.foldMarkers) {   // §61: the undo is a new UNDO row in the shared file, never a re-appended id
      _ledgerMark(K, 'UNDO', function (db) { return CORE.foldBackGroup(db, K); }, function (g) {
        console.log('§FOLD-BACK key=' + key + ' status=' + (toStatus || '?') + '→' + fromStatus + ' ops=' + g.undone.length + ' ledger=marker'); setDocStatus(key, fromStatus, 'completed', []); });
      return;
    }
    withSidecar(function (db) {
      if (db && K && typeof K.undoOp === 'function') {
        var g = CORE.foldBackGroup(db, K);
        // F1 note: undo mutates existing row(s) (`undone` flag), it does not insert new ones — so the
        // append here re-appends a FRESH snapshot of each touched row id; replay's INSERT-OR-REPLACE
        // (kernel_ops.js replayRowsInto) makes the LATEST snapshot per id win on next hydration. This
        // path is outside F3's cross-tab lock scope (undo/redo isn't part of this CORE fix's commit
        // path) — same-tab correctness only, a known, named gap for a later session, not half-built.
        _sidePersist(K, db, g.undone.map(function (u) { return u.id; }));
        if (g.gid && g.undone.length > 1)
          console.log('§FOLD-BACK key=' + key + ' group=' + g.gid + ' reversed=' + g.labels.join(',') + ' ops=' + g.undone.length + ' status=' + (toStatus || '?') + '→' + fromStatus);
        else
          console.log('§FOLD-BACK key=' + key + ' status=' + (toStatus || '?') + '→' + fromStatus + ' undone_id=' + ((g.undone[0] && g.undone[0].id) || 'null'));
      } else {
        console.log('§FOLD-BACK key=' + key + ' status=→' + fromStatus + ' (dry — sidecar absent)');
      }
      setDocStatus(key, fromStatus, 'completed', []);
    });
  }
  // foldForwardDocOp: called when moving FORWARD through a DOC_ACTION dot (re-applies the gesture —
  // the WHOLE gid in commit order when it is a group; the single op otherwise).
  function foldForwardDocOp(key, toStatus) {
    var K = kernel();
    if (LC.LEDGER && K && K.foldMarkers) {   // §61: a new REDO row; redo reads undone=1 only, so a row the page did not trust (undone=2) never comes back
      _ledgerMark(K, 'REDO', function (db) { return CORE.foldForwardGroup(db, K); }, function (g) {
        console.log('§FOLD-FORWARD key=' + key + ' status=→' + toStatus + ' ops=' + g.redone.length + ' ledger=marker'); setDocStatus(key, toStatus, 'completed', []); });
      return;
    }
    withSidecar(function (db) {
      if (db && K && typeof K.redoOp === 'function') {
        var g = CORE.foldForwardGroup(db, K);
        _sidePersist(K, db, g.redone.map(function (u) { return u.id; }));   // see foldBackDocOp note above
        if (g.gid && g.redone.length > 1)
          console.log('§FOLD-FORWARD key=' + key + ' group=' + g.gid + ' reapplied=' + g.labels.join(',') + ' ops=' + g.redone.length + ' status=→' + toStatus);
        else
          console.log('§FOLD-FORWARD key=' + key + ' status=→' + toStatus);
      } else {
        console.log('§FOLD-FORWARD key=' + key + ' status=→' + toStatus + ' (dry — sidecar absent)');
      }
      setDocStatus(key, toStatus, 'completed', []);
    });
  }
  global.crudFoldBack = foldBackDocOp;
  global.crudFoldForward = foldForwardDocOp;

  // dryCrud — the E2 fallback for a CRUD verb (kernel/sql.js absent): log the op, drop a Z dot. The
  // change is NOT persisted (honest dry-run) — getRecord then shows the stale bundle row.
  function dryCrud(op) {
    _opDone(op, { ok: false, error: 'not committed' });
    _settleSave({ ok: false, reason: 'dry-not-committed' });
    if (op.op_type === 'CRUD_CREATE')      console.log('§CRUD create key=' + op.key + ' (dry) op=CRUD_CREATE fields=' + JSON.stringify(op.fields) + ' ownerGated=' + (op.ownerGated ? 'Y' : 'N') + ' cas=' + (op.cas || '-'));
    else if (op.op_type === 'CRUD_UPDATE') console.log('§CRUD update key=' + op.key + ' field=' + Object.keys(op.changes).join(',') + ' (dry) op=CRUD_UPDATE changes=' + JSON.stringify(op.changes));
    else if (op.op_type === 'CRUD_DELETE') console.log('§CRUD delete key=' + op.key + ' tombstone=Y reversible=Y (dry) op=CRUD_DELETE id=' + op.id);
    docDot(CORE.docLabel(op, fname(op.key)), op);
    toast(op.verb.toUpperCase() + ' ' + fname(op.key) + ' — dry-run (kernel absent)');
  }


  // ── Task 4 — allocDocNo: assign DocumentNo from AD_Sequence on CRUD_CREATE for document tables.
  // Approach (a-simplified): number embedded in the op fields (replay-stable); sequence CurrentNext
  // bumped directly in the main db (state not in op-log — acceptable for demo; name the trade-off).
  // Returns the formatted DocumentNo, or null when no matching active sequence (named, not faked).
  // _previewDocNo — the sequence's NEXT DocumentNo WITHOUT consuming it (iDempiere shows this preview on a New
  //   form; the field is filled so the numeric val rule passes + the user isn't asked to type a doc number).
  //   The real number is allocated (and the sequence consumed) at commit by _allocDocNo. Returns null if no seq.
  // AUDIT GAP (c) — honour the doctype's controlled sequence (general not custom): when the record carries a
  //   C_DocType(/Target) whose C_DocType.IsDocNoControlled='Y', iDempiere allocates DocumentNo from that doctype's
  //   DocNoSequence_ID, NOT the table-level DocumentNo_<table> sequence. Returns the AD_Sequence_ID to use, else
  //   null (→ fall back to the named table sequence). c_doctype is lower-cased in the bundle (data table).
  function _docTypeSeqId(mdb, fields) {
    try {
      if (!fields) return null;
      // PO.saveNew :3574-3579 — C_DocTypeTarget_ID when the table HAS that column, else C_DocType_ID (0 → table sequence)
      var dt = fields.c_doctypetarget_id != null ? fields.c_doctypetarget_id : (fields.C_DocTypeTarget_ID != null ? fields.C_DocTypeTarget_ID
             : (fields.c_doctype_id != null ? fields.c_doctype_id : fields.C_DocType_ID));
      if (dt == null || String(dt) === '' || !isFinite(Number(dt))) return null;
      var r = mdb.exec("SELECT isdocnocontrolled, docnosequence_id FROM c_doctype WHERE c_doctype_id=" + Number(dt) + " LIMIT 1");
      if (!r.length || !r[0].values.length) return null;
      var controlled = String(r[0].values[0][0]).toUpperCase() === 'Y', seqId = r[0].values[0][1];
      return (controlled && seqId != null) ? Number(seqId) : null;
    } catch (e) { return null; }
  }
  // the session client's own table sequence only (MSequence.get :864-890: `WHERE UPPER(Name)=? AND IsTableID=? AND AD_Client_ID=?`). Without the client term every tenant read the FIRST DocumentNo_<table> row of the
  //   bundle - GardenWorld's (C_Payment 10000007) - so two payments of a migrated tenant both showed, kept and saved 10000007 (W-DOCNO).
  function _seqClientTerm() { var c = global.APP && global.APP.clientId; return (c != null && c !== '' && isFinite(Number(c))) ? ' AND AD_Client_ID=' + Number(c) : ' AND 0'; }
  function _previewDocNo(table, fields) {
    var mdb = (typeof globalThis !== 'undefined' && globalThis.__idmpDb) || null; if (!mdb) return null;
    var cols = _getTableCols(table); if (!cols['documentno']) return null;
    // the number the SAVE will assign, from the SAME MSequence port the save runs (model_trade getDocumentNoByDocType / ByTable, over the tip-shadowed bundle), its ops thrown away:
    //   sequences made or bumped by earlier saves of this session live only in the op log, so reading the bundle row showed 1000000 again for the 2nd..Nth document (W-DOCNO preview == saved)
    var ML0 = global.ModelLayer, MT0 = global.ModelTrade;
    if (ML0 && MT0 && MT0.getDocumentNoByDocType && !global.__docnoOldPreview) {   // __docnoOldPreview: witness mutant only (witness_docno_page DOCNO_PAGE_MUT=preview)
      var sh0 = LC.SIDE ? _tipShadowOn(mdb, ['ad_sequence', 'ad_sequence_no']) : [], pv = null;
      try {
        var trx0 = new ML0.Trx(_modelQuery(mdb), _modelEnv()), rec0 = {};
        Object.keys(fields || {}).forEach(function (k) { rec0[k.toLowerCase()] = fields[k]; });
        var mc0 = ML0.columnsOf(trx0, table), dtc0 = mc0.c_doctypetarget_id ? 'c_doctypetarget_id' : mc0.c_doctype_id ? 'c_doctype_id' : null;
        if (dtc0) pv = MT0.getDocumentNoByDocType(trx0, Number(rec0[dtc0] || 0), false, rec0);
        if (pv == null) pv = MT0.getDocumentNoByTable(trx0, mc0.__tableName || table, rec0);
      } catch (e0) { pv = null; }
      finally { _tipShadowOff(mdb, sh0); }
      if (pv != null) { _previewIssued[String(pv)] = 1; return String(pv); }
    }
    try {
      var dtSeq = _docTypeSeqId(mdb, fields);
      var r = dtSeq != null
        ? mdb.exec("SELECT CurrentNext, Prefix, Suffix FROM AD_Sequence WHERE AD_Sequence_ID=" + dtSeq + " AND IsActive='Y' LIMIT 1")
        : mdb.exec("SELECT CurrentNext, Prefix, Suffix FROM AD_Sequence WHERE UPPER(Name)=UPPER(?) AND IsActive='Y' AND IsTableID='N'" + _seqClientTerm() + " LIMIT 1", ['DocumentNo_' + table]);
      if (!r.length || !r[0].values.length) {   // the tenant has no DocumentNo_<table> yet: the save makes it (MSequence.createTableSequence), so the first number is its initial CurrentNext (MSequence.setInitialDefaults)
        var idf = global.ModelLayer && global.ModelLayer.initialDefaultsOf && global.ModelLayer.initialDefaultsOf('ad_sequence'), first = idf && idf.currentnext;
        if (first == null) return null; r = [{ values: [[first, null, null]] }];
      }
      var v = r[0].values[0], cn = _seqTipNext(dtSeq != null ? dtSeq : null, dtSeq != null ? null : 'DocumentNo_' + table, v[0]);
      // iDempiere shows the not-yet-allocated number as "<80003>" and PO.saveNew :3571-3572 treats that as EMPTY → the number
      // is allocated from the record's doctype at save time. Our field keeps the bare number (the docno val-rule is numeric),
      // so the preview is REMEMBERED and _allocDocNo treats it the same way (a preview is never a user-entered number).
      var pvs = (v[1] || '') + cn + (v[2] || ''); _previewIssued[pvs] = 1; return pvs;
    } catch (e) { return null; }
  }
  // the sequence's CurrentNext AS OF THE TIP: the signed op-log carries every bump (MSequence rides the op-group), the
  // bundle row is only the baseline. A by-name lookup resolves the id first.
  function _seqTipNext(seqId, seqName, base) {
    try {
      var mdb = globalThis.__idmpDb;
      if (seqId == null && seqName) { var r = mdb.exec("SELECT AD_Sequence_ID FROM AD_Sequence WHERE UPPER(Name)=UPPER('" + String(seqName).replace(/'/g, "''") + "') AND IsActive='Y' AND IsTableID='N'" + _seqClientTerm() + " LIMIT 1"); seqId = r.length ? r[0].values[0][0] : null; }
      if (seqId == null || !LC.SIDE) return base;
      var tv = CORE.tipValues(LC.SIDE, 'ad_sequence', seqId, _readBranch());
      return (tv && tv.currentnext != null) ? Number(tv.currentnext) : base;
    } catch (e) { return base; }
  }
  var _lastSeqOp = null, _previewIssued = {};
  function _allocDocNo(table, fields) {
    _lastSeqOp = null;
    var mdb = (typeof globalThis !== 'undefined' && globalThis.__idmpDb) || null;
    if (!mdb) return null;
    var cols = _getTableCols(table);
    if (!cols['documentno']) return null;
    // ONE MSequence: the model layer's verbatim port (model_trade.js getDocumentNoFromSeq — org-level AD_Sequence_No,
    // Prefix/Suffix/@vars@, DecimalPattern, StartNewYear), run through a Trx over the tip-shadowed bundle; its ops
    // (AD_Sequence / AD_Sequence_No bump) ride the document's own signed group (prompts/ERP_MODEL_LAYER.md §CORE-DOCNO).
    var ML = global.ModelLayer, MT = global.ModelTrade;
    if (ML && MT && MT.getDocumentNoByDocType) {
      var given = fields ? (fields['DocumentNo'] != null ? fields['DocumentNo'] : fields['documentno']) : null;
      if (given != null && (/^<.*>$/.test(String(given)) || _previewIssued[String(given)])) given = null;   // PO.saveNew :3571-3572
      if (given != null && String(given) !== '') return null;                                 // a manually entered number is kept
      var sh = LC.SIDE ? _tipShadowOn(mdb, ['ad_sequence', 'ad_sequence_no']) : [], v = null, ops = [];
      try {
        var trx = new ML.Trx(_modelQuery(mdb), _modelEnv()), rec = {};
        Object.keys(fields || {}).forEach(function (k) { rec[k.toLowerCase()] = fields[k]; });
        var mc = ML.columnsOf(trx, table), dtc = mc.c_doctypetarget_id ? 'c_doctypetarget_id' : mc.c_doctype_id ? 'c_doctype_id' : null;
        if (dtc) v = MT.getDocumentNoByDocType(trx, Number(rec[dtc] || 0), false, rec);
        if (v == null) v = MT.getDocumentNoByTable(trx, mc.__tableName || table, rec);
        ops = trx.groupOps(); trx.log.forEach(function (l) { console.log(l); });
      } catch (e) { console.log('§DOCNO model MSequence threw: ' + (e && e.message)); v = null; ops = []; }
      finally { _tipShadowOff(mdb, sh); }
      _lastSeqOp = ops.length ? ops : null;
      console.log('§DOCNO table=' + table + ' docno=' + v + ' seqOps=' + ops.map(function (o) { return o.table + ':' + o.op_type; }).join('+') + ' via=ModelTrade.MSequence bump=in-group');
      return v;
    }
    try {
      var dtSeq = _docTypeSeqId(mdb, fields), seqName = 'DocumentNo_' + table;
      var r = dtSeq != null
        ? mdb.exec("SELECT AD_Sequence_ID, CurrentNext, IncrementNo, Prefix, Suffix FROM AD_Sequence WHERE AD_Sequence_ID=" + dtSeq + " AND IsActive='Y' LIMIT 1")
        : mdb.exec("SELECT AD_Sequence_ID, CurrentNext, IncrementNo, Prefix, Suffix FROM AD_Sequence WHERE UPPER(Name)=UPPER(?) AND IsActive='Y' AND IsTableID='N'" + _seqClientTerm() + " LIMIT 1", [seqName]);
      if (!r.length || !r[0].values.length) { console.log('§DOCNO no-sequence table=' + table + (dtSeq != null ? ' doctypeSeq=' + dtSeq : ' seq=' + seqName) + ' (named, not faked)'); return null; }
      var v = r[0].values[0], seqId = v[0], next = _seqTipNext(v[0], null, v[1]), incr = v[2] || 1, prefix = v[3] || '', suffix = v[4] || '';
      var docNo = (prefix || '') + next + (suffix || '');
      // honor a MANUAL override (a value the user changed AWAY from the preview); otherwise allocate (consume)
      //   the sequence. The New form pre-fills the preview (= docNo), so an untouched field allocates this number.
      var provided = fields ? (fields['DocumentNo'] != null ? fields['DocumentNo'] : fields['documentno']) : null;
      if (provided != null && (/^<.*>$/.test(String(provided)) || _previewIssued[String(provided)])) provided = null;   // PO.saveNew :3571-3572
      if (provided != null && String(provided) !== '' && String(provided) !== String(docNo)) return null;
      // MSequence bump = a CRUD_UPDATE in the SAME signed group as the document (was a direct bundle UPDATE outside the
      // op-log — not replay-stable, prompts/ERP_MODEL_LAYER.md E3). The caller appends op._seqOp to its group.
      _lastSeqOp = { op_type: 'CRUD_UPDATE', key: 'ad_sequence', table: 'ad_sequence', verb: 'update', id: seqId, changes: { currentnext: { old: next, new: next + incr } } };
      console.log('§DOCNO table=' + table + ' seq=' + (dtSeq != null ? ('doctype#' + dtSeq) : seqName) + ' next=' + next + ' docno=' + docNo + ' docNoControlled=' + (dtSeq != null) + ' bump=in-group');
      return docNo;
    } catch (e) { return null; }
  }
  // _gateCtxFor — resolve {actor, owner, casCol, casExpected, casCurrent} for an ownerGated op from the
  // REAL record (NON-INVENT): owner = the record's recorded owner column (createdby / owner / claimed_by);
  // casCurrent = the record's current cas-column value (read-the-tip first, else the bundle row); casExpected
  // = the op's read-time baseline (op.casExpected, stamped when the form opened) if the caller carries one.
  // In the single-session demo with no login, actor defaults to owner (self) → PASS; an explicit op.actor or
  // a stale op.casExpected exercises the REJECT path the witness proves headless.
  function _gateCtxFor(op, rec, db) {
    var entry = entryFor(op.key) || {};
    var casCol = entry.cas || (op.cas) || null;
    var ownerCol = entry.ownerCol || 'createdby';
    var owner = rec && (rec[ownerCol] != null ? rec[ownerCol] : (rec.owner != null ? rec.owner : (rec.claimed_by != null ? rec.claimed_by : null)));
    var actor = (op.actor != null) ? op.actor : (sessionActor() != null ? sessionActor() : owner);   // allow-self when no session actor
    var casCurrent;
    if (casCol) {
      casCurrent = rec && rec[casCol] != null ? rec[casCol] : null;
      try { var tv = db ? CORE.tipValues(db, op.table, op.id, _readBranch()) : null; if (tv && Object.prototype.hasOwnProperty.call(tv, casCol)) casCurrent = tv[casCol]; } catch (e) {}
    }
    return { actor: actor, owner: owner, casCol: casCol,
             casExpected: (op.casExpected !== undefined ? op.casExpected : casCurrent), casCurrent: casCurrent };
  }
  // _gateReject — surface a REJECT in the UI: a toast + NO history dot (the write never happened), and the
  // §-log line the witness asserts. Replaces the old silent dry fallback for an ownerGated denial.
  function _opDone(op, v) { if (op && typeof op._onDone === 'function') { var f = op._onDone; op._onDone = null; try { f(v); } catch (er) { console.log('§CRUD op-done callback error ' + (er && er.message)); } } }   // the caller's verdict, once
  function _gateReject(op, gate) {
    _opDone(op, { ok: false, error: 'refused: ' + gate.reason });
    _settleSave({ ok: false, reason: 'gate', error: gate.reason });
    console.log('§CRUD-GATE key=' + op.key + ' ownerGated=' + (op.ownerGated ? 'Y' : 'N') + ' verdict=REJECT reason=' + gate.reason);
    var msg = gate.reason === 'owner' ? 'not the owner'
      : gate.reason === 'wrong-accesslevel' ? "access denied — outside your role's access level"
      : gate.reason === 'wrong-org' ? "access denied — outside your role's org scope"
      : gate.reason === 'wrong-client' ? "access denied — outside your role's client scope"
      : 'stale write — record changed';
    toast((op.verb ? op.verb.toUpperCase() + ' ' : '') + fname(op.key) + ' — REJECTED (' + msg + ')');
  }
  // _gateForOwnedWrite — run the pre-seal owner/CAS check for an ownerGated mutating op; resolves the ctx
  // from the record (getRecord layers read-the-tip), then cb(gate). Non-gated ops short-circuit to PASS.
  function _gateForOwnedWrite(op, db, cb) {
    if (!op.ownerGated) { cb({ ok: true }); return; }
    getRecord(op.key, function (rec) {
      var ctx = _gateCtxFor(op, rec, db);
      var gate = CORE.gateOp(op, ctx);
      if (gate.ok) console.log('§CRUD-GATE key=' + op.key + ' ownerGated=Y verdict=PASS actor=' + ctx.actor + ' owner=' + ctx.owner + (ctx.casCol ? ' cas=' + ctx.casCol : ''));
      cb(gate);
    });
  }
  // _gateRecordAccess — T-0 item 4 (prompts/RESUME_ERP_T0_TRUTH_MAINTENANCE.md): record-level canView +
  // org/client scope, via CORE.recordAccessGate (host-injected window.APP.gateRecordFor, absent → PASS).
  // UPDATE/DELETE only — CREATE has no prior record to check org/client against; the new row is stamped
  // with the ACTOR's own scope via stdDefaults (buildOp Task 1), inherently self-consistent. CREATE-time
  // accesslevel gating is a named residual, not this pass.
  function _gateRecordAccess(op, cb) {
    var ro = CORE.readOnlyRefusal(op.table); if (ro) { cb({ ok: false, reason: ro }); return; }
    if (op.op_type !== 'CRUD_UPDATE' && op.op_type !== 'CRUD_DELETE') { cb({ ok: true }); return; }
    // explicit op.id (not the no-arg curChain-guessing form _gateForOwnedWrite uses) — a write triggered
    // by a host call (hostUpdate/hostDelete) rather than a UI click never updates curChain, so the no-arg
    // form would gate whatever record curChain last pointed at, not the one actually being written
    // (found live while building this witness — poc_record_gate_live.js).
    getRecord(op.key, function (rec) {
      var g = CORE.recordAccessGate(op.table, rec || {});
      if (g.allowed) { cb({ ok: true }); return; }
      cb({ ok: false, reason: g.reason });
    }, op.id != null ? op.id : undefined);
  }

  // commitCrud — the REAL signed write for a CRUD field verb (CREATE/UPDATE/DELETE), the field-value peer
  // of commitProcess. SAME sidecar path: build a kernel op carrying {table,id,changes|fields} →
  // commitGroup (all-or-none, sealed once from the tip) → verifyChain → persist. read-the-tip (tipValues)
  // later overlays these on the IMMUTABLE bundle row in getRecord — so a reopened form, the Z fold-back,
  // and a page reload (sidecar rehydrated from IndexedDB) all show the tip value. glassbowl_data.db is
  // NEVER mutated — the signed op-log is the only mutable truth (GP3 DECIDED). Kernel/sql.js absent →
  // dryCrud fallback (never a silent failure).
  function commitCrud(op) {
    var K = kernel();
    withSidecar(function (db) {
      if (!db || !K || typeof K.commitGroup !== 'function') { console.log('§CRUD ' + op.op_type + ' key=' + op.key + ' kernel/sql.js absent → DRY fallback'); dryCrud(op); return; }
      // Task 4 — DocumentNo: allocate from AD_Sequence for CRUD_CREATE on document tables (approach a-simplified)
      if (op.op_type === 'CRUD_CREATE') {
        var dn = _allocDocNo(op.table, op.fields);
        if (dn != null) { op.fields = op.fields || {}; if ('documentno' in op.fields) op.fields.documentno = dn; else op.fields.DocumentNo = dn; op._seqOp = _lastSeqOp; }
        else if (op.fields && /^<.*>$/.test(String(op.fields.documentno || op.fields.DocumentNo || ''))) { delete op.fields.documentno; delete op.fields.DocumentNo; }   // an unallocated preview is never stored
      }
      // Implementing ERP_OPLOG_APPEND_ONLY_FIX.md F3/F4 — Witness: W-COMMIT-LOCK. The whole
      // refresh-tip→gate→seal→append critical section now runs under the cross-tab commit lock, against
      // a FRESHLY re-hydrated LC.SIDE (never the possibly-stale in-memory carryover) — this is what makes
      // the owner/CAS gate compare against the truly-current tip and stops two tabs sealing onto the
      // same stale prev_hash (the S3/S4 fork/loss shape _withFreshSide's header explains in full).
      _withFreshSide(K, function (freshDb, done) {
        // T4 (GAP 4): an ownerGated mutation of an EXISTING owned row (UPDATE/DELETE) is gated owner+CAS
        // BEFORE the seal — a non-owner / stale-CAS write is REJECTED (toast, NO dot), never silently sealed.
        // CREATE has no prior owner to gate (the creator becomes the owner) → passes through.
        var gatedVerb = op.ownerGated && (op.op_type === 'CRUD_UPDATE' || op.op_type === 'CRUD_DELETE');
        // Record-access gate runs FIRST (role's org/client scope for the record at all) — a role outside
        // scope is rejected before the owner/CAS check even asks whose write it is.
        _gateRecordAccess(op, function (recGate) {
          if (!recGate.ok) { _gateReject(op, recGate); done(); return; }
          _gateForOwnedWrite(gatedVerb ? op : { ownerGated: false }, freshDb, function (gate) {
            if (!gate.ok) { _gateReject(op, gate); done(); return; }   // REJECT — no dry fallback, no dot
            _commitCrudSealed(op, K, freshDb, done);
          });
        });
      });
    });
  }
  // _modelAfterSave — PO.afterSave (MOrderLine → order tax + header totals, MInvoiceLine → invoice tax/totals, …) for the
  // row this save writes; its ops join the SAME signed group (prompts/ERP_MODEL_LAYER.md §Seams AFTER save).
  // §HOST-NOTNULL (bim-ootb prompts/CAPEX_DASHBOARD.md §5.74 — Witness: W-HOST-NOTNULL): the legacy DATABASE refuses a row with no value in a NOT NULL column, and every window write passes HERE before it is sealed.
  //   The rule and its text are ModelLayer.notNullError (§5.73, one owner); this is only its call on the host's own op. CREATE: the op's fields; Value is left to legacy's numbering (PO.saveNew
  //   PO.java:3596-3605 always fills it from the table sequence; this host does not yet - named in §5.74), on the tables PO numbers. UPDATE: the changed columns whose new value is null.
  function _hostNotNull(op, cb) {
    var ML = global.ModelLayer;
    if (!ML || typeof ML.notNullError !== 'function' || typeof withBundle !== 'function' || (op.op_type !== 'CRUD_CREATE' && op.op_type !== 'CRUD_UPDATE')) { cb(null); return; }
    withBundle(function (bdb) {
      var err = null, sh = LC.SIDE ? _tipShadowOn(bdb, _sideTables(LC.SIDE)) : [];
      try {
        var t = String(op.table).toLowerCase(), trx = new ML.Trx(_modelQuery(bdb), _modelEnv()), rec = {}, k;
        if (op.op_type === 'CRUD_CREATE') {
          for (k in (op.fields || {})) rec[k.toLowerCase()] = op.fields[k];
          var skip = /^(m_attributeinstance|ad_tableattribute|ad_sysconfig)$|^t_/.test(t) ? null : ['value'];
          if (skip && rec.value == null && ML.notNullCols(trx, t).some(function (x) { return x.c === 'value'; })) console.log('§HOST-NOTNULL-SKIP table=' + t + ' column=value (legacy numbers it at the INSERT; this host does not)');
          err = ML.notNullError(trx, t, rec, true, null, skip);
        } else {
          var ch = [];
          for (k in (op.changes || {})) { var c = op.changes[k], v = (c && typeof c === 'object' && Object.prototype.hasOwnProperty.call(c, 'new')) ? c['new'] : c; rec[k.toLowerCase()] = v; ch.push(k.toLowerCase()); }
          err = ML.notNullError(trx, t, rec, false, ch);
        }
      } catch (e) { console.log('§HOST-NOTNULL-ERR table=' + op.table + ' ' + (e && e.message)); err = null; }
      finally { _tipShadowOff(bdb, sh); }
      if (err) console.log('§HOST-NOTNULL table=' + op.table + ' op=' + op.op_type + ' refused: ' + err);
      cb(err ? 'DBExecuteError:' + err : null);
    });
  }
  function _modelAfterSave(op, db, cb) {
    _hostNotNull(op, function (nn) { if (nn) { cb([], nn); return; } _modelAfterSaveGated(op, db, cb); });
  }
  function _modelAfterSaveGated(op, db, cb) {
    var ML = global.ModelLayer, MVb = global.AdModelVal;
    var observing = !!(MVb && typeof MVb.hasSubscribers === 'function' && MVb.hasSubscribers(op.table));   // the topic bus (ad_modelval.js): someone listens on this table - the save must run the model path so its events exist
    op._observed = null;
    if (ML && op.op_type === 'CRUD_DELETE') { _modelDeleteGo(op, cb); return; }   // §DEL: every delete is PO.delete, whatever is registered: the FK rules apply to every table
    var listens = !(!ML || op.op_type === 'CRUD_DELETE' || !observing && !(ML.MODEL[op.table] && ML.MODEL[op.table].afterSave) && !(global.AdModelVal && global.AdModelVal.hooksFor && Object.keys(global.AdModelVal.hooksFor(op.table)).some(function (t) { return /^AFTER_/.test(t); })));
    if (!listens) {
      // nothing is registered in CODE for this table - but a dictionary row may still listen: AD_Table_ScriptValidator (TAN / TAC) is stage 3 of the same dispatcher (ad_rule.js, §10.8). Same gate, read where the rows are (the tip).
      var AR = global.AdRule;
      if (!ML || op.op_type === 'CRUD_DELETE' || !AR || typeof AR.hasRows !== 'function' || typeof withBundle !== 'function') { cb([]); return; }
      withBundle(function (bdb) {
        var sh0 = LC.SIDE ? _tipShadowOn(bdb, _sideTables(LC.SIDE)) : [], any = false;
        try { any = AR.hasRows(_modelQuery(bdb), op.table, op.op_type === 'CRUD_CREATE' ? ['TAN'] : ['TAC']); } catch (e) { any = false; } finally { _tipShadowOff(bdb, sh0); }
        if (any) _modelAfterSaveGo(op, db, cb); else cb([]);
      });
      return;
    }
    _modelAfterSaveGo(op, db, cb);
  }
  // _modelDeleteGo - PO.delete for the row this op deletes (ModelLayer.run timing DELETE, over the tip): beforeDelete, validators, FK rules, afterDelete. The model's ops join the host op's signed group;
  //   a refusal seals nothing. The model's own delete of the host row is dropped (the host op IS that delete), and {__opRef} indexes are re-based on [host, ...the rest].
  function _modelDeleteGo(op, cb) {
    modelRun({ table: op.table, timing: 'DELETE', id: op.id }, function (mr) {
      if (!mr) { cb([]); return; }
      if (!mr.ok) { var why = mr.error || mr.msg || 'refused'; console.log('§MODEL-DELETE table=' + op.table + ' id=' + op.id + ' refused: ' + why); cb([], why); return; }
      op._observed = mr.observed && mr.observed.length ? mr.observed : null;
      var at = -1; mr.ops.forEach(function (o, i) { if (at < 0 && o.op_type === 'CRUD_DELETE' && o.table === op.table && String(o.id) === String(op.id)) at = i; });
      var shift = function (v) { return (v && typeof v === 'object' && v.__opRef != null) ? { __opRef: v.__opRef < at ? v.__opRef + 1 : v.__opRef } : v; };
      var ops = mr.ops.filter(function (o, i) { return i !== at; }).map(function (o) { var c = JSON.parse(JSON.stringify(o)); if (c.fields) Object.keys(c.fields).forEach(function (k) { c.fields[k] = shift(c.fields[k]); });
        if (c.changes) Object.keys(c.changes).forEach(function (k) { c.changes[k].new = shift(c.changes[k].new); }); c.id = shift(c.id); return c; });
      console.log('§MODEL-DELETE table=' + op.table + ' id=' + op.id + ' ops=' + ops.length + ' tables=' + JSON.stringify(ops.reduce(function (m, x) { m[x.table] = (m[x.table] || 0) + 1; return m; }, {})));
      cb(ops);
    });
  }
  // _afterSaveSpec(q, op, nextId) / _afterSaveOps(op, mr): the two PURE halves of a save's AFTER_SAVE (the record the model sees; the model's ops placed after the host op). ONE implementation for the live save
  //   (_modelAfterSaveGo) and SQL Doctor Prove (proveSave, bim-compiler prompts/SQL_DOCTOR.md §D11.21), which re-derives a recorded save on a copy of the books.
  function _afterSaveSpec(q, op, nextId) {
    var pk = op.table + '_id', rec, old = null;
    if (op.op_type === 'CRUD_CREATE') { rec = Object.assign({}, op.fields); rec[pk] = -nextId; }
    else { old = q('SELECT * FROM ' + op.table + ' WHERE ' + pk + '=?', [op.id])[0] || null; rec = Object.assign({}, old || {});
      Object.keys(op.changes || {}).forEach(function (c) { var ch = op.changes[c]; rec[c.toLowerCase()] = (ch && Object.prototype.hasOwnProperty.call(ch, 'new')) ? ch.new : ch; }); rec[pk] = op.id; }
    return { table: op.table, timing: 'AFTER_SAVE', record: rec, old: old, isNew: op.op_type === 'CRUD_CREATE' };
  }
  function _afterSaveOps(op, mr) {   // -> { ops, refusal }
    // PO.save semantics (PO.java saveNew/saveFinish): an afterSave/AFTER_NEW refusal fails the WHOLE save and the trx rolls back - the host row must not be sealed either (twin rule).
    if (mr && !mr.ok) { var why = mr.error || mr.msg || 'refused'; console.log('§MODEL-AFTER-SAVE table=' + op.table + ' refused: ' + why); return { ops: [], refusal: why }; }
    if (!mr || !mr.ops.length) return { ops: [] };
    // the host op sits at index 0 → every model {__opRef:i} shifts by one
    var shift = function (v) { return (v && typeof v === 'object' && v.__opRef != null) ? { __opRef: v.__opRef + 1 } : v; };
    var ops = mr.ops.map(function (o) { var c = JSON.parse(JSON.stringify(o)); if (c.fields) Object.keys(c.fields).forEach(function (k) { c.fields[k] = shift(c.fields[k]); });
      if (c.changes) Object.keys(c.changes).forEach(function (k) { c.changes[k].new = shift(c.changes[k].new); }); c.id = shift(c.id); return c; });
    console.log('§MODEL-AFTER-SAVE table=' + op.table + ' ops=' + ops.length + ' tables=' + JSON.stringify(ops.reduce(function (m, x) { m[x.table] = (m[x.table] || 0) + 1; return m; }, {})));
    return { ops: ops };
  }
  function _modelAfterSaveGo(op, db, cb) {
    var nextId = 1; try { var r = db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'); if (r.length) nextId = Number(r[0].values[0][0]) + 1; } catch (e) {}
    var spec;
    withBundle(function (bdb) {
      var sh = LC.SIDE ? _tipShadowOn(bdb, _sideTables(LC.SIDE)) : [];
      try { spec = _afterSaveSpec(_modelQuery(bdb), op, nextId); } finally { _tipShadowOff(bdb, sh); }
      modelRun(spec, function (mr) {
        if (!(mr && !mr.ok)) op._observed = mr && mr.observed && mr.observed.length ? mr.observed : null;   // delivered by _deliverObserved once THIS op's group commits
        var a = _afterSaveOps(op, mr); cb(a.ops, a.refusal);
      });
    });
  }
  // proveSave(copyDb, sideCopy, hostOp, atMs) - SQL Doctor Prove (§D11.21): re-derive a RECORDED window save with the code the page runs NOW, on COPIES (copyDb = the books just before it, already folded;
  //   sideCopy = the cut sidecar copy). The model's AFTER_SAVE is run exactly as a live save runs it (the same two halves above), at the transaction's recorded instant; the ops are resolved against
  //   the side copy. Nothing is committed here and nothing touches the live bundle or sidecar. -> { ops, refusal }
  function proveSave(copyDb, sideCopy, hostOp, atMs) {
    var ML = global.ModelLayer; if (!ML || typeof ML.run !== 'function') return { ops: [], refusal: 'the model layer is not loaded' };
    if (typeof _coBindUdf === 'function') _coBindUdf(copyDb);
    var nextId = 1; try { var r = sideCopy.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'); if (r.length) nextId = Number(r[0].values[0][0]) + 1; } catch (e) {}
    var q = _modelQuery(copyDb), mr; try { mr = ML.run(q, _modelEnv(atMs), _afterSaveSpec(q, hostOp, nextId)); } catch (e) { return { ops: [], refusal: 'the model threw: ' + (e && e.message) }; }
    var a = _afterSaveOps(hostOp, mr); if (a.refusal) return a;
    var host = JSON.parse(JSON.stringify(hostOp)); delete host.op_type;
    return { ops: _resolveOpRefs(sideCopy, [host].concat(a.ops)).slice(1) };   // MUT-NODERIVE
  }
  // _deliverObserved - the OBSERVE moment (prompts/TEAM_REPLICATION_PLUGIN_STUDY.md §10.3.3): called ONLY after K.commitGroup returned committed:true and the group was persisted, with the events the model
  //   run queued (post* + {observe:true}); never reached for a refused / not-committed / rolled-back group. res.ids[i] is the kernel op of groupOps[i]; a row created in the group has the synthetic
  //   pk -id (crud_core listTip), `shift` = the ops ahead of the model's own (the host op = 1). Observers cannot veto; their errors are logged (§BUS_OBSERVE_ERR).
  function _deliverObserved(bag, res, shift, groupOps) {
    var ML = global.ModelLayer;
    if (!bag || !bag.length || !ML || typeof ML.deliverObserved !== 'function') return;
    try {
      var d = ML.deliverObserved(bag, {}, function (fi) { var g = groupOps && groupOps[fi + shift], id = res && res.ids ? res.ids[fi + shift] : null; return (g && g.op_type === 'CRUD_CREATE' && id != null) ? -Number(id) : null; });
      console.log('§BUS-DELIVER committed=Y gid=' + (res && res.gid) + ' events=' + d.events + ' observers=' + d.delivered + ' errors=' + d.errors);
    } catch (e) { console.log('§BUS-DELIVER-ERR ' + (e && e.message)); }
  }
  // A window's New record: PO.saveNew leaves a null column out of the INSERT, so the column DEFAULT fills it (legacy stores 'N' / 0 where the form sent nothing). Same ad_ddl_default rows the model path reads.
  function _fillDdlDefaults(op, next) {
    var ML = global.ModelLayer;
    if (op.op_type !== 'CRUD_CREATE' || !ML || typeof ML.ddlDefaultsOf !== 'function' || typeof withBundle !== 'function') { next(); return; }
    withBundle(function (bdb) {
      if (bdb) { var dd = ML.ddlDefaultsOf(_modelQuery(bdb), op.table), have = {}; op.fields = op.fields || {};
        Object.keys(op.fields).forEach(function (k) { var v = op.fields[k]; if (v != null && v !== '') have[k.toLowerCase()] = 1; });
        var added = [];
        Object.keys(dd).forEach(function (c) { if (have[c]) return; Object.keys(op.fields).forEach(function (k) { if (k.toLowerCase() === c) delete op.fields[k]; }); op.fields[c] = dd[c]; added.push(c); });
        if (added.length) console.log('§DDL-DEFAULTS table=' + op.table + ' n=' + added.length + ' [' + added.join(',') + ']'); }
      next();
    });
  }
  function _commitCrudSealed(op, K, db, done) {
    _fillDdlDefaults(op, function () { _commitCrudSealedGo(op, K, db, done); });
  }
  function _commitCrudSealedGo(op, K, db, done) {
    _modelAfterSave(op, db, function (modelOps, refusal) {
      if (refusal) { console.log('§MODEL-SAVE-ROLLBACK table=' + op.table + ' op=' + op.op_type + ' nothing sealed: ' + refusal); toast((op.op_type === 'CRUD_DELETE' ? '' : 'Save refused: ') + String(refusal).slice(0, 140)); _opDone(op, { ok: false, error: refusal }); done(); return; }
      try {
        var params = { table: op.table, id: op.id == null ? null : op.id };
        if (op.op_type === 'CRUD_UPDATE')      { params.changes = op.changes; if (op.actor != null) params.actor = op.actor; }
        else if (op.op_type === 'CRUD_CREATE') { params.fields = op.fields; params.cas = op.cas || null; if (op.stdDefaults) params.stdDefaults = op.stdDefaults; }
        else if (op.op_type === 'CRUD_DELETE') { params.tombstone = true; params.reversible = true; }
        var groupOps = [{ op_type: op.op_type, op_uuid: op.op_uuid || null, params: params }];
        if (modelOps.length) _resolveOpRefs(db, [params].concat(modelOps)).slice(1).forEach(function (mo) { groupOps.push({ op_type: mo.op_type, op_uuid: null, params: mo }); });
        if (op._seqOp) [].concat(op._seqOp).forEach(function (so) { groupOps.push({ op_type: so.op_type || 'CRUD_UPDATE', op_uuid: null, params: so }); });   // MSequence bump(s), same group (last: no op-index shift)
        LC.sealAndPersist(K, db, groupOps).then(function (r) {
          var res = r.res, v = r.v;
          if (!res || res.committed !== true) { console.warn('§CRUD ' + op.op_type + ' commitGroup not-committed reason=' + (res && res.reason || '?')); dryCrud(op); done(); return; }
          var cols = op.changes ? Object.keys(op.changes).join(',') : (op.fields ? Object.keys(op.fields).join(',') : '-');
          console.log('§CRUD-PERSIST key=' + op.key + ' id=' + (op.id == null ? 'null' : op.id) + ' op=' + op.op_type + ' cols=' + cols + ' source=sidecar gid=' + res.gid + ' ops=' + res.ids.length + ' sealed=' + res.sealed + ' verifyChain=' + (v && v.ok ? 'ok' : 'FAIL'));
          _deliverObserved(op._observed, res, 1, groupOps); op._observed = null;
          docDot(CORE.docLabel(op, fname(op.key)), op);
          toast(op.verb.toUpperCase() + ' ' + fname(op.key) + ' — saved (signed)' + (v && v.ok ? '' : ' (verify FAIL!)'));
          // W-AD-SELFEDIT-LIVE — announce the committed write so a host can refold on a dictionary edit
          // (AD_Field/AD_Window/AD_Tab → form/menu rebuilds = re-read the dictionary, not recompile).
          // §GT: a CREATE carries its exact synthetic pk (-opId, crud_core listTip) so the host makes THAT row current
          //   (GridTable.dataSave keeps the saved record current, M/GridTable.java:1848-1854) — no guessing.
          var createdId = op.op_type === 'CRUD_CREATE' ? -Number(res.ids[0]) : null;
          try { global.dispatchEvent(new CustomEvent('overlay:committed',
            { detail: { table: op.table, op_type: op.op_type, id: op.id == null ? null : op.id, createdId: createdId } })); } catch (ev) {}
          _settleSave({ ok: true, op_type: op.op_type, createdId: createdId });
          _opDone(op, { ok: true });
          done();
        }).catch(function (er) { console.warn('§CRUD ' + op.op_type + ' commit error', er && er.message); dryCrud(op); done(); });
      } catch (er) { console.warn('§CRUD ' + op.op_type + ' commit error', er && er.message); dryCrud(op); done(); }
    });
  }

  // ── applyOp — the commit funnel. DOC_ACTION + CRUD verbs all take the GP3 signed-write seam (sidecar). ──
  function applyOp(op, e) {
    // THE demand point of OSGi-style lazy activation (Host work H2): completeFanout / _modelAfterSave / modelRun all read the model + DocAction registries SYNCHRONOUSLY before they run, so a lazy plugin bundle
    //   whose trigger table is this op's table must be activated FIRST. Nothing pending => synchronous, exactly as before (applyOp returns nothing, so waiting is safe for every caller).
    _needThen(op && (op.key || op.table), function () { _applyOpNow(op, e); });
  }
  function _applyOpNow(op, e) {
    if (op.op_type === 'DOC_ACTION') { commitProcess(op); return; }                                    // GP3: signed status write
    if (op.op_type === 'CRUD_CREATE' || op.op_type === 'CRUD_UPDATE' || op.op_type === 'CRUD_DELETE') { commitCrud(op); return; }  // GP3: signed field write
    toast(op.verb.toUpperCase() + ' ' + fname(op.key) + ' — unknown op');
  }

  // applyOpGroup — commit a MULTI-op result (e.g. a Generate-Shipments/-Invoices/-Order-from-Project
  // KIND-2 CREATE_DOCUMENT + N×CREATE_LINE group, erp_engine.js's buildDoc/genShipmentLines/genInvoiceLines)
  // as ONE atomic signed op-group. Implementing ERP_BUSINESS_CYCLE_E2E.md §Fix 2026-07-22 "missing commit
  // wiring" — erp_engine.js's own header already documented the intent ("Verbs return ops[]; the kernel
  // applies + commitOps them") but no caller ever existed for the Generate-process UI path; a working
  // caller for the SAME shape already exists in pos_lens.js (buildSaleGroup/buildRegisterGroup →
  // KO.commitGroup(opDb, ops.map(o=>({op_type:o.op_type,params:o})), {})) — this reuses that exact
  // primitive+shape, wrapped in the SAME cross-tab-safe _withFreshSide hydration commitCrud already uses
  // (none of these ops are owner-gated — every op is a fresh CREATE, matching commitCrud's own "CREATE has
  // no prior owner to gate" note). K.commitGroup's own atomicity guarantee means every op in the group
  // commits together or none do. cb(result) — result = {committed, gid?, ids?, sealed?, verifyOk?, reason?}.

  function applyOpGroup(ops, cb, observed) {   // observed (optional) = the post*/observe events of the model run that produced `ops` (ModelLayer.run().observed): delivered after this group commits
    var ro = (ops || []).map(function (o) { return CORE.readOnlyRefusal(o.table || o.key); }).filter(Boolean)[0]; if (ro) { console.log('§READONLY-SESSION refused ' + ro); if (cb) cb({ committed: false, reason: ro }); return; }
    LC.applyOpGroup(ops, cb, function (res, groupOps) {
      _deliverObserved(observed, res, 0, groupOps);
      try { global.dispatchEvent(new CustomEvent('overlay:committed', { detail: { table: null, op_type: 'CREATE_GROUP', id: null, gid: res.gid } })); } catch (ev) {}
    });
  }

  // ── page-data helpers (truth-bound Edit pre-fill from the real bundle row) ──
  // recId — the record's pk value. key+'_id' is the convention; lookup is CASE-INSENSITIVE so it works on
  // glassbowl rows (lower-case cols) AND the iDempiere renderer's SELECT * rows (original-case cols, e.g.
  // C_Order_ID) — T3 host-mount (SO_FULL_CRUD_GAP.md GAP 3).
  function recId(key, rec) {
    if (!rec) return null;
    var pk = (key + '_id').toLowerCase();
    if (rec[pk] != null) return rec[pk];
    for (var c in rec) if (rec.hasOwnProperty(c) && String(c).toLowerCase() === pk && rec[c] != null) return rec[c];
    return null;
  }
  function assignVals(e, rec) { var v = {}; (e.fields || []).forEach(function (f) { v[f.col] = rec && rec[f.col] != null ? rec[f.col] : ''; }); return v; }
  // getRecord — prefer the row in the currently-traced O2C chain (the lit instance), else the first row.
  // The immutable bundle row is the BASELINE; _overlayTip then layers the signed sidecar's read-the-tip
  // field values on top, so the form (re)opens on the tip value, not the stale original.
  function getRecord(key, cb, explicitId) {
    if (typeof withBundle !== 'function') { cb({}); return; }
    var wantId = (explicitId != null) ? explicitId : null;   // S2/J4 host Edit/Delete target a SPECIFIC record id
    try { if (wantId == null && typeof curChain !== 'undefined' && curChain) { for (var i = 0; i < curChain.length; i++) if (String(curChain[i].table).toLowerCase() === String(key).toLowerCase() && curChain[i].id != null) wantId = curChain[i].id; } } catch (er) {}
    withBundle(function (db) {
      try {
        var pk = key + '_id', sql = wantId != null ? 'SELECT * FROM ' + key + ' WHERE ' + pk + '=' + wantId + ' LIMIT 1' : 'SELECT * FROM ' + key + ' ORDER BY ' + pk + ' LIMIT 1';
        var res = db.exec(sql);
        if (!res.length || !res[0].values.length) { _recordFromOplog(key, wantId, cb); return; }   // S2/J4: a created (synthetic-pk) row lives ONLY in the op-log, not the bundle — fold it from there
        // expose each column under BOTH its original name and its lower-cased alias — the form (f.col is
        // lower-case) + recId resolve regardless of the surface's column casing (glassbowl lower vs iDempiere
        // SELECT * original-case). T3 host-mount (SO_FULL_CRUD_GAP.md GAP 3).
        var o = {}; res[0].columns.forEach(function (c, i) { var val = res[0].values[0][i]; o[c] = val; var lc = String(c).toLowerCase(); if (lc !== c && o[lc] === undefined) o[lc] = val; }); _overlayTip(key, o, cb);
      } catch (er) { cb({}); }
    });
  }
  // _recordFromOplog — load a row that exists ONLY in the signed op-log (a created/synthetic-pk row), so the Edit
  //   form can pre-fill it and a CHANGE is possible the moment a draft is saved — the most basic AD flow. Folds
  //   listTip (CREATE + later UPDATE ops, latest-wins) and returns the matching row, lower-cased aliases exposed.
  //   No id / no sidecar / not found → empty object (the caller renders a blank form, never crashes).
  function _recordFromOplog(key, wantId, cb) {
    if (wantId == null || typeof withSidecar !== 'function') { cb({}); return; }
    withSidecar(function (sdb) {
      if (!sdb) { cb({}); return; }
      try {
        var pkc = key + '_id';
        var lt = CORE.listTip(sdb, key, pkc, [], _readBranch());
        var hit = (lt && lt.rows || []).filter(function (r) { return String(r[pkc]) === String(wantId); })[0];
        if (!hit) { console.log('§CRUD-OPLOG-ROW key=' + key + ' id=' + wantId + ' not-found (no create op)'); cb({}); return; }
        var o = {}; for (var c in hit) if (hit.hasOwnProperty(c)) { o[c] = hit[c]; var lc = String(c).toLowerCase(); if (lc !== c && o[lc] === undefined) o[lc] = hit[c]; }
        console.log('§CRUD-OPLOG-ROW key=' + key + ' id=' + wantId + ' loaded=' + Object.keys(hit).length + ' source=listTip');
        cb(o);
      } catch (e) { cb({}); }
    });
  }
  // _overlayTip — layer the signed sidecar's read-the-tip field values over the immutable bundle row.
  // Sidecar absent (kernel/sql.js not loaded) → pass the baseline row through unchanged. NON-MUTATING of
  // the bundle DB: the overlay lives only on the returned JS object.
  function _overlayTip(key, o, cb) {
    var id = recId(key, o);
    if (id == null || typeof withSidecar !== 'function') { cb(o); return; }
    withSidecar(function (db) {
      if (db) {
        try {
          var tip = CORE.tipValues(db, key, id, _readBranch()), cols = Object.keys(tip);
          if (cols.length) { cols.forEach(function (c) { o[c] = tip[c]; });
            console.log('§CRUD-TIP key=' + key + ' id=' + id + ' overlaid=' + cols.join(',') + ' source=sidecar'); }
          // W-CRUD-DOCSTATUS: docstatus truth = the SET_STATUS tip (the FSM lane), not a column write —
          // the edit form must render the CURRENT status selected, same source doProcess derives `from` off.
          var st = CORE.readTip(db, key, id, _readBranch());
          if (st != null && Object.prototype.hasOwnProperty.call(o, 'docstatus') && o.docstatus !== st) {
            o.docstatus = st;
            console.log('§CRUD-TIP key=' + key + ' id=' + id + ' docstatus=' + st + ' source=readTip(SET_STATUS)');
          }
        } catch (e) {}
      }
      cb(o);
    });
  }

  // ── the RAF loop (only while Edit-mode on) ──────────────────────────────────
  function loop() { if (!on) { raf = 0; return; } positionHots(); if (ring.classList.contains('open')) positionRing(); raf = requestAnimationFrame(loop); }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fname(k) { return (typeof window.fname === 'function') ? window.fname(k) : k; }
  // §D12.3 P1 (bim-compiler prompts/SQL_DOCTOR.md) - a model REJECT as legacy SHOWS it. GridTable.dataSavePO :1611-1625: ppE = CLogger.retrieveError(); AD_Message = its value, info = its name
  //   ("DBExecuteError:" + info for that key) -> fireDataStatusEEvent :1684-1705 (log.saveWarning(AD_Message, info)) -> AbstractADWindowContent.dataStatusChanged: Msg.getMsg(AD_Message), ": " unless it
  //   already ends with ":", then the info split on ";" as {0}, {1}... joined ", " (MessageFormat), a first newline -> " - "; StatusBar.setStatusLine(text, error) (+ the error popup, here toast()).
  //   null when the model saved no error (the caller keeps its own text).
  function _refusalText() {
    var C = global.CLog, A = global.AdCallout; if (!C || !C.CLogger) return null;
    var vp = C.CLogger.retrieveError(); if (!vp) return null;
    var ad = String(vp.getValue() == null ? '' : vp.getValue()), info = vp.getName() == null ? '' : String(vp.getName());
    if (ad === 'DBExecuteError') { var nl = info.indexOf('\n'), first = 'DBExecuteError:' + (nl > 0 ? info.slice(0, nl) : info), tr = A && A.Msg ? A.Msg.getMsg(null, first) : first; if (tr !== first) info = tr; }
    try { C.CLogger.getCLogger('org.compiere.model.GridTable').logp(C.Level.WARNING, null, 'fireDataStatusEEvent', ad + ' - ' + info); } catch (e) { /* never breaks the save path */ }
    var m = A && A.Msg ? String(A.Msg.getMsg(null, ad)) : ad, args = info.length ? info.split(';') : [];
    if (args.length && !(args.length === 1 && m === args[0])) { if (m.length && !/:\s*$/.test(m)) m += ': '; m += args.join(', '); }
    var pos = m.indexOf('\n'); if (pos !== -1 && pos + 1 < m.length) m = m.slice(0, pos) + ' - ' + m.slice(pos + 1);
    return m;
  }
  function _statusLineError(text) {   // StatusBar.setStatusLine(text, true): the page's status line, error style, until the next status
    var el = global.document && global.document.getElementById('idmp-status-main'); if (!el) return;
    el.textContent = text; el.setAttribute('data-error', '1'); el.style.color = '#c0392b';
    console.log('§STATUS-LINE error=Y text="' + text.replace(/"/g, "'") + '"');
  }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'crud-toast'; t.textContent = msg; document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 350); }, 2600);
  }

  function injectCss() {
    var css = document.createElement('style');
    css.textContent =
      '#crudModeWrap{display:none}' +   // hidden — Edit-mode now surfaces as a registry pill (pills_idmp.json)

      '#crudRing{position:fixed;z-index:72;width:0;height:0;pointer-events:none;display:none}#crudRing.open{display:block}' +
      '#crudRing .crud-fab{position:absolute;left:0;top:0;width:' + FAB + 'px;height:' + FAB + 'px;margin:0;border-radius:50%;border:1px solid #2f4654;' +
        'font:600 15px system-ui;display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;' +
        'box-shadow:0 2px 8px rgba(0,0,0,.55);opacity:0;transform:translate(-50%,-50%) translate(0,0) scale(.1);transition:transform .24s cubic-bezier(.34,1.56,.64,1),opacity .2s}' +
      '#crudRing .crud-fab:hover:not(.dis){filter:brightness(1.25);border-color:#fff}' +
      '#crudRing .crud-fab.dis{cursor:not-allowed;filter:grayscale(1);border-style:dashed}' +
      '#crudRing .crud-fab.new{background:#16493a;color:#bff0dd}#crudRing .crud-fab.view{background:#13202b;color:#9fdfe8}' +
      '#crudRing .crud-fab.edit{background:#3a3416;color:#f0e6bf}#crudRing .crud-fab.del{background:#4a1d1a;color:#f0c3bf}' +
      '#crudRing .crud-fab.proc{background:#16395a;color:#bfe0f0}#crudRing .crud-fab.rpt{background:#1a2b3a;color:#9fdfe8}' +
      '#crudRing .crud-fab.proc.pulse{animation:fabPulse 1.2s ease-in-out 2}' +
      '@keyframes fabPulse{0%,100%{box-shadow:0 2px 8px rgba(0,0,0,.55)}50%{box-shadow:0 0 0 4px #56d6e0,0 2px 8px rgba(0,0,0,.55)}}' +
      '.crud-hot{position:fixed;z-index:68;transform:translate(-50%,-50%);border-radius:50%;pointer-events:auto;cursor:pointer;display:none;border:2px solid transparent;transition:border-color .15s}' +
      '.crud-hot:hover{border-color:rgba(224,102,192,.55)}' +
      '#crudForm{position:fixed;z-index:74;left:50%;top:12%;transform:translateX(-50%);width:min(420px,94vw);background:#15101a;border:1px solid #4a2f44;border-radius:12px;padding:14px 16px;color:#ecdcea;font:13.5px/1.5 system-ui;box-shadow:0 10px 40px rgba(0,0,0,.65);display:none}' +
      '#crudForm.open{display:block}#crudForm .cfh{font-weight:600;font-size:17px;margin:0 0 10px;color:#fbeaf7}#crudForm .cfx{position:absolute;right:11px;top:9px;color:#a07f99;cursor:pointer}' +
      '#crudForm .cfrow{display:grid;grid-template-columns:128px 1fr;align-items:center;gap:8px;margin:0 0 9px}' +
      '#crudForm .cfl{font-size:12.5px;color:#c4a8c0}#crudForm .cfl .req{color:#e2574c;font-style:normal}' +
      '#crudForm .cfi{width:100%;background:#0f0b13;border:1px solid #3a2b38;border-radius:7px;padding:6px 8px;color:#ecdcea;font:13px system-ui}' +
      '#crudForm .cfi:disabled{opacity:.55;cursor:not-allowed}#crudForm .cfi:focus{border-color:#e066c0;outline:none}' +
      '#crudForm .cfi.cfyn,.idmp-inline-crud .cfi.cfyn{width:auto;justify-self:start;margin:0;padding:0;height:16px}' +   // §P2 — a Yes-No is a checkbox, not a full-width box
      '#crudForm .cfe{grid-column:2;font-size:11px;color:#ff7a6e;min-height:0}' +
      '.cfurl{display:flex;align-items:center;gap:4px}.cfurl .cfi{flex:1;min-width:0}.cfurl .cfurl-btn{flex:0 0 auto;text-decoration:none;padding:4px 9px;border:1px solid #c8cdd6;border-radius:6px;background:#f5f6f8;color:#2a3140;font:13px system-ui;cursor:pointer}' +   // §8.10 Urlbox editor-box: text + button on one line
      '#crudForm .cfnav{display:flex;align-items:center;gap:8px;margin-top:12px}#crudForm .cfnote{font-size:11px;color:#8a6f86;font-style:italic}#crudForm .cfgrow{flex:1}' +
      '#crudForm .cfb{background:#1e1622;color:#ecdcea;border:1px solid #4a2f44;border-radius:8px;padding:6px 13px;font:13px system-ui;cursor:pointer}#crudForm .cfb:hover{border-color:#e066c0}' +
      '#crudForm .cfsave{background:#16493a;border-color:#2f6d5a;color:#bff0dd}#crudForm .cfdel{background:#4a1d1a;border-color:#7a2f2a;color:#f0c3bf}' +
      '#crudForm .cfwarn{margin:0 0 7px}#crudForm .cfdim{color:#8a6f86;font-size:12px}' +
      // INLINE CRUD (P2) — the iDempiere form view editable in place. Rows reuse .cfrow; verb bar = .ic-bar.
      '.idmp-inline-crud .cfrow{display:grid;grid-template-columns:170px 1fr;align-items:center;gap:10px;margin:0 0 8px}' +
      '.idmp-inline-crud .cfl{font-size:12.5px;color:#333}.idmp-inline-crud .cfl .req{color:#333;font-style:normal}' +
      '.idmp-inline-crud .cfi{width:100%;background:#fff;border:1px solid #c8cdd6;border-radius:6px;padding:6px 8px;color:#1a1f28;font:13px system-ui}' +
      '.idmp-inline-crud .cfdlg>.cfi,.idmp-inline-crud .cfi.cfro{background:#f0f0f0;color:#000}' +   /* a box only its dialog fills (WLocatorEditor, WLocationEditor, WPAttributeEditor): the text is read-only */
      '.cfcalc{position:fixed;z-index:9999;background:#fff;border:1px solid #c8cdd6;border-radius:6px;padding:6px;box-shadow:0 4px 14px rgba(0,0,0,.25)}.cfcalc input{width:208px;padding:4px 6px;margin-bottom:4px;box-sizing:border-box}.cfcalc div{display:flex;gap:4px;margin-top:4px}.cfcalc button{width:38px;height:28px;border:1px solid #c8cdd6;border-radius:4px;background:#f5f6f8;cursor:pointer}' +
      '.cfbox{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0}.cfbox>.cfi{flex:1;min-width:0;width:auto}.cfsearch>select.cfi{appearance:none;-webkit-appearance:none}.cfbtn{flex:0 0 auto;padding:3px 7px;border:1px solid #c8cdd6;border-radius:6px;background:#f5f6f8;cursor:pointer;line-height:1}.cfbtn img,.cfurl-btn img{display:block;width:16px;height:16px}.cfbox>:disabled~.cfbtn{display:none}.cfimg{display:block;min-height:24px;min-width:24px;max-width:100%;border:1px solid #c5c5c5;border-radius:3px;justify-self:start}.cfimg img{max-width:100%;max-height:96px;display:block}' +
      '.cfed{display:flex;align-items:center;gap:4px;position:relative;min-width:0}.cfed .cfi{flex:1;min-width:0}.cfed.cfnum .cfi{text-align:right}.cfed .cftm{flex:0 1 45%}.cfed .cfpick{position:absolute;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;pointer-events:none}.cfed .cfi:disabled~.cfbtn{display:none}' +
      '.idmp-inline-crud .cfi:disabled{background:#f0f0f0;color:#000;opacity:1;cursor:not-allowed}.idmp-inline-crud .cfi:focus{border-color:#2f6fd6;outline:none}' +
      '.idmp-inline-crud .cfe{grid-column:2;font-size:11px;color:#c0392b;min-height:0}' +
      '.idmp-inline-crud .ic-bar{display:flex;align-items:center;gap:7px;margin:0 0 12px;padding:0 0 9px;border-bottom:1px solid #e2e5ea}' +
      '.idmp-inline-crud .ic-vb{background:#f5f6f8;color:#2a3140;border:1px solid #c8cdd6;border-radius:7px;padding:5px 13px;font:13px system-ui;cursor:pointer}' +
      '.idmp-inline-crud .ic-vb:hover:not(:disabled){border-color:#2f6fd6;color:#1f4fa6}.idmp-inline-crud .ic-vb:disabled{opacity:.45;cursor:default}' +
      '.idmp-inline-crud .ic-save:not(:disabled){background:#1f7a4d;border-color:#1f7a4d;color:#fff}.idmp-inline-crud .ic-grow{flex:1}' +
      '.idmp-inline-crud .ic-dirty{font-size:12px;color:#c77d12;font-weight:600}' +
      // P3 — Delete verb + inline delete-confirm strip.
      '.idmp-inline-crud .ic-del{color:#b3261e}.idmp-inline-crud .ic-del:hover:not(:disabled){border-color:#b3261e;color:#911c16}' +
      '.idmp-inline-crud .ic-confirm{font-size:12.5px;color:#b3261e;font-weight:600}.idmp-inline-crud .ic-confirm em{color:#7a808c;font-weight:400;font-style:normal}' +
      '.crud-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(12px);z-index:80;background:#221826;border:1px solid #4a2f44;border-radius:10px;padding:9px 15px;color:#eecfe8;font:13px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.6);opacity:0;transition:opacity .3s,transform .3s}' +
      '.crud-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}' +
      '#docStatusBar{position:fixed;left:14px;bottom:14px;z-index:73;display:none;align-items:center;gap:9px;background:#15101a;border:1px solid #4a2f44;border-radius:10px;padding:7px 13px;font:12.5px system-ui;color:#ecdcea;box-shadow:0 4px 18px rgba(0,0,0,.55)}' +
      '#docStatusBar.show{display:flex}#docStatusBar .dsbk{color:#c4a8c0;font-weight:600}#docStatusBar .dsbv{color:#bff0dd}' +
      '#docStatusBar.ip{border-color:#6d5a2f}#docStatusBar.ip .dsbv{color:#f0d9a0}' +
      '#docStatusBar.s-CO{border-color:#2f6d5a}#docStatusBar.pulse{animation:dsbPulse 1s ease-in-out 2}' +
      '@keyframes dsbPulse{0%,100%{box-shadow:0 4px 18px rgba(0,0,0,.55)}50%{box-shadow:0 0 0 3px #56d6e0,0 4px 18px rgba(0,0,0,.55)}}';
    document.head.appendChild(css);
  }

  // pulseProc — REVEAL+PULSE the Process ▶ for a keyed doc on the guide's request. Reveal only:
  // it opens the ring and pulses the ▶ fab so the user can SEE it; it NEVER fires Process (the user's
  // gesture does that — READSHOWME §guide-vocabulary "pulse … never auto-fire").
  function pulseProc(key) {
    if (!on) { console.log('§CRUD pulse key=' + key + ' skipped (edit-mode off)'); return; }
    if (typeof idx === 'undefined' || idx[key] == null) { console.log('§CRUD pulse key=' + key + ' skipped (no bubble)'); return; }
    openRing(key);
    var fab = ring.querySelector('.crud-fab.proc');
    if (fab && !fab.classList.contains('dis')) {
      fab.classList.add('pulse'); setTimeout(function () { fab.classList.remove('pulse'); }, 2400);
      console.log('§CRUD pulse key=' + key + ' proc revealed (no auto-fire)');
    } else {
      console.log('§CRUD pulse key=' + key + ' proc N/A (no process verb)');
    }
  }
  // react to the guide's key-addressed intents (no import — the bus is the seam).
  global.addEventListener('overlay:guide', function (ev) {
    var d = ev && ev.detail; if (!d) return;
    if (d.verb === 'pulse' && d.kind === 'process' && d.key) pulseProc(d.key);
  });

  // history — the signed op-log as the truth (GP3): every committed Process op, newest first. The op-log
  // is reversible (kernel undoOp); a full History view UI is the next increment. Returns [] until a write.
  function history() {
    if (!LC.SIDE) return [];
    try {
      var r = LC.SIDE.exec("SELECT id,op_uuid,timestamp,op_type,parameters,undone FROM kernel_ops WHERE op_type='SET_STATUS' ORDER BY id DESC");
      if (!r.length) return [];
      return r[0].values.map(function (v) { return { id: v[0], op_uuid: v[1], ts: v[2], op_type: v[3], params: JSON.parse(v[4]), undone: !!v[5] }; });
    } catch (e) { return []; }
  }
  // ── Item 3b (FRONTEND_LANE_MASTER §OUTSTANDING) — PER-FIELD LINEAGE hover-pause blurb ──────────────
  // Witness: W-FIELD-LINEAGE (engine) + §LINEAGE-HOVER (live DOM). Dwell ~900ms on any field carrying a
  // column id → reveal that column's full value history folded from the op-log (value · who · when), newest
  // -first. Always-on, read-only, zero setup — the inline replacement for iDempiere's AD_ChangeLog window.
  // Delegated ONE document listener (no per-field wiring): resolves (table,id,column) from the hovered
  // element's attributes + nearest data-ad-table/record ancestor. Empty history → no popup (only fields with
  // real logged edits reveal a blurb, so it's never noise). NON-INVENT: every line is a real op row.
  (function lineageHover() {
    if (typeof document === 'undefined') return;
    var DWELL = 900, MAX = 8, tip = null, timer = null, curEl = null;
    function ensureTip() {
      if (tip) return tip;
      var st = document.createElement('style');
      st.textContent =
        '.idmp-lineage{position:fixed;z-index:100000;max-width:320px;background:#1c2230;color:#e8edf6;' +
        'border:1px solid #3a455c;border-radius:8px;padding:8px 10px;font:12px/1.45 system-ui,sans-serif;' +
        'box-shadow:0 6px 22px rgba(0,0,0,.45);pointer-events:none;display:none}' +
        '.idmp-lineage b{color:#8fc8ff;font-weight:600}.idmp-lineage .ll-row{white-space:nowrap;overflow:hidden;' +
        'text-overflow:ellipsis}.idmp-lineage .ll-who{color:#9fb0c8}.idmp-lineage .ll-when{color:#6f7e96}' +
        '.idmp-lineage .ll-more{color:#6f7e96;margin-top:4px}';
      document.head.appendChild(st);
      tip = document.createElement('div'); tip.className = 'idmp-lineage'; document.body.appendChild(tip);
      return tip;
    }
    function resolve(target) {
      var el = target && target.closest && target.closest('[data-col],[data-ad-column],[data-ad-col]');
      if (!el) return null;
      var column = el.getAttribute('data-col') || el.getAttribute('data-ad-column') || el.getAttribute('data-ad-col');
      if (!column) return null;
      var tEl = el.closest('[data-ad-table]'), rEl = el.closest('[data-ad-record]');
      var table = tEl && tEl.getAttribute('data-ad-table');
      var id = rEl && rEl.getAttribute('data-ad-record');
      if (!table || id == null || id === '') return null;
      return { el: el, table: table, id: id, column: column };
    }
    function fmtVal(v) { return v == null || v === '' ? '∅' : esc(String(v)); }
    function show(ctx, x, y) {
      if (!LC.SIDE) return;
      var lin = CORE.fieldLineage(LC.SIDE, ctx.table, ctx.id, ctx.column);
      if (!lin || !lin.length) return;                 // nothing logged → no popup (never noise)
      var t = ensureTip(), rows = lin.slice(0, MAX).map(function (e) {
        var val = e.action === 'CREATE' ? ('set ' + fmtVal(e.value)) : (fmtVal(e.prev) + ' → ' + fmtVal(e.value));
        var who = e.actor ? ' <span class=ll-who>' + esc(e.actor) + '</span>' : '';
        var when = e.ts ? ' <span class=ll-when>' + esc(CORE.fmtKernelTs(e.ts)) + '</span>' : '';
        return '<div class=ll-row>' + val + who + when + '</div>';
      }).join('');
      var more = lin.length > MAX ? '<div class=ll-more>+' + (lin.length - MAX) + ' older…</div>' : '';
      t.innerHTML = '<b>' + esc(ctx.column) + '</b> · ' + lin.length + ' change' + (lin.length === 1 ? '' : 's') + rows + more;
      t.style.display = 'block';
      var w = t.offsetWidth, h = t.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      t.style.left = Math.min(x + 14, vw - w - 8) + 'px';
      t.style.top = (y + 18 + h > vh ? y - h - 10 : y + 18) + 'px';
      console.log('§LINEAGE-HOVER ' + ctx.table + '#' + ctx.id + '.' + ctx.column + ' entries=' + lin.length);
    }
    function hide() { if (timer) { clearTimeout(timer); timer = null; } if (tip) tip.style.display = 'none'; curEl = null; }
    document.addEventListener('pointermove', function (ev) {
      var ctx = resolve(ev.target);
      if (!ctx) { if (curEl) hide(); return; }
      if (ctx.el === curEl) return;                    // same field — keep pending/shown
      hide(); curEl = ctx.el;
      var x = ev.clientX, y = ev.clientY;
      timer = setTimeout(function () { timer = null; show(ctx, x, y); }, DWELL);
    }, true);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('scroll', hide, true);
    global.__lineageHover = { show: show, hide: hide, resolve: resolve };  // exposed for the live §-log probe
  })();

  global.__crud = { modelRun: modelRun, withTipQuery: withTipQuery,   // withTipQuery: whole-SQL read of base + signed tip (§5.24, CAPEX_DASHBOARD.md)
                      // ModelLayer.run over the tip-shadowed bundle (study §13.2: the Team adapter fires a received row's replica timing through it)
                    enable: enable, disable: disable, openRing: openRing, core: CORE, store: function () { return STORE; },
                    applyOp: applyOp,   // §A1-DOC: the commit funnel, exposed for in-browser smoke
                    applyOpGroup: applyOpGroup,   // §ORDERLINE-PARENT-FK follow-on (ERP_BUSINESS_CYCLE_E2E.md §Fix 2026-07-22): commit a multi-op KIND-2 Generate-process result (CREATE_DOCUMENT + N×CREATE_LINE) as one atomic signed group
                    peekRun: peekRun,   // §19.21: the help peek's never-committed trial (W-HELP-PEEK)
                    statusError: _statusLineError, process: hostProcess,   // S1/J5: host-callable signed DocAction (iDempiere pill/bar/grid-batch → shared lane)
                    create: hostCreate,     // S2/J4: host-callable New — opens the create form directly (ring not fanned) → signed CRUD_CREATE
                    update: hostUpdate, remove: hostDelete, deleteNow: deleteNow,   // S2/J4 full-CRUD: host-callable Edit/Delete on a specific id (ring not fanned) → signed CRUD_UPDATE/DELETE
                    editInline: editInline, createInline: createInline, copyInline: copyInline, viewForm: viewForm,   // P2/P3 (W-INPLACE-*): in-place editable form view (no modal, no ✎ Edit) — edit/new/copy
                    setField: setField,   // bim-compiler prompts/CLI_ERP_IVR.md §38b F3: a field edit with no editor on screen (Kanban card drop), cb(verdict) = editCell's write
                    editCell: editCell,   // P4 (W-INPLACE-GRID-LIVE): row-wise grid cell edit → ONE signed CRUD_UPDATE (GridView parity)
                    previewInline: previewInline,   // §SAVE-PREVIEW (ERP_FRIENDLY_OPS_LENS.md §16): the Save chain up to the commit, nothing committed
                    inlineHost: function () { return _inlineHost; }, useInline: _useHost,   // §LF-DETAILPANE: make the editor standing in this host the current one -> false when there is none
                    saveInline: saveInline,   // §GT (W-GRIDTAB-LIVE): onSave0 seam — Save the inline form, report ok/REJECT to the navigating host
                    ignoreInline: ignoreInline, inlineDirty: _inlineDirty, formNeedsSave: _inlineContentDirty,   // Leg 4 (W-DIRTY-GATE): content-aware "leaving loses real work?" seam
                    formValues: function () { return _formCtx ? gatherVals(_formCtx.e) : null; },   // §P2 (W-PARITY-REFLIST): read-only witness seam — the open form's values AS THE ENGINE READS THEM (Y/N for a Yes-No)
                    formEntry: function () { return _formCtx ? _formCtx.e : null; },
                    formCtx: function () { return _formCtx ? { verb: _formCtx.verb, table: _formCtx.e.key, id: _formCtx.id } : null; },   // §52.1a (b): which record is open (host remembers it)
                    armResume: armResume, durableStore: _durStore, durableReady: _durInit,   // §52.1a (c)(d): resume + the crash-durable draft/resume store   // §52.1a (c): the host arms the unclean-exit resume for (table,id)              // §P1 (W-PARITY-FIELDSET): the open form's (merged) entry — field set + pins, read-only
                    registerFolded: registerFolded, ensureStore: _ensureStore, hasEntry: hasEntry,   // S2B: AD-folded CRUD — host registers a dictionary-derived spec so ANY table is editable (entryFor fallback)
                    calloutTab: function () { return _co ? _co.tab : null; },
                    // §CP (W-CP-PROC-LIVE): a SvrProcess port's transaction — the tip-shadowed query + the session env (ModelLayer.Trx inputs)
                    bindUdf: _coBindUdf,   // the stored-function UDFs + their data access (AdCallout.RUNTIME.DB) on a DB handle; idempiere.html calls it at load (ERP_FRIENDLY_OPS_LENS.md §24.1)
                    withModelTrx: function (fn, opts) { var r = null; if (typeof withBundle !== 'function') return null; withBundle(function (db) { if (!db) return;   // §TIPR (TEAMWORK_FRAMEWORK.md §41.2 L3): opts.sql = the statement fn will run -> shadow only the written tables it names; nested reads add only what the outer lacks
                      var held = _tipHeld && _tipHeld.db === db ? _tipHeld : null, want = LC.SIDE ? _tipTablesFor(db, opts && opts.sql) : [];
                      if (held) want = want.filter(function (t) { return !held.have[t]; });
                      var sh = _tipShadowOn(db, want), prev = _tipHeld, have = {}; if (held) for (var h in held.have) have[h] = 1; want.forEach(function (t) { have[t] = 1; }); _tipHeld = { db: db, have: have };
                      try { _coBindUdf(db); var env = _modelEnv(); env.role = (global.APP && global.APP.roleId) || 0; r = fn(_modelQuery(db), env); } finally { _tipHeld = prev; _tipShadowOff(db, sh); } }); return r; },   // §CP (W-CP-CALLOUT-LIVE): read-only witness seam — the open form's GridTab
                    // §P10 (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §P4-OPEN item 5 — W-DOCNO-BRANCH):
                    //   READ-ONLY witness seam over the two IsDocNoControlled branches. The only DocNo witness
                    //   asserted the TABLE-level path against a MOCKED __idmpDb whose oracle was written beside
                    //   the assertion, so the doctype-controlled branch (34 seeded doctypes ='Y', all 34 with a
                    //   resolving ACTIVE ad_sequence) was never judged at all. These expose the SHIPPED functions
                    //   — no reimplementation — so a witness can drive BOTH branches against the real seed.
                    //   Neither consumes a sequence: _previewDocNo is the non-consuming preview iDempiere shows
                    //   on a New form; _allocDocNo (the consuming one) is deliberately NOT exposed.
                    docNoSeam: { docTypeSeqId: function (fields) {
                                   var m = (typeof globalThis !== 'undefined' && globalThis.__idmpDb) || null;
                                   return m ? _docTypeSeqId(m, fields) : null; },
                                 previewDocNo: _previewDocNo },
                    foldBack: foldBackDocOp, foldForward: foldForwardDocOp,  // §A-GRAIL: fold via scrub
                    setStatus: setDocStatus, statusBar: function () { return statusBar; }, pulseProc: pulseProc,
                    kernelDb: function () { return LC.SIDE; }, withSidecar: withSidecar,
                    proveSave: proveSave,   // SQL Doctor Prove (§D11.21)
                    foldAt: function (db, sideDb) { return LC.tipShadowOn(db, LC.sideTables(sideDb), sideDb); }, unfold: function (db, h) { LC.tipShadowOff(db, h); }, deviceLogin: function () { return LC.deviceLogin(); },   /* deviceLogin was inside the line comment below until 2026-12-06 (never defined: §UDP8-SESSION always said device_login=none) */   // SQL Doctor Blame (bim-compiler prompts/SQL_DOCTOR.md §D11.20): the page's OWN fold of a cut sidecar on a copy   // WO-36 D: who is signed in on this device (the viewer's site-mission code reads the same row, LedgerCore deviceLogin)
                    attachLedger: attachLedger, detachLedger: detachLedger, ledgerInfo: ledgerInfo, ledgerSetRoster: ledgerSetRoster, ledgerPin: ledgerPin, ledgerUnpin: ledgerUnpin, ledgerRoster: ledgerRoster, ledgerFp: _fp,   // §55: the shared ledger file
                    // FS-17 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2o): erp_persist_ui.restore REPLACES the op-log
                    // (ErpReplicaClient.replayAndVerify DELETEs + re-seals) and then calls __crud.persist() — which did not
                    // exist, so a restore was lost on reload (poc_persist_wire W6, red on main). The append-only `ops` store is
                    // rewritten ONCE here, after a user-confirmed, signature-verified restore — the only non-append write.
                    persist: function () {
                      var K = kernel();
                      if (LC.LEDGER && _unsupported('persist (restore replaces the op-log)')) return Promise.resolve(false);
                      if (!K || !LC.IDB || !LC.SIDE || typeof K.allRowsPlain !== 'function') return Promise.resolve(false);
                      return new Promise(function (res) {
                        try {
                          var tx = LC.IDB.transaction(OPS_STORE, 'readwrite'); tx.objectStore(OPS_STORE).clear();
                          tx.oncomplete = function () {
                            var rows = K.allRowsPlain(LC.SIDE);
                            K.appendOpsRecords(LC.IDB, OPS_STORE, rows).then(function () { console.log('§OPLOG-REPLACE ops=' + rows.length + ' (restore adopted → ops store rewritten once)'); res(true); })
                              .catch(function (e) { console.warn('§OPLOG-REPLACE error', e && e.message); res(false); });
                          };
                          tx.onerror = function () { console.warn('§OPLOG-REPLACE clear error'); res(false); };
                        } catch (e) { console.warn('§OPLOG-REPLACE error', e && e.message); res(false); }
                      });
                    },
                    readTip: function (table, id) { return LC.SIDE ? CORE.readTip(LC.SIDE, table, id, _readBranch()) : null; }, history: history,
                    changeLog: function (table, id, opts) { return LC.SIDE ? CORE.changeLog(LC.SIDE, table, id, opts) : null; },   // §ADMIN-2 opts {roleChangeLog, insertLog, baseRow}
                    fieldLineage: function (table, id, col) { return LC.SIDE ? CORE.fieldLineage(LC.SIDE, table, id, col, _readBranch()) : []; },  // Item 3b (W-FIELD-LINEAGE) + BLUE FUTURE view
                    restoreDraft: restoreDraft, bufferDraft: _bufferDraft,   // Item 1 (W-DRAFT-RESTORE-LIVE): opt-in restore + leave-buffer (host/witness seam)
                    recordInfo: function (table, id) { return LC.SIDE ? CORE.recordInfo(LC.SIDE, table, id, _readBranch()) : null; },  // Item 3a (W-RECINFO): record-level who/when from the op-log
                    fmtTs: CORE.fmtKernelTs,
                    editModeOn: function () { return on; },
                    toggleEditMode: function () { ck.checked = !ck.checked; ck.dispatchEvent(new Event('change')); },
                    teamRebuild: rebuildSide,   // §13.1 W1 (W-TEAM-SO): rebuild the sidecar as a projection of the comm log (erp/team_sync.js)
                    syncNow: syncNow };   // §Relay Wiring (W-N-CONVERGE): manual push+pull+rebase against a configured relay
  console.log('§CRUD layer mounted (Edit-mode ready)');
})(typeof window !== 'undefined' ? window : this);
