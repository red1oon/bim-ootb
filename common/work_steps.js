// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// work_steps.js: the work an element takes, step by step, as priced rows and a programme for the Project Order.
// Spec: bim-compiler prompts/datacentre_cabling.md §B7.3. Witness: common/tests/witness_work_steps.js (W-WORK-STEPS).
// An element STATES its steps in the table element_steps (guid, step, seq, qty, unit, done_qty, start, finish): each step has its own quantity and unit.
// Called where a selection is priced for the order (viewer/find_erp_push.js _pushBasis). A file without the table, or a selection without such an element: null, and the caller does as before.
// Pure: a database handle and the rate table come in, no page, no clock. No class and no discipline is named here.
(function (root) {
  'use strict';
  function rows(db, sql, p) { var r = db.exec(sql, p || []); return r.length ? r[0].values : []; }
  function has(db) { return !!db && rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='element_steps'").length > 0; }
  function inParts(guids, fn) { for (var i = 0; i < guids.length; i += 900) { var c = guids.slice(i, i + 900); fn(c, c.map(function () { return '?'; }).join(',')); } }

  /** Which of the guids state steps: {steps, rest}, each in the order given; null when none does. */
  function split(db, guids) {
    if (!has(db)) return null;
    var own = {}, out = { steps: [], rest: [] };
    inParts(guids, function (c, ph) { rows(db, 'SELECT DISTINCT guid FROM element_steps WHERE guid IN (' + ph + ')', c).forEach(function (r) { own[r[0]] = 1; }); });
    guids.forEach(function (g) { (own[g] ? out.steps : out.rest).push(g); });
    return out.steps.length ? out : null;
  }
  /** The steps' services: [{key, step, unit, seq, disc}], a key = '<discipline>:<step>', which is the product's value and the row of the rate pack. */
  function services(db) {
    if (!has(db)) return [];
    return rows(db, "SELECT COALESCE(m.discipline,'_'), s.step, MIN(s.unit), MIN(s.seq) FROM element_steps s JOIN elements_meta m ON m.guid=s.guid GROUP BY 1, 2 ORDER BY 1, 4, 2")
      .map(function (r) { return { key: r[0] + ':' + r[1], step: r[1], unit: r[2], seq: r[3], disc: r[0] }; });
  }
  var DAY = 86400000;
  function day(t) { var m = /^(\d{4}-\d{2}-\d{2})/.exec(t == null ? '' : String(t)), d = m ? Date.parse(m[1] + 'T00:00:00Z') : NaN; return isNaN(d) ? null : d; }

  /**
   * One priced row an element and step, and the programme they belong to.
   * @param {object} db the building file · @param {string[]} guids elements that state steps (split().steps) · @param {object} rates the rate table (RATES) · @param {function(string):string} [label] a discipline's name for people
   * @returns {{rows:object[], schedule:object, elements:number, unpriced:number, label:string}} rows and schedule as viewer/proj_fold.js foldProjectOrder takes them; unpriced = elements with a step whose rate is not set
   */
  function priced(db, guids, rates, label) {
    var got = [], twins = {}, out = [], tasks = {}, order = [], discs = {}, els = {}, unset = {}, first = null, R = rates || {}, L = label || function (d) { return d; };
    inParts(guids, function (c, ph) {
      got = got.concat(rows(db, 'SELECT s.guid, s.step, s.seq, s.qty, s.unit, s.start, s.finish, m.element_name, m.ifc_class, m.discipline, m.storey FROM element_steps s JOIN elements_meta m ON m.guid=s.guid WHERE s.guid IN (' + ph + ') ORDER BY m.rowid, s.seq, s.step', c));
    });
    // a name two elements of the FILE bear, not of this selection only: a tag must be the same whatever is picked with it, or the next push takes the line for a new one
    rows(db, "SELECT m.element_name FROM elements_meta m WHERE m.element_name <> '' AND m.guid IN (SELECT guid FROM element_steps) GROUP BY m.element_name HAVING COUNT(DISTINCT m.guid) > 1").forEach(function (r) { twins[r[0]] = 1; });
    got.forEach(function (r) { var s = day(r[5]); if (s !== null && (first === null || s < first)) first = s; var f = day(r[6]); if (f !== null && (first === null || f < first)) first = f; });
    got.forEach(function (r) {
      var disc = r[9] || '_', key = disc + ':' + r[1], n = r[7] || r[0], rt = R[key], set = !!rt && rt.rate != null && rt.unit === r[4], rate = set ? rt.rate : 0, qty = Number(r[3]) || 0;
      var T = tasks[key]; if (!T) { T = tasks[key] = { id: key, phase: r[1], storey: L(disc), sDays: null, eDays: null, guids: [], seq: r[2] }; order.push(key); }
      if (r[2] != null && (T.seq == null || r[2] < T.seq)) T.seq = r[2];
      var s = day(r[5]), f = day(r[6]);
      if (s !== null) { s = Math.round((s - first) / DAY); if (T.sDays === null || s < T.sDays) T.sDays = s; }
      if (f !== null) { f = Math.round((f - first) / DAY); if (T.eDays === null || f > T.eDays) T.eDays = f; }
      var row = { disc: disc, cls: r[8] || '_', storey: r[10] || '_', count: 1, unit: r[4], qty: qty, rate: rate, cost: Math.round(rate * qty), taskId: key, guids: [r[0]],
        product: { value: key, name: L(disc) + ' ' + r[1], type: 'S' }, item: twins[n] === 1 ? n + ' ' + r[0] : n };   // two elements of one name: the guid tells them apart
      if (!set) { row.unpriced = true; unset[r[0]] = 1; }
      out.push(row); els[r[0]] = 1; discs[disc] = 1;
    });
    var seq = {}; order.forEach(function (k) { var t = tasks[k]; if (seq[t.phase] == null || t.seq < seq[t.phase]) seq[t.phase] = t.seq == null ? 99 : t.seq; });
    return { rows: out, elements: Object.keys(els).length, unpriced: Object.keys(unset).length, label: Object.keys(discs).sort().map(L).join(' + '),
      schedule: { start: first === null ? null : new Date(first).toISOString().slice(0, 10), phaseSeq: seq, source: 'the steps the elements state',
        tasks: order.map(function (k) { var t = tasks[k]; return { id: t.id, phase: t.phase, storey: t.storey, sDays: t.sDays, eDays: t.eDays, guids: [] }; }) } };   // guids: []: a row names its task itself, and one element stands in every task
  }

  /**
   * The rate pack as the settings editor shows it: the classes whose row states no rate (viewer/rates.js, rate null) and the steps of the open file are in no pack; each gets a row, first.
   * A rate a person types there is kept and read back as any other edit. @returns the same object
   */
  function withUnset(raw, rates, db, label) {
    var R = rates || {}, M = raw.materials || {}, unset = {};
    Object.keys(R).forEach(function (c) { if (R[c] && R[c].rate == null && !M[c]) unset[c] = { rate: null, unit: R[c].unit, desc: R[c].desc }; });
    services(db).forEach(function (s) { if (!M[s.key]) unset[s.key] = { rate: null, unit: s.unit, desc: (label ? label(s.disc) : s.disc) + ' ' + s.step }; });
    raw.materials = Object.assign(unset, M);
    return raw;
  }

  var API = { split: split, services: services, priced: priced, withUnset: withUnset };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.WorkSteps = API;
})(typeof window !== 'undefined' ? window : globalThis);
