#!/usr/bin/env node
// PROVES: modeller/stair_geom.js a drawn stair's count and solid and file
// PROVES: modeller/designer_wall.js the Stair tool
// PROVES: modeller/level_geom.js a stair's rise follows its levels
// PROVES: modeller/designer_param.js a stair's width and its type
// PROVES: modeller/bonsai_kernel_worker.js a drawn solid's normals are on the side its faces face
/**
 * # ⚠ DO NOT REMOVE — W-STAIR (prompts/SPEC_STAIRS.md). Read the log after every run.
 * ISSUE: a storey could not be reached: the Modeller had no stair. A stair is one straight flight between two levels; its steps are counted from the type's highest riser.
 * Node, no browser: the real tool, op-log, occt fold, level edit and IFC writer through node_page.js. Stood in: the tool's fields and the click (the witness hands over the plan points); the
 * defaults table is read from element_defaults.json, the file the page fetches. Clicks in a real page: witness_stair_page.js. RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const path = require('path'), SRC = process.env.MODELLER_SRC, T = '§STAIR-W ';
let pass = 0, fail = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; };
const close = (a, b, r) => Math.abs(a - b) <= (r || 1e-6) * Math.max(1, Math.abs(b)), J = JSON.stringify, rd = b => b && b.map(v => +v.toFixed(4));
// the witness's own arithmetic (not stair_geom.js): n risers, the outline's area = the steps' area less the triangle under the sloped underside
const calc = (rise, maxR, g, waist) => { const n = Math.max(2, Math.ceil(rise / maxR - 1e-9)), r = rise / n, run = (n - 1) * g, v = waist * Math.sqrt(1 + (r / g) * (r / g)), s0 = v * g / r, zr = (n - 1) * r;
  return { n, r, run, zr, area: g * r * n * (n - 1) / 2 - (run - s0) * (zr - v) / 2 }; };
async function main() {
  const P = await require('./node_page.js').page({ src: SRC }), w = window, O = P.O, B = w.Bonsai;
  await O.setModelKey('stair_w'); await B.paramLib();
  const W = await P.tool(), SG = w.StairGeom, DP = w.DesignerParam, u = {}, act = () => O._geomOps().slice(0, O.cursor), n = () => act().length, row = f => act().find(o => o.id === f), vol = async f => (await B.queryFeatures([f], { volume: true })).volumes[f];
  if (!chk('S0 the tool and its geometry are there', !!(SG && W.addStair), 'StairGeom=' + !!SG + ' addStair=' + !!W.addStair)) return;
  const field = () => { const e = { value: '', style: {}, options: [], querySelector: () => ({ textContent: '' }) }; let h = '';
    Object.defineProperty(e, 'innerHTML', { get: () => h, set: v => { h = v; e.options = [...v.matchAll(/<option value="([^"]*)"/g)].map(m => ({ value: m[1] })); if (!e.options.some(o => o.value === e.value)) e.value = ''; } }); return e; };
  ['mode', 'kind', 't', 'h', 'st', 'so', 'rt', 'rp', 'ro', 'rz', 'cs', 'len', 'ang', 'ty', 'tname', 'tlay', 'lv', 'lname', 'lz', 'lset', 'top'].forEach(k => { u[k] = field(); });
  W._ui = u; const TAB = SG.defaultsOf(require(path.join(P.MOD, 'element_defaults.json'))); W._stRef = TAB;
  W.toggle(true, { btns: {} }, 'stair'); await new Promise(z => setTimeout(z, 50)); W._fillTypes();
  const draw = async (a, b) => { await W.addStair(a[0], a[1]); return W.addStair(b[0], b[1]); };

  // S1 the count rule, by itself
  const c1 = [[3.0, 0.2, 15], [3.05, 0.2, 16], [3.1, 0.2, 16], [3.05, 0.175, 18], [0.3, 0.2, 2]].map(q => [SG.count(q[0], q[1]), q[2]]);
  chk('S1 the fewest risers at or under the limit', c1.every(q => q[0] === q[1]), 'got=' + c1.map(q => q[0]) + ' want=' + c1.map(q => q[1]));
  chk('S1 the table gives the four values of a stair with no type', TAB.max_riser === 0.175 && TAB.going === 0.25 && TAB.width === 1 && TAB.waist === 0.15, J(TAB));

  // S7 refusals: nothing is written
  const noLv = await draw([0, 0], [1, 0]); u.cs.value = '0.2xx'; const bad = await W.addStair(0, 0); u.cs.value = '';
  const g = (await O.commitGesture([{ op_type: 'GEOM_LEVEL', params: { name: 'G', z: 0, elevation: 0, source: { typed: true } } }, { op_type: 'GEOM_LEVEL', params: { name: 'L1', z: 3.05, elevation: 3.05, source: { typed: true } } }])).ids;
  W._fillLevels(); const n0 = n(); u.lv.value = String(g[1]); const noTop = await draw([0, 0], [1, 0]); u.lv.value = String(g[0]); const same = await draw([1, 1], [1, 1.001]);
  chk('S7 no level, a nonsense type, no level above, both clicks on one point: refused, nothing written', noLv.reason === 'no-rise' && bad.reason === 'value-out-of-range' && noTop.reason === 'no-rise' && same.reason === 'no-direction' && n() === n0, [noLv.reason, bad.reason, noTop.reason, same.reason] + ' rows=' + (n() - n0));

  // S2 S4 typed 0.2x0.25x0.914 (the Duplex stair's own type and width), in three directions
  u.cs.value = '0.2x0.25x0.914'; const D = calc(3.05, 0.2, 0.25, TAB.waist), dirs = [[1, 0], [0, 1], [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]], got = [], rows0 = n();
  for (let i = 0; i < 3; i++) { const a = [10 * i, 20], r = await draw(a, [a[0] + 2 * dirs[i][0], a[1] + 2 * dirs[i][1]]); W._fillTypes(); if (r.ok) got.push(r.ids[0]); else console.log(T + 'refused ' + J(r)); }
  if (!chk('S4 the first stair writes its type, the next two are one row each', got.length === 3 && n() === rows0 + 4, 'stairs=' + got.length + ' rows=' + (n() - rows0))) return;
  const R0 = row(got[0]).parameters, R1 = row(got[1]).parameters;
  chk('S4 a typed stair names its type and leaves its values to it; the under-step thickness is from the table', R0.typeRef != null && R0.typeRef === R1.typeRef && R0.max_riser === undefined && R0.going === undefined && R0.width === undefined && R0.waist === TAB.waist && J(R0.defaults) === '["waist"]',
    'typeRef=' + R0.typeRef + ',' + R1.typeRef + ' row keys=' + Object.keys(R0).sort() + ' defaults=' + J(R0.defaults));
  chk('S3 the Duplex case: 3.05 m at a 200 limit and 250 treads', D.n === 16 && close(D.r, 0.190625) && close(D.run, 3.75) && Math.abs(D.run - 3.772) < 0.03, 'risers=' + D.n + ' riser=' + D.r + ' run=' + D.run + ' (the file\'s flight: 3.772)');
  for (let i = 0; i < 3; i++) {
    const a = [10 * i, 20], [ux, uy] = dirs[i], hw = 0.457, v = await vol(got[i]), box = P.box(got[i]), ex = [a[0], a[0] + ux * D.run], ey = [a[1], a[1] + uy * D.run];
    const want = [Math.min(...ex) - Math.abs(uy) * hw, Math.max(...ex) + Math.abs(uy) * hw, Math.min(...ey) - Math.abs(ux) * hw, Math.max(...ey) + Math.abs(ux) * hw, 0, D.zr];
    chk('S2 at ' + [0, 90, 30][i] + ' degrees: the outline x the width, its top one riser under the floor', close(v, D.area * 0.914, 1e-5) && box.every((q, k) => Math.abs(q - want[k]) < 1e-3), 'volume=' + v.toFixed(6) + ' want=' + (D.area * 0.914).toFixed(6) + ' box=' + rd(box) + ' want=' + rd(want));
  }

  // S5 no type: the table, said on the row
  u.ty.value = ''; u.cs.value = ''; const t = await draw([40, 20], [41, 20]), Rt = t.ok ? row(t.ids[0]).parameters : {}, Dt = calc(3.05, TAB.max_riser, TAB.going, TAB.waist), vt = t.ok ? await vol(t.ids[0]) : NaN;
  chk('S5 no type: the table\'s four values, each named on the row', t.ok && Rt.typeRef === undefined && J(Rt.defaults) === '["max_riser","going","width","waist"]' && Dt.n === 18 && close(vt, Dt.area * TAB.width, 1e-5), 'defaults=' + J(Rt.defaults) + ' risers=' + Dt.n + ' volume=' + vt + ' want=' + Dt.area * TAB.width + ' ' + (t.reason || ''));

  // S6 the levels: the top level up, then the foot's level up
  const f0 = got[0], s1 = await W.setLevel(String(g[1]), 'z=3.5'), A1 = calc(3.5, 0.2, 0.25, TAB.waist), v1 = await vol(f0), b1 = P.box(f0);
  chk('S6 the level above raised to 3.5: counted again', s1.ok && A1.n === 18 && close(v1, A1.area * 0.914, 1e-5) && close(b1[5], A1.zr, 1e-5) && close(b1[1] - b1[0], A1.run, 1e-5), 'risers 16 → ' + A1.n + ' volume=' + v1.toFixed(6) + ' want=' + (A1.area * 0.914).toFixed(6) + ' top=' + b1[5].toFixed(4) + ' run=' + (b1[1] - b1[0]).toFixed(4) + ' ' + (s1.reason || ''));
  const s0 = await W.setLevel(String(g[0]), 'z=0.5'), A2 = calc(3.0, 0.2, 0.25, TAB.waist), v2 = await vol(f0), b2 = P.box(f0);
  chk('S6 its own level raised to 0.5: its foot follows, 15 risers of 200', s0.ok && A2.n === 15 && close(A2.r, 0.2) && close(v2, A2.area * 0.914, 1e-5) && close(b2[4], 0.5, 1e-5) && close(b2[5], 0.5 + A2.zr, 1e-5), 'risers=' + A2.n + ' volume=' + v2.toFixed(6) + ' want=' + (A2.area * 0.914).toFixed(6) + ' z=' + b2[4].toFixed(4) + '..' + b2[5].toFixed(4) + ' ' + (s0.reason || ''));

  // S8 typed edits
  const hh = await DP.commitTyped(f0, 'h=2', {}), ww = await DP.commitTyped(f0, 'w=1.2', {}), v3 = await vol(f0), b3 = P.box(f0);
  chk('S8 w=1.2 widens it; h= is refused (the rise follows the levels)', hh.ok === false && ww.ok && close(v3, A2.area * 1.2, 1e-5) && close(b3[3] - b3[2], 1.2, 1e-5), 'h=' + hh.reason + ' volume=' + v3.toFixed(6) + ' want=' + (A2.area * 1.2).toFixed(6) + ' width=' + (b3[3] - b3[2]).toFixed(4) + ' ' + (ww.reason || ''));

  // S9 undo, redo, save and reopen
  const e0 = n(); await O.undo(); const vu = await vol(f0); await O.redo(); const vr = await vol(f0), vf = await P.reopen(), vo = await vol(f0), vo1 = await vol(got[1]);
  chk('S9 undo, redo, save and reopen', close(vu, A2.area * 0.914, 1e-5) && close(vr, v3) && n() === e0 && vf.ok && close(vo, v3) && close(vo1, A2.area * 0.914, 1e-5), 'undo=' + vu.toFixed(6) + ' redo=' + vr.toFixed(6) + ' chain ok=' + vf.ok + ' reopened=' + vo.toFixed(6) + ',' + vo1.toFixed(6));

  // S10 the IFC file: a stair holding one flight
  const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes), I = w.WebIFC, ids = q => { const v = api.GetLineIDsWithType(id, q), o = []; for (let i = 0; i < v.size(); i++) o.push(v.get(i)); return o; };
  const fbox = {}, meshVol = c => { const m = api.GetFlatMesh(id, c), bx = fbox[c] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]; let s = 0; for (let g2 = 0; g2 < m.geometries.size(); g2++) { const pg = m.geometries.get(g2), G = api.GetGeometry(id, pg.geometryExpressID), V = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), N = api.GetIndexArray(G.GetIndexData(), G.GetIndexDataSize()), M = pg.flatTransformation, at = k => { const x = V[6 * k], y = V[6 * k + 1], z = V[6 * k + 2]; return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]; };
    for (let k = 0; k < N.length; k++) { const p = at(N[k]), q = [p[0], -p[2], p[1]]; for (let d = 0; d < 3; d++) { bx[2 * d] = Math.min(bx[2 * d], q[d]); bx[2 * d + 1] = Math.max(bx[2 * d + 1], q[d]); } }   // web-ifc hands the mesh over y-up: back to the file's z-up
    for (let k = 0; k < N.length; k += 3) { const a = at(N[k]), b = at(N[k + 1]), c2 = at(N[k + 2]); s += (a[0] * (b[1] * c2[2] - b[2] * c2[1]) - a[1] * (b[0] * c2[2] - b[2] * c2[0]) + a[2] * (b[0] * c2[1] - b[1] * c2[0])) / 6; } } return Math.abs(s); };
  const stairs = ids(I.IFCSTAIR), flights = ids(I.IFCSTAIRFLIGHT), agg = ids(I.IFCRELAGGREGATES).map(i => api.GetLine(id, i)).filter(l => stairs.indexOf(l.RelatingObject.value) >= 0), fv = flights.map(meshVol), sv = stairs.map(meshVol);
  const want = [v3, A2.area * 0.914, A2.area * 0.914, calc(3.0, TAB.max_riser, TAB.going, TAB.waist).area * TAB.width];
  const types = ids(I.IFCRELDEFINESBYTYPE).map(i => api.GetLine(id, i)).map(l => [api.GetNameFromTypeCode(api.GetLine(id, l.RelatingType.value).type), l.RelatedObjects.length]);
  chk('S10 the IFC file: 4 IfcStair, each holding one IfcStairFlight that carries the solid', stairs.length === 4 && flights.length === 4 && agg.length === 4 && agg.every(l => l.RelatedObjects.length === 1 && flights.indexOf(l.RelatedObjects[0].value) >= 0) && sv.every(v => v < 1e-9) && want.every(v => fv.some(q => close(q, v, 1e-4))),
    'IfcStair=' + stairs.length + ' IfcStairFlight=' + flights.length + ' aggregates=' + agg.length + ' flight volumes=' + fv.map(v => v.toFixed(5)) + ' want=' + want.map(v => v.toFixed(5)) + ' stair bodies=' + sv.map(v => v.toFixed(5)));
  const scene = [got[0], got[1], got[2], t.ids[0]].map(f => P.box(f)), fb = flights.map(c => fbox[c]);
  chk('S10 each flight stands in the file where it stands in the model', scene.every(b => fb.some(q => q.every((v, k) => Math.abs(v - b[k]) < 1e-3))), 'model=' + J(scene.map(rd)) + ' file=' + J(fb.map(rd)));
  const said = flights.map(c => api.GetLine(id, c)).map(l => [l.NumberOfRisers && l.NumberOfRisers.value, l.NumberOfTreads && l.NumberOfTreads.value, l.RiserHeight && +l.RiserHeight.value.toFixed(6), l.TreadLength && l.TreadLength.value].join('/')).sort();
  chk('S10 each flight states its count: risers / treads / riser height / tread length', J(said) === J(['15/14/0.2/0.25', '15/14/0.2/0.25', '15/14/0.2/0.25', '18/17/0.166667/0.25']), J(said));
  chk('S10 one IfcStairType over the three stairs drawn with it', types.filter(q => q[0] === 'IfcStairType').length === 1 && types.filter(q => q[0] === 'IfcStairType')[0][1] === 3, J(types));

  // S11 placed and flagged (decision 6). Last, so that its floors and walls are in no other check. A floor at each level with the stair on it: fits. A wall across it, a stair with no floor, a stair arriving past the upper floor's edge: each said, each still placed.
  chk('S11 a stair with no floor under it and none to arrive on is placed and says so', (await (async () => { const F = W._stairFit(got[0], SG.stair(DP.effective(got[0]).params)); return F && F.footOff && F.topOff && F.floorsBelow === 0 && F.floorsAbove === 0 && F.through.length === 0 && F.said.length === 2; })()), 'see the §STAIR-FIT line above');
  u.ty.value = ''; u.cs.value = '0.2x0.25x0.914';   // the levels stand at 0.5 and 3.5 now: 15 risers, a run of 3.5
  const slab = (pts, z) => ({ op_type: 'GEOM_SLAB', params: { boundary: { points: pts }, thickness: 0.2, base: { z: z - 0.2 }, kind: 'floor', ifc_class: 'IfcSlab', predefined_type: 'FLOOR' } });
  const fl = (await O.commitGesture([slab([[58, -2], [70, -2], [70, 2], [58, 2]], 0.5), slab([[63.5, -2], [70, -2], [70, 2], [63.5, 2]], 3.5), slab([[58, 8], [70, 8], [70, 12], [58, 12]], 0.5), slab([[64.5, 8], [70, 8], [70, 12], [64.5, 12]], 3.5)])).ids;
  const good = await draw([60, 0], [61, 0]), wl = (await O.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[62, -3], [62, 3]] }, thickness: 0.2, height: 2.5, base: { z: 0.5 }, ifc_class: 'IfcWall' } }, { op_type: 'GEOM_WALL', params: { axis: { line: [[59, 0.557], [64, 0.557]] }, thickness: 0.2, height: 2.5, base: { z: 0.5 }, ifc_class: 'IfcWall' } }])).ids;
  const Fg = good.fit, Fw = good.ok ? W._stairFit(good.ids[0], SG.stair(DP.effective(good.ids[0]).params)) : null, short = await draw([60, 10], [61, 10]), Fs = short.fit;
  chk('S11 on its floor, arriving on the floor above: nothing said', good.ok && Fg && !Fg.footOff && !Fg.topOff && !Fg.through.length && Fg.floorsBelow === 2 && Fg.floorsAbove === 2 && Fg.said.length === 0, J(Fg));
  chk('S11 a wall across it is named; a wall it stands against is not', Fw && J(Fw.through) === J([wl[0]]) && Fw.walls >= 2, 'through=' + J(Fw && Fw.through) + ' the wall across=#' + wl[0] + ' the wall alongside=#' + wl[1] + ' walls judged=' + (Fw && Fw.walls));
  chk('S11 a top that arrives before the upper floor begins: said, and the stair stands', short.ok && Fs && Fs.topOff && !Fs.footOff && Fs.floorsAbove === 2 && !!row(short.ids[0]), J(Fs));
  const lid = (await O.commitGesture([slab([[58, 18], [70, 18], [70, 22], [58, 22]], 0.5), slab([[58, 18], [70, 18], [70, 22], [58, 22]], 3.5)])).ids, cov = await draw([60, 20], [61, 20]), Fc = cov.fit;
  chk('S11 a floor above that lies over the flight: its opening is cut with the stair (witness_stair_hole.js), nothing said', cov.ok && Fc && J(cov.holes) === J([lid[1]]) && !Fc.covered && !Fc.topOff && !Fc.footOff && Fc.said.length === 0 && !Fg.covered && J(good.holes) === '[]', J(Fc && { covered: Fc.covered, said: Fc.said }) + ' the fitting stair covered=' + Fg.covered);

  // S12 "Edit type": the riser limit and the tread changed on the TYPE; every stair of the type follows, the one with no type does not
  const tv0 = await vol(t.ids[0]), nT = n(), z0 = await DP.commitTypeTyped(got[1], 'riser=0', {}), e1 = await DP.commitTypeTyped(got[1], 'riser=0.18', {}), T1 = calc(3.0, 0.18, 0.25, TAB.waist), a1 = [await vol(got[1]), await vol(got[2]), await vol(got[0])];
  chk('S12 riser=0.18 on the type: one row, 15 risers become 17 on every stair of it (the widened one too); riser=0 is refused', z0.ok === false && e1.ok && n() === nT + 1 && T1.n === 17 && close(a1[0], T1.area * 0.914, 1e-5) && close(a1[1], T1.area * 0.914, 1e-5) && close(a1[2], T1.area * 1.2, 1e-5),
    'riser=0: ' + z0.reason + ' rows=' + (n() - nT) + ' risers=' + T1.n + ' volumes=' + a1.map(v => v.toFixed(6)) + ' want=' + [T1.area * 0.914, T1.area * 0.914, T1.area * 1.2].map(v => v.toFixed(6)) + ' ' + (e1.reason || ''));
  const e2 = await DP.commitTypeTyped(got[1], 'tread=0.28', {}), T2 = calc(3.0, 0.18, 0.28, TAB.waist), a2 = await vol(got[1]), b12 = P.box(got[1]), tv1 = await vol(t.ids[0]);
  chk('S12 tread=0.28 on the type: the run grows to 16 treads of 280; the stair with no type is as it was', e2.ok && close(a2, T2.area * 0.914, 1e-5) && close(b12[3] - b12[2], 16 * 0.28, 1e-5) && close(tv1, tv0), 'volume=' + a2.toFixed(6) + ' want=' + (T2.area * 0.914).toFixed(6) + ' run=' + (b12[3] - b12[2]).toFixed(4) + ' no-type stair ' + tv0.toFixed(6) + ' → ' + tv1.toFixed(6) + ' ' + (e2.reason || ''));
  const i1 = await DP.commitTyped(t.ids[0], 'riser=0.2', {}), I1 = calc(3.0, 0.2, TAB.going, TAB.waist), tv2 = await vol(t.ids[0]); await O.undo();
  chk('S12 riser=0.2 typed on the stair with no type: that stair alone, 18 risers become 15', i1.ok && I1.n === 15 && close(tv2, I1.area * TAB.width, 1e-5) && close(await vol(got[1]), a2), 'volume=' + tv2.toFixed(6) + ' want=' + (I1.area * TAB.width).toFixed(6) + ' ' + (i1.reason || ''));
  await O.undo(); const a3 = await vol(got[1]);
  chk('S12 one Ctrl+Z takes the tread back', close(a3, T1.area * 0.914, 1e-5), 'volume=' + a3.toFixed(6) + ' want=' + (T1.area * 0.914).toFixed(6));

  // S13 (SPEC_STAIRS.md §3d) the treads are lit from above. A drawn stair's steps were dark seen from above: the kernel's normals pointed into the solid on most faces. Judged on the mesh
  // the page draws: every triangle's normal is on the side the triangle faces (its winding), and the winding is the outward one (the volume it encloses, signed, is the solid's own). The
  // same for a wall, a floor: the rule is the mesh's, not the stair's. On main: stair 91 of 120 triangles against, a wall 10 of 12.
  const faces = async (f) => { const m = B.meshFor(f), p = m.geometry.attributes.position, nr = m.geometry.attributes.normal, ix = m.geometry.index, N = ix ? ix.count : p.count, V = k => { const i = ix ? ix.getX(k) : k; return [p.getX(i), p.getY(i), p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i)]; }; let agree = 0, against = 0, sv = 0, upLit = 0, up = 0;
    for (let k = 0; k < N; k += 3) { const a = V(k), b = V(k + 1), c = V(k + 2), g = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
      if (g[0] * (a[3] + b[3] + c[3]) + g[1] * (a[4] + b[4] + c[4]) + g[2] * (a[5] + b[5] + c[5]) > 0) agree++; else against++;
      if (Math.abs(a[2] - b[2]) < 1e-9 && Math.abs(a[2] - c[2]) < 1e-9 && g[2] > 0) { up++; if (a[5] > 0.5 && b[5] > 0.5 && c[5] > 0.5) upLit++; }
      sv += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; }
    return { n: N / 3, agree, against, up, upLit, sv, solid: await vol(f) }; };
  const fs13 = await faces(got[1]), fw13 = await faces(wl[0]), ff13 = await faces(fl[0]), okF = q => q.against === 0 && q.agree === q.n && q.n > 0 && close(q.sv, q.solid, 1e-4);
  chk('S13 a stair\'s treads face up and are lit as facing up: every upward flat triangle carries an upward normal', fs13.up >= 28 && fs13.upLit === fs13.up, 'upward flat triangles=' + fs13.up + ' with an upward normal=' + fs13.upLit);
  chk('S13 on a stair, a wall and a floor every triangle\'s normal is on the side it faces, and that side is the outward one', okF(fs13) && okF(fw13) && okF(ff13), [['stair', fs13], ['wall', fw13], ['floor', ff13]].map(q => q[0] + ': ' + q[1].agree + ' of ' + q[1].n + ' agree, ' + q[1].against + ' against, volume by winding ' + q[1].sv.toFixed(6) + ' solid ' + (q[1].solid == null ? q[1].solid : q[1].solid.toFixed(6))).join(' · '));
}
main().catch(e => { console.log(T + 'FAIL ERROR | ' + String(e && e.stack || e).slice(0, 900).replace(/\n/g, ' ')); fail++; }).then(() => { console.log(T + 'RESULT pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE')); process.exit(fail ? 1 : 0); });
