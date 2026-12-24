#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-IMPORT-SKIP-BODY (bim-compiler prompts/RVT_LANE.md §RVT-SKIPLIST). READ THE LOG; the exit code is not evidence.
// PROVES: viewer/import_worker.js, modeller/dxf2bim/ifc_extract_core.js, common/georef_frame.js
// ISSUE THIS PROVES OR DISPROVES: does the import draw nothing for an alarm, a controller, a sprinkler or a sensor although the file gives it a body, because its CLASS was on a list?
//   K1 a public file with one instance of each of the seven classes added, each with a body: all seven drawn, by the import and by the Modeller's open
//   K2 seven more with no representation: none drawn, none attempted                    K3 every other element: the same class, mesh and place as in the file without the additions
//   K4 every mesh web-ifc handed out was freed (kept, they fill the 4 GB WASM heap on a large file and the last elements fail; that is what the list was made for)
//   K5 a far file that holds only such devices is still brought to a local origin; in a mixed file they do not move the offset
//   K6 SK_IFC=<file>[;<file>…]: files outside the repository; drawn = the number whose body the file's TEXT states (own reader). INCONCLUSIVE when absent. Counts only.
// RED: SK_ROOT=<a tree before the change>. Breaks (MUST exit 1): SK_BREAK=list (the seven classes passed over again) · SK_BREAK=leak (nothing is freed) · SK_BREAK=pin (the pin's fallback taken out).
// Run: node viewer/tests/witness_import_skip_body.js      needs web-ifc + sql.js (bim-compiler's node_modules); INCONCLUSIVE (exit 2) without them.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), HERE = path.join(__dirname, '..', '..'), ROOT = process.env.SK_ROOT || HERE, NM = path.join(process.env.HOME || '', 'bim-compiler', 'node_modules'), BREAK = process.env.SK_BREAK || '';
const say = s => console.log(s); let fails = 0, judged = 0; const ck = (id, ok, d) => { judged++; if (!ok) fails++; say('§W_SK ' + (ok ? 'PASS ' : 'FAIL ') + id + ' | ' + d); };
let WebIFC, initSqlJs; try { WebIFC = require(path.join(NM, 'web-ifc/web-ifc-api-node.js')); initSqlJs = require(path.join(NM, 'sql.js')); } catch (e) { say('§W_SK_VERDICT INCONCLUSIVE web-ifc or sql.js is not here: ' + String(e.message).split('\n')[0]); process.exit(2); }
const CLASSES = ['IfcFireSuppressionTerminal', 'IfcAlarm', 'IfcSensor', 'IfcActuator', 'IfcController', 'IfcFlowInstrument', 'IfcProtectiveDeviceTrippingUnit'], isDev = c => CLASSES.indexOf(c) >= 0;

// ── web-ifc, watched: which elements were asked for, and what was handed out and never freed ──
const P = WebIFC.IfcAPI.prototype, init = P.Init, flat = P.GetFlatMesh, geom = P.GetGeometry; let W = null;
P.Init = function () { this.SetWasmPath(path.join(NM, 'web-ifc') + '/', true); return init.call(this); };   // the worker passes a browser locator
const watch = () => { W = { asked: new Set(), out: 0, kept: 0, last: [], heap: 0 }; };
const settle = () => { W.last.forEach(o => { if (!o.isDeleted()) W.kept++; }); W.last = []; };   // judged when the next element is asked for, so a large file holds no list
P.GetFlatMesh = function (m, id) { settle(); W.asked.add(id); const r = flat.call(this, m, id); W.out++; W.last.push(r.geometries); W.heap = this.wasmModule.HEAPU8.length; if (BREAK === 'leak') r.geometries.delete = () => {}; return r; };
P.GetGeometry = function (m, id) { const r = geom.call(this, m, id); W.out++; W.last.push(r); if (BREAK === 'leak') r.delete = () => {}; return r; };

// ── the file's own statement, from its text, line by line ──
async function stated(file) {   // class -> { n, body }; an instance has a body when its shape holds a representation that is not an axis, a footprint, a box or a plan
  const dev = [], shape = {}, rep = {}; let buf = '';
  for await (const line of require('readline').createInterface({ input: fs.createReadStream(file, 'latin1'), crlfDelay: Infinity })) {
    if (buf.length < 4000) buf += line; if (!/;\s*$/.test(line)) continue; const m = /^\s*#(\d+)\s*=\s*(IFC[A-Z0-9]+)\s*\((.*)$/.exec(buf); buf = ''; if (!m) continue;
    const c = CLASSES.find(k => k.toUpperCase() === m[2]);
    if (c) { const a = m[3].replace(/'(?:[^']|'')*'/g, "''").split(','); dev.push([c, /#(\d+)/.exec(a[6] || '')]); }
    else if (m[2] === 'IFCPRODUCTDEFINITIONSHAPE') shape[m[1]] = (m[3].match(/#\d+/g) || []).map(x => x.slice(1));
    else if (m[2] === 'IFCSHAPEREPRESENTATION') { const q = /^\s*#\d+\s*,\s*(?:'([^']*)'|\$)/.exec(m[3]); rep[m[1]] = !(q && /^(Axis|FootPrint|Box|Plan)$/.test(q[1] || '')); }
  }
  const out = {}; dev.forEach(([c, s]) => { const o = out[c] = out[c] || { n: 0, body: 0 }; o.n++; if (s && (shape[s[1]] || []).some(r => rep[r])) o.body++; }); return out;
}
// ── the code under test ──
const C = f => require(path.join(ROOT, 'common', f)), plain = () => ({ URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, Int8Array, Int16Array, ArrayBuffer, Map, Set, Object, Array, String, Number, parseInt, parseFloat, isNaN, isFinite, Promise, performance });
function workerSource() { const s = fs.readFileSync(path.join(ROOT, 'viewer', 'import_worker.js'), 'utf8'); if (BREAK !== 'list') return s; const a = 'for (const el of elements) {\n      if (', r = s.replace(a, a + JSON.stringify(CLASSES) + '.indexOf(el.ifcClass) >= 0 || '); if (r === s) { say('§W_SK_VERDICT INCONCLUSIVE the break found no place'); process.exit(2); } return r; }
function importRoute(SQL, bytes, file) {   // viewer/import_worker.js, then viewer/import_db_builder.js
  watch();
  return new Promise((res, rej) => { const V = path.join(ROOT, 'viewer'), logs = [], con = {}; con.log = con.warn = con.error = (...a) => { logs.push(a.join(' ')); };
    const self = { IfcDeclaredStoreys: require(path.join(V, 'ifc_declared_storeys.js')), GeorefFrame: C('georef_frame.js'), IfcGridRead: C('ifc_grid_read.js'), IfcStoreyOf: C('ifc_storey_of.js') }, c = Object.assign(plain(), { self, WebIFC, console: con, importScripts() {} });
    self.postMessage = m => { if (m.type === 'error') return rej(new Error(m.message)); if (m.type !== 'done') return; settle(); const c2 = Object.assign(plain(), { console: con }); vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(V, 'import_db_builder.js'), 'utf8'), c2); const o = c2.buildImportDBs(SQL, m); res({ db: new SQL.Database(new Uint8Array(o.metaDb || o.extractedDb)), logs, w: W }); };
    vm.createContext(c); vm.runInContext(workerSource(), c); self.onmessage({ data: { arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), filename: file } }); });
}
async function openRoute(SQL, bytes) {   // the Modeller's open
  watch(); const M = path.join(ROOT, 'modeller'), api = new WebIFC.IfcAPI(), logs = []; await api.Init();
  const r = await require(path.join(M, 'ifc_open_db.js')).open({ WebIFC, ifcApi: api, SQL, Core: require(path.join(M, 'dxf2bim', 'ifc_extract_core.js')), GridRead: C('ifc_grid_read.js'), GeorefFrame: C('georef_frame.js'), bytes: new Uint8Array(bytes), name: 'fixture', log: l => logs.push(String(l)) });
  settle(); return { db: r.db, logs, w: W };
}
const rowsOf = db => (db.exec('SELECT m.guid, m.ifc_class, m.discipline, i.geometry_hash, round(t.center_x,6), round(t.center_y,6), round(t.center_z,6) FROM elements_meta m JOIN element_instances i ON i.guid = m.guid JOIN element_transforms t ON t.guid = m.guid ORDER BY 1')[0] || { values: [] }).values;
const count = rows => { const o = {}; rows.forEach(r => { if (isDev(r[1])) o[r[1]] = (o[r[1]] || 0) + 1; }); return o; }, line = r => r.logs.filter(l => /§GEOM_FAST_SKIP/.test(l)).forEach(l => say('  ' + l));

(async () => {
  const SQL = await initSqlJs(); say('§W_SK break=' + (BREAK || 'none') + ' tree=' + (ROOT === HERE ? 'this one' : 'SK_ROOT'));
  const pub = path.join(HERE, 'IFC', 'SampleHouse_ARC.ifc');
  if (!fs.existsSync(pub)) say('§W_SK INCONCLUSIVE K1-K4 the public file is not here');
  else {
    const text = fs.readFileSync(pub, 'latin1'), host = /#\d+\s*=\s*IFCFURNI\w+\s*\('(?:[^']|'')*',\s*(#\d+),(?:\s*(?:'(?:[^']|'')*'|\$)\s*,){3}\s*(#\d+),\s*(#\d+),/.exec(text), top = 1e7;
    if (!host) { say('§W_SK_VERDICT INCONCLUSIVE no furniture to borrow a body from'); process.exit(2); }
    const add = CLASSES.map((c, i) => ['A', 'B'].map((k, j) => `#${top + i * 2 + j}=${c.toUpperCase()}('${k}${String(i).padStart(21, '0')}',${host[1]},'${k}',$,$,${host[2]},${j ? '$' : host[3]},$,.NOTDEFINED.);\n`).join('')).join('');
    const at = text.lastIndexOf('ENDSEC;'), withDev = Buffer.from(text.slice(0, at) + add + text.slice(at), 'latin1'), bare = Buffer.from(text, 'latin1');
    for (const [n, run] of [['import', b => importRoute(SQL, b, 'fixture.ifc')], ['the Modeller\'s open', b => openRoute(SQL, b)]]) {
      const a = await run(withDev), rows = rowsOf(a.db), got = rows.filter(r => /^A0/.test(r[0])), none = rows.filter(r => /^B0/.test(r[0])); line(a);
      ck('K1 ' + n, got.length === 7 && got.every(r => isDev(r[1])) && got.every(r => r[2] !== 'ARC'), got.length + ' of 7 devices with a body drawn: ' + got.map(r => r[1] + '/' + r[2]).join(' '));
      const asked = CLASSES.filter((c, i) => a.w.asked.has(top + i * 2 + 1)).length; ck('K2 ' + n, !none.length && (n !== 'import' || !asked), none.length + ' of 7 without a representation drawn, ' + asked + ' attempted' + (n === 'import' ? '' : ' (this route attempts all; an empty mesh is not drawn)'));
      ck('K4 ' + n, a.w.out > 0 && a.w.kept === 0, a.w.kept + ' of ' + a.w.out + ' meshes web-ifc handed out were never freed');
      const b = rowsOf((await run(bare)).db), rest = rows.filter(r => !/^[AB]0{5}/.test(r[0])); if (!b.length) { say('§W_SK VACUOUS K3 ' + n); continue; }
      ck('K3 ' + n, JSON.stringify(rest) === JSON.stringify(b), rest.length + ' other elements, ' + b.length + ' in the file without the additions; class, discipline, mesh and place compared');
    }
  }
  const GF = C('georef_frame.js'), pinInput = BREAK === 'pin' ? (t, c) => t.filter(x => !GF.PIN_EXCLUDED_CLASSES[c[x.guid]]) : GF.pinInput, pin = (t, c) => { const r = GF.range(pinInput(t, c)); return GF.pin(r.min, r.max, null).offset.join(','); };
  const wall = { guid: 'w', cx: 500000, cy: 200000, cz: 3 }, alarm = { guid: 'a', cx: 500040, cy: 200000, cz: 3 }, cls = { w: 'IfcWall', a: 'IfcAlarm' };
  ck('K5 the offset of a far file', pin([alarm], cls) === '500040,200000,0' && pin([wall, alarm], cls) === '500000,200000,0', 'devices only ' + pin([alarm], cls) + '; a wall and a device ' + pin([wall, alarm], cls));

  const given = (process.env.SK_IFC || '').split(';').filter(f => f && fs.existsSync(f)); if (!given.length) say('§W_SK INCONCLUSIVE K6 no SK_IFC: files outside the repository are not judged');
  for (let i = 0; i < given.length; i++) {
    const want = await stated(given[i]), r = await importRoute(SQL, fs.readFileSync(given[i]), 'given.ifc'), got = count(rowsOf(r.db)); line(r);
    const ks = Object.keys(want); if (!ks.some(k => want[k].body)) { say('§W_SK VACUOUS K6 file ' + (i + 1) + ' | no device of these classes with a body'); continue; }
    ck('K6 file ' + (i + 1), ks.every(k => want[k].body === (got[k] || 0)) && r.w.kept === 0, ks.map(k => k + ' in the file ' + want[k].n + ', with a body ' + want[k].body + ', drawn ' + (got[k] || 0)).join('; ') + '; heap ' + Math.round(r.w.heap / 1048576) + ' MB, never freed ' + r.w.kept);
  }
  say('§W_SK_VERDICT ' + (fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE') + ' judged=' + judged + ' fail=' + fails); process.exit(fails ? 1 : judged ? 0 : 2);
})().catch(e => { say('§W_SK_VERDICT FAIL error ' + (e && e.stack || e)); process.exit(1); });
