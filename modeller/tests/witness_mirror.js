#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-MIRROR (prompts/SPEC_LEVELS_JOINS.md §3b.1). Read the log after every run; an exit code is not evidence.
 * ISSUE: "drawn walls, slabs and roofs cannot be mirrored: a symmetric design is drawn twice" (§3 step 0: no control).
 * Duplex opened (it holds the doors), clear ground east of it; the real Wall / Slab / Roof tools; a Duplex door Copied into a drawn wall (the
 * shipped copy-into-wall: INSERT + CUT + LINK); the real selection hook (Bonsai.selectMany = shift-click's set), Shift+M and two real clicks on the
 * work plane; Ctrl+Z / Ctrl+Y. Numbers: mesh vertex sets, AABBs, exact B-rep volumes (Bonsai.queryFeatures), IfcOpenShell. A claim that judged
 * nothing prints INCONCLUSIVE.
 *   M1 an L of two gestures (B starts on A's end corner: a derived join), a door in A, a floor and a hip roof, selected; Shift+M, two clicks on a 45°
 *      line → ONE GEOM_MIRROR row (members = the 4, riders = the door). RED on main: Shift+M arms Move, no mirror row.
 *   M2 each member's mesh = its mesh before reflected about the row's line (two-way Hausdorff of the vertex sets ≤1e-5 m); B-rep volume equal (≤1e-9 rel)
 *   M3 the door: box = the reflected box (≤1e-5); in the mirrored hole (a ray through the hole centre across the wall misses it); swing side kept (the
 *      across-wall offset of its vertex centroid from its box centre = the reflected one, ≤1e-4); its hand kept (along-wall offset NOT reversed;
 *      INCONCLUSIVE if the door is symmetric along the wall)
 *   M4 the L stays joined: Σ and union of A, B unchanged by the mirror (≤1e-6 rel) and Σ = union; §WALL-JOINS names no broken join of A / B
 *   M5 one Ctrl+Z → every fid identical to before the mirror; Ctrl+Y → identical to after
 *   M6 incremental = cold full replay after the mirror (per fid)
 *   M7 export: IfcOpenShell reads the mirrored wall A, floor and roof at their on-screen volumes and world boxes (≤1e-4), 0 statements on them
 *   M8 refused, 0 rows: nothing selected; an opened Duplex wall (not-drawn); two clicks on one point (line-too-short)
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_mirror.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'mirror');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = 0.2, H = 3;

runE2E('W-MIRROR', async (t) => {
  const pg = t.pg; fs.mkdirSync(OUT, { recursive: true });
  const inc = (name, why) => { console.log('§MI INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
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
    window.__mi = {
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
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__mi.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const len = () => pg.evaluate(() => window.__mi.len());
  const rowsFrom = (n) => pg.evaluate(n0 => window.__mi.rows(n0), n);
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
  console.log('§MI SETUP clear ground ' + gx + ',' + gy + ' page Shift+M handler=' + await pg.evaluate(() => !!window.__commitMirror));
  // ═════ setup: an L of two gestures, a door in A, a floor, a hip roof ═════
  const wall = async (p0, p1, tag) => {
    await toolOn('wall'); await setMode('line'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', String(H));
    await pg.evaluate((x, y) => window.__mi.plan(x, y, 20), (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
    const g = await gesture([p0, p1]); await toolOff();
    const r = g.rows.find(x => x.op_type === 'GEOM_WALL'); console.log('§MI wall ' + tag + ' ' + (g.line || '(no §WALL line)').slice(0, 120) + ' axis=' + JSON.stringify(r && r.p.axis.line));
    return r ? { id: r.id, ax: r.p.axis.line } : null;
  };
  const A = await wall([gx, gy + 2], [gx + 5, gy + 2], 'A');
  const hA = A ? await pg.evaluate(f => window.__mi.hull(f), A.id) : null, endA = A && A.ax[1];
  const cA = hA ? hA.slice().sort((p, q) => Math.hypot(p[0] - endA[0], p[1] - (endA[1] + T / 2)) - Math.hypot(q[0] - endA[0], q[1] - (endA[1] + T / 2)))[0] : null;
  const B = cA ? await wall(cA, [cA[0], cA[1] + 3], 'B') : null;
  // a Duplex door copied into A (the shipped copy-into-wall)
  let D = null, DC = null;
  if (A) {
    const door = await pg.evaluate(() => { const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
      const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => byId.get(o.parameters.slide.fillingFid)).find(fo => fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash);
      return c ? c.id : null; });
    await pg.evaluate(f => window.Bonsai.select(f), door); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((x, y) => window.__mi.plan(x, y, 20), gx + 2.5, gy + 2);
    const n0 = await len(), m = t.slog.length; { const p = await pg.evaluate((x, y) => window.__mi.px(x, y, 3), gx + 1.5, gy + 2); await pg.mouse.click(p[0], p[1]); }
    const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await settle(m, 60000); await pg.keyboard.press('Escape'); await sleep(200);
    const din = await rowsFrom(n0); D = (din.find(r => r.op_type === 'GEOM_INSERT') || {}).id; DC = din.find(r => r.op_type === 'GEOM_CUT') || null;
    console.log('§MI door source=' + door + ' ' + (il || '(no line)').slice(0, 160) + ' copy=' + D + ' placement=' + JSON.stringify(D != null ? (din.find(r => r.id === D) || {}).p.placement : null));
  }
  // a floor (rectangle) and a hip roof (rectangle, Enter)
  await toolOn('slab'); await setKind('floor'); await setMode('rect'); await typeIn('#dim-slab-t', '0.2');
  await pg.evaluate((x, y) => window.__mi.plan(x, y, 20), gx + 2.5, gy + 5);
  const gF = await gesture([[gx + 0.5, gy + 3.5], [gx + 3.5, gy + 6]]); const F = (gF.rows.find(r => r.op_type === 'GEOM_SLAB') || {}).id;
  await toolOn('roof'); await setMode('rect'); await typeIn('#dim-roof-t', '0.2'); await typeIn('#dim-roof-pitch', '30'); await typeIn('#dim-roof-oh', ''); await typeIn('#dim-roof-z', '3');
  const gR = await gesture([[gx + 0.5, gy + 7], [gx + 4, gy + 9.5]], 'Enter'); const R = (gR.rows.find(r => r.op_type === 'GEOM_ROOF') || {}).id; await toolOff();
  console.log('§MI SETUP A=' + (A && A.id) + ' B=' + (B && B.id) + ' door=' + D + ' hole=' + (DC && DC.id) + ' floor=' + F + ' roof=' + R + ' | ' + (gF.line || '').slice(0, 80) + ' | ' + (gR.line || '').slice(0, 80));
  if (!A || !B || D == null || !DC || F == null || R == null) { inc('SETUP', 'the walls / door / floor / roof did not all commit'); return; }
  const members = [A.id, B.id, F, R], all = members.concat([D]);
  const pre = {}; for (const f of all) pre[f] = { box: await pg.evaluate(x => window.__mi.box(x), f), verts: await pg.evaluate(x => window.__mi.verts(x), f) };
  const vPre = await pg.evaluate(ids => window.__mi.vols(ids), members), vL0 = await pg.evaluate(ids => window.__mi.vols(ids), [A.id, B.id]);
  const S0 = await pg.evaluate(() => window.__mi.snap());
  console.log('§MI PRE L Σ=' + vL0.sum + ' union=' + vL0.union + ' volumes=' + JSON.stringify(vPre.volumes));

  // ═════ M1 Shift+M + two clicks ═════
  const L0 = [[gx + 7, gy], [gx + 9, gy + 2]];
  await pg.evaluate(ids => window.Bonsai.selectMany(ids), members); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await pg.evaluate((x, y) => window.__mi.plan(x, y, 30), gx + 6, gy + 2);
  let n0 = await len(), m = t.slog.length; await blur();
  await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyM'); await pg.keyboard.up('Shift'); await sleep(300);
  const armed = await waitLine(/^§MIRROR armed |^§MIRROR-REFUSE /, m, 5000);
  for (const p of L0) await click(p[0], p[1]);
  const ml = await waitLine(/^§MIRROR commit |^§MIRROR-REFUSE /, m, 20000); if (ml && /commit/.test(ml)) await settle(m);
  await pg.keyboard.press('Escape'); await sleep(200);
  const rows = await rowsFrom(n0), mir = rows.find(r => r.op_type === 'GEOM_MIRROR');
  console.log('§MI M1 armed=' + (armed || '(none)').slice(0, 140) + ' | ' + (ml || '(no §MIRROR line)').slice(0, 220) + ' rows=' + JSON.stringify(rows.map(r => [r.op_type, r.gid])) + ' row=' + JSON.stringify(mir && mir.p));
  const memOk = mir && JSON.stringify((mir.p.members || []).slice().sort()) === JSON.stringify(members.slice().sort()) && (mir.p.riders || []).length === 1 && mir.p.riders[0].fid === D;
  t.assert('M1 Shift+M + two clicks on 4 selected drawn elements = ONE GEOM_MIRROR row (members = the 4, riders = the door)', rows.length === 1 && !!memOk, JSON.stringify(rows.map(r => r.op_type)));
  if (!mir) { ['M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'].forEach(k => inc(k, 'no mirror row (nothing to judge)')); return; }
  const L = mir.p.line;
  // ═════ M2 members reflected ═════
  const vPost = await pg.evaluate(ids => window.__mi.vols(ids), members);
  for (const f of members) {
    const post = await pg.evaluate(x => window.__mi.verts(x), f), want = pre[f].verts.map(q => reflect(L, q).concat([q[2]])), hd = post && want.length ? hausdorff(post, want) : Infinity;
    const vr = rel(vPost.volumes[f], vPre.volumes[f]);
    console.log('§MI M2 fid=' + f + ' verts pre=' + pre[f].verts.length + ' post=' + (post && post.length) + ' hausdorff=' + hd.toExponential(3) + ' vol pre=' + vPre.volumes[f] + ' post=' + vPost.volumes[f]);
    t.assert('M2 #' + f + ' mesh = its mesh before reflected about the line (Hausdorff ≤1e-5 m), B-rep volume equal (≤1e-9 rel)', hd <= 1e-5 && vr <= 1e-9, 'hd=' + hd + ' vol rel=' + vr);
  }
  // ═════ M3 the door ═════
  {
    const b1 = await pg.evaluate(x => window.__mi.box(x), D), want = rbox(L, pre[D].box), e = boxErr(b1, want);
    const cut = DC.p.void, hc = reflect(L, [(cut.c1[0] + cut.c2[0]) / 2, (cut.c1[1] + cut.c2[1]) / 2]), zc = (cut.c1[2] + cut.c2[2]) / 2;
    const bA = await pg.evaluate(x => window.__mi.box(x), A.id), alongX = (bA[3] - bA[0]) > (bA[4] - bA[1]);
    const open = !(await pg.evaluate((f, x, y, z, ax) => window.__mi.solidAt(f, x, y, z, ax), A.id, hc[0], hc[1], Math.min(zc, 1.0), alongX));
    const cen = (V) => { const s = [0, 0]; V.forEach(q => { s[0] += q[0]; s[1] += q[1]; }); return [s[0] / V.length, s[1] / V.length]; };
    const off = (V, b) => { const c = cen(V); return [c[0] - (b[0] + b[3]) / 2, c[1] - (b[1] + b[4]) / 2]; };
    const o0 = off(pre[D].verts, pre[D].box), o1 = off(await pg.evaluate(x => window.__mi.verts(x), D), b1);
    // wall A ran along x before (across = y); the 45° line swaps the axes: after, A runs along y (across = x)
    const ux = (L[1][0] - L[0][0]), uy = (L[1][1] - L[0][1]), ul = Math.hypot(ux, uy), Lin = (v) => { const c = (ux * ux - uy * uy) / (ul * ul), s = 2 * ux * uy / (ul * ul); return [c * v[0] + s * v[1], s * v[0] - c * v[1]]; };
    const acrossWant = Lin([0, o0[1]]), alongTrue = Lin([o0[0], 0]);
    const across1 = alongX ? [0, o1[1]] : [o1[0], 0], along1 = alongX ? [o1[0], 0] : [0, o1[1]];
    console.log('§MI M3 door box=' + JSON.stringify(b1) + ' want=' + JSON.stringify(want) + ' err=' + e + ' holeCentre=' + JSON.stringify(hc) + ' open=' + open + ' offPre=' + JSON.stringify(o0) + ' offPost=' + JSON.stringify(o1) + ' acrossWant=' + JSON.stringify(acrossWant) + ' alongMirror=' + JSON.stringify(alongTrue) + ' rider=' + JSON.stringify(mir.p.riders[0]));
    t.assert('M3 the door: box = the reflected box (≤1e-5 m) and the mirrored hole is open (a ray through its centre misses wall A)', e <= 1e-5 && open, 'err=' + e + ' open=' + open);
    t.assert('M3 the door keeps its swing side: the across-wall offset of its vertex centroid = the reflected one (≤1e-4)', Math.hypot(across1[0] - acrossWant[0], across1[1] - acrossWant[1]) <= 1e-4, JSON.stringify({ across1, acrossWant }));
    if (Math.abs(o0[0]) < 1e-4) inc('M3 HAND', 'the door is symmetric along its wall (|offset| < 1e-4): nothing to judge');
    else t.assert('M3 the door keeps its hand: its along-wall offset is NOT the reflected one (a mesh is never reflected) but its opposite', Math.hypot(along1[0] + alongTrue[0], along1[1] + alongTrue[1]) <= 1e-4, JSON.stringify({ along1, alongTrue }));
  }
  // ═════ M4 joins ═════
  {
    const v = await pg.evaluate(ids => window.__mi.vols(ids), [A.id, B.id]), wj = t.slog.slice(m).filter(l => /§WALL-JOINS fold/.test(l)).pop() || '(no §WALL-JOINS line)';
    const brk = /broken [LT] /.test(wj) && new RegExp('broken [LT] (' + A.id + '/' + B.id + '|' + B.id + '/' + A.id + ')').test(wj);
    console.log('§MI M4 Σ=' + v.sum + ' union=' + v.union + ' before Σ=' + vL0.sum + ' union=' + vL0.union + ' | ' + wj.slice(0, 260));
    t.assert('M4 the L stays joined: Σ and union of A, B unchanged (≤1e-6 rel), Σ = union, no broken join of A / B', rel(v.sum, vL0.sum) <= 1e-6 && rel(v.union, vL0.union) <= 1e-6 && rel(v.sum, v.union) <= 1e-6 && !brk, JSON.stringify({ sum: v.sum, union: v.union, brk }));
  }
  const S1 = await pg.evaluate(() => window.__mi.snap());
  // ═════ M6 parity ═════
  { const r = await pg.evaluate(() => window.__mi.parity()); console.log('§MI M6 PAR fids=' + r.fids + ' differ=' + r.ndiff + ' ' + JSON.stringify(r.diff) + ' | ' + (t.slog.slice(m).filter(x => /§FOLD-INCR changed=|§FOLD-INCR-FALLBACK/.test(x)).shift() || 'no §FOLD-INCR line'));
    t.assert('M6 incremental scene after the mirror = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' differ'); }
  // ═════ M7 export ═════
  {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const f = path.join(OUT, 'M7_mirror.ifc'); fs.writeFileSync(f, Buffer.from(ex, 'base64'));
    const names = ['Wall ' + A.id, 'Wall ' + B.id, 'Floor ' + F, 'Roof ' + R], fids = [A.id, B.id, F, R];
    const r = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'mirror_ifc.py'), f].concat(names), { encoding: 'utf8', maxBuffer: 1 << 26 });
    let j = null; try { j = JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { j = { error: (r.stderr || '').slice(-300) }; }
    const scr = await pg.evaluate(x => window.__mi.vols(x), fids), bad = [];
    for (let i = 0; i < names.length; i++) { const p = j && j.products && j.products[names[i]], b = await pg.evaluate(x => window.__mi.box(x), fids[i]);
      const ok = p && typeof p.volume === 'number' && rel(p.volume, scr.volumes[fids[i]]) <= 1e-4 && boxErr(p.box, b) <= 1e-4; if (!ok) bad.push([names[i], p, scr.volumes[fids[i]], b]); }
    console.log('§MI M7 ' + JSON.stringify(j && { products: j.products, statementsOurs: j.statementsOurs, first: j.first }) + ' screen=' + JSON.stringify(scr.volumes) + ' bad=' + JSON.stringify(bad).slice(0, 600));
    t.assert('M7 IfcOpenShell reads the mirrored walls, floor and roof at their on-screen volumes and world boxes (≤1e-4), 0 statements on them', !!j && !j.error && bad.length === 0 && j.statementsOurs === 0, 'bad=' + JSON.stringify(bad.map(x => x[0])));
  }
  // ═════ M5 undo / redo ═════
  {
    let mm = t.slog.length; await ctrl('KeyZ'); await waitLine(/§OPLOG (undo|setUndone)/, mm, 30000); await settle(mm);
    const U = await pg.evaluate(() => window.__mi.snap()), dU = Object.keys(Object.assign({}, S0, U)).filter(k => S0[k] !== U[k]);
    mm = t.slog.length; await ctrl('KeyY'); await waitLine(/§OPLOG (redo|setUndone)/, mm, 30000); await settle(mm);
    const Y = await pg.evaluate(() => window.__mi.snap()), dY = Object.keys(Object.assign({}, S1, Y)).filter(k => S1[k] !== Y[k]);
    console.log('§MI M5 Ctrl+Z differ=' + dU.length + ' ' + JSON.stringify(dU.slice(0, 5)) + ' Ctrl+Y differ=' + dY.length + ' ' + JSON.stringify(dY.slice(0, 5)));
    t.assert('M5 one Ctrl+Z → every fid identical to before the mirror; Ctrl+Y → identical to after', dU.length === 0 && dY.length === 0, 'undo ' + dU.length + ' redo ' + dY.length);
  }
  // ═════ M8 refusals ═════
  {
    const refuse = async (ids, pts, tag) => { await pg.evaluate(a => window.Bonsai.selectMany(a), ids); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
      await pg.evaluate((x, y) => window.__mi.plan(x, y, 30), gx + 6, gy + 2);
      const n1 = await len(), mk = t.slog.length; await blur(); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyM'); await pg.keyboard.up('Shift'); await sleep(300);
      for (const p of pts) await click(p[0], p[1]);
      const l = await waitLine(/^§MIRROR-REFUSE |^§MIRROR commit /, mk, 8000); await sleep(300); const n2 = await len(); await pg.keyboard.press('Escape'); await sleep(200);
      console.log('§MI M8 ' + tag + ' ' + (l || '(no line)').slice(0, 200) + ' rows=' + (n2 - n1)); return { l, rows: n2 - n1 }; };
    const duplexWall = await pg.evaluate(() => { const o = window.Bonsai.oplog._geomOps().find(x => x.op_type === 'GEOM_INSERT' && x.parameters && /IfcWall/.test(x.parameters.ifc_class || '')); return o ? o.id : null; });
    const r0 = await refuse([], [], 'nothing');
    t.assert('M8 Shift+M with nothing selected is refused nothing-selected, 0 rows', /reason=nothing-selected /.test(r0.l || '') && r0.rows === 0, (r0.l || '').slice(0, 120));
    if (duplexWall == null) inc('M8 not-drawn', 'no opened Duplex wall found');
    else { const r1 = await refuse([duplexWall], [], 'opened-wall'); t.assert('M8 an opened Duplex wall is refused not-drawn, 0 rows', /reason=not-drawn /.test(r1.l || '') && r1.rows === 0, (r1.l || '').slice(0, 120)); }
    const r2 = await refuse([F], [[gx + 7, gy], [gx + 7, gy]], 'one-point');
    t.assert('M8 two clicks on one point are refused line-too-short, 0 rows', /reason=line-too-short /.test(r2.l || '') && r2.rows === 0, (r2.l || '').slice(0, 120));
  }
}, { protocolTimeout: 600000 });
