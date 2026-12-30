// ⚠ DO NOT REMOVE — P-X (prompts/DXF2BIM_ARCHITECT_REVIEW.md ### P-X SPEC — Witness: W-IFC-OPEN-ONE). Read the log after every run.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ifc_open_worker.js — the Modeller's raw-IFC open, off the main thread (as the retired import-worker path was): hosts the shared extractor
// (dxf2bim/ifc_extract_core.js) + the residents' rule (ifc_open_db.js). Input { bytes: ArrayBuffer, name: file stem }.
// Output { type: 'done', bytes: Uint8Array (the building DB), logs, kept, total, ms } or { type: 'error', message, logs }. The extractor's own § lines pass through in logs.
importScripts('../common/lib/web-ifc-api-iife.js', '../common/lib/sql-wasm.js', '../common/ifc_storey_of.js', 'dxf2bim/ifc_extract_core.js', 'ifc_open_db.js');
try { importScripts('../common/dict_save.js', 'source_shape.js'); } catch (eS) { console.warn('§SRC-SHAPE unavailable: source_shape.js failed to load ' + eS.message); }   // §EXPORT-SHAPE: the export keeps the source shape of an opened element
try { importScripts('../common/ifc_grid_read.js'); } catch (eG) { console.warn('§IFC-GRID unavailable: reader failed to load ' + eG.message); }   // §4.2a: the one grid reader (the extractor logs 'unavailable' if it is missing)
try { importScripts('../common/ifc_curve_read.js'); } catch (eC) { console.warn('§IFC-CURVES unavailable: reader failed to load ' + eC.message); }   // §RVT-SITE-LINES-MODELLER: a site drawing's lines; after ifc_grid_read.js, whose placement reader it uses
try { importScripts('../common/georef_frame.js'); } catch (eF) { console.warn('§GEOREF unavailable: georef_frame.js failed to load ' + eF.message); }   // §ONE-FRAME: the rebase rule + site facts, the same module the Viewer import calls
self.onmessage = async function (e) {
  var d = e.data, logs = [], base = self.location.href;
  // §OPEN-PROGRESS (prompts/LargeRVT.md §4k): the page is told each stage, and the element count at most 4 times a second (the core calls back per element)
  var lastSay = 0, say = function (text, done, total, force) { var now = Date.now(); if (!force && now - lastSay < 250) return; lastSay = now; self.postMessage({ type: 'progress', text: text, done: done || 0, total: total || 0 }); };
  try {
    say('loading the model reader', 0, 0, true);
    var api = new self.WebIFC.IfcAPI();
    await api.Init(function (p) { return new URL((p === 'web-ifc.wasm' ? '../common/lib/' : 'lib/') + p, base).href; });
    var SQL = await self.initSqlJs({ locateFile: function (f) { return new URL((f === 'sql-wasm.wasm' ? '../common/lib/' : 'lib/') + f, base).href; } });
    var nativeMaps = null;   // §12b: the unit / meaning data rows for the authoring tool's own property sets; absent = no untyped value gets an SI value
    try { var rm = await fetch(new URL('dxf2bim/native_maps.json', base).href); if (rm.ok) nativeMaps = await rm.json(); else logs.push('§PSET_NATIVE maps unavailable (' + rm.status + ')'); } catch (eM) { logs.push('§PSET_NATIVE maps unavailable ' + eM.message); }
    say('reading the file', 0, 0, true);
    var out = await self.IfcOpenDb.open({ progress: function (t) { var m = /(\d+)\/(\d+)/.exec(String(t)); if (m) say('shaping the elements: ' + m[1] + ' of ' + m[2], +m[1], +m[2], m[1] === m[2]); else say(String(t)); }, nativeMaps: nativeMaps, WebIFC: self.WebIFC, ifcApi: api, SQL: SQL, Core: self.IfcExtractCore, bytes: new Uint8Array(d.bytes), name: d.name, forceGeorefOffset: d.forceGeorefOffset || null,
      log: function (l) { l = String(l); if (/^§(SUMMARY|PSET_COMMON|PSET_NATIVE|GEOM_EMPTY|REL_FILLS_HOST|IFC-OPEN-X|IFC-CURVES|GEOREF|SRC-SHAPE)|\[S220\] §GEOREF|FAIL/.test(l)) logs.push(l); } });
    say('writing the model (' + out.kept + ' elements)', 0, 0, true);
    var bytes = out.db.export(); out.db.close();
    self.postMessage({ type: 'done', bytes: bytes, logs: logs, georefOffset: out.georefOffset, total: out.total, kept: out.kept, ms: out.ms }, [bytes.buffer]);
  } catch (err) {
    self.postMessage({ type: 'error', message: String((err && err.message) || err), logs: logs });
  }
};
