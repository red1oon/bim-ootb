#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-PLAN-GF-PRESET (bim-compiler prompts/MODELLER_MASTER.md §RVT-TOUR AUDIT 2026-12-16, row G8a). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the 2D plan's "GF" preset cut the storey with the MOST doors ('Level 4' on a 15-storey .rvt building, 'Level 2' on Duplex). GF is the LOWEST storey that has a door; L1 the next one.
//   G1 GF storey == the lowest-floor storey with >= 1 door   G2 L1 storey == the next storey up that has a door   G3 the cut height == that storey's floor + 1.2 m
// The expected storeys are computed HERE from the page's own storey list (SectionCut.detectStoreys: name, floorZ, elementCount) and a door count per storey read by sql.js from the DB file.
// INCONCLUSIVE (exit 2): the db has no door with a storey, or fewer than 2 storeys with a door (L1 not judged: said so, GF still judged). Run: NODE_PATH=<bim-ootb>/node_modules PLAN_DB=<db> node viewer/tests/witness_plan_gf_preset.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const initSqlJs = require('sql.js');
const ROOT = path.join(__dirname, '..', '..'), DBF = process.env.PLAN_DB || path.join(os.homedir(), 'bim-ootb', 'buildings', 'Duplex_extracted.db');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
let fails = 0; const ck = (id, ok, d) => { if (!ok) fails++; console.log('§W_PLANGF ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + ' ' + d); };
(async () => {
  if (!fs.existsSync(DBF) || fs.statSync(DBF).size < 4096) { console.log('§W_PLANGF_VERDICT INCONCLUSIVE no db ' + DBF); process.exit(2); }
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(DBF));
  const dr = db.exec("SELECT storey, COUNT(*) FROM elements_meta WHERE ifc_class IN ('IfcDoor','IfcDoorStandardCase') AND storey IS NOT NULL GROUP BY storey");
  const doors = {}; (dr.length ? dr[0].values : []).forEach(r => { doors[r[0]] = +r[1]; });
  if (!Object.keys(doors).length) { console.log('§W_PLANGF_VERDICT INCONCLUSIVE the db has no door with a storey (nothing to rank)'); process.exit(2); }
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/buildings/__w.db' ? DBF : path.join(ROOT, path.normalize(u));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const br = await chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await (await br.newContext({ serviceWorkers: 'block', viewport: { width: 1400, height: 900 } })).newPage(); const L = [];
  pg.on('console', m => { const t = m.text(); if (/§GRID_STOREY (GF|L1) /.test(t)) L.push(t); });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/viewer/viewer.html?db=/buildings/__w.db');
  await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false, null, { timeout: 240000 }).catch(() => {}); await pg.waitForTimeout(3000);
  const storeys = await pg.evaluate(() => SectionCut.detectStoreys(APP.db).map(s => ({ name: s.name, floorZ: s.floorZ, n: s.elementCount })));
  await pg.evaluate(() => window.open2DPlans()); await pg.waitForSelector('#grid-overlay-panel .grid-view-btn', { timeout: 60000 }).catch(() => {});
  for (const v of ['floor', 'floor1']) { await pg.evaluate(v => document.querySelector('#grid-overlay-panel .grid-view-btn[data-view="' + v + '"]').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), v); await pg.waitForTimeout(2500); }
  let sig = storeys.filter(s => s.n >= 5); if (!sig.length) sig = storeys;
  const exp = sig.filter(s => (doors[s.name] || 0) > 0).sort((a, b) => a.floorZ - b.floorZ);
  const gf = L.find(l => /§GRID_STOREY GF /.test(l)) || '', l1 = L.find(l => /§GRID_STOREY L1 /.test(l)) || '';
  const nm = l => ((/storey="([^"]*)"/.exec(l) || [])[1]), cz = l => +(/cutZ=(-?[\d.]+)/.exec(l) || [])[1];
  ck('G1 GF = lowest storey with a door', exp.length > 0 && nm(gf) === exp[0].name, 'got "' + nm(gf) + '" expected "' + (exp[0] || {}).name + '" (storeys with doors: ' + exp.map(s => s.name + '@' + s.floorZ.toFixed(2) + '=' + doors[s.name]).join(', ') + ')');
  if (exp.length > 1) ck('G2 L1 = next storey with a door', nm(l1) === exp[1].name, 'got "' + nm(l1) + '" expected "' + exp[1].name + '"'); else console.log('§W_PLANGF INCONCLUSIVE G2 only ' + exp.length + ' storey with a door');
  ck('G3 cut height = floor + 1.2 m', exp.length > 0 && Math.abs(cz(gf) - (exp[0].floorZ + 1.2)) < 0.011, 'cutZ ' + cz(gf) + ' floor ' + (exp[0] ? exp[0].floorZ.toFixed(2) : '?'));
  console.log('§W_PLANGF_VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' db=' + path.basename(DBF) + ' fail=' + fails);
  await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§W_PLANGF_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
