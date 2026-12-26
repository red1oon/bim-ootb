/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 *
 * room_graph.js — §7 room-to-room adjacency graph + pathfinding
 * (prompts/Modeller/DISC_Walker/VIEWER_FIND_PANEL_ROOM_ACCURACY.md §7, 2026-07-11).
 * OCCUPANT UPGRADE (prompts/Modeller/DISC_Walker/OCCUPANT_PATHFINDER.md, 2026-07-12): the graph
 * below this point is E1-only (door touches >=2 rooms). That undercounts how people actually walk —
 * "it need not be door to door... along the hallway... even thru the stairs" (user intent, verbatim
 * in the spec). This file adds three more edge kinds on top of the untouched E1 logic:
 *   E2 — a door that touches exactly ONE room (previously discarded as "deadend") is that room's
 *        real door onto un-compiled circulation space (hallway/concourse) — rescued as room<->CIRC.
 *   E3 — stair/ramp flights (elements_meta IfcStairFlight/IfcRampFlight) bridge two storeys'
 *        circulation nodes, vertically, so cross-storey paths exist at all.
 *   E4 — the existing nonRoomDoors detection (a door name-filtered out of the room test, e.g. a
 *        building's few non-room-facing doors) becomes an N-EXIT node — free escape-route targets.
 * API-COMPATIBLE BY CONSTRUCTION: `graph.nodes` (the array the Viewer's From/To room picker
 * enumerates directly, viewer/navigate_find.js `_buildPathPanel()`) stays ROOM-ONLY, exactly as
 * before — CIRC/EXIT/waypoint entries are added ONLY to `graph.nodesByGuid` (a plain map, never
 * iterated as an array anywhere in this codebase), so every existing consumer keeps working with
 * ZERO edits. `shortestPath()`'s exposed `path` never contains a bare CIRC node guid either — see
 * that function's header for the waypoint-substitution rule that keeps the drawn polyline hugging
 * real door/stair positions, not an invented storey centroid.
 *
 * WHY THIS IS NEW: checked directly (see the spec doc) — no room-to-room adjacency graph exists
 * anywhere in this pipeline before this file. `scripts/compile_rooms.py`'s door-rescue computes
 * PER-ROOM door adjacency only ("does room X have a door nearby, for the flood-fill's own
 * classification"), never room-to-room connectivity. `build/room_type_classifier.js`'s
 * `countAdjacentDoors()` extends the same per-room test to a COUNT, still per-room.
 *
 * PROVENANCE — reuses, does not reinvent, the existing door-adjacency buffer test:
 * `scripts/compile_rooms.py` `_door_adjacent()` (DOOR_BUFFER_SLACK = RES = 0.20m, buffer =
 * max(door.bbox_x, door.bbox_y)/2 + DOOR_BUFFER_SLACK around the door's own real footprint) and
 * `_is_room_door()` (name-keyword exclusion for lift/elevator doors — real doors, not room
 * evidence, found on real SampleCastle data). This file's new contribution is applying that SAME
 * per-room test to EVERY room on the door's storey and recording which room(s) it falls inside —
 * a door whose buffered point falls inside exactly 2 rooms' footprints is a real, measured edge
 * between those 2 rooms, carrying the door's own real guid (edge provenance, not inferred).
 *
 * §MULTI-RECT aware: a room may be N spatial_structure rows sharing `room_guid` (grouped the same
 * way `viewer/navigate_find.js` `_allRoomVolumes()` already does) — a door counts as touching the
 * room if it hits ANY of that room's sub-rects.
 *
 * DISTANCE, not buffered-containment, is the match rule (measured directly against real Duplex
 * data — see spec doc §7 witness): for each room on the door's storey, compute the point-to-AABB
 * distance from the door's own center to that room's rect-set (0 if the point already falls
 * inside a rect, else the Euclidean distance to its nearest edge). A room is a CANDIDATE if that
 * distance is within the door's own buffer radius (max(bbox_x,bbox_y)/2 + DOOR_BUFFER_SLACK — same
 * constant compile_rooms.py uses, just as an acceptance radius here instead of a box-inflation).
 * An earlier "inflate every room's box by the buffer and count containment hits" version was tried
 * first and produced WRONG edges on real Duplex data — 3-way buffer overlaps on tightly-packed
 * rooms (e.g. Level 2's Bathroom/Utility/Bedroom cluster) resolved to the two rooms with the
 * closest CENTERS to the door, which is not the same as the two rooms the door actually opens
 * between (verified by hand: door `150478` sits literally inside Bedroom A203's rect (distance 0)
 * and 0.07m off Hallway A201's edge — center-distance wrongly preferred Bathroom A204 instead).
 * Distance-to-nearest-edge fixes this because the two REAL neighbours are always at ~0 distance
 * (the door sits on/inside their shared boundary); a merely-nearby third room is farther.
 *
 * Match counts, per door (all measured + §-logged by `buildGraph`, never invented):
 *   0 candidates → orphan door (log only, no edge — e.g. a door whose room's data is missing bbox)
 *   1 candidate  → the room's own door onto circulation (E2 rescue — see file header above)
 *   2 candidates → the normal case: one real edge, carrying the door's own guid
 *   3+ candidates → ambiguous (buffer overlap on tightly-packed rooms) — logged, primary E1 edge
 *              still drawn between the 2 CLOSEST-BY-DISTANCE candidates (a measured tie-break, not
 *              a guess); EVERY additional real candidate beyond the top-2 is ALSO wired (E9) to
 *              the door's own real waypoint position instead of being dropped — see
 *              §AMBIGUOUS-RESIDUAL-RESCUE below (a real 3-way doorway junction is not "one edge
 *              and 1+ orphans", it's every genuine neighbour reaching the same real door)
 *
 * Caller contract: `dbQuery(sql, params)` returns an array of row-ARRAYS (positional, the same
 * `A.dbQuery` convention `common/room_habitability.js` already assumes) — this module is DB/file
 * I/O-free otherwise, so it runs identically in the browser (viewer/modeller) and in a node
 * witness script against sql.js/better-sqlite3.
 *
 * §REAL-AABB (ROOM_GRAPH_REAL_AABB.md §4 item 3, 2026-09-18) — OPTIONAL `opts.doorRealXY`:
 * a pre-resolved `{ doorGuid: [x,y] }` map (built by the caller via common/door_real_position.js,
 * which needs a live db/geoDb handle this file deliberately never touches — see contract above).
 * When present, overrides a door's coarse center_x/y with its real world-AABB centre for E1/E2/E4/E9
 * matching AND the doorwp waypoint the drawn polyline hugs. Omitted, or no entry for a given door →
 * IDENTICAL behaviour to before this option existed.
 */
(function () {
  'use strict';
  var ROOT = (typeof window !== 'undefined') ? window : {};
  // §G3-REVISED (PATH_LEGAL_SEGMENTS.md) — pack/unpack + lookup for the offline-precomputed
  // per-storey walkable raster (scripts/build_storey_walkable_raster.js). Dual-mode like this file.
  var StoreyRaster = (typeof module !== 'undefined' && module.exports) ? require('./storey_raster.js') : ROOT.StoreyRaster;
  // EXIT_DETECTION.md T1/T2 — the measured "raster + footprint" exterior-door test's footprint
  // half. Dual-mode like StoreyRaster above.
  var StoreyFootprint = (typeof module !== 'undefined' && module.exports) ? require('./storey_footprint.js') : ROOT.StoreyFootprint;
  // §UTILITY-ROUTING-PENALTY (VIEWER_FIND_PANEL_ROOM_ACCURACY.md §10, 2026-07-22) — the utility-room
  // classifier, dual-mode loaded exactly like HallwayBackbone/StoreyRaster above. Reused (not
  // reinvented) from common/room_habitability.js `classifyUtilityRooms()` — the SAME real element-
  // composition signal (ACMV IfcFlowSegment duct-dominance or pure IfcFooting) already used by the
  // Type-lens display (viewer/navigate_find.js), batched for perf (proven safe on Hospital's 311
  // rooms). buildGraph() below uses it to TAG utility room nodes; _buildAdjacency() applies a
  // routing-cost penalty (NOT removal) to any edge touching one — see UTILITY_EDGE_PENALTY.
  var RoomHabitability = (typeof module !== 'undefined' && module.exports) ? require('./room_habitability.js') : ROOT.RoomHabitability;
  // §ROOM-OUTLINE (bim-ootb prompts/IMPORT_KEEPS_IFCSPACE.md §ROOM-OUTLINE, 2026-12-18): a room the file states with a real
  // footprint (ifc_spaces.outline_json) is judged by that footprint — the ONE point-in-room of common/room_outline.js — not by its
  // bounding box. A room without one keeps exactly the old rect answers. Dual-mode like the modules above.
  var RoomOutline = (typeof module !== 'undefined' && module.exports) ? require('./room_outline.js') : ROOT.RoomOutline;
  // distance from a point to a room: its outline when it has one, else its nearest rect (the old answer, unchanged)
  function _roomDist(g, x, y) {
    if (g.outline && RoomOutline) return RoomOutline.dist(g.outline, x, y);
    var best = Infinity, rs = g.rects || [];
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i], dx = Math.max(0, Math.max(r.x0 - x, x - r.x1)), dy = Math.max(0, Math.max(r.y0 - y, y - r.y1));
      best = Math.min(best, Math.hypot(dx, dy));
    }
    return best;
  }

  // Ported verbatim from scripts/compile_rooms.py — see file header. Not a new number.
  var DOOR_BUFFER_SLACK = 0.20;
  // §STAIR-TIME-WEIGHT (EXIT_DETECTION.md PART 2, 2026-09-11): a real, commonly-cited evacuation-
  // engineering convention (SFPE Handbook-style: ~0.6-0.8 m/s descending/ascending stairs vs
  // ~1.2-1.5 m/s on a flat corridor) but NOT pinned to a specific cited edition/clause this
  // session — treat as an editable placeholder pending citation, same disclosure discipline as
  // Structural Sanity's span/depth ratios. Converts a stair's real sloped travel distance into
  // "equivalent corridor metres" so E3 edge weights stay commensurable with every other edge kind
  // in this graph (E1/E2/E4 are already real plan-distance metres) — do NOT switch to a time unit
  // for just this one edge kind.
  var STAIR_SPEED_MPS = 0.7;
  var CORRIDOR_SPEED_MPS = 1.3;
  // §UTILITY-ROUTING-PENALTY: cost multiplier applied in _buildAdjacency() to any weighted edge
  // that touches a utility-classified room node (node.isUtility). This is the "penalise, prefer
  // circulation" design target VIEWER_FIND_PANEL_ROOM_ACCURACY.md §9/§10 named — a cabling/service
  // room stays REACHABLE (a maintenance-access "find path to the closet" query still resolves, just
  // costs more), but ordinary room→room routing never treats it as an equal-weight circulation hop.
  // Value chosen (not tuned to a fixture): real room-center-to-room-center edges in these buildings
  // run ~3–12m and a corridor alternative "a few hops longer" adds ~10–40m; ×8 makes even a single
  // ~5m utility hop cost ~40m, and a THROUGH-route (two touching edges, entry+exit, both penalised)
  // cost ~80m — reliably losing to any realistic corridor detour a few hops longer — while staying
  // finite (a multiplier, never Infinity/edge-removal, so reachability is preserved per §10's own
  // "do NOT hard-exclude" requirement). A path whose destination IS the utility room pays the
  // penalty on only its single arrival edge, which is fine/expected.
  var UTILITY_EDGE_PENALTY = 8;
  // §DOOR-NOT-ROOM ported verbatim from scripts/compile_rooms.py NON_ROOM_DOOR_NAMES.
  var NON_ROOM_DOOR_NAMES = ['liftdeur', 'lift', 'elevator', 'aufzug', 'fahrstuhl', 'hoist'];
  function isRoomDoor(name) {
    var n = String(name || '').toLowerCase();
    for (var i = 0; i < NON_ROOM_DOOR_NAMES.length; i++) if (n.indexOf(NON_ROOM_DOOR_NAMES[i]) >= 0) return false;
    return true;
  }

  // §STAIR-GROUP: collapse a multi-flight stair's individual Run rows (Run 1/Run 2/... or a
  // trailing ":N" index — both real naming conventions measured across Terminal/JKR/Duplex source
  // data, see OCCUPANT_PATHFINDER.md POC log) to ONE base key per PHYSICAL stair. Order matters:
  // try " Run N" first — some names ALSO end in ":<ID>" (the flight's own numeric id), and
  // stripping ":\d+$" unconditionally would eat that id too (measured bug, POC run 1).
  var RUN_SUFFIX_RE = /\s+Run\s+\d+$/;
  var INDEX_SUFFIX_RE = /:\d+$/;
  function stairBaseKey(name) {
    var n = String(name || '');
    if (RUN_SUFFIX_RE.test(n)) return n.replace(RUN_SUFFIX_RE, '');
    return n.replace(INDEX_SUFFIX_RE, '');
  }

  // §STAIR-GROUPS (extracted from buildGraph's E3 logic, 2026-07-14 §HALLWAY-BACKBONE) — the ONE
  // trusted stair extractor for this codebase (WalkerDoctrine §10). §STAIR-CLASS-FALLBACK
  // (SampleCastle, 2026-07-13): flights (IfcStairFlight/IfcRampFlight) are PREFERRED — proven
  // z-span behavior on Terminal/JKR/Duplex — but some real buildings model stairs ONLY as
  // IfcStair/IfcRamp ASSEMBLIES (SampleCastle: 9 IfcStair, zero flights). If the flight query
  // returns nothing, fall back to the assembly classes; never mix both (a building with both —
  // Duplex — would double-count the same physical stair). Deliberately NO discipline filter — real
  // data (Clinic) shows the primary flight rows split ARC (the "Concrete Pan" stairs) vs STR (the
  // "Monolithic Concrete Stair") for the SAME building; an ARC-only filter would silently drop the
  // STR-tagged physical stair. Groups by stairBaseKey() so a multi-flight physical stair (Run 1/
  // Run 2, or a trailing ":N" flight index) counts as ONE stair, not one per flight — verified
  // against Clinic's real elements_meta 2026-07-14: 8 flight rows -> 4 stair groups + 1 ramp group
  // (Ramp:150mm Concrete ADA Ramp), matching the trusted Building Parts Taxonomy ground truth of 4
  // stairs, where three different ad-hoc `ifc_class LIKE 'IfcStair%'` phrasings returned 7/8/13.
  // §XY-FOOTPRINT (2026-07-14, §HALLWAY-BACKBONE): also tracks each group's real XY bbox extent
  // (xlo/xhi/ylo/yhi, from every flight row's own bbox_x/bbox_y) — needed by
  // common/hallway_backbone.js's terminateAtStair() for a real bbox-rect distance test, not just a
  // mean-center point. Additive only — the existing E3 z-bridging consumer (cx/cy/n/zlo/zhi) is
  // untouched.
  // Returns { groups: {key: {guids,cx,cy,n,zlo,zhi,xlo,xhi,ylo,yhi}}, order: [key,...] (insertion order) }.
  function getStairGroups(dbQuery, log) {
    log = log || function () {};
    var flightRows = [], assemblyRows = [];
    var _stairSelect = "SELECT m.guid, m.element_name, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z" +
      ' FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid';
    try {
      flightRows = dbQuery(_stairSelect +
        " WHERE (m.ifc_class LIKE 'IfcStairFlight%' OR m.ifc_class LIKE 'IfcRampFlight%') AND t.center_z IS NOT NULL") || [];
    } catch (eFl) { log('§ROOM_GRAPH_STAIR_ERR ' + eFl.message); }
    // §STAIR-FLIGHT-ASSEMBLY-MERGE (2026-07-14, real bug found via user report — Hospital: cross-
    // floor paths universally failed, "no door-connected route", on every pair). Root cause: the
    // OLD either/or fallback ("if flightRows.length is exactly 0, use assemblies instead") breaks
    // the moment a SINGLE unrelated flight row exists anywhere in the building — Hospital has
    // exactly 1 real IfcStairFlight ("Stair:Monolithic Stair:248870", an orphan, z-span only
    // 1.1m — too short to bridge any two real storeys) alongside 61 real IfcStair ASSEMBLY rows
    // ("Stair:180mm max riser 280mm going:*", real multi-floor stairs with real per-floor Z
    // variants) that the strict either/or NEVER reached, because flightRows.length was 1, not 0.
    // Fix: always query BOTH, then MERGE — an assembly-derived stair is added only if its
    // stairBaseKey ISN'T already covered by a flight-derived group, so a building where flights
    // and assemblies represent the SAME physical stairs (e.g. Duplex) never double-counts; a
    // building where they're genuinely DIFFERENT stairs (Hospital) gets both.
    var flightKeys = {};
    flightRows.forEach(function (f) { flightKeys[stairBaseKey(f[1])] = true; });
    try {
      assemblyRows = dbQuery(_stairSelect +
        " WHERE (m.ifc_class LIKE 'IfcStair%' OR m.ifc_class LIKE 'IfcRamp%') AND t.center_z IS NOT NULL") || [];
    } catch (eAs) { log('§ROOM_GRAPH_STAIR_ASSEMBLY_ERR ' + eAs.message); }
    var mergedAssemblyRows = assemblyRows.filter(function (a) { return !flightKeys[stairBaseKey(a[1])]; });
    if (mergedAssemblyRows.length) {
      log('§ROOM_GRAPH_STAIR_MERGE flightRows=' + flightRows.length + ' assemblyOnlyRows=' + mergedAssemblyRows.length +
        ' (assembly stairs not already covered by a flight — merged in, not replacing)');
    }
    flightRows = flightRows.concat(mergedAssemblyRows);

    // ══ §STAIR-SHAFT-SPLIT (2026-09-20) — ONE NAME IS NOT ONE STAIR ═══════════════════════════
    // stairBaseKey() strips a trailing /:\d+$/ on the assumption it is a flight index. On a model
    // that names stairs by TYPE with an element-ID suffix — Revit's default export — that leaves
    // the type name, which every stair in the building shares. The comment below already records
    // the consequence for the footprint ("one 84.1 x 63.9m box ... the whole building"); this is
    // the same defect reaching the GRAPH, where it is worse: the merged group becomes ONE vertical
    // link, so a building with 62 stairs routes as if it had three.
    //
    // MEASURED (tools_poc_stair_grouping.js, calculation-only, the whole fleet — §GRAPH-FOUNDATION
    // requires the POC gate before the engine):
    //   Hospital      62 rows, 11 name keys, worst merge 26 rows spanning  78.1 m
    //   LTU_AHouse    80 rows, 18 name keys, worst merge 24 rows spanning 128.6 m
    //   HHS_Office    20 rows,  5 name keys, worst merge 12 rows spanning  54.6 m
    //   Hospital 2.0, HospitalAuckland, Ifc4_Revit_ARC — same failure, 54-80 m
    //   Clinic, Terminal, Duplex, jkr — worst merge 1.5-3.0 m, i.e. genuinely ONE shaft
    //
    // THE RULE IS SPLIT-ONLY, and that is the whole safety argument: the name key still decides
    // what MAY group, and plan distance only SUBDIVIDES what it produced. No building can come out
    // with fewer groups than it has today, so a model the old rule handled correctly is untouched
    // — measured: Clinic 5->5, Terminal 17->17, Duplex 2->2, jkr 4->4, byte-identical. Only the
    // broken ones move: Hospital 11->23, LTU_AHouse 18->37, HHS_Office 5->11.
    // Clustering is single-link on PLAN position: flights of one shaft share an (x,y) footprint as
    // they climb, separate shafts do not. Transitive, so a run that drifts across its own landings
    // still forms one cluster (§STAIR-RUN-ENDS measured 3.4 m of real horizontal offset on HHS,
    // comfortably inside the radius).
    var STAIR_SHAFT_RADIUS_M = 4.0;
    var _shaftKey = (function () {
      var byBase = {};
      flightRows.forEach(function (f, i) { var b = stairBaseKey(f[1]); (byBase[b] = byBase[b] || []).push(i); });
      var out = {}, splitBases = 0, splitInto = 0;
      Object.keys(byBase).forEach(function (b) {
        var idxs = byBase[b];
        var parent = idxs.map(function (_, k) { return k; });
        function find(k) { while (parent[k] !== k) { parent[k] = parent[parent[k]]; k = parent[k]; } return k; }
        function union(a, c) { a = find(a); c = find(c); if (a !== c) parent[c] = a; }
        for (var a = 0; a < idxs.length; a++) {
          for (var c = a + 1; c < idxs.length; c++) {
            var ra = flightRows[idxs[a]], rc = flightRows[idxs[c]];
            if (Math.hypot(ra[2] - rc[2], ra[3] - rc[3]) <= STAIR_SHAFT_RADIUS_M) union(a, c);
          }
        }
        var seen = {}, n = 0;
        idxs.forEach(function (rowIdx, k) {
          var r = find(k);
          if (seen[r] === undefined) seen[r] = n++;
          out[rowIdx] = (n > 1 || seen[r] > 0) ? (b + '#' + seen[r]) : b;
        });
        // a base that produced more than one shaft has to be re-labelled consistently
        if (n > 1) {
          splitBases++; splitInto += n;
          idxs.forEach(function (rowIdx, k) { out[rowIdx] = b + '#' + seen[find(k)]; });
        }
      });
      if (splitBases) {
        log('§ROOM_GRAPH_STAIR_SPLIT baseKeys=' + Object.keys(byBase).length + ' split=' + splitBases +
          ' into=' + splitInto + ' radius=' + STAIR_SHAFT_RADIUS_M + 'm — one NAME covered several' +
          ' physically separate shafts; plan distance subdivides it. Split-only: no group is ever' +
          ' merged that the name key kept apart.');
      }
      return out;
    })();

    var groups = {}, order = [], rowRects = [];
    flightRows.forEach(function (f, _fi) {
      var key = _shaftKey[_fi] || stairBaseKey(f[1]);
      if (!groups[key]) {
        groups[key] = { guids: [], cx: 0, cy: 0, n: 0, zlo: Infinity, zhi: -Infinity,
          xlo: Infinity, xhi: -Infinity, ylo: Infinity, yhi: -Infinity,
          // §STAIR-RUN-ENDS (2026-07-14, real user report — a rendered stair hop looked like a
          // vertical "elevator shaft drop" instead of following the real stair run): a physical
          // stair's bottom and top landings are NOT at the same XY — real run/offset as you climb
          // (measured on HHS stair 576198: flight rows range Y=10.4 to Y=13.8, a real 3.4m
          // horizontal offset). Track each END's own real position (the row nearest zlo / nearest
          // zhi), not a single XY average across the whole stair — an average collapses both ends
          // to the same point, which is what produced the vertical-drop artifact.
          loRowZ: Infinity, loRowX: null, loRowY: null, hiRowZ: -Infinity, hiRowX: null, hiRowY: null };
        order.push(key);
      }
      var gr = groups[key];
      gr.guids.push(f[0]);
      var cx = f[2], cy = f[3], cz = f[4], bx = f[5] || 0, by = f[6] || 0, bz = f[7] || 0;
      gr.cx += cx; gr.cy += cy; gr.n++;
      gr.zlo = Math.min(gr.zlo, cz - bz / 2);
      gr.zhi = Math.max(gr.zhi, cz + bz / 2);
      gr.xlo = Math.min(gr.xlo, cx - bx / 2);
      gr.xhi = Math.max(gr.xhi, cx + bx / 2);
      gr.ylo = Math.min(gr.ylo, cy - by / 2);
      gr.yhi = Math.max(gr.yhi, cy + by / 2);
      if (cz < gr.loRowZ) { gr.loRowZ = cz; gr.loRowX = cx; gr.loRowY = cy; }
      if (cz > gr.hiRowZ) { gr.hiRowZ = cz; gr.hiRowX = cx; gr.hiRowY = cy; }
      // §STAIR-FOOTPRINT-WALKABLE — this ROW's own footprint and z span, kept separately from the
      // group aggregate on purpose: a group's xlo..xhi is a name-keyed UNION and on Hospital that
      // is one 84.1 x 63.9m box (5368 m², the whole building — 61 assembly rows share the base key
      // "Stair:180mm max riser 280mm going"). Using the group bbox as walkable evidence would have
      // blanketed every storey and declared every chord legal — the exact concave-AABB overreach
      // PATH_LEGAL_SEGMENTS.md's own §POCLEG_ROOTCAUSE measured for slabs. Per-row boxes are real
      // single-flight footprints (a few m² each), so the union stays honest.
      rowRects.push({ x0: cx - bx / 2, x1: cx + bx / 2, y0: cy - by / 2, y1: cy + by / 2,
        zlo: cz - bz / 2, zhi: cz + bz / 2 });
    });
    return { groups: groups, order: order, rowRects: rowRects };
  }

  // Build the room-adjacency graph from the SAME building db the Room Lens already reads.
  // Returns { nodes:[{guid,name,label,storey,rects,cx,cy}] (ROOM NODES ONLY — see file header),
  //           edges:[{a,b,doorGuid,doorName,storey,kind,ambiguous?}],
  //           nodesByGuid:{guid:node} (superset: rooms + circ + exit + waypoints), stats:{...} }.
  function buildGraph(dbQuery, opts) {
    opts = opts || {};
    var log = opts.log || function () {};
    var nodes = {}, order = [];
    var hasRoomGuid = false;
    try {
      var cols = dbQuery('PRAGMA table_info(spatial_structure)') || [];
      hasRoomGuid = cols.some(function (c) { return c[1] === 'room_guid'; });
    } catch (eCols) { /* hasRoomGuid stays false */ }

    var spaceRows = [], spaceErr = false;
    try {
      spaceRows = dbQuery('SELECT s.guid, s.name, s.object_type, s.predefined_type, s.center_x, s.center_y, ' +
        's.size_x, s.size_y, p.name, s.center_z' + (hasRoomGuid ? ', s.room_guid' : ', NULL') +
        ' FROM spatial_structure s LEFT JOIN spatial_structure p ON p.guid = s.parent_guid' +
        " WHERE s.type='IfcSpace' AND s.center_x IS NOT NULL AND s.size_x IS NOT NULL") || [];
    } catch (eSp) { log('§ROOM_GRAPH_SPACE_ERR ' + eSp.message); spaceRows = []; spaceErr = true; }   // the ifc_spaces read below gets its turn; if it finds nothing either, the old answer (an empty graph) stands
    // G8g (bim-compiler MODELLER_MASTER §RVT-TOUR AUDIT): a building opened from an IFC or a .rvt has NO spatial_structure (the Viewer's import keeps its rooms in
    // ifc_spaces, never in spatial_structure: import_db_builder.js §IMPORT_SPACES); the same room rows are read from there, READ ONLY. A DB with spatial_structure rows is unchanged.
    var spacesFrom = 'spatial_structure';
    if (!spaceRows.length) {
      try {
        spaceRows = dbQuery('SELECT guid, name, object_type, predefined_type, center_x, center_y, size_x, size_y, storey, center_z, NULL FROM ifc_spaces' +
          ' WHERE center_x IS NOT NULL AND size_x IS NOT NULL AND size_x > 0 AND size_y > 0') || [];
        if (spaceRows.length) spacesFrom = 'ifc_spaces';
      } catch (eIs) { spaceRows = []; }   // no such table: not an IFC-opened building
    }
    if (spaceErr && !spaceRows.length) return { nodes: [], edges: [], nodesByGuid: {} };
    log('§ROOM_GRAPH_SPACES from=' + spacesFrom + ' rows=' + spaceRows.length);

    spaceRows.forEach(function (r) {
      var lg = r[10] || r[0]; // logical room guid: room_guid, falling back to this row's own guid (§MULTI-RECT)
      if (!nodes[lg]) {
        nodes[lg] = {
          guid: lg, kind: 'room', name: r[1] || lg,
          label: [r[2], r[3], r[1]].filter(Boolean).join(' '),
          storey: r[8] || '(no storey)', rects: [], _sumx: 0, _sumy: 0, _sumz: 0, _n: 0
        };
        order.push(lg);
      }
      var g = nodes[lg];
      g.rects.push({ x0: r[4] - r[6] / 2, x1: r[4] + r[6] / 2, y0: r[5] - r[7] / 2, y1: r[5] + r[7] / 2 });
      g._sumx += r[4]; g._sumy += r[5]; g._sumz += (r[9] || 0); g._n++;
    });
    order.forEach(function (lg) {
      var g = nodes[lg];
      g.cx = g._sumx / g._n; g.cy = g._sumy / g._n; g.cz = g._sumz / g._n;
      delete g._sumx; delete g._sumy; delete g._sumz; delete g._n;
    });
    // §ROOM-OUTLINE: attach the file's footprint (a one-rect room whose guid the record outlines); the node's point — where a
    // route starts and ends — moves to a point INSIDE the footprint (a box centre can lie outside an L-shaped room)
    var _outl = RoomOutline ? RoomOutline.outlinesOf(dbQuery) : {}, _nOutl = 0, _nMoved = 0;
    order.forEach(function (lg) {
      var g = nodes[lg], o = _outl[lg];
      if (!o || g.rects.length !== 1) return;
      g.outline = o; _nOutl++;
      if (!RoomOutline.contains(o, g.cx, g.cy)) { var ip = RoomOutline.interiorPoint(o); if (ip) { g.cx = ip.x; g.cy = ip.y; _nMoved++; } }
    });
    if (_nOutl) log('§ROOM_GRAPH_OUTLINES rooms=' + order.length + ' outlined=' + _nOutl + ' pointMovedInside=' + _nMoved);
    var roomOrder = order.slice(); // §API-COMPAT: exposed graph.nodes stays room-only (see file header)

    // §STOREY-Z: derive each storey's z from its own rooms' average center_z (robust even where an
    // IfcBuildingStorey row's own center_z is NULL — measured on Duplex, see POC log) — needed to
    // work out which two storeys a stair/ramp flight bridges (E3).
    var storeyZSum = {}, storeyZN = {};
    roomOrder.forEach(function (lg) {
      var g = nodes[lg];
      storeyZSum[g.storey] = (storeyZSum[g.storey] || 0) + g.cz;
      storeyZN[g.storey] = (storeyZN[g.storey] || 0) + 1;
    });
    var storeyZ = {};
    Object.keys(storeyZSum).forEach(function (s) { storeyZ[s] = storeyZSum[s] / storeyZN[s]; });
    var storeysSorted = Object.keys(storeyZ).sort(function (a, b) { return storeyZ[a] - storeyZ[b]; });

    // §CORRIDOR-ROOM-BACKPROP (2026-07-14, user's own framing: "backward propagation"). The
    // corridor backbone (hallway_backbone.js) is built from RAW doors+walls — independent of room
    // compilation. When it finds a real, door+wall-verified hallway with NO compiled room there at
    // all, that is evidence room-compilation MISSED a real space, not evidence to discard — the
    // SAME standard this codebase already trusts for §DOOR-RESCUE (compile_rooms.py: "a door
    // proves a pocket is a room"). Measured on HHS (sparse-wall federated, only 14 compiled rooms
    // for the whole building): 12 of 15 real hallway buckets had NO room there at all. Injecting
    // them as real 'room' nodes HERE (before the E1/E2 door loop below runs) means a door sitting
    // in one of these corridors gets a REAL E1 two-room edge instead of a lone-door E2 rescue, AND
    // these corridors become real, selectable Path endpoints — the Find panel's From/To picker
    // enumerates `graph.nodes` directly (§API-COMPAT), so a room injected into `roomOrder` here is
    // automatically visible there, same as any real compiled room. This also delivers this
    // session's earlier "Type.Hall/Corridor" label directly — these nodes ARE that type by
    // construction (see `label`), not a separate classification pass over already-compiled data.
    // `backbone` is reused (not rebuilt) by the spine/E2 wiring further below.
    var HallwayBackbone = (typeof module !== 'undefined' && module.exports) ? require('./hallway_backbone.js') : ROOT.HallwayBackbone;
    var backbone = null;
    if (HallwayBackbone) {
      try {
        backbone = HallwayBackbone.buildBackbone(dbQuery, { log: log });
        var corridorRoomsInjected = 0, corridorRoomsSkippedOverlap = 0, corridorRoomIndexByStorey = {};
        // §OVERLAP-GUARD (real bug found+fixed same session, before this ever shipped): a
        // centroid-only "is this space covered" test is NOT enough — a corridor bucket's grown
        // WIDTH can still substantially overlap a real compiled room's rect even when the bucket's
        // own centroid sits outside that room. Confirmed on Clinic: a corridor rect nearly
        // engulfed real room RM_First_Floor_10 (5.0m^2 of ~5.3m^2 overlap) while its centroid was
        // outside R10 by more than the old 1m tolerance — R10 then LOST both of its own doors to
        // the corridor room in the E1 distance tie-break, going from 1 real edge to ZERO (a room
        // that used to be reachable became completely disconnected). Real rect-overlap-area test
        // instead: skip injection if the candidate corridor rect overlaps ANY real room by more
        // than a physically meaningful amount (0.5m^2 — bigger than wall-thickness/measurement
        // slop, far smaller than a real room) — never let a synthetic room shadow a real one.
        function rectOverlapArea(a, c) {
          var ox = Math.max(0, Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0));
          var oy = Math.max(0, Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0));
          return ox * oy;
        }
        backbone.joined.forEach(function (b) {
          var rc = HallwayBackbone.bucketRect(b);
          var bcx = (rc.x0 + rc.x1) / 2, bcy = (rc.y0 + rc.y1) / 2;
          var overlapsRealRoom = roomOrder.some(function (lg) {
            var g = nodes[lg];
            if (g.storey !== b.storey) return false;
            if (g.outline && RoomOutline) return RoomOutline.rectOverlap(g.outline, rc) > 0.5;   // §ROOM-OUTLINE: the real footprint, not its box
            return g.rects.some(function (r) { return rectOverlapArea(r, rc) > 0.5; });
          });
          if (overlapsRealRoom) { corridorRoomsSkippedOverlap++; return; } // a real compiled room already occupies (part of) this space — don't shadow it
          var crg = 'CORRIDOR_ROOM::' + b.key;
          var crIdx = (corridorRoomIndexByStorey[b.storey] = (corridorRoomIndexByStorey[b.storey] || 0) + 1);
          nodes[crg] = { guid: crg, kind: 'room', name: '≈ ' + b.storey + ' Hall/Corridor ' + crIdx, label: 'Hall / Corridor',
            storey: b.storey, rects: [rc], cx: bcx, cy: bcy, cz: storeyZ[b.storey] };
          order.push(crg); roomOrder.push(crg);
          b._corridorRoomGuid = crg;
          corridorRoomsInjected++;
        });
        if (corridorRoomsInjected || corridorRoomsSkippedOverlap) log('§CORRIDOR_ROOM_BACKPROP injected=' + corridorRoomsInjected +
          ' skippedOverlap=' + corridorRoomsSkippedOverlap + ' / ' + backbone.joined.length + ' joined buckets');
      } catch (eBb0) { log('§CORRIDOR_ROOM_BACKPROP_ERR ' + eBb0.message); backbone = null; }
    }

    // §UTILITY-ROUTING-PENALTY (VIEWER_FIND_PANEL_ROOM_ACCURACY.md §10, 2026-07-22): classify every
    // real room node by real element COMPOSITION (RoomHabitability.classifyUtilityRooms — see the
    // require's own comment) and TAG utility rooms with node.isUtility. _buildAdjacency() then
    // penalises (never removes) any edge touching a tagged node, so ordinary room→room routing
    // prefers a corridor over cutting through a cabling/service room while keeping it reachable.
    // Descriptor shape ({guid,cx,cy,sx,sy,storey}) mirrors navigate_find.js's two existing call
    // sites; sx/sy are derived here from each logical room's UNION rect bbox (§MULTI-RECT aware —
    // an L-shaped room's several sub-rects collapse to one covering box, same as a single-rect
    // room degenerates to its own rect), with the box center used for cx/cy so the descriptor is
    // self-consistent for the classifier's element range-scan. Batched call — 2 SQL queries total
    // regardless of room count (the Hospital-311 perf fix baked into classifyUtilityRooms).
    // Defensive: module absent / query error → no tags, penalty never fires, graph unchanged.
    var utilityRoomCount = 0;
    if (RoomHabitability && RoomHabitability.classifyUtilityRooms) {
      try {
        var utilDescs = roomOrder
          // §NEVER-PENALISE-A-CORRIDOR (VIEWER_FIND_PANEL_ROOM_ACCURACY.md §10, 2026-07-22): synthetic
          // CORRIDOR_ROOM::* nodes (injected by §CORRIDOR-ROOM-BACKPROP) ARE circulation by
          // construction — the very thing routing should PREFER. With the door exemption ignored a
          // footing under a corridor slab would otherwise tag the corridor itself utility:footing
          // (measured: Hospital_3 tagged all 8 of its corridor nodes) and penalise the route we want
          // to favour — exactly backwards. Exclude them from utility classification outright.
          .filter(function (lg) { return lg.indexOf('CORRIDOR_ROOM::') !== 0; })
          .map(function (lg) {
            var g = nodes[lg];
            var minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
            g.rects.forEach(function (rc) {
              if (rc.x0 < minx) minx = rc.x0; if (rc.x1 > maxx) maxx = rc.x1;
              if (rc.y0 < miny) miny = rc.y0; if (rc.y1 > maxy) maxy = rc.y1;
            });
            return { guid: lg, cx: (minx + maxx) / 2, cy: (miny + maxy) / 2,
              sx: maxx - minx, sy: maxy - miny, storey: g.storey };
          });
        // §DOOR-EXEMPTION-POLICY (VIEWER_FIND_PANEL_ROOM_ACCURACY.md §10, 2026-07-22): routing must
        // ignore classifyUtilityRooms's door-exemption. That exemption ("a room with a nearby door
        // is a serviced space, not a void") is right for the Type-lens DISPLAY, but for ROUTING it
        // meant every utility room that could ever be a through-hop (a graph edge REQUIRES a nearby
        // door) was exempted out — so the penalty never fired on a real door-carrying cabling closet.
        // ignoreDoorExemption:true classifies by element composition alone, closing that gap.
        var utilMap = RoomHabitability.classifyUtilityRooms(utilDescs, dbQuery, { ignoreDoorExemption: true }) || {};
        Object.keys(utilMap).forEach(function (guid) {
          if (nodes[guid]) { nodes[guid].isUtility = true; nodes[guid].utilityWhy = utilMap[guid]; utilityRoomCount++; }
        });
        if (utilityRoomCount) log('§ROOM_GRAPH_UTILITY utilityRooms=' + utilityRoomCount +
          ' (routing penalty x' + UTILITY_EDGE_PENALTY + ' on touching edges, not removed)');
      } catch (eUtil) { log('§ROOM_GRAPH_UTILITY_ERR ' + eUtil.message); }
    }

    var doorRows = [];
    try {
      doorRows = dbQuery('SELECT m.guid, m.element_name, m.storey, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z' +
        ' FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid' +
        " WHERE m.ifc_class LIKE 'IfcDoor%' AND m.discipline='ARC' AND t.center_x IS NOT NULL") || [];
    } catch (eDr) { log('§ROOM_GRAPH_DOOR_ERR ' + eDr.message); }

    // Point-to-AABB distance: 0 if (px,py) already inside [x0,x1]x[y0,y1], else Euclidean
    // distance to the nearest edge/corner.
    function rectDist(rc, px, py) {
      var dx = Math.max(rc.x0 - px, 0, px - rc.x1);
      var dy = Math.max(rc.y0 - py, 0, py - rc.y1);
      return Math.hypot(dx, dy);
    }

    function circNode(storey, cx, cy, cz) {
      var cg = 'CIRC::' + storey;
      if (!nodes[cg]) {
        nodes[cg] = { guid: cg, kind: 'circ', name: 'Circulation — ' + storey, storey: storey,
          cx: cx, cy: cy, cz: cz };
        order.push(cg);
      }
      return cg;
    }

    // §HALLWAY-BACKBONE (2026-07-14): a room's lone door used to rescue onto ONE per-storey
    // `CIRC::<storey>` blob (see circNode above) — every E2-rescued door on a floor collapsed to
    // the SAME point, so two rooms both reached only via E2 measured zero distance apart no matter
    // how far the real hallway actually runs between them, and the rendered path floated straight
    // through open space instead of hugging the corridor (user-reported, 2026-07-14). Fix: build a
    // real, wall-grounded corridor spine (common/hallway_backbone.js) and rescue each E2 door onto
    // its NEAREST real spine waypoint instead of the shared blob, with spine waypoints chained to
    // each other by real-distance edges along the actual corridor. Falls back to the OLD single-
    // blob behavior per storey if the backbone build finds nothing there (short/doorless corridor,
    // or the module isn't available) — never worse than before, never invents a spine that isn't
    // grounded in real doors+walls.
    var edges = [], deadend = 0, orphan = 0, ambiguous = 0, nonRoomDoors = 0, e2 = 0, orphanRescued = 0, ambiguousResidualRescued = 0, subHumanDoors = 0;
    // §HUMAN-HEIGHT-DOOR (2026-08-03, user directive): a door/opening whose own measured clear
    // height is below human passage height is not a route a person can walk through — hatches,
    // low service ducts, vent louvres modeled as IfcDoor. 1.5m is deliberately far BELOW any real
    // code-minimum door height (IBC/ADA egress ~2.03m clear) so it only excludes openings no
    // building code would ever call a door, never a genuine one. Measured via the door's own
    // bbox_z (same column doorStats() already reads), never a per-building guess.
    var SUB_HUMAN_DOOR_HEIGHT = 1.5;
    var spineByStorey = {}; // storey -> [{guid,cx,cy}]
    // §CORRIDOR-WIDTH: real, wall-measured corridor rects (see hallway_backbone.js bucketRect) fed
    // into _pointWalkable()'s room-rects fallback — WITHOUT this, a storey with no walkable raster
    // treats genuine open corridor floor (no room modeled there) as illegal, so a legality detour
    // can never succeed through it no matter how many spine candidate points are added.
    var corridorRectsByStorey = {};
    var doorRectsByStorey = {}; // §DOOR-THRESHOLD-WALKABLE — real door footprints, see the door loop
    var stairRectsByStorey = {}; // §STAIR-FOOTPRINT-WALKABLE — real stair-group footprints, see _e3Chain
    if (backbone) {
      try {
        backbone.joined.forEach(function (b, bi) {
          var mid = (b.span.lo + b.span.hi) / 2;
          var scx = (b.axis === 'x') ? mid : b.runCoord;
          var scy = (b.axis === 'x') ? b.runCoord : mid;
          var sg = 'SPINE::' + b.key;
          nodes[sg] = { guid: sg, kind: 'spine', name: 'Corridor — ' + b.storey, storey: b.storey, cx: scx, cy: scy, cz: storeyZ[b.storey], chainIndex: b._chainIndex };
          order.push(sg);
          b._spineGuid = sg;
          (spineByStorey[b.storey] = spineByStorey[b.storey] || []).push(nodes[sg]);
          (corridorRectsByStorey[b.storey] = corridorRectsByStorey[b.storey] || []).push(HallwayBackbone.bucketRect(b));
          // §CORRIDOR-ROOM-BACKPROP bridge: a bucket that got a synthetic room node (above, before
          // the door loop) needs a real edge to its OWN spine node too — without this it's only
          // reachable via whichever of its own doors also happen to E1-touch another real room,
          // cut off from the crossing/long-distance network same as the CIRC-SPINE-BRIDGE gap was.
          if (b._corridorRoomGuid) {
            var crRoom = nodes[b._corridorRoomGuid];
            var crw = Math.hypot(crRoom.cx - scx, crRoom.cy - scy);
            edges.push({ a: b._corridorRoomGuid, b: sg, doorGuid: null, doorName: 'Corridor junction', storey: b.storey, kind: 'E8', w: crw });
          }
        });
        backbone.crossings.forEach(function (c) {
          // §CROSSING-IDENTITY: c.a/c.b are real bucket OBJECTS (see hallway_backbone.js
          // walkBackbone) — do NOT index into backbone.joined with them (that was the bug: a
          // per-storey-local index treated as a global one, producing phantom cross-storey edges).
          var a = c.a, b = c.b;
          if (!a || !b || !a._spineGuid || !b._spineGuid) return;
          var w = Math.hypot(nodes[a._spineGuid].cx - nodes[b._spineGuid].cx, nodes[a._spineGuid].cy - nodes[b._spineGuid].cy);
          edges.push({ a: a._spineGuid, b: b._spineGuid, doorGuid: null, doorName: 'Corridor junction', storey: a.storey, kind: 'E5', w: w });
        });
        log('§HALLWAY_BACKBONE_WIRED spineNodes=' + backbone.joined.length + ' spineEdges=' + backbone.crossings.length +
          ' storeys=' + Object.keys(spineByStorey).length);
      } catch (eBb) { log('§HALLWAY_BACKBONE_ERR ' + eBb.message); }
    }
    function nearestSpine(storey, px, py) {
      var pts = spineByStorey[storey];
      if (!pts || !pts.length) return null;
      var best = null, bestD = Infinity;
      pts.forEach(function (p) { var d = Math.hypot(p.cx - px, p.cy - py); if (d < bestD) { bestD = d; best = p; } });
      return best;
    }

    // §REAL-AABB (ROOM_GRAPH_REAL_AABB.md §4 item 3, 2026-09-18): door E1/E2/E4/E9 matching below has
    // always read the coarse element_transforms.center_x/y — the IFC local-placement ANCHOR, not the
    // door's real volumetric AABB centre (the same convention bim-ootb #1744 measured+fixed for
    // modeller/cross_edges.js's §REAL-AABB). Measured impact (§2/§2b of that doc): median offset 20mm
    // (SampleCastle), and on Duplex 8/14 doors' matched edges actually changed, concentrated in the
    // §AMBIGUOUS-RESIDUAL-RESCUE (E9) layer. `opts.doorRealXY` is an OPTIONAL, PRE-RESOLVED
    // { doorGuid: [x,y] } map the caller builds via common/door_real_position.js (which needs a live
    // db/geoDb handle — kept OUT of this file on purpose, see file header: this module stays DB/file
    // I/O-free, dual-mode node+browser). Additive/gracefully-degrading: no map, or no entry for a
    // given door, leaves dx/dy IDENTICAL to today's coarse read — never worse than current behaviour.
    var doorRealResolved = 0;
    doorRows.forEach(function (d) {
      var guid = d[0], name = d[1] || '', storey = d[2] || '', dx = d[3], dy = d[4], dz = d[5], bx = d[6] || 0, by = d[7] || 0, bz = d[8];
      if (!isRoomDoor(name)) { nonRoomDoors++; return; }
      if (opts.doorRealXY && opts.doorRealXY[guid]) {
        dx = opts.doorRealXY[guid][0]; dy = opts.doorRealXY[guid][1];
        doorRealResolved++;
      }
      if (bz != null && bz > 0 && bz < SUB_HUMAN_DOOR_HEIGHT) {
        subHumanDoors++;
        log('§ROOM_GRAPH_SUB_HUMAN_DOOR "' + name + '" height=' + bz.toFixed(2) + 'm storey=' + storey + ' (< ' + SUB_HUMAN_DOOR_HEIGHT + 'm, not human-passable)');
        return;
      }
      // §DOOR-THRESHOLD-WALKABLE (2026-07-25, measured on the Hospital field-report route): a door
      // opening is walkable BY CONSTRUCTION — it is the only place you can cross a wall — but no
      // walkable-evidence source covered it. The raster is slab-mesh-derived (a threshold often has
      // no slab triangle of its own) and room rects stop at the wall face, so a door's own centre
      // measured `walkable=false` on this route's real doors (737178, 775497) and every chord
      // through them counted its endpoint illegal, which is also why A* found "no on-floor route"
      // between two rooms that share a doorway: the rect islands never touched. The door's OWN
      // measured footprint (`element_transforms.bbox_x/bbox_y`, the same two columns the buffer
      // below already uses) inflated by the SAME `DOOR_BUFFER_SLACK` this file already applies to
      // the real wall/doorway sliver — no new constant, no invented geometry, bounded to ~1 x 0.6m
      // per real door element.
      (doorRectsByStorey[storey] = doorRectsByStorey[storey] || []).push({
        x0: dx - bx / 2 - DOOR_BUFFER_SLACK, x1: dx + bx / 2 + DOOR_BUFFER_SLACK,
        y0: dy - by / 2 - DOOR_BUFFER_SLACK, y1: dy + by / 2 + DOOR_BUFFER_SLACK
      });
      var buf = Math.max(bx, by) / 2 + DOOR_BUFFER_SLACK;
      var cands = [];
      roomOrder.forEach(function (lg) {
        var g = nodes[lg];
        if (g.storey !== storey) return; // per-storey, same discipline as compile_rooms.py storey_doors()
        var best = _roomDist(g, dx, dy);   // §ROOM-OUTLINE (rects when the room has no outline: the old loop)
        if (best <= buf) cands.push({ lg: lg, dist: best });
      });
      cands.sort(function (p, q) { return p.dist - q.dist; });
      if (cands.length >= 2) {
        edges.push({ a: cands[0].lg, b: cands[1].lg, doorGuid: guid, doorName: name, storey: storey,
          kind: 'E1', ambiguous: cands.length > 2, hitCount: cands.length });
        // §G4-DETOUR-NODES (PATH_LEGAL_SEGMENTS.md): every room-facing door becomes a doorwp
        // waypoint too (not just E2's circulation-rescue case below) — shortestPath()'s
        // visibility-graph detour walks these as its candidate waypoints. Additive only:
        // graph.nodes (room-only, §API-COMPAT) is untouched, this only grows nodesByGuid's superset.
        if (!nodes[guid]) nodes[guid] = { guid: guid, kind: 'doorwp', name: name, storey: storey, cx: dx, cy: dy, cz: dz };
        if (cands.length > 2) {
          ambiguous++;
          log('§ROOM_GRAPH_AMBIGUOUS_DOOR "' + name + '" candidates=' + cands.length +
            ' picked=' + cands[0].lg + ',' + cands[1].lg);
          // §AMBIGUOUS-RESIDUAL-RESCUE (2026-07-15, real island root cause — Clinic R31/R40/R42/
          // R45/R58, all measured 2026-07-15): the OLD behavior drew exactly one E1 edge between
          // the 2 CLOSEST candidates and silently DISCARDED every candidate beyond that, even when
          // its own distance to the SAME door is well inside the buffer (e.g. R31 at 0.22m vs a
          // 0.73m buffer — a genuinely real doorway, just narrowly edged out of the top-2 by two
          // other equally-real neighbours at a 3-way junction). That is exactly what turned these
          // 5 Clinic rooms into zero-edge islands in fullConnectivity(). Fix: wire every residual
          // candidate (index>=2) to the door's OWN real waypoint position instead of dropping it —
          // never invented, same real door, same measured distance already computed above. Also
          // link the waypoint itself to the top candidate so the residual isn't its own island.
          edges.push({ a: guid, b: cands[0].lg, doorGuid: guid, doorName: name, storey: storey, kind: 'E9', w: cands[0].dist });
          for (var ci = 2; ci < cands.length; ci++) {
            edges.push({ a: guid, b: cands[ci].lg, doorGuid: guid, doorName: name, storey: storey, kind: 'E9', w: cands[ci].dist });
            ambiguousResidualRescued++;
            log('§ISLAND_BRIDGE ambiguous-residual room=' + cands[ci].lg + ' via door="' + name +
              '" dist=' + cands[ci].dist.toFixed(3) + 'm buffer=' + buf.toFixed(3) + 'm storey=' + storey);
          }
        }
      } else if (cands.length === 1) {
        deadend++; e2++;
        // §HALLWAY-BACKBONE: rescue onto the NEAREST real corridor spine point for this storey
        // when one exists (real distance, real hallway) — falls back to the old single per-storey
        // blob only when no backbone was built here (e.g. too few doors to form a corridor).
        var nearSpine = nearestSpine(storey, dx, dy);
        var cg = nearSpine ? nearSpine.guid : circNode(storey, dx, dy, dz);
        // §API-COMPAT-WAYPOINT: register the door's OWN real guid as a rendering waypoint for this
        // circ hop (see shortestPath() below) — a real position, not a storey centroid.
        if (!nodes[guid]) nodes[guid] = { guid: guid, kind: 'doorwp', name: name, storey: storey, cx: dx, cy: dy, cz: dz };
        var e2w = nearSpine ? Math.hypot(nearSpine.cx - dx, nearSpine.cy - dy) : undefined;
        edges.push({ a: cands[0].lg, b: cg, doorGuid: guid, doorName: name, storey: storey, kind: 'E2', wpA: null, wpB: guid, w: e2w });
      } else {
        orphan++;
        // §ORPHAN-SPINE-RESCUE (2026-07-14): a door with ZERO room candidates used to get NO graph
        // presence at all — dropped silently, even when it sits right on a real corridor. Common
        // on sparse-wall federated buildings (HHS: 117/133 doors orphaned, only 14 rooms compiled
        // for the whole building — most floor area was never compiled into a room, so most doors
        // can't reach one). This does NOT invent a room connection (there is genuinely no compiled
        // room here) — it only reconnects the door into the real spine network it's already
        // measured to sit near, so isolated pockets of real corridor (reachable only via these
        // orphan doors) stop being unreachable islands. Additive only, never touches E1/E2's own
        // room-facing logic.
        var orphanSpine = nearestSpine(storey, dx, dy);
        if (orphanSpine) {
          if (!nodes[guid]) nodes[guid] = { guid: guid, kind: 'doorwp', name: name, storey: storey, cx: dx, cy: dy, cz: dz };
          var ow = Math.hypot(orphanSpine.cx - dx, orphanSpine.cy - dy);
          edges.push({ a: guid, b: orphanSpine.guid, doorGuid: guid, doorName: name, storey: storey, kind: 'E7', w: ow });
          orphanRescued++;
        }
      }
    });
    if (opts.doorRealXY) log('§DOOR_REAL_AABB resolved=' + doorRealResolved + '/' + doorRows.length +
      ' (real world-AABB centre used in place of the coarse center_x/y for that many doors)');

    // ── E3: stair/ramp flights bridge two storeys' circulation nodes ──
    // §STAIR-GROUPS: extracted to getStairGroups() below (2026-07-14, §HALLWAY-BACKBONE) so a
    // second consumer (common/hallway_backbone.js's terminateAtStair) can reuse the SAME trusted
    // flight-first/assembly-fallback query + physical-stair grouping instead of a fresh ad-hoc
    // IfcStair% query — WalkerDoctrine §10, one function not a new one. Verified against Clinic's
    // real data 2026-07-14: yields exactly 4 physical stairs (the trusted Building Parts Taxonomy
    // ground truth), where a naive `ifc_class LIKE 'IfcStair%'` count returns 7/8/13 depending on
    // phrasing — this function is the one to call, not a new query.
    var stairGroupsResult = getStairGroups(dbQuery, log);
    var flightGroups = stairGroupsResult.groups, flightGroupOrder = stairGroupsResult.order;
    // §STAIR-FOOTPRINT-WALKABLE (2026-07-25, same finding as §DOOR-THRESHOLD-WALKABLE, measured on
    // the Hospital field-report route): a stair IS circulation you physically walk on, but it is not
    // a slab and not a compiled room, so NO walkable-evidence source covered it — all three of this
    // route's `stairwp` anchors measured `walkable=false`, nearest walkable cell 2.25-5.25m away,
    // far outside `_astarGrid`'s 1.2m snap, so the same-storey leg `stairwp -> corridor spine` could
    // never be A*-routed and stayed a 39.5m straight chord with 143 illegal samples. Each real
    // FLIGHT ROW's own measured footprint (never the name-keyed group union — see getStairGroups)
    // is registered as walkable on every storey whose elevation the flight physically reaches
    // (z-band tolerance 0.5m: a flight's own bbox already spans landing to landing).
    (stairGroupsResult.rowRects || []).forEach(function (rr) {
      Object.keys(storeyZ).forEach(function (st) {
        var z = storeyZ[st];
        if (z == null || z < rr.zlo - 0.5 || z > rr.zhi + 0.5) return;
        (stairRectsByStorey[st] = stairRectsByStorey[st] || []).push({ x0: rr.x0, x1: rr.x1, y0: rr.y0, y1: rr.y1 });
      });
    });
    log('§STAIR_FOOTPRINT_WALKABLE rows=' + (stairGroupsResult.rowRects || []).length +
      ' storeys=' + Object.keys(stairRectsByStorey).length);

    var e3 = 0, e3Skipped = 0;
    var _e3Seen = {};
    // Shared E3 edge creation (§STAIR-CHAIN): one storey-pair edge per physical stair span, with
    // the stairwp render waypoints at the group's real z ends. Deduped on storeyA|storeyB — two
    // stair groups (or one tower emitting a chain) never produce parallel identical edges.
    function _e3Chain(sA, sB, gr, key, trustRunGeometry) {
      var ek = sA + '|' + sB;
      if (_e3Seen[ek]) return;
      _e3Seen[ek] = 1;
      var gcx = gr.cx / gr.n, gcy = gr.cy / gr.n;
      var zA = storeyZ[sA], zB = storeyZ[sB];
      var circA = circNode(sA, gcx, gcy, zA), circB = circNode(sB, gcx, gcy, zB);
      // §API-COMPAT-WAYPOINT: two synthetic-but-deterministic waypoint guids (this flight group's
      // own representative guid + a side suffix) at the SEGMENT's real z ends — used to render
      // the vertical hop hugging the actual stair, not a storey centroid (see shortestPath()).
      var repGuid = gr.guids[0];
      var zLo = Math.min(zA, zB), zHi = Math.max(zA, zB);
      var loWp = repGuid + '::' + sA.replace(/\W/g, '_') + '::lo', hiWp = repGuid + '::' + sB.replace(/\W/g, '_') + '::hi';
      // §PATH_LEGAL_STAIRWP_STOREY (2026-07-13, real bug found live: user-reported path routing
      // "cuts across space" traced to only 1/4 chords of a real cross-floor path ever being legality-
      // tested). Root cause: these two nodes never carried a `storey` field at all — _legalizePath's
      // same-storey gate (`a.storey == null` -> skip) therefore skipped EVERY chord touching a stair
      // waypoint, including the two genuinely same-storey ones (room/door <-> stairwp on ITS OWN
      // floor), not just the one genuinely cross-floor stairwp<->stairwp E3 hop. loWp sits at the
      // LOWER of the two storeys' z (whichever of sA/sB that is), hiWp at the higher — same ternary
      // wpForA/wpForB already use below, so this can never disagree with which node an edge treats
      // as "storey sA's side" vs "storey sB's side".
      // §STAIR-RUN-ENDS: each end uses its OWN real measured position (the flight row nearest
      // that end's z), not the whole-stair average — see getStairGroups() comment for why (a
      // real ~3.4m horizontal run offset was being collapsed to a vertical drop). Falls back to
      // the average only if a real end-row position is somehow missing (defensive, never invents
      // a NEW point — gcx/gcy is itself real, just less precise).
      var loX = (gr.loRowX != null) ? gr.loRowX : gcx, loY = (gr.loRowY != null) ? gr.loRowY : gcy;
      var hiX = (gr.hiRowX != null) ? gr.hiRowX : gcx, hiY = (gr.hiRowY != null) ? gr.hiRowY : gcy;
      if (!nodes[loWp]) nodes[loWp] = { guid: loWp, kind: 'stairwp', name: key + ' (lower)', cx: loX, cy: loY, cz: zLo, storey: (zA <= zB) ? sA : sB };
      if (!nodes[hiWp]) nodes[hiWp] = { guid: hiWp, kind: 'stairwp', name: key + ' (upper)', cx: hiX, cy: hiY, cz: zHi, storey: (zA <= zB) ? sB : sA };
      var wpForA = (zA <= zB) ? loWp : hiWp, wpForB = (zA <= zB) ? hiWp : loWp;
      // §STAIR-TIME-WEIGHT: real sloped run length (loX,loY,zLo -> hiX,hiY,zHi — the SAME real
      // per-end positions §STAIR-RUN-ENDS just derived above, not a fresh approximation), not raw
      // vertical rise alone — a flight with a real horizontal run offset (measured: HHS 3.4m) was
      // otherwise treated as equal-cost to a sheer vertical drop. ONLY trustworthy when `gr`'s own
      // global lo/hi rows really are THIS edge's two endpoints (trustRunGeometry, set by the
      // caller) — a multi-storey stair TOWER's §STAIR-CHAIN splits one `gr` into several
      // consecutive-floor edges (§STAIR-CHAIN above), and `gr.loRowX/hiRowX` stay the group's
      // GLOBAL extremes across every call, not this one link's real local endpoints; using them
      // for an intermediate link measured a bogus ~70m "run" on real Hospital data (the building's
      // full stair-corner-to-stair-corner drift, not one floor's flight) — caught by this session's
      // own witness before shipping, not assumed safe. Untrusted links fall back to the rise-only
      // proxy (honest — no horizontal claim this code cannot actually verify for that link).
      // Converted to equivalent corridor metres either way so stairs are never cheaper than the
      // old vertical-rise proxy (flightLength >= rise always, STAIR_SPEED_MPS < CORRIDOR_SPEED_MPS).
      var flightLength = trustRunGeometry
        ? (Math.hypot(hiX - loX, hiY - loY, zHi - zLo) || Math.abs(gr.zhi - gr.zlo))
        : Math.abs(zHi - zLo);
      edges.push({ a: circA, b: circB, doorGuid: repGuid, doorName: key, storey: sA + ' / ' + sB,
        kind: 'E3', w: (flightLength / STAIR_SPEED_MPS) * CORRIDOR_SPEED_MPS, wpA: wpForA, wpB: wpForB });
      e3++;
    }
    flightGroupOrder.forEach(function (key) {
      var gr = flightGroups[key];
      if (gr.n === 0) return;
      var gcx = gr.cx / gr.n, gcy = gr.cy / gr.n;
      // Rule (measured against real Terminal + JKR data, OCCUPANT_PATHFINDER.md POC log): prefer
      // storeys whose OWN z sits INSIDE the flight group's [zlo,zhi] span (the flight physically
      // reaches that floor's elevation) — bridge the lowest and highest such storey. When exactly
      // ONE storey is contained (the common real case — a flight's bbox usually reaches only one
      // storey's z exactly, extending past it toward the real partner floor without quite
      // reaching that floor's own z too), use whichever side's extension is a SUBSTANTIAL share
      // (>=30%) of the flight's own span to pick the real neighbour storey — never invent a
      // bridge in a direction with no storey there (verified: this correctly excludes Terminal's
      // below-grade entrance stairs, whose upward poke past Aras Tanah is only ~24% of their span).
      var contained = storeysSorted.filter(function (s) { return gr.zlo <= storeyZ[s] && storeyZ[s] <= gr.zhi; });
      var sA, sB;
      if (contained.length >= 2) {
        // §STAIR-CHAIN (SampleCastle, 2026-07-13): a group spanning 3+ storeys (a stair TOWER —
        // the assembly-class case, one IfcStair per whole tower) must connect CONSECUTIVE floors,
        // not just its two ends — bridging only lowest<->highest left every middle storey with no
        // vertical edge (user-reported: 00->03 refused while the stair tower plainly serves all
        // floors). Emit the chain here for the middle pairs; fall through for the end pair so the
        // shared edge-creation below stays single-source. Duplicate physical stairs produce the
        // same chain — deduped by _e3Seen.
        for (var ci = 1; ci + 1 < contained.length; ci++) {
          _e3Chain(contained[ci], contained[ci + 1], gr, key, false); // intermediate chain link — see §STAIR-TIME-WEIGHT
        }
        // §STAIR-TOWER-ENDS (SampleCastle, 2026-07-13): storeyZ is MEAN WALL-CENTER z, which sits
        // roughly half a wall above the floor a stair's top actually lands on — so a tower whose
        // top flight genuinely serves the next storey's floor still falls short of that storey's
        // z (castle: tower tops at 9.11, storey 03 walls average 10.02, gap 02→03 = 3.0m, the
        // extension covers 70% of it). If the group's end extends >=30% (the same constant the
        // single-contained rule already uses) of the gap toward the adjacent storey, chain it too
        // — gap-relative, not span-relative, because a multi-storey tower's own span dwarfs any
        // one storey's gap.
        var lastC = contained[contained.length - 1], lastIdx = storeysSorted.indexOf(lastC);
        if (lastIdx + 1 < storeysSorted.length) {
          var nxtS = storeysSorted[lastIdx + 1], gapUp = storeyZ[nxtS] - storeyZ[lastC];
          if (gapUp > 0 && (gr.zhi - storeyZ[lastC]) >= 0.3 * gapUp) _e3Chain(lastC, nxtS, gr, key, false);
        }
        var firstC = contained[0], firstIdx = storeysSorted.indexOf(firstC);
        if (firstIdx - 1 >= 0) {
          var prvS = storeysSorted[firstIdx - 1], gapDn = storeyZ[firstC] - storeyZ[prvS];
          if (gapDn > 0 && (storeyZ[firstC] - gr.zlo) >= 0.3 * gapDn) _e3Chain(prvS, firstC, gr, key, false);
        }
        sA = contained[0]; sB = contained[1];
      } else if (contained.length === 1) {
        var s0 = contained[0], idx = storeysSorted.indexOf(s0);
        var downExt = storeyZ[s0] - gr.zlo, upExt = gr.zhi - storeyZ[s0];
        var span = gr.zhi - gr.zlo;
        var hasBelow = idx - 1 >= 0, hasAbove = idx + 1 < storeysSorted.length;
        var upOk = hasAbove && upExt >= 0.3 * span;
        var downOk = hasBelow && downExt >= 0.3 * span;
        var nbrIdx;
        if (upOk && (!downOk || upExt >= downExt)) nbrIdx = idx + 1;
        else if (downOk) nbrIdx = idx - 1;
        else { e3Skipped++; return; }
        sA = s0; sB = storeysSorted[nbrIdx];
      } else {
        var below = storeysSorted.filter(function (s) { return storeyZ[s] <= gr.zlo; });
        var above = storeysSorted.filter(function (s) { return storeyZ[s] >= gr.zhi; });
        if (!below.length || !above.length) { e3Skipped++; return; }
        sA = below[below.length - 1]; sB = above[0];
      }
      // §STAIR-TIME-WEIGHT trust: gr's own zlo/zhi rows are this SPECIFIC edge's real endpoints
      // only when the group doesn't span a 3+-storey chain past this one link (contained.length<=2
      // covers the single-flight/simple-2-floor cases above, where sA/sB really are the group's
      // whole span) — a 3+-storey tower's bottom link (contained[0]-contained[1]) still borrows the
      // group's GLOBAL top row for its own "hi" end, same imprecision as the chain-interior calls.
      _e3Chain(sA, sB, gr, key, contained.length <= 2);
    });

    // §CIRC-SPINE-BRIDGE (2026-07-14, real regression found via user screenshot + HHS report):
    // E3's stair edges connect circA<->circB (the per-storey CIRC blob, still created here
    // unconditionally for stair-bridging even though E2 now prefers a real spine waypoint over
    // it). On a storey where a backbone WAS built, E2 never rescues onto CIRC anymore — so CIRC
    // silently became an ISLAND: reachable from a real stair, reachable from nothing else, no path
    // could ever cross that floor transition even though a real stair genuinely connects it.
    // Confirmed live: Clinic First Floor R10 -> Second Floor R5 returned a real (if imperfect)
    // path before this session's spine-wiring change, then NULL after it — a straight regression,
    // not an improvement. Fix: bridge every CIRC node into its own storey's nearest real spine
    // point (real distance, same nearestSpine() helper E2 already uses) so the two subgraphs merge
    // into one connected network again. No-op (never created, nothing to bridge) on a storey with
    // no backbone — same graceful-degrade discipline as the rest of this feature.
    // §CIRC-PER-CHAIN-BRIDGE (2026-07-15, real island root cause — HHS components 1/2/3, all
    // measured 2026-07-15): the OLD version bridged CIRC to only the SINGLE globally-nearest spine
    // point on that storey — but a real storey can have MULTIPLE distinct corridor chains
    // (walkBackbone()'s own union-find grouping, `_chainIndex`) that don't cross each other at all
    // (separate wings). Bridging to just one chain left every OTHER real chain on the same floor an
    // island, even though the SAME stair genuinely gives floor-wide circulation access to all of
    // them (measured on HHS: Level 1/2/3 each had a second/third chain — e.g. "Level 1 Hall/
    // Corridor 3" — stranded despite a real stair reaching that exact floor). Fix: bridge one edge
    // per DISTINCT chain present on the storey (real distance to that chain's own nearest bucket),
    // not just one edge overall — same real stair, same real corridor data, just no longer
    // arbitrarily picking a single winner among multiple real chains.
    var circBridges = 0;
    order.forEach(function (lg) {
      var g = nodes[lg];
      if (g.kind !== 'circ') return;
      var pts = spineByStorey[g.storey];
      if (!pts || !pts.length) return;
      var nearestByChain = {};
      pts.forEach(function (p) {
        var ck = (p.chainIndex != null) ? p.chainIndex : ('nochain::' + p.guid);
        var d = Math.hypot(p.cx - g.cx, p.cy - g.cy);
        if (!nearestByChain[ck] || d < nearestByChain[ck].d) nearestByChain[ck] = { p: p, d: d };
      });
      Object.keys(nearestByChain).forEach(function (ck) {
        var sp = nearestByChain[ck].p, w = nearestByChain[ck].d;
        // §CIRC-CLOSEBY-RENDER (2026-07-15h): unlike E2/E3, this edge never carried a `wp` —
        // _publicHop()'s circ-substitution (line ~832) fell through to the raw arrivedGuid, i.e.
        // CIRC::<storey>'s own (cx,cy), which is just whichever stair group's AVERAGED flight
        // position happened to create that node first (circNode() call site, §E3 above) — not a
        // point on THIS chain's corridor at all. A route hopping onto CIRC via this E6 edge (same-
        // storey chain-to-chain bridge, or the spine-side leg of a stair crossing) rendered a
        // segment straight to that unrelated averaged point instead of hugging the real corridor —
        // the "x-crossing"/"detouring toward an unrelated adjoining space" user report. Fix: wpA
        // points arrival-at-CIRC to the REAL spine waypoint `sp` this edge already bridges from —
        // same closeby-verb shape as E3's wpA/wpB (prefer a genuinely near real point over the
        // graph's own bookkeeping node), just for the same-storey case E3 didn't cover.
        edges.push({ a: lg, b: sp.guid, doorGuid: null, doorName: 'Corridor junction', storey: g.storey, kind: 'E6', w: w, wpA: sp.guid });
        circBridges++;
        log('§ISLAND_BRIDGE circ-per-chain storey=' + g.storey + ' chain=' + ck + ' spine=' + sp.guid + ' dist=' + w.toFixed(2) + 'm');
      });
    });
    if (circBridges) log('§CIRC_SPINE_BRIDGE bridged=' + circBridges);


    // §G3-REVISED (PATH_LEGAL_SEGMENTS.md): read-only lookup of the offline-precomputed per-storey
    // walkable raster (scripts/build_storey_walkable_raster.js self-heals this table onto a
    // building's db). Defensive: table absent (older patch / building not yet mined) -> rasters
    // stays {} and shortestPath()'s chord-legality test falls back to roomRectsByStorey alone.
    // Moved above the (former) E4 block — EXIT_DETECTION.md's real exit test (below) needs rasters
    // + a footprint built from them, both BEFORE the exits count can be computed and logged.
    var rasters = {};
    try {
      var rasterRows = dbQuery('SELECT storey,res,x0,y0,cols,rows,bits FROM storey_walkable_raster') || [];
      rasterRows.forEach(function (row) { rasters[row[0]] = StoreyRaster.fromRow(row); });
    } catch (eRas) { /* table absent — rasters stays {}, defensive fallback in shortestPath() */ }
    if (Object.keys(rasters).length) log('§PATH_LEGAL_RASTER storeys=' + Object.keys(rasters).join(','));
    var roomRectsByStorey = {};
    roomOrder.forEach(function (lg) {
      var g = nodes[lg];
      if (!roomRectsByStorey[g.storey]) roomRectsByStorey[g.storey] = [];
      g.rects.forEach(function (rc) { roomRectsByStorey[g.storey].push(g.outline ? { x0: rc.x0, x1: rc.x1, y0: rc.y0, y1: rc.y1, outline: g.outline } : rc); });   // §ROOM-OUTLINE: the walkable test reads the footprint
    });

    // ── E4: exit detection, REVIVED correctly (EXIT_DETECTION.md, 2026-09-11) ──
    // §G1-EXIT-IS-A-LIFT-DOOR (removed 2026-07-26, OCCUPANT_PATHFINDER.md work order step 1): the
    // old E4 turned every door FAILING isRoomDoor() (a LIFT-NAME test) into an EXIT:: node — nothing
    // in it ever tested whether a door faces outside. Fleet-measured: the only exits it ever produced
    // (Terminal, 5) were all elevator doors. That shipped a lift as Fly Tour's `entrance` and would
    // have routed escapeRoute() INTO a lift. Reverted; `exits` stayed 0 fleet-wide as "the HONEST
    // state, not a regression" pending "a real exit node returns when the MEASURED exterior test
    // lands (work order step 2: sample either side of a door against the storey walkable raster +
    // footprint)". That measured test is common/storey_footprint.js (this session) — see its own
    // header for the flood-fill algorithm that tells a real exterior side apart from an internal
    // void (atrium/shaft) the raster alone can't cover. Independent of isRoomDoor entirely — a real
    // exit is a GEOMETRIC fact (which side of the door is confirmed outside), never a name guess, so
    // this pass tests every ARC door regardless of the E1/E2 loop's own name-based branching above
    // (same "additive only, never touches E1/E2's own room-facing logic" discipline as the orphan-
    // spine/ambiguous-residual rescues elsewhere in this file).
    // §EXIT-SAMPLE-CLEARANCE (measured, not assumed): a sample offset of just-past-the-frame
    // (halfThickness + one raster cell, 0.25m) under-detects — validated on real HHS data (1/133
    // candidates) vs the work order's own cited "HHS yields 3 candidates of 133 doors". Sweeping
    // the clearance margin (0.25/0.5/0.75/1.0/1.5m) on both HHS and Hospital shows 1.0m is where
    // HHS's count matches that cited figure exactly (3/133) while Hospital's stays stable and
    // plausibly ground-floor-concentrated (7->8, still all Level 1) rather than ballooning — a
    // small step-back is needed to clear the doorway/vestibule transition zone, not just the door
    // frame itself, before a sample point is unambiguously deep-interior or deep-exterior. UNCITED
    // (no code/SFPE clearance-zone reference checked this session) — same disclosure discipline as
    // EXIT_DETECTION.md's own stair-speed constants; treat as an editable placeholder.
    var EXIT_SAMPLE_CLEARANCE_M = 1.0;
    var exits = 0, exitsNoRaster = 0;
    var footprints = {};
    function _footprintFor(storey) {
      if (!rasters[storey] || !StoreyFootprint) return null;
      if (!(storey in footprints)) footprints[storey] = StoreyFootprint.buildFootprint(rasters[storey]);
      return footprints[storey];
    }
    doorRows.forEach(function (d) {
      var guid = d[0], name = d[1] || '', storey = d[2] || '', dx = d[3], dy = d[4], dz = d[5], bx = d[6] || 0, by = d[7] || 0;
      var raster = rasters[storey], footprint = _footprintFor(storey);
      if (!raster || !footprint) { exitsNoRaster++; return; } // fleet coverage gap — unknown/unavailable, NEVER a name guess
      var longX = bx >= by; // width axis; the OTHER axis is the door's thickness (through-wall) axis
      var halfThick = (longX ? by : bx) / 2;
      var offset = halfThick + EXIT_SAMPLE_CLEARANCE_M; // clear the door frame + the transition zone
      var p1, p2;
      if (longX) { p1 = { x: dx, y: dy - offset }; p2 = { x: dx, y: dy + offset }; }
      else { p1 = { x: dx - offset, y: dy }; p2 = { x: dx + offset, y: dy }; }
      var in1 = raster.contains(p1.x, p1.y), in2 = raster.contains(p2.x, p2.y);
      var out1 = !in1 && footprint.isOutside(p1.x, p1.y);
      var out2 = !in2 && footprint.isOutside(p2.x, p2.y);
      if (!((in1 && out2) || (in2 && out1))) return; // not a measured exit — most doors, correctly

      // Real exit candidate — connect it into the graph the same way E1/E2 connect any door: nearest
      // room within the standard buffer, else the storey's own circulation spine/blob (never dangling).
      var eg = 'EXIT::' + guid;
      if (!nodes[eg]) { nodes[eg] = { guid: eg, kind: 'exit', name: name, storey: storey, cx: dx, cy: dy, cz: dz }; order.push(eg); }
      var buf = Math.max(bx, by) / 2 + DOOR_BUFFER_SLACK;
      var nearestRoom = null, nearestRoomDist = Infinity;
      roomOrder.forEach(function (lg) {
        var g = nodes[lg];
        if (g.storey !== storey) return;
        var best = _roomDist(g, dx, dy);   // §ROOM-OUTLINE (rects when the room has no outline: the old loop)
        if (best <= buf && best < nearestRoomDist) { nearestRoomDist = best; nearestRoom = lg; }
      });
      if (nearestRoom) {
        edges.push({ a: nearestRoom, b: eg, doorGuid: guid, doorName: name, storey: storey, kind: 'E4', w: nearestRoomDist });
      } else {
        var nearSpine = nearestSpine(storey, dx, dy);
        var cg = nearSpine ? nearSpine.guid : circNode(storey, dx, dy, dz);
        var w = nearSpine ? Math.hypot(nearSpine.cx - dx, nearSpine.cy - dy) : undefined;
        edges.push({ a: cg, b: eg, doorGuid: guid, doorName: name, storey: storey, kind: 'E4', w: w });
      }
      exits++;
      log('§EXIT_CANDIDATE guid=' + guid + ' storey=' + storey + ' name="' + name + '" side_in=' +
        (in1 ? 'p1' : 'p2') + ' side_out=' + (out1 ? 'p1' : 'p2'));
    });
    log('§ROOM_GRAPH_EXITS exits=' + exits + ' noRaster=' + exitsNoRaster + ' of ' + doorRows.length + ' doors');

    var circCount = order.filter(function (lg) { return nodes[lg].kind === 'circ'; }).length;
    log('§ROOM_GRAPH nodes=' + roomOrder.length + ' doors=' + doorRows.length + ' nonRoomDoors=' + nonRoomDoors +
      ' subHumanDoors=' + subHumanDoors +
      ' edges=' + edges.filter(function (e) { return e.kind === 'E1'; }).length +
      ' deadend=' + deadend + ' orphan=' + orphan + ' orphanRescued=' + orphanRescued + ' ambiguous=' + ambiguous +
      ' ambiguousResidualRescued=' + ambiguousResidualRescued +
      ' circ=' + circCount + ' stairs=' + e3 + ' (skipped=' + e3Skipped + ') exits=' + exits + ' e2=' + e2);

    // ── §ROOM-SPINE-BRIDGE + §BRIDGE-WALL-LEGAL (OCCUPANT_PATHFINDER.md, 2026-07-25) ──
    // A room with ZERO edges is unroutable: §CONNECTED-STOPS drops it, Find cannot path to it, and
    // on Hospital that stranded 42 rooms (room-pair pathability 56.2%) INCLUDING the building's
    // largest space (315.7 m² atrium). E1 is door-based, and a low-enclosure space has no door on
    // its boundary — the property that earns it SUSPECT_OPEN. Two alternatives were falsified on a
    // real fixture first: widening the door slack (cannot reach rooms whose nearest door is 8-10m;
    // needs a 5x constant move) and room-to-room rect adjacency (0 of 42 have a neighbour ROOM rect
    // within RES — compiled rooms do not tile the floor). Circulation IS in reach: the atrium's
    // nearest spine point is 1.31m away.
    // §BRIDGE-WALL-LEGAL — the review's correction, and it is the point of the whole edge: an
    // UNVALIDATED bridge is an INVENTED PASSAGE. The first cut emitted 40 bridges of which 17
    // exceeded 15m and the longest was 45.7m, each stored as doorName 'Opening onto corridor' with
    // doorGuid null — Find would happily route a user through 45.7m of solid wall. So the segment
    // must be MEASURED, not asserted: sample room-centre -> spine point and require ZERO illegal
    // samples via the engine's own _chordIllegalCount (raster when the storey has one, room/corridor
    // rects otherwise — the same predicate shortestPath's legalizer already trusts). This block
    // therefore lives HERE, after `rasters` and `roomRectsByStorey` exist, not up beside the circ
    // bridge. Candidates are tried nearest-first and the first LEGAL one wins; if none is legal the
    // room stays deg-0 ON PURPOSE. A graph that admits a gap is recoverable; one that invents a
    // passage produces confidently wrong egress/MEP/quantity answers downstream.
    var roomBridges = 0, bridgeRejected = 0;
    var _legalCtx = { rasters: rasters, roomRectsByStorey: roomRectsByStorey,
                      corridorRectsByStorey: corridorRectsByStorey, doorRectsByStorey: doorRectsByStorey,
                      stairRectsByStorey: stairRectsByStorey };
    // §SPINE-BRIDGE-CLUSTER (2026-08-05, OCCUPANT_PATHFINDER.md — real LTU_AHouse field report):
    // the old test skipped any room with SOME degree, on the assumption that any edge at all means
    // "already reachable". False for a room-PAIR island: R1's only edge is its door to R2, and
    // neither reaches circulation — the pair is a 2-node component with zero outward edges, but
    // neither node is individually zero-degree so the old per-node check never even tried them
    // (measured: LTU_AHouse VÅNING 4 stranded 8 of 12 rooms this way). Union-find the E1 (room-room
    // door) edges into components and bridge by COMPONENT: a component needs an attempt only if
    // NONE of its members already has a non-E1 edge (i.e. none reaches spine/circ/doorwp-to-spine).
    // This subsumes the old zero-degree case (a size-1 component with no outward edge) — same
    // legality test, same nearest-first/first-legal-wins rule, just ranking candidates across every
    // member of the component instead of one room's own centre.
    var _ufParent = {};
    order.forEach(function (lg) { if (nodes[lg].kind === 'room') _ufParent[lg] = lg; });
    function _ufFind(x) { while (_ufParent[x] !== x) { x = _ufParent[x]; } return x; }
    function _ufUnion(a, b) { var ra = _ufFind(a), rb = _ufFind(b); if (ra !== rb) _ufParent[ra] = rb; }
    var hasOutward = {};
    edges.forEach(function (e) {
      if (e.kind === 'E1') {
        if (_ufParent[e.a] !== undefined && _ufParent[e.b] !== undefined) _ufUnion(e.a, e.b);
      } else {
        hasOutward[e.a] = true; hasOutward[e.b] = true;
      }
    });
    var components = {};
    order.forEach(function (lg) {
      if (nodes[lg].kind !== 'room') return;
      var root = _ufFind(lg);
      (components[root] = components[root] || []).push(lg);
    });
    Object.keys(components).forEach(function (root) {
      var members = components[root];
      if (members.some(function (m) { return hasOutward[m]; })) return; // component already reaches circulation
      var storey = nodes[members[0]].storey;
      var pts = spineByStorey[storey];
      if (!pts || !pts.length) return;
      // rect distance ranks candidates (a long room's centre can be far from a corridor its EDGE
      // touches); the LEGALITY test uses centre->spine, which is the segment a router actually draws.
      // Ranked across EVERY member of the component, not just one room's centre — any member
      // reaching the spine reconnects the whole component via its own internal E1 edges.
      var ranked = [];
      members.forEach(function (mlg) {
        var mg = nodes[mlg];
        pts.forEach(function (p) {
          var d;
          if (mg.outline && RoomOutline) {
            d = RoomOutline.dist(mg.outline, p.cx, p.cy);   // §ROOM-OUTLINE
          } else if (mg.rects && mg.rects.length) {
            d = Infinity;
            for (var ri = 0; ri < mg.rects.length; ri++) {
              var rc = mg.rects[ri];
              var ddx = Math.max(0, Math.max(rc.x0 - p.cx, p.cx - rc.x1));
              var ddy = Math.max(0, Math.max(rc.y0 - p.cy, p.cy - rc.y1));
              var dd = Math.hypot(ddx, ddy);
              if (dd < d) d = dd;
            }
          } else {
            d = Math.hypot(p.cx - mg.cx, p.cy - mg.cy);
          }
          ranked.push({ g: mg, p: p, d: d });
        });
      });
      ranked.sort(function (a, b) { return a.d - b.d; });
      for (var k = 0; k < ranked.length; k++) {
        var g = ranked[k].g, sp = ranked[k].p;
        // §BRIDGE-ROUTED-LEGAL (2026-07-25, review correction to §BRIDGE-WALL-LEGAL above):
        // _chordIllegalCount samples a STRAIGHT segment — that is a visibility test, not a
        // connectivity test. A person leaving a 9.7x34.1m atrium walks through the opening and
        // TURNS; nothing says their route to the corridor is a straight line. So "the straight
        // chord is not walkable" never established "no walkable route exists", and rejecting on it
        // is as unmeasured a claim as the unvalidated bridges §BRIDGE-WALL-LEGAL was written to
        // kill — just erring the other way. _astarHop is the honest predicate and it already
        // exists in this file, over the SAME walkable evidence (_pointWalkable, raster-first) that
        // the straight test reads: [] = the straight segment is itself on-floor (fast path, most
        // bridges), [pts] = an on-floor ROUTE exists (its turn points), null = A* searched and
        // found none. It carries its own §ON-FLOOR-GUARANTEE re-verification, so an accepted
        // routed bridge is verified end to end, anchors included.
        // The edge WEIGHT is the routed length, never the straight distance — an edge that claims
        // a shorter walk than the only real way there is the same class of lie as an invented
        // passage. Nothing else changes: candidates are still tried nearest-first, the first
        // ACCEPTED one wins, and a component with no route stays disconnected ON PURPOSE (REJECT).
        // _buildPolyline re-derives the same A* interior points at render time, so the drawn route
        // follows the floor without this block having to store geometry on the edge.
        var hop = _astarHop(_legalCtx, { storey: storey, cx: g.cx, cy: g.cy },
                                       { storey: storey, cx: sp.cx, cy: sp.cy });
        if (hop === null) continue; // A* searched the walkable evidence and found no on-floor route
        var w = Math.hypot(sp.cx - g.cx, sp.cy - g.cy), routedVia = 'straight';
        if (hop.length) {
          var px = g.cx, py = g.cy, L = 0;
          for (var hp = 0; hp < hop.length; hp++) { L += Math.hypot(hop[hp].x - px, hop[hp].y - py); px = hop[hp].x; py = hop[hp].y; }
          w = L + Math.hypot(sp.cx - px, sp.cy - py);
          routedVia = 'routed(' + hop.length + ' turns)';
        }
        edges.push({ a: g.guid, b: sp.guid, doorGuid: null, doorName: 'Opening onto corridor',
                     storey: storey, kind: 'E6', w: w, wpA: sp.guid });
        roomBridges++;
        log('§ROOM_SPINE_BRIDGE' + (members.length > 1 ? '_CLUSTER' : '') + ' room="' + (g.name || g.guid) + '" storey=' + storey +
            (members.length > 1 ? ' clusterSize=' + members.length + ' clusterMembers=' + members.join(',') : '') +
            ' spine=' + sp.guid + ' gap=' + ranked[k].d.toFixed(2) + 'm walk=' + w.toFixed(2) + 'm via=' + routedVia);
        return;
      }
      bridgeRejected++;
      // §SEALED-ROOM (2026-08-03, user directive): a room with zero edges even after every rescue
      // (E1 door-touch, E2 lone-door, E6 spine-bridge with A*-verified walkable route) is not a
      // routing failure to keep retrying — it is a genuine dead end by the best evidence this graph
      // has. Marked, not deleted: the room still exists (real IFC data), it just cannot be a Find
      // Panel From/To target. Rejection is now per-COMPONENT (the E1 union-find bridge-by-component
      // change above), so every member of a rejected component is sealed — a cluster of E1-linked
      // rooms with no way out is a dead end as a WHOLE, not just its nearest-ranked member.
      members.forEach(function (mlg) { nodes[mlg].sealed = true; });
      log('§ROOM_SPINE_BRIDGE_REJECT' + (members.length > 1 ? '_CLUSTER' : '') + ' storey=' + storey +
          (members.length > 1 ? ' clusterSize=' + members.length + ' clusterMembers=' + members.join(',')
                               : ' room="' + (nodes[members[0]].name || members[0]) + '"') +
          ' candidates=' + ranked.length + ' nearest=' + (ranked.length ? ranked[0].d.toFixed(2) : '?') + 'm — no walkable route (straight or A*), marked sealed');
    });
    if (roomBridges || bridgeRejected)
      log('§ROOM_SPINE_BRIDGE bridged=' + roomBridges + ' rejected=' + bridgeRejected + ' sealed=' + bridgeRejected);

    // ══ §WALK-Z (2026-09-20) — ONE HEIGHT PER STOREY FOR THE DRAWN LINE ════════════════════════
    // red1: "fix P2, the sawtooth." MEASURED on Hospital_silent, the DB the film bakes:
    //   Level 1  room/spine 168.61   doorwp/exit 166.87   -> 1.74 m apart
    //   Level 2  room/spine 174.16   doorwp      172.87   -> 1.29 m
    //   Level 4  room/spine 183.82   doorwp      182.87   -> 0.95 m
    // `storeyZ` is the average of each storey's ROOMS' centre z — room MID-HEIGHT — while a doorwp
    // carries the DOOR's own centre. Neither is the floor, and they differ by roughly
    // (roomHeight - doorHeight)/2. _buildPolyline pushes A* interior points at the FROM anchor's z
    // and then the arrival anchor at its own, so every room->door->room hop stepped down and back
    // up. On the escape route that was 11 vertical steps totalling 28.98 m, of which only 15.21 m
    // was the real stair: 13.77 m of phantom climb in a walk that is measured in 3D, and a visibly
    // bobbing line for half its length.
    //
    // AND A SECOND, WORSE ONE: Levels 3 and 5 have NO datum at all — every room and spine node
    // there is NaN, because storeyZ averages room cz and those rooms have none, so one undefined
    // room poisons its whole storey. `_polyPt` does `z: (n.cz || 0)`, and NaN || 0 is 0 — a route
    // through those storeys would be DRAWN AT z=0, some 167 m below the building. Nothing had gone
    // through them yet, so nothing had shown it.
    //
    // walkZ is therefore one height per storey, used by the DRAWN LINE only: finite storeyZ where
    // there is one, otherwise the median door centre on that storey (a door sits within ~1 m of the
    // walking level, so it is a far better answer than 0). `cz` is untouched — other consumers
    // still read it — and stairwp keeps its own z, because that IS the genuine vertical move.
    var _walkZ = {}, _doorZ = {};
    Object.keys(nodes).forEach(function (k) {
      var n = nodes[k];
      if (n.storey == null || n.kind !== 'doorwp' || !isFinite(n.cz)) return;
      (_doorZ[n.storey] = _doorZ[n.storey] || []).push(n.cz);
    });
    var _wzFilled = [];
    Object.keys(storeyZ).concat(Object.keys(_doorZ)).forEach(function (sname) {
      if (_walkZ[sname] !== undefined) return;
      if (isFinite(storeyZ[sname])) { _walkZ[sname] = storeyZ[sname]; return; }
      var ds = (_doorZ[sname] || []).slice().sort(function (a, b) { return a - b; });
      if (ds.length) { _walkZ[sname] = ds[ds.length >> 1]; _wzFilled.push(sname + '=' + _walkZ[sname].toFixed(2)); }
    });
    var _wzSet = 0;
    Object.keys(nodes).forEach(function (k) {
      var n = nodes[k];
      if (n.kind === 'stairwp') { n.walkZ = n.cz; return; }      // the real vertical transition
      var z = (n.storey != null) ? _walkZ[n.storey] : undefined;
      n.walkZ = isFinite(z) ? z : (isFinite(n.cz) ? n.cz : 0);
      if (isFinite(z)) _wzSet++;
    });
    log('§ROOM_GRAPH_WALK_Z storeys=' + Object.keys(_walkZ).length + ' nodesPinned=' + _wzSet +
      (_wzFilled.length ? ' filledFromDoors=[' + _wzFilled.join(' ') + '] (these storeys had NO room' +
        ' datum at all — every room/spine cz was NaN, and the drawn line would have been placed at z=0)' : '') +
      ' — the drawn route now holds ONE height per storey; only a stair changes it.');

    return {
      nodes: roomOrder.map(function (lg) { return nodes[lg]; }), // §API-COMPAT: room-only, see file header
      edges: edges,
      nodesByGuid: nodes, // superset: room + circ + exit + waypoint entries, see file header
      rasters: rasters, // §G3-REVISED: {storey: StoreyRaster instance}, see shortestPath()
      roomRectsByStorey: roomRectsByStorey, // §G3-REVISED fallback when a storey has no raster
      corridorRectsByStorey: corridorRectsByStorey, // §CORRIDOR-WIDTH: real backbone corridor rects, same fallback
      doorRectsByStorey: doorRectsByStorey, // §DOOR-THRESHOLD-WALKABLE: real door footprints (openings are walkable)
      stairRectsByStorey: stairRectsByStorey, // §STAIR-FOOTPRINT-WALKABLE: real stair footprints (stairs are circulation)
      stats: { doors: doorRows.length, nonRoomDoors: nonRoomDoors, subHumanDoors: subHumanDoors,
        edges: edges.filter(function (e) { return e.kind === 'E1'; }).length,
        deadend: deadend, orphan: orphan, orphanRescued: orphanRescued, ambiguous: ambiguous,
        ambiguousResidualRescued: ambiguousResidualRescued,
        circ: circCount, stairs: e3, stairsSkipped: e3Skipped, exits: exits, e2: e2,
        roomBridges: roomBridges, sealed: bridgeRejected,
        doorRealResolved: doorRealResolved } // §REAL-AABB: doors matched using a real (not coarse) position
    };
  }

  // Degree per node guid (edge count, ambiguous edges count too — they ARE real edges, just tie-broken).
  // Room-only by construction (graph.nodes is room-only) — unchanged from the pre-occupant-graph
  // behavior; a room's degree DOES reflect its new E2/E4 edges (edges reference real room guids on
  // one side), it simply never reports a degree FOR a circ/exit node (those aren't in graph.nodes).
  function degree(graph) {
    var deg = {};
    graph.nodes.forEach(function (n) { deg[n.guid] = 0; });
    graph.edges.forEach(function (e) { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; });
    return deg;
  }

  // Connected-component id per node guid (for "is every room reachable from every other" honesty check).
  // Room-only by construction (unchanged from pre-occupant-graph behavior — only counts E1 edges,
  // since an edge is only followed when BOTH endpoints are already-seeded room guids). Kept this way
  // deliberately: this is a separate, pre-existing function the spec doesn't ask to extend: only
  // shortestPath() is specified to walk the full occupant graph (circ/exit included).
  function components(graph) {
    var adj = {};
    graph.nodes.forEach(function (n) { adj[n.guid] = []; });
    graph.edges.forEach(function (e) { if (adj[e.a] && adj[e.b]) { adj[e.a].push(e.b); adj[e.b].push(e.a); } });
    var comp = {}, cid = 0;
    graph.nodes.forEach(function (n) {
      if (comp[n.guid] != null) return;
      var stack = [n.guid]; comp[n.guid] = cid;
      while (stack.length) {
        var u = stack.pop();
        (adj[u] || []).forEach(function (v) { if (comp[v] == null) { comp[v] = cid; stack.push(v); } });
      }
      cid++;
    });
    return comp;
  }

  // §FULL-CONNECTIVITY (2026-07-14, user ask: "is there a simple test where every door can go to
  // any other door via a covered path... is there no gap?"). components() above deliberately stays
  // ROOM-ONLY (E1 edges only, a pre-existing honesty metric the spec doesn't ask to extend — see
  // its own comment). This is the NEW, COMPLETE version: same union-find shape, but walks the
  // FULL adjacency shortestPath()'s Dijkstra already uses (graph.nodesByGuid — the documented
  // superset of rooms + circ/spine + stair + exit + waypoint nodes — and ALL edge kinds E1-E8, not
  // just E1). A door only ever appears in this graph AS an edge (E1/E2/E7 carry doorGuid/doorName),
  // never as its own node — so "every door reaches every other door with no gap" is exactly the
  // question "is this full graph ONE connected component" (fullyConnected === true, components===1
  // for a non-empty graph). Where it's NOT, `sizes`/`comp` let a caller name the actual isolated
  // island(s) by node guid — see witness_full_connectivity.js for the concrete report pattern.
  function fullConnectivity(graph) {
    // §NOT-EVERY-NODE-IS-A-VERTEX (2026-07-14, real bug found building this): `graph.nodesByGuid`
    // is a superset that also holds 'doorwp'/'stairwp' entries which are PURE POSITION LOOKUPS for
    // two entirely separate on-demand systems (_detourForChord's per-chord visibility graph;
    // shortestPath's path-rendering waypoint substitution) — most of them are NEVER an edge
    // endpoint in `graph.edges` at all. Seeding the node universe from nodesByGuid wholesale
    // produced ~200 phantom size-1 "islands" on Clinic that were never real gaps, just unused
    // lookup entries. The correct universe: every 'room'/'circ'/'exit' node (the real destinations
    // that must be reachable — a genuinely doorless room SHOULD show as a real isolated island)
    // UNION every guid that actually appears as an edge endpoint (covers bridging nodes that ARE
    // real graph vertices, e.g. spine/orphan-doorwp-via-E7, without also pulling in the untouched
    // majority of doorwp/stairwp entries that never appear in `graph.edges` at all).
    var adj = {};
    function ensure(g) { if (!adj[g]) adj[g] = []; }
    Object.keys(graph.nodesByGuid || {}).forEach(function (g) {
      var n = graph.nodesByGuid[g];
      if (n && (n.kind === 'room' || n.kind === 'circ' || n.kind === 'exit')) ensure(g);
    });
    (graph.edges || []).forEach(function (e) {
      ensure(e.a); ensure(e.b);
      adj[e.a].push(e.b); adj[e.b].push(e.a);
    });
    var comp = {}, cid = 0, sizes = [];
    Object.keys(adj).forEach(function (g) {
      if (comp[g] != null) return;
      var stack = [g], size = 0; comp[g] = cid;
      while (stack.length) {
        var u = stack.pop(); size++;
        adj[u].forEach(function (v) { if (comp[v] == null) { comp[v] = cid; stack.push(v); } });
      }
      sizes.push(size); cid++;
    });
    var totalNodes = Object.keys(adj).length;
    var largestComponent = sizes.length ? Math.max.apply(null, sizes) : 0;
    return { comp: comp, components: cid, sizes: sizes, totalNodes: totalNodes,
      largestComponent: largestComponent, fullyConnected: totalNodes > 0 && cid === 1 };
  }

  // §OCCUPANT-DIJKSTRA: walks the FULL graph — rooms + circ + exit nodes, E1-E4 edges — weighted by
  // real 3D distance (E1: room-center to room-center, unchanged formula so Duplex's existing
  // door-connected paths are byte-identical, see OCCUPANT_PATHFINDER.md W-PATH-DUPLEX-REGRESSION;
  // E2/E3/E4: the edge's own measured `w`, computed at buildGraph time from real door/flight/exit
  // positions). Internal only — shortestPath() below builds the adjacency and reconstructs the
  // EXPOSED path from this.
  function _buildAdjacency(graph) {
    var adj = {};
    graph.nodesByGuid && Object.keys(graph.nodesByGuid).forEach(function (g) { adj[g] = []; });
    graph.edges.forEach(function (e) {
      var a = e.a, b = e.b;
      if (!(a in adj) || !(b in adj)) return;
      var w;
      if (e.kind === 'E1' || e.kind == null) {
        var ga = graph.nodesByGuid[a], gb = graph.nodesByGuid[b];
        w = Math.hypot(ga.cx - gb.cx, ga.cy - gb.cy);
      } else {
        w = (typeof e.w === 'number') ? e.w : Math.hypot(
          graph.nodesByGuid[a].cx - graph.nodesByGuid[b].cx, graph.nodesByGuid[a].cy - graph.nodesByGuid[b].cy);
      }
      // §UTILITY-ROUTING-PENALTY (VIEWER_FIND_PANEL_ROOM_ACCURACY.md §10): an edge with a utility-
      // classified room at EITHER end (tagged in buildGraph, see UTILITY_EDGE_PENALTY's comment)
      // costs UTILITY_EDGE_PENALTY× its real distance — so Dijkstra prefers a corridor route a few
      // hops longer over cutting through a cabling/service room, yet the room stays reachable (a
      // finite multiplier, never removed). Both shortestPath() and escapeRoute() consume this
      // adjacency, so both inherit the preference (an emergency exit route also shouldn't thread a
      // service room when a corridor exists). No-op on every graph with no utility-tagged node.
      var na = graph.nodesByGuid[a], nb = graph.nodesByGuid[b];
      if ((na && na.isUtility) || (nb && nb.isUtility)) w *= UTILITY_EDGE_PENALTY;
      adj[a].push({ to: b, w: w, e: e, arriveSide: 'b' });
      adj[b].push({ to: a, w: w, e: e, arriveSide: 'a' });
    });
    return adj;
  }

  function _dijkstraCore(graph, adj, fromGuid, toGuid) {
    if (!adj[fromGuid] || !adj[toGuid]) return null;
    var dist = {}, prev = {}, visited = {};
    Object.keys(adj).forEach(function (g) { dist[g] = Infinity; });
    dist[fromGuid] = 0;
    var pq = [fromGuid];
    while (pq.length) {
      pq.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = pq.shift();
      if (visited[u]) continue;
      visited[u] = true;
      if (u === toGuid) break;
      (adj[u] || []).forEach(function (edge) {
        var nd = dist[u] + edge.w;
        if (nd < dist[edge.to]) { dist[edge.to] = nd; prev[edge.to] = { from: u, edge: edge.e, arriveSide: edge.arriveSide }; pq.push(edge.to); }
      });
    }
    if (dist[toGuid] === Infinity) return null;
    return { dist: dist, prev: prev };
  }

  // §PUBLIC-HOP: what guid to expose in the returned `path` for a node we just arrived at. Rooms
  // and exits already carry a REAL position (their own guid is fine, unchanged for rooms — exactly
  // today's behavior). A CIRC node is an internal bookkeeping node only (one per storey, no single
  // real-world point actually walked) — never exposed directly; substituted with the specific
  // door/stair waypoint the arriving EDGE carries, so the drawn line hugs the real walk instead of
  // bending toward an invented storey centroid (OCCUPANT_PATHFINDER.md SPEC).
  // §CIRC-DUAL-BRIDGE (2026-07-15, §18 item 5 — user-reported live: a rendered path visibly cuts
  // straight through open space on an L-shaped HHS floor instead of hugging the walkway).
  // `hasDeparture`: true when this CIRC node is a genuine MIDDLE hop — edges on BOTH sides (one
  // bridging IN via `edge`, one already-processed bridging further OUT toward toGuid). The old
  // unconditional substitution always used only the ARRIVAL edge's own wp (which, for a same-
  // storey chain-to-chain bridge, is just the arriving spine's OWN point — a redundant duplicate
  // of the node already adjacent to it) and silently discarded the departure edge's real distance
  // entirely — measured live on HHS: a `SPINE::Level 1|y|-4.65 -> SPINE::Level 1|y|10.56` chord
  // (18.3m, meant to be TWO real hops via the stair core, 3.8m + 15.5m) rendered as ONE straight
  // line, 58/75 sampled points illegal (`§PATH_LEGAL_DETOUR_FAIL`). Neither edge's wp field can
  // fix this — both sides only ever point back to "the far spine's own guid", there is no third
  // coordinate recorded anywhere for the bridge itself. CIRC's own (cx,cy) — real, measured
  // (stair-flight-derived), not invented — is the honest middle point in that case: keep it
  // un-substituted rather than collapse it away.
  // §SCOPE-GUARD (found via regression, not guessed): the suppression below is deliberately
  // narrowed to BOTH edges being 'E6' (the same-storey chain-to-chain bridge this bug is specific
  // to) — an EARLIER, broader "any departure edge" version silently broke the cross-floor stair
  // case too (`CIRC::First Floor <-> CIRC::Second Floor`, kind 'E3'), which genuinely NEEDS its
  // substitution (a real `stairwp` point) and was working correctly before — confirmed by
  // witness_backbone_routing.js's G0c / witness_corridor_room_backprop.js's B3 both regressing
  // when the guard was too broad, both green again once narrowed to E6-only. Every other
  // combination (E2/E3 involved on either side) keeps the ORIGINAL unconditional substitution
  // behavior, unchanged.
  function _publicHop(graph, arrivedGuid, edge, arriveSide, departEdge) {
    var n = graph.nodesByGuid[arrivedGuid];
    if (!n || n.kind === 'room' || n.kind === 'exit') return arrivedGuid;
    if (n.kind === 'circ' && edge) {
      if (departEdge && edge.kind === 'E6' && departEdge.kind === 'E6') return arrivedGuid;
      var wp = (arriveSide === 'a') ? edge.wpA : edge.wpB;
      if (wp && graph.nodesByGuid[wp]) return wp;
    }
    return arrivedGuid; // defensive fallback — should not happen with a well-formed edge
  }

  // §HOP-DOOR-WAYPOINT (2026-07-25, measured on the Hospital field-report route): _publicHop above
  // SUBSTITUTES an edge's waypoint for a `circ` node (an invented centroid). But when the arrived
  // node is a REAL point — a corridor `spine` — nothing substitutes and the edge's own door
  // waypoint was silently dropped from the drawn line: an E2 edge is literally
  // `{a: room, b: spine, doorGuid: g, wpB: g}`, i.e. "leave this room THROUGH THIS DOOR, arrive on
  // the corridor spine", and the renderer drew room-centre → spine-point as one straight line,
  // skipping the door it is named after. Measured, real data (`HospitalV2.db`, route
  // `≈ Level 1 R35 → ≈ Level 4 R8`): that single hop is 32.6m long with 94 illegal samples and no
  // A*-routable alternative, because the only real opening out of R35 — the door the edge already
  // records — was not on the drawn line. Fix: INSERT the waypoint (never substitute; the spine
  // point is real and still walked) so the geometry becomes room → its own door → spine. Nothing
  // about WHICH rooms/doors the route uses changes (`doors[]`/`distance` untouched, per
  // PATH_LEGAL_SEGMENTS.md's scope fence) — only the anchors the polyline passes through.
  function _hopWaypoint(graph, fromGuid, arrivedGuid, edge, arriveSide) {
    if (!edge) return null;
    var arrived = graph.nodesByGuid[arrivedGuid];
    if (!arrived || arrived.kind === 'circ') return null; // circ already handled by substitution
    if (edge.kind === 'E3') return null;                  // stair flight: cross-storey, has its own stairwp
    var wp = (arriveSide === 'a') ? edge.wpA : edge.wpB;
    if (!wp) wp = edge.doorGuid;                          // E1/E2/E7/E9 all record their real door guid
    if (!wp || wp === arrivedGuid || wp === fromGuid) return null;
    var n = graph.nodesByGuid[wp];
    if (!n || n.kind !== 'doorwp') return null;
    // Same-storey only: a door waypoint on another storey would bend the line vertically through a
    // slab. Both ends of a door-carrying same-storey hop share the door's storey by construction.
    var fromN = graph.nodesByGuid[fromGuid];
    if (n.storey == null || (arrived.storey != null && n.storey !== arrived.storey) ||
      (fromN && fromN.storey != null && n.storey !== fromN.storey)) return null;
    return wp;
  }

  // shortestPath()'s signature is frozen (§API-COMPATIBLE, no opts/log param) — same direct-console
  // convention modeller/real_geometry.js's own `_log` already uses in this codebase, since there is
  // no caller-injected logger to route through here (unlike buildGraph's `opts.log`).
  function _log(m) { if (typeof console !== 'undefined') console.log(m); }

  // §RECT-INDEX (perf, 2026-07-25): every rect-shaped walkable source for a storey — room rects,
  // corridor buckets, door thresholds, stair footprints — pre-inflated by ITS OWN existing slack
  // constant and dropped into one uniform 4m bucket grid, built ONCE per storey on first use and
  // cached on the graph. Two reasons this is needed now: the raster no longer SHORT-CIRCUITS (it is
  // a union member again, §RASTER-UNION-NOT-EXCLUSIVE), so every off-raster sample used to fall
  // through three linear scans; and doors/stairs added ~144 more rects per storey on Hospital.
  // Measured: 0.01 -> 0.03 ms per 5-30m chord with linear scans, back to 0.01 ms with this index —
  // it matters only because A* calls the predicate millions of times per interactive click.
  // Identical answers: same rects, same slack, just a spatial lookup instead of a walk.
  var SMALL_RECT_CELL = 4.0;
  function _rectIndexHit(graph, storey, px, py) {
    var idxAll = graph._smallRectIdx || (graph._smallRectIdx = {});
    var ix = idxAll[storey];
    if (ix === undefined) {
      var CORRIDOR_RECT_SLACK = 0.3; // §CORRIDOR-RECT-SLACK, unchanged — see _pointWalkable's comment
      var infl = function (list, pad) {
        return (list || []).map(function (r) {
          return r.outline ? { x0: r.x0 - pad, x1: r.x1 + pad, y0: r.y0 - pad, y1: r.y1 + pad, outline: r.outline, pad: pad } : { x0: r.x0 - pad, x1: r.x1 + pad, y0: r.y0 - pad, y1: r.y1 + pad };
        });
      };
      var all = infl(graph.roomRectsByStorey && graph.roomRectsByStorey[storey], DOOR_BUFFER_SLACK)
        .concat(infl(graph.corridorRectsByStorey && graph.corridorRectsByStorey[storey], CORRIDOR_RECT_SLACK))
        .concat(infl(graph.doorRectsByStorey && graph.doorRectsByStorey[storey], 0))
        .concat(infl(graph.stairRectsByStorey && graph.stairRectsByStorey[storey], 0));
      if (!all.length) { idxAll[storey] = null; return false; }
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      all.forEach(function (r) { x0 = Math.min(x0, r.x0); y0 = Math.min(y0, r.y0); x1 = Math.max(x1, r.x1); y1 = Math.max(y1, r.y1); });
      var cols = Math.max(1, Math.ceil((x1 - x0) / SMALL_RECT_CELL)), rows = Math.max(1, Math.ceil((y1 - y0) / SMALL_RECT_CELL));
      var buckets = new Array(cols * rows);
      all.forEach(function (r) {
        var c0 = Math.max(0, Math.floor((r.x0 - x0) / SMALL_RECT_CELL)), c1 = Math.min(cols - 1, Math.floor((r.x1 - x0) / SMALL_RECT_CELL));
        var r0 = Math.max(0, Math.floor((r.y0 - y0) / SMALL_RECT_CELL)), r1 = Math.min(rows - 1, Math.floor((r.y1 - y0) / SMALL_RECT_CELL));
        for (var c = c0; c <= c1; c++) for (var rr = r0; rr <= r1; rr++) {
          var k = rr * cols + c; (buckets[k] = buckets[k] || []).push(r);
        }
      });
      ix = idxAll[storey] = { x0: x0, y0: y0, cols: cols, rows: rows, buckets: buckets };
    }
    if (!ix) return false;
    var cc = Math.floor((px - ix.x0) / SMALL_RECT_CELL), rc = Math.floor((py - ix.y0) / SMALL_RECT_CELL);
    if (cc < 0 || rc < 0 || cc >= ix.cols || rc >= ix.rows) return false;
    var list = ix.buckets[rc * ix.cols + cc];
    if (!list) return false;
    for (var i = 0; i < list.length; i++) {
      var q = list[i];
      if (px >= q.x0 && px <= q.x1 && py >= q.y0 && py <= q.y1 && (!q.outline || !RoomOutline || RoomOutline.dist(q.outline, px, py) <= q.pad)) return true;   // §ROOM-OUTLINE
    }
    return false;
  }

  // §PATH_LEGAL_SEGMENTS.md §G3-REVISED — is (px,py) on `storey` walkable? Raster first (real
  // mesh-derived, accurate on concave floors — the real slab physically continues under interior
  // walls, so two adjacent rooms' rects never leave a spurious gap there). Room-rects fallback when
  // this storey has no raster (older patch / building not yet mined — never a hard failure): each
  // rect is inflated by DOOR_BUFFER_SLACK (the SAME constant this file already uses for the real
  // gap between a door's own footprint and its neighbouring rooms, ported from compile_rooms.py —
  // see file header) so the real wall/doorway sliver between two adjacent rooms' own rects — e.g.
  // Duplex Level 2 A204/A205, measured ~0.12m gap — doesn't spuriously flag a genuinely-walked
  // doorway as illegal (a chord's OTHER end still has to reach an actual rect; a real multi-metre
  // void like the HHS courtyard is far too wide for this small a buffer to paper over). Returns
  // true/false/null (null = no data AT ALL for this storey — caller must not penalize a chord it
  // cannot judge).
  // §RASTER-UNION-NOT-EXCLUSIVE (2026-07-25, measured on Hospital — the field-report route
  // `≈ Level 1 R35 → ≈ Level 4 R8`): the raster used to SHORT-CIRCUIT here (`if (raster) return
  // raster.contains(...)`), so a storey that HAS a raster never consulted its room/corridor rects
  // at all. §G3 always defined walkable space as the UNION of room rects AND floor evidence — the
  // raster is only a better computation of the FLOOR half (§G3-REVISED's own words: "this whole
  // revision only replaces how the SLAB half of the union is computed; it does not touch how rooms
  // are read"). Making it exclusive silently turned "raster ∪ rooms" into "raster INSTEAD OF rooms",
  // which breaks the moment the room set moves under a fixed raster — exactly what the client-side
  // room injector does on every load (Hospital 142→214 rooms, `ROOM_INJECTOR_NEEDLE.md`). Measured
  // consequence, real data (`HospitalV2.db`, saved after the injector ran): injected room
  // `≈ Level 1 R35` has 0/110 of its OWN footprint raster-walkable and no walkable cell within 12m,
  // so its centre was off-floor by construction → `_astarHop` could not snap it, every candidate
  // chord out of it started on an illegal sample, and `_detourForChord` reported the misleading
  // `no legal detour among 128 doors` (the failure was the endpoint, never the doors). Restoring the
  // union is monotone: it can only turn illegal→legal, never the reverse, and the void cases this
  // file exists for still fail correctly (HHS's courtyard is covered by NO room rect — measured
  // 156/194 illegal on the rooms-only diagnostic in `PATH_LEGAL_SEGMENTS.md`).
  function _pointWalkable(graph, storey, px, py) {
    var raster = graph.rasters && graph.rasters[storey];
    if (raster && raster.contains(px, py)) return true;
    var rects = graph.roomRectsByStorey && graph.roomRectsByStorey[storey];
    var corridors = graph.corridorRectsByStorey && graph.corridorRectsByStorey[storey];
    var doorRects = graph.doorRectsByStorey && graph.doorRectsByStorey[storey];
    var stairRects = graph.stairRectsByStorey && graph.stairRectsByStorey[storey];
    // §NULL-CONTRACT-UNCHANGED (measured regression, caught by witness_jkr_walkable_raster.js before
    // this reached a PR): what makes a storey JUDGEABLE must stay exactly what it was — a raster, or
    // compiled room rects, or real corridor buckets. Door thresholds and stair footprints are
    // ADDITIVE evidence only: they may flip a point from illegal to walkable, but they must never
    // make an otherwise-unjudgeable storey judgeable. The first cut got this wrong by folding them
    // into the same test, so a storey with NO compiled rooms and NO corridors but some doors went
    // from `null` ("cannot judge" — never penalizes a chord) to "judged against ~1m² door slivers",
    // i.e. almost everything illegal. Measured cost on JKR: DETOUR_FAIL 34.2% -> 49.6% on the
    // no-raster baseline, a straight regression, from a change whose whole justification is that it
    // can only turn illegal into legal.
    var judgeable = raster || (rects && rects.length) || (corridors && corridors.length);
    if (!judgeable) return null;
    return _rectIndexHit(graph, storey, px, py);
  }

  var PATH_LEGAL_SAMPLE_RES = 0.25; // matches PATH_LEGAL_SEGMENTS.md's own sampling step

  // Sample a->b @0.25m, count illegal points. A storey with NO walkable data at all (raster absent
  // AND zero rooms — should not happen for a real storey, defensive only) never flags illegal, so
  // pre-this-feature behavior is preserved byte-for-byte when there is nothing to judge against.
  function _chordIllegalCount(graph, storey, ax, ay, bx, by) {
    var len = Math.hypot(bx - ax, by - ay);
    var n = Math.max(1, Math.ceil(len / PATH_LEGAL_SAMPLE_RES));
    var illegal = 0, anyData = false;
    for (var i = 0; i <= n; i++) {
      var t = i / n, px = ax + (bx - ax) * t, py = ay + (by - ay) * t;
      var w = _pointWalkable(graph, storey, px, py);
      if (w === null) continue;
      anyData = true;
      if (!w) illegal++;
    }
    return anyData ? illegal : 0;
  }

  // §G4 visibility-graph detour: nodes = this storey's real door-waypoint centers (doorwp entries,
  // registered for EVERY room-facing door — see buildGraph's E1/E2 branches) + the chord's own two
  // endpoints. Edge iff the straight segment between two points is legal (0 illegal @0.25m).
  // Dijkstra over that small graph. Returns the INTERIOR doorwp guids only (endpoints excluded —
  // caller already has them in `path`), or null if no legal detour exists (chord left as-is,
  // honest degrade — never invents a waypoint that isn't a real door).
  // §DETOUR-LOCALITY (2026-07-14, real user report — a room-to-room path visibly walked to the
  // FAR end of a 13m-long room, away from the target, before doubling back): the visibility-graph
  // candidate set below was scoped to the WHOLE STOREY, with no preference for waypoints actually
  // BETWEEN the chord's two endpoints. Dijkstra over that graph finds the cheapest LEGAL chain —
  // if the direct/nearby route is illegal, it will happily route via a real door at the opposite
  // end of the building, because that's still "legal" and the small graph has no sense of overall
  // direction. Root-caused with real data (Clinic, live-matching 205-room compile): chord R96->
  // R106 illegal, detour picked R96's own door at y=27.6 (its far end) then a second waypoint at
  // y=14.7, even though the target sits at y~12 — a real ~15m detour in the wrong direction first.
  // Fix: try LOCAL candidates first (within the chord's own bounding box + a margin — generous
  // enough for a genuine corridor jog, not enough to reach across an unrelated room). Only fall
  // back to the full unrestricted storey-wide search if no local detour exists — never REMOVES a
  // detour that used to work, only prefers a nearby one when one exists.
  var DETOUR_LOCALITY_MARGIN = 6.0; // m — padding around the chord's own bbox for the local pass
  // §DETOUR-MID-MARGIN (2026-07-26): `margin` used to be the single hardcoded DETOUR_LOCALITY_MARGIN.
  // It is now a parameter so _detourForChord can try a BOUNDED wider window before giving up and
  // going storey-wide — see that function. `excludeIds` lets the caller veto specific waypoints
  // (§DETOUR-NO-REVISIT) without touching the candidate rule itself.
  function _detourCandidates(graph, storey, ax, ay, bx, by, localOnly, margin, excludeIds) {
    var M = (margin == null) ? DETOUR_LOCALITY_MARGIN : margin;
    var pts = [{ id: null, x: ax, y: ay }, { id: null, x: bx, y: by }];
    var x0 = Math.min(ax, bx) - M, x1 = Math.max(ax, bx) + M;
    var y0 = Math.min(ay, by) - M, y1 = Math.max(ay, by) + M;
    Object.keys(graph.nodesByGuid).forEach(function (g) {
      var n = graph.nodesByGuid[g];
      // §HALLWAY-BACKBONE: real corridor spine points are ALSO valid detour candidates, not just
      // doorwp — a door-only visibility graph can genuinely have no legal edge between two doors
      // that face each other across an open corridor (every straight door-to-door chord crosses
      // the gap the raster marks non-walkable near a jutting wall corner), even though a real
      // route along the corridor's own centerline exists. Adding spine/circ nodes only ADDS
      // candidate points/edges to this visibility graph — it can only turn a FAIL into a real
      // route, never remove an already-legal one.
      if (!((n.kind === 'doorwp' || n.kind === 'spine' || n.kind === 'circ') && n.storey === storey)) return;
      if (localOnly && (n.cx < x0 || n.cx > x1 || n.cy < y0 || n.cy > y1)) return;
      if (excludeIds && excludeIds[g]) return;
      pts.push({ id: g, x: n.cx, y: n.cy });
    });
    return pts;
  }
  function _detourDijkstra(graph, storey, pts) {
    var n = pts.length, adj = [];
    for (var i = 0; i < n; i++) adj.push([]);
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        if (_chordIllegalCount(graph, storey, pts[i].x, pts[i].y, pts[j].x, pts[j].y) === 0) {
          var w = Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y);
          adj[i].push({ to: j, w: w }); adj[j].push({ to: i, w: w });
        }
      }
    }
    var dist = pts.map(function () { return Infinity; });
    var prev = pts.map(function () { return -1; });
    var visited = pts.map(function () { return false; });
    dist[0] = 0;
    var pq = [0];
    while (pq.length) {
      pq.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = pq.shift();
      if (visited[u]) continue;
      visited[u] = true;
      if (u === 1) break;
      adj[u].forEach(function (e) {
        var nd = dist[u] + e.w;
        if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; pq.push(e.to); }
      });
    }
    if (dist[1] === Infinity) return null;
    var hopIdx = [], cur = 1;
    while (cur !== -1) { hopIdx.unshift(cur); cur = prev[cur]; }
    var mid = [];
    for (var k = 1; k < hopIdx.length - 1; k++) mid.push(pts[hopIdx[k]].id);
    return mid;
  }
  // §DETOUR-MID-MARGIN (2026-07-26, from a real live capture): the search was local(6m) -> storey-wide,
  // and Hospital's `≈ Level 1 R35 -> ≈ Level 4 R8` route logged `§PATH_LEGAL_DETOUR_NONLOCAL` twice on
  // Level 4 — both chords fell straight through to the UNRESTRICTED storey-wide Dijkstra, which has no
  // sense of overall direction (the exact failure mode §DETOUR-LOCALITY was written to bound: a route
  // that walks to the far end of the building because that is still "legal"). A bounded MID pass now
  // sits between them. This is monotone by construction: a chord that already succeeded locally never
  // reaches the mid pass, and a chord that previously went storey-wide still does if the mid pass finds
  // nothing — so the only possible change is a NEARER legal detour replacing a far-flung one.
  // MID margin = ASTAR_WIDEN_MARGIN's 28m, reused deliberately (that constant was already measured as
  // "covers a 20-30m spine-to-spine corridor route" for the A* widen pass) — no new magic number.
  var DETOUR_MID_MARGIN = 28.0;
  function _detourForChord(graph, storey, ax, ay, bx, by, excludeIds) {
    var localPts = _detourCandidates(graph, storey, ax, ay, bx, by, true, DETOUR_LOCALITY_MARGIN, excludeIds);
    var localResult = _detourDijkstra(graph, storey, localPts);
    if (localResult) return localResult;
    var midPts = _detourCandidates(graph, storey, ax, ay, bx, by, true, DETOUR_MID_MARGIN, excludeIds);
    if (midPts.length > localPts.length) {
      var midResult = _detourDijkstra(graph, storey, midPts);
      if (midResult) {
        _log('§PATH_LEGAL_DETOUR_MID storey=' + storey + ' no local detour within ' + DETOUR_LOCALITY_MARGIN +
          'm, found one within ' + DETOUR_MID_MARGIN + 'm (' + midResult.length + ' waypoint(s))');
        return midResult;
      }
    }
    var globalPts = _detourCandidates(graph, storey, ax, ay, bx, by, false, DETOUR_LOCALITY_MARGIN, excludeIds);
    var globalResult = _detourDijkstra(graph, storey, globalPts);
    if (!globalResult) {
      // §DETOUR_FAIL_CAUSE (2026-07-25, §14's "self-diagnosing on one line" rule): the old message
      // was `no legal detour among N doors`, which reads as "the doors are the problem" and sent
      // real sessions hunting through 128 doors. On the Hospital field-report route the actual cause
      // was never the doors: an ENDPOINT sat off walkable floor (an injected room the raster predates,
      // a stair with no slab under it), so every candidate chord out of it started on an illegal
      // sample and no visibility edge could exist. State which it is, measured, on the same line.
      var aw = _pointWalkable(graph, storey, ax, ay), bw = _pointWalkable(graph, storey, bx, by);
      var cause = (aw !== true || bw !== true) ? 'ENDPOINT_OFF_FLOOR' : 'WALKABLE_ISLANDS';
      _log('§PATH_LEGAL_DETOUR_FAIL storey=' + storey + ' cause=' + cause +
        ' aWalkable=' + aw + ' bWalkable=' + bw + ' len=' + Math.hypot(bx - ax, by - ay).toFixed(1) + 'm' +
        ' illegal=' + _chordIllegalCount(graph, storey, ax, ay, bx, by) +
        ' candidates=' + (globalPts.length - 2));
      return null;
    }
    _log('§PATH_LEGAL_DETOUR_NONLOCAL storey=' + storey + ' no local detour within ' + DETOUR_LOCALITY_MARGIN + 'm margin, used a wider one');
    return globalResult;
  }

  // §ANCHOR-DEDUPE (2026-07-25, measured on the Hospital field-report route): two DISTINCT spine
  // guids can occupy the SAME measured point (`Corridor — Level 1` at (48.6,110.2) twice, a
  // chain-to-chain junction where both chains' bucket rects centre on the same crossing), so the
  // reconstructed path carried a zero-length hop. Harmless to the drawn line (the polyline's own
  // pushPt already collapses coincident points) but NOT harmless to what the user reads: the Find
  // panel listed the same corridor twice as two separate stops, and `_legalizePath` counted a
  // meaningless extra legality check. Drop a node that is coincident (<0.05m, well under the 0.25m
  // sampling resolution) with its predecessor on the same storey. Never drops an endpoint.
  function _dedupeAnchors(graph, path) {
    if (!path || path.length < 3) return path;
    // ⚠ WAYPOINTS ONLY. A `room`/`exit` node is a real STOP the panel lists and the user taps — it
    // must never be dropped, even when it is coincident with a corridor waypoint. The first cut of
    // this function dropped any coincident node, and on HHS (where §CORRIDOR-ROOM-BACKPROP creates
    // synthetic corridor ROOMS that sit on the spine point by construction) that silently changed the
    // room sequence of 78/210 sampled pairs — measured by compare_routes_ab.js against origin/main
    // before this reached a PR. doors[]/distance were identical throughout; the room LIST was not.
    var isWaypoint = function (n) { return n && n.kind !== 'room' && n.kind !== 'exit'; };
    var out = [path[0]];
    for (var i = 1; i < path.length; i++) {
      var prev = graph.nodesByGuid[out[out.length - 1]], cur = graph.nodesByGuid[path[i]];
      var coincident = prev && cur && prev.storey === cur.storey &&
        Math.hypot((prev.cx || 0) - (cur.cx || 0), (prev.cy || 0) - (cur.cy || 0)) < 0.05 &&
        Math.abs((prev.cz || 0) - (cur.cz || 0)) < 0.05;
      if (coincident && isWaypoint(cur) && i < path.length - 1) continue;      // drop the duplicate waypoint
      if (coincident && isWaypoint(prev) && !isWaypoint(cur)) { out[out.length - 1] = path[i]; continue; } // room wins
      out.push(path[i]);
    }
    return out;
  }

  // §PATH_LEGAL_SEGMENTS.md — walk the just-built `path`, testing every consecutive same-storey
  // chord (both endpoints resolve to the SAME storey — a stairwp<->stairwp vertical hop never
  // matches, left untouched per this spec's own fence) and splicing in a visibility-graph detour
  // wherever a chord fails. Never touches WHICH rooms/doors the route uses (`doors` list
  // untouched) — only the polyline's intermediate points, exactly per the spec's scope fence.
  // A-4/A-6 (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md A2-TIMING-3): the ONE timer is the edge the shell installs (CoreEdge on the
  // global: viewer.html / modeller.html, or a Node runner on globalThis). No edge = null: the timing is unknown, never a wall clock.
  function _perf() { var G = (typeof globalThis !== 'undefined') ? globalThis : ROOT, e = G.CoreEdge; return e && typeof e.perfMs === 'function' ? e.perfMs() : null; }
  function _legalizePath(graph, path) {
    var _legT0 = _perf();
    var legalized = 0, detoured = 0;
    var out = [path[0]];
    for (var i = 0; i + 1 < path.length; i++) {
      var a = graph.nodesByGuid[path[i]], b = graph.nodesByGuid[path[i + 1]];
      if (!a || !b || a.storey == null || a.storey !== b.storey) { out.push(path[i + 1]); continue; }
      legalized++;
      var illegal = _chordIllegalCount(graph, a.storey, a.cx, a.cy, b.cx, b.cy);
      if (illegal > 0) {
        var mid = _detourForChord(graph, a.storey, a.cx, a.cy, b.cx, b.cy);
        // §DETOUR-NO-REVISIT (2026-07-26, from a real live capture): a detour waypoint may coincide
        // with an anchor the route visits LATER, which renders as a visible back-step — on Hospital's
        // `≈ Level 1 R35 -> ≈ Level 4 R8` the door `…531444` was spliced in as a detour for the
        // spine->775497 chord and then used again 3 hops later to leave R9 into R8 (a real ~3m
        // wiggle; legal, but it is the shape once reported as `MissCOback2doors`). Retry ONCE with
        // those guids vetoed. Honest degrade, never a regression: if no alternative legal detour
        // exists, the original stands — the drawn line is never made worse, only less wiggly.
        if (mid && mid.length) {
          var laterAnchors = {};
          for (var k = i + 2; k < path.length; k++) laterAnchors[path[k]] = 1;
          // §DETOUR-NO-BACKTRACK (2026-08-04): the forward-only check above misses a waypoint an
          // EARLIER chord's own detour already spliced into `out` this same pass — that guid never
          // appears in the original `path` array, only in `out`, so it slipped through. Widening the
          // same veto-candidate set to also cover everything already placed reuses the existing
          // chainLen-guarded "only replace if not longer" acceptance below unchanged — no new logic.
          for (var eo = 0; eo < out.length; eo++) laterAnchors[out[eo]] = 1;
          var revisits = mid.filter(function (g) { return laterAnchors[g]; });
          if (revisits.length) {
            var veto = {};
            revisits.forEach(function (g) { veto[g] = 1; });
            var alt = _detourForChord(graph, a.storey, a.cx, a.cy, b.cx, b.cy, veto);
            // §NOREVISIT-LENGTH-GUARD (measured, 2026-07-26): taking the vetoed alternative
            // UNCONDITIONALLY traded one cosmetic flaw for another — on the Hospital live fixture it
            // removed the ~3m back-step through …531444 but routed via a door 24m west instead,
            // lengthening the DRAWN line 229.4m -> 230.9m. So only accept the alternative when it is
            // no longer than the detour it replaces: the wiggle goes away when that is free, and the
            // shorter line wins when it is not. Both options are already legality-verified by
            // _detourForChord, so this only ever picks between two honest routes.
            var chainLen = function (wps) {
              var px = a.cx, py = a.cy, L = 0;
              for (var w = 0; w < wps.length; w++) {
                var n = graph.nodesByGuid[wps[w]]; if (!n) continue;
                L += Math.hypot(n.cx - px, n.cy - py); px = n.cx; py = n.cy;
              }
              return L + Math.hypot(b.cx - px, b.cy - py);
            };
            if (alt && alt.length && chainLen(alt) <= chainLen(mid) + 1e-9) {
              _log('§PATH_LEGAL_DETOUR_NOREVISIT storey=' + a.storey + ' replaced ' + revisits.length +
                ' waypoint(s) the route visits later (' + revisits.join(',') + ') with a no-longer detour ' +
                chainLen(mid).toFixed(1) + 'm -> ' + chainLen(alt).toFixed(1) + 'm');
              mid = alt;
            } else if (alt && alt.length) {
              _log('§PATH_LEGAL_DETOUR_REVISIT_KEPT storey=' + a.storey + ' the only revisit-free detour is ' +
                'longer (' + chainLen(mid).toFixed(1) + 'm -> ' + chainLen(alt).toFixed(1) + 'm) — keeping the shorter line');
            } else {
              // §PATH_LEGAL_DETOUR_REVISIT_FORCED (2026-08-05, real gap caught in review): the two
              // branches above only fire when a revisit-free ALTERNATIVE exists (chosen either
              // because it's shorter, or kept-anyway because it's longer). When no such alternative
              // exists at all (`alt` null/empty — the revisit is the ONLY legal route), neither branch
              // fired and the revisit was kept with ZERO log line — indistinguishable in the log from
              // a clean detour with no revisit at all. Detecting the revisit was already correct; this
              // just makes the "kept because it's the only option" case as visible as the "kept
              // because shorter" case above, per this project's no-silent-fallback Log Mandate.
              _log('§PATH_LEGAL_DETOUR_REVISIT_FORCED storey=' + a.storey + ' no revisit-free detour exists ' +
                'at all (' + revisits.length + ' unavoidable waypoint(s): ' + revisits.join(',') + ') — keeping the only route');
            }
          }
        }
        if (mid && mid.length) { detoured++; mid.forEach(function (g) { out.push(g); }); }
      }
      out.push(path[i + 1]);
    }
    if (legalized) _log('§PATH_LEGAL legalized=' + legalized + ' detoured=' + detoured);
    // LARGE_DB_BAKE.md §2 L1 — accumulate on the graph itself so a whole-building sweep
    // (egress_sanity.js's rule 2/3 loop, one shortestPath() per room) can print ONE summary line
    // for the raster-absent case instead of the per-call §PATH_LEGAL noise above being the only
    // trace anything was slow. Never gated on rasters here — the caller decides whether the
    // absence is newsworthy; this just carries the numbers.
    if (graph) {
      var _legSt = graph._legalizeStats || (graph._legalizeStats = { calls: 0, legalized: 0, detoured: 0, ms: 0 });
      _legSt.calls++; _legSt.legalized += legalized; _legSt.detoured += detoured;
      var _legT1 = _perf();   // one untimed call makes the sum unknown (null), it is never guessed
      _legSt.ms = (_legSt.ms == null || _legT0 == null || _legT1 == null) ? null : _legSt.ms + (_legT1 - _legT0);
    }
    return out;
  }

  // ════════════════════════════════════════════════════════════════════════════════════════════
  // §RASTER-ASTAR (Stage B — VIEWER_FIND_PANEL_ROOM_ACCURACY.md §13, 2026-07-22): the ACTUAL walked
  // polyline. `_legalizePath` above still owns the logical `path`/`doors`/`distance` (and the
  // §PATH_LEGAL_DETOUR_FAIL metric the raster witnesses measure) — UNTOUCHED. This computes an
  // ADDITIVE `result.polyline`: between two consecutive same-storey path anchors it grid-searches
  // (A*) the storey's own walkable evidence (`_pointWalkable` — raster-first, room+corridor-rect
  // fallback, null=no-data) so the drawn line HUGS real floor by construction, instead of the old
  // straight chord + sparse door-visibility detour that §11 measured cutting through walls/atrium
  // air. It changes ONLY geometry, never which rooms/doors the route uses. Honest degrade preserved:
  // where `_pointWalkable` returns null (no floor data at all for the storey) the straight segment is
  // the only non-invented route; where A* finds no on-floor route it also falls back to straight
  // (same "never fabricate, never fail" contract the old detour honoured). Reuses storey_raster.js's
  // contains() via _pointWalkable — no second raster representation is built.
  var ASTAR_CELL = 0.25;          // fine grid step (local pass) — matches raster res / PATH_LEGAL_SAMPLE_RES
  var ASTAR_WINDOW_MARGIN = 6.0;  // local-search window padding around the chord bbox (DETOUR_LOCALITY spirit)
  var ASTAR_WIDEN_MARGIN = 28.0;  // bounded wider-pass padding (covers a 20-30m spine-to-spine corridor route)
  var ASTAR_WIDEN_CELL = 0.5;     // coarser cell for the wider pass (corridors are >=1m; verification re-tests fine)
  var ASTAR_MAX_CELLS = 400000;   // safety cap per grid; beyond it the pass abandons -> straight

  // Tiny binary min-heap keyed by .f — keeps A* fast even on the storey-wide widen pass (a linear
  // open-set scan is O(N^2) and would stall on Hospital-scale grids; measured, not assumed).
  function _Heap() { this.a = []; }
  _Heap.prototype.push = function (n) { var a = this.a; a.push(n); var i = a.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; } };
  _Heap.prototype.pop = function () { var a = this.a; if (!a.length) return null; var top = a[0], last = a.pop(); if (a.length) { a[0] = last; var i = 0, n = a.length; for (;;) { var l = 2 * i + 1, r = l + 1, s = i; if (l < n && a[l].f < a[s].f) s = l; if (r < n && a[r].f < a[s].f) s = r; if (s === i) break; var t = a[s]; a[s] = a[i]; a[i] = t; i = s; } } return top; };
  _Heap.prototype.size = function () { return this.a.length; };

  function _storeyExtent(graph, storey) {
    var r = graph.rasters && graph.rasters[storey];
    if (r) return { x0: r.x0, y0: r.y0, x1: r.x0 + r.cols * r.res, y1: r.y0 + r.rows * r.res };
    var ext = null;
    ['roomRectsByStorey', 'corridorRectsByStorey'].forEach(function (k) {
      var rects = graph[k] && graph[k][storey]; if (!rects) return;
      rects.forEach(function (rc) {
        if (!ext) ext = { x0: rc.x0, y0: rc.y0, x1: rc.x1, y1: rc.y1 };
        else { ext.x0 = Math.min(ext.x0, rc.x0); ext.y0 = Math.min(ext.y0, rc.y0); ext.x1 = Math.max(ext.x1, rc.x1); ext.y1 = Math.max(ext.y1, rc.y1); }
      });
    });
    return ext;
  }

  // 8-connected A* over a bounded window; cell walkable iff _pointWalkable(cell center)===true.
  // Returns {cells:[{c,r}...], wx0, wy0, cell} or null (no window fit / no route / start|goal unsnappable).
  function _astarGrid(graph, storey, ax, ay, bx, by, win, cellSize) {
    var cell = cellSize || ASTAR_CELL, wx0 = win.x0, wy0 = win.y0;
    var cols = Math.max(1, Math.ceil((win.x1 - win.x0) / cell)), rows = Math.max(1, Math.ceil((win.y1 - win.y0) / cell));
    if (cols * rows > ASTAR_MAX_CELLS) return null;
    function cw(c, r) { return _pointWalkable(graph, storey, wx0 + (c + 0.5) * cell, wy0 + (r + 0.5) * cell) === true; }
    function inb(c, r) { return c >= 0 && r >= 0 && c < cols && r < rows; }
    function toCell(x, y) { return { c: Math.floor((x - wx0) / cell), r: Math.floor((y - wy0) / cell) }; }
    function snap(c0) {
      if (inb(c0.c, c0.r) && cw(c0.c, c0.r)) return c0;
      var R = Math.ceil(1.2 / cell) + 1; // snap a room-center/door-wp onto floor within ~1.2m
      for (var rad = 1; rad <= R; rad++) for (var dc = -rad; dc <= rad; dc++) for (var dr = -rad; dr <= rad; dr++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
        var c = c0.c + dc, r = c0.r + dr; if (inb(c, r) && cw(c, r)) return { c: c, r: r };
      }
      return null;
    }
    var s = snap(toCell(ax, ay)), g = snap(toCell(bx, by));
    if (!s || !g) return null;
    var idx = function (c, r) { return r * cols + c; };
    var goalI = idx(g.c, g.r), gscore = {}, came = {}, closed = {};
    gscore[idx(s.c, s.r)] = 0;
    function h(c, r) { var dc = Math.abs(c - g.c), dr = Math.abs(r - g.r); return (dc + dr) + (Math.SQRT2 - 2) * Math.min(dc, dr); }
    var heap = new _Heap(); heap.push({ i: idx(s.c, s.r), c: s.c, r: s.r, f: h(s.c, s.r) });
    var dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    var expansions = 0;
    while (heap.size()) {
      var cur = heap.pop();
      if (cur.i === goalI) {
        var out = [], ci = goalI; while (ci != null) { var cc = ci % cols, rr = (ci - cc) / cols; out.push({ c: cc, r: rr }); ci = came[ci]; }
        out.reverse(); return { cells: out, wx0: wx0, wy0: wy0, cell: cell };
      }
      if (closed[cur.i]) continue; closed[cur.i] = 1;
      if (++expansions > ASTAR_MAX_CELLS) return null;
      for (var d = 0; d < 8; d++) {
        var nc = cur.c + dirs[d][0], nr = cur.r + dirs[d][1];
        if (!inb(nc, nr) || !cw(nc, nr)) continue;
        // no diagonal corner-cutting: both orthogonal neighbours must also be walkable
        if (dirs[d][2] > 1 && (!cw(cur.c + dirs[d][0], cur.r) || !cw(cur.c, cur.r + dirs[d][1]))) continue;
        var ni = idx(nc, nr); if (closed[ni]) continue;
        var ng = gscore[cur.i] + dirs[d][2];
        if (gscore[ni] == null || ng < gscore[ni]) { gscore[ni] = ng; came[ni] = cur.i; heap.push({ i: ni, c: nc, r: nr, f: ng + h(nc, nr) }); }
      }
    }
    return null;
  }

  // Greedy line-of-sight string-pull: collapse a dense cell path to its minimal turn points, keeping
  // only vertices where the straight run to the next kept point would cross non-walkable space (same
  // _chordIllegalCount legality test the rest of this file uses). Turns ~120 grid cells into a handful.
  function _simplifyLOS(graph, storey, pts) {
    if (pts.length <= 2) return pts.slice();
    var out = [pts[0]], i = 0;
    while (i < pts.length - 1) {
      var j = pts.length - 1;
      for (; j > i + 1; j--) { if (_chordIllegalCount(graph, storey, pts[i].x, pts[i].y, pts[j].x, pts[j].y) === 0) break; }
      out.push(pts[j]); i = j;
    }
    return out;
  }

  // Interior walked points between two same-storey anchors (a,b excluded — caller re-adds them).
  // Returns: [] = a straight segment IS the honest route (chord already on-floor, or no floor data);
  //          [p,...] = A* found an on-floor route (these turn points);
  //          null = A* was attempted (chord illegal, data present) but found NO on-floor route — the
  //                 caller decides whether to keep a synthetic bypass anchor or degrade to straight.
  function _astarHop(graph, a, b) {
    var storey = a.storey;
    var hasData = (graph.rasters && graph.rasters[storey]) ||
      (graph.roomRectsByStorey && graph.roomRectsByStorey[storey] && graph.roomRectsByStorey[storey].length) ||
      (graph.corridorRectsByStorey && graph.corridorRectsByStorey[storey] && graph.corridorRectsByStorey[storey].length);
    if (!hasData) return [];
    if (_chordIllegalCount(graph, storey, a.cx, a.cy, b.cx, b.cy) === 0) return []; // fast path — most hops
    // Local pass first at fine res (fast, handles the common short corridor jog), then a BOUNDED wider
    // pass at a coarser cell (§WIDEN-BOUNDED): the widen window is capped to the chord bbox + a large
    // margin (not the whole storey — that made a cross-wing Hospital path stack several full-storey A*
    // passes, measured 205ms max) and searched at 0.5m cells (corridors are >=1m wide, so coarser is
    // safe; the end-to-end §ON-FLOOR-GUARANTEE verification below re-tests at fine res regardless, so
    // any coarseness error just degrades to null → honest straight, never a bad line). Keeps a single
    // interactive click well under budget while still rescuing the 20-30m spine-to-spine corridor routes.
    var m = ASTAR_WINDOW_MARGIN;
    var localWin = { x0: Math.min(a.cx, b.cx) - m, y0: Math.min(a.cy, b.cy) - m, x1: Math.max(a.cx, b.cx) + m, y1: Math.max(a.cy, b.cy) + m };
    var res = _astarGrid(graph, storey, a.cx, a.cy, b.cx, b.cy, localWin, ASTAR_CELL);
    if (!res) {
      var W = ASTAR_WIDEN_MARGIN;
      var wideWin = { x0: Math.min(a.cx, b.cx) - W, y0: Math.min(a.cy, b.cy) - W, x1: Math.max(a.cx, b.cx) + W, y1: Math.max(a.cy, b.cy) + W };
      res = _astarGrid(graph, storey, a.cx, a.cy, b.cx, b.cy, wideWin, ASTAR_WIDEN_CELL);
    }
    if (!res) return null; // A* genuinely found no on-floor route — caller degrades honestly
    var pts = res.cells.map(function (cl) { return { x: res.wx0 + (cl.c + 0.5) * res.cell, y: res.wy0 + (cl.r + 0.5) * res.cell }; });
    var simp = _simplifyLOS(graph, storey, pts);
    // trim a snapped endpoint that sits right on top of the anchor the caller re-adds (avoids a hairline stub)
    if (simp.length && Math.hypot(simp[0].x - a.cx, simp[0].y - a.cy) < ASTAR_CELL) simp.shift();
    if (simp.length && Math.hypot(simp[simp.length - 1].x - b.cx, simp[simp.length - 1].y - b.cy) < ASTAR_CELL) simp.pop();
    // §ON-FLOOR-GUARANTEE (Stage B): only return a route that is VERIFIABLY on real floor end to end —
    // including the two anchor connectors (a -> first turn point, last -> b) the LOS pass didn't test.
    // If the snapped route still leaves any illegal sample (e.g. a rect-fallback building whose A* path
    // hugs rect cells but the a->simp connector crosses an uncovered doorway seam), return null so the
    // caller degrades to the original straight/synthetic route instead of drawing a subtly-off-floor
    // line. This is what makes "the polyline stays on real floor" a guarantee, not a best-effort.
    var chain = [{ x: a.cx, y: a.cy }]; for (var s = 0; s < simp.length; s++) chain.push(simp[s]); chain.push({ x: b.cx, y: b.cy });
    var bad = 0; for (var q = 0; q + 1 < chain.length; q++) bad += _chordIllegalCount(graph, storey, chain[q].x, chain[q].y, chain[q + 1].x, chain[q + 1].y);
    if (bad > 0) return null;
    return simp;
  }

  // §POLYLINE: the additive floor-hugging geometry for result.polyline — world {x,y,z} points. Rooms/
  // doors/circ anchors from `path` are kept as-is; A* interior points are spliced between same-storey
  // pairs; a cross-storey (stair) pair keeps its straight vertical segment (no raster spans floors).
  // §WALK-Z — the DRAWN line reads walkZ (one height per storey, see the note where it is
  // assigned). Falls back to cz for any caller that builds a node without it.
  function _polyPt(n) { return { x: n.cx, y: n.cy, z: (isFinite(n.walkZ) ? n.walkZ : (n.cz || 0)) }; }
  function _walkZOf(n) { return isFinite(n.walkZ) ? n.walkZ : (n.cz || 0); }
  function _buildPolyline(graph, path) {
    if (!path || !path.length) return [];
    var anchors = [];
    for (var pi = 0; pi < path.length; pi++) { var nn = graph.nodesByGuid[path[pi]]; if (nn) anchors.push(nn); }
    if (!anchors.length) return [];
    var out = [];
    function pushPt(p) {
      var L = out.length ? out[out.length - 1] : null;
      if (!L || Math.hypot(L.x - p.x, L.y - p.y) > 1e-6 || Math.abs((L.z || 0) - (p.z || 0)) > 1e-6) out.push(p);
    }
    function pushInterior(hop, z) { for (var k = 0; k < hop.length; k++) pushPt({ x: hop[k].x, y: hop[k].y, z: z }); }
    pushPt(_polyPt(anchors[0]));
    var i = 0;
    while (i + 1 < anchors.length) {
      var a = anchors[i];
      // §CIRC-NOT-A-WALKPOINT (Stage B, the key §11 finding proven on real data): a `circ` node is a
      // per-storey circulation-hub CENTROID (stair-group average), NOT a walked floor point — measured
      // on HHS/Terminal it routinely sits on a DISCONNECTED raster island, so A* cannot reach it and
      // every room→…→circ→…→room chord degraded to the old straight (off-floor) line. It is a
      // TOPOLOGICAL connector; the real walk goes spine→spine along the corridor it bridges. So when the
      // next anchor is a circ, TRY A* straight from `a` to the anchor AFTER it (bypassing circ): if A*
      // routes it on real floor (verified: HHS spine→spine straight=61 illegal → A* polyline=0), take
      // that and drop circ from the DRAWN line (never from `path` — room list/markers keep it). If A*
      // can't (e.g. a rect-fallback building whose doorways aren't rect-covered — Clinic), KEEP circ and
      // fall through to the normal per-segment handling, so a raster-less building is never made WORSE
      // than before. Cross-storey never relies on circ (those surface as real `stairwp` via _publicHop).
      if (anchors[i + 1].kind === 'circ' && i + 2 < anchors.length && a.storey != null && a.storey === anchors[i + 2].storey) {
        var c = anchors[i + 2];
        var bypass = _astarHop(graph, a, c);
        if (bypass !== null) { pushInterior(bypass, _walkZOf(a)); pushPt(_polyPt(c)); i += 2; continue; }
      }
      var b = anchors[i + 1];
      if (a.storey != null && a.storey === b.storey) {
        var hop = _astarHop(graph, a, b);
        if (hop && hop.length) pushInterior(hop, _walkZOf(a));
      }
      pushPt(_polyPt(b));
      i += 1;
    }
    return out;
  }

  function _lineLength(pts) {
    var len = 0;
    for (var i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z);
    return len;
  }

  // Dijkstra shortest path over the FULL occupant graph. SAME SIGNATURE / SAME RESULT SHAPE as
  // before ({path, doors, distance}) — every existing consumer (viewer/navigate_find.js) needs
  // zero edits: `path` entries still resolve via `graph.nodesByGuid[g]` to a real {cx,cy,cz,name}
  // (rooms as before; circ hops now surface as a real door/stair waypoint instead, see _publicHop).
  function shortestPath(graph, fromGuid, toGuid) {
    if (fromGuid === toGuid) return { path: [fromGuid], doors: [], distance: 0, lengthM: 0 };
    var adj = _buildAdjacency(graph);
    var core = _dijkstraCore(graph, adj, fromGuid, toGuid);
    if (!core) return null;
    var path = [toGuid], doors = [], cur = toGuid;
    var departEdge = null; // §CIRC-DUAL-BRIDGE: the edge used to LEAVE `cur` toward toGuid, from the prior iteration
    while (cur !== fromGuid) {
      var p = core.prev[cur];
      if (!p) return null; // defensive — should not happen if dist[toGuid] finite
      // §HALLWAY-BACKBONE E5 (corridor-junction) hops carry no real elements_meta guid — this
      // file's own invariant is "doors[] = real doors only" (see G1 witness), so they contribute
      // to `path` (a real, wall-grounded position either way) but not to the exposed doors list.
      if (p.edge.doorGuid) doors.unshift({ guid: p.edge.doorGuid, name: p.edge.doorName });
      var publicCur = _publicHop(graph, cur, p.edge, p.arriveSide, departEdge);
      path[0] = publicCur; // replace the just-pushed guid with its public form
      // §HOP-DOOR-WAYPOINT — insert the hop's own real door waypoint between the two anchors when
      // the arrival node is a real point (spine) that never triggered _publicHop's substitution.
      var wpIns = _hopWaypoint(graph, p.from, publicCur, p.edge, p.arriveSide);
      if (wpIns) path.unshift(wpIns);
      path.unshift(p.from);
      departEdge = p.edge;
      cur = p.from;
    }
    path = _dedupeAnchors(graph, path);
    path = _legalizePath(graph, path);
    // §RASTER-ASTAR: additive floor-hugging geometry (see _buildPolyline). path/doors/distance are
    // unchanged — polyline is consumed by navigate_find.js for the drawn line.
    // §DRAWN-LENGTH: `distance` is the routing COST (utility penalty; an E2/E8 edge weighs the door-to-corridor leg only,
    // not the walk from the room to its door) — it ranks routes and is not a length. `lengthM` is the length of the line drawn.
    var polyline = _buildPolyline(graph, path);
    return { path: path, doors: doors, distance: core.dist[toGuid], lengthM: _lineLength(polyline), polyline: polyline };
  }

  // §ESCAPE-ROUTES-ALL (ESCAPE_ROUTE_REVEAL.md §12.1, 2026-09-20) — EVERY reachable exit from a
  // room, ranked, from ONE Dijkstra. escapeRoute() below already ran that Dijkstra and then threw
  // away all but the winner; the common-path rule needs the runner-up too, and paying a second
  // full search per room to get it would be absurd (MEASURED: 149 Hospital rooms x 8 exits via
  // repeated shortestPath = ~90 s; this is one search per room, the same cost escapeRoute already
  // pays).
  //
  // ⚠ THE DIVERGENCE NODE FALLS OUT FOR FREE, and that is the whole reason this shape is right.
  // A Dijkstra from `fromGuid` produces a shortest-path TREE. Two exits' paths in that tree share
  // a prefix by construction, and where they part IS their lowest common ancestor. So "the point
  // at which the occupant first gains a choice of two paths" (IBC 2021 §1006.2.1's own words) is a
  // tree walk, not a second search. `divergenceFrom()` below does it.
  //
  // Returns { routes: [{exitGuid, distance, path, doors}, ...] } ranked nearest-first, or null on
  // the same conditions escapeRoute() returns null. NOT a change to escapeRoute(): that function
  // is untouched below and every existing caller keeps its exact behaviour.
  function escapeRoutes(graph, fromGuid, opts) {
    opts = opts || {};
    var log = opts.log || function () {};
    var adj = _buildAdjacency(graph);
    if (!adj[fromGuid]) { log('§ESCAPE_ROUTES from=' + fromGuid + ' NO_GRAPH_NODE'); return null; }
    var dist = {}, prev = {}, visited = {};
    Object.keys(adj).forEach(function (g) { dist[g] = Infinity; });
    dist[fromGuid] = 0;
    var pq = [fromGuid];
    while (pq.length) {
      pq.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = pq.shift();
      if (visited[u]) continue;
      visited[u] = true;
      (adj[u] || []).forEach(function (edge) {
        var nd = dist[u] + edge.w;
        if (nd < dist[edge.to]) { dist[edge.to] = nd; prev[edge.to] = { from: u, edge: edge.e, arriveSide: edge.arriveSide }; pq.push(edge.to); }
      });
    }
    // Reconstruct one exit's path out of the shared tree — the SAME walk escapeRoute() does.
    function build(exitGuid) {
      var path = [exitGuid], doors = [], cur = exitGuid, departEdge = null;
      while (cur !== fromGuid) {
        var p = prev[cur];
        if (!p) return null;
        if (p.edge.doorGuid) doors.unshift({ guid: p.edge.doorGuid, name: p.edge.doorName });
        path[0] = _publicHop(graph, cur, p.edge, p.arriveSide, departEdge);
        path.unshift(p.from);
        departEdge = p.edge;
        cur = p.from;
      }
      return { exitGuid: exitGuid, distance: dist[exitGuid], path: path, doors: doors };
    }
    var routes = [];
    Object.keys(graph.nodesByGuid).forEach(function (g) {
      if (graph.nodesByGuid[g].kind !== 'exit') return;
      if (!(dist[g] < Infinity)) return;
      var r = build(g);
      if (r) routes.push(r);
    });
    if (!routes.length) { log('§ESCAPE_ROUTES from=' + fromGuid + ' NO_EXIT_REACHABLE'); return null; }
    routes.sort(function (a, b) { return a.distance - b.distance; });
    log('§ESCAPE_ROUTES from=' + fromGuid + ' exits=' + routes.length +
        ' nearest=' + routes[0].distance.toFixed(1) + (routes[1] ? ' next=' + routes[1].distance.toFixed(1) : ' (only one)'));
    return { routes: routes };
  }

  // §COMMON-PATH (ESCAPE_ROUTE_REVEAL.md §12.1) — the last node two routes SHARE, walking from the
  // room outward. Both `path` arrays start at fromGuid by construction (see build() above), so the
  // divergence is simply the last index at which they agree. Returns { node, index } or null when
  // one route is a prefix of the other (one exit lies ON the way to the other — a real state, and
  // NOT a divergence: the occupant still has no choice until the first exit is reached).
  function divergenceFrom(pathA, pathB) {
    if (!pathA || !pathB || !pathA.length || !pathB.length) return null;
    var i = 0;
    while (i < pathA.length && i < pathB.length && pathA[i] === pathB[i]) i++;
    if (i === 0) return null;                                   // not even the room in common — impossible here, guarded anyway
    if (i >= pathA.length || i >= pathB.length) return null;    // prefix case: no choice point exists between them
    return { node: pathA[i - 1], index: i - 1 };
  }

  // §ESCAPE-ROUTE (OCCUPANT_PATHFINDER.md SPEC — "falls out" of shortestPath, not a separate
  // feature): nearest N-EXIT node from a room, by the same Dijkstra used for Room-Path.
  function escapeRoute(graph, fromGuid, opts) {
    opts = opts || {};
    var log = opts.log || function () {};
    var adj = _buildAdjacency(graph);
    if (!adj[fromGuid]) { log('§ESCAPE_ROUTE from=' + fromGuid + ' NO_GRAPH_NODE'); return null; }
    // Dijkstra from fromGuid across the whole graph (no fixed target), then pick the closest EXIT.
    var dist = {}, prev = {}, visited = {};
    Object.keys(adj).forEach(function (g) { dist[g] = Infinity; });
    dist[fromGuid] = 0;
    var pq = [fromGuid];
    while (pq.length) {
      pq.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = pq.shift();
      if (visited[u]) continue;
      visited[u] = true;
      (adj[u] || []).forEach(function (edge) {
        var nd = dist[u] + edge.w;
        if (nd < dist[edge.to]) { dist[edge.to] = nd; prev[edge.to] = { from: u, edge: edge.e, arriveSide: edge.arriveSide }; pq.push(edge.to); }
      });
    }
    var bestExit = null, bestD = Infinity;
    Object.keys(graph.nodesByGuid).forEach(function (g) {
      if (graph.nodesByGuid[g].kind === 'exit' && dist[g] < bestD) { bestD = dist[g]; bestExit = g; }
    });
    if (!bestExit) { log('§ESCAPE_ROUTE from=' + fromGuid + ' NO_EXIT_REACHABLE'); return null; }
    var path = [bestExit], doors = [], cur = bestExit;
    var departEdge = null; // §CIRC-DUAL-BRIDGE: same tracking as shortestPath() — see _publicHop's own comment
    while (cur !== fromGuid) {
      var p = prev[cur];
      if (!p) { log('§ESCAPE_ROUTE from=' + fromGuid + ' RECONSTRUCT_FAIL'); return null; }
      // §HALLWAY-BACKBONE E5 (corridor-junction) hops carry no real elements_meta guid — this
      // file's own invariant is "doors[] = real doors only" (see G1 witness), so they contribute
      // to `path` (a real, wall-grounded position either way) but not to the exposed doors list.
      if (p.edge.doorGuid) doors.unshift({ guid: p.edge.doorGuid, name: p.edge.doorName });
      path[0] = _publicHop(graph, cur, p.edge, p.arriveSide, departEdge);
      path.unshift(p.from);
      departEdge = p.edge;
      cur = p.from;
    }
    var result = { path: path, doors: doors, distance: dist[bestExit], exitGuid: bestExit };
    log('§ESCAPE_ROUTE from=' + fromGuid + ' exit=' + bestExit + ' hops=' + doors.length + ' distance=' + dist[bestExit].toFixed(1));
    return result;
  }

  // §PROTECTED-STAIR-TERMINUS (EGRESS_HARDENING.md item 3, 2026-09-18) — OPT-IN alternative to
  // escapeRoute() above. Code intent (IBC Table 1017.2): travel distance is measured to the
  // NEAREST EXIT, and a protected exit-stair enclosure counts as "reached" the moment you enter
  // it — not the physical exterior door at grade the stair eventually leads to. escapeRoute()
  // above measures the LATTER (walks the full E3 chain down through every intervening floor to a
  // real EXIT:: node) because that is the only terminus this graph has ever had — egress_sanity.js's
  // own header (THRESHOLD CITATIONS block) already discloses this as a conservative over-estimate
  // for upper-storey rooms.
  //
  // WHAT THIS CANNOT CLAIM: this pipeline extracts no FireRating/enclosure property (checked
  // directly, grep across common/*.js and DAGCompiler/python/extractIFCtoDB.py — nothing), so
  // there is no way to confirm a given stairwell is actually a fire-rated PROTECTED enclosure vs.
  // an open feature stair. This function does NOT claim that. What it DOES measure, as a real
  // graph fact: whether the room's own storey's `CIRC::<storey>` node — the ONE per-storey node
  // every E3 stair edge actually connects (circNode() above; a `stairwp` node is metadata for
  // polyline rendering ONLY, §API-COMPAT-WAYPOINT above — never wired into `_buildAdjacency`'s own
  // traversable edges, confirmed directly: escapeRoute() called FROM a stairwp guid returns
  // NO_GRAPH_NODE on real Hospital data, so targeting stairwp was tried first and found to not
  // work against this graph's real structure) — is confirmed, by actual E3-chain connectivity, to
  // lead all the way down to a real measured EXIT:: node (§ROOM_GRAPH_EXITS's geometric
  // raster+footprint test). That is a disclosed PROXY for "protected exit stair" — "this floor's
  // circulation is confirmed to reach a real building exit via SOME stair" — coarser than the
  // stair's own literal door position (a floor-wide blob, not a point), and not a fire-rating
  // verification, but still strictly more accurate than escapeRoute()'s "walk the entire chain to
  // grade" for any floor where CIRC::<storey> sits closer to the room than the real ground exit
  // does. Same disclosure discipline as STAIR_SPEED_MPS/EXIT_SAMPLE_CLEARANCE_M above (uncited
  // constants, labelled as such).
  //
  // Zero cost to every existing caller: this is a NEW function, escapeRoute()/buildGraph()'s own
  // logic is untouched. graph._distToExitCache memoizes the one multi-source Dijkstra this needs
  // per graph instance (not per room); the per-room lookup below reuses the ALREADY-EXPORTED
  // shortestPath() rather than a second hand-rolled Dijkstra. See cost measurement in
  // witness_egress_hardening.js.
  function _distToNearestExit(graph) {
    if (graph._distToExitCache) return graph._distToExitCache;
    var adj = _buildAdjacency(graph);
    var dist = {}, visited = {};
    Object.keys(adj).forEach(function (g) { dist[g] = Infinity; });
    var pq = [];
    Object.keys(graph.nodesByGuid).forEach(function (g) {
      if (graph.nodesByGuid[g].kind === 'exit') { dist[g] = 0; pq.push(g); }
    });
    while (pq.length) {
      pq.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = pq.shift();
      if (visited[u]) continue;
      visited[u] = true;
      (adj[u] || []).forEach(function (edge) {
        var nd = dist[u] + edge.w;
        if (nd < dist[edge.to]) { dist[edge.to] = nd; pq.push(edge.to); }
      });
    }
    graph._distToExitCache = dist;
    return dist;
  }

  function escapeRouteViaProtectedStair(graph, fromGuid, opts) {
    opts = opts || {};
    var log = opts.log || function () {};
    var base = escapeRoute(graph, fromGuid, { log: function () {} }); // untouched, existing behaviour
    var fromNode = graph.nodesByGuid[fromGuid];
    if (!fromNode) return base;
    var circGuid = 'CIRC::' + fromNode.storey;
    if (!graph.nodesByGuid[circGuid]) return base; // this storey has no circulation node at all
    var distToExit = _distToNearestExit(graph);
    if (!(distToExit[circGuid] != null && distToExit[circGuid] < Infinity)) return base; // not confirmed exit-connected
    if (circGuid === fromGuid) return base; // already the circ node itself — nothing to shorten
    var sp = shortestPath(graph, fromGuid, circGuid);
    if (sp && sp.distance != null && (!base || sp.distance < base.distance)) {
      log('§ESCAPE_ROUTE_PROTECTED_STAIR from=' + fromGuid + ' circ=' + circGuid +
        ' distance=' + sp.distance.toFixed(1) + (base ? ' (vs exterior-door distance=' + base.distance.toFixed(1) + ')' : ' (no exterior-door route existed)'));
      return { distance: sp.distance, exitGuid: circGuid, viaProtectedStair: true, path: sp.path, doors: [] };
    }
    return base; // no shorter protected-stair route found — falls back unchanged, never worse than escapeRoute()
  }

  // FLY_TOUR_DLOD_SCALE.md §16 — precomputed room-to-room Potentially-Visible-Set (portal
  // culling), built ONCE per graph build, never per frame (§15 already proved per-frame CPU
  // raycasting is 4 orders of magnitude too slow; §7 already flagged GPU occlusion-query
  // driver-inconsistency/per-object overhead as a reason to prefer a precomputed approach).
  // Model: travelling through circulation space (E2/E5/E6/E7/E8/E9 — corridor/junction/lone-door
  // edges) is FREE — a hallway is one open volume by the walker's own corridor-room backprop
  // convention, not a chain of doors. Crossing a REAL room<->room door (E1) or a stair flight
  // (E3, the vertical equivalent of a door — deliberately NOT "the whole floor above is visible",
  // matching §5/§10's storey-occlusion atrium/stairwell carve-out) costs ONE "door crossing".
  // opts.maxDoorCrossings (default 1) caps how many such crossings stay inside the visible set —
  // §16.4's Stage-0 validation is what should confirm/adjust this default with real numbers, not
  // this comment. Door open/closed state is NOT modeled (no per-frame IFC operation state exists)
  // — a portal is always "open": a deliberate conservative bias (may show a few elements through
  // an actually-closed door — safe, costs a few extra draw calls — never hides something visible).
  // Returns { roomGuid: { roomGuid: true, ... }, ... } — every room maps to itself plus whatever
  // it can see; a plain object used as a Set (guid membership), not a Map, for JSON-friendliness.
  function buildRoomPVS(graph, opts) {
    opts = opts || {};
    var maxCross = (opts.maxDoorCrossings !== undefined) ? opts.maxDoorCrossings : 1;
    var adj = {};
    function addAdj(a, b, cost) {
      if (!a || !b || a === b) return;
      (adj[a] = adj[a] || []).push({ to: b, cost: cost });
      (adj[b] = adj[b] || []).push({ to: a, cost: cost });
    }
    (graph.edges || []).forEach(function (e) {
      if (e.kind === 'E4') return; // exit — leads outside, never a compiled room, not useful here
      var cost = (e.kind === 'E1' || e.kind === 'E3') ? 1 : 0;
      addAdj(e.a, e.b, cost);
    });
    var roomGuids = (graph.nodes || []).map(function (n) { return n.guid; });
    var pvs = {};
    roomGuids.forEach(function (startGuid) {
      // 0-1 BFS (deque): 0-cost edges push to the front, 1-cost edges push to the back — same
      // result as Dijkstra for a 2-value cost domain, O(V+E) per room, no priority queue needed.
      var dist = {}; dist[startGuid] = 0;
      var deque = [startGuid];
      while (deque.length) {
        var u = deque.shift();
        var uEdges = adj[u] || [];
        for (var i = 0; i < uEdges.length; i++) {
          var v = uEdges[i].to, nd = dist[u] + uEdges[i].cost;
          if (nd <= maxCross && (dist[v] === undefined || nd < dist[v])) {
            dist[v] = nd;
            if (uEdges[i].cost === 0) deque.unshift(v); else deque.push(v);
          }
        }
      }
      var visible = {};
      Object.keys(dist).forEach(function (g) {
        var n = graph.nodesByGuid[g];
        if (n && n.kind === 'room') visible[g] = true;
      });
      pvs[startGuid] = visible;
    });
    return pvs;
  }

  var API = {
    buildGraph: buildGraph, degree: degree, components: components, fullConnectivity: fullConnectivity,
    shortestPath: shortestPath, escapeRoute: escapeRoute,
    // §12.1 — every reachable exit ranked, from one Dijkstra, plus the tree walk that finds where
    // two routes part. escapeRoute() above is unchanged and still the single-answer entry point.
    escapeRoutes: escapeRoutes, divergenceFrom: divergenceFrom,
    escapeRouteViaProtectedStair: escapeRouteViaProtectedStair, isRoomDoor: isRoomDoor,
    stairBaseKey: stairBaseKey, DOOR_BUFFER_SLACK: DOOR_BUFFER_SLACK, getStairGroups: getStairGroups,
    // FLY_TOUR_CORRIDOR_GRAPH.md §S4 — read-only witness helper: count of walkability-illegal
    // sample points on a same-storey chord (the same test _legalizePath uses internally).
    chordIllegalCount: _chordIllegalCount,
    // OCCUPANT_PATHFINDER.md §BRIDGE-ROUTED-LEGAL — read-only witness helper, same precedent as
    // chordIllegalCount above: the ROUTED (A*, on-floor) counterpart of the straight-chord test.
    // [] = straight segment is already honest, [pts] = an on-floor route exists (its turn points),
    // null = no on-floor route. Exported so a harness can measure the gate without re-implementing it.
    astarHop: _astarHop,
    // FLY_TOUR_DLOD_SCALE.md §16 — room-to-room portal PVS for real occlusion culling.
    buildRoomPVS: buildRoomPVS
  };
  ROOT.RoomGraph = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
