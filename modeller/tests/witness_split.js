#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-SPLIT (prompts/SPEC_LEVELS_JOINS.md §3b.2). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a drawn wall cannot be split: it is deleted and drawn again, losing its doors and joins" (§3 step 0: no control).
 * Duplex opened; a wall W of a NEW type (3 layers), a wall C drawn on W's end corner (an L of two gestures), two Duplex doors Copied into W (one each
 * side of its middle); W selected, Shift+S and a real click at its middle; M + ArrowUp nudges; #dim-type; Ctrl+Z / Ctrl+Y. Numbers: AABBs, exact
 * B-rep volumes (Bonsai.queryFeatures), the relation index, IfcOpenShell. A claim that judged nothing prints INCONCLUSIVE.
 *   S1 ONE row: GEOM_WALL with split.of = W, the same typeRef / level / base; split.riders = the second door. RED on main: Shift+S arms scale, no row.
 *   S2 W ends at P, the new piece N spans P → B (AABBs ≤1e-5); vol(W') + vol(N) = vol(W) (≤1e-6 rel); Σ = union over {W', N, C}; union = before
 *   S3 the second door's hole is open in N; its host is N; N nudged 1 m carries the second door (Δ = 1), the first stays; W' nudged carries the first
 *   S4 an Edit type layer1=0.15 → both pieces 0.30 thick; Ctrl+Z → 0.25
 *   S5 one Ctrl+Z after the split → every fid identical to before; Ctrl+Y → identical to after
 *   S6 incremental = cold full replay after the split (per fid)
 *   S7 export: IfcOpenShell reads W', N and C at their on-screen volumes and boxes (≤1e-4), 0 statements on them
 *   S8 refused, 0 rows: a click inside the first door's hole (through-opening); nothing selected (not-one-wall); an opened Duplex wall (not-one-wall)
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_split.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'split');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = 0.25, H = 3;

runE2E('W-SPLIT', async (t) => {
  const pg = t.pg; fs.mkdirSync(OUT, { recursive: true });
  const inc = (name, why) => { console.log('§SP INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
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
    window.__sp = {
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
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__sp.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const len = () => pg.evaluate(() => window.__sp.len());
  const rowsFrom = (n) => pg.evaluate(n0 => window.__sp.rows(n0), n);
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

  await pg.evaluate(() => { window.__sp.thin = function (f) { const b = this.box(f); return b ? Math.min(b[3] - b[0], b[4] - b[1]) : null; }; });
  const undoRedo = async (k) => { const mm = t.slog.length; await ctrl(k); await waitLine(/§OPLOG (undo|redo|setUndone)/, mm, 30000); await settle(mm); };
  const nudge = async (f) => { await pg.evaluate(x => window.Bonsai.select(x), f); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle(); await blur();
    const mm = t.slog.length; await pg.keyboard.press('m'); await sleep(300); await pg.keyboard.press('ArrowUp'); const l = await waitLine(/§MOVE commit|§LINK-RIDE|§GESTURE/, mm, 30000); await settle(mm); await pg.keyboard.press('Escape'); await sleep(200); return l; };
  const shiftS = async (fids, at) => { await pg.evaluate(a => window.Bonsai.selectMany(a), fids); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((x, y) => window.__sp.plan(x, y, 20), at ? at[0] : gx + 4, at ? at[1] : gy);
    const n1 = await len(), mk = t.slog.length; await blur(); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyS'); await pg.keyboard.up('Shift'); await sleep(300);
    const armed = await waitLine(/^§SPLIT armed |^§SPLIT-REFUSE /, mk, 5000);
    if (at && armed && /armed/.test(armed)) await click(at[0], at[1]);
    const l = await waitLine(/^§SPLIT commit |^§SPLIT-REFUSE /, mk, 20000); if (l && /commit/.test(l)) await settle(mk); await sleep(200);
    const rows = await rowsFrom(n1); await pg.keyboard.press('Escape'); await sleep(200); return { armed, l, rows, mark: mk }; };

  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await settle(0, 180000);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 6), Math.floor(all.min.y) + 8]; });
  console.log('§SP SETUP clear ground ' + gx + ',' + gy + ' page split hook=' + await pg.evaluate(() => !!window.__commitSplit));
  // ═════ setup: W (a new 3-layer type), C on its end corner, two doors in W ═════
  await toolOn('wall'); await setMode('line');
  await pg.waitForFunction(() => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'new'); }, { timeout: 30000 }).catch(() => {});
  await pg.select('#dim-wall-type', 'new'); await sleep(150);
  await typeIn('#dim-wall-tname', 'Ext 250'); await typeIn('#dim-wall-layers', '0.1, 0.05, 0.1'); await typeIn('#dim-wall-h', String(H));
  await pg.evaluate((x, y) => window.__sp.plan(x, y, 20), gx + 4, gy + 1);
  const gW = await gesture([[gx, gy], [gx + 8, gy]]); await toolOff();
  const Wr = gW.rows.find(r => r.op_type === 'GEOM_WALL'), W = Wr && Wr.id;
  console.log('§SP wall W ' + (gW.line || '(none)').slice(0, 140) + ' row=' + JSON.stringify(Wr && Wr.p));
  let C = null;
  if (W != null) {
    const hW = await pg.evaluate(f => window.__sp.hull(f), W), endW = Wr.p.axis.line[1], cW = hW.slice().sort((p, q) => Math.hypot(p[0] - endW[0], p[1] - (endW[1] + T / 2)) - Math.hypot(q[0] - endW[0], q[1] - (endW[1] + T / 2)))[0];
    await toolOn('wall'); await setMode('line'); await pg.select('#dim-wall-type', ''); await sleep(100); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', String(H));
    const gC = await gesture([cW, [cW[0], cW[1] + 3]]); await toolOff(); C = (gC.rows.find(r => r.op_type === 'GEOM_WALL') || {}).id;
    console.log('§SP wall C ' + (gC.line || '(none)').slice(0, 120));
  }
  const doors = [], holes = [];
  if (W != null) {
    const src = await pg.evaluate(() => { const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
      const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => byId.get(o.parameters.slide.fillingFid)).find(fo => fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash);
      return c ? c.id : null; });
    for (const x of [gx + 2, gx + 6]) {
      await pg.evaluate(f => window.Bonsai.select(f), src); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
      await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
      await pg.evaluate((a, b) => window.__sp.plan(a, b, 20), gx + 4, gy);
      const n0 = await len(), m = t.slog.length; { const p = await pg.evaluate((a, b) => window.__sp.px(a, b, 3), x, gy); await pg.mouse.click(p[0], p[1]); }
      const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await settle(m, 60000); await pg.keyboard.press('Escape'); await sleep(200);
      const din = await rowsFrom(n0), D = (din.find(r => r.op_type === 'GEOM_INSERT') || {}).id, DC = din.find(r => r.op_type === 'GEOM_CUT') || null;
      console.log('§SP door at x=' + x + ' ' + (il || '(no line)').slice(0, 140) + ' copy=' + D + ' cut=' + (DC && DC.id)); doors.push(D); holes.push(DC);
    }
  }
  console.log('§SP SETUP W=' + W + ' C=' + C + ' doors=' + doors + ' holes=' + holes.map(h => h && h.id));
  if (W == null || C == null || doors.length !== 2 || doors.some(d => d == null) || holes.some(h => !h)) { inc('SETUP', 'the walls / doors did not all commit'); return; }
  const box0 = {}; for (const f of [W, C].concat(doors)) box0[f] = await pg.evaluate(x => window.__sp.box(x), f);
  const v0 = await pg.evaluate(ids => window.__sp.vols(ids), [W, C]), S0 = await pg.evaluate(() => window.__sp.snap());
  console.log('§SP PRE volumes=' + JSON.stringify(v0.volumes) + ' Σ=' + v0.sum + ' union=' + v0.union);

  // ═════ S1 Shift+S + a click at W's middle ═════
  const r1 = await shiftS([W], [gx + 4, gy]), Nr = r1.rows.find(r => r.op_type === 'GEOM_WALL'), N = Nr && Nr.id;
  console.log('§SP S1 armed=' + (r1.armed || '(none)').slice(0, 120) + ' | ' + (r1.l || '(no §SPLIT line)').slice(0, 220) + ' rows=' + JSON.stringify(r1.rows.map(r => r.op_type)) + ' row=' + JSON.stringify(Nr && Nr.p));
  const okS1 = r1.rows.length === 1 && !!Nr && Nr.p.split && Nr.p.split.of === W && Nr.p.typeRef === Wr.p.typeRef && JSON.stringify(Nr.p.level) === JSON.stringify(Wr.p.level) &&
    ((Nr.p.base && +Nr.p.base.z) || 0) === ((Wr.p.base && +Wr.p.base.z) || 0) && (Nr.p.split.riders || []).length === 1 && Nr.p.split.riders[0].fid === doors[1];
  t.assert('S1 Shift+S + a click on W = ONE GEOM_WALL row (split.of = W, the same typeRef / level / base, riders = the second door)', okS1, JSON.stringify(r1.rows.map(r => r.op_type)));
  if (!N) { ['S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'].forEach(k => inc(k, 'no split row (nothing to judge)')); return; }
  const P = Nr.p.axis.line[0];
  // ═════ S2 the pieces ═════
  {
    const bW = await pg.evaluate(x => window.__sp.box(x), W), bN = await pg.evaluate(x => window.__sp.box(x), N), v = await pg.evaluate(ids => window.__sp.vols(ids), [W, N, C]);
    const e1 = Math.max(Math.abs(bW[0] - box0[W][0]), Math.abs(bW[3] - P[0]), Math.abs(bN[0] - P[0]), Math.abs(bN[3] - box0[W][3]), Math.abs(bW[1] - box0[W][1]), Math.abs(bN[4] - box0[W][4]));
    console.log('§SP S2 P=' + JSON.stringify(P) + ' boxW=' + JSON.stringify(bW) + ' boxN=' + JSON.stringify(bN) + ' err=' + e1 + ' volumes=' + JSON.stringify(v.volumes) + ' Σ=' + v.sum + ' union=' + v.union + ' | ' + (t.slog.slice(r1.mark).filter(l => /§WALL-JOINS fold/.test(l)).pop() || '(no §WALL-JOINS line)').slice(0, 220));
    t.assert('S2 W ends at P and N spans P → B (AABBs ≤1e-5)', e1 <= 1e-5, 'err=' + e1);
    t.assert('S2 vol(W\') + vol(N) = vol(W) (≤1e-6 rel); Σ = union over {W\', N, C} (no overlap); union = before (no gap)', rel(v.volumes[W] + v.volumes[N], v0.volumes[W]) <= 1e-6 && rel(v.sum, v.union) <= 1e-6 && rel(v.union, v0.union) <= 1e-6, JSON.stringify({ sum: v.sum, union: v.union, before: v0.union }));
  }
  const S1 = await pg.evaluate(() => window.__sp.snap());
  // ═════ S6 parity (right after the split) ═════
  { const r = await pg.evaluate(() => window.__sp.parity()); console.log('§SP S6 PAR fids=' + r.fids + ' differ=' + r.ndiff + ' ' + JSON.stringify(r.diff) + ' | ' + (t.slog.slice(r1.mark).filter(x => /§FOLD-INCR changed=|§FOLD-INCR-FALLBACK/.test(x)).shift() || 'no §FOLD-INCR line'));
    t.assert('S6 incremental scene after the split = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' differ'); }
  // ═════ S7 export ═════
  {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const f = path.join(OUT, 'S7_split.ifc'); fs.writeFileSync(f, Buffer.from(ex, 'base64'));
    const fids = [W, N, C], names = fids.map(x => 'Wall ' + x);
    const r = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'mirror_ifc.py'), f].concat(names), { encoding: 'utf8', maxBuffer: 1 << 26 });
    let j = null; try { j = JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { j = { error: (r.stderr || '').slice(-300) }; }
    const scr = await pg.evaluate(x => window.__sp.vols(x), fids), bad = [];
    for (let i = 0; i < names.length; i++) { const p = j && j.products && j.products[names[i]], b = await pg.evaluate(x => window.__sp.box(x), fids[i]);
      if (!(p && typeof p.volume === 'number' && rel(p.volume, scr.volumes[fids[i]]) <= 1e-4 && boxErr(p.box, b) <= 1e-4)) bad.push([names[i], p, scr.volumes[fids[i]], b]); }
    console.log('§SP S7 ' + JSON.stringify(j && { products: j.products, statementsOurs: j.statementsOurs }) + ' screen=' + JSON.stringify(scr.volumes) + ' bad=' + JSON.stringify(bad).slice(0, 600));
    t.assert('S7 IfcOpenShell reads W\', N and C at their on-screen volumes and boxes (≤1e-4), 0 statements on them', !!j && !j.error && bad.length === 0 && j.statementsOurs === 0, 'bad=' + JSON.stringify(bad.map(x => x[0])));
  }
  // ═════ S3 doors ═════
  {
    const v = holes[1].p.void, hc = [(v.c1[0] + v.c2[0]) / 2, (v.c1[1] + v.c2[1]) / 2], zc = Math.min((v.c1[2] + v.c2[2]) / 2, 1.0);
    const open = !(await pg.evaluate((f, x, y, z) => window.__sp.solidAt(f, x, y, z, true), N, hc[0], hc[1], zc)), host = await pg.evaluate(d => window.Bonsai.relations.hostOf(d), doors[1]);
    const d0 = [await pg.evaluate(x => window.__sp.box(x), doors[0]), await pg.evaluate(x => window.__sp.box(x), doors[1])];
    const lN = await nudge(N), d1 = [await pg.evaluate(x => window.__sp.box(x), doors[0]), await pg.evaluate(x => window.__sp.box(x), doors[1])];
    await undoRedo('KeyZ');
    const lW = await nudge(W), d2 = [await pg.evaluate(x => window.__sp.box(x), doors[0]), await pg.evaluate(x => window.__sp.box(x), doors[1])];
    await undoRedo('KeyZ');
    const dyN = [d1[0][1] - d0[0][1], d1[1][1] - d0[1][1]], dyW = [d2[0][1] - d0[0][1], d2[1][1] - d0[1][1]];
    console.log('§SP S3 hole open in N=' + open + ' host(door2)=' + host + ' nudge N ' + (lN || '').slice(0, 100) + ' dy=' + JSON.stringify(dyN) + ' nudge W ' + (lW || '').slice(0, 100) + ' dy=' + JSON.stringify(dyW));
    t.assert('S3 the second door\'s hole is open in N and its host is N', open && host === N, JSON.stringify({ open, host }));
    t.assert('S3 N nudged 1 m carries the second door (Δ = 1), the first stays; W\' nudged carries the first door, the second stays', Math.abs(dyN[1] - 1) <= 1e-6 && Math.abs(dyN[0]) <= 1e-9 && Math.abs(dyW[0] - 1) <= 1e-6 && Math.abs(dyW[1]) <= 1e-9, JSON.stringify({ dyN, dyW }));
  }
  // ═════ S4 the type follows ═════
  {
    await pg.evaluate(f => window.Bonsai.select(f), W); await sleep(400);
    await pg.waitForFunction(() => { const e = document.getElementById('dim-type'); return e && e.style.display !== 'none'; }, { timeout: 30000 }).catch(() => {});
    const m = t.slog.length; await typeIn('#dim-type', ''); await pg.click('#dim-type'); await pg.keyboard.type('layer1=0.15'); await pg.keyboard.press('Enter');
    const lt = await waitLine(/^§TYPE-EDIT |^§TYPE-REFUSE /, m, 30000); await settle(m); await blur();
    const th1 = [await pg.evaluate(x => window.__sp.thin(x), W), await pg.evaluate(x => window.__sp.thin(x), N)];
    await undoRedo('KeyZ'); const th0 = [await pg.evaluate(x => window.__sp.thin(x), W), await pg.evaluate(x => window.__sp.thin(x), N)];
    console.log('§SP S4 ' + (lt || '(no line)').slice(0, 200) + ' thick after=' + JSON.stringify(th1) + ' undo=' + JSON.stringify(th0));
    t.assert('S4 an Edit type layer1=0.15 → both pieces 0.30 thick (≤1e-5); Ctrl+Z → 0.25', !!lt && /^§TYPE-EDIT /.test(lt) && th1.every(x => x != null && Math.abs(x - 0.30) <= 1e-5) && th0.every(x => x != null && Math.abs(x - 0.25) <= 1e-5), JSON.stringify({ th1, th0 }));
  }
  // ═════ S5 undo / redo of the split ═════
  {
    await undoRedo('KeyZ'); const U = await pg.evaluate(() => window.__sp.snap()), dU = Object.keys(Object.assign({}, S0, U)).filter(k => S0[k] !== U[k]);
    await undoRedo('KeyY'); const Y = await pg.evaluate(() => window.__sp.snap()), dY = Object.keys(Object.assign({}, S1, Y)).filter(k => S1[k] !== Y[k]);
    console.log('§SP S5 Ctrl+Z differ=' + dU.length + ' ' + JSON.stringify(dU.slice(0, 5)) + ' Ctrl+Y differ=' + dY.length + ' ' + JSON.stringify(dY.slice(0, 5)));
    t.assert('S5 one Ctrl+Z → every fid identical to before the split; Ctrl+Y → identical to after', dU.length === 0 && dY.length === 0, 'undo ' + dU.length + ' redo ' + dY.length);
  }
  // ═════ S8 refusals ═════
  {
    const v = holes[0].p.void, hx = (v.c1[0] + v.c2[0]) / 2;
    const a = await shiftS([W], [hx, gy]); t.assert('S8 a click inside the first door\'s hole is refused through-opening, 0 rows', /reason=through-opening /.test(a.l || '') && a.rows.length === 0, (a.l || '').slice(0, 140));
    console.log('§SP S8 hole ' + (a.l || '(no line)').slice(0, 200));
    const b = await shiftS([], null); t.assert('S8 Shift+S with nothing selected is refused not-one-wall, 0 rows', /reason=not-one-wall /.test(b.l || b.armed || '') && b.rows.length === 0, (b.l || b.armed || '').slice(0, 140));
    const dw = await pg.evaluate(() => { const o = window.Bonsai.oplog._geomOps().find(x => x.op_type === 'GEOM_INSERT' && x.parameters && /IfcWall/.test(x.parameters.ifc_class || '')); return o ? o.id : null; });
    if (dw == null) inc('S8 opened wall', 'no opened Duplex wall');
    else { const c = await shiftS([dw], null); t.assert('S8 an opened Duplex wall is refused not-one-wall, 0 rows', /reason=not-one-wall /.test(c.l || c.armed || '') && c.rows.length === 0, (c.l || c.armed || '').slice(0, 140)); }
  }
}, { protocolTimeout: 600000 });
