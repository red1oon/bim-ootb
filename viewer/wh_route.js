// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/**
 * wh_route.js — SPATIAL PICKING §S-2: the pick list → route verb.
 *   Spec: docs/SPATIAL_PICKING_SPEC.md §S-2 — Witness: W-WH-ROUTE (scripts/poc_wh_route.js).
 *
 * Separation contract (same as erp_engine.js): PURE logic only. No DB binding, no
 * Date.now / Math.random / DOM / network — deterministic (replay/dry-run safe).
 * The host injects the m_bom_line rows (from the compiled warehouse db, §S-1) and
 * the pick-list lines (from the drafted M_Movement / M_InOut doc); this module only
 * ORDERS the walk.
 *
 * Route = ORDER BY the recipe tree's walk sequence (aisle/rack/bin — the ROUTE verb's
 * order rides m_bom_line.ordinal, stamped by scripts/compile_warehouse.js), NOT by
 * line number. A line whose locator is OFF-MODEL surfaces as an explicit
 * `unroutable:true` step at the route tail — NEVER silently dropped (§FALSIFIER).
 */
'use strict';
// UMD (the erp_engine.js tail, verbatim discipline: the browser copy is a UMD of THIS file, no silent fork) —
// node: module.exports · browser: window.WHRoute (viewer/wh_walk.js consumes it, §S-3).
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.WHRoute = api;
})(typeof window !== 'undefined' ? window : null, function () {

  // ── treeFromBom(bomLines) — EXTRACT the walk tree from the compiled warehouse db ──
  // bomLines = m_bom_line rows [{bom_id, child_product_id, role, ordinal, element_ref}].
  // BIN lines carry the walk sequence: walk_seq = ordinal (compile_warehouse.js stamps it
  // aisle-by-aisle, rack-by-rack — W-WH-COMPILE), element_ref = JSON array of m_locator_id.
  // RACK lines recover each rack's aisle (bom_id of the line whose child is the rack).
  // Returns { order:[locatorId…], byLocator:{ locId:{walk_seq, rack, aisle} } }.
  function treeFromBom(bomLines) {
    var aisleOfRack = {}, rackRef = {};
    bomLines.forEach(function (l) {
      if (l.role === 'RACK') { aisleOfRack[l.child_product_id] = l.bom_id; rackRef[l.child_product_id] = l.element_ref || null; }   // a RACK line's element_ref = the rack's own short name ('HQ'), compile_warehouse.js
    });
    var bins = [];
    bomLines.forEach(function (l) {
      if (l.role !== 'BIN' || !l.element_ref) return;
      var locs;
      try { locs = JSON.parse(l.element_ref); } catch (e) { return; }
      (locs || []).forEach(function (locId, idx) {
        bins.push({ locator: String(locId), walk_seq: l.ordinal, idx: idx,
                    rack: l.bom_id, aisle: aisleOfRack[l.bom_id] || null });
      });
    });
    // canonical visit order: (ordinal, in-ref index, locator) — total + deterministic.
    bins.sort(function (a, b) {
      return (a.walk_seq - b.walk_seq) || (a.idx - b.idx) ||
             (a.locator < b.locator ? -1 : a.locator > b.locator ? 1 : 0);
    });
    var byLocator = {}, order = [];
    bins.forEach(function (b, i) {
      if (byLocator[b.locator]) return;           // a locator appears once (W-WH-COMPILE bijection)
      byLocator[b.locator] = { walk_seq: b.walk_seq, walkIndex: i, rack: b.rack, aisle: b.aisle, rackRef: rackRef[b.rack] || null };
      order.push(b.locator);
    });
    return { order: order, byLocator: byLocator };
  }

  // ── route(lines, tree, opts) — §S-2 the pure route verb ──
  // lines: pick-list lines (drafted M_Movement / M_InOut lines). tree: treeFromBom output.
  // opts.locatorOf(line) -> the locator the picker must WALK TO (default line.m_locator_id —
  //   the pick source; put-away reverses via opts, §S-6, same verb).
  // opts.lineKey(line)   -> stable identity for the deterministic tiebreak (default
  //   line.m_movementline_id, else line.line).
  // Returns [step]: { step, of, m_locator_id, rack, aisle, walk_seq, unroutable, line } —
  // every input line EXACTLY once; same lines + same tree ⇒ same route (no clock, no RNG,
  // input ORDER does not matter — the tiebreak is the line's own key, not array position).
  function route(lines, tree, opts) {
    opts = opts || {};
    var locatorOf = opts.locatorOf || function (l) { return l.m_locator_id; };
    var lineKey = opts.lineKey || function (l) {
      return l.m_movementline_id != null ? l.m_movementline_id : l.line;
    };
    var routable = [], unroutable = [];
    lines.forEach(function (l) {
      var loc = String(locatorOf(l));
      var node = tree.byLocator[loc];
      if (node) routable.push({ line: l, loc: loc, node: node, key: lineKey(l) });
      else unroutable.push({ line: l, loc: loc, key: lineKey(l) });   // §FALSIFIER: surfaced, never dropped
    });
    function byKey(a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; }
    routable.sort(function (a, b) { return (a.node.walkIndex - b.node.walkIndex) || byKey(a, b); });
    unroutable.sort(byKey);
    var n = lines.length;
    var steps = routable.map(function (r, i) {
      return { step: i + 1, of: n, m_locator_id: r.loc, rack: r.node.rack, aisle: r.node.aisle,
               walk_seq: r.node.walk_seq, unroutable: false, line: r.line };
    });
    unroutable.forEach(function (u, j) {
      steps.push({ step: routable.length + j + 1, of: n, m_locator_id: u.loc, rack: null, aisle: null,
                   walk_seq: null, unroutable: true, line: u.line });
    });
    return steps;
  }

  // ── openPosDocsFromOps(rows) — §S-2b: the SIDECAR fold of the selector ──
  // Implementing docs/SPATIAL_PICKING_SPEC.md §S-2b — Witness: W-WH-POS-PICK.
  // rows = kernel_ops rows [{gid, parameters}] (parameters = the committed op, JSON string or object —
  // commitGroup stores the caller's {op_type, params:o} param object verbatim). PURE fold, op shapes
  // EXTRACTED from pos_core/erp_engine verbatim:
  //   CREATE_DOCUMENT C_Order with c_pos_id        ⇒ a POS order (POS_ORDER_SPEC header carries c_pos_id)
  //   CREATE_DOCUMENT M_InOut, source_id ∈ orders  ⇒ its shipment (createShipment: source_id = c_order_id)
  //   CREATE_LINE M_InOutLine in the SAME gid      ⇒ its lines — buildDoc emits NO line→doc id; gid
  //                                                  adjacency IS the link. The line's ledger identity
  //                                                  is its source_line_id (the deterministic
  //                                                  c_orderline_id) — the only key the log carries.
  //   SET_STATUS M_InOut (latest per id)           ⇒ folded status; open = born-DR with no CO/RE.
  // The WR cash-and-carry sale self-filters: its SET_STATUS M_InOut CO is IN-GROUP (W-POS-WR).
  function openPosDocsFromOps(rows) {
    var posOrders = {}, ships = [], status = {}, lastShipByGid = {};
    (rows || []).forEach(function (r) {
      var p = r.parameters;
      if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return; } }
      p = p && p.params ? p.params : p;               // unwrap the legacy nested shape (logMovements idiom)
      if (!p || !p.op_type) return;
      if (p.op_type === 'CREATE_DOCUMENT' && p.table === 'C_Order' && p.c_pos_id != null) {
        posOrders[p.c_order_id] = true;
      } else if (p.op_type === 'CREATE_DOCUMENT' && p.table === 'M_InOut' && posOrders[p.source_id]) {
        var ship = { m_inout_id: p.m_inout_id, c_order_id: p.source_id, c_doctype_id: p.c_doctype_id,
                     m_warehouse_id: p.m_warehouse_id, movementtype: p.movementtype, lines: [], src: 'oplog' };
        ships.push(ship); lastShipByGid[r.gid] = ship;
      } else if (p.op_type === 'CREATE_LINE' && p.table === 'M_InOutLine' && lastShipByGid[r.gid]) {
        lastShipByGid[r.gid].lines.push({ m_inoutline_id: p.source_line_id, m_product_id: p.m_product_id,
                                          movementqty: p.movementqty });
      } else if (p.op_type === 'SET_STATUS' && p.table === 'M_InOut' && p.id != null) {
        status[p.id] = p.doc_status;
      }
    });
    return ships.filter(function (s) {
      var st = status[s.m_inout_id];
      return st !== 'CO' && st !== 'RE' && st !== 'VO';   // open only — a completed/reversed doc never routes
    }).map(function (s) { s.docstatus = status[s.m_inout_id] || 'DR'; return s; });
  }

  // ── missionSteps(file) / pickReport(file, steps, done, o) — PICK AS A MISSION (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "PICK AS A MISSION", 2026-12-09) ──
  // The phone walks the tasks of a pick mission file (viewer/mission_processor.js A.prepareMovementMission): the ORDER is HQ's (task.seq = WHRoute.route order over the movement's lines), the steps have the
  // SAME shape route() returns, so the walk, the talk hooks and the cue read them unchanged. missionSteps -> { steps, names:{productId:name}, locVal:{binId:name} }; pickReport builds what the phone sends back:
  // { v:1, kind:'pick-report', mission, request (R_Request_UU), movement, picks:[{ task, line (M_MovementLine_ID), qty, bin, product }], by, at } - every step once, a step not picked = qty 0. No stock, no ledger op.
  function missionSteps(file) {
    var tasks = ((file && file.tasks) || []).filter(function (t) { return t && t.pick; }).slice().sort(function (a, b) { return a.seq - b.seq; }), names = {}, locVal = {};
    var steps = tasks.map(function (t, i) {
      var p = t.pick; names[p.product] = p.product_name; locVal[p.bin] = p.bin_name;
      return { step: i + 1, of: tasks.length, m_locator_id: String(p.bin), rack: null, aisle: null, walk_seq: null, unroutable: false, task: t.id, abl: p.abl || null,   // abl: HQ's ABL label rides in the file (PHONE MEMORY GUARD 2)
               line: { line: p.line_no, m_movementline_id: p.line, m_product_id: p.product, qty: p.qty, m_locator_id: p.bin, m_locatorto_id: p.to } };
    });
    return { steps: steps, names: names, locVal: locVal };
  }
  function pickReport(file, steps, done, o) {
    o = o || {};
    return { v: 1, kind: 'pick-report', mission: file.mission.id, request: file.mission.request, movement: file.mission.movement ? file.mission.movement.id : null, c_project_id: file.mission.c_project_id || null, by: o.by || null, at: o.at,   /* the record the pick serves: an Inventory Move or a Project (Issue to Project) */
      picks: steps.map(function (s, i) { var d = done[i]; return { task: s.task, line: s.line.m_movementline_id, qty: d && !d.skipped ? Number(d.qty) : 0, bin: s.m_locator_id, product: s.line.m_product_id }; }) };
  }

  // ── LOCATOR OVERLAY (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "QR SIGNPOST" (d), WAREHOUSE STREAM item 4) — PURE ──
  // realLevel(locatorRow) -> the Level a locator REALLY carries, else null. iDempiere M_Locator X/Y/Z = Aisle/Bin/Level (org.adempiere.base I_M_Locator.java L200-235); the GardenWorld seed fills them
  //   with the locator's own name or '0','0','0' (measured 2026-12-09) - neither is a level (NL rule 4: never invented).
  function realLevel(loc) {
    if (!loc) return null; var x = String(loc.x == null ? '' : loc.x).trim(), y = String(loc.y == null ? '' : loc.y).trim(), z = String(loc.z == null ? '' : loc.z).trim();
    if (!z || z === String(loc.value == null ? '' : loc.value).trim() || (x === '0' && y === '0' && z === '0')) return null;
    return z;
  }
  // ablOf(tree, locId, level) -> { aisle, rack, bin, level, label, short } from the compiled warehouse BOM (AISLE_A > RACK_HQ > the bin): label "Aisle A · HQ · 101" (+ " · Level <z>" only when real),
  //   short "A 101" = Aisle-Bin(-Level), the glasses' 1-3 word strip label (NL rule 11; the rack stays in the phone's label). null for a bin outside the BOM (never guessed).
  function ablOf(tree, locId, level) {
    var b = tree && tree.byLocator && tree.byLocator[String(locId)]; if (!b) return null;
    var aisle = String(b.aisle || '').replace(/^AISLE_/, ''), rack = b.rackRef || String(b.rack || '').replace(/^RACK_/, ''), bin = String(locId), lv = level == null || level === '' ? null : String(level);
    return { aisle: aisle, rack: rack, bin: bin, level: lv, label: 'Aisle ' + aisle + ' · ' + rack + ' · ' + bin + (lv != null ? ' · Level ' + lv : ''), short: aisle + ' ' + bin + (lv != null ? ' L' + lv : '') };
  }
  // overlayAt(steps, idx) -> { before, now, after } = steps[idx-1], steps[idx], steps[idx+1] of the route (null past an end); strip(ov) -> the glasses' flat row [before ✓] — [NOW] — [after]
  function overlayAt(steps, idx) { var S = steps || []; return { before: idx > 0 ? S[idx - 1] || null : null, now: S[idx] || null, after: S[idx + 1] || null }; }
  function stripOf(ov) {
    return ['before', 'now', 'after'].map(function (k) { var st = ov && ov[k]; return st ? { at: k, bin: String(st.m_locator_id), label: (st.abl && st.abl.short) || String(st.m_locator_id), done: k === 'before' } : null; }).filter(Boolean);
  }

  // ── scanClass(raw, targetId, knownBins) — QR SIGNPOST rules 2-3 + W-QR-ANCHOR Q8 (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "QR SIGNPOST"), the pick walk's scan gate decision, PURE ──
  // A label's payload is an id the model already knows: a bin's printed m_locator_id (optionally 'WH:<id>'; guid == m_locator_id, the walk's data gate). Anything else - a URL, a script, junk,
  // a 10 kB string, a known id with a suffix - is REFUSED before it is used for anything: the caller never follows, fetches or writes it. knownBins = {id: ...} (the model's bins).
  //   -> { kind: 'target', code } the current step's bin (= the confirm) · { kind: 'anchor', code } another known bin (the anchor moves, nothing is posted) · { kind: 'refused', why } (too-long | not-an-id | unknown)
  var SCAN_MAX = 64;
  function scanClass(raw, targetId, knownBins) {
    var s = raw == null ? '' : String(raw);
    if (s.length > SCAN_MAX) return { kind: 'refused', why: 'too-long' };
    var code = s.trim().replace(/^WH:/i, '');
    if (!/^[0-9]{1,12}$/.test(code)) return { kind: 'refused', why: 'not-an-id' };
    if (code === String(targetId)) return { kind: 'target', code: code };
    if (knownBins && Object.prototype.hasOwnProperty.call(knownBins, code)) return { kind: 'anchor', code: code };
    return { kind: 'refused', why: 'unknown' };
  }

  return { treeFromBom: treeFromBom, route: route, missionSteps: missionSteps, pickReport: pickReport, scanClass: scanClass, realLevel: realLevel, ablOf: ablOf, overlayAt: overlayAt, stripOf: stripOf,
           openPosDocsFromOps: openPosDocsFromOps };
});
