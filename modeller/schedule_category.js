// SPDX-License-Identifier: MIT
// schedule_category.js — §SCHEDULE_CATEGORY the elements of ONE category with the values the data holds (prompts/SPEC_REVIT_LENS.md §14 — Witness: W-SCHEDULE-CATEGORY). Read the log after every run.
// The one owner of: which categories the open building holds and how many of each, which elements stand in one, what each column reads. schedule_panel.js draws it, project_browser.js lists it.
// An element is a row of the open file (elements_meta; a space: spatial_structure) that was not deleted here, or a live row of the log that draws or places something. Nothing is written.
// Sizes are DesignerParam's (rows, effective); what it does not offer for change is read from the part's own shape (family_flex.js) and is text. No value = no cell; no cell in a column = no column.
(function () {
  'use strict';
  var TAG = '§SCHEDULE_CATEGORY', ctx = null, file = null, memo = null, flats = new Map();
  var ORDER = ['Number', 'Type', 'Level', 'Length', 'Width', 'Height', 'Thickness'], LAST = ['Area', 'Area of its box', 'Host'];   // what stands between them: the other sizes, in the order met
  var DP = function () { return window.DesignerParam; }, par = function (o) { return (o && o.parameters) || {}; }, num = function (v) { return String(Math.round(v * 1e3) / 1e3); };

  /** What the open file holds, read once for each file. */
  async function load() {
    var buf = window.__dwBuf || null; if (file && file.buf === buf) return file;
    var f = { buf: buf, els: [], rooms: [], types: {}, guids: {}, classes: {} }, O = window.OpenBuildingDb, db = buf && O ? await O.get() : null;
    var rows = function (sql) { var r = db.exec(sql); return r.length ? r[0].values : []; };
    if (db && O.has(db, 'spatial_structure')) try {
      f.rooms = rows("SELECT s.guid, s.name, s.object_type, p.name, s.size_x, s.size_y FROM spatial_structure s LEFT JOIN spatial_structure p ON p.guid = s.parent_guid WHERE s.type = 'IfcSpace'")
        .map(function (r) { f.guids[r[0]] = 1; return { guid: r[0], cls: 'IfcSpace', no: r[1], type: r[2], level: r[3], box: r[4] > 0 && r[5] > 0 ? r[4] * r[5] : null }; });
    } catch (e) { console.warn(TAG + ' rooms not read: ' + e.message); }
    if (db && O.has(db, 'elements_meta')) rows('SELECT guid, ifc_class, element_name, storey FROM elements_meta').forEach(function (r) {
      if (f.guids[r[0]] || r[1] === 'IfcOpeningElement') return; var p = window.BOMTree.partName(r[2]);
      f.guids[r[0]] = 1; f.classes[r[1]] = 1; f.els.push({ guid: r[0], cls: r[1], no: p.id, type: p.label, level: r[3] }); });
    if (db && O.has(db, 'element_type')) rows('SELECT guid, type_name FROM element_type').forEach(function (r) { f.types[r[0]] = r[1]; });
    if ((window.__dwBuf || null) !== buf) return load();   // another building was opened meanwhile
    file = f; memo = null; console.log(TAG + ' file elements=' + f.els.length + ' rooms=' + f.rooms.length); return f;
  }
  /** IfcWallStandardCase → Walls, IfcStairFlight → Stair Flights. Two words are not the class's own: a space is a room here, and furniture has no plural. */
  function label(cls) {
    var s = String(cls).replace(/^Ifc/, '').replace(/(StandardCase|ElementedCase|Type|Style)$/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
    return s === 'Space' ? 'Rooms' : /Furniture$/.test(s) ? s : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : /(s|x|ch|sh)$/.test(s) ? s + 'es' : s + 's';
  }
  /** The class of a row of the log that draws or places something; null for every other row. */
  function classOf(o) {
    var P = par(o); if (P.parent != null) return null;
    if (o.op_type === 'GEOM_SLAB') return P.ifc_class || ((window.RoofGeom && window.RoofGeom.KINDS[P.kind]) || {}).ifc_class || ctx.drawn.GEOM_SLAB;
    if (ctx.drawn[o.op_type]) return ctx.drawn[o.op_type]; if (o.op_type !== 'GEOM_INSERT') return null;
    var c = window.Bonsai.library && P.hash ? window.Bonsai.library.get(P.hash) : null; return P.ifc_class || (P._dw && P._dw.ifc) || (c && c.ifc_class) || null;
  }
  /** Every element that stands now, by category: Map label → [element]. Kept until the log, its cursor or the file changes. */
  function stand() {
    var ops = DP().liveOps(), fidOf = window.__arcFidByGuid || {}, guidOf = window.__arcGuidByFid || {}, held = window.__arcAnchorGuids, M = new Map(); if (!file) return M;
    if (memo && memo.ops === ops && memo.file === file && memo.fidOf === fidOf) return memo.M;
    var live = DP().index(ops).byId, put = function (e) { var k = label(e.cls), L = M.get(k); if (!L) M.set(k, L = []); L.push(e); };
    file.rooms.forEach(put);
    file.els.forEach(function (e) { var f = fidOf[e.guid]; if (f != null && !live.has(String(f))) return; put(f == null || (held && held.has(e.guid)) ? e : Object.assign({ fid: +f }, e)); });
    ops.forEach(function (o) {
      if (guidOf[o.id] != null && file.guids[guidOf[o.id]]) return; var c = classOf(o), P = par(o); if (!c) return;
      if (/^derived:(grid|str-walk)$/.test(P.provenance) && file.classes[c]) return;   // the walker's own drawing of beams and columns the file holds: the same ones, as in the IFC export
      var p = window.BOMTree.partName(P.name || (P._dw && P._dw.name) || '');
      put({ fid: o.id, guid: guidOf[o.id] || null, cls: c, no: p.id || '#' + o.id, type: p.label, level: P.level != null && window.LevelGeom ? (window.LevelGeom.level(ops, P.level) || {}).name : null }); });
    memo = { ops: ops, file: file, fidOf: fidOf, M: M }; return M;
  }
  /** The categories there are, by name: [{ name, n }]. */
  function categories() { return Array.from(stand(), function (x) { return { name: x[0], n: x[1].length }; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; }); }

  /** Is the shape flat at both its ends along this axis? A part that stands at an angle touches its box with a corner only: the box is not its size. */
  function flat(hash, p, a, other) {
    var k = hash + '|' + a.k; if (flats.has(k)) return flats.get(k);
    var ends = [[Infinity, -Infinity], [Infinity, -Infinity]]; for (var i = 0; i < p.length; i += 3) [a.mn, a.mx].forEach(function (z, e) { if (Math.abs(p[i + a.k] - z) > 1e-3) return; var v = p[i + other.k]; ends[e] = [Math.min(ends[e][0], v), Math.max(ends[e][1], v)]; });
    var ok = ends.every(function (e) { return e[1] - e[0] >= other.ext / 2; }); flats.set(k, ok); return ok;
  }
  /** What the element stands in, as { fid } or { guid }: a host without a row of its own is known by the file's relation only. null = nothing. */
  function hostOf(e) {
    var h = e.fid != null ? window.Bonsai.relations.hostOf(e.fid) : null, X = window.swXEdges, fidOf = window.__arcFidByGuid || {}; if (h != null) return { fid: +h };
    var x = e.fid != null && e.guid && X && X.fills ? X.fills.find(function (r) { return r.filling_guid === e.guid && r.host_guid != null && fidOf[r.host_guid] == null; }) : null; return x ? { guid: x.host_guid } : null;
  }
  /** The sizes of one element: { heading: { value, k, path, source } }; without k it is text. */
  function sizes(e, ops, host) {
    var out = {}; if (e.fid == null) return out; var o = DP().rowOf(e.fid, ops), P = par(o), R = DP().rows(e.fid, ops) || [];
    R.forEach(function (r) { var h = ctx.sizeName(r.path, e.cls); if (h && isFinite(r.value)) out[h] = { value: r.value, k: r.path, path: r.path, source: r.source }; });
    if (o.op_type !== 'GEOM_INSERT') {
      var E = DP().effective(e.fid, ops), X = E ? E.params : P, L = X.axis && X.axis.line, A = X.axis && X.axis.arc;
      if (L) out.Length = { value: num(Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1])) }; else if (A) out.Length = { value: num(A.r * Math.abs(A.a1 - A.a0)) };
      if (o.op_type === 'GEOM_SLAB' && window.RoofGeom) out.Area = { value: num(Math.abs(window.RoofGeom.slab(X).area)) };
      return out;
    }
    var G = P.realGeomHash && !P.anchorOnly && window.Bonsai.library.realGeometryEntry(P.realGeomHash), a = G && window.FamilyFlex.planFor(P.realGeomHash, G.v, G.f).axes; if (!a) return out;
    var put = function (h, ax, other) { if (!out[h] && (!other || flat(P.realGeomHash, G.v, ax, other))) out[h] = { value: num(ax.ext) }; }, long = ctx.sizeName('w', e.cls);
    put(ctx.sizeName('h', e.cls), a.h); put(long, a.w, a.d);
    if (!host) put(long === 'Width' ? 'Depth' : ctx.sizeName('h', e.cls) === 'Thickness' ? 'Width' : 'Thickness', a.d, a.w);   // what fills an opening has its depth from its frame: not listed
    return out;
  }
  function nameOf(h) { var hit = null; stand().forEach(function (L) { if (!hit) hit = L.find(function (e) { return h.fid != null ? e.fid === h.fid : e.guid === h.guid; }); }); return hit ? (hit.type || label(hit.cls)) + ' ' + (/^#/.test(hit.no) ? hit.no : hit.no ? '#' + hit.no : '') : h.fid != null ? '#' + h.fid : ''; }
  /** One category's table: { name, n, columns: [heading], rows: [{ fid, guid, op_type, cells: { heading: { value, k?, path?, source? } } }] }, from the first row to `upto`. */
  function table(name, upto) {
    var ops = DP().liveOps(), L = (stand().get(name) || []).slice(), hosts = {}, seen = {}, t = function (v) { return v == null ? '' : String(v); };
    var key = function (e) { return [t(e.level), t(e.type), t(e.no)]; }; L.sort(function (a, b) { var x = key(a), y = key(b); return x[0].localeCompare(y[0]) || x[1].localeCompare(y[1]) || x[2].localeCompare(y[2], 'en', { numeric: true }) || (t(a.guid) < t(b.guid) ? -1 : 1); });
    var rows = L.slice(0, upto || L.length).map(function (e) {
      var T = e.fid != null ? DP().typeOf(e.fid, ops) : null, h = hostOf(e), hk = h && (h.fid != null ? h.fid : h.guid), C = sizes(e, ops, h), set = function (k, v) { if (v != null && v !== '') C[k] = { value: v }; };
      set('Number', e.no); set('Type', T && !T.missing ? T.name : e.type || file.types[e.guid]); set('Level', e.level); set('Area of its box', e.box ? num(e.box) : null); if (h) set('Host', hosts[hk] || (hosts[hk] = nameOf(h).trim()));
      Object.keys(C).forEach(function (k) { seen[k] = 1; }); return { fid: e.fid != null ? e.fid : null, guid: e.guid, type: T && !T.missing ? { key: T.key, name: T.name } : null, op_type: e.fid != null ? DP().rowOf(e.fid, ops).op_type : null, cells: C }; });
    var has = function (k) { return seen[k]; }, mid = Object.keys(seen).filter(function (k) { return ORDER.indexOf(k) < 0 && LAST.indexOf(k) < 0; });
    return { name: name, n: L.length, columns: ORDER.filter(has).concat(mid, LAST.filter(has)), rows: rows };
  }
  window.ScheduleCategory = { init: function (c) { ctx = c; return load(); }, load: load, categories: categories, table: table, label: label, get ready() { return !!file && file.buf === (window.__dwBuf || null); } };
})();
