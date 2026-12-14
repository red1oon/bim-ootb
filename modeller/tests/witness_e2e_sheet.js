#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-E2E-SHEET: prompts/SPEC_SHEETS.md §3.2 (the SHEET section of Export ▸ 2D drawings), real user path, numbers not eyes.
 * ISSUE IT PROVES OR DISPROVES: the sheet is composed IN THE PAGE (lazy scripts, real clicks), and what the user downloads is the same sheet the
 * node pipeline (W-SHEET-GRADE) judges, byte for byte. A node-only witness would not see a page that composes nothing.
 *   E1 LAZY     — before "Compose sheet" the page has no SheetCompose; after it, it has (loaded on first use, not at boot).
 *   E2 COMPOSE  — real clicks: plan 1 at 1:50 (select), Compose → the §SHEET line names the paper and 1:50; every view row is listed.
 *   E3 PLACE    — a typed view row (x + 25) → "Apply view rows" → the §SHEET_VIEW line of that view says by=user at the typed x.
 *   E4 PARITY   — the downloaded sheet DXF == SheetCompose.toDxf of the same views / scales / rows in node, byte for byte.
 *   E5 REGISTER — (SPEC_SHEETS §11.4) the register file input: the row whose sha256 is the opened file's fills the drawing number, and the DXF carries it.
 *   E6 FDN-CUT  — (SPEC_SHEETS §11.5) the foundation plan's YELLOW cut height switched by typing in the panel (1.2 -> by=user, falsified 6/7), and back.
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
  const planIds = await t.pg.evaluate(() => { const B = window.__dxfexpLastB; return B && B.R ? B.R.views.plan.map(v => v.view) : []; });   // every plan of the set (SPEC_SHEETS §ROUND-TRIP-CLOSING G5: + FLOOR_T_FDN on Duplex)
  t.assert('E2 COMPOSE (§SHEET names the paper, plan 1 at 1:50, every view has a row)', /§SHEET paper=A\d/.test(head) && sl.some(l => /§SHEET_VIEW id=FLOOR_LEVEL_1 scale=1:50/.test(l)) && planIds.length >= 2 && rowsShown.slice().sort().join() === planIds.slice().sort().join(), head + ' rows=' + rowsShown.join(',') + ' plans=' + planIds.join(','));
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
  const views = R100.views.plan.map(v => v.view).map(id => id === 'FLOOR_LEVEL_1' ? { id, scale: 50, text: R50.files['DUPLEX_' + id + '_std.dxf'] } : { id, scale: 100, text: R100.files['DUPLEX_' + id + '_std.dxf'] });
  const yRow = Number((/anchor=[-\d.]+,([-\d.]+)/.exec(vl) || [])[1]);
  // every view's anchor as the page placed it after the typed row (a third plan, the foundation plan, keeps the place its first compose gave it), on the page's paper
  // the page's own composed sheet (paper + every view's row) is the input to node, so a third plan (the foundation plan, §ROUND-TRIP-CLOSING G5) sits where the page put it
  const pgOut = await t.pg.evaluate(() => { const o = window.__dxfexpLastB && window.__dxfexpLastB.sheet && window.__dxfexpLastB.sheet.out; return o ? { project: window.__dxfexpLastB.project || null, paper: o.paper, rows: Object.fromEntries(o.views.map(v => [v.id, { x: v.row.x, y: v.row.y }])) } : null; });
  const rowsAll = views.length > 2 && pgOut ? pgOut.rows : { FLOOR_LEVEL_2: { x: x0 + 25, y: yRow } }, pp = views.length > 2 && pgOut ? pgOut.paper : null;
  const sh = SC.compose(views, { paper: pp, rows: rowsAll, project: pgOut ? pgOut.project : null }), want = sh.ok ? SC.toDxf(sh) : null;
  if (process.env.E4_DUMP) { fs.writeFileSync(process.env.E4_DUMP + '.page', txt || ''); fs.writeFileSync(process.env.E4_DUMP + '.node', want || ''); }
  t.assert('E4 PARITY (downloaded sheet DXF == node compose, byte for byte)', !!txt && txt === want, `page=${txt ? txt.length : 'none'} node=${want ? want.length : 'none'} paper=${sh.paper}`);
  // E5 REGISTER (SPEC_SHEETS §11.4): the real file input takes the project's register (the ERP Export Register shape); the row of the opened file (its sha256) fills the block
  const sha = require('crypto').createHash('sha256').update(fs.readFileSync(IFC)).digest('hex'), regPath = path.join(require('os').tmpdir(), 'w_e2e_sheet_register.json');
  fs.writeFileSync(regPath, JSON.stringify([{ no: 'A-201', rev: 2, status: 'CO', discipline: 'ARC', filekind: 'IFC', sha256: sha, name: 'Duplex model' }, { no: 'S-100', rev: 1, status: 'IP', discipline: 'STR', filekind: 'DXF', sha256: 'ab'.repeat(32), name: 'Foundation plan' }]));
  const n5 = t.slog.length, inp = await t.pg.$('#dxfexp-reg'); await inp.uploadFile(regPath);
  await t.pg.waitForFunction(() => /A-201/.test((document.querySelector('#dxfexp-sheet') || {}).textContent || '') || [...document.querySelectorAll('#dxfexp-sheet [data-tb="number"]')].some(e => e.value === 'A-201'), { timeout: 30000 }).catch(() => {});
  const rl = t.slog.slice(n5).filter(l => /§SHEET_TB_REGISTER/.test(l)), num = await t.pg.evaluate(() => { const e = document.querySelector('#dxfexp-sheet [data-tb="number"]'); return e ? e.value : null; });
  const panel5 = await t.pg.evaluate(() => { const e = document.querySelector('#dxfexp-sheet'); return e ? e.textContent.replace(/\s+/g, ' ').slice(-500) : 'no #dxfexp-sheet'; });
  if (!(await t.pg.$('#dxfexp-sheetdxf'))) t.assert('E5 REGISTER (a loaded register row of this file fills the drawing number; the downloaded DXF carries it)', false, 'no sheet after the register: ' + rl.join(' | ').slice(0, 200) + ' panel=' + panel5);
  await t.pg.evaluate(() => { window.__dl = null; }); await t.pg.click('#dxfexp-sheetdxf'); await t.sleep(800);
  const txt5 = await t.pg.evaluate(async () => window.__dl ? await window.__dl.text() : null);
  t.assert('E5 REGISTER (a loaded register row of this file fills the drawing number; the downloaded DXF carries it)', rl.some(l => /matched=A-201\/2 by=sha256/.test(l)) && num === 'A-201' && !!txt5 && /\nA-201\n/.test(txt5), rl.join(' | ').slice(0, 300) + ' input=' + num + ' dxf_has=' + (txt5 ? /\nA-201\n/.test(txt5) : 'none'));
  // E6 FDN-CUT (SPEC_SHEETS §11.5): the foundation plan's YELLOW cut height switched from the panel by typing, and back
  const fdnState = async () => t.pg.evaluate(() => { const e = document.querySelector('#dxfexp-fdncut'), B = window.__dxfexpLastB, m = B && B.marked ? Object.keys(B.marked).filter(n => /_FLOOR_T_FDN_std\.dxf$/.test(n)).map(n => B.marked[n])[0] : null;
    return { has: !!e, value: e ? e.value : null, yellow: e ? /250, 204, 21|facc15/i.test(e.getAttribute('style') || '') : null, dflt: m ? /@DEFAULT=plan\.foundation_cut/.test(m) : null }; });
  const f0 = await fdnState(), typeCut = async v => { const n = t.slog.length; await t.pg.evaluate((x) => { const e = document.querySelector('#dxfexp-fdncut'); if (!e) return; e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await t.sleep(2500); return t.slog.slice(n); };
  const l1 = f0.has ? await typeCut('1.2') : [], f1 = await fdnState(), l2 = f0.has ? await typeCut('') : [], f2 = await fdnState();
  const fp = (ls, re) => ls.filter(l => re.test(l)).pop() || '';
  const u = fp(l1, /^§FDN_PLAN storey/), uf = fp(l1, /^§FDN_PLAN_FALSIFIED/), m = fp(l2, /^§FDN_PLAN storey/);
  t.assert('E6 FDN-CUT (the foundation plan cut: 0.562 yellow by method; typed 1.2 -> by=user cut_z=-0.050 walls_cut=6/7, falsified, no @DEFAULT; emptied -> by=method cut_z=-0.688, @DEFAULT back)',
    f0.has && f0.value === '0.562' && f0.yellow && f0.dflt === true && /cut_z=-0\.050 by=user walls_cut=6\/7/.test(u) && /walls_cut=6\/7/.test(uf) && f1.dflt === false && !f1.yellow && /cut_z=-0\.688 by=method/.test(m) && f2.dflt === true && f2.yellow,
    `before=${JSON.stringify(f0)} typed: ${u.slice(0, 90)} | ${uf.slice(0, 70)} after=${JSON.stringify(f1)} emptied: ${m.slice(0, 90)} after=${JSON.stringify(f2)}`);
});
