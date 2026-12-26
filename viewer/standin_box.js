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
  function find(rows, isBox) {
    var t0 = Date.now(), n = rows.length, idx = [], i;
    for (i = 0; i < n; i++) idx.push(i);
    idx.sort(function (a, b) { return rows[a][4] - rows[b][4]; });
    var xs = idx.map(function (k) { return rows[k][4]; });
    function lower(v) { var lo = 0, hi = xs.length; while (lo < hi) { var m = (lo + hi) >> 1; if (xs[m] < v) lo = m + 1; else hi = m; } return lo; }
    var judged = 0, out = [], shares = [];
    for (i = 0; i < n; i++) {
      var r = rows[i];
      if (r[13] == null || r[14] == null || r[15] == null || !isBox(r[1])) continue;
      judged++;
      var hx = r[13] / 2, hy = r[14] / 2, hz = r[15] / 2, inside = 0;
      for (var j = lower(r[4] - hx); j < xs.length && xs[j] <= r[4] + hx; j++) {
        var o = rows[idx[j]]; if (o === r) continue;
        if (Math.abs(o[5] - r[5]) < hy && Math.abs(o[6] - r[6]) < hz) inside++;
      }
      var share = n > 1 ? inside / (n - 1) : 0, rec = { guid: r[0], cls: r[11], name: String(r[12] || '').split(':')[0], inside: inside, share: share };
      if (share >= SHARE && inside >= MIN_INSIDE) out.push(rec); else shares.push(share);
    }
    out.sort(function (a, b) { return b.share - a.share; });
    return { standins: out, judged: judged, maxShareLeft: shares.length ? Math.max.apply(null, shares) : 0, ms: Date.now() - t0 };
  }
  /** Log the result and return rows without the stand-ins. isBox(hash) -> true when that mesh has <= 12 triangles. */
  function filterRows(rows, isBox, label) {
    if (!rows.length) { console.log('§RVT_STANDIN_BOXES bld=' + (label || '?') + ' elements=0 VACUOUS — nothing judged'); return rows; }
    var r = find(rows, isBox), drop = {};
    r.standins.forEach(function (s) { drop[s.guid] = 1; });
    console.log('§RVT_STANDIN_BOXES bld=' + (label || '?') + ' elements=' + rows.length + ' box_shaped_judged=' + r.judged + ' standins=' + r.standins.length +
      ' top=[' + r.standins.slice(0, 8).map(function (s) { return s.cls + ':' + s.name.slice(0, 28) + ':' + (100 * s.share).toFixed(1) + '%'; }).join(' | ') + ']' +
      ' max_share_left=' + (100 * r.maxShareLeft).toFixed(1) + '% ms=' + r.ms + (r.judged ? '' : ' (no box-shaped element: nothing to judge)'));
    root.StandinBox.last = { bld: label, standins: r.standins, maxShareLeft: r.maxShareLeft, judged: r.judged };
    (root.StandinBox.byBuilding || (root.StandinBox.byBuilding = {}))[label || '?'] = root.StandinBox.last;
    return r.standins.length ? rows.filter(function (row) { return !drop[row[0]]; }) : rows;
  }
  // §RVT-REFUSE-STANDIN (prompts/RVT_LANE.md): the ONE rule both apps use. The reader wrote a box (one of BOX_SOURCES) where the .rvt HOLDS a
  // saved mesh it could not read (SavedMeshRefusal "partial: <reason>"): that box is a fallback presented as the element, so it is REFUSED
  // (not drawn, said loudly), the IFC-era §GEOM-HARDFAIL rule. no_saved_mesh / not_a_candidate / no refusal = outside this rule (counted).
  var BOX_SOURCES = ['partition_element_record_bbox', 'partition_family_instance_turned_box', 'partition_beam_box_along_axis'];
  function readerRefused(bodySource, refusal) {
    return BOX_SOURCES.indexOf(String(bodySource || '')) >= 0 && /^partial\b/.test(String(refusal || ''));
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
    BOX_SOURCES: BOX_SOURCES, readerRefused: readerRefused, isReaderBox: isReaderBox, refusedFromPsets: refusedFromPsets, refusedOf: refusedOf, leftOut: leftOut };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.StandinBox;
})(typeof window !== 'undefined' ? window : globalThis);
