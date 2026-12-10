// carbon_report.js — the 6D embodied carbon section of boq_charts.html (bim-compiler prompts/EU_COMPLIANCE_STATEMENTS.md §5.3 step 4
// — Witness: W-6D-WLC). The user loads the ÖKOBAUDAT pack (the official CSV, unmodified) -> carbon_pack.js checks it -> this file
// opens the building's meshes (the extracted DB, else its _library.db / _geo.db), runs carbon_6d.js and shows: totals per EN 15978
// module group, what is not computed, by material (with the conversion and the ÖKOBAUDAT dataset), by discipline / storey,
// the coverage, a per-element drill-down, the source line, and a 6D Excel export. Nothing leaves the device.
// Self-mounts on window 'load' into #carbon6d, reading the page globals DB_URL / fetchDbBuffer / initSqlJs (boq_charts.html).
/* global fetchDbBuffer, BLD */   // boq_charts.html's own page globals (its inline script), read at run time only
(function () {
  var MAP_URL = 'carbon_map.json?v=cbc90787';
  var state = { map: null, pack: null, res: null, facts: null };
  function T(k, v, d) { return typeof window._trl === 'function' ? window._trl(k, v || null, d) : String(d).replace(/\{(\w+)\}/g, function (_, n) { return v && v[n] != null ? v[n] : ''; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kg(x) { return (Math.round(x)).toLocaleString(); }
  function t(x) { return (x / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }); }
  function table(head, rows, total) {
    return '<table><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') +
      (total ? '<tr class="total-row">' + total.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>' : '') + '</table>';
  }
  function isSqlite(buf) { var b = new Uint8Array(buf, 0, 16); return String.fromCharCode.apply(null, b).indexOf('SQLite format 3') === 0; }

  function mount(el) {
    el.innerHTML =
      '<div class="chart-box full" style="max-width:1400px;margin-top:16px">' +
      '<h2>' + esc(T('c6d_title', null, '6D — Embodied carbon (EN 15978 stages), indicative')) + '</h2>' +
      '<div style="font-size:12px;color:#aaa;line-height:1.5">' +
      esc(T('c6d_intro', null, 'Carbon factors come from ÖKOBAUDAT, the German federal database, loaded by you as a separate pack (the official CSV file, unmodified). Download it free, then load it here. It stays on this device.')) +
      ' <a href="https://oekobaudat.de/en/service/downloads.html" target="_blank" rel="noopener" style="color:#4fc3f7">' + esc(T('c6d_get_pack', null, 'Get the pack (ÖKOBAUDAT 2024-III, CSV with a period as decimal separator)')) + '</a></div>' +
      '<div style="margin-top:8px"><label style="font-size:12px">' + esc(T('c6d_load_pack', null, 'Load carbon pack:')) +
      ' <input type="file" id="c6d-file" accept=".csv,text/csv"></label> <button id="c6d-export" disabled style="font-size:13px;padding:4px 10px">&#127757; ' + esc(T('c6d_export', null, '6D Excel')) + '</button></div>' +
      '<div id="c6d-status" style="font-size:12px;color:#4fc3f7;margin-top:6px"></div><div id="c6d-out"></div></div>';
    el.querySelector('#c6d-file').addEventListener('change', function (ev) { var f = ev.target.files && ev.target.files[0]; if (f) run(f, el); });
    el.querySelector('#c6d-export').addEventListener('click', exportXlsx);
  }
  function status(el, s) { el.querySelector('#c6d-status').textContent = s; }

  async function openGeometry(SQL, metaDb) {
    var has = function (db, tb) { return db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + tb + "'").length > 0; };
    if (has(metaDb, 'component_geometries')) return { db: metaDb, own: false, src: 'extracted' };
    var cands = [DB_URL.replace('_extracted.db', '_library.db'), DB_URL.replace('_extracted.db', '_geo.db')];
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] === DB_URL) continue;
      try { var b = await fetchDbBuffer(cands[i]); if (b && isSqlite(b)) { var g = new SQL.Database(new Uint8Array(b)); if (has(g, 'component_geometries')) return { db: g, own: true, src: cands[i].split('/').pop() }; g.close(); } } catch (e) { /* next */ }
    }
    return null;
  }

  async function run(file, el) {
    var out = el.querySelector('#c6d-out'); out.innerHTML = '';
    try {
      status(el, T('c6d_checking', null, 'Checking the pack…'));
      if (!state.map) state.map = await fetch(MAP_URL).then(function (r) { return r.json(); });
      var pack = await window.BimCarbonPack.load(new Uint8Array(await file.arrayBuffer()), state.map);
      if (!pack.ok) { status(el, T('c6d_refused', { r: pack.reason, d: pack.detail || '' }, 'Pack refused ({r}): {d}. Load the unmodified ÖKOBAUDAT 2024-III CSV.')); return; }
      state.pack = pack;
      status(el, T('c6d_opening', null, 'Opening the building meshes…'));
      var SQL = await initSqlJs({ locateFile: function (f) { return (f === 'sql-wasm.wasm' ? '../common/lib/' : 'lib/') + f; } });
      var buf = await fetchDbBuffer(DB_URL);
      if (!buf || !isSqlite(buf)) { status(el, T('c6d_no_db', null, 'The building database could not be opened. Open the building in the viewer first.')); return; }
      var meta = new SQL.Database(new Uint8Array(buf)), geo = await openGeometry(SQL, meta);
      if (!geo) { meta.close(); status(el, T('c6d_no_geo', null, 'No meshes found for this building (no component_geometries) — volumes cannot be derived. Not computed.')); return; }
      var r = meta.exec('SELECT e.guid, e.ifc_class, e.discipline, e.storey, e.material_name, i.geometry_hash FROM elements_meta e LEFT JOIN element_instances i ON i.guid = e.guid');
      var els = (r[0] ? r[0].values : []).map(function (v) { return { guid: v[0], ifc_class: v[1], discipline: v[2], storey: v[3], material_name: v[4], geometry_hash: v[5] }; });
      var st = geo.db.prepare('SELECT vertices, faces FROM component_geometries WHERE geometry_hash = ?');
      var res = window.BimCarbon6D.compute({ elements: els, pack: pack, map: state.map, meshVolume: window.BimMeshVolume,
        geometry: function (h) { st.bind([h]); var x = st.step() ? st.get() : null; st.reset(); return x; } });
      st.free(); if (geo.own) geo.db.close(); meta.close();
      console.log('§6D_REPORT geometry_source=' + geo.src + ' db=' + DB_URL.split('/').pop());
      state.res = res; render(out, res, pack);
      el.querySelector('#c6d-export').disabled = res.lines.length === 0;
      status(el, res.coverage.included ? '' : T('c6d_inconclusive', null, 'INCONCLUSIVE: no element could be computed (see coverage).'));
    } catch (e) { console.warn('§6D_REPORT error ' + e.message); status(el, 'Error: ' + e.message); }
  }

  function render(out, res, pack) {
    var Tt = res.totals, C = res.coverage, map = state.map, byCat = {};
    map.materials.forEach(function (m) { byCat[m.category] = m; });
    var groups = ['A1-A3', 'A4-A5', 'B1-B7', 'C1-C4'];
    var h = '<p style="font-size:13px;margin-top:10px"><b>' + esc(T('c6d_total', { t: t(Tt.total) }, 'Total, modules A1–C4: {t} tCO2e')) + '</b> · ' +
      esc(T('c6d_d', { t: t(Tt.D) }, 'Module D (beyond the building, reported separately): {t} tCO2e')) + '</p>';
    h += table([T('c6d_h_group', null, 'Life-cycle stage'), 'kgCO2e'], groups.map(function (g) {
      return [esc(g), g in Tt.byGroup ? kg(Tt.byGroup[g]) : '<i>' + esc(T('c6d_not_computed', null, 'not computed')) + '</i>'];
    }).concat([['D', 'D' in Tt.byGroup ? kg(Tt.byGroup.D) : '<i>' + esc(T('c6d_not_computed', null, 'not computed')) + '</i>']]));
    var catRows = Object.keys(Tt.byCategory).sort(function (a, b) { return Tt.byCategory[b] - Tt.byCategory[a]; }).map(function (c) {
      var m = byCat[c], F = pack.factors[m.dataset_uuid];
      return [esc(c), esc(Tt.volByCategory[c].toFixed(2)), esc(F.name_de) + '<br><span style="color:#888">' + esc(m.dataset_uuid) + ' v' + esc(F.version) + ' · ' + esc(F.type) + '</span>',
        esc(F.conv), esc((F.perM3['A1-A3'] != null ? F.perM3['A1-A3'].toFixed(1) : '—')), kg(Tt.byCategory[c]),
        esc((res.notComputed[c] || []).join(', '))];
    });
    h += '<h2>' + esc(T('c6d_by_material', null, 'By material (A1–C4)')) + '</h2>' +
      table([T('c6d_h_material', null, 'Material'), 'm³', T('c6d_h_dataset', null, 'ÖKOBAUDAT dataset'), T('c6d_h_conv', null, 'Conversion'), 'A1–A3 kgCO2e/m³', 'kgCO2e', T('c6d_h_nc', null, 'Modules not computed')], catRows);
    var two = function (title, o) {
      return '<h2>' + esc(title) + '</h2>' + table(['', 'kgCO2e'], Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (k) { return [esc(k), kg(o[k])]; }));
    };
    h += '<div class="charts">' + '<div>' + two(T('c6d_by_disc', null, 'By discipline'), Tt.byDiscipline) + '</div><div>' + two(T('c6d_by_storey', null, 'By storey'), Tt.byStorey) + '</div></div>';
    h += '<h2>' + esc(T('c6d_coverage', null, 'Coverage — what was and was not computed')) + '</h2>' + table([T('c6d_h_what', null, 'Elements'), T('c6d_h_n', null, 'Count')], [
      [esc(T('c6d_cv_all', null, 'All elements')), C.elements],
      [esc(T('c6d_cv_oos', null, 'Not physical (spaces, openings, grids …)')), C.out_of_scope],
      [esc(T('c6d_cv_asm', null, 'Assemblies (doors, windows, furniture, MEP …): not computed, need a per-piece dataset')), C.assembly],
      [esc(T('c6d_cv_mat', null, 'Material matched from the model (first recorded material)')), C.material],
      [esc(T('c6d_cv_cls', null, 'No material in the model: default by element type (YELLOW — edit carbon_map.json to change)')), '<span style="color:#ffd54f">' + C.class_default + '</span>'],
      [esc(T('c6d_cv_unm', null, 'No material and no default: not computed')), C.unmapped],
      [esc(T('c6d_cv_tn', null, 'Material is a wall/floor TYPE name (layers not extracted)')), C.type_name],
      [esc(T('c6d_cv_open', null, 'Mesh not closed: volume not derivable, not computed')), C.open_mesh],
      [esc(T('c6d_cv_nogeo', null, 'No mesh: not computed')), C.no_geometry],
      [esc(T('c6d_cv_inc', null, 'Computed')), '<b>' + C.included + '</b>']]);
    h += '<p style="font-size:11px;color:#aaa;margin-top:6px">' + esc(T('c6d_caveat', null,
      'Indicative, not a certified LCA. Volume is the element\'s closed mesh. The model records ONE material per element — for a layered wall or slab that is its first layer, counted over the whole volume until layers are extracted. Reinforcement steel is not included in concrete. Operational energy and water (B6, B7) need an energy model and are not computed: this is the embodied part of whole-life carbon.')) + '</p>';
    var byEl = {}; res.lines.forEach(function (l) { if (l.module.charAt(0) === 'D') return; byEl[l.guid] = (byEl[l.guid] || 0) + l.kgco2e; });
    h += '<h2>' + esc(T('c6d_drill', null, 'Element drill-down')) + '</h2>' + Object.keys(Tt.byCategory).map(function (c) {
      var rows = res.elements.filter(function (e) { return e.status === 'included' && e.category === c; }).map(function (e) {
        var F = pack.factors[e.dataset_uuid];
        return [esc(e.guid), esc(e.ifc_class), esc(e.storey), esc(e.material_name || ''), esc(e.rung), e.vol_m3.toFixed(3), esc(F.perM3['A1-A3'] != null ? F.perM3['A1-A3'].toFixed(1) : '—'), kg(byEl[e.guid] || 0)];
      });
      return '<details><summary style="cursor:pointer;font-size:12px">' + esc(c) + ' (' + rows.length + ')</summary>' +
        table(['GUID', 'IFC', T('c6d_h_storey', null, 'Storey'), T('c6d_h_material', null, 'Material'), T('c6d_h_rung', null, 'Matched by'), 'm³', 'A1–A3 /m³', 'kgCO2e A–C'], rows) + '</details>';
    }).join('');
    h += '<p style="font-size:11px;color:#888;margin-top:10px">' + esc(pack.attribution) + ' SHA-256 ' + esc(pack.sha256) + '</p>';
    out.innerHTML = h;
  }

  function exportXlsx() {
    var res = state.res, pack = state.pack; if (!res || typeof XLSX === 'undefined') return;
    var wb = XLSX.utils.book_new(), add = function (name, aoa) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), name); };
    add('Summary', [['Module', 'kgCO2e']].concat(Object.keys(res.totals.byModule).sort().map(function (m) { return [m, res.totals.byModule[m]]; }))
      .concat([[], ['Total A1-C4', res.totals.total], ['Module D (separate)', res.totals.D]]));
    add('Lines', [['GUID', 'IFC class', 'Discipline', 'Storey', 'Material (model)', 'Category', 'Matched by', 'Volume m3', 'ÖKOBAUDAT UUID', 'Module', 'kgCO2e per m3', 'kgCO2e']]
      .concat(res.lines.map(function (l) { return [l.guid, l.ifc_class, l.discipline, l.storey, l.material_name, l.category, l.rung, l.vol_m3, l.dataset_uuid, l.module, l.factor_per_m3, l.kgco2e]; })));
    add('Not computed', [['GUID', 'IFC class', 'Material (model)', 'Status']].concat(res.elements.filter(function (e) { return e.status !== 'included'; })
      .map(function (e) { return [e.guid, e.ifc_class, e.material_name || '', e.status]; })));
    add('Coverage', Object.keys(res.coverage).map(function (k) { return [k, res.coverage[k]]; }));
    add('Source', [['Attribution', pack.attribution], ['Release', pack.release], ['SHA-256', pack.sha256], ['Method', 'EN 15978 modules; volume = closed element mesh; factor = ÖKOBAUDAT GWPtotal (A2) per m3']]);
    var nm = (typeof bldName !== 'undefined' && bldName) || (typeof BLD !== 'undefined' && BLD) || DB_URL.split('/').pop().replace(/_(extracted|meta)\.db$/, '');
    XLSX.writeFile(wb, nm + '_6D_carbon.xlsx');
    console.log('§6D_EXPORT lines=' + res.lines.length + ' release=' + pack.release);
  }

  window.addEventListener('load', function () { var el = document.getElementById('carbon6d'); if (el && typeof DB_URL !== 'undefined') mount(el); });
  window.CarbonReport = { mount: mount };
})();
