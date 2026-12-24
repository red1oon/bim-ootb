#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-IMPORT-FREE-MESHES (bim-compiler prompts/RVT_LANE.md §RVT-SKIPLIST). READ THE LOG; the exit code is not evidence.
// PROVES: viewer/import_worker.js, modeller/dxf2bim/ifc_extract_core.js
// ISSUE THIS PROVES OR DISPROVES: both IFC routes kept web-ifc's copy of every mesh, so a large file filled the 4 GB WASM heap and its last elements failed. Does freeing them change what a building shows?
//   F1 every mesh web-ifc handed out was freed, by the import and by the Modeller's open; no element failed
//   F2 FM_BASE=<a tree before the change>: every table of the built database is the same row for row (project_metadata.import_date aside)      F3 the heap is not larger than that tree's
//   Files: IFC/SampleHouse_ARC.ifc and IFC/Duplex_ARC.ifc; FM_IFC=<file>[;<file>…] adds files outside the repository (counts only, never a name).
//   Each run is a process of its own (this file, --dump), so a large file's memory is given back.
// RED: FM_ROOT=<a tree before the change> (F1 fails). Breaks (MUST exit 1): FM_BREAK=leak (nothing is freed: F1) · FM_BREAK=mesh (one coordinate of one mesh moved 1 mm: F2, needs FM_BASE).
// Run: node viewer/tests/witness_import_free_meshes.js      needs web-ifc + sql.js (bim-compiler's node_modules); INCONCLUSIVE (exit 2) without them.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), HERE = path.join(__dirname, '..', '..'), NM = path.join(process.env.HOME || '', 'bim-compiler', 'node_modules'), BREAK = process.env.FM_BREAK || '';
const say = s => console.log(s), md5 = x => crypto.createHash('md5').update(x).digest('hex');
let WebIFC, initSqlJs; try { WebIFC = require(path.join(NM, 'web-ifc/web-ifc-api-node.js')); initSqlJs = require(path.join(NM, 'sql.js')); } catch (e) { say('§W_FM_VERDICT INCONCLUSIVE web-ifc or sql.js is not here: ' + String(e.message).split('\n')[0]); process.exit(2); }

async function dump(ROOT, route, file, brk) {   // one route on one file: what web-ifc was left with, and each table as a count and a hash of its sorted rows
  const P = WebIFC.IfcAPI.prototype, init = P.Init, flat = P.GetFlatMesh, geom = P.GetGeometry, w = { out: 0, kept: 0, heap: 0 }; let last = [], engine = null;
  const settle = () => { last.forEach(o => { if (!o.isDeleted()) w.kept++; }); last = []; }, give = o => { w.out++; last.push(o); if (brk === 'leak') o.delete = () => {}; };
  P.Init = function () { this.SetWasmPath(path.join(NM, 'web-ifc') + '/', true); return init.call(this); };
  P.GetFlatMesh = function (m, id) { settle(); engine = this; const r = flat.call(this, m, id); give(r.geometries); return r; }; P.GetGeometry = function (m, id) { const r = geom.call(this, m, id); give(r); return r; };
  const C = f => require(path.join(ROOT, 'common', f)), logs = [], con = {}; con.log = con.warn = con.error = (...a) => { logs.push(a.join(' ')); };
  const plain = () => ({ URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, Int8Array, Int16Array, ArrayBuffer, Map, Set, Object, Array, String, Number, parseInt, parseFloat, isNaN, isFinite, Promise, performance, console: con });
  const SQL = await initSqlJs(), bytes = fs.readFileSync(file), t0 = Date.now(); let dbs;
  if (route === 'import') dbs = await new Promise((res, rej) => { const V = path.join(ROOT, 'viewer'), self = { IfcDeclaredStoreys: require(path.join(V, 'ifc_declared_storeys.js')), GeorefFrame: C('georef_frame.js'), IfcGridRead: C('ifc_grid_read.js'), IfcStoreyOf: C('ifc_storey_of.js'), RoomOutline: C('room_outline.js'), IfcSurfaceNames: require(path.join(V, 'ifc_surface_names.js')) }, c = Object.assign(plain(), { self, WebIFC, IfcSurfaceNames: require(path.join(V, 'ifc_surface_names.js')), importScripts() {} });
    self.postMessage = m => { if (m.type === 'error') return rej(new Error(m.message)); if (m.type !== 'done') return; if (brk === 'mesh') new Float32Array(m.geometries[0].vertices)[0] += 0.001; const c2 = plain(); vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(V, 'import_db_builder.js'), 'utf8'), c2); const o = c2.buildImportDBs(SQL, m); res((o.metaDb && o.geoDb ? [o.metaDb, o.geoDb] : [o.extractedDb]).map(b => new SQL.Database(new Uint8Array(b)))); };
    vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(V, 'import_worker.js'), 'utf8'), c); self.onmessage({ data: { arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), filename: 'given.ifc' } }); });
  else { const M = path.join(ROOT, 'modeller'), api = new WebIFC.IfcAPI(); await api.Init(); dbs = [(await require(path.join(M, 'ifc_open_db.js')).open({ WebIFC, ifcApi: api, SQL, Core: require(path.join(M, 'dxf2bim', 'ifc_extract_core.js')), GridRead: C('ifc_grid_read.js'), GeorefFrame: C('georef_frame.js'), bytes: new Uint8Array(bytes), name: 'given', log: l => logs.push(String(l)) })).db]; }
  const seconds = (Date.now() - t0) / 1000; settle(); w.heap = Math.round(engine.wasmModule.HEAPU8.length / 1048576); const tables = {};
  dbs.forEach((db, k) => (db.exec("SELECT name FROM sqlite_master WHERE type = 'table'")[0] || { values: [] }).values.forEach(([t]) => { const st = db.prepare('SELECT * FROM "' + t + '"'), rows = []; while (st.step()) { const v = st.get(); if (t === 'project_metadata' && v[0] === 'import_date') continue; rows.push(md5(JSON.stringify(v.map(x => x instanceof Uint8Array ? md5(x) : x)))); } st.free(); tables[k + '.' + t] = [rows.length, md5(rows.sort().join())]; }));
  const f = logs.map(l => /§GEOM_\w+ .*failed=(\d+)/.exec(l)).filter(Boolean)[0], drawn = (tables['0.element_instances'] || [0])[0], lost = logs.filter(l => /§GEOM_SKIP guid/.test(l)).length;
  return { w, tables, drawn, seconds, failed: f ? +f[1] : route === 'open' ? 'not counted' : lost };
}
if (process.argv[2] === '--dump') dump(process.argv[3], process.argv[4], process.argv[5], process.argv[6]).then(r => { fs.writeFileSync(process.argv[7], JSON.stringify(r)); process.exit(0); }, e => { say(String(e && e.stack || e)); process.exit(1); });
else (function () {
  let fails = 0, judged = 0; const ck = (id, ok, d) => { judged++; if (!ok) fails++; say('§W_FM ' + (ok ? 'PASS ' : 'FAIL ') + id + ' | ' + d); }, ROOT = process.env.FM_ROOT || HERE, BASE = process.env.FM_BASE || '';
  const run = (root, route, file, brk) => { const out = path.join(require('os').tmpdir(), 'w_fm_' + process.pid + '.json'), r = require('child_process').spawnSync(process.execPath, ['--max-old-space-size=9000', __filename, '--dump', root, route, file, brk || 'none', out], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0 || !fs.existsSync(out)) return { err: (String(r.stdout).slice(-300) + ' ' + String(r.stderr).slice(-300) + ' ' + (r.signal || '')).replace(/\s+/g, ' ') }; const j = JSON.parse(fs.readFileSync(out, 'utf8')); fs.unlinkSync(out); return j; };
  say('§W_FM break=' + (BREAK || 'none') + ' tree=' + (ROOT === HERE ? 'this one' : 'FM_ROOT') + ' base=' + (BASE ? 'FM_BASE' : 'none'));
  const files = ['SampleHouse', 'Duplex'].map(n => [n, path.join(HERE, 'IFC', n + '_ARC.ifc')]).concat((process.env.FM_IFC || '').split(';').filter(Boolean).map((f, i) => ['outside file ' + (i + 1), f])).filter(([n, f]) => { const ok = fs.existsSync(f); if (!ok) say('§W_FM INCONCLUSIVE ' + n + ' is not here'); return ok; });
  if (!BASE) say('§W_FM INCONCLUSIVE F2 F3 no FM_BASE: nothing to compare with');
  for (const [n, f] of files) for (const route of ['import', 'open']) {
    const id = n + ', ' + route, a = run(ROOT, route, f, BREAK); if (a.err) { ck('F1 ' + id, false, 'the run failed: ' + a.err); continue; } if (!a.w.out) { say('§W_FM VACUOUS ' + id + ' | no mesh was asked for'); continue; }
    ck('F1 ' + id, a.w.kept === 0 && a.failed === 0, a.w.kept + ' of ' + a.w.out + ' meshes never freed, ' + a.failed + ' elements failed, ' + a.drawn + ' drawn; heap ' + a.w.heap + ' MB, ' + a.seconds.toFixed(1) + ' s');
    if (!BASE) continue; const b = run(BASE, route, f), ks = [...new Set([...Object.keys(a.tables || {}), ...Object.keys(b.tables || {})])]; if (b.err) { ck('F2 ' + id, false, 'the base run failed: ' + b.err); continue; }
    const bad = ks.filter(k => JSON.stringify(a.tables[k]) !== JSON.stringify(b.tables[k])), rows = Object.values(a.tables).reduce((s, x) => s + x[0], 0); if (!rows) { say('§W_FM VACUOUS F2 ' + id); continue; }
    ck('F2 ' + id, !bad.length, (ks.length - bad.length) + ' of ' + ks.length + ' tables the same, ' + rows + ' rows; drawn ' + b.drawn + ' -> ' + a.drawn + ', failed ' + b.failed + ' -> ' + a.failed + (bad.length ? '; DIFFERENT ' + bad.map(k => k + ' ' + (b.tables[k] || [0])[0] + ' -> ' + (a.tables[k] || [0])[0]).join(', ') : ''));
    ck('F3 ' + id, a.w.heap <= b.w.heap, 'heap ' + b.w.heap + ' -> ' + a.w.heap + ' MB; never freed ' + b.w.kept + ' -> ' + a.w.kept + '; ' + b.seconds.toFixed(1) + ' -> ' + a.seconds.toFixed(1) + ' s');
  }
  say('§W_FM_VERDICT ' + (fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE') + ' judged=' + judged + ' fail=' + fails); process.exit(fails ? 1 : judged ? 0 : 2);
})();
