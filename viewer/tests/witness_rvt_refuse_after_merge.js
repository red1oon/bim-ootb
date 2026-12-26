#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-REFUSE-MERGE. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-REFUSE-AFTER-MERGE. Read the § log after every run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a second .rvt merged into the open model draws the reader's stand-in boxes, because the refused list still belongs to the first file.
// PROVES: viewer/standin_box.js, viewer/nf_room.js
//   M1 first model refused · M2 rows added to the SAME database are judged at the next pass · M3 no change = the table is not read again
//   M4 another database / one without the table answer for themselves · RED the old key (the object only) misses the second model · WIRED streaming.js calls the rule
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const find = m => { for (const b of [ROOT, process.env.HOME + '/bim-compiler', process.env.HOME + '/bim-ootb']) { try { return require(require.resolve(m, { paths: [b] })); } catch (e) { /* next */ } } return null; };
const SB = require(path.join(ROOT, 'viewer', 'standin_box.js')), initSql = find('sql.js');
let fail = 0, judged = 0; const check = (id, ok, d) => { judged++; if (!ok) fail++; console.log((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + d); };
(async () => {
  if (!initSql) { console.log('§W_RVT_REFUSE_MERGE VERDICT INCONCLUSIVE sql.js not found'); process.exitCode = 2; return; }
  const SQL = await initSql(), BOX = 'partition_element_record_bbox', PS = 'RvtElementRecordGeometry';
  const mk = () => { const d = new SQL.Database(); d.run('CREATE TABLE element_psets (guid TEXT, pset TEXT, name TEXT, value TEXT)'); return d; };
  const put = (d, g, src, why) => { d.run('INSERT INTO element_psets VALUES (?,?,?,?)', [g, PS, 'BodySource', src]); if (why) d.run('INSERT INTO element_psets VALUES (?,?,?,?)', [g, PS, 'SavedMeshRefusal', why]); };
  let reads = 0; const q = d => s => { if (/pset = /.test(s)) reads++; const r = d.exec(s); return r.length ? r[0].values : []; };
  const names = c => c.rf ? Object.keys(c.rf.refused).sort().join(',') : '-';
  const db = mk(); put(db, 'pipe', BOX, 'partial: disconnected UV boundary'); put(db, 'wall', 'saved_graphics_mesh');
  const one = SB.refusedOf(db, q(db), null); check('M1', names(one) === 'pipe', 'first model refused=' + names(one));
  const r0 = reads, again = SB.refusedOf(db, q(db), one); check('M3', again === one && reads === r0, 'unchanged database: same list=' + (again === one) + ' table reads=' + (reads - r0));
  put(db, 'roof', BOX, 'partial: malformed ruled-surface edge'); put(db, 'door', BOX, 'no_saved_mesh');
  const two = SB.refusedOf(db, q(db), one); check('M2', names(two) === 'pipe,roof' && two.rf.outside === 1, 'after a merge refused=' + names(two) + ' outside_rule=' + (two.rf && two.rf.outside));
  const old = one.db === db ? one : two; check('RED', names(old) === 'pipe', 'keyed on the object only the roof is missed: refused=' + names(old));
  const d2 = mk(); put(d2, 'slab', BOX, 'partial: x'); const three = SB.refusedOf(d2, q(d2), two), d3 = new SQL.Database(), four = SB.refusedOf(d3, q(d3), three);
  check('M4', names(three) === 'slab' && four.rf === null, 'another database refused=' + names(three) + ' ; no table refused=' + names(four));
  // F1: Find's highlight asks the same rule, for a refused element and for a giant stand-in the stream dropped; a drawn element stays
  const rows = [['giant', 'h', 0, 0, 0, 0, 0, 0, 0, 0, 0, 'IfcProxy', 'X', 100, 100, 100]]; for (let i = 0; i < 30; i++) rows.push(['e' + i, 'n', 0, 0, i / 10, i / 10, 0, 0, 0, 0, 0, 'IfcWall', 'W', 1, 1, 1]);
  const ql = console.log; console.log = () => {}; const kept = SB.filterRows(rows, h => h === 'h', 'B'); console.log = ql;
  check('F1', kept.length === 30 && SB.leftOut('giant', two) && SB.leftOut('roof', two) && !SB.leftOut('wall', two) && !SB.leftOut('e3', two) && !SB.leftOut('roof', old), 'left out: giant, roof ; drawn: wall, e3 ; with the first file\'s list the roof would be lit');
  const room = fs.readFileSync(path.join(ROOT, 'viewer', 'nf_room.js'), 'utf8');
  check('F1_WIRED', /SB\.leftOut\(r\[0\], A\._rvtRefusedCache\)/.test(room), 'nf_room.js _buildShapeMeshes (every Find highlight) asks leftOut');
  const src = fs.readFileSync(path.join(ROOT, 'viewer', 'streaming.js'), 'utf8');
  check('WIRED', /_rvtRefusedCache = window\.StandinBox\.refusedOf\(A\.db, A\.dbQuery, A\._rvtRefusedCache\)/.test(src) && !/_rc\.db !== A\.db/.test(src), 'streaming.js asks refusedOf on every pass');
  console.log('§W_RVT_REFUSE_MERGE VERDICT ' + (fail ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE') + ' judged=' + judged + ' fail=' + fail); process.exitCode = fail ? 1 : 0;
})();
