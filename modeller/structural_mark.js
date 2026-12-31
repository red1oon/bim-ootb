// SPDX-License-Identifier: MIT
// structural_mark.js — §MARK "Load-bearing" on a wall, a floor or a column (prompts/SPEC_REVIT_LENS.md §10.2 — Witness: W-STRUCTURAL-MARK). Read the log after every run.
// The one owner of the mark: what it is now, the tick beside the sizes, what the IFC export writes. Loaded at the first selection, drawing tool or export.
// A drawn element's own row may carry `loadBearing: true`; a later change is ONE GEOM_PARAM {parent, path: 'loadBearing', value}: it moves no shape, so the fold leaves it out (designer_param.js index).
// The opened file's own value is read (OpenBuildingDb.statedOf) and never written over: a person's tick stands beside it and wins. Nobody said it = null = "not stated", never a "no".
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StructuralMark = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§MARK', PATH = 'loadBearing', NAME = 'LoadBearing';
  // the standard's own sets for the property (IFC4: Pset_WallCommon, Pset_SlabCommon, Pset_ColumnCommon)
  var PSET = { IfcWall: 'Pset_WallCommon', IfcWallStandardCase: 'Pset_WallCommon', IfcSlab: 'Pset_SlabCommon', IfcColumn: 'Pset_ColumnCommon' };
  var DRAWN = { GEOM_WALL: 'IfcWall', GEOM_SLAB: 'IfcSlab', GEOM_COLUMN: 'IfcColumn' };
  var par = function (o) { var P = o && o.parameters; return typeof P === 'string' ? JSON.parse(P) : P || {}; };

  /** What the log says: fid → {value, id}. The latest row wins; the second piece of a split wall is as its first until it is marked itself. */
  function marks(ops) {
    var M = new Map(), half = []; (ops || []).forEach(function (o) { var P = par(o);
      if (o.op_type === 'GEOM_PARAM') { if (P.path === PATH && P.parent != null) M.set(String(P.parent), { value: P.value === true, id: o.id }); return; }
      if (typeof P[PATH] === 'boolean') M.set(String(o.id), { value: P[PATH], id: o.id }); if (o.op_type === 'GEOM_WALL' && P.split && P.split.of != null) half.push([String(o.id), String(P.split.of)]); });
    half.forEach(function (h) { if (!M.has(h[0]) && M.has(h[1])) M.set(h[0], M.get(h[1])); }); return M;
  }
  /** A file's text for a yes or a no; anything else is null. */
  function yes(t) { return /^(true|\.t\.|t|1)$/i.test(String(t)) ? true : /^(false|\.f\.|f|0)$/i.test(String(t)) ? false : null; }
  /** The value now and who says it. stated = the file's own (true, false or null). */
  function of(fid, M, stated) { var m = M.get(String(fid)); if (stated === undefined) stated = null; return m ? { value: m.value, by: 'here', stated: stated } : { value: stated, by: stated === null ? null : 'file', stated: stated }; }
  function text(v) { var w = function (b) { return b ? 'Yes' : 'No'; }; return v.value === null ? 'not stated' : v.by === 'file' ? w(v.value) + ', as its file says' : w(v.value) + ', marked here' + (v.stated !== null && v.stated !== v.value ? ' (its file says ' + w(v.stated).toLowerCase() + ')' : ''); }

  // ---- browser only below ----
  var ctx = null, box = null, tick = null, note = null, stated = {}, seen = '';
  var live = function () { return window.Bonsai.oplog.db ? window.Bonsai.oplog._geomOps() : []; };
  /** The file's own values, guid → true / false, of the building open now. */
  async function fileSays() { var O = window.OpenBuildingDb, db = O && window.__dwBuf ? await O.get() : null, out = {}; if (db) { var L = O.statedOf(db, NAME); Object.keys(L).forEach(function (g) { var y = yes(L[g]); if (y !== null) out[g] = y; }); } stated = out; return out; }
  function classOf(fid, ops) { var o = ops.find(function (x) { return String(x.id) === String(fid); }), P = par(o); return !o ? null : P.ifc_class || DRAWN[o.op_type] || ctx.classOf(fid); }
  function now(fid, ops) { ops = ops || live(); var g = (window.__arcGuidByFid || {})[fid]; return PSET[classOf(fid, ops)] ? of(fid, marks(ops), g != null && g in stated ? stated[g] : null) : null; }

  /** Mark elements yes or no: one row for each that says something else now, one gesture, one Ctrl+Z. */
  async function set(fids, value) {
    var ops = live(), L = fids.filter(function (f) { var v = now(f, ops); return v && !(v.value === value && (v.by === 'here' || value === v.stated)); });
    if (!L.length) { console.log(TAG + ' set value=' + value + ' rows=0 (already so)'); return { ok: true, rows: 0 }; }
    await window.Bonsai.paramLib(); var r = await window.Bonsai.oplog.commitGesture(L.map(function (f) { return { op_type: 'GEOM_PARAM', params: { parent: f, path: PATH, value: value } }; }));
    ctx.syncHistory(); ctx.setStat((value ? 'Load-bearing: ' : 'Not load-bearing: ') + L.length + ' element' + (L.length === 1 ? '' : 's') + ' (Ctrl+Z undoes it)'); console.log(TAG + ' set value=' + value + ' rows=' + L.length + ' fids=' + L.join(',') + ' verify=' + r.verify); return { ok: true, rows: L.length };
  }
  /** Which class the running tool draws, or null: only a wall, a floor and a column take the mark. */
  function drawing() { var W = window.DesignerWall; if (!W || !W.active) return undefined; return W.tool === 'wall' ? 'IfcWall' : W.tool === 'column' ? 'IfcColumn' : W.tool === 'slab' && window.RoofGeom ? window.RoofGeom.KINDS[W.kind].ifc_class : null; }
  /** The tick as it stands: of the running tool, else of what is selected. */
  function paint() {
    if (!box) return; var d = drawing(), W = window.DesignerWall, ids = Array.from(window.Bonsai._selSet || []), show = false, on = false, half = false, say = '';
    if (d !== undefined) { show = !!PSET[d]; on = show && !!W.bearing; say = 'What you draw next carries load: written as LoadBearing in the IFC'; }
    else if (ids.length) { var ops = live(), L = ids.map(function (f) { return now(f, ops); }); show = L.every(Boolean);
      if (show) { var same = L.every(function (v) { return v.value === L[0].value; }); on = same && L[0].value === true; half = !same || L[0].value === null; say = L.length === 1 ? 'Load-bearing: ' + text(L[0]) : same ? 'All ' + L.length + ': ' + text(L[0]) : 'Not the same for all ' + L.length; note.textContent = !same ? ' (mixed)' : L[0].value === null ? ' (not stated)' : ''; } }
    if (d !== undefined || !show) note.textContent = ''; box.style.display = show ? 'flex' : 'none'; tick.checked = on; tick.indeterminate = half; box.title = say;
    var key = show && d === undefined ? ids.join() + '|' + say : ''; if (key !== seen) { seen = key; if (ctx.refresh) ctx.refresh(); }   // an undo changes it too: the Properties panel says the same
  }
  /** ctx = { row: the element the tick stands in, classOf, setStat, syncHistory, refresh } */
  async function mount(c) {
    ctx = c; box = document.createElement('label'); box.id = 'dim-bearing'; box.style.cssText = 'display:none;pointer-events:auto;gap:5px;align-items:center;background:#13151a;border:1px solid #2c303a;border-radius:5px;padding:4px 7px;color:#c7cdd8;font-size:11px;white-space:nowrap;cursor:pointer';
    tick = document.createElement('input'); tick.type = 'checkbox'; tick.style.cssText = 'margin:0;accent-color:#4fc3f7'; note = document.createElement('span'); note.style.color = '#7f8aa0'; box.append(tick, 'Load-bearing', note); c.row.appendChild(box);
    tick.addEventListener('change', function () { var W = window.DesignerWall, v = tick.checked; if (W && W.active) { W.bearing = v; console.log(TAG + ' tool=' + W.tool + ' next=' + v); paint(); return; } set(Array.from(window.Bonsai._selSet || []), v).then(paint).catch(function (e) { c.setStat('FAIL ' + e.message); console.warn(TAG + ' fail ' + e.message); paint(); }); });
    window.addEventListener('dagevu:select', function () { fresh().then(paint); }); window.addEventListener('bonsai:oplog', paint); await fresh(); paint();
  }
  var buf = null; async function fresh() { if (buf !== window.__dwBuf) { buf = window.__dwBuf; await fileSays(); console.log(TAG + ' the file states it for ' + Object.keys(stated).length + ' elements'); } }

  /** The export's writer: add(op, class, product, guid) for each element, then write() once: one set for each (set, value), related to all that hold it. api, T, mID, label, gid(n) = the export's own. */
  async function writer(ops, x) {
    var M = marks(ops), S = await fileSays(), G = new Map(), n = { here: 0, file: 0 };
    return { add: function (op, cls, product, guid) { var set = PSET[cls], v = set ? of(op.id, M, guid != null && guid in S ? S[guid] : null) : null; if (!v || v.value === null || !product) return; n[v.by]++; var k = set + '|' + v.value; (G.get(k) || G.set(k, []).get(k)).push(product); },
      write: function () { var i = 0; G.forEach(function (prods, k) { var q = k.split('|'), p = x.api.CreateIfcEntity(x.mID, x.T.IFCPROPERTYSINGLEVALUE, x.label(NAME), null, x.api.CreateIfcType(x.mID, x.T.IFCBOOLEAN, q[1] === 'true'), null);
        var ps = x.api.CreateIfcEntity(x.mID, x.T.IFCPROPERTYSET, x.gid(2 * i), null, x.label(q[0]), null, [p]); x.api.WriteLine(x.mID, ps); x.api.WriteLine(x.mID, x.api.CreateIfcEntity(x.mID, x.T.IFCRELDEFINESBYPROPERTIES, x.gid(2 * i + 1), null, null, null, prods, ps)); i++; });
        console.log(TAG + ' export sets=' + i + ' marked_here=' + n.here + ' from_the_file=' + n.file); return n; } };
  }
  return { PSET: PSET, marks: marks, yes: yes, of: of, text: text, now: now, set: set, paint: paint, mount: mount, writer: writer };
});
