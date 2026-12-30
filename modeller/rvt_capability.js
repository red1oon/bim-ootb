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


  // ── §RVT-PARITY step 3: Revit feedback as DATA. A person opens a file we wrote and answers the checklist; that answer is ONE record and moves the rows that cite
  // the file, nothing else. Record: { format:'bimootb.rvtfeedback', version:1, file_sha256, reporter (a role, never a name), date, revit_release (the reporter's Revit),
  // opened_ok, dialog_kind: none|upgrade|warning|repair|error, dialog_text, mark_seen, audit_messages, saveas_ok, notes }.
  var DIALOGS = ['none', 'upgrade', 'warning', 'repair', 'error'];
  function feedbackErrors(r) {
    var e = [];
    if (!r || typeof r !== 'object') return ['record is not an object'];
    if (r.format !== 'bimootb.rvtfeedback' || r.version !== 1) e.push('schema: format must be bimootb.rvtfeedback, version 1');
    if (!/^[0-9a-f]{64}$/.test(String(r.file_sha256 || ''))) e.push('schema: file_sha256 must be 64 lowercase hex');
    if (!/^20\d\d-\d\d-\d\d$/.test(String(r.date || ''))) e.push('schema: date must be YYYY-MM-DD');
    if (!/^20\d\d$/.test(String(r.revit_release || ''))) e.push('schema: revit_release (the reporter\'s Revit) must be a year');
    if (!r.reporter || typeof r.reporter !== 'string') e.push('schema: reporter (a role, not a name) is required');
    if (typeof r.opened_ok !== 'boolean') e.push('schema: opened_ok must be true or false');
    if (DIALOGS.indexOf(r.dialog_kind) < 0) e.push('schema: dialog_kind must be one of ' + DIALOGS.join('|'));
    if (e.length) return e;
    var txt = String(r.dialog_text || '').trim();
    if (r.opened_ok && r.dialog_kind === 'error') e.push('contradictory: opened_ok=true with dialog_kind=error');
    if (!r.opened_ok && r.dialog_kind === 'none') e.push('contradictory: opened_ok=false with dialog_kind=none (say what Revit showed)');
    if (r.dialog_kind === 'none' && txt) e.push('contradictory: dialog_kind=none but dialog_text is not empty');
    if (r.dialog_kind !== 'none' && !txt) e.push('incomplete: dialog_kind=' + r.dialog_kind + ' needs the dialog text');
    if (r.opened_ok && (r.mark_seen == null || r.mark_seen === '')) e.push('incomplete: opened_ok=true needs mark_seen (checklist step 2)');
    return e;
  }
  // applyFeedback(table, record, { id }) → { ok, reason, errors, table, changes }. Never mutates `table`. Moves ONLY the cells whose evidence cites record.file_sha256.
  function applyFeedback(t, r, opts) {
    var out = { ok: false, reason: null, errors: [], table: t, changes: [] }, id = (opts && opts.id) || null;
    var errs = feedbackErrors(r);
    if (errs.length) { out.reason = errs[0].split(':')[0]; out.errors = errs; return out; }
    var hit = [];
    (t.cells || []).forEach(function (c, i) { (c.evidence || []).forEach(function (x) { if (x && x.file_sha256 === r.file_sha256) hit.push({ i: i, ev: x }); }); });
    if (!hit.length) { out.reason = 'unknown_file'; out.errors = ['no cell cites file_sha256 ' + r.file_sha256.slice(0, 12) + ': feedback can only move rows whose written file the table knows']; return out; }
    if (id && (t.cells || []).some(function (c) { return (c.evidence || []).some(function (x) { return x && x.feedback_id === id; }); })) {
      out.reason = 'already_applied'; out.errors = ['this feedback record (id ' + id.slice(0, 12) + ') is already in the table']; return out;
    }
    var nt = JSON.parse(JSON.stringify(t)), seen = {};
    for (var k = 0; k < hit.length; k++) {
      var h = hit[k]; if (seen[h.i]) continue; seen[h.i] = 1;
      var cell = nt.cells[h.i], from = cell.status;
      if (idx(t, from) < idx(t, 'two_reader_proven') && from !== 'revit_refused') { out.reason = 'cell_not_proven'; out.errors = ['cell ' + h.i + ' is "' + from + '": a person opening a file cannot lift a cell the two readers have not proven']; return out; }
      var want = h.ev.expect && h.ev.expect.value != null ? String(h.ev.expect.value) : null;
      var clean = r.opened_ok && (r.dialog_kind === 'none' || r.dialog_kind === 'upgrade') && !String(r.audit_messages || '').trim() && r.saveas_ok !== false && (want == null || String(r.mark_seen) === want);
      var why = clean ? 'opened in Revit ' + r.revit_release + ' with no warning' + (r.dialog_kind === 'upgrade' ? ' (upgrade prompt only)' : '') :
        !r.opened_ok ? 'Revit refused to open it' : r.dialog_kind === 'warning' || r.dialog_kind === 'repair' ? 'opened with a ' + r.dialog_kind :
        String(r.audit_messages || '').trim() ? 'audit reported problems' : r.saveas_ok === false ? 'Save As failed' : 'opened, but the value seen (' + r.mark_seen + ') is not the value written (' + want + ')';
      cell.status = clean ? 'revit_opened' : 'revit_refused';
      cell.evidence.push({ witness: 'a person opened it in Revit ' + r.revit_release + ' (' + r.reporter + ')', verdict: clean ? 'OPENED' : 'REFUSED', ref: 'feedback ' + r.date + (id ? ' ' + id.slice(0, 12) : ''), date: r.date,
        feedback_id: id, file_sha256: r.file_sha256, opened_in: r.revit_release, why: why, dialog_kind: r.dialog_kind, dialog_text: String(r.dialog_text || ''), audit_messages: String(r.audit_messages || ''), saveas_ok: r.saveas_ok == null ? null : r.saveas_ok, notes: String(r.notes || '') });
      out.changes.push({ cell: h.i, op_kind: cell.op_kind, element_class: field(cell, 'element_class'), param: field(cell, 'param'), from: from, to: cell.status, why: why });
    }
    out.ok = true; out.table = nt; return out;
  }

  return { applyFeedback: applyFeedback, feedbackErrors: feedbackErrors, decide: decide, validate: validate, coverage: coverage, evidenceGaps: evidenceGaps, parity: parity, find: find, KEYS: KEYS };
});
