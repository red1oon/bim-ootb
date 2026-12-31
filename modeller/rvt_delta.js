// ⚠ DO NOT REMOVE — §RVT-ROUNDTRIP-B B6.2 (bim-compiler prompts/MODELLER_MASTER.md). Witness: W-RVTDELTA-MAKE. Read the log after every run.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// rvt_delta.js — the Modeller's edits on a model opened from a .rvt (or a Revit-exported IFC) → the change file `<model>.rvtdelta.json` a Revit
// add-in applies (B1). Pure: reads the building DB + the op-log, writes nothing. EXACT-ID-ONLY (B2 / B2a): an op names its element by the pair
// (ElementId = the IFC Tag kept in element_source_id, GlobalId); an element without that pair, a reader-only element or a box body is never a
// target, it goes to `not_applied_here` with its reason. v1 kinds: move, delete, set_param (§RVT-ROUNDTRIP-TOUR T-G4: a GEOM_PARAM row whose path is
// 'rvt.<RvtIO built-in name>', text only). v2 (bim-ootb prompts/RVT_LANE.md §RVT-ONE-APPLY) adds retype: ONE GEOM_PARAM row {path:'rvt.ELEM_TYPE_PARAM',
// value:<type ElementId>, expect:<the type the reader read>} → {kind:'retype', value:{kind:'type_id', type_id, name}, expect:{type_id, name}} (a type that
// already exists in the file; no creation). Everything else is listed, never guessed. Log tag §RVTDELTA.
// §RVT-W8-STRETCH (bim-ootb prompts/RVT_LANE_LOG.md; Witness: W-RVT-PIPE-STRETCH): a GEOM_SCALE of a straight pipe or duct on ONE axis → {kind:'stretch',
// value:{kind:'axis_factor', axis, factor}, expect:{length_m: the opened part's box on that axis}}: the low end stays. A turned part or two axes are listed, not written.
// §RVT-W8-INSULATION (bim-ootb prompts/RVT_LANE_LOG.md; Witness: W-RVT-INSULATED-SAVEBACK): o.covers = { partTag: [insulationTag, …] } (RvtParams.typesOf). The instrument moves
// or lengthens the part alone, so its insulation would be left behind: such an edit is listed with a plain sentence, not written. The add-in route is Revit's own move: not asked.
// engine 'rvt-vault' (§RVT-ONE-APPLY, the instrument's one apply path): the table is asked with engine 'rvtio' for set_param and 'rvt-vault' for move / delete / retype.
// engine 'rvtio' (the local write route): what it may write is the CONTROL TABLE's call (§RVT-PARITY step 2, o.capability); a refused op lands in not_applied_here with the table's reason (capability:<status>).
// Input ops = the LIVE op-log: rows of `Bonsai.oplog._geomOps()` ({id, op_type, parameters}) or raw kernel_ops rows (parameters as a JSON string,
// `undone` flag): an undone row is skipped, and a GEOM_INSERT whose id is a seed of the open (in guidByFid) is the opened model, not an edit (B6 review).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RvtDelta = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var FORMAT = 'bimootb.rvtdelta', VERSION = 2, TYPE_PARAM = 'ELEM_TYPE_PARAM';
  // §RVT-ROUNDTRIP-TOUR T-G4: the text parameters RvtIO writes, by its built-in name (ids = Revit's BuiltInParameter, as RvtIO's edit-parameters takes them)
  var RVT_PARAMS = { ALL_MODEL_MARK: -1001203, ALL_MODEL_INSTANCE_COMMENTS: -1010106 };
  var HOSTED_RIDER = 'hosted-by', SANITY_M = 0.1, FRAME_REFS = 50, INSERT_STOREY_M = 1.5, INSERT_CANDIDATES = 24, ROOM_PLAN_M = 0.05, ROOM_Z_M = 0.3;   // §RVT-CREATE-INSERT: the instrument's own storey tolerance; 24 nearest proposals (1 in 3 fixtures was a usable template on the measured file)   // B2b: the exact guard is the file version; the location check is a sanity check   // Revit moves hosted elements with their host itself: writing the rider would move it twice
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
  // §RVT-W8-STRETCH: the opened element's box sizes (metres), x y z. A GEOM_SCALE scales a part about its box's low corner, on its own axes.
  function extent(db, guid) {
    var r = has(db, 'element_world_bbox') ? rows(db, 'SELECT minX,maxX,minY,maxY,minZ,maxZ FROM element_world_bbox WHERE guid=?', [guid]) : null;
    return r && r.length ? [r[0][1] - r[0][0], r[0][3] - r[0][2], r[0][5] - r[0][4]] : null;
  }
  function turned(p) { var pl = (p && p.placement) || {}; return !!(pl.rot || pl.rotX || pl.rotY || pl.rotZRad); }   // its own axes are not the file's
  var RUN_CLASS = /^Ifc(Pipe|Duct)Segment$/;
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
  function releaseOf(v) { var m = /20\d\d/.exec(String(v == null ? '' : v)); return m ? m[0] : null; }   // 'Autodesk Revit 2024 …' / 2024 → '2024'; unknown → null (the table says release_unknown)
  // build({ db, ops: [{ id, op_type, params }], guidByFid, source, made, readerOnly: { guid: kind } }) → { delta, stats, line }
  // sameKind(db, dw, o) → { elements:[possible templates {target, name, family, c:[x,y,z]}], present:[every element of the kind, template or not], family:bool, reason } — THE definition of "an element of a walked device's kind"
  // (§RVT-CREATE-INSERT: the candidates of an insert; §RVT-WALK-UNFINISHED: what makes a room already fitted). Each line is a table the model carries:
  //  class  — the walked class itself; a walk hands a terminal over as the generic IfcFlowTerminal (its rules' class), so for that class the
  //           elements are the file's *Terminal classes whose STORED discipline (elements_meta.discipline, the extractor's DISC_MAP) is the walk's;
  //  family — when the model names families (the .rvt reader's pset Other / Family), the walked device's own word (FLOOR_TRAP → "floor trap") must be
  //           in the family name; no such family = reason `insert_no_family_like`, never some other fixture.
  // dw = { ifc, disc, device, name } (a walked row's _dw). o.cache = an object kept across calls; o.deleted / o.readerOnly as build() has them.
  function sameKind(db, dw, o) {
    o = o || {}; var cache = o.cache || {}, cls = String(dw.ifc), disc = String(dw.disc || '');
    if (cache.__hasDisc == null) cache.__hasDisc = (rows(db, 'PRAGMA table_info(elements_meta)') || []).some(function (r) { return r[1] === 'discipline'; });
    var generic = cls === 'IfcFlowTerminal' && cache.__hasDisc && disc, key = generic ? cls + '|' + disc : cls;
    if (!cache[key]) {
      cache[key] = [];
      var sql = 'SELECT m.guid, m.element_name, b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ FROM elements_meta m JOIN element_source_id s ON s.guid = m.guid JOIN element_world_bbox b ON b.guid = m.guid WHERE ' +
        (generic ? "(m.ifc_class = ? OR (m.ifc_class LIKE 'Ifc%Terminal' AND m.discipline = ?))" : 'm.ifc_class = ?') + ' ORDER BY m.guid';
      (has(db, 'element_source_id') && has(db, 'element_world_bbox') ? rows(db, sql, generic ? [cls, disc] : [cls]) || [] : []).forEach(function (r) {
        if (o.deleted && o.deleted[r[0]]) return;
        var tg = target(db, r[0], o.readerOnly), fam = pset(db, r[0], 'Other', 'Family');
        // every element of the kind is kept (a fixture the writer cannot copy, e.g. a box body, still FITS its room); `target` is set only on a possible template
        cache[key].push({ target: tg.target || null, name: String(r[1] || '').toLowerCase(), family: fam == null ? null : String(fam).toLowerCase(), c: [(r[2] + r[3]) / 2, (r[4] + r[5]) / 2, (r[6] + r[7]) / 2] });
      });
    }
    var every = cache[key], word = String(dw.device || dw.name || '').replace(/_/g, ' ').trim().toLowerCase(), fam = every.some(function (c) { return c.family != null; });
    if (fam) every = word ? every.filter(function (c) { return c.family != null && c.family.indexOf(word) >= 0; }) : [];
    var all = every.filter(function (c) { return c.target; });   // the possible templates
    var reason = all.length ? null : (fam && !every.length ? 'insert_no_family_like:' + (dw.device || dw.name || '?') : 'insert_no_template:' + cls);
    return { elements: all, present: every, family: fam, reason: reason };
  }
  // §RVT-WALK-UNFINISHED (bim-ootb prompts/RVT_LANE.md, owner decision 15): of a walk's placements on a model that already holds the discipline, keep only those
  // whose ROOM holds no element of the placement's kind (sameKind above). In the room = the element's box centre inside the room's own box
  // (rooms[guid] = [x0, x1, y0, y1, z0, z1] from the walker's own room source, DiscWalker.spacesOf, when the caller gives it; else element_world_bbox
  // of placement.spaceGuid; ROOM_PLAN_M in plan, ROOM_Z_M in height). A room with no box, or a kind with no element in the file, cannot
  // be called fitted: the placement is kept and counted. placements = the walker's own rows ({x, y, z, spaceGuid, ifc_class, disc, device, element_name}).
  function unfinished(db, placements, rooms) {
    var cache = {}, room = {}, keep = [], st = { placements: (placements || []).length, kept: 0, dropped_fitted_room: 0, unknown_room: 0, no_such_kind: 0 }, fitted = {}, open = {};
    (placements || []).forEach(function (p) {
      var k = sameKind(db, { ifc: p.ifc_class, disc: p.disc, device: p.device, name: p.element_name }, { cache: cache }), g = p.spaceGuid;
      if (!k.present.length) { st.no_such_kind++; keep.push(p); return; }
      if (g && room[g] === undefined && rooms) room[g] = rooms[g] || null;
      if (g && room[g] === undefined) { var r = has(db, 'element_world_bbox') ? rows(db, 'SELECT minX, maxX, minY, maxY, minZ, maxZ FROM element_world_bbox WHERE guid=?', [g]) : null; room[g] = r && r.length ? r[0] : null; }
      var b = g ? room[g] : null;
      if (!b) { st.unknown_room++; keep.push(p); return; }
      var hit = k.present.some(function (e) { return e.c[0] >= b[0] - ROOM_PLAN_M && e.c[0] <= b[1] + ROOM_PLAN_M && e.c[1] >= b[2] - ROOM_PLAN_M && e.c[1] <= b[3] + ROOM_PLAN_M && e.c[2] >= b[4] - ROOM_Z_M && e.c[2] <= b[5] + ROOM_Z_M; });
      if (hit) { st.dropped_fitted_room++; fitted[g] = 1; } else { keep.push(p); open[g] = 1; }
    });
    st.kept = keep.length; st.rooms_fitted = Object.keys(fitted).length; st.rooms_unfinished = Object.keys(open).length;
    st.line = '§DW-UNFINISHED placements=' + st.placements + ' kept=' + st.kept + ' dropped_fitted_room=' + st.dropped_fitted_room + ' unknown_room=' + st.unknown_room + ' no_such_kind=' + st.no_such_kind + ' rooms_fitted=' + st.rooms_fitted + ' rooms_unfinished=' + st.rooms_unfinished;
    return { keep: keep, stats: st };
  }
  function build(o) {
    var db = o.db, g = o.guidByFid || {}, ops = [], na = [], walked = [], moves = {}, order = [], deleted = {}, edited = {}, params = {}, porder = [], retypes = {}, rorder = [],
      scales = {}, sorder = [], askew = {},
      stats = { insert: 0, insert_candidates: 0, stretch: 0, move: 0, delete: 0, delete_by_seed: 0, set_param: 0, set_param_noop: 0, retype: 0, retype_noop: 0, hosted_rider_skipped: 0, undone_skipped: 0, seed_rows: 0, seed_rows_by_guid: 0, anchor_rows: 0, derived_rows: 0, not_applied: {} };
    function skip(op, reason, guid) { na.push({ op: op.op_type, op_id: op.id == null ? null : op.id, global_id: guid || null, reason: reason }); stats.not_applied[reason.split(':')[0]] = (stats.not_applied[reason.split(':')[0]] || 0) + 1; }
    (o.ops || []).forEach(function (op) {
      var p = paramsOf(op), t = op.op_type;
      // §RVT-W8-STRETCH: an element of the opened model that stands turned, or was turned or mirrored since: a scale of it is on axes the file does not share
      if (!op.undone && t === 'GEOM_INSERT' && op.id != null && g[op.id] != null && turned(p)) askew[g[op.id]] = true;
      if (!op.undone && t === 'GEOM_ROTATE' && g[p.parent]) askew[g[p.parent]] = true;
      if (!op.undone && t === 'GEOM_MIRROR') (p.members || []).forEach(function (m) { if (g[m]) askew[g[m]] = true; });
      // §RVT-ONE-APPLY (measured on the live Modeller, W-RVT-HANDBACK-UI 2026-12-18): the Modeller's Delete is SOFT — it marks the element's creating row (the open's
      // seed GEOM_INSERT) and its children undone, it writes no GEOM_DELETE row. So an undone seed of the opened model IS a delete of that element.
      if (op.undone && t === 'GEOM_INSERT' && op.id != null && g[op.id] != null) {
        var gs = g[op.id], rs = target(db, gs, o.readerOnly); edited[gs] = true;
        if (!rs.target) return skip({ op_type: 'GEOM_DELETE', id: op.id }, rs.reason, gs);
        if (deleted[gs]) return;
        deleted[gs] = true; stats.delete_by_seed++;
        ops.push({ kind: 'delete', target: rs.target, expect: { exists: true, location_m: centre(db, gs) }, provenance: { source: 'rvt_element_record', user_action: 'modeller:delete (the seed row of the opened element is undone)', op_ids: [op.id] } });
        return;
      }
      if (op.undone) { stats.undone_skipped++; return; }
      if (t === 'GEOM_INSERT' && op.id != null && g[op.id] != null) { stats.seed_rows++; return; }
      // §RVT-ROUNDTRIP-TOUR (W-RVT-HANDBACK-UI H1, measured on the live Modeller): the open also writes inserts the bridge does not map (the
      // invisible void anchors, params.anchorOnly, and other seeds); an insert whose outputGuid IS an element of the opened model is that model, not an edit
      // …and the Modeller's own derivations placed at open with no user action (measured: 294 `provenance:'derived:grid'` columns on the public
      // file): not a Revit element and not an edit, so never a hand-back op; counted, so the line still shows them
      if (t === 'GEOM_INSERT' && /^derived:/.test(String(p.provenance || ''))) { stats.derived_rows++; return; }
      if (t === 'GEOM_INSERT' && p.outputGuid && rows(db, 'SELECT 1 FROM elements_meta WHERE guid=?', [p.outputGuid]).length) { stats.seed_rows_by_guid++; if (p.anchorOnly) stats.anchor_rows++; return; }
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
      } else if (t === 'GEOM_SCALE' && g[p.parent] && RUN_CLASS.test((target(db, g[p.parent], o.readerOnly).target || {}).class || '')) {
        var sg = g[p.parent];
        if (!scales[sg]) { scales[sg] = { target: target(db, sg, o.readerOnly).target, f: [1, 1, 1], from: [] }; sorder.push(sg); }
        ['fx', 'fy', 'fz'].forEach(function (k, a) { if (p[k] != null) scales[sg].f[a] *= Number(p[k]); });
        scales[sg].from.push(op.id == null ? null : op.id);
      } else if (t === 'GEOM_PARAM' && p.path === 'rvt.' + TYPE_PARAM) {   // §RVT-ONE-APPLY: a Revit retype, latest active row per element wins
        var gt = g[p.parent], rt = target(db, gt, o.readerOnly);
        if (!rt.target) return skip(op, rt.reason, gt);
        if (!retypes[gt]) { retypes[gt] = { target: rt.target, from: [] }; rorder.push(gt); }
        var num = function (v) { return v == null || v === '' || !/^-?\d+$/.test(String(v)) ? null : Number(v); };
        retypes[gt].value = num(p.value); retypes[gt].expect = num(p.expect); retypes[gt].name = p.name == null ? null : String(p.name); retypes[gt].expectName = p.expectName == null ? null : String(p.expectName);
        retypes[gt].from.push(op.id == null ? null : op.id);
      } else if (t === 'GEOM_PARAM' && /^rvt\./.test(String(p.path || ''))) {   // T-G4: latest active row per (element, parameter) wins
        var gp = g[p.parent], name = String(p.path).slice(4), rp = target(db, gp, o.readerOnly);
        if (!RVT_PARAMS.hasOwnProperty(name)) return skip(op, 'param_not_supported:' + name, gp);
        if (!rp.target) return skip(op, rp.reason, gp);
        var k = gp + '|' + name;
        if (!params[k]) { params[k] = { target: rp.target, name: name, from: [] }; porder.push(k); }
        params[k].value = p.value == null ? '' : String(p.value); params[k].expect = p.expect == null ? null : String(p.expect); params[k].from.push(op.id == null ? null : op.id);
      } else if (t === 'GEOM_INSERT' && p._dw && p._dw.ifc && p.placement && typeof p.placement.x === 'number' && typeof p.placement.y === 'number') {
        walked.push({ op: op, p: p });   // §RVT-CREATE-INSERT: a walked device (modeller.html _commitDiscWalk) → an `insert` op below
      } else {
        skip(op, 'v1_kind_not_mapped:' + t, g[p.parent] || null);
      }
    });
    // the insulation of a part whose move or length the instrument would write → the sentence for not_applied_here, or null
    function leftBehind(t, stretch) {
      var by = o.engine === 'rvt-vault' && o.covers && o.covers[String(t.element_id)]; if (!by || !by.length) return null;
      var part = t.class === 'IfcPipeSegment' ? 'pipe' : t.class === 'IfcDuctSegment' ? 'duct' : 'element';
      return 'insulated: ' + part + ' ' + t.element_id + ' carries insulation (element ' + by.join(', ') + ') that would ' + (stretch ? 'keep its old length' : 'stay at the old place') + ', so this ' + (stretch ? 'change of length' : 'move') + ' is not written into the .rvt. Make it in Revit.';
    }
    order.forEach(function (guid) {
      var m = moves[guid];
      if (deleted[guid]) return;   // moved, then deleted: the delete stands alone
      if (!m.d[0] && !m.d[1] && !m.d[2]) return;   // moves that cancel out change nothing
      var left = leftBehind(m.target, false);
      if (left) return skip({ op_type: 'GEOM_MOVE', id: m.from[m.from.length - 1] }, left, guid);
      var c = centre(db, guid);
      ops.push({ kind: 'move', target: m.target, value: { kind: 'vector_m', dx: r6(m.d[0]), dy: r6(m.d[1]), dz: r6(m.d[2]) },
        expect: { location_m: c ? c.map(r6) : null, tolerance_m: SANITY_M, check: 'sanity' },
        provenance: { source: 'rvt_element_record', expect_from: 'element_world_bbox centre + georef offset', user_action: 'modeller:GEOM_MOVE', op_ids: m.from } });
    });
    sorder.forEach(function (guid) {
      var s = scales[guid], on = [0, 1, 2].filter(function (a) { return Math.abs(s.f[a] - 1) > 1e-9; }), at = { op_type: 'GEOM_SCALE', id: s.from[s.from.length - 1] };
      if (deleted[guid] || !on.length) return;   // stretched, then deleted: the delete stands alone; scales that cancel out change nothing
      if (askew[guid]) return skip(at, 'stretch_on_a_turned_part', guid);
      if (on.length > 1) return skip(at, 'stretch_on_more_than_one_axis', guid);
      var left = leftBehind(s.target, true);
      if (left) return skip(at, left, guid);
      var ext = extent(db, guid);
      if (!ext) return skip(at, 'stretch_no_box', guid);
      ops.push({ kind: 'stretch', target: s.target, value: { kind: 'axis_factor', axis: 'xyz'[on[0]], factor: +s.f[on[0]].toFixed(9) }, expect: { length_m: r6(ext[on[0]]), tolerance_m: 0.005 },
        provenance: { source: 'rvt_element_record', expect_from: 'element_world_bbox size on that axis', user_action: 'modeller:GEOM_SCALE', op_ids: s.from } });
    });
    porder.forEach(function (k) {
      var q = params[k];
      if (q.expect != null && q.value === q.expect) { stats.set_param_noop++; return; }   // set back to what Revit has: nothing to write
      ops.push({ kind: 'set_param', target: q.target, param: { name: q.name, id: RVT_PARAMS[q.name] }, value: { kind: 'text', text: q.value }, expect: { text: q.expect },
        provenance: { source: 'rvt_saved_parameter', expect_from: 'the reader\'s savedParameters at open (pset RvtSavedParameters)', user_action: 'modeller:GEOM_PARAM', op_ids: q.from } });
    });
    rorder.forEach(function (gt) {
      var q = retypes[gt];
      if (deleted[gt]) return;   // retyped, then deleted: the delete stands alone
      if (q.value == null) return skip({ op_type: 'GEOM_PARAM', id: q.from[q.from.length - 1] }, 'retype_value_not_a_type_id', gt);
      if (q.expect != null && q.value === q.expect) { stats.retype_noop++; return; }   // set back to the type Revit has: nothing to write
      ops.push({ kind: 'retype', target: q.target, value: { kind: 'type_id', type_id: q.value, name: q.name }, expect: { type_id: q.expect, name: q.expectName },
        provenance: { source: 'rvt_type', expect_from: 'the reader\'s IFC at open (IfcRelDefinesByType: the type object\'s Tag = the Revit type ElementId)', user_action: 'modeller:GEOM_PARAM rvt.' + TYPE_PARAM, op_ids: q.from } });
    });
    // §RVT-CREATE-INSERT (bim-ootb prompts/RVT_LANE.md): a walked device becomes ONE `insert` op = a clone of an EXISTING instance of the same class in
    // the opened file ("Revit creates, we maintain": a family the file does not hold is never invented). The page proposes candidates, the instrument
    // decides (its rules R1 / R2 need the file's bytes): same IFC class, on the walked point's storey (|dz| <= INSERT_STOREY_M), the walk's own device name
    // first, then nearest in plan; each candidate carries the vector from ITS box centre to the walked point (frame-free, as a move is). The clone keeps
    // its template's height, level and rotation (the instrument writes plan only).
    // Which elements may stand as a template (each line is a table the model already carries, nothing guessed):
    //  class  — the walked class itself; a walk hands a terminal over as the generic IfcFlowTerminal (its rules' class), so for that class the
    //           candidates are the file's *Terminal classes whose STORED discipline (elements_meta.discipline, the extractor's DISC_MAP) is the walk's;
    //  family — when the model names families (the .rvt reader's pset Other / Family), the walked device's own word (FLOOR_TRAP → "floor trap") must be
    //           in the family name; no such family = the device is listed `insert_no_family_like`, never written as some other fixture.
    var kindCache = {};
    walked.forEach(function (w) {
      var dw = w.p._dw, cls = String(dw.ifc), pl = w.p.placement, pt = [pl.x, pl.y, typeof dw.cz === 'number' ? dw.cz : pl.z];
      var k = sameKind(db, dw, { deleted: deleted, readerOnly: o.readerOnly, cache: kindCache }), all = k.elements, want = String(dw.name || '').toLowerCase(), famHit = k.family;
      if (k.reason) return skip(w.op, k.reason, null);
      var cs = all.map(function (c) { return { c: c, d: [pt[0] - c.c[0], pt[1] - c.c[1], pt[2] - c.c[2]], nm: famHit || (want && c.name === want) ? 0 : 1 }; })
        .filter(function (x) { return Math.abs(x.d[2]) <= INSERT_STOREY_M; })
        .sort(function (a, b) { return a.nm - b.nm || (a.d[0] * a.d[0] + a.d[1] * a.d[1]) - (b.d[0] * b.d[0] + b.d[1] * b.d[1]) || (a.c.target.global_id < b.c.target.global_id ? -1 : 1); })
        .slice(0, INSERT_CANDIDATES);
      if (!cs.length) return skip(w.op, 'insert_no_template_on_storey:' + cls, null);
      stats.insert_candidates += cs.length;
      ops.push({ kind: 'insert', target: cs[0].c.target,
        candidates: cs.map(function (x) { return { element_id: x.c.target.element_id, global_id: x.c.target.global_id, class: x.c.target.class, dx: r6(x.d[0]), dy: r6(x.d[1]), dz: r6(x.d[2]) }; }),
        value: { kind: 'vector_m', dx: r6(cs[0].d[0]), dy: r6(cs[0].d[1]), dz: r6(cs[0].d[2]) }, expect: {},
        provenance: { source: 'modeller_walk', user_action: 'modeller:DISC_WALK', op_ids: [w.op.id == null ? null : w.op.id], device: dw.name || dw.device || null, disc: dw.disc || null, name_matched: cs[0].nm === 0 } });
    });
    // §RVT-PARITY step 2 (bim-compiler prompts/RVT_LANE.md): WHAT may be written is the control table's call, not this file's. o.capability(q) → { apply, reason, note }
    // is injected by the caller (modeller/rvt_params.js hands it RvtCapability.decide over modeller/rvt_write_capability.json); absent = no gate (the change-file
    // writer on its own, e.g. the add-in route's witnesses). An op the table does not let through is listed under not_applied_here with the table's reason + note.
    if (o.capability) ops = ops.filter(function (x) {
      var eng = o.engine === 'rvt-vault' ? (x.kind === 'set_param' ? 'rvtio' : 'rvt-vault') : (o.engine || null);   // §RVT-ONE-APPLY: who writes this kind
      var q = { op_kind: x.kind === 'insert' ? 'GEOM_INSERT' : x.kind === 'move' ? 'GEOM_MOVE' : x.kind === 'stretch' ? 'GEOM_SCALE' : x.kind === 'delete' ? 'GEOM_DELETE' : x.kind === 'retype' ? 'GEOM_RETYPE' : 'GEOM_PARAM', element_class: x.target.class,
        param: x.param ? x.param.name : null, revit_release: releaseOf((o.source || {}).revit), engine: eng };
      var d = o.capability(q);
      if (d.apply) return true;
      na.push({ op: x.kind, op_id: (x.provenance.op_ids || [null])[0], global_id: x.target.global_id, reason: d.reason, note: d.note || '' });
      stats.not_applied[d.reason] = (stats.not_applied[d.reason] || 0) + 1; return false;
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
    var line = '§RVTDELTA ops=' + ops.length + ' move=' + stats.move + ' stretch=' + stats.stretch + ' delete=' + stats.delete + ' set_param=' + stats.set_param + ' set_param_noop=' + stats.set_param_noop + ' retype=' + stats.retype + ' retype_noop=' + stats.retype_noop + ' delete_by_seed=' + stats.delete_by_seed + ' insert=' + stats.insert + ' insert_candidates=' + stats.insert_candidates + ' engine=' + (o.engine || 'addin') + ' not_applied=' + na.length + ' ' + JSON.stringify(stats.not_applied) + ' hosted_rider_skipped=' + stats.hosted_rider_skipped + ' undone_skipped=' + stats.undone_skipped + ' seed_rows=' + stats.seed_rows + ' seed_rows_by_guid=' + stats.seed_rows_by_guid + ' anchor_rows=' + stats.anchor_rows + ' derived_rows=' + stats.derived_rows + ' frame_refs=' + refs.length + ' document_version=' + (src.document_guid ? 'yes' : 'MISSING');
    return { delta: delta, stats: stats, line: line };
  }
  // validate(delta) → [] when the file has the B1 shape; else the list of what is wrong (the witness's schema check: no dependency needed)
  function validate(d) {
    var e = [];
    if (!d || d.format !== FORMAT) e.push('format'); if (!d || (d.version !== VERSION && d.version !== 1)) e.push('version');   // a v1 file (no retype) stays readable
    if (!d || !Array.isArray(d.ops)) { e.push('ops'); return e; }
    if (!Array.isArray(d.not_applied_here)) e.push('not_applied_here');
    if (!d.frame || !Array.isArray(d.frame.refs)) e.push('frame.refs');
    d.ops.forEach(function (x, i) {
      if (x.kind === 'stretch' && !(x.value && x.value.kind === 'axis_factor' && /^[xyz]$/.test(x.value.axis) && x.value.factor > 0 && x.expect && typeof x.expect.length_m === 'number')) e.push('ops[' + i + '].value');
      if (['move', 'stretch', 'delete', 'set_param', 'retype', 'insert'].indexOf(x.kind) < 0 || (x.kind === 'retype' && d.version === 1)) e.push('ops[' + i + '].kind');
      if (x.kind === 'retype' && !(x.value && x.value.kind === 'type_id' && Number.isInteger(x.value.type_id) && x.expect && (x.expect.type_id === null || Number.isInteger(x.expect.type_id)))) e.push('ops[' + i + '].value');
      if (x.kind === 'set_param' && !(x.param && Number.isInteger(x.param.id) && typeof x.param.name === 'string' && x.value && x.value.kind === 'text' && typeof x.value.text === 'string')) e.push('ops[' + i + '].param');
      var t = x.target || {};
      if (!Number.isInteger(t.element_id)) e.push('ops[' + i + '].target.element_id');
      if (typeof t.global_id !== 'string' || t.global_id.length !== 22) e.push('ops[' + i + '].target.global_id');
      if (!x.expect) e.push('ops[' + i + '].expect');
      if (!x.provenance || !x.provenance.source) e.push('ops[' + i + '].provenance');
      if (x.kind === 'insert' && !(Array.isArray(x.candidates) && x.candidates.length && x.candidates.every(function (c) { return Number.isInteger(c.element_id) && typeof c.global_id === 'string' && ['dx', 'dy', 'dz'].every(function (k) { return typeof c[k] === 'number'; }); }))) e.push('ops[' + i + '].candidates');
      if (x.kind === 'move' && !(x.value && ['dx', 'dy', 'dz'].every(function (k) { return typeof x.value[k] === 'number'; }))) e.push('ops[' + i + '].value');
    });
    return e;
  }
  return { FORMAT: FORMAT, VERSION: VERSION, TYPE_PARAM: TYPE_PARAM, RVT_PARAMS: RVT_PARAMS, HOSTED_RIDER: HOSTED_RIDER, SANITY_M: SANITY_M, build: build, validate: validate, target: target, paramsOf: paramsOf, sameKind: sameKind, unfinished: unfinished };
});
