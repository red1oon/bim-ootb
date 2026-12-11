#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L62 (prompts/DXF2BIM_MODELLER_LANE.md §L62; §L58 REVIEW gaps 6, 7, 9). Read the log after every run; exit code is not evidence.
// THE ISSUES THIS PROVES OR DISPROVES: (6) a window switched to a door got a default hinge / swing that no row listed; (7) a row listing several openings
// reached the verdict with no handles and no position, so its click found nothing on the canvas; (9) the EG NE corner post changed wall line when an
// unrelated entity was added earlier in the sheet (union in insert order).
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan).
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L62 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
const txt = (m, x, y) => ['0', 'TEXT', '8', 'DXF2BIM-MARK', '10', String(x), '20', String(y), '30', '0', '40', '150', '1', m];
const addAt = (t, m, x, y) => { const L = t.split('\n'); const i = L.lastIndexOf('ENDSEC'); L.splice(i - 1, 0, ...txt(m, x, y)); return L.join('\n'); };
const prepend = (t, e) => { const L = t.split('\n'); L.splice(L.indexOf('ENTITIES') + 1, 0, ...e); return L.join('\n'); };
const withEnv = (env, f) => { const old = {}; Object.keys(env || {}).forEach(k => { old[k] = process.env[k]; process.env[k] = env[k]; }); try { return f(); } finally { Object.keys(env || {}).forEach(k => { if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; }); } };
const run = (edit, env, ops) => withEnv(env, () => { const T = Object.assign({}, T0); T['plan_eg.dxf'] = edit ? edit(T['plan_eg.dxf']) : T['plan_eg.dxf'];
  const lg = console.log; console.log = () => {};
  try { const r = I.convert(I.readSheets(Object.keys(T).sort().map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); if (ops) r._ops = I.toOps(r, {}); return r; } finally { console.log = lg; } });
const adv = (r, c) => ((r.verdict || {}).advisory || []).filter(x => x.code === c);

// G6 a window switched to a door: its default swing is listed
const A = run(), k36 = ((adv(A, 'GAP:kind_inferred')[0] || { detail: {} }).detail.items || []).find(i => i.handle === 36);
if (!k36) { console.log('§INCONCLUSIVE G6: the sample has no inferred window 36 (§L61 sample expected)'); process.exit(1); }
const B = run(t => addAt(t, '@KIND=door', k36.x, k36.y)), ddB = adv(B, 'GAP:door_defaulted')[0], ddA = adv(A, 'GAP:door_defaulted')[0];
ok('G6 window 36 made a door: door_defaulted (advisory) lists it as switched, beside the A-DOOR-DFLT door 70', !!ddB && (ddB.detail.switched || []).map(String).includes('36') && ddB.detail.count === 2 && /a window you made a door/.test(ddB.detail.reason) && !!ddA && ddA.detail.count === 1,
  'switched=' + JSON.stringify(ddB && ddB.detail.switched) + ' count ' + (ddA && ddA.detail.count) + ' -> ' + (ddB && ddB.detail.count) + ' "' + (ddB && ddB.detail.reason) + '"');

// G7 several-opening rows carry their handles and a position; the messages are those of the old mapping
const ki = adv(A, 'GAP:kind_inferred')[0], O = run(null, { DXF_QUALIFY_HANDLES: '1' }), kiO = adv(O, 'GAP:kind_inferred')[0];
const msgs = r => ((r.verdict || {}).advisory || []).map(x => x.code + '|' + x.message).sort();
ok('G7 the kind_inferred item carries its 5 handles and a position, door_defaulted its handle; every advisory message = the old mapping\'s',
  !!ki && ki.handles.length === 5 && !!ki.pos && ddA.handles.length === 1 && JSON.stringify(msgs(A)) === JSON.stringify(msgs(O)),
  'handles=' + JSON.stringify(ki && ki.handles) + ' pos=' + JSON.stringify(ki && ki.pos) + ' door_defaulted=' + JSON.stringify(ddA.handles) + ' messages equal=' + (JSON.stringify(msgs(A)) === JSON.stringify(msgs(O))));
ok('G7-F DXF_QUALIFY_HANDLES=1 (the old mapping): the same row has no handles and no position', !!kiO && kiO.handles.length === 0 && !kiO.pos, 'handles=' + JSON.stringify(kiO && kiO.handles) + ' pos=' + JSON.stringify(kiO && kiO.pos));

// G9 the NE corner post keeps its wall line when an unrelated entity is added earlier in the sheet
const post = r => r._ops.inserts.filter(o => o.params.ifc_class === 'IfcWall' && o.params.storey === 'Level 1').map(o => { const p = o.params, b = p.bbox, c = p.placement; return [+(c.x + b[0]).toFixed(3), +(c.x + b[1]).toFixed(3), +(c.y + b[2]).toFixed(3), +(c.y + b[3]).toFixed(3)]; })
  .filter(b => b[1] >= 12.48 && b[3] >= -0.01).map(b => 'x' + b[0] + '..' + b[1] + ' y' + b[2] + '..' + b[3]).sort();
// §L65: the old union order follows the insert order, which follows the guids, which hash the run id (the sheets AND the layer maps): one fixed TEXT shows the defect only
// by luck of that hash (a layer-map edit flipped it). So: six unrelated TEXTs at different points; the fixed order keeps the post on its line for every one, the old order moves it for at least one
const extras = [[-9000, -9000], [-9100, -9000], [-9000, -9100], [-9200, -9200], [-9300, -9000], [-9000, -9300]].map(([x, y]) => t => prepend(t, txt('@UNITS=mm', x, y)));
const C0 = post(run(null, null, true)), CX = extras.map(e => post(run(e, null, true))), F0 = post(run(null, { DXF_LINE_ORDER: 'insert' }, true)), FX = extras.map(e => post(run(e, { DXF_LINE_ORDER: 'insert' }, true)));
const C1 = CX[0], F1 = FX.find(f => JSON.stringify(f) !== JSON.stringify(F0)) || FX[0];
ok('G9 the EG NE corner post stays on the N wall line (x 0..12.49) with and without an unrelated TEXT first in the sheet (6 positions)', C0.length === 1 && CX.every(c => JSON.stringify(c) === JSON.stringify(C0)) && /^x0\.\.12\.49 /.test(C0[0]), 'as is ' + JSON.stringify(C0) + ' | +TEXT x6 ' + JSON.stringify(Array.from(new Set(CX.map(c => JSON.stringify(c))))));
ok('G9-F DXF_LINE_ORDER=insert (the old union order): an unrelated TEXT moves the post to another line (for at least one of the 6 positions)', FX.some(f => JSON.stringify(f) !== JSON.stringify(F0)), 'as is ' + JSON.stringify(F0) + ' | +TEXT ' + JSON.stringify(F1) + ' (moved for ' + FX.filter(f => JSON.stringify(f) !== JSON.stringify(F0)).length + ' of 6)');
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
