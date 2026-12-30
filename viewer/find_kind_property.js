// ⚠ DO NOT REMOVE — Scope: the ONE owner of "which property names the KINDS inside a Find type row" (prompts/BIM_PROJECT_FINANCE_LANE.md §KIND_PROPERTY).
// Pure (a query function in, rows out): no DOM, no property name typed here — the data decides. Witness: viewer/tests/witness_find_kind_property.js.
// Read the witness log after every run.
(function (global) {
  'use strict';
  var MIN_VALUES = 2, MAX_VALUES = 50;
  // g = the group: { col: 'storey'|'discipline' (fixed identifier, never user text), val, ifc, bld (optional building scope, as the tree's) }
  function _where(g) {
    if (!g || (g.col !== 'storey' && g.col !== 'discipline')) return null;
    return { sql: 'm.' + g.col + ' = ? AND m.ifc_class = ?' + (g.bld ? ' AND m.building = ?' : ''), params: g.bld ? [g.val, g.ifc, g.bld] : [g.val, g.ifc] };
  }
  function _hasTable(q) {
    try { return q("SELECT 1 FROM sqlite_master WHERE type='table' AND name='element_psets'").length > 0; } catch (e) { return false; }
  }
  // the kind property of the group, { pset, name, values, n } or null. q(sql, params) -> array of row arrays.
  function pick(q, g) {
    var w = _where(g);
    if (!w || !_hasTable(q)) return null;
    var n, rows;
    try {
      n = +((q('SELECT COUNT(DISTINCT m.guid) FROM elements_meta m WHERE ' + w.sql, w.params)[0] || [0])[0]);
      if (!n) return null;
      rows = q('SELECT p.pset, p.name, COUNT(DISTINCT p.guid) cov, COUNT(DISTINCT p.value) nv FROM element_psets p JOIN elements_meta m ON m.guid = p.guid' +
        ' WHERE ' + w.sql + ' GROUP BY p.pset, p.name', w.params) || [];
    } catch (e) { return null; }
    var best = null, bestKey = null;
    rows.forEach(function (r) {
      var key = r[0] == null ? '' : String(r[0]), name = String(r[1]), cov = +r[2], nv = +r[3];
      if (cov !== n || nv < MIN_VALUES || nv > MAX_VALUES) return;   // (1) every element carries it, (2) 2..50 values
      if (!best || nv > best.values || (nv === best.values && (key < bestKey || (key === bestKey && name < best.name)))) {   // (3) most values; tie: pset, name
        best = { pset: r[0], name: name, values: nv, n: n }; bestKey = key;
      }
    });
    return best;
  }
  // the value rows of a picked property: [{ value (raw = identity), label (what the row shows), count }] largest first, then by value
  function values(q, g, prop) {
    var w = _where(g);
    if (!w || !prop) return [];
    return (q('SELECT p.value, COUNT(DISTINCT p.guid) cnt FROM element_psets p JOIN elements_meta m ON m.guid = p.guid' +
      ' WHERE ' + w.sql + ' AND p.pset IS ? AND p.name = ? GROUP BY p.value ORDER BY cnt DESC, p.value', w.params.concat([prop.pset, prop.name])) || [])
      .map(function (r) { return { value: r[0], label: (r[0] == null || r[0] === '') ? '(no value)' : String(r[0]), count: +r[1] }; });
  }
  // the guids of one value row
  function guids(q, g, prop, value) {
    var w = _where(g);
    if (!w || !prop) return [];
    return (q('SELECT DISTINCT m.guid FROM element_psets p JOIN elements_meta m ON m.guid = p.guid' +
      ' WHERE ' + w.sql + ' AND p.pset IS ? AND p.name = ? AND p.value IS ?', w.params.concat([prop.pset, prop.name, value])) || [])
      .map(function (r) { return r[0]; });
  }
  var api = { pick: pick, values: values, guids: guids, MIN_VALUES: MIN_VALUES, MAX_VALUES: MAX_VALUES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.FindKindProperty = api;
})(typeof window !== 'undefined' ? window : globalThis);
