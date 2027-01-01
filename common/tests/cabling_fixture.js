// A small building file that states its trays' ends, for W-CABLING-MODEL and W-CABLE-WALKER: the public sprinkler fixture's straight parts as trays (their own boxes), made-up panels and a made-up cable list beside them.
// build(SQL) -> {bytes, runs, expect}. Spec: bim-compiler prompts/datacentre_cabling.md §B5.1. Two hand-laid trays 200 m off hold the one case the public model has not: a long way round where a tray stops 1 m from the next.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const C = require('../cable_route.js'), J = require('../joint_walk.js');
const LEFT = 6;      // what the made-up engineer leaves on every cable, both ends together
function build(SQL) {
  const m = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'joint_walk_hospital_sprinkler.json.gz')))), db = new SQL.Database();
  const q = m.ends.map((e) => e.p), at = [0, 1, 2].map((k) => Math.min(...q.map((p) => p[k])));      // near the origin, as every building file is
  m.ends.forEach((e) => { e.id = 'p' + e.id; e.part = 'part' + e.part; e.p = e.p.map((v, k) => v - at[k]); }); m.joints = m.joints.map((j) => j.map((x) => 'p' + x)); m.sides.forEach((s) => { s.part = 'part' + s.part; s.c = s.c.map((v, k) => v - at[k]); });
  // 30 m out, 12 m across, 30 m back, and down again to 1 m from the start: that 1 m is missing
  const tray = (part, a, b) => { const l = Math.hypot(...a.map((v, k) => b[k] - v)), w = a.map((v, k) => (b[k] - v) / l), u = Math.abs(w[0]) > 0.5 ? [0, 1, 0] : [1, 0, 0]; m.ends.push({ id: part + 'a', part, p: a, o: w.map((v) => -v) }, { id: part + 'b', part, p: b, o: w }); m.sides.push({ part, c: a.map((v, k) => (v + b[k]) / 2), ax: [u, [0, 0, 1], w], h: [0.1, 0.05, l / 2] }); };
  tray('u1', [200, 0, 3], [230, 0, 3]); tray('u2', [230, 0, 3], [230, 12, 3]); tray('u3', [230, 12, 3], [203, 12, 3]); tray('u4', [203, 1, 3], [203, 12, 3]); m.joints.push(['u1b', 'u2a'], ['u2b', 'u3a'], ['u3b', 'u4b']);
  const box = new Map(), panel = (g, x, y, z) => { box.set(g, { min: [x - 0.3, y - 0.3, z - 1], max: [x + 0.3, y + 0.3, z + 1] }); return g; }, under = (g, s) => panel(g, s.c[0], s.c[1], s.c[2] - 1.6);
  const net = C.build(m, J.walk(m)), runs = []; let seed = 5; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, pick = (a) => a[Math.floor(rnd() * a.length)], own = m.sides.filter((s) => s.part.startsWith('part') && s.h[2] > 0.5), pc = (s) => net.piece[net.endNode.get(net.byPart.get(s.part)[0].id)];
  for (let i = 0; i < 24; i++) { const a = pick(own), same = own.filter((s) => s !== a && pc(s) === pc(a)); if (!same.length) { i--; continue; } const A = under('panelA' + i, a), B = under('panelB' + i, pick(same)), r = C.follow(net, box.get(A), box.get(B)); runs.push({ id: 'C' + (i + 1), A, B, L: Math.round((r.metres + LEFT) * 10) / 10 }); }
  for (let i = 0; i < 3; i++) { const A = panel('uA' + i, 210 + i, -0.2, 1.5), B = panel('uB' + i, 203, 8 + i / 2, 1.5); runs.push({ id: 'U' + (i + 1), A, B, L: Math.round((7 + i + 8 + i / 2 + 3.2) * 10) / 10 + LEFT }); }      // his cable goes straight across the 1 m
  runs.push({ id: 'X1', A: null, B: runs[0].B, L: 10 }, { id: 'X2', A: runs[0].A, B: null, L: null });
  db.run('CREATE TABLE elements_meta (id INTEGER PRIMARY KEY, guid TEXT UNIQUE, discipline TEXT, ifc_class TEXT, element_name TEXT, element_type TEXT, storey TEXT, material_name TEXT, material_rgba TEXT)');
  db.run('CREATE TABLE element_transforms (guid TEXT PRIMARY KEY, center_x REAL, center_y REAL, center_z REAL, rotation_x REAL, rotation_y REAL, rotation_z REAL, bbox_x REAL, bbox_y REAL, bbox_z REAL, transform_source TEXT)');
  db.run('CREATE TABLE element_instances (guid TEXT PRIMARY KEY, geometry_hash TEXT); CREATE TABLE component_geometries (geometry_hash TEXT PRIMARY KEY, vertices BLOB, faces BLOB, vertex_count INTEGER, face_count INTEGER)');
  db.run('CREATE TABLE port_elements (port_guid TEXT PRIMARY KEY, element_guid TEXT, flow_direction TEXT, local_x REAL, local_y REAL, local_z REAL, dir_x REAL, dir_y REAL, dir_z REAL); CREATE TABLE port_connections (port_a_guid TEXT, port_b_guid TEXT)');
  db.run('CREATE TABLE port_boxes (element_guid TEXT PRIMARY KEY, cx REAL, cy REAL, cz REAL, ux REAL, uy REAL, uz REAL, vx REAL, vy REAL, vz REAL, wx REAL, wy REAL, wz REAL, hu REAL, hv REAL, hw REAL)');
  db.run('CREATE TABLE cable_runs (run_id TEXT PRIMARY KEY, label_from TEXT, label_to TEXT, from_guid TEXT, to_guid TEXT, length_m REAL); CREATE TABLE cable_panels (element_guid TEXT PRIMARY KEY, minX REAL, minY REAL, minZ REAL, maxX REAL, maxY REAL, maxZ REAL)');
  db.run('BEGIN'); const F = new Uint8Array(new Uint32Array([0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5]).buffer); let n = 0;
  const shape = (g, disc, cls, name, c, corner) => { const V = new Float32Array(24), lo = [9, 9, 9], hi = [-9, -9, -9].map(() => -Infinity); lo.fill(Infinity); for (let i = 0; i < 8; i++) { const p = corner(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1); for (let k = 0; k < 3; k++) { V[i * 3 + k] = p[k]; lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } }
    db.run('INSERT INTO elements_meta VALUES (?,?,?,?,?,NULL,?,NULL,?)', [++n, g, disc, cls, name, 'Level 1', '0.6,0.65,0.7,1']); db.run('INSERT INTO element_transforms VALUES (?,?,?,?,0,0,0,?,?,?,?)', [g, ...c, hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 'fixture']); db.run('INSERT INTO element_instances VALUES (?,?)', [g, 'h' + n]); db.run('INSERT INTO component_geometries VALUES (?,?,?,8,12)', ['h' + n, new Uint8Array(V.buffer), F]); };
  m.sides.forEach((s) => { shape(s.part, 'MEP', 'IfcFlowSegment', 'Tray', s.c, (a, b, c) => [0, 1, 2].map((k) => s.ax[0][k] * s.h[0] * a + s.ax[1][k] * s.h[1] * b + s.ax[2][k] * s.h[2] * c)); db.run('INSERT INTO port_boxes VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [s.part, ...s.c, ...s.ax[0], ...s.ax[1], ...s.ax[2], ...s.h]); });
  box.forEach((b, g) => { const c = b.min.map((v, k) => (v + b.max[k]) / 2); shape(g, 'ARC', 'IfcBuildingElementProxy', g, c, (x, y, z) => [x * 0.3, y * 0.3, z]); db.run('INSERT INTO cable_panels VALUES (?,?,?,?,?,?,?)', [g, ...b.min, ...b.max]); });
  m.ends.forEach((e) => db.run('INSERT INTO port_elements VALUES (?,?,NULL,?,?,?,?,?,?)', [e.id, e.part, ...e.p, ...e.o])); m.joints.forEach((j) => db.run('INSERT INTO port_connections VALUES (?,?)', j));
  runs.forEach((r) => db.run('INSERT INTO cable_runs VALUES (?,?,?,?,?,?)', [r.id, r.A, r.B, r.A, r.B, r.L])); db.run('COMMIT');
  const bytes = db.export(); db.close(); return { bytes, runs, LEFT, parts: new Set(m.ends.map((e) => e.part)).size };
}
module.exports = { build, LEFT };
