// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-COPY-DRAWN (prompts/SPEC_REVIT_LENS.md §11.1, §11.2). Read the log after every run.
 * PROVES: modeller/clipboard.js build; modeller/clipboard.js shiftDrawn; modeller/bonsai_kernel.js stairStood; modeller/stair_geom.js stood
 * ISSUE: a drawn floor, roof or stair could not be copied or pasted, and a stair could not be mirrored: repeating a floor or a bay meant drawing it again.
 * A floor opened by its stair, a gable roof and the stair, each moved, turned or resized after it was drawn. Ctrl+C, Ctrl+V and a click; Shift+M and two clicks. Judged by every corner of the copy's mesh against the
 * source's own corner shifted (or mirrored), by rays through the floors, by the log's rows, after a reload, and by the exported IFC read with web-ifc. Two runs: the empty page, then the opened Duplex.
 * COPY_DRAWN_BREAK=1: the copy's rows are not shifted. usage: [PART=empty|opened] node modeller/tests/witness_copy_drawn.js
 */
'use strict';
const { gap, hands } = require('./gap_rig'), path = require('path');
gap('W-COPY-DRAWN', async (t, row) => {
  const pg = t.pg, H = hands(t), part = p => !process.env.PART || process.env.PART === p;
  const put = async () => { await pg.evaluate(() => {
    window.__cd = {
      verts(f) { const m = Bonsai.meshFor(f); if (!m) return null; m.updateMatrixWorld(true); const p = m.geometry.attributes.position, v = new THREE.Vector3(), o = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); o.push([v.x, v.y, v.z]); } return o; },
      /** The farthest any corner of one lies from the nearest corner of the other, both ways. */
      far(A, B) { if (!A || !B || !A.length || !B.length) return null; const one = (P, Q) => P.reduce((w, p) => Math.max(w, Q.reduce((d, q) => Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])), 1e9)), 0); return Math.max(one(A, B), one(B, A)); },
      solid(f, x, y) { const m = Bonsai.meshFor(f); m.updateMatrixWorld(true); return new THREE.Raycaster(new THREE.Vector3(x, y, 50), new THREE.Vector3(0, 0, -1), 0, 100).intersectObject(m, false).length > 0; } }; });
    await pg.evaluate(() => { const C = Bonsai.clipboard, p = C.paste; C.paste = function (s) { window.__asked = s.slice(); return p.call(this, s); }; });   // the shift the click asked for, unrounded
    if (process.env.COPY_DRAWN_BREAK) await pg.evaluate(() => { const b = Clipboard.build; if (!Clipboard._b) { Clipboard._b = 1; Clipboard.build = function (f, s, ...r) { const o = b.call(this, f, s, ...r), A = r[0]; o.ops.forEach(q => { if (q.params.copyOf == null) return; const S = JSON.parse(JSON.stringify(A.find(z => z.id === q.params.copyOf).parameters)); ['boundary', 'footprint', 'at'].forEach(k => { if (S[k]) q.params[k] = S[k]; }); }); return o; }; } }); };
  const stat = () => pg.evaluate(() => document.getElementById('stat').textContent), ctrl = async k => { await H.blur(); await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control'); await t.sleep(250); };
  const line = async (re, m, ms) => H.until(() => t.slog.slice(m).find(l => re.test(l)), ms || 60000), verts = f => pg.evaluate(f => __cd.verts(f), f), far = (A, B) => pg.evaluate((A, B) => __cd.far(A, B), A, B), solid = (f, L) => pg.evaluate((f, L) => L.map(q => __cd.solid(f, q[0], q[1])), f, L);
  const add = (V, s) => V.map(p => [p[0] + s[0], p[1] + s[1], p[2] + s[2]]), settle = async m => { await t.foldSettled(m, 90000); await H.still(); };
  /** Select, Ctrl+C, Ctrl+V, a click with the middle of what is held at `to`. @returns {{r: object[], s: number[], n: number}} the new rows and the shift the click asked for */
  const paste = async (ids, to, h) => {
    await pg.evaluate(L => Bonsai.selectMany(L), ids); await t.sleep(500); await H.still(); await ctrl('c'); await ctrl('v'); const n = await H.count(), m = t.slog.length, z = await pg.evaluate(() => Bonsai.clipboard.placing);
    await H.plan(to[0], to[1], h || 30); const z0 = Math.min(...(await Promise.all(ids.map(verts))).flat().map(v => v[2])); await H.click([to[0], to[1], z0]); const l = await line(/^§CLIPBOARD paste (n=|refused)/, m); if (!l || /refused/.test(l)) { console.log('  ' + (l || '(no paste line) placing=' + z + ' stat=' + await stat())); return { r: [], s: [0, 0, 0], n, l }; }
    await settle(m); return { r: await H.rows(n), s: await pg.evaluate(() => window.__asked), n, l }; };
  const of = (r, f) => (r.find(q => q.p.copyOf === f) || {}).id, kinds = r => r.map(q => q.op).sort().join(' ');
  /** The world boxes of the exported parts, by name: a drawn part's name ends with its number. */
  const parts = async bytes => { const W = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'web-ifc')), api = new W.IfcAPI(); await api.Init(); const id = api.OpenModel(bytes), out = {}; let holes = 0;
    ['IFCSLAB', 'IFCROOF', 'IFCSTAIRFLIGHT'].forEach(c => { const v = api.GetLineIDsWithType(id, W[c]); for (let i = 0; i < v.size(); i++) { const nm = api.GetLine(id, v.get(i)).Name.value, m = api.GetFlatMesh(id, v.get(i)), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let g = 0; g < m.geometries.size(); g++) { const q = m.geometries.get(g), G = api.GetGeometry(id, q.geometryExpressID), X = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), M = q.flatTransformation; for (let k = 0; k < X.length; k += 6) { const a = [0, 1, 2].map(r => M[r] * X[k] + M[4 + r] * X[k + 1] + M[8 + r] * X[k + 2] + M[12 + r]), p = [a[0], -a[2], a[1]]; for (let d = 0; d < 3; d++) { b[d] = Math.min(b[d], p[d]); b[3 + d] = Math.max(b[3 + d], p[d]); } } } out[nm] = b; } });
    holes = api.GetLineIDsWithType(id, W.IFCRELVOIDSELEMENT).size(); return { out, holes }; };
  /** Floor with a stair's opening in it, the stair, a gable roof; then a later change of each. z = the lower level, rise, at = where. */
  const draw = (X, Y, z, rise) => pg.evaluate(async (X, Y, z, rise) => { await Bonsai.wallGeom(); await Bonsai.paramLib(); const O = Bonsai.oplog, G = L => O.commitGesture(L).then(r => r.ids);
    const L = await G([{ op_type: 'GEOM_LEVEL', params: { name: 'low', z: z, elevation: 0, source: { typed: true } } }, { op_type: 'GEOM_LEVEL', params: { name: 'high', z: z + rise, elevation: rise, source: { typed: true } } }]);
    const sP = { at: [X + 2, Y + 2], dir: [1, 0], height: rise, base: { z: z }, max_riser: 0.2, going: 0.25, width: 1, waist: 0.15, level: L[0], top: { level: L[1], offset: 0 }, ifc_class: 'IfcStair', predefined_type: 'STRAIGHT_RUN_STAIR' }, h = StairGeom.hole(sP, []);
    const a = await G([{ op_type: 'GEOM_SLAB', params: { boundary: { points: [[X, Y], [X + 20, Y], [X + 20, Y + 6], [X, Y + 6]] }, thickness: 0.2, base: { z: z + rise }, kind: 'floor', level: L[1], ifc_class: 'IfcSlab', predefined_type: 'FLOOR' } },
      { op_type: 'GEOM_ROOF', params: { footprint: { points: [[X, Y + 8], [X + 5, Y + 8], [X + 5, Y + 12], [X, Y + 12]] }, pitchDeg: 30, gable: [1, 3], overhang: 0.3, thickness: 0.2, base: { z: z + rise }, level: L[1], ifc_class: 'IfcRoof', predefined_type: 'GABLE_ROOF' } }, { op_type: 'GEOM_STAIR', params: sP }]);
    await G([{ op_type: 'GEOM_CUT', params: { parent: a[0], stair: a[2], void: { c1: h.c1.concat(z + rise - 0.2), c2: h.c2.concat(z + rise), through: 'host', k: 2 }, provenance: 'stair-opening' } }]);
    await G([{ op_type: 'GEOM_PARAM', params: { parent: a[0], path: 'thickness', value: 0.3 } }, { op_type: 'GEOM_PARAM', params: { parent: a[1], path: 'pitchDeg', value: 38 } }, { op_type: 'GEOM_PARAM', params: { parent: a[2], path: 'width', value: 1.2 } }]);
    await G([{ op_type: 'GEOM_MOVE', params: { parent: a[0], dx: 0.4, dy: 0.1, dz: 0 } }, { op_type: 'GEOM_ROTATE', params: { parent: a[1], drot: 15 } }, { op_type: 'GEOM_ROTATE', params: { parent: a[2], drot: 20 } }, { op_type: 'GEOM_MOVE', params: { parent: a[2], dx: 0.5, dy: 0, dz: 0 } }]);
    const N = Bonsai.stairStood(a[2], [0, 0, 0], O._geomOps()), S = N.S, m = [(S.footprint[0][0] + S.footprint[2][0]) / 2, (S.footprint[0][1] + S.footprint[2][1]) / 2], at = (s, w) => [m[0] + S.along[0] * s + S.across[0] * w, m[1] + S.along[1] * s + S.across[1] * w], r = S.run / 2, w = S.width / 2;
    return { floor: a[0], roof: a[1], stair: a[2], inn: [at(0, 0), at(r - 0.02, w - 0.02), at(0.02 - r, 0.02 - w)], out: [at(r + 0.03, 0), at(-r - 0.03, 0), at(0, w + 0.03), at(0, -w - 0.03)] }; }, X, Y, z, rise);
  const IN = [false, false, false], OUT = [true, true, true, true], mv = (L, s) => L.map(q => [q[0] + s[0], q[1] + s[1]]);

  if (part('empty')) {
    await put(); const n0 = await H.count(); let m = t.slog.length; const D = await draw(0, 0, 0, 3); await settle(m); const V = {}; for (const k of ['floor', 'roof', 'stair']) V[k] = await verts(D[k]); const three = [D.floor, D.roof, D.stair];
    row('A0', 'the source: its floor is open over the stair as it stands, and only there', [await solid(D.floor, D.inn), await solid(D.floor, D.out)], [IN, OUT]); const src = JSON.stringify((await H.rows(n0)));
    const P = await paste(three, [12, 30], 55), C = { floor: of(P.r, D.floor), roof: of(P.r, D.roof), stair: of(P.r, D.stair) }; if (C.floor == null) { row('A1', 'Ctrl+V makes the three copies', kinds(P.r), 'GEOM_ROOF GEOM_SLAB GEOM_STAIR and their later rows'); return; }
    row('A1', 'rows: the three, their later changes, the hole, in one gesture', kinds(P.r), 'GEOM_CUT GEOM_MOVE GEOM_MOVE GEOM_PARAM GEOM_PARAM GEOM_PARAM GEOM_ROOF GEOM_ROTATE GEOM_ROTATE GEOM_SLAB GEOM_STAIR');
    row('A2', 'the copy went where the click was (within the grid)', Math.abs(P.s[0]) + Math.abs(P.s[1]) > 20 && P.s[2] === 0, true);
    for (const k of ['floor', 'roof', 'stair']) row('A3-' + k, 'every corner of the copy = the source\'s, shifted; farthest, m', await far(await verts(C[k]), add(V[k], P.s)), 0, 2e-5);
    row('A4', 'the copied floor is open over the copied stair and only there', [await solid(C.floor, mv(D.inn, P.s)), await solid(C.floor, mv(D.out, P.s))], [IN, OUT]); const cut = P.r.find(q => q.op === 'GEOM_CUT'); row('A5', 'its hole belongs to the copied stair', cut && [cut.p.parent, cut.p.stair], [C.floor, C.stair]);
    row('A6', 'the source: same rows', JSON.stringify((await H.rows(n0)).slice(0, P.n - n0)) === src, true); for (const k of ['floor', 'roof', 'stair']) row('A7-' + k, 'the source: same corners', await far(await verts(D[k]), V[k]), 0, 1e-9);
    // the stair alone, under the same long floor: a second hole in it
    const K = await solid(D.floor, [[14, 3]]), Q = await paste([D.stair], [14, 3], 22), qs = of(Q.r, D.stair), qc = Q.r.filter(q => q.op === 'GEOM_CUT'), lay = mv(D.inn, Q.s), rim = mv(D.out, Q.s);
    row('B1', 'the stair alone under its own floor: one more hole in that floor, tied to the copy', [K, qc.map(c => [c.p.parent, c.p.stair])], [[true], [[D.floor, qs]]]); row('B2', 'the copy\'s corners', await far(await verts(qs), add(V.stair, Q.s)), 0, 2e-5);
    row('B3', 'the floor is open over the copy, solid round it, and still open over the first stair', [await solid(D.floor, lay), await solid(D.floor, rim), await solid(D.floor, D.inn)], [IN, OUT, IN]);
    await H.undo(); await t.sleep(600); row('B4', 'one Ctrl+Z: no copy, the floor whole there again', [await H.count() === Q.n, await far(await verts(D.floor), V.floor), !!await verts(qs)], [true, 0, false], 1e-9);
    // the floor alone: the hole stays in it, a plain one
    const F = await paste([D.floor], [12, 50], 40), ff = of(F.r, D.floor), fc = F.r.find(q => q.op === 'GEOM_CUT'); row('C1', 'the floor alone: every corner, its hole with it', ff && await far(await verts(ff), add(V.floor, F.s)), 0, 2e-5); row('C2', 'the hole in it names no stair', fc && [fc.p.parent === ff, fc.p.stair === undefined, fc.p.void.late === undefined], [true, true, true]);
    await H.undo(); await t.sleep(600);
    // the file
    const X = await parts(await H.ifc()), box = async f => H.box(f); for (const [k, nm] of [['floor', 'Floor '], ['roof', 'Roof '], ['stair', 'Stair flight ']]) row('I-' + k, 'the IFC holds the copy where it stands on screen', X.out[nm + C[k]], await box(C[k]), 2e-4); row('I-holes', 'the IFC has both openings', X.holes, 2);
    // mirror, by Shift+M and two clicks; then the mirrored ones copied
    await pg.evaluate(L => Bonsai.selectMany(L), three); await t.sleep(500); await H.still(); m = t.slog.length; const nm = await H.count(); await H.blur(); await pg.keyboard.down('Shift'); await pg.keyboard.press('M'); await pg.keyboard.up('Shift'); await t.sleep(200); await H.plan(-4, 0, 30); await H.click([-3, -4, 0]); await H.click([-6, 5, 0]); const ml = await line(/^§MIRROR(-REFUSE| commit)/, m); await settle(m);
    const mr = (await H.rows(nm))[0]; if (!mr || mr.op !== 'GEOM_MIRROR') { row('M1', 'a mirror row with the three', ml || null, 'committed'); return; } row('M1', 'one mirror row with the three', [...mr.p.members].sort(), [...three].sort());
    const [a, b] = mr.p.line, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], R = p => { const d = 2 * ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]); return [2 * a[0] + d * u[0] - p[0], 2 * a[1] + d * u[1] - p[1]].concat(p.slice(2)); }, MV = {};
    for (const k of ['floor', 'roof', 'stair']) { MV[k] = await verts(D[k]); row('M2-' + k, 'every corner = its mirror image; farthest, m', await far(MV[k], V[k].map(R)), 0, 2e-5); } row('M3', 'the hole went over with the stair', [await solid(D.floor, D.inn.map(R)), await solid(D.floor, D.out.map(R))], [IN, OUT]);
    const XM = await parts(await H.ifc()); row('M4', 'the IFC holds the mirrored stair where it stands', XM.out['Stair flight ' + D.stair], await box(D.stair), 2e-4);
    const Z = await paste(three, [-20, 30], 55); for (const k of ['floor', 'roof', 'stair']) row('M5-' + k, 'a mirrored one is copied as it stands', await far(await verts(of(Z.r, D[k])), add(MV[k], Z.s)), 0, 2e-5);
    await H.undo(); await H.undo(); await t.sleep(900); row('M6', 'two Ctrl+Z: where they stood', [await far(await verts(D.stair), V.stair), await far(await verts(D.floor), V.floor)], [0, 0], 1e-9);
    // a reload
    const CV = await verts(C.stair), CF = await verts(C.floor), n1 = await H.count(); await t.sleep(1500); await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }); await H.until(async () => (await H.count()) >= n1 && await pg.evaluate(f => !!Bonsai.meshFor(f), C.stair), 40000); await t.sleep(800); await put();
    row('R1', 'kept over a reload: the copied stair and floor', [await far(await verts(C.stair), CV), await far(await verts(C.floor), CF)], [0, 0], 1e-6);
    const Q2 = await paste([D.stair], [14, 3], 22); row('R2', 'after the reload, with no drawing tool opened yet: a stair pasted under the floor cuts its hole', Q2.r.filter(q => q.op === 'GEOM_CUT').map(c => c.p.parent), [D.floor]);
    await pg.evaluate(() => Bonsai.oplog.clear()); await t.sleep(300); await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 });
  }
  if (part('opened')) {
    await t.open('Duplex'); await pg.waitForFunction(() => !!window.__dwGeoBuf && Bonsai.group().children.length > 100, { timeout: 120000, polling: 300 }); await t.sleep(3000); await put(); let m = t.slog.length;
    const up = await pg.evaluate(() => { const C = Bonsai.itemdrag._buildInsertMaps().classByFid, L = Object.keys(C).filter(f => /^IfcSlab/.test(C[f]) && Bonsai.meshFor(+f)).map(f => { const b = new THREE.Box3().setFromObject(Bonsai.meshFor(+f)); return { f: +f, b: [...b.min.toArray(), ...b.max.toArray()] }; }).filter(q => q.b[5] > 2 && q.b[5] < 4.5); return L.sort((p, q) => (q.b[3] - q.b[0]) * (q.b[4] - q.b[1]) - (p.b[3] - p.b[0]) * (p.b[4] - p.b[1]))[0] || null; });
    if (!up) return 'the Duplex shows no upper floor'; const rise = 3, D = await draw(40, 40, up.b[5] - rise, rise); await settle(m); const V = {}; for (const k of ['floor', 'roof', 'stair']) V[k] = await verts(D[k]); const at = [(up.b[0] + up.b[3]) / 2, (up.b[1] + up.b[4]) / 2], U = await verts(up.f);
    const P = await paste([D.floor, D.roof, D.stair], [70, 45], 60); for (const k of ['floor', 'roof', 'stair']) row('O1-' + k, 'beside the opened building: every corner', await far(await verts(of(P.r, D[k])), add(V[k], P.s)), 0, 2e-5);
    const Q = await paste([D.stair], at, 25), s = of(Q.r, D.stair), c = Q.r.filter(q => q.op === 'GEOM_CUT'); row('O2', 'the stair pasted under the building\'s own upper floor: every corner', s && await far(await verts(s), add(V.stair, Q.s)), 0, 2e-5);
    row('O3', 'that floor is opened by it, tied to the copy', c.some(q => q.p.parent === up.f) && c.every(q => q.p.stair === s), true); row('O4', 'rays through the middle of the flight meet no part of it', await solid(up.f, mv(D.inn.slice(0, 1), Q.s)), [false]); console.log('  ' + Q.l);
    await H.undo(); await t.sleep(900); row('O6', 'one Ctrl+Z: the building\'s floor is whole', await far(await verts(up.f), U), 0, 1e-9);
    // a floor of the building that cannot be cut: the stair is set under it (its height with it), and the line must name the floor
    const no = await pg.evaluate(() => { const C = Bonsai.itemdrag._buildInsertMaps().classByFid, O = Bonsai.oplog._geomOps(); for (const f of Object.keys(C)) { if (!/^Ifc(Slab|Covering)/.test(C[f]) || !Bonsai.meshFor(+f) || Bonsai.canCut(O.find(o => o.id === +f))) continue; const b = new THREE.Box3().setFromObject(Bonsai.meshFor(+f)); if (/^IfcSlab/.test(C[f])) return { f: +f, c: [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2], z: b.max.z }; } return null; });
    if (!no) return 'every floor of the Duplex can be cut: naming one that cannot was not judged'; const mid = D.inn[0], n9 = await H.count(), r9 = await pg.evaluate(async (f, s) => { const r = await Bonsai.clipboard.pasteRow([f], [s]); return { to: r.items[0].to, uncut: r.uncut.map(q => q.fid), cut: r.ops.filter(o => o.op_type === 'GEOM_CUT').map(o => o.params.parent) }; }, D.stair, [no.c[0] - mid[0], no.c[1] - mid[1], no.z - up.b[5]]);
    row('O5', 'under a floor that cannot be cut: the stair stands, no opening is written for that floor, and the line names it', [!!await verts(r9.to), r9.uncut.includes(no.f), r9.cut.includes(no.f), (await stat()).includes('#' + no.f), (await H.count()) > n9], [true, true, false, true, true]);
  }
});
