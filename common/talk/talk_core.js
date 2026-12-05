// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — common/talk/talk_core.js: the ONE talk logic shared by the NL tab, the ERP How To box and (next) BIM Find ▸ Ask (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9) rule 2).
//   (9)(a) moved the narrowing rule and the band hue here (verbatim from nl/nl_core.js); (9)(b) the keywords, the twice-close and the spoken choices line (the parts nl_core.js and
//   erp/howto_talk.js both had). Witnesses: common/talk/tests/witness_talk_core.js (W-TALK-CORE) + erp/tests/witness_erp_howto_map.js M6 — READ THEIR LOGS. PURE: no DOM, no fetch. UMD: browser global TalkCore + require().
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
  // §G18 (9)(b): the keywords both panels understand (§G18 (7)), in the NL's order. An app adds its own after them (the NL: help me · type it); their EFFECTS stay in the app.
  var KEYS = ['start over', 'what can I say', 'Menu', 'reset', 'shutdown', 'close all'], CLOSE_MS = 20000;
  function keywordOf(q) { q = String(q == null ? '' : q).trim(); return /^(shutdown|shut down|close all)$/i.test(q) ? 'close' : /^menu$/i.test(q) ? 'menu' : /^(start over|reset)$/i.test(q) ? 'reset' : /^what can i say$/i.test(q) ? 'what' : null; }
  // "shutdown" / "close all" said TWICE in a row within CLOSE_MS closes everything; any other ask between disarms. o = { now(), mut } — mut 'closeOnFirst' is the witnesses' red control.
  function closer(o) {
    o = o || {}; var now = o.now || function () { return Date.now(); }, armed = 0;
    return { step: function (isClose) {
      if (!isClose) { if (armed) { armed = 0; return 'disarmed'; } return null; }
      if (o.mut !== 'closeOnFirst' && !(armed && now() - armed <= CLOSE_MS)) { armed = now(); return 'armed'; }
      armed = 0; return 'go';
    }, armed: function () { return !!armed; } };
  }
  // the spoken line for a list of choices: as many as fit in 20 words (at most 3), and the ending says when more are on the screen (no derived count: a spoken number must be one the screen shows)
  var SAY_MAX = 20, SAY_LIST = 3;
  function choicesLine(choices) {
    var c = choices || [], k = Math.min(SAY_LIST, c.length), mk = function (j) { var more = c.length - j; return 'Say ' + c.slice(0, j).join(' or ') + (more > 0 ? ', or another one on the screen' : '') + '.'; };
    while (k > 1 && mk(k).split(/\s+/).length > SAY_MAX) k--; return mk(k);
  }
  var api = { narrowTerms: narrowTerms, bandHue: bandHue, KEYS: KEYS, CLOSE_MS: CLOSE_MS, keywordOf: keywordOf, closer: closer, choicesLine: choicesLine, SAY_MAX: SAY_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.TalkCore = api;
})(typeof window !== 'undefined' ? window : null);
