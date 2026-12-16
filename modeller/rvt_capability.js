// SPDX-License-Identifier: MIT
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/RVT_LANE.md §RVT-PARITY §1-§2 (Witness: W-RVT-CAPABILITY). Read the § log after every run.
// ISSUE: "write-back works" was claimed from one window's Mark while the Modeller logs ~35 kinds of edit. What may be written back, and how far each
//        cell is PROVEN, must be DATA (modeller/rvt_write_capability.json) that every consumer reads, so what Revit says about a write (opened / refused)
//        edits one table row and never an engine or a menu (owner 2026-12-16: "feedback only impact a control/config pattern").
// WHAT:  pure policy lookup over that table. No engine call, no DOM, no file access. decide(table, q) → { apply, status, reason, note }.
//        validate / coverage / evidence are what the witness runs (and runs again on deliberately broken tables: its RED controls).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RvtCapability = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KEYS = ['op_kind', 'element_class', 'param', 'revit_release', 'engine'];   // a row's address; '*' = any (default for a missing key)
  var ROW_FIELDS = KEYS.concat(['status', 'evidence', 'note', 'since']);
  var HEAD_FIELDS = ['schema_version', 'min_status_to_apply', 'status_ladder', 'side_statuses', 'engine_pins', 'registry_sources', 'non_edit_kinds', 'cells'];

  function idx(t, s) { return (t.status_ladder || []).indexOf(s); }
  function known(t, s) { return idx(t, s) >= 0 || (t.side_statuses || []).indexOf(s) >= 0; }
  function field(row, k) { return row[k] == null ? '*' : String(row[k]); }

  // the row that answers q: every address key the row pins must equal q's; the row pinning MOST keys wins. A key q does not carry (e.g. the file's
  // Revit release not yet read) is "unknown": a row pinning it still matches but the answer says release_unknown, so a consumer can show it.
  function find(t, q) {
    var best = null, bestN = -1, unknown = false;
    (t.cells || []).forEach(function (row) {
      var n = 0, ok = true, unk = false;
      KEYS.forEach(function (k) {
        var rv = field(row, k);
        if (rv === '*') return;
        if (q[k] == null || q[k] === '') { unk = true; return; }
        if (rv.split('|').indexOf(String(q[k])) < 0) ok = false; else n++;   // 'a|b' = either (IfcWall|IfcWallStandardCase)
      });
      if (ok && n > bestN) { best = row; bestN = n; unknown = unk; }
    });
    return best ? { row: best, specificity: bestN, unknown: unknown } : null;
  }

  // decide(table, { op_kind, element_class?, param?, revit_release?, engine? }) → { apply, status, reason, note, hole, unknown_keys }
  function decide(t, q) {
    var f = find(t, q || {});
    if (!f) return { apply: false, status: 'untested', reason: 'capability:no_row', note: 'no row for this edit kind: a hole in the table', hole: true };
    var st = f.row.status, i = idx(t, st), need = idx(t, t.min_status_to_apply);
    var apply = i >= 0 && need >= 0 && i >= need;
    return { apply: apply, status: st, reason: apply ? '' : 'capability:' + st, note: f.row.note || '', hole: false, unknown_keys: f.unknown, specificity: f.specificity };
  }

  // validate(table) → [error strings]; [] = a well-formed table
  function validate(t) {
    var e = [];
    if (!t || typeof t !== 'object') return ['table is not an object'];
    HEAD_FIELDS.forEach(function (k) { if (t[k] == null) e.push('header: missing ' + k); });
    Object.keys(t).forEach(function (k) { if (HEAD_FIELDS.indexOf(k) < 0) e.push('header: unknown field ' + k); });
    if (e.length) return e;
    if (t.status_ladder.length < 2) e.push('header: status_ladder needs at least 2 rungs');
    if (idx(t, t.min_status_to_apply) < 0) e.push('header: min_status_to_apply "' + t.min_status_to_apply + '" is not on the ladder');
    (t.cells || []).forEach(function (r, i) {
      var w = 'cell ' + i + ' (' + field(r, 'op_kind') + '/' + field(r, 'element_class') + '/' + field(r, 'param') + '): ';
      Object.keys(r).forEach(function (k) { if (ROW_FIELDS.indexOf(k) < 0) e.push(w + 'unknown field ' + k); });
      if (!r.op_kind || r.op_kind === '*') e.push(w + 'op_kind must name one kind');
      if (!known(t, r.status)) e.push(w + 'status "' + r.status + '" is not on the ladder or a side status');
      if (!r.note) e.push(w + 'no note (the YELLOW line the user sees)');
    });
    return e;
  }

  // coverage(table, kinds) → { holes: [kinds with no row], covered }  (the denominator: a registry kind without a row is a hole, never a pass)
  function coverage(t, kinds) {
    var have = {}; (t.cells || []).forEach(function (r) { have[r.op_kind] = 1; });
    var holes = kinds.filter(function (k) { return !have[k]; });
    return { holes: holes, covered: kinds.length - holes.length, total: kinds.length };
  }

  // evidenceGaps(table, resolve) → [strings]. A row on the ladder above `untested` (or engine_refuses, or revit_refused) must say WHY: every evidence entry
  // has a ref; one that names a prompts file + § must resolve through resolve(file, section) → true | false | null (null = could not check: the caller says INCONCLUSIVE).
  function evidenceGaps(t, resolve) {
    var gaps = [], unresolved = 0;
    (t.cells || []).forEach(function (r, i) {
      var st = r.status, needs = st !== 'untested';
      var w = 'cell ' + i + ' (' + field(r, 'op_kind') + '/' + field(r, 'element_class') + '/' + field(r, 'param') + ' ' + st + '): ';
      var ev = r.evidence || [];
      if (needs && !ev.length) { gaps.push(w + 'claims ' + st + ' with no evidence'); return; }
      ev.forEach(function (x) {
        if (!x || !x.ref) { gaps.push(w + 'evidence entry without ref'); return; }
        if ((st === 'two_reader_proven' || st === 'revit_opened') && !/^(GREEN|OPENED)$/.test(x.verdict || '')) { gaps.push(w + 'a ' + st + ' row cites a non-GREEN verdict "' + x.verdict + '"'); return; }
        var m = /^(prompts\/[A-Za-z0-9_]+\.md) (§[A-Za-z0-9_.\-]+)/.exec(x.ref);
        if (m && resolve) { var ok = resolve(m[1], m[2]); if (ok === false) gaps.push(w + 'evidence ref does not resolve: ' + x.ref); else if (ok === null) unresolved++; }
      });
    });
    gaps.unresolved = unresolved;
    return gaps;
  }

  // parity(table, kinds, q) → per-kind best status + counts: the "X of N" the lane reports. q = the fixed context (engine, release); element_class stays open (best cell of the kind).
  function parity(t, kinds, ctx) {
    var out = { kinds: {}, apply: 0, total: kinds.length, by_status: {} };
    kinds.forEach(function (k) {
      var best = null;
      (t.cells || []).forEach(function (r) {
        if (r.op_kind !== k) return;
        if (ctx && ctx.engine && field(r, 'engine') !== '*' && field(r, 'engine') !== ctx.engine) return;
        var d = decide(t, { op_kind: k, element_class: field(r, 'element_class') === '*' ? null : r.element_class, param: field(r, 'param') === '*' ? null : r.param, revit_release: field(r, 'revit_release') === '*' ? null : r.revit_release, engine: ctx && ctx.engine });
        if (!best || (d.apply && !best.apply) || (d.apply === best.apply && idx(t, d.status) > idx(t, best.status))) best = d;
      });
      out.kinds[k] = best ? best.status : 'no_row';
      if (best && best.apply) out.apply++;
      out.by_status[out.kinds[k]] = (out.by_status[out.kinds[k]] || 0) + 1;
    });
    return out;
  }

  return { decide: decide, validate: validate, coverage: coverage, evidenceGaps: evidenceGaps, parity: parity, find: find, KEYS: KEYS };
});
