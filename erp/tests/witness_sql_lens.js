#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SQL-LENS step 1 (bim-compiler prompts/SQL_DOCTOR.md §D11.1-§D11.3). READ THE LOG after every run: every verdict is a §LENS-W line, the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
// THE ISSUE it proves/disproves: can ONE recorder see every statement of the ERP without changing what the ERP does? The workload is the doctor's REAL books (sql/doctor/books.js: sales, purchase, movement, import, void, through the kernel's own API).
// CLAIMS (each names the defect it would expose):
//   OFF   O1 with the lens attached but OFF, exec/run/prepare/each/iterateStatements are `===` the originals, ON they are not, OFF again they are `===` again     -> "the lens changes behaviour for users when off"
//   ON    N1 the same workload with the lens ON gives the same per-step business digests and the same doctor findings as with it OFF (sql.js instance made by the HOOKED FACTORY)  -> "the lens perturbs what it observes"
//   COVER C1 statements recorded == an INDEPENDENT count: a counting wrapper installed BEFORE the lens, nested internal calls (run-with-args, each -> prepare) removed by their known arithmetic  -> "the lens drops or double-counts a call"
//         C2 every table the kernel's journal wrote is named by a captured statement                                                                -> "the lens misses the writes"
//         C3 a statement run INSIDE an each() callback is captured                                                                                   -> "a nested lookup is hidden by the dedupe"
//   RING  R1 the ring keeps <= 1.25 x cap, dropped + kept == recorded                                                                                 -> "the recorder leaks memory"
//   SITE  S0 20 sampled entries: the recorded file:line, read from disk, holds the call the entry names (spot check; the full W-LENS-SITE is step 2)  -> "the call-site link points at the wrong line"
//   RECORD (step 2a, §D11.10)  R2 recall: every journal op that names a record (table,id) has a captured WRITE statement that touching(table,id) returns; a SELECT-by-id of that record is returned (strong)   -> "the record view misses what changed or read the record"
//         R3 precision: lookups of OTHER orders are not returned for this id; a statement whose only link is an ARGUMENT equal to the id is WEAK and left out of {strong:true}                 -> "the record view accuses a neighbour"
//   SITE2 (step 2a)   S1 20 sampled entries: the caller (first non-helper frame, fan-in K=3 measured from the recording) holds the call to the previous frame's function (or a token of the SQL) AND is not itself a raw sql.js call
//         S2 control: with the helper skip DISABLED the same sample fails the second half for most entries (the check can tell a helper from a real caller)      S3 the link of each sampled caller resolves to a file under the root at a line that exists
//   RERUN (step 3, §D11.15)  E1 on the doctor's books with a PLANTED wrong total: the doctor's DOC-TOTALS statement, captured and re-run on the COPY, returns exactly the finding's row; a SELECT-by-id with ONE argument changed returns what a DIRECT second copy returns; the real digest is unchanged
//         E2 REFUSE an UPDATE, DELETE, INSERT, DROP, a stacked statement, a comment-hidden UPDATE, WITH ... DELETE and a PRAGMA are refused and NOT executed on the copy (its digest unchanged); a SELECT with ; inside a quoted string is NOT refused
//         E3 DIALECT the planted constructs are flagged, a clean statement is not       E4 ISOLATE the recorder's count is the same before and after a re-run (muted), and the copy can be closed
//   STATIC X1 sql_lens.js holds no network or model call; X2 every initSqlJs() site of erp/ is on the known list (a new site = a possible NEW instance the factory hook must meet)  -> "a hidden dependency / an unseen sql.js instance"
// Cost is PRINTED, never asserted (PERF BUDGET): §LENS-COST. Command: node erp/tests/witness_sql_lens.js 2>&1 | tee /tmp/lens_logs/step1.log
'use strict';
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..');
if (!process.env.SQLJS) process.env.SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
var SQLJS_PATH = require.resolve(process.env.SQLJS);
var LENS_FILE = process.env.LENS_FILE || path.join(ROOT, 'erp', 'sql_lens.js'), Lens = require(LENS_FILE), Bk = require(path.join(ROOT, 'sql', 'doctor', 'books.js')), CH = require(path.join(ROOT, 'sql', 'doctor', 'checks.js'));
var J = JSON.stringify, ALL = { judged: 0, failed: 0 }, CASES = {}, M = ['exec', 'run', 'prepare', 'each', 'iterateStatements'];
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  console.log('§LENS-W case=' + cs + ' ' + key + ' ' + rule + ' -> ' + (ok ? 'PASS' : 'FAIL') + (info !== undefined ? ' ' + J(info) : '')); }
function inconclusive(cs, key, why) { console.log('§LENS-W case=' + cs + ' ' + key + ' INCONCLUSIVE ' + why); ALL.failed++; }
var COUNT = { exec: 0, run: 0, runArgs: 0, prepare: 0, each: 0, iterate: 0 }, SEEN_INSTANCES = 0;
// the FACTORY hook for node: every initSqlJs() the kernel makes returns an instance that first gets the independent COUNTING wrapper, then the lens
function hookSqlJs() {
  var real = require(SQLJS_PATH); if (real.__hooked) return;
  var w = function () { return real.apply(this, arguments).then(function (SQL) { SEEN_INSTANCES++; counting(SQL); Lens.attach(SQL); return SQL; }); };
  Object.keys(real).forEach(function (k) { w[k] = real[k]; }); w.__hooked = true; require.cache[SQLJS_PATH].exports = w;
}
var COUNTED = new WeakSet();
function counting(SQL) {
  if (COUNTED.has(SQL.Database.prototype)) return; COUNTED.add(SQL.Database.prototype);   // one layer per CLASS: five instances shared one class and five stacked wrappers counted every call five times (found by this witness's own C1)   // installed BEFORE the lens can patch this class (attach comes after): the lens wraps this wrapper, so both see the same public calls; the arithmetic below is what the lens must equal
  var P = SQL.Database.prototype, o = {}; M.forEach(function (m) { o[m] = P[m]; });
  P.exec = function () { COUNT.exec++; return o.exec.apply(this, arguments); };
  P.run = function (s, a) { COUNT.run++; if (a) COUNT.runArgs++; return o.run.apply(this, arguments); };
  P.prepare = function () { COUNT.prepare++; return o.prepare.apply(this, arguments); };
  P.each = function () { COUNT.each++; return o.each.apply(this, arguments); };
  P.iterateStatements = function () { COUNT.iterate++; return o.iterateStatements.apply(this, arguments); };
}
var NEST = { run: null, each: null, iterate: null };   // does THIS sql.js build call the PUBLIC prepare inside run-with-args / each / iterateStatements? measured below, never assumed (the page's fts5 build does for run and each; the node build used here does not for run)
function expectedOutermost() { return COUNT.exec + COUNT.run + COUNT.each + COUNT.iterate + (COUNT.prepare - (NEST.run ? COUNT.runArgs : 0) - (NEST.each ? COUNT.each : 0) - (NEST.iterate ? COUNT.iterate : 0)); }
function calibrate(db) {
  var snap = JSON.parse(J(COUNT)); db.run('CREATE TABLE cal(x)'); db.run('INSERT INTO cal VALUES (1)');
  var p0 = COUNT.prepare; db.run('INSERT INTO cal VALUES (?)', [2]); NEST.run = COUNT.prepare - p0;
  p0 = COUNT.prepare; db.each('SELECT x FROM cal', function () {}, function () {}); NEST.each = COUNT.prepare - p0;
  p0 = COUNT.prepare; var it = db.iterateStatements('SELECT 1; SELECT 2'); try { var q = it.next(); while (q && !q.done) { q.value.step(); q.value.free(); q = it.next(); } } catch (e) { /* a build without it */ } NEST.iterate = COUNT.prepare - p0;
  COUNT = snap; console.log('§LENS-W calibration nested_prepare_per_call run_with_args=' + NEST.run + ' each=' + NEST.each + ' iterateStatements=' + NEST.iterate);
}
// the books carry host-clock values (the `created` column differs by seconds between two runs): the clock is PINNED for the length of a run. Math.random is NOT touched: sql.js names its in-memory file dbfile_<random> and a repeated seed collides with a database of the previous run (ErrnoError 20, found 2026-12-04); the random *_uu ids are excluded from the comparison instead.
function frozen(fn) {
  var RealDate = Date, T0 = Date.parse('2026-12-02T10:00:00.000Z');
  function FakeDate() { var a = arguments; if (!(this instanceof FakeDate)) return new RealDate(T0).toString(); return a.length === 0 ? new RealDate(T0) : new (Function.prototype.bind.apply(RealDate, [null].concat([].slice.call(a))))(); }
  FakeDate.prototype = RealDate.prototype; FakeDate.now = function () { return T0; }; FakeDate.parse = RealDate.parse; FakeDate.UTC = RealDate.UTC; global.Date = FakeDate;
  return Promise.resolve().then(fn).then(function (r) { global.Date = RealDate; return r; }, function (e) { global.Date = RealDate; throw e; });
}
async function workload(opts) {   // opts.probe: issue the probe lookups while the lens is ON
  var keepLog = console.log, t0 = performance.now(); try { var B = await Bk.open(), bk = Bk.standardBooks(B); await B.finish(); } finally { console.log = keepLog; }   // books.js silences console.log while it builds (the kernel's own § lines are captured there): put it back
  var src = { kind: 'kernel', name: 'books', query: function (s, p) { return B.k.q(s, p); } }, res = CH.run(src, { asOf: '2026-12-02' });
  var probe = null;
  if (opts && opts.probe) {   // lookups of the target order, of two other orders (decoys), and an ARGUMENT-only link, issued while the lens is ON
    var ords = B.k.q('SELECT c_order_id AS id FROM c_order ORDER BY c_order_id DESC LIMIT 3').map(function (r) { return r.id; }); probe = { target: ords[0], decoys: [ords[1], ords[2]] };
    B.k.db.exec('SELECT * FROM c_order WHERE c_order_id=?', [probe.target]); probe.decoys.forEach(function (d) { B.k.db.exec('SELECT * FROM c_order WHERE c_order_id=?', [d]); }); B.k.db.exec('SELECT * FROM c_order WHERE grandtotal = ?', [probe.target]);
  }
  var opsList = []; (B.k.journal || []).forEach(function (j) { ((j.payload && j.payload.ops) || []).forEach(function (o) { if (o.id != null && typeof o.id === 'object') opsList.refs = (opsList.refs || 0) + 1; else if (o.id != null && o.table) opsList.push({ table: String(o.table).toLowerCase(), id: o.id, verb: o.verb || o.op_type }); }); });
  var out = { probe: probe, ops: opsList, opRefs: opsList.refs || 0, steps: B.steps.length, bdigests: B.digests.map(function (d) { return d.name + ':' + J(d.bdigest); }), findings: J((res.findings || res.ran || []).map(function (f) { return f.id || f.check || f; })), nfind: (res.findings || []).length, ms: Math.round(performance.now() - t0),
    journalTables: (function () { var t = {}; (B.k.journal || []).forEach(function (j) { ((j.payload && j.payload.ops) || []).forEach(function (o) { t[String(o.table).toLowerCase()] = 1; }); }); return Object.keys(t); })(), okSteps: B.steps.filter(function (s) { return s.ok; }).length };
  if (B.dispose) B.dispose(); return out;
}
(async function () {
  hookSqlJs();
  // two runs of the SAME workload differ in exactly one kind of column: the random *_uu identifiers (iDempiere's UUIDs; measured 2026-12-04, every other column equal). They are random by design: excluded from the comparison the way the doctor already excludes its STAMPS.
  { var kk = console.log, B0; try { B0 = await Bk.open(); } finally { console.log = kk; } var uu = B0.k.q("SELECT DISTINCT m.name AS n FROM sqlite_master t, pragma_table_info(t.name) m WHERE t.type='table' AND m.name LIKE '%\\_uu' ESCAPE '\\'").map(function (r) { return r.n; });
    uu.forEach(function (c) { if (Bk.STAMPS.indexOf(c) < 0) Bk.STAMPS.push(c); }); if (B0.dispose) B0.dispose(); console.log('§LENS-W setup uu_columns_excluded=' + uu.length + ' stamps_total=' + Bk.STAMPS.length); }
  // ── O1 identity ──
  var SQL0 = await require(SQLJS_PATH)(); var P0 = SQL0.Database.prototype, orig = {}; M.forEach(function (m) { orig[m] = P0[m]; });
  // SQL0 came through the hooked factory: it is attached, and the counting wrapper is ITS prototype's current function, which is the baseline "original" for the identity test
  var before = {}; M.forEach(function (m) { before[m] = P0[m]; });
  calibrate(new SQL0.Database());
  Lens.on({ cap: 100000 }); var patched = M.every(function (m) { return P0[m] !== before[m]; }); Lens.off(); var restored = M.every(function (m) { return P0[m] === before[m]; });
  check('OFF', 'O1', 'off => the five methods are === the originals; on => none is; off again => all are === again', patched && restored, { patchedWhenOn: patched, restoredWhenOff: restored });
  Lens.clear(); COUNT = { exec: 0, run: 0, runArgs: 0, prepare: 0, each: 0, iterate: 0 };
  // ── ON vs OFF workload ──
  var offRun = await frozen(workload);
  console.log('§LENS-W run=off steps=' + offRun.steps + ' ok_steps=' + offRun.okSteps + ' findings=' + offRun.nfind + ' ms=' + offRun.ms + ' lens_recorded=' + Lens.count());
  check('OFF', 'O1b', 'with the lens off the workload recorded nothing', Lens.count() === 0, { recorded: Lens.count() });
  var off2 = await frozen(workload); var det = J(off2.bdigests) === J(offRun.bdigests) && off2.findings === offRun.findings, diffAt = []; offRun.bdigests.forEach(function (d, i) { if (d !== off2.bdigests[i]) diffAt.push(d.split(':')[0]); });
  console.log('§LENS-W run=off2 steps=' + off2.steps + ' deterministic=' + det + (det ? '' : ' differs_at=' + J(diffAt)));
  COUNT = { exec: 0, run: 0, runArgs: 0, prepare: 0, each: 0, iterate: 0 }; Lens.clear(); Lens.on({ cap: 1000000 });
  var onRun = await frozen(function () { return workload({ probe: true }); }); var st = Lens.stats(true), exp = expectedOutermost(), ents = Lens.entries(); Lens.off();
  console.log('§LENS-COST off_ms=' + offRun.ms + ' on_ms=' + onRun.ms + ' ratio=' + (onRun.ms / Math.max(1, offRun.ms)).toFixed(2) + ' statements=' + st.statements + ' bytes=' + st.bytes + ' ms_in_db=' + st.ms_in_db + ' instances_seen=' + SEEN_INSTANCES);
  if (st.statements === 0 || offRun.steps === 0) inconclusive('ON', 'N1', 'nothing was judged: ' + J({ statements: st.statements, steps: offRun.steps }));
  else if (!det) inconclusive('ON', 'N0', 'the workload is not deterministic (two runs with the lens OFF differ at ' + J(diffAt) + '): lens ON vs OFF cannot be compared until that is understood');
  else {
    check('ON', 'N0', 'control: two runs with the lens OFF give the same digests and findings (the workload is deterministic)', det, { steps: offRun.steps });
    check('ON', 'N1', 'same per-step business digests lens ON vs OFF (steps=' + offRun.steps + ')', J(onRun.bdigests) === J(offRun.bdigests), { steps: offRun.steps, same: J(onRun.bdigests) === J(offRun.bdigests) });
    check('ON', 'N1b', 'same doctor findings lens ON vs OFF', onRun.findings === offRun.findings && onRun.nfind === offRun.nfind, { off: offRun.nfind, on: onRun.nfind });
    check('COVER', 'C1', 'recorded == the independent count (exec+run+each+iterate+(prepare-runArgs-each))', st.statements === exp && st.dropped === 0, { recorded: st.statements, expected: exp, count: COUNT, dropped: st.dropped, adjacentRunPrepare: (function () { var n = 0, ex = null; for (var i = 0; i + 1 < ents.length; i++) if (ents[i].kind === 'run' && ents[i].params && ents[i + 1].kind === 'prepare' && ents[i + 1].sql === ents[i].sql) { n++; ex = ex || { sql: ents[i].sql.slice(0, 50), site0: ents[i].site && ents[i].site[0], site1: ents[i + 1].site && ents[i + 1].site[0] }; } return { n: n, ex: ex }; })(), byKind: ents.reduce(function (o, e) { o[e.kind] = (o[e.kind] || 0) + 1; return o; }, {}) });
    var tb = Lens.tables ? (function () { var o = {}; ents.forEach(function (e) { e.tables.forEach(function (t) { o[t] = 1; }); }); return o; })() : {}, missing = onRun.journalTables.filter(function (t) { return !tb[t]; });
    check('COVER', 'C2', 'every table the journal wrote is named by a captured statement (' + onRun.journalTables.length + ' tables)', onRun.journalTables.length > 0 && missing.length === 0, { missing: missing, tables: onRun.journalTables.length });
    // S0 call-site spot check
    var sample = ents.filter(function (e) { return e.site && e.site.length; }).filter(function (e, i) { return i % Math.max(1, Math.floor(ents.length / 20)) === 0; }).slice(0, 20), bad = [];
    sample.forEach(function (e) { var s = e.site[0], f = path.isAbsolute(s.file) ? s.file : path.join(ROOT, s.file), txt = ''; try { txt = fs.readFileSync(f, 'utf8').split('\n')[s.line - 1] || ''; } catch (x) { /* unreadable */ }
      var name = e.kind === 'iterateStatements' ? 'iterateStatements' : e.kind; if (!new RegExp('\\.' + name + '\\(|\\["' + name + '"\\]|' + name + '\\(').test(txt)) bad.push({ file: s.file, line: s.line, kind: e.kind, text: txt.trim().slice(0, 90) }); });
    if (!sample.length) inconclusive('SITE', 'S0', 'no entry carried a call site'); else check('SITE', 'S0', 'the recorded file:line of ' + sample.length + ' sampled entries holds the call the entry names', bad.length === 0, bad.slice(0, 3));
  }
  // ── step 2a: RECORD recall/precision, SITE caller, LINK (judged on the ON run's recording, before it is cleared) ──
  if (st.statements > 0 && onRun.probe) {
    var T = onRun.probe, strong = Lens.touching('c_order', T.target, { strong: true }), all = Lens.touching('c_order', T.target), isWrite = function (e) { return /^\s*(insert|update|delete|replace)\b/i.test(e.sql); };
    var uniq = {}; onRun.ops.forEach(function (o) { uniq[o.table + '#' + o.id] = o; }); var keysOps = Object.keys(uniq), missed = [];
    keysOps.forEach(function (k) { var o = uniq[k], hit = Lens.touching(o.table, o.id).filter(function (h) { return isWrite(h.entry); }); if (!hit.length) missed.push(k); });
    var probeHit = strong.filter(function (h) { return /FROM c_order WHERE c_order_id=\?/.test(h.entry.sql) && h.entry.params && String(h.entry.params[0]) === String(T.target); }).length;
    if (!keysOps.length) inconclusive('RECORD', 'R2', 'the books carried no journal op with an id: nothing to recall');
    else check('RECORD', 'R2', 'every journal op that names a record has a captured write statement that touching() returns (' + keysOps.length + ' records), and the SELECT-by-id probe is returned (strong)', missed.length === 0 && probeHit >= 1, { records: keysOps.length, opRefsNotJudged: onRun.opRefs, missed: missed.slice(0, 5), probeHit: probeHit });   // an op addressed by reference to a create of the same group ({__opRef}) has no id yet: counted, not judged
    var leak = strong.filter(function (h) { return T.decoys.some(function (d) { return h.entry.params && String(h.entry.params[0]) === String(d); }); }).length, weak = all.filter(function (h) { return /grandtotal = \?/.test(h.entry.sql); }), weakInStrong = strong.filter(function (h) { return /grandtotal = \?/.test(h.entry.sql); }).length;
    check('RECORD', 'R3', 'decoy orders are not returned for the target; the argument-only statement is found without {strong} (weak, rule a) and is left out WITH it', leak === 0 && weak.length === 1 && weak[0].strong === false && weakInStrong === 0, { target: T.target, decoys: T.decoys, decoyInStrong: leak, weakFound: weak.length, weakInStrong: weakInStrong });
    // SITE: the caller that is not a helper
    var H = Lens.helpers(3), cand = ents.filter(function (e) { return e.site && e.site.length >= 2; }), pick = cand.filter(function (e, i) { return i % Math.max(1, Math.floor(cand.length / 20)) === 0; }).slice(0, 20);
    var OR = require('./lens_site_oracle.js');
    function judgeSite(K) { var fails = [], skipped = 0, links = 0, badLinks = []; pick.forEach(function (e) { var c = Lens.caller(e, K, K === 3 ? H : Lens.helpers(K)); if (c.skipped) skipped++;
        var j = OR.judge(ROOT, { frame: c.frame, prev: c.index > 0 ? (e.site[c.index - 1].fn || '') : '', tables: e.tables, all: c.all_helpers }); if (!j.ok) fails.push({ file: c.frame.file, line: c.frame.line, why: j.why, text: j.text });
        var lk = Lens.link(c.frame, ROOT), m = /^vscode:\/\/file(.+):(\d+)$/.exec(lk || ''), n = OR.read(ROOT, c.frame); links++; if (!m || !fs.existsSync(m[1]) || !n || +m[2] > n.ls.length || +m[2] < 1) badLinks.push(lk); }); return { fails: fails, skipped: skipped, links: links, badLinks: badLinks }; }
    var main = judgeSite(3), ctl = judgeSite(1e9);
    if (!pick.length) inconclusive('SITE2', 'S1', 'no entry carried two frames'); else {
      check('SITE2', 'S1', 'the caller of ' + pick.length + ' sampled statements sits on a call expression at its own line:column and is not a forwarder of its own parameter to sql.js (lens_site_oracle.js); helpers skipped by fan-in >= 3: ' + Object.keys(H).length + ' frames, ' + main.skipped + ' of ' + pick.length + ' entries moved past one', main.fails.length === 0 && main.skipped > 0, { fails: main.fails.slice(0, 3), helperFrames: Object.keys(H).length, skipped: main.skipped });
      check('SITE2', 'S2', 'control: with the helper skip DISABLED a quarter or more of the same sample fails (the check tells a forwarder from a real caller)', ctl.fails.length >= Math.ceil(pick.length / 4) && ctl.fails.length > main.fails.length, { failsWithoutSkip: ctl.fails.length, of: pick.length });
      check('SITE2', 'S3', 'the vscode:// link of each sampled caller resolves to a file under the root at a line that exists', main.badLinks.length === 0 && main.links === pick.length, { links: main.links, bad: main.badLinks.slice(0, 2) }); }
  } else inconclusive('RECORD', 'R2', 'no recording or no probe: nothing was judged');
  // ── step 3: edit and re-run on a COPY (the doctor's books with a planted wrong total) ──
  { var kk3 = console.log, B3; try { B3 = await Bk.open(); Bk.standardBooks(B3); await B3.finish(); } finally { console.log = kk3; }
    var inv = B3.k.q("SELECT * FROM c_invoice i WHERE EXISTS (SELECT 1 FROM c_invoiceline l WHERE l.c_invoice_id=i.c_invoice_id) ORDER BY c_invoice_id DESC LIMIT 1")[0];
    B3.raw('lens-plant', [B3.up('c_invoice', inv.c_invoice_id, { totallines: Number(inv.totallines) + 10, grandtotal: Number(inv.grandtotal) + 10 })]);
    var shaOf = function (db) { return crypto.createHash('sha256').update(Buffer.from(db.export())).digest('hex'); };
    var ords = B3.k.q('SELECT c_order_id AS id FROM c_order ORDER BY c_order_id DESC LIMIT 2').map(function (r) { return r.id; });
    Lens.clear(); Lens.on({ cap: 100000, site: false });
    var res3 = CH.run({ kind: 'kernel', name: 'books', query: function (q, p) { return B3.k.q(q, p); } }, { only: ['DOC-TOTALS'], asOf: '2026-12-02' }), dt = res3.ran.filter(function (r) { return r.id === 'DOC-TOTALS'; })[0], fnd = dt ? dt.findings.filter(function (f) { return f.target.table === 'c_invoice'; }) : [];
    B3.k.db.exec('SELECT * FROM c_order WHERE c_order_id=?', [ords[0]]); var ents3 = Lens.entries(); Lens.off();
    var SQL3 = SQL0, realBefore = shaOf(B3.k.db), cp3 = Lens.copyOf(SQL3, B3.k.db), copyBefore = shaOf(cp3.db), tot = ents3.filter(function (e) { return /FROM c_invoice h/.test(e.sql) && /totallines/.test(e.sql); })[0], byId = ents3.filter(function (e) { return /FROM c_order WHERE c_order_id=\?/.test(e.sql); })[0];
    if (!tot || !byId || !fnd.length) inconclusive('RERUN', 'E1', 'nothing to judge: ' + J({ statement: !!tot, probe: !!byId, findings: fnd.length }));
    else {
      var r1 = Lens.rerun(cp3.db, tot, null), r2 = Lens.rerun(cp3.db, byId, { params: [ords[1]] }), ind = new SQL3.Database(B3.k.db.export()), direct = ind.exec('SELECT * FROM c_order WHERE c_order_id=?', [ords[1]]), dv = direct.length ? direct[0].values : [];
      var okA = r1.ok && r1.edited.nrows === fnd.length && r1.edited.rows[0][0] == inv.c_invoice_id && Number(r1.edited.rows[0][1]) === Number(inv.totallines) + 10 && r1.diff.same && r1.recorded_sample_matches === true;
      var okB = r2.ok && JSON.stringify(r2.edited.rows) === JSON.stringify(dv) && !r2.diff.same && r2.edited.nrows === dv.length;
      check('RERUN', 'E1', 'the DOC-TOTALS statement re-run on the copy returns exactly the finding\'s row (invoice ' + inv.c_invoice_id + '); a SELECT-by-id with one argument changed returns what a direct second copy returns; the real digest is unchanged', okA && okB && shaOf(B3.k.db) === realBefore, { findingRows: fnd.length, rerunRows: r1.edited.nrows, sampleMatches: r1.recorded_sample_matches, editedRows: r2.edited && r2.edited.nrows, directRows: dv.length, differs: r2.diff && !r2.diff.same, copy: { bytes: cp3.bytes, ms: cp3.ms }, dbg: okA ? null : { recorded: tot.rows && tot.rows.values, rerun: r1.orig.rows, cols: [tot.rows && tot.rows.columns, r1.orig.columns], sql: tot.sql.slice(0, 120) } });
      ind.close();
      var bad = ['UPDATE c_order SET grandtotal = 1', 'DELETE FROM c_order', 'INSERT INTO c_order(c_order_id) VALUES (1)', 'DROP TABLE c_order', 'SELECT 1; DROP TABLE c_order', '/* x */ UPDATE c_order SET grandtotal = 2', 'WITH x AS (SELECT 1) DELETE FROM c_order', 'PRAGMA writable_schema = 1', "select 1 -- ; \n; delete from c_order"], refusedAll = true, ranOnCopy = [];
      bad.forEach(function (q) { var r = Lens.rerun(cp3.db, byId, { sql: q }); if (!r.refused) { refusedAll = false; ranOnCopy.push(q); } });
      var sc = Lens.rerun(cp3.db, byId, { sql: "SELECT 'a;b' AS x" });
      check('REFUSE', 'E2', bad.length + ' write / stacked / hidden statements are refused and not executed on the copy (its digest unchanged, the real one too); a SELECT with ; inside a quoted string is not refused', refusedAll && shaOf(cp3.db) === copyBefore && shaOf(B3.k.db) === realBefore && sc.ok && sc.edited.rows[0][0] === 'a;b', { refusedAll: refusedAll, acceptedBad: ranOnCopy.slice(0, 3), copyUnchanged: shaOf(cp3.db) === copyBefore, realUnchanged: shaOf(B3.k.db) === realBefore, quotedSemicolonOk: sc.ok });
      var want = [["SELECT * FROM c_order WHERE documentno LIKE 'So%'", 'like-case'], ["SELECT * FROM c_order WHERE grandtotal > '5'", 'quoted-number'], ['SELECT * FROM c_order WHERE isactive = 1', 'flag-number'], ['SELECT * FROM c_order ORDER BY created', 'null-order'], ["SELECT strftime('%Y', created) FROM c_order", 'sqlite-only'], ['SELECT * FROM c_order WHERE documentno = "x"', 'double-quoted-literal']], missingFlag = want.filter(function (w2) { return Lens.dialect(w2[0]).map(function (f) { return f.id; }).indexOf(w2[1]) < 0; }).map(function (w2) { return w2[1]; }), clean = Lens.dialect('SELECT c_order_id FROM c_order WHERE c_order_id = ? ORDER BY c_order_id NULLS LAST');
      check('DIALECT', 'E3', 'each planted construct is flagged (' + want.length + ') and a clean statement (with NULLS LAST) is not', missingFlag.length === 0 && clean.length === 0, { missing: missingFlag, cleanFlags: clean.map(function (f) { return f.id; }) });
      Lens.clear(); Lens.on({ cap: 100000, site: false }); var c0 = Lens.count(); Lens.rerun(cp3.db, byId, { params: [ords[1]] }); Lens.rerun(cp3.db, tot, null); var c1 = Lens.count(), cp4 = Lens.copyOf(SQL3, B3.k.db), c2 = Lens.count(); Lens.off();
      var closed = false; try { cp3.db.close(); cp4.db.close(); closed = true; } catch (x) { closed = false; }
      check('ISOLATE', 'E4', 'the recorder\'s count is the same before and after two re-runs and a fresh copy (they are muted), and the copies close', c0 === c1 && c1 === c2 && closed, { before: c0, afterRerun: c1, afterCopy: c2, closed: closed });
    }
    if (B3.dispose) B3.dispose(); }
  // ── C3 a statement inside an each() callback is captured ──
  { var SQL1 = await require(SQLJS_PATH)(), db = new SQL1.Database(); db.run('CREATE TABLE a(x); CREATE TABLE b(y); INSERT INTO a VALUES (1),(2),(3); INSERT INTO b VALUES (10);'); Lens.clear(); Lens.on({ cap: 1000 }); var inner = 0;
    db.each('SELECT x FROM a', function () { db.exec('SELECT y FROM b'); inner++; }, function () {}); var es = Lens.entries(); Lens.off(); var nb = es.filter(function (e) { return /FROM b/.test(e.sql); }).length, na = es.filter(function (e) { return /FROM a/.test(e.sql) && e.kind === 'each'; }).length;
    check('COVER', 'C3', 'each(): the outer SELECT recorded once, each of the ' + inner + ' nested exec() recorded (the dedupe must not hide a nested lookup)', inner === 3 && nb === 3 && na === 1 && es.filter(function (e) { return e.kind === 'prepare'; }).length === 0, { nested: nb, outer: na, innerPrepareRecorded: es.filter(function (e) { return e.kind === 'prepare'; }).length }); db.close(); }
  // ── R1 ring ──
  { var SQL2 = await require(SQLJS_PATH)(), db2 = new SQL2.Database(); db2.run('CREATE TABLE t(x)'); Lens.clear(); Lens.on({ cap: 50 }); for (var i = 0; i < 400; i++) db2.exec('SELECT ' + i); var s2 = Lens.stats(); Lens.off(); Lens.on({ cap: 5000 }); Lens.off();
    check('RING', 'R1', 'cap 50, 400 statements: kept <= 1.25 x cap, dropped + kept == recorded', s2.kept <= 62 && s2.dropped + s2.kept === s2.statements && s2.statements === 400, s2); db2.close(); }
  // ── X1 / X2 static ──
  { var src = fs.readFileSync(path.join(ROOT, 'erp', 'sql_lens.js'), 'utf8'), code = src.split('\n').filter(function (l) { return !/^\s*\/\//.test(l); }).join('\n'), bannedRe = /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|require\(\s*['"](?:https?|net|dgram|child_process)['"]|api\.anthropic|\bclaude\b|openai/i;
    check('STATIC', 'X1', 'sql_lens.js holds no network or model call (comment lines excluded)', !bannedRe.test(code), { hit: (bannedRe.exec(code) || [])[0] || null });
    var sites = []; fs.readdirSync(path.join(ROOT, 'erp')).filter(function (f) { return /\.(js|mjs|html)$/.test(f) && f !== 'sql_lens.js'; }).forEach(function (f) { fs.readFileSync(path.join(ROOT, 'erp', f), 'utf8').split('\n').forEach(function (l, n) { if (/\binitSqlJs\s*\(/.test(l) && !/^\s*(\/\/|\*)/.test(l)) sites.push(f); }); });
    var KNOWN = { 'chat_lens.html': 1, 'erp.html': 2, 'erp_persist_ui.js': 1, 'erp_pills.js': 2, 'glassbowl.html': 1, 'idempiere.html': 2, 'kanban_lens.html': 2, 'ledger_core.js': 1, 'overlay_kit.js': 1, 'pivot_lens.html': 2, 'spike_writepath.html': 1, 'team_sync.js': 1, 'ws_server.js': 1 }, got = {};   // entry pages (*.html) and modules; a RATCHET: a new site must be looked at
     sites.forEach(function (f) { got[f] = (got[f] || 0) + 1; });
    check('STATIC', 'X2', 'initSqlJs() call sites of erp/ equal the known list (a new site could mint an instance the hook has not met)', Object.keys(KNOWN).every(function (k) { return got[k] === KNOWN[k]; }) && Object.keys(got).every(function (k) { return KNOWN[k] === got[k]; }), { got: got }); }
  if (!process.env.LENS_FILE && process.env.LENS_MUTANTS === '1' && ALL.failed === 0) {   // MUTANTS: a copy of sql_lens.js with ONE rewrite (must match once, else NOT-APPLIED); the named case must then FAIL: the witness reporting its own failure
    var cp = require('child_process'), os = require('os'), srcL = fs.readFileSync(path.join(ROOT, 'erp', 'sql_lens.js'), 'utf8'), missed = 0, MUTS = [
      ['nostrong', "(!opts.strong || rules.some(function (r) { return r !== 'a'; }))", 'true', 'R3'],
      ['norecall', "if (e.tables.indexOf(t) < 0) return; var rules = [], p = e.params;", "return; var rules = [], p = e.params;", 'R2'],
      ['nohelper', "if (fi >= K || fo >= K) h[k] =", "if (false) h[k] =", 'S1'],
      ['norefuse', "return { ok: false, why: 'only SELECT is re-run, not ' + first.toUpperCase() };", "return { ok: true, kind: 'unchecked' };", 'E2'],
      ['nodialect', "var raw = String(sql), s = stripSql(raw).toLowerCase(), flags = [], m;", "return []; var raw = String(sql), s = stripSql(raw).toLowerCase(), flags = [], m;", 'E3'],
      ['noquiet', "if (L.muted) return orig.apply(this, arguments);", "", 'E4']];
    MUTS.forEach(function (m) { var n = srcL.split(m[1]).length - 1; if (n !== 1) { console.log('§LENS_MUTANT ' + m[0] + ' NOT-APPLIED (matches ' + n + ')'); missed++; return; }
      var f = path.join(os.tmpdir(), 'sql_lens_mut_' + m[0] + '.js'); fs.writeFileSync(f, srcL.replace(m[1], m[2]));
      var r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { LENS_FILE: f }), encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 26 }), hit = new RegExp('case=\\w+ ' + m[3] + ' .* -> FAIL').test(r.stdout || ''), ok = r.status === 1 && hit;
      console.log('§LENS_MUTANT ' + m[0] + ' exit=' + r.status + ' ' + m[3] + '_failed=' + hit + ' verdict=' + (ok ? 'CAUGHT' : 'MISSED')); if (!ok) missed++; });
    console.log('§LENS_MUTANTS_DONE missed=' + missed); if (missed) ALL.failed++;
  }
  Object.keys(CASES).forEach(function (c) { console.log('§LENS-W summary case=' + c + ' judged=' + CASES[c].judged + ' failed=' + CASES[c].failed); });
  console.log('§LENS_WITNESS judged=' + ALL.judged + ' failed=' + ALL.failed + ' VERDICT ' + (ALL.judged === 0 ? 'INCONCLUSIVE' : (ALL.failed ? 'FAIL' : 'PASS'))); process.exit(ALL.judged === 0 ? 2 : (ALL.failed ? 1 : 0));
})().catch(function (e) { process.stderr.write('§LENS_WITNESS CRASH ' + (e && e.stack || (typeof e === 'object' ? JSON.stringify(e) : e)) + '\n'); process.exit(3); });
