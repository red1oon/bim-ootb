#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the corpus measure of bim-compiler prompts/SQL_LOCAL_EDITOR.md §S4: runs sql/sqlite_edit.js over a PUBLIC SQLite corpus (corpus_sqlite_manifest.json, fetched OUTSIDE git by corpus_sqlite_fetch.js). READ THE LOG.
// COUNTS ONLY: no file is named, no content is printed; files are addressed by index. Every file is opened read-only by the readers; the engine works on in-memory copies; nothing on disk is ever edited.
// For each file: classify (header + schema features), then (if it opens) edit ONE table of it - set text (same length / longer), int, real, blob, NULL, insert a row, delete a row - and judge each accepted edit against the independent
//   readers (sqlite3 CLI, python sqlite3, `cmp -l`): pages changed vs the MINIMUM, integrity_check, foreign_key_check, pragmas, row diff, page-level undo sha256; plus one edit with history ON and a clean copy; plus the same edit with the repo's 3.33 build.
// Usage: node --expose-gc sql/tests/corpus_sqlite_measure.js <corpus folder> <out.json> [--report-only]      Env: SQLJS, SQC_MAX_FILES, SQC_ORACLE_MB (full oracles up to this size, default 4)
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var ROOT = path.join(__dirname, '..'), REPO = path.join(ROOT, '..');
var lib = require('./sqlite_measure_lib.js'), E = require(path.join(ROOT, 'sqlite_edit.js')), P = require(path.join(ROOT, 'sqlite_pages.js')), SH = require(path.join(REPO, 'erp', 'sheet_history.js'));
lib.E = E;
var DIR = process.argv[2], OUT = process.argv[3], REPORT_ONLY = process.argv.indexOf('--report-only') > 0, ORACLE_MB = Number(process.env.SQC_ORACLE_MB || 4), J = JSON.stringify;
if (!DIR || !OUT) { console.error('usage: corpus_sqlite_measure.js <corpus folder> <out.json> [--report-only]'); process.exit(2); }
function say(s) { process.stdout.write(s + '\n'); }
var gc = global.gc || function () {};
function mem() { var m = process.memoryUsage(); return m.heapUsed + m.external; }
function bucket(b) { return b < 64 * 1024 ? '<64KB' : b < 1048576 ? '64KB-1MB' : b < 8 * 1048576 ? '1-8MB' : b < 32 * 1048576 ? '8-32MB' : '32MB+'; }
function jsv(t, safe) {   // a typed value from the python reader -> a JS value for the engine
  if (t.t === 'null') return null; if (t.t === 'integer') { var n = Number(t.v); return Math.abs(n) <= 9007199254740991 ? n : { int: t.v }; } if (t.t === 'real') return { real: t.v }; if (t.t === 'blob') return new Uint8Array(Buffer.from(t.v, 'hex')); return t.v;
}
function keyOf(T) {
  if (!T.withoutRowid && !T.pk.length) return { key: { rowid: T.rowid }, spec: { rowid: T.rowid } };
  var key = {}, vals = [], ok = true; T.pk.forEach(function (c) { var i = T.names.indexOf(c), t = T.row[i]; if (t.t === 'integer' && Math.abs(Number(t.v)) > 9007199254740991) ok = false; if (t.t === 'null') ok = false; var v = jsv(t); key[c] = v; vals.push(t.t === 'integer' ? Number(t.v) : t.t === 'blob' ? new Uint8Array(Buffer.from(t.v, 'hex')) : t.v); });
  if (!ok) return null;
  if (T.withoutRowid) return { key: key, spec: { withoutRowid: true, pk: vals, pkNames: T.pk } };
  return { key: key, spec: { rowid: T.rowid } };
}
function buildEdits(T) {
  var K = keyOf(T); if (!K) return { skip: 'key-unsafe', edits: [] };
  var out = [], seen = {}, colOf = {}; T.cols.forEach(function (c) { colOf[c.name] = c; });
  T.names.forEach(function (n, i) {
    var c = colOf[n], t = T.row[i]; if (c.pk) return; var v = t.v, mk = function (name, value) { return { name: name, op: { op: 'set', table: T.table, key: K.key, col: n, value: value }, spec: K.spec }; };
    if (t.t === 'text' && v.length && !seen.text) { seen.text = 1; var last = v[v.length - 1]; out.push(mk('set-text-same-length', v.slice(0, -1) + (last === 'x' ? 'y' : 'x'))); out.push(mk('set-text-longer', v + '~~')); }
    if (t.t === 'integer' && Math.abs(Number(v)) < 9007199254740000 && !seen.int) { seen.int = 1; out.push(mk('set-int', Number(v) + 1)); }
    if (t.t === 'real' && isFinite(v) && !seen.real) { seen.real = 1; out.push(mk('set-real', { real: v + 0.5 })); }
    if (t.t === 'blob' && v.length && !seen.blob) { seen.blob = 1; var b = Buffer.from(v, 'hex'); b[0] ^= 0xff; out.push(mk('set-blob', new Uint8Array(b))); }
    if (t.t !== 'null' && !c.notnull && !seen.nul) { seen.nul = 1; out.push(mk('set-null', null)); }
  });
  // insert: a copy of the row with a new key
  var row = {}, alias = !T.withoutRowid && T.pk.length === 1 && /^integer$/i.test(colOf[T.pk[0]].type), insertOk = true;
  T.names.forEach(function (n, i) {
    var t = T.row[i], c = colOf[n]; if (c.pk && (alias || !T.pk.length)) return;
    var v = jsv(t); if (c.pk) { if (t.t === 'text') v = t.v + '#new'; else if (t.t === 'integer') v = Number(t.v) + 1000003; else if (t.t === 'real') v = { real: t.v + 0.5 }; else if (t.t === 'blob') v = new Uint8Array(Buffer.from(t.v + '5a', 'hex')); else insertOk = false; }
    row[n] = v;
  });
  if (insertOk) out.push({ name: 'insert', op: { op: 'insert', table: T.table, row: row }, spec: function (res) { var k = res.key; if (T.withoutRowid) return { kind: 'insert', withoutRowid: true, pk: T.pk.map(function (c) { var v = k[c]; return v; }), pkNames: T.pk }; return { kind: 'insert', rowid: res.rowid }; } });
  out.push({ name: 'delete', op: { op: 'delete', table: T.table, key: K.key }, spec: Object.assign({ kind: 'delete' }, K.spec) });
  out.forEach(function (e) { if (typeof e.spec === 'object') e.spec = Object.assign({ kind: e.op.op === 'set' ? 'set' : e.op.op }, e.spec); });
  return { edits: out };
}
var HDR_OK = ['changeCounter', 'versionValidFor', 'sqliteVersion', 'dbPages', 'freelistTrunk', 'freelistCount', 'schemaCookie'];

async function main() {
  var SQL = await (require(process.env.SQLJS || '/home/red1/bim-ootb/tests/node_modules/sql.js'))(), Old = null;
  try { Old = await require(path.join(REPO, 'erp', 'lib', 'sql-wasm-fts5.js'))({ wasmBinary: fs.readFileSync(path.join(REPO, 'erp', 'lib', 'sql-wasm-fts5.wasm')) }); } catch (e) { say('§SQC-NOTE repo build did not load: ' + String(e).slice(0, 80)); }
  say('§SQC-START engineSQLite=' + new SQL.Database().exec('select sqlite_version()')[0].values[0][0] + ' repoBuild=' + (Old ? new Old.Database().exec('select sqlite_version()')[0].values[0][0] : 'none') + ' systemSQLite=' + lib.cli(':memory:', 'select sqlite_version()').out + ' oracleFullUpToMB=' + ORACLE_MB);
  var recs;
  if (REPORT_ONLY) recs = JSON.parse(fs.readFileSync(OUT, 'utf8')); else {
    recs = []; var files = fs.readdirSync(DIR).filter(function (f) { return /^\d+\.db$/.test(f); }).sort(function (a, b) { return parseInt(a) - parseInt(b); }), max = Number(process.env.SQC_MAX_FILES || 1e9), only = process.env.SQC_ONLY ? process.env.SQC_ONLY.split(',').map(Number) : null; if (only) files = files.filter(function (f) { return only.indexOf(parseInt(f)) >= 0; });
    if (process.env.SQC_SHARD) { var sh = process.env.SQC_SHARD.split('/').map(Number); files = files.filter(function (f) { return parseInt(f) % sh[1] === sh[0]; }); }   // shards write their own json; merge them with `node -e` and --report-only
    for (var fi = 0; fi < files.length && fi < max; fi++) {
      var t0 = Date.now(), rec; try { rec = await oneFile(SQL, Old, path.join(DIR, files[fi]), parseInt(files[fi])); } catch (e) { rec = { i: parseInt(files[fi]), outcome: 'crashed', crash: String(e && e.stack || e).slice(0, 300) }; }
      rec.ms = Date.now() - t0; recs.push(rec); if (fi % 10 === 0) say('§SQC-PROGRESS ' + (fi + 1) + '/' + files.length + ' lastOutcome=' + rec.outcome + (rec.refusal ? ':' + rec.refusal : ''));
    }
    fs.writeFileSync(OUT, J(recs));
  }
  summarize(recs);
}

async function oneFile(SQL, Old, file, idx) {
  var bytes = fs.readFileSync(file), rec = { i: idx, bytes: bytes.length, bucket: bucket(bytes.length) }, pre = E.preflight(bytes, {});
  if (!pre.ok) { rec.outcome = 'refused'; rec.refusal = pre.reason; rec.header = P.header(bytes).ok ? undefined : 1; return rec; }
  var h = pre.header; rec.pageSize = h.pageSize; rec.encoding = h.textEncoding; rec.wal = h.wal; rec.autoVacuum = h.autoVacuum; rec.features = pre.features; rec.userVersion = h.userVersion !== 0; rec.appId = h.applicationId !== 0; rec.freelist = h.freelistCount > 0; rec.pages = h.pages;
  rec.blobCols = pre.schema.some(function (r) { return r.type === 'table' && /\bblob\b/i.test(r.sql || ''); });
  var fa = lib.tmp(bytes), mb = bytes.length / 1048576;
  // reader vs SQLite's own page inventory (dbstat) and table_list
  try {
    var m = P.map(P.Doc(bytes)), rows = lib.cli(fa, 'select pageno, name, pagetype from dbstat', 300000).out.split('\n').filter(Boolean), bad = 0;
    rows.forEach(function (l) { var x = l.split('|'), e = m.pages[Number(x[0])]; if (!e) { bad++; return; } var kk = /interior/.test(e.kind) ? 'internal' : /^btree-leaf/.test(e.kind) ? 'leaf' : e.kind; if (e.owner !== x[1] || kk !== x[2]) bad++; });
    rec.pagemap = { rows: rows.length, bad: bad, unknown: m.unknown.length, freelistOk: (m.counts['freelist-trunk'] || 0) + (m.counts['freelist-leaf'] || 0) === Number(lib.cli(fa, 'pragma freelist_count').out) };
    var tl = lib.py(['tablelist', fa]); if (Array.isArray(tl)) rec.classifyAgree = pre.features.strict === tl.filter(function (r) { return r[5] === 1; }).length && pre.features.withoutRowid === tl.filter(function (r) { return r[4] === 1; }).length && pre.features.virtual === tl.filter(function (r) { return r[2] === 'virtual'; }).length && pre.features.shadow === tl.filter(function (r) { return r[2] === 'shadow'; }).length;
    rec.integrityOrig = lib.cli(fa, 'pragma integrity_check', 300000).out.split('\n')[0];
  } catch (e) { rec.oracleError = String(e).slice(0, 120); }
  var T = null; try { T = lib.py(['target', fa], 200000); } catch (e) { rec.oracleError = String(e).slice(0, 120); }
  if (!T) { rec.outcome = 'no-editable-table'; return rec; }
  rec.target = { cols: T.names.length, withoutRowid: T.withoutRowid, rows: T.count };
  var plan = buildEdits(T); if (plan.skip) { rec.outcome = 'no-editable-table'; rec.skip = plan.skip; return rec; }
  var full = mb <= ORACLE_MB, edits = [], firstDone = false;
  for (var i = 0; i < plan.edits.length; i++) {
    var pe = plan.edits[i], noOr = !full && firstDone, R;
    try { R = await lib.measure(SQL, bytes, [pe.op], { spec: pe.spec, allowOtherTrees: (pre.features.triggers || pre.features.foreignKeys || pre.features.autoincrement) ? 'file-rule' : '', noOracles: noOr }); } catch (e) { edits.push({ name: pe.name, crash: String(e && e.stack || e).slice(0, 200) }); continue; }
    var ed = { name: pe.name, ok: R.ok, refused: R.refused, detail: R.detail, openMs: R.openMs, editMs: R.editMs, callerUnchanged: R.callerUnchanged };
    if (R.ok) {
      firstDone = true; ed.changed = R.changed.length + R.added.length; ed.required = (R.required || []).length; ed.requiredChanged = R.requiredChanged; ed.missing = (R.missing || []).length; ed.extra = R.extra; ed.unexplained = (R.unexplained || []).length; ed.headerFields = R.headerFields; ed.headerNamedOnly = R.headerFields.every(function (f) { return HDR_OK.indexOf(f) >= 0; });
      ed.page1Body = R.page1BodyChanged; if (ed.unexplained || ed.missing) ed.dbg = { changed: R.changed, added: R.added, required: R.required, unexplainedPages: R.unexplained, kinds: (R.unexplained || []).map(function (p) { var m = R.S && 0; return p; }) }; ed.undoSha = R.pageUndoSha; ed.undoBytes = R.undoBytes; ed.notes = R.notes && R.notes.length ? R.notes : undefined;
      if (!noOr && R.oracleError) { ed.oracleError = R.oracleError; ed.cmpAgrees = R.cmpAgrees; }
      else if (!noOr) {
        ed.cmpAgrees = R.cmpAgrees; ed.cliIntegrity = R.cliIntegrity; ed.pyIntegrity = (R.pyIntegrity || [])[0]; ed.fkSame = R.fkSame; ed.fkNew = R.fkNew; ed.pragmasSame = R.uvSame && R.encodingSame && R.pageSizeSame && R.journalSame;
        var rd = R.rowsdiff || {}, other = Object.keys(rd).filter(function (k) { return k !== T.table && k !== 'sqlite_sequence' && !rd[k].unreadable; }); ed.unreadableTables = Object.keys(rd).filter(function (k) { return rd[k].unreadable; }).length; ed.oracleError = R.oracleError; var me = rd[T.table], want = pe.op.op === 'set' ? [1, 1] : pe.op.op === 'insert' ? [0, 1] : [1, 0];
        ed.rowsUnreadable = !!(me && me.unreadable); ed.rowsOk = ed.rowsUnreadable ? undefined : me ? (me.nOnlyA === want[0] && me.nOnlyB === want[1]) || (pe.op.op === 'delete' && me.nOnlyA >= 1) : false; ed.otherTablesChanged = other.length;
        ed.otherExplained = !!(pre.features.triggers || pre.features.foreignKeys || pre.features.autoincrement);
      }
    }
    edits.push(ed);
  }
  rec.edits = edits; rec.outcome = edits.some(function (e) { return e.ok; }) ? 'edited' : (edits.every(function (e) { return e.crash; }) && edits.length ? 'crashed' : 'refused-all'); if (rec.outcome === 'refused-all') rec.refusal = (edits[0] || {}).refused;
  // budget: heap + time of open and one edit (files >= 0.5 MB), sampled after a forced GC
  if (mb >= 0.5 && plan.edits[0]) {
    gc(); var base = mem(), t0 = Date.now(), S = await E.open(SQL, bytes, {}), openMs = Date.now() - t0; if (S.db) { var pk1 = mem(), t1 = Date.now(), r = await E.edit(S, [plan.edits[0].op]), editMs = Date.now() - t1, pk2 = mem(); rec.budget = { mb: mb, openMs: openMs, editMs: editMs, peakMBperMB: (Math.max(pk1, pk2) - base) / 1048576 / mb }; E.close(S); } gc();
  }
  // history on (one set edit) + verify by the CLI-read lines + clean copy
  var setEdit = plan.edits.filter(function (e) { return e.op.op === 'set'; })[0];
  if (setEdit && rec.outcome === 'edited' && mb <= 20) {
    var H = await lib.measure(SQL, bytes, [setEdit.op], { history: true, actor: 'corpus', at: '2026-12-02T00:00:00.000Z', spec: setEdit.spec, noOracles: true, allowOtherTrees: 'history' });
    if (H.ok) {
      var fe = lib.tmp(H.edited), lines = lib.cli(fe, 'select line from _door_history order by seq').out.split('\n').filter(Boolean), v = lines.length ? await SH.verify(lines) : { ok: false };
      rec.history = { ok: !!H.entry, verifies: v.ok, changed: H.changed.length, added: H.added.length, headerFields: H.headerFields, lineBytes: lines[0] ? lines[0].length : 0, schemaCookie: H.headerFields.indexOf('schemaCookie') >= 0, page1Body: H.page1BodyChanged, bytesAdded: H.bytes - bytes.length, unexplained: (H.unexplained || []).length };
      var S2 = H.S, cc = await E.cleanCopy(S2); var fc = cc.ok ? lib.tmp(cc.bytes) : null;
      if (!cc.ok) rec.clean = { refused: cc.reason }; else { var rid0 = null, rid1 = null; try { rid0 = lib.py(['rowids', fe]); rid1 = lib.py(['rowids', fc]); } catch (e) { /* too slow / unreadable */ }
      var ridDiff = 0; if (rid0 && rid1) Object.keys(rid0).forEach(function (t) { if (rid1[t] && J(rid0[t]) !== J(rid1[t])) ridDiff++; });
      rec.clean = { noHistoryTable: lib.cli(fc, "select count(*) from sqlite_schema where name='_door_history'").out === '0', integrity: lib.cli(fc, 'pragma integrity_check', 300000).out.split('\n')[0], bytes: cc.bytes.length, bytesBefore: H.bytes, rowidChangedTables: rid0 && rid1 ? ridDiff : null };
      try { var a = lib.py(['check', fe]), b = lib.py(['check', fc]); rec.clean.pragmasKept = a.user_version === b.user_version && a.application_id === b.application_id && a.page_size === b.page_size; } catch (e) { /* ignore */ }
      }
      E.close(S2);
    } else rec.history = { ok: false, refused: H.refused };
  }
  // the same set edit with the repo's shipped build (SQLite 3.33)
  if (Old && setEdit && mb <= 20) {
    var O = await lib.measure(Old, bytes, [setEdit.op], { noOracles: true }), N = rec.edits.filter(function (e) { return e.name === setEdit.name; })[0];
    rec.oldBuild = { ok: !!O.ok, refused: O.refused, samePages: O.ok && N && N.ok ? O.changed.length + O.added.length === N.changed : null };
  }
  return rec;
}

function pct(a, b) { return b ? (100 * a / b).toFixed(1) : '0.0'; }
function q(a, p) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
function summarize(recs) {
  var n = recs.length, by = {}, ref = {}, edited = recs.filter(function (r) { return r.outcome === 'edited'; }), crashed = recs.filter(function (r) { return r.outcome === 'crashed'; });
  recs.forEach(function (r) { by[r.outcome] = (by[r.outcome] || 0) + 1; if (r.refusal) ref[r.refusal] = (ref[r.refusal] || 0) + 1; });
  say('§SQC-COUNTS files=' + n + ' outcomes=' + J(by) + ' refusedByReason=' + J(ref) + ' crashes=' + crashed.length);
  var sizes = {}; recs.forEach(function (r) { sizes[r.bucket] = (sizes[r.bucket] || 0) + 1; }); say('§SQC-SIZES ' + J(sizes) + ' p50KB=' + Math.round(q(recs.map(function (r) { return r.bytes; }), 0.5) / 1024) + ' p90KB=' + Math.round(q(recs.map(function (r) { return r.bytes; }), 0.9) / 1024) + ' maxMB=' + (Math.max.apply(null, recs.map(function (r) { return r.bytes || 0; })) / 1048576).toFixed(1));
  var op = recs.filter(function (r) { return r.features; }), cnt = function (f) { return op.filter(f).length; };
  var props = { pageSize: {}, encoding: {}, autoVacuum: {} }; op.forEach(function (r) { props.pageSize[r.pageSize] = (props.pageSize[r.pageSize] || 0) + 1; props.encoding[r.encoding] = (props.encoding[r.encoding] || 0) + 1; props.autoVacuum[r.autoVacuum] = (props.autoVacuum[r.autoVacuum] || 0) + 1; });
  say('§SQC-PROPS readable=' + op.length + ' pageSize=' + J(props.pageSize) + ' encoding(1=utf8,2=utf16le,3=utf16be)=' + J(props.encoding) + ' autoVacuum=' + J(props.autoVacuum) + ' walFlag=' + cnt(function (r) { return r.wal; }) + ' userVersionSet=' + cnt(function (r) { return r.userVersion; }) + ' applicationIdSet=' + cnt(function (r) { return r.appId; }) + ' withFreelist=' + cnt(function (r) { return r.freelist; }));
  var F = [['WITHOUT ROWID', function (r) { return r.features.withoutRowid > 0; }], ['STRICT', function (r) { return r.features.strict > 0; }], ['virtual table (any module)', function (r) { return r.features.virtual > 0; }], ['FTS (fts3/4/5)', function (r) { return r.features.virtualModules.some(function (m) { return /^fts/.test(m); }); }], ['rtree', function (r) { return r.features.virtualModules.some(function (m) { return /rtree/.test(m); }); }],
    ['triggers', function (r) { return r.features.triggers > 0; }], ['views', function (r) { return r.features.views > 0; }], ['foreign keys declared', function (r) { return r.features.foreignKeys > 0; }], ['generated columns', function (r) { return r.features.generated > 0; }], ['AUTOINCREMENT', function (r) { return r.features.autoincrement > 0; }],
    ['partial index', function (r) { return r.features.partialIndexes > 0; }], ['expression index', function (r) { return r.features.exprIndexes > 0; }], ['UNIQUE index', function (r) { return r.features.uniqueIndexes > 0; }], ['BLOB column declared', function (r) { return r.blobCols; }], ['WAL flag', function (r) { return r.wal; }], ['non-UTF-8 text', function (r) { return r.encoding !== 1; }], ['auto_vacuum on', function (r) { return r.autoVacuum !== 'none'; }], ['free pages (freelist)', function (r) { return r.freelist; }]];
  F.forEach(function (f) { var has = op.filter(f[1]), ed = has.filter(function (r) { return r.outcome === 'edited'; }); say('§SQC-FEATURE ' + f[0] + ' files=' + has.length + ' (' + pct(has.length, op.length) + '% of readable) editedOK=' + ed.length + ' refusedOrNoTarget=' + (has.length - ed.length)); });
  var acc = []; edited.forEach(function (r) { r.edits.forEach(function (e) { if (e.ok) acc.push({ r: r, e: e }); }); });
  var byKind = {}; recs.forEach(function (r) { (r.edits || []).forEach(function (e) { var k = byKind[e.name] = byKind[e.name] || { tried: 0, ok: 0, refused: {}, crash: 0 }; k.tried++; if (e.ok) k.ok++; else if (e.crash) k.crash++; else k.refused[e.refused] = (k.refused[e.refused] || 0) + 1; }); });
  say('§SQC-EDITS accepted=' + acc.length + ' byKind=' + J(byKind));
  var viol = acc.filter(function (x) { var e = x.e; return e.missing > 0 || e.unexplained > 0 || !e.headerNamedOnly || e.page1Body || !e.undoSha || e.callerUnchanged === false || e.cmpAgrees === false || (e.cliIntegrity !== undefined && (e.cliIntegrity !== 'ok' && x.r.integrityOrig === 'ok')) || e.fkNew > 0 || e.pragmasSame === false || (e.rowsOk === false) || (e.otherTablesChanged > 0 && !e.otherExplained); });
  var atMin = acc.filter(function (x) { var ex = x.e.extra || {}, k = Object.keys(ex).filter(function (c) { return c !== 'page1'; }); return k.length === 0; }), withExtra = acc.length - atMin.length, cat = {};
  acc.forEach(function (x) { Object.keys(x.e.extra || {}).forEach(function (c) { cat[c.replace(/^other-tree:.*/, 'other-tree')] = (cat[c.replace(/^other-tree:.*/, 'other-tree')] || 0) + 1; }); });
  say('§SQC-PAGES accepted=' + acc.length + ' atMinimum(required pages + page 1 only)=' + atMin.length + ' (' + pct(atMin.length, acc.length) + '%) withExplainedExtraPages=' + withExtra + ' unexplained=' + acc.filter(function (x) { return x.e.unexplained > 0; }).length + ' missingRequired=' + acc.filter(function (x) { return x.e.missing > 0; }).length + ' extraByCategory(edits carrying it)=' + J(cat));
  var ch = acc.map(function (x) { return x.e.changed; }); say('§SQC-PAGES-CHANGED p50=' + q(ch, 0.5) + ' p90=' + q(ch, 0.9) + ' p99=' + q(ch, 0.99) + ' max=' + Math.max.apply(null, ch) + ' (pages changed per accepted edit, page 1 included; the file has median ' + q(op.map(function (r) { return r.pages; }), 0.5) + ' pages)');
  var hdr = {}; acc.forEach(function (x) { (x.e.headerFields || []).forEach(function (f) { hdr[f] = (hdr[f] || 0) + 1; }); }); say('§SQC-HEADER-FIELDS (edits where the field changed, of ' + acc.length + ') ' + J(hdr) + ' page1BodyChanged=' + acc.filter(function (x) { return x.e.page1Body; }).length);
  var orc = acc.filter(function (x) { return x.e.cliIntegrity !== undefined; }), unreadable = recs.filter(function (r) { return (r.edits || []).some(function (e) { return e.oracleError; }); }).length;
  say('§SQC-ORACLES filesTheSystemSQLiteCannotRead(oracle blind, page-level checks only)=' + unreadable + ' editsJudged=' + orc.length + ' cliIntegrityOk=' + orc.filter(function (x) { return x.e.cliIntegrity === 'ok'; }).length + ' pyIntegrityOk=' + orc.filter(function (x) { return x.e.pyIntegrity === 'ok'; }).length + ' bothAgree=' + orc.filter(function (x) { return x.e.cliIntegrity === x.e.pyIntegrity; }).length + ' originalNotOk(files)=' + recs.filter(function (r) { return r.integrityOrig && r.integrityOrig !== 'ok'; }).length + ' fkNoNewViolation=' + orc.filter(function (x) { return !x.e.fkNew; }).length + ' fkResultIdentical=' + orc.filter(function (x) { return x.e.fkSame; }).length + ' targetTableUnreadableByPython=' + orc.filter(function (x) { return x.e.rowsUnreadable; }).length + ' pragmasSame=' + orc.filter(function (x) { return x.e.pragmasSame; }).length + ' cmpAgreesWithReader=' + orc.filter(function (x) { return x.e.cmpAgrees; }).length + ' rowDiffExact=' + orc.filter(function (x) { return x.e.rowsOk; }).length + ' otherTablesChanged=' + orc.filter(function (x) { return x.e.otherTablesChanged > 0; }).length + ' (explained by trigger/FK/AUTOINCREMENT: ' + orc.filter(function (x) { return x.e.otherTablesChanged > 0 && x.e.otherExplained; }).length + ')');
  say('§SQC-UNDO pageUndoSha256Equal=' + acc.filter(function (x) { return x.e.undoSha; }).length + ' of ' + acc.length + ' callerBufferUntouched=' + acc.filter(function (x) { return x.e.callerUnchanged !== false; }).length + ' undoBytes p50=' + q(acc.map(function (x) { return x.e.undoBytes; }), 0.5) + ' max=' + Math.max.apply(null, acc.map(function (x) { return x.e.undoBytes; })));
  var pm = recs.filter(function (r) { return r.pagemap; }); say('§SQC-PAGEMAP-ORACLE files=' + pm.length + ' dbstatRowsAllMatch=' + pm.filter(function (r) { return r.pagemap.bad === 0 && r.pagemap.rows > 0; }).length + ' freelistCountMatches=' + pm.filter(function (r) { return r.pagemap.freelistOk; }).length + ' noUnclassifiedPage=' + pm.filter(function (r) { return r.pagemap.unknown === 0; }).length + ' classifyAgreesWithTableList=' + recs.filter(function (r) { return r.classifyAgree === true; }).length + ' of ' + recs.filter(function (r) { return r.classifyAgree !== undefined; }).length);
  var rf = {}; recs.forEach(function (r) { (r.edits || []).forEach(function (e) { if (!e.ok && e.refused) rf[e.refused] = (rf[e.refused] || 0) + 1; }); }); say('§SQC-EDIT-REFUSALS (edit attempts) ' + J(rf));
  var bs = recs.filter(function (r) { return r.budget; }), bs4 = bs.filter(function (r) { return r.budget.mb >= 4; }), om = bs.map(function (r) { return r.budget.openMs / r.budget.mb; }), em = bs.map(function (r) { return r.budget.editMs / r.budget.mb; }), hm = bs4.map(function (r) { return r.budget.peakMBperMB; });
  say('§SQC-BUDGET files>=0.5MB=' + bs.length + ' openMsPerMB p50=' + (q(om, 0.5) || 0).toFixed(1) + ' p95=' + (q(om, 0.95) || 0).toFixed(1) + ' max=' + (Math.max.apply(null, om.concat([0]))).toFixed(1) + ' editMsPerMB p50=' + (q(em, 0.5) || 0).toFixed(1) + ' p95=' + (q(em, 0.95) || 0).toFixed(1) + ' max=' + (Math.max.apply(null, em.concat([0]))).toFixed(1) + ' (heap over the ' + bs4.length + ' files >= 4 MB, after a forced GC) peakHeapMBperFileMB p50=' + (q(hm, 0.5) || 0).toFixed(2) + ' p95=' + (q(hm, 0.95) || 0).toFixed(2) + ' max=' + (Math.max.apply(null, hm.concat([0]))).toFixed(2));
  var ems = []; acc.forEach(function (x) { if (x.e.editMs !== undefined) ems.push(x.e.editMs); }); say('§SQC-EDIT-MS p50=' + q(ems, 0.5) + ' p95=' + q(ems, 0.95) + ' max=' + Math.max.apply(null, ems.concat([0])));
  var hs = recs.filter(function (r) { return r.history; }), hok = hs.filter(function (r) { return r.history.ok; });
  say('§SQC-HISTORY files=' + hs.length + ' recorded=' + hok.length + ' chainVerifiesByCLIReadLines=' + hok.filter(function (r) { return r.history.verifies; }).length + ' firstEditPagesChanged p50=' + q(hok.map(function (r) { return r.history.changed; }), 0.5) + ' max=' + Math.max.apply(null, hok.map(function (r) { return r.history.changed; }).concat([0])) + ' pagesAdded p50=' + q(hok.map(function (r) { return r.history.added; }), 0.5) + ' max=' + Math.max.apply(null, hok.map(function (r) { return r.history.added; }).concat([0])) + ' schemaCookieMoved=' + hok.filter(function (r) { return r.history.schemaCookie; }).length + ' page1BodyChanged=' + hok.filter(function (r) { return r.history.page1Body; }).length + ' fileGrewBytes p50=' + q(hok.map(function (r) { return r.history.bytesAdded; }), 0.5) + ' max=' + Math.max.apply(null, hok.map(function (r) { return r.history.bytesAdded; }).concat([0])) + ' lineBytes(1 cell) p50=' + q(hok.map(function (r) { return r.history.lineBytes; }), 0.5) + ' unexplainedPages=' + hok.filter(function (r) { return r.history.unexplained > 0; }).length + ' refused=' + hs.filter(function (r) { return !r.history.ok; }).length);
  var cs = recs.filter(function (r) { return r.clean && !r.clean.refused; }), csRef = recs.filter(function (r) { return r.clean && r.clean.refused; });
  say('§SQC-CLEANCOPY files=' + (cs.length + csRef.length) + ' cleanCopyMade=' + cs.length + ' refused=' + J(csRef.map(function (r) { return r.clean.refused; })) + ' noHistoryTable=' + cs.filter(function (r) { return r.clean.noHistoryTable; }).length + ' integrityOk=' + cs.filter(function (r) { return r.clean.integrity === 'ok'; }).length + ' pragmasKept=' + cs.filter(function (r) { return r.clean.pragmasKept; }).length + ' rowidsRenumberedInSomeTable(files)=' + cs.filter(function (r) { return r.clean.rowidChangedTables > 0; }).length + ' vacuumSizeRatio p50=' + (q(cs.map(function (r) { return r.clean.bytes / r.clean.bytesBefore; }), 0.5) || 0).toFixed(2));
  var ob = recs.filter(function (r) { return r.oldBuild; }); var oref = {}; ob.forEach(function (r) { if (!r.oldBuild.ok) oref[r.oldBuild.refused] = (oref[r.oldBuild.refused] || 0) + 1; });
  say('§SQC-REPO-BUILD(3.33) files=' + ob.length + ' sameSetEditOk=' + ob.filter(function (r) { return r.oldBuild.ok; }).length + ' refused=' + J(oref) + ' samePageCountAsStock=' + ob.filter(function (r) { return r.oldBuild.samePages; }).length + ' of ' + ob.filter(function (r) { return r.oldBuild.samePages !== null; }).length);
  var edOK = edited.length, bound = recs.filter(function (r) { return r.refusal === 'too-large'; }).length, readable = op.length;
  say('§SQC-HANDLED handled(edited or refused-by-name)=' + (recs.length - crashed.length - recs.filter(function (r) { return r.outcome === 'no-editable-table'; }).length) + ' of ' + recs.length + ' editedOK=' + edOK + ' (' + pct(edOK, recs.length) + '% of all files, ' + pct(edOK, readable) + '% of readable SQLite files) noEditableTable=' + recs.filter(function (r) { return r.outcome === 'no-editable-table'; }).length + ' tooLarge=' + bound);
  say('§SQC-VERDICT ' + (n === 0 ? 'INCONCLUSIVE' : crashed.length || viol.length ? 'FAIL' : 'PASS') + ' files=' + n + ' editedOK=' + edOK + ' acceptedEdits=' + acc.length + ' violations=' + viol.length + ' crashes=' + crashed.length + ' oracleDisagreements=' + orc.filter(function (x) { return x.e.cliIntegrity !== x.e.pyIntegrity; }).length);
  if (viol.length) viol.slice(0, 15).forEach(function (x) { var e = x.e; say('§SQC-VIOLATION file#=' + x.r.i + ' edit=' + e.name + ' missing=' + e.missing + ' unexplained=' + e.unexplained + ' headerNamedOnly=' + e.headerNamedOnly + ' page1Body=' + e.page1Body + ' undoSha=' + e.undoSha + ' cmpAgrees=' + e.cmpAgrees + ' cliIntegrity=' + e.cliIntegrity + ' fkSame=' + e.fkSame + ' rowsOk=' + e.rowsOk + ' otherTables=' + e.otherTablesChanged + ' extra=' + J(e.extra) + ' dbg=' + J(e.dbg)); });
  if (crashed.length) crashed.slice(0, 8).forEach(function (r) { say('§SQC-CRASH file#=' + r.i + ' ' + r.crash); });
}
main().catch(function (e) { say('§SQC-FATAL ' + (e && e.stack || e)); process.exit(2); });
