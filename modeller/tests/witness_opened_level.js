#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-OPENED-LEVEL (prompts/SPEC_LEVELS_JOINS.md §1.9; MODELLER_MASTER sweep row 16). Read the log after every run.
 * ISSUE: a level edit on a storey of the OPENED model was refused (level-from-model): the storeys a user really has could not be moved.
 * Node, no browser: the REAL page scripts, op-log, occt worker, three.js and Bonsai.relations through node_page.js, on the REAL Duplex (served geometry).
 * Every number is read from the folded scene, the signed op-log or the exported file. RED control: MODELLER_SRC=<main checkout>/modeller must say FAIL.
 * Claims O1 … O10: SPEC §1.9. BLDG / STOREY env pick another resident (O10's Hospital cost: BLDG=Hospital STOREY='Level 3' COST=1).
 */
'use strict';
const path = require('path'), NP = require('./node_page.js');
const BLDG = process.env.BLDG || 'Duplex', STOREY = process.env.STOREY || 'Level 2', DZ = 0.5, SRC = process.env.MODELLER_SRC, COST = !!process.env.COST;
let pass = 0, fail = 0, inc = 0; const T = '§OPENED-LEVEL ';
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + (e ? ' | ' + e : '')); };
const na = (n, why) => { inc++; console.log(T + 'INCONCLUSIVE ' + n + ' | ' + why); };
function done() { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); }
// the worst |after − before − expected| over the six box numbers (the z pair moves by dz)
const dev = (a, b, dz) => { if (!a || !b) return Infinity; let m = 0; for (let k = 0; k < 6; k++) m = Math.max(m, Math.abs(b[k] - a[k] - (k > 3 ? dz : 0))); return m; };
const same = (a, b) => { const ks = new Set(Object.keys(a).concat(Object.keys(b))); let w = 0; ks.forEach(k => { w = Math.max(w, dev(a[k], b[k], 0)); }); return w; };

(async () => {
  const P = await NP.page({ src: SRC }), O = P.O, w = window;
  const opened = await P.openResident(BLDG); if (!opened) { na('OPEN', 'the served geometry of ' + BLDG + ' was not found'); return done(); }
  const W = await P.tool(), q = s => { const r = opened.db.exec(s); return r.length ? r[0].values : []; };
  const sg = q("SELECT guid, placement_z_m FROM storey_elevation WHERE name='" + STOREY + "'"); if (sg.length !== 1) { na('STOREY', STOREY + ' rows=' + sg.length); return done(); }
  const [guid, z0] = sg[0], z1 = +(z0 + DZ).toFixed(6), fbg = w.__arcFidByGuid, active = () => O._geomOps().slice(0, O.cursor), n = () => active().length;
  // the expectation, from the DATABASE and the relation index only (not from the code under test)
  const fids = q("SELECT guid FROM elements_meta WHERE storey='" + STOREY + "'").map(r => fbg[r[0]]).filter(f => f != null), inSt = new Set(fids);
  const X = w.swXEdges.fills, hostOf = {}; X.forEach(e => { const f = fbg[e.filling_guid || e.filling || e.child], h = fbg[e.host_guid || e.host || e.parent]; if (f != null && h != null) hostOf[f] = h; });
  const move = new Set(fids.filter(f => hostOf[f] == null || inSt.has(hostOf[f]))); Object.keys(hostOf).forEach(f => { if (move.has(hostOf[f])) move.add(+f); });
  const held = fids.filter(f => !move.has(f));
  const b0 = P.boxes(), verts = () => { let v = 0; w.Bonsai.group().children.forEach(m => { v += m.geometry.attributes.position.count; }); return v; }, v0 = verts(), n0 = n();
  console.log(T + 'open bldg=' + BLDG + ' storey=' + STOREY + ' z=' + z0 + ' -> ' + z1 + ' its_elements=' + fids.length + ' hosted_pairs=' + Object.keys(hostOf).length + ' expected_moving=' + move.size + ' expected_held=' + held.length + ' drawn=' + Object.keys(b0).length + ' ops=' + n0);
  if (!move.size || move.size >= Object.keys(b0).length) { na('POPULATION', 'nothing to move, or nothing to leave'); return done(); }

  const r = await W.setLevel('m:' + guid, 'z=' + z1), rows = active().slice(n0), set = rows.find(o => o.op_type === 'GEOM_LEVEL_SET');
  chk('O1 ONE GESTURE: one GEOM_LEVEL_SET row, the storey\'s GEOM_LEVEL row before it, one gid', !!(r && r.ok) && rows.length === 2 && rows[0].op_type === 'GEOM_LEVEL' && !!set && new Set(O._rowsGet().all.slice(-2).map(x => x.gid)).size === 1,
    'ok=' + !!(r && r.ok) + ' reason=' + (r && r.reason) + ' rows=' + rows.map(o => o.op_type) + ' opened=' + (set && (set.parameters.opened || []).length));
  if (!(r && r.ok)) return done();
  const judge = (a, b, dz) => { let wm = 0, ws = 0, nm = 0, ns = 0, miss = []; Object.keys(a).forEach(k => { const d = dev(a[k], b[k], move.has(+k) ? dz : 0); if (move.has(+k)) { nm++; wm = Math.max(wm, d); } else { ns++; ws = Math.max(ws, d); } if (d > 1e-4) miss.push(k); }); return { nm, ns, wm, ws, miss }; };
  const v1 = verts(), b1 = P.boxes(), J = judge(b0, b1, DZ);
  chk('O2 MOVED: every element of the storey and its riders +' + DZ + ' m in z, 0 in plan, size kept; every other 0', J.nm > 0 && J.ns > 0 && !J.miss.length && Object.keys(b1).length === Object.keys(b0).length,
    'moved=' + J.nm + ' worst=' + J.wm.toExponential(2) + ' m still=' + J.ns + ' worst=' + J.ws.toExponential(2) + ' m wrong=' + JSON.stringify(J.miss.slice(0, 8)) + ' held=' + held.length);
  if (COST) { console.log(T + 'cost ms=' + Math.round(r.ms) + ' opened=' + r.opened + ' verts=' + v0 + '->' + v1 + ' row_bytes=' + JSON.stringify(set.parameters).length + ' heapMB=' + Math.round(process.memoryUsage().heapUsed / 1048576)); return done(); }
  // the holes: an opened wall that carries cuts is an occt solid; its volume (void taken out) is the same and its box moved
  const cutHosts = [...new Set(active().filter(o => o.op_type === 'GEOM_CUT').map(o => o.parameters.parent))], hs = cutHosts.filter(f => move.has(f)), vol = async (upto) => (await w.Bonsai.queryFeatures(hs, { volume: true }, O._geomOps().slice(0, upto))).volumes;
  if (!hs.length) na('O2b HOLES', 'no cut wall on ' + STOREY); else { const va = await vol(n0), vb = await vol(n0 + 2), bad = hs.filter(f => !(va[f] > 0) || Math.abs(va[f] - vb[f]) > 1e-6); chk('O2b HOLES: a moved wall keeps its holes (exact volume before = after)', !bad.length, 'walls=' + hs.length + ' cuts=' + active().filter(o => o.op_type === 'GEOM_CUT' && move.has(o.parameters.parent)).length + ' bad=' + bad); }

  await O.undo(); const bu = P.boxes(), nu = n(); await O.redo(); const br = P.boxes();
  chk('O3 UNDO / REDO: one undo = the start, exactly; one redo = the edit', nu === n0 && same(b0, bu) === 0 && n() === n0 + 2 && same(b1, br) === 0, 'rows after undo=' + nu + ' undo_dev=' + same(b0, bu) + ' redo_dev=' + same(b1, br));
  const v = await P.reopen(), bo = P.boxes();
  chk('O4 REOPEN: saved, reloaded, chain verified, same boxes', v.ok && same(b1, bo) <= 1e-6 && n() === n0 + 2, 'verify=' + v.ok + ' rows=' + n() + ' dev=' + same(b1, bo));
  // O6 before O5: a wall drawn on the storey (its row records the level) then the level moved again: once, with the opened ones
  const key = r.key, lv = w.LevelGeom.level(active(), key), wr = await O.commit({ op_type: 'GEOM_WALL', parameters: { axis: { line: [[30, 30], [34, 30]] }, thickness: 0.2, height: 2.5, base: { z: lv.z }, ifc_class: 'IfcWall', level: +key } });
  const wb = P.box(wr.id), n5 = n(), r5 = await W.setLevel(key, 'z=' + z0), rows5 = active().slice(n5), b5 = P.boxes();
  const back = Object.keys(b0).reduce((m, k) => Math.max(m, dev(b0[k], b5[k], 0)), 0);
  chk('O5 SECOND EDIT: the written level back to ' + z0 + ' = one row, every opened box back', !!r5.ok && rows5.length === 1 && rows5[0].op_type === 'GEOM_LEVEL_SET' && back <= 1e-5, 'rows=' + rows5.length + ' worst=' + back.toExponential(2));
  chk('O6 DRAWN + OPENED: the wall drawn on the storey moved with it, once', dev(wb, b5[wr.id], -DZ) <= 1e-6, 'zmin ' + (wb && wb[4]) + ' -> ' + (b5[wr.id] && b5[wr.id][4]));
  await w.Bonsai.foldChainToScene(active(), { full: true }); const bf = P.boxes();
  chk('O7 INCREMENTAL = FULL replay', same(b5, bf) <= 1e-6 && Object.keys(b5).length === Object.keys(bf).length, 'dev=' + same(b5, bf) + ' meshes=' + Object.keys(bf).length);

  const n8 = n(), other = q("SELECT guid FROM storey_elevation WHERE name<>'" + STOREY + "' LIMIT 1")[0][0], res = [];
  res.push(['abc', (await W.setLevel(key, 'z=abc')).reason, 'value-out-of-range'], ['same', (await W.setLevel(key, 'z=' + z0)).reason, 'value-unchanged'], ['same, storey not used yet', (await W.setLevel('m:' + other, 'z=' + q("SELECT placement_z_m FROM storey_elevation WHERE guid='" + other + "'")[0][0])).reason, 'value-unchanged']);
  const buf = w.__dwBuf; w.__dwBuf = null; res.push(['model closed', (await W.setLevel(key, 'z=9')).reason, 'model-not-open']); w.__dwBuf = buf;
  const wall = [...move].find(f => (O._geomOps().find(o => o.id === f).parameters.ifc_class || '').startsWith('IfcWall')), st = await w.DesignerParam.check(wall, 'height', 5, {});
  chk('O8 REFUSALS named, 0 rows; an opened wall is not stretched (height refused)', res.every(x => x[1] === x[2]) && n() === n8 && st && !st.ok, JSON.stringify(res) + ' stretch #' + wall + '=' + (st && st.reason));
  const rn = await W.setLevel(key, 'name=Upper'); chk('O8b RENAME of an opened storey = one row, nothing moves', !!rn.ok && n() === n8 + 1 && same(bf, P.boxes()) === 0 && w.LevelGeom.level(active(), key).name === 'Upper', 'rows=' + (n() - n8) + ' name=' + w.LevelGeom.level(active(), key).name);

  // O9: the exported file, read back by web-ifc (its own mesh evaluation), before and after the move
  const readBack = async () => { const out = await w.Bonsai.ifc.build(), api = await w.Bonsai.ifc._init(), id = api.OpenModel(out.bytes), I = w.WebIFC, st = {}, z = [];
    const ids = t => { const v = api.GetLineIDsWithType(id, t), o = []; for (let i = 0; i < v.size(); i++) o.push(v.get(i)); return o; };
    ids(I.IFCBUILDINGSTOREY).forEach(i => { const L = api.GetLine(id, i); st[L.GlobalId.value] = { name: L.Name.value, elev: L.Elevation.value, n: 0 }; });
    ids(I.IFCRELCONTAINEDINSPATIALSTRUCTURE).forEach(i => { const L = api.GetLine(id, i), s = api.GetLine(id, L.RelatingStructure.value); if (st[s.GlobalId.value]) st[s.GlobalId.value].n += L.RelatedElements.length; });
    api.StreamAllMeshes(id, m => { const b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < m.geometries.size(); i++) { const pg = m.geometries.get(i), G = api.GetGeometry(id, pg.geometryExpressID), vs = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), M = pg.flatTransformation;
      for (let k = 0; k < vs.length; k += 6) { const c = r => M[r] * vs[k] + M[4 + r] * vs[k + 1] + M[8 + r] * vs[k + 2] + M[12 + r], p = [c(0), -c(2), c(1)]; for (let a = 0; a < 3; a++) { b[2 * a] = Math.min(b[2 * a], p[a]); b[2 * a + 1] = Math.max(b[2 * a + 1], p[a]); } } } z.push(b); });   // web-ifc answers y-up
    api.CloseModel(id); return { st, z }; };
  try {
    // every element on the screen has its own product of the same box in the file (matched one to one, 2 mm), and the storey carries the edit
    const match = R => { const left = R.z.slice(), sc = P.boxes(); let worst = 0, nm = 0; const bad = []; Object.keys(sc).forEach(f => { let bi = -1, bd = Infinity; left.forEach((b, i) => { const d = dev(sc[f], b, 0); if (d < bd) { bd = d; bi = i; } }); if (bd <= 2e-3) { left.splice(bi, 1); worst = Math.max(worst, bd); if (move.has(+f)) nm++; } else bad.push(f + ':' + bd.toFixed(3)); }); return { worst, nm, bad, left: left.length, n: Object.keys(sc).length }; };
    const A = await readBack(), mA = match(A); await W.setLevel(key, 'z=' + z1); const stale = match(A), B = await readBack(), mB = match(B), sA = A.st[guid], sB = B.st[guid];
    if (!A.z.length || !sA || !sB) na('O9 IFC', 'nothing read back: products=' + A.z.length + ' storey=' + !!sB);
    else chk('O9 IFC: the file has the storey (the model\'s own GlobalId) at the new elevation, and every element where the screen shows it', Math.abs(sB.elev - sA.elev - DZ) < 1e-6 && sB.name === 'Upper' && sB.n > 0 && !mA.bad.length && !mB.bad.length && mB.nm === move.size && stale.bad.length > 0,
      'storey ' + sB.name + ' elevation ' + sA.elev + ' -> ' + sB.elev + ' contained=' + sB.n + ' products matched=' + (mB.n - mB.bad.length) + '/' + mB.n + ' worst=' + mB.worst.toExponential(2) + ' m, of the moved ' + mB.nm + '/' + move.size + '; before the move ' + (mA.n - mA.bad.length) + '/' + mA.n + '; the file of before against the screen of after misses ' + stale.bad.length + ' (the check can fail) bad=' + mB.bad.slice(0, 5));
  } catch (e) { na('O9 IFC', 'export or read-back threw: ' + (e && e.stack || e)); }
  chk('O10 COST: no geometry added by the move (a cut solid may be tessellated again: <= 0.1 %)', Object.keys(b1).length === Object.keys(b0).length && Math.abs(v1 - v0) <= v0 / 1000, 'meshes ' + Object.keys(b0).length + ' -> ' + Object.keys(b1).length + ' verts ' + v0 + ' -> ' + v1 + ' heapMB=' + Math.round(process.memoryUsage().heapUsed / 1048576));
  done();
})().catch(e => { console.error('WITNESS ERROR ' + (e && e.stack || e)); fail++; done(); });
