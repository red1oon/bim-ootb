#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-E2E-SHEET-REGEN: prompts/SPEC_SHEETS.md §7 (regenerate on edit), the browser half. Numbers, not eyes.
 * ISSUE IT PROVES OR DISPROVES: the 2D export reads the IFC the user OPENED (window.__lastIfcFile); a Modeller edit is in the Modeller's model, not in that
 * file. So "re-export after an edit" only shows the edit if the export can draw from the CURRENT model. This witness measures that path:
 *   M0 STOREYS     — (SPEC_SHEETS §ROUND-TRIP-CLOSING gap 7) the Modeller's IFC of the OPENED building holds the storeys the open model declares
 *                    (storey_elevation of window.__dwBuf: name, placement z, Elevation; read back by IfcOpenShell, levels_ifc.py) and each seed element sits in
 *                    the storey its source row names (elements_meta.storey), per storey count = the open model's count of exported seeds; RED on main: 0 storeys.
 *   M1 CURRENT     — "Redraw from the current model" (the Modeller's own IFC build, Bonsai.ifc.exportModel {download:false}) gives a drawable set.
 *   (measured 2026-12-14: on an OPENED building that IFC has no IfcBuildingStorey, so M1 reads INCONCLUSIVE with that reason, never a crash; M3 then has nothing to show.)
 *   M2 SAME-MODEL  — with NO edit, the current-model set draws the same views, the same grid labels and positions, and the same storeys as the opened IFC
 *                    (if not, the current-model route would change the drawing by itself: every difference is listed).
 *   M3 KEPT        — exporting again (the opened IFC re-read), the sheet composed before comes back (§SHEET_KEPT rows >= 1) and the typed view row is kept.
 * usage: NODE_PATH=~/bim-compiler/node_modules flock /tmp/claude-1000/browser.lock node modeller/tests/witness_e2e_sheet_regen.js
 */
'use strict';
const { runE2E } = require('./e2e_harness');
runE2E('W-E2E-SHEET-REGEN', async (t) => {
  await t.open(null, { rowText: 'Duplex · ARC' });
  await t.sleep(3000);
  await t.pg.evaluate(() => { try { localStorage.removeItem('m-sheet:DUPLEX'); } catch (e) { } });
  await t.pg.click('#b-export'); await t.sleep(300);
  await t.pg.click('#m-export-panel .me-row[data-key="dxf"]');
  await t.pg.waitForFunction(() => { const p = document.getElementById('m-dxfexp-panel'); return p && /Drawable|Not drawable|Could not/.test(p.textContent); }, { timeout: 180000 });
  await t.pg.click('#dxfexp-compose');
  await t.pg.waitForFunction(() => !!document.querySelector('#dxfexp-sheet [data-rx]'), { timeout: 60000 });
  const x0 = await t.pg.evaluate(() => Number(document.querySelector('#dxfexp-sheet [data-rx="FLOOR_LEVEL_1"]').value));
  await t.pg.evaluate((x) => { document.querySelector('#dxfexp-sheet [data-rx="FLOOR_LEVEL_1"]').value = String(x); }, x0 + 15);
  await t.pg.click('#dxfexp-place'); await t.sleep(1500);
  const orig = await t.pg.evaluate(() => { const B = window.__dxfexpLastB; return B ? { files: Object.keys(B.R.files).sort(), grid: B.R.grid, storeys: B.R.views.plan.map(p => p.storey.name), drawable: B.report.drawable } : null; });
  // M3 first, on the route that works for every model: export again (the opened IFC re-read) -> the composed sheet comes back with the typed row
  const nKept0 = t.slog.length;
  await t.pg.evaluate(async () => { await window.DxfExportUI.run(); });
  const keptLine = t.slog.slice(nKept0).filter(l => /§SHEET_KEPT/.test(l)).pop() || '';
  await t.pg.click('#dxfexp-compose'); await t.pg.waitForFunction(() => !!document.querySelector('#dxfexp-sheet [data-rx]'), { timeout: 60000 }); await t.sleep(800);
  const xBack = await t.pg.evaluate(() => Number(document.querySelector('#dxfexp-sheet [data-rx="FLOOR_LEVEL_1"]').value));
  t.assert('M3 KEPT (re-export: the composed sheet comes back, the typed row kept)', /rows=[1-9]/.test(keptLine) && Math.abs(xBack - (x0 + 15)) < 0.06, `${keptLine} FLOOR_LEVEL_1 x=${xBack} typed=${(x0 + 15).toFixed(1)}`);
  // M0 (gap 7): the opened building's own IFC, read back by IfcOpenShell (not our code)
  {
    const cp = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
    const ex = await t.pg.evaluate(async () => {
      const r = await window.Bonsai.ifc.exportModel({ download: false }), b = r.bytes; let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      const d = new window.SQL.Database(new Uint8Array(window.__dwBuf)), rows = q => { const x = d.exec(q); return x.length ? x[0].values : []; };
      const declared = rows('SELECT name, placement_z_m, elevation_attr_m FROM storey_elevation WHERE placement_z_m IS NOT NULL ORDER BY placement_z_m'), stOf = {}; rows('SELECT guid, storey FROM elements_meta').forEach(v => { stOf[v[0]] = v[1]; }); d.close();
      const gbf = window.__arcGuidByFid || {}, want = {}; window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_INSERT' && !(o.parameters || {}).anchorOnly).forEach(o => { const g = gbf[o.id]; const n = g != null ? stOf[g] : null; if (n != null && declared.some(v => v[0] === n)) want[n] = (want[n] || 0) + 1; });
      return { b64: btoa(s), declared, want };
    });
    const f = path.join(os.tmpdir(), 'w_e2e_sheet_regen_M0.ifc'); fs.writeFileSync(f, Buffer.from(ex.b64, 'base64'));
    const r = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'levels_ifc.py'), 'export', f], { encoding: 'utf8', maxBuffer: 1 << 26 }); let j = {}; try { j = JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { j = { error: (r.stderr || '').slice(-300) }; }
    const got = (j.storeys || []).map(s => [s.name, s.z, s.elevation]), near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1e-6;
    const sameSt = got.length === ex.declared.length && ex.declared.every(d => got.some(g => g[0] === d[0] && near(g[1], d[1]) && near(g[2], d[2] == null ? d[1] : d[2])));
    const cnt = Object.fromEntries(Object.entries(j.contains || {}).map(([k, v]) => [k, v.length])), sameIn = Object.keys(ex.want).length > 0 && Object.keys(ex.want).every(k => cnt[k] === ex.want[k]);
    console.log('§M0 file=' + f + ' ifcopenshell storeys=' + JSON.stringify(got) + ' declared=' + JSON.stringify(ex.declared) + ' contained=' + JSON.stringify(cnt) + ' expected=' + JSON.stringify(ex.want) + (j.error ? ' ERROR ' + j.error : ''));
    if (!ex.declared.length) console.log('§INCONCLUSIVE M0 STOREYS: the open model declares no storey (no storey_elevation rows)');
    else t.assert('M0 STOREYS (the opened building\'s IFC holds its declared storeys, each seed element contained in its own storey; IfcOpenShell)', sameSt && sameIn, `storeys ${got.length}/${ex.declared.length} match=${sameSt} contained=${JSON.stringify(cnt)} expected=${JSON.stringify(ex.want)}`);
  }
  const cur = await t.pg.evaluate(async () => { const B = await window.DxfExportUI.runCurrent(); return B ? { files: Object.keys(B.R.files).sort(), grid: B.R.grid, storeys: B.R.views.plan.map(p => p.storey.name), drawable: B.report.drawable, prefix: B.prefix } : null; });
  const refused = t.slog.some(l => /current model refused: its IFC has no IfcBuildingStorey/.test(l));
  if (!cur && refused) { console.log('§INCONCLUSIVE M1 CURRENT: the current model IFC has no IfcBuildingStorey (an opened building), refused with that reason'); t.assert('M1b REFUSED-CLEARLY (no crash: the panel says why)', await t.pg.evaluate(() => /cannot be drawn yet/.test(document.getElementById('m-dxfexp-panel').textContent)), 'refused'); return; }
  t.assert('M1 CURRENT (the current model draws a drawable set)', !!cur && cur.drawable, cur ? `prefix=${cur.prefix} files=${cur.files.length} drawable=${cur.drawable}` : 'no set');
  const diffs = [];
  if (orig && cur) {
    if (JSON.stringify(orig.files.map(f => f.replace(/^[A-Z0-9]+_/, ''))) !== JSON.stringify(cur.files.map(f => f.replace(/^[A-Z0-9]+_/, '')))) diffs.push(`views ${orig.files.length} vs ${cur.files.length}`);
    ['x', 'y'].forEach(a => { const o = (orig.grid[a] || []).map(g => g[0] + '@' + Number(g[1]).toFixed(3)).join(','), c = (cur.grid[a] || []).map(g => g[0] + '@' + Number(g[1]).toFixed(3)).join(','); if (o !== c) diffs.push(`grid ${a}: [${o}] vs [${c}]`); });
    if (orig.storeys.join('|') !== cur.storeys.join('|')) diffs.push(`storeys [${orig.storeys}] vs [${cur.storeys}]`);
  }
  t.assert('M2 SAME-MODEL (no edit: the current-model set = the opened IFC set in views, grid and storeys)', !!orig && !!cur && !diffs.length, diffs.join('; ') || 'same');
});
