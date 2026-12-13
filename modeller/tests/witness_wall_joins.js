#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-WALL-JOINS (prompts/SPEC_LEVELS_JOINS.md §2). Read the log after every run; an exit code is not evidence.
 * ISSUE: "walls drawn in separate gestures do not join: an L corner leaves a gap, a wall drawn across another's end overlaps it and blocks Save,
 * and a moved wall opens its corner". Duplex, clear ground, the real Wall tool with real clicks (its corner / face snap), the real Move path
 * (window.__commitMove = what the gizmo drag commits), Ctrl+Z, Save (window.__runSave = the Save button's function), IFC export read by IfcOpenShell.
 * Every claim is a number: exact B-rep volumes from the worker's own fold (Bonsai.queryFeatures: each wall and the FUSE of the pair), formulas from
 * the rows' own axes, per-fid position hashes; never pixels. A claim that judged nothing prints INCONCLUSIVE.
 *   J1  L of two gestures (B starts on A's end corner): no overlap (Σ − union ≤ 1e-6 rel) AND no gap (union = the closed L, t·h·(LA + LB) from the
 *       crossing X of the axes, ≤ 1e-6 rel). RED on main: the corner square is missing (union < closed L).
 *   J2  T the other way (a stem first, then a wall drawn across its end): no overlap; the stem stops at the cross wall's near face (union = Σ =
 *       t·h·(Lcross + Lstem − t/2)); Save has no clash between them. RED on main: overlap t·(t/2)·h and Save RED clash(stem, cross).
 *   J3  the joins survive a move: B moved +1 m in x → A grows to meet it (union = Σ = t·h·(LA + 1 + LB)); the cross wall moved +0.5 m in y → the
 *       stem follows its face. Each step incremental and = a COLD full replay per fid.
 *   J4  Ctrl+Z ×2 → every fid identical to before the moves; parity.
 *   J5  honest control: a wall drawn THROUGH the middle of another (no end near: no join) still overlaps and Save names that clash (both builds).
 *   J6  export: IfcOpenShell reads each joined wall at its on-screen B-rep volume (≤1e-4 rel); 0 schema statements on these walls.
 *   J7  a closed rectangle drawn in ONE gesture keeps its stored mitres (no derived join sent: union = Σ = the band 2t(a+b)h).
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_wall_joins.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'joins');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = 0.2, H = 3;

runE2E('W-WALL-JOINS', async (t) => {
  const pg = t.pg;
  fs.mkdirSync(OUT, { recursive: true });
  pg.on('response', r => { if (r.status() === 404 && !/favicon/.test(r.url())) console.log('§WJ HTTP-404 ' + r.url().slice(0, 200)); });
  const inc = (name, why) => { console.log('§WJ INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const settle = async (mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 90000)) { if (t.slog.slice(mark).some(l => /^§BONSAI chain ops=/.test(l)) && await pg.evaluate(() => !!(window.Bonsai && window.Bonsai._pending && window.Bonsai._pending.size === 0))) return true; await sleep(250); } return false; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const noToast = async () => { const t0 = Date.now(); while (Date.now() - t0 < 12000 && await pg.evaluate(() => !!document.querySelector('#toast-stack .toast'))) await sleep(250); };
  const typeIn = async (sel, v) => { await noToast(); await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const clickSel = async (sel) => { await pg.click(sel); await sleep(200); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode } : null);
  const toolOn = async () => { const s = await DW(); if (!(s && s.active && s.tool === 'wall')) { const m = t.slog.length; await clickSel('#b-wall'); await waitLine(/§WALL tool on/, m, 60000); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await clickSel('#b-wallmode'); await sleep(120); } };
  const len = () => pg.evaluate(() => window.Bonsai.oplog._allGeom().length);
  const rowsFrom = (n) => pg.evaluate(n0 => window.Bonsai.oplog._allGeom().slice(n0).map(o => ({ id: o.id, op_type: o.op_type, gid: o.gid, p: o.p || o.parameters })), n);
  await pg.evaluate(() => {
    window.__wj = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      hull(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, v = new window.THREE.Vector3(), pts = []; m.updateMatrixWorld(true); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); pts.push([v.x, v.y]); } return window.WallGeom ? window.WallGeom.planHull(pts) : null; },
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.updateMatrixWorld(true); const b = new window.THREE.Box3().setFromObject(m), r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0].join(','); out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
      async vols(fids) { const q = await window.Bonsai.queryFeatures(fids, { volume: true, union: true }); const s = fids.reduce((a, f) => a + (q.volumes[f] || 0), 0); return { volumes: q.volumes, sum: s, union: q.union, missing: q.missing }; },
    };
  });
  const click = async (x, y) => { const p = await pg.evaluate((a, b) => window.__wj.px(a, b, 0), x, y); await pg.mouse.move(p[0], p[1]); await sleep(50); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  // one 2-click wall, its own gesture → its row
  const wall = async (p0, p1, tag) => {
    await toolOn(); await setMode('line'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', String(H));
    await pg.evaluate((x, y) => window.__wj.plan(x, y, 16), (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
    const n0 = await len(), m = t.slog.length; await click(p0[0], p0[1]); await click(p1[0], p1[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (l && / commit /.test(l)) await settle(m);
    await toolOff();
    const r = (await rowsFrom(n0)).find(x => x.op_type === 'GEOM_WALL');
    console.log('§WJ wall ' + tag + ' ' + (l || '(no line)').slice(0, 110) + ' axis=' + JSON.stringify(r && r.p.axis.line) + ' snaps=' + JSON.stringify(t.slog.slice(m).filter(x => /^§WALL-SNAP kind=/.test(x)).map(x => x.slice(11, 70))));
    return r ? { id: r.id, ax: r.p.axis.line } : null;
  };
  const meet = (a, b) => { const ua = [a[1][0] - a[0][0], a[1][1] - a[0][1]], ub = [b[1][0] - b[0][0], b[1][1] - b[0][1]], den = ua[0] * ub[1] - ua[1] * ub[0]; if (Math.abs(den) < 1e-12) return null;
    const tt = ((b[0][0] - a[0][0]) * ub[1] - (b[0][1] - a[0][1]) * ub[0]) / den; return [a[0][0] + tt * ua[0], a[0][1] + tt * ua[1]]; };
  const far = (ax, X) => Math.max(Math.hypot(ax[0][0] - X[0], ax[0][1] - X[1]), Math.hypot(ax[1][0] - X[0], ax[1][1] - X[1]));
  const rel = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));
  const save = async () => { const m = t.slog.length; const r = await pg.evaluate(async () => { const x = await window.__runSave(); return { ok: x.ok, reason: x.reason, red: (x.red || []).map(q => [q.kind, q.a, q.b]) }; }); return Object.assign(r, { line: t.slog.slice(m).find(l => /^§SAVE_GATE /.test(l)) || null }); };
  const hasPair = (red, a, b) => (red || []).some(q => (q[1] === a && q[2] === b) || (q[1] === b && q[2] === a));
  const PAR = async (name, mark) => {
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb = t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null;
    const r = await pg.evaluate(() => window.__wj.parity());
    console.log('§WJ PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + (fi || fb || 'no §FOLD-INCR line'));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ');
    if (!fi) inc('PAR-INCR ' + name, fb || 'no incremental fold line'); else t.assert('PAR-INCR ' + name + ' folded incrementally', / worker=1 /.test(fi), fi.replace(/^.*§FOLD-INCR /, ''));
  };
  const move = async (fid, dx, dy) => { await pg.evaluate(f => window.Bonsai.select(f), fid); await sleep(600); const m = t.slog.length; await pg.evaluate((a, b) => window.__commitMove(a, b, 0), dx, dy); await settle(m); await pg.keyboard.press('Escape'); await sleep(200); return m; };

  // ═════ setup ═════
  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0, 180000);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 6), Math.floor(all.min.y)]; });
  console.log('§WJ SETUP clear ground ' + gx + ',' + gy);
  const J = {};

  // ═════ J1 an L of two gestures ═════
  {
    const A = await wall([gx, gy + 2], [gx + 4, gy + 2], 'A');
    const hA = A ? await pg.evaluate(f => window.__wj.hull(f), A.id) : null;
    // B starts ON A's end corner (the hull corner nearest A's end, above it): the Wall tool's own corner snap takes it there
    const end = A && A.ax[1], cA = hA ? hA.slice().sort((p, q) => Math.hypot(p[0] - end[0], p[1] - (end[1] + T / 2)) - Math.hypot(q[0] - end[0], q[1] - (end[1] + T / 2)))[0] : null;
    const B = cA ? await wall(cA, [cA[0], cA[1] + 3], 'B') : null;
    J.A = A; J.B = B;
    if (!A || !B) inc('J1 L', 'the walls did not commit');
    else {
      const X = meet(A.ax, B.ax), LA = far(A.ax, X), LB = far(B.ax, X), want = T * H * (LA + LB), v = await pg.evaluate(ids => window.__wj.vols(ids), [A.id, B.id]);
      J.L = { LA, LB, X };
      console.log('§WJ J1 X=' + JSON.stringify(X) + ' LA=' + LA + ' LB=' + LB + ' volumes=' + JSON.stringify(v.volumes) + ' sum=' + v.sum + ' union=' + v.union + ' closedL=' + want + ' overlap=' + (v.sum - v.union) + ' | ' + (t.slog.filter(l => /§WALL-JOINS fold/.test(l)).pop() || '(no §WALL-JOINS line)'));
      t.assert('J1 L of two gestures: no overlap (Σ − union ≤ 1e-6 rel)', v.union > 0 && rel(v.sum, v.union) <= 1e-6, 'Σ=' + v.sum + ' union=' + v.union);
      t.assert('J1 L of two gestures: no gap — the union = the closed L t·h·(LA + LB) from the axes\' crossing (≤1e-6 rel)', rel(v.union, want) <= 1e-6, 'union=' + v.union + ' want=' + want);
    }
  }
  // ═════ J2 a stem, then a wall drawn across its end ═════
  {
    const S = await wall([gx + 10, gy - 1], [gx + 10, gy + 2], 'stem');
    const C = S ? await wall([gx + 8, S.ax[1][1]], [gx + 12, S.ax[1][1]], 'cross') : null;
    J.S = S; J.C = C;
    if (!S || !C) inc('J2 T', 'the walls did not commit');
    else {
      const Lc = Math.hypot(C.ax[1][0] - C.ax[0][0], C.ax[1][1] - C.ax[0][1]), X = meet(S.ax, C.ax), Ls = far(S.ax, X), want = T * H * (Lc + Ls - T / 2), v = await pg.evaluate(ids => window.__wj.vols(ids), [S.id, C.id]);
      J.T = { Lc, Ls };
      console.log('§WJ J2 volumes=' + JSON.stringify(v.volumes) + ' sum=' + v.sum + ' union=' + v.union + ' want=' + want + ' overlap=' + (v.sum - v.union));
      t.assert('J2 T drawn across a stem\'s end: no overlap (Σ − union ≤ 1e-6 rel)', v.union > 0 && rel(v.sum, v.union) <= 1e-6, 'Σ=' + v.sum + ' union=' + v.union);
      t.assert('J2 T: the stem stops at the cross wall\'s near face — union = t·h·(Lcross + Lstem − t/2) (≤1e-6 rel)', rel(v.union, want) <= 1e-6, 'union=' + v.union + ' want=' + want);
      const sv = await save();
      console.log('§WJ J2 save ok=' + sv.ok + ' reason=' + sv.reason + ' red=' + JSON.stringify(sv.red) + ' | ' + (sv.line || '').slice(0, 160));
      t.assert('J2 Save names no clash between the stem and the cross wall', !hasPair(sv.red, S.id, C.id), JSON.stringify(sv.red));
    }
  }
  // ═════ J3 the joins survive a move ═════
  let S0 = null, S1 = null;
  if (J.A && J.B && J.S && J.C) {
    S0 = await pg.evaluate(() => window.__wj.snap());
    let m = await move(J.B.id, 1, 0);
    let v = await pg.evaluate(ids => window.__wj.vols(ids), [J.A.id, J.B.id]), want = T * H * (J.L.LA + 1 + J.L.LB);
    console.log('§WJ J3 B moved +1 x: volumes=' + JSON.stringify(v.volumes) + ' sum=' + v.sum + ' union=' + v.union + ' want=' + want + ' | ' + (t.slog.slice(m).filter(l => /§WALL-JOINS fold/.test(l)).pop() || '(no §WALL-JOINS line)'));
    t.assert('J3 B moved +1 m: A grows to meet it — union = Σ = t·h·(LA + 1 + LB) (≤1e-6 rel)', rel(v.sum, v.union) <= 1e-6 && rel(v.union, want) <= 1e-6, 'Σ=' + v.sum + ' union=' + v.union + ' want=' + want);
    await PAR('J3 move B', m);
    m = await move(J.C.id, 0, 0.5);
    v = await pg.evaluate(ids => window.__wj.vols(ids), [J.S.id, J.C.id]); want = T * H * (J.T.Lc + J.T.Ls + 0.5 - T / 2);
    console.log('§WJ J3 cross moved +0.5 y: volumes=' + JSON.stringify(v.volumes) + ' sum=' + v.sum + ' union=' + v.union + ' want=' + want);
    t.assert('J3 the cross wall moved +0.5 m: the stem follows its face — union = Σ = t·h·(Lcross + Lstem + 0.5 − t/2) (≤1e-6 rel)', rel(v.sum, v.union) <= 1e-6 && rel(v.union, want) <= 1e-6, 'Σ=' + v.sum + ' union=' + v.union + ' want=' + want);
    await PAR('J3 move cross', m);
    S1 = await pg.evaluate(() => window.__wj.snap());
    // ═════ J4 undo both moves ═════
    const mU = t.slog.length;
    for (let k = 0; k < 2; k++) { await blur(); const n0 = await pg.evaluate(() => window.Bonsai.oplog.cursor), mm = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');
      const t0 = Date.now(); while (Date.now() - t0 < 30000 && await pg.evaluate(() => window.Bonsai.oplog.cursor) === n0) await sleep(150); await settle(mm); }
    const U = await pg.evaluate(() => window.__wj.snap()), dU = Object.keys(Object.assign({}, S0, U)).filter(k => S0[k] !== U[k]);
    console.log('§WJ J4 undo differ=' + dU.length + ' ' + JSON.stringify(dU.slice(0, 5)));
    t.assert('J4 Ctrl+Z ×2 → every fid identical to before the moves', dU.length === 0, dU.length + ' differ');
    await PAR('J4 undo', mU);
  } else inc('J3 / J4', 'the L and the T were not both drawn');
  // ═════ J5 honest control: a crossing is no join ═════
  {
    const P1 = await wall([gx + 16, gy + 1], [gx + 22, gy + 1], 'cross-a'), P2 = P1 ? await wall([gx + 19, gy - 1.5], [gx + 19, gy + 3.5], 'cross-b') : null;
    if (!P1 || !P2) inc('J5 CONTROL', 'the walls did not commit');
    else {
      const v = await pg.evaluate(ids => window.__wj.vols(ids), [P1.id, P2.id]), sv = await save();
      console.log('§WJ J5 overlap=' + (v.sum - v.union) + ' save ok=' + sv.ok + ' red=' + JSON.stringify(sv.red));
      t.assert('J5 a wall drawn THROUGH another\'s middle is not joined: it still overlaps (Σ − union = t·t·h ≤1e-6 rel) and Save names that clash', rel(v.sum - v.union, T * T * H) <= 1e-6 && hasPair(sv.red, P1.id, P2.id), 'overlap=' + (v.sum - v.union) + ' red=' + JSON.stringify(sv.red));
    }
  }
  // ═════ J7 one gesture: a rectangle keeps its stored mitres ═════
  {
    await toolOn(); await setMode('rect'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', String(H));
    await pg.evaluate((x, y) => window.__wj.plan(x, y, 18), gx + 4, gy + 12);
    const n0 = await len(), m = t.slog.length; await click(gx + 1, gy + 10); await click(gx + 7, gy + 14);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (l && / commit /.test(l)) await settle(m); await toolOff();
    const ws = (await rowsFrom(n0)).filter(r => r.op_type === 'GEOM_WALL');
    if (ws.length !== 4) inc('J7 RECT', 'the rectangle did not commit');
    else {
      const xs = ws.flatMap(w => w.p.axis.line), a = Math.max(...xs.map(q => q[0])) - Math.min(...xs.map(q => q[0])), b = Math.max(...xs.map(q => q[1])) - Math.min(...xs.map(q => q[1]));
      const v = await pg.evaluate(ids => window.__wj.vols(ids), ws.map(w => w.id)), want = 2 * T * (a + b) * H;
      const derived = await pg.evaluate(ids => { const O = window.Bonsai.oplog, J = window.Bonsai.wallJoins ? window.Bonsai.wallJoins(O._geomOps().slice(0, O.cursor)) : null; return J ? ids.filter(f => J.byId[String(f)]).length : null; }, ws.map(w => w.id));
      console.log('§WJ J7 sum=' + v.sum + ' union=' + v.union + ' band=' + want + ' derivedSent=' + derived);
      t.assert('J7 a rectangle of ONE gesture: union = Σ = 2t(a+b)h (≤1e-6 rel), its stored mitres kept (no derived join sent for its walls)', rel(v.sum, v.union) <= 1e-6 && rel(v.union, want) <= 1e-6 && (derived === 0 || derived === null), 'Σ=' + v.sum + ' union=' + v.union + ' derived=' + derived);
    }
  }
  // ═════ J6 export ═════
  if (J.A && J.B && J.S && J.C) {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const f = path.join(OUT, 'J6_joins.ifc'); fs.writeFileSync(f, Buffer.from(ex, 'base64'));
    const ids = [J.A.id, J.B.id, J.S.id, J.C.id], names = ids.map(i => 'Wall ' + i), scr = await pg.evaluate(x => window.__wj.vols(x), ids);
    const r = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'joins_ifc.py'), f].concat(names), { encoding: 'utf8', maxBuffer: 1 << 26 });
    let j = null; try { j = JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { j = { error: (r.stderr || '').slice(-300) }; }
    console.log('§WJ J6 file=' + f + ' ' + (t.slog.filter(l => /§WALL-EXPORT /.test(l)).pop() || '').slice(0, 160) + ' | ifcopenshell ' + JSON.stringify(j) + ' screen=' + JSON.stringify(scr.volumes));
    const bad = ids.filter(i => !(j && j.walls && typeof j.walls['Wall ' + i] === 'number' && rel(j.walls['Wall ' + i], scr.volumes[i]) <= 1e-4));
    t.assert('J6 IfcOpenShell reads each joined wall at its on-screen B-rep volume (≤1e-4 rel)', !!j && !j.error && bad.length === 0, 'bad=' + JSON.stringify(bad));
    t.assert('J6 0 schema statements on these walls', !!j && j.statementsOurs === 0, JSON.stringify(j && j.first));
  } else inc('J6 EXPORT', 'no joined walls to export');
}, { protocolTimeout: 600000 });
