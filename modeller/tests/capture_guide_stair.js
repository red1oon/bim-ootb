#!/usr/bin/env node
// Guide frame for docs/ModellerGuide.md "Stair" (bim-compiler docs/img/modeller/stair-opening.png). NOT a witness: it captures one real app frame and prints the numbers the caption quotes (§GUIDE-STAIR*).
// ISSUE it serves: the guide's stair section had no picture of the opening a stair cuts in the floor above.
// The steps are W-STAIR-PAGE's own (P5): a stair clicked under the Duplex's upper floor. Then the camera looks down through the opening, with what stands above that floor hidden
// in this page only (nothing is written), so the flight shows through the hole. Read the log after the run.
'use strict';
const path = require('path'), fs = require('fs');
const { runE2E } = require('./e2e_harness');
runE2E('GUIDE-STAIR', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  const line = async (re, m, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(m).find(x => re.test(x)); if (l) return l; await sleep(100); } return null; };
  await t.open('Duplex'); await pg.waitForFunction(() => !!window.__dwGeoBuf && window.Bonsai.group().children.length > 100, { timeout: 120000, polling: 300 }); await sleep(3000);
  await pg.evaluate(() => { window.__c = {
    plan(x, y, z, h) { const c = window.A.camera, k = window.A.controls; c.up.set(0, 1, 0); c.position.set(x, y, z + h); k.target.set(x, y, z); k.update(); c.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
    px(x, y, z) { const v = new window.THREE.Vector3(x, y, z).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    box(f) { const m = window.Bonsai.meshFor(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; } }; });
  const type = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v) await pg.keyboard.type(v); await pg.evaluate(() => document.activeElement.blur()); };
  const press = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__c.px(a, b, c), x, y, z); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.down(); await sleep(40); await pg.mouse.up(); await sleep(150); };
  let m = t.slog.length; await t.clickSel('#b-stair'); await line(/^§STAIR tool on/, m); await sleep(500);
  const q = await pg.evaluate(() => { const L = window.DesignerWall._levelChoices().model.slice().sort((a, b) => a.z - b.z); for (let i = 0; i + 1 < L.length; i++) { const d = L[i + 1].z - L[i].z; if (d > 2.4 && d < 4.5) return { v: 'm:' + L[i].guid, z: L[i].z, name: L[i].name, top: L[i + 1].name, rise: d }; } return {}; });
  const N = Math.max(2, Math.ceil(q.rise / 0.2 - 1e-9)), run = (N - 1) * 0.25;
  await pg.select('#dim-level', q.v); await sleep(200); await type('#dim-col-sec', '0.2x0.25x0.914');
  const up = await pg.evaluate(z => { const C = window.Bonsai.itemdrag._buildInsertMaps().classByFid; return Object.keys(C).filter(f => /^IfcSlab/.test(C[f])).map(f => ({ f: +f, b: window.__c.box(+f) })).filter(q => q.b && Math.abs(q.b[5] - z) < 0.05).sort((p, q) => (q.b[1] - q.b[0]) * (q.b[3] - q.b[2]) - (p.b[1] - p.b[0]) * (p.b[3] - p.b[2]))[0] || null; }, q.z + q.rise);
  // WHERE: not W-STAIR-PAGE's place (there the flight passes through four walls: a muddled picture). Every foot on a 0.5 m lattice over the upper floor, in four directions, judged by the
  // tool's own fit (nothing written): kept when it passes through no wall, stands on its floor, arrives on a floor, and has something over it that can be cut. The first kept one, by the most opened.
  const scan = await pg.evaluate(async (b) => { const W = window.DesignerWall, out = [], why = {}, t0 = performance.now(); let n = 0; await W._stairRef(); if (window.__ensureElementNames) await window.__ensureElementNames();
    for (let x = b[0] - 1; x <= b[1] + 1; x += 0.5) for (let y = b[2] - 1; y <= b[3] + 1; y += 0.5) for (const d of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { n++;
      const R = W._stairPlan([x, y], [x + d[0], y + d[1]], {}); if (R.reason) { why[R.reason] = (why[R.reason] || 0) + 1; continue; } const F = W._stairFit(null, R.S, true); if (!F) continue;
      { const k = (F.through.length ? 'T' : '') + (F.footOff ? 'F' : '') + (F.topOff ? 'A' : '') + (F.over.length ? (F.over.every(q => q.cuttable) ? '' : 'N') : 'O') || 'fits'; why[k] = (why[k] || 0) + 1; }
      if (!F.through.length && !F.footOff && !F.topOff && F.over.length && F.over.every(q => q.cuttable)) out.push({ a: [x, y], d, over: F.over.map(q => q.fid), words: F.over.map(q => q.word) }); }
    out.sort((p, q) => q.over.length - p.over.length); return { n, kept: out.length, why, ms: Math.round(performance.now() - t0), best: out[0] || null }; }, up.b);
  console.log('§GUIDE-STAIR-PLACE tried=' + scan.n + ' kept=' + scan.kept + ' ms=' + scan.ms + ' why(T through a wall, F foot off, A no floor to arrive on, O nothing over it, N not cuttable)=' + JSON.stringify(scan.why) + ' best=' + JSON.stringify(scan.best));
  if (!scan.best) { t.assert('G0 the Duplex has a place where a stair fits under its upper floor', false, 'kept=0 of ' + scan.n); return; }
  t.assert('G0 a place where the stair fits and the floor above can be opened, found by the tool\'s own fit', scan.kept > 0, 'kept=' + scan.kept + ' of ' + scan.n);
  const fx = scan.best.a[0], fy = scan.best.a[1], D = scan.best.d; await pg.evaluate((x, y, z) => window.__c.plan(x, y, z, 16), fx + D[0] * 2, fy + D[1] * 2, q.z); await sleep(300);
  await press(fx, fy, q.z); m = t.slog.length; await press(fx + D[0] * 1.5, fy + D[1] * 1.5, q.z);
  const hole = await line(/^§STAIR-HOLE stair=/, m, 120000); await t.foldSettled(m, 60000); const rep = await line(/^§PLACED_REPORT \{/, m, 30000);
  t.assert('G1 the stair is placed and the floor above is opened', !!hole && !!rep, (hole || '(no §STAIR-HOLE)').slice(0, 200));
  await t.clickSel('#b-stair'); await sleep(300);   // the tool off: no outline under the hand in the frame
  // what stands wholly above the upper floor is hidden in this page only; the camera looks down through the opening from the foot's side
  // what stands on or above the upper floor is hidden in this page only (the floors themselves stay). The first frame (one look) showed the flight behind walls: so the camera is CHOSEN
  // by a number: of 45 points on the treads, how many the camera sees first (a ray from the camera meets the stair before anything else). 24 candidates, the best one taken.
  const zTop = q.z + q.rise, sid = await pg.evaluate(() => { const O = window.Bonsai.oplog; return O._geomOps().slice(0, O.cursor).filter(o => o.op_type === 'GEOM_STAIR').pop().id; });
  const hid = await pg.evaluate((zt) => { let n = 0; window.Bonsai.group().children.forEach(o => { if (!o.isMesh || !o.geometry) return; o.geometry.computeBoundingBox(); const b = new window.THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (b.min.z > zt - 0.15 && b.max.z > zt + 0.5) { o.visible = false; n++; } }); return n; }, zTop);
  const row = await pg.evaluate((f) => { const O = window.Bonsai.oplog, o = O._geomOps().slice(0, O.cursor).find(q => q.id === f); return { at: o.parameters.at, dir: o.parameters.dir }; }, sid);   // the stair as it was placed (the hand's second click gave its direction)
  const pick = await pg.evaluate((x, y, z, rise, run, N, sid, D) => {
    const T = window.THREE, c = window.A.camera, k = window.A.controls, G = window.Bonsai.group().children.filter(o => o.isMesh && o.visible), rc = new T.Raycaster(), riser = rise / N, pts = [];
    for (let i = 0; i < N - 1; i++) for (const u of [-0.3, 0, 0.3]) pts.push(new T.Vector3(x + D[0] * (i + 0.5) * 0.25 - D[1] * u, y + D[1] * (i + 0.5) * 0.25 + D[0] * u, z + (i + 1) * riser));
    const tgt = new T.Vector3(x + D[0] * run / 2, y + D[1] * run / 2, z + rise / 2), out = [];
    for (const el of [50, 65, 80]) for (let a = 0; a < 360; a += 45) {
      const e = el * Math.PI / 180, r = a * Math.PI / 180, pos = new T.Vector3(tgt.x + 9 * Math.cos(e) * Math.cos(r), tgt.y + 9 * Math.cos(e) * Math.sin(r), tgt.z + 9 * Math.sin(e)); let seen = 0;
      for (const p of pts) { const d = p.clone().sub(pos), L = d.length(); rc.set(pos, d.normalize()); rc.far = L + 0.05; const h = rc.intersectObjects(G, false)[0]; if (h && h.object.userData.featureId === sid && h.distance > L - 0.1) seen++; }
      out.push({ el, az: a, seen, pos: pos.toArray().map(v => +v.toFixed(2)) });
    }
    { const C = window.Bonsai.itemdrag._buildInsertMaps().classByFid, pos = new T.Vector3(tgt.x, tgt.y, tgt.z + 9), blk = {};   // straight above: what does each ray meet first
      for (const p of pts) { const d = p.clone().sub(pos), L = d.length(); rc.set(pos, d.normalize()); rc.far = L + 0.05; const h = rc.intersectObjects(G, false)[0]; const f = h ? h.object.userData.featureId : null, key = h ? (f === sid ? 'STAIR' : (C[f] || (h.object.userData.anchor ? 'anchor' : 'drawn/other')) + '#' + f + '@z' + h.point.z.toFixed(2)) : 'nothing'; blk[key] = (blk[key] || 0) + 1; }
      window.__blk = JSON.stringify(blk); }
    const top = Math.max.apply(null, out.map(o => o.seen)), best = out.filter(o => o.seen >= 0.85 * top).sort((p, q) => p.el - q.el || q.seen - p.seen)[0];   // the lowest camera that still sees 85% of what the best one sees: the risers show
    c.up.set(0, 0, 1); c.position.set(best.pos[0], best.pos[1], best.pos[2]); k.target.copy(tgt); k.update(); c.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender();
    return { blk: window.__blk, best, of: pts.length, all: out.map(o => o.el + '/' + o.az + ':' + o.seen).join(' ') };
  }, row.at[0], row.at[1], q.z, q.rise, run, N, sid, row.dir), cam = pick.best;
  console.log('§GUIDE-STAIR-BLOCK from straight above, first thing met by each of the 45 rays: ' + pick.blk);
  console.log('§GUIDE-STAIR-CAM points=' + pick.of + ' best el=' + cam.el + ' az=' + cam.az + ' seen=' + cam.seen + ' candidates(el/az:seen)= ' + pick.all);
  t.assert('G1b the chosen camera sees at least half of the flight\'s tread points first', cam.seen >= pick.of / 2, 'seen=' + cam.seen + ' of ' + pick.of);
  await sleep(1200);
  // the numbers the caption may quote, and whether the flight is in the frame: its two ends projected to the canvas
  const s = await pg.evaluate(() => { const O = window.Bonsai.oplog, a = O._geomOps().slice(0, O.cursor), st = a.filter(o => o.op_type === 'GEOM_STAIR').pop(); return st ? { id: st.id, cuts: a.filter(o => o.op_type === 'GEOM_CUT' && o.parameters.stair === st.id).map(o => o.parameters.parent) } : null; });
  const ends = await pg.evaluate((x, y, z, run, zt, D) => { const r = window.A.renderer.domElement.getBoundingClientRect(), p = (a, b, c) => window.__c.px(a, b, c).map(Math.round); return { foot: p(x, y, z), top: p(x + D[0] * run, y + D[1] * run, zt), canvas: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; }, row.at[0], row.at[1], q.z, run, zTop, row.dir);
  const inFrame = (p, c) => p[0] > c[0] + 20 && p[0] < c[0] + c[2] - 20 && p[1] > c[1] + 20 && p[1] < c[1] + c[3] - 20;
  const panel = await pg.evaluate(() => { const e = document.getElementById('edit-report'); return e && e.style.display !== 'none' ? { rows: [...e.querySelectorAll('[data-row=opening]')].length, box: (b => [b.left, b.top, b.width, b.height].map(Math.round))(e.getBoundingClientRect()) } : null; });
  console.log('§GUIDE-STAIR stair=#' + (s && s.id) + ' cut=[' + (s && s.cuts) + '] risers=' + N + ' run=' + run + ' rise=' + q.rise.toFixed(3) + ' levels=' + q.name + '>' + q.top + ' hidden-above=' + hid + ' at=' + JSON.stringify(row.at.map(v => +v.toFixed(3))) + ' dir=' + JSON.stringify(row.dir.map(v => +v.toFixed(4))) + ' cam=' + JSON.stringify(cam) + ' foot-px=' + ends.foot + ' top-px=' + ends.top + ' canvas=' + ends.canvas + ' panel=' + JSON.stringify(panel));
  t.assert('G2 both ends of the flight are inside the frame and the panel is shown with its opened floors', inFrame(ends.foot, ends.canvas) && inFrame(ends.top, ends.canvas) && panel && panel.rows === (s ? s.cuts.length : -1) && panel.rows > 0, 'foot=' + ends.foot + ' top=' + ends.top + ' panel=' + JSON.stringify(panel));
  await t.shot('opening');
  const out = path.join(__dirname, 'e2e_shots', 'GUIDE-STAIR-opening.png');
  t.assert('G3 the frame is written', fs.existsSync(out) && fs.statSync(out).size > 20000, out + ' bytes=' + (fs.existsSync(out) ? fs.statSync(out).size : 0));
}, { protocolTimeout: 600000 });
