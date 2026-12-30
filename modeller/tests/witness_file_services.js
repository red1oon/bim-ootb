#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// PROVES: modeller/file_services.js the opened file's own pipes, ducts and electrical are drawn, and only seen
// ⚠ DO NOT REMOVE — W-FILE-SERVICES. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-FILE-SERVICES. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a file of pipes opened in the Modeller listed every part and drew nothing; a file with walls drew the walls and left its services out.
//   FS1 a wall and three pipes, one turned, two colours: each pipe's box in the scene where the file states it   FS2 none in the edit log, none picked by a ray through it
//   FS3 the Outliner's eye hides one pipe, its triangles only, and shows it again   FS4 the pipes alone: drawn, the view framed on them and the one generic part together (11.5 x 8.6 x 3.2 m), that part seeded
//   FS5 the next building without services and Clear leave none   FS6 a walked discipline hides the file's own of that name, and gives it back
//   FS7 one stray part 750 m up does not shrink the building; a file in undeclared millimetres is still read as such   RED without the module: the wall is there, no pipe
// usage: [PLAYWRIGHT=dir] node modeller/tests/witness_file_services.js      no browser = INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '..', '..'), H = process.env.HOME || '';
const pw = (() => { for (const d of [process.env.PLAYWRIGHT, path.join(ROOT, 'tests/node_modules'), path.join(H, 'bim-ootb/tests/node_modules')].filter(Boolean)) try { return require(path.join(d, 'playwright')); } catch (e) { /* the next place */ } return null; })();
if (!pw) { console.log('§W_FILE_SERVICES verdict=INCONCLUSIVE no browser here'); process.exit(2); }
const fails = [], claim = (n, ok) => { if (!ok) fails.push(n); return ok ? 'PASS' : 'FAIL'; };
// boxes: [class, guid, x, y, z, length along its own x, width, height, turned 90 degrees, colour]
const PIPES = [['IFCPIPESEGMENT', 1, 0, 0, 3, 6, 0.2, 0.2, false, '0.,0.501961,0.'], ['IFCPIPESEGMENT', 2, 4, 2, 3, 3, 0.2, 0.2, true, '0.,0.501961,0.'], ['IFCDUCTSEGMENT', 3, 1, 5, 2, 4, 0.5, 0.4, false, '0.2,0.4,0.8']];
const WALL = [['IFCWALL', 8, 0, 9, 0, 5, 0.2, 3, false, '0.8,0.8,0.8']], PROXY = [['IFCBUILDINGELEMENTPROXY', 9, 8, 8, 0, 1, 1, 1, false, '0.5,0.5,0.5']];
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
const near = (a, b, t) => a && a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t);
(async () => {
  delete process.env.DBUS_SESSION_BUS_ADDRESS;
  const M = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css' };
  const s = http.createServer((q, r) => { const p = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': M[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise(r => s.listen(0, '127.0.0.1', r));
  let b; try { b = await pw.chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader'] }); } catch (e) { console.log('§W_FILE_SERVICES verdict=INCONCLUSIVE no browser: ' + e.message.split('\n')[0]); process.exit(2); }
  const page = async block => { const c = await b.newContext({ serviceWorkers: 'block' }), p = await c.newPage(), L = []; p.on('console', m => L.push(m.text())); p.on('pageerror', e => L.push('PAGEERROR ' + e.message)); if (block) await p.route('**/file_services.js*', r => r.abort());
    await p.goto(`http://127.0.0.1:${s.address().port}/modeller/modeller.html`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.STRWalkerOutliner && STRWalkerOutliner._openIfcFile && window.Bonsai && Bonsai.oplog, null, { timeout: 60e3 });
    const open = async (name, text) => { const n = L.length; await p.evaluate(({ n, t }) => { STRWalkerOutliner._openIfcFile(new File([t], n)); }, { n: name + '.ifc', t: text }); const t = Date.now(); while (Date.now() - t < 60e3 && !L.slice(n).some(x => /§OPEN-FIT (building|INCONCLUSIVE|skipped)/.test(x))) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 400)); return L.slice(n); };
    return { p, L, open, state: () => p.evaluate(() => { const F = window.FileServices, S = F && F.state(), out = {}, g = Bonsai.group(); if (S) Object.keys(S.by).forEach(k => { const e = S.by[k], a = e.mesh.geometry.attributes.position.array, i = e.mesh.geometry.index.array.slice(e.at, e.at + e.ix.length), q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; e.ix.forEach(v => { for (let j = 0; j < 3; j++) { q[j] = Math.min(q[j], a[3 * v + j]); q[j + 3] = Math.max(q[j + 3], a[3 * v + j]); } }); out[k] = { box: q.map(v => +v.toFixed(4)), color: e.mesh.material.color.getHexString(), shown: e.mesh.visible && !i.every(v => v === 0), disc: e.disc }; });
      const seeded = g.children.filter(o => o.isMesh && o.userData.featureId != null).length, groups = g.parent.children.filter(o => o.name === 'file_services').length, rows = Bonsai.oplog.db ? Bonsai.oplog.db.exec('SELECT parameters, output_guid FROM kernel_ops') : []; return { out, seeded, groups, log: JSON.stringify(rows) }; }) }; };
  try {
    const A = await page(false), L1 = await A.open('both', ifc(WALL.concat(PIPES))), x = await A.state(), right = PIPES.filter(p => near((x.out[gid(p[1])] || {}).box, want(p), 1e-3)).length, colours = PIPES.map(p => (x.out[gid(p[1])] || {}).color);
    console.log(`§W_FILE_SERVICES_FS1 ${L1.find(l => /§FILE-SERVICES/.test(l)) || 'no §FILE-SERVICES line'} | in place=${right}/3 colours=${colours} walls=${x.seeded} → ${claim('FS1', right === 3 && colours[0] === '008000' && colours[2] === '3366cc' && x.seeded === 1 && Object.keys(x.out).length === 3)}`);
    const ray = await A.p.evaluate(() => { const r = new THREE.Raycaster(new THREE.Vector3(0, 0, 20), new THREE.Vector3(0, 0, -1)); return r.intersectObjects(Bonsai.group().parent.children, true).filter(h => h.object.userData.fileDisc).length; });
    console.log(`§W_FILE_SERVICES_FS2 log rows naming a pipe=${PIPES.filter(p => x.log.includes(gid(p[1]))).length} (the wall=${x.log.includes(gid(8))}) picked by a ray through one=${ray} → ${claim('FS2', !PIPES.some(p => x.log.includes(gid(p[1]))) && x.log.includes(gid(8)) && ray === 0)}`);
    const eye = await A.p.evaluate(id => { const O = Bonsai.outliner; O._paint(); const find = n => n.id === id ? n : (n.children || []).map(find).find(Boolean); const n = O._categories.filter(c => c.tree).map(c => (O._lastRoots[c.key] || []).map(find).find(Boolean)).find(Boolean); return n ? { hidable: !!n._hidable } : null; }, gid(1));
    await A.p.evaluate(id => Bonsai.outliner._toggleHide(id), gid(1)); const h1 = await A.state(); await A.p.evaluate(id => Bonsai.outliner._toggleHide(id), gid(1)); const h2 = await A.state(), sh = q => PIPES.map(p => q.out[gid(p[1])].shown ? 1 : 0).join('');
    console.log(`§W_FILE_SERVICES_FS3 has an eye=${JSON.stringify(eye)} hidden=${sh(h1)} back=${sh(h2)} → ${claim('FS3', eye && eye.hidable && sh(h1) === '011' && sh(h2) === '111')}`);
    const w = await A.p.evaluate(() => { const F = window.FileServices, vis = () => [...new Set(F.state().root.children.map(m => m.userData.fileDisc + (m.visible ? '+' : '-')))].sort().join(); const a = vis(); F.yieldTo(['PLB']); const b = vis(); Bonsai.setAllVisible(); const c = vis(); F.yieldTo([]); return [a, b, c, vis()]; }), src = fs.readFileSync(path.join(ROOT, 'modeller/modeller.html'), 'utf8'), body = n => { const i = src.indexOf('function ' + n + '('); return src.slice(i, src.indexOf('\n}', i)); }, wired = ['_clearDiscWalk', '_renderDiscWalk'].every(n => /_fileServicesYield\(\)/.test(body(n)));
    console.log(`§W_FILE_SERVICES_FS6 before=${w[0]} pipes walked=${w[1]} all eyes on=${w[2]} walk gone=${w[3]} called by the walk's draw and clear=${wired} → ${claim('FS6', w[0] === 'ACMV+,PLB+' && w[1] === 'ACMV+,PLB-' && w[2] === w[1] && w[3] === w[0] && wired)}`);
    const L2 = await A.open('alone', ifc(PIPES.concat(PROXY))), y = await A.state(), fit = L2.find(l => /§OPEN-FIT building/.test(l)) || '(no final §OPEN-FIT line)';
    console.log(`§W_FILE_SERVICES_FS4 drawn=${Object.keys(y.out).length} seeded=${y.seeded} ${fit.slice(0, 120)} → ${claim('FS4', Object.keys(y.out).length === 3 && y.seeded === 1 && /§OPEN-FIT building=alone size=11\.5x8\.6x3\.2 /.test(fit))}`);
    await A.open('walls', ifc(WALL)); const z = await A.state(); await A.open('both2', ifc(WALL.concat(PIPES))); const z2 = await A.state(); await A.p.evaluate(() => document.getElementById('b-clear').onclick()); await new Promise(r => setTimeout(r, 400)); const z3 = await A.state();
    console.log(`§W_FILE_SERVICES_FS5 a building without: parts=${Object.keys(z.out).length} groups=${z.groups} ; again: ${Object.keys(z2.out).length} in ${z2.groups} ; after Clear: ${Object.keys(z3.out).length} in ${z3.groups} → ${claim('FS5', !Object.keys(z.out).length && z.groups === 0 && Object.keys(z2.out).length === 3 && z2.groups === 1 && !Object.keys(z3.out).length && z3.groups === 0)}`);
    // FS7: 150 pipes in a 60 m row and one 750 m up; and the same row written in millimetres by a file that says metres
    const row = k => Array.from({ length: 150 }, (_, i) => ['IFCPIPESEGMENT', 100 + i, 0.4 * i * k, 0, 3 * k, 0.3 * k, 0.1 * k, 0.1 * k, false, '0.,0.501961,0.']), size = async (n, l) => { await A.open(n, ifc(l)); const q = (await A.state()).out[gid(110)]; return q && [q.box[3] - q.box[0], q.box[4] - q.box[1], q.box[5] - q.box[2]].map(v => +v.toFixed(3)); };
    const nL = A.L.length, stray = await size('stray', row(1).concat([['IFCPIPESEGMENT', 99, 5, 0, 750, 0.3, 0.1, 0.1, false, '0.,0.501961,0.']])), view = (A.L.slice(nL).find(l => /§OPEN-FIT building=stray/.test(l)) || '').match(/size=([\d.]+)x([\d.]+)x([\d.]+)/), mm = await size('mm', row(1000));
    console.log(`§W_FILE_SERVICES_FS7 one part 750 m up: a pipe of the row measures ${stray} ; the first view is ${view && view[3]} m high ; the row in undeclared millimetres: ${mm} → ${claim('FS7', view && +view[3] < 5 && +view[1] > 55 && near(stray, [0.3, 0.1, 0.1], 2e-3) && near(mm, [0.3, 0.1, 0.1], 2e-3))}`);
    const errs = A.L.filter(l => /PAGEERROR|§FILE-SERVICES FAIL/.test(l)); if (errs.length) { fails.push('ERRORS'); console.log('§W_FILE_SERVICES page errors: ' + errs.slice(0, 3).join(' | ').slice(0, 400)); }
    const R = await page(true); await R.open('both', ifc(WALL.concat(PIPES))); const q = await R.state();
    console.log(`§W_FILE_SERVICES_RED without the module: walls=${q.seeded} pipes=${Object.keys(q.out).length} → ${claim('RED', q.seeded === 1 && !Object.keys(q.out).length)}`);
  } catch (e) { fails.push('RUN'); console.log('§W_FILE_SERVICES FAIL ' + e.message.split('\n')[0]); }
  await b.close(); s.close(); console.log(`§W_FILE_SERVICES verdict=${fails.length ? 'FAIL ' + fails.join(',') : 'PASS'}`); process.exit(fails.length ? 1 : 0);
})();
