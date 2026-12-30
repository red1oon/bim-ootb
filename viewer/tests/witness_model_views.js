#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-MODEL-VIEWS (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-VIEW-ROW). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: can a ROW of data carry everything a 2D preset button did, for every storey, can the Viewer's 2D panel be driven BY those rows with no view's rule left in code,
//   and can a .rvt's own view list sit beside those rows? (SPEC M2D-VIEW-ROW, then SPEC M2D-LOCK-ROW.) Judged in the REAL Viewer page, against the DB file read here by sql.js and against this file's own statement of each view.
//   V0 the page loads common/model_views.js itself (no injection here)
//   V1 computed rows == 5 + the storeys of 5 elements or more, counted HERE by SQL from the DB file (independent of the page)
//   V2 every row's frame is orthonormal and right x up == -look (1e-9)
//   V3 for EVERY listed row of the table (X of N, N from model_views): its button gives an orthographic camera whose look and up equal (a) the row's and (b) what THIS file states for that view
//      (front looks along +y, rear -y, left +x, right -x, all with z up; the roof and every plan look straight down with +y up: what the seven presets were) (< 2e-6 rad: the page's orbit control holds a top view 1e-6 rad off the vertical);
//      its half width and half height == the model's extent on the row's right and up x 1.5, fitted to the window, computed HERE; a plan with a cut logs §VIEW_CLIP at its cut_z (1 cm), any other row logs none
//   V4 every plan row's cut_z == that storey's floor + 1.2 m as the page's storey list gives it, or, when under 10 % of the storey's elements begin below that (SQL here), 1.2 m over the height 10 % of them begin under (SPEC M2D-ROSETTA F4); the topmost storey, when it is a roof, 1.2 m over its highest slab (part 2 G7); AND, not from the page: where the DB file's own storey_elevation (SQL here) gives a storey ONE value
//      and the page says its datum is that table, the plan cuts at that value + 1.2 m (SPEC M2D-STOREY-FLOOR: the floor is the file's stated level, not the lowest element)
//   V9 every plan cuts THROUGH its storey: at least 10 % of the storey's elements begin (centre - half height, SQL here) below the cut; a plan whose cut the product raised by that same 10 % rule is judged by its doors instead (>= 90 % cut), or said to be not judged. The 10 % is this witness's tolerance, stated with its measurement:
//      on five models a wrong floor leaves 0.0 to 5.3 % below the cut, a right one 20 % or more. (V4 alone was scope-blind: it judged the cut against the same storey list that was wrong, Hospital 2026-12-23.)
//   V10 (SPEC M2D-FLOOR-FROM-ROOMS S3) when no storey has a stated or compiled floor the panel asks the Find panel's room routine (its line §M2D_FLOORS), and every plan of a storey the routine wrote a floor row for
//      cuts at that row + 1.2 m (the marked spatial_structure row read HERE from the page's exported DB). V9 stays the judge of whether that floor is right. INCONCLUSIVE when the panel did not ask or nothing was compiled.
//   V11 (S4) after a RELOAD of the page (same browser storage) the plans cut where they did on the first visit; the log says whether the routine's rows were still there or its stale test had to run it again
//   V5 written into the DB, the DB exported, reopened HERE, read back: the same rows; and the table the PAGE created has the columns, types and key of the module's own DDL (the Viewer restates the CREATE)
//   V6 writing the rows leaves elements_meta and element_transforms unchanged (the overlay never touches the model's own tables)
//   V7 the panel's buttons == the listed rows of the table (set equality; its own line §M2D_PANEL says the same counts), grouped Plans (lowest cut first, the view from above last) and Elevations; with VIEWS_JSON, after the file's rows are written and the panel reopened: still the same buttons, held == the file's rows
//   V8 the saved cards still restore through a row (their code was touched, not moved: M2D-CARDS is a later step): for EVERY card button the page shows (X of N, N from the panel), the camera is orthographic and straight down,
//      locked camera-only to a row, the section contours are drawn at the card's own cut height (the saved_sections row read HERE from the page's DB, 1 cm), and no contour error is logged
//   With VIEWS_JSON=<upstream rvt-views output of the SAME model> (private; never committed):
//   R1 rvt rows == the listing's views that are not templates and have a plane, counted HERE; rvt_x_view rows == every record of the listing
//   R2 each rvt row's look == the listing's own viewer.frame.look (an independent field of the same record)   R3 every rvt row is confidence=partial   R4 writing source=rvt leaves the computed rows as they were
//   Reported, not judged: how many section origins fall inside the model's extent (the frame between the file and the DB is NOT proven by this witness).
// Break (MUST exit 1): MV_BREAK=flipup (the page's own computeRows gives one plan row its up reversed: V2 and V3 must fail) · MV_BREAK=lowfloor (the page's storey list gives its most populated storey a floor 10 m low: V9 must fail).
// INCONCLUSIVE (exit 2): no DB. Run: NODE_PATH=<bim-ootb>/node_modules MV_DB=<db> [VIEWS_JSON=<file>] node viewer/tests/witness_model_views.js
// The building as a live user gets it (its REAL name, its load-time patch, its split files): MV_SERVE=<dir holding <name>.db files and patches/<name>.db.sql> MV_URL=/buildings/<name the page opens> MV_DB=<the file the page's tables come from>.
//   The patch of MV_DB (MV_SERVE/patches/<basename>.sql) is applied to the copy read HERE too. Without MV_SERVE the DB is served as /buildings/__w.db and gets NO patch: that page is not the live page of a patched building.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const initSqlJs = require('sql.js');
const ROOT = path.join(__dirname, '..', '..'), DBF = process.env.MV_DB || path.join(os.homedir(), 'bim-ootb', 'buildings', 'Duplex_extracted.db'), VJ = process.env.VIEWS_JSON || '', BREAK = process.env.MV_BREAK || '';
const SERVE = process.env.MV_SERVE || '', URLDB = process.env.MV_URL || '/buildings/__w.db';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
let fails = 0, judged = 0; const ck = (id, ok, d) => { judged++; if (!ok) fails++; console.log('§W_MV ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + ' | ' + d); };
const inc = (id, d) => console.log('§W_MV INCONCLUSIVE ' + id + ' | ' + d);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ang = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));   // atan2, not acos: acos loses everything under 1e-6 rad near 0
const R = r => [r.rx, r.ry, r.rz], U = r => [r.ux, r.uy, r.uz], L = r => [r.lx, r.ly, r.lz];
(async () => {
  if (!fs.existsSync(DBF) || fs.statSync(DBF).size < 4096) { console.log('§W_MV_VERDICT INCONCLUSIVE no db ' + DBF); process.exit(2); }
  const SQL = await initSqlJs(), bytes0 = fs.readFileSync(DBF), db0 = new SQL.Database(bytes0);
  const patch0 = SERVE ? path.join(SERVE, 'patches', path.basename(DBF) + '.sql') : '';
  if (patch0 && fs.existsSync(patch0)) { db0.exec(fs.readFileSync(patch0, 'utf8')); console.log('§W_MV served as live: url=' + URLDB + ' dir=' + SERVE + ' | the copy read here has its patch applied (' + path.basename(patch0) + ')'); }
  else console.log('§W_MV ' + (SERVE ? 'served from ' + SERVE + ' url=' + URLDB + ' (no patch for ' + path.basename(DBF) + ')' : 'served as /buildings/__w.db with NO load-time patch: not the live page of a building that ships one'));
  const expStoreys = db0.exec('SELECT m.storey, COUNT(*) FROM elements_meta m JOIN element_transforms et ON m.guid = et.guid WHERE m.storey IS NOT NULL GROUP BY m.storey HAVING COUNT(*) >= 5');
  const nStoreys = expStoreys.length ? expStoreys[0].values.length : 0;
  const tableHash = d => ['elements_meta', 'element_transforms'].map(t => crypto.createHash('sha256').update(JSON.stringify(d.exec('SELECT * FROM ' + t + ' ORDER BY guid'))).digest('hex').slice(0, 12)).join('/');
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const live = SERVE && u.indexOf('/buildings/') === 0 ? path.join(SERVE, path.normalize(u.slice('/buildings/'.length))) : '';
    const f = u === '/buildings/__w.db' ? DBF : (live && fs.existsSync(live)) ? live : path.join(ROOT, path.normalize(u));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const br = await chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await (await br.newContext({ serviceWorkers: 'block', viewport: { width: 1400, height: 900 } })).newPage(); const LOG = [], errs = [];
  const T0 = Date.now(), FLOORS_WAIT_S = +(process.env.MV_FLOORS_WAIT_S || 3600);
  pg.on('console', m => { const t = m.text(); if (/§MODEL_VIEWS|§VIEW_LOCK|§VIEW_CLIP apply|§M2D_PANEL|§M2D_FLOORS|§NEEDLE_|§PATCH_APPLY|§STOREY_ROW_EMIT|§CARD_RESTORE|§GRID_VIEW contours|§SC_STOREYS count/.test(t)) LOG.push(t);
    if (/§M2D_FLOORS|§NEEDLE_|§PATCH_(APPLY|NONE)|§STOREY_ROW_EMIT|§DB_SPLIT_DETECT/.test(t)) console.log('  t+' + ((Date.now() - T0) / 1000).toFixed(0) + 's ' + t.slice(0, 280)); });   // the room routine's own lines, as they come, with the time pg.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  const ready = async () => { await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false, null, { timeout: 240000 }).catch(() => {}); await pg.waitForTimeout(3000);
    await pg.waitForFunction(() => !!window.ModelViews && !!window.GridViews, null, { timeout: 60000 }).catch(() => {}); };
  // open the 2D panel and wait until its ask of the room routine has ended (§M2D_FLOORS: "ask=no:..." at once, or "ask=yes ..." when the routine has answered and the plans are relisted)
  const openPanel = async () => { const n0 = LOG.length; await pg.evaluate(() => window.open2DPlans()); await pg.waitForSelector('#grid-overlay-panel .grid-view-btn', { timeout: 60000 }).catch(() => {});
    // the routine answers when the page gets to it: seconds on a small model, many minutes on a large one under software rendering. Reading the plans before the answer judges the wrong list.
    const tA = Date.now(); while (!LOG.slice(n0).some(l => /§M2D_FLOORS ask=/.test(l)) && (Date.now() - tA) / 1000 < FLOORS_WAIT_S) await pg.waitForTimeout(500);
    if (!LOG.slice(n0).some(l => /§M2D_FLOORS ask=/.test(l))) console.log('§W_MV the panel\'s ask of the room routine did not end in ' + FLOORS_WAIT_S + ' s: what follows judges the list as it stood');
    await pg.waitForTimeout(500); return { lines: LOG.slice(n0), floors: LOG.slice(n0).filter(l => /§M2D_FLOORS ask=/.test(l)).pop() || '' }; };
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/viewer/viewer.html?db=' + URLDB);
  await ready();
  const loaded = await pg.evaluate(() => ({ mv: !!window.ModelViews, src: Array.from(document.scripts).map(x => x.src).filter(x => /model_views\.js/.test(x)).length }));
  ck('V0 the page loads common/model_views.js itself', loaded.mv && loaded.src === 1, 'window.ModelViews=' + loaded.mv + ' script tags=' + loaded.src);
  if (!loaded.mv) { console.log('§W_MV_VERDICT FAIL the page has no ModelViews: nothing else can be judged judged=' + judged + ' fail=' + fails); await br.close(); srv.close(); process.exit(1); }
  await pg.evaluate(brk => {
    window.__mvOwn = () => JSON.stringify(['elements_meta', 'element_transforms'].map(t => APP.db.exec('SELECT * FROM ' + t + ' ORDER BY guid')));
    window.__mvBefore = window.__mvOwn();   // before the page's first write of a view row
    if (brk === 'lowfloor') { const realS = window.SectionCut.detectStoreys; window.SectionCut.detectStoreys = function (db) { const st = realS(db), big = st.slice().sort((a, b) => b.elementCount - a.elementCount)[0]; if (big) big.floorZ -= 10; return st.sort((a, b) => a.floorZ - b.floorZ); }; }
    if (brk === 'flipup') { const real = window.ModelViews.computeRows; window.ModelViews.computeRows = function (env, st) { const rows = real(env, st), p = rows.find(r => r.kind === 'plan'); p.ux = -p.ux; p.uy = -p.uy; p.uz = -p.uz; return rows; }; }
  }, BREAK);
  // the page itself computes and writes the rows when the 2D panel opens
  const first = await openPanel();
  first.lines.filter(l => /§SC_STOREYS/.test(l)).forEach(l => console.log('  ' + l.slice(0, 300)));
  const got = await pg.evaluate(() => {
    const v = APP.db.exec('SELECT MIN(center_x), MAX(center_x), MIN(center_y), MAX(center_y), MIN(center_z), MAX(center_z) FROM element_transforms')[0].values[0];
    return { env: { xMin: v[0], xMax: v[1], yMin: v[2], yMax: v[3], zMin: v[4], zMax: v[5] }, storeys: SectionCut.detectStoreys(APP.db).map(s => ({ name: s.name, floorZ: s.floorZ, n: s.elementCount })),
      storeysFull: SectionCut.detectStoreys(APP.db).map(s => ({ name: s.name, floorZ: s.floorZ, src: s.floorSource })), all: window.ModelViews.readRows(APP.db), aspect: window.innerWidth / window.innerHeight, margin: window.GridViews.MARGIN };
  });
  LOG.filter(l => /§MODEL_VIEWS|§M2D_PANEL/.test(l)).forEach(l => console.log('  ' + l.slice(0, 260)));
  const rows = got.all.filter(r => r.source === 'computed'), plans = rows.filter(r => r.view_id.indexOf('c:plan:') === 0);
  ck('V1 computed rows == 5 + storeys of 5 elements or more (SQL here: ' + nStoreys + ')', rows.length === 5 + nStoreys && plans.length === nStoreys, 'rows=' + rows.length + ' plans=' + plans.length + ' page storeys=' + got.storeys.length);
  const frameBad = rs => rs.filter(r => { const a = R(r), b = U(r), c = L(r), x = cross(a, b); return !(Math.abs(Math.hypot(...a) - 1) < 1e-9 && Math.abs(Math.hypot(...b) - 1) < 1e-9 && Math.abs(Math.hypot(...c) - 1) < 1e-9 && Math.abs(dot(a, b)) < 1e-9 && Math.abs(dot(b, c)) < 1e-9 && Math.hypot(x[0] + c[0], x[1] + c[1], x[2] + c[2]) < 1e-9); });
  const fb = frameBad(rows); ck('V2 every computed frame orthonormal, right x up == -look', rows.length > 0 && fb.length === 0, 'judged=' + rows.length + ' bad=[' + fb.map(r => r.view_id).join(',') + ']');
  // V7: the buttons are the listed rows
  const listable = r => r.source !== 'rvt' && (r.kind === 'plan' || r.kind === 'elevation'), listed = got.all.filter(listable);
  const buttons = async () => (await pg.evaluate(() => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).map(b => b.getAttribute('data-view')))).filter(v => v !== 'unlock');
  const sameSet = (a, b) => a.length === b.length && a.slice().sort().join('\n') === b.slice().sort().join('\n');
  const btns = await buttons(), panelLine = LOG.filter(l => /§M2D_PANEL rows=/.test(l)).pop() || '', pl = k => +(new RegExp(k + '=(\\d+)').exec(panelLine) || [])[1];
  ck('V7 the panel\'s buttons == the listed rows of model_views', listed.length > 0 && sameSet(btns, listed.map(r => r.view_id)) && pl('rows') === got.all.length && pl('listed') === listed.length, 'buttons=' + btns.length + ' listed rows=' + listed.length + ' table rows=' + got.all.length + ' | the page\'s line: rows=' + pl('rows') + ' listed=' + pl('listed') + ' held=' + pl('held'));
  const groups = await pg.evaluate(() => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-group')).map(h => ({ title: h.textContent, ids: Array.from(h.nextElementSibling.querySelectorAll('.grid-view-btn')).map(b => b.getAttribute('data-view')) })));
  const wantPlans = listed.filter(r => r.kind === 'plan').sort((a, b) => (a.cut_z == null ? Infinity : a.cut_z) - (b.cut_z == null ? Infinity : b.cut_z)).map(r => r.view_id), wantElev = listed.filter(r => r.kind === 'elevation').map(r => r.view_id);
  const gP = groups.find(g => g.title === 'Plans') || { ids: [] }, gE = groups.find(g => g.title === 'Elevations') || { ids: [] };
  ck('V7 the panel groups them: Plans lowest cut first with the view from above last, then Elevations', JSON.stringify(gP.ids) === JSON.stringify(wantPlans) && sameSet(gE.ids, wantElev) && groups.length === (wantPlans.length ? 1 : 0) + (wantElev.length ? 1 : 0), 'groups=[' + groups.map(g => g.title + ':' + g.ids.length).join(', ') + '] plans in order=' + (JSON.stringify(gP.ids) === JSON.stringify(wantPlans)) + ' last plan button=' + gP.ids[gP.ids.length - 1]);
  // V3: every listed row, by its own button
  const STATED = id => id.indexOf('c:plan:') === 0 || id === 'c:roof' ? { look: [0, 0, -1], up: [0, 1, 0] } : ({ 'c:front': { look: [0, 1, 0], up: [0, 0, 1] }, 'c:rear': { look: [0, -1, 0], up: [0, 0, 1] }, 'c:left': { look: [1, 0, 0], up: [0, 0, 1] }, 'c:right': { look: [-1, 0, 0], up: [0, 0, 1] } })[id] || null;
  const e = got.env, D = [e.xMax - e.xMin, e.yMax - e.yMin, e.zMax - e.zMin], proj = a => Math.abs(a[0]) * D[0] + Math.abs(a[1]) * D[1] + Math.abs(a[2]) * D[2];
  const v3 = [], v3bad = [], TOL = 2e-6;   // the page's orbit control keeps a straight-down camera 1e-6 rad off the vertical (its own guard, measured 1.0e-6 on every top view)
  for (const r of listed) {
    const n0 = LOG.length;
    await pg.evaluate(id => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).find(b => b.getAttribute('data-view') === id).dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), r.view_id);
    for (let i = 0; i < 40 && !LOG.slice(n0).some(l => l.indexOf('§VIEW_LOCK row=' + r.view_id + ' ') >= 0); i++) await pg.waitForTimeout(250);
    await pg.waitForTimeout(300);
    const c = await pg.evaluate(() => { const c = APP.camera, d = c.getWorldDirection(c.position.clone()), i = (x, y, z) => { const p = APP.three2ifc(x, y, z); const o = APP.three2ifc(0, 0, 0); return [p.ix - o.ix, p.iy - o.iy, p.iz - o.iz]; };
      return { ortho: !!c.isOrthographicCamera, look: i(d.x, d.y, d.z), up: i(c.up.x, c.up.y, c.up.z), halfW: c.right, halfH: c.top, active: GridViews.activeView() }; });
    const mine = LOG.slice(n0), clipL = mine.filter(l => /§VIEW_CLIP apply/.test(l)), clipZ = clipL.length ? +(/cutZ=(-?[\d.]+)/.exec(clipL[0]) || [])[1] : null, st = STATED(r.view_id);
    let hw = proj(R(r)) / 2 * got.margin, hh = proj(U(r)) / 2 * got.margin; if (got.aspect > hw / hh) hw = hh * got.aspect; else hh = hw / got.aspect;
    const aRow = ang(c.look, L(r)), bRow = ang(c.up, U(r)), aSt = st ? ang(c.look, st.look) : NaN, bSt = st ? ang(c.up, st.up) : NaN;
    const size = Math.abs(c.halfW - hw) <= 1e-6 * hw && Math.abs(c.halfH - hh) <= 1e-6 * hh, clip = r.kind === 'plan' && r.cut_z != null ? (clipL.length === 1 && Math.abs(clipZ - r.cut_z) < 0.011) : clipL.length === 0;
    const ok = c.ortho && c.active === r.view_id && aRow < TOL && bRow < TOL && (!st || (aSt < TOL && bSt < TOL)) && size && clip;
    v3.push(r.view_id + ':' + aRow.toExponential(1) + '/' + bRow.toExponential(1) + (st ? '' : '(no statement here)')); if (!ok) v3bad.push(r.view_id + '{ortho=' + c.ortho + ' active=' + c.active + ' row=' + aRow.toExponential(1) + '/' + bRow.toExponential(1) + ' stated=' + aSt.toExponential(1) + '/' + bSt.toExponential(1) + ' half=' + c.halfW.toFixed(4) + 'x' + c.halfH.toFixed(4) + ' want ' + hw.toFixed(4) + 'x' + hh.toFixed(4) + ' clip=' + clipL.length + '@' + clipZ + ' want ' + (r.cut_z == null ? 'none' : r.cut_z.toFixed(3)) + '}');
  }
  if (!listed.length) inc('V3', 'the table lists no row');
  else ck('V3 each listed row\'s button gives that row\'s camera, size and cut (look and up < 2e-6 rad, orthographic)', v3bad.length === 0, (listed.length - v3bad.length) + ' of ' + listed.length + ' rows (N from model_views) [' + v3.join(' ') + '] bad=[' + v3bad.join(' ') + ']');
  // V8: the cards (auto-created GF / L1 on the first entry; a card saved before the rows names 'floor' / 'floor1')
  const cards = await pg.evaluate(() => { const off = APP.modelOffset ? APP.modelOffset.z : 0, r = APP.db.exec('SELECT id, name, cut_value FROM saved_sections ORDER BY id'), rowsC = r.length ? r[0].values : [];
    return Array.from(document.querySelectorAll('#grid-overlay-panel .saved-section-btn')).map(b => { const id = +b.getAttribute('data-id'), row = rowsC.find(x => x[0] === id); return { id, name: row ? row[1] : null, cutZ: row ? row[2] + off : null }; }); });
  if (!cards.length) inc('V8', 'the panel shows no card: the cards\' restore was not judged');
  else {
    const c8 = [], c8bad = [];
    for (const cd of cards) {
      const n0 = LOG.length;
      await pg.evaluate(id => Array.from(document.querySelectorAll('#grid-overlay-panel .saved-section-btn')).find(b => +b.getAttribute('data-id') === id).dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), cd.id);
      for (let i = 0; i < 120 && !(LOG.slice(n0).some(l => /§CARD_RESTORE done/.test(l)) && LOG.slice(n0).some(l => /§GRID_VIEW contours=section|§CARD_RESTORE contour error/.test(l))); i++) await pg.waitForTimeout(250);
      const mine = LOG.slice(n0), cam = await pg.evaluate(() => { const c = APP.camera, d = c.getWorldDirection(c.position.clone()), p = APP.three2ifc(d.x, d.y, d.z), o = APP.three2ifc(0, 0, 0); return { ortho: !!c.isOrthographicCamera, look: [p.ix - o.ix, p.iy - o.iy, p.iz - o.iz] }; });
      const lock = mine.find(l => /§VIEW_LOCK row=\S+ .*\(cameraOnly\)/.test(l)) || '', gv = mine.find(l => /§GRID_VIEW contours=section/.test(l)) || '', gz = +(/cutZ=(-?[\d.]+)/.exec(gv) || [])[1], down = ang(cam.look, [0, 0, -1]);
      const ok = cam.ortho && down < TOL && !!lock && mine.some(l => /§CARD_RESTORE done/.test(l)) && !mine.some(l => /contour error/.test(l)) && !mine.some(l => /§VIEW_CLIP apply/.test(l)) && cd.cutZ != null && Math.abs(gz - cd.cutZ) < 0.011;
      c8.push('"' + cd.name + '"@' + (cd.cutZ == null ? '?' : cd.cutZ.toFixed(2))); if (!ok) c8bad.push('"' + cd.name + '"{ortho=' + cam.ortho + ' down=' + down.toExponential(1) + ' lock=' + (lock ? (/row=(\S+)/.exec(lock) || [])[1] : 'none') + ' contours cutZ=' + gz + ' want ' + cd.cutZ + ' error=' + mine.some(l => /contour error/.test(l)) + '}');
    }
    ck('V8 every card still restores through a row (camera down, section contours at the card\'s cut)', c8bad.length === 0, (cards.length - c8bad.length) + ' of ' + cards.length + ' cards (N from the panel) [' + c8.join(' ') + '] bad=[' + c8bad.join(' ') + ']');
  }
  // V4 + V9
  const br4 = db0.exec('SELECT m.storey, t.center_z - t.bbox_z / 2.0 FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.storey IS NOT NULL'), bases4 = {}; (br4.length ? br4[0].values : []).forEach(r => { (bases4[r[0]] = bases4[r[0]] || []).push(r[1]); }); Object.values(bases4).forEach(b => b.sort((x, y) => x - y));
  // the topmost storey that holds a slab is a roof when it holds more slabs than walls and columns together and no door: seen from 1.2 m over its highest slab (part 2 G7; counted here by SQL, the floors are the page's)
  const cls4 = db0.exec("SELECT m.storey, SUM(m.ifc_class LIKE 'IfcSlab%'), MAX(CASE WHEN m.ifc_class LIKE 'IfcSlab%' THEN t.center_z + t.bbox_z / 2.0 END), SUM(m.ifc_class LIKE 'IfcWall%' OR m.ifc_class LIKE 'IfcColumn%'), SUM(m.ifc_class LIKE 'IfcDoor%') FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.storey IS NOT NULL GROUP BY m.storey HAVING COUNT(*) >= 5");
  const flo4 = x => (got.storeys.find(q => q.name === x) || { floorZ: -Infinity }).floorZ, top4 = (cls4.length ? cls4[0].values : []).filter(r => r[1] > 0).sort((a, b) => flo4(b[0]) - flo4(a[0]))[0], roof4 = top4 && !top4[4] && top4[1] > top4[3] ? top4 : null;
  const cutOf = (storey, floor) => { const b = bases4[storey], b10 = b && b[Math.ceil(b.length * 0.1) - 1]; const c = b10 != null && b10 >= floor + 1.2 ? b10 + 1.2 : floor + 1.2; return roof4 && storey === roof4[0] ? Math.max(c, roof4[2] + 1.2) : c; };
  if (!plans.length) { inc('V4', 'no plan row (no storey of 5 elements or more)'); inc('V9', 'no plan row'); }
  else {
    const bad = plans.filter(p => { const s = got.storeys.find(x => x.name === p.storey); return !s || Math.abs(p.cut_z - cutOf(p.storey, s.floorZ)) > 1e-9 || Math.abs(p.oz - p.cut_z) > 1e-9; });
    ck('V4 every plan row cuts at its storey floor + 1.2 m (the page\'s storey list)', bad.length === 0, 'judged=' + plans.length + ' bad=[' + bad.map(p => p.view_id).join(',') + ']');
    const scLine = LOG.filter(l => /§SC_STOREYS count/.test(l)).pop() || '', datum = (/datum=(.*)$/.exec(scLine) || [])[1] || '?', srcN = got.storeysFull.reduce((a, x) => { a[x.src] = (a[x.src] || 0) + 1; return a; }, {});
    console.log('  the page: ' + scLine.slice(0, 200) + ' | floors by source=' + JSON.stringify(srcN));
    let statedRows = []; try { const r = db0.exec('SELECT name, COALESCE(placement_z_m, elevation_attr_m) FROM storey_elevation'); statedRows = r.length ? r[0].values : []; } catch (e) { statedRows = []; }
    const statedBy = {}; statedRows.forEach(r => { if (r[1] == null) return; (statedBy[r[0]] = statedBy[r[0]] || new Set()).add(Math.round(r[1] * 1e6) / 1e6); });
    const oneValue = plans.filter(p => statedBy[p.storey] && statedBy[p.storey].size === 1);
    if (!statedRows.length) inc('V4 stated', 'the DB file has no storey_elevation: no stated floor to judge against (the page says datum=' + datum + ')');
    else if (datum !== 'storey_elevation') inc('V4 stated', 'the DB file states ' + statedRows.length + ' storey rows but the page\'s datum is "' + datum + '" (the owner\'s frame test did not choose that table): not judged');
    else if (!oneValue.length) inc('V4 stated', 'no plan\'s storey has exactly one stated value in the file');
    else { const sb = oneValue.filter(p => Math.abs(p.cut_z - cutOf(p.storey, [...statedBy[p.storey]][0])) > 1e-6); ck('V4 a plan whose storey the file states cuts at the stated level + 1.2 m (the file\'s storey_elevation, read here)', sb.length === 0, 'judged=' + oneValue.length + ' of ' + plans.length + ' plans bad=[' + sb.map(p => p.view_id + ' cut=' + p.cut_z.toFixed(3) + ' stated=' + [...statedBy[p.storey]][0]).join(', ') + ']'); }
    // V9: at the cut, the plan is inside its own storey
    const br9 = db0.exec('SELECT m.storey, t.center_z - t.bbox_z / 2.0 FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.storey IS NOT NULL'), bases = {}; (br9.length ? br9[0].values : []).forEach(r => { (bases[r[0]] = bases[r[0]] || []).push(r[1]); });
    // A plan whose cut the product RAISED (M2D-ROSETTA F4: under 10 % of the storey began below floor + 1.2 m, so the cut went 1.2 m over where 10 % of it begins) meets the 10 % share BY THAT RULE:
    // the share is no evidence for it. Such a plan is judged by its storey's doors instead (base < cut < top, SQL here, 90 % as W-FLOOR-FROM-ROOMS F4); with no door it is counted as not judged.
    const dr9 = db0.exec("SELECT m.storey, t.center_z - t.bbox_z / 2.0, t.center_z + t.bbox_z / 2.0 FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.storey IS NOT NULL AND m.ifc_class LIKE 'IfcDoor%'"), doors9 = {}; (dr9.length ? dr9[0].values : []).forEach(r => { (doors9[r[0]] = doors9[r[0]] || []).push([r[1], r[2]]); });
    const v9 = plans.map(p => { const b = bases[p.storey] || [], below = b.filter(z => z < p.cut_z).length, s = got.storeys.find(x => x.name === p.storey), raised = !!s && Math.abs(p.cut_z - (s.floorZ + 1.2)) > 1e-9, d = doors9[p.storey] || [];
      return { id: p.view_id, n: b.length, share: b.length ? below / b.length : 0, raised, doors: d.length, doorsCut: d.filter(x => x[0] < p.cut_z && p.cut_z < x[1]).length }; });
    const plain = v9.filter(x => !x.raised), rz = v9.filter(x => x.raised), rzJ = rz.filter(x => x.doors > 0), v9bad = plain.filter(x => !(x.n > 0 && x.share >= 0.10)).concat(rzJ.filter(x => x.doorsCut / x.doors < 0.9));
    if (rz.length) console.log('  V9: ' + rz.length + ' plan(s) have a RAISED cut; judged by their doors: ' + rzJ.length + ' [' + rzJ.map(x => x.id + ' ' + x.doorsCut + '/' + x.doors).join(', ') + '] NOT judged (no door in the storey): ' + (rz.length - rzJ.length) + ' [' + rz.filter(x => !x.doors).map(x => x.id).join(', ') + ']');
    if (!plain.length && !rzJ.length) inc('V9', 'every plan has a raised cut and no storey has a door: nothing independent to judge');
    else ck('V9 every plan cuts through its storey (>= 10 % of its elements begin below the cut; a plan with a raised cut: >= 90 % of its doors are cut)', v9bad.length === 0, (plain.length + rzJ.length - v9bad.length) + ' of ' + (plain.length + rzJ.length) + ' plans judged (' + (rz.length - rzJ.length) + ' raised, not judged)' + (plain.length ? '; lowest share=' + (Math.min(...plain.map(x => x.share)) * 100).toFixed(1) + '%' : '') + ' bad=[' + v9bad.map(x => x.id + (x.raised ? ' doors ' + x.doorsCut + '/' + x.doors : ' ' + (x.share * 100).toFixed(1) + '% of ' + x.n)).join(', ') + ']');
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
    // V7, the held part: reopen the panel with the file's rows in the table
    const n1 = LOG.length; await pg.evaluate(() => { window.toggleGridOverlay(); window.toggleGridOverlay(); }); await pg.waitForSelector('#grid-overlay-panel .grid-view-btn', { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(1500);
    const btns2 = await buttons(), line2 = LOG.slice(n1).filter(l => /§M2D_PANEL rows=/.test(l)).pop() || '', held2 = +(/held=(\d+)/.exec(line2) || [])[1];
    ck('V7 with the file\'s rows in the table the buttons are unchanged and the file\'s rows are held', sameSet(btns2, listed.map(x => x.view_id)) && held2 === r.rows.length, 'buttons=' + btns2.length + ' listed=' + listed.length + ' held=' + held2 + ' file rows=' + r.rows.length);
  } else { inc('R1-R4', 'no VIEWS_JSON given: the .rvt view list was not judged'); inc('V7 held', 'no VIEWS_JSON given: no row read from a file is in the table, so "held rows have no button" was not judged'); }
  // V5 + V6: export, reopen here
  const b64 = await pg.evaluate(() => { const b = APP.db.export(); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); });
  const db1 = new SQL.Database(Buffer.from(b64, 'base64')), MV = require(path.join(ROOT, 'common', 'model_views.js')), back = MV.readRows(db1);
  const inPage = await pg.evaluate(() => JSON.stringify(window.ModelViews.readRows(APP.db)));
  const shape = d => JSON.stringify(d.exec('PRAGMA table_info(model_views)')[0].values.map(r => [r[1], String(r[2]).toUpperCase(), r[5]])), dbM = new SQL.Database(); MV.ensureTables(dbM);   // the page's own CREATE (viewer/grid_overlay.js) against the module's
  ck('V5 exported and reopened: the same rows, in a table of the module\'s own shape', back.length === rows.length + rvtN && JSON.stringify(back) === inPage && back.length > 0 && shape(db1) === shape(dbM), 'reopened=' + back.length + ' expected=' + (rows.length + rvtN) + ' columns=' + JSON.parse(shape(db1)).length + ' shape == the module\'s DDL: ' + (shape(db1) === shape(dbM)));
  const own = await pg.evaluate(() => ({ same: window.__mvOwn() === window.__mvBefore, chars: window.__mvBefore.length }));
  ck('V6 the model\'s own tables are unchanged by the writes (elements_meta + element_transforms, read in the page before the first write and after the last)', own.same && own.chars > 100, 'chars compared=' + own.chars + ' same=' + own.same);
  // V10: the plans of the storeys the room routine wrote a floor for
  const asked = /§M2D_FLOORS ask=yes/.test(first.floors), compiledN = +(/ compiled=(\d+) of/.exec(first.floors) || [])[1] || 0;
  let markedRows = []; try { const r = db1.exec("SELECT name, center_z FROM spatial_structure WHERE type='IfcBuildingStorey' AND predefined_type='WALL_BASE_MEAN' AND center_z IS NOT NULL"); markedRows = r.length ? r[0].values : []; } catch (e) { markedRows = []; }
  if (!asked) inc('V10', 'the panel did not ask the room routine: ' + (first.floors.replace(/^.*§M2D_FLOORS /, '') || 'no §M2D_FLOORS line'));
  else if (!compiledN || !markedRows.length) inc('V10', 'the panel asked and the routine wrote no storey row that says it is a floor (' + first.floors.replace(/^.*§M2D_FLOORS /, '') + '): the plans stay on the lowest element, V9 judges them');
  else { const at = {}; markedRows.forEach(r => { at[r[0]] = r[1]; }); const mine = plans.filter(p => p.storey in at), bad10 = mine.filter(p => Math.abs(p.cut_z - cutOf(p.storey, at[p.storey])) > 1e-9), srcBad = got.storeysFull.filter(x => (x.name in at) !== (x.src === 'compiled'));
    ck('V10 every plan of a storey the room routine gave a floor cuts at that marked row + 1.2 m (rows read here from the page\'s exported DB)', mine.length > 0 && bad10.length === 0 && srcBad.length === 0 && compiledN === markedRows.length,
      (mine.length - bad10.length) + ' of ' + mine.length + ' plans (marked rows=' + markedRows.length + ', the page said compiled=' + compiledN + ') bad=[' + bad10.map(p => p.view_id + ' cut=' + p.cut_z.toFixed(3) + ' row=' + at[p.storey].toFixed(3)).join(', ') + '] source mismatch=[' + srcBad.map(x => x.name + ':' + x.src).join(',') + ']'); }
  // V11: the same page reloaded (the saved copy, and the load-time patch over it when the building ships one)
  if (!asked || !compiledN || BREAK) inc('V11', BREAK ? 'not run under a break' : 'nothing was compiled on the first visit: a reload has nothing to keep');
  else { const nR = LOG.length; await pg.reload(); await ready(); const second = await openPanel(), rl = LOG.slice(nR);
    const plans2 = (await pg.evaluate(() => window.ModelViews.readRows(APP.db))).filter(r => r.view_id.indexOf('c:plan:') === 0), firstSc = rl.find(l => /§SC_STOREYS count/.test(l)) || '', stale = rl.find(l => /§NEEDLE_COUNT_STALE/.test(l)) || '', inj = rl.find(l => /§NEEDLE_INJECT/.test(l)) || '';
    const diff = plans.filter(p => { const o = plans2.find(x => x.view_id === p.view_id); return !o || Math.abs(o.cut_z - p.cut_z) > 1e-9; });
    console.log('  reload: first storey list: ' + firstSc.replace(/^.*§SC_STOREYS /, '').slice(0, 160) + ' | ' + (second.floors.replace(/^.*§M2D_FLOORS /, '') || 'no §M2D_FLOORS line').slice(0, 200));
    console.log('  reload: ' + (stale ? stale.replace(/^.*§NEEDLE_COUNT_STALE /, 'stale test FIRED ').slice(0, 220) + ' | ' + inj.replace(/^.*§NEEDLE_INJECT /, '').slice(0, 120) : 'stale test did not fire (NO-OP: ' + (/ compiled=0 /.test(firstSc) ? 'and the rows were gone' : 'the routine\'s rows were still in the saved copy, nothing replaced them') + ')'));
    ck('V11 after a reload every plan cuts where it did on the first visit', plans2.length === plans.length && diff.length === 0, 'plans=' + plans2.length + ' of ' + plans.length + ' changed=[' + diff.map(p => p.view_id).join(',') + '] stale test fired=' + (stale ? 'Y' : 'N')); }
  if (tableHash(db1) !== tableHash(db0)) console.log('§W_MV REPORT (not judged) the opened page\'s tables differ from the DB file before any write of this change: file=' + tableHash(db0) + ' page=' + tableHash(db1) + ' (the Viewer\'s own load, not the view rows)');
  if (errs.length) ck('no page error', false, errs.join(';'));
  console.log('§W_MV_VERDICT ' + (!judged ? 'INCONCLUSIVE (nothing judged)' : fails ? 'FAIL' : 'PASS') + ' db=' + (VJ ? '<private>' : path.basename(DBF)) + ' judged=' + judged + ' fail=' + fails + (BREAK ? ' break=' + BREAK : ''));
  await br.close(); srv.close(); process.exit(!judged ? 2 : fails ? 1 : 0);
})().catch(e => { console.log('§W_MV_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
