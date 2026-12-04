// ⚠ DO NOT REMOVE — WITNESS W-COST-MESHAREA (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §"Cost m² from the meshes"). READ viewer/tests/witness_cost_mesh_area.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "slabs are priced per m², and _selectionPriced took the m² from the bounding box (largest × second-largest bbox extent) →
//   HHS slabs 25,600.3 m² vs 10,556.4 m² of real plan area (2.43× high, an L-shaped slab's rectangle). The m² of an IfcSlab is now the mesh plan area when every
//   element of the row has a closed, consistently wound, not-folded mesh (basis 'mesh'), and the bbox expression unchanged otherwise (basis 'bbox')".
// Real DBs: buildings/HHS_Office_Federated_extracted.db (+ modeller/SampleCastle_extracted.db: real open and folded slabs). Truth = an INDEPENDENT area written HERE
//   (own AABB, own weld + edge-use closure, per-triangle 2-D shoelace in the plane of the two larger extents, positive half; plus V/t = signed-tetra volume ÷ the
//   thin extent as a second formula) — viewer/mesh_volume.js is NOT used for truth.
//   A1 HHS slabs Σ planAreaOf == independent (10,556 ± 1), and == V/t (prismatic slabs)
//   A2 the REAL _selectionPriced (nf_highlight_cost.js run in a vm over the real DB, captured from its FindErpPush.create injection): IfcSlab rows basis 'mesh', Σ qty == A1;
//      row shape = the old fields + basis; with BimMeshVolume absent every row is basis 'bbox' and Σ qty == the bbox SQL (the before figure)
//   A3 IfcWallStandardCase (not on the mesh list) keeps the bbox qty exactly (== the bbox SQL restated here), basis 'bbox'
//   A4 an open-mesh slab (SampleCastle, independent closure check) → its row basis 'bbox', qty == its bbox expression; with a closed slab of the same row → still 'bbox' (all-or-nothing)
//   A5 unit plate 1 × 1 × 0.1 (8 vertices, 12 triangles) → planAreaOf 1.0, closed; one triangle removed → closed false
//   A6 folded gate: a closed SampleCastle slab whose independent area > its rect × 1.001 → deriveArea per = null, its row basis 'bbox'
//   RED CONTROL MUT: planAreaOf summing |n[axis]| over ALL faces (top + bottom) → A1 must FAIL, else the verdict is INCONCLUSIVE (the folded gate refuses most slabs);
//   MUT2 the same with the folded gate off → A1 must FAIL at ≈ 2× (the compare itself catches it).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const MSRC = fs.readFileSync(path.join(ROOT, 'viewer/mesh_volume.js'), 'utf8');
const NSRC = fs.readFileSync(path.join(ROOT, 'viewer/nf_highlight_cost.js'), 'utf8');
const RSRC = fs.readFileSync(path.join(ROOT, 'viewer/rates.js'), 'utf8'), PSRC = fs.readFileSync(path.join(ROOT, 'viewer/provisional_totals.js'), 'utf8');
const TA = { Map, Set, Float32Array, Uint32Array, Int32Array, Uint8Array };
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, Object.assign({ module: m, exports: m.exports, console }, TA)); return m.exports; };
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };
const AREA = "MAX(t.bbox_x,t.bbox_y,t.bbox_z) * CASE WHEN t.bbox_x>=t.bbox_y AND t.bbox_x>=t.bbox_z THEN MAX(t.bbox_y,t.bbox_z) WHEN t.bbox_y>=t.bbox_x AND t.bbox_y>=t.bbox_z THEN MAX(t.bbox_x,t.bbox_z) ELSE MAX(t.bbox_x,t.bbox_y) END";

// ── independent truth: one mesh → { area, vt, rect, closed } ──
function truthMesh(vb, fb) {
  const v = new Float32Array(new Uint8Array(vb).buffer), f = new Uint32Array(new Uint8Array(fb).buffer), nv = v.length / 3;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], v[i + a]); hi[a] = Math.max(hi[a], v[i + a]); }
  const ext = [0, 1, 2].map(a => hi[a] - lo[a]);
  let k = 0; for (let a = 1; a < 3; a++) if (ext[a] < ext[k]) k = a;
  const [p, q] = [0, 1, 2].filter(a => a !== k);   // sorted order (not cyclic): the sign may flip, the positive half of a closed mesh is the same
  const key = i => v[3 * i].toFixed(5) + '|' + v[3 * i + 1].toFixed(5) + '|' + v[3 * i + 2].toFixed(5);
  const wid = {}, m = []; let next = 0;
  for (let i = 0; i < nv; i++) { const s = key(i); if (!(s in wid)) wid[s] = next++; m.push(wid[s]); }
  const und = {}, dir = {}; let pos = 0, neg = 0, six = 0;
  for (let t = 0; t < f.length; t += 3) {
    const P = [0, 1, 2].map(j => [v[3 * f[t + j]], v[3 * f[t + j] + 1], v[3 * f[t + j] + 2]]);
    const sh = ((P[1][p] - P[0][p]) * (P[2][q] - P[0][q]) - (P[2][p] - P[0][p]) * (P[1][q] - P[0][q])) / 2;   // 2-D shoelace of the projected triangle
    if (sh > 0) pos += sh; else neg -= sh;
    const [a, b, c] = P; six += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    const W = [m[f[t]], m[f[t + 1]], m[f[t + 2]]];
    for (let e = 0; e < 3; e++) { const x = W[e], y = W[(e + 1) % 3]; if (x === y) continue; const s = Math.min(x, y) + '-' + Math.max(x, y); und[s] = (und[s] || 0) + 1; dir[x + '>' + y] = (dir[x + '>' + y] || 0) + 1; }
  }
  const closed = Object.keys(und).length > 0 && Object.values(und).every(n => n === 2) && Object.values(dir).every(n => n === 1);
  return { area: pos, neg, vt: Math.abs(six) / 6 / ext[k], rect: ext[p] * ext[q], closed };
}
function truthClass(db, where, params) {
  const r = db.exec('SELECT m.guid, g.vertices, g.faces, ' + AREA + ' FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid LEFT JOIN element_instances i ON i.guid = m.guid ' +
    'LEFT JOIN component_geometries g ON g.geometry_hash = i.geometry_hash WHERE t.bbox_x IS NOT NULL AND t.bbox_x > 0 AND ' + where, params || []);
  return (r[0] ? r[0].values : []).map(([guid, vb, fb, bbox]) => Object.assign({ guid, bbox }, vb && fb && vb.length >= 36 && fb.length >= 12 ? truthMesh(vb, fb) : { missing: true }));
}

// ── the REAL _selectionPriced: nf_highlight_cost.js in a vm with a stub A over the real DB; _selectionPriced captured from the FindErpPush.create injection ──
function harness(db, bld, MVsrc) {
  const ctx = Object.assign({ console: { log() {}, warn() {} } }, TA); ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(RSRC, ctx); vm.runInContext(PSRC, ctx);
  if (MVsrc) vm.runInContext(MVsrc, ctx);   // absent → BimMeshVolume undefined (the before path)
  let deps = null; ctx.FindErpPush = { create(d) { deps = d; return {}; } };
  vm.runInContext(NSRC, ctx);
  const A = { db, activeBuilding: bld, dbQuery(s, p) { const r = db.exec(s, p || []); return r.length ? r[0].values : []; } };
  const g = ctx.__navigateFindParts.highlight_cost({}, A, {}, () => null); g.next(); g.next();
  return { priced: deps.selectionPriced, RATES: ctx.RATES, BMV: ctx.BimMeshVolume };
}
const bboxRows = (db, guids) => {   // the old _selectionPriced SQL, restated (no provisional rows in these DBs: checked in T0)
  const out = {};
  for (let i = 0; i < guids.length; i += 900) {
    const ch = guids.slice(i, i + 900), r = db.exec("SELECT m.discipline, m.ifc_class, m.storey, COUNT(*), SUM(" + AREA + ") FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.guid IN (" + ch.map(() => '?').join(',') + ") AND t.bbox_x IS NOT NULL AND t.bbox_x>0 GROUP BY 1,2,3", ch);
    (r[0] ? r[0].values : []).forEach(x => { const k = (x[0] || '_') + '|' + (x[1] || '_') + '|' + (x[2] || '_'), o = out[k] || (out[k] = { n: 0, area: 0 }); o.n += x[3]; o.area += x[4]; });
  }
  return out;
};
const key = r => r.disc + '|' + r.cls + '|' + r.storey;
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

(async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db')));
  const cas = new SQL.Database(fs.readFileSync(path.join(ROOT, 'modeller/SampleCastle_extracted.db')));
  const exec = (s, p) => db.exec(s, p || []);
  const MV = load(MSRC);
  const provN = d => { try { return d.exec("SELECT COUNT(*) FROM element_pset_common WHERE pset='BIMOOTB_Walk' AND name='Provisional' AND value='TRUE'")[0].values[0][0]; } catch (e) { return 0; } };
  ok('T0', provN(db) === 0 && provN(cas) === 0, `truth precondition: provisional rows HHS ${provN(db)} · SampleCastle ${provN(cas)} (the restated bbox SQL has no ProvTotals filter)`);

  // A1
  const slabs = truthClass(db, "m.ifc_class = 'IfcSlab'");
  const tA = sum(slabs.filter(s => s.closed), s => s.area), tVt = sum(slabs.filter(s => s.closed), s => s.vt), tB = sum(slabs, s => s.bbox);
  const a1 = (mv) => { const d = mv.deriveArea(exec, "SELECT guid FROM elements_meta WHERE ifc_class = 'IfcSlab'", []);
    return { d, good: d.n === 83 && d.closed === 83 && slabs.every(s => s.closed) && Math.abs(d.area - tA) <= 1 && Math.abs(tA - 10556.4) <= 1 }; };
  { const { d, good } = a1(MV);
    ok('A1', good && Math.abs(tVt - tA) <= 1, `HHS slabs: deriveArea ${d.area.toFixed(2)} m² (${d.closed}/${d.n} usable, open ${d.open}, folded ${d.folded}, missing ${d.missing}) vs independent shoelace ${tA.toFixed(2)} m² · V/t ${tVt.toFixed(2)} m² · bbox ${tB.toFixed(2)} m² (${(tB / tA).toFixed(2)}×)`);
    const worst = slabs.slice().sort((x, y) => (y.bbox - y.area) - (x.bbox - x.area))[0];
    console.log(`   worst slab ${worst.guid}: mesh ${worst.area.toFixed(1)} m² vs bbox ${worst.bbox.toFixed(1)} m²`); }

  // A2 the real _selectionPriced, before (module absent) and after
  const all = db.exec('SELECT guid FROM elements_meta')[0].values.map(v => v[0]), set = new Set(all), B = bboxRows(db, all);
  const after = harness(db, 'HHS', MSRC), before = harness(db, 'HHS', null);
  const t0 = Date.now(), pa = after.priced(set), ms1 = Date.now() - t0, t1 = Date.now(); after.priced(set); const ms2 = Date.now() - t1;
  const pb = before.priced(set);
  const SHAPE = 'disc,cls,storey,count,unit,qty,rate,cost,basis';
  { const sa = pa.rows.filter(r => r.cls === 'IfcSlab'), sb = pb.rows.filter(r => r.cls === 'IfcSlab'), rate = after.RATES.IfcSlab.rate;
    const qa = sum(sa, r => r.qty), qb = sum(sb, r => r.qty), bSql = sum(Object.keys(B).filter(k => k.split('|')[1] === 'IfcSlab'), k => B[k].area);
    const shape = pa.rows.every(r => Object.keys(r).join(',') === SHAPE) && pb.rows.every(r => Object.keys(r).join(',') === SHAPE);
    const sameRows = pa.rows.length === pb.rows.length && pa.elements === pb.elements && pa.rows.every(r => { const o = pb.rows.find(x => key(x) === key(r)); return o && o.count === r.count && o.unit === r.unit && o.rate === r.rate && (r.cls === 'IfcSlab' || o.qty === r.qty); });
    ok('A2', !!after.BMV && sa.length > 0 && sa.every(r => r.basis === 'mesh' && r.unit === 'M2') && Math.abs(qa - tA) <= 1 && shape && sameRows,
      `after: ${sa.length} IfcSlab rows basis ${[...new Set(sa.map(r => r.basis))]} Σ qty ${qa.toFixed(2)} m² (== A1 ${tA.toFixed(2)}) cost ${sum(sa, r => r.cost).toLocaleString()} @ ${rate}/m² · rows ${pa.rows.length} == before ${pb.rows.length}, elements ${pa.elements}, shape {${SHAPE}}: ${shape} · non-slab rows unchanged: ${sameRows} · ${ms1} ms cold, ${ms2} ms warm memo`);
    ok('A2b', !before.BMV && pb.rows.every(r => r.basis === 'bbox') && Math.abs(qb - bSql) < 1e-6,
      `before (mesh_volume.js not loaded): every row basis bbox; IfcSlab Σ qty ${qb.toFixed(2)} m² == the bbox SQL ${bSql.toFixed(2)} m², cost ${sum(sb, r => r.cost).toLocaleString()} @ ${rate}/m²`); }

  // A3 IfcWallStandardCase — not on the mesh list
  { const wa = pa.rows.filter(r => r.cls === 'IfcWallStandardCase'), bad = wa.filter(r => r.basis !== 'bbox' || !B[key(r)] || B[key(r)].area !== r.qty || B[key(r)].n !== r.count);
    ok('A3', wa.length > 0 && bad.length === 0, `IfcWallStandardCase: ${wa.length} rows, Σ qty ${sum(wa, r => r.qty).toFixed(2)} m² == the bbox SQL exactly, basis bbox` + (bad.length ? ' — differs: ' + bad.map(key).join(', ') : '')); }

  // A4 open slab on SampleCastle → bbox; and all-or-nothing
  const cslabs = truthClass(cas, "m.ifc_class = 'IfcSlab'");
  const meta = g => cas.exec('SELECT discipline, ifc_class, storey FROM elements_meta WHERE guid = ?', [g])[0].values[0];
  const ch = harness(cas, 'SampleCastle', MSRC);
  { const open = cslabs.find(s => !s.missing && !s.closed && cslabs.some(c => c.closed && c.area <= c.rect * 1.001 && meta(c.guid).join('|') === meta(s.guid).join('|')));
    if (!open) ok('A4', false, 'INCONCLUSIVE: no open SampleCastle slab sharing a row with a closed one');
    else {
      const mate = cslabs.find(c => c.closed && c.area <= c.rect * 1.001 && meta(c.guid).join('|') === meta(open.guid).join('|'));
      const r1 = ch.priced(new Set([open.guid])).rows, r2 = ch.priced(new Set([open.guid, mate.guid])).rows, r3 = ch.priced(new Set([mate.guid])).rows;
      ok('A4', r1.length === 1 && r1[0].basis === 'bbox' && r1[0].qty === open.bbox && r2.length === 1 && r2[0].basis === 'bbox' && Math.abs(r2[0].qty - (open.bbox + mate.bbox)) < 1e-9 && r3[0].basis === 'mesh' && Math.abs(r3[0].qty - mate.area) < 1e-3,
        `open slab ${open.guid} (independent: not closed) → basis ${r1[0] && r1[0].basis} qty ${r1[0] && r1[0].qty.toFixed(3)} == bbox ${open.bbox.toFixed(3)} · with closed ${mate.guid} of the same row → basis ${r2[0] && r2[0].basis} qty ${r2[0] && r2[0].qty.toFixed(3)} == Σ bbox · the closed one alone → basis ${r3[0] && r3[0].basis} qty ${r3[0] && r3[0].qty.toFixed(3)} == independent ${mate.area.toFixed(3)}`);
    } }

  // A5 unit plate
  { const V = new Float32Array([0,0,0, 1,0,0, 0,1,0, 1,1,0, 0,0,.1, 1,0,.1, 0,1,.1, 1,1,.1]);
    const F = [0,2,3, 0,3,1, 4,5,7, 4,7,6, 0,1,5, 0,5,4, 2,6,7, 2,7,3, 0,4,6, 0,6,2, 1,3,7, 1,7,5];   // 12 outward triangles: bottom, top, y=0, y=1, x=0, x=1
    const c = MV.planAreaOf(V, new Uint32Array(F)), o = MV.planAreaOf(V, new Uint32Array(F.slice(3)));
    ok('A5', Math.abs(c.area - 1) < 1e-6 && c.closed === true && c.axis === 2 && Math.abs(c.rect - 1) < 1e-6 && o.closed === false,
      `unit plate 1×1×0.1 → area ${c.area} axis ${c.axis} rect ${c.rect} closed ${c.closed}; one triangle removed → closed ${o.closed}`); }

  // A6 folded gate
  { const fold = cslabs.find(s => s.closed && s.area > s.rect * 1.001);
    if (!fold) ok('A6', false, 'INCONCLUSIVE: no folded SampleCastle slab');
    else {
      const d = MV.deriveArea((s, p) => cas.exec(s, p || []), 'SELECT ? AS guid', [fold.guid]), r = ch.priced(new Set([fold.guid])).rows;
      ok('A6', d.folded === 1 && d.per.get(fold.guid) === null && r.length === 1 && r[0].basis === 'bbox' && r[0].qty === fold.bbox,
        `folded slab ${fold.guid}: independent area ${fold.area.toFixed(3)} > rect ${fold.rect.toFixed(3)} (closed) → deriveArea folded ${d.folded} per ${d.per.get(fold.guid)} · row basis ${r[0] && r[0].basis} qty ${r[0] && r[0].qty.toFixed(3)} == bbox ${fold.bbox.toFixed(3)}`);
    } }

  // MUT: all faces (top + bottom) → A1 must fail
  { const cut = MSRC.replace('if (n > 0) s += n;', 's += Math.abs(n);');
    const r = cut === MSRC ? null : a1(load(cut));
    ok('MUT', !!r && !r.good, cut === MSRC ? 'mutation did not apply — INCONCLUSIVE' : `planAreaOf over all faces → A1 ${r.good ? 'still PASSES — INCONCLUSIVE' : 'FAILS'} (usable ${r.d.closed}/${r.d.n}, ${r.d.folded} now over their rect → folded; usable Σ ${r.d.area.toFixed(2)} vs ${tA.toFixed(2)}, ${(r.d.area / tA).toFixed(2)}×)`); }

  // MUT2: the same mutation with the folded gate disabled → the A1 compare itself must catch it (≈ 2×), not only the gate
  { const cut = MSRC.replace('if (n > 0) s += n;', 's += Math.abs(n);').replace('var FOLD = 1.001;', 'var FOLD = Infinity;');
    const r = (cut.indexOf('FOLD = Infinity') < 0 || cut.indexOf('s += Math.abs(n)') < 0) ? null : a1(load(cut));
    ok('MUT2', !!r && !r.good && Math.abs(r.d.area / tA - 2) < 0.01, !r ? 'mutation did not apply — INCONCLUSIVE' : `all faces, no folded gate → A1 ${r.good ? 'still PASSES — INCONCLUSIVE' : 'FAILS'} (${r.d.area.toFixed(2)} vs ${tA.toFixed(2)}, ${(r.d.area / tA).toFixed(3)}×)`); }

  console.log(`\nW-COST-MESHAREA ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})();
