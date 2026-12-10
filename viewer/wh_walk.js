// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/**
 * wh_walk.js — SPATIAL PICKING §S-3/§S-4/§S-5: the warehouse pick WALK lens.
 *   Spec: docs/SPATIAL_PICKING_SPEC.md (bim-compiler) — Witnesses: W-WH-WALK / W-WH-SCAN / W-WH-COMPLETE.
 *
 * DUMB TERMINAL by construction (the pos_lens.js anti-fat-client rule): this file renders a strip,
 * flies the camera, and SENDS. TWO sources: a PICK MISSION (the Inventory Move HQ drafted in the ERP; the
 * route is HQ's, WHRoute.missionSteps; the phone writes no stock and no ledger op, it ends in ONE pick
 * report that HQ applies through the ERP's own Complete: viewer/mission_processor.js A.applyPickReport)
 * and a POS shipment (§S-2b: every confirmed scan is ONE annotate group through KernelOps.commitGroup,
 * completion is POSCore.completeShipmentOps, on-hand truth is the ERPEngine.qtyOnHand fold OF THE OP LOG).
 * No inventory logic lives here.
 *
 * DATA-GATED (the pos-pill showWhen precedent): the pill lights ONLY when the loaded model carries
 * locator-GUID bins (m_bom_line BIN rows + IfcBuildingElementProxy bins whose guid == m_locator_id —
 * the §S-1 compile stamps both). Any other building → the pill stays off the bar; the code is inert.
 *
 * Depth model (FIND_LENS, navigate_find.js verbatim idiom): rest ghosted (x-ray dim 0.1) · current
 * RACK solid overlay · TARGET BIN bright (the _highlightGuids InstancedMesh material) + camera flown
 * to it (the §NAV_FIND_SELECT animFly easing).
 *
 * Scan (§S-4): the ONE reader viewer/anchor_read.js (camera QR + Web NFC; was its own BarcodeDetector +
 * getUserMedia loop, deleted 2026-12-09 SITE STREAM item 2) + HONEST typed-locator fallback. Wrong bin
 * REFUSES through ONE gate shared by camera and keyboard.
 */
'use strict';
(function () {
  var A = null;                 // window.APP, resolved at init poll
  var W = {                     // lens state
    gate: false, open: false, steps: [], idx: 0, doc: null, lines: [],
    erpDb: null, opDb: null, tree: null, names: {}, locVal: {}, done: [], flyAnim: null, mission: null, ms: null,
    locBoxes: [], xrayWasOff: false, qr: { cam: null, nfc: null, scanning: false }
  };
  window.WHWalk = { _state: W };

  function log(s) { console.log('§WH ' + s); }
  function tl(key, repl, dflt) { return typeof window._trl === 'function' ? window._trl(key, repl, dflt) : Object.keys(repl || {}).reduce(function (x, k) { return x.replace('{' + k + '}', repl[k]); }, dflt); }
  function say(t) { if (A && A.status) A.status.textContent = t; }

  // §C-6 audio feedback — affirmative warehouse actions only (bin confirm / qty confirm / skip). The ids
  // resolve from sfx.json ui_sounds (PRE-PINNED FACT 2: rows added there, NOT hardcoded synth here); an
  // absent id plays nothing (sfx.js _playRow guards !row). Real global is window.__sfx (sfx.js public API).
  var _SFX_ID = { confirm: 'wh_confirm', qty: 'wh_qty', skip: 'wh_skip' };
  function _sfx(event) {
    var id = _SFX_ID[event];
    var sfx = window.__sfx;
    var ok = !!(sfx && typeof sfx.play === 'function' && id);
    if (ok) { try { sfx.play(id); } catch (e) { ok = false; } }
    console.log('§WH_AUDIO event=' + event + ' sfx=' + (ok ? 'played' : 'absent'));
  }

  // ── SHARD (prompts/NLP_GUIDED_CATEGORIES.md "SHARD", owner 2026-12-09): this file is the lazy row `warehouse` (viewer/main.js), loaded only when its walk can happen (the pill's tap, a pick
  //   mission, the Menu's yes). The data gate that shows the pill is boot's (viewer/panels.js §WH_GATE, ONE query); the row's init hands over the app and that gate. The §C-1 auto-engage at load is gone:
  //   it would load the shard on every warehouse page before anyone asked (SHARD S2: "page ready -> the pill shown, the shard NOT yet requested").
  window.WHWalk.init = function (app) {
    A = app; W.gate = !!(app && app._whGate);
    log('INIT gate=' + (W.gate ? 'on' : 'off') + ' (the boot gate\'s answer, no second query)');
  };

  // ── lazy deps: engine UMDs + the ERP seed (never on the viewer's critical path) ──
  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = function () { bad(new Error('load fail ' + src)); };
      document.head.appendChild(s);
    });
  }
  async function ensureDeps() {
    if (W.mission) return;   // PICK AS A MISSION: the phone only walks and reports - no engine, no seed, no op log of its own
    if (!window.ERPEngine) await loadScript('../erp/erp_engine.js?v=d0e42b82');
    if (!window.AdDocFsm) await loadScript('../erp/ad_docfsm.js?v=1cb0f9df');
    // §S-2b POS-shipment route deps: BigDecimal BEFORE pos_core (its UMD factory reads root.BigDecimal)
    if (!window.BigDecimal) await loadScript('../erp/bigdecimal.js?v=5a328efd');
    if (!window.POSCore) await loadScript('../erp/pos_core.js?v=e0009850');
    if (!window.InOutConfirm) await loadScript('../erp/inout_confirm.js?v=772e9d7b');
    if (!W.erpDb) {
      var buf = new Uint8Array(await APP.cachedFetch('../erp/ad_seed.db'));
      W.erpDb = new A._SQL.Database(buf);
      log('SEED loaded bytes=' + buf.length);
    }
    if (!W.opDb) W.opDb = new A._SQL.Database();   // the walk's op log (kernel hash-chained)
  }
  // tiny b3-style shim over sql.js (lowercased keys — what AdDocFsm.dispatchFor expects)
  function b3(db) {
    function row(stmt, args) {
      var st = db.prepare(stmt); st.bind(args || []);
      var out = null;
      if (st.step()) { var o = st.getAsObject(), lo = {}; Object.keys(o).forEach(function (k) { lo[k.toLowerCase()] = o[k]; }); out = lo; }
      st.free(); return out;
    }
    function all(stmt, args) {
      var st = db.prepare(stmt); st.bind(args || []);
      var out = [];
      while (st.step()) { var o = st.getAsObject(), lo = {}; Object.keys(o).forEach(function (k) { lo[k.toLowerCase()] = o[k]; }); out.push(lo); }
      st.free(); return out;
    }
    return { prepare: function (sql) { return { get: function () { return row(sql, [].slice.call(arguments)); }, all: function () { return all(sql, [].slice.call(arguments)); } }; } };
  }

  // ── §S-2b: the POS-shipment route source (WH_POS_PICK_LANE W-2) ──
  // Implementing docs/SPATIAL_PICKING_SPEC.md §S-2b — Witness: W-WH-POS-PICK (headless) + live §-logs.
  // TWO honest sources, merged: (a) the static seed via the witnessed SQL; (b) the ERP page's
  // persisted op log — IDB bim_ootb_cache / store dbs / key idmp_kanban_proj (kanban_host.js
  // IDB/STORE + idempiere.html _KPROJ, EXTRACTED) — folded by the PURE WHRoute.openPosDocsFromOps.
  // A live sale exists ONLY as signed ops there; never faked into the seed. Cross-device = §P-5, out of scope.
  // open bim_ootb_cache at the CURRENT version. scene.js owns the schema at v2; a hardcoded
  // version 1 drifts BELOW it → VersionError → onerror → silent null (the exact bug
  // kernel_ops.js §KRN_PERSIST_FIX fixed for the persist path). Prefer the app's single opener.
  function _openCacheDB() {
    if (window.APP && APP.openCacheDB) return APP.openCacheDB();
    return new Promise(function (ok, bad) {
      var rq = indexedDB.open('bim_ootb_cache');   // no version → current
      rq.onsuccess = function () { ok(rq.result); };
      rq.onerror = function () { bad(rq.error); };
    });
  }

  function readPosSidecarDocs() {
    return _openCacheDB().then(function (idb) {
      if (!idb || !idb.objectStoreNames.contains('dbs')) { if (idb) idb.close(); return null; }
      return new Promise(function (ok) {
        var g = idb.transaction('dbs', 'readonly').objectStore('dbs').get('idmp_kanban_proj');
        g.onsuccess = function () { idb.close(); ok(g.result || null); };
        g.onerror = function () { idb.close(); ok(null); };
      });
    }).catch(function (e) { log('SIDECAR open fail: ' + (e && e.message)); return null; }).then(function (buf) {
      if (!buf || buf.byteLength < 100) return [];
      var sdb = null;
      try {
        sdb = new A._SQL.Database(new Uint8Array(buf));
        var r = sdb.exec('SELECT gid, parameters FROM kernel_ops ORDER BY id');
        var rows = (r[0] ? r[0].values : []).map(function (v) { return { gid: v[0], parameters: v[1] }; });
        return WHRoute.openPosDocsFromOps(rows);
      } catch (e) { log('SIDECAR read fail: ' + e.message); return []; }
      finally { try { if (sdb) sdb.close(); } catch (e) {} }
    });
  }
  function seedPosDocs() {   // the witnessed §S-2 selector SQL (poc_pos_deliverlater), static-seed source
    var q = b3(W.erpDb);
    return q.prepare("SELECT io.m_inout_id, io.docstatus, io.c_doctype_id, io.m_warehouse_id, io.ad_client_id, io.ad_org_id FROM m_inout io JOIN c_order o ON o.c_order_id=io.c_order_id WHERE io.docstatus IN ('DR','IP') AND o.c_pos_id IS NOT NULL").all()
      .map(function (d) {
        d.src = 'seed';
        d.lines = q.prepare('SELECT m_inoutline_id, m_product_id, movementqty FROM m_inoutline WHERE m_inout_id=' + Number(d.m_inout_id) + ' ORDER BY m_inoutline_id').all();
        return d;
      });
  }
  // minimal route-source chooser — the open POS shipments (the movement route is a pick mission now: viewer/mission_processor.js).
  function chooseSource(posDocs) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.id = 'wh-src';
      ov.style.cssText = 'position:fixed;inset:0;z-index:1400;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(4,10,20,.93);color:#e3f2fd;font:14px system-ui;padding:16px;gap:10px';
      var title = document.createElement('div'); title.style.cssText = 'font-weight:600;margin-bottom:6px';
      title.textContent = 'Pick route source';
      ov.appendChild(title);
      function btn(label, val) {
        var b = document.createElement('button');
        b.style.cssText = 'background:#0b1c2c;color:#e3f2fd;border:1px solid #4fc3f7;border-radius:10px;padding:12px 16px;width:min(86vw,420px);font-size:14px;cursor:pointer';
        b.textContent = label;
        b.addEventListener('click', function () { document.body.removeChild(ov); resolve(val); });
        ov.appendChild(b);
      }
      posDocs.forEach(function (d) {
        btn('POS shipment ' + d.m_inout_id + ' — ' + d.lines.length + ' line(s) · ' +
            (d.src === 'oplog' ? 'live sale (op log)' : 'tenant seed') + ' · ' + d.docstatus, d);
      });
      document.body.appendChild(ov);
    });
  }
  // ── §C-R2-8 cross-reload resume: a lightweight UI-state cache, NOT the signed kanban blob ──
  // Mid-walk picks live ONLY in the in-memory W.opDb + W.done; a PAGE RELOAD drops them (W.opDb is a
  // fresh db each load, and draftFromPosDoc resets W.done). The signed ledger writeback still happens
  // ONLY at completion (writebackToSidecar) — this cache never touches it. Scope = pos-inout SALE walks
  // (C-R2-8 "same sale"); completePos folds pickedByLine from W.done (NOT the op-log), so restoring
  // W.done seals an identical completion — no signed-op replay needed. Own IDB key in the `dbs` store
  // (a structured-clone JS object; no SQL). Keyed by m_inout_id; per-step by line@locator (route-order
  // independent). Movement-route resume (its complete() folds the op-log) stays out of scope.
  var WALK_PROGRESS_KEY = 'idmp_whwalk_progress';
  function _lineKey(s) { return String(s.line.line) + '@' + String(s.m_locator_id); }
  function _loadWalkProgressAll() {
    return _openCacheDB().then(function (idb) {
      if (!idb || !idb.objectStoreNames.contains('dbs')) { if (idb) idb.close(); return {}; }
      return new Promise(function (ok) {
        var g = idb.transaction('dbs', 'readonly').objectStore('dbs').get(WALK_PROGRESS_KEY);
        g.onsuccess = function () { idb.close(); ok(g.result || {}); };
        g.onerror = function () { idb.close(); ok({}); };
      });
    }).catch(function () { return {}; });
  }
  function _saveWalkProgressAll(all) {
    return _openCacheDB().then(function (idb) {
      if (!idb || !idb.objectStoreNames.contains('dbs')) { if (idb) idb.close(); return; }
      return new Promise(function (ok) {
        var tx = idb.transaction('dbs', 'readwrite');
        tx.objectStore('dbs').put(all, WALK_PROGRESS_KEY);
        tx.oncomplete = function () { idb.close(); ok(); };
        tx.onerror = function () { idb.close(); ok(); };
      });
    }).catch(function () {});
  }
  async function _persistWalkProgress() {
    if (!W.doc || W.doc.kind !== 'pos-inout' || !W.steps.length) return;
    var picks = {}, n = 0;
    W.steps.forEach(function (s, i) {
      var d = W.done[i];
      if (d) { picks[_lineKey(s)] = { qty: d.qty, short: !!d.short, skipped: !!d.skipped, reason: d.reason || null }; n++; }
    });
    var all = await _loadWalkProgressAll();
    all[String(W.doc.id)] = { picks: picks, idx: W.idx, ts: Date.now() };
    await _saveWalkProgressAll(all);
    log('PROGRESS-SAVE inout=' + W.doc.id + ' picked=' + n + '/' + W.steps.length);
  }
  async function restoreWalkProgress() {
    if (!W.doc || W.doc.kind !== 'pos-inout' || !W.steps.length) return;
    var all = await _loadWalkProgressAll();
    var entry = all[String(W.doc.id)];
    if (!entry || !entry.picks) { log('RESUME-RELOAD inout=' + W.doc.id + ' restored=0/' + W.steps.length + ' (no saved state)'); return; }
    var n = 0;
    W.steps.forEach(function (s, i) {
      var p = entry.picks[_lineKey(s)];
      if (p) { W.done[i] = { qty: p.qty, short: !!p.short, skipped: !!p.skipped, reason: p.reason || undefined, restored: true }; n++; }
    });
    W.idx = 0;
    while (W.idx < W.steps.length && W.done[W.idx]) W.idx++;
    log('RESUME-RELOAD inout=' + W.doc.id + ' restored=' + n + '/' + W.steps.length + ' idx=' + W.idx);
  }
  function _clearWalkProgress(id) {
    return _loadWalkProgressAll().then(function (all) {
      if (all && all[String(id)] != null) { delete all[String(id)]; return _saveWalkProgressAll(all).then(function () { log('PROGRESS-CLEAR inout=' + id); }); }
    });
  }

  // §S-2b bin resolution (EXTRACT rule): a shipment line carries NO locator — the pick bin is the
  // m_storageonhand row HOLDING the product (ORDER BY qtyonhand DESC, m_locator_id, deterministic).
  // No storage row → m_locator_id null → the route's explicit unroutable step (never invented).
  function draftFromPosDoc(d) {
    var q = b3(W.erpDb);
    W.lines = d.lines.map(function (l, i) {
      var s = q.prepare('SELECT m_locator_id AS loc FROM m_storageonhand WHERE m_product_id=? ORDER BY qtyonhand DESC, m_locator_id LIMIT 1').get(Number(l.m_product_id));
      return { line: (i + 1) * 10, m_inoutline_id: l.m_inoutline_id, m_product_id: l.m_product_id,
               qty: Number(l.movementqty), m_locator_id: s ? s.loc : null, m_locatorto_id: null };
    });
    W.doc = { kind: 'pos-inout', id: d.m_inout_id, docStatus: d.docstatus, doctypeId: d.c_doctype_id, src: d.src,
              adClientId: d.ad_client_id != null ? d.ad_client_id : null, adOrgId: d.ad_org_id != null ? d.ad_org_id : null };
    log('DRAFT pos-shipment m_inout=' + d.m_inout_id + ' (' + d.src + ') lines=' + W.lines.length +
      ' qty=[' + W.lines.map(function (l) { return l.qty; }).join(',') + '] bins=[' + W.lines.map(function (l) { return l.m_locator_id; }).join(',') + ']');
  }

  // ── the pick list the walk follows: a PICK MISSION (the Inventory Move HQ drafted in the ERP, viewer/mission_processor.js A.prepareMovementMission) or an open POS shipment ──
  // PICK AS A MISSION (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "PICK AS A MISSION", owner 2026-12-09): the walk no longer drafts a movement of its own in its own op log - it walks the mission's tasks
  // (WHRoute.missionSteps, HQ's route order) and reports the picked quantities; the ERP completes the Inventory Move and owns the stock (erp/model_movement.js MMovement.completeIt).
  function draftFromMission(file) {
    var MS = window.WHRoute.missionSteps(file);
    W.ms = MS; W.lines = MS.steps.map(function (st) { return st.line; });
    var rec = file.mission.movement ? 'm_movement=' + file.mission.movement.id + ' (' + file.mission.movement.documentno + ')' : 'c_project=' + file.mission.c_project_id + ' (' + file.mission.project + ')';   // the record the pick serves
    W.doc = { kind: 'pick-mission', id: file.mission.movement ? file.mission.movement.id : file.mission.c_project_id, docStatus: 'DR', mission: file.mission.id, request: file.mission.request };
    log('DRAFT pick-mission ' + file.mission.id + ' ' + rec + ' lines=' + W.lines.length +
      ' qty=[' + W.lines.map(function (l) { return l.qty; }).join(',') + '] bins=[' + W.lines.map(function (l) { return l.m_locator_id; }).join(',') + ']');
  }
  async function draftPick() {
    if (W.mission) { draftFromMission(W.mission); return; }
    // §S-2b source: open POS-generated shipments (seed SQL + sidecar op-log fold)
    var posDocs = seedPosDocs().concat(await readPosSidecarDocs());
    W._posDocs = posDocs;                                     // §C-5 remembered for the switch-source button data-gate
    if (ui.switchBtn) ui.switchBtn.style.display = posDocs.length ? '' : 'none';
    log('SRC pos-docs=' + posDocs.length +
      (posDocs.length ? ' [' + posDocs.map(function (d) { return d.m_inout_id + '(' + d.src + ')'; }).join(',') + ']' : ''));
    var pick = posDocs.length ? await chooseSource(posDocs) : null;
    if (pick) { draftFromPosDoc(pick); return; }
    W.lines = []; W.doc = null;                               // nothing to walk: no mission loaded, no open shipment
  }
  function _tree() {   // the compiled warehouse BOM's walk tree (aisle > rack > bin), once per open
    if (W.tree) return W.tree;
    var rows = A.dbQuery('SELECT bom_id, child_product_id, role, ordinal, element_ref FROM m_bom_line');
    W.tree = WHRoute.treeFromBom(rows.map(function (r) { return { bom_id: r[0], child_product_id: r[1], role: r[2], ordinal: r[3], element_ref: r[4] }; }));
    return W.tree;
  }
  function buildRoute() {
    if (W.mission) {   // HQ's order, the same step shape route() returns
      W.steps = W.ms.steps; W.done = W.steps.map(function () { return null; }); W.names = W.ms.names; W.locVal = W.ms.locVal;
      var mt = _tree(); W.steps.forEach(function (st) { if (!st.abl) st.abl = window.WHRoute.ablOf(mt, st.m_locator_id, null); });   // HQ's ABL rides in the file; an older file: the model's own BOM, no level (the phone has no ERP)
      log('ROUTE steps=' + W.steps.length + ' order=[' + W.steps.map(function (s) { return s.m_locator_id; }).join(',') + '] unroutable=0 (the mission\'s own order)');
      return;
    }
    W.tree = _tree();
    W.steps = WHRoute.route(W.lines, W.tree);
    W.done = W.steps.map(function () { return null; });
    var q = b3(W.erpDb);
    W.steps.forEach(function (s) {
      if (!W.names[s.line.m_product_id]) {
        var p = q.prepare('SELECT name AS n FROM m_product WHERE m_product_id=' + Number(s.line.m_product_id)).get();
        W.names[s.line.m_product_id] = p ? p.n : ('#' + s.line.m_product_id);
      }
      var l = q.prepare('SELECT value AS v, x, y, z FROM m_locator WHERE m_locator_id=' + Number(s.m_locator_id)).get();
      if (!W.locVal[s.m_locator_id]) W.locVal[s.m_locator_id] = l ? l.v : s.m_locator_id;
      s.abl = WHRoute.ablOf(W.tree, s.m_locator_id, l ? WHRoute.realLevel({ value: l.v, x: l.x, y: l.y, z: l.z }) : null);   // LOCATOR OVERLAY: the BOM's aisle + rack + bin, a Level only when the ERP's Z is real
    });
    log('ROUTE steps=' + W.steps.length + ' order=[' + W.steps.map(function (s) { return s.m_locator_id; }).join(',') + ']' +
      ' unroutable=' + W.steps.filter(function (s) { return s.unroutable; }).length);
  }

  // ── FIND-lens depth: ghost rest 0.1, rack solid overlay, bin bright + fly (navigate_find idiom) ──
  function _aabb(guid) {
    var r = A.dbQueryFirst('SELECT center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms WHERE guid=?', [String(guid)]);
    return r && { c: A.ifc2three(r[0], r[1], r[2]), sx: Math.max(r[3] || 0.05, 0.05), sy: Math.max(r[5] || 0.05, 0.05), sz: Math.max(r[4] || 0.05, 0.05), raw: r };
  }
  function _box(guid, color, opacity) {
    var b = _aabb(guid);
    if (!b || typeof THREE === 'undefined') return null;
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, side: THREE.DoubleSide }));
    mesh.position.set(b.c.x, b.c.y, b.c.z);
    mesh.scale.set(b.sx, b.sy, b.sz);             // IFC bbox → Three: X→X, Z→Y, Y→Z (picking.js parity)
    mesh.renderOrder = 999; mesh.userData._hlOverlay = true;
    A.scene.add(mesh);
    return mesh;
  }
  function _wire(guid, color) {   // the AFTER bin: an outline (box edges), the same aabb as _box
    var b = _aabb(guid);
    if (!b || typeof THREE === 'undefined') return null;
    var g = new THREE.BoxGeometry(1, 1, 1), mesh = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.9, depthTest: false }));
    g.dispose(); mesh.position.set(b.c.x, b.c.y, b.c.z); mesh.scale.set(b.sx, b.sy, b.sz); mesh.renderOrder = 999; mesh.userData._hlOverlay = true;
    A.scene.add(mesh);
    return mesh;
  }
  function _clearDepth() {
    (W.locBoxes || []).forEach(function (m) {
      if (m) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }
    });
    W.locBoxes = [];
    if (A.clearRoutePoints) A.clearRoutePoints('pick-overlay');
  }
  // ── LOCATOR OVERLAY (prompts/NLP_GUIDED_CATEGORIES.md "QR SIGNPOST" (d), WAREHOUSE STREAM item 4): THREE bins of the route at once - BEFORE (done: dim, ticked), NOW (bright), AFTER (outline) - joined
  //   by the route line (viewer/route_line.js, the shared drawer, line only), each with its ABL label (WHRoute.ablOf: the BOM's aisle + rack + bin, a level only when real). PHONE MEMORY GUARD 3: at most 3 bin
  //   boxes + 1 line, disposed on every step (_clearDepth). The glasses get a flat 2D strip [before ✓] — [NOW] — [after] (short ABL labels) through the glasses seam A.hudDevice.push({ strip }), never 3D.
  function overlay(idx) {
    var ov = WHRoute.overlayAt(W.steps, idx), strip = WHRoute.stripOf(ov); W.strip = strip;
    W.locBoxes = [ov.before && _box(ov.before.m_locator_id, 0x607d8b, 0.18), ov.now && _box(ov.now.m_locator_id, 0x4fc3f7, 0.55), ov.after && _wire(ov.after.m_locator_id, 0xffffff)].filter(Boolean);
    var pts = [ov.before, ov.now, ov.after].filter(Boolean).map(function (st) { var b = _aabb(st.m_locator_id); return b && { x: b.raw[0], y: b.raw[1], z: b.raw[2] }; }).filter(Boolean), lines = 0;
    function draw() { if (!W.open || W.idx !== idx || !A.drawRoutePoints || pts.length < 2) return 0; A.clearRoutePoints('pick-overlay'); return A.drawRoutePoints(pts, pts, { owner: 'pick-overlay', lineOnly: true }); }
    if (A.drawRoutePoints) lines = draw(); else if (A.lazy && pts.length > 1) A.lazy('tasks').then(draw).catch(function () { /* the line is a hint: the boxes stay */ });   // route_line.js rides the shared core row
    renderLoc(ov);
    var dv = A.hudDevice, pushed = false;
    if (dv && A.hudDeviceLive && typeof dv.push === 'function') { try { dv.push({ mode: 'pick', strip: strip }); pushed = true; } catch (e) { log('LOC strip push_err ' + e.message); } }
    console.log('§LOC_OVERLAY before=' + (ov.before ? ov.before.m_locator_id : '-') + ' now=' + (ov.now ? ov.now.m_locator_id : '-') + ' after=' + (ov.after ? ov.after.m_locator_id : '-') +
      ' abl=' + JSON.stringify([ov.before, ov.now, ov.after].map(function (st) { return st && st.abl ? st.abl.label : null; })) + ' boxes=' + W.locBoxes.length + ' line=' + (lines ? 1 : 0) + ' strip=' + JSON.stringify(strip.map(function (x) { return x.label; })) + ' pushed=' + pushed);
    return { ov: ov, strip: strip };
  }
  function renderLoc(ov) {   // the phone: the same three ABL labels in the walk's strip, as text (no 3D text: no texture on the phone)
    if (!ui.strip) return;
    if (!ui.loc) { ui.loc = document.createElement('div'); ui.loc.id = 'wh-loc'; ui.loc.style.cssText = 'position:fixed;left:8px;right:8px;bottom:118px;z-index:1200;display:flex;gap:6px;justify-content:center;font:12px system-ui;pointer-events:none'; document.body.appendChild(ui.loc); }
    ui.loc.textContent = '';
    [['before', '#78909c', '✓ '], ['now', '#4fc3f7', ''], ['after', '#e3f2fd', '']].forEach(function (k) {
      var st = ov[k[0]]; if (!st) return; var e = document.createElement('span');
      e.style.cssText = 'padding:3px 8px;border-radius:8px;background:rgba(16,24,40,.88);color:' + k[1] + ';border:1px ' + (k[0] === 'after' ? 'dashed' : 'solid') + ' ' + k[1];
      var a = st.abl, t = !a ? String(st.m_locator_id) : a.level != null ? tl('pick_abl_level', { a: a.aisle, r: a.rack, b: a.bin, l: a.level }, 'Aisle {a} · {r} · {b} · Level {l}') : tl('pick_abl', { a: a.aisle, r: a.rack, b: a.bin }, 'Aisle {a} · {r} · {b}');   // the words through AD_Message, the values the BOM's
      e.textContent = k[2] + t; ui.loc.appendChild(e);
    });
    ui.loc.style.display = W.open ? 'flex' : 'none';
  }
  function _dimAll(op) {       // navigate_find _dimXrayTo idiom (scene branch — warehouse is small)
    var n = 0;
    A.scene.traverse(function (o) {
      if (o.isMesh && o.material && !(o.userData && o.userData._hlOverlay)) {
        o.material.transparent = true; o.material.opacity = op; o.material.needsUpdate = true; n++;
      }
    });
    console.log('§WH_XRAY_DIM opacity=' + op + ' mats=scene:' + n);
    if (A.markDirty) A.markDirty();
  }
  function focusStep(s, onDone) {
    _clearDepth();
    if (!A.xrayOn && A.toggleXray) { A.toggleXray(); W.xrayWasOff = true; }
    _dimAll(0.1);                                            // rest = 0.1 ghost (depth model)
    overlay(Math.max(0, W.steps.indexOf(s)));                // LOCATOR OVERLAY: before / now / after (replaces the rack box + the one bin box)
    var b = _aabb(s.m_locator_id);
    if (!b) { log('step=' + s.step + '/' + s.of + ' locator=' + s.m_locator_id + ' fly=skip lit=' + (W.locBoxes || []).length + ' (no transform)'); if (onDone) onDone(); return; }
    // §C-fix-2: frame the UNION AABB of all route bins so the picker sees the whole layout
    var allBins = W.steps.map(function (st) { return _aabb(st.m_locator_id); }).filter(Boolean);
    var center, dist;
    if (allBins.length <= 1) {
      center = new THREE.Vector3(b.c.x, b.c.y, b.c.z);
      dist = Math.max(b.sx, b.sy, b.sz) * 4 + 0.5;
    } else {
      var minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      allBins.forEach(function (bb) {
        minX = Math.min(minX, bb.c.x - bb.sx / 2); maxX = Math.max(maxX, bb.c.x + bb.sx / 2);
        minY = Math.min(minY, bb.c.y - bb.sy / 2); maxY = Math.max(maxY, bb.c.y + bb.sy / 2);
        minZ = Math.min(minZ, bb.c.z - bb.sz / 2); maxZ = Math.max(maxZ, bb.c.z + bb.sz / 2);
      });
      var ux = maxX - minX, uy = maxY - minY, uz = maxZ - minZ;
      center = new THREE.Vector3((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
      var fovRad = ((A.camera && A.camera.fov) || 75) * Math.PI / 180;
      var halfDiag = Math.sqrt(ux * ux + uy * uy + uz * uz) / 2;
      dist = halfDiag / Math.tan(fovRad / 2) * 1.3;          // FOV-based fit, 1.3× margin
    }
    var camDir = A.camera.position.clone().sub(A.controls.target).normalize();
    var end = center.clone().add(camDir.multiplyScalar(Math.max(dist, 6)));
    console.log('§WH_ZOOM fit=whole bins=' + allBins.length + ' dist=' + Math.max(dist, 6).toFixed(1));
    var sp = A.camera.position.clone(), st = A.controls.target.clone(), t = 0;
    if (W.flyAnim) cancelAnimationFrame(W.flyAnim);
    (function fly() {
      t += 0.04; if (t > 1) t = 1;
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      A.camera.position.lerpVectors(sp, end, e);
      A.controls.target.lerpVectors(st, center, e);
      A.controls.update(); if (A.markDirty) A.markDirty();
      if (t < 1) { W.flyAnim = requestAnimationFrame(fly); }
      else {
        W.flyAnim = null;
        log('step=' + s.step + '/' + s.of + ' locator=' + s.m_locator_id + ' fly=done lit=' + (W.locBoxes || []).length);
        if (onDone) onDone();
      }
    })();
  }

  // ── strip UI (phone-first; minimal DOM, no framework) ──
  var ui = {};
  function ensureUI() {
    if (ui.strip) return;
    var st = document.createElement('div');
    st.id = 'wh-strip';
    st.style.cssText = 'position:fixed;left:8px;right:8px;bottom:64px;z-index:1200;display:flex;gap:8px;align-items:center;' +
      'background:rgba(16,24,40,.92);color:#e3f2fd;border:1px solid #4fc3f7;border-radius:12px;padding:10px 12px;' +
      'font:13px system-ui;backdrop-filter:blur(6px)';
    // §C-5 ↺ switch-source — Lucide rotateCcw from the panels.js ICONS map (verbatim), beside ⌂. Data-gated:
    // hidden until draftPick learns posDocs>0 (absent, not greyed). Tap re-chooses the POS source mid-walk.
    var rotIc = (window.ICONS && window.ICONS.rotateCcw) ? window.ICONS.rotateCcw.svg : '';
    // §WH-MODE-ICON — Lucide route icon: WH-mode indicator in the strip (confirms "you are in walk mode, not BIM view").
    // Tap = toggle the route-list drawer (merged: the route icon IS the drawer toggle, no separate drawer header click).
    var routeIc = (window.ICONS && window.ICONS.route) ? window.ICONS.route.svg
      : '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>';
    // §C-R2-3: #wh-home removed — exit is ✕ only (C-R2-6). #wh-scan-btn = auto-confirm (C-R2-4).
    st.innerHTML =
      '<button id="wh-route-toggle" title="WH walk mode — tap to show/hide route list" style="background:none;color:#4fc3f7;border:0;cursor:pointer;padding:0 4px;line-height:0;flex-shrink:0">' +
        '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + routeIc + '</svg></button>' +
      '<button id="wh-switch" title="Switch source" style="display:none;background:none;color:#90caf9;border:0;cursor:pointer;padding:0;line-height:0">' +
        '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + rotIc + '</svg></button>' +
      '<div id="wh-step" style="flex:1;min-width:0"></div>' +
      '<button id="wh-scan-btn" style="background:#4fc3f7;color:#06263a;border:0;border-radius:8px;padding:8px 12px;font-weight:600">Confirm</button>' +
      '<button id="wh-close" title="Exit walk — return to cart (any partial pick is kept)" style="background:none;color:#90a4ae;border:0;font-size:16px;cursor:pointer">✕</button>';
    document.body.appendChild(st);
    ui.strip = st; ui.step = st.querySelector('#wh-step');

    // §C-R2-2 big running picked-counter, top-left (amber → green when all done)
    var ctr = document.createElement('div');
    ctr.id = 'wh-pick-counter';
    ctr.style.cssText = 'position:fixed;top:12px;left:12px;z-index:1250;font-size:40px;font-weight:900;' +
      'color:#ffb300;text-shadow:0 2px 10px #0009;pointer-events:none;line-height:1;display:none;' +
      'font-family:system-ui,sans-serif';
    ctr.textContent = '0';
    document.body.appendChild(ctr);
    ui.counter = ctr;

    // §C-4 route-list drawer — sits ABOVE the strip; collapsed by default, auto-expands once at walk start.
    // Header removed — the route icon in the strip (#wh-route-toggle) is now the sole toggle.
    var rd = document.createElement('div');
    rd.id = 'wh-route-drawer';
    rd.style.cssText = 'position:fixed;left:8px;right:8px;bottom:120px;z-index:1200;display:none;flex-direction:column;' +
      'background:rgba(16,24,40,.92);color:#e3f2fd;border:1px solid #4fc3f7;border-radius:12px;padding:8px 10px;' +
      'font:13px system-ui;backdrop-filter:blur(6px);max-height:38vh;overflow:hidden';
    rd.innerHTML = '<div id="wh-route-list" style="overflow-y:auto"></div>';
    document.body.appendChild(rd);
    ui.routeDrawer = rd; ui.routeHdr = null; ui.routeList = rd.querySelector('#wh-route-list');
    ui.routeOpen = false;

    // §CL-2: paste-receive box — collapsed <details>, sits above route drawer
    var pd = document.createElement('div');
    pd.id = 'wh-paste-drawer';
    pd.style.cssText = 'position:fixed;left:8px;right:8px;bottom:168px;z-index:1199;' +
      'background:rgba(16,24,40,.92);color:#e3f2fd;border:1px solid #37474f;border-radius:12px;' +
      'padding:0;font:13px system-ui;backdrop-filter:blur(6px)';
    pd.innerHTML =
      '<details style="padding:8px 10px">' +
        '<summary style="cursor:pointer;color:#90a4ae;user-select:none;font-size:12px">Paste incoming op log</summary>' +
        '<textarea id="wh-oplog-paste" rows="3" placeholder="Paste op log here…" ' +
          'style="width:100%;box-sizing:border-box;margin-top:6px;background:#0d1b2a;color:#b0bec5;' +
          'border:1px solid #37474f;border-radius:6px;padding:6px;font-size:11px;font-family:monospace;resize:vertical"></textarea>' +
        '<button id="wh-oplog-apply" style="margin-top:6px;padding:6px 14px;border:1px solid #37474f;' +
          'border-radius:6px;background:rgba(79,195,247,0.15);color:#4fc3f7;font-size:12px;cursor:pointer">Apply</button>' +
        '<span id="wh-oplog-status" style="margin-left:8px;font-size:11px;color:#90a4ae"></span>' +
      '</details>';
    document.body.appendChild(pd);
    ui.pasteDrawer = pd;

    pd.querySelector('#wh-oplog-apply').addEventListener('click', function () {
      var statusEl = pd.querySelector('#wh-oplog-status');
      var raw = (pd.querySelector('#wh-oplog-paste').value || '').trim();
      if (!raw) { statusEl.textContent = 'Nothing to apply'; return; }
      var payload;
      try { payload = JSON.parse(atob(raw)); } catch (e) { statusEl.textContent = 'Invalid blob'; return; }
      if (!payload || payload.v !== 1 || !Array.isArray(payload.ops) || !payload.ops.length) {
        statusEl.textContent = 'Invalid payload'; return;
      }
      statusEl.textContent = 'Applying…';
      (async function () {
        try {
          var SQL = A._SQL || window._SQL_CACHED;
          if (!SQL) { statusEl.textContent = 'SQL not ready'; return; }
          var idb = await _openCacheDB();
          if (!idb || !idb.objectStoreNames.contains('dbs')) {
            if (idb) idb.close();
            statusEl.textContent = 'IDB unavailable'; return;
          }
          // read existing sidecar (may be absent on a fresh device)
          var buf = await new Promise(function (ok) {
            var g = idb.transaction('dbs', 'readonly').objectStore('dbs').get('idmp_kanban_proj');
            g.onsuccess = function () { ok(g.result || null); };
            g.onerror = function () { ok(null); };
          });
          var sdb = buf ? new SQL.Database(new Uint8Array(buf)) : new SQL.Database();
          KernelOps.ensureTable(sdb);
          // pre-gate: skip if any op_uuid already present (paste-twice safety)
          var incomingUuids = payload.ops.map(function (o) { return o.op_uuid; }).filter(Boolean);
          var alreadyIn = false;
          if (incomingUuids.length) {
            var ph = incomingUuids.map(function () { return '?'; }).join(',');
            var chk = sdb.exec('SELECT COUNT(*) FROM kernel_ops WHERE op_uuid IN (' + ph + ')', incomingUuids);
            alreadyIn = chk[0] && Number(chk[0].values[0][0]) > 0;
          }
          if (alreadyIn) {
            sdb.close(); idb.close();
            statusEl.textContent = 'Already applied';
            console.log('§WH-OPLOG-APPLY ops=' + payload.ops.length + ' ok=false reason=already-applied');
            return;
          }
          var rxOps = payload.ops.map(function (o) { return { op_type: o.op_type, op_uuid: o.op_uuid, params: o.params }; });
          var rxRes = await KernelOps.commitGroup(sdb, rxOps, {});
          var out = sdb.export().buffer;
          sdb.close();
          await new Promise(function (ok, bad) {
            var tx = idb.transaction('dbs', 'readwrite');
            tx.objectStore('dbs').put(out, 'idmp_kanban_proj');
            tx.oncomplete = function () { idb.close(); ok(); };
            tx.onerror = function () { idb.close(); bad(tx.error); };
          });
          console.log('§WH-OPLOG-APPLY ops=' + payload.ops.length + ' ok=' + rxRes.committed);
          pd.querySelector('#wh-oplog-paste').value = '';
          statusEl.textContent = 'Applied — check the selector';
          // refresh: re-run draftPick to surface the new pending shipment
          await draftPick();
        } catch (e) {
          console.log('§WH-OPLOG-APPLY ops=' + (payload.ops ? payload.ops.length : '?') + ' ok=false reason=' + e.message);
          statusEl.textContent = 'Error: ' + e.message;
        }
      })();
    });

    ui.switchBtn = st.querySelector('#wh-switch');
    ui.switchBtn.addEventListener('click', function () { window.WHWalk.switchSource(); });
    st.querySelector('#wh-route-toggle').addEventListener('click', function () { toggleRouteDrawer(); });
    st.querySelector('#wh-close').addEventListener('click', close);
    // §C-R2-4: Confirm button = auto-confirm pick (default qty, no scan overlay).
    // Tapping the LIT 3D bin still opens the scan screen (WHWalk.onPick → openScan) for QR/typed path.
    st.querySelector('#wh-scan-btn').addEventListener('click', function () { window.WHWalk.autoConfirmPick(); });
    // long-press on the strip = skip-with-reason (§S-3 exception trail)
    var hold = null;
    ui.step.addEventListener('pointerdown', function () { hold = setTimeout(function () { hold = null; skipPrompt(); }, 550); });
    ['pointerup', 'pointerleave'].forEach(function (ev) { ui.step.addEventListener(ev, function () { if (hold) { clearTimeout(hold); hold = null; } }); });
    // §C-R2-9 minimalist scan window — clean card, less verbose, same IDs/logic untouched
    var sc = document.createElement('div');
    sc.id = 'wh-scan';
    sc.style.cssText = 'position:fixed;inset:0;z-index:1300;display:none;flex-direction:column;align-items:center;' +
      'justify-content:center;background:rgba(4,10,20,.95);font:14px system-ui;padding:12px';
    sc.innerHTML =
      '<div style="background:rgba(16,28,48,.98);border:1px solid #4fc3f7;border-radius:16px;' +
        'padding:18px 16px;width:min(92vw,400px);display:flex;flex-direction:column;align-items:center;gap:10px">' +
      // bin label
      '<div id="wh-scan-title" style="color:#90caf9;font-size:12px;font-weight:600;text-align:center;letter-spacing:.5px"></div>' +
      // §S-4b manual confirm — primary action (you are physically at the bin, vouch for it)
      '<button id="wh-manual" style="background:#66bb6a;color:#06263a;border:0;border-radius:10px;padding:14px 0;' +
        'font-weight:700;font-size:15px;width:100%;cursor:pointer">✓ I\'m at this bin</button>' +
      // video (compact, only visible when camera active)
      '<video id="wh-vid" playsinline style="width:100%;max-height:160px;border-radius:10px;background:#000;object-fit:cover"></video>' +
      // status
      '<div id="wh-scan-status" style="min-height:18px;text-align:center;font-size:12px;color:#90caf9"></div>' +
      // typed fallback
      '<div style="display:flex;gap:6px;width:100%">' +
        '<input id="wh-typed" inputmode="numeric" placeholder="type bin code" ' +
          'style="flex:1;background:#0b1c2c;color:#e3f2fd;border:1px solid #4fc3f7;border-radius:8px;padding:8px 10px;font-size:14px">' +
        '<button id="wh-typed-go" style="background:#4fc3f7;color:#06263a;border:0;border-radius:8px;padding:8px 14px;font-weight:600">→</button>' +
      '</div>' +
      // qty row (hidden until MATCH)
      '<div id="wh-qty" style="display:none;align-items:center;gap:8px;width:100%;justify-content:center">' +
        '<button id="wh-qty-minus" style="width:38px;height:38px;border-radius:8px;border:1px solid #4fc3f7;background:none;color:#4fc3f7;font-size:18px;cursor:pointer">−</button>' +
        '<span id="wh-qty-val" style="font-size:22px;font-weight:700;min-width:40px;text-align:center;color:#e3f2fd"></span>' +
        '<button id="wh-qty-plus" style="width:38px;height:38px;border-radius:8px;border:1px solid #4fc3f7;background:none;color:#4fc3f7;font-size:18px;cursor:pointer">+</button>' +
        '<button id="wh-qty-ok" style="background:#66bb6a;color:#06263a;border:0;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer">Pick</button>' +
      '</div>' +
      // close
      '<button id="wh-scan-close" style="background:none;color:#607d8b;border:1px solid #37474f;border-radius:8px;' +
        'padding:5px 20px;font-size:12px;cursor:pointer;width:100%">✕ close</button>' +
      '</div>';
    document.body.appendChild(sc);
    ui.scan = sc; ui.vid = sc.querySelector('#wh-vid'); ui.scanStatus = sc.querySelector('#wh-scan-status');
    ui.qtyRow = sc.querySelector('#wh-qty'); ui.qtyVal = sc.querySelector('#wh-qty-val');
    sc.querySelector('#wh-scan-close').addEventListener('click', closeScan);
    sc.querySelector('#wh-manual').addEventListener('click', function () { window.WHWalk.confirmHere(); });
    sc.querySelector('#wh-typed-go').addEventListener('click', function () {
      var v = sc.querySelector('#wh-typed').value;
      window.WHWalk.scanInput(v, 'typed');
    });
    sc.querySelector('#wh-qty-minus').addEventListener('click', function () { stepQty(-1); });
    sc.querySelector('#wh-qty-plus').addEventListener('click', function () { stepQty(1); });
    sc.querySelector('#wh-qty-ok').addEventListener('click', function () { window.WHWalk.confirmQty(); });
  }
  // §C-R2-2 a "pick" = a step actually picked (qty>0, not skipped). Skips are done but NOT picked,
  // so the counter only goes green when every line is genuinely picked (the dictation's "all picked").
  function pickedCount() { var n = 0; for (var i = 0; i < W.steps.length; i++) { var d = W.done[i]; if (d && !d.skipped && d.qty > 0) n++; } return n; }
  function renderStrip() {
    // §C-R2-2 update big running picked-counter (bare number, amber while < total → green when all picked)
    var picked = pickedCount(), total = W.steps.length;
    if (ui.counter) {
      ui.counter.style.display = W.open ? '' : 'none';
      ui.counter.textContent = String(picked);
      ui.counter.style.color = (picked === total && total > 0) ? '#66bb6a' : '#ffb300';
    }
    var open = W.steps.filter(function (s, i) { return !W.done[i]; });
    if (!open.length) { ui.step.innerHTML = '<b>Walk complete ✓</b>'; renderRouteDrawer(); return; }
    var s = currentStep();
    ui.step.innerHTML = '<b>' + s.step + '/' + s.of + '</b> · ' + (W.names[s.line.m_product_id] || s.line.m_product_id) +
      ' · <span style="color:#90caf9">' + (W.locVal[s.m_locator_id] || s.m_locator_id) + '</span>' +
      (s.unroutable ? ' · <span style="color:#ffb74d">off-model</span>' : '');
    renderRouteDrawer();
  }
  function currentStep() { return W.steps[W.idx]; }

  // §C-4 route-list drawer — rows only; toggle is the route icon in the strip (#wh-route-toggle).
  function doneCount() { var n = 0; for (var i = 0; i < W.steps.length; i++) if (W.done[i]) n++; return n; }
  function renderRouteDrawer() {
    if (!ui.routeDrawer) return;
    var done = doneCount(), remaining = W.steps.length - done;
    // Update strip route-toggle title with current step counts
    var tog = document.getElementById('wh-route-toggle');
    if (tog) tog.title = 'WH walk — ' + W.steps.length + ' steps, ' + remaining + ' remaining (tap to ' + (ui.routeOpen ? 'hide' : 'show') + ')';
    if (!W.steps.length) { ui.routeDrawer.style.display = 'none'; return; }
    if (!ui.routeOpen) { ui.routeDrawer.style.display = 'none'; return; }
    ui.routeDrawer.style.display = 'flex';
    // §C-R2-1 clickable route rows — tap highlights + frames that bin in scene
    ui.routeList.innerHTML = '';
    W.steps.forEach(function (s, i) {
      var d = W.done[i];
      var isCur = (i === W.idx) && !d;
      var mark = d ? (d.skipped ? '⊘' : '✓') : (isCur ? '→' : '[ ]');
      var prod = W.names[s.line.m_product_id] || s.line.m_product_id;
      var binVal = W.locVal[s.m_locator_id] || ('bin ' + s.m_locator_id);
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;padding:4px 6px;border-radius:6px;cursor:pointer;' +
        (isCur ? 'background:#1d4a2e;' : '') + (d ? 'color:#607d8b;' : 'color:#e3f2fd;');
      row.innerHTML = '<span style="width:16px;flex-shrink:0;color:' + (isCur ? '#4fc3f7' : 'inherit') + '">' + mark + '</span>' +
        '<span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
        binVal + ' – ' + s.line.qty + '× ' + prod + '</span>';
      (function (step, idx) {
        row.addEventListener('click', function () {
          focusStep(step);
          console.log('§WH_ROUTE_TAP idx=' + idx + ' locator=' + step.m_locator_id);
        });
      })(s, i);
      ui.routeList.appendChild(row);
    });
  }
  function toggleRouteDrawer() {
    ui.routeOpen = !ui.routeOpen;
    renderRouteDrawer();
    console.log('§WH_ROUTE_DRAWER open=' + ui.routeOpen + ' steps=' + W.steps.length + ' done=' + doneCount());
  }

  // ── walk advance / skip ──
  function advance() {
    while (W.idx < W.steps.length && W.done[W.idx]) W.idx++;
    if (W.idx >= W.steps.length) { complete(); return; }
    renderStrip();
    focusStep(currentStep());
    if (window.WHWalk.onStep) { try { window.WHWalk.onStep(currentStep()); } catch (e) { log('onStep err ' + e.message); } }   // PICK (NLP_GUIDED_CATEGORIES.md "PICK build spec"): Talk says the step
  }
  function skipPrompt() {
    var reason = window.prompt('Skip step ' + currentStep().step + ' — reason?', '');
    if (reason == null || !String(reason).trim()) { log('SKIP aborted (no reason)'); return; }
    window.WHWalk.skip(String(reason).trim());
  }

  // tap-gate (§S-3 falsifier): picking.js forwards every resolved pick here.
  // Target bin tap → scan screen. NON-target tap → logged refusal, step does NOT advance.
  window.WHWalk.onPick = function (guid) {
    if (!W.open || !W.steps.length || W.idx >= W.steps.length) return;
    var s = currentStep();
    if (String(guid) === String(s.m_locator_id)) { log('TAP bin=' + guid + ' target=Y → scan'); openScan(true); }
    else log('TAP bin=' + guid + ' target=N step-held=' + s.step + '/' + s.of + ' (no advance)');
  };

  // §S-4b manual confirm — vouch you are at the LIT target bin (no camera/code needed). Routes the
  // EXPECTED locator through the SAME scanInput gate (always MATCH here by construction), logged
  // via=manual so the trail shows it was operator-vouched, not scanned. The signed op group, the
  // qty confirm, and the fold are byte-identical to the QR path — nothing about the engine changes.
  window.WHWalk.confirmHere = function () {
    if (!W.open || !W.steps.length || W.idx >= W.steps.length) return false;
    return window.WHWalk.scanInput(String(currentStep().m_locator_id), 'manual');
  };

  // §C-R2-4 auto-confirm pick — strip "Confirm" button path: no scan overlay, accepts default qty.
  // Each press marks the current step DONE (auto-confirm via=manual then auto-accept qty).
  // The 3D-box tap path (WHWalk.onPick) still opens the scan screen for QR/typed/short-pick flows.
  window.WHWalk.autoConfirmPick = function () {
    if (!W.open || !W.steps.length || W.idx >= W.steps.length) return;
    var s = currentStep();
    _pendingQty = Number(s.line.qty);    // default qty (full pick)
    _sfx('confirm');
    console.log('§WH_AUTOCONFIRM step=' + s.step + '/' + s.of + ' locator=' + s.m_locator_id + ' qty=' + _pendingQty + ' via=auto');
    closeScan();
    window.WHWalk.confirmQty();
  };

  // ── §S-4 scan: ONE gate for camera QR and typed code ──
  function openScan(fromTap) {
    var s = currentStep();
    ui.scan.style.display = 'flex';
    ui.qtyRow.style.display = 'none';
    ui.scan.querySelector('#wh-scan-title').textContent =
      'Scan bin ' + (W.locVal[s.m_locator_id] || s.m_locator_id) + ' — ' + (W.names[s.line.m_product_id] || '') + ' × ' + s.line.qty;
    _status('');
    startQr();
  }
  // the camera + NFC readers are the ONE reader (viewer/anchor_read.js); each id goes through the ONE entry A.anchorInput, which hands it to this walk's gate (scanInput) while the walk is open
  function startQr() {
    stopQr();
    var go = function () {
      if (!W.open) return;
      W.qr.cam = window.AnchorRead.camera(ui.vid, function (id, via) { return A.anchorInput(id, via) === true; });
      W.qr.nfc = window.AnchorRead.nfc(function (id, via) { return A.anchorInput(id, via) === true; });
      W.qr.scanning = !!(W.qr.cam || W.qr.nfc);
      if (!W.qr.cam) ui.scanStatus.innerHTML = 'QR scan not supported on this browser — <b>type the locator code instead</b> (same gate, lower tech).';
      log('QR reader=' + (W.qr.cam ? 'camera' : 'none') + ' nfc=' + (W.qr.nfc ? 'on' : 'none') + ' (viewer/anchor_read.js; typed code is the same gate)');
    };
    if (window.AnchorRead && A.anchorInput) go();
    else if (A.lazy) A.lazy('anchor').then(go).catch(function (e) { log('QR reader load failed ' + e.message + ' (typed code still works)'); });
  }
  function stopQr() {
    W.qr.scanning = false;
    if (W.qr.cam) { W.qr.cam.stop(); W.qr.cam = null; }
    if (W.qr.nfc) { W.qr.nfc.stop(); W.qr.nfc = null; }
    if (ui.vid) ui.vid.srcObject = null;
  }
  function closeScan() { stopQr(); ui.scan.style.display = 'none'; }

  var _pendingQty = 0;
  // THE gate (camera + typed land here — §FALSIFIER: same refuse/commit path). Payload = the bin's
  // printed m_locator_id (optionally 'WH:<id>'); anything else vs the expected locator REFUSES.
  // QR SIGNPOST (prompts/NLP_GUIDED_CATEGORIES.md "QR SIGNPOST" rules 2-5, item 3 of the WAREHOUSE STREAM): the gate's DECISION is WHRoute.scanClass (pure): the target bin = MATCH (the confirm),
  // another bin of this model = the ANCHOR moves (the ONE pick anchor, viewer/find_talk.js pickAnchor, through onScan; nothing is posted, the target is unchanged), anything else = refused once. The payload is NEVER written into the page, followed or fetched
  // (W-QR-ANCHOR Q8, hostile labels): the status shows only fixed text + names the model already holds. WHWalk.onScan(ev) tells Talk (viewer/find_talk.js A._pickOnScan) - the pick walk's own seam.
  var _binIds = null;
  function binIds() {   // the model's bins: the SAME predicate as the boot gate (viewer/panels.js §WH_GATE) - locator-GUID proxies
    if (_binIds) return _binIds; _binIds = {};
    try { (A.dbQuery("SELECT guid, element_name FROM elements_meta WHERE ifc_class='IfcBuildingElementProxy' AND guid GLOB '[0-9]*'") || []).forEach(function (r) { _binIds[String(r[0])] = String(r[1] || r[0]).replace(/\s*\[.*\]\s*$/, ''); }); } catch (e) { /* no bins: every scan is refused */ }   // id -> its spoken name (the element's own name before " [warehouse]", as find_talk.js bins())
    return _binIds;
  }
  function _status(text, key) { if (!ui.scanStatus) return; ui.scanStatus.textContent = text; if (key) ui.scanStatus.setAttribute('data-trl', key); else ui.scanStatus.removeAttribute('data-trl'); }   // data-trl only when the line IS one message (a language switch re-translates it); a line with names in it has none
  function _onScan(ev) { if (window.WHWalk.onScan) { try { window.WHWalk.onScan(ev); } catch (e) { log('onScan err ' + e.message); } } }
  // GLASSES GO LIVE (prompts/NLP_GUIDED_CATEGORIES.md, 2026-12-10): a bin of this model confirmed (target or another bin) fixes the point; on the change the glasses get the strip the phone shows NOW
  function _liveAt(via) {
    if (!(A.hudGoLive && A.hudGoLive('bin-' + via))) return;
    var dv = A.hudDevice; if (dv && W.strip && typeof dv.push === 'function') { try { dv.push({ mode: 'pick', strip: W.strip }); log('LOC strip pushed why=live'); } catch (e) { log('LOC strip push_err ' + e.message); } }
  }
  window.WHWalk.scanInput = function (raw, via) {
    if (!W.open || W.idx >= W.steps.length) return false;
    var s = currentStep(), c = window.WHRoute.scanClass(raw, s.m_locator_id, binIds());
    if (c.kind === 'refused') {
      _status(tl('pick_label_unknown', null, 'That label is not in this model.'), 'pick_label_unknown');
      log('scan refused why=' + c.why + ' len=' + String(raw == null ? '' : raw).length + ' via=' + via + ' (the payload is not used: nothing followed, fetched or shown)');
      _onScan({ kind: 'refused', why: c.why, via: via }); return false;
    }
    if (c.kind === 'anchor') {
      _status('✗ ' + tl('pick_at_bin', { bin: W.locVal[c.code] || binIds()[c.code] || c.code }, 'You are at bin {bin}.') + ' → ' + (W.locVal[s.m_locator_id] || s.m_locator_id));
      _liveAt(via);
      log('scan=' + c.code + ' expected=' + s.m_locator_id + ' via=' + via + ' ANCHOR (another bin of this model: the anchor moved, nothing posted, the target unchanged)');
      _onScan({ kind: 'anchor', bin: c.code, target: String(s.m_locator_id), via: via }); return false;
    }
    stopQr();
    _liveAt(via);
    _pendingQty = Number(s.line.qty);
    ui.qtyVal.textContent = _pendingQty;
    ui.qtyRow.style.display = 'flex';
    _status('✓ bin ' + c.code + ' confirmed (' + via + ') — confirm qty');
    log('scan=' + c.code + ' expected=' + s.m_locator_id + ' via=' + via + ' MATCH qtyDefault=' + _pendingQty);
    _sfx('confirm');                                          // §C-6 bin-confirm earcon (MATCH path only)
    if (via !== 'voice-check') _onScan({ kind: 'target', bin: c.code, via: via });   // a voice "yes" already IS the Talk turn (find_talk pickMatch); a scan / typed code / finger tells Talk
    return true;
  };
  // PICK: a quantity said yes to (Talk counts down from the line's qty) — the SAME bounds as the +/- buttons: short pick allowed, never over-pick
  window.WHWalk.setQty = function (q) { var s = currentStep(); if (!s) return; _pendingQty = Math.min(Number(s.line.qty), Math.max(1, Math.round(Number(q) || 0))); if (ui.qtyVal) ui.qtyVal.textContent = _pendingQty; log('qty set=' + _pendingQty + ' via=voice'); };
  function stepQty(d) {
    var s = currentStep();
    _pendingQty = Math.min(Number(s.line.qty), Math.max(1, _pendingQty + d));   // short-pick allowed, never over-pick
    ui.qtyVal.textContent = _pendingQty;
  }

  // confirmed qty → a POS shipment's ONE signed annotate group; a pick mission keeps it for the report
  window.WHWalk.confirmQty = async function () {
    var s = currentStep();
    var qty = _pendingQty;
    // PICK AS A MISSION: the phone writes NO stock and no ledger op - the picked quantity is kept for the report HQ applies (the ERP's Complete moves the stock).
    // §S-2b: on a POS-shipment route the per-step act is an ANNOTATE trail only — the oracle puts the storage update AT completion
    // (MInOut.completeIt below the gate; on-hand moves at the pick-COMPLETE, W-POS-DELIVERLATER).
    var g = null, chain = null, short = qty < Number(s.line.qty);
    if (W.doc.kind === 'pos-inout') {
      var ops = [{ op_type: 'ANNOTATE', params: { op_type: 'ANNOTATE', table: 'M_InOutLine', note: 'PICK_CONFIRM', m_inoutline_id: s.line.m_inoutline_id, m_product_id: s.line.m_product_id, m_locator_id: s.m_locator_id, qty: qty } }];
      g = await KernelOps.commitGroup(W.opDb, ops, { gid: 'wh-pos-' + W.doc.id + '-step' + s.step + '-loc' + s.m_locator_id });   // deterministic, idempotent
      chain = await KernelOps.verifyChain(W.opDb);
    }
    W.done[W.idx] = { qty: qty, gid: g ? g.gid : null, short: short };
    log('PICK step=' + s.step + '/' + s.of + ' locator=' + s.m_locator_id + ' qty=' + qty +
      (short ? ' SHORT (remainder ' + (Number(s.line.qty) - qty) + ' stays open on the doc)' : '') +
      (g ? ' gid=' + g.gid + ' ops=' + g.ids.length + ' committed=' + g.committed + ' chainOk=' + (chain.ok ? 'Y' : 'N') : ' kept for the report (no ledger op on the phone)'));
    _sfx('qty');                                              // §C-6 qty confirm earcon (affirmative action)
    closeScan();
    W.idx++;
    await _persistWalkProgress();                             // §C-R2-8 persist pick state for cross-reload resume
    advance();
  };

  // skip-with-reason = op ANNOTATION on the log (the exception trail), step closed as skipped
  window.WHWalk.skip = async function (reason) {
    var s = currentStep(), g = null;
    if (W.doc.kind === 'pos-inout') g = await KernelOps.commitGroup(W.opDb,
      [{ op_type: 'ANNOTATE', params: { op_type: 'ANNOTATE', table: 'M_InOutLine', note: 'SKIP', reason: reason, step: s.step, m_locator_id: s.m_locator_id, m_product_id: s.line.m_product_id } }],
      { gid: 'wh-pos-' + W.doc.id + '-skip' + s.step });
    W.done[W.idx] = { qty: 0, gid: g ? g.gid : null, skipped: true, reason: reason };
    log('SKIP step=' + s.step + '/' + s.of + ' locator=' + s.m_locator_id + ' reason="' + reason + '"' + (g ? ' gid=' + g.gid + ' (annotation op)' : ' (a 0 pick in the report)'));
    _sfx('skip');                                             // §C-6 skip earcon
    W.idx++;
    await _persistWalkProgress();                             // §C-R2-8 persist skip state for cross-reload resume
    advance();
  };

  // §C-5 switch source mid-walk — re-choose the POS shipment to pick, rebuilding the route from step 0.
  // An in-progress walk's confirmed steps are SIGNED in the op log (never unwound by switching); the
  // REMAINDER of the current route is abandoned — logged honestly, never silently dropped.
  window.WHWalk.switchSource = async function () {
    if (!W.open) return;
    var posDocs = seedPosDocs().concat(await readPosSidecarDocs());
    if (!posDocs.length) { log('SOURCE_SWITCH posDocs=0 (none to switch to)'); return; }
    var abandoned = 0;
    for (var i = W.idx; i < W.steps.length; i++) if (!W.done[i]) abandoned++;
    var pick = await chooseSource(posDocs);
    if (!pick) { log('SOURCE_SWITCH cancelled (chooser dismissed)'); return; }
    log('SOURCE_SWITCH abandoned=' + abandoned + ' steps (signed picks stay on the log)');
    draftFromPosDoc(pick);
    buildRoute();
    W.idx = 0;
    if (ui.switchBtn) ui.switchBtn.style.display = posDocs.length ? '' : 'none';
    console.log('§WH_SOURCE_SWITCH posDocs=' + posDocs.length + ' selected=' + W.doc.id);
    advance();
  };

  // ── §S-2b W-3: POS-shipment completion — the ENGINE's act, not M_Movement-style CO ──
  // Implementing docs/SPATIAL_PICKING_SPEC.md §S-2b — proven headless in W-WH-POS-PICK.
  // Plain doctype (seed 120) → POSCore.completeShipmentOps (UPDATE_LINE short-picks + SET_STATUS CO,
  // ONE group). Confirm-demanding doctype (148/147) → the W-WH-CONFIRM sequence: spawn → confirm
  // (confirmedqty = the walked PICKED qty) → gate re-check → the bare SET_STATUS CO.
  async function completePos() {
    renderStrip();
    var q = b3(W.erpDb);
    var dt = q.prepare('SELECT * FROM c_doctype WHERE c_doctype_id=?').get(Number(W.doc.doctypeId)) || {};
    var pickedByLine = {};
    W.steps.forEach(function (s, i) {
      var d = W.done[i];
      pickedByLine[s.line.line] = (d && !d.skipped && d.qty) ? d.qty : 0;
    });
    var ioLines = W.lines.map(function (l) { return { m_inoutline_id: l.m_inoutline_id, m_product_id: l.m_product_id, movementqty: l.qty }; });
    function pickedQtyOf(i) { return pickedByLine[W.lines[i].line]; }
    var inout = { m_inout_id: W.doc.id, docstatus: W.doc.docStatus };
    var gidBase = 'wh-pos-' + W.doc.id;
    var written = [];   // [{gid, ops}] — every group also WRITES BACK to the shared ledger blob (§S-2b)
    var r = POSCore.completeShipmentOps(inout, ioLines, dt, { pickedQtyOf: pickedQtyOf });
    var movements, via;
    if (r.ok) {
      via = 'completeShipmentOps(' + W.doc.doctypeId + ')';
      movements = r.movements;
      var g1 = await KernelOps.commitGroup(W.opDb, r.ops.map(function (o) { return { op_type: o.op_type, params: o }; }), { gid: gidBase + '-complete' });
      written.push({ gid: gidBase + '-complete', ops: r.ops });
      log('PICK-COMPLETE group gid=' + g1.gid + ' ops=' + (g1.ids ? g1.ids.length : 0) + ' committed=' + g1.committed);
    } else if (r.reason === 'confirm-gated') {
      // the W-WH-CONFIRM fold, live: deterministic ids off the walk's own op log (nextIds discipline)
      via = 'confirm-gate(' + W.doc.doctypeId + ')';
      var nR = W.opDb.exec("SELECT COUNT(*) FROM kernel_ops WHERE op_type='CREATE_DOCUMENT'");
      var cid = 970000 + (((nR[0] && Number(nR[0].values[0][0])) || 0) * 10) + 1;
      // client/org from the shipment row when the source carries it (seed); op-log docs inherit the
      // tenant context from the doctype row (same tenant — the ops themselves carry no client/org)
      var inoutFull = { m_inout_id: W.doc.id, c_doctype_id: W.doc.doctypeId, issotrx: 'Y', docstatus: W.doc.docStatus,
                        ref_inout_id: null,
                        ad_client_id: W.doc.adClientId != null ? W.doc.adClientId : dt.ad_client_id,
                        ad_org_id: W.doc.adOrgId != null ? W.doc.adOrgId : dt.ad_org_id };
      var spawn = InOutConfirm.createConfirmationOps(inoutFull, ioLines, dt, [], { confirmId: cid, lineIdOf: function (i) { return cid + 10 + i; } });
      await KernelOps.commitGroup(W.opDb, spawn.map(function (o) { return { op_type: o.op_type, params: o }; }), { gid: gidBase + '-confirm-spawn' });
      written.push({ gid: gidBase + '-confirm-spawn', ops: spawn });
      var clines = ioLines.map(function (l, i) {
        return { m_inoutlineconfirm_id: cid + 10 + i, m_inoutline_id: l.m_inoutline_id, m_product_id: l.m_product_id,
                 targetqty: l.movementqty, confirmedqty: pickedQtyOf(i), scrappedqty: 0 };
      });
      var doneOps = InOutConfirm.completeConfirmOps({ m_inoutconfirm_id: cid, confirmtype: spawn[0].confirmtype, processed: 'N' }, clines, inoutFull, dt, {});
      if (!doneOps.ok) { log('PICK-COMPLETE REFUSED confirm reason=' + doneOps.reason); return; }
      await KernelOps.commitGroup(W.opDb, doneOps.ops.map(function (o) { return { op_type: o.op_type, params: o }; }), { gid: gidBase + '-confirm-done' });
      written.push({ gid: gidBase + '-confirm-done', ops: doneOps.ops });
      var gate = InOutConfirm.completeInOutGate([{ m_inoutconfirm_id: cid, confirmtype: spawn[0].confirmtype, processed: 'Y' }]);
      if (!gate.ok) { log('PICK-COMPLETE GATE still open: ' + JSON.stringify(gate.open)); return; }
      var coOp = { op_type: 'SET_STATUS', table: 'M_InOut', id: W.doc.id, doc_status: 'CO', via: 'completeInOutGate→CO' };
      await KernelOps.commitGroup(W.opDb, [{ op_type: 'SET_STATUS', params: coOp }], { gid: gidBase + '-complete' });
      written.push({ gid: gidBase + '-complete', ops: [coOp] });
      movements = ioLines.map(function (l, i) { return { m_product_id: l.m_product_id, movementtype: 'C-', movementqty: pickedQtyOf(i) }; });
      log('PICK-COMPLETE confirm-fold cid=' + cid + ' type=' + spawn[0].confirmtype + ' confirmed=picked');
    } else {
      log('PICK-COMPLETE REFUSED reason=' + r.reason);
      ui.step.innerHTML = '<b>Cannot complete</b> — ' + r.reason;
      return;
    }
    W.doc.docStatus = 'CO';
    // the fold: on-hand moves by the PICKED qty (C- per product) — diff vs the walked confirmations
    var fold = ERPEngine.qtyOnHand(movements, {
      keyOf: function (e) { return e.m_product_id; },
      typeOf: function (e) { return e.movementtype; },
      absQtyOf: function (e) { return Math.abs(Number(e.movementqty)); }
    });
    var exp = {}, asked = 0, picked = 0;
    W.lines.forEach(function (l, i) { exp[l.m_product_id] = (exp[l.m_product_id] || 0) - pickedQtyOf(i); asked += l.qty; picked += pickedQtyOf(i); });
    var keys = Object.keys(exp).sort(), diffs = 0;
    keys.forEach(function (k) { if ((fold[k] || 0) !== exp[k]) { diffs++; log('FOLD MISMATCH ' + k + ' fold=' + fold[k] + ' expected=' + exp[k]); } });
    var chain = await KernelOps.verifyChain(W.opDb);
    log('PICK-COMPLETE inout=' + W.doc.id + ' CO via=' + via + ' picked=' + picked + '/' + asked +
      ' foldKeys=' + keys.length + ' diffs=' + diffs + ' chainOk=' + (chain.ok ? 'Y' : 'N'));
    await writebackToSidecar(written);
    await _clearWalkProgress(W.doc.id);   // §C-R2-8 sale sealed → drop the resume cache (hygiene)
    ui.step.innerHTML = '<b>Walk complete ✓</b> — Shipment ' + W.doc.id + ' CO, on-hand moved by picked qty (' +
      keys.length + ' product(s), ' + (diffs === 0 ? 'all match' : diffs + ' MISMATCH') + ')';
  }

  // §S-2b completion WRITE-BACK — one ledger, not a private log: the completion (and confirm) groups
  // are RE-COMMITTED into the ERP page's persisted op-log blob under the SAME deterministic gids
  // (commitGroup gid-idempotency = replay-safe) and the blob is persisted back. Without this the
  // shipment stays DR in the shared ledger and the selector would re-offer a picked doc (double-pick
  // door). Seed-source docs carry no live blob → named skip. Races vs the ERP page = §P-5, out of scope.
  async function writebackToSidecar(written) {
    if (W.doc.src !== 'oplog') { log('SIDECAR-WRITEBACK skip src=' + W.doc.src + ' (no live ledger blob — walk-local completion)'); return; }
    try {
      var buf = await _openCacheDB().then(function (idb) {
        if (!idb || !idb.objectStoreNames.contains('dbs')) { if (idb) idb.close(); return null; }
        return new Promise(function (ok) {
          var g = idb.transaction('dbs', 'readonly').objectStore('dbs').get('idmp_kanban_proj');
          g.onsuccess = function () { idb.close(); ok(g.result || null); };
          g.onerror = function () { idb.close(); ok(null); };
        });
      }).catch(function () { return null; });
      if (!buf) { log('SIDECAR-WRITEBACK skip (blob gone)'); return; }
      var sdb = new A._SQL.Database(new Uint8Array(buf));
      var n = 0;
      for (var i = 0; i < written.length; i++) {
        var w = written[i];
        var res = await KernelOps.commitGroup(sdb, w.ops.map(function (o) { return { op_type: o.op_type, params: o.params || o }; }), { gid: w.gid });
        if (res.committed) n++;
      }
      var out = sdb.export().buffer;
      sdb.close();
      await _openCacheDB().then(function (idb) {
        return new Promise(function (ok, bad) {
          var tx = idb.transaction('dbs', 'readwrite');
          tx.objectStore('dbs').put(out, 'idmp_kanban_proj');
          tx.oncomplete = function () { idb.close(); ok(); };
          tx.onerror = function () { idb.close(); bad(tx.error); };
        });
      });
      log('SIDECAR-WRITEBACK groups=' + n + '/' + written.length + ' key=idmp_kanban_proj bytes=' + out.byteLength + ' (selector will not re-offer ' + W.doc.id + ')');
    } catch (e) { log('SIDECAR-WRITEBACK fail: ' + e.message); }
  }

  // ── PICK AS A MISSION completion: the phone's report, nothing else ──
  // Every step done -> ONE pick-report (WHRoute.pickReport) handed to the Send-to-HQ outbox (A.queueHqFiles, viewer/task_mission.js). HQ's "Get from team" applies it (A.applyPickReport): an Update per pick on the
  // Pick Task Request, then the ERP's own Complete of the Inventory Move. The move is still Drafted here (W.doc.docStatus stays DR): it is completed at HQ, never on the phone.
  async function completeMission() {
    renderStrip();
    if (W.doc.reported) return;
    var rep = WHRoute.pickReport(W.mission, W.steps, W.done, { by: null, at: new Date().toISOString() }), picked = rep.picks.filter(function (p) { return p.qty > 0; }).length, q = null;
    if (typeof A.queueHqFiles === 'function') {
      var base = 'pick_' + String(W.mission.mission.id).replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40);
      try { q = await A.queueHqFiles([new File([JSON.stringify(rep, null, 1)], base + '_report.json', { type: 'application/json' })]); } catch (e) { log('PICK-REPORT err ' + (e && e.message)); }
    }
    log('PICK-REPORT mission=' + W.mission.mission.id + ' request=' + rep.request + ' picks=' + rep.picks.length + ' picked=' + picked + ' qty=[' + rep.picks.map(function (p) { return p.qty; }).join(',') + '] queued=' + !!(q && q.id) + ' (no stock, no ledger op on the phone)');
    if (q && q.id) { W.doc.reported = true; ui.step.innerHTML = '<b>' + tl('pick_sent', { n: picked, of: rep.picks.length }, 'Pick report sent to HQ: {n} of {of} picked.') + '</b>'; say(ui.step.textContent); }
    else ui.step.innerHTML = '<b>Could not keep the pick report on this phone.</b>';
  }

  // ── §S-5 completion: a POS shipment (completePos) or the pick mission's report; the movement route's own SET_STATUS + ENACT_MOVE fold is gone (the ERP's Complete replaces it) ──
  async function complete() {
    if (W.doc && W.doc.kind === 'pos-inout') return completePos();
    if (W.doc && W.doc.kind === 'pick-mission') return completeMission();
  }

  // ── open/close/toggle ──
  async function hasPosDocs() { try { await ensureDeps(); return (seedPosDocs().concat(await readPosSidecarDocs())).length > 0; } catch (e) { return false; } }
  async function open(o) {
    if (!W.gate) { if (A && A.status) A.status.textContent = 'No locator-GUID bins in this model'; return; }
    if (!W.mission && !(window._caps && window._caps.phone) && A.lazy && !(await hasPosDocs())) {   // HQ, nothing loaded to walk: the pill PREPARES the pick mission (the ERP record + its file)
      log('OPEN hq -> prepare the pick mission'); try { await A.lazy('missionproc'); await A.lazy('pickmodel'); await A.preparePickMissionUi(); } catch (e) { log('PREPARE fail: ' + e.message); say('Pick mission: ' + e.message); } return;
    }
    ensureUI();
    try { await ensureDeps(); } catch (e) { log('OPEN fail deps: ' + e.message); if (A.status) A.status.textContent = 'Walk: ' + e.message; return; }
    if (!window.WHRoute) { log('OPEN fail wh_route.js not loaded'); return; }
    W.open = true;
    ui.strip.style.display = 'flex';
    if (ui.counter) ui.counter.style.display = '';  // §C-R2-2 counter visible in walk mode
    // §S-3 / §C-R2-5 walk mode ENGAGES — clear ALL BIM 3-dot chrome behind the walk: BOTH the pill
    // strip (#mobile-pill) AND its ⋯ trigger button (#mobile-trigger). Hiding only the strip left the
    // ⋯ reachable bottom-right (live-test 2026-06-14) — the walk is its own mode, nothing 3-dot behind.
    var bar = document.getElementById('mobile-pill');
    var trg = document.getElementById('mobile-trigger');
    if (bar) { W._barDisplay = bar.style.display; bar.style.display = 'none'; }
    if (trg) { W._trgDisplay = trg.style.display; trg.style.display = 'none'; }
    log('MODE walk-on (BIM pill+trigger hidden §C-R2-5 nopill)');
    if (!W.steps.length) {
      await draftPick();
      if (!W.lines.length) { log('OPEN none (no pick mission loaded, no open shipment)'); say(tl('pick_none_here', null, 'No pick mission on this device. Open one from Missions.')); close(); return; }
      buildRoute(); W.idx = 0;
      await restoreWalkProgress();   // §C-R2-8 cross-reload: re-pick the same sale → restore W.done from IDB
    } else {
      // §C-R2-8 resume same walk state within the same session (W.steps + W.done preserved across close/open)
      log('RESUME steps=' + W.steps.length + ' idx=' + W.idx + ' done=' + doneCount() + ' (state preserved)');
    }
    if (ui.routeDrawer) { ui.routeOpen = true; renderRouteDrawer(); }  // §C-4 auto-expand once at walk start
    log('OPEN steps=' + W.steps.length + ' doc=' + W.doc.id + ' status=' + W.doc.docStatus);
    advance();
  }
  function close() {
    W.open = false;
    closeScan();
    if (ui.strip) ui.strip.style.display = 'none';
    if (ui.counter) ui.counter.style.display = 'none';  // §C-R2-2 hide counter
    if (ui.routeDrawer) ui.routeDrawer.style.display = 'none';
    if (ui.loc) ui.loc.style.display = 'none';
    // restore the BIM chrome exactly as it was (walk mode OFF → back to BIM view)
    var bar = document.getElementById('mobile-pill');
    var trg = document.getElementById('mobile-trigger');
    if (bar) bar.style.display = (W._barDisplay != null ? W._barDisplay : '');
    if (trg) trg.style.display = (W._trgDisplay != null ? W._trgDisplay : '');
    log('MODE walk-off (BIM pill+trigger restored)');
    _clearDepth();
    if (W.xrayWasOff && A.xrayOn && A.toggleXray) { A.toggleXray(); W.xrayWasOff = false; }
    if (A.markDirty) A.markDirty();
    log('CLOSE');
  }
  // the phone loads a pick mission (viewer/task_mission.js loadMission hands a `kind:'pick'` file here): the walk follows ITS tasks, in HQ's order, and ends in the report
  window.WHWalk.openMission = async function (file) {
    if (!file || !file.mission || file.mission.kind !== 'pick' || !(file.tasks || []).some(function (t) { return t && t.pick; })) { log('MISSION refused (not a pick mission file)'); return false; }
    if (W.open) close();
    W.mission = file; W.steps = []; W.done = []; W.idx = 0; W.lines = []; W.doc = null;
    log('MISSION pick ' + file.mission.id + ' tasks=' + file.tasks.length);
    await open({ mission: true });
    return W.open;
  };
  window.WHWalk.toggle = function () { if (W.open) close(); else open(); };
  window.WHWalk.isOpen = function () { return !!W.open; };

  console.log('§WH-WALK loaded (data-gated pick-walk lens, SPATIAL_PICKING_SPEC §S-3..§S-5)');
})();
