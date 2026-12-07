// ⚠ DO NOT REMOVE — WITNESS W-GO-NEAREST (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "Mobile test findings 2026-12-08", Spec M8, written BEFORE code). READ viewer/tests/witness_go_nearest.log; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-08 — "saying 'Go there' … It says no route to it … it just give at level and nearest room to it. Not all or nothing". A clash no room holds (a roof clash) must still get a route
//   to the NEAREST room on the clash's OWN storey; a clash inside a room keeps its own room (no fallback); a point with no storey gets none. A route to a room on another storey, or to a far room, is the defect.
// SCOPE: the pure viewer/go_there.js functions (nearestRoom, entranceRoute) over a model + room graph declared HERE (independent truth: plan distances computed here). The real page: P-WALK-THERE P2.
// RUN: node viewer/tests/witness_go_nearest.js
//   G1 point outside every room on Level 1 -> the nearest Level-1 room (B, 6 m), not the nearer Level-2 room (C, 1 m) · G2 entranceRoute with route_room_guid -> ok, room_fallback 'nearest', ends at the clash point
//   G3 a point inside room A -> describePlace room A, entranceRoute without a fallback (room_fallback null) · G4 no storey -> null, entranceRoute why 'no-room'
//   MUT anyStorey (the storey filter dropped) -> G1 · farthest (max distance) -> G1
// VERDICT: §W-GO-NEAREST checks=4 fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..'), SRC = fs.readFileSync(path.join(ROOT, 'viewer/go_there.js'), 'utf8'), LOG = path.join(__dirname, 'witness_go_nearest.log'), out = [];
const S = m => { out.push(m); console.log(m); };
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console: { log() {} }, Math, String, JSON, Object, Array, Number, RegExp, isFinite }); return m.exports; };
const levels = [{ storey: 'Level 1', floorZ: 0 }, { storey: 'Level 2', floorZ: 4 }];
const room = (guid, storey, cx, cy, cz) => ({ guid, kind: 'room', storey, cx, cy, cz, walkZ: cz, rects: [{ x0: cx - 2, x1: cx + 2, y0: cy - 2, y1: cy + 2 }] });
const A = room('A', 'Level 1', 0, 0, 0.5), B = room('B', 'Level 1', 20, 6, 0.5), C = room('C', 'Level 2', 20, 1, 4.5);
const model = { levels, rooms: [A, B, C] }, P = { x: 20, y: 0, z: 1 };
const nodes = { A, B, C, 'EXIT::d1': { guid: 'EXIT::d1', kind: 'exit', cx: 30, cy: 6, cz: 0.5, name: 'Main door', storey: 'Level 1' } };
const graph = { nodesByGuid: nodes, edges: [] };
const RG = { escapeRoute: (g, rg) => ({ exitGuid: 'EXIT::d1', distance: 10, path: [rg, 'EXIT::d1'] }), shortestPath: (g, rg, ex) => ({ path: [rg, ex], polyline: [{ x: nodes[rg].cx, y: nodes[rg].cy, z: 0.5 }, { x: 30, y: 6, z: 0.5 }] }) };
function run(G) { const R = {};
  const n1 = G.nearestRoom(P, model, 'Level 1'), want = Math.round(Math.hypot(20 - 20, 6 - 0) * 2) / 2; R.G1 = { ok: !!n1 && n1.guid === 'B' && n1.m === want, got: n1, want: ['B', want] };
  const er = G.entranceRoute(RG, graph, { room_guid: null, route_room_guid: n1 && n1.guid, point: P, floorZ: 0, storey: 'Level 1' }), last = er.points && er.points[er.points.length - 1];
  R.G2 = { ok: er.ok === true && er.room_fallback === 'nearest' && !!last && last.x === P.x && last.y === P.y, ok2: er.ok, fb: er.room_fallback, last };
  const dp = G.describePlace({ x: 0, y: 0, z: 1 }, model), er3 = G.entranceRoute(RG, graph, Object.assign({}, dp, { point: { x: 0, y: 0, z: 1 } }));
  R.G3 = { ok: dp.room_guid === 'A' && er3.ok === true && er3.room_fallback === null, room: dp.room_guid, fb: er3.room_fallback };
  const n4 = G.nearestRoom(P, model, null), er4 = G.entranceRoute(RG, graph, { room_guid: null, route_room_guid: null, point: P }); R.G4 = { ok: n4 === null && er4.why === 'no-room', n4, why: er4.why };
  return R; }
const R = run(load(SRC)); let fail = 0; Object.keys(R).forEach(k => { if (!R[k].ok) fail++; S((R[k].ok ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(R[k])); });
const MUTS = [['anyStorey', 'G1', ["if (!_num(r.cx) || !_num(r.cy) || levelOfRoom(r, cands) !== storey) return;", "if (!_num(r.cx) || !_num(r.cy)) return;"]], ['farthest', 'G1', ["if (d < bd || (d === bd && best && String(r.guid) < String(best.guid))) { bd = d; best = r; }", "if (bd === Infinity || d > bd) { bd = d; best = r; }"]]];
let red = 0; MUTS.forEach(([m, k, [a, b]]) => { const applied = SRC.split(a).length === 2; const Rm = applied ? run(load(SRC.replace(a, b))) : null, d = applied && !Rm[k].ok; if (d) red++; S((d ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + m + ' applied=' + applied + ' -> ' + k + (Rm ? ' ' + JSON.stringify(Rm[k]).slice(0, 160) : '')); });
const v = red < MUTS.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'; S('§W-GO-NEAREST checks=' + Object.keys(R).length + ' fail=' + fail + ' red=' + red + '/' + MUTS.length + ' verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1;
