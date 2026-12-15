// ⚠ DO NOT REMOVE — §RVT-ROUNDTRIP-B B6.2 (bim-compiler prompts/MODELLER_MASTER.md). Witness: W-RVTDELTA-MAKE. Read the log after every run.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// rvt_delta.js — the Modeller's edits on a model opened from a .rvt (or a Revit-exported IFC) → the change file `<model>.rvtdelta.json` a Revit
// add-in applies (B1). Pure: reads the building DB + the op-log, writes nothing. EXACT-ID-ONLY (B2 / B2a): an op names its element by the pair
// (ElementId = the IFC Tag kept in element_source_id, GlobalId); an element without that pair, a reader-only element or a box body is never a
// target, it goes to `not_applied_here` with its reason. v1 kinds: move, delete. Everything else is listed, never guessed. Log tag §RVTDELTA.
// Input ops = the LIVE op-log: rows of `Bonsai.oplog._geomOps()` ({id, op_type, parameters}) or raw kernel_ops rows (parameters as a JSON string,
// `undone` flag): an undone row is skipped, and a GEOM_INSERT whose id is a seed of the open (in guidByFid) is the opened model, not an edit (B6 review).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RvtDelta = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var FORMAT = 'bimootb.rvtdelta', VERSION = 1;
  var HOSTED_RIDER = 'hosted-by', SANITY_M = 0.1, FRAME_REFS = 50;   // B2b: the exact guard is the file version; the location check is a sanity check   // Revit moves hosted elements with their host itself: writing the rider would move it twice
  function rows(db, sql, args) {
    try { var st = db.prepare(sql); if (args) st.bind(args); var out = []; while (st.step()) out.push(st.get()); st.free(); return out; } catch (e) { return null; }
  }
  function has(db, t) { var r = rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", [t]); return !!(r && r.length); }
  function meta(db, k) { var r = rows(db, 'SELECT value FROM project_metadata WHERE key=?', [k]); return r && r.length ? r[0][0] : null; }
  function pset(db, guid, ps, name) {
    var tabs = ['element_pset_native', 'element_pset_common'];
    for (var i = 0; i < tabs.length; i++) {
      if (!has(db, tabs[i])) continue;
      var r = rows(db, 'SELECT value FROM "' + tabs[i] + '" WHERE guid=? AND pset=? AND name=?', [guid, ps, name]);
      if (r && r.length) return r[0][0];
    }
    return null;
  }
  // target(db, guid, readerOnly) → { target } | { reason }
  function target(db, guid, readerOnly) {
    if (!guid) return { reason: 'no_element' };
    var m = rows(db, 'SELECT ifc_class FROM elements_meta WHERE guid=?', [guid]);
    if (!m || !m.length) return { reason: 'not_in_opened_model' };
    if (readerOnly && readerOnly[guid]) return { reason: 'reader_only:' + readerOnly[guid] };
    var t = has(db, 'element_source_id') ? rows(db, 'SELECT tag FROM element_source_id WHERE guid=?', [guid]) : null;
    if (!t || !t.length || !/^-?\d+$/.test(String(t[0][0]))) return { reason: 'no_element_id' };
    var body = pset(db, guid, 'RvtElementRecordGeometry', 'BodySource');
    if (body && /(bbox|box)$/.test(String(body))) return { reason: 'box_body:' + body };
    return { target: { element_id: Number(t[0][0]), global_id: guid, category: pset(db, guid, 'Other', 'Category'), class: m[0][0] } };
  }
  function centre(db, guid) {
    var r = has(db, 'element_world_bbox') ? rows(db, 'SELECT minX,maxX,minY,maxY,minZ,maxZ FROM element_world_bbox WHERE guid=?', [guid]) : null;
    if (!r || !r.length) return null;
    var b = r[0], off = [Number(meta(db, 'georef_offset_x') || 0), Number(meta(db, 'georef_offset_y') || 0), Number(meta(db, 'georef_offset_z') || 0)];
    return [(b[0] + b[1]) / 2 + off[0], (b[2] + b[3]) / 2 + off[1], (b[4] + b[5]) / 2 + off[2]];   // the reader's own frame (B6.2: the open shifted by the recorded offset)
  }
  function paramsOf(op) {
    var p = op.parameters != null ? op.parameters : op.params;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { p = null; } }
    return p || {};
  }
  var r6 = function (v) { return Math.round(v * 1e6) / 1e6; };
  // build({ db, ops: [{ id, op_type, params }], guidByFid, source, made, readerOnly: { guid: kind } }) → { delta, stats, line }
  function build(o) {
    var db = o.db, g = o.guidByFid || {}, ops = [], na = [], moves = {}, order = [], deleted = {}, edited = {},
      stats = { move: 0, delete: 0, hosted_rider_skipped: 0, undone_skipped: 0, seed_rows: 0, not_applied: {} };
    function skip(op, reason, guid) { na.push({ op: op.op_type, op_id: op.id == null ? null : op.id, global_id: guid || null, reason: reason }); stats.not_applied[reason.split(':')[0]] = (stats.not_applied[reason.split(':')[0]] || 0) + 1; }
    (o.ops || []).forEach(function (op) {
      if (op.undone) { stats.undone_skipped++; return; }
      var p = paramsOf(op), t = op.op_type;
      if (t === 'GEOM_INSERT' && op.id != null && g[op.id] != null) { stats.seed_rows++; return; }
      if (p.parent != null && g[p.parent]) edited[g[p.parent]] = true;
      if (t === 'GEOM_MOVE') {
        if (p.induced === HOSTED_RIDER) { stats.hosted_rider_skipped++; return; }
        var guid = g[p.parent], r = target(db, guid, o.readerOnly);
        if (!r.target) return skip(op, r.reason, guid);
        if (!moves[guid]) { moves[guid] = { target: r.target, d: [0, 0, 0], from: [] }; order.push(guid); }
        moves[guid].d[0] += Number(p.dx) || 0; moves[guid].d[1] += Number(p.dy) || 0; moves[guid].d[2] += Number(p.dz) || 0;
        moves[guid].from.push(op.id == null ? null : op.id);
      } else if (t === 'GEOM_DELETE') {
        var fids = p.featureIds && p.featureIds.length ? p.featureIds : [p.featureId];
        fids.forEach(function (fid) {
          var gd = g[fid], rd = target(db, gd, o.readerOnly);
          if (gd) edited[gd] = true;
          if (!rd.target) return skip(op, rd.reason, gd);
          if (deleted[gd]) return;
          deleted[gd] = true;
          ops.push({ kind: 'delete', target: rd.target, expect: { exists: true, location_m: centre(db, gd) }, provenance: { source: 'rvt_element_record', user_action: 'modeller:GEOM_DELETE', op_ids: [op.id == null ? null : op.id] } });
        });
      } else {
        skip(op, 'v1_kind_not_mapped:' + t, g[p.parent] || null);
      }
    });
    order.forEach(function (guid) {
      var m = moves[guid];
      if (deleted[guid]) return;   // moved, then deleted: the delete stands alone
      if (!m.d[0] && !m.d[1] && !m.d[2]) return;   // moves that cancel out change nothing
      var c = centre(db, guid);
      ops.push({ kind: 'move', target: m.target, value: { kind: 'vector_m', dx: r6(m.d[0]), dy: r6(m.d[1]), dz: r6(m.d[2]) },
        expect: { location_m: c ? c.map(r6) : null, tolerance_m: SANITY_M, check: 'sanity' },
        provenance: { source: 'rvt_element_record', expect_from: 'element_world_bbox centre + georef offset', user_action: 'modeller:GEOM_MOVE', op_ids: m.from } });
    });
    ops.forEach(function (x) { stats[x.kind]++; });
    // frame_refs (B2b): unedited elements with an ElementId and a mesh body, in GlobalId order, so the add-in fits its own frame (median shift)
    var refs = [];
    if (has(db, 'element_source_id')) {
      var cand = rows(db, 'SELECT s.guid FROM element_source_id s JOIN elements_meta m ON m.guid = s.guid ORDER BY s.guid') || [];
      for (var i = 0; i < cand.length && refs.length < FRAME_REFS; i++) {
        var gg = cand[i][0];
        if (edited[gg] || (o.readerOnly && o.readerOnly[gg])) continue;
        var tr = target(db, gg, o.readerOnly), cc = tr.target ? centre(db, gg) : null;
        if (cc) refs.push({ element_id: tr.target.element_id, global_id: gg, location_m: cc.map(r6) });
      }
    }
    stats.frame_refs = refs.length;
    var src = o.source || {};
    var delta = { format: FORMAT, version: VERSION, source: src, made: o.made || {}, frame: { fit: 'median_shift', refs: refs }, ops: ops, not_applied_here: na };
    var line = '§RVTDELTA ops=' + ops.length + ' move=' + stats.move + ' delete=' + stats.delete + ' not_applied=' + na.length + ' ' + JSON.stringify(stats.not_applied) + ' hosted_rider_skipped=' + stats.hosted_rider_skipped + ' undone_skipped=' + stats.undone_skipped + ' seed_rows=' + stats.seed_rows + ' frame_refs=' + refs.length + ' document_version=' + (src.document_guid ? 'yes' : 'MISSING');
    return { delta: delta, stats: stats, line: line };
  }
  // validate(delta) → [] when the file has the B1 shape; else the list of what is wrong (the witness's schema check: no dependency needed)
  function validate(d) {
    var e = [];
    if (!d || d.format !== FORMAT) e.push('format'); if (!d || d.version !== VERSION) e.push('version');
    if (!d || !Array.isArray(d.ops)) { e.push('ops'); return e; }
    if (!Array.isArray(d.not_applied_here)) e.push('not_applied_here');
    if (!d.frame || !Array.isArray(d.frame.refs)) e.push('frame.refs');
    d.ops.forEach(function (x, i) {
      if (['move', 'delete'].indexOf(x.kind) < 0) e.push('ops[' + i + '].kind');
      var t = x.target || {};
      if (!Number.isInteger(t.element_id)) e.push('ops[' + i + '].target.element_id');
      if (typeof t.global_id !== 'string' || t.global_id.length !== 22) e.push('ops[' + i + '].target.global_id');
      if (!x.expect) e.push('ops[' + i + '].expect');
      if (!x.provenance || !x.provenance.source) e.push('ops[' + i + '].provenance');
      if (x.kind === 'move' && !(x.value && ['dx', 'dy', 'dz'].every(function (k) { return typeof x.value[k] === 'number'; }))) e.push('ops[' + i + '].value');
    });
    return e;
  }
  return { FORMAT: FORMAT, VERSION: VERSION, HOSTED_RIDER: HOSTED_RIDER, SANITY_M: SANITY_M, build: build, validate: validate, target: target, paramsOf: paramsOf };
});
