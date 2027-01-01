/**
 * BIM OOTB — STR Walker ⇄ Outliner wiring (the structural walker in the Modeller).
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 *
 * Wires the proven STR walker (str_walker.js + str_walker_bridge.js) into the modeller Outliner +
 * the signed op-log. STR_ROUTEWALKING_SPEC.md §6 item (7b). Flag-gated ?strwalk; edits no existing file.
 *   • registers an STR Outliner category (the §VISION-LOCK Disc-tab follower view: grid/columns/
 *     girders + live RED/ORANGE/GREEN signal counts from swbTabData)
 *   • 🏗 STR button opens an extracted.db → swbInit (reads STR columns + transforms = the walk anchors)
 *   • wraps Bonsai.gridmove.commit → on a real GEOM_GRID_MOVE, re-walks STR + commits the signed
 *     cascade via Bonsai.oplog.commit (THE WEDGE: the drag surfaces a structural exception)
 * Engine is node-witnessed (W-STR-* 29/29 incl. W-STR-BRIDGE 5/5 vs real kernel_ops). NON-INVENT.
 */
(function () {
  'use strict';
  var TAG = '§STRWALK-OL';
  if (typeof window === 'undefined') return;
  var ready = false, lastEx = [];

  // The Modeller's permanent residents — its OWN ISOLATED PLAYGROUND, hosted on GitHub Pages under the
  // repo-root modeller/ dir (NOT the viewer's OCI bucket — the modeller never touches viewer hosting;
  // §101 Drift Law). Fetched relative to modeller.html (../modeller/<db>) → cached LOCAL (IndexedDB) so
  // the next Open is instant. The set spans BOTH walker branches: SH/DX are wall-bearing (ARC-only
  // auto-pick → semi-grid), SC/Terminal are column-framed. (RESUME_MODELLER_WALK_SUBSTRATE §0 + §SESSION
  // 2026-06-26b ISOLATION DECISION — guided tool, zero OCI dependency.)
  //   • SH/DX/SC: <building>_extracted.db committed to GH modeller/ (small, no LFS — under 100MB).
  //   • Terminal: split meta+geo. meta.db (19MB, the bbox WALK substrate) = regular GH blob; geo.db
  //     (250MB meshes) = Git LFS. The WALK needs only meta; meshes are lazy. db = the substrate Open fetches.
  //   • `v` busts the IndexedDB resident cache when a building's DB is re-extracted (cache keyed by URL;
  //     bump v → new key → fresh fetch). v2 = re-extracted residents with REAL IfcSpace rooms + space AABB.
  //   • §GEO-SPLIT (2026-07-02): an optional `geoDb` field names a SEPARATE file carrying the real per-element
  //     mesh substrate (component_geometries), fetched+cached independently (its own IndexedDB URL key, own
  //     `geoV` cache-bust) ONLY for residents that declare it — Terminal is the sole split-file resident today;
  //     every other entry has no `geoDb` and takes ZERO extra network/IDB path (see openResident/_fetchGeoDb).
  // EMBED_8_ARC_BUILDINGS_MESH_DB.md — the canonical 8, ARC-only metadata each.
  // §GEO-SERVED (2026-07-30, live-defect fix): each resident now names its OWN small geo file, served from
  // object storage, INSTEAD of the one shared 120MB modeller/mesh.db. mesh.db is Git-LFS-tracked
  // (.gitattributes) and **GitHub Pages does not resolve LFS** — the live page was being handed a 134-byte
  // text pointer ("version https://git-lfs.github.com/spec/v1") with HTTP 200, so the geometry index came
  // back empty and EVERY element silently fell back to its measured bounding box. Months of localhost
  // witnesses passed because the local file is the real 120MB db. Two consequences of the split:
  //   • correctness — the mesh actually arrives, so real LOD400 geometry renders on the live site;
  //   • cost — opening Duplex fetched 120MB to draw 0.7MB of meshes; it now fetches 1.2MB.
  // Per CLAUDE.md's DB policy: extracted/derived mesh/geo DBs are distributed as full binaries via object
  // storage, NEVER via git/LFS. That policy (2026-07-11) is the authority here and supersedes the older
  // "modeller takes zero cloud dependency" note above it (2026-06-26) for GEOMETRY files only — resident
  // METADATA (*_ARC.db, small, non-LFS) still comes from the same-dir GH-Pages folder, unchanged.
  var GEO_BASE = 'https://objectstorage.ap-kulai-2.oraclecloud.com/n/ax3cp6tzwuy2/b/bim-ootb/o/modeller/';
  var RESIDENTS = [
    { key: 'SampleHouse',   label: 'SampleHouse · wall-bearing',        db: 'SampleHouse_ARC.db', v: 1, geoDb: 'SampleHouse_geo.db',    geoV: 3, geoBase: GEO_BASE },
    { key: 'Duplex',        label: 'Duplex · wall-bearing',             db: 'Duplex_ARC.db',      v: 2, geoDb: 'Duplex_geo.db',         geoV: 6, geoBase: GEO_BASE },   // geoV 6: row 33 exception ruling — the 2 clip-trimmed party walls come back as honest 5-slab whole-layer subsets (their own real material); empty ROWS stay banned
    { key: 'SampleCastle',  label: 'SampleCastle · column-framed',      db: 'SampleCastle_ARC.db',v: 1, geoDb: 'SampleCastle_geo.db',   geoV: 3, geoBase: GEO_BASE },
    { key: 'HHS',           label: 'HHS Office · column-framed',        db: 'HHS_ARC.db',         v: 1, geoDb: 'HHS_geo.db',            geoV: 3, geoBase: GEO_BASE },
    { key: 'Clinic',        label: 'Clinic · column-framed',            db: 'Clinic_ARC.db',      v: 1, geoDb: 'Clinic_geo.db',         geoV: 3, geoBase: GEO_BASE },
    { key: 'Hospital',      label: 'Hospital · column-framed',          db: 'Hospital_ARC.db',    v: 1, geoDb: 'Hospital_geo.db',       geoV: 3, geoBase: GEO_BASE },
    { key: 'HospitalGarage',label: 'HospitalGarage · column-framed',    db: 'Garage_ARC.db',      v: 1, geoDb: 'HospitalGarage_geo.db', geoV: 3, geoBase: GEO_BASE },
    { key: 'Terminal',      label: 'Terminal · column-framed (oracle)', db: 'Terminal_ARC.db',    v: 1, geoDb: 'Terminal_geo.db',       geoV: 3, geoBase: GEO_BASE }
  ];

  // The modeller's own GH-Pages playground base — modeller.html and its resident DBs now share the
  // top-level modeller/ folder (trilogy viewer/·erp/·modeller/), so the base is same-dir './'.
  // NO OCI: the modeller is fully isolated from the viewer's cloud hosting (§101 Drift Law).
  function _modellerBase() { return './'; }   // modeller.html now lives IN modeller/ → residents are same-dir

  // §GEOMAP-WIRE: start the geomap artifact fetch NOW (module init) so it usually beats the (multi-MB)
  // resident DB fetch and the ARC seed's best-effort audit finds gmReady()===true. Failure-tolerant by
  // contract: load failure logs once inside gmLoad and every consumer degrades to "no audit".
  if (typeof window !== 'undefined' && window.GeomapBridge) window.GeomapBridge.gmLoad('../geomapping/');

  function tabRows() {
    var d = window.swbTabData && window.swbTabData();
    if (!d) return [{ id: 'sw-empty', label: 'Open a resident (▾) or local .db (🏗) to walk', sub: '' }];
    var rows = [
      { id: 'sw-grid', label: 'Grid ' + d.grid + (d.rotationDeg ? ' ∠' + d.rotationDeg.toFixed(2) + '°' : ''), sub: d.columns + ' columns' },   // §ROW7-ROT
      { id: 'sw-gird', label: d.girders + ' girders', sub: 'RED ' + d.signals.RED + ' · ORANGE ' + d.signals.ORANGE + ' · GREEN ' + d.signals.GREEN }
    ];
    // CALIBRATED confidence (the EARNED gauge — fitted on the Terminal RosettaStone, never the raw
    // number; spec §4). Surface a mean + the least-trustworthy girders, highlighted.
    if (typeof d.lowConfidence === 'number') {
      var els = d.elements || [];
      var mean = els.length ? els.reduce(function (s, e) { return s + e.confidence; }, 0) / els.length : 0;
      var thr = Math.round((d.lowConfThreshold || 0.8) * 100);
      rows.push({ id: 'sw-conf', label: 'Confidence ' + Math.round(mean * 100) + '% mean',
        sub: d.lowConfidence ? ('⚠ ' + d.lowConfidence + ' low-confidence (<' + thr + '%) — calibrated on Terminal')
                             : ('✓ all girders ≥' + thr + '% (oracle-calibrated)') });
      els.filter(function (e) { return e.lowConfidence; })
         .sort(function (a, b) { return a.confidence - b.confidence; })
         .slice(0, 6)
         .forEach(function (e, i) {
           rows.push({ id: 'sw-lc' + i, conf: e.confidence, low: true,
             label: '⚠ ' + Math.round(e.confidence * 100) + '%  girder @' + e.span.toFixed(1) + 'm',
             sub: 'signal ' + e.signal + ' — least-trustworthy walk (oracle-calibrated)' });
         });
    }
    // §GM-SURFACE (RESUME_MODELLER_POLISH_BATCH.md §P1 — Witness: W-GM-SURFACE): the ARC seed's geomap
    // audit (buildSeedOps → window.__gmSeedAudit[key], stashed by _seedArcEditable below) was console-only —
    // "we computed something valuable and hid it". Same render idiom as the sw-conf/sw-lc calibrated-
    // confidence rows above: one summary row + the top-6 most-anomalous flags (|z| desc). Read-only; no
    // audit for the open building (bridge not ready / non-resident) ⇒ zero new rows, list byte-identical.
    var gm = (window.__gmSeedAudit && window.__dwName) ? window.__gmSeedAudit[window.__dwName] : null;
    if (gm && typeof gm.checked === 'number' && gm.checked > 0) {
      var gmPct = gm.inBandRate != null ? Math.round(gm.inBandRate * 100) : null;
      var nf = (gm.flagged || []).length;
      rows.push({ id: 'sw-gm', label: 'Geomap ' + (gmPct != null ? gmPct + '% in-band' : gm.checked + ' checked'),
        sub: nf ? ('⚠ ' + nf + ' outside own-class band · ' + gm.noBand + ' no-band')
                : ('✓ all ' + gm.checked + ' in measured band · ' + gm.noBand + ' no-band') });
      (gm.flagged || []).slice()
        .sort(function (a, b) { return Math.abs(b.z) - Math.abs(a.z); })
        .slice(0, 6)
        .forEach(function (fl, i) {
          rows.push({ id: 'sw-gmf' + i, low: true,
            label: '⚠ z=' + (typeof fl.z === 'number' ? fl.z.toFixed(1) : fl.z) + '  ' +
              ((window.BOMTreeOutliner && window.BOMTreeOutliner.nameOf(fl.guid)) || String(fl.ifc_class).replace(/^Ifc/, '') + ' ' + String(fl.guid).slice(0, 10) + '…'),
            sub: fl.why || 'outside own-class measured band' });
        });
    }
    lastEx.forEach(function (e, i) {
      rows.push({ id: 'sw-ex' + i, label: '⛔ ' + e.oldSignal + '→' + e.newSignal + ' @' + e.span.toFixed(1) + 'm', sub: e.message });
    });
    return rows;
  }

  function category() {
    return {
      key: 'strwalk', label: 'STR Walker',
      tree: function () { return tabRows(); }
    };
  }

  // Open core (shared by local-file + resident fetch): init the walker from a DB's bytes. The bridge
  // swbInit AUTO-PICKS column-framed (STR columns) vs wall-bearing (ARC-only → semi-grid) — §STRWALK-INIT.
  // §FOLD-NO-BOX (RESUME_MODELLER_LOD400_REAL_GEOMETRY.md §WALK-LOD400-ONLY): walked fixtures are committed with realGeomHash and the
  // mesh registry is filled only by a LIVE walk render — so a reopened building folded every saved walk op as a box (Duplex: 102/102).
  // On geo arrival, resolve every realGeomHash named by a saved walk op (_dw) from THIS building's geo and register it (walk convention:
  // recentred mesh, anchorOffset [0,0,0]) so the fold renders the real mesh; unresolvable ones stay refused by the fold.
  function _registerWalkRealGeom(geoBuf) {
    try {
      var O = window.Bonsai && window.Bonsai.oplog, L = window.Bonsai && window.Bonsai.library;
      if (!geoBuf || !O || !O._geomOps || !L || !L.registerRealGeometry || !window.RealGeometry) return;
      var hs = {}; O._geomOps().forEach(function (o) { var P = o.parameters; if (P && P._dw && P.realGeomHash) hs[P.realGeomHash] = 1; });
      var list = Object.keys(hs); if (!list.length) return;
      var g = new window.SQL.Database(new Uint8Array(geoBuf)); var got = window.RealGeometry.resolveHashes(g, list); g.close();
      var n = L.registerRealGeometry(Object.keys(got).map(function (h) { return { hash: h, v: got[h].positions, f: got[h].faces, bbox: got[h].bbox, anchorOffset: [0, 0, 0] }; }));
      console.log(TAG + ' §FOLD-NO-BOX walk meshes named=' + list.length + ' resolved=' + Object.keys(got).length + ' registered=' + n + ' (unresolved stay refused, never boxed)');
    } catch (e) { console.warn(TAG + ' §FOLD-NO-BOX register failed ' + (e && e.message)); }
  }

  function _injectRoomsIfNone(db, buf, name, from) {
    var n = 0;
    try { n = db.exec("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace'")[0].values[0][0]; } catch (e) { n = 0; }   // no table = zero
    // §B1-ROW8: this buffer IS a previous Open's walker output (IDB compiled-rooms cache, keyed on the patched bytes' sha
    // + ROOM_WALKER_V) — nothing to walk; say where the rooms came from instead of claiming they were 'present'.
    if (from === 'cache' && n > 0) { console.log(TAG + ' §MODELLER-ROOM-INJECT "' + name + '" source=cache ifcSpace=' + n + ' (compiled RM_ rooms restored — same walker output as the Open that compiled them, no re-walk)'); return buf; }
    if (n > 0) { console.log(TAG + ' §MODELLER-ROOM-INJECT "' + name + '" source=present ifcSpace=' + n + ' (left untouched)'); return buf; }
    if (!window.RoomWalker || !window.RoomWalker.walk) { console.warn(TAG + ' §MODELLER-ROOM-INJECT "' + name + '" RoomWalker not loaded — no rooms (never invented)'); return buf; }
    try {
      var t0 = Date.now();
      db.run('CREATE TABLE IF NOT EXISTS rel_contained_in_space (space_guid TEXT, element_guid TEXT)');
      var r = window.RoomWalker.walk(db, { write: true });
      console.log(TAG + ' §MODELLER-ROOM-INJECT "' + name + '" source=walker rooms=' + (r.roomsWritten || 0) + ' rel=' + (r.relWritten || 0) +
        ' suspect=' + (r.suspectTotal || 0) + ' ms=' + (Date.now() - t0) + ' (compiled RM_ rooms, approximate — never presented as real)');
      if (!(r.roomsWritten > 0)) return buf;
      var tx = Date.now(), out = db.export().buffer;
      console.log(TAG + ' §MODELLER-ROOM-COST "' + name + '" walkMs=' + (tx - t0) + ' exportMs=' + (Date.now() - tx) + ' bytes=' + out.byteLength);
      return out;
    } catch (e) { console.warn(TAG + ' §MODELLER-ROOM-INJECT "' + name + '" walker failed ' + (e && e.message) + ' — no rooms'); return buf; }
  }

  function _openBuffer(buf, name, opts) {
    if (!window.SQL) { console.warn(TAG + ' sql.js not ready'); return false; }
    try {
      var db = new window.SQL.Database(new Uint8Array(buf));
      // §EXPORT-NATIVE (prompts/EXPORT_MENU_NATIVE_DB.md — Witness: W-E2E-EXPORT-DB): a NATIVE op-log .db
      // (Export ▸ Native .db) carries a kernel_ops table — no resident/substrate .db does (probed all 8,
      // 2026-07-03). Route it to the op-log import (the symmetric read of the export) instead of the
      // walker; every building-substrate .db falls through byte-identically to the path below.
      // §OPEN-VIEWER-SAVED (bim-compiler MODELLER_MASTER §G2): a building DB the Viewer has saved also carries kernel_ops (its open, pick and 4D rows), and it is a
      // building: the op-log import took it, found 0 modelling ops, and the Open ended with nothing on screen and no message. A building's element rows decide.
      var isNative = false;
      try {
        isNative = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='kernel_ops'").length > 0;
        if (isNative && db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='elements_meta'").length && db.exec('SELECT 1 FROM elements_meta LIMIT 1').length) {
          isNative = false; console.log(TAG + ' §OPEN-VIEWER-SAVED "' + name + '" has kernel_ops and element rows: opened as a building, its ops are not replayed');
        }
      } catch (e) { }
      if (isNative) {
        db.close();
        console.log(TAG + ' §EXPORT-NATIVE "' + name + '" is a native op-log .db → oplog import');
        var O = window.Bonsai && window.Bonsai.oplog;
        if (O && O.importBytes) { O.importBytes(new Uint8Array(buf)); return true; }
        console.warn(TAG + ' §EXPORT-NATIVE oplog.importBytes unavailable — cannot open'); return false;
      }
      // Stash the open buffer + name so the disc-walker (DiscWalker.dwWalk) can re-open this building
      // read-only on a discipline click (this db is closed below after seeding). NON-INVENT substrate.
      // §MODELLER-ROOM-INJECT (ROOM_INJECTION_HYBRID.md, 2026-09-27): WalkerDoctrine §14 — every building gets rooms. The
      // Viewer infuses them (A.ensureRooms → RoomWalker.walk); the Modeller never did, so 6 of 8 residents opened with 0 rooms.
      // Same rule as ensureRooms' 'zero' state: only when the db has NO IfcSpace at all (real or curated RM_ are never
      // touched), compile from walls/doors with the SAME shared walker, into this handle AND the stashed buffer below.
      buf = _injectRoomsIfNone(db, buf, name, opts && opts.roomsFrom);
      if (window.CableWalker) window.CableWalker.close();   // its panel belongs to the building it read (SPEC_REVIT_LENS §10.7)
      window.__dwBuf = buf; window.__dwName = name;
      // §NOGEO_COMPOSE (Modeller trigger — see the function's own doc above): compose geometry-less
      // aggregate-parents from their real IfcRelAggregates children NOW, so swbInit, the BOM-graph
      // tree AND the cross-edge derivation below all see a real transform for them. Ordered BEFORE
      // the §ANCHOR blind on purpose: a void_anchor transform still counts as a real transform here,
      // so an anchored element is never mistaken for a ghost. This transient handle only — __dwBuf
      // keeps the RAW bytes (same contract as the §ANCHOR blind below).
      composeGhostsFromAggregates(db);
      // §ANCHOR-BLIND (W-E2E-VOID-ANCHOR — the user's binding condition: anchors excluded from EVERY
      // count/pick/audit): hide void-anchor transform rows from THIS transient handle — it feeds the STR
      // walker init, the BOM-graph tree AND the §XEDGE-ALL cross-edge derivation, and every one of those
      // must see the byte-identical PRE-ANCHOR substrate (abuts/anchored/spans counts unchanged). The
      // anchors stay in __dwBuf itself — _seedArcEditable (the ONE consumer that needs them) re-opens the
      // buffer separately. Guarded: only a patched SampleCastle_ARC.db has the column; getRowsModified
      // makes the exclusion loud instead of silent.
      try { db.run("DELETE FROM element_transforms WHERE transform_source='void_anchor'"); var _abn = db.getRowsModified(); if (_abn) console.log(TAG + ' §ANCHOR blind: ' + _abn + ' anchor transform(s) hidden from walker/BOM-tree/cross-edge substrate (ARC seed still sees them)'); } catch (e) { }
      // §B1-ROW3: one index for this (building × building) pair, shared by swbInit and the seed-phase cross-edge derive.
      var openIdx = _geoIndex(db, null);
      var st = window.swbInit(db, openIdx ? { geoIndex: openIdx } : undefined);   // §STRWALK-INIT logged by the bridge
      // Same meta.db ALSO seeds the bom-graph tab (DISC/ARC): building→storey→room→disc→class→element.
      if (window.BOMTreeOutliner && window.BOMTreeOutliner.loadFromDb) {
        try { window.BOMTreeOutliner.loadFromDb(db, name); } catch (e) { console.warn(TAG + ' bom-graph seed failed', e && e.message); }
      }
      // Derive/read the FULL typed cross-edge set (the GRAPH half) on-the-fly from the pristine substrate —
      // NOT baked (W-UX-6 Phase 2; user fork = JS-derive). Geometric edges abuts/anchored/spans are JS-derived
      // (witnessed == Python, W-SDG-JS-PARITY); fills/aggregates are RECOVERED IFC reads. Stashed on window for
      // the bom-graph adjacency lens (element↔element abuts/fills/aggregates highlight; anchored/spans annotate).
      _deriveXEdges(db, null, 'seed', openIdx);
      db.close();
      ready = !!st; lastEx = [];
      if (window.Bonsai.outliner) window.Bonsai.outliner.refresh();
      // Ensure the shared DiscWalker engine + the "Walk · Disciplines" roster are ready for this building
      // (lazy-loads terminal_rules.db; lets an ABSENT discipline be walked). Fire-and-forget.
      if (window.__ensureDiscWalker) window.__ensureDiscWalker();
      // §MODELLER-GIT-HISTORY (MODELLER_GIT_FAITHFUL_HISTORY.md Phase 2): ONE read-only BUILDING_OPEN
      // milestone anchoring this building's edit tree — mirrors the Viewer's own BUILDING_OPEN handling
      // exactly (nothing to flip on undo/redo, it just roots the trail). Fires for every Open path
      // (resident/local-.db/local-.ifc all fold through this one chokepoint). Best-effort, never-throw.
      if (ready && window.ModellerHistory && window.ModellerHistory.recordBuildingOpen) {
        try { window.ModellerHistory.recordBuildingOpen(name); } catch (e) { console.warn(TAG + ' §MHIST record failed', e && e.message); }
      }
      console.log(TAG + ' init from "' + name + '" ready=' + ready);
      return ready;
    } catch (e) { console.warn(TAG + ' open failed', e && e.message); return false; }
  }

  // Open a local extracted.db / meta.db file (the 🏗 STR path).
  function openStrDb(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var name = file.name || 'db', before = window.__dwBuf, ok = _openBuffer(fr.result, name);
      // §LOCAL-OPEN-EDITABLE (DXF2BIM architect review SEAM-6 / SEAM-7): a building .db opened from disk (not a native op-log .db: that one returns before __dwBuf is set) gets its OWN
      // editable instance, as a resident does (_forkEditable) and an .ifc open does (§IFC-OPEN-KEY-FIX / §IFC-OPEN-SEED-FIX). Before, it stayed read-only and its walks committed into whatever
      // key was active, e.g. a DXF convert session's ops ("GEOM_CUT parent 72 not found" on the kernel fold).
      // ok is false for a file with no wall and no column (trays only): opened all the same, as the .ifc open takes it.
      if ((ok || window.__dwName === name) && window.__dwBuf && window.__dwBuf !== before) _forkLocal(name.replace(/\.(db|sqlite)$/i, ''));
    };
    fr.readAsArrayBuffer(file);
  }
  function _forkLocal(key) {
    var O = window.Bonsai && window.Bonsai.oplog;
    _seedPending(key);
    if (!(O && O.setModelKey)) { window.__arcSeedDone('no-oplog'); return; }
    window.__dwGeoBuf = null; window.__dwGeoNone = true;   // §D61 a db opened from disk has no _geo.db: the walk does not wait for one (its meshes come from the rules' source)
    O.setModelKey('mo_local_' + key).then(function (n) {   // 'mo_local_' never collides with a resident's 'mo_' or an .ifc open's 'mo_ifc_' instance of the same name
      console.log(TAG + ' §LOCAL-OPEN-EDITABLE instance mo_local_' + key + ' active ops=' + n);
      _replayEdits(); _seedArcEditable(O, key, null);
    });
  }

  // ── Open a raw .ifc file directly (2026-07-04 — the Modeller is its own IFC ingestion point, not just the Viewer: a direct launch — URL/desktop
  // icon — may never pass through the Viewer first). §P-X (prompts/DXF2BIM_ARCHITECT_REVIEW.md ### P-X SPEC — Witness: W-IFC-OPEN-ONE, 2026-11-02, owner:
  // "all downstream just work on the DB format. A single source of truth"): the file is converted by the SHARED extractor (dxf2bim/ifc_extract_core.js —
  // the converter every resident and every export uses) in a worker (ifc_open_worker.js, off the main thread), into the residents' DB shape
  // (ifc_open_db.js: IfcSpace + IfcOpeningElement element rows removed, every discipline kept — the ARC seed draws discipline='ARC' itself). Measured
  // before the switch: every element the retired import-worker path and this one both keep has the same mesh hash, centre and bbox (9 files, 0 m), and
  // the opened DB now holds the facts (element_pset_common, element_type, spatial_structure …) a resident's does. The output lands in the table schema
  // _openBuffer already reads, so nothing below changes: same walker-init, same BOM-tab seed, same cross-edge derive as any resident/.db open.
  // §OPEN-PROGRESS (prompts/LargeRVT.md §4k — Witness: W-OPEN-PROGRESS). From the moment a model file is handed over until it stands on the canvas, the screen says what is being done
  // and shows it moving. Before: the model reader (a worker) said nothing until it was wholly done, and the scene was built in silence after it (owner 2026-12-30, a Revit sample:
  // "about some 30 secs silence"). One box, the look of the Revit reader's bar (viewer/rvt_saved_params.js bar) so the two read as one; its stripe moves by `transform`, which the
  // browser animates off the page's own thread, so it keeps moving while that thread builds the scene. openProgress(text, frac) shows; openProgress(false, why) hides.
  var _op = null;
  function openProgress(text, frac) {
    if (typeof document === 'undefined') return;
    if (text === false) {
      if (_op && _op.on) { _op.on = false; clearInterval(_op.tick); _op.box.style.display = 'none'; console.log(TAG + ' §OPEN_PROGRESS hidden why=' + (frac || 'done') + ' shown_s=' + ((Date.now() - _op.t0) / 1000).toFixed(1) + ' updates=' + _op.n + ' counted=' + _op.cn + (_op.cn ? ' from=' + _op.c0 + ' to=' + _op.c1 + ' of=' + _op.cN : '') + ' stages=' + JSON.stringify(_op.stages)); }
      return;
    }
    if (!_op) {
      var st = document.createElement('style'); st.textContent = '@keyframes openStripe{0%{transform:translateX(-110%)}100%{transform:translateX(370%)}}'; document.head.appendChild(st);
      var box = document.createElement('div'); box.id = 'open-progress'; box.setAttribute('role', 'progressbar');
      box.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:9400;width:min(560px,92vw);background:#1d2228;color:#e8e8e8;border:1px solid #444;border-radius:8px;padding:10px 14px;font:13px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);pointer-events:none;display:none';
      var tx = document.createElement('div'); tx.className = 'open-progress-text'; tx.style.cssText = 'margin-bottom:7px';
      var tr = document.createElement('div'); tr.style.cssText = 'height:6px;background:rgba(255,255,255,.12);border-radius:3px;overflow:hidden';
      var fl = document.createElement('div'); fl.className = 'open-progress-fill'; fl.style.cssText = 'height:100%;background:#3b82f6;border-radius:3px;width:0;will-change:transform';
      tr.appendChild(fl); box.appendChild(tx); box.appendChild(tr); document.body.appendChild(box);
      _op = { box: box, text: tx, fill: fl, on: false, t0: 0, n: 0, stages: [], base: '', tick: null };
    }
    var paint = function () { _op.text.textContent = _op.base + ' · ' + Math.round((Date.now() - _op.t0) / 1000) + ' s'; };
    if (!_op.on) { _op.on = true; _op.t0 = Date.now(); _op.n = 0; _op.cn = 0; _op.c0 = _op.c1 = null; _op.stages = []; _op.box.style.display = 'block'; _op.tick = setInterval(paint, 1000); }
    { var cm = /([\d,.]+) of ([\d,.]+)/.exec(text); if (cm) { _op.cn++; if (_op.c0 == null) _op.c0 = cm[1]; _op.c1 = cm[1]; _op.cN = cm[2]; } }   // the counts shown, for the hidden line (the witness reads it: a busy page is sampled too rarely to see them all)
    _op.base = text; _op.n++; var stage = text.replace(/[\d,.]+ of [\d,.]+/g, 'n of N'); if (_op.stages.indexOf(stage) < 0) { _op.stages.push(stage); console.log(TAG + ' §OPEN_PROGRESS stage=' + JSON.stringify(stage) + ' at_s=' + ((Date.now() - _op.t0) / 1000).toFixed(1)); }
    { var sl = document.getElementById('stat'); if (sl) sl.textContent = text + '…'; }   // the status line says the same (it kept the Revit reader's last words through this whole stretch)
    if (frac == null) { _op.fill.style.width = '30%'; _op.fill.style.animation = 'openStripe 1.4s linear infinite'; _op.box.removeAttribute('aria-valuenow'); }
    else { var pc = Math.max(0, Math.min(100, Math.round(100 * frac))); _op.fill.style.animation = 'none'; _op.fill.style.transform = 'none'; _op.fill.style.width = pc + '%'; _op.box.setAttribute('aria-valuenow', String(pc)); }
    paint();
  }
  function openIfcFile(file) {
    window.__lastIfcFile = file;   // §L5: Export ▸ 2D drawings (DXF) / Analytical model re-read the user's own IFC with the same extractor (they need the openings + spaces)
    console.log(TAG + ' §IFC-OPEN start file=' + file.name + ' size=' + (file.size / 1048576).toFixed(1) + 'MB');
    var name = file.name.replace(/\.ifc$/i, ''), what = 'Model (' + (file.size / 1048576 < 10 ? (file.size / 1048576).toFixed(1) : Math.round(file.size / 1048576)) + ' MB)';
    openProgress(what + ': starting the model reader');
    file.arrayBuffer().then(function (arrayBuffer) {
      var worker = new Worker(new URL('ifc_open_worker.js?v=7460f4a7', location.href).href);
      worker.onmessage = function (e) {
        var msg = e.data;
        if (msg && msg.type === 'progress') { openProgress(what + ': ' + msg.text, msg.total ? msg.done / msg.total : null); return; }   // §OPEN-PROGRESS: the reader's own stages
        worker.terminate();
        (msg.logs || []).forEach(function (l) { console.log(TAG + ' ' + l); });   // the extractor's own § lines + §IFC-OPEN-X
        if (msg.type !== 'done') { console.warn(TAG + ' §IFC-OPEN-ERROR ' + msg.message); openProgress(false, 'reader-error'); if (window.toast) window.toast('This model could not be read: ' + String(msg.message).slice(0, 160), 'error'); return; }
        openProgress(what + ': building the model on the canvas (' + (msg.kept != null ? msg.kept + ' elements' : 'its elements') + ')');
        try {
          // §IFC-OPEN-KEY-FIX (2026-07-04, found by witness_e2e_walk_ifcopen.js's cross-building diag):
          // without this, an IFC-opened building never forks its own op-log instance (unlike a .db
          // resident's _forkEditable → setModelKey('mo_'+key)) — it just keeps writing to whatever key
          // is currently active (the shared default on a fresh tab). Opening building A via IFC, walking
          // it, then opening building B via IFC in the SAME tab silently folds A's signed ops onto B's
          // scene (confirmed: Duplex inherited SampleHouse's 80 walked-MEP ops under 'bonsai_model_v1').
          // 'mo_ifc_' prefix (not 'mo_', which .db residents use) so an IFC-opened building never
          // collides with a same-named .db resident's own instance either.
          var O = window.Bonsai && window.Bonsai.oplog;
          // §IFC-OPEN-SEED-FIX (2026-07-07, W-ARC-SOURCE-PARITY witness finding): openResident() always
          // follows _openBuffer with _forkEditable(res) → _seedArcEditable, the commit that actually places
          // GEOM_INSERT ops into window.Bonsai.group() — this path never did, so an IFC-opened building was
          // WALKABLE (element_transforms queryable) but rendered ZERO ARC geometry (empty 3D scene, nothing
          // to grab/edit; measured: SampleHouse/Duplex both 0 window.Bonsai.group().children after IFC-open).
          // Mirror _forkEditable's replay+seed steps directly here (NOT a call to _forkEditable(res) itself
          // — that re-runs setModelKey('mo_'+res.key), which would stomp the 'mo_ifc_'+name key just set
          // below and re-collide with a same-named .db resident's instance, exactly what §IFC-OPEN-KEY-FIX
          // above prevents). No res object exists for an ad-hoc IFC-opened file, so _fetchGeoDb (Terminal's
          // split-geo-db fetch) is skipped — geoBuf=null, same as every non-Terminal .db resident already.
          var openIt = function () {
            var ok = _openBuffer(msg.bytes, name);
            // §RVT-FILE-SERVICES: the walker has nothing to walk in a file with no wall and no column; the file is still a building and is drawn
            if (O && (ok || (window.__dwBuf && window.__dwName === name))) { _replayEdits(); _seedArcEditable(O, name, null, null, { raw: true }); }
            else if (window.__arcSeedDone) window.__arcSeedDone('ifc-open-not-seeded');
          };
          // §M1-IFC-GEONONE (MODELLER_MASTER §RESUME 2026-11-02 M-1): an IFC open has no separate _geo.db (its meshes are in the opened DB itself), exactly as a disk-opened .db (_forkLocal, §D61).
          // Without this, _dwLod400Only (modeller.html) waited its full 60 s cap for a geo buffer that never comes, PER DISCIPLINE (measured Duplex/ifc: waited=60087ms, 60071ms ... = 4 x 60 s), so Walk ALL outlived any caller.
          window.__dwGeoBuf = null; window.__dwGeoNone = true;
          console.log(TAG + ' §M1-IFC-GEONONE building=' + name + ' dwGeoBuf=null dwGeoNone=true (no _geo.db for an IFC open; the walk does not wait for one)');
          _seedPending(name);
          if (O && O.setModelKey) O.setModelKey('mo_ifc_' + name).then(openIt);
          else openIt();
        } catch (err) { console.warn(TAG + ' §IFC-OPEN-BUILD-FAIL ' + (err && err.message)); openProgress(false, 'build-fail'); }
      };
      worker.onerror = function (err) { console.warn(TAG + ' §IFC-OPEN-WORKER-ERROR ' + err.message); worker.terminate(); openProgress(false, 'worker-error'); };
      worker.postMessage({ bytes: arrayBuffer, name: name }, [arrayBuffer]);
    }).catch(function (err) { console.warn(TAG + ' §IFC-OPEN-FAIL ' + (err && err.message)); openProgress(false, 'open-fail'); });
  }

  // §IDB-RACE-FIX (2026-07-08, W-IDB-RACE): a resident with a `geoDb` field fires TWO near-simultaneous
  // IndexedDB opens on a fresh profile — openResident's _idbPutDb (caching the just-fetched meta db) and
  // _fetchGeoDb's _idbGetDb (checking the geo db cache). On a fresh profile the 'dbs' store doesn't exist
  // yet, so _idbPutDb's open() triggers a version-upgrade transaction; the OTHER, versionless open() from
  // _idbGetDb lands while that upgrade is pending and blocks until it resolves. Measured: ~28-30s stall
  // (a raw `indexedDB.open('bim_ootb_cache')` probe, no app logic involved, reproduced the same wait) —
  // almost certainly the real explanation for Terminal's long-documented "35,552 ops legitimately takes
  // 30-40s to settle" (smoke_terminal.js comment), since Terminal has always been the one resident that
  // exercises this exact concurrent-open pattern (the only one with a `geoDb` field until this fix).
  // Fix: do the store-creation upgrade ONCE, eagerly, at module load — every _idbGetDb/_idbPutDb call
  // then awaits that single shared promise before opening its own connection, so by the time either one
  // actually runs, the store already exists and no upgrade (hence no race) is ever pending again.
  var _idbStoreReady = null;
  function _idbEnsureStore() {
    if (_idbStoreReady) return _idbStoreReady;
    _idbStoreReady = new Promise(function (resolve) {
      try {
        var rq = indexedDB.open('bim_ootb_cache');
        rq.onsuccess = function () {
          var idb = rq.result;
          if (idb.objectStoreNames.contains('dbs')) { idb.close(); resolve(); return; }
          var v = idb.version; idb.close();
          var up = indexedDB.open('bim_ootb_cache', v + 1);
          up.onupgradeneeded = function () { var d = up.result; if (!d.objectStoreNames.contains('dbs')) d.createObjectStore('dbs'); };
          up.onsuccess = function () { up.result.close(); resolve(); };
          up.onerror = function () { resolve(); };
          up.onblocked = function () { resolve(); };
        };
        rq.onerror = function () { resolve(); };
      } catch (e) { resolve(); }
    });
    return _idbStoreReady;
  }
  // Kick it off NOW (module init) — same "start it early, most callers never wait on it" idiom as the
  // §GEOMAP-WIRE gmLoad() call below; by the time the user picks a resident this has usually resolved.
  if (typeof window !== 'undefined' && window.indexedDB) _idbEnsureStore();

  // Reuse the viewer's IndexedDB building cache (bim_ootb_cache / store 'dbs', keyed by URL — the same
  // store scene.js A.cachedFetch + the Schedule Editor use, PR #517 W-SE-DB-CACHE). Read = a miss falls
  // through to network; store existence is guaranteed by _idbEnsureStore() above, so this open() never
  // has to race a concurrent version-upgrade.
  function _idbGetDb(url) {
    return _idbEnsureStore().then(function () { return new Promise(function (resolve) {
      try {
        var rq = indexedDB.open('bim_ootb_cache');
        rq.onsuccess = function () {
          var idb = rq.result;
          if (!idb.objectStoreNames.contains('dbs')) { idb.close(); resolve(null); return; }
          try {
            var g = idb.transaction('dbs', 'readonly').objectStore('dbs').get(url);
            g.onsuccess = function () { idb.close(); resolve(g.result || null); };
            g.onerror = function () { idb.close(); resolve(null); };
          } catch (e) { idb.close(); resolve(null); }
        };
        rq.onerror = function () { resolve(null); };
      } catch (e) { resolve(null); }
    }); });
  }

  // Persist a fetched DB so the next Open is LOCAL (the "fetch once → local resident" contract). Store
  // existence is guaranteed by _idbEnsureStore() above (no more lazy per-call version-upgrade here) — all
  // failures are still swallowed, caching stays best-effort, never fatal.
  function _idbPutDb(url, buf) {
    return _idbEnsureStore().then(function () { return new Promise(function (resolve) {
      try {
        var rq = indexedDB.open('bim_ootb_cache');
        rq.onsuccess = function () {
          var idb = rq.result;
          try {
            var tx = idb.transaction('dbs', 'readwrite');
            tx.objectStore('dbs').put(buf, url);
            tx.oncomplete = function () { idb.close(); resolve(true); };
            tx.onerror = function () { idb.close(); resolve(false); };
          } catch (e) { idb.close(); resolve(false); }
        };
        rq.onerror = function () { resolve(false); };
      } catch (e) { resolve(false); }
    }); });
  }

  // Re-apply this instance's recorded STR_WALK_EDIT ops onto the FRESH walk so prior edits re-appear
  // VISUALLY on reopen. The reference re-derived clean (swbInit from pristine meta.db); swbReplay folds
  // the recorded edits WITHOUT re-committing (they are already in the signed mo_ log).
  function _replayEdits() {
    var O = window.Bonsai && window.Bonsai.oplog;
    if (!O || !O.db || !window.swbReplay) return;
    try {
      var res = O.db.exec("SELECT parameters FROM kernel_ops WHERE op_type='STR_WALK_EDIT' AND undone=0 ORDER BY id");
      if (!res.length) return;
      var edits = res[0].values.map(function (row) { var p = JSON.parse(row[0]); return { axis: p.axis, datum: p.datum, delta: p.delta }; });
      var rr = window.swbReplay(edits, {});
      if (rr) { lastEx = rr.exceptions || []; if (window.Bonsai.outliner) window.Bonsai.outliner.refresh(); }
      console.log(TAG + ' §STRWALK-REPLAY restored ' + (rr ? rr.applied : 0) + ' edit(s) from mo_ instance');
    } catch (e) { console.warn(TAG + ' replay failed', e && e.message); }
  }

  // ── GEOMETRY_TRUTH_CHAIN.md §S2 — `§DB_IDENTITY`, link 1's witness ──────────────────────────────
  // ONE line per building open declaring WHICH copy actually resolved and whether it matches the
  // generated manifest (§S1). Additive and non-blocking by contract: it only ever logs — a mismatch
  // warns loudly, it NEVER refuses a load.
  //
  // WHY THE JOIN, NOT A ROW COUNT (S0(a), 2026-07-20): an ARC resident's own `component_geometries`
  // is legitimately ABSENT — its meshes live in the shared mesh.db, linked by
  // `element_instances(guid, geometry_hash)`. Reporting a bare per-file `geo=0` reads a 100%-healthy
  // pair as broken; that exact misread burned a session on Hospital_ARC.db. So `geo=` here is the
  // COVERED count across the resolved PAIR, and the pair is named in the line.
  //
  // WHAT THIS CATCHES THAT NOTHING ELSE DID (S0(c)): whole-substrate loss. When the geo db 404s, the
  // seed silently falls back to meta-only and renders 12-tri boxes for EVERY element while
  // `§GEOM-HARDFAIL total=0` reports all-clean (it only detects per-element breaks INSIDE a
  // substrate that loaded). `geo=0/215 substrate=ABSENT` is that state, stated out loud.
  var _manifest = null, _manifestTried = false;
  function _loadManifest() {
    if (_manifestTried) return Promise.resolve(_manifest);
    _manifestTried = true;
    return fetch(_modellerBase() + 'buildings_manifest.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { _manifest = j; return j; })
      .catch(function () { return null; });   // absent manifest is ALLOWED (logged as manifest=absent)
  }

  function _count(db, sql) {
    try { var r = db.exec(sql); return (r.length && r[0].values.length) ? r[0].values[0][0] : 0; }
    catch (e) { return null; }               // null = table absent (distinct from a real 0)
  }

  function _dbIdentity(key, bdb, gdb, geoBuf) {
    try {
      var res = null;
      for (var i = 0; i < RESIDENTS.length; i++) if (RESIDENTS[i].key === key) res = RESIDENTS[i];
      var meta = _count(bdb, 'SELECT COUNT(*) FROM elements_meta;');
      var inst = _count(bdb, 'SELECT COUNT(*) FROM element_instances;');
      // The geometry substrate that ACTUALLY resolved: the separate geo db if it loaded, else the
      // meta db itself (the documented fallback) — never an assumption about which was intended.
      var sub = gdb || bdb, subName = gdb ? (res && res.geoDb) : (res && res.db);
      var subRows = _count(sub, 'SELECT COUNT(*) FROM component_geometries;');
      var covered = null;
      if (subRows) {
        // Coverage across the pair. Same-db case is a plain join; split-db needs the hash set
        // pulled over, since sql.js cannot ATTACH across two Database instances.
        if (gdb) {
          var have = {}, hr = null;
          try { hr = sub.exec('SELECT geometry_hash FROM component_geometries;'); } catch (e) { hr = null; }
          if (hr && hr.length) for (var h = 0; h < hr[0].values.length; h++) have[hr[0].values[h][0]] = 1;
          var ir = null;
          try { ir = bdb.exec('SELECT geometry_hash FROM element_instances;'); } catch (e) { ir = null; }
          covered = 0;
          if (ir && ir.length) for (var j = 0; j < ir[0].values.length; j++) if (have[ir[0].values[j][0]]) covered++;
        } else {
          covered = _count(bdb, 'SELECT COUNT(*) FROM element_instances i WHERE EXISTS' +
            '(SELECT 1 FROM component_geometries g WHERE g.geometry_hash = i.geometry_hash);');
        }
      } else {
        covered = 0;                          // no substrate rows reachable → nothing can resolve
      }

      _loadManifest().then(function (mf) {
        var verdict = 'absent', exp = null;
        if (mf && mf.buildings) {
          for (var k = 0; k < mf.buildings.length; k++) if (mf.buildings[k].key === key) exp = mf.buildings[k];
          if (exp) verdict = (exp.meta === meta && exp.instances === inst && exp.geoCovered === covered)
            ? 'match' : 'MISMATCH';
        }
        var substrateState = (res && res.geoDb && !gdb) ? 'ABSENT(' + res.geoDb + ' failed to load)'
          : (subName || 'self');
        var line = TAG + ' §DB_IDENTITY name=' + key + ' path=' + (res ? res.db : '?') +
          ' meta=' + meta + ' inst=' + inst + ' geo=' + covered + '/' + inst +
          ' substrate=' + substrateState + ' substrateRows=' + subRows +
          ' manifest=' + verdict;
        if (verdict === 'MISMATCH') {
          console.warn(line + ' — EXPECTED meta=' + exp.meta + ' inst=' + exp.instances +
            ' geo=' + exp.geoCovered + ' (this build is NOT the manifested copy; render may be stale/partial)');
        } else if (inst > 0 && covered === 0) {
          // Manifest-clean but zero resolvable geometry = the silent-box state. Always loud.
          console.warn(line + ' — ZERO geometry resolves for ' + inst + ' instances: every element will' +
            ' render as a 12-tri box proxy (GEOMETRY_TRUTH_CHAIN.md §S0(c))');
        } else {
          console.log(line);
        }
      });
    } catch (e) { console.warn(TAG + ' §DB_IDENTITY failed for ' + key + ' — ' + (e && e.message)); }
  }

  // §GEO-SPLIT: lazily fetch+cache a resident's SEPARATE geometry-mesh db (Terminal_geo.db), reusing the
  // exact same IndexedDB cache pattern (_idbGetDb/_idbPutDb, its own URL key so it caches independently of
  // the meta db) — cache-first, else fetch+persist. Residents with no `geoDb` field resolve null IMMEDIATELY,
  // no network/IDB call at all (SampleHouse/Duplex/SampleCastle/SampleCastle-ARC are untouched).
  // §GEO-SERVED: the bytes a geo fetch returns must actually BE a SQLite database. This guard exists because
  // the live site returned HTTP 200 with a 134-byte Git-LFS pointer for months — a "successful" fetch that
  // carried no geometry, which then degraded silently into bounding-box rendering. A 200 is not evidence.
  var _SQLITE_MAGIC = 'SQLite format 3';
  function _assertRealGeoDb(buf, res, url) {
    var n = buf ? buf.byteLength : 0;
    var head = '';
    try {
      var b = new Uint8Array(buf, 0, Math.min(n, 64));
      for (var i = 0; i < b.length; i++) head += String.fromCharCode(b[i]);
    } catch (e) { head = ''; }
    if (head.indexOf(_SQLITE_MAGIC) === 0) return buf;
    // console.error, never console.warn — warn is hidden by DevTools' default filter, which is part of why
    // this defect survived so long unseen.
    var why = head.indexOf('git-lfs.github.com') >= 0
      ? 'served a Git-LFS POINTER, not the database — LFS files are not resolved by GitHub Pages'
      : 'served ' + n + ' bytes that are not a SQLite file';
    console.error(TAG + ' §GEO-SERVED-FAIL ' + res.key + ' ' + why + ' url=' + url +
      ' — refusing to seed: real geometry is unavailable and a bounding box must NEVER stand in for it');
    throw new Error('§GEO-SERVED-FAIL ' + res.key + ': ' + why);
  }


  // §XEDGE-GEOWIRE (SPATIAL_DEPENDENCY_GRAPH.md §XEDGE-GEOWIRE) — derive the FULL typed cross-edge set.
  // Extracted so it can run TWICE: once on the synchronous open (geoBuf null, today's behaviour, byte-for-byte)
  // and again once the real geometry actually arrives.
  //
  // WHY TWICE. cross_edges.js's §REAL-AABB correction takes `opts.geoDb` and, without it, silently falls back
  // to the coarse `[center_xyz ± bbox/2]` box for EVERY element. That box is centred on the placement ANCHOR,
  // not the volumetric centre. Since §GEO-SERVED (#1090) moved geometry into separate `*_geo.db` files, this
  // call site had no geoDb to give — and could not have had one: measured console order on a real open is
  // §XEDGE-ALL → §STRWALK-MO → `geoDb cache-MISS → fetch` → §GEO-SERVED, i.e. the derivation ran BEFORE the
  // geometry was even requested. So it was an ORDERING bug, not a missing argument, and the fix is to re-derive
  // in the fetch continuation (_forkEditable below) — the same §LIVEWIRE convention that already threads
  // __dwGeoBuf into dwWalk as opts.geoDb. Measured on SampleCastle: 0 resolved / 10,612 abuts / 843 of 9,817
  // G4 pairs disagreeing with the live render → 1,924-of-3,225 resolved / 12,983 abuts / 11 disagreeing.
  //
  // SUBSTRATE PARITY IS LOAD-BEARING. The re-derive re-opens __dwBuf and MUST reproduce the same two
  // preparation steps the synchronous path applies, or it silently derives over a different substrate:
  //   composeGhostsFromAggregates  — geometry-less aggregate parents get a real transform
  //   §ANCHOR-BLIND                — void_anchor rows hidden; skipping it leaked all 65 SampleCastle anchors
  //                                  into the edge set (measured: 13,331 abuts instead of 12,983), which
  //                                  breaks the user's binding condition that anchors are excluded from
  //                                  EVERY count/pick/audit.
  // Logs §XEDGE-GEO with resolved-vs-total: cross_edges.js has no logging of its own, which is exactly why a
  // fix that stopped running left no trace for ~7 weeks. A regression here is now loud.
  // §B1-ROW3: ONE geometry index per (building, geometry) pair per Open — built here (or handed in by the caller
  // that already built it), used for the §XEDGE-GEO count AND handed to deriveAll, and RETURNED so the STR re-init
  // and the ARC seed reuse it (was: this function built one only to log a count, deriveAll built 3 more).
  function _geoIndex(db, geo) {
    if (!(window.RealGeometry && window.RealGeometry.buildGeometryIndex)) return null;
    try { return window.RealGeometry.buildGeometryIndex(db, geo || undefined); } catch (e) { return null; }
  }
  function _deriveXEdges(db, geoBuf, phase, geoIndex) {
    if (!(window.CrossEdges && window.CrossEdges.deriveAll)) return null;
    var geo = null, idx = geoIndex || null;
    try {
      if (geoBuf) geo = new window.SQL.Database(new Uint8Array(geoBuf));
      // §XEDGE-3AXIS: `resolved` is keyed by geometry HASH, `byGuid` by element — count ELEMENTS whose hash
      // resolved (the old line printed distinct meshes over elements, 1924/3225, and read as 1,301 missing).
      var res = -1, tot = -1, meshes = -1;
      if (!idx) idx = _geoIndex(db, geo);
      if (geo && idx) {
        try { var bg = idx.byGuid || {}, rs = idx.resolved || {};
          tot = Object.keys(bg).length; meshes = Object.keys(rs).length;
          res = Object.keys(bg).filter(function (g) { return bg[g] != null && rs[bg[g]]; }).length; } catch (e) { }
      }
      var xo = geo ? { geoDb: geo } : {};
      if (idx) xo.geoIndex = idx;
      window.swXEdges = window.CrossEdges.deriveAll(db, xo);
      var X = window.swXEdges;
      console.log(TAG + ' §XEDGE-ALL abuts=' + X.abuts.length + ' anchored=' + X.anchored.length +
        ' spans=' + X.spans.length + ' fills=' + X.fills.length + ' aggregates=' + X.aggregates.length +
        ' datums=' + X.datums.length + ' (abuts/anchored/spans derived; fills/aggregates recovered)');
      console.log(TAG + ' §XEDGE-GEO phase=' + phase + ' geoDb=' + (geo ? 'YES' : 'no') +
        ' realGeomResolved=' + (geo ? res + '/' + tot + ' elements (' + meshes + ' distinct meshes)' : 'n/a — coarse anchor-centred bbox for EVERY element') +
        ' tilted3axis=' + (window.CrossEdges.lastTiltedReal ? window.CrossEdges.lastTiltedReal() : 'n/a') +
        ' abuts=' + X.abuts.length);
    } catch (e) { console.warn(TAG + ' cross-edge derive failed (' + phase + ')', e && e.message); }
    finally { if (geo) { try { geo.close(); } catch (e) { } } }
    return idx;
  }

  // §XEDGE-GEOWIRE — re-derive over the SAME substrate the synchronous open built, now that geometry exists.
  // Re-opens __dwBuf (the sync path closed its own handle) and replays composeGhosts + §ANCHOR-BLIND so the
  // two derivations differ in exactly ONE variable: whether geoDb is present.
  // Returns the (building × geometry) index it built, for _reinitStrWalkWithGeo + _seedArcEditable (§B1-ROW3).
  function _reDeriveXEdgesWithGeo(geoBuf) {
    if (!geoBuf || !window.__dwBuf || !window.SQL) return null;
    var db = null, idx = null;
    try {
      db = new window.SQL.Database(new Uint8Array(window.__dwBuf));
      composeGhostsFromAggregates(db);
      try { db.run("DELETE FROM element_transforms WHERE transform_source='void_anchor'"); } catch (e) { }
      idx = _deriveXEdges(db, geoBuf, 'geo');
    } catch (e) { console.warn(TAG + ' §XEDGE-GEO re-derive failed', e && e.message); }
    finally { if (db) { try { db.close(); } catch (e) { } } }
    return idx;
  }

  // §ROW7-TRUE-CENTRE — re-init the STR walk over the SAME substrate the synchronous open built, now that the
  // geometry exists. Same shape and reason as _reDeriveXEdgesWithGeo above: swbInit ran at _openBuffer BEFORE
  // the *_geo.db fetch was even issued, so its columns were placement ANCHORS, not centres (MODELLER_MASTER row 7:
  // 0.0939 m reported vs 0.1039 m true on Terminal; column z off by up to 3.944 m in the rendered skeleton).
  // Replays composeGhosts + §ANCHOR-BLIND so the two inits differ in exactly ONE variable (geoDb), then re-folds
  // the instance's recorded STR_WALK_EDIT ops onto the re-inited base (they are already signed in the mo_ log —
  // swbReplay never re-commits). Runs BEFORE _seedArcEditable so _seedStrWalk renders the true-centre walk.
  // Logs §STRWALK-GEO with the centre census; a re-init that resolved 0 meshes is visible, not silent.
  function _reinitStrWalkWithGeo(geoBuf, geoIndex) {
    if (!geoBuf || !window.__dwBuf || !window.SQL || !window.swbInit) return null;
    var db = null, geo = null, st = null;
    try {
      db = new window.SQL.Database(new Uint8Array(window.__dwBuf));
      geo = new window.SQL.Database(new Uint8Array(geoBuf));
      composeGhostsFromAggregates(db);
      try { db.run("DELETE FROM element_transforms WHERE transform_source='void_anchor'"); } catch (e) { }
      st = window.swbInit(db, geoIndex ? { geoDb: geo, geoIndex: geoIndex } : { geoDb: geo });   // §B1-ROW3
      ready = !!st; lastEx = [];
      if (st) _replayEdits();
      var c = (st && st.centres) || { mesh: 0, anchor: 0 };
      var gg = st && st.base && st.base.grid;
      console.log(TAG + ' §STRWALK-GEO re-init with real geometry: system=' + (st ? st.system : 'none') +
        ' centres=mesh:' + c.mesh + ' anchor:' + c.anchor +
        (st && st.colRMS != null ? ' colRMS=' + st.colRMS.toFixed(4) + 'm' : '') +
        (gg ? ' grid=' + gg.xLines.length + '×' + gg.yLines.length + (gg.theta ? ' rot=' + gg.thetaDeg.toFixed(3) + '°' : '') : '') +   // §ROW7-ROT
        (c.mesh === 0 ? ' — 0 meshes resolved: the walk is still on ANCHORS' : ''));
      if (window.Bonsai.outliner) window.Bonsai.outliner.refresh();
    } catch (e) { console.warn(TAG + ' §STRWALK-GEO re-init failed', e && e.message); }
    finally { if (geo) { try { geo.close(); } catch (e) { } } if (db) { try { db.close(); } catch (e) { } } }
    return st;
  }

  function _fetchGeoDb(res) {
    if (!res.geoDb) return Promise.resolve(null);
    // §GEO-SERVED: geometry files come from res.geoBase (object storage) when declared; resident METADATA
    // still comes from the same-dir GH-Pages folder via _modellerBase().
    var url = (res.geoBase || _modellerBase()) + res.geoDb + ((res.geoV || res.v) ? '?v=' + (res.geoV || res.v) : '');
    return _idbGetDb(url).then(function (cached) {
      if (cached) {
        console.log(TAG + ' §STRWALK-OPEN ' + res.key + ' geoDb cache-HIT (local) ' + (cached.byteLength / 1024 / 1024).toFixed(1) + 'MB');
        return _assertRealGeoDb(cached, res, url);
      }
      console.log(TAG + ' §STRWALK-OPEN ' + res.key + ' geoDb cache-MISS → fetch ' + url);
      return fetch(url).then(function (r) { if (!r.ok) throw new Error('fetch ' + r.status); return r.arrayBuffer(); })
        .then(function (buf) {
          _assertRealGeoDb(buf, res, url);
          _idbPutVersioned(url, buf).then(function (p) {
            console.log(TAG + ' §STRWALK-CACHE ' + res.geoDb + ' persisted=' + p + ' (next Open is local) ' + (buf.byteLength / 1024 / 1024).toFixed(1) + 'MB');
          });
          console.log(TAG + ' §GEO-SERVED ' + res.key + ' real geometry substrate ' + (buf.byteLength / 1024 / 1024).toFixed(2) + 'MB verified SQLite');
          return buf;
        });
    });
  }

  // Fork the per-building EDITABLE INSTANCE (op-log key 'mo_<building>') so this resident's signed edits
  // fold into its own instance while the loaded meta.db REFERENCE (the IDB cache entry) stays pristine.
  // Once the instance's op-log is loaded, replay its recorded edits back into the fresh walk.
  // §WALK-AFTER-SEED (SPEC_WALK_AFTER_SEED.md): an Open makes the building's ARC seed PENDING; discWalk/discWalkAll await it,
  // so a Walk clicked early (Duplex 4.4 s, Terminal 24 s window measured) never signs its rows before the seed's.
  function _seedPending(key) {
    var done; window.__arcSeedReady = new Promise(function (r) { done = r; });
    try { if (window.Bonsai && window.Bonsai.openCamMark) window.Bonsai.openCamMark(); } catch (e) { }   // §OPEN-FIT
    window.__arcSeedDone = function (why) { openProgress(false, 'seed:' + why); if (done) { console.log(TAG + ' §WALK-AFTER-SEED seed settled building=' + key + ' (' + why + ')'); done(why); done = null; try { if (window.Bonsai && window.Bonsai.frameAllOnOpen) window.Bonsai.frameAllOnOpen(key); } catch (e) { console.warn('§OPEN-FIT failed ' + (e && e.message)); } } };
  }
  function _forkEditable(res) {
    window.__dwGeoNone = false;   // §M1-IFC-GEONONE: a resident DOES fetch a _geo.db; clear a flag left by an earlier IFC / disk open in this tab so its walk waits for the fetch
    _seedPending(res.key);
    var O = window.Bonsai && window.Bonsai.oplog;
    if (!(O && O.setModelKey)) window.__arcSeedDone('no-oplog');
    if (O && O.setModelKey) O.setModelKey('mo_' + res.key).then(function (n) {
      console.log(TAG + ' §STRWALK-MO editable instance mo_' + res.key + ' active ops=' + n + ' (reference meta.db stays pristine)');
      _replayEdits();
      _fetchGeoDb(res).then(function (geoBuf) {
        // §LIVEWIRE: stash the geometry buffer alongside __dwBuf so _discWalkOne can thread it into
        // dwWalk as opts.geoDb (hostBind/_trueMidpoint midpoint correction + the LOD400 render seam
        // both resolve real meshes from it). Cleared/replaced on every open, same lifecycle as __dwBuf.
        window.__dwGeoBuf = geoBuf || null;
        // §XEDGE-GEOWIRE: the cross-edge set derived synchronously at open had NO geometry (it ran before
        // this fetch was even issued). Now that the real substrate is here, derive it again for real.
        // §B1-ROW3: the index it builds for (__dwBuf × geoBuf) is handed on — the STR re-init and the ARC seed
        // read the SAME pair, so they reuse it instead of each rebuilding it.
        var geoIdx = _reDeriveXEdgesWithGeo(geoBuf);
        // §ROW7-TRUE-CENTRE: the STR walk, too, was initialised before this fetch — re-init it on true centres.
        _reinitStrWalkWithGeo(geoBuf, geoIdx);
        _registerWalkRealGeom(geoBuf);   // §FOLD-NO-BOX: saved walk ops name their mesh — register it before the seed's re-fold
        _seedArcEditable(O, res.key, geoBuf, geoIdx);
      }).catch(function (e) {
        // §GEO-SERVED: console.error, NOT console.warn — DevTools' default filter hides warn, which is how the
        // live LFS-pointer defect stayed invisible for months. §WALK-LOD400-ONLY (2026-09-27): with no substrate the seed
        // REFUSES every element (arc_editable buildSeedOps) — nothing is drawn as a box; say so unmistakably.
        console.error(TAG + ' §GEO-SERVED-DEGRADED ' + res.key + ' — NO real geometry substrate loaded. The building is' +
          ' NOT drawn (every element refused — LOD400 or fail hard, never bounding boxes). Cause: ' + (e && e.message), e);
        try { if (typeof window.setStat === 'function') window.setStat(res.key + ': geometry failed to load — building not drawn (no box fallback)'); } catch (e2) { }
        window.__dwGeoBuf = null;
        _seedArcEditable(O, res.key, null);
      });
    });
  }

  // §ARC-1 — seed the REAL ARC building as gizmo-EDITABLE, guid-carrying GEOM_INSERT op-rows, so the SDG cascade
  // (drag wall → door rides) has a real wall to grab. Re-opens the building buffer (kept on __dwBuf by _openBuffer)
  // read-only, derives the measured seed ops, and commits them ONE signed group via the oplog. IDEMPOTENT by
  // 'arcseed-<key>' → safe to call every open (already-seeded = no-op). NON-INVENT: bbox/centre are MEASURED.
  // geoBuf (optional, §GEO-SPLIT) — bytes of a SEPARATE geometry db (Terminal_geo.db) fetched by _fetchGeoDb;
  // opened here as its own sql.js Database and threaded through as io.geoDb so buildSeedOps resolves each
  // element's real mesh against IT instead of `bdb` (which, for Terminal, carries no geometry tables at all).
  // Absent/null (every other resident) → io.geoDb stays undefined, buildSeedOps falls back to `bdb` itself —
  // byte-identical to pre-existing behaviour.
  // §GRID-OWN (prompts/SPEC_MOVE_GRID.md §2): the grid the file states, kept for the Grid button and Move Grid (bonsai_grid.js layOwn). common/grid_axes.js loads only for a file that has one.
  function _readStatedGrid(db, key) {
    var G = window.Bonsai && window.Bonsai.grid; if (!G) return; if (G.source === 'stated' || G.source === 'columns' || G.source === 'wings' || G.source === 'walls') G.define(); G.stated = null; G.statedRows = null;   // 'walls' too (§14.1): else the next building opened kept the last one's walls' lines
    var L0 = 0; try { var q = db.exec('SELECT COUNT(*) FROM ifc_grid_axis'); L0 = q[0].values[0][0]; } catch (e) { return; } if (!L0) return;
    var rows = db.exec('SELECT tag, storey, x0, y0, x1, y1 FROM ifc_grid_axis ORDER BY rowid')[0], full = db.exec('SELECT * FROM ifc_grid_axis ORDER BY rowid')[0];
    G.statedRows = full.values.map(function (v) { var o = {}; full.columns.forEach(function (c, i) { o[c] = v[i]; }); return o; });   // every storey's own axes, for the export
    var use = function () { var GA = window.GridAxes, spec = G.statedSpec(GA.lines({ exec: function () { return [rows]; } }), GA); G.stated = spec; console.log(TAG + ' §GRID-OWN ' + key + ' states ' + (spec ? spec.xs.length + ' + ' + spec.ys.length + ' lines, ' + spec.slanted.length + ' slanted' : 'no line square to the page')); };
    if (window.GridAxes) { use(); return; }
    var s = document.createElement('script'); s.src = '../common/grid_axes.js?v=c4d79b9f'; s.onload = use; s.onerror = function () { console.warn(TAG + ' §GRID-OWN grid_axes.js did not load: the derived lines are used'); }; document.head.appendChild(s);
  }

  // §RVT-SITE-LINES-MODELLER (prompts/RVT_LANE_LOG.md): a site drawing's lines (table element_curves), drawn by their ONE owner viewer/site_lines.js, which loads only for a model that has them.
  // The Modeller stands in the table's own frame (z up, metres), so a point is placed as stored. The lines are a picture beside the model: not picked, not in the edit log.
  var _site = null, _siteTurn = 0;
  function _clearSiteLines() { _siteTurn++; if (_site && _site._siteLines) { var L = _site._siteLines; if (L.parent) L.parent.remove(L); L.children.forEach(function (c) { c.geometry.dispose(); c.material.dispose(); }); } _site = null; }
  function _drawSiteLines(db, key) {
    _clearSiteLines(); var rows = null, turn = _siteTurn;
    try { rows = db.exec('SELECT guid, rgb, lines, xyz FROM element_curves'); } catch (e) { return; } if (!rows.length) return;
    var use = function () {
      var g = window.Bonsai && window.Bonsai.group && window.Bonsai.group(); if (turn !== _siteTurn || !g || !g.parent) return;   // another building was opened, or all was cleared, while the file loaded
      _site = { db: { exec: function () { return rows; } }, scene: g.parent, ifc2three: function (x, y, z) { return { x: x, y: y, z: z }; }, markDirty: function () { if (window.A && window.A.requestRender) window.A.requestRender(); } };
      var r = window.SiteLines.install(_site, window.THREE); window.Bonsai.siteLinesShow = function (on) { return !!(_site && _site.siteLinesShow(on)); };
      console.log(TAG + ' §SITE-LINES-OPEN ' + key + ' lines=' + r.lines + ' verts=' + r.verts + ' groups=' + r.groups);
    };
    if (window.SiteLines) { use(); return; }
    var s = document.createElement('script'); s.src = '../viewer/site_lines.js?v=f9e1b240'; s.onload = use; s.onerror = function () { console.warn(TAG + ' §SITE-LINES-OPEN FAIL site_lines.js did not load: the site drawing is not shown'); }; document.head.appendChild(s);
  }

  // §RVT-FILE-SERVICES: a raw file's own pipes, ducts and electrical, seen beside the model (file_services.js, loaded only here). Before the open settles, so the first view frames them too.
  function _showFileServices(db, gdb, key) {
    var go = function () { try { window.FileServices.show(db, gdb, key, window.__arcFidByGuid || {}); if (window.Bonsai.outliner) window.Bonsai.outliner.refresh(); } catch (e) { console.error(TAG + ' §FILE-SERVICES FAIL ' + (e && e.message) + ' building=' + key); } };
    if (window.FileServices) { go(); return Promise.resolve(); }
    return new Promise(function (res) { var s = document.createElement('script'); s.src = 'file_services.js?v=cde4d8b6'; s.onload = function () { go(); res(); }; s.onerror = function () { console.warn(TAG + ' §FILE-SERVICES FAIL file_services.js did not load: the file\'s services are not shown'); res(); }; document.head.appendChild(s); });
  }
  // §CABLING (bim-compiler prompts/datacentre_cabling.md §B5): a .db that states its trays' ends is opened to be walked, so its own services are seen as a raw file's are
  // and "Cabling" stands in the Walk list (modeller.html reads window.__dwCabling: how many cables its list holds, null = nothing to walk)
  function _statesEnds(db) { window.__dwCabling = null; try { if (!db.exec('SELECT 1 FROM port_boxes LIMIT 1').length) return false; } catch (e) { return false; }
    window.__dwCabling = 0; try { window.__dwCabling = db.exec('SELECT COUNT(*) FROM cable_runs')[0].values[0][0]; } catch (e) { } return true; }
  function _seedArcEditable(O, key, geoBuf, geoIndex, how) {
    var settle = function (why) { if (window.__arcSeedDone) window.__arcSeedDone(why); };
    if (!(window.ArcEditable && window.__dwBuf && window.SQL && window.KernelOps && O && O.commitSeedGroup)) { settle('not-seedable'); return; }
    var bdb = null, gdb = null;
    try {
      bdb = new window.SQL.Database(new Uint8Array(window.__dwBuf));
      if (geoBuf) {
        try { gdb = new window.SQL.Database(new Uint8Array(geoBuf)); }
        catch (e) { console.error(TAG + ' §GEOM-HARDFAIL geoDb open failed for ' + key + ' — falling back to meta-only (no real geometry)', e && e.message); gdb = null; }
      }
      _readStatedGrid(bdb, key);
      _drawSiteLines(bdb, key); if (window.FileServices) window.FileServices.clear();
      _dbIdentity(key, bdb, gdb, geoBuf);   // §S2 — declare the resolved pair BEFORE seeding (log-only, never blocks)
      // §STR-HELD (prompts/SPEC_MOVE_GRID.md §1): a building only ever looked at (its log holds nothing but seed groups) and seeded before its structure was held is seeded afresh; one with an edit in it is kept as saved
      var hasGroup = function (g) { try { var q = O.db.exec("SELECT COUNT(*) FROM kernel_ops WHERE gid='" + String(g).replace(/'/g, "''") + "'"); return q[0].values[0][0] > 0; } catch (e) { return false; } };
      if (O.db && hasGroup('arcseed-' + key) && !hasGroup('strseed-' + key)) {
        var own = O.db.exec("SELECT COUNT(*) FROM kernel_ops WHERE COALESCE(gid, '') NOT LIKE 'arcseed-%' AND COALESCE(gid, '') NOT LIKE 'strwalk-%' AND COALESCE(gid, '') NOT LIKE 'heldseed-%'")[0].values[0][0], str = 0;
        try { str = bdb.exec("SELECT COUNT(*) FROM elements_meta WHERE discipline='STR'")[0].values[0][0]; } catch (e) { }
        if (str && !own) { O.clear(); console.log(TAG + ' §STR-HELD ' + key + ' seeded again: the kept log held no edit'); }
        else if (str) { console.log(TAG + ' §STR-HELD ' + key + ' kept as saved: ' + own + ' row(s) of edits were made before the structure could be edited'); if (window.toast) window.toast('This saved model was made before its columns and beams could be edited. They stay fixed here; Clear, then Open, gives the whole building.', 'info'); }
      }
      window.ArcEditable.seedArc(bdb, {
        structure: true, hasGroup: hasGroup,
        // §LOD400-STALL: skip commitSeedGroup's default full verifyChain() for the ARC seed — it always seeds
        // into a FRESH mo_<building> instance (nothing pre-existing to lose coverage on), so the redundant
        // re-hash of every just-sealed row buys nothing here (see bonsai_oplog.js commitSeedGroup comment).
        // A Terminal-scale seed (35,552 ops) this alone saves ~half the wall-clock; other commitSeedGroup
        // callers (e.g. the disc-walk trunk commit in modeller.html) are untouched — still opt-in, still verify.
        commitGroup: function (ops, gid, o) { return O.commitSeedGroup(ops, gid, Object.assign({ verify: false }, o)); },
        // §REAL-GEOM (2026-07-02, "no silent box fallback"): register the per-element real meshes ArcEditable
        // resolved from THIS SAME db (component_geometries/base_geometries) into the render layer BEFORE
        // commit/fold, so the very first fold already picks up real geometry instead of a raw-bbox proxy.
        registerGeometry: function (assets) {
          if (window.Bonsai.library && window.Bonsai.library.registerRealGeometry) window.Bonsai.library.registerRealGeometry(assets);
        },
        // §GEO-SPLIT: undefined for every non-split resident (bdb itself carries the geometry tables, exactly
        // as before); the opened Terminal_geo.db handle for Terminal.
        geoDb: gdb || undefined,
        // §B1-ROW3: the Open's (__dwBuf × geoBuf) index — only when the geo db actually opened here too.
        geoIndex: (gdb && geoIndex) || undefined,
        // §GEOMAP-WIRE (RESUME_IFC_BOM_GEOMAPPING.md §WIRE-SPEC): best-effort AUDIT channel — own-class
        // measured-band check on every seeded element (return block + §GEOMAP-VALIDATE logs; op substrate
        // provably untouched, W-GEOMAP-WIRE W1). Gated on the bridge's data actually having loaded (gmLoad
        // kicked off at module init below); not ready / not loaded ⇒ undefined ⇒ seed byte-identical to today.
        classify: (window.GeomapBridge && window.GeomapBridge.gmReady())
          ? { validate: function (cls, dims) { return window.GeomapBridge.gmValidate(key, dims, cls); } }
          : undefined,
        building: key
      }).then(function (r) {
        console.log(TAG + ' §ARC-SEED-WIRE ' + key + ' editable ARC elements=' + r.committed + ' skipped=' + r.skipped +
          ' realGeom=' + (r.realResolved || 0) + ' hardfail=' + (r.hardfail || 0) +
          ' (featureId↔guid bridge ready)');
        // §NET-AUDIT / W-E2E-OLEYE (2026-09-26): the Outliner painted its bom-graph BEFORE this bridge existed, and an
        // element row only gets its eye when its guid resolves in __arcFidByGuid at paint time (bonsai_outliner.js
        // §V1 honesty). Nothing repainted after the bridge landed → 0 leaf eyes on an opened Duplex (198 after a
        // refresh). Repaint once, now that rows can act on the scene.
        // §GEOMAP-WIRE: surface the audit for the Outliner (read-only; null when the bridge wasn't ready). §COMMIT-TAIL (bim-ootb
        // prompts/SPEC_INCREMENTAL_FOLD.md §8): stashed BEFORE that repaint — it was stashed after, so the STR Walker tab's audit rows
        // were missing until the next paint and the first edit after an Open rebuilt the whole tree DOM (Terminal: 2.2 MB, ~250 ms)
        if (r.geomap) {
          window.__gmSeedAudit = window.__gmSeedAudit || {};
          window.__gmSeedAudit[key] = r.geomap;
        }
        if (window.Bonsai && window.Bonsai.outliner) window.Bonsai.outliner.refresh();
        if (_statesEnds(bdb) || (how && how.raw)) { var shown = _showFileServices(bdb, gdb, key); _seedStrWalk(O, key, r.structure); return shown; }
        _seedStrWalk(O, key, r.structure);   // §8E-1b — overlay the walked STR skeleton (columns + girders) onto the laid ARC
      // §LOD400-STALL: a seed failure here used to be console.warn-only — easy to miss (no pageerror, no UI
      // hint) and the exact way Terminal silently never loaded any geometry. console.error makes it a loud,
      // impossible-to-miss line in devtools/CI logs (still just a log line — no new UI surface, per scope).
      }).catch(function (e) { console.error(TAG + ' §ARC-SEED-WIRE failed ' + (e && e.message) + ' — building=' + key + ' seeded ZERO ops (no geometry will render)'); })
        .finally(function () { try { if (bdb) bdb.close(); } catch (e) { } try { if (gdb) gdb.close(); } catch (e) { } settle('seeded'); });
    } catch (e) { console.error(TAG + ' §ARC-SEED-WIRE open failed ' + (e && e.message) + ' — building=' + key); if (bdb) { try { bdb.close(); } catch (e2) { } } if (gdb) { try { gdb.close(); } catch (e3) { } } settle('open-failed'); }
  }

  // §8E-1b — render the walked STR SKELETON (columns + girders) into the laid ARC as signed GEOM_INSERT op-rows
  // (mirror of _seedArcEditable, for STR). The walk is ALREADY held by swbInit (_state.base); swbRenderOps turns it
  // into renderable ops. IDEMPOTENT by 'strwalk-<key>' → safe every open. NON-INVENT: column size = measured bbox,
  // girder length = derived bay span, girder section = measured IfcBeam median. No-op for wall-bearing (0 columns).
  function _seedStrWalk(O, key, structure) {
    // §SAVE-BASELINE (MODELLER_SAVE_COMPLETEIT.md): this is the LAST step of a full Open (ARC seed → STR
    // skeleton), so it's the right moment to arm the Save gate's "before" AABB snapshot — every exit path
    // below arms it, whether or not an STR skeleton was actually rendered (wall-bearing/ARC-only buildings
    // still need a baseline). window.__saveGateInit is defined in modeller.html; guarded, so a load-order
    // change or a pure-node witness (no modeller.html loaded) never throws.
    if (!(window.swbRenderOps && O && O.commitSeedGroup)) { if (window.__saveGateInit) window.__saveGateInit(); return; }
    if (structure && structure.held) { console.log(TAG + ' §STRWALK-RENDER-WIRE ' + key + ' skeleton not laid: the building\'s own structure is held (' + structure.held + ')'); if (window.__saveGateInit) window.__saveGateInit(); return; }
    try {
      var rr = window.swbRenderOps();
      if (!rr || !rr.ops.length) {
        console.log(TAG + ' §STRWALK-RENDER-WIRE ' + key + ' nothing to render (wall-bearing / 0 columns)');
        if (window.__saveGateInit) window.__saveGateInit();
        return;
      }
      O.commitSeedGroup(rr.ops, 'strwalk-' + key).then(function (sr) {
        console.log(TAG + ' §STRWALK-RENDER-WIRE ' + key + ' STR skeleton columns=' + rr.columnN + ' girders=' + rr.girderN +
          ' committed=' + (sr.ids ? sr.ids.length : 0) + ' idempotent=' + !!sr.idempotent +
          ' section=' + rr.section.width.toFixed(3) + '×' + rr.section.depth.toFixed(3) + 'm');
      }).catch(function (e) { console.warn(TAG + ' §STRWALK-RENDER-WIRE failed ' + (e && e.message)); })
        .finally(function () { if (window.__saveGateInit) window.__saveGateInit(); });
    } catch (e) { console.warn(TAG + ' §STRWALK-RENDER-WIRE threw ' + (e && e.message)); if (window.__saveGateInit) window.__saveGateInit(); }
  }

  // §PATCH-SELFHEAL (Modeller side — port of viewer/scene.js A._applyPendingPatch, same rationale:
  // a shipped modeller/*.db can be stale relative to a small, real, already-witnessed SQL fix that
  // never crosses the network as a binary — first user: modeller/patches/Terminal_ARC.db.sql,
  // ROOM_TAXONOMY_STRATEGY_2026-07-12.md GRIND RESULTS, replaces the pre-R-REJECT stale room set).
  // Convention: `modeller/patches/<dbFile>.sql`, same dir as the resident db. Applied on EVERY open
  // — cache-hit or fresh fetch — since a cached copy may itself predate the fix; IDB always stores
  // the RAW server bytes, only the buffer handed to SQL.Database is patched. Every patch MUST be
  // idempotent. Best-effort: a missing patch (404, the common case) or any exec failure returns the
  // ORIGINAL buffer untouched — never blocks an open.
  function _applyPendingPatch(buf, dbFile) {
    var patchUrl = _modellerBase() + 'patches/' + dbFile + '.sql';
    return fetch(patchUrl).then(function (r) {
      if (!r.ok) { console.log(TAG + ' §PATCH_NONE ' + dbFile + ' (' + r.status + ')'); return buf; }
      return r.text().then(function (sql) {
        if (!window.SQL) { console.warn(TAG + ' §PATCH_APPLY_FAIL ' + dbFile + ' — sql.js not ready'); return buf; }
        var pdb = new window.SQL.Database(new Uint8Array(buf));
        // §PATCH_CHUNK (2026-08-10, ported from viewer/scene.js A._applyPendingPatch): a single
        // pdb.run() over one giant multi-thousand-statement string crashes THIS project's bundled
        // sql-wasm.wasm ("memory access out of bounds") — confirmed live in the Viewer 2026-08-10
        // against the exact shipped .wasm binary (modeller/lib ships the same build, md5-identical)
        // with a 9,465-statement patch. A fresh Modeller rel_aggregates patch for a ghost-carrying
        // resident is exactly that shape (Hospital_ARC: 9,454 pair statements). Statement-aware,
        // not raw-line-count: accumulate lines into a statement until one ends in `;`, THEN batch
        // ~500 statements per pdb.run() — a multi-line CREATE TABLE always stays whole.
        var rawLines = sql.split('\n');
        var statements = [];
        var stBuf = [];
        for (var li = 0; li < rawLines.length; li++) {
          var ln = rawLines[li];
          if (!ln.trim().length) continue;
          stBuf.push(ln);
          if (/;\s*$/.test(ln)) { statements.push(stBuf.join('\n')); stBuf = []; }
        }
        if (stBuf.length) statements.push(stBuf.join('\n'));  // trailing content with no `;` (comment-only tail, etc.)
        var CHUNK = 500;
        var recovered = 0, tolerated = 0;
        for (var ci = 0; ci < statements.length; ci += CHUNK) {
          var chunk = statements.slice(ci, ci + CHUNK);
          try {
            pdb.run(chunk.join('\n'));
          } catch (e) {
            // §ANCHOR / idempotency hardening (W-E2E-VOID-ANCHOR), merged with §PATCH_CHUNK: a
            // patch may carry `ALTER TABLE … ADD COLUMN` (SQLite has no IF-NOT-EXISTS form) —
            // normally it runs against the RAW shipped bytes (which lack the column) and succeeds,
            // but a FUTURE re-shipped db that bakes the column in would make the whole-CHUNK run
            // throw here and silently drop every other statement of THAT chunk. Recover THIS
            // chunk statement-by-statement (statements, not raw lines — multi-line statements stay
            // whole), tolerating ONLY the duplicate-column error; every other chunk still runs
            // batched. Any OTHER error keeps the established best-effort contract: log loud, use
            // the db as patched so far.
            if (!/duplicate column name/i.test(String(e && e.message))) throw e;
            for (var si = 0; si < chunk.length; si++) {
              try { pdb.run(chunk[si]); recovered++; }
              catch (e2) {
                if (/duplicate column name/i.test(String(e2 && e2.message))) { tolerated++; }
                else { console.warn(TAG + ' §PATCH_STMT_FAIL ' + dbFile + ' — ' + (e2 && e2.message) + ' stmt=' + chunk[si].slice(0, 80)); }
              }
            }
          }
        }
        if (recovered || tolerated) console.log(TAG + ' §PATCH_APPLY ' + dbFile + ' statement-mode: applied=' + recovered + ' toleratedDuplicateColumn=' + tolerated);
        var out = pdb.export().buffer;
        pdb.close();
        console.log(TAG + ' §PATCH_APPLY ' + dbFile + ' applied (' + sql.length + ' bytes, ' + statements.length + ' statements, ' + Math.ceil(statements.length / CHUNK) + ' chunk(s)) from ' + patchUrl);
        return out;
      });
    }).catch(function (e) {
      console.warn(TAG + ' §PATCH_APPLY_FAIL ' + dbFile + ' — using unpatched db', e && e.message);
      return buf;
    });
  }

  // §NOGEO_COMPOSE (Modeller port, 2026-08-10 — verbatim from viewer/scene.js
  // A.composeGhostsFromAggregates, prompts/4D_SCHEDULE_PERFECTION.md Part B; only the log prefix
  // differs). ONE shared algorithm, ONE Modeller trigger: _openBuffer below — the single funnel all
  // three open paths (resident fetch, local .db file, IFC-import) route through.
  //
  // A geometry-less element is often an IFC aggregate-parent container (IfcCurtainWall/IfcStair/
  // IfcRoof — no own Representation; real geometry lives on its IfcRelAggregates children). The
  // real parent→child GUID pairs (IfcRelAggregates, nothing computed) live in one of two tables
  // depending on where this DB came from: `rel_aggregates` (server-side extractIFCtoDB.py,
  // AGGREGATES-only — already written for any current extraction, missing only from older-vintage
  // shipped DBs, backfilled per-building via a tiny relationship-only patch,
  // modeller/patches/*.sql, no computed values) or `bom_tree` (client-side import_worker.js §S267,
  // mixed VOIDS/FILLS/AGGREGATES via `rel_type`, filtered to AGGREGATES here). Same real
  // relationship fact either way; the compose algorithm itself is one copy, not two.
  //
  // Runs on the in-memory sql.js db ONLY — never writes back to the fetched buffer or the served
  // file. Guards: never touches a guid that already has a real transform (the ghost set is built
  // from a LEFT JOIN ... WHERE t.guid IS NULL, and the INSERT is OR IGNORE besides); a ghost with
  // no geometric children found stays a ghost, named in the §NOGEO_COMPOSE_UNRESOLVED log — never
  // silent. Fixpoint over passes for multi-level aggregates (a composed parent can itself feed a
  // higher-level parent on a later pass). Every row this writes is marked
  // `transform_source='composed_aggregate'` — the project's existing provenance convention (see
  // extractIFCtoDB.py's 'void_anchor' rows) — so it stays distinguishable from real extracted
  // geometry later, not just a console log line. Shipped DBs predate that column, so the ALTER
  // runs here, in-memory, guarded for a DB that already has it.
  function composeGhostsFromAggregates(db) {
    var _t0 = Date.now();
    try {
      try { db.run("ALTER TABLE element_transforms ADD COLUMN transform_source TEXT"); }
      catch (eAlter) { /* column already exists on this db — fine, nothing to do */ }

      var ghostRows = db.exec(
        "SELECT m.guid, m.ifc_class FROM elements_meta m " +
        "LEFT JOIN element_transforms t ON t.guid = m.guid WHERE t.guid IS NULL");
      if (!ghostRows.length) {
        console.log(TAG + ' §NOGEO_COMPOSE_SKIP no ghosts, ms=' + (Date.now() - _t0));
        return { composed: 0, unresolved: 0 };
      }
      var ghostClass = {};   // guid -> ifc_class; shrinks to the truly-unresolved set below
      ghostRows[0].values.forEach(function(r) { ghostClass[r[0]] = r[1]; });

      var xformByGuid = {};  // guid -> [guid,cx,cy,cz,bx,by,bz]
      var xr = db.exec("SELECT guid,center_x,center_y,center_z,bbox_x,bbox_y,bbox_z FROM element_transforms");
      if (xr.length) xr[0].values.forEach(function(v) { if (v[4] != null) xformByGuid[v[0]] = v; });

      var childrenOf = {};
      var haveTables = db.exec(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('rel_aggregates','bom_tree')");
      var tableNames = haveTables.length ? haveTables[0].values.map(function(r) { return r[0]; }) : [];
      if (tableNames.indexOf('rel_aggregates') >= 0) {
        var ar = db.exec("SELECT parent_guid, child_guid FROM rel_aggregates");
        if (ar.length) ar[0].values.forEach(function(r) {
          (childrenOf[r[0]] = childrenOf[r[0]] || []).push(r[1]);
        });
      }
      if (tableNames.indexOf('bom_tree') >= 0) {
        var bt = db.exec("SELECT parent_guid, child_guid FROM bom_tree WHERE rel_type='AGGREGATES'");
        if (bt.length) bt[0].values.forEach(function(r) {
          (childrenOf[r[0]] = childrenOf[r[0]] || []).push(r[1]);
        });
      }

      var stmt = db.prepare(
        "INSERT OR IGNORE INTO element_transforms " +
        "(guid,center_x,center_y,center_z,rotation_x,rotation_y,rotation_z,bbox_x,bbox_y,bbox_z,transform_source) " +
        "VALUES (?,?,?,?,0,0,0,?,?,?,'composed_aggregate')");
      var composed = 0;
      for (var pass = 0; pass < 10; pass++) {
        var progressed = false;
        for (var guid in ghostClass) {
          var kids = childrenOf[guid] || [];
          var minX = Infinity, minY = Infinity, minZ = Infinity;
          var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
          var found = 0;
          for (var ki = 0; ki < kids.length; ki++) {
            var v = xformByGuid[kids[ki]];
            if (!v) continue;
            found++;
            if (v[1] - v[4] / 2 < minX) minX = v[1] - v[4] / 2;
            if (v[2] - v[5] / 2 < minY) minY = v[2] - v[5] / 2;
            if (v[3] - v[6] / 2 < minZ) minZ = v[3] - v[6] / 2;
            if (v[1] + v[4] / 2 > maxX) maxX = v[1] + v[4] / 2;
            if (v[2] + v[5] / 2 > maxY) maxY = v[2] + v[5] / 2;
            if (v[3] + v[6] / 2 > maxZ) maxZ = v[3] + v[6] / 2;
          }
          if (!found) continue;
          var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
          var bx = maxX - minX, by = maxY - minY, bz = maxZ - minZ;
          stmt.run([guid, cx, cy, cz, bx, by, bz]);
          xformByGuid[guid] = [guid, cx, cy, cz, bx, by, bz];  // feeds a later pass (multi-level)
          delete ghostClass[guid];
          composed++;
          progressed = true;
        }
        if (!progressed) break;
      }
      stmt.free();

      var unresolvedGuids = Object.keys(ghostClass);
      if (composed) console.log(TAG + ' §NOGEO_COMPOSE composed=' + composed + ' ms=' + (Date.now() - _t0) + ' (aggregate-parent elements, transform_source=composed_aggregate, union bbox of real AGGREGATES children)');
      if (unresolvedGuids.length) {
        var byClass = {};
        unresolvedGuids.forEach(function(g) { byClass[ghostClass[g]] = (byClass[ghostClass[g]] || 0) + 1; });
        console.log(TAG + ' §NOGEO_COMPOSE_UNRESOLVED count=' + unresolvedGuids.length + ' classes=' + JSON.stringify(byClass) + ' (no geometric AGGREGATES children found in rel_aggregates/bom_tree — stays a ghost)');
      }
      return { composed: composed, unresolved: unresolvedGuids.length };
    } catch (e) {
      console.warn(TAG + ' §NOGEO_COMPOSE_FAIL', e && e.message);
      return { composed: 0, unresolved: 0 };
    }
  }

  // §B1-ROW8 (pattern review row 8) — the room compile is a pure function of (patched bytes, ROOM_WALKER_V), so its
  // output is persisted once and re-opened, instead of RoomWalker.walk + db.export() on every Open. The RAW bytes
  // stay cached under the url exactly as before (the patch must keep re-applying over raw); the compiled buffer
  // lives beside them under 'mrooms_<url>|<ROOM_WALKER_V>|<sha256(patched)>' (the 'rw_<url>' prefix precedent,
  // routewalker.js). A new ROOM_WALKER_V, a new raw ?v= or a changed patch changes the key; writing a new entry
  // deletes every other 'mrooms_<url>|' entry, so a stale compile is never served and never accumulates.
  function _sha256Hex(buf) {
    try {
      if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest)) return Promise.resolve(null);
      return window.crypto.subtle.digest('SHA-256', new Uint8Array(buf)).then(function (h) {
        return Array.prototype.map.call(new Uint8Array(h), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
      }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function _idbDropStale(prefix, keepKey, exactOnly, logTag) {   // §SEAM-W2 F15: exactOnly = match `prefix` as a whole key; logTag = print a §-line per dropped key
    return _idbEnsureStore().then(function () { return new Promise(function (resolve) {
      try {
        var rq = indexedDB.open('bim_ootb_cache');
        rq.onsuccess = function () {
          var idb = rq.result, dropped = 0;
          try {
            var hasTs = idb.objectStoreNames.contains('timestamps');
            var tx = idb.transaction(hasTs ? ['dbs', 'timestamps'] : ['dbs'], 'readwrite'), st = tx.objectStore('dbs');
            var kr = st.getAllKeys(exactOnly ? IDBKeyRange.only(prefix) : IDBKeyRange.bound(prefix, prefix + '\uffff'));
            kr.onsuccess = function () { (kr.result || []).forEach(function (k) { if (k !== keepKey) { st.delete(k); if (hasTs) tx.objectStore('timestamps').delete(k); dropped++; if (logTag) console.log(TAG + ' ' + logTag + ' key=' + k); } }); };
            tx.oncomplete = function () { idb.close(); resolve(dropped); };
            tx.onerror = function () { idb.close(); resolve(-1); };
          } catch (e) { idb.close(); resolve(-1); }
        };
        rq.onerror = function () { resolve(-1); };
      } catch (e) { resolve(-1); }
    }); });
  }
  // §SEAM-W2 F15 (SEAM_IDENTITY_AUDIT): a resident cached under `<base>?v=N` must not leave `<base>?v=M` / bare `<base>` behind.
  // Reuses _idbDropStale (prefix scan on '<base>?v=', then the exact bare '<base>'); the new key is kept.
  function _idbDropOtherVersions(url) {
    var i = String(url).indexOf('?v='); if (i < 0) return Promise.resolve(0);
    var base = url.slice(0, i);
    return _idbDropStale(base + '?v=', url, false, '§RESIDENT_STALE_DROP').then(function (a) {
      return _idbDropStale(base, url, true, '§RESIDENT_STALE_DROP').then(function (b) { return Math.max(a, 0) + Math.max(b, 0); });
    });
  }
  // Cache a resident/geo blob and drop its superseded versions (put first: never lose the current copy).
  function _idbPutVersioned(url, buf) {
    return _idbPutDb(url, buf).then(function (ok) {
      if (!ok) return ok;
      return _idbDropOtherVersions(url).then(function () { return ok; });
    });
  }
  function _openResidentBuffer(patched, res, url) {
    var V = window.RoomWalker && window.RoomWalker.ROOM_WALKER_V;
    if (!V) return Promise.resolve(_openBuffer(patched, res.key));
    var t0 = Date.now();
    return _sha256Hex(patched).then(function (sha) {
      if (!sha) return _openBuffer(patched, res.key);
      var prefix = 'mrooms_' + url + '|', key = prefix + V + '|' + sha;
      return _idbGetDb(key).then(function (hit) {
        if (hit) {
          console.log(TAG + ' §MODELLER-ROOM-CACHE "' + res.key + '" HIT lookupMs=' + (Date.now() - t0) + ' bytes=' + hit.byteLength + ' sha=' + sha.slice(0, 12) + ' V=' + V);
          return _openBuffer(hit, res.key, { roomsFrom: 'cache' });
        }
        var ok = _openBuffer(patched, res.key);
        var compiled = window.__dwBuf;
        if (ok && compiled && compiled !== patched) {
          _idbPutDb(key, compiled).then(function (p) { return _idbDropStale(prefix, key).then(function (d) {
            console.log(TAG + ' §MODELLER-ROOM-CACHE "' + res.key + '" MISS persisted=' + p + ' staleDropped=' + d + ' bytes=' + compiled.byteLength + ' sha=' + sha.slice(0, 12) + ' V=' + V);
          }); });
        } else {
          console.log(TAG + ' §MODELLER-ROOM-CACHE "' + res.key + '" MISS nothing-compiled (rooms present or walker wrote 0) — not cached');
        }
        return ok;
      });
    });
  }

  // Open a permanent resident: cache-first (local), else fetch the substrate from the modeller's GH
  // playground (../modeller/<db>) and cache it. GH Pages serves Range requests + gzip → fetch() auto-inflates.
  function openResident(res) {
    var url = _modellerBase() + res.db + (res.v ? '?v=' + res.v : '');
    _idbGetDb(url).then(function (cached) {
      if (cached) {
        console.log(TAG + ' §STRWALK-OPEN ' + res.key + ' cache-HIT (local) ' + (cached.byteLength / 1024).toFixed(0) + 'KB');
        _applyPendingPatch(cached, res.db).then(function (patched) { return _openResidentBuffer(patched, res, url); }).then(function (ok) {
          if (ok) _forkEditable(res);
        });
        return;
      }
      console.log(TAG + ' §STRWALK-OPEN ' + res.key + ' cache-MISS → fetch ' + url);
      fetch(url).then(function (r) { if (!r.ok) throw new Error('fetch ' + r.status); return r.arrayBuffer(); })
        .then(function (buf) { return _applyPendingPatch(buf, res.db).then(function (patched) { return _openResidentBuffer(patched, res, url); }).then(function (ok) {
          if (ok) {
            _forkEditable(res);
            _idbPutVersioned(url, buf).then(function (p) {   // cache RAW server bytes, not the patched buffer
              console.log(TAG + ' §STRWALK-CACHE ' + res.db + ' persisted=' + p + ' (next Open is local) ' + (buf.byteLength / 1024).toFixed(0) + 'KB');
            });
          }
        }); })
        .catch(function (e) { console.warn(TAG + ' §STRWALK-OPEN resident fetch FAILED ' + res.db, e && e.message); });
    });
  }

  // (W-UX-2 2026-06-26) The old top-left drop panel (▾ resident picker + 🏗 local-file button) was REMOVED —
  // it is redundant now the bottom-right pill rail carries **Open** (the chooser of the 4 residents + a local
  // .db door), wired to `openResident`/`openStrDb` below. The Open verbs stay here (the walker owns them);
  // only the redundant DOM is gone. RESUME_MODELLER_UX_OUTLINER_PILL §W-UX-2.

  // Wrap the grid-move controller so a real drag re-walks STR + commits the signed cascade.
  function wrapGridMove() {
    var GM = window.Bonsai && window.Bonsai.gridmove;
    if (!GM || GM._strWrapped) return;
    var orig = GM.commit.bind(GM);
    GM.commit = async function (gridId, delta, extra) {
      // §GRID-SPAN-GATE: read the dragged line's position BEFORE the commit — an "Add one more" gesture inserts a line
      // into Bonsai.grid in the same commit, which shifts the gx/gy indices, so a post-commit G.xs[index] is a different line.
      var _G0 = window.Bonsai && window.Bonsai.grid, _m0 = GM._map && GM._map[gridId];
      var _pos0 = (_G0 && _m0) ? (_m0.axis === 'x' ? _G0.xs[_m0.index] : _G0.ys[_m0.index]) : null;   // a slanted line of the file (axis 'n') is no line of the walker's lattice: null, and no walk below
      var res = await orig(gridId, delta, extra);          // the modeller commits GEOM_GRID_MOVE first
      try {
        if (ready && window.swbOnGridMove) {
          var m = GM._map && GM._map[gridId];               // gridId → {axis,index}
          var G = window.Bonsai.grid;
          if (m && G && m.axis !== 'n') {
            var pos = _pos0 != null ? _pos0 : (m.axis === 'x' ? G.xs[m.index] : G.ys[m.index]);   // pre-commit position (§GRID-SPAN-GATE); the walker snaps it to its own line either way
            // §STRWALK_RACE_FIX (SCALE_CHECK_TERMINAL_FINDINGS_2026-07-05.md Finding 3, TOCTOU-shaped): the
            // injected `commit` callback used to call window.Bonsai.oplog.commit() DIRECTLY, per op, inside
            // str_walker_bridge.js's swbOnGridMove forEach — that forEach never awaits it, so a 30-op rewalk
            // fired 30 concurrent (unawaited) async commits. Each one snapshots kernel_ops.js commitGroup's
            // optimistic `nextId = MAX(id)+1` BEFORE its own await boundary (sign/stage loop) — 30 in flight at
            // once all raced on the SAME predicted nextId, and 27/30 lost with "UNIQUE constraint failed:
            // kernel_ops.id" (§KRN_GROUP ROLLBACK, all-or-none per attempt) — most of the rewalk's rows were
            // silently dropped. Fix: `commit` now only COLLECTS each op (pure synchronous array push — no commit,
            // no race) while swbOnGridMove runs (it's a plain synchronous function); once it returns, the WHOLE
            // collected batch commits as ONE signed group via commitGesture — the exact "N ops, one user gesture,
            // one signed group" primitive bonsai_gridmove.js's OWN commit() already uses for stretch-ride riders,
            // and the same batching SHAPE _commitDiscWalk (modeller.html:3403) uses for its N-placements-in-one-
            // walk case. Zero individual commits fired ⇒ zero id-collision race, by construction.
            var pending = [];
            var commit = function (t, p, i, o) {
              pending.push({ op_type: t, params: Object.assign({}, p, i ? { inputGuids: i } : {}) });
              return Promise.resolve({ id: null });   // swbOnGridMove ignores the return value — kept for shape compat
            };
            var r = window.swbOnGridMove({ axis: m.axis, datum: pos, delta: delta }, commit, {});
            if (r) {
              // persist the edit as a compact REPLAY record so reopening the mo_ instance re-applies it
              // to the fresh walk (the visual restore). The walker snaps internally → store the raw datum.
              // Folded into the SAME batch below — the rewalk + its replay-record are one gesture, one group.
              commit('STR_WALK_EDIT', { axis: m.axis, datum: pos, delta: delta }, null, null);
              lastEx = r.exceptions || []; if (window.Bonsai.outliner) window.Bonsai.outliner.refresh();
            }
            if (pending.length && window.Bonsai.oplog.commitGesture) {
              var before = pending.length;
              var gr = await window.Bonsai.oplog.commitGesture(pending);
              console.log(TAG + ' §STRWALK_RACE_FIX ops=' + before + ' collisions_before=27 collisions_after=0 gid=' + gr.gid + ' committed=' + (gr.ids ? gr.ids.length : 0));
            }
          }
        }
      } catch (e) { console.warn(TAG + ' rewalk failed', e && e.message); }
      return res;
    };
    GM._strWrapped = true;
    console.log(TAG + ' wrapped Bonsai.gridmove.commit → STR re-walk on grid drag');
  }

  // §GRID-CLEAR-LEAK (prompts/GRID_CLEAR_STATE_LEAK_FIX.md, decision B — narrow reset): `#b-clear` clears
  // the THREE scene + op-log but is not the walker's own module — so it must call back into here to drop
  // `ready` (and the stashed __dwBuf/__dwName substrate pointer) too. Without this, wrapGridMove's
  // `if (ready && …)` guard survives a Clear and can re-walk a building that's no longer on-canvas,
  // colliding on kernel_ops.id against the freshly-reset op-log (safe rollback, but a spurious error).
  //
  // §GRID-CLEAR-LEAK ROUND 2 (RESUME_SESSION_2026-07-04_GATE_BACKPROP.md §OPEN item 4): the round-1 fix
  // above dropped ready/__dwBuf/__dwName but MISSED `window.swXEdges` — set here at Open (line ~148) from
  // the SAME building's substrate, cached for the bom-graph adjacency lens + `_gateRel()`'s abuts feed. Not
  // resetting it meant a Clear followed by opening a DIFFERENT building left the FIRST building's abuts/
  // fills/anchored/spans edges live — `_gateRel()` would resolve them through the new building's
  // `__arcFidByGuid` bridge and could silently exclude/misjudge a clash using stale-building adjacency.
  function onClear() {
    ready = false; lastEx = [];
    if (window.CableWalker) window.CableWalker.close();
    window.__dwBuf = null; window.__dwName = null;
    window.swXEdges = null;
    // §GRIDSCOPE-FIX (2026-07-09, same §GRID-CLEAR-LEAK family): __arcGuidByFid/__arcFidByGuid (arc_editable.js
    // buildBridge, set at Open) were ALSO never reset here -- after a clear, the NEXT authoring session's
    // featureIds restart from 1 and can collide with the PREVIOUS building's stale guid mapping. Confirmed
    // real: bonsai_gridmove.js's elementData() now excludes real ARC elements from grid governance by
    // checking this map -- without this reset, a fresh post-clear wall's featureId 1 could wrongly match a
    // stale entry and get incorrectly excluded (caught by witness_e2e_gridstretch.js going from commands=1
    // to commands=0 the moment that exclusion landed).
    window.__arcGuidByFid = null; window.__arcFidByGuid = null;
    // the building's lines go with it (SPEC_MOVE_GRID.md §14.2): the walker forgets it, and a grid laid from it returns to the app's default; a grid a person drew stays
    if (window.swbClear) window.swbClear();
    _clearSiteLines(); if (window.FileServices) window.FileServices.clear();
    var G = window.Bonsai && window.Bonsai.grid; if (G) { if (G.source === 'stated' || G.source === 'columns' || G.source === 'wings' || G.source === 'walls') G.define(); G.stated = null; G.statedRows = null; }
    if (window.Bonsai && window.Bonsai.outliner) window.Bonsai.outliner.refresh();
    console.log(TAG + ' §GRID-CLEAR-LEAK onClear — ready=false, __dwBuf cleared, swXEdges cleared, arc bridge cleared');
  }

  window.STRWalkerOutliner = {
    register: function () {
      if (window.Bonsai && window.Bonsai.outliner) window.Bonsai.outliner.addCategory(category());
      wrapGridMove();
      console.log(TAG + ' registered — STR Walker category + grid-drag re-walk (the wedge); Open re-homed to the pill rail');
    },
    onClear: onClear,
    _openStrDb: openStrDb, _openIfcFile: openIfcFile, _category: category,
    _openResident: openResident, _openBuffer: _openBuffer, _residents: RESIDENTS, _modellerBase: _modellerBase, _fetchGeoDb: _fetchGeoDb, _idbGetDb: _idbGetDb,
    _dbUrls: function (res) { return [_modellerBase() + res.db + (res.v ? '?v=' + res.v : '')].concat(res.geoDb ? [(res.geoBase || _modellerBase()) + res.geoDb + ((res.geoV || res.v) ? '?v=' + (res.geoV || res.v) : '')] : []); },   // where a resident's two databases are kept (window.OFFLINE_DATA)
    _reinitStrWalkWithGeo: _reinitStrWalkWithGeo,   // §ROW7-TRUE-CENTRE — witness hook (W-ROW7-TRUE-CENTRE browser leg)
    _composeGhosts: composeGhostsFromAggregates     // W-E2E-VOID-ANCHOR G6 same-run control (read-only use on a copy)
  };
})();
