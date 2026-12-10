// ⚠ DO NOT REMOVE — PROBE P-STOP-WORK (prompts/NLP_GUIDED_CATEGORIES.md "Item 5"). READ viewer/tests/probe_stop_work.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-STOP-WORK judges the rule over a stubbed filter. This judges the REAL HHS page on a PHONE profile with the REAL discipline filter (panels.js filterDiscs over the meshes):
//   on a walk, a label read at a spot with services and structure near ends WHAT'S HERE on "Are you stopping to work here?"; yes -> the likeliest discipline offered first; yes -> the view keeps ARC + that
//   discipline only; walking 10 m away gives the view back exactly as it was; the phone's memory stays in the PHONE MEMORY GUARD.
// SIMULATED (said): the page's voice (its own final() through window.__findTalkTest, as P-WHATS-HERE); the label read = APP.anchorInput(guid, 'qr'); walking away = the walk camera moved 10 m (IFC x).
//   Headless Chromium on a phone profile, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU.
//   B1 walk mode on (APP.setWalkAnchor) · the read -> §HERE_ANCHOR known=1 moved=true · §STOP_WORK ask · said ends "Are you stopping to work here?" · pending "here offer"
//   B2 yes -> "Do you want to see the <first> here?" where <first> = the non-ARC discipline with the most elements within 5 m (recomputed here from the page's rows in JS)
//   B3 yes -> §STOP_WORK show disc=<first> · APP.hiddenDiscs == the model's disciplines minus ARC and <first> · the camera 10 m away -> §STOP_WORK release why=away · APP.hiddenDiscs == before the stop
//   M-PHONE §PHONE_MEM at ready / talk / stop-work / released: erpModules == 0, the delta over ready <= 40 MB
//   MUT noAway (served whats_here.js: the leave check removed) -> B3 FAILS
// RUN: node viewer/tests/probe_stop_work.js   VERDICT: §P-STOP-WORK checks=<n> fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'probe_stop_work.log'), out = [];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.png': 'image/png', '.sql': 'application/sql' };
const DB = 'buildings/HHS_Office_Federated_extracted.db';
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let MUT = null;
const MUTS = { noAway: ['/viewer/whats_here.js', "if (Math.hypot(q.ix - p.x, q.iy - p.y) > WORK_M) stopRelease('away');", ''] };
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end(); return; }
  let body = buf; const M = MUT && MUTS[MUT]; if (M && p === M[0]) { const t = buf.toString('utf8'); if (t.indexOf(M[1]) < 0) throw new Error('mutant ' + MUT + ' anchor not found'); body = Buffer.from(t.replace(M[1], M[2])); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const HQONLY = new Set(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/modules.json'), 'utf8')).modules).filter(([k, v]) => /^erp\//.test(k) && v.phone === false).map(([k]) => k));
const isHq = u => { const m = /\/(erp\/[^?#]+)/.exec(u); return !!m && HQONLY.has(m[1]); };
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
const INIT = () => {
  window.__said = []; window.__stub = { cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async () => {}, level: () => 0.5 } };
};
async function run(br, base) {
  const ctx = await br.newContext(PHONE); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), logs = [], reqs = []; pg.on('request', r => reqs.push(r.url())); pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  const R = { mem: [] }; let cdp = null;
  const mem = async step => { if (!cdp) cdp = await pg.context().newCDPSession(pg); for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(150); }
    const mb = await pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1); if (step === 'ready') R.base = mb; const d = mb - R.base, hq = reqs.filter(isHq).length;
    R.mem.push({ step, mb, d, hq }); S('§PHONE_MEM step=' + step + ' heapMB=' + mb.toFixed(1) + ' deltaMB=' + d.toFixed(1) + ' erpModules=' + hq); };
  await pg.goto(base + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 300000 });
  for (let i = 0; i < 4000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await mem('ready');
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  const phase = () => pg.evaluate(() => { const v = window.__findTalk && window.__findTalk.voice && window.__findTalk.voice(); const s = v && v.state ? v.state() : null; return s && s.phase; });
  for (let i = 0; i < 100 && (await phase()) !== 'listening'; i++) await sleep(150);   // a PHONE starts Talk by itself; a tap during that start turns it off (P-HERE-OFFERS finding)
  if ((await phase()) !== 'listening') { await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await phase()) !== 'listening'; i++) await sleep(150); }
  if ((await phase()) !== 'listening') { R.err = 'Talk not listening'; await ctx.close(); return R; }
  await mem('talk');
  await pg.evaluate(() => APP.setWalkAnchor()); for (let i = 0; i < 50 && !(await pg.evaluate(() => APP.walkModeActive === true)); i++) await sleep(100);
  // the spot, from the page's own rows (JS): the first element (by guid) with >= 2 non-ARC disciplines within 5 m / dz 2.2
  R.spot = await pg.evaluate(() => {
    const E = APP.dbQuery("SELECT m.guid, m.discipline, t.center_x, t.center_y, COALESCE(t.center_z, 0) FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.discipline IS NOT NULL AND m.discipline <> '' AND m.element_name IS NOT NULL AND t.center_x IS NOT NULL ORDER BY m.guid");
    const discs = Array.from(new Set(E.map(e => e[1]))).sort();
    for (const e of E) { const c = {}; E.forEach(f => { if (Math.hypot(f[2] - e[2], f[3] - e[3]) < 5 && Math.abs(f[4] - e[4]) < 2.2) c[f[1]] = (c[f[1]] || 0) + 1; });
      const pr = Object.keys(c).filter(d => d !== 'ARC').sort((a, b) => c[b] - c[a] || (a < b ? -1 : 1)); if (pr.length >= 2) return { guid: e[0], present: pr.map(d => d + ':' + c[d]), first: pr[0], discs }; }
    return null; });
  if (!R.spot) { R.err = 'no spot with two non-ARC disciplines'; await ctx.close(); return R; }
  R.before = await pg.evaluate(() => Array.from(APP.hiddenDiscs).sort());
  await pg.evaluate(() => APP.lazy('anchor'));
  const pending = () => pg.evaluate(() => { const v = window.__findTalk.voice(); return v && v.state ? v.state().pending : null; });
  let n = logs.length; await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(g => APP.anchorInput(g, 'qr'), R.spot.guid);
  for (let i = 0; i < 120 && !logs.slice(n).some(l => /^§WHATS_HERE (clashes|none)/.test(l)); i++) await sleep(250); await sleep(800);
  R.b1 = { here: logs.slice(n).find(l => /^§HERE_ANCHOR /.test(l)) || null, ask: logs.slice(n).find(l => /^§STOP_WORK ask/.test(l)) || null, said: await pg.evaluate(() => window.__said.slice()), pending: await pending() };
  const yes = async () => { const k = await pg.evaluate(() => window.__said.length); await Promise.race([pg.evaluate(() => window.__stub.cb.final('yes')), sleep(20000)]); for (let i = 0; i < 40 && (await pg.evaluate(() => window.__said.length)) === k; i++) await sleep(150); await sleep(500); return pg.evaluate(k2 => window.__said.slice(k2), k); };
  R.b2 = { said: await yes(), pending: await pending() };
  n = logs.length; R.b3 = { said: await yes() }; R.b3.show = logs.slice(n).find(l => /^§STOP_WORK show/.test(l)) || null; R.b3.hidden = await pg.evaluate(() => Array.from(APP.hiddenDiscs).sort());
  await mem('stop-work');
  n = logs.length; await pg.evaluate(() => { APP.camera.position.x += 10; }); for (let i = 0; i < 20 && !logs.slice(n).some(l => /^§STOP_WORK release/.test(l)); i++) await sleep(250);
  R.b3.release = logs.slice(n).find(l => /^§STOP_WORK release/.test(l)) || null; R.b3.after = await pg.evaluate(() => Array.from(APP.hiddenDiscs).sort());
  await mem('released');
  R.errs = logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3); await ctx.close(); return R;
}
const WORD = { STR: 'structure', MEP: 'services', ACMV: 'air-conditioning', PLB: 'plumbing', ELEC: 'electrical', FP: 'fire protection' };
const b3 = R => { const want = R.spot.discs.filter(d => d !== 'ARC' && d !== R.spot.first);
  return !!(R.b3.show && new RegExp('disc=' + R.spot.first + ' why=offer').test(R.b3.show) && JSON.stringify(R.b3.hidden) === JSON.stringify(want) && /why=away/.test(R.b3.release || '') && JSON.stringify(R.b3.after) === JSON.stringify(R.before)); };
(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--enable-precise-memory-info', '--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  let inc = false;
  try {
    const R = await run(br, base); S('§P_STOP_WORK ' + JSON.stringify(R).slice(0, 2500));
    if (R.err) { inc = true; S('INCONCLUSIVE ' + R.err); }
    else {
      const s1 = R.b1.said[R.b1.said.length - 1] || '', s2 = (R.b2.said || []).join(' ');
      ck('B1', /known=1/.test(R.b1.here || '') && /moved=true/.test(R.b1.here || '') && !!R.b1.ask && /Are you stopping to work here\?$/.test(s1) && R.b1.pending === 'here offer', R.b1.here + ' · ' + R.b1.ask + ' · said ' + JSON.stringify(s1) + ' · pending=' + R.b1.pending);
      ck('B2', s2 === 'Do you want to see the ' + (WORD[R.spot.first] || R.spot.first) + ' here?' && R.b2.pending === 'here offer', 'said ' + JSON.stringify(s2) + ' · present at the spot (page rows, JS) ' + JSON.stringify(R.spot.present));
      ck('B3', b3(R), R.b3.show + ' · hidden ' + JSON.stringify(R.b3.hidden) + ' · said ' + JSON.stringify(R.b3.said) + ' · ' + R.b3.release + ' · hidden after ' + JSON.stringify(R.b3.after) + ' == before ' + JSON.stringify(R.before));
      const mx = Math.max.apply(null, R.mem.map(m => m.d)); ck('M-PHONE', R.mem.length === 4 && R.mem.every(m => m.hq === 0) && mx <= 40, 'steps ' + JSON.stringify(R.mem.map(m => m.step + ':' + m.d.toFixed(1) + 'MB/erp' + m.hq)) + ' · max delta ' + mx.toFixed(1) + ' MB (limit 40)');
    }
    MUT = 'noAway'; const M = await run(br, base); MUT = null; const c = !M.err && !b3(M); if (c) red++; S('RED noAway B3 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + (M.err || JSON.stringify(M.b3)));
  } catch (e) { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close();
  S('§P-STOP-WORK checks=' + checks + ' fail=' + fail + ' red=' + red + '/1 verdict=' + (fail ? 'FAIL' : !checks || inc ? 'INCONCLUSIVE' : red < 1 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
