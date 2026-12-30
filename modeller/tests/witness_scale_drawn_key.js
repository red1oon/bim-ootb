#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-SCALE-DRAWN-KEY (prompts/SPEC_DESIGNER_PARITY.md §9e.c). Read the log after every run; an exit code is not evidence.
 * ISSUE: "scale on a drawn wall has no user gesture: S answers 'cubes only on a single catalog component', so the drawn-element refusal is reachable
 * only through window.__commitScale" (Part IV film take D, beat 21 cut). Real page, real keys (Open Duplex, Wall tool + 2 clicks, a click on the drawn
 * wall, the S key). Every claim is a number off app state (§ lines, op rows, the status line), never pixels.
 * A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   K1  a drawn wall selected, S → §SCALE-REFUSE reason=drawn-element ids=<the wall> (the gizmo commit's own refusal), the status line gives its reason,
 *       0 rows written, scale NOT armed (RED on main: §RSARM refuse=scale "cubes only on a single catalog component")
 *   K2  control: a catalog component of the opened model selected, S → scale armed (§RSARM armed=scale), as before
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_scale_drawn_key.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const inc = (t, name, why) => { console.log('§SK INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-SCALE-DRAWN-KEY', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  await pg.evaluate(() => {
    window.__sk = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      len() { return window.Bonsai.oplog._allGeom().length; },
      rows(n) { return window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type })); },
    };
  });
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const click = async (x, y) => { const p = await pg.evaluate((a, b) => window.__sk.px(a, b, 0), x, y); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode } : null);
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } return (await DW()).mode; };
  const stat = () => pg.evaluate(() => (document.getElementById('stat') || {}).textContent || '');

  await t.open('Duplex'); { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); } await t.foldSettled(0);
  // K2 first (the control, before any drawn edit): a catalog component of the opened model → S arms the cubes
  const sel = await t.pick();
  if (!sel) inc(t, 'K2', 'no element picked');
  else {
    const m = t.slog.length; await blur(); await pg.keyboard.press('s'); await sleep(400);
    const l = t.slog.slice(m).find(x => /^§RSARM /.test(x)) || null, arm = await pg.evaluate(() => window.__rsArm);
    console.log('§SK K2 picked=' + sel.fid + ' line=' + l + ' arm=' + JSON.stringify(arm));
    t.assert('K2 control: a catalog component selected, S arms the scale cubes (§RSARM armed=scale)', /armed=scale/.test(l || '') && arm && arm.kind === 'scale', String(l));
    await pg.keyboard.press('Escape'); await sleep(300); await pg.keyboard.press('Escape'); await sleep(300);
  }
  // a drawn wall beside the building
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x) + 4, Math.floor(all.min.y)]; });
  { const s = await DW(); if (!(s && s.active && s.tool === 'wall')) { const m = t.slog.length; await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, m, 30000); } }
  await setMode('line'); await typeIn('#dim-wall-t', '0.25'); await typeIn('#dim-wall-h', '3');
  await pg.evaluate((x, y) => window.__sk.plan(x + 3, y, 14), gx, gy);
  let n0 = await pg.evaluate(() => window.__sk.len()), m = t.slog.length;
  await click(gx, gy); await click(gx + 6, gy);
  const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await t.foldSettled(m, 60000);
  await t.clickSel('#b-wall'); await sleep(250);
  const wall = ((await pg.evaluate(n => window.__sk.rows(n), n0)).find(r => r.op_type === 'GEOM_WALL') || {}).id;
  console.log('§SK wall ' + (wl || '(no line)').slice(0, 120) + ' id=' + wall);
  if (wall == null) { inc(t, 'K1', 'the wall did not commit'); return; }
  // select it with a real click on its middle, then S
  if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await pg.evaluate((x, y) => window.__sk.plan(x + 3, y, 14), gx, gy); await sleep(300);
  const mc = t.slog.length;
  { const p = await pg.evaluate((x, y) => window.__sk.px(x, y, 3), gx + 3, gy); await pg.mouse.click(p[0], p[1]); await sleep(500); }
  const selNow = t.slog.slice(mc).filter(l => /^§PROPS fid=/.test(l)).pop() || null;   // the Properties panel names what the click selected
  console.log('§SK click-select → ' + (selNow || '(no §PROPS line)').slice(0, 120));
  if (!selNow || !new RegExp('^§PROPS fid=' + wall + ' ').test(selNow)) { inc(t, 'K1', 'the click did not select the drawn wall #' + wall); return; }
  if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  n0 = await pg.evaluate(() => window.__sk.len()); m = t.slog.length;
  await blur(); await pg.keyboard.press('s'); await sleep(600);
  const lines = t.slog.slice(m).filter(x => /^§(RSARM|SCALE)/.test(x)), rows = (await pg.evaluate(n => window.__sk.rows(n), n0)).length, arm = await pg.evaluate(() => window.__rsArm), st = await stat();
  console.log('§SK K1 wall=' + wall + ' lines=' + JSON.stringify(lines) + ' rows=' + rows + ' arm=' + JSON.stringify(arm) + ' stat=' + JSON.stringify(st));
  const ref = lines.find(x => /^§SCALE-REFUSE reason=drawn-element /.test(x));
  t.assert('K1 a drawn wall selected, S → §SCALE-REFUSE reason=drawn-element naming #' + wall + ', the status line gives the reason, 0 rows, nothing armed',
    !!ref && new RegExp('ids=([\\d,]*,)?' + wall + '\\b').test(ref) && /dimensions/.test(st) && rows === 0 && !(arm && arm.kind === 'scale'), JSON.stringify({ ref, rows, arm, st }));
}, { protocolTimeout: 300000 });
