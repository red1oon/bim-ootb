#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-SLAB-TYPE (prompts/SPEC_PALETTE_LIBRARY.md §6a; MODELLER_MASTER sweep row 24). Read the log after every run.
 * ISSUE: the Palette lists the model's slab, covering and roof types, but the Slab and Roof tools took a typed thickness only: what they drew followed no type.
 * Node, no browser: the REAL Wall / Slab / Roof tool (designer_wall.js), palette, parameters, op-log, occt fold and IFC writer through node_page.js, on Duplex (its own
 * types, read from its database). Stood in: the tool's fields (plain objects with a value) and the palette's IndexedDB store (the same entries, in memory).
 * Claims S1 … S7: SPEC §6a. RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const fs = require('fs'), path = require('path'), NP = require('./node_page.js'), SRC = process.env.MODELLER_SRC;
let pass = 0, fail = 0, inc = 0; const T = '§SLAB-TYPE ';
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + (e ? ' | ' + e : '')); return c; };
const na = (n, why) => { inc++; console.log(T + 'INCONCLUSIVE ' + n + ' | ' + why); };
function done() { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); }
function field() {   // a form field: value, style, and for a <select> the options its innerHTML states
  const e = { value: '', style: {}, title: '', placeholder: '', options: [], querySelector: () => ({ textContent: '' }) }; let h = '';
  Object.defineProperty(e, 'innerHTML', { get: () => h, set: v => { h = v; e.options = [...v.matchAll(/<option value="([^"]*)">([^<]*)/g)].map(m => ({ value: m[1], text: m[2] })); if (!e.options.some(o => o.value === e.value)) e.value = ''; } });
  return e;
}
(async () => {
  const P = await NP.page({ src: SRC, also: ['designer_palette.js'] }), O = P.O, w = window, B = w.Bonsai, PL = w.DesignerPalette, op = await P.openResident('Duplex'); if (!op) { na('OPEN', 'served geometry not found'); return done(); }
  const load = k => { const db = new w.SQL.Database(fs.readFileSync(path.join(P.MOD, k + '_ARC.db'))), f = path.join(P.MOD, 'patches', k + '_ARC.db.sql'); if (fs.existsSync(f)) P.applyPatch(db, fs.readFileSync(f, 'utf8')); return db; };
  const store = PL.drawnEntries(op.db, 'Duplex').entries, grey = PL.drawnEntries(load('SampleCastle'), 'SampleCastle').entries.find(e => e.greyed && e.cls === 'IfcSlabType'); if (grey) store.push(grey);
  PL.ready = async () => store; PL.cached = c => store.filter(e => !c || e.cls === c); PL.get = k => store.find(e => e.key === k) || null; B.paletteLib = async () => PL;
  const W = await P.tool(), u = {}; ['mode', 'kind', 't', 'h', 'st', 'so', 'rt', 'rp', 'ro', 'rz', 'cs', 'len', 'ang', 'ty', 'tname', 'tlay', 'lv', 'lname', 'lz', 'lset', 'top'].forEach(k => { u[k] = field(); }); W._ui = u;
  const act = () => O._geomOps().slice(0, O.cursor), n = () => act().length, tick = () => new Promise(r => setTimeout(r, 20)), vol = async f => (await B.queryFeatures([f], { volume: true })).volumes[f];
  const tool = async (t, kind) => { if (!(W.active && W.tool === t)) W.toggle(true, { btns: {} }, t); if (kind) W.cycleKind(kind); W.cycleMode('rect'); await tick(); }, rect = async (x, y, a, b) => { W.addCorner(x, y, true); return W.addCorner(x + a, y + b, true); };
  // the oracle: Σ layer thickness of a type's layer set, straight from the database
  const sum = e => { const r = op.db.exec("SELECT SUM(thickness_m) FROM material_layers WHERE layer_set_name='" + e.source.layer_set.replace(/'/g, "''") + "'"); return Number(r[0].values[0][0]); };
  const slab = store.filter(e => e.cls === 'IfcSlabType' && !e.greyed).sort((a, b) => a.name < b.name ? -1 : 1)[0], cov = store.find(e => e.cls === 'IfcCoveringType' && !e.greyed); if (!slab || !cov) { na('TYPES', 'Duplex states no slab / covering type with layers'); return done(); }
  const ts = sum(slab), tc = sum(cov); console.log(T + 'types slab=' + JSON.stringify(slab.name) + ' t=' + ts + ' covering=' + JSON.stringify(cov.name) + ' t=' + tc);

  await tool('slab', 'floor'); const offered = c => u.ty.options.map(o => PL.get(o.value.slice(4))).filter(e => e && e.cls === c).length, fSlab = offered('IfcSlabType'), fCov = offered('IfcCoveringType');
  u.ty.value = 'pal:' + slab.key; u.st.value = ''; const n1 = n(), r1 = await rect(40, 0, 5, 4), rows = act().slice(n1), row = rows[0] && rows[0].parameters;
  if (!chk('S1 a floor by a palette slab type: floor + type rows, one gesture, no thickness on the row', !!(r1 && r1.ok) && rows.map(o => o.op_type).join() === 'GEOM_SLAB,GEOM_TYPE' && new Set(O._rowsGet().all.slice(-2).map(x => x.gid)).size === 1 && row.typeRef === rows[1].id && row.thickness === undefined, 'ok=' + !!(r1 && r1.ok) + ' reason=' + (r1 && r1.reason) + ' rows=' + rows.map(o => o.op_type) + ' typeRef=' + (row && row.typeRef))) return done();
  const f1 = rows[0].id, v1 = await vol(f1), b1 = P.box(f1); chk('S1b its solid is Σ layers thick, top at the level', Math.abs(v1 - 20 * ts) <= 1e-9 * v1 + 1e-9 && Math.abs(b1[5]) <= 1e-6 && Math.abs(b1[4] + ts) <= 1e-6, 'volume=' + v1.toFixed(8) + ' = 20 x ' + ts + ' z=' + b1[4].toFixed(6) + '..' + b1[5].toFixed(6));
  const key = rows[1].id, n2 = n(), r2 = await rect(50, 0, 2, 3), f2 = r2.ids[0]; chk('S2 a second floor: the same type, no second type row', !!r2.ok && n() === n2 + 1 && act().find(o => o.id === f2).parameters.typeRef === key && Math.abs(await vol(f2) - 6 * ts) <= 1e-8, 'rows=' + (n() - n2) + ' list value=' + u.ty.value);
  await tool('slab', 'ceiling'); const cCov = offered('IfcCoveringType'), cSlab = offered('IfcSlabType') + u.ty.options.filter(o => o.value === String(key)).length; u.ty.value = 'pal:' + cov.key; u.so.value = '2.5'; const r3 = await rect(40, 10, 3, 3), c3 = act().find(o => o.id === r3.ids[0]).parameters, b3 = P.box(r3.ids[0]);
  chk('S3 a ceiling takes a covering type; each is offered its own class only', !!r3.ok && c3.ifc_class === 'IfcCovering' && c3.typeRef != null && Math.abs(b3[4] - 2.5) <= 1e-6 && Math.abs(b3[5] - 2.5 - tc) <= 1e-6 && fSlab > 0 && fCov === 0 && cCov > 0 && cSlab === 0, 'z=' + b3[4].toFixed(6) + '..' + b3[5].toFixed(6) + ' floor list slab=' + fSlab + ' covering=' + fCov + '; ceiling list slab=' + cSlab + ' covering=' + cCov);
  await tool('roof'); Object.assign(u.ty, { value: 'new' }); u.tname.value = 'Roof A'; u.tlay.value = 'tile:0.05, deck:0.15'; u.rp.value = '30'; u.ro.value = '0.4'; u.rz.value = '3'; await rect(40, 20, 6, 4); const r4 = await W._commitRoof(), p4 = act().find(o => o.id === r4.ids[0]).parameters, w4 = 6.8 * 4.8 * 0.2 / Math.cos(Math.PI / 6), v4 = await vol(r4.ids[0]);
  chk('S4 a roof by a new roof type: volume = area x t / cos(pitch)', !!r4.ok && p4.typeRef != null && p4.thickness === undefined && Math.abs(v4 - w4) <= 1e-6 * w4, 'volume=' + v4.toFixed(6) + ' formula=' + w4.toFixed(6));
  const n5 = n(), e5 = await w.DesignerParam.commitTypeTyped(f1, 'layer1=' + (slab.params.layers[0].thickness + 0.1).toFixed(6), {}), a5 = [await vol(f1), await vol(f2)], ok5 = e5.ok && n() === n5 + 1 && Math.abs(a5[0] - 20 * (ts + 0.1)) <= 1e-6 && Math.abs(a5[1] - 6 * (ts + 0.1)) <= 1e-6; await O.undo(); const u5 = [await vol(f1), await vol(f2)], vf = await P.reopen(), o5 = [await vol(f1), await vol(f2)];
  chk('S5 Edit type: one row, both floors; undo; reopen', ok5 && Math.abs(u5[0] - v1) <= 1e-9 && vf.ok && Math.abs(o5[0] - v1) <= 1e-9, 'reason=' + e5.reason + ' ' + a5.map(x => x.toFixed(4)) + ' undo ' + u5.map(x => x.toFixed(4)) + ' reopen ' + o5.map(x => x.toFixed(4)) + ' verify=' + vf.ok);
  await tool('slab', 'floor'); const n6 = n(); let x6 = null; if (grey) { u.ty.value = 'pal:' + grey.key; u.st.value = ''; x6 = await W.addCorner(60, 0, true); } W.cycleKind('room'); chk('S6 no layers and no typed thickness: refused; a room is offered no type', !!x6 && x6.reason === 'no-thickness' && n() === n6 && W._typeCls() === null && u.ty.style.display === 'none' && !u.ty.options.some(o => /^pal:|^\d/.test(o.value)), 'reason=' + (x6 && x6.reason) + ' rows=' + (n() - n6) + ' room list=' + u.ty.options.length);
  try { const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes), I = w.WebIFC, ids = t => { const v = api.GetLineIDsWithType(id, t), o = []; for (let i = 0; i < v.size(); i++) o.push(v.get(i)); return o; };
    const rel = ids(I.IFCRELDEFINESBYTYPE).map(i => api.GetLine(id, i)).map(l => ({ t: api.GetLine(id, l.RelatingType.value), n: l.RelatedObjects.length })), st = rel.filter(r => r.t.Name && r.t.Name.value === slab.name), sets = ids(I.IFCMATERIALLAYERSET).map(i => api.GetLine(id, i)).map(l => l.MaterialLayers.reduce((s, m) => s + api.GetLine(id, m.value).LayerThickness.value, 0)); api.CloseModel(id);
    chk('S7 IFC: one IfcSlabType, its layer set, both floors related to it', st.length === 1 && st[0].n === 2 && st[0].t.type === I.IFCSLABTYPE && sets.some(s => Math.abs(s - ts) <= 1e-9), 'types=' + JSON.stringify(rel.map(r => [r.t.Name && r.t.Name.value, r.n])) + ' layer_sets=' + sets.map(s => s.toFixed(4))); } catch (e) { na('S7 IFC', String(e && e.stack || e)); }
  done();
})().catch(e => { console.error('WITNESS ERROR ' + (e && e.stack || e)); fail++; done(); });
