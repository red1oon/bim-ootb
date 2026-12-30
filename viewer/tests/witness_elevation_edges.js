#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-ELEVATION-EDGES (bim-compiler prompts/MODELLER_MASTER.md §RVT-TOUR AUDIT 2026-12-16, row G8b). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the four elevation presets (Front / Back / Left / Right) of the 2D plan overlay drew 0 edges on EVERY building (Duplex, HHS, .rvt-opened):
//   viewer/elevation.js loadGeometry() selected vertex_count / face_count, columns the shipped component_geometries does not have; the throw was swallowed.
//   E1 every face   §GRID_VIEW contours=elevation edges=<n> with n > 0 for front, rear, left, right
//   E2 not vacuous  §EL_PROJECT elements == the number of elevation-class elements that have a geometry row, counted HERE by sql.js straight from the DB file (independent of the page)
//   E3 no errors    no page error
// INCONCLUSIVE (exit 2): no DB, or 0 elevation-class elements with geometry (nothing to project). Run: NODE_PATH=<bim-ootb>/node_modules ELEV_DB=<db> node viewer/tests/witness_elevation_edges.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const initSqlJs = require('sql.js');
const ROOT = path.join(__dirname, '..', '..'), DBF = process.env.ELEV_DB || path.join(os.homedir(), 'bim-ootb', 'buildings', 'Duplex_extracted.db');
const CLASSES = ['IfcWall', 'IfcWallStandardCase', 'IfcColumn', 'IfcSlab', 'IfcRoof', 'IfcWindow', 'IfcDoor', 'IfcPlate', 'IfcBeam', 'IfcMember', 'IfcCurtainWall', 'IfcStair', 'IfcRailing'];   // viewer/elevation.js ELEVATION_CLASSES
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
let fails = 0; const ck = (id, ok, d) => { if (!ok) fails++; console.log('§W_ELEV ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + ' ' + d); };
(async () => {
  if (!fs.existsSync(DBF) || fs.statSync(DBF).size < 4096) { console.log('§W_ELEV_VERDICT INCONCLUSIVE no db ' + DBF); process.exit(2); }
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(DBF));
  const has = t => db.exec("SELECT 1 FROM sqlite_master WHERE name='" + t + "'").length > 0;
  const geo = ['component_geometries', 'base_geometries'].filter(has);
  const inList = CLASSES.map(c => "'" + c + "'").join(',');
  const expect = geo.length ? db.exec("SELECT COUNT(*) FROM elements_meta em JOIN element_instances ei ON ei.guid=em.guid JOIN element_transforms et ON et.guid=em.guid WHERE em.ifc_class IN (" + inList + ") AND (" +
    geo.map(t => 'ei.geometry_hash IN (SELECT geometry_hash FROM ' + t + ' WHERE vertices IS NOT NULL AND faces IS NOT NULL)').join(' OR ') + ')')[0].values[0][0] : 0;
  if (!expect) { console.log('§W_ELEV_VERDICT INCONCLUSIVE 0 elevation-class elements with a geometry row'); process.exit(2); }
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/buildings/__w.db' ? DBF : path.join(ROOT, path.normalize(u));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const br = await chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await (await br.newContext({ serviceWorkers: 'block', viewport: { width: 1400, height: 900 } })).newPage(); const L = [], errs = [];
  pg.on('console', m => { const t = m.text(); if (/§GRID_VIEW contours=elevation|§EL_PROJECT|§EL_QUERY/.test(t)) L.push(t); }); pg.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/viewer/viewer.html?db=/buildings/__w.db');
  await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false, null, { timeout: 240000 }).catch(() => {}); await pg.waitForTimeout(3000);
  await pg.evaluate(() => window.open2DPlans()); await pg.waitForSelector('#grid-overlay-panel .grid-view-btn', { timeout: 60000 }).catch(() => {});
  const got = {};
  for (const v of ['front', 'rear', 'left', 'right']) {
    const n0 = L.length; await pg.evaluate(v => { const b = document.querySelector('#grid-overlay-panel .grid-view-btn[data-view="c:' + v + '"]'); if (b)   /* the side's row of model_views (M2D-LOCK-ROW) */ b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }, v);
    for (let i = 0; i < 60 && !L.slice(n0).some(l => /§GRID_VIEW contours=elevation/.test(l)); i++) await pg.waitForTimeout(500);
    const mine = L.slice(n0), gv = mine.find(l => /§GRID_VIEW contours=elevation/.test(l)) || '', pr = mine.find(l => /§EL_PROJECT/.test(l)) || '';
    got[v] = { edges: +(/edges=(\d+)/.exec(gv) || [])[1], elements: +(/elements=(\d+)/.exec(pr) || [])[1] };
  }
  ck('E1 every face draws edges', Object.values(got).every(g => g.edges > 0), JSON.stringify(got));
  ck('E2 projected elements == independent SQL count (' + expect + ')', Object.values(got).every(g => g.elements === expect), 'per face ' + Object.values(got).map(g => g.elements).join('/'));
  ck('E3 no page error', errs.length === 0, errs.join(';'));
  console.log('§W_ELEV_VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' db=' + path.basename(DBF) + ' fail=' + fails);
  await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§W_ELEV_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
