#!/usr/bin/env node
// Guide frames for docs/ModellerGuide.md "The ribbon" (bim-compiler docs/img/modeller/ribbon-*.png). NOT a witness: it takes real frames of the app on the Duplex and prints what stands in each (§GUIDE-RIBBON).
// ISSUE it serves: the guide showed the round tools only; a reader could not see the ribbon, the tab a selection opens, the sizes in boxes, or where our own tools went. usage: node capture_guide_ribbon.js <out dir>
'use strict';
const path = require('path'); const { runE2E } = require('./e2e_harness'); const OUT = process.argv[2] || path.join(__dirname, 'e2e_shots');
runE2E('GUIDE-RIBBON', async (t) => {
  const pg = t.pg, sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms) => { const e = Date.now() + (ms || 20000); while (Date.now() < e) { if (await f()) return true; await sleep(100); } return false; };
  const say = async n => console.log('§GUIDE-RIBBON ' + n + ' ' + JSON.stringify(await pg.evaluate(() => ({ tab: (document.querySelector('#rl .rl-tab.on') || {}).textContent, sizes: [...document.querySelectorAll('#dim-size label')].map(l => l.textContent.trim() + ' ' + l.querySelector('input').value), box: [...document.querySelectorAll('#rl-own [data-own-head]')].map(b => b.textContent).join(), stat: document.getElementById('stat').textContent.slice(0, 80) })))), shot = async n => { await pg.evaluate(() => { window.A.requestRender && A.requestRender(); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }); await sleep(250); await pg.screenshot({ path: path.join(OUT, n + '.png') }); await say(n); };
  const view = async (p, q) => { await until(() => pg.evaluate(() => !window.__flyLive)); await pg.evaluate((p, q) => { Bonsai.lookFrom('Iso'); A.camera.up.set(0, 0, 1); A.camera.position.set(...p); A.controls.target.set(...q); A.controls.update(); A.camera.updateMatrixWorld(true); }, p, q); };
  await t.open('Duplex'); await t.clickSel('#m-pill'); await until(() => pg.evaluate(() => !!(window.RevitLens && RevitLens.on))); await sleep(1200);
  await view([26, -30, 16], [4.4, -9, 3]); await shot('ribbon-workspace');
  const wall = await pg.evaluate(() => { const L = BOMTreeOutliner.parts().filter(e => /^IfcWall/.test(e.cls)).map(e => ({ f: __arcFidByGuid[e.guid], n: e.name })).filter(x => x.f != null); return (L.find(x => /138157/.test(x.n)) || L[0]).f; });
  await pg.evaluate(f => Bonsai.select(f), wall); await pg.evaluate(() => Bonsai.paramLib()); await sleep(800); await view([24, -18, 9], [6, -9, 2.6]); await shot('ribbon-modify-walls');
  await pg.evaluate(() => { document.activeElement && document.activeElement.blur(); }); await pg.keyboard.press('Escape'); await sleep(300); await pg.evaluate(() => [...document.querySelectorAll('#rl-own [data-own-head]')].find(b => b.dataset.ownHead === 'Fill').click()); await sleep(200);
  await pg.evaluate(async () => { const S = await Bonsai.sectionLib(); const v = [...document.querySelectorAll('[data-tcat="views"][data-bnode]')].find(d => /Level 1/.test(d.textContent)); v.click(); await new Promise(r => setTimeout(r, 900)); }); await view([1, -25, 12], [4.4, -9.6, 0]); await shot('ribbon-floor-plan');
  t.assert('three frames', true);
}, { width: 1440, height: 810 });
