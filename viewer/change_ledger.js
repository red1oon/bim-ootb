/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// change_ledger.js — §S10 CHANGE LEDGER (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S10). ⚠ DO NOT REMOVE.
// The running total of a Modeller session's NET edits: how many parts changed, what that changes in material cost and labour-days, and (handed in by the caller) the
// conformity-gate tally. PURE: it composes the S8 / S9 owners and holds NO rate, NO duration formula and NO rule — cost is the S9 order-line basis
// (ProjOrderState.voRowsFromEdit summed over ALL edited parts), labour is the S8 per-element figure (EditDelta.deltaForEdit) summed. Finish date is never re-solved (§S8-SCHED).
// Dual-export (node + window). Display lives in modeller/change_ledger_ui.js; witness: viewer/tests/witness_s10_pure.js.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.ChangeLedger = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : {});

  // edits = { guid: EditDelta.netEdits entry }. Returns null when no part has a net edit (the UI then shows nothing).
  // opts.gate = { red: n|[], orange: n|[] } from the caller's SdgGate.evaluate(baseline, now, edited); absent -> gate:null ("—", never 0).
  function compose(db, edits, env, opts) {
    opts = opts || {};
    var guids = Object.keys(edits || {}).filter(function (g) { return edits[g] && edits[g].ops > 0; });
    if (!guids.length) return null;
    var PS = env.ProjOrderState || G.ProjOrderState, ED = env.EditDelta || G.EditDelta, BD = env.BigDecimal || G.BigDecimal;
    var rows = PS.voRowsFromEdit(db, guids, env, edits, opts.fallback, null);
    var cost = BD.ZERO; rows.forEach(function (r) { cost = cost.add(BD.of(String(r.rate))); });
    var secs = 0, days = 0, unpriced = 0, unsupported = [];
    guids.forEach(function (g) {
      var d = ED.deltaForEdit(db, g, edits[g], env, opts.fallback); if (!d) return;
      secs += d.labourSecsDelta; days += d.labourDaysDelta; if (!d.priced) unpriced++;
      d.unsupported.forEach(function (u) { if (unsupported.indexOf(u) < 0) unsupported.push(u); });
    });
    var gate = null;
    if (opts.gate) { var n = function (x) { return Array.isArray(x) ? x.length : (x || 0); }; gate = { red: n(opts.gate.red), orange: n(opts.gate.orange) }; }
    return { edits: guids.length, costDelta: cost.toString(), classes: rows.length, labourSecsDelta: secs, labourDays: +days.toFixed(4), unpriced: unpriced, unsupported: unsupported, finish: 'not re-solved', gate: gate };
  }

  function line(l) {
    if (!l) return '';
    var sign = function (s) { return (String(s)[0] === '-' ? '' : '+') + s; };
    return 'Δ ' + l.edits + ' edit' + (l.edits === 1 ? '' : 's') + ' · material ' + sign(l.costDelta) + ' (projected, order-line basis)' +
      ' · ' + (l.labourDays >= 0 ? '+' : '') + l.labourDays + ' labour-days (finish date not re-solved)' +
      ' · ' + (l.gate ? 'gate RED ' + l.gate.red + ' · ORANGE ' + l.gate.orange : 'gate —');
  }

  function logLine(l, ms) {
    console.log('§S10-LEDGER edits=' + l.edits + ' costDelta=' + l.costDelta + ' labourDays=' + l.labourDays + ' red=' + (l.gate ? l.gate.red : '-') + ' orange=' + (l.gate ? l.gate.orange : '-') +
      (ms != null ? ' ms=' + ms : ''));
  }

  return { compose: compose, line: line, logLine: logLine };
});
