#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// PROVES: modeller/file_services.js a click takes hold of one part of the opened file, modeller/bonsai_oplog.js undo passes over the rows that are the opened building, modeller/arc_editable.js the seed gives one named row alone, modeller/real_geometry.js the shape index of a few parts
// ⚠ DO NOT REMOVE — W-SERVICE-HELD. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-SERVICE-HELD. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a pipe or duct of an opened file could be looked at and nothing more: a click passed through it, so it could not be moved, priced or undone.
//   RED the hold switched off: the click writes no row and selects nothing   SH2 a click where the wall is nearer takes the wall and writes no row (control: the pipe IS under that ray)
//   SH1 a click on a pipe: one row naming it and no other part, its box where the file states it, the file's copy gone, it is selected
//   SH3 the held pipe made half as long again: its length, and the cost line = the rate x the added metres, worked here by hand
//   SH4 undo: the pipe as the file states it and still held; undo again takes back the edit made BEFORE the hold; a third undo has nothing left
//   SH5 the export holds every part once, the held one where the scene has it   SH6 the page loaded again and the file opened again: the held pipe once, where it was left, the bridge knows it
//   SH7 all eyes on and a walked discipline do not bring the file's copy back; Clear leaves none
// usage: [PLAYWRIGHT=dir] node modeller/tests/witness_service_held.js      no browser = INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '..', '..'), H = process.env.HOME || '';
const pw = (() => { for (const d of [process.env.PLAYWRIGHT, path.join(ROOT, 'tests/node_modules'), path.join(H, 'bim-ootb/tests/node_modules')].filter(Boolean)) try { return require(path.join(d, 'playwright')); } catch (e) { /* the next place */ } return null; })();
if (!pw) { console.log('§W_SERVICE_HELD verdict=INCONCLUSIVE no browser here'); process.exit(2); }
const fails = [], claim = (n, ok) => { if (!ok) fails.push(n); return ok ? 'PASS' : 'FAIL'; };
// boxes: [class, guid, x, y, z, length along its own x, width, height, turned 90 degrees, colour]. Pipe 4 lies INSIDE the wall: from above the wall's top is nearer.
const P1 = ['IFCPIPESEGMENT', 1, 0, 0, 3, 6, 0.2, 0.2, false, '0.,0.501961,0.'], WALL = ['IFCWALL', 8, 0, 9, 0, 5, 0.2, 3, false, '0.8,0.8,0.8'];
const PARTS = [P1, ['IFCPIPESEGMENT', 2, 4, 2, 3, 3, 0.2, 0.2, true, '0.,0.501961,0.'], ['IFCDUCTSEGMENT', 3, 1, 5, 2, 4, 0.5, 0.4, false, '0.2,0.4,0.8'], ['IFCPIPESEGMENT', 4, 0, 9, 1, 2, 0.1, 0.1, false, '0.,0.501961,0.']];
const gid = n => '0000000000000000001' + String(n).padStart(3, '0');
const f = v => Number.isInteger(v) ? v + '.' : String(v);
const ifc = list => { let n = 100; const L = [], ids = [];
  for (const [cls, g, x, y, z, l, w, h, turn, rgb] of list) { const i = n; n += 20; ids.push('#' + (i + 9));
    L.push(`#${i}=IFCCARTESIANPOINT((${f(x)},${f(y)},${f(z)}));`, `#${i + 1}=IFCAXIS2PLACEMENT3D(#${i},#11,${turn ? '#12' : '$'});`, `#${i + 2}=IFCLOCALPLACEMENT(#8,#${i + 1});`, `#${i + 3}=IFCRECTANGLEPROFILEDEF(.AREA.,$,#61,${f(l)},${f(w)});`, `#${i + 4}=IFCEXTRUDEDAREASOLID(#${i + 3},#4,#11,${f(h)});`,
      `#${i + 5}=IFCSHAPEREPRESENTATION(#5,'Body','SweptSolid',(#${i + 4}));`, `#${i + 6}=IFCPRODUCTDEFINITIONSHAPE($,$,(#${i + 5}));`, `#${i + 9}=${cls}('${gid(g)}',$,'part ${g}',$,$,#${i + 2},#${i + 6},$${cls === 'IFCWALL' || /SEGMENT|PROXY/.test(cls) ? ',$' : ''});`,
      `#${i + 10}=IFCCOLOURRGB($,${rgb});`, `#${i + 11}=IFCSURFACESTYLERENDERING(#${i + 10},0.,$,$,$,$,$,$,.NOTDEFINED.);`, `#${i + 12}=IFCSURFACESTYLE('s${g}',.BOTH.,(#${i + 11}));`, `#${i + 13}=IFCSTYLEDITEM(#${i + 4},(#${i + 12}),$);`); }
  return `ISO-10303-21;
HEADER;FILE_DESCRIPTION((''),'2;1');FILE_NAME('a','',(''),(''),'','','');FILE_SCHEMA(('IFC4'));ENDSEC;
DATA;
#1=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#2=IFCUNITASSIGNMENT((#1));
#3=IFCCARTESIANPOINT((0.,0.,0.));
#4=IFCAXIS2PLACEMENT3D(#3,$,$);
#5=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,#4,$);
#6=IFCPROJECT('0000000000000000000101',$,'p',$,$,$,$,(#5),#2);
#7=IFCSITE('0000000000000000000103',$,'s',$,$,#8,$,$,.ELEMENT.,$,$,$,$,$);
#8=IFCLOCALPLACEMENT($,#4);
#9=IFCBUILDING('0000000000000000000104',$,'b',$,$,#8,$,$,.ELEMENT.,$,$,$);
#11=IFCDIRECTION((0.,0.,1.));
#12=IFCDIRECTION((0.,1.,0.));
#50=IFCBUILDINGSTOREY('0000000000000000000105',$,'Level 1',$,$,#8,$,$,.ELEMENT.,0.);
#51=IFCRELAGGREGATES('0000000000000000000106',$,$,$,#6,(#7));
#52=IFCRELAGGREGATES('0000000000000000000107',$,$,$,#7,(#9));
#53=IFCRELAGGREGATES('0000000000000000000108',$,$,$,#9,(#50));
#60=IFCCARTESIANPOINT((0.,0.));
#61=IFCAXIS2PLACEMENT2D(#60,$);
${L.join('\n')}
#54=IFCRELCONTAINEDINSPATIALSTRUCTURE('0000000000000000000110',$,$,$,(${ids.join(',')}),#50);
ENDSEC;
END-ISO-10303-21;`; };
const want = p => { const [, , x, y, z, l, w, h, t] = p, a = t ? w : l, b = t ? l : w; return [x - a / 2, y - b / 2, z, x + a / 2, y + b / 2, z + h]; };
const near = (a, b, t) => !!a && a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t), shift = (b, d) => b.map((v, i) => v + d[i % 3]);
const sleep = ms => new Promise(r => setTimeout(r, ms)), TEXT = ifc([WALL].concat(PARTS)), G1 = gid(1), PIPES = PARTS.map(p => gid(p[1]));
(async () => {
  delete process.env.DBUS_SESSION_BUS_ADDRESS;
  const M = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css' };
  const s = http.createServer((q, r) => { const p = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': M[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise(r => s.listen(0, '127.0.0.1', r));
  let b; try { b = await pw.chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader'] }); } catch (e) { console.log('§W_SERVICE_HELD verdict=INCONCLUSIVE no browser: ' + e.message.split('\n')[0]); process.exit(2); }
  const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 800 } }), p = await c.newPage(), L = []; p.on('console', m => L.push(m.text())); p.on('pageerror', e => L.push('PAGEERROR ' + e.message));
  const URL_ = `http://127.0.0.1:${s.address().port}/modeller/modeller.html`, ready = () => p.waitForFunction(() => window.STRWalkerOutliner && STRWalkerOutliner._openIfcFile && window.Bonsai && Bonsai.oplog, null, { timeout: 60e3 });
  const waitLine = async (re, from, ms) => { const t = Date.now(); while (Date.now() - t < (ms || 60e3)) { const l = L.slice(from).find(x => re.test(x)); if (l) return l; await sleep(100); } return null; };
  const open = async () => { const n = L.length; await p.evaluate(t => { STRWalkerOutliner._openIfcFile(new File([t], 'both.ifc')); }, TEXT); await waitLine(/§OPEN-FIT (building|INCONCLUSIVE|skipped)/, n); await waitLine(/§FILE-SERVICES building=/, n, 20e3); await sleep(500); await p.evaluate(async () => { const r = window.FileServices && FileServices.state().refold; if (r) await r; }); return L.slice(n); };
  // the camera straight above a point, the point at the middle of the canvas: the screen place of a click on it
  const aim = (x, y, z) => p.evaluate(([x, y, z]) => { const c = window.A.camera, k = window.A.controls, r = window.A.renderer.domElement.getBoundingClientRect(); c.up.set(0, 1, 0); c.position.set(x, y, z + 6); k.target.set(x, y, z); k.update(); c.updateMatrixWorld(true); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [x, y, z]);
  // a selection glides the camera to the part for a while: aim until the camera has stayed where it was put (10 looks in a row)
  const still = async (x, y, z) => { let ok = 0, q = null; for (let i = 0; i < 80 && ok < 10; i++) { const at = await p.evaluate(() => window.A.camera.position.toArray()); if (q && Math.hypot(at[0] - x, at[1] - y, at[2] - z - 6) < 1e-3) ok++; else { ok = 0; q = await aim(x, y, z); } await sleep(100); } return ok >= 10 ? q : null; };
  const click = async (x, y, z) => { const q = await still(x, y, z); if (!q) throw new Error('the camera never stayed where the witness put it'); const u = await p.evaluate(q => { const e = document.elementFromPoint(q.x, q.y), R = new THREE.Raycaster(); R.setFromCamera(new THREE.Vector2(0, 0), window.A.camera); const h = R.intersectObjects(Bonsai.group().children.filter(x => x.isMesh && x.visible), false)[0], o = window.FileServices && FileServices.hitBy(R, h ? h.distance : null); return (e ? e.tagName + '#' + e.id : 'none') + ' scene=' + (h ? h.object.userData.featureId : null) + ' file=' + (o ? o.guid.slice(-3) : null) + ' cam=' + window.A.camera.position.toArray().map(v => +v.toFixed(2)) + ' dir=' + R.ray.direction.toArray().map(v => +v.toFixed(3)) + ' ' + window.A.camera.type; }, q); await p.mouse.click(q.x, q.y); return u; };
  const state = () => p.evaluate(P => { const O = Bonsai.oplog, q = O.db ? O.db.exec('SELECT id, gid, output_guid, undone, op_type FROM kernel_ops ORDER BY id') : [], rows = q.length ? q[0].values : [], F = window.FileServices, S = F ? F.state() : { by: {}, held: {} }, g = Bonsai.group();
    const box = fid => { const m = fid != null && Bonsai.meshFor(fid); if (!m) return null; const b = new THREE.Box3().setFromObject(m); return b.min.toArray().concat(b.max.toArray()).map(v => +v.toFixed(4)); }, fid = (window.__arcFidByGuid || {});
    const down = (x, y, lim) => { const r = new THREE.Raycaster(new THREE.Vector3(x, y, 20), new THREE.Vector3(0, 0, -1)), h = F && F.hitBy(r, lim == null ? null : lim); return h ? h.guid : null; };
    return { rows, pipeRows: rows.filter(r => P.includes(r[2])), parts: Object.keys(S.by).sort(), held: S.held || {}, sel: Bonsai._selId == null ? null : Bonsai._selId, fid1: fid[P[0]] == null ? null : fid[P[0]], box1: box(fid[P[0]]), wallFid: fid['0000000000000000001008'], wall: box(fid['0000000000000000001008']),
      meshes1: g.children.filter(o => o.isMesh && fid[P[0]] != null && o.userData.featureId === fid[P[0]]).length, groups: g.parent.children.filter(o => o.name === 'file_services').length, under: { p1: down(0, 0), p2: down(4, 2), wall: down(0, 9), wallLimited: down(0, 9, 17) } }; }, PIPES);
  try {
    await p.goto(URL_, { waitUntil: 'domcontentloaded' }); await ready();
    const L1 = await open(), s0 = await state();
    console.log(`§W_SERVICE_HELD_OPEN ${(L1.find(l => /§FILE-SERVICES building=/.test(l)) || 'no §FILE-SERVICES line').slice(0, 150)} | parts of the file seen=${s0.parts.length} wall fid=${s0.wallFid} rows naming a pipe=${s0.pipeRows.length}`);
    if (s0.parts.length !== 4 || s0.wallFid == null) { fails.push('SETUP'); throw new Error('the file did not open as the witness needs: INCONCLUSIVE for every claim below'); }
    // RED: the hold switched off
    await p.evaluate(() => { FileServices.state().off = true; }); await click(0, 0, 3.2); await sleep(1500); const r0 = await state(); await p.evaluate(() => { FileServices.state().off = false; });
    console.log(`§W_SERVICE_HELD_RED the hold off: rows naming a pipe=${r0.pipeRows.length} selected=${r0.sel} → ${claim('RED', r0.pipeRows.length === 0 && r0.sel == null)}`);
    // SH2: above the wall, where pipe 4 lies inside it
    await click(0, 9, 3); await sleep(1200); const w = await state();
    console.log(`§W_SERVICE_HELD_SH2 the pipe under that ray (no limit)=${w.under.wall === gid(4)} with the wall's distance as limit=${w.under.wallLimited} | click: selected=${w.sel} (wall=${w.wallFid}) rows naming a pipe=${w.pipeRows.length} → ${claim('SH2', w.under.wall === gid(4) && w.under.wallLimited == null && w.sel === w.wallFid && w.pipeRows.length === 0)}`);
    // an edit BEFORE the hold: the wall moved 1 m
    const mv = await p.evaluate(async fid => (await Bonsai.oplog.commit({ op_type: 'GEOM_MOVE', parameters: { parent: fid, dx: 1, dy: 0, dz: 0 } })).id, w.wallFid), wm = await state();
    // SH1: the click on pipe 1
    let n = L.length; const under1 = await click(0, 0, 3.2); const hl = await waitLine(/§SERVICE-HELD guid=/, n, 20e3); await sleep(800); const h = await state(), mine = h.pipeRows.filter(r => r[2] === G1);
    console.log(`§W_SERVICE_HELD_SH1 under the click: ${under1} | ${(hl || 'no §SERVICE-HELD line').slice(0, 170)} | rows naming a pipe=${h.pipeRows.length} group=${mine[0] && mine[0][1]} box=${JSON.stringify(h.box1)} want=${JSON.stringify(want(P1))} file's copy left=${h.parts.includes(G1)} under the old place=${h.under.p1} selected=${h.sel} fid=${h.fid1} → ${claim('SH1', h.pipeRows.length === 1 && mine.length === 1 && mine[0][1] === 'heldseed-both-' + G1 && mine[0][4] === 'GEOM_INSERT' && near(h.box1, want(P1), 1e-3) && !h.parts.includes(G1) && h.parts.length === 3 && h.under.p1 == null && h.fid1 != null && h.sel === h.fid1 && h.meshes1 === 1)}`);
    // SH3: half as long again, and its cost
    const sc = await p.evaluate(async fid => { const r = await Bonsai.oplog.commit({ op_type: 'GEOM_SCALE', parameters: { parent: fid, fx: 1.5, fy: 1, fz: 1 } }); await new Promise(z => setTimeout(z, 300)); const d = await EditDeltaUI.compute(fid); return { id: r.id, d: d && d.d, line: d && d.line, rate: window.RATES && RATES.IfcPipeSegment && RATES.IfcPipeSegment.rate }; }, h.fid1), s3 = await state();
    const len = s3.box1 ? +(s3.box1[3] - s3.box1[0]).toFixed(3) : null, d = sc.d || {}, hand = sc.rate == null ? null : Math.round(sc.rate * 9 + 1e-9) - Math.round(sc.rate * 6 + 1e-9);
    console.log(`§W_SERVICE_HELD_SH3 length ${len} m (6 x 1.5 = 9) | ${String(sc.line).slice(0, 150)} | rate=${sc.rate}/${d.unit} qty ${d.qtyBefore}->${d.qtyAfter} costDelta=${d.costDelta} by hand=${hand} → ${claim('SH3', len === 9 && d.cls === 'IfcPipeSegment' && d.unit === 'M' && Math.abs(d.qtyBefore - 6) < 1e-3 && Math.abs(d.qtyAfter - 9) < 1e-3 && sc.rate > 0 && d.priced && d.costDelta === String(hand) && hand > 0)}`);
    // SH4: undo, undo, undo
    const u = await p.evaluate(async () => { const O = Bonsai.oplog, a = await O.undo(), b = await O.undo(), c = await O.undo(); return [a.undone, b.undone, c.undone]; }), s4 = await state(), held4 = s4.rows.find(r => r[2] === G1);
    console.log(`§W_SERVICE_HELD_SH4 undone in turn=${JSON.stringify(u)} (the stretch=${sc.id}, the wall's move made before the hold=${mv}, then nothing) pipe box=${JSON.stringify(s4.box1)} still held=${held4 && !held4[3]} wall back=${near(s4.wall, want(WALL), 1e-3)} (it was moved: ${near(wm.wall, shift(want(WALL), [1, 0, 0]), 1e-3)}) → ${claim('SH4', u[0] === sc.id && u[1] === mv && u[2] == null && near(s4.box1, want(P1), 1e-3) && held4 && !held4[3] && near(s4.wall, want(WALL), 1e-3) && near(wm.wall, shift(want(WALL), [1, 0, 0]), 1e-3))}`);
    // SH5: the pipe moved 1 m, then the export
    await p.evaluate(async fid => { await Bonsai.oplog.commit({ op_type: 'GEOM_MOVE', parameters: { parent: fid, dx: 0, dy: -1, dz: 0 } }); }, h.fid1); n = L.length;
    const ex = await p.evaluate(async P => { const r = await Bonsai.exportViewerDb(); if (!r || !r.bytes) return null; const d = new SQL.Database(r.bytes), q = d.exec('SELECT m.guid, b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ FROM elements_meta m JOIN element_world_bbox b ON b.guid = m.guid'), out = {}; (q.length ? q[0].values : []).forEach(v => { if (P.includes(v[0])) (out[v[0]] = out[v[0]] || []).push(v.slice(1).map(x => +x.toFixed(3))); }); d.close(); return out; }, PIPES.concat([gid(8)]));
    const carry = (L.slice(n).find(l => /§M3B-CARRY rows=/.test(l)) || '').slice(0, 90), once = ex && PIPES.concat([gid(8)]).every(g => (ex[g] || []).length === 1), at = ex && ex[G1] && ex[G1][0], at2 = ex && ex[gid(2)] && ex[gid(2)][0];
    console.log(`§W_SERVICE_HELD_SH5 ${carry} | each of the 5 parts once=${once} the held pipe's box=${JSON.stringify(at)} (the file's, moved -1 in y) pipe 2's=${JSON.stringify(at2)} (the file's) → ${claim('SH5', !!once && near(at, shift(want(P1), [0, -1, 0]), 2e-3) && near(at2, want(PARTS[1]), 2e-3) && /rows=3 /.test(carry))}`);
    // SH6: the page again, the file again
    await p.evaluate(() => { Bonsai.oplog._save(); }); await sleep(1500); await p.reload({ waitUntil: 'domcontentloaded' }); await ready(); await sleep(1000);
    const L6 = await open(), s6 = await state(), kl = L6.find(l => /§SERVICE-HELD building=both kept=/.test(l)) || 'no kept line';
    console.log(`§W_SERVICE_HELD_SH6 ${kl.slice(0, 120)} | rows=${s6.rows.length} (before the reload ${s4.rows.length + 1}) held pipe meshes=${s6.meshes1} box=${JSON.stringify(s6.box1)} bridge fid=${s6.fid1} (was ${h.fid1}) file's parts seen=${s6.parts.length} its copy among them=${s6.parts.includes(G1)} → ${claim('SH6', /kept=1 shapes=1 newly_registered=1 refused=0/.test(kl) && s6.rows.length === s4.rows.length + 1 && s6.meshes1 === 1 && near(s6.box1, shift(want(P1), [0, -1, 0]), 1e-3) && s6.fid1 === h.fid1 && s6.parts.length === 3 && !s6.parts.includes(G1))}`);
    // SH7: every eye on, a walked discipline and back, then Clear
    const e7 = await p.evaluate(() => { Bonsai.setAllVisible(); FileServices.yieldTo(['PLB']); FileServices.yieldTo([]); return true; }), s7 = await state();
    await p.evaluate(() => document.getElementById('b-clear').onclick()); await sleep(600); const s8 = await state();
    console.log(`§W_SERVICE_HELD_SH7 after all eyes and a walk: a part of the file at the held pipe's old place=${s7.under.p1} (control: pipe 2 is found at its place=${s7.under.p2 === gid(2)}) held meshes=${s7.meshes1} ; after Clear: parts=${s8.parts.length} groups=${s8.groups} → ${claim('SH7', e7 && s7.under.p1 == null && s7.under.p2 === gid(2) && s7.meshes1 === 1 && s8.parts.length === 0 && s8.groups === 0)}`);
    const errs = L.filter(l => /PAGEERROR|§FILE-SERVICES FAIL|§SERVICE-HELD FAIL/.test(l)); if (errs.length) { fails.push('ERRORS'); console.log('§W_SERVICE_HELD page errors: ' + errs.slice(0, 3).join(' | ').slice(0, 500)); }
  } catch (e) { fails.push('RUN'); console.log('§W_SERVICE_HELD FAIL ' + e.message.split('\n')[0]); console.log(L.filter(l => /§SERVICE-HELD|§FILE-SERVICES|PAGEERROR|§OPEN-FIT/.test(l)).slice(-8).join('\n').slice(0, 1500)); }
  await b.close(); s.close(); console.log(`§W_SERVICE_HELD verdict=${fails.includes('SETUP') ? 'INCONCLUSIVE the file did not open as needed' : fails.length ? 'FAIL ' + fails.join(',') : 'PASS'}`); process.exit(fails.length ? 1 : 0);
})();
