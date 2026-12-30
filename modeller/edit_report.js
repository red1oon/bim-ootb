// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// edit_report.js — §EDIT-REPORT (bim-compiler prompts/MODELLER_MASTER.md, row 41). After an edit: what changed, what was checked,
// how the red ink moved, and what was NOT checked. A PURE COMPOSER, the same pattern as reg_report.js: every number is handed in by
// its owner (SdgGate, GridSpanGate, the grid-move commit), so this file holds no rule and no threshold. It reports only and stops nothing.
// A row is one of: JUDGED (same population both sides) · INCONCLUSIVE (populations differ, so no delta) · NOT_JUDGED (refused, with why).
// Witness: modeller/tests/witness_edit_report.js. Log tag §EDIT_REPORT.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EditReport = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var NEW_KINDS = [
    ['clash', 'New or deeper box overlap', 'red'],
    ['abuts-clash', 'Driven into a wall it touches', 'red'],
    ['door-out', 'Door or window off its wall', 'red'],
    ['door-crush', 'Door or window no longer fits its wall', 'red'],
    ['clearance', 'New clearance under the limit', 'orange'],
    ['abuts-realign', 'Gap opened at a touching element', 'orange']
  ];
  var MAX_PAIRS = 20, MAX_BAYS = 8, NOTHING_MOVED = 'no scene element moved in this edit, so there was nothing to judge';

  function judged(id, label, scope, before, after, note) {
    return { id: id, label: label, scope: scope, state: 'JUDGED', before: before, after: after, delta: after - before, note: note || '' };
  }
  function notNumbered(id, label, scope, state, reason) {
    return { id: id, label: label, scope: scope, state: state, before: null, after: null, delta: null, note: reason };
  }

  function overlapRow(o) {
    var mm = o && o.tolMm != null ? Math.round(o.tolMm) : null;
    var label = 'Box overlap over ' + (mm == null ? '?' : mm) + ' mm', id = 'overlap';
    if (!o || !o.before || !o.after) return notNumbered(id, label, 'moved elements', 'NOT_JUDGED', (o && o.refused) || 'the conformity gate did not run');
    var scope = o.after.moved + ' moved element' + (o.after.moved === 1 ? '' : 's') + ' against ' + o.after.against;
    if (!o.after.moved) return notNumbered(id, label, 'moved elements', 'NOT_JUDGED', NOTHING_MOVED);   // a clean 0 here would be a witness that judged nothing
    if (o.before.moved !== o.after.moved || o.before.against !== o.after.against) {
      return notNumbered(id, label, scope, 'INCONCLUSIVE', 'different elements before (' + o.before.moved + ' against ' + o.before.against + ') and after');
    }
    return judged(id, label, scope, o.before.count, o.after.count, 'bounding boxes; touching and hosted pairs are left out');
  }

  function spanRows(s) {
    var R = 'span_red', O = 'span_orange', RL = 'Beam spans over limit', OL = 'Beam spans needing a depth check', scope = 'whole building';
    if (!s || s.refused || !s.before || !s.after) {
      var why = (s && s.refused) || 'the span check did not run';
      return [notNumbered(R, RL, scope, 'NOT_JUDGED', why), notNumbered(O, OL, scope, 'NOT_JUDGED', why)];
    }
    if (s.before.pieces !== s.after.pieces) {
      var d = 'girder count changed: ' + s.before.pieces + ' before, ' + s.after.pieces + ' after';
      return [notNumbered(R, RL, scope, 'INCONCLUSIVE', d), notNumbered(O, OL, scope, 'INCONCLUSIVE', d)];
    }
    var note = s.prelim || '', sc = s.after.pieces + ' walked girders' + (s.material ? ', ' + s.material : '') + (s.mixed ? ' (mixed building)' : '');
    var red = judged(R, RL, sc, s.before.RED, s.after.RED, note), ch = overLimitChanged(s.before.bays, s.after.bays);
    red.limit = s.after.limit != null ? s.after.limit : null; red.material = s.material || null; red.over_limit_changed = ch.slice(0, MAX_BAYS); red.over_limit_changed_total = ch.length;
    return [red, judged(O, OL, sc, s.before.ORANGE, s.after.ORANGE, note)];
  }
  // §13.4 each bay over the limit after the edit whose span changed: newly over first, then longest. Every number is the span check's own.
  function overLimitChanged(b0, b1) {
    b0 = b0 || {}; b1 = b1 || {}; var out = [], r3 = function (v) { return Math.round(v * 1000) / 1000; };
    Object.keys(b1).forEach(function (k) {
      var a = b1[k], o = b0[k]; if (a.signal !== 'RED' || (o && Math.abs(a.span - o.span) < 1e-6)) return;
      out.push({ bay: k, before: o ? r3(o.span) : null, after: r3(a.span), newly_over: !o || o.signal !== 'RED' });
    });
    return out.sort(function (p, q) { return (q.newly_over - p.newly_over) || (q.after - p.after) || (p.bay < q.bay ? -1 : 1); });
  }

  // §20.2.10 the "clash" row when the shapes were judged: it counts what STOPS (clash + not judged); the box count stays as box_count.
  // A failed shape module leaves the box count and says so in `shape_note`. Neither changes any threshold: the words come from the Viewer's narrow phase.
  function shapedClash(row, shapes) {
    if (!shapes || row.id !== 'clash') return row;
    if (shapes.state === 'JUDGED') {
      row.box_count = row.count; row.count = shapes.stop_count; row.label = 'New or deeper overlap (shapes checked)';
      row.shape_note = shapes.tally.clash + ' clash, ' + shapes['tally']['not judged'] + ' not judged (box verdict kept), ' + shapes.cleared + ' cleared (' + shapes.tally.touching + ' touching, ' + shapes.tally['box only, shapes clear'] + ' box only)';
    } else if (shapes.state === 'FALLBACK') row.shape_note = 'shape check unavailable: ' + shapes.reason + '; the box count and box stop apply';
    else if (shapes.state === 'NOTHING_TO_JUDGE') row.shape_note = 'no box overlap to judge, so the shape check was not run';
    return row;
  }

  function newRows(gate, nothingMoved, shapes) {
    if (!gate || nothingMoved) return NEW_KINDS.map(function (k) { return { id: k[0], label: k[1], level: k[2], state: 'NOT_JUDGED', count: null }; });
    var all = (gate.red || []).concat(gate.orange || []);
    var rows = NEW_KINDS.map(function (k) {
      return shapedClash({ id: k[0], label: k[1], level: k[2], state: 'JUDGED', count: all.filter(function (x) { return x.kind === k[0]; }).length }, shapes);
    });
    all.forEach(function (x) {   // a kind this file has not heard of is still counted, never dropped
      if (!NEW_KINDS.some(function (k) { return k[0] === x.kind; }) && !rows.some(function (r) { return r.id === x.kind; })) {
        rows.push({ id: x.kind, label: x.kind, level: (gate.red || []).indexOf(x) >= 0 ? 'red' : 'orange', state: 'JUDGED',
          count: all.filter(function (y) { return y.kind === x.kind; }).length });
      }
    });
    return rows;
  }

  function newPairs(o) {
    if (!o || !o.before || !o.after) return [];
    var had = {}; o.before.pairs.forEach(function (p) { had[p.a + '|' + p.b] = 1; });
    return o.after.pairs.filter(function (p) { return !had[p.a + '|' + p.b]; }).slice(0, MAX_PAIRS);
  }

  // input: { change:{kind,grid,delta,recomposed,riders,verify}, overlap:{tolMm,before,after,refused}, span:{before,after,refused,prelim,material,mixed},
  //          gate:{red,orange}|null, notChecked:[...] }. No NOT-checked list, no report: a table without it reads as an all-clear.
  function compose(input) {
    if (!input || !Array.isArray(input.notChecked) || !input.notChecked.length) throw new Error('refused: no NOT-checked list');
    return {
      tag: 'EDIT_REPORT', version: 1, change: input.change,
      rows: [overlapRow(input.overlap)].concat(spanRows(input.span)),
      newRows: newRows(input.gate, !!(input.overlap && input.overlap.after && !input.overlap.after.moved), input.shapes),
      newPairs: newPairs(input.overlap),
      shapes: input.shapes || { state: 'NOT_RUN', reason: 'no shape input' },
      notChecked: input.notChecked.slice()
    };
  }
  // §15.1 the stop on outside calls (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §15.1, W-EDIT-CLI C13-C16). Reads only the report's own rows: no threshold of its own.
  // stop when a red new row counts above 0 (any red kind, known or not), the span-over-limit row is JUDGED and rose, or it names a bay newly over. NOT_JUDGED never stops and is listed.
  function gateVerdict(r) {
    var why = [], nj = [];
    (r.rows || []).forEach(function (x) { if (x.state !== 'JUDGED') nj.push(x.id); });
    (r.newRows || []).forEach(function (n) { if (n.state !== 'JUDGED') { if (nj.indexOf(n.id) < 0) nj.push(n.id); return; } if (n.level === 'red' && n.count > 0) why.push(n.label + ': ' + n.count + (n.shape_note ? ' (' + n.shape_note + (n.box_count != null ? '; ' + n.box_count + ' box pairs' : '') + ')' : '')); });
    var sr = (r.rows || []).filter(function (x) { return x.id === 'span_red'; })[0];
    if (sr && sr.state === 'JUDGED') {
      if (sr.delta > 0) why.push(sr.label + ': ' + sr.before + ' -> ' + sr.after + (sr.limit != null ? ' (limit ' + sr.limit + ' m' + (sr.material ? ', ' + sr.material : '') + ')' : ''));
      (sr.over_limit_changed || []).forEach(function (b) { if (b.newly_over) why.push('bay ' + b.bay + ' newly over the limit: ' + b.after + ' m'); });
    }
    return { stop: why.length > 0, reasons: why, not_judged: nj };
  }
  // SPEC_STAIRS.md §3b — Witness: W-STAIR-REPORT. The record of a drawn element that was PLACED AND FLAGGED (a stair today). Every word is handed in by the element's owner:
  // input { kind, fid, what, flags:[{id,label,fids?}], done:[{id,label,fid?}], judged, notChecked:[...] }. The same refusal as compose(): no NOT-checked list, no report.
  function placed(input) {
    if (!input || !Array.isArray(input.notChecked) || !input.notChecked.length) throw new Error('refused: no NOT-checked list');
    var rows = function (L) { return (L || []).map(function (q) { var r = { id: q.id, label: q.label }; if (q.fids) r.fids = q.fids.slice(); if (q.fid != null) r.fid = q.fid; return r; }); };
    return { tag: 'PLACED_REPORT', version: 1, change: { kind: 'placed', element: input.kind, fid: input.fid, what: input.what }, flags: rows(input.flags), done: rows(input.done), judged: input.judged || null, notChecked: input.notChecked.slice() };
  }
  return { compose: compose, placed: placed, gateVerdict: gateVerdict, MAX_PAIRS: MAX_PAIRS, MAX_BAYS: MAX_BAYS };
});
