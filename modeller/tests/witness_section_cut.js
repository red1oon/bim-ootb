#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-SECTION-CUT (prompts/SPEC_DESIGNER_PARITY.md §9a). Read the log after every run; an exit code is not evidence.
 * ISSUE: "the Modeller has no clipping plane: a user cannot see inside a building, and a click lands on whatever is in front".
 * Real page, real gestures (Open Duplex, #b-section clicks, typed #dim-section + Enter, real mouse clicks, the Wall tool). Every claim is a number off
 * app state (the renderer's clipping planes, mesh vertices against the plane, the selected id, op-log rows), never pixels. A claim that judged
 * nothing prints INCONCLUSIVE (= not passed).
 *   S1  Section ▸ Plan: renderer.clippingPlanes = ONE plane, normal (0,0,−1), constant = floor (the rule, recomputed here) + 1.0; no material opts out
 *   S2  the plane splits the scene: elements wholly beyond (every vertex z > cut) > 0, logged per class; elements wholly below > 0; none of the wholly
 *       beyond is marquee-selectable (featuresInRect over the whole canvas)
 *   S3  picking: at the building's plan centre, from above, the first ray hit with the cut OFF lies above the cut; with the cut ON the same real click
 *       selects the first hit at or below the cut (never the one above); Section X likewise from the +x side
 *   S4  typed 2.5 + Enter → constant 2.5; a wall drawn while the cut is on (h 3) has vertices beyond it (clipped by the renderer-wide plane: nothing to
 *       re-apply); Off → no plane, the same click selects the element above again; the section gestures wrote 0 op-log rows
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_section_cut.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const inc = (t, name, why) => { console.log('§SCW INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-SECTION-CUT', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  await t.open('Duplex'); await t.foldSettled(0, 180000);
  await pg.evaluate(() => {
    window.__sc = {
      meshes() { return window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor && o.userData.featureId != null); },
      cls(f) { const o = window.Bonsai.oplog._geomOps().find(x => x.id === f); return o ? (o.parameters && o.parameters.ifc_class) || o.op_type : '?'; },
      floor() { const bins = new Map(); for (const m of this.meshes()) { const b = new window.THREE.Box3().setFromObject(m); const k = Math.round(b.min.z * 100); bins.set(k, (bins.get(k) || 0) + 1); }
        let best = null; bins.forEach((n, k) => { if (!best || n > best.n || (n === best.n && k < best.k)) best = { k, n }; }); return best.k / 100; },
      // per mesh: vertices beyond the cut on axis k (world), wholly beyond / wholly kept / split
      split(k, c) { const out = { beyond: [], kept: 0, split: 0, byClass: {} }; for (const m of this.meshes()) { const p = m.geometry.attributes.position; m.updateMatrixWorld(true); const v = new window.THREE.Vector3(); let nb = 0;
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.getComponent(k) > c + 1e-6) nb++; }
          if (nb === p.count) { out.beyond.push(m.userData.featureId); const c2 = this.cls(m.userData.featureId); out.byClass[c2] = (out.byClass[c2] || 0) + 1; } else if (nb === 0) out.kept++; else out.split++; }
        return out; },
      // the ray from the camera through a client pixel: hits (fid, point) in order, over the drawn meshes (no section filter: the oracle)
      hits(px, py) { const cv = window.A.renderer.domElement, r = cv.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height) * 2 + 1), window.A.camera);
        return rc.intersectObjects(this.meshes(), false).map(h => ({ fid: h.object.userData.featureId, p: [h.point.x, h.point.y, h.point.z] })); },
      bbox() { const b = new window.THREE.Box3(); for (const m of this.meshes()) b.union(new window.THREE.Box3().setFromObject(m)); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      look(pos, tgt, up) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(up[0], up[1], up[2]); cam.position.set(pos[0], pos[1], pos[2]); ctl.target.set(tgt[0], tgt[1], tgt[2]); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      planes() { const R = window.A.renderer; return (R.clippingPlanes || []).map(p => ({ n: [p.normal.x, p.normal.y, p.normal.z], c: p.constant })); },
      optOut() { return this.meshes().filter(m => m.material && (m.material.clipping === false)).length; },
      len() { return window.Bonsai.oplog._allGeom().length; },
    };
  });
  const len0 = await pg.evaluate(() => window.__sc.len());
  const B = await pg.evaluate(() => window.__sc.bbox()), floor = await pg.evaluate(() => window.__sc.floor());
  const cx = (B[0] + B[3]) / 2, cy = (B[1] + B[4]) / 2;
  console.log('§SCW building bbox=' + JSON.stringify(B.map(v => +v.toFixed(3))) + ' floor(rule)=' + floor);
  const clickSel = async (p) => { await pg.mouse.click(p[0], p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle(); return pg.evaluate(() => window.Bonsai._selId); };
  const clearSel = () => pg.evaluate(() => window.Bonsai.select(null));

  // ═════ S1 plan ═════
  let m = t.slog.length; await t.clickSel('#b-section'); const l1 = await waitLine(/^§SECTION plan at /, m, 30000);
  const P1 = await pg.evaluate(() => window.__sc.planes()), cut = floor + 1.0;
  console.log('§SCW S1 ' + (l1 || '(no §SECTION line)') + ' planes=' + JSON.stringify(P1) + ' optOut=' + await pg.evaluate(() => window.__sc.optOut()));
  t.assert('S1 Section ▸ Plan: ONE renderer-wide plane, normal (0,0,−1), constant = floor ' + floor + ' + 1.0 (≤1e-6), no material opts out',
    P1.length === 1 && P1[0].n[0] === 0 && P1[0].n[1] === 0 && P1[0].n[2] === -1 && Math.abs(P1[0].c - cut) <= 1e-6 && await pg.evaluate(() => window.__sc.optOut()) === 0, JSON.stringify(P1));
  // ═════ S2 ═════
  const sp = await pg.evaluate(c => window.__sc.split(2, c), cut);
  const sel = await pg.evaluate((bey) => { const cv = window.A.renderer.domElement.getBoundingClientRect(); const all = window.__featuresInRect ? window.__featuresInRect(cv.left, cv.top, cv.right, cv.bottom) : null; return all ? { n: all.length, beyondIn: all.filter(f => bey.includes(f)).length } : null; }, sp.beyond);
  console.log('§SCW S2 beyond=' + sp.beyond.length + ' byClass=' + JSON.stringify(sp.byClass) + ' kept=' + sp.kept + ' split=' + sp.split + ' marquee=' + JSON.stringify(sel));
  if (!sel) inc(t, 'S2 marquee', 'window.__featuresInRect is not exposed: the marquee filter cannot be judged');
  t.assert('S2 the plan cut leaves elements wholly beyond (' + sp.beyond.length + ') and wholly below (' + sp.kept + '); none of the beyond is marquee-selectable',
    sp.beyond.length > 0 && sp.kept > 0 && !!sel && sel.beyondIn === 0 && sel.n > 0, JSON.stringify({ beyond: sp.beyond.length, kept: sp.kept, split: sp.split, marquee: sel }));
  // ═════ S3 picking, plan ═════
  await pg.evaluate((x, y, z) => window.__sc.look([x, y + 0.01, z], [x, y, 0], [0, 1, 0]), cx, cy, B[5] + 25);
  const pxC = await pg.evaluate((x, y) => window.__sc.px(x, y, 0), cx, cy), H = await pg.evaluate(p => window.__sc.hits(p[0], p[1]), pxC);
  const firstAll = H[0] || null, firstKept = H.find(h => h.p[2] <= cut + 1e-6) || null;
  await clearSel(); const selOn = await clickSel(pxC);
  console.log('§SCW S3 plan hits=' + JSON.stringify(H.slice(0, 5).map(h => [h.fid, +h.p[2].toFixed(3)])) + ' first=' + JSON.stringify(firstAll && firstAll.fid) + ' firstKept=' + JSON.stringify(firstKept && firstKept.fid) + ' selected(cut on)=' + selOn);
  if (!firstAll || firstAll.p[2] <= cut || !firstKept) inc(t, 'S3 plan pick', 'the centre ray does not meet an element above the cut and one below it: nothing to judge (' + JSON.stringify(H.slice(0, 3)) + ')');
  else t.assert('S3 with the plan cut on, a click at the plan centre selects the first element at or below the cut (#' + firstKept.fid + '), not the one above (#' + firstAll.fid + ')', selOn === firstKept.fid && selOn !== firstAll.fid, 'selected #' + selOn);
  // ═════ S3 Section X ═════
  m = t.slog.length; await t.clickSel('#b-section'); const lx = await waitLine(/^§SECTION x at /, m, 15000);
  const PX = await pg.evaluate(() => window.__sc.planes()), cX = PX[0] ? PX[0].c : NaN;
  const zMid = floor + 1.2;
  await pg.evaluate((x, y, z) => window.__sc.look([x, y, z], [x - 1, y, z], [0, 0, 1]), B[3] + 25, cy, zMid);
  const pxX = await pg.evaluate((x, y, z) => window.__sc.px(x, y, z), cx, cy, zMid), HX = await pg.evaluate(p => window.__sc.hits(p[0], p[1]), pxX);
  const fX = HX[0] || null, fXk = HX.find(h => h.p[0] <= cX + 1e-6) || null;
  await clearSel(); const selX = await clickSel(pxX);
  console.log('§SCW S3 x ' + (lx || '(no line)') + ' planes=' + JSON.stringify(PX) + ' hits=' + JSON.stringify(HX.slice(0, 4).map(h => [h.fid, +h.p[0].toFixed(3)])) + ' selected=' + selX);
  if (!fX || fX.p[0] <= cX || !fXk) inc(t, 'S3 section X pick', 'the ray from +x meets no element beyond the cut with one kept behind it');
  else t.assert('S3 Section X (normal (−1,0,0), constant = the x centre): a click from the +x side selects the first element at or before the cut (#' + fXk.fid + '), not #' + fX.fid,
    PX.length === 1 && PX[0].n[0] === -1 && Math.abs(cX - cx) <= 1e-6 && selX === fXk.fid && selX !== fX.fid, JSON.stringify({ PX, selX }));
  // back to plan: click until Off, then once more (Off → Plan)
  for (let i = 0; i < 4 && (await pg.evaluate(() => window.SectionPlane.mode)) !== 'plan'; i++) await t.clickSel('#b-section');
  // ═════ S4 typed + a wall drawn while cut ═════
  m = t.slog.length; await pg.click('#dim-section', { clickCount: 3 }); await pg.keyboard.press('Backspace'); await pg.keyboard.type('2.5'); await pg.keyboard.press('Enter');
  const l4 = await waitLine(/^§SECTION plan at z=2\.500/, m, 15000), P4 = await pg.evaluate(() => window.__sc.planes());
  const lenSec = await pg.evaluate(() => window.__sc.len());
  // the Wall tool: a 6 m line beside the building, t 0.2, h 3 (its top above the 2.5 cut)
  const gx = B[3] + 4, gy = B[1];
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, m, 30000);
  for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'line'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur()); };
  await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
  await pg.evaluate((x, y, z) => window.__sc.look([x, y + 0.01, z], [x, y, 0], [0, 1, 0]), gx + 3, gy + 2, 20);
  const n0 = await pg.evaluate(() => window.__sc.len()); m = t.slog.length;
  for (const q of [[gx, gy + 2], [gx + 6, gy + 2]]) { const p = await pg.evaluate((a, b) => window.__sc.px(a, b, 0), q[0], q[1]); await pg.mouse.click(p[0], p[1]); await sleep(300); }
  const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await t.foldSettled(m, 60000);
  await t.clickSel('#b-wall'); await sleep(200);
  const wid = await pg.evaluate(n => { const r = window.Bonsai.oplog._allGeom().slice(n).find(o => o.op_type === 'GEOM_WALL'); return r ? r.id : null; }, n0);
  const wsplit = wid != null ? await pg.evaluate((f, c) => { const s = window.__sc.split(2, c); const m2 = window.__sc.meshes().find(o => o.userData.featureId === f); const p = m2.geometry.attributes.position; let nb = 0; for (let i = 0; i < p.count; i++) if (p.getZ(i) > c + 1e-6) nb++; return { verts: p.count, beyond: nb, planes: window.__sc.planes().length }; }, wid, 2.5) : null;
  console.log('§SCW S4 ' + (l4 || '(no line)') + ' planes=' + JSON.stringify(P4) + ' wall ' + (wl || '(no wall line)').slice(0, 120) + ' fid=' + wid + ' ' + JSON.stringify(wsplit));
  t.assert('S4 typed 2.5 + Enter → the plane constant 2.5; a wall drawn while cut (h 3) has vertices beyond it, drawn by the same renderer-wide plane',
    P4.length === 1 && Math.abs(P4[0].c - 2.5) <= 1e-9 && !!wsplit && wsplit.beyond > 0 && wsplit.planes === 1, JSON.stringify({ P4, wsplit }));
  // Off
  for (let i = 0; i < 4 && (await pg.evaluate(() => window.SectionPlane.mode)) !== 'off'; i++) await t.clickSel('#b-section');
  await pg.evaluate((x, y, z) => window.__sc.look([x, y + 0.01, z], [x, y, 0], [0, 1, 0]), cx, cy, B[5] + 25);
  await clearSel(); const selOff = await clickSel(await pg.evaluate((x, y) => window.__sc.px(x, y, 0), cx, cy));
  const P5 = await pg.evaluate(() => window.__sc.planes()), lenEnd = await pg.evaluate(() => window.__sc.len());
  console.log('§SCW S4 off planes=' + JSON.stringify(P5) + ' selected=' + selOff + ' rows: open ' + len0 + ' → after section gestures ' + lenSec + ' → end ' + lenEnd + ' (the wall: ' + (lenEnd - lenSec) + ')');
  t.assert('S4 Off → no plane; the same plan-centre click selects the element above again (#' + (firstAll && firstAll.fid) + '); the section wrote 0 rows',
    P5.length === 0 && !!firstAll && selOff === firstAll.fid && lenSec === len0, JSON.stringify({ P5, selOff, len0, lenSec }));
}, { protocolTimeout: 900000 });
