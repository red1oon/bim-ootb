#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L53 (prompts/DXF2BIM_MODELLER_LANE.md §L53). Read the § lines after every run; exit code alone is not evidence.
// THE ISSUES THIS PROVES OR DISPROVES: (1) a house whose walls draw no rectangle could not be roofed even when the roof sheet STATES a pitched roof;
// (2) a door took the wall band of the first piece carrying its hinge face, also when that band does not enclose it. DXF2SHELL=<path> runs another copy (red control).
'use strict';
const path = require('path'), S = require(process.env.DXF2SHELL || path.join(__dirname, '..', 'dxf2bim', 'dxf2shell.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const poly = (layer, handle, r) => ({ type: 'LWPOLYLINE', layer, handle, shape: true, vertices: [{ x: r[0], y: r[1] }, { x: r[2], y: r[1] }, { x: r[2], y: r[3] }, { x: r[0], y: r[3] }] });
const MAP = { version: 1, rules: [{ match: 'exact', pattern: 'A-ROOF', type: 'roof' }, { match: 'exact', pattern: 'A-GLAZ', type: 'glazing' }] };
const CFG = { snap_tol: 0.01 }, ENV = [0, 0, 8, 10];
const roof = (rect, holes, pitched) => S.roofPlan([poly('A-ROOF', '1', rect)].concat(holes || []), MAP, 1, ENV, null, CFG, pitched);
const codes = r => (r.gaps || []).map(g => g.code).join(',');
const a = roof([-0.5, -0.5, 8.5, 10.5], null, true);
ok('R1 a stated pitched roof is planned without an inner-face ring, its overhang read', a.ok === true && a.overhang === 0.5, 'ok=' + a.ok + ' overhang=' + a.overhang + ' gaps=' + codes(a));
const b = roof([-0.5, -0.5, 8.5, 10.5], null, false);
ok('R1-F a flat roof (no @PITCH) still needs the ring', b.ok === false && codes(b) === 'GAP:roof_no_outline', codes(b));
const c = roof([-0.5, -0.5, 8.5, 10.5], [poly('A-GLAZ', '2', [1, 1, 2, 2])], true);
ok('R2-F a roof hole without the ring is refused', c.ok === false && codes(c) === 'GAP:roof_no_outline', codes(c));
const d = roof([-0.5, -0.5, 9.9, 10.5], null, true);
ok('R3-F an outline that is not the wall envelope is still refused', d.ok === false && codes(d) === 'GAP:roof_outline_mismatch', codes(d));
// door: wall x 0..0.327 (outer), inner wall x 0.327..0.517 beside it; hinge on the shared face x = 0.327, leaf 0.9 m closed along +y from y = 2
const wall = (r) => ({ params: { rect: r, handle: '0' } });
const outerA = wall([0, 0, 0.327, 2]), outerB = wall([0, 2.9, 0.327, 4]), inner = wall([0.327, 0.2, 0.517, 3.5]);
const door = { params: { hinge: [0.327, 2], width: 0.9, swing_start_deg: 90, swing_end_deg: 180, handle: '9' } };
const e = S.doorStrip(door, [inner, outerA, outerB], 0.01);
ok('D1 the band that bounds the leaf is chosen even when another comes first', !e.gap && Math.abs(e.cr[0]) < 1e-9 && Math.abs(e.cr[1] - 0.327) < 1e-9, JSON.stringify(e.gap || e.cr));
const f = S.doorStrip(door, [outerA, outerB, inner], 0.01);
ok('D1-F when the first band already bounds the leaf the result is the same', !f.gap && Math.abs(f.cr[1] - 0.327) < 1e-9, JSON.stringify(f.gap || f.cr));
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE')); process.exit(fails ? 1 : 0);
