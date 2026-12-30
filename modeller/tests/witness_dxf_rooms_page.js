#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L52-PAGE (prompts/DXF2BIM_MODELLER_LANE.md §L52). Read the § lines after EVERY run; exit code alone is not evidence.
// ISSUE THIS PROVES OR DISPROVES: a converted drawing set carried no room, so the MEP walker placed nothing by room. On the REAL page (CPU GL): the public sample sheets, with
// TEST rings added in memory to the two plans (they are NOT this house's real rooms), must convert with the same bodies, export a DB with ifc_spaces, and walk into those rooms.
// F (falsifier) the untouched sheets: none of the test rings; only the sample's own (since #3916) inferred rooms.
// usage: NODE_PATH=~/bim-compiler/node_modules node modeller/tests/witness_dxf_rooms_page.js
'use strict';
require('../tools/tool_click');   // a real click on a tool opens its group first (SPEC_REVIT_LENS §4d)
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), SAMPLE = path.join(ROOT, 'samples', 'german_house_scan');
const H = require(path.join(ROOT, 'modeller', 'tools', 'walk_node.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
// name, x0, y0, x1, y1 in the sheet's mm
// Since bim-ootb #3916 the sample CARRIES its own 8 inferred rooms (A-AREA-DFLT; plan_og's 7 tile the whole upper floor). A test ring whose name point falls inside one of them is read as a second name of THAT room
// (nightly 2026-12-12: 'ZIMMER/Kinderzimmer 1', the ring itself unnamed). The OG test ring therefore stands clear of the sample's rings (east of x = 12140 mm); the EG ones' name points were checked clear of its one ring.
const TEST = { 'plan_eg.dxf': [['Küche', 500, -4000, 4000, -500], ['Bad / Dusche / WC', 4500, -4000, 7000, -500], ['Schlafzimmer', 7500, -5000, 11500, -500], ['Diele', 500, -8000, 4000, -4500]], 'plan_og.dxf': [['Kinderzimmer 1', 13000, -5000, 17500, -500]] };
const g = (c, v) => c + '\n' + v + '\n';
function withRooms(txt, rooms) {
  // the sample sheets are minimal DXF (no handles, no subclass markers): the added entities are written the same way
  const ents = rooms.map(r => { const [n, x0, y0, x1, y1] = r; return g(0, 'LWPOLYLINE') + g(8, 'A-AREA') + g(90, 4) + g(70, 1) + [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => g(10, p[0]) + g(20, p[1])).join('') +
    g(0, 'TEXT') + g(8, 'A-AREA') + g(10, (x0 + x1) / 2) + g(20, (y0 + y1) / 2) + g(40, 200) + g(1, n); }).join('');
  const eol = txt.includes('\r\n') ? '\r\n' : '\n', L = txt.split(eol); let inE = false;
  for (let i = 1; i < L.length; i++) { if (L[i].trim() === 'ENTITIES') inE = true; else if (inE && L[i].trim() === 'ENDSEC' && L[i - 1].trim() === '0') { L.splice(i - 1, 0, ...ents.replace(/\n$/, '').split('\n')); return L.join(eol); } }
  throw new Error('no ENTITIES section');
}
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rooms-'));
  const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], userDataDir: tmp + '/udd', protocolTimeout: 600000 });
  const names = fs.readdirSync(SAMPLE).filter(f => /\.dxf$/i.test(f)).sort(), errs = [];
  async function run(label, rooms) {
    const dir = path.join(tmp, label); fs.mkdirSync(dir);
    names.forEach(n => { const t = fs.readFileSync(path.join(SAMPLE, n), 'utf8'); fs.writeFileSync(path.join(dir, n), rooms && TEST[n] ? withRooms(t, TEST[n]) : t); });
    const ctx = await br.createBrowserContext(), pg = await ctx.newPage(); await pg.setViewport({ width: 1440, height: 810 }); const logs = [];
    pg.on('pageerror', e => errs.push(String(e).slice(0, 200))); pg.on('console', m => logs.push(m.text()));
    await pg.goto(base + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && window.DxfImportUI && window.Bonsai && window.Bonsai.exportViewerDb && window.__restoreDone===true', { timeout: 180000 });
    const step = async (what, p) => { try { return await p; } catch (e) { console.log('§STUCK ' + label + ' ' + what + ' pageErrors=' + errs.join(' | ').slice(0, 300)); logs.filter(l => /§DXF|REFUS|Error|fail/i.test(l)).slice(-15).forEach(l => console.log('   ' + l.slice(0, 220))); throw e; } };
    await pg.click('#b-open'); await pg.waitForSelector('#m-open-panel .mo-row[data-key="__dxf"]', { visible: true });
    const [ch] = await Promise.all([pg.waitForFileChooser(), pg.click('#m-open-panel .mo-row[data-key="__dxf"]')]); await ch.accept(names.map(n => path.join(dir, n)));
    await step('gate', pg.waitForFunction('window.DxfImportUI.state.gate && window.DxfImportUI.state.gate.verdict && window.DxfMetaEditor && !window.DxfMetaEditor.state.busy', { timeout: 120000 })); await sleep(2500);
    const gate = await pg.evaluate(() => { const v = window.DxfImportUI.state.gate.verdict; return { verdict: v.verdict, blocking: v.blocking.length }; });
    await pg.click('#dxf-convert'); await step('convert', pg.waitForFunction('window.DxfImportUI.state.last && window.DxfImportUI.state.last.nInserts > 0', { timeout: 120000 })); await sleep(2000);
    const last = await pg.evaluate(() => ({ ins: window.DxfImportUI.state.last.nInserts, cuts: window.DxfImportUI.state.last.nCuts, shown: window.Bonsai.group().children.filter(m => m.isMesh && m.visible && !(m.userData && m.userData.anchor)).length }));
    const R = await pg.evaluate(async () => { const r = await window.Bonsai.exportViewerDb({ download: false }); let s = ''; const u = r.bytes; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { elements: r.elements, rooms: r.rooms, b64: btoa(s) }; });
    // undo removes the whole Convert, rooms included
    const left = await pg.evaluate(async () => { await window.Bonsai.oplog.undo(); return window.Bonsai.oplog._geomOps().filter(o => o.parameters && o.parameters._room).length; });
    await ctx.close();
    logs.filter(l => /§DXF-ROOMS|§ROOM-TABLE/.test(l)).forEach(l => console.log(label + ' ' + l.slice(0, 200)));
    console.log('§ROOMS_RUN ' + label + ' gate=' + JSON.stringify(gate) + ' ' + JSON.stringify(last) + ' elements=' + R.elements + ' rooms=' + R.rooms + ' roomOpsAfterUndo=' + left);
    return { gate, last, elements: R.elements, rooms: R.rooms, left, buf: new Uint8Array(Buffer.from(R.b64, 'base64')) };
  }
  const B = await run('without', false), A = await run('with', true);
  await br.close(); srv.close();
  const SQL = await require(path.join(ROOT, 'common/lib/sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common/lib/sql-wasm.wasm')) });
  const q = (buf, s) => { const d = new SQL.Database(buf), r = d.exec(s); d.close(); return r.length ? r[0].values : []; };
  const want = Object.values(TEST).reduce((a, b) => a.concat(b), []);
  ok('P1 the gate qualifies with the rings on the sheets', A.gate.verdict === 'qualifies' && A.gate.blocking === 0, JSON.stringify(A.gate));
  ok('P2 same bodies, cuts, drawn meshes and exported elements as without rooms', JSON.stringify([A.last, A.elements]) === JSON.stringify([B.last, B.elements]), JSON.stringify([A.last, A.elements]) + ' vs ' + JSON.stringify([B.last, B.elements]));
  const rows = q(A.buf, "select long_name, storey, round(size_x,3), round(size_y,3), round(center_z - size_z/2, 3), round(size_z,3) from ifc_spaces order by long_name");
  rows.forEach(r => console.log('§ROOM_ROW ' + JSON.stringify(r)));
  const rowsB = q(B.buf, "select long_name, storey, round(size_x,3), round(size_y,3) from ifc_spaces order by long_name");
  const keyR = r => r[0] + '|' + r[1] + '|' + r[2] + '|' + r[3], A4 = rows.map(r => keyR(r.slice(0, 4))), restB = rowsB.map(keyR).filter(k => { const i = A4.indexOf(k); if (i >= 0) { A4.splice(i, 1); return false; } return true; });
  ok('P3 the sample\'s own rooms are unchanged (' + rowsB.length + ' rows) and there is one NEW ifc_spaces row per ring, its drawn size, standing on its storey with a height', rowsB.length > 0 && restB.length === 0 && rows.length === rowsB.length + want.length && want.every(w => rows.some(r => r[0] === w[0] && Math.abs(r[2] - (w[3] - w[1]) / 1000) < 0.002 && Math.abs(r[3] - (w[4] - w[2]) / 1000) < 0.002 && r[5] > 2)),
    rows.length + ' rows = ' + rowsB.length + ' of the sample + ' + want.length + ' rings; sample rows missing from the with-rings table: ' + restB.length);
  const walk = async buf => { const logs = [], log0 = console.log; console.log = (...a) => logs.push(a.join(' ')); const res = {};
    try { const S = await H.loadStack(SQL); H.openBuildingRules(SQL, S, 'GermanHouse_SH'); for (const d of ['PLB', 'ELEC']) res[d] = H.summarize(H.walkLive(SQL, S, d, buf, 'GermanHouse_SH', [])); } finally { console.log = log0; }
    logs.filter(l => /§DW-SPACE-SOURCE|§DW-SPACE-TYPE|rules=duplex/.test(l)).forEach(l => console.log('  ' + l.slice(0, 220))); return { res, logs }; };
  console.log('§WALK with rooms'); const wa = await walk(A.buf); console.log('§WALK_RESULT with ' + JSON.stringify(wa.res).slice(0, 400));
  console.log('§WALK without rooms'); const wb = await walk(B.buf); console.log('§WALK_RESULT without ' + JSON.stringify(wb.res).slice(0, 400));
  ok('P4 the walker reads the record (the sample\'s rooms + the rings) and places MORE devices than without the rings', wa.logs.some(l => new RegExp('§DW-SPACE-SOURCE source=ifc_spaces rooms=' + rows.length + ' ').test(l)) && wa.res.PLB.placed > wb.res.PLB.placed && wa.res.ELEC.placed > wb.res.ELEC.placed, 'PLB=' + wa.res.PLB.placed + ' (without ' + wb.res.PLB.placed + ') ELEC=' + wa.res.ELEC.placed + ' (without ' + wb.res.ELEC.placed + ')');
  ok('U undo removes the rooms with the Convert', A.left === 0, 'left=' + A.left);
  ok('F falsifier: the untouched sheets hold none of the test rings (only the sample\'s own inferred rooms), and the walker\'s room count there = that table', want.every(w => !rowsB.some(r => r[0] === w[0])) && wb.logs.some(l => new RegExp('§DW-SPACE-SOURCE source=ifc_spaces rooms=' + rowsB.length + ' ').test(l)), 'rows without rings=' + rowsB.length);
  ok('E 0 page errors', errs.length === 0, errs.join(' | ').slice(0, 300));
  console.log('§RESULT W-L52-PAGE judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS')); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§FAIL W-L52-PAGE crashed ' + String(e && e.stack || e).slice(0, 700)); process.exit(1); });
