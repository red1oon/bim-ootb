// ⚠ DO NOT REMOVE — PROBE P-PICK-TALK (the REAL page, phone context) for prompts/NLP_GUIDED_CATEGORIES.md "PICK AS A MISSION" follow-up 3. READ ITS OUTPUT (and probe_pick_talk_mission.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the pick walk over a MISSION (an HQ-prepared Inventory Move) can be walked ONLY through Talk on a phone page — "check" -> the bins as yes/no questions -> "<qty> picked?" -> yes / no (one short pick) / one "yes" at
//   another bin (posts nothing) — and what the phone queues (ONE pick-report) is exactly the picks said, while the walk writes NO ledger op; HQ then applies that report: Move CO, Request Reported.
// SIMULATED: the voice's final() (window.__findTalkTest, the stub of probe_rail_cover.js) — not measured: a real recogniser, a real phone. HQ = a desktop context of the same browser (own ERP login + signed ledger); the phone = a SECOND context (own storage,
//   a phone UA), it receives the mission file the HQ context made (the file is the transport; no team folder here).
// RUN: node viewer/tests/probe_pick_talk_mission.js   (headless Chromium, software GL, one browser, service worker blocked; ~8 min)
//   T1 HQ prepared the mission (3 tasks) · T2 the walk is open on the phone over the mission and every word below got its answer · T3 the queued pick-report == the picks said (4,4,2) · T4 the phone wrote 0 ledger ops, never opened an op log,
//   the off-target "yes" moved the anchor and the gate ran once per pick (3) · T5 HQ applies it: CO, Reported, 3 Updates
//   M-PHONE (owner 2026-12-09: "keep an eye also if this is hogging memory on the mobile"): on the phone page, after a FORCED GC (HeapProfiler.collectGarbage over CDP) at ready / talk / mission / each pick / end the line
//     `§PHONE_MEM step=<name> heapMB= deltaMB=<vs ready> erpModules=<requests for erp/ files flagged "phone": false in viewer/modules.json: the pickmodel row, ledger, model, posting> erpAll=<every erp/ request>` is logged;
//     M-PHONE = erpModules == 0 at every step AND the walk's largest delta over `ready` <= 40 MB AND no camera-scanner track is left live at the walk's end (getUserMedia is stubbed to count + keep its tracks)
//   MUT noHooks (served find_talk.js: the pick hooks are not given to the facade) -> T2 and T3 must FAIL · MUT forceErp (served wh_walk.js: openMission loads ../erp/model_layer.js on the phone) -> M-PHONE must FAIL
// VERDICT: §P-PICK-TALK checks=<n> fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.sql': 'text/plain', '.bin': 'application/octet-stream' };
const LOG = path.join(__dirname, 'probe_pick_talk_mission.log'), out = [];
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let MUT = null;
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; }
  let body = buf; if (MUT && p === MUT.file) { let t = buf.toString('utf8'); MUT.subs.forEach(([a, b]) => { if (t.indexOf(a) < 0) throw new Error('mutant snippet not found: ' + a.slice(0, 50)); t = t.replace(a, b); }); body = Buffer.from(t); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const HQONLY = new Set(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/modules.json'), 'utf8')).modules).filter(([k, v]) => /^erp\//.test(k) && v.phone === false).map(([k]) => k));   // the erp/ files the phone profile must never load
const isHq = u => { const m = /\/(erp\/[^?#]+)/.exec(u); return !!m && HQONLY.has(m[1]); };
const MUTS = { forceErp: { file: '/viewer/wh_walk.js', subs: [["    if (W.open) close();\n    W.mission = file;", "    await new Promise(function (ok) { var s = document.createElement('script'); s.src = '../erp/model_layer.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });   // MUTANT: an HQ-only module loaded on the phone\n    if (W.open) close();\n    W.mission = file;"]] },
  noHooks: { file: '/viewer/find_talk.js', subs: [['pickNow: pickNow, pickAnchor: pickAnchor, pickMatch: pickMatch, pickConfirm: pickConfirm, pickDistance: pickDistance, ', '']] } };
const INIT = () => {
  window.__said = []; window.__all = []; window.__stub = { cb: null }; window.__tracks = []; window.__gum = 0;
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { window.__gum++; const st = document.createElement('canvas').captureStream ? document.createElement('canvas').captureStream(5) : new MediaStream(); st.getTracks().forEach(t => window.__tracks.push(t)); return st; };   // the camera scanner's stream, counted
  const say = t => { window.__said.push(t); window.__all.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async () => {}, level: () => 0.5 } };
};
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
const DESK = { viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' };
const URLV = (base) => base + '/viewer/viewer.html?db=../buildings/warehouse_gardenworld.db';
async function viewer(ctx, base) {
  const pg = await ctx.newPage(), logs = [], reqs = []; pg.on('request', r => reqs.push(r.url())); pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.goto(URLV(base), { waitUntil: 'domcontentloaded', timeout: 180000 });
  let ready = false; for (let i = 0; i < 400 && !ready; i++) { await sleep(300); ready = await pg.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP._SQL && window.ProjOrderState && APP.lazy && window.WHWalk && window.WHRoute && WHWalk._state.gate)).catch(() => false); }
  return { pg, logs, ready, reqs };
}

const mem = async (V, R, step) => {   // forced GC twice, then the heap; erp/ requests so far
  if (!V.cdp) V.cdp = await V.pg.context().newCDPSession(V.pg);
  for (let i = 0; i < 2; i++) { await V.cdp.send('HeapProfiler.collectGarbage'); await sleep(150); }   // a FORCED GC through the DevTools protocol (the page's own gc() is not exposed by the headless shell)
  const mb = await V.pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1);
  if (step === 'ready') R.base = mb; const d = mb - R.base, hq = V.reqs.filter(isHq).length, all = V.reqs.filter(u => /\/erp\//.test(u)).length;
  R.mem.push({ step, mb, d, hq, all }); S('§PHONE_MEM step=' + step + ' heapMB=' + mb.toFixed(1) + ' deltaMB=' + d.toFixed(1) + ' erpModules=' + hq + ' erpAll=' + all);
};
// the phone half over one mission file: Talk only. Returns what was said / queued / written.
async function phoneRun(br, base, file, tag) {
  const ctx = await br.newContext(PHONE); await ctx.addInitScript(INIT);
  const V = await viewer(ctx, base), pg = V.pg, R = { tag, ready: V.ready, ok: [], miss: [], mem: [] };
  if (!V.ready) { R.err = 'phone viewer not ready'; await ctx.close(); return R; }
  await mem(V, R, 'ready');
  // Talk listening first (the film's pre-roll), then the mission opened the way the Missions drawer does (APP.loadMission)
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !V.logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  await pg.evaluate(() => { if (!window.__stub.cb) document.getElementById('find-talk-pill').click(); }); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!window.__stub.cb)); i++) await sleep(100);
  R.listening = await pg.evaluate(() => !!window.__stub.cb); await mem(V, R, 'talk');
  const opened = await pg.evaluate(async f => { await APP.lazy('tasks'); window.__rep = null; APP.queueHqFiles = async files => { window.__rep = JSON.parse(await files[0].text()); return { id: 'q1' }; };
    const M = await APP.loadMission(f); return { kind: M && M.kind, open: WHWalk.isOpen(), steps: WHWalk._state.steps.length, opDb: !!WHWalk._state.opDb, phone: !!(window._caps && window._caps.phone) }; }, file);
  await mem(V, R, 'mission'); R.opened = opened; S('§PT ' + tag + ' opened ' + JSON.stringify(opened));
  const say = async t => { await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(t2 => window.__stub.cb.final(t2), t); };
  const waitSaid = async (re, n) => { for (let i = 0; i < (n || 100); i++) { const s = await pg.evaluate(() => window.__said.slice()); const m = s.filter(x => re.test(x))[0]; if (m) return m; await sleep(100); } return null; };
  R.asked = [];   // the quantities asked and then answered yes (= the picks said)
  const turn = async (word, re, label) => { await say(word); const got = await waitSaid(re, 120); (got ? R.ok : R.miss).push(label + ':' + word); S('§PT ' + tag + ' say ' + JSON.stringify(word) + ' -> ' + (got ? JSON.stringify(got) : 'NO ANSWER matching ' + re) + (label ? '  [' + label + ']' : ''));
    const q = got && /^(\d+) picked\?$/.exec(got); if (q) R.lastQ = Number(q[1]); return got; };
  const yesQty = async (re, label) => { const q = R.lastQ; const g = await turn('yes', re, label); if (g && q != null) R.asked.push(q); R.lastQ = null; await mem(V, R, 'pick' + (R.mem.filter(m => /^pick/.test(m.step)).length + 1)); return g; };
  // step 1: the target bin, the full quantity
  await turn('check', /^Are you at bin Default HQ Locator\?$/, 's1 offer'); await turn('yes', /^4 picked\?$/, 's1 gate'); await yesQty(/^Bin Default HQ Locator\. 4 Rose Bush\.$/, 's1 qty');
  // step 2: "no" -> the next bin is offered, "yes" THERE = the anchor moves and nothing is posted; then the real check
  await turn('check', /^Are you at bin Default HQ Locator\?$/, 's2 offer'); await turn('no', /^Are you at bin Default Store Locator\?$/, 's2 next offer'); await turn('yes', /^Bin Default HQ Locator is \d+ metres from here\.$/, 's2 off-target');
  R.anchor = await pg.evaluate(() => APP._pickAnchor || null);
  await turn('check', /^Are you at bin Default HQ Locator\?$/, 's2 offer again'); await turn('yes', /^4 picked\?$/, 's2 gate'); await yesQty(/^Bin Default Store Locator\. 4 Oak Tree\.$/, 's2 qty');
  // step 3: a short pick: 4? no, 3? no, 2? yes
  await turn('check', /^Are you at bin Default Store Locator\?$/, 's3 offer'); await turn('yes', /^4 picked\?$/, 's3 gate'); await turn('no', /^3 picked\?$/, 's3 count-down'); await turn('no', /^2 picked\?$/, 's3 count-down'); await yesQty(/^All 3 picked\.$/, 's3 qty');
  for (let i = 0; i < 100 && !(await pg.evaluate(() => !!window.__rep)); i++) await sleep(100);
  await mem(V, R, 'end'); R.rep = await pg.evaluate(() => window.__rep); R.scanner = await pg.evaluate(() => ({ streams: window.__gum, live: window.__tracks.filter(t => t.readyState === 'live').length })); R.all = await pg.evaluate(() => window.__all.slice());
  R.scans = V.logs.filter(l => /^§WH scan=\S+ expected=\S+ via=voice-check MATCH/.test(l)).length; R.refused = V.logs.filter(l => /REFUSED/.test(l) && /^§WH scan=/.test(l)).length;
  R.ledger = V.logs.filter(l => /§REQLEDGER_COMMIT|§CRUD-GROUP|§KRN_COMMIT/.test(l)).length; R.opRows = await pg.evaluate(() => { const d = WHWalk._state.opDb; if (!d) return 0; try { const r = d.exec('SELECT COUNT(*) FROM kernel_ops'); return r.length ? Number(r[0].values[0][0]) : 0; } catch (e) { return 0; } });
  R.anchorLogs = V.logs.filter(l => /^§PICK_ANCHOR bin=/.test(l)); R.errs = V.logs.filter(l => /^PAGEERR/.test(l));
  S('§PT ' + tag + ' transcript ' + JSON.stringify(R.all)); S('§PT ' + tag + ' report ' + JSON.stringify(R.rep && { kind: R.rep.kind, qty: R.rep.picks.map(p => p.qty) }) + ' asked=' + JSON.stringify(R.asked) + ' scans=' + R.scans + ' anchor=' + R.anchor + ' ledger_lines=' + R.ledger + ' walk op-log rows=' + R.opRows + ' errs=' + R.errs.length);
  await ctx.close(); return R;
}

(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc', '--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-gpu-compositing'] });
  let verdict = 'FAIL';
  try {
    // HQ: the ERP login on this device, then the mission through the real ledger
    const hqc = await br.newContext(DESK), E = await hqc.newPage(); E.on('dialog', d => d.dismiss().catch(() => {}));
    await E.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load' });
    await E.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 }); await sleep(1500); await E.close();
    const H = await viewer(hqc, base); if (!H.ready) throw new Error('HQ viewer not ready');
    const prep = await H.pg.evaluate(async () => { await APP.lazy('missionproc'); await APP.lazy('pickmodel'); const r = await APP.preparePickMission({}); window.__mission = r.mission; return { error: r.error || null, tasks: r.tasks, mission: r.mission }; });
    ck('T1', !prep.error && prep.tasks === 3 && prep.mission && prep.mission.mission.kind === 'pick', 'HQ prepared the pick mission: tasks=' + prep.tasks + ' err=' + prep.error);
    if (!prep.mission) throw new Error('no mission');
    const R = await phoneRun(br, base, prep.mission, 'talk');
    const want = [4, 4, 2];
    ck('T2', R.ready && R.opened && R.opened.kind === 'pick' && R.opened.open && R.opened.steps === 3 && R.opened.phone && R.listening && R.miss.length === 0 && R.ok.length === 14, 'phone walk open over the mission steps=' + (R.opened && R.opened.steps) + ' phone=' + (R.opened && R.opened.phone) + ' · words answered ' + R.ok.length + '/14' + (R.miss.length ? ' · NO ANSWER: ' + R.miss.join(', ') : ''));
    ck('T3', !!R.rep && R.rep.kind === 'pick-report' && R.rep.picks.length === 3 && JSON.stringify(R.rep.picks.map(p => p.qty)) === JSON.stringify(R.asked) && JSON.stringify(R.asked) === JSON.stringify(want) && R.rep.request === prep.mission.mission.request,
      'queued pick-report qty ' + JSON.stringify(R.rep && R.rep.picks.map(p => p.qty)) + ' == the quantities said yes to ' + JSON.stringify(R.asked) + ' (want ' + JSON.stringify(want) + ') request=' + (R.rep && R.rep.request));
    ck('T4', R.ledger === 0 && R.opRows === 0 && R.scans === 3 && R.anchor === '102' && R.refused === 0 && R.errs.length === 0, 'ledger writes by the walk=' + R.ledger + ' walk op-log rows=' + R.opRows + ' gate calls (voice-check MATCH)=' + R.scans + ' (3 picks) · anchor after the off-target yes=' + R.anchor + ' (want 102) · refused scans=' + R.refused + ' · page errors=' + R.errs.length);
    const mp = r => r.mem.length >= 6 && new Set(r.mem.map(m => m.mb.toFixed(2))).size >= 2 && r.mem.every(m => m.hq === 0) && Math.max.apply(null, r.mem.map(m => m.d)) <= 40 && r.scanner && r.scanner.live === 0;
    ck('M-PHONE', mp(R), 'erpModules (HQ-only erp/ files requested on the phone page) at every step=' + JSON.stringify(R.mem.map(m => m.hq)) + ' · heap delta over ready (MB) ' + JSON.stringify(R.mem.map(m => +m.d.toFixed(1))) + ' max=' + Math.max.apply(null, R.mem.map(m => m.d)).toFixed(1) + ' (limit 40) · ready heap ' + R.base.toFixed(1) + ' MB · all erp/ requests at the end=' + R.mem[R.mem.length - 1].all + ' · camera streams started=' + (R.scanner && R.scanner.streams) + ' tracks still live at walk end=' + (R.scanner && R.scanner.live));
    if (R.rep) {
      const ap = await H.pg.evaluate(async rep => { const a = await APP.applyPickReport(rep, { kid: 'KT' }), RL = await APP.requestLedger(), id = window.__mission.mission.movement.id;
        return { a: { ok: a.ok, completed: a.completed, applied: a.applied, refused: a.refused, cr: a.complete_refused }, mv: RL.rows('SELECT docstatus st FROM m_movement WHERE m_movement_id=?', [id])[0], rq: RL.rows('SELECT s.name n FROM r_request r JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.r_request_uu=?', [window.__mission.mission.request])[0], upd: RL.rows('SELECT COUNT(*) n FROM r_requestupdate WHERE r_request_id=(SELECT r_request_id FROM r_request WHERE r_request_uu=?)', [window.__mission.mission.request])[0].n }; }, R.rep);
      S('§PT HQ apply ' + JSON.stringify(ap));
      ck('T5', ap.a.ok && ap.a.completed && ap.mv && ap.mv.st === 'CO' && ap.rq && ap.rq.n === 'Reported' && ap.upd === 3, 'HQ applied the report from Talk: move ' + (ap.mv && ap.mv.st) + ' request ' + (ap.rq && ap.rq.n) + ' updates=' + ap.upd);
    } else ck('T5', false, 'no report to apply');
    // the mutant: the pick hooks are not given to the facade -> the phone cannot be walked by voice
    MUT = MUTS.noHooks; const Rm = await phoneRun(br, base, prep.mission, 'noHooks'); MUT = null;
    const t2 = Rm.ready && Rm.miss.length === 0 && Rm.ok.length === 14, t3 = !!Rm.rep && JSON.stringify(Rm.rep.picks.map(p => p.qty)) === JSON.stringify(Rm.asked) && JSON.stringify(Rm.asked) === JSON.stringify(want);
    S('RED noHooks T2 ' + (!t2 ? 'caught' : 'NOT CAUGHT') + ' :: answered ' + Rm.ok.length + '/17, missed ' + Rm.miss.length + ' · T3 ' + (!t3 ? 'caught' : 'NOT CAUGHT') + ' :: report ' + JSON.stringify(Rm.rep && Rm.rep.picks.map(p => p.qty)) + ' asked ' + JSON.stringify(Rm.asked));
    red = !t2 || !t3 ? 1 : 0; if (!red) S('RED noHooks NOT CAUGHT by T2 nor T3');
    MUT = MUTS.forceErp; const Rf = await phoneRun(br, base, prep.mission, 'forceErp'); MUT = null;
    const mpf = Rf.mem && Rf.mem.length >= 6 && mp(Rf); S('RED forceErp M-PHONE ' + (!mpf ? 'caught' : 'NOT CAUGHT') + ' :: erpModules per step ' + JSON.stringify((Rf.mem || []).map(m => m.hq)) + ' (the ready step is before the mutant loads one)'); if (!mpf) red++;
    verdict = fail ? 'FAIL' : red < 2 ? 'FAIL' : 'PASS';
  } catch (e) { S('§PT ERR ' + e.stack.split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close();
  S('§P-PICK-TALK checks=' + checks + ' fail=' + fail + ' red=' + red + '/2 verdict=' + (checks ? verdict : 'INCONCLUSIVE'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
