#!/usr/bin/env node
// PROVES: modeller/section_geom.js a drawn beam's section and solid and file
// PROVES: modeller/designer_wall.js the Beam tool and its column snap
// PROVES: modeller/designer_palette.js the beam sections of a model as entries
// PROVES: modeller/clipboard.js a copied column and beam
/**
 * # ⚠ DO NOT REMOVE — W-COLUMN-BEAM, the beam half (prompts/SPEC_DESIGNER_PARITY.md §2d D; the column half: witness_column.js). Read the log after every run.
 * ISSUE: a frame could not be finished: there was no beam tool and the Palette did not list a model's beam sections.
 * Node, no browser: the real tool, palette, op-log, occt fold, clipboard and IFC writer through node_page.js. Stood in: the tool's fields, the palette's store, the click (the witness hands over the plan
 * point). Clicks: witness_beam_page.js. RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const fs = require('fs'), cp = require('child_process'), SRC = process.env.MODELLER_SRC, T = '§BEAM-W ', key = process.argv[2];
let pass = 0, fail = 0, inc = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + key + ' ' + n + ' | ' + e); return !!c; };
const close = (a, b, r) => Math.abs(a - b) <= (r || 1e-6) * Math.max(1, Math.abs(b)), same = (a, b, r) => !!a && !!b && a.every((v, i) => close(v, b[i], r)), J = JSON.stringify, rd = b => b && b.map(v => +v.toFixed(3));
function memoryIdb() { const m = new Map(), later = f => setTimeout(f, 0), os = { getAll: () => ({ result: [...m.values()].map(v => structuredClone(v)) }), put: e => { m.set(e.key, structuredClone(e)); return {}; } };
  const db = { objectStoreNames: { contains: () => true }, close() { }, transaction: () => { const t = { objectStore: () => os }; later(() => t.oncomplete()); return t; } }; return { open: () => { const r = { result: db }; later(() => r.onsuccess()); return r; } }; }
// names a building holds, and sections with a stated size → [name part, width, depth, rings, how many pieces must agree]
const WANT = {
  HospitalGarage: { db: 'Garage', names: 10, draw: [['15 x 28', 0.381, 0.7112, 1, 60], ['24 x 12', 0.6096, 0.3048, 1, 2], ['8" x 15"w', 0.381, 0.2032, 1, 40], ['8" x 8"w', 0.2032, 0.2032, 1, 50], ['HSS6x6x5/16', 0.1524, 0.1524, 2, 28]] },
  Duplex: { db: 'Duplex', names: 2, draw: [['W410X60', 0.178, 0.407, 1, 6]] } };
async function one() {
  const P = await require('./node_page.js').page({ src: SRC, also: ['designer_palette.js', 'clipboard.js'] }), w = window, O = P.O, B = w.Bonsai, PL = w.DesignerPalette, X = WANT[key], geo = await P.geoFile(key);
  if (!geo) { inc++; console.log(T + 'INCONCLUSIVE ' + key + ' | no geometry file'); return; }
  const bdb = new w.SQL.Database(fs.readFileSync(require('path').join(P.MOD, X.db + '_ARC.db')));
  globalThis.indexedDB = memoryIdb(); w.OpenBuildingDb = { get: async () => bdb }; w.__dwName = key; w.__dwGeoBuf = fs.readFileSync(geo);
  const add = await PL.addModelTypes(); delete globalThis.indexedDB; w.__dwGeoBuf = null; w.__dwBuf = null;
  const C = PL.cached().filter(e => e.cls === 'IfcBeamType');
  if (!chk('B1 one entry per family and size', C.length === X.names, 'entries=' + C.length + ' want=' + X.names + ' yellow=' + J(C.filter(e => e.yellow).map(e => e.name + ' ' + e.agree + '/' + e.n)) + ' greyed=' + J(C.filter(e => e.greyed).map(e => e.name + ' ' + e.greyed)) + ' ms=' + add.ms)) return;

  await O.setModelKey('beam_' + key); await B.paramLib();
  const W = await P.tool(), u = {}, SG = w.SectionGeom, act = () => O._geomOps().slice(0, O.cursor), n = () => act().length, vol = async f => (await B.queryFeatures([f], { volume: true })).volumes[f];
  const field = () => { const e = { value: '', style: {}, options: [], querySelector: () => ({ textContent: '' }) }; let h = '';
    Object.defineProperty(e, 'innerHTML', { get: () => h, set: v => { h = v; e.options = [...v.matchAll(/<option value="([^"]*)"/g)].map(m => ({ value: m[1] })); if (!e.options.some(o => o.value === e.value)) e.value = ''; } }); return e; };
  ['mode', 'kind', 't', 'h', 'st', 'so', 'rt', 'rp', 'ro', 'rz', 'cs', 'len', 'ang', 'ty', 'tname', 'tlay', 'lv', 'lname', 'lz', 'lset', 'top'].forEach(k => { u[k] = field(); });
  W._ui = u; B.paletteLib = async () => PL; PL.ready = async () => C;
  W.toggle(true, { btns: {} }, 'beam'); await new Promise(z => setTimeout(z, 50)); W._fillTypes();
  if (!chk('B0 the tool is on', W.tool === 'beam' && !!W.addBeam, 'tool=' + W.tool)) return;
  const draw = async (a, b) => { await W.addBeam(a[0], a[1]); return W.addBeam(b[0], b[1]); };

  const none = await W.addBeam(0, 0); u.cs.value = '0.3x0.5'; const zero = await draw([1, 1], [1, 1.005]);
  chk('B7 no section, both ends on one point: refused, nothing written', none.reason === 'no-section' && zero.reason === 'zero-length' && n() === 0, [none.reason, zero.reason] + ' rows=' + n());

  const lv = (await O.commitGesture([{ op_type: 'GEOM_LEVEL', params: { name: 'L1', z: 4, elevation: 4, source: { typed: true } } }])).ids[0]; W._fillLevels(); u.lv.value = String(lv);
  const L = [[[0, 0], [6, 0]], [[0, 0], [0, 5]], [[0, 0], [4 * Math.cos(Math.PI / 6), 4 * Math.sin(Math.PI / 6)]]], placed = []; let y = 0;
  for (const [part, b, d, rings, agree] of X.draw) {
    const E = C.find(e => e.name.includes(part)), S = E && E.params.section;
    if (!chk('B1 ' + part + ': width x depth, upright', S && close(S.b, b, 1e-3) && close(S.d, d, 1e-3) && S.rings.length === rings && E.agree >= agree, S ? S.b + ' x ' + S.d + ' rings=' + S.rings.length + ' agree=' + E.agree + ' of ' + E.n : 'no section')) continue;
    y += 20; const A = S.rings.reduce((s, q) => s + SG.area(q), 0), n0 = n(), got = [];
    for (let i = 0; i < 3; i++) {
      u.ty.value = PL.modelTypeOf(E.key) != null ? String(PL.modelTypeOf(E.key)) : 'pal:' + E.key; u.so.value = i === 1 ? '-0.15' : '';
      const r = await draw([L[i][0][0], L[i][0][1] + y], [L[i][1][0], L[i][1][1] + y]); W._fillTypes(); if (r.ok) got.push(r.ids[0]); else console.log(T + 'refused ' + J(r));
    }
    if (!chk('B4 ' + part + ': one type row for three beams', got.length === 3 && n() === n0 + 4, 'rows=' + (n() - n0))) continue;
    for (let i = 0; i < 3; i++) {
      const [p, q] = L[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, hx = Math.abs(uy) * b / 2, hy = Math.abs(ux) * b / 2, top = 4 + (i === 1 ? -0.15 : 0);
      const want = [Math.min(p[0], q[0]) - hx, Math.max(p[0], q[0]) + hx, Math.min(p[1], q[1]) - hy + y, Math.max(p[1], q[1]) + hy + y, top - d, top], box = P.box(got[i]), v = await vol(got[i]);
      placed.push({ f: got[i], V: A * len }); chk('B2 ' + part + ' at ' + [0, 90, 30][i] + ' degrees', close(v, A * len, 1e-5) && same(box, want, 1e-3), 'volume=' + v.toFixed(6) + ' want=' + (A * len).toFixed(6) + ' box=' + rd(box) + ' want=' + rd(want));
    }
  }
  if (!placed.length) return;
  const f0 = placed[0].f, DP = w.DesignerParam, z0 = P.box(f0)[5], sl = await W.setLevel(String(lv), 'z=4.6'), z1 = P.box(f0)[5];
  chk('B3 its level moves, the beam goes with it', sl.ok && close(z1 - z0, 0.6, 1e-5), 'top ' + z0 + ' → ' + z1 + ' ' + (sl.reason || ''));
  const po = await DP.commitTyped(f0, 'offset=0.2', {}), z2 = P.box(f0)[5], bz = await DP.commitTyped(f0, 'z=9', {});
  chk('B3 offset= raises it; z= on one that stands on a level is refused', po.ok && close(z2 - z1, 0.2, 1e-5) && bz.reason === 'level-bound', 'top → ' + z2 + ' ' + bz.reason);

  // a column drawn, then a beam's end clicked beside it; a copy of both
  W.toggle(true, {}, 'column'); u.ty.value = ''; u.cs.value = '0.5'; u.h.value = '3'; W.rot = 0; const col = await W.addColumn(40, 7); W.toggle(true, {}, 'beam');
  const sn = w.WallGeom.snapPlan([{ fid: 1, hull: [[40.1, 7], [41, 7], [41, 8]], box: [40.1, 7, 41, 8] }].concat(W._snapIndex()), 40.12, 7.05);
  const ci = W._snapIndex().find(e => e.fid === col.ids[0]); W.toggle(true, {}, 'wall'); const wi = W._snapIndex().some(e => e.fid === col.ids[0]); W.toggle(true, {}, 'beam');
  chk('B8 a click by a column takes its centre, before a wall corner nearer to it; the Wall tool is unchanged', sn && sn.kind === 'column' && close(sn.x, 40) && close(sn.y, 7) && !!ci && !wi, J(sn) + ' in the wall tool: ' + wi);
  const first = Number(O.db.exec('SELECT MAX(id) FROM kernel_ops')[0].values[0][0]) + 1, cb = w.Clipboard.build([f0, col.ids[0]], [100, 3, 0], act(), first, null, { nonce: 'w' }), rc = cb.ok ? await O.commitGesture(cb.ops) : null;
  const moved = (a, b) => same(P.box(b), P.box(a).map((v, i) => v + (i < 2 ? 100 : i < 4 ? 3 : 0)), 1e-5);
  chk('B5 a copied beam and column stand at the shift, same size', cb.ok && rc && moved(f0, cb.copyOf[f0]) && moved(col.ids[0], cb.copyOf[col.ids[0]]), cb.ok ? rd(P.box(f0)) + ' → ' + rd(P.box(cb.copyOf[f0])) : cb.why); if (!cb.ok) return;
  placed.push({ f: cb.copyOf[f0], V: placed[0].V });
  // the same for a wall up to a level with a hole, both levels moved after it was drawn (on main the copy stood at the old height)
  const l2 = (await O.commit({ op_type: 'GEOM_LEVEL', parameters: { name: 'L2', z: 8, elevation: 8, source: { typed: true } } })), k2 = l2.id != null ? l2.id : l2.ids[0], zl = w.LevelGeom.zFinal(act(), lv);
  const wl = (await O.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[60, 0], [65, 0]] }, thickness: 0.2, height: 8 - zl, base: { z: zl }, level: lv, top: { level: k2, offset: 0 }, ifc_class: 'IfcWall' } }])).ids[0];
  await O.commit({ op_type: 'GEOM_CUT', parameters: { parent: wl, void: { c1: [62, -0.5, zl + 1], c2: [63, 0.5, zl + 2] } } }); await W.setLevel(String(lv), 'z=5'); await W.setLevel(String(k2), 'z=9');
  const nx = Number(O.db.exec('SELECT MAX(id) FROM kernel_ops')[0].values[0][0]) + 1, cw = w.Clipboard.build([wl], [100, 3, 0], act(), nx, null, { nonce: 'v' }); await O.commitGesture(cw.ops);
  const holeZ = f => { const p = w.Bonsai.meshFor(f).geometry.attributes.position, z = new Set(); for (let i = 0; i < p.count; i++) z.add(+p.getZ(i).toFixed(4)); return [...z].sort((a, b) => a - b); };
  chk('B5 a wall with a hole, its levels moved, then copied: the copy and its hole stand at the new heights', moved(wl, cw.copyOf[wl]) && J(holeZ(wl)) === J([5, 6, 7, 9]) && J(holeZ(cw.copyOf[wl])) === J(holeZ(wl)), 'wall z=' + holeZ(wl) + ' copy z=' + holeZ(cw.copyOf[wl]));
  // one beam mirrored, across a slanted line
  const fm = placed[2].f, vm = await vol(fm); await O.commit({ op_type: 'GEOM_MIRROR', parameters: { line: [[50, 0], [53, 10]], members: [fm], riders: [] } }); const vm2 = await vol(fm); chk('B6 mirrored: same volume', close(vm, vm2, 1e-5), vm + ' → ' + vm2);

  const live = placed.map(p => P.box(p.f)); await O.undo(); await O.redo(); const vf = await P.reopen(), back = placed.map(p => P.box(p.f));
  chk('B5 undo, redo, save and reopen: every beam where it was', vf.ok && live.every((b, i) => same(back[i], b, 1e-6)), 'chain ok=' + vf.ok + ' beams=' + live.length);
  const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes), I = w.WebIFC, ids = q => { const v = api.GetLineIDsWithType(id, q), o = []; for (let i = 0; i < v.size(); i++) o.push(v.get(i)); return o; }, file = [];
  ids(I.IFCBEAM).forEach(c => { const m = api.GetFlatMesh(id, c), b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; let s = 0;
    for (let g = 0; g < m.geometries.size(); g++) { const pg = m.geometries.get(g), M = pg.flatTransformation, G = api.GetGeometry(id, pg.geometryExpressID), V = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), N = api.GetIndexArray(G.GetIndexData(), G.GetIndexDataSize());
      const at = j => { const a = V[6 * j], e = V[6 * j + 1], f = V[6 * j + 2], q = [0, 1, 2].map(k => M[k] * a + M[4 + k] * e + M[8 + k] * f + M[12 + k]); return [q[0], -q[2], q[1]]; }, o = at(0), rel = p => p.map((x, k) => x - o[k]);   // web-ifc turns the model y up
      for (let j = 0; j < N.length; j += 3) { const t = [at(N[j]), at(N[j + 1]), at(N[j + 2])]; t.forEach(p => p.forEach((x, k) => { b[2 * k] = Math.min(b[2 * k], x); b[2 * k + 1] = Math.max(b[2 * k + 1], x); })); const [a, e, f] = t.map(rel); s += (a[0] * (e[1] * f[2] - e[2] * f[1]) - a[1] * (e[0] * f[2] - e[2] * f[0]) + a[2] * (e[0] * f[1] - e[1] * f[0])) / 6; } }
    file.push({ b, v: Math.abs(s) }); });
  const lost = placed.filter((p, i) => !file.some(q => same(q.b, live[i], 1e-3) && close(q.v, p.V, 1e-3)));
  chk('B6 the IFC file: every beam an IfcBeam at the same place and volume, the mirrored one too', file.length === placed.length && !lost.length, 'file=' + file.length + ' drawn=' + placed.length + ' not matched=' + J(lost.map(p => [p.f, rd(P.box(p.f)), p.V])) + (lost.length ? ' file=' + J(file.map(q => [rd(q.b), q.v])) : ''));
  const rel = ids(I.IFCRELDEFINESBYTYPE).map(i => api.GetLine(id, i)).map(l => [api.GetNameFromTypeCode(api.GetLine(id, l.RelatingType.value).type), l.RelatedObjects.length]).filter(q => q[0] === 'IfcBeamType');
  chk('B6 one IfcBeamType per section', rel.length === X.draw.length && rel.reduce((s, q) => s + q[1], 0) === placed.length, J(rel));
}
if (key) one().catch(e => { console.log(T + 'FAIL ' + key + ' ERROR | ' + String(e && e.stack || e).slice(0, 700).replace(/\n/g, ' ')); fail++; }).then(() => process.stdout.write('\n@@' + pass + ',' + fail + ',' + inc + '\n', () => process.exit(0)));
else Promise.all(Object.keys(WANT).map(k => new Promise(r => cp.execFile(process.execPath, [__filename, k], { maxBuffer: 1 << 28, timeout: 300000 }, (e, o, x) => {
  console.log(o.split('\n').filter(l => l.startsWith(T)).join('\n')); const m = /\n@@(\d+),(\d+),(\d+)/.exec(o); if (m) { pass += +m[1]; fail += +m[2]; inc += +m[3]; } else { fail++; console.log(T + 'FAIL ' + k + ' RUN | ' + String(x).slice(-500)); } r(); })))).then(() => {
    const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); });
