#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-TYPE (prompts/SPEC_PARAMETRIC_FAMILY.md §0.2). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a door size cannot be shared: a new size is per door, and editing one door's type cannot move the other doors".
 * Real page, real gestures (Open Duplex, Wall tool, Copy into wall ×3, raycast-verified clicks, typed #dim-type / #dim-param + Enter, the
 * #dim-retype list, Ctrl+Z / Ctrl+Y, export). Numbers off app state only. Setup: one drawn wall A, three copies of one Duplex door D1 / D3 / D2.
 *   T1  new=Wide door on D1 → ONE gesture GEOM_TYPE (w / h = D1's size) + GEOM_RETYPE; D1 byte-identical (main: refused)
 *   T2  w= on the new type → ONE GEOM_TYPE_OVERRIDE; D1 flexes, frame kept; D2 / D3 byte-identical
 *   T3  the retype list offers only types of D2's mesh; D2 → the type takes its size; its hole follows (ray solid → open)
 *   T4  w= on the type again → D1 AND D2 follow, frames kept; D3 byte-identical
 *   T5  an instance w= on D2 wins over its type; the type's h= still moves D1 and D2
 *   T6  Ctrl+Z through every step: all three doors byte-identical to each earlier state; Ctrl+Y back to each
 *   T7  refusals, 0 rows: a type w= pushing a follower off its wall (names the door), new= empty, a taken name
 *   T9  the family is SEEN (§0.5): D1 selected → D2 lit amber (tint + outline), D3 (untyped) not; D3 selected → no set
 *   T8  export: IfcDoorType "Wide door" over D1 and D2 only; each IfcDoor's OverallWidth / OverallHeight = its size
 *   PAR incremental = cold full replay after each step (note: PAR alone is blind to a wrong-in-both-paths hole: T3's ray is the check)
 * usage: flock <lock> timeout 2400 node modeller/tests/witness_family_type.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'family_type');
const T4 = 1e-4;
const inc = (t, name, why) => { console.log('§FFT INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-FAMILY-TYPE', async (t) => {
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
    console.log('§FFT PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + ((step && step.line) || (step && step.fb) || 'no §FOLD-INCR line'));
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
    if (sel !== fid) console.log('§FFT select-side want=' + fid + ' firstHit=' + r.first + ' selected=' + sel);
    return sel === fid;
  };

  // ═════ setup: wall A (gx+1 → gx+10), three copies of one Duplex door: D1 at +3.5, D3 at +6.0 (stays on the old, no type), D2 at +8.6 ═════
  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 4), Math.floor(all.min.y)]; });
  const src = await pg.evaluate(() => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => { const fo = byId.get(o.parameters.slide.fillingFid); return fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash ? { fid: fo.id, cut: o.id, hash: fo.parameters.realGeomHash } : null; }).filter(Boolean);
    return c.length ? c : null;
  });
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 30000);
  await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
  for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'line'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  await pg.evaluate((x, y) => window.__ff.plan(x + 5, y + 2, 18), gx, gy);
  const draw = async (a, b) => { const n0 = await pg.evaluate(() => window.__ff.len()), mark = t.slog.length; await click(a[0], a[1]); await click(b[0], b[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, mark, 30000); if (l && /commit/.test(l)) await t.foldSettled(mark, 60000);
    return (await pg.evaluate(n => window.__ff.rows(n), n0)).find(r => r.op_type === 'GEOM_WALL') || null; };
  const wA = await draw([gx + 1, gy + 2], [gx + 10, gy + 2]);
  await t.clickSel('#b-wall'); await sleep(200);
  if (!wA || !src) { inc(t, 'SETUP', 'wallA=' + (wA && wA.id) + ' door=' + JSON.stringify(src)); return; }
  const A = wA.id;
  const copyInto = async (at) => {
    let picked = null;
    for (const c of src) { await t.flySettle(); const fr = await t.framePickable(c.fid); if (!fr) continue;
      await pg.mouse.click(fr.pt[0], fr.pt[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
      if (await pg.evaluate(() => window.Bonsai._selId) === c.fid) { picked = c; break; } }
    if (!picked) return null;
    await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((x, y) => window.__ff.plan(x, y, 12), at[0], at[1]);
    const n0 = await pg.evaluate(() => window.__ff.len()), mark = t.slog.length, p = await pg.evaluate((x, y) => window.__ff.px(x, y, 3), at[0], at[1]);
    await pg.mouse.click(p[0], p[1]); const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, mark, 30000); if (il && /commit/.test(il)) await t.foldSettled(mark, 60000);
    const added = await pg.evaluate(n => window.__ff.rows(n), n0), ins = added.find(o => o.op_type === 'GEOM_INSERT'), cut = added.find(o => o.op_type === 'GEOM_CUT');
    await pg.keyboard.press('Escape'); await sleep(200);
    console.log('§FFT copy at ' + at.map(v => v.toFixed(2)) + ' → ' + (il || '(no line)').slice(0, 140));
    return ins && cut ? { D: ins.id, cut: cut.id, v: cut.p.void } : null;
  };
  const c1 = await copyInto([gx + 3.5, gy + 2]), c3 = await copyInto([gx + 6.0, gy + 2]), c2 = await copyInto([gx + 8.6, gy + 2]);
  if (!c1 || !c2 || !c3) { inc(t, 'SETUP', 'copies ' + JSON.stringify([c1, c2, c3])); return; }
  const D1 = c1.D, D2 = c2.D, D3 = c3.D;
  const facts = (d) => pg.evaluate((f) => { const b = window.__ff.box(f); if (!b) return null; const kw = (b[3] - b[0]) >= (b[4] - b[1]) ? 0 : 1;
    return { w: b[3 + kw] - b[kw], h: b[5] - b[2], pw: window.__ff.planes(f, kw), hash: window.__ff.hash(f) }; }, d);
  const all = async () => ({ d1: await facts(D1), d2: await facts(D2), d3: await facts(D3) });
  const W0 = (await facts(D1)).w, H0 = (await facts(D1)).h, r6 = v => Math.round(v * 1e6) / 1e6;
  const near = (a, b) => Math.abs(a - b) <= T4;
  const bandsKept = (f0, f) => JSON.stringify(f0.pw.slice(0, 2)) === JSON.stringify(f.pw.slice(0, 2)) && near(f0.w - f0.pw[f0.pw.length - 2], f.w - f.pw[f.pw.length - 2]);
  const typed = async (sel, text, re) => { const n0 = await pg.evaluate(() => window.__ff.allLen()), mark = t.slog.length;
    await typeIn(sel, ''); await pg.click(sel); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(re, mark, 60000); if (l && !/REFUSE/.test(l)) await t.foldSettled(mark, 60000); await blur();
    const rows = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters, gid: o.gid })), n0);
    return { line: l, rows, step: { line: t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb: t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null } }; };
  const TYPE_RE = /^§FAMILY-TYPE (duplicate|edit) |^§TYPE-REFUSE |^§TYPE-EDIT /;
  const states = [];
  const s0 = await all(); states.push(s0);
  console.log('§FFT setup A=' + A + ' D1=' + D1 + ' D2=' + D2 + ' D3=' + D3 + ' W0=' + W0 + ' H0=' + H0 + ' ' + JSON.stringify(s0));

  // T1 Duplicate type
  const sel1 = await selectSide(D1); await sleep(300);
  const shown = await pg.evaluate(() => { const e = document.getElementById('dim-type'); return !!e && getComputedStyle(e).display !== 'none'; });
  const e1 = await typed('#dim-type', 'new=Wide door', TYPE_RE), s1 = await all(); states.push(s1);
  const ty = e1.rows.find(r => r.op_type === 'GEOM_TYPE'), rt = e1.rows.find(r => r.op_type === 'GEOM_RETYPE'), KEY = ty ? ty.id : null;
  console.log('§FFT T1 selected=' + sel1 + ' fieldShown=' + shown + ' ' + (e1.line || '(no line)').slice(0, 300) + ' rows=' + JSON.stringify(e1.rows.map(r => [r.op_type, r.gid])));
  t.assert('T1 new=Wide door on D1 → ONE gesture: GEOM_TYPE (w / h = D1\'s size) + GEOM_RETYPE; D1 unchanged (hash)', sel1 && !!ty && !!rt && e1.rows.length === 2 && ty.gid === rt.gid && ty.p.name === 'Wide door' && near(ty.p.params.w, W0) && near(ty.p.params.h, H0) && String(rt.p.parent) === String(D1) && rt.p.typeRef === KEY && s1.d1.hash === s0.d1.hash,
    JSON.stringify({ rows: e1.rows.length, name: ty && ty.p.name, w: ty && ty.p.params.w, h: ty && ty.p.params.h, hash: [s0.d1.hash, s1.d1.hash] }));
  await PAR('T1 duplicate', e1.step);
  if (KEY == null) { inc(t, 'T2..T8', 'no type was made'); return; }

  // T2 edit the new type
  const W2 = r6(W0 + 0.2); await selectSide(D1);
  const e2 = await typed('#dim-type', 'w=' + W2, TYPE_RE), s2 = await all(); states.push(s2);
  const o2 = e2.rows.filter(r => r.op_type === 'GEOM_TYPE_OVERRIDE');
  console.log('§FFT T2 ' + (e2.line || '(no line)').slice(0, 300) + ' ' + JSON.stringify(s2));
  t.assert('T2 w=' + W2 + ' on the type → ONE GEOM_TYPE_OVERRIDE; D1 flexes (w = typed, frame kept); D2 / D3 byte-identical', e2.rows.length === 1 && o2.length === 1 && near(s2.d1.w, W2) && bandsKept(s0.d1, s2.d1) && s2.d2.hash === s0.d2.hash && s2.d3.hash === s0.d3.hash,
    JSON.stringify({ rows: e2.rows.map(r => r.op_type), w1: s2.d1.w, d2: [s0.d2.hash, s2.d2.hash], d3: [s0.d3.hash, s2.d3.hash] }));
  await PAR('T2 type w', e2.step);

  // T3 retype D2 to the new type (#dim-retype)
  await selectSide(D2); await sleep(300);
  const opts = await pg.evaluate(() => Array.from(document.querySelectorAll('#dim-retype option')).map(o => o.value + '=' + o.textContent));
  const vb2 = [Math.min(c2.v.c1[0], c2.v.c2[0]), Math.max(c2.v.c1[0], c2.v.c2[0])], probe2 = [vb2[1] + 0.05, gy + 2, 1.0];
  const rayBefore = await pg.evaluate((a, p) => window.__ff.ray(a, p[0], p[1], p[2]), A, probe2);
  const n3 = await pg.evaluate(() => window.__ff.allLen()), m3 = t.slog.length;
  await pg.select('#dim-retype', String(KEY)); const l3 = await waitLine(/^§TYPE-RETYPE |^§TYPE-REFUSE /, m3, 60000); if (l3 && !/REFUSE/.test(l3)) await t.foldSettled(m3, 60000);
  const r3 = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => o.op_type), n3), s3 = await all(); states.push(s3);
  const rayAfter = await pg.evaluate((a, p) => window.__ff.ray(a, p[0], p[1], p[2]), A, probe2);
  console.log('§FFT T3 options=' + JSON.stringify(opts) + ' ' + (l3 || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(r3) + ' ray ' + rayBefore + '→' + rayAfter);
  t.assert('T3 the retype list offers the type of the SAME mesh; D2 → "Wide door" takes w = ' + W2 + '; its hole follows (ray at the new edge solid → open)', opts.some(x => x.startsWith(String(KEY) + '=')) && r3.length === 1 && r3[0] === 'GEOM_RETYPE' && near(s3.d2.w, W2) && rayBefore === 'solid' && rayAfter === 'open',
    JSON.stringify({ opts, rows: r3, w2: s3.d2.w, rays: [rayBefore, rayAfter] }));
  await PAR('T3 retype', { line: t.slog.slice(m3).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null });

  // T4 edit the type again: D1 and D2 follow, D3 untouched
  const W4 = r6(W0 + 0.4); await selectSide(D1);
  const e4 = await typed('#dim-type', 'w=' + W4, TYPE_RE), s4 = await all(); states.push(s4);
  console.log('§FFT T4 ' + (e4.line || '(no line)').slice(0, 300) + ' ' + JSON.stringify(s4));
  t.assert('T4 w=' + W4 + ' on the type → ONE row; D1 AND D2 at ' + W4 + ' (frames kept); D3 byte-identical', e4.rows.length === 1 && near(s4.d1.w, W4) && near(s4.d2.w, W4) && bandsKept(s0.d1, s4.d1) && bandsKept(s0.d2, s4.d2) && s4.d3.hash === s0.d3.hash,
    JSON.stringify({ w1: s4.d1.w, w2: s4.d2.w, d3: [s0.d3.hash, s4.d3.hash], line: (e4.line || '').slice(0, 120) }));
  await PAR('T4 type w again', e4.step);

  // T9 the family is SEEN (§0.5): D1 selected → D2 (same type) lit amber (tint + outline); D3 (no type) not; D3 selected → no set
  const lit = () => pg.evaluate((d2, d3) => { const g = window.Bonsai.group(), m = f => g.children.find(o => o.isMesh && o.userData.featureId === f), ol = f => g.children.find(o => o.userData && o.userData.selOutline && o.userData.outlineFor === f);
    const hex = f => { const x = m(f); return x && x.material && x.material.emissive ? x.material.emissive.getHex() : null; }, oc = f => { const l = ol(f); return l && l.visible !== false ? l.material.color.getHex() : null; };
    return { set: window.__familySet, d2: { em: hex(d2), ol: oc(d2) }, d3: { em: hex(d3), ol: oc(d3) } }; }, D2, D3);
  const m9 = t.slog.length; await selectSide(D1); await waitLine(/^§FAMILY-SET sel=/, m9, 15000); await sleep(300);
  const l9 = await lit(), stat9 = await pg.evaluate(() => (document.getElementById('stat') || {}).textContent || '');
  await selectSide(D3); await sleep(500); const l9b = await lit();
  console.log('§FFT T9 D1 selected ' + JSON.stringify(l9) + ' stat=' + JSON.stringify(stat9.slice(0, 80)) + ' | D3 selected ' + JSON.stringify(l9b));
  t.assert('T9 D1 selected: the status line names the type and "1 other member highlighted"; D2 (its type\'s other member) is lit amber — tint 0x4a3200 + outline 0xffb74d; D3 (untyped) is not; D3 selected: no family set',
    /type "Wide door": 1 other member highlighted/.test(stat9) && !!l9.set && JSON.stringify(l9.set.members) === JSON.stringify([D2]) && l9.d2.em === 0x4a3200 && l9.d2.ol === 0xffb74d && l9.d3.em === 0 && l9.d3.ol == null && !l9b.set && l9b.d2.em === 0 && l9b.d2.ol == null,
    JSON.stringify({ l9, l9b }));

  // T5 an instance value wins over its type; a type h still moves it
  const W5 = r6(W0 + 0.1), H5 = r6(H0 + 0.1); await selectSide(D2);
  const e5a = await typed('#dim-param', 'w=' + W5, /^§PARAM commit |^§PARAM-REFUSE /), s5a = await all(); states.push(s5a);
  await selectSide(D2);
  const e5b = await typed('#dim-type', 'h=' + H5, TYPE_RE), s5b = await all(); states.push(s5b);
  console.log('§FFT T5 ' + (e5a.line || '').slice(0, 160) + ' | ' + (e5b.line || '').slice(0, 200) + ' ' + JSON.stringify(s5b));
  t.assert('T5 D2\'s own w=' + W5 + ' wins over its type (D1 stays ' + W4 + '); the type\'s h=' + H5 + ' still moves D1 and D2 (D2 keeps w ' + W5 + ')', e5a.rows.length === 1 && near(s5a.d2.w, W5) && near(s5a.d1.w, W4) && e5b.rows.length === 1 && near(s5b.d1.h, H5) && near(s5b.d2.h, H5) && near(s5b.d2.w, W5) && s5b.d3.hash === s0.d3.hash,
    JSON.stringify({ d2w: s5a.d2.w, d1w: s5a.d1.w, h: [s5b.d1.h, s5b.d2.h], d2w2: s5b.d2.w }));
  await PAR('T5 instance w', e5a.step); await PAR('T5 type h', e5b.step);

  // T6 undo every step back, then redo every step
  let undoOk = true, redoOk = true; const trail = [];
  for (let i = states.length - 1; i >= 1; i--) { const u = await key('KeyZ'), s = await all(); const ok = s.d1.hash === states[i - 1].d1.hash && s.d2.hash === states[i - 1].d2.hash && s.d3.hash === states[i - 1].d3.hash; undoOk = undoOk && ok; trail.push('z' + i + ':' + ok); await PAR('T6 Ctrl+Z → state ' + (i - 1), u); }
  for (let i = 1; i < states.length; i++) { const y = await key('KeyY'), s = await all(); const ok = s.d1.hash === states[i].d1.hash && s.d2.hash === states[i].d2.hash && s.d3.hash === states[i].d3.hash; redoOk = redoOk && ok; trail.push('y' + i + ':' + ok); }
  console.log('§FFT T6 ' + trail.join(' '));
  t.assert('T6 Ctrl+Z through every step restores all three doors byte-identical at each state; Ctrl+Y back to each', undoOk && redoOk && trail.length === 2 * (states.length - 1), trail.join(' '));
  await PAR('T6 after redo', null);

  // T7 refusals, 0 rows
  const refuse = async (name, fid, sel, text, re) => { const ok = await selectSide(fid); if (!ok) { inc(t, 'T7 ' + name, 'no selection'); return; }
    const r = await typed(sel, text, re); const ln = r.line || '(no line)';
    console.log('§FFT T7 ' + name + ' typed="' + text + '" → ' + ln.slice(0, 260) + ' rows=' + r.rows.length);
    t.assert('T7 REFUSE ' + name + ' (typed "' + text + '", 0 rows)', new RegExp('reason=' + name + ' ').test(ln) && r.rows.length === 0, ln.slice(0, 200)); };
  await refuse('off-wall', D1, '#dim-type', 'w=9', TYPE_RE);
  await refuse('no-type-name', D1, '#dim-type', 'new=', TYPE_RE);
  await refuse('type-name-taken', D3, '#dim-type', 'new=Wide door', TYPE_RE);
  { const l = t.slog.filter(x => /§TYPE-REFUSE reason=off-wall/.test(x)).pop() || ''; t.assert('T7 the type refusal names the door that refuses', new RegExp('instance #' + D1 + '|fid=' + D1).test(l), l.slice(0, 200)); }

  // T8 export
  {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'), f = path.join(OUT, 'T8_family_types.ifc'); fs.writeFileSync(f, bytes);
    const lines = new Map(); bytes.toString('latin1').split(/;\s*\n/).forEach(s => { const m = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*\((.*)\)\s*$/s.exec(s); if (m) lines.set(+m[1], { t: m[2], a: m[3] }); });
    const args = (a) => { const o = []; let d = 0, q = false, cur = ''; for (const ch of a) { if (ch === "'") q = !q; if (!q && ch === '(') d++; if (!q && ch === ')') d--; if (!q && d === 0 && ch === ',') { o.push(cur.trim()); cur = ''; } else cur += ch; } o.push(cur.trim()); return o; };
    const doorOf = new Map(); [...lines].filter(([, l]) => l.t === 'IFCDOOR').forEach(([id, l]) => { const a = args(l.a); doorOf.set(id, { name: a[2], oh: +a[8], ow: +a[9] }); });
    const tyl = [...lines].find(([, l]) => l.t === 'IFCDOORTYPE' && /'Wide door'/.test(l.a));
    const rel = tyl ? [...lines].find(([, l]) => l.t === 'IFCRELDEFINESBYTYPE' && new RegExp('#' + tyl[0] + '\\)?$').test(l.a.trim())) : null;
    const members = rel ? (args(rel[1].a)[4].match(/#\d+/g) || []).map(x => doorOf.get(+x.slice(1))).filter(Boolean).map(d => d.name).sort() : [];
    const byName = n => [...doorOf.values()].find(d => d.name === "'IfcDoor " + n + "'");
    const d1 = byName(D1), d2 = byName(D2), d3 = byName(D3);
    console.log('§FFT T8 file=' + f + ' type=' + (tyl && tyl[0]) + ' members=' + JSON.stringify(members) + ' d1=' + JSON.stringify(d1) + ' d2=' + JSON.stringify(d2) + ' d3=' + JSON.stringify(d3));
    t.assert('T8 export: IfcDoorType "Wide door" over D1 and D2 only; OverallWidth D1 ' + W4 + ' / D2 ' + W5 + ' / D3 ' + r6(W0) + ', OverallHeight D1 = D2 = ' + H5,
      !!tyl && JSON.stringify(members) === JSON.stringify(["'IfcDoor " + D1 + "'", "'IfcDoor " + D2 + "'"].sort()) && d1 && d2 && d3 && near(d1.ow, W4) && near(d2.ow, W5) && near(d3.ow, W0) && near(d1.oh, H5) && near(d2.oh, H5),
      JSON.stringify({ members, d1, d2, d3 }));
  }
  t.slog.filter(l => /^§FAMILY|§TYPE-REFUSE|§TYPE-RETYPE|§PARAM-REFUSE/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 300)));
}, { protocolTimeout: 1800000 });
