#!/usr/bin/env node
// PROVES: modeller/project_browser.js the drawings opened with a project stand under Sheets · one row each and a row opens their panel
/**
 * # ⚠ DO NOT REMOVE — W-PROJECT-BROWSER-SHEETS (prompts/SPEC_REVIT_LENS.md §4e). Read the log after every run.
 * ISSUE: "Sheets: only what exists". With the ribbon on, the public sample's drawings are opened through Open, as a person does; the branch must come by itself.
 *   S1 before: no Sheets branch · S2 after: one row for each drawing read, under its own name · S3 the panel closed: a row opens it, a second click leaves it open. INCONCLUSIVE without the sample.
 */
'use strict';
const { runE2E } = require('./e2e_harness'), fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', '..', 'samples', 'german_house_scan');
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => /\.dxf$/i.test(f)).map(f => path.join(DIR, f)) : []; if (!files.length) { console.log('§W-PROJECT-BROWSER-SHEETS files=0 VACUOUS verdict=INCONCLUSIVE'); process.exit(2); }
runE2E('W-PROJECT-BROWSER-SHEETS', async (t) => {
  const pg = t.pg, rows = () => pg.evaluate(() => [...document.querySelectorAll('[data-tcat="sheets"][data-bnode]')].map(d => d.textContent.trim()));
  await pg.waitForFunction('window.DxfImportUI && window.Bonsai && window.Bonsai.outliner && document.getElementById("b-open")', { timeout: 60000 }); await t.sleep(1500);
  await t.clickSel('#m-pill'); await pg.waitForFunction('window.ProjectBrowser && window.ProjectBrowser.on && document.querySelector("[data-tcat=views]")', { timeout: 30000 });
  t.assert('S1 no drawings: no Sheets branch', !(await pg.$('[data-tcat="sheets"]')), '');
  await t.clickSel('#rl [data-press="b-open"]'); await pg.waitForSelector('#m-open-panel .mo-row[data-key="__dxf"]', { visible: true });
  const [ch] = await Promise.all([pg.waitForFileChooser(), pg.click('#m-open-panel .mo-row[data-key="__dxf"]')]); await ch.accept(files);
  await pg.waitForFunction('window.DxfImportUI.state.sheets && window.DxfImportUI.state.panel && document.getElementById("b-2d").style.display !== "none"', { timeout: 100000 }); await t.sleep(2500);
  const names = await pg.evaluate(() => window.DxfImportUI.state.sheets.map(s => s.name)), R = await rows();
  t.assert('S2 one row for each drawing, by its name', R.length === names.length && names.length > 0 && names.every((n, i) => R[i].startsWith(n)), 'files=' + files.length + ' rows=' + JSON.stringify(R));
  const shut = () => pg.evaluate(() => !!window.DxfImportUI.state.closed); if (!(await shut())) await pg.evaluate(() => window.DxfImportUI.togglePanel()); const was = await shut();
  const press = async () => { await pg.$eval('[data-bnode="d|0"]', e => e.scrollIntoView({ block: 'center' })); await t.clickSel('[data-bnode="d|0"]'); await t.sleep(300); return shut(); }, a = await press(), b = await press();
  t.assert('S3 a row opens the drawings panel and leaves it open', was && !a && !b, [was, a, b].map(x => x ? 'closed' : 'open').join(' → '));
});
