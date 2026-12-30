#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L66 (prompts/DXF2BIM_MODELLER_LANE.md §L66). Read the § lines after every run; exit code alone is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a converted house holds its DRAWN sanitary fixtures (§L46) and the PLB walk added its own WC + basin beside them in every
// bathroom (BIMCompiler PDF2BIM §84: 9 drawn + 6 walker items, sanitary twice). With each drawn fixture stating its IFC PredefinedType (element_predefined_type)
// and the rules pairing a device with it (rule_device_drawn), the walk must count the drawn ones as placed: no TOILET / SINK where one is drawn, the rest unchanged.
// Inputs: WALK_DB = the Viewer DB of a converted house WITH drawn fixtures (private: DE-1); PLAIN_DB (optional) = one with none (Compact 56) + PLAIN_PLB = its PLB count before.
// Absent WALK_DB -> §SKIP, INCONCLUSIVE.
// usage: NODE_PATH=~/bim-compiler/node_modules WALK_DB=<db> [PLAIN_DB=<db> PLAIN_PLB=6] node modeller/tests/witness_l66_drawn_counts.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), DB = process.env.WALK_DB || '', PLAIN = process.env.PLAIN_DB || '';
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
(async () => {
  if (!DB || !fs.existsSync(DB)) { console.log('§SKIP W-L66 no house DB (WALK_DB) (INCONCLUSIVE: nothing judged)'); process.exit(0); }
  const H = require(path.join(ROOT, 'modeller', 'tools', 'walk_node.js'));
  const SQL = await require(path.join(ROOT, 'common/lib/sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common/lib/sql-wasm.wasm')) });
  const name = 'CatalogueHouse_SH', log0 = console.log, logs = [];
  const quiet = f => { console.log = (...a) => logs.push(a.join(' ')); try { return f(); } finally { console.log = log0; } };
  const S = await H.loadStack(SQL); quiet(() => H.openBuildingRules(SQL, S, name));
  const count = (w, dev) => (w.placements || []).filter(p => p.device === dev).length;
  const walk = buf => { const from = logs.length, w = quiet(() => H.walkLive(SQL, S, 'PLB', buf, name, [])); return { w, s: H.summarize(w), lines: logs.slice(from) }; };
  // (a) the DB states each drawn fixture's PredefinedType
  const buf = new Uint8Array(fs.readFileSync(DB)), d0 = new SQL.Database(buf);
  const q = d0.exec("SELECT t.predefined_type, count(*) FROM element_predefined_type t JOIN elements_meta m ON m.guid = t.guid WHERE m.ifc_class = 'IfcSanitaryTerminal' GROUP BY 1");
  const by = {}; (q.length ? q[0].values : []).forEach(v => { by[v[0]] = v[1]; });
  const nDrawn = (d0.exec("SELECT count(*) FROM elements_meta WHERE ifc_class = 'IfcSanitaryTerminal'")[0] || { values: [[0]] }).values[0][0];
  if (!nDrawn) { console.log('§RESULT W-L66 VACUOUS: the DB holds no drawn IfcSanitaryTerminal'); process.exit(1); }
  ok('a every drawn IfcSanitaryTerminal states its PredefinedType (element_predefined_type)', Object.values(by).reduce((a, b) => a + b, 0) === nDrawn, 'drawn=' + nDrawn + ' typed=' + JSON.stringify(by));
  // (b) the walk counts them
  const A = walk(buf); const drawnLines = A.lines.filter(l => /§SCHED-DRAWN /.test(l)), tot = A.lines.find(l => /§SCHED-DRAWN-TOTAL/.test(l)) || '';
  drawnLines.forEach(l => log0(l.replace(/^.*§SCHED-DRAWN/, '§L66_LOG SCHED-DRAWN'))); log0('§L66_LOG ' + tot.replace(/^.*§/, '§'));
  const t = count(A.w, 'TOILET'), sk = count(A.w, 'SINK'), ft = count(A.w, 'FLOOR_TRAP');
  log0('§L66_WALK drawn-on TOILET=' + t + ' SINK=' + sk + ' FLOOR_TRAP=' + ft + ' placed=' + A.s.placed + ' provisional=' + A.s.provisional);
  // (c) falsifier: the same DB, its PredefinedType rows removed
  const d1 = new SQL.Database(buf); d1.run('DELETE FROM element_predefined_type'); const bare = d1.export(); d1.close();
  const F = walk(bare), ft_ = count(F.w, 'TOILET'), fs_ = count(F.w, 'SINK');
  log0('§L66_WALK falsifier TOILET=' + ft_ + ' SINK=' + fs_ + ' FLOOR_TRAP=' + count(F.w, 'FLOOR_TRAP') + ' placed=' + F.s.placed);
  ok('b no TOILET / SINK is added in a room whose drawing already shows one; the traps stay; 0 provisional', t === 0 && sk === 0 && ft > 0 && A.s.provisional === 0, 'TOILET=' + t + ' SINK=' + sk + ' FLOOR_TRAP=' + ft);
  ok('c falsifier: with no PredefinedType rows the walk adds TOILET + SINK again (the mechanism, not a coincidence)', ft_ > 0 && fs_ > 0 && ft_ + fs_ > t + sk, 'TOILET=' + ft_ + ' SINK=' + fs_);
  // (d) a house with no drawn fixtures walks as before
  if (PLAIN && fs.existsSync(PLAIN)) {
    const P = walk(new Uint8Array(fs.readFileSync(PLAIN)));
    ok('d a house with no drawn fixtures: PLB placed as before (' + (process.env.PLAIN_PLB || '?') + '), nothing counted', String(P.s.placed) === String(process.env.PLAIN_PLB) && !P.lines.some(l => /§SCHED-DRAWN disc/.test(l)), 'placed=' + P.s.placed);
  } else console.log('§SKIP d no PLAIN_DB (not judged)');
  console.log('§RESULT W-L66 judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS')); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§FAIL W-L66 crashed ' + String(e && e.stack || e).slice(0, 500)); process.exit(1); });
