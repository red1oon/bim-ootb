#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-IMPORT-STOREY (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, M2D-IMPORT-STOREY). READ THE LOG; the exit code is not evidence.
// PROVES: common/ifc_storey_of.js, viewer/import_worker.js, modeller/dxf2bim/ifc_extract_core.js
// ISSUE THIS PROVES OR DISPROVES: does an element land on the storey 'Unknown' although the IFC states its storey, through the room it stands in or the assembly it is part of?
//   The expected storey is read HERE from the file's TEXT (own parser, own walk), never through the code under test.
//   S1 a public file through the real import worker + database builder: every element the file states a storey for has that storey, and none is given one the file does not state
//   S2 the same file through the Modeller's open (the shared extractor)     S3 a plan 'Unknown' is offered only when 5 or more elements truly have no storey (the plan's own minimum)
//   S4 a hand-written fixture for the ways no public file here has: a nested element, a room in a room, a filling and an opening with no place of their own, a part of a part, a containment in the building only (then its whole), a loop
//   S5 IS_IFC=<file>: the same on a file that is not in the repository; INCONCLUSIVE when absent. Counts only.
// RED: IS_ROOT=<main's tree> (S1 fails). Breaks (MUST exit 1): IS_BREAK=space (a containment in a room is hidden from the code under test) · IS_BREAK=assembly (an aggregation under an element is hidden).
// Run: node viewer/tests/witness_import_storey.js      needs web-ifc + sql.js (bim-compiler's node_modules, as witness_ifc_storeys.js); INCONCLUSIVE (exit 2) without them.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), HERE = path.join(__dirname, '..', '..'), ROOT = process.env.IS_ROOT || HERE, NM = path.join(process.env.HOME || '', 'bim-compiler', 'node_modules'), BREAK = process.env.IS_BREAK || '';
const say = s => console.log(s); let fails = 0, judged = 0; const ck = (id, ok, d) => { judged++; if (!ok) fails++; say('§W_IS ' + (ok ? 'PASS ' : 'FAIL ') + id + ' | ' + d); };
let WebIFC, initSqlJs; try { WebIFC = require(path.join(NM, 'web-ifc/web-ifc-api-node.js')); initSqlJs = require(path.join(NM, 'sql.js')); } catch (e) { say('§W_IS_VERDICT INCONCLUSIVE web-ifc or sql.js is not here: ' + String(e.message).split('\n')[0]); process.exit(2); }
const init = WebIFC.IfcAPI.prototype.Init; WebIFC.IfcAPI.prototype.Init = function () { this.SetWasmPath(path.join(NM, 'web-ifc') + '/', true); return init.call(this); };   // the worker passes a browser locator

// ── the file's own statement, from its text ──
function unescapeStep(s) { return s.replace(/\\X2\\([0-9A-F]+)\\X0\\/g, (m, h) => h.match(/.{4}/g).map(x => String.fromCharCode(parseInt(x, 16))).join('')).replace(/\\X\\([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/''/g, "'"); }
function stated(text) {   // guid -> { name of the storey or null, way }
  const cls = {}, guid = {}, name = {}, room = {}, up = { in: {}, whole: {}, nest: {}, host: {}, open: {} };
  text.split(/;\s*(?=#\d+\s*=|ENDSEC)/).forEach(l => { const m = /^[\s\S]{0,400}?#(\d+)\s*=\s*(IFC[A-Z0-9]+)\s*\(\s*'/.exec(l.length > 4000 && !/^\s*#\d+\s*=\s*IFCREL/.test(l) ? l.slice(0, 4000) : l); if (!m) return;   // what has a place starts with its GlobalId
    const i = m[1], c = m[2], b = l.slice(m.index + m[0].length - 1); cls[i] = c;
    if (/^IFCREL(CONTAINED|AGGREGATES|NESTS|VOIDS|FILLS)/.test(c)) { const r = (b.replace(/'(?:[^']|'')*'/g, '').match(/#\d+/g) || []).map(x => x.slice(1)), own = b.replace(/'(?:[^']|'')*'/g, "''").split(',')[1].indexOf('#') >= 0 ? r.slice(1) : r;   // without the owner history
      const put = (k, kids, p) => kids.forEach(x => { up[k][x] = p; });
      if (/CONTAINED/.test(c)) put('in', own.slice(0, -1), own[own.length - 1]); else put(/AGGR/.test(c) ? 'whole' : /NESTS/.test(c) ? 'nest' : /VOIDS/.test(c) ? 'host' : 'open', own.slice(1), own[0]);
    } else { const g = /^\s*'((?:[^']|'')*)'\s*,[^,]*,\s*(?:'((?:[^']|'')*)'|\$)/.exec(b); if (g) { guid[i] = g[1]; name[i] = g[2] == null ? null : unescapeStep(g[2]); } } });
  const walk = (i, seen) => { if (cls[i] === 'IFCBUILDINGSTOREY') return i; if (seen[i]) return null; seen = Object.assign({ [i]: 1 }, seen); for (const k of ['in', 'whole', 'nest', 'host', 'open']) if (up[k][i]) { const s = walk(up[k][i], seen); if (s) return s; } return null; };
  const out = {}, fold = n => { const l = n.toLowerCase(); for (const x of [' ceiling', ' tos', ' t.o.s.', ' top of steel', ' soffit']) if (l.endsWith(x)) return n.slice(0, -x.length).trim(); return n.trim(); };   // the import folds a reference level into its storey
  Object.keys(guid).forEach(i => { const s = walk(i, {}), p = up.in[i]; out[guid[i]] = { c: cls[i], raw: s && name[s], storey: s && fold(name[s]), way: !s ? 'none' : p && cls[p] === 'IFCBUILDINGSTOREY' ? 'direct' : p && cls[p] === 'IFCSPACE' ? 'space' : up.whole[i] || up.nest[i] ? (cls[up.whole[i]] === 'IFCBUILDINGSTOREY' ? 'direct' : 'assembly') : 'opening' }; });
  return out;
}
// ── the code under test ──
const owner = () => { const f = path.join(ROOT, 'common', 'ifc_storey_of.js'); if (!fs.existsSync(f)) return undefined; const O = require(f); if (!BREAK) return O;
  return Object.assign({}, O, { read: (api, id, T) => { const spatial = new Set(['IFCPROJECT', 'IFCSITE', 'IFCBUILDING', 'IFCBUILDINGSTOREY', 'IFCSPACE'].flatMap(k => { const v = api.GetLineIDsWithType(id, T[k]), a = []; for (let i = 0; i < v.size(); i++) a.push(v.get(i)); return a; }));
    const rooms = new Set(); { const v = api.GetLineIDsWithType(id, T.IFCSPACE); for (let i = 0; i < v.size(); i++) rooms.add(v.get(i)); }
    return O.read({ GetLine: (m, i) => api.GetLine(m, i), GetLineIDsWithType: (m, t) => { const v = api.GetLineIDsWithType(m, t), a = []; for (let i = 0; i < v.size(); i++) { const r = v.get(i); if (BREAK === 'space' && t === T.IFCRELCONTAINEDINSPATIALSTRUCTURE && rooms.has(api.GetLine(m, r).RelatingStructure.value)) continue; if (BREAK === 'assembly' && t === T.IFCRELAGGREGATES && !spatial.has(api.GetLine(m, r).RelatingObject.value)) continue; a.push(r); } return { size: () => a.length, get: i => a[i] }; } }, id, T); } }); };
const plain = () => ({ URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, Int8Array, Int16Array, ArrayBuffer, Map, Set, Object, Array, String, Number, parseInt, parseFloat, isNaN, isFinite, Promise, performance });
function importRoute(SQL, bytes, file) {   // viewer/import_worker.js, then viewer/import_db_builder.js
  return new Promise((res, rej) => { const V = path.join(ROOT, 'viewer'), logs = [], con = { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) }, C = f => require(path.join(ROOT, 'common', f));
    const self = { IfcDeclaredStoreys: require(path.join(V, 'ifc_declared_storeys.js')), GeorefFrame: C('georef_frame.js'), IfcGridRead: C('ifc_grid_read.js'), IfcStoreyOf: owner() }, c = Object.assign(plain(), { self, WebIFC, console: con, importScripts() {} });
    self.postMessage = m => { if (m.type === 'error') return rej(new Error(m.message)); if (m.type !== 'done') return; const c2 = Object.assign(plain(), { console: con }); vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(V, 'import_db_builder.js'), 'utf8'), c2); const o = c2.buildImportDBs(SQL, m); res({ db: new SQL.Database(new Uint8Array(o.metaDb || o.extractedDb)), logs }); };
    vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(V, 'import_worker.js'), 'utf8'), c); self.onmessage({ data: { arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), filename: file } }); });
}
async function openRoute(SQL, bytes, file) {   // the Modeller's open
  const M = path.join(ROOT, 'modeller'), api = new WebIFC.IfcAPI(), logs = []; await api.Init(); const O = owner(); if (O) global.IfcStoreyOf = O;
  const r = await require(path.join(M, 'ifc_open_db.js')).open({ WebIFC, ifcApi: api, SQL, Core: require(path.join(M, 'dxf2bim', 'ifc_extract_core.js')), GridRead: require(path.join(ROOT, 'common', 'ifc_grid_read.js')), GeorefFrame: require(path.join(ROOT, 'common', 'georef_frame.js')), bytes: new Uint8Array(bytes), name: file.replace(/\.ifc$/i, ''), log: l => logs.push(String(l)) });
  delete global.IfcStoreyOf; return { db: r.db, logs };
}
const rowsOf = db => { const r = db.exec('SELECT guid, storey FROM elements_meta'); return r.length ? r[0].values : []; };
function judge(id, rows, want, key) {
  const way = {}, bad = {}; let ok = 0, unknown = 0, none = 0, invented = 0;
  rows.forEach(([g, s]) => { const w = want[g]; if (s === 'Unknown') unknown++; if (!w || !w.storey) { none++; if (s !== 'Unknown') invented++; return; } way[w.way] = (way[w.way] || 0) + 1; if (s === w[key]) ok++; else bad[w.way] = (bad[w.way] || 0) + 1; });
  const n = rows.length - none;
  if (!n) { say('§W_IS VACUOUS ' + id + ' | the file states no storey for any of ' + rows.length + ' elements'); return unknown; }
  ck(id, ok === n && !invented, ok + ' of ' + n + ' elements on the storey the file states; by way ' + JSON.stringify(way) + (ok < n ? '; MISSED ' + JSON.stringify(bad) : '') + "; on 'Unknown' " + unknown + ', the file states none for ' + none + (invented ? '; INVENTED ' + invented : '')); return unknown;
}
// S4: hand-written from the schema. Every element is a proxy with no shape: only its place matters, so the owner is asked directly.
const FIX = "ISO-10303-21;HEADER;FILE_DESCRIPTION((''),'2;1');FILE_NAME('','',(''),(''),'','','');FILE_SCHEMA(('IFC4'));ENDSEC;DATA;" + [
  ['1', 'BUILDING'], ['2', 'BUILDINGSTOREY', 'L1'], ['3', 'BUILDINGSTOREY', 'L2'], ['4', 'SPACE', 'suite'], ['5', 'SPACE', 'bath'], ['10', 'WALL'], ['11', 'FURNITURE'], ['12', 'SANITARYTERMINAL'], ['13', 'VALVE'], ['14', 'CURTAINWALL'], ['15', 'ELEMENTASSEMBLY'], ['16', 'PLATE'], ['17', 'OPENINGELEMENT'], ['18', 'DOOR'], ['19', 'WALL'], ['20', 'MEMBER'], ['21', 'MEMBER'], ['22', 'WALL'], ['23', 'BEAM']
].map(([i, c, n]) => `#${i}=IFC${c}('G${i.padStart(21, '0')}',$,${n ? "'" + n + "'" : '$'},$,$,$,$${{ BUILDING: ',$,.ELEMENT.,$,$,$', BUILDINGSTOREY: ',$,.ELEMENT.,0.', SPACE: ',$,.ELEMENT.,.NOTDEFINED.,$', DOOR: ',$,$,$,.DOOR.,.NOTDEFINED.,$', ELEMENTASSEMBLY: ',$,$,.NOTDEFINED.' }[c] || ',$,.NOTDEFINED.'});`).join('') + [
  ['50', 'AGGREGATES', '#1', '(#2,#3)'], ['51', 'AGGREGATES', '#3', '(#4)'], ['52', 'AGGREGATES', '#4', '(#5)'], ['53', 'AGGREGATES', '#14', '(#15,#22)'], ['54', 'AGGREGATES', '#15', '(#16)'], ['55', 'AGGREGATES', '#20', '(#21)'], ['56', 'AGGREGATES', '#21', '(#20)'], ['57', 'NESTS', '#12', '(#13)']
].map(([i, c, p, k]) => `#${i}=IFCREL${c}('R${i.padStart(21, '0')}',$,$,$,${p},${k});`).join('') + [['60', '(#10,#14)', '#2'], ['61', '(#11,#12)', '#5'], ['62', '(#19,#22)', '#1']].map(([i, k, p]) => `#${i}=IFCRELCONTAINEDINSPATIALSTRUCTURE('R${i.padStart(21, '0')}',$,$,$,${k},${p});`).join('') +
  "#70=IFCRELVOIDSELEMENT('R000000000000000000070',$,$,$,#10,#17);#71=IFCRELFILLSELEMENT('R000000000000000000071',$,$,$,#17,#18);ENDSEC;END-ISO-10303-21;";
const HAND = { 10: ['L1', 'direct'], 11: ['L2', 'space'], 12: ['L2', 'space'], 13: ['L2', 'assembly'], 14: ['L1', 'direct'], 15: ['L1', 'assembly'], 16: ['L1', 'assembly'], 17: ['L1', 'opening'], 18: ['L1', 'opening'], 19: [null, 'unknown'], 20: [null, 'unknown'], 21: [null, 'unknown'], 22: ['L1', 'assembly'], 23: [null, 'unknown'], 4: ['L2', 'direct'], 5: ['L2', 'assembly'] };

(async () => {
  const SQL = await initSqlJs(); say('§W_IS break=' + (BREAK || 'none') + ' owner=' + (owner() ? 'common/ifc_storey_of.js' : 'NONE (a tree before it)'));
  const files = [['Duplex', path.join(HERE, 'IFC', 'Duplex_ARC.ifc')], ['SampleHouse', path.join(HERE, 'IFC', 'SampleHouse_ARC.ifc')]].filter(([n, f]) => { const ok = fs.existsSync(f); if (!ok) say('§W_IS INCONCLUSIVE ' + n + ' is not here'); return ok; });
  const priv = process.env.IS_IFC; if (priv && fs.existsSync(priv)) files.push(['the given file', priv]); else say('§W_IS INCONCLUSIVE S5 no IS_IFC: the file outside the repository is not judged');
  for (const [n, f] of files) {
    const bytes = fs.readFileSync(f), want = stated(bytes.toString('latin1')), S = f === priv ? 'S5' : 'S1', a = await importRoute(SQL, bytes, f === priv ? 'given.ifc' : path.basename(f));
    a.logs.filter(l => /§IMPORT_STOREY/.test(l)).forEach(l => say('  ' + l));
    const rows = rowsOf(a.db), unk = judge(S + ' import, ' + n, rows, want, 'storey'), truly = rows.filter(([g]) => !want[g] || !want[g].storey).length;
    ck('S3 the plan list, ' + n, (unk >= 5) === (truly >= 5), "'Unknown' holds " + unk + ' elements, the file states no storey for ' + truly + ': the plan is ' + (unk >= 5 ? 'offered' : 'not offered'));
    if (f !== priv) { const o = await openRoute(SQL, bytes, path.basename(f)); o.logs.filter(l => /§IMPORT_STOREY/.test(l)).forEach(l => say('  ' + l)); judge('S2 the Modeller\'s open, ' + n, rowsOf(o.db), want, 'raw'); }
  }
  const O = owner(); if (O) { const api = new WebIFC.IfcAPI(); await api.Init(); const id = api.OpenModel(new TextEncoder().encode(FIX)), r = O.read(api, id, WebIFC), t = stated(FIX), bad = [];
    Object.keys(HAND).forEach(i => { const g = r.of(+i), nm = g.storey === 2 ? 'L1' : g.storey === 3 ? 'L2' : g.storey == null ? null : '?', text = t['G' + String(i).padStart(21, '0')]; if (nm !== HAND[i][0] || g.route !== HAND[i][1] || !text || text.storey !== HAND[i][0]) bad.push('#' + i + ' ' + nm + '/' + g.route + ' text=' + (text ? text.storey : 'unread')); });
    ck('S4 the hand-written fixture', !bad.length, (Object.keys(HAND).length - bad.length) + ' of ' + Object.keys(HAND).length + ' by hand, by the owner and by the witness\'s own reader' + (bad.length ? '; WRONG ' + bad.join(', ') : '')); } else ck('S4 the hand-written fixture', false, 'this tree has no storey owner');
  say('§W_IS_VERDICT ' + (fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE') + ' judged=' + judged + ' fail=' + fails); process.exit(fails ? 1 : judged ? 0 : 2);
})().catch(e => { say('§W_IS_VERDICT FAIL error ' + (e && e.stack || e)); process.exit(1); });
