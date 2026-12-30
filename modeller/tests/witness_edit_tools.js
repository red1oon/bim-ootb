#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-EDIT-TOOLS (prompts/SPEC_LEVELS_JOINS.md §3). Read the log after every run; an exit code is not evidence.
 * ISSUE: "drawn walls cannot be trimmed / extended to a corner or offset, and a scale on a drawn element writes a row that changes nothing"
 * (step 0, W-EDIT-TOOLS-CENSUS). Duplex, clear ground, the real Wall tool, the real selection hook (Bonsai.selectMany = shift-click's set), the
 * real J key, the real dimension field (#dim-param "o=0.5"), the gizmo's scale commit, Ctrl+Z. Numbers: exact B-rep volumes (Bonsai.queryFeatures),
 * formulas from the rows' axes, per-fid position hashes, IfcOpenShell. A claim that judged nothing prints INCONCLUSIVE.
 *   E1  Trim/Extend to corner: two separate straight walls that do not meet; J → ONE GEOM_JOIN row; both reach the crossing of their axes: union = Σ
 *       = t·h·(LA + LB) from the crossing (≤1e-6 rel). RED on main: J writes nothing.
 *   E1b the same on a wall that runs PAST the other: it is trimmed back to the corner (union = Σ = t·h·(LA' + LB)).
 *   E1c refused, 0 rows: two parallel walls (parallel), one wall only (not-two-walls).
 *   E2  Offset: o=0.5 on the cornered wall A → ONE GEOM_MOVE; A moved 0.5 along its own left normal (AABB, ≤1e-5); the corner follows (union = Σ =
 *       t·h·(LA + LB − 0.5)). RED on main: refused path-not-editable.
 *   E3  Ctrl+Z ×2 → every fid identical to before the corner; parity with a COLD full replay after each step.
 *   E4  a scale on a drawn wall (the gizmo's scale commit) is refused, 0 rows (step 0 measured: a GEOM_SCALE that changed nothing).
 *   E5  export: IfcOpenShell reads the cornered walls at their on-screen B-rep volumes (≤1e-4 rel).
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_edit_tools.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'edit_tools');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = 0.2, H = 3;

runE2E('W-EDIT-TOOLS', async (t) => {
  const pg = t.pg; fs.mkdirSync(OUT, { recursive: true });
  const inc = (name, why) => { console.log('§ET INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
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
  const rowsFrom = (n) => pg.evaluate(n0 => window.Bonsai.oplog._allGeom().slice(n0).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters })), n);
  await pg.evaluate(() => {
    window.__et = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y) { const v = new window.THREE.Vector3(x, y, 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.updateMatrixWorld(true); const b = new window.THREE.Box3().setFromObject(m), r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0].join(','); out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
      async vols(fids) { const q = await window.Bonsai.queryFeatures(fids, { volume: true, union: true }); return { volumes: q.volumes, sum: fids.reduce((a, f) => a + (q.volumes[f] || 0), 0), union: q.union }; },
    };
  });
  const click = async (x, y) => { const p = await pg.evaluate((a, b) => window.__et.px(a, b), x, y); await pg.mouse.move(p[0], p[1]); await sleep(50); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const wall = async (p0, p1, tag) => {
    await toolOn(); await setMode('line'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', String(H));
    await pg.evaluate((x, y) => window.__et.plan(x, y, 18), (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
    const n0 = await len(), m = t.slog.length; await click(p0[0], p0[1]); await click(p1[0], p1[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (l && / commit /.test(l)) await settle(m); await toolOff();
    const r = (await rowsFrom(n0)).find(x => x.op_type === 'GEOM_WALL'); console.log('§ET wall ' + tag + ' ' + (l || '(no §WALL line)').slice(0, 120) + ' axis=' + JSON.stringify(r && r.p.axis.line) + (r ? '' : ' state=' + JSON.stringify(await DW()) + ' last=' + JSON.stringify(t.slog.slice(m).slice(-4).map(x => x.slice(0, 90)))));
    return r ? { id: r.id, ax: r.p.axis.line } : null;
  };
  const wallTry = async (p0, p1, tag) => (await wall(p0, p1, tag)) || wall(p0, p1, tag + '-retry');   // one retry: a first click can land while the tool turns on (logged)
  const meet = (a, b) => { const ua = [a[1][0] - a[0][0], a[1][1] - a[0][1]], ub = [b[1][0] - b[0][0], b[1][1] - b[0][1]], den = ua[0] * ub[1] - ua[1] * ub[0]; if (Math.abs(den) < 1e-12) return null; const tt = ((b[0][0] - a[0][0]) * ub[1] - (b[0][1] - a[0][1]) * ub[0]) / den; return [a[0][0] + tt * ua[0], a[0][1] + tt * ua[1]]; };
  const far = (ax, X) => Math.max(Math.hypot(ax[0][0] - X[0], ax[0][1] - X[1]), Math.hypot(ax[1][0] - X[0], ax[1][1] - X[1]));
  const rel = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));
  const PAR = async (name, mark, wrote) => {
    if (wrote === 0) { inc('PAR ' + name, 'the step wrote no row: nothing to compare'); return; }
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null;
    const r = await pg.evaluate(() => window.__et.parity());
    console.log('§ET PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + ' | ' + (fi || 'no §FOLD-INCR line'));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' differ');
  };
  const pressJ = async (ids) => { await pg.evaluate(a => window.Bonsai.selectMany(a), ids); await sleep(300); await blur(); const n0 = await len(), m = t.slog.length; await pg.keyboard.press('KeyJ');
    const l = await waitLine(/^§CORNER commit |^§CORNER-REFUSE /, m, 15000); if (l && /commit/.test(l)) await settle(m); const rows = await rowsFrom(n0); await pg.keyboard.press('Escape'); await sleep(150); return { l, rows, mark: m }; };

  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0, 180000);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 6), Math.floor(all.min.y)]; });
  console.log('§ET SETUP clear ground ' + gx + ',' + gy);
  // ═════ E1 corner ═════
  const A = await wall([gx, gy], [gx + 4, gy], 'A'), B = await wall([gx + 6, gy + 1], [gx + 6, gy + 4], 'B');
  let S0 = null, LAB = null, A2 = null, B2 = null, E1rows = 0, E2rows = 0;
  if (!A || !B) inc('E1 CORNER', 'the walls did not commit');
  else {
    S0 = await pg.evaluate(() => window.__et.snap());
    const r = await pressJ([A.id, B.id]);
    const X = meet(A.ax, B.ax), LA = far(A.ax, X), LB = far(B.ax, X), want = T * H * (LA + LB), v = await pg.evaluate(ids => window.__et.vols(ids), [A.id, B.id]);
    LAB = { LA, LB }; E1rows = r.rows.length;
    console.log('§ET E1 ' + (r.l || '(no line)').slice(0, 160) + ' rows=' + JSON.stringify(r.rows.map(x => x.op_type)) + ' X=' + JSON.stringify(X) + ' sum=' + v.sum + ' union=' + v.union + ' want=' + want);
    t.assert('E1 J on two walls that do not meet = ONE GEOM_JOIN row', r.rows.length === 1 && r.rows[0].op_type === 'GEOM_JOIN', JSON.stringify(r.rows.map(x => x.op_type)));
    t.assert('E1 both reach the crossing of their axes: union = Σ = t·h·(LA + LB) (≤1e-6 rel)', rel(v.sum, v.union) <= 1e-6 && rel(v.union, want) <= 1e-6, 'Σ=' + v.sum + ' union=' + v.union + ' want=' + want);
    await PAR('E1 corner', r.mark, r.rows.length);
  }
  // ═════ E2 offset ═════
  if (A && B && LAB) {
    await pg.evaluate(f => window.Bonsai.select(f), A.id); await sleep(700);
    const b0 = await pg.evaluate(f => window.__et.box(f), A.id), n0 = await len(), m = t.slog.length;
    await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type('o=0.5'); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§OFFSET commit |^§OFFSET-REFUSE |^§PARAM-REFUSE |^§PARAM commit /, m, 30000); await settle(m, 60000); await blur(); await pg.keyboard.press('Escape');
    const rows = await rowsFrom(n0), b1 = await pg.evaluate(f => window.__et.box(f), A.id), v = await pg.evaluate(ids => window.__et.vols(ids), [A.id, B.id]), want = T * H * (LAB.LA + LAB.LB - 0.5);
    console.log('§ET E2 ' + (l || '(no line)').slice(0, 160) + ' rows=' + JSON.stringify(rows.map(x => x.op_type)) + ' box0=' + JSON.stringify(b0) + ' box1=' + JSON.stringify(b1) + ' sum=' + v.sum + ' union=' + v.union + ' want=' + want);
    t.assert('E2 o=0.5 on wall A = ONE GEOM_MOVE; A moved 0.5 along its left normal (+y here), 0 along its axis (AABB ≤1e-5)', rows.length === 1 && rows[0].op_type === 'GEOM_MOVE' && !!b1 && Math.abs(b1[1] - b0[1] - 0.5) <= 1e-5 && Math.abs(b1[4] - b0[4] - 0.5) <= 1e-5 && Math.abs(b1[0] - b0[0]) <= 1e-5, JSON.stringify(rows.map(x => x.op_type)));
    t.assert('E2 the corner follows: union = Σ = t·h·(LA + LB − 0.5) (≤1e-6 rel)', rel(v.sum, v.union) <= 1e-6 && rel(v.union, want) <= 1e-6, 'Σ=' + v.sum + ' union=' + v.union + ' want=' + want);
    await PAR('E2 offset', m, rows.length); E2rows = rows.length;
    // ═════ E3 undo ═════
    const mU = t.slog.length;
    for (let k = 0; k < 2; k++) { await blur(); const c0 = await pg.evaluate(() => window.Bonsai.oplog.cursor), mm = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');
      const t0 = Date.now(); while (Date.now() - t0 < 30000 && await pg.evaluate(() => window.Bonsai.oplog.cursor) === c0) await sleep(150); await settle(mm); }
    const U = await pg.evaluate(() => window.__et.snap()), dU = Object.keys(Object.assign({}, S0, U)).filter(k => S0[k] !== U[k]);
    console.log('§ET E3 after 2× Ctrl+Z (the offset, the corner) differ=' + dU.length + ' ' + JSON.stringify(dU.slice(0, 5)));
    if (!E1rows || !E2rows) inc('E3 UNDO', 'the corner / the offset wrote no row: nothing to undo');
    else { t.assert('E3 Ctrl+Z ×2 (the offset, then the corner) → every fid identical to before the corner', dU.length === 0, dU.length + ' differ'); await PAR('E3 undo', mU); }
  } else inc('E2 / E3', 'no corner to offset');
  // ═════ E1b trim ═════
  {
    A2 = await wall([gx, gy + 8], [gx + 9, gy + 8], 'A2'); B2 = await wall([gx + 6, gy + 9], [gx + 6, gy + 12], 'B2');
    if (!A2 || !B2) inc('E1b TRIM', 'the walls did not commit');
    else {
      const r = await pressJ([A2.id, B2.id]), X = meet(A2.ax, B2.ax), keep = Math.hypot(A2.ax[0][0] - X[0], A2.ax[0][1] - X[1]), LB = far(B2.ax, X), want = T * H * (keep + LB), v = await pg.evaluate(ids => window.__et.vols(ids), [A2.id, B2.id]);
      console.log('§ET E1b ' + (r.l || '(no line)').slice(0, 120) + ' sum=' + v.sum + ' union=' + v.union + ' want=' + want);
      t.assert('E1b a wall running PAST the other is trimmed back to the corner: union = Σ = t·h·(LA\' + LB) (≤1e-6 rel)', r.rows.length === 1 && rel(v.sum, v.union) <= 1e-6 && rel(v.union, want) <= 1e-6, 'Σ=' + v.sum + ' union=' + v.union + ' want=' + want);
    }
  }
  // ═════ E1c refusals ═════
  {
    const P1 = await wallTry([gx + 14, gy], [gx + 18, gy], 'P1'), P2 = await wallTry([gx + 14, gy + 2], [gx + 18, gy + 2], 'P2');
    if (!P1 || !P2) inc('E1c', 'the walls did not commit');
    else {
      const r1 = await pressJ([P1.id, P2.id]); console.log('§ET E1c parallel ' + (r1.l || '(no line)').slice(0, 160));
      t.assert('E1c J on two parallel walls is refused parallel, 0 rows', /reason=parallel /.test(r1.l || '') && r1.rows.length === 0, (r1.l || '').slice(0, 120));
      const r2 = await pressJ([P1.id]); console.log('§ET E1c one ' + (r2.l || '(no line)').slice(0, 160));
      t.assert('E1c J on one wall is refused not-two-walls, 0 rows', /reason=not-two-walls /.test(r2.l || '') && r2.rows.length === 0, (r2.l || '').slice(0, 120));
    }
  }
  // ═════ E4 scale on a drawn wall ═════
  if (A) {
    await pg.evaluate(f => window.Bonsai.select(f), A.id); await sleep(500);
    const n0 = await len(), m = t.slog.length, hook = await pg.evaluate(() => !!window.__commitScale);
    if (!hook) inc('E4 SCALE', 'no gizmo scale commit hook on this page');
    else {
      await pg.evaluate(() => window.__commitScale('x', 1.5)); const l = await waitLine(/^§SCALE-REFUSE |^§SCALE commit /, m, 15000); await settle(m, 20000);
      const n1 = await len(); console.log('§ET E4 ' + (l || '(no line)').slice(0, 160) + ' rows=' + (n1 - n0));
      t.assert('E4 a scale on a drawn wall is refused (drawn-element), 0 rows', /reason=drawn-element /.test(l || '') && n1 === n0, (l || '').slice(0, 120));
    }
    await pg.keyboard.press('Escape');
  }
  // ═════ E5 export ═════
  {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const f = path.join(OUT, 'E5_tools.ifc'); fs.writeFileSync(f, Buffer.from(ex, 'base64'));
    const ids = A2 && B2 ? [A2.id, B2.id] : [], scr = ids.length ? await pg.evaluate(x => window.__et.vols(x), ids) : null;
    const r = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'joins_ifc.py'), f].concat(ids.map(i => 'Wall ' + i)), { encoding: 'utf8', maxBuffer: 1 << 26 });
    let j = null; try { j = JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { j = { error: (r.stderr || '').slice(-300) }; }
    console.log('§ET E5 ' + JSON.stringify(j && { walls: j.walls, statementsOurs: j.statementsOurs }) + ' screen=' + JSON.stringify(scr && scr.volumes));
    const bad = ids.filter(i => !(j && j.walls && typeof j.walls['Wall ' + i] === 'number' && rel(j.walls['Wall ' + i], scr.volumes[i]) <= 1e-4));
    if (!ids.length) inc('E5 EXPORT', 'no cornered walls'); else t.assert('E5 IfcOpenShell reads the cornered walls at their on-screen B-rep volumes (≤1e-4 rel), 0 statements on them', !!j && !j.error && bad.length === 0 && j.statementsOurs === 0, 'bad=' + JSON.stringify(bad));
  }
}, { protocolTimeout: 600000 });
