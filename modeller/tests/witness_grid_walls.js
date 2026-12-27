#!/usr/bin/env node
// PROVES: modeller/bonsai_grid.js a wall-bearing building is laid on the lines of its own walls, modeller/grid_carry.js a pull on a wall's line moves every wall end by nothing or by the pull, modeller/str_walker_bridge.js the lines derived from the walls
/**
 * # ⚠ DO NOT REMOVE — W-GRID-WALLS (prompts/SPEC_MOVE_GRID.md §14.1). Read the log after every run.
 * ISSUE: a building with no structural columns opened on the app's default lines (A–D × 1–3), which belong to no wall of it; about half the pulls there moved nothing.
 * Node: the real bridge on the real file and its geometry, the real page modules for the grid and the fold. `WALLS_SRC=<a modeller folder>` runs the same claims on another checkout (main: W1 and W4 must fail).
 *  W1 every wall-bearing building read here is laid on its walls' lines, number for number as the bridge derives them; none stays on the default
 *  W2 every such line pulled 0.5 m both ways: no pull moves nothing, every wall end moves by nothing or by the pull, no wall is stretched across its thickness
 *  W3 a building with column lines keeps them (the Garage), number for number
 *  W4 a move on a wall's line folds, is undone, and survives a reopen on the walls' lines; a log with a move made on the default lines keeps the default lines
 * NO-OP: a pull that moves nothing fails W2. VACUOUS: fewer than 3 buildings, 20 lines or 200 wall commands judged = FAIL. INCONCLUSIVE (exit 2): a building's geometry file is not here.
 * Not judged here (the page's own witnesses): doors and windows in their walls, a blank model's default lines, Terminal.
 */
'use strict';
const fs = require('fs'), path = require('path'), T = '§WALLS-W ', J = JSON.stringify, MM = 1e-3, SRC = process.env.WALLS_SRC || null;
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; };
const boxOf = p => { const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; b[2 * k] = Math.min(b[2 * k], p[i]); b[2 * k + 1] = Math.max(b[2 * k + 1], p[i]); } return b; };
/** One command on a box, along the axis k (0 = x, 1 = y), written from the spec (§3), not from the fold: the far side stays, the near side goes by the pull. */
const after = (b, c, k) => { const lo = b[2 * k], hi = b[2 * k + 1]; if (c.action === 'TRANSLATE') return [lo + c.delta, hi + c.delta]; return [lo + c.translateDelta, lo + (hi - lo) * c.newScale + c.translateDelta]; };
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
(async () => {
  const P = await require('./node_page.js').page(Object.assign({ also: ['bonsai_grid.js'] }, SRC ? { src: SRC } : {})), w = window, O = P.O, MOD = P.MOD, GC = require(path.join(MOD, 'grid_carry.js')), BR = require(path.join(MOD, 'str_walker_bridge.js')), G = w.Bonsai.grid;
  console.log(T + 'product files from ' + MOD);
  const quiet = async f => { const keep = console.log; console.log = () => { }; try { return await f(); } finally { console.log = keep; } };
  const load = async (key, file) => { const geo = await P.geoFile(key), f = path.join(MOD, file + '_ARC.db'); if (!geo || !fs.existsSync(f)) return null;
    const db = new w.SQL.Database(fs.readFileSync(f)), pf = path.join(MOD, 'patches', file + '_ARC.db.sql'); if (fs.existsSync(pf)) P.applyPatch(db, fs.readFileSync(pf, 'utf8'));
    const g = new w.SQL.Database(fs.readFileSync(geo)); await quiet(async () => { BR.swbInit(db, { geoDb: g }); await O.setModelKey('gwl_' + key + '_' + Date.now()); await w.ArcEditable.seedArc(db, { structure: true, geoDb: g, building: key, registerGeometry: x => w.Bonsai.library.registerRealGeometry(x), commitGroup: (ops, gid) => O.commitSeedGroup(ops, gid, { verify: false }) }); });
    const cls = Object.fromEntries(db.exec('SELECT guid, ifc_class FROM elements_meta')[0].values), fid = w.__arcFidByGuid, allow = /^Ifc(Wall|Slab|Footing|Column|Beam|Railing|StairFlight|Roof|Member|Plate)/;
    const E = Object.keys(fid).filter(x => allow.test(cls[x])).map(x => { const m = P.mesh(fid[x]); if (!m) return null; return { guid: x, fid: fid[x], cls: cls[x], box: boxOf(m.geometry.attributes.position.array) }; }).filter(Boolean);
    return { db, g, E, semi: BR.swbSemiGridSpec(), cols: BR.swbGridSpec() }; };
  const lay = async () => quiet(async () => { G.define(); return G.layOwn(); });

  // W1, W2: the wall-bearing buildings
  const R = [], tot = { lines: 0, pulls: 0, still: 0, wall: 0, wrongEnd: 0, thin: 0, refused: 0 }; let last = null;
  for (const [key, file] of [['SampleHouse', 'SampleHouse'], ['Duplex', 'Duplex'], ['SampleCastle', 'SampleCastle'], ['Clinic', 'Clinic'], ['HHS', 'HHS']]) {
    const m = await load(key, file); if (!m) { inc++; console.log(T + 'INCONCLUSIVE ' + key + ' | its file or its geometry is not here'); continue; }
    const src = await lay(), r = { key, laid: src, walls: !!m.semi, lines: m.semi ? m.semi.xs.length + '+' + m.semi.ys.length : (m.cols ? 'columns' : 'none'), asDerived: !!m.semi && same(G.xs, m.semi.xs) && same(G.ys, m.semi.ys), pulls: 0, still: 0, wall: 0, wrongEnd: 0, thin: 0, refused: 0 };
    if (m.semi) { const L = m.semi.xs.map((v, i) => ({ id: 'gx' + i, axis: 'x', pos: v, lo: null, hi: null })).concat(m.semi.ys.map((v, i) => ({ id: 'gy' + i, axis: 'y', pos: v, lo: null, hi: null }))), by = new Map(m.E.map(e => [e.guid, e]));
      GC.runs(m.E);
      L.forEach(l => [0.5, -0.5].forEach(d => { const p = GC.plan(m.E, L, l.id, d), k = l.axis === 'x' ? 0 : 1; r.pulls++; if (!p.commands.length) r.still++; r.refused += p.refused.length;
        p.commands.forEach(c => { const e = by.get(c.guid); if (!/^IfcWall/.test(e.cls)) return; r.wall++; const a = after(e.box, c, k), x = a[0] - e.box[2 * k], y = a[1] - e.box[2 * k + 1], ok = v => Math.abs(v) < MM || Math.abs(v - d) < MM;
          if (!ok(x) || !ok(y)) r.wrongEnd++;
          const along = e.box[2 * k + 1] - e.box[2 * k], across = e.box[2 * (1 - k) + 1] - e.box[2 * (1 - k)]; if (c.action === 'SCALE' && along < across) r.thin++; }); }));
      tot.lines += L.length; ['pulls', 'still', 'wall', 'wrongEnd', 'thin', 'refused'].forEach(q => { tot[q] += r[q]; }); last = { key, file, m, L }; }
    R.push(r); console.log(T + 'building ' + J(r)); if (!last || last.key !== key) { m.db.close(); m.g.close(); }
  }
  const wb = R.filter(r => r.walls);
  chk('W1 every wall-bearing building read here is laid on its walls\' lines, as the bridge derives them', wb.length >= 3 && wb.every(r => r.laid === 'walls' && r.asDerived), wb.length + ' wall-bearing of ' + R.length + ' read: ' + wb.map(r => r.key + ' ' + r.lines + ' laid=' + r.laid).join(', ') + '; others: ' + (R.filter(r => !r.walls).map(r => r.key + ' laid=' + r.laid).join(', ') || 'none'));
  chk('W2 every wall\'s line pulled both ways: no pull moves nothing, wall ends by nothing or the pull, no wall stretched across its thickness', tot.lines >= 20 && tot.wall >= 200 && !tot.still && !tot.wrongEnd && !tot.thin, J(tot));

  // W4 on the last wall-bearing building opened (still seeded): a move on a wall's line, undone, reopened; then a move on the default lines keeps the default lines
  if (last) { const { m, L, key } = last, src = await lay(), l0 = L.find(l => GC.plan(m.E, L, l.id, 0.3).commands.length) || L[0], d = 0.3, by = new Map(m.E.map(e => [e.guid, e])), cmds = GC.plan(m.E, L, l0.id, d).commands.map(c => Object.assign({}, c, { featureId: by.get(c.guid).fid }));
    const base = G.lineById(l0.id).pos; await quiet(() => O.commit({ op_type: 'GEOM_GRID_MOVE', parameters: { gridId: l0.id, delta: d, grid: 'walls', label: G.lineById(l0.id).label, commands: cmds } })); G.foldFromOplog();
    const moved = G.lineById(l0.id).pos - base; await quiet(() => O.undo()); G.foldFromOplog(); const back = G.lineById(l0.id).pos - base; await quiet(() => O.redo());
    const v = await quiet(() => P.reopen()), src2 = await lay(), again = G.lineById(l0.id).pos - base;
    await quiet(() => O.commit({ op_type: 'GEOM_GRID_MOVE', parameters: { gridId: 'gx0', delta: 0.1, commands: [] } })); const src3 = await lay();
    chk('W4 a move on a wall\'s line folds, is undone, survives a reopen; a move made on the default lines keeps the default lines', src === 'walls' && Math.abs(moved - d) < 1e-9 && Math.abs(back) < 1e-9 && src2 === 'walls' && Math.abs(again - d) < 1e-9 && v.ok && src3 === 'default',
      key + ' laid=' + src + ' line ' + l0.id + ' commands=' + cmds.length + ' moved ' + moved.toFixed(4) + ' m; undone ' + back.toFixed(4) + '; reopened laid=' + src2 + ' ' + again.toFixed(4) + ' verify=' + v.ok + '; with a move on the default lines laid=' + src3);
    m.db.close(); m.g.close(); }

  // W3 a building of columns keeps its column lines
  { const m = await load('HospitalGarage', 'Garage'); if (!m) { inc++; console.log(T + 'INCONCLUSIVE W3 | the Garage or its geometry is not here'); }
    else { const src = await lay(); chk('W3 a building with column lines keeps them', !m.semi && !!m.cols && src === 'columns' && same(G._baseXs, m.cols.xs) && same(G._baseYs, m.cols.ys), 'Garage laid=' + src + ' lines ' + (m.cols ? m.cols.xs.length + '+' + m.cols.ys.length : 'none') + ' walls\' lines offered=' + !!m.semi); m.db.close(); m.g.close(); } }
})().catch(e => { fail++; console.log(T + 'FAIL ERROR | ' + String(e.stack).slice(0, 900)); }).then(() => { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' verdict=' + v); process.exit(fail ? 1 : inc ? 2 : 0); });
