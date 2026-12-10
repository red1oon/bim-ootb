#!/usr/bin/env node
// witness_6d_wlc.js — W-6D-WLC + W-CARBON-PACK (bim-compiler prompts/EU_COMPLIANCE_STATEMENTS.md §5.2 / §5.3).
// ISSUE IT PROVES OR DISPROVES: "a carbon number shown in the 6D report cannot be traced to a mesh volume and an unmodified
// ÖKOBAUDAT factor" — and "the carbon factors used are not the official, unmodified ÖKOBAUDAT data".
// Runs the SHIPPED path (carbon_pack.js -> carbon_6d.js, the same calls carbon_report.js makes) on real building DBs, then:
//   R1 every total == Σ of its lines (per building: A–C total, D, by module, by category)
//   R2 every line recomputed INDEPENDENTLY: volume by mesh_volume.volumeOf on the element's own blob, factor by THIS file's own
//      CSV parser (not carbon_pack.js) from GWPtotal (A2) + Bezugsgroesse/-einheit + Rohdichte/Schichtdicke; kg = vol × factor
//   R3 no line from an open mesh (recomputed closed=true for every line)
//   R4 coverage adds up: in_scope = assembly + material + class_default + unmapped; material + class_default = included + open + no_geometry + no_factor
//   P1–P4 pack: unmodified file loads; one changed byte / truncated / another release's hash -> refused; no pack -> refused
//   controls: factor ×1.01 (contract redControl) and a bounding-box volume injected must FAIL R2; an empty map must be VACUOUS;
//            a building with 0 recorded materials (Clinic) must have rung_material=0 and no 'material' line.
// Inputs: OEBD_CSV = the ÖKOBAUDAT 2024-III CSV (period decimals); BIM_BUILDINGS_DIR (default ~/bim-compiler/deploy/buildings).
// No CSV -> §6D_WLC_VERDICT INCONCLUSIVE (exit 0): the pack is the user's, not in the repo. READ THE LOG; the exit code is not evidence.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const V = path.join(__dirname, '..');
const { Witness } = require(path.join(V, '..', 'witness_kit', 'contract.js'));
const Pack = require(path.join(V, 'carbon_pack.js')), C6 = require(path.join(V, 'carbon_6d.js')), MV = require(path.join(V, 'mesh_volume.js'));
const MAP = JSON.parse(fs.readFileSync(path.join(V, 'carbon_map.json'), 'utf8'));
const CSV = process.env.OEBD_CSV, DIR = process.env.BIM_BUILDINGS_DIR || path.join(os.homedir(), 'bim-compiler', 'deploy', 'buildings');
const BUILDINGS = (process.env.BUILDINGS || 'BimWhale_Basic,Duplex,AC11Institute,Clinic').split(',');
const log = (s) => console.log(s);

// ── independent factor parser (deliberately NOT carbon_pack.js) ──
function indepFactors(bytes, uuids) {
  const lines = new TextDecoder('windows-1252').decode(bytes).split('\n').filter(Boolean);
  const H = lines[0].split(';'), col = (n) => H.indexOf(n), want = new Set(uuids), out = {};
  for (let i = 1; i < lines.length; i++) {
    const f = lines[i].split(';'); if (!want.has(f[col('UUID')])) continue;
    const u = f[col('UUID')], q = parseFloat(f[col('Bezugsgroesse')]), unit = f[col('Bezugseinheit')];
    const rho = parseFloat(f[col('Rohdichte (kg/m3)')]), d = parseFloat(f[col('Schichtdicke (m)')]), g = f[col('GWPtotal (A2)')];
    const perM3 = unit === 'm3' ? 1 / q : unit === 'kg' ? rho / q : unit === 'qm' ? 1 / (q * d) : NaN;
    if (g === '') continue;
    (out[u] || (out[u] = {}))[f[col('Modul')]] = parseFloat(g) * perM3;
  }
  return out;
}
const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

(async () => {
  if (!CSV || !fs.existsSync(CSV)) { log('§6D_WLC_VERDICT INCONCLUSIVE reason=no-pack (set OEBD_CSV to the ÖKOBAUDAT 2024-III CSV)'); return; }
  const initSqlJs = require('sql.js'), SQL = await initSqlJs();
  const bytes = new Uint8Array(fs.readFileSync(CSV));
  let fails = 0; const chk = (ok, tag, d) => { log((ok ? '  PASS ' : '  FAIL ') + tag + (d ? ' — ' + d : '')); if (!ok) fails++; };

  // ── P1–P4 pack ──
  const pack = await Pack.load(bytes, MAP);
  chk(pack.ok && pack.sha256 === MAP.pack.sha256 && pack.missing.length === 0 && pack.unusable.length === 0, 'P1 unmodified pack loads, hash pinned, all mapped datasets present',
    'mapped=' + Object.keys(pack.factors || {}).length + '/' + MAP.materials.length);
  const flip = bytes.slice(); flip[1000] ^= 1;
  chk(!(await Pack.load(flip, MAP)).ok, 'P2a one changed byte -> refused');
  chk(!(await Pack.load(bytes.slice(0, bytes.length - 500), MAP)).ok, 'P2b truncated file -> refused');
  const other = JSON.parse(JSON.stringify(MAP)); other.pack.sha256 = '0'.repeat(64);
  chk(!(await Pack.load(bytes, other)).ok, 'P2c a different release\'s hash -> refused');
  chk(!(await Pack.load(null, MAP)).ok, 'P4 no pack -> refused (the report then shows no number)');
  const IF = indepFactors(bytes, MAP.materials.map(m => m.dataset_uuid));

  // ── run the shipped path per building ──
  const rows = [], perB = {};
  for (const b of BUILDINGS) {
    const ex = path.join(DIR, b + '_extracted.db'); if (!fs.existsSync(ex)) { log('§6D_WLC_SKIP building=' + b + ' reason=no-db'); continue; }
    const meta = new SQL.Database(fs.readFileSync(ex));
    const has = (db, t) => db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + t + "'").length > 0;
    let geo = meta;
    if (!has(meta, 'component_geometries')) { const lib = path.join(DIR, b + '_library.db'); if (!fs.existsSync(lib)) { log('§6D_WLC_SKIP building=' + b + ' reason=no-meshes'); continue; } geo = new SQL.Database(fs.readFileSync(lib)); }
    const r = meta.exec('SELECT e.guid, e.ifc_class, e.discipline, e.storey, e.material_name, i.geometry_hash FROM elements_meta e LEFT JOIN element_instances i ON i.guid = e.guid');
    const els = r[0].values.map(v => ({ guid: v[0], ifc_class: v[1], discipline: v[2], storey: v[3], material_name: v[4], geometry_hash: v[5] }));
    const st = geo.prepare('SELECT vertices, faces FROM component_geometries WHERE geometry_hash = ?');
    const g = (h) => { st.bind([h]); const x = st.step() ? st.get() : null; st.reset(); return x; };
    log('§6D_WLC_BUILDING ' + b);
    const res = C6.compute({ elements: els, geometry: g, pack, map: MAP, meshVolume: MV });
    const hash = new Map(els.map(e => [e.guid, e.geometry_hash]));
    let bbox = new Map(); try { bbox = new Map((meta.exec('SELECT guid, bbox_x*bbox_y*bbox_z FROM element_transforms')[0] || { values: [] }).values.map(v => [v[0], v[1]])); } catch (e) { /* this DB's transforms carry no bbox columns */ }
    for (const l of res.lines) {
      const blob = g(hash.get(l.guid)), iv = MV.volumeOf(new Float32Array(new Uint8Array(blob[0]).buffer), new Uint32Array(new Uint8Array(blob[1]).buffer));
      rows.push(Object.assign({ building: b, indep_vol: iv.vol, indep_closed: iv.closed, indep_factor: (IF[l.dataset_uuid] || {})[l.module], bbox_vol: bbox.get(l.guid) }, l));
    }
    perB[b] = res; st.free(); if (geo !== meta) geo.close(); meta.close();
    const c = res.coverage;
    chk(c.in_scope === c.assembly + c.material + c.class_default + c.unmapped && c.material + c.class_default === c.included + c.open_mesh + c.no_geometry + c.no_factor,
      'R4 coverage adds up building=' + b, JSON.stringify(c));
    if (b === 'Clinic') chk(c.material === 0 && res.lines.every(l => l.rung !== 'material'), 'V1 Clinic: no recorded material -> rung_material=0, no material-specific line',
      'rung_material=' + c.material + ' class_default=' + c.class_default + ' included=' + c.included);
  }

  // ── contract witness over every line ──
  const sumBy = (rs, f) => rs.reduce((a, r) => a + f(r), 0);
  const W = Witness('6d_wlc')
    .population(() => rows)
    .schema({ type: 'object', required: ['building', 'guid', 'module', 'vol_m3', 'factor_per_m3', 'kgco2e', 'dataset_uuid', 'indep_vol', 'indep_factor'],
      properties: { vol_m3: { type: 'number', exclusiveMinimum: 0 }, kgco2e: { type: 'number' }, indep_factor: { type: 'number' } } })
    .invariant('R1 every report total == Σ of its lines (A–C, D, per module, per category, per building)', (rs) => Object.keys(perB).every(b => {
      const T = perB[b].totals, L = rs.filter(r => r.building === b), isD = (r) => r.module.charAt(0) === 'D';
      return close(T.total, sumBy(L.filter(r => !isD(r)), r => r.kgco2e)) && close(T.D, sumBy(L.filter(isD), r => r.kgco2e)) &&
        Object.keys(T.byModule).every(m => close(T.byModule[m], sumBy(L.filter(r => r.module === m), r => r.kgco2e))) &&
        Object.keys(T.byCategory).every(c => close(T.byCategory[c], sumBy(L.filter(r => r.category === c && !isD(r)), r => r.kgco2e)));
    }))
    .invariant('R2 every line == independently recomputed mesh volume × independently parsed ÖKOBAUDAT factor', (rs) =>
      rs.every(r => close(r.vol_m3, r.indep_vol) && close(r.factor_per_m3, r.indep_factor) && close(r.kgco2e, r.indep_vol * r.indep_factor)))
    .invariant('R3 no line from an open mesh', (rs) => rs.every(r => r.indep_closed === true))
    .redControl((rs) => { rs[0].factor_per_m3 *= 1.01; rs[0].kgco2e *= 1.01; return rs; });
  const out = W.run();

  // ── extra controls ──
  const withBox = rows.map(r => Object.assign({}, r)); const k = withBox.findIndex(r => r.bbox_vol && !close(r.bbox_vol, r.vol_m3));
  if (k >= 0) { withBox[k].vol_m3 = withBox[k].bbox_vol; withBox[k].kgco2e = withBox[k].bbox_vol * withBox[k].factor_per_m3; }
  chk(k >= 0 && !withBox.every(r => close(r.vol_m3, r.indep_vol)), 'C1 a bounding-box volume injected -> R2 fails', k >= 0 ? 'bbox=' + withBox[k].bbox_vol.toFixed(3) + ' mesh=' + rows[k].vol_m3.toFixed(3) : 'no line with bbox != mesh');
  const empty = JSON.parse(JSON.stringify(MAP)); empty.materials = []; empty.class_defaults = {};
  const any = Object.keys(perB)[0];
  if (any) { const meta2 = new SQL.Database(fs.readFileSync(path.join(DIR, any + '_extracted.db'))); const rr = meta2.exec('SELECT guid, ifc_class, discipline, storey, material_name FROM elements_meta')[0];
    const re = C6.compute({ elements: rr.values.map(v => ({ guid: v[0], ifc_class: v[1], discipline: v[2], storey: v[3], material_name: v[4], geometry_hash: null })), geometry: () => null, pack, map: empty, meshVolume: MV });
    chk(re.coverage.included === 0 && re.lines.length === 0, 'C2 empty map -> nothing computed (VACUOUS, no number)', 'included=' + re.coverage.included); meta2.close(); }

  const judged = rows.length, total = out.fail + fails;
  const verdict = judged === 0 ? 'VACUOUS' : total ? 'FAIL' : 'PASS';
  log('§6D_WLC_VERDICT ' + verdict + ' lines_judged=' + judged + ' buildings=' + Object.keys(perB).join(',') + ' contract_fail=' + out.fail + ' extra_fail=' + fails);
  if (verdict === 'FAIL') process.exitCode = 1;
})().catch(e => { console.log('§6D_WLC_VERDICT FAIL error=' + e.message); process.exitCode = 1; });
