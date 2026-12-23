// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-MODEL-VIEWS. model_views.js: the ONE owner of "which views does this model have" (the view list behind the 2D chooser).
// SCOPE: bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-VIEW-ROW. Read the log (§MODEL_VIEWS) after every run; the exit code is not evidence.
// ISSUE: a 2D view was a button with its rule in code (seven presets, the plan chosen by counting doors); a model read from a .rvt holds hundreds of views as data.
// WHAT: a view is a ROW: a plane (origin, right, up, look) in the DB's own frame (metres, z up, the frame of element_transforms), a kind, a cut height, a name.
//   computeRows(env, storeys, opts) the rows every model gets: front, rear, left, right, roof + one plan per storey of 5 elements or more (cut = floor + 1.2 m; a storey that lies above
//                                  that cut, under 10 % of its elements beginning below it, is cut 1.2 m over where its elements begin: SPEC M2D-ROSETTA F4, W-2D-ROSETTA;
//                                  the topmost storey, when it is a roof (roofOf), is seen from 1.2 m over its highest slab: part 2 G7).
//   planRange(storeys, name)       how far down that storey's plan looks and whether the storey stands on the ground (part 2 G3, G6).
//                                  opts.unitM = metres per length unit of the source file: plans take the base scale 1:100 (metric) or 1:96 (feet, inches); unknown = no scale stated.
//   fromRvtViews(listing, opts)    the rows a .rvt's own view list gives (upstream rvt-views output, feet): { rows, raw }. Every such row is confidence 'partial'
//                                  (YELLOW) until its frame is proven against the model; a plan's level is not read, so its cut_z stays NULL.
//   ensureTables(db) / writeRows(db, rows, source) / writeRaw(db, raw) / readRows(db)     tables model_views and rvt_x_view (the list-shaped overlay family of
//                                  bim-ootb prompts/RVT_LANE.md §RVT-RICH-DATA); writeRows replaces the rows of ONE source and leaves the others.
//   toCamera(row, dirFn)           the row's look and up through the caller's axis swap (the Viewer's A.ifc2threeDir).
//   faceOf(row)                    the side of the model the row looks AT, when its look lies on a model axis (1e-6): front / rear / left / right / top, else null.
//   styleKey(row)                  what the row IS, for the drawing rules that go with it: 'elevation', 'plan' (a plan with a cut height) or 'roof' (a plan with none).
//   extentOn(row, env)             the model's extent projected on the row's right and up (metres): the size of the picture before any margin.
// The eye looks along `look`; right x up = -look. Pure + dual-mode: no THREE, no DOM. Browser: window.ModelViews; node: module.exports.
(function (ROOT) {
  'use strict';
  var CUT_ABOVE = 1.2, MIN_STOREY_ELEMENTS = 5, FT = 0.3048;
  var COLS = ['view_id', 'name', 'kind', 'source', 'scale', 'ox', 'oy', 'oz', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'lx', 'ly', 'lz', 'cut_z', 'depth', 'crop', 'camera', 'storey', 'source_ref', 'source_sha', 'read_at', 'confidence'];
  var DDL = 'CREATE TABLE IF NOT EXISTS model_views (view_id TEXT PRIMARY KEY, name TEXT, kind TEXT, source TEXT, scale REAL, ox REAL, oy REAL, oz REAL, rx REAL, ry REAL, rz REAL, ' +
    'ux REAL, uy REAL, uz REAL, lx REAL, ly REAL, lz REAL, cut_z REAL, depth REAL, crop TEXT, camera TEXT, storey TEXT, source_ref TEXT, source_sha TEXT, read_at TEXT, confidence TEXT)';
  var DDL_RAW = 'CREATE TABLE IF NOT EXISTS rvt_x_view (id TEXT PRIMARY KEY, element_id INTEGER, guid TEXT, file_sha256 TEXT, read_at TEXT, confidence TEXT, json TEXT)';
  function log(s) { if (typeof console !== 'undefined') console.log('§MODEL_VIEWS ' + s); }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]); return l > 0 ? [a[0] / l, a[1] / l, a[2] / l] : null; }
  function mk(id, name, kind, source, o, look, up, more) {   // right = look x up, so right x up = -look
    var r = cross(look, up), row = { view_id: id, name: name, kind: kind, source: source, scale: null, ox: o[0], oy: o[1], oz: o[2], rx: r[0], ry: r[1], rz: r[2],
      ux: up[0], uy: up[1], uz: up[2], lx: look[0], ly: look[1], lz: look[2], cut_z: null, depth: null, crop: null, camera: null, storey: null, source_ref: null, source_sha: null, read_at: null, confidence: null };
    if (more) Object.keys(more).forEach(function (k) { row[k] = more[k]; });
    return row;
  }

  /** G7 (SPEC M2D-ROSETTA part 2): the highest storey that holds a slab is a roof when it holds more slabs than walls and columns together and no door. @returns {?Object} that storey */
  function roofOf(storeys) {
    var t = null; (storeys || []).forEach(function (s) { if (s.slabs > 0 && (!t || s.floorZ > t.floorZ)) t = s; });
    return t && !t.doors && t.slabs > t.uprights ? t : null;
  }
  /** G14: the storeys whose beams and members are not on this storey's plan: 2.5 m or more above it (nearer levels are one floor built in steps). @returns {Object} by name */
  function storeysAbove(storeys, name) {
    var me = null, r = Object.create(null); (storeys || []).forEach(function (s) { if (s.name === name) me = s; });
    if (me) storeys.forEach(function (s) { if (s.floorZ - me.floorZ >= 2.5) r[s.name] = 1; });
    return r;
  }
  /** How far down a storey's plan looks, and whether it stands on the ground (G3, G6). @returns {{lowZ:?number, onGrade:boolean, deep:boolean}} lowZ null = all the way down; deep = the topmost plan (G16) */
  function planRange(storeys, name) {
    var me = null, bears = function (s) { return s.slabs > 0 || s.beams > 0; }; (storeys || []).forEach(function (s) { if (s.name === name) me = s; });
    if (!me) return { lowZ: null, onGrade: false, deep: false };
    var under = storeys.filter(function (s) { return s.floorZ < me.floorZ - 1e-6; }), grade = !under.some(bears), next = null, low, ground = null;
    if (grade) return { lowZ: null, onGrade: true, deep: false };
    under.forEach(function (s) { if (s.slabs > 0 && (!next || s.floorZ > next.floorZ)) next = s; });
    if (!next) return { lowZ: null, onGrade: false, deep: false };
    low = next.floorZ; under.forEach(function (s) { if (s.floorZ < low && next.floorZ - s.floorZ < 2.5) low = s.floorZ; });
    under.forEach(function (s) { if (bears(s) && !storeys.some(function (u) { return bears(u) && u.floorZ < s.floorZ - 1e-6; })) ground = s; });
    low -= CUT_ABOVE;   // what hangs at that level: as far under it as a cut stands over it
    if (ground) low = Math.max(low, ground.floorZ + CUT_ABOVE);
    return { lowZ: Math.min(low, me.floorZ - CUT_ABOVE), onGrade: false, deep: roofOf(storeys) === me };   // always down past its own floor
  }

  /** The scale most plans of a project are drawn at (M2D-MINE: 10 of 10 view lists): 1:100 for a metric file, 1:96 for one in feet or inches, null when the file's unit is not known. */
  function baseScale(unitM) {
    if (!(unitM > 0)) return null;
    var k = Math.log(unitM) / Math.LN10; return Math.abs(k - Math.round(k)) < 1e-6 ? 1 / 100 : (Math.abs(unitM - FT) < 1e-4 || Math.abs(unitM - FT / 12) < 1e-5) ? 1 / 96 : null;
  }

  /** @param {{xMin:number,xMax:number,yMin:number,yMax:number,zMin:number,zMax:number}} env the model's extent, DB frame
   *  @param {{name:string,floorZ:number,elementCount:number,baseZ10:?number}[]} storeys the storey owner's list (the Viewer's SectionCut.detectStoreys); baseZ10 = the height 10 % of its elements begin under
   *  @param {{unitM:?number}} [opts] */
  function computeRows(env, storeys, opts) {
    if (!env) return [];
    var c = [(env.xMin + env.xMax) / 2, (env.yMin + env.yMax) / 2, (env.zMin + env.zMax) / 2], Z = [0, 0, 1], rows = [];
    rows.push(mk('c:front', 'Front', 'elevation', 'computed', c, [0, 1, 0], Z));
    rows.push(mk('c:rear', 'Back', 'elevation', 'computed', c, [0, -1, 0], Z));
    rows.push(mk('c:left', 'Left', 'elevation', 'computed', c, [1, 0, 0], Z));
    rows.push(mk('c:right', 'Right', 'elevation', 'computed', c, [-1, 0, 0], Z));
    rows.push(mk('c:roof', 'Top', 'plan', 'computed', c, [0, 0, -1], [0, 1, 0]));   // the whole model from above; named Top, a storey is often named Roof
    var sig = (storeys || []).filter(function (s) { return s.elementCount >= MIN_STOREY_ELEMENTS; }).slice().sort(function (a, b) { return a.floorZ - b.floorZ; });
    var scale = baseScale(opts && opts.unitM), raised = [], top = roofOf(sig);
    sig.forEach(function (s) {
      var cut = s.floorZ + CUT_ABOVE;
      if (s.baseZ10 != null && s.baseZ10 >= cut) { raised.push('"' + s.name + '" ' + cut.toFixed(2) + ' -> ' + (s.baseZ10 + CUT_ABOVE).toFixed(2)); cut = s.baseZ10 + CUT_ABOVE; }
      if (s === top && s.slabTop + CUT_ABOVE > cut) { log('the topmost plan "' + s.name + '" is a roof: seen from ' + CUT_ABOVE + ' m over its highest slab, cut ' + cut.toFixed(2) + ' -> ' + (s.slabTop + CUT_ABOVE).toFixed(2)); cut = s.slabTop + CUT_ABOVE; }
      rows.push(mk('c:plan:' + s.name, s.name, 'plan', 'computed', [c[0], c[1], cut], [0, 0, -1], [0, 1, 0], { cut_z: cut, storey: s.name, scale: scale }));
    });
    if (raised.length) log('cut raised, the storey lies above floor + ' + CUT_ABOVE + ' m: ' + raised.join(', '));
    log('computed rows=' + rows.length + ' elevations=4 roof=1 plans=' + sig.length + ' storeys_given=' + (storeys || []).length + (sig.length ? '' : ' (no storey of ' + MIN_STOREY_ELEMENTS + ' elements or more: no plan row)'));
    return rows;
  }

  /** @param {{views:Object[]}} listing upstream's rvt-views output (feet; plane.look = right x up, the eye looks the other way: measured 651 of 651)
   *  @param {{sha:?string, readAt:?string, offset:?number[]}} opts offset: what the open route subtracted from its own centres (metres), default 0 */
  function fromRvtViews(listing, opts) {
    opts = opts || {};
    var off = opts.offset || [0, 0, 0], rows = [], raw = [], skipped = { template: 0, no_plane: 0, bad_frame: 0 }, byKind = {};
    ((listing && listing.views) || []).forEach(function (v) {
      raw.push({ id: 'view:' + v.id, element_id: v.id, guid: null, file_sha256: opts.sha || null, read_at: opts.readAt || null, confidence: 'read', json: JSON.stringify(v) });
      if (v.is_template) { skipped.template++; return; }
      var p = v.plane;
      if (!p || !p.origin || !p.up || !p.look) { skipped.no_plane++; return; }
      var up = unit(p.up), look = unit([-p.look[0], -p.look[1], -p.look[2]]);
      if (!up || !look || Math.abs(up[0] * look[0] + up[1] * look[1] + up[2] * look[2]) > 1e-6) { skipped.bad_frame++; return; }
      var o = [p.origin[0] * FT - off[0], p.origin[1] * FT - off[1], p.origin[2] * FT - off[2]];
      rows.push(mk('rvt:' + v.id, v.name, v.kind, 'rvt', o, look, up, { scale: (typeof v.scale === 'number' && v.scale > 0) ? v.scale : null, source_ref: String(v.id), source_sha: opts.sha || null, read_at: opts.readAt || null, confidence: 'partial' }));
      byKind[v.kind] = (byKind[v.kind] || 0) + 1;
    });
    log('rvt rows=' + rows.length + ' raw=' + raw.length + ' skipped=' + JSON.stringify(skipped) + ' by_kind=' + JSON.stringify(byKind) + ' confidence=partial (frame not yet proven against the model; a plan has no cut_z)');
    return { rows: rows, raw: raw };
  }

  function ensureTables(db) { db.run(DDL); db.run(DDL_RAW); }
  /** Replaces the rows of ONE source; rows of the other sources stay. */
  function writeRows(db, rows, source) {
    ensureTables(db);
    db.run('DELETE FROM model_views WHERE source = ?', [source]);
    var st = db.prepare('INSERT INTO model_views (' + COLS.join(', ') + ') VALUES (' + COLS.map(function () { return '?'; }).join(', ') + ')'), n = 0;
    rows.forEach(function (r) { if (r.source !== source) return; st.run(COLS.map(function (k) { return r[k] == null ? null : r[k]; })); n++; });
    st.free();
    log('wrote source=' + source + ' rows=' + n + (n ? '' : ' (NO-OP: nothing of that source to write)'));
    return n;
  }
  function writeRaw(db, raw) {
    ensureTables(db);
    db.run('DELETE FROM rvt_x_view');
    var st = db.prepare('INSERT INTO rvt_x_view (id, element_id, guid, file_sha256, read_at, confidence, json) VALUES (?, ?, ?, ?, ?, ?, ?)');
    raw.forEach(function (r) { st.run([r.id, r.element_id, r.guid, r.file_sha256, r.read_at, r.confidence, r.json]); });
    st.free();
    log('wrote rvt_x_view rows=' + raw.length);
    return raw.length;
  }
  function readRows(db) {
    var r;
    try { r = db.exec('SELECT ' + COLS.join(', ') + ' FROM model_views ORDER BY source, view_id'); } catch (e) { return []; }
    if (!r.length) return [];
    return r[0].values.map(function (v) { var o = {}; COLS.forEach(function (k, i) { o[k] = v[i]; }); return o; });
  }
  /** @param {function(number,number,number):{x:number,y:number,z:number}} dirFn the caller's axis swap for a direction */
  function toCamera(row, dirFn) { return { look: dirFn(row.lx, row.ly, row.lz), up: dirFn(row.ux, row.uy, row.uz), right: dirFn(row.rx, row.ry, row.rz) }; }

  var AXIS_TOL = 1e-6, FACES = [['front', [0, 1, 0]], ['rear', [0, -1, 0]], ['left', [1, 0, 0]], ['right', [-1, 0, 0]], ['top', [0, 0, -1]]];
  function faceOf(row) {
    if (!row) return null;
    for (var i = 0; i < FACES.length; i++) { var f = FACES[i][1]; if (Math.hypot(row.lx - f[0], row.ly - f[1], row.lz - f[2]) < AXIS_TOL) return FACES[i][0]; }
    return null;
  }
  function styleKey(row) { return !row ? null : row.kind === 'elevation' ? 'elevation' : row.kind === 'plan' ? (row.cut_z == null ? 'roof' : 'plan') : null; }
  function extentOn(row, env) {
    var d = [env.xMax - env.xMin, env.yMax - env.yMin, env.zMax - env.zMin];
    return { w: Math.abs(row.rx) * d[0] + Math.abs(row.ry) * d[1] + Math.abs(row.rz) * d[2], h: Math.abs(row.ux) * d[0] + Math.abs(row.uy) * d[1] + Math.abs(row.uz) * d[2] };
  }

  var api = { CUT_ABOVE: CUT_ABOVE, MIN_STOREY_ELEMENTS: MIN_STOREY_ELEMENTS, COLS: COLS, computeRows: computeRows, roofOf: roofOf, planRange: planRange, storeysAbove: storeysAbove, fromRvtViews: fromRvtViews, ensureTables: ensureTables, writeRows: writeRows, writeRaw: writeRaw, readRows: readRows, toCamera: toCamera, faceOf: faceOf, styleKey: styleKey, extentOn: extentOn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  ROOT.ModelViews = api;
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : globalThis));
