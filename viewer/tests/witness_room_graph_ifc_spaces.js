#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-ROOM-GRAPH-IFC-SPACES (bim-compiler prompts/MODELLER_MASTER.md §RVT-TOUR AUDIT 2026-12-16, row G8g). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: a building opened from an IFC or a .rvt keeps its rooms in `ifc_spaces` (import_db_builder.js §IMPORT_SPACES) and has NO `spatial_structure`,
//   so common/room_graph.js built 0 rooms and "walk there" / Go there had no route (measured: Duplex opened from its IFC, 140 clash places, 0 routes).
//   R1 same rooms   a real building (HHS) whose rooms are in spatial_structure, with the SAME IfcSpace rows copied into ifc_spaces and spatial_structure removed, builds the SAME room nodes
//                   (guid, storey, centre, rects) as the original
//   R2 same graph   the same number of E1 edges and the same room-to-room door set
//   R3 untouched    the original DB (spatial_structure present) logs §ROOM_GRAPH_SPACES from=spatial_structure: the existing source still wins
//   R4 nothing      a DB with neither table builds an EMPTY graph exactly as before (no throw, 0 nodes)
// INCONCLUSIVE (exit 2) when the HHS db is absent or has no IfcSpace rows. Run: NODE_PATH=<bim-ootb>/node_modules node viewer/tests/witness_room_graph_ifc_spaces.js [db]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const initSqlJs = require('sql.js');
const RG = require(process.env.RG_SRC || path.join(__dirname, '..', '..', 'common', 'room_graph.js'));   // RG_SRC: the RED run points this at origin/main's file
const DB = process.argv[2] || path.join(os.homedir(), 'bim-ootb', 'buildings', 'HHS_Office_Federated_extracted.db');
let fails = 0; const ck = (id, ok, d) => { if (!ok) fails++; console.log('§W_RGIS ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + ' ' + d); };
(async () => {
  if (!fs.existsSync(DB) || fs.statSync(DB).size < 4096) { console.log('§W_RGIS_VERDICT INCONCLUSIVE no building db ' + DB); process.exit(2); }
  const SQL = await initSqlJs();
  const q = db => (sql, a) => { const r = db.exec(sql, a || []); return r.length ? r[0].values : []; };
  const orig = new SQL.Database(fs.readFileSync(DB));
  const nSp = q(orig)("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace'")[0][0];
  if (!nSp) { console.log('§W_RGIS_VERDICT INCONCLUSIVE the db holds 0 IfcSpace rows (nothing to compare)'); process.exit(2); }
  const logsA = [], logsB = [], logsC = [];
  const gA = RG.buildGraph(q(orig), { log: m => logsA.push(m) });
  // the IFC-opened shape: rooms only in ifc_spaces, no spatial_structure
  const alt = new SQL.Database(fs.readFileSync(DB));
  alt.run('CREATE TABLE ifc_spaces (guid TEXT PRIMARY KEY, name TEXT, long_name TEXT, storey TEXT, object_type TEXT, predefined_type TEXT, center_x REAL, center_y REAL, center_z REAL, size_x REAL, size_y REAL, size_z REAL)');
  alt.run("INSERT INTO ifc_spaces SELECT s.guid, s.name, NULL, p.name, s.object_type, s.predefined_type, s.center_x, s.center_y, s.center_z, s.size_x, s.size_y, s.size_z FROM spatial_structure s LEFT JOIN spatial_structure p ON p.guid = s.parent_guid WHERE s.type='IfcSpace'");
  alt.run('DROP TABLE spatial_structure');
  const gB = RG.buildGraph(q(alt), { log: m => logsB.push(m) });
  const key = g => g.nodes.map(n => [n.guid, n.storey, +n.cx.toFixed(3), +n.cy.toFixed(3), n.rects.length].join('|')).sort();
  const kA = key(gA), kB = key(gB);
  const rooms = kA.length;
  ck('R1 same rooms', rooms > 0 && kA.length === kB.length && kA.every((k, i) => k === kB[i]), 'rooms original=' + kA.length + ' from ifc_spaces=' + kB.length + (kA.length !== kB.length || !kA.every((k, i) => k === kB[i]) ? ' first diff ' + (kA.find((k, i) => k !== kB[i]) || '') : ''));
  const e1 = g => g.edges.filter(e => e.kind === 'E1').map(e => [e.a, e.b, e.doorGuid].join('>')).sort();
  const eA = e1(gA), eB = e1(gB);
  ck('R2 same graph', eA.length > 0 && eA.length === eB.length && eA.every((k, i) => k === eB[i]), 'E1 edges original=' + eA.length + ' from ifc_spaces=' + eB.length);
  ck('R3 spatial_structure still wins', logsA.some(l => /§ROOM_GRAPH_SPACES from=spatial_structure/.test(l)) && logsB.some(l => /§ROOM_GRAPH_SPACES from=ifc_spaces/.test(l)), 'original: ' + (logsA.find(l => /ROOM_GRAPH_SPACES/.test(l)) || 'no line') + ' | opened: ' + (logsB.find(l => /ROOM_GRAPH_SPACES/.test(l)) || 'no line'));
  const none = new SQL.Database(fs.readFileSync(DB)); none.run('DROP TABLE spatial_structure');
  let gC = null, thrown = null; try { gC = RG.buildGraph(q(none), { log: m => logsC.push(m) }); } catch (e) { thrown = e.message; }
  ck('R4 neither table = empty graph, no throw', !thrown && gC && gC.nodes.length === 0, 'nodes=' + (gC ? gC.nodes.length : 'n/a') + (thrown ? ' threw ' + thrown : ''));
  console.log('§W_RGIS_VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' checks=4 fail=' + fails + ' rooms=' + rooms);
  process.exit(fails ? 1 : 0);
})();
