#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-WALL-COPY (prompts/SPEC_DESIGNER_PARITY.md §9c). Read the log after every run; an exit code is not evidence.
 * ISSUE: "drawn walls cannot be copied: the clipboard copies inserts only, so a wall, its type and its doors must be drawn again".
 * Real page, real gestures (Open Duplex, Wall tool with a new type, Copy into wall + a click, Ctrl+C / Ctrl+V + a click, #dim-type Enter, M + ArrowUp,
 * Ctrl+Z / Ctrl+Y). Every claim is a number off app state (op rows, mesh boxes, a ray through the hole), never pixels. A claim that judged nothing
 * prints INCONCLUSIVE (= not passed).
 *   W1  4 typed walls + a Duplex door Copied into the south wall; the 4 walls selected, Ctrl+C, Ctrl+V, a click ~12 m east → ONE gesture: 4 GEOM_WALL
 *       (typeRef = the source's), 1 GEOM_INSERT (the door), 1 GEOM_CUT (parent = the copied south wall, fillingFid = the copied door), 1 GEOM_LINK
 *       (RED on main: refused "nothing to copy")
 *   W2  every copied wall's / the door's mesh box = its source's + the paste shift (≤1e-5, Float32 meshes); the copied hole is open (a ray through its centre)
 *   W3  layer1=0.15 on ONE source wall (#dim-type) → all 8 walls 0.30 thick; Ctrl+Z → 0.25
 *   W4  the copied south wall nudged 1 m north (M, ArrowUp) carries the copied door; the source door does not move
 *   W5  Ctrl+Z ×2 (nudge, paste) removes the 7 pasted rows at once (none active); Ctrl+Y brings them back (boxes as W2)
 *   PAR incremental = cold replay after each committing step
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_wall_copy.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const inc = (t, name, why) => { console.log('§WC INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-WALL-COPY', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  await pg.evaluate(() => {
    window.__wc = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      thin(f) { const b = this.box(f); return b ? Math.min(b[3] - b[0], b[4] - b[1]) : null; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), undone: !!o.undone, p: o.p || o.parameters })); },
      len() { return window.Bonsai.oplog._allGeom().length; },
      active() { return window.Bonsai.oplog._geomOps().map(o => o.id); },
      solidAt(f, x, y, z) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length > 0; },
      async parity() { const O = window.Bonsai.oplog, snap = () => { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
          const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
          const k = String(m.userData.featureId), rec = p.count + ',' + h + ',' + (m.visible ? 1 : 0); out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; };
        const inc = snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
    };
  });
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__wc.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const ctrl = async (k) => { await blur(); await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control'); };
  const undoRedo = async (k) => { const m = t.slog.length; await ctrl(k); await waitLine(/§OPLOG (undo|redo|setUndone)/, m, 30000); await t.foldSettled(m, 90000); };
  const PAR = async (name) => { const r = await pg.evaluate(() => window.__wc.parity()); console.log('§WC PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' ' + JSON.stringify(r.diff) : ''));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' differ'); };

  // ═════ setup: Duplex, 4 typed walls beside it, a Duplex door copied into the south wall ═════
  await t.open('Duplex'); { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); } await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x) + 4, Math.floor(all.min.y)]; });
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 30000);
  for (let i = 0; i < 6 && await pg.evaluate(() => window.DesignerWall.mode) !== 'rect'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  await pg.waitForFunction(() => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'new'); }, { timeout: 30000 }).catch(() => {});
  await pg.select('#dim-wall-type', 'new'); await sleep(150);
  await typeIn('#dim-wall-tname', 'Ext 250'); await typeIn('#dim-wall-layers', '0.1, 0.05, 0.1'); await typeIn('#dim-wall-h', '3');
  await pg.evaluate((x, y) => window.__wc.plan(x + 4, y + 3, 22), gx, gy);
  let n0 = await pg.evaluate(() => window.__wc.len()), m = t.slog.length;
  await click(gx, gy); await click(gx + 8, gy + 6);
  const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await t.foldSettled(m, 60000);
  await t.clickSel('#b-wall'); await sleep(200);
  const walls = (await pg.evaluate(n => window.__wc.rows(n), n0)).filter(r => r.op_type === 'GEOM_WALL'), south = walls.find(w => w.p.axis.line.every(q => Math.abs(q[1] - gy) < 0.5));
  console.log('§WC walls ' + (wl || '(no line)').slice(0, 160) + ' ids=' + walls.map(w => w.id) + ' south=' + (south && south.id) + ' typeRef=' + JSON.stringify(walls.map(w => w.p.typeRef)));
  if (walls.length !== 4 || !south) { inc(t, 'SETUP', 'the typed rectangle did not commit'); return; }
  const door = await pg.evaluate(() => { const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => byId.get(o.parameters.slide.fillingFid)).find(fo => fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash);
    return c ? c.id : null; });
  await pg.evaluate(f => window.Bonsai.select(f), door); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await pg.evaluate((x, y) => window.__wc.plan(x + 4, y + 3, 22), gx, gy);
  n0 = await pg.evaluate(() => window.__wc.len()); m = t.slog.length;
  { const p = await pg.evaluate((x, y) => window.__wc.px(x, y, 3), gx + 3, gy); await pg.mouse.click(p[0], p[1]); }
  const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await t.foldSettled(m, 60000); await pg.keyboard.press('Escape'); await sleep(200);
  const din = await pg.evaluate(n => window.__wc.rows(n), n0), D = (din.find(r => r.op_type === 'GEOM_INSERT') || {}).id, DC = din.find(r => r.op_type === 'GEOM_CUT');
  console.log('§WC door source=' + door + ' ' + (il || '(no line)').slice(0, 200) + ' copy=' + D);
  if (D == null || !DC) { inc(t, 'SETUP', 'the door was not copied into the south wall'); return; }
  const srcIds = walls.map(w => w.id).concat([D]);
  const box0 = {}; for (const f of srcIds) box0[f] = await pg.evaluate(x => window.__wc.box(x), f);

  // ═════ W1 copy / paste ═════
  await pg.evaluate(ids => window.Bonsai.selectMany(ids), walls.map(w => w.id)); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();   // a selection may start a zoom fly: let it land before placing the camera
  m = t.slog.length; await ctrl('KeyC'); const lc = await waitLine(/^§CLIPBOARD copy /, m, 10000);
  await ctrl('KeyV'); const lp = await waitLine(/^§CLIPBOARD place /, m, 10000);
  await pg.evaluate((x, y) => window.__wc.plan(x + 10, y + 3, 34), gx, gy);
  const anchor = lp ? lp.match(/anchor=([-\d.]+),([-\d.]+)/) : null;
  n0 = await pg.evaluate(() => window.__wc.len()); const mp = t.slog.length;
  if (anchor) { const p = await pg.evaluate((x, y) => window.__wc.px(x, y, 0), +anchor[1] + 12, +anchor[2]); await pg.mouse.move(p[0], p[1]); await sleep(150); await pg.mouse.move(p[0] + 1, p[1]); await sleep(150); await pg.mouse.click(p[0] + 1, p[1]); }
  const lpaste = await waitLine(/^§CLIPBOARD paste |^§CLIPBOARD paste refused/, mp, 60000); if (lpaste && /paste n=/.test(lpaste)) await t.foldSettled(mp, 90000);
  const P = await pg.evaluate(n => window.__wc.rows(n), n0), gids = [...new Set(P.map(r => r.gid))];
  const cw = P.filter(r => r.op_type === 'GEOM_WALL'), ci = P.filter(r => r.op_type === 'GEOM_INSERT'), cc = P.filter(r => r.op_type === 'GEOM_CUT'), cl = P.filter(r => r.op_type === 'GEOM_LINK');
  const copyOf = {}; cw.concat(ci).forEach(r => { copyOf[r.p.copyOf] = r.id; });
  // the paste's own shift, exact: the copied south wall's first axis point minus its source's (the log line rounds it to 1 mm)
  const cS = cw.find(r => String(r.p.copyOf) === String(south.id)), shift = cS ? [cS.p.axis.line[0][0] - south.p.axis.line[0][0], cS.p.axis.line[0][1] - south.p.axis.line[0][1], 0] : null;
  console.log('§WC W1 ' + (lc || '(no copy line)').slice(0, 100) + ' | ' + (lpaste || '(no paste line)').slice(0, 260) + ' rows=' + JSON.stringify(P.map(r => [r.id, r.op_type, r.gid])) + ' copyOf=' + JSON.stringify(copyOf));
  const cs = copyOf[south.id], cd = copyOf[D];
  t.assert('W1 the 4 walls (+ their door) copied and pasted = ONE gesture: 4 GEOM_WALL (typeRef = the source\'s), 1 GEOM_INSERT, 1 GEOM_CUT (on the copied south wall, filled by the copied door), 1 GEOM_LINK',
    gids.length === 1 && cw.length === 4 && ci.length === 1 && cc.length === 1 && cl.length === 1 && cw.every(r => JSON.stringify(r.p.typeRef) === JSON.stringify(walls[0].p.typeRef)) &&
    cs != null && cd != null && String(cc[0].p.parent) === String(cs) && String(cc[0].p.slide && cc[0].p.slide.fillingFid) === String(cd) && String(cl[0].p.child) === String(cd) && String(cl[0].p.host) === String(cs),
    JSON.stringify({ gids, walls: cw.length, ins: ci.length, cuts: cc.length, links: cl.length, line: (lpaste || '').slice(0, 120) }));
  await PAR('W1 paste');
  if (!shift || cs == null || cd == null) { inc(t, 'W2-W5', 'no paste committed: ' + (lpaste || '(no line)').slice(0, 160)); return; }

  // ═════ W2 geometry ═════
  // the meshes are Float32 at |x| ~ 30 m (one ulp ≈ 2e-6 m), so a box compared off the mesh holds to 1e-5, not 1e-6; the max error is logged
  const TOL = 1e-5, err = (a, b) => a && b ? Math.max(...a.map((v, k) => Math.abs(v - (b[k] + shift[k % 3])))) : Infinity, near = (a, b) => err(a, b) <= TOL;
  const boxes = {}; for (const f of srcIds) boxes[f] = await pg.evaluate(x => window.__wc.box(x), copyOf[f]);
  const bad = srcIds.filter(f => !near(boxes[f], box0[f]));
  const v = cc[0].p.void, vc = [(v.c1[0] + v.c2[0]) / 2, (v.c1[1] + v.c2[1]) / 2, (v.c1[2] + v.c2[2]) / 2], open = await pg.evaluate((f, c) => window.__wc.solidAt(f, c[0], c[1], c[2]), cs, vc);
  console.log('§WC W2 shift=' + shift + ' maxErr=' + Math.max(...srcIds.map(f => err(boxes[f], box0[f]))).toExponential(2) + ' bad=' + JSON.stringify(bad) + ' hole centre=' + vc.map(x => x.toFixed(3)) + ' solid=' + open);
  t.assert('W2 every copy\'s mesh box = its source\'s + the paste shift (≤1e-5, Float32 meshes); the copied hole is open (a ray through its centre misses the copied wall)', bad.length === 0 && open === false, JSON.stringify({ bad, open }));

  // ═════ W3 type follows ═════
  await pg.evaluate(f => window.Bonsai.select(f), walls[1].id); await sleep(400);
  await pg.waitForFunction(() => { const e = document.getElementById('dim-type'); return e && e.style.display !== 'none'; }, { timeout: 30000 }).catch(() => {});
  m = t.slog.length; await typeIn('#dim-type', ''); await pg.click('#dim-type'); await pg.keyboard.type('layer1=0.15'); await pg.keyboard.press('Enter');
  const lt = await waitLine(/^§TYPE-EDIT |^§TYPE-REFUSE /, m, 30000); await t.foldSettled(m, 90000); await blur();
  const all8 = walls.map(w => w.id).concat(cw.map(r => r.id)), th1 = []; for (const f of all8) th1.push(await pg.evaluate(x => window.__wc.thin(x), f));
  await undoRedo('KeyZ'); const th0 = []; for (const f of all8) th0.push(await pg.evaluate(x => window.__wc.thin(x), f));
  console.log('§WC W3 ' + (lt || '(no line)').slice(0, 260) + ' thick after=' + JSON.stringify(th1.map(x => x == null ? null : +x.toFixed(6))) + ' undo=' + JSON.stringify(th0.map(x => x == null ? null : +x.toFixed(6))));
  t.assert('W3 an Edit type on ONE source wall (layer1=0.15) → all 8 walls 0.30 (≤1e-5, Float32 meshes); Ctrl+Z → 0.25', !!lt && /^§TYPE-EDIT /.test(lt) && th1.every(x => x != null && Math.abs(x - 0.30) <= 1e-5) && th0.every(x => x != null && Math.abs(x - 0.25) <= 1e-5), JSON.stringify({ th1, th0 }));
  await PAR('W3 type edit + undo');

  // ═════ W4 the copy rides ═════
  const sd0 = await pg.evaluate(f => window.__wc.box(f), D), cd0 = await pg.evaluate(f => window.__wc.box(f), cd);
  await pg.evaluate(f => window.Bonsai.select(f), cs); await sleep(400); await blur();
  m = t.slog.length; await pg.keyboard.press('m'); await sleep(300); await pg.keyboard.press('ArrowUp');
  const lm = await waitLine(/§MOVE commit|§LINK-RIDE|§GESTURE/, m, 30000); await t.foldSettled(m, 90000); await pg.keyboard.press('Escape'); await sleep(200);
  const sd1 = await pg.evaluate(f => window.__wc.box(f), D), cd1 = await pg.evaluate(f => window.__wc.box(f), cd), dyC = cd1[1] - cd0[1], dyS = sd1[1] - sd0[1];
  console.log('§WC W4 ' + (lm || '(no move line)').slice(0, 200) + ' copied door dy=' + dyC.toFixed(6) + ' source door dy=' + dyS.toFixed(6) + ' lines=' + JSON.stringify(t.slog.slice(m).filter(x => /MOVE|RIDE/.test(x)).slice(0, 4).map(x => x.slice(0, 140))));
  t.assert('W4 the copied south wall nudged 1 m north carries the copied door (dy = 1); the source door stays', Math.abs(dyC - 1) <= 1e-6 && Math.abs(dyS) <= 1e-9, JSON.stringify({ dyC, dyS }));
  await PAR('W4 nudge');

  // ═════ W5 one undo for the paste ═════
  await undoRedo('KeyZ');   // the nudge
  const before = await pg.evaluate(() => window.__wc.active()); await undoRedo('KeyZ');   // the paste
  const after = await pg.evaluate(() => window.__wc.active()), pastedIds = P.map(r => r.id), gone = pastedIds.every(id => !after.includes(id));
  await undoRedo('KeyY'); const back = await pg.evaluate(() => window.__wc.active()), boxesY = {}; for (const f of srcIds) boxesY[f] = await pg.evaluate(x => window.__wc.box(x), copyOf[f]);
  const badY = srcIds.filter(f => !near(boxesY[f], box0[f]));
  console.log('§WC W5 active ' + before.length + ' → ' + after.length + ' (pasted ' + pastedIds.length + ' gone=' + gone + ') → redo ' + back.length + ' badBoxes=' + JSON.stringify(badY));
  t.assert('W5 ONE Ctrl+Z removes all ' + pastedIds.length + ' pasted rows (walls, door, hole, link); Ctrl+Y brings them back where W2 put them', gone && before.length - after.length === pastedIds.length && pastedIds.every(id => back.includes(id)) && badY.length === 0,
    JSON.stringify({ before: before.length, after: after.length, back: back.length, badY }));
  await PAR('W5 undo/redo');
}, { protocolTimeout: 900000 });
