#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-DESIGNER-CHAIN, Part I (prompts/SPEC_DESIGNER_PARITY.md §6a). Read the log after every run; an exit code is not evidence.
 * ISSUE: "every sentence of the film's Part I must be tied to a witness that proves it, in ONE run the film itself follows" — each Designer
 * gesture has its own witness on its own fixture; nothing showed them working TOGETHER (the §2/§4 seam #3973 was such a gap) or offline.
 * Phase A, online, BLDG (default Duplex), real Open + toolbar + canvas clicks + typed fields, every check a number off app state:
 *   §DP-WALLS  a new type "Ext 250" (0.1, 0.05, 0.1; h 3), a closed rectangle → 4 GEOM_WALL + 1 GEOM_TYPE in ONE gid
 *   §DP-DOOR   a model door, Copy into wall, a click on the south wall → INSERT + CUT + LINK in one gid; a ray through the hole misses the wall
 *   §DP-FLOOR  Slab ▸ Floor ▸ Pick walls → 1 GEOM_SLAB, area (a−t)(b−t), t 0.25 (the type's)
 *   §DP-ROOF   Roof ▸ Pick walls ▸ Enter → 1 GEOM_ROOF HIP_ROOF
 *   §DP-PARAM  h=3.2 on the door's wall → 1 GEOM_PARAM, its top 3.2, the hole still open
 *   §DP-TYPE   layer1=0.15 → 1 GEOM_TYPE_OVERRIDE, all 4 walls 0.30 thick, the hole still open
 *   §DP-UNDO   Ctrl+Z → 0.25, Ctrl+Y → 0.30
 *   §DP-DELETE Delete the door's wall → wall + door gone, the note names "1 door", one history entry; Ctrl+Z → both back
 *   §DP-SIGNED the whole op-log verifies
 *   §DP-EXPORT IFC: IfcWallType "Ext 250" with 4 walls and layers [0.15, 0.05, 0.1] (IfcOpenShell, 0 statements on what we wrote); the floor
 *              and roof with their classes; a FRESH page re-opens the file (real Open ▸ local file) and gets the walls, floor and roof back
 * Phase B, OFFLINE (the W-DXF-AIRGAP cut, checked), an empty model: walls + floor + roof + h=3.2 + Edit type + undo/redo + IFC export
 *   §DP-OFFLINE  each commits, no failed request for an app file
 *   §DP-COST     each commit's wall time from the app's own commit line (recorded, never asserted)
 * PART=2 (prompts/SPEC_DESIGNER_PARITY.md §6 steps 1–9 with F7 + F2-as-typed, §6a PART II): the palette joins the chain —
 *   §DP-PALETTE  Duplex opened, Palette ▸ "Add this model's types": its wall types (layer sets) and door types (real meshes) are entries (F7)
 *   then Clear (a NEW EMPTY model) and the same steps, but the walls are drawn WITH a palette wall type (its GEOM_TYPE names the source model,
 *   each wall Σ layers thick) and the door is a palette door type placed into a wall (TYPE + INSERT + CUT + LINK, one gid; F2 "a door of a
 *   chosen type"); the type edit is layer1 + 0.05 on that type; the export carries the palette IfcWallType (its layers) + IfcDoorType (its door).
 *   Phase B: the online visit opens Duplex and adds its types; offline, an empty model, the same palette steps (door included).
 * EXPORT=0 skips the export + re-open (logged, not judged): Hospital's IFC is 752 MB (11.75 M vertices as triangles), so F11 is proven on Duplex.
 * usage: [PART=1|2] [BLDG=Duplex|Hospital] [PHASES=A,B] [EXPORT=0] flock <lock> timeout 2400 node modeller/tests/witness_designer_chain.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer'));
const initSqlJs = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'sql.js'));
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'chain');
const BLDG = process.env.BLDG || 'Duplex', PHASES = (process.env.PHASES || 'A,B').split(','), PART = process.env.PART || '1';
const T6 = 1e-6, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
const COST = [];
let A_PAL = null;   // PART=2: the palette types phase A chose

// ── the chain's gestures, on any page (online harness page or the offline page): c = {pg, slog, assert, inc, tag} ──
function chainOps(c) {
  const pg = c.pg;
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = c.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const settle = async (mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 90000)) { if (c.slog.slice(mark).some(l => /^§BONSAI chain ops=/.test(l)) && await pg.evaluate(() => !!(window.Bonsai && window.Bonsai._pending && window.Bonsai._pending.size === 0))) return true; await sleep(250); } return false; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, d) => window.__dc.px(a, b, d), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(50); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const clickSel = async (sel) => { await pg.click(sel); await sleep(200); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode, kind: window.DesignerWall.kind } : null);
  const toolOn = async (tool) => { const s = await DW(); if (!(s && s.active && s.tool === tool)) { const m = c.slog.length; await clickSel('#b-' + tool); const l = await waitLine(/§(WALL|SLAB|ROOF) tool on/, m, 60000);
    const s2 = await DW(); if (!(s2 && s2.active && s2.tool === tool)) console.log('§DP-DIAG toolOn ' + tool + ' line=' + JSON.stringify(l) + ' state=' + JSON.stringify(s2) + ' at=' + await pg.evaluate(t => { const b = document.getElementById('b-' + t), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return JSON.stringify({ btn: [Math.round(r.left), Math.round(r.top), Math.round(r.width)], hit: e ? (e.id || e.className || e.tagName) : null, palette: !!(window.DesignerPalette && window.DesignerPalette.open), placing: !!(window.DesignerPalette && window.DesignerPalette.placing) }); }, tool) + ' lines=' + JSON.stringify(c.slog.slice(m).slice(-5).map(x => x.slice(0, 100)))); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await clickSel('#b-wallmode'); await sleep(120); } };
  const setKind = async (k) => { for (let i = 0; i < 4 && (await DW()).kind !== k; i++) { await clickSel('#b-slabkind'); await sleep(120); } };
  const key = async (k) => { await blur(); const n0 = await pg.evaluate(() => window.__dc.len()), m = c.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control');
    const t0 = Date.now(); while (Date.now() - t0 < 30000 && await pg.evaluate(() => window.__dc.len()) === n0) await sleep(200); await settle(m); };
  // select, then wait until the CAMERA is still (a zoom-to-selection fly on a big building outlasts __flyLive: Hospital, measured — a click
  // during it cancels the fly and lands from wherever the camera was)
  const select = async (fid) => { await pg.evaluate(f => window.Bonsai.select(f), fid); await sleep(400);
    let last = null, still = 0; const t0 = Date.now();
    while (Date.now() - t0 < 45000 && still < 4) { const p = await pg.evaluate(() => { const c = window.A.camera.position; return [c.x, c.y, c.z]; }); if (last && Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 1e-4 && !(await pg.evaluate(() => !!window.__flyLive))) still++; else still = 0; last = p; await sleep(250); } };
  const cost = (step, line) => { const ms = ((line || '').match(/ ms=(\d+)/) || [])[1]; COST.push({ tag: c.tag, step, ms: ms != null ? +ms : null }); console.log('§DP-COST ' + c.tag + ' step=' + step + ' ms=' + (ms != null ? ms : 'n/a') + ' bldg=' + c.bldg + ' elements=' + c.elements); };
  return { waitLine, settle, blur, typeIn, click, clickSel, toolOn, toolOff, setMode, setKind, key, select, cost };
}

async function installHelpers(pg) {
  await pg.evaluate(() => {
    window.__dc = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      len() { const O = window.Bonsai.oplog; return O.db ? O._allGeom().length : 0; },   // after Clear (PART=2) the op-log has no DB until the next commit
      active() { const O = window.Bonsai.oplog; return O.db ? O._geomOps().length : 0; },
      rows(n) { const O = window.Bonsai.oplog; if (!O.db) return []; const gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), undone: !!o.undone, p: o.p || o.parameters })); },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      thin(f) { const b = this.box(f); return b ? Math.min(b[3] - b[0], b[4] - b[1]) : null; },
      // a horizontal ray across the wall's thin axis through (x, y, z): true = it meets the wall mesh (solid), false = the hole is open there
      solidAt(f, x, y, z) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length > 0; },
      area(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; },
      elements() { return window.Bonsai.group().children.filter(o => o.isMesh && o.userData.featureId != null).length; },
    };
  });
}

// the Designer steps (walls, door?, floor, roof, param, type, undo/redo, delete?) at plan rectangle [X0,Y0]–[X1,Y1]; door = a model door fid or null
async function designerSteps(c, X0, Y0, X1, Y1, door, pal) {
  const pg = c.pg, H = chainOps(c), CX = (X0 + X1) / 2, CY = (Y0 + Y1) / 2, P = c.tag, R = {};
  // PART=2: the palette wall type W (its Σ layers = T0) and door type D; PART=1: a new typed type "Ext 250" (0.1, 0.05, 0.1)
  const T0 = pal ? pal.W.t : 0.25, L0 = pal ? pal.W.layers.map(l => l.thickness) : [0.1, 0.05, 0.1], T1 = +(T0 + 0.05).toFixed(9), L1 = [+(L0[0] + 0.05).toFixed(9)].concat(L0.slice(1));
  R.T0 = T0; R.T1 = T1; R.L1 = L1;
  // §DP-WALLS
  await H.toolOn('wall'); await H.setMode('rect');
  const opt = pal ? 'pal:' + pal.W.key : 'new';
  await pg.waitForFunction(v => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === v); }, { timeout: 60000 }, opt).catch(() => {});
  await pg.select('#dim-wall-type', opt); await sleep(150);
  if (!pal) { await H.typeIn('#dim-wall-tname', 'Ext 250'); await H.typeIn('#dim-wall-layers', '0.1, 0.05, 0.1'); await H.typeIn('#dim-wall-h', '3'); }
  else if (!(pal.W.h > 0)) await H.typeIn('#dim-wall-h', '3');   // the palette type states no common height: the tool asks for one (typed, never guessed)
  await pg.evaluate((x, y) => window.__dc.plan(x, y, 22), CX, CY);
  let n0 = await pg.evaluate(() => window.__dc.len()), m = c.slog.length;
  await H.click(X0, Y0); await H.click(X1, Y1);
  const wl = await H.waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await H.settle(m);
  await pg.select('#dim-wall-type', ''); await H.toolOff();
  let rows = await pg.evaluate(n => window.__dc.rows(n), n0);
  const walls = rows.filter(r => r.op_type === 'GEOM_WALL'), ty = rows.find(r => r.op_type === 'GEOM_TYPE');
  console.log('§DP-WALLS ' + P + ' ' + (wl || '(no line)').slice(0, 170) + ' rows=' + JSON.stringify(rows.map(r => r.op_type)) + ' gids=' + new Set(rows.map(r => r.gid)).size + (pal ? ' ' + (c.slog.slice(m).find(l => /^§PALETTE-USE /.test(l)) || '(no §PALETTE-USE line)') : ''));
  if (!pal) c.assert(P + ' WALLS a new type + a closed rectangle = 4 GEOM_WALL + 1 GEOM_TYPE in ONE gesture (F1, F6)', walls.length === 4 && !!ty && new Set(rows.map(r => r.gid)).size === 1, rows.length + ' rows');
  else { const t0 = walls.length === 4 ? await pg.evaluate(ids => ids.map(f => window.__dc.thin(f)), walls.map(w => w.id)) : [];
    c.assert(P + ' WALLS the palette wall type "' + pal.W.name + '" + a closed rectangle = 4 GEOM_WALL + 1 GEOM_TYPE in ONE gesture; the type row names the source model; each wall Σ layers = ' + T0 + ' m thick (≤1e-5) (F1, F7)',
      walls.length === 4 && !!ty && new Set(rows.map(r => r.gid)).size === 1 && ty.p.source && ty.p.source.model === pal.model && ty.p.source.palette === pal.W.key && t0.every(v => Math.abs(v - T0) <= 1e-5),
      rows.length + ' rows; source=' + JSON.stringify(ty && ty.p.source) + ' thin=' + JSON.stringify(t0.map(v => v && +v.toFixed(6)))); }
  H.cost('walls', wl);
  if (walls.length !== 4 || !ty) { c.inc(P + ' REST', 'the walls did not commit'); return R; }
  // the south wall = the one whose axis runs along y = Y0
  const south = walls.find(w => w.p.axis.line.every(q => Math.abs(q[1] - Y0) < 0.5)) || walls[0];
  R.walls = walls.map(w => w.id); R.south = south.id; R.type = ty.id;
  let hole = null;
  // §DP-DOOR (PART=2): the palette door type, a click on the south wall (F2 "a door of a chosen type")
  if (pal && pal.D) {
    const open = await pg.evaluate(() => !!(window.DesignerPalette && window.DesignerPalette.open));
    if (!open) { m = c.slog.length; await H.clickSel('#b-palette'); await H.waitLine(/^§PALETTE panel open/, m, 60000); }
    m = c.slog.length; await pg.evaluate(k => document.querySelector('#palette-panel .pal-row[data-key="' + k + '"]').scrollIntoView({ block: 'center' }), pal.D.key); await sleep(150); await H.clickSel('#palette-panel .pal-row[data-key="' + pal.D.key + '"]'); await H.waitLine(/^§PALETTE placing armed/, m, 10000);
    await pg.evaluate((x, y) => window.__dc.plan(x, y, 14), CX, Y0);
    n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length; await H.click(CX, Y0, 3);
    const dl = await H.waitLine(/^§PALETTE-DOOR commit |^§PALETTE-REFUSE /, m, 30000); if (dl && / commit /.test(dl)) await H.settle(m);
    await H.clickSel('#b-palette'); await sleep(200);   // the panel closed: the canvas is the user's again
    rows = await pg.evaluate(n => window.__dc.rows(n), n0);
    const cut = rows.find(r => r.op_type === 'GEOM_CUT'), ins = rows.find(r => r.op_type === 'GEOM_INSERT'), dty = rows.find(r => r.op_type === 'GEOM_TYPE');
    if (cut) { const v = cut.p.void; hole = [(v.c1[0] + v.c2[0]) / 2, (v.c1[1] + v.c2[1]) / 2, (v.c1[2] + v.c2[2]) / 2]; R.door = ins && ins.id; }
    const open2 = hole ? await pg.evaluate((f, h) => window.__dc.solidAt(f, h[0], h[1], h[2]), south.id, hole) : null;
    console.log('§DP-DOOR ' + P + ' palette entry=' + pal.D.key + ' "' + pal.D.name + '" ' + (dl || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rows.map(r => r.op_type)) + ' holeSolid=' + open2);
    c.assert(P + ' DOOR the palette door type "' + pal.D.name + '" into the south wall = GEOM_TYPE + GEOM_INSERT {typeRef} + GEOM_CUT + GEOM_LINK in ONE gesture; a ray through the hole misses the wall (F2, F7)',
      JSON.stringify(rows.map(r => r.op_type).sort()) === JSON.stringify(['GEOM_CUT', 'GEOM_INSERT', 'GEOM_LINK', 'GEOM_TYPE']) && new Set(rows.map(r => r.gid)).size === 1 && !!ins && !!dty && String(ins.p.typeRef) === String(dty.id) && dty.p.source && dty.p.source.model === pal.model && open2 === false,
      'rows=' + rows.length + ' holeSolid=' + open2);
    H.cost('palette-door', dl);
  }
  // §DP-DOOR
  if (door != null && !pal) {
    await H.select(door);
    const en = await pg.evaluate(() => !(document.getElementById('b-insopen') || {}).disabled);
    await H.clickSel('#b-insopen'); await sleep(300);
    await pg.evaluate((x, y) => window.__dc.plan(x, y, 14), CX, Y0);
    n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length; await H.click(CX, Y0, 3);
    const il = await H.waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await H.settle(m);
    if (!il) { const dg = await pg.evaluate((x, y) => { const p = window.__dc.px(x, y, 3), cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster();
        rc.setFromCamera(new window.THREE.Vector2((p[0] - cv.left) / cv.width * 2 - 1, -((p[1] - cv.top) / cv.height) * 2 + 1), window.A.camera);
        const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0];
        const el = document.elementFromPoint(p[0], p[1]);
        return { stat: (document.getElementById('stat') || {}).textContent, px: p.map(Math.round), firstHit: h ? h.object.userData.featureId : null, hitZ: h ? +h.point.z.toFixed(3) : null, camZ: +window.A.camera.position.z.toFixed(2), near: window.A.camera.near, far: window.A.camera.far, elAt: el ? el.tagName + '#' + el.id : null }; }, CX, Y0);
      console.log('§DP-DOOR-DIAG ' + P + ' ' + JSON.stringify(dg) + ' lastLines=' + JSON.stringify(c.slog.slice(m).slice(-4).map(x => x.slice(0, 120)))); }
    await pg.keyboard.press('Escape'); await sleep(200);
    rows = await pg.evaluate(n => window.__dc.rows(n), n0);
    const cut = rows.find(r => r.op_type === 'GEOM_CUT');
    if (cut) { const v = cut.p.void; hole = [(v.c1[0] + v.c2[0]) / 2, (v.c1[1] + v.c2[1]) / 2, (v.c1[2] + v.c2[2]) / 2]; R.door = (rows.find(r => r.op_type === 'GEOM_INSERT') || {}).id; }
    const open = hole ? await pg.evaluate((f, h) => window.__dc.solidAt(f, h[0], h[1], h[2]), south.id, hole) : null;
    console.log('§DP-DOOR ' + P + ' source=' + door + ' button=' + en + ' ' + (il || '(no line)').slice(0, 150) + ' rows=' + JSON.stringify(rows.map(r => r.op_type)) + ' holeSolid=' + open);
    c.assert(P + ' DOOR a model door copied into the south wall = INSERT + CUT + LINK in one gesture; a ray through the hole misses the wall', JSON.stringify(rows.map(r => r.op_type).sort()) === JSON.stringify(['GEOM_CUT', 'GEOM_INSERT', 'GEOM_LINK']) && new Set(rows.map(r => r.gid)).size === 1 && open === false, 'rows=' + rows.length + ' holeSolid=' + open);
  }
  const holeOpen = async () => hole ? pg.evaluate((f, h) => !window.__dc.solidAt(f, h[0], h[1], h[2]), south.id, hole) : null;
  // §DP-FLOOR
  await H.toolOn('slab'); await H.setKind('floor'); await H.setMode('pick'); await H.typeIn('#dim-slab-t', '0.2');
  await pg.evaluate((x, y) => window.__dc.plan(x, y, 22), CX, CY);
  n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length; await H.click(CX - 1, Y0, 3);
  const fl = await H.waitLine(/^§SLAB commit |§SLAB-REFUSE/, m, 30000); if (fl && / commit /.test(fl)) await H.settle(m);
  await H.toolOff();
  rows = await pg.evaluate(n => window.__dc.rows(n), n0);
  // a × b from the walls' own rows (a click lands ~1e-7 m off the grid; the face lines follow the rows exactly — W-CLASSED-OPS C6's rule)
  const ax = walls.flatMap(w => w.p.axis.line), A = Math.max(...ax.map(q => q[0])) - Math.min(...ax.map(q => q[0])), B = Math.max(...ax.map(q => q[1])) - Math.min(...ax.map(q => q[1]));
  const fr = rows.find(r => r.op_type === 'GEOM_SLAB'), want = (A - T0) * (B - T0);
  const fa = fr ? await pg.evaluate(p => window.__dc.area(p), fr.p.boundary.points) : null;
  console.log('§DP-FLOOR ' + P + ' ' + (fl || '(no line)').slice(0, 160) + ' area=' + fa + ' want (a−t)(b−t)=' + want);
  c.assert(P + ' FLOOR Pick walls on the typed walls = 1 GEOM_SLAB FLOOR, area (a−' + T0 + ')(b−' + T0 + '), a × b from the rows (≤1e-9) (F3)', !!fr && rows.length === 1 && fr.p.ifc_class === 'IfcSlab' && fr.p.kind === 'floor' && Math.abs(fa - want) <= 1e-9, 'area=' + fa + ' (' + (fl || '').slice(0, 80) + ')');
  H.cost('floor', fl); R.floor = fr && fr.id;
  // §DP-ROOF
  await H.toolOn('roof'); await H.setMode('pick'); await H.typeIn('#dim-roof-t', '0.2'); await H.typeIn('#dim-roof-pitch', '30'); await H.typeIn('#dim-roof-oh', '0.3'); await H.typeIn('#dim-roof-z', '3');
  await pg.evaluate((x, y) => window.__dc.plan(x, y, 22), CX, CY);
  n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length; await H.click(CX - 1, Y0, 3);
  await H.waitLine(/§ROOF outline |§ROOF-REFUSE/, m, 30000); await H.blur(); await pg.keyboard.press('Enter');
  const rl = await H.waitLine(/^§ROOF commit |§ROOF-REFUSE/, m, 30000); if (rl && / commit /.test(rl)) await H.settle(m);
  await H.toolOff();
  rows = await pg.evaluate(n => window.__dc.rows(n), n0);
  const rr = rows.find(r => r.op_type === 'GEOM_ROOF');
  console.log('§DP-ROOF ' + P + ' ' + (rl || '(no line)').slice(0, 170));
  c.assert(P + ' ROOF Pick walls + Enter = 1 GEOM_ROOF HIP_ROOF (F4)', !!rr && rows.length === 1 && rr.p.predefined_type === 'HIP_ROOF', (rl || '').slice(0, 90));
  H.cost('roof', rl); R.roof = rr && rr.id;
  // §DP-PARAM
  await H.select(south.id);
  n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length;
  await H.typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type('h=3.2'); await pg.keyboard.press('Enter');
  const pl = await H.waitLine(/^§PARAM commit |^§PARAM-REFUSE /, m, 60000); if (pl && /commit/.test(pl)) await H.settle(m); await H.blur();
  rows = await pg.evaluate(n => window.__dc.rows(n), n0);
  const top = await pg.evaluate(f => { const b = window.__dc.box(f); return b ? b[5] : null; }, south.id), ho1 = await holeOpen();
  console.log('§DP-PARAM ' + P + ' ' + (pl || '(no line)').slice(0, 150) + ' top=' + top + ' holeOpen=' + ho1);
  c.assert(P + ' PARAM h=3.2 on the door\'s wall = 1 GEOM_PARAM, its top 3.2 (≤1e-5)' + (hole ? ', the hole still open' : '') + ' (F5)', rows.length === 1 && rows[0].op_type === 'GEOM_PARAM' && Math.abs(top - 3.2) <= 1e-5 && ho1 !== false, 'rows=' + rows.length + ' top=' + top + ' hole=' + ho1);
  H.cost('param', pl);
  // §DP-TYPE
  await H.select(walls[1].id);
  n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length;
  await H.typeIn('#dim-type', ''); await pg.click('#dim-type'); await pg.keyboard.type('layer1=' + L1[0]); await pg.keyboard.press('Enter');
  const tl = await H.waitLine(/^§TYPE-EDIT |^§TYPE-REFUSE /, m, 60000); if (tl && /^§TYPE-EDIT /.test(tl)) await H.settle(m); await H.blur(); await pg.keyboard.press('Escape');
  rows = await pg.evaluate(n => window.__dc.rows(n), n0);
  const th = async () => pg.evaluate(ids => ids.map(f => window.__dc.thin(f)), walls.map(w => w.id));
  const t1 = await th(), ho2 = await holeOpen();
  console.log('§DP-TYPE ' + P + ' ' + (tl || '(no line)').slice(0, 150) + ' thickness=' + JSON.stringify(t1.map(v => v && +v.toFixed(6))) + ' holeOpen=' + ho2);
  c.assert(P + ' TYPE layer1=' + L1[0] + ' = 1 GEOM_TYPE_OVERRIDE and all 4 walls ' + T1 + ' thick (≤1e-5)' + (hole ? ', the hole still open' : '') + ' (F6)', rows.length === 1 && rows[0].op_type === 'GEOM_TYPE_OVERRIDE' && t1.every(v => Math.abs(v - T1) <= 1e-5) && ho2 !== false, JSON.stringify(t1));
  H.cost('type', tl);
  // §DP-UNDO
  await H.key('KeyZ'); const t2 = await th(); await H.key('KeyY'); const t3 = await th();
  console.log('§DP-UNDO ' + P + ' undo ' + JSON.stringify(t2.map(v => v && +v.toFixed(6))) + ' redo ' + JSON.stringify(t3.map(v => v && +v.toFixed(6))));
  c.assert(P + ' UNDO Ctrl+Z → the 4 walls back to ' + T0 + '; Ctrl+Y → ' + T1 + ' (≤1e-5) (F6 "one undo")', t2.every(v => Math.abs(v - T0) <= 1e-5) && t3.every(v => Math.abs(v - T1) <= 1e-5), JSON.stringify([t2, t3]));
  // §DP-DELETE (needs the door)
  if ((door != null || (pal && pal.D)) && R.door != null) {
    await H.select(south.id);
    const a0 = await pg.evaluate(() => window.__dc.active()); m = c.slog.length;
    await H.clickSel('#b-del'); await H.settle(m, 60000);
    const toast = await pg.evaluate(() => { const e = document.querySelector('#toast-stack .toast'); return e ? e.textContent.trim() : null; });
    const gone = await pg.evaluate((w, d) => !window.__dc.mesh(w) && !window.__dc.mesh(d), south.id, R.door);
    await H.key('KeyZ');
    const back = await pg.evaluate((w, d) => !!window.__dc.mesh(w) && !!window.__dc.mesh(d), south.id, R.door), a1 = await pg.evaluate(() => window.__dc.active());
    console.log('§DP-DELETE ' + P + ' toast=' + JSON.stringify(toast) + ' wallAndDoorGone=' + gone + ' undoBack=' + back + ' activeRows ' + a0 + '→' + a1);
    c.assert(P + ' DELETE the door\'s wall: wall + door gone, the note names "1 door"; one Ctrl+Z brings both back', gone && /1 door/.test(toast || '') && back && a1 === a0, 'toast=' + JSON.stringify(toast) + ' gone=' + gone + ' back=' + back);
  }
  // §DP-SIGNED
  const v = await pg.evaluate(async () => { const r = await window.Bonsai.oplog.verify(); return { ok: !!(r && (r.ok === true || r === true)), r: JSON.stringify(r).slice(0, 160), len: window.Bonsai.oplog._allGeom().length }; });
  console.log('§DP-SIGNED ' + P + ' verify=' + v.r + ' rows=' + v.len);
  c.assert(P + ' SIGNED the whole op-log verifies after the chain (F10)', v.ok, v.r);
  return R;
}

// PART=2: Palette ▸ "Add this model's types" on the open model, then the wall type W (layered; with a common height first, most layers) and the door type D
// the chain draws with — chosen by rule from the entries, never by name
async function addTypes(pg, slog, tag) {
  const wl = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  let m = slog.length; await pg.click('#b-palette'); await wl(/^§PALETTE panel open/, m, 60000);
  m = slog.length; await pg.click('#pal-add'); const al = await wl(/^§PALETTE-ADD |^§PALETTE-REFUSE/, m, 60000);
  await pg.click('#b-palette'); await sleep(200);
  const E = await pg.evaluate(() => { const model = window.__dwName; return { model, all: window.DesignerPalette.cached().filter(e => e.source && e.source.model === model).map(e => ({ key: e.key, cls: e.cls, name: e.name, greyed: e.greyed || null,
    t: e.params && e.params.thickness, layers: e.params && e.params.layers, h: e.params && e.params.height, verts: e.mesh ? e.mesh.v.length / 3 : 0, opening: e.params && e.params.opening })) }; });
  const by = {}; E.all.forEach(e => { by[e.cls] = (by[e.cls] || 0) + 1; });
  const W = E.all.filter(e => e.cls === 'IfcWallType' && e.layers && !e.greyed).sort((a, b) => ((b.h > 0) - (a.h > 0)) || b.layers.length - a.layers.length || (a.name < b.name ? -1 : 1))[0] || null;
  const D = E.all.filter(e => e.cls === 'IfcDoorType' && !e.greyed).sort((a, b) => (a.name < b.name ? -1 : 1))[0] || null;
  console.log('§DP-PALETTE ' + tag + ' ' + (al || '(no add line)').slice(0, 220) + ' byClass=' + JSON.stringify(by) + ' W=' + (W && JSON.stringify({ name: W.name, t: W.t, layers: W.layers.length, h: W.h })) + ' D=' + (D && JSON.stringify({ name: D.name, opening: D.opening, verts: D.verts })));
  return { model: E.model, by, W, D, line: al };
}

async function exportIfc(pg, name) {
  // out of the page in 4 MB chunks (one string for a large building overflows: "Invalid array length", Hospital)
  const n = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); window.__dcIfc = r.bytes; return r.bytes.length; });
  const parts = []; for (let o = 0; o < n; o += 4 << 20) parts.push(Buffer.from(await pg.evaluate((a, b) => { const u = window.__dcIfc.subarray(a, b); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }, o, Math.min(n, o + (4 << 20))), 'base64'));
  await pg.evaluate(() => { delete window.__dcIfc; });
  const bytes = Buffer.concat(parts), f = path.join(OUT, name); fs.writeFileSync(f, bytes); return { f, bytes };
}

(async () => {
  let total = { pass: 0, fail: 0 };
  // ═════ Phase A — online, BLDG ═════
  if (PHASES.includes('A')) {
    const r = await runE2E('W-DESIGNER-CHAIN-A', async (t) => {
      const pg = t.pg;
      await t.open(BLDG);
      { const t1 = Date.now(); let last = -1, same = 0; while (Date.now() - t1 < 180000) { const n = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length); if (n > 50 && n === last) { if (++same >= 3) break; } else same = 0; last = n; await sleep(1500); } }
      if (BLDG === 'Duplex') { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
      await t.foldSettled(0, 120000);
      await installHelpers(pg);
      const elements = await pg.evaluate(() => window.__dc.elements());
      const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 4), Math.floor(all.min.y)]; });
      // a model door WITH its own authored opening (a GEOM_CUT tied to it): Copy into wall needs one ("source-no-opening" otherwise). Hospital's
      // doors have none (measured 2026-12-12: door 55 refused) — the door / delete steps are then INCONCLUSIVE there, proven on Duplex.
      const door = await pg.evaluate(() => { const ID = window.Bonsai.itemdrag, cls = ID._buildInsertMaps().classByFid; const ops = window.Bonsai.oplog._geomOps();
        const c = ops.find(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && cls[o.parameters.slide.fillingFid] === 'IfcDoor'); return c ? c.parameters.slide.fillingFid : null; });
      console.log('§DP-SETUP A bldg=' + BLDG + ' elements=' + elements + ' clear ground ' + gx + ',' + gy + ' model door=' + door);
      const c = { pg, slog: t.slog, assert: t.assert.bind(t), inc: (n, w) => { console.log('§DP INCONCLUSIVE ' + n + ' — ' + w); t.assert(n + ' INCONCLUSIVE', false, w); }, tag: 'A', bldg: BLDG, elements };
      let R, pal = null;
      if (PART === '2') {
        // §6 step 1: "Open the user's IFC, then Add types" (F7)
        pal = await addTypes(pg, t.slog, 'A');
        t.assert('A PALETTE Add types: the model\'s wall types (layer sets, Σ layers) and door types (real mesh + opening) are palette entries (F7)', !!pal.W && !!pal.D && pal.D.verts > 0 && pal.D.opening && pal.D.opening[0] > 0,
          'byClass=' + JSON.stringify(pal.by) + ' W=' + (pal.W && pal.W.name) + ' D=' + (pal.D && pal.D.name));
        A_PAL = pal;
        if (!pal.W || !pal.D) { c.inc('A PART=2', 'no layered wall type or no placeable door type in ' + BLDG); return; }
        // §6 step 2: a new empty model (Clear)
        const m0 = t.slog.length; await pg.click('#b-clear'); await sleep(1500);
        console.log('§DP-NEW A Clear → meshes=' + await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length) + ' rows=' + await pg.evaluate(() => window.__dc.active()) + ' (' + (t.slog.slice(m0).find(l => /cleared|§/.test(l)) || '').slice(0, 60) + ')');
        R = await designerSteps(c, 0, 0, 8, 6, null, pal);
      } else {
        if (door == null) c.inc('A DOOR', 'no door with its own authored opening in ' + BLDG + ' (Copy into wall needs one; the door, delete and hole steps are proven on Duplex)');
        R = await designerSteps(c, gx + 1, gy + 1, gx + 9, gy + 7, door);
      }
      // §DP-EXPORT (EXPORT=0 skips it, said in the log: Hospital's IFC is 752 MB — the export claim is proven on Duplex)
      if (process.env.EXPORT === '0') { console.log('§DP-EXPORT A skipped (EXPORT=0) on ' + BLDG + ' — not judged here'); return; }
      const { f, bytes } = await exportIfc(pg, 'chain_A_' + BLDG + '.ifc');
      const txt = bytes.toString('latin1');
      const has = (re) => (txt.match(re) || []).length;
      const flo = R.floor != null ? has(new RegExp("IFCSLAB\\([^;]*'Floor " + R.floor + "'[^;]*\\.FLOOR\\.", 'g')) : 0, rof = R.roof != null ? has(new RegExp("IFCROOF\\([^;]*'Roof " + R.roof + "'[^;]*\\.HIP_ROOF\\.", 'g')) : 0;
      const py = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'ifc_types.py'), f], { encoding: 'utf8' });
      let j = null; try { j = JSON.parse((py.stdout || '').trim().split('\n').pop()); } catch (e) { j = { error: (py.stderr || '').slice(0, 200) }; }
      const TN = PART === '2' ? pal.W.name : 'Ext 250', T = j && j.wallTypes ? j.wallTypes.find(x => x.name === TN) : null;
      const DT = PART === '2' && j && j.doorTypes ? j.doorTypes.find(x => x.name === pal.D.name) : null;
      console.log('§DP-EXPORT A file=' + f + ' bytes=' + bytes.length + ' floor=' + flo + ' roof=' + rof + ' ifcopenshell type=' + JSON.stringify(T) + ' statementsOurs=' + (j && j.statementsOurs) + (j && j.error ? ' error=' + j.error : ''));
      const lay = T && T.layers ? T.layers.map(l => +(+l[1]).toFixed(6)) : null, wantLay = R.L1.map(v => +v.toFixed(6));
      if (PART === '2') { console.log('§DP-EXPORT A doorType=' + JSON.stringify(DT));
        t.assert('A EXPORT the palette door type leaves as IfcDoorType "' + pal.D.name + '" related to its 1 door (IfcOpenShell) (F2, F7, F11)', !!DT && DT.cls === 'IfcDoorType' && DT.n === 1 && JSON.stringify(DT.occClasses) === '["IfcDoor"]', JSON.stringify(DT)); }
      t.assert('A EXPORT IfcWallType "' + TN + '" with its 4 walls and layers ' + JSON.stringify(wantLay) + ' (IfcOpenShell, 0 statements on what we wrote); the floor IfcSlab FLOOR and the roof IfcRoof HIP_ROOF in the file (F3, F11)',
        !!T && (T.walls || []).length === 4 && JSON.stringify(lay) === JSON.stringify(wantLay) && j.statementsOurs === 0 && flo === 1 && rof === 1, 'type=' + JSON.stringify(T && { walls: (T.walls || []).length, lay }) + ' floor=' + flo + ' roof=' + rof + ' stmts=' + (j && j.statementsOurs));
      // a FRESH page re-opens the file
      const p2 = await pg.browser().newPage(); await p2.setViewport({ width: 1280, height: 860 });
      await p2.goto(pg.url().replace(/\?.*$/, ''), { waitUntil: 'load', timeout: 60000 }); await p2.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }).catch(() => {});
      await p2.click('#b-open'); await p2.waitForSelector('#m-open-panel .mo-row[data-key="__local"]', { visible: true, timeout: 20000 });
      const [fc] = await Promise.all([p2.waitForFileChooser({ timeout: 20000 }), p2.click('#m-open-panel .mo-row[data-key="__local"]')]); await fc.accept([f]);
      await p2.waitForFunction('!!window.__dwBuf', { timeout: 300000, polling: 500 }).catch(() => {}); await sleep(3000);
      const dbb = await p2.evaluate(() => window.__dwBuf ? btoa(Array.from(new Uint8Array(window.__dwBuf), c => String.fromCharCode(c)).join('')) : null); await p2.close();
      if (!dbb) c.inc('A RE-OPEN', 'the fresh page did not open the file');
      else { const SQL = await initSqlJs(), db = new SQL.Database(Buffer.from(dbb, 'base64'));
        const q = s => { try { const r = db.exec(s); return r.length ? r[0].values : []; } catch (e) { return []; } };
        const names = new Map(q("SELECT m.element_name, m.ifc_class FROM elements_meta m").map(r => [r[0], r[1]])), nDoor = q("SELECT count(*) FROM elements_meta WHERE ifc_class='IfcDoor'")[0];
        const dtype = PART === '2' ? q("SELECT t.type_class, t.name, count(e.guid) FROM element_type_def t JOIN element_type e ON e.type_guid = t.type_guid WHERE t.type_class='IfcDoorType' GROUP BY t.type_guid") : []; db.close();
        const got = { walls: R.walls.filter(w => /^IfcWall/.test(names.get('Wall ' + w) || '')).length, floor: names.get('Floor ' + R.floor) || null, roof: names.get('Roof ' + R.roof) || null, doors: nDoor ? nDoor[0] : 0, doorTypes: dtype };
        if (PART === '2') t.assert('A RE-OPEN the fresh page also gets the palette door back as an IfcDoor of its IfcDoorType (read by our own extractor: element_type_def) (F11)', got.doors === 1 && dtype.length === 1 && dtype[0][1] === pal.D.name && dtype[0][2] === 1, JSON.stringify({ doors: got.doors, dtype }));
        console.log('§DP-EXPORT A re-opened ' + JSON.stringify(got));
        t.assert('A RE-OPEN a fresh page (real Open ▸ local file) gets the 4 drawn walls (IfcWall), the floor (IfcSlab) and the roof (IfcRoof) back (F11)', got.walls === 4 && got.floor === 'IfcSlab' && got.roof === 'IfcRoof', JSON.stringify(got)); }
    }, { protocolTimeout: 2400000, noExit: true });
    total.pass += r.pass; total.fail += r.fail;
  }
  // ═════ Phase B — OFFLINE, an empty model (the W-DXF-AIRGAP cut) ═════
  if (PHASES.includes('B')) {
    let pass = 0, fail = 0; const assert = (n, ok, x) => { if (ok) pass++; else fail++; console.log('  ' + (ok ? '✅ ' : '❌ ') + n + (x ? '  ' + x : '')); };
    console.log('═══ W-DESIGNER-CHAIN-B — offline (service worker only), an empty model ═══');
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
    const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); }); });
    const socks = new Set(); srv.on('connection', k => { socks.add(k); k.on('close', () => socks.delete(k)); });
    const port = 19000 + Math.floor(Math.random() * 3000); await new Promise(z => srv.listen(port, '127.0.0.1', z));
    const U = 'http://127.0.0.1:' + port + '/modeller/modeller.html', UDD = fs.mkdtempSync(path.join(os.tmpdir(), 'dchain-'));
    const GL = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
    const launch = extra => puppeteer.launch({ headless: 'new', userDataDir: UDD, protocolTimeout: 1200000, args: GL.concat(extra || []) });
    let br = await launch(), pg = await br.newPage(); await pg.setViewport({ width: 1280, height: 860 });
    await pg.goto(U, { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 120000 });
    await pg.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 240 && !navigator.serviceWorker.controller; i++) await new Promise(z => setTimeout(z, 500)); }); await sleep(4000);
    let bPal = null;
    if (PART === '2') {   // the online visit opens the user's model and adds its types (the palette is the browser's own store: it stays for the offline run)
      const vlog = []; pg.on('console', mm => { const x = mm.text(); if (/^§/.test(x)) vlog.push(x); });
      await pg.click('#b-open'); await sleep(300); await pg.click('#m-open-panel .mo-row[data-key="' + BLDG + '"]');
      await pg.waitForFunction(() => !!window.__dwBuf, { timeout: 120000 }).catch(() => {});
      { const t1 = Date.now(); while (Date.now() - t1 < 120000 && !vlog.some(l => /§SLIDE-SEED building=/.test(l))) await sleep(300); } await sleep(4000);
      bPal = await addTypes(pg, vlog, 'B-online');
      if (A_PAL && bPal.W && bPal.D && (A_PAL.W.key !== bPal.W.key || A_PAL.D.key !== bPal.D.key)) console.log('§DP-PALETTE B the visit chose other entries than A (keys differ) — B uses its own');
    }
    const cached = await pg.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; });
    console.log('§DP-OFFLINE online visit done, cached entries=' + cached);
    await br.close(); await new Promise(z => { srv.close(z); socks.forEach(k => k.destroy()); });
    br = await launch(['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>']); pg = await br.newPage(); await pg.setViewport({ width: 1280, height: 860 });
    const slog = [], bad = [], errs = []; pg.on('console', mm => { const x = mm.text(); if (/^§/.test(x)) slog.push(x); });
    pg.on('requestfailed', r => { const u = r.url(); if (!/\/__none|example\.com|oraclecloud\.com/.test(u)) bad.push(u.replace(/^http:\/\/127\.0\.0\.1:\d+/, '').split('?')[0] + ' ' + ((r.failure() || {}).errorText || '')); });
    pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await pg.goto(U, { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 120000 });
    const net = await pg.evaluate(async () => { const t = async u => { try { await fetch(u, { mode: 'no-cors', cache: 'no-store' }); return 'reached'; } catch (e) { return 'blocked'; } }; return [await t('https://objectstorage.ap-kulai-2.oraclecloud.com/n/x/b/x/o/p' + Date.now()), await t('https://example.com/?' + Date.now()), await t('/__none' + Date.now())]; });
    console.log('§DP-OFFLINE cut ' + JSON.stringify(net));
    if (net.some(x => x !== 'blocked')) { console.log('§DP INCONCLUSIVE B — the network was not really cut'); assert('B OFFLINE INCONCLUSIVE (the cut is not real)', false); }
    else {
      await installHelpers(pg);
      const c = { pg, slog, assert, inc: (n, w) => { console.log('§DP INCONCLUSIVE ' + n + ' — ' + w); assert(n + ' INCONCLUSIVE', false, w); }, tag: 'B', bldg: 'empty', elements: 0 };
      if (PART === '2' && !(bPal && bPal.W && bPal.D)) c.inc('B PART=2', 'the online visit gave no palette wall / door type');
      else {
      if (PART === '2') { const off = await pg.evaluate(k => window.Bonsai.paletteLib().then(P => P.ready()).then(L => L.some(e => e.key === k)), bPal.W.key); console.log('§DP-PALETTE B offline store has W=' + off); assert('B PALETTE the palette is still in the browser with the network cut (IndexedDB)', off, 'W=' + bPal.W.key); }
      await designerSteps(c, 0, 0, 8, 6, null, PART === '2' ? bPal : null);
      const { bytes } = await exportIfc(pg, 'chain_B_offline' + (PART === '2' ? '_part2' : '') + '.ifc'); const txt = bytes.toString('latin1');
      const ok = bytes.length > 0 && /IFCWALLTYPE\(/.test(txt) && /IFCSLAB\([^;]*\.FLOOR\./.test(txt) && /IFCROOF\([^;]*\.HIP_ROOF\./.test(txt) && (PART !== '2' || /IFCDOORTYPE\(/.test(txt));
      console.log('§DP-OFFLINE export bytes=' + bytes.length + ' wallType=' + /IFCWALLTYPE\(/.test(txt) + ' failedAppRequests=' + JSON.stringify(bad.slice(0, 5)) + ' pageErrors=' + JSON.stringify(errs.slice(0, 2)));
      assert('B OFFLINE the IFC export works with the network cut (IfcWallType, IfcSlab FLOOR, IfcRoof HIP_ROOF' + (PART === '2' ? ', IfcDoorType' : '') + ' in the file) (F8)', ok, 'bytes=' + bytes.length);
      assert('B OFFLINE no failed request for an app file, no page error, during the whole offline run (F8)', bad.length === 0 && errs.length === 0, JSON.stringify(bad.slice(0, 3)) + ' ' + JSON.stringify(errs.slice(0, 2)));
      }
    }
    await br.close(); fs.rmSync(UDD, { recursive: true, force: true });
    console.log('W-DESIGNER-CHAIN-B: ' + pass + ' PASS / ' + fail + ' FAIL');
    total.pass += pass; total.fail += fail;
  }
  console.log('§DP-COST-TABLE ' + JSON.stringify(COST));
  console.log('W-DESIGNER-CHAIN (Part ' + (PART === '2' ? 'II' : 'I') + ', ' + BLDG + '): ' + total.pass + ' PASS / ' + total.fail + ' FAIL');
  process.exit(total.fail ? 1 : 0);
})().catch(e => { console.log('§DP FATAL ' + (e && e.stack || e)); process.exit(1); });
