// ⚠ DO NOT REMOVE — WITNESS W-WALK-THERE (bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1d" + addenda 1-2; bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "HUD Step 1d build spec 2026-12-07"). READ viewer/tests/witness_walk_there.log after every run;
//   the exit code is not evidence.
// FOLLOW-UP 2026-12-07 (owner: "'Say walk there' is not our convention. It should be leading statements, where user merely answer Yes or No or Stop etc. Narrow vocab ensures accuracy." + "Remove clear"): the clash framing is OFFERED
//   as "Do you want to walk there?" (the walk's own leading question); "walk there" is in NO vocabulary; "clear" is no alias of "reset".
// ISSUE THIS PROVES OR DISPROVES: "walk there" = ON-SITE guidance by voice. A clash item on screen, offered "Do you want to walk there?" and answered "yes", shows the route door to door in text and the cue points at the NEXT door of that
//   route (never straight through walls); "move" / "go" are one step; with glasses connected the page asks "Are you ready?" and only a "yes" re-calibrates at the route's entrance; "reset" / "restart" ask again.
//   A "walk there" heard anywhere else, a second router, a step list that disagrees with the route, "go" taken as yes, an offer with no glasses, a recalibration without the yes, or "reset" running Reset Camera is a defect this must catch.
// SCOPE: the REAL viewer/find_talk.js facade + the REAL nl/voice.js over a page stub (the stub only counts what the page would be told); the REAL viewer/go_there.js stepsOf / entranceRoute (over the REAL common/room_graph.js on a hand-built
//   graph whose numbers are set HERE) and the REAL viewer/hud_cue.js routeTarget / cueOf. The REAL page (route drawn, steps on screen, camera at the entrance door, planted compass bias) is judged by viewer/tests/probe_walk_there.js.
// RUN: node viewer/tests/witness_walk_there.js      (VOSK_MODEL_TGZ=<vosk-model-small-en-us tar.gz> judges W9)
//   W1 "walk there" is heard ONLY after a clash item + "yes" (before: not a word, refused, page never asked; after "next" / another question: gone; the recogniser list agrees) · W2 the steps' doors == the route's doors IN ORDER (hand table:
//   the exit + its own doorwp are ONE door, corridor nodes are not steps; the N8 graph through the real entranceRoute: door, room, stairs, room) · W3 the text steps == the doors in order + the clash's place last, the first leg's bearing
//   · W4 "move" / "go" = exactly one step each, never a yes; spoken "go" is heard ONLY in this moment · W5 the cue target sweeps the route (next door, then the clash pair; 1.5 m reach; monotone) and arrowDeg / distanceM == the independent
//   forward/right projection · W6 no glasses -> no "Are you ready?"; glasses -> the exact line + a closed yes/no · W7 "reset" / "restart" -> "Are you ready?" -> "yes" -> ONE recalibration at the route's entrance; anything but yes -> none;
//   never Reset Camera · W8 no route -> "There is no route to that clash." and no moment · W9 the Vosk lexicon holds every new word (only with VOSK_MODEL_TGZ)
//   MUT (each must make its check FAIL, else INCONCLUSIVE): anywhere -> W1 · ownRouter -> W2 · noDedupe -> W2 · goAsYes -> W4 · straight -> W5 · offerNoDevice -> W6 · resetNoYes -> W7 · resetIsCamera -> W7
// VERDICT: §W-WALK-THERE checks=<n> fail=<n> red=<k>/<m> routes=<n> poses=<n> verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8'), GTsrc = fs.readFileSync(path.join(ROOT, 'viewer/go_there.js'), 'utf8'), HCsrc = fs.readFileSync(path.join(ROOT, 'viewer/hud_cue.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const loadPure = (src, name) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console, Math, String, JSON, Object, Array, Number, RegExp, Float64Array, performance: { now: () => 0 } }, { filename: name }); return m.exports; };
const LOG = path.join(__dirname, 'witness_walk_there.log'), out = []; const S = m => { out.push(m); console.log(m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), near = (a, b, t) => Math.abs(a - b) <= t;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nRoutes = 0, nPoses = 0;

// ── the hand-built route (independent truth, set here): entrance 'Front' at (0,0), corridor spine, three more doors, the clash's room RM1 ──
const nd = (guid, kind, cx, cy, cz, name) => ({ guid, kind, name: name || guid, storey: 'Level 2', cx, cy, cz });
const NODES = { 'EXIT::d0': nd('EXIT::d0', 'exit', 0, 0, 1, 'Front'), d0: nd('d0', 'doorwp', 0, 0, 1, 'Front'), 'SPINE::A': nd('SPINE::A', 'spine', 0, 5, 0, 'Corridor'), d1: nd('d1', 'doorwp', 0, 10, 1, 'Corr A'),
  d2: nd('d2', 'doorwp', 10, 10, 1, 'Corr B'), d3: nd('d3', 'doorwp', 10, 20, 1, 'Lab'), RM1: nd('RM1', 'room', 12, 22, 0, '≈ Level 2 R1') };
const GRAPH = { nodesByGuid: NODES, nodes: [NODES.RM1], edges: [] };
const ER = { ok: true, path: ['EXIT::d0', 'd0', 'SPINE::A', 'd1', 'd2', 'd3', 'RM1'], points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0.2, z: 0 }, { x: 0, y: 10, z: 0 }, { x: 10, y: 10, z: 0 }, { x: 10, y: 20, z: 0 }, { x: 12, y: 22, z: 0 }], entrance_guid: 'EXIT::d0', length_m: 40 };
const RP = { room_guid: 'RM1', point: { x: 12, y: 22, z: 1 }, clash: ['gA', 'gB'], text: 'Level 2 · room R1 · 2 m ahead' };
const WANT_DOORS = ['d0', 'd1', 'd2', 'd3'];
const WANT_TEXT = ['Enter by door Front', 'Go through door Corr A', 'Go through door Corr B', 'Go through door Lab', RP.text];
const MSG = k => null;

// ── the page stub: counts what the page would be told ──
function rig(FT, mut, o2) {
  o2 = o2 || {}; const page = { rows: [3, 4, 7, 9, 12], at: null, frames: [], wtCalls: 0, on: false, steps: 0, recal: [], device: !!o2.device, route: o2.route !== false, said: [], clears: 0, forgets: 0, runs: [] };
  const ENT = { guid: 'd0', x: 0, y: 0, z: 0, facingDeg: 0 };
  const F = FT.facade({ mut, log() {}, terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }, { t: 'send', act: true, share: true }].concat(QS.map(t => ({ t, dq: 'count' }))),
    run: async t => { page.runs.push(t); return { verdict: 'OK', summary: '1 — ' + t, plan: null }; },
    listOpen: async () => { page.at = page.rows[0]; page.frames.push(page.at); return { ok: true, rows: page.rows.length, id: page.at, text: 'Clash 1 of 5: wall and beam.' }; },
    listRows: () => page.rows.slice(), listAt: () => page.at, listFrame: id => { page.at = id; page.frames.push(id); return { id, pos: page.rows.indexOf(id) + 1, of: page.rows.length, text: 'Clash ' + (page.rows.indexOf(id) + 1) + ' of 5: wall and beam.' }; },
    rowsOnScreen: () => [], clear: () => { page.clears++; }, forget: () => { page.forgets++; },
    walkThere: async () => { page.wtCalls++; if (!page.route) return { ok: false, why: 'no-route' }; page.on = true; return { ok: true, steps: WANT_TEXT.length }; },
    walkThereOn: () => page.on, walkStep: async () => { page.steps++; return { steps: page.steps }; }, recalibrate: async () => { page.recal.push(ENT.guid); return { ok: true }; }, glasses: () => page.device });
  let phr = [];
  const eng = { prepare: async () => true, start: async o => { phr = o.phrases; }, setPhrases: async p => { phr = p; }, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 600000, ask: t => F.ask(t), log() {}, silenceMs: 1e9, idleStopMs: 1e9 });
  return { page, F, v, phrases: () => phr.slice() };
}
const QS = ['how many doors', 'show doors', 'how many walls', 'show walls', 'how many slabs', 'how many storeys', 'what is the most common element', 'show slabs', 'how many windows', 'show windows'];   // the same 13-term rig the BEFORE numbers were measured with (origin/main f93d7978)
const offerOf = r => r.F.choicesNow(12)[0], goThere = async r => r.F.ask(offerOf(r)), BEFORE = { clash: 34, armed: 21 };
const flat = r => r.F.flat().map(x => x.toLowerCase());

async function W1(FT, mut) {
  const R = {}, a = rig(FT, mut), f0 = flat(a); const t0 = await a.F.ask('walk there'); R.start = { has: f0.indexOf('walk there') >= 0, yes: f0.indexOf('yes') >= 0, kind: t0.kind, calls: a.page.wtCalls, offer: a.F.choicesNow(12) };
  await a.F.ask('clash'); const f1 = flat(a); const t1 = await a.F.ask('walk there'); R.afterClash = { has: f1.indexOf('walk there') >= 0, yes: f1.indexOf('yes') >= 0, kind: t1.kind, calls: a.page.wtCalls, offer: a.F.choicesNow(12), line: (a.F.offerOf(a.F.choicesNow(12)[0]) || {}).line };
  await a.F.ask('next'); const f2 = flat(a); const t2 = await a.F.ask('walk there'); R.afterNext = { has: f2.indexOf('walk there') >= 0, kind: t2.kind, calls: a.page.wtCalls, offer: a.F.choicesNow(12) };
  const stale = await a.F.ask('walk there 3#1'); R.stale = { kind: stale.kind, calls: a.page.wtCalls };   // the offer of the row left behind is stale: refused
  await a.F.ask('how many doors'); const f3 = flat(a); R.afterOther = { has: f3.indexOf('walk there') >= 0, offer: a.F.choicesNow(12).filter(x => /^walk there/.test(x)) };
  // the recogniser (the voice's own grammar): at no moment does it hold "walk there"; the offered moment holds yes / no / next / stop and no list-"yes" term
  const b = rig(FT, mut); await b.v.start(); const idle = b.phrases(); await b.v.final('clash'); const offered = b.phrases(), mClash = b.F.momentNow(); await b.v.final('yes'); const wtm = b.phrases(); const c1 = b.page.wtCalls, said = b.page.said.slice(); b.v.stop();
  const d = rig(FT, mut); await d.v.start(); await d.v.final('clash'); await d.v.final('no'); const c2 = d.page.wtCalls; await d.v.final('stop'); const c3 = d.page.wtCalls; d.v.stop();
  const none = l => l.indexOf('walk there') < 0 && !l.some(t => /^walk there/.test(t));
  R.grammar = { idleNone: none(idle), offeredNone: none(offered), wtNone: none(wtm), answers: ['yes', 'no', 'next', 'stop'].every(w => offered.indexOf(w) >= 0), listYes: flat(b).indexOf('yes') >= 0, yesRuns: c1, noRuns: c2, stopRuns: c3, said: said.slice(0, 2) };
  // THE VOCABULARY DROPS (printed): the recogniser list of the clash moment, BEFORE (origin/main f93d7978, same rig) 34 words + an armed moment of 21, AFTER the offer-only moment
  R.vocab = { before: BEFORE, afterClash: offered.length, afterUnique: new Set(offered).size, armedMoment: mClash }; nPoses++;
  if (!mut) S('§W-WALK-THERE VOCAB recogniser words in the clash moment: before ' + BEFORE.clash + ' (+ an armed "walk there" moment of ' + BEFORE.armed + ') -> after ' + offered.length + ' (' + R.vocab.afterUnique + ' unique; no armed moment, momentNow=' + JSON.stringify(mClash) + '); "walk there" in any list: ' + !(R.grammar.idleNone && R.grammar.offeredNone && R.grammar.wtNone));
  const ok = !R.start.has && !R.start.yes && R.start.kind === 'refusal' && R.start.calls === 0 && R.start.offer.every(t => !/^walk there/.test(t)) && !R.afterClash.has && !R.afterClash.yes && R.afterClash.kind === 'refusal' && R.afterClash.calls === 0 && R.afterClash.offer.length === 1 && /^walk there 3#\d+$/.test(R.afterClash.offer[0]) && R.afterClash.line === 'Do you want to walk there?' &&
    !R.afterNext.has && R.afterNext.kind === 'refusal' && R.afterNext.calls === 0 && R.afterNext.offer.length === 1 && /^walk there 4#\d+$/.test(R.afterNext.offer[0]) && R.stale.kind === 'refusal' && R.stale.calls === 0 && !R.afterOther.has && R.afterOther.offer.length === 0 &&
    R.grammar.idleNone && R.grammar.offeredNone && R.grammar.wtNone && R.grammar.answers && !R.grammar.listYes && R.grammar.yesRuns === 1 && R.grammar.noRuns === 0 && R.grammar.stopRuns === 0 && R.vocab.afterClash < BEFORE.clash && R.vocab.armedMoment === null && said[1] === 'Do you want to walk there?'.replace(/^/, '') || false;
  return { ok: !!ok, R };
}

function stepsCase(GT) {
  const E = GT.stepsOf(ER, GRAPH, RP, { msg: MSG, nameOf: x => x }); nRoutes++;
  const doors = E.steps.filter(s => s.kind === 'door').map(s => s.guid), texts = E.steps.map(s => s.text);
  // the N8 graph (the WO-51 witness's): R1 -E1- R2 -E2- SU -E3- SL -E2- R0 -E4- EXIT::dA ; through the REAL entranceRoute
  const RG = require(path.join(ROOT, 'common', 'room_graph.js')), _log = console.log; console.log = () => {}; let N8 = null;
  try {
    const n8 = (guid, kind, storey, cx, cy, z, name) => ({ guid, kind, name: name || guid, storey, cx, cy, cz: z, walkZ: z });
    const nodes = { R1: n8('R1', 'room', 'Level 2', 5, 3, 3), R2: n8('R2', 'room', 'Level 2', 15, 3, 3), SU: n8('SU', 'stairwp', 'Level 2', 20, 5, 3), SL: n8('SL', 'stairwp', 'Level 1', 20, 3, 0), R0: n8('R0', 'room', 'Level 1', 25, 3, 0),
      'EXIT::dA': n8('EXIT::dA', 'exit', 'Level 1', 30, 3, 0, 'Front door'), 'EXIT::dB': n8('EXIT::dB', 'exit', 'Level 1', 0, 0, 0, 'Back door') };
    const edges = [{ a: 'R1', b: 'R2', kind: 'E1', doorGuid: 'd12', doorName: 'Door 12' }, { a: 'R2', b: 'SU', kind: 'E2', w: 5 }, { a: 'SU', b: 'SL', kind: 'E3', w: 6 }, { a: 'SL', b: 'R0', kind: 'E2', w: 5 }, { a: 'R0', b: 'EXIT::dA', kind: 'E4', w: 5, doorGuid: 'dA' }, { a: 'R0', b: 'EXIT::dB', kind: 'E4', w: 200, doorGuid: 'dB' }];
    const graph = { nodes: [nodes.R1, nodes.R2, nodes.R0], nodesByGuid: nodes, edges }, r = { room_guid: 'R1', point: { x: 7, y: 4, z: 3.6 }, clash: ['gA', 'gB'], text: 'Level 2 · room 1', door_x: 10, door_y: 3, door_guid: 'd12', floorZ: 3, storey: 'Level 2' };
    const er = GT.entranceRoute(RG, graph, r), st = GT.stepsOf(er, graph, r, { msg: MSG, nameOf: x => x }); nRoutes++;
    N8 = { path: er.path, kinds: st.steps.map(s => s.kind), guids: st.steps.map(s => s.guid), texts: st.steps.map(s => s.text), ok: st.ok };
  } finally { console.log = _log; }
  return { E, doors, texts, N8 };
}
async function W2(GT) {
  const c = stepsCase(GT), E = c.E, n8 = c.N8;
  const okA = E.ok && eq(c.doors, WANT_DOORS) && eq(E.doors, WANT_DOORS) && eq(E.steps.map(s => s.kind), ['door', 'door', 'door', 'door', 'clash']) && E.steps.every(s => s.kind !== 'door' || (s.x === NODES[s.guid].cx && s.y === NODES[s.guid].cy));
  const okB = n8.ok && eq(n8.path, ['EXIT::dA', 'R0', 'SL', 'SU', 'R2', 'R1']) && eq(n8.kinds, ['door', 'room', 'stairs', 'room', 'clash']) && n8.guids[0] === 'dA' && n8.guids[1] === 'R0' && n8.guids[3] === 'R2';
  return { ok: okA && okB, doors: c.doors, n8: { kinds: n8.kinds, guids: n8.guids } };
}
async function W3(GT) {
  const c = stepsCase(GT), E = c.E;
  const face = E.entrance && near(E.entrance.facingDeg, 0, 1e-9) && E.entrance.guid === 'd0' && E.entrance.x === 0 && E.entrance.y === 0;   // the first drawn point >= 0.5 m from the door is (0,10): due north = bearing 0
  const cues = E.steps.map(s => s.cue);
  return { ok: eq(c.texts, WANT_TEXT) && face && eq(cues, ['Entrance door', 'Door 2', 'Door 3', 'Door 4', 'Clash']) && cues.every(x => x.split(' ').length <= 3) && E.steps[4].guid === 'gA|gB', texts: c.texts, cues, entrance: E.entrance };
}
async function W4(FT, mut) {
  const a = rig(FT, mut, { device: false }); await a.F.ask('clash'); await goThere(a);
  await a.F.ask('move'); await a.F.ask('move'); await a.F.ask('move'); const s3 = a.page.steps; await a.F.ask('go'); await a.F.ask('go'); const s5 = a.page.steps;
  // by VOICE: a spoken "go" is heard only in this moment (it is a DROPPED word elsewhere)
  const b = rig(FT, mut); await b.v.start(); await b.v.final('go'); const outside = b.page.steps; await b.v.final('stop'); await b.v.final('clash'); await b.v.final('yes'); const g0 = b.page.steps; await b.v.final('go'); const g1 = b.page.steps; await b.v.final('move'); const g2 = b.page.steps;
  const ph = b.phrases(); b.v.stop(); nPoses++;
  return { ok: s3 === 3 && s5 === 5 && a.page.recal.length === 0 && outside === 0 && g0 === 0 && g1 === 1 && g2 === 2 && b.page.recal.length === 0 && ph.indexOf('go') >= 0 && ph.indexOf('move') >= 0 && ph.indexOf('how many doors') < 0, s3, s5, recal: a.page.recal.length, outside, g: [g0, g1, g2], phrases: ph.slice(0, 8) };
}
async function W5(HC, mutHC) {
  const GT = loadPure(GTsrc, 'go_there.js'), E = GT.stepsOf(ER, GRAPH, RP, { msg: MSG, nameOf: x => x }), steps = E.steps, H = mutHC || HC;
  const proj = (p, t) => { const h = p.headingDeg * Math.PI / 180, fx = Math.sin(h), fy = Math.cos(h), rx = Math.cos(h), ry = -Math.sin(h), dx = t.x - p.x, dy = t.y - p.y; return { arrow: Math.atan2(dx * rx + dy * ry, dx * fx + dy * fy) * 180 / Math.PI, dist: Math.hypot(dx, dy) }; };
  const R = []; let ok = true, idx = 0;
  const at = (x, y, z, h) => ({ x, y, z, headingDeg: h, src: 'walk' });
  // a walker far from the entrance heads for the entrance door; then at each door the target is the NEXT; at the last door, the clash pair
  const cases = [[at(-30, -30, 1.6, 0), 'd0', 'far from the entrance -> the entrance door'], [at(0, 0, 1.6, 0), 'd1', 'standing at the entrance door -> door 2'], [at(0, 0.3, 1.6, 90), 'd1', 'within reach of the entrance, heading east'],
    [at(0.2, 10, 1.6, 45), 'd2', 'at door 2 -> door 3'], [at(10, 10.4, 1.6, 270), 'd3', 'at door 3 -> door 4'], [at(10, 20, 1.6, 10), 'gA|gB', 'at the last door -> the clash pair'], [at(11, 21, 1.6, 200), 'gA|gB', 'beyond the last door: still the clash pair']];
  cases.forEach(([p, want, name]) => { const rt = H.routeTarget({ pose: p, steps, idx }); idx = rt ? rt.idx : idx; const c = rt ? H.cueOf({ pose: p, target: rt.target }) : null, tg = rt ? rt.target : null, pr = tg ? proj(p, tg) : null; nPoses++;
    const good = !!rt && tg.id === want && tg.mode === 'route' && near(c.arrowDeg, Math.round(pr.arrow * 10) / 10, 0.06) && near(c.distanceM, Math.round(pr.dist * 10) / 10, 0.06) && c.label.split(' ').length <= 3;
    if (!good) ok = false; R.push({ name, got: tg && tg.id, want, arrow: c && c.arrowDeg, want_arrow: pr && Math.round(pr.arrow * 10) / 10, dist: c && c.distanceM, label: c && c.label }); });
  // reach: 1.4 m horizontal counts as reached, 1.6 m does not; another storey (dz 4 m) never counts; monotone (walking back keeps the next door)
  const r14 = H.routeTarget({ pose: at(1.4, 0, 1.6, 0), steps, idx: 0 }), r16 = H.routeTarget({ pose: at(1.6, 0, 1.6, 0), steps, idx: 0 }), up = H.routeTarget({ pose: at(0, 0, 6.0, 0), steps, idx: 0 }), back = H.routeTarget({ pose: at(-20, -20, 1.6, 0), steps, idx: 2 });
  nPoses += 4;
  const reachOk = r14 && r14.target.id === 'd1' && r16 && r16.target.id === 'd0' && up && up.target.id === 'd0' && back && back.target.id === 'd2' && back.idx === 2;
  R.push({ r14: r14 && r14.target.id, r16: r16 && r16.target.id, otherStorey: up && up.target.id, back: back && back.target.id });
  return { ok: ok && !!reachOk, R };
}
async function W6(FT, mut) {
  const a = rig(FT, mut, { device: false }); await a.F.ask('clash'); const tN = await goThere(a);
  const b = rig(FT, mut, { device: true }); await b.F.ask('clash'); const tY = await goThere(b);
  // by voice with glasses: the line is said, then ONLY yes / no are heard (the closed gate)
  const c = rig(FT, mut, { device: true }); await c.v.start(); await c.v.final('clash'); await c.v.final('yes'); const said = c.page.said.slice(), ph = c.phrases(); c.v.stop(); nPoses++;
  const noOffer = !/ready/i.test(tN.sentence || '') && !tN.confirm && tN.sentence === 'Map to walk there is displayed.', offer = tY.sentence === 'Map to walk there is displayed. Are you ready?' && tY.confirm === 'walk ready' && a.F.READY_LINE === 'Are you ready?';
  return { ok: noOffer && offer && said.indexOf('Map to walk there is displayed. Are you ready?') >= 0 && eq(ph.slice().sort(), ['no', 'yes']), tN: tN.sentence, tY: tY.sentence, said, ph };
}
async function W7(FT, mut) {
  const R = {};
  // glasses connected, by voice: reset -> the line -> yes -> ONE recalibration (the route's entrance); restart the same; anything but yes -> none
  const a = rig(FT, mut, { device: true }); await a.v.start(); await a.v.final('clash'); await a.v.final('yes'); await a.v.final('no');   // the first offer declined: no recalibration
  R.afterNo = a.page.recal.length; const s0 = a.page.said.length;
  await a.v.final('reset'); R.resetLine = a.page.said.slice(s0).filter(x => x === 'Are you ready?').length; R.beforeYes = a.page.recal.length; R.phrases = a.phrases().slice().sort(); await a.v.final('yes'); R.afterYes1 = a.page.recal.slice();
  await a.v.final('restart'); R.restartLine = a.page.said.filter(x => x === 'Are you ready?').length; await a.v.final('yes'); R.afterYes2 = a.page.recal.slice();
  await a.v.final('reset'); await a.v.final('go'); R.afterGo = a.page.recal.length; R.stepsAfterGo = a.page.steps;   // "go" is not a yes: nothing recalibrated (the gate is closed by it)
  await a.v.final('reset'); await a.v.final('no'); R.afterNo2 = a.page.recal.length;
  R.clears = a.page.clears; R.forgets = a.page.forgets; nPoses++;
  // "clear" (owner: "Remove clear"): inside the walk-there moment it is no alias of "reset": not in the recogniser, nothing asked, nothing recalibrated
  const k = rig(FT, mut, { device: true }); await k.v.start(); await k.v.final('clash'); await k.v.final('yes'); await k.v.final('no'); const asked0 = k.page.said.filter(x => x === 'Are you ready?').length, ph = k.phrases(); await k.v.final('clear'); k.v.stop();
  R.clear = { inList: ph.indexOf('clear') >= 0, asked: k.page.said.filter(x => x === 'Are you ready?').length - asked0, recal: k.page.recal.length, moment: k.F.momentNow() };
  // never the Reset Camera feature here: the turn of "reset" in this moment is NOT kind 'reset' and clears nothing
  const b = rig(FT, mut, { device: true }); await b.F.ask('clash'); await goThere(b); const tr = await b.F.ask('reset'); R.kind = tr.kind; R.sent = tr.sentence; R.bClears = b.page.clears; R.bRecal = b.page.recal.length;
  // no glasses: "reset" says so, never recalibrates
  const c = rig(FT, mut, { device: false }); await c.F.ask('clash'); await goThere(c); const tc = await c.F.ask('reset'); R.noGlasses = tc.sentence; R.cRecal = c.page.recal.length;
  const ok = R.afterNo === 0 && R.resetLine === 1 && R.beforeYes === 0 && eq(R.phrases, ['no', 'yes']) && eq(R.afterYes1, ['d0']) && R.restartLine === 2 && eq(R.afterYes2, ['d0', 'd0']) && R.afterGo === 2 && R.stepsAfterGo === 0 && R.afterNo2 === 2 && !R.clear.inList && R.clear.asked === 0 && R.clear.recal === 0 && R.clear.moment !== null &&
    R.clears === 0 && R.kind === 'answer' && R.sent === 'Are you ready?' && R.bClears === 0 && R.bRecal === 0 && R.noGlasses === 'No glasses are connected.' && R.cRecal === 0;
  return { ok, R };
}
async function W8(FT, mut) {
  const a = rig(FT, mut, { route: false }); await a.F.ask('clash'); const t = await goThere(a), mo = a.F.momentNow(), f = flat(a); const g = await a.F.ask('go'); nPoses++;
  return { ok: t.sentence === 'There is no route to that clash.' && a.page.wtCalls === 1 && mo === null && f.indexOf('go') < 0 && g.kind === 'refusal' && a.page.steps === 0, said: t.sentence, moment: mo, goKind: g.kind };
}

function lexicon(tgz) { const os = require('os'), cp = require('child_process'); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-lex-')); let lex = null;
  try { cp.execFileSync('tar', ['-xzf', tgz, '-C', tmp, '--wildcards', '*/graph/Gr.fst']); const f = cp.execSync('find ' + tmp + ' -name Gr.fst').toString().trim(), buf = fs.readFileSync(f), key = Buffer.from('exp/chain_a/tdnn/lgraph/words.txt'), i = buf.indexOf(key);
    if (i > 0) { let p = i + key.length + 16; lex = new Set(); const cnt = Number(buf.readBigInt64LE(i + key.length + 8)); for (let k = 0; k < cnt; k++) { const l = buf.readInt32LE(p); p += 4; lex.add(buf.toString('utf8', p, p + l)); p += l + 8; } } } catch (e) { lex = null; }
  fs.rmSync(tmp, { recursive: true, force: true }); return lex; }
async function W9(FT) { const tgz = process.env.VOSK_MODEL_TGZ; if (!tgz) return { judged: false, why: 'VOSK_MODEL_TGZ not set' }; const lex = lexicon(tgz); if (!lex || !lex.size) return { judged: false, why: 'the lexicon could not be read' };
  const r = rig(FT, null, { device: true }); await r.F.ask('clash'); const w1 = ['yes', 'no', 'next', 'stop']; await r.F.ask(offerOf(r)); const w2 = r.F.momentNow();   // the words of both moments, from the facade itself
  const words = [...new Set(w1.concat(w2).flatMap(t => t.toLowerCase().split(/\s+/)))], missing = words.filter(w => !lex.has(w));
  return { judged: true, ok: missing.length === 0 && words.indexOf('stop') >= 0 && words.indexOf('restart') >= 0 && words.indexOf('move') >= 0 && words.indexOf('walk') < 0, words, missing, lex: lex.size }; }

(async () => {
  const FT = loadFT(FTsrc), GT = loadPure(GTsrc, 'go_there.js'), HC = loadPure(HCsrc, 'hud_cue.js'), res = {};
  const CASES = { W1: () => W1(FT, null), W2: () => W2(GT), W3: () => W3(GT), W4: () => W4(FT, null), W5: () => W5(HC), W6: () => W6(FT, null), W7: () => W7(FT, null), W8: () => W8(FT, null) };
  for (const k of Object.keys(CASES)) { const o = await CASES[k](); res[k] = o.ok; S((o.ok ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(o).slice(0, 1500)); }
  const mutSrc = (src, from, to) => { if (src.split(from).length < 2) throw new Error('mutation target missing: ' + from.slice(0, 50)); return src.split(from).join(to); };
  const MUTS = [
    ['walkThereHeard', 'W1', '"walk there" is still a heard word', () => W1(FT, 'walkThereHeard')],
    ['clearResets', 'W7', '"clear" still resets in the walk-there moment', () => W7(FT, 'clearResets')],
    ['ownRouter', 'W2', 'a second router: the steps come from the first and last node only', () => W2(loadPure(mutSrc(GTsrc, 'path = er.path, raw = []', 'path = [er.path[0], er.path[er.path.length - 1]], raw = []'), 'go_there.js'))],
    ['noDedupe', 'W2', 'the exit and its own doorwp are two doors', () => W2(loadPure(mutSrc(mutSrc(GTsrc, 'if (path[i + 1] === dg) continue; ', ''), 'if (raw.length && raw[raw.length - 1].guid === g) continue; ', ''), 'go_there.js'))],
    ['goAsYes', 'W4', '"go" taken as yes in this moment', () => W4(FT, 'goAsYes')],
    ['straight', 'W5', 'the cue target is always the clash (a straight line through walls)', () => W5(HC, loadPure(mutSrc(HCsrc, 'var i = advanceIdx(Math.min(o.idx || 0, T.length - 1), o.pose, T), s = T[i];', 'var i = T.length - 1, s = T[i];'), 'hud_cue.js'))],
    ['offerNoDevice', 'W6', 'the offer is made with no glasses connected', () => W6(FT, 'offerNoDevice')],
    ['resetNoYes', 'W7', '"reset" recalibrates without the yes', () => W7(FT, 'resetNoYes')],
    ['resetIsCamera', 'W7', '"reset" runs Reset Camera in this moment', () => W7(FT, 'resetIsCamera')]];
  let red = 0;
  for (const [m, k, what, fn] of MUTS) { let o; try { o = await fn(); } catch (e) { o = { ok: true, err: e.message }; } const d = !o.ok; if (d) red++; S((d ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + m + ' (' + what + '): ' + k + (d ? ' FAILS as it must — ' + JSON.stringify(o).slice(0, 220) : ' did not notice ' + (o.err || ''))); }
  const o9 = await W9(FT); S(o9.judged ? (o9.ok ? 'PASS' : 'FAIL') + ' W9 the recogniser\'s lexicon (' + o9.lex + ' symbols) holds the ' + o9.words.length + ' words of the walk-there moments ' + JSON.stringify(o9.words) + (o9.missing.length ? ' · MISSING ' + JSON.stringify(o9.missing) : '') : 'NOT-JUDGED W9 (' + o9.why + ') — set VOSK_MODEL_TGZ to judge it');
  const ks = Object.keys(CASES), fail = ks.filter(k => res[k] !== true).length + (o9.judged && !o9.ok ? 1 : 0), judged = nRoutes > 0 && nPoses > 0;
  const v = !judged || red < MUTS.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-WALK-THERE checks=' + (ks.length + (o9.judged ? 1 : 0)) + ' fail=' + fail + ' red=' + red + '/' + MUTS.length + ' routes=' + nRoutes + ' poses=' + nPoses + ' lexicon=' + (o9.judged ? 'judged' : 'not-judged') + ' verdict=' + v);
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
