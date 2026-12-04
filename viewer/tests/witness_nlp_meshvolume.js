// ⚠ DO NOT REMOVE — WITNESS W-NLP-MESHVOL / G14c (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G14c). READ viewer/tests/witness_nlp_meshvolume.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "HHS has no M3 take-off, so 'what is the volume of the slabs' was refused although the file holds every element's
//   closed mesh — the volume is now DERIVED from the meshes (signed-tetrahedron sum), equal to an independent computation, and REFUSED with the
//   counts when the meshes are not closed (never a bounding box, never a guess)".
// Real DB: buildings/HHS_Office_Federated_extracted.db (+ modeller/Terminal_meta.db = a split meta DB without meshes). Truth = an INDEPENDENT volume +
//   closure computation written HERE (string weld key toFixed(5), explicit determinant, edge-use count) — viewer/mesh_volume.js is NOT used for truth.
//   V1 slabs → derived == independent (± 0.5 m³), closed 83/83      V2 wall standard cases == independent; "walls" (all wall classes) → refused, counts == independent
//   V3 columns → refused "X of Y meshes are not closed", counts == the independent closure check      V4 slabs on level 1/2/3 == independent per storey
//   V5 canDeriveVolume false / absent / a split meta DB → still the G7 needs='data' refusal      V6 hand-checked unit cube → 1.0 closed; one triangle removed → open
//   V7 both callers (nlp.js, find_ask.js) run BimMeshVolume.derive → formatDerived, and say so when mesh_volume.js is not loaded
//   RED CONTROL MUT: volumeOf without the 1/6 factor → V1 must FAIL, else the verdict is INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const DSRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8'), MSRC = fs.readFileSync(path.join(ROOT, 'viewer/mesh_volume.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, Map, Float32Array, Uint32Array, Int32Array, Uint8Array }); return m.exports; };
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };
const num = s => { const m = /^([\d,]+(?:\.\d+)?) m³/.exec(s); return m ? +m[1].replace(/,/g, '') : NaN; };

// ── independent truth: one mesh → { vol, closed (every welded edge in exactly 2 triangles), oriented (each directed edge once = the two uses run opposite), bboxVol } ──
//    spec §G14c: a mesh counts as closed only when BOTH hold — a closed mesh with a wrongly wound triangle makes the signed sum wrong (HHS: 11 IfcWall)
function truthMesh(vb, fb) {
  const v = new Float32Array(new Uint8Array(vb).buffer), f = new Uint32Array(new Uint8Array(fb).buffer);
  const key = i => v[3 * i].toFixed(5) + '|' + v[3 * i + 1].toFixed(5) + '|' + v[3 * i + 2].toFixed(5);
  const wid = {}, m = []; let next = 0;
  for (let i = 0; i < v.length / 3; i++) { const k = key(i); if (!(k in wid)) wid[k] = next++; m.push(wid[k]); }
  let six = 0; const und = {}, dir = {};
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], v[i + a]); hi[a] = Math.max(hi[a], v[i + a]); }
  for (let t = 0; t < f.length; t += 3) {
    const P = [0, 1, 2].map(j => [v[3 * f[t + j]], v[3 * f[t + j] + 1], v[3 * f[t + j] + 2]]);
    const [a, b, c] = P;   // det[a;b;c] = a · (b × c)
    six += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    const W = [m[f[t]], m[f[t + 1]], m[f[t + 2]]];
    for (let e = 0; e < 3; e++) { const p = W[e], q = W[(e + 1) % 3]; if (p === q) continue; const k = Math.min(p, q) + '-' + Math.max(p, q); und[k] = (und[k] || 0) + 1; dir[p + '>' + q] = (dir[p + '>' + q] || 0) + 1; }
  }
  const closed = Object.keys(und).length > 0 && Object.values(und).every(n => n === 2);
  return { vol: Math.abs(six) / 6, closed, oriented: closed && Object.values(dir).every(n => n === 1), bboxVol: (hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]) };
}
function truthSet(db, where, params) {   // elements by an independent WHERE over elements_meta → totals over CLOSED meshes + counts
  const r = db.exec('SELECT e.guid, g.vertices, g.faces FROM elements_meta e LEFT JOIN element_instances i ON i.guid = e.guid LEFT JOIN component_geometries g ON g.geometry_hash = i.geometry_hash WHERE ' + where, params || []);
  const o = { n: 0, closed: 0, open: 0, missing: 0, edge2: 0, unoriented: 0, vol: 0, bbox: 0 };
  for (const [, vb, fb] of (r[0] ? r[0].values : [])) {
    o.n++;
    if (!vb || !fb || vb.length < 36 || fb.length < 12) { o.missing++; continue; }
    const t = truthMesh(vb, fb); o.bbox += t.bboxVol;
    if (t.closed) o.edge2++;
    if (t.closed && t.oriented) { o.closed++; o.vol += t.vol; } else { o.open++; if (t.closed) o.unoriented++; }
  }
  return o;
}

(async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db')));
  const exec = (s, p) => db.exec(s, p || []);
  const D = load(DSRC), MV = load(MSRC), ctx = D.ctxFrom(s => db.exec(s));
  const hasT = n => db.exec("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=?", [n])[0].values[0][0] === 1;
  const m3 = db.exec("SELECT COUNT(*) FROM qto_cache WHERE uom='M3'")[0].values[0][0];
  ok('T0', m3 === 0 && hasT('component_geometries') && hasT('element_instances') && ctx.canDeriveVolume === true,
    `truth: HHS has ${m3} M3 take-off rows + component_geometries + element_instances; ctxFrom.canDeriveVolume=${ctx.canDeriveVolume}`);
  const ask = (q, mv) => { const d = D.decode(q, ctx); if (d.kind !== 'derived') return { d, f: null, r: null }; const r = (mv || MV).derive(exec, d.guidSql, d.guidParams); return { d, r, f: D.formatDerived(d, r) }; };

  // V1 core (also run on the mutant)
  const v1 = (mv) => { const t = truthSet(db, "e.ifc_class = 'IfcSlab'"), a = ask('what is the volume of the slabs', mv);
    const good = a.f && !a.f.refuse && Math.abs(a.r.vol - t.vol) <= 0.5 && a.r.closed === t.closed && t.closed === t.n && t.n === 83 && Math.abs(num(a.f.summary) - Math.round(t.vol)) <= 1 && /derived from geometry, not from the take-off/.test(a.f.summary);
    return { good, t, a }; };
  { const { good, t, a } = v1();
    ok('V1', good, `slabs: derived ${a.r ? a.r.vol.toFixed(2) : '-'} m³ (${a.r ? a.r.closed + '/' + a.r.n : '-'} closed) vs independent ${t.vol.toFixed(2)} m³ (${t.closed}/${t.n} closed+oriented, ${t.edge2} edge-closed) — "${a.f ? a.f.summary : a.d.desc}"`);
    console.log(`   bbox would say ${t.bbox.toFixed(2)} m³ (${(t.bbox / t.vol).toFixed(2)}× the mesh volume) — not used`); }

  // V2 walls
  { const t = truthSet(db, "e.ifc_class = 'IfcWallStandardCase'"), a = ask('volume of the wall standard cases');
    ok('V2a', a.f && !a.f.refuse && Math.abs(a.r.vol - t.vol) <= 0.5 && a.r.closed === t.closed && t.closed === t.n, `wall standard cases: derived ${a.r ? a.r.vol.toFixed(2) : '-'} m³ (${a.r ? a.r.closed + '/' + a.r.n : '-'}) vs independent ${t.vol.toFixed(2)} m³ (${t.closed}/${t.n}) — "${a.f ? a.f.summary : a.d.desc}"`);
    const tw = truthSet(db, "LOWER(e.ifc_class) LIKE '%wall%' OR LOWER(e.ifc_class) LIKE '%partition%'"), b = ask('total volume of walls');
    const want = `${tw.open.toLocaleString()} of ${(tw.open + tw.closed).toLocaleString()} meshes are not closed or inconsistently wound`;
    ok('V2b', tw.open > 0 && b.f && b.f.refuse && b.f.summary.indexOf(want) >= 0 && b.r.missing === tw.missing, `all wall classes: independent ${tw.closed} closed / ${tw.open} not (${tw.unoriented} of them edge-closed but wrongly wound) / ${tw.missing} no mesh → "${b.f ? b.f.summary : b.d.desc}"`); }

  // V3 columns
  { const t = truthSet(db, "e.ifc_class = 'IfcColumn'"), a = ask('volume of the columns');
    const want = `${t.open} of ${t.open + t.closed} meshes are not closed or inconsistently wound (${t.closed} closed`;
    ok('V3', t.open > 0 && a.f && a.f.refuse && a.f.summary.indexOf(want) >= 0 && isNaN(num(a.f.summary)), `columns: independent ${t.closed}/${t.n} closed → "${a.f ? a.f.summary : a.d.desc}"`); }

  // V4 per storey
  { const bad = [];
    for (const [q, st] of [['volume of the slabs on level 1', 'Level 1'], ['volume of the slabs on level 2', 'Level 2'], ['what is the volume of the slabs on level 3', 'Level 3']]) {
      const t = truthSet(db, "e.ifc_class = 'IfcSlab' AND e.storey = ?", [st]), a = ask(q);
      const line = `${q}: derived ${a.r ? a.r.vol.toFixed(2) : '-'} vs independent ${t.vol.toFixed(2)} (${t.closed}/${t.n})`;
      if (!(a.f && !a.f.refuse && t.n > 0 && Math.abs(a.r.vol - t.vol) <= 0.5 && a.r.n === t.n)) bad.push(line); else console.log('   ' + line);
    }
    ok('V4', bad.length === 0, 'slabs per storey == independent' + (bad.length ? ' — ' + bad.join(' ; ') : '')); }

  // V5 no regression of the G7 refusal
  { const bad = [];
    const d1 = D.decode('what is the volume of the slabs', Object.assign({}, ctx, { canDeriveVolume: false }));
    if (!(d1.refuse && d1.needs === 'data' && !d1.guidSql)) bad.push('canDeriveVolume=false → ' + (d1.kind));
    const c2 = Object.assign({}, ctx); delete c2.canDeriveVolume;
    const d2 = D.decode('what is the volume of the slabs', c2);
    if (!(d2.refuse && d2.needs === 'data')) bad.push('canDeriveVolume absent → ' + d2.kind);
    const tdb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'modeller/Terminal_meta.db')));
    const tHas = tdb.exec("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='component_geometries'")[0].values[0][0];
    const tc = D.ctxFrom(s => tdb.exec(s)), d3 = D.decode('total volume of walls', tc);
    if (!(tHas === 0 && tc.canDeriveVolume === false && d3.refuse && d3.needs === 'data')) bad.push(`Terminal_meta (component_geometries=${tHas}) canDeriveVolume=${tc.canDeriveVolume} → ${d3.kind}`);
    const d4 = D.decode('total area of slabs', ctx);   // area still the take-off path (no over-reach of the derivation)
    if (d4.kind !== 'qto') bad.push('area → ' + d4.kind);
    ok('V5', bad.length === 0, `G7 refusal kept: canDeriveVolume false / absent / split Terminal_meta (no meshes) → needs=data; area stays the take-off` + (bad.length ? ' — ' + bad.join(' ; ') : '')); }

  // V6 hand-checkable cube
  { const V = new Float32Array([0,0,0, 1,0,0, 1,1,0, 0,1,0, 0,0,1, 1,0,1, 1,1,1, 0,1,1]);
    const F = [0,2,1, 0,3,2, 4,5,6, 4,6,7, 0,1,5, 0,5,4, 1,2,6, 1,6,5, 2,3,7, 2,7,6, 3,0,4, 3,4,7];   // 12 outward triangles
    const c = MV.volumeOf(V, new Uint32Array(F)), o = MV.volumeOf(V, new Uint32Array(F.slice(3)));
    const flip = F.slice(); [flip[1], flip[2]] = [flip[2], flip[1]];   // one triangle wound the wrong way: edges used twice but in the same direction
    const w = MV.volumeOf(V, new Uint32Array(flip));
    ok('V6', Math.abs(c.vol - 1) < 1e-9 && c.closed === true && o.closed === false && w.closed === false,
      `unit cube 8 v / 12 t → vol ${c.vol} closed ${c.closed}; one triangle removed → closed ${o.closed}; one triangle flipped → closed ${w.closed}`); }

  // V7 callers
  { const nlp = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8'), fa = fs.readFileSync(path.join(ROOT, 'viewer/find_ask.js'), 'utf8');
    const n1 = /d\.kind === 'derived'/.test(nlp) && /typeof BimMeshVolume === 'undefined'/.test(nlp) && /BimDecoder\.formatDerived\(d, BimMeshVolume\.derive\(/.test(nlp);
    const n2 = /d\.kind === 'derived'/.test(fa) && /!window\.BimMeshVolume/.test(fa) && /BimDecoder\.formatDerived\(d, window\.BimMeshVolume\.derive\(/.test(fa);
    const fr = D.formatResult(D.decode('what is the volume of the slabs', ctx), exec, {});
    ok('V7', n1 && n2 && fr.kind === 'derived' && isNaN(num(fr.summary)), `nlp.js ${n1 ? 'wired' : 'NOT wired'} · find_ask.js ${n2 ? 'wired' : 'NOT wired'} · formatResult computes nothing ("${fr.summary}")`); }

  // MUT: no 1/6 → V1 must fail
  { const cut = MSRC.replace('Math.abs(s) / 6', 'Math.abs(s)');
    const r = cut === MSRC ? null : v1(load(cut));
    ok('MUT', !!r && !r.good, cut === MSRC ? 'mutation did not apply — INCONCLUSIVE' : `volumeOf without 1/6 → V1 ${r.good ? 'still PASSES — INCONCLUSIVE' : 'FAILS'} (derived ${r.a.r ? r.a.r.vol.toFixed(2) : '-'} vs ${r.t.vol.toFixed(2)})`); }

  console.log(`\nW-NLP-MESHVOL ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})();
