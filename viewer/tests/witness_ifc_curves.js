#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-IFC-CURVES. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-IMPORT-DRAW (import side). Read the § log after EVERY run.
// ISSUE IT EXPOSES: a site drawing's lines are IFC curves, which the import dropped (it keeps triangles only). Are they read, where they stand, in their colours?
//   CV1 a small IFC written here: a placed, turned IfcGeographicElement with a line, a three-point arc and a coloured set: every point where the hand sum puts it
//   CV2 a file with no such element, and the same curves on another class: nothing read (an IFC-only building does not change)
//   CV6 the rows go the whole way: worker, import.js (which builds the meta of several files anew: it dropped them once, 2026-12-30), builder: a row in is a row in the table, byte for byte
//   CV3 a curve of a kind not read is counted, not guessed   CV4 the offset and the unit are applied   CV5 (IFC= a reader-made file) curves read = the count the element states
// usage: [IFC=/path.ifc] node viewer/tests/witness_ifc_curves.js
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..'), C = require(path.join(ROOT, 'common/ifc_curve_read.js'));
const NM = [process.env.NODE_MODULES, path.join(ROOT, 'node_modules'), path.join(process.env.HOME || '', 'bim-compiler/node_modules')].filter(Boolean);
const W = (() => { for (const d of NM) try { return require(path.join(d, 'web-ifc')); } catch (e) { /* the next place */ } return null; })();
const fails = [], claim = (n, ok) => { if (!ok) fails.push(n); return ok ? 'PASS' : 'FAIL'; };
if (!W) { console.log('§W_IFC_CURVES INCONCLUSIVE web-ifc is not installed here'); process.exit(0); }
const file = (cls, extra, unit) => `ISO-10303-21;
HEADER;FILE_DESCRIPTION((''),'2;1');FILE_NAME('a','',(''),(''),'','','');FILE_SCHEMA(('IFC4'));ENDSEC;
DATA;
#1=IFCSIUNIT(*,.LENGTHUNIT.,${unit},.METRE.);
#2=IFCUNITASSIGNMENT((#1));
#3=IFCCARTESIANPOINT((0.,0.,0.));
#4=IFCAXIS2PLACEMENT3D(#3,$,$);
#5=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,#4,$);
#6=IFCPROJECT('0000000000000000000001',$,'p',$,$,$,$,(#5),#2);
#10=IFCCARTESIANPOINT((100.,50.,2.));
#11=IFCDIRECTION((0.,0.,1.));
#12=IFCDIRECTION((0.,1.,0.));
#13=IFCAXIS2PLACEMENT3D(#10,#11,#12);
#14=IFCLOCALPLACEMENT($,#13);
#20=IFCCARTESIANPOINTLIST2D(((0.,0.),(10.,0.),(10.,5.)));
#21=IFCINDEXEDPOLYCURVE(#20,(IFCLINEINDEX((1,2)),IFCLINEINDEX((2,3))),.F.);
#22=IFCCARTESIANPOINTLIST2D(((1.,0.),(0.,1.),(-1.,0.)));
#23=IFCINDEXEDPOLYCURVE(#22,(IFCARCINDEX((1,2,3))),.F.);
#24=IFCGEOMETRICSET((#21,#23${extra ? ',#40' : ''}));
#25=IFCCOLOURRGB($,1.,0.501961,0.);
#26=IFCCURVESTYLE($,$,$,#25,$);
#27=IFCSTYLEDITEM(#24,(#26),$);
#40=IFCCIRCLE(#41,3.);
#41=IFCAXIS2PLACEMENT2D(#42,$);
#42=IFCCARTESIANPOINT((0.,0.));
#30=IFCSHAPEREPRESENTATION(#5,'FootPrint','GeometricSet',(#24));
#31=IFCPRODUCTDEFINITIONSHAPE($,$,(#30));
#32=${cls}('0000000000000000000002',$,'site',$,$,#14,#31,$,$);
ENDSEC;
END-ISO-10303-21;`;
(async () => {
  const api = new W.IfcAPI(); await api.Init(); if (api.SetLogLevel) api.SetLogLevel(6);
  const run = (text, opts) => { const id = api.OpenModel(typeof text === 'string' ? new TextEncoder().encode(text) : text); const r = C.read(api, id, W, opts); return { r, id }; };
  const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-4 || (Number.isNaN(v) && Number.isNaN(b[i])));
  const M = { lengthScale: 1, offset: [0, 0, 0] };
  let { r } = run(file('IFCGEOGRAPHICELEMENT', false, '$'), M), v = r.rows[0] ? Array.from(r.rows[0].xyz) : [];
  // the element's x runs along the model's y and its y along minus x: (u, v) stands at (100 - v, 50 + u, 2)
  const line = [100, 50, 2, 100, 60, 2, 95, 60, 2], arcPts = []; for (let i = 13; i < v.length / 3; i++) arcPts.push(v.slice(3 * i, 3 * i + 3));
  const rest = v.slice(12), onCircle = []; for (let i = 0; i < rest.length; i += 3) onCircle.push(Math.hypot(rest[i] - 100, rest[i + 1] - 50));
  console.log(`§W_IFC_CURVES_CV1 ${C.line('witness', r)} rgb=${r.rows[0] && r.rows[0].rgb} line=${v.slice(0, 9)} arc_points=${onCircle.length} their_radius=${Math.min(...onCircle).toFixed(6)}..${Math.max(...onCircle).toFixed(6)} arc_ends=${rest.slice(0, 3)} | ${rest.slice(-3)} → ${claim('CV1', r.curves === 2 && r.rows.length === 1 && r.rows[0].rgb === '255,128,0' && near(v.slice(0, 9), line) && onCircle.length > 6 && onCircle.every(d => Math.abs(d - 1) < 1e-4) && near(rest.slice(0, 3), [100, 51, 2]) && near(rest.slice(-3), [100, 49, 2]) && rest.some((x, i) => i % 3 === 0 && Math.abs(x - 99) < 1e-4))}`);
  const other = run(file('IFCBUILDINGELEMENTPROXY', false, '$'), M).r;
  console.log(`§W_IFC_CURVES_CV2 the same curves on another class: curves=${other.curves} rows=${other.rows.length} not_read=${other.skipped} → ${claim('CV2', other.curves === 0 && !other.rows.length && !other.skipped)}`);
  const ex = run(file('IFCGEOGRAPHICELEMENT', true, '$'), M).r;
  console.log(`§W_IFC_CURVES_CV3 a circle beside them: curves=${ex.curves} not_read=${ex.skipped} → ${claim('CV3', ex.curves === 2 && ex.skipped === 1)}`);
  const mm = run(file('IFCGEOGRAPHICELEMENT', false, '.MILLI.'), { lengthScale: .001, offset: [1, 0, 0] }).r, m0 = Array.from(mm.rows[0].xyz).slice(0, 3), none = run(file('IFCGEOGRAPHICELEMENT', false, '$'), { lengthScale: null }).r;
  console.log(`§W_IFC_CURVES_CV4 millimetres, 1 m taken off x: first point=${m0} ; no unit stated: curves=${none.curves} not_read=${none.skipped} → ${claim('CV4', near(m0, [-0.9, 0.05, 0.002]) && none.curves === 0 && none.skipped === 2)}`);
  {
    const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), links = { worker: /elementCurves: _curveRows/.test(src('viewer/import_worker.js')), merged: /allElementCurves\.concat\(result\.meta\.elementCurves\)/.test(src('viewer/import.js')), handed_on: /elementCurves: allElementCurves/.test(src('viewer/import.js')) };
    let stored = 'sql.js not installed'; const b = src('viewer/import_db_builder.js'), i = b.indexOf('if (data.meta && data.meta.elementCurves'), j = b.indexOf("console.log('§IFC-CURVES_TABLE", i), block = b.slice(i, b.indexOf('}', j) + 1);
    let init = null; for (const d of NM) try { init = require(path.join(d, 'sql.js')); break; } catch (e) { /* next */ }
    if (init) { const db = new (await init()).Database(); new Function('data', 'db', block)({ meta: { elementCurves: r.rows } }, db); const q = db.exec('SELECT guid, rgb, lines, xyz FROM element_curves')[0].values[0]; stored = q[0] === r.rows[0].guid && q[2] === 2 && Buffer.compare(Buffer.from(q[3]), Buffer.from(r.rows[0].xyz.buffer)) === 0; }
    console.log(`§W_IFC_CURVES_CV6 ${JSON.stringify(links)} the builder's own block stores the row byte for byte=${stored} → ${claim('CV6', Object.values(links).every(Boolean) && stored === true)}`);
  }
  if (!process.env.IFC) console.log('§W_IFC_CURVES_CV5 INCONCLUSIVE no IFC= given (a reader-made file was not read)');
  else {
    const b = fs.readFileSync(process.env.IFC), t0 = Date.now(), { r: q, id } = run(new Uint8Array(b), M), T = b.toString('latin1'), said = [...T.matchAll(/IFCPROPERTYSINGLEVALUE\('(?:Curves|HatchStrokes)',\$,IFCINTEGER\((\d+)\)/g)].reduce((s, m) => s + +m[1], 0), ms = Date.now() - t0;
    const f = q.rows.flatMap(x => { const o = []; for (let i = 0; i < x.xyz.length; i += 3) if (!Number.isNaN(x.xyz[i])) o.push([x.xyz[i], x.xyz[i + 1], x.xyz[i + 2]]); return o; }), ext = k => f.reduce((a, p) => [Math.min(a[0], p[k]), Math.max(a[1], p[k])], [1e9, -1e9]).map(x => +x.toFixed(2));
    console.log(`§W_IFC_CURVES_CV5 ${C.line('file', q)} stated_by_the_element=${said} colours=${q.rows.length} x=${ext(0)} y=${ext(1)} z=${ext(2)} ms=${ms} → ${claim('CV5', said > 0 && q.curves === said && q.skipped === 0)}`); api.CloseModel(id);
  }
  console.log(`§W_IFC_CURVES verdict=${fails.length ? 'FAIL ' + fails.join(',') : 'PASS'}${process.env.IFC ? '' : ' (partial; CV5 not run)'}`); process.exit(fails.length ? 1 : 0);
})();
