#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-WALL-SNAP (prompts/SPEC_DESIGNER_PARITY.md §1b WALL-SNAP). Read the log after every run; an exit code is not evidence.
 * ISSUE: "the drawing tools cannot start a wall on the building's own corner or face — the teaser's snap is not built": the Wall tool snaps to the
 * grid only, and Move's snap reads axis-aligned boxes, whose corners are empty space on Hospital's diagonal outline walls.
 * Real Open of Hospital, the real Wall tool, real canvas clicks. Every check is independent of the snap's own hull code:
 *   (target, selection only: the longest DIAGONAL wall whose plan outline has 4 corners = straight; its face found by a horizontal ray)
 *   S1 CORNER  a click 0.15 m outward of a corner of a DIAGONAL exterior wall → the drawn wall starts ON a vertex of a wall mesh (≤1e-6 m).
 *              RED (main): the start is the clicked point, ~0.15 m from any wall vertex.
 *   S2 FACE    a click 0.15 m outside the middle of that wall's long face → the start lies on the wall's outline: a vertical ray 1 mm inside the
 *              point hits that wall's mesh, 1 mm outside misses. RED (main): both miss.
 *   S3 GRID    a click > 1 m from every wall → the start = what main gives (the shipped grid snap of the click, or the click itself).
 *   S4 MARKER  hovering 0.15 m off the corner shows the snap marker (window.__snapMarkerShown); hovering 5 m away hides it.
 *   cost       the §WALL-SNAP index line (walls, verts, corners, ms) — recorded, not asserted.
 * A check with nothing to judge (no diagonal wall found, no commit) prints INCONCLUSIVE (= not passed).
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_wall_snap.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const T6 = 1e-6;
const inc = (t, name, why) => { console.log('§WS INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-WALL-SNAP', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };

  await t.open('Hospital');
  { const t1 = Date.now(); let last = -1, same = 0; while (Date.now() - t1 < 180000) { const n = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length); if (n > 1000 && n === last) { if (++same >= 4) break; } else same = 0; last = n; await sleep(1500); } }
  await t.foldSettled(0, 120000);
  await pg.evaluate(() => {
    window.__ws = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return true; },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      walls() {   // the wall meshes, by the shipped class map (inserts + drawn walls) and the shipped wall classes
        const ID = window.Bonsai.itemdrag, cls = ID._buildInsertMaps().classByFid, W = ID.HOST_CLASSES.WALL;
        return window.Bonsai.group().children.filter(o => o.isMesh && o.userData.featureId != null && W.indexOf(cls[o.userData.featureId]) >= 0);
      },
      xy(m) { const p = m.geometry.attributes.position, v = new window.THREE.Vector3(), out = []; m.updateMatrixWorld(true); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); out.push([v.x, v.y]); } return out; },
      nearestVertex(x, y) { let best = Infinity, fid = null; for (const m of this.walls()) for (const q of this.xy(m)) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; fid = m.userData.featureId; } } return { d: best, fid }; },
      // the target (SELECTION only — the checks below never read a hull): the longest DIAGONAL wall (AABB ≥ 2 m on both plan axes) whose plan
      // outline has exactly 4 corners (a straight wall; a bent or curved facade has more). Its corner A = an outline corner; its long direction u =
      // its longest outline edge; n = the normal pointing away from the building's centre. The outer face at the middle is found by a HORIZONTAL
      // ray from outside toward −n at mid-height (the mesh itself, not the outline).
      pick() {
        const all = new window.THREE.Box3(); window.Bonsai.group().children.forEach(o => { if (o.isMesh) all.expandByObject(o); });
        const C = [(all.min.x + all.max.x) / 2, (all.min.y + all.max.y) / 2];
        // the witness's OWN hull (monotone chain + collinear drop), so selection does not lean on the code under test and runs on main too
        const hullOf = (pts) => { const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
          for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 1e-12) lo.pop(); lo.push(p); }
          for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 1e-12) hi.pop(); hi.push(p); }
          lo.pop(); hi.pop(); const H = lo.concat(hi);
          for (let g = 0; g < H.length && H.length > 3;) { const a = H[(g + H.length - 1) % H.length], b = H[g], c = H[(g + 1) % H.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L > 0 && Math.abs(cr(a, c, b)) / L < 1e-4) H.splice(g, 1); else g++; }
          return H; };
        const WG = { planHull: hullOf };
        let best = null;
        for (const m of this.walls()) { const b = new window.THREE.Box3().setFromObject(m); if (b.max.x - b.min.x < 2 || b.max.y - b.min.y < 2) continue;
          const h = WG.planHull(this.xy(m)); if (h.length !== 4) continue;
          let e = null; for (let i = 0; i < 4; i++) { const a = h[i], c = h[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (!e || L > e.L) e = { a, c, L }; }
          if (!best || e.L > best.e.L) best = { m, h, e, z: (b.min.z + b.max.z) / 2 }; }
        if (!best) return null;
        const h = best.h, M = [(h[0][0] + h[1][0] + h[2][0] + h[3][0]) / 4, (h[0][1] + h[1][1] + h[2][1] + h[3][1]) / 4];
        const ux = (best.e.c[0] - best.e.a[0]) / best.e.L, uy = (best.e.c[1] - best.e.a[1]) / best.e.L;
        let nx = -uy, ny = ux; if ((M[0] - C[0]) * nx + (M[1] - C[1]) * ny < 0) { nx = -nx; ny = -ny; }
        const m = best.m; m.updateMatrixWorld(true);
        const hit = new window.THREE.Raycaster(new window.THREE.Vector3(M[0] + nx * 10, M[1] + ny * 10, best.z), new window.THREE.Vector3(-nx, -ny, 0), 0, 20).intersectObject(m, false)[0];
        if (!hit) return null;
        const F = [hit.point.x, hit.point.y];
        let A = h[0]; for (const q of h) if (q[0] < A[0]) A = q;
        let cx = A[0] - M[0], cy = A[1] - M[1]; const cl = Math.hypot(cx, cy); cx /= cl; cy /= cl;
        return { fid: m.userData.featureId, L: best.e.L, A, M, F, n: [nx, ny], cdir: [cx, cy], bbox: [all.min.x, all.min.y, all.max.x, all.max.y] };
      },
      rayHits(fid, x, y) { const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === fid); if (!m) return null; m.updateMatrixWorld(true);
        return new window.THREE.Raycaster(new window.THREE.Vector3(x, y, 200), new window.THREE.Vector3(0, 0, -1), 0, 400).intersectObject(m, false).length > 0; },
      lastWall(n0) { const ops = window.Bonsai.oplog._geomOps().slice(n0).filter(o => o.op_type === 'GEOM_WALL'); const P = ops[0] && ops[0].parameters; return P && P.axis && P.axis.line ? { id: ops[0].id, a: P.axis.line[0], b: P.axis.line[1] } : null; },
      len() { return window.Bonsai.oplog._geomOps().length; },
      grid(x, y) { const G = window.Bonsai.grid; if (G && G.snap) { const s = G.snap(x, y); return [s.x, s.y]; } return [x, y]; },
    };
  });
  // the Wall tool, line mode, typed t / h
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 60000);
  await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
  for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'line'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  const W = await pg.evaluate(() => window.__ws.pick());
  console.log('§WS target ' + JSON.stringify(W && { fid: W.fid, L: +W.L.toFixed(2), A: W.A.map(v => +v.toFixed(3)), F: W.F.map(v => +v.toFixed(4)), n: W.n.map(v => +v.toFixed(4)) }));
  if (!W) { ['S1', 'S2', 'S3', 'S4'].forEach(k => inc(t, k, 'no diagonal wall on this building')); return; }

  const clickAt = async (x, y) => { const p = await pg.evaluate((a, b) => window.__ws.px(a, b, 0), x, y); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const hover = async (x, y) => { const p = await pg.evaluate((a, b) => window.__ws.px(a, b, 0), x, y); await pg.mouse.move(p[0] + 3, p[1] + 3); await sleep(80); await pg.mouse.move(p[0], p[1]); await sleep(300); };
  // one wall: start at s (the click under test), end 4 m further along `away` (free space); returns the committed start and the §WALL-SNAP lines
  const drawFrom = async (s, away) => {
    await pg.evaluate((x, y) => window.__ws.plan(x, y, 16), s[0], s[1]);
    const n0 = await pg.evaluate(() => window.__ws.len()), mark = t.slog.length;
    await clickAt(s[0], s[1]); await clickAt(s[0] + away[0] * 4, s[1] + away[1] * 4);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, mark, 30000); if (l && / commit /.test(l)) await t.foldSettled(mark, 60000);
    const w = await pg.evaluate(n => window.__ws.lastWall(n), n0);
    return { line: l, w, snaps: t.slog.slice(mark).filter(x => /^§WALL-SNAP kind=/.test(x)) };
  };

  // ═════ S4 marker (hover only, before any click) ═════
  { const off = [W.A[0] + W.cdir[0] * 0.15, W.A[1] + W.cdir[1] * 0.15];
    await pg.evaluate((x, y) => window.__ws.plan(x, y, 16), off[0], off[1]);
    await hover(off[0], off[1]); const near = await pg.evaluate(() => !!window.__snapMarkerShown);
    await hover(off[0] + W.cdir[0] * 5, off[1] + W.cdir[1] * 5); const far = await pg.evaluate(() => !!window.__snapMarkerShown);
    console.log('§WS S4 marker near=' + near + ' far=' + far);
    t.assert('S4 MARKER hovering 0.15 m off a wall corner shows the snap marker; 5 m away it is hidden', near === true && far === false, 'near=' + near + ' far=' + far); }

  // ═════ S1 corner ═════
  { const s = [W.A[0] + W.cdir[0] * 0.15, W.A[1] + W.cdir[1] * 0.15];
    const r = await drawFrom(s, W.cdir);
    if (!r.w) inc(t, 'S1 CORNER', 'no wall committed (' + (r.line || 'no line') + ')');
    else { const nv = await pg.evaluate((x, y) => window.__ws.nearestVertex(x, y), r.w.a[0], r.w.a[1]);
      console.log('§WS S1 click=' + s.map(v => v.toFixed(4)) + ' start=' + r.w.a.map(v => v.toFixed(6)) + ' nearestWallVertex d=' + nv.d.toExponential(3) + ' fid=' + nv.fid + ' | ' + (r.snaps[0] || '(no §WALL-SNAP line)'));
      t.assert('S1 CORNER a click 0.15 m off a corner of a diagonal wall starts the drawn wall ON a wall-mesh vertex (≤1e-6 m)', nv.d <= T6, 'd=' + nv.d.toExponential(3) + ' fid=' + nv.fid); } }

  // ═════ S2 face ═════
  { const s = [W.F[0] + W.n[0] * 0.15, W.F[1] + W.n[1] * 0.15];   // 0.15 m outside the face the horizontal ray found
    const r = await drawFrom(s, W.n);
    if (!r.w) inc(t, 'S2 FACE', 'no wall committed (' + (r.line || 'no line') + ')');
    else { const a = r.w.a, inn = await pg.evaluate((f, x, y) => window.__ws.rayHits(f, x, y), W.fid, a[0] - W.n[0] * 0.001, a[1] - W.n[1] * 0.001), out = await pg.evaluate((f, x, y) => window.__ws.rayHits(f, x, y), W.fid, a[0] + W.n[0] * 0.001, a[1] + W.n[1] * 0.001);
      console.log('§WS S2 click=' + s.map(v => v.toFixed(4)) + ' start=' + a.map(v => v.toFixed(6)) + ' ray 1mm inside hits=' + inn + ' 1mm outside hits=' + out + ' | ' + (r.snaps[0] || '(no §WALL-SNAP line)'));
      t.assert('S2 FACE a click 0.15 m outside the long face starts the wall ON the face (1 mm inside hits the wall, 1 mm outside misses)', inn === true && out === false, 'inside=' + inn + ' outside=' + out); } }

  // ═════ S3 grid unchanged (far from every wall) ═════
  { const s = [W.bbox[0] - 30.37, W.bbox[1] - 30.41];
    const want = await pg.evaluate((x, y) => window.__ws.grid(x, y), s[0], s[1]);
    const r = await drawFrom(s, [-1, 0]);
    if (!r.w) inc(t, 'S3 GRID', 'no wall committed (' + (r.line || 'no line') + ')');
    else { const d = Math.hypot(r.w.a[0] - want[0], r.w.a[1] - want[1]);
      console.log('§WS S3 click=' + s.map(v => v.toFixed(4)) + ' start=' + r.w.a.map(v => v.toFixed(6)) + ' want (shipped grid snap of the click)=' + want.map(v => v.toFixed(6)) + ' d=' + d.toExponential(3) + ' | ' + (r.snaps[0] || '(no §WALL-SNAP line)'));
      t.assert('S3 GRID a click > 1 m from every wall starts where main starts it (the shipped grid snap)', d <= T6, 'd=' + d.toExponential(3)); } }

  const ix = t.slog.filter(l => /^§WALL-SNAP index /.test(l)).pop();
  console.log('§WS cost ' + (ix || '(no §WALL-SNAP index line — main has no snap index)'));
}, { protocolTimeout: 1800000 });
