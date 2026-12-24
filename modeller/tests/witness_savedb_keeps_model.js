#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-SAVEDB-KEEPS. SCOPE: prompts/RVT_LANE.md §MODELLER-SAVE-KEEPS. Read the log after EVERY run; exit 0 is not evidence.
// PROVES: modeller/viewer_db_export.js, modeller/bonsai_ifc.js, modeller/ifc_open_db.js
// ISSUE IT EXPOSES: "Export > Viewer database loses parts of an opened model": the grid, the length unit, types, property sets, tags; every element drawn from the op-log came back with a new GUID and the name "IfcWall 24".
// No browser: node_page.js runs the shipped page scripts. Each file is opened by the Modeller's own IFC door (ifc_open_db.js), seeded, saved, and the saved database is compared with the opened one, row by row.
//   K1 no table missing · K2 every row of every table equal (what is not saved on purpose = the boxes the reader refused, counted) · K3 per class the count · K4 GUID, name, class, storey · K5 property-set rows · K6 grid axes ·
//   K7 length unit stated and equal · K8 every body the opened model had · K10 the skeleton the page places at open is not saved as elements · K9 the saved file opened and saved again is the same model
//   E1 one element moved 0.5 m: its body moves by that, its facts stay, no other row changes · E2 one element deleted: its rows go, no other's · E3 one drawn wall: exactly one element more · E4 one storey renamed: its elements follow
//   RED: the route before the fix (carry:false) must fail K1, K2, K4, K6 and K7; a saved file with one property row, one grid row or one name changed must fail. A claim with nothing to judge prints INCONCLUSIVE.
// usage: node modeller/tests/witness_savedb_keeps_model.js [file.ifc ...]   (default: IFC/SampleHouse_ARC.ifc in millimetres + a grid of 5 axes added to a copy of its text, and IFC/Duplex_ARC.ifc)
//        KEEPS_RESIDENT=Duplex also saves that resident (its meshes are in a second file, from the local cache). A file argument may be private: only counts are printed; KEEPS_LABEL names it.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const MOD = path.join(__dirname, '..'), ROOT = path.join(MOD, '..'), TAG = '§W_SAVEDB_KEEPS';
let fail = 0, inc = 0, pass = 0; const say = s => process.stdout.write(s + '\n');
const check = (id, ok, d) => { if (ok === null) { inc++; say('INCONCLUSIVE ' + id + ' | ' + d); } else { if (ok) pass++; else fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + d); } return ok; };
// one process per file: the page's scripts hold one model
if (!process.env.KEEPS_ONE) {
  const args = process.argv.slice(2), list = args.length ? args : ['@grid', path.join(ROOT, 'IFC/Duplex_ARC.ifc')]; if (process.env.KEEPS_RESIDENT) list.push('@resident:' + process.env.KEEPS_RESIDENT);
  let bad = 0; for (const f of list) { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=4096', __filename, f], { env: Object.assign({}, process.env, { KEEPS_ONE: '1' }), stdio: 'inherit' }); if (r.status !== 0) bad++; }
  say(`${TAG}_VERDICT ${bad ? 'FAIL' : 'PASS'} files=${list.length} failed=${bad}`); process.exit(bad ? 1 : 0);
}
const withGrid = t => { let n = Math.max(...[...t.matchAll(/^#(\d+)\s*=/gm)].map(m => +m[1])); const L = [], e = s => { L.push('#' + (++n) + '=' + s + ';'); return n; };   // the file is in millimetres; the axes are too
  const ax = (tag, a, b) => { const p = e(`IFCCARTESIANPOINT((${a[0]}.,${a[1]}.))`), q = e(`IFCCARTESIANPOINT((${b[0]}.,${b[1]}.))`), l = e(`IFCPOLYLINE((#${p},#${q}))`); return '#' + e(`IFCGRIDAXIS('${tag}',#${l},.T.)`); };
  const U = [ax('A', [0, 0], [0, 6000]), ax('B', [4000, 0], [4000, 6000]), ax('C', [8000, 0], [8000, 6000])], V = [ax('1', [0, 0], [8000, 0]), ax('2', [0, 6000], [8000, 6000])];
  const o = e('IFCCARTESIANPOINT((0.,0.,0.))'), a = e(`IFCAXIS2PLACEMENT3D(#${o},$,$)`), p = e(`IFCLOCALPLACEMENT($,#${a})`); e(`IFCGRID('3GridWitness0000000001',$,'Grid',$,$,#${p},$,(${U}),(${V}),$)`);
  const i = t.lastIndexOf('ENDSEC;'); return t.slice(0, i) + L.join('\n') + '\n' + t.slice(i); };
(async () => {
  const arg = process.argv[2], resident = /^@resident:/.test(arg) ? arg.slice(10) : null, keep = console.log, page = []; console.log = console.error = console.warn = (...a) => { page.push(a.join(' ')); };
  const P = await require('./node_page.js').page({ also: ['viewer_db_export.js'] }), w = globalThis, SQL = w.SQL, O = P.O; let label;
  const all = (db, sql) => { const r = db.exec(sql); return r.length ? r[0].values : []; }, cell = v => v instanceof Uint8Array ? 'blob:' + v.length + ':' + crypto.createHash('md5').update(v).digest('hex') : v;
  const snap = bytes => { const db = new SQL.Database(bytes), T = {}; all(db, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").forEach(([t]) => { const cols = all(db, `PRAGMA table_info("${t}")`).map(c => c[1]).sort();
      T[t] = { cols, rows: all(db, `SELECT ${cols.map(c => '"' + c + '"').join(',')} FROM "${t}"`).map(r => r.map(cell)) }; }); db.close(); return T; };
  const objs = (T, t) => (T[t] ? T[t].rows.map(r => Object.fromEntries(T[t].cols.map((c, i) => [c, r[i]]))) : []);
  const diff = (a, b) => { const o = { missing: [], tables: {} }; Object.keys(a).forEach(t => { if (!b[t]) { o.missing.push(t); return; } if (String(a[t].cols) !== String(b[t].cols)) { o.tables[t] = { lost: a[t].rows.length, extra: b[t].rows.length, cols: 'differ' }; return; }
      const c = new Map(); a[t].rows.forEach(r => { const k = JSON.stringify(r); c.set(k, (c.get(k) || 0) + 1); }); let extra = 0; b[t].rows.forEach(r => { const k = JSON.stringify(r), n = c.get(k) || 0; if (n) { if (n === 1) c.delete(k); else c.set(k, n - 1); } else extra++; });
      let lost = 0; const keys = []; c.forEach((n, k) => { lost += n; if (keys.length < 4000) keys.push(JSON.parse(k)); }); if (lost || extra) o.tables[t] = { lost, extra, keys }; }); return o; };
  const BODY = ['element_transforms', 'element_instances', 'element_world_bbox'], SB = require('../../viewer/standin_box.js');
  const refusedOf = T => { const r = objs(T, 'element_pset_native').filter(x => x.pset === 'RvtElementRecordGeometry' && /^(BodySource|SavedMeshRefusal)$/.test(x.name)).map(x => [x.guid, x.name, x.value]); return r.length ? SB.refusedFromPsets(r).refused : {}; };
  const metaKey = T => new Map(objs(T, 'elements_meta').map(r => [r.guid, r.ifc_class + '|' + r.element_name + '|' + r.storey]));
  const unit = T => { const r = objs(T, 'project_metadata').find(x => x.key === 'length_unit_m'); return r && r.value ? r.value : null; };
  // judge(a, b, split): the claims as values, so the red controls run through the same code
  const judge = (a, b, split) => { const nCut = split ? O._geomOps().filter(o => o.op_type === 'GEOM_CUT').length : 0; let holes = 0;
    if (split && b.elements_meta) { const i = b.elements_meta.cols.indexOf('ifc_class'), rows = b.elements_meta.rows.filter(r => r[i] !== 'IfcOpeningElement'); holes = b.elements_meta.rows.length - rows.length; if (holes === nCut) b = Object.assign({}, b, { elements_meta: { cols: b.elements_meta.cols, rows } }); }   // a resident's holes are GEOM_CUT rows of the session: one element row each
    const own = split ? new Set(objs(a, 'storey_elevation').map(r => r.guid)) : null, heldS = split ? new Set(objs(a, 'spatial_structure').map(r => r.guid)) : null;   // a resident with no spatial_structure: the save states its own storeys under a building, as before
    if (split && a.rel_aggregates && b.rel_aggregates) { const i = b.rel_aggregates.cols.indexOf('child_guid'); b = Object.assign({}, b, { rel_aggregates: { cols: b.rel_aggregates.cols, rows: b.rel_aggregates.rows.filter(r => !(own.has(r[i]) && !heldS.has(r[i]))) } }); }
    const J = {}, d = diff(a, b), ref = refusedOf(a), inst = objs(a, 'element_instances').filter(r => r.geometry_hash != null), nr = inst.filter(r => ref[r.guid]).length;
    J.K1 = [!d.missing.length, 'tables=' + Object.keys(a).length + ' missing=' + (d.missing.join(',') || 0)];
    const bad = Object.keys(d.tables).filter(t => { const x = d.tables[t]; if (x.cols) return true; if (split && (BODY.includes(t) || /^(slide_|rel_material_layer_set)/.test(t) || (t === 'project_metadata' && !x.lost))) return false;   // a building whose meshes are in a second file: the bodies are made again
      if (BODY.includes(t)) return !(x.extra === 0 && x.keys.every(k => ref[k[a[t].cols.indexOf('guid')]])); if (t === 'component_geometries') return !(x.extra === 0 && nr); return true; });
    J.K2 = [!d.missing.length && !bad.length, 'rows=' + Object.values(a).reduce((n, t) => n + t.rows.length, 0) + ' refused boxes not saved=' + nr + ' tables that differ=' + (JSON.stringify(Object.fromEntries(bad.map(t => [t, [d.tables[t].lost, d.tables[t].extra]]))) || 0)];
    const cls = T => { const c = {}; objs(T, 'elements_meta').forEach(r => { c[r.ifc_class] = (c[r.ifc_class] || 0) + 1; }); return c; }, ca = cls(a), cb = cls(b), dc = [...new Set(Object.keys(ca).concat(Object.keys(cb)))].filter(k => ca[k] !== cb[k]);
    J.K3 = [!dc.length, 'opened=' + JSON.stringify(ca) + (dc.length ? ' differ=' + dc.map(k => k + ' ' + (ca[k] || 0) + '->' + (cb[k] || 0)).join(', ') : ' differ=0')];
    const ma = metaKey(a), mb = metaKey(b); let noG = 0, ch = 0; ma.forEach((v, g) => { if (!mb.has(g)) noG++; else if (mb.get(g) !== v) ch++; }); J.K4 = [!noG && !ch && mb.size === ma.size, 'elements=' + ma.size + ' guid lost=' + noG + ' name/class/storey changed=' + ch + ' new=' + [...mb.keys()].filter(g => !ma.has(g)).length];
    const ps = T => ['element_pset_common', 'element_pset_native', 'element_psets'].reduce((n, t) => n + (T[t] ? T[t].rows.length : 0), 0), psBad = d.missing.concat(Object.keys(d.tables)).some(t => /pset/.test(t)); J.K5 = [ps(a) ? !psBad : null, 'rows opened=' + ps(a) + ' saved=' + ps(b)];
    const g = T => (T.ifc_grid_axis ? T.ifc_grid_axis.rows.length : 0); J.K6 = [g(a) ? g(a) === g(b) && !d.tables.ifc_grid_axis : null, 'axes opened=' + g(a) + ' saved=' + g(b)];
    J.K7 = [unit(a) ? unit(a) === unit(b) : null, 'metres per unit opened=' + unit(a) + ' saved=' + unit(b)];
    const hb = new Set(objs(b, 'component_geometries').map(r => r.geometry_hash)), ib = new Set(objs(b, 'element_instances').filter(r => hb.has(r.geometry_hash)).map(r => r.guid)), due = inst.filter(r => !ref[r.guid]); const lost = due.filter(r => !ib.has(r.guid)).length;
    J.K8 = [due.length ? !lost && ![...Object.keys(ref)].some(x => ib.has(x)) : null, 'bodies opened=' + inst.length + ' refused=' + nr + ' lost=' + lost]; return J; };
  const show = (J, at) => Object.keys(J).forEach(k => check(k + ' ' + at, J[k][0], J[k][1]));
  const save = async o => { page.length = 0; const t0 = Date.now(), r = await w.Bonsai.exportViewerDb(Object.assign({ download: false }, o)), ms = Date.now() - t0; page.filter(l => /§VIEWERDB (name|§SAVE|§M3B)|SAVE-OPENED|FAIL/.test(l)).forEach(l => say('  [page] ' + l.slice(0, 900))); return { r, ms, mb: Math.round(process.memoryUsage().rss / 1048576) }; };
  const open = async (bytes, key) => { delete w.__arcFidByGuid; delete w.__arcGuidByFid; w.__dwBuf = bytes; w.__dwName = key; w.__dwGeoBuf = null; await O.setModelKey('mo_ifc_' + key); const bdb = new SQL.Database(bytes);
    await w.ArcEditable.seedArc(bdb, { building: key, registerGeometry: x => w.Bonsai.library.registerRealGeometry(x), commitGroup: (ops, g) => O.commitSeedGroup(ops, g, { verify: false }) }); bdb.close(); await new Promise(r => setTimeout(r, 300)); };
  if (resident) { label = resident; const got = await P.openResident(resident); if (!got) { say(`${TAG} INCONCLUSIVE ${label}: its mesh file is not in the local cache`); process.exit(0); } w.__dwGeoBuf = fs.readFileSync(await P.geoFile(resident)); await new Promise(r => setTimeout(r, 300)); }
  else { const T = await w.Bonsai.ifc.lib(), api = await w.Bonsai.ifc._init(), grid = arg === '@grid', file = grid ? path.join(ROOT, 'IFC/SampleHouse_ARC.ifc') : arg; label = process.env.KEEPS_LABEL || (grid ? 'SampleHouse_grid' : path.basename(arg, '.ifc'));
    const bytes = grid ? new Uint8Array(Buffer.from(withGrid(fs.readFileSync(file, 'latin1')), 'latin1')) : new Uint8Array(fs.readFileSync(file));
    const o = await require('../ifc_open_db.js').open({ WebIFC: T, ifcApi: api, SQL, Core: require('../dxf2bim/ifc_extract_core.js'), bytes, name: 'M', GridRead: require('../../common/ifc_grid_read.js'), GeorefFrame: require('../../common/georef_frame.js'), nativeMaps: JSON.parse(fs.readFileSync(path.join(MOD, 'dxf2bim/native_maps.json'))) });
    const buf = o.db.export(); o.db.close(); await open(buf, 'M'); }
  // the page also places a skeleton (derived girders / columns) at open, with no user action: it must not come back as beams of the model (found by the browser witness on the public sample: 38 beams appeared)
  await O.commitSeedGroup([{ op_type: 'GEOM_INSERT', params: { bbox: [-2, 2, -0.025, 0.025, -0.025, 0.025], placement: { x: 1, y: 1, z: 3, rot: 0 }, ifc_class: 'IfcBeam', provenance: 'derived:str-walk' }, outputGuid: 'strwalk-w-1' }], 'strwalk-w', { verify: false }); await new Promise(r => setTimeout(r, 200));
  const A = snap(w.__dwBuf), nSeed = Object.keys(w.__arcFidByGuid || {}).length; say(`${TAG} ${label} opened: elements=${objs(A, 'elements_meta').length} drawn=${nSeed} tables=${Object.keys(A).length} bytes=${w.__dwBuf.length}`);
  if (!objs(A, 'elements_meta').length) { say(`${TAG} INCONCLUSIVE ${label}: nothing opened`); process.exit(0); }
  const S = await save({}), Bs = snap(S.r.bytes); say(`${TAG} COST ${label} save_ms=${S.ms} rss_mb=${S.mb} bytes=${S.r.bytes.length}`); show(judge(A, Bs, !!resident), label);
  { const l = page.find(x => /§SAVE-OPENED opened=/.test(x)) || '', n = +((/skeletonNotSaved=(\d+)/.exec(l) || [])[1] || 0); check('K10 SKELETON ' + label, n === 1, 'skeleton rows placed by the page, not saved and counted=' + n + ' of 1'); }
  // RED 1: the route before the fix
  const Rr = await save({ carry: false }), JR = judge(A, snap(Rr.r.bytes), !!resident); say(`${TAG} COST ${label} old_route save_ms=${Rr.ms} bytes=${Rr.r.bytes.length}`);
  const must = ['K1', 'K2', 'K4'].concat(A.ifc_grid_axis ? ['K6'] : [], unit(A) ? ['K7'] : []), red = must.filter(k => JR[k][0] === false); Object.keys(JR).forEach(k => say('  [red] ' + k + ' ' + JR[k][0] + ' ' + JR[k][1].slice(0, 260))); check('RED-OLD ' + label, red.length === must.length, 'the old route fails ' + red.join(',') + ' of ' + must.join(','));
  // RED 2: one row changed in a saved file
  const cut = (sql) => { const d = new SQL.Database(S.r.bytes); d.run(sql); const n = d.getRowsModified(), J = judge(A, snap(d.export()), !!resident); d.close(); return n === 1 ? Object.keys(J).filter(k => J[k][0] === false) : null; };
  if (A.element_pset_common && A.element_pset_common.rows.length) { const f = cut('DELETE FROM element_pset_common WHERE rowid=(SELECT min(rowid) FROM element_pset_common)'); check('RED-PSET ' + label, !!f && f.includes('K5'), 'one property row taken out fails ' + f); }
  if (A.ifc_grid_axis) { const f = cut('DELETE FROM ifc_grid_axis WHERE rowid=(SELECT min(rowid) FROM ifc_grid_axis)'); check('RED-GRID ' + label, !!f && f.includes('K6'), 'one axis taken out fails ' + f); }
  { const f = cut("UPDATE elements_meta SET element_name='IfcWall 24' WHERE rowid=(SELECT min(rowid) FROM elements_meta)"); check('RED-NAME ' + label, !!f && f.includes('K4'), 'one name changed fails ' + f); }
  // the edits
  const inst = new Set(objs(A, 'element_instances').map(r => r.guid)), drawn = Object.keys(w.__arcFidByGuid || {}).filter(g => inst.has(g) && !(w.__arcAnchorGuids && w.__arcAnchorGuids.has(g))), fills = new Set(objs(A, 'rel_fills_host').flatMap(r => [r.host_guid, r.filling_guid])), free = drawn.filter(g => !fills.has(g)), box = T => new Map(objs(T, 'element_world_bbox').map(r => [r.guid, r]));
  if (free.length < 2) check('E1-E3 ' + label, null, 'no two drawn elements outside a wall/door pair: drawn=' + drawn.length);
  else {
    const g1 = free[0], g2 = free[1], bA = box(Bs), others = (T, x) => { const o = {}; Object.keys(T).forEach(t => { if (t !== 'component_geometries') o[t] = { cols: T[t].cols, rows: T[t].rows.filter(r => !T[t].cols.some((c, i) => /(^|_)guid$/.test(c) && x.includes(r[i]))) }; }); return o; };
    await O.commitGesture([{ op_type: 'GEOM_MOVE', params: { parent: w.__arcFidByGuid[g1], dx: 0.5, dy: 0, dz: 0 } }]); await new Promise(r => setTimeout(r, 200));
    const E1 = snap((await save({})).r.bytes), p = bA.get(g1), q = box(E1).get(g1), d1 = diff(others(Bs, [g1]), others(E1, [g1])), dx = p && q ? Math.max(Math.abs(q.minX - p.minX - 0.5), Math.abs(q.maxX - p.maxX - 0.5), Math.abs(q.minY - p.minY), Math.abs(q.minZ - p.minZ)) : 9;
    const bad1 = Object.keys(d1.tables).filter(t => !(resident && (BODY.includes(t)))), facts = metaKey(E1).get(g1) === metaKey(A).get(g1), src = objs(E1, 'element_source_shape').some(r => r.guid === g1);
    check('E1 MOVE ' + label, dx < 2e-3 && facts && !src && !d1.missing.length && !bad1.length, 'moved 0.5 m, worst error=' + dx.toExponential(1) + ' m; name, class, storey kept=' + facts + ' old source shape gone=' + !src + '; other elements changed=' + (bad1.map(t => t + JSON.stringify([d1.tables[t].lost, d1.tables[t].extra])).join(',') || 0));
    await O.deleteFeature(w.__arcFidByGuid[g2]); await new Promise(r => setTimeout(r, 200)); const E2 = snap((await save({})).r.bytes), d2 = diff(others(E1, [g2]), others(E2, [g2])), leftRows = Object.keys(E2).filter(t => E2[t].rows.some(r => r.includes(g2))), bad2 = Object.keys(d2.tables).filter(t => !(resident && BODY.includes(t)));
    check('E2 DELETE ' + label, !metaKey(E2).has(g2) && metaKey(E2).size === metaKey(E1).size - 1 && !leftRows.length && !bad2.length, 'elements ' + metaKey(E1).size + ' -> ' + metaKey(E2).size + ' tables still naming it=' + (leftRows.join(',') || 0) + ' other rows changed=' + (bad2.join(',') || 0));
    await O.commitGesture([{ op_type: 'GEOM_EXTRUDE_POLY', params: { profile: { points: [[0, 0], [3, 0], [3, 0.2], [0, 0.2]] }, depth: 2.5 } }]); await new Promise(r => setTimeout(r, 200)); const E3 = snap((await save({})).r.bytes), nw = [...metaKey(E3).keys()].filter(g => !metaKey(E2).has(g)), b3 = nw.length === 1 ? box(E3).get(nw[0]) : null;
    check('E3 NEW ' + label, nw.length === 1 && metaKey(E3).size === metaKey(E2).size + 1 && !!b3 && Math.abs(b3.maxX - b3.minX - 3) < 2e-3 && Math.abs(b3.maxZ - b3.minZ - 2.5) < 2e-3, 'new elements=' + nw.length + (b3 ? ' size ' + (b3.maxX - b3.minX).toFixed(3) + ' x ' + (b3.maxZ - b3.minZ).toFixed(3) + ' m' : ''));
  }
  if (objs(A, 'storey_elevation').length && !resident) {   // E4: a storey renamed; every element of it follows, drawn from the op-log or not
    const st = objs(A, 'storey_elevation').map(r => ({ r, n: objs(A, 'elements_meta').filter(e => e.storey === r.name).length })).sort((x, y) => y.n - x.n)[0], lv = await O.commitGesture([{ op_type: 'GEOM_LEVEL', params: { name: st.r.name, z: st.r.placement_z_m, elevation: st.r.elevation_attr_m, source: { guid: st.r.guid } } }]);
    const key = lv && lv.ids ? lv.ids[0] : lv.id, before = snap((await save({})).r.bytes); await O.commitGesture([{ op_type: 'GEOM_LEVEL_SET', params: { parent: key, path: 'name', value: 'Renamed storey' } }]); const E4 = snap((await save({})).r.bytes);
    const want = objs(before, 'elements_meta').filter(e => e.storey === st.r.name).length, got = objs(E4, 'elements_meta').filter(e => e.storey === 'Renamed storey').length, old = objs(E4, 'elements_meta').filter(e => e.storey === st.r.name).length, se = objs(E4, 'storey_elevation'), d = diff(before, E4), t4 = Object.keys(d.tables).filter(t => !E4[t].cols.includes('storey') && !['storey_elevation', 'spatial_structure'].includes(t));
    check('E4 STOREY ' + label, want > 0 && got === want && !old && se.length === objs(A, 'storey_elevation').length && se.some(r => r.guid === st.r.guid && r.name === 'Renamed storey') && !t4.length && metaKey(before).size === metaKey(E4).size, 'elements on it ' + want + ' -> ' + got + ' left on the old name=' + old + ' storeys=' + se.length + ' other tables changed=' + (t4.join(',') || 0)); }
  // K9: open the first save, save again (resident: from here on its meshes are in the file)
  await open(S.r.bytes, 'M2'); const S2 = await save({}); show({ K9: (() => { const J = judge(Bs, snap(S2.r.bytes), false), f = Object.keys(J).filter(k => J[k][0] === false); return [!f.length, 'the second save differs from the first in ' + (f.map(k => k + ' ' + J[k][1]).join(' ; ').slice(0, 600) || 'nothing') + ' ms=' + S2.ms]; })() }, label);
  say(`${TAG} ${label} ${fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE'} pass=${pass} fail=${fail} inconclusive=${inc}`); console.log = keep; process.exit(fail ? 1 : 0);
})().catch(e => { say(`${TAG} FAIL crashed ${e && e.stack || e}`); process.exit(1); });
