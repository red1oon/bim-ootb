#!/usr/bin/env node
// PROVES: modeller/str_walker_outliner.js Clear takes the building's lines with the building, modeller/str_walker_bridge.js the walker forgets a cleared building, modeller/bonsai_grid.js a model with no building is laid on the default lines
/**
 * # ⚠ DO NOT REMOVE — W-GRID-CLEAR-LINES (prompts/SPEC_MOVE_GRID.md §14.2). Read the log after every run.
 * ISSUE: Clear emptied the model but the walker kept the building, so Move Grid on the empty model laid the FORMER building's lines (its walls', or its columns').
 * Real page, real buttons, one page for both kinds of building:
 *   C1 SampleHouse (no columns): Move Grid lays its walls' lines        C2 after Clear: no element left, and Move Grid lays the app's default lines (RED on main: the walls' lines again)
 *   C3 HospitalGarage (columns): Move Grid lays its column lines        C4 after Clear: the default lines (RED on main: the column lines again)
 *   C5 SampleHouse, then the Garage opened over it with no Clear: the Garage's column lines (RED on main since §14.1: SampleHouse's walls' lines stayed)
 * VACUOUS: C2 / C4 fail when Clear left an element, or when C1 / C3 did not lay the building's lines first.
 */
'use strict';
const { runE2E } = require('./e2e_harness');
runE2E('W-GRID-CLEAR-LINES', async (t) => {
  const lay = async () => { await t.clickSel('#b-gridmove'); await t.sleep(600); const g = await t.pg.evaluate(() => { const G = window.Bonsai.grid; return { source: G.source, n: G.xs.length + '+' + G.ys.length, left: window.Bonsai.group().children.filter(o => o.isMesh && o.userData.featureId != null).length }; }); await t.pg.keyboard.press('Escape'); await t.sleep(300); return g; };
  const served = async (m) => { for (let i = 0; i < 120 && !t.slog.slice(m).some(l => /§STRWALK-OL §GEO-SERVED/.test(l)); i++) await t.sleep(500); await t.sleep(5000); };
  let m = t.slog.length; await t.open('SampleHouse'); await served(m);
  const a = await lay(); t.assert('C1 SampleHouse is laid on its walls\' lines', a.source === 'walls' && a.left > 0, JSON.stringify(a));
  await t.clickSel('#b-clear'); await t.sleep(800);
  const b = await lay(); t.assert('C2 after Clear nothing is left and the lines are the app\'s default ones', a.source === 'walls' && b.left === 0 && b.source === 'default' && b.n === '4+3', JSON.stringify(b));
  m = t.slog.length; await t.open('HospitalGarage'); await served(m);
  const c = await lay(); t.assert('C3 the Garage is laid on its column lines', c.source === 'columns' && c.left > 0, JSON.stringify(c));
  await t.clickSel('#b-clear'); await t.sleep(800);
  const d = await lay(); t.assert('C4 after Clear nothing is left and the lines are the app\'s default ones', c.source === 'columns' && d.left === 0 && d.source === 'default' && d.n === '4+3', JSON.stringify(d));
  m = t.slog.length; await t.open('SampleHouse'); await served(m); const e = await lay();
  m = t.slog.length; await t.open('HospitalGarage'); await served(m); const f = await lay();
  t.assert('C5 a building opened over another, with no Clear between, gets its OWN lines (RED on main since §14.1: the Garage kept SampleHouse\'s walls\' lines)', e.source === 'walls' && f.source === 'columns' && f.n === c.n, JSON.stringify([e, f]));
  console.log('§GRID-CLEAR-LINES SampleHouse ' + a.source + ' ' + a.n + ' -> ' + b.source + ' ' + b.n + ' | Garage ' + c.source + ' ' + c.n + ' -> ' + d.source + ' ' + d.n);
}, { protocolTimeout: 300000 });
