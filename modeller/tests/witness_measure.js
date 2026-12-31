// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-MEASURE (prompts/SPEC_REVIT_LENS.md §10.5). Read the log after every run.
 * PROVES: modeller/measure_tool.js between; modeller/measure_tool.js nearest; modeller/measure_tool.js toggle
 * ISSUE: no distance between two things could be measured in the Modeller.
 * Two drawn walls at known places. Real clicks 5 pixels beside their corners, on a face, on the bare ground beside a wall; the numbers shown are compared with the walls' own. The log must not grow.
 * MEASURE_BREAK=1: nothing is snapped, the raw point is taken. usage: node modeller/tests/witness_measure.js
 */
'use strict';
const { gap, hands } = require('./gap_rig');
gap('W-MEASURE', async (t, row) => {
  const pg = t.pg, H = hands(t), last = () => pg.evaluate(() => { const L = window.MeasureTool && MeasureTool.last; return L ? { a: L.a, b: L.b, m: [L.m.len, L.m.x, L.m.y, L.m.z], on: L.on } : null; }), shown = () => pg.evaluate(() => { const b = document.getElementById('dim-measure'); return b && b.style.display !== 'none' ? b.textContent : null; });
  const near = async (p, dx, dy) => { const q = await H.px(p); await pg.mouse.move(q[0] + dx, q[1] + dy, { steps: 3 }); await t.sleep(120); await pg.mouse.down(); await t.sleep(30); await pg.mouse.up(); await t.sleep(250); };
  const ids = await pg.evaluate(async () => { await Bonsai.wallGeom(); const w = l => ({ op_type: 'GEOM_WALL', params: { axis: { line: l }, thickness: 0.2, height: 3, base: { z: 0 }, justify: 'centre' } }); return (await Bonsai.oplog.commitGesture([w([[0, 0], [4, 0]]), w([[0, 3], [4, 3]])])).ids; });
  await H.until(() => pg.evaluate(L => L.every(f => !!Bonsai.meshFor(f)), ids)); const n = await H.count();
  await t.clickSel('#b-measure'); if (!await H.until(() => pg.evaluate(() => !!(window.MeasureTool && MeasureTool.active)), 20000)) return 'the tool did not start';
  if (process.env.MEASURE_BREAK) await pg.evaluate(() => { MeasureTool.OFF.corner = MeasureTool.OFF.edge = 0; DesignerWall.WG.snapPlan = () => null; });
  // from the near lower corner of the first wall to the near upper corner of the second, seen from the front left above
  await H.look([-4, -7, 7], [2, 1.5, 1]); const A = [0, -0.1, 3], B = [4, 3.1, 3], C = [0, 2.9, 3];
  await near(A, 4, -3); const half = [await last(), await shown()]; await near(B, -4, 3); const m1 = await last();
  row('M1', 'one click measures nothing yet', half, [null, null]);
  row('M2', 'two clicks a few pixels beside two corners: both corners are taken', m1 && [m1.on, m1.a, m1.b], [['corner', 'corner'], A, B], 1e-4);
  row('M3', 'the length and its three parts', m1 && m1.m, [Math.hypot(4, 3.2), 4, 3.2, 0], 1e-4); row('M4', 'the numbers beside the sizes', await shown(), '5.122 m   X 4.000   Y 3.200   Z 0.000');
  await near(A, 4, 3); row('M5', 'the next click clears it and starts again', [await last(), await shown()], [null, null]); await near([0, -0.1, 0], 3, -4); const m2 = await last(); row('M6', 'down the edge of the wall: its height', m2 && [m2.on[1], ...m2.m], ['corner', 3, 0, 0, 3], 1e-4);
  await near(A, 4, 3); await near([2, -0.1, 3], 0, 3); const m3 = await last(); row('M7', 'beside the middle of an edge: the edge is taken, not the face behind it', m3 && [m3.on[1], m3.b[1], m3.b[2]], ['edge', -0.1, 3], 1e-4);
  await pg.keyboard.press('Escape'); await t.sleep(150); const e1 = [await last(), await shown(), await pg.evaluate(() => MeasureTool.active)]; await pg.keyboard.press('Escape'); await t.sleep(150); row('M8', 'Escape clears it and keeps the tool; again, and the tool is away', [...e1, await pg.evaluate(() => MeasureTool.active)], [null, null, true, false]);
  await near(A, 4, 3); row('M9', 'the tool away, a click measures nothing and selects as before', [await last(), await pg.evaluate(() => Bonsai._selSet.size)], [null, 1]); await pg.evaluate(() => Bonsai.select(null));
  // the ground beside a wall, from above: the drawing tools' own snap
  await t.clickSel('#b-measure'); await H.plan(2, 1.5, 9); const g = await H.px([2, 0.1, 0]), w1 = await H.px([2, 1.1, 0]), perM = Math.abs(w1[1] - g[1]); await near([2, 0.1, 0], 0, -Math.round(perM * 0.12)); await near([2, 2.9, 0], 0, Math.round(perM * 0.12)); const m4 = await last();
  row('M10', 'on the ground a little off two faces: the faces are taken, the way between the walls is 2.8', m4 && [m4.on, m4.m[2], m4.m[3]], [['edge', 'edge'], 2.8, 0], 1e-4);
  const before = await pg.evaluate(() => A.camera.position.toArray()); await H.look([-4, -7, 7], [2, 1.5, 1]); await pg.mouse.move(900, 600); await pg.mouse.down(); await pg.mouse.move(960, 620, { steps: 5 }); await pg.mouse.up(); await t.sleep(300); row('M11', 'a drag turns the view and takes no point', [(await last()) !== null, JSON.stringify(before) !== JSON.stringify(await pg.evaluate(() => A.camera.position.toArray()))], [true, true]);
  await t.clickSel('#b-measure'); await H.ribbon(); await pg.evaluate(() => [...document.querySelectorAll('#rl .rl-tab')].find(b => b.dataset.tab === 'Modify').click()); await H.command('modify/measure/measure/measure-between-two-references'); row('M12', 'the ribbon\'s Measure is the same tool', await pg.evaluate(() => MeasureTool.active), true);
  row('M13', 'nothing was written', await H.count(), n);
});
