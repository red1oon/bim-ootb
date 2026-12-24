#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-FIND-LAYERS. SPEC: prompts/RVT_LANE.md §RVT-FROM-2D, "§RVT-FIND-LAYERS — SPEC" (FL1-FL6). READ THE LOG; the exit code is not evidence.
// Implementing RVT_LANE.md §RVT-FIND-LAYERS — Witness: W-RVT-FIND-LAYERS
// ISSUE THIS PROVES OR DISPROVES: on a model opened from its .rvt, is every layer the Viewer's Find panel can show there wherever it is there on
//   Revit's own IFC of the same model; and where the file's IFC states no storey or room, does the Find panel's own routine give them?
//   A wrong answer shows as a layer with rows on Revit's route and none on ours (EMPTY), or a routine that walks nothing.
//   Both routes are Viewer DBs made BEFORE this witness by the shipped import route (viewer/import_worker.js + import_db_builder.js); it starts no reader.
//   FL1 storeys: the shipped 2D storey list (SectionCut.detectStoreys) on each DB: storeys listed, of them taken as the file's stated level; elements bound to a storey
//   FL2 grid axes (ifc_grid_axis)
//   FL3 rooms the file states (what the Room layer's probe asks for, viewer/nf_tree_lens.js _probeLenses: IfcSpace rows that are not compiled, ifc_spaces)
//   FL4 materials: elements with material_name (the Material layer's probe)
//   FL5 the Find panel's own routine on a COPY of each DB (RoomWalker.walk(db, {write:true}), the shipped file): rooms compiled, storey rows written, floors the list then takes as compiled
//   FL6 not judged in node, printed as such: the Phase layer; several models opened in one scene (both are page code)
// Cell per layer: SAME (equal counts) | SHORT r (ours fewer; printed, not judged: no tolerance before the first run shows the spread) | MORE | EMPTY (ours 0, Revit's > 0: a gap) | NEITHER
// Verdict: FAIL while any EMPTY stands (a parity witness: its FAIL is the queue). A layer NEITHER on every model = that layer INCONCLUSIVE, never PASS.
// Red control (the kit's, MUST fail): our count set to 0 on a layer where both routes have rows. Break (MUST exit 1): FL_BREAK=nostorey empties the storey column of OUR DB before FL1.
// usage: FL_PAIRS="label=/ours.db|/revit.db;…" [FL_BREAK=nostorey] node viewer/tests/witness_rvt_find_layers.js     (counts only; private DBs stay outside the repo)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { Witness } = require('../../witness_kit/contract');
const V = path.join(__dirname, '..'), BREAK = process.env.FL_BREAK || '';
const PAIRS = (process.env.FL_PAIRS || '').split(';').filter(x => x.includes('=')).map(x => { const i = x.indexOf('='); const [a, b] = x.slice(i + 1).split('|'); return { label: x.slice(0, i), ours: a, revit: b }; });
const say = m => console.log(m);
(async () => {
  if (!PAIRS.length || !PAIRS.some(p => fs.existsSync(p.ours) && fs.existsSync(p.revit))) { say('§W_RVT_FL verdict=INCONCLUSIVE no pair of DBs given (FL_PAIRS)'); process.exit(2); }
  const quiet = [], realLog = console.log;
  const SQL = await require(path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js'))();
  const SA = require(path.join(V, 'schedule_author.js')), RW = require(path.join(V, 'lib', 'room_walker.js'));
  const win = { ScheduleAuthor: SA, RoomWalker: RW };
  vm.runInNewContext(fs.readFileSync(path.join(V, 'section_cut.js'), 'utf8'), { window: win, console, Float32Array, Float64Array, Int32Array, Uint8Array, ArrayBuffer, Math, Object, Number, String, Array, JSON, isFinite, parseFloat }, { filename: 'section_cut.js' });
  const SC = win.SectionCut;
  const hush = fn => { console.log = function () { quiet.push(Array.prototype.join.call(arguments, ' ')); }; try { return fn(); } finally { console.log = realLog; } };
  const layersOf = (file, isOurs) => {
    const db = new SQL.Database(fs.readFileSync(file));
    const q1 = s => { try { const r = db.exec(s); return r.length ? Number(r[0].values[0][0]) : 0; } catch (e) { return 0; } };
    if (isOurs && BREAK === 'nostorey') db.run('UPDATE elements_meta SET storey = NULL');
    const L = {};
    L.elements = q1('SELECT COUNT(*) FROM elements_meta');
    const st0 = hush(() => SC.detectStoreys(db));
    L.storeys_listed = st0.length; L.storeys_stated = st0.filter(s => s.floorSource === 'stated').length;
    L.elements_on_a_storey = q1("SELECT COUNT(*) FROM elements_meta WHERE storey IS NOT NULL AND storey <> '' AND storey <> 'Unknown'");
    L.grid_axes = q1('SELECT COUNT(*) FROM ifc_grid_axis');
    L.rooms_stated = Math.max(q1("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid NOT LIKE 'RM\\_%' ESCAPE '\\'"), q1('SELECT COUNT(*) FROM ifc_spaces'));
    L.elements_with_material = q1('SELECT COUNT(*) FROM elements_meta WHERE material_name IS NOT NULL');
    let w = null, err = '';
    try { w = hush(() => RW.walk(db, { write: true })); } catch (e) { err = String(e && e.message).slice(0, 120); }
    L.routine_rooms = w ? (w.roomsWritten || 0) : 0;
    L.routine_storey_rows = q1("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcBuildingStorey' AND guid LIKE 'STC\\_%' ESCAPE '\\'");
    const st1 = hush(() => SC.detectStoreys(db));
    L.floors_after_routine = st1.filter(s => s.floorSource === 'stated' || s.floorSource === 'compiled').length;
    L.elements_in_a_room_after_routine = q1('SELECT COUNT(DISTINCT element_guid) FROM rel_contained_in_space') || q1('SELECT COUNT(*) FROM rel_contained_in_space');
    db.close();
    return { L, err, mb: Math.round(fs.statSync(file).size / 1048576) };
  };
  const cell = (o, r) => !o && !r ? 'NEITHER' : !o && r ? 'EMPTY' : o === r ? 'SAME' : o < r ? 'SHORT ' + (o / r).toFixed(2) : 'MORE';
  const rows = [];
  for (const p of PAIRS) {
    if (!(fs.existsSync(p.ours) && fs.existsSync(p.revit))) { say('§W_RVT_FL model=' + p.label + ' INCONCLUSIVE a DB is missing'); continue; }
    const a = layersOf(p.ours, true), b = layersOf(p.revit, false);
    say('§W_RVT_FL model=' + p.label + ' ours: ' + a.mb + ' MB elements=' + a.L.elements + (a.err ? ' routine_error="' + a.err + '"' : '') + ' | revit: ' + b.mb + ' MB elements=' + b.L.elements + (b.err ? ' routine_error="' + b.err + '"' : '') + ' break=' + (BREAK || 'none'));
    Object.keys(a.L).filter(k => k !== 'elements').forEach(k => { const c = cell(a.L[k], b.L[k]); rows.push({ model: p.label, layer: k, ours: a.L[k], revit: b.L[k], cell: c });
      say('§W_RVT_FL_ROW model=' + p.label + ' layer=' + k + ' ours=' + a.L[k] + ' revit=' + b.L[k] + ' → ' + c); });
  }
  say('§W_RVT_FL6 NOT JUDGED in node: the Phase layer (the Time Machine\'s generator is page code); models opened beside each other in one scene (importMultiIFC is page code)');
  if (!rows.length) { say('§W_RVT_FL verdict=INCONCLUSIVE no model judged'); process.exit(2); }
  const layers = [...new Set(rows.map(r => r.layer))];
  const vacuous = layers.filter(k => rows.filter(r => r.layer === k).every(r => r.cell === 'NEITHER'));
  layers.forEach(k => { const rs = rows.filter(r => r.layer === k), n = c => rs.filter(r => r.cell.startsWith(c)).length;
    say('§W_RVT_FL_LAYER layer=' + k + ' models=' + rs.length + ' SAME=' + n('SAME') + ' SHORT=' + n('SHORT') + ' MORE=' + n('MORE') + ' EMPTY=' + n('EMPTY') + ' NEITHER=' + n('NEITHER') + (vacuous.includes(k) ? ' → INCONCLUSIVE (vacuous: no model has it on either route)' : '')); });
  const gaps = rows.filter(r => r.cell === 'EMPTY');
  const res = Witness('RVT_FIND_LAYERS')
    .population(() => rows)
    .schema({ type: 'object', required: ['model', 'layer', 'ours', 'revit', 'cell'], properties: { ours: { type: 'integer', minimum: 0 }, revit: { type: 'integer', minimum: 0 } } })
    .invariant('no layer is EMPTY on the .rvt route where Revit\'s own IFC of the same model has it', rs => rs.every(r => !(r.ours === 0 && r.revit > 0)))
    .redControl(rs => { const i = rs.findIndex(r => r.ours > 0 && r.revit > 0); if (i >= 0) rs[i].ours = 0; return rs; })
    .run();
  say('§W_RVT_FL verdict=' + (gaps.length ? 'FAIL gaps=' + gaps.length + ' ' + gaps.map(g => g.model + ':' + g.layer).join(',') : 'PASS') + (vacuous.length ? ' ; INCONCLUSIVE layers=' + vacuous.join(',') : '') + ' ; models=' + new Set(rows.map(r => r.model)).size + ' rows=' + rows.length + ' kit pass=' + res.pass + ' fail=' + res.fail);
  process.exit(gaps.length || res.fail ? 1 : 0);
})().catch(e => { console.log('§W_RVT_FL verdict=ERROR ' + (e && e.stack || e)); process.exit(3); });
