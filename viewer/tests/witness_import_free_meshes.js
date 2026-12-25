#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-IMPORT-FREE-MESHES (bim-compiler prompts/RVT_LANE.md §RVT-SKIPLIST). READ THE LOG; the exit code is not evidence.
// PROVES: viewer/import_worker.js, modeller/dxf2bim/ifc_extract_core.js
// ISSUE THIS PROVES OR DISPROVES: both IFC routes kept web-ifc's copy of every mesh, so a large file filled the 4 GB WASM heap and its last elements failed. Does freeing them change what a building shows?
//   F1 every mesh web-ifc handed out was freed, by the import and by the Modeller's open; no element failed
//   F2 FM_BASE=<a tree before the change>: every table of the built database is the same row for row (project_metadata.import_date aside)      F3 the heap is not larger than that tree's
//      WHERE THE BASE ITSELF FAILED ELEMENTS on a file (web-ifc threw: its heap was full), equality would ask this tree to lose them too. F2 is then judged by the FAIR RULE:
//        1 this tree failed 0;  2 every element the base drew is drawn here;  3 every row the base stored for an element it drew, and for a mesh it used, is here unchanged;
//        4 every other row tied to an element or a mesh, on either side, belongs to an element the base failed (a mesh: one the base never stored), and those are no more than the base failed.
//      Rows tied to no element (the file's facts: metadata, storeys) and tables the base lost whole are LISTED by table and count, not judged: read them.
//   Files: IFC/SampleHouse_ARC.ifc and IFC/Duplex_ARC.ifc; FM_IFC=<file>[;<file>…] adds files outside the repository (counts only, never a name). FM_ROUTE=import|open runs one route.
//   FM_LOSE=<k>: the base run's web-ifc fails every shape after its first k, as a full heap does: the fair rule on the two public files. FM_KEEP=<folder> keeps each run's rows as text (private files: keep it outside the repository).
//   Each run is a process of its own (this file, --dump), so a large file's memory is given back.
// RED: FM_ROOT=<a tree before the change> (F1 fails). Breaks (MUST exit 1): FM_BREAK=leak (nothing is freed: F1) · FM_BREAK=mesh (import: one coordinate of one mesh moved 1 mm: F2, needs FM_BASE)
//      · FM_BREAK=row (one placement row of an element the base drew moved 1 mm: F2; with FM_LOSE it is the fair rule that must catch it).
// Run: node viewer/tests/witness_import_free_meshes.js      needs web-ifc + sql.js (bim-compiler's node_modules); INCONCLUSIVE (exit 2) without them.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), HERE = path.join(__dirname, '..', '..'), NM = path.join(process.env.HOME || '', 'bim-compiler', 'node_modules'), BREAK = process.env.FM_BREAK || '';
const say = s => console.log(s), md5 = x => crypto.createHash('md5').update(x).digest('hex');
let WebIFC, initSqlJs; try { WebIFC = require(path.join(NM, 'web-ifc/web-ifc-api-node.js')); initSqlJs = require(path.join(NM, 'sql.js')); } catch (e) { say('§W_FM_VERDICT INCONCLUSIVE web-ifc or sql.js is not here: ' + String(e.message).split('\n')[0]); process.exit(2); }

async function dump(ROOT, route, file, brk, rowsFile) {   // one route on one file: what web-ifc was left with, and each table as a count and a hash of its sorted rows
  const P = WebIFC.IfcAPI.prototype, init = P.Init, flat = P.GetFlatMesh, geom = P.GetGeometry, w = { out: 0, kept: 0, heap: 0, threw: 0 }, lose = +(process.env.FM_LOSE_NOW || 0); let last = [], engine = null, calls = 0, down = false;
  const settle = () => { last.forEach(o => { if (!o.isDeleted()) w.kept++; }); last = []; }, give = o => { w.out++; last.push(o); if (brk === 'leak') o.delete = () => {}; };
  P.Init = function () { this.SetWasmPath(path.join(NM, 'web-ifc') + '/', true); return init.call(this); };
  const fell = e => { if (!down) w.threw++; down = true; throw e; };   // an element counts once, whichever call threw
  P.GetFlatMesh = function (m, id) { settle(); engine = this; down = false; calls++; let r; try { if (lose && calls > lose) throw new Error('FM_LOSE'); r = flat.call(this, m, id); } catch (e) { fell(e); } give(r.geometries); return r; };
  P.GetGeometry = function (m, id) { let r; try { r = geom.call(this, m, id); } catch (e) { fell(e); } give(r); return r; };
  const C = f => require(path.join(ROOT, 'common', f)), logs = [], con = {}; con.log = con.warn = con.error = (...a) => { logs.push(a.join(' ')); };
  const plain = () => ({ URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, Int8Array, Int16Array, ArrayBuffer, Map, Set, Object, Array, String, Number, parseInt, parseFloat, isNaN, isFinite, Promise, performance, console: con });
  const SQL = await initSqlJs(), bytes = fs.readFileSync(file), t0 = Date.now(); let dbs;
  if (route === 'import') dbs = await new Promise((res, rej) => { const V = path.join(ROOT, 'viewer'), self = { IfcDeclaredStoreys: require(path.join(V, 'ifc_declared_storeys.js')), GeorefFrame: C('georef_frame.js'), IfcGridRead: C('ifc_grid_read.js'), IfcStoreyOf: C('ifc_storey_of.js'), RoomOutline: C('room_outline.js'), IfcSurfaceNames: require(path.join(V, 'ifc_surface_names.js')) }, c = Object.assign(plain(), { self, WebIFC, IfcSurfaceNames: require(path.join(V, 'ifc_surface_names.js')), importScripts() {} });
    self.postMessage = m => { if (m.type === 'error') return rej(new Error(m.message)); if (m.type !== 'done') return; if (brk === 'mesh') new Float32Array(m.geometries[0].vertices)[0] += 0.001; const c2 = plain(); vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(V, 'import_db_builder.js'), 'utf8'), c2); const o = c2.buildImportDBs(SQL, m); res((o.metaDb && o.geoDb ? [o.metaDb, o.geoDb] : [o.extractedDb]).map(b => new SQL.Database(new Uint8Array(b)))); };
    vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(V, 'import_worker.js'), 'utf8'), c); self.onmessage({ data: { arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), filename: 'given.ifc' } }); });
  else { const M = path.join(ROOT, 'modeller'), api = new WebIFC.IfcAPI(); await api.Init(); dbs = [(await require(path.join(M, 'ifc_open_db.js')).open({ WebIFC, ifcApi: api, SQL, Core: require(path.join(M, 'dxf2bim', 'ifc_extract_core.js')), GridRead: C('ifc_grid_read.js'), GeorefFrame: C('georef_frame.js'), bytes: new Uint8Array(bytes), name: 'given', log: l => logs.push(String(l)) })).db]; }
  if (brk === 'row') dbs[0].run('UPDATE element_transforms SET center_x = center_x + 0.001 WHERE guid = (SELECT guid FROM element_instances ORDER BY rowid LIMIT 1)');
  const seconds = (Date.now() - t0) / 1000; settle(); w.heap = Math.round(engine.wasmModule.HEAPU8.length / 1048576); const tables = {};
  const col = q => { const o = new Set(); dbs.forEach(db => { try { (db.exec(q)[0] || { values: [] }).values.forEach(v => o.add(v[0])); } catch (e) { /* the split database holds only some of the tables */ } }); return o; };
  const drawn = col('SELECT guid FROM element_instances'), known = new Set([...drawn, ...col('SELECT guid FROM elements_meta')]), mesh = col('SELECT geometry_hash FROM element_instances'), fd = fs.openSync(rowsFile, 'w');
  // each row: table, hash, what it is tied to (E<guid>, M<mesh hash>, or nothing), and its text when it is tied to nothing or FM_KEEP asks
  dbs.forEach((db, k) => (db.exec("SELECT name FROM sqlite_master WHERE type = 'table'")[0] || { values: [] }).values.forEach(([t]) => {
    const st = db.prepare('SELECT * FROM "' + t + '"'), rows = []; let text = '';
    while (st.step()) {
      const v = st.get(); if (t === 'project_metadata' && v[0] === 'import_date') continue;
      const plainRow = JSON.stringify(v.map(x => x instanceof Uint8Array ? md5(x) : x)), hash = md5(plainRow), g = v.find(x => typeof x === 'string' && known.has(x)), m = g ? null : v.find(x => typeof x === 'string' && mesh.has(x)); rows.push(hash);
      text += k + '.' + t + '\t' + hash + '\t' + (g ? 'E' + g : m ? 'M' + m : '') + '\t' + (!(g || m) || process.env.FM_KEEP ? plainRow.slice(0, 300) : '') + '\n'; if (text.length > 1e7) { fs.writeSync(fd, text); text = ''; }
    }
    st.free(); fs.writeSync(fd, text); tables[k + '.' + t] = [rows.length, md5(rows.sort().join())];
  })); fs.closeSync(fd);
  const f = logs.map(l => /§GEOM_\w+ .*failed=(\d+)/.exec(l)).filter(Boolean)[0], nDrawn = (tables['0.element_instances'] || [0])[0], lost = logs.filter(l => /§GEOM_SKIP guid/.test(l)).length;
  return { w, tables, drawn: nDrawn, seconds, failed: f ? +f[1] : route === 'open' ? w.threw : lost };
}
if (process.argv[2] === '--dump') dump(process.argv[3], process.argv[4], process.argv[5], process.argv[6], process.argv[7] + '.rows').then(r => { fs.writeFileSync(process.argv[7], JSON.stringify(r)); process.exit(0); }, e => { say(String(e && e.stack || e)); process.exit(1); });
/** The fair rule (header, F2): a = this tree, b = a base that failed elements; each { rows: file of rows, w }. */
async function fair(a, b) {
  const read = async f => { const o = {}; for await (const l of require('readline').createInterface({ input: fs.createReadStream(f, 'utf8'), crlfDelay: Infinity })) { const c = l.split('\t'); (o[c[0]] = o[c[0]] || []).push(c); } return o; };
  const A = await read(a.rows), B = await read(b.rows), drawnIn = X => new Set((X['0.element_instances'] || []).map(c => c[2].slice(1))), dA = drawnIn(A), dB = drawnIn(B), lost = new Set([...dA].filter(g => !dB.has(g)));
  const meshB = new Set(); Object.values(B).forEach(t => t.forEach(c => { if (c[2][0] === 'M') meshB.add(c[2]); }));
  const minus = (x, y) => { const n = new Map(); y.forEach(c => n.set(c[1], (n.get(c[1]) || 0) + 1)); return x.filter(c => { const k = n.get(c[1]) || 0; if (k) n.set(c[1], k - 1); return !k; }); };
  const o = { lost: lost.size, gone: [...dB].filter(g => !dA.has(g)).length, kept: 0, wrong: {}, listed: {} }, add = (w, t, side) => { const k = t + ' ' + side; w[k] = (w[k] || 0) + 1; };
  for (const t of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (!B[t]) { o.listed[t + ' (the base has no row)'] = A[t].length; continue; } const onlyB = minus(B[t], A[t] || []), onlyA = minus(A[t] || [], B[t]); o.kept += B[t].length - onlyB.length;
    onlyB.forEach(c => { if (!c[2]) add(o.listed, t, 'only base'); else if (!(c[2][0] === 'E' && lost.has(c[2].slice(1)))) add(o.wrong, t, 'only base'); });
    onlyA.forEach(c => { if (!c[2]) add(o.listed, t, 'only here'); else if (c[2][0] === 'E' ? !lost.has(c[2].slice(1)) : meshB.has(c[2])) add(o.wrong, t, 'only here'); });
  }
  o.ok = a.w.threw === 0 && a.failed === 0 && !o.gone && lost.size > 0 && lost.size <= b.w.threw && dB.size > 0 && !Object.keys(o.wrong).length; return o;
}
if (process.argv[2] !== '--dump') (async function () {
  let fails = 0, judged = 0; const ck = (id, ok, d) => { judged++; if (!ok) fails++; say('§W_FM ' + (ok ? 'PASS ' : 'FAIL ') + id + ' | ' + d); }, ROOT = process.env.FM_ROOT || HERE, BASE = process.env.FM_BASE || '';
  let nRun = 0; const run = (root, route, file, brk, lose) => { const out = path.join(process.env.FM_KEEP || require('os').tmpdir(), 'w_fm_' + process.pid + '_' + (++nRun) + '_' + route + (root === ROOT ? '_this' : '_base') + '.json'), r = require('child_process').spawnSync(process.execPath, ['--max-old-space-size=9000', __filename, '--dump', root, route, file, brk || 'none', out], { encoding: 'utf8', maxBuffer: 1 << 28, env: Object.assign({}, process.env, { FM_LOSE_NOW: lose || '' }) }); if (r.status !== 0 || !fs.existsSync(out)) return { err: (String(r.stdout).slice(-300) + ' ' + String(r.stderr).slice(-300) + ' ' + (r.signal || '')).replace(/\s+/g, ' ') }; const j = JSON.parse(fs.readFileSync(out, 'utf8')); fs.unlinkSync(out); j.rows = out + '.rows'; return j; }, drop = (...rs) => rs.forEach(r => { if (r && r.rows && !process.env.FM_KEEP) fs.unlinkSync(r.rows); });
  say('§W_FM break=' + (BREAK || 'none') + ' tree=' + (ROOT === HERE ? 'this one' : 'FM_ROOT') + ' base=' + (BASE ? 'FM_BASE' : 'none'));
  const files = ['SampleHouse', 'Duplex'].map(n => [n, path.join(HERE, 'IFC', n + '_ARC.ifc')]).concat((process.env.FM_IFC || '').split(';').filter(Boolean).map((f, i) => ['outside file ' + (i + 1), f])).filter(([n, f]) => { const ok = fs.existsSync(f); if (!ok) say('§W_FM INCONCLUSIVE ' + n + ' is not here'); return ok; });
  if (!BASE) say('§W_FM INCONCLUSIVE F2 F3 no FM_BASE: nothing to compare with');
  for (const [n, f] of files) for (const route of ['import', 'open'].filter(x => !process.env.FM_ROUTE || x === process.env.FM_ROUTE)) {
    const id = n + ', ' + route, a = run(ROOT, route, f, BREAK); if (a.err) { ck('F1 ' + id, false, 'the run failed: ' + a.err); continue; } if (!a.w.out) { drop(a); say('§W_FM VACUOUS ' + id + ' | no mesh was asked for'); continue; }
    ck('F1 ' + id, a.w.kept === 0 && a.failed === 0, a.w.kept + ' of ' + a.w.out + ' meshes never freed, ' + a.failed + ' elements failed, ' + a.drawn + ' drawn; heap ' + a.w.heap + ' MB, ' + a.seconds.toFixed(1) + ' s');
    if (!BASE) { drop(a); continue; } const b = run(BASE, route, f, '', process.env.FM_LOSE), ks = [...new Set([...Object.keys(a.tables || {}), ...Object.keys(b.tables || {})])]; if (b.err) { drop(a); ck('F2 ' + id, false, 'the base run failed: ' + b.err); continue; }
    const bad = ks.filter(k => JSON.stringify(a.tables[k]) !== JSON.stringify(b.tables[k])), rows = Object.values(a.tables).reduce((s, x) => s + x[0], 0); if (!rows) { drop(a, b); say('§W_FM VACUOUS F2 ' + id); continue; }
    if (b.w.threw) {
      const o = await fair(a, b); ck('F2 ' + id + ', FAIR RULE', o.ok, 'the base failed ' + b.w.threw + ', here ' + a.w.threw + '; drawn ' + b.drawn + ' -> ' + a.drawn + ', only here ' + o.lost + ', only in the base ' + o.gone + '; ' + o.kept + ' rows of the base unchanged; rows that break the rule ' + JSON.stringify(o.wrong));
      say('§W_FM   not judged, tied to no element or lost whole by the base: ' + JSON.stringify(o.listed));
    } else ck('F2 ' + id, !bad.length, (ks.length - bad.length) + ' of ' + ks.length + ' tables the same, ' + rows + ' rows; drawn ' + b.drawn + ' -> ' + a.drawn + ', failed ' + b.failed + ' -> ' + a.failed + (bad.length ? '; DIFFERENT ' + bad.map(k => k + ' ' + (b.tables[k] || [0])[0] + ' -> ' + (a.tables[k] || [0])[0]).join(', ') : ''));
    ck('F3 ' + id, a.w.heap <= b.w.heap, 'heap ' + b.w.heap + ' -> ' + a.w.heap + ' MB; never freed ' + b.w.kept + ' -> ' + a.w.kept + '; ' + b.seconds.toFixed(1) + ' -> ' + a.seconds.toFixed(1) + ' s'); drop(a, b);
  }
  say('§W_FM_VERDICT ' + (fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE') + ' judged=' + judged + ' fail=' + fails); process.exit(fails ? 1 : judged ? 0 : 2);
})();
