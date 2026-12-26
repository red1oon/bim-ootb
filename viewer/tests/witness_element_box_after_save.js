// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ELEMENT-BOX-AFTER-SAVE. SCOPE: viewer/schedule_gate.js ensureElementBox(db). Read the § log after every run; the exit code is not evidence.
// ISSUE IT EXPOSES: a save (db.export()) drops every TEMP object of the open database. ensureElementBox remembered that it had made the TEMP view `element_box` and did not look whether it is still there,
// so after a save every 4D reader failed with "no such table: element_box": on a model whose schedule was first written by Find's cost, the Time Machine then said "no elements found".
// (EB1) the view answers. (EB2) after a save it answers again, with the same rows. (EB3) it is not made anew at every call: two calls without a save between make it once. RED: a save really drops the view (else EB2 judges nothing).
// Run: node viewer/tests/witness_element_box_after_save.js
'use strict';
const path = require('path'), { Witness } = require('../../witness_kit/contract');
const root = path.join(__dirname, '..', '..'), made = []; const log = console.log; console.log = (...a) => { if (/§ELEMENT_BOX view ready/.test(a[0])) made.push(a[0]); log(...a); };
global.window = global.window || global; require('../schedule_gate.js'); const SG = global.ScheduleGate || (typeof module !== 'undefined' && require('../schedule_gate.js'));
(async () => {
  const SQL = await require('sql.js')({ locateFile: f => path.join(root, 'node_modules/sql.js/dist', f) }), db = new SQL.Database(), rows = [], add = (claim, ok, value) => rows.push({ claim, verdict: ok ? 'PASS' : 'FAIL', value });
  db.exec("CREATE TABLE element_transforms (guid TEXT, center_x REAL, center_y REAL, center_z REAL, bbox_x REAL, bbox_y REAL, bbox_z REAL, transform_source TEXT); INSERT INTO element_transforms VALUES ('a',1,2,3,1,1,1,'mesh'),('b',4,5,6,1,1,1,'mesh'),('c',7,8,9,1,1,1,'composed_aggregate')");
  const read = () => { const n = SG.ensureElementBox(db); try { return n + ':' + JSON.stringify(db.exec('SELECT guid, center_x FROM ' + n + ' ORDER BY guid')[0].values); } catch (e) { return n + ':' + e.message; } };
  const r1 = read(); add('EB1', r1 === 'element_box:[["a",1],["b",4]]', r1); const r2 = read(); add('EB3', r2 === r1 && made.length === 1, 'made=' + made.length + ' after two calls');
  db.export(); let gone = ''; try { db.exec('SELECT 1 FROM temp.element_box'); } catch (e) { gone = e.message; } log('§W_ELEMENT_BOX_RED a_save_drops_the_view=' + !!gone + ' (' + gone + ')');
  const r3 = read(); add('EB2', !!gone && r3 === r1, r3); rows.forEach(r => log('§W_ELEMENT_BOX ' + r.claim + ' ' + r.verdict + ' | ' + r.value));
  const res = Witness('ELEMENT_BOX_AFTER_SAVE').population(() => rows).schema({ type: 'object', required: ['claim', 'verdict', 'value'], properties: { verdict: { enum: ['PASS', 'FAIL'] } } })
    .invariant('no claim is FAIL', a => a.every(x => x.verdict === 'PASS')).invariant('a save really drops the view', () => !!gone).redControl(a => { if (a.length) a[0].verdict = 'FAIL'; return a; }).run();
  log('§W_ELEMENT_BOX_VERDICT ' + (res && !res.fail && rows.every(r => r.verdict === 'PASS') ? 'PASS' : 'FAIL')); if (rows.some(r => r.verdict === 'FAIL')) process.exitCode = 1;
})();
