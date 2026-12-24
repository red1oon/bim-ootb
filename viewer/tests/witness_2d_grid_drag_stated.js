#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-2D-GRID-DRAG-STATED (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D). READ THE LOG after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: when a file STATES its grid (ifc_grid_axis), does dragging a stated line still change the 2D plan and the model, as the same drag does on an inferred line?
//   The drag is the browser's own mouse in the real Viewer page (software rendering): press on the line, hold past the long press, move, release. Undo is Ctrl+Z. Reload is the page's own reload.
//   Which elements a drag moves is grid_drag.js cascadeElements: the classes of grid_rules.json `clearance` in the two bays beside the line. Walls, columns, beams and slabs are not among them, on any route.
// MODELS  A (no GD_DB): the repo's IFC/Duplex_ARC.ifc through the shipped import route. It states no grid, so it is run twice: BASE as it is (inferred lines), then with ifc_grid_axis filled with exactly the lines BASE
//   inferred: the outcome must be the same.   B (GD_DB=<viewer db>): its own stated lines; the elements expected are what the owner function computes on the untouched DB.
// N = the axis-aligned stated lines dragged one at a time by 0.5 m towards the wider bay, each undone before the next (GD_MAX lines at most, default all).
//   GD1 the drawn line and both bubbles moved by the landed amount (1 mm; landed within one snap, 0.05 m, of the 0.5 asked), no other line moved   GD2 the elements moved in the DB, set and place, equal BASE's (1 mm)
//   GD3 each of them is DRAWN moved by the same amount (1 mm), whatever kind of mesh draws it, and nothing else is   GD4 the figures beside the line changed by the landed amount (1 mm), the others did not
//   GD5 the plan is left finished, as the next camera change would leave it: same figures shown, same size, same ink; and the footprints it draws of moved elements stand at the new place   GD6 undo puts line, figures, DB and drawing back
//   GD7 the place where a stated line stands is inside its own allowed range, so a press alone never makes it jump (every stated line, pure)
//   GD8 two drags, then one Ctrl+Z: only the second goes back; the next Ctrl+Z puts the first back
// REPORTED, not judged: reload 1, 2, 3 (where the line stands, where the elements stand); a drag of a skew stated line.
// NO-OP: model A drags that moved 0 elements = FAIL. VACUOUS (exit 2): no stated axis-aligned line; on model B no element of a movable class = GD2, GD3 VACUOUS, said. INCONCLUSIVE (exit 2): model, browser or import library absent.
// Breaks (MUST exit 1): GD_BREAK=cascade (class list emptied: GD2) · scene (drawn elements not moved: GD3) · figures (chains not rebuilt: GD4) · undo (undo does nothing: GD6).
// Run: NODE_PATH=<bim-ootb>/node_modules[:<web-ifc's>] [GD_DB=..] [GD_ROOT=<another tree: the BEFORE column>] node viewer/tests/witness_2d_grid_drag_stated.js
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const HERE = path.join(__dirname, '..', '..'), ROOT = process.env.GD_ROOT || HERE, DBF = process.env.GD_DB || '', BREAK = process.env.GD_BREAK || '', MAX = +(process.env.GD_MAX || 1e9), MM = 0.001, STEP = 0.5;
const { Witness } = require(path.join(HERE, 'witness_kit', 'contract.js')), { serveBuilding } = require(path.join(HERE, 'witness_kit', 'serve.js'));
const say = s => console.log(s), stop = (v, why) => { say('§W_GD_VERDICT ' + v + ' ' + why); process.exit(2); };
const need = n => { for (const f of [() => require(n), () => require(path.join(os.homedir(), 'bim-compiler', 'node_modules', n)), () => require(path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', n))]) try { return f(); } catch (e) { /* next place */ } return null; };

/** IFC -> the DB the Viewer's own import makes (import_worker.js + import_db_builder.js). */
function importIfc(SQL, W, wasmDir, file) {
  const V = path.join(HERE, 'viewer'), bytes = fs.readFileSync(file), quiet = { log() {}, warn() {}, error() {} }, base = () => ({ URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, Int8Array, Int16Array, ArrayBuffer, Map, Set, Object, Array, String, Number, parseInt, parseFloat, isNaN, isFinite, Promise, performance });
  const init = W.IfcAPI.prototype.Init; W.IfcAPI.prototype.Init = function () { this.SetWasmPath(wasmDir + '/', true); return init.call(this); };
  return new Promise((res, rej) => {
    const self = { IfcDeclaredStoreys: require(path.join(V, 'ifc_declared_storeys.js')), GeorefFrame: require(path.join(HERE, 'common', 'georef_frame.js')), IfcGridRead: require(path.join(HERE, 'common', 'ifc_grid_read.js')) }, c = Object.assign(base(), { self, WebIFC: W, console: quiet, importScripts() {} });
    self.postMessage = m => { if (m.type === 'error') return rej(new Error(m.message)); if (m.type !== 'done') return; const c2 = Object.assign(base(), { console: quiet }); vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(V, 'import_db_builder.js'), 'utf8'), c2); res(Buffer.from(c2.buildImportDBs(SQL, m).extractedDb)); };
    vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(V, 'import_worker.js'), 'utf8'), c);
    self.onmessage({ data: { arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), filename: path.basename(file) } });
  });
}

// ── in the page: everything read from the scene, the canvases and the open DB ──
function readAll() {
  const A = window.APP, st = A._gridOverlayState, o = A.three2ifc(0, 0, 0), ifc = v => [v.x + o.ix, o.iy - v.z], up = x => { for (; x; x = x.parent) if (x.visible === false) return false; return true; }, out = { lines: {}, bub: {}, figs: [], db: {}, scene: {}, feet: {}, kinds: {} };
  st.gridGroup.children.forEach(q => { const u = q.userData;
    if (u.isDimChain && q.isSprite) { const t = (q.material.map.image.__texts || []).slice(-1)[0], p = ifc(q.position); out.figs.push({ t: +t, x: p[0], y: p[1], v: up(q), s: q.scale.x, ink: !q.material.fog && !q.material.toneMapped }); }
    else if (u.gridLabel && u.gridAxis !== 'Z' && q.isLine) { const a = q.geometry.attributes.position; out.lines[u.gridLabel] = [ifc({ x: a.getX(0), z: a.getZ(0) }), ifc({ x: a.getX(1), z: a.getZ(1) })]; }
    else if (u.gridLabel && q.isSprite) (out.bub[u.gridLabel] = out.bub[u.gridLabel] || []).push(ifc(q.position)); });
  A.db.exec('SELECT guid, center_x, center_y FROM element_transforms')[0].values.forEach(r => { out.db[r[0]] = [r[1], r[2]]; });
  const M = new THREE.Matrix4(), put = (g, k, m) => { const e = m.elements; if (e[0] === 0 && e[5] === 0 && e[10] === 0) return; (out.scene[g] = out.scene[g] || []).push([e[12], -e[14]]); out.kinds[g] = k; };
  A.scene.traverse(q => { if (q.isBatchedMesh) { (A._batchMeta[q.id] || []).forEach(m => { q.getMatrixAt(m.slotId, M); put(m.guid, 'batched', M); }); } else if (q.isInstancedMesh) { (A._instanceMeta[q.id] || []).forEach((m, i) => { q.getMatrixAt(m.instanceIndex == null ? i : m.instanceIndex, M); put(m.guid, 'instanced', M); }); } else if (q.isMesh && q.userData.guid && A.guidMap[q.id] === q.userData.guid) { q.updateMatrix(); put(q.userData.guid, 'single', q.matrix); } });
  const cg = window.GridContours.activeGroup(); (cg ? cg.children : []).forEach(q => { const g = q.userData.guid; if (!g || !q.userData.isFurniture || !q.geometry) return; q.geometry.computeBoundingBox(); const b = q.geometry.boundingBox, c = ifc({ x: (b.min.x + b.max.x) / 2 + q.position.x, z: (b.min.z + b.max.z) / 2 + q.position.z }); (out.feet[g] = out.feet[g] || []).push(c); });
  return out;
}
/** Where on the screen a line can be pressed: on the canvas itself, no other grid line within reach of the pick; and where `by` metres across it lies. */
function grabAt([label, by]) {
  const A = window.APP, st = A._gridOverlayState, L = st.lineMeshes[label], cv = A.renderer.domElement, R = cv.getBoundingClientRect(), px = v => { const p = v.clone().project(A.camera); return [R.left + (p.x + 1) / 2 * R.width, R.top + (1 - p.y) / 2 * R.height]; };
  const others = Object.keys(st.lineMeshes).filter(k => k !== label && st.lineMeshes[k].line.userData.gridAxis !== 'Z' && st.lineMeshes[k].line.visible).map(k => st.lineMeshes[k]), d = L.v1.clone().sub(L.v0).normalize(); let best = null;
  for (let i = 1; i < 60; i++) { const w = L.v0.clone().lerp(L.v1, i / 60), p = px(w); if (p[0] < 4 || p[1] < 4 || p[0] > innerWidth - 4 || p[1] > innerHeight - 4 || document.elementFromPoint(p[0], p[1]) !== cv) continue;
    let m = 1e9; others.forEach(o => { const ab = o.v1.clone().sub(o.v0), t = Math.max(0, Math.min(1, w.clone().sub(o.v0).dot(ab) / ab.lengthSq())); m = Math.min(m, w.distanceTo(o.v0.clone().addScaledVector(ab, t))); });
    if (!best || m > best.m) best = { m, w, p }; }
  if (!best || best.m < 0.55 || !L.line.visible) return null;
  const ax = L.line.userData.gridAxis, to = best.w.clone(); if (ax === 'X') to.x += by; else if (ax === 'Y') to.z -= by; else to.add(new THREE.Vector3(d.z, 0, -d.x).multiplyScalar(by));
  return { from: best.p, to: px(to) };
}
const HOOK = 'function(){var P=CanvasRenderingContext2D.prototype,f=P.fillText;P.fillText=function(t){(this.canvas.__texts=this.canvas.__texts||[]).push(String(t));return f.apply(this,arguments);};}';
const BREAKS = { cascade: () => GridDrag.loadRules(Object.assign({}, GridDrag.rules(), { clearance: [] })), figures: () => { DimChains.build = function () {}; }, undo: () => { document.addEventListener('keydown', e => { if (e.ctrlKey) e.stopImmediatePropagation(); }, true); window.addEventListener('keydown', e => { if (e.ctrlKey) e.stopImmediatePropagation(); }, true); }, scene: () => { THREE.BatchedMesh.prototype.setMatrixAt = THREE.InstancedMesh.prototype.setMatrixAt = function () { return this; }; } };

async function open(PW, root, dbPath) {
  const LOG = [], srv = await serveBuilding(dbPath, { root, log: () => {} });
  const br = await PW.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await br.newContext({ serviceWorkers: 'block', viewport: { width: 1400, height: 900 } })).newPage();
  pg.on('console', m => LOG.push(m.text())); pg.on('pageerror', e => LOG.push('ERR ' + e.message)); await pg.addInitScript('(' + HOOK + ')()');
  const ready = async () => { await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false && window.ModelViews && window.GridContours && window.GridDrag && GridDrag.rules(), null, { timeout: 600000 }); await pg.waitForTimeout(3000); };
  const twoD = async () => { const n = LOG.length; await pg.evaluate(() => window.open2DPlans()); for (const t = Date.now(); !LOG.slice(n).some(l => /§M2D_FLOORS ask=/.test(l)) && Date.now() - t < 60e3;) await pg.waitForTimeout(500);
    const id = await pg.evaluate(() => { const r = ModelViews.readRows(APP.db).filter(r => r.source === 'computed' && r.kind === 'plan' && r.cut_z != null), n = r.map(x => APP.db.exec('SELECT COUNT(*) FROM elements_meta WHERE storey = ?', [x.storey])[0].values[0][0]); return r.length ? r[n.indexOf(Math.max.apply(null, n))].view_id : null; });
    await pg.evaluate(i => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).find(b => b.getAttribute('data-view') === i).dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), id);
    for (const t = Date.now(), k = fs.existsSync(path.join(ROOT, 'common', 'plan_outline.js')) ? '§PLAN_OUTLINE_DRAWN' : '§GRID_VIEW contours=section'; !LOG.slice(n).some(l => l.includes(k)) && Date.now() - t < 600e3;) await pg.waitForTimeout(300); await pg.waitForTimeout(500); };
  await pg.goto(srv.page('viewer/viewer.html')); await ready(); await twoD();
  const read = async () => JSON.parse(await pg.evaluate('JSON.stringify((' + readAll + ')())'));
  const drag = async (label, by) => { const n = LOG.length, g = await pg.evaluate(grabAt, [label, by]); if (!g) return { hidden: true };
    await pg.mouse.move(g.from[0], g.from[1]); await pg.mouse.down(); await pg.waitForTimeout(550); await pg.mouse.move((g.from[0] + g.to[0]) / 2, (g.from[1] + g.to[1]) / 2); await pg.mouse.move(g.to[0], g.to[1]); const said = await pg.evaluate(() => APP.status.textContent); await pg.mouse.up(); await pg.waitForTimeout(150);
    const l = LOG.slice(n).filter(x => /§GRID_DRAG label=/.test(x)).pop(), m = l && /label=(\S+) axis=(\S+) oldPos=(\S+) newPos=(\S+) delta=(\S+) cascaded=(\d+)/.exec(l); return { log: l || null, label: m && m[1], delta: m ? +m[5] : 0, moved: m ? +m[6] : 0, said, status: await pg.evaluate(() => APP.status.textContent), why: m ? '' : LOG.slice(n).filter(x => /GridDrag|GRID_DRAG/.test(x)).map(x => x.replace(/^\[GridDrag\] /, '').replace(/label=\S+/, '')).slice(-2).join(' / ') || 'the page logged no drag', sceneLog: (LOG.slice(n).filter(x => /§DRAG_SCENE_MOVE/.test(x)).pop() || '').replace(/^\[GridDrag\] /, '') }; };
  return { pg, LOG, read, drag, undo: async () => { await pg.keyboard.press('Control+z'); await pg.waitForTimeout(250); }, reload: async () => { await pg.reload(); await ready(); await twoD(); }, lines: () => pg.evaluate(() => { const g = APP._gridOverlayState.gridData, f = (a, x) => a.map(l => ({ label: l.label, axis: x, pos: l.position, family: l.family })); return { all: f(g.xLines, 'X').concat(f(g.yLines, 'Y')), skew: (g.stated || []).filter(l => !GridAxes.axisOf(l)).map(l => l.key), stated: (g.stated || []).length, env: APP._gridOverlayState.envCache }; }), close: async () => { await br.close(); srv.close(); } };
}
const near = (a, b, t) => Math.abs(a - b) <= (t || MM), shift = (P, Q) => { const r = {}; Object.keys(P).forEach(k => { const a = P[k], b = Q[k]; if (!b) { r[k] = null; return; } const d = Array.isArray(a[0]) ? a.map((p, i) => b[i] ? [b[i][0] - p[0], b[i][1] - p[1]] : [NaN, NaN]) : [[b[0] - a[0], b[1] - a[1]]]; if (d.some(v => !(near(v[0], 0) && near(v[1], 0)))) r[k] = d; }); return r; };
const figKey = f => f.map(x => [x.t, x.x.toFixed(2), x.y.toFixed(2)].join('|')).sort().join(';');

/** Drag every line once, undo it, and note what changed. */
async function runAll(S, tag) {
  const G = await S.lines(), rows = []; let first = await S.read();
  for (const l of G.all.slice(0, MAX)) {
    const fam = G.all.filter(x => x.axis === l.axis && x.family === l.family), i = fam.indexOf(l), lo = i > 0 ? l.pos - fam[i - 1].pos : 0, hi = i < fam.length - 1 ? fam[i + 1].pos - l.pos : 0, by = hi >= lo ? STEP : -STEP, k = l.axis === 'X' ? 0 : 1, r = { line: l.label, axis: l.axis, by };
    const d = await S.drag(l.label, by); if (d.hidden) { r.unreachable = true; rows.push(r); say('§W_GD ' + tag + ' line ' + rows.length + ' cannot be pressed: this plan does not show it, or other lines lie within the pick distance all along it'); continue; }
    const after = await S.read(); await S.pg.evaluate(() => APP.controls.dispatchEvent({ type: 'change' })); const settled = await S.read();
    await S.undo(); const back = await S.read(), D = d.delta, along = v => near(v[k], D) && near(v[1 - k], 0);
    const ls = shift(first.lines, after.lines), bs = shift(first.bub, after.bub), db = shift(first.db, after.db), sc = shift(first.scene, after.scene), ft = shift(first.feet, after.feet);
    r.delta = D; r.picked = d.label === l.label; r.gd1 = r.picked && Math.abs(D - by) <= 0.05 + MM && Object.keys(ls).join() === l.label && ls[l.label].every(along) && Object.keys(bs).join() === l.label && bs[l.label].every(along);
    r.db = {}; Object.keys(db).forEach(g => { r.db[g] = [after.db[g][0], after.db[g][1]]; }); r.moved = Object.keys(db).length;
    r.drawnOk = Object.keys(db).filter(g => sc[g] && sc[g].every(v => near(v[0], db[g][0][0]) && near(v[1], db[g][0][1]))).length; r.drawnExtra = Object.keys(sc).filter(g => !db[g]).length; r.kinds = Object.keys(db).reduce((o, g) => { const q = first.kinds[g] || 'not drawn'; o[q] = (o[q] || 0) + 1; return o; }, {});
    const fa = after.figs.map(f => f.t), chg = first.figs.map((f, j) => fa[j] - f.t).filter(v => v !== 0); r.figs = first.figs.length; r.figChanged = chg.length; r.gd4 = after.figs.length === first.figs.length && chg.length > 0 && chg.every(v => Math.abs(Math.abs(v) - Math.abs(D) * 1000) <= 1);
    const look = f => f.map(x => [x.t, x.v, x.s.toFixed(3), x.ink].join('|')).join(';'); r.gd5 = look(after.figs) === look(settled.figs); r.unsettled = after.figs.filter((f, j) => !settled.figs[j] || f.v !== settled.figs[j].v || f.s.toFixed(3) !== settled.figs[j].s.toFixed(3) || f.ink !== settled.figs[j].ink).length;
    const drawnFeet = Object.keys(db).filter(g => first.feet[g]); r.feet = drawnFeet.length; r.feetOk = drawnFeet.filter(g => ft[g] && ft[g].every(v => near(v[0], db[g][0][0]) && near(v[1], db[g][0][1]))).length;
    r.left = { lines: Object.keys(shift(first.lines, back.lines)).length, db: Object.keys(shift(first.db, back.db)).length, scene: Object.keys(shift(first.scene, back.scene)).length, feet: Object.keys(shift(first.feet, back.feet)).length, figs: figKey(first.figs) === figKey(back.figs) ? 0 : 1 }; r.gd6 = !Object.values(r.left).some(Boolean);
    rows.push(r); say('§W_GD ' + tag + ' line ' + rows.length + ' ' + l.axis + ' asked=' + by + ' landed=' + D + ' picked_it=' + r.picked + ' line_and_bubbles=' + r.gd1 + ' db_moved=' + r.moved + ' drawn_moved=' + r.drawnOk + ' drawn_only=' + r.drawnExtra + ' by_mesh=' + JSON.stringify(r.kinds) + ' figures_changed=' + r.figChanged + '/' + r.figs + ' right=' + r.gd4 + ' unsettled_figures=' + r.unsettled + ' footprints=' + r.feetOk + '/' + r.feet + ' left_after_undo=' + JSON.stringify(r.left) + ' | ' + (d.why || d.sceneLog));
    first = back;
  }
  return { G, rows };
}

async function main() {
  const pw = need('playwright'), sq = need('sql.js'), wi = need('web-ifc'); if (!pw || !sq) stop('INCONCLUSIVE', 'playwright or sql.js absent: nothing was judged'); if (DBF && !fs.existsSync(DBF)) stop('INCONCLUSIVE', 'GD_DB absent: nothing was judged');
  const SQL = await sq(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wgd_')), clean = () => fs.rmSync(tmp, { recursive: true, force: true }); process.on('exit', clean);
  let file = DBF, base = null;
  if (!DBF) {
    if (!wi) stop('INCONCLUSIVE', 'web-ifc absent: the public model cannot be opened');
    const wasm = path.dirname([require.resolve.paths('web-ifc').concat(path.join(os.homedir(), 'bim-compiler', 'node_modules')).map(p => path.join(p, 'web-ifc', 'web-ifc-node.wasm')).find(f => fs.existsSync(f))][0]);
    const bytes = await importIfc(SQL, wi, wasm, path.join(HERE, 'IFC', 'Duplex_ARC.ifc')); file = path.join(tmp, 'a.db'); fs.writeFileSync(file, bytes);
    const S0 = await open(pw.chromium, ROOT, file); base = await runAll(S0, 'BASE(inferred)'); await S0.close();
    const db = new SQL.Database(bytes), e = base.G.env, st = db.exec('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL')[0].values.map(r => r[0]);
    db.run('CREATE TABLE IF NOT EXISTS ifc_grid_axis (grid_guid TEXT, grid_name TEXT, storey TEXT, tag TEXT, x0 REAL, y0 REAL, x1 REAL, y1 REAL, axis_set TEXT)'); st.forEach(s => base.G.all.forEach(l => db.run('INSERT INTO ifc_grid_axis (grid_guid, grid_name, storey, tag, x0, y0, x1, y1, axis_set) VALUES (?,?,?,?,?,?,?,?,?)', ['w', 'w', s, l.label].concat(l.axis === 'X' ? [l.pos, e.yMin - 2, l.pos, e.yMax + 2, 'U'] : [e.xMin - 2, l.pos, e.xMax + 2, l.pos, 'V']))));
    fs.writeFileSync(file, Buffer.from(db.export())); db.close();
  }
  const S = await open(pw.chromium, ROOT, file), G = await S.lines(); say('§W_GD open root=' + (ROOT === HERE ? 'this tree' : 'GD_ROOT (another version)') + ' model=' + (DBF ? 'B' : 'A') + ' break=' + (BREAK || 'none') + ' ' + (S.LOG.find(l => /§GRID_DETECT source/.test(l)) || '§GRID_DETECT (this tree does not read a stated grid)').replace(/^\[\w+\] /, '') + ' axis_lines=' + G.all.length + ' skew=' + G.skew.length);
  if (!G.all.length || (ROOT === HERE && !G.stated)) { await S.close(); stop('VACUOUS', 'no stated axis-aligned line'); }
  const jumps = await S.pg.evaluate(all => { const R = GridDrag.rules().grid_move, e = APP._gridOverlayState.envCache; return all.map(l => { const p = all.filter(x => x.axis === l.axis && x.family === l.family).map(x => x.pos); return Math.abs(GridDrag.clamp(l.pos, p.indexOf(l.pos), p, l.axis, e, R, l.pos) - l.pos); }).filter(d => d > 0.001); }, G.all);
  const canMove = await S.pg.evaluate(() => { const c = GridDrag.rules().clearance.map(r => r.class); return APP.db.exec('SELECT COUNT(*) FROM elements_meta WHERE ifc_class IN (' + c.map(() => '?').join(',') + ')', c)[0].values[0][0]; });
  const oracle = base ? base.rows : null; if (BREAK) await S.pg.evaluate(BREAKS[BREAK]);
  const { rows } = await runAll(S, 'STATED'), done = rows.filter(r => !r.unreachable);
  // GD8
  const two = done.filter(r => r.picked && Math.abs(r.delta) > MM).slice(0, 2); let gd8 = null;
  if (two.length === 2) { const a = await S.read(); await S.drag(two[0].line, two[0].by); const b = await S.read(); await S.drag(two[1].line, two[1].by); const c = await S.read(); await S.undo(); const d = await S.read(); await S.undo(); const e = await S.read(), off = (p, q) => ['lines', 'db', 'scene'].reduce((n, k) => n + Object.keys(shift(p[k], q[k])).length, 0);
    gd8 = { drags: off(a, b) > 0 && off(b, c) > 0, one: off(b, d), two: off(a, e) }; say('§W_GD GD8 two drags: after one Ctrl+Z ' + gd8.one + ' things differ from the state after the first drag (' + off(a, d) + ' from the start); after the second Ctrl+Z ' + gd8.two + ' differ from the start'); }
  // reported: the skew line, then three reloads
  if (G.skew.length) { let tried = null; for (const k of G.skew) { const a = await S.read(), n = S.LOG.length; await S.pg.evaluate(() => { APP.status.textContent = ''; }); const d = await S.drag(k, STEP); if (d.hidden) continue; const b = await S.read(); tried = { d, moved: Object.keys(shift(a.lines, b.lines)).length + Object.keys(shift(a.db, b.db)).length, log: S.LOG.slice(n).filter(l => /GridDrag/.test(l)).length }; break; } say('§W_GD REPORT skew line: ' + (tried ? 'things moved=' + tried.moved + ' log lines=' + tried.log + ' the user reads: ' + (tried.d.said || tried.d.status ? 'a message' : 'nothing') : 'none could be pressed')); }
  const pick = rows.filter(r => !r.unreachable).sort((a, b) => b.moved - a.moved)[0];
  if (pick && !BREAK) { const a = await S.read(), k = pick.axis === 'X' ? 0 : 1, d = await S.drag(pick.line, pick.by), b = await S.read(), gone = shift(a.db, b.db); await S.pg.waitForTimeout(4000);
    for (let i = 1; i <= 3; i++) { await S.reload(); const c = await S.read(), L = c.lines[pick.line], still = Object.keys(gone).filter(g => near(c.db[g][0], b.db[g][0]) && near(c.db[g][1], b.db[g][1])).length; say('§W_GD REPORT reload ' + i + ': moved by ' + d.delta + ' before; the line stands ' + (L ? (L[0][k] - a.lines[pick.line][0][k]).toFixed(3) : 'NOT DRAWN') + ' from its first place; elements still at the moved place ' + still + ' of ' + Object.keys(gone).length); await S.pg.waitForTimeout(4000); } }
  await S.close();
  const sum = f => rows.reduce((n, r) => n + (r[f] || 0), 0), total = sum('moved');
  done.forEach((r, i) => { const o = oracle ? oracle[rows.indexOf(r)] : null, a = Object.keys(r.db), b = o ? Object.keys(o.db || {}) : null; r.gd2 = o ? a.length === b.length && a.every(g => o.db[g] && near(o.db[g][0], r.db[g][0]) && near(o.db[g][1], r.db[g][1])) : true; r.gd3 = r.drawnOk === r.moved && r.drawnExtra === 0; r.feetAll = r.feetOk === r.feet; });
  const of = k => done.filter(r => r[k]).length + ' of ' + done.length;
  say('§W_GD COUNT lines=' + rows.length + ' pressed=' + done.length + ' GD1=' + of('gd1') + ' GD2=' + (oracle ? of('gd2') + ' lines, elements ' + total + ' (BASE ' + oracle.reduce((n, r) => n + (r.moved || 0), 0) + ')' : 'elements ' + total + ' of ' + canMove + ' of a movable class') + ' GD3=' + sum('drawnOk') + ' of ' + total + ' elements GD4=' + of('gd4') + ' GD5=' + of('gd5') + ' lines, footprints ' + sum('feetOk') + ' of ' + sum('feet') + ' GD6=' + of('gd6') + ' GD7=' + (G.all.length - jumps.length) + ' of ' + G.all.length + (jumps.length ? ' (jumps up to ' + Math.max(...jumps).toFixed(3) + ' m)' : ''));
  if (!done.length) stop('VACUOUS', 'no stated line could be pressed');
  const vac = !canMove; if (vac) say('§W_GD VACUOUS GD2 GD3: this model holds no element of a class a grid drag moves; nothing of the model can follow a line here');
  const every = k => R => R.every(r => r[k]), W = Witness('2D_GRID_DRAG_STATED').population(() => done).schema({ type: 'object', required: ['line', 'delta', 'moved'], properties: { line: { type: 'string' }, delta: { type: 'number' }, moved: { type: 'integer' } } })
    .invariant('GD1 line and bubbles follow the pointer', every('gd1')).invariant('GD4 figures beside the line', every('gd4')).invariant('GD5 the plan is left finished', R => R.every(r => r.gd5 && r.feetAll)).invariant('GD6 undo', every('gd6')).invariant('GD7 no line jumps', () => !jumps.length).invariant('GD8 one Ctrl+Z, one drag', () => !!gd8 && gd8.drags && !gd8.one && !gd8.two);
  if (!vac) W.invariant('GD2 elements in the DB as on the inferred route, and not a no-op', R => R.every(r => r.gd2) && R.some(r => r.moved > 0)).invariant('GD3 elements drawn at their new place', every('gd3'));
  const r = W.redControl(R => R.map(x => Object.assign(x, { gd1: false }))).run(say);
  say('§W_GD_VERDICT ' + (r.fail ? 'FAIL' : 'PASS') + ' engine=page model=' + (DBF ? 'B' : 'A') + ' lines=' + done.length + '/' + rows.length + ' elements=' + total + ' judged=' + r.ran + ' fail=' + r.fail + (vac ? ' (GD2 GD3 vacuous)' : '')); process.exit(r.fail ? 1 : 0);
}
if (require.main === module) main().catch(e => { say('§W_GD_VERDICT FAIL error ' + (e && e.stack || e)); process.exit(1); });
else module.exports = { need, importIfc, open, shift, grabAt };   // witness_grid_move_today.js drives the same page the same way
