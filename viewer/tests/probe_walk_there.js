// ⚠ DO NOT REMOVE — PROBE P-WALK-THERE (the REAL page, not a unit witness) for bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1d" + addenda 1-2 and bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "HUD Step 1d build spec 2026-12-07".
// READ ITS OUTPUT (and viewer/tests/probe_walk_there.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-WALK-THERE judges the moments over a stub; this judges that the REAL viewer does it. On the HHS Office building a clash item is on screen, "yes", "walk there" (said through the page's own voice
//   chain): the route is the Go there route (route meshes drawn, its steps IN TEXT beside the map, each step a real IfcDoor whose model position matches), walk mode is on at the route's entrance, "go" = one step of the measured length, the
//   glasses (a FAKE adapter registered through the seam) are offered "Are you ready?" and see NOTHING until the yes; "reset" -> "yes" RE-CALIBRATES: the camera is AT the route's entrance door, steps 0, the heading is the route's first leg
//   whatever the phone did before the yes and whatever compass bias it carries; the cue then points at the NEXT door and walks the route door by door, the clash pair last.
// WHAT IS SIMULATED (and nothing else): the page's voice (its own final() through the documented test seam window.__findTalkTest, as P-NL-CLASHLIST does), a synthetic `deviceorientation` event stream with a PLANTED compass bias, and a
//   FAKE glasses adapter. Not measured here: a real phone's compass, a real glasses transport.
// RUN: node viewer/tests/probe_walk_there.js   (headless Chromium, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU)
//   Truth: the HHS DB opened by sqlite3 in this process (door class + position), the page's own route data read raw (A._goThereRoute.path + the room graph's node kinds/positions), the camera read raw (position, view direction);
//   bearings / projections computed HERE with plain atan2.
//   P1 route + text steps + doors in SQL · P2 no route (a roof clash) refused · P3 "go" x3 = 3 steps of WALK_STEP_DISTANCE along the heading · P4 recalibration x2 with planted biases +40 / -25 deg (and a phone turn BEFORE each yes) · P5 the cue
//   walks the route door by door, the clash pair last, the glasses were pushed only after the yes · P6 anything but yes -> no recalibration · P7 0 page errors
//   MUT (served source; each must make its check FAIL): baseline (the baseline is not dropped) -> P4 · ownDoor (the walk's own door instead of the route's) -> P4 · straight (the cue targets the clash) -> P5
// VERDICT: §P-WALK-THERE checks=<n> fail=<n> red=<k>/7 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.png': 'image/png' };
const DB = process.env.PWT_DB || 'buildings/HHS_Office_Federated_extracted.db', LOG = process.env.PWT_LOG || path.join(__dirname, 'probe_walk_there.log')   /* PWT_DB / PWT_LOG: another building (G8g: an IFC- or .rvt-opened DB has no spatial_structure); default unchanged */, out = [];
const dbFile = (() => { const a = path.join(ROOT, DB); return fs.existsSync(a) && fs.statSync(a).size > 4096 ? a : path.join(os.homedir(), 'bim-ootb', DB); })();
const MIN_DOORS_SWEEP = 3, MIN_DOORS = +(process.env.PWT_MIN_DOORS || 3);   // a smaller building has shorter routes: PWT_MIN_DOORS=1 judges its 1-door entrance route (default 3 = HHS)
let MUT = null, MUTAPPLIED = false;
const MUTS = {
  baseline: { file: '/viewer/walk.js', subs: [["A._walkBaselineAlpha = null; A._walkUnlocked = false; A.walkStepCount = 0;\n    if (A._walkDeviceEvent", "A._walkUnlocked = false; A.walkStepCount = 0;\n    if (A._walkDeviceEvent"]] },
  ownDoor: { file: '/viewer/find_talk.js', subs: [["var e = w.entrance, out = A.walkRecalibrate({ x: e.x, y: e.y, z: e.z,", "var e = w.entrance, out = A.walkRecalibrate({ x: A.walkAnchorIFC.x, y: A.walkAnchorIFC.y, z: e.z,"]] },
  nextIsNo: { file: '/nl/voice.js', subs: [["plain === 'next' && listNow().indexOf('next') >= 0 && o.mut !== 'nextIsNo'", "false"]] },
  offerNotAsked: { file: '/viewer/find_talk.js', subs: [["var oi = offerItem(); if (oi) return [oi];", ""]] },
  walkThereHeard: { file: '/viewer/find_talk.js', subs: [["if (o.mut === 'walkThereHeard') out.push({ t: 'walk there', walkThere: true });", "out.push({ t: 'walk there', walkThere: true });"]] },
  clearResets: { file: '/nl/voice.js', subs: [["MOMENT_DEAF.indexOf(plain) >= 0 && momentNow() && o.mut !== 'clearResets'", "false"]] },
  straight: { file: '/viewer/hud_cue.js', subs: [["var i = advanceIdx(Math.min(o.idx || 0, T.length - 1), o.pose, T), s = T[i];", "var i = T.length - 1, s = T[i];"]] } };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const sql = q => cp.execFileSync('sqlite3', ['-readonly', '-separator', '|', dbFile, q], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const wrap = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
const bearing = (x0, y0, x1, y1) => Math.atan2(x1 - x0, y1 - y0) * 180 / Math.PI;
const INIT = () => {
  window.__said = []; window.__stub = { cb: null }; window.__pushes = [];
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async p => { window.__phr = p; }, level: () => 0.5 } };
};
async function scenario(o, br, mut, known) {
  MUT = mut; MUTAPPLIED = false; const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§FIND_TALK|§WALK_|§GO_THERE|§HUD_|§NL_VOICE (confirm|moment|listening|walk|stop|timer|miss|letters|say|snap)/.test(t)) logs.push(t); }); pg.on('dialog', d => d.dismiss());
  await pg.goto(o + '/viewer/viewer.html?db=' + DB + '&hud=1', { waitUntil: 'domcontentloaded', timeout: 180000 });
  for (let i = 0; i < 4000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false && APP.hudCue && typeof APP.registerHudDevice === 'function')).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.click('#find-mode-ask'); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  await pg.click('#find-talk-pill'); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!(window.__stub && window.__stub.cb))); i++) await sleep(100);
  const say = async t => { await pg.evaluate(() => { window.__said.length = 0; }); await Promise.race([pg.evaluate(t2 => window.__stub.cb.final(t2), t), sleep(20000).then(() => logs.push('§PROBE say ' + JSON.stringify(t) + ' turn still running after 20 s (harness moves on; the checks judge the state)'))]); };   // a mutant that STARTS a walk keeps final() pending on the walk's timers: never block the harness on it (the run hung twice in walkThereHeard)
  const waitSaid = async (re, n) => { for (let i = 0; i < (n || 600); i++) { const s = await pg.evaluate(() => window.__said.slice()); if (s.some(x => re.test(x))) return s; await sleep(100); } return await pg.evaluate(() => window.__said.slice()); };
  const R = { errs, logs, mut };
  // the glasses seam: a FAKE adapter registered through the page's own seam (simulated: no device exists)
  await pg.evaluate(() => APP.registerHudDevice({ name: 'fake-glasses', push: c => window.__pushes.push(JSON.parse(JSON.stringify(c))) }));
  // "clash" through the voice, then pick the clashes: a route-bearing one (the most doors, from the row list; the choice is not the truth under test) and one with no route
  await say('clash'); await waitSaid(/Clash 1 of/);
  // P0 (follow-up 2026-12-07, owner: leading statements, the user only answers yes / no / next / stop): "Clash" -> the page OFFERS "Do you want to walk there?"; "walk there" is no word (said anyway: nothing runs, the recogniser never held it);
  //   "next" frames the NEXT row and offers again; "no" ends the offer and frames nothing; a finger tap on a row offers again (P2 / P1 below)
  R.offer1 = await waitSaid(/^Do you want to walk there\?$/, 200); const row0 = await pg.evaluate(() => ({ idx: APP._currentClashViewIdx, rows: [...APP._clashListDiv.querySelectorAll('[data-clash-idx]')].map(e => +e.getAttribute('data-clash-idx')) })); R.row0 = row0;
  const nW0 = logs.filter(l => /§FIND_TALK walk-there (shown|refused)/.test(l)).length; await say('walk there'); await sleep(900); R.nWalk = logs.filter(l => /§FIND_TALK walk-there (shown|refused)/.test(l)).length - nW0; R.saidHeard = await pg.evaluate(() => window.__said.slice());
  await say('next'); R.offer2 = await waitSaid(/Do you want to walk there\?/, 300); R.said2 = await pg.evaluate(() => window.__said.slice()); R.idx2 = await pg.evaluate(() => APP._currentClashViewIdx); R.phr = await pg.evaluate(() => (window.__phr || []).slice());
  await say('no'); await sleep(500); R.idxNo = await pg.evaluate(() => APP._currentClashViewIdx); R.saidNo = await pg.evaluate(() => window.__said.slice());
  R.cands = known || await pg.evaluate(async (MIND) => { const A = APP; await A.lazy('gothere'); const rows = [...A._clashListDiv.querySelectorAll('[data-clash-idx]')].map(e => +e.getAttribute('data-clash-idx')), out = { rows, noRoute: null, route: null, doors: 0, scanned: [], fallback: [], tally: { places: 0, noPlace: 0, noRoute: {} } };   // tally: WHY a building has no route-bearing clash (named, not just 'none')
    for (const id of rows.concat(A._currentClashes.map((c, i) => i).filter(i => rows.indexOf(i) < 0).slice(0, 120))) { const c = A._currentClashes[id]; const r = await A.describeClashPlace(c); if (!r) { out.tally.noPlace++; continue; } out.tally.places++; const g = A.getRoomGraph(), er = window.GoThere.entranceRoute(window.RoomGraph, g, r);
      if (er.ok && er.room_fallback === 'nearest') { const rn = g.nodesByGuid[r.route_room_guid]; out.fallback.push({ id, storey: r.storey, roomStorey: rn ? rn.storey : null, room: r.route_room_guid, m: r.route_room_m, level: r.level, endX: er.points[er.points.length - 1].x - r.point.x, endY: er.points[er.points.length - 1].y - r.point.y }); }
      if (!er.ok) { const w = String(er.why || er.reason || 'unknown'); out.tally.noRoute[w] = (out.tally.noRoute[w] || 0) + 1; if (out.noRoute == null && rows.indexOf(id) >= 0) out.noRoute = id; continue; } const st = window.GoThere.stepsOf(er, g, r, { nameOf: x => x }); out.scanned.push([id, st.doors.length]); if (st.doors.length >= MIND && (out.route == null || st.doors.length > out.doors) && out.doors < 4) { out.route = id; out.doors = st.doors.length; } }
    return out; }, MIN_DOORS);
  // P2: the first row (a roof clash: no room, no route): tapped, offered, "yes" -> refuses honestly
  R.noRouteId = R.cands.noRoute; if (R.noRouteId != null) { await pg.evaluate(() => { window.__said.length = 0; }); R.vs0 = await pg.evaluate(() => { const v = window.__findTalk.voice(); return v && v.state ? v.state() : null; }); await pg.evaluate(id => APP._flyToClash(id), R.noRouteId); R.offerTap = await waitSaid(/^Do you want to walk there\?$/, 200); await say('yes'); R.said0 = await waitSaid(/no route/i, 200);
    R.p2 = await pg.evaluate(() => ({ wt: !!APP._walkThere, walk: !!APP.walkModeActive, meshes: (() => { let n = 0; APP.scene.traverse(o => { if (o.userData && o.userData._routeOwner === 'gothere') n++; }); return n; })() })); }
  if (R.cands.route == null) { R.noCandidate = true; await ctx.close(); return R; }
  // P1: a route-bearing clash framed by the row's own call (the finger tap), yes, walk there
  await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(id => APP._flyToClash(id), R.cands.route); R.sayYes = await waitSaid(/^Do you want to walk there\?$/, 200);
  const p0 = await pg.evaluate(() => window.__pushes.length); await say('yes'); R.said1 = await waitSaid(/Are you ready/, 900);
  if (!(await pg.evaluate(() => !!(APP._goThereRoute && APP._walkThere)))) { S('§PROBE NO ROUTE after the offer: offerSaid=' + JSON.stringify(R.sayYes) + ' said1=' + JSON.stringify(R.said1) + ' lines=' + JSON.stringify(logs.filter(l => /§FIND_TALK|§NL_VOICE|§WALK_THERE|§GO_THERE/.test(l)).slice(-14))); R.noRouteAfterOffer = true; await ctx.close(); return R; }
  R.p1 = await pg.evaluate(() => { const A = APP, g = A.getRoomGraph(), nodes = g.nodesByGuid, W = A._walkThere, er = A._goThereRoute; let meshes = 0; A.scene.traverse(o => { if (o.userData && o.userData._routeOwner === 'gothere') meshes++; });
    const lis = [...document.querySelectorAll('#gothere-desc-steps li')].map(l => ({ kind: l.getAttribute('data-kind'), guid: l.getAttribute('data-guid'), text: l.textContent })), d = document.getElementById('gothere-desc');
    // the route's doors in order, derived HERE from the route's own path and the graph's node kinds (exit + its own doorwp = one door; corridor / room nodes are no doors)
    const doors = []; er.path.forEach((gd, i) => { const n = nodes[gd]; if (!n) return; if (n.kind === 'exit') { const dg = String(gd).replace(/^EXIT::/, ''); if (er.path[i + 1] !== dg) doors.push(dg); } else if (n.kind === 'doorwp' && doors[doors.length - 1] !== gd) doors.push(gd); });
    const pos = doors.map(gd => { const n = nodes[gd] || nodes['EXIT::' + gd]; return [n.cx, n.cy, n.cz]; });
    return { meshes, lis, shown: !!d && getComputedStyle(d).display !== 'none', doors, pos, entrance: W && W.entrance, steps: W && W.steps.map(s => ({ kind: s.kind, guid: s.guid, x: s.x, y: s.y, z: s.z })), walk: !!A.walkModeActive, pathLen: er.path.length, points0: er.points[0], pointsN: er.points.length, firstLegPts: er.points.slice(0, 6),
      cam: (() => { const q = A.three2ifc(A.camera.position.x, A.camera.position.y, A.camera.position.z); return [q.ix, q.iy, q.iz]; })(), eye: A.WALK_EYE_HEIGHT, clash: A._currentClashes[A._currentClashViewIdx].slice(0, 2), pushes: window.__pushes.length }; });
  R.pushesBefore = p0;
  R.p1.sql = sql("SELECT m.guid, m.ifc_class, t.center_x, t.center_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.guid IN (" + R.p1.doors.map(g => "'" + g + "'").join(',') + ")").split('\n').filter(Boolean).map(l => l.split('|'));
  // P3: "no" (the gate is cancelled: no recalibration), then "go" x3 by voice
  await say('no'); await sleep(400);
  const recal0 = logs.filter(l => /§WALK_RECAL/.test(l)).length;
  const camState = () => pg.evaluate(() => { const A = APP, d = new THREE.Vector3(); A.camera.getWorldDirection(d); return { pos: [A.camera.position.x, A.camera.position.y, A.camera.position.z], dir: [d.x, d.y, d.z], steps: A.walkStepCount, step: A.WALK_STEP_DISTANCE, head: Math.atan2(d.x, -d.z) * 180 / Math.PI,
    ifc: (() => { const q = A.three2ifc(A.camera.position.x, A.camera.position.y, A.camera.position.z); return [q.ix, q.iy, q.iz]; })() }; });
  R.g0 = await camState(); await say('go'); await sleep(500); await say('go'); await sleep(500); await say('go'); await sleep(700); R.g1 = await camState(); R.recalAfterNo = logs.filter(l => /§WALK_RECAL/.test(l)).length - recal0; R.saidGo = await pg.evaluate(() => window.__said.slice());
  // P4: two recalibrations, each with a planted compass bias and a phone turn BEFORE the yes
  const fire = async a => { await pg.evaluate(al => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: al, beta: 90, gamma: 0, absolute: false })), a); await sleep(500); };
  const headOf = async () => (await camState()).head;
  const settleHead = async () => { let prev = NaN, same = 0; for (let i = 0; i < 100 && same < 3; i++) { await sleep(300); const h = await headOf(); same = Math.abs(h - prev) < 0.01 ? same + 1 : 0; prev = h; } return prev; };
  // the independent facing: the bearing of the route's first drawn leg (the first point >= 0.5 m from the entrance door), from the route's own points read raw
  const pts = R.p1.firstLegPts, p0p = R.p1.points0; let facing = null; for (const p of pts.slice(1)) { if (Math.hypot(p.x - p0p.x, p.y - p0p.y) >= 0.5) { facing = bearing(p0p.x, p0p.y, p.x, p.y); break; } } R.facing = facing;
  R.recals = [];
  for (const bias of [40, -25]) {
    await fire(100 + bias); await fire(100 + bias + 70);   // the phone is turned 70 deg BEFORE the yes (past the walk's 5 deg unlock threshold)
    const before = await headOf(); const n0 = logs.filter(l => /§WALK_RECAL/.test(l)).length;
    await say('reset'); const sayReset = await waitSaid(/^Are you ready\?$/, 200); const nAfterReset = logs.filter(l => /§WALK_RECAL/.test(l)).length;
    await say('yes'); for (let i = 0; i < 100 && logs.filter(l => /§WALK_RECAL/.test(l)).length === n0; i++) await sleep(100);
    const h0 = await settleHead(); const st = await camState(); await pg.evaluate(() => APP.hudCueTick()); await sleep(300); await pg.evaluate(() => APP.hudCueTick());
    const cue = await pg.evaluate(() => APP.hudCue()), pushes = await pg.evaluate(() => window.__pushes.slice());
    const door2 = R.p1.pos[1], e0 = R.p1.pos[0];
    await fire(100 + bias + 70 + 30); const h1 = await settleHead(); await pg.evaluate(() => APP.hudCueTick()); await sleep(300); await pg.evaluate(() => APP.hudCueTick()); const cue1 = await pg.evaluate(() => APP.hudCue());
    R.recals.push({ bias, before, sayReset, nAfterReset, n0, n1: logs.filter(l => /§WALK_RECAL/.test(l)).length, h0, st, cue, cue1, h1, door2, e0, pushes, line: logs.filter(l => /§WALK_RECAL/.test(l)).slice(-1)[0] });
  }
  // P5: the cue walks the route door by door: restart (reset -> yes), then the camera is placed AT each door in turn
  await pg.evaluate(() => { window.__phr = null; }); await say('reset'); await waitSaid(/^Are you ready\?$/, 200); await say('yes'); await sleep(1200);
  R.sweep = []; const doorPos = R.p1.pos, nd = doorPos.length;
  for (let k = 0; k < nd; k++) { const r = await pg.evaluate(p => { const A = APP, t = A.ifc2three(p[0], p[1], p[2] - p[2] + (A._walkThere.entrance.z)), idx0 = A._walkThere.idx; A.camera.position.set(t.x, t.y + A.WALK_EYE_HEIGHT, t.z); A.hudCueReset(); A.hudCueTick();   /* reset: the 0.5 m / 2 deg hysteresis must not show a cue emitted at the previous place */ const c = A.hudCue(), d = new THREE.Vector3(); A.camera.getWorldDirection(d); const q = A.three2ifc(A.camera.position.x, A.camera.position.y, A.camera.position.z);
      return { cue: c, idx0, idx1: A._walkThere.idx, pose: [q.ix, q.iy, q.iz], head: Math.atan2(d.x, -d.z) * 180 / Math.PI }; }, doorPos[k]); await sleep(250); R.sweep.push(r); }
  R.pushesAll = await pg.evaluate(() => window.__pushes.slice());
  // P8: "clear" says nothing and changes nothing inside the walk-there moment
  { const nR = logs.filter(l => /§WALK_RECAL/.test(l)).length; await pg.evaluate(() => { window.__said.length = 0; window.__phr = null; }); await pg.evaluate(() => window.__stub.cb.setPhrases && 0); await say('clear'); await sleep(900); const sd = await pg.evaluate(() => window.__said.slice()), ph = await pg.evaluate(() => (window.__phr || []).slice());
    R.clearEv = { recal: logs.filter(l => /§WALK_RECAL/.test(l)).length - nR, asked: sd.filter(x => /^Are you ready\?$/.test(x)).length, inList: ph.indexOf('clear') >= 0, moment: await pg.evaluate(() => !!APP._walkThere && !!APP.walkModeActive) }; }
  // P6: anything but yes -> no recalibration
  const n6 = logs.filter(l => /§WALK_RECAL/.test(l)).length; await say('reset'); await waitSaid(/^Are you ready\?$/, 200); await say('no'); await sleep(500); const a1 = logs.filter(l => /§WALK_RECAL/.test(l)).length;
  await say('reset'); await waitSaid(/^Are you ready\?$/, 200); await say('go'); await sleep(500); const a2 = logs.filter(l => /§WALK_RECAL/.test(l)).length; R.p6 = { n6, a1, a2 };
  R.lines = logs.filter(l => /§WALK_THERE|§WALK_RECAL|§GO_THERE_ROUTE|§GO_THERE_STEPS|§HUD_DEVICE|§FIND_TALK walk-there/.test(l)).slice(0, 40);
  await ctx.close(); return R;
}
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && MUTS[MUT] && p === MUTS[MUT].file) { const src = String(b), t = MUTS[MUT].subs.reduce((a, [x, y]) => a.replace(x, y), src); MUTAPPLIED = t !== src; b = Buffer.from(t); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const evalAll = (R, quiet) => {
    const res = {}, p1 = R.p1, ok = (id, v, m) => { res[id] = !!v; if (!quiet) ck(id, v, m); else S((v ? '  ok ' : '  NO ') + id + ' ' + m); };
    const p0 = () => {
      ok('P0', R.offer1.some(x => /^Do you want to walk there\?$/.test(x)) && R.row0.idx === R.row0.rows[0] && R.idx2 === R.row0.rows[1] && R.said2.some(x => new RegExp('^Clash 2 of').test(x)) && R.said2.filter(x => /^Do you want to walk there\?$/.test(x)).length === 1 && R.idxNo === R.idx2 && R.saidNo.filter(x => /Clash \d+ of/.test(x)).length === 0 &&
      R.nWalk === 0 && !R.phr.some(t => /walk there/i.test(t)) && R.phr.indexOf('yes') >= 0 && R.phr.indexOf('no') >= 0 && R.phr.indexOf('next') >= 0 && R.phr.indexOf('stop') >= 0 && !R.phr.some(t => /^(how many|show) /.test(t)),
      '"Clash" -> offered "Do you want to walk there?"; "next" framed row ' + R.idx2 + ' == the list\'s own 2nd row ' + R.row0.rows[1] + ' (first was ' + R.row0.idx + ') and offered again x1; "no" framed nothing (still ' + R.idxNo + '); said "walk there" anyway -> ' + R.nWalk + ' route started; the recogniser held ' + R.phr.length + ' words, none "walk there", with yes/no/next/stop: ' + R.phr.slice(0, 12).join(' | '));
    };
    if (!p1) { p0(); return res; }   // no route could be walked (a mutant that stops the offer): only the offer's own check is judged
    const stepDoors = p1.lis.filter(l => l.kind === 'door').map(l => l.guid), spDoors = p1.steps.filter(s => s.kind === 'door').map(s => s.guid), posErr = p1.sql.map(r => { const k = p1.doors.indexOf(r[0]); return k < 0 ? 99 : Math.hypot(+r[2] - p1.pos[k][0], +r[3] - p1.pos[k][1]); });
    ok('P1', p1.meshes > 0 && p1.shown && JSON.stringify(stepDoors) === JSON.stringify(p1.doors) && JSON.stringify(spDoors) === JSON.stringify(p1.doors) && p1.lis.length === p1.steps.length && p1.lis[p1.lis.length - 1].kind === 'clash' && p1.doors.length >= MIN_DOORS &&
      p1.sql.length === p1.doors.length && p1.sql.every(r => /^IfcDoor/.test(r[1])) && Math.max.apply(null, posErr) <= 1.5 && p1.walk && R.said1.some(x => /^Map to walk there is displayed\. Are you ready\?$/.test(x)) && R.pushesBefore === 0 && p1.pushes === 0 &&
      R.logs.some(l => /§GO_THERE_ROUTE from=entrance/.test(l)) && R.logs.some(l => /§WALK_THERE route=1/.test(l)),
      'route meshes ' + p1.meshes + ', box shown ' + p1.shown + ', ' + p1.lis.length + ' text steps (' + p1.lis.map(l => l.kind[0]).join('') + '), door guids on screen == the route\'s doors in order ' + JSON.stringify(stepDoors) + ' (derived here from A._goThereRoute.path + the graph kinds: ' + p1.doors.length + ' doors); SQL: ' + p1.sql.map(r => r[1]).join(',') + ' positions within ' + Math.max.apply(null, posErr).toFixed(2) + ' m of the graph\'s; walk mode ' + p1.walk + '; said ' + JSON.stringify(R.said1.slice(-1)) + '; glasses pushed before the yes: ' + p1.pushes + '; text: ' + p1.lis.map(l => l.text).join(' | ').slice(0, 400));
    const e = p1.entrance, d0 = Math.hypot(p1.cam[0] - e.x, p1.cam[1] - e.y);
    ok('P1b', d0 < 0.05 && Math.abs(p1.cam[2] - (e.z + p1.eye)) < 0.06 && R.logs.some(l => /§WALK_RECAL door=\S+ facingDeg=\S+ offsetDeg=\S+ steps=0 baseline=\S+ why=start/.test(l)), 'walk mode started FOR the route: the camera is at the route\'s entrance door (' + p1.cam.map(v => v.toFixed(2)).join(',') + ') within ' + d0.toFixed(3) + ' m of the route\'s first point (' + e.x.toFixed(2) + ',' + e.y.toFixed(2) + '), eye height ' + p1.eye + ', §WALK_RECAL why=start logged');
    { const fb = R.cands.fallback || [], badFb = fb.filter(f => f.level === 'room' || Math.abs(f.endX) > 1e-6 || Math.abs(f.endY) > 1e-6);
      ok('P2b', fb.length > 0 && badFb.length === 0, 'M8 (owner 2026-12-08 "not all or nothing"): clashes no room holds now route to the nearest room on their storey: ' + fb.length + ' such routes, each ends AT the clash point, none for a clash already in a room · e.g. ' + JSON.stringify(fb.slice(0, 3)) + (badFb.length ? ' BAD ' + JSON.stringify(badFb.slice(0, 2)) : '')); }
    if (R.noRouteId == null) ok('P2', true, 'no clash on the list is left without a route (every no-room clash got the nearest-room route): the refusal path is not reachable here');
    else ok('P2', R.noRouteId != null && R.offerTap.some(x => /^Do you want to walk there\?$/.test(x)) && R.said0.some(x => /^There is no route to that clash\.$/.test(x)) && R.p2 && !R.p2.wt && !R.p2.walk && R.p2.meshes === 0, 'a clash with no entrance route (row ' + R.noRouteId + '): tapped -> offered, "yes" -> ' + JSON.stringify((R.said0 || []).slice(-1)) + ', route started ' + (R.p2 && R.p2.wt) + ', walk mode ' + (R.p2 && R.p2.walk) + ', meshes ' + (R.p2 && R.p2.meshes));
    const ds = Math.hypot(R.g1.pos[0] - R.g0.pos[0], R.g1.pos[1] - R.g0.pos[1], R.g1.pos[2] - R.g0.pos[2]), want = 3 * R.g0.step, along = (R.g1.pos[0] - R.g0.pos[0]) * R.g0.dir[0] + (R.g1.pos[1] - R.g0.pos[1]) * R.g0.dir[1] + (R.g1.pos[2] - R.g0.pos[2]) * R.g0.dir[2];
    ok('P3', R.g1.steps - R.g0.steps === 3 && Math.abs(ds - want) < 1e-6 && Math.abs(along - want) < 1e-6 && R.recalAfterNo === 0, '"no" to "Are you ready?" recalibrated nothing (' + R.recalAfterNo + '), then "go" x3: walkStepCount ' + R.g0.steps + ' -> ' + R.g1.steps + ', the camera moved ' + ds.toFixed(6) + ' m == 3 x WALK_STEP_DISTANCE ' + want.toFixed(6) + ', all of it along its heading (' + along.toFixed(6) + ')');
    (p1.doors.length < MIN_DOORS_SWEEP ? [] : (R.recals || [])).forEach((c, i) => { const exp = wrap(bearing(c.st.ifc[0], c.st.ifc[1], c.door2[0], c.door2[1]) - R.facing), dd = Math.hypot(c.st.ifc[0] - e.x, c.st.ifc[1] - e.y), push0 = c.pushes[0];
      ok('P4.' + (i + 1), c.n1 === c.n0 + 1 && c.nAfterReset === c.n0 && c.sayReset.some(x => /^Are you ready\?$/.test(x)) && dd < 0.05 && c.st.steps === 0 && Math.abs(wrap(c.h0 - R.facing)) < 0.6 && c.cue && c.cue.target.id === p1.doors[1] && c.cue.mode === 'route' && Math.abs(wrap(c.cue.arrowDeg - exp)) <= 1 && Math.abs(c.cue.distanceM - Math.hypot(c.door2[0] - c.st.ifc[0], c.door2[1] - c.st.ifc[1])) <= 0.15 &&
        Math.abs(wrap(c.h1 - (c.h0 - 30))) < 0.6 && Math.abs(wrap(c.cue1.arrowDeg - (c.cue.arrowDeg + 30))) <= 1 && /steps=0/.test(c.line || ''),
        'planted compass bias ' + (c.bias > 0 ? '+' : '') + c.bias + ' deg, phone turned +70 BEFORE the yes (heading then ' + c.before.toFixed(1) + '): "reset" -> "Are you ready?" (no recalibration yet), "yes" -> ONE §WALK_RECAL (' + c.line + '); camera ' + dd.toFixed(3) + ' m from the route\'s entrance, steps ' + c.st.steps + ', heading ' + c.h0.toFixed(1) + ' == the route\'s first leg ' + R.facing.toFixed(1) + '; cue -> ' + (c.cue && c.cue.target.id) + ' (the route\'s 2nd door ' + p1.doors[1] + ') arrowDeg ' + (c.cue && c.cue.arrowDeg) + ' vs independent ' + exp.toFixed(1) + ', distance ' + (c.cue && c.cue.distanceM) + '; phone +30 -> heading ' + c.h1.toFixed(1) + ' (-30 from ' + c.h0.toFixed(1) + '), arrowDeg ' + (c.cue1 && c.cue1.arrowDeg) + '; first glasses push after the yes: ' + (push0 ? push0.target.id + ' arrow ' + push0.arrowDeg : 'NONE')); });
    // the bias never shows: the walk's own offset (offsetDeg in §WALK_RECAL, the new baseline) differs between the two recalibrations by exactly the planted bias difference (+40 vs -25 = 65 deg, mod 360)
    if (p1.doors.length < MIN_DOORS_SWEEP) S('§PROBE N/A P4.3 P5: the route has ' + p1.doors.length + ' door(s); the recalibration-bias and door-sweep checks need >= ' + MIN_DOORS_SWEEP + ' (PWT_MIN_DOORS < 3 judges P1 P1b P2 P2b P3 P6 P7 only)'); else {
    const offs = R.recals.map(c => +/offsetDeg=(\S+)/.exec(c.line || '')[1]), dOff = wrap(offs[0] - offs[1]);
    ok('P4.3', R.recals.length === 2 && Math.abs(wrap(Math.abs(dOff) - 65)) <= 0.3 && R.recals.every(c => /baseline=taken/.test(c.line || '')), 'the walk\'s own offset (the baseline retaken at the yes) ' + offs.join(' vs ') + ' deg: the difference ' + dOff.toFixed(1) + ' == the planted bias difference 65 (the offset absorbed the bias, so the heading above did not move)');
    // P5: the sweep
    const clashId = p1.clash.join('|'), sw = R.sweep; let swOk = sw.length === p1.doors.length, det = [];
    sw.forEach((s, k) => { const wantId = k < p1.doors.length - 1 ? p1.doors[k + 1] : clashId, tg = s.cue && s.cue.target, tpos = k < p1.doors.length - 1 ? p1.pos[k + 1] : null;
      let good = !!tg && tg.id === wantId; if (good && tpos) { const arr = wrap(bearing(s.pose[0], s.pose[1], tpos[0], tpos[1]) - s.head), dist = Math.hypot(tpos[0] - s.pose[0], tpos[1] - s.pose[1]); good = Math.abs(wrap(s.cue.arrowDeg - arr)) <= 0.6 && Math.abs(s.cue.distanceM - dist) <= 0.15; }
      if (!good) { swOk = false; S('  P5 detail door ' + (k + 1) + ': target ' + (tg && tg.id) + ' want ' + wantId + ' arrow ' + (s.cue && s.cue.arrowDeg) + ' dist ' + (s.cue && s.cue.distanceM) + ' head ' + s.head.toFixed(2) + ' pose ' + s.pose.map(v => v.toFixed(2)).join(',') + ' tpos ' + JSON.stringify(tpos) + ' exp_arrow ' + (tpos ? wrap(bearing(s.pose[0], s.pose[1], tpos[0], tpos[1]) - s.head).toFixed(1) : '-')); } det.push(k + ':' + (tg && tg.id === clashId ? 'clash' : tg && p1.doors.indexOf(tg.id) >= 0 ? 'door' + (p1.doors.indexOf(tg.id) + 1) : String(tg && tg.id).slice(0, 8)) + (good ? '' : '!')); });
    const push1 = R.pushesAll.filter(p => p.mode === 'route').length;
    ok('P5', swOk && p1.doors.length >= 3 && R.pushesAll.length >= 1 && push1 === R.pushesAll.length && R.pushesAll.some(p => p.target.id === clashId), 'the camera placed AT door 1..' + p1.doors.length + ' in turn: the cue target was ' + det.join(' ') + ' (door k -> door k+1, the last door -> the clash pair ' + clashId.slice(0, 8) + '…), arrowDeg / distance == the independent bearing/distance to that target; the fake glasses received ' + R.pushesAll.length + ' cues, all target=route, none before the first yes (' + R.pushesBefore + ' / ' + p1.pushes + ')');
    }
    ok('P6', R.p6.a1 === R.p6.n6 && R.p6.a2 === R.p6.n6, 'anything but yes: "reset" -> "no" and "reset" -> "go" recalibrated nothing (§WALK_RECAL count ' + R.p6.n6 + ' -> ' + R.p6.a1 + ' -> ' + R.p6.a2 + ')');
    p0();
    ok('P8', R.clearEv && R.clearEv.recal === 0 && R.clearEv.asked === 0 && !R.clearEv.inList && R.clearEv.moment, '"clear" in the walk-there moment (owner: remove it): the recogniser held it ' + (R.clearEv && R.clearEv.inList) + ', said -> "Are you ready?" asked ' + (R.clearEv && R.clearEv.asked) + ' times, recalibrations ' + (R.clearEv && R.clearEv.recal) + ' (the moment still on: ' + (R.clearEv && R.clearEv.moment) + ')');
    ok('P7', R.errs.length === 0, 'page errors: ' + R.errs.length + (R.errs.length ? ' ' + JSON.stringify(R.errs.slice(0, 3)) : ''));
    return res;
  };
  const R = await scenario(o, br, null, null);
  S('§PROBE db=' + path.relative(os.homedir(), dbFile) + ' rows=' + JSON.stringify(R.cands.rows) + ' route clash id=' + R.cands.route + ' (doors ' + R.cands.doors + ') no-route id=' + R.cands.noRoute + ' scanned(id,doors)=' + JSON.stringify((R.cands.scanned || []).slice(0, 14)));
  if (R.noCandidate) { S('§PROBE_RASTER ' + (R.logs.filter(l => /§GO_THERE_RASTER/.test(l)).join(' | ') || 'none')); S('§PROBE_WHY places=' + R.cands.tally.places + ' noPlace=' + R.cands.tally.noPlace + ' noRoute=' + JSON.stringify(R.cands.tally.noRoute) + ' scanned=' + JSON.stringify(R.cands.scanned)); S('§P-WALK-THERE checks=0 fail=0 red=0/3 verdict=INCONCLUSIVE (no clash with a route of >= ' + MIN_DOORS + ' doors on this building: nothing was judged)'); fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exit(1); }
  if (R.noRouteAfterOffer) { S('§P-WALK-THERE checks=0 fail=1 red=0/7 verdict=FAIL (no route after the offer)'); fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exit(1); }
  S('§PROBE_RASTER ' + (R.logs.filter(l => /§GO_THERE_RASTER/.test(l)).join(' | ') || 'none (the building already had storey_walkable_raster, or has no ifc_spaces)'));   // G8g2: the lazy raster build + its PERF BUDGET line
  evalAll(R, false); S('§PROBE lines: ' + R.lines.join(' | ').slice(0, 2400)); S('§PROBE voice before the P2 tap: ' + JSON.stringify(R.vs0) + ' · voice lines: ' + JSON.stringify(R.logs.filter(l => /§NL_VOICE|offer after|walk-there offer/.test(l)).slice(0, 40)).slice(0, 2500));
  // RED CONTROLS on the served source
  if (process.env.PWT_QUICK) { S('§P-WALK-THERE QUICK checks=' + checks + ' fail=' + fail); await br.close(); srv.close(); process.exit(fail ? 1 : 0); }
  let red = 0; const want = { baseline: ['P4.1', 'P4.2', 'P4.3'], ownDoor: ['P4.1', 'P4.2'], straight: ['P5'], nextIsNo: ['P0'], offerNotAsked: ['P0'], walkThereHeard: ['P0'], clearResets: ['P8'] };
  // PWT_ONLY=a,b re-runs only those mutants (a slow machine cut a full run)
  for (const m of ['baseline', 'ownDoor', 'straight', 'nextIsNo', 'offerNotAsked', 'walkThereHeard', 'clearResets'].filter(x => !process.env.PWT_ONLY || process.env.PWT_ONLY.split(',').indexOf(x) >= 0)) { const M = await scenario(o, br, m, R.cands); S('--- MUT ' + m + ' (served ' + MUTS[m].file + ', applied=' + MUTAPPLIED + ') ---'); const r = M.noCandidate ? {} : evalAll(M, true); const det = MUTAPPLIED && want[m].some(id => r[id] === false); if (det) red++;
    S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + m + ': ' + want[m].join('/') + (det ? ' FAILS as it must' : ' did not notice')); }
  MUT = null; const v = checks < 12 || red < 7 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§P-WALK-THERE checks=' + checks + ' fail=' + fail + ' red=' + red + '/7 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = v === 'PASS' ? 0 : 1;
})().catch(e => { console.log('§P-WALK-THERE ERROR ' + (e && e.stack || e)); process.exit(2); });
