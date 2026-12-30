#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-INSERT-CURVED (prompts/SPEC_DAGEVU_SLIDE.md §8b; MODELLER_MASTER sweep row 11). Read the log after every run.
 * ISSUE: a door / window could not go into a curved (arc) wall: refused `target-curved`, because the opening box could only lie along x or y.
 * Node, no browser: REAL Duplex (served geometry), the real planner, op-log, occt fold and IFC writer through node_page.js, the page's own insOpenAt and
 * commitMirror cut out of modeller.html by their markers. Volumes = exact B-rep (Bonsai.queryFeatures); "open" = rays through the folded meshes.
 * Claims C1 … C8: SPEC §8b (C9 = witness_insert_opening.js, run beside this one). RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const path = require('path'), fs = require('fs'), NP = require('./node_page.js'), SRC = process.env.MODELLER_SRC;
let pass = 0, fail = 0, inc = 0; const T = '§INSERT-CURVED ', rad = d => d * Math.PI / 180;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + (e ? ' | ' + e : '')); return c; };
const na = (n, why) => { inc++; console.log(T + 'INCONCLUSIVE ' + n + ' | ' + why); };
function done() { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); }

(async () => {
  const P = await NP.page({ src: SRC }), O = P.O, w = window, B = w.Bonsai, THREE = P.THREE; const op = await P.openResident('Duplex'); if (!op) { na('OPEN', 'served geometry not found'); return done(); }
  await P.tool(); const WG = w.WallGeom, CM = w.CutMove, act = () => O._geomOps().slice(0, O.cursor), row = i => act().find(o => o.id === i);
  const html = fs.readFileSync(path.join(P.MOD, 'modeller.html'), 'utf8'), cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('page code not found: ' + a); return html.slice(i, j); };
  const nop = () => { }, nextId = async () => { const r = (await O._ensureDb()).exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'); return Number(r[0].values[0][0]) + 1; };
  let _src = null; const insOpenAt = new Function('_nextOpId', 'setStat', 'toast', 'exitInsOpen', 'highlight', 'syncHistory', 'audioCue', 'getSrc', cut('async function insOpenAt(', "canvas.addEventListener('pointerdown'").replace('const src = _insSrc,', 'const src = getSrc(),') + '; return insOpenAt;')(nextId, nop, nop, nop, nop, nop, nop, () => _src);
  const commitMirror = new Function('THREE', 'setStat', 'toast', 'syncHistory', 'audioCue', 'applyModeCursor', cut('var _mirror = null;', 'function mirrorArm()') + cut('function _mirrorRider(', 'async function commitMirror(') + cut('async function commitMirror(', '\n}\n') + '\n}; return commitMirror;')(THREE, nop, nop, nop, nop, nop);
  // the source: the narrowest opening tied to a door and to a window, read from the data
  const cuts = act().filter(o => o.op_type === 'GEOM_CUT' && o.parameters.slide && o.parameters.slide.fillingFid != null), size = c => { const v = c.parameters.void, d = [0, 1].map(k => Math.abs(v.c2[k] - v.c1[k])); return Math.max(d[0], d[1]); };
  const pickSrc = cls => cuts.filter(c => (row(c.parameters.slide.fillingFid).parameters.ifc_class || '') === cls).sort((a, b) => size(a) - size(b) || a.id - b.id)[0], cW = pickSrc('IfcWindow'), cD = pickSrc('IfcDoor');
  if (!cW || !cD) { na('SOURCE', 'no door / window with its own opening'); return done(); }
  const arcWall = async (c, r, d0, d1, t, h) => { const q = WG.arcRow(c, [c[0] + r * Math.cos(rad(d0)), c[1] + r * Math.sin(rad(d0))], [c[0] + r * Math.cos(rad(d1)), c[1] + r * Math.sin(rad(d1))], { thickness: t, height: h || 3, typed: true }); return (await O.commitGesture([{ op_type: 'GEOM_WALL', params: q.row }])).ids[0]; };
  const vol = async i => (await B.queryFeatures([i], { volume: true })).volumes[i], at = (c, r, d, z) => [c[0] + r * Math.cos(rad(d)), c[1] + r * Math.sin(rad(d)), z || 1];
  // what a straight box through an annular band takes away: ∫ over its width of (√(ro² − x²) − √(ri² − x²)) dx, times its height
  const prim = (r, x) => (x * Math.sqrt(r * r - x * x) + r * r * Math.asin(x / r)) / 2, taken = (ri, ro, lo, hi, h) => h * (prim(ro, hi) - prim(ro, lo) - prim(ri, hi) + prim(ri, lo));
  // the source's opening in its own host: along its wall, relative to the filling's centre
  const facts = c => { const f = c.parameters.slide.fillingFid, fb = P.box(f), hb = P.box(c.parameters.parent), v = c.parameters.void, a = (hb[1] - hb[0]) < (hb[3] - hb[2]) ? 1 : 0, mid = (fb[2 * a] + fb[2 * a + 1]) / 2, k = 1 - a;
    return { f, a, lo: Math.min(v.c1[a], v.c2[a]) - mid, hi: Math.max(v.c1[a], v.c2[a]) - mid, h: Math.abs(v.c2[2] - v.c1[2]), sill: Math.min(v.c1[2], v.c2[2]) - hb[4], off: Math.abs((fb[2 * k] + fb[2 * k + 1]) / 2 - (hb[2 * k] + hb[2 * k + 1]) / 2), dz: (fb[4] + fb[5]) / 2 - hb[4], mesh: row(f).parameters.realGeomHash }; };
  const rc = new THREE.Raycaster(), hits = (i, a, b) => { const m = P.mesh(i); m.updateMatrixWorld(true); const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(); rc.set(A, D.normalize()); rc.far = L; const n = rc.intersectObject(m, false).length; rc.far = Infinity; return n; };
  // rays along the radius of the pick across the wall: over the opening (all must pass) and 3 cm outside each edge (all must hit)
  const openness = (wall, c, dir, F, ri, ro, sgn) => { const er = [Math.cos(rad(dir)), Math.sin(rad(dir))], et = [-er[1] * sgn, er[0] * sgn], z0 = P.box(wall)[4], ray = (x, z) => hits(wall, [c[0] + er[0] * (ri - 0.6) + et[0] * x, c[1] + er[1] * (ri - 0.6) + et[1] * x, z0 + z], [c[0] + er[0] * (ro + 0.6) + et[0] * x, c[1] + er[1] * (ro + 0.6) + et[1] * x, z0 + z]);
    let inside = 0, blocked = 0, outside = 0, thru = 0; for (let i = 0; i <= 10; i++) for (let k = 0; k <= 6; k++) { inside++; if (ray(F.lo + 0.02 + (F.hi - F.lo - 0.04) * i / 10, F.sill + 0.03 + (F.h - 0.06) * k / 6)) blocked++; }
    for (let k = 0; k <= 6; k++) for (const x of [F.lo - 0.03, F.hi + 0.03]) { outside++; if (!ray(x, F.sill + 0.03 + (F.h - 0.06) * k / 6)) thru++; } return { inside, blocked, outside, thru }; };
  const best = (wall, c, dir, F, ri, ro) => { const a = openness(wall, c, dir, F, ri, ro, 1), b = openness(wall, c, dir, F, ri, ro, -1); return a.blocked + a.thru <= b.blocked + b.thru ? a : b; };   // the source may stand either way round along the wall
  const radial = (i, c) => { const m = P.mesh(i), pa = m.geometry.attributes.position, b = P.box(i), W = Math.atan2((b[2] + b[3]) / 2 - c[1], (b[0] + b[1]) / 2 - c[0]), u = [Math.cos(W), Math.sin(W)]; let lo = [1e9, 1e9], hi = [-1e9, -1e9]; return { dir: k => { const e = [Math.cos(rad(k)), Math.sin(rad(k))]; lo = [1e9, 1e9]; hi = [-1e9, -1e9]; for (let j = 0; j < pa.count; j++) { const x = pa.getX(j) - c[0], y = pa.getY(j) - c[1], q = [x * e[0] + y * e[1], -x * e[1] + y * e[0]]; for (let s = 0; s < 2; s++) { lo[s] = Math.min(lo[s], q[s]); hi[s] = Math.max(hi[s], q[s]); } } return { r: (lo[0] + hi[0]) / 2, x: (lo[1] + hi[1]) / 2, deep: hi[0] - lo[0], wide: hi[1] - lo[1] }; }, u }; };

  for (const [what, c0] of [['window', cW], ['door', cD]]) {
    const F = facts(c0), C = [40, what === 'door' ? 20 : 0], r = 6, t = 0.3, wall = await arcWall(C, r, 10, 130, t), v0 = await vol(wall), n0 = act().length, dir = 57; _src = F.f;
    const R = await insOpenAt(wall, at(C, r - t / 2, dir)); if (!chk('C1 ' + what + ' into an arc wall: one gesture', !!(R && R.ids) && act().length === n0 + 3 && act().slice(n0).map(o => o.op_type).join() === 'GEOM_INSERT,GEOM_CUT,GEOM_LINK', R && R.refusal ? 'refused ' + R.refusal.kind : 'rot=' + (R.rotDeg || 0).toFixed(3))) continue;
    const v1 = await vol(wall), want = taken(r - t / 2, r + t / 2, F.lo, F.hi, F.h); chk('C1b the wall lost exactly its band inside the box', Math.abs(v0 - v1 - want) <= 1e-6 * want, 'lost=' + (v0 - v1).toFixed(8) + ' formula=' + want.toFixed(8));
    const o1 = best(wall, C, dir, F, r - t / 2, r + t / 2); chk('C2 the hole is open, the wall round it is not', !o1.blocked && !o1.thru, JSON.stringify(o1));
    const s = P.box(F.f), sd = [s[1] - s[0], s[3] - s[2]], q = radial(R.ids[0], C).dir(dir), b = P.box(R.ids[0]);
    chk('C3 the ' + what + ' stands in it, square to the radius', Math.abs(Math.abs(q.r - r) - F.off) <= 1e-5 && Math.abs(q.x) <= 1e-5 && Math.abs(q.wide - sd[F.a]) <= 1e-5 && Math.abs(q.deep - sd[1 - F.a]) <= 1e-5 && Math.abs((b[4] + b[5]) / 2 - F.dz) <= 1e-5 && row(R.ids[0]).parameters.realGeomHash === F.mesh, 'radius=' + q.r.toFixed(6) + ' centre line ' + r + ' source offset ' + F.off.toFixed(6) + ' along=' + q.x.toExponential(1) + ' wide=' + q.wide.toFixed(4) + '/' + sd[F.a].toFixed(4) + ' deep=' + q.deep.toFixed(4) + '/' + sd[1 - F.a].toFixed(4));
    if (what === 'door') continue;

    // C4 the pair moves together; undo; reopen
    const bx = JSON.stringify(P.boxes()); await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: wall, dx: 1.25, dy: -0.5, dz: 0, ride: 'derived' } }); const C2 = [C[0] + 1.25, C[1] - 0.5], o4 = best(wall, C2, dir, F, r - t / 2, r + t / 2), q4 = radial(R.ids[0], C2).dir(dir);
    await O.undo(); const back = JSON.stringify(P.boxes()) === bx, vf = await P.reopen(), v4 = await vol(wall);
    chk('C4 move the wall: door and hole follow; undo; reopen', !o4.blocked && !o4.thru && Math.abs(q4.r - q.r) <= 1e-5 && Math.abs(q4.x - q.x) <= 1e-5 && back && vf.ok && Math.abs(v4 - v1) <= 1e-9, JSON.stringify(o4) + ' undo=' + back + ' verify=' + vf.ok + ' volume ' + v1.toFixed(6) + ' = ' + v4.toFixed(6));
    // C5 the wall made thicker: the hole still goes through
    const th = await w.DesignerParam.commit(wall, 'thickness', 0.5), o5 = best(wall, C, dir, F, r - 0.25, r + 0.25), full = 0.5 * (6.25 ** 2 - 5.75 ** 2) * rad(120) * 3, w5 = full - taken(5.75, 6.25, F.lo, F.hi, F.h), v5 = await vol(wall);
    chk('C5 thickness 0.3 → 0.5: open, volume by formula', !!th.ok && !o5.blocked && !o5.thru && Math.abs(v5 - w5) <= 1e-6 * w5, JSON.stringify(o5) + ' volume=' + v5.toFixed(6) + ' formula=' + w5.toFixed(6)); await O.undo();
    // C6 a second one, and the refusals
    const deg2 = dir + 2 / r * 180 / Math.PI, R2 = await insOpenAt(wall, at(C, r, deg2)), o6 = R2.ids ? best(wall, C, deg2, F, r - t / 2, r + t / 2) : null, v6 = await vol(wall); chk('C6 a second one 2 m along the arc', !!R2.ids && !o6.blocked && !o6.thru && Math.abs(v1 - v6 - want) <= 1e-6 * want, JSON.stringify(o6));
    const tight = await arcWall([60, 0], 0.6, 0, 170, 0.2), low = await arcWall([70, 0], 6, 0, 90, 0.3, 1), n6 = act().length, kinds = [];
    for (const [i, p] of [[wall, at(C, r, dir + 2)], [wall, at(C, r, 11)], [tight, at([60, 0], 0.6, 90)], [low, at([70, 0], 6, 45, 0.5)]]) { const x = await insOpenAt(i, p); kinds.push(x.refusal ? x.refusal.kind : 'ok'); }
    chk('C6b refusals, 0 rows', kinds.join() === 'overlaps-opening,off-wall,curve-too-tight,off-height' && act().length === n6, kinds.join() + ' rows=' + (act().length - n6));
    // C7 a turned wall and a mirrored wall take one; a wall with one, mirrored, carries it
    const tw = await arcWall([40, 60], r, 0, 100, t); await O.commit({ op_type: 'GEOM_ROTATE', parameters: { parent: tw, drot: 35 } }); await O.commit({ op_type: 'GEOM_MIRROR', parameters: { line: [[30, 50], [31, 50.4]], members: [tw], riders: [] } });
    const pl = B.wallJoins(act()).place[tw], cc = WG.mapPt(pl, [40, 60]), p7 = WG.mapPt(pl, at([40, 60], r, 50)), dir7 = Math.atan2(p7[1] - cc[1], p7[0] - cc[0]) * 180 / Math.PI, R7 = await insOpenAt(tw, [p7[0], p7[1], 1]), o7 = R7.ids ? best(tw, cc, dir7, F, r - t / 2, r + t / 2) : null;
    chk('C7 a turned, then mirrored arc wall takes one', !!R7.ids && !o7.blocked && !o7.thru, (R7.refusal ? R7.refusal.kind : '') + JSON.stringify(o7));
    const M = await commitMirror([tw], [[60, 40], [60.5, 41.3]]), pl8 = B.wallJoins(act()).place[tw], c8 = WG.mapPt(pl8, [40, 60]), p8 = WG.mapPt(pl8, at([40, 60], r, 50)), dir8 = Math.atan2(p8[1] - c8[1], p8[0] - c8[0]) * 180 / Math.PI, o8 = best(tw, c8, dir8, F, r - t / 2, r + t / 2), q8 = radial(R7.ids[0], c8).dir(dir8), q7 = Math.abs(q8.r - r);
    chk('C7b mirrored with its window: hole open, window in it', !!M.ok && !o8.blocked && !o8.thru && Math.abs(q7 - F.off) <= 1e-4 && Math.abs(q8.x) <= 1e-4 && Math.abs(q8.wide - sd[F.a]) <= 1e-4, JSON.stringify(o8) + ' radius=' + q8.r.toFixed(5) + ' along=' + q8.x.toExponential(1) + ' wide=' + q8.wide.toFixed(4));
    // C8 the exported file: every curved wall's NET volume (the reader cuts the openings itself), the windows where the screen has them
    try { const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes, { CIRCLE_SEGMENTS: 96 }), V = {}, boxes = [];
      api.StreamAllMeshes(id, m => { const nm = api.GetLine(id, m.expressID).Name.value, bb = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; let S = 0; for (let i = 0; i < m.geometries.size(); i++) { const pg = m.geometries.get(i), G = api.GetGeometry(id, pg.geometryExpressID), vs = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), ix = api.GetIndexArray(G.GetIndexData(), G.GetIndexDataSize()), T4 = pg.flatTransformation;
        const g = k => { const x = vs[6 * ix[k]], y = vs[6 * ix[k] + 1], z = vs[6 * ix[k] + 2], q = u => T4[u] * x + T4[4 + u] * y + T4[8 + u] * z + T4[12 + u]; return [q(0), -q(2), q(1)]; }; for (let k = 0; k < ix.length; k += 3) { const a = g(k), d = g(k + 1), e = g(k + 2); [a, d, e].forEach(p => { for (let s = 0; s < 3; s++) { bb[2 * s] = Math.min(bb[2 * s], p[s]); bb[2 * s + 1] = Math.max(bb[2 * s + 1], p[s]); } }); const O3 = C; const A3 = [a[0] - O3[0], a[1] - O3[1], a[2]], D3 = [d[0] - O3[0], d[1] - O3[1], d[2]], E3 = [e[0] - O3[0], e[1] - O3[1], e[2]]; S += (A3[0] * (D3[1] * E3[2] - D3[2] * E3[1]) - A3[1] * (D3[0] * E3[2] - D3[2] * E3[0]) + A3[2] * (D3[0] * E3[1] - D3[1] * E3[0])) / 6; } } V[nm] = Math.abs(S); boxes.push(bb); });
      api.CloseModel(id); const res = []; for (const i of [wall, tw]) { const x = await vol(i); res.push([i, V['Wall ' + i], x, Math.abs((V['Wall ' + i] || 0) - x) / x]); }
      const lost = [R.ids[0], R2.ids[0], R7.ids[0]].filter(i => { const a = P.box(i); return !boxes.some(b => b.every((v, k) => Math.abs(v - a[k]) <= 2e-3)); });
      chk('C8 IFC read back: net wall volumes, windows in place', res.every(x => x[3] <= 3e-3) && !lost.length, res.map(x => '#' + x[0] + ' file=' + (x[1] || 0).toFixed(5) + ' solid=' + x[2].toFixed(5) + ' rel=' + x[3].toExponential(1)).join(' ') + ' windows_not_found=' + lost.length); } catch (e) { na('C8 IFC', String(e && e.stack || e)); }
  }
  done();
})().catch(e => { console.error('WITNESS ERROR ' + (e && e.stack || e)); fail++; done(); });
