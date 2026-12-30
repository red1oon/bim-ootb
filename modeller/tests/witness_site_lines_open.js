#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SITE-LINES-OPEN. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-SITE-LINES-MODELLER. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a site drawing's lines (kerbs, bays, planting) are drawn in the Viewer and were not read by the Modeller's own open route: there the site stayed empty.
//   SO1 a file written here, through the shipped open route: every line end where the hand sum puts it, in its colour
//   SO2 the same file 500 km away on the map: the lines keep their place beside a body of the same file (one frame, whatever offset the route takes off)
//   SO3 a file without such lines: no table, and every other table row for row as without the reader (an IFC-only building does not change)
//   SO4 the real page (headless): Open draws them once, at the stored places; the next building without lines leaves none; Clear leaves none; the edit log has no row for them
//   RED the route without the reader (as it was) keeps no line: SO1 fails on it
// usage: [NODE_MODULES=dir] [PLAYWRIGHT=dir] node modeller/tests/witness_site_lines_open.js      no browser = SO4 INCONCLUSIVE, said on the verdict line
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '..', '..'), H = process.env.HOME || '';
const NM = [process.env.NODE_MODULES, path.join(ROOT, 'node_modules'), path.join(H, 'bim-compiler/node_modules')].filter(Boolean), pick = (n, more) => { for (const d of (more || []).concat(NM)) try { return require(path.join(d, n)); } catch (e) { /* the next place */ } return null; };
const W = pick('web-ifc'), initSql = pick('sql.js'), Core = require(path.join(ROOT, 'modeller/dxf2bim/ifc_extract_core.js')), Open = require(path.join(ROOT, 'modeller/ifc_open_db.js')), GridRead = require(path.join(ROOT, 'common/ifc_grid_read.js')), CurveRead = require(path.join(ROOT, 'common/ifc_curve_read.js'));
const fails = [], open = [], claim = (n, ok) => { if (!ok) fails.push(n); return ok ? 'PASS' : 'FAIL'; };
if (!W || !initSql) { console.log('§W_SITE_LINES_OPEN verdict=INCONCLUSIVE web-ifc or sql.js is not installed here'); process.exit(2); }
// a closed box 2 x 2 x 2 at the element's own placement and, for a file with lines, a turned site element there: a line of 3 points and a coloured one of 2
const file = (lines, X, Y) => { const f = v => Number.isInteger(v) ? v + '.' : String(v); return `ISO-10303-21;
HEADER;FILE_DESCRIPTION((''),'2;1');FILE_NAME('a','',(''),(''),'','','');FILE_SCHEMA(('IFC4'));ENDSEC;
DATA;
#1=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#2=IFCUNITASSIGNMENT((#1));
#3=IFCCARTESIANPOINT((0.,0.,0.));
#4=IFCAXIS2PLACEMENT3D(#3,$,$);
#5=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,#4,$);
#6=IFCPROJECT('0000000000000000000001',$,'p',$,$,$,$,(#5),#2);
#7=IFCSITE('0000000000000000000003',$,'s',$,$,#8,$,$,.ELEMENT.,$,$,$,$,$);
#8=IFCLOCALPLACEMENT($,#4);
#9=IFCBUILDING('0000000000000000000004',$,'b',$,$,#8,$,$,.ELEMENT.,$,$,$);
#50=IFCBUILDINGSTOREY('0000000000000000000005',$,'Level 1',$,$,#8,$,$,.ELEMENT.,0.);
#51=IFCRELAGGREGATES('0000000000000000000006',$,$,$,#6,(#7));
#52=IFCRELAGGREGATES('0000000000000000000007',$,$,$,#7,(#9));
#53=IFCRELAGGREGATES('0000000000000000000008',$,$,$,#9,(#50));
#10=IFCCARTESIANPOINT((${f(X)},${f(Y)},2.));
#11=IFCDIRECTION((0.,0.,1.));
#12=IFCDIRECTION((0.,1.,0.));
#13=IFCAXIS2PLACEMENT3D(#10,#11,#12);
#14=IFCLOCALPLACEMENT($,#13);
#60=IFCCARTESIANPOINT((0.,0.));
#61=IFCAXIS2PLACEMENT2D(#60,$);
#62=IFCRECTANGLEPROFILEDEF(.AREA.,$,#61,2.,2.);
#63=IFCEXTRUDEDAREASOLID(#62,#4,#11,2.);
#64=IFCSHAPEREPRESENTATION(#5,'Body','SweptSolid',(#63));
#65=IFCPRODUCTDEFINITIONSHAPE($,$,(#64));
#66=IFCCOLUMN('0000000000000000000009',$,'box',$,$,#14,#65,$,$);
${lines ? `#20=IFCCARTESIANPOINTLIST2D(((0.,0.),(10.,0.),(10.,5.)));
#21=IFCINDEXEDPOLYCURVE(#20,(IFCLINEINDEX((1,2)),IFCLINEINDEX((2,3))),.F.);
#22=IFCCARTESIANPOINTLIST2D(((1.,0.),(0.,1.)));
#23=IFCINDEXEDPOLYCURVE(#22,$,.F.);
#25=IFCCOLOURRGB($,1.,0.501961,0.);
#26=IFCCURVESTYLE($,$,$,#25,$);
#27=IFCSTYLEDITEM(#23,(#26),$);
#30=IFCSHAPEREPRESENTATION(#5,'FootPrint','Curve2D',(#21,#23));
#31=IFCPRODUCTDEFINITIONSHAPE($,$,(#30));
#32=IFCGEOGRAPHICELEMENT('0000000000000000000002',$,'site',$,$,#14,#31,$,$);
` : ''}#54=IFCRELCONTAINEDINSPATIALSTRUCTURE('0000000000000000000010',$,$,$,(#66${lines ? ',#32' : ''}),#50);
ENDSEC;
END-ISO-10303-21;`; };
const rows = (db, sql) => { try { const r = db.exec(sql); return r.length ? r[0].values : []; } catch (e) { return null; } };
const ends = v => { const f = new Float32Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)); return Array.from(f); };
const near = (a, b, t) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t || (Number.isNaN(v) && Number.isNaN(b[i])));
// (u, v) in the element's own frame stands at (X - v, Y + u, 2): its x runs along the model's y
const want = (X, Y) => ({ '0,0,0': [X, Y, 2, X, Y + 10, 2, X - 5, Y + 10, 2], '255,128,0': [X, Y + 1, 2, X - 1, Y, 2] });
const dump = db => { const o = {}; (rows(db, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY 1") || []).forEach(([t]) => { o[t] = JSON.stringify(rows(db, `SELECT * FROM "${t}"`)).replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'T'); }); return o; };
(async () => {
  const SQL = await initSql(), api = new W.IfcAPI(); await api.Init(); if (api.SetLogLevel) api.SetLogLevel(6);
  const run = async (text, reader) => { const logs = [], r = await Open.open({ WebIFC: W, ifcApi: api, SQL, Core, GridRead, CurveRead: reader, bytes: new TextEncoder().encode(text), name: 'site', log: s => logs.push(String(s)) }); return { db: r.db, off: r.georefOffset, line: logs.filter(l => /§IFC-CURVES/.test(l)).join(' | ') }; };
  const got = db => Object.fromEntries((rows(db, 'SELECT rgb, xyz FROM element_curves') || []).map(([c, v]) => [c, ends(v)])), centre = db => rows(db, "SELECT center_x, center_y, center_z FROM element_transforms WHERE guid='0000000000000000000009'")[0];
  const a = await run(file(true, 100, 50), CurveRead), g = got(a.db), w = want(100, 50), right = x => Object.keys(w).every(k => x[k] && near(x[k], w[k], 1e-4)) && Object.keys(x).length === 2;
  console.log(`§W_SITE_LINES_OPEN_SO1 ${a.line} black=${g['0,0,0']} orange=${g['255,128,0']} → ${claim('SO1', right(g))}`);
  const red = await run(file(true, 100, 50), { read: () => ({ elements: 0, curves: 0, points: 0, skipped: 0, rows: [] }), line: () => '§IFC-CURVES red', DDL: '' });
  console.log(`§W_SITE_LINES_OPEN_RED the route that keeps no line: table=${rows(red.db, 'SELECT 1 FROM element_curves') ? 'there' : 'none'} → ${claim('RED', !right(got(red.db)))}`);
  const far = await run(file(true, 500100, 400050), CurveRead), c0 = centre(a.db), c1 = centre(far.db), fg = got(far.db)['0,0,0'] || [], rel = (v, c) => v.map((x, i) => x - c[i % 3]);
  console.log(`§W_SITE_LINES_OPEN_SO2 500 km away: offset=${far.off} box=${c1} first=${fg.slice(0, 3)} against the box=${rel(fg, c1).slice(0, 3).map(x => x.toFixed(3))} (near the origin ${rel(g['0,0,0'], c0).slice(0, 3).map(x => x.toFixed(3))}) → ${claim('SO2', near(rel(fg, c1), rel(g['0,0,0'], c0), 0.05))}`);
  const n1 = await run(file(false, 100, 50), CurveRead), n0 = await run(file(false, 100, 50), { read: () => ({ elements: 0, curves: 0, points: 0, skipped: 0, rows: [] }), line: () => '', DDL: '' }), d1 = dump(n1.db), d0 = dump(n0.db), diff = [...new Set([...Object.keys(d1), ...Object.keys(d0)])].filter(t => d1[t] !== d0[t]);
  console.log(`§W_SITE_LINES_OPEN_SO3 no such lines: tables=${Object.keys(d1).length} differing=${diff.length ? diff : 'none'} element_curves=${'element_curves' in d1 ? 'there' : 'none'} → ${claim('SO3', !diff.length && !('element_curves' in d1) && Object.keys(d1).length > 5)}`);
  const pw = pick('playwright', [process.env.PLAYWRIGHT, path.join(ROOT, 'tests/node_modules'), path.join(H, 'bim-ootb/tests/node_modules')].filter(Boolean));
  if (!pw) open.push('SO4'); else {
    delete process.env.DBUS_SESSION_BUS_ADDRESS;
    const M = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css' }, F = { 'with.ifc': file(true, 100, 50), 'without.ifc': file(false, 100, 50) };
    const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, path.normalize(u)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': M[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise(r => s.listen(0, '127.0.0.1', r));
    let b = null;
    try {
      b = await pw.chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader'] }); const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage(), L = []; p.on('console', m => { if (/§SITE|§IFC-CURVES|§ARC-SEED-WIRE/.test(m.text())) L.push(m.text().slice(0, 200)); });
      await p.goto(`http://127.0.0.1:${s.address().port}/modeller/modeller.html`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.STRWalkerOutliner && STRWalkerOutliner._openIfcFile && window.Bonsai && Bonsai.oplog && Bonsai.oplog.db, null, { timeout: 60e3 });
      const drawn = () => p.evaluate(() => { const g = Bonsai.group(), S = g && g.parent, out = []; let n = 0; S && S.children.forEach(c => { if (c.name === 'site_lines') { n++; c.children.forEach(l => out.push([l.userData.rgb, Array.from(l.geometry.attributes.position.array).map(v => +v.toFixed(3))])); } }); const q = Bonsai.oplog.db.exec("SELECT COUNT(*) FROM kernel_ops WHERE COALESCE(parameters, '') LIKE '%0000000000000000000002%'"); const bl = S && S.children.filter(c => c.name === 'site_lines').flatMap(c => c.children).find(l => l.userData.rgb === '0,0,0'); return { n, out, seen: bl ? bl.material.color.getHexString() : null, log: q[0].values[0][0] }; });
      const go = async (name, seeds) => { const n = L.filter(x => /§ARC-SEED-WIRE/.test(x)).length; await p.evaluate(({ n, t }) => { STRWalkerOutliner._openIfcFile(new File([t], n)); }, { n: name, t: F[name] }); const t = Date.now(); while (Date.now() - t < 60e3 && L.filter(x => /§ARC-SEED-WIRE/.test(x)).length <= n) await new Promise(r => setTimeout(r, 200)); await new Promise(r => setTimeout(r, 800)); return drawn(); };
      const x = await go('with.ifc'), black = (x.out.find(o => o[0] === '0,0,0') || [, []])[1], y = await go('without.ifc'), z = await go('with.ifc'); await p.evaluate(() => document.getElementById('b-clear').onclick()); await new Promise(r => setTimeout(r, 500)); const c = await drawn();
      console.log(`§W_SITE_LINES_OPEN_SO4 page: groups=${x.n} colours=${x.out.map(o => o[0]).join(' and ')} black shown as ${x.seen} black=${black} ; then a building without: ${y.n} ; again: ${z.n} ; after Clear: ${c.n} ; edit log rows naming it: ${x.log} ; ${L.filter(l => /§SITE-LINES-OPEN/.test(l))[0] || 'no §SITE-LINES-OPEN line'} → ${claim('SO4', x.n === 1 && x.out.length === 2 && x.seen === 'c8ccd4' && near(black, [100, 50, 2, 100, 60, 2, 100, 60, 2, 95, 60, 2], 2e-3) && y.n === 0 && z.n === 1 && c.n === 0 && x.log === 0)}`);
    } catch (e) { console.log('§W_SITE_LINES_OPEN_SO4 ' + (b ? 'FAIL ' : 'INCONCLUSIVE no browser: ') + e.message.split('\n')[0]); if (b) fails.push('SO4'); else open.push('SO4'); }
    if (b) await b.close(); s.close();
  }
  console.log(`§W_SITE_LINES_OPEN verdict=${fails.length ? 'FAIL ' + fails.join(',') : open.length ? 'INCONCLUSIVE ' + open.join(',') + ' not run' : 'PASS'}`); process.exit(fails.length ? 1 : open.length ? 2 : 0);
})();
