#!/usr/bin/env node
// PROVES: modeller/section_geom.js the section of a column or beam read off its real mesh
/**
 * # ⚠ DO NOT REMOVE — W-SECTION-GEOM (prompts/SPEC_DESIGNER_PARITY.md §2d A, claim K1). Read the log after every run.
 * ISSUE: a model's columns and beams are one type per piece and are not drawn, so there was no section to pick from. Is the true section readable from the meshes?
 * Node, no page: the shipped ARC databases + the served geometry files (the cache node_page.js fills). The oracle is the imperial / steel size the family is MADE to, typed here from the
 * published dimension, never read by the code under test. G1 sizes · G2 hollow sections keep their hole · G3 the outline's own area by a second formula · G4 a cut piece never wins over whole ones ·
 * G5 refusals. A building whose geometry file is absent is INCONCLUSIVE.
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), M = path.join(__dirname, '..'), S = require('../section_geom.js'), R = require('../real_geometry.js'), T = '§SECTION-GEOM ';
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); }, IN = 0.0254;
// name part → [short side, long side, holes, least share of the pieces that must agree]
const WANT = { Garage: { 'Concrete-Square-Column:24 x 24': [24 * IN, 24 * IN, 0, 1], 'Concrete-Rectangular-Column:16 x 24': [16 * IN, 24 * IN, 0, 1], 'Precast-Rectangular Beam:15 x 28': [15 * IN, 28 * IN, 0, 0.9], 'Precast-Rectangular Beam:10 x 42': [10 * IN, 42 * IN, 0, 1],
  'Column:HSS8X8X1/4': [8 * IN, 8 * IN, 1, 1], 'Section:HSS6x6x5/16': [6 * IN, 6 * IN, 1, 1] }, Duplex: { 'W410X60': [0.178, 0.407, 0, 1], 'W310X60': [0.203, 0.303, 0, 1] }, Hospital: { 'M_Rectangular Column:475 x 475mm': [0.475, 0.475, 0, 0], 'M_Rectangular Column:500 x 500mm': [0.5, 0.5, 0, 0] } };
(async () => {
  const SQL = await require('../../common/lib/sql-wasm.js')({ wasmBinary: fs.readFileSync(path.join(M, '..', 'common', 'lib', 'sql-wasm.wasm')) });
  for (const [k, file] of [['Garage', 'v3_HospitalGarage_geo.db'], ['Duplex', 'v6_Duplex_geo.db'], ['Hospital', 'v3_Hospital_geo.db']]) {
    const g = path.join(os.homedir(), '.cache', 'bim-modeller-geo', file); if (!fs.existsSync(g)) { inc++; console.log(T + 'INCONCLUSIVE ' + k + ' | no ' + file); continue; }
    const d = new SQL.Database(fs.readFileSync(path.join(M, k + '_ARC.db'))), q = new SQL.Database(fs.readFileSync(g));
    const rows = d.exec("SELECT m.ifc_class, m.element_name, i.geometry_hash FROM elements_meta m JOIN element_instances i ON i.guid = m.guid WHERE m.ifc_class IN ('IfcColumn', 'IfcBeam') ORDER BY m.guid")[0].values, geo = R.resolveHashes(q, [...new Set(rows.map(r => r[2]))]);
    for (const n in WANT[k]) {
      const [b, dd, holes, share] = WANT[k][n], L = rows.filter(r => r[1].includes(n)).map(r => geo[r[2]] ? S.sectionOf(geo[r[2]].positions, geo[r[2]].faces, r[0] === 'IfcColumn' ? 2 : null) : { ok: false, reason: 'no-mesh' }), G = S.pick(L), w = G[0];
      if (!w) { chk('G1 ' + k + ' ' + n, false, 'no section of ' + L.length); continue; }
      const s = w.s; chk('G1 G2 ' + k + ' ' + n, Math.abs(s.b - b) <= 1e-3 && Math.abs(s.d - dd) <= 1e-3 && s.rings.length - 1 === holes && w.n / L.length >= share, s.b.toFixed(4) + ' x ' + s.d.toFixed(4) + ' want ' + b.toFixed(4) + ' x ' + dd.toFixed(4) + ' holes=' + (s.rings.length - 1) + ' agree=' + w.n + ' of ' + L.length);
      const tri = s.rings.reduce((t, r) => t + r.slice(1, -1).reduce((x, p, i) => x + ((p[0] - r[0][0]) * (r[i + 2][1] - r[0][1]) - (p[1] - r[0][1]) * (r[i + 2][0] - r[0][0])) / 2, 0), 0);
      if (Math.abs(tri - s.area) > 1e-9 || !(s.area > 0) || s.area > b * dd + 1e-3) chk('G3 ' + k + ' ' + n, false, 'area=' + s.area + ' by triangles=' + tri);
      if (share === 0) chk('G4 ' + k + ' ' + n + ': cut pieces are there and do not win', G.length > 1 && G.slice(1).every(x => x.n <= w.n), 'whole=' + w.n + ' next=' + G.slice(1, 3).map(x => x.s.b.toFixed(3) + 'x' + x.s.d.toFixed(3) + ' n=' + x.n));
    }
    d.close(); q.close();
  }
  // a box whose one side is missing: the cut stays open
  const V = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 3, 1, 0, 3, 1, 1, 3, 0, 1, 3], F = [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7], whole = S.sectionOf(V, F), open = S.sectionOf(V, F.slice(0, 18)), flat = S.sectionOf([0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 1, 2]);
  chk('G5 a whole box, an open one, nothing', whole.ok && Math.abs(whole.area - 1) < 1e-9 && open.reason === 'section-not-closed' && flat.reason === 'no-length', 'whole=' + whole.area + ' open=' + open.reason + ' nothing=' + flat.reason);
  const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2);
})();
