#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-PICK-JOINED (prompts/SPEC_LEVELS_JOINS.md §2b). Read the log after every run; an exit code is not evidence.
 * ISSUE: "Pick walls refuses walls drawn in separate gestures and walls drawn the other way round, and a room move opens a separate-gesture corner".
 * Duplex opened; the real Wall and Slab tools (Pick walls = a click on a wall), Shift+M; one GEOM_ROOM_MOVE row through oplog.commit (the row the room
 * drag writes). Numbers: the slab row's ring, exact B-rep volumes, per-fid hashes. A claim that judged nothing prints INCONCLUSIVE.
 *   P1 four walls in four gestures (corner snaps), the fourth drawn backwards → floor by Pick walls on wall 1 = ONE GEOM_SLAB, ring area = (Lx − t)(Ly − t)
 *      from the axes (≤1e-6 rel). RED on main: refused pick-walls-not-closed.
 *   P2 an open L of two gestures → Pick walls refused, 0 rows (control)
 *   P3 the L moved by one GEOM_ROOM_MOVE stays joined: union = Σ = the closed L (≤1e-6 rel). RED on main: the corner opens.
 *   P4 a one-gesture rectangle mirrored (Shift+M) → floor by Pick walls: area = the inner rectangle, its box = the mirrored one (≤1e-6)
 *   P5 incremental = cold full replay after P1
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_pick_joined.js > log 2>&1
 */
'use strict';
const path = require('path'), os = require('os'), fs = require('fs');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'pick_joined');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = 0.2, H = 3;

runE2E('W-PICK-JOINED', async (t) => {
  const pg = t.pg; fs.mkdirSync(OUT, { recursive: true });
  const inc = (name, why) => { console.log('§PJ INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const settle = (mark, ms) => t.foldSettled(mark, ms || 90000);
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode, kind: window.DesignerWall.kind } : null);
  const toolOn = async (tool) => { const s = await DW(); if (!(s && s.active && s.tool === tool)) { const m = t.slog.length; await t.clickSel('#b-' + tool); await waitLine(/§(WALL|SLAB|ROOF) tool on/, m, 60000); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await t.clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } };
  const setKind = async (k) => { for (let i = 0; i < 4 && (await DW()).kind !== k; i++) { await t.clickSel('#b-slabkind'); await sleep(120); } };
  await pg.evaluate(() => {
    window.__pj = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; m.updateMatrixWorld(true); const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      verts(f) { const m = this.mesh(f); if (!m) return null; m.updateMatrixWorld(true); const p = m.geometry.attributes.position, v = new window.THREE.Vector3(), out = [];
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); out.push([v.x, v.y, v.z]); } return out; },
      hull(f) { const v = this.verts(f); return v && window.WallGeom ? window.WallGeom.planHull(v.map(q => [q[0], q[1]])) : null; },
      len() { return window.Bonsai.oplog._allGeom().length; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), p: o.p || o.parameters })); },
      solidAt(f, x, y, z, alongX) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m);
        const o = new window.THREE.Vector3(alongX ? x : b.min.x - 1, alongX ? b.min.y - 1 : y, z), d = new window.THREE.Vector3(alongX ? 0 : 1, alongX ? 1 : 0, 0);
        return new window.THREE.Raycaster(o, d, 0, 50).intersectObject(m, false).length > 0; },
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.updateMatrixWorld(true); const b = new window.THREE.Box3().setFromObject(m), r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0].join(','); out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
      async vols(fids) { const q = await window.Bonsai.queryFeatures(fids, { volume: true, union: true }); return { volumes: q.volumes, sum: fids.reduce((a, f) => a + (q.volumes[f] || 0), 0), union: q.union }; },
    };
  });
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__pj.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const len = () => pg.evaluate(() => window.__pj.len());
  const rowsFrom = (n) => pg.evaluate(n0 => window.__pj.rows(n0), n);
  const ctrl = async (k) => { await blur(); await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control'); };
  const rel = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));
  const gesture = async (pts, endKey) => { const n0 = await len(), mark = t.slog.length; for (const p of pts) await click(p[0], p[1], p[2]); if (endKey) await pg.keyboard.press(endKey);
    const l = await waitLine(/^§(SLAB|ROOF|WALL) commit |^§(SLAB|ROOF|WALL)-REFUSE /, mark, 30000); if (l && / commit /.test(l)) await settle(mark); return { line: l, rows: await rowsFrom(n0) }; };
  // the reflection of a plan point about the line through a, b
  const reflect = (L, p) => { const ux = L[1][0] - L[0][0], uy = L[1][1] - L[0][1], l2 = ux * ux + uy * uy, k = ((p[0] - L[0][0]) * ux + (p[1] - L[0][1]) * uy) / l2, fx = L[0][0] + k * ux, fy = L[0][1] + k * uy; return [2 * fx - p[0], 2 * fy - p[1]]; };
  const rbox = (L, b) => { const c = [[b[0], b[1]], [b[3], b[1]], [b[3], b[4]], [b[0], b[4]]].map(q => reflect(L, q)), xs = c.map(q => q[0]), ys = c.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), b[2], Math.max(...xs), Math.max(...ys), b[5]]; };
  const boxErr = (a, b) => (a && b) ? Math.max(...a.map((v, i) => Math.abs(v - b[i]))) : Infinity;
  const hausdorff = (A, B) => { const d1 = (P, Q) => { let w = 0; for (const p of P) { let m = Infinity; for (const q of Q) { const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < m) m = d; if (m < 1e-7) break; } if (m > w) w = m; } return w; }; return Math.max(d1(A, B), d1(B, A)); };
  const meet = (a, b) => { const ua = [a[1][0] - a[0][0], a[1][1] - a[0][1]], ub = [b[1][0] - b[0][0], b[1][1] - b[0][1]], den = ua[0] * ub[1] - ua[1] * ub[0]; if (Math.abs(den) < 1e-12) return null; const tt = ((b[0][0] - a[0][0]) * ub[1] - (b[0][1] - a[0][1]) * ub[0]) / den; return [a[0][0] + tt * ua[0], a[0][1] + tt * ua[1]]; };

  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await settle(0, 180000);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 6), Math.floor(all.min.y) + 8]; });
  console.log('§PJ SETUP clear ground ' + gx + ',' + gy);
  const wall = async (p0, p1, tag) => {
    await toolOn('wall'); await setMode('line'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', String(H));
    await pg.evaluate((x, y) => window.__pj.plan(x, y, 22), (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
    const g = await gesture([p0, p1]); await toolOff();
    const r = g.rows.find(x => x.op_type === 'GEOM_WALL'); console.log('§PJ wall ' + tag + ' ' + (g.line || '(no §WALL line)').slice(0, 100) + ' axis=' + JSON.stringify(r && r.p.axis.line));
    return r ? { id: r.id, ax: r.p.axis.line } : null;
  };
  // the hull corner of wall w nearest a point (the Wall tool's corner snap lands there)
  const corner = async (w, p) => { const h = await pg.evaluate(f => window.__pj.hull(f), w.id); return h.slice().sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0]; };
  const pick = async (x, y, kind) => { await toolOn('slab'); await setKind(kind || 'floor'); await setMode('pick'); await typeIn('#dim-slab-t', '0.15');
    await pg.evaluate((a, b) => window.__pj.plan(a, b, 22), x, y); const g = await gesture([[x, y]]); await toolOff(); return g; };
  const area = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s / 2); };
  // ═════ P1 four gestures, the fourth backwards ═════
  const X0 = gx, Y0 = gy, LX = 6, LY = 4;
  const w1 = await wall([X0, Y0], [X0 + LX, Y0], 'w1');
  const c1 = w1 && await corner(w1, [X0 + LX, Y0 + T / 2]); const w2 = c1 && await wall(c1, [c1[0], Y0 + LY], 'w2');
  const c2 = w2 && await corner(w2, [X0 + LX - T / 2, Y0 + LY]); const w3 = c2 && await wall(c2, [X0, c2[1]], 'w3');
  const c4a = w1 && await corner(w1, [X0, Y0 + T / 2]), c3 = w3 && await corner(w3, [X0, Y0 + LY - T / 2]);
  const w4 = c4a && c3 ? await wall(c4a, c3, 'w4 (backwards)') : null;
  let S1 = null;
  if (!w1 || !w2 || !w3 || !w4) inc('P1', 'the four walls did not commit');
  else {
    const g = await pick(X0 + LX / 2, Y0); const sl = g.rows.find(r => r.op_type === 'GEOM_SLAB'), pl = t.slog.slice(-60).filter(l => /pick walls=/.test(l)).pop() || '';
    const ax = [w1.ax, w2.ax, w3.ax, w4.ax], xs = [meet(ax[0], ax[1]), meet(ax[1], ax[2]), meet(ax[2], ax[3]), meet(ax[3], ax[0])];
    const Lx = Math.hypot(xs[0][0] - xs[3][0], xs[0][1] - xs[3][1]), Ly = Math.hypot(xs[1][0] - xs[0][0], xs[1][1] - xs[0][1]), want = (Lx - T) * (Ly - T);
    const ring = sl && (sl.p.boundary || sl.p.footprint || sl.p.outline || {}).points, got = ring ? area(ring) : null;
    console.log('§PJ P1 ' + (g.line || '(no line)').slice(0, 200) + ' | ' + pl.slice(0, 200) + ' ring=' + JSON.stringify(ring) + ' area=' + got + ' want=' + want + ' keys=' + JSON.stringify(sl && Object.keys(sl.p)));
    t.assert('P1 four walls of four gestures (the fourth backwards) → Pick walls = ONE GEOM_SLAB, ring area = (Lx − t)(Ly − t) (≤1e-6 rel)', g.rows.length === 1 && !!sl && got != null && rel(got, want) <= 1e-6, JSON.stringify({ rows: g.rows.length, got, want }));
    t.assert('P1 the chain was followed over joined corners with one wall reversed (§… pick … reversed=1)', /reversed=1\b/.test(pl), pl.slice(0, 160));
    if (sl) { const r = await pg.evaluate(() => window.__pj.parity()); console.log('§PJ P5 PAR fids=' + r.fids + ' differ=' + r.ndiff);
      t.assert('P5 incremental = cold full replay after the slab', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' differ'); }
    else inc('P5', 'no slab to compare');
  }
  // ═════ P2 an open L, P3 the L moved by a room move ═════
  const a1 = await wall([X0, Y0 + 8], [X0 + 4, Y0 + 8], 'a1'), ca = a1 && await corner(a1, [X0 + 4, Y0 + 8 + T / 2]), a2 = ca && await wall(ca, [ca[0], ca[1] + 3], 'a2');
  if (!a1 || !a2) { inc('P2', 'the L did not commit'); inc('P3', 'the L did not commit'); }
  else {
    const g = await pick(X0 + 2, Y0 + 8);
    console.log('§PJ P2 ' + (g.line || '(no line)').slice(0, 200) + ' rows=' + g.rows.length);
    t.assert('P2 Pick walls on an open L is refused pick-walls-not-closed, 0 rows', /pick-walls-not-closed/.test(g.line || '') && g.rows.length === 0, (g.line || '').slice(0, 120));
    const X = meet(a1.ax, a2.ax), far = (ax) => Math.max(Math.hypot(ax[0][0] - X[0], ax[0][1] - X[1]), Math.hypot(ax[1][0] - X[0], ax[1][1] - X[1])), want = T * H * (far(a1.ax) + far(a2.ax));
    const n0 = await len(), m = t.slog.length;
    await pg.evaluate(ids => window.Bonsai.oplog.commit({ op_type: 'GEOM_ROOM_MOVE', parameters: { dx: 2, dy: 1, dz: 0, members: ids.map(f => ({ featureId: f })) } }), [a1.id, a2.id]);
    await pg.evaluate(() => window.Bonsai.oplog._foldUpto(window.Bonsai.oplog.cursor)); await settle(m);
    const v = await pg.evaluate(ids => window.__pj.vols(ids), [a1.id, a2.id]), rows = await rowsFrom(n0);
    console.log('§PJ P3 rows=' + JSON.stringify(rows.map(r => r.op_type)) + ' Σ=' + v.sum + ' union=' + v.union + ' closedL=' + want + ' | ' + (t.slog.slice(m).filter(l => /§WALL-JOINS fold/.test(l)).pop() || '(no §WALL-JOINS line)').slice(0, 200));
    t.assert('P3 the L moved by one GEOM_ROOM_MOVE stays joined: union = Σ = the closed L (≤1e-6 rel)', rows.length === 1 && rel(v.sum, v.union) <= 1e-6 && rel(v.union, want) <= 1e-6, JSON.stringify({ sum: v.sum, union: v.union, want }));
  }
  // ═════ P4 a mirrored rectangle ═════
  if (!(await pg.evaluate(() => !!window.__commitMirror))) inc('P4', 'no mirror on this page');
  else {
    await toolOn('wall'); await setMode('rect'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', String(H));
    await pg.evaluate((x, y) => window.__pj.plan(x, y, 22), X0 + 3, Y0 + 15); const gr = await gesture([[X0, Y0 + 14], [X0 + 5, Y0 + 17]]); await toolOff();
    const ids = gr.rows.filter(r => r.op_type === 'GEOM_WALL').map(r => r.id);
    const m = t.slog.length; await pg.evaluate((a, L) => window.__commitMirror(a, L), ids, [[X0 + 7, Y0 + 14], [X0 + 7, Y0 + 15]]); await waitLine(/^§MIRROR commit |^§MIRROR-REFUSE /, m, 20000); await settle(m);
    const g = await pick(2 * (X0 + 7) - (X0 + 2.5), Y0 + 14), sl = g.rows.find(r => r.op_type === 'GEOM_SLAB');
    const ring = sl && (sl.p.boundary || sl.p.footprint || sl.p.outline || {}).points, want = (5 - T) * (3 - T), xs = ring ? ring.map(p => p[0]) : [], ys = ring ? ring.map(p => p[1]) : [];
    const box = ring ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null, wbox = [2 * (X0 + 7) - (X0 + 5) + T / 2, Y0 + 14 + T / 2, 2 * (X0 + 7) - X0 - T / 2, Y0 + 17 - T / 2];
    console.log('§PJ P4 ' + (g.line || '(no line)').slice(0, 160) + ' box=' + JSON.stringify(box) + ' want=' + JSON.stringify(wbox) + ' area=' + (ring && area(ring)) + ' want=' + want);
    t.assert('P4 Pick walls on a mirrored rectangle: area = the inner rectangle, box = the mirrored one (≤1e-6)', !!ring && rel(area(ring), want) <= 1e-6 && box.every((v, i) => Math.abs(v - wbox[i]) <= 1e-6), JSON.stringify({ box, wbox }));
  }
}, { protocolTimeout: 600000 });
