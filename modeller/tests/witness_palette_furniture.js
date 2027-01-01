#!/usr/bin/env node
// PROVES: modeller/designer_palette.js furniture and fixture types placed on a surface
/**
 * # ⚠ DO NOT REMOVE — W-PALETTE-FURNITURE (prompts/SPEC_PALETTE_LIBRARY.md §6b; MODELLER_MASTER row 28). Read the log after every run.
 * ISSUE: a model's furniture types are in its database but the Palette did not list them, so a chair could not be placed by type.
 * Node, no browser: the real palette, planner, op-log, fold and IFC writer through node_page.js, one process per building, two at a time. Stood in: the palette's IndexedDB store
 * (in memory) and the page's pick (the witness hands over the point and the surface normal), so the click and the R key are NOT judged here. Claims U1 … U7: SPEC §6b.
 * RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const cp = require('child_process'), SRC = process.env.MODELLER_SRC, T = '§PALETTE-FURNITURE ', key = process.argv[2];
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + key + ' ' + n + ' | ' + e); return c; };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-5), J = JSON.stringify;
function memoryIdb() { const m = new Map(), later = f => setTimeout(f, 0), os = { getAll: () => ({ result: [...m.values()].map(v => structuredClone(v)) }), put: e => { m.set(e.key, structuredClone(e)); return {}; } };
  const db = { objectStoreNames: { contains: () => true }, close() { }, transaction: () => { const t = { objectStore: () => os }; later(() => t.oncomplete()); return t; } }; return { open: () => { const r = { result: db }; later(() => r.onsuccess()); return r; } }; }
const FREE = "('IfcFurnitureType','IfcSystemFurnitureElementType','IfcSanitaryTerminalType','IfcElectricApplianceType')";
async function one() {
  const P = await require('./node_page.js').page({ src: SRC, also: ['designer_palette.js'] }), w = window, O = P.O, B = w.Bonsai, PL = w.DesignerPalette, L = B.library, op = await P.openResident(key);
  if (!op) { inc++; console.log(T + 'INCONCLUSIVE ' + key + ' | served geometry not found'); return; }
  globalThis.indexedDB = memoryIdb(); Object.assign(w.OpenBuildingDb, { get: async () => op.db, now: () => op.db }); await PL.addModelTypes(); delete globalThis.indexedDB;   // the op-log has its own store: not this one
  const want = op.db.exec('SELECT count(*) FROM (SELECT DISTINCT d.type_guid FROM element_type_def d JOIN element_type t ON t.type_guid = d.type_guid WHERE d.type_class IN ' + FREE + ')')[0].values[0][0];
  // two types of one name on one mesh are one entry (the store's key): the oracle counts name + mesh off the scene, a type with no upright mesh by name
  const occ = op.db.exec("SELECT d.type_class, CASE WHEN instr(m.element_name, ':' || d.name) > 1 AND substr(m.element_name, 1, instr(m.element_name, ':' || d.name) - 1) <> d.name THEN substr(m.element_name, 1, instr(m.element_name, ':' || d.name) + length(d.name)) ELSE d.name END, d.type_guid, t.guid FROM element_type_def d JOIN element_type t ON t.type_guid = d.type_guid JOIN elements_meta m ON m.guid = t.guid WHERE d.type_class IN " + FREE + ' ORDER BY t.guid')[0].values, by = {}, fid = g => (w.__arcFidByGuid || {})[g];
  occ.forEach(([c, n, tg, g]) => { const e = by[tg] = by[tg] || { c, n, mesh: null, tilted: 0, src: null }, f = fid(g); if (f == null || e.mesh) return; const p = B.itemdrag._insertParams(f); if (!p.realGeomHash || !L.hasRealGeometry(p.realGeomHash)) return; if (p.placement.rotX || p.placement.rotY) { e.tilted++; return; } e.mesh = p.realGeomHash; e.src = f; });
  const exp = {}; Object.values(by).forEach(e => { exp[J([e.c, e.n, e.mesh])] = e.mesh ? 'ok' : e.tilted ? 'entry-tilted' : 'type-not-in-scene'; });
  const L0 = PL.cached().filter(e => e.free), got = {}; L0.forEach(e => { got[J([e.cls, e.name, e.mesh ? e.mesh.hash : null])] = e.greyed || 'ok'; });
  const st = o => Object.values(o).reduce((s, v) => { s[v] = (s[v] || 0) + 1; return s; }, {});
  if (!chk('U1 every type is an entry, usable or greyed with its reason', want > 0 && Object.keys(exp).length === Object.keys(got).length && Object.keys(exp).every(k => got[k] === exp[k]), 'types=' + want + ' entries=' + J(st(got)) + ' oracle=' + J(st(exp)))) return;
  const e = L0.filter(x => !x.greyed)[0]; if (!e) { inc++; console.log(T + 'INCONCLUSIVE ' + key + ' | no usable type'); return; }
  const src = Object.values(by).find(x => x.mesh === e.mesh.hash && x.n === e.name).src, sb = P.box(src), sv = P.mesh(src).geometry.attributes.position.count, dims = b => [b[1] - b[0], b[3] - b[2], b[5] - b[4]], sd = dims(sb), cls = B.itemdrag._insertParams(src).ifc_class;
  // a NEW, EMPTY model: the source is closed; a floor, then the part on it
  await O.setModelKey('furn_' + key); w.__dwBuf = null; L.releaseRealGeometry([e.mesh.hash]); await P.tool(); const n = () => O._geomOps().slice(0, O.cursor).length;
  const floor = (await O.commitGesture([{ op_type: 'GEOM_SLAB', params: { boundary: { points: [[0, 0], [20, 0], [20, 20], [0, 20]] }, thickness: 0.2, base: { z: 3 }, kind: 'floor', ifc_class: 'IfcSlab', predefined_type: 'FLOOR' } }])).ids[0];
  PL._setCtx({ nextOpId: async () => { const r = O.db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'); return Number(r[0].values[0][0]) + 1; } });
  const up = [0, 0, 1], a = await PL.placeFreeAt(e.key, { fid: floor, point: [5, 6, 3], normal: up }, 0), ab = a.ok ? P.box(a.ids[0]) : null, an = n();
  chk('U2 on a floor: its underside on the point, its mesh the source\'s', a.ok && an === 3 && near(ab[4], 3) && near((ab[0] + ab[1]) / 2, 5) && near((ab[2] + ab[3]) / 2, 6) && dims(ab).every((d, i) => near(d, sd[i], 1e-4)) && P.mesh(a.ids[0]).geometry.attributes.position.count === sv, '"' + e.name + '" reason=' + a.reason + ' box=' + J(ab && ab.map(v => +v.toFixed(4))) + ' source size=' + J(sd.map(v => +v.toFixed(4))) + ' verts=' + sv);
  if (!a.ok) return;
  const b = await PL.placeFreeAt(e.key, { fid: null, point: [10, 6, 0], normal: null }, 90), bb = b.ok ? P.box(b.ids[0]) : null, bd = bb && dims(bb);
  chk('U3 U4 another, on the ground, turned 90: one row, width and depth swapped', b.ok && n() === an + 1 && near(bb[4], 0) && near(bd[0], sd[1], 1e-4) && near(bd[1], sd[0], 1e-4) && near((bb[0] + bb[1]) / 2, 10, 1e-4) && near((bb[2] + bb[3]) / 2, 6, 1e-4), 'rows=' + (n() - an) + ' size=' + J(bd && bd.map(v => +v.toFixed(4))));
  const n6 = n(), r6 = await PL.placeFreeAt(e.key, { fid: floor, point: [0, 5, 2.9], normal: [-1, 0, 0] }, 0); chk('U6 on a wall face: refused, nothing written', r6.reason === 'not-a-level-surface' && n() === n6, 'reason=' + r6.reason);
  await O.undo(); const gone = !P.mesh(b.ids[0]); await O.redo(); const back = !!P.mesh(b.ids[0]); L.releaseRealGeometry([e.mesh.hash]); const vf = await P.reopen(), ob = P.box(a.ids[0]), oc = P.box(b.ids[0]);
  chk('U5 undo, redo, save and reopen with the source closed', gone && back && vf.ok && ob && oc && ob.every((v, i) => near(v, ab[i])) && oc.every((v, i) => near(v, bb[i])), 'undo=' + gone + ' redo=' + back + ' chain ok=' + vf.ok + ' both back=' + !!(ob && oc));
  const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes), I = w.WebIFC, v = api.GetLineIDsWithType(id, I.IFCRELDEFINESBYTYPE), rel = []; for (let i = 0; i < v.size(); i++) { const l = api.GetLine(id, v.get(i)); rel.push({ t: api.GetLine(id, l.RelatingType.value), n: l.RelatedObjects.map(o => api.GetNameFromTypeCode(api.GetLine(id, o.value).type)) }); }
  const mine = rel.filter(x => x.t.Name && x.t.Name.value === e.name); chk('U7 the IFC file: its type, both parts related to it', mine.length === 1 && api.GetNameFromTypeCode(mine[0].t.type).toUpperCase() === e.cls.toUpperCase() && mine[0].n.length === 2, J(mine.map(x => [api.GetNameFromTypeCode(x.t.type), x.t.Name.value, x.n])) + ' source class=' + cls);
}
if (key) one().catch(e => { console.log(T + 'FAIL ' + key + ' ERROR | ' + String(e && e.stack || e).slice(0, 700).replace(/\n/g, ' ')); fail++; }).then(() => { process.stdout.write('\n@@' + pass + ',' + fail + ',' + inc + '\n', () => process.exit(0)); });
else (async () => {
  const Q = (process.env.BUILDINGS || 'Hospital,Clinic,Duplex,SampleHouse').split(',');
  await Promise.all([0, 1].map(async () => { while (Q.length) { const k = Q.shift(); await new Promise(r => cp.execFile(process.execPath, [__filename, k], { maxBuffer: 1 << 28, timeout: 300000 }, (e, o) => { console.log(o.split('\n').filter(l => l.startsWith(T)).join('\n')); const m = /\n@@(\d+),(\d+),(\d+)/.exec(o); if (m) { pass += +m[1]; fail += +m[2]; inc += +m[3]; } else { fail++; console.log(T + 'FAIL ' + k + ' RUN | no result'); } r(); })); } }));
  const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2);
})();
