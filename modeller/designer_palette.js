// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// designer_palette.js — §PALETTE (prompts/SPEC_DESIGNER_PARITY.md §5, §5b REFINED — Witness: W-PALETTE, W-DESIGNER-CHAIN PART=2). Read the log after every run.
// "The types come from your own models": Open a model (a resident, a .db, a raw .ifc), press Palette ▸ "Add this model's types" — the types the
// model STATES (the extractor's element_type_def / element_type / material_layers, §5a) become palette entries kept in IndexedDB (store
// `palette`, keyed by a content hash), so they survive a reload, another model and the network being gone. Nothing is invented:
//   drawn types (wall / slab / covering / roof): an IfcWallType … the model states, or — Revit IFC2X3 writes no IfcWallType — a named
//     IfcMaterialLayerSet that the model's UNTYPED walls / slabs / … use (its name is the authoring tool's type name). Layers + Σ thickness from
//     material_layers; a wall type's default height = its walls' common height when they all share one (≤1e-3 m), "from N walls", else none
//     (the Wall tool then asks for a typed height). No layer set and no thickness: listed GREYED (`layers-absent`), drawn with a typed thickness.
//   component types (door / window): the type's first occurrence in the scene that Copy into wall would accept, kept as the planner's SOURCE
//     record (bonsai_itemdrag.js sourceRecord: its params, filling / host / opening boxes) + its registered real mesh (the geom_assets shape),
//     so it places with the source model closed. None with a real mesh: `entry-no-real-mesh`; none with its own opening: `entry-no-opening`.
// First use in a model writes ONE GEOM_TYPE row (source {model, type_guid?, type_name, palette: key}) in the same gesture as its first
// instances (one Ctrl+Z removes both); later uses reference that row. A palette door into a wall = GEOM_INSERT {typeRef} + GEOM_CUT
// {through host} + GEOM_LINK + (first use) GEOM_TYPE, ONE gid, through the ONE planner (planInsertWithOpening with ctx.source).
// Loaded on first use (BROWSER_BOOT_WEIGHT rule 4): the Palette button, or the Wall tool (its type list shows the palette's wall types).
// Loader: Bonsai.paletteLib() in modeller.html (a copy of _wallTool's). TRIPLE-EXPORT (node: the pure entry builders, for the witness).
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.DesignerPalette = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§PALETTE';
  var WALL_OCC = { IfcWall: 1, IfcWallStandardCase: 1, IfcWallElementedCase: 1 };
  // the class a drawn type's occurrences have → the palette (IFC4) type class; a stated type class → the palette class
  function occToDrawn(c) { return WALL_OCC[c] ? 'IfcWallType' : c === 'IfcSlab' ? 'IfcSlabType' : c === 'IfcCovering' ? 'IfcCoveringType' : c === 'IfcRoof' ? 'IfcRoofType' : null; }
  var TYPE_TO = { IfcWallType: 'IfcWallType', IfcSlabType: 'IfcSlabType', IfcCoveringType: 'IfcCoveringType', IfcRoofType: 'IfcRoofType',
    IfcDoorType: 'IfcDoorType', IfcDoorStyle: 'IfcDoorType', IfcWindowType: 'IfcWindowType', IfcWindowStyle: 'IfcWindowType' };
  // §6b (SPEC_PALETTE_LIBRARY.md — Witness: W-PALETTE-FURNITURE): types whose parts stand on a surface, in no host's opening
  var FREE = { IfcFurnitureType: 1, IfcSystemFurnitureElementType: 1, IfcSanitaryTerminalType: 1, IfcElectricApplianceType: 1 };
  var DRAWN = { IfcColumnType: 1, IfcBeamType: 1, IfcWallType: 1, IfcSlabType: 1, IfcCoveringType: 1, IfcRoofType: 1 }, COMP = { IfcDoorType: 'IfcDoor', IfcWindowType: 'IfcWindow' };
  var LABEL = { IfcWallType: 'Wall types', IfcSlabType: 'Slab types', IfcCoveringType: 'Covering types', IfcRoofType: 'Roof types', IfcColumnType: 'Column sections', IfcBeamType: 'Beam sections', IfcDoorType: 'Door types', IfcWindowType: 'Window types',
    IfcFurnitureType: 'Furniture types', IfcSystemFurnitureElementType: 'System furniture types', IfcSanitaryTerminalType: 'Sanitary types', IfcElectricApplianceType: 'Appliance types' };
  var ORDER = ['IfcWallType', 'IfcSlabType', 'IfcCoveringType', 'IfcRoofType', 'IfcColumnType', 'IfcBeamType', 'IfcDoorType', 'IfcWindowType'].concat(Object.keys(FREE));

  function fnv(s, h) { h = h == null ? 0x811c9dc5 : h; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; }
  function keyOf(parts) { var s = JSON.stringify(parts); return 'p' + ('0000000' + fnv(s).toString(16)).slice(-8) + ('0000000' + fnv(s, 0x6c62272e).toString(16)).slice(-8); }
  function has(db, t) { try { return db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + t + "'").length > 0; } catch (e) { return false; } }
  function q(db, sql) { try { var r = db.exec(sql); return r.length ? r[0].values : []; } catch (e) { return []; } }
  function esc(s) { return String(s).replace(/'/g, "''"); }
  function r6(v) { return Math.round(v * 1e9) / 1e9; }

  // ── pure: what the building DB states (node-testable) ──
  // layers of a set: [{material, thickness}] in sequence order; null when the set has no rows or a thickness the file did not resolve
  function layersOf(db, set) {
    if (!set || !has(db, 'material_layers')) return null;
    var r = q(db, "SELECT sequence, material_name, thickness_m FROM material_layers WHERE layer_set_name='" + esc(set) + "' ORDER BY sequence");
    if (!r.length || r.some(function (v) { return !(v[2] > 0); })) return null;
    return r.map(function (v, i) { return { material: v[1] != null ? String(v[1]) : 'Layer ' + (i + 1), thickness: r6(+v[2]) }; });
  }
  // the occurrences' z-extents (world bbox when the DB has it, else the extractor's transform bbox) → a common height, or none
  function commonHeight(db, guids) {
    if (!guids.length) return null;
    var inl = guids.map(function (g) { return "'" + esc(g) + "'"; }).join(','), hs;
    if (has(db, 'element_world_bbox')) hs = q(db, 'SELECT maxZ - minZ FROM element_world_bbox WHERE guid IN (' + inl + ')').map(function (v) { return +v[0]; });
    if ((!hs || !hs.length) && has(db, 'element_transforms')) hs = q(db, 'SELECT bbox_z FROM element_transforms WHERE guid IN (' + inl + ')').map(function (v) { return Math.abs(+v[0]); });
    hs = (hs || []).filter(function (h) { return h > 0 && isFinite(h); });
    if (!hs.length) return null;
    var lo = Math.min.apply(null, hs), hi = Math.max.apply(null, hs);
    return { n: hs.length, of: guids.length, h: hi - lo <= 1e-3 ? r6(hs[0]) : null, spread: r6(hi - lo) };
  }
  // drawnEntries(db, model) → { entries, skipped: {reason: n} }
  function drawnEntries(db, model) {
    var out = [], skipped = {}, skip = function (k) { skipped[k] = (skipped[k] || 0) + 1; };
    var hasET = has(db, 'element_type'), hasDef = has(db, 'element_type_def');
    if (!hasET) return { entries: out, skipped: skipped };
    var clsOf = {}; q(db, 'SELECT guid, ifc_class FROM elements_meta').forEach(function (v) { clsOf[v[0]] = v[1]; });
    function entry(cls, name, set, guids, source) {
      var layers = layersOf(db, set), P = {}, e = { cls: cls, kind: 'drawn', name: name, n: guids.length, source: source };
      if (layers) { P.layers = layers; P.thickness = r6(layers.reduce(function (s, l) { return s + l.thickness; }, 0)); }
      if (cls === 'IfcWallType') { var H = commonHeight(db, guids); if (H && H.h) { P.height = H.h; e.heightFrom = H.n; } else if (H) e.heightSpread = H.spread; }
      e.params = P;
      if (!layers) { e.greyed = 'layers-absent'; e.why = set ? 'its layer set "' + set + '" states no layer thickness' : 'the model states no layer set for it'; }
      e.key = keyOf([cls, name, layers]);
      return e;
    }
    // (a) the types the model states
    if (hasDef) q(db, 'SELECT type_guid, type_class, name, layer_set_name FROM element_type_def').forEach(function (d) {
      var cls = TYPE_TO[d[1]]; if (!cls || !DRAWN[cls]) return;
      var guids = q(db, "SELECT guid FROM element_type WHERE type_guid='" + esc(d[0]) + "'").map(function (v) { return v[0]; });
      if (!guids.length) { skip('type-without-occurrence-here'); return; }
      out.push(entry(cls, d[2] != null ? String(d[2]) : d[1] + ' ' + d[0], d[3], guids, { model: model, type_guid: d[0], type_class: d[1], type_name: d[2], layer_set: d[3] || null }));
    });
    // (b) a named layer set the model's UNTYPED elements use (Revit IFC2X3 writes no IfcWallType: the set carries the type's name)
    var bySet = {};
    q(db, 'SELECT guid, layer_set_name FROM element_type WHERE type_guid IS NULL AND layer_set_name IS NOT NULL').forEach(function (v) { (bySet[v[1]] = bySet[v[1]] || []).push(v[0]); });
    Object.keys(bySet).sort().forEach(function (set) {
      var guids = bySet[set], cs = {}; guids.forEach(function (g) { cs[occToDrawn(clsOf[g]) || '?'] = 1; });
      var k = Object.keys(cs);
      if (k.length !== 1 || k[0] === '?') { skip(k.length > 1 ? 'layer-set-mixed-classes' : 'layer-set-not-a-drawn-class'); return; }
      if (/^#\d+$/.test(set)) { skip('layer-set-unnamed'); return; }
      out.push(entry(k[0], set, set, guids, { model: model, layer_set: set, type_name: set }));
    });
    return { entries: out, skipped: skipped };
  }
  // the door / window types (free: the furniture and fixture types) the model states, with their occurrence guids (the scene half builds the entries)
  function componentTypes(db, free) {
    var clsOf = function (c) { return free ? (FREE[c] ? c : null) : (COMP[TYPE_TO[c]] ? TYPE_TO[c] : null); };
    if (!has(db, 'element_type_def') || !has(db, 'element_type')) return [];
    return q(db, 'SELECT type_guid, type_class, name FROM element_type_def').filter(function (d) { return clsOf(d[1]); }).map(function (d) {
      return { cls: clsOf(d[1]), type_guid: d[0], type_class: d[1], name: d[2] != null ? String(d[2]) : d[1] + ' ' + d[0],
        guids: q(db, "SELECT guid FROM element_type WHERE type_guid='" + esc(d[0]) + "' ORDER BY guid").map(function (v) { return v[0]; }) };
    }).filter(function (t) { return t.guids.length; });
  }
  function dimsOf(ob) { var dx = Math.abs(ob.c2[0] - ob.c1[0]), dy = Math.abs(ob.c2[1] - ob.c1[1]), dz = Math.abs(ob.c2[2] - ob.c1[2]); return [r6(Math.max(dx, dy)), r6(dz)]; }

  // ── browser: the store (IndexedDB), the scene half, the panel, the placement ──
  var DBN = 'bimootb-modeller-palette', ST = 'palette', _cache = null, _readyP = null;
  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST, { keyPath: 'key' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) { return idb().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(ST, mode), s = t.objectStore(ST), out = fn(s); t.oncomplete = function () { d.close(); res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { d.close(); rej(t.error); }; }); }); }
  function readAll() { return tx('readonly', function (s) { return s.getAll(); }); }
  function ready() { return Promise.all([readyStore(), loadShipped()]).then(function (r) { return r[0]; }); }
  function readyStore() {
    if (_cache) return Promise.resolve(_cache);
    if (!_readyP) _readyP = readAll().then(function (a) { _cache = (a || []).sort(sortE); console.log(TAG + ' store entries=' + _cache.length + ' (IndexedDB ' + DBN + '/' + ST + ')'); return _cache; }, function (e) { _readyP = null; console.warn(TAG + ' store unreadable: ' + (e && e.message || e)); _cache = []; return _cache; });
    return _readyP;
  }
  function sortE(a, b) { return (ORDER.indexOf(a.cls) - ORDER.indexOf(b.cls)) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }
  // ── the shipped library (SPEC_PALETTE_LIBRARY.md §2a B, C — Witness: W-PALETTE-LIBRARY): read beside the user's store, never copied into it ──
  var _lib = [], _libInfo = null, _libP = null;
  function typedOf64(s, T) { var b = atob(s), u = new Uint8Array(b.length), i; for (i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }
  function loadShipped() {
    if (_libP) return _libP;
    var t0 = performance.now();
    _libP = fetch(API.libSrc).then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); }).then(function (J) {
      J.entries.forEach(function (e) { e.origin = 'library'; if (e.mesh) { e.mesh.v = typedOf64(e.mesh.v, Float32Array); e.mesh.f = typedOf64(e.mesh.f, Uint32Array); } });
      _lib = J.entries.sort(sortE); _libInfo = { notice: J.notice, sources: J.sources, left: J.left };
      console.log(TAG + '-LIBRARY entries=' + _lib.length + ' doors=' + shippedEntries('IfcDoorType').length + ' windows=' + shippedEntries('IfcWindowType').length + ' from=' + J.sources.map(function (s) { return s.model; }).join(',') + ' ms=' + Math.round(performance.now() - t0));
    }).catch(function (e) { _libP = null; console.warn(TAG + '-LIBRARY not loaded: ' + (e && e.message || e) + ' (your own types only; tried again at the next opening)'); });
    return _libP;
  }
  // the shipped entries the user has not added himself (his own copy of the same key hides the shipped one)
  function shippedEntries(cls) { return _lib.filter(function (e) { return (!cls || e.cls === cls) && !(_cache || []).some(function (m) { return m.key === e.key; }); }); }
  function cached(cls) { return (_cache || []).filter(function (e) { return !cls || e.cls === cls; }); }
  function get(key) { return (_cache || []).find(function (e) { return e.key === key; }) || _lib.find(function (e) { return e.key === key; }) || null; }

  // the doors / windows of a type read as SOURCE records from the hole in their wall's own mesh (host_hole.js), in the wall's own frame; upright parts only. host = {part guid: wall guid}
  function holeRecords(guids, fbg, host, ID) {
    var H = window.HostHole, out = [], no = {}, meshAt = function (f) { var m = window.Bonsai.meshFor(f), g = m && m.geometry, p = g && g.attributes.position.array; if (!p) return null; var i = g.index ? g.index.array : null; if (!i) { i = new Uint32Array(p.length / 3); for (var k = 0; k < i.length; k++) i[k] = k; } return { p: p, i: i }; };
    guids.forEach(function (g) {
      var f = fbg[g], w = host[g] != null ? fbg[host[g]] : null, bad = function (k, why) { no[k] = why; }; if (f == null) return;
      if (w == null) return bad('no-wall', 'the model names no wall that holds it');
      var P = ID._insertParams(f), pl = P.placement, tk = window.DoorFlip ? window.DoorFlip.carried(f, P) : {}; if (tk.swing) P.swing = tk.swing; if (!pl || !P.realGeomHash) return bad('source-no-real-mesh', 'it has no real mesh');
      if (pl.rotX || pl.rotY) return bad('source-tilted', 'each of its parts here is tilted');
      var a = meshAt(w), b = meshAt(f), r = a && b ? H.read(a, b) : { ok: false, reason: 'no-mesh', why: 'its wall is not drawn' }; if (!r.ok) return bad(r.reason, r.why);
      var c = Math.cos(r.yaw), s = Math.sin(r.yaw), x = pl.x - r.origin[0], y = pl.y - r.origin[1];
      out.push(Object.assign(tk.flip ? { flip: tk.flip } : {}, { params: Object.assign({}, P, { placement: { x: c * x + s * y, y: c * y - s * x, z: pl.z, rot: (Math.round(((pl.rot || 0) - r.yaw * 180 / Math.PI) * 1e6) / 1e6 + 720) % 360 } }), fillingBox: r.fillingBox, hostBox: r.hostBox, openingBox: r.openingBox, cls: P.ifc_class, guid: g }));
    });
    return { records: out, refused: no };
  }
  // the door / window entries, from the scene (the planner's own source checks) — browser only
  function componentEntries(db, model) {
    var out = [], skipped = {}, skip = function (k) { skipped[k] = (skipped[k] || 0) + 1; };
    var ID = window.Bonsai && window.Bonsai.itemdrag, L = window.Bonsai && window.Bonsai.library, fbg = window.__arcFidByGuid || {};
    var host = {}, nameOf = {}; if (has(db, 'rel_fills_host')) q(db, 'SELECT filling_guid, host_guid FROM rel_fills_host').forEach(function (v) { host[v[0]] = v[1]; });
    q(db, "SELECT guid, element_name FROM elements_meta WHERE ifc_class IN ('IfcDoor', 'IfcWindow')").forEach(function (v) { nameOf[v[0]] = v[1]; });
    // each part's own floor level, where the model states it: a wall often starts below the floor or runs through several, so the height a part keeps is the one above its FLOOR (§2a E)
    var level = {}; if (has(db, 'storey_elevation')) q(db, 'SELECT m.guid, s.placement_z_m FROM elements_meta m JOIN storey_elevation s ON s.name = m.storey WHERE s.placement_z_m IS NOT NULL').forEach(function (v) { level[v[0]] = +v[1]; });
    var overFloor = function (R, g) { var z = level[g], b = R.hostBox; if (z != null && z >= b[4] - 1e-3 && z < b[5] && z <= Math.min(R.openingBox.c1[2], R.openingBox.c2[2]) + 1e-3) { R.hostBox = b.slice(); R.hostBox[4] = z; } return R; };
    var read = null, noPlanner = { ok: false, refusal: { kind: 'no-planner' } };   // one planner context for every occurrence (SPEC_PALETTE_LIBRARY.md §1 L0a)
    componentTypes(db).forEach(function (t) {
      var fids = t.guids.map(function (g) { return fbg[g]; }).filter(function (f) { return f != null; });
      if (!fids.length) { skip('type-not-in-scene'); return; }
      var rec = null, firstRefusal = null, sameBox = 0, otherBox = 0, base = null;
      fids.forEach(function (f) {
        if (!read) read = ID && ID.sourceReader ? ID.sourceReader() : function () { return noPlanner; };
        var r = read(f);
        if (!r.ok) { if (!firstRefusal) firstRefusal = r.refusal; return; }
        var d = dimsOf(r.record.openingBox);
        if (!rec) { rec = overFloor(Object.assign({}, r.record), t.guids.filter(function (g) { return fbg[g] === f; })[0]); base = d; sameBox++; } else if (Math.abs(d[0] - base[0]) <= 1e-3 && Math.abs(d[1] - base[1]) <= 1e-3) sameBox++; else otherBox++;
      });
      var e = { cls: t.cls, kind: 'component', name: t.name, n: t.guids.length, source: { model: model, type_guid: t.type_guid, type_class: t.type_class, type_name: t.name } };
      var en = String(nameOf[t.guids[0]] || ''), cut = en.indexOf(':' + t.name); if (cut > 0 && en.slice(0, cut) !== t.name) e.family = en.slice(0, cut);
      if (!rec && window.HostHole) {   // no opening box stated: the hole in the wall it stands in (SPEC_PALETTE_LIBRARY.md §2a A); the commonest size of the type
        var K = holeRecords(t.guids, fbg, host, ID), size = function (r) { return dimsOf(r.openingBox).map(function (v) { return v.toFixed(3); }).join('x'); }, by = {}, top = null;
        K.records.forEach(function (r) { var k = size(r); by[k] = (by[k] || 0) + 1; if (!top || by[k] > by[top]) top = k; });
        if (top) { rec = K.records.filter(function (r) { return size(r) === top; })[0]; overFloor(rec, rec.guid); delete rec.guid; sameBox = by[top]; otherBox = K.records.length - by[top]; e.opening = { method: 'host-hole' }; }
        else { var kr = Object.keys(K.refused)[0]; if (kr) firstRefusal = { kind: kr + ': ' + K.refused[kr] }; }
      }
      var anyHash = null; fids.some(function (f) { var P = ID && ID._insertParams ? ID._insertParams(f) : {}; if (P && P.realGeomHash) { anyHash = P.realGeomHash; return true; } return false; });
      var hash = rec ? rec.params.realGeomHash : anyHash, mesh = hash && L && L.realGeometryEntry ? L.realGeometryEntry(hash) : null;
      if (!mesh) { e.greyed = 'entry-no-real-mesh'; e.why = 'no occurrence of it has a registered real mesh (LOD400 or refuse)'; e.key = keyOf([t.cls, t.name, null]); out.push(e); return; }
      e.mesh = { hash: mesh.hash, v: new Float32Array(mesh.v), f: new Uint32Array(mesh.f), bbox: mesh.bbox, anchorOffset: mesh.anchorOffset || [0, 0, 0], layers: mesh.layers || null, uncut: !!mesh.uncut };
      e.params = { realGeomHash: hash, ifc_class: COMP[t.cls] };
      if (!rec) { e.greyed = 'entry-no-opening'; e.why = 'no occurrence has its own opening (' + (firstRefusal ? firstRefusal.kind : 'none') + '): it can be placed free, not into a wall'; }
      else { e.record = JSON.parse(JSON.stringify(rec)); delete e.record.from; e.params.bbox = rec.params.bbox || null; e.params.opening = dimsOf(rec.openingBox); e.openingSame = sameBox; e.openingOther = otherBox; if (e.cls === 'IfcDoorType') e.swing = rec.params.swing ? rec.params.swing.operation_type : null; }
      e.key = keyOf([t.cls, t.name, hash]);
      out.push(e);
    });
    return { entries: out, skipped: skipped };
  }

  // the furniture / fixture entries: the first upright occurrence with a registered real mesh gives the mesh, colour, class and pose; none: greyed
  function freeEntries(db, model) {
    var types = componentTypes(db, true), ID = window.Bonsai && window.Bonsai.itemdrag, L = window.Bonsai && window.Bonsai.library, fbg = window.__arcFidByGuid || {}, box = types.length && ID ? ID._buildBoxByFid() : {}, nameOf = {};
    if (types.length) q(db, 'SELECT guid, element_name FROM elements_meta').forEach(function (v) { nameOf[v[0]] = v[1]; });
    return types.map(function (t) {
      // the type's name is often a size alone ('800 mm'): its parts' own names state the family before it ('M_Tall Cabinet:800 mm:157200')
      var en = String(nameOf[t.guids[0]] || ''), cut = en.indexOf(':' + t.name), fam = cut > 0 ? en.slice(0, cut) : null;
      var e = { cls: t.cls, kind: 'component', free: true, name: fam && fam !== t.name ? fam + ':' + t.name : t.name, n: t.guids.length, params: {}, source: { model: model, type_guid: t.type_guid, type_class: t.type_class, type_name: t.name } }, tilted = 0, P = null, fb = null, mesh = null;
      t.guids.some(function (g) {
        var f = fbg[g], p = f != null && ID ? ID._insertParams(f) : null, m = p && p.realGeomHash ? L.realGeometryEntry(p.realGeomHash) : null; if (!m || !box[f] || !p.placement) return false;
        if (p.placement.rotX || p.placement.rotY) { tilted++; return false; }
        P = p; fb = box[f]; mesh = m; return true;
      });
      if (!P) { e.greyed = tilted ? 'entry-tilted' : 'type-not-in-scene'; e.why = tilted ? 'each of its parts here is tilted: no upright one to copy' : 'no part of it is drawn here with a real mesh (LOD400 or refuse)'; }
      else {
        e.mesh = { hash: mesh.hash, v: new Float32Array(mesh.v), f: new Uint32Array(mesh.f), bbox: mesh.bbox, anchorOffset: mesh.anchorOffset || [0, 0, 0], layers: mesh.layers || null, uncut: !!mesh.uncut };
        e.params = { realGeomHash: P.realGeomHash, ifc_class: P.ifc_class || 'IfcFurnishingElement', bbox: P.bbox || null }; e.record = JSON.parse(JSON.stringify({ params: P, fillingBox: fb }));
      }
      e.key = keyOf([t.cls, e.name, e.mesh ? e.mesh.hash : null]); return e;
    });
  }

  // §2d A (SPEC_DESIGNER_PARITY.md — Witness: W-COLUMN-BEAM): the column and beam sections the model holds, by family and size name (the files write one type per piece). Each
  // piece's mesh is cut at mid-length (section_geom.js); the shape most pieces of the name share is the section; fewer than half: YELLOW. The meshes: the served geometry
  // file kept since Open, else the opened database itself (a user's own IFC).
  function sectionEntries(db, model) {
    var SG = window.SectionGeom, RG = window.RealGeometry, out = [], skipped = {}, by = {}, g = null;
    if (!SG || !RG || !has(db, 'element_instances')) return { entries: out, skipped: skipped };
    q(db, "SELECT m.element_name, i.geometry_hash, m.ifc_class FROM elements_meta m JOIN element_instances i ON i.guid = m.guid WHERE m.ifc_class IN ('IfcColumn', 'IfcBeam') ORDER BY m.guid").forEach(function (v) { var n = v[2] + '|' + String(v[0] || v[2].slice(3)).replace(/:\d+$/, ''); (by[n] = by[n] || []).push(v[1]); });
    var names = Object.keys(by).sort(); if (!names.length) return { entries: out, skipped: skipped };
    if (window.__dwGeoBuf) g = new window.SQL.Database(new Uint8Array(window.__dwGeoBuf));
    var all = {}, geo, memo = {}; names.forEach(function (n) { by[n].forEach(function (h) { if (h) all[h] = 1; }); });
    try { geo = RG.resolveHashes(g || db, Object.keys(all)); } finally { if (g) g.close(); }
    names.forEach(function (k) {
      var beam = k.indexOf('IfcBeam|') === 0, n = k.slice(k.indexOf('|') + 1), L = by[k].map(function (h) { var m = (beam ? 'b' : 'c') + h; return memo[m] || (memo[m] = geo[h] ? (beam ? SG.beamSection(geo[h].positions, geo[h].faces) : SG.sectionOf(geo[h].positions, geo[h].faces, 2)) : { ok: false, reason: 'no-mesh' }); }), G = SG.pick(L), e = { cls: beam ? 'IfcBeamType' : 'IfcColumnType', kind: 'section', name: n, n: L.length, params: {}, source: { model: model, type_name: n } };
      if (!G.length) { e.greyed = L.every(function (s) { return s.reason === 'no-mesh'; }) ? 'entry-no-real-mesh' : 'section-not-closed'; e.why = 'no piece of it gives a closed section when cut at mid-length'; }
      else { var s = G[0].s; e.params.section = { name: n, b: r6(s.b), d: r6(s.d), rings: s.rings.map(function (r) { return r.map(function (p) { return [r6(p[0]), r6(p[1])]; }); }) }; e.agree = G[0].n; if (2 * e.agree < L.length) e.yellow = true; }
      e.key = keyOf([e.cls, n, e.params.section || null]); out.push(e);
    });
    return { entries: out, skipped: skipped };
  }

  // "Add this model's types to my palette"
  async function addModelTypes() {
    var t0 = performance.now(), OB = window.OpenBuildingDb, db = OB ? await OB.get() : null, model = window.__dwName || null;
    if (!db) { console.log(TAG + '-REFUSE reason=no-model (no opened building: open a model first)'); return { ok: false, reason: 'no-model', why: 'open a model first: its types are read from its own database' }; }
    if (window.Bonsai.holeLib) await window.Bonsai.holeLib(); if (window.Bonsai.flipLib) await (await window.Bonsai.flipLib()).ready();
    var tp = [performance.now()], mark = function () { tp.push(performance.now()); };
    var D = drawnEntries(db, model); mark(); var C = componentEntries(db, model); mark(); var all = D.entries.concat(C.entries, freeEntries(db, model)); mark(); if (window.Bonsai.wallGeom) await window.Bonsai.wallGeom(); all = all.concat(sectionEntries(db, model).entries); mark();
    if (!all.length) { console.log(TAG + '-REFUSE reason=no-types-in-model model=' + model + ' skipped=' + JSON.stringify(Object.assign({}, D.skipped, C.skipped)) + ' (nothing added)'); return { ok: false, reason: 'no-types-in-model', why: 'this model states no type, no layer set and no door / window type' }; }
    await readyStore();
    var had = {}; (_cache || []).forEach(function (e) { had[e.key] = 1; });
    var now = new Date().toISOString(); all.forEach(function (e) { e.added = now; });
    await tx('readwrite', function (s) { all.forEach(function (e) { s.put(e); }); return null; });
    _cache = null; _readyP = null; await readyStore(); mark();
    console.log(TAG + '-ADD-PHASE model=' + model + ' open=' + Math.round(tp[0] - t0) + ' drawnEntries=' + Math.round(tp[1] - tp[0]) + ' componentEntries=' + Math.round(tp[2] - tp[1]) + ' freeEntries=' + Math.round(tp[3] - tp[2]) + ' sections=' + Math.round(tp[4] - tp[3]) + ' store=' + Math.round(tp[5] - tp[4]) + ' (ms)');
    var byClass = {}, greyed = {}, fresh = 0, verts = 0;
    all.forEach(function (e) { byClass[e.cls] = (byClass[e.cls] || 0) + 1; if (e.greyed) greyed[e.greyed] = (greyed[e.greyed] || 0) + 1; if (!had[e.key]) fresh++; if (e.mesh) verts += e.mesh.v.length / 3; });
    var ms = Math.round(performance.now() - t0);
    var line = TAG + '-ADD model=' + model + ' entries=' + all.length + ' new=' + fresh + ' byClass=' + JSON.stringify(byClass) + ' greyed=' + JSON.stringify(greyed) + ' skipped=' + JSON.stringify(Object.assign({}, D.skipped, C.skipped)) +
      ' meshVerts=' + verts + ' store=' + _cache.length + ' ms=' + ms;
    console.log(line);
    paint(); if (window.DesignerWall && window.DesignerWall._fillTypes) window.DesignerWall._fillTypes();
    return { ok: true, entries: all.length, fresh: fresh, byClass: byClass, greyed: greyed, ms: ms, line: line };
  }

  // the GEOM_TYPE row a first use writes (§4 shape; source names the model, the stated type and the palette entry)
  function typeRow(e, typed) {
    typed = typed || {};
    var P = {};
    if (e.kind === 'section') { if (!e.params.section) return { ok: false, reason: e.greyed || 'no-section', why: e.name + ': ' + e.why }; P.section = e.params.section; }
    else if (e.kind === 'drawn') {
      if (e.params.layers) P.layers = e.params.layers.map(function (l) { return { material: l.material, thickness: l.thickness }; });
      else if (+typed.thickness > 0) P.thickness = +typed.thickness;
      else return { ok: false, reason: 'no-thickness', why: e.name + ' states no layers: type a thickness first' };
      if (e.params.height > 0) P.height = e.params.height; else if (+typed.height > 0) P.height = +typed.height;
    } else { P.realGeomHash = e.params.realGeomHash; P.ifc_class = e.params.ifc_class; if (e.params.bbox) P.bbox = e.params.bbox; if (e.params.opening) P.opening = e.params.opening; }
    var src = Object.assign({}, e.source || {}, { palette: e.key, opening: e.opening ? e.opening.method : null });
    Object.keys(src).forEach(function (k) { if (src[k] == null) delete src[k]; });
    return { ok: true, row: { cls: e.cls, kind: e.kind, name: e.name, params: P, source: src } };
  }
  // the model's type row for a palette entry (its first use already written), or null
  function modelTypeOf(key, ops) {
    var DP = window.DesignerParam; if (!DP) return null;
    var I = DP.index(ops || DP.liveOps()), found = null;
    I.defs.forEach(function (o, k) { var P = DP.par(o); if (P && P.source && P.source.palette === key) found = k; });
    return found;
  }

  // ── the door / window from a type: a click on a wall ──
  var _ui = null, _ctx = null, placing = null;
  function meshOf(e) { var m = e.mesh; return { hash: m.hash, v: m.v instanceof Float32Array ? m.v : new Float32Array(m.v), f: m.f instanceof Uint32Array ? m.f : new Uint32Array(m.f), bbox: m.bbox, anchorOffset: m.anchorOffset, layers: m.layers, uncut: m.uncut }; }
  // §6b: a part on a surface: its underside on the point, its plan centre at it, turned `rot` degrees from its source's pose. hit = {fid|null, point, normal|null}
  async function placeFreeAt(key, hit, rot) {
    var t0 = performance.now(), e = get(key), B = window.Bonsai, O = B.oplog, L = B.library;
    function refuse(reason, why) { console.log(TAG + '-REFUSE reason=' + reason + ' entry=' + key + ' target=' + hit.fid + ' — ' + why + ' (nothing committed)'); if (_ctx && _ctx.setStat) _ctx.setStat('Palette: ' + why); return { ok: false, reason: reason, why: why }; }
    if (!e || !e.free) return refuse('no-entry', 'palette entry ' + key + ' is not a part placed on a surface');
    if (e.greyed || !e.mesh) return refuse(e.greyed || 'entry-no-real-mesh', e.name + ': ' + e.why);
    if (hit.normal && !(hit.normal[2] > 0.999)) return refuse('not-a-level-surface', 'click a level surface: ' + e.name + ' stands on it (a wall face or a slope cannot carry it)');
    var DP = await B.paramLib(), typeKey = modelTypeOf(key), mesh = meshOf(e); if (!L.hasRealGeometry(mesh.hash)) L.registerRealGeometry([mesh]);
    var b = e.record.fillingBox, id = await _ctx.nextOpId(), on = hit.fid != null ? DP.rowOf(hit.fid, DP.liveOps()) : null;
    var row = B.itemdrag.placedCopy(e.record, [hit.point[0], hit.point[1], hit.point[2] + (b[5] - b[4]) / 2], rot || 0, on ? DP.par(on).level : null); row.provenance = 'palette:' + key;
    var ops = [{ op_type: 'GEOM_INSERT', params: row }]; row.typeRef = typeKey != null ? +typeKey : id + 1;
    if (typeKey == null) ops.push({ op_type: 'GEOM_TYPE', params: Object.assign({ key: id + 1 }, typeRow(e).row) });
    O.storeRealGeometry([mesh]);   // §L35, as a door: the log names this mesh
    var r = await O.commitGesture(ops), ids = (r && r.ids) || [];
    if (ids.length !== ops.length || ids[0] !== id) { await O.undo(); console.error(TAG + '-REFUSE ids ' + JSON.stringify(ids) + ' != [' + id + '..] — undone'); return { ok: false, reason: 'ids-not-contiguous' }; }
    console.log(TAG + '-PART commit gid=' + r.gid + ' ids=' + ids.join(',') + ' type=' + (typeKey != null ? '#' + typeKey : 'new#' + (id + 1)) + ' entry=' + key + ' "' + e.name + '" from=' + (e.source && e.source.model) + ' on=' + (hit.fid != null ? '#' + hit.fid : 'ground') +
      ' at=' + hit.point.map(function (v) { return (+v).toFixed(3); }).join(',') + ' rot=' + (rot || 0) + ' mesh=' + mesh.hash + ' ms=' + Math.round(performance.now() - t0) + ' verify=' + r.verify);
    if (_ctx.syncHistory) _ctx.syncHistory();
    if (_ctx.setStat) _ctx.setStat('placed ' + e.name + ' as #' + ids[0] + ' (click again for another, R turns it, Esc stops)');
    return { ok: true, ids: ids, gid: r.gid, newType: typeKey == null };
  }
  async function placeAt(key, targetFid, pick) {
    var t0 = performance.now(), e = get(key), B = window.Bonsai, O = B.oplog, L = B.library;
    function refuse(reason, why) { console.log(TAG + '-REFUSE reason=' + reason + ' entry=' + key + ' target=' + targetFid + ' — ' + why + ' (nothing committed)'); if (_ctx && _ctx.setStat) _ctx.setStat('Palette: ' + why); return { ok: false, reason: reason, why: why }; }
    if (!e) return refuse('no-entry', 'palette entry ' + key + ' is not in the store');
    if (e.greyed === 'entry-no-real-mesh' || !e.mesh) return refuse('entry-no-real-mesh', e.name + ': no real mesh was extracted for it (LOD400 or refuse)');
    if (e.greyed === 'entry-no-opening' || !e.record) return refuse('entry-no-opening', e.name + ': no occurrence had its own opening — it can be placed free, not into a wall');
    await B.paramLib();
    var typeKey = modelTypeOf(key), mesh = meshOf(e);
    var regNew = !L.hasRealGeometry(mesh.hash);
    if (regNew) L.registerRealGeometry([mesh]);
    var firstId = await _ctx.nextOpId(), rec = JSON.parse(JSON.stringify(e.record)); rec.from = { palette: key };
    var plan = B.itemdrag.planInsertWithOpeningFrom(rec, targetFid, pick, firstId);
    if (!plan.ok) { if (regNew) L.releaseRealGeometry([mesh.hash]); return refuse(plan.refusal.kind, plan.refusal.why); }
    var lk = B.relations.linkOp(firstId, targetFid, 'fills-opening', firstId + 1, { childNew: true });
    var gops = plan.ops.concat(lk.ok ? [lk.op] : []), tAt = null;
    if (typeKey == null) { var tr = typeRow(e); tAt = firstId + gops.length; gops.push({ op_type: 'GEOM_TYPE', params: Object.assign({ key: tAt }, tr.row) }); }
    gops[0].parameters.typeRef = typeKey != null ? +typeKey : tAt;
    O.storeRealGeometry([mesh]);   // §L35: the model's log names this mesh, so a reload / a Native .db folds it with the source model closed
    var r = await O.commitGesture(gops), ids = (r && r.ids) || [];
    if (ids.length !== gops.length || ids[0] !== firstId) { await O.undo(); console.error(TAG + '-REFUSE ids ' + JSON.stringify(ids) + ' != [' + firstId + '..] — undone'); return { ok: false, reason: 'ids-not-contiguous' }; }
    var ms = Math.round(performance.now() - t0);
    console.log(TAG + '-DOOR commit gid=' + r.gid + ' ids=' + ids.join(',') + ' rows=' + gops.map(function (o) { return o.op_type; }).join('+') + ' type=' + (typeKey != null ? '#' + typeKey : 'new#' + tAt) + ' entry=' + key + ' "' + e.name + '" from=' + (e.source && e.source.model) +
      ' target=#' + targetFid + ' rot=' + plan.rotDeg + ' centre=' + plan.centre.map(function (v) { return v.toFixed(3); }).join(',') + ' void=' + JSON.stringify(plan.void) + ' mesh=' + mesh.hash + (regNew ? ' (registered from the palette)' : ' (already registered)') + ' ms=' + ms + ' verify=' + r.verify);
    if (_ctx.syncHistory) _ctx.syncHistory();
    if (_ctx.setStat) _ctx.setStat('placed ' + e.name + ' as #' + ids[0] + ' in wall #' + targetFid + ' with its opening (Ctrl+Z undoes it)');
    stopPlacing(true);
    return Object.assign({ ok: true, ids: ids, gid: r.gid, typeKey: typeKey != null ? +typeKey : tAt, newType: typeKey == null, ms: ms }, plan);
  }
  function startPlacing(key) {
    var e = get(key); if (!e) return false;
    if (window.DesignerWall && window.DesignerWall.active) window.DesignerWall.toggle(false);   // one mode at a time: the Wall tool would take the wall click
    placing = { key: key, free: !!e.free, rot: 0 }; paint();
    if (_ctx && _ctx.applyCursor) _ctx.applyCursor();
    console.log(TAG + ' placing armed entry=' + key + ' "' + e.name + '"');
    if (_ctx && _ctx.setStat) _ctx.setStat(e.free ? 'Palette: click a floor or other level surface to place ' + e.name + ' (R turns it, Esc stops)' : 'Palette: click a wall to place ' + e.name + ' with its opening (Esc cancels)');
    return true;
  }
  function stopPlacing(quiet) { if (!placing) return; placing = null; paint(); if (_ctx && _ctx.applyCursor) _ctx.applyCursor(); if (!quiet) { console.log(TAG + ' placing cancelled (nothing committed)'); if (_ctx && _ctx.setStat) _ctx.setStat('Palette: cancelled'); } }

  // ── the panel ──
  function fmt(v) { return (Math.round(v * 1000) / 1000).toString(); }
  function describe(e) {
    if (e.kind === 'section') return (e.params.section ? fmt(e.params.section.b) + ' × ' + fmt(e.params.section.d) + ' m' + (e.params.section.rings.length > 1 ? ' hollow' : '') + ' · ' + e.agree + ' of ' + e.n + ' agree' + (e.yellow ? ': check it, or type one' : '') : e.n + ' pieces') + ' · in ' + (e.source && e.source.model || '?');
    if (e.kind === 'drawn') return (e.params.layers ? fmt(e.params.thickness) + ' m · ' + e.params.layers.length + ' layer' + (e.params.layers.length > 1 ? 's' : '') : 'no layers') + (e.params.height ? ' · h ' + fmt(e.params.height) + ' (from ' + e.heightFrom + ')' : '') + ' · ' + e.n + ' in ' + (e.source && e.source.model || '?');
    return (e.params && e.params.opening ? fmt(e.params.opening[0]) + ' × ' + fmt(e.params.opening[1]) + ' m' + (e.record && e.record.hostBox ? ' · from a ' + fmt(Math.min(e.record.hostBox[1] - e.record.hostBox[0], e.record.hostBox[3] - e.record.hostBox[2])) + ' m wall' : '') : '') + (e.mesh ? ' · mesh ' + (e.mesh.v.length / 3) + ' v' : '') + ' · ' + e.n + ' in ' + (e.source && e.source.model || '?') + (e.openingOther ? ' · ' + e.openingOther + ' with another opening' : '');
  }
  var _open = {};
  function paint() {
    if (!_ui) return;
    var L = cached(), S = shippedEntries(), h = '';
    if (!L.length && !S.length) h = '<div class="pal-empty" style="opacity:.75;padding:6px 2px">Empty. Open a model, then add its types.</div>';
    function palRows(list) { return list.map(function (e) {
      var on = placing && placing.key === e.key;
      return '<div class="pal-row" data-key="' + e.key + '" data-cls="' + e.cls + '" title="' + String(e.greyed ? e.why : e.name).replace(/"/g, '&quot;') + '" style="padding:4px 6px;border-radius:5px;cursor:pointer;' + (e.greyed ? 'opacity:.45;' : '') + (on ? 'background:#2d5a8a;' : '') + (e.yellow ? 'color:#e6c84f;' : '') + '">' +
        '<div>' + String((e.family ? e.family + ': ' : '') + e.name + (e.hand ? ' (other hand)' : '')).replace(/[<&]/g, '') + '</div><div style="font-size:11px;opacity:.7">' + describe(e).replace(/[<&]/g, '') + (e.greyed ? ' · ' + e.greyed : '') + '</div></div>';
    }).join(''); }
    // one list, its kinds under headings that open and close (doors and windows open at first; what the user opened stays open over a repaint)
    function palSection(title, part, list) {
      if (!list.length) return ''; var by = {}; list.forEach(function (e) { (by[e.cls] = by[e.cls] || []).push(e); });
      return '<div class="pal-part" style="margin:10px 0 2px;font-weight:700">' + title + '</div>' + ORDER.filter(function (c) { return by[c]; }).map(function (c) { var id = part + ':' + c; return '<details data-id="' + id + '"' + (id in _open ? (_open[id] ? ' open' : '') : part === 'mine' || COMP[c] ? ' open' : '') + '><summary class="pal-h" style="margin:6px 0 3px;font-weight:600;opacity:.85;cursor:pointer">' + (LABEL[c] || c) + ' (' + by[c].length + ')</summary>' + palRows(by[c]) + '</details>'; }).join('');
    }
    h += palSection('Your types', 'mine', L) + palSection('Library', 'lib', S);
    if (S.length && _libInfo) h += '<div class="pal-notice" style="font-size:11px;opacity:.65;margin-top:8px">' + _libInfo.notice.replace(/[<&]/g, '') + '</div>';
    _ui.list.innerHTML = h;
  }
  // ── §4a L3a "Find on…" (prompts/SPEC_PALETTE_LIBRARY.md §4a — Witness: W-PALETTE-LINKOUT): the providers' OWN pages, opened in a new tab by the user;
  // the query (kind + a typed size, nothing else) goes on the user's clipboard for the provider's own search box. Nothing is fetched by the Modeller.
  // Each URL is the one the provider's terms allow (§4a: NBS — home page only; BIMobject — a category page where one was confirmed, else home).
  var FIND = [
    { key: 'nbs', label: 'NBS Source', url: function () { return 'https://source.thenbs.com/'; } },
    { key: 'bimobject', label: 'BIMobject', url: function (kind) { return kind === 'door' ? 'https://www.bimobject.com/en/categories/doors/interior-doors' : 'https://www.bimobject.com/en'; } }
  ];
  var FIND_KINDS = { door: 'door', window: 'window', wall: 'wall type' };
  // the query: kind + an optional "w x h" (mm) — anything else is refused (never a model name, a GlobalId or other text)
  function findQuery(kind, size) {
    if (!FIND_KINDS[kind]) return { ok: false, reason: 'kind', why: 'pick door, window or wall type' };
    var s = String(size || '').trim(); if (!s) return { ok: true, q: FIND_KINDS[kind] };
    var m = /^(\d{2,5})\s*[x×*]\s*(\d{2,5})$/i.exec(s); if (!m) return { ok: false, reason: 'size', why: 'size as w x h in mm, e.g. 900 x 2100 (nothing else is sent)' };
    return { ok: true, q: FIND_KINDS[kind] + ' ' + (+m[1]) + ' × ' + (+m[2]) + ' mm' };
  }
  function findOn(provider, kind, size) {
    var P = FIND.filter(function (f) { return f.key === provider; })[0], Q = findQuery(kind, size);
    if (!P || !Q.ok) { console.log(TAG + '-FIND-REFUSE reason=' + (P ? Q.reason : 'provider') + ' — ' + (P ? Q.why : 'no such provider') + ' (nothing opened)'); if (_ctx && _ctx.setStat) _ctx.setStat('Find on: ' + (P ? Q.why : 'no such provider')); return { ok: false, reason: P ? Q.reason : 'provider' }; }
    var url = P.url(kind);
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(Q.q).catch(function () {}); } catch (e) { /* the query is also on the status line */ }
    window.open(url, '_blank', 'noopener');
    console.log(TAG + '-FIND provider=' + P.key + ' kind=' + kind + ' url=' + url + ' query="' + Q.q + '" (a new tab; the query is on your clipboard for their search box; nothing fetched here)');
    if (_ctx && _ctx.setStat) _ctx.setStat('Find on ' + P.label + ': opened in a new tab — paste "' + Q.q + '" into its search; download an .ifc there, then Add types from a file');
    return { ok: true, url: url, q: Q.q };
  }
  function findPaint() { if (_ui && _ui.find) _ui.find.style.display = navigator.onLine === false ? 'none' : 'flex'; }
  // the panel sits LEFT of the toolbar's right-edge pill column (right:70px, the Open / Export menus' own rule) and below its top row (top:64px), so it
  // never covers a toolbar button (measured 2026-12-13: at right:12px it lay over the rail's column and took the clicks meant for the Wall tool's mode pill)
  function mkUi() {
    if (_ui) return _ui;
    var p = document.createElement('div'); p.id = 'palette-panel';
    p.style.cssText = 'position:fixed;right:70px;top:64px;width:290px;max-height:calc(100vh - 160px);overflow:auto;background:#1e2430;color:#e6e9ef;border:1px solid #3a4456;border-radius:8px;padding:8px 10px;font:12px system-ui,sans-serif;z-index:41;display:none;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    p.innerHTML = '<div style="display:flex;align-items:center;gap:6px"><b style="flex:1">Palette</b><button id="pal-add" title="Add the types the open model states (its wall types and layer sets, door and window types with their real meshes) to your palette">Add this model\'s types</button></div>' +
      '<div id="pal-find" style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:6px" title="Find on… opens a free library\'s own page in a new tab (you sign in and download there with your own account); the kind and size you type go on your clipboard for its search box. Nothing is fetched or shared by the Modeller.">' +
      '<span style="opacity:.8">Find on…</span><select id="pal-find-kind"><option value="door">door</option><option value="window">window</option><option value="wall">wall type</option></select>' +
      '<input id="pal-find-size" placeholder="900 x 2100" size="9" title="optional size, w x h in mm">' + FIND.map(function (f) { return '<button class="pal-find-go" data-p="' + f.key + '">' + f.label + '</button>'; }).join('') + '</div><div id="pal-list"></div>';
    document.body.appendChild(p);
    _ui = { panel: p, add: p.querySelector('#pal-add'), list: p.querySelector('#pal-list'), find: p.querySelector('#pal-find') };
    _ui.find.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('.pal-find-go'); if (!b) return; findOn(b.getAttribute('data-p'), p.querySelector('#pal-find-kind').value, p.querySelector('#pal-find-size').value); });
    window.addEventListener('online', findPaint); window.addEventListener('offline', findPaint); findPaint();
    _ui.add.onclick = async function () { var r = await addModelTypes(); if (_ctx && _ctx.setStat) _ctx.setStat(r.ok ? 'Palette: ' + r.entries + ' type(s) from ' + (window.__dwName || 'this model') + ' (' + r.fresh + ' new)' : 'Palette: ' + r.why); };
    _ui.list.addEventListener('toggle', function (ev) { var d = ev.target; if (d.getAttribute && d.getAttribute('data-id')) _open[d.getAttribute('data-id')] = d.open; }, true);
    _ui.list.addEventListener('click', function (ev) {
      var row = ev.target.closest && ev.target.closest('.pal-row'); if (!row) return; var e = get(row.getAttribute('data-key')); if (!e) return;
      console.log(TAG + ' pick entry=' + e.key + ' cls=' + e.cls + ' "' + e.name + '"' + (e.greyed ? ' greyed=' + e.greyed : ''));
      if (DRAWN[e.cls]) { if (e.kind === 'section' && e.greyed) { if (_ctx && _ctx.setStat) _ctx.setStat('Palette: ' + e.name + ' — ' + e.why); return; } stopPlacing(true); if (_ctx && _ctx.useDrawnType) _ctx.useDrawnType(e.key, e.cls); return; }
      if (COMP[e.cls] || e.free) { if (placing && placing.key === e.key) stopPlacing(); else if (e.greyed) { if (_ctx && _ctx.setStat) _ctx.setStat('Palette: ' + e.name + ' — ' + e.why); } else startPlacing(e.key); return; }
    });
    return _ui;
  }
  // toggle(on, ctx): ctx (first call) = { canvas, pickAt(x, y) → {fid, point, normal}, groundAt(x, y) → {fid: null, point}, nextOpId(), setStat, syncHistory, applyCursor, useDrawnType(key, cls), btn }
  function toggle(on, ctx) {
    if (ctx) {
      var first = !_ctx; _ctx = Object.assign(_ctx || {}, ctx);
      if (first && _ctx.canvas) _ctx.canvas.addEventListener('pointerdown', async function (ev) {
        if (!placing || ev.button !== 0 || ev.shiftKey) return;
        var h = _ctx.pickAt(ev.clientX, ev.clientY);
        if (placing.free) { h = h || _ctx.groundAt(ev.clientX, ev.clientY); if (h) await placeFreeAt(placing.key, h, placing.rot); return; }
        if (!h || h.fid == null) { if (_ctx.setStat) _ctx.setStat('Palette: click ON a wall'); return; }
        await placeAt(placing.key, h.fid, h.point);
      });
      if (first) document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && placing) stopPlacing();
        if (/^r$/i.test(ev.key) && placing && placing.free && !ev.ctrlKey && !ev.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((ev.target && ev.target.tagName) || '')) { placing.rot = (placing.rot + 90) % 360; console.log(TAG + ' turn rot=' + placing.rot); if (_ctx && _ctx.setStat) _ctx.setStat('Palette: turned ' + placing.rot + '°'); } });
    }
    mkUi();
    var vis = on == null ? _ui.panel.style.display === 'none' : !!on;
    _ui.panel.style.display = vis ? '' : 'none';
    if (_ctx && _ctx.btn) _ctx.btn.classList.toggle('on', vis);
    if (!vis) stopPlacing(true);
    return ready().then(function () { paint(); console.log(TAG + ' panel ' + (vis ? 'open' : 'closed') + ' entries=' + cached().length + ' library=' + shippedEntries().length); return vis; });
  }

  var API = {
    TAG: TAG, libSrc: 'library/palette_library.json',   // the page sets it with its version code
    keyOf: keyOf, layersOf: layersOf, commonHeight: commonHeight, drawnEntries: drawnEntries, componentTypes: componentTypes, typeRow: typeRow, occToDrawn: occToDrawn, TYPE_TO: TYPE_TO,
    ready: ready, cached: cached, library: shippedEntries, get libraryInfo() { return _libInfo; }, get: get, addModelTypes: addModelTypes, componentEntries: componentEntries, modelTypeOf: modelTypeOf,
    placeAt: placeAt, placeFreeAt: placeFreeAt, _setCtx: function (c) { _ctx = Object.assign(_ctx || {}, c); }, startPlacing: startPlacing, stopPlacing: stopPlacing, toggle: toggle, FIND: FIND, findQuery: findQuery, findOn: findOn,
    get placing() { return placing; }, get open() { return !!(_ui && _ui.panel.style.display !== 'none'); },
    _reset: function () { _cache = null; _readyP = null; },   // the store is read again at the next ready() (a witness)
    _clearStore: function () { return tx('readwrite', function (s) { s.clear(); return null; }).then(function () { _cache = null; _readyP = null; return ready(); }); }
  };
  if (typeof window !== 'undefined' && window.Bonsai) console.log(TAG + ' designer_palette.js loaded on first use');
  return API;
});
