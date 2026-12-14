#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-OFFSET-COPY (prompts/SPEC_LEVELS_JOINS.md §3b.3). Read the log after every run; an exit code is not evidence.
 * ISSUE: "offset only moves a wall: a parallel copy at a typed distance needs a grid-snapped paste" (§3 RESULT: offset as a copy not built).
 * Duplex opened; a typed wall W (a NEW 3-layer type) with a Duplex door Copied into it; W selected, "oc=1.5" + Enter in #dim-param (the real field);
 * M + ArrowUp; Ctrl+Z / Ctrl+Y. Numbers: AABBs, a ray through the copied hole, per-fid hashes. A claim that judged nothing prints INCONCLUSIVE.
 *   O1 ONE gesture: 1 GEOM_WALL (typeRef = W's) + 1 GEOM_INSERT + 1 GEOM_CUT (on the copy) + 1 GEOM_LINK. RED on main: oc= is no offset, 0 rows.
 *   O2 the copy's box = W's + 1.5·n, its door's = the door's + 1.5·n (≤1e-5); the copied hole is open; W and its door unchanged
 *   O3 the copy nudged 1 m carries its door; the source door stays
 *   O4 one Ctrl+Z removes the 4 rows; Ctrl+Y restores them
 *   O5 incremental = cold full replay after the copy
 *   O6 refused, 0 rows: oc=0 (value-out-of-range); oc=1 on a drawn floor (not-a-straight-wall)
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_offset_copy.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'offset_copy');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = 0.25, H = 3;

runE2E('W-OFFSET-COPY', async (t) => {
  const pg = t.pg; fs.mkdirSync(OUT, { recursive: true });
  const inc = (name, why) => { console.log('§OC INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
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
    window.__oc = {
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
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__oc.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const len = () => pg.evaluate(() => window.__oc.len());
  const rowsFrom = (n) => pg.evaluate(n0 => window.__oc.rows(n0), n);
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

  await pg.evaluate(() => { window.__oc.thin = function (f) { const b = this.box(f); return b ? Math.min(b[3] - b[0], b[4] - b[1]) : null; }; });
  const undoRedo = async (k) => { const mm = t.slog.length; await ctrl(k); await waitLine(/§OPLOG (undo|redo|setUndone)/, mm, 30000); await settle(mm); };
  const nudge = async (f) => { await pg.evaluate(x => window.Bonsai.select(x), f); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle(); await blur();
    const mm = t.slog.length; await pg.keyboard.press('m'); await sleep(300); await pg.keyboard.press('ArrowUp'); const l = await waitLine(/§MOVE commit|§LINK-RIDE|§GESTURE/, mm, 30000); await settle(mm); await pg.keyboard.press('Escape'); await sleep(200); return l; };
  const shiftS = async (fids, at) => { await pg.evaluate(a => window.Bonsai.selectMany(a), fids); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((x, y) => window.__oc.plan(x, y, 20), at ? at[0] : gx + 4, at ? at[1] : gy);
    const n1 = await len(), mk = t.slog.length; await blur(); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyS'); await pg.keyboard.up('Shift'); await sleep(300);
    const armed = await waitLine(/^§SPLIT armed |^§SPLIT-REFUSE /, mk, 5000);
    if (at && armed && /armed/.test(armed)) await click(at[0], at[1]);
    const l = await waitLine(/^§SPLIT commit |^§SPLIT-REFUSE /, mk, 20000); if (l && /commit/.test(l)) await settle(mk); await sleep(200);
    const rows = await rowsFrom(n1); await pg.keyboard.press('Escape'); await sleep(200); return { armed, l, rows, mark: mk }; };

  const typed = async (f, txt) => { await pg.evaluate(x => window.Bonsai.select(x), f); await sleep(500); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const n1 = await len(), mk = t.slog.length; await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type(txt); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§OFFSET-COPY commit |^§OFFSET-COPY-REFUSE |^§OFFSET-REFUSE |^§PARAM-REFUSE |^§PARAM commit /, mk, 30000);
    if (l && /OFFSET-COPY commit/.test(l)) { await waitLine(/^§CLIPBOARD paste /, mk, 30000); await settle(mk); } await sleep(300); await blur(); await pg.keyboard.press('Escape'); await sleep(200);
    return { l, rows: await rowsFrom(n1), mark: mk }; };

  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await settle(0, 180000);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 6), Math.floor(all.min.y) + 8]; });
  console.log('§OC SETUP clear ground ' + gx + ',' + gy + ' pasteFids=' + await pg.evaluate(() => !!(window.Bonsai.clipboard && window.Bonsai.clipboard.pasteFids)));
  await toolOn('wall'); await setMode('line');
  await pg.waitForFunction(() => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'new'); }, { timeout: 30000 }).catch(() => {});
  await pg.select('#dim-wall-type', 'new'); await sleep(150);
  await typeIn('#dim-wall-tname', 'Ext 250'); await typeIn('#dim-wall-layers', '0.1, 0.05, 0.1'); await typeIn('#dim-wall-h', String(H));
  await pg.evaluate((x, y) => window.__oc.plan(x, y, 20), gx + 3, gy + 1);
  const gW = await gesture([[gx, gy], [gx + 6, gy]]); await toolOff();
  const Wr = gW.rows.find(r => r.op_type === 'GEOM_WALL'), W = Wr && Wr.id;
  // a floor (for the refusal)
  await toolOn('slab'); await setKind('floor'); await setMode('rect'); await typeIn('#dim-slab-t', '0.2');
  const gF = await gesture([[gx, gy + 4], [gx + 3, gy + 6]]); const F = (gF.rows.find(r => r.op_type === 'GEOM_SLAB') || {}).id; await toolOff();
  let D = null, DC = null;
  if (W != null) {
    const src = await pg.evaluate(() => { const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
      const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => byId.get(o.parameters.slide.fillingFid)).find(fo => fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash);
      return c ? c.id : null; });
    await pg.evaluate(f => window.Bonsai.select(f), src); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((a, b) => window.__oc.plan(a, b, 20), gx + 3, gy);
    const n0 = await len(), m = t.slog.length; { const p = await pg.evaluate((a, b) => window.__oc.px(a, b, 3), gx + 2, gy); await pg.mouse.click(p[0], p[1]); }
    const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await settle(m, 60000); await pg.keyboard.press('Escape'); await sleep(200);
    const din = await rowsFrom(n0); D = (din.find(r => r.op_type === 'GEOM_INSERT') || {}).id; DC = din.find(r => r.op_type === 'GEOM_CUT') || null;
  }
  console.log('§OC SETUP W=' + W + ' floor=' + F + ' door=' + D + ' hole=' + (DC && DC.id));
  if (W == null || D == null || !DC || F == null) { inc('SETUP', 'the wall / door / floor did not all commit'); return; }
  const bW0 = await pg.evaluate(x => window.__oc.box(x), W), bD0 = await pg.evaluate(x => window.__oc.box(x), D), S0 = await pg.evaluate(() => window.__oc.snap());
  // ═════ O1 oc=1.5 ═════
  const r1 = await typed(W, 'oc=1.5'), rows = r1.rows, cw = rows.filter(r => r.op_type === 'GEOM_WALL'), ci = rows.filter(r => r.op_type === 'GEOM_INSERT'), cc = rows.filter(r => r.op_type === 'GEOM_CUT'), cl = rows.filter(r => r.op_type === 'GEOM_LINK');
  const gids = new Set(rows.map(r => r.gid));
  console.log('§OC O1 ' + (r1.l || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rows.map(r => [r.id, r.op_type, r.gid])) + ' | ' + (t.slog.slice(r1.mark).find(x => /^§CLIPBOARD paste /.test(x)) || '(no paste line)').slice(0, 200));
  t.assert('O1 oc=1.5 = ONE gesture: 1 GEOM_WALL (typeRef = W\'s) + 1 GEOM_INSERT + 1 GEOM_CUT (on the copy) + 1 GEOM_LINK', rows.length === 4 && gids.size === 1 && cw.length === 1 && cw[0].p.typeRef === Wr.p.typeRef && ci.length === 1 && cc.length === 1 && cc[0].p.parent === cw[0].id && cl.length === 1, JSON.stringify(rows.map(r => r.op_type)));
  if (cw.length !== 1 || ci.length !== 1) { ['O2', 'O3', 'O4', 'O5'].forEach(k => inc(k, 'no copy (nothing to judge)')); }
  else {
    const C = cw[0].id, CD = ci[0].id, n = [0, 1.5];   // W runs +x: its left normal is +y
    const bC = await pg.evaluate(x => window.__oc.box(x), C), bCD = await pg.evaluate(x => window.__oc.box(x), CD), bW1 = await pg.evaluate(x => window.__oc.box(x), W), bD1 = await pg.evaluate(x => window.__oc.box(x), D);
    const sh = (b) => [b[0] + n[0], b[1] + n[1], b[2], b[3] + n[0], b[4] + n[1], b[5]];
    const v = DC.p.void, hc = [(v.c1[0] + v.c2[0]) / 2 + n[0], (v.c1[1] + v.c2[1]) / 2 + n[1]], open = !(await pg.evaluate((f, x, y, z) => window.__oc.solidAt(f, x, y, z, true), C, hc[0], hc[1], 1.0));
    const e = Math.max(boxErr(bC, sh(bW0)), boxErr(bCD, sh(bD0))), e0 = Math.max(boxErr(bW1, bW0), boxErr(bD1, bD0));
    console.log('§OC O2 copy=' + C + ' door=' + CD + ' err=' + e + ' sourceErr=' + e0 + ' hole open=' + open);
    t.assert('O2 the copy\'s box = W\'s + 1.5·n, its door\'s = the door\'s + 1.5·n (≤1e-5); the copied hole is open; W and its door unchanged', e <= 1e-5 && e0 <= 1e-9 && open, JSON.stringify({ e, e0, open }));
    { const r = await pg.evaluate(() => window.__oc.parity()); console.log('§OC O5 PAR fids=' + r.fids + ' differ=' + r.ndiff + ' ' + JSON.stringify(r.diff));
      t.assert('O5 incremental scene after the copy = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' differ'); }
    const S1 = await pg.evaluate(() => window.__oc.snap());
    {
      await pg.evaluate(f => window.Bonsai.select(f), C); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle(); await blur();
      const a0 = [await pg.evaluate(x => window.__oc.box(x), D), await pg.evaluate(x => window.__oc.box(x), CD)];
      const mm = t.slog.length; await pg.keyboard.press('m'); await sleep(300); await pg.keyboard.press('ArrowUp'); await waitLine(/§MOVE commit|§LINK-RIDE|§GESTURE/, mm, 30000); await settle(mm); await pg.keyboard.press('Escape'); await sleep(200);
      const a1 = [await pg.evaluate(x => window.__oc.box(x), D), await pg.evaluate(x => window.__oc.box(x), CD)], dy = [a1[0][1] - a0[0][1], a1[1][1] - a0[1][1]];
      console.log('§OC O3 nudge the copy: source door dy=' + dy[0] + ' copied door dy=' + dy[1]);
      t.assert('O3 the copy nudged 1 m carries its door (Δ = 1); the source door stays', Math.abs(dy[1] - 1) <= 1e-6 && Math.abs(dy[0]) <= 1e-9, JSON.stringify(dy));
      await undoRedo('KeyZ');
    }
    {
      const before = await len(); await undoRedo('KeyZ'); const U = await pg.evaluate(() => window.__oc.snap()), dU = Object.keys(Object.assign({}, S0, U)).filter(k => S0[k] !== U[k]);
      await undoRedo('KeyY'); const Y = await pg.evaluate(() => window.__oc.snap()), dY = Object.keys(Object.assign({}, S1, Y)).filter(k => S1[k] !== Y[k]);
      console.log('§OC O4 rows=' + before + ' Ctrl+Z differ=' + dU.length + ' ' + JSON.stringify(dU.slice(0, 5)) + ' Ctrl+Y differ=' + dY.length);
      t.assert('O4 one Ctrl+Z removes the copy, its door, hole and link (every fid as before); Ctrl+Y restores them', dU.length === 0 && dY.length === 0, 'undo ' + dU.length + ' redo ' + dY.length);
    }
  }
  // ═════ O6 refusals ═════
  {
    const a = await typed(W, 'oc=0'); console.log('§OC O6 zero ' + (a.l || '(no line)').slice(0, 160) + ' rows=' + a.rows.length);
    t.assert('O6 oc=0 is refused value-out-of-range, 0 rows', /reason=value-out-of-range /.test(a.l || '') && a.rows.length === 0, (a.l || '').slice(0, 120));
    const b = await typed(F, 'oc=1'); console.log('§OC O6 floor ' + (b.l || '(no line)').slice(0, 160) + ' rows=' + b.rows.length);
    t.assert('O6 oc=1 on a drawn floor is refused not-a-straight-wall, 0 rows', /reason=not-a-straight-wall /.test(b.l || '') && b.rows.length === 0, (b.l || '').slice(0, 120));
  }
}, { protocolTimeout: 600000 });
