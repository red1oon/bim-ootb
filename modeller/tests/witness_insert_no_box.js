#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-INSERT-NO-BOX (prompts/SPEC_PALETTE_LIBRARY.md §9). Read the log after every run; an exit code is not evidence.
 * ISSUE: "an inserted catalog component lands as a box and only refines on a toggle: the banned silent box fallback"
 * (owner 2026-09-27, BIMCompiler MODELLER_MASTER §VISION-REVIEW C1 / C2, row 14). Real page: Open Duplex, Insert, a catalog card, a canvas click.
 * Every claim is a number off app state (op rows, the scene mesh's vertex count vs the catalog asset's), never pixels. Nothing judged → INCONCLUSIVE.
 *   N1  a component WITH a real mesh, inserted by the real gesture → its FIRST drawing has the asset's vertex count, not the box (boxArrays: 8 vertices)
 *   N2  a component WITHOUT a mesh (the catalog's own: no geometry entry) → refused entry-no-real-mesh, 0 rows (RED on main: a box is placed)
 *   N3  an old-shaped row {hash, placement, lod:'200'} (what saved logs hold) folds with the real mesh; one naming a no-mesh component → no mesh drawn,
 *       §INSERT-NO-MESH counts it (never a box)
 *   N4  no visible LOD control (#b-lod)
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_insert_no_box.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const inc = (t, name, why) => { console.log('§NB INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
runE2E('W-INSERT-NO-BOX', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  await t.open('Duplex'); await t.foldSettled(0);
  // the catalog's own facts: a product with a mesh (the asset's vertex count) and one without, both offered as Insert cards
  const pick = await pg.evaluate(async () => { const L = window.Bonsai.library; const cards = Array.from(document.querySelectorAll('#ins-panel .ins-c[data-hash]')).map(e => e.getAttribute('data-hash'));
    return { cards: cards.length }; });
  await t.clickSel('#b-insert'); await sleep(400);
  const C = await pg.evaluate(async () => { const L = window.Bonsai.library, cards = Array.from(document.querySelectorAll('#ins-panel .ins-c[data-hash]')).map(e => e.getAttribute('data-hash'));
    const any = cards.find(h => L.get(h) && L.get(h).gh); if (any) await L.ensureMesh(any);
    const withMesh = cards.find(h => L.hasMesh(h)), nm = L.catalog().find(c => !L.hasMesh(c.hash) && (c.name || c.id)), noMesh = nm ? nm.hash : null;   // a no-mesh product: reachable by the panel's search
    const vc = h => { const c = L.get(h), g = c && c.gh && L._geom && L._geom[c.gh]; if (!g) return null; return Math.round(atob(g.v).length / 12); };
    return { cards: cards.length, withMesh, noMesh, assetVerts: withMesh ? vc(withMesh) : null, name: withMesh ? (L.get(withMesh).name || L.get(withMesh).id) : null, noName: noMesh ? (L.get(noMesh).name || L.get(noMesh).id) : null }; });
  console.log('§NB catalog ' + JSON.stringify(C));
  if (!C.withMesh) { inc(t, 'N1', 'no card with a mesh'); return; }
  // W-E2E-INSERT's own ground target: a real element's footprint centre + 3 m, dropped to z = 0 (on screen after Open + Fit)
  const probe = await pg.evaluate(() => { const g = window.Bonsai.group(); const m = g.children.find(o => o.isMesh && o.userData.featureId != null); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m), c = new window.THREE.Vector3(); b.getCenter(c); return [c.x + 3, c.y + 3, 0]; });
  const place = async (hash, dx) => { await pg.evaluate(h => { const e = document.querySelector('#ins-panel .ins-c[data-hash="' + h + '"]'); if (e) e.click(); }, hash); await sleep(300);
    const px = await t.proj(probe[0] + dx, probe[1], 0), n0 = (await t.oplog()).len, mark = t.slog.length;
    await pg.mouse.move(px[0], px[1]); await sleep(150); await pg.mouse.down(); await sleep(60); await pg.mouse.up();
    // the FIRST drawing of the new row (main drew a box first and refined later): read it as soon as the row's mesh exists
    const first = await pg.evaluate(async (n) => { for (let i = 0; i < 400; i++) { const O = window.Bonsai.oplog; if (O.length > n) { const id = O._geomOps()[O._geomOps().length - 1].id; const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === id); if (m) return { id, verts: m.geometry.attributes.position.count }; } await new Promise(r => setTimeout(r, 10)); } return null; }, n0);
    await sleep(2500); await t.foldSettled(mark, 60000);
    const n1 = (await t.oplog()).len, last = await t.lastOp(); return { rows: n1 - n0, last, first, lines: t.slog.slice(mark).filter(l => /INSERT|LOD400|mesh-upgrade/.test(l)).slice(0, 3) }; };
  const vertsOf = f => pg.evaluate(id => { const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === id); return m ? m.geometry.attributes.position.count : null; }, f);
  // N1
  const r1 = await place(C.withMesh, 0), v1 = r1.last ? await vertsOf(r1.last.id) : null;
  const f1 = r1.first ? r1.first.verts : null;
  console.log('§NB N1 ' + C.name + ' rows=' + r1.rows + ' fid=' + (r1.last && r1.last.id) + ' FIRST drawn verts=' + f1 + ' settled verts=' + v1 + ' asset verts=' + C.assetVerts + ' lod=' + (r1.last && r1.last.parameters.lod) + ' ' + JSON.stringify(r1.lines));
  t.assert('N1 a component with a mesh inserted → drawn FIRST as the asset (' + C.assetVerts + ' vertices), not the box; settled the same', r1.rows === 1 && f1 === C.assetVerts && v1 === C.assetVerts && (C.assetVerts === 8 || f1 !== 8), JSON.stringify({ rows: r1.rows, f1, v1, asset: C.assetVerts }));
  // N2
  if (!C.noMesh) inc(t, 'N2', 'no card without a mesh');
  else { await pg.click('#ins-search', { clickCount: 3 }); await pg.keyboard.type(String(C.noName)); await sleep(500);   // the panel's own search lists it
    const listed = await pg.evaluate(h => !!document.querySelector('#ins-panel .ins-c[data-hash="' + h + '"]'), C.noMesh); console.log('§NB N2 search "' + C.noName + '" lists it: ' + listed);
    const r2 = await place(C.noMesh, 3), ref = t.slog.find(l => /^§INSERT-REFUSE reason=entry-no-real-mesh /.test(l)) || null;
    console.log('§NB N2 ' + C.noName + ' rows=' + r2.rows + ' refuse=' + ref);
    t.assert('N2 a component without a mesh (' + C.noName + ') → refused entry-no-real-mesh, 0 rows', r2.rows === 0 && !!ref, JSON.stringify({ rows: r2.rows, ref })); }
  await t.clickSel('#b-insert'); await sleep(200);
  // N3 old-shaped rows (what saved logs hold): lod '200'
  const m3 = t.slog.length;
  const r3 = await pg.evaluate(async (a, b, p) => { const O = window.Bonsai.oplog, ids = [];
    ids.push((await O.commit({ op_type: 'GEOM_INSERT', parameters: { hash: a, placement: { x: p[0], y: p[1] + 4, z: 0, rot: 0 }, lod: '200' } }, {})).id);
    if (b) ids.push((await O.commit({ op_type: 'GEOM_INSERT', parameters: { hash: b, placement: { x: p[0] + 3, y: p[1] + 4, z: 0, rot: 0 }, lod: '200' } }, {})).id);
    await O.scrubTo(O.length); return ids; }, C.withMesh, C.noMesh || null, probe);
  await t.foldSettled(m3, 60000);
  const v3a = await vertsOf(r3[0]), v3b = r3[1] != null ? await vertsOf(r3[1]) : 'n/a', nm = t.slog.slice(m3).filter(l => /^§INSERT-NO-MESH /.test(l)).pop() || null;
  console.log('§NB N3 old rows ' + JSON.stringify(r3) + ' verts ' + v3a + ' / ' + v3b + ' ' + nm);
  t.assert('N3 an old lod:\'200\' row folds with the real mesh (' + v3a + ' = ' + C.assetVerts + '); a no-mesh one draws nothing and is counted', v3a === C.assetVerts && (r3[1] == null || (v3b === null && !!nm)), JSON.stringify({ v3a, v3b, nm }));
  // N4
  const lodShown = await pg.evaluate(() => { const b = document.getElementById('b-lod'); return !!b && getComputedStyle(b).display !== 'none'; });
  t.assert('N4 no visible LOD 200 control', !lodShown, 'shown=' + lodShown);
}, { protocolTimeout: 300000, width: 1200, height: 850, dpr: 2 });   // W-E2E-INSERT's own viewport (its place click is proven there)
