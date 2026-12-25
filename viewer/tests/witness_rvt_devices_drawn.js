#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-DEVICES-DRAWN (prompts/RVT_LANE.md §RVT-DEVICES-DRAWN). READ THE LOG; the exit code is not evidence.
// PROVES: viewer/import_worker.js
// ISSUE THIS PROVES OR DISPROVES: a .rvt goes through the Viewer's IFC import after the reader, and that import passed over alarms, controllers and five more
//   device classes by a class list, so a .rvt's devices were never stored or drawn. Does a reader-made file now keep them, while an IFC file imports as before?
//   D1 a public file given the reader's own header and one instance of each of the seven classes with a body: all seven stored, none ARC; §IMPORT_TOTALS verdict=PASS
//   D2 THE SAME BYTES without the reader's header (an IFC file): no device stored, every other row as in the file without the additions; verdict=NOT_JUDGED
//      and, with RD_ROOT=<a tree before the change>: every stored row equal to that tree's on the same bytes
//   D3 every other element of D1 = the file without the additions: class, discipline, mesh, place
//   D4 RD_IFC=<file>[;<file>…]: reader outputs outside the repository (counts only): devices stored = devices whose body the file's TEXT states;
//      with RD_ROOT every other row equal to that tree's. INCONCLUSIVE when absent.
// Breaks (MUST exit 1): RD_BREAK=list (the class list in force for a reader-made file) · RD_BREAK=header (the header test always false) · RD_BREAK=leak (always true: an IFC file treated as reader-made)
// Run: node viewer/tests/witness_rvt_devices_drawn.js      needs web-ifc + sql.js (bim-compiler's node_modules); INCONCLUSIVE (exit 2) without them.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), HERE = path.join(__dirname, '..', '..'), OLD = process.env.RD_ROOT || '', NM = path.join(process.env.HOME || '', 'bim-compiler', 'node_modules'), BREAK = process.env.RD_BREAK || '';
const say = s => console.log(s); let fails = 0, judged = 0; const ck = (id, ok, d) => { judged++; if (!ok) fails++; say('§W_RD ' + (ok ? 'PASS ' : 'FAIL ') + id + ' | ' + d); };
let WebIFC, initSqlJs; try { WebIFC = require(path.join(NM, 'web-ifc/web-ifc-api-node.js')); initSqlJs = require(path.join(NM, 'sql.js')); } catch (e) { say('§W_RD_VERDICT INCONCLUSIVE web-ifc or sql.js is not here: ' + String(e.message).split('\n')[0]); process.exit(2); }
const CLASSES = ['IfcFireSuppressionTerminal', 'IfcAlarm', 'IfcSensor', 'IfcActuator', 'IfcController', 'IfcFlowInstrument', 'IfcProtectiveDeviceTrippingUnit'], isDev = c => CLASSES.indexOf(c) >= 0;
const READER_HEAD = "FILE_NAME('fixture.ifc','2026-12-25T00:00:00',('rvt-rs'),('DrunkOnJava/rvt-rs'),'rvt-rs 0.29.0','rvt-rs STEP writer','');";   // the reader's own stamp, as it writes it

const P = WebIFC.IfcAPI.prototype, init = P.Init; P.Init = function () { this.SetWasmPath(path.join(NM, 'web-ifc') + '/', true); return init.call(this); };   // the worker passes a browser locator
const plain = () => ({ URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, Int8Array, Int16Array, ArrayBuffer, Map, Set, Object, Array, String, Number, parseInt, parseFloat, isNaN, isFinite, Promise, performance });
const SWAPS = { list: ['_rvtMade ? {} : _DEVICE_CLASSES', '_DEVICE_CLASSES'], header: ["var _rvtMade = _psRvt || /FILE_NAME\\([^;]*'rvt-rs STEP writer'/.test(_headTxt);", 'var _rvtMade = false;'], leak: ["var _rvtMade = _psRvt || /FILE_NAME\\([^;]*'rvt-rs STEP writer'/.test(_headTxt);", 'var _rvtMade = true;'] };
function workerSource(root) {
  const s = fs.readFileSync(path.join(root, 'viewer', 'import_worker.js'), 'utf8'); if (!BREAK || root !== HERE) return s;
  const w = SWAPS[BREAK], r = w ? s.replace(w[0], w[1]) : s; if (r === s) { say('§W_RD_VERDICT INCONCLUSIVE the break ' + BREAK + ' found no place'); process.exit(2); } return r;
}
function importRoute(SQL, root, bytes, file) {   // viewer/import_worker.js, then viewer/import_db_builder.js, of one tree
  return new Promise((res, rej) => { const V = path.join(root, 'viewer'), C = f => require(path.join(root, 'common', f)), logs = [], con = {}; con.log = con.warn = con.error = (...a) => { logs.push(a.join(' ')); };
    const self = { IfcDeclaredStoreys: require(path.join(V, 'ifc_declared_storeys.js')), GeorefFrame: C('georef_frame.js'), IfcGridRead: C('ifc_grid_read.js'), IfcStoreyOf: C('ifc_storey_of.js') }, c = Object.assign(plain(), { self, WebIFC, console: con, importScripts() {} });
    for (const f of ['room_outline.js']) { try { self.RoomOutline = C(f); } catch (e) { /* an older tree has none */ } }
    try { self.IfcSurfaceNames = c.IfcSurfaceNames = require(path.join(V, 'ifc_surface_names.js')); } catch (e) { /* an older tree has none */ }
    self.postMessage = m => { if (m.type === 'error') return rej(new Error(m.message)); if (m.type !== 'done') return; const c2 = Object.assign(plain(), { console: con }); vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(V, 'import_db_builder.js'), 'utf8'), c2); const o = c2.buildImportDBs(SQL, m); res({ db: new SQL.Database(new Uint8Array(o.metaDb || o.extractedDb)), logs }); };
    vm.createContext(c); vm.runInContext(workerSource(root), c); self.onmessage({ data: { arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), filename: file } }); });
}
const rowsOf = db => (db.exec('SELECT m.guid, m.ifc_class, m.discipline, i.geometry_hash, round(t.center_x,6), round(t.center_y,6), round(t.center_z,6) FROM elements_meta m JOIN element_instances i ON i.guid = m.guid JOIN element_transforms t ON t.guid = m.guid ORDER BY 1')[0] || { values: [] }).values;
const totals = r => (r.logs.filter(l => /§IMPORT_TOTALS/.test(l)).pop() || ''), verdictOf = l => (/verdict=(\S+)/.exec(l) || [])[1] || 'none', same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// the file's own statement, from its text: class -> { n, body } (a body = a representation that is not an axis, a footprint, a box or a plan)
async function stated(file) {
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

(async () => {
  const SQL = await initSqlJs(); say('§W_RD break=' + (BREAK || 'none') + ' old_tree=' + (OLD ? 'given' : 'none'));
  const pub = path.join(HERE, 'IFC', 'SampleHouse_ARC.ifc');
  if (!fs.existsSync(pub)) say('§W_RD INCONCLUSIVE D1-D3 the public file is not here');
  else {
    const text = fs.readFileSync(pub, 'latin1'), host = /#\d+\s*=\s*IFCFURNI\w+\s*\('(?:[^']|'')*',\s*(#\d+),(?:\s*(?:'(?:[^']|'')*'|\$)\s*,){3}\s*(#\d+),\s*(#\d+),/.exec(text), top = 1e7;
    if (!host) { say('§W_RD_VERDICT INCONCLUSIVE no furniture to borrow a body from'); process.exit(2); }
    const add = CLASSES.map((c, i) => `#${top + i}=${c.toUpperCase()}('A${String(i).padStart(21, '0')}',${host[1]},'A',$,$,${host[2]},${host[3]},$,.NOTDEFINED.);\n`).join('');
    const at = text.lastIndexOf('ENDSEC;'), withDev = text.slice(0, at) + add + text.slice(at), asReader = withDev.replace(/FILE_NAME\s*\([^;]*\);/, READER_HEAD);
    if (asReader === withDev || asReader.indexOf(READER_HEAD) > 4000) { say('§W_RD_VERDICT INCONCLUSIVE the fixture took no reader header'); process.exit(2); }
    const B = t => Buffer.from(t, 'latin1'), bare = rowsOf((await importRoute(SQL, HERE, B(text), 'fixture.ifc')).db);
    if (!bare.length) { say('§W_RD_VERDICT INCONCLUSIVE the public file stored no element'); process.exit(2); }

    const a = await importRoute(SQL, HERE, B(asReader), 'fixture.ifc'), ra = rowsOf(a.db), got = ra.filter(r => /^A0/.test(r[0])); say('  ' + totals(a));
    ck('D1 reader-made, the seven classes', got.length === 7 && got.every(r => isDev(r[1]) && r[2] !== 'ARC') && new Set(got.map(r => r[1])).size === 7 && verdictOf(totals(a)) === 'PASS', got.length + ' of 7 stored: ' + got.map(r => r[1] + '/' + r[2]).join(' ') + ' ; totals verdict=' + verdictOf(totals(a)));
    ck('D3 reader-made, every other element', same(ra.filter(r => !/^A0/.test(r[0])), bare), ra.length - got.length + ' other elements, ' + bare.length + ' in the file without the additions; class, discipline, mesh and place compared');

    const b = await importRoute(SQL, HERE, B(withDev), 'fixture.ifc'), rb = rowsOf(b.db), devB = rb.filter(r => isDev(r[1])); say('  ' + totals(b));
    ck('D2 the same bytes as an IFC file', devB.length === 0 && same(rb, bare) && /^NOT_JUDGED/.test(verdictOf(totals(b))), devB.length + ' devices stored (0 = as before the change), ' + rb.length + ' rows against ' + bare.length + ' ; totals verdict=' + verdictOf(totals(b)));
    if (!OLD) say('§W_RD INCONCLUSIVE D2-old no RD_ROOT: not compared with a tree before the change');
    else { const o = rowsOf((await importRoute(SQL, OLD, B(withDev), 'fixture.ifc')).db); ck('D2-old the same bytes on the tree before the change', o.length > 0 && same(rb, o), rb.length + ' rows here, ' + o.length + ' there, row for row'); }
  }
  const given = (process.env.RD_IFC || '').split(';').filter(f => f && fs.existsSync(f)); if (!given.length) say('§W_RD INCONCLUSIVE D4 no RD_IFC: reader outputs outside the repository are not judged');
  for (let i = 0; i < given.length; i++) {
    const want = await stated(given[i]), bytes = fs.readFileSync(given[i]), r = await importRoute(SQL, HERE, bytes, 'given.ifc'), rows = rowsOf(r.db), got = {}; rows.forEach(x => { if (isDev(x[1])) got[x[1]] = (got[x[1]] || 0) + 1; }); say('  ' + totals(r).replace(/file=\S+/, 'file=(' + (i + 1) + ')'));
    const ks = Object.keys(want); if (!ks.some(k => want[k].body)) { say('§W_RD VACUOUS D4 file ' + (i + 1) + ' | no device of these classes with a body'); continue; }
    let rest = 'not compared (no RD_ROOT)', restOk = true;
    if (OLD) { const o = rowsOf((await importRoute(SQL, OLD, bytes, 'given.ifc')).db), mine = rows.filter(x => !isDev(x[1])); restOk = o.length > 0 && same(mine, o.filter(x => !isDev(x[1]))); rest = mine.length + ' other rows against ' + o.length + ' on the tree before, ' + (restOk ? 'equal' : 'DIFFERENT'); }
    ck('D4 file ' + (i + 1), ks.every(k => want[k].body === (got[k] || 0)) && restOk && verdictOf(totals(r)) === 'PASS', ks.map(k => k + ' in the file ' + want[k].n + ', with a body ' + want[k].body + ', stored ' + (got[k] || 0)).join('; ') + ' ; every other element: ' + rest + ' ; totals verdict=' + verdictOf(totals(r)));
  }
  say('§W_RD_VERDICT ' + (fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE') + ' judged=' + judged + ' fail=' + fails + (judged && !fails && (!OLD || !given.length) ? ' (partial: ' + [!OLD ? 'no tree before the change' : '', !given.length ? 'no reader output given' : ''].filter(Boolean).join(', ') + ')' : '')); process.exit(fails ? 1 : judged ? 0 : 2);
})().catch(e => { say('§W_RD_VERDICT FAIL error ' + (e && e.stack || e)); process.exit(1); });
