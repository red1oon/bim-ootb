// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-PANEL-SWITCH (prompts/SPEC_REVIT_LENS.md §10.1). Read the log after every run.
 * PROVES: modeller/props_panel.js toggle; modeller/revit_lens.js run
 * ISSUE: the list at the left and the properties could not be hidden each on its own: the arrow folds the whole left side, our own tool box with it.
 * By real clicks on the opened Duplex, with the ribbon and without: what stands on the screen is asked of the page at the point (elementFromPoint), before and after a reload.
 * PANEL_SWITCH_BREAK=1: the two buttons do nothing. usage: node modeller/tests/witness_panel_switch.js
 */
'use strict';
const { gap } = require('./gap_rig');
gap('W-PANEL-SWITCH', async (t, row) => {
  const pg = t.pg, until = async (f, ms) => { const e = Date.now() + (ms || 15000); while (Date.now() < e) { const v = await f(); if (v) return v; await t.sleep(80); } return null; };
  const brk = () => process.env.PANEL_SWITCH_BREAK && pg.evaluate(() => { document.getElementById('b-browser').onclick = document.getElementById('b-props').onclick = () => {}; });
  // what a person sees: is the panel (or the box) at its own middle?
  const see = () => pg.evaluate(() => { const top = id => { const e = document.getElementById(id); if (!e) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || getComputedStyle(e).visibility === 'hidden') return false; const h = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 40)); return !!h && e.contains(h); };
    return { list: top('bonsai-outliner'), props: top('pp-panel'), box: top('rl-own') }; });
  const lit = id => pg.evaluate(id => document.getElementById(id).classList.contains('on'), id), n = () => pg.evaluate(() => Bonsai.oplog.length);
  await t.open('Duplex'); await brk(); const n0 = await n();
  const wall = await pg.evaluate(() => { const e = BOMTreeOutliner.parts().find(e => /^IfcWall/.test(e.cls) && __arcFidByGuid[e.guid] != null); return e ? __arcFidByGuid[e.guid] : null; }); if (wall == null) return 'the building has no wall to select';
  const pick = f => pg.evaluate(f => Bonsai.select(f), f).then(() => t.sleep(900)); await pick(wall);
  const a = await see(); row('P1', 'first visit: the list and the properties are shown, both buttons lit', [a.list, a.props, await lit('b-browser'), await lit('b-props')], [true, true, true, true]);
  await t.clickSel('#b-props'); await t.sleep(200); const b = await see(); row('P2', 'Properties off: the panel goes, the list stays', [b.list, b.props, await lit('b-props')], [true, false, false]);
  await pick(null); await pick(wall); row('P3', 'another selection does not bring it back', (await see()).props, false);
  await t.clickSel('#b-props'); await t.sleep(200); const c = await see(), txt = await pg.evaluate(() => document.getElementById('pp-panel').innerText); row('P4', 'on again: it shows the element selected now', [c.props, /IfcWall/.test(txt)], [true, true]);
  await t.clickSel('#pp-close'); await t.sleep(100); const x = (await see()).props; await t.clickSel('#b-props'); await t.sleep(200); row('P5', 'closed by its ×, one press of the switch shows it', [x, (await see()).props], [false, true]);
  await t.clickSel('#b-browser'); await t.sleep(300); const d = await see(); row('P6', 'Browser off: the list goes, the properties stay', [d.list, d.props, await lit('b-browser')], [false, true, false]);
  await t.clickSel('#ol-show'); await t.sleep(300); row('P7', 'the small button at the top left brings it back', [(await see()).list, await lit('b-browser')], [true, true]);
  await t.clickSel('#ol-collapse'); await t.sleep(400); const fold = [(await see()).list, await lit('b-browser')]; await t.clickSel('#b-browser'); await t.sleep(400); row('P8', 'folded by its arrow the switch is off, and a press unfolds it', [...fold, (await see()).list], [false, false, true]);

  // with the ribbon: our own box stays, Revit's place for Properties is the same switch
  await t.clickSel('#m-pill'); if (!await until(() => pg.evaluate(() => !!(window.RevitLens && RevitLens.on)), 30000)) return 'the ribbon did not open'; await t.sleep(600);
  const own = async () => { const h = '#rl-own [data-own-head="View"]'; if (await pg.$eval(h, e => e.getAttribute('aria-expanded')) !== 'true') await pg.click(h); await t.sleep(150); await pg.click('#rl-own [data-press="b-browser"]'); await t.sleep(300); };
  await own(); const e1 = await see(); row('P9', 'ribbon on, Browser off: the list goes, our own box stays at the foot', [e1.list, e1.box], [false, true]);
  await pick(wall); const P = '#rl [data-id="modify/properties/properties"]', p0 = [(await see()).props, await pg.$eval(P, e => e.classList.contains('lit'))]; await pg.click(P); await t.sleep(300); row('P10', 'the ribbon\'s Properties hides the panel, and its light goes out', [...p0, (await see()).props, await pg.$eval(P, e => e.classList.contains('lit'))], [true, true, false, false]);
  row('P11', 'nothing was written in the model', await n(), n0);
  await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai && !!document.getElementById("ol-show")', { timeout: 60000 }); await t.sleep(1500);
  const f = await see(); row('P12', 'after a reload both are still off', [f.list, await lit('b-browser'), await lit('b-props')], [false, false, false]);
  await t.open('Duplex').catch(() => {}); await pick(wall); const g = await see(); row('P13', 'and a selection there shows no properties', g.props, false);
});
