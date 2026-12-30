#!/usr/bin/env node
// PROVES: modeller/bonsai_gridmove.js a drag on the app's default lines is asked by the one rule and takes everything on the line
/**
 * # ⚠ DO NOT REMOVE — W-GRID-DEFAULT-ONE-RULE (prompts/SPEC_MOVE_GRID.md §14.2). Read the log after every run.
 * ISSUE: the app's default lines (A–D × 1–3, a model with no building in it) were asked by the old engine, with its near-the-hand limit: a wall ending on
 * the line but far from where the hand took it was left behind. The owner's Q3 (2026-12-26): a line takes everything on it.
 * Real page, real toolbar, real mouse drag, on a cleared model (no building, so the lines stay the default ones):
 *   D1 the lines are the app's default ones (source `default`, 4 + 3)
 *   D2 a wall ending on line B where the hand takes it is stretched by the drag
 *   D3 a wall ending on line B 20 m along it, far from the hand, is stretched by the same drag (RED on main: left behind, by nearness)
 *   D4 one row in the log, and it holds both walls
 * NO-OP: a drag that writes no GEOM_GRID_MOVE fails D4. VACUOUS: no wall made = D2 fails.
 */
'use strict';
const { runE2E } = require('./e2e_harness');

runE2E('W-GRID-DEFAULT-ONE-RULE', async (t) => {
  await t.clickSel('#b-clear'); await t.sleep(400);
  const made = await t.pg.evaluate(async () => {
    const O = window.Bonsai.oplog, wall = y => ({ op_type: 'GEOM_EXTRUDE_POLY', parameters: { profile: { points: [[0, y], [4, y], [4, y + 0.2], [0, y + 0.2]] }, depth: 3 } });
    const near = await O.commit(wall(1.4), { color: 0x9fb4c8 }), far = await O.commit(wall(20), { color: 0x9fb4c8 });
    if (typeof syncHistory === 'function') syncHistory();
    return { near: near.id, far: far.id };
  });
  await t.clickSel('#b-fit'); await t.sleep(500);
  await t.clickSel('#b-gridmove'); await t.sleep(400);
  const G = await t.pg.evaluate(() => { const g = window.Bonsai.grid; return { source: g.source, xs: g.xs.slice(), ys: g.ys.slice() }; });
  t.assert('D1 a model with no building stands on the app\'s default lines', G.source === 'default' && G.xs.join() === '0,4,8,12' && G.ys.join() === '0,3,6', JSON.stringify(G));
  const maxX = id => t.pg.evaluate(f => { const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f); m.geometry.computeBoundingBox(); return m.geometry.boundingBox.max.x; }, id);
  const DX = 1.5, n0 = await maxX(made.near), f0 = await maxX(made.far), before = await t.oplog();
  // no building is opened here, so the harness's own projection is not installed: the same sum, on the page's camera
  const proj = (x, y, z) => t.pg.evaluate((a, b, c) => { const v = new window.THREE.Vector3(a, b, c).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [(v.x * 0.5 + 0.5) * r.width + r.left, (-v.y * 0.5 + 0.5) * r.height + r.top]; }, x, y, z);
  const down = await proj(4, 1.5, 0), up = await proj(4 + DX, 1.5, 0);   // the hand takes line B beside the near wall
  await t.drag(down, up, 12); await t.sleep(900);
  const n1 = await maxX(made.near), f1 = await maxX(made.far), after = await t.oplog();
  const row = await t.pg.evaluate(() => { const r = window.Bonsai.oplog.db.exec("SELECT parameters FROM kernel_ops WHERE op_type='GEOM_GRID_MOVE' ORDER BY id DESC LIMIT 1"); return r.length ? JSON.parse(r[0].values[0][0]) : null; });
  const d = row ? row.delta : 0, ids = row ? row.commands.map(c => c.featureId) : [];
  t.assert('D2 the wall beside the hand is stretched by the drag', !!row && Math.abs(d) > 0.5 && Math.abs((n1 - n0) - d) < 1e-3, 'end moved ' + (n1 - n0).toFixed(4) + ' m, drag ' + d.toFixed(4) + ' m');
  t.assert('D3 the wall 20 m along the line is stretched by the same drag (everything on the line, not only what is near the hand)', !!row && Math.abs((f1 - f0) - d) < 1e-3, 'end moved ' + (f1 - f0).toFixed(4) + ' m, drag ' + d.toFixed(4) + ' m');
  t.assert('D4 one grid move in the log, holding both walls', !!row && ids.indexOf(made.near) >= 0 && ids.indexOf(made.far) >= 0 && after.len > before.len, 'commands=' + JSON.stringify(ids) + ' log ' + before.len + '->' + after.len);
  console.log('§GRID-DEFAULT-ONE-RULE source=' + G.source + ' drag=' + d.toFixed(4) + ' near=' + (n1 - n0).toFixed(4) + ' far=' + (f1 - f0).toFixed(4) + ' commands=' + ids.length);
}, { width: 1200, height: 850, dpr: 2 });
