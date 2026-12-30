#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-ROOM-SAVE (prompts/SPEC_DESIGNER_PARITY.md §9e.a). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a room blocks Save: the gate reads a door in the room's own bounding wall as a clash with the room" (Part IV film take D:
 * §SAVE_GATE red=1 clash(238, 241)). Real page, real gestures: Open Duplex, Wall ▸ Rectangle, Copy into wall + a click, Slab ▸ Room ▸ Pick walls,
 * Save (window.__runSave = the Save button's function). Every claim is a number off app state (op rows, mesh boxes, the gate's pairs), never pixels.
 * A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   S1  not vacuous: the door's box and the room's box interpenetrate deeper than SdgGate.CLASH_TOL, and SdgGate.evaluate over the scene boxes WITH
 *       the room's box names clash(door, room)
 *   S2  Save: no red pair holds the room (RED on main: clash(door, room))
 *   S3  scope: the gate's box set = featureId meshes − anchors − rooms (door + 4 walls in it), and a wall drawn THROUGH the middle of the room's south
 *       wall (no join) still makes Save name clash(that wall, south wall)
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_room_save.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const inc = (t, name, why) => { console.log('§RS INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-ROOM-SAVE', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  await pg.evaluate(() => {
    window.__rs = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      rows(n) { const O = window.Bonsai.oplog; return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters })); },
      len() { return window.Bonsai.oplog._allGeom().length; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      gbox(f) { const m = this.mesh(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; },
      census() { let all = 0, anc = 0, room = 0; for (const m of window.Bonsai.group().children) { if (!(m.isMesh && m.userData && m.userData.featureId != null)) continue; all++; if (m.userData.anchor) anc++; else if (m.userData.room) room++; } return { all, anc, room, gate: Object.keys(window.__gateBoxes()).length }; },
    };
  });
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__rs.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode, kind: window.DesignerWall.kind } : null);
  const toolOn = async (tool) => { const s = await DW(); if (!(s && s.active && s.tool === tool)) { const m = t.slog.length; await t.clickSel('#b-' + tool); await waitLine(/§(WALL|SLAB|ROOF) tool on/, m, 30000); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await t.clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } return (await DW()).mode; };
  const setKind = async (k) => { for (let i = 0; i < 5 && (await DW()).kind !== k; i++) { await t.clickSel('#b-slabkind'); await sleep(120); } return (await DW()).kind; };
  const save = async () => { const m = t.slog.length; const r = await pg.evaluate(async () => { const x = await window.__runSave(); return { ok: x.ok, reason: x.reason, red: (x.red || []).map(q => [q.kind, q.a, q.b]) }; }); return Object.assign(r, { line: t.slog.slice(m).find(l => /^§SAVE_GATE /.test(l)) || null }); };
  const hasPair = (red, a, b) => (red || []).some(q => (q[1] === a && q[2] === b) || (q[1] === b && q[2] === a));
  const holds = (red, a) => (red || []).some(q => q[1] === a || q[2] === a);

  // ═════ setup: Duplex, a typed 8 × 6 rectangle beside it, a Duplex door copied into its south wall, a room picked from the chain ═════
  await t.open('Duplex'); { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); } await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x) + 4, Math.floor(all.min.y)]; });
  await toolOn('wall'); await setMode('rect'); await typeIn('#dim-wall-t', '0.25'); await typeIn('#dim-wall-h', '3');
  await pg.evaluate((x, y) => window.__rs.plan(x + 4, y + 3, 22), gx, gy);
  let n0 = await pg.evaluate(() => window.__rs.len()), m = t.slog.length;
  await click(gx, gy); await click(gx + 8, gy + 6);
  const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await t.foldSettled(m, 60000);
  await toolOff();
  const walls = (await pg.evaluate(n => window.__rs.rows(n), n0)).filter(r => r.op_type === 'GEOM_WALL'), south = walls.find(w => w.p.axis.line.every(q => Math.abs(q[1] - gy) < 0.5));
  console.log('§RS walls ' + (wl || '(no line)').slice(0, 140) + ' ids=' + walls.map(w => w.id) + ' south=' + (south && south.id));
  if (walls.length !== 4 || !south) { inc(t, 'SETUP', 'the rectangle did not commit'); return; }
  const door = await pg.evaluate(() => { const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => byId.get(o.parameters.slide.fillingFid)).find(fo => fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash);
    return c ? c.id : null; });
  await pg.evaluate(f => window.Bonsai.select(f), door); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await pg.evaluate((x, y) => window.__rs.plan(x + 4, y + 3, 22), gx, gy);
  n0 = await pg.evaluate(() => window.__rs.len()); m = t.slog.length;
  { const p = await pg.evaluate((x, y) => window.__rs.px(x, y, 3), gx + 3, gy); await pg.mouse.click(p[0], p[1]); }
  const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await t.foldSettled(m, 60000); await pg.keyboard.press('Escape'); await sleep(200);
  const D = ((await pg.evaluate(n => window.__rs.rows(n), n0)).find(r => r.op_type === 'GEOM_INSERT') || {}).id;
  console.log('§RS door source=' + door + ' ' + (il || '(no line)').slice(0, 160) + ' copy=' + D);
  if (D == null) { inc(t, 'SETUP', 'the door was not copied into the south wall'); return; }
  await toolOn('slab'); const kind = await setKind('room'); await setMode('pick'); await typeIn('#dim-slab-t', '');
  await pg.evaluate((x, y) => window.__rs.plan(x + 4, y + 3, 22), gx, gy);
  n0 = await pg.evaluate(() => window.__rs.len()); m = t.slog.length;
  await click(gx + 6, gy, 3);
  const rl = await waitLine(/^§SLAB commit |^§SLAB-REFUSE /, m, 30000); if (rl && / commit /.test(rl)) await t.foldSettled(m, 60000);
  await toolOff();
  const room = ((await pg.evaluate(n => window.__rs.rows(n), n0)).find(r => r.op_type === 'GEOM_SLAB' && r.p.kind === 'room') || {}).id;
  console.log('§RS room kind=' + kind + ' ' + (rl || '(no line)').slice(0, 160) + ' room=' + room);
  if (room == null) { inc(t, 'SETUP', 'Room ▸ Pick walls did not commit'); return; }

  // ═════ S1 not vacuous ═════
  const s1 = await pg.evaluate((d, r) => { const G = window.SdgGate, bd = window.__rs.gbox(d), br = window.__rs.gbox(r), boxes = window.__gateBoxes(); boxes[r] = br;
    const res = G.evaluate({}, boxes, [d, r], window.__gateRel(), {}); return { pen: bd && br ? G.penetration(bd, br) : null, tol: G.CLASH_TOL, red: res.red.map(q => [q.kind, q.a, q.b]) }; }, D, room);
  console.log('§RS S1 door=' + D + ' room=' + room + ' penetration=' + s1.pen + ' tol=' + s1.tol + ' evaluate(with the room box) red=' + JSON.stringify(s1.red));
  t.assert('S1 not vacuous: the door and the room interpenetrate (' + (s1.pen != null ? s1.pen.toFixed(4) : '?') + ' m > ' + s1.tol + ') and the gate over boxes WITH the room names clash(door, room)',
    s1.pen > s1.tol && hasPair(s1.red, D, room), JSON.stringify(s1));

  // ═════ S2 Save ═════
  const sv = await save();
  console.log('§RS S2 save ok=' + sv.ok + ' reason=' + sv.reason + ' red=' + JSON.stringify(sv.red) + ' line=' + (sv.line || '(none)'));
  t.assert('S2 Save: no red pair holds the room #' + room + ' (main: clash(door, room))', !!sv.line && !holds(sv.red, room), JSON.stringify(sv.red));

  // ═════ S3 scope ═════
  const c = await pg.evaluate(() => window.__rs.census());
  const inGate = await pg.evaluate(ids => { const b = window.__gateBoxes(); return ids.filter(f => b[f] != null).length; }, walls.map(w => w.id).concat([D]));
  console.log('§RS S3 census ' + JSON.stringify(c) + ' door+walls in gate=' + inGate + '/5 §GATE-SPACE=' + JSON.stringify(t.slog.filter(l => /^§GATE-SPACE /.test(l)).slice(-2)));
  t.assert('S3a the gate\'s boxes = featureId meshes − anchors − rooms (' + c.all + ' − ' + c.anc + ' − ' + c.room + ' = ' + c.gate + '), the door and the 4 walls in it',
    c.room >= 1 && c.gate === c.all - c.anc - c.room && inGate === 5, JSON.stringify(c));
  await toolOn('wall'); await setMode('line'); await typeIn('#dim-wall-t', '0.25'); await typeIn('#dim-wall-h', '3');
  if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();   // the room's commit may still be flying the camera: let it land before placing it
  await pg.evaluate((x, y) => window.__rs.plan(x + 6, y, 16), gx, gy); await sleep(300);
  n0 = await pg.evaluate(() => window.__rs.len()); m = t.slog.length;
  await click(gx + 6, gy - 2.5); await click(gx + 6, gy + 2.5);
  const xl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (xl && / commit /.test(xl)) await t.foldSettled(m, 60000);
  await toolOff();
  const X = ((await pg.evaluate(n => window.__rs.rows(n), n0)).find(r => r.op_type === 'GEOM_WALL') || {}).id;
  if (X == null) inc(t, 'S3b', 'the crossing wall did not commit');
  else {
    const sx = await save();
    const dx = await pg.evaluate((a, b) => { const B = window.__gateBoxes(), R = window.__gateRel(), ax = (window.Bonsai.oplog._geomOps().find(o => o.id === a) || {}).parameters;
      return { axis: ax && ax.axis && ax.axis.line, related: R.related(a, b), pen: B[a] && B[b] ? window.SdgGate.penetration(B[a], B[b]) : null }; }, X, south.id);
    console.log('§RS S3b crossing wall=' + X + ' ' + JSON.stringify(dx) + ' save ok=' + sx.ok + ' red=' + JSON.stringify(sx.red));
    t.assert('S3b a wall drawn THROUGH the south wall\'s middle (no join) still makes Save name clash(#' + X + ', south #' + south.id + '); the room is in no pair',
      hasPair(sx.red, X, south.id) && !holds(sx.red, room), JSON.stringify(sx.red));
  }
}, { protocolTimeout: 300000 });
