#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-SHEET-CHECKPOINT (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X5.4(b), §X6.3; the engine is erp/sheet_history.js checkpoint()). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a history kept INSIDE a file grows with every edit. Can its first k entries be squashed into ONE checkpoint that keeps the net change, the head hash of what was squashed, the order of the rest, and a chain that still verifies -
//   while a checkpoint anywhere but the first line, or an edited checkpoint, is refused? Generic (no spreadsheet file here): entries are made by SheetHistory.record. W-SHEET-HISTORY (witness_sheet_history.js) must stay PASS, unchanged.
// Verdicts `§SHCP-<case> PASS|FAIL|INCONCLUSIVE judged=N failed=M`; mutants: SHCP_MUTANTS=1 (a throw = CRASHED). Command: node erp/tests/witness_sheet_checkpoint.js
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var ROOT = path.join(__dirname, '..', '..'), H = require(path.join(ROOT, 'xls/tests/xls_harness.js')), W = H.Harness('SHCP');
var MUT = process.env.XLS_MUTANT || '', MUTANTS = {
  'net-keeps-first-after': { kills: 'K1', file: 'erp/sheet_history.js', from: 'else net[key].after = o.after; });', to: 'else net[key].after = net[key].after; });' },
  'rechain-skipped': { kills: 'K1', file: 'erp/sheet_history.js', from: 'prev: prev };\n      n2.hash', to: 'prev: e.prev };\n      n2.hash' },
  'checkpoint-anywhere': { kills: 'K2', file: 'erp/sheet_history.js', from: "if (e.meta && e.meta.checkpoint && i > 0) return", to: "if (false) return" }
};
var SH;
if (MUT) { if (!MUTANTS[MUT]) { console.log('§MUTANT-BROKEN unknown'); process.exit(3); } var d = H.mutantTree(ROOT, ['erp/sheet_history.js'], MUT, MUTANTS); SH = require(path.join(d, 'erp/sheet_history.js')); } else SH = require(path.join(ROOT, 'erp/sheet_history.js'));
var ZERO = '0'.repeat(64);
function snap(o) { return { S: o }; }
async function build() {   // 6 entries: A1 changes 3 times (1->2->3->1 back to start), B1 twice, C1 once, D1 cleared, E1 once more later
  var h = [], cur = {}, steps = [{ A1: 2 }, { A1: 3, B1: 'x' }, { B1: 'y', C1: 9 }, { A1: 1 }, { D1: 4 }, { E1: 5 }], t = 0;
  cur = { A1: { v: 1, f: null }, D1: { v: 0, f: null } };
  for (var i = 0; i < steps.length; i++) { var next = JSON.parse(JSON.stringify(cur)); Object.keys(steps[i]).forEach(function (k) { next[k] = { v: steps[i][k], f: null }; }); var r = await SH.record(h, h.length ? snap(cur) : snap(cur), snap(next), i % 2 ? 'bo' : 'al', '2026-12-0' + (i + 1) + 'T10:00:00.000Z'); h.push(r.entry); cur = next; }
  return h;
}
function J(x) { return JSON.stringify(x); }
W.guard('K1', async function () {
  var h = await build(), r = await SH.checkpoint(h, 4, 'al', '2026-12-09T09:00:00.000Z'); var cpE = r.history[0];
  W.check('K1', 'recorded', 'checkpoint(history, 4) is RECORDED: 6 entries become 3 lines (the checkpoint, #5, #6)', r.verdict === 'RECORDED' && r.history.length === 3 && r.squashed === 4 && r.before === 6 && r.after === 3, { v: r.verdict, n: r.history && r.history.length });
  W.check('K1', 'head-hash', 'the checkpoint carries the head hash of entry #4 (its only trace), upTo 4, entries 4, the actors and first/last time', cpE.meta.checkpoint.headHash === h[3].hash && cpE.meta.checkpoint.upTo === 4 && cpE.meta.checkpoint.entries === 4 && J(cpE.meta.checkpoint.actors) === J(['al', 'bo']) && cpE.meta.checkpoint.first === h[0].at && cpE.meta.checkpoint.last === h[3].at, cpE.meta.checkpoint);
  var net = {}; cpE.payload.ops.forEach(function (o) { net[o.cell] = [o.before && o.before.v, o.after && o.after.v]; });
  W.check('K1', 'net-ops', 'its ops are the NET change of entries 1-4: B1 empty -> y, C1 empty -> 9; A1 (1 -> 2 -> 3 -> 1) is a net no-op and is dropped', J(net) === J({ B1: [null, 'y'], C1: [null, 9] }), net);
  var v = await SH.verify(r.lines); W.check('K1', 'verifies', 'the squashed history verifies (chain + payload digests)', v.ok && v.entries === 3, v);
  W.check('K1', 'rest-kept', 'entries #5 and #6 keep their seq, actor, time, meta and ops; they are re-chained on the checkpoint (prev = its hash)', r.history[1].seq === 5 && r.history[2].seq === 6 && r.history[1].prev === cpE.hash && r.history[2].prev === r.history[1].hash && r.history.slice(1).every(function (e, i) { return e.actor === h[4 + i].actor && e.at === h[4 + i].at && e.opsDigest === h[4 + i].opsDigest; }), r.history.map(function (e) { return e.seq; }));
  var a = SH.asOf(h, 6), b = SH.asOf(r.history, 3); function pick(s) { var o = {}; Object.keys(s.S || {}).forEach(function (k) { if (['B1', 'C1', 'D1', 'E1'].indexOf(k) >= 0) o[k] = s.S[k].v; }); return o; }
  W.check('K1', 'same-state', 'replaying the squashed history reaches the same cell values as replaying the full one (B1, C1, D1, E1)', J(pick(a)) === J(pick(b)), { full: pick(a), squashed: pick(b) });
  var r2 = await SH.checkpoint(r.history, 2, 'al', '2026-12-10T09:00:00.000Z'), v2 = await SH.verify(r2.lines);
  W.check('K1', 'again', 'a second checkpoint (of the checkpoint + #5) counts all 5 squashed edits and still verifies', r2.verdict === 'RECORDED' && r2.history.length === 2 && r2.history[0].meta.checkpoint.entries === 5 && v2.ok, { entries: r2.history && r2.history[0].meta.checkpoint.entries, v: v2 });
});
W.guard('K2', async function () {
  var h = await build(), r = await SH.checkpoint(h, 3, 'al', '2026-12-09T09:00:00.000Z'), cpE = r.history[0];
  var bogus = [h[0], Object.assign({}, cpE, { prev: h[0].hash })]; bogus[1].hash = await SH.sha256(bogus[1].prev + J([bogus[1].seq, bogus[1].actor, bogus[1].meta, bogus[1].opsDigest]));
  var v = await SH.verify(bogus); W.check('K2', 'only-first', 'a checkpoint line that is not the FIRST line is refused by verify (even with a correct hash)', !v.ok && /checkpoint/.test(v.why), v);
  var t1 = r.history.map(function (e) { return JSON.parse(J(e)); }); t1[0].payload.ops[0].after.v = 'forged'; var v1 = await SH.verify(t1);
  W.check('K2', 'payload-edit', 'editing a value inside the checkpoint is refused (payload digest)', !v1.ok, v1);
  var t2 = r.history.map(function (e) { return JSON.parse(J(e)); }); t2[0].meta.checkpoint.headHash = 'f'.repeat(64); var v3 = await SH.verify(t2);
  W.check('K2', 'meta-edit', 'editing the attested head hash is refused (meta is inside the entry hash)', !v3.ok, v3);
  var v4 = await SH.verify(r.history.slice(1)); W.check('K2', 'dropped-checkpoint', 'dropping the checkpoint line (leaving #4..) is refused (prev hash)', !v4.ok, v4);
});
W.guard('K3', async function () {
  var h = await build(), a = await SH.checkpoint(h, 0, 'x'), b = await SH.checkpoint(h, 7, 'x'), mrg = h.slice(0, 2).concat([Object.assign({}, h[2], { meta: { kind: 'sheet-history', v: 1, merge: { fork: 1, other: 'z', otherEntries: 1, picks: [] } } })]), c = await SH.checkpoint(mrg, 2, 'x');
  W.check('K3', 'refusals', 'k = 0, k beyond the history, and a history holding a merge entry are each REFUSED with a reason and nothing made', a.verdict === 'REFUSED' && b.verdict === 'REFUSED' && c.verdict === 'REFUSED' && !a.history && !b.history && !c.history, [a.why, b.why, c.why]);
});
W.guard('K4', async function () {   // W-SHEET-HISTORY unchanged
  var o = cp.spawnSync(process.execPath, [path.join(ROOT, 'erp/tests/witness_sheet_history.js')], { encoding: 'utf8', timeout: 300000 }), m = /§SHIST-VERDICT PASS judged=(\d+) failed=0/.exec(o.stdout);
  W.check('K4', 'old-witness', 'W-SHEET-HISTORY is unchanged on the extended engine: §SHIST-VERDICT PASS judged=20 failed=0', !!m && m[1] === '20', String(o.stdout).split('\n').slice(-3));
});
W.main(MUTANTS, __filename).then(function (c) { process.exit(c); });
