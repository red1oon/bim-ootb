// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — common/talk/talk_core.js: the ONE talk logic shared by the NL tab, the ERP How To box and (next) BIM Find ▸ Ask (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9) rule 2).
//   Step (9)(a) moved the narrowing rule and the band hue here (verbatim from nl/nl_core.js narrow() / bandHue()); step (9)(b) moves the rest (sentences, choices, keywords).
//   Witness: erp/tests/witness_erp_howto_map.js M6 (== the pre-move narrow() on the NL tab's own list 2) — READ ITS LOG. PURE: no DOM, no fetch. UMD: browser global TalkCore + require().
(function (root) {
  'use strict';
  // list 1 (§G16 (2)): the terms that still match what is typed — every EARLIER word equal to or a prefix of a word of the term, the LAST word a prefix of a word of the term. Top n.
  function narrowTerms(text, terms, n) {
    var p = String(text).toLowerCase().replace(/[?.!,;:'"]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return null;
    return (terms || []).filter(function (t) {
      var ws = String(t).toLowerCase().split(/\s+/), lw = p[p.length - 1];
      return p.slice(0, -1).every(function (w) { return ws.some(function (x) { return x === w || x.indexOf(w) === 0; }); }) && ws.some(function (x) { return x.indexOf(lw) === 0; });
    }).slice(0, n == null ? 9 : n);
  }
  // the map's band (§G17 (1b)): how much an item covers, on a log scale of the largest — null = not known (no band) · 0 = red (nothing) · … 275 = violet (all)
  function bandHue(n, max) { return n == null ? null : n > 0 ? Math.round(30 + Math.min(1, Math.log(1 + n) / Math.log(1 + Math.max(1, max))) * 245) : 0; }
  var api = { narrowTerms: narrowTerms, bandHue: bandHue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.TalkCore = api;
})(typeof window !== 'undefined' ? window : null);
