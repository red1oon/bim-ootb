#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// PROVES: modeller/bonsai_ifc.js what the Route tool draws is in the IFC export where the screen shows it
// # ⚠ DO NOT REMOVE — W-ROUTE-IFC-EXPORT, prompts/MODELLER_EXPORT_ROUNDTRIP.md §ROUTE-EXPORT. Read the log after every run; exit code is not evidence.
// ISSUE IT EXPOSES: a run drawn with the Route tool is on the screen and in the signed log but not in the exported IFC (same element counts before and after drawing it).
// Real page, real clicks: Open a building, Export ▸ IFC, Route + three points + Sweep Run, Export ▸ IFC again. Read from the two FILES:
// E1 one IfcFlowSegment more, and every other product class counts the same.
// E2 its triangles span the box the run has on screen, to 1 mm, and a spatial containment relation holds it.
// E3 Ctrl+Z takes it out of the file again.
// No route drawn or no file captured = INCONCLUSIVE, never PASS. Usage: node witness_route_ifc_export.js [Duplex,SampleHouse]
'use strict';
require('../tools/tool_click');
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), TAG = '§W-ROUTE-IFC';
const BLD = (process.argv[2] || 'Duplex,SampleHouse').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.sql': 'text/plain' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/modeller/modeller.html';
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let pass = 0, fail = 0, unjudged = 0;
const chk = (id, ok, d) => { console.log(TAG + ' ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + d); ok ? pass++ : fail++; };
const skip = (id, d) => { console.log(TAG + ' ' + id + ' INCONCLUSIVE ' + d); unjudged++; };

// the file as text: entity id -> [TYPE, argument text]
function parse(txt) { const m = new Map(); const re = /#(\d+)\s*=\s*(IFC[A-Z0-9]+)\(([\s\S]*?)\);\s*(?=\n|#|ENDSEC)/g; let x; while ((x = re.exec(txt))) m.set(+x[1], [x[2], x[3]]); return m; }
const refs = s => (s.match(/#\d+/g) || []).map(v => +v.slice(1));
// products = entities with a ProductDefinitionShape among their arguments
function census(m) { const c = {}; m.forEach(([t, a]) => { if (refs(a).some(r => (m.get(r) || [])[0] === 'IFCPRODUCTDEFINITIONSHAPE')) c[t] = (c[t] || 0) + 1; }); return c; }
function segments(m) {
  const out = [];
  m.forEach(([t, a], id) => {
    if (t !== 'IFCFLOWSEGMENT') return;
    const pds = refs(a).find(r => m.get(r)[0] === 'IFCPRODUCTDEFINITIONSHAPE'), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    const walk = r => { const e = m.get(r); if (!e) return; if (e[0] === 'IFCCARTESIANPOINTLIST3D') { (e[1].match(/\(([^()]+)\)/g) || []).forEach(g => g.slice(1, -1).split(',').map(Number).forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); })); return; } if (/^IFC(PRODUCTDEFINITIONSHAPE|SHAPEREPRESENTATION|TRIANGULATEDFACESET)$/.test(e[0])) refs(e[1]).forEach(walk); };
    walk(pds);
    const held = [...m.values()].some(([rt, ra]) => rt === 'IFCRELCONTAINEDINSPATIALSTRUCTURE' && refs(ra).includes(id));
    out.push({ id, lo, hi, held, name: (a.match(/'(Route [^']*)'/) || [])[1] || '' });
  });
  return out;
}

(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  for (const key of BLD) {
    const ctx = await (br.createBrowserContext ? br.createBrowserContext() : br.createIncognitoBrowserContext());
    const pg = await ctx.newPage(); await pg.setViewport({ width: 1200, height: 850 });
    const lines = []; pg.on('console', m => { const t = m.text(); if (/§(IFC|EXPORT-MENU|STR-HELD building=)/.test(t)) lines.push(t); }); pg.on('pageerror', e => errs.push(key + ' ' + String(e).slice(0, 200)));
    await pg.goto('http://localhost:' + port + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction('window.__sceneReady === true', { timeout: 120000 });
    await pg.click('#b-open'); await pg.waitForSelector('#m-open-panel .mo-row[data-key="' + key + '"]', { visible: true }); await pg.click('#m-open-panel .mo-row[data-key="' + key + '"]');
    await pg.waitForFunction(k => window.__dwName === k && window.Bonsai.oplog.length > 0 && !document.getElementById('b-route').disabled, { timeout: 600000, polling: 500 }, key);
    for (let i = 0; i < 900 && !lines.some(l => /§STR-HELD building=/.test(l)); i++) await sleep(100);   // the structure's own seed group lands after the architecture's: the first export must hold it too
    await sleep(3000);
    await pg.evaluate(() => { const X = window.Bonsai.ifc, real = X.exportModel.bind(X); window.__ifcCap = null;   // the page's own exporter; only the download is held back so its bytes can be read
      X.exportModel = async o => { const r = await real(Object.assign({}, o, { download: false })); window.__ifcCap = new TextDecoder().decode(r.bytes); return r; }; });
    const exportIfc = async () => { await pg.evaluate(() => { window.__ifcCap = null; }); await pg.click('#b-export'); await pg.waitForSelector('#m-export-panel .me-row[data-key="ifc"]', { visible: true }); await pg.click('#m-export-panel .me-row[data-key="ifc"]');
      await pg.waitForFunction(() => window.__ifcCap, { timeout: 600000, polling: 300 }); return parse(await pg.evaluate(() => window.__ifcCap)); };
    const before = await exportIfc();
    const oplog0 = await pg.evaluate(() => window.Bonsai.oplog.length);
    await pg.click('#b-route'); await sleep(800);
    const r = await pg.evaluate(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    for (const [dx, dy] of [[-120, 60], [90, 60], [90, -80]]) { await pg.mouse.click(r.x + dx, r.y + dy); await sleep(250); }
    await pg.click('#b-run');
    await pg.waitForFunction(() => /swept run #|^FAIL/.test(document.getElementById('stat').textContent), { timeout: 120000, polling: 300 }).catch(() => {});
    const run = await pg.evaluate(() => { const s = document.getElementById('stat').textContent, id = +(s.match(/swept run #(\d+)/) || [])[1]; const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === id);
      if (!m) return { stat: s }; const b = new window.THREE.Box3().setFromObject(m); return { stat: s, id, lo: b.min.toArray(), hi: b.max.toArray() }; });
    const oplog1 = await pg.evaluate(() => window.Bonsai.oplog.length);
    console.log(TAG + ' building=' + key + ' run=' + JSON.stringify(run) + ' oplog ' + oplog0 + '->' + oplog1);
    if (!run.id) { skip('E ' + key, 'no run was drawn on the page: ' + run.stat); await ctx.close(); continue; }
    const after = await exportIfc(), c0 = census(before), c1 = census(after), seg = segments(after), seg0 = segments(before);
    console.log(TAG + ' building=' + key + ' before=' + JSON.stringify(c0) + ' after=' + JSON.stringify(c1) + ' ' + (lines.filter(l => /§IFC-SWEEP/.test(l)).pop() || 'no §IFC-SWEEP line'));
    const diff = [...new Set(Object.keys(c0).concat(Object.keys(c1)))].filter(k => (c0[k] || 0) !== (c1[k] || 0)).map(k => k + ' ' + (c0[k] || 0) + '->' + (c1[k] || 0));
    chk('E1 ' + key + ' the file holds one IfcFlowSegment more and no other class moved', diff.length === 1 && diff[0].indexOf('IFCFLOWSEGMENT ') === 0 && seg.length === seg0.length + 1, 'changed=' + JSON.stringify(diff));
    const g = seg.find(s => s.name === 'Route ' + run.id);
    if (!g) chk('E2 ' + key + ' the segment stands where the screen shows the run', false, 'no segment named Route ' + run.id);
    else { const off = Math.max(...[0, 1, 2].map(i => Math.max(Math.abs(g.lo[i] - run.lo[i]), Math.abs(g.hi[i] - run.hi[i])))); chk('E2 ' + key + ' the segment stands where the screen shows the run', off <= 0.001 && g.held, 'maxOff=' + off.toFixed(5) + ' m heldBySpatialStructure=' + g.held); }
    await pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }); await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(4000);
    const undone = segments(await exportIfc());
    if (seg.length !== seg0.length + 1) skip('E3 ' + key, 'the run never reached the file, so there is nothing for Ctrl+Z to take out');
    else chk('E3 ' + key + ' Ctrl+Z takes it out of the file', undone.length === seg0.length, 'segments ' + seg0.length + '->' + seg.length + '->' + undone.length);
    await ctx.close();
  }
  chk('E4 no page error', errs.length === 0, 'errors=' + errs.length + (errs[0] ? ' ' + errs[0] : ''));
  const verdict = fail ? 'FAIL' : (unjudged || !pass ? 'INCONCLUSIVE' : 'PASS');
  console.log(TAG + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + unjudged + ' verdict=' + verdict);
  await br.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log(TAG + ' ERROR ' + (e && e.stack || e) + ' verdict=INCONCLUSIVE'); process.exit(1); });
