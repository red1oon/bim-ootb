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
 * PART=3 (prompts/SPEC_PARAMETRIC_FAMILY.md §0.3, film Part III "The Great Wall"): Duplex opened, Palette ▸ Add types, Clear, then in the NEW model:
 *   §FAM-OTHER   (before Clear, on the OPENED model) a piece of furniture takes w= by the same rule (§0.4, F16)
 *   §FAM-WALLS   the palette wall type, a closed rectangle (0,0)–(10,6)
 *   §FAM-DOORS   two doors of ONE palette door type into the south wall (D1, D2) — the narrower of a design the model holds in two widths (S = the wider)
 *   §FAM-FLEX    w = +0.2 on D1: ONE GEOM_PARAM; its frame planes kept; w = typed; a ray at the new hole edge solid → open (F1–F3)
 *   §FAM-UNDO    Ctrl+Z → D1 byte-identical, Ctrl+Y → flexed again (F4)
 *   §FAM-REFUSE  w=0.1 → family-too-small, 0 rows (F5)
 *   §FAM-SIBLING D's mesh flexed to S's overall width = S's planes (w, h) — the source model's own other size (F6), from the palette's stored meshes
 *   §FAM-TYPE    new= on D1 (Duplicate type), w= on that type → D1 follows; D2 retyped → follows; the type again → both (T1–T4)
 *   §FAM-SET     right after the type edit, the type's other door is lit amber (tint + outline) (§0.5)
 *   §FAM-WINDOW  a palette window type into the north wall; w= / h= on it: frame planes kept, the hole follows (P2 of SPEC_PALETTE_LIBRARY)
 *   §FAM-EXPORT  IfcDoorType = the duplicate (the palette type has no door left: USED types only), each IfcDoor / IfcWindow OverallWidth / OverallHeight = its size
 *   §DP-SIGNED   the whole op-log verifies.  Phase A only (no offline phase in Part III).
 * EXPORT=0 skips the export + re-open (logged, not judged): Hospital's IFC is 752 MB (11.75 M vertices as triangles), so F11 is proven on Duplex.
 * PART=4 (SPEC_DESIGNER_PARITY §6c, film Part IV; default BLDG=Clinic, phase A): §P4-COUNT the railing made longer gets more balusters at its pitch (F17),
 *   §P4-COPYRAIL its pasted copy grows by its own count (F18), §P4-ROOM Room ▸ Pick walls area (F20), §P4-SCHEDULE a cell = the typed row (F22),
 *   §P4-WALLCOPY typed walls pasted keep their type (F21), §P4-SECTION picks respect the plan cut (F19), §P4-EXPORT IfcSpace NetFloorArea (F20), §P4-SIGNED.
 * usage: [PART=1|2|3|4] [BLDG=Duplex|Hospital] [PHASES=A,B] [EXPORT=0] flock <lock> timeout 2400 node modeller/tests/witness_designer_chain.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer'));
const initSqlJs = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'sql.js'));
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'chain');
const PART = process.env.PART || '1', BLDG = process.env.BLDG || (PART === '4' ? 'Clinic' : 'Duplex'), PHASES = (process.env.PHASES || (PART === '3' || PART === '4' ? 'A' : 'A,B')).split(',');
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
      len() { return window.Bonsai.oplog._allGeom().length; },   // readable right after Clear (SPEC_DESIGNER_PARITY §6b D1)
      active() { return window.Bonsai.oplog._geomOps().length; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), undone: !!o.undone, p: o.p || o.parameters })); },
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

// §0.4 (SPEC_PARAMETRIC_FAMILY): a piece of furniture and a beam of the OPENED model take w= by the same rule (the first by id the app's own
// checkFamily accepts: a rule pick, never a name); then Ctrl+Z (the chain clears the model next)
async function otherSteps(c) {
  const pg = c.pg, H = chainOps(c), P = 'A3', near = (a, b) => Math.abs(a - b) <= 1e-4;
  await pg.evaluate(() => window.Bonsai.paramLib());
  // furniture only: Duplex as the Modeller opens it holds NO structural insert with its own registered mesh (IfcBeam / IfcColumn / IfcMember /
  // IfcFooting tried 2026-12-13: zero candidates) — a structural part is not claimed (SPEC_PARAMETRIC_FAMILY §0.4)
  for (const group of [['IfcFurnishingElement']]) {
    let cls = group[0], pick = { fid: null, tried: [] };
    for (const g of group) { cls = g; pick = await pg.evaluate(async (k) => { const DP = window.DesignerParam, ops = DP.liveOps(), L = window.Bonsai.library, tried = [];
      for (const o of ops) { const P = o.parameters || {}; if (o.op_type !== 'GEOM_INSERT' || P.ifc_class !== k || !P.realGeomHash || P.anchorOnly) continue;
        const e = L.realGeometryEntry(P.realGeomHash); if (!e) continue; const A = window.FamilyFlex.planFor(P.realGeomHash, e.v, e.f); if (!A.axes.w.ok) { tried.push(o.id + ':' + A.axes.w.reason); continue; }
        const w = Math.round((A.axes.w.ext + 0.2) * 1e4) / 1e4, r = await DP.checkFamily(o.id, o, 'w', w, ops); if (!r.ok) { tried.push(o.id + ':' + r.reason); continue; }
        return { fid: o.id, w, ext: A.axes.w.ext, k: A.axes.w.k, s: A.axes.w.s - A.axes.w.mn, tried }; }
      return { fid: null, tried }; }, g); if (pick.fid != null) break; }
    if (pick.fid == null) { c.inc(P + ' OTHER ' + group.join('/'), 'no part of these classes the rule accepts: ' + JSON.stringify(pick.tried.slice(0, 6))); continue; }
    const facts = () => pg.evaluate((f) => { const m = window.__dc.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, b = window.__dc.box(f), kw = (b[3] - b[0]) >= (b[4] - b[1]) ? 0 : 1;
      const a = []; for (let i = 0; i < p.count; i++) a.push(kw === 0 ? p.getX(i) : p.getY(i)); a.sort((x, y) => x - y); const o = []; for (const v of a) if (!o.length || v - o[o.length - 1] > 1e-4) o.push(v);
      const u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
      return { w: b[3 + kw] - b[kw], pw: o.map(v => Math.round((v - o[0]) * 1e5) / 1e5), hash: h.toString(16) + ':' + p.count }; }, pick.fid);
    // the kept bands, orientation-free: plane by plane (from the min), each either stays or moves by exactly Δ, in ONE step (0…0, Δ…Δ)
    const oneStep = (a, b, d) => { if (a.length !== b.length) return false; let moved = false; for (let i = 0; i < a.length; i++) { const x = b[i] - a[i];
      if (Math.abs(x) <= 1e-4) { if (moved) return false; } else if (Math.abs(x - d) <= 1e-4) moved = true; else return false; } return moved; };
    const f0 = await facts(); await H.select(pick.fid);
    const k0 = await pg.evaluate(() => window.__dc.len()), mm = c.slog.length;
    await H.typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type('w=' + pick.w); await pg.keyboard.press('Enter');
    const l = await H.waitLine(/^§PARAM commit |^§PARAM-REFUSE /, mm, 60000); if (l && /commit/.test(l)) await H.settle(mm); await H.blur();
    const rows = await pg.evaluate(n => window.__dc.rows(n), k0), f1 = await facts();
    await H.key('KeyZ'); const fu = await facts();
    console.log('§FAM-OTHER ' + cls + ' #' + pick.fid + ' ' + (l || '(no line)').slice(0, 160) + ' before=' + JSON.stringify(f0) + ' after=' + JSON.stringify(f1) + ' undo=' + (fu && fu.hash) + ' skipped=' + JSON.stringify(pick.tried.slice(0, 4)));
    c.assert(P + ' OTHER a ' + cls + ' of the opened model: w=' + pick.w + ' = ONE GEOM_PARAM; kept bands unchanged; overall w = typed; vertex count same; Ctrl+Z byte-identical (F16)',
      rows.length === 1 && rows[0].op_type === 'GEOM_PARAM' && !!f0 && !!f1 && oneStep(f0.pw, f1.pw, pick.w - pick.ext) && near(f1.w, pick.w) && f0.hash.split(':')[1] === f1.hash.split(':')[1] && fu && fu.hash === f0.hash,
      JSON.stringify({ rows: rows.length, planes: [f0 && f0.pw, f1 && f1.pw], w: f1 && f1.w, undo: [f0.hash, fu && fu.hash] }));
  }
}

// ═════ PART=4: the count rule + the four fruits (SPEC_DESIGNER_PARITY §6c, film Part IV) — one real-user run on the opened building ═════
async function part4Steps(c, gx, gy) {
  const pg = c.pg, H = chainOps(c), P = 'A4', R = {}, T4 = 1e-4;
  await pg.evaluate(() => window.Bonsai.paramLib());
  await pg.evaluate(() => {
    window.__dc.run = (f) => { const m = window.__dc.mesh(f); if (!m) return null; const g = m.geometry, p = g.attributes.position.array, ix = g.index ? g.index.array : null; if (!ix) return null;
      const nv = p.length / 3, par = new Int32Array(nv); for (let i = 0; i < nv; i++) par[i] = i; const fd = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }, un = (a, b) => { a = fd(a); b = fd(b); if (a !== b) par[b] = a; };
      const q = v => Math.round(v / 1e-4), at = new Map(); for (let i = 0; i < nv; i++) { const k = q(p[3 * i]) + ',' + q(p[3 * i + 1]) + ',' + q(p[3 * i + 2]); if (at.has(k)) un(at.get(k), i); else at.set(k, i); }
      for (let t = 0; t < ix.length; t += 3) { un(ix[t], ix[t + 1]); un(ix[t], ix[t + 2]); }
      const pcs = new Map(); for (let i = 0; i < nv; i++) { const r = fd(i); if (!pcs.has(r)) pcs.set(r, { v: 0, b: [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity] }); const Q = pcs.get(r); Q.v++; for (let k = 0; k < 3; k++) { const x = p[3 * i + k]; Q.b[2 * k] = Math.min(Q.b[2 * k], x); Q.b[2 * k + 1] = Math.max(Q.b[2 * k + 1], x); } }
      const B = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { B[2 * k] = Math.min(B[2 * k], p[3 * i + k]); B[2 * k + 1] = Math.max(B[2 * k + 1], p[3 * i + k]); }
      const kw = (B[1] - B[0]) >= (B[3] - B[2]) ? 0 : 1, groups = new Map();
      for (const Q of pcs.values()) { const key = Q.v + '|' + [0, 1, 2].map(a => q(Q.b[2 * a + 1] - Q.b[2 * a])).join(',') + '|' + [0, 1, 2].filter(a => a !== kw).map(a => q(Q.b[2 * a])).join(','); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(Q.b[2 * kw]); }
      let best = { n: 0 }; for (const xs of groups.values()) { if (xs.length < 3) continue; xs.sort((a, b) => a - b);
        for (let i = 0; i < xs.length - 1;) { const s = xs[i + 1] - xs[i]; let j = i + 1; while (j + 1 < xs.length && Math.abs((xs[j + 1] - xs[j]) - s) <= 1e-4) j++; if (j - i + 1 > best.n) best = { n: j - i + 1, P: s, first: xs[i], last: xs[j] }; i = j; } }
      return { w: B[2 * kw + 1] - B[2 * kw], n: best.n, P: best.P, span: best.n ? best.last - best.first : 0, verts: nv }; };
    window.__dc.hash = (f) => { const m = window.__dc.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16) + ':' + p.count; };
  });
  // §P4-COUNT (F17): the railing by rule — the first IfcRailing insert whose mesh holds a measured run and whose w + 0.5 the app accepts
  const pick = await pg.evaluate(async () => { const DP = window.DesignerParam, ops = DP.liveOps();
    for (const o of ops) { const Q = o.parameters || {}; if (o.op_type !== 'GEOM_INSERT' || Q.ifc_class !== 'IfcRailing' || !Q.realGeomHash || Q.anchorOnly) continue;
      const r = window.__dc.run(o.id); if (!r || r.n < 3) continue; const W = Math.round((r.w + 0.5) * 1e4) / 1e4, ck = await DP.checkFamily(o.id, o, 'w', W, ops); if (ck.ok) return Object.assign({ fid: o.id, W }, r); }
    return null; });
  if (!pick) { c.inc(P + ' COUNT', 'no railing with a run the rule accepts in ' + c.bldg); return R; }
  const want = d => Math.floor((pick.span + d) / pick.P + T4 / pick.P) + 1, h0 = await pg.evaluate(f => window.__dc.hash(f), pick.fid);
  const e1 = await typedP4(c, H, '#dim-param', pick.fid, 'w=' + pick.W, /^§PARAM commit |^§PARAM-REFUSE /), r1 = await pg.evaluate(f => window.__dc.run(f), pick.fid), h1 = await pg.evaluate(f => window.__dc.hash(f), pick.fid);
  H.cost('count', e1.line);
  await H.key('KeyZ'); const hu = await pg.evaluate(f => window.__dc.hash(f), pick.fid); await H.key('KeyY'); const hy = await pg.evaluate(f => window.__dc.hash(f), pick.fid);
  console.log('§P4-COUNT railing #' + pick.fid + ' ' + (e1.line || '(no line)').slice(0, 220) + ' run ' + pick.n + ' → ' + (r1 && r1.n) + ' at ' + (r1 && r1.P) + ' w=' + (r1 && r1.w) + ' hashes ' + [h0, h1, hu, hy].join(' '));
  c.assert(P + ' COUNT the railing made ' + pick.W + ' long holds ' + want(0.5) + ' balusters at the source pitch ' + pick.P.toFixed(4) + ' (was ' + pick.n + '): ONE row, Ctrl+Z byte-identical, Ctrl+Y back (F17)',
    e1.rows.length === 1 && !!r1 && r1.n === want(0.5) && Math.abs(r1.P - pick.P) <= T4 && Math.abs(r1.w - pick.W) <= T4 && hu === h0 && hy === h1, JSON.stringify({ rows: e1.rows.length, r1, hu: hu === h0, hy: hy === h1 }));
  // §P4-COPYRAIL (F18): Ctrl+C / Ctrl+V the counted railing + a click beside it; w= on the copy → its own count, the source untouched
  { await H.select(pick.fid); await H.blur(); const mk = c.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyC'); await pg.keyboard.press('KeyV'); await pg.keyboard.up('Control'); await H.waitLine(/^§CLIPBOARD place /, mk, 10000);
    const at = await pg.evaluate((f) => { const m = window.__dc.mesh(f), b = new window.THREE.Box3().setFromObject(m), cc = b.getCenter(new window.THREE.Vector3()), kw = (b.max.x - b.min.x) >= (b.max.y - b.min.y) ? 0 : 1;
      const tg = kw === 0 ? [cc.x, cc.y + 3, b.min.z] : [cc.x + 3, cc.y, b.min.z], cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set((cc.x + tg[0]) / 2, (cc.y + tg[1]) / 2, b.min.z + 14); ctl.target.set((cc.x + tg[0]) / 2, (cc.y + tg[1]) / 2, b.min.z); ctl.update(); cam.updateMatrixWorld(true);
      const p = window.__worldToClient(tg[0], tg[1], tg[2]); return [p.x, p.y]; }, pick.fid);
    const n0 = await pg.evaluate(() => window.__dc.len()), mp = c.slog.length; await pg.mouse.move(at[0], at[1]); await sleep(150); await pg.mouse.move(at[0] + 1, at[1]); await sleep(150); await pg.mouse.click(at[0] + 1, at[1]);
    const pl = await H.waitLine(/^§CLIPBOARD paste /, mp, 60000); if (pl) await H.settle(mp);
    const ins = (await pg.evaluate(n => window.__dc.rows(n), n0)).find(r => r.op_type === 'GEOM_INSERT'), C = ins ? ins.id : null;
    const W2 = Math.round((pick.w + 0.24) * 1e4) / 1e4, e2 = C != null ? await typedP4(c, H, '#dim-param', C, 'w=' + W2, /^§PARAM commit |^§PARAM-REFUSE /) : { rows: [] };
    const rc = C != null ? await pg.evaluate(f => window.__dc.run(f), C) : null, hs = await pg.evaluate(f => window.__dc.hash(f), pick.fid);
    console.log('§P4-COPYRAIL ' + (pl || '(no paste)').slice(0, 160) + ' copy=#' + C + ' ' + (e2.line || '').slice(0, 120) + ' run=' + JSON.stringify(rc) + ' source ' + (hs === h1 ? 'untouched' : 'CHANGED'));
    c.assert(P + ' COPYRAIL a pasted copy of the railing made ' + W2 + ' long holds its own ' + want(0.24) + ' balusters; the source untouched (F18)', !!rc && rc.n === want(0.24) && hs === h1, JSON.stringify({ C, rc, src: hs === h1 })); }
  // §P4-WALLS + §P4-ROOM (F20): a typed rectangle beside the building, Room ▸ Pick walls → area (a − t)(b − t)
  await H.toolOn('wall'); await H.setMode('rect');
  await pg.waitForFunction(() => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'new'); }, { timeout: 30000 }).catch(() => {});
  await pg.select('#dim-wall-type', 'new'); await sleep(150); await H.typeIn('#dim-wall-tname', 'Ext 250'); await H.typeIn('#dim-wall-layers', '0.1, 0.05, 0.1'); await H.typeIn('#dim-wall-h', '3');
  await pg.evaluate((x, y) => window.__dc.plan(x + 4, y + 3, 22), gx, gy);
  let n0 = await pg.evaluate(() => window.__dc.len()), m = c.slog.length;
  await H.click(gx, gy); await H.click(gx + 8, gy + 6); const wl = await H.waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await H.settle(m);
  const walls = (await pg.evaluate(n => window.__dc.rows(n), n0)).filter(r => r.op_type === 'GEOM_WALL'); R.walls = walls.map(w => w.id);
  await H.toolOn('slab'); await H.setKind('room'); await H.setMode('pick'); await H.typeIn('#dim-slab-t', '');
  n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length; await H.click(gx + 4, gy, 3);
  const rl = await H.waitLine(/^§SLAB commit |^§SLAB-REFUSE /, m, 30000); if (rl && / commit /.test(rl)) await H.settle(m); await H.toolOff();
  const room = (await pg.evaluate(n => window.__dc.rows(n), n0)).find(r => r.op_type === 'GEOM_SLAB'), ax = walls.flatMap(w => w.p.axis.line);
  const A = Math.max(...ax.map(p => p[0])) - Math.min(...ax.map(p => p[0])), B = Math.max(...ax.map(p => p[1])) - Math.min(...ax.map(p => p[1])), wantA = (A - 0.25) * (B - 0.25);
  const RG = require(path.join(ROOT, 'modeller', 'roof_geom.js')), area = room ? Math.abs(RG.area(room.p.boundary.points)) : null; R.room = room ? room.id : null; R.area = area;
  H.cost('room', rl);
  console.log('§P4-ROOM ' + (rl || '(no line)').slice(0, 200) + ' area=' + area + ' want (a−t)(b−t)=' + wantA);
  c.assert(P + ' ROOM Room ▸ Pick walls on the typed rectangle → ONE IfcSpace row, area (a − t)(b − t) = ' + wantA.toFixed(4) + ' (≤1e-9) (F20)', walls.length === 4 && !!room && room.p.kind === 'room' && Math.abs(area - wantA) <= 1e-9, JSON.stringify({ walls: walls.length, area, wantA }));
  // §P4-SCHEDULE (F22): the north wall's h cell = 3.3 writes the SAME row as typing h=3.3 on it (byte-identical parameters)
  const north = walls.find(w => w.p.axis.line.every(q => Math.abs(q[1] - gy - 6) < 0.5));
  if (north) {
    const r1 = await typedP4(c, H, '#dim-param', north.id, 'h=3.3', /^§PARAM commit |^§PARAM-REFUSE /), R1 = r1.rows.find(r => r.op_type === 'GEOM_PARAM'); await H.key('KeyZ');
    m = c.slog.length; await H.clickSel('#b-schedule'); await H.waitLine(/^§SCHEDULE rows=/, m, 30000);
    n0 = await pg.evaluate(() => window.__dc.len()); m = c.slog.length; const sel = '#sched-panel tr[data-fid="' + north.id + '"] input[data-k="h"]';
    if (await pg.$(sel)) { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); await pg.keyboard.type('3.3'); await pg.keyboard.press('Enter'); }
    const l2 = await H.waitLine(/^§PARAM commit |^§PARAM-REFUSE /, m, 60000); if (l2 && /commit/.test(l2)) await H.settle(m);
    const R2 = (await pg.evaluate(n => window.__dc.rows(n), n0)).find(r => r.op_type === 'GEOM_PARAM'), top = (await pg.evaluate(f => window.__dc.box(f), north.id))[5];
    await H.clickSel('#b-schedule'); H.cost('schedule cell', l2);
    console.log('§P4-SCHEDULE field R1=' + JSON.stringify(R1 && R1.p) + ' cell R2=' + JSON.stringify(R2 && R2.p) + ' top=' + top);
    c.assert(P + ' SCHEDULE the wall\'s h cell = 3.3 writes the same row as typing h=3.3 on the wall (parameters byte-identical); its top = 3.3 (F22)', !!R1 && !!R2 && JSON.stringify(R1.p) === JSON.stringify(R2.p) && Math.abs(top - 3.3) <= 1e-6, JSON.stringify({ R1: R1 && R1.p, R2: R2 && R2.p, top }));
  } else c.inc(P + ' SCHEDULE', 'no north wall');
  // §P4-WALLCOPY (F21): the 4 typed walls copied and pasted → 4 walls of the same type, one gesture
  { await pg.evaluate(ids => window.Bonsai.selectMany(ids), R.walls); await sleep(300); await H.blur();
    console.log('§P4-WALLCOPY before keys: ' + JSON.stringify(await pg.evaluate(() => ({ active: document.activeElement ? document.activeElement.tagName + '#' + document.activeElement.id : null, sel: window.Bonsai._selId, many: window.Bonsai.selectMany ? null : null, placing: window.Bonsai.clipboard.placing, tool: window.DesignerWall ? window.DesignerWall.active : null, sched: (document.getElementById('sched-panel') || {}).style ? document.getElementById('sched-panel').style.display : 'none', atSection: (() => { const b = document.getElementById('b-section'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? e.tagName + '#' + e.id : null; })() }))));
    const mk = c.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyC'); await pg.keyboard.press('KeyV'); await pg.keyboard.up('Control'); const lp = await H.waitLine(/^§CLIPBOARD place /, mk, 10000);
    await pg.evaluate((x, y) => window.__dc.plan(x + 10, y + 3, 34), gx, gy); const an = lp ? lp.match(/anchor=([-\d.]+),([-\d.]+)/) : null;
    n0 = await pg.evaluate(() => window.__dc.len()); const mp = c.slog.length;
    if (an) { const p = await pg.evaluate((x, y) => window.__dc.px(x, y, 0), +an[1] + 12, +an[2]); await pg.mouse.move(p[0], p[1]); await sleep(150); await pg.mouse.move(p[0] + 1, p[1]); await sleep(150); await pg.mouse.click(p[0] + 1, p[1]); }
    const pl = await H.waitLine(/^§CLIPBOARD paste /, mp, 60000); if (pl && /paste n=/.test(pl)) await H.settle(mp);
    const rows = await pg.evaluate(n => window.__dc.rows(n), n0), cw = rows.filter(r => r.op_type === 'GEOM_WALL'), gids = [...new Set(rows.map(r => r.gid))];
    H.cost('wall copy', pl);
    console.log('§P4-WALLCOPY ' + (pl || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rows.map(r => [r.id, r.op_type])) + ' typeRefs=' + JSON.stringify(cw.map(r => r.p.typeRef)));
    c.assert(P + ' WALLCOPY the 4 typed walls copied and pasted = ONE gesture of 4 walls of the SAME type (F21)', cw.length === 4 && gids.length === 1 && cw.every(r => JSON.stringify(r.p.typeRef) === JSON.stringify(walls[0].p.typeRef)), JSON.stringify({ n: cw.length, gids })); }
  // §P4-SECTION (F19): Section ▸ Plan; a click at the plan centre from above selects the first element at or below the cut, never the first hit above it
  { const cutOn = async () => { for (let i = 0; i < 5 && (await pg.evaluate(() => window.SectionPlane ? window.SectionPlane.mode : 'off')) !== 'plan'; i++) { await H.clickSel('#b-section'); await sleep(200); } };
    await cutOn(); const pl = await pg.evaluate(() => (window.A.renderer.clippingPlanes || []).map(p => ({ n: [p.normal.x, p.normal.y, p.normal.z], c: p.constant })));
    const B0 = await pg.evaluate(() => { const b = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && m.visible && !m.userData.anchor) b.union(new window.THREE.Box3().setFromObject(m)); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; });
    { const t0 = Date.now(); while (Date.now() - t0 < 45000 && await pg.evaluate(() => !!window.__flyLive)) await sleep(250); }   // a selection's zoom fly (the wall copy's) would move the camera under the click
    const cx = (B0[0] + B0[3]) / 2, cy = (B0[1] + B0[4]) / 2; await pg.evaluate((x, y, z) => { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(x, y + 0.01, z); ctl.target.set(x, y, 0); ctl.update(); cam.updateMatrixWorld(true); }, cx, cy, B0[5] + 25);
    const cut = pl[0] ? pl[0].c : NaN;
    // the pixel by rule: the first point of a 9 × 9 grid over the building's plan whose straight-down ray meets an element above the cut AND one at or below it
    const hitsAt = (q) => pg.evaluate((a, b) => { const cv = window.A.renderer.domElement, r = cv.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((a - r.left) / r.width * 2 - 1, -((b - r.top) / r.height) * 2 + 1), window.A.camera);
      return rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor && o.userData.featureId != null), false).map(h => ({ fid: h.object.userData.featureId, z: h.point.z })); }, q[0], q[1]);
    let px = null, hits = [];
    for (let i = 1; i < 9 && !px; i++) for (let j = 1; j < 9 && !px; j++) { const x = B0[0] + (B0[3] - B0[0]) * i / 9, y = B0[1] + (B0[4] - B0[1]) * j / 9, q = await pg.evaluate((a, b) => window.__dc.px(a, b, 0), x, y);
      const h = await hitsAt(q); if (h.length && h[0].z > cut && h.some(k => k.z <= cut + 1e-6)) { px = q; hits = h; } }
    if (!px) px = await pg.evaluate((x, y) => window.__dc.px(x, y, 0), cx, cy);
    const first = hits[0], firstKept = hits.find(h => h.z <= cut + 1e-6); await pg.evaluate(() => window.Bonsai.select(null));
    const camBefore = await pg.evaluate(() => window.A.camera.position.toArray().map(v => +v.toFixed(4)));
    await pg.mouse.click(px[0], px[1]); await sleep(500); const selF = await pg.evaluate(() => window.Bonsai._selId), camAfter = await pg.evaluate(() => window.A.camera.position.toArray().map(v => +v.toFixed(4)));
    console.log('§P4-SECTION camera before ' + JSON.stringify(camBefore) + ' after ' + JSON.stringify(camAfter));
    for (let i = 0; i < 5 && (await pg.evaluate(() => window.SectionPlane ? window.SectionPlane.mode : 'off')) !== 'off'; i++) { await H.clickSel('#b-section'); await sleep(200); }
    console.log('§P4-SECTION planes=' + JSON.stringify(pl) + ' first=' + JSON.stringify(first) + ' firstKept=' + JSON.stringify(firstKept) + ' selected=' + selF);
    if (!first || first.z <= cut || !firstKept) c.inc(P + ' SECTION', 'no straight-down ray of the 9 × 9 plan grid meets an element above the cut with one below it');
    else c.assert(P + ' SECTION Section ▸ Plan: one plane (0,0,−1); a click at the first plan-grid point with elements on both sides of the cut selects the first element at or below it (#' + firstKept.fid + '), not the one above (#' + first.fid + ') (F19)', pl.length === 1 && pl[0].n[2] === -1 && selF === firstKept.fid, JSON.stringify({ pl, selF })); }
  // §P4-EXPORT: the IfcSpace with its NetFloorArea, the counted railing's body
  if (process.env.EXPORT !== '0') {
    const { f, bytes } = await exportIfc(pg, 'chain_A4_' + c.bldg + '.ifc'), L = new Map();
    bytes.toString('latin1').split(/;\s*\n/).forEach(s => { const mm = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*\((.*)\)\s*$/s.exec(s); if (mm) L.set(+mm[1], { t: mm[2], a: mm[3] }); });
    const sp = [...L.values()].filter(l => l.t === 'IFCSPACE' && new RegExp("'Room " + R.room + "'").test(l.a)).length, qa = [...L.values()].filter(l => l.t === 'IFCQUANTITYAREA' && /'NetFloorArea'/.test(l.a)).map(l => +l.a.split(',')[3]);
    console.log('§P4-EXPORT file=' + f + ' bytes=' + bytes.length + ' IfcSpace "Room ' + R.room + '"=' + sp + ' NetFloorArea=' + JSON.stringify(qa));
    c.assert(P + ' EXPORT the room leaves as IfcSpace "Room ' + R.room + '" with NetFloorArea = ' + (R.area != null ? R.area.toFixed(4) : '?') + ' (≤1e-6) (F20)', sp === 1 && qa.some(v => Math.abs(v - R.area) <= 1e-6), JSON.stringify({ sp, qa }));
  } else console.log('§P4-EXPORT skipped (EXPORT=0): not judged');
  // §DP-SIGNED
  const v = await pg.evaluate(async () => { const r = await window.Bonsai.oplog.verify(); return { ok: !!(r && (r.ok === true || r === true)), r: JSON.stringify(r).slice(0, 160), n: window.Bonsai.oplog._allGeom().length }; });
  console.log('§P4-SIGNED ' + JSON.stringify(v)); c.assert(P + ' SIGNED the whole op-log verifies (F10)', !!v.ok, JSON.stringify(v));
  return R;
}
async function typedP4(c, H, sel, fid, text, re) {
  const pg = c.pg; await H.select(fid); const n0 = await pg.evaluate(() => window.__dc.len()), mm = c.slog.length;
  await pg.waitForFunction(s => { const e = document.querySelector(s); return e && e.style.display !== 'none'; }, { timeout: 30000 }, sel).catch(() => {});
  await H.typeIn(sel, ''); await pg.click(sel); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
  const l = await H.waitLine(re, mm, 60000); if (l && !/REFUSE/.test(l)) await H.settle(mm); await H.blur();
  return { line: l, rows: await pg.evaluate(n => window.__dc.rows(n), n0) };
}

// ═════ PART=3: the family chain (SPEC_PARAMETRIC_FAMILY §0.3) ═════
async function familySteps(c) {
  const pg = c.pg, H = chainOps(c), P = 'A3', R = {}, near = (a, b, e) => Math.abs(a - b) <= (e || 1e-4);
  await pg.evaluate(() => window.Bonsai.paramLib());
  // the palette entries of the opened model, with each door / window mesh's family plan (FamilyFlex, the rule itself)
  const E = await pg.evaluate((model) => window.DesignerPalette.cached().filter(e => e.source && e.source.model === model && !e.greyed && e.mesh).map(e => {
    const v = e.mesh.v instanceof Float32Array ? e.mesh.v : new Float32Array(e.mesh.v), f = e.mesh.f instanceof Uint32Array ? e.mesh.f : new Uint32Array(e.mesh.f), A = window.FamilyFlex.analyse(v, f);
    return { key: e.key, cls: e.cls, name: e.name, ok: A.axes.w.ok && A.axes.h.ok, w: A.axes.w.ext, h: A.axes.h.ext, pw: A.axes.w.planes, ph: A.axes.h.planes, kw: A.axes.w.kept }; }), c.model);
  console.log('§FAM-ENTRIES ' + JSON.stringify(E.filter(e => /Door|Window/.test(e.cls)).map(e => [e.cls, e.name, e.ok, +e.w.toFixed(4), +e.h.toFixed(4), e.pw, e.ph])));
  const design = n => String(n).split(':')[0], doors = E.filter(e => e.cls === 'IfcDoorType' && e.ok), wins = E.filter(e => e.cls === 'IfcWindowType' && e.ok);
  // D / S: a door design the model holds in two widths at one height — D the narrower, S the wider (chosen by rule, never by name)
  let D = null, S = null;
  // one design = the same kept bands across the width (planes before the widest gap, distances beyond it) and the same height planes — read off
  // the meshes (the palette names types by size only, e.g. "0762 x 2032mm")
  const bands = pl => { let g = 0, gi = 1; for (let i = 1; i < pl.length; i++) if (pl[i] - pl[i - 1] > g) { g = pl[i] - pl[i - 1]; gi = i; } const x = pl[pl.length - 1]; return JSON.stringify([pl.slice(0, gi), pl.slice(gi).map(v => Math.round((x - v) * 1e4) / 1e4)]); };
  const sameDesign = (a, b) => bands(a.pw) === bands(b.pw) && JSON.stringify(a.ph) === JSON.stringify(b.ph);
  for (const a of doors.slice().sort((x, y) => x.w - y.w)) { const b = doors.find(o => sameDesign(o, a) && o.w > a.w + 1e-3); if (b) { D = a; S = b; break; } }
  const Wn = wins.slice().sort((x, y) => x.w * x.h - y.w * y.h)[0] || null;   // the smallest window type: room to grow under a 3 m wall
  console.log('§FAM-PICK doors=' + doors.length + ' windows=' + wins.length + ' D=' + JSON.stringify(D && { name: D.name, w: D.w, pw: D.pw }) + ' S=' + JSON.stringify(S && { name: S.name, w: S.w, pw: S.pw }) + ' W=' + JSON.stringify(Wn && { name: Wn.name, w: Wn.w, h: Wn.h }));
  if (!D || !Wn) { c.inc(P + ' FAMILY', 'no door design in two widths or no flexable window type in the palette'); return R; }
  // walls (palette wall type, rectangle)
  await H.toolOn('wall'); await H.setMode('rect');
  await pg.waitForFunction(v => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === v); }, { timeout: 60000 }, 'pal:' + c.pal.W.key).catch(() => {});
  await pg.select('#dim-wall-type', 'pal:' + c.pal.W.key); await sleep(150); if (!(c.pal.W.h > 0)) await H.typeIn('#dim-wall-h', '3');   // a type with its own height hides the field (PART=2's rule)
  await pg.evaluate(() => window.__dc.plan(5, 3, 22));
  let n0 = await pg.evaluate(() => window.__dc.len()), m = c.slog.length;
  await H.click(0, 0); await H.click(10, 6);
  const wl = await H.waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await H.settle(m);
  await pg.select('#dim-wall-type', ''); await H.toolOff();
  const walls = (await pg.evaluate(n => window.__dc.rows(n), n0)).filter(r => r.op_type === 'GEOM_WALL');
  const south = walls.find(w => w.p.axis.line.every(q => Math.abs(q[1]) < 0.5)), north = walls.find(w => w.p.axis.line.every(q => Math.abs(q[1] - 6) < 0.5));
  c.assert(P + ' WALLS the palette wall type, a closed rectangle = 4 GEOM_WALL', walls.length === 4 && !!south && !!north, (wl || '').slice(0, 120));
  if (!south || !north) return R;
  // place a palette entry by clicking a wall at (x, y)
  const place = async (key, x, y) => {
    if (!await pg.evaluate(() => !!(window.DesignerPalette && window.DesignerPalette.open))) { const mm = c.slog.length; await H.clickSel('#b-palette'); await H.waitLine(/^§PALETTE panel open/, mm, 60000); }
    await pg.evaluate(k => document.querySelector('#palette-panel .pal-row[data-key="' + k + '"]').scrollIntoView({ block: 'center' }), key); await sleep(150); await H.clickSel('#palette-panel .pal-row[data-key="' + key + '"]');
    await pg.evaluate((a, b) => window.__dc.plan(a, b, 14), x, y);
    const k0 = await pg.evaluate(() => window.__dc.len()), mm = c.slog.length; await H.click(x, y, 3);
    const l = await H.waitLine(/^§PALETTE-DOOR commit |^§PALETTE-REFUSE /, mm, 30000); if (l && / commit /.test(l)) await H.settle(mm);
    if (await pg.evaluate(() => !!(window.DesignerPalette && window.DesignerPalette.open))) { await H.clickSel('#b-palette'); await sleep(200); }
    const rows = await pg.evaluate(n => window.__dc.rows(n), k0), ins = rows.find(r => r.op_type === 'GEOM_INSERT'), cut = rows.find(r => r.op_type === 'GEOM_CUT');
    console.log('§FAM-PLACE ' + key + ' at ' + x + ',' + y + ' → ' + (l || '(no line)').slice(0, 160));
    return ins && cut ? { fid: ins.id, cut: cut.p.void, host: cut.p.parent } : null;
  };
  const d1 = await place(D.key, 3, 0), d2 = await place(D.key, 7, 0);
  c.assert(P + ' DOORS two doors of one palette door type "' + D.name + '" into the south wall', !!d1 && !!d2, JSON.stringify([d1 && d1.fid, d2 && d2.fid]));
  if (!d1 || !d2) return R;
  R.d1 = d1.fid; R.d2 = d2.fid;
  const facts = (f) => pg.evaluate((fid) => { const m = window.__dc.mesh(fid); if (!m) return null; const p = m.geometry.attributes.position, b = window.__dc.box(fid), kw = (b[3] - b[0]) >= (b[4] - b[1]) ? 0 : 1;
    const pl = (k) => { const a = []; for (let i = 0; i < p.count; i++) a.push(k === 0 ? p.getX(i) : k === 1 ? p.getY(i) : p.getZ(i)); a.sort((x, y) => x - y); const o = []; for (const v of a) if (!o.length || v - o[o.length - 1] > 1e-4) o.push(v); return o.map(v => Math.round((v - o[0]) * 1e5) / 1e5); };
    const u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
    return { w: b[3 + kw] - b[kw], h: b[5] - b[2], kw, pw: pl(kw), pz: pl(2), hash: h.toString(16) + ':' + p.count }; }, f);
  const edges = (fv) => [Math.min(fv.c1[0], fv.c2[0]), Math.max(fv.c1[0], fv.c2[0]), Math.min(fv.c1[1], fv.c2[1]), Math.max(fv.c1[1], fv.c2[1]), Math.min(fv.c1[2], fv.c2[2]), Math.max(fv.c1[2], fv.c2[2])];
  const kept = (a, b) => JSON.stringify(a.slice(0, 2)) === JSON.stringify(b.slice(0, 2)) && near(a[a.length - 1] - a[a.length - 2], b[b.length - 1] - b[b.length - 2]);
  const typedIn = async (sel, fid, text, re) => { await H.select(fid); const k0 = await pg.evaluate(() => window.__dc.len()), mm = c.slog.length;
    await H.typeIn(sel, ''); await pg.click(sel); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await H.waitLine(re, mm, 60000); if (l && !/REFUSE/.test(l)) await H.settle(mm); await H.blur();
    return { line: l, rows: await pg.evaluate(n => window.__dc.rows(n), k0) }; };
  const PRE = /^§PARAM commit |^§PARAM-REFUSE /, TRE = /^§FAMILY-TYPE (duplicate|edit) |^§TYPE-REFUSE |^§TYPE-EDIT /;
  // §FAM-FLEX
  const f0 = await facts(d1.fid), v1 = edges(d1.cut), W1 = Math.round((f0.w + 0.2) * 1e4) / 1e4, kwv = f0.kw;
  const probe = (vb, dW, z) => { const x = vb[2 * kwv + 1] + dW / 4, ym = (vb[2 * (1 - kwv)] + vb[2 * (1 - kwv) + 1]) / 2; return kwv === 0 ? [x, ym, z] : [ym, x, z]; };
  const pr1 = probe(v1, 0.2, (v1[4] + v1[5]) / 2), solid0 = await pg.evaluate((f, q) => window.__dc.solidAt(f, q[0], q[1], q[2]), south.id, pr1);
  const e1 = await typedIn('#dim-param', d1.fid, 'w=' + W1, PRE), f1 = await facts(d1.fid), solid1 = await pg.evaluate((f, q) => window.__dc.solidAt(f, q[0], q[1], q[2]), south.id, pr1);
  console.log('§FAM-FLEX ' + (e1.line || '(no line)').slice(0, 200) + ' before=' + JSON.stringify(f0) + ' after=' + JSON.stringify(f1) + ' edgeRay ' + solid0 + '→' + solid1);
  c.assert(P + ' FLEX w=' + W1 + ' on D1 = ONE GEOM_PARAM; frame planes kept; overall w = typed; the hole follows (ray at the new edge solid → open) (F1–F3)',
    e1.rows.length === 1 && e1.rows[0].op_type === 'GEOM_PARAM' && kept(f0.pw, f1.pw) && near(f1.w, W1) && solid0 === true && solid1 === false, JSON.stringify({ rows: e1.rows.length, pw: [f0.pw, f1.pw], w: f1.w, ray: [solid0, solid1] }));
  H.cost('family-flex', e1.line);
  // §FAM-UNDO
  await H.key('KeyZ'); const fu = await facts(d1.fid); await H.key('KeyY'); const fy = await facts(d1.fid);
  console.log('§FAM-UNDO hash before=' + f0.hash + ' after=' + f1.hash + ' undo=' + fu.hash + ' redo=' + fy.hash);
  c.assert(P + ' UNDO Ctrl+Z → D1 byte-identical to the source door; Ctrl+Y → the flexed door (F4)', fu.hash === f0.hash && fy.hash === f1.hash, JSON.stringify([f0.hash, fu.hash, f1.hash, fy.hash]));
  // §FAM-REFUSE
  const e5 = await typedIn('#dim-param', d1.fid, 'w=0.1', PRE);
  console.log('§FAM-REFUSE ' + (e5.line || '(no line)').slice(0, 220));
  c.assert(P + ' REFUSE w=0.1 → family-too-small, named, 0 rows (F5)', /reason=family-too-small /.test(e5.line || '') && e5.rows.length === 0, (e5.line || '').slice(0, 160));
  // §FAM-SIBLING (F6): D's own mesh flexed to S's overall width, against S's mesh (both from the palette store)
  const sib = await pg.evaluate((dk, sk) => { const L = window.DesignerPalette.cached(), g = k => L.find(e => e.key === k), arr = e => [e.mesh.v instanceof Float32Array ? e.mesh.v : new Float32Array(e.mesh.v), e.mesh.f instanceof Uint32Array ? e.mesh.f : new Uint32Array(e.mesh.f)];
    const [dv, df] = arr(g(dk)), [sv, sf] = arr(g(sk)), FF = window.FamilyFlex, A = FF.analyse(dv, df), Sa = FF.analyse(sv, sf), F = FF.flex(dv, A, { w: Sa.axes.w.ext }), B = FF.analyse(F.positions, df);
    return { flexed: { w: B.axes.w.planes, h: B.axes.h.planes }, sibling: { w: Sa.axes.w.planes, h: Sa.axes.h.planes }, sw: Sa.axes.w.ext }; }, D.key, S.key);
  const same = (a, b) => a.length === b.length && a.every((v, i) => near(v, b[i]));
  console.log('§FAM-SIBLING "' + D.name + '" flexed to w=' + sib.sw + ': ' + JSON.stringify(sib.flexed) + ' vs "' + S.name + '" ' + JSON.stringify(sib.sibling));
  c.assert(P + ' SIBLING "' + D.name + '" flexed to the overall width of "' + S.name + '" lands on its planes (w and h, ≤1e-4) (F6)', same(sib.flexed.w, sib.sibling.w) && same(sib.flexed.h, sib.sibling.h), JSON.stringify(sib));
  // §FAM-TYPE: duplicate → edit → retype D2 → edit again
  const NAME = 'Wide ' + design(D.name).replace(/^M_/, '');
  const t1 = await typedIn('#dim-type', d1.fid, 'new=' + NAME, TRE), KEY = (t1.rows.find(r => r.op_type === 'GEOM_TYPE') || {}).id;
  const W2 = Math.round((f0.w + 0.3) * 1e4) / 1e4, t2 = await typedIn('#dim-type', d1.fid, 'w=' + W2, TRE), g2 = await facts(d1.fid), h2 = await facts(d2.fid);
  await H.select(d2.fid); await sleep(300); const mm3 = c.slog.length; await pg.select('#dim-retype', String(KEY)); const l3 = await H.waitLine(/^§TYPE-RETYPE |^§TYPE-REFUSE /, mm3, 60000); if (l3 && !/REFUSE/.test(l3)) await H.settle(mm3);
  const g3 = await facts(d2.fid), W4 = Math.round((f0.w + 0.4) * 1e4) / 1e4, t4 = await typedIn('#dim-type', d1.fid, 'w=' + W4, TRE), g4a = await facts(d1.fid), g4b = await facts(d2.fid);
  console.log('§FAM-TYPE ' + [t1.line, t2.line, l3, t4.line].map(x => (x || '(no line)').slice(0, 150)).join(' | ') + ' d1=' + [f1.w, g2.w, g4a.w] + ' d2=' + [h2.w, g3.w, g4b.w]);
  c.assert(P + ' TYPE new=' + NAME + ' (one gesture: GEOM_TYPE + GEOM_RETYPE), w=' + W2 + ' on it → D1 follows, D2 (old type) unchanged; D2 retyped → ' + W2 + '; w=' + W4 + ' → D1 AND D2, one row each (T1–T4)',
    t1.rows.length >= 2 && KEY != null && t2.rows.length === 1 && near(g2.w, W2) && near(h2.w, f0.w) && near(g3.w, W2) && t4.rows.length === 1 && near(g4a.w, W4) && near(g4b.w, W4) && kept(f0.pw, g4a.pw) && kept(f0.pw, g4b.pw),
    JSON.stringify({ t1: t1.rows.map(r => r.op_type), d1: [g2.w, g4a.w], d2: [h2.w, g3.w, g4b.w] }));
  H.cost('family-type', t4.line); R.type = KEY;
  // §FAM-SET (§0.5): right after the type edit (D1 still selected) its type's other member D2 is lit amber — the film's "every door of it" moment
  const fs = await pg.evaluate((d2) => { const g = window.Bonsai.group(), m = g.children.find(o => o.isMesh && o.userData.featureId === d2), l = g.children.find(o => o.userData && o.userData.selOutline && o.userData.outlineFor === d2);
    return { set: window.__familySet, em: m && m.material.emissive ? m.material.emissive.getHex() : null, ol: l ? l.material.color.getHex() : null }; }, d2.fid);
  console.log('§FAM-SET ' + JSON.stringify(fs));
  c.assert(P + ' SET right after the type edit the other door of the type is lit amber (tint + outline) — the family is seen (§0.5)', !!fs.set && fs.set.members.includes(d2.fid) && fs.em === 0x4a3200 && fs.ol === 0xffb74d, JSON.stringify(fs));
  // §FAM-WINDOW
  const wn = await place(Wn.key, 5, 6);
  if (!wn) c.inc(P + ' WINDOW', 'the palette window did not go into the north wall');
  else {
    const w0 = await facts(wn.fid), vb = edges(wn.cut), WW = Math.round((w0.w + 0.2) * 1e4) / 1e4, WH = Math.round((w0.h + 0.1) * 1e4) / 1e4;
    const pw = probe(vb, 0.2, (vb[4] + vb[5]) / 2), ph = (() => { const cx = (vb[2 * kwv] + vb[2 * kwv + 1]) / 2, ym = (vb[2 * (1 - kwv)] + vb[2 * (1 - kwv) + 1]) / 2, z = vb[5] + 0.05; return kwv === 0 ? [cx, ym, z] : [ym, cx, z]; })();
    const s0 = await pg.evaluate((f, a, b) => [window.__dc.solidAt(f, a[0], a[1], a[2]), window.__dc.solidAt(f, b[0], b[1], b[2])], north.id, pw, ph);
    const ew = await typedIn('#dim-param', wn.fid, 'w=' + WW, PRE), eh = await typedIn('#dim-param', wn.fid, 'h=' + WH, PRE), w1 = await facts(wn.fid);
    const s1 = await pg.evaluate((f, a, b) => [window.__dc.solidAt(f, a[0], a[1], a[2]), window.__dc.solidAt(f, b[0], b[1], b[2])], north.id, pw, ph);
    console.log('§FAM-WINDOW "' + Wn.name + '" ' + (ew.line || '').slice(0, 120) + ' | ' + (eh.line || '').slice(0, 120) + ' before=' + JSON.stringify(w0) + ' after=' + JSON.stringify(w1) + ' rays ' + JSON.stringify(s0) + '→' + JSON.stringify(s1));
    c.assert(P + ' WINDOW the palette window "' + Wn.name + '": w=' + WW + ' and h=' + WH + ' (one row each); frame planes kept on both axes; the hole follows on both (rays solid → open)',
      ew.rows.length === 1 && eh.rows.length === 1 && near(w1.w, WW) && near(w1.h, WH) && kept(w0.pw, w1.pw) && kept(w0.pz, w1.pz) && s0[0] === true && s0[1] === true && s1[0] === false && s1[1] === false,
      JSON.stringify({ w: w1.w, h: w1.h, pw: [w0.pw, w1.pw], pz: [w0.pz, w1.pz], rays: [s0, s1] }));
    R.win = wn.fid; R.WW = WW; R.WH = WH;
  }
  R.W4 = W4; R.H = f0.h; R.NAME = NAME; R.D = D;
  const v = await pg.evaluate(async () => { const r = await window.Bonsai.oplog.verify(); return { ok: !!(r && (r.ok === true || r === true)), r: JSON.stringify(r).slice(0, 160) }; });
  console.log('§DP-SIGNED ' + P + ' verify=' + v.r);
  c.assert(P + ' SIGNED the whole op-log verifies after the family chain (F10)', v.ok, v.r);
  return R;
}

// §2.0 W-FAMILY-BOM-REPLAY (SPEC_PARAMETRIC_FAMILY.md §2.0): SAVE_OPLOG=<dir> saves the model as it stands (Export ▸ Native .db, the meshes it names
// included) so a later build can re-open the SAME signed rows. Off unless set: the claims of this witness are unchanged.
async function saveOplog(pg, label) {
  const dir = process.env.SAVE_OPLOG; if (!dir) return;
  const b64 = await pg.evaluate(async () => { const r = await window.Bonsai.exportDb({ download: false }); const u8 = r.bytes; let s = ''; const CH = 32766; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + CH, u8.length))); return btoa(s); }).catch(e => null);
  if (!b64) { console.log('§DP-SAVE-OPLOG ' + label + ' FAILED'); return; }
  require('fs').mkdirSync(dir, { recursive: true }); const f = require('path').join(dir, label + '.db'); require('fs').writeFileSync(f, Buffer.from(b64, 'base64'));
  console.log('§DP-SAVE-OPLOG ' + label + ' file=' + f + ' bytes=' + Buffer.from(b64, 'base64').length + ' rows=' + await pg.evaluate(() => window.Bonsai.oplog.length));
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
      if (PART === '4') { await part4Steps(c, gx, gy); await saveOplog(pg, 'p4_railing'); return; }   // §6c (film Part IV): the count rule + the four fruits on the opened building
      if (PART === '3') {
        pal = await addTypes(pg, t.slog, 'A3');
        if (!pal.W) { c.inc('A PART=3', 'no layered wall type in ' + BLDG); return; }
        await otherSteps(c);   // §0.4 not only doors: on the OPENED model, before Clear
        await saveOplog(pg, 'p3_furniture');
        const m0 = t.slog.length; await pg.click('#b-clear'); await sleep(1500);
        console.log('§DP-NEW A3 Clear → rows=' + await pg.evaluate(() => window.__dc.active()) + ' (' + (t.slog.slice(m0).find(l => /cleared|§/.test(l)) || '').slice(0, 60) + ')');
        c.pal = pal; c.model = pal.model;
        const F = await familySteps(c);
        await saveOplog(pg, 'p3_family');
        if (process.env.EXPORT === '0' || F.d1 == null) return;
        const { f, bytes } = await exportIfc(pg, 'chain_A3_family.ifc'), lines = new Map();
        bytes.toString('latin1').split(/;\s*\n/).forEach(s => { const mm = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*\((.*)\)\s*$/s.exec(s); if (mm) lines.set(+mm[1], { t: mm[2], a: mm[3] }); });
        const args = (x) => { const o = []; let d = 0, q = false, cur = ''; for (const ch of x) { if (ch === "'") q = !q; if (!q && ch === '(') d++; if (!q && ch === ')') d--; if (!q && d === 0 && ch === ',') { o.push(cur.trim()); cur = ''; } else cur += ch; } o.push(cur.trim()); return o; };
        const prod = (T, fid) => { const e = [...lines.values()].find(l => l.t === T && new RegExp("'" + (T === 'IFCDOOR' ? 'IfcDoor' : 'IfcWindow') + ' ' + fid + "'").test(l.a)); if (!e) return null; const a = args(e.a); return { oh: +a[8], ow: +a[9] }; };
        const types = [...lines.values()].filter(l => l.t === 'IFCDOORTYPE').map(l => args(l.a)[2]);
        const e1 = prod('IFCDOOR', F.d1), e2 = prod('IFCDOOR', F.d2), ew = F.win != null ? prod('IFCWINDOW', F.win) : null;
        console.log('§FAM-EXPORT file=' + f + ' doorTypes=' + JSON.stringify(types) + ' d1=' + JSON.stringify(e1) + ' d2=' + JSON.stringify(e2) + ' window=' + JSON.stringify(ew));
        // both doors moved to the new type, so the palette type has no door left: the writer writes USED types only (bonsai_ifc §TYPE T4) — one IfcDoorType
        t.assert('A3 EXPORT IfcDoorType "' + F.NAME + '" (the palette type, now unused, is not written); D1 / D2 OverallWidth ' + F.W4 + ' at height ' + (+F.H.toFixed(4)) + '; the window OverallWidth / OverallHeight ' + F.WW + ' / ' + F.WH,
          types.includes("'" + F.NAME + "'") && types.length === 1 && e1 && e2 && Math.abs(e1.ow - F.W4) <= 1e-4 && Math.abs(e2.ow - F.W4) <= 1e-4 && Math.abs(e1.oh - F.H) <= 1e-4 && (F.win == null || (ew && Math.abs(ew.ow - F.WW) <= 1e-4 && Math.abs(ew.oh - F.WH) <= 1e-4)),
          JSON.stringify({ types, e1, e2, ew }));
        return;
      }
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
  console.log('W-DESIGNER-CHAIN (Part ' + (PART === '4' ? 'IV' : PART === '3' ? 'III' : PART === '2' ? 'II' : 'I') + ', ' + BLDG + '): ' + total.pass + ' PASS / ' + total.fail + ' FAIL');
  process.exit(total.fail ? 1 : 0);
})().catch(e => { console.log('§DP FATAL ' + (e && e.stack || e)); process.exit(1); });
