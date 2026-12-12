#!/usr/bin/env node
/**
 * PROVES: modeller/sdg_gate.js
 * W-SDG-GATE — §GATE-1 value witness (PURE NODE, REAL SampleHouse). The RED/ORANGE conformity gate: after a
 * move/ride, flag the hard violations the edit BROKE (RED) and soft accept/ignore (ORANGE), delta-honestly (a
 * pre-existing as-extracted overlap is NOT flagged). Pure geometry over MEASURED seeded AABBs + RECOVERED edges.
 *
 *   A1 clean      — lift a wall into open space ⇒ red=0 orange=0
 *   A2 RED clash  — drive wall A onto wall B ⇒ red has clash{A,B,depth>tol}
 *   A3 delta-honest — a pre-existing B–C overlap, move a DIFFERENT wall ⇒ no clash mentions {B,C}
 *   A4 door-out   — slide a DOOR off its wall ⇒ red door-out{door,host}; move the HOST (door rides) ⇒ none
 *   A5 ORANGE     — bring a wall within < CLEARANCE of a neighbour (gap shrinks) ⇒ orange clearance{…}; far ⇒ none
 *   A6 non-invent — gate reads only the passed AABBs + edges; CLEARANCE is an explicit param
 *   A7 door-crush — host shrunk on its run axis below the door's OWN real width ⇒ red door-crush{door,host},
 *                   even though the door's centre never left the host (door-out, A4, can't see this); a shrink
 *                   that still leaves room ⇒ no door-crush (DOOR_WIDTH_CRUSH_GATE.md — closes the named gap in
 *                   §STRETCH-RIDE: "still centred" is not "still fits")
 *   A8 abuts-realign — a face-touch neighbour PULLED AWAY during the edit ⇒ orange abuts-realign{nb,mv} with a
 *                   proposedDelta that re-verifies (gradient-checking) to close the gap back to ≈0; a move that
 *                   stays within tol ⇒ none (A8b); a pair ALREADY separated before the edit ⇒ none, delta-honest
 *                   (A8c). Real wall + a CONSTRUCTED flush neighbour (A5's own precedent) — recon found NEITHER
 *                   of SampleHouse's 2 real seeded abuts pairs is within tol on the seeded/foldInsert boxes this
 *                   gate operates on (a frame/consistency gap vs cross_edges.js's raw-extraction-table numbers,
 *                   flagged separately, out of scope here) (SDG_BACKPROP_ABUTS_REALIGN.md — first W-SDG-BACKPROP
 *                   slice)
 */
'use strict';
var fs = require('fs'), path = require('path');
global.window = global.window || {};
global.fetch = undefined;
global.location = { href: 'http://localhost/' };
if (typeof global.crypto === 'undefined') global.crypto = require('crypto').webcrypto;

var ROOT = path.join(__dirname, '..');
var ArcEditable = require(path.join(ROOT, 'arc_editable.js'));
var SdgGate = require(path.join(ROOT, 'sdg_gate.js'));
var CrossEdges = require(path.join(ROOT, 'cross_edges.js'));
require(path.join(ROOT, 'kernel_ops.js'));
require(path.join(ROOT, 'bonsai_library.js'));
var KernelOps = global.window.KernelOps, Library = global.window.Bonsai.library;
var initSqlJs = require(path.join(ROOT, 'lib', 'sql-wasm.js'));
var wasmBinary = fs.readFileSync(path.join(ROOT, 'lib', 'sql-wasm.wasm'));
var DBPATH = path.join(ROOT, 'SampleHouse_extracted.db');

var pass = 0, fail = 0;
function chk(n, c, e) { if (c) { pass++; console.log('  ✅ ' + n + (e ? '  ' + e : '')); } else { fail++; console.log('  ❌ ' + n + (e ? '  ' + e : '')); } }
function aabb(p) { var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (var i = 0; i < p.length; i += 3) for (var k = 0; k < 3; k++) { if (p[i + k] < mn[k]) mn[k] = p[i + k]; if (p[i + k] > mx[k]) mx[k] = p[i + k]; } return [mn[0], mx[0], mn[1], mx[1], mn[2], mx[2]]; }
function tr(b, d) { return [b[0] + d[0], b[1] + d[0], b[2] + d[1], b[3] + d[1], b[4] + d[2], b[5] + d[2]]; }
function ctr(b) { return [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2]; }
function hasKind(arr, kind, x, y) { return arr.some(function (r) { return r.kind === kind && ((r.a === x && r.b === y) || (r.a === y && r.b === x)); }); }

initSqlJs({ wasmBinary: wasmBinary }).then(async function (SQL) {
  console.log('═══ W-SDG-GATE — §GATE-1 RED/ORANGE conformity (node, REAL SampleHouse) ═══');
  var bdb = new SQL.Database(fs.readFileSync(DBPATH));
  var oplog = new SQL.Database();
  var seed = await ArcEditable.seedArc(bdb, { registerGeometry: function (a) { global.window.Bonsai.library.registerRealGeometry(a); } /* §FOLD-NO-BOX 2026-09-27: register what production registers — the fold now refuses (never boxes) an unregistered realGeomHash */, commitGroup: function (ops, gid) { return KernelOps.commitGroup(oplog, ops, { gid: gid, baseTs: 1700000000000 }); }, building: 'SampleHouse' });
  var fbg = seed.bridge.fidByGuid, gbf = seed.bridge.guidByFid;
  var opByFid = {}; seed.ops.forEach(function (o) { opByFid[fbg[o.outputGuid]] = o; });
  var xedges = CrossEdges.deriveAll(bdb);
  var fills = xedges.fills;

  // base (seeded) boxes for every fid
  var base = {}; Object.keys(opByFid).forEach(function (fid) { base[fid] = aabb(Library.foldInsert({ id: +fid, op_type: 'GEOM_INSERT', parameters: opByFid[fid].params }).positions); });

  // real abuts pairs among SEEDED (editable) fids only — resolved through the SAME §ARC-1 bridge production uses
  var abutsPairs = xedges.abuts.map(function (e) { return { a: fbg[e.a], b: fbg[e.b] }; }).filter(function (p) { return p.a != null && p.b != null; });

  // rel: hosted-by pairs are EXPECTED contact (never a clash); hostOf for door-out; abuts feeds abuts-realign
  var fillsPairs = {}, hostOf = {};
  fills.forEach(function (e) { var hf = fbg[e.host_guid], ff = fbg[e.filling_guid]; if (hf != null && ff != null) { fillsPairs[Math.min(hf, ff) + '|' + Math.max(hf, ff)] = 1; hostOf[ff] = hf; } });
  var rel = { related: function (a, b) { return !!fillsPairs[Math.min(a, b) + '|' + Math.max(a, b)]; }, hostOf: hostOf, abuts: abutsPairs };

  // the seeded walls
  var walls = Object.keys(opByFid).filter(function (fid) { var c = opByFid[fid].params.ifc_class; return c === 'IfcWall' || c === 'IfcWallStandardCase'; }).map(Number);
  var A = walls[0], B = walls[1], C = walls[2];

  // A1 — clean: lift wall A +10m into open space. §FOLD-NO-BOX (2026-09-27): the fold now uses the REAL meshes (box fallback refused);
  // on real geometry every SampleHouse wall genuinely abuts a neighbour (measured: 5/5), so lifting one correctly leaves its real
  // neighbours behind (ORANGE abuts-realign — A8's own semantics). "Clean" therefore means: no RED, no clearance ORANGE, and any
  // ORANGE is abuts-realign against a REAL abutting neighbour of A (from the recovered abuts edges) — nothing invented.
  var A1w = A;
  var nbrOfA = {}; abutsPairs.forEach(function (p) { if (p.a === A) nbrOfA[p.b] = 1; if (p.b === A) nbrOfA[p.a] = 1; });
  var b1 = {}; Object.keys(base).forEach(function (f) { b1[f] = base[f]; });
  var a1 = {}; Object.keys(base).forEach(function (f) { a1[f] = (+f === A1w) ? tr(base[f], [0, 0, 10]) : base[f]; });
  var g1 = SdgGate.evaluate(b1, a1, [A1w], rel, {});
  var a1Stray = g1.orange.filter(function (o) { return !(o.kind === 'abuts-realign' && ((o.a === A && nbrOfA[o.b]) || (o.b === A && nbrOfA[o.a]))); });
  chk('A1 clean move (lift into open space) → no RED, no clearance ORANGE; only abuts-realign vs A\'s REAL neighbours', g1.red.length === 0 && a1Stray.length === 0,
    'wall=' + A + ' red=' + g1.red.length + ' orange=' + g1.orange.length + ' (abuts-realign vs real nbrs=' + (g1.orange.length - a1Stray.length) + ', stray=' + JSON.stringify(a1Stray) + ')');

  // A2 — RED clash: drive wall A onto wall B (delta = B.centre − A.centre)
  var dAB = [ctr(base[B])[0] - ctr(base[A])[0], ctr(base[B])[1] - ctr(base[A])[1], ctr(base[B])[2] - ctr(base[A])[2]];
  var a2 = {}; Object.keys(base).forEach(function (f) { a2[f] = (+f === A) ? tr(base[f], dAB) : base[f]; });
  var g2 = SdgGate.evaluate(base, a2, [A], rel, {});
  chk('A2 RED clash: wall driven onto another wall → clash{A,B} flagged', hasKind(g2.red, 'clash', A, B), 'red=' + JSON.stringify(g2.red.slice(0, 2)));

  // A3 — delta-honest: pre-existing B–C overlap (in BOTH before+after), move a DIFFERENT wall A cleanly
  var dCB = [ctr(base[B])[0] - ctr(base[C])[0], ctr(base[B])[1] - ctr(base[C])[1], ctr(base[B])[2] - ctr(base[C])[2]];
  var b3 = {}, a3 = {};
  Object.keys(base).forEach(function (f) { b3[f] = (+f === C) ? tr(base[f], dCB) : base[f]; });   // C already on B (as-extracted-like)
  Object.keys(base).forEach(function (f) { a3[f] = (+f === C) ? tr(base[f], dCB) : ((+f === A) ? tr(base[f], [0, 0, 10]) : base[f]); });
  var g3 = SdgGate.evaluate(b3, a3, [A], rel, {});
  chk('A3 delta-honest: pre-existing B–C overlap NOT flagged when a different wall moves', !hasKind(g3.red, 'clash', B, C) && g3.red.length === 0, 'red=' + g3.red.length);

  // A4 — door-out: pick a fills edge whose filling centre IS within the host footprint (so "leaving" is detectable),
  // then slide the door off its wall (alone) vs ride-the-host (move host + ALL its fillings, as the real cascade does).
  var inHost = function (h, f) { var hb = base[h], c = ctr(base[f]); return c[0] >= hb[0] - 0.05 && c[0] <= hb[1] + 0.05 && c[1] >= hb[2] - 0.05 && c[1] <= hb[3] + 0.05; };
  var fe = fills.find(function (e) { var h = fbg[e.host_guid], f = fbg[e.filling_guid]; return h != null && f != null && inHost(h, f); });
  var door = fbg[fe.filling_guid], host = fbg[fe.host_guid];
  var hostFillings = fills.filter(function (e) { return fbg[e.host_guid] === host && fbg[e.filling_guid] != null; }).map(function (e) { return fbg[e.filling_guid]; });
  var far = [8, 8, 0];
  var a4a = {}; Object.keys(base).forEach(function (f) { a4a[f] = (+f === door) ? tr(base[f], far) : base[f]; });   // door alone
  var g4a = SdgGate.evaluate(base, a4a, [door], rel, {});
  var ride = [host].concat(hostFillings);                                                                            // host + ALL its fillings ride (cascade)
  var a4b = {}; Object.keys(base).forEach(function (f) { a4b[f] = (ride.indexOf(+f) >= 0) ? tr(base[f], far) : base[f]; });
  var g4b = SdgGate.evaluate(base, a4b, ride, rel, {});
  chk('A4 door-out: sliding a DOOR off its wall → red door-out{door,host}; moving the host (all fillings ride) → none',
    hasKind(g4a.red, 'door-out', door, host) && !g4b.red.some(function (r) { return r.kind === 'door-out'; }), 'alone=' + g4a.red.length + ' ride=' + g4b.red.length);

  // A5 — ORANGE clearance band (real wall A + a constructed neighbour overlapping in Y,Z, separated in X)
  var wa = base[A], wid = wa[1] - wa[0];
  var nb = [wa[1] + 2.0, wa[1] + 2.0 + wid, wa[2], wa[3], wa[4], wa[5]];   // neighbour 2.0m away on +X (gap 2.0 > clearance)
  var bb = {}; bb[A] = wa; bb['9001'] = nb;
  // move A to within 0.3m of the neighbour (gap 0.3 < 0.5 clearance, no overlap)
  var aTight = {}; aTight[A] = tr(wa, [2.0 - 0.3, 0, 0]); aTight['9001'] = nb;
  var g5 = SdgGate.evaluate(bb, aTight, [A], { related: function () { return false; } }, {});
  // control: move A only 1.0m closer (gap 1.0 > clearance) → no orange
  var aFar = {}; aFar[A] = tr(wa, [1.0, 0, 0]); aFar['9001'] = nb;
  var g5c = SdgGate.evaluate(bb, aFar, [A], { related: function () { return false; } }, {});
  chk('A5 ORANGE clearance: gap shrinks below CLEARANCE → orange; stays above → none',
    g5.orange.some(function (o) { return o.kind === 'clearance' && o.gap < 0.5; }) && g5c.orange.length === 0,
    'tight=' + JSON.stringify(g5.orange[0] || null) + ' far=' + g5c.orange.length);

  // A6 — non-invent: explicit CLEARANCE param changes the band, nothing hardcoded/fabricated
  var g6 = SdgGate.evaluate(bb, aTight, [A], { related: function () { return false; } }, { clearance: 0.2 });   // 0.3 gap > 0.2 → no orange
  chk('A6 non-invent: CLEARANCE is an explicit param (0.2 ⇒ 0.3m gap no longer ORANGE)', g6.orange.length === 0, 'orange@0.2=' + g6.orange.length);

  // A7 — door-crush: reuse the SAME real host/door pair A4 already validated (recon in DOOR_WIDTH_CRUSH_GATE.md
  // confirms every genuinely-hosted pair fits fully on the host's run axis pre-edit, never on Y/Z — a real door
  // frame commonly overhangs the wall's thickness even in pristine as-extracted geometry). Ride EVERY filling on
  // the host (like the real cascade does, A4's `hostFillings` — host=1 here carries TWO doors; leaving one behind
  // under a shrunk host would trip its OWN door-out/door-crush and confound the assertion, not a gate bug).
  // Shrink the host on its run axis (anchored-min SCALE — the exact mapping sdg_cascade.js/bonsai_library
  // foldInsert already use in production) to 60% of `door`'s own measured width → it cannot fit regardless of ride.
  var hb7 = base[host], db7 = base[door];
  var axLens = [hb7[1] - hb7[0], hb7[3] - hb7[2], hb7[5] - hb7[4]];
  var k7 = axLens.indexOf(Math.max.apply(null, axLens));             // the wall's run axis (its longest extent)
  var m7 = hb7[2 * k7], doorW = db7[2 * k7 + 1] - db7[2 * k7], hostExt = axLens[k7];
  function scaleAlong(box, k, f, m) {                                 // anchored-min SCALE, mirrors sdg_cascade.js
    var c = ctr(box)[k], cNew = f * c + m * (1 - f), d = cNew - c, out = box.slice();
    out[2 * k] += d; out[2 * k + 1] += d; return out;
  }
  function rideHost(f) {                                              // shrink host by f, ride every real filling on it
    var hostS = hb7.slice(); hostS[2 * k7] = m7; hostS[2 * k7 + 1] = m7 + f * hostExt;
    var after = {}; Object.keys(base).forEach(function (fid) { after[fid] = base[fid]; });
    after[host] = hostS;
    hostFillings.forEach(function (fid) { after[fid] = scaleAlong(base[fid], k7, f, m7); });
    return SdgGate.evaluate(base, after, [host].concat(hostFillings), rel, {});
  }
  var fCrush = (doorW * 0.6) / hostExt;
  var g7 = rideHost(fCrush);
  chk('A7 RED door-crush: host shrunk below the door\'s own real width (axis ' + 'xyz'[k7] + ') → red door-crush{door,host}',
    hasKind(g7.red, 'door-crush', door, host),
    'doorW=' + doorW.toFixed(2) + ' newHostExt=' + (fCrush * hostExt).toFixed(2) + ' red=' + JSON.stringify(g7.red.filter(function (r) { return r.kind === 'door-crush'; })));

  // A7c — control: a modest 10% shrink (host stays far wider than any hosted door) → no door-crush for ANY
  // filling on this host (proves this isn't "any shrink is RED" — only a real crush is). Other kinds (e.g. a
  // synthetic clash vs a nearby window the ride happens to approach) are out of scope for this assertion — this
  // witness is about door-crush specifically, not a claim that a 10% wall shrink is globally consequence-free.
  var g7c = rideHost(0.9);
  chk('A7c control: a modest shrink that still leaves plenty of room → no door-crush',
    !g7c.red.some(function (r) { return r.kind === 'door-crush'; }), 'red=' + JSON.stringify(g7c.red));

  // A8 — abuts-realign: SDG_BACKPROP_ABUTS_REALIGN.md recon found 2 real abuts pairs among SampleHouse's 39
  // seeded elements (both wall↔furniture per cross_edges.js, derived from raw `element_transforms`) — but
  // NEITHER is within ABUTS_TOL when re-measured on the SEEDED/foldInsert boxes this gate actually operates on
  // (ov=0.29m / 0.10m on their own reported touch axis — a real frame/consistency gap between the raw-extraction
  // table cross_edges reads and the ARC-seeded scene geometry, flagged separately, out of THIS slice's scope).
  // So — exactly like A5's ORANGE clearance test already does for the SAME reason (no qualifying real fixture) —
  // use a REAL wall's measured geometry (base[A]) + a CONSTRUCTED neighbour placed genuinely flush against it
  // (ov=0 exactly on the touch axis, real overlap on the other two) to test the gate's own math honestly.
  var wA = base[A];
  // touch on the wall's SHORTEST axis (its thickness/normal face) — touching it on its LONG run axis would let
  // a modest move just slide the neighbour further INSIDE the wall's own huge span, never separating (checked
  // this the hard way — see git history of this file). k8 = argmin extent = the physically correct face-normal.
  var ext8 = [wA[1] - wA[0], wA[3] - wA[2], wA[5] - wA[4]], k8 = ext8.indexOf(Math.min.apply(null, ext8));
  var touchNb = wA.slice(); touchNb[2 * k8] = wA[2 * k8 + 1]; touchNb[2 * k8 + 1] = wA[2 * k8 + 1] + 0.1;   // flush against A's + face on k8
  var relAbuts = { related: function () { return false; }, hostOf: {}, abuts: [{ a: A, b: 9002 }] };
  var b8 = { }; b8[A] = wA; b8[9002] = touchNb;                         // ISOLATED (2 keys only, mirrors A5) — no incidental clashes vs the rest of the building
  var mv8 = [0, 0, 0]; mv8[k8] = ext8[k8] + 0.5;                        // move A past its own extent on k8 → genuinely clears the fixed neighbour

  // A8 RED-free ORANGE: A (the moved side, grid-attached analogue) leaves the NEIGHBOUR (9002, unmoved) behind
  // past tol → flagged with a proposedDelta that re-closes the gap (gradient-checking: re-verify by re-measuring
  // the proposed after-state, never trust the Δ blindly)
  var a8 = { }; a8[A] = tr(wA, mv8); a8[9002] = touchNb;
  var g8 = SdgGate.evaluate(b8, a8, [A], relAbuts, {});
  var hit8 = g8.orange.find(function (o) { return o.kind === 'abuts-realign' && ((o.a === 9002 && o.b === A) || (o.a === A && o.b === 9002)); });
  var reMeasured = hit8 ? SdgGate.overlaps(a8[A], tr(touchNb, hit8.proposedDelta))[k8] : null;   // re-close on axis k8
  chk('A8 RED-free ORANGE abuts-realign: neighbour left behind past tol → orange{nb,mv} with a proposedDelta that RE-CLOSES the gap (gradient-checked)',
    !!hit8 && g8.red.length === 0 && reMeasured != null && Math.abs(reMeasured) < 1e-9,
    'hit=' + JSON.stringify(hit8) + ' reMeasuredOverlap=' + reMeasured);

  // A8b — control: move A only slightly (stays within ABUTS_TOL) → no abuts-realign (not a blanket
  // every-move-is-orange)
  var mv8Small = [0, 0, 0]; mv8Small[k8] = 0.01;
  var a8b = {}; Object.keys(b8).forEach(function (f) { a8b[f] = b8[f]; }); a8b[A] = tr(wA, mv8Small);
  var g8b = SdgGate.evaluate(b8, a8b, [A], relAbuts, {});
  chk('A8b control: a move that stays within tol → no abuts-realign',
    !g8b.orange.some(function (o) { return o.kind === 'abuts-realign'; }), 'orange=' + JSON.stringify(g8b.orange));

  // A8c — delta-honest: the pair is ALREADY separated beyond tol in `before` (a pre-existing gap, mirroring A3's
  // pattern) → moving it FURTHER does not fire abuts-realign for this pair (the edit didn't cause the separation)
  var alreadyGapped = {}; Object.keys(b8).forEach(function (f) { alreadyGapped[f] = b8[f]; }); alreadyGapped[A] = tr(wA, mv8);   // before already gapped
  var mv8More = mv8.slice(); mv8More[k8] += 0.5;
  var afterFurther = {}; Object.keys(alreadyGapped).forEach(function (f) { afterFurther[f] = alreadyGapped[f]; }); afterFurther[A] = tr(wA, mv8More);
  var g8c = SdgGate.evaluate(alreadyGapped, afterFurther, [A], relAbuts, {});
  chk('A8c delta-honest: pair already separated beyond tol before this edit → moving it further does not (re)flag abuts-realign for this pair',
    !g8c.orange.some(function (o) { return o.kind === 'abuts-realign' && ((o.a === 9002 && o.b === A) || (o.a === A && o.b === 9002)); }),
    'orange=' + JSON.stringify(g8c.orange));

  // A9 — §ABUTS-DEEPEN (MODELLER_MASTER §EDIT-REPORT): E2 of W-EDIT-REPORT-COVERAGE. A pair that touches is expected contact; one
  // driven INTO the other is not. Real wall A + a constructed flush neighbour on its +X end (A5/A8's precedent), declared related + abuts.
  var w9 = base[A], n9 = [w9[1], w9[1] + 1, w9[2], w9[3], w9[4], w9[5]];   // flush against A's +X end: overlap on X = 0
  var b9 = {}; Object.keys(base).forEach(function (f) { b9[f] = base[f]; }); b9[9003] = n9;
  var rel9 = { related: function (a, b) { return (a === A && b === 9003) || (a === 9003 && b === A); }, hostOf: {}, abuts: [{ a: A, b: 9003 }] };
  var after9 = function (dA, dN) { var o = {}; Object.keys(b9).forEach(function (f) { o[f] = b9[f]; }); o[A] = tr(w9, dA); o[9003] = tr(n9, dN); return o; };
  var names9 = function (r, kind) { return r.some(function (x) { return x.kind === kind && ((x.a === A && x.b === 9003) || (x.a === 9003 && x.b === A)); }); };
  var g9 = SdgGate.evaluate(b9, after9([0.3, 0, 0], [0, 0, 0]), [A], rel9, {});
  chk('A9 wall driven 0.3 m into the wall it abuts → RED abuts-clash', names9(g9.red, 'abuts-clash'), JSON.stringify(g9.red.filter(function (x) { return x.kind === 'abuts-clash'; })));
  var g9b = SdgGate.evaluate(b9, after9([0.015, 0, 0], [0, 0, 0]), [A], rel9, {});
  chk('A9b driven in 15 mm, under the 20 mm tolerance → no abuts-clash', !names9(g9b.red, 'abuts-clash'), JSON.stringify(g9b.red));
  var g9c = SdgGate.evaluate(b9, after9([1, 0, 0], [1, 0, 0]), [A, 9003], rel9, {});
  chk('A9c the pair moved together → no abuts-clash', !names9(g9c.red, 'abuts-clash'), JSON.stringify(g9c.red));
  var g9d = SdgGate.evaluate(b9, after9([-0.3, 0, 0], [0, 0, 0]), [A], rel9, {});
  chk('A9d pulled apart → no abuts-clash (abuts-realign still owns this case)', !names9(g9d.red, 'abuts-clash') && names9(g9d.orange, 'abuts-realign'), 'orange=' + g9d.orange.length);
  var b9e = {}; Object.keys(b9).forEach(function (f) { b9e[f] = b9[f]; }); b9e[A] = tr(w9, [0.1, 0, 0]);
  var a9e = after9([0.1, 0, 0], [0, 0, 0]); a9e[A] = tr(w9, [0.105, 0, 0]);
  var g9e = SdgGate.evaluate(b9e, a9e, [A], rel9, {});
  chk('A9e already 0.1 m in, 5 mm further → no abuts-clash (delta-honest)', !names9(g9e.red, 'abuts-clash'), JSON.stringify(g9e.red));
  var relH = { related: rel9.related, hostOf: {}, abuts: rel9.abuts }; relH.hostOf[9003] = A;
  var g9f = SdgGate.evaluate(b9, after9([0.3, 0, 0], [0, 0, 0]), [A], relH, {});
  chk('A9f same move, the pair is host + filling → expected contact, no abuts-clash', !names9(g9f.red, 'abuts-clash'), JSON.stringify(g9f.red));
  var g9g = SdgGate.evaluate(b9, after9([0.3, 0, 0], [0, 0, 0]), [A], rel9, { bruteForce: true });
  chk('A9g the §GATE-SCALE index and the brute-force loop agree', names9(g9g.red, 'abuts-clash') && JSON.stringify(g9g.red) === JSON.stringify(g9.red));

  // A10 (§COMMIT-TAIL, SPEC_INCREMENTAL_FOLD.md §8): rel.abutsIdx (fid → indices into rel.abuts) visits only the moved elements' pairs —
  // the result must be byte-identical to the full scan, for every real wall moved each way (the A1 lift and the A8 pull-away included)
  var idx10 = new Map(); abutsPairs.forEach(function (p, k) { [p.a, p.b].forEach(function (f) { var l = idx10.get(+f); if (l) { if (l[l.length - 1] !== k) l.push(k); } else idx10.set(+f, [k]); }); });
  var relIdx = { related: rel.related, hostOf: rel.hostOf, abuts: abutsPairs, abutsIdx: idx10 }, same10 = 0, diff10 = [], realigns = 0;
  Object.keys(base).map(Number).filter(function (f) { return idx10.has(f); }).forEach(function (f) {
    [[0, 0, 2], [-0.3, 0, 0], [0.3, 0, 0], [0, 0.3, 0]].forEach(function (d) {
      var after = {}; Object.keys(base).forEach(function (k) { after[k] = base[k]; }); after[f] = tr(base[f], d);
      var x = JSON.stringify(SdgGate.evaluate(base, after, [f], rel, {})), y = JSON.stringify(SdgGate.evaluate(base, after, [f], relIdx, {}));
      if (x === y) same10++; else diff10.push(f + '@' + d.join(','));
      realigns += (x.match(/abuts-realign/g) || []).length;
    });
  });
  chk('A10 the per-fid abuts index gives the full scan\'s result (every abutting element × 4 moves)', same10 > 0 && !diff10.length && realigns > 0, 'same=' + same10 + ' realign-findings=' + realigns + (diff10.length ? ' DIFF ' + diff10.slice(0, 5).join(' ') : ''));

  console.log('W-SDG-GATE: ' + pass + ' PASS / ' + fail + ' FAIL');
  process.exit(fail ? 1 : 0);
}).catch(function (e) { console.error('WITNESS ERROR', e && e.stack || e); process.exit(1); });
