// W-L65 (prompts/DXF2BIM_MODELLER_LANE.md §L65): a room whose boundary the 2D writer inferred (ring on A-AREA-DFLT, BIMCompiler PDF2BIM §82.3) is read as a room AND shown yellow.
// Proves / disproves: before §L65 the importer read only A-AREA, so an inferred room was lost (or, written on A-AREA, passed as a drawing fact).
//   R1 a ring + name on A-AREA-DFLT -> one room, inferred; its IfcSpace anchor carries _room.inferred
//   R2 the gate lists GAP:room_inferred (advisory: count 1, the name) and the verdict stays as without the ring
//   R3 falsifier: the same ring on A-AREA -> the room, NOT inferred, no advisory
//   R4 the published sample as is -> no room, no advisory (a set without the layer is unchanged)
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
const unmapped = x => JSON.stringify((x.r.verdict || {})).indexOf('A-AREA-DFLT') >= 0 && /layer_unmapped[^}]*A-AREA-DFLT|A-AREA-DFLT[^}]*neither mapped/.test(JSON.stringify(x.r.verdict));
const rA = rooms(A), rB = rooms(B), rC = rooms(C), gA = adv(A, 'GAP:room_inferred'), gB = adv(B, 'GAP:room_inferred'), gC = adv(C, 'GAP:room_inferred');
[A, B].forEach(x => x.log.filter(l => /§DXF-ROOM/.test(l)).forEach(l => console.log('  ' + l)));
ok('R1 a ring + name on A-AREA-DFLT is one room, inferred, its anchor carries _room.inferred', rA.length === 1 && rA[0].name === 'WOHNEN' && rA[0].inferred === true, JSON.stringify(rA));
ok('R2 the gate lists GAP:room_inferred (advisory, count 1, the name, its point = the room centre 3000, -2500 mm); the verdict = the one without the ring and the gate maps the layer (no layer_unmapped row names A-AREA-DFLT)', gA.length === 1 && gA[0].detail && gA[0].detail.count === 1 && /WOHNEN/.test(gA[0].detail.reason) && !!gA[0].pos && Math.abs(gA[0].pos.x - 3000) < 1 && Math.abs(gA[0].pos.y + 2500) < 1 && A.r.verdict.verdict === C.r.verdict.verdict && !unmapped(A),
  'pos=' + JSON.stringify(gA[0] && gA[0].pos) + ' advisory=' + JSON.stringify(gA.map(g => ({ count: g.detail && g.detail.count, reason: g.detail && g.detail.reason, blocking: g.blocking }))) + ' verdict ' + A.r.verdict.verdict + ' vs ' + C.r.verdict.verdict + ' A-AREA-DFLT unmapped=' + unmapped(A));
ok('R3 falsifier: the same ring on A-AREA is the room, not inferred, no advisory', rB.length === 1 && !rB[0].inferred && gB.length === 0, JSON.stringify(rB) + ' advisory=' + gB.length);
ok('R4 the published sample as is: no room, no advisory', rC.length === 0 && gC.length === 0, 'rooms=' + rC.length + ' advisory=' + gC.length);
console.log((fails ? '§W-L65 FAIL ' + fails : '§W-L65 PASS') + ' judged=' + judged);
process.exit(fails ? 1 : 0);
