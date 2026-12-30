#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-TYPE-EDIT (prompts/SPEC_DESIGNER_PARITY.md §4 types: GEOM_TYPE, GEOM_TYPE_OVERRIDE, GEOM_RETYPE). Read the log after every run;
 * an exit code is not evidence.
 * ISSUE: "there is no type entity: editing K instances writes K rows (1,000 at K=1,000), and nothing ties an instance to its type". Driven through the
 * real page (the Wall tool's type list, the type field #dim-type, the Change type list #dim-retype, real clicks and keys). Every claim is a number read
 * off app state (op rows, mesh AABBs, per-fid position hashes, a ray through the hole, the exported file re-read by our extractor AND IfcOpenShell),
 * never pixels. A claim that judged nothing prints INCONCLUSIVE (= not passed). Duplex, clear ground east of the building.
 *   BASE  (both builds) the nearest existing gesture: 4 walls drawn with typed t/h, their thickness changed one by one (#dim-param) = 4 rows, 4 undo steps
 *   T0    a NEW layered type (name + layers brick 0.1 / insulation 0.05 / block 0.1 + h 3) drawn as a rectangle: ONE gesture = 4 GEOM_WALL + 1 GEOM_TYPE;
 *         each wall row names the type (typeRef = the type row's id) and states no thickness / height; each wall is 0.25 thick (Σ layers), 3 high
 *   T0-UNDO a new type's first gesture undone by one Ctrl+Z leaves no orphan type row
 *   T0b   a further wall drawn with the type writes no type row
 *   PREC  an instance GEOM_PARAM h=2.6 on wall E (then the type's height edit leaves E at 2.6: instance > type)
 *   LAYER t=0.3 on a wall of the layered type is refused `layered-thickness` (W-PARAM-EDIT's INCONCLUSIVE refusal, reachable now), 0 rows
 *   T1    "layer1=0.15" in the type field: ONE GEOM_TYPE_OVERRIDE row; every instance (5) is 0.30 thick (Σ layers, ≤1e-6, each mesh's thin extent); the door's
 *         hash unchanged, its hole ray open; the Properties panel says "type override #row"
 *   T1b   "h=3.4": ONE row; the 4 rectangle walls are 3.4 high, wall E stays 2.6 (its own GEOM_PARAM wins)
 *   T3    Ctrl+Z ×2 / Ctrl+Y ×2: every instance per-fid identical to before / after (one undo = all K)
 *   RT    Change type of wall C to a second type (Int 120: 0.12, h 2.8) via #dim-retype: ONE GEOM_RETYPE row; C is 0.12 / 2.8; no other wall changed;
 *         Ctrl+Z restores C per fid, Ctrl+Y re-applies
 *   REF   refusals from real gestures, 0 rows each: type-param-not-editable (j=left), layered-thickness (t=0.3 on the type), value-out-of-range (layer2=0),
 *         value-unchanged, opening-above-top through the type (h=1.0: wall A's door, named by fid), filling-outside-host through the type (when the door is
 *         thicker than the thinnest layer edit can make the wall, else INCONCLUSIVE), retype-class-mismatch (the API on the door: the list never offers it)
 *   T4    export: 2 IfcWallType (Ext 250, Int 120), each IfcRelDefinesByType relating exactly its walls, the 3-layer IfcMaterialLayerSet (0.15/0.05/0.1),
 *         an IfcMaterialLayerSetUsage on each Ext wall; IfcOpenShell agrees (get_types / get_material, 0 schema statements); a FRESH page re-opens the
 *         file (real Open ▸ local file) and re-extracts each wall's thickness / height
 *   PAR   after every committing step, the incremental scene equals a COLD full replay per fid, and the step folded incrementally (worker=1)
 *   T6    cost of ONE type edit at N = 10 (walls drawn with the real tool) / 100 / 1000 (rows of the same shape committed in one gesture, stated):
 *         `§TYPE-EDIT key= n= follow= ms=` — a measurement, recorded; asserted only: 1 row, every instance moved
 * RED controls: TYPE_KEY_RED=1 (the type's part left out of the worker key digest) → PAR after T1 MUST fail; TYPE_TOUCH_RED=first|all (the type edit's
 * touch set keeps only the first instance / none) → recorded (a drawn wall is a worker solid re-keyed by its digest, so 'first' may not be visible; 'all' must fail).
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_type_edit.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const NM = path.join(os.homedir(), 'bim-compiler', 'node_modules');
const initSqlJs = require(path.join(NM, 'sql.js'));
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'type');
const KEY_RED = !!process.env.TYPE_KEY_RED, TOUCH_RED = process.env.TYPE_TOUCH_RED || '';
const NS = (process.env.TYPE_N || '10,100,1000').split(',').map(Number).filter(n => n > 0);
const T6 = 1e-6;
// a thickness read off a float32 mesh at |coordinate| ≈ 21 m carries ~2 ulps (2^-19 ≈ 1.9e-6 each): the tolerance is 2 ulps of the largest coordinate, never < 1e-6
const tolOf = (b) => { const m = Math.max(...b.map(Math.abs)); return Math.max(1e-6, 2 * Math.pow(2, Math.floor(Math.log2(m || 1)) - 23)); };
const inc = (t, name, why) => { console.log('§TE INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-TYPE-EDIT', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  await pg.evaluate(() => {
    window.__te = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return true; },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return p.count + ':' + h; },
      // an axis-aligned drawn wall: its thin extent (the thickness along its own normal) and height
      dims(f) { const b = this.box(f); return b ? { thin: Math.min(b[3] - b[0], b[4] - b[1]), h: b[5] - b[2], hash: this.hash(f), b } : null; },
      many(fids) { const o = {}; fids.forEach(f => { o[f] = this.dims(f); }); return o; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), p: o.parameters })); },
      len() { return window.Bonsai.oplog.length; },
      allLen() { return window.Bonsai.oplog._allGeom().length; },
      active(type) { return window.Bonsai.oplog._geomOps().filter(o => o.op_type === type).length; },
      ray(fid, x, y, z) { const m = this.mesh(fid); if (!m) return 'nomesh'; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0); m.updateMatrixWorld(true);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length ? 'solid' : 'open'; },
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0, m.material && m.material.color ? m.material.color.getHex() : -1].join(',');
        out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
      panel() { return Array.from(document.querySelectorAll('#pp-panel [data-pp-param]')).map(e => e.getAttribute('data-pp-param') + '=' + e.querySelector('b').textContent).concat(Array.from(document.querySelectorAll('#pp-panel [data-pp-type]')).map(e => 'TYPE=' + e.querySelector('b').textContent)); },
    };
  });
  if (KEY_RED) await pg.evaluate(() => { window.__typeKeyDrop = true; });
  if (TOUCH_RED) await pg.evaluate((m) => { window.__typeTouchDrop = m; }, TOUCH_RED === '1' ? 'first' : TOUCH_RED);
  // a refusal's error toast (7 s) can sit over the bottom-left field row: wait it out before clicking a field
  const typeIn = async (sel, v) => { await pg.waitForFunction(() => !document.querySelector('#toast-stack .toast'), { timeout: 12000 }).catch(() => {}); await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__te.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(220); };
  const incLine = (mark) => ({ line: t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb: t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null });
  const PAR = async (name, step) => {
    const il = step && step.line ? step.line : null;
    const r = await pg.evaluate(() => window.__te.parity());
    console.log('§TE PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + (il || (step && step.fb) || 'no §FOLD-INCR line'));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ');
    if (step) {
      if (!il) t.assert('PAR-INCR ' + name + ' INCONCLUSIVE', false, step.fb || 'no §FOLD-INCR line');
      else if (/ touched=0 /.test(il)) t.assert('PAR-INCR ' + name + ' INCONCLUSIVE (touched=0)', false, il);
      else t.assert('PAR-INCR ' + name + ' the step folded incrementally on the worker path', / worker=1 /.test(il), il.replace(/^.*§FOLD-INCR /, ''));
    }
    return r;
  };
  // a typed entry in a field (+ Enter), the app's answer line, the rows it wrote
  const edit = async (sel, text, re) => {
    const n0 = await pg.evaluate(() => window.__te.allLen()), mark = t.slog.length;
    await typeIn(sel, ''); await pg.click(sel); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(re, mark, 120000);
    if (l && !/REFUSE/.test(l)) await t.foldSettled(mark, 120000);
    await blur();
    const rows = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p })), n0);
    return Object.assign({ line: l, rows, mark }, { step: incLine(mark) });
  };
  const RE_P = /^§PARAM commit |^§PARAM-REFUSE /, RE_T = /^§TYPE-EDIT |^§TYPE-REFUSE /;
  const key = async (k) => { await blur(); const mark = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control');
    await waitLine(/§OPLOG (undo|redo|setUndone)/, mark, 30000); await t.foldSettled(mark, 120000); return incLine(mark); };
  const selectAt = async (fid, x, y, z) => {
    await pg.evaluate((a, b) => window.__te.plan(a, b, 12), x, y);
    const p = await pg.evaluate((a, b, c) => window.__te.px(a, b, c), x, y, z);
    await pg.mouse.click(p[0], p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const sel = await pg.evaluate(() => window.Bonsai._selId);
    if (sel !== fid) console.log('§TE select want=' + fid + ' selected=' + sel);
    await pg.evaluate((a, b) => window.__te.plan(a, b, 12), x, y);
    return sel === fid;
  };
  const selectSide = async (fid) => {
    const r = await pg.evaluate((f) => { const b = window.__te.box(f); if (!b) return null; const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], thinX = (b[3] - b[0]) < (b[4] - b[1]);
      const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 0, 1); cam.position.set(thinX ? c[0] - 5 : c[0], thinX ? c[1] : c[1] - 5, c[2]); ctl.target.set(c[0], c[1], c[2]); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender();
      return { p: window.__te.px(c[0], c[1], c[2]) }; }, fid);
    if (!r) return false;
    await pg.mouse.click(r.p[0], r.p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    return (await pg.evaluate(() => window.Bonsai._selId)) === fid;
  };
  const show = (sel) => pg.evaluate(s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; }, sel);

  // ═════ setup ═════
  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 4), Math.floor(all.min.y)]; });
  const src = await pg.evaluate(() => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => { const fo = byId.get(o.parameters.slide.fillingFid); return fo && fo.parameters.ifc_class === 'IfcDoor' ? { fid: fo.id, cut: o.id } : null; }).filter(Boolean).sort((a, b) => a.fid - b.fid);
    return c[0] || null;
  });
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 30000); await sleep(800);
  const hasTypeUI = await pg.evaluate(() => !!document.getElementById('dim-wall-type'));
  console.log('§TE page typeUI=' + hasTypeUI + ' clear ground at ' + gx + ',' + gy + ' source door=' + JSON.stringify(src) + (KEY_RED ? ' RED(TYPE_KEY_RED)' : '') + (TOUCH_RED ? ' RED(TYPE_TOUCH_RED=' + TOUCH_RED + ')' : ''));
  for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'rect'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  const setMode = async (m) => { for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } };
  const drawGesture = async (pts) => {   // real clicks; returns the rows the gesture wrote
    const n0 = await pg.evaluate(() => window.__te.len()), mark = t.slog.length;
    await pg.evaluate((x, y) => window.__te.plan(x, y, 26), pts[0][0] + 4, pts[0][1] + 2);
    for (const p of pts) await click(p[0], p[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, mark, 60000); if (l && /commit/.test(l)) await t.foldSettled(mark, 60000);
    const rows = await pg.evaluate(n => window.__te.rows(n), n0);
    return { line: l, rows, step: incLine(mark), mark };
  };
  const wallTool = async (on) => { const a = await pg.evaluate(() => !!(window.DesignerWall && window.DesignerWall.active)); if (a !== on) { await t.clickSel('#b-wall'); await sleep(400); } };

  // ═════ BASE (both builds): K walls, typed values, thickness changed per instance = K rows ═════
  {
    if (hasTypeUI) await pg.select('#dim-wall-type', '');
    await typeIn('#dim-wall-t', '0.25'); await typeIn('#dim-wall-h', '3'); await setMode('rect');
    const g = await drawGesture([[gx + 1, gy + 30], [gx + 9, gy + 35]]), ws = g.rows.filter(r => r.op_type === 'GEOM_WALL').map(r => r.id);
    await wallTool(false);
    const at = [[gx + 5, gy + 30], [gx + 9, gy + 32.5], [gx + 5, gy + 35], [gx + 1, gy + 32.5]];
    let rows = 0, gest = 0;
    for (let i = 0; i < ws.length; i++) { if (!(await selectAt(ws[i], at[i][0], at[i][1], 3))) continue; const e = await edit('#dim-param', 't=0.3', RE_P); if (e.line && /^§PARAM commit/.test(e.line)) { gest++; rows += e.rows.length; } }
    console.log('§TE BASE per-instance thickness change: walls=' + ws.length + ' gestures=' + gest + ' rows=' + rows + ' (K rows, K undo steps)');
    t.assert('BASE the per-instance way: changing the thickness of K=' + ws.length + ' walls writes K rows in K gestures (the comparison for T1)', ws.length === 4 && rows === 4 && gest === 4, 'walls=' + ws.length + ' rows=' + rows + ' gestures=' + gest);
  }
  if (!hasTypeUI) { ['T0', 'T0-UNDO', 'T0b', 'PREC', 'LAYER', 'T1', 'T1b', 'T3', 'RT', 'REF', 'T4', 'T6'].forEach(k => inc(t, k, 'no wall type list (#dim-wall-type) on this page (main before §4)')); return; }

  // ═════ T0 a new layered type drawn as a rectangle: one gesture, 4 walls + 1 type ═════
  await wallTool(true);
  await pg.select('#dim-wall-type', 'new'); await sleep(200);
  await typeIn('#dim-wall-tname', 'Ext 250'); await typeIn('#dim-wall-layers', 'brick:0.1, insulation:0.05, block:0.1'); await typeIn('#dim-wall-t', ''); await typeIn('#dim-wall-h', '3');
  await setMode('rect');
  const g0 = await drawGesture([[gx + 1, gy + 2], [gx + 9, gy + 7]]);
  const tyRow = g0.rows.find(r => r.op_type === 'GEOM_TYPE'), W4 = g0.rows.filter(r => r.op_type === 'GEOM_WALL');
  if (!tyRow || W4.length !== 4) { inc(t, 'T0', 'the gesture wrote ' + JSON.stringify(g0.rows.map(r => r.op_type)) + ' line=' + g0.line); return; }
  const KEY = tyRow.id, [A, B, C, D] = W4.map(r => r.id);
  const d0 = await pg.evaluate(f => window.__te.many(f), [A, B, C, D]);
  console.log('§TE T0 ' + g0.line + ' type=' + JSON.stringify(tyRow.p) + ' walls=' + JSON.stringify(W4.map(r => ({ id: r.id, typeRef: r.p.typeRef, t: r.p.thickness, h: r.p.height }))) + ' dims=' + JSON.stringify(d0));
  t.assert('T0 a new layered type + 4 walls = ONE gesture (one gid): 4 GEOM_WALL naming the type (typeRef = its row id, no thickness / height on the row) + 1 GEOM_TYPE {cls IfcWallType, 3 layers, height 3, source typed}',
    g0.rows.length === 5 && new Set(g0.rows.map(r => r.gid)).size === 1 && W4.every(r => r.p.typeRef === KEY && r.p.thickness === undefined && r.p.height === undefined) &&
    tyRow.p.cls === 'IfcWallType' && tyRow.p.params.layers.length === 3 && tyRow.p.params.height === 3 && tyRow.p.source && tyRow.p.source.typed === true && tyRow.p.key === KEY,
    JSON.stringify(g0.rows.map(r => [r.id, r.op_type, r.gid])));
  t.assert('T0 each wall is Σ layers = 0.25 thick and 3 high (≤1e-6)', [A, B, C, D].every(f => d0[f] && Math.abs(d0[f].thin - 0.25) <= tolOf(d0[f].b) && Math.abs(d0[f].h - 3) <= T6), JSON.stringify(d0));
  await PAR('T0 draw with a new type', g0.step);

  // ═════ T0-UNDO: a new type's first gesture, one Ctrl+Z → no orphan type row ═════
  {
    const ty0 = await pg.evaluate(() => window.__te.active('GEOM_TYPE'));
    await pg.select('#dim-wall-type', 'new'); await sleep(200);
    await typeIn('#dim-wall-tname', 'Tmp 200'); await typeIn('#dim-wall-layers', ''); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3'); await setMode('line');
    const g = await drawGesture([[gx + 1, gy + 17], [gx + 9, gy + 17]]);
    const ty1 = await pg.evaluate(() => window.__te.active('GEOM_TYPE'));
    const u = await key('KeyZ');
    const ty2 = await pg.evaluate(() => window.__te.active('GEOM_TYPE')), wid = (g.rows.find(r => r.op_type === 'GEOM_WALL') || {}).id, gone = await pg.evaluate(f => !window.__te.mesh(f), wid);
    console.log('§TE T0-UNDO rows=' + JSON.stringify(g.rows.map(r => r.op_type)) + ' activeTypes ' + ty0 + '→' + ty1 + '→(Ctrl+Z)' + ty2 + ' wallGone=' + gone);
    t.assert('T0-UNDO a new type drawn with its first wall, then ONE Ctrl+Z: the type row and the wall are both gone (no orphan type row)', g.rows.length === 2 && ty1 === ty0 + 1 && ty2 === ty0 && gone, 'types ' + ty0 + '→' + ty1 + '→' + ty2 + ' gone=' + gone);
    await PAR('T0-UNDO', u);
  }

  // ═════ T0b a further wall with the type: no new type row ═════
  await pg.select('#dim-wall-type', String(KEY)); await sleep(200);
  await setMode('line');
  const gE = await drawGesture([[gx + 1, gy + 11], [gx + 9, gy + 11]]);
  const E = (gE.rows.find(r => r.op_type === 'GEOM_WALL') || {}).id;
  console.log('§TE T0b ' + gE.line + ' rows=' + JSON.stringify(gE.rows.map(r => [r.op_type, r.p.typeRef])));
  t.assert('T0b a further wall drawn with the type writes ONE GEOM_WALL row naming it and no type row', gE.rows.length === 1 && E != null && gE.rows[0].p.typeRef === KEY, JSON.stringify(gE.rows.map(r => r.op_type)));
  await wallTool(false);

  // ═════ the door into wall A (Copy into wall) ═════
  let DOOR = null, CUT = null;
  if (src) {
    const mid = [gx + 5, gy + 2];
    await pg.evaluate(f => window.__e2e.framePickable(f), src.fid); await t.clickOn(src.fid); await sleep(400); await t.flySettle();
    await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((x, y) => window.__te.plan(x, y, 12), mid[0], mid[1]);
    const n0 = await pg.evaluate(() => window.__te.len()), mark = t.slog.length, p = await pg.evaluate((x, y) => window.__te.px(x, y, 3), mid[0], mid[1]);
    await pg.mouse.click(p[0], p[1]); const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, mark, 30000); if (il && /commit/.test(il)) await t.foldSettled(mark, 60000);
    const added = await pg.evaluate(n => window.__te.rows(n), n0), ins = added.find(o => o.op_type === 'GEOM_INSERT'), cut = added.find(o => o.op_type === 'GEOM_CUT');
    console.log('§TE door ' + (il || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(added.map(o => o.op_type)));
    if (ins && cut) { DOOR = ins.id; CUT = { id: cut.id, v: cut.p.void }; }
    await pg.keyboard.press('Escape'); await sleep(200);
  }
  if (DOOR == null) { inc(t, 'SETUP-DOOR', 'no door copied into wall A (source ' + JSON.stringify(src) + ')'); return; }
  const holeC = [(CUT.v.c1[0] + CUT.v.c2[0]) / 2, (CUT.v.c1[1] + CUT.v.c2[1]) / 2, (CUT.v.c1[2] + CUT.v.c2[2]) / 2];
  const ALL = [A, B, C, D, E];
  const facts = () => pg.evaluate((all, a, d, c) => ({ w: window.__te.many(all), door: window.__te.hash(d), doorBox: window.__te.box(d), ray: window.__te.ray(a, c[0], c[1], c[2]) }), ALL, A, DOOR, holeC);
  const at = { [A]: [gx + 2.5, gy + 2], [B]: [gx + 9, gy + 4.5], [C]: [gx + 5, gy + 7], [D]: [gx + 1, gy + 4.5], [E]: [gx + 5, gy + 11] };
  const sel = (f, z) => selectAt(f, at[f][0], at[f][1], z != null ? z : 3);

  // ═════ PREC setup: an instance GEOM_PARAM on E (h=2.6) ═════
  await sel(E, 3);
  const eP = await edit('#dim-param', 'h=2.6', RE_P);
  console.log('§TE PREC ' + (eP.line || '(no line)'));
  t.assert('PREC an instance height on wall E (h=2.6) = ONE GEOM_PARAM row', !!eP.line && /^§PARAM commit/.test(eP.line) && eP.rows.length === 1, eP.line || '(no line)');
  await PAR('PREC h=2.6 on E', eP.step);

  // ═════ LAYER: t=0.3 on a wall of the layered type → layered-thickness (W-PARAM-EDIT's refusal, reachable now) ═════
  {
    const ok = await sel(B, 3), r = await edit('#dim-param', 't=0.3', RE_P);
    console.log('§TE LAYER selected=' + ok + ' → ' + (r.line || '(no line)').slice(0, 260) + ' rows=' + r.rows.length);
    t.assert('LAYER t=0.3 on a wall of the layered type is refused layered-thickness, 0 rows', ok && /^§PARAM-REFUSE reason=layered-thickness /.test(r.line || '') && r.rows.length === 0, (r.line || '(no line)').slice(0, 200));
  }
  const f0 = await facts();
  console.log('§TE baseline ' + JSON.stringify(f0));

  // ═════ T1 Edit type: layer1=0.15 → ONE row, every instance 0.30 ═════
  const selB = await sel(B, 3);
  const shownT = await show('#dim-type');
  await waitLine(/§PROPS fid=\d+ .* type=/, 0, 10000);
  const pp0 = await pg.evaluate(() => window.__te.panel());
  const e1 = await edit('#dim-type', 'layer1=0.15', RE_T), f1 = await facts();
  const pp1 = await pg.evaluate(() => window.__te.panel());
  const o1 = e1.rows.filter(r => r.op_type === 'GEOM_TYPE_OVERRIDE');
  console.log('§TE T1 selectedB=' + selB + ' typeField=' + shownT + ' ' + (e1.line || '(no line)') + ' rows=' + JSON.stringify(e1.rows) + ' after=' + JSON.stringify(f1) + ' panel ' + JSON.stringify(pp0) + ' → ' + JSON.stringify(pp1));
  t.assert('T1 "layer1=0.15" in the type field → ONE GEOM_TYPE_OVERRIDE row {parent = the type, layers[0].thickness, 0.15}',
    selB && e1.rows.length === 1 && o1.length === 1 && String(o1[0].p.parent) === String(KEY) && o1[0].p.path === 'layers[0].thickness' && o1[0].p.value === 0.15, JSON.stringify(e1.rows));
  t.assert('T1 every instance (A–E, 5) is now Σ layers = 0.30 thick (≤ 2 float32 ulps of its coordinates, ≥1e-6), each from its own mesh; heights unchanged', ALL.every(f => f1.w[f] && Math.abs(f1.w[f].thin - 0.3) <= tolOf(f1.w[f].b) && Math.abs(f1.w[f].h - f0.w[f].h) <= T6), JSON.stringify(ALL.map(f => [f, f1.w[f] && f1.w[f].thin])));
  t.assert('T1 the door stays in its hole: its hash unchanged, the hole ray through the new faces is open', f1.door === f0.door && f1.ray === 'open', 'door ' + f0.door + '→' + f1.door + ' ray=' + f1.ray);
  t.assert('T1 PANEL Type row names "Ext 250 · 5 elements"; Thickness 0.25 · type Ext 250 → 0.3 · type override #' + (o1[0] && o1[0].id), pp0.some(x => /^TYPE=Ext 250 · 5 elements/.test(x)) && pp0.some(x => x === 'thickness=0.25 · type Ext 250') && o1.length === 1 && pp1.some(x => x === 'thickness=0.3 · type override #' + o1[0].id), JSON.stringify({ pp0, pp1 }));
  const t1 = (e1.line || '').match(/ n=(\d+) follow=(\d+) ms=(\d+)/);
  console.log('§TE T1 cost ' + (t1 ? 'n=' + t1[1] + ' follow=' + t1[2] + ' ms=' + t1[3] : '(no §TYPE-EDIT line)') + ' fold ' + (e1.step.line || '').replace(/^.*§FOLD-INCR /, ''));
  await PAR('T1 layer1=0.15', e1.step);

  // ═════ T1b Edit type: h=3.4 → the 4 rectangle walls 3.4, E keeps its own 2.6 ═════
  await sel(B, 3);
  const e1b = await edit('#dim-type', 'h=3.4', RE_T), f1b = await facts();
  console.log('§TE T1b ' + (e1b.line || '(no line)') + ' after=' + JSON.stringify(f1b.w));
  t.assert('T1b "h=3.4" → ONE row; the 4 rectangle walls are 3.4 high; wall E stays 2.6 (its own GEOM_PARAM wins over the type); the door hash unchanged',
    e1b.rows.length === 1 && e1b.rows[0].op_type === 'GEOM_TYPE_OVERRIDE' && [A, B, C, D].every(f => Math.abs(f1b.w[f].h - 3.4) <= T6) && Math.abs(f1b.w[E].h - 2.6) <= T6 && f1b.door === f0.door && f1b.ray === 'open',
    JSON.stringify(ALL.map(f => [f, f1b.w[f] && f1b.w[f].h])));
  await PAR('T1b h=3.4', e1b.step);

  // ═════ T3 undo / redo: one Ctrl+Z = every instance ═════
  {
    const same = (x, y) => ALL.every(f => x.w[f] && y.w[f] && x.w[f].hash === y.w[f].hash);
    const u1 = await key('KeyZ'), a1 = await facts(); await PAR('T3 Ctrl+Z (height)', u1);
    const u2 = await key('KeyZ'), a2 = await facts(); await PAR('T3 Ctrl+Z (layer)', u2);
    const y1 = await key('KeyY'), b1 = await facts(); await PAR('T3 Ctrl+Y (layer)', y1);
    const y2 = await key('KeyY'), b2 = await facts(); await PAR('T3 Ctrl+Y (height)', y2);
    console.log('§TE T3 undo1=after-T1 ' + same(a1, f1) + ' undo2=before ' + same(a2, f0) + ' redo1=after-T1 ' + same(b1, f1) + ' redo2=after-T1b ' + same(b2, f1b));
    t.assert('T3 ONE Ctrl+Z per type edit restores every instance per fid (→ after T1, → before T1); Ctrl+Y re-applies (→ after T1, → after T1b)', same(a1, f1) && same(a2, f0) && same(b1, f1) && same(b2, f1b) && a2.door === f0.door, JSON.stringify({ u1: same(a1, f1), u2: same(a2, f0), y1: same(b1, f1), y2: same(b2, f1b) }));
  }

  // ═════ RT Change type: wall C → a second type (Int 120), one row; undo / redo ═════
  let INT = null, F = null;
  {
    await wallTool(true);
    await pg.select('#dim-wall-type', 'new'); await sleep(200);
    await typeIn('#dim-wall-tname', 'Int 120'); await typeIn('#dim-wall-layers', ''); await typeIn('#dim-wall-t', '0.12'); await typeIn('#dim-wall-h', '2.8'); await setMode('line');
    const g = await drawGesture([[gx + 1, gy + 14], [gx + 9, gy + 14]]);
    INT = (g.rows.find(r => r.op_type === 'GEOM_TYPE') || {}).id; F = (g.rows.find(r => r.op_type === 'GEOM_WALL') || {}).id; at[F] = [gx + 5, gy + 14];
    await wallTool(false);
    const before = await facts();
    await sel(C, 3.4);
    const shown = await show('#dim-retype'), opts = await pg.evaluate(() => Array.from(document.querySelectorAll('#dim-retype option')).map(o => o.value + ':' + o.textContent));
    const n0 = await pg.evaluate(() => window.__te.allLen()), mark = t.slog.length;
    await pg.select('#dim-retype', String(INT));
    const l = await waitLine(/^§TYPE-RETYPE |^§TYPE-REFUSE /, mark, 60000); if (l && /RETYPE/.test(l)) await t.foldSettled(mark, 60000);
    const rows = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p })), n0), after = await facts(), dC = await pg.evaluate(f => window.__te.dims(f), C);
    console.log('§TE RT int=' + INT + ' F=' + F + ' listShown=' + shown + ' options=' + JSON.stringify(opts) + ' ' + (l || '(no line)') + ' rows=' + JSON.stringify(rows) + ' C=' + JSON.stringify(dC));
    t.assert('RT Change type of C to "Int 120" from the list → ONE GEOM_RETYPE row {parent C, typeRef Int}; C is 0.12 thick, 2.8 high; no other wall changed',
      shown && rows.length === 1 && rows[0].op_type === 'GEOM_RETYPE' && rows[0].p.parent === C && rows[0].p.typeRef === INT && Math.abs(dC.thin - 0.12) <= tolOf(dC.b) && Math.abs(dC.h - 2.8) <= T6 && [A, B, D, E].every(f => after.w[f].hash === before.w[f].hash),
      JSON.stringify({ rows, dC }));
    await PAR('RT retype C', incLine(mark));
    const u = await key('KeyZ'), au = await facts(); await PAR('RT Ctrl+Z', u);
    const y = await key('KeyY'), ay = await facts(); await PAR('RT Ctrl+Y', y);
    t.assert('RT Ctrl+Z restores C per fid (its Ext 250 solid), Ctrl+Y re-applies the change', au.w[C].hash === before.w[C].hash && ay.w[C].hash === after.w[C].hash, JSON.stringify({ u: au.w[C], y: ay.w[C] }));
  }

  // ═════ REF refusals (real gestures, 0 rows) ═════
  {
    const refuse = async (name, text, f) => {
      const ok = await sel(f != null ? f : B, f === A ? 3.4 : 3.4);
      const r = await edit('#dim-type', text, RE_T), lineOk = !!r.line && new RegExp('^§TYPE-REFUSE reason=' + name + ' ').test(r.line);
      console.log('§TE REF ' + name + ' selected=' + ok + ' typed="' + text + '" → ' + (r.line || '(no line)').slice(0, 300) + ' rows=' + r.rows.length);
      t.assert('REF ' + name + ' (typed "' + text + '" in the type field, 0 rows)', ok && lineOk && r.rows.length === 0, (r.line || '(no line)').slice(0, 220) + ' rows=' + r.rows.length);
      return r.line || '';
    };
    await refuse('type-param-not-editable', 'j=left');
    await refuse('layered-thickness', 't=0.3');
    await refuse('value-out-of-range', 'layer2=0');
    await refuse('value-unchanged', 'layer1=0.15');
    const oa = await refuse('opening-above-top', 'h=1.0', A);
    t.assert('REF opening-above-top names the instance that refuses (wall #' + A + ', the door\'s host)', new RegExp(' fid=' + A + ' ').test(oa), oa.slice(0, 200));
    // filling-outside-host through the type: the thinnest one layer edit can make the wall (layer1 → 0.001: Σ = 0.151) vs the door's own thickness
    const door = await pg.evaluate(d => window.__te.box(d), DOOR), dthin = door ? Math.min(door[3] - door[0], door[4] - door[1]) : null;
    if (dthin != null && dthin > 0.151 + 1e-3) { const l = await refuse('filling-outside-host', 'layer1=0.001', A); t.assert('REF filling-outside-host names wall #' + A, new RegExp(' fid=' + A + ' ').test(l), l.slice(0, 200)); }
    else console.log('§TE INCONCLUSIVE REF filling-outside-host — the door is ' + (dthin && dthin.toFixed(3)) + ' m thick: no single layer edit makes the 3-layer wall thinner than it (not counted)');
    // retype-class-mismatch: the list never offers a wall type for a door (the select is hidden for it); the refusal is the API's, on the door
    const okD = await selectSide(DOOR), listForDoor = await show('#dim-retype');
    const n0 = await pg.evaluate(() => window.__te.allLen()), mark = t.slog.length;
    const r = await pg.evaluate(async (d, k) => { const DP = await window.Bonsai.paramLib(); return DP.retype([d], k, {}); }, DOOR, KEY);
    const l = await waitLine(/^§TYPE-REFUSE /, mark, 10000), n1 = await pg.evaluate(() => window.__te.allLen());
    console.log('§TE REF retype-class-mismatch doorSelected=' + okD + ' listShownForDoor=' + listForDoor + ' → ' + (l || '(no line)').slice(0, 220) + ' rows=' + (n1 - n0));
    t.assert('REF retype-class-mismatch: the Change type list is not offered for a door, and retyping it to a wall type is refused, 0 rows', okD && !listForDoor && r && r.reason === 'retype-class-mismatch' && n1 === n0, (l || '').slice(0, 200));
  }

  // ═════ T4 export: types, relations, layer set + usages; IfcOpenShell; a fresh page re-opens it ═════
  {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'), f = path.join(OUT, 'T4_types' + (KEY_RED ? '_RED' : '') + '.ifc'); fs.writeFileSync(f, bytes);
    const tl = t.slog.filter(l => /§TYPE-IFC /.test(l)).pop() || '(no §TYPE-IFC line)';
    const r = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'ifc_types.py'), f], { encoding: 'utf8' });
    let j = null; try { j = JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { j = { error: (r.stderr || '').slice(0, 300) }; }
    console.log('§TE T4 file=' + f + ' bytes=' + bytes.length + ' ' + tl + ' | ifcopenshell ' + JSON.stringify(j));
    const ty = n => (j && j.wallTypes || []).find(x => x.name === n), ext = ty('Ext 250'), int = ty('Int 120');
    const nm = fs => fs.map(x => 'Wall ' + x).sort();
    t.assert('T4 the file has exactly 2 IfcWallType (Ext 250, Int 120), each IfcRelDefinesByType relating exactly its walls (Ext: A B D E, Int: C F)',
      !!j && !j.error && j.wallTypes.length === 2 && !!ext && !!int && JSON.stringify(ext.walls) === JSON.stringify(nm([A, B, D, E])) && JSON.stringify(int.walls) === JSON.stringify(nm([C, F])), JSON.stringify(j && j.wallTypes && j.wallTypes.map(x => [x.name, x.walls])));
    t.assert('T4 Ext 250 carries its IfcMaterialLayerSet (brick 0.15, insulation 0.05, block 0.1) and each of its walls an IfcMaterialLayerSetUsage of that set at offset −0.15 (centre line)',
      !!ext && JSON.stringify(ext.layers) === JSON.stringify([['brick', 0.15], ['insulation', 0.05], ['block', 0.1]]) && nm([A, B, D, E]).every(w => ext.usages[w] && ext.usages[w][0] === 'IfcMaterialLayerSetUsage' && Math.abs(ext.usages[w][1] + 0.15) <= 1e-9 && ext.usages[w][2] === true),
      JSON.stringify(ext && { layers: ext.layers, usages: ext.usages }));
    // the opened Duplex's seeded products already carry schema statements on main (105: PredefinedType '*', the §3 P4 export has the same 105) — counted, not ours
    console.log('§TE T4 ifcopenshell statements total=' + (j && j.statements) + ' onWhatSection4Writes=' + (j && j.statementsOurs) + ' onTheOpenedBuilding=' + (j && j.statementsOther) + ' (EXPRESS rules ' + (j && j.express_rules) + ')');
    t.assert('T4 IfcOpenShell: 0 schema statements on what §4 writes (the IfcWallTypes, IfcRelDefinesByType, layer sets / usages, IfcRelAssociatesMaterial, the drawn walls)', !!j && j.statementsOurs === 0 && j.walls >= 6, JSON.stringify(j && j.first));
    // a FRESH page, real Open ▸ local file: each wall's re-extracted bbox
    const br = pg.browser(), p2 = await br.newPage(); await p2.setViewport({ width: 1280, height: 860 });
    const e2s = []; p2.on('pageerror', e => e2s.push(String(e).slice(0, 200)));
    await p2.goto(pg.url().replace(/\?.*$/, ''), { waitUntil: 'load', timeout: 60000 });
    await p2.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }).catch(() => {});
    await p2.click('#b-open'); await p2.waitForSelector('#m-open-panel .mo-row[data-key="__local"]', { visible: true, timeout: 20000 });
    const [fc] = await Promise.all([p2.waitForFileChooser({ timeout: 20000 }), p2.click('#m-open-panel .mo-row[data-key="__local"]')]); await fc.accept([f]);
    await p2.waitForFunction('!!window.__dwBuf', { timeout: 180000, polling: 500 }).catch(() => {}); await sleep(3000);
    const dbb = await p2.evaluate(() => window.__dwBuf ? btoa(Array.from(new Uint8Array(window.__dwBuf), c => String.fromCharCode(c)).join('')) : null);
    await p2.close();
    if (!dbb) inc(t, 'T4 RE-OPEN', 'the fresh page did not open the file; errors=' + JSON.stringify(e2s.slice(0, 2)));
    else {
      const SQL = await initSqlJs(), db = new SQL.Database(Buffer.from(dbb, 'base64'));
      const q = s => { const r2 = db.exec(s); return r2.length ? r2[0].values : []; };
      const got = {}; q("SELECT m.element_name, b.minX,b.minY,b.minZ,b.maxX,b.maxY,b.maxZ FROM element_world_bbox b JOIN elements_meta m ON m.guid=b.guid WHERE m.ifc_class='IfcWall'").forEach(v => { got[v[0]] = { thin: Math.min(v[4] - v[1], v[5] - v[2]), h: v[6] - v[3] }; });
      db.close();
      const want = { [A]: [0.3, 3.4], [B]: [0.3, 3.4], [D]: [0.3, 3.4], [E]: [0.3, 2.6], [C]: [0.12, 2.8], [F]: [0.12, 2.8] };
      const bad = Object.keys(want).filter(k => { const g = got['Wall ' + k]; return !g || Math.abs(g.thin - want[k][0]) > 1e-4 || Math.abs(g.h - want[k][1]) > 1e-4; });
      console.log('§TE T4 re-opened ' + JSON.stringify(Object.keys(want).map(k => [k, got['Wall ' + k]])));
      t.assert('T4 RE-OPEN a fresh page re-extracts each wall at its effective thickness / height (Ext 0.30 × 3.4, E 2.6, Int 0.12 × 2.8; ≤1e-4)', bad.length === 0, 'bad=' + JSON.stringify(bad));
    }
  }

  // ═════ T6 cost of ONE type edit at N instances ═════
  for (const N of NS) {
    const y0 = gy + 60 + (N === 10 ? 0 : N === 100 ? 20 : 120);
    let key = null, first = null, fids = [];
    if (N <= 20) {   // drawn with the real tool: a new type, then N line walls
      await wallTool(true);
      await pg.select('#dim-wall-type', 'new'); await sleep(200);
      await typeIn('#dim-wall-tname', 'N' + N); await typeIn('#dim-wall-layers', ''); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3'); await setMode('line');
      for (let i = 0; i < N; i++) {
        const g = await drawGesture([[gx + 1, y0 + i * 1.2], [gx + 3, y0 + i * 1.2]]);
        if (i === 0) key = (g.rows.find(r => r.op_type === 'GEOM_TYPE') || {}).id;
        const w = g.rows.find(r => r.op_type === 'GEOM_WALL'); if (w) fids.push(w.id);
      }
      await wallTool(false);
    } else {          // N rows of the tool's own shape (wall_geom.js chain + typeRef) + the type row, committed in ONE gesture (setup, stated)
      const smark = t.slog.length;
      const r = await pg.evaluate(async (N, x0, y0) => {
        const O = window.Bonsai.oplog, WG = await window.Bonsai.wallGeom(), db = await O._ensureDb(), mr = db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'), next = Number(mr[0].values[0][0]) + 1, key = next + N, ops = [];
        for (let i = 0; i < N; i++) { const c = WG.chain([[x0 + (i % 50) * 2.5, y0 + Math.floor(i / 50) * 1.2], [x0 + (i % 50) * 2.5 + 1.5, y0 + Math.floor(i / 50) * 1.2]], { thickness: 0.2, height: 3 }); const P = c.rows[0]; delete P.thickness; delete P.height; P.typeRef = key; ops.push({ op_type: 'GEOM_WALL', params: P }); }
        ops.push({ op_type: 'GEOM_TYPE', params: { key, cls: 'IfcWallType', kind: 'drawn', name: 'N' + N, params: { thickness: 0.2, height: 3 }, source: { typed: true } } });
        const t0 = performance.now(), res = await O.commitGesture(ops); return { key: res.ids[res.ids.length - 1], expect: key, fids: res.ids.slice(0, N), ms: performance.now() - t0 };
      }, N, gx + 1, y0);
      key = r.key; fids = r.fids; console.log('§TE T6 N=' + N + ' setup gesture rows=' + (N + 1) + ' key=' + r.key + ' (expected ' + r.expect + ') ms=' + Math.round(r.ms));
      await t.foldSettled(smark, 300000); await sleep(1500);
    }
    first = fids[0];
    const fp = await pg.evaluate(f => window.__te.box(f), first);
    if (!fp || key == null) { inc(t, 'T6 N=' + N, 'setup failed key=' + key + ' first=' + first); continue; }
    const okSel = await selectAt(first, (fp[0] + fp[3]) / 2, (fp[1] + fp[4]) / 2, 3);
    const e = await edit('#dim-type', 't=0.25', RE_T);
    const dims = await pg.evaluate(f => window.__te.many(f), fids), moved = fids.filter(f => dims[f] && Math.abs(dims[f].thin - 0.25) <= tolOf(dims[f].b)).length;
    const m = (e.line || '').match(/ n=(\d+) follow=(\d+) ms=(\d+) checkMs=(\d+)/);
    console.log('§TE T6 N=' + N + ' selected=' + okSel + ' ' + (e.line || '(no line)') + ' | fold ' + ((e.step.line || e.step.fb || '').replace(/^.*§FOLD-INCR /, '')) + ' | moved=' + moved + '/' + N);
    console.log('§TYPE-EDIT-COST n=' + N + ' ms=' + (m ? m[3] : 'n/a') + ' checkMs=' + (m ? m[4] : 'n/a') + ' rows=' + e.rows.length + ' fold=' + (((e.step.line || '').match(/ ms=(\d+)/) || [])[1] || 'n/a'));
    t.assert('T6 N=' + N + ' one type edit (t=0.25) = ONE row and every one of the ' + N + ' instances is 0.25 thick (ms recorded, not asserted)', okSel && e.rows.length === 1 && moved === N, 'rows=' + e.rows.length + ' moved=' + moved + ' line=' + (e.line || '').slice(0, 160));
    if (N <= 100) await PAR('T6 N=' + N, e.step);
    else console.log('§TE T6 N=' + N + ' PAR not run (a cold replay of ' + N + ' walls is the reference the smaller N already checked)');
  }
  t.slog.filter(l => /^§TYPE/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 300)));
}, { protocolTimeout: 2400000 });
