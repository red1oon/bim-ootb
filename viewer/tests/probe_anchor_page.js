// ⚠ DO NOT REMOVE — PROBE P-ANCHOR-PAGE (prompts/NLP_GUIDED_CATEGORIES.md "SITE STREAM build" item 2). READ viewer/tests/probe_anchor_page.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the two camera QR loops were deleted for the ONE reader (viewer/anchor_read.js) + the ONE entry (APP.anchorInput). On the REAL pages a label read by the
//   camera or by NFC must still reach the walk that is open — the pick walk's gate, a site mission's arrival — and the camera must be released after.
// SIMULATED (said, not hidden): the camera = a canvas stream + a BarcodeDetector stub that returns the code the probe sets; NFC = an NDEFReader stub the probe fires a text record into.
//   Not measured: a real camera, a real tag, a real phone.
//   P1 the warehouse phone page, a pick mission (HQ-prepared through the real ledger, the W-SHARD S3 way): a tap on the target bin (WHWalk.onPick, what picking.js forwards) opens the scan view -> the camera stub returns the target bin's locator id ->
//      §ANCHOR_IN via=qr to=pick ok=true + the gate's MATCH via=qr; the anchor row loaded once (§LAZY name=anchor)
//   P2 same walk, the next STEP (two steps may share a bin): an NFC text record with its target -> §ANCHOR_IN via=nfc to=pick ok=true + MATCH via=nfc
//   P3 HHS phone, a site mission (the W-SHARD S4 fixture): Scan QR -> the camera stub returns the current task's code -> §ANCHOR_IN via=qr to=mission ok=true, the card opens (§MISSION_ARRIVE by=qr)
//   P4 at the end every camera track the page opened is stopped
//   P5 (item 3a-F) HHS phone, a walk there started by the page's own APP.goThereWalk over a real pair in a room whose route has >= 2 doors: the route box's Scan button (a real tap) opens the camera -> the stub returns the route's
//      SECOND door -> §ANCHOR_IN via=qr to=walk ok=true -> §WALK_THERE_ANCHOR kind=on via=qr idx=0->k, k = that door's index among the route's non-room steps + 1 (read raw from APP._walkThere.steps); the camera at that door's
//      x/y (sqlite3 in THIS process, within 0.5 m); the video hidden; the track ended (one tap = one read)
//   P6 a second tap opens the camera again; the route closes -> every track ended, the Scan button hidden; "Show the way" alone (no walk) -> no Scan button
//   MUT noEntry (served anchor_read.js: the entry hands nothing on) -> P1 and P3 must FAIL · scanBypass (the button calls walkThereAnchor, not the entry) -> P5 · scanLeftOn (the route's end leaves the camera on) -> P6
// RUN: node viewer/tests/probe_anchor_page.js   (headless Chromium, software GL, service worker blocked; ~20 min)   ONLY=walk runs P5/P6 + their mutants alone (the rest INCONCLUSIVE)
//   VERDICT: §P-ANCHOR-PAGE checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'probe_anchor_page.log'), out = [];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.csv': 'text/csv', '.xml': 'text/xml', '.mjs': 'text/javascript' };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let MUT = null;
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; }
  let body = buf;
  const GT = { scanBypass: ['if (A.anchorInput) A.anchorInput(id, via);', 'A.walkThereAnchor(id, via);'], scanLeftOn: ["_scanStop('route-' + (why || 'end')); ", ''] }[MUT];
  if (GT && p === '/viewer/go_there.js') { const t = buf.toString('utf8'); if (t.indexOf(GT[0]) < 0) throw new Error('mutant go_there ' + MUT + ' not found'); body = Buffer.from(t.replace(GT[0], GT[1])); }
  if (MUT === 'noEntry' && p === '/viewer/anchor_read.js') { const t = buf.toString('utf8'), a = 'A.anchorInput = function (raw, via, simulated) {'; if (t.indexOf(a) < 0) throw new Error('mutant anchor noEntry not found'); body = Buffer.from(t.replace(a, a + " console.log('§ANCHOR_IN via=' + via + ' to=none ok=false (mutant noEntry)'); return false;")); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
const DESK = { viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' };
// the simulated readers: a canvas camera stream, a BarcodeDetector that returns window.__qrNext once, an NDEFReader the probe can fire
const STUBS = () => {
  window.__tracks = [];
  navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const st = c.captureStream(5); st.getTracks().forEach(t => window.__tracks.push(t)); return st; };
  window.BarcodeDetector = function () { this.detect = async () => { const v = window.__qrNext; if (v == null) return []; window.__qrNext = null; return [{ rawValue: v }]; }; };
  window.__ndefs = [];
  window.NDEFReader = function () { window.__ndefs.push(this); this.scan = async () => {}; this.write = async () => {}; };
  window.__fireNfc = text => { const r = window.__ndefs[window.__ndefs.length - 1]; if (!r || !r.onreading) return false; r.onreading({ message: { records: [{ recordType: 'text', encoding: 'utf-8', data: new TextEncoder().encode(text) }] } }); return true; };
};
async function page(ctx, base, db) {
  await ctx.addInitScript(STUBS);
  const pg = await ctx.newPage(), logs = []; pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.goto(base + '/viewer/viewer.html?db=../buildings/' + db, { waitUntil: 'domcontentloaded', timeout: 300000 });
  let ready = false; for (let i = 0; i < 1200 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP.streaming === false && APP.lazy && typeof APP._whGate === 'boolean')).catch(() => false); }
  if (ready) await sleep(3000);
  return { pg, logs, ready };
}
const waitLog = async (V, re, from, ms) => { for (let i = 0; i < (ms || 15000) / 200; i++) { const l = V.logs.slice(from).find(t => re.test(t)); if (l) return l; await sleep(200); } return null; };

async function pick(br, base) {   // P1 + P2
  const hqc = await br.newContext(DESK), E = await hqc.newPage(); E.on('dialog', d => d.dismiss().catch(() => {}));
  await E.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load' });
  await E.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 120000 }); await sleep(1500); await E.close();
  const H = await page(hqc, base, 'warehouse_gardenworld.db'); if (!H.ready) { await hqc.close(); return { err: 'HQ viewer not ready' }; }
  const prep = await H.pg.evaluate(async () => { await APP.lazy('missionproc'); await APP.lazy('pickmodel'); const r = await APP.preparePickMission({}); return { error: r.error || null, mission: r.mission }; });
  await hqc.close(); if (!prep.mission) return { err: 'no pick mission: ' + prep.error };
  const ctx = await br.newContext(PHONE), V = await page(ctx, base, 'warehouse_gardenworld.db'); const R = { ready: V.ready }; if (!V.ready) { await ctx.close(); return R; }
  R.open = await V.pg.evaluate(async f => { await APP.lazy('tasks'); await APP.loadMission(f); return !!(window.WHWalk && WHWalk.isOpen()); }, prep.mission);
  const target = () => V.pg.evaluate(() => { const s = WHWalk._state.steps[WHWalk._state.idx]; return s ? String(s.m_locator_id) : null; });
  // P1: the camera
  R.t1 = await target(); let n = V.logs.length;
  await V.pg.evaluate(t => WHWalk.onPick(t), R.t1);   // the 3D tap on the target bin (picking.js forwards it here) opens the scan view; the walk's Confirm button is the finger shortcut, not a scan
  await waitLog(V, /QR reader=/, n);
  await V.pg.evaluate(t => { window.__qrNext = t; }, R.t1);
  R.in1 = await waitLog(V, /^§ANCHOR_IN via=qr/, n); R.match1 = V.logs.slice(n).find(l => /MATCH/.test(l) && /via=qr/.test(l)) || null; R.lazy = V.logs.filter(l => /^§LAZY name=anchor /.test(l));
  // the walk's own Pick button keeps the qty and moves on; then P2: NFC at the next step's bin
  R.idx1 = await V.pg.evaluate(() => WHWalk._state.idx);   // two steps may share a bin (two products at bin 101): judge the walk's STEP, not the bin
  await V.pg.evaluate(() => { const b = document.getElementById('wh-qty-ok'); if (b) b.click(); });
  for (let i = 0; i < 25 && (await V.pg.evaluate(() => WHWalk._state.idx)) === R.idx1; i++) await sleep(200);
  R.idx2 = await V.pg.evaluate(() => WHWalk._state.idx); R.t2 = await target(); n = V.logs.length;
  if (R.t2 && R.idx2 === R.idx1 + 1) {
    await V.pg.evaluate(t => WHWalk.onPick(t), R.t2); await waitLog(V, /QR reader=/, n);
    R.fired = await V.pg.evaluate(t => window.__fireNfc(t), R.t2);
    R.in2 = await waitLog(V, /^§ANCHOR_IN via=nfc/, n); R.match2 = V.logs.slice(n).find(l => /MATCH/.test(l) && /via=nfc/.test(l)) || null;
  } else R.t2err = 'the walk did not move to the next step after the first pick (idx ' + R.idx1 + ' -> ' + R.idx2 + ')';
  await V.pg.evaluate(() => { const c = document.getElementById('wh-close'); if (c) c.click(); }); await sleep(800);
  R.tracks = await V.pg.evaluate(() => window.__tracks.map(t => t.readyState));
  R.errs = V.logs.filter(l => /^PAGEERR/.test(l)); await ctx.close(); S('§P_ANCHOR_PICK ' + JSON.stringify(R)); return R;
}
async function site(br, base) {   // P3
  const ctx = await br.newContext(PHONE), V = await page(ctx, base, 'HHS_Office_Federated_extracted.db'); const R = { ready: V.ready }; if (!V.ready) { await ctx.close(); return R; }
  R.mission = await V.pg.evaluate(async () => {
    APP.cacheStoreyLevels();
    const rows = APP.dbQuery("SELECT m.guid, m.storey, t.center_x, t.center_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcDoor' AND m.storey IS NOT NULL AND t.center_x IS NOT NULL ORDER BY m.guid");
    const picks = []; rows.forEach(r => { if (picks.length < 3 && picks.every(p => Math.hypot(p[2] - r[2], p[3] - r[3]) >= 8)) picks.push(r); });
    const entrance = rows.find(r => picks.indexOf(r) < 0); if (picks.length < 3 || !entrance) return { err: 'population ' + rows.length };
    const tasks = picks.map((p, i) => { const f = i ? picks[i - 1] : entrance; return { id: 'pap-task-' + (i + 1), documentno: 'REQ-PAP-' + (i + 1), type: 'pap-type', summary: 'Check door ' + (i + 1), guid: p[0], storey: p[1], x: p[2], y: p[3], seq: (i + 1) * 10, path: [[f[2], f[3], f[1]], [p[2], p[3], p[1]]] }; });
    const M = { v: 1, mission: { id: 'pap-mission', name: 'P-ANCHOR-PAGE site mission', project: 'pap-project', model: { db: 'HHS_Office_Federated_extracted.db', version: 'pap-v1' } }, types: { 'pap-type': { name: 'Door check', radius_m: 3, form: null } }, tasks };
    await APP.lazy('tasks'); const got = await APP.loadMission(M); return { tasks: got && got.tasks ? got.tasks.length : 0, cur: APP._tasks && APP._tasks[0] ? APP._tasks[0].qr : null };
  });
  if (R.mission.err || !R.mission.cur) { await ctx.close(); R.err = R.mission.err || 'no current task code'; return R; }
  let n = V.logs.length;
  await V.pg.evaluate(() => document.getElementById('mission-scan').click());
  await waitLog(V, /§MISSION_QR reader=/, n);
  await V.pg.evaluate(c => { window.__qrNext = c; }, R.mission.cur);
  R.in3 = await waitLog(V, /^§ANCHOR_IN via=qr/, n); R.arrive = await waitLog(V, /^§MISSION_ARRIVE task=/, n, 5000);
  R.view = await V.pg.evaluate(() => { const el = document.getElementById('mission-sheet'); return el && el.getAttribute('data-view'); });
  await V.pg.evaluate(() => { if (APP.missionSheetClosed) APP.missionSheetClosed(); }); await sleep(800);
  R.tracks = await V.pg.evaluate(() => window.__tracks.map(t => t.readyState));
  R.errs = V.logs.filter(l => /^PAGEERR/.test(l)); await ctx.close(); S('§P_ANCHOR_SITE ' + JSON.stringify(R)); return R;
}
const HHS = (() => { const a = path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db'); return fs.existsSync(a) && fs.statSync(a).size > 4096 ? a : path.join(os.homedir(), 'bim-ootb/buildings/HHS_Office_Federated_extracted.db'); })();
const sqlXY = g => { const o = cp.execFileSync('sqlite3', ['-readonly', '-separator', '|', HHS, "SELECT center_x, center_y FROM element_transforms WHERE guid = '" + String(g).replace(/'/g, "''") + "'"], { encoding: 'utf8' }).trim().split('|').map(Number); return o.length === 2 ? o : null; };
async function walk(br, base) {   // P5 + P6
  const ctx = await br.newContext(PHONE), V = await page(ctx, base, 'HHS_Office_Federated_extracted.db'); const R = { ready: V.ready }; if (!V.ready) { await ctx.close(); return R; }
  const vis = () => V.pg.evaluate(() => { const b = document.getElementById('gothere-scan'), d = document.getElementById('gothere-desc'); return !!(b && d && getComputedStyle(d).display !== 'none' && getComputedStyle(b).display !== 'none'); });
  // a real pair inside a room whose walk-there route has >= 2 doors: candidates = furnishing / terminal elements with their nearest neighbour (the pair is the probe's choice, not the truth under test)
  R.route = await V.pg.evaluate(async () => {
    const A = APP; await A.lazy('gothere'); A.cacheStoreyLevels();
    const xs = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class IN ('IfcFurnishingElement','IfcFurniture','IfcFlowTerminal','IfcSanitaryTerminal') AND m.storey IS NOT NULL AND t.center_x IS NOT NULL ORDER BY m.guid LIMIT 400");
    let tried = 0, first = null;   // prefer a pair whose place is IN a room with a door (level=room + door_guid): only such a place offers "Show the way" (go_there.js openGoThere), which P6 also judges
    for (const x of xs) {
      const nb = A.dbQuery("SELECT t.guid FROM element_transforms t WHERE t.guid <> ? AND abs(t.center_x - ?) < 1.5 AND abs(t.center_y - ?) < 1.5 AND abs(t.center_z - ?) < 2 ORDER BY (t.center_x - ?) * (t.center_x - ?) + (t.center_y - ?) * (t.center_y - ?) LIMIT 1", [x[0], x[1], x[2], x[3], x[1], x[1], x[2], x[2]]);
      if (!nb.length) continue; if (++tried > 60) break;
      const c = [x[0], nb[0][0]], r = await A.goThereWalk(c);
      if (r && r.ok) { const T = A._walkThere.steps.filter(s => s.kind !== 'room'), doors = T.map((s, i) => [s.kind, i, s.guid]).filter(z => z[0] === 'door'); if (doors.length >= 2) { const got = { c, tried, nT: T.length, door: doors[1][2], k: doors[1][1] + 1, idx0: A._walkThere.idx, kinds: T.map(s => s.kind), level: r.r && r.r.level, door_guid: r.r && r.r.door_guid || null }; if (got.level === 'room' && got.door_guid) return got; if (!first) first = got; } }
      A.closeGoThereRoute('probe-next');
    }
    if (first) { await A.goThereWalk(first.c); return first; }
    return { err: 'no pair with a 2-door route in ' + tried + ' tries' };
  });
  if (R.route.err) { R.err = R.route.err; await ctx.close(); S('§P_ANCHOR_WALK ' + JSON.stringify(R)); return R; }
  R.btn0 = await vis(); let n = V.logs.length;
  try { await V.pg.tap('#gothere-scan', { timeout: 5000 }); R.tapped = true; } catch (e) { R.tapped = false; R.tapErr = e.message.split('\n')[0]; await V.pg.evaluate(() => document.getElementById('gothere-scan').click()); }
  R.on1 = await waitLog(V, /^§WALK_THERE_SCAN on/, n);
  await V.pg.evaluate(g => { window.__qrNext = g; }, R.route.door);
  R.anchor = await waitLog(V, /^§WALK_THERE_ANCHOR /, n); R.in5 = V.logs.slice(n).find(l => /^§ANCHOR_IN via=qr/.test(l)) || null; R.read = V.logs.slice(n).find(l => /^§WALK_THERE_SCAN read/.test(l)) || null;
  await sleep(500);
  R.after = await V.pg.evaluate(() => { const q = APP.three2ifc(APP.camera.position.x, APP.camera.position.y, APP.camera.position.z), v = document.getElementById('gothere-scan-video'); return { idx: APP._walkThere ? APP._walkThere.idx : null, cam: [q.ix, q.iy], video: v ? getComputedStyle(v).display : null, tracks: window.__tracks.map(t => t.readyState) }; });
  R.doorXY = sqlXY(R.route.door); R.dXY = R.doorXY ? Math.hypot(R.after.cam[0] - R.doorXY[0], R.after.cam[1] - R.doorXY[1]) : null;
  // P6: a second tap opens the camera again; the route closes -> released
  n = V.logs.length; await V.pg.evaluate(() => document.getElementById('gothere-scan').click()); R.on2 = await waitLog(V, /^§WALK_THERE_SCAN on/, n);
  R.live2 = await V.pg.evaluate(() => window.__tracks.filter(t => t.readyState === 'live').length);
  await V.pg.evaluate(() => APP.closeGoThereRoute('close')); await sleep(600);
  R.end = await V.pg.evaluate(() => ({ tracks: window.__tracks.map(t => t.readyState), wt: !!APP._walkThere })); R.btnEnd = await vis(); R.off = V.logs.slice(n).find(l => /^§WALK_THERE_SCAN off/.test(l)) || null;
  // "Show the way" alone: the route box without a walk carries no Scan button
  R.routeBtn = R.route.level === 'room' && R.route.door_guid ? await V.pg.evaluate(async c => { await APP.openGoThere(c); const b = document.getElementById('gothere-route'); if (b) b.click(); return !!b; }, R.route.c) : null; await sleep(800);
  R.showWay = await V.pg.evaluate(() => { const d = document.getElementById('gothere-desc'); return { desc: !!(d && getComputedStyle(d).display !== 'none'), wt: !!APP._walkThere }; }); R.btnShow = await vis();
  R.errs = V.logs.filter(l => /^PAGEERR/.test(l)); await ctx.close(); S('§P_ANCHOR_WALK ' + JSON.stringify(R)); return R;
}
const j5 = R => !!(R.ready && !R.err && R.btn0 && R.tapped && /to=walk ok=true/.test(R.in5 || '') && new RegExp('^§WALK_THERE_ANCHOR kind=on via=qr idx=0->' + R.route.k + ' ').test(R.anchor || '') && R.after.idx === R.route.k && R.dXY != null && R.dXY <= 0.5 && R.after.video === 'none' && R.after.tracks.length === 1 && R.after.tracks[0] === 'ended');
const j6 = R => !!(R.ready && !R.err && R.on2 && R.live2 === 1 && R.end.tracks.length === 2 && R.end.tracks.every(t => t === 'ended') && !R.end.wt && !R.btnEnd && (R.routeBtn === null || (R.routeBtn && R.showWay.desc && !R.showWay.wt && !R.btnShow)));
const j1 = R => !!(R.ready && R.open && /to=pick ok=true/.test(R.in1 || '') && R.match1);
const j3 = R => !!(R.ready && !R.err && /to=mission ok=true/.test(R.in3 || '') && /by=qr/.test(R.arrive || '') && R.view === 'card');

(async () => {
  let checks = 0, fail = 0, red = 0, inc = []; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  let P = {}, T = {}, W = {}; const ONLY = process.env.ONLY || '';
  try {
    W = await walk(br, base);
    if (W.err || !W.ready) { inc.push('P5', 'P6'); S('INCONCLUSIVE P5/P6 ' + (W.err || 'phone page not ready')); }
    else {
      ck('P5', j5(W), 'walk there route ' + JSON.stringify(W.route.kinds) + ' scan button shown=' + W.btn0 + ' tapped=' + W.tapped + (W.tapErr ? ' (' + W.tapErr + ')' : '') + ' · ' + W.on1 + ' · ' + W.read + ' · ' + W.in5 + ' · ' + W.anchor + ' · want idx 0->' + W.route.k + ' got ' + W.after.idx + ' · camera ' + (W.dXY == null ? 'n/a' : W.dXY.toFixed(2)) + ' m from the door (sqlite3) · video ' + W.after.video + ' · tracks ' + JSON.stringify(W.after.tracks));
      ck('P6', j6(W), 'second tap ' + W.on2 + ' live=' + W.live2 + ' · route closed -> tracks ' + JSON.stringify(W.end.tracks) + ' ' + W.off + ' · button after the route ' + W.btnEnd + ' · "Show the way" alone ' + (W.routeBtn === null ? 'NOT JUDGED (no pair in a room with a door found, level=' + W.route.level + ' door=' + W.route.door_guid + ')' : 'route button=' + W.routeBtn) + ' desc=' + W.showWay.desc + ' walk=' + W.showWay.wt + ' button=' + W.btnShow);
      for (const m of [['scanBypass', j5, 'P5'], ['scanLeftOn', j6, 'P6']]) { MUT = m[0]; const MW = await walk(br, base); MUT = null; const c = !!(MW.ready && !MW.err && !m[1](MW)); if (c) red++; S('RED ' + m[0] + ' ' + m[2] + ' ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + (m[2] === 'P5' ? MW.in5 + ' · ' + MW.anchor : 'tracks ' + JSON.stringify(MW.end && MW.end.tracks))); }
    }
    if (ONLY === 'walk') { inc.push('P1', 'P2', 'P3', 'P4'); throw { skip: true }; }
    P = await pick(br, base);
    if (P.err || !P.ready) { inc.push('P1', 'P2'); S('INCONCLUSIVE P1/P2 ' + (P.err || 'phone page not ready')); }
    else {
      ck('P1', j1(P) && P.lazy.length === 1, 'pick walk open=' + P.open + ' target bin ' + P.t1 + ' · camera read -> ' + P.in1 + ' · gate ' + P.match1 + ' · anchor row ' + JSON.stringify(P.lazy));
      if (P.t2err) { inc.push('P2'); S('INCONCLUSIVE P2 ' + P.t2err); }
      else ck('P2', /to=pick ok=true/.test(P.in2 || '') && !!P.match2, 'next step ' + P.idx2 + ' bin ' + P.t2 + ' · NFC text record fired=' + P.fired + ' -> ' + P.in2 + ' · gate ' + P.match2);
    }
    T = await site(br, base);
    if (T.err || !T.ready) { inc.push('P3'); S('INCONCLUSIVE P3 ' + (T.err || 'phone page not ready')); }
    else ck('P3', j3(T), 'site mission tasks=' + T.mission.tasks + ' current code ' + T.mission.cur + ' · camera read -> ' + T.in3 + ' · ' + T.arrive + ' · sheet view=' + T.view);
    const tr = [].concat(P.tracks || [], T.tracks || []);
    if (!tr.length) { inc.push('P4'); S('INCONCLUSIVE P4 no camera track was opened'); }
    else ck('P4', tr.every(s => s === 'ended'), 'camera tracks after the scans: ' + JSON.stringify(tr) + ' (want all "ended")');
    MUT = 'noEntry'; const MP = await pick(br, base), MT = await site(br, base); MUT = null;
    const caught = (MP.ready && !j1(MP)) && (MT.ready && !j3(MT)); if (caught) red++;
    S('RED noEntry P1+P3 ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: pick ' + MP.in1 + ' · site ' + MT.in3 + ' view=' + MT.view);
  } catch (e) { if (e && e.skip) { S('ONLY=walk: P1-P4 not run'); } else { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; } }
  await br.close(); srv.close();
  S('§P-ANCHOR-PAGE checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (fail ? 'FAIL' : !checks || inc.length ? 'INCONCLUSIVE' + (inc.length ? ' inconclusive=' + inc.join(',') : '') : red < 3 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
