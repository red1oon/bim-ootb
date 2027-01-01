// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-WALL-OPENING (prompts/SPEC_REVIT_LENS.md §10.3). Read the log after every run.
 * PROVES: modeller/wall_opening.js plan; modeller/wall_opening.js lineOf; modeller/wall_opening.js cut
 * ISSUE: the Opening button cut a fixed hole out of the middle of the wall; no size and no place could be given.
 * A wall is selected, the button pressed, the four boxes typed, Enter. The hole is measured on the wall's own mesh by rays across it (its two sides, its foot, its top) and read as the IfcOpeningElement of the exported file.
 * WALL_OPENING_BREAK=1 throws the typed place away (the boxes' proposal is cut). usage: [PART=drawn|opened] node modeller/tests/witness_wall_opening.js
 */
'use strict';
const { gap, hands } = require('./gap_rig');
gap('W-WALL-OPENING', async (t, row) => {
  const pg = t.pg, H = hands(t), part = p => !process.env.PART || process.env.PART === p;
  const cuts = async n => (await H.rows(n)).filter(r => r.op === 'GEOM_CUT'), stat = () => pg.evaluate(() => document.getElementById('stat').textContent);
  const press = async f => { await H.select(f); await t.clickSel('#b-cut'); return !!await H.until(() => pg.evaluate(() => { const b = document.getElementById('dim-open'); return !!b && b.style.display === 'flex'; }), 15000); };
  const fill = async v => { for (const k of ['w', 'h', 'at', 'sill']) await H.type('#dim-open [data-open="' + k + '"]', v[k]); if (process.env.WALL_OPENING_BREAK) await pg.evaluate(() => { const o = WallOpening.plan; if (!WallOpening._b) { WallOpening._b = 1; const B = BonsaiItemDrag.planInsertWithOpening; BonsaiItemDrag.planInsertWithOpening = c => B(Object.assign({}, c, { pick: [2, 0, 0] })); } }); await pg.keyboard.press('Enter'); await t.sleep(1500); };
  /** The hole met by rays: through the wall at s along it from `from` in the direction `u`, at height z. → [left, right, foot, top] of the open part around (s0, z0), to 2 mm. */
  const hole = (f, from, u, s0, z0, top) => pg.evaluate((f, from, u, s0, z0, top) => {
    const m = Bonsai.meshFor(f), n = [-u[1], u[0]], rc = new THREE.Raycaster(), mat = m.material; m.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.updateMatrixWorld(true);
    const open = (s, z) => { rc.set(new THREE.Vector3(from[0] + u[0] * s - n[0] * 3, from[1] + u[1] * s - n[1] * 3, z), new THREE.Vector3(n[0], n[1], 0)); rc.far = 6; return !rc.intersectObject(m, false).length; };
    const edge = (fn, a, d) => { if (!fn(a)) return null; let b = a; while (fn(b)) { a = b; b += d * 0.05; if (Math.abs(b - a) > 1 || Math.abs(b) > 40) return null; } for (let i = 0; i < 16; i++) { const c = (a + b) / 2; if (fn(c)) a = c; else b = c; } return (a + b) / 2; };   // out in steps to the first solid, then halved
    const r = [edge(s => open(s, z0), s0, -1), edge(s => open(s, z0), s0, 1), edge(z => open(s0, z), z0, -1), edge(z => open(s0, z), z0, 1)]; m.material = mat; return r; }, f, from, u, s0, z0, top);
  /** The openings of the exported file: the size of each box, world corners from its body and placement. */
  const inFile = async () => { const F = await H.read(await H.ifc()), out = []; for (const o of F.all('IFCOPENINGELEMENT')) { const it = F.line(F.line(F.line(o.Representation.value).Representations[0].value).Items[0].value); const P = it.SweptArea ? F.line(it.SweptArea.value) : null; out.push(P && P.XDim ? [P.XDim.value, P.YDim.value, it.Depth.value].sort((a, b) => a - b) : it.constructor.name); } return { boxes: out, voids: F.all('IFCRELVOIDSELEMENT').length }; };
  if (part('drawn')) {
    const ids = await pg.evaluate(async () => { await Bonsai.wallGeom(); const w = a => ({ op_type: 'GEOM_WALL', params: { axis: a, thickness: 0.2, height: 3, base: { z: 0 }, justify: 'centre' } }), c = Math.cos(Math.PI / 6) * 5, s = Math.sin(Math.PI / 6) * 5;
      const r = await Bonsai.oplog.commitGesture([w({ line: [[0, 0], [5, 0]] }), w({ line: [[0, 4], [c, 4 + s]] }), w({ line: [[8, 0], [8, 5]] }), w({ arc: { cx: 14, cy: 0, r: 4, a0: 0, a1: Math.PI / 2 } })]); return r.ids; });
    await H.until(() => pg.evaluate(L => L.every(f => !!Bonsai.meshFor(f)), ids)); await t.clickSel('#b-fit').catch(() => pg.evaluate(() => Bonsai.frameSelection())); await t.sleep(500);
    const n = await H.count(), V = { w: '1.1', h: '2.05', at: '0.6', sill: '0.15' }; if (!await press(ids[0])) return 'the boxes did not open';
    const prop = await pg.evaluate(() => [...document.querySelectorAll('#dim-open input')].map(i => i.value)); row('O1', 'pressed on a wall 5 m long and 3 m high: the boxes hold the middle, nothing is cut yet', [prop, (await H.count()) - n], [['2', '1.2', '1.5', '0.9'], 0]);
    await fill(V); const L = await cuts(n); row('O2', 'typed and Enter: one row on that wall', L.map(r => String(r.p.parent)), [String(ids[0])]);
    row('O3', 'the hole in the wall: 0.6 to 1.7 along it, 0.15 to 2.2 high', await hole(ids[0], [0, 0], [1, 0], 1.15, 1.2), [0.6, 1.7, 0.15, 2.2], 0.002);
    await H.undo(); row('O4', 'one Ctrl+Z closes it', [(await H.count()) - n, (await hole(ids[0], [0, 0], [1, 0], 1.15, 1.2))[0]], [0, null]);
    const bad = async (v, re) => { await press(ids[0]); const m = await H.count(); await fill(v); const s = await stat(), k = (await H.count()) - m; await pg.keyboard.press('Escape'); await t.sleep(200); return [k, re.test(s)]; };
    row('O5', 'too wide: refused with the wall\'s length', await bad({ w: '1', h: '1', at: '4.5', sill: '0' }, /It does not fit: the wall is 5\.00 m long, and 1\.00 m wide at 4\.50 m from its end reaches 5\.50 m\./), [0, true]);
    row('O6', 'too high: refused with the wall\'s height', await bad({ w: '1', h: '2.5', at: '1', sill: '0.8' }, /It does not fit: the wall is 3\.00 m high/), [0, true]);
    await press(ids[0]); await fill({ w: '1', h: '2', at: '1', sill: '0' }); row('O7', 'a passage from the foot', (await hole(ids[0], [0, 0], [1, 0], 1.5, 1)).filter((v, i) => i !== 2), [1, 2, 2], 0.002); const m7 = await H.count();
    row('O8', 'a second one over it: refused', await bad({ w: '1', h: '1', at: '1.5', sill: '1' }, /There is already an opening at that place/), [0, true]);
    await press(ids[0]); const m8 = await H.count(), free = await pg.evaluate(() => [...document.querySelectorAll('#dim-open input')].map(i => +i.value)); await pg.keyboard.press('Enter'); await t.sleep(900);
    row('O8b', 'pressed on a wall whose middle is taken: a free place is offered, and Enter alone cuts it', [free[2] >= 2 || free[2] + free[0] <= 1, (await H.count()) - m8], [true, 1]); await H.undo();
    await pg.evaluate(() => { const I = Bonsai.itemdrag, f = I._insCtx; window.__ctxReads = 0; I._insCtx = function () { window.__ctxReads++; return f.apply(this, arguments); }; }); await press(ids[0]); const r0 = await pg.evaluate(() => window.__ctxReads); await H.type('#dim-open [data-open="w"]', '1.35'); await H.type('#dim-open [data-open="h"]', '1.15'); const r1 = await pg.evaluate(() => window.__ctxReads); await pg.keyboard.press('Escape'); await t.sleep(200);
    row('O14', 'eight keys typed: the log and the shapes are not read again', [r0 > 0, r1 - r0], [true, 0]);
    const u = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]; await press(ids[1]); await fill(V); row('O9', 'the same in a wall at 30 degrees', await hole(ids[1], [0, 4], u, 1.15, 1.2), [0.6, 1.7, 0.15, 2.2], 0.002);
    await press(ids[2]); await fill(V); row('O10', 'and in one along y, from its lower end', await hole(ids[2], [8, 0], [0, 1], 1.15, 1.2), [0.6, 1.7, 0.15, 2.2], 0.002);
    await press(ids[3]); await fill({ w: '1', h: '2', at: '2', sill: '0.5' }); const c = (await cuts(m7)).pop(); // the curved wall: seen from the centre of the arc, where its middle stands
    const mid = c && String(c.p.parent) === String(ids[3]) ? await pg.evaluate(v => { const x = (v.c1[0] + v.c2[0]) / 2 - 14, y = (v.c1[1] + v.c2[1]) / 2; return [Math.atan2(y, x), Math.abs(v.c2[0] - v.c1[0]), v.c1[2], v.c2[2]]; }, c.p.void) : null;
    // its zero is the end with the lower x: the top of the quarter circle; 2 m along the middle line, then half the opening's own chord
    row('O11', 'and in a curved wall, 2 m along it', mid, [Math.PI / 2 - 2 / 4 - Math.asin(0.5 / 4), 1, 0.5, 2.5], 0.002);
    const F = await inFile(); row('O12', 'the exported IFC: four openings, each voiding its wall', [F.boxes.length, F.voids], [4, 4]);
  }
  if (part('opened')) {
    await pg.evaluate(() => { Bonsai.oplog.clear(); }); await t.open('Duplex');
    // a wall of the building along x or y, long and high enough, that nothing stands in
    const W = await pg.evaluate(() => { const C = Bonsai.itemdrag._insCtx({}), out = []; for (const f of Object.keys(C.boxByFid)) { const b = C.boxByFid[f]; if (!/^IfcWall/.test(C.classByFid[f] || '') || !C.canCut(f)) continue; const L = Math.max(b[1] - b[0], b[3] - b[2]), T = Math.min(b[1] - b[0], b[3] - b[2]); if (L < 2.5 || b[5] - b[4] < 2.3 || T > .6) continue; if (Bonsai.relations.rideClosure(+f).length) continue; out.push([+f, b]); } return out[0] || null; });
    if (!W) return 'the opened building has no free wall that can be cut'; const f = W[0], b = W[1], k = b[1] - b[0] > b[3] - b[2] ? 0 : 1, from = k ? [(b[0] + b[1]) / 2, b[2]] : [b[0], (b[2] + b[3]) / 2]; await pg.evaluate(() => { document.activeElement.blur(); }); const n = await H.count();
    if (!await press(f)) return 'the boxes did not open on the building\'s wall'; await fill({ w: '0.9', h: '1.4', at: '0.7', sill: '0.5' }); const L = await cuts(n); await t.sleep(4000); console.log('  ' + t.slog.filter(l => /OPENING|GEOM_CUT|cut|CUT/.test(l)).slice(-8).join('\n  ').slice(0, 1500)); console.log('  the wall #' + f + ' ' + (await stat()));
    row('O13', 'a wall of the opened building: one row, the hole where it was typed', [L.length, ...(await hole(f, from, k ? [0, 1] : [1, 0], 1.15, b[4] + 1.2))], [1, 0.7, 1.6, b[4] + 0.5, b[4] + 1.9], 0.003);
  }
});
