// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* find_erp_push.js — the Find panel's 5D-cost/ERP-PUSH block, extracted verbatim from
 * navigate_find.js (bim-compiler prompts/SCRIPT_LENGTH_REFACTOR_SEAMS.md §S59 candidate 2).
 *
 * WHY THIS FILE EXISTS. navigate_find.js is 5,452 lines — one giant init() closure holding a
 * dozen domains. This block (ERP db load/persist, class-twin cost fold, existing-order +
 * construction deep-links, class-cost panel, the › ERP Project-Order push) is a self-contained
 * ERP-side domain locked end-to-end by two live-browser witnesses (poc_find_erp_link_live.js,
 * poc_construction_link_live.js) — the survey's "provably safe to move" bar.
 *
 * WHAT DID NOT MOVE — deliberate scope narrowing vs the survey's first draft:
 * _selectionPriced/_selectionCost/_updateSelCost (the pure-math pricing half) STAY in
 * navigate_find.js: no witness locks them, and per the survey's own rule low witness coverage
 * DISQUALIFIES a candidate. _pushToErp consumes _selectionPriced through the injected deps.
 *
 * CONTRACT (the gantt_model.js dual-mode convention, adapted for a stateful block): everything
 * here was closure-scoped inside navigate_find's init(A,...), so the caller passes each
 * dependency EXPLICITLY to create(deps) — that plumbing is the survey's stated cost of this move:
 *   A                     — the viewer APP handle (activeBuilding, status, _SQL, cachedFetch,
 *                           _hbaTenancySpec, buildingName). A === window.APP in the real viewer
 *                           (navigate.js hands init the same object), so A.cachedFetch IS the
 *                           APP.cachedFetch the pre-extraction code called.
 *   elErpOpen             — #find-erp-open ("open ↗" deep-link, may be null)
 *   elConstructionOpen    — #find-construction-open (may be null)
 *   getLastSelSet()       — reads navigate_find's live _lastSelSet (written by _updateSelCost,
 *                           which stayed behind; a getter because the var is reassigned per tap)
 *   getLastSelLabel()     — reads _lastSelLabel, same ownership
 *   selectionPriced(set)  — navigate_find's _selectionPriced (stays inline, see above)
 *   cur()                 — navigate_find's _cur (currency code; also used by the inline half)
 * The module holds the ONE piece of state the block always owned: the lazily-loaded writable
 * ERP db (_bimErpDb). window.* engine globals (ProjFold, ProjControl, BlueFuture/BlueFold,
 * __sfx, SEQUENCE_RULES, LABOR_RATES, tmJumpTo*) are read at call time exactly as before —
 * browser-only call paths, honest no-ops when absent.
 *
 * NOTHING HERE IS NEW. Every rule and every comment moved verbatim from navigate_find.js
 * (§FIND_COST / §PROJ_PUSH / §S2 / §GOVERNANCE-GATE blocks); the WHY stays attached to the rule
 * it explains, because in this lane the comments ARE the provenance.
 *
 * S7 ADDITION (TM_4D5D_VARIANCE_LANE §S7-DO item 2): _show4DWindow sits beside _showClassCost —
 * both fold a persisted twin table into #info-panel on the SAME pick, so they belong next to each
 * other rather than in a new module. It reads global.ScheduleRead4D and global.ScheduleAuthor (the
 * schedule_read_4d.js/schedule_author.js engine — eager-loaded in viewer.html, unlike this lazy
 * module) the same lazy-global way this file already reads ProjFold, tmJumpToElement and friends.
 */

(function (global) {
  'use strict';

  var _CENTS_BREAK = (typeof process !== 'undefined' && process.env && process.env.FIND_COST_BREAK) || '';   // W-FIND-CENTS falsifiers (Node only): nosplit | introws
  var DictSave = global.DictSave || (typeof module !== 'undefined' && module.exports ? require('../common/dict_save.js') : null);   // the page loads common/dict_save.js first
  function _BD() { return global.BigDecimal || (typeof module !== 'undefined' && module.exports ? require('../erp/bigdecimal.js') : null); }   // the page loads erp/bigdecimal.js as window.BigDecimal (proj_fold.js reads it the same way)
  // §ZOOM-LINKBACK READER rule, ONE owner on this side (WO-25: viewer/mission_processor.js reads the project's pushed set through it; the ERP page's own reader is erp/idempiere.html _linkBack, same regex):
  // a Note holding a comma-separated list of GUIDs without blanks IS the pushed set; anything else (empty, free text) is no set. Returns the GUIDs (array, possibly empty).
  function linkBackSet(note) { return /^\S+(,\S+)*$/.test(note || '') ? String(note).split(',') : []; }
  function create(D) {
    var A = D.A;
    var elErpOpen = D.elErpOpen || null;
    var elConstructionOpen = D.elConstructionOpen || null;

    // ── §PROJ_PUSH (BIM→Project TASK C, docs/BIMtoProject.md §C): > to ERP — fold the selection into
    // an iDempiere C_Project via the proven engine proj_fold.js (window.ProjFold). The fold is the
    // witnessed part (W-PROJ-PUSH/FOLD/SEQ, tests/poc_proj_push.js); here we wire the UI call path.
    // The writable ERP db is loaded lazily (fetch erp/ad_seed.db → sql.js) and the folded result is
    // persisted to OPFS (bim_project_orders.db) — a viewer-owned project-orders store. NOTE: the
    // cross-page hand-off so the ERP app reads it is the BIMtoERP §B write-path (follow-on).
    // §A4: the store is ONE shared sql.js instance (ProjOrderState.shared, stamp-guarded; OPFS-first, else the seed) — no private copy / export here.
    // Augmented Display finding 3 (prompts/NLP_GUIDED_CATEGORIES.md): the ERP db is fetched lazily (never precached, ~26 MB) through A.cachedFetch = the viewer's ONE big-file store (IndexedDB), and the push
    // persists the writable store to OPFS. `push` = the › ERP push path: log §ERP_PUSH db=cached|fetched|missing-offline; offline with the data nowhere on the device -> null AT ONCE (no 97 s wait) and
    // _erpDbWhy = 'missing-offline' (the push then says ERP_OFFLINE_LINE).
    var ERP_OFFLINE_LINE = 'The ERP data is not on this device yet. Connect once to download it.', _erpDbWhy = null;
    function _ensureErpDb(push) {
      var SQL = A._SQL || (typeof window !== 'undefined' && (window.SQL || window._SQL_CACHED));   // viewer caches the sql.js factory as A._SQL (streaming.js:1343); window.SQL is only set on the ERP page
      _erpDbWhy = null;
      if (!SQL || !global.ProjFold) return Promise.resolve(null);
      var url = '../erp/ad_seed.db', seed = function () { return A.cachedFetch(url); }, PS = global.ProjOrderState, t0 = Date.now();
      var onDevice = (!push || !A.cacheHas) ? Promise.resolve(null) : Promise.all([A.cacheHas(url), (PS && PS.storeStamp) ? PS.storeStamp() : Promise.resolve('gone')]).then(function (r) { return { cache: r[0], opfs: r[1] !== 'gone' && r[1] !== 'unknown' }; });
      return onDevice.then(function (have) {
        var offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (push && have && offline && !have.cache && !have.opfs) { _erpDbWhy = 'missing-offline'; console.log('[RP-C] §ERP_PUSH db=missing-offline online=false cache=false opfs=false ms=' + (Date.now() - t0)); return null; }
        var p = (PS && PS.shared)
          ? PS.shared(SQL, seed, 'find_erp_push').then(function (st) { return st.db; })
          : seed().then(function (buf) { return new SQL.Database(new Uint8Array(buf)); });
        return p.then(function (db) { if (push && have) console.log('[RP-C] §ERP_PUSH db=' + (have.cache || have.opfs ? 'cached' : 'fetched') + ' online=' + !offline + ' cache=' + have.cache + ' opfs=' + have.opfs + ' ms=' + (Date.now() - t0)); return db; });
      }).catch(function (e) { console.log('[RP-C] §PROJ_PUSH_DBERR ' + e.message); return null; });
    }
    function _persistErpDb(db) {
      var PS = global.ProjOrderState;
      return (PS && PS.persistShared) ? PS.persistShared(db, 'find_erp_push').catch(function () { return false; }) : Promise.resolve(false);
    }
    // ── §S2 (TM_4D5D_VARIANCE_LANE) — Zoom-Across cost fold ─────────────────────────────────────────────────
    // When the ERP "Zoom Across" pill lands the viewer on an IFC class, fold that class's STORED twin cost into
    // the #info-panel: the line's PlannedAmt (line grain) + the COMMITTED from its phase (c_projectphase_id →
    // C_ProjectPhase.CommittedAmt — line CommittedAmt is null on disk BY DESIGN, it earns at S5) + the whole
    // project pair (header scope). READ-only off the same ../erp/ad_seed.db the push path loaded. NO recompute.
    function _money(n) { n = Math.round(Number(n) || 0); var a = Math.abs(n), s = n < 0 ? '-' : '';
      if (a >= 1e6) return s + 'RM' + (a / 1e6).toFixed(1) + 'M'; if (a >= 1e3) return s + 'RM' + Math.round(a / 1e3) + 'K'; return s + 'RM' + a; }
    function _foldClassTwin(ifcClass) {
      return _ensureErpDb().then(function (db) {
        if (!db) return null;
        var building = A.activeBuilding;
        function ex(sql, p) { try { var r = db.exec(sql, p || []); return (r.length && r[0].values.length) ? r[0].values : null; } catch (e) { return null; } }
        var pr = ex("SELECT C_Project_ID,PlannedAmt,CommittedAmt FROM C_Project WHERE Value=?", [building]);
        if (!pr) return null;   // this building isn't a folded project → no cost fold
        var pid = pr[0][0], proj = { planned: Number(pr[0][1] || 0), committed: Number(pr[0][2] || 0) };
        var line = null, phase = null;
        var ln = ex("SELECT pl.PlannedAmt, pl.c_projectphase_id FROM C_ProjectLine pl JOIN M_Product p ON pl.M_Product_ID=p.M_Product_ID WHERE pl.C_Project_ID=? AND p.Value=?", [pid, ifcClass]);
        if (ln) {
          line = { planned: Number(ln[0][0] || 0), phaseId: ln[0][1] };
          var ph = ex("SELECT Name,PlannedAmt,CommittedAmt,StartDate FROM C_ProjectPhase WHERE C_ProjectPhase_ID=?", [ln[0][1]]);
          if (ph) phase = { name: ph[0][0], planned: Number(ph[0][1] || 0), committed: Number(ph[0][2] || 0), start: ph[0][3] };
        }
        return { building: building, projectId: pid, ifcClass: ifcClass, project: proj, line: line, phase: phase };
      }).catch(function (e) { console.log('§ZOOM-COST err=' + e.message); return null; });
    }
    // BIM→Project (find-erp-deeplink): when the active building ALREADY has a folded C_Project, surface
    // the existing "open ↗" deep-link on selection — so the user opens that Project Order rather than
    // re-creating it. PURELY ADDITIVE: reuses the proven _ensureErpDb + the same record URL _pushToErp
    // builds; only sets the elErpOpen link + tooltips; wrapped so it can NEVER affect cost/push/navigate.
    // (Slice-1 grain = project-level: the link opens the building's C_Project, window 130. Per-line/guid
    //  precision + the OPFS cross-session store are noted follow-ups in FIND_OPENLINK_EXISTING_ORDERLINE.md.)
    // 2026-11-23 (prompts/CAPEX_DASHBOARD.md "the ERP link names its Project Order"): the link's text names the linked order, "<model> #<C_Project_ID> ↗", and the session map below remembers it
    // so › ERP can ask "Push again?". Page-session memory ONLY (no localStorage/OPFS write): a restored iDempiere server would make a stored legacy id wrong.
    var _linked = {};   // model (A.activeBuilding = the C_Project Value) -> { id, route:'kernel'|'legacy'|'existing' }, the order the link currently names
    // SERVED mode (A.LEGACY_ERP.via === 'served': the page came from the iDempiere BIM OOTB plugin's /bimootb bundle, which deliberately carries NO ../erp/idempiere.html — build_bundle_poc.sh):
    // the Kernel order's id (990001...) is not the iDempiere project and its href is a 404 there, so the link names ONLY the legacy id this session pushed (route=legacy); else no link at all.
    function _served() { var t = _legacyTarget(); return !!(t && t.via === 'served'); }
    function _showOrderLink(building, id, url, route, tip) {
      if (route !== 'legacy' && _served()) { console.log('[RP-C] §PROJ_LINK_LABEL skipped reason=served-no-legacy-id route=' + route + ' project=' + id); return; }
      _linked[building] = { id: id, route: route, url: url };
      var text = building + ' #' + id + ' \u2197';
      if (elErpOpen) {
        elErpOpen.setAttribute('href', url); elErpOpen.style.display = 'inline-block';
        elErpOpen.textContent = text; elErpOpen.title = 'Project Order ' + building + ' #' + id + ' (already exported) — ' + tip;
      }
      console.log('[RP-C] §PROJ_LINK_LABEL text="' + text + '" project=' + id + ' route=' + route);
    }
    // The in-page "Push again?" prompt (never window.confirm/alert: browser dialogs block automation). Resolves true = Push again, false = Cancel / Escape.
    // Injectable as D.askPushAgain (a witness may stub it); this DOM version is the shipped default, styled like the sign-in panel above.
    function _askPushAgainDom(ask) {
      return new Promise(function (resolve) {
        if (typeof document === 'undefined' || document.getElementById('find-erp-again')) { resolve(false); return; }
        var ov = document.createElement('div'); ov.id = 'find-erp-again'; ov.setAttribute('role', 'dialog');
        ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:center;justify-content:center;font:13px sans-serif';
        var box = document.createElement('div');
        box.style.cssText = 'background:#1e2530;color:#eee;padding:16px 18px;border-radius:8px;min-width:300px;max-width:380px;box-shadow:0 4px 24px #000a';
        var h = document.createElement('div'); h.textContent = 'Push again?'; h.style.cssText = 'font-weight:bold;margin-bottom:8px'; box.appendChild(h);
        var t = document.createElement('div'); t.style.cssText = 'margin-bottom:10px;line-height:1.4';
        t.textContent = ask.label + ' is already a Project Order. The same selection again adds nothing. A different one replaces its lines, unless something is already ordered or issued.'; box.appendChild(t);
        var bt = document.createElement('div'); bt.style.cssText = 'text-align:right';
        var no = document.createElement('button'); no.type = 'button'; no.id = 'find-erp-again-cancel'; no.textContent = 'Cancel'; no.style.marginRight = '6px';
        var ok = document.createElement('button'); ok.type = 'button'; ok.id = 'find-erp-again-push'; ok.textContent = 'Push again';
        bt.appendChild(no); bt.appendChild(ok); box.appendChild(bt); ov.appendChild(box); document.body.appendChild(ov);
        function done(v) { document.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); resolve(v); }
        function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } }
        document.addEventListener('keydown', onKey, true);
        no.onclick = function () { done(false); }; ok.onclick = function () { done(true); };
        no.focus();
      });
    }
    function _surfaceExistingOrder(set) {
      if (!elErpOpen || !set || !set.size) return;
      var building = _projectOf(_ownLabel(set));   // the project this selection belongs to
      if (_served()) {   // served: re-show this session's legacy link, never the Kernel one
        var lg = _linked[building];
        if (lg && lg.route === 'legacy') _showOrderLink(building, lg.id, lg.url, 'legacy', 'open it in iDempiere');
        else console.log('[RP-C] §PROJ_LINK_LABEL skipped reason=served-no-legacy-id route=existing');
        return;
      }
      var mySet = set;                                   // race guard — selection may change before resolve
      _ensureErpDb().then(function (db) {
        if (!db || mySet !== D.getLastSelSet()) return;  // db not available, or selection moved on
        var pid = null;
        try {
          var r = db.exec("SELECT C_Project_ID FROM C_Project WHERE Value=?", [building]);
          pid = (r.length && r[0].values.length) ? r[0].values[0][0] : null;
        } catch (e) { return; }
        if (pid == null) return;                          // building not folded yet → keep create-push as-is
        var url = '../erp/idempiere.html?client=garden&window=130&record=' + encodeURIComponent(pid);
        _showOrderLink(building, pid, url, 'existing', 'open it (no need to push again)');
        var btn = document.getElementById('find-erp-btn');
        if (btn) btn.title = 'Already a Project Order — use the “open ↗” link. Pushing a different selection replaces its lines';
        console.log('[RP-C] §PROJ_LINK_EXISTING building="' + building + '" project=' + pid + ' url=' + url);
      }).catch(function () { /* additive — never impact Find */ });
    }
    // §2026-07-04 thread A ("zoom to iDempiere" from Room/storey) — a Building already compiles onto a real
    // M_Warehouse row (HBA's ad_tenancy.js compileBuilding, threaded onto A._hbaTenancySpec.warehouse by
    // hba_lens.js's bindStoreysFromModel) and a SECOND AD_Window "Construction" now exists over that same
    // row (scripts/seed_hba_construction.js) alongside window 139. Room-tap/storey-tap surfaces an "iDempiere
    // ↗" link to it — building-grain (the same warehouse record for every room in this building, honestly;
    // there is no per-room AD_Window, only per-room M_Locator/M_Product, which is a different, deeper link
    // not in scope here). PURELY ADDITIVE: only touches #find-construction-open; HBA absent/inactive →
    // honest no-op (never fabricates a warehouse id), same discipline as _surfaceExistingOrder above.
    //
    // §GOVERNANCE-GATE (design review, 2026-07-04): compileBuilding's `warehouse.m_warehouse_id` is a REAL
    // persisted id only once ERP governance has resolved (`_hbaTenancySpec._governed===true` — a DB hit via
    // erpQuery, ad_tenancy.js); before that it's a throwaway session-local mint (always the literal `1`) that
    // matches nothing in the real dictionary. A link built off the ungoverned id would SOMETIMES 404/point at
    // the wrong record depending on load timing — that's a correctness bug, not a feature gap. Gate on it.
    function _surfaceConstructionLink(guid, label) {
      if (!elConstructionOpen) return;
      elConstructionOpen.style.display = 'none';
      elConstructionOpen.removeAttribute('href');
      try {
        var HL = (typeof HBALens !== 'undefined') ? HBALens : (typeof window !== 'undefined' ? window.HBALens : null);
        var spec = A._hbaTenancySpec;
        var whId = spec && spec.warehouse ? spec.warehouse.m_warehouse_id : null;
        if (!HL || !HL.erpLink || !HL.AD_WINDOWS || whId == null || !spec._governed) {
          console.log('[RP-TA] §CONSTRUCTION_LINK skip guid=' + guid + ' (HBA inactive, no compiled warehouse, or not yet governed — honest no-op)');
          return;
        }
        var url = HL.erpLink(HL.AD_WINDOWS.CONSTRUCTION, whId);
        elConstructionOpen.setAttribute('href', url);
        elConstructionOpen.style.display = 'inline-block';
        elConstructionOpen.title = 'Open ' + (A.buildingName || 'this building') + ' in iDempiere (Construction) — via ' + (label || guid);
        console.log('[RP-TA] §CONSTRUCTION_LINK guid=' + guid + ' warehouse=' + whId + ' url=' + url);
      } catch (e) { console.log('[RP-TA] §CONSTRUCTION_LINK err=' + e.message); }
    }
    // S226 §R2c.6 — Info panel strings through the AD_Message dictionary (English default = what this file printed before)
    function _it(k, d, r) { return (typeof window !== 'undefined' && typeof window._trl === 'function') ? window._trl(k, r || null, d) : d; }
    var _lastCost = null;   // last _showClassCost args — re-rendered on an in-place language switch (trl-ready)
    if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('trl-ready', function (e) {
      var box = document.getElementById('info-cost');
      if (e && e.detail && e.detail.inplace && _lastCost && box && box.style.display === 'block') _showClassCost.apply(null, _lastCost);
    });
    function _pct(planned, committed) { return planned > 0 ? Math.round((committed - planned) * 100 / planned) : 0; }
    function _showClassCost(ifcClass, matchCount, guid) {
      var box = document.getElementById('info-cost'); if (!box) return;
      _lastCost = [ifcClass, matchCount, guid];
      box.style.display = 'none';
      _foldClassTwin(ifcClass).then(function (t) {
        if (!t) { console.log('§ZOOM-COST skip — no twin for class="' + ifcClass + '"'); return; }
        var pj = t.project, pjPct = _pct(pj.planned, pj.committed);
        var html = '<div style="color:#4fc3f7;font-weight:bold;margin-bottom:3px">' + _it('info_cost_title', 'Cost variance') + ' <span style="font-size:9px;color:#888;font-weight:normal">' + _it('info_cost_records', '· from records') + '</span></div>';
        if (t.phase) {   // the committed actual lives at phase/control-account grain
          var phPct = _pct(t.phase.planned, t.phase.committed), over = t.phase.committed >= t.phase.planned;
          // §S7-GRAIN (W-S7-GRAIN): this figure is the WHOLE CLASS's line, not the picked element's own
          // cost — matchCount was already logged (§ZOOM-COST below) but never RENDERED, so a class figure
          // sitting next to the element's own Name/GUID rows could be misread as "what this item costs".
          // Naming the match count inline is what makes the grain visible on the panel itself.
          html += '<div><span class="label">' + ifcClass + ' <span style="font-size:9px;color:#888;font-weight:normal">(' +
            (matchCount || 0) + ' ' + (matchCount === 1 ? _it('info_match_one', 'match') : _it('info_match_many', 'matches')) + ')</span></span>: <span class="value">' +
            _money(t.line ? t.line.planned : 0) + ' ' + _it('info_planned', 'planned') + '</span></div>';
          html += '<div><span class="label">' + _it('info_phase', 'Phase') + ' ' + t.phase.name + '</span>: <span class="value">' + _money(t.phase.planned) + ' → ' + _money(t.phase.committed) +
            ' <b style="color:' + (over ? '#ff6b6b' : '#26a69a') + '">(' + (phPct >= 0 ? '+' : '') + phPct + '%)</b></span></div>';
        }
        html += '<div><span class="label">' + _it('info_project', 'Project') + ' ' + t.building + '</span>: <span class="value">' + _money(pj.planned) + ' → ' + _money(pj.committed) +
          ' <b style="color:' + (pj.committed >= pj.planned ? '#ff6b6b' : '#26a69a') + '">(' + (pjPct >= 0 ? '+' : '') + pjPct + '%)</b></span></div>';
        // "View at this moment" — freeze TM on the moment this thing is built. With a guid (a specific picked
        // element) → §360-IDENTITY tmJumpToElement (the EXACT item); else fall back to the class's phase window.
        var canElem = guid && typeof window.tmJumpToElement === 'function';
        var canPhase = t.phase && typeof window.tmJumpToPhase === 'function';
        if (canElem || canPhase) {
          html += '<div style="margin-top:6px"><button id="info-cost-tm" style="background:#1565c0;color:#fff;border:none;border-radius:4px;padding:4px 10px;font-size:11px;cursor:pointer">' + _it('info_view_moment', '⏱ View at this moment') + '</button></div>';
        }
        box.innerHTML = html;
        box.style.display = 'block';
        var ipnl = document.getElementById('info-panel'); if (ipnl) ipnl.style.display = 'block';
        var jb = document.getElementById('info-cost-tm');
        if (jb) jb.addEventListener('click', function (e) {
          e.stopPropagation();
          if (canElem) { console.log('§ZOOM-COST_JUMP_ELEM class="' + ifcClass + '" guid="' + guid + '"'); window.tmJumpToElement(guid); }
          else { console.log('§ZOOM-COST_JUMP class="' + ifcClass + '" phase="' + t.phase.name + '"'); window.tmJumpToPhase(t.phase.name); }
        });
        console.log('§ZOOM-COST class="' + ifcClass + '" matches=' + (matchCount || 0) + ' linePlanned=' + (t.line ? t.line.planned : 'n/a') +
          ' phase="' + (t.phase ? t.phase.name : '-') + '" phasePlanned=' + (t.phase ? t.phase.planned : '-') + ' phaseCommitted=' + (t.phase ? t.phase.committed : '-') +
          ' projPlanned=' + pj.planned + ' projCommitted=' + pj.committed + ' projPct=' + pjPct + '%');
      });
    }

    // ── S7 (TM_4D5D_VARIANCE_LANE §S7-DO item 2) — the persisted 4D construction window ────────────────────
    // Sibling of _showClassCost above: same #info-panel, same "read the twin, don't recompute" §3 doctrine,
    // same hidden-by-default/own-top-border pattern. The engine surface (schedule_read_4d.js windowForGuid,
    // §S7-DO item 1, PR #1732) already shipped; this is purely the render + wiring half, which is why it
    // lives beside _showClassCost rather than in a new module — two "fold a twin table into #info-panel"
    // blocks belong next to each other.
    //
    // §S7-GRAIN (load-bearing — read the spec section twice before touching this): the window is TASK
    // grain, not element grain. `task_elements` maps a guid to a TASK and the element inherits that task's
    // whole window — on Hospital that is 41 distinct windows over 63,415 elements, the biggest task ("MEP
    // Rough-in — Level 3") covering 9,545 of them. So the task's own NAME is ALWAYS rendered beside its
    // start->finish window; a bare date with no task name would misread as "this element is built on this
    // day", exactly the misreading §S7-GRAIN was corrected to prevent (W-S7-TASK-GRAIN).
    //
    // §S7-DATA-REALITY: most published buildings carry no schedule at all — the COMMON case, not an edge
    // case — so this function distinguishes two different misses (W-S7-GATE):
    //   no active schedule at all           -> box stays HIDDEN, same as _showClassCost's "no twin" branch
    //                                           above (nothing to say; matches the pill icon also being off)
    //   schedule exists, but THIS element    -> box renders ONE line stating that, rather than a blank box
    //   isn't in a dated task                   next to a pill that IS showing (blank-but-visible reads as
    //                                           broken, not as absent)
    function _show4DWindow(guid) {
      // §S7-OPEN (2026-09-14): the renderer MOVED to viewer/info_4d_panel.js so the plain 3D-canvas
      // click path (picking.js) can reach it too — find_erp_push.js lives inside APP.loadNavigate()'s
      // LAZY bundle, so until Find had been opened once this function did not exist and the headline
      // interaction rendered nothing. This is now a delegating seam, NOT a second copy: one renderer,
      // two call sites. If Info4DPanel is absent the block simply stays hidden, same honest no-op the
      // body used to perform itself.
      var P = global.Info4DPanel;   // the module-scope global (browser: window; node: globalThis) — NOT `window`, which does not exist headlessly
      if (!P || !P.render) {
        var box = document.getElementById('info-4d'); if (box) box.style.display = 'none';
        console.log('§4D_INFO_PANEL guid="' + guid + '" skip reason=info_4d_panel_absent');
        // MOBILE_PERF WO-5: no `return` here any more — a phone does not load info_4d_panel.js, and this early return also skipped the two blocks below (the drawing-set provenance and the "What this is" class help), so the Find info panel lost them there
      } else P.render(A, guid);
      try { if (global.InfoDxf2Bim) global.InfoDxf2Bim.render(A, guid); } catch (e) {}   // §L28: same pick, the drawing-set provenance block
      try { if (global.InfoClassHelp) global.InfoClassHelp.render(A, guid); } catch (e) { console.log('§CLASS_HELP_ERR ' + e.message); }   // VOCAB_MESSAGE_CATALOG §14.1: what this kind of element is
    }

    // BIM→Project: every › ERP push outcome gets audio + a clear status (user: "good practice — a status
    // message, with audio feedback; happy audio when it succeeds"). Reuses the SFX engine (window.__sfx,
    // rows in sfx.json — NOT hardcoded synth, the wh_walk/PRE-PINNED-FACT idiom). Silent if audio is off.
    function _pushSfx(id) {
      var sfx = window.__sfx, ok = !!(sfx && typeof sfx.play === 'function' && id);
      if (ok) { try { sfx.play(id); } catch (e) { ok = false; } }
      console.log('[RP-C] §PROJ_PUSH_AUDIO id=' + id + ' sfx=' + (ok ? 'played' : 'absent'));
    }
    function _pushReject(msg) { if (A.status) A.status.textContent = msg; _pushSfx('erp_reject'); }
    // §ZOOM-LINKBACK pure store rule (node-witnessed: viewer/tests/witness_zoom_linkback_node.js): Note = the pushed GUID set (union with earlier pushes), read by the ERP's Zoom Across on
    // Project LINES (§ZOOM-SAME-ITEM). The model db no longer rides in Description ('BIM src db=', removed by §8.10): it is the BIM_ViewerURL link below.
    function _linkBackStore(prevNote, set) {
      var gs = {};
      linkBackSet(prevNote).forEach(function (g) { gs[g] = 1; });
      set.forEach(function (g) { gs[g] = 1; });
      var keys = Object.keys(gs);
      return { note: keys.join(','), count: keys.length };
    }
    // §8.10 (bim-compiler prompts/BIM_OOTB_LEGACY_IDEMPIERE_INTEGRATION.md — W-BIM-LINK-KERNEL / W-BIM-LINK-LEGACY): the "BIM Model" link (C_Project.BIM_ViewerURL, display type URL) = THIS Viewer's
    // own address (origin + path of the viewer.html it runs) + ?db=<the model db's web address> + the model's identity (viewer/link_base.js; W-MODEL-IDENTITY). Absolute (legacy's Urlbox prepends http:// to a value without '://', Urlbox.java:106); no record id (not known
    // before the create). Pure: loc = a Location-like {origin, pathname}. null when there is no model db or no http(s) origin (nothing to link back to).
    //   id = {hash, name} or null. A model of this browser's own store has no web address: with an identity the link carries that alone, without one the store's address, which opens in this browser only.
    function _viewerLink(loc, dbUrl, id) {
      if (!loc || !dbUrl || !/^https?:/.test(String(loc.origin || ''))) return null;
      var q = []; if (!id || !/^import:/.test(dbUrl)) q.push('db=' + encodeURIComponent(dbUrl));
      if (id) q.push('dbhash=' + id.hash, 'dbname=' + encodeURIComponent(id.name));
      return String(loc.origin) + String(loc.pathname || '') + '?' + q.join('&');
    }
    // whose link stands on the project: one a push of ours wrote (it names an identity, this browser's store, or this very model) follows the newest push; any other is somebody's own and stays
    function _ourLink(had, dbUrl) { var q; try { q = new URL(had).searchParams; } catch (e) { return false; } return q.has('dbhash') || /^import:/.test(q.get('db') || '') || q.get('db') === dbUrl; }
    function _modelId() { return typeof A.lazy !== 'function' ? Promise.resolve(null) : A.lazy('linkbase').then(function () { return global.LinkBase.of(A); }).catch(function (e) { console.log('[RP-C] §BIM_LINK_ID_ERR ' + (e && e.message)); return null; }); }
    // ── §PROJ_PUSH_LEGACY (bim-compiler prompts/BIM_OOTB_LEGACY_IDEMPIERE_INTEGRATION.md §8.6 SPEC P5) ──────────────────────────────────────────────────────────────────
    // After the LOCAL fold succeeds, push the SAME Project Order (planFromDb over the same store) to the real iDempiere the viewer came from (A.LEGACY_ERP — config.js) through the
    // plugin's BIMOOTB_* service types, with erp_rest_push.js pushProjectOrder (the proven node path). Stock web services take user + password on EVERY call (no token:
    // AbstractService.java:118-121 Login.getClients(user, pass, …)), so the password is asked ONCE per tab and held in the closure variable _erpPass below — never localStorage / IndexedDB /
    // URL / DOM-after-close / log (every logged string passes _scrub). A failed push (a refused login included) clears it, so the next push asks again.
    var _erpPass = null, _erpIdent = null;
    function _scrub(m) { m = String(m == null ? '' : m); return _erpPass ? m.split(_erpPass).join('***') : m; }
    // The small password dialog. Resolves {user,pass,clientId,roleId,orgId,warehouseId} or null (cancelled). `ask.prefill` = the non-secret context from the URL params
    // (readonly when given, editable when absent). Injectable as D.askErpLogin (the witness stubs it); this DOM version is the shipped default.
    function _askLoginDom(ask) {
      return new Promise(function (resolve) {
        if (typeof document === 'undefined') { resolve(null); return; }
        var pf = ask.prefill || {}, fields = [['user', 'User', pf.user], ['clientId', 'Client ID', pf.clientId], ['roleId', 'Role ID', pf.roleId], ['orgId', 'Org ID', pf.orgId], ['warehouseId', 'Warehouse ID', pf.warehouseId]];
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:center;justify-content:center;font:13px sans-serif';
        var box = document.createElement('form'); box.autocomplete = 'off';
        box.style.cssText = 'background:#1e2530;color:#eee;padding:16px 18px;border-radius:8px;min-width:300px;box-shadow:0 4px 24px #000a';
        var h = document.createElement('div'); h.textContent = 'Sign in to iDempiere (' + (ask.base || '') + ')'; h.style.cssText = 'font-weight:bold;margin-bottom:8px'; box.appendChild(h);
        if (ask.error) { var er = document.createElement('div'); er.textContent = ask.error; er.style.cssText = 'color:#ff8a80;margin-bottom:8px'; box.appendChild(er); }
        var inputs = {};
        fields.forEach(function (f) {
          var row = document.createElement('label'); row.style.cssText = 'display:flex;justify-content:space-between;gap:8px;margin:3px 0'; row.textContent = f[1];
          var inp = document.createElement('input'); inp.type = 'text'; inp.value = f[2] == null ? '' : f[2]; if (f[2] != null && f[2] !== '') inp.readOnly = true;
          inp.style.cssText = 'width:150px;background:#0f141b;color:#eee;border:1px solid #445;padding:2px 4px'; row.appendChild(inp); box.appendChild(row); inputs[f[0]] = inp;
        });
        var prow = document.createElement('label'); prow.style.cssText = 'display:flex;justify-content:space-between;gap:8px;margin:3px 0'; prow.textContent = 'Password';
        var pw = document.createElement('input'); pw.type = 'password'; pw.autocomplete = 'current-password'; pw.style.cssText = 'width:150px;background:#0f141b;color:#eee;border:1px solid #445;padding:2px 4px';
        prow.appendChild(pw); box.appendChild(prow);
        var bt = document.createElement('div'); bt.style.cssText = 'margin-top:10px;text-align:right';
        var ok = document.createElement('button'); ok.type = 'submit'; ok.textContent = 'Push'; var no = document.createElement('button'); no.type = 'button'; no.textContent = 'Cancel'; no.style.marginRight = '6px';
        bt.appendChild(no); bt.appendChild(ok); box.appendChild(bt); ov.appendChild(box); document.body.appendChild(ov);
        function done(v) { pw.value = ''; if (ov.parentNode) ov.parentNode.removeChild(ov); resolve(v); }
        no.onclick = function () { done(null); };
        box.onsubmit = function (e) { e.preventDefault(); done(pw.value ? { user: inputs.user.value.trim(), pass: pw.value, clientId: +inputs.clientId.value, roleId: +inputs.roleId.value, orgId: +inputs.orgId.value, warehouseId: +inputs.warehouseId.value } : null); };
        (inputs.user.readOnly ? pw : inputs.user).focus();
      });
    }
    function _legacyTarget() {
      if (A.LEGACY_ERP !== undefined) return A.LEGACY_ERP;
      return (global.ErpPushPlan && global.ErpPushPlan.legacyTarget && global.location) ? global.ErpPushPlan.legacyTarget(global.location) : null;
    }
    // returns a promise; never throws (additive — the local fold already succeeded and stays).
    function _pushLegacy(db, building) {
      var tgt = _legacyTarget();
      if (!tgt || !tgt.base) { console.log('[RP-C] §PROJ_PUSH_LEGACY skip=no-target'); return Promise.resolve(null); }
      var PL = global.ErpPushPlan, RP = global.ErpRestPush;
      if (!PL || !RP) { console.log('[RP-C] §PROJ_PUSH_LEGACY_ERR base=' + tgt.base + ' reason=module-absent plan=' + !!PL + ' rest=' + !!RP); return Promise.resolve(null); }
      var built;
      try { built = PL.planFromDb(db, building); } catch (e) { console.log('[RP-C] §PROJ_PUSH_LEGACY_ERR base=' + tgt.base + ' reason=plan ' + _scrub(e.message)); return Promise.resolve(null); }
      if (!built.plan) { console.log('[RP-C] §PROJ_PUSH_LEGACY_ERR base=' + tgt.base + ' reason=no-local-project project="' + building + '"'); return Promise.resolve(null); }
      built.notes.forEach(function (n) { console.log('[RP-C] §PROJ_PUSH_LEGACY_NOTE uu-not-uuid dropped ' + n); });
      var plan = built.plan;
      var login = _erpPass && _erpIdent ? Promise.resolve(null) : Promise.resolve((D.askErpLogin || _askLoginDom)({ base: tgt.base, prefill: A.LEGACY_ERP_CTX || {}, error: null }));
      return login.then(function (got) {
        if (got) { _erpPass = got.pass; _erpIdent = { user: got.user, clientId: got.clientId, roleId: got.roleId, orgId: got.orgId, warehouseId: got.warehouseId }; }
        if (!_erpPass || !_erpIdent) { _erpPass = null; _erpIdent = null; console.log('[RP-C] §PROJ_PUSH_LEGACY skip=no-credentials base=' + tgt.base); return null; }
        if (A.status) A.status.textContent = 'Pushing Project Order to iDempiere…';
        var cfg = { baseUrl: tgt.base, serviceTypes: PL.bimootbServiceTypes(),
          onProgress: function (done, total) { if (A.status && total >= 50 && done % 25 === 0) A.status.textContent = 'iDempiere: ' + done.toLocaleString('en') + ' of ' + total.toLocaleString('en') + ' lines'; },
          unionValue: function (prev, val) { return _linkBackStore(prev, String(val).split(',').filter(Boolean)).note; },   // WO-11: legacy merges its Note by the Kernel's own rule (_linkBackStore, one owner)
          login: { user: _erpIdent.user, pass: _erpPass, lang: 'en_US', clientId: _erpIdent.clientId, roleId: _erpIdent.roleId, orgId: _erpIdent.orgId, warehouseId: _erpIdent.warehouseId, stage: 0 } };
        return RP.pushProjectOrder(cfg, plan).then(function (r) {
          console.log('[RP-C] §PROJ_PUSH_LEGACY base=' + tgt.base + ' project="' + building + '" projectId=' + r.projectId + ' created=' + JSON.stringify(r.created));
          // the fields of its own window this iDempiere did not take (an earlier plugin): Generate PO will ask for them, so the person is told now
          var left = (r.without || []).map(function (c) { var f = plan.fields.filter(function (x) { return x.column === c; })[0]; return f ? f.soft : c; });
          if (A.status) A.status.textContent = 'iDempiere Project #' + r.projectId + ' · created ' + JSON.stringify(r.created) + (left.length ? ' · fill in there before Generate PO: ' + left.join(', ') : '') + _thereText(r.there);
          // bim-compiler prompts/FILM_UAT_GUIDE.md §5.18 L3: after a legacy push, "open ↗" opens THAT iDempiere's Project, not the browser ERP (which a /bimootb bundle does not carry):
          // its WebUI zoom by URL (AdempiereWebUI.processParameters: Action=Zoom&TableName&Record_ID), the same link the CAPEX dashboard's ERP ↗ uses (capex/dash.js legacyUi).
          if (r.projectId != null) {
            var lurl = String(tgt.base).replace(/\/+$/, '') + '/webui/index.zul?Action=Zoom&TableName=C_Project&Record_ID=' + encodeURIComponent(r.projectId);
            _showOrderLink(building, r.projectId, lurl, 'legacy', 'open it in iDempiere');
            console.log('[RP-C] §PROJ_PUSH_LINK_LEGACY project=' + r.projectId + ' url=' + lurl);
          }
          return r;
        });
      }).catch(function (e) {
        var msg = _scrub(e && e.message);
        console.log('[RP-C] §PROJ_PUSH_LEGACY_ERR base=' + tgt.base + ' project="' + building + '" error=' + msg + ' password=forgotten');
        _erpPass = null; _erpIdent = null;   // a refused login (or any failed push) forgets the password: the next push asks again
        _pushReject('iDempiere push failed: ' + msg.slice(0, 160));
        return null;
      });
    }
    // what became of the lines that stood in iDempiere before this push (erp_rest_push.js): only what a person must know
    function _thereText(t) {
      var n = function (k, one, many) { return t[k] ? ' · ' + t[k] + (t[k] === 1 ? one : many) : ''; };
      return !t ? '' : n('changed', ' line changed there', ' lines changed there') + n('ordered', ' line is ordered there and keeps its quantity', ' lines are ordered there and keep their quantity') +
        n('differ', ' line stands there with another quantity or price', ' lines stand there with another quantity or price') + n('extra', ' line there is not in this selection', ' lines there are not in this selection');
    }
    // pushBasis(set): the rows the push folds (bim-compiler prompts/CLI_ERP_IVR.md §32 F1) — ONE place, used by the push and by the Find bar's cost.
    // the programme the viewer already holds (prompts/CAPEX_DASHBOARD.md §5.5 R1-f): the active schedule in the building db, if any — the order then carries the
    // Gantt's own dates, one task per bar, rows split per bar; none → the fold writes no dates (NO_4D_SCHEDULE). Never a computed schedule.
    // Elements that state their own steps (common/work_steps.js, bim-compiler prompts/datacentre_cabling.md §B7.3) are ordered step by step, in a project of their own beside the building's:
    //   picked alone, `own` is its name; picked with others they are left out of the building's project and counted (`apart`), so nothing is ordered twice.
    function _discLabel(d) { return typeof global.friendlyDisc === 'function' ? global.friendlyDisc(d) : d; }
    function _ownSteps(set) {
      var W = global.WorkSteps, s = W && A.db && set && set.size ? W.split(A.db, Array.from(set)) : null;
      return s && { steps: s.steps, rest: s.rest, W: W };
    }
    function _ownLabel(set) { var st = _ownSteps(set); return st && !st.rest.length ? st.W.priced(A.db, st.steps, {}, _discLabel).label : null; }
    // C_Project.Value holds 40 characters; legacy cuts a longer one without a word (PO.java:1078) and the next push would not find it: the building's part gives way,
    //   and ends in a mark of its whole name: two buildings whose names begin alike would else share one project, and the second would replace the first one's lines
    function _projectOf(own) {
      var end = own ? ' · ' + own : ''; if (!end) return A.activeBuilding;
      var b = String(A.activeBuilding), room = Math.max(6, 40 - end.length), h = 0;
      if (b.length > room) { for (var i = 0; i < b.length; i++) h = (h * 31 + b.charCodeAt(i)) >>> 0; b = b.slice(0, room - 5) + '~' + ('000' + h.toString(36)).slice(-4); }
      return b + end;
    }
    function _pushBasis(set, opts) {
      var PF = global.ProjFold, sched4D = null, st = _ownSteps(set), apart = null;
      if (st) {
        var sp = st.W.priced(A.db, st.steps, global.RATES || {}, _discLabel);
        if (!st.rest.length) return { sched4D: sp.schedule, priced: { capped: false, elements: sp.elements, rows: sp.rows, parts: sp.schedule.tasks.length }, own: sp.label };
        apart = { n: sp.elements, label: sp.label }; set = new Set(st.rest);
      }
      try { sched4D = (PF && PF.scheduleFromDb && A.db) ? PF.scheduleFromDb(A.db, global._4dTemplate || null, global.ScheduleAuthor) : null; } catch (e) { sched4D = null; console.log('[RP-C] §PROJ_PUSH_SCHEDULE_ERR ' + e.message); }
      if (_CENTS_BREAK === 'nosplit') sched4D = null;   // W-FIND-CENTS falsifier: the bar ignores the schedule (must FAIL B2)
      var priced = D.selectionPriced(set, opts);   // the whole selection first: keeps _selectionPriced's size cap (a capped result is refused below, as before)
      if (sched4D && priced && !priced.capped && priced.rows.length)
        priced = PF.pricedPerTask(Array.from(set), sched4D, function (sub) { return D.selectionPriced(new Set(sub), opts); });
      return { sched4D: sched4D, priced: priced, apart: apart };
    }
    // elements whose rate is not set (row.unpriced: a civil discipline or a class whose rate row states no price): billed 0, and said wherever their cost is
    //   an element ordered step by step has several rows and counts once
    function _notSet(rows) { var seen = {}; return rows.reduce(function (s, r) { if (!r.unpriced) return s; if (r.item == null) return s + r.count; if (seen[r.guids[0]]) return s; seen[r.guids[0]] = 1; return s + 1; }, 0); }
    // basisAmount(set): what the push would post for this selection — ProjFold.lineAmounts over the push's own rows (§32 F1); null = nothing to price; capped = too large
    function _basisAmount(set, opts) {
      var PF = global.ProjFold; if (!PF || !PF.lineAmounts || !set || !set.size) return null;
      var b = _pushBasis(set, opts), p = b.priced; if (!p) return null;
      if (p.capped) return { capped: true, elements: p.elements };
      var notSet = _notSet(p.rows);
      if (_CENTS_BREAK === 'introws') return { capped: false, elements: p.elements, totalExact: String(p.rows.reduce(function (s, r) { return s + r.cost; }, 0)), lines: p.rows.length, tasks: b.sched4D ? b.sched4D.tasks.length : 0 };   // falsifier: the old whole units per row (must FAIL B1, B3)
      var LA = PF.lineAmounts(p.rows);
      // detail: the lines summed per product (a class's lines across 4D tasks, a step's across its tags), exact — what Ask's Details table lists
      var dBy = {}, dOrder = [], unpriced = {}, ZERO = _BD().ZERO;
      LA.lines.forEach(function (l) {
        var d = dBy[l.product]; if (!d) { d = dBy[l.product] = { cls: l.product, unit: l.rows[0].unit, rate: l.rate, qty: 0, amount: ZERO }; dOrder.push(l.product); }
        d.qty += l.qty; d.amount = d.amount.add(l.amount);
      });
      p.rows.forEach(function (r) { var k = r.product ? r.product.value : r.cls; if (!r.rate) unpriced[k] = (unpriced[k] || 0) + r.count; });   // a class billed at rate 0 (the pack lists none, or lists 0) is named, never guessed at
      return { capped: false, elements: p.elements, notSet: notSet, apart: b.apart || null, totalExact: LA.total.toString(), lines: LA.lines.length, tasks: b.sched4D ? b.sched4D.tasks.length : 0,
        detail: dOrder.map(function (k) { var d = dBy[k]; return { cls: d.cls, unit: d.unit, rate: d.rate, qty: Math.round(d.qty * 1000) / 1000, amount: d.amount.toString() }; }), unpriced: unpriced };
    }
    // the order currency's precision (C_Currency.StdPrecision), found as the fold finds the currency (ISO_Code, else CurSymbol: 'RM' -> MYR), read once from the ERP db the push opens; null = not known yet / not found
    var _precOf = {};
    function _precision(code) {
      if (code in _precOf) return Promise.resolve(_precOf[code]);
      return _ensureErpDb().then(function (db) {
        var p = null; try { var r = db ? db.exec('SELECT StdPrecision FROM C_Currency WHERE ISO_Code=? OR CurSymbol=? ORDER BY (ISO_Code=?) DESC, C_Currency_ID LIMIT 1', [code, code, code]) : []; if (r.length && r[0].values.length && r[0].values[0][0] != null) p = Number(r[0].values[0][0]); } catch (e) { p = null; }
        if (db) _precOf[code] = p; return p;
      });
    }
    // the bar's text: every digit when the precision is not known; else HALF_UP at it, with thousands separators (en: 1,054,482.23)
    function _centsText(cur, exact, prec) {
      var s = String(exact), BD = _BD();
      if (prec != null && BD) s = BD.of(s).setScale(prec, BD.RoundingMode.HALF_UP).toString();
      var m = /^(-?)(\d+)(\.\d+)?$/.exec(s); if (!m) return cur + ' ' + s;
      return cur + ' ' + m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (m[3] || '');
    }
    function _pushToErpNow() {
      var set = D.getLastSelSet();
      if (!set || !set.size) { _pushReject('Select something to push to ERP'); return; }
      if (!window.ProjFold) { _pushReject('ERP push engine not loaded'); console.log('[RP-C] §PROJ_PUSH_DEFER ProjFold absent'); return; }
      var basis = _pushBasis(set), sched4D = basis.sched4D, priced = basis.priced, building = _projectOf(basis.own), apart = basis.apart;
      if (apart) console.log('[RP-C] §PROJ_PUSH_APART n=' + apart.n + ' label="' + apart.label + '"');
      var apartText = apart ? ' · ' + apart.n + ' ' + apart.label + ' items are ordered apart: pick ' + apart.label + ' alone' : '';
      if (apart) { set = new Set(_ownSteps(set).rest); }   // the project's Note holds what its lines hold
      console.log('[RP-C] §PROJ_PUSH_SCHEDULE ' + (sched4D ? 'from=' + sched4D.source + ' tasks=' + sched4D.tasks.length + ' start=' + sched4D.start + ' parts=' + (priced && priced.parts) : 'none → NO_4D_SCHEDULE'));
      // no priced rows = nothing costable (e.g. a single element, or an old-schema model whose transforms
      // carry no bbox sizes). Say so + a low cue, instead of looking like the push silently did nothing.
      if (!priced || !priced.rows.length) { _pushReject('Nothing costable in selection — pick a type/storey group (this model may lack element sizes)'); console.log('[RP-C] §PROJ_PUSH_DEFER no priced rows (elements=' + (priced ? priced.elements : 0) + ')'); return; }
      if (A.status) A.status.textContent = 'Folding Project Order…';
      return Promise.all([_ensureErpDb(true), _modelId()]).then(function (got) {
        var db = got[0], modelId = got[1];
        if (!db) {
          if (_erpDbWhy === 'missing-offline') { _pushReject(ERP_OFFLINE_LINE); if (A.talkSay) A.talkSay(ERP_OFFLINE_LINE); console.log('[RP-C] §PROJ_PUSH_DEFER no ERP db (offline, not on this device)'); return; }
          _pushReject('ERP db unavailable for push'); console.log('[RP-C] §PROJ_PUSH_DEFER no ERP db'); return;
        }
        var opts = {
          seqRules: window.SEQUENCE_RULES || {}, schedule: sched4D,
          hierarchy: window.IFC_SCHEMA_HIERARCHY || {},
          packCurrencyISO: D.cur(), now: (function () { try { return new Date().toISOString().replace('T', ' ').slice(0, 19); } catch (e) { return '2026-01-01 00:00:00'; } })()
        };
        var r = window.ProjFold.foldProjectOrder(db, building, priced.rows, opts);
        console.log('[RP-C] §PROJ_PUSH project="' + building + '" scope="' + D.getLastSelLabel() + '" phases=+' + r.created.phases +
          ' tasks=+' + r.created.tasks + ' lines=+' + r.created.lines + ' products=+' + r.created.products +
          ' order=' + (r.orderId || '-') + ' plannedAmt=' + r.plannedAmt +
          ' notes=' + ((r.notes || []).length ? JSON.stringify(r.notes.map(function (n) { return String(n).slice(0, 160); })) : '-'));   // 2026-11-25 SPEC claim 7 (prompts/CAPEX_DASHBOARD.md): the fold's notes (NO_CONV_RATE, CUR_FALLBACK, ...) were set and never printed
        // refused (proj_fold.js: lines already ordered, or material issued): nothing was written, so nothing is stored, sent on or called a success; the person is told why
        if (r.version && r.version.state === 'refused') {
          var no = r.version.refused, why = [];
          if (no.ordered) why.push(no.ordered + (no.ordered === 1 ? ' line is' : ' lines are') + ' already ordered');
          if (no.issued) why.push(no.issued + (no.issued === 1 ? ' issue is' : ' issues are') + ' already booked on it');
          console.log('[RP-C] §PROJ_PUSH_REFUSED project=' + r.projectId + ' ordered=' + no.ordered + ' issued=' + no.issued);
          _pushReject('Project Order not changed: ' + why.join(' and ') + '.'); return;
        }
        // The order links back to its source. §8.10: BIM_ViewerURL = the "BIM Model" link field (ours follows the newest push, somebody else's stays: _ourLink); the legacy push carries the SAME stored
        // value (erp_push_plan.planFromDb). §ZOOM-LINKBACK: Note = the pushed GUID set (union with earlier pushes), read by Zoom Across on Project lines (§ZOOM-SAME-ITEM).
        try {
          if (r.projectId != null) {
            var _cur = db.exec("SELECT Note FROM C_Project WHERE C_Project_ID=?", [r.projectId]);
            var _was = (_cur.length && _cur[0].values[0][0]) ? String(_cur[0].values[0][0]) : '';
            // a project of elements that state their steps: every line names its own element (proj_fold.js lineKey), so the Note is left to a person; the ids an earlier push put there go (W-WORK-STEPS S18)
            var _lb = !basis.own ? _linkBackStore(_was, set) : { note: linkBackSet(_was).some(function (g) { return set.has(g); }) ? null : _was || null, count: 0 };
            DictSave.update(db, 'C_Project', { Note: _lb.note }, { C_Project_ID: r.projectId });
            console.log('[RP-C] §ZOOM_LINKBACK_STORE project=' + r.projectId + ' guids=' + _lb.count);
            var _link = _viewerLink(D.viewerLocation || global.location, A.DB_URL, modelId), _had = null;
            try { var _h = db.exec("SELECT BIM_ViewerURL FROM C_Project WHERE C_Project_ID=?", [r.projectId]); _had = (_h.length && _h[0].values[0][0]) ? String(_h[0].values[0][0]) : null; } catch (eh) { _had = undefined; }
            if (_had === undefined) console.log('[RP-C] §BIM_LINK_STORE_ERR project=' + r.projectId + ' reason=no-column (ad_bim_link_overlay.js not applied to the store)');
            else if (_had && (_had === _link || !_link || !_ourLink(_had, A.DB_URL))) console.log('[RP-C] §BIM_LINK_STORE project=' + r.projectId + ' kept=existing url=' + _had);
            else if (!_link) console.log('[RP-C] §BIM_LINK_STORE project=' + r.projectId + ' skip=no-link db=' + (A.DB_URL || '-'));
            else { db.run("UPDATE C_Project SET BIM_ViewerURL=? WHERE C_Project_ID=?", [_link, r.projectId]); console.log('[RP-C] §BIM_LINK_STORE project=' + r.projectId + (_had ? ' replaced' : ' written') + ' url=' + _link); }
          }
        } catch (e) { console.log('[RP-C] §ZOOM_LINKBACK_ERR ' + e.message); }
        // §F9 — when BlueFuture is engaged, route the pushed Project Order onto the active blue branch
        // (op-log + projection tag) so it's a speculative UNOFFICIAL draft, invisible to official chrome
        // until accepted on the timeline. No-op in the plain viewer (BlueFuture/BlueFold absent → white push).
        try {
          var _bf = window.BlueFuture, _bfold = window.BlueFold;
          if (_bf && _bfold && _bf.isBlue && _bf.isBlue() && r.created.projects) {
            var _br = _bf.branchId ? _bf.branchId() : (_bf.readBranch && _bf.readBranch());
            var _tags = [{ table: 'C_Project', idCol: 'C_Project_ID', id: r.projectId }];
            if (r.orderId) _tags.push({ table: 'C_Order', idCol: 'C_Order_ID', id: r.orderId });
            _bfold.commitBlue(db, _br, [{ op_type: 'PROJECT_FOLD', output_guid: String(r.projectId), params: { building: building, plannedAmt: String(r.plannedAmt) } }], _tags)
              .then(function (b) { console.log('[RP-C] §PROJ_PUSH_BLUE branch=' + _br + ' ok=' + (b && b.ok) + ' ops=' + JSON.stringify(b && b.opIds) + ' (speculative — invisible to official chrome)'); });
          }
        } catch (e) { console.log('[RP-C] §PROJ_PUSH_BLUE_ERR ' + e.message); }
        // §F4 — the PM control readout (contract sum + EVM) on the freshly folded project.
        var ctrl = null;
        if (window.ProjControl && r.projectId) {
          try {
            ctrl = window.ProjControl.projectControl(db, r.projectId);
            console.log('[RP-C] §PROJ_CONTROL project="' + building + '" original=' + ctrl.contract.original +
              ' approvedVOs=' + ctrl.contract.approvedVOs + ' revised=' + ctrl.contract.revised +
              ' bac=' + ctrl.evm.bac + ' pv=' + ctrl.evm.pv + ' ev=' + ctrl.evm.ev + ' ac=' + ctrl.evm.ac +
              ' cv=' + ctrl.evm.cv + ' sv=' + ctrl.evm.sv + ' cpi=' + ctrl.evm.cpi + ' spi=' + ctrl.evm.spi +
              ' %complete=' + ctrl.evm.percentComplete + (ctrl.note ? ' note="' + ctrl.note + '"' : ''));
          } catch (e) { console.log('[RP-C] §PROJ_CONTROL_ERR ' + e.message); }
        }
        return _persistErpDb(db).then(function (ok) {
          console.log('[RP-C] §PROJ_PUSH_PERSIST opfs=' + ok + ' store=bim_project_orders.db');
          var revised = ctrl ? Number(ctrl.contract.revised) : Number(r.plannedAmt), notSet = _notSet(priced.rows), told = (notSet ? ' · rate not set for ' + notSet + ' elements' : '') + apartText;   // said after the answer of the real iDempiere too, which writes the status anew
          if (A.status) A.status.textContent = 'Project Order: ' + r.created.lines + ' lines · contract ' + D.cur() + ' ' +
            revised.toLocaleString(undefined, { maximumFractionDigits: 0 }) + told + (ok ? ' (saved)' : '');
          // BIM→Project (find-erp-deeplink): surface the created record's deep-link at the ERP spot. The OPFS
          // store above is overlaid onto GardenWorld at iDempiere boot (bim_orders_overlay.js), so this URL
          // lands on the real C_Project (window 130) AFTER the standard GW login (role/access kept by design).
          if (r && r.projectId != null) {
            var url = '../erp/idempiere.html?client=garden&window=130&record=' + encodeURIComponent(r.projectId);
            _showOrderLink(building, r.projectId, url, 'kernel', 'open it');
            _pushSfx('erp_pushed');   // happy chime — Project Order folded + deep-link ready
            console.log('[RP-C] §PROJ_PUSH_LINK project=' + r.projectId + ' order=' + (r.orderId || '-') + ' url=' + url);
          }
          return _pushLegacy(db, building).then(function (sent) { if (sent && told && A.status) A.status.textContent += told; return sent; });   // §8.6 P5: the local fold is done and persisted — now the real iDempiere (if there is a target)
        });
      }).catch(function (e) { _pushReject('Project Order push failed: ' + (e && e.message)); console.log('[RP-C] §PROJ_PUSH_ERR ' + (e && e.stack || e)); });
    }

    // › ERP: when the selection's model already has a linked Project Order (_linked, above) ask "Push again?" first; Cancel = nothing runs, Push again = _pushToErpNow unchanged.
    // ONE place for both routes: the legacy iDempiere push is the tail of _pushToErpNow.
    function _pushToErp() {
      var set = D.getLastSelSet(), building = _projectOf(_ownLabel(set)), lk = _linked[building];
      if (!set || !set.size || !lk) return _pushToErpNow();
      console.log('[RP-C] §PROJ_PUSH_AGAIN_ASK project=' + lk.id + ' model="' + building + '" route=' + lk.route);
      return Promise.resolve((D.askPushAgain || _askPushAgainDom)({ label: building + ' #' + lk.id, project: lk.id, route: lk.route })).then(function (yes) {
        console.log('[RP-C] §PROJ_PUSH_AGAIN answer=' + (yes ? 'push' : 'cancel') + ' project=' + lk.id);
        return yes ? _pushToErpNow() : undefined;
      });
    }

    return { ensureErpDb: _ensureErpDb, persistErpDb: _persistErpDb, money: _money,
             foldClassTwin: _foldClassTwin, surfaceExistingOrder: _surfaceExistingOrder,
             surfaceConstructionLink: _surfaceConstructionLink, showClassCost: _showClassCost,
             show4DWindow: _show4DWindow, pushToErp: _pushToErp, pushLegacy: _pushLegacy,
             pushBasis: _pushBasis, basisAmount: _basisAmount, precision: _precision, centsText: _centsText, viewerLink: _viewerLink,
             precisionNow: function (code) { return code in _precOf ? _precOf[code] : undefined; } };
  }

  var API = { create: create, linkBackSet: linkBackSet };
  global.FindErpPush = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
