// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-STRUCTURAL-MARK (prompts/SPEC_REVIT_LENS.md §10.2). Read the log after every run.
 * PROVES: modeller/structural_mark.js set; modeller/structural_mark.js writer; modeller/structural_mark.js marks; modeller/structural_mark.js reader; modeller/modeller.html commitSplit; modeller/open_building_db.js statedOf; modeller/designer_wall.js _marked
 * ISSUE: the ribbon's structural wall and floor drew an unmarked wall and floor; nothing in the model or in the exported IFC said what carries load, and an opened file's own word on it was dropped.
 * Real clicks and ticks; the values are read from the log, the Properties panel and the exported IFC (web-ifc in Node, and our own extractor in the page). Two runs: an empty page, then the opened Duplex .ifc, whose elements state it.
 * STRUCTURAL_MARK_BREAK=1: the export's writer writes nothing and the tick is not kept. usage: [PART=drawn|opened] node modeller/tests/witness_structural_mark.js
 */
'use strict';
const { gap, hands } = require('./gap_rig');
/** What the file says: product class → list of [Pset, LoadBearing, GlobalId]. */
async function bearing(H, bytes) {
  const F = await H.read(bytes), out = {}; for (const r of F.all('IFCRELDEFINESBYPROPERTIES')) { const s = F.line(r.RelatingPropertyDefinition.value); if (!s.HasProperties) continue;
    for (const h of s.HasProperties) { const p = F.line(h.value); if (F.val(p.Name) !== 'LoadBearing') continue; const v = p.NominalValue.value; for (const o of r.RelatedObjects) { const e = F.line(o.value), c = e.constructor.name; (out[c] = out[c] || []).push([F.val(s.Name), v === true || v === 'T' || v === 1, F.val(e.GlobalId)]); } } }
  return out;
}
gap('W-STRUCTURAL-MARK', async (t, row) => {
  const pg = t.pg, H = hands(t), part = p => !process.env.PART || process.env.PART === p, brk = async () => process.env.STRUCTURAL_MARK_BREAK && pg.evaluate(async () => { const M = await Bonsai.markLib(); M.writer = async () => ({ add() {}, write() {} }); if (window.DesignerWall) Object.defineProperty(DesignerWall, 'bearing', { get: () => false, set() {} }); });
  const props = () => pg.evaluate(() => { const e = document.querySelector('#pp-panel [data-pp-key="Load-bearing"] b'); return e ? e.textContent : null; });
  const tick = () => pg.evaluate(() => { const b = document.getElementById('dim-bearing'); if (!b || b.style.display === 'none') return null; const i = b.querySelector('input'); return i.indeterminate ? 'open' : i.checked; });
  if (part('drawn')) {
    await H.ribbon(); await H.plan(3, 2, 14); const n0 = await H.count();
    const wall = async (id, y) => { await H.command(id); if (id.endsWith('structural')) await brk(); await H.type('#dim-wall-t', '0.2'); await H.type('#dim-wall-h', '3'); await H.blur(); const on = await tick(); await H.click([0, y, 0]); await H.click([4, y, 0]); await t.sleep(700); return on; };
    const a = await wall('architecture/build/wall/wall-structural', 0), b = await wall('architecture/build/wall/wall-architectural', 3); await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await t.sleep(300);
    const W = (await H.rows(n0)).filter(r => r.op === 'GEOM_WALL'); if (W.length !== 2) return 'the two walls were not drawn (' + W.length + ')';
    row('S1', 'the structural command starts with the tick on, the architectural one with it off', [a, b], [true, false]);
    row('S2', 'the first wall says so in its row, the second says nothing', [W[0].p.loadBearing, 'loadBearing' in W[1].p], [true, false]);
    await H.command('architecture/build/floor/floor-structural'); await brk(); await H.type('#dim-slab-t', '0.2'); await H.blur(); await H.click([5, 0, 0]); await H.click([7, 3, 0]); await t.sleep(700); await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape');
    await H.command('architecture/build/column/structural-column'); await brk(); await H.type('#dim-col-sec', '0.3x0.3'); await H.type('#dim-wall-h', '3'); await H.blur(); await H.click([2, 5, 0]); await t.sleep(700); await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await t.sleep(300);
    const D = (await H.rows(n0)).filter(r => r.op === 'GEOM_SLAB' || r.op === 'GEOM_COLUMN'); row('S3', 'the structural floor and column say so too', D.map(r => [r.op, r.p.loadBearing === true]).sort(), [['GEOM_COLUMN', true], ['GEOM_SLAB', true]]);
    await H.select(W[0].id); row('S4', 'selected, the marked wall shows it: the tick, the properties', [await tick(), await props()], [true, 'Yes, marked here']);
    await H.select(W[1].id); row('S5', 'and the other one: not stated, never a no', [await tick(), await props()], ['open', 'not stated']);
    const f1 = await bearing(H, await H.ifc()); row('S6', 'the IFC: the standard sets, only on the marked ones', Object.keys(f1).sort().map(c => [c, f1[c].map(v => v.slice(0, 2))]), [['IfcColumn', [['Pset_ColumnCommon', true]]], ['IfcSlab', [['Pset_SlabCommon', true]]], ['IfcWall', [['Pset_WallCommon', true]]]]);
    const n1 = await H.count(), box = await H.box(W[1].id); await pg.click('#dim-bearing input'); await t.sleep(900); const r1 = (await H.rows(n1)); row('S7', 'ticked on the second wall: one row, the wall itself unmoved', [r1.map(r => [r.op, r.p.path, r.p.value]), await props(), await H.box(W[1].id)], [[['GEOM_PARAM', 'loadBearing', true]], 'Yes, marked here', box], 1e-6);
    await H.undo(); row('S8', 'one Ctrl+Z takes it back, on the screen too', [await H.count(), await tick(), await props()], [n1, 'open', 'not stated']);
    await H.select(W[0].id); await pg.click('#dim-bearing input'); await t.sleep(900); const f2 = await bearing(H, await H.ifc()); row('S9', 'unticked, the first wall is written as a no', f2.IfcWall && f2.IfcWall.map(v => v.slice(0, 2)), [['Pset_WallCommon', false]]);
    await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }); await H.until(async () => (await H.count()) >= n1, 20000); await t.sleep(1500);
    await H.select(D[0].id); const k = await props(); await H.select(W[0].id); row('S10', 'kept over a reload', [k, await props()], ['Yes, marked here', 'No, marked here']);
    // §10.7: the wall drawn with the tick and unticked is split by its keys; then one piece is ticked
    await H.plan(2, 0, 14); await H.select(W[0].id); await H.plan(2, 0, 14); const n3 = await H.count(), two = async () => { const F = await bearing(H, await H.ifc()), o = []; for (const f of [W[0].id, P2]) { await H.select(f); o.push(await props()); } return [o, (F.IfcWall || []).map(v => v[1]).sort()]; };
    await H.blur(); await pg.keyboard.down('Shift'); await pg.keyboard.press('S'); await pg.keyboard.up('Shift'); await t.sleep(300); await H.click([2, 0, 0]); await H.until(async () => (await H.count()) > n3, 8000); await t.sleep(900); const P2 = ((await H.rows(n3)).find(r => r.op === 'GEOM_WALL') || {}).id;
    row('S16', 'split: both pieces say what the wall said then, in the IFC too', P2 && await two(), [['No, marked here', 'No, marked here'], [false, false]]);
    await H.select(W[0].id); await pg.click('#dim-bearing input'); await t.sleep(900); row('S17', 'one piece ticked: the other keeps its own', P2 && await two(), [['Yes, marked here', 'No, marked here'], [false, true]]);
    const look = await pg.evaluate(async () => { const r = await Bonsai.oplog.commitGesture(Array.from({ length: 40 }, (_, i) => ({ op_type: 'GEOM_WALL', params: { axis: { line: [[20, i], [22, i]] }, thickness: 0.2, height: 3, base: { z: 0 }, justify: 'centre' } }))); Bonsai.selectMany(r.ids); await new Promise(f => setTimeout(f, 1500));
      const O = Bonsai.oplog, real = O._geomOps; let reads = 0, n = 0; O._geomOps = function () { const L = real.apply(this, arguments); n = L.length; return L.map(o => { const p = o.parameters; return Object.defineProperty(Object.assign({}, o), 'parameters', { get() { reads++; return p; } }); }); }; try { StructuralMark.paint(); } finally { O._geomOps = real; } return { reads, n, sel: Bonsai._selSet.size }; });
    console.log('  one look at ' + look.sel + ' selected walls: ' + look.reads + ' rows read of a log of ' + look.n); row('S18', 'forty walls selected: one look reads the log three times over at most', [look.sel, look.reads > 0 && look.reads <= 3 * look.n], [40, true]);
    await pg.evaluate(() => { Bonsai.oplog.clear(); localStorage.setItem('dagevu_modeller_ribbon', '0'); }); await t.sleep(300); await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 });
  }
  if (part('opened')) {
    await t.open(null, { rowText: 'Duplex · ARC' }); await H.until(() => pg.evaluate(() => !!window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 50), 120000); await t.sleep(2500);
    // what the file states, asked of its own database here, beside the module under test
    const S = await pg.evaluate(async () => { const db = await OpenBuildingDb.get(), q = s => { const r = db.exec(s); return r.length ? r[0].values : []; }; return q("SELECT p.guid, m.ifc_class, p.pset, p.value FROM element_pset_common p JOIN elements_meta m ON m.guid = p.guid WHERE p.name = 'LoadBearing' AND m.ifc_class IN ('IfcWall','IfcWallStandardCase','IfcSlab','IfcColumn')").filter(r => __arcFidByGuid[r[0]] != null); }).catch(() => []);
    const isYes = v => /^(true|\.t\.|t|1)$/i.test(v), Y = S.filter(r => isYes(r[3])), N = S.filter(r => !isYes(r[3])); console.log('  the file states it for ' + S.length + ' walls, floors and columns: yes ' + Y.length + ', no ' + N.length); if (!N.length) return 'the opened file says no for none of its walls, floors and columns';
    await brk(); const fid = g => pg.evaluate(g => __arcFidByGuid[g], g), f = await fid(N[0][0]), n = await H.count(); await H.select(f); row('S11', 'an opened element shows what its file says, and nothing is written for it', [await tick(), await props(), await H.count() - n], [false, 'No, as its file says', 0]);
    const all = B => Object.values(B).flat().map(v => v[2] + ' ' + v[0] + ' ' + v[1]).sort(), want = S.map(r => r[0] + ' ' + r[2] + ' ' + isYes(r[3])).sort(), e1 = all(await bearing(H, await H.ifc())); row('S12', 'the export says the same of every one of them', e1, want);
    await H.select(f); await pg.click('#dim-bearing input'); await t.sleep(900); row('S13', 'a person\'s tick stands beside the file\'s word', [await props(), await H.count() - n], ['Yes, marked here (its file says no)', 1]);
    const e2 = all(await bearing(H, await H.ifc())); row('S14', 'and is the one exported, for that element only', e2, want.map(w => w.startsWith(N[0][0]) ? N[0][0] + ' ' + N[0][2] + ' true' : w).sort());
    await H.undo(); await H.select(f); row('S15', 'undone, the file\'s word is back', [await props(), await H.count() - n], ['No, as its file says', 0]);
  }
});
