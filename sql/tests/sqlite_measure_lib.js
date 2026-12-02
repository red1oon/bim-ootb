// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// sqlite_measure_lib.js - ONE routine that edits a file with sql/sqlite_edit.js and MEASURES the result against independent readers; used by the witness (made fixtures) and by the corpus measure (public files), so
//   both judge the same claims the same way. bim-compiler prompts/SQL_LOCAL_EDITOR.md §S2. Independent readers: the sqlite3 command line (system SQLite), python3 sqlite3 (`sqlite_oracle.py`, `python -I`, empty cwd),
//   `cmp -l` (the byte-level changed-page set). Both SQLite front-ends are the SAME system library version, which is not the WASM build under test (stock sql.js 1.14.1 = SQLite 3.49.1; the repo build = 3.33.0).
'use strict';
var fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var E = require('../sqlite_edit.js'), P = require('../sqlite_pages.js'), M = require('../sqlite_min.js');
var EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'sqm_empty_')), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sqm_'));
var seq = 0;
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
function tmp(bytes, ext) { var f = path.join(TMP, 'f' + (++seq) + (ext || '.db')); fs.writeFileSync(f, bytes); return f; }
function py(args, timeout) { var o = cp.spawnSync('python3', ['-I', path.join(__dirname, 'sqlite_oracle.py')].concat(args), { cwd: EMPTY, encoding: 'utf8', maxBuffer: 1 << 28, timeout: timeout || 120000 }); if (o.status !== 0) throw new Error('python oracle ' + args[0] + ' failed: ' + String(o.stderr).slice(-200)); return JSON.parse(o.stdout); }
function cli(file, sql, timeout) { var o = cp.spawnSync('sqlite3', ['-readonly', file, sql], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: timeout || 120000 }); return { status: o.status, out: String(o.stdout || '').trim(), err: String(o.stderr || '').trim() }; }
function cliw(file, sql) { var o = cp.spawnSync('sqlite3', [file, sql], { encoding: 'utf8', timeout: 120000 }); return { status: o.status, out: String(o.stdout || '').trim(), err: String(o.stderr || '').trim() }; }   // writes: only ever on a temp copy
function cmpPages(fa, fb, ps) {   // the changed-page set by `cmp -l` (not our reader): pages present in both whose bytes differ
  var o = cp.spawnSync('cmp', ['-l', fa, fb], { encoding: 'latin1', maxBuffer: 1 << 29, timeout: 120000 }), pages = {}, lines = String(o.stdout || '').split('\n');
  for (var i = 0; i < lines.length; i++) { var m = /^\s*(\d+)\s/.exec(lines[i]); if (m) pages[Math.ceil(Number(m[1]) / ps)] = 1; }
  return Object.keys(pages).map(Number).sort(function (x, y) { return x - y; });
}
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// measure(SQL, bytes, ops, opts) -> a report; ops = [one edit op] (the first op's table decides the minimum). opts: {engine opts, noOracles, history, actor, at, spec}
//   spec (for the minimum): { kind, rowid | pk, withoutRowid } - the caller says WHICH row (read from the old file by the caller)
async function measure(SQL, bytes, ops, opts) {
  opts = opts || {}; var R = { ok: false }, orig = new Uint8Array(bytes), shaBefore = sha(bytes);
  var t0 = Date.now(), S = await lib.E.open(SQL, bytes, Object.assign({}, opts.engine || {}, { history: opts.history }));
  R.openMs = Date.now() - t0; if (!S.db) { R.refused = S.reason; R.sentence = S.sentence; R.unchangedCaller = sha(bytes) === shaBefore; return R; }
  var t1 = Date.now(), r = await lib.E.edit(S, ops, { actor: opts.actor, at: opts.at, history: opts.history }); R.editMs = Date.now() - t1;
  R.callerUnchanged = sha(bytes) === shaBefore;
  if (!r.ok) { R.refused = r.reason; R.detail = String(r.detail || '').slice(0, 120); R.unchangedBytes = r.unchangedBytes; lib.E.close(S); return R; }
  R.ok = true; var edited = r.bytes; R.bytes = edited.length; R.changed = r.pages.changed; R.added = r.pages.added; R.removed = r.pages.removed; R.headerFields = r.pages.header.fields; R.page1BodyChanged = r.pages.page1BodyChanged;
  R.undoBytes = r.undoBytes; R.entry = r.entry; R.S = S; R.edited = edited; R.results = r.results;
  var spec = typeof opts.spec === 'function' ? opts.spec(r.results[0]) : opts.spec;
  if (spec) {
    var rq = M.required(orig, edited, Object.assign({ table: ops[0].table }, spec)); if (rq.error) { R.minError = rq.error; R.required = []; R.notes = [rq.error]; } else { R.required = rq.required; R.notes = rq.notes; }
    var ex = rq.error ? { required: 0, missing: [], extra: {}, unexplained: [] } : M.explain(orig, edited, r.pages.changed.concat(r.pages.added), rq, { allowOtherTrees: opts.allowOtherTrees }); R.requiredChanged = ex.required; R.missing = ex.missing; R.extra = ex.extra; R.unexplained = ex.unexplained;
  }
  var u = S.undo[S.undo.length - 1]; R.pageUndoSha = sha(lib.E.applyUndo(edited, u)) === shaBefore;
  if (!opts.noOracles) {
    var fa = tmp(orig), fb = tmp(edited), ps = P.header(orig).pageSize;
    R.cmpChanged = cmpPages(fa, fb, ps); R.cmpAgrees = same(R.cmpChanged, r.pages.changed);
    var ca = cli(fa, 'pragma integrity_check'), cb = cli(fb, 'pragma integrity_check'); R.cliIntegrityBefore = ca.out; R.cliIntegrity = cb.out;
    var pa = py(['check', fa]), pb = py(['check', fb]); if (pa.error || pb.error) { R.oracleError = pa.error || pb.error; R.rowsdiff = {}; R.fkSame = true; R.uvSame = true; R.encodingSame = true; R.pageSizeSame = true; R.journalSame = true; R.pyIntegrity = ['unreadable by the system SQLite']; fs.unlinkSync(fa); fs.unlinkSync(fb); return R; }
    R.pyIntegrityBefore = pa.integrity; R.pyIntegrity = pb.integrity;
    R.fkSame = same(pa.fk, pb.fk); R.fkNew = pb.fk.filter(function (x) { return !pa.fk.some(function (y) { return same(x, y); }); }).length; R.fkBefore = pa.fk.length; R.uvSame = pa.user_version === pb.user_version && pa.application_id === pb.application_id; R.encodingSame = pa.encoding === pb.encoding; R.pageSizeSame = pa.page_size === pb.page_size; R.journalSame = pa.journal_mode === pb.journal_mode;
    R.rowsdiff = py(['rowsdiff', fa, fb]); fs.unlinkSync(fa); fs.unlinkSync(fb);
  }
  return R;
}

var lib = module.exports = { E: E, measure: measure, py: py, cli: cli, cliw: cliw, sha: sha, tmp: tmp, cmpPages: cmpPages, same: same, TMP: TMP, EMPTY: EMPTY };
