#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L52 (prompts/DXF2BIM_MODELLER_LANE.md §L52). Read the log after every run.
// ISSUE THIS PROVES OR DISPROVES: a converted drawing had no rooms, so the walker could type none. Does the reader take exactly the named closed rings of the room layer, and nothing else?
// usage: node modeller/tests/witness_dxf_rooms.js
'use strict';
const path = require('path'), STR = require(path.join(__dirname, '..', 'dxf2bim', 'dxf2stair.js'));
let fail = 0, pass = 0; const eq = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; console.log((ok ? '  PASS ' : '  ✗ FAIL ') + n + ' got=' + JSON.stringify(got) + (ok ? '' : ' want=' + JSON.stringify(want))); };
const ring = (x0, y0, x1, y1, layer, open) => ({ type: 'LWPOLYLINE', layer: layer || 'A-AREA', shape: !open, vertices: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }] });
const text = (t, x, y, layer) => ({ type: 'TEXT', layer: layer || 'A-AREA', text: t, startPoint: { x, y } });
const mtext = (t, x, y) => ({ type: 'MTEXT', layer: 'A-AREA', text: t, position: { x, y } });
if (!STR.rooms) { console.log('  ✗ FAIL Dxf2Stair.rooms is absent\n§W-L52 FAIL'); process.exit(1); }
const run = (ents, layers) => STR.rooms(ents, 0.001, layers);
console.log('R1 a named ring is a room; lines join top to bottom; an area line is not a name');
let r = run([ring(0, 0, 4000, 3000), text('Küche', 2000, 1500), text('12,00 m²', 2000, 1200)]);
eq('one room', r.rooms.map(x => [x.name, x.box]), [['Küche', [0, 0, 4, 3]]]);
r = run([ring(0, 0, 4000, 3000), text('Essen', 2000, 900), text('Wohnen', 2000, 2100)]); eq('joined top first', r.rooms.map(x => x.name), ['Wohnen/Essen']);
r = run([ring(0, 0, 4000, 3000), mtext('{\\fArial;Bad}\\P7.80', 2000, 1500)]); eq('MTEXT codes stripped, its area line dropped', r.rooms.map(x => x.name), ['Bad']);
r = run([ring(0, 0, 4000, 3000), text('K\\U+00FCche', 2000, 1500)]); eq('DXF unicode escape', r.rooms.map(x => x.name), ['Küche']);
console.log('R2 no room from: an open ring, another layer, a ring with no name, a text outside');
r = run([ring(0, 0, 4000, 3000, 'A-AREA', true), text('Bad', 2000, 1500)]); eq('open ring', [r.rings, r.rooms.length], [0, 0]);
r = run([ring(0, 0, 4000, 3000, 'A-WALL'), text('Bad', 2000, 1500)]); eq('other layer', [r.rings, r.rooms.length], [0, 0]);
r = run([ring(0, 0, 4000, 3000), text('12.70', 2000, 1500), text('Bad', 9000, 9000)]); eq('unnamed ring counted, not a room', [r.rings, r.rooms.length, r.unnamed], [1, 0, 1]);
r = run([ring(0, 0, 4000, 3000), text('Bad', 2000, 1500, 'A-ANNO-NOTE')]); eq('a note on another layer is not its name', r.unnamed, 1);
console.log('R3 a layer the sheet types space');
r = run([ring(0, 0, 4000, 3000, 'ROOMS'), text('Diele', 2000, 1500, 'ROOMS')], ['ROOMS']); eq('typed layer', r.rooms.map(x => x.name), ['Diele']);
console.log('R4 a text inside two rings belongs to the smaller; L-shaped ring flagged');
r = run([ring(0, 0, 8000, 6000), ring(0, 0, 2000, 2000), text('WC', 1000, 1000), text('Wohnen', 6000, 4000)]); eq('inner', r.rooms.map(x => x.name).sort(), ['WC', 'Wohnen']);
const L = { type: 'LWPOLYLINE', layer: 'A-AREA', shape: true, vertices: [[0, 0], [4000, 0], [4000, 1000], [1000, 1000], [1000, 3000], [0, 3000]].map(p => ({ x: p[0], y: p[1] })) };
r = run([L, text('Flur', 500, 500)]); eq('non-rect', [r.rooms.length, r.nonRect], [1, 1]);
console.log('§W-L52 ' + (fail ? 'FAIL' : 'PASS') + ' pass=' + pass + ' fail=' + fail); process.exit(fail ? 1 : 0);
