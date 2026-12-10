// ⚠ DO NOT REMOVE — PROBE P-SIM-READERS (prompts/NLP_GUIDED_CATEGORIES.md "Item 3d"). READ viewer/tests/probe_sim_readers.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-SIM-READERS judges the mockup in a stub. This judges the REAL pages with ?simreaders=1 on a PHONE profile: (A) GardenWorld — the default gate is in the model (self-heal
//   patch), walk mode starts at it by its own door rule, walking in through it makes the SIMULATED gate reader fire once through the real reader seam, the page says where you are and shows the small
//   "simulated" line; (B) HHS — on a real walk there (NFC listening by its own rule, the stand-in NDEFReader because headless Chromium has no Web NFC), the walker reaching a route door's tag makes ONE
//   simulated tap that walk there takes as a signpost.
// SIMULATED (said): the page's voice (window.__findTalkTest); walking = the walk camera moved in steps; the readers themselves (that is what is under test, marked simulated on screen and in every line).
//   Headless Chromium on a phone profile, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU.
//   A1 §PATCH_APPLY on GardenWorld + the gate BIMGATE_DEFAULT_GW_SITE_FLOOR drawn (among APP.guidMap's values) · walk mode starts within 4 m of the gate, outside it (IFC y < 0)
//   A2 walking in -> exactly ONE §SIM_READER kind=rfid, §ANCHOR_IN via=rfid … simulated=true, §HERE_ANCHOR known=1, said "You are at Warehouse gate (default position)." and #sim-reader-line says "RFID gate reader · simulated"
//   B1 HHS walk there with ≥ 1 route door carrying an NFC tag · the camera 0.6 m from that tag, at its height -> ONE §SIM_READER kind=nfc, §ANCHOR_IN via=nfc to=walk ok=true tag=1, §WALK_THERE_ANCHOR kind=on, #sim-reader-line "NFC tap · simulated"
//   M-PHONE §PHONE_MEM on both pages: erpModules == 0, the delta over ready <= 40 MB
//   MUT noFlagLoad (served main.js: the ?simreaders=1 boot line removed) -> A2 FAILS (nothing simulates without the module)
// RUN: node viewer/tests/probe_sim_readers.js   VERDICT: §P-SIM-READERS checks=<n> fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'probe_sim_readers.log'), out = [];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.png': 'image/png', '.sql': 'application/sql' };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let MUT = null;
const MUTS = { noFlagLoad: ['/viewer/main.js', /\n {4}if \(APP\.db && \/\[\?&\]simreaders=1\/[^\n]*/, ''] };
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end(); return; }
  let body = buf; const M = MUT && MUTS[MUT]; if (M && p === M[0]) { const t = buf.toString('utf8'); if (!M[1].test(t)) throw new Error('mutant ' + MUT + ' anchor not found'); body = Buffer.from(t.replace(M[1], M[2])); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const HQONLY = new Set(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/modules.json'), 'utf8')).modules).filter(([k, v]) => /^erp\//.test(k) && v.phone === false).map(([k]) => k));
const isHq = u => { const m = /\/(erp\/[^?#]+)/.exec(u); return !!m && HQONLY.has(m[1]); };
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
const INIT = () => {
  window.__said = []; window.__stub = { cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async () => {}, level: () => 0.5 } };
};
async function open(br, base, db) {
  const ctx = await br.newContext(PHONE); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), logs = [], reqs = []; pg.on('request', r => reqs.push(r.url())); pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  const V = { ctx, pg, logs, reqs, mem: [] }; let cdp = null;
  V.memAt = async step => { if (!cdp) cdp = await pg.context().newCDPSession(pg); for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(150); }
    const mb = await pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1); if (step === 'ready') V.base = mb; const d = mb - V.base, hq = reqs.filter(isHq).length; V.mem.push({ step, d, hq }); S('§PHONE_MEM page=' + path.basename(db) + ' step=' + step + ' heapMB=' + mb.toFixed(1) + ' deltaMB=' + d.toFixed(1) + ' erpModules=' + hq); };
  await pg.goto(base + '/viewer/viewer.html?db=../buildings/' + db + '&simreaders=1', { waitUntil: 'domcontentloaded', timeout: 300000 });
  for (let i = 0; i < 4000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await V.memAt('ready');
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  const phase = () => pg.evaluate(() => { const v = window.__findTalk && window.__findTalk.voice && window.__findTalk.voice(); const s = v && v.state ? v.state() : null; return s && s.phase; });
  for (let i = 0; i < 100 && (await phase()) !== 'listening'; i++) await sleep(150);   // a PHONE starts Talk by itself; a tap during that start turns it off (P-HERE-OFFERS finding)
  if ((await phase()) !== 'listening') { await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await phase()) !== 'listening'; i++) await sleep(150); }
  V.listening = (await phase()) === 'listening';
  for (let i = 0; i < 60 && !logs.some(l => /^§SIM_READER ready/.test(l)); i++) await sleep(200);
  return V;
}
const line = V => V.pg.evaluate(() => { const b = document.getElementById('sim-reader-line'); return b && b.style.display !== 'none' ? b.textContent : null; });
async function warehouse(br, base) {
  const V = await open(br, base, 'warehouse_gardenworld.db'), pg = V.pg, R = { listening: V.listening };
  R.patch = V.logs.find(l => /§PATCH_APPLY/.test(l)) || null; R.ready = V.logs.find(l => /^§SIM_READER ready/.test(l)) || null;
  R.gate = await pg.evaluate(() => { const g = 'BIMGATE_DEFAULT_GW_SITE_FLOOR', r = APP.dbQuery('SELECT center_x, center_y FROM element_transforms WHERE guid = ?', [g]); return { drawn: !!(APP.guidMap && Object.values(APP.guidMap).map(String).indexOf(g) >= 0), at: r && r.length ? r[0] : null }; });
  await pg.evaluate(() => APP.setWalkAnchor()); for (let i = 0; i < 50 && !(await pg.evaluate(() => APP.walkModeActive === true)); i++) await sleep(100);
  const camIfc = () => pg.evaluate(() => { const c = APP.camera.position, q = APP.three2ifc(c.x, c.y, c.z); return [q.ix, q.iy, q.iz]; });
  R.start = await camIfc();
  const n = V.logs.length; await pg.evaluate(() => { window.__said.length = 0; });
  // walk in: from the start toward the gate and 3 m past it, 0.5 m a step, 350 ms a step (the reader ticks every 300 ms)
  const gx = R.gate.at ? R.gate.at[0] : 12, gy = R.gate.at ? R.gate.at[1] : 0;
  for (let k = 0; k <= 14; k++) { const f = k / 14, x = R.start[0] + (gx - R.start[0]) * f, y = R.start[1] + (gy + 3 - R.start[1]) * f; await pg.evaluate(([x, y]) => { const t = APP.ifc2three(x, y, 0); APP.camera.position.x = t.x; APP.camera.position.z = t.z; }, [x, y]); await sleep(350);
    if (k === 6) R.lineSeen = await line(V); }
  await sleep(1200);
  const L = V.logs.slice(n); R.sim = L.filter(l => /^§SIM_READER kind=rfid/.test(l)); R.inl = L.filter(l => /^§ANCHOR_IN via=rfid/.test(l)); R.here = L.find(l => /^§HERE_ANCHOR /.test(l)) || null;
  R.said = await pg.evaluate(() => window.__said.slice()); R.line = R.lineSeen || L.some(l => /RFID gate reader/.test(l)) || null; R.lineNow = await line(V);
  await V.memAt('gate'); R.mem = V.mem; R.errs = V.logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3); await V.ctx.close(); return R;
}
async function site(br, base) {
  const V = await open(br, base, 'HHS_Office_Federated_extracted.db'), pg = V.pg, R = { listening: V.listening };
  R.route = await pg.evaluate(async () => {
    const A = APP; await A.lazy('gothere'); A.cacheStoreyLevels();
    const xs = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class IN ('IfcFurnishingElement','IfcFurniture','IfcFlowTerminal','IfcSanitaryTerminal') AND m.storey IS NOT NULL AND t.center_x IS NOT NULL ORDER BY m.guid LIMIT 400");
    let tried = 0;
    for (const x of xs) {
      const nb = A.dbQuery("SELECT t.guid FROM element_transforms t WHERE t.guid <> ? AND abs(t.center_x - ?) < 1.5 AND abs(t.center_y - ?) < 1.5 AND abs(t.center_z - ?) < 2 ORDER BY (t.center_x - ?) * (t.center_x - ?) + (t.center_y - ?) * (t.center_y - ?) LIMIT 1", [x[0], x[1], x[2], x[3], x[1], x[1], x[2], x[2]]);
      if (!nb.length) continue; if (++tried > 60) break;
      const r = await A.goThereWalk([x[0], nb[0][0]]);
      if (r && r.ok) { const S2 = A._walkThere.steps; for (let i = 0; i < S2.length; i++) { const s = S2[i]; if (s.kind !== 'door') continue; const tg = A.dbQuery('SELECT t.center_x, t.center_y, t.center_z FROM element_transforms t WHERE t.guid = ?', ['BIMTAG_NFC_' + s.guid]);
          if (tg && tg.length) return { door: s.guid, tag: 'BIMTAG_NFC_' + s.guid, at: tg[0], idx0: A._walkThere.idx, tried }; } }
      A.closeGoThereRoute('probe-next');
    }
    return { err: 'no walk-there route with a tagged door in ' + tried + ' tries' };
  });
  if (R.route.err) { R.err = R.route.err; await V.ctx.close(); return R; }
  for (let i = 0; i < 40 && !V.logs.some(l => /^§ANCHOR_READ nfc=on/.test(l)); i++) await sleep(250);
  R.nfcOn = V.logs.find(l => /^§ANCHOR_READ nfc=/.test(l)) || null;
  const n = V.logs.length; await pg.evaluate(() => { window.__said.length = 0; });
  await pg.evaluate(a => { const t = APP.ifc2three(a[0] + 0.6, a[1], a[2]); APP.camera.position.set(t.x, t.y, t.z); }, R.route.at);   // at the tag's own height (before the walk starts the camera is in the overview, far above it)
  R.lineNow = null; for (let i = 0; i < 25 && !R.lineNow; i++) { R.lineNow = await line(V); if (!R.lineNow) await sleep(100); }
  R.lineEl = await pg.evaluate(() => { const b = document.getElementById('sim-reader-line'); return b ? { display: b.style.display, text: b.textContent, inBody: document.body.contains(b) } : null; });
  const L = V.logs.slice(n); R.sim = L.filter(l => /^§SIM_READER kind=nfc/.test(l)); R.inl = L.filter(l => /^§ANCHOR_IN via=nfc/.test(l)); R.anchor = L.find(l => /^§WALK_THERE_ANCHOR /.test(l)) || null;
  R.said = await pg.evaluate(() => window.__said.slice());
  await V.memAt('tap'); R.mem = V.mem; R.errs = V.logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3); await V.ctx.close(); return R;
}
const a2 = R => !!(R && R.sim && R.sim.length === 1 && R.inl.length === 1 && /simulated=true/.test(R.inl[0]) && /known=1/.test(R.here || '') && R.said.some(s => /^You are at Warehouse gate \(default position\)\./.test(s)) && R.line);
(async () => {
  let checks = 0, fail = 0, red = 0, inc = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--enable-precise-memory-info', '--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  try {
    const A = await warehouse(br, base); S('§P_SIM_WAREHOUSE ' + JSON.stringify(A).slice(0, 2000));
    ck('A1', A.listening && !!A.ready && /rfid_readers=1/.test(A.ready) && A.gate.drawn && !!A.gate.at && A.start[1] < 0 && Math.hypot(A.start[0] - A.gate.at[0], A.start[1] - A.gate.at[1]) <= 4, (A.patch || 'no §PATCH_APPLY') + ' · ' + A.ready + ' · gate drawn=' + A.gate.drawn + ' at ' + JSON.stringify(A.gate.at) + ' · walk starts at ' + JSON.stringify(A.start.map(v => +v.toFixed(2))));
    ck('A2', a2(A), JSON.stringify(A.sim) + ' · ' + JSON.stringify(A.inl) + ' · ' + A.here + ' · said ' + JSON.stringify(A.said.slice(0, 2)) + ' · line ' + JSON.stringify(A.line));
    const B = await site(br, base); S('§P_SIM_SITE ' + JSON.stringify(B).slice(0, 2000));
    if (B.err) { inc = true; S('INCONCLUSIVE B1 ' + B.err); }
    else ck('B1', B.sim.length === 1 && B.inl.length === 1 && /to=walk ok=true/.test(B.inl[0]) && /tag=1/.test(B.inl[0]) && /^§WALK_THERE_ANCHOR kind=on via=nfc/.test(B.anchor || '') && B.lineNow === 'NFC tap · simulated',
      B.nfcOn + ' · door ' + B.route.door + ' · ' + JSON.stringify(B.sim) + ' · ' + JSON.stringify(B.inl) + ' · ' + B.anchor + ' · line ' + JSON.stringify(B.lineNow) + ' · said ' + JSON.stringify(B.said.slice(0, 1)));
    const M = (A.mem || []).concat(B.mem || []), mx = Math.max.apply(null, M.map(m => m.d)); ck('M-PHONE', M.length >= 4 && M.every(m => m.hq === 0) && mx <= 40, JSON.stringify(M.map(m => m.step + ':' + m.d.toFixed(1) + 'MB/erp' + m.hq)) + ' · max delta ' + mx.toFixed(1) + ' MB (limit 40)');
    MUT = 'noFlagLoad'; const Am = await warehouse(br, base); MUT = null; const c = !a2(Am); if (c) red++; S('RED noFlagLoad A2 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: sim=' + JSON.stringify(Am.sim) + ' said=' + JSON.stringify(Am.said && Am.said.slice(0, 1)));
  } catch (e) { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close();
  S('§P-SIM-READERS checks=' + checks + ' fail=' + fail + ' red=' + red + '/1 verdict=' + (fail ? 'FAIL' : !checks || inc ? 'INCONCLUSIVE' : red < 1 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
