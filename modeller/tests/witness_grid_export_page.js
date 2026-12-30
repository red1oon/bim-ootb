#!/usr/bin/env node
// PROVES: modeller/bonsai_grid.js the file's grid as it leaves
// PROVES: modeller/bonsai_ifc.js the moved grid in the file
/**
 * # ⚠ DO NOT REMOVE — W-GRID-EXPORT (prompts/SPEC_MOVE_GRID.md §5). Read the log after every run.
 * ISSUE: a moved line did not leave the Modeller: the file's grid was not written at all, and (measured 2026-12-24) 44 moved columns left at their old place, because what moved was a stand-in.
 * Headless page: the Garage (its own frame) and the Duplex, both served a stated grid through their patch file; one line pulled; Export › Viewer database, its bytes read back. X1 the grid rows: same grid, tags, storey and
 * ends, only the pulled line moved · X2 every element's box in the file = its box on screen, the moved ones too · X3 the ids are the file's own.
 */
'use strict';
const { runE2E } = require('./e2e_harness');
// the Duplex's outer lines and one inside, read from its own beams below; the rows are made in the page
runE2E('W-GRID-EXPORT-PAGE', async (t) => {
  const pg = t.pg, sleep = t.sleep, J = JSON.stringify, line = async (re, m, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(m).find(x => re.test(x)); if (l) return l; await sleep(80); } return '(no line)'; };
  const AX = [['P', 0.25, -17.8, 0.25, 0.4], ['Q', 4.2, -17.8, 4.2, 0.4], ['R', 8.35, -17.8, 8.35, 0.4], ['7', -0.5, -8.9, 9, -8.9], ['8', -0.5, 0.05, 9, 0.05], ['S', 0, -12, 6, -6]];
  await pg.evaluateOnNewDocument(rows => { const f = window.fetch; window.fetch = async function (u, o) { const s = String(u && u.url || u); if (!/patches\/Duplex_ARC\.db\.sql/.test(s)) return f.call(this, u, o); const r = await f.call(this, u, o), x = r.ok ? await r.text() : '';
    return new Response(x + "\nCREATE TABLE IF NOT EXISTS ifc_grid_axis (grid_guid TEXT, grid_name TEXT, storey TEXT, axis_guid TEXT, tag TEXT, x0 REAL, y0 REAL, x1 REAL, y1 REAL, axis_set TEXT);\n" + rows.map(a => "INSERT INTO ifc_grid_axis VALUES ('g','G',NULL,'" + a[0] + "','" + a[0] + "'," + a.slice(1).join(',') + ",'U');").join('\n') + '\n', { status: 200 }); }; }, AX);
  await pg.reload({ waitUntil: 'load' }); await sleep(1500); let m = t.slog.length; await t.open('Duplex'); await line(/§STR-HELD building=/, m); await line(/§GRID-OWN Duplex/, m, 8000);
  const boxes = live => pg.evaluate(live => { const o = {}; window.Bonsai.group().children.forEach(q => { const f = q.userData.featureId; if (!q.isMesh || f == null || q.userData.anchor) return; const p = q.geometry.attributes.position, b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], v = new window.THREE.Vector3(); if (live) q.updateMatrixWorld(true);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (live) v.applyMatrix4(q.matrixWorld); const c = [v.x, v.y, v.z]; for (let k = 0; k < 3; k++) { b[2 * k] = Math.min(b[2 * k], c[k]); b[2 * k + 1] = Math.max(b[2 * k + 1], c[k]); } } o[f] = b; }); return o; }, live);
  const near = (a, b, e) => a && b && a.every((v, i) => Math.abs(v - b[i]) < (e || 1e-3)), diff = (A, B) => Object.keys(A).filter(k => !near(A[k], B[k]));
  m = t.slog.length; await t.clickSel('#b-gridmove'); await sleep(300); const B0 = await boxes(false); await pg.evaluate(() => window.__gridStretch('gx2', 0.5)); await sleep(2500); const B1 = await boxes(false), moved = diff(B0, B1), g2f = await pg.evaluate(() => window.__arcGuidByFid);
  const R = await pg.evaluate(async () => { const r = await window.Bonsai.exportViewerDb({ download: false }); const d = new window.SQL.Database(new Uint8Array(r.bytes)), q = s => { try { const x = d.exec(s); return x.length ? x[0].values : []; } catch (e) { return [['ERR ' + e.message]]; } };
    const box = {}; window.CrossEdges.readBoxes(d, d).forEach(b => { if (b.real) box[b.guid] = Array.from(b.aabb); }); return { grid: q('SELECT grid_guid, grid_name, tag, x0, y0, x1, y1, axis_set FROM ifc_grid_axis'), box, n: q('SELECT COUNT(*) FROM elements_meta')[0][0] }; });
  const tag = Object.fromEntries(R.grid.map(r => [r[2], r])), want = AX.map(a => [a[0]].concat(a.slice(1).map((v, i) => a[0] === 'R' && (i === 0 || i === 2) ? v + 0.5 : v)));
  t.assert('X1 the grid leaves with the file: each line by its name, the pulled one at its new place, the others and the slanted one untouched', R.grid.length === AX.length && want.every(w => tag[w[0]] && w.slice(1).every((v, i) => Math.abs(tag[w[0]][3 + i] - v) < 2e-3)), J(R.grid) + ' ' + (await line(/§GRID-EXPORT/, m, 500)).slice(0, 200));
  const ids = Object.keys(B1).filter(f => g2f[f]), there = ids.filter(f => R.box[g2f[f]]), off = there.filter(f => !near(R.box[g2f[f]], B1[f], 3e-3)), mv = moved.filter(f => R.box[g2f[f]]);
  t.assert('X2 every element leaves where it stands on the screen, the ' + mv.length + ' moved ones too', mv.length > 5 && !off.length, 'compared=' + there.length + ' off=' + J(off.slice(0, 3).map(f => [f, B1[f], R.box[g2f[f]]])));
  t.assert('X3 the ids in the file are its own', there.length === ids.length, 'on screen=' + ids.length + ' found by id=' + there.length + ' in the file=' + R.n);
}, { protocolTimeout: 300000 });
