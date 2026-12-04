// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 (bim-compiler prompts/SQL_DOCTOR.md §D3/§D4). READ THE LOG after every run; the exit code is not the evidence.
// blame.js - "which TRANSACTION introduced this finding?": bisect over transaction boundaries with the predicate "the check no longer names this target". Returns the transaction card, never a bare op.
'use strict';
var BI = require('./bisect.js'), IN = require('./inspect.js'), CH = require('./checks.js');
function blame(rw, checkId, targetKey, o) {
  o = o || {};
  var good = function (r) {   // the books at the rewinder's position: does the check still name the target?
    var src = { kind: 'rewind', name: 'at ' + r.pos, query: function (s, p) { return r.query(s, p); }, origin: o.origin };
    var res = CH.run(src, Object.assign({ only: [checkId] }, o.opts || {})), row = res.ran[0];
    if (!row) return true; return !row.findings.some(function (f) { return f.target.table + '|' + f.target.key + '|' + (f.target.col || '') === targetKey; });
  };
  var b = BI.bisect(rw, good);
  // ROUND TRIP (§D11.18 1): from the base (atStart) the tip probe is the history REPLAYED; when the caller saw the finding in the user's books (o.tipHasFinding) and the replay does not show it, the history does not rebuild their books: say so, name no culprit
  if (b.verdict !== 'FOUND' && o.tipHasFinding && rw.base && b.trail.length && b.trail[0].n === rw.entries.length && b.trail[0].good) { b.why = 'the history replayed from the base does not show this finding: it does not rebuild the books you see'; b.roundTrip = false; }   // MUT-ROUNDTRIP
  if (b.verdict !== 'FOUND') return b;
  b.card = IN.card(rw.entries, b.seq, null, o.card); return b;
}
module.exports = { blame: blame };
