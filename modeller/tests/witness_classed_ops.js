#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-CLASSED-OPS (prompts/SPEC_DESIGNER_PARITY.md §2 GEOM_SLAB / GEOM_ROOF). Read the log after every run; an exit code is not evidence.
 * ISSUE: "every drawn solid leaves the file as IfcWall" — there is no floor, ceiling or roof a user can draw, so the film cannot say
 * "floors, ceilings and roofs leave the file as what they are" (F3) or "a pitched roof from its outline and one pitch" (F4).
 * The Slab and Roof tools (designer_wall.js, loaded on the first click) are driven through the real toolbar with real mouse clicks; every claim is
 * a number read off app state (op rows, B-rep volumes from the worker's own fold, mesh AABBs / vertices, the exported file re-read in a FRESH
 * page through the real Open ▸ local file), never pixels. A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   C1  draw one floor, one ceiling, one flat roof, one hip roof, one gable roof (1 row each, one gesture gid each); export; re-open fresh:
 *       IfcSlab FLOOR 1, IfcCovering CEILING 1, IfcSlab ROOF 1, IfcRoof HIP_ROOF 1 + GABLE_ROOF 1; slab / covering bodies SweptSolid, roofs
 *       their own Body; re-extracted volumes = the B-rep volumes (≤1e-4 rel, the extractor's mesh). RED (main): the same five outlines drawn with
 *       the sketch export as 5 × IfcWall.
 *   C2  levels: floor top z = level z (0); ceiling underside = level + offset; flat roof underside = level + offset (mesh AABB ≤1e-6 m);
 *       B-rep volume = area · t (≤1e-6 rel)
 *   C3  hip maths on a × b at pitch θ (computed HERE from a, b, θ, t): ridge length = a − b, ridge z = base + tan θ · b/2, volume = a·b·t/cos θ
 *       (≤1e-6 rel, B-rep); gable (two opposite edges gable, overhang o): ridge = a + 2o, ridge z = base + tan θ · b/2, volume = (a+2o)(b+2o)·t/cos θ.
 *       Ridge numbers off the drawn mesh (Float32 → ≤1e-5 m)
 *   C4  refusals from real gestures, 0 rows each: roof-corner-on-line (an L outline is a roof since §2c: W-ROOF-SKELETON), zero-area, boundary-self-intersecting,
 *       boundary-open, no-thickness, no-offset, roof-pitch-out-of-range, roof-all-gable, pick-walls-not-closed
 *   C5  one gesture = one undo: Ctrl+Z removes the last roof (1 row, mesh gone), Ctrl+Y restores it per-fid identical.
 *       (Fold parity for draw slab / roof / undo / redo / delete is in witness_fold_incr_parity.js, kind 'slab'.)
 *   C6  pick walls (spec §2, §6 chain step 4): a floor by picking a closed drawn wall chain = its inner face line ((a−t)(b−t)); a hip roof on the
 *       same chain = its outer face line ((a+t)(b+t)); the walls' rows and meshes unchanged
 *   C7  pick walls on TYPED walls (spec §2/§4 SEAM): a layered type (t 0.25) + an Edit type layer1=0.15 → the face lines follow the effective
 *       t 0.30. RED (main 16a8e20e): both refused, zero-area NaN.
 *   C8  (§2c) an L outline drawn by clicks is one roof; o=0.5 typed on it moves its outline (the maths: W-ROOF-SKELETON)
 *   cost: one §SLAB / §ROOF commit rows= ms= line per gesture (§CO-COST).
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_classed_ops.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const NM = path.join(os.homedir(), 'bim-compiler', 'node_modules');
const initSqlJs = require(path.join(NM, 'sql.js'));
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'slab');
const T6 = 1e-6, VREL = 1e-6, RIDGE_TOL = 1e-5;
const inc = (t, name, why) => { console.log('§CO INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-12);

runE2E('W-CLASSED-OPS', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  await pg.evaluate(() => {
    window.__wd = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return true; },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return p.count + ':' + h; },
      ridge(f) {   // the top of a roof mesh: zmax and the plan extent of the vertices at it
        const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position; let zm = -Infinity; for (let i = 0; i < p.count; i++) zm = Math.max(zm, p.getZ(i));
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < p.count; i++) if (p.getZ(i) >= zm - 1e-5) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
        return { z: zm, len: Math.max(x1 - x0, y1 - y0), x0, x1, y0, y1 }; },
      async vols(fids) { const q = await window.Bonsai.queryFeatures(fids, { volume: true }); return q.volumes; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), p: o.parameters })); },
      len() { return window.Bonsai.oplog.length; },
    };
  });
  const click = async (x, y, z) => {
    const p = await pg.evaluate((a, b, c) => window.__wd.px(a, b, c), x, y, z || 0);
    let el = null; for (let i = 0; i < 40; i++) { el = await pg.evaluate((a, b) => { const e = document.elementFromPoint(a, b); return e === window.A.renderer.domElement ? null : (e ? e.tagName + '#' + e.id + '.' + e.className : 'none'); }, p[0], p[1]); if (!el) break; await sleep(250); }
    if (el) console.log('§CO click (' + x + ',' + y + ') blocked by ' + el);
    await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(220);
  };
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const settle = async (mark) => t.foldSettled(mark, 60000);
  const costs = [];
  const has = await pg.evaluate(() => ({ slab: !!document.getElementById('b-slab'), roof: !!document.getElementById('b-roof'), wall: !!document.getElementById('b-wall') }));
  console.log('§CO page ' + JSON.stringify(has));
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode, kind: window.DesignerWall.kind } : null);
  const toolOn = async (tool) => { const s = await DW(); if (!(s && s.active && s.tool === tool)) { const m = t.slog.length; await t.clickSel('#b-' + tool); await waitLine(/§(WALL|SLAB|ROOF) tool on/, m, 30000); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await t.clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } return (await DW()).mode; };
  const setKind = async (k) => { for (let i = 0; i < 4 && (await DW()).kind !== k; i++) { await t.clickSel('#b-slabkind'); await sleep(120); } return (await DW()).kind; };
  // one gesture: clicks (+ an end key) → the commit or refusal line, and the rows written
  const gesture = async (pts, endKey, re) => {
    const n0 = await pg.evaluate(() => window.__wd.len()), mark = t.slog.length;
    for (const p of pts) await click(p[0], p[1], p[2]);
    if (endKey) await pg.keyboard.press(endKey);
    const l = await waitLine(re || /^§(SLAB|ROOF|WALL) commit |^§(SLAB|ROOF|WALL)-REFUSE /, mark, 30000);
    if (l && / commit /.test(l)) { await settle(mark); costs.push(l); }
    const rows = await pg.evaluate(n => window.__wd.rows(n), n0);
    return { line: l, rows, n0 };
  };
  let RG = null; try { RG = require(path.join(ROOT, 'modeller', 'roof_geom.js')); } catch (e) { RG = null; }   // absent on main (before §2)
  const D = {};   // the drawn rows: fid, row, expected volume

  if (!has.slab || !has.roof) {
    ['C2', 'C3', 'C4', 'C5', 'C6', 'C7'].forEach(k => inc(t, k, 'no #b-slab / #b-roof on this page (main before §2)'));
    // C1 RED: the same five outlines with the shipped sketch (rectangle + extrude) — what a user can make today
    const outlines = [[[0, 0], [6, 4], 0.2], [[0, 0], [6, 4], 0.05], [[8, 0], [12, 3], 0.25], [[0, 6], [8, 10], 0.2], [[10, 6], [16, 10], 0.2]];
    await pg.evaluate(() => window.__wd.plan(8, 5, 30));
    for (const [a, b, d] of outlines) {
      await t.clickSel('#b-sketch'); await sleep(300);
      for (let i = 0; i < 6 && await pg.evaluate(() => window.Bonsai.sketch.mode) !== 'axis'; i++) { await t.clickSel('#b-constrain'); await sleep(120); }
      await pg.evaluate(() => window.__wd.plan(8, 5, 30));   // the sketch sets its own camera on entry
      for (const p of [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]]) await click(p[0], p[1]);
      await typeIn('#dim-depth', String(d));
      const mk = t.slog.length; await t.clickSel('#b-extrude'); await waitLine(/§OPLOG commit rowId=/, mk, 30000); await settle(mk);
    }
    const nSk = await pg.evaluate(() => window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_EXTRUDE_POLY').length);
    console.log('§CO C1-RED sketched solids=' + nSk + ' (want 5)');
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.build(), api = await window.Bonsai.ifc._init(), T = window.WebIFC, id = api.OpenModel(r.bytes);
      const n = ty => { try { return api.GetLineIDsWithType(id, T[ty]).size(); } catch (e) { return -1; } }; const o = { IfcWall: n('IFCWALL'), IfcSlab: n('IFCSLAB'), IfcCovering: n('IFCCOVERING'), IfcRoof: n('IFCROOF') }; api.CloseModel(id); return o; });
    console.log('§CO C1-RED the five outlines drawn with the sketch export as ' + JSON.stringify(ex));
    t.assert('C1 CLASSES IfcSlab FLOOR 1, IfcCovering CEILING 1, IfcSlab ROOF 1, IfcRoof HIP_ROOF 1 + GABLE_ROOF 1', false, 'main: the sketch is the only way to draw them → ' + JSON.stringify(ex));
  } else {
    // ═════ C1 / C2 / C3: the five classed elements, real toolbar + clicks ═════
    await toolOn('slab');
    // floor: rectangle, t 0.2, top at the level
    await setKind('floor'); await setMode('rect'); await typeIn('#dim-slab-t', '0.2');
    await pg.evaluate(() => window.__wd.plan(6, 2, 22));
    const gF = await gesture([[0, 0], [6, 4]]);
    // ceiling: outline (4 corners + a click on the first), t 0.05, underside 2.7 above the level
    await setKind('ceiling'); await setMode('polygon'); await typeIn('#dim-slab-t', '0.05'); await typeIn('#dim-slab-off', '2.7');
    const gC = await gesture([[0, 0], [6, 0], [6, 4], [0, 4], [0, 0]]);
    // flat roof: rectangle, t 0.25, underside 3.0
    await setKind('flatroof'); await setMode('rect'); await typeIn('#dim-slab-t', '0.25'); await typeIn('#dim-slab-off', '3');
    const gR = await gesture([[8, 0], [12, 3]]);
    // hip roof: Roof tool, rectangle 8 × 4, pitch 30, t 0.2, eaves 3, no overhang, Enter (all edges slope)
    await toolOn('roof'); await setMode('rect');
    await typeIn('#dim-roof-t', '0.2'); await typeIn('#dim-roof-pitch', '30'); await typeIn('#dim-roof-oh', ''); await typeIn('#dim-roof-z', '3');
    await pg.evaluate(() => window.__wd.plan(8, 8, 26));
    const gH = await gesture([[0, 6], [8, 10]], 'Enter');
    // gable roof: rectangle 6 × 4, pitch 35, overhang 0.3; click the two short edges (gable), Enter
    await typeIn('#dim-roof-pitch', '35'); await typeIn('#dim-roof-oh', '0.3');
    const gG = await gesture([[10, 6], [16, 10], [10, 8], [16, 8]], 'Enter');
    const one = (g, opType, name) => { const r = g.rows.filter(x => x.op_type === opType); const ok = g.rows.length === 1 && r.length === 1 && /^gesture-grp-/.test(r[0].gid || '');
      console.log('§CO ' + name + ' line=' + (g.line || '(none)').slice(0, 220) + ' rows=' + JSON.stringify(g.rows.map(x => [x.id, x.op_type, x.gid])));
      return ok ? r[0] : null; };
    D.floor = one(gF, 'GEOM_SLAB', 'floor'); D.ceiling = one(gC, 'GEOM_SLAB', 'ceiling'); D.flat = one(gR, 'GEOM_SLAB', 'flatroof'); D.hip = one(gH, 'GEOM_ROOF', 'hip'); D.gable = one(gG, 'GEOM_ROOF', 'gable');
    t.assert('C1 ROWS each of the 5 gestures wrote exactly 1 row (GEOM_SLAB × 3, GEOM_ROOF × 2) in its own gesture gid',
      !!(D.floor && D.ceiling && D.flat && D.hip && D.gable) && D.floor.p.kind === 'floor' && D.ceiling.p.kind === 'ceiling' && D.flat.p.kind === 'flatroof' && D.hip.p.predefined_type === 'HIP_ROOF' && D.gable.p.predefined_type === 'GABLE_ROOF',
      JSON.stringify(['floor', 'ceiling', 'flat', 'hip', 'gable'].map(k => D[k] ? [D[k].id, D[k].p.kind || D[k].p.predefined_type] : null)));
    if (D.floor && D.ceiling && D.flat && D.hip && D.gable) {
      const ids = ['floor', 'ceiling', 'flat', 'hip', 'gable'].map(k => D[k].id);
      const vols = await pg.evaluate(f => window.__wd.vols(f), ids), box = await pg.evaluate(f => f.map(x => window.__wd.box(x)), ids);
      // ── C2 levels + slab volumes (area · t) ──
      const sl = [['floor', D.floor, 0.2, [-0.2, 0]], ['ceiling', D.ceiling, 0.05, [2.7, 2.75]], ['flat', D.flat, 0.25, [3.0, 3.25]]].map(([k, r, tt, zz], i) => {
        const pts = r.p.boundary.points, A = Math.abs(RG.area(pts)), want = A * tt, b = box[i];
        return { k, id: r.id, A, vol: vols[r.id], want, rel: rel(vols[r.id], want), z: b ? [b[2], b[5]] : null, dz: b ? Math.max(Math.abs(b[2] - zz[0]), Math.abs(b[5] - zz[1])) : Infinity };
      });
      console.log('§CO C2 ' + JSON.stringify(sl));
      t.assert('C2 LEVELS floor top = level 0 (z ∈ [−0.2, 0]); ceiling underside = 0 + 2.7; flat-roof underside = 0 + 3.0 (mesh AABB ≤1e-6 m)', sl.every(s => s.dz <= T6), JSON.stringify(sl.map(s => [s.k, s.z, s.dz.toExponential(2)])));
      t.assert('C2 VOLUME each slab\'s B-rep volume = its area · t (≤1e-6 rel)', sl.every(s => s.rel <= VREL), JSON.stringify(sl.map(s => [s.k, s.vol, s.want, s.rel.toExponential(2)])));
      sl.forEach(s => { D[s.k].vol = s.vol; });
      // ── C3 hip and gable maths, computed here from a, b, θ, t, o ──
      const th30 = 30 * Math.PI / 180, th35 = 35 * Math.PI / 180;
      // a, b = the drawn outline's own sides (its row; the clicks land within ~1e-7 m of 8 × 4 / 6 × 4); θ, t, o, base = the typed values, asserted equal to the row's
      const ab = (r) => { const p = r.p.footprint.points, xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
      const [ha, hb] = ab(D.hip), [ga, gb] = ab(D.gable);
      const typedOk = D.hip.p.pitchDeg === 30 && D.hip.p.thickness === 0.2 && D.hip.p.base.z === 3 && D.hip.p.overhang === 0 && D.gable.p.pitchDeg === 35 && D.gable.p.overhang === 0.3 && D.gable.p.thickness === 0.2 && D.gable.p.base.z === 3;
      console.log('§CO C3 drawn hip ' + ha + ' × ' + hb + ', gable ' + ga + ' × ' + gb + ' (typed 8 × 4, 6 × 4) typed values on the rows=' + typedOk);
      const hipW = { a: ha, b: hb, len: ha - hb, z: 3 + Math.tan(th30) * hb / 2, vol: ha * hb * 0.2 / Math.cos(th30) };
      const gabW = { a: ga, b: gb, o: 0.3, len: ga + 2 * 0.3, z: 3 + Math.tan(th35) * gb / 2, vol: (ga + 0.6) * (gb + 0.6) * 0.2 / Math.cos(th35) };
      const rh = await pg.evaluate(f => window.__wd.ridge(f), D.hip.id), rg = await pg.evaluate(f => window.__wd.ridge(f), D.gable.id);
      const vh = vols[D.hip.id], vg = vols[D.gable.id];
      console.log('§CO C3 hip a=8 b=4 θ=30° t=0.2: ridge len=' + (rh && rh.len) + ' want ' + hipW.len + ' z=' + (rh && rh.z) + ' want ' + hipW.z + ' vol=' + vh + ' want a·b·t/cosθ=' + hipW.vol + ' rel=' + rel(vh, hipW.vol).toExponential(2));
      console.log('§CO C3 gable a=6 b=4 θ=35° t=0.2 o=0.3 gable=' + JSON.stringify(D.gable.p.gable) + ': ridge len=' + (rg && rg.len) + ' want a+2o=' + gabW.len + ' z=' + (rg && rg.z) + ' want ' + gabW.z + ' vol=' + vg + ' want (a+2o)(b+2o)t/cosθ=' + gabW.vol + ' rel=' + rel(vg, gabW.vol).toExponential(2));
      t.assert('C3 HIP ridge = a − b, ridge z = base + tanθ·b/2 (mesh ≤1e-5 m); volume = a·b·t/cosθ (B-rep ≤1e-6 rel)', typedOk && !!rh && Math.abs(rh.len - hipW.len) <= RIDGE_TOL && Math.abs(rh.z - hipW.z) <= RIDGE_TOL && rel(vh, hipW.vol) <= VREL,
        'len=' + (rh && rh.len) + ' z=' + (rh && rh.z) + ' vol rel=' + rel(vh, hipW.vol).toExponential(2));
      t.assert('C3 GABLE ridge = a + 2o, ridge z = base + tanθ·b/2 (mesh ≤1e-5 m); volume = (a+2o)(b+2o)·t/cosθ (B-rep ≤1e-6 rel)', !!rg && Math.abs(rg.len - gabW.len) <= RIDGE_TOL && Math.abs(rg.z - gabW.z) <= RIDGE_TOL && rel(vg, gabW.vol) <= VREL,
        'len=' + (rg && rg.len) + ' z=' + (rg && rg.z) + ' vol rel=' + rel(vg, gabW.vol).toExponential(2));
      D.hip.vol = vh; D.gable.vol = vg;
      // ── C5 one gesture = one undo (the gable roof) ──
      await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
      const h0 = await pg.evaluate(f => window.__wd.hash(f), D.gable.id), n1 = await pg.evaluate(() => window.__wd.len());
      let m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');
      { const t0 = Date.now(); while (Date.now() - t0 < 20000 && await pg.evaluate(() => window.__wd.len()) !== n1 - 1) await sleep(200); } await settle(m);
      const u = await pg.evaluate(f => ({ len: window.__wd.len(), gone: !window.__wd.mesh(f) }), D.gable.id);
      m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyY'); await pg.keyboard.up('Control');
      { const t0 = Date.now(); while (Date.now() - t0 < 20000 && await pg.evaluate(() => window.__wd.len()) !== n1) await sleep(200); } await settle(m);
      const h1 = await pg.evaluate(f => window.__wd.hash(f), D.gable.id);
      console.log('§CO C5 undo len ' + n1 + '→' + u.len + ' meshGone=' + u.gone + ' redo hash ' + h0 + ' -> ' + h1);
      t.assert('C5 UNDO one Ctrl+Z removes the roof (1 row, its mesh gone); Ctrl+Y restores it, per-fid hash identical', u.len === n1 - 1 && u.gone && !!h0 && h0 === h1, 'len=' + u.len + ' gone=' + u.gone + ' same=' + (h0 === h1));
      // ── C1 export → file text → a FRESH page, real Open ▸ local file ──
      const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return { b64: btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')), slabs: r.slabs }; });
      const bytes = Buffer.from(ex.b64, 'base64'), f = path.join(OUT, 'C1_classed.ifc'); fs.writeFileSync(f, bytes);
      const txt = bytes.toString('latin1'), lines = new Map(); txt.split(/;\s*\n/).forEach(s => { const mm = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*\((.*)\)\s*$/s.exec(s); if (mm) lines.set(+mm[1], { t: mm[2], a: mm[3] }); });
      const refs = s => (s.match(/#\d+/g) || []).map(x => +x.slice(1));
      const prods = [...lines].filter(([, l]) => /^IFC(SLAB|COVERING|ROOF|WALL)$/.test(l.t)).map(([id, l]) => {
        const pdt = (l.a.match(/\.([A-Z_]+)\.\s*$/) || [])[1] || null, name = (l.a.match(/'([^']*)'/g) || []).map(x => x.replace(/'/g, '')).find(x => / \d+$/.test(x)) || null;
        const pds = lines.get(refs(l.a).find(r => (lines.get(r) || {}).t === 'IFCPRODUCTDEFINITIONSHAPE'));
        const reps = pds ? refs(pds.a).map(r => lines.get(r)).filter(x => x && x.t === 'IFCSHAPEREPRESENTATION').map(r => (r.a.match(/'([^']*)'/g) || []).slice(0, 2).join('/')) : [];
        return { id, cls: l.t, pdt, name, reps };
      });
      const cnt = {}; prods.forEach(p => { const k = p.cls + ' ' + p.pdt; cnt[k] = (cnt[k] || 0) + 1; });
      const want = { 'IFCSLAB FLOOR': 1, 'IFCCOVERING CEILING': 1, 'IFCSLAB ROOF': 1, 'IFCROOF HIP_ROOF': 1, 'IFCROOF GABLE_ROOF': 1 };
      const sweptOk = prods.filter(p => p.cls !== 'IFCROOF').every(p => p.reps.includes("'Body'/'SweptSolid'")), roofBody = prods.filter(p => p.cls === 'IFCROOF').every(p => p.reps.includes("'Body'/'Tessellation'"));
      console.log('§CO C1 file=' + f + ' bytes=' + bytes.length + ' products=' + JSON.stringify(prods) + ' byClass=' + JSON.stringify(cnt) + ' exportStat=' + JSON.stringify(ex.slabs));
      t.assert('C1 EXPORT the file holds IfcSlab FLOOR 1, IfcCovering CEILING 1, IfcSlab ROOF 1, IfcRoof HIP_ROOF 1 + GABLE_ROOF 1 and no IfcWall; slabs Body SweptSolid, roofs their own Body',
        JSON.stringify(cnt, Object.keys(cnt).sort()) === JSON.stringify(want, Object.keys(want).sort()) && sweptOk && roofBody, JSON.stringify(cnt) + ' swept=' + sweptOk + ' roofBody=' + roofBody);
      const br = pg.browser(), p2 = await br.newPage(); await p2.setViewport({ width: 1280, height: 860 });
      const l2 = []; p2.on('console', mm => { const x = mm.text(); if (/^§/.test(x)) l2.push(x); }); const e2 = []; p2.on('pageerror', e => e2.push(String(e).slice(0, 200)));
      await p2.goto(pg.url().replace(/\?.*$/, ''), { waitUntil: 'load', timeout: 60000 });
      await p2.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }).catch(() => {});
      await p2.click('#b-open'); await p2.waitForSelector('#m-open-panel .mo-row[data-key="__local"]', { visible: true, timeout: 20000 });
      const [fc] = await Promise.all([p2.waitForFileChooser({ timeout: 20000 }), p2.click('#m-open-panel .mo-row[data-key="__local"]')]); await fc.accept([f]);
      await p2.waitForFunction('!!window.__dwBuf', { timeout: 180000, polling: 500 }).catch(() => {}); await sleep(3000);
      const dbb = await p2.evaluate(() => window.__dwBuf ? btoa(Array.from(new Uint8Array(window.__dwBuf), c => String.fromCharCode(c)).join('')) : null);
      await p2.close();
      if (!dbb) inc(t, 'C1 RE-OPEN', 'the fresh page did not open the file (no __dwBuf); errors=' + JSON.stringify(e2.slice(0, 2)));
      else {
        const SQL = await initSqlJs(), db = new SQL.Database(Buffer.from(dbb, 'base64'));
        const q = s => { try { const r = db.exec(s); return r.length ? r[0].values : []; } catch (e) { return []; } };
        const re = q("SELECT m.ifc_class, COALESCE(p.predefined_type,'-'), m.element_name, c.vertices, c.faces FROM elements_meta m LEFT JOIN element_predefined_type p ON p.guid=m.guid JOIN element_instances i ON i.guid=m.guid JOIN component_geometries c ON c.geometry_hash=i.geometry_hash").map(r => {
          const v = new Float32Array(new Uint8Array(r[3]).buffer), ix = new Int32Array(new Uint8Array(r[4]).buffer); let s = 0;
          for (let k = 0; k + 2 < ix.length; k += 3) { const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3; s += (v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c])) / 6; }
          return { cls: r[0], pdt: r[1], name: r[2], vol: Math.abs(s) }; });
        db.close();
        const rc = {}; re.forEach(r => { const k = r.cls + ' ' + r.pdt; rc[k] = (rc[k] || 0) + 1; });
        const wantRe = { 'IfcSlab FLOOR': 1, 'IfcCovering CEILING': 1, 'IfcSlab ROOF': 1, 'IfcRoof HIP_ROOF': 1, 'IfcRoof GABLE_ROOF': 1 };
        const byName = {}; re.forEach(r => { byName[r.name] = r.vol; });
        const nm = { floor: 'Floor ', ceiling: 'Ceiling ', flat: 'Roof ', hip: 'Roof ', gable: 'Roof ' };
        const vcmp = ['floor', 'ceiling', 'flat', 'hip', 'gable'].map(k => { const got = byName[nm[k] + D[k].id]; return { k, id: D[k].id, got, want: D[k].vol, rel: got != null ? rel(got, D[k].vol) : null }; });
        console.log('§CO C1 re-opened byClass=' + JSON.stringify(rc) + ' volumes=' + JSON.stringify(vcmp) + ' pageErrors=' + e2.length + ' openLines=' + l2.filter(x => /IFC-OPEN|EXTRACT|ELEMENT_PREDEFINED/.test(x)).slice(-3).join(' | ').slice(0, 400));
        t.assert('C1 RE-OPEN a fresh page (real Open ▸ local file) re-extracts IfcSlab FLOOR 1, IfcCovering CEILING 1, IfcSlab ROOF 1, IfcRoof HIP_ROOF 1, IfcRoof GABLE_ROOF 1',
          JSON.stringify(rc, Object.keys(rc).sort()) === JSON.stringify(wantRe, Object.keys(wantRe).sort()), JSON.stringify(rc));
        t.assert('C1 VOLUMES each re-extracted body = its B-rep volume (≤1e-4 rel)', vcmp.every(c => c.rel != null && c.rel <= 1e-4), JSON.stringify(vcmp.map(c => [c.k, c.rel != null ? +c.rel.toExponential(2) : null])));
      }
    } else ['C2', 'C3', 'C5', 'C1 EXPORT'].forEach(k => inc(t, k, 'not all five gestures committed'));

    // ═════ C6 pick walls: a closed drawn chain (one Wall gesture), a floor inside it and a hip roof over it ═════
    await toolOn('wall'); await setMode('rect'); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
    await pg.evaluate(() => window.__wd.plan(23, 2, 22));
    const gW = await gesture([[20, 0], [26, 4]]);
    const wallIds = gW.rows.filter(r => r.op_type === 'GEOM_WALL').map(r => r.id);
    if (wallIds.length !== 4) inc(t, 'C6 PICK', 'the wall chain did not commit (' + (gW.line || '') + ')');
    else {
      const wh0 = await pg.evaluate(ids => ids.map(f => window.__wd.hash(f)), wallIds);
      await toolOn('slab'); await setKind('floor'); await setMode('pick'); await typeIn('#dim-slab-t', '0.15');
      const gPF = await gesture([[23, 0, 3]]);
      await toolOn('roof'); await setMode('pick'); await typeIn('#dim-roof-t', '0.2'); await typeIn('#dim-roof-pitch', '30'); await typeIn('#dim-roof-oh', ''); await typeIn('#dim-roof-z', '3.2');
      const gPR = await gesture([[23, 0, 3]], 'Enter');
      const pf = gPF.rows.find(r => r.op_type === 'GEOM_SLAB'), pr = gPR.rows.find(r => r.op_type === 'GEOM_ROOF');
      // a × b = the chain's own axis rectangle, read from its 4 rows (the clicks land within ~1e-7 m of the grid; the face lines must follow the rows exactly)
      const ax = gW.rows.filter(r => r.op_type === 'GEOM_WALL').flatMap(r => r.p.axis.line), A = Math.max(...ax.map(p => p[0])) - Math.min(...ax.map(p => p[0])), B = Math.max(...ax.map(p => p[1])) - Math.min(...ax.map(p => p[1]));
      const aIn = (A - 0.2) * (B - 0.2), aOut = (A + 0.2) * (B + 0.2);
      const af = pf ? Math.abs(RG.area(pf.p.boundary.points)) : null, ar = pr ? Math.abs(RG.area(pr.p.footprint.points)) : null;
      const wh1 = await pg.evaluate(ids => ids.map(f => window.__wd.hash(f)), wallIds);
      const wRows = await pg.evaluate(ids => window.Bonsai.oplog._geomOps().filter(o => ids.includes(o.id) || (o.parameters && ids.includes(o.parameters.parent))).length, wallIds);
      console.log('§CO C6 walls=' + wallIds + ' floor ' + (gPF.line || '').slice(0, 160) + ' area=' + af + ' want (a−t)(b−t)=' + aIn + ' | roof ' + (gPR.line || '').slice(0, 160) + ' area=' + ar + ' want (a+t)(b+t)=' + aOut + ' from=' + JSON.stringify(pr && pr.p.boundaryFrom) + ' wallRows=' + wRows + ' wallHashes same=' + (JSON.stringify(wh0) === JSON.stringify(wh1)));
      t.assert('C6 PICK a floor by picking the closed wall chain = its inner face line ((a−t)(b−t), ≤1e-9); a hip roof on it = the outer face line ((a+t)(b+t)); 1 row each; the 4 walls untouched',
        !!pf && !!pr && gPF.rows.length === 1 && gPR.rows.length === 1 && Math.abs(af - aIn) <= 1e-9 && Math.abs(ar - aOut) <= 1e-9 && wRows === 4 && JSON.stringify(wh0) === JSON.stringify(wh1),
        'floor=' + af + ' roof=' + ar + ' wallRows=' + wRows);
    }

    // ═════ C7 pick walls on TYPED walls (spec §2/§4 SEAM): a new layered type (t 0.25), an Edit type layer1=0.15 (t 0.30), then Pick walls:
    // the face lines follow the EFFECTIVE thickness (type ⊕ its override). RED (main 16a8e20e): both refused, "encloses NaN m²". ═════
    {
      await toolOn('wall'); await setMode('rect');
      await pg.waitForFunction(() => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'new'); }, { timeout: 30000 }).catch(() => {});
      await pg.select('#dim-wall-type', 'new'); await sleep(150);
      await typeIn('#dim-wall-tname', 'C7 Ext'); await typeIn('#dim-wall-layers', '0.1, 0.05, 0.1'); await typeIn('#dim-wall-h', '3');
      await pg.evaluate(() => window.__wd.plan(33, 2, 22));
      const g7 = await gesture([[30, 0], [36, 4]]);
      const w7 = g7.rows.filter(r => r.op_type === 'GEOM_WALL'), ty7 = g7.rows.find(r => r.op_type === 'GEOM_TYPE');
      await pg.select('#dim-wall-type', ''); await sleep(150);   // back to "no type": later arms type t and h (a chosen type hides t)
      await toolOff();
      if (w7.length !== 4 || !ty7) inc(t, 'C7 PICK-TYPED', 'the typed chain did not commit (' + (g7.line || '') + ')');
      else {
        // Edit type through the real field: select one wall of the chain by a click on its top, then layer1=0.15 + Enter
        await pg.evaluate(() => window.__wd.plan(33, 2, 14));
        { const p = await pg.evaluate(() => window.__wd.px(31, 0, 3)); await pg.mouse.click(p[0], p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle(); }
        const mk = t.slog.length; await typeIn('#dim-type', ''); await pg.click('#dim-type'); await pg.keyboard.type('layer1=0.15'); await pg.keyboard.press('Enter');
        const tl = await waitLine(/^§TYPE-EDIT |^§TYPE-REFUSE /, mk, 60000); if (tl && /^§TYPE-EDIT /.test(tl)) await settle(mk);
        await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await pg.keyboard.press('Escape'); await sleep(200);
        const TE = 0.30;
        await toolOn('slab'); await setKind('floor'); await setMode('pick'); await typeIn('#dim-slab-t', '0.15');
        await pg.evaluate(() => window.__wd.plan(33, 2, 22));
        const gF = await gesture([[33, 0, 3]]);
        await toolOn('roof'); await setMode('pick'); await typeIn('#dim-roof-t', '0.2'); await typeIn('#dim-roof-pitch', '30'); await typeIn('#dim-roof-oh', ''); await typeIn('#dim-roof-z', '3.2');
        const gR = await gesture([[33, 0, 3]], 'Enter');
        await toolOff();
        const pf = gF.rows.find(r => r.op_type === 'GEOM_SLAB'), pr = gR.rows.find(r => r.op_type === 'GEOM_ROOF');
        const ax = w7.flatMap(r => r.p.axis.line), A = Math.max(...ax.map(p => p[0])) - Math.min(...ax.map(p => p[0])), B = Math.max(...ax.map(p => p[1])) - Math.min(...ax.map(p => p[1]));
        const aIn = (A - TE) * (B - TE), aOut = (A + TE) * (B + TE);
        const af = pf && RG ? Math.abs(RG.area(pf.p.boundary.points)) : null, ar = pr && RG ? Math.abs(RG.area(pr.p.footprint.points)) : null;
        console.log('§CO C7 typed walls=' + w7.map(r => r.id) + ' type=' + ty7.id + ' rowThickness=' + JSON.stringify(w7.map(r => r.p.thickness)) + ' edit ' + (tl || '(no line)').slice(0, 140) + ' | floor ' + (gF.line || '').slice(0, 160) + ' area=' + af + ' want (a−t)(b−t)=' + aIn + ' | roof ' + (gR.line || '').slice(0, 160) + ' area=' + ar + ' want (a+t)(b+t)=' + aOut);
        t.assert('C7 PICK-TYPED on walls of a layered type after an Edit type (effective t 0.30): floor = (a−t)(b−t), hip roof = (a+t)(b+t) (≤1e-9), 1 row each',
          !!tl && /^§TYPE-EDIT /.test(tl) && !!pf && !!pr && gF.rows.length === 1 && gR.rows.length === 1 && Math.abs(af - aIn) <= 1e-9 && Math.abs(ar - aOut) <= 1e-9,
          'floor=' + af + ' roof=' + ar + ' (' + (gF.line || '').slice(0, 90) + ')');
      }
    }

    // ═════ C4 refusals, each from a real gesture, 0 rows ═════
    const refuse = async (name, setup, pts, endKey) => {
      if (setup) await setup();
      const g = await gesture(pts, endKey, new RegExp('^§(SLAB|ROOF)-REFUSE reason=' + name + ' |^§(SLAB|ROOF) commit '));
      await sleep(300); const n1 = await pg.evaluate(() => window.__wd.len());
      t.assert('C4 REFUSE ' + name + ' (a real gesture, 0 rows written)', !!g.line && /-REFUSE/.test(g.line) && n1 === g.n0, (g.line || '(no line)').slice(0, 220) + ' rows ' + g.n0 + '→' + n1);
      if (await pg.evaluate(() => !!(window.DesignerWall && (window.DesignerWall.pts.length || window.DesignerWall.edges)))) { await pg.keyboard.press('Escape'); await sleep(150); }   // a pending gesture only (Escape with none turns the tool off)
    };
    await pg.evaluate(() => window.__wd.plan(4, -8, 24));
    await toolOn('roof'); await setMode('polygon'); await typeIn('#dim-roof-pitch', '30');
    await refuse('roof-corner-on-line', null, [[0, -6], [2, -6], [4, -6], [4, -2], [0, -2], [0, -6]]);
    await toolOn('roof'); await setMode('rect');
    await refuse('roof-pitch-out-of-range', () => typeIn('#dim-roof-pitch', '80'), [[0, -6], [4, -3]]);
    await typeIn('#dim-roof-pitch', '30');
    await toolOn('roof'); await setMode('rect');
    await refuse('roof-all-gable', null, [[0, -6], [4, -3], [2, -6], [4, -4.5], [2, -3], [0, -4.5]], 'Enter');
    await toolOn('slab'); await setKind('floor'); await setMode('polygon'); await typeIn('#dim-slab-t', '0.2');
    await refuse('zero-area', null, [[0, -8], [2, -8], [4, -8], [0, -8]]);
    await toolOn('slab');
    await refuse('boundary-self-intersecting', null, [[0, -10], [4, -12], [4, -10], [0, -12], [0, -10]]);
    await toolOn('slab');
    await refuse('boundary-open', null, [[0, -10], [4, -10], [4, -12]], 'Enter');
    await toolOn('slab');
    await refuse('no-thickness', () => typeIn('#dim-slab-t', ''), [[0, -10]]);
    await typeIn('#dim-slab-t', '0.2');
    await toolOn('slab'); await setKind('ceiling'); await setMode('rect');
    await refuse('no-offset', () => typeIn('#dim-slab-off', ''), [[0, -10], [4, -12]]);
    // pick-walls-not-closed: one straight wall (an open chain), then Pick walls on it
    await toolOn('wall'); await setMode('line'); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
    await pg.evaluate(() => window.__wd.plan(4, -14, 20));
    await gesture([[0, -14], [6, -14]]);
    await toolOn('slab'); await setKind('floor'); await setMode('pick');
    await refuse('pick-walls-not-closed', null, [[3, -14, 3]]);
    await toolOff();
    // ═════ C8 (§2c): an L outline by clicks is ONE roof (a click on an edge beside the inward corner marks no gable), and o=0.5 typed on it moves its outline ═════
    await toolOn('roof'); await setMode('polygon'); await typeIn('#dim-roof-t', '0.2'); await typeIn('#dim-roof-pitch', '30'); await typeIn('#dim-roof-oh', ''); await typeIn('#dim-roof-z', '0');
    await pg.evaluate(() => window.__wd.plan(23, -8, 24));
    const Lp = [[20, -12], [27, -12], [27, -9], [24, -9], [24, -5], [20, -5]], gL = await gesture([...Lp, Lp[0], [25.5, -9]], 'Enter'), rL = gL.rows.find(r => r.op_type === 'GEOM_ROOF');
    if (!rL) t.assert('C8 an L outline is one roof', false, gL.line || '(no line)');
    else {
      await toolOff(); const D8 = 0.2 / Math.cos(Math.PI / 6), v8 = (await pg.evaluate(f => window.__wd.vols([f]), rL.id))[rL.id], A8 = Math.abs(RG.area(rL.p.footprint.points)), n8 = await pg.evaluate(() => window.__wd.len()), m8 = t.slog.length;
      t.assert('C8 an L outline by clicks = one GEOM_ROOF row, no gable, volume = area x D', gL.rows.length === 1 && rL.p.gable.length === 0 && t.slog.some(l => /REFUSE reason=roof-gable-at-reflex/.test(l)) && rel(v8, A8 * D8) <= VREL, 'rows=' + gL.rows.length + ' gable=' + rL.p.gable + ' v=' + v8 + ' want=' + A8 * D8);
      await pg.evaluate(f => window.Bonsai.select(f), rL.id); await sleep(300); await pg.click('#dim-param', { clickCount: 3 }); await pg.keyboard.type('o=0.5'); await pg.keyboard.press('Enter');
      const l8 = await waitLine(/^§PARAM commit |^§PARAM-REFUSE |^§OFFSET/, m8, 30000); await settle(m8);
      const w8 = Math.abs(RG.area(RG.offsetRing(RG.ccw(rL.p.footprint.points), 0.5))) * D8, v9 = (await pg.evaluate(f => window.__wd.vols([f]), rL.id))[rL.id], n9 = await pg.evaluate(() => window.__wd.len());
      t.assert('C8 o=0.5 + Enter on it = one row, the outline moved out on every side', /^§PARAM commit /.test(l8 || '') && n9 === n8 + 1 && rel(v9, w8) <= VREL, (l8 || '(no line)').slice(0, 160) + ' v=' + v9 + ' want=' + w8);
    }
  }
  console.log('§CO-COST ' + costs.map(l => l.replace(/^§(SLAB|ROOF|WALL) commit /, '$1 ')).join(' || '));
  t.slog.filter(l => /^§SLAB|^§ROOF|§SLAB-EXPORT/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 300)));
}, { protocolTimeout: 1800000 });
