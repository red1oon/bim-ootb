#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L59-PAGE (prompts/DXF2BIM_MODELLER_LANE.md §L59, was §L58; BIMCompiler PDF2BIM_VECTOR_PROBE.md §82.2 (b)). Read the § lines after EVERY run; exit code alone is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the user must be able to keep or switch an INFERRED kind (@KIND=door,inferred, yellow) in the yellow-marker stage and get that kind in
// the model. On the REAL page (CPU GL, real clicks): open the public DE-1 sample, Verdict ▸ Advisory ▸ the kind_inferred row: "Make it a window" -> Convert -> DB: one IfcDoor
// fewer, one IfcWindow more at the door's x range; "Keep door" -> the row clears and the DB is today's. F (falsifier): no click = today's DB.
// usage: NODE_PATH=~/bim-compiler/node_modules node modeller/tests/witness_dxf_kind_switch_page.js
'use strict';
require('../tools/tool_click');   // a real click on a tool opens its group first (SPEC_REVIT_LENS §4d)
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), SAMPLE = path.join(ROOT, 'samples', 'german_house_scan');
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
if (!fs.existsSync(SAMPLE)) { console.log('§SKIP W-L58-PAGE no sample (INCONCLUSIVE)'); process.exit(2); }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kindsw-'));
  const LIBD = process.env.SCAN_LIB_DIR || '', P6 = !!LIBD || process.env.KIND_P6 === '1';   // §L62 P6 needs a library with DEWP_D1510_1510x2275 (PDF2BIM §82.2 e): a local export, or the live one after the flip
  const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(p.startsWith('/__lib/') ? path.join(LIBD, p.slice(7)) : path.join(ROOT, p), (e, b) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], userDataDir: tmp + '/udd', protocolTimeout: 600000 });
  const names = fs.readdirSync(SAMPLE).filter(f => /\.dxf$/i.test(f)).sort(), errs = [];
  async function run(label, click) {   // click: null | { k: 'window' | 'door', x, y } (the kind_inferred row button of the item at that point; §L61: one row, several items)
    const ctx = await br.createBrowserContext(), pg = await ctx.newPage(); await pg.setViewport({ width: 1440, height: 810 }); const logs = [];
    pg.on('pageerror', e => errs.push(label + ': ' + String(e).slice(0, 200))); pg.on('console', m => logs.push(m.text()));
    if (LIBD) { await pg.setBypassServiceWorker(true); await pg.evaluateOnNewDocument(() => { const f0 = window.fetch, LP = '/dxf2bim/library/'; window.fetch = function (u, o) { const t = typeof u === 'string' ? u : (u && u.url) || '', k = t.indexOf(LP); return k >= 0 ? f0.call(this, '/__lib/' + t.slice(k + LP.length), o) : f0.call(this, u, o); }; }); }   // as witness_dxf_scan_set_page.js
    await pg.goto(base + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction('window.__sceneReady===true && window.DxfImportUI && window.Bonsai && window.Bonsai.exportViewerDb && window.__restoreDone===true', { timeout: 180000 });
    await pg.click('#b-open'); await pg.waitForSelector('#m-open-panel .mo-row[data-key="__dxf"]', { visible: true });
    const [ch] = await Promise.all([pg.waitForFileChooser(), pg.click('#m-open-panel .mo-row[data-key="__dxf"]')]); await ch.accept(names.map(n => path.join(SAMPLE, n)));
    await pg.waitForFunction('window.DxfImportUI.state.gate && window.DxfImportUI.state.gate.verdict && window.DxfMetaEditor && !window.DxfMetaEditor.state.busy', { timeout: 120000 }); await sleep(2500);
    const before = await pg.evaluate(() => { const v = window.DxfImportUI.state.gate.verdict; return { verdict: v.verdict, blocking: v.blocking.length, kind_inferred: v.advisory.filter(x => x.code === 'GAP:kind_inferred').length }; });
    let clicked = null, go = null;
    if (label === 'without') {   // §L62 P7 (gap 7): one opening of the kind row located by its own button; the door_defaulted row (handles only) located by a click
      await pg.evaluate(() => { if (window.DxfMetaEditor.show) window.DxfMetaEditor.show(); }); await sleep(500);
      if (!(await pg.$('[data-act="vtab"][data-tab="advisory"]'))) { const sec = await pg.$('[data-act="sec"][data-sec="verdict"]'); if (sec) { await sec.click(); await sleep(400); } }
      const tab = await pg.$('[data-act="vtab"][data-tab="advisory"]'); if (tab) { await tab.click(); await sleep(400); }
      const g36 = await pg.$('[data-act="kindgo"][data-h="36"]'); if (g36) { await g36.click(); await sleep(400); }
      const z36 = await pg.evaluate(() => window.DxfMetaEditor.state.lastZoom || null);
      const di = await pg.evaluate(() => { const v = window.DxfImportUI.state.gate.verdict; return v.advisory.findIndex(x => x.code === 'GAP:door_defaulted'); });
      await pg.evaluate(() => { window.DxfMetaEditor.state.lastZoom = null; });
      const row = di >= 0 ? await pg.$('[data-act="item"][data-i="' + di + '"]') : null; if (row) { await row.click(); await sleep(400); }
      const zd = await pg.evaluate(() => window.DxfMetaEditor.state.lastZoom || null);
      go = { button36: !!g36, zoom36: z36, rowDoor: !!row, zoomDoor: zd };
    }
    if (click) {
      await pg.evaluate(() => { const S = window.DxfMetaEditor.state; if (window.DxfMetaEditor.show) window.DxfMetaEditor.show(); });
      await sleep(500);
      if (!(await pg.$('[data-act="vtab"][data-tab="advisory"]'))) { const sec = await pg.$('[data-act="sec"][data-sec="verdict"]'); if (sec) { await sec.click(); await sleep(400); } }
      const tab = await pg.$('[data-act="vtab"][data-tab="advisory"]'); if (tab) { await tab.click(); await sleep(400); }
      const btn = await pg.$('[data-act="kindsw"][data-k="' + click.k + '"][data-x="' + click.x + '"][data-y="' + click.y + '"]');
      clicked = { tab: !!tab, button: !!btn, label: btn ? await pg.evaluate(b => b.textContent + ' k=' + b.getAttribute('data-k'), btn) : null };
      if (btn) { await btn.click(); await sleep(600); await pg.evaluate(() => window.DxfMetaEditor.whenIdle()); await pg.waitForFunction('window.DxfImportUI.state.gate && window.DxfImportUI.state.gate.verdict && !window.DxfMetaEditor.state.busy', { timeout: 120000 }); await sleep(2000); }
      clicked.marks = await pg.evaluate(() => window.DxfMetaEditor.state.sheets.map(s => s.marks.filter(m => m.key === 'KIND' && m.source === 'user').map(m => s.name + ':@KIND=' + m.value + '@' + m.x + ',' + m.y + '(' + m.source + ')')).flat());
    }
    const gate = await pg.evaluate(() => { const v = window.DxfImportUI.state.gate.verdict; return { verdict: v.verdict, blocking: v.blocking.length, kind_inferred: v.advisory.filter(x => x.code === 'GAP:kind_inferred').length, door_defaulted: v.advisory.filter(x => x.code === 'GAP:door_defaulted').length, kind_items: v.advisory.filter(x => x.code === 'GAP:kind_inferred').map(x => (x.detail.items || []).map(i => i.handle + ':' + i.kind + '@' + i.x + ',' + i.y)).flat(), heights: v.advisory.filter(x => x.code === 'GAP:heights_defaulted').map(x => x.detail && x.detail.setting).sort(), kind_evidence: v.advisory.filter(x => x.code === 'GAP:kind_evidence').length }; });
    await pg.click('#dxf-convert'); await pg.waitForFunction('window.DxfImportUI.state.last && window.DxfImportUI.state.last.nInserts > 0', { timeout: 120000 }); await sleep(2000);
    const last = await pg.evaluate(() => ({ ins: window.DxfImportUI.state.last.nInserts, cuts: window.DxfImportUI.state.last.nCuts }));
    const R = await pg.evaluate(async () => { const r = await window.Bonsai.exportViewerDb({ download: false }); let s = ''; const u = r.bytes; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { elements: r.elements, b64: btoa(s) }; });
    await ctx.close();
    logs.filter(l => /§DXF-KIND|kind sheet=|§DXF-DOOR-DFLT/.test(l)).slice(-6).forEach(l => console.log(label + ' ' + l.slice(0, 220)));
    console.log('§KINDSW_RUN ' + label + ' before=' + JSON.stringify(before) + ' clicked=' + JSON.stringify(clicked) + ' gate=' + JSON.stringify(gate) + ' ' + JSON.stringify(last) + ' elements=' + R.elements);
    return { before, clicked, go, gate, last, buf: new Uint8Array(Buffer.from(R.b64, 'base64')) };
  }
  const F = await run('without', null), pt = h => { const m = (F.gate.kind_items || []).find(i => i.startsWith(h + ':')); const xy = m ? m.split('@')[1].split(',') : ['NaN', 'NaN']; return { x: xy[0], y: xy[1] }; };
  // the garage door is found by its KIND, not a fixed handle: regenerating the sample (bim-ootb #3916) renumbered it 70 -> 72 and P1-P5 failed on a button that was there (BIMCompiler FILM_GERMAN_HOUSE §BUILD SPEC v1)
  const DOOR = ((F.gate.kind_items || []).find(i => /^\d+:door@/.test(i)) || 'NaN:').split(':')[0]; console.log('§KINDSW garage door handle=' + DOOR);
  const A = await run('make-window', Object.assign({ k: 'window' }, pt(DOOR))), K = await run('keep-door', Object.assign({ k: 'door' }, pt(DOOR))), M = P6 ? await run('make-door-36', Object.assign({ k: 'door' }, pt(36))) : null;   // §L62 P6 (gap 5)
  await br.close(); srv.close();
  const SQL = await require(path.join(ROOT, 'common/lib/sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common/lib/sql-wasm.wasm')) });
  const q = (buf, s) => { const d = new SQL.Database(buf), r = d.exec(s); d.close(); return r.length ? r[0].values : []; };
  const cnt = (buf, c) => q(buf, "select count(*) from elements_meta where ifc_class='" + c + "'")[0][0];
  const at = (buf, c) => q(buf, "select round(b.minX,3), round(b.maxX,3), round(b.minZ,3), round(b.maxZ,3) from elements_meta m join element_world_bbox b on b.guid=m.guid where m.ifc_class='" + c + "' and b.maxX < -0.9 and b.minX > -2.1 and b.minY < -11.6");
  ok('P0 not vacuous: the sample opens, qualifies and lists one kind_inferred row of 5 items (the garage door + the windows 32 / 33 / 36 / 56, §L61) and the door\'s default swing (door_defaulted)', F.gate.verdict === 'qualifies' && F.gate.kind_inferred === 1 && F.gate.kind_items.length === 5 && F.gate.door_defaulted === 1, JSON.stringify(F.gate));
  ok('P1 the kind_inferred row offers "Make it a window"; the click writes @KIND=window as the user\'s marking at the inferred point', A.clicked && A.clicked.button && /Make it a window/.test(A.clicked.label) && A.clicked.marks.length === 1 && /@KIND=window@-1664\.9,-11413\.3\(user\)/.test(A.clicked.marks[0]), JSON.stringify(A.clicked));
  ok('P2 after the switch the gate re-ran: qualifies, the door left the kind_inferred row (4 window items stay), no door_defaulted row, one kind_evidence row (§L60: the window keeps the door\'s measured extent), no window.sill row (only the §L56 window.height row of the sill-only windows)', A.gate.verdict === 'qualifies' && A.gate.blocking === 0 && A.gate.kind_items.length === 4 && !A.gate.kind_items.some(i => i.startsWith(DOOR + ':')) && A.gate.door_defaulted === 0 && A.gate.kind_evidence === 1 && JSON.stringify(A.gate.heights) === JSON.stringify(['window.height']), JSON.stringify(A.gate));
  const dF = cnt(F.buf, 'IfcDoor'), wF = cnt(F.buf, 'IfcWindow'), dA = cnt(A.buf, 'IfcDoor'), wA = cnt(A.buf, 'IfcWindow'), dK = cnt(K.buf, 'IfcDoor'), wK = cnt(K.buf, 'IfcWindow');
  ok('P3 the exported DB: one IfcDoor fewer, one IfcWindow more than without the click', dA === dF - 1 && wA === wF + 1, 'without: doors ' + dF + ' windows ' + wF + ' | make-window: doors ' + dA + ' windows ' + wA);
  const wAt = at(A.buf, 'IfcWindow'), dAt = at(F.buf, 'IfcDoor');
  ok('P4 the new window sits at the door\'s x range (-2.0015..-0.9915), z 0..2.275 (§L60: the door\'s measured extent, its schedule height, kept; was the §L58 defaults 0.9 / 1.2); without the click a door is there', wAt.length === 1 && dAt.length === 1 && Math.abs(wAt[0][0] + 2.002) < 0.01 && Math.abs(wAt[0][1] + 0.992) < 0.08 && Math.abs(wAt[0][2] - 0) < 0.01 && Math.abs(wAt[0][3] - 2.275) < 0.01,
    'window ' + JSON.stringify(wAt) + ' | door without click ' + JSON.stringify(dAt));
  ok('P5 "Keep door" writes @KIND=door (user) at the point: the door leaves the kind_inferred row (door_defaulted stays: the swing is still a default) and the DB is today\'s', K.clicked && /Keep door/.test(K.clicked.label) && K.gate.kind_items.length === 4 && !K.gate.kind_items.some(i => i.startsWith(DOOR + ':')) && K.gate.door_defaulted === 1 && dK === dF && wK === wF,
    JSON.stringify({ clicked: K.clicked, gate: K.gate, doors: dK, windows: wK }));
  if (M) { const dM = cnt(M.buf, 'IfcDoor'), wM = cnt(M.buf, 'IfcWindow'), at36 = q(M.buf, "select round(b.minX,3), round(b.maxX,3), round(b.minY,3), round(b.maxY,3), round(b.minZ,3), round(b.maxZ,3) from elements_meta m join element_world_bbox b on b.guid=m.guid where m.ifc_class='IfcDoor' and b.minX > 11.9 and b.minY > -6.9 and b.maxY < -5.1");
    ok('P6 (§L62, PDF2BIM §82.2 e) "Make it a door" on window 36: the gate qualifies (the double-leaf DEWP_D1510_1510x2275 binds), one IfcWindow fewer, one IfcDoor more at its y range (-6.766..-5.256) reaching 2.275', M.clicked && M.clicked.button && /Make it a door/.test(M.clicked.label) && M.gate.verdict === 'qualifies' && dM === dF + 1 && wM === wF - 1 && at36.length === 1 && Math.abs(at36[0][5] - 2.275) < 0.01,
      JSON.stringify({ lib: LIBD || 'live', clicked: M.clicked && M.clicked.label, gate: M.gate.verdict, blocking: M.gate.blocking, doors: dM, windows: wM, door36: at36 })); }
  else console.log('§INCONCLUSIVE P6 needs a library with DEWP_D1510_1510x2275: set SCAN_LIB_DIR=<export/> (or KIND_P6=1 once the live library holds it); nothing judged for P6');
  ok('P7 (§L62 gap 7) the kind row\'s "#36 window" button locates that opening (a zoom on plan_eg.dxf), and the door_defaulted row (handles only) now locates its door (highlighted segments > 0)',
    F.go && F.go.button36 && F.go.zoom36 && F.go.zoom36.sheet === 'plan_eg.dxf' && F.go.rowDoor && F.go.zoomDoor && F.go.zoomDoor.code === 'GAP:door_defaulted' && F.go.zoomDoor.segs > 0, JSON.stringify(F.go));
  ok('F without the click the DB is today\'s (IfcDoor 13, IfcWindow 22)', dF === 13 && wF === 22, 'doors ' + dF + ' windows ' + wF);
  ok('E 0 page errors', errs.length === 0, errs.join(' | ').slice(0, 300));
  console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
