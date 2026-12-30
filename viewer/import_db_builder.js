/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 *
 * Calls sql.js API (MIT, sql-js/sql.js) — loaded from CDN at runtime, not bundled here.
 * All code in this file is original work by the author:
 *   10-table schema design, geometry instancing via hash, BOM-based structure.
 */
// import_db_builder.js — Shared DB builder for IFC import
// Both landing2.html and import.js call buildImportDBs(SQL, data)
// Returns ONE database with all 4 tables (metadata + geometry).
// Geometry is instanced via geometry_hash — dedup preserved, one file to manage.
//
// Enterprise setup: For centralised library across projects, see
//   https://red1oon.github.io/BIMCompiler/BIM_Designer_Browser/
//   or contact the creator for consultation on shared component library setup.

function buildImportDBs(SQL, data) {
  var db = new SQL.Database();

  // S224: Use filename (without .ifc) as building name — IFC project name is often generic ("Project")
  var buildingName = (data.meta.filename || data.meta.name || 'Import').replace(/\.(ifc|dae|obj|glb|gltf|3ds|fbx|stl)$/i, '');

  // Project metadata
  db.run('CREATE TABLE IF NOT EXISTS project_metadata (key TEXT PRIMARY KEY, value TEXT)');
  db.run('INSERT INTO project_metadata VALUES (?,?),(?,?),(?,?),(?,?)',
    ['project_name', data.meta.name, 'import_date', new Date().toISOString(), 'building_name', buildingName, 'source_uri', data.meta.source_uri || '']);
  // §GEOREF_REBASE traceability — the import subtracted this whole-metre site offset from all
  // centers (georeferenced source); recorded so the true map position is recoverable.
  if (data.meta && data.meta.georefOffset && (data.meta.georefOffset[0] || data.meta.georefOffset[1] || data.meta.georefOffset[2])) {
    db.run('INSERT INTO project_metadata VALUES (?,?),(?,?),(?,?),(?,?)',
      ['georef_offset_x', String(data.meta.georefOffset[0]), 'georef_offset_y', String(data.meta.georefOffset[1]),
       'georef_offset_z', String(data.meta.georefOffset[2]), 'unit_scale', String(data.meta.unitScale || 1)]);
  }

  // §GEOREF (prompts/GEOREF_SUNPATH_COMPASS.md §3.2) — Witness: W-GEOREF-ANGLE.
  // The real map position and the real true-north rotation, read by import_worker.js. Before
  // this, THIS PATH WROTE NEITHER: streaming.js:3398 queries project_metadata for
  // 'true_north_angle' on every load and a browser-imported building had no such row, so
  // sitecam.js and walk.js silently rotated by 0 on every one of them.
  //
  // ⚠ ALWAYS WRITTEN, even when the source IFC carries nothing (§4). A MISSING key and a key
  // valued "unknown" are different facts: missing means "this DB predates the feature", present-
  // and-unknown means "the feature ran and the source file has no location". Only the second is
  // safe for a consumer to act on, and only because `site_latlong_source` says so.
  //
  // ⚠ lat/long absent is written as an EMPTY STRING, never 0/0. 0,0 is a real place in the Gulf
  // of Guinea; writing it would turn "we do not know" into "we know, and it is there" — a sun
  // path drawn from it would be confidently, invisibly wrong.
  var _gr = (data.meta && data.meta.georef) || {};
  db.run('INSERT OR REPLACE INTO project_metadata VALUES (?,?),(?,?),(?,?),(?,?),(?,?),(?,?),(?,?)',
    ['true_north_angle', String(_gr.trueNorthAngle == null ? 0 : _gr.trueNorthAngle),
     'true_north_source', String(_gr.trueNorthSource || 'default_zero'),
     'site_latitude', _gr.latitude == null ? '' : String(_gr.latitude),
     'site_longitude', _gr.longitude == null ? '' : String(_gr.longitude),
     'site_elevation_m', _gr.elevationM == null ? '' : String(_gr.elevationM),
     'site_latlong_source', String(_gr.latLongSource || 'unknown'),
     'length_unit_m', data.meta && data.meta.lengthUnitM ? String(data.meta.lengthUnitM) : '']);   // metres per length unit of the file ('' = not stated): the base scale of a plan follows it (common/model_views.js)
  // §ONE-FRAME: IfcMapConversion (IFC4), recorded as the file states it (keys named by common/georef_frame.js readSite); written only when the file has one
  if (_gr.mapConversion) Object.keys(_gr.mapConversion).forEach(function (k) { db.run('INSERT OR REPLACE INTO project_metadata VALUES (?,?)', [k, _gr.mapConversion[k]]); });

  // Elements
  db.run('CREATE TABLE IF NOT EXISTS elements_meta (guid TEXT PRIMARY KEY, ifc_class TEXT, element_name TEXT, storey TEXT, discipline TEXT, material_name TEXT, material_rgba TEXT, building TEXT)');
  db.run('CREATE TABLE IF NOT EXISTS element_transforms (guid TEXT PRIMARY KEY, center_x REAL, center_y REAL, center_z REAL, rotation_x REAL, rotation_y REAL, rotation_z REAL, bbox_x REAL, bbox_y REAL, bbox_z REAL)');
  db.run('CREATE TABLE IF NOT EXISTS element_instances (guid TEXT PRIMARY KEY, geometry_hash TEXT)');

  // Transaction wrapping — 10x+ speedup for large IFC imports (thousands of rows)
  db.run('BEGIN');

  var stmtEl = db.prepare('INSERT OR IGNORE INTO elements_meta VALUES (?,?,?,?,?,?,?,?)');
  for (var i = 0; i < data.elements.length; i++) {
    var el = data.elements[i];
    stmtEl.run([el.guid, el.ifcClass, el.name, el.storey, el.discipline, el.matName || null, el.material, buildingName]);   // §IFC_SURFACE_NAMES: was null
  }
  stmtEl.free();
  // §IFC_SURFACE_NAMES: one row per placed geometry (part) — the authored surface style + its colour + triangle count, so a door's
  // 'Door - Frame' and 'Door - Panel' stay distinct facts even while the mesh is merged per element.
  db.run('CREATE TABLE IF NOT EXISTS element_surfaces (guid TEXT, part INTEGER, style_name TEXT, rgba TEXT, tri_count INTEGER, PRIMARY KEY (guid, part))');
  var stmtSf = db.prepare('INSERT OR IGNORE INTO element_surfaces VALUES (?,?,?,?,?)'), _sfN = 0;
  for (var si = 0; si < data.elements.length; si++) {
    var sp = data.elements[si].surfParts; if (!sp) continue;
    for (var pi = 0; pi < sp.length; pi++) { stmtSf.run([data.elements[si].guid, pi, sp[pi].style, sp[pi].rgba, sp[pi].tris]); _sfN++; }
  }
  stmtSf.free();
  console.log('§IFC_SURFACE_NAMES_DB element_surfaces rows=' + _sfN + ' material_name set=' + data.elements.filter(function (e) { return !!e.matName; }).length + '/' + data.elements.length);

  var stmtTr = db.prepare('INSERT OR IGNORE INTO element_transforms VALUES (?,?,?,?,?,?,?,?,?,?)');
  for (var i = 0; i < data.transforms.length; i++) {
    var t = data.transforms[i];
    stmtTr.run([t.guid, t.cx, t.cy, t.cz, t.rx, t.ry, t.rz, t.bx || null, t.by || null, t.bz || null]);
  }
  stmtTr.free();

  var stmtInst = db.prepare('INSERT OR IGNORE INTO element_instances VALUES (?,?)');
  for (var i = 0; i < data.geometries.length; i++) {
    stmtInst.run([data.geometries[i].guid, data.geometries[i].geomHash]);
  }
  stmtInst.free();

  // Geometry BLOBs — same DB, keyed by geometry_hash (instanced, deduped)
  db.run('CREATE TABLE IF NOT EXISTS component_geometries (geometry_hash TEXT PRIMARY KEY, vertices BLOB, faces BLOB, normals BLOB, building TEXT)');
  // §MESH_SLIM (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §MESH_SLIM): a civil import stores NO normals — the fleet
  // format; the viewer derives them (scene.js A.blobToGeometry → computeVertexNormals). Measured JELAPANG: normals 251 MB =
  // 42 % of geometry, 99.95 % equal to their own face normal. Civil = any element discipline in window.SEQUENCE_CIVIL
  // (rates.js); a page without rates.js keeps the old behaviour (normals written).
  var _civ = (typeof window !== 'undefined' && window.SEQUENCE_CIVIL) || null, _slim = false;
  if (_civ) for (var ci = 0; ci < data.elements.length && !_slim; ci++) if (_civ[data.elements[ci].discipline]) _slim = true;
  var _nDrop = 0, _nBytes = 0, _wB = 0, _wA = 0;
  var stmtGeo = db.prepare('INSERT OR IGNORE INTO component_geometries VALUES (?,?,?,?,?)');
  for (var i = 0; i < data.geometries.length; i++) {
    var g = data.geometries[i];
    if (_slim && g.normals) { _nDrop++; _nBytes += g.normals.byteLength; }
    var _gv = g.vertices, _gi = g.indices;
    if (_slim && window.VertexWeld) {   // §VERT_WELD_IMPORT: same weld as save (vertex_weld.js), civil only
      var _wv = new Float32Array(_gv.buffer ? _gv.buffer.slice(_gv.byteOffset, _gv.byteOffset + _gv.byteLength) : _gv), _wi = new Uint32Array(_gi.buffer ? _gi.buffer.slice(_gi.byteOffset, _gi.byteOffset + _gi.byteLength) : _gi);
      var _w = window.VertexWeld.weld(_wv, _wi);
      if (_w) { _wB += _w.before; _wA += _w.after; _gv = _w.vertices.buffer; _gi = _w.faces.buffer; }
    }
    stmtGeo.run([g.geomHash, new Uint8Array(_gv), new Uint8Array(_gi),
      (g.normals && !_slim) ? new Uint8Array(g.normals) : null, buildingName]);
  }
  stmtGeo.free();
  if (_slim) console.log('§VERT_WELD_IMPORT vertsBefore=' + _wB + ' vertsAfter=' + _wA + (_wB === _wA ? ' INCONCLUSIVE(nothing welded)' : ''));
  if (_slim) console.log('§MESH_SLIM_IMPORT civil=1 normalsDropped=' + _nDrop + ' bytes=' + _nBytes + ' (derived on load)');

  // §S267: bom_tree — IFC parent→child relationships (IfcRelVoids/Fills/Aggregates)
  if (data.bomTree && data.bomTree.length > 0) {
    db.run('CREATE TABLE IF NOT EXISTS bom_tree (parent_guid TEXT NOT NULL, child_guid TEXT NOT NULL, rel_type TEXT NOT NULL, PRIMARY KEY (parent_guid, child_guid))');
    var stmtBom = db.prepare('INSERT OR IGNORE INTO bom_tree VALUES (?,?,?)');
    for (var bi = 0; bi < data.bomTree.length; bi++) {
      var bt = data.bomTree[bi];
      stmtBom.run([bt.parentGuid, bt.childGuid, bt.relType]);
    }
    stmtBom.free();
    console.log('[S267] §BOM_TREE_TABLE rows=' + data.bomTree.length);
  }

  // §D69 (SEAM-8): rel_fills_host in the shared extractor core's schema (ifc_extract_core.js), so an opened IFC's doors and windows ride their walls
  if (data.relFills) {
    db.run("CREATE TABLE IF NOT EXISTS rel_fills_host (opening_guid TEXT PRIMARY KEY, host_guid TEXT, filling_guid TEXT, host_class TEXT, filling_class TEXT, provenance TEXT DEFAULT 'ifc:recovered')");
    var stmtRF = db.prepare("INSERT OR IGNORE INTO rel_fills_host VALUES (?,?,?,?,?,'ifc:recovered')");
    for (var rfi = 0; rfi < data.relFills.length; rfi++) { var rf = data.relFills[rfi]; stmtRF.run([rf.opening, rf.host, rf.filling, rf.hostClass, rf.fillingClass]); }
    stmtRF.free();
    console.log('§REL_FILLS_HOST_TABLE rows=' + data.relFills.length + ' (D69)');
  }

  // §IFC_STOREYS (bim-compiler MODELLER_MASTER §G3 SPEC): each file's declared storeys in metres, in the table the shared extractor already writes (ifc_extract_core.js §STOREY_ELEVATION).
  // Not spatial_structure: it writes no room, so the Find panel's rooms injection is untouched. No storey row in the source = no table = byte-identical.
  if (data.meta && data.meta.declaredStoreys && data.meta.declaredStoreys.length) {
    db.run('CREATE TABLE IF NOT EXISTS storey_elevation (guid TEXT PRIMARY KEY, name TEXT, elevation_attr_m REAL, placement_z_m REAL)');
    var stmtSt = db.prepare('INSERT OR IGNORE INTO storey_elevation VALUES (?,?,?,?)');
    data.meta.declaredStoreys.forEach(function (r) { stmtSt.run([r.guid, r.name, r.elevation_attr_m, r.placement_z_m]); });
    stmtSt.free();
    console.log('§IFC_STOREYS_TABLE rows=' + data.meta.declaredStoreys.length);
  }

  // §IFC-GRID (prompts/DISC_WALK_DRAWN_MAINS.md §4.2a): the IFC's stated IfcGrid axes, same table as the open route (common/ifc_grid_read.js DDL).
  // No grid in the source = no table = byte-identical to before.
  if (data.meta && data.meta.gridAxes && data.meta.gridAxes.length) {
    db.run('CREATE TABLE IF NOT EXISTS ifc_grid_axis (grid_guid TEXT, grid_name TEXT, storey TEXT, axis_guid TEXT, tag TEXT, x0 REAL, y0 REAL, x1 REAL, y1 REAL, axis_set TEXT)');
    var stmtGA = db.prepare('INSERT INTO ifc_grid_axis VALUES (?,?,?,?,?,?,?,?,?,?)');
    data.meta.gridAxes.forEach(function (r) { stmtGA.run([r.grid_guid, r.grid_name, r.storey, r.axis_guid, r.tag, r.x0, r.y0, r.x1, r.y1, r.axis_set]); });
    stmtGA.free();
    console.log('§IFC-GRID_TABLE rows=' + data.meta.gridAxes.length);
  }
  // §IFC-CURVES (common/ifc_curve_read.js DDL): a site drawing's lines, one row a colour an element. No such lines = no table.
  if (data.meta && data.meta.elementCurves && data.meta.elementCurves.length) {
    db.run('CREATE TABLE IF NOT EXISTS element_curves (guid TEXT, rgb TEXT, lines INTEGER, xyz BLOB)');
    var stmtEC = db.prepare('INSERT INTO element_curves VALUES (?,?,?,?)');
    data.meta.elementCurves.forEach(function (r) { stmtEC.run([r.guid, r.rgb, r.lines, new Uint8Array(r.xyz.buffer, r.xyz.byteOffset, r.xyz.byteLength)]); });
    stmtEC.free();
    console.log('§IFC-CURVES_TABLE rows=' + data.meta.elementCurves.length);
  }

  // 4D_CAPTURE_AND_FALLBACK.md T1/T1b — native IFC 4D schedule (W-CAPTURE / W-VOCAB).
  // Widened DDL (§5.2): CPM dates, float, is_critical, WBS (wbs_parent+is_summary),
  // predefined_type, nullable resource (OUR template concept, captured=null), + a thin
  // calendars carrier. schedule_*/float fields are RAW ISO-8601 strings (verbatim, never
  // re-derived). Tables always created (empty if no programme) so Time Machine probes a
  // stable schema. The split-DB path below copies these into metaDb automatically.
  db.run('CREATE TABLE IF NOT EXISTS schedules (schedule_id TEXT PRIMARY KEY, name TEXT, status TEXT, created_date TEXT)');
  db.run('CREATE TABLE IF NOT EXISTS tasks (task_id TEXT PRIMARY KEY, schedule_id TEXT, wbs_parent TEXT, name TEXT, predefined_type TEXT, is_summary INTEGER, schedule_start TEXT, schedule_finish TEXT, schedule_duration TEXT, early_start TEXT, early_finish TEXT, late_start TEXT, late_finish TEXT, free_float TEXT, total_float TEXT, is_critical INTEGER, resource TEXT, status TEXT)');
  db.run('CREATE TABLE IF NOT EXISTS task_sequences (predecessor_id TEXT, successor_id TEXT, sequence_type TEXT, lag_days REAL DEFAULT 0, PRIMARY KEY (predecessor_id, successor_id))');
  db.run('CREATE TABLE IF NOT EXISTS task_elements (task_id TEXT, guid TEXT, PRIMARY KEY (task_id, guid))');
  db.run('CREATE TABLE IF NOT EXISTS calendars (name TEXT, recurrence_type TEXT, raw TEXT)');

  var _schedId = (data.schedules && data.schedules[0] && data.schedules[0].id) || null;
  var _nSched = 0, _nTask = 0, _nSeq = 0, _nTE = 0, _nCal = 0;
  if (data.schedules && data.schedules.length) {
    var stmtSc = db.prepare('INSERT OR IGNORE INTO schedules VALUES (?,?,?,?)');
    for (var si = 0; si < data.schedules.length; si++) {
      var sc = data.schedules[si];
      stmtSc.run([sc.id, sc.name, sc.status, sc.created]); _nSched++;
    }
    stmtSc.free();
  }
  if (data.tasks && data.tasks.length) {
    // Column order matches the widened DDL above. resource is always null on capture (§5.2).
    var stmtTk = db.prepare('INSERT OR IGNORE INTO tasks VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    for (var ti2 = 0; ti2 < data.tasks.length; ti2++) {
      var tk = data.tasks[ti2];
      stmtTk.run([tk.id, _schedId, tk.wbsParent || null, tk.name, tk.predefinedType || null,
        (tk.isSummary != null ? tk.isSummary : 0), tk.scheduleStart || null, tk.scheduleFinish || null,
        tk.scheduleDuration || null, tk.earlyStart || null, tk.earlyFinish || null,
        tk.lateStart || null, tk.lateFinish || null, tk.freeFloat || null, tk.totalFloat || null,
        (tk.isCritical != null ? tk.isCritical : null), null, tk.status || null]); _nTask++;
    }
    stmtTk.free();
  }
  if (data.taskSequences && data.taskSequences.length) {
    var stmtSq = db.prepare('INSERT OR IGNORE INTO task_sequences VALUES (?,?,?,?)');
    for (var qi = 0; qi < data.taskSequences.length; qi++) {
      var sq = data.taskSequences[qi];
      stmtSq.run([sq.predId, sq.succId, sq.type, sq.lag]); _nSeq++;
    }
    stmtSq.free();
  }
  if (data.taskElements && data.taskElements.length) {
    var stmtTe = db.prepare('INSERT OR IGNORE INTO task_elements VALUES (?,?)');
    for (var tei = 0; tei < data.taskElements.length; tei++) {
      var te = data.taskElements[tei];
      stmtTe.run([te.taskId, te.guid]); _nTE++;
    }
    stmtTe.free();
  }
  if (data.calendars && data.calendars.length) {
    var stmtCal = db.prepare('INSERT INTO calendars VALUES (?,?,?)');
    for (var cli = 0; cli < data.calendars.length; cli++) {
      var cal = data.calendars[cli];
      stmtCal.run([cal.name || null, cal.recurrenceType || null, cal.raw || null]); _nCal++;
    }
    stmtCal.free();
  }
  console.log('[4D] §4D_TABLES schedules=' + _nSched + ' tasks=' + _nTask + ' sequences=' + _nSeq + ' taskElements=' + _nTE + ' calendars=' + _nCal);

  // §CIVIL_PSETS (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §S P-1): property labels the worker read from civil
  // discipline files. Table created ONLY when there are rows — a building import's DB gets no new table (NON-IMPACT).
  if (data.psets && data.psets.length) {
    db.run('CREATE TABLE IF NOT EXISTS element_psets (guid TEXT NOT NULL, pset TEXT, name TEXT NOT NULL, value TEXT)');
    var stmtPs = db.prepare('INSERT INTO element_psets VALUES (?,?,?,?)');
    for (var psi = 0; psi < data.psets.length; psi++) stmtPs.run(data.psets[psi]);
    stmtPs.free();
    db.run('CREATE INDEX IF NOT EXISTS idx_element_psets_name ON element_psets(name, value)');
    db.run('CREATE INDEX IF NOT EXISTS idx_element_psets_guid ON element_psets(guid)');
    console.log('§CIVIL_PSETS_TABLE rows=' + data.psets.length);
  }

  // §IMPORT_SPACES (prompts/IMPORT_KEEPS_IFCSPACE.md): what the file states about its rooms, kept as a record beside the model.
  // The builder never writes spatial_structure or rel_contained_in_space (W0). Since §ROOM-OUTLINE (2026-12-18, REAL ROOMS WIN) the LOAD makes the
  // record real rooms of the in-memory DB (common/room_outline.js materialise, streaming.js), which keeps the room injection off by its own rule.
  if (data.spaces && data.spaces.length) {
    db.run('CREATE TABLE IF NOT EXISTS ifc_spaces (guid TEXT PRIMARY KEY, name TEXT, long_name TEXT, storey TEXT, object_type TEXT, predefined_type TEXT, center_x REAL, center_y REAL, center_z REAL, size_x REAL, size_y REAL, size_z REAL, outline_json TEXT)');   // outline_json: §ROOM-OUTLINE (IMPORT_KEEPS_IFCSPACE.md), NULL = box only
    var stmtSp = db.prepare('INSERT OR IGNORE INTO ifc_spaces VALUES (?,?,?,?,?,?, ?,?,?, ?,?,?, ?)');
    data.spaces.forEach(function (r) { stmtSp.run([r.guid, r.name, r.longName, r.storey, r.objectType, r.predefinedType, r.cx, r.cy, r.cz, r.sx, r.sy, r.sz, r.outline || null]); });
    stmtSp.free();
    // Same table as the shared extractor (ifc_extract_core.js), read by the Modeller's open_building_db.js. Rooms only here.
    db.run('CREATE TABLE IF NOT EXISTS element_pset_common (guid TEXT, pset TEXT, name TEXT, value TEXT, source TEXT, PRIMARY KEY (guid, pset, name))');
    var stmtSpp = db.prepare("INSERT OR IGNORE INTO element_pset_common VALUES (?,?,?,?,'occurrence')");
    (data.spaceProps || []).forEach(function (r) { stmtSpp.run(r); });
    stmtSpp.free();
    console.log('§IMPORT_SPACES_DB spaces=' + data.spaces.length + ' outlines=' + data.spaces.filter(function (r) { return r.outline; }).length + ' props=' + (data.spaceProps || []).length);
  }

  db.run('COMMIT');

  console.log('[S220] §DB_BUILD single_db: elements=' + data.elements.length + ' transforms=' + data.transforms.length + ' instances=' + data.geometries.length + ' geometries=' + data.geometries.length);
  console.log('[S220] §DB_EXPORT_START — serializing DB (may take a few seconds for large buildings)...');

  var buf = db.export().buffer;
  console.log('[S220] §DB_EXPORT_DONE size=' + (buf.byteLength / 1024 / 1024).toFixed(1) + 'MB');

  // §S260c: Post-export validation — verify DB is usable before handing off
  try {
    var checkDb = new SQL.Database(new Uint8Array(buf));
    var check = checkDb.exec("SELECT COUNT(*) FROM elements_meta");
    var checkCount = (check.length && check[0].values.length) ? check[0].values[0][0] : 0;
    checkDb.close();
    if (checkCount === 0) {
      console.error('[S220] §DB_EXPORT_FAIL — exported DB has 0 elements_meta rows');
    } else {
      console.log('[S220] §DB_EXPORT_VALID rows=' + checkCount);
    }
  } catch(e) {
    console.error('[S220] §DB_EXPORT_CORRUPT — exported DB failed validation: ' + e.message);
  }

  // S260c: Split DB for large buildings (>15K elements) — produces meta + geo for OCI deployment
  // 15K threshold: ensures split files are generated for buildings that benefit from streaming.
  var metaDb = null, geoDb = null;
  if (data.elements.length > 15000) {
    // ── metaDb: everything EXCEPT geometry BLOBs ──
    var mDb = new SQL.Database();
    // Copy schema + data for non-geometry tables
    var allTables = db.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT IN ('component_geometries','base_geometries')");
    if (allTables.length > 0) {
      for (var ti = 0; ti < allTables[0].values.length; ti++) {
        var tName = allTables[0].values[ti][0];
        var tSql = allTables[0].values[ti][1];
        mDb.run(tSql);
        // Copy rows
        var rows = db.exec('SELECT * FROM ' + tName);
        if (rows.length > 0 && rows[0].values.length > 0) {
          var cols = rows[0].columns;
          var placeholders = cols.map(function() { return '?'; }).join(',');
          var insertSql = 'INSERT INTO ' + tName + ' VALUES (' + placeholders + ')';
          mDb.run('BEGIN');
          var mStmt = mDb.prepare(insertSql);
          for (var ri = 0; ri < rows[0].values.length; ri++) {
            mStmt.run(rows[0].values[ri]);
          }
          mStmt.free();
          mDb.run('COMMIT');
        }
      }
    }
    // Note: ifc_properties (if exists) is already included via the allTables query above
    // since it is NOT in the exclusion list (component_geometries, base_geometries)
    metaDb = mDb.export().buffer;
    mDb.close();

    // ── geoDb: ONLY geometry tables ──
    var gDb = new SQL.Database();
    var geoTables = db.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name IN ('component_geometries','base_geometries')");
    if (geoTables.length > 0) {
      for (var gi = 0; gi < geoTables[0].values.length; gi++) {
        var gName = geoTables[0].values[gi][0];
        var gSql = geoTables[0].values[gi][1];
        gDb.run(gSql);
        var gRows = db.exec('SELECT * FROM ' + gName);
        if (gRows.length > 0 && gRows[0].values.length > 0) {
          var gCols = gRows[0].columns;
          var gPh = gCols.map(function() { return '?'; }).join(',');
          gDb.run('BEGIN');
          var gStmt = gDb.prepare('INSERT INTO ' + gName + ' VALUES (' + gPh + ')');
          for (var ri = 0; ri < gRows[0].values.length; ri++) {
            gStmt.run(gRows[0].values[ri]);
          }
          gStmt.free();
          gDb.run('COMMIT');
        }
      }
    }
    geoDb = gDb.export().buffer;
    gDb.close();

    var metaSize = (metaDb.byteLength / 1024 / 1024).toFixed(1);
    var geoSize = (geoDb.byteLength / 1024 / 1024).toFixed(1);
    console.log('[S260b] §DB_SPLIT elements=' + data.elements.length + ' meta=' + metaSize + 'MB geo=' + geoSize + 'MB');
  }

  db.close();

  var result = { extractedDb: buf, libraryDb: buf };
  if (metaDb) result.metaDb = metaDb;
  if (geoDb) result.geoDb = geoDb;
  return result;
}
