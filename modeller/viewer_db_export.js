// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — §D43 (prompts/DXF2BIM_FOUNDATION_LAYOUT... see prompts/DXF2BIM_FOUNDATION_LANE.md §D43): Export ▸ Viewer database (.db).
// The Modeller's own save is the signed op-log (`kernel_ops`): the Viewer cannot open it as a building. This writes the Viewer's database from the same model:
// with a building open: that building's own database + what the session changed (§SAVE-OPENED); without one, and for what is new or edited:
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
    _core = (window.GeorefFrame ? Promise.resolve() : one('../common/georef_frame.js', 'load failed common/georef_frame.js')).then(function () { return window.IfcStoreyOf ? null : one('../common/ifc_storey_of.js', 'load failed common/ifc_storey_of.js'); }).then(function () { return one('dxf2bim/ifc_extract_core.js?v=e663ce19', 'load failed dxf2bim/ifc_extract_core.js'); });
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
      var built = A.buildSeedOps(bdb, gdb || undefined, { rest: true, building: window.__dwName });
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
    if (lines.length) { sdb.run('DROP TABLE IF EXISTS drawn_walk_line'); sdb.run('CREATE TABLE drawn_walk_line(sheet TEXT, piece INTEGER, x0 REAL, y0 REAL, z0 REAL, x1 REAL, y1 REAL, z1 REAL, width_drawn_mm REAL, system TEXT, basis TEXT, label TEXT)');
      var si = sdb.prepare('INSERT INTO drawn_walk_line VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'); lines.forEach(function (r) { si.run(r); }); si.free(); }
    if (marks.length) { sdb.run('DROP TABLE IF EXISTS drawn_walk_marker'); sdb.run('CREATE TABLE drawn_walk_marker(sheet TEXT, item INTEGER, kind TEXT, x REAL, y REAL, z REAL, basis TEXT, label TEXT, ifc_class TEXT, object_type TEXT)');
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
  // ── §SAVE-OPENED (prompts/RVT_LANE.md §MODELLER-SAVE-KEEPS — Witness: W-SAVEDB-KEEPS). The Viewer's own save writes the database it HOLDS; so does this one when a building is open: that database + what this session changed.
  // Before 2026-12-24 the whole model was rebuilt as an IFC of the op-log, and every fact the IFC writer does not know (grid, unit, types, property sets, tags, rooms) was lost, each ARC element renamed "<class> <op id>".
  // No list of tables to keep: a table nobody here knows survives because nothing touches it. The IFC route is used for what is new or edited (and, when the meshes are in a second file, for the bodies).
  var BODY = ['element_transforms', 'element_instances', 'element_world_bbox'];
  function rowsOf(db, sql) { var r = db.exec(sql); return r.length ? r[0].values : []; }
  function tablesOf(db) { return rowsOf(db, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").map(function (v) { return v[0]; }); }
  function colsOf(db, t) { return rowsOf(db, 'PRAGMA table_info("' + t + '")').map(function (v) { return v[1]; }); }
  function openedModel() {
    var b = window.__dwBuf, db = null; if (!b || !window.SQL) return null;
    try { db = new window.SQL.Database(b instanceof Uint8Array ? b : new Uint8Array(b)); } catch (e) { console.warn(TAG + ' §SAVE-OPENED the opened database is not readable: ' + e); return null; }
    var tabs = tablesOf(db), M = { db: db, cls: {}, name: {}, box: {}, bodied: {}, building: null };
    if (tabs.indexOf('elements_meta') < 0) { db.close(); return null; }
    var n = 0, by = {}, hasB = colsOf(db, 'elements_meta').indexOf('building') >= 0;
    rowsOf(db, 'SELECT guid, ifc_class, element_name' + (hasB ? ', building' : '') + ' FROM elements_meta').forEach(function (v) { n++; M.cls[v[0]] = v[1]; M.name[v[0]] = v[2]; if (v[3] != null) by[v[3]] = (by[v[3]] || 0) + 1; });
    if (!n) { db.close(); return null; }
    M.n = n; M.building = Object.keys(by).sort(function (x, y) { return by[y] - by[x]; })[0] || null;
    M.geo = tabs.indexOf('component_geometries') >= 0 ? 'component_geometries' : tabs.indexOf('base_geometries') >= 0 ? 'base_geometries' : null;   // real_geometry.js geometryTable's order
    M.own = !window.__dwGeoBuf && !!M.geo;
    if (tabs.indexOf('element_instances') >= 0) rowsOf(db, 'SELECT guid FROM element_instances WHERE geometry_hash IS NOT NULL').forEach(function (v) { M.bodied[v[0]] = 1; });
    if (tabs.indexOf('element_world_bbox') >= 0) rowsOf(db, 'SELECT guid, minX, minY, minZ, maxX, maxY, maxZ FROM element_world_bbox').forEach(function (v) { M.box[v[0]] = v.slice(1); });
    var rf = window.ArcEditable && window.ArcEditable.readerRefusedMap ? window.ArcEditable.readerRefusedMap(db) : null; M.refused = rf ? rf.refused : {};
    return M;
  }
  // the classes whose authored bodies stay in the database, so the regenerated STR skeleton of that class is not written beside them (§M3B-NO-DOUBLE); no body is folded for it
  function keptClasses(M) { var fbg = window.__arcFidByGuid || {}, s = new Set(); Object.keys(M.bodied).forEach(function (g) { if (fbg[g] == null && !M.refused[g] && M.cls[g]) s.add(M.cls[g]); }); return { ops: [], skipDerivedClasses: s, release: function () { return 0; } }; }
  // saveOnOpened(M, sdb, B, off): M.db becomes the save. sdb = the database extracted from the IFC of the new / edited elements (null: nothing new or edited); B = Bonsai.ifc.build's `opened` answer; off = the map offset the extractor took off.
  function saveOnOpened(M, sdb, B, off) {
    var db = M.db, t0 = performance.now(), tabs = tablesOf(db), has = function (t) { return tabs.indexOf(t) >= 0; }, inX = {}, xTabs = sdb ? tablesOf(sdb) : [];
    if (sdb && off && (off[0] || off[1] || off[2])) {   // the opened database is in its own frame: the extractor's rebase is put back
      sdb.run('UPDATE element_transforms SET center_x=center_x+?, center_y=center_y+?, center_z=center_z+?', off); sdb.run('UPDATE element_world_bbox SET minX=minX+?, maxX=maxX+?, minY=minY+?, maxY=maxY+?, minZ=minZ+?, maxZ=maxZ+?', [off[0], off[0], off[1], off[1], off[2], off[2]]);
      sdb.run('UPDATE storey_elevation SET elevation_attr_m=elevation_attr_m+?, placement_z_m=placement_z_m+?', [off[2], off[2]]); sdb.run('UPDATE spatial_structure SET elevation=elevation+?', [off[2]]); }
    if (sdb) rowsOf(sdb, 'SELECT guid, ifc_class FROM elements_meta').forEach(function (v) { inX[v[0]] = v[1]; });
    var fbg = window.__arcFidByGuid || {}, live = {}; window.Bonsai.oplog._geomOps().forEach(function (o) { if (o.op_type === 'GEOM_INSERT') live[o.id] = 1; });
    var gone = Object.keys(fbg).filter(function (g) { return M.cls[g] != null && !live[fbg[g]]; }), goneSet = new Set(gone);
    var remade = (M.own ? B.edited : Object.keys(inX)).filter(function (g) { return M.cls[g] != null && inX[g] && !goneSet.has(g); }), edited = B.edited.filter(function (g) { return !goneSet.has(g); });
    // no box in place of a mesh the reader refused; no body row without its mesh (a building whose meshes are in a second file)
    var noBody = Object.keys(M.bodied).filter(function (g) { return !goneSet.has(g) && !inX[g] && (M.refused[g] || !M.own); }), why = {};
    noBody.forEach(function (g) { var k = M.refused[g] ? 'reader-refused-mesh' : 'no-body-written'; (why[k] = why[k] || {})[M.cls[g]] = (why[k][M.cls[g]] || 0) + 1; });
    db.run('BEGIN');
    db.run('CREATE TEMP TABLE _save_set (kind TEXT, id TEXT, PRIMARY KEY (kind, id))');
    var put = db.prepare('INSERT OR IGNORE INTO _save_set VALUES (?,?)'), set = function (kind, list) { list.forEach(function (g) { put.run([kind, g]); }); }, IN = function (k) { return " IN (SELECT id FROM _save_set WHERE kind='" + k + "')"; };
    set('gone', gone); set('remade', remade); set('edited', edited); set('nobody', noBody);
    var drop = function (t, col, kind) { if (has(t) && colsOf(db, t).indexOf(col) >= 0) db.run('DELETE FROM "' + t + '" WHERE "' + col + '"' + IN(kind)); };
    if (has('element_instances')) db.run('INSERT OR IGNORE INTO _save_set SELECT \'mesh\', geometry_hash FROM element_instances WHERE geometry_hash IS NOT NULL AND (guid' + IN('gone') + ' OR guid' + IN('remade') + ' OR guid' + IN('nobody') + ')');
    if (gone.length) tabs.forEach(function (t) { colsOf(db, t).filter(function (c) { return /(^|_)guid$/.test(c); }).forEach(function (c) {
      if (c === 'filling_guid') db.run('UPDATE "' + t + '" SET filling_guid=NULL WHERE filling_guid' + IN('gone')); else drop(t, c, 'gone'); }); });   // the hole outlives its door
    if (noBody.length) BODY.forEach(function (t) { drop(t, 'guid', 'nobody'); });
    if (edited.length) {   // rows that state where the element stood
      if (has('element_source_shape')) { if (has('rel_fills_host')) db.run('DELETE FROM element_source_shape WHERE guid IN (SELECT opening_guid FROM rel_fills_host WHERE host_guid' + IN('edited') + ')'); drop('element_source_shape', 'guid', 'edited'); }
      if (has('door_operation') && colsOf(db, 'door_operation').indexOf('origin') >= 0) db.run('UPDATE door_operation SET x_axis=NULL, y_axis=NULL, z_axis=NULL, origin=NULL WHERE guid' + IN('edited'));
    }
    if (remade.length) { drop('slide_hosts', 'host_guid', 'remade'); drop('slide_openings', 'host_guid', 'remade'); drop('rel_material_layer_set', 'element_guid', 'remade'); }   // tied to the old mesh's own frame / face ranges
    var added = 0, openingsStated = 0, copied = {};
    // copy(t, keep, over): rows of sdb's table t into the save, the columns both have; over = the row the session made replaces the opened one
    var copy = function (t, keep, over, to) {
      to = to || t; if (xTabs.indexOf(t) < 0) return; var xc = colsOf(sdb, t), rows = rowsOf(sdb, 'SELECT * FROM "' + t + '"').filter(function (v) { var r = {}; xc.forEach(function (c, i) { r[c] = v[i]; }); v.row = r; return keep(r); });
      if (!rows.length) return;
      if (!has(to)) { db.run(rowsOf(sdb, "SELECT sql FROM sqlite_master WHERE type='table' AND name='" + t + "'")[0][0]); tabs.push(to); }
      var cc = colsOf(db, to).filter(function (c) { return xc.indexOf(c) >= 0; }), rest = cc.filter(function (c) { return c !== 'guid'; }), ins = db.prepare('INSERT OR IGNORE INTO "' + to + '" (' + cc.join(',') + ') VALUES (' + cc.map(function () { return '?'; }).join(',') + ')'),
        n = 0, up = over && rest.length ? db.prepare('UPDATE "' + to + '" SET ' + rest.map(function (c) { return c + '=?'; }).join(',') + ' WHERE guid=?') : null, bi = xc.indexOf('building') >= 0 && M.building != null;
      rows.forEach(function (v) { var r = v.row; if (bi) r.building = M.building; if (up) { up.run(rest.map(function (c) { return r[c]; }).concat([r.guid])); if (db.getRowsModified()) { n++; return; } } ins.run(cc.map(function (c) { return r[c]; })); n += db.getRowsModified(); });
      ins.free(); if (up) up.free(); if (n) copied[to] = (copied[to] || 0) + n;
    };
    if (sdb) {
      var stated = {}; if (has('element_source_shape')) rowsOf(db, 'SELECT guid FROM element_source_shape').forEach(function (v) { stated[v[0]] = 1; });
      var isNew = {}; Object.keys(inX).forEach(function (g) { if (M.cls[g] != null) return; if (inX[g] === 'IfcOpeningElement' && stated[g]) { openingsStated++; return; } isNew[g] = 1; added++; });   // an opened hole with its source shape is held as the open holds it: no element row
      var body = {}; remade.forEach(function (g) { body[g] = 1; }); var isBody = function (r) { return !!(body[r.guid] || isNew[r.guid]); };
      BODY.forEach(function (t) { copy(t, isBody, true); });
      var need = {}; rowsOf(sdb, 'SELECT guid, geometry_hash FROM element_instances').forEach(function (v) { if (body[v[0]] || isNew[v[0]]) need[v[1]] = 1; });
      copy('component_geometries', function (r) { return !!need[r.geometry_hash]; }, false, M.own ? M.geo : 'component_geometries');
      copy('elements_meta', function (r) { return !!isNew[r.guid]; });
      // storeys: the opened model's stay; one the session added comes in under the opened building; one it renamed or moved is updated, with the elements in it
      var bld = has('spatial_structure') ? rowsOf(db, "SELECT guid FROM spatial_structure WHERE type='IfcBuilding'").map(function (v) { return v[0]; }) : [], held = {}, synth = {};
      if (has('spatial_structure')) rowsOf(db, 'SELECT guid FROM spatial_structure').forEach(function (v) { held[v[0]] = 1; });
      if (xTabs.indexOf('spatial_structure') >= 0) rowsOf(sdb, "SELECT guid FROM spatial_structure WHERE type='IfcBuilding'").forEach(function (v) { if (bld.length) synth[v[0]] = 1; });
      var under = function (r) { if (synth[r.parent_guid]) r.parent_guid = bld[0]; return true; };
      copy('spatial_structure', function (r) { return !held[r.guid] && !synth[r.guid] && under(r); });
      copy('storey_elevation', function (r) { return !held[r.guid]; });
      copy('rel_aggregates', function (r) { return (!held[r.child_guid] && !M.cls[r.child_guid] && under(r)); });
      if (B.levels) {
        var now = {}; rowsOf(sdb, "SELECT guid, name FROM spatial_structure WHERE type='IfcBuildingStorey'").forEach(function (v) { now[v[0]] = v[1]; });
        var was = has('storey_elevation') ? rowsOf(db, 'SELECT guid, name FROM storey_elevation') : [];   // a renamed storey: every row that names it (elements not drawn here, rooms, axes) follows; a name two storeys share is not guessed
        was.forEach(function (v) { var nn = now[v[0]]; if (nn == null || v[1] == null || nn === v[1] || was.filter(function (x) { return x[1] === v[1]; }).length !== 1) return;
          tabs.forEach(function (t) { if (colsOf(db, t).indexOf('storey') >= 0) db.run('UPDATE "' + t + '" SET storey=? WHERE storey=?', [nn, v[1]]); }); });
        var us = db.prepare('UPDATE elements_meta SET storey=? WHERE guid=?'); rowsOf(sdb, 'SELECT guid, storey FROM elements_meta').forEach(function (v) { if (M.cls[v[0]] != null && v[1] && v[1] !== 'Unknown') us.run([v[1], v[0]]); }); us.free();
        if (has('storey_elevation')) copy('storey_elevation', function (r) { return !!held[r.guid]; }, true);
        if (has('spatial_structure')) { var ss = db.prepare('UPDATE spatial_structure SET name=?, elevation=? WHERE guid=?'); rowsOf(sdb, "SELECT name, elevation, guid FROM spatial_structure WHERE type='IfcBuildingStorey'").forEach(function (v) { if (held[v[2]]) ss.run(v); }); ss.free(); } }
      copy('element_type', function (r) { return M.cls[r.guid] != null; }, true);   // a type this session gave an opened element
      copy('project_metadata', function () { return true; });
      var done = BODY.concat(['component_geometries', 'elements_meta', 'spatial_structure', 'storey_elevation', 'rel_aggregates', 'project_metadata']);
      xTabs.forEach(function (t) { if (done.indexOf(t) >= 0) return; var gc = colsOf(sdb, t).filter(function (c) { return /(^|_)guid$/.test(c) && c !== 'type_guid'; });   // the new elements' rows; a table with no element column (types, layers) by its own key
        copy(t, function (r) { return !gc.length || gc.some(function (c) { return isNew[r[c]]; }); }); });
    }
    if (has(M.geo || '')) db.run('DELETE FROM "' + M.geo + '" WHERE geometry_hash' + IN('mesh') + ' AND geometry_hash NOT IN (SELECT geometry_hash FROM element_instances WHERE geometry_hash IS NOT NULL)');
    put.free(); db.run('DROP TABLE _save_set'); db.run('COMMIT');
    var left = rowsOf(db, 'SELECT count(*) FROM elements_meta')[0][0], due = M.n - gone.length + added, bare = {}; Object.keys(M.cls).forEach(function (g) { if (!M.bodied[g] && !goneSet.has(g)) bare[M.cls[g]] = (bare[M.cls[g]] || 0) + 1; });
    var line = TAG + ' §SAVE-OPENED opened=' + M.n + ' deleted=' + gone.length + ' new=' + added + ' saved=' + left + (left === due ? '' : ' FAIL due=' + due) + ' | body: edited=' + edited.length + ' remade=' + remade.length + ' notSaved=' + noBody.length + ' ' + JSON.stringify(why) + ' openedWithoutBody=' + JSON.stringify(bare) + ' drawnWithoutMesh=' + B.noMesh.length +
      ' skeletonNotSaved=' + B.derived + ' | openingsHeldAsOpened=' + openingsStated + ' tables=' + tabs.length + ' rowsFromSession=' + JSON.stringify(copied) + ' bodiesIn=' + (M.own ? 'the opened database' : 'a second file') + ' ms=' + Math.round(performance.now() - t0);
    (left === due ? console.log : console.error)(line);
    return { opened: M.n, deleted: gone.length, added: added, saved: left, edited: edited.length, bodyNotSaved: noBody.length };
  }
  window.Bonsai = window.Bonsai || {};
  window.Bonsai.carryRest = carryRest;   // SPEC_SHEETS §ROUND-TRIP-CLOSING gap 7: "Redraw from the current model" (dxf_export_ui.js runCurrent) carries the same rest
  window.Bonsai.exportViewerDb = async function (opts) {
    var O = window.Bonsai.oplog;
    var M = (opts && opts.carry === false) ? null : openedModel();   // opts.carry === false = the witness's falsifier: the route before §SAVE-OPENED, with no carry
    if (!O || !O.db || (O.length === 0 && !M)) { console.log(TAG + ' nothing to export (author or convert something first)'); return null; }
    await loadCore();
    var t0 = performance.now(), carry = (opts && opts.carry === false) ? null : M && M.own ? keptClasses(M) : await carryRest(), built;
    try { built = await window.Bonsai.ifc.build(carry || M ? { carried: carry, opened: M } : undefined); }
    finally { if (carry) { var rel = carry.release(); console.log(TAG + ' §M3B-CARRY released ' + rel + ' transient mesh registrations; heapMB after build=' + heapMB()); } }
    var unchanged = !!(M && built && built.opened && !built.bytes);   // nothing new, nothing edited: no IFC, no extraction
    if (!unchanged && (!built || !built.bytes || built.bytes.length < 1000)) { console.log(TAG + ' FAIL the IFC build is empty bytes=' + (built && built.bytes ? built.bytes.length : 0)); if (M) M.db.close(); return null; }
    var Core = window.IfcExtractCore, sdb = null, name = nameOf(), prefix = name.toUpperCase().replace(/[^A-Z0-9]/g, '') || 'MODEL', exLog = [], ex = null, kept = null;
    if (!unchanged) {
    await window.Bonsai.ifc.lib();   // §BOOT-WEIGHT move 1: web-ifc loads on first use (bonsai_ifc.js, the one loader)
    var api = new window.WebIFC.IfcAPI(); await api.Init(function (p) { return new URL((p === 'web-ifc.wasm' ? '../common/lib/' : 'lib/') + p, _base).href; });
    sdb = new window.SQL.Database();
    ex = await Core.extractToDb({ WebIFC: window.WebIFC, ifcApi: api, ifcData: built.bytes, db: Core.sqljsDb(sdb), Buf: Core.browserBuf, buildingName: prefix, sourceName: name + '.ifc',
      log: function (m) { exLog.push(String(m)); }, progress: function () { } });
    }
    if (M) { kept = saveOnOpened(M, sdb, built.opened, ex && ex.georefOffset); if (sdb) sdb.close(); sdb = M.db; }
    var one = function (sql) { try { var r = sdb.exec(sql); return r.length ? r[0].values[0][0] : null; } catch (e) { return null; } };
    var drawnInfo = (opts && opts.drawn === false) ? null : writeDrawn(sdb);   // opts.drawn === false = the witness's falsifier (mechanism off)
    var rooms = writeRooms(sdb);
    var evidence = writeEvidence(sdb);
    var tables = sdb.exec("select name from sqlite_master where type='table'")[0].values.map(function (v) { return v[0]; }), counts = {};
    tables.forEach(function (t) { counts[t] = one('select count(*) from "' + t + '"'); });
    var bytes = sdb.export(), elements = one('select count(*) from elements_meta');
    console.log(TAG + ' name=' + name + ' ifcBytes=' + (built.bytes ? built.bytes.length : 0) + ' elements=' + elements + ' tables=' + tables.length + ' dbBytes=' + bytes.length + ' ms=' + Math.round(performance.now() - t0) + ' heapMB=' + heapMB() + ' counts=' + JSON.stringify(counts));
    if (!opts || opts.download !== false) {
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })); a.download = name + '_extracted.db'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
      catch (e) { console.warn(TAG + ' download failed ' + e); }
    }
    sdb.close();
    return { bytes: bytes, elements: elements, tables: tables, counts: counts, name: name, drawn: drawnInfo, rooms: rooms, evidence: evidence, exLog: exLog, ifcBytes: built.bytes, kept: kept };
  };
})();
