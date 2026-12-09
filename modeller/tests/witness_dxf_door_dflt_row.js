#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L57 (prompts/DXF2BIM_MODELLER_LANE.md §L57; BIMCompiler PDF2BIM_VECTOR_PROBE.md §82.2 (a)). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: §F7 D18 says a door drawn on A-DOOR-DFLT (kind / swing not stated by the drawing) is LISTED yellow, never a model fact;
// on main it was only counted (R.defaultDoors) and shown nowhere. The DE-1 garage back door (owner 2026-12-09: "Garage has a backdoor - put as default") is one.
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan), as shipped and with the door's layer / marking edited in the test.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L57 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
const run = T => { const names = Object.keys(T).sort(); return I.convert(I.readSheets(names.map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); };
const rows = (r, code, kind) => ((r.verdict || {})[kind] || []).filter(x => x.code === code);
const doorsOn = (r, layer) => [].concat(...(r.ST || []).map(st => (st.before || []).filter(o => o.op_type === 'DXF_OPENING' && o.params.layer === layer).map(o => Object.assign({ sheet: st.sheet }, o.params))));
const allCodes = r => JSON.stringify(r.refused || []) + JSON.stringify(((r.verdict || {}).blocking || []).map(x => x.code));
const A = run(T0), dd = doorsOn(A, 'A-DOOR-DFLT');
ok('D0 not vacuous: the shipped sample holds a door read from A-DOOR-DFLT', dd.length >= 1 && dd.every(d => d.kind === 'door'), 'doors=' + dd.map(d => d.sheet + ':' + d.handle + ':' + d.kind).join(','));
const adv = rows(A, 'GAP:door_defaulted', 'advisory'), blk = rows(A, 'GAP:door_defaulted', 'blocking');
ok('D1 one GAP:door_defaulted advisory on that sheet, count = its doors on A-DOOR-DFLT, never blocking', adv.length === 1 && !blk.length && adv[0].detail.count === dd.length && adv[0].sheet === dd[0].sheet,
  adv.map(x => x.sheet + ' count=' + x.detail.count + ' "' + x.detail.reason + '"').join(' | ') + ' blocking=' + blk.length + ' defaultDoors=' + A.defaultDoors);
console.log('§DXF-L57 verdict=' + (A.verdict || {}).verdict + ' blocking=' + JSON.stringify(((A.verdict || {}).blocking || []).reduce((o, x) => { o[x.code] = (o[x.code] || 0) + 1; return o; }, {})));
// D2 falsifier: the same arc on A-DOOR (a stated door) -> no row
const swapLayer = t => t.replace(/\n0\nARC\n8\nA-DOOR-DFLT\n/g, '\n0\nARC\n8\nA-DOOR\n');
const B = run(Object.assign({}, T0, { 'plan_eg.dxf': swapLayer(T0['plan_eg.dxf']) }));
ok('D2 falsifier: the arc moved to A-DOOR (stated) -> no GAP:door_defaulted row, still a door', !rows(B, 'GAP:door_defaulted', 'advisory').length && doorsOn(B, 'A-DOOR').some(d => d.sheet === dd[0].sheet && d.handle === dd[0].handle),
  'rows=' + rows(B, 'GAP:door_defaulted', 'advisory').length + ' swapped=' + (swapLayer(T0['plan_eg.dxf']) !== T0['plan_eg.dxf']));
// D3 the row does not legalise an unmapped layer: without the @LAYER marking A-DOOR-DFLT stays unmapped (blocking, as on main)
const noMark = T0['plan_eg.dxf'].replace(/@LAYER=A-DOOR-DFLT,opening/, '@UNITS=mm');
const C = run(Object.assign({}, T0, { 'plan_eg.dxf': noMark }));
ok('D3 without @LAYER=A-DOOR-DFLT,opening the layer is QF:layer_unmapped (blocking) as on main', noMark !== T0['plan_eg.dxf'] && /QF:layer_unmapped/.test(allCodes(C)), 'QF:layer_unmapped=' + /QF:layer_unmapped/.test(allCodes(C)));
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
