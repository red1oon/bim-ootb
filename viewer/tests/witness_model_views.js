#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-MODEL-VIEWS (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-VIEW-ROW). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: can a ROW of data carry everything a 2D preset button does today, for every storey, and can a .rvt's own view list sit beside those rows?
//   common/model_views.js is loaded into the REAL Viewer page (not wired into any UI yet) and judged against the page's own presets and against the DB file read here by sql.js.
//   V1 computed rows == 5 + the storeys of 5 elements or more, counted HERE by SQL from the DB file (independent of the page)
//   V2 every row's frame is orthonormal and right x up == -look (1e-9)
//   V3 for each preset button the panel offers (front, rear, left, right, roof, floor, floor1): the camera the button gives looks along the row's look with the row's up (< 2e-6 rad: the page's orbit control holds a top view 1e-6 rad off the vertical)
//   V4 every plan row's cut_z == that storey's floor + 1.2 m; and where the page logs §GRID_STOREY GF / L1, the row of that storey has that cut height
//   V5 written into the DB, the DB exported, reopened HERE, read back: the same rows
//   V6 writing the rows leaves elements_meta and element_transforms unchanged (the overlay never touches the model's own tables)
//   With VIEWS_JSON=<upstream rvt-views output of the SAME model> (private; never committed):
//   R1 rvt rows == the listing's views that are not templates and have a plane, counted HERE; rvt_x_view rows == every record of the listing
//   R2 each rvt row's look == the listing's own viewer.frame.look (an independent field of the same record)   R3 every rvt row is confidence=partial   R4 writing source=rvt leaves the computed rows as they were
//   Reported, not judged: how many section origins fall inside the model's extent (the frame between the file and the DB is NOT proven by this witness).
// Break (MUST exit 1): MV_BREAK=flipup (one plan row's up reversed: V2 and V3 must fail).
// INCONCLUSIVE (exit 2): no DB. Run: NODE_PATH=<bim-ootb>/node_modules MV_DB=<db> [VIEWS_JSON=<file>] node viewer/tests/witness_model_views.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const initSqlJs = require('sql.js');
const ROOT = path.join(__dirname, '..', '..'), DBF = process.env.MV_DB || path.join(os.homedir(), 'bim-ootb', 'buildings', 'Duplex_extracted.db'), VJ = process.env.VIEWS_JSON || '', BREAK = process.env.MV_BREAK || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
let fails = 0, judged = 0; const ck = (id, ok, d) => { judged++; if (!ok) fails++; console.log('§W_MV ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + ' | ' + d); };
const inc = (id, d) => console.log('§W_MV INCONCLUSIVE ' + id + ' | ' + d);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ang = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));   // atan2, not acos: acos loses everything under 1e-6 rad near 0
const R = r => [r.rx, r.ry, r.rz], U = r => [r.ux, r.uy, r.uz], L = r => [r.lx, r.ly, r.lz];
(async () => {
  if (!fs.existsSync(DBF) || fs.statSync(DBF).size < 4096) { console.log('§W_MV_VERDICT INCONCLUSIVE no db ' + DBF); process.exit(2); }
  const SQL = await initSqlJs(), bytes0 = fs.readFileSync(DBF), db0 = new SQL.Database(bytes0);
  const expStoreys = db0.exec('SELECT m.storey, COUNT(*) FROM elements_meta m JOIN element_transforms et ON m.guid = et.guid WHERE m.storey IS NOT NULL GROUP BY m.storey HAVING COUNT(*) >= 5');
  const nStoreys = expStoreys.length ? expStoreys[0].values.length : 0;
  const tableHash = d => ['elements_meta', 'element_transforms'].map(t => crypto.createHash('sha256').update(JSON.stringify(d.exec('SELECT * FROM ' + t + ' ORDER BY guid'))).digest('hex').slice(0, 12)).join('/');
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/buildings/__w.db' ? DBF : path.join(ROOT, path.normalize(u));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const br = await chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await (await br.newContext({ serviceWorkers: 'block', viewport: { width: 1400, height: 900 } })).newPage(); const LOG = [], errs = [];
  pg.on('console', m => { const t = m.text(); if (/§GRID_STOREY (GF|L1) |§MODEL_VIEWS|§VIEW_LOCK/.test(t)) LOG.push(t); }); pg.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/viewer/viewer.html?db=/buildings/__w.db');
  await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false, null, { timeout: 240000 }).catch(() => {}); await pg.waitForTimeout(3000);
  await pg.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'common', 'model_views.js'), 'utf8') });
  const got = await pg.evaluate(brk => {
    const v = APP.db.exec('SELECT MIN(center_x), MAX(center_x), MIN(center_y), MAX(center_y), MIN(center_z), MAX(center_z) FROM element_transforms')[0].values[0];
    const env = { xMin: v[0], xMax: v[1], yMin: v[2], yMax: v[3], zMin: v[4], zMax: v[5] }, storeys = SectionCut.detectStoreys(APP.db);
    window.__mvOwn = () => JSON.stringify(['elements_meta', 'element_transforms'].map(t => APP.db.exec('SELECT * FROM ' + t + ' ORDER BY guid')));
    window.__mvBefore = window.__mvOwn();
    const rows = window.ModelViews.computeRows(env, storeys);
    if (brk === 'flipup') { const p = rows.find(r => r.kind === 'plan'); p.ux = -p.ux; p.uy = -p.uy; p.uz = -p.uz; }
    window.ModelViews.writeRows(APP.db, rows, 'computed');
    return { env, storeys: storeys.map(s => ({ name: s.name, floorZ: s.floorZ, n: s.elementCount })), rows, back: window.ModelViews.readRows(APP.db) };
  }, BREAK);
  LOG.filter(l => /§MODEL_VIEWS/.test(l)).forEach(l => console.log('  ' + l.slice(0, 260)));
  const rows = got.rows, plans = rows.filter(r => r.view_id.indexOf('c:plan:') === 0);
  ck('V1 computed rows == 5 + storeys of 5 elements or more (SQL here: ' + nStoreys + ')', rows.length === 5 + nStoreys && plans.length === nStoreys, 'rows=' + rows.length + ' plans=' + plans.length + ' page storeys=' + got.storeys.length);
  const frameBad = rs => rs.filter(r => { const a = R(r), b = U(r), c = L(r), x = cross(a, b); return !(Math.abs(Math.hypot(...a) - 1) < 1e-9 && Math.abs(Math.hypot(...b) - 1) < 1e-9 && Math.abs(Math.hypot(...c) - 1) < 1e-9 && Math.abs(dot(a, b)) < 1e-9 && Math.abs(dot(b, c)) < 1e-9 && Math.hypot(x[0] + c[0], x[1] + c[1], x[2] + c[2]) < 1e-9); });
  const fb = frameBad(rows); ck('V2 every computed frame orthonormal, right x up == -look', rows.length > 0 && fb.length === 0, 'judged=' + rows.length + ' bad=[' + fb.map(r => r.view_id).join(',') + ']');
  // V3: the page's own preset buttons against the rows
  await pg.evaluate(() => window.open2DPlans()); await pg.waitForSelector('#grid-overlay-panel .grid-view-btn', { timeout: 60000 }).catch(() => {});
  const btns = (await pg.evaluate(() => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).map(b => b.getAttribute('data-view')))).filter(v => v !== 'unlock');
  const cams = {};
  for (const v of btns) {
    await pg.evaluate(v => document.querySelector('#grid-overlay-panel .grid-view-btn[data-view="' + v + '"]').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), v); await pg.waitForTimeout(2500);
    cams[v] = await pg.evaluate(() => { const c = APP.camera, d = c.getWorldDirection(c.position.clone()), i = (x, y, z) => { const p = APP.three2ifc(x, y, z); const o = APP.three2ifc(0, 0, 0); return [p.ix - o.ix, p.iy - o.iy, p.iz - o.iz]; };
      return { ortho: !!c.isOrthographicCamera, look: i(d.x, d.y, d.z), up: i(c.up.x, c.up.y, c.up.z) }; });
  }
  const gfL = LOG.find(l => /§GRID_STOREY GF /.test(l)) || '', l1L = LOG.find(l => /§GRID_STOREY L1 /.test(l)) || '';
  const nm = l => ((/storey="([^"]*)"/.exec(l) || [])[1]), cz = l => +(/cutZ=(-?[\d.]+)/.exec(l) || [])[1];
  const rowFor = v => v === 'floor' ? rows.find(r => r.view_id === 'c:plan:' + nm(gfL)) : v === 'floor1' ? rows.find(r => r.view_id === 'c:plan:' + nm(l1L)) : rows.find(r => r.view_id === 'c:' + v);
  const v3 = [], v3bad = [], v3none = [], TOL = 2e-6;   // the page's orbit control keeps a straight-down camera 1e-6 rad off the vertical (its own guard, measured 1.0e-6 on every top view)
  for (const v of btns) { const r = rowFor(v), c = cams[v]; if (!r) { v3none.push(v); continue; } const a = ang(c.look, L(r)), b = ang(c.up, U(r)); v3.push(v + ':' + a.toExponential(1) + '/' + b.toExponential(1)); if (!(c.ortho && a < TOL && b < TOL)) v3bad.push(v); }
  if (!v3.length) inc('V3', 'no preset button could be matched to a row (buttons=' + btns.join(',') + ')');
  else ck('V3 each preset button\'s camera == its row (look and up < 2e-6 rad, orthographic)', v3bad.length === 0, 'judged=' + v3.length + ' of ' + btns.length + ' buttons [' + v3.join(' ') + '] bad=[' + v3bad + ']' + (v3none.length ? ' not judged (the page named no storey for it)=[' + v3none + ']' : ''));
  // V4
  if (!plans.length) inc('V4', 'no plan row (no storey of 5 elements or more)');
  else {
    const bad = plans.filter(p => { const s = got.storeys.find(x => x.name === p.storey); return !s || Math.abs(p.cut_z - (s.floorZ + 1.2)) > 1e-9 || Math.abs(p.oz - p.cut_z) > 1e-9; });
    ck('V4 every plan row cuts at its storey floor + 1.2 m', bad.length === 0, 'judged=' + plans.length + ' bad=[' + bad.map(p => p.view_id).join(',') + ']');
    const pre = [['GF', gfL], ['L1', l1L]].filter(x => x[1]);
    if (!pre.length) inc('V4 presets', 'the page logged no §GRID_STOREY line (its rule needs doors): the plan presets are not judged; the ' + plans.length + ' plan rows stand on V4 above');
    else ck('V4 the GF / L1 presets cut where the row of that storey cuts', pre.every(x => { const r = rows.find(q => q.view_id === 'c:plan:' + nm(x[1])); return r && Math.abs(r.cut_z - cz(x[1])) < 0.011; }), pre.map(x => x[0] + '="' + nm(x[1]) + '" page=' + cz(x[1]) + ' row=' + ((rows.find(q => q.view_id === 'c:plan:' + nm(x[1])) || {}).cut_z || NaN).toFixed(3)).join(' '));
  }
  // R: the .rvt's own list, when given
  let listing = null, rvtN = 0;
  if (VJ && fs.existsSync(VJ)) {
    listing = JSON.parse(fs.readFileSync(VJ, 'utf8'));
    const r = await pg.evaluate(j => { const before = JSON.stringify(window.ModelViews.readRows(APP.db).filter(x => x.source === 'computed')); const o = window.ModelViews.fromRvtViews(j, { sha: 'witness', readAt: 'witness' }); window.ModelViews.writeRaw(APP.db, o.raw); window.ModelViews.writeRows(APP.db, o.rows, 'rvt');
      const all = window.ModelViews.readRows(APP.db); return { rows: o.rows, rawN: APP.db.exec('SELECT COUNT(*) FROM rvt_x_view')[0].values[0][0], computedSame: JSON.stringify(all.filter(x => x.source === 'computed')) === before, total: all.length }; }, listing);
    LOG.filter(l => /§MODEL_VIEWS (rvt|wrote)/.test(l)).slice(-3).forEach(l => console.log('  ' + l.slice(0, 300)));
    const real = listing.views.filter(v => !v.is_template && v.plane && v.plane.origin && v.plane.up && v.plane.look); rvtN = r.rows.length;
    ck('R1 rvt rows == the listing\'s non-template views with a plane; rvt_x_view == every record', r.rows.length === real.length && r.rawN === listing.views.length && real.length > 0, 'rows=' + r.rows.length + ' expected=' + real.length + ' raw=' + r.rawN + ' records=' + listing.views.length);
    const fbR = frameBad(r.rows), byId = {}; real.forEach(v => { byId['rvt:' + v.id] = v; });
    const withFrame = r.rows.filter(x => byId[x.view_id].viewer && byId[x.view_id].viewer.frame && byId[x.view_id].viewer.frame.look), lookBad = withFrame.filter(x => ang(L(x), byId[x.view_id].viewer.frame.look) > 1e-6);
    ck('R2 rvt frames orthonormal, and each look == the record\'s own viewer.frame.look', fbR.length === 0 && withFrame.length > 0 && lookBad.length === 0, 'frames judged=' + r.rows.length + ' bad=' + fbR.length + ' | look judged=' + withFrame.length + ' bad=' + lookBad.length);
    ck('R3 every rvt row is confidence=partial (its frame is not proven against the model)', r.rows.every(x => x.confidence === 'partial' && x.source === 'rvt'), 'rows=' + r.rows.length);
    ck('R4 writing source=rvt leaves the computed rows as they were', r.computedSame && r.total === rows.length + r.rows.length, 'total=' + r.total + ' computed=' + rows.length + ' rvt=' + r.rows.length);
    const e = got.env, m = 20, sec = r.rows.filter(x => x.kind === 'section'), ins = sec.filter(x => x.ox >= e.xMin - m && x.ox <= e.xMax + m && x.oy >= e.yMin - m && x.oy <= e.yMax + m && x.oz >= e.zMin - m && x.oz <= e.zMax + m).length;
    console.log('§W_MV REPORT (not judged) section origins within the model extent + ' + m + ' m: ' + ins + ' of ' + sec.length + ' | kinds=' + JSON.stringify(r.rows.reduce((a, x) => { a[x.kind] = (a[x.kind] || 0) + 1; return a; }, {})));
  } else inc('R1-R4', 'no VIEWS_JSON given: the .rvt view list was not judged');
  // V5 + V6: export, reopen here
  const b64 = await pg.evaluate(() => { const b = APP.db.export(); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); });
  const db1 = new SQL.Database(Buffer.from(b64, 'base64')), MV = require(path.join(ROOT, 'common', 'model_views.js')), back = MV.readRows(db1);
  const inPage = await pg.evaluate(() => JSON.stringify(window.ModelViews.readRows(APP.db)));
  ck('V5 exported and reopened: the same rows', back.length === rows.length + rvtN && JSON.stringify(back) === inPage && back.length > 0, 'reopened=' + back.length + ' expected=' + (rows.length + rvtN));
  const own = await pg.evaluate(() => ({ same: window.__mvOwn() === window.__mvBefore, chars: window.__mvBefore.length }));
  ck('V6 the model\'s own tables are unchanged by the writes (elements_meta + element_transforms, read in the page before the first write and after the last)', own.same && own.chars > 100, 'chars compared=' + own.chars + ' same=' + own.same);
  if (tableHash(db1) !== tableHash(db0)) console.log('§W_MV REPORT (not judged) the opened page\'s tables differ from the DB file before any write of this change: file=' + tableHash(db0) + ' page=' + tableHash(db1) + ' (the Viewer\'s own load, not the view rows)');
  if (errs.length) ck('no page error', false, errs.join(';'));
  console.log('§W_MV_VERDICT ' + (!judged ? 'INCONCLUSIVE (nothing judged)' : fails ? 'FAIL' : 'PASS') + ' db=' + (VJ ? '<private>' : path.basename(DBF)) + ' judged=' + judged + ' fail=' + fails + (BREAK ? ' break=' + BREAK : ''));
  await br.close(); srv.close(); process.exit(!judged ? 2 : fails ? 1 : 0);
})().catch(e => { console.log('§W_MV_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
