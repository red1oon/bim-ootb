// ⚠ DO NOT REMOVE — PROBE P-WHATS-HERE (prompts/NLP_GUIDED_CATEGORIES.md "Item 4a"). READ viewer/tests/probe_whats_here.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-WHATS-HERE judges the rule and the Talk turn over a stub. This judges the REAL HHS page: with the clash list open (said "clash" through the page's own voice chain) and
//   no walk open, a label read at an element NEAR a listed clash goes through the ONE entry to WHAT'S HERE, the page frames a clash that IS near (its point by measure.js _clashPoint, recomputed here), says
//   it and waits on the share question; a label of an element far from every clash says only where you are.
// SIMULATED (said): the page's voice (its own final() through the test seam window.__findTalkTest, as P-WALK-THERE); the label read = APP.anchorInput(guid, 'qr') (the camera is judged by P-ANCHOR-PAGE).
//   Headless Chromium, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU.
//   W1 near: §ANCHOR_IN via=qr to=here ok=true (ok=null on the FIRST scan: go_there.js is loaded by it, §HERE_ANCHOR known=1 is the anchor) · §HERE_ANCHOR known=1 · §WHATS_HERE clashes>=1 · the spoken turn = "You are at <name>." + the clash count + a clash line + "Do you want to share this clash?",
//      the voice pending 'share' · the framed clash's point within 2.0 m (horizontal) / 2.2 m (vertical) of the scanned element's centre and the nearest of the run (recomputed here from _clashPoint)
//   W2 far (>= 6 m from every clash point of the run): said "You are at <name>." with no clash line, nothing pending
//   MUT anyDistance (served hud_cue.js: no distance test) -> W2 FAILS
// RUN: node viewer/tests/probe_whats_here.js   VERDICT: §P-WHATS-HERE checks=<n> fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'probe_whats_here.log'), out = [];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.png': 'image/png', '.sql': 'application/sql' };
const DB = 'buildings/HHS_Office_Federated_extracted.db';
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let MUT = null;
const MUTS = { anyDistance: ['/viewer/hud_cue.js', 'if (d < ARRIVE_M && Math.abs((it.z || 0) - (point.z || 0)) < REACH_DZ) out.push({ item: it, d: d });', 'out.push({ item: it, d: d });'] };
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end(); return; }
  let body = buf; const M = MUT && MUTS[MUT]; if (M && p === M[0]) { const t = buf.toString('utf8'); if (t.indexOf(M[1]) < 0) throw new Error('mutant ' + MUT + ' anchor not found'); body = Buffer.from(t.replace(M[1], M[2])); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const INIT = () => {
  window.__said = []; window.__stub = { cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async () => {}, level: () => 0.5 } };
};
async function run(br, base) {
  const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), logs = []; pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.goto(base + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 300000 });
  for (let i = 0; i < 4000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.click('#find-mode-ask'); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  await pg.click('#find-talk-pill'); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!(window.__stub && window.__stub.cb))); i++) await sleep(100);
  await Promise.race([pg.evaluate(() => window.__stub.cb.final('clash')), sleep(240000)]);
  for (let i = 0; i < 600 && !(await pg.evaluate(() => window.__said.some(x => /Clash 1 of/.test(x)))); i++) await sleep(200);
  await pg.evaluate(() => APP.lazy('anchor'));
  // the population, from the page's own rows: the run's clash points (measure.js _clashPoint) and every positioned element; near = within 1.5 m / dz 1.5 of a clash point, far = >= 6 m from all
  const pick = await pg.evaluate(() => {
    const A = APP, C = (A._currentClashes || []).map((c, i) => { const p = A._clashPoint(c); return p ? { i, x: p.x, y: p.y, z: p.z, a: c[0], b: c[1] } : null; }).filter(Boolean);
    const E = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.element_name IS NOT NULL AND m.guid NOT GLOB 'BIMTAG_*' AND t.center_x IS NOT NULL ORDER BY m.guid");
    let near = null, far = null;
    for (const e of E) { const ds = C.map(c => ({ c, d: Math.hypot(c.x - e[1], c.y - e[2]), dz: Math.abs(c.z - e[3]) }));
      if (!near && ds.some(o => o.d < 1.5 && o.dz < 1.5 && o.c.a !== e[0] && o.c.b !== e[0])) near = e;
      if (!far && ds.every(o => o.d >= 6)) far = e; if (near && far) break; }
    return { clashes: C.length, near, far };
  });
  const R = { clashes: pick.clashes, said0: await pg.evaluate(() => window.__said.slice(-1)) };
  if (!pick.clashes || !pick.near || !pick.far) { R.err = 'population clashes=' + pick.clashes + ' near=' + !!pick.near + ' far=' + !!pick.far; await ctx.close(); return R; }
  const scan = async e => { const n = logs.length; await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(g => APP.anchorInput(g, 'qr'), e[0]);
    for (let i = 0; i < 80 && !logs.slice(n).some(l => /^§WHATS_HERE (clashes|none)/.test(l)); i++) await sleep(250); await sleep(600);
    return { inLine: logs.slice(n).find(l => /^§ANCHOR_IN /.test(l)) || null, hereLine: logs.slice(n).find(l => /^§HERE_ANCHOR /.test(l)) || null, whats: logs.slice(n).find(l => /^§WHATS_HERE (clashes|none)/.test(l)) || null,
      said: await pg.evaluate(() => window.__said.slice()), pending: await pg.evaluate(() => { const v = window.__findTalk && window.__findTalk.voice && window.__findTalk.voice(); return v && v.state ? v.state().pending : null; }),
      framed: await pg.evaluate(() => APP._currentClashViewIdx) }; };
  R.near = await scan(pick.near);
  // the framed clash, judged HERE from the page's own clash points: near the scanned element, and the nearest of the run
  R.nearJudge = await pg.evaluate(([e, id]) => { const A = APP, C = A._currentClashes || [], p = id != null && C[id] ? A._clashPoint(C[id]) : null; if (!p) return null;
    const ds = C.map((c, i) => { const q = A._clashPoint(c); return q && Math.hypot(q.x - e[1], q.y - e[2]) < 2.0 && Math.abs(q.z - e[3]) < 2.2 ? { i, d: Math.hypot(q.x - e[1], q.y - e[2]) } : null; }).filter(Boolean).sort((a, b) => a.d - b.d);
    return { d: Math.hypot(p.x - e[1], p.y - e[2]), dz: Math.abs(p.z - e[3]), nearest: ds.length ? ds[0].i : null, nNear: ds.length }; }, [pick.near, R.near.framed]);
  await pg.evaluate(() => { const v = window.__findTalk.voice(); return v && v.final ? null : null; });
  await Promise.race([pg.evaluate(() => window.__stub.cb.final('no')), sleep(8000)]); await sleep(500);   // decline (the share is never run by the probe)
  R.far = await scan(pick.far);
  R.errs = logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3); await ctx.close(); return R;
}
const w2 = R => !!(R && R.far && /to=here ok=(true|null)/.test(R.far.inLine || '') && R.far.said.length && R.far.said.every(t => !/clash/i.test(t)) && /^You are at /.test(R.far.said[0] || '') && !R.far.pending);
(async () => {
  let checks = 0, fail = 0, red = 0; const inc = [], ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  try {
    const R = await run(br, base); S('§P_WHATS_HERE ' + JSON.stringify(R).slice(0, 1500));
    if (R.err) { inc.push('W1', 'W2'); S('INCONCLUSIVE ' + R.err); }
    else {
      const t = (R.near.said || []).join(' | '), J = R.nearJudge || {};
      ck('W1', /to=here ok=(true|null)/.test(R.near.inLine || '') && /known=1/.test(R.near.hereLine || '') && /^§WHATS_HERE clashes=[1-9]/.test(R.near.whats || '') && /^You are at .+\. There (is a clash|are \d+ clashes) here\. Clash[ :].+\. Do you want to share this clash\?$/.test(R.near.said[R.near.said.length - 1] || '') && R.near.pending === 'share' && J.d < 2.0 && J.dz < 2.2 && J.nearest === R.near.framed,
        'run clashes=' + R.clashes + ' · ' + R.near.inLine + ' · ' + R.near.hereLine + ' · ' + R.near.whats + ' · said ' + JSON.stringify(t) + ' · pending=' + R.near.pending + ' · framed ' + R.near.framed + ' at ' + (J.d == null ? 'n/a' : J.d.toFixed(2) + ' m / dz ' + J.dz.toFixed(2)) + ', the nearest of ' + J.nNear + ' near = ' + J.nearest);
      ck('W2', w2(R), R.far.inLine + ' · ' + R.far.whats + ' · said ' + JSON.stringify(R.far.said) + ' pending=' + R.far.pending);
    }
    MUT = 'anyDistance'; const M = await run(br, base); MUT = null; const c = !M.err && !w2(M); if (c) red++; S('RED anyDistance W2 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + JSON.stringify(M.far && M.far.said));
  } catch (e) { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close();
  S('§P-WHATS-HERE checks=' + checks + ' fail=' + fail + ' red=' + red + '/1 verdict=' + (fail ? 'FAIL' : !checks || inc.length ? 'INCONCLUSIVE inconclusive=' + inc.join(',') : red < 1 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
