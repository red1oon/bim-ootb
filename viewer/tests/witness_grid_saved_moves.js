#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-GRID-SAVED-MOVES (prompts/SPEC_MOVE_GRID.md §11). READ THE LOG after every run; the exit code is not evidence.
// PROVES: viewer/grid_overlay.js the step back and forth over a saved grid move, viewer/universal_history.js the timeline's call of it
// ISSUE THIS PROVES OR DISPROVES: the Viewer's hidden grid drag is removed; is a grid move somebody SAVED with it lost, or no longer undoable? And is the drag really gone?
//   The real Viewer page (software rendering), IFC/Duplex_ARC.ifc through the shipped import route. Undo and redo are Ctrl+Z / Ctrl+Y; "saved" is the page's own copy, read back by its own reload.
//   SM_OLD_ROOT=<a tree that still has viewer/grid_drag.js>: the move is made by THAT program with the real mouse, and opened by this one at the same address in the same browser. Without it the same rows are written as it wrote them.
//   M1 press, hold past the old half second, drag, release on a line: no line, element, figure or GRID_MOVE row changes   M2 the saved move opens where it was left: line, elements in the DB, elements drawn (1 mm)
//   M3 Ctrl+Z puts line, figures, DB and drawing back; Ctrl+Y returns them   M4 the same with the plans CLOSED, and the plans then open right   M5 the rules are shared, and the lines found are the same as in SM_OLD_ROOT (reported when absent)
// NO-OP: a saved move of 0 elements, or a line that did not move = FAIL. INCONCLUSIVE (exit 2): browser or import library absent, or no line could be pressed.
// Breaks (MUST exit 1): SM_BREAK=replay (the step does nothing: M3 M4).
// SM_THIS_ROOT=<another tree>: judge that program instead (the BEFORE column; M1 fails there, the drag is alive).
// SM_ONLY=saved: M2 to M4 alone, for a quick look while working (the verdict says PARTIAL).
// Run: NODE_PATH=<bim-ootb>/node_modules[:<web-ifc's>] [SM_OLD_ROOT=..] node viewer/tests/witness_grid_saved_moves.js
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const HERE = path.join(__dirname, '..', '..'), THIS = process.env.SM_THIS_ROOT || HERE, OLD = process.env.SM_OLD_ROOT || '', BREAK = process.env.SM_BREAK || '', ONLY = process.env.SM_ONLY === 'saved', MM = 0.001, STEP = 0.5;
const { serveBuilding } = require(path.join(HERE, 'witness_kit', 'serve.js'));
const T0 = Date.now(), say = s => console.log(s), stop = (v, why) => { say('§W_SM_VERDICT ' + v + ' ' + why); process.exit(2); };
const need = n => { for (const f of [() => require(n), () => require(path.join(os.homedir(), 'bim-compiler', 'node_modules', n)), () => require(path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', n))]) try { return f(); } catch (e) { /* next place */ } return null; };

/** IFC -> the DB the Viewer's own import makes (import_worker.js + import_db_builder.js). */
function importIfc(SQL, W, wasmDir, file) {
  const V = path.join(HERE, 'viewer'), bytes = fs.readFileSync(file), quiet = { log() {}, warn() {}, error() {} }, base = () => ({ URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, Int8Array, Int16Array, ArrayBuffer, Map, Set, Object, Array, String, Number, parseInt, parseFloat, isNaN, isFinite, Promise, performance });
  const init = W.IfcAPI.prototype.Init; W.IfcAPI.prototype.Init = function () { this.SetWasmPath(wasmDir + '/', true); return init.call(this); };
  return new Promise((res, rej) => {
    const self = { IfcDeclaredStoreys: require(path.join(V, 'ifc_declared_storeys.js')), IfcStoreyOf: require(path.join(HERE, 'common', 'ifc_storey_of.js')), GeorefFrame: require(path.join(HERE, 'common', 'georef_frame.js')), IfcGridRead: require(path.join(HERE, 'common', 'ifc_grid_read.js')) }, c = Object.assign(base(), { self, WebIFC: W, console: quiet, importScripts() {} });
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
  const M = new THREE.Matrix4(), put = (g, k, m) => { const e = m.elements; if (e[0] === 0 && e[5] === 0 && e[10] === 0) return; (out.scene[g] = out.scene[g] || []).push([e[12] + o.ix, o.iy - e[14]]); out.kinds[g] = k; };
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
const near = (a, b, t) => Math.abs(a - b) <= (t || MM), shift = (P, Q) => { const r = {}; Object.keys(P).forEach(k => { const a = P[k], b = Q[k]; if (!b) { r[k] = null; return; } const d = Array.isArray(a[0]) ? a.map((p, i) => b[i] ? [b[i][0] - p[0], b[i][1] - p[1]] : [NaN, NaN]) : [[b[0] - a[0], b[1] - a[1]]]; if (d.some(v => !(near(v[0], 0) && near(v[1], 0)))) r[k] = d; }); return r; };
const figKey = f => f.map(x => [x.t, x.x.toFixed(2), x.y.toFixed(2)].join('|')).sort().join(';');

/** Open the building with the program at `root`, in the SAME tab when one is given: the timeline belongs to the tab (sessionStorage). */
async function open(ctx, root, dbPath, port, tab) {
  const LOG = [], srv = await serveBuilding(dbPath, { root, port, log: () => {} }), pg = tab || await ctx.newPage(); if (tab) { tab.removeAllListeners('console'); tab.removeAllListeners('pageerror'); }
  pg.on('console', m => LOG.push(m.text())); pg.on('pageerror', e => LOG.push('ERR ' + e.message)); if (!tab) await pg.addInitScript('(' + HOOK + ')()');
  const ready = async () => { await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false && window.ModelViews && window.GridContours && window._gridRules, null, { timeout: 600000 }); await pg.waitForTimeout(3000); };
  const twoD = async () => { const n = LOG.length; await pg.evaluate(() => window.open2DPlans()); for (const t = Date.now(); !LOG.slice(n).some(l => /§M2D_FLOORS ask=/.test(l)) && Date.now() - t < 60e3;) await pg.waitForTimeout(500);
    const id = await pg.evaluate(() => { const r = ModelViews.readRows(APP.db).filter(r => r.source === 'computed' && r.kind === 'plan' && r.cut_z != null), n = r.map(x => APP.db.exec('SELECT COUNT(*) FROM elements_meta WHERE storey = ?', [x.storey])[0].values[0][0]); return r.length ? r[n.indexOf(Math.max.apply(null, n))].view_id : null; });
    await pg.evaluate(i => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).find(b => b.getAttribute('data-view') === i).dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), id);
    for (const t = Date.now(), k = fs.existsSync(path.join(root, 'common', 'plan_outline.js')) ? '§PLAN_OUTLINE_DRAWN' : '§GRID_VIEW contours=section'; !LOG.slice(n).some(l => l.includes(k)) && Date.now() - t < 600e3;) await pg.waitForTimeout(300); await pg.waitForTimeout(500); };
  await pg.goto(srv.page('viewer/viewer.html')); await ready();
  const read = async () => JSON.parse(await pg.evaluate('JSON.stringify((' + readAll + ')())'));
  const model = () => pg.evaluate(() => { const M = new THREE.Matrix4(), o = APP.three2ifc(0, 0, 0), out = { db: {}, scene: {} };   // the page re-centres its scene on each opening: compare in the file's own coordinates
    APP.db.exec('SELECT guid, center_x, center_y FROM element_transforms')[0].values.forEach(r => { out.db[r[0]] = [r[1], r[2]]; });
    const put = (g, e) => { if (e[0] === 0 && e[5] === 0 && e[10] === 0) return; (out.scene[g] = out.scene[g] || []).push([e[12] + o.ix, o.iy - e[14]]); };
    APP.scene.traverse(q => { if (q.isBatchedMesh) (APP._batchMeta[q.id] || []).forEach(m => { q.getMatrixAt(m.slotId, M); put(m.guid, M.elements); }); else if (q.isInstancedMesh) (APP._instanceMeta[q.id] || []).forEach((m, i) => { q.getMatrixAt(m.instanceIndex == null ? i : m.instanceIndex, M); put(m.guid, M.elements); }); else if (q.isMesh && q.userData.guid && APP.guidMap[q.id] === q.userData.guid) { q.updateMatrix(); put(q.userData.guid, q.matrix.elements); } }); return out; });
  const rows = () => pg.evaluate(() => { try { return APP.db.exec("SELECT parameters, undone FROM kernel_ops WHERE op_type = 'GRID_MOVE' ORDER BY id")[0].values.map(r => ({ p: JSON.parse(r[0]), undone: r[1] })); } catch (e) { return []; } });
  const mouse = async (label, by) => { const g = await pg.evaluate(grabAt, [label, by]); if (!g) return false; await pg.mouse.move(g.from[0], g.from[1]); await pg.mouse.down(); await pg.waitForTimeout(800); await pg.mouse.move((g.from[0] + g.to[0]) / 2, (g.from[1] + g.to[1]) / 2); await pg.mouse.move(g.to[0], g.to[1]); await pg.waitForTimeout(100); await pg.mouse.up(); await pg.waitForTimeout(300); return true; };
  const lines = () => pg.evaluate(() => { const g = APP._gridOverlayState.gridData, f = (a, x) => a.map(l => ({ label: l.label, axis: x, pos: l.position })); return f(g.xLines, 'X').concat(f(g.yLines, 'Y')); });
  return { pg, LOG, port: +new URL(srv.base).port, twoD, read, model, rows, mouse, lines, /** Step the timeline until it passes the grid move ("Opened <building>" is a step of its own): undo or redo. */
    step: async k => { for (let i = 0; i < 3; i++) { const n0 = LOG.length; await pg.keyboard.press(k); await pg.waitForTimeout(500); if (LOG.slice(n0).some(l => /§HIST_(UNDO|REDO).*Grid .* move/.test(l))) return true; } return false; },
    saved: async from => { for (const t0 = Date.now(); Date.now() - t0 < 15000; await pg.waitForTimeout(200)) if (LOG.slice(from).some(l => /§KRN_PERSIST url=/.test(l))) return true; return false; }, reload: async () => { await pg.reload(); await ready(); }, close: async () => { await pg.goto('about:blank'); await srv.close(); } };
}
const n = o => Object.keys(o).length, off = (a, b, ks) => (ks || ['lines', 'db', 'scene']).reduce((s, k) => s + n(shift(a[k], b[k])), 0) + (ks ? 0 : figKey(a.figs) === figKey(b.figs) ? 0 : 1);

(async () => {
  const pw = need('playwright'), sq = need('sql.js'), wi = need('web-ifc'); if (!pw || !sq || !wi) stop('INCONCLUSIVE', 'playwright, sql.js or web-ifc absent: nothing was judged');
  if (OLD && !fs.existsSync(path.join(OLD, 'viewer', 'grid_drag.js'))) stop('INCONCLUSIVE', 'SM_OLD_ROOT has no viewer/grid_drag.js: it is not the old program');
  const SQL = await sq(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wsm_')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
  const wasm = path.dirname(require.resolve.paths('web-ifc').concat(path.join(os.homedir(), 'bim-compiler', 'node_modules')).map(p => path.join(p, 'web-ifc', 'web-ifc-node.wasm')).find(f => fs.existsSync(f))), file = path.join(tmp, 'saved.db');
  fs.writeFileSync(file, await importIfc(SQL, wi, wasm, path.join(HERE, 'IFC', 'Duplex_ARC.ifc')));
  const br = await pw.chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), context = () => br.newContext({ serviceWorkers: 'block', viewport: { width: 1400, height: 900 } });
  const T = []; const t = (id, ok, why) => { T.push(ok); say('  ' + (ok ? 'PASS ' : 'FAIL ') + id + ' ' + why + ' [' + Math.round((Date.now() - T0) / 1000) + ' s]'); };

  // the drag is gone (its own browser context, beside the other half)
  const gone = ONLY ? null : (async () => {
  const ctx = await context(); const S = await open(ctx, THIS, file); await S.twoD(); const L0 = await S.lines(), clean = await S.read(); let pressed = 0, changed = 0;
  if (THIS === HERE) for (const l of L0) { if (!await S.mouse(l.label, STEP)) continue; pressed++; changed += off(clean, await S.read(), ['lines', 'db', 'scene']); }
  const rows0 = (await S.rows()).length;
  if (!pressed && THIS === HERE) stop('INCONCLUSIVE', 'no line could be pressed');
  t('M1', changed === 0 && rows0 === 0, 'pressed ' + pressed + ' of ' + L0.length + ' lines: ' + changed + ' things changed, ' + rows0 + ' GRID_MOVE rows; GridDrag in the page: ' + await S.pg.evaluate(() => typeof window.GridDrag));
  await S.close(); return L0;
  })();

  // make the move: by the old program, or as it wrote it
  let mark = 0, saved = null, before = null, oldLines = null;
  const ctx = await context(); let S = await open(ctx, OLD || HERE, file); await S.twoD(); before = await S.read(); oldLines = await S.lines();
  if (OLD) { for (const l of oldLines) { await S.mouse(l.label, STEP); const r = await S.rows(), last = r[r.length - 1]; if (last && last.p.cascade.length > 2) break; if (last && !last.undone) await S.step('Control+z'); } }
  else await S.pg.evaluate(by => { const g = APP._gridOverlayState.gridData, i = g.xLines.length >> 1, l = g.xLines[i], lo = i ? g.xLines[i - 1].position : -1e9, hi = i < g.xLines.length - 1 ? g.xLines[i + 1].position : 1e9;
    const q = APP.db.exec("SELECT t.guid, t.center_x, t.center_y, m.ifc_class FROM element_transforms t JOIN elements_meta m ON m.guid = t.guid WHERE m.ifc_class IN ('IfcFurnishingElement','IfcFlowTerminal','IfcSanitaryTerminal') AND t.center_x >= ? AND t.center_x <= ?", [lo, hi])[0].values;
    const c = q.map(r => ({ guid: r[0], ifcClass: r[3], strategy: 'pin_to_wall', oldX: r[1], oldY: r[2], newX: r[1] + by, newY: r[2] })); c.forEach(m => APP.db.run('UPDATE element_transforms SET center_x = ? WHERE guid = ?', [m.newX, m.guid]));
    KernelOps.commitOp(APP.db, 'GRID_MOVE', { axis: 'X', label: l.label, from: l.position, to: l.position + by, cascade: c }); }, STEP);
  await S.pg.waitForTimeout(4000); const port = S.port; saved = (await S.rows()).filter(r => !r.undone).pop(); await S.close();
  if (!saved) { t('M2', false, 'no move was saved: a no-op'); say('§W_SM_VERDICT FAIL'); process.exit(1); }
  const p = saved.p, k = p.axis === 'X' ? 0 : 1; say('§W_SM saved by ' + (OLD ? 'THE OLD PROGRAM' : 'rows as it wrote them') + ': axis ' + p.axis + ' moved ' + (p.to - p.from).toFixed(3) + ' m, elements ' + p.cascade.length);
  const at = (m, which) => p.cascade.filter(c => near(m.db[c.guid][0], c[which + 'X']) && near(m.db[c.guid][1], c[which + 'Y'])).length;
  const drawn = (m, base, sign) => p.cascade.filter(c => m.scene[c.guid] && base.scene[c.guid] && m.scene[c.guid].every((v, i) => near(v[0] - base.scene[c.guid][i][0], sign * (c.newX - c.oldX)) && near(v[1] - base.scene[c.guid][i][1], sign * (c.newY - c.oldY)))).length;

  // open it with this program
  S = await open(ctx, THIS, file, port, S.pg); if (BREAK === 'replay') await S.pg.evaluate(() => { APP.replayGridMove = function () {}; });
  await S.twoD(); const N = p.cascade.length, m2 = await S.read(), lineAt = m => m.lines[p.label] && m.lines[p.label][0][k] - before.lines[p.label][0][k];
  t('M2', N > 0 && Math.abs(p.to - p.from) > MM && at(m2, 'new') === N && drawn(m2, before, 1) === N && near(lineAt(m2), p.to - p.from), 'in the DB at the saved place ' + at(m2, 'new') + ' of ' + N + ', drawn there ' + drawn(m2, before, 1) + ' of ' + N + ', line off its first place by ' + (lineAt(m2) || 0).toFixed(3));
  const s1 = await S.step('Control+z'); const u = await S.read(); await S.step('Control+y'); mark = S.LOG.length; const r = await S.read();   // the mark after the step: a save still in flight from the step before is not this one's
  t('M3', s1 && off(before, u) === 0 && off(m2, r) === 0, 'after Ctrl+Z ' + off(before, u) + ' things differ from before the move; after Ctrl+Y ' + off(m2, r) + ' differ from the saved state');
  await S.saved(mark); await S.reload(); if (BREAK === 'replay') await S.pg.evaluate(() => { APP.replayGridMove = function () {}; });
  const from4 = S.LOG.length, c0 = await S.model(); await S.step('Control+z'); const c1 = await S.model(); await S.step('Control+y'); const c2 = await S.model(); await S.step('Control+z'); mark = S.LOG.length; await S.saved(mark); await S.reload(); await S.twoD(); const o = await S.read();
  t('M4', at(c0, 'new') === N && off(before, c1, ['db']) === 0 && drawn(c1, c0, -1) === N && off(c0, c2, ['db', 'scene']) === 0 && off(before, o) === 0, 'plans closed: Ctrl+Z put ' + at(c1, 'old') + ' of ' + N + ' back in the DB and ' + drawn(c1, c0, -1) + ' drawn; Ctrl+Y ' + off(c0, c2, ['db', 'scene']) + ' off; undone, reloaded, plans opened: ' + off(before, o) + ' things differ from before the move');
  if (!T[T.length - 1]) { say('     log rows ' + await S.pg.evaluate(() => APP.db.exec('SELECT id, op_type, undone FROM kernel_ops ORDER BY id')[0].values.map(r => r.join(':')).join(' '))); S.LOG.slice(from4).filter(l => /KERNEL_OP (undo|redo|replay|compact)|KRN_PERSIST|GRID_REPLAY |HIST_(UNDO|REDO)|CACHE_/.test(l)).forEach(l => say('     ' + l.slice(0, 170))); }
  if (ONLY) { await br.close(); return stop('PARTIAL', 'M2 to M4 only, fail=' + T.filter(x => !x).length); }
  const L0 = await gone, same = JSON.stringify(L0) === JSON.stringify(oldLines), rk = await S.pg.evaluate(() => Object.keys(window._gridRules)); t('M5', rk.includes('grid_detection') && L0.length > 0 && same, 'rules shared: ' + rk.join(',') + '; lines ' + L0.length + ', the same as ' + (OLD ? 'the old program finds: ' : 'a second opening (no SM_OLD_ROOT: not a comparison): ') + same);
  const errs = S.LOG.filter(l => /^ERR |§REPLAY_PERSIST_ERR|replay ERROR/.test(l)); say('§W_SM page errors ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); const bad = T.filter(x => !x).length; say('§W_SM_VERDICT ' + (bad ? 'FAIL' : 'PASS') + ' judged=' + T.length + ' fail=' + bad + ' elements=' + N + ' old_program=' + (OLD ? 'Y' : 'N') + (BREAK ? ' break=' + BREAK : '')); process.exit(bad ? 1 : 0);
})().catch(e => { say('§W_SM_VERDICT FAIL error ' + (e && e.stack || e)); process.exit(1); });
