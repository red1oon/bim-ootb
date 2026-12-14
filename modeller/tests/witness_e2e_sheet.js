#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-E2E-SHEET: prompts/SPEC_SHEETS.md §3.2 (the SHEET section of Export ▸ 2D drawings), real user path, numbers not eyes.
 * ISSUE IT PROVES OR DISPROVES: the sheet is composed IN THE PAGE (lazy scripts, real clicks), and what the user downloads is the same sheet the
 * node pipeline (W-SHEET-GRADE) judges, byte for byte. A node-only witness would not see a page that composes nothing.
 *   E1 LAZY     — before "Compose sheet" the page has no SheetCompose; after it, it has (loaded on first use, not at boot).
 *   E2 COMPOSE  — real clicks: plan 1 at 1:50 (select), Compose → the §SHEET line names the paper and 1:50; every view row is listed.
 *   E3 PLACE    — a typed view row (x + 25) → "Apply view rows" → the §SHEET_VIEW line of that view says by=user at the typed x.
 *   E4 PARITY   — the downloaded sheet DXF == SheetCompose.toDxf of the same views / scales / rows in node, byte for byte.
 * usage: NODE_PATH=~/bim-compiler/node_modules flock /tmp/claude-1000/browser.lock node modeller/tests/witness_e2e_sheet.js
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const fs = require('fs'), path = require('path');
const M = path.join(__dirname, '..'), D = path.join(M, 'dxf2bim') + '/', IFC = path.join(M, '..', 'IFC', 'Duplex_ARC.ifc');
runE2E('W-E2E-SHEET', async (t) => {
  await t.open(null, { rowText: 'Duplex · ARC' });
  await t.sleep(3000);
  await t.pg.evaluate(() => { window.__dl = null; const o = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { window.__dl = b; return o(b); }; });
  await t.pg.click('#b-export'); await t.sleep(300);
  await t.pg.click('#m-export-panel .me-row[data-key="dxf"]');
  await t.pg.waitForFunction(() => { const p = document.getElementById('m-dxfexp-panel'); return p && p.style.display !== 'none' && /Drawable|Not drawable|Could not/.test(p.textContent); }, { timeout: 180000 });
  const before = await t.pg.evaluate(() => typeof window.SheetCompose);
  await t.pg.select('#dxfexp-sheet select[data-ss="FLOOR_LEVEL_1"]', '50');
  await t.pg.click('#dxfexp-compose');
  await t.pg.waitForFunction(() => !!document.querySelector('#dxfexp-sheet [data-rx]') || /SHEET_FIT/.test(document.getElementById('dxfexp-sheet').textContent), { timeout: 60000 });
  const after = await t.pg.evaluate(() => typeof window.SheetCompose);
  t.assert('E1 LAZY (no SheetCompose before the first compose, present after)', before === 'undefined' && after === 'object', `before=${before} after=${after}`);
  const sl = t.slog.filter(l => /^§SHEET/.test(l)), head = sl.filter(l => /^§SHEET paper=/.test(l)).pop() || '';
  const rowsShown = await t.pg.evaluate(() => [...document.querySelectorAll('#dxfexp-sheet [data-rx]')].map(e => e.getAttribute('data-rx')));
  t.assert('E2 COMPOSE (§SHEET names the paper, plan 1 at 1:50, every view has a row)', /§SHEET paper=A\d/.test(head) && sl.some(l => /§SHEET_VIEW id=FLOOR_LEVEL_1 scale=1:50/.test(l)) && rowsShown.length === 2, head + ' rows=' + rowsShown.join(','));
  const x0 = await t.pg.evaluate(() => Number(document.querySelector('#dxfexp-sheet [data-rx="FLOOR_LEVEL_2"]').value));
  await t.pg.evaluate((x) => { const e = document.querySelector('#dxfexp-sheet [data-rx="FLOOR_LEVEL_2"]'); e.value = String(x); }, x0 + 25);
  const n0 = t.slog.length; await t.pg.click('#dxfexp-place');
  await t.sleep(1500);
  const vl = t.slog.slice(n0).filter(l => /§SHEET_VIEW id=FLOOR_LEVEL_2/.test(l)).pop() || '';
  const ax = Number((/anchor=([-\d.]+),/.exec(vl) || [])[1]);
  t.assert('E3 PLACE (a typed row is taken: by=user at the typed x)', /by=user/.test(vl) && Math.abs(ax - (x0 + 25)) < 0.06, vl.slice(0, 200));
  await t.pg.click('#dxfexp-sheetdxf'); await t.sleep(800);
  const txt = await t.pg.evaluate(async () => window.__dl ? await window.__dl.text() : null);
  // node: the same views / scales / user row
  const WebIFC = require('web-ifc'), initSqlJs = require('sql.js'), Core = require(D + 'ifc_extract_core.js'), S = require(D + 'std2d.js'), SC = require(path.join(M, 'sheet_compose.js'));
  const SQL = await initSqlJs(), api = new WebIFC.IfcAPI(); await api.Init(); const sdb = new SQL.Database();
  await Core.extractToDb({ WebIFC, ifcApi: api, ifcData: new Uint8Array(fs.readFileSync(IFC)), db: Core.sqljsDb(sdb), Buf: Core.browserBuf, buildingName: 'DUPLEX', sourceName: 'Duplex_ARC.ifc' });
  const q = sql => { const r = sdb.exec(sql); return r.length ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) : []; };
  const R50 = S.writeStdSet(q, 'DUPLEX', { scale: 50 }), R100 = S.writeStdSet(q, 'DUPLEX');
  const views = [{ id: 'FLOOR_LEVEL_1', scale: 50, text: R50.files['DUPLEX_FLOOR_LEVEL_1_std.dxf'] }, { id: 'FLOOR_LEVEL_2', scale: 100, text: R100.files['DUPLEX_FLOOR_LEVEL_2_std.dxf'] }];
  const yRow = Number((/anchor=[-\d.]+,([-\d.]+)/.exec(vl) || [])[1]);
  const sh = SC.compose(views, { paper: null, rows: { FLOOR_LEVEL_2: { x: x0 + 25, y: yRow } } }), want = sh.ok ? SC.toDxf(sh) : null;
  t.assert('E4 PARITY (downloaded sheet DXF == node compose, byte for byte)', !!txt && txt === want, `page=${txt ? txt.length : 'none'} node=${want ? want.length : 'none'} paper=${sh.paper}`);
});
