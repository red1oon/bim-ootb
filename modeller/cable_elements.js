// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// cable_elements.js: every cable of the engineer's list as an element of the saved building file, with the length to order, so that the Viewer's Find can select and order it.
// Spec: bim-compiler prompts/datacentre_cabling.md §B6.1. Witness: common/tests/witness_cabling_model.js (M9 to M12). Called by modeller/cable_walker.js save(), after CablingModel.write().
// Pure: a database handle comes in, no page, no clock.
(function (root) {
  'use strict';
  var DictSave = root.DictSave || (typeof module !== 'undefined' && module.exports ? require('../common/dict_save.js') : null);
  var M = root.CablingModel || (typeof module !== 'undefined' && module.exports ? require('../common/cabling_model.js') : null);
  function rows(db, sql) { var r = db.exec(sql); return r.length ? r[0].values : []; }

  // ── every run of the list as an element of the building, so that Find can select and order it (§B6.1). The list is the truth: a run that could not be followed is an element without a shape ──
  var DRAWN_M = 0.06;      // how thick a cable is DRAWN. No size of it: the walk does not know the diameter, and the element says so (Width = drawing)
  var QTO = 'Qto_CableSegmentBaseQuantities', OWN = 'BIMOOTB_Cable';
  function guidOf(run_id) { return 'cable_' + encodeURIComponent(run_id); }      // no blank and no comma: a project's Note is a comma list of guids
  // the length to order: the engineer's own, and only where he gave none the walked one; a run is several cables (§B6.1b), all of them are ordered. A number not stated = one
  function stated(run, route, settings) {
    var each = run.length_m > 0 ? run.length_m : route.why ? null : M.told(route, settings).metres, n = run.cables > 0 ? run.cables : 1;
    return each === null ? null : { m: each * n, each: each, cables: n, source: run.length_m > 0 ? 'list' : 'walked' };
  }
  // a bar of six sides along each stretch of the way, in metres around `c`
  function pipe(points, c, r) {
    var V = [], F = [];
    for (var i = 1; i < points.length; i++) {
      var a = points[i - 1], b = points[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); if (l < 1e-4) continue;
      d = d.map(function (x) { return x / l; }); var h = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]], n = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);
      u = u.map(function (x) { return x / n; }); var v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], at = V.length / 3, k, j;
      for (k = 0; k < 12; k++) { var p = k < 6 ? a : b, t = (k % 6) * Math.PI / 3, cs = Math.cos(t) * r, sn = Math.sin(t) * r; for (j = 0; j < 3; j++) V.push(p[j] + u[j] * cs + v[j] * sn - c[j]); }
      for (k = 0; k < 6; k++) { j = (k + 1) % 6; F.push(at + k, at + j, at + 6 + j, at + k, at + 6 + j, at + 6 + k); }
      for (k = 1; k < 5; k++) F.push(at, at + k + 1, at + k, at + 6, at + 6 + k, at + 7 + k);
    }
    return V.length ? { v: new Float32Array(V), f: new Uint32Array(F) } : null;
  }
  function write(db, model, routes, settings) {
    if (!rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='component_geometries'").length) throw new Error('this file holds no component_geometries: make it again with tools/cabling/cabling_db.py');
    db.run('CREATE TABLE IF NOT EXISTS element_pset_common (guid TEXT, pset TEXT, name TEXT, value TEXT, source TEXT, PRIMARY KEY (guid, pset, name))');
    db.run('CREATE TABLE IF NOT EXISTS element_steps (guid TEXT, step TEXT, seq INTEGER, qty REAL, unit TEXT, done_qty REAL, start TEXT, finish TEXT, PRIMARY KEY (guid, step))');      // the work an element takes, for any element: nothing in it says cable
    var named = rows(db, 'PRAGMA table_info(elements_meta)').some(function (c) { return c[1] === 'building'; }), house = named ? (rows(db, "SELECT building FROM elements_meta WHERE building IS NOT NULL AND guid NOT LIKE 'cable\\_%' ESCAPE '\\' LIMIT 1")[0] || [null])[0] : null;   // a cable belongs to the building of the trays it lies in
    var storey = {}; rows(db, 'SELECT guid, storey FROM elements_meta').forEach(function (v) { storey[v[0]] = v[1]; });
    Object.keys(storey).filter(function (g) { return g.indexOf('cable_') === 0; }).forEach(function (g) {      // written again: replaced, nothing twice
      DictSave.remove(db, 'elements_meta', { guid: g });
      DictSave.remove(db, 'element_pset_common', { guid: g });
      DictSave.remove(db, 'element_steps', { guid: g });
      DictSave.remove(db, 'element_transforms', { guid: g });
      DictSave.remove(db, 'element_instances', { guid: g });
      DictSave.remove(db, 'component_geometries', { geometry_hash: g });
    });
    var say = function (g, pset, name, value, source) { DictSave.insert(db, 'element_pset_common', { guid: g, pset: pset, name: name, value: String(value), source: source }); };
    model.runs.forEach(function (run, i) {
      var r = routes[i], g = guidOf(run.id), L = stated(run, r, settings);
      DictSave.insert(db, 'elements_meta', { guid: g, ifc_class: 'IfcCableSegment', element_name: 'Cable ' + run.id, storey: storey[run.from_guid] || storey[run.to_guid] || null, discipline: 'CABLE' });
      if (house) DictSave.update(db, 'elements_meta', { building: house }, { guid: g });
      if (L) { say(g, QTO, 'Length', L.m, L.source); say(g, OWN, 'Each', L.each, L.source); }
      say(g, OWN, 'Cables', run.cables > 0 ? run.cables : 'not stated', 'list');
      if (run.od_mm > 0) say(g, OWN, 'Diameter_mm', run.od_mm, 'list');
      if (run.spec) say(g, OWN, 'Spec', run.spec, 'list');
      run.steps.forEach(function (t) { DictSave.insert(db, 'element_steps', { guid: g, step: t.step, seq: t.seq, qty: t.qty, unit: t.unit, done_qty: t.done_qty, start: t.start, finish: t.finish }); });
      if (r.why) { say(g, OWN, 'Why', r.why, 'walked'); return; }
      say(g, OWN, 'Walked', M.told(r, settings).metres, 'walked'); say(g, OWN, 'Inferred', r.inferred, 'walked'); say(g, OWN, 'Confirmed', r.confirmed, 'walked'); say(g, OWN, 'Width', 'drawing', 'walked');
      var pts = M.wayOf(model, run, r), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; pts.forEach(function (p) { for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } });
      var c = [0, 1, 2].map(function (k) { return (lo[k] + hi[k]) / 2; }), sh = pipe(pts, c, DRAWN_M / 2); if (!sh) return;
      for (var q = 0; q < sh.v.length; q++) { var k = q % 3, x = sh.v[q] + c[k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
      DictSave.insert(db, 'element_transforms', { guid: g, center_x: c[0], center_y: c[1], center_z: c[2], rotation_x: 0, rotation_y: 0, rotation_z: 0, bbox_x: hi[0] - lo[0], bbox_y: hi[1] - lo[1], bbox_z: hi[2] - lo[2] });
      DictSave.insert(db, 'element_instances', { guid: g, geometry_hash: g });
      var vb = new Uint8Array(sh.v.buffer), fb = new Uint8Array(sh.f.buffer);
      DictSave.insert(db, 'component_geometries', { geometry_hash: g, vertices: vb, faces: fb });
    });
    return model.runs.length;
  }

  var API = { write: write, guidOf: guidOf, stated: stated };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.CableElements = API;
})(typeof window !== 'undefined' ? window : globalThis);
