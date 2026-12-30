#!/usr/bin/env node
// Guide frame for docs/ModellerGuide.md "Palette" (bim-compiler docs/img/modeller/palette-library.png). NOT a witness (that is witness_palette.js PART=library): it captures one real app frame, a new empty model.
// ISSUE it serves: the guide's Palette section had no picture of the library a new page now opens with. A wall by the Wall tool's own row, a door by its row in the panel and a click on the wall. Read the log after the run.
'use strict';
const path = require('path'), OUT = process.env.OUT || path.join(require('os').tmpdir(), 'palette-library.png'), { runE2E } = require('./e2e_harness');
runE2E('GUIDE-PALETTE-LIBRARY', async (t) => {
  const pg = t.pg, sleep = t.sleep, line = async (re, m) => { const t0 = Date.now(); while (Date.now() - t0 < 30000) { const l = t.slog.slice(m).find(x => re.test(x)); if (l) return l; await sleep(100); } return null; };
  await pg.evaluate(async () => { await window.Bonsai.wallGeom(); await window.Bonsai.oplog.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[0, 0], [5, 0]] }, thickness: 0.123, height: 3, base: { z: 0 }, ifc_class: 'IfcWall' } }]); });
  let m = t.slog.length; await t.clickSel('#b-palette'); await line(/^§PALETTE panel open/, m);
  const D = await pg.evaluate(() => { const L = window.DesignerPalette.library('IfcDoorType').filter(e => /0915 x 2134mm_Wood/.test(e.name)).sort((a, b) => b.n - a.n)[0]; const c = window.A.camera, k = window.A.controls; c.up.set(0, 0, 1); c.position.set(-1.5, -6.5, 2.6); k.target.set(3.4, 0, 1.4); k.update(); c.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return L.key; });
  const row = '#palette-panel .pal-row[data-key="' + D + '"]'; await pg.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), row); await sleep(200); m = t.slog.length; await pg.click(row); await line(/^§PALETTE placing armed/, m);
  const p = await pg.evaluate(() => { const v = new window.THREE.Vector3(2.5, 0, 1.2).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
  m = t.slog.length; await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.down(); await sleep(40); await pg.mouse.up(); const l = await line(/^§PALETTE-DOOR commit |^§PALETTE-REFUSE/, m); await t.foldSettled(m, 30000); await pg.mouse.move(400, 700); await sleep(800);
  t.assert('G1 the door is in the wall', / commit /.test(l || ''), (l || '(no line)').slice(0, 160)); await pg.screenshot({ path: OUT }); console.log('§GUIDE-PALETTE-LIBRARY file=' + OUT);
});
