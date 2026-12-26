// sdg_cascade.js — §SDG-CASCADE (W-SDG-CASCADE-MODELLER): the HOSTED-BY ride, the SDG forward-fold cascade in the
// modeller. When a HOST (wall) moves, its hosted FILLINGS (door/window) ride by the SAME delta — resolved through
// the §ARC-1 featureId↔guid bridge over the REAL rel_fills_host edges (window.swXEdges.fills). See
// RESUME_ARC_EDITABLE_SUBSTRATE.md "slice (2)" + SPATIAL_DEPENDENCY_GRAPH.md §FORWARD.
//
// DIRECTIONAL: a host drags its fillings; a filling does NOT drag its host (you can slide a door without dragging
// the wall). ONE HOP (wall→door; doors are never hosts). PURE RIGID TRANSLATION by the host's delta → the door's
// offset to the wall is invariant → rosetta-invertible (apply −delta recovers the original; 0.000mm round-trip).
// NON-INVENT: rides only on edges the extractor recovered (provenance ifc:recovered); fabricates no relationship.
//
// Dual-export (window + node) like arc_editable.js / cross_edges.js, so the value witness runs pure-node.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SdgCascade = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  // stretchRide(commands, guidByFid, fidByGuid, fills, boxByFid) → { commands, riders }
  // Implementing RESUME_CASCADE_INTO_STRETCH.md §STRETCH-RIDE — Witness: W-STRETCH-RIDE.
  // A grid edit's per-feature commands (gridmove.computeCommands) classify EVERY authored mesh independently —
  // doors/windows included — so a filling can receive its own TRANSLATE (divorcing from a scaled host) or its own
  // SCALE (a stretched door — wrong). The REAL rel_fills_host relation overrides the engine's independent view:
  //   - the rider's OWN commands are STRIPPED from the list (returned `commands`), and
  //   - the rider gets ONE induced move (returned `riders`: [{featureId, dx, dy, dz}]) derived from its HOST's
  //     commands applied IN ORDER to the rider's pre-stretch centre c and the host's pre-stretch min m on the
  //     command axis — the SAME anchored-min mapping the fold applies to the host itself (bonsai_library.js
  //     foldInsert gridCmds branch / bonsai_kernel_worker.js):
  //       TRANSLATE {delta d}:            c += d;  m += d                    (rider delta accumulates +d)
  //       SCALE {newScale f, translateDelta t}:  c' = f·c + m·(1−f) + t;  m += t   (delta accumulates (f−1)·(c−m)+t)
  //     ⇒ the rider keeps its PROPORTIONAL position along the host ((c−m)/extent invariant) and its extent NEVER
  //     changes (no SCALE ever reaches a filling). A filling whose host has NO command keeps its own engine command
  //     untouched (it attached to a gridline on its own merit). NON-INVENT: host↔filling comes ONLY from the
  //     recovered rel_fills_host edges through the §ARC-1 bridge — no proximity heuristics.
  //   boxByFid: featureId → [minx,maxx,miny,maxy,minz,maxz] AABBs snapshotted BEFORE the commit (the _gateBoxes
  //   shape). A rider or host with no pre-state box is SKIPPED whole (no ride, no strip — byte-identical fallback:
  //   never strip a command we cannot honestly replace). Pure — no window/THREE access.
  function stretchRide(commands, guidByFid, fidByGuid, fills, boxByFid) {
    var out = { commands: commands, riders: [] };
    if (!Array.isArray(commands) || !commands.length || !guidByFid || !fidByGuid || !Array.isArray(fills) || !boxByFid) return out;
    var AX = { x: 0, y: 1, z: 2 };
    var byFid = {};                                             // host featureId → its commands, IN LIST ORDER
    for (var i = 0; i < commands.length; i++) { var cm = commands[i]; if (cm && cm.featureId != null) (byFid[cm.featureId] = byFid[cm.featureId] || []).push(cm); }
    var riders = [], ridden = {};                               // ridden: rider fid → 1 (dedupe + strip set)
    for (var j = 0; j < fills.length; j++) {
      var e = fills[j];
      var hfid = fidByGuid[e.host_guid], rfid = fidByGuid[e.filling_guid];
      if (hfid == null || rfid == null || !byFid[hfid]) continue;   // ride ONLY when the HOST has a command
      if (ridden[rfid]) continue;                                   // one ride per filling (first host wins)
      var hb = boxByFid[hfid], rb = boxByFid[rfid];
      if (!hb || !rb) continue;                                     // no honest pre-state → leave the engine's view alone
      var c3 = [(rb[0] + rb[1]) / 2, (rb[2] + rb[3]) / 2, (rb[4] + rb[5]) / 2];   // rider pre-stretch centre
      var m3 = [hb[0], hb[2], hb[4]];                                             // host pre-stretch min per axis
      var d3 = [0, 0, 0], cmds = byFid[hfid];
      for (var k = 0; k < cmds.length; k++) {
        var cmd = cmds[k], a = AX[cmd.axis];
        if (cmd.axis === 'n') {                                     // SPEC_MOVE_GRID.md §12: along the line's own direction; cmd.low = the host's low edge along it
          var by = cmd.action === 'TRANSLATE' ? cmd.delta || 0 : ((cmd.newScale != null ? cmd.newScale : 1) - 1) * (c3[0] * cmd.n[0] + c3[1] * cmd.n[1] - cmd.low) + (cmd.translateDelta || 0);
          for (var q = 0; q < 2; q++) { c3[q] += by * cmd.n[q]; d3[q] += by * cmd.n[q]; } continue;
        }
        if (a == null) continue;                                    // axis-less command (ROOF_LIFT) → no plan-axis ride
        if (cmd.action === 'TRANSLATE') {
          var d = cmd.delta || 0; c3[a] += d; m3[a] += d; d3[a] += d;
        } else {                                                    // SCALE semantics — mirror the fold's else-branch
          var f = cmd.newScale != null ? cmd.newScale : 1, t = cmd.translateDelta || 0;
          var nc = f * c3[a] + m3[a] * (1 - f) + t;
          d3[a] += nc - c3[a]; c3[a] = nc; m3[a] += t;
        }
      }
      ridden[rfid] = 1;
      if (Math.abs(d3[0]) > 1e-12 || Math.abs(d3[1]) > 1e-12 || Math.abs(d3[2]) > 1e-12)
        riders.push({ featureId: rfid, dx: d3[0], dy: d3[1], dz: d3[2] });
    }
    if (!Object.keys(ridden).length) return out;                    // no rider touched → the input list, untouched
    out.commands = commands.filter(function (c) { return !(c && c.featureId != null && ridden[c.featureId]); });
    out.riders = riders;
    return out;
  }

  // relationIndex(fills, fidByGuid, guidByFid) → the ONE relation index (SPEC_INCREMENTAL_FOLD.md §5.2, step §5.6-1:
  // the EXTRACTED set only — rel_fills_host rows as read by cross_edges.js, resolved through the §ARC-1 bridge).
  // Built once per (fills array, its length, bridge objects) and memoised, so every reader of the same inputs asks the
  // same object (window.Bonsai.relations, ridersFor, the gate's _gateRel). Read-only: it never edits the edges.
  //   byHostGuid[g] → [fillingFid…] in fills order (the ride: a host matched by its guid, a filling that resolves to a fid)
  //   pairs        → [{host, child, opening}] every fills row whose host AND filling resolve, in fills order
  //   hostOf[fid]  → host fid of a filling (the LAST resolved row wins, as _gateRel's loop always did)
  //   kindOf[fid]  → 'fills-opening' (the §5.3 kind name of a rel_fills_host relation)
  var _relMemo = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function relationIndex(fills, fidByGuid, guidByFid) {
    if (!Array.isArray(fills) || !fidByGuid) return null;
    var hit = _relMemo && _relMemo.get(fills);
    if (hit && hit.len === fills.length && hit.fbg === fidByGuid && hit.gbf === guidByFid) return hit.idx;
    var byHostGuid = {}, pairs = [], hostOf = {}, kindOf = {}, childrenByFid = {};
    for (var j = 0; j < fills.length; j++) {
      var e = fills[j];
      if (!e) continue;
      var rfid = e.filling_guid != null ? fidByGuid[e.filling_guid] : null;
      if (rfid != null && e.host_guid != null) (byHostGuid[e.host_guid] = byHostGuid[e.host_guid] || []).push(rfid);
      var hfid = fidByGuid[e.host_guid];
      if (hfid != null && rfid != null) {
        pairs.push({ host: hfid, child: rfid, opening: e.opening_guid != null ? e.opening_guid : null });
        hostOf[rfid] = hfid; kindOf[rfid] = 'fills-opening';
        (childrenByFid[hfid] = childrenByFid[hfid] || []).push(rfid);
      }
    }
    var idx = {
      source: 'extracted', rows: fills.length, byHostGuid: byHostGuid, pairs: pairs, hostOf: hostOf, kindOf: kindOf,
      // childrenOf(fid): the fillings of the host fid, through ITS guid (the ride's own lookup), deduped, fills order
      childrenOf: function (fid) {
        var g = guidByFid ? guidByFid[fid] : null, out = [], seen = {};
        var list = g != null ? (byHostGuid[g] || []) : (childrenByFid[fid] || []);
        for (var i = 0; i < list.length; i++) if (!seen[list[i]]) { seen[list[i]] = 1; out.push(list[i]); }
        return out;
      }
    };
    if (_relMemo) _relMemo.set(fills, { len: fills.length, fbg: fidByGuid, gbf: guidByFid, idx: idx });
    return idx;
  }

  // ── link rows (SPEC_INCREMENTAL_FOLD.md §5.3) ────────────────────────────────────────────────────────────────────────────────────────
  // LINK_KINDS: the kinds a GEOM_LINK row may carry (§5.3: fills-opening first). A row of another kind is refused at commit.
  var LINK_KINDS = ['fills-opening'];
  // linkRow(o) → {child, host|null, kind, via, id} for a GEOM_LINK / GEOM_UNLINK row, else null
  function linkRow(o) {
    if (!o || (o.op_type !== 'GEOM_LINK' && o.op_type !== 'GEOM_UNLINK')) return null;
    var P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || o.params || {});
    if (P.child == null) return null;
    return o.op_type === 'GEOM_LINK' ? { child: P.child, host: P.host, kind: P.kind || null, via: P.via != null ? P.via : null, id: o.id }
      : { child: P.child, host: null, kind: null, via: null, id: o.id };
  }
  // linkRows(o) → the links ONE row makes: a GEOM_LINK / GEOM_UNLINK row its one; §3b.2 SPLIT (prompts/SPEC_LEVELS_JOINS.md §3b.2): a wall row that
  // is the second piece of a split re-hosts the doors / windows of the holes it took (split.riders, via = their cut) — the same link state, in op order
  function linkRows(o) {
    var L = linkRow(o); if (L) return [L];
    if (!o || o.op_type !== 'GEOM_WALL') return null;
    var P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || o.params || {}), S = P.split;
    if (!S || !Array.isArray(S.riders) || !S.riders.length) return null;
    return S.riders.map(function (r) { return { child: r.fid, host: o.id, kind: 'fills-opening', via: r.via != null ? r.via : null, id: o.id }; });
  }
  // linksFrom(ops) → Map child → link state, the rows applied in op order (the latest row for a child wins; an UNLINK leaves host null)
  function linksFrom(ops) {
    var m = new Map();
    for (var i = 0; i < (ops || []).length; i++) { var Ls = linkRows(ops[i]); if (Ls) Ls.forEach(function (L) { m.set(L.child, L); }); }
    return m;
  }
  // withLinks(ext, links) → the index with the link rows applied over the extracted one (§5.2: extracted first, link rows over it).
  // Same reader API as relationIndex (childrenOf, hostOf, kindOf, pairs). A child named by a link row takes its host from that row only
  // (re-hosted or unlinked); every other child keeps its extracted host. ext may be null (no building edges on this page): links alone.
  function withLinks(ext, links) {
    if (!links || !links.size) return ext;
    var kids = {}, hostOf = {}, kindOf = {}, viaOf = {}, pairs = [];
    if (ext) {
      Object.keys(ext.hostOf).forEach(function (c) { if (!links.has(+c)) { hostOf[c] = ext.hostOf[c]; kindOf[c] = ext.kindOf[c]; } });
      ext.pairs.forEach(function (p) { if (!links.has(p.child)) pairs.push(p); });
    }
    links.forEach(function (L) {
      if (L.host == null) return;
      hostOf[L.child] = L.host; kindOf[L.child] = L.kind; viaOf[L.child] = L.via;
      (kids[L.host] = kids[L.host] || []).push(L.child);
      pairs.push({ host: L.host, child: L.child, opening: null, via: L.via, link: L.id });
    });
    return {
      source: ext ? 'extracted+links' : 'links', rows: ext ? ext.rows : 0, byHostGuid: ext ? ext.byHostGuid : {}, pairs: pairs, hostOf: hostOf, kindOf: kindOf,
      viaOf: viaOf, links: links, ext: ext,
      childrenOf: function (fid) {
        var out = [], seen = {};
        var a = ext ? ext.childrenOf(fid) : [];
        for (var i = 0; i < a.length; i++) if (!links.has(a[i]) && !seen[a[i]]) { seen[a[i]] = 1; out.push(a[i]); }
        var b = kids[fid] || [];
        for (var j = 0; j < b.length; j++) if (!seen[b[j]]) { seen[b[j]] = 1; out.push(b[j]); }
        return out;
      }
    };
  }
  // linkRefusal(idx, child, host, kind, isActive) → null (ok) | reason. §5.3: refused at commit — a kind not in LINK_KINDS, a host that is
  // not an active feature, a child linked to itself, a link that closes a cycle (the host's own host chain reaches the child).
  function linkRefusal(idx, child, host, kind, isActive) {
    if (LINK_KINDS.indexOf(kind) < 0) return 'kind';
    if (child == null || host == null) return 'missing';
    if (String(child) === String(host)) return 'self';
    if (isActive && !isActive(host)) return 'host-not-active';
    var h = host, seen = {};
    while (h != null && !seen[h]) {
      seen[h] = 1;
      if (String(h) === String(child)) return 'cycle';
      h = idx && idx.hostOf[h] != null ? idx.hostOf[h] : null;
    }
    // a child whose own riders include the host also closes a loop (the host rides the child)
    if (idx && rideClosure(idx, child).some(function (k) { return String(k) === String(host); })) return 'cycle';
    return null;
  }

  // rideClosure(idx, hostFid) → [fid…]: everything that rides the host (SPEC_INCREMENTAL_FOLD.md §5.4 derived ride): its children, then
  // THEIR children, breadth-first in host order (one hop, then down the chain), each once; the host itself never (a cycle stops here).
  // The ONE definition used by the commit (which host rows may carry ride:'derived') and by the fold (which features the row moves).
  function rideClosure(idx, hostFid) {
    if (!idx || hostFid == null) return [];
    var out = [], seen = {}, q = [hostFid];
    seen[hostFid] = 1;
    for (var i = 0; i < q.length; i++) {
      var kids = idx.childrenOf(q[i]);
      for (var j = 0; j < kids.length; j++) { var k = kids[j]; if (seen[k]) continue; seen[k] = 1; out.push(k); q.push(k); }
    }
    return out;
  }

  // ridersFor(movedFids, guidByFid, fidByGuid, fills, movedSet?) → [riderFid]
  //   the hosted FILLINGS of the moved HOSTS, deduped, excluding anything already in the moved set. Pure.
  //   guidByFid: featureId → guid (window.__arcGuidByFid)   fidByGuid: guid → featureId (window.__arcFidByGuid)
  //   fills: window.swXEdges.fills rows {host_guid, filling_guid, …}
  //   A READER of relationIndex (§5.2: one source), not a second scan of the edges.
  function ridersFor(movedFids, guidByFid, fidByGuid, fills, movedSet) {
    var out = [], seen = {};
    if (!Array.isArray(movedFids) || !guidByFid || !fidByGuid || !Array.isArray(fills)) return out;
    movedSet = movedSet || new Set(movedFids);
    var idx = relationIndex(fills, fidByGuid, guidByFid);
    for (var i = 0; i < movedFids.length; i++) {
      var g = guidByFid[movedFids[i]];
      if (g == null) continue;                                  // a moved synthetic primitive (no guid) → no ride
      var kids = idx.byHostGuid[g] || [];                       // the moved element IS the host → its fillings ride
      for (var j = 0; j < kids.length; j++) {
        var rfid = kids[j];
        if (!movedSet.has(rfid) && !seen[rfid]) { seen[rfid] = 1; out.push(rfid); }
      }
    }
    return out;
  }

  return { ridersFor: ridersFor, stretchRide: stretchRide, relationIndex: relationIndex, rideClosure: rideClosure,
    LINK_KINDS: LINK_KINDS, linkRow: linkRow, linkRows: linkRows, linksFrom: linksFrom, withLinks: withLinks, linkRefusal: linkRefusal };
});
