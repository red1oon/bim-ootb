#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-DW-SSCOLS (bim-compiler prompts/PDF2BIM_VECTOR_PROBE.md §66). Read the § lines after EVERY run; exit code alone is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the MEP walk of a house made by the DXF importer (the scanned German house DE-1, samples/german_house_scan) threw
// 'no such column: center_x' for PLB / ELEC / ACMV, because the Modeller's Viewer-DB export writes spatial_structure without room boxes and the walker's
// third room source queried them. With §SS-COLS every discipline must END (a result or an honest refusal), on the residential rules, with the space source logged.
// Input: the DB the page witness keeps (WALK_DB, default viewer/buildings/_w_scan_set_test.db written by witness_dxf_scan_set_page.js). Absent -> §SKIP, INCONCLUSIVE.
// usage: node modeller/tests/witness_dw_scan_house_walk.js        (run witness_dxf_scan_set_page.js with SCAN_SET_DIR=samples/german_house_scan first)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), DB = process.env.WALK_DB || path.join(ROOT, 'viewer', 'buildings', '_w_scan_set_test.db');
const H = require(path.join(ROOT, 'modeller', 'tools', 'walk_node.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(DB)) { console.log('§SKIP W-DW-SSCOLS no scan-house DB at ' + DB + ' (INCONCLUSIVE: nothing judged)'); process.exit(0); }
  const SQL = await require(path.join(ROOT, 'common/lib/sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common/lib/sql-wasm.wasm')) });
  const buf = new Uint8Array(fs.readFileSync(DB)), name = 'GermanHouse_SH';   // the name routes a single-family house to duplex_rules.db (common/walk_rules.js RESIDENTIAL_RE, WalkerDoctrine)
  const logs = [], log0 = console.log; console.log = (...a) => { logs.push(a.join(' ')); log0(...a); };
  const S = await H.loadStack(SQL); H.openBuildingRules(SQL, S, name);
  ok('R the residential rules are the ones walked', logs.some(l => /§WALKNODE rules=duplex_rules\.db/.test(l)));
  const res = {};
  for (const d of ['PLB', 'ELEC', 'ACMV', 'FP']) {
    try { const s = H.summarize(H.walkLive(SQL, S, d, buf, name, [])); res[d] = s; console.log('§DW_SCAN_HOUSE ' + d + ' mode=' + s.mode + ' count=' + s.count + ' provisional=' + s.provisional + ' refused=' + s.refused + (s.reason ? ' reason=' + s.reason : '')); }
    catch (e) { res[d] = { error: String(e).slice(0, 200) }; console.log('§DW_SCAN_HOUSE ' + d + ' ERROR ' + res[d].error); }
  }
  ['PLB', 'ELEC', 'ACMV'].forEach(d => ok('W1 ' + d + ' ends with a result or an honest refusal, never a thrown query', !res[d].error && (res[d].count > 0 || res[d].refused === true), JSON.stringify(res[d]).slice(0, 200)));
  ok('W2 the walker says why spatial_structure is not a room source', logs.some(l => /§DW-SPACE-SOURCE spatial_structure has no room boxes/.test(l)));
  // what this does NOT claim: the house has no rooms (no IfcSpace from the DXF Convert), so every placement is provisional (measured band); that is the next gap, not a pass
  ok('W3 honest: with no rooms nothing is counted as placed, only provisional', ['PLB', 'ELEC'].every(d => !res[d].error && res[d].placed === 0 && res[d].provisional === res[d].count));
  console.log = log0; console.log(`§RESULT W-DW-SSCOLS judged=${judged} fails=${fails} ${fails ? 'FAIL' : 'PASS'}`); process.exit(fails ? 1 : 0);
})();
