#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L41-PAGE (prompts/DXF2BIM_MODELLER_LANE.md §L41; BIMCompiler prompts/PDF2BIM_VECTOR_PROBE.md §46 W-S46d). Read the § lines after EVERY run; exit code alone is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the owner asked for the scanned German set to reach the Viewer through the Modeller. On the REAL page (CPU GL, real clicks for open/Convert):
//   P1 the 7 sheets open and the gate qualifies (blocking 0, accepted > 0)     P2 Convert builds, no hard fail or refusal
//   P3 Export ▸ Viewer database is on the menu and its DB holds the Convert's inserts + one IfcOpeningElement per cut     P4 the Viewer opens that DB as the building ("DONE ... N elements")
//   P5 the DB carries the house ground slab (an IfcSlab whose bbox is z -0.275..0)     P11 (§L48) every wall body is a line, none a block     E 0 page errors
// Inputs: SCAN_SET_DIR (scan2dxf.py std/; the public, sanitised copy of the DE-1 sheets is samples/german_house_scan/, its source scan stays private); SCAN_LIB_DIR = a local library export served in place of the bucket (else the PUBLISHED library is used, and
// the log says which answered). SCAN_DB_OUT = where to keep the exported DB. Absent sheets -> §SKIP, INCONCLUSIVE.
// SCAN_CATALOGUE=1 (BIMCompiler §73 / §74): a one-storey catalogue plan, 6 sheets. An @ACCEPT is a person's (passed to the emitter as a file), never the emitter's own; any row still
// blocking is printed and must be an acceptable code (§L37). Accept all is NOT pressed: it confirms the editor's PROPOSALS, and one (read A-DOOR as bare swing bodies) once turned a blocked set into a
// 'qualifies' with no walls; a proposal offered here is a failure. A blocked set stops the run (nothing after it is judged). P5c: walls, doors, windows, a slab and a roof.
// usage: NODE_PATH=~/bim-compiler/node_modules SCAN_SET_DIR=<dir> [SCAN_LIB_DIR=<lib/>] [SCAN_DB_OUT=<file.db>] node modeller/tests/witness_dxf_scan_set_page.js
'use strict';
require('../tools/tool_click');   // a real click on a tool opens its group first (SPEC_REVIT_LENS §4d)
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')), Database = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'better-sqlite3'));
const CAT = !!process.env.SCAN_CATALOGUE, NSHEETS = CAT ? (Number(process.env.SCAN_NSHEETS) || 2) : 7;   // BIMCompiler PDF2BIM §82.1: a catalogue set is plan + roof only (DXF2BIM §L55); SCAN_NSHEETS=6 for an older set
const ROOT = path.join(__dirname, '..', '..'), DIR = process.env.SCAN_SET_DIR || '', LIBD = process.env.SCAN_LIB_DIR || '';
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
(async () => {
  const names = DIR && fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => /\.dxf$/i.test(f)).sort() : [];
  if (names.length !== NSHEETS) { console.log('§SKIP W-L41-PAGE the ' + NSHEETS + ' scan sheets are absent (INCONCLUSIVE: nothing judged): ' + DIR); process.exit(0); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scanpage-'));
  const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(p.startsWith('/__lib/') ? path.join(LIBD, p.slice(7)) : path.join(ROOT, p), (e, b) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], userDataDir: tmp + '/udd', protocolTimeout: 600000 });
  const pg = await br.newPage(); await pg.setViewport({ width: 1440, height: 810 }); const errs = [], logs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 200))); pg.on('console', m => logs.push(m.text()));
  if (LIBD) { await pg.setBypassServiceWorker(true); await pg.evaluateOnNewDocument(() => { const f0 = window.fetch, LP = '/dxf2bim/library/'; window.fetch = function (u, o) { const t = typeof u === 'string' ? u : (u && u.url) || '', k = t.indexOf(LP); return k >= 0 ? f0.call(this, '/__lib/' + t.slice(k + LP.length), o) : f0.call(this, u, o); }; }); console.log('§LOCAL-LIB the library is served from ' + LIBD + ': this run proves nothing about the published one'); }   // not request interception: it stalled the kernel worker (§L39)
  await pg.goto(base + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && window.DxfImportUI && window.Bonsai && window.Bonsai.exportViewerDb && window.__restoreDone===true', { timeout: 180000 });
  await pg.click('#b-open'); await pg.waitForSelector('#m-open-panel .mo-row[data-key="__dxf"]', { visible: true });
  const [ch] = await Promise.all([pg.waitForFileChooser(), pg.click('#m-open-panel .mo-row[data-key="__dxf"]')]); await ch.accept(names.map(n => path.join(DIR, n)));
  await pg.waitForFunction('window.DxfImportUI.state.gate && window.DxfImportUI.state.gate.verdict && window.DxfMetaEditor && !window.DxfMetaEditor.state.busy', { timeout: 300000 }); await sleep(2500);
  const g = await pg.evaluate(() => { const v = window.DxfImportUI.state.gate.verdict; return { ok: window.DxfImportUI.state.gate.ok, verdict: v.verdict, blocking: v.blocking.length, accepted: (v.accepted || []).length, adv: v.advisory.map(a => a.code), status: (document.getElementById('stat') || {}).textContent }; });
  console.log('§GATE ' + JSON.stringify(g).slice(0, 400)); console.log((logs.find(l => /§DXF-LIB/.test(l)) || '§DXF-LIB (none logged)').slice(0, 160));
  if (CAT) {
    const rows = await pg.evaluate(() => window.DxfImportUI.state.gate.verdict.blocking.map(b => ({ code: b.code, msg: b.message, h: (b.handles || []).join('+'), pos: b.pos, detail: b.detail })));
    const acceptable = JSON.parse(/var ACCEPTABLE = (\[[^\]]*\])/.exec(fs.readFileSync(path.join(ROOT, 'modeller', 'dxf2bim', 'dxf2qualify.js'), 'utf8'))[1].replace(/'/g, '"'));
    const defects = rows.filter(r => !acceptable.includes(r.code)), n = {}; rows.forEach(r => { n[r.code] = (n[r.code] || 0) + 1; });
    console.log('§GATE-ROWS before acceptance ' + JSON.stringify(n)); rows.filter(r => /^GAP:/.test(r.code) && acceptable.includes(r.code)).forEach(r => console.log('§GATE-ROW ' + r.msg.slice(0, 200) + ' ' + JSON.stringify(r.detail || {}).slice(0, 200))); defects.slice(0, 40).forEach(r => console.log('§GATE-DEFECT ' + r.msg.slice(0, 220) + ' | h=' + r.h + ' pos=' + JSON.stringify(r.pos) + ' ' + JSON.stringify(r.detail || {}).slice(0, 260)));
    const hd = await pg.evaluate(() => window.DxfImportUI.state.gate.verdict.advisory.filter(a => a.code === 'GAP:heights_defaulted').map(a => (a.detail || {}).setting + '=' + (a.detail || {}).value + ' (' + (a.detail || {}).source + ')'));
    console.log('§GATE-YELLOW heights ' + JSON.stringify(hd));
    if (NSHEETS === 2) ok('P12 (§82.1 / §L55) a plan-only catalogue set: every height it does not print is a yellow GAP:heights_defaulted row (wall.height among them)', hd.length >= 1 && hd.some(x => /^wall\.height=/.test(x)), hd.join(' | '));
    ok('P1c the gate qualifies, or every blocking row is one a person may accept (§L37)', !defects.length, 'blocking=' + rows.length + ' not acceptable=' + defects.length + ' accepted by the sheets\' @ACCEPT=' + g.accepted);
  } else ok('P1 the scan sheets open and the gate qualifies', g.ok === true && g.verdict === 'qualifies' && g.blocking === 0 && g.accepted > 0, 'blocking=' + g.blocking + ' accepted=' + g.accepted + ' advisory has superseded=' + g.adv.includes('GAP:slab_derivation_superseded'));
  // §L41 FINDING fix (BIMCompiler PDF2BIM §53.1) THE ISSUE: the owner pressed Accept all and the set went blocked (a width tag re-bound bound windows to the wrong height;
  // the mark rewrite moved the garage walls that @WALLTOP=handle: names). Accept all (when offered) must leave the set qualified, Convert enabled.
  const acc = await pg.evaluate(() => !!document.querySelector('[data-act="acceptall"]'));
  if (CAT) {
    ok('P10c the page offers no proposal that would re-read the sheets', !acc, 'accept-all offered=' + acc);
    if (!g.ok) { console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'INCONCLUSIVE') + ' (the gate is blocked: nothing converted, nothing further judged)'); await br.close(); srv.close(); process.exit(1); }
  }
  if (acc && !CAT) { await pg.click('[data-act="acceptall"]'); await sleep(1500); await pg.waitForFunction('window.DxfMetaEditor && !window.DxfMetaEditor.state.busy', { timeout: 300000 }); await sleep(4000); }
  const g2 = await pg.evaluate(() => { const v = window.DxfImportUI.state.gate.verdict; return { ok: window.DxfImportUI.state.gate.ok, verdict: v.verdict, blocking: v.blocking.map(b => b.code + ' ' + (b.sheet || '') + ' ' + (b.handles || []).join('+')), convertDisabled: !!(document.getElementById('dxf-convert') || {}).disabled }; });
  if (!CAT) ok('P10 §L41 Accept all (offered=' + acc + ') leaves the set qualified and Convert enabled', g2.ok === true && g2.verdict === 'qualifies' && !g2.convertDisabled, JSON.stringify(g2).slice(0, 300));
  await pg.click('#dxf-convert'); await pg.waitForFunction('window.DxfImportUI.state.last && window.DxfImportUI.state.last.nInserts > 0', { timeout: 300000 }).catch(() => {}); await sleep(1500);
  const L = await pg.evaluate(() => { const l = window.DxfImportUI.state.last; return l ? { ins: l.nInserts, cuts: l.nCuts, fills: l.fills.length } : null; }); console.log('§CONVERTED ' + JSON.stringify(L));
  ok('P2 Convert builds, no hard fail and no refusal', !!(L && L.ins > 0) && !logs.some(l => /LOD400 HARD FAIL|Convert refused|REFUSED/.test(l)), JSON.stringify(L));
  // §L45 the Modeller's own canvas: every library window fill drawn see-through (the same opacity the DB row gets)
  await sleep(2000);
  const cv = await pg.evaluate(async () => { const g = window.Bonsai.group && window.Bonsai.group(), fills = (window.DxfImportUI.state.last && window.DxfImportUI.state.last.fills) || [], want = {};
    const db = await window.Bonsai.oplog._ensureDb(), r = fills.length ? db.exec('SELECT id, parameters FROM kernel_ops WHERE id IN (' + fills.map(f => +f.fid).join(',') + ')') : [];
    (r.length ? r[0].values : []).forEach(v => { let P = {}; try { P = JSON.parse(v[1]); } catch (e) { } if (P.ifc_class === 'IfcWindow') want[v[0]] = 1; });
    const ms = g ? g.children.filter(m => m.isMesh && m.userData && want[m.userData.featureId]) : []; return { fills: fills.length, windows: Object.keys(want).length, meshes: ms.length, see: ms.filter(m => m.material && m.material.transparent && m.material.opacity < 1).length, op: [...new Set(ms.map(m => m.material && m.material.opacity))] }; });
  console.log('§CANVAS fill meshes ' + JSON.stringify(cv));
  ok('P9 §L45 the canvas draws every window fill see-through', cv.windows > 0 && cv.meshes === cv.windows && cv.see === cv.meshes, JSON.stringify(cv));
  const menu = await pg.evaluate(() => { document.getElementById('b-export').click(); const has = !!document.querySelector('#m-export-panel .me-row[data-key="vdb"]'); document.getElementById('b-export').click(); return has; });
  const R = await pg.evaluate(async () => { const r = await window.Bonsai.exportViewerDb({ download: false }); let s = ''; const u = r.bytes; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { elements: r.elements, b64: btoa(s) }; });
  const vdb = path.join(tmp, 'scan_set.db'); fs.writeFileSync(vdb, Buffer.from(R.b64, 'base64'));
  const d = new Database(vdb, { readonly: true }), cls = {}; d.prepare("select ifc_class c, count(*) n from elements_meta group by ifc_class").all().forEach(r => { cls[r.c] = r.n; });
  const slabs = d.prepare("select m.guid, b.minZ as minz, b.maxZ as maxz from elements_meta m join element_world_bbox b on b.guid = m.guid where m.ifc_class = 'IfcSlab'").all();
  const fixRows = d.prepare("select m.storey s, b.minX x0, b.maxX x1, b.minY y0, b.maxY y1, b.minZ z0, b.maxZ z1 from elements_meta m join element_world_bbox b on b.guid = m.guid where m.ifc_class = 'IfcSanitaryTerminal'").all();
  const alpha = d.prepare("select ifc_class c, material_rgba r from elements_meta where ifc_class != 'IfcOpeningElement'").all().map(r => ({ c: r.c, a: r.r && r.r.split(',').length >= 4 ? +r.r.split(',')[3] : 1 }));
  const fat = d.prepare("select m.element_name n, b.maxX-b.minX dx, b.maxY-b.minY dy from elements_meta m join element_world_bbox b on b.guid=m.guid where m.ifc_class in ('IfcWall','IfcWallStandardCase','IfcCurtainWall')").all();   // §L48 read before the close
  d.close();
  const nOpen = cls.IfcOpeningElement || 0, nAll = Object.values(cls).reduce((a, b) => a + b, 0);
  console.log('§VDB classes ' + JSON.stringify(cls) + ' slabs z ' + JSON.stringify(slabs.map(s => [+s.minz.toFixed(3), +s.maxz.toFixed(3)])));
  ok('P3 Export ▸ Viewer database is on the menu; its DB = the inserts + one IfcOpeningElement per cut', menu && L && nAll === L.ins + nOpen && nOpen === L.cuts, 'menu=' + menu + ' elements_meta=' + nAll + ' inserts=' + (L && L.ins) + ' openings=' + nOpen + ' cuts=' + (L && L.cuts));
  if (CAT) ok('P5c the DB holds walls, doors, windows, a slab and a roof', ['IfcWall', 'IfcDoor', 'IfcWindow', 'IfcSlab', 'IfcRoof'].every(c => cls[c] > 0), JSON.stringify(cls));
  else ok('P5 the DB carries the house ground slab, z -0.275..0', slabs.some(s => Math.abs(s.minz + 0.275) < 0.001 && Math.abs(s.maxz) < 0.001), slabs.length + ' slabs');
  // §L48 (BIMCompiler PDF2BIM §56) THE ISSUE: the owner saw a wall across the ground floor behind the stair, drawn nowhere ("It is ifcwall2"): the line merge chained the N and E
  // exterior lines through the NE corner post and built their bbox, a 12.49 x 9.02 m block. A wall body is a LINE: every IfcWall / IfcCurtainWall row's bbox min(dx, dy) <= 0.6 m.
  const blocks = fat.filter(r => Math.min(r.dx, r.dy) > 0.6);
  ok('P11 §L48 every wall body is a line (bbox min side <= 0.6 m), none a block over the storey', fat.length > 0 && !blocks.length, fat.length + ' walls; blocks=' + JSON.stringify(blocks.map(r => r.n + ' ' + r.dx.toFixed(2) + 'x' + r.dy.toFixed(2))));
  // §L45 (BIMCompiler PDF2BIM §52.3) THE ISSUE: windows and curtain walls rendered solid (alpha 1.000 on every row of the owner's DB). Glass = alpha < 1 on every glazed row, alpha 1 on every other row.
  const GLC = ['IfcWindow', 'IfcCurtainWall'], gl = alpha.filter(x => GLC.includes(x.c)), other = alpha.filter(x => !GLC.includes(x.c));
  console.log('§VDB glass rows=' + gl.length + ' alpha=' + JSON.stringify([...new Set(gl.map(x => x.a))]) + ' | other rows=' + other.length + ' alpha<1=' + other.filter(x => x.a < 1).length);
  ok('P7 §L45 every IfcWindow / IfcCurtainWall row is see-through (alpha < 1), every other row opaque', gl.length > 0 && gl.every(x => x.a < 1) && other.every(x => x.a >= 1), gl.length ? 'glazed ' + gl.filter(x => x.a < 1).length + '/' + gl.length + ', other opaque ' + other.filter(x => x.a >= 1).length + '/' + other.length : 'VACUOUS: no glazed row');
  // §L46 (BIMCompiler PDF2BIM §52.5) THE ISSUE: the plans draw WCs, basins and a tub; the model had none. Each @FIXTURE mark of the sheets = one IfcSanitaryTerminal, inside the house, standing on a storey, its back on its mark.
  if (process.env.SCAN_EXPECT_FIXTURES) {
    const marks = []; names.filter(n => /^plan_/.test(n)).forEach(n => { const L = fs.readFileSync(path.join(DIR, n), 'utf8').split(/\r?\n/); for (let i = 0; i < L.length; i++) if (/^@FIXTURE=/.test(L[i].trim())) { let x = null, y = null; for (let j = i; j > i - 30 && j > 0; j--) { if (L[j].trim() === '10' && x === null) x = +L[j + 1]; if (L[j].trim() === '20' && y === null) y = +L[j + 1]; if (L[j].trim() === 'TEXT') break; } marks.push({ sheet: n, x: x / 1000, y: y / 1000, t: L[i].trim().split(' ')[0] }); } });
    const near = marks.map(m => Math.min(...fixRows.map(r => Math.hypot(Math.max(r.x0 - m.x, 0, m.x - r.x1), Math.max(r.y0 - m.y, 0, m.y - r.y1)))));
    const inside = fixRows.every(r => r.x0 >= -0.05 && r.x1 <= 12.54 && r.y0 >= -12.04 && r.y1 <= 0.05), onFloor = fixRows.every(r => Math.abs(r.z0) < 0.06 || Math.abs(r.z0 - 2.855) < 0.06);
    console.log('§VDB fixtures rows=' + fixRows.length + ' marks=' + marks.length + ' ' + marks.map((m, i) => m.t + '@(' + m.x.toFixed(2) + ',' + m.y.toFixed(2) + ') d=' + near[i].toFixed(3)).join(' ') + ' | z0=' + JSON.stringify([...new Set(fixRows.map(r => +r.z0.toFixed(2)))]));
    ok('P8 §L46 one IfcSanitaryTerminal per @FIXTURE mark, inside the house, on a storey floor, its back within 0.1 m of its mark', fixRows.length === +process.env.SCAN_EXPECT_FIXTURES && marks.length === fixRows.length && near.every(v => v <= 0.1) && inside && onFloor,
      'rows=' + fixRows.length + ' marks=' + marks.length + ' max mark distance=' + (near.length ? Math.max(...near).toFixed(3) : '-') + ' inside=' + inside + ' onFloor=' + onFloor);
  }
  if (process.env.SCAN_EXPECT_STAIR) ok('P6 §L43 the DB carries the stair: one IfcStairFlight', (cls.IfcStairFlight || 0) === 1, 'IfcStairFlight=' + (cls.IfcStairFlight || 0));
  if (process.env.SCAN_DB_OUT) { fs.copyFileSync(vdb, process.env.SCAN_DB_OUT); console.log('§VDB kept ' + process.env.SCAN_DB_OUT + ' bytes=' + fs.statSync(vdb).size); }
  const fv = path.join(ROOT, 'viewer', 'buildings', '_w_scan_set_test.db'); fs.copyFileSync(vdb, fv);
  const p = await br.newPage(); await p.setViewport({ width: 1280, height: 720 }); const verr = []; p.on('pageerror', e => verr.push(String(e).slice(0, 200)));
  await p.goto(base + '/viewer/viewer.html?db=buildings/_w_scan_set_test.db', { waitUntil: 'load', timeout: 120000 }); let t = '';
  for (let i = 0; i < 120; i++) { await sleep(1000); t = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)); if (/DONE/.test(t)) break; }
  try { fs.unlinkSync(fv); } catch (e) { }
  const nBodies = L ? L.ins : -1; console.log('§VIEWER ' + t.slice(0, 160) + ' | viewer page errors=' + verr.length);
  ok('P4 the Viewer opens the exported database as the building', new RegExp('DONE.*' + nBodies + ' elements').test(t), t.slice(0, 120));
  if (process.env.SCAN_SHOT) { await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 4 }); await sleep(4000); await p.screenshot({ path: process.env.SCAN_SHOT }); console.log('§SHOT ' + process.env.SCAN_SHOT); }
  ok('E 0 page errors (Modeller and Viewer)', errs.length === 0 && verr.length === 0, errs.concat(verr).join(' | ').slice(0, 300));
  await br.close(); srv.close();
  console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE')); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§FAIL W-L41-PAGE crashed ' + String(e && e.stack || e).slice(0, 700)); process.exit(1); });
