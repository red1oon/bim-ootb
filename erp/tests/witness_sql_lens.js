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
//   STATIC X1 sql_lens.js holds no network or model call; X2 every initSqlJs() site of erp/ is on the known list (a new site = a possible NEW instance the factory hook must meet)  -> "a hidden dependency / an unseen sql.js instance"
// Cost is PRINTED, never asserted (PERF BUDGET): §LENS-COST. Command: node erp/tests/witness_sql_lens.js 2>&1 | tee /tmp/lens_logs/step1.log
'use strict';
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..');
if (!process.env.SQLJS) process.env.SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
var SQLJS_PATH = require.resolve(process.env.SQLJS);
var Lens = require(path.join(ROOT, 'erp', 'sql_lens.js')), Bk = require(path.join(ROOT, 'sql', 'doctor', 'books.js')), CH = require(path.join(ROOT, 'sql', 'doctor', 'checks.js'));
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
async function workload(opts) {
  var keepLog = console.log, t0 = performance.now(); try { var B = await Bk.open(), bk = Bk.standardBooks(B); await B.finish(); } finally { console.log = keepLog; }   // books.js silences console.log while it builds (the kernel's own § lines are captured there): put it back
  var src = { kind: 'kernel', name: 'books', query: function (s, p) { return B.k.q(s, p); } }, res = CH.run(src, { asOf: '2026-12-02' });
  var out = { steps: B.steps.length, bdigests: B.digests.map(function (d) { return d.name + ':' + J(d.bdigest); }), findings: J((res.findings || res.ran || []).map(function (f) { return f.id || f.check || f; })), nfind: (res.findings || []).length, ms: Math.round(performance.now() - t0),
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
  var onRun = await frozen(workload); var st = Lens.stats(true), exp = expectedOutermost(), ents = Lens.entries(); Lens.off();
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
  Object.keys(CASES).forEach(function (c) { console.log('§LENS-W summary case=' + c + ' judged=' + CASES[c].judged + ' failed=' + CASES[c].failed); });
  console.log('§LENS_WITNESS judged=' + ALL.judged + ' failed=' + ALL.failed + ' VERDICT ' + (ALL.judged === 0 ? 'INCONCLUSIVE' : (ALL.failed ? 'FAIL' : 'PASS'))); process.exit(ALL.judged === 0 ? 2 : (ALL.failed ? 1 : 0));
})().catch(function (e) { process.stderr.write('§LENS_WITNESS CRASH ' + (e && e.stack || (typeof e === 'object' ? JSON.stringify(e) : e)) + '\n'); process.exit(3); });
