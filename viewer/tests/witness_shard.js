// ⚠ DO NOT REMOVE — WITNESS W-SHARD (prompts/NLP_GUIDED_CATEGORIES.md "SHARD — BIM site walk vs warehouse walk on the phone", owner 2026-12-09 "You may shard between BIM and Warehouse mobile walks";
//   + "PHONE MEMORY GUARD"). READ viewer/tests/witness_shard.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the warehouse walk's code (viewer/wh_route.js + viewer/wh_walk.js, 77,918 B measured 2026-12-09) was a BOOT tag on EVERY viewer page, for every building, although only a model with
//   locator bins can use it. After the shard it is ONE lazy row (`warehouse`, viewer/main.js) that a phone requests only when its walk can happen: the pill's tap, a pick mission, the Menu's
//   "Do you want to start picking?" yes. Boot keeps only the data gate (ONE query, viewer/panels.js) that shows the pill.
// SCOPE: the REAL viewer/viewer.html on a phone context (Pixel UA, touch, 412 px), headless Chromium with SOFTWARE GL (swiftshader), service worker blocked, every request logged.
//   S1 HHS Office (no bins) page ready -> 0 requests to wh_walk.js / wh_route.js, the boot gate said off; heap after a forced GC printed beside the mutant's (= today's boot before the shard), the gain printed
//   S2 GardenWorld (11 bins) page ready -> the gate on + the pill #pill-whwalk shown, the shard NOT yet requested; a tap on the pill -> each shard file requested ONCE, the walk opens, §SHARD load=warehouse why=pill
//   S3 a pick mission on a phone (prepared at HQ through the real ledger, the probe_pick_talk_mission.js way) -> the warehouse shard + the shared core only: 0 site-shard files (go_there.js, task_arrival.js,
//      task_form.js), 0 erp/ requests after page ready, §SHARD ... why=mission
//   S4 a SITE mission on a phone (HHS, built from 3 positioned IfcDoor rows the witness_task_mission.js way) -> task_arrival.js + task_form.js once each, 0 warehouse-shard files, 0 HQ-only erp/
//      (site stream, prompts/NLP_GUIDED_CATEGORIES.md "SITE STREAM build" item 1). MUT siteLoadsWarehouse (served task_mission.js: the site branch also loads the warehouse shard) -> S4 must FAIL.
//   §PHONE_MEM step=<name> heapMB=<after a forced GC> deltaMB=<vs that page's ready> erpModules=<requests of erp/ files flagged "phone": false in viewer/modules.json> at every step.
//   MUT bootWarehouse (served viewer.html with the two boot tags restored) -> S1 must FAIL.
// NOT JUDGED: a real phone (heap is the desktop engine's with a phone UA), the service worker's precache (blocked here; wh_walk.js / wh_route.js stay in PRECACHE_ASSETS for offline).
// RUN: node viewer/tests/witness_shard.js   (~10-20 min: two HHS loads + three GardenWorld loads)
// VERDICT: §W-SHARD checks=<n> fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'witness_shard.log'), out = [];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.csv': 'text/csv', '.xml': 'text/xml', '.mjs': 'text/javascript' };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const SHARD = ['wh_route.js', 'wh_walk.js'], SITE = ['go_there.js', 'task_arrival.js', 'task_form.js'];
// the mutant: today's boot before the shard — the two tags put back where they stood (viewer/viewer.html before the change, :1125-1126)
const BOOT_TAGS = '<script src="wh_route.js" onerror="console.warn(\'§LOAD_FAIL wh_route.js — pick walk disabled\')"></script>\n<script src="wh_walk.js" onerror="console.warn(\'§LOAD_FAIL wh_walk.js — pick walk disabled\')"></script>\n';
let MUT = null;
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; }
  let body = buf;
  if (MUT === 'siteLoadsWarehouse' && p === '/viewer/task_mission.js') { const t = buf.toString('utf8'), anchor = "if (!(window.TaskArrival && window.TaskForm) && A.lazy) await A.lazy('sitetasks');"; if (t.indexOf(anchor) < 0) throw new Error('mutant anchor siteLoadsWarehouse not found'); body = Buffer.from(t.replace(anchor, "await A.shard('warehouse', 'mission'); " + anchor)); }
  if (MUT === 'bootWarehouse' && p === '/viewer/viewer.html') { const t = buf.toString('utf8'), at = t.indexOf('<script src="city.js'); if (at < 0) throw new Error('mutant anchor not found'); body = Buffer.from(t.slice(0, at) + BOOT_TAGS + t.slice(at)); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const HQONLY = new Set(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/modules.json'), 'utf8')).modules).filter(([k, v]) => /^erp\//.test(k) && v.phone === false).map(([k]) => k));
const isHq = u => { const m = /\/(erp\/[^?#]+)/.exec(u); return !!m && HQONLY.has(m[1]); };
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
const DESK = { viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' };
const named = (reqs, f) => reqs.filter(u => new RegExp('/viewer/' + f.replace('.', '\\.') + '(\\?|$)').test(u)).length;

async function page(ctx, base, db) {
  const pg = await ctx.newPage(), logs = [], reqs = []; pg.on('request', r => reqs.push(r.url())); pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.goto(base + '/viewer/viewer.html?db=../buildings/' + db, { waitUntil: 'domcontentloaded', timeout: 300000 });
  let ready = false; for (let i = 0; i < 1200 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP.streaming === false && APP.lazy && typeof APP._whGate === 'boolean')).catch(() => false); }
  if (ready) await sleep(3000);   // the page's own idle timers (pill builds, gates) settle before the boot count is read
  return { pg, logs, reqs, ready, R: { mem: [] } };
}
async function mem(V, step) {
  if (!V.cdp) V.cdp = await V.pg.context().newCDPSession(V.pg);
  for (let i = 0; i < 2; i++) { await V.cdp.send('HeapProfiler.collectGarbage'); await sleep(150); }
  const mb = await V.pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1);
  if (step === 'ready') V.R.base = mb; const d = mb - V.R.base, hq = V.reqs.filter(isHq).length;
  V.R.mem.push({ step, mb, d, hq }); S('§PHONE_MEM step=' + step + ' heapMB=' + mb.toFixed(1) + ' deltaMB=' + d.toFixed(1) + ' erpModules=' + hq + ' (' + V.tag + ')'); return mb;
}
async function s1(br, base, tag) {   // HHS, no bins
  const ctx = await br.newContext(PHONE), V = await page(ctx, base, 'HHS_Office_Federated_extracted.db'); V.tag = tag;
  const R = { ready: V.ready };
  if (V.ready) { R.gate = await V.pg.evaluate(() => APP._whGate); R.shard = SHARD.map(f => named(V.reqs, f)); R.heap = await mem(V, 'ready'); R.gateLine = V.logs.filter(l => /§WH_GATE/.test(l))[0] || null; R.errs = V.logs.filter(l => /^PAGEERR/.test(l)).length; }
  await ctx.close(); S('§SHARD_S1 ' + tag + ' ' + JSON.stringify(R)); return R;
}
async function s2(br, base) {   // GardenWorld: pill shown, shard not yet requested; the pill's tap loads it once and opens the walk
  const ctx = await br.newContext(PHONE), V = await page(ctx, base, 'warehouse_gardenworld.db'); V.tag = 'S2';
  const R = { ready: V.ready }; if (!V.ready) { await ctx.close(); return R; }
  R.gate = await V.pg.evaluate(() => APP._whGate); R.pill = await V.pg.evaluate(() => { const b = document.getElementById('pill-whwalk'); return !!b; });
  R.before = SHARD.map(f => named(V.reqs, f)); await mem(V, 'ready');
  await V.pg.evaluate(() => document.getElementById('pill-whwalk').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));   // the rail button's own handler is on pointerup (common/pill_builder.js), not click
  for (let i = 0; i < 150 && !V.logs.some(l => /^§WH MODE walk-on/.test(l)); i++) await sleep(200);   // the walk engaged (its own line); with no shipment on a phone it then says "No pick mission on this device" and closes
  await sleep(1500); R.open = V.logs.some(l => /^§WH MODE walk-on/.test(l)); R.walkLines = V.logs.filter(l => /^§WH (OPEN|MODE|INIT)/.test(l)).slice(0, 4); R.after = SHARD.map(f => named(V.reqs, f));
  R.shardLine = V.logs.filter(l => /^§SHARD load=warehouse/.test(l)); await mem(V, 'pill-tap');
  R.erpHq = V.reqs.filter(isHq).length; R.errs = V.logs.filter(l => /^PAGEERR/.test(l)); await ctx.close(); S('§SHARD_S2 ' + JSON.stringify(R)); return R;
}
async function s3(br, base) {   // a pick mission on the phone: HQ prepares it through the real ledger, the phone loads it the Missions-drawer way (APP.lazy('tasks') -> APP.loadMission)
  const hqc = await br.newContext(DESK), E = await hqc.newPage(); E.on('dialog', d => d.dismiss().catch(() => {}));
  await E.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load' });
  await E.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 120000 }); await sleep(1500); await E.close();
  const H = await page(hqc, base, 'warehouse_gardenworld.db'); if (!H.ready) { await hqc.close(); return { err: 'HQ viewer not ready' }; }
  const prep = await H.pg.evaluate(async () => { await APP.lazy('missionproc'); await APP.lazy('pickmodel'); const r = await APP.preparePickMission({}); return { error: r.error || null, tasks: r.tasks, mission: r.mission }; });
  S('§SHARD_S3 HQ prepared tasks=' + prep.tasks + ' err=' + prep.error + ' (HQ ' + JSON.stringify(H.logs.filter(l => /^§SHARD load=/.test(l))) + ')'); await hqc.close();
  if (!prep.mission) return { err: 'no mission: ' + prep.error };
  const ctx = await br.newContext(PHONE), V = await page(ctx, base, 'warehouse_gardenworld.db'); V.tag = 'S3';
  const R = { ready: V.ready }; if (!V.ready) { await ctx.close(); return R; }
  await mem(V, 'ready'); const n0 = V.reqs.length;
  R.opened = await V.pg.evaluate(async f => { await APP.lazy('tasks'); const M = await APP.loadMission(f); return { kind: M && M.kind, open: !!(window.WHWalk && WHWalk.isOpen()), steps: window.WHWalk ? WHWalk._state.steps.length : 0 }; }, prep.mission);
  await sleep(1500); await mem(V, 'mission');
  const after = V.reqs.slice(n0); R.shard = SHARD.map(f => named(after, f)); R.site = SITE.map(f => named(after, f)); R.erpAfter = after.filter(u => /\/erp\//.test(u)); R.erpHq = V.reqs.filter(isHq).length;
  R.files = after.filter(u => /\.js(\?|$)/.test(u)).map(u => u.split('/').slice(-2).join('/').split('?')[0]);
  R.shardLine = V.logs.filter(l => /^§SHARD load=warehouse/.test(l)); R.errs = V.logs.filter(l => /^PAGEERR/.test(l)); await ctx.close(); S('§SHARD_S3 ' + JSON.stringify(R)); return R;
}

// S4: a SITE mission on a phone (HHS, no bins) pulls the site shard + core only — never the warehouse shard. The file is built from the model's OWN rows the witness_task_mission.js way.
async function s4(br, base, tag) {
  const ctx = await br.newContext(PHONE), V = await page(ctx, base, 'HHS_Office_Federated_extracted.db'); V.tag = tag;
  const R = { ready: V.ready }; if (!V.ready) { await ctx.close(); return R; }
  await mem(V, 'ready'); const n0 = V.reqs.length, l0 = V.logs.length;
  R.opened = await V.pg.evaluate(async () => {
    APP.cacheStoreyLevels();
    const rows = APP.dbQuery("SELECT m.guid, m.storey, t.center_x, t.center_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcDoor' AND m.storey IS NOT NULL AND t.center_x IS NOT NULL ORDER BY m.guid");
    const picks = []; rows.forEach(r => { if (picks.length < 3 && picks.every(p => Math.hypot(p[2] - r[2], p[3] - r[3]) >= 8)) picks.push(r); });
    const entrance = rows.find(r => picks.indexOf(r) < 0);   // the path's start, as witness_task_mission.js (a path is from -> to)
    if (picks.length < 3 || !entrance) return { err: 'population: positioned IfcDoor rows ' + rows.length + ', picked ' + picks.length };
    const tasks = picks.map((p, i) => { const f = i ? picks[i - 1] : entrance; return { id: 'ws4-task-' + (i + 1), documentno: 'REQ-WS4-' + (i + 1), type: 'ws4-type', summary: 'Check door ' + (i + 1), guid: p[0], storey: p[1], x: p[2], y: p[3], seq: (i + 1) * 10, path: [[f[2], f[3], f[1]], [p[2], p[3], p[1]]] }; });
    const M = { v: 1, mission: { id: 'ws4-mission', name: 'W-SHARD S4 site mission', project: 'ws4-project', model: { db: 'HHS_Office_Federated_extracted.db', version: 'ws4-v1' } }, types: { 'ws4-type': { name: 'Door check', radius_m: 3, form: null } }, tasks };
    await APP.lazy('tasks'); const got = await APP.loadMission(M);
    return { tasks: got && got.tasks ? got.tasks.length : 0, kind: got && got.kind || 'site', guids: picks.map(p => p[0]) };
  });
  await sleep(1500); await mem(V, 'site-mission');
  const after = V.reqs.slice(n0); R.shard = SHARD.map(f => named(after, f)); R.site = ['task_arrival.js', 'task_form.js'].map(f => named(after, f)); R.erpHq = V.reqs.filter(isHq).length;
  R.loadLine = V.logs.slice(l0).find(l => /^§MISSION_LOAD /.test(l)) || null; R.whLines = V.logs.slice(l0).filter(l => /^§SHARD load=warehouse/.test(l));
  R.errs = V.logs.filter(l => /^PAGEERR/.test(l)); await ctx.close(); S('§SHARD_S4 ' + tag + ' ' + JSON.stringify(R)); return R;
}
const j4 = r => !!(r.ready && r.opened && !r.opened.err && r.opened.tasks === 3 && /tasks=3 refused=0/.test(r.loadLine || '') && r.site.every(n => n === 1) && r.shard.every(n => n === 0) && r.whLines.length === 0 && r.erpHq === 0);

(async () => {
  let checks = 0, fail = 0, red = 0, inconclusive = []; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc', '--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  const j1 = r => r.ready && r.gate === false && r.shard.every(n => n === 0) && /pill=off/.test(r.gateLine || '');
  try {
    const R1 = await s1(br, base, 'S1');
    if (!R1.ready) inconclusive.push('S1'); else ck('S1', j1(R1), 'HHS (no bins) phone page ready: gate=' + R1.gate + ' wh_route.js/wh_walk.js requests=' + JSON.stringify(R1.shard) + ' · ' + R1.gateLine + ' · heap after GC ' + R1.heap.toFixed(1) + ' MB');
    MUT = 'bootWarehouse'; const M1 = await s1(br, base, 'mutant bootWarehouse'); MUT = null;
    const caught = !M1.ready || !j1(M1); if (caught) red++;
    S('RED bootWarehouse S1 ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: requests ' + JSON.stringify(M1.shard) + ' gate=' + M1.gate);
    if (R1.ready && M1.ready) S('§SHARD_GAIN building=HHS_Office heap boot-tags ' + M1.heap.toFixed(1) + ' MB vs shard ' + R1.heap.toFixed(1) + ' MB -> gain ' + (M1.heap - R1.heap).toFixed(1) + ' MB on a page that has no bins (wh_route.js + wh_walk.js never parsed)');
    const R2 = await s2(br, base);
    if (!R2.ready) inconclusive.push('S2'); else ck('S2', R2.gate === true && R2.pill && R2.before.every(n => n === 0) && R2.after.every(n => n === 1) && R2.open && R2.shardLine.length === 1 && /why=pill bytes=[1-9]/.test(R2.shardLine[0]) && R2.erpHq === 0,
      'GardenWorld phone page ready: gate=' + R2.gate + ' pill shown=' + R2.pill + ' shard requests before the tap ' + JSON.stringify(R2.before) + ' · after the tap ' + JSON.stringify(R2.after) + ' (want 1 each) walk engaged=' + R2.open + ' ' + JSON.stringify(R2.walkLines) + ' · ' + JSON.stringify(R2.shardLine) + ' · HQ-only erp/ requests=' + R2.erpHq + ' page errors=' + R2.errs.length);
    const R3 = await s3(br, base);
    if (R3.err || !R3.ready) { inconclusive.push('S3'); S('INCONCLUSIVE S3 ' + (R3.err || 'phone page not ready')); }
    else ck('S3', R3.opened && R3.opened.kind === 'pick' && R3.opened.open && R3.opened.steps > 0 && R3.shard.every(n => n === 1) && R3.site.every(n => n === 0) && R3.erpAfter.length === 0 && R3.erpHq === 0 && R3.shardLine.length === 1 && /why=mission/.test(R3.shardLine[0]),
      'pick mission on the phone: walk open=' + (R3.opened && R3.opened.open) + ' steps=' + (R3.opened && R3.opened.steps) + ' · shard files ' + JSON.stringify(R3.shard) + ' · site-shard files (go_there, task_arrival, task_form) ' + JSON.stringify(R3.site) + ' · erp/ requests after ready ' + R3.erpAfter.length + ' HQ-only ' + R3.erpHq + ' · js loaded for it ' + JSON.stringify(R3.files) + ' · ' + JSON.stringify(R3.shardLine));
    const R4 = await s4(br, base, 'S4');
    if (!R4.ready || (R4.opened && R4.opened.err)) { inconclusive.push('S4'); S('INCONCLUSIVE S4 ' + (R4.opened && R4.opened.err || 'phone page not ready')); }
    else ck('S4', j4(R4), 'site mission on the phone (HHS doors ' + JSON.stringify(R4.opened && R4.opened.guids) + '): ' + R4.loadLine + ' · site-shard files (task_arrival, task_form) ' + JSON.stringify(R4.site) + ' (want 1 each) · warehouse shard files ' + JSON.stringify(R4.shard) + ' (want 0) · §SHARD load=warehouse lines ' + R4.whLines.length + ' · HQ-only erp/ ' + R4.erpHq + ' · page errors ' + R4.errs.length);
    MUT = 'siteLoadsWarehouse'; const M4 = await s4(br, base, 'mutant siteLoadsWarehouse'); MUT = null;
    const caught4 = M4.ready && !j4(M4); if (caught4) red++;
    S('RED siteLoadsWarehouse S4 ' + (caught4 ? 'caught' : 'NOT CAUGHT') + ' :: warehouse shard files ' + JSON.stringify(M4.shard) + ' lines ' + (M4.whLines || []).length);
  } catch (e) { S('§WITNESS_ERR ' + e.stack.split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close();
  S('§W-SHARD checks=' + checks + ' fail=' + fail + ' red=' + red + '/2 verdict=' + (!checks || inconclusive.length ? 'INCONCLUSIVE' + (inconclusive.length ? ' inconclusive=' + inconclusive.join(',') : '') : fail || red < 2 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
