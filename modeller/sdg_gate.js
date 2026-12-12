// sdg_gate.js — §GATE-1: the RED/ORANGE conformity gate on a committed edit (the spine's "planner's gate" / MRP
// exception message). After a move/ride, CHECK the result: RED = a hard constraint the edit BROKE, ORANGE = soft
// accept/ignore. DELTA-based: flags only what the EDIT changed (a pre-existing as-extracted overlap is NOT a
// violation — the building shipped that way). Pure geometry over MEASURED AABBs + RECOVERED edges; invents no rule.
// Reuses the cross_edges overlap convention. See RESUME_MODELLER_CONFORMITY_GATE.md §GATE-1. Dual-export (window+node).
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SdgGate = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var CLASH_TOL = 0.02;       // m — interpenetration deeper than this (and deeper than before) = a clash
  var CLEARANCE = 0.5;        // m — default soft clearance (measured residential standard ~0.5m; a PARAMETER)

  // AABB layout = [minx,maxx,miny,maxy,minz,maxz]. signed per-axis overlap: >0 interpenetrate, =0 touch, <0 gap.
  function overlaps(a, b) {
    var ov = [];
    for (var k = 0; k < 3; k++) ov.push(Math.min(a[2 * k + 1], b[2 * k + 1]) - Math.max(a[2 * k], b[2 * k]));
    return ov;
  }
  // >0 ⇒ volumetric interpenetration depth (min separating translation); 0 ⇒ not overlapping.
  function penetration(a, b) {
    var ov = overlaps(a, b);
    return (ov[0] > 0 && ov[1] > 0 && ov[2] > 0) ? Math.min(ov[0], ov[1], ov[2]) : 0;
  }
  // face-gap when separated on EXACTLY one axis (a clean face-to-face near-miss); null for corner/overlap.
  // §D89 the boxes come from float32 vertices: a gap is a difference of two float32 coordinates, so "tighter than before" must exceed 2 float32 steps of the largest
  // coordinate involved (measured: the converted shed sits ~640 m from the origin, one step there = 2^(9-23) = 6.1e-5 m; the old 1e-9 flagged unchanged gaps as tighter)
  function f32eps(a, b) { var mx = 0; [a, b].forEach(function (q) { (q || []).forEach(function (v) { mx = Math.max(mx, Math.abs(v)); }); }); return mx > 0 ? Math.max(1e-9, 2 * Math.pow(2, Math.floor(Math.log2(mx)) - 23)) : 1e-9; }
  function faceGap(a, b) {
    var ov = overlaps(a, b), sep = [];
    for (var k = 0; k < 3; k++) if (ov[k] < 0) sep.push(k);
    return sep.length === 1 ? -ov[sep[0]] : null;
  }
  function centre(a) { return [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2]; }
  function withinXY(box, pt, tol) {       // is pt inside box's XY footprint (the wall opening sits in plan)
    tol = tol || 0;
    return pt[0] >= box[0] - tol && pt[0] <= box[1] + tol && pt[1] >= box[2] - tol && pt[1] <= box[3] + tol;
  }

  // §GATE-SCALE: uniform XY grid over the AFTER boxes. near(box) → indices (into keys) of every box whose AABB intersects
  // `box` grown by `pad` on all three axes, ascending. Boxes spanning > BIG_CELLS cells (slabs, roofs) go to a list that
  // every query scans, so no cell holds thousands of copies. Exact: a superset filter followed by the true AABB test.
  var GRID_CELL = 4, BIG_CELLS = 256;
  // §COMMIT-TAIL (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §8 — Witness: W-COMMIT-TAIL): `linear` = few queries (an edit moves a handful of
  // elements) → no grid: near() tests every box once per query, in key order. Building the grid costs ~N cell inserts with string keys
  // (Terminal: 35,552 boxes, ~50–90 ms per edit) to save N cheap compares per query. The SAME hit() test, the same ascending order → the
  // same indices as the grid returns.
  function spatialIndex(boxes, keys, pad, linear) {
    if (linear) return { near: function (box) {
      var g = [box[0] - pad, box[1] + pad, box[2] - pad, box[3] + pad, box[4] - pad, box[5] + pad], out = [];
      for (var j = 0; j < keys.length; j++) { var b = boxes[keys[j]]; if (b[0] <= g[1] && b[1] >= g[0] && b[2] <= g[3] && b[3] >= g[2] && b[4] <= g[5] && b[5] >= g[4]) out.push(j); }
      return out;
    } };
    var cells = new Map(), big = [], stamp = new Int32Array(keys.length), q = 0;
    for (var j = 0; j < keys.length; j++) {
      var b = boxes[keys[j]];
      var i0 = Math.floor(b[0] / GRID_CELL), i1 = Math.floor(b[1] / GRID_CELL), j0 = Math.floor(b[2] / GRID_CELL), j1 = Math.floor(b[3] / GRID_CELL);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > BIG_CELLS) { big.push(j); continue; }
      for (var a = i0; a <= i1; a++) for (var c = j0; c <= j1; c++) {
        var ck = a + ',' + c, arr = cells.get(ck); if (!arr) cells.set(ck, arr = []); arr.push(j);
      }
    }
    function hit(b, g) {
      return b[0] <= g[1] && b[1] >= g[0] && b[2] <= g[3] && b[3] >= g[2] && b[4] <= g[5] && b[5] >= g[4];
    }
    return {
      near: function (box) {
        var g = [box[0] - pad, box[1] + pad, box[2] - pad, box[3] + pad, box[4] - pad, box[5] + pad], out = [];
        q++;
        var i0 = Math.floor(g[0] / GRID_CELL), i1 = Math.floor(g[1] / GRID_CELL), j0 = Math.floor(g[2] / GRID_CELL), j1 = Math.floor(g[3] / GRID_CELL);
        for (var a = i0; a <= i1; a++) for (var c = j0; c <= j1; c++) {
          var arr = cells.get(a + ',' + c); if (!arr) continue;
          for (var t = 0; t < arr.length; t++) { var j = arr[t]; if (stamp[j] !== q) { stamp[j] = q; if (hit(boxes[keys[j]], g)) out.push(j); } }
        }
        for (var u = 0; u < big.length; u++) { var jb = big[u]; if (stamp[jb] !== q) { stamp[jb] = q; if (hit(boxes[keys[jb]], g)) out.push(jb); } }
        return out.sort(function (x, y) { return x - y; });
      }
    };
  }

  // evaluate(before, after, moved, rel, opts) → {red:[{kind,a,b,depth?}], orange:[{kind,a,b,gap}]}. PURE. red kinds: clash, abuts-clash, door-out, door-crush.
  //   before/after = {fid: aabb}      moved = [fid,…] (host + cascade riders)
  //   rel = { related(a,b)->bool  (hosted-by/abuts/anchored = EXPECTED contact, never a clash),
  //           hostOf: {fillingFid: hostFid}, abuts: [{a,b}] (real face-touch fid pairs) }
  //   opts = {clashTol, clearance}
  function evaluate(before, after, moved, rel, opts) {
    opts = opts || {}; rel = rel || {};
    var clashTol = opts.clashTol != null ? opts.clashTol : CLASH_TOL;
    var clearance = opts.clearance != null ? opts.clearance : CLEARANCE;
    var related = rel.related || function () { return false; };
    var hostOf = rel.hostOf || {};
    var movedSet = {}; moved.forEach(function (m) { movedSet[m] = 1; });
    var allFids = Object.keys(after);
    var red = [], orange = [], seen = {};
    var pairKey = function (a, b) { return Math.min(a, b) + '|' + Math.max(a, b); };
    var abutsKeys = {}; (rel.abuts || []).forEach(function (p) { abutsKeys[pairKey(p.a, p.b)] = 1; });
    var abutsOnly = function (a, b) { return !!abutsKeys[pairKey(a, b)] && hostOf[a] !== b && hostOf[b] !== a; };
    // §D89 (DXF2BIM_FOUNDATION_LANE.md, W-DXF-ADD-BAY): a COPY inherits its source's relations. opts.copies = {fid: {src, shift:[dx,dy,dz]}}. A copy has no before-state, so
    // without this every contact its source already had (a beam bearing on its column) read as NEW. Its "before" pair is the source with the same neighbour, or with the
    // neighbour's counterpart one shift back (the element whose before-box = the neighbour's box − shift, to 1 mm). No counterpart = no before = judged as new. Absent = as before.
    var copies = opts.copies || null, bIndex = null;
    var bkey = function (b) { return b.map(function (v) { return Math.round(v * 1000); }).join(','); };
    if (copies) { bIndex = {}; Object.keys(before).forEach(function (f) { bIndex[bkey(before[f])] = f; }); }
    function originPairs(m, o) {
      var cm = copies && copies[m], co = copies && copies[o], c = cm || co; if (!c) return null;
      var s = c.shift, back = function (b) { return b ? [b[0] - s[0], b[1] - s[0], b[2] - s[1], b[3] - s[1], b[4] - s[2], b[5] - s[2]] : null; };
      var side = function (f, cf) { if (cf) return [before[cf.src]]; var bb = back(after[f]), cp = bb ? bIndex[bkey(bb)] : null; return [before[f], cp != null ? before[cp] : null]; };
      var out = []; side(m, cm).forEach(function (x) { if (x) side(o, co).forEach(function (y) { if (y) out.push([x, y]); }); }); return out;
    }

    // (1) CLASH + (3) CLEARANCE — each moved element vs every other (deduped by unordered pair)
    function pairCheck(m, o) {
      var isRelated = related(+m, +o);
      if (isRelated && !abutsOnly(+m, +o)) return;            // expected contact: a filling sits inside its host by construction
      var penA = penetration(after[m], after[o]);
      var op = originPairs(m, o);
      var penB = op ? op.reduce(function (mx, pr) { return Math.max(mx, penetration(pr[0], pr[1])); }, 0) : ((before[m] && before[o]) ? penetration(before[m], before[o]) : 0);
      if (isRelated) {                                        // §ABUTS-DEEPEN (MODELLER_MASTER §EDIT-REPORT): touching is expected, being driven in is not
        if (penA > clashTol && penA > penB + clashTol) red.push({ kind: 'abuts-clash', a: +m, b: +o, depth: +penA.toFixed(4) });
        return;
      }
      if (penA > clashTol && penA > penB + clashTol) {         // NEW or WORSENED interpenetration
        red.push({ kind: 'clash', a: +m, b: +o, depth: +penA.toFixed(4) }); return;
      }
      var gapA = faceGap(after[m], after[o]);
      var gapB = op ? op.reduce(function (mn, pr) { var g = faceGap(pr[0], pr[1]); return g == null ? mn : (mn == null ? g : Math.min(mn, g)); }, null) : ((before[m] && before[o]) ? faceGap(before[m], before[o]) : null);
      if (gapA != null && gapA >= 0 && gapA < clearance && (gapB == null || gapA < gapB - f32eps(after[m], after[o]))) {
        orange.push({ kind: 'clearance', a: +m, b: +o, gap: +gapA.toFixed(4) });
      }
    }
    if (opts.bruteForce) {                                    // the pre-§GATE-SCALE loop — kept for the parity witness only
      moved.forEach(function (m) {
        if (!after[m]) return;
        allFids.forEach(function (o) {
          if (+o === +m) return;
          var key = Math.min(+m, +o) + '|' + Math.max(+m, +o);
          if (seen[key]) return; seen[key] = 1;
          pairCheck(m, o);
        });
      });
    } else {
      // §GATE-SCALE (SPEC_GATE_SCALE.md): a RED needs the AFTER boxes to interpenetrate and an ORANGE clearance needs them
      // within `clearance` on the one separated axis — so only boxes intersecting after[m] grown by `pad` can report.
      // A uniform XY grid over `after` finds them; candidates run in allFids order, so red[]/orange[] keep the old order.
      // Pair dedup replaces the old `seen` map (moved × all string keys: RangeError past ~300 moved on Terminal):
      // a moved–moved pair is checked only from the one that comes first in `moved`.
      var pad = Math.max(clearance, clashTol), idx = spatialIndex(after, allFids, pad, moved.length <= 16);
      var firstPos = {}; moved.forEach(function (m, i) { if (firstPos[m] == null) firstPos[m] = i; });
      moved.forEach(function (m, i) {
        if (!after[m] || firstPos[m] !== i) return;
        idx.near(after[m]).forEach(function (j) {
          var o = allFids[j];
          if (+o === +m) return;
          if (movedSet[o] && after[o] && firstPos[o] < i) return;   // already checked from o's side
          pairCheck(m, o);
        });
      });
    }

    // (2) DOOR OUT OF HOST — a moved filling whose centre left its host footprint (catches sliding a door off its wall)
    Object.keys(hostOf).forEach(function (fStr) {
      var f = +fStr, h = hostOf[f];
      if (!movedSet[f] && !movedSet[h]) return;
      if (!after[f] || !after[h] || !before[f] || !before[h]) return;
      if (withinXY(before[h], centre(before[f]), 0.05) && !withinXY(after[h], centre(after[f]), 0.05)) {
        red.push({ kind: 'door-out', a: f, b: h });
      }
    });

    // (3) DOOR CRUSH — a hosted filling's own footprint no longer fits the host's on the axis the edit actually
    // changed (host stretched narrower than the filling's real measured width), even though the filling's CENTRE
    // may still sit inside the host (door-out above only tests the centre point). Restricted to the axis whose
    // HOST extent changed — NOT all 3: a real filling's AABB commonly overhangs the host's OTHER axes (frame/
    // casing beyond wall thickness) even pre-edit (recon: DOOR_WIDTH_CRUSH_GATE.md), so a naive 3-axis containment
    // check would never fire for any real door, ever. Delta-honest like (1)/(2): a pair that never fit on the
    // stretch axis to begin with can't trigger it.
    Object.keys(hostOf).forEach(function (fStr) {
      var f = +fStr, h = hostOf[f];
      if (!movedSet[f] && !movedSet[h]) return;
      if (!after[f] || !after[h] || !before[f] || !before[h]) return;
      for (var k = 0; k < 3; k++) {
        var w0 = before[h][2 * k + 1] - before[h][2 * k], w1 = after[h][2 * k + 1] - after[h][2 * k];
        if (Math.abs(w1 - w0) < 1e-6) continue;                          // host didn't change extent on this axis
        var fitBefore = before[f][2 * k] >= before[h][2 * k] - 0.05 && before[f][2 * k + 1] <= before[h][2 * k + 1] + 0.05;
        var fitAfter  = after[f][2 * k]  >= after[h][2 * k]  - 0.05 && after[f][2 * k + 1]  <= after[h][2 * k + 1]  + 0.05;
        if (fitBefore && !fitAfter) { red.push({ kind: 'door-crush', a: f, b: h, axis: 'xyz'[k] }); break; }
      }
    });

    // (4) ABUTS REALIGN — a neighbour PULLED AWAY from a real face-touch partner during THIS edit (one side
    // moved, the other didn't) → propose an ORANGE Δ that would restore the touch (SPATIAL_DEPENDENCY_GRAPH.md's
    // `abuts` backward signal: "neighbor pulled away → gap → ORANGE realign"). REPORTS ONLY — proposedDelta is a
    // suggestion; applying it is a future accept-gated op (SDG_BACKPROP_ABUTS_REALIGN.md), not this function's
    // concern (mirrors clash/door-out/door-crush: never mutates, only flags). One-hop, delta-honest: a pair
    // already separated beyond tol in `before` can't trigger it (the edit didn't cause it).
    // "Touching" mirrors cross_edges.js's OWN faceTouch contract (min-|overlap| axis, SIGN-AGNOSTIC — a flush or
    // slightly-interpenetrating pair counts as contact, not just a gapped one): this is the edge's own definition,
    // not sdg_gate's stricter `faceGap` (built for clearance, gap-only) — reusing faceGap here would silently
    // never fire on a real flush (ov≈0, non-negative) abuts pair, the common case (recon: DOOR_WIDTH_CRUSH_GATE.md
    // pattern — verify against real data before shipping a check that could be permanently dead).
    var ABUTS_TOL = 0.03;   // m — SAME touch tolerance cross_edges.js uses to derive the edge (non-invent reuse)
    function touchAxis(a, b, tol) {
      var ov = overlaps(a, b), k = 0;
      for (var i = 1; i < 3; i++) if (Math.abs(ov[i]) < Math.abs(ov[k])) k = i;
      return Math.abs(ov[k]) <= tol ? k : -1;
    }
    // §COMMIT-TAIL (SPEC_INCREMENTAL_FOLD.md §8): rel.abutsIdx (optional, fid → indices into rel.abuts) lets an edit visit only the pairs of
    // the elements it moved — the same pairs (a pair with neither side moved returns at the first test below), in the same array order.
    var abutsList = rel.abuts || [], abutsVisit = abutsList;
    if (rel.abutsIdx && moved.length <= 64) {
      var pick = {}, ids = [];
      moved.forEach(function (m) { (rel.abutsIdx.get(+m) || []).forEach(function (k) { if (!pick[k]) { pick[k] = 1; ids.push(k); } }); });
      abutsVisit = ids.sort(function (x, y) { return x - y; }).map(function (k) { return abutsList[k]; });
    }
    abutsVisit.forEach(function (pr) {
      var a = pr.a, b = pr.b;
      var movedA = !!movedSet[a], movedB = !!movedSet[b];
      if (movedA === movedB) return;                                  // both or neither moved — nothing pulled away (§COMMIT-TAIL: tested first, the cheap exit for every unmoved pair)
      if (!after[a] || !after[b] || !before[a] || !before[b]) return;
      var nb = movedA ? b : a, mv = movedA ? a : b;                    // nb = neighbour (unmoved), mv = the moved side
      var k = touchAxis(before[a], before[b], ABUTS_TOL);
      if (k < 0) return;                                               // wasn't genuinely touching before this edit
      var ovAfterK = overlaps(after[a], after[b])[k];
      var gapAfter = ovAfterK < 0 ? -ovAfterK : 0;
      if (gapAfter <= ABUTS_TOL) return;                               // still touching (within tol) — no realign needed
      var dir = centre(after[mv])[k] - centre(after[nb])[k] >= 0 ? 1 : -1;
      var delta = [0, 0, 0]; delta[k] = dir * gapAfter;
      orange.push({ kind: 'abuts-realign', a: nb, b: mv, gap: +gapAfter.toFixed(4), axis: 'xyz'[k], proposedDelta: delta });
    });

    return { red: red, orange: orange };
  }

  // (5) UBBL ROOM SIZE — DEMO INDICATOR (STATIC, not part of evaluate()'s delta contract).
  // Implementing UBBL_RULES_GATE.md §2 (bim-compiler prompts) — Witness: W-UBBL-ROOM-DEMO.
  // Unlike cases (1)-(4), which are delta-honest edit checks (a pre-existing as-extracted condition is
  // NEVER flagged), this case is a static per-room inspection of as-extracted `spatial_structure`
  // IfcSpace rows — the pre-existing state is exactly what it reports on. Folding it into evaluate()
  // would violate that file-level doctrine, so it is a separate pure entry point emitting the 5th kind.
  // NON-INVENT: the ONLY two thresholds wired are the two independently-verified numbers from
  // UBBL_RULES_GATE.md §1b (By-Law 42): "all other rooms" floor area >= 6.5 m² and headroom >= 2.5 m.
  // The 11 m² / 9.3 m² first/second-habitable-room tiers and any per-room-TYPE threshold are
  // deliberately NOT built — they need a room-order/type classifier that does not exist (§1c BLOCKED);
  // inventing a type mapping to unlock them would violate PRIME RULE. Demo/mockup scope only
  // (user decision 2026-07-05): every output carries UBBL_DEMO_LABEL verbatim — it is an indicator,
  // NOT a compliance verdict, and the label is the guardrail against it silently becoming one.
  // §UBBL-TIERS (UBBL_RULES_GATE.md §SOURCED + §MISCITE, 2026-09-26): the gazetted text splits room minimums by room TYPE, and
  // the extracted IfcSpace rows carry no type (§1c). So two tiers, each citing its clause:
  //   ANY-ROOM floor — true whatever the room is (smallest minimum of any type): a breach is a real violation (`flagged`).
  //     area ≥ 0.9375 m² (By-law 43(b): WC 1.25 × 0.75 m) · width ≥ 0.75 m (43) · height ≥ 2.0 m (44 proviso: "not part of any
  //     room shall be less than 2 metres").
  //   HABITABLE tier — living rooms/bedrooms only: area ≥ 6.5 m² (42(1), the smallest habitable figure) · width ≥ 2 m (42(2)) ·
  //     height ≥ 2.5 m (44(1)(a)). Without a type label this is reported as `check` ("would fail if habitable"), never a verdict.
  // (Before: 6.5 m² and 2.5 m were applied to EVERY room and 2.5 m was cited as By-law 42 — it is 44(1)(a).)
  var UBBL_ANY = { area: 0.9375, width: 0.75, height: 2.0, cite: { area: '43(b)', width: '43', height: '44 proviso' } };
  var UBBL_HAB = { area: 6.5, width: 2.0, height: 2.5, cite: { area: '42(1)', width: '42(2)', height: '44(1)(a)' } };
  var UBBL_MIN_AREA = UBBL_HAB.area, UBBL_MIN_HEADROOM = UBBL_HAB.height;   // kept exports (habitable tier values)
  var UBBL_DEMO_LABEL = "UBBL-style demo indicator — not a compliance verdict";
  var UBBL_CHECK_LABEL = "would fail IF this is a living room/bedroom — room type not in the model";

  // ubblRoomSizeDemo(spaces, opts) → {kind:'ubbl-room-size', checked, flagged:[…], check:[…], unmeasured:[…], label}. PURE.
  //   spaces = [{guid, name, size_x, size_y, size_z}, …]  (spatial_structure IfcSpace rows)
  //   opts   = {any:{area,width,height}, habitable:{…}} — explicit params; defaults are the gazetted numbers above.
  // `flagged` = breaches of the any-room floor (real). `check` = habitable-tier misses that pass the floor. NULL dims →
  // `unmeasured`, never guessed.
  function ubblRoomSizeDemo(spaces, opts) {
    opts = opts || {};
    var A = Object.assign({}, UBBL_ANY, opts.any || {}), H = Object.assign({}, UBBL_HAB, opts.habitable || {});
    var flagged = [], check = [], unmeasured = [], checked = 0;
    function misses(s, T) {
      var area = s.size_x * s.size_y, width = Math.min(s.size_x, s.size_y), out = [];
      if (area < T.area) out.push('area ' + area.toFixed(3) + ' m² < ' + T.area + ' (By-law ' + T.cite.area + ')');
      if (width < T.width) out.push('width ' + width.toFixed(3) + ' m < ' + T.width + ' (By-law ' + T.cite.width + ')');
      if (s.size_z < T.height) out.push('height ' + (+s.size_z).toFixed(3) + ' m < ' + T.height + ' (By-law ' + T.cite.height + ')');
      return out;
    }
    (spaces || []).forEach(function (s) {
      if (s == null || s.size_x == null || s.size_y == null || s.size_z == null) {
        unmeasured.push({ kind: 'ubbl-room-size', guid: s && s.guid, name: s && s.name, label: UBBL_DEMO_LABEL });
        return;
      }
      checked++;
      var row = { kind: 'ubbl-room-size', guid: s.guid, name: s.name, size_x: +s.size_x.toFixed(3), size_y: +s.size_y.toFixed(3),
        size_z: +s.size_z.toFixed(3), area: +(s.size_x * s.size_y).toFixed(3) };
      var hard = misses(s, A);
      if (hard.length) { flagged.push(Object.assign(row, { tier: 'any-room', why: hard, label: UBBL_DEMO_LABEL })); return; }
      var soft = misses(s, H);
      if (soft.length) check.push(Object.assign(row, { tier: 'habitable', why: soft, label: UBBL_CHECK_LABEL }));
    });
    return { kind: 'ubbl-room-size', checked: checked, flagged: flagged, check: check, unmeasured: unmeasured, label: UBBL_DEMO_LABEL };
  }

  // pairsOver(boxes, moved, rel, opts) → {count, pairs:[{a,b,depth}], moved, against}. PURE. §EDIT-REPORT: evaluate is delta-only and never counts
  // what was already there, so a before/after table needs this. Same penetration, tolerance, `related` and index as evaluate. Run on the before and
  // after boxes with the same moved list and rel. `moved` counts only moved fids that have a box, `against` every box.
  function pairsOver(boxes, moved, rel, opts) {
    opts = opts || {}; rel = rel || {};
    var tol = opts.clashTol != null ? opts.clashTol : CLASH_TOL, related = rel.related || function () { return false; };
    var keys = Object.keys(boxes), idx = spatialIndex(boxes, keys, tol), seen = new Set(), pairs = [], n = 0, done = new Set();
    moved.forEach(function (m) {
      if (done.has(+m)) return; done.add(+m);
      if (!boxes[m]) return; n++;
      idx.near(boxes[m]).forEach(function (j) {
        var o = +keys[j]; if (o === +m) return;
        var a = Math.min(+m, o), b = Math.max(+m, o), k = a + '|' + b;
        if (seen.has(k)) return; seen.add(k);
        if (related(+m, o)) return;
        var p = penetration(boxes[m], boxes[o]);
        if (p > tol) pairs.push({ a: a, b: b, depth: +p.toFixed(4) });
      });
    });
    pairs.sort(function (x, y) { return x.a - y.a || x.b - y.b; });
    return { count: pairs.length, pairs: pairs, moved: n, against: keys.length };
  }

  return { evaluate: evaluate, pairsOver: pairsOver, ubblRoomSizeDemo: ubblRoomSizeDemo, penetration: penetration, faceGap: faceGap, overlaps: overlaps, CLASH_TOL: CLASH_TOL, CLEARANCE: CLEARANCE, UBBL_MIN_AREA: UBBL_MIN_AREA, UBBL_MIN_HEADROOM: UBBL_MIN_HEADROOM, UBBL_DEMO_LABEL: UBBL_DEMO_LABEL, UBBL_CHECK_LABEL: UBBL_CHECK_LABEL, UBBL_ANY: UBBL_ANY, UBBL_HAB: UBBL_HAB };
});
