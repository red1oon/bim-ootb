#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-PLAN-GF-PRESET (bim-compiler prompts/MODELLER_MASTER.md §RVT-TOUR AUDIT 2026-12-16, row G8a). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the 2D plan's "GF" preset cut the storey with the MOST doors ('Level 4' on a 15-storey .rvt building, 'Level 2' on Duplex). The ground plan is the LOWEST storey that has a door; the next plan the next one.
//   Since M2D-LOCK-ROW (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D) there is no GF / L1 preset and no door rule in the page: every storey has its own plan ROW and button. The issue is judged on those rows:
//   G1 the lowest storey with >= 1 door has a plan button, and it is the LOWEST-cut plan button among the storeys with a door   G2 the next storey up that has a door has one too
//   G3 clicking each cuts at that storey's floor + 1.2 m (the page's own §VIEW_CLIP line, 1 cm)
// The expected storeys are computed HERE from the page's own storey list (SectionCut.detectStoreys: name, floorZ, elementCount) and a door count per storey read by sql.js from the DB file.
// INCONCLUSIVE (exit 2): the db has no door with a storey, or fewer than 2 storeys with a door (G2 not judged: said so, G1 still judged). Run: NODE_PATH=<bim-ootb>/node_modules PLAN_DB=<db> node viewer/tests/witness_plan_gf_preset.js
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
  pg.on('console', m => { const t = m.text(); if (/§VIEW_CLIP apply|§VIEW_LOCK row=|§M2D_FLOORS ask=/.test(t)) L.push(t); });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/viewer/viewer.html?db=/buildings/__w.db');
  await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false, null, { timeout: 240000 }).catch(() => {}); await pg.waitForTimeout(3000);
  await pg.evaluate(() => window.open2DPlans()); await pg.waitForSelector('#grid-overlay-panel .grid-view-btn', { timeout: 60000 }).catch(() => {});
  // the panel may ask the room routine for the storeys' floors and relist its plans (bim-compiler MODELLER_MASTER §MODELLER-2D, M2D-FLOOR-FROM-ROOMS S3): the floors and the buttons are read after its answer
  for (let i = 0; i < 2400 && !L.some(l => /§M2D_FLOORS ask=/.test(l)); i++) await pg.waitForTimeout(250);
  console.log('  ' + (L.filter(l => /§M2D_FLOORS ask=/.test(l)).pop() || 'no §M2D_FLOORS line in 600 s: judged on the list as it stood').slice(0, 200));
  await pg.waitForTimeout(500);
  const storeys = await pg.evaluate(() => SectionCut.detectStoreys(APP.db).map(s => ({ name: s.name, floorZ: s.floorZ, n: s.elementCount })));
  const btns = await pg.evaluate(() => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).map(b => b.getAttribute('data-view')));
  const click = async id => { const n0 = L.length; await pg.evaluate(id => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).find(b => b.getAttribute('data-view') === id).dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), id);
    for (let i = 0; i < 20 && !L.slice(n0).some(l => /§VIEW_LOCK row=/.test(l)); i++) await pg.waitForTimeout(250); const c = L.slice(n0).find(l => /§VIEW_CLIP apply/.test(l)) || ''; return +(/cutZ=(-?[\d.]+)/.exec(c) || [])[1]; };
  let sig = storeys.filter(s => s.n >= 5); if (!sig.length) sig = storeys;
  const exp = sig.filter(s => (doors[s.name] || 0) > 0).sort((a, b) => a.floorZ - b.floorZ), has = s => btns.includes('c:plan:' + s.name);
  const planOrder = btns.filter(b => b.indexOf('c:plan:') === 0), firstDoored = planOrder.find(b => exp.some(s => 'c:plan:' + s.name === b));   // the panel lists the plans lowest cut first
  ck('G1 the lowest storey with a door has a plan button, the lowest of the doored ones', exp.length > 0 && has(exp[0]) && firstDoored === 'c:plan:' + exp[0].name, 'lowest doored "' + (exp[0] || {}).name + '" button=' + (exp[0] ? has(exp[0]) : false) + ' first doored plan button="' + firstDoored + '" (plan buttons=' + planOrder.length + '; storeys with doors: ' + exp.map(s => s.name + '@' + s.floorZ.toFixed(2) + '=' + doors[s.name]).join(', ') + ')');
  if (exp.length > 1) ck('G2 the next storey with a door has a plan button', has(exp[1]), '"' + exp[1].name + '" button=' + has(exp[1])); else console.log('§W_PLANGF INCONCLUSIVE G2 only ' + exp.length + ' storey with a door');
  const cuts = []; for (const s of exp.slice(0, 2)) if (has(s)) cuts.push({ s, cut: await click('c:plan:' + s.name) });
  ck('G3 each of those plans cuts at its floor + 1.2 m', cuts.length > 0 && cuts.every(c => Math.abs(c.cut - (c.s.floorZ + 1.2)) < 0.011), cuts.map(c => '"' + c.s.name + '" cutZ ' + c.cut + ' floor ' + c.s.floorZ.toFixed(2)).join(' | ') || 'no plan clicked');
  console.log('§W_PLANGF_VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' db=' + path.basename(DBF) + ' fail=' + fails);
  await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§W_PLANGF_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
