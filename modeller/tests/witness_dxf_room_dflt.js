// W-L65 (prompts/DXF2BIM_MODELLER_LANE.md §L65): a room whose boundary the 2D writer inferred (ring on A-AREA-DFLT, BIMCompiler PDF2BIM §82.3) is read as a room AND shown yellow.
// Proves / disproves: before §L65 the importer read only A-AREA, so an inferred room was lost (or, written on A-AREA, passed as a drawing fact).
//   R1 a ring + name on A-AREA-DFLT -> one room, inferred; its IfcSpace anchor carries _room.inferred
//   R2 the gate lists GAP:room_inferred (advisory: count 1, the name) and the verdict stays as without the ring
//   R3 falsifier: the same ring on A-AREA -> the room, NOT inferred, no advisory
//   R4 the published sample as is -> its rooms (since #3916) are all inferred and all listed in the advisory; R1-R3 are deltas against it
// usage: node modeller/tests/witness_dxf_room_dflt.js   (public samples/german_house_scan; absent -> §SKIP, exit 2, INCONCLUSIVE)
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L65 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
// a 4 x 3 m ring inside the EG footprint (mm: the sheet's units), its name inside it
const ring = (layer) => ['0', 'LWPOLYLINE', '8', layer, '90', '4', '70', '1', '10', '1000', '20', '-1000', '10', '5000', '20', '-1000', '10', '5000', '20', '-4000', '10', '1000', '20', '-4000',
  '0', 'TEXT', '8', layer, '10', '2000', '20', '-2500', '30', '0', '40', '150', '1', 'WOHNEN'];
const add = (t, e) => { const L = t.split('\n'); const i = L.lastIndexOf('ENDSEC'); L.splice(i - 1, 0, ...e); return L.join('\n'); };
const run = (layer) => { const T = Object.assign({}, T0); if (layer) T['plan_eg.dxf'] = add(T['plan_eg.dxf'], ring(layer));
  const lg = console.log, log = []; console.log = s => log.push(String(s));
  try { const r = I.convert(I.readSheets(Object.keys(T).sort().map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); return { r, ops: I.toOps(r, {}), log }; } finally { console.log = lg; } };
const adv = (x, c) => (((x.r.verdict || {}).advisory) || []).filter(g => g.code === c);
const rooms = x => (x.ops.rooms || []).map(o => o.params._room);
const A = run('A-AREA-DFLT'), B = run('A-AREA'), C = run(null);
// the page found it, not this witness's first form: the gate's layer map must know the layer (a 'neither mapped nor excluded' defect blocks Convert); the raw sample is blocked in node
// with or without the ring, so 'the verdict is unchanged' alone judged nothing here (scope-blind): name the defect directly
// the published sample now CARRIES rooms (bim-ootb #3916: 8, every one inferred on A-AREA-DFLT), so each claim is the DELTA the ring makes against the sample as is (nightly 2026-12-12 R1-R4 read the pre-#3916 empty sample)
const key = o => o.params._room.name + '|' + o.params._room.area_m2, keys = x => (x.ops.rooms || []).map(key);
const added = (x) => { const base = keys(C).slice(); return (x.ops.rooms || []).filter(o => { const i = base.indexOf(key(o)); if (i >= 0) { base.splice(i, 1); return false; } return true; }); };
const rowEG = x => adv(x, 'GAP:room_inferred').find(g => g.sheet === 'plan_eg.dxf'), cnt = g => (g && g.detail && g.detail.count) || 0, tot = x => adv(x, 'GAP:room_inferred').reduce((n, g) => n + cnt(g), 0);
const aA = added(A), aB = added(B), baseRooms = rooms(C);
const unmapped = x => JSON.stringify((x.r.verdict || {}).blocking || []).indexOf('A-AREA-DFLT') >= 0 && /layer_unmapped[^}]*A-AREA-DFLT|A-AREA-DFLT[^}]*neither mapped/.test(JSON.stringify(x.r.verdict));
ok('R0 not vacuous: the sample as is carries rooms, and the ring adds exactly one to each of A and B', baseRooms.length > 0 && aA.length === 1 && aB.length === 1 && rooms(A).length === baseRooms.length + 1 && rooms(B).length === baseRooms.length + 1, 'sample rooms=' + baseRooms.length + ' added A=' + aA.length + ' B=' + aB.length);
const rA = aA.map(o => o.params._room), rB = aB.map(o => o.params._room);
ok('R1 a ring + name on A-AREA-DFLT is one NEW room, inferred, its anchor carries _room.inferred and stands at the ring centre (3.0, -2.5 m)', rA.length === 1 && rA[0].name === 'WOHNEN' && rA[0].inferred === true && Math.abs(aA[0].params.placement.x - 3) < 1e-3 && Math.abs(aA[0].params.placement.y + 2.5) < 1e-3, JSON.stringify(rA) + ' at ' + JSON.stringify(aA[0] && aA[0].params.placement));
const gEG = rowEG(A), g0 = rowEG(C);
ok('R2 the gate lists the ring in the plan_eg GAP:room_inferred row (advisory, count = the sample\'s + 1, the name WOHNEN in the row); every other row is the sample\'s; the verdict = the one without the ring and the gate maps the layer (no layer_unmapped row names A-AREA-DFLT)',
  !!gEG && cnt(gEG) === cnt(g0) + 1 && /WOHNEN/.test(gEG.detail.reason) && tot(A) === tot(C) + 1 && A.r.verdict.verdict === C.r.verdict.verdict && !unmapped(A),
  'EG row count ' + cnt(gEG) + ' (sample ' + cnt(g0) + ') total ' + tot(A) + ' (sample ' + tot(C) + ') verdict ' + A.r.verdict.verdict + ' vs ' + C.r.verdict.verdict + ' A-AREA-DFLT unmapped=' + unmapped(A));
ok('R3 falsifier: the same ring on A-AREA is the new room, NOT inferred, and the advisory total is the sample\'s (no new row item)', rB.length === 1 && rB[0].name === 'WOHNEN' && !rB[0].inferred && tot(B) === tot(C), JSON.stringify(rB) + ' advisory total ' + tot(B) + ' (sample ' + tot(C) + ')');
ok('R4 the published sample as is: every room it carries is inferred and listed in a GAP:room_inferred row (none passes as a drawn fact)', baseRooms.length > 0 && baseRooms.every(r => r.inferred === true) && tot(C) === baseRooms.length, 'rooms=' + baseRooms.length + ' inferred=' + baseRooms.filter(r => r.inferred).length + ' advisory total=' + tot(C));
console.log((fails ? '§W-L65 FAIL ' + fails : '§W-L65 PASS') + ' judged=' + judged);
process.exit(fails ? 1 : 0);
