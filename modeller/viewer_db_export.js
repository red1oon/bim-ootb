// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — §D43 (prompts/DXF2BIM_FOUNDATION_LAYOUT... see prompts/DXF2BIM_FOUNDATION_LANE.md §D43): Export ▸ Viewer database (.db).
// The Modeller's own save is the signed op-log (`kernel_ops`): the Viewer cannot open it as a building. This writes the Viewer's database from the same model:
// IFC4 (Bonsai.ifc.build) -> the SAME extractor core the Node tool uses (dxf2bim/ifc_extract_core.js, web-ifc + sql.js) -> <name>_extracted.db. No new schema, no new extractor.
// Read the §VIEWERDB lines after every run.
(function () {
  'use strict';
  var TAG = '§VIEWERDB', _base = (document.currentScript && document.currentScript.src) || location.href, _core = null;
  function loadCore() {
    if (window.IfcExtractCore) return Promise.resolve(true);
    if (_core) return _core;
    // §ONE-FRAME: the extractor takes the site facts (true_north_*, site_*) from common/georef_frame.js, a global it finds only when loaded BEFORE it (dxf_export_ui, reg_report_ui and the open worker all do);
    // without it the export said "§GEOREF unavailable" and wrote 4 project_metadata rows where the Node extractor on the same IFC writes 10 (nightly 2026-12-12, W-VIEWERDB V1b).
    var one = function (u, fail) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = new URL(u, _base).href; s.onload = res; s.onerror = function () { _core = null; rej(new Error(fail)); }; document.head.appendChild(s); }); };
    _core = (window.GeorefFrame ? Promise.resolve() : one('../common/georef_frame.js', 'load failed common/georef_frame.js')).then(function () { return window.IfcStoreyOf ? null : one('../common/ifc_storey_of.js', 'load failed common/ifc_storey_of.js'); }).then(function () { return window.IfcGridRead ? null : one('../common/ifc_grid_read.js', 'load failed common/ifc_grid_read.js'); }).then(function () { return one('dxf2bim/ifc_extract_core.js?v=1d72396b', 'load failed dxf2bim/ifc_extract_core.js'); });
    return _core;
  }
  function nameOf() {   // the drawing set's own @SET when a DXF set was converted (a person typed it), else the open model's name
    var D = window.DxfImportUI && window.DxfImportUI.state, E = window.DxfMetaEditor && window.DxfMetaEditor.state, mk = E && E.sheets ? E.sheets.map(function (sh) { return (sh.marks || []).filter(function (m) { return m.key === 'SET'; })[0]; }).filter(Boolean)[0] : null, set = (mk && mk.value) || (D && D.gate && D.gate.set);
    return String(set || window.__dwName || 'model').replace(/[^A-Za-z0-9_-]/g, '') || 'model'; }
  var heapMB = function () { return window.performance && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null; };
  // §M3B-CARRY (prompts/MODELLER_MASTER.md §RESUME 2026-11-02 "M-3(b) SPEC"): the opened building's authored NON-ARC bodies (STR members/footings/columns, ACMV fans, any discipline) and its bodyless opening rows
  // reach the export without ever becoming scene meshes or op-log rows. ARC stays the edited substrate; the rest is read from the opened DB (window.__dwBuf + __dwGeoBuf) by the SAME seed code (ArcEditable.buildSeedOps
  // {rest:true}: one owner of "which rows are ARC"), folded by the renderer's own Library.foldInsert, written by Bonsai.ifc.build, then released. Same rule for a resident, a local .db and a P-X IFC open (all set __dwBuf).
  async function carryRest() {
    var A = window.ArcEditable, L = window.Bonsai.library, buf = window.__dwBuf;
    if (!(A && A.buildSeedOps && L && L.foldInsert && L.registerRealGeometry && buf && window.SQL)) { console.log(TAG + ' §M3B-CARRY none (no opened building substrate: __dwBuf=' + !!buf + ')'); return null; }
    var t0 = performance.now(), h0 = heapMB(), bdb = null, gdb = null;
    try {
      bdb = new window.SQL.Database(new Uint8Array(buf)); gdb = window.__dwGeoBuf ? new window.SQL.Database(new Uint8Array(window.__dwGeoBuf)) : null;
      var built = A.buildSeedOps(bdb, gdb || undefined, { rest: true, building: window.__dwName, except: window.__arcFidByGuid || {} });   // §STR-HELD: what the scene holds leaves from the scene
      var rows = function (sql) { try { var r = bdb.exec(sql); return r.length ? r[0].values : []; } catch (e) { return []; } };
      var nameBy = {}; rows("SELECT guid, element_name FROM elements_meta").forEach(function (v) { nameBy[v[0]] = v[1]; });
      var added = []; built.geomAssets.forEach(function (a) { if (!L.hasRealGeometry(a.hash)) added.push(a.hash); });
      L.registerRealGeometry(built.geomAssets);
      var vertsBy = {}, assetVerts = 0, maxOne = 0; built.geomAssets.forEach(function (a) { var n = a.v.length / 3; vertsBy[a.hash] = n; assetVerts += n; if (n > maxOne) maxOne = n; });
      var instVerts = 0, byClass = {}, ops = built.ops.filter(function (o) { return !(o.params && o.params.anchorOnly); }).map(function (o) {
        instVerts += vertsBy[o.params.realGeomHash] || 0; var c = o.params.ifc_class; byClass[c] = (byClass[c] || 0) + 1;
        return { id: 'c:' + o.outputGuid, op_type: 'GEOM_INSERT', parameters: o.params, outputGuid: o.outputGuid, carried: { guid: o.outputGuid, name: nameBy[o.outputGuid] || null } }; });
      // bodyless opening rows (a Modeller-exported .db keeps them as IfcOpeningElement + rel_fills_host; a resident's openings are GEOM_CUT rows already, so those are skipped, never doubled)
      var fid = window.__arcFidByGuid || {}, cutDone = {}; window.Bonsai.oplog._geomOps().forEach(function (o) { if (o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide) cutDone[o.parameters.slide.opening] = 1; });
      var openN = 0, openRows = rows("SELECT r.opening_guid, r.host_guid, r.filling_guid, b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ, m.element_name FROM rel_fills_host r JOIN elements_meta m ON m.guid = r.opening_guid AND m.ifc_class = 'IfcOpeningElement' JOIN element_world_bbox b ON b.guid = r.opening_guid");
      openRows.forEach(function (v) { if (cutDone[v[0]]) return; openN++;
        ops.push({ id: 'c:' + v[0], op_type: 'GEOM_CUT', parent: fid[v[1]] != null ? fid[v[1]] : null, parameters: { parent: fid[v[1]] != null ? fid[v[1]] : null, void: { c1: [v[3], v[4], v[5]], c2: [v[6], v[7], v[8]] }, slide: { opening: v[0], filling: v[2], fillingFid: fid[v[2]] != null ? fid[v[2]] : null }, provenance: 'carried:opening' }, carried: { guid: v[0], name: v[9] } }); });
      var h1 = heapMB(), skip = new Set(Object.keys(byClass));
      console.log(TAG + ' §M3B-CARRY rows=' + (ops.length - openN) + ' openings=' + openN + ' refused=' + built.skipped.length + ' byClass=' + JSON.stringify(byClass) + ' | cost: sceneMeshes=0 oplogRows=0 distinctMeshes=' + built.geomAssets.length + ' meshVerts=' + assetVerts + ' largestMeshVerts=' + maxOne +
        ' | a re-seed would add instanceMeshes=' + (ops.length - openN) + ' instanceVerts=' + instVerts + ' (~' + (instVerts / 1e6 * 0.17).toFixed(2) + ' GB at 0.17 GB/Mvert)' + ' | heapMB before=' + h0 + ' withCarried=' + h1 + ' ms=' + Math.round(performance.now() - t0));
      return { ops: ops, skipDerivedClasses: skip, added: added, release: function () { return L.releaseRealGeometry(added); }, stats: { rows: ops.length - openN, openings: openN, instVerts: instVerts, assetVerts: assetVerts, byClass: byClass, refused: built.skipped.length } };
    } finally { try { if (bdb) bdb.close(); } catch (e) { } try { if (gdb) gdb.close(); } catch (e) { } }
  }
  // §DRAWN-TABLES (prompts/DRAWN_SERVICES_FILM.md §2): the walk's drawn services have no mesh (a drawn run is an anchor-only line op, drawn FP equipment an anchor-only marker), so the IFC build
  // above drops them. They reach the Viewer DB as two tables of STATED values read from the committed op-log rows (no re-derivation, no invented shape): the line (from/to, drawn width, system,
  // the op's HeightBasis) and the marker (position, kind, label, class, ObjectType, HeightBasis). The sheet is stored and never shown. A table is written only when it has rows.
  function writeDrawn(sdb) {
    var ops = window.Bonsai.oplog._geomOps(), lines = [], marks = [], byBasis = {};
    ops.forEach(function (o) {
      var P = o.parameters, d = P && P._dw; if (!P || !P.anchorOnly || !d) return;
      var pl = P.placement || {};
      if (d.kind === 'drawn-main' && P.line && P.line.from && P.line.to) { lines.push([d.sheet == null ? null : String(d.sheet), d.piece, P.line.from[0], P.line.from[1], P.line.from[2], P.line.to[0], P.line.to[1], P.line.to[2], d.widthMm == null ? null : d.widthMm, d.system == null ? null : String(d.system), d.heightBasis == null ? null : String(d.heightBasis), d.heightLabel == null ? null : String(d.heightLabel)]); byBasis[d.heightBasis] = (byBasis[d.heightBasis] || 0) + 1; }
      else if (d.kind === 'drawn-equipment' || d.meshState === 'noMesh') { marks.push([d.sheet == null ? null : String(d.sheet), d.item, d.itemKind == null ? null : String(d.itemKind), pl.x, pl.y, pl.z, d.heightBasis == null ? null : String(d.heightBasis), d.label == null ? null : String(d.label), d.ifcClass == null ? null : String(d.ifcClass), d.objectType == null ? null : String(d.objectType)]); }
    });
    if (lines.length) { sdb.run('CREATE TABLE drawn_walk_line(sheet TEXT, piece INTEGER, x0 REAL, y0 REAL, z0 REAL, x1 REAL, y1 REAL, z1 REAL, width_drawn_mm REAL, system TEXT, basis TEXT, label TEXT)');
      var si = sdb.prepare('INSERT INTO drawn_walk_line VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'); lines.forEach(function (r) { si.run(r); }); si.free(); }
    if (marks.length) { sdb.run('CREATE TABLE drawn_walk_marker(sheet TEXT, item INTEGER, kind TEXT, x REAL, y REAL, z REAL, basis TEXT, label TEXT, ifc_class TEXT, object_type TEXT)');
      var sm = sdb.prepare('INSERT INTO drawn_walk_marker VALUES (?,?,?,?,?,?,?,?,?,?)'); marks.forEach(function (r) { sm.run(r); }); sm.free(); }
    // the ONE-FRAME offset (common/georef_frame.js metadataRows): the opened building's own georef_offset_* rows + unit_scale reach the export unchanged. The IFC built above is already in the local frame, so the
    // extractor never sees the offset; without these rows the exported drawn values could not be put back on the map.
    var off = 0, bdb = null;
    try { if (window.__dwBuf && window.SQL) { bdb = new window.SQL.Database(new Uint8Array(window.__dwBuf));
      var r = bdb.exec("SELECT key, value FROM project_metadata WHERE key IN ('georef_offset_x','georef_offset_y','georef_offset_z','unit_scale')");
      (r.length ? r[0].values : []).forEach(function (v) { DictSave.replace(sdb, 'project_metadata', { key: v[0], value: v[1] }); off++; }); } } catch (e) { console.warn(TAG + ' offset carry failed ' + e); } finally { try { if (bdb) bdb.close(); } catch (e2) { } }
    console.log(TAG + ' §DRAWN-TABLES lines=' + lines.length + ' markers=' + marks.length + ' byBasis=' + JSON.stringify(byBasis) + ' offsetRows=' + off);
    return { lines: lines.length, markers: marks.length, offsetRows: off };
  }
  // §ROOM-TABLE (prompts/DXF2BIM_MODELLER_LANE.md §L52): the rooms a converted drawing states travel as invisible anchors (the IFC build skips them) and are written as the walker's room record,
  // the extractor's own columns. spatial_structure is the Find panel's and is not touched. Written only when there are rooms.
  function writeRooms(sdb) {
    var rows = window.Bonsai.oplog._geomOps().filter(function (o) { return o.parameters && o.parameters.anchorOnly && o.parameters._room; });
    if (!rows.length) return 0;
    sdb.run('CREATE TABLE IF NOT EXISTS ifc_spaces (guid TEXT PRIMARY KEY, name TEXT, long_name TEXT, storey TEXT, object_type TEXT, predefined_type TEXT, center_x REAL, center_y REAL, center_z REAL, size_x REAL, size_y REAL, size_z REAL)');
    var st = DictSave.prepare(sdb, 'replace', 'ifc_spaces', ['guid', 'name', 'long_name', 'storey', 'object_type', 'predefined_type', 'center_x', 'center_y', 'center_z', 'size_x', 'size_y', 'size_z']);
    rows.forEach(function (o, i) { var P = o.parameters, b = P.bbox, c = P.placement, h = b[5] - b[4]; st.run(['dxf-room-' + o.id, String(i + 1), P._room.name, P.storey || null, null, null, c.x, c.y, c.z + h / 2, b[1] - b[0], b[3] - b[2], h]); });
    st.free();
    console.log(TAG + ' §ROOM-TABLE rooms=' + rows.length);
    return rows.length;
  }
  // BIMCompiler ROOM_INJECTION_HYBRID §R1: the room evidence a converted drawing states (printed labels / areas, drawn separators) travels as invisible anchors
  // and is written as room_evidence (model metres; a separator's first two points in x0..y1, all of them in pts). Written only when there is evidence.
  function writeEvidence(sdb) {
    var rows = window.Bonsai.oplog._geomOps().filter(function (o) { return o.parameters && o.parameters.anchorOnly && o.parameters._evidence; });
    if (!rows.length) return 0;
    sdb.run('CREATE TABLE IF NOT EXISTS room_evidence (id INTEGER PRIMARY KEY, storey TEXT, kind TEXT, text TEXT, area_m2 REAL, x0 REAL, y0 REAL, x1 REAL, y1 REAL, pts TEXT, inferred INTEGER, sheet TEXT)');
    var st = DictSave.prepare(sdb, 'insert', 'room_evidence', ['storey', 'kind', 'text', 'area_m2', 'x0', 'y0', 'x1', 'y1', 'pts', 'inferred', 'sheet']), by = {};
    rows.forEach(function (o) { var P = o.parameters, E = P._evidence, a = E.pts[0], b = E.pts[1] || E.pts[0]; by[E.kind] = (by[E.kind] || 0) + 1;
      st.run([P.storey || null, E.kind, E.text || null, E.area_m2 == null ? null : E.area_m2, a[0], a[1], b[0], b[1], JSON.stringify(E.pts), E.inferred ? 1 : 0, E.sheet || null]); });
    st.free();
    console.log(TAG + ' §ROOM-EVIDENCE rows=' + rows.length + ' byKind=' + JSON.stringify(by));
    return rows.length;
  }
  window.Bonsai = window.Bonsai || {};
  window.Bonsai.carryRest = carryRest;   // SPEC_SHEETS §ROUND-TRIP-CLOSING gap 7: "Redraw from the current model" (dxf_export_ui.js runCurrent) carries the same rest
  window.Bonsai.exportViewerDb = async function (opts) {
    var O = window.Bonsai.oplog;
    if (!O || !O.db || O.length === 0) { console.log(TAG + ' nothing to export (author or convert something first)'); return null; }
    await loadCore();
    var t0 = performance.now(), carry = (opts && opts.carry === false) ? null : await carryRest(), built;   // opts.carry === false = the witness's falsifier (mechanism off)
    try { built = await window.Bonsai.ifc.build(carry ? { carried: carry } : undefined); }
    finally { if (carry) { var rel = carry.release(); console.log(TAG + ' §M3B-CARRY released ' + rel + ' transient mesh registrations; heapMB after build=' + heapMB()); } }
    if (!built || !built.bytes || built.bytes.length < 1000) { console.log(TAG + ' FAIL the IFC build is empty bytes=' + (built && built.bytes ? built.bytes.length : 0)); return null; }
    await window.Bonsai.ifc.lib();   // §BOOT-WEIGHT move 1: web-ifc loads on first use (bonsai_ifc.js, the one loader)
    var api = new window.WebIFC.IfcAPI(); await api.Init(function (p) { return new URL((p === 'web-ifc.wasm' ? '../common/lib/' : 'lib/') + p, _base).href; });
    var Core = window.IfcExtractCore, sdb = new window.SQL.Database(), name = nameOf(), prefix = name.toUpperCase().replace(/[^A-Z0-9]/g, '') || 'MODEL', exLog = [];
    await Core.extractToDb({ WebIFC: window.WebIFC, ifcApi: api, ifcData: built.bytes, db: Core.sqljsDb(sdb), Buf: Core.browserBuf, buildingName: prefix, sourceName: name + '.ifc',
      log: function (m) { exLog.push(String(m)); }, progress: function () { } });
    var one = function (sql) { try { var r = sdb.exec(sql); return r.length ? r[0].values[0][0] : null; } catch (e) { return null; } };
    var drawnInfo = (opts && opts.drawn === false) ? null : writeDrawn(sdb);   // opts.drawn === false = the witness's falsifier (mechanism off)
    var rooms = writeRooms(sdb);
    var evidence = writeEvidence(sdb);
    var tables = sdb.exec("select name from sqlite_master where type='table'")[0].values.map(function (v) { return v[0]; }), counts = {};
    tables.forEach(function (t) { counts[t] = one('select count(*) from "' + t + '"'); });
    var bytes = sdb.export(), elements = one('select count(*) from elements_meta');
    console.log(TAG + ' name=' + name + ' ifcBytes=' + built.bytes.length + ' elements=' + elements + ' tables=' + tables.length + ' dbBytes=' + bytes.length + ' ms=' + Math.round(performance.now() - t0) + ' counts=' + JSON.stringify(counts));
    if (!opts || opts.download !== false) {
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })); a.download = name + '_extracted.db'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
      catch (e) { console.warn(TAG + ' download failed ' + e); }
    }
    sdb.close();
    return { bytes: bytes, elements: elements, tables: tables, counts: counts, name: name, drawn: drawnInfo, rooms: rooms, evidence: evidence, exLog: exLog, ifcBytes: built.bytes, storeySay: built.storeySay };
  };
})();
