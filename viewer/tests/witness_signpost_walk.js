// ⚠ DO NOT REMOVE — WITNESS W-SIGNPOST-WALK (prompts/NLP_GUIDED_CATEGORIES.md "SITE STREAM build" item 3a: a signpost scan on WALK THERE). READ viewer/tests/witness_signpost_walk.log after every run.
// ISSUE THIS PROVES OR DISPROVES: walk there's cue moved by distance only; a label read on the way (QR / NFC) reached no walk-there code. After 3a a read id of the route FIXES the point and moves the cue to
//   the target after it, an id of the model off the route says how far the current target is FROM THE SCANNED POINT, and anything else (the clash itself included) is refused — said in the app's own words.
// SCOPE: the REAL viewer/go_there.js — stepsOf (the route's steps) + signpostAnchor (pure) + setupGoThere's A.walkThereAnchor on a page STUB that records the camera move and the spoken line.
//   The route is HAND-BUILT here (independent truth, the witness_walk_there.js way): entrance door d0 (0,0) -> room RMX "Office 201" -> door d1 (0,10) -> d2 (10,10) -> d3 (10,20) -> the clash's room RM1, clash point (12,22).
//   G1 a door of the route (d1, at target 0) -> 'on', idx = d1's target + 1 (= d2), said "You are at <d1's cue>." + d2's step text · G2 the room RMX -> 'on', idx = the next target after the room (= d1), said "You are at room Office 201." (the step's own words)
//   G3 a door OFF the route (dOFF at (30,0), cue on d1 (0,10)) -> 'off', idx unchanged, said "You are at Store. You are still 32 metres out." (round(hypot(30,10)) = 32, hand-computed)
//   G4 an unknown id -> refused, idx unchanged, the camera NOT moved, said "That label is not in this model." · G5 the clash's own guid -> never 'on' (refused) · G6 'on' / 'off' move the camera to the scanned element
//   (ifc2three of its x, y and its storey's floor, + eye height), never left where it was.
// MUTANTS (each must FAIL its check): offFromEntrance (the distance from the route's first target) -> G3 · offAdvances (an off-route read moves the cue on) -> G3 · clashIsSignpost (the clash skip removed) -> G5.
// RUN: node viewer/tests/witness_signpost_walk.js    VERDICT: §W-SIGNPOST-WALK checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'witness_signpost_walk.log'), out = [];
const S = m => { out.push(m); console.log(m); };
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/go_there.js'), 'utf8');
function mutate(src, mut) {
  const swap = (a, b) => { if (src.indexOf(a) < 0) throw new Error('mutant anchor not found: ' + mut); return src.replace(a, b); };
  if (mut === 'offFromEntrance') return swap('var tg = T[cur];', 'var tg = T[0];');
  if (mut === 'offAdvances') return swap("return { kind: 'off', idx: cur,", "return { kind: 'off', idx: Math.min(cur + 1, T.length - 1),");
  if (mut === 'clashIsSignpost') return swap("if (st.kind === 'clash' || String(st.guid) !== key) continue;", "if (String(st.guid) !== key && !(st.kind === 'clash' && String(st.guid).split('|').indexOf(key) >= 0)) continue;");
  return src;
}
function load(mut) {
  const root = {}, m = { exports: {} };
  vm.runInNewContext(mutate(SRC, mut), { module: m, window: root, globalThis: root, console: { log: () => {} }, Math, String, JSON, Object, Array, Number, RegExp, Float64Array, performance: { now: () => 0 } }, { filename: 'go_there.js' });
  return { GT: m.exports, root };
}
// the hand-built route (independent truth)
const nd = (guid, kind, cx, cy, cz, name) => ({ guid, kind, name: name || guid, storey: 'Level 2', cx, cy, cz });
const NODES = { 'EXIT::d0': nd('EXIT::d0', 'exit', 0, 0, 1, 'Front'), d0: nd('d0', 'doorwp', 0, 0, 1, 'Front'), RMX: nd('RMX', 'room', 0, 5, 0, 'Office 201'), d1: nd('d1', 'doorwp', 0, 10, 1, 'Corr A'),
  d2: nd('d2', 'doorwp', 10, 10, 1, 'Corr B'), d3: nd('d3', 'doorwp', 10, 20, 1, 'Lab'), RM1: nd('RM1', 'room', 12, 22, 0, 'R1') };
const GRAPH = { nodesByGuid: NODES, nodes: [NODES.RM1, NODES.RMX], edges: [] };
const ER = { ok: true, path: ['EXIT::d0', 'd0', 'RMX', 'd1', 'd2', 'd3', 'RM1'], points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 10, z: 0 }, { x: 10, y: 10, z: 0 }, { x: 10, y: 20, z: 0 }, { x: 12, y: 22, z: 0 }], entrance_guid: 'EXIT::d0', length_m: 40 };
const RP = { room_guid: 'RM1', point: { x: 12, y: 22, z: 1 }, clash: ['gA', 'gB'], text: 'Level 2 · room R1 · 2 m ahead' };
// the model's own rows for the page's lookup (elements_meta + element_transforms): route doors, the room, a door off the route, the clash's two elements
const ROWS = { d0: ['Front', 'Level 2', 0, 0, 1], RMX: ['Office 201', 'Level 2', 0, 5, 1.5], d1: ['Corr A', 'Level 2', 0, 10, 1], d2: ['Corr B', 'Level 2', 10, 10, 1], d3: ['Lab', 'Level 2', 10, 20, 1],
  dOFF: ['Store', 'Level 2', 30, 0, 1], gA: ['Beam', 'Level 2', 12, 22, 3], gB: ['Duct', 'Level 2', 12, 22, 3] };
const known = id => { const r = ROWS[id]; return r ? { name: r[0], storey: r[1], x: r[2], y: r[3], z: r[4] } : null; };
const FLOOR = 7.0, EYE = 1.6, ifc2three = (x, y, z) => ({ x: x, y: z, z: -y });   // a stand-in mapping, the same one the expectation uses

function page(GT, root) {
  const said = [], cam = [], A = { WALK_EYE_HEIGHT: EYE, walkStoreyLevels: [{ storey: 'Level 2', floorZ: FLOOR }], ifc2three,
    camera: { position: { set: (x, y, z) => cam.push([x, y, z]) } }, talkSay: t => { said.push(t); return true; }, markDirty: () => {},
    dbQuery: (sql, p) => { const r = ROWS[p && p[0]]; return r ? [r] : []; } };
  root.setupGoThere(A);
  return { A, said, cam };
}
function run(mut) {
  const { GT, root } = load(mut), E = GT.stepsOf(ER, GRAPH, RP, { msg: () => null, nameOf: x => x }), steps = E.steps, T = steps.filter(s => s.kind !== 'room');
  const tIdx = g => T.findIndex(s => s.guid === g), R = { kinds: steps.map(s => s.kind + ':' + s.guid), T: T.map(s => s.guid) };
  const fresh = idx => { const P = page(GT, root); P.A._walkThere = { steps, idx, nfc: null }; return P; };
  const camWant = (x, y) => { const p = ifc2three(x, y, FLOOR); return [p.x, p.y + EYE, p.z]; };
  // G1
  { const P = fresh(0), ok = P.A.walkThereAnchor('d1', 'qr'), d1 = steps.find(s => s.guid === 'd1'), nx = T[tIdx('d1') + 1];
    R.G1 = { ok, idx: P.A._walkThere.idx, want: tIdx('d1') + 1, said: P.said[0], wantSaid: 'You are at ' + d1.cue + '. ' + nx.text, cam: P.cam[0], camWant: camWant(0, 10) };
    R.G1.pass = ok && R.G1.idx === R.G1.want && R.G1.said === R.G1.wantSaid; }
  // G2
  { const P = fresh(0), ok = P.A.walkThereAnchor('RMX', 'nfc');
    R.G2 = { ok, idx: P.A._walkThere.idx, want: tIdx('d1'), said: P.said[0] }; R.G2.pass = ok && R.G2.idx === R.G2.want && /^You are at room Office 201\./.test(R.G2.said || ''); }   // Item 3c: a room says its step's own words (stepsOf place = 'room {name}'), not a lookup the real HHS rooms fail (their rows are in spatial_structure)
  // G3 (cue on d1 = target index of d1)
  { const i1 = tIdx('d1'), P = fresh(i1), ok = P.A.walkThereAnchor('dOFF', 'qr');
    R.G3 = { ok, idx: P.A._walkThere.idx, want: i1, said: P.said[0], wantSaid: 'You are at Store. You are still 32 metres out.', cam: P.cam[0], camWant: camWant(30, 0) };
    R.G3.pass = ok && R.G3.idx === R.G3.want && R.G3.said === R.G3.wantSaid; }
  // G4
  { const P = fresh(1), ok = P.A.walkThereAnchor('no-such-label', 'qr');
    R.G4 = { ok, idx: P.A._walkThere.idx, said: P.said[0], cams: P.cam.length }; R.G4.pass = ok === false && R.G4.idx === 1 && R.G4.cams === 0 && R.G4.said === 'That label is not in this model.'; }
  // G5
  { const r = GT.signpostAnchor(steps, 1, 'gA', known), r2 = GT.signpostAnchor(steps, 1, 'gA|gB', known);
    R.G5 = { kind: r.kind, kind2: r2.kind }; R.G5.pass = r.kind !== 'on' && r2.kind !== 'on'; }
  // G6
  R.G6 = { g1: R.G1.cam, g1want: R.G1.camWant, g3: R.G3.cam, g3want: R.G3.camWant };
  R.G6.pass = JSON.stringify(R.G1.cam) === JSON.stringify(R.G1.camWant) && JSON.stringify(R.G3.cam) === JSON.stringify(R.G3.camWant);
  return R;
}
let checks = 0, fail = 0, red = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
try {
  const R = run(null);
  S('§W-SIGNPOST-WALK route steps ' + JSON.stringify(R.kinds) + ' targets ' + JSON.stringify(R.T));
  if (!R.T.length || R.T.indexOf('d1') < 0) { S('§W-SIGNPOST-WALK INCONCLUSIVE the route has no door d1 to judge'); }
  else {
    ck('G1', R.G1.pass, 'door d1 on the route at target 0 -> idx ' + R.G1.idx + ' (want ' + R.G1.want + ') said "' + R.G1.said + '" (want "' + R.G1.wantSaid + '")');
    ck('G2', R.G2.pass, 'room RMX on the route -> idx ' + R.G2.idx + ' (want ' + R.G2.want + ', the next target after the room) said "' + R.G2.said + '"');
    ck('G3', R.G3.pass, 'door dOFF off the route, cue on d1 -> idx ' + R.G3.idx + ' (want ' + R.G3.want + ') said "' + R.G3.said + '" (want "' + R.G3.wantSaid + '")');
    ck('G4', R.G4.pass, 'unknown id -> ok=' + R.G4.ok + ' idx ' + R.G4.idx + ' camera moves ' + R.G4.cams + ' said "' + R.G4.said + '"');
    ck('G5', R.G5.pass, "the clash's own guids -> " + R.G5.kind + ' / ' + R.G5.kind2 + " (never 'on')");
    ck('G6', R.G6.pass, 'camera at the scanned point: G1 ' + JSON.stringify(R.G6.g1) + ' want ' + JSON.stringify(R.G6.g1want) + ' · G3 ' + JSON.stringify(R.G6.g3) + ' want ' + JSON.stringify(R.G6.g3want));
    for (const [mut, id] of [['offFromEntrance', 'G3'], ['offAdvances', 'G3'], ['clashIsSignpost', 'G5']]) {
      const M = run(mut), caught = !M[id].pass; if (caught) red++;
      S('RED ' + mut + ' ' + id + ' ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + JSON.stringify(M[id]).slice(0, 240));
    }
  }
} catch (e) { S('§WITNESS_ERR ' + e.stack.split('\n').slice(0, 4).join(' | ')); fail++; }
S('§W-SIGNPOST-WALK checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 3 ? 'FAIL' : 'PASS'));
fs.writeFileSync(LOG, out.join('\n') + '\n');
