#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-R1c (BIMCompiler prompts/Modeller/DISC_Walker/ROOM_INJECTION_HYBRID.md §R1). Read the § lines after every run; exit code alone is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the room walker must find and name rooms from what a drawing STATES, but the readers kept the printed labels, the printed areas
// and the drawn separators to themselves (they only cut and named their own rings). Does Dxf2Stair.evidence take exactly those, as drawn, and nothing else?
// A run that judged nothing prints INCONCLUSIVE, never PASS.
// usage: node modeller/tests/witness_r1_room_evidence.js
'use strict';
const path = require('path'), STR = require(path.join(__dirname, '..', 'dxf2bim', 'dxf2stair.js'));
let fail = 0, pass = 0;
const eq = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; console.log((ok ? '  PASS ' : '  ✗ FAIL ') + n + ' got=' + JSON.stringify(got) + (ok ? '' : ' want=' + JSON.stringify(want))); };
const text = (t, x, y, layer) => ({ type: 'TEXT', layer: layer || 'A-AREA-IDEN', text: t, startPoint: { x, y } });
const mtext = (t, x, y, layer) => ({ type: 'MTEXT', layer: layer || 'A-AREA-IDEN', text: t, position: { x, y } });
const line = (pts, layer, closed) => ({ type: 'LWPOLYLINE', layer: layer || 'A-AREA-LINE', shape: !!closed, vertices: pts.map(p => ({ x: p[0], y: p[1] })) });
if (!STR.evidence) { console.log('  ✗ FAIL Dxf2Stair.evidence is absent\n§W-R1c FAIL'); process.exit(1); }
const run = ents => STR.evidence(ents, 0.001);
const lab = r => r.labels.map(l => [l.text, l.x, l.y, l.inferred]), ars = r => r.areas.map(a => [a.m2, a.x, a.y, a.inferred]);

console.log('E1 a printed label: the text as drawn, at its point, in metres');
let r = run([text('KOCHEN', 2000, 1500)]); eq('one label', lab(r), [['KOCHEN', 2, 1.5, false]]);
r = run([text('K\\U+00FCche', 2000, 1500)]); eq('DXF unicode escape', lab(r).map(l => l[0]), ['Küche']);
r = run([mtext('{\\fArial;WOHNEN}\\PESSEN', 1000, 1000)]); eq('MTEXT codes stripped, one label per line', lab(r).map(l => l[0]), ['WOHNEN', 'ESSEN']);
console.log('E2 a printed area: a number (+ unit) is an area, never a label; comma or point');
r = run([text('16.05 M2', 2000, 1200)]); eq('std2d format', [ars(r), r.labels.length], [[[16.05, 2, 1.2, false]], 0]);
r = run([text('8,26 m²', 0, 0)]); eq('comma + m²', ars(r).map(a => a[0]), [8.26]);
r = run([mtext('BAD\\P7.80', 0, 0)]); eq('name + area in one MTEXT: one of each, no pairing beyond that', [lab(r).map(l => l[0]), ars(r).map(a => a[0])], [['BAD'], [7.8]]);
console.log('E3 a drawn separator: a polyline on A-AREA-LINE, its points in metres');
r = run([line([[1000, 2000], [5000, 2000]])]); eq('open line', r.separators.map(s => [s.pts, s.closed]), [[[[1, 2], [5, 2]], false]]);
r = run([line([[1000, 2000]])]); eq('a single point is no line', r.separators.length, 0);
console.log('E4 the Modeller\'s compiled names (A-AREA-IDEN-DFLT) come back flagged inferred');
r = run([text('ZIMMER', 0, 0, 'A-AREA-IDEN-DFLT'), text('12.4 M2', 0, -300, 'A-AREA-IDEN-DFLT')]); eq('inferred', [lab(r).map(l => l[3]), ars(r).map(a => a[3])], [[true], [true]]);
console.log('E5 nothing from other layers: a room ring\'s own name (A-AREA), a note, a wall line');
r = run([text('BAD', 0, 0, 'A-AREA'), text('BAD', 0, 0, 'A-ANNO-NOTE'), line([[0, 0], [1000, 0]], 'A-WALL-FULL'), line([[0, 0], [1000, 0], [1000, 1000]], 'A-AREA', true)]);
eq('other layers', [r.labels.length, r.areas.length, r.separators.length], [0, 0, 0]);

// falsifier (the mechanism, not a coincidence): the same evidence on renamed layers gives nothing
const ents = [text('KOCHEN', 2000, 1500), text('16.05 M2', 2000, 1200), line([[1000, 2000], [5000, 2000]])];
const real = run(ents), renamed = run(ents.map(e => Object.assign({}, e, { layer: e.layer + '-X' })));
const judged = real.labels.length + real.areas.length + real.separators.length;
eq('falsifier: layers renamed -> 0 rows (real gave ' + judged + ')', renamed.labels.length + renamed.areas.length + renamed.separators.length, 0);
if (!judged) { console.log('§W-R1c INCONCLUSIVE nothing judged (the real set gave 0 rows)'); process.exit(1); }
console.log('§W-R1c ' + (fail ? 'FAIL' : 'PASS') + ' pass=' + pass + ' fail=' + fail); process.exit(fail ? 1 : 0);
