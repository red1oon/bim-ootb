#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-S75c (BIMCompiler prompts/PDF2BIM_VECTOR_PROBE.md §75). Read the § lines after every run; exit code alone is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a house converted from a catalogue floor plan had no rooms, so the walker could only place provisional items (§66.1). With named
// room rings on the plan (§L52) the walk must place INTO those rooms on the residential rules; the same DB with ifc_spaces emptied must place nothing that way.
// Input: WALK_DB = the Viewer DB of a converted house with rooms (private: maker geometry). Absent -> §SKIP, INCONCLUSIVE.
// usage: NODE_PATH=~/bim-compiler/node_modules WALK_DB=<viewer.db> node modeller/tests/witness_dw_house_rooms_walk.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), DB = process.env.WALK_DB || '';
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
(async () => {
  if (!DB || !fs.existsSync(DB)) { console.log('§SKIP W-S75c no house DB (WALK_DB) (INCONCLUSIVE: nothing judged)'); process.exit(0); }
  const H = require(path.join(ROOT, 'modeller', 'tools', 'walk_node.js'));
  const SQL = await require(path.join(ROOT, 'common/lib/sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common/lib/sql-wasm.wasm')) });
  const buf = new Uint8Array(fs.readFileSync(DB)), name = 'CatalogueHouse_SH';   // the name routes a single-family house to duplex_rules.db (WalkerDoctrine)
  const d0 = new SQL.Database(buf), q = d0.exec('SELECT guid, long_name, center_x, center_y, size_x, size_y FROM ifc_spaces');
  const rooms = {}; (q.length ? q[0].values : []).forEach(v => { rooms[v[0]] = { name: v[1], cx: v[2], cy: v[3], sx: v[4], sy: v[5] }; });
  d0.run('DELETE FROM ifc_spaces'); const bare = d0.export(); d0.close();
  const n = Object.keys(rooms).length;
  if (!n) { console.log('§RESULT W-S75c VACUOUS: the DB holds no room'); process.exit(1); }
  const logs = [], log0 = console.log; const quiet = f => { console.log = (...a) => logs.push(a.join(' ')); try { return f(); } finally { console.log = log0; } };
  const S = await H.loadStack(SQL); quiet(() => H.openBuildingRules(SQL, S, name));
  ok('R the residential rules are walked', logs.some(l => /§WALKNODE rules=duplex_rules\.db/.test(l)));
  const walk = (d, b) => quiet(() => H.walkLive(SQL, S, d, b, name, []));
  for (const d of ['PLB', 'ELEC']) {
    const from = logs.length, w = walk(d, buf), s = H.summarize(w);
    const typed = logs.slice(from).find(l => /§DW-SPACE-TYPE/.test(l)) || '';
    const inRoom = (w.placements || []).filter(p => { const r = rooms[p.spaceGuid]; return r && Math.abs(p.x - r.cx) <= r.sx / 2 + 0.05 && Math.abs(p.y - r.cy) <= r.sy / 2 + 0.05; }).length;
    log0('§HOUSE_ROOMS_WALK ' + d + ' rooms=' + n + ' mode=' + s.mode + ' placed=' + s.placed + ' provisional=' + s.provisional + ' inside their room=' + inRoom + ' | ' + typed.replace(/^.*§DW-SPACE-TYPE/, '').slice(0, 160));
    ok('S ' + d + ' every room gets a type (none left)', new RegExp('spaces=' + n + ' ').test(typed) && /left=\[\]/.test(typed));
    ok('P ' + d + ' places into the rooms: > 0 placed, 0 provisional, every item inside the room it names', s.placed > 0 && s.provisional === 0 && inRoom === s.count, 'placed=' + s.placed + ' inside=' + inRoom + '/' + s.count);
    const f = H.summarize(walk(d, bare));
    ok('F ' + d + ' with ifc_spaces emptied nothing is placed by room', f.sched === 0, 'sched=' + f.sched + ' placed=' + f.placed + ' provisional=' + f.provisional);
  }
  console.log('§RESULT W-S75c judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS')); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§FAIL W-S75c crashed ' + String(e && e.stack || e).slice(0, 500)); process.exit(1); });
