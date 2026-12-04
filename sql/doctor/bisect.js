// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 (bim-compiler prompts/SQL_DOCTOR.md §D3). READ THE LOG after every run; the exit code is not the evidence.
// bisect.js - "this SELECT is wrong now: which op group first made it wrong?" - git bisect over the op groups, on the Rewinder's in-memory copy (read-only).
//   good(rw) -> true when the books at the Rewinder's position answer RIGHT. The search assumes: right at group 0, wrong at the tip, and once wrong stays wrong from that group on.
//   When the ends do not hold (right at the tip, wrong at 0) it answers INCONCLUSIVE and says why - it never invents a culprit. Cost: <= ceil(log2(N)) + 2 probes.
'use strict';
var NOW = (typeof performance !== 'undefined' && performance.now) ? function () { return performance.now(); } : function () { return Number(process.hrtime.bigint()) / 1e6; };   // page-safe (§D11.18 1)
function bisect(rw, good, opts) {
  opts = opts || {}; var N = rw.entries.length, probes = 0, t0 = NOW(), trail = [];
  var probe = function (n) { rw.goto(n); probes++; var g = !!good(rw); trail.push({ n: n, good: g }); return g; };
  var res = function (o) { o.probes = probes; o.ms = NOW() - t0; o.trail = trail; return o; };
  if (!N) return res({ verdict: 'INCONCLUSIVE', why: 'the op-log has no groups' });
  if (probe(N)) return res({ verdict: 'INCONCLUSIVE', why: 'the query answers right at the tip: nothing to find' });
  if (!probe(0)) return res({ verdict: 'INCONCLUSIVE', why: 'the query is already wrong before the first group: the fault is in the starting books, not in the log' });
  var lo = 0, hi = N;   // lo good, hi bad
  while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (probe(mid)) lo = mid; else hi = mid; }
  var en = rw.entries[hi - 1]; /*MUT-BISECT*/
  return res({ verdict: 'FOUND', seq: en.seq, entry: { seq: en.seq, actor: en.actor, at: en.at, ws: en.meta && en.meta.ws || null, ops: en.ops } });
}
// linearScan: the reference (rewinds one group at a time from 0): the first n whose books answer wrong
function linearScan(rw, good) { rw.goto(0); for (var n = 1; n <= rw.entries.length; n++) { rw.goto(n); if (!good(rw)) return n; } return null; }
module.exports = { bisect: bisect, linearScan: linearScan };
