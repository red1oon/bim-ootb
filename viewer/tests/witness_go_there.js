// ⚠ DO NOT REMOVE — WITNESS W-GO-THERE (2026-11-29, bim-compiler prompts/MOBILE_PERF.md WO-41 "Go there: the place of a clash in words"). READ viewer/tests/witness_go_there.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: the worker's link lands on a clash but nothing says WHERE it is. viewer/go_there.js describePlace() must give floor · room · the door to enter by · how far ahead and
//   to which side, from the model only (never an invented name), with logged fallbacks; the button must be on the clash view (landing + a tapped list row), phone and desktop, and nothing of the
//   code may load before the button is pressed. Numbers only; no screenshots.
// PART 1 — NODE (the pure function, hand-computed frames; every expected value below is worked out in the comment beside it):
//   N1  mirrored doors: the same point is "2 m to the LEFT" from the west door and "2 m to the RIGHT" from the east door (right-hand rule, up = +z)
//   N2  a point on the door axis: side null, the text has no side; N3 rounding to 0.5 m (5.24->5, 5.26->5.5, 0.24->null, 0.26->0.5 left, 2.74->2.5, 2.76->3, -0.6->0.5 behind)
//   N4  two storeys (same plan, one above the other): z picks the floor, the room of THAT floor, never the other's; below the lowest floor -> the lowest, flagged; a level named Unknown is no floor
//   N5  names: a named door; an unnamed door -> "door 2 of 3"; an unnamed room -> "a room with no name"; a room with no door -> "no door known"; nearest door; a distance tie -> the smaller guid
//   N6  fallbacks: no rooms -> level near (nearest NAMED element within the storey height, the two clashing elements excluded, distance 0.5 m); nothing within -> level storey; no level -> level none
//   N7  a door exactly at the room centre has no direction: no frame (door named, ahead/side null)
// PART 2 — HEADLESS PHONE, Duplex (a model with declared rooms): the sweep of EVERY clash of the model (the matrix's three pairs) — the page's description equals an independent computation made here
//   from the model's rows (element_transforms boxes, spatial_structure rects, MIN(center_z) floors, the door positions the room graph holds; the frame by CROSS product here, DOT product there):
//   P1  every clash: level / storey / room / door / ahead_m / side / side_m / text equal the independent ones; ≥ 3 clashes in rooms on ≥ 2 storeys, ≥ 1 level near (population printed)
//   P2  boot: no go_there.js request before the button is pressed (and none of the navigate stack); exactly one after
//   P3  the #clash= landing shows the button (phone: inside the viewport, nothing on top of it at its centre); pressing it opens the sheet with the text = the independent text, in a font ≥ 20 px,
//       `§GO_THERE level=room …` logged; a tapped list row shows it too
//   P4  "Show the way" (WO-51): the drawer's own meshes (owner 'gothere') = ONE line FROM THE ENTRANCE (starts at the graph's exit node, ends room door -> point at the room's walking height; halo + marker at
//       entrance, door, point) when the room graph reaches an exterior door, else today's door -> point at the storey floor (halo + marker at each end) with why= logged; P4c the sentence stays in
//       #gothere-desc (same text, >= 16 px, inside the viewport), §GO_THERE_DESC shown=1; P4b the box's close removes the route and the box
//   N8  (WO-51) the way in over the REAL room_graph.js on a tiny graph: starts at the exterior door with the shortest WALK (not the plan-nearest), crosses the stair, ends room door -> clash; no room / no exit named
//   P5  desktop: the button is there and the text is the same
// RED CONTROLS (each must be DETECTED, else the verdict is INCONCLUSIVE): R1 frame flipped -> N1 fails; R2 storey test removed -> N4 fails; R3 (browser) the frame flipped in the served file -> P1 fails
//   R4 (WO-51) the reversal removed (the line runs room -> exit) -> N8 fails
// Run: node viewer/tests/witness_go_there.js
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'viewer', 'go_there.js'), 'utf8');
const log = []; let checks = 0, fails = 0;
function S(m) { log.push(m); console.log(m); }
function check(name, ok, detail) { checks++; if (!ok) fails++; S('§W-GO-THERE ' + name + ' ' + (ok ? 'PASS' : 'FAIL') + (detail ? ' — ' + detail : '')); return ok; }
const load = (src) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console: { log() {} } }); return m.exports; };
const mutate = (src, from, to) => { if (src.indexOf(from) < 0) throw new Error('red control: snippet not found: ' + from); return src.replace(from, to); };

// ───────────────────────────────────────────────────────── PART 1: node ─────────────────────────────────────────────────────────
// The room: x 0..10, y 0..6, centre (5,3). West door W=(0,3): forward = (1,0), LEFT = up x f = (0,1) = north. East door E=(10,3): forward = (-1,0), LEFT = (0,-1) = south.
const RECT = [{ x0: 0, x1: 10, y0: 0, y1: 6 }];
const LV2 = [{ storey: 'Level 1', floorZ: 0 }, { storey: 'Level 2', floorZ: 3 }];
function room(extra) { return Object.assign({ guid: 'R1', storey: 'Level 1', cx: 5, cy: 3, cz: 1.2, rects: RECT }, extra || {}); }
function model(o) { return Object.assign({ levels: LV2, rooms: [room()], doorsOf: () => [{ guid: 'dW', name: 'W-door', x: 0, y: 3 }], roomName: () => ({ number: '101', kind: 'Office' }), namedNear: () => [] }, o || {}); }
function nodeCases(GT, tag) {
  const out = {};
  const d = (p, m) => GT.describePlace(p, m);
  // N1: P=(5,5,1). From W: ahead = (5-0)*1 + (5-3)*0 = 5; left = 5*0 + 2*1 = +2 -> 2 m to the LEFT.  From E: f=(-1,0): ahead = (5-10)*(-1) + 0 = 5; left = (5-10)*0 + (5-3)*(-1) = -2 -> 2 m to the RIGHT.
  const w = d({ x: 5, y: 5, z: 1 }, model()), e = d({ x: 5, y: 5, z: 1 }, model({ doorsOf: () => [{ guid: 'dE', name: 'E-door', x: 10, y: 3 }] }));
  out.N1 = w.ahead_m === 5 && w.side === 'left' && w.side_m === 2 && e.ahead_m === 5 && e.side === 'right' && e.side_m === 2 &&
    w.text === 'Level 1 · Office 101 · enter by door W-door · 5 m ahead, 2 m to the left' && e.text === 'Level 1 · Office 101 · enter by door E-door · 5 m ahead, 2 m to the right';
  out.N1d = 'west: ' + w.text + ' | east: ' + e.text;
  // N2: P=(4,3,1) is on the axis: ahead 4, left 0 -> side null
  const ax = d({ x: 4, y: 3, z: 1 }, model());
  out.N2 = ax.side === null && ax.side_m === 0 && ax.ahead_m === 4 && !/left|right/.test(ax.text) && ax.text.endsWith('4 m ahead');
  out.N2d = ax.text;
  // N3: rounding. ahead 5.24 -> 5, 5.26 -> 5.5; left 0.24 -> null, 0.26 -> 0.5 left, 2.74 -> 2.5, 2.76 -> 3; ahead -0.6 (a point 0.6 m behind the door line, x=-0.6) -> 0.5 behind  (the room's rect is widened to hold it)
  const wide = model({ rooms: [room({ rects: [{ x0: -1, x1: 10, y0: 0, y1: 6 }] })] });
  const r1 = d({ x: 5.24, y: 3, z: 1 }, wide), r2 = d({ x: 5.26, y: 3, z: 1 }, wide), r3 = d({ x: 3, y: 3.24, z: 1 }, wide), r4 = d({ x: 3, y: 3.26, z: 1 }, wide),
    r5 = d({ x: 3, y: 5.74, z: 1 }, wide), r6 = d({ x: 3, y: 5.76, z: 1 }, wide), r7 = d({ x: -0.6, y: 3, z: 1 }, wide);
  out.N3 = r1.ahead_m === 5 && r2.ahead_m === 5.5 && r3.side === null && r4.side === 'left' && r4.side_m === 0.5 && r5.side_m === 2.5 && r6.side_m === 3 && r7.ahead_m === -0.5 && /0\.5 m behind the door/.test(r7.text);
  out.N3d = [r1.ahead_m, r2.ahead_m, r3.side + '/' + r3.side_m, r4.side + '/' + r4.side_m, r5.side_m, r6.side_m, r7.ahead_m].join(',') + ' | ' + r7.text;
  // N4: two floors, one plan: Level 1 room R1 (floor 0) and Level 2 room R2 (floor 3), the same rectangle. z=1 -> R1; z=4 -> R2; z=-0.5 -> below the lowest floor -> Level 1, flagged; 'Unknown' at floorZ 2 is no floor
  const two = model({ rooms: [room(), room({ guid: 'R2', storey: 'Level 2', cz: 4.2 })], roomName: (g) => ({ number: g === 'R1' ? '101' : '201', kind: null }),
    levels: [{ storey: 'Level 1', floorZ: 0 }, { storey: 'Unknown', floorZ: 2 }, { storey: 'Level 2', floorZ: 3 }] });
  const a1 = d({ x: 5, y: 3, z: 1 }, two), a2 = d({ x: 5, y: 3, z: 4 }, two), a3 = d({ x: 5, y: 3, z: 2.5 }, two), a4 = d({ x: 5, y: 3, z: -0.5 }, two);
  out.N4 = a1.storey === 'Level 1' && a1.room_guid === 'R1' && a2.storey === 'Level 2' && a2.room_guid === 'R2' && a3.storey === 'Level 1' && a4.storey === 'Level 1' && a4.below_floor === true && a1.below_floor === false;
  out.N4d = [a1.storey + '/' + a1.room_guid, a2.storey + '/' + a2.room_guid, 'z2.5->' + a3.storey, 'z-0.5->' + a4.storey + ' below=' + a4.below_floor].join(' ; ');
  // N4b: the floors rule names the wrong storey (floors measured from the lowest ELEMENT of each storey: here 'Upper' reads 0.4 while its rooms stand at 3): a room that holds (x,y) and whose own
  //   height range 2..4.5 holds z=3 -> the room's storey 'Upper' is reported, not the floors rule's; a point outside the room's height range gets no room from this pass
  const msy = model({ levels: [{ storey: 'Lower', floorZ: -1 }, { storey: 'Upper', floorZ: 0.4 }], rooms: [room({ guid: 'RU', storey: 'Upper', cz: 3.2, z0: 2, z1: 4.5 })], roomName: () => ({ number: '301', kind: null }) });
  const b1 = d({ x: 5, y: 3, z: 3 }, msy), b2 = d({ x: 5, y: 3, z: 1.9 }, msy);   // z=3: the floors rule says Upper too (0.4 <= 3) -> found by the first pass; use floors where Upper is above z
  const msy2 = model({ levels: [{ storey: 'Lower', floorZ: -1 }, { storey: 'Upper', floorZ: 5 }], rooms: [room({ guid: 'RU', storey: 'Upper', cz: 3.2, z0: 2, z1: 4.5 })], roomName: () => ({ number: '301', kind: null }) });
  const b3 = d({ x: 5, y: 3, z: 3 }, msy2), b4 = d({ x: 5, y: 3, z: 1.9 }, msy2);   // floors rule: Lower (Upper's floor 5 > 3); the room's own range holds z=3 -> room Upper; z=1.9 is below its range -> no room
  out.N4b = b1.room_guid === 'RU' && !b1.storey_from && b3.room_guid === 'RU' && b3.storey === 'Upper' && b3.storey_from === 'room' && b3.floorZ === 2 && b4.level !== 'room' && b4.storey === 'Lower';
  out.N4bd = 'floors-agree: ' + b1.storey + '/' + b1.room_guid + ' ; floors-wrong: ' + b3.storey + ' from=' + b3.storey_from + ' room=' + b3.room_guid + ' ; below range: ' + b4.level + '/' + b4.storey;
  // N5: names. unnamed door of 3 -> "door 2 of 3" (ranks by guid: dA dB dC; the nearest to P=(5,5) is dB at (5,6)); unnamed room; no door; tie -> smaller guid
  const three = [{ guid: 'dC', name: null, x: 0, y: 3 }, { guid: 'dB', name: null, x: 5, y: 6 }, { guid: 'dA', name: 'Named', x: 10, y: 3 }];
  const n1 = d({ x: 5, y: 5, z: 1 }, model({ doorsOf: () => three, roomName: () => null }));
  out.N5a = n1.door === null && n1.door_n === 2 && n1.door_total === 3 && n1.room === null && n1.room_named === false && /a room with no name/.test(n1.text) && /enter by door 2 of 3/.test(n1.text) && !/Named/.test(n1.text);
  const n2 = d({ x: 5, y: 5, z: 1 }, model({ doorsOf: () => [] }));
  out.N5b = n2.door_guid === null && n2.ahead_m === null && /no door known for this room/.test(n2.text);
  const n3 = d({ x: 5, y: 3, z: 1 }, model({ doorsOf: () => [{ guid: 'dZ', name: 'Z', x: 0, y: 3 }, { guid: 'dA', name: 'A', x: 10, y: 3 }] }));   // both 5 m away: the smaller guid (dA)
  out.N5c = n3.door_guid === 'dA' && /enter by door A /.test(n3.text);
  out.N5d = n1.text + ' | ' + n2.text + ' | tie->' + n3.door_guid;
  // N6: fallbacks. no rooms: nearest named element within the storey height (the gap of the two levels = 3 m); an element 1.25 m away reads 1 m or 1.5 m (0.5 rounding), an element 3.5 m away is outside
  const box = (x0, x1, y0, y1, z0, z1) => ({ x0, x1, y0, y1, z0, z1 });
  const nm = (p, r) => [{ guid: 'e1', name: 'Fire door', box: box(6.25, 6.5, 2, 4, 0, 2) }, { guid: 'e2', name: 'Far column', box: box(8.5, 9, 2, 4, 0, 3) }, { guid: 'e3', name: '  ', box: box(5, 5.1, 3, 3.1, 1, 1.1) }];
  const f1 = d({ x: 5, y: 3, z: 1 }, model({ rooms: [], namedNear: nm }));   // box e1 starts at x=6.25: 1.25 m -> round05 = 1.5 (Math.round(2.5)=3 -> 1.5); e3 has no name (blank) and is skipped though it is nearer (0 m)
  out.N6a = f1.level === 'near' && f1.near === 'Fire door' && f1.near_m === 1.5 && f1.radius_m === 3 && f1.text === 'Level 1 · near Fire door, 1.5 m away';
  const f2 = d({ x: 5, y: 3, z: 1 }, model({ rooms: [], namedNear: () => [{ guid: 'e2', name: 'Far column', box: box(8.6, 9, 2, 4, 0, 3) }] }));   // 3.6 m > 3 m
  out.N6b = f2.level === 'storey' && f2.near === null && f2.text === 'Level 1 · no room or named element nearby';
  const f3 = d({ x: 5, y: 3, z: 1 }, model({ rooms: [], levels: [] }));
  out.N6c = f3.level === 'none' && f3.storey === null && /names no level/.test(f3.text);
  const f4 = d({ x: 5, y: 3, z: 1 }, model({ rooms: [], levels: [{ storey: 'Level 1', floorZ: 0 }], namedNear: nm }));   // one level: no storey height -> no radius -> no 'near'
  out.N6d = f4.level === 'storey' && f4.radius_m === null;
  const f5 = d({ x: 5, y: 3, z: 1 }, model({ rooms: [], namedNear: () => [{ guid: 'e4', name: 'Slab', box: box(0, 10, 0, 6, 0.5, 1.5) }] }));   // the point is inside the element: "at Slab"
  out.N6e = f5.level === 'near' && f5.near_m === 0 && f5.text === 'Level 1 · at Slab';
  // two boxes both hold the point (distance 0): the one whose centre is nearer wins (Big slab centre (5,3,1.5) is 0.5 m away, Small box centre (5,3,1) is 0 m), whatever their guids
  const f6 = d({ x: 5, y: 3, z: 1 }, model({ rooms: [], namedNear: () => [{ guid: 'a-big', name: 'Big slab', box: box(0, 10, 0, 6, 0, 3) }, { guid: 'z-small', name: 'Small box', box: box(4.5, 5.5, 2.5, 3.5, 0.5, 1.5) }] }));
  out.N6f = f6.near === 'Small box' && f6.text === 'Level 1 \u00b7 at Small box';
  out.N6d_ = [f1.text, f2.text, f3.text, 'one-level radius=' + f4.radius_m, f5.text].join(' | ');
  // N7: the door sits at the room centre: no direction
  const c0 = d({ x: 6, y: 3, z: 1 }, model({ doorsOf: () => [{ guid: 'dM', name: 'Mid', x: 5, y: 3 }] }));
  out.N7 = c0.door === 'Mid' && c0.ahead_m === null && c0.side === null && /enter by door Mid$/.test(c0.text);
  out.N7d = c0.text;
  return out;
}

// N8 (WO-51): rooms R1 (the clash's, Level 2) -E1- R2 -E2- stair upper SU -E3- stair lower SL -E2- lobby R0 (Level 1) -E4- EXIT::dA 'Front door' (walk 5 m); R0 -E4- EXIT::dB 'Back door' walk 200 m, though
//   dB stands 5 m from R1 in PLAN (a plan-nearest rule would pick it). Walk from R1: R1->R2 = |(5,3)-(15,3)| = 10 (E1 weighs centre to centre), +5 +6 +5 to R0, +5 to dA = 31  <  via dB 10+5+6+5+200 = 226.
//   So: entrance = dA; the line = dA(30,3,0) R0(25,3,0) SL(20,3,0) SU(20,5,3) R2(15,3,3), the room's centre dropped, then the room door (10,3) and the clash (7,4), both at R1's walkZ 3; storeys Level 1 -> Level 2;
//   rooms on the route R0 R2 R1 = 3; length = 5 + 5 + hypot(0,2,3) + hypot(5,2,0) + 5 + hypot(3,1) = 15 + 3.6056 + 5.3852 + 3.1623 = 27.153 m.
function routeCase(GT) {
  const RG = require(path.join(ROOT, 'common', 'room_graph.js'));
  const _log = console.log; console.log = () => {};   // room_graph.js prints its own §PATH_LEGAL line; not this witness's
  try {
    const nd = (guid, kind, storey, cx, cy, z, name) => ({ guid, kind, name: name || guid, storey, cx, cy, cz: z, walkZ: z });
    const nodes = { R1: nd('R1', 'room', 'Level 2', 5, 3, 3), R2: nd('R2', 'room', 'Level 2', 15, 3, 3), SU: nd('SU', 'stairwp', 'Level 2', 20, 5, 3), SL: nd('SL', 'stairwp', 'Level 1', 20, 3, 0),
      R0: nd('R0', 'room', 'Level 1', 25, 3, 0), 'EXIT::dA': nd('EXIT::dA', 'exit', 'Level 1', 30, 3, 0, 'Front door'), 'EXIT::dB': nd('EXIT::dB', 'exit', 'Level 1', 0, 0, 0, 'Back door') };
    const edges = [{ a: 'R1', b: 'R2', kind: 'E1', doorGuid: 'd12', doorName: 'Door 12' }, { a: 'R2', b: 'SU', kind: 'E2', w: 5 }, { a: 'SU', b: 'SL', kind: 'E3', w: 6 }, { a: 'SL', b: 'R0', kind: 'E2', w: 5 },
      { a: 'R0', b: 'EXIT::dA', kind: 'E4', w: 5, doorGuid: 'dA' }, { a: 'R0', b: 'EXIT::dB', kind: 'E4', w: 200, doorGuid: 'dB' }];
    const graph = { nodes: [nodes.R1, nodes.R2, nodes.R0], nodesByGuid: nodes, edges };
    const r = { room_guid: 'R1', point: { x: 7, y: 4, z: 3.6 }, door_x: 10, door_y: 3, door_guid: 'd12', door: 'Door 12', floorZ: 3, storey: 'Level 2' };
    const e = GT.entranceRoute(RG, graph, r);
    const want = [[30, 3, 0], [25, 3, 0], [20, 3, 0], [20, 5, 3], [15, 3, 3], [10, 3, 3], [7, 4, 3]];
    const ptsOk = !!e.ok && e.points.length === want.length && e.points.every((p, i) => Math.abs(p.x - want[i][0]) < 1e-9 && Math.abs(p.y - want[i][1]) < 1e-9 && Math.abs(p.z - want[i][2]) < 1e-9);
    const line = GT.routeLogLine(e, 7, r), lenOk = !!e.ok && Math.abs(e.length_m - 27.153) < 0.001;
    const noRoom = GT.entranceRoute(RG, graph, Object.assign({}, r, { room_guid: null })), noExit = GT.entranceRoute(RG, { nodes: graph.nodes, nodesByGuid: Object.fromEntries(Object.entries(nodes).filter(([k]) => !/^EXIT::/.test(k))), edges: edges.slice(0, 4) }, r);
    const ok = ptsOk && lenOk && e.entrance_guid === 'EXIT::dA' && e.path[0] === 'EXIT::dA' && e.path[e.path.length - 1] === 'R1' && e.rooms_on_route === 3 && e.markers.length === 3 &&
      line === '§GO_THERE_ROUTE from=entrance entrance_door=Front door rooms_on_route=3 storeys=Level 1\u2192Level 2 length_m=27.2 meshes=7' &&
      !noRoom.ok && noRoom.why === 'no-room' && !noExit.ok && noExit.why === 'no-route' && GT.routeLogLine(noExit, 4, r) === '§GO_THERE_ROUTE from=room-door why=no-route door=Door 12 meshes=4';
    return { ok, d: line + ' | points ' + JSON.stringify((e.points || []).map(p => [p.x, p.y, p.z])) + ' | path ' + JSON.stringify(e.path) + ' | length ' + (e.length_m && e.length_m.toFixed(3)) + ' | no room -> ' + noRoom.why + ' | no exit -> ' + noExit.why + ' ' + GT.routeLogLine(noExit, 4, r) };
  } catch (err) { return { ok: false, d: 'threw: ' + err.message }; } finally { console.log = _log; }
}

(async () => {
  S('── PART 1: the pure function in node ──');
  const GT = load(SRC);
  const N = nodeCases(GT);
  [['N1', 'mirrored doors: left from the west door, right from the east door', 'N1d'], ['N2', 'a point on the door axis: side null', 'N2d'], ['N3', 'rounding to 0.5 m and the behind-the-door line', 'N3d'],
    ['N4', 'two storeys: z picks the floor and that floor\'s room; below the lowest floor flagged; Unknown is no floor', 'N4d'], ['N4b', 'the floors rule names the wrong storey: the room\'s own storey wins, only inside the room\'s own height range', 'N4bd'], ['N5a', 'unnamed door "door 2 of 3", unnamed room, named door never mixed in', 'N5d'],
    ['N5b', 'a room with no door says so', 'N5d'], ['N5c', 'two doors the same distance: the smaller guid', 'N5d'], ['N6a', 'no room: the nearest NAMED element within the storey height (blank names skipped)', 'N6d_'],
    ['N6b', 'nothing within the storey height: level storey', 'N6d_'], ['N6c', 'no level at all: level none', 'N6d_'], ['N6d', 'one level only: no storey height, no near', 'N6d_'], ['N6e', 'the point inside a named element: "at"', 'N6d_'], ['N6f', 'two boxes hold the point: the nearer centre wins, not the smaller guid', 'N6d_'],
    ['N7', 'door at the room centre: no frame', 'N7d']].forEach(([k, what, dk]) => check(k + ' ' + what, N[k] === true, N[dk]));

  // N8 (WO-51) the way in, over the REAL room_graph.js (escapeRoute + shortestPath) on a tiny graph whose numbers are set here
  const N8 = routeCase(GT); check('N8 (WO-51) the way in: the route STARTS at the exterior door with the shortest WALK (not the nearest in plan), crosses the stair, ENDS room door -> clash; no room / no exit -> named', N8.ok, N8.d);

  // red controls (node)
  const redFrame = load(mutate(SRC, 'dx * (-fy) + dy * fx', 'dx * fy + dy * (-fx)'));
  const NR1 = nodeCases(redFrame); const r1 = NR1.N1 === false;
  S('§W-GO-THERE RED R1 frame flipped (left <-> right) -> N1 ' + (r1 ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + NR1.N1d);
  const redStorey = load(mutate(SRC, 'if (l.floorZ <= z) pick = l;', 'pick = l;'));
  const NR2 = nodeCases(redStorey); const r2 = NR2.N4 === false;
  S('§W-GO-THERE RED R2 storey test removed -> N4 ' + (r2 ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + NR2.N4d);
  const NR4 = routeCase(load(mutate(SRC, 'var pts = poly.slice().reverse()', 'var pts = poly.slice()'))); const r4 = NR4.ok === false;
  S('§W-GO-THERE RED R4 (WO-51) the reversal removed (the line runs room -> exit) -> N8 ' + (r4 ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + NR4.d);

  // ───────────────────────────────────────────────── PART 2: headless phone on Duplex ─────────────────────────────────────────────────
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
  let MUT = null;
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/viewer/viewer.html';
    fs.readFile(path.join(ROOT, p), (e, buf) => {
      if (e) { res.writeHead(404); res.end('404 ' + p); return; }
      let body = buf; if (MUT && p === '/viewer/' + MUT.file) body = Buffer.from(mutate(buf.toString('utf8'), MUT.from, MUT.to));
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body);
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };
  const DESK = { viewport: { width: 1600, height: 900 } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function open(opts, hash) {
    const ctx = await browser.newContext(opts), page = await ctx.newPage(), cons = [], reqs = [], errs = [];
    page.on('console', m => cons.push(m.text())); page.on('request', r => reqs.push(r.url())); page.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
    await page.goto(base + '/viewer/viewer.html?db=buildings/Duplex_extracted.db' + (hash || ''), { waitUntil: 'domcontentloaded' });
    let ready = false;
    for (let i = 0; i < 150 && !ready; i++) { await page.waitForTimeout(1000);
      ready = await page.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && window._mainPillActions && window._mainPillActions.length && APP.sheets && APP.lazy)).catch(() => false); }
    if (ready) await page.waitForTimeout(1500);
    return { ctx, page, cons, reqs, errs, ready };
  }
  async function allClashes(page) {   // every clash of the model: the matrix's pairs, each pair's list (the same rows the clash view flies to)
    await page.evaluate(() => window._shortcuts.c());
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!(APP._clashMatrixDiv && APP._clashMatrixDiv.querySelector('[data-pair]')))); i++) await page.waitForTimeout(250);
    await page.waitForTimeout(3000);
    const pairs = await page.evaluate(() => [...APP._clashMatrixDiv.querySelectorAll('[data-pair]')].map(c => c.getAttribute('data-pair')));
    const all = [];
    for (const pk of pairs) {
      if (!(await page.evaluate(() => !!APP._clashMatrixDiv))) { await page.evaluate(() => window._shortcuts.c()); await page.waitForTimeout(3500); }
      await page.evaluate(k => { APP._clashMatrixDiv.querySelector('[data-pair="' + k + '"]').click(); }, pk);
      for (let i = 0; i < 40; i++) { await page.waitForTimeout(300); if (await page.evaluate(() => !!(APP._clashListDiv && APP._clashListDiv.querySelector('[data-clash-idx]')))) break; }
      await page.waitForTimeout(300);
      (await page.evaluate(() => (APP._currentClashes || []).map(c => c.slice(0, 9)))).forEach(c => all.push({ pair: pk, c }));
      await page.evaluate(() => APP._dismissClashes(true));
    }
    return { pairs, all };
  }
  // the independent computation, from the model's rows (SQL here; the room graph is asked only for WHICH doors belong to a room and where they stand)
  const INDEP = async (page, list) => page.evaluate(async (list) => {
    await APP.lazy('gothere'); await APP.loadNavigate(); await APP.ensureRooms({}); const g = APP.getRoomGraph();
    const q = (s, a) => APP.dbQuery(s, a || []);
    const floors = q("SELECT storey, MIN(center_z) FROM elements_meta JOIN element_transforms USING(guid) WHERE storey IS NOT NULL AND storey <> '' AND lower(storey) <> 'unknown' GROUP BY storey ORDER BY 2");
    const spaces = q("SELECT s.guid, s.name, s.object_type, p.name, s.center_x, s.center_y, s.size_x, s.size_y, s.center_z, s.size_z FROM spatial_structure s LEFT JOIN spatial_structure p ON p.guid = s.parent_guid WHERE s.type='IfcSpace' AND s.center_x IS NOT NULL");
    const out = [];
    for (const it of list) {
      const t = q('SELECT center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms WHERE guid IN (?, ?)', [it.c[0], it.c[1]]);
      const lo = k => Math.max(t[0][k] - t[0][3 + k] / 2, t[1][k] - t[1][3 + k] / 2), hi = k => Math.min(t[0][k] + t[0][3 + k] / 2, t[1][k] + t[1][3 + k] / 2);
      const P = (lo(0) < hi(0) && lo(1) < hi(1) && lo(2) < hi(2)) ? { x: (lo(0) + hi(0)) / 2, y: (lo(1) + hi(1)) / 2, z: (lo(2) + hi(2)) / 2 } : { x: (t[0][0] + t[1][0]) / 2, y: (t[0][1] + t[1][1]) / 2, z: (t[0][2] + t[1][2]) / 2 };
      let storey = null; for (const f of floors) if (f[1] <= P.z) storey = f[0]; if (storey == null && floors.length) storey = floors[0][0];
      const held = spaces.filter(s => s[3] === storey && Math.abs(P.x - s[4]) <= s[6] / 2 && Math.abs(P.y - s[5]) <= s[7] / 2).sort((a, b) => a[6] * a[7] - b[6] * b[7] || (a[0] < b[0] ? -1 : 1));
      const r = { pair: it.pair, guids: it.c.slice(0, 2), P, storey, level: 'storey' };
      let rm = held[0];
      if (!rm) { const alt = spaces.filter(s => s[9] != null && P.z >= s[8] - s[9] / 2 && P.z <= s[8] + s[9] / 2 && Math.abs(P.x - s[4]) <= s[6] / 2 && Math.abs(P.y - s[5]) <= s[7] / 2)
        .sort((a, b) => Math.abs(a[8] - P.z) - Math.abs(b[8] - P.z) || (a[0] < b[0] ? -1 : 1)); if (alt.length) { rm = alt[0]; r.storey = rm[3]; r.storey_from = 'room'; } }
      if (rm) {
        r.level = 'room'; r.room_guid = rm[0];
        r.room = rm[2] && rm[1] ? rm[2] + ' ' + rm[1] : rm[2] || (rm[1] ? 'room ' + rm[1] : null);
        const seen = {}, doors = [];
        g.edges.forEach(e => { if (!e.doorGuid || (e.a !== rm[0] && e.b !== rm[0]) || seen[e.doorGuid]) return; let n = g.nodesByGuid[e.doorGuid]; if (!n) { const o = g.nodesByGuid[e.a === rm[0] ? e.b : e.a]; if (o && o.kind === 'exit') n = o; } if (!n) return; seen[e.doorGuid] = 1; doors.push({ guid: e.doorGuid, raw: e.doorName || n.name || '', x: n.cx, y: n.cy }); });
        doors.sort((a, b) => a.guid < b.guid ? -1 : 1);
        if (doors.length) {
          let best = null, bd = 1e18; doors.forEach(d => { const dd = Math.hypot(d.x - P.x, d.y - P.y); if (dd < bd) { bd = dd; best = d; } });
          const nm = d => d.raw ? APP.friendlyName(d.raw, 'IfcDoor') : null; const names = doors.map(nm), cnt = {}; names.forEach(n => { if (n) cnt[n] = (cnt[n] || 0) + 1; });
          let dn = nm(best); if (dn && cnt[dn] > 1) dn = best.raw;
          const fx = rm[4] - best.x, fy = rm[5] - best.y, L = Math.hypot(fx, fy), ux = fx / L, uy = fy / L, vx = P.x - best.x, vy = P.y - best.y;
          const ahead = vx * ux + vy * uy, left = ux * vy - uy * vx;   // the CROSS product (the module uses the dot with (-fy, fx))
          const rr = v => { const a = Math.round(Math.abs(v) * 2) / 2; return v < 0 && a ? -a : a; };
          r.door = dn; r.door_n = doors.indexOf(best) + 1; r.door_total = doors.length; r.ahead_m = rr(ahead); r.side_m = rr(Math.abs(left)); r.side = r.side_m >= 0.5 ? (left > 0 ? 'left' : 'right') : null; r.ahead_raw = ahead; r.left_raw = left;
        } else r.nodoor = true;
      }
      out.push(r);
    }
    return out;
  }, list);
  const fmtM = m => (m % 1 === 0) ? String(m) : m.toFixed(1);
  function indepText(r, near) {   // the English sentence from the independent numbers
    const parts = []; if (r.storey != null) parts.push(r.storey);
    if (r.level === 'room') {
      parts.push(r.room != null ? r.room : 'a room with no name');
      if (r.nodoor) parts.push('no door known for this room');
      else {
        parts.push(r.door ? 'enter by door ' + r.door : 'enter by door ' + r.door_n + ' of ' + r.door_total);
        const bits = []; if (r.ahead_m > 0) bits.push(fmtM(r.ahead_m) + ' m ahead'); else if (r.ahead_m < 0) bits.push(fmtM(-r.ahead_m) + ' m behind the door');
        if (r.side) bits.push(fmtM(r.side_m) + ' m to the ' + r.side); parts.push(bits.length ? bits.join(', ') : 'right at the door');
      }
    } else if (near) parts.push(near.m > 0 ? 'near ' + near.name + ', ' + fmtM(near.m) + ' m away' : 'at ' + near.name); else parts.push('no room or named element nearby');
    return parts.join(' · ');
  }

  S('\n── PART 2: Duplex on the phone profile ──');
  const P0 = await open(PHONE, '');
  if (!P0.ready) { S('§W-GO-THERE ABORT model never ready ' + P0.errs.join(' | ')); fs.writeFileSync(path.join(__dirname, 'witness_go_there.log'), log.join('\n') + '\n'); process.exit(1); }
  // P2 (boot half): nothing of Go there at boot
  const bootGo = P0.reqs.filter(u => /\/go_there\.js/.test(u)), bootNav = P0.reqs.filter(u => /\/(navigate[a-z_]*|nf_[a-z_]+)\.js|room_graph\.js/.test(u));
  check('P2a boot requests no go_there.js (requests=' + P0.reqs.length + ')', bootGo.length === 0 && !(await P0.page.evaluate(() => !!(window.GoThere || window.setupGoThere))), 'go_there=' + bootGo.length + ' navigate_stack=' + bootNav.length);
  const swList = fs.readFileSync(path.join(ROOT, 'viewer', 'sw.js'), 'utf8'), mods = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'modules.json'), 'utf8')), html = fs.readFileSync(path.join(ROOT, 'viewer', 'viewer.html'), 'utf8');
  const me = (mods.modules || mods)['viewer/go_there.js'];
  check('P2b go_there.js is a lazy module (not a boot tag, not phone:false), has one APP.lazy row', !!me && me.load === 'lazy' && me.phone !== false && !/<script[^>]+go_there\.js/.test(html) && /gothere:\s*\{\s*src:\s*\['go_there\.js\?v=[0-9a-f]{8}'\]/.test(fs.readFileSync(path.join(ROOT, 'viewer', 'main.js'), 'utf8')), JSON.stringify(me));

  const { pairs, all } = await allClashes(P0.page);
  S('§W-GO-THERE FIXTURE pairs=' + pairs.join(',') + ' clashes=' + all.length + ' (every row of every pair list of the open Duplex)');
  const ind = await INDEP(P0.page, all);
  // the page's descriptions, one per clash, through the function the button calls
  const got = await P0.page.evaluate(async (list) => { const o = []; for (const it of list) { const r = await APP.describeClashPlace(it.c); o.push(r); } return o; }, all);
  const gl = P0.cons.filter(t => /^§GO_THERE level=/.test(t));
  S('§W-GO-THERE SAMPLE_LOGS ' + gl.slice(0, 3).join(' || '));
  // near: the independent nearest NAMED element (any class, the pair excluded) within the median floor gap — only for the clashes outside every room
  const near = await P0.page.evaluate(async (args) => {
    const [list, ind] = args; const q = (s, a) => APP.dbQuery(s, a || []);
    const fl = q("SELECT storey, MIN(center_z) FROM elements_meta JOIN element_transforms USING(guid) WHERE storey IS NOT NULL AND storey <> '' AND lower(storey) <> 'unknown' GROUP BY storey ORDER BY 2").map(r => r[1]);
    const gaps = fl.slice(1).map((v, i) => v - fl[i]).sort((a, b) => a - b), H = gaps.length % 2 ? gaps[(gaps.length - 1) / 2] : (gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2;
    const out = {};
    ind.forEach((r, i) => { if (r.level !== 'storey') return;
      const rows = q("SELECT m.guid, m.element_name, m.ifc_class, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.element_name IS NOT NULL AND m.element_name <> '' AND m.guid NOT IN (?, ?)", r.guids);
      let best = null, bd = 1e18, bdc = 1e18;
      rows.forEach(e => { const dx = Math.max(e[3] - e[6] / 2 - r.P.x, 0, r.P.x - e[3] - e[6] / 2), dy = Math.max(e[4] - e[7] / 2 - r.P.y, 0, r.P.y - e[4] - e[7] / 2), dz = Math.max(e[5] - e[8] / 2 - r.P.z, 0, r.P.z - e[5] - e[8] / 2);
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz), dc = Math.hypot(e[3] - r.P.x, e[4] - r.P.y, e[5] - r.P.z);
        if (d <= H && (!best || d < bd || (d === bd && (dc < bdc || (dc === bdc && e[0] < best[0]))))) { bd = d; bdc = dc; best = e; } });
      out[i] = best ? { name: APP.friendlyName(best[1], best[2]), m: (b => Math.round(b * 2) / 2)(bd), H } : { H };
    });
    return out; }, [all, ind]);
  let agree = 0, bad = [], byLevel = { room: 0, near: 0, storey: 0, none: 0 }, roomStoreys = {};
  ind.forEach((r, i) => {
    const g = got[i]; if (!g) { bad.push('#' + i + ' no description'); return; }
    const nr = near[i] && near[i].name ? near[i] : null; let ilevel = r.level === 'room' ? 'room' : (nr ? 'near' : 'storey');
    const txt = indepText(r, nr);
    const same = g.level === ilevel && g.storey === r.storey && (ilevel !== 'room' || (g.room_guid === r.room_guid && (g.door || null) === (r.door || null) && (g.ahead_m == null ? null : g.ahead_m) === (r.ahead_m == null ? null : r.ahead_m) && (g.side || null) === (r.side || null) && (g.side_m == null ? null : g.side_m) === (r.side_m == null ? null : r.side_m))) && g.text === txt;
    byLevel[g.level] = (byLevel[g.level] || 0) + 1; if (g.level === 'room') roomStoreys[g.storey] = (roomStoreys[g.storey] || 0) + 1;
    if (same) agree++; else if (bad.length < 6) bad.push('#' + i + ' got=[' + g.level + '] ' + g.text + '  vs  indep=[' + ilevel + '] ' + txt);
  });
  check('P1 every clash: the page\'s description = the independent one (' + agree + '/' + ind.length + ')', agree === ind.length && ind.length > 0, 'by level ' + JSON.stringify(byLevel) + ' room clashes per storey ' + JSON.stringify(roomStoreys) + (bad.length ? ' MISMATCH: ' + bad.join(' ## ') : ''));
  const popOk = byLevel.room >= 3 && Object.keys(roomStoreys).length >= 2 && byLevel.near >= 1;
  check('P1b the population is not vacuous (≥ 3 in rooms on ≥ 2 storeys, ≥ 1 level near)', popOk, JSON.stringify(byLevel) + ' storeys=' + Object.keys(roomStoreys).join('/'));
  // ≥ 3 real sentences with their §GO_THERE line, from different storeys / levels
  const picks = []; const seenK = {};
  got.forEach((g, i) => { const k = g.level + '|' + g.storey; if (!seenK[k] && picks.length < 5) { seenK[k] = 1; picks.push(i); } });
  picks.forEach(i => S('§W-GO-THERE SENTENCE clash#' + i + ' (' + all[i].pair + ' ' + all[i].c[6] + ' x ' + all[i].c[7] + ') -> ' + got[i].text + '   ' + gl[i]));
  const ahead = ind.filter(r => r.level === 'room'); const sideKinds = {}; ahead.forEach(r => { sideKinds[r.side || 'null'] = (sideKinds[r.side || 'null'] || 0) + 1; });
  S('§W-GO-THERE SIDES in the room sweep ' + JSON.stringify(sideKinds));
  // pick the landing clash: a room clash on Level 2 (else any room clash)
  const okRoute = g => g.level === 'room' && g.door_named && g.dist_door_m >= 1.5;   // >= 1.5 m: the drawer drops an end marker closer than 1 m to its neighbour (§DOT_DROP)
  const li = [got.findIndex(g => okRoute(g) && g.storey === 'Level 2'), got.findIndex(okRoute), got.findIndex(g => g.level === 'room')].find(i => i >= 0);
  const ni = got.findIndex(g => g.level === 'near');
  await P0.ctx.close();

  // P3: the real landing, on a fresh phone page: #clash=A~B&st=&cam=&tgt=&tol= (the link the share makes)
  const L = all[li].c, link = '#clash=' + L[0] + '~' + L[1] + '&st=' + encodeURIComponent(ind[li].storey) + '&tol=25';
  S('\n── P3: the #clash= landing ' + link.slice(0, 80) + '… ──');
  const P1 = await open(PHONE, link);
  await waitLine(P1.cons, /^§CLASH_DEEPLINK /, 40000);
  await sleep(2500);
  const btn = await P1.page.evaluate(() => { const b = document.getElementById('clash-gothere-btn'); if (!b) return null; const r = b.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const top = document.elementFromPoint(cx, cy); return { shown: b.offsetWidth > 0 && getComputedStyle(b).display !== 'none', l: r.left, t: r.top, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, onTop: top === b || b.contains(top), topId: top ? (top.id || top.tagName) : null, text: b.textContent }; });
  check('P3a landing shows the Go there button, inside the viewport, nothing on top of it', !!btn && btn.shown && btn.l >= 0 && btn.t >= 0 && btn.l + btn.w <= btn.vw && btn.t + btn.h <= btn.vh && btn.onTop && btn.h >= 44, JSON.stringify(btn));
  check('P2c still no go_there.js request after the landing (button shown, not pressed)', P1.reqs.filter(u => /\/go_there\.js/.test(u)).length === 0, 'requests=' + P1.reqs.length);
  const c0 = P1.cons.length;
  await P1.page.evaluate(() => document.getElementById('clash-gothere-btn').click());
  const gl1 = await waitLine(P1.cons, /^§GO_THERE level=/, 30000);
  await sleep(600);
  const sheet = await P1.page.evaluate(() => { const p = document.getElementById('gothere-panel'), t = document.getElementById('gothere-text'); if (!p || !t) return null;
    return { shown: p.offsetWidth > 0, text: t.textContent, font: parseFloat(getComputedStyle(t).fontSize), pop: p.matches(':popover-open'), bottom: Math.round(p.getBoundingClientRect().bottom), H: innerHeight, route: !!document.getElementById('gothere-route') }; });
  const sheetLines = P1.cons.slice(c0).filter(t => /^§SHEET_OPEN id=gothere-panel|^§LAZY name=gothere/.test(t));
  const expectedL = indepText(ind[li], null);
  check('P3b pressing it opens the sheet: text = the independent text, font ≥ 20 px, a bottom sheet in the top layer', !!sheet && sheet.shown && sheet.text === expectedL && sheet.font >= 20 && sheet.pop, JSON.stringify(sheet) + ' expected="' + expectedL + '" ' + sheetLines.join(' | '));
  check('P3c §GO_THERE level=room logged with the numbers', !!gl1 && /level=room /.test(gl1) && gl1.indexOf('ahead_m=' + ind[li].ahead_m) > 0 && gl1.indexOf('side_m=' + ind[li].side_m) > 0, gl1);
  check('P2d exactly one go_there.js request, after the press', P1.reqs.filter(u => /\/go_there\.js/.test(u)).length === 1, P1.reqs.filter(u => /\/go_there\.js/.test(u)).join(','));
  // P4: Show the way (WO-51: the route runs FROM THE ENTRANCE when the room graph reaches an exterior door; else today's door -> point line, the reason logged)
  const rs = await P1.page.evaluate(() => { const b = document.getElementById('gothere-route'); if (!b) return null; b.click();
    const out = []; APP.scene.traverse(o => { if (o.userData && o.userData._routeOwner === 'gothere') out.push(o); });
    const er = APP._goThereRoute || null, g = APP.getRoomGraph ? APP.getRoomGraph() : null, ex = er && er.ok && g ? g.nodesByGuid[er.entrance_guid] : null, rm = g ? g.nodesByGuid[APP._goThere.room_guid] : null;
    const d = document.getElementById('gothere-desc'), dr = d ? d.getBoundingClientRect() : null;
    return { n: out.length, lines: out.filter(o => o.type === 'Line').map(o => Array.from(o.geometry.attributes.position.array)), marks: out.filter(o => o.type !== 'Line').map(o => [o.position.x, o.position.y, o.position.z]),
      door: APP._goThere.door_x != null ? [APP._goThere.door_x, APP._goThere.door_y] : null, P: APP._goThere.point, floorZ: APP._goThere.floorZ, off: [APP.modelOffset.x, APP.modelOffset.y, APP.modelOffset.z],
      ok: !!(er && er.ok), exit: ex ? { kind: ex.kind, x: ex.cx, y: ex.cy, z: isFinite(ex.walkZ) ? ex.walkZ : ex.cz } : null, roomZ: rm && isFinite(rm.walkZ) ? rm.walkZ : null,
      desc: d ? { shown: getComputedStyle(d).display !== 'none', text: (d.querySelector('#gothere-desc-text') || {}).textContent, font: parseFloat(getComputedStyle(d).fontSize), l: dr.left, t: dr.top, r: dr.right, b: dr.bottom, vw: innerWidth, vh: innerHeight } : null,
      sheet: getComputedStyle(document.getElementById('gothere-panel')).display }; });
  let p4 = false, p4d = 'no route button';
  for (let i = 0; i < 25 && !P1.cons.slice(c0).some(t => /^§GO_THERE_ROUTE /.test(t)); i++) await sleep(200);
  const rl = P1.cons.slice(c0).find(t => /^§GO_THERE_ROUTE /.test(t)), dl = P1.cons.slice(c0).find(t => /^§GO_THERE_DESC shown=1 /.test(t));
  if (rs) {
    const T = (x, y, z) => [x - rs.off[0], z - rs.off[2] + 0.05, -(y - rs.off[1])];   // ifc -> three, + the drawer's 0.05 lift (computed here from the model offset)
    const near = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-4), ln = rs.lines[0] || [];
    if (rs.ok) {
      // from the entrance: the line STARTS at the graph's exit node (kind 'exit') and ENDS door -> point at the room's walking height; markers: entrance, door, point (a halo + a marker each)
      const z = rs.roomZ != null ? rs.roomZ : rs.floorZ, s0 = rs.exit ? T(rs.exit.x, rs.exit.y, rs.exit.z) : null, e0 = T(rs.door[0], rs.door[1], z), e1 = T(rs.P.x, rs.P.y, z), k = ln.length;
      const lineOk = rs.lines.length === 1 && k >= 9 && !!s0 && rs.exit.kind === 'exit' && near(ln.slice(0, 3), s0) && near(ln.slice(k - 6, k - 3), e0) && near(ln.slice(k - 3), e1);
      // §DOT_DROP (route_line.js) drops the FIRST marker when it is within 1 m of the next one (the entrance IS the room's door): then 4 marker meshes, else 6
      const dropFirst = !!s0 && Math.hypot(s0[0] - e0[0], s0[1] - e0[1], s0[2] - e0[2]) < 1.0, want = dropFirst ? [e0, e1] : [s0, e0, e1];
      const mk = rs.marks.length === want.length * 2 && want.every(e => e && rs.marks.filter(m => near(m, e)).length === 2);
      p4 = lineOk && mk && new RegExp('^§GO_THERE_ROUTE from=entrance entrance_door=.+ rooms_on_route=\\d+ storeys=.+\u2192.+ length_m=[\\d.]+ meshes=' + (1 + want.length * 2) + '$').test(rl || '');
      p4d = 'from=entrance: line ' + (lineOk ? 'exit -> ... -> door -> point (' + k / 3 + ' vertices)' : 'DIFFERS ' + JSON.stringify(ln).slice(0, 200)) + ', marker meshes ' + rs.marks.length + (mk ? ' (halo + marker at entrance, door, point)' : ' WRONG');
    } else {
      const e0 = T(rs.door[0], rs.door[1], rs.floorZ), e1 = T(rs.P.x, rs.P.y, rs.floorZ);
      const lineOk = rs.lines.length === 1 && ln.length === 6 && near(ln.slice(0, 3), e0) && near(ln.slice(3), e1);
      const mk = rs.marks.length === 4 && [e0, e1].every(e => rs.marks.filter(m => near(m, e)).length === 2);
      p4 = lineOk && mk && /^§GO_THERE_ROUTE from=room-door why=(no-route|no-room) /.test(rl || '');
      p4d = 'from=room-door: line ' + (lineOk ? 'door->point equal' : 'DIFFERS ' + JSON.stringify(ln)) + ', marker meshes ' + rs.marks.length + (mk ? ' (halo + marker at each end)' : ' WRONG') + ' meshes=' + rs.n;
    }
  }
  check('P4a Show the way draws ONE route with the existing drawer (owner gothere): from the entrance when the graph reaches an exterior door, else door -> point, the reason logged', p4, p4d + ' ' + (rl || ''));
  const ds = rs && rs.desc;
  check('P4c (WO-51) while the route is shown the sentence stays on screen in #gothere-desc (the same text, >= 16 px, inside the viewport; the sheet stepped aside), §GO_THERE_DESC shown=1 chars=<n>',
    !!ds && ds.shown && ds.text === (sheet && sheet.text) && ds.font >= 16 && ds.l >= 0 && ds.t >= 0 && ds.r <= ds.vw && ds.b <= ds.vh && rs.sheet === 'none' && dl === '§GO_THERE_DESC shown=1 chars=' + ((sheet && sheet.text) || '').length, JSON.stringify(ds) + ' ' + (dl || 'no §GO_THERE_DESC'));
  await P1.page.evaluate(() => { const x = document.getElementById('gothere-desc-close'); if (x) x.click(); });
  await sleep(500);
  const left = await P1.page.evaluate(() => { let n = 0; APP.scene.traverse(o => { if (o.userData && o.userData._routeOwner === 'gothere') n++; }); const d = document.getElementById('gothere-desc'); return { meshes: n, desc: d ? getComputedStyle(d).display : 'absent' }; });
  check('P4b closing the box removes the route and the box', left.meshes === 0 && left.desc === 'none', JSON.stringify(left) + ' ' + (P1.cons.slice(c0).find(t => /^§GO_THERE_DESC shown=0 /.test(t)) || ''));
  check('P3d no page errors on the landing run', P1.errs.length === 0, JSON.stringify(P1.errs));
  await P1.ctx.close();

  // P3e: the clash card path: a tapped list row (the pair list), the 'near' clash too
  S('\n── P3e: a tapped list row on the phone (a clash outside every room: level near) ──');
  const P2 = await open(PHONE, '');
  await P2.page.evaluate(() => window._shortcuts.c());
  for (let i = 0; i < 60 && !(await P2.page.evaluate(() => !!(APP._clashMatrixDiv && APP._clashMatrixDiv.querySelector('[data-pair]')))); i++) await P2.page.waitForTimeout(250);
  await P2.page.waitForTimeout(3000);
  const pairN = all[ni].pair;
  await P2.page.evaluate(k => APP._clashMatrixDiv.querySelector('[data-pair="' + k + '"]').click(), pairN);
  for (let i = 0; i < 40 && !(await P2.page.evaluate(() => !!(APP._clashListDiv && APP._clashListDiv.querySelector('[data-clash-idx]')))); i++) await P2.page.waitForTimeout(300);
  await P2.page.waitForTimeout(500);
  const idxInList = await P2.page.evaluate(g => (APP._currentClashes || []).findIndex(c => c[0] === g[0] && c[1] === g[1]), all[ni].c);
  const rowPt = await P2.page.evaluate(i => { const e = APP._clashListDiv.querySelector('[data-clash-idx="' + i + '"]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [Math.round(r.left + Math.min(40, r.width / 2)), Math.round(r.top + r.height / 2)]; }, idxInList);
  let tapped = false;
  if (rowPt) { await P2.page.touchscreen.tap(rowPt[0], rowPt[1]); await P2.page.waitForTimeout(1500); tapped = true; }
  const b2 = await P2.page.evaluate(() => { const b = document.getElementById('clash-gothere-btn'); return b && b.offsetWidth > 0 && getComputedStyle(b).display !== 'none' ? { idx: APP._currentClashViewIdx } : null; });
  check('P3e the tapped list row shows the Go there button (the clash card path)', tapped && !!b2 && b2.idx === idxInList, JSON.stringify({ rowPt, idxInList, b2 }));
  // press it with a real tap: the list sheet (a top-layer popover) may be above it - the sheet manager replaces one sheet by the next
  const c2 = P2.cons.length;
  await P2.page.evaluate(() => document.getElementById('clash-gothere-btn').click());
  for (let i = 0; i < 150 && !P2.cons.slice(c2).some(t => /^§GO_THERE level=/.test(t)); i++) await sleep(200);
  await sleep(600);
  const s2 = await P2.page.evaluate(() => { const t = document.getElementById('gothere-text'); return t ? t.textContent : null; });
  const l2 = P2.cons.slice(c2).find(t => /^§GO_THERE level=/.test(t));
  const nearI = near[ni];
  const exp2 = indepText(ind[ni], nearI && nearI.name ? nearI : null);
  check('P3f the near level on a real clash: text = the independent text (nearest named element within the storey height)', s2 === exp2 && /level=near /.test(l2 || ''), 'text="' + s2 + '" expected="' + exp2 + '" ' + l2);
  await P2.ctx.close();

  // P5: desktop
  S('\n── P5: desktop ──');
  const D = await open(DESK, link);
  await waitLine(D.cons, /^§CLASH_DEEPLINK /, 40000); await sleep(2500);
  const db = await D.page.evaluate(() => { const b = document.getElementById('clash-gothere-btn'); return b ? { shown: b.offsetWidth > 0, popover: !!APP.sheets.active } : null; });
  const dc = D.cons.length; await D.page.evaluate(() => document.getElementById('clash-gothere-btn').click());
  for (let i = 0; i < 150 && !D.cons.slice(dc).some(t => /^§GO_THERE level=/.test(t)); i++) await sleep(200);
  await sleep(500);
  const dt = await D.page.evaluate(() => { const t = document.getElementById('gothere-text'), p = document.getElementById('gothere-panel'); return t ? { text: t.textContent, shown: p.offsetWidth > 0, popover: p.hasAttribute('popover') } : null; });
  check('P5 desktop: the button is there, the sheet is a plain panel, the text is the same', !!db && db.shown && !db.popover && !!dt && dt.shown && !dt.popover && dt.text === expectedL, JSON.stringify({ db, dt }) + ' expected="' + expectedL + '"');
  await D.ctx.close();

  // R3: the frame flipped in the SERVED file: the page's description must now differ from the independent one on the room clashes
  MUT = { file: 'go_there.js', from: 'dx * (-fy) + dy * fx', to: 'dx * fy + dy * (-fx)' };
  const RR = await open(PHONE, '');
  const redGot = await RR.page.evaluate(async (list) => { await APP.lazy('gothere'); const o = []; for (const it of list) { const r = await APP.describeClashPlace(it.c); o.push(r); } return o; }, all);
  let diff = 0; redGot.forEach((g, i) => { if (g && ind[i].level === 'room' && g.side !== ind[i].side) diff++; });
  const r3 = diff > 0;
  S('§W-GO-THERE RED R3 (browser) frame flipped in the served go_there.js -> the sweep P1 ' + (r3 ? 'FAILS as required' : 'still passes (control not detected)') + ' — sides differing from the independent one: ' + diff + ' of ' + ind.filter(r => r.level === 'room').length + ' room clashes');
  MUT = null; await RR.ctx.close();
  await browser.close(); server.close();

  const reds = r1 && r2 && r3 && r4;
  const verdict = fails ? 'FAIL' : (!reds || !popOk ? 'INCONCLUSIVE' : 'PASS');
  S('§W-GO-THERE checks=' + checks + ' fail=' + fails + ' reds=' + (reds ? '4/4 detected' : 'NOT ALL DETECTED') + ' population=' + (popOk ? 'ok' : 'VACUOUS') + ' verdict=' + verdict);
  fs.writeFileSync(path.join(__dirname, 'witness_go_there.log'), log.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { S('§W-GO-THERE FATAL ' + (e && e.stack || e)); fs.writeFileSync(path.join(__dirname, 'witness_go_there.log'), log.join('\n') + '\n'); process.exit(1); });
async function waitLine(cons, re, ms) { for (let i = 0; i < (ms || 20000) / 200; i++) { const l = cons.find(t => re.test(t)); if (l) return l; await new Promise(r => setTimeout(r, 200)); } return null; }
