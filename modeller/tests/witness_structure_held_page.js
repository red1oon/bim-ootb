#!/usr/bin/env node
// PROVES: modeller/str_walker_outliner.js the open holds the file's structure and lays no stand-ins over it
/**
 * # ⚠ DO NOT REMOVE — W-STRUCTURE-HELD-PAGE (prompts/SPEC_MOVE_GRID.md §1; the maths: witness_structure_held.js). Read the log after every run.
 * ISSUE: the seed may hold the structure and the real Open still draw the walker's stand-ins over it, or leave a building visited before without it.
 * Headless page, real Open of the Garage. P1 its own frame, no stand-in · P2 a click on a beam selects it · P3 a log kept from before with no edit in it: opened whole · P4 one with an edit in it: as saved, and said.
 */
'use strict';
const { runE2E } = require('./e2e_harness');
runE2E('W-STRUCTURE-HELD-PAGE', async (t) => {
  const pg = t.pg, sleep = t.sleep, K = 'HospitalGarage';
  const line = async (re, m, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 60000)) { const l = t.slog.slice(m).find(x => re.test(x)); if (l) return l; await sleep(100); } return '(no line)'; };
  const state = () => pg.evaluate(() => { const o = window.Bonsai.oplog._geomOps(), by = {}, q = window.Bonsai.oplog.db.exec("SELECT gid, COUNT(*) FROM kernel_ops GROUP BY gid"); (q.length ? q[0].values : []).forEach(v => { by[v[0]] = v[1]; }); return { rows: o.length, by, standins: o.filter(x => /^derived:(grid|str-walk)$/.test(String(x.parameters.provenance || ''))).length, beams: o.filter(x => x.parameters.ifc_class === 'IfcBeam').length }; });
  let m = t.slog.length; await t.open(K); let l = await line(/§STR-HELD building=/, m), w = await line(/§STRWALK-RENDER-WIRE/, m), s = await state();
  t.assert('P1 the Garage opens with its own 195 beams and 140 columns, no stand-in', /held=756/.test(l) && /not laid/.test(w) && s.standins === 0 && s.beams === 195 && s.by['strseed-' + K] === 756, l.slice(0, 200) + ' ' + JSON.stringify(s));
  const p = await pg.evaluate(() => { const O = window.Bonsai.oplog, c = window.A.camera, k = window.A.controls, r = window.A.renderer.domElement.getBoundingClientRect(), g = window.Bonsai.group(), L = O._geomOps().filter(x => x.parameters.ifc_class === 'IfcBeam');
    for (const o of L) { const me = window.Bonsai.meshFor(o.id), b = new window.THREE.Box3().setFromObject(me), q = b.getCenter(new window.THREE.Vector3()); c.up.set(0, 1, 0); c.position.set(q.x, q.y, b.max.z + 3); k.target.copy(q); k.update(); c.updateMatrixWorld(true);
      const R = new window.THREE.Raycaster(); R.setFromCamera(new window.THREE.Vector2(0, 0), c); const h = R.intersectObjects(g.children.filter(x => x.isMesh && x.visible), false)[0]; if (h && h.object.userData.featureId === o.id) return { f: o.id, x: r.left + r.width / 2, y: r.top + r.height / 2 }; } return null; });
  let sel = null; if (p) { await sleep(500); await pg.mouse.click(p.x, p.y); await sleep(700); sel = await pg.evaluate(() => { const T = window.Bonsai.group().children.filter(o => o.userData && o.userData.featureId != null); return { sel: window.__selState ? window.__selState() : null, stat: (document.getElementById('stat') || {}).textContent || '' }; }); }
  t.assert('P2 a click on a beam of the file takes hold of it', !!p && (t.slog.slice(m).some(x => new RegExp('(select|SEL|pick).*\\b' + p.f + '\\b', 'i').test(x)) || new RegExp('\\b' + p.f + '\\b').test(sel.stat)), JSON.stringify([p, sel]).slice(0, 260));
  // a log as an older version kept it: the ARC group and the stand-ins only
  const old = edit => pg.evaluate(async (K, edit) => { const O = window.Bonsai.oplog; O.clear(); const mk = (n, x, prov) => ({ op_type: 'GEOM_INSERT', params: { bbox: [0, 1, 0, 1, 0, 1], placement: { x, y: 0, z: 0, rot: 0 }, ifc_class: 'IfcColumn', provenance: prov }, outputGuid: n });
    await O.commitSeedGroup([mk('old-a', 0, 'ifc_extract')], 'arcseed-' + K); await O.commitSeedGroup([mk('old-b', 5, 'derived:grid')], 'strwalk-' + K); if (edit) await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: O._geomOps()[0].id, dx: 1, dy: 0, dz: 0 } }); O._save(); return O.length; }, K, edit);
  await old(false); await sleep(1500); await pg.reload({ waitUntil: 'load' }); await sleep(1500); m = t.slog.length; await t.open(K); l = await line(/§STR-HELD building=/, m); const again = await line(/§STR-HELD HospitalGarage/, m, 3000); s = await state();
  t.assert('P3 a kept log with no edit in it: opened whole', /seeded again/.test(again) && /held=756/.test(l) && s.standins === 0 && s.rows === 1252, again.slice(0, 160) + ' ' + JSON.stringify(s));
  await old(true); await sleep(1500); await pg.reload({ waitUntil: 'load' }); await sleep(1500); m = t.slog.length; await t.open(K).catch(() => 0); l = await line(/§STR-HELD building=/, m); const kept = await line(/§STR-HELD HospitalGarage/, m, 3000); s = await state();
  t.assert('P4 a kept log with an edit in it: as saved, and said', /kept as saved: 1 row/.test(kept) && /reason=saved-before/.test(l) && !s.by['strseed-' + K], kept.slice(0, 160) + ' ' + JSON.stringify(s));
}, { protocolTimeout: 300000 });
