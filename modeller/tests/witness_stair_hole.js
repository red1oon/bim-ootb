#!/usr/bin/env node
// PROVES: modeller/stair_geom.js the opening a stair needs in the floor above
// PROVES: modeller/bonsai_kernel.js stairHoles cuts a floor by the stair as it stands
// PROVES: modeller/designer_wall.js the Stair tool cuts the floor above in one action
// PROVES: modeller/bonsai_oplog.js a deleted stair takes its opening
/**
 * # ⚠ DO NOT REMOVE — W-STAIR-HOLE (prompts/SPEC_STAIRS.md §3a). Read the log after every run.
 * ISSUE: a stair led up to a closed floor. The opening is the flight's own plan, in the stair's own action, and follows the stair and the floor wherever either goes.
 * Node, no browser: the real tool, op-log, occt fold, level edit and IFC writer through node_page.js. Judged by the floor's volume (BRepGProp) against this file's own arithmetic, and by
 * straight-down probes through the floor's mesh: open inside the flight's plan, solid just outside it. RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const path = require('path'), SRC = process.env.MODELLER_SRC, T = '§STAIRHOLE-W ';
let pass = 0, fail = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; };
const close = (a, b, r) => Math.abs(a - b) <= (r || 1e-5) * Math.max(1, Math.abs(b)), J = JSON.stringify, f4 = x => (x == null ? x : +(+x).toFixed(4));
async function main() {
  const P = await require('./node_page.js').page({ src: SRC }), w = window, O = P.O, B = w.Bonsai;
  await O.setModelKey('stairhole_w'); await B.paramLib();
  const W = await P.tool(), DP = w.DesignerParam, u = {}, act = () => O._geomOps().slice(0, O.cursor), n = () => act().length, row = f => act().find(o => o.id === f), vol = async f => (await B.queryFeatures([f], { volume: true })).volumes[f];
  const field = () => { const e = { value: '', style: {}, options: [], querySelector: () => ({ textContent: '' }) }; let h = '';
    Object.defineProperty(e, 'innerHTML', { get: () => h, set: v => { h = v; e.options = [...v.matchAll(/<option value="([^"]*)"/g)].map(m => ({ value: m[1] })); if (!e.options.some(o => o.value === e.value)) e.value = ''; } }); return e; };
  ['mode', 'kind', 't', 'h', 'st', 'so', 'rt', 'rp', 'ro', 'rz', 'cs', 'len', 'ang', 'ty', 'tname', 'tlay', 'lv', 'lname', 'lz', 'lset', 'top'].forEach(k => { u[k] = field(); });
  W._ui = u; W._stRef = w.StairGeom.defaultsOf(require(path.join(P.MOD, 'element_defaults.json')));
  W.toggle(true, { btns: {} }, 'stair'); await new Promise(z => setTimeout(z, 50)); W._fillTypes();
  const g = (await O.commitGesture([{ op_type: 'GEOM_LEVEL', params: { name: 'G', z: 0, elevation: 0, source: { typed: true } } }, { op_type: 'GEOM_LEVEL', params: { name: 'L1', z: 3, elevation: 3, source: { typed: true } } }])).ids;
  W._fillLevels(); u.lv.value = String(g[0]); u.cs.value = '0.2x0.25x0.9';
  const draw = async (a, d) => { await W.addStair(a[0], a[1]); const r = await W.addStair(a[0] + 2 * d[0], a[1] + 2 * d[1]); W._fillTypes(); return r; };
  const slab = (x0, y0, x1, y1, top, t, lv) => ({ op_type: 'GEOM_SLAB', params: Object.assign({ boundary: { points: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, thickness: t, base: { z: top }, kind: 'floor', ifc_class: 'IfcSlab', predefined_type: 'FLOOR' }, lv != null ? { level: lv } : {}) });
  // this file's own arithmetic: 3.0 m at a 200 limit = 15 risers, 14 treads of 250 = 3.5 m
  const RUN = 3.5, WID = 0.9, plan = (a, d, run, wid) => (s, t) => [a[0] + d[0] * s * run - d[1] * t * wid / 2, a[1] + d[1] * s * run + d[0] * t * wid / 2];
  // a straight-down line through a floor's mesh: how many triangles it crosses (0 = open)
  const hits = (f, q) => { const m = B.meshFor(f); if (!m) return -1; const p = m.geometry.attributes.position, ix = m.geometry.index, N = ix ? ix.count : p.count; let c = 0; m.updateMatrixWorld(true); const v = new P.THREE.Vector3(), at = k => { v.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(m.matrixWorld); return [v.x, v.y]; };
    for (let k = 0; k < N; k += 3) { const a = at(k), b = at(k + 1), e = at(k + 2), s = (i, j) => (q[0] - j[0]) * (i[1] - j[1]) - (i[0] - j[0]) * (q[1] - j[1]), x = s(a, b), y = s(b, e), z = s(e, a); if ((x > 1e-12 && y > 1e-12 && z > 1e-12) || (x < -1e-12 && y < -1e-12 && z < -1e-12)) c++; } return c; };
  // open at 9 places inside the plan (up to 1 cm from its edges), solid at 6 places 1 cm outside it (irregular offsets: never on a mesh diagonal by construction of the grid)
  const probe = (f, pl, run, wid) => { const e = 0.01, a = 2 * e / wid, b = e / run, IN = [[b, -1 + a], [b, 1 - a], [1 - b, -1 + a], [1 - b, 1 - a], [0.513, 0.037], [0.271, 0.613], [0.733, -0.571], [0.487, 1 - a], [0.519, -1 + a]], OUT = [[-b, 0.137], [1 + b, 0.113], [0.317, 1 + a], [0.683, 1 + a], [0.291, -1 - a], [0.711, -1 - a]];
    const i = IN.map(q => hits(f, pl(q[0], q[1]))), o = OUT.map(q => hits(f, pl(q[0], q[1]))); return { ok: i.every(c => c === 0) && o.every(c => c > 0), i, o }; };   // (an opened floor may end beside the flight: H10 compares its outside with what stood there before)

  // H1 the stair at 0, 90 and 30 degrees under a whole floor of 0.2 m
  const dirs = [[1, 0], [0, 1], [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]], fl = (await O.commitGesture([0, 1, 2].map(i => slab(20 * i, 0, 20 * i + 12, 12, 3, 0.2, g[1])).concat([0, 1, 2].map(i => slab(20 * i, 0, 20 * i + 12, 12, 0, 0.2, g[0]))))).ids, st = [], FULL = 12 * 12 * 0.2, HOLE = RUN * WID * 0.2, n1 = n();
  for (let i = 0; i < 3; i++) {
    const a = [20 * i + 4, 4], r = await draw(a, dirs[i]); if (!r.ok) { chk('H1 the stair is placed', false, J(r)); return; } st.push(r.ids[0]);
    const v = await vol(fl[i]), pr = probe(fl[i], plan(a, dirs[i], RUN, WID), RUN, WID);
    chk('H1 at ' + [0, 90, 30][i] + ' degrees: the floor above lost the flight\'s plan, run x width, and nothing else', close(v, FULL - HOLE) && pr.ok, 'volume=' + v.toFixed(6) + ' want=' + (FULL - HOLE).toFixed(6) + ' inside=' + pr.i + ' outside=' + pr.o);
    chk('H1 the floor it stands on is whole, and nothing is flagged', close(await vol(fl[3 + i]), FULL) && r.fit && r.fit.said.length === 0, 'said=' + J(r.fit && r.fit.said));
  }
  const cuts = () => act().filter(o => o.op_type === 'GEOM_CUT');
  chk('H1 one cut row per stair, named to it, in its own action', cuts().length === 3 && cuts().every((c, i) => c.parameters.stair === st[i] && c.parameters.parent === fl[i]) && n() === n1 + 3 + 1 + 3, 'cuts=' + J(cuts().map(c => [c.parameters.parent, c.parameters.stair])) + ' rows=+' + (n() - n1) + ' (3 stairs, 1 type, 3 cuts)');

  // H2 one undo takes both, redo gives both back
  await O.undo(); const uv = await vol(fl[2]), un = !!row(st[2]); await O.redo(); const rv = await vol(fl[2]);
  chk('H2 one Ctrl+Z takes the stair and its opening; redo gives both', close(uv, FULL) && !un && close(rv, FULL - HOLE) && !!row(st[2]), 'undone=' + uv.toFixed(6) + ' redone=' + rv.toFixed(6));

  // H3 the stair changes: its width, then its type's tread
  const e1 = await DP.commitTyped(st[0], 'w=1.2', {}), v1 = await vol(fl[0]), p1 = probe(fl[0], plan([4, 4], dirs[0], RUN, 1.2), RUN, 1.2);
  chk('H3 w=1.2 on the stair: its opening is 1.2 wide, the others are as they were', e1.ok && close(v1, FULL - RUN * 1.2 * 0.2) && p1.ok && close(await vol(fl[1]), FULL - HOLE), 'volume=' + v1.toFixed(6) + ' want=' + (FULL - RUN * 1.2 * 0.2).toFixed(6) + ' inside=' + p1.i + ' outside=' + p1.o);
  const e2 = await DP.commitTypeTyped(st[1], 'tread=0.28', {}), r28 = 14 * 0.28, v2 = await vol(fl[2]), p2 = probe(fl[2], plan([44, 4], dirs[2], r28, WID), r28, WID);
  chk('H3 tread=0.28 on the type: every opening is as long as the new flight', e2.ok && close(v2, FULL - r28 * WID * 0.2) && p2.ok && close(await vol(fl[0]), FULL - r28 * 1.2 * 0.2), 'volume=' + v2.toFixed(6) + ' want=' + (FULL - r28 * WID * 0.2).toFixed(6) + ' ' + (e2.reason || ''));
  await O.undo(); await O.undo();

  // H4 the stair is moved, then turned: the opening goes with it
  await O.commitGesture([{ op_type: 'GEOM_MOVE', params: { parent: st[0], dx: 1.5, dy: 2.25, dz: 0 } }]); const v4 = await vol(fl[0]), p4 = probe(fl[0], plan([5.5, 6.25], dirs[0], RUN, WID), RUN, WID), old = hits(fl[0], [4.6, 4.03]);
  chk('H4 the stair moved by (1.5, 2.25): the opening is over it, the old place is closed', close(v4, FULL - HOLE) && p4.ok && old > 0, 'volume=' + v4.toFixed(6) + ' inside=' + p4.i + ' outside=' + p4.o + ' old place=' + old);
  await O.commitGesture([{ op_type: 'GEOM_ROTATE', params: { parent: st[0], drot: 40 } }]); const t = 40 * Math.PI / 180, d5 = [Math.cos(t), Math.sin(t)], c5 = [5.5 + RUN / 2, 6.25], a5 = [c5[0] - d5[0] * RUN / 2, c5[1] - d5[1] * RUN / 2], v5 = await vol(fl[0]), p5 = probe(fl[0], plan(a5, d5, RUN, WID), RUN, WID), b5 = P.box(st[0]);
  chk('H4 then turned by 40 degrees: the opening is turned with it', close(v5, FULL - HOLE) && p5.ok && close(b5[0], Math.min(a5[0], a5[0] - d5[1] * WID / 2), 1e-3), 'volume=' + v5.toFixed(6) + ' inside=' + p5.i + ' outside=' + p5.o + ' stair x from ' + f4(b5[0]));
  await O.undo(); await O.undo();

  // H5 the floor is moved: the opening stays over the stair
  await O.commitGesture([{ op_type: 'GEOM_MOVE', params: { parent: fl[1], dx: -1.25, dy: 0.75, dz: 0 } }]); const v6 = await vol(fl[1]), p6 = probe(fl[1], plan([24, 4], dirs[1], RUN, WID), RUN, WID), bx = P.box(fl[1]);
  chk('H5 the floor moved by (-1.25, 0.75): the opening stays over the stair', close(v6, FULL - HOLE) && p6.ok && close(bx[0], 18.75) && close(bx[2], 0.75), 'volume=' + v6.toFixed(6) + ' inside=' + p6.i + ' outside=' + p6.o + ' floor from ' + f4(bx[0]) + ',' + f4(bx[2]));
  await O.undo();

  // H6 the level above goes up: the floor with it, the steps counted again, the opening as long as the new flight (3.6 m: 18 risers, 17 treads)
  const s6 = await W.setLevel(String(g[1]), 'z=3.6'), r6 = 17 * 0.25, v7 = await vol(fl[2]), p7 = probe(fl[2], plan([44, 4], dirs[2], r6, WID), r6, WID), b7 = P.box(fl[2]);
  chk('H6 the level above raised to 3.6: 18 risers, the opening 4.25 long in the floor at its new height', s6.ok && close(v7, FULL - r6 * WID * 0.2) && p7.ok && close(b7[5], 3.6), 'volume=' + v7.toFixed(6) + ' want=' + (FULL - r6 * WID * 0.2).toFixed(6) + ' floor top=' + f4(b7[5]) + ' ' + (s6.reason || ''));
  await O.undo();

  // H7 a structural slab and its finish: both cut. A stair whose top lands at the floor's edge: nothing to cut
  const two = (await O.commitGesture([slab(0, 20, 12, 32, 2.95, 0.15, g[1]), slab(0, 20, 12, 32, 3, 0.05, g[1]), slab(27.5, 20, 40, 32, 3, 0.2, g[1])])).ids, q1 = await draw([4, 26], [1, 0]), q2 = await draw([24, 26], [1, 0]);
  chk('H7 a slab and its finish are both cut', J(q1.holes) === J([two[0], two[1]]) && close(await vol(two[0]), 144 * 0.15 - RUN * WID * 0.15) && close(await vol(two[1]), 144 * 0.05 - RUN * WID * 0.05), 'cut=' + J(q1.holes) + ' volumes=' + f4(await vol(two[0])) + ',' + f4(await vol(two[1])));
  chk('H7 a floor that begins where the stair arrives is not cut', q2.ok && J(q2.holes) === '[]' && close(await vol(two[2]), 12.5 * 12 * 0.2), 'cut=' + J(q2.holes));

  // H8 save and reopen; the IFC file
  const before = await vol(fl[2]), vf = await P.reopen(), after = await vol(fl[2]);
  chk('H8 saved and reopened: the same opening', vf.ok && close(before, after, 1e-9) && close(after, FULL - HOLE), 'chain ok=' + vf.ok + ' ' + before.toFixed(6) + ' then ' + after.toFixed(6));
  const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes), I = w.WebIFC, ids = q => { const v = api.GetLineIDsWithType(id, q), o = []; for (let i = 0; i < v.size(); i++) o.push(v.get(i)); return o; };
  const mv = c => { const m = api.GetFlatMesh(id, c); let s = 0; for (let k = 0; k < m.geometries.size(); k++) { const pg = m.geometries.get(k), G = api.GetGeometry(id, pg.geometryExpressID), V = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), N = api.GetIndexArray(G.GetIndexData(), G.GetIndexDataSize()), A = i => [V[6 * i], V[6 * i + 1], V[6 * i + 2]];
    for (let i = 0; i < N.length; i += 3) { const a = A(N[i]), b = A(N[i + 1]), e = A(N[i + 2]); s += (a[0] * (b[1] * e[2] - b[2] * e[1]) - a[1] * (b[0] * e[2] - b[2] * e[0]) + a[2] * (b[0] * e[1] - b[1] * e[0])) / 6; } } return Math.abs(s); };
  const slabs = ids(I.IFCSLAB), rel = ids(I.IFCRELVOIDSELEMENT).map(i => api.GetLine(id, i)), sv = slabs.map(mv), want = [FULL - HOLE, FULL - HOLE, FULL - HOLE, 144 * 0.15 - RUN * WID * 0.15, 144 * 0.05 - RUN * WID * 0.05];
  chk('H8 the IFC file: 5 openings, each voiding its floor, none filled by the stair; each floor\'s body has its hole', ids(I.IFCOPENINGELEMENT).length === 5 && rel.length === 5 && rel.every(l => slabs.indexOf(l.RelatingBuildingElement.value) >= 0) && ids(I.IFCRELFILLSELEMENT).length === 0 && want.every(x => sv.some(y => close(x, y, 1e-4))),
    'openings=' + ids(I.IFCOPENINGELEMENT).length + ' voids=' + rel.length + ' fills=' + ids(I.IFCRELFILLSELEMENT).length + ' slab volumes=' + sv.map(f4) + ' want=' + want.map(f4));

  // H9 deleting
  await O.deleteFeature(st[2]); const d1 = await vol(fl[2]), c1 = cuts().length; await O.deleteFeature(fl[1]);
  chk('H9 the stair deleted: its floor is whole again; the floor deleted: its stair stands', close(d1, FULL) && c1 === 4 && !row(st[2]) && !row(fl[1]) && !!row(st[1]) && !!B.meshFor(st[1]), 'floor=' + d1.toFixed(6) + ' cuts left=' + c1 + ' then ' + cuts().length);

  // H11 H12 (SPEC_STAIRS.md §3c) a ceiling hangs under the floor above, and a floor finish drawn as a covering lies on the floor the stair stands on.
  // The ceiling is opened with the floor (it was left whole: the stair led up into it); the covering at the foot is left alone. This file's arithmetic: 12 x 12 x 0.02 less run x width x 0.02.
  const ceil = (x0, y0, x1, y1, under, t) => ({ op_type: 'GEOM_SLAB', params: { boundary: { points: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, thickness: t, base: { z: 0 }, offset: under, kind: 'ceiling', ifc_class: 'IfcCovering', predefined_type: 'CEILING', level: g[0] } });
  const cl = (await O.commitGesture([slab(0, 40, 12, 52, 3, 0.2, g[1]), slab(0, 40, 12, 52, 0, 0.2, g[0]), ceil(0, 40, 12, 52, 2.6, 0.02), ceil(0, 40, 12, 52, 0.01, 0.02)])).ids, cb = [P.box(cl[2]), P.box(cl[3])];
  u.ty.value = ''; u.cs.value = '0.2x0.25x0.9'; const q11 = await draw([4, 46], [1, 0]), CFULL = 144 * 0.02, v11 = [await vol(cl[0]), await vol(cl[2]), await vol(cl[3])], p11 = q11.ok && probe(cl[2], plan([4, 46], [1, 0], RUN, WID), RUN, WID), c11 = cuts().filter(c => q11.ok && c.parameters.stair === q11.ids[0]);
  chk('H11 a ceiling under the floor above is opened with it: both cut by the flight\'s plan, the ceiling\'s row says what it is', q11.ok && J(q11.holes.slice().sort()) === J([cl[0], cl[2]].sort()) && close(v11[0], FULL - HOLE) && close(v11[1], CFULL - RUN * WID * 0.02) && p11.ok && close(cb[0][4], 2.6, 1e-6) && c11.length === 2 && c11.filter(c => c.parameters.host_kind === 'ceiling' && c.parameters.parent === cl[2]).length === 1 && q11.fit.said.length === 0 && q11.fit.ceilings === 1,
    'cut=' + J(q11.holes) + ' floor=#' + cl[0] + ' ceiling=#' + cl[2] + ' (underside ' + f4(cb[0][4]) + ') volumes floor=' + f4(v11[0]) + ' ceiling=' + (v11[1] == null ? v11[1] : v11[1].toFixed(6)) + ' want=' + (CFULL - RUN * WID * 0.02).toFixed(6) + ' inside=' + (p11 && p11.i) + ' outside=' + (p11 && p11.o) + ' said=' + J(q11.fit && q11.fit.said) + ' ' + (q11.reason || ''));
  chk('H12 a covering on the floor the stair stands on is not cut', q11.ok && q11.holes.indexOf(cl[3]) < 0 && close(v11[2], CFULL) && cb[1][4] < 0.05, 'cut=' + J(q11.holes) + ' covering=#' + cl[3] + ' (underside ' + f4(cb[1][4]) + ') volume=' + (v11[2] == null ? v11[2] : v11[2].toFixed(6)) + ' want=' + CFULL.toFixed(6));
  { const out2 = await B.ifc.build(), id2 = api.OpenModel(out2.bytes), ids2 = q => { const v = api.GetLineIDsWithType(id2, q), o = []; for (let i = 0; i < v.size(); i++) o.push(v.get(i)); return o; }, cov = ids2(I.IFCCOVERING), rel2 = ids2(I.IFCRELVOIDSELEMENT).map(i => api.GetLine(id2, i)), onCov = rel2.filter(l => cov.indexOf(l.RelatingBuildingElement.value) >= 0).length;
    chk('H11 the IFC file: one opening voids the ceiling (an IfcCovering), none voids the covering at the foot', cov.length === 2 && onCov === 1 && ids2(I.IFCRELFILLSELEMENT).length === 0, 'coverings=' + cov.length + ' voids on a covering=' + onCov + ' voids in all=' + rel2.length); }

  // H10 an opened building's floors: cut where the program can, named where it cannot, the stair placed in both cases
  for (const key2 of ['SampleHouse', 'Duplex']) {
    const R = await P.openResident(key2); if (!R) { chk('H10 ' + key2 + ' opened', false, 'its geometry file is not there'); continue; }
    const F = act().filter(o => o.op_type === 'GEOM_INSERT' && /^IfcSlab/.test(o.parameters.ifc_class || '')), can = F.filter(o => B.canCut(o));
    console.log(T + 'NOTE ' + key2 + ' slabs=' + F.length + ' can-be-cut=' + can.length + ' of them: ' + J(F.map(o => [o.id, B.canCut(o), (P.box(o.id) || []).map(f4)])));
    if (!F.length) { chk('H10 ' + key2 + ' has a floor to judge', false, 'none'); continue; }
    for (const [kind, list] of [['cut', can], ['named', F.filter(o => !B.canCut(o))]]) {
      const f = list.map(o => ({ o, b: P.box(o.id) })).filter(q => q.b && q.b[1] - q.b[0] > 4.5 && q.b[3] - q.b[2] > 2).sort((p, q) => q.b[5] - p.b[5])[0]; if (!f) { console.log(T + 'NOTE ' + key2 + ' no ' + kind + ' floor large enough: not judged'); continue; }
      const L = (await O.commitGesture([{ op_type: 'GEOM_LEVEL', params: { name: 'w0', z: f.b[5] - 3, elevation: 0, source: { typed: true } } }, { op_type: 'GEOM_LEVEL', params: { name: 'w1', z: f.b[5], elevation: 0, source: { typed: true } } }])).ids;
      const _a = W._activeLevel, _n = W._nextLevel; W._activeLevel = () => ({ key: L[0], name: 'w0', z: f.b[5] - 3 }); W._nextLevel = () => ({ key: L[1], name: 'w1', z: f.b[5] }); u.ty.value = ''; u.cs.value = '0.2x0.25x0.9';
      const at = [(f.b[0] + f.b[1]) / 2 - RUN / 2, (f.b[2] + f.b[3]) / 2], was = probe(f.o.id, plan(at, [1, 0], RUN, WID), RUN, WID), r = await draw(at, [1, 0]); W._activeLevel = _a; W._nextLevel = _n;
      if (kind === 'cut') { const p = r.ok && probe(f.o.id, plan(at, [1, 0], RUN, WID), RUN, WID); chk('H10 ' + key2 + ' floor #' + f.o.id + ' (a box): cut under the hand of the same tool', r.ok && r.holes.indexOf(f.o.id) >= 0 && was.i.some(c => c > 0) && p.i.every(c => c === 0) && J(p.o) === J(was.o) && p.o.filter(c => c > 0).length >= 3, 'cut=' + J(r.holes) + ' inside ' + was.i + ' -> ' + (p && p.i) + ' outside ' + was.o + ' -> ' + (p && p.o) + ' ' + (r.reason || '')); }
      else chk('H10 ' + key2 + ' floor #' + f.o.id + ' (not a box): the stair stands, the floor is named', r.ok && r.holes.indexOf(f.o.id) < 0 && r.fit && r.fit.said.some(s => s.indexOf('#' + f.o.id) >= 0 && /cannot be cut/.test(s)), 'said=' + J(r.fit && r.fit.said) + ' ' + (r.reason || ''));
    }
  }
}
main().catch(e => { console.log(T + 'FAIL ERROR | ' + String(e && e.stack || e).slice(0, 900).replace(/\n/g, ' ')); fail++; }).then(() => { console.log(T + 'RESULT pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE')); process.exit(fail ? 1 : 0); });
