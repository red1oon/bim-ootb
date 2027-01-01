/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// stated_length.js — THE length of an element (bim-compiler prompts/datacentre_cabling.md §B6.2; Witness: viewer/tests/witness_stated_length.js W-STATED-LENGTH).
// The quantity readers take the longest side of an element's box as its length. A cable turns corners: its box does not hold its length, and a cable
// of the list that could not be followed has no box at all. Such an element STATES its length, in metres, in a row of element_pset_common:
//   pset 'Qto_CableSegmentBaseQuantities', name 'Length' (IFC's own names), value = the metres as text, source = who says so.
// A reader wraps its query once, StatedLen.sql(db, "SELECT … JOIN element_transforms t …"), and changes nothing else in it:
//   no such row in the file -> the very text back, so the SQL and the totals of every other building are what they were, to the byte;
//   with rows -> the same text over a table of the same name in which an element that states a length is a line of that length
//     (bbox_x = the metres, the other two sides 0), box or no box: the longest side is then its length, it is counted, and it has no area and no volume.
// For quantities only: where a thing stands and how it is drawn is read from the table itself.
// Red control: window.__statedLengthOff = true takes the box again. Dual-mode: browser global + require().
(function (root) {
  'use strict';
  var ROW = "l.pset='Qto_CableSegmentBaseQuantities' AND l.name='Length' AND CAST(l.value AS REAL)>0";
  var cache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function _state(db) {
    var s = cache && db && cache.get(db);
    if (s) return s;
    s = { n: 0, metres: 0 };
    try {
      if (db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='element_pset_common'").length) {
        var r = db.exec('SELECT COUNT(*), SUM(CAST(l.value AS REAL)) FROM element_pset_common l JOIN elements_meta e ON e.guid=l.guid WHERE ' + ROW);
        s.n = +r[0].values[0][0]; s.metres = +r[0].values[0][1] || 0;
      }
    } catch (e) { s.err = e.message; }
    if (cache && db) cache.set(db, s);
    // in node a § line goes to stderr: the stdout of a command of the door is its answer
    var page = typeof window !== 'undefined';
    if (page || s.n || s.err) (page ? console.log : console.error)('§STATED-LENGTH elements=' + s.n + ' metres=' + s.metres.toFixed(3) + (s.n ? '' : ' (every length is its box\'s longest side)') + (s.err ? ' err=' + s.err : ''));
    return s;
  }
  function _on(db) { return root.__statedLengthOff !== true && _state(db).n > 0; }

  var SL = {
    // the reader's query; source = the table or view its text joins for the boxes ('element_box' = ScheduleGate.ensureElementBox's TEMP view)
    sql: function (db, text, source) {
      if (!_on(db)) return text;
      var T = source || 'element_transforms', side = function (c) { return 'CASE WHEN l.guid IS NULL THEN b.' + c + ' ELSE 0 END AS ' + c; };
      return 'WITH ' + T + ' AS (SELECT e.guid AS guid, b.center_x AS center_x, b.center_y AS center_y, b.center_z AS center_z, COALESCE(CAST(l.value AS REAL), b.bbox_x) AS bbox_x, ' +
        side('bbox_y') + ', ' + side('bbox_z') + ' FROM elements_meta e LEFT JOIN ' + (T === 'element_box' ? 'temp.' : 'main.') + T + ' b ON b.guid=e.guid LEFT JOIN element_pset_common l ON l.guid=e.guid AND ' + ROW + ') ' + text;
    },
    // how many elements state a length (0 = none, or the red switch is on)
    count: function (db) { return _on(db) ? _state(db).n : 0; },
    // the part of a cache key that tells a file with stated lengths from the same building without them ('' = none)
    key: function (db) { return _on(db) ? '_stated' + _state(db).n + '_' + _state(db).metres.toFixed(3) : ''; },
    reset: function (db) { if (cache && db) cache.delete(db); }
  };

  root.StatedLen = SL;
  if (typeof module !== 'undefined' && module.exports) module.exports = SL;
})(typeof window !== 'undefined' ? window : globalThis);
