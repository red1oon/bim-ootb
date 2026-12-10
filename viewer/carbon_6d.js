// carbon_6d.js — 6D embodied carbon per EN 15978 stage (the embodied part of whole-life carbon; B6/B7 operational are not computed) (bim-compiler prompts/EU_COMPLIANCE_STATEMENTS.md §5.3 — Witness: W-6D-WLC).
// Replaces bim-compiler scripts/nD_engine.py run_6d_carbon (one factor per IFC class with an assumed spec, ICE v3) for this purpose.
// Per element: material (carbon_map.json rung) -> REAL volume from the mesh (mesh_volume.js fromBlobs, never a bounding box)
// -> × the pack's kgCO2e per m3 for every module the dataset declares (carbon_pack.js). Pure: no DOM / THREE / sql.js.
//
// compute({ elements, geometry, pack, map, meshVolume }) -> result
//   elements: [{ guid, ifc_class, discipline, storey, material_name, geometry_hash }]
//   geometry: function(hash) -> [verticesBlob, facesBlob] | null      (caller's DB; the library DB when the extracted DB has no meshes)
//   pack: carbon_pack.load() result (ok:true); map: carbon_map.json; meshVolume: BimMeshVolume
// result = { lines, elements, totals, coverage, notComputed, release, sha256 }
//   lines: one per (included element, declared module): { guid, ifc_class, discipline, storey, material_name, category, rung, vol_m3,
//          dataset_uuid, module, factor_per_m3, kgco2e }
//   Only map.body_classes are computed (fabric: the mesh body IS the material); other in-scope classes are 'assembly', listed, not computed.
//   The 'material' rung reads elements_meta.material_name = the FIRST recorded material of a layer set (extractor collapses layers),
//   so a layered wall/slab counts as that one material over its whole volume — the report states this.
//   An element is INCLUDED only with a mapped material AND a closed mesh. Open mesh / no geometry / unmapped are counted and listed,
//   never estimated. A module a dataset does not declare is "not computed" for that category, never 0.
//   totals.total = modules A1–C4 (EN 15978 building life cycle); module D is reported separately (beyond the system boundary).
(function (root) {
  var MODULES = ['A1-A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'C1', 'C2', 'C3', 'C4', 'D'];
  function group(m) {
    if (m === 'A1-A3' || m === 'A1' || m === 'A2' || m === 'A3') return 'A1-A3';
    if (m === 'A4' || m === 'A5') return 'A4-A5';
    var c = m.charAt(0); return c === 'B' ? 'B1-B7' : c === 'C' ? 'C1-C4' : c === 'D' ? 'D' : 'other';
  }
  function resolve(el, map, byCat) {
    var name = (el.material_name || '').toLowerCase();
    if (name) for (var i = 0; i < map.materials.length; i++) {
      var m = map.materials[i];
      for (var k = 0; k < m.keywords.length; k++) if (name.indexOf(m.keywords[k]) !== -1) return { rung: 'material', category: m.category, keyword: m.keywords[k] };
    }
    var d = map.class_defaults && map.class_defaults[el.ifc_class];
    if (d && byCat[d]) return { rung: 'class_default', category: d };
    return { rung: 'unmapped', category: null };
  }
  function add(o, k, v) { o[k] = (o[k] || 0) + v; }

  function compute(o) {
    var t0 = Date.now(), map = o.map, pack = o.pack, MV = o.meshVolume;
    var byCat = {}; map.materials.forEach(function (m) { byCat[m.category] = m; });
    var oos = {}; (map.out_of_scope_classes || []).forEach(function (c) { oos[c] = true; });
    var body = {}; (map.body_classes || []).forEach(function (c) { body[c] = true; });
    var memo = new Map(), lines = [], els = [];
    var cov = { elements: o.elements.length, out_of_scope: 0, in_scope: 0, assembly: 0, material: 0, class_default: 0, unmapped: 0,
      type_name: 0, closed: 0, open_mesh: 0, no_geometry: 0, no_factor: 0, included: 0 };
    var T = { byModule: {}, byGroup: {}, total: 0, D: 0, byDiscipline: {}, byStorey: {}, byCategory: {}, volByCategory: {} };
    o.elements.forEach(function (el) {
      var e = { guid: el.guid, ifc_class: el.ifc_class, discipline: el.discipline, storey: el.storey, material_name: el.material_name };
      els.push(e);
      if (oos[el.ifc_class]) { e.status = 'out_of_scope'; cov.out_of_scope++; return; }
      cov.in_scope++;
      if (!body[el.ifc_class]) { e.status = 'assembly'; cov.assembly++; return; }
      if (el.material_name && el.material_name.indexOf(':') !== -1) { e.type_name = true; cov.type_name++; }
      var r = resolve(el, map, byCat); e.rung = r.rung; e.category = r.category; cov[r.rung]++;
      if (r.rung === 'unmapped') { e.status = 'unmapped'; return; }
      var ds = byCat[r.category].dataset_uuid, F = pack.factors[ds];
      if (!F) { e.status = 'no_factor'; cov.no_factor++; return; }
      var h = el.geometry_hash, res = h != null ? memo.get(h) : undefined;
      if (res === undefined) { var g = h != null ? o.geometry(h) : null; res = g ? MV.fromBlobs(g[0], g[1]) : null; if (h != null) memo.set(h, res); }
      if (!res) { e.status = 'no_geometry'; cov.no_geometry++; return; }
      if (!res.closed) { e.status = 'open_mesh'; cov.open_mesh++; return; }
      cov.closed++; cov.included++; e.status = 'included'; e.vol_m3 = res.vol; e.dataset_uuid = ds;
      add(T.volByCategory, r.category, res.vol);
      Object.keys(F.perM3).forEach(function (m) {
        var kg = res.vol * F.perM3[m];
        lines.push({ guid: el.guid, ifc_class: el.ifc_class, discipline: el.discipline, storey: el.storey, material_name: el.material_name,
          category: r.category, rung: r.rung, vol_m3: res.vol, dataset_uuid: ds, module: m, factor_per_m3: F.perM3[m], kgco2e: kg });
        add(T.byModule, m, kg); add(T.byGroup, group(m), kg);
        if (group(m) === 'D') { T.D += kg; return; }
        T.total += kg; add(T.byDiscipline, el.discipline || '(none)', kg); add(T.byStorey, el.storey || '(none)', kg); add(T.byCategory, r.category, kg);
      });
    });
    var notComputed = {};
    Object.keys(byCat).forEach(function (c) {
      var F = pack.factors[byCat[c].dataset_uuid]; if (!F) return;
      notComputed[c] = MODULES.filter(function (m) { return !(m in F.perM3) && !(m === 'A1-A3' && ('A1' in F.perM3)); });
    });
    Object.keys(T.byModule).sort().forEach(function (m) {
      console.log('§6D_WLC module=' + m + ' kgco2e=' + T.byModule[m].toFixed(1) + ' lines=' + lines.filter(function (l) { return l.module === m; }).length);
    });
    console.log('§6D_WLC_COVERAGE elements=' + cov.elements + ' out_of_scope=' + cov.out_of_scope + ' in_scope=' + cov.in_scope + ' assembly=' + cov.assembly +
      ' rung_material=' + cov.material + ' rung_class_default=' + cov.class_default + ' unmapped=' + cov.unmapped + ' type_name=' + cov.type_name +
      ' included=' + cov.included + ' open_mesh=' + cov.open_mesh + ' no_geometry=' + cov.no_geometry + ' no_factor=' + cov.no_factor);
    var heap = (typeof performance !== 'undefined' && performance.memory) ? ' heapMB=' + Math.round(performance.memory.usedJSHeapSize / 1048576) :
      (typeof process !== 'undefined' && process.memoryUsage) ? ' heapMB=' + Math.round(process.memoryUsage().heapUsed / 1048576) : '';
    console.log('§6D_WLC_DONE release=' + pack.release + ' total_A_to_C_kgco2e=' + T.total.toFixed(1) + ' D_kgco2e=' + T.D.toFixed(1) +
      ' lines=' + lines.length + ' geometries=' + memo.size + ' ms=' + (Date.now() - t0) + heap);
    return { lines: lines, elements: els, totals: T, coverage: cov, notComputed: notComputed, release: pack.release, sha256: pack.sha256, modules: MODULES, group: group };
  }
  var api = { compute: compute, group: group, MODULES: MODULES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BimCarbon6D = api;
})(typeof window !== 'undefined' ? window : null);
