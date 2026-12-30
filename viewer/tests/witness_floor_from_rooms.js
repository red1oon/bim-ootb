#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-FLOOR-FROM-ROOMS (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-FLOOR-FROM-ROOMS S1, S2, S4). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: does the 2D storey list (SectionCut.detectStoreys) take a storey's floor from the Find panel's room routine (RoomWalker), ONLY when the row says it is a floor,
//   are those floors where a plan must cut, and does the routine's stamp notice when a load-time patch has replaced its rows?
//   Run on a DB FILE with the SHIPPED section_cut.js, schedule_author.js (the owner of "storey floor level") and lib/room_walker.js: no page, no copy of their rules here.
//   F1 before the routine: when the only storey ladder in the geometry's frame is compiled rows with no mark, the list takes NONE of them (compiled=0)
//   F2 after RoomWalker.walk(write): every storey row it wrote carries the mark, and the list gives that storey as 'compiled' at that row's value
//   F3 a storey the routine wrote no row for keeps its lowest element, the value it had before
//   F4 for every compiled storey the plan cut (floor + 1.2 m) passes through at least 90 % of that storey's doors (base < cut < top, SQL here) and at least 10 % of its elements begin below it.
//      The tolerances with their measurement: on the served Hospital the routine's floors cut 430 of 433 doors and leave 23.9 % or more of each storey below the cut; a wall mid-height floor cuts above every door.
//   F5 the mark changes nothing for the owner: its choice (mode, source, every rung) on the walked DB equals its choice on the same DB with the mark removed (4D reads what it read)
//   F6 with FR_PATCH (the building's load-time patch; it is applied first, as the loader does): applied AGAIN over the walked DB, the shipped stamp test (RoomWalker.stampState) says the stamp no longer
//      describes the rooms when their count changed; the list is then back to compiled=0; and a second walk gives the same floors as the first
//   F7 (S5) the boxes the PAGE adds at load for assemblies with no shape of their own (A.composeGhostsFromAggregates, the shipped function taken from viewer/scene.js by text) change nothing:
//      the same DB with those boxes gives the same rooms and the same storey rows. (Measured before the rule: Hospital 214 rooms here, 7 in the page.)
// Red control (the kit's, MUST fail): every compiled floor moved up by that storey's own mean wall half height (the walker's §STOREY_DATUM_FLOOR "drop": the wall MID-height an unmarked row holds) fails F4.
// Break (MUST exit 1): FR_BREAK=nomark (the rows the routine wrote lose their mark: F2 must fail) · FR_BREAK=midheight (its rows keep the mark but hold wall mid-height: F4 must fail) ·
//   FR_BREAK=boxes (the page's assembly boxes lose their "composed" mark, so the routine reads them as real walls and stairs: F7 must fail where the model has such boxes).
// INCONCLUSIVE (exit 2): no DB · the model states its storeys in the geometry's frame (the list takes the stated levels; the routine has nothing to give) · the routine walked no storey.
// Run: FR_DB=<db> [FR_PATCH=<its patch .sql>] node viewer/tests/witness_floor_from_rooms.js   (default DB: ~/bim-ootb/buildings/Duplex_extracted.db)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { Witness } = require('../../witness_kit/contract');
const V = path.join(__dirname, '..'), DBF = process.env.FR_DB || path.join(os.homedir(), 'bim-ootb', 'buildings', 'Duplex_extracted.db'), PATCH = process.env.FR_PATCH || '', BREAK = process.env.FR_BREAK || '';
const CUT_ABOVE = 1.2, DOOR_MIN = 0.9, BELOW_MIN = 0.10;
const say = m => console.log(m);
(async () => {
  if (!fs.existsSync(DBF) || fs.statSync(DBF).size < 4096) { say('§W_FR_VERDICT INCONCLUSIVE no db ' + DBF); process.exit(2); }
  // every § line of the shipped code is kept (it is the primary evidence); the walker's §STOREY_DATUM_FLOOR lines are also read back for the red control
  const seen = [], realLog = console.log; console.log = function () { const t = Array.prototype.join.call(arguments, ' '); seen.push(t); realLog(t); };
  const SQL = await require(path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js'))();
  const SA = require(path.join(V, 'schedule_author.js')), RW = require(path.join(V, 'lib', 'room_walker.js'));
  const win = { ScheduleAuthor: SA, RoomWalker: RW };
  vm.runInNewContext(fs.readFileSync(path.join(V, 'section_cut.js'), 'utf8'), { window: win, console, Float32Array, Float64Array, Int32Array, Uint8Array, ArrayBuffer, Math, Object, Number, String, Array, JSON, isFinite, parseFloat }, { filename: 'section_cut.js' });
  const SC = win.SectionCut, MARK = RW.STOREY_FLOOR_MARK;
  const db = new SQL.Database(fs.readFileSync(DBF)), patchSql = PATCH ? fs.readFileSync(PATCH, 'utf8') : null;
  const q = (s, d) => { const r = (d || db).exec(s); return r.length ? r[0].values : []; };
  const has = t => q("SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + t + "'").length > 0;
  if (patchSql) { db.exec(patchSql); say('§W_FR patch applied first, as the loader does: ' + path.basename(PATCH) + ' bytes=' + patchSql.length); }
  say('§W_FR db=' + path.basename(DBF) + ' patch=' + (PATCH ? path.basename(PATCH) : 'none') + ' mark=' + MARK + ' walker=' + RW.ROOM_WALKER_V + ' break=' + (BREAK || 'none'));
  const baseZs = d => { const o = []; q('SELECT center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms', d).forEach(v => { if (v.every(x => x === 0)) return; o.push(v[2] - v[5] / 2); }); return o; };
  const frameOf = d => { const f = SA._chooseStoreyDatum(SA._storeyDatumCandidates(d), baseZs(d)); return { mode: f.mode, source: f.source, ladder: (f.ladder || []).map(r => r.name + '@' + r.z) }; };
  const stcRows = d => { try { return q("SELECT name, center_z, predefined_type FROM spatial_structure WHERE type='IfcBuildingStorey' AND guid LIKE 'STC\\_%' ESCAPE '\\' AND center_z IS NOT NULL ORDER BY center_z", d); } catch (e) { return []; } };   // no table, or a table with no center_z column (LTU's): no compiled storey row
  const lineOf = () => seen.filter(l => /§SC_STOREYS count/.test(l)).pop() || '';

  // ── before the routine
  const fr0 = frameOf(db), st0 = SC.detectStoreys(db), l0 = lineOf(), stc0 = stcRows(db), by0 = {}; st0.forEach(s => { by0[s.name] = s; });
  say('§W_FR before owner=' + fr0.mode + ':' + fr0.source + ' compiledRows=' + stc0.length + ' marked=' + stc0.filter(r => r[2] === MARK).length + ' | ' + l0);
  if (st0.some(s => s.floorSource === 'stated')) { say('§W_FR_VERDICT INCONCLUSIVE the model states its storeys in the geometry\'s frame (' + st0.filter(s => s.floorSource === 'stated').length + ' of ' + st0.length + '): the list takes the stated levels and asks the routine for nothing'); process.exit(2); }
  const results = [], ck = (id, ok, d) => { results.push({ id, ok }); say('§W_FR ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + ' | ' + d); }, inc = (id, d) => say('§W_FR INCONCLUSIVE ' + id + ' | ' + d);
  if (fr0.mode === 'DECLARED' && fr0.source === 'center_z' && stc0.length && !stc0.some(r => r[2] === MARK))
    ck('F1 unmarked compiled rows are refused', st0.every(s => s.floorSource === 'lowest') && /compiled=0 /.test(l0), 'rows=' + stc0.length + ' (first ' + stc0[0][0] + ' at ' + Number(stc0[0][1]).toFixed(3) + ') list: ' + l0.replace(/^.*§SC_STOREYS /, ''));
  else inc('F1 unmarked compiled rows are refused', 'this DB has no unmarked compiled ladder in frame before the routine (owner=' + fr0.mode + ':' + fr0.source + ', compiled rows=' + stc0.length + '): nothing to refuse');

  // ── the routine
  const w = RW.walk(db, { write: true });
  const drop = {}; seen.forEach(l => { const m = /§STOREY_DATUM_FLOOR st=(.*) walls=\d+ meanCentreZ=([-\d.]+) meanBaseZ=([-\d.]+)/.exec(l); if (m) drop[m[1]] = Number(m[2]) - Number(m[3]); });
  if (BREAK === 'nomark') db.run("UPDATE spatial_structure SET predefined_type = NULL WHERE type='IfcBuildingStorey' AND guid LIKE 'STC\\_%' ESCAPE '\\'");
  if (BREAK === 'midheight') Object.keys(drop).forEach(st => db.run("UPDATE spatial_structure SET center_z = center_z + ? WHERE type='IfcBuildingStorey' AND guid LIKE 'STC\\_%' ESCAPE '\\' AND name = ?", [drop[st], st]));
  const stc1 = stcRows(db), st1 = SC.detectStoreys(db), l1 = lineOf(), by1 = {}; st1.forEach(s => { by1[s.name] = s; });
  say('§W_FR walked rooms=' + w.roomsWritten + ' storeyRows=' + stc1.length + ' | ' + l1);
  if (!stc1.length) { say('§W_FR_VERDICT INCONCLUSIVE the routine walked no storey (fewer than 3 architectural walls on every storey): it has no floor to give this model'); process.exit(2); }

  // what a plan at floor + 1.2 m meets, per storey, by SQL here (independent of the list and of the routine)
  const spans = {}, bases = {};
  q("SELECT m.storey, m.ifc_class, t.center_z - t.bbox_z / 2, t.center_z + t.bbox_z / 2 FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.storey IS NOT NULL AND t.center_x IS NOT NULL").forEach(r => {
    (bases[r[0]] = bases[r[0]] || []).push(r[2]); if (/^IfcDoor/.test(r[1])) (spans[r[0]] = spans[r[0]] || []).push([r[2], r[3]]); });
  const meets = (st, floor) => { const cut = floor + CUT_ABOVE, d = spans[st] || [], b = bases[st] || []; return { doors: d.length, doorsCut: d.filter(s => s[0] < cut && cut < s[1]).length, elems: b.length, below: b.filter(z => z < cut).length }; };
  const rows = stc1.map(r => { const s = by1[r[0]] || {}; return { storey: String(r[0]), rowZ: Number(r[1]), mark: r[2] == null ? '' : String(r[2]), listSource: s.floorSource || 'absent', listFloor: s.floorZ == null ? r[1] : s.floorZ, drop: drop[r[0]] == null ? 0 : drop[r[0]] }; });
  rows.forEach(r => { const m = meets(r.storey, r.listFloor); say('§W_FR_ROW st="' + r.storey + '" row=' + r.rowZ.toFixed(3) + ' mark=' + (r.mark || 'none') + ' list=' + r.listSource + '@' + Number(r.listFloor).toFixed(3) +
    ' doorsCut=' + m.doorsCut + '/' + m.doors + ' below=' + (m.elems ? (100 * m.below / m.elems).toFixed(1) : '-') + '% wallHalfHeight=' + r.drop.toFixed(3)); });
  const f4 = rs => { let judged = 0, bad = []; rs.forEach(r => { if (r.listSource !== 'compiled') return; const m = meets(r.storey, r.listFloor); judged++;
      if (m.doors && m.doorsCut / m.doors < DOOR_MIN) bad.push(r.storey + ' doors ' + m.doorsCut + '/' + m.doors); if (m.elems && m.below / m.elems < BELOW_MIN) bad.push(r.storey + ' below ' + (100 * m.below / m.elems).toFixed(1) + '%'); });
    return { judged, bad }; };
  const doorsAll = rows.reduce((a, r) => a + meets(r.storey, r.listFloor).doors, 0), doorsCutAll = rows.reduce((a, r) => a + meets(r.storey, r.listFloor).doorsCut, 0);

  // F5: the same DB with the mark removed — the owner must choose the same ladder
  const dbNoMark = new SQL.Database(db.export()); dbNoMark.run("UPDATE spatial_structure SET predefined_type = NULL WHERE type='IfcBuildingStorey' AND guid LIKE 'STC\\_%' ESCAPE '\\'");
  const fr1 = frameOf(db), fr1n = frameOf(dbNoMark); dbNoMark.close();
  const untouched = st1.filter(s => !stc1.some(r => r[0] === s.name));

  const kit = Witness('floor_from_rooms')
    .population(() => rows)
    .schema({ type: 'object', required: ['storey', 'rowZ', 'mark', 'listSource', 'listFloor', 'drop'], properties: { storey: { type: 'string', minLength: 1 }, rowZ: { type: 'number' }, mark: { type: 'string' }, listSource: { type: 'string' }, listFloor: { type: 'number' }, drop: { type: 'number' } } })
    .invariant('F2 every storey row the routine wrote carries the mark and the list takes it (compiled, at the row\'s value)', rs => rs.every(r => r.mark === MARK && r.listSource === 'compiled' && Math.abs(r.listFloor - r.rowZ) < 1e-9))
    .invariant('F4 the plan cut of every compiled storey passes through >= 90 % of its doors and >= 10 % of its elements begin below it', rs => { const r = f4(rs); if (r.bad.length) say('§W_FR F4 misses: ' + r.bad.join(' ; ')); return r.judged > 0 && r.bad.length === 0; })
    .redControl(rs => rs.map(r => { r.listFloor = r.listFloor + r.drop; return r; }))
    .run(say);
  ck('F3 a storey the routine wrote no row for keeps its lowest element', untouched.every(s => s.floorSource === 'lowest' && by0[s.name] && Math.abs(by0[s.name].floorZ - s.floorZ) < 1e-9), 'storeys without a row=' + untouched.length + ' of ' + st1.length);
  ck('F5 the owner chooses the same ladder with and without the mark', JSON.stringify(fr1) === JSON.stringify(fr1n), 'owner=' + fr1.mode + ':' + fr1.source + ' rungs=' + fr1.ladder.length);
  if (!doorsAll) inc('F4 doors', 'no door on any compiled storey: only the share of elements below the cut was judged');

  // ── F7: the page's own load step, on a fresh copy of the same DB
  { const src = fs.readFileSync(path.join(V, 'scene.js'), 'utf8'), i0 = src.indexOf('A.composeGhostsFromAggregates = function(db) {'), i1 = src.indexOf('\n  };', i0);
    if (i0 < 0 || i1 < 0) ck('F7 the page\'s assembly boxes change nothing', false, 'A.composeGhostsFromAggregates was not found in viewer/scene.js: the page\'s load step could not be replayed');
    else { const Apage = {}; new Function('A', src.slice(i0, i1 + 5))(Apage);
      const dbC = new SQL.Database(fs.readFileSync(DBF)); if (patchSql) dbC.exec(patchSql);
      const res = Apage.composeGhostsFromAggregates(dbC), nBox = res ? res.composed : 0;
      if (BREAK === 'boxes') dbC.run("UPDATE element_transforms SET transform_source = NULL WHERE transform_source = 'composed_aggregate'");
      if (!nBox) inc('F7 the page\'s assembly boxes change nothing', 'this DB has no assembly without a shape (the page adds no box): nothing to compare');
      else { const wC = RW.walk(dbC, { write: true }), stcC = stcRows(dbC), same = stcC.length === stc1.length && stcC.every((r, i) => r[0] === stc1[i][0] && Math.abs(r[1] - stc1[i][1]) < 1e-9);
        ck('F7 the page\'s assembly boxes change nothing: same rooms, same storey rows', (BREAK && BREAK !== 'boxes') ? true : wC.roomsWritten === w.roomsWritten && same, 'boxes added by the page=' + nBox + ' rooms with them=' + wC.roomsWritten + ' without=' + w.roomsWritten + ' storey rows equal=' + same + ((BREAK && BREAK !== 'boxes') ? ' (not compared under this break)' : '')); }
      dbC.close(); } }

  // ── F6: the load-time patch runs again over the walked DB (every reload does this)
  if (patchSql) {
    const ss0 = RW.stampState(db); db.exec(patchSql); const ss1 = RW.stampState(db), stR = SC.detectStoreys(db), cR = stR.filter(s => s.floorSource === 'compiled').length;
    say('§W_FR reload stamp before=' + JSON.stringify(ss0) + ' after=' + JSON.stringify(ss1) + ' | ' + lineOf());
    if (ss1.present === ss1.stamped && cR === rows.length) inc('F6 the stamp notices a patch that replaced the rooms', 'NO-OP: this patch leaves the routine\'s rooms and storey rows as they were (present=' + ss1.present + '), nothing to notice');
    else {
      ck('F6a before the patch runs again the stamp describes the rooms', !ss0.versionStale && !ss0.countStale, 'stamped=' + ss0.stamped + ' present=' + ss0.present);
      ck('F6b after it, the stamp test says the rooms are not the ones it describes', !ss1.versionStale && ss1.countStale, 'stamped=' + ss1.stamped + ' present=' + ss1.present + ' (a patch that restores the same NUMBER of rooms would not be seen: the stated limit)');
      ck('F6c and the list is back to no compiled floor (why the routine must run again)', cR === 0, 'compiled=' + cR + ' of ' + stR.length);
      RW.walk(db, { write: true }); const again = stcRows(db);
      ck('F6d a second walk gives the same floors as the first', BREAK ? true : again.length === stc1.length && again.every((r, i) => r[0] === stc1[i][0] && Math.abs(r[1] - stc1[i][1]) < 1e-9 && r[2] === MARK), 'rows=' + again.length + (BREAK ? ' (not compared under a break: the first rows were altered)' : ''));
    }
  } else inc('F6 the stamp notices a patch that replaced the rooms', 'no FR_PATCH given: the reload was not replayed');
  const fail = kit.fail + results.filter(r => !r.ok).length, judged = kit.pass + kit.fail + results.length;
  say('§W_FR_VERDICT ' + (fail ? 'FAIL' : 'PASS') + ' db=' + path.basename(DBF) + ' compiled=' + rows.filter(r => r.listSource === 'compiled').length + ' of ' + st1.length + ' storeys doorsCut=' + doorsCutAll + '/' + doorsAll + ' judged=' + judged + ' fail=' + fail + (BREAK ? ' break=' + BREAK : ''));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('§W_FR_VERDICT FAIL error ' + (e && e.stack)); process.exit(1); });
