#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-GRID-ROTATION-GUARD: prompts/GRID_ROTATION_GUARD.md §3's witness. Pure node, same
 * style — hand-computed fixtures, exact assertions, every expected number
 * worked out in the comments BEFORE the assertion. No browser, no THREE, no screenshots.
 *
 * THE GAP UNDER TEST (spec §0): a grid move reads an element's WORLD box as its real ends. For a yaw that is a multiple of 90 degrees the box IS the
 * element; for any other yaw the box only touches the turned body at corners, so stretching it is a fabrication. The fix is a GUARD only: an element
 * with a stated yaw more than YAW_TOL = 0.01 rad off every multiple of 90 degrees is `turned`, and a turned element is never stretched.
 * PORTED 2026-12-27 (SPEC_MOVE_GRID.md §14.3): the guards moved from the old engine (grid_kinematics.js, removed) to grid_carry.js, unchanged; sections
 * (a) to (c) now ask the one rule (`plan`) as bonsai_gridmove.js does. The old engine's attach map, interior list and skip count went with it.
 *
 * SECTIONS:
 *  (a) R1-R2  — the fixture answers as worked out by hand; 90 / 180 / 270 / -90 degrees answer BYTE-IDENTICAL to no yaw (the regression bar).
 *  (b) R3-R5  — a wall turned 10 degrees: with no yaw stated its world box IS stretched (the fabrication); with the yaw stated it never is; a yaw inside
 *               the tolerance is not turned.   R6 — the same along y, the Modeller's second plan axis.
 *  (c) R7     — no yaw stated anywhere: nothing is turned, the hand-worked answers hold.
 *  (d) R8     — adapter boundary (bonsai_gridmove.js): GEOM_INSERT placement.rot (DEGREES) → elementData yawRad (RADIANS); absent placement /
 *               §ARC-3AXIS rotZRad-shape rows → yawRad undefined.
 *      R9     — _isObliqueYaw tolerance arithmetic at the YAW_TOL = 0.01 rad boundary.
 */
'use strict';
var path = require('path');
var GK = require(path.join(__dirname, '..', 'grid_carry.js'));   // the guards' owner since SPEC_MOVE_GRID.md §14.3 (they were the old engine's)

var _pass = 0, _fail = 0;
function assert(cond, msg) {
  if (cond) { _pass++; console.log('  ✓ ' + msg); }
  else { _fail++; console.error('  ✗ FAIL: ' + msg); }
}
function section(name) { console.log('\n── ' + name + ' ──'); }

console.log('═══ W-GRID-ROTATION-GUARD — oblique-yaw guard (GRID_ROTATION_GUARD.md §3) ═══');

// ═══ (a)-(c) PORTED 2026-12-27 (SPEC_MOVE_GRID.md §14.3) from the old engine's attach map to the one rule (grid_carry.js `plan`), the way
// bonsai_gridmove.js asks it: an element is `turned` when a guard says so, its box is its WORLD box, the plan axes are x and y (the Modeller is Z-up).
// What the cases prove is unchanged: a turned element's box is not its shape, so it is never stretched.
// Lines P x=6, A x=10, B x=14 (and G y=0, H y=4). REACH = 0.5: an end within it of a line stands on that line.
var LINES = [{ id: 'P', axis: 'x', pos: 6, lo: null, hi: null }, { id: 'A', axis: 'x', pos: 10, lo: null, hi: null }, { id: 'B', axis: 'x', pos: 14, lo: null, hi: null },
             { id: 'G', axis: 'y', pos: 0, lo: null, hi: null }, { id: 'H', axis: 'y', pos: 4, lo: null, hi: null }];
function flat(e) { return { guid: e.guid, cls: e.ifcClass, turned: !!(GK._isObliqueYaw(e.yawRad) || GK._hasTilt(e.tiltXRad, e.tiltYRad)),
  box: [e.x - e.bboxX / 2, e.x + e.bboxX / 2, e.y - e.bboxY / 2, e.y + e.bboxY / 2, e.z - e.bboxZ / 2, e.z + e.bboxZ / 2] }; }
function plan(els, id, d) { return GK.plan(els.map(flat), LINES, id, d).commands; }
function acts(cmds) { var o = {}; cmds.forEach(function (c) { o[c.guid] = c.action; }); return o; }
// Fixture, each answer worked out by hand from the rule (a column on the line rides it; a wall ending on the line stretches; a wall through it stays; a wall on no line stays):
//   WC column 0.3 x 0.3 centred on A                       -> TRANSLATE
//   WL wall x 10..14 (ends on A and B)                     -> SCALE (its A end goes, its B end stays: 4 m -> 3.5 m at +0.5, factor 0.875)
//   WR wall x 6..10  (ends on P and A)                     -> SCALE (factor 1.125)
//   WS wall x 6..14  (through A, ends on P and B)          -> no command
//   WI 0.3 x 0.3 at x=12, on no line                       -> no command
function fixtureA(yaws) {
  yaws = yaws || {};
  return [
    { guid: 'WC', x: 10, y: 1.5, z: 1.5, bboxX: 0.3, bboxY: 0.3, bboxZ: 3, ifcClass: 'IfcColumn', yawRad: yaws.WC },
    { guid: 'WL', x: 12, y: 1.5, z: 1.5, bboxX: 4,   bboxY: 0.2, bboxZ: 3, ifcClass: 'IfcWall',   yawRad: yaws.WL },
    { guid: 'WR', x: 8,  y: 1.5, z: 1.5, bboxX: 4,   bboxY: 0.2, bboxZ: 3, ifcClass: 'IfcWall',   yawRad: yaws.WR },
    { guid: 'WS', x: 10, y: 3.5, z: 1.5, bboxX: 8,   bboxY: 0.2, bboxZ: 3, ifcClass: 'IfcWall',   yawRad: yaws.WS },
    { guid: 'WI', x: 12, y: 5,   z: 1.5, bboxX: 0.3, bboxY: 0.3, bboxZ: 3, ifcClass: 'IfcWall',   yawRad: yaws.WI }
  ];
}
var Y90 = { WC: Math.PI / 2, WL: Math.PI, WR: 3 * Math.PI / 2, WS: -Math.PI / 2, WI: Math.PI / 2 };

section('R1 — the fixture answers as worked out by hand, with no yaw stated');
(function () {
  var c = plan(fixtureA(), 'A', 0.5), a = acts(c), wl = c.filter(function (x) { return x.guid === 'WL'; })[0], wr = c.filter(function (x) { return x.guid === 'WR'; })[0];
  assert(a.WC === 'TRANSLATE' && a.WL === 'SCALE' && a.WR === 'SCALE' && a.WS === undefined && a.WI === undefined && c.length === 3, 'column rides, the two walls ending on the line stretch, the wall through it and the one on no line stay (got ' + JSON.stringify(a) + ')');
  assert(wl && Math.abs(wl.newScale - 0.875) < 1e-12 && wr && Math.abs(wr.newScale - 1.125) < 1e-12, 'factors 0.875 and 1.125 (got ' + (wl && wl.newScale) + ', ' + (wr && wr.newScale) + ')');
})();

section('R2 — a yaw that is a multiple of 90 degrees answers BYTE-IDENTICAL to no yaw (the regression bar)');
(function () {
  assert(JSON.stringify(plan(fixtureA(), 'A', 0.5)) === JSON.stringify(plan(fixtureA(Y90), 'A', 0.5)), 'plan(A, +0.5) byte-identical (90 / 180 / 270 / -90 degrees vs no yaw)');
  assert(JSON.stringify(plan(fixtureA(), 'A', -0.25)) === JSON.stringify(plan(fixtureA(Y90), 'A', -0.25)), 'plan(A, -0.25) byte-identical');
  assert(fixtureA(Y90).map(flat).every(function (e) { return e.turned === false; }), 'no element is called turned at an exact multiple of 90 degrees');
})();

// ═══ (b) an oblique wall: its world box would be stretched; the guard forbids it ═════════════════════════════════════
// A wall 4.0 m long x 0.2 m thick, turned 10 degrees about Z. Its WORLD box: x = 4 cos10 + 0.2 sin10 = 3.9740, y = 4 sin10 + 0.2 cos10 = 0.8916.
// Centred at x = 12 the box runs 10.013 .. 13.987: both ends within REACH of A and B, and longer than twice its width, so it reads as a wall ending on A.
var T10 = 10 * Math.PI / 180, BX = 4 * Math.cos(T10) + 0.2 * Math.sin(T10), BY = 4 * Math.sin(T10) + 0.2 * Math.cos(T10);
function wall10(yawRad, tiltXRad) { return [{ guid: 'B1', x: 12, y: 1.5, z: 1.5, bboxX: BX, bboxY: BY, bboxZ: 3, ifcClass: 'IfcWall', yawRad: yawRad, tiltXRad: tiltXRad }]; }
section('R3 — UNGUARDED (no yaw stated): the oblique wall\'s world box is stretched — the fabrication the guard kills');
assert(Math.abs(BX - 3.9740) < 1e-4 && Math.abs(BY - 0.8916) < 1e-4, 'world box 3.9740 x 0.8916 as worked out (got ' + BX.toFixed(4) + ' x ' + BY.toFixed(4) + ')');
assert(acts(plan(wall10(undefined), 'A', 0.5)).B1 === 'SCALE', 'with no yaw stated the box is stretched');
section('R4 — GUARDED (yaw 10 degrees): never stretched');
assert(plan(wall10(T10), 'A', 0.5).every(function (c) { return c.action !== 'SCALE'; }) && flat(wall10(T10)[0]).turned === true, 'turned = true, and no SCALE for it (got ' + JSON.stringify(acts(plan(wall10(T10), 'A', 0.5))) + ')');
section('R5 — a yaw inside the tolerance (0.005 rad) is not turned: stretched as the unrotated wall is');
assert(acts(plan(wall10(0.005), 'A', 0.5)).B1 === 'SCALE' && flat(wall10(0.005)[0]).turned === false, 'not turned, stretched');

section('R6 — the guard covers the y axis too (the Modeller\'s second plan axis)');
(function () {
  // the same wall running along y: box x 0.8916, y 3.9740, centred at y = 2: 0.013 .. 3.987, ends within REACH of G (y=0) and H (y=4)
  function wallY(yawRad) { return [{ guid: 'B2', x: 1.5, y: 2, z: 1.5, bboxX: BY, bboxY: BX, bboxZ: 3, ifcClass: 'IfcWall', yawRad: yawRad }]; }
  assert(acts(plan(wallY(undefined), 'G', 0.5)).B2 === 'SCALE', 'with no yaw stated the box is stretched along y');
  assert(plan(wallY(80 * Math.PI / 180), 'G', 0.5).every(function (c) { return c.action !== 'SCALE'; }), 'at 80 degrees (10 off a multiple of 90) it is never stretched along y');
})();

// ═══ (c) no yaw anywhere: nothing is called turned ═════════════════════════════════════════════════════════════════════
section('R7 — no yaw stated anywhere: no element is turned, the hand-worked answers hold');
(function () {
  var E = fixtureA().map(flat), a = acts(plan(fixtureA(), 'A', 0.5));
  assert(E.every(function (e) { return e.turned === false; }), 'turned stays false for callers that state no yaw');
  assert(a.WC === 'TRANSLATE' && a.WL === 'SCALE' && a.WR === 'SCALE' && a.WS === undefined && a.WI === undefined, 'answers unchanged (got ' + JSON.stringify(a) + ')');
})();

// ═══ (d) adapter boundary: placement.rot DEGREES → yawRad RADIANS ══════════════════════════════════════
section('R8 — bonsai_gridmove.js elementData() carries yawRad converted from placement.rot degrees');
(function () {
  // Tier-2-style fakes (witness_gridmove_adapter_fakes.js pattern): 4 GEOM_INSERT rows —
  //   fid=1 placement.rot = -90  (upright shape, DEGREES; buildSeedOps' real sample value) → yawRad = -π/2
  //   fid=2 placement.rot = 45                                                             → yawRad =  π/4
  //   fid=3 NO placement (synthetic GEOM_EXTRUDE_POLY-like)                                → yawRad undefined
  //   fid=4 placement.rotZRad = 0.7 (§ARC-3AXIS tilted shape: rotZRad RADIANS, NO rot)     → yawRad undefined
  //         (documented symmetry: unrecorded → unguarded/eligible, exactly like class-UNKNOWN)
  global.window = global.window || {};
  var ROWS = [
    [1, JSON.stringify({ ifc_class: 'IfcWall', placement: { x: 0, y: 0, z: 0, rot: -90 } })],
    [2, JSON.stringify({ ifc_class: 'IfcWall', placement: { x: 0, y: 0, z: 0, rot: 45 } })],
    [3, JSON.stringify({ ifc_class: 'IfcWall' })],
    [4, JSON.stringify({ ifc_class: 'IfcWall', placement: { x: 0, y: 0, z: 0, rotX: 0.1, rotY: 0.2, rotZRad: 0.7 } })]
  ];
  function fakeMesh(fid) {
    return { isMesh: true, userData: { featureId: fid },
      geometry: { computeBoundingBox: function () { }, boundingBox: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } } } };
  }
  window.Bonsai = {
    group: function () { return { children: [1, 2, 3, 4].map(fakeMesh) }; },
    oplog: { db: { exec: function (sql) { return /kernel_ops/.test(sql) ? [{ columns: ['id', 'parameters'], values: ROWS }] : []; } } },
    grid: { xs: [0, 4], ys: [0, 3] }
  };
  require(path.join(__dirname, '..', 'bonsai_gridmove.js'));
  var GM = window.Bonsai.gridmove;
  GM._dragAxis = null; GM._dragOrthoAt = null;
  var byFid = {}; GM.elementData().forEach(function (e) { byFid[e.guid] = e; });
  assert(byFid[1] && byFid[1].yawRad === -90 * Math.PI / 180,
    'fid=1: rot=-90° → yawRad=-π/2 exactly (got ' + (byFid[1] && byFid[1].yawRad) + ')');
  assert(byFid[2] && byFid[2].yawRad === 45 * Math.PI / 180,
    'fid=2: rot=45° → yawRad=π/4 exactly (got ' + (byFid[2] && byFid[2].yawRad) + ')');
  assert(byFid[3] && byFid[3].yawRad === undefined, 'fid=3: no placement → yawRad undefined');
  assert(byFid[4] && byFid[4].yawRad === undefined, 'fid=4: rotZRad-only (§ARC-3AXIS shape) → yawRad undefined');
  var classMap = GM._buildClassByFid();
  assert(Object.keys(classMap).length === 4 && classMap[1] === 'IfcWall',
    '_buildClassByFid() unchanged by the shared-pass refactor (4 recorded classes intact)');
})();

section('R9 — _isObliqueYaw tolerance arithmetic (YAW_TOL=0.01 rad)');
(function () {
  var f = GK._isObliqueYaw;
  assert(GK.YAW_TOL === 0.01, 'exported YAW_TOL is the spec\'s 0.01 rad');
  assert(f(undefined) === false && f(null) === false, 'undefined/null → never oblique');
  assert(f(0) === false && f(Math.PI / 2) === false && f(-Math.PI) === false && f(2 * Math.PI) === false,
    'exact 90°-multiples (incl. negative, incl. 360°) → not oblique');
  assert(f(Math.PI / 2 + 0.005) === false && f(-0.005) === false,
    '0.005 rad off a multiple (< tol) → not oblique');
  assert(f(Math.PI / 2 + 0.02) === true && f(Math.PI / 4) === true && f(-3 * Math.PI / 4) === true,
    '0.02 rad off / 45° / -135° → oblique');
})();

console.log('\nW-GRID-ROTATION-GUARD: ' + _pass + ' PASS / ' + _fail + ' FAIL');
console.log('§WITNESS_GRID_ROTATION_GUARD pass=' + _pass + ' fail=' + _fail + ' verdict=' + (_fail ? 'FAIL' : 'PASS'));
process.exit(_fail ? 1 : 0);
