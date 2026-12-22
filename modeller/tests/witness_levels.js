#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-LEVELS (prompts/SPEC_LEVELS_JOINS.md §1.7). Read the log after every run; an exit code is not evidence.
 * ISSUE: "the Modeller draws only on z = 0: there are no levels, a storey is never written, and nothing follows a level". Real Open, real toolbar,
 * real clicks and keys (the Wall / Slab / Roof tools, #dim-level, #dim-level-set, #dim-wall-top, Copy into wall, Ctrl+Z / Ctrl+Y). Every claim is a
 * number read off app state (op rows, mesh AABBs, per-fid position hashes, a ray through the hole) or off the exported file read by IfcOpenShell
 * (levels_ifc.py) and by our own extractor in a FRESH page — never pixels. A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   L0  the Wall tool offers a level list (#dim-level)
 *   L1  the list holds the opened model's storeys at the SOURCE IFC's IfcBuildingStorey placement z (levels_ifc.py, ≤1e-6)
 *   L2  active "Level 2": a 2-click wall = GEOM_WALL + GEOM_LEVEL (the storey, first use) in one gid; base.z = 3.1, level = that row; mesh zmin 3.1;
 *       its ends = the clicked pixels' rays ∩ the plane z = 3.1 (oblique camera, so a z = 0 plane lands elsewhere) — RED on main
 *   L3  "+ new level" L-W at 6.5 = 1 row; on it a closed rectangle of walls, a door copied into one, a floor and a hip roof by Pick walls: each row
 *       records level = L-W; walls zmin 6.5, floor top 6.5, roof eaves 6.5 + 3
 *   L4  on Level 2 a wall "up to L-W": 3.4 high (mesh); a wall up to Level 1 refused top-not-above-base, 0 rows
 *   L5  z=7.2 on L-W = ONE GEOM_LEVEL_SET row; every L-W element moved +0.7 in z, 0 in plan; the hole still open at its new height; the top-bound
 *       wall 4.1 high; the Level-2 wall unchanged; folded incrementally (worker=1) and = a COLD full replay per fid
 *   L6  Ctrl+Z → every fid identical to before L5; Ctrl+Y → identical to after; parity each way
 *   L7  refusals from real gestures, 0 rows: value-out-of-range (typed level + model storey, §1.9), value-unchanged, name-taken, top-not-above-base, level-bound
 *   L8  export: one IfcBuildingStorey per level row (Level 2 z 3.1 / Elevation 3.1; L-W z 7.2 / Elevation 7.2), each drawn element and the door in its
 *       level's storey, none in the building; world z = the screen's; a FRESH page re-opens it: storey_elevation + elements_meta.storey
 *   BLDG=Hospital: L1 + L2 only (Level 3 at 176.8112: the teaser's building is 165 m above z = 0)
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_levels.js > log 2>&1   (BLDG=Hospital for the teaser run)
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const NM = path.join(os.homedir(), 'bim-compiler', 'node_modules');
const initSqlJs = require(path.join(NM, 'sql.js'));
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'levels');
const BLDG = process.env.BLDG || 'Duplex';
const SRC = { Duplex: path.join(__dirname, '..', '..', 'IFC', 'Duplex_ARC.ifc'), Hospital: path.join(os.homedir(), 'bim-compiler', 'internal', 'UNMERGED', 'Hospital_IFC4_ARC.ifc') };
const STOREY = { Duplex: 'Level 2', Hospital: 'Level 3' };
const near = (a, b, e) => a != null && b != null && Math.abs(a - b) <= (e == null ? 1e-6 : e);
const sleep = ms => new Promise(r => setTimeout(r, ms));

runE2E('W-LEVELS', async (t) => {
  const pg = t.pg;
  fs.mkdirSync(OUT, { recursive: true });
  pg.on('response', r => { if (r.status() === 404) console.log('§LV HTTP-404 ' + r.url().slice(0, 200)); });
  pg.on('console', m => { if (m.type() === 'error' && !/^§/.test(m.text())) console.log('§LV PAGE-CONSOLE-ERROR ' + m.text().slice(0, 240)); });
  const inc = (name, why) => { console.log('§LV INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
  const py = (args) => { const r = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'levels_ifc.py')].concat(args), { encoding: 'utf8', maxBuffer: 1 << 26 }); try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { return { error: (r.stderr || r.stdout || '').slice(-300) }; } };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const settle = async (mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 90000)) { if (t.slog.slice(mark).some(l => /^§BONSAI chain ops=/.test(l)) && await pg.evaluate(() => !!(window.Bonsai && window.Bonsai._pending && window.Bonsai._pending.size === 0))) return true; await sleep(250); } return false; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  // a refusal's toast can lie over the field for a few seconds: wait it out, then click; the keys go to the field (checked: it has the focus)
  const noToast = async () => { const t0 = Date.now(); while (Date.now() - t0 < 12000 && await pg.evaluate(() => !!document.querySelector('#toast-stack .toast'))) await sleep(250); };
  const focusField = async (sel) => { await noToast(); await pg.click(sel, { clickCount: 3 }); const ok = await pg.evaluate(s => document.activeElement === document.querySelector(s), sel); if (!ok) console.log('§LV FOCUS-MISS ' + sel + ' (the click did not focus it)'); return ok; };
  const typeIn = async (sel, v) => { await focusField(sel); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const typeEnter = async (sel, v) => { await focusField(sel); await pg.keyboard.press('Backspace'); await pg.keyboard.type(String(v)); await pg.keyboard.press('Enter'); };
  // select an element, then wait until the CAMERA is still (the zoom-to-selection fly outlasts __flyLive — W-DESIGNER-CHAIN's rule)
  const selectStill = async (fid) => { await pg.evaluate(f => window.Bonsai.select(f), fid); await sleep(400);
    let last = null, still = 0; const t0 = Date.now();
    while (Date.now() - t0 < 45000 && still < 4) { const p = await pg.evaluate(() => { const c = window.A.camera.position; return [c.x, c.y, c.z]; }); if (last && Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 1e-4 && !(await pg.evaluate(() => !!window.__flyLive))) still++; else still = 0; last = p; await sleep(250); } };
  const clickSel = async (sel) => { await pg.click(sel); await sleep(200); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode, kind: window.DesignerWall.kind } : null);
  const toolOn = async (tool) => { const s = await DW(); if (!(s && s.active && s.tool === tool)) { const m = t.slog.length; await clickSel('#b-' + tool); await waitLine(/§(WALL|SLAB|ROOF) tool on/, m, 60000); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await clickSel('#b-wallmode'); await sleep(120); } };
  const setKind = async (k) => { for (let i = 0; i < 4 && (await DW()).kind !== k; i++) { await clickSel('#b-slabkind'); await sleep(120); } };
  const len = () => pg.evaluate(() => window.Bonsai.oplog._allGeom().length);
  const rowsFrom = (n) => pg.evaluate(n0 => { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._allGeom().slice(n0).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), undone: !!o.undone, p: o.p || o.parameters })); }, n);
  const hasSel = (sel) => pg.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);
  const optVal = (sel, reSrc) => pg.evaluate((s, rs) => { const e = document.querySelector(s); if (!e) return null; const re = new RegExp(rs), o = Array.from(e.options).find(x => re.test(x.textContent)); return o ? o.value : null; }, sel, reSrc);
  await pg.evaluate(() => {
    window.__ptr = []; window.addEventListener('pointerdown', e => { window.__ptr.push([e.clientX, e.clientY]); }, true);
    window.__lv = {
      // an oblique view (a z = 0 plane and a level plane give different points under the same pixel)
      view(cx, cy, z, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 0, 1); cam.position.set(cx - 7, cy - 11, z + h); ctl.target.set(cx, cy, z); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      onPlane(cx, cy, z) { const cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((cx - cv.left) / cv.width * 2 - 1, -((cy - cv.top) / cv.height) * 2 + 1), window.A.camera);
        const h = new window.THREE.Vector3(); return rc.ray.intersectPlane(new window.THREE.Plane(new window.THREE.Vector3(0, 0, 1), -z), h) ? [h.x, h.y] : null; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      solidAt(f, x, y, z) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length > 0; },
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.geometry.computeBoundingBox(); m.updateMatrixWorld(true); const b = new window.THREE.Box3().setFromObject(m), r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0, m.material && m.material.color ? m.material.color.getHex() : -1].join(',');
        out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
      levels() { const W = window.DesignerWall; if (!W || !W._levelChoices) return null; const C = W._levelChoices(); return { rows: C.rows.map(L => ({ key: L.key, name: L.name, z: L.z, source: L.source })), model: C.model }; },
    };
  });
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, d) => window.__lv.px(a, b, d), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(50); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); return p; };
  const PAR = async (name, mark) => {
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb = t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null;
    const r = await pg.evaluate(() => window.__lv.parity());
    console.log('§LV PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + (fi || fb || 'no §FOLD-INCR line'));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ');
    if (!fi) inc('PAR-INCR ' + name, fb || 'no incremental fold line');
    else if (/ touched=0 /.test(fi)) inc('PAR-INCR ' + name, 'touched=0: ' + fi);
    else t.assert('PAR-INCR ' + name + ' the step folded incrementally on the worker path', / worker=1 /.test(fi), fi.replace(/^.*§FOLD-INCR /, ''));
  };
  const keyZY = async (k) => { await blur(); const n0 = await pg.evaluate(() => window.Bonsai.oplog.cursor), m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control');
    const t0 = Date.now(); while (Date.now() - t0 < 30000 && await pg.evaluate(() => window.Bonsai.oplog.cursor) === n0) await sleep(150); await settle(m); return m; };

  // ═════ setup ═════
  await t.open(BLDG);
  if (BLDG === 'Duplex') { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0, 180000);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 4), Math.floor(all.min.y)]; });
  const door = await pg.evaluate(() => { const ID = window.Bonsai.itemdrag, cls = ID._buildInsertMaps().classByFid, ops = window.Bonsai.oplog._geomOps();
    const c = ops.find(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && cls[o.parameters.slide.fillingFid] === 'IfcDoor'); return c ? c.parameters.slide.fillingFid : null; });
  const src = py(['storeys', SRC[BLDG]]);
  console.log('§LV SETUP bldg=' + BLDG + ' clear ground ' + gx + ',' + gy + ' model door=' + door + ' source storeys=' + JSON.stringify((src.storeys || []).map(s => [s.name, s.z, s.elevation])) + (src.error ? ' ERROR ' + src.error : ''));

  // ═════ L0 / L1 ═════
  await toolOn('wall'); await setMode('line'); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
  const hasList = await hasSel('#dim-level');
  t.assert('L0 the Wall tool offers a level list (#dim-level)', hasList, 'dim-level visible=' + hasList);
  const lv0 = await pg.evaluate(() => window.__lv.levels());
  console.log('§LV L1 app model storeys=' + JSON.stringify(lv0 && lv0.model.map(m => [m.name, m.z])));
  if (!lv0) inc('L1 MODEL STOREYS', 'no level list on this page');
  else {
    const want = (src.storeys || []).filter(s => s.z != null), bad = want.filter(s => !lv0.model.some(m => m.guid === s.guid && m.name === s.name && near(m.z, s.z, 1e-6)));
    t.assert('L1 the list holds the ' + want.length + ' storeys of the source IFC at their IfcBuildingStorey placement z (≤1e-6)', want.length > 0 && bad.length === 0 && lv0.model.length === want.length, 'missing/off=' + JSON.stringify(bad.map(s => s.name)) + ' app=' + lv0.model.length);
  }
  const S2 = (src.storeys || []).find(s => s.name === STOREY[BLDG]);

  // ═════ L2 work plane on a model storey ═════
  let L2 = null;
  {
    if (hasList && S2) { await pg.select('#dim-level', 'm:' + S2.guid); await sleep(150); }
    const zL = S2 ? S2.z : NaN, X0 = gx + 2, Y0 = gy + 14;
    await pg.evaluate((x, y, z) => window.__lv.view(x, y, z, 14), X0 + 2, Y0, zL);
    const n0 = await len(), m = t.slog.length; await pg.evaluate(() => { window.__ptr = []; });
    await click(X0, Y0, zL); await click(X0 + 4, Y0, zL);
    const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await settle(m);
    const ptr = await pg.evaluate(() => window.__ptr.slice());
    // the plane point under each clicked pixel, then the shipped grid snap (not under test here: the claim is the plane's HEIGHT)
    const exp = await pg.evaluate((P, z) => P.map(p => { const q = window.__lv.onPlane(p[0], p[1], z); if (!q) return null; const G = window.Bonsai.grid, s = G && G.snap ? G.snap(q[0], q[1]) : { x: q[0], y: q[1] }; return [s.x, s.y]; }), ptr, zL);
    const rows = await rowsFrom(n0), w = rows.find(r => r.op_type === 'GEOM_WALL'), lr = rows.find(r => r.op_type === 'GEOM_LEVEL');
    const bx = w ? await pg.evaluate(f => window.__lv.box(f), w.id) : null, snaps = t.slog.slice(m).filter(l => /^§WALL-SNAP kind=/.test(l));
    const ends = w && w.p.axis && w.p.axis.line, dEnd = ends && exp.length === 2 && exp[0] && exp[1] ? Math.max(Math.hypot(ends[0][0] - exp[0][0], ends[0][1] - exp[0][1]), Math.hypot(ends[1][0] - exp[1][0], ends[1][1] - exp[1][1])) : null;
    console.log('§LV L2 ' + (wl || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rows.map(r => r.op_type)) + ' zmin=' + (bx && bx[2]) + ' want=' + zL + ' ends=' + JSON.stringify(ends) + ' rays∩plane=' + JSON.stringify(exp) + ' dEnd=' + dEnd + ' snaps=' + JSON.stringify(snaps.map(s => s.slice(0, 90))));
    t.assert('L2 a 2-click wall on "' + STOREY[BLDG] + '" stands at its height: mesh zmin = ' + zL + ' (≤1e-5)', !!bx && near(bx[2], zL, 1e-5), 'zmin=' + (bx && bx[2]));
    t.assert('L2 the wall\'s ends = the clicked pixels\' rays ∩ the plane z = ' + zL + ' (≤1e-5; oblique view)', dEnd != null && dEnd <= 1e-5, 'dEnd=' + dEnd);
    t.assert('L2 one gesture writes the wall + the storey as a GEOM_LEVEL row (source guid = the storey\'s, z = ' + zL + '); the wall records level = that row and base.z = ' + zL,
      !!w && !!lr && rows.length === 2 && new Set(rows.map(r => r.gid)).size === 1 && String(w.p.level) === String(lr.id) && lr.p.source && lr.p.source.guid === (S2 && S2.guid) && near(lr.p.z, zL) && near(w.p.base.z, zL),
      JSON.stringify({ rows: rows.length, level: w && w.p.level, lr: lr && lr.p }));
    L2 = { wall: w && w.id, key: lr && lr.id, z: zL };
  }
  if (BLDG !== 'Duplex') { await toolOff(); return; }

  // ═════ L3 a typed level and everything on it ═════
  const ZW = 6.5, ZW2 = 7.2, X0 = gx + 1, Y0 = gy + 1, X1 = gx + 9, Y1 = gy + 7, CX = (X0 + X1) / 2, CY = (Y0 + Y1) / 2;
  const R = {};
  {
    await toolOn('wall');
    let m = t.slog.length, n0 = await len();
    if (hasList) { await pg.select('#dim-level', 'new'); await sleep(150); await typeIn('#dim-level-name', 'L-W'); await typeEnter('#dim-level-z', String(ZW)); }
    const ll = await waitLine(/^§LEVEL new |^§LEVEL-REFUSE /, m, 30000); if (ll && /new/.test(ll)) await settle(m);
    let rows = await rowsFrom(n0); R.key = (rows.find(r => r.op_type === 'GEOM_LEVEL') || {}).id;
    console.log('§LV L3 new level ' + (ll || '(no line)') + ' rows=' + JSON.stringify(rows.map(r => r.op_type)));
    t.assert('L3 "+ new level" L-W at ' + ZW + ' = ONE GEOM_LEVEL row {typed}', rows.length === 1 && rows[0].op_type === 'GEOM_LEVEL' && rows[0].p.name === 'L-W' && near(rows[0].p.z, ZW) && rows[0].p.source && rows[0].p.source.typed === true, JSON.stringify(rows.map(r => r.p)));
    // walls (rectangle) on L-W
    await setMode('rect'); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
    await pg.evaluate((x, y, z) => window.__lv.view(x, y, z, 20), CX, CY, ZW);
    n0 = await len(); m = t.slog.length; await click(X0, Y0, ZW); await click(X1, Y1, ZW);
    const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await settle(m);
    rows = await rowsFrom(n0); const walls = rows.filter(r => r.op_type === 'GEOM_WALL');
    R.walls = walls.map(w => w.id); R.south = (walls.find(w => w.p.axis.line.every(q => Math.abs(q[1] - Y0) < 0.5)) || {}).id;
    await toolOff();
    // the door, copied into the south wall
    if (door != null && R.south != null) {
      await selectStill(door);
      await clickSel('#b-insopen'); await sleep(300);
      await pg.evaluate((x, y, z) => window.__lv.view(x, y, z, 12), CX, Y0, ZW + 1.5);
      n0 = await len(); m = t.slog.length; await click(CX, Y0, ZW + 1.5);
      const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await settle(m);
      await pg.keyboard.press('Escape'); await sleep(200);
      rows = await rowsFrom(n0); const cut = rows.find(r => r.op_type === 'GEOM_CUT'), ins = rows.find(r => r.op_type === 'GEOM_INSERT');
      if (cut) { const v = cut.p.void; R.hole = [(v.c1[0] + v.c2[0]) / 2, (v.c1[1] + v.c2[1]) / 2, (v.c1[2] + v.c2[2]) / 2]; }
      R.door = ins && ins.id; R.doorLevel = ins && ins.p.level;
      console.log('§LV L3 door ' + (il || '(no line)').slice(0, 150) + ' rows=' + JSON.stringify(rows.map(r => r.op_type)) + ' level=' + R.doorLevel);
    }
    // floor + hip roof by Pick walls
    await toolOn('slab'); await setKind('floor'); await setMode('pick'); await typeIn('#dim-slab-t', '0.2');
    if (hasList && R.key != null) { await pg.select('#dim-level', String(R.key)); await sleep(120); }
    await pg.evaluate((x, y, z) => window.__lv.view(x, y, z, 20), CX, CY, ZW);
    n0 = await len(); m = t.slog.length; await click(CX - 1, Y0, ZW + 1);
    const fl = await waitLine(/^§SLAB commit |§SLAB-REFUSE/, m, 30000); if (fl && / commit /.test(fl)) await settle(m);
    rows = await rowsFrom(n0); const fr = rows.find(r => r.op_type === 'GEOM_SLAB'); R.floor = fr && fr.id;
    await toolOn('roof'); await setMode('pick'); await typeIn('#dim-roof-t', '0.2'); await typeIn('#dim-roof-pitch', '30'); await typeIn('#dim-roof-oh', ''); await typeIn('#dim-roof-z', '3');
    if (hasList && R.key != null) { await pg.select('#dim-level', String(R.key)); await sleep(120); }
    n0 = await len(); m = t.slog.length; await click(CX - 1, Y0, ZW + 1);
    await waitLine(/§ROOF outline |§ROOF-REFUSE/, m, 30000); await blur(); await pg.keyboard.press('Enter');
    const rl = await waitLine(/^§ROOF commit |§ROOF-REFUSE/, m, 30000); if (rl && / commit /.test(rl)) await settle(m);
    rows = await rowsFrom(n0); const rr = rows.find(r => r.op_type === 'GEOM_ROOF'); R.roof = rr && rr.id;
    await toolOff();
    const all = await pg.evaluate(ids => ids.map(f => { const O = window.Bonsai.oplog._geomOps().find(o => o.id === f); return O ? { id: f, level: O.parameters.level, z: O.parameters.base ? O.parameters.base.z : null, box: window.__lv.box(f) } : { id: f }; }), R.walls.concat([R.floor, R.roof, R.door].filter(f => f != null)));
    console.log('§LV L3 on L-W ' + JSON.stringify(all.map(a => [a.id, a.level, a.z, a.box && +a.box[2].toFixed(6), a.box && +a.box[5].toFixed(6)])) + ' | ' + (wl || '').slice(0, 120) + ' | ' + (fl || '').slice(0, 120) + ' | ' + (rl || '').slice(0, 120));
    const lvOk = all.length === 7 && all.every(a => String(a.level) === String(R.key));
    t.assert('L3 the 4 walls, the copied door, the floor and the roof on L-W each record level = L-W (#' + R.key + ')', lvOk, JSON.stringify(all.map(a => [a.id, a.level])));
    const wz = all.filter(a => R.walls.includes(a.id)), fz = all.find(a => a.id === R.floor), rz = all.find(a => a.id === R.roof);
    t.assert('L3 walls zmin = ' + ZW + ', floor top = ' + ZW + ', roof base.z = ' + ZW + ' + 3 (mesh ≤1e-5, rows exact)', wz.length === 4 && wz.every(a => a.box && near(a.box[2], ZW, 1e-5)) && !!fz && fz.box && near(fz.box[5], ZW, 1e-5) && !!rz && near(rz.z, ZW + 3, 1e-9),
      JSON.stringify({ walls: wz.map(a => a.box && a.box[2]), floorTop: fz && fz.box && fz.box[5], roofZ: rz && rz.z }));
    const ho = R.hole ? await pg.evaluate((f, h) => !window.__lv.solidAt(f, h[0], h[1], h[2]), R.south, R.hole) : null;
    if (R.hole) t.assert('L3 the door\'s hole is open (a ray through its centre misses the wall)', ho === true, 'open=' + ho); else inc('L3 DOOR', 'no door copied (' + (door == null ? 'no model door with an opening' : 'refused') + ')');
  }

  // ═════ L4 a wall up to a level ═════
  {
    await toolOn('wall'); await setMode('line'); await typeIn('#dim-wall-t', '0.2');
    const n0 = await len();
    if (hasList && L2.key != null) { await pg.select('#dim-level', String(L2.key)); await sleep(120); }
    const hasTop = await hasSel('#dim-wall-top');
    if (hasTop && R.key != null) { await pg.select('#dim-wall-top', String(R.key)); await sleep(120); }
    await pg.evaluate((x, y, z) => window.__lv.view(x, y, z, 14), gx + 4, gy + 20, L2.z);
    let m = t.slog.length; await click(gx + 2, gy + 20, L2.z); await click(gx + 6, gy + 20, L2.z);
    const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await settle(m);
    const rows = await rowsFrom(n0), w = rows.find(r => r.op_type === 'GEOM_WALL'), bx = w ? await pg.evaluate(f => window.__lv.box(f), w.id) : null;
    R.top = w && w.id;
    console.log('§LV L4 ' + (wl || '(no line)').slice(0, 200) + ' row.top=' + JSON.stringify(w && w.p.top) + ' height=' + (w && w.p.height) + ' mesh z=' + JSON.stringify(bx && [bx[2], bx[5]]));
    t.assert('L4 on Level 2, "up to L-W": the row records top = L-W, height ' + (ZW - L2.z).toFixed(4) + ', mesh from ' + L2.z + ' to ' + ZW + ' (≤1e-5)', !!w && w.p.top && String(w.p.top.level) === String(R.key) && !!bx && near(bx[2], L2.z, 1e-5) && near(bx[5], ZW, 1e-5), JSON.stringify(bx));
    // refused: up to a level below the base (Level 1, the model storey at 0)
    const L1v = hasTop ? await optVal('#dim-wall-top', 'up to Level 1$') : null;
    if (L1v) { await pg.select('#dim-wall-top', L1v); await sleep(120); }
    const n1 = await len(); m = t.slog.length; await click(gx + 2, gy + 23, L2.z); await click(gx + 6, gy + 23, L2.z);
    const rf = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 20000), n2 = await len();
    console.log('§LV L4 refuse ' + (rf || '(no line)').slice(0, 200) + ' rows=' + (n2 - n1));
    t.assert('L4 a wall up to Level 1 (below its base) is refused top-not-above-base, 0 rows', /reason=top-not-above-base /.test(rf || '') && n2 === n1, (rf || '').slice(0, 160));
    if (hasTop) { await pg.select('#dim-wall-top', ''); await sleep(100); }
    await pg.keyboard.press('Escape'); await toolOff();
  }

  // ═════ L5 one-row level edit ═════
  const mem = R.walls.concat([R.floor, R.roof, R.door].filter(f => f != null));
  const boxes = (ids) => pg.evaluate(a => a.map(f => window.__lv.box(f)), ids);
  const S0 = await pg.evaluate(() => window.__lv.snap()), B0 = await boxes(mem), T0 = R.top != null ? await pg.evaluate(f => window.__lv.box(f), R.top) : null;
  let S1 = null, mark5 = t.slog.length, edited = false;
  {
    await toolOn('wall');
    if (hasList && R.key != null) { await pg.select('#dim-level', String(R.key)); await sleep(150); }
    const n0 = await len(); mark5 = t.slog.length;
    const lsetShown = await hasSel('#dim-level-set'); if (!lsetShown) console.log('§LV L5 #dim-level-set not shown');
    if (lsetShown) await typeEnter('#dim-level-set', 'z=' + ZW2);
    const cl = await waitLine(/^§LEVEL commit |^§LEVEL-REFUSE /, mark5, 30000); if (cl && /commit/.test(cl)) await settle(mark5);
    const rows = await rowsFrom(n0), B1 = await boxes(mem), T1 = R.top != null ? await pg.evaluate(f => window.__lv.box(f), R.top) : null;
    S1 = await pg.evaluate(() => window.__lv.snap());
    edited = rows.length === 1 && rows[0].op_type === 'GEOM_LEVEL_SET';
    const dz = ZW2 - ZW, d = B1.map((b, i) => b && B0[i] ? [b[0] - B0[i][0], b[1] - B0[i][1], b[2] - B0[i][2], b[3] - B0[i][3], b[4] - B0[i][4], b[5] - B0[i][5]] : null);
    const okMove = d.length === mem.length && d.every(v => v && near(v[0], 0, 1e-5) && near(v[1], 0, 1e-5) && near(v[3], 0, 1e-5) && near(v[4], 0, 1e-5) && near(v[2], dz, 1e-5) && near(v[5], dz, 1e-5));
    console.log('§LV L5 ' + (cl || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rows.map(r => r.op_type)) + ' deltas=' + JSON.stringify(mem.map((f, i) => [f, d[i] && d[i].map(v => +v.toFixed(6))])) + ' | ' + (t.slog.slice(mark5).find(l => /§LEVEL fold /.test(l)) || '(no §LEVEL fold line)'));
    t.assert('L5 z=' + ZW2 + ' on L-W = exactly ONE GEOM_LEVEL_SET row', rows.length === 1 && rows[0].op_type === 'GEOM_LEVEL_SET' && String(rows[0].p.parent) === String(R.key) && rows[0].p.path === 'z' && near(rows[0].p.value, ZW2), JSON.stringify(rows.map(r => [r.op_type, r.p])));
    t.assert('L5 every L-W element (4 walls, door, floor, roof) moved by +' + dz.toFixed(1) + ' in z and 0 in plan (AABB ≤1e-5)', okMove, JSON.stringify(d.map(v => v && v.map(x => +x.toFixed(6)))));
    const ho = R.hole ? await pg.evaluate((f, h, z) => !window.__lv.solidAt(f, h[0], h[1], h[2] + z), R.south, R.hole, dz) : null;
    if (R.hole) t.assert('L5 the door\'s hole is still open at its new height (ray through the moved centre)', ho === true, 'open=' + ho);
    t.assert('L5 the wall up to L-W is now ' + (ZW2 - L2.z).toFixed(4) + ' high: zmin ' + L2.z + ' unchanged, top ' + ZW2 + ' (≤1e-5)', !!T1 && near(T1[2], L2.z, 1e-5) && near(T1[5], ZW2, 1e-5), JSON.stringify([T0, T1]));
    // the checks below judge an EDIT: with no level row written they judged nothing (INCONCLUSIVE, not passed)
    if (!edited) inc('L5 UNCHANGED / PAR', 'no GEOM_LEVEL_SET row was written: nothing to judge');
    else {
      t.assert('L5 the Level-2 wall of L2 is unchanged (per-fid record identical)', L2.wall != null && S0[String(L2.wall)] === S1[String(L2.wall)], String(L2.wall));
      const cost = t.slog.slice(mark5).find(l => /^§LEVEL commit /.test(l)); console.log('§LV COST ' + (cost || '(none)'));
      await PAR('L5 level edit', mark5);
      S1 = await pg.evaluate(() => window.__lv.snap());   // after the cold replay (identical when PAR passed)
    }
  }

  // ═════ L6 undo / redo byte-exact ═════
  if (!edited) inc('L6 UNDO / REDO', 'no level edit to undo');
  else {
    await toolOff();
    let m = await keyZY('KeyZ'); const U = await pg.evaluate(() => window.__lv.snap());
    const dU = Object.keys(Object.assign({}, S0, U)).filter(k => S0[k] !== U[k]);
    console.log('§LV L6 undo differ=' + dU.length + ' ' + JSON.stringify(dU.slice(0, 5)));
    t.assert('L6 Ctrl+Z → every fid identical to before the level edit', dU.length === 0 && Object.keys(S0).length > 0, dU.length + ' differ');
    await PAR('L6 undo', m);
    m = await keyZY('KeyY'); const Y = await pg.evaluate(() => window.__lv.snap());
    const dY = Object.keys(Object.assign({}, S1, Y)).filter(k => S1[k] !== Y[k]);
    console.log('§LV L6 redo differ=' + dY.length + ' ' + JSON.stringify(dY.slice(0, 5)));
    t.assert('L6 Ctrl+Y → every fid identical to after the level edit', dY.length === 0, dY.length + ' differ');
    await PAR('L6 redo', m);
  }

  // ═════ L7 refusals ═════
  if (!hasList) inc('L7 REFUSALS', 'no level list / level field on this page');
  else {
    await toolOn('wall');
    const tryLevel = async (name, sel, fn, re) => { const n0 = await len(), m = t.slog.length; await fn(); const l = await waitLine(/^§LEVEL-REFUSE |^§LEVEL commit |^§LEVEL new |^§PARAM-REFUSE |^§PARAM commit /, m, 20000); const n1 = await len();
      console.log('§LV L7 ' + name + ' → ' + (l || '(no line)').slice(0, 220) + ' rows=' + (n1 - n0)); t.assert('L7 refused ' + name + ', 0 rows', re.test(l || '') && n1 === n0, (l || '').slice(0, 160)); };
    const setOn = async (key, text) => { await pg.select('#dim-level', String(key)); await sleep(120); await typeEnter('#dim-level-set', text); };
    await tryLevel('value-out-of-range (z=abc on the model storey Level 2; its real move = W-OPENED-LEVEL)', null, () => setOn(L2.key, 'z=abc'), /reason=value-out-of-range /);
    await tryLevel('value-out-of-range (z=abc)', null, () => setOn(R.key, 'z=abc'), /reason=value-out-of-range /);
    await tryLevel('value-unchanged (z=' + ZW2 + ')', null, () => setOn(R.key, 'z=' + ZW2), /reason=value-unchanged /);
    await tryLevel('top-not-above-base (z=2: the wall up to L-W would be −1.1 high)', null, () => setOn(R.key, 'z=2'), /reason=top-not-above-base /);
    await tryLevel('name-taken (a new level named "Level 1")', null, async () => { await pg.select('#dim-level', 'new'); await sleep(120); await typeIn('#dim-level-name', 'Level 1'); await typeEnter('#dim-level-z', '9'); }, /reason=name-taken /);
    await toolOff();
    await tryLevel('level-bound (z=7 on an L-W wall in the dimension field)', null, async () => { await selectStill(R.walls[1]); await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type('z=7'); await pg.keyboard.press('Enter'); }, /reason=level-bound /);
    await blur(); await pg.keyboard.press('Escape');
  }

  // ═════ L8 export + re-open ═════
  {
    const m = t.slog.length;
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'), f = path.join(OUT, 'L8_levels.ifc'); fs.writeFileSync(f, bytes);
    const names = R.walls.map(x => 'Wall ' + x).concat(['Wall ' + L2.wall, 'Wall ' + R.top, 'Floor ' + R.floor, 'Roof ' + R.roof]).concat(R.door != null ? ['IfcDoor ' + R.door] : []);
    const j = py(['export', f].concat(names));
    console.log('§LV L8 file=' + f + ' bytes=' + bytes.length + ' ' + (t.slog.slice(m).find(l => /§LEVEL-IFC /.test(l)) || '(no §LEVEL-IFC line)').slice(0, 300) + ' | ifcopenshell storeys=' + JSON.stringify(j.storeys) + ' contains=' + JSON.stringify(j.contains && Object.fromEntries(Object.entries(j.contains).map(([k, v]) => [k, v.filter(n => names.includes(n))]))) + ' inBuilding=' + JSON.stringify(j.building) + (j.error ? ' ERROR ' + j.error : ''));
    const st = n => (j.storeys || []).find(s => s.name === n), s2 = st(STOREY[BLDG]), sw = st('L-W');
    t.assert('L8 the file has IfcBuildingStorey "' + STOREY[BLDG] + '" (z ' + L2.z + ', Elevation ' + (S2 && S2.elevation) + ') and "L-W" (z ' + ZW2 + ', Elevation ' + ZW2 + ') (IfcOpenShell, ≤1e-6)',
      !!s2 && !!sw && near(s2.z, L2.z) && near(s2.elevation, S2 && S2.elevation) && near(sw.z, ZW2) && near(sw.elevation, ZW2), JSON.stringify([s2, sw]));
    const inL = (n) => (j.contains || {})['L-W'] && j.contains['L-W'].includes(n), in2 = (n) => (j.contains || {})[STOREY[BLDG]] && j.contains[STOREY[BLDG]].includes(n);
    const lwNames = R.walls.map(x => 'Wall ' + x).concat(['Floor ' + R.floor, 'Roof ' + R.roof]).concat(R.door != null ? ['IfcDoor ' + R.door] : []);
    t.assert('L8 the 4 L-W walls, the floor, the roof and the door are contained in "L-W"; the Level-2 walls in "' + STOREY[BLDG] + '"; none of them in the building',
      lwNames.every(inL) && in2('Wall ' + L2.wall) && in2('Wall ' + R.top) && (j.building || []).length === 0, JSON.stringify({ missing: lwNames.filter(n => !inL(n)), l2: [in2('Wall ' + L2.wall), in2('Wall ' + R.top)], building: j.building }));
    const scr = await pg.evaluate(ids => ids.map(f => window.__lv.box(f)), R.walls.concat([L2.wall, R.top]));
    const zf = R.walls.concat([L2.wall, R.top]).map((x, i) => { const z = (j.z || {})['Wall ' + x]; return Array.isArray(z) && scr[i] ? Math.max(Math.abs(z[0] - scr[i][2]), Math.abs(z[1] - scr[i][5])) : null; });
    t.assert('L8 each drawn wall\'s world z-range in the file = the screen\'s (≤1e-4)', zf.every(v => v != null && v <= 1e-4), JSON.stringify(zf));
    // a FRESH page, real Open ▸ local file
    const br = pg.browser(), p2 = await br.newPage(); await p2.setViewport({ width: 1280, height: 860 });
    const e2s = []; p2.on('pageerror', e => e2s.push(String(e).slice(0, 200)));
    await p2.goto(pg.url().replace(/\?.*$/, ''), { waitUntil: 'load', timeout: 60000 });
    await p2.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }).catch(() => {});
    await p2.click('#b-open'); await p2.waitForSelector('#m-open-panel .mo-row[data-key="__local"]', { visible: true, timeout: 20000 });
    const [fc] = await Promise.all([p2.waitForFileChooser({ timeout: 20000 }), p2.click('#m-open-panel .mo-row[data-key="__local"]')]); await fc.accept([f]);
    await p2.waitForFunction('!!window.__dwBuf', { timeout: 300000, polling: 500 }).catch(() => {}); await sleep(3000);
    const dbb = await p2.evaluate(() => window.__dwBuf ? btoa(Array.from(new Uint8Array(window.__dwBuf), c => String.fromCharCode(c)).join('')) : null);
    await p2.close();
    if (!dbb) inc('L8 RE-OPEN', 'the fresh page did not open the file; errors=' + JSON.stringify(e2s.slice(0, 2)));
    else {
      const SQL = await initSqlJs(), db = new SQL.Database(Buffer.from(dbb, 'base64')), q = s => { const r2 = db.exec(s); return r2.length ? r2[0].values : []; };
      const se = q('SELECT name, placement_z_m, elevation_attr_m FROM storey_elevation'), ms = new Map(q('SELECT element_name, storey FROM elements_meta').map(v => [v[0], v[1]]));
      db.close();
      const zOf = n => { const r = se.find(v => v[0] === n); return r ? r[1] : null; };
      console.log('§LV L8 re-opened storey_elevation=' + JSON.stringify(se) + ' storeyOf=' + JSON.stringify(names.map(n => [n, ms.get(n)])));
      t.assert('L8 RE-OPEN our extractor reads both storeys at their z (' + STOREY[BLDG] + ' ' + L2.z + ', L-W ' + ZW2 + '; ≤1e-6) and names the level of every drawn element',
        near(zOf(STOREY[BLDG]), L2.z) && near(zOf('L-W'), ZW2) && lwNames.every(n => ms.get(n) === 'L-W') && ms.get('Wall ' + L2.wall) === STOREY[BLDG], JSON.stringify({ se, lw: lwNames.map(n => ms.get(n)) }));
    }
  }
}, { protocolTimeout: 600000 });
