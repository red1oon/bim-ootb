#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-FLEX, page part (prompts/SPEC_PARAMETRIC_FAMILY.md §0.1). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a harvested door cannot be resized without distorting its frame: the only size change is GEOM_SCALE, an axis stretch".
 * Real page, real gestures (Open Duplex, Wall tool, Copy into wall, a raycast-verified click on the door, typed "w=…" + Enter, Ctrl+Z / Ctrl+Y).
 * Every claim is a number off app state (op rows, mesh vertices, a raycast through the hole, the exported file), never pixels. A claim that judged
 * nothing prints INCONCLUSIVE (= not passed). Setup: wall A and wall B drawn (t 0.2, h 3); a Duplex door copied into A (door D), two into B (B1, B2).
 *   F0   (RED on main: refused target-crafted) w = overall + 0.2 on D → ONE GEOM_PARAM {parent D, path w, value, mesh}
 *   F1   D's frame bands along its width (planes before / beyond the gap, from their own outer face) unchanged ≤1e-4; same along h after h=
 *   F2   D's vertex count unchanged; its overall width along the wall = typed (≤1e-4); its centre along the wall unchanged; its base z unchanged
 *   F3   the hole follows: a ray across A at the NEW edge (old edge + Δ/4) was solid, is open; above the old top after h= (old top + Δh/2) likewise
 *   F4   Ctrl+Z ×2 → D byte-identical to before (position hash) and the probes solid again; Ctrl+Y ×2 → identical to after
 *   F5   refusals from real input, 0 rows: target-crafted (d=), family-too-small, off-wall, opening-above-top, value-unchanged, overlaps-filling (B1's frame
 *        into B2's, holes apart), overlaps-opening (B1's hole into B2's)
 *   F7   export: D's IfcDoor OverallWidth / OverallHeight = the typed values (≤1e-4)
 *   PAR  after each committing step the incremental scene = a cold full replay per fid
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_family_flex_page.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'family');
const T4 = 1e-4;
const inc = (t, name, why) => { console.log('§FFP INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-FAMILY-FLEX-PAGE', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  await pg.evaluate(() => {
    window.__ff = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return true; },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16) + ':' + p.count; },
      // the mesh's distinct planes along world axis k, from its min (1e-4 m apart = one plane)
      planes(f, k) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, a = []; for (let i = 0; i < p.count; i++) a.push(k === 0 ? p.getX(i) : k === 1 ? p.getY(i) : p.getZ(i)); a.sort((x, y) => x - y);
        const o = []; for (const v of a) if (!o.length || v - o[o.length - 1] > 1e-4) o.push(v); return o.map(v => Math.round((v - o[0]) * 1e5) / 1e5); },
      rows(n) { const O = window.Bonsai.oplog; return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.parameters })); },
      len() { return window.Bonsai.oplog.length; },
      allLen() { return window.Bonsai.oplog._allGeom().length; },
      ray(fid, x, y, z) { const m = this.mesh(fid); if (!m) return 'nomesh'; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0); m.updateMatrixWorld(true);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length ? 'solid' : 'open'; },
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0].join(',');
        out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
    };
  });
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__ff.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(220); };
  const costs = [];
  const PAR = async (name, step) => {
    const r = await pg.evaluate(() => window.__ff.parity());
    console.log('§FFP PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + ((step && step.line) || (step && step.fb) || 'no §FOLD-INCR line'));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ');
  };
  const edit = async (text) => {
    const n0 = await pg.evaluate(() => window.__ff.allLen()), mark = t.slog.length;
    await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§PARAM commit |^§PARAM-REFUSE /, mark, 60000);
    if (l && /^§PARAM commit /.test(l)) { await t.foldSettled(mark, 60000); costs.push(l); }
    await blur();
    const rows = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters })), n0);
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb = t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null;
    return { line: l, rows, step: { line: fi, fb }, mark };
  };
  const key = async (k) => { await blur(); const mark = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control');
    await waitLine(/§OPLOG (undo|redo|setUndone)/, mark, 30000); await t.foldSettled(mark, 60000);
    return { line: t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb: t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null }; };
  // select a filling by a real click on its face seen THROUGH its hole (the camera level with its centre, across the wall's thin axis)
  const selectSide = async (fid) => { for (const side of [-5, 5]) if (await selectSide1(fid, side)) return true; return false; };
  const selectSide1 = async (fid, side) => {
    const r = await pg.evaluate((f, sd) => { const b = window.__ff.box(f); if (!b) return null; const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], thinX = (b[3] - b[0]) < (b[4] - b[1]);
      const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 0, 1); cam.position.set(thinX ? c[0] + sd : c[0], thinX ? c[1] : c[1] + sd, c[2]); ctl.target.set(c[0], c[1], c[2]); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender();
      const p = window.__ff.px(c[0], c[1], c[2]), cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((p[0] - cv.left) / cv.width * 2 - 1, -((p[1] - cv.top) / cv.height) * 2 + 1), cam);
      const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0]; return { p, first: h ? h.object.userData.featureId : null }; }, fid, side);
    if (!r) return false;
    await pg.mouse.click(r.p[0], r.p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const sel = await pg.evaluate(() => window.Bonsai._selId);
    if (sel !== fid) console.log('§FFP select-side want=' + fid + ' firstHit=' + r.first + ' selected=' + sel);
    return sel === fid;
  };

  // ═════ setup ═════
  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x) + 4, Math.floor(all.min.y)]; });
  const src = await pg.evaluate(() => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => { const fo = byId.get(o.parameters.slide.fillingFid); return fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash ? { fid: fo.id, cut: o.id, hash: fo.parameters.realGeomHash } : null; }).filter(Boolean);
    return c.length ? c : null;
  });
  console.log('§FFP clear ground at ' + gx + ',' + gy + ' source door=' + JSON.stringify(src));
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 30000);
  await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
  for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'line'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  await pg.evaluate((x, y) => window.__ff.plan(x + 4, y + 4, 18), gx, gy);
  const draw = async (a, b) => { const n0 = await pg.evaluate(() => window.__ff.len()), mark = t.slog.length; await click(a[0], a[1]); await click(b[0], b[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, mark, 30000); if (l && /commit/.test(l)) await t.foldSettled(mark, 60000);
    return (await pg.evaluate(n => window.__ff.rows(n), n0)).find(r => r.op_type === 'GEOM_WALL') || null; };
  const wA = await draw([gx + 1, gy + 2], [gx + 8, gy + 2]), wB = await draw([gx + 1, gy + 7], [gx + 8, gy + 7]);
  await t.clickSel('#b-wall'); await sleep(200);
  if (!wA || !wB || !src) { inc(t, 'SETUP', 'wallA=' + (wA && wA.id) + ' wallB=' + (wB && wB.id) + ' door=' + JSON.stringify(src)); return; }
  const A = wA.id, B = wB.id;
  console.log('§FFP walls A=' + A + ' B=' + B);
  const copyInto = async (at) => {
    const mark0 = t.slog.length;
    let picked = null;
    for (const c of src) {   // the first source door a verified aim reaches and a real click selects
      await t.flySettle(); const fr = await t.framePickable(c.fid); if (!fr) continue;
      await pg.mouse.click(fr.pt[0], fr.pt[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
      if (await pg.evaluate(() => window.Bonsai._selId) === c.fid) { picked = c; break; }
    }
    console.log('§FFP source picked=' + JSON.stringify(picked));
    if (!picked) return null;
    await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((x, y) => window.__ff.plan(x, y, 12), at[0], at[1]);
    const n0 = await pg.evaluate(() => window.__ff.len()), mark = t.slog.length, p = await pg.evaluate((x, y) => window.__ff.px(x, y, 3), at[0], at[1]);
    await pg.mouse.click(p[0], p[1]); const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, mark, 30000); if (il && /commit/.test(il)) await t.foldSettled(mark, 60000);
    const added = await pg.evaluate(n => window.__ff.rows(n), n0), ins = added.find(o => o.op_type === 'GEOM_INSERT'), cut = added.find(o => o.op_type === 'GEOM_CUT');
    await pg.keyboard.press('Escape'); await sleep(200);
    console.log('§FFP copy at ' + at.map(v => v.toFixed(2)) + ' → ' + (il || '(no line)').slice(0, 160) + (il ? '' : ' app: ' + JSON.stringify(t.slog.slice(mark0).filter(l => /INSOPEN|SELECT|§SEL|REFUS|PALETTE|ITEMDRAG/i.test(l)).slice(-8).map(l => l.slice(0, 160)))));
    return ins && cut ? { D: ins.id, cut: cut.id, v: cut.p.void } : null;
  };
  const cA = await copyInto([gx + 4.5, gy + 2]), cB1 = await copyInto([gx + 4, gy + 7]), cB2 = await copyInto([gx + 6.0, gy + 7]);
  if (!cA) { inc(t, 'SETUP', 'the door was not copied into wall A'); return; }
  const D = cA.D;
  // the door's measured facts in world: its width axis kw (the longer horizontal), its box, frame planes along kw and z
  const facts = () => pg.evaluate((d, a) => { const b = window.__ff.box(d); if (!b) return null; const kw = (b[3] - b[0]) >= (b[4] - b[1]) ? 0 : 1;
    return { box: b, kw, w: b[3 + kw] - b[kw], h: b[5] - b[2], cw: (b[kw] + b[3 + kw]) / 2, z0: b[2], pw: window.__ff.planes(d, kw), pz: window.__ff.planes(d, 2), hash: window.__ff.hash(d), hashA: window.__ff.hash(a) }; }, D, A);
  const f0 = await facts();
  const vb = [Math.min(cA.v.c1[0], cA.v.c2[0]), Math.max(cA.v.c1[0], cA.v.c2[0]), Math.min(cA.v.c1[1], cA.v.c2[1]), Math.max(cA.v.c1[1], cA.v.c2[1]), Math.min(cA.v.c1[2], cA.v.c2[2]), Math.max(cA.v.c1[2], cA.v.c2[2])];
  console.log('§FFP baseline D=' + D + ' ' + JSON.stringify(f0) + ' void=' + JSON.stringify(vb.map(v => +v.toFixed(4))) + ' B1=' + JSON.stringify(cB1 && cB1.D) + ' B2=' + JSON.stringify(cB2 && cB2.D));
  const W1 = Math.round((f0.w + 0.2) * 1e4) / 1e4, H1 = Math.round((f0.h + 0.1) * 1e4) / 1e4, dW = W1 - f0.w, dH = H1 - f0.h;
  const kw = f0.kw, ym = (vb[2 * (1 - kw)] + vb[2 * (1 - kw) + 1]) / 2;   // the void's mid along the wall's thin axis
  const probeW = () => { const x = vb[2 * kw + 1] + dW / 4, zc = (vb[4] + vb[5]) / 2; return kw === 0 ? [x, ym, zc] : [ym, x, zc]; };
  const probeH = () => { const c = (vb[2 * kw] + vb[2 * kw + 1]) / 2, z = vb[5] + dH / 2; return kw === 0 ? [c, ym, z] : [ym, c, z]; };
  const rays = () => pg.evaluate((a, p, q) => ({ w: window.__ff.ray(a, p[0], p[1], p[2]), h: window.__ff.ray(a, q[0], q[1], q[2]) }), A, probeW(), probeH());
  const r0 = await rays();
  const bands = (pl, ext) => { const g = pl.reduce((m, v, i) => i && v - pl[i - 1] > m.g ? { g: v - pl[i - 1], i } : m, { g: 0, i: 0 }); return { before: pl.slice(0, g.i), beyond: pl.slice(g.i).map(v => Math.round((ext - v) * 1e5) / 1e5) }; };

  // ═════ F0 w= ═════
  const sel = await selectSide(D);
  await waitLine(/§PROPS fid=\d+ /, 0, 15000); await sleep(300);
  const pp0 = await pg.evaluate(() => Array.from(document.querySelectorAll('#pp-panel [data-pp-param]')).map(e => e.getAttribute('data-pp-param') + '=' + e.querySelector('b').textContent));
  const e1 = await edit('w=' + W1), f1 = await facts(), r1 = await rays(), g1 = e1.rows.filter(r => r.op_type === 'GEOM_PARAM');
  console.log('§FFP F0 selected=' + sel + ' panel=' + JSON.stringify(pp0) + ' | ' + (e1.line || '(no line)').slice(0, 260) + ' rows=' + JSON.stringify(e1.rows.map(r => [r.op_type, r.p])));
  console.log('§FFP F0 after ' + JSON.stringify(f1) + ' rays ' + JSON.stringify(r0) + '→' + JSON.stringify(r1));
  t.assert('F0 w=' + W1 + ' on door #' + D + ' → ONE GEOM_PARAM {parent D, path w, value, mesh} (main: refused target-crafted)',
    sel && e1.rows.length === 1 && g1.length === 1 && String(g1[0].p.parent) === String(D) && g1[0].p.path === 'w' && Math.abs(g1[0].p.value - W1) < 1e-9 && !!g1[0].p.mesh, (e1.line || '(no line)').slice(0, 200));
  t.assert('F0 PANEL the Properties panel lists w with source mesh before, override after', pp0.some(x => /^w=[0-9.]+ · mesh$/.test(x)), JSON.stringify(pp0));
  if (f1 && g1.length === 1 && Math.abs(f1.w - f0.w) < 1e-6) inc(t, 'F1 width bands', 'NO-OP: a w row was written but the door mesh did not change size (' + f0.w + ' → ' + f1.w + '): nothing was judged');
  if (f1 && g1.length === 1) {
    const b0 = bands(f0.pw, f0.w), b1 = bands(f1.pw, f1.w);
    t.assert('F1 the frame bands along the width are unchanged (≤1e-4)', JSON.stringify(b0.before) === JSON.stringify(b1.before) && b0.beyond.length === b1.beyond.length && b0.beyond.every((v, i) => Math.abs(v - b1.beyond[i]) <= T4), JSON.stringify({ b0, b1 }));
    t.assert('F2 overall width = typed, centre and base unchanged, vertex count unchanged', Math.abs(f1.w - W1) <= T4 && Math.abs(f1.cw - f0.cw) <= T4 && Math.abs(f1.z0 - f0.z0) <= T4 && f1.hash.split(':')[1] === f0.hash.split(':')[1],
      JSON.stringify({ w: [f0.w, f1.w], cw: [f0.cw, f1.cw], z0: [f0.z0, f1.z0], n: [f0.hash, f1.hash] }));
    t.assert('F3 the hole follows the width: a ray at the new edge was solid, is open', r0.w === 'solid' && r1.w === 'open', JSON.stringify([r0.w, r1.w]));
  } else ['F1', 'F2', 'F3'].forEach(k => inc(t, k + ' width', 'no w row committed'));
  await PAR('F0 w=', e1.step);

  // ═════ h= ═════
  await selectSide(D);
  const e2 = await edit('h=' + H1), f2 = await facts(), r2 = await rays(), g2 = e2.rows.filter(r => r.op_type === 'GEOM_PARAM');
  console.log('§FFP H ' + (e2.line || '(no line)').slice(0, 260) + ' after ' + JSON.stringify(f2) + ' rays ' + JSON.stringify(r2));
  if (f2 && g2.length === 1 && Math.abs(f2.h - f0.h) < 1e-6) inc(t, 'F1 height bands', 'NO-OP: an h row was written but the door mesh did not change height: nothing was judged');
  if (f2 && g2.length === 1) {
    const b0 = bands(f0.pz, f0.h), b2 = bands(f2.pz, f2.h);
    t.assert('F1 the head / sill bands along the height are unchanged (≤1e-4)', JSON.stringify(b0.before) === JSON.stringify(b2.before) && b0.beyond.every((v, i) => Math.abs(v - b2.beyond[i]) <= T4), JSON.stringify({ b0, b2 }));
    t.assert('F2 overall height = typed, base z unchanged, width kept', Math.abs(f2.h - H1) <= T4 && Math.abs(f2.z0 - f0.z0) <= T4 && Math.abs(f2.w - W1) <= T4, JSON.stringify({ h: f2.h, z0: [f0.z0, f2.z0], w: f2.w }));
    t.assert('F3 the hole follows the height: a ray above the old top was solid, is open', r0.h === 'solid' && r2.h === 'open', JSON.stringify([r0.h, r2.h]));
  } else ['F1', 'F2', 'F3'].forEach(k => inc(t, k + ' height', 'no h row committed'));
  await PAR('h=', e2.step);

  // ═════ F4 undo / redo ═════
  const u1 = await key('KeyZ'); await PAR('Ctrl+Z (h)', u1);
  const u2 = await key('KeyZ'), fu = await facts(), ru = await rays(); await PAR('Ctrl+Z (w)', u2);
  const y1 = await key('KeyY'); await PAR('Ctrl+Y (w)', y1);
  const y2 = await key('KeyY'), fy = await facts(), ry = await rays(); await PAR('Ctrl+Y (h)', y2);
  console.log('§FFP F4 hash base=' + f0.hash + ' w=' + f1.hash + ' h=' + f2.hash + ' undo2=' + fu.hash + ' redo2=' + fy.hash + ' rays undo=' + JSON.stringify(ru) + ' redo=' + JSON.stringify(ry));
  t.assert('F4 Ctrl+Z ×2 restores the door byte-identical and closes both probes; Ctrl+Y ×2 gives the flexed door back', fu.hash === f0.hash && ru.w === 'solid' && ru.h === 'solid' && fy.hash === f2.hash && ry.w === 'open' && ry.h === 'open',
    JSON.stringify({ base: f0.hash, undo: fu.hash, after: f2.hash, redo: fy.hash, ru, ry }));

  // ═════ F5 refusals ═════
  const refuse = async (name, fid, text) => {
    const ok = await selectSide(fid);
    if (!ok) { inc(t, 'F5 REFUSE ' + name, 'door #' + fid + ' could not be selected by a real click: nothing typed'); return; }
    const r = await edit(text), lineOk = !!r.line && new RegExp('^§PARAM-REFUSE reason=' + name + ' ').test(r.line);
    console.log('§FFP F5 ' + name + ' selected=' + ok + ' typed="' + text + '" → ' + (r.line || '(no line)').slice(0, 260) + ' rows=' + r.rows.length);
    t.assert('F5 REFUSE ' + name + ' (typed "' + text + '" on #' + fid + ', 0 rows)', ok && lineOk && r.rows.length === 0, (r.line || '(no line)').slice(0, 200) + ' rows=' + r.rows.length);
  };
  await refuse('target-crafted', D, 'd=0.3');
  await refuse('family-too-small', D, 'w=0.1');
  await refuse('off-wall', D, 'w=9');
  await refuse('opening-above-top', D, 'h=3.5');
  await refuse('value-unchanged', D, 'w=' + W1);
  // wall B: B1 at +4.0, B2 at +6.0 (each the same 1.402-wide door in a 1.25 hole): frames 0.598 apart, holes 0.75 apart
  if (cB1 && cB2) { await refuse('overlaps-filling', cB1.D, 'w=' + (Math.round((f0.w + 1.4) * 1e4) / 1e4));   // frames meet (+0.7 > 0.598), holes do not (< 0.75)
    await refuse('overlaps-opening', cB1.D, 'w=' + (Math.round((f0.w + 1.6) * 1e4) / 1e4)); }                 // holes meet (+0.8 > 0.75)
  else ['overlaps-filling', 'overlaps-opening'].forEach(k => inc(t, 'F5 REFUSE ' + k, 'the two doors were not copied into wall B'));

  // ═════ F7 export ═════
  {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'), f = path.join(OUT, 'F7_family_door.ifc'); fs.writeFileSync(f, bytes);
    const txt = bytes.toString('latin1'), doors = [];
    txt.split(/;\s*\n/).forEach(s => { const m = /^\s*#(\d+)\s*=\s*IFCDOOR\s*\((.*)\)\s*$/s.exec(s); if (!m) return;
      const a = []; let d = 0, q = false, cur = ''; for (const ch of m[2]) { if (ch === "'") q = !q; if (!q && ch === '(') d++; if (!q && ch === ')') d--; if (!q && d === 0 && ch === ',') { a.push(cur.trim()); cur = ''; } else cur += ch; } a.push(cur.trim());
      doors.push({ id: +m[1], name: a[2], oh: +a[8], ow: +a[9] }); });
    const mine = doors.filter(x => new RegExp("^'IfcDoor " + D + "'$").test(x.name));
    console.log('§FFP F7 file=' + f + ' doors=' + doors.length + ' mine=' + JSON.stringify(mine) + ' e.g. ' + JSON.stringify(doors.slice(0, 3)));
    if (!mine.length) inc(t, 'F7 export', 'no IfcDoor named "IfcDoor ' + D + '" in the file (names: ' + JSON.stringify(doors.map(x => x.name).slice(0, 6)) + ')');
    else t.assert('F7 the exported IfcDoor carries OverallWidth = ' + W1 + ' and OverallHeight = ' + H1 + ' (≤1e-4)', Math.abs(mine[0].ow - W1) <= T4 && Math.abs(mine[0].oh - H1) <= T4, JSON.stringify(mine[0]));
  }
  console.log('§FFP-COST ' + costs.map(l => l.replace(/^§PARAM commit /, '')).join(' || '));
  t.slog.filter(l => /^§FAMILY|§PARAM-REFUSE/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 300)));
}, { protocolTimeout: 1800000 });
