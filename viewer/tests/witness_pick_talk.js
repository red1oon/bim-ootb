// ⚠ DO NOT REMOVE — WITNESS W-PICK-TALK (prompts/NLP_GUIDED_CATEGORIES.md "PICK build spec — the hands-free picking list" + the owner's CHECK RULE, FINAL). READ viewer/tests/witness_pick_talk.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: a picker can walk a whole pick list by voice without ever speaking a bin code (NL rule 2), with a narrow list per moment (rule 3), and nothing is posted on a guess (rule 5):
//   "check" offers the bins along the way as leading questions (target, next, previous, then the nearest others), the recogniser holds no bin word; "yes" at the target goes through the walk's ONE gate
//   (scanInput via=voice-check) then a quantity count-down (short pick, never over); "yes" at another bin moves the anchor and posts NOTHING; the end says "Shipment completed." only when it IS (CO);
//   walking between bins is not silence (rule 7).
// SCOPE: the REAL viewer/find_talk.js facade (+ its pure pickAlong, which the page's pickNow also calls) + the REAL nl/voice.js + the REAL WHRoute (viewer/wh_route.js) over the REAL GardenWorld rows
//   (buildings/warehouse_gardenworld.db m_bom_line + bins, erp/ad_seed.db the walk's own draft SQL). The 3D page / wh_walk.js is a stub that counts the gate calls and the commits.
//   Not judged here: the real page (P-PICK-TALK), real speech, the cue's arrow.
// RUN: node viewer/tests/witness_pick_talk.js
//   K1 each step's line == the route's bin + qty + product, in route order · K2 "check" offers exactly the along-the-way order (target, next, previous, nearest others), recogniser = yes / no / stop, no bin word;
//     "stop" mid-round posts nothing and "check" is heard again
//   K3 yes at the target -> scanInput ONCE via=voice-check with the target, then "<qty> picked?" · K4 yes at another bin -> 0 gate calls, 0 commits, the anchor moved, the target unchanged
//   K5 qty no x2 -> committed == qty-2, never > qty · K6 all done -> "All <n> picked." + "Shipment completed." only when docStatus == CO (both branches run) · K7 the walking list holds no bin word
//   K8 picking quiet: 6 silence clocks pass, no silence line, the mic on, "silence held reason=picking" once
//   K9 the arrow (viewer/hud_cue.js pickTarget + cuePose + cueOf): target = the step's bin, label = its name (3 words), distance = anchor -> bin over the model's own centres, the camera (flown to the bin)
//     never the pose; no anchor yet -> no arrow
//   K10 the Menu: a rail holding the pick pill (its data gate: a model with locator bins) offers "Do you want to start picking?"; "yes" (+ the final gate's yes) runs the pill's own handler once; a rail
//     without it never says the line
//   MUTS targetAlone -> K2 · stopKeepsRound (a stopped round leaves "check" unheard) -> K2 · postOffTarget -> K4 · overPick -> K5 · pickSilence -> K8 · camPose (the camera taken as the person) -> K9 · noPickLine (the line removed from the source) -> K10 · stepTwice (onStep speaks inside a Talk turn too) -> K11 · stepMute (onStep never speaks: the source's line removed) -> K11 (each must FAIL)
//   K11 after a pick the next step line is spoken ONCE: a Talk "yes" moves the walk inside the turn -> the turn says it, onStep quiet; a finger confirm -> onStep says it (WAREHOUSE STREAM item 1)
// VERDICT: §W-PICK-TALK checks=<n> fail=<n> red=<k>/9 steps=<n> bins=<n> verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const WHRoute = require(path.join(ROOT, 'viewer/wh_route.js'));
const HC = require(path.join(ROOT, 'viewer/hud_cue.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const LOG = path.join(__dirname, 'witness_pick_talk.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SILENCE = "I didn't hear anything.";

async function loadData() {
  const SQLJS = path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js');
  const SQL = await require(SQLJS)({ locateFile: f => path.join(SQLJS, 'dist', f) });
  const open = f => new SQL.Database(fs.readFileSync(path.join(ROOT, f)));
  const all = (db, q) => { const r = db.exec(q)[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const bdb = open('buildings/warehouse_gardenworld.db'), edb = open('erp/ad_seed.db');
  const bins = {}; all(bdb, "SELECT m.guid AS id, t.center_x AS x, t.center_y AS y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcBuildingElementProxy'").forEach(r => { bins[String(r.id)] = { x: +r.x, y: +r.y }; });
  const tree = WHRoute.treeFromBom(all(bdb, 'SELECT bom_id, child_product_id, role, ordinal, element_ref FROM m_bom_line'));
  // the walk's own draft (viewer/wh_walk.js draftPick, the no-drafted-movement branch): qty = min(m_movementline 100 qty, qtyonhand)
  const seedQ = all(edb, 'SELECT movementqty AS q FROM m_movementline WHERE m_movementline_id=100')[0].q, toLoc = all(edb, "SELECT m_locator_id AS id FROM m_locator WHERE value='HQ Transit'")[0].id;
  const lines = all(edb, 'SELECT m_product_id, m_locator_id, qtyonhand FROM m_storageonhand WHERE (m_locator_id=101 AND m_product_id IN (123,127)) OR (m_locator_id=102 AND m_product_id=123) ORDER BY m_locator_id, m_product_id')
    .map((r, i) => ({ line: (i + 1) * 10, m_product_id: r.m_product_id, qty: Math.min(seedQ, r.qtyonhand), m_locator_id: r.m_locator_id, m_locatorto_id: toLoc }));
  const steps = WHRoute.route(lines, tree), names = {}, locVal = {};
  all(edb, 'SELECT m_product_id AS id, Name AS n FROM m_product').forEach(r => { names[r.id] = r.n; });
  all(edb, 'SELECT m_locator_id AS id, Value AS v FROM m_locator').forEach(r => { locVal[String(r.id)] = r.v; });
  return { bins, steps, names, locVal };
}

// the independent truth of K2: the spec's order, computed here from the spec text, not from pickAlong
function alongTruth(D, idx, anchor) {
  const st = D.steps, tgt = String(st[idx].m_locator_id), first = [tgt];
  if (st[idx + 1]) first.push(String(st[idx + 1].m_locator_id)); if (idx > 0) first.push(String(st[idx - 1].m_locator_id));
  const head = first.filter((x, i) => first.indexOf(x) === i), from = D.bins[anchor || tgt] || D.bins[tgt];
  const rest = Object.keys(D.bins).filter(id => head.indexOf(id) < 0).map(id => [id, Math.hypot(D.bins[id].x - from.x, D.bins[id].y - from.y)]).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).map(a => a[0]);
  return head.concat(rest);
}

function rig(FT, D, mut, opts) {
  opts = opts || {};
  const page = { idx: 0, done: [], status: 'DR', anchor: null, scans: [], commits: [], said: [], logs: [], states: [], completeTo: opts.completeTo || 'CO' };
  const nameOf = id => D.locVal[id] || id;
  let F = null, v = null; const onStep = () => { const t = F.stepLine(); if (t) { page.stepSaid.push(t); v.speak(t); } };   // the page's WHWalk.onStep (viewer/find_talk.js mount): F.stepLine -> A.talkSay -> the voice's speak
  page.stepSaid = []; page.finger = () => { const s = D.steps[page.idx]; page.commits.push({ step: page.idx, bin: String(s.m_locator_id), q: Number(s.line.qty), of: Number(s.line.qty), via: 'finger' }); page.done.push({ qty: Number(s.line.qty) }); page.idx++; if (page.idx < D.steps.length) onStep(); };   // a finger confirm: the walk moves on by itself
  const pickNow = () => {
    const s = D.steps[page.idx];
    if (!s) return { done: true, picked: page.done.filter(d => d.qty > 0).length, of: D.steps.length, status: page.status };
    const tgt = String(s.m_locator_id);
    return { step: { i: page.idx, of: D.steps.length, bin: tgt, binName: nameOf(tgt), qty: Number(s.line.qty), product: D.names[s.line.m_product_id] }, along: FT.pickAlong(D.steps, page.idx, D.bins, page.anchor, nameOf) };
  };
  F = FT.facade({ mut, log: m => page.logs.push(m), terms: () => [], run: async t => ({ verdict: 'OK', summary: '1 — ' + t, plan: null }),
    listRows: () => [], listAt: () => null, rowsOnScreen: () => [], clear() {}, forget() {}, glasses: () => false, cameraReady: () => true,
    pickNow, pickAnchor: id => { page.anchor = String(id); },
    pickMatch: () => { const s = D.steps[page.idx]; page.scans.push({ code: String(s.m_locator_id), via: 'voice-check' }); return true; },   // the page's pickMatch = scanInput(<current target>, 'voice-check'); MATCH by construction
    pickConfirm: async q => { const s = D.steps[page.idx]; page.commits.push({ step: page.idx, bin: String(s.m_locator_id), q, of: Number(s.line.qty) }); page.done.push({ qty: q }); page.idx++; if (page.idx >= D.steps.length) page.status = page.completeTo; else onStep(); return true; },   // the real confirmQty -> advance() -> WHWalk.onStep, INSIDE the Talk turn
    pickDistance: () => { const s = D.steps[page.idx], a = D.bins[page.anchor], t = s && D.bins[String(s.m_locator_id)]; return a && t ? Math.round(Math.hypot(t.x - a.x, t.y - a.y)) : null; } });
  const eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
  v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: opts.walkWait || 60000, ask: t => F.ask(t),
    log: m => page.logs.push(m), onState: e => page.states.push(e), silenceMs: opts.sil || 60000, idleStopMs: opts.idle || 60000 });
  return { page, F, v, pickNow };
}
async function heard(r, w) { const n = r.page.said.length, l0 = r.page.logs.length; await r.v.final(w); for (let i = 0; i < 40; i++) { if (r.page.said.length > n) break; await sleep(5); } await sleep(10);
  if (process.env.TRACE) console.log('TRACE ' + JSON.stringify(w) + ' -> ' + JSON.stringify(r.page.said.slice(n)) + '\n    ' + r.page.logs.slice(l0).join('\n    '));
  return r.page.said.slice(n); }
const binWords = D => { const w = new Set(); Object.keys(D.locVal).forEach(id => { if (D.bins[id]) String(D.locVal[id]).toLowerCase().split(/\s+/).forEach(x => x.length > 2 && w.add(x)); }); Object.keys(D.bins).forEach(id => w.add(id)); return w; };
const hasBinWord = (D, list) => { const W = binWords(D); return list.filter(p => String(p).toLowerCase().split(/\s+/).some(x => W.has(x)) || /^pick (at|qty)/.test(p)); };

async function scenario(FT, D, mut, completeTo) {
  const R = { lines: [], check: [] }, r = rig(FT, D, mut, { completeTo }); await r.v.start(); await sleep(20);
  // step 1: K1 line, K7 walking list, K2 offers, K3 yes at the target, qty yes
  R.lines.push(r.F.pickLine()); R.walkPhr = r.v.phrases().slice();
  let s = await heard(r, 'check'); const ofs1 = []; ofs1.push(s.slice(-1)[0]);
  R.offerIds = r.F.choicesNow(99).map(x => /^pick at ([^#]+)#/.exec(x)[1]); R.offerPhr = r.v.phrases().slice();
  for (let k = 0; k < Math.min(3, R.offerIds.length) - 1; k++) { s = await heard(r, 'no'); ofs1.push(s.slice(-1)[0]); }
  R.offerLines = ofs1; await heard(r, 'stop');   // nothing chosen: back to the walking words
  R.afterStop = { scans: r.page.scans.length, commits: r.page.commits.length, phr: r.v.phrases().slice() };
  await heard(r, 'check'); const sc0 = r.page.scans.length; s = await heard(r, 'yes');
  R.k3 = { scans: r.page.scans.slice(sc0), asked: s.slice(-1)[0], qty: D.steps[0].line.qty, qtyPhr: r.v.phrases().slice() };
  s = await heard(r, 'yes'); R.k3.after = s.slice(-1)[0]; R.lines.push(r.F.pickLine());
  // step 2: K4 yes at ANOTHER bin (the second offer), then K5 the short pick
  await heard(r, 'check'); const tgt2 = r.pickNow().step.bin; await heard(r, 'no'); const offered2 = r.F.choicesNow(99).map(x => /^pick at ([^#]+)#/.exec(x)[1]);
  const c0 = r.page.commits.length, sc1 = r.page.scans.length; s = await heard(r, 'yes');
  R.k4 = { target: tgt2, chosen: offered2[1], anchor: r.page.anchor, commits: r.page.commits.length - c0, scans: r.page.scans.length - sc1, targetAfter: r.pickNow().step.bin, said: s.slice(-1)[0], idx: r.page.idx };
  await heard(r, 'check'); await heard(r, 'yes'); const q2 = []; s = r.page.said.slice(-1); q2.push(s[0]);
  s = await heard(r, 'no'); q2.push(s.slice(-1)[0]); s = await heard(r, 'no'); q2.push(s.slice(-1)[0]); await heard(r, 'yes');
  R.k5 = { asked: q2, commit: r.page.commits.slice(-1)[0] }; R.lines.push(r.F.pickLine());
  // step 3: through to the end
  await heard(r, 'check'); await heard(r, 'yes'); s = await heard(r, 'yes'); R.k6 = { last: s.slice(-1)[0], status: r.page.status, n: D.steps.length };
  R.commits = r.page.commits.slice(); R.logs = r.page.logs.filter(l => /§PICK_/.test(l)); r.v.stop(); return R;
}
// K11 (WAREHOUSE STREAM item 1, owner-decided): after a pick the next step line is spoken ONCE. A Talk "yes" to "<qty> picked?" moves the walk INSIDE the turn (confirmQty -> advance -> onStep): the turn's
//   answer says the line, onStep stays quiet. A finger confirm moves the walk with no turn: onStep says it, once.
async function once(FT, D, mut) {
  const r = rig(FT, D, mut); await r.v.start(); await sleep(20); const line = i => 'Bin ' + D.locVal[String(D.steps[i].m_locator_id)] + '. ' + D.steps[i].line.qty + ' ' + D.names[D.steps[i].line.m_product_id] + '.';
  await heard(r, 'check'); await heard(r, 'yes'); const n0 = r.page.said.length; await heard(r, 'yes'); await sleep(30);
  const talk = r.page.said.slice(n0).filter(x => x === line(1)).length, talkOn = r.page.stepSaid.length;
  const n1 = r.page.said.length; r.page.finger(); await sleep(60); const finger = r.page.said.slice(n1).filter(x => x === line(2)).length;
  r.v.stop(); return { talk, talkOnStep: talkOn, finger, fingerOnStep: r.page.stepSaid.length - talkOn, want1: line(1), want2: line(2) };
}
async function quiet(FT, D, mut) {
  const r = rig(FT, D, mut, { sil: 120, idle: 240, walkWait: 1 }); await r.v.start(); await sleep(50); r.page.said.length = 0; const s0 = r.page.states.length; await sleep(6 * 360);
  const R = { silences: r.page.said.filter(x => x === SILENCE).length, off: r.page.states.slice(s0).some(e => e.kind === 'mic-off'), phase: r.v.state().phase, held: r.page.logs.filter(l => /§NL_VOICE silence held reason=picking/.test(l)).length };
  r.v.stop(); return R;
}
function arrow(D, mut) {   // the cue the phone / glasses would show at step 2 (target 101) after "yes" at bin 102, while the view has been FLOWN to the target bin (focusStep)
  const step = { bin: String(D.steps[1].m_locator_id), binName: D.locVal[String(D.steps[1].m_locator_id)] }, cam = Object.assign({ headingDeg: 0, src: 'walk' }, D.bins[step.bin]);
  const t0 = HC.pickTarget({ step, bins: D.bins, anchor: '102', headingDeg: 0 }), p = HC.cuePose(cam, t0, mut), c = t0 ? HC.cueOf({ pose: p, target: t0.target }) : null;
  const a = D.bins['102'], b = D.bins[step.bin], want = Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 10) / 10;
  return { c, want, none: HC.pickTarget({ step, bins: D.bins, anchor: null, headingDeg: 0 }), name: step.binName };
}
async function menu(FT, withPick) {   // the Menu chain over a rail of the warehouse model (the opening round's features are not on this stub page)
  const runs = [], said = [], logs = [];
  const rail = [{ id: 'save', name: 'Save', consequence: 'safe', members: [] }].concat(withPick ? [{ id: 'whwalk', name: 'Pick Walk', consequence: 'final', members: [] }] : []);
  const F = FT.facade({ log: m => logs.push(m), terms: () => [], run: async t => ({ verdict: 'OK', summary: t, plan: null }), listRows: () => [], listAt: () => null, rowsOnScreen: () => [], clear() {}, forget() {},
    menuFeature: () => ({ ok: false, reason: 'not on this page' }), menuRail: () => rail, menuRun: id => { runs.push(id); return { ok: true }; }, showMenu() {}, hideMenu() {} });
  const eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
  const v = V.create({ core: F, engine: eng, missQuietMs: 0, say: async t => { said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 60000, ask: t => F.ask(t), log: m => logs.push(m), onState: () => {}, silenceMs: 60000, idleStopMs: 60000 });
  const r = { v, page: { said, logs } }; await v.start(); await heard(r, 'menu');
  const line = 'Do you want to start picking?'; let k = 0; while (said[said.length - 1] !== line && k++ < 4 && withPick) await heard(r, 'no');
  const offered = said.indexOf(line) >= 0; if (offered) { await heard(r, 'yes'); if (!runs.length) await heard(r, 'yes'); }
  v.stop(); return { offered, runs, said: said.slice() };
}
function judges(D) {
  const st = D.steps, lineOf = i => 'Bin ' + D.locVal[String(st[i].m_locator_id)] + '. ' + st[i].line.qty + ' ' + D.names[st[i].line.m_product_id] + '.';
  return {
    K1: R => { const want = [0, 1, 2].map(lineOf); return [JSON.stringify(R.lines) === JSON.stringify(want) && R.offerLines[0] === 'Are you at bin ' + D.locVal[String(st[0].m_locator_id)] + '?', 'lines ' + JSON.stringify(R.lines) + ' want ' + JSON.stringify(want)]; },
    K2: R => { const want = alongTruth(D, 0, null), ok = JSON.stringify(R.offerIds) === JSON.stringify(want), bad = hasBinWord(D, R.offerPhr), yn = ['yes', 'no', 'stop'].every(w => R.offerPhr.indexOf(w) >= 0);
      const lw = R.offerIds.slice(0, R.offerLines.length).map(id => 'Are you at bin ' + D.locVal[id] + '?');
      return [ok && !bad.length && yn && JSON.stringify(R.offerLines) === JSON.stringify(lw) && R.afterStop.scans === 0 && R.afterStop.commits === 0 && R.afterStop.phr.indexOf('check') >= 0, 'offers ' + R.offerIds.join(',') + ' want ' + want.join(',') + ' · spoken ' + JSON.stringify(R.offerLines) + ' · bin words in the list ' + JSON.stringify(bad) + ' · yes/no/stop=' + yn + ' · after stop scans=' + R.afterStop.scans + ' commits=' + R.afterStop.commits + ' check heard again=' + (R.afterStop.phr.indexOf('check') >= 0)]; },
    K3: R => { const t = String(st[0].m_locator_id); return [R.k3.scans.length === 1 && R.k3.scans[0].code === t && R.k3.scans[0].via === 'voice-check' && R.k3.asked === R.k3.qty + ' picked?' && !hasBinWord(D, R.k3.qtyPhr).length, 'gate ' + JSON.stringify(R.k3.scans) + ' then ' + JSON.stringify(R.k3.asked) + ' · after yes ' + JSON.stringify(R.k3.after)]; },
    K4: R => [R.k4.chosen !== R.k4.target && R.k4.anchor === R.k4.chosen && R.k4.commits === 0 && R.k4.scans === 0 && R.k4.targetAfter === R.k4.target && R.k4.idx === 1 && /^Bin .+ is \d+ metres from here\.$/.test(R.k4.said), JSON.stringify(R.k4)],
    K5: R => { const q = Number(st[1].line.qty), want = [q, q - 1, q - 2].map(n => n + ' picked?'); return [JSON.stringify(R.k5.asked) === JSON.stringify(want) && R.k5.commit && R.k5.commit.q === q - 2 && R.commits.every(c => c.q <= c.of && c.q >= 1), 'asked ' + JSON.stringify(R.k5.asked) + ' committed ' + JSON.stringify(R.k5.commit) + ' all ' + JSON.stringify(R.commits.map(c => c.q + '/' + c.of))]; },
    K6: (R, Rdr) => { const a = 'All ' + R.k6.n + ' picked. Shipment completed.', b = 'All ' + Rdr.k6.n + ' picked.'; return [R.k6.status === 'CO' && R.k6.last === a && Rdr.k6.status === 'DR' && Rdr.k6.last === b, 'CO: ' + JSON.stringify(R.k6.last) + ' · DR: ' + JSON.stringify(Rdr.k6.last)]; },
    K7: R => { const bad = hasBinWord(D, R.walkPhr); return [R.walkPhr.indexOf('check') >= 0 && !bad.length, 'walking list n=' + R.walkPhr.length + ' check=' + (R.walkPhr.indexOf('check') >= 0) + ' bin words ' + JSON.stringify(bad)]; },
    K9: X => { const w3 = String(X.name).split(/\s+/).slice(0, 3).join(' '); return [!!X.c && X.c.distanceM === X.want && X.want > 0 && X.c.label === w3 && X.c.pose === 'anchor' && X.c.target.kind === 'bin' && X.none === null, 'cue ' + JSON.stringify(X.c && { d: X.c.distanceM, label: X.c.label, pose: X.c.pose, id: X.c.target.id }) + ' want d=' + X.want + ' label=' + JSON.stringify(w3) + ' · no anchor -> ' + JSON.stringify(X.none)]; },
    K10: (M, M0) => [M.offered && JSON.stringify(M.runs) === '["whwalk"]' && !M0.offered && !M0.runs.length, 'with the pick pill: said ' + JSON.stringify(M.said) + ' ran ' + JSON.stringify(M.runs) + ' · without: said ' + JSON.stringify(M0.said)],
    K8: Q => [Q.silences === 0 && !Q.off && Q.phase === 'listening' && Q.held === 1, JSON.stringify(Q)],
    K11: O => [O.talk === 1 && O.talkOnStep === 0 && O.finger === 1 && O.fingerOnStep === 1, 'after a Talk yes the next line said ' + O.talk + 'x (onStep spoke ' + O.talkOnStep + ') ' + JSON.stringify(O.want1) + ' · after a finger confirm said ' + O.finger + 'x (onStep spoke ' + O.fingerOnStep + ') ' + JSON.stringify(O.want2) + ' · want 1x each, onStep 0 then 1'] };
}
(async () => {
  let checks = 0, fail = 0, red = 0, vac = false, D = null; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    D = await loadData(); const FT = loadFT(FTsrc), J = judges(D);
    S('§PICK_DATA steps=' + D.steps.length + ' order=' + D.steps.map(s => s.m_locator_id + ':' + s.line.qty).join(',') + ' bins=' + Object.keys(D.bins).length + ' unroutable=' + D.steps.filter(s => s.unroutable).length);
    if (D.steps.length < 3 || Object.keys(D.bins).length < 3 || D.steps.some(s => s.unroutable)) { vac = true; S('§W-PICK-TALK VACUOUS the route has too few steps / bins to judge'); }
    const R = await scenario(FT, D, null, 'CO'), Rdr = await scenario(FT, D, null, 'DR'), Q = await quiet(FT, D, null);
    R.logs.slice(0, 12).forEach(l => S('  ' + l));
    for (const k of Object.keys(J)) { let v; try { v = k === 'K6' ? J[k](R, Rdr) : k === 'K8' ? J[k](Q) : k === 'K9' ? J[k](arrow(D, null)) : k === 'K10' ? J[k](await menu(FT, true), await menu(FT, false)) : k === 'K11' ? J[k](await once(FT, D, null)) : J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
    for (const [mut, k] of [['targetAlone', 'K2'], ['stopKeepsRound', 'K2'], ['postOffTarget', 'K4'], ['overPick', 'K5'], ['pickSilence', 'K8'], ['camPose', 'K9'], ['noPickLine', 'K10'], ['stepTwice', 'K11'], ['stepMute', 'K11']]) {
      let v; try { if (k === 'K10') { const FTm = loadFT(FTsrc.replace(", whwalk: { key: 'talk_menu_pick', en: 'Do you want to start picking?' }", '')); v = J.K10(await menu(FTm, true), await menu(FTm, false)); if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); continue; } if (k === 'K9') { v = J.K9(arrow(D, mut)); if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); continue; } if (k === 'K11') { v = J.K11(await once(mut === 'stepMute' ? loadFT(FTsrc.replace("return t && pk.phase === 'walk' ? t : null;", 'return null;')) : loadFT(FTsrc), D, mut === 'stepMute' ? null : mut)); if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); continue; } const M = k === 'K8' ? await quiet(loadFT(FTsrc), D, mut) : await scenario(loadFT(FTsrc), D, mut, 'CO'); v = J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
      if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]);
    }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-PICK-TALK checks=' + checks + ' fail=' + fail + ' red=' + red + '/9 steps=' + (D ? D.steps.length : 0) + ' bins=' + (D ? Object.keys(D.bins).length : 0) + ' verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 9 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
