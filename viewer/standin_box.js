// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// standin_box.js — §RVT_STANDIN_BOXES: a box that stands in for a shape the source does not hold must not hide the model.
// Spec: bim-ootb prompts/RVT_LANE.md §RVT-FILM-V3 F6. Witness: viewer/tests/witness_rvt_standin_boxes.js (W-RVT-STANDIN-BOXES).
// Display only: nothing here writes a DB; a not-drawn element stays in the DB, in Find and in every count.
// The rule (measured, held out on the IFC library before it was allowed to touch an IFC building): an element whose mesh is box-shaped
// (<= 12 triangles: the §GEOM_BOX_SHAPES test) and whose axis-aligned box holds >= SHARE of its building's other element centres (and at
// least MIN_INSIDE of them) is a stand-in. Largest share on the IFC library: 5.3 %; the Jebel reader's stand-ins: 11.6 % to 93.5 %.
(function (root) {
  'use strict';
  var SHARE = 0.10, MIN_INSIDE = 20;
  // row layout = streaming.js stream query: 0 guid, 1 geometry_hash, 4-6 centre, 11 ifc_class, 12 element_name, 13-15 bbox extents
  // off: guid -> the middle of its box from its centre columns (element_box_offset; none = 0)
  function find(rows, isBox, off) {
    var t0 = Date.now(), n = rows.length, idx = [], i;
    for (i = 0; i < n; i++) idx.push(i);
    var at = rows.map(function (r) { var o = off && off[r[0]]; return o ? [r[4] + o[0], r[5] + o[1], r[6] + o[2]] : [r[4], r[5], r[6]]; });
    idx.sort(function (a, b) { return at[a][0] - at[b][0]; });
    var xs = idx.map(function (k) { return at[k][0]; });
    function lower(v) { var lo = 0, hi = xs.length; while (lo < hi) { var m = (lo + hi) >> 1; if (xs[m] < v) lo = m + 1; else hi = m; } return lo; }
    var judged = 0, out = [], shares = [];
    for (i = 0; i < n; i++) {
      var r = rows[i];
      if (r[13] == null || r[14] == null || r[15] == null || !isBox(r[1])) continue;
      judged++;
      var hx = r[13] / 2, hy = r[14] / 2, hz = r[15] / 2, inside = 0;
      for (var c = at[i], j = lower(c[0] - hx); j < xs.length && xs[j] <= c[0] + hx; j++) {
        var o = at[idx[j]]; if (o === c) continue;
        if (Math.abs(o[1] - c[1]) < hy && Math.abs(o[2] - c[2]) < hz) inside++;
      }
      var share = n > 1 ? inside / (n - 1) : 0, rec = { guid: r[0], cls: r[11], name: String(r[12] || '').split(':')[0], inside: inside, share: share };
      if (share >= SHARE && inside >= MIN_INSIDE) out.push(rec); else shares.push(share);
    }
    out.sort(function (a, b) { return b.share - a.share; });
    return { standins: out, judged: judged, maxShareLeft: shares.length ? Math.max.apply(null, shares) : 0, ms: Date.now() - t0 };
  }
  /** Log the result and return rows without the stand-ins. isBox(hash) -> true when that mesh has <= 12 triangles. */
  function filterRows(rows, isBox, label, db) {
    if (!rows.length) { console.log('§RVT_STANDIN_BOXES bld=' + (label || '?') + ' elements=0 VACUOUS — nothing judged'); return rows; }
    var off = {}; try { var q = db.exec('SELECT guid, ox, oy, oz FROM element_box_offset'); if (q.length) q[0].values.forEach(function (v) { off[v[0]] = v.slice(1); }); } catch (e) { /* no such table */ }
    var r = find(rows, isBox, off), drop = {};
    r.standins.forEach(function (s) { drop[s.guid] = 1; });
    console.log('§RVT_STANDIN_BOXES bld=' + (label || '?') + ' elements=' + rows.length + ' box_shaped_judged=' + r.judged + ' standins=' + r.standins.length +
      ' top=[' + r.standins.slice(0, 8).map(function (s) { return s.cls + ':' + s.name.slice(0, 28) + ':' + (100 * s.share).toFixed(1) + '%'; }).join(' | ') + ']' +
      ' max_share_left=' + (100 * r.maxShareLeft).toFixed(1) + '% ms=' + r.ms + (r.judged ? '' : ' (no box-shaped element: nothing to judge)'));
    root.StandinBox.last = { bld: label, standins: r.standins, maxShareLeft: r.maxShareLeft, judged: r.judged };
    (root.StandinBox.byBuilding || (root.StandinBox.byBuilding = {}))[label || '?'] = root.StandinBox.last;
    return r.standins.length ? rows.filter(function (row) { return !drop[row[0]]; }) : rows;
  }
  // §RVT-REFUSE-STANDIN (prompts/RVT_LANE.md): the ONE rule both apps use. The reader wrote a box (one of BOX_SOURCES) where the .rvt HOLDS a
  // saved mesh it could not read: that box is a fallback presented as the element, so it is REFUSED (not drawn, said loudly), the IFC-era
  // §GEOM-HARDFAIL rule. The reason is judged by what it SAYS (§RVT-DECISION-LOG): every refusal names a shape the file holds, but for those that say the
  // file holds none (no_saved_…, no_triangles) or that nobody looked (not_a_candidate, not_offered). Those, and no refusal, = outside this rule (counted).
  var BOX_SOURCES = ['partition_element_record_bbox', 'partition_family_instance_turned_box', 'partition_family_instance_oriented_box', 'partition_beam_box_along_axis',
    'partition_element_record_column_cut'];
  var NOT_HELD = /^(no_saved_|no_triangles|not_a_candidate|not_offered)/;
  function readerRefused(bodySource, refusal) {
    var f = String(refusal || '');
    return BOX_SOURCES.indexOf(String(bodySource || '')) >= 0 && !!f && !NOT_HELD.test(f);
  }
  // §RVT-DECISION-LOG (prompts/RVT_LANE_LOG.md; Witness: W-RVT-DECISION-LOG): what the reader decided for each class, in the console, so a file nobody else
  // holds tells its own story. psets = rows [guid, pset, name, value]; classOf(guid) -> IFC class. Returns { lines, bad, classes }; null = not a .rvt model.
  function decisions(file, psets, classOf) {
    var by = {}, C = {}, T = { n: 0, shape: 0, own: 0, refused: 0, none: 0, not: 0 }, whole = [], failed = null, lines = [];
    psets.forEach(function (r) { if (r[1] === 'RvtElementRecordGeometry') (by[r[0]] || (by[r[0]] = {}))[r[2]] = r[3]; });
    var gs = Object.keys(by); if (!gs.length) return null;
    var top = function (o, n) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).slice(0, n).map(function (k) { return k + '=' + o[k]; }).join(' | ') || '-'; };
    gs.forEach(function (g) {
      var s = String(by[g].BodySource || 'none'), f = String(by[g].SavedMeshRefusal || ''), k = classOf(g) || '?', c = C[k] || (C[k] = { n: 0, shape: 0, own: 0, refused: 0, none: 0, not: 0, src: {}, why: {} });
      var parts = /whole_drawn_by_its_parts/.test(f);   // a roof or stair drawn as its parts: no body of its own is right
      var cell = s === 'saved_graphics_mesh' ? 'shape' : readerRefused(s, f) ? 'refused' : /^not_offered/.test(f) ? 'not' : isReaderBox(s) && !parts ? 'none' : 'own';
      c.n++; c[cell]++; T.n++; T[cell]++;
      if (cell !== 'shape') c.src[s] = (c.src[s] || 0) + 1;
      if (f && !parts) { var w = f.replace(/\d{2,}/g, '#').slice(0, 90); c.why[w] = (c.why[w] || 0) + 1; }
      if (/^not_offered/.test(f)) failed = f;
    });
    Object.keys(C).sort(function (a, b) { return C[b].n - C[a].n; }).forEach(function (k) {
      var c = C[k], lost = c.refused + c.not;
      if (lost && lost === c.n) whole.push(k);
      if (lost || c.none || Object.keys(c.why).length) lines.push('§RVT_DECISIONS file=' + file + ' class=' + k + ' elements=' + c.n + ' saved_shape=' + c.shape + ' own_solid=' + c.own + ' refused=' + c.refused +
        ' box_no_shape_in_file=' + c.none + ' not_looked_at=' + c.not + ' other_sources=[' + top(c.src, 4) + '] reasons=[' + top(c.why, 3) + ']');
    });
    var bad = !!failed || whole.length > 0;
    lines.push('§RVT_DECISIONS_VERDICT file=' + file + ' elements=' + T.n + ' saved_shape=' + T.shape + ' own_solid=' + T.own + ' refused=' + T.refused + ' box_no_shape_in_file=' + T.none +
      ' not_looked_at=' + T.not + ' whole_classes_lost=[' + whole.join(',') + '] ' + (failed ? 'FAIL the reader looked at no saved shape of this file (' + failed + '): roofs are flat and family instances are boxes'
        : whole.length ? 'FAIL every element of these classes lost its shape' : T.refused ? 'WARN refused elements are not drawn' : 'OK'));
    return { lines: lines, bad: bad, classes: C, total: T };
  }
  function isReaderBox(bodySource) { return BOX_SOURCES.indexOf(String(bodySource || '')) >= 0; }
  // rows of [guid, name, value] (pset RvtElementRecordGeometry) -> { refused: {guid: {reason}}, outside: n }
  function refusedFromPsets(psetRows) {
    var by = {}, refused = {}, outside = 0;
    psetRows.forEach(function (r) { (by[r[0]] || (by[r[0]] = {}))[r[1]] = r[2]; });
    Object.keys(by).forEach(function (g) {
      var b = by[g].BodySource, f = by[g].SavedMeshRefusal;
      if (readerRefused(b, f)) refused[g] = { reason: String(f).replace(/\d{2,}/g, '#').slice(0, 90) };
      else if (isReaderBox(b)) outside++;
    });
    return { refused: refused, outside: outside };
  }
  // §RVT-REFUSE-AFTER-MERGE: the refused list of the open database. `held` is what the last call returned: good while the database is the same object AND
  // its element_psets ends at the same row (a merge adds rows to the SAME database). query(sql) -> rows; a database without the table answers rf: null.
  function refusedOf(db, query, held) {
    var last = 0;
    try { var q = query('SELECT MAX(rowid) FROM element_psets'); last = (q && q[0] && q[0][0]) || 0; } catch (e) { last = 0; }   // no table (IFC-only resident)
    if (held && held.db === db && held.last === last) return held;
    var rows = last ? query("SELECT guid, name, value FROM element_psets WHERE pset = 'RvtElementRecordGeometry'") || [] : [];
    return { db: db, last: last, n: rows.length, rf: rows.length ? refusedFromPsets(rows) : null };
  }
  // §RVT-REFUSE-FIND: is this element one the stream left out on purpose (refused, or a giant stand-in)? Whoever builds a mesh of its own asks this. `held` = refusedOf's answer.
  function leftOut(guid, held) {
    if (held && held.rf && held.rf.refused[guid]) return true;
    var by = root.StandinBox.byBuilding || {};
    return Object.keys(by).some(function (k) { return by[k].standins.some(function (s) { return s.guid === guid; }); });
  }
  root.StandinBox = { find: find, filterRows: filterRows, SHARE: SHARE, MIN_INSIDE: MIN_INSIDE,
    BOX_SOURCES: BOX_SOURCES, readerRefused: readerRefused, decisions: decisions, isReaderBox: isReaderBox, refusedFromPsets: refusedFromPsets, refusedOf: refusedOf, leftOut: leftOut };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.StandinBox;
})(typeof window !== 'undefined' ? window : globalThis);
