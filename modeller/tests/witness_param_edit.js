#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-PARAM-EDIT (prompts/SPEC_DESIGNER_PARITY.md §3 GEOM_PARAM). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a placed wall's height cannot change: op rows are immutable and GEOM_SCALE on a solid is a no-op". The dimension field (#dim-param,
 * Enter) is driven through the real page: a real click selects the drawn wall, real keys type "h=3.2". Every claim is a number read off app state
 * (op rows, mesh AABBs, per-fid position hashes, a raycast through the hole, the exported file re-read), never pixels. A claim that judged nothing
 * prints INCONCLUSIVE (= not passed). Setup (Duplex, clear ground east of the building): wall A and wall B drawn with the Wall tool (t 0.2, h 3),
 * a Duplex door copied into A with Copy into wall (its cut carries void.through = host, spec §1).
 *   P1-RED  (control, both builds) the nearest existing row, GEOM_SCALE z×1.0667 on A, leaves A's height at 3 (bonsai_kernel_worker.js GEOM_SCALE
 *           is a no-op on a worker solid): so a height change needs a row of its own
 *   P1   h=3.2 on A: ONE GEOM_PARAM row {parent A, path height, value 3.2}; A's zmax − zmin = 3.2 (≤1e-6); the door's per-fid hash unchanged;
 *        a thickness ray through the hole centre passes A; the Properties panel shows "3.2 · override #row"
 *   P2   t=0.3 on A (the wall with the door): A's thin extent = 0.3 (≤1e-6); the hole still goes through (ray from outside the NEW faces);
 *        the door hash unchanged and it sticks out no further than before; §PARAM-THROUGH names the cut
 *   P3   Ctrl+Z → A per-fid identical to after P1; Ctrl+Z → identical to before P1 (height 3); Ctrl+Y → after P1; Ctrl+Y → after P2
 *   P4   export: the file's IfcWall "Wall <A>" has IfcExtrudedAreaSolid Depth 3.2 and a 0.3 profile; its opening spans ≥ 0.3; re-opened in a FRESH
 *        page through the real Open ▸ local file, the re-extracted wall bbox is 3.2 high and 0.3 thick (≤1e-4)
 *   P5   every §3 refusal from a real gesture, 0 rows written: path-not-editable, target-crafted, value-out-of-range (h=0, t=-0.1),
 *        opening-above-top, thickness-fixed-cut (wall B cut with the Cut tool: a fixed box), layered-thickness (a wall drawn with a NEW layered
 *        type from the Wall tool's type list, §4; before §4 no gesture reaches it: printed INCONCLUSIVE, not tallied),
 *        and the refusals this build names besides: base-z-with-openings, filling-outside-host, value-unchanged
 *   PAR  after every committing step above, the incremental scene equals a COLD full replay (worker cache dropped) per fid — and the step
 *        folded incrementally (§FOLD-INCR … worker=1). RED control PARAM_KEY_RED=1 (the worker ignores the ':p' key suffix) MUST fail P1's PAR.
 *   DEL  Delete A (the real button): A, its door, its hole and its GEOM_PARAM rows go as ONE history step (§DELETE-HOST); parity; Ctrl+Z restores
 *        A at 3.2 / 0.3 with the door in its hole; parity
 *   cost: one §PARAM commit ms= touched= line per edit (printed in §PE-COST)
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_param_edit.js > log 2>&1      (PARAM_KEY_RED=1 for the red control)
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const ROOT = path.join(__dirname, '..', '..'), NM = path.join(os.homedir(), 'bim-compiler', 'node_modules');
const initSqlJs = require(path.join(NM, 'sql.js'));
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'param');
const RED = !!process.env.PARAM_KEY_RED;
const T6 = 1e-6;
const inc = (t, name, why) => { console.log('§PE INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-PARAM-EDIT', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  await pg.evaluate(() => {
    window.__pe = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return true; },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return p.count + ':' + h; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), p: o.parameters })); },
      len() { return window.Bonsai.oplog.length; },
      allLen() { return window.Bonsai.oplog._allGeom().length; },
      // a ray across the wall's thin axis through (x,y,z): 'open' when it meets nothing of the wall's mesh
      ray(fid, x, y, z) { const m = this.mesh(fid); if (!m) return 'nomesh'; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0); m.updateMatrixWorld(true);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length ? 'solid' : 'open'; },
      // the COLD-cache parity oracle (W-FOLD-INCR-PARITY's): per fid vertex count + position hash + AABB + visible + colour, incremental vs a full replay
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0, m.material && m.material.color ? m.material.color.getHex() : -1].join(',');
        out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
    };
  });
  if (RED) await pg.evaluate(() => { window.__paramKeyDrop = true; });
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__pe.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(220); };
  const costs = [];
  const PAR = async (name, step) => {
    const inc = step && step.line ? step.line : null;
    const r = await pg.evaluate(() => window.__pe.parity());
    console.log('§PE PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + (inc || 'no §FOLD-INCR line'));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ');
    if (step) {
      if (!inc) { console.log('  ⚠ PAR-INCR ' + name + ' INCONCLUSIVE: ' + (step.fb || 'no incremental fold line')); t.assert('PAR-INCR ' + name + ' INCONCLUSIVE', false, step.fb || 'no §FOLD-INCR line'); }
      else if (/ touched=0 /.test(inc)) t.assert('PAR-INCR ' + name + ' INCONCLUSIVE (touched=0)', false, inc);
      else t.assert('PAR-INCR ' + name + ' the step folded incrementally on the worker path', / worker=1 /.test(inc), inc.replace(/^.*§FOLD-INCR /, ''));
    }
    return r;
  };
  // one typed edit through the real field: the selection must be `fid` (a real click selected it), then type + Enter
  const edit = async (text) => {
    const n0 = await pg.evaluate(() => window.__pe.allLen()), mark = t.slog.length;
    await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§PARAM commit |^§PARAM-REFUSE /, mark, 60000);
    if (l && /^§PARAM commit /.test(l)) { await t.foldSettled(mark, 60000); costs.push(l); }
    await blur();
    const rows = await pg.evaluate(n => { const O = window.Bonsai.oplog; return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p })); }, n0);
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb = t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null;
    return { line: l, rows, step: { line: fi, fb }, mark };
  };
  const key = async (k) => { await blur(); const mark = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control');
    await waitLine(/§OPLOG (undo|redo|setUndone)/, mark, 30000); await t.foldSettled(mark, 60000);
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb = t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null; return { line: fi, fb }; };
  // select by a real click on the element's top face (plan view), re-verified: the pixel's first hit is that element
  const selectAt = async (fid, x, y, z) => {
    await pg.evaluate((a, b) => window.__pe.plan(a, b, 12), x, y);
    const p = await pg.evaluate((a, b, c) => window.__pe.px(a, b, c), x, y, z);
    const hit = await pg.evaluate((q) => { const cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((q[0] - cv.left) / cv.width * 2 - 1, -((q[1] - cv.top) / cv.height) * 2 + 1), window.A.camera);
      const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0]; return h ? h.object.userData.featureId : null; }, p);
    await pg.mouse.click(p[0], p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const sel = await pg.evaluate(() => window.Bonsai._selId);
    if (sel !== fid) console.log('§PE select want=' + fid + ' firstHit=' + hit + ' selected=' + sel);
    await pg.evaluate((a, b) => window.__pe.plan(a, b, 12), x, y);
    return sel === fid;
  };

  // select a filling by a real click on its face seen THROUGH its hole: the camera level with its centre, looking across the wall's thin axis
  const selectSide = async (fid) => {
    const r = await pg.evaluate((f) => { const b = window.__pe.box(f); if (!b) return null; const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], thinX = (b[3] - b[0]) < (b[4] - b[1]);
      const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 0, 1); cam.position.set(thinX ? c[0] - 5 : c[0], thinX ? c[1] : c[1] - 5, c[2]); ctl.target.set(c[0], c[1], c[2]); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender();
      const p = window.__pe.px(c[0], c[1], c[2]), cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((p[0] - cv.left) / cv.width * 2 - 1, -((p[1] - cv.top) / cv.height) * 2 + 1), cam);
      const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0]; return { p, first: h ? h.object.userData.featureId : null }; }, fid);
    if (!r) return false;
    await pg.mouse.click(r.p[0], r.p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const sel = await pg.evaluate(() => window.Bonsai._selId);
    console.log('§PE select-side want=' + fid + ' firstHit=' + r.first + ' selected=' + sel);
    return sel === fid;
  };

  // ═════ setup: Duplex, two drawn walls, a door copied into wall A ═════
  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0);
  const hasField = await pg.evaluate(() => !!document.getElementById('dim-param'));
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 4), Math.floor(all.min.y)]; });
  const src = await pg.evaluate(() => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => { const fo = byId.get(o.parameters.slide.fillingFid); return fo && fo.parameters.ifc_class === 'IfcDoor' ? { fid: fo.id, cut: o.id } : null; }).filter(Boolean).sort((a, b) => a.fid - b.fid);
    return c[0] || null;
  });
  console.log('§PE page dimParam=' + hasField + ' clear ground at ' + gx + ',' + gy + ' source door=' + JSON.stringify(src) + (RED ? ' RED-CONTROL(PARAM_KEY_RED: the worker ignores the :p key suffix)' : ''));
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 30000);
  await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
  for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'line'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  await pg.evaluate((x, y) => window.__pe.plan(x + 4, y + 4, 18), gx, gy);
  const draw = async (a, b) => { const n0 = await pg.evaluate(() => window.__pe.len()), mark = t.slog.length; await click(a[0], a[1]); await click(b[0], b[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, mark, 30000); if (l && /commit/.test(l)) await t.foldSettled(mark, 60000);
    return (await pg.evaluate(n => window.__pe.rows(n), n0)).find(r => r.op_type === 'GEOM_WALL') || null; };
  const wA = await draw([gx + 1, gy + 2], [gx + 8, gy + 2]), wB = await draw([gx + 1, gy + 7], [gx + 8, gy + 7]);
  await t.clickSel('#b-wall'); await sleep(200);
  if (!wA || !wB || !src) { inc(t, 'SETUP', 'wallA=' + (wA && wA.id) + ' wallB=' + (wB && wB.id) + ' door=' + JSON.stringify(src)); return; }
  const A = wA.id, B = wB.id;
  // the door into A (Copy into wall: select the source door, arm, click A's middle)
  const mid = [gx + 4.5, gy + 2];
  await pg.evaluate(f => window.__e2e.framePickable(f), src.fid); await t.clickOn(src.fid); await sleep(400); await t.flySettle();
  await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await pg.evaluate((x, y) => window.__pe.plan(x, y, 12), mid[0], mid[1]);
  let D = null, CUT = null;
  { const n0 = await pg.evaluate(() => window.__pe.len()), mark = t.slog.length, p = await pg.evaluate((x, y) => window.__pe.px(x, y, 3), mid[0], mid[1]);
    await pg.mouse.click(p[0], p[1]); const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, mark, 30000); if (il && /commit/.test(il)) await t.foldSettled(mark, 60000);
    const added = await pg.evaluate(n => window.__pe.rows(n), n0), ins = added.find(o => o.op_type === 'GEOM_INSERT'), cut = added.find(o => o.op_type === 'GEOM_CUT');
    console.log('§PE setup wallA=' + A + ' wallB=' + B + ' door ' + (il || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(added.map(o => o.op_type)));
    if (ins && cut) { D = ins.id; CUT = { id: cut.id, v: cut.p.void }; } }
  if (D == null) { inc(t, 'SETUP', 'the door was not copied into wall A'); return; }
  await pg.keyboard.press('Escape'); await sleep(200);
  const holeC = [(CUT.v.c1[0] + CUT.v.c2[0]) / 2, (CUT.v.c1[1] + CUT.v.c2[1]) / 2, (CUT.v.c1[2] + CUT.v.c2[2]) / 2];
  const facts = () => pg.evaluate((a, d, c) => { const b = window.__pe.box(a), db = window.__pe.box(d); return { box: b, h: b ? b[5] - b[2] : null, thin: b ? Math.min(b[3] - b[0], b[4] - b[1]) : null, hashA: window.__pe.hash(a), hashD: window.__pe.hash(d), doorBox: db, ray: window.__pe.ray(a, c[0], c[1], c[2]) }; }, A, D, holeC);
  const f0 = await facts();
  console.log('§PE baseline A=' + JSON.stringify(f0));
  t.assert('SETUP wall A is 3 high, 0.2 thick, its door hole is open', Math.abs(f0.h - 3) <= T6 && Math.abs(f0.thin - 0.2) <= T6 && f0.ray === 'open', JSON.stringify({ h: f0.h, thin: f0.thin, ray: f0.ray }));
  const pro = (fa) => { if (!fa.box || !fa.doorBox) return null; const k = (fa.box[3] - fa.box[0]) < (fa.box[4] - fa.box[1]) ? 0 : 1; return Math.max(0, fa.box[k] - fa.doorBox[k]) + Math.max(0, fa.doorBox[3 + k] - fa.box[3 + k]); };

  // ═════ P1-RED (control): the existing row (GEOM_SCALE) on a drawn wall changes nothing ═════
  {
    const shown = await pg.evaluate(() => { const e = document.getElementById('dim-scale'); return e && getComputedStyle(e).display !== 'none'; });
    const mark = t.slog.length;
    const r = await pg.evaluate(async (a) => { const O = window.Bonsai.oplog; const c = await O.commit({ op_type: 'GEOM_SCALE', parameters: { parent: a, fx: 1, fy: 1, fz: 1.0667 } }, {}); return c.id; }, A);
    await t.foldSettled(mark, 60000); const fs1 = await facts();
    await pg.evaluate(async (id) => { await window.Bonsai.oplog.setUndone([id], true); }, r); await t.foldSettled(t.slog.length - 1, 60000); await sleep(300);
    console.log('§PE P1-RED GEOM_SCALE z×1.0667 row=' + r + ' height ' + f0.h + ' → ' + fs1.h + ' (undone after); #dim-scale offered for a drawn wall=' + shown);
    t.assert('P1-RED the existing GEOM_SCALE (z×1.0667) leaves the drawn wall 3 high: a height change needs its own row', Math.abs(fs1.h - 3) <= T6, 'h=' + fs1.h);
  }
  if (!hasField) {
    ['P1', 'P2', 'P3', 'P4', 'P5', 'DEL'].forEach(k => inc(t, k, 'no #dim-param on this page (main before §3)'));
    return;
  }

  // ═════ P1 h=3.2 ═════
  const selA = await selectAt(A, gx + 2, gy + 2, 3);
  const fieldShown = await pg.evaluate(() => getComputedStyle(document.getElementById('dim-param')).display !== 'none');
  await waitLine(/§PROPS fid=\d+ .* params=/, 0, 15000);
  const pp0 = await pg.evaluate(() => Array.from(document.querySelectorAll('#pp-panel [data-pp-param]')).map(e => e.getAttribute('data-pp-param') + '=' + e.querySelector('b').textContent));
  console.log('§PE P1 selectedA=' + selA + ' fieldShown=' + fieldShown + ' panel=' + JSON.stringify(pp0));
  const e1 = await edit('h=3.2'), f1 = await facts();
  const r1 = e1.rows.filter(r => r.op_type === 'GEOM_PARAM');
  const pp1 = await pg.evaluate(() => Array.from(document.querySelectorAll('#pp-panel [data-pp-param]')).map(e => e.getAttribute('data-pp-param') + '=' + e.querySelector('b').textContent));
  console.log('§PE P1 ' + (e1.line || '(no line)') + ' rows=' + JSON.stringify(e1.rows) + ' after=' + JSON.stringify({ h: f1.h, thin: f1.thin, ray: f1.ray, hashD: f1.hashD }) + ' panel=' + JSON.stringify(pp1));
  t.assert('P1 h=3.2 → ONE GEOM_PARAM row {parent A, height, 3.2}; A is 3.2 high (≤1e-6); the door hash is unchanged; the hole ray passes',
    selA && e1.rows.length === 1 && r1.length === 1 && String(r1[0].p.parent) === String(A) && r1[0].p.path === 'height' && r1[0].p.value === 3.2 && Math.abs(f1.h - 3.2) <= T6 && f1.hashD === f0.hashD && f1.ray === 'open',
    'rows=' + e1.rows.length + ' h=' + f1.h + ' doorHash ' + f0.hashD + '→' + f1.hashD + ' ray=' + f1.ray);
  t.assert('P1 PANEL the Properties panel lists Height with its source (row before, override after)', pp0.some(x => /^height=3 · row$/.test(x)) && r1.length === 1 && pp1.some(x => x === 'height=3.2 · override #' + r1[0].id), JSON.stringify({ pp0, pp1 }));
  await PAR('P1 h=3.2', e1.step);

  // ═════ P2 t=0.3 on the wall with the door ═════
  await selectAt(A, gx + 2, gy + 2, 3.2);
  const e2 = await edit('t=0.3'), f2 = await facts();
  const r2 = e2.rows.filter(r => r.op_type === 'GEOM_PARAM');
  const thr = t.slog.slice(e2.mark).filter(l => /§PARAM-THROUGH cut=/.test(l));
  // the ray from outside the NEW faces through the hole centre (ray() starts 1 m outside the mesh's current AABB)
  console.log('§PE P2 ' + (e2.line || '(no line)') + ' after=' + JSON.stringify({ h: f2.h, thin: f2.thin, ray: f2.ray, hashD: f2.hashD, protrudeBefore: pro(f1), protrudeAfter: pro(f2) }) + ' through=' + JSON.stringify(thr.slice(-1)));
  t.assert('P2 t=0.3 on the wall with the door → ONE row; A is 0.3 thick (≤1e-6); the hole still goes through (ray at the new faces); the door hash unchanged, it sticks out no further',
    r2.length === 1 && e2.rows.length === 1 && Math.abs(f2.thin - 0.3) <= T6 && f2.ray === 'open' && f2.hashD === f0.hashD && pro(f2) <= pro(f1) + T6 && Math.abs(f2.h - 3.2) <= T6,
    'rows=' + e2.rows.length + ' thin=' + f2.thin + ' ray=' + f2.ray + ' door ' + f0.hashD + '→' + f2.hashD + ' protrude ' + pro(f1) + '→' + pro(f2));
  t.assert('P2 THROUGH the fold widened the door\'s hole to the wall\'s current thickness (§PARAM-THROUGH names cut #' + CUT.id + ')', thr.some(l => new RegExp('cut=' + CUT.id + ' ').test(l)), thr.slice(-1).join(''));
  await PAR('P2 t=0.3', e2.step);

  // ═════ P3 undo / redo ═════
  const u1 = await key('KeyZ'), fu1 = await facts();
  await PAR('P3 Ctrl+Z (thickness)', u1);
  const u2 = await key('KeyZ'), fu2 = await facts();
  await PAR('P3 Ctrl+Z (height)', u2);
  const y1 = await key('KeyY'), fy1 = await facts();
  await PAR('P3 Ctrl+Y (height)', y1);
  const y2 = await key('KeyY'), fy2 = await facts();
  await PAR('P3 Ctrl+Y (thickness)', y2);
  console.log('§PE P3 hashA base=' + f0.hashA + ' P1=' + f1.hashA + ' P2=' + f2.hashA + ' | undo1=' + fu1.hashA + ' undo2=' + fu2.hashA + ' redo1=' + fy1.hashA + ' redo2=' + fy2.hashA + ' heights ' + [fu1.h, fu2.h, fy1.h, fy2.h].join(','));
  t.assert('P3 Ctrl+Z → after-P1 then before-P1 (3.0), Ctrl+Y → after-P1 (3.2) then after-P2, per-fid hash identical each time',
    fu1.hashA === f1.hashA && fu2.hashA === f0.hashA && Math.abs(fu2.h - 3) <= T6 && fy1.hashA === f1.hashA && fy2.hashA === f2.hashA && fu2.hashD === f0.hashD && fy2.hashD === f0.hashD,
    JSON.stringify({ base: f0.hashA, p1: f1.hashA, p2: f2.hashA, u1: fu1.hashA, u2: fu2.hashA, y1: fy1.hashA, y2: fy2.hashA }));

  // ═════ P4 export carries 3.2 / 0.3; a fresh page re-opens it ═════
  {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'), f = path.join(OUT, 'P4_param_wall' + (RED ? '_RED' : '') + '.ifc'); fs.writeFileSync(f, bytes);
    const txt = bytes.toString('latin1'), lines = new Map(); txt.split(/;\s*\n/).forEach(s => { const m = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*\((.*)\)\s*$/s.exec(s); if (m) lines.set(+m[1], { t: m[2], a: m[3] }); });
    const refs = s => (s.match(/#\d+/g) || []).map(x => +x.slice(1));
    const wall = [...lines].find(([, l]) => l.t === 'IFCWALL' && l.a.indexOf("'Wall " + A + "'") >= 0);
    let depth = null, profThin = null, openThin = null;
    if (wall) {
      const pds = refs(wall[1].a).map(r => lines.get(r)).find(x => x && x.t === 'IFCPRODUCTDEFINITIONSHAPE');
      (pds ? refs(pds.a) : []).forEach(r => { const rep = lines.get(r); if (!rep || rep.t !== 'IFCSHAPEREPRESENTATION') return; refs(rep.a).forEach(sid => { const s = lines.get(sid); if (!s || s.t !== 'IFCEXTRUDEDAREASOLID') return;
        depth = +s.a.split(',').pop().trim(); const pr = lines.get(refs(s.a)[0]), pl = pr && lines.get(refs(pr.a)[0]);
        if (pl && pl.t === 'IFCPOLYLINE') { const pts = refs(pl.a).map(i => lines.get(i)).filter(Boolean).map(p => p.a.replace(/[()]/g, '').split(',').map(Number)); const ys = pts.map(p => p[1]), xs = pts.map(p => p[0]); profThin = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); } }); });
    }
    // the opening of cut #CUT: IfcOpeningElement 'Opening <CUT>' → its rectangle profile's thin side
    const op = [...lines].find(([, l]) => l.t === 'IFCOPENINGELEMENT' && l.a.indexOf("'Opening " + CUT.id + "'") >= 0);
    if (op) { const pds = refs(op[1].a).map(r => lines.get(r)).find(x => x && x.t === 'IFCPRODUCTDEFINITIONSHAPE');
      (pds ? refs(pds.a) : []).forEach(r => { const rep = lines.get(r); if (!rep) return; refs(rep.a).forEach(sid => { const s = lines.get(sid); if (!s || s.t !== 'IFCEXTRUDEDAREASOLID') return; const pr = lines.get(refs(s.a)[0]); if (pr && pr.t === 'IFCRECTANGLEPROFILEDEF') { const n = pr.a.split(',').slice(-2).map(Number); openThin = Math.min(n[0], n[1]); } }); }); }
    console.log('§PE P4 file=' + f + ' bytes=' + bytes.length + ' wall=' + (wall && wall[0]) + ' Depth=' + depth + ' profileThin=' + profThin + ' opening=' + (op && op[0]) + ' openingThin=' + openThin);
    t.assert('P4 FILE IfcWall "Wall ' + A + '" is written at Depth 3.2 with a 0.3 profile; its opening spans ≥ 0.3', depth != null && Math.abs(depth - 3.2) <= 1e-9 && profThin != null && Math.abs(profThin - 0.3) <= 1e-9 && openThin != null && openThin >= 0.3 - 1e-9,
      'Depth=' + depth + ' profileThin=' + profThin + ' openingThin=' + openThin);
    // a FRESH page, real Open ▸ local file
    const br = pg.browser(), p2 = await br.newPage(); await p2.setViewport({ width: 1280, height: 860 });
    const e2s = []; p2.on('pageerror', e => e2s.push(String(e).slice(0, 200)));
    await p2.goto(pg.url().replace(/\?.*$/, ''), { waitUntil: 'load', timeout: 60000 });
    await p2.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }).catch(() => {});
    await p2.click('#b-open'); await p2.waitForSelector('#m-open-panel .mo-row[data-key="__local"]', { visible: true, timeout: 20000 });
    const [fc] = await Promise.all([p2.waitForFileChooser({ timeout: 20000 }), p2.click('#m-open-panel .mo-row[data-key="__local"]')]); await fc.accept([f]);
    await p2.waitForFunction('!!window.__dwBuf', { timeout: 180000, polling: 500 }).catch(() => {}); await sleep(3000);
    const dbb = await p2.evaluate(() => window.__dwBuf ? btoa(Array.from(new Uint8Array(window.__dwBuf), c => String.fromCharCode(c)).join('')) : null);
    await p2.close();
    if (!dbb) inc(t, 'P4 RE-OPEN', 'the fresh page did not open the file; errors=' + JSON.stringify(e2s.slice(0, 2)));
    else {
      const SQL = await initSqlJs(), db = new SQL.Database(Buffer.from(dbb, 'base64'));
      const q = s => { const r = db.exec(s); return r.length ? r[0].values : []; };
      const bb = q("SELECT b.minX,b.minY,b.minZ,b.maxX,b.maxY,b.maxZ FROM element_world_bbox b JOIN elements_meta m ON m.guid=b.guid WHERE m.ifc_class='IfcWall' AND m.element_name='Wall " + A + "'")[0] || null;
      db.close();
      const h = bb ? bb[5] - bb[2] : null, th = bb ? Math.min(bb[3] - bb[0], bb[4] - bb[1]) : null;
      console.log('§PE P4 re-opened wall bbox=' + JSON.stringify(bb) + ' height=' + h + ' thickness=' + th);
      t.assert('P4 RE-OPEN the fresh page re-extracts wall ' + A + ' 3.2 high and 0.3 thick (≤1e-4)', h != null && Math.abs(h - 3.2) <= 1e-4 && Math.abs(th - 0.3) <= 1e-4, 'h=' + h + ' t=' + th);
    }
  }

  // ═════ P5 refusals (real gestures, 0 rows) ═════
  const refuse = async (name, fid, at, text) => {
    const ok = at ? await selectAt(fid, at[0], at[1], at[2]) : await selectSide(fid);
    const r = await edit(text), lineOk = !!r.line && new RegExp('^§PARAM-REFUSE reason=' + name + ' ').test(r.line);
    console.log('§PE P5 ' + name + ' selected=' + ok + ' typed="' + text + '" → ' + (r.line || '(no line)').slice(0, 260) + ' rows=' + r.rows.length);
    t.assert('P5 REFUSE ' + name + ' (typed "' + text + '" on #' + fid + ', 0 rows written)', ok && lineOk && r.rows.length === 0, (r.line || '(no line)').slice(0, 200) + ' rows=' + r.rows.length);
  };
  const atA = [gx + 2, gy + 2, 3.2];
  await refuse('path-not-editable', A, atA, 'pitch=30');
  await refuse('target-crafted', D, null, 'd=0.3');   // the door itself (a crafted GEOM_INSERT): depth is not a family parameter (SPEC_PARAMETRIC_FAMILY §0.1; w= / h= flex it since then)
  await refuse('value-out-of-range', A, atA, 'h=0');
  await refuse('value-out-of-range', A, atA, 't=-0.1');
  await refuse('opening-above-top', A, atA, 'h=1.5');
  await refuse('base-z-with-openings', A, atA, 'z=0.5');
  await refuse('filling-outside-host', A, atA, 't=0.02');
  await refuse('value-unchanged', A, atA, 'h=3.2');
  { // the Opening tool's hole goes through its host whatever its thickness (prompts/SPEC_REVIT_LENS.md §10.3): t=0.3 is allowed and the hole is still open right through. Read with rays, not from the row
    await selectAt(B, gx + 4.5, gy + 7, 3);
    const mark = t.slog.length, n0 = await pg.evaluate(() => window.__pe.len());
    await t.cutOpening(); await waitLine(/§OPLOG commit rowId=\d+ op=GEOM_CUT/, mark, 30000); await t.foldSettled(mark, 60000);
    const cut = (await pg.evaluate(n => window.__pe.rows(n), n0)).filter(o => o.op_type === 'GEOM_CUT').pop(), v = cut && cut.p.void;
    // rays across the wall (it runs along x) at the middle of the hole, and beside it: [hits in the hole, hits beside it, the wall's depth]
    const across = () => pg.evaluate((fid, v) => { const m = window.Bonsai.meshFor(fid), T = window.THREE; m.updateMatrixWorld(true); const b = new T.Box3().setFromObject(m), z = (v.c1[2] + v.c2[2]) / 2;
      const n = x => new T.Raycaster(new T.Vector3(x, b.min.y - 1, z), new T.Vector3(0, 1, 0), 0, 5).intersectObject(m, false).length; return [n((v.c1[0] + v.c2[0]) / 2), n(v.c1[0] - 0.2), +(b.max.y - b.min.y).toFixed(3)]; }, B, v);
    const h0 = v ? await across() : null, m2 = t.slog.length; await selectAt(B, gx + 1.5, gy + 7, 3); const r = await edit('t=0.3'); await t.foldSettled(m2, 60000); const h1 = v ? await across() : null;
    console.log('§PE P5 opening through=' + (v && v.through) + ' before=' + JSON.stringify(h0) + ' after t=0.3 ' + JSON.stringify(h1) + ' rows=' + r.rows.length);
    t.assert('P5 ALLOW thickness of a wall with the Opening tool\'s hole (typed "t=0.3"; the hole stays open right through)', !!h1 && r.rows.length === 1 && h0[0] === 0 && h0[1] > 0 && h0[2] === 0.2 && h1[0] === 0 && h1[1] > 0 && h1[2] === 0.3, JSON.stringify([h0, h1]) + ' rows=' + r.rows.length);
    // thickness-fixed-cut: a hole made as a fixed box (logs of before, a drawn wall at an angle): the row is written straight into the log, no button makes it in this wall
    const m3 = t.slog.length; await pg.evaluate((fid, v) => window.Bonsai.oplog.commit({ op_type: 'GEOM_CUT', parameters: { parent: fid, void: { c1: [v.c1[0] - 1.2, v.c1[1], v.c1[2]], c2: [v.c1[0] - 0.6, v.c2[1], v.c2[2]] } } }, {}), B, v); await t.foldSettled(m3, 60000);
    await refuse('thickness-fixed-cut', B, [gx + 1.5, gy + 7, 3], 't=0.25');
  }
  // layered-thickness (reachable since §4 types): a wall drawn with a NEW layered type (the Wall tool's type list), then t=0.3 on it → refused.
  // Before §4 there is no type list: printed INCONCLUSIVE and not tallied (a claim that judges nothing is never PASS)
  {
    const wmark = t.slog.length;
    await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, wmark, 30000); await sleep(600);
    const typeUI = await pg.evaluate(() => !!document.getElementById('dim-wall-type'));
    if (!typeUI) { await t.clickSel('#b-wall'); await sleep(200); console.log('§PE INCONCLUSIVE P5 REFUSE layered-thickness — no wall type list on this page (before §4 types): unreachable by any gesture (not counted)'); }
    else {
      await pg.select('#dim-wall-type', 'new'); await sleep(200);
      // the refusals above leave error toasts (7 s) over the bottom-left field row: a click on a field would land on a toast (measured: the name never typed)
      await pg.waitForFunction(() => !document.querySelector('#toast-stack .toast'), { timeout: 12000 }).catch(() => {});
      await typeIn('#dim-wall-tname', 'Layered 200'); await typeIn('#dim-wall-layers', '0.1, 0.1'); await typeIn('#dim-wall-h', '3');
      for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'line'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
      await pg.evaluate((x, y) => window.__pe.plan(x + 4, y + 12, 18), gx, gy);
      const wL = await draw([gx + 1, gy + 12], [gx + 8, gy + 12]);
      await t.clickSel('#b-wall'); await sleep(200);
      console.log('§PE P5 layered wall ' + JSON.stringify(wL && { id: wL.id, typeRef: wL.p.typeRef, t: wL.p.thickness }) + ' app: ' + JSON.stringify(t.slog.slice(wmark).filter(l => /^§WALL|^§TYPE/.test(l)).slice(-6)));
      if (!wL) inc(t, 'P5 REFUSE layered-thickness', 'the layered wall was not drawn');
      else await refuse('layered-thickness', wL.id, [gx + 4, gy + 12, 3], 't=0.3');
    }
  }

  // ═════ DEL: delete A (the real Delete button), then Ctrl+Z ═════
  {
    await selectAt(A, atA[0], atA[1], atA[2]);
    const mark = t.slog.length;
    await t.clickSel('#b-del'); const dl = await waitLine(/§OPLOG delete feature=/, mark, 30000); await t.foldSettled(mark, 60000);
    const dh = t.slog.slice(mark).find(l => /§DELETE-HOST feature=/.test(l)) || '';
    const gone = await pg.evaluate((a, d) => ({ a: !window.__pe.mesh(a), d: !window.__pe.mesh(d), params: window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_PARAM' && String(o.parameters.parent) === String(a)).length }), A, D);
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null;
    console.log('§PE DEL ' + (dl || '(no line)') + ' | ' + dh + ' gone=' + JSON.stringify(gone));
    t.assert('DEL Delete on A takes A, its door and its GEOM_PARAM rows (0 active left) in one step', !!dl && gone.a && gone.d && gone.params === 0, JSON.stringify(gone) + ' ' + dh.slice(0, 160));
    await PAR('DEL delete A', { line: fi, fb: null });
    const u = await key('KeyZ'), fz = await facts();
    console.log('§PE DEL undo A=' + JSON.stringify({ h: fz.h, thin: fz.thin, ray: fz.ray, hashA: fz.hashA, hashD: fz.hashD }));
    t.assert('DEL Ctrl+Z restores A at 3.2 high / 0.3 thick with its door in its hole (hashes = after P2)', Math.abs(fz.h - 3.2) <= T6 && Math.abs(fz.thin - 0.3) <= T6 && fz.ray === 'open' && fz.hashA === f2.hashA && fz.hashD === f0.hashD,
      JSON.stringify({ h: fz.h, thin: fz.thin, ray: fz.ray, sameA: fz.hashA === f2.hashA, sameD: fz.hashD === f0.hashD }));
    await PAR('DEL undo', u);
  }
  console.log('§PE-COST ' + costs.map(l => l.replace(/^§PARAM commit /, '')).join(' || '));
  t.slog.filter(l => /^§PARAM|§PARAM-THROUGH/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 300)));
}, { protocolTimeout: 1800000 });
