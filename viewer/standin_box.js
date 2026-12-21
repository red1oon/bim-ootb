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
    // H3 (owner 2026-12-21, RVT_LANE.md §RVT-HYBRID): no quiet drop: every not-drawn element gets its own error line, once per building
    var seen = (root.StandinBox._loggedBoxes || (root.StandinBox._loggedBoxes = {}))[label || '?'] || (root.StandinBox._loggedBoxes[label || '?'] = {});
    r.standins.forEach(function (s) { if (seen[s.guid]) return; seen[s.guid] = 1; console.error('§RVT_STANDIN_BOXES_EL bld=' + (label || '?') + ' guid=' + s.guid + ' class=' + s.cls + ' share=' + (100 * s.share).toFixed(1) + '% (not drawn)'); });
    root.StandinBox.last = { bld: label, standins: r.standins, maxShareLeft: r.maxShareLeft, judged: r.judged };
    (root.StandinBox.byBuilding || (root.StandinBox.byBuilding = {}))[label || '?'] = root.StandinBox.last;
    return r.standins.length ? rows.filter(function (row) { return !drop[row[0]]; }) : rows;
  }
  // §RVT-REFUSE-STANDIN (prompts/RVT_LANE.md): the ONE rule both apps use. The reader wrote a box (one of BOX_SOURCES) where the .rvt HOLDS a
  // saved mesh it could not read (SavedMeshRefusal "partial: <reason>"): that box is a fallback presented as the element, so it is REFUSED
  // (not drawn, said loudly), the IFC-era §GEOM-HARDFAIL rule. no_saved_mesh / not_a_candidate / no refusal = outside this rule (counted).
  var BOX_SOURCES = ['partition_element_record_bbox', 'partition_family_instance_turned_box', 'partition_beam_box_along_axis'];
  // §RVT-HYBRID hard fail (RVT_LANE.md §RVT-HYBRID SPEC): 'partial: hybrid_no_direct_mesh' = the import took the saved mesh out of the IFC and got
  // no direct mesh for it: whatever BodySource says, the body in the DB is the slim IFC's stand-in, refused the same way.
  var HYBRID_REFUSAL = /^partial: hybrid_no_direct_mesh\b/;
  function readerRefused(bodySource, refusal) {
    if (HYBRID_REFUSAL.test(String(refusal || ''))) return true;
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
  // §RVT-REFUSE-STANDIN at draw time (moved here from streaming.js, so the witness runs the SAME code): rows of the stream query (0 guid, 11 ifc_class)
  // minus the refused ones (rf = refusedFromPsets). H3: every refused element gets ONE error line per building (Tag-free: GlobalId + class + reason),
  // however many stream passes run. -> { rows, refused, logged, byClass, byReason }
  function refuseRows(rows, rf, label) {
    var kept = [], byC = {}, byR = {}, refused = 0, logged = 0, key = label || '?';
    var seen = (root.StandinBox._loggedRefused || (root.StandinBox._loggedRefused = {}))[key] || (root.StandinBox._loggedRefused[key] = {});
    rows.forEach(function (r) {
      var x = rf.refused[r[0]]; if (!x) { kept.push(r); return; }
      refused++; byC[r[11]] = (byC[r[11]] || 0) + 1; byR[x.reason] = (byR[x.reason] || 0) + 1;
      if (!seen[r[0]]) { seen[r[0]] = 1; logged++; console.error('§RVT_REFUSED_STANDIN_EL bld=' + key + ' guid=' + r[0] + ' class=' + r[11] + " reason='" + x.reason + "' (not drawn)"); }
    });
    return { rows: kept, refused: refused, logged: logged, byClass: byC, byReason: byR };
  }
  root.StandinBox = { find: find, filterRows: filterRows, refuseRows: refuseRows, SHARE: SHARE, MIN_INSIDE: MIN_INSIDE,
    BOX_SOURCES: BOX_SOURCES, readerRefused: readerRefused, isReaderBox: isReaderBox, refusedFromPsets: refusedFromPsets };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.StandinBox;
})(typeof window !== 'undefined' ? window : globalThis);
