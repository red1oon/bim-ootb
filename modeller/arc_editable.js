// arc_editable.js — §ARC-1 (RESUME_ARC_EDITABLE_SUBSTRATE.md): seed the REAL ARC building as gizmo-EDITABLE,
// guid-carrying signed GEOM_INSERT op-rows. This is the substrate the Phase-2 SDG forward-fold cascade rests on:
// before this, the modeller's editable scene was synthetic-only (user inserts/sketches) — real walls/doors existed
// only as walker DATA + overlay markers, so "drag wall → door rides" had no wall to grab.
//
// NON-INVENT: every element's box is its MEASURED bbox at its MEASURED centre (element_transforms); nothing is
// fabricated. The box lands its WORLD CENTRE exactly on center_xyz (place() ground-seat math, rotation-invariant).
// Each seed op carries output_guid = the real IFC guid → the featureId↔guid bridge (kernel_ops.output_guid,
// persisted + replay-stable) that the cascade slice uses to look up swXEdges neighbours by guid.
//
// Dual-export (window + node) like cross_edges.js, so the value witness (W-ARC-EDITABLE) runs pure-node.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./real_geometry.js'));
  else root.ArcEditable = factory(root.RealGeometry);
})(typeof window !== 'undefined' ? window : this, function (RealGeometry) {
  'use strict';
  var TAG = '§ARC';

  // ARC palette by ifc_class — COSMETIC ONLY (colour never touches geometry/position; non-invent geometry holds).
  var PALETTE = {
    IfcWall: 0xb9c4cf, IfcWallStandardCase: 0xb9c4cf, IfcSlab: 0x9aa6b0, IfcRoof: 0x8a94a0,
    IfcDoor: 0xc8a06a, IfcWindow: 0x7fb0c8, IfcCovering: 0xcdd6dd, IfcOpeningElement: 0xff8c42,
    IfcFurniture: 0xa9b8a0, IfcStair: 0x9aa6b0, IfcRailing: 0x9aa6b0, IfcColumn: 0x8f9aa6, IfcBeam: 0x8f9aa6
  };
  // §COLOR-PARITY (SPEC_COLOR_PARITY.md): the element's REAL IFC colour when elements_meta.material_rgba carries one —
  // the Viewer's rule (streaming.js §S265c "Trust IFC data": rgba present → its r,g,b; NULL → class fallback). Both apps run
  // with THREE.ColorManagement disabled, so the packed hex equals the Viewer's new THREE.Color(r,g,b). PALETTE = fallback.
  function realRgb(rgba) {                  // packed hex of an authored "r,g,b[,a]" (0–1 floats), else null
    if (!rgba || rgba.indexOf(',') < 0) return null;
    var p = rgba.split(',').map(Number);
    if (p.length < 3 || !p.slice(0, 3).every(function (c) { return isFinite(c) && c >= 0 && c <= 1; })) return null;
    return (Math.round(p[0] * 255) << 16) | (Math.round(p[1] * 255) << 8) | Math.round(p[2] * 255);
  }
  function colorFor(cls, rgba) {
    var real = realRgb(rgba);
    return real != null ? real : (PALETTE[cls] != null ? PALETTE[cls] : 0xb9c4cf);
  }

  // §MAT-PARITY (MODELLER_RENDER_MATERIAL_PARITY.md Task 1): elements_meta.material_rgba is the SAME real
  // per-element "r,g,b,a" string viewer/streaming.js reads (A._getMaterial(el.rgba, ...) at ~L739/865/963) —
  // the alpha channel is real IFC-authored transparency (e.g. Duplex's 22 IfcWindow rows carry alpha=0.100,
  // confirmed via sqlite3 on buildings/Duplex_extracted.db). Colour here stays the PALETTE (cosmetic, per
  // colorFor above, unchanged) — this ONLY recovers alpha, mirroring the Viewer's own opacity gate
  // (streaming.js: `if (parts.length >= 4 && parts[3] < 1.0) a = parts[3]`). Malformed/absent → undefined
  // (opaque, today's unchanged behaviour).
  function alphaFor(rgba) {
    if (!rgba || rgba.indexOf(',') < 0) return undefined;
    var parts = rgba.split(',').map(Number);
    return (parts.length >= 4 && parts[3] < 1.0) ? parts[3] : undefined;
  }

  // discipline='ARC' is the canonical filter (VISION-LOCK: ARC = sole edited substrate). When the discipline
  // column is absent/empty, fall back to an ARC-ish class set (LOGGED at the call site — measure-don't-whitelist
  // caveat: this is a discipline-recovery fallback, not a geometry whitelist).
  var ARC_CLASSES = ['IfcWall', 'IfcWallStandardCase', 'IfcDoor', 'IfcWindow', 'IfcSlab', 'IfcRoof',
    'IfcCovering', 'IfcColumn', 'IfcBeam', 'IfcStair', 'IfcRailing', 'IfcFurniture', 'IfcOpeningElement'];

  function _hasDiscipline(db) {
    try { var r = db.exec("SELECT COUNT(*) FROM elements_meta WHERE discipline='ARC'"); return !!(r.length && r[0].values[0][0] > 0); }
    catch (e) { return false; }
  }
  function _hasTable(db, name) {
    try { return db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + name + "'").length > 0; } catch (e) { return false; }
  }
  // §SLIDE-SEED (RESUME_MODELLER_LOD400_REAL_GEOMETRY.md §SLIDE-REAL-WALLS Phase B): the self-heal patch tables written by
  // bim-compiler scripts/gen_slide_host_patch.py — slide_hosts = a host wall's UNCUT body (IfcRelVoidsElement subtraction
  // disabled at tessellation) in the shipped mesh's own local frame, slide_openings = each authored opening's own solid as a
  // WORLD box (the GEOM_CUT void). Absent on every building without the patch → {} and the seed is byte-identical to before.
  // The uncut blob is recentred by the SAME RealGeometry.recenter resolveHashes uses, so the fold's §ARC-ANCHOR contract holds.
  function _slideTables(db) {
    var out = { hosts: {}, openings: [] };
    if (!_hasTable(db, 'slide_hosts') || !_hasTable(db, 'slide_openings')) return out;
    var recenter = RealGeometry && RealGeometry.recenter;
    if (!recenter) return out;
    try {
      var r = db.exec('SELECT host_guid, geometry_hash, vertices, faces FROM slide_hosts');
      if (r.length) r[0].values.forEach(function (v) {
        var vb = v[2], fb = v[3]; if (!vb || !fb || !vb.byteLength || !fb.byteLength) return;
        var raw = new Float32Array(vb.buffer, vb.byteOffset, Math.floor(vb.byteLength / 4));
        var faces = new Uint32Array(fb.buffer, fb.byteOffset, Math.floor(fb.byteLength / 4));
        var rc = recenter(raw);
        out.hosts[v[0]] = { hash: v[1], positions: rc.positions, faces: faces, bbox: rc.bbox, anchorOffset: rc.anchorOffset };
      });
      // §SLIDE-SEED-LAYERS (SPEC_DAGEVU_SLIDE.md §7, generator rule M6): a multi-layer host's uncut blob is its envelope sliced
      // into the SAME slabs as its shipped layered mesh; slide_host_layers is their (face_start, face_count) index, keyed like
      // component_geometry_layers. Absent ⇒ no ranges (SampleHouse: plain hosts) — the guard in buildSeedOps decides.
      if (_hasTable(db, 'slide_host_layers')) {
        var byHash = {};
        Object.keys(out.hosts).forEach(function (g) { byHash[out.hosts[g].hash] = out.hosts[g]; });
        var lr = db.exec('SELECT geometry_hash, face_start, face_count FROM slide_host_layers WHERE face_count > 0 ORDER BY geometry_hash, layer_seq');
        if (lr.length) lr[0].values.forEach(function (v) { var h = byHash[v[0]]; if (h) (h.layers || (h.layers = [])).push({ start: v[1], count: v[2] }); });
      }
      var o = db.exec('SELECT opening_guid, host_guid, filling_guid, x0, y0, z0, x1, y1, z1 FROM slide_openings');
      if (o.length) o[0].values.forEach(function (v) { out.openings.push({ opening: v[0], host: v[1], filling: v[2], c1: [v[3], v[4], v[5]], c2: [v[6], v[7], v[8]] }); });
    } catch (e) { _log(TAG + ' §SLIDE-SEED tables unreadable — ' + (e && e.message)); return { hosts: {}, openings: [] }; }
    return out;
  }

  // §LOD400-STALL fix (Bug 1 root cause): some elements_meta schemas (e.g. Terminal_meta.db, built by a
  // different extraction path than *_extracted.db) have NO `id` column — guid is the sole PRIMARY KEY. The
  // seed query used to hardcode `ORDER BY m.id`, which THREW for that schema (sql.js "no such column: m.id"),
  // caught by the caller's .catch() → the WHOLE seed silently committed ZERO ops, forever (Terminal never
  // loaded any geometry, not "slowly" — not at all). Detect column presence at runtime (same PRAGMA pattern
  // as any schema probe) and order by `id` when present — UNCHANGED for Duplex/SampleCastle/SampleHouse (their
  // committed op order/ids stay byte-identical, replay-stable) — else fall back to `guid` (also a stable total
  // order; the featureId↔guid bridge below is guid-keyed, not order-dependent, so this fallback is non-invent).
  function _hasIdColumn(db) {
    try {
      var r = db.exec("PRAGMA table_info(elements_meta)");
      if (!r.length) return false;
      return r[0].values.some(function (v) { return v[1] === 'id'; });
    } catch (e) { return false; }
  }

  // §ANCHOR (RESUME_MODELLER_LOD400_REAL_GEOMETRY.md §START HERE OPEN 1, ✅ APPROVED — USER 2026-07-30 —
  // Witness: W-E2E-VOID-ANCHOR): does elements_meta carry the `is_anchor` column (void-consumed hosts
  // persisted by the extractor / the self-heal patch)? Runtime schema detection, same PRAGMA pattern as
  // _hasIdColumn above — every resident WITHOUT the column takes ZERO new code paths (hasAnchor=false ⇒
  // the seed query and loop are byte-identical to before this change).
  function _hasAnchorColumn(db) {
    try {
      var r = db.exec("PRAGMA table_info(elements_meta)");
      if (!r.length) return false;
      return r[0].values.some(function (v) { return v[1] === 'is_anchor'; });
    } catch (e) { return false; }
  }

  // §LAYER-GATE — the Modeller half of §LOD400-ENVELOPE-GATE (bim-compiler
  // RESUME_MODELLER_LOD400_REAL_GEOMETRY.md §LOD400-ENVELOPE, user directive 2026-07-29: "the NO
  // FALLBACK rule must never be broken.. simple throws exception and hard fail"). An element whose
  // source authored N material layers but whose resolved mesh is one undifferentiated envelope solid
  // is a FALLBACK presented as real geometry — it must be REFUSED (skip + console.error), never
  // rendered. Runtime schema detection, same pattern as _hasIdColumn/_hasAnchorColumn: the gate only
  // ARMS when the resident's ARC db actually carries `rel_material_layer_set` rows (shipped by the
  // patches/<db>.sql self-heal loader — Duplex today) — every other resident (incl. SampleCastle,
  // whose layer tables are deliberately NOT shipping while its `sporenkap` refusal stands) takes
  // ZERO new code paths. The per-layer geometry truth lives in the geo store's
  // `component_geometry_layers` index (rebuilt *_geo.db, scripts/gen_layered_geo_db.py).
  // §LAYER-SOLID-SEED (CUT_GATE_CSG_SPEC.md §THE CALL): gate.layerRanges carries the ACTUAL
  // (face_start,face_count) triangle range per layer, keyed by geometry_hash — this is what lets the
  // cut-seed path build one REAL OCCT solid per authored layer (buildTriFace+sewAndSolidify) instead of
  // an idealized box. Additive to the existing armed/multiLayer/layeredHashes fields above — every
  // pre-existing consumer of this gate (the envelope-refuse check) is untouched.
  function _layerGate(db, geoDb) {
    var gate = { armed: false, multiLayer: {}, layeredHashes: {}, layerRanges: {}, nMulti: 0, nHashes: 0 };
    try {
      if (!db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='rel_material_layer_set'").length) return gate;
      var r = db.exec("SELECT element_guid, layer_count, layer_set_name FROM rel_material_layer_set WHERE layer_count > 1");
      if (r.length) r[0].values.forEach(function (v) { gate.multiLayer[v[0]] = { n: v[1], set: v[2] }; gate.nMulti++; });
      if (geoDb.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='component_geometry_layers'").length) {
        var lr = geoDb.exec("SELECT DISTINCT geometry_hash FROM component_geometry_layers");
        if (lr.length) lr[0].values.forEach(function (v) { gate.layeredHashes[v[0]] = true; gate.nHashes++; });
        var lrr = geoDb.exec("SELECT geometry_hash, layer_seq, face_start, face_count FROM component_geometry_layers " +
          "WHERE face_count > 0 ORDER BY geometry_hash, layer_seq");
        if (lrr.length) lrr[0].values.forEach(function (v) {
          var hash = v[0], start = v[2], count = v[3];
          (gate.layerRanges[hash] || (gate.layerRanges[hash] = [])).push({ start: start, count: count });
        });
      }
      gate.armed = gate.nMulti > 0;
    } catch (e) {
      // a failed probe is an infra fault, not evidence about the geometry — stay disarmed but say so
      // LOUDLY (console.error, not warn: warn is hidden by DevTools' default filter — §GEO-SERVED lesson)
      console.error(TAG + ' §LAYER-GATE probe failed — gate DISARMED for this seed: ' + (e && e.message));
      gate.armed = false;
    }
    return gate;
  }

  // ── §LOD-300 CATALOG MIRROR (Bug-2 "illegal LOD200 geometry" — honest PARTIAL fix, user-approved scope). This
  // mirrors ONLY hash+ifc_class+bbox (NOT the mesh v/f blobs — no invention/duplication of geometry data) for the
  // exactly-3 REAL-mesh items in bonsai_library.js's CATALOG (Column/Beam/Door). MUST stay byte-identical to that
  // CATALOG's hash+bbox — if bonsai_library.js's CATALOG ever changes, update this mirror too (a drift here only
  // silently STOPS matching, it can never render a wrong mesh: foldInsert always re-resolves the real mesh from the
  // REAL catalog by hash at fold time; this mirror only decides WHICH hash, if any, to stamp on a seed op).
  // Kept local (not imported) so this module stays a pure DB-reader, dual-exportable to node with no browser deps
  // (fetch/document/atob) — see bonsai_library.js CATALOG for the source of truth.
  var LOD300_CATALOG = [
    { hash: '3e6348624e89b507', ifc_class: 'IfcColumn', bbox: [-0.225, 0.225, -0.4, 0.4, -2.0, 2.0] },
    { hash: '9cbb780e8801984f', ifc_class: 'IfcBeam', bbox: [-2.75, 2.75, -0.15, 0.15, -0.3, 0.3] },
    { hash: 'ed1eee29900658a8', ifc_class: 'IfcDoor', bbox: [-0.89, 0.89, -0.075, 0.075, -1.05, 1.05] }
  ];
  // 5% relative-L1 tolerance on SORTED (w,d,h) dims — data-driven, not invented: measured across
  // Duplex/SampleHouse/SampleCastle_extracted.db (2026-07-01), the ONE genuine structural match (SampleHouse
  // IfcDoor guid 3cUkl32yn9qRSPvBJVyWYp, dims 1.86×0.199×2.11 vs catalog Door 1.78×0.15×2.1) sits at reldist=0.034;
  // every other candidate across all 3 buildings/3 classes is ≥0.074 (SampleCastle IfcBeam) — a clean >2× gap, so
  // 0.05 cleanly separates the one real match from the nearest false positive without hand-tuning to a single case.
  var LOD300_TOL = 0.05;
  function _sorted3(a, b, c) { return [a, b, c].sort(function (x, y) { return x - y; }); }
  // best (lowest-reldist) LOD-300 catalog match for an ifc_class + measured (bx,by,bz), or null if none within tol.
  // Orientation-agnostic (sorted dims): a real element's local w/d/h axes need not align with the catalog's.
  function _matchLod300(cls, bx, by, bz) {
    var dims = _sorted3(bx, by, bz), best = null;
    for (var i = 0; i < LOD300_CATALOG.length; i++) {
      var c = LOD300_CATALOG[i]; if (c.ifc_class !== cls) continue;
      var cb = c.bbox, cd = _sorted3(cb[1] - cb[0], cb[3] - cb[2], cb[5] - cb[4]);
      var dist = Math.abs(dims[0] - cd[0]) + Math.abs(dims[1] - cd[1]) + Math.abs(dims[2] - cd[2]);
      var rel = dist / (cd[0] + cd[1] + cd[2]);
      if (rel <= LOD300_TOL && (!best || rel < best.rel)) best = { hash: c.hash, rel: rel, catBbox: cb };
    }
    return best;
  }

  // §AGG-PARTS-DRAWN (MODELLER_MASTER §M-2, 2026-11-02; MEASURE ONLY, changes no op). A composed aggregate parent (IfcRoof / IfcStair / IfcCurtainWall ... : no mesh of its own,
  // element_transforms.transform_source='composed_aggregate', §NOGEO_COMPOSE) is NOT drawn (decided: its LOD400 geometry IS its parts). For each such parent: how many of its
  // IfcRelAggregates parts are in the seed's ops (drawn), and the undrawn ones by class / discipline / reason. A part that is itself a composed parent counts as 'parent'.
  function _aggregatePartsDrawn(db, ops, skipped, building) {
    try {
      var has = function (t) { var r = db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + t + "'"); return r.length > 0; };
      if (!has('rel_aggregates')) { _log(TAG + ' §AGG-PARTS-DRAWN building=' + building + ' parents=0 (no rel_aggregates table)'); return { parents: 0 }; }
      var cols = db.exec("PRAGMA table_info(element_transforms)"); var hasSrc = cols.length && cols[0].values.some(function (c) { return c[1] === 'transform_source'; });
      // a composed parent = an elements_meta row that is the parent of a rel_aggregates pair and has NO real mesh-bearing transform: either marked transform_source='composed_aggregate'
      // (the open's in-memory compose) or, on the seed's own re-opened copy of the buffer, simply no element_transforms row. Spatial containers (Site / Building / Storey / Project) are excluded.
      var comp = {}; if (hasSrc) { var cr = db.exec("SELECT guid FROM element_transforms WHERE transform_source='composed_aggregate'"); if (cr.length) cr[0].values.forEach(function (v) { comp[v[0]] = 1; }); }
      var noXf = db.exec("SELECT m.guid FROM elements_meta m LEFT JOIN element_transforms t ON t.guid = m.guid WHERE t.guid IS NULL AND m.ifc_class NOT IN ('IfcSite','IfcBuilding','IfcBuildingStorey','IfcProject')");
      if (noXf.length) noXf[0].values.forEach(function (v) { comp[v[0]] = 1; });
      var meta = {}; var mr = db.exec("SELECT guid, ifc_class, discipline FROM elements_meta"); if (mr.length) mr[0].values.forEach(function (v) { meta[v[0]] = { c: v[1], d: v[2] }; });
      var seeded = {}; ops.forEach(function (o) { if (!(o.params && o.params.anchorOnly)) seeded[o.outputGuid] = 1; });
      var skipWhy = {}; skipped.forEach(function (k) { skipWhy[k.guid] = k.reason; });
      var kids = {}; var ar = db.exec("SELECT parent_guid, child_guid FROM rel_aggregates"); if (ar.length) ar[0].values.forEach(function (v) { if (comp[v[0]]) (kids[v[0]] = kids[v[0]] || []).push(v[1]); });
      var tot = { parents: 0, parts: 0, drawn: 0, undrawn: 0 }, undrawnBy = {}, lines = [];
      Object.keys(kids).forEach(function (pg) {
        var ks = kids[pg], dr = 0, und = {}; tot.parents++;
        ks.forEach(function (g) {
          tot.parts++; var m = meta[g] || { c: '?', d: '?' };
          if (seeded[g]) { dr++; tot.drawn++; return; }
          var why = comp[g] ? 'composed-parent' : (skipWhy[g] || (m.d !== 'ARC' ? 'discipline-not-ARC' : 'not-seeded'));
          var key = m.c + '/' + m.d + '/' + why; und[key] = (und[key] || 0) + 1; undrawnBy[key] = (undrawnBy[key] || 0) + 1; tot.undrawn++;
        });
        lines.push('parent ' + (meta[pg] ? meta[pg].c : '?') + ' ' + pg + ' parts=' + ks.length + ' drawn=' + dr + ' undrawn=' + (ks.length - dr) + ' ' + JSON.stringify(und));
      });
      _log(TAG + ' §AGG-PARTS-DRAWN building=' + building + ' composedParents=' + tot.parents + ' parts=' + tot.parts + ' drawn=' + tot.drawn + ' undrawn=' + tot.undrawn + ' undrawnBy(class/discipline/reason)=' + JSON.stringify(undrawnBy));
      lines.forEach(function (l) { _log(TAG + ' §AGG-PARTS-DRAWN ' + l); });
      return tot;
    } catch (e) { _log(TAG + ' §AGG-PARTS-DRAWN failed ' + (e && e.message)); return { parents: 0 }; }
  }

  // buildSeedOps(db) — PURE read of a sql.js *_extracted.db → {ops, skipped, discipline}. Each op is the exact
  // GEOM_INSERT shape foldInsert consumes for a raw-bbox (hash-less) insert.
  //
  // §REAL-GEOM (2026-07-02, "no silent box fallback" — user directive): the building's OWN per-element mesh
  // (component_geometries/base_geometries, keyed by element_instances.geometry_hash — see real_geometry.js)
  // is resolved HERE, once per db, and stamped onto each op as a SEPARATE, ADDITIVE field `params.realGeomHash`
  // — deliberately NOT reusing `params.hash`/`matched`/`unmatched` (the pre-existing LOD300_CATALOG generic-
  // component match, Bug-2's "honest partial fix"). Kept orthogonal so:
  //   (a) LOD300_CATALOG's own matched/unmatched bookkeeping (W-ARC-EDITABLE A9) is untouched byte-for-byte;
  //   (b) a caller that never registers real geometry (any pure-node witness, incl. this file's own) folds
  //       EXACTLY as before — foldInsert only consults `_geom[realGeomHash]` if something registered it there
  //       (bonsai_library.js registerRealGeometry, wired browser-side by str_walker_outliner.js), so old
  //       node-side witnesses are provably unaffected by this addition.
  // HARD-FAIL (no silent box): only fires when THIS db actually carries a geometry substrate (geomTable != null)
  // — i.e. only for a genuinely broken per-element link, never for a resident/fixture that has no geometry
  // tables at all (e.g. Terminal_meta.db's ARC-seed buffer, whose geometry lives in a SEPARATE Terminal_geo.db
  // file — passed in as geoDb since §GEO-SPLIT). §GEO-SERVED-DEGRADED (2026-09-27): with NO substrate at all, every
  // element is now REFUSED (never seeded as its raw bbox) — see the else-branch in buildSeedOps. Measured 2026-07-02: SampleCastle_ARC/SampleHouse/SampleCastle/Duplex extracted.db all have
  // 0 unresolved hashes — this path is a safety net, not the common case.
  // geoDb (optional) — a SEPARATE sql.js Database that carries component_geometries/base_geometries when the
  // building's mesh substrate lives in its own file (§GEO-SPLIT, Terminal_geo.db vs Terminal_meta.db). Defaults
  // to `db` — every existing single-file call site (SampleHouse/Duplex/SampleCastle/SampleCastle-ARC, every
  // pure-node witness) is byte-identical, unchanged.
  // opts (OPTIONAL, §GEOMAP-WIRE audit channel — bim-compiler RESUME_IFC_BOM_GEOMAPPING.md §WIRE-SPEC):
  //   opts.classify = { validate(cls, dims3) } — injected geomap validator (GeomapBridge.gmValidate curried
  //   with the building key). AUDIT-FIRST: this NEVER touches op params/order/count — witness W-GEOMAP-WIRE W1
  //   proves ops byte-identical with/without it. Results land in the returned `geomap` block + §GEOMAP-VALIDATE
  //   logs only. Absent (every pre-existing caller + pure-node witnesses) ⇒ zero new code paths run.
  // §RVT-REFUSE-STANDIN (bim-ootb prompts/RVT_LANE.md): the elements of a .rvt-opened model whose reader body is a box standing in for a
  // saved mesh the file HOLDS but the reader could not read. The rule is ONE (viewer/standin_box.js StandinBox.refusedFromPsets, loaded by
  // both apps); this reads the rows from element_pset_native. No table / no rows (any IFC-only building) -> null: zero new code paths.
  function _readerRefusedMap(db) {
    var rows;
    try { var q = db.exec("SELECT guid, name, value FROM element_pset_native WHERE pset = 'RvtElementRecordGeometry' AND name IN ('BodySource','SavedMeshRefusal')"); rows = q.length ? q[0].values : []; }
    catch (e) { return null; }
    if (!rows.length) return null;
    var SB = (typeof window !== 'undefined' && window.StandinBox) || (typeof globalThis !== 'undefined' && globalThis.StandinBox);
    if (!SB || !SB.refusedFromPsets) { console.error(TAG + ' §RVT-REFUSE-STANDIN gate=missing (viewer/standin_box.js not loaded) rows=' + rows.length + ' — reader boxes cannot be judged'); return null; }
    return SB.refusedFromPsets(rows);
  }
  function buildSeedOps(db, geoDb, opts) {
    opts = opts || {};
    var gm = opts.classify && typeof opts.classify.validate === 'function' ? opts.classify : null;
    var gmAudit = gm ? { checked: 0, flagged: [], noBand: 0 } : null;
    var GM_FLAG_LOG_CAP = 20; // Terminal-scale seeds: log the first N flags individually, summarize the rest
    var hasDisc = _hasDiscipline(db);
    var where = hasDisc ? "m.discipline='ARC'"
      : '(' + ARC_CLASSES.map(function (c) { return "m.ifc_class='" + c + "'"; }).join(' OR ') + ')';
    // §M3B-REST (MODELLER_MASTER §RESUME 2026-11-02 "M-3(b) SPEC"): opts.rest = the COMPLEMENT of the ARC seed, with the SAME resolve/refuse rules per row — the authored non-ARC bodies
    // (STR members/footings, ACMV fans, any discipline). ONE owner of "which rows are ARC" (this `where`); Export > Viewer database carries these rows through (viewer_db_export.js), they are never seeded into the op-log.
    // §MOD_PARTS_VIEW (prompts/DXF2BIM_MODELLER_LANE.md §S-G2 fix): the seeded set = ARC rows UNION every element_parts CHILD (any discipline) UNION every row stamped
    // transform_source 'generated:*' (add-on parts that are not aggregate children, e.g. connection plates/bolts), MINUS every element_parts PARENT with a child present
    // (its geometry IS its parts, same decision as §NOGEO_COMPOSE and viewer/parts_view.js). A DB without the table / column keeps the SQL byte-identical.
    var _has = function (t) { try { return db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + t + "'").length > 0; } catch (e) { return false; } };
    var hasParts = _has('element_parts');
    var hasGenSrc = (function () { try { var c = db.exec("PRAGMA table_info(element_transforms)"); return c.length > 0 && c[0].values.some(function (x) { return x[1] === 'transform_source'; }); } catch (e) { return false; } })();
    if (hasParts) where = '(' + where + ' OR m.guid IN (SELECT child_guid FROM element_parts WHERE child_guid IS NOT NULL))';
    if (hasGenSrc) where = '(' + where + " OR COALESCE(t.transform_source, '') LIKE 'generated:%')";
    var seedWhere = where;
    var hostSql = hasParts ? "SELECT p.parent_guid FROM element_parts p JOIN elements_meta c ON c.guid = p.child_guid WHERE p.parent_guid IS NOT NULL" : null;   // parents with >= 1 child present
    // §STR-HELD (prompts/SPEC_MOVE_GRID.md §1 — Witness: W-STRUCTURE-HELD): opts.structure = the file's own structure (STR rows the seed above leaves out), seeded as a second group
    var rest = !!opts.rest || !!opts.structure;
    if (opts.structure) where = "m.discipline='STR' AND NOT (" + seedWhere + ')' + (hostSql ? ' AND m.guid NOT IN (' + hostSql + ')' : '');
    else if (rest) where = 'NOT (' + seedWhere + ')'; else if (hostSql) where = seedWhere + ' AND m.guid NOT IN (' + hostSql + ')';
    var hasId = _hasIdColumn(db);
    if (!hasId) _log(TAG + ' §ARC-SEED-SCHEMA elements_meta has no id column — ORDER BY guid fallback (stable, guid-keyed bridge unaffected)');
    // §ANCHOR: select the is_anchor flag when the column exists (else a constant 0 — identical SQL shape,
    // zero behaviour change for every other resident).
    var hasAnchor = _hasAnchorColumn(db);
    var sql = "SELECT m.guid, m.ifc_class, t.center_x, t.center_y, t.center_z, " +
      "t.bbox_x, t.bbox_y, t.bbox_z, t.rotation_x, t.rotation_y, t.rotation_z, m.material_rgba, " +
      (hasAnchor ? "m.is_anchor" : "0") + " FROM elements_meta m " +
      "JOIN element_transforms t ON t.guid = m.guid WHERE " + where + " ORDER BY " + (hasId ? 'm.id' : 'm.guid');
    var r = db.exec(sql), ops = [], skipped = [], matched = 0, unmatched = 0, tilted = 0, colorN = { real: 0, palette: 0 };
    // §B1-ROW3: reuse the Open's index for this same (building, geometry) pair when the caller hands it in.
    var geomIdx = (opts && opts.geoIndex) || (RealGeometry ? RealGeometry.buildGeometryIndex(db, geoDb || db) : { table: null, byGuid: {}, resolved: {} });
    var geomAssets = [], geomSeen = {}, realResolved = 0, hardfail = 0, noSubstrate = 0;
    // §LAYER-GATE: arm only where the ARC db ships multi-layer edges AND a geometry substrate exists
    // (a meta-only seed renders honest raw boxes and already logs that degradation loudly upstream).
    var layerGate = geomIdx.table ? _layerGate(db, geoDb || db) : { armed: false, multiLayer: {}, layeredHashes: {}, nMulti: 0, nHashes: 0 };
    var layerRefused = 0;
    var readerRef = geomIdx.table ? _readerRefusedMap(db) : null, readerRefused = 0, readerByClass = {};   // §RVT-REFUSE-STANDIN
    var anchorOps = [];   // §ANCHOR — collected SEPARATELY, appended AFTER the normal ops (see below)
    var slide = (geomIdx.table && !rest) ? _slideTables(db) : { hosts: {}, openings: [] }, slideSeeded = {}, slideHostN = 0, slideLayerRefused = 0;   // §SLIDE-SEED (ARC walls only)
    if (r.length) r[0].values.forEach(function (v) {
      if (opts.except && opts.except[v[0]] != null) return;   // held already (carryRest)
      var guid = v[0], cls = v[1], cx = v[2], cy = v[3], cz = v[4], bx = v[5], by = v[6], bz = v[7], rx = v[8] || 0, ry = v[9] || 0, rz = v[10] || 0, rgba = v[11], isAnchor = v[12] === 1;
      // §ANCHOR branch — BEFORE every count/audit/hardfail below (the user's binding condition: anchors are
      // excluded from EVERY count, pick, and audit). A void-consumed host has NO element_instances row by
      // design (§GEOM-HARDFAIL untouched — nothing to render), so it must never reach that check either.
      // The op is a real GEOM_INSERT with the host's REAL patch-shipped placement+extent, params.anchorOnly
      // ⇒ bonsai_library.js foldInsert / bonsai_kernel.js build it as an INVISIBLE mesh (userData.anchor).
      // NO hash, NO realGeomHash, NO LOD300 match, NO gmAudit, NO matched/unmatched/tilted contribution.
      if (isAnchor) {
        if (cx == null || cy == null || cz == null || !(bx > 0) || !(by > 0) || !(bz > 0)) {
          _log(TAG + ' §ANCHOR-SKIP guid=' + guid + ' class=' + cls + ' degenerate anchor transform — persisted nothing');
          return;
        }
        var ap = { bbox: [-bx / 2, bx / 2, -by / 2, by / 2, -bz / 2, bz / 2], anchorOnly: true,
          provenance: 'void_anchor', ifc_class: cls };
        // identical placement maths to the normal path (yaw-only vs §ARC-3AXIS) — same frame, same seat
        ap.placement = (rx || ry) ? { x: cx, y: cy, z: cz, rotX: rx, rotY: ry, rotZRad: rz }
                                  : { x: cx, y: cy, z: cz - bz / 2, rot: rz * 180 / Math.PI };
        anchorOps.push({ op_type: 'GEOM_INSERT', params: ap, outputGuid: guid });
        _log(TAG + ' §ANCHOR seed guid=' + guid + ' class=' + cls + ' extent=' + bx.toFixed(3) + 'x' + by.toFixed(3) + 'x' + bz.toFixed(3) + 'm (invisible ride anchor)');
        return;
      }
      // §ARC-YAW-ONLY (code-parity audit vs the Viewer): viewer/streaming.js applies the FULL 3-axis Euler
      // (_euler.set(el.rotX, el.rotZ, -el.rotY)) — every rotation_x/y/z column, straight radians. This ARC-seed
      // path only ever fed rotation_z through place()'s single yaw (cos/sin about Z); rotation_x/rotation_y were
      // read nowhere and silently discarded. ⚠ CORRECTED 2026-09-15 (W-ARC-3AXIS, measured — the claim that
      // stood here, "Duplex/SampleHouse/SampleCastle: 0 non-zero rotation_x/rotation_y rows", was FALSE for
      // SampleCastle): the shipped SampleCastle_ARC.db carries 293 such rows — all of them rotation_y = ±π/2
      // exactly, with rotation_x and rotation_z zero, across IfcCovering 125 · IfcWindow 80 · IfcWall 32 ·
      // IfcDoor 28 · IfcWallStandardCase 21 · IfcRailing 7. So this path is NOT untested on real tilt; it is
      // exercised on 293 real elements every time SampleCastle opens, and 230 of them genuinely need the
      // rotation (their pre-placement mesh extent differs from their authored world AABB). W-ARC-3AXIS
      // asserts 0 dropped and goes RED at exactly 230 if place()'s 3-axis branch is neutered.
      // Make it an AUDITED, non-invented fact:
      // count + log any element this seed CANNOT represent, instead of pretending yaw-only is the whole story.
      if (rx || ry) tilted++;
      // honest-refuse: never fabricate a box for a NULL/degenerate-bbox element (skipped + logged, excluded from count)
      if (cx == null || cy == null || cz == null || !(bx > 0) || !(by > 0) || !(bz > 0)) {
        skipped.push({ guid: guid, ifc_class: cls, reason: 'no-bbox' }); return;
      }
      // §GEOM-HARDFAIL: this db HAS a geometry substrate but THIS element's own link into it is broken
      // (no instance row / null hash / hash doesn't resolve to a blob) — refuse the element entirely rather
      // than render a normal-looking (but fake) solid-palette box. Safety net only (see block comment above).
      if (geomIdx.table) {
        var linkedHash = geomIdx.byGuid[guid];
        if (linkedHash == null || !geomIdx.resolved[linkedHash]) {
          hardfail++;
          console.error(TAG + ' §GEOM-HARDFAIL guid=' + guid + ' class=' + cls + ' no real geometry — skipped, not rendered');
          skipped.push({ guid: guid, ifc_class: cls, reason: 'no-real-geometry' }); return;
        }
        // §RVT-REFUSE-STANDIN: the reader drew a box where the .rvt holds a mesh it could not read — refuse, mirror §GEOM-HARDFAIL.
        if (readerRef && readerRef.refused[guid]) {
          readerRefused++; hardfail++; readerByClass[cls] = (readerByClass[cls] || 0) + 1;
          console.error(TAG + ' §RVT-REFUSE-STANDIN guid=' + guid + ' class=' + cls + " reason='" + readerRef.refused[guid].reason + "' — the file holds this mesh, the reader wrote a box: skipped, not rendered");
          skipped.push({ guid: guid, ifc_class: cls, reason: 'reader-refused-mesh' }); return;
        }
        // §LAYER-GATE refusal (Modeller half of §LOD400-ENVELOPE-GATE): the source authored this
        // element as N material layers, but its resolved mesh carries NO per-layer slab index —
        // that mesh is the forbidden envelope fallback. Refuse loudly, mirror §GEOM-HARDFAIL:
        // console.error + skip, never rendered as real geometry, never softened per-building.
        if (layerGate.armed && layerGate.multiLayer[guid] && !layerGate.layeredHashes[linkedHash]) {
          layerRefused++;
          console.error(TAG + ' §LAYER-ENVELOPE-REFUSE guid=' + guid + ' class=' + cls +
            ' layers=' + layerGate.multiLayer[guid].n + " set='" + layerGate.multiLayer[guid].set +
            "' — authored multi-layer element resolved an envelope-only mesh (no component_geometry_layers rows) — skipped, not rendered (§LOD400-ENVELOPE)");
          skipped.push({ guid: guid, ifc_class: cls, reason: 'envelope-no-layers' }); return;
        }
      } else {
        // §GEO-SERVED-DEGRADED / §WALK-LOD400-ONLY (red1 2026-09-27: "no BBoxes or cubes, or LOD200 fallback. All must be
        // LOD400 or fail hard"): NO geometry substrate at all (the building's _geo.db fetch failed, or a local file carries no
        // mesh tables) used to seed every element as its measured bounding box — the whole building drawn as boxes. Refuse
        // instead: nothing is seeded, each refusal is counted, and the §GEOM-HARDFAIL summary names the missing substrate.
        hardfail++; noSubstrate++;
        skipped.push({ guid: guid, ifc_class: cls, reason: 'no-geometry-substrate' }); return;
      }
      // §GEOMAP-VALIDATE (audit-only — see opts.classify contract above): own-class measured-band check on the
      // MEASURED dims. tier 2 ⇒ counted (in-band or flagged with z + why); tier 0 ⇒ noBand (class has no
      // measured band / building has no rules — honest refuse, NOT a flag). Never touches the op below.
      if (gm) {
        var gv = null;
        try { gv = gm.validate(cls, [bx, by, bz]); } catch (e) { gv = null; }
        if (gv && gv.tier === 2) {
          gmAudit.checked++;
          if (!gv.class_or_fact.in_band) {
            gmAudit.flagged.push({ guid: guid, ifc_class: cls, z: gv.class_or_fact.z, why: gv.why });
            if (gmAudit.flagged.length <= GM_FLAG_LOG_CAP) {
              _log(TAG + ' §GEOMAP-VALIDATE FLAG guid=' + guid + ' class=' + cls + ' z=' + gv.class_or_fact.z +
                ' dims=' + bx.toFixed(3) + 'x' + by.toFixed(3) + 'x' + bz.toFixed(3) + 'm outside own-class measured band');
            }
          }
        } else gmAudit.noBand++;
      }
      var bbox = [-bx / 2, bx / 2, -by / 2, by / 2, -bz / 2, bz / 2];   // MEASURED local box, centred in x/y/z (kept
      // on every op regardless of match — audit trail: what was actually measured, vs what mesh got stamped).
      var seatHalfZ = bz / 2;                                          // §LOD-300: seat half-height defaults to MEASURED
      var m = _matchLod300(cls, bx, by, bz);                           // Bug-2 partial fix: try the 3-item real-mesh catalog
      colorN[realRgb(rgba) != null ? 'real' : 'palette']++;
      var params = { bbox: bbox, color: colorFor(cls, rgba), provenance: 'recovered:extracted', ifc_class: cls, opacity: alphaFor(rgba) };
      if (m) {
        matched++;
        params.hash = m.hash;
        params.lod = '300';                                            // EXPLICIT: foldInsert's P.lod fallback defaults
        // to '200' (bonsai_library.js lodFor) — a hash alone does NOT upgrade LOD; this must be set for the real mesh
        // to actually render (verified: bonsai_library.js:347 `this.lodFor(op.id, P.lod)`).
        // seat on the MATCHED CATALOG's own half-height (not the measured one) so the swapped-in mesh's WORLD
        // CENTRE still lands exactly on the measured (cx,cy,cz) — "same placement, richer mesh" (doctrine §5):
        // the catalog mesh is symmetric about its local origin in x/y/z (verified against its own baked v-buffer),
        // so only the z seat needs compensating for the catalog/measured height difference; x/y are placement-direct.
        seatHalfZ = (m.catBbox[5] - m.catBbox[4]) / 2;
      } else { unmatched++; }
      // §REAL-GEOM: if THIS element's own real mesh resolved (above), it wins over the generic 3-item catalog
      // at FOLD time (bonsai_library.js foldInsert checks realGeomHash before hash/lod) — the element's OWN
      // scanned shape is strictly more faithful than a coincidentally-dimension-matched generic component.
      // NOTE: seatHalfZ here is deliberately left as the box/catalog value computed above (NOT the real mesh's
      // own extent) — placement.z below is computed from THAT seatHalfZ so a caller that never registers real
      // geometry (any pure-node witness) still lands EXACTLY on its existing box/catalog seat, byte-for-byte.
      // Whether real geometry is actually available is only known by the FOLD (registration is browser-side,
      // optional, and may race the first fold) — so foldInsert itself re-derives the true seat and RE-SEATS
      // onto the real mesh's own half-height at fold time (see bonsai_library.js foldInsert §REAL-GEOM).
      if (geomIdx.table) {
        var rHash = geomIdx.byGuid[guid], real = rHash != null ? geomIdx.resolved[rHash] : null;
        // §SLIDE-SEED: a host in the slide_hosts patch table folds its UNCUT body (its own content hash) in place of the
        // shipped baked mesh — only when the baked mesh resolved too (the element is real either way); its authored
        // openings become GEOM_CUT rows in seedArc, so the door can slide and the hole rides (§CUT-MOVE).
        var sh = real && slide.hosts[guid];
        // §SLIDE-SEED-LAYER-REFUSE (SPEC_DAGEVU_SLIDE.md §7): the layer gate above judged the BAKED hash. An authored
        // multi-layer host whose uncut entry carries no slab index would fold an envelope (§LOD400-ENVELOPE) — keep its baked
        // layered mesh instead; its fillings keep today's honest slide refusal (its openings get no GEOM_CUT rows below).
        if (sh && layerGate.armed && layerGate.multiLayer[guid] && !(sh.layers && sh.layers.length)) {
          slideLayerRefused++;
          console.error(TAG + ' §SLIDE-SEED-LAYER-REFUSE guid=' + guid + ' layers=' + layerGate.multiLayer[guid].n +
            ' — the uncut body carries no slide_host_layers slabs; seeding the baked layered mesh, slide stays refused (§LOD400-ENVELOPE)');
          sh = null;
        }
        if (sh) { rHash = sh.hash; real = sh; params.slideHost = true; slideSeeded[guid] = true; slideHostN++; }
        if (real) {
          params.realGeomHash = rHash;
          realResolved++;
          // §ARC-ANCHOR: anchorOffset (the blob-local AABB centre recenter() subtracted) rides the ASSET, not
          // the signed op — the fold re-applies it rotated (bonsai_library.js foldInsert §ARC-ANCHOR), so every
          // committed GEOM_INSERT param stays byte-identical to the pre-fix substrate (replay-stable).
          // §LAYER-SOLID-SEED: carry this hash's real per-layer face ranges (if any) alongside the mesh —
          // bonsai_library.js registerRealGeometry stores it; bonsai_kernel.js._insertCutLayerSeed reads it
          // at cut-seed time. null for every hash without authored layers (unchanged behaviour).
          if (!geomSeen[rHash]) { geomSeen[rHash] = true; geomAssets.push({ hash: rHash, ifc_class: cls, bbox: real.bbox, v: real.positions, f: real.faces, anchorOffset: real.anchorOffset, layers: (sh ? sh.layers : layerGate.layerRanges[rHash]) || null, uncut: !!sh }); }
        }
      }
      if (rx || ry) {
        // §ARC-3AXIS: genuine tilt (497/3317 on modeller/SampleCastle_extracted.db, per §ARC-YAW-ONLY audit
        // above) — bbox is already centred at local origin (this function centres it a few lines up), so
        // translate the rotated box directly by the MEASURED centre, no ground-seat step (matches
        // viewer/streaming.js's own compose(pos,quat,scale), which places centres not bottoms). RAW RADIANS
        // throughout — bonsai_library.js's 3-axis branch consumes radians directly, same as the Viewer; do
        // NOT apply the rz*180/Math.PI conversion below, that's only for the DEGREES-based yaw-only path.
        params.placement = { x: cx, y: cy, z: cz, rotX: rx, rotY: ry, rotZRad: rz };
      } else {
        // ground-seat: place() seats local zmin (=-seatHalfZ) at placement.z → world centre z = z + seatHalfZ; set
        // z = cz - seatHalfZ so the world-centre lands EXACTLY on (cx,cy,cz). Yaw about Z is centre-invariant.
        // §ARC-ROT-UNIT fix: element_transforms.rotation_z is stored in RADIANS (the Viewer applies it straight
        // into THREE's native-radian Euler — viewer/streaming.js:748 `_euler.set(el.rotX, el.rotZ, -el.rotY)`,
        // no conversion). bonsai_library.js's place() expects DEGREES (`pl.rot * Math.PI/180`) — every OTHER
        // caller (catalog drops, gizmo GEOM_ROTATE deltas) already feeds it degrees. Passing rz straight through
        // silently shrank every rotated ARC wall's yaw by ~57x (e.g. a true -90° wall rotated only -1.57°) —
        // walls meant to form a perpendicular room corner instead rendered nearly parallel/overlapping (the
        // "geometry hell" screenshot). Convert once here so ARC lands on the SAME true angle the Viewer renders.
        params.placement = { x: cx, y: cy, z: cz - seatHalfZ, rot: rz * 180 / Math.PI };
      }
      ops.push({ op_type: 'GEOM_INSERT', params: params, outputGuid: guid });
    });
    // §MOD_PARTS_VIEW honesty line (not for the rest complement): H = distinct parents with a present child; hostsHidden = of those, the ones the seed would have drawn and now does not.
    var partsView = null;
    if (!rest && hasParts) {
      try {
        var hq = db.exec("SELECT COUNT(DISTINCT p.parent_guid) FROM (" + hostSql + ") p WHERE p.parent_guid IN (SELECT guid FROM elements_meta)"), hN = hq.length ? hq[0].values[0][0] : 0;
        var hh = db.exec("SELECT COUNT(*) FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE " + seedWhere + ' AND m.guid IN (' + hostSql + ')'), hiddenN = hh.length ? hh[0].values[0][0] : 0;
        var kids = db.exec("SELECT DISTINCT child_guid FROM element_parts"), kidSet = {}; if (kids.length) kids[0].values.forEach(function (v) { kidSet[v[0]] = 1; });
        var pN = 0, gN = 0; ops.forEach(function (o) { if (o.params && o.params.anchorOnly) return; if (kidSet[o.outputGuid]) pN++; });
        if (hasGenSrc) { var gq = db.exec("SELECT guid FROM element_transforms WHERE transform_source LIKE 'generated:%'"), gSet = {}; if (gq.length) gq[0].values.forEach(function (v) { gSet[v[0]] = 1; }); ops.forEach(function (o) { if (!(o.params && o.params.anchorOnly) && gSet[o.outputGuid] && !kidSet[o.outputGuid]) gN++; }); }
        partsView = { hosts: hN, hostsHidden: hiddenN, partsSeeded: pN, generatedSeeded: gN };
        if (!hN) _log(TAG + ' §MOD_PARTS_VIEW VACUOUS (element_parts has no row with a present child: nothing hidden)');
        else _log(TAG + ' §MOD_PARTS_VIEW hosts=' + hN + ' hostsHidden=' + hiddenN + ' partsSeeded=' + pN + ' generatedSeeded=' + gN + ' (a host with present parts is not seeded: its geometry IS its parts; non-ARC parts of any discipline are seeded)');
      } catch (e) { _log(TAG + ' §MOD_PARTS_VIEW probe failed: ' + (e && e.message)); }
    }
    if (gmAudit) {
      var gmRate = gmAudit.checked ? Math.round(1000 * (gmAudit.checked - gmAudit.flagged.length) / gmAudit.checked) / 1000 : null;
      if (gmAudit.flagged.length > GM_FLAG_LOG_CAP) {
        _log(TAG + ' §GEOMAP-VALIDATE ...' + (gmAudit.flagged.length - GM_FLAG_LOG_CAP) + ' more flag(s) suppressed (all carried in the returned geomap.flagged)');
      }
      _log(TAG + ' §GEOMAP-VALIDATE summary checked=' + gmAudit.checked + ' flagged=' + gmAudit.flagged.length +
        ' noBand=' + gmAudit.noBand + ' inBandRate=' + gmRate +
        ' (audit-only: op substrate untouched; measured own-class in-band expectation ~93-96%, see geomap_rules.json)');
      gmAudit.inBandRate = gmRate;
    }
    // §ANCHOR: anchors are APPENDED AFTER the normal ops — two invariants ride on this exact order:
    //   (1) the normal ops' order/content stay BYTE-IDENTICAL to pre-anchor builds (same committed ids
    //       on a fresh session — replay-stable, witness-comparable);
    //   (2) an OLD persisted op-log (idempotent commitSeedGroup returns the PREVIOUS, anchor-less id
    //       list) still pairs ids[i]↔ops[i] correctly in buildBridge — only the tail anchors get no fid
    //       (⇒ stretchRide skips them, exactly the pre-fix behaviour; never a mis-paired bridge).
    if (anchorOps.length) {
      ops = ops.concat(anchorOps);
      _log(TAG + ' §ANCHOR seeded n=' + anchorOps.length + ' (invisible ride anchors — EXCLUDED from every count/pick/audit; logged separately from the ' + (ops.length - anchorOps.length) + ' seeded elements)');
    }
    // §LAYER-GATE honesty line — always printed when armed, refused=0 is the expected/GREEN case once
    // the resident's rebuilt *_geo.db (layer slabs + component_geometry_layers) has actually arrived.
    if (layerGate.armed) _log(TAG + ' §LAYER-GATE armed multiLayer=' + layerGate.nMulti +
      ' layeredHashes=' + layerGate.nHashes + ' refused=' + layerRefused +
      ' (authored multi-layer elements must resolve per-layer slabs — §LOD400-ENVELOPE)');
    // §RVT-REFUSE-STANDIN honesty line — printed whenever the model carries the reader's body tags (a .rvt-opened model)
    if (readerRef) (readerRefused ? console.error : _log)(TAG + ' §RVT-REFUSE-STANDIN building=' + (opts.building || '?') + ' refused=' + readerRefused + ' outside_rule=' + readerRef.outside +
      (readerRefused ? ' FAIL the file holds these meshes, the reader could not read them: nothing seeded as a box. by_class=' + JSON.stringify(readerByClass) : ' (none refused)'));
    var aggParts = rest ? null : _aggregatePartsDrawn(db, ops, skipped, opts.building);   // §AGG-PARTS-DRAWN (M-2, measure only)
    return { ops: ops, skipped: skipped, aggParts: aggParts, discipline: hasDisc ? 'ARC' : 'fallback', matched: matched, unmatched: unmatched, tilted: tilted, colorN: colorN,
      geomAssets: geomAssets, realResolved: realResolved, hardfail: hardfail, noSubstrate: noSubstrate, geomTable: geomIdx.table, geomap: gmAudit,
      partsView: partsView, anchorN: anchorOps.length, layerGate: layerGate.armed ? { multiLayer: layerGate.nMulti, layeredHashes: layerGate.nHashes } : null,
      layerRefused: layerRefused, readerRefused: readerRefused,
      slide: { hosts: slideHostN, hostGuids: slideSeeded, openings: slide.openings, tableHosts: Object.keys(slide.hosts).length, layerRefused: slideLayerRefused,
        layeredHosts: Object.keys(slideSeeded).filter(function (g) { return !!(slide.hosts[g].layers && slide.hosts[g].layers.length); }).length } };   // §SLIDE-SEED
  }

  // buildBridge(ops, ids) — ops[i] committed as kernel_ops row ids[i] (== its featureId). Build both directions
  // and stash on window for O(1) cascade neighbour lookup (guid → swXEdges → neighbour guid → featureId).
  function buildBridge(ops, ids) {
    var fidByGuid = {}, guidByFid = {};
    // §ANCHOR: anchors ARE in the bridge (that is the whole point — stretchRide resolves
    // fidByGuid[host_guid]) but every OTHER consumer must be able to tell them apart, so the anchor
    // guid/fid sets are published alongside (Outliner row marking/click, gate rel, etc. read these).
    var anchorGuids = typeof Set !== 'undefined' ? new Set() : null, anchorFids = anchorGuids ? new Set() : null;
    for (var i = 0; i < ops.length && i < ids.length; i++) {
      fidByGuid[ops[i].outputGuid] = ids[i];
      guidByFid[ids[i]] = ops[i].outputGuid;
      if (anchorGuids && ops[i].params && ops[i].params.anchorOnly) { anchorGuids.add(ops[i].outputGuid); anchorFids.add(ids[i]); }
    }
    if (typeof window !== 'undefined') {
      window.__arcFidByGuid = fidByGuid; window.__arcGuidByFid = guidByFid;
      window.__arcAnchorGuids = anchorGuids; window.__arcAnchorFids = anchorFids;
    }
    return { fidByGuid: fidByGuid, guidByFid: guidByFid, anchorGuids: anchorGuids, anchorFids: anchorFids };
  }

  // seedArc — orchestrator. INJECTED io:
  //   io.commitGroup(opsArray, gid) -> Promise<{ids, committed, idempotent}>   (the only writer)
  //   io.fold()  -> Promise   (optional: redraw the chain after seeding)
  //   io.building -> string   (deterministic gid 'arcseed-<building>' → idempotent re-seed)
  //   io.geoDb -> sql.js Database   (OPTIONAL, §GEO-SPLIT: a SEPARATE db carrying component_geometries/
  //     base_geometries, e.g. Terminal_geo.db vs buildingDb=Terminal_meta.db. Absent/undefined → buildSeedOps
  //     resolves geometry against buildingDb itself, i.e. every existing single-file caller is unaffected.)
  //   io.registerGeometry(assets) -> void   (OPTIONAL: browser-only. Registers the real per-element meshes
  //     resolved by buildSeedOps into the render layer — bonsai_library.js's Library.registerRealGeometry —
  //     BEFORE commit/fold so foldInsert sees them the first time it folds. A caller that omits this (every
  //     pure-node witness today) gets EXACTLY today's raw-bbox/LOD300_CATALOG fold behaviour: realGeomHash is
  //     still stamped on the ops (harmless, unread) but nothing is registered to resolve it against.
  // commits the WHOLE building as ONE op-group (atomic, one hash-chain, idempotent by gid) then folds once.
  async function seedArc(buildingDb, io) {
    io = io || {};
    var name = io.building || 'building';
    // io.classify (OPTIONAL, §GEOMAP-WIRE): threaded straight through to buildSeedOps's audit channel —
    // absent for every pre-existing caller, and provably incapable of altering the committed ops (W1).
    var bo = io.classify ? { classify: io.classify } : undefined;
    if (io.geoIndex) { bo = bo || {}; bo.geoIndex = io.geoIndex; }   // §B1-ROW3
    bo = bo || {}; bo.building = name;   // §AGG-PARTS-DRAWN label only
    var built = buildSeedOps(buildingDb, io.geoDb, bo);
    if (io.registerGeometry && built.geomAssets.length) {
      try { io.registerGeometry(built.geomAssets); } catch (e) { _log(TAG + ' §REAL-GEOM registerGeometry failed ' + (e && e.message)); }
    }
    var gid = 'arcseed-' + name;
    var groupOps = built.ops.map(function (o) { return { op_type: o.op_type, params: o.params, outputGuid: o.outputGuid }; });
    var S = _structureOf(buildingDb, io, name, built), later = S.ops ? { fold: false } : undefined;   // §STR-HELD: read first and drawn with the architecture, so nobody can take hold of half a building
    var res = await io.commitGroup(groupOps, gid, later);
    var ids = (res && res.ids) || [];
    var bridge = buildBridge(built.ops, ids);
    // §SLIDE-SEED (§SLIDE-REAL-WALLS Phase B): one GEOM_CUT per authored opening whose host seeded as an UNCUT body — its
    // own idempotent seed group, committed AFTER the hosts exist so parent = the host's fid from the bridge. The void is
    // the opening's own solid as a WORLD box (the worker's makeBoxFromCorners frame); §CUT-MOVE carries it with the door.
    var cutIds = [], cutOps = [];
    if (built.slide && built.slide.openings.length && bridge && bridge.fidByGuid) {
      built.slide.openings.forEach(function (o) {
        var hf = bridge.fidByGuid[o.host], ff = bridge.fidByGuid[o.filling];
        if (hf == null || !built.slide.hostGuids[o.host]) { _log(TAG + ' §SLIDE-SEED skip opening=' + o.opening + ' host=' + o.host + ' — host not seeded as an uncut body'); return; }
        cutOps.push({ op_type: 'GEOM_CUT', params: { parent: hf, void: { c1: o.c1, c2: o.c2 }, slide: { opening: o.opening, filling: o.filling, fillingFid: ff == null ? null : ff }, provenance: 'ifc:opening-box' }, outputGuid: o.opening });
      });
      if (cutOps.length) {
        try { var cr = await io.commitGroup(cutOps, 'arcseed-cuts-' + name, later); cutIds = (cr && cr.ids) || []; }
        catch (e) { _log(TAG + ' §SLIDE-SEED cut commit failed — ' + (e && e.message)); }
      }
      _log(TAG + ' §SLIDE-SEED building=' + name + ' uncutHosts=' + built.slide.hosts + '/' + built.slide.tableHosts + ' openings=' + built.slide.openings.length +
        ' cuts=' + cutIds.length + ' layeredHosts=' + built.slide.layeredHosts + ' layerRefused=' + built.slide.layerRefused +
        ' (uncut body + one GEOM_CUT per authored opening; the hole rides the door via §CUT-MOVE)');
    }
    var held = await _seedStructure(S, io, name, bridge);
    if (io.fold) { try { await io.fold(); } catch (e) { _log(TAG + ' fold after seed failed ' + (e && e.message)); } }
    built.skipped.forEach(function (s) { _log(TAG + ' §ARC-SEED skip guid=' + s.guid + ' class=' + s.ifc_class + ' reason=' + s.reason); });
    // §ANCHOR: every seed/element count below is over the NORMAL ops only — anchors are excluded from
    // every count (the user's binding condition) and carry their own §ANCHOR lines from buildSeedOps.
    // On an idempotent re-open of an OLD (pre-anchor) persisted log, ids may cover only the normal ops.
    var anchorN = built.anchorN || 0, normalN = built.ops.length - anchorN;
    var committedNormal = Math.min(ids.length, normalN);
    _log(TAG + ' §ARC-SEED building=' + name + ' committed=' + committedNormal + ' skipped=' + built.skipped.length +
      ' disc=' + built.discipline + ' idempotent=' + !!(res && res.idempotent));
    // §LOD300-MATCH honesty line (Bug-2 partial fix): matched = real catalog mesh (LOD-300) stamped; unmatched =
    // stays raw-bbox LOD-200 exactly as before — NEVER silently claimed as upgraded. See LOD300_CATALOG/_matchLod300.
    _log(TAG + ' §LOD300-MATCH building=' + name + ' matched=' + built.matched + ' unmatched=' + built.unmatched +
      ' (of ' + normalN + ' seeded; matched ⇒ real catalog mesh LOD-300, unmatched ⇒ raw-bbox LOD-200 unchanged)');
    // §ARC-YAW-ONLY audit (code-parity vs viewer/streaming.js's full 3-axis Euler — see buildSeedOps): tilted=0
    // on every building measured so far (non-invent: logged, never silently assumed) — if this is ever >0, the
    // ARC seed is KNOWINGLY rendering that element upright/untilted (yaw-only), not fabricating a wrong tilt.
    if (built.tilted) _log(TAG + ' §ARC-YAW-ONLY building=' + name + ' tilted=' + built.tilted +
      ' element(s) have non-zero rotation_x/rotation_y that this yaw-only ARC seed CANNOT represent (rendered' +
      ' upright instead) — see viewer/streaming.js for the full-Euler reference this seed does not yet match');
    // §GEOM-HARDFAIL summary — the "no silent box" honesty line: total elements refused (broken geometry link)
    // vs the whole seedable set. 0/N is the expected/measured case for SampleCastle/SampleCastle_ARC/SampleHouse/
    // Duplex (every element_instances.geometry_hash resolves) — a nonzero count is real data-integrity signal.
    if (built.colorN) _log(TAG + ' §COLOR-PARITY building=' + name + ' real=' + built.colorN.real + ' palette=' + built.colorN.palette +
      ' (real = elements_meta.material_rgba r,g,b as authored, the Viewer\'s rule; palette = NULL rgba → class fallback)');
    _log(TAG + ' §GEOM-HARDFAIL total=' + built.hardfail + ' of ' + (normalN + built.hardfail) +
      ' (geomTable=' + (built.geomTable || 'none') + ' realResolved=' + built.realResolved + '/' + normalN + ')');
    if (built.noSubstrate) console.error(TAG + ' §GEOM-HARDFAIL building=' + name + ' NO geometry substrate — ' + built.noSubstrate +
      ' element(s) refused, NOTHING seeded as a box (§GEO-SERVED-DEGRADED / §WALK-LOD400-ONLY: LOD400 or fail hard)');
    return { structure: held, committed: committedNormal, skipped: built.skipped.length, ids: ids, bridge: bridge, ops: built.ops, slideCutIds: cutIds, slideCutOps: cutOps, slide: built.slide,
      matched: built.matched, unmatched: built.unmatched, tilted: built.tilted, realResolved: built.realResolved, hardfail: built.hardfail,
      geomap: built.geomap, anchorN: anchorN, layerGate: built.layerGate, layerRefused: built.layerRefused, noSubstrate: built.noSubstrate };
  }

  // §STR-HELD: the file's own columns, beams, footings and members, editable like the architecture (owner 2026-12-26). Their own group AFTER the ARC rows, so every ARC fid is what it was. A log
  // saved before this keeps the rows it was saved with (fresh = the ARC group was written just now, or this group is in the log already).
  var STR_HELD_MAX = 10000;   // elements in the scene, one draw call each: Hospital (14,400) costs +44% a frame (measured 2026-12-26), so it stays as it was until its members are drawn together
  function _structureOf(db, io, name, arc) {
    var gid = 'strseed-' + name, out = { gid: gid, n: 0, reason: null, ops: null };
    if (!io.structure || arc.discipline !== 'ARC') { out.reason = io.structure ? 'no-discipline' : 'not-asked'; return out; }
    out.n = db.exec("SELECT COUNT(*) FROM elements_meta WHERE discipline='STR'")[0].values[0][0];
    if (!out.n) out.reason = 'none-in-file';
    else if (io.hasGroup && io.hasGroup('arcseed-' + name) && !io.hasGroup(gid)) out.reason = 'saved-before';
    else if (arc.ops.length + out.n > STR_HELD_MAX) out.reason = 'too-many-to-draw';
    if (out.reason) return out;
    var B = buildSeedOps(db, io.geoDb, { structure: true, building: name, geoIndex: io.geoIndex });
    out.ops = B.ops.length ? B.ops : null; out.refused = B.skipped.length; out.byClass = {}; B.ops.forEach(function (o) { out.byClass[o.params.ifc_class] = (out.byClass[o.params.ifc_class] || 0) + 1; });
    if (io.registerGeometry && B.geomAssets.length) io.registerGeometry(B.geomAssets);
    return out;
  }
  async function _seedStructure(S, io, name, bridge) {
    var out = { held: 0, reason: S.reason, refused: S.refused, byClass: S.byClass };
    if (S.ops) {
      var r = await io.commitGroup(S.ops.map(function (o) { return { op_type: o.op_type, params: o.params, outputGuid: o.outputGuid }; }), S.gid);
      for (var i = 0; i < r.ids.length && i < S.ops.length; i++) { bridge.fidByGuid[S.ops[i].outputGuid] = r.ids[i]; bridge.guidByFid[r.ids[i]] = S.ops[i].outputGuid; }
      out.held = r.ids.length; out.ids = r.ids;
    }
    _log(TAG + ' §STR-HELD building=' + name + ' rows=' + S.n + ' held=' + out.held + (out.reason ? ' reason=' + out.reason : ' refused=' + out.refused + ' byClass=' + JSON.stringify(out.byClass)));
    return out;
  }

  function _log(m) { if (typeof console !== 'undefined') console.log(m); }

  return { buildSeedOps: buildSeedOps, buildBridge: buildBridge, seedArc: seedArc, colorFor: colorFor, realRgb: realRgb, alphaFor: alphaFor, ARC_CLASSES: ARC_CLASSES,
    TAG: TAG, LOD300_CATALOG: LOD300_CATALOG, LOD300_TOL: LOD300_TOL, matchLod300: _matchLod300 };
});
