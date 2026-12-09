// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// dxf2defaults.js — the element-defaults registry (prompts/DXF2BIM_MODELLER_LANE.md §L18). Pure, Node + browser.
// A 2D layout does not carry every measure of every element (a door's height, a window's sill, a stair's riser...). element_defaults.json lists a standard value or a guess for each; a person states
// a value with `@DEFAULT=<key>,<value>` in the drawing set (or the editor / CLI); otherwise the default is used and the row is YELLOW. Resolution: the drawing's @DEFAULT > a choice made in the editor > the registry.
//   create(ref, sheets, choices) -> { num(key), get(key), use(key), rows(), table(), invalid(), facets() }
// §D118 (prompts/DXF2BIM_ARCHITECT_REVIEW.md) DEFAULTS BY LAYER: a building type is a PRESET of facets (country, use, construction, style); a value that varies with a
// facet is ONE entry of `layered` { key, value, when: { <layer>: <facet> }, basis, kind, n, sources }. Facets in force: building.<layer> stated (@DEFAULT > editor) else
// the preset's. Of the entries whose every `when` matches, the most specific wins (specificity = sum of 2^(rank-1): country 1, use 2, construction 4, style 8); two
// at the same top specificity are a registry error: refused (gap row, base used), never resolved by file order. An unknown facet value is a gap row, its layer unset.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory({ P: require('./dxf2prep.js'), REF: require('./element_defaults.json') });
  else root.Dxf2Defaults = factory({ P: root.Dxf2Prep, REF: null });
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var LAYERS = ['country', 'use', 'construction', 'style'], RANK = { country: 1, use: 2, construction: 3, style: 4 };   // §D118.1 rank (general -> specific)
  function create(ref, sheets, choices, sheetVals) {
    var REFJ = ref || D.REF || { defaults: {} }, R = REFJ.defaults, BT = REFJ.building_types || {}, LY = REFJ.layered || [], FV = REFJ.facets || {}, stated = {}, bad = [], used = {}, memoF = null, memoL = {};
    (sheets || []).forEach(function (sh) { ((sh.desc && sh.desc.defaults) || []).forEach(function (q) { if (!(q.key in stated)) stated[q.key] = { value: q.value, by: q.by }; }); });
    choices = choices || {}; sheetVals = sheetVals || {};   // sheetVals: { key: { value, by } } = a value a drawing sheet itself states in a table (§L30)
    function meta(key) { return R[key] || null; }
    function typeName() {   // the building type in force: the drawing's @DEFAULT > an editor choice > the registry value
      var m = R['building.type']; if (!m) return null;
      var v = stated['building.type'] ? stated['building.type'].value : (choices['building.type'] !== undefined && choices['building.type'] !== '' ? choices['building.type'] : m.value);
      return BT[v] ? v : m.value;
    }
    // §D118 the facets in force, once per create (the inputs are fixed): building.<layer> stated > editor > the preset's facets; an unknown value -> gap row, layer unset
    function facets() {
      if (memoF) return memoF;
      var T = typeName(), P = (T && BT[T] && BT[T].facets) || {}; memoF = {};
      LAYERS.forEach(function (L) {
        var k = 'building.' + L, v = stated[k] ? stated[k].value : (choices[k] !== undefined && choices[k] !== '' ? choices[k] : (P[L] || (R[k] ? R[k].value : '')));
        var known = (FV[L] || []).map(function (f) { return f.value; });
        if (v && known.indexOf(v) < 0) { bad.push({ key: k, value: v, why: 'not a known ' + L + ' (' + (known.join(', ') || 'none listed') + '): no ' + L + ' layer applies' }); v = ''; }
        memoF[L] = v || '';
      });
      return memoF;
    }
    function weight(when) { return Object.keys(when).reduce(function (s, L) { return s + Math.pow(2, RANK[L] - 1); }, 0); }
    // §D118.3 the layered entry for a key under the facets in force: the most specific applicable one; a tie at the top -> refused (gap row) -> null
    function layerOf(key) {
      if (key in memoL) return memoL[key];
      var F = facets(), c = LY.filter(function (e) { var w = e.when || {}, ks = Object.keys(w); return e.key === key && ks.length && ks.every(function (L) { return RANK[L] && F[L] && F[L] === w[L]; }); });
      var top = c.reduce(function (m, e) { return Math.max(m, weight(e.when)); }, 0), best = c.filter(function (e) { return weight(e.when) === top; });
      if (best.length > 1) { bad.push({ key: key, value: best.map(function (e) { return e.value; }).join(' | '), why: best.length + ' layered values at the same specificity (' + best.map(function (e) { return JSON.stringify(e.when); }).join(', ') + '): refused, the default ' + R[key].value + ' is used' }); best = []; }
      return (memoL[key] = best[0] || null);
    }
    function resolve(key) {
      var m = meta(key); if (!m) return null;
      var src = 'default', v = m.value, basis = m.basis, T = key === 'building.type' ? null : typeName(), L = /^building\.(country|use|construction|style)$/.exec(key), ov = (T && !L) ? layerOf(key) : null;
      if (L && T && BT[T] && BT[T].facets && BT[T].facets[L[1]] && facets()[L[1]] === BT[T].facets[L[1]]) { v = facets()[L[1]]; src = 'type'; basis = 'the ' + L[1] + ' of the building type ' + T; }
      if (ov) { v = ov.value; src = 'type'; basis = ov.basis; }                                       // the layered value in force (cited)
      if (sheetVals[key]) { v = sheetVals[key].value; src = 'sheet'; basis = 'stated in the drawing set: ' + sheetVals[key].by; }
      if (choices[key] !== undefined && choices[key] !== '') { v = choices[key]; src = 'choice'; }
      if (stated[key]) { v = stated[key].value; src = 'file'; }
      if (m.unit !== 'text') {
        var n = Number(v);
        if (!isFinite(n) || n < 0) { bad.push({ key: key, value: v, why: 'not a non-negative number: the default ' + m.value + ' is used' }); v = m.value; src = 'default'; basis = m.basis; } else v = n;
      }
      if (L && stated[key] && !facets()[L[1]]) { v = ''; src = 'default'; basis = m.basis; }         // an unknown stated facet: gap row (facets()), not in force
      return { value: v, source: src, meta: m, basis: basis, layer: src === 'type' ? ov : null };
    }
    function get(key) { var r = resolve(key); if (!r) throw new Error('Dxf2Defaults: unknown default "' + key + '"'); return r.value; }
    function use(key) { var r = resolve(key); if (!r) throw new Error('Dxf2Defaults: unknown default "' + key + '"'); used[key] = r; return r.value; }
    // yellow rows for every default a module APPLIED (use): kind default (nothing stated), chosen (editor), stated (the drawing's @DEFAULT)
    function rows() {
      var DEF = D.P.Defaults(), out = [];
      Object.keys(used).sort().forEach(function (k) {
        var r = used[k], why = r.basis + ' [' + (r.meta.kind === 'std' ? 'standard' : 'guess') + (r.source === 'type' ? ', ' + typeName() + (r.layer ? ': ' + layerText(r.layer) : '') : '') + ']';
        if (r.source === 'file') DEF.stated(k, String(r.value), '@DEFAULT in the drawing set');
        else if (r.source === 'sheet') DEF.stated(k, String(r.value), r.basis);
        else { DEF.assume(k, String(r.value), why, (r.meta.options || []).map(String)); if (r.source === 'choice') DEF.override(k, String(r.value)); }
      });
      DEF.rows().forEach(function (row) { var m = meta(row.key); row.basis = m ? m.kind : null; row.element = m ? m.element : null; row.unit = m ? m.unit : null; out.push(row); });
      return out;
    }
    // §D118.3 the yellow row names the layer and its evidence: "Germany · dwelling · measured on 1 source (DE-1)", so a one-source guess reads as one
    function layerText(e) { var w = e.when || {}; return LAYERS.filter(function (L) { return w[L]; }).map(function (L) { return w[L]; }).concat([(e.kind || 'guess') + ' on ' + (e.n || 0) + ' source' + (e.n === 1 ? '' : 's') + ((e.sources || []).length ? ' (' + e.sources.join('; ') + ')' : '')]).join(' · '); }
    function table() {
      return Object.keys(R).sort().map(function (k) { var r = resolve(k); return { key: k, element: R[k].element, unit: R[k].unit, kind: R[k].kind, basis: R[k].basis, options: R[k].options || null, default: R[k].value, value: r.value, source: r.source, basis_in_force: r.basis, layer: r.layer ? { when: r.layer.when, kind: r.layer.kind, n: r.layer.n, sources: r.layer.sources || [] } : null, used: !!used[k], used_by: R[k].used_by || null }; });
    }
    function invalid() { return bad.slice(); }
    function source(key) { var r = resolve(key); return r ? (r.source === 'file' ? 'stated' : r.source === 'sheet' ? 'schedule' : r.source === 'choice' ? 'chosen' : r.source === 'type' ? 'type' : 'default') : null; }
    return { type: typeName, types: function () { return Object.keys(BT); }, facets: function () { return Object.assign({}, facets()); }, source: source, num: use, get: get, use: use, rows: rows, table: table, invalid: invalid, meta: meta, has: function (k) { return !!R[k]; } };
  }
  return { create: create, RANK: RANK, LAYERS: LAYERS };
});
