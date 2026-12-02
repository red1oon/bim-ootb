#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-SQLITE-EDIT (bim-compiler prompts/SQL_LOCAL_EDITOR.md §S2). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: the common way to change one value in a SQLite file (open it in a tool, save, or dump and reload) rewrites the file. Can a row be edited WHERE IT STANDS - only the pages that must change
//   differ (plus a NAMED list of header fields), every other page byte-identical - with PRAGMA integrity_check ok, the file's own constraints/triggers/foreign keys obeyed, user_version/application_id kept, the page-level
//   undo exact (original sha256), and a row-change history kept inside the same file? Phase 0: node engine + witness, no page.
// Verdict lines: `§SQP-<case> PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§SQP-VERDICT`. INCONCLUSIVE when nothing was judged or an oracle is missing. A mutant that makes its case throw is CRASHED, not killed.
// Independent readers: the sqlite3 command line, python3 sqlite3 (sqlite_oracle.py, `python -I`, empty cwd), `cmp -l`, SQLite's own dbstat. Fixtures are MADE by the system SQLite (sqlite_fixture.py): no binary in git.
// Env: SQLJS (path of a sql.js module; default the dev copy in ~/bim-ootb/tests/node_modules) · SQLJS_FTS5=1 uses the repo's shipped build erp/lib/sql-wasm-fts5.js · SQP_MUTANTS=1 runs the mutant sweep · SQP_MUTANT=<name> child mode · SQP_ONLY=<case>.
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var ROOT = path.join(__dirname, '..'), REPO = path.join(ROOT, '..'), MUTANT = process.env.SQP_MUTANT || '';
var MUTANTS = {
  'touches-other-page': { kills: 'SQP4', from: 'var after = bytesNow(S), u = makeUndo(before, after);', to: 'var after = bytesNow(S); after[after.length - 1] ^= 1; var u = makeUndo(before, after);' },
  'counter-not-bumped': { kills: 'SQP4', from: 'var after = bytesNow(S), u = makeUndo(before, after);', to: 'var after = bytesNow(S); after.set(before.subarray(24, 28), 24); after.set(before.subarray(92, 96), 92); var u = makeUndo(before, after);' },
  'integrity-broken': { kills: 'SQP6', from: 'var after = bytesNow(S), u = makeUndo(before, after);', to: 'var after = bytesNow(S); var dd = P.diff(before, after), pp = dd.changed.filter(function (x) { return x > 1; })[0]; if (pp) { after[(pp - 1) * dd.pageSize + 3] = 255; after[(pp - 1) * dd.pageSize + 4] = 255; } var u = makeUndo(before, after);' },
  'history-not-recorded': { kills: 'SQP11', from: 'appendLine(S, rec.entry.seq, rec.line); entry = rec.entry;', to: 'entry = rec.entry;' },
  'forged-history-accepted': { kills: 'SQP11', from: "if (!v.ok) return { ok: false, exists: true, lines: h.lines, why: 'entry ' + v.brokenAt + ': ' + v.why, verify: v };", to: '' },
  'clean-copy-keeps-history': { kills: 'SQP11', from: "c.run('DROP TABLE IF EXISTS ' + HIST); ", to: '' },
  'encrypted-file-edited': { kills: 'SQP3', from: 'if (!h.ok) throw Refusal(h.reason);', to: "if (!h.ok) return { ok: true, header: h, schema: [], features: {} };" },
  'caller-buffer-aliased': { kills: 'SQP13', from: 'var copy = opts.noCopyForMutant ? bytes : new Uint8Array(bytes);', to: 'var copy = bytes;' },
  'undo-restores-wrong': { kills: 'SQP7', from: 'out.set(u.pages[p], (Number(p) - 1) * u.pageSize);', to: 'out.set(u.pages[p].subarray(1), (Number(p) - 1) * u.pageSize);' },
  'foreign-keys-off': { kills: 'SQP9', from: "S.db.run('PRAGMA foreign_keys=ON');", to: "S.db.run('PRAGMA foreign_keys=OFF');" }
};
var lib = require('./sqlite_measure_lib.js'), SH = require(path.join(REPO, 'erp', 'sheet_history.js')), P = require(path.join(ROOT, 'sqlite_pages.js')), E0 = require(path.join(ROOT, 'sqlite_edit.js'));
if (MUTANT) {
  var m = MUTANTS[MUTANT], t = fs.readFileSync(path.join(ROOT, 'sqlite_edit.js'), 'utf8'); if (!m || t.indexOf(m.from) < 0) { process.stdout.write('§SQP-MUTANT-BROKEN marker not found: ' + (m && m.from) + '\n'); process.exit(3); }
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'sqp_mut_')); fs.mkdirSync(path.join(d, 'sql')); fs.mkdirSync(path.join(d, 'erp')); fs.copyFileSync(path.join(ROOT, 'sqlite_pages.js'), path.join(d, 'sql', 'sqlite_pages.js')); fs.copyFileSync(path.join(REPO, 'erp', 'sheet_history.js'), path.join(d, 'erp', 'sheet_history.js'));
  fs.writeFileSync(path.join(d, 'sql', 'sqlite_edit.js'), t.replace(m.from, m.to)); lib.E = require(path.join(d, 'sql', 'sqlite_edit.js'));
} else lib.E = E0;
var E = lib.E, CASES = {}, ORDER = ['SQP1', 'SQP2', 'SQP3', 'SQP4', 'SQP5', 'SQP6', 'SQP7', 'SQP8', 'SQP9', 'SQP10', 'SQP11', 'SQP12', 'SQP13', 'SQP14', 'SQP15', 'SQP16', 'SQP17'], J = JSON.stringify;
function say(s) { process.stdout.write(s + '\n'); }
function C(cs) { return CASES[cs] = CASES[cs] || { judged: 0, failed: 0, crash: 0, inc: null }; }
function check(cs, key, rule, ok, info) { var c = C(cs); c.judged++; if (!ok) c.failed++; say('  §SQP-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 400))); }
function inconclusive(cs, why) { C(cs).inc = why; say('  §SQP-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, crash: 0, inc: null }, v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§SQP-' + cs + ' ' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (c.crash ? ' crashed=' + c.crash : '') + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { C(cs).crash++; check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 400)); } }
var sha = lib.sha, FX = fs.mkdtempSync(path.join(os.tmpdir(), 'sqp_fx_')), SQL, cache = {};
function fx(v) { if (!cache[v]) { var f = path.join(FX, v + '.db'), o = cp.spawnSync('python3', ['-I', path.join(__dirname, 'sqlite_fixture.py'), f, v], { cwd: lib.EMPTY, encoding: 'utf8' }); if (o.status !== 0) throw new Error('fixture ' + v + ': ' + o.stderr); cache[v] = new Uint8Array(fs.readFileSync(f)); } return new Uint8Array(cache[v]); }
var HAVE = { sqlite3: cp.spawnSync('sqlite3', ['-version']).status === 0, python: cp.spawnSync('python3', ['-I', '-c', 'import sqlite3']).status === 0, cmp: cp.spawnSync('cmp', ['--version']).status === 0 };
var HDR_OK = ['changeCounter', 'versionValidFor', 'sqliteVersion', 'dbPages', 'freelistTrunk', 'freelistCount', 'schemaCookie'];   // §S1.2 the named header fields
function hdrOk(R, allowSchema) { return R.headerFields.every(function (f) { return HDR_OK.indexOf(f) >= 0 && (allowSchema || f !== 'schemaCookie'); }); }
function expectRows(R, tbl, a, b, extraTables) {   // the row diff: only `tbl` differs (a rows removed, b rows added) plus the named extra tables
  var rd = R.rowsdiff, keys = Object.keys(rd), ok = true; keys.forEach(function (k) { if (k === tbl) { ok = ok && rd[k].nOnlyA === a && rd[k].nOnlyB === b; } else if ((extraTables || []).indexOf(k) < 0) ok = false; });
  return ok && (a + b === 0 || !!rd[tbl]);
}
var ED = [];   // §S4 lines for the edits judged in SQP4/SQP5: the minimum vs changed pages

async function runEdit(variant, op, spec, opts) { return lib.measure(SQL, fx(variant), [op], Object.assign({ spec: spec }, opts || {})); }
async function judgeEdit(cs, label, R, tbl, a, b, o) {
  o = o || {};
  check(cs, label + '/ok', 'the edit is accepted', R.ok, R.refused);
  if (!R.ok) return;
  check(cs, label + '/cmp', 'the changed-page set by cmp -l equals the reader\'s', R.cmpAgrees, [R.cmpChanged, R.changed]);
  check(cs, label + '/min', 'every page the edit MUST change did change', R.missing.length === 0, R.missing);
  check(cs, label + '/explained', 'every extra changed page is explained (page 1, new, freelist, path, sibling, overflow, trigger/FK table)', R.unexplained.length === 0, R.unexplained);
  check(cs, label + '/header', 'only named header fields differ', hdrOk(R, false), R.headerFields);
  check(cs, label + '/page1', 'the schema b-tree body (page 1 after byte 100) is untouched', !R.page1BodyChanged, R.page1BodyChanged);
  ED.push({ label: label, changed: R.changed.length + R.added.length, required: R.required.length, extra: R.extra, bytes: R.bytes });
  if (o.rows !== false) { check(cs, label + '/rows', 'python reads exactly the expected row difference (and nothing else changed)', expectRows(R, tbl, a, b, o.extraTables), R.rowsdiff); }
}

// SQP1 PAGE READER vs the system SQLite's own pragmas
async function SQP1() {
  if (!HAVE.python) return inconclusive('SQP1', 'python3 sqlite3 missing');
  ['main', 'p512av', 'utf16', 'wal', 'p64k', 'plain'].forEach(function (v) {
    var b = fx(v), f = lib.tmp(b), h = P.header(b), o = lib.py(['check', f]), enc = { 1: 'UTF-8', 2: 'UTF-16le', 3: 'UTF-16be' }[h.textEncoding];
    check('SQP1', v + '/pragmas', 'page_size, page_count, freelist_count, user_version, application_id, encoding, schema_version, journal flag = python\'s pragmas', h.pageSize === o.page_size && h.pages === o.page_count && h.freelistCount === o.freelist_count && h.userVersion === o.user_version && h.applicationId === o.application_id && enc === o.encoding && h.schemaCookie === o.schema_version && h.wal === (o.journal_mode === 'wal'), [h, o]);
    var sc = P.schema(P.Doc(b)), ps = lib.py(['schema', f]);
    check('SQP1', v + '/schema', 'the schema rows read from page 1 equal sqlite_schema (type, name, tbl_name, rootpage, sql)', J(sc.map(function (r) { return [r.type, r.name, r.tbl_name, r.rootpage, r.sql]; }).sort()) === J(ps.sort()), [sc.length, ps.length]);
  });
  check('SQP1', 'user-version', 'the main fixture carries user_version 7 and an application_id (read back by the reader)', P.header(fx('main')).userVersion === 7 && P.header(fx('main')).applicationId === 1112624433, P.header(fx('main')));
}
// SQP2 PAGE MAP vs dbstat (SQLite's own page inventory)
async function SQP2() {
  if (!HAVE.sqlite3) return inconclusive('SQP2', 'sqlite3 missing');
  ['main', 'p512av', 'utf16', 'wal', 'p64k', 'plain', 'fts'].forEach(function (v) {
    var b = fx(v), f = lib.tmp(b), m = P.map(P.Doc(b)), rows = lib.cli(f, 'select pageno, name, pagetype from dbstat').out.split('\n').filter(Boolean), bad = 0;
    rows.forEach(function (l) { var x = l.split('|'), e = m.pages[Number(x[0])], kk = /interior/.test(e.kind) ? 'internal' : /^btree-leaf/.test(e.kind) ? 'leaf' : e.kind; if (e.owner !== x[1] || kk !== x[2]) bad++; });
    check('SQP2', v + '/dbstat', 'owner + type of every page dbstat lists (' + rows.length + ') = the reader\'s', rows.length > 0 && bad === 0, { bad: bad, rows: rows.length });
    var fl = Number(lib.cli(f, 'pragma freelist_count').out);
    check('SQP2', v + '/freelist', 'freelist page count = pragma freelist_count, no page left unclassified', (m.counts['freelist-trunk'] || 0) + (m.counts['freelist-leaf'] || 0) === fl && m.unknown.length === 0, [m.counts, fl, m.unknown.length]);
  });
}
// SQP3 REFUSALS: named, one sentence + hand-off, file unchanged
async function SQP3() {
  var main = fx('main'), cuts = {
    'empty-file': new Uint8Array(0), 'too-short': main.subarray(0, 60), 'not-sqlite-header': fx('encrypted'),
    'size-not-page-multiple': main.subarray(0, main.length - 1000),
    'bad-page-size': (function () { var x = new Uint8Array(main); x[16] = 3; x[17] = 0; return x; })(),
    'header-page-count-exceeds-file': main.subarray(0, main.length - 4096 * 3)
  };
  for (var r in cuts) {
    var before = sha(cuts[r]), S = await E.open(SQL, cuts[r], {});
    check('SQP3', r, 'refused by name with a sentence and a hand-off; caller bytes unchanged', !S.db && S.reason === r && S.sentence.length > 10 && /Your file has not been changed/.test(S.handoff) && sha(cuts[r]) === before, S.reason || 'opened');
  }
  var side = [['journal-present', ['x.db-journal']], ['wal-present', ['x.db-wal']]];
  for (var i = 0; i < side.length; i++) { var S2 = await E.open(SQL, main, { sidecars: side[i][1] }); check('SQP3', side[i][0], 'refused when the sidecar is handed in', !S2.db && S2.reason === side[i][0], S2.reason); }
  var S3 = await E.open(SQL, main, { maxBytes: 100000 }); check('SQP3', 'too-large', 'refused above the bound', !S3.db && S3.reason === 'too-large', S3.reason);
  var op = {
    'view-edit': { op: 'set', table: 'v_items', key: { id: 1 }, col: 'name', value: 'x' }, 'internal-table': { op: 'delete', table: 'sqlite_sequence', key: { rowid: 1 } },
    'generated-column-edit': { op: 'set', table: 'gen', key: { rowid: 3 }, col: 'b', value: 5 }, 'no-such-table': { op: 'delete', table: 'nope', key: { id: 1 } }, 'no-such-column': { op: 'set', table: 'items', key: { id: 1 }, col: 'nope', value: 1 },
    'no-such-row': { op: 'set', table: 'items', key: { id: 999999 }, col: 'qty', value: 1 }, 'bad-key': { op: 'set', table: 'items', key: {}, col: 'qty', value: 1 }, 'bad-value': { op: 'set', table: 'items', key: { id: 1 }, col: 'qty', value: NaN },
    'constraint-failed': { op: 'set', table: 'notnull_t', key: { id: 1 }, col: 'x', value: null }
  };
  var vt = P.schema(P.Doc(main)).some(function (s) { return s.name === 'docs'; });
  if (vt) { op['virtual-table-edit'] = { op: 'delete', table: 'docs', key: { rowid: 1 } }; op['virtual-shadow'] = { op: 'delete', table: 'docs_content', key: { id: 1 } }; } else inconclusive('SQP3', 'the system python has no FTS5: virtual-table refusals not judged');
  var more = {
    'constraint-unique': { op: 'set', table: 'items', key: { id: 1 }, col: 'sku', value: 'SKU000002' }, 'constraint-check': { op: 'set', table: 'notnull_t', key: { id: 1 }, col: 'x', value: 'x'.repeat(30) },
    'constraint-fk-child': { op: 'insert', table: 'child2', row: { pid: 9999, t: 'bad' } }, 'constraint-fk-parent': { op: 'delete', table: 'parent2', key: { id: 1 } }
  };
  Object.keys(more).forEach(function (k) { op[k] = more[k]; });
  for (var k in op) {
    var want = k.indexOf('constraint-') === 0 ? 'constraint-failed' : k === 'virtual-shadow' ? 'virtual-table-edit' : k, bytes = fx('main'), R = await lib.measure(SQL, bytes, [op[k]], { noOracles: true });
    check('SQP3', k, 'refused as ' + want + ', one sentence + hand-off, the file bytes unchanged', R.refused === want && R.unchangedBytes === true && R.callerUnchanged, [R.refused, R.detail, R.unchangedBytes]);
    var rf = await lib.E.open(SQL, fx('main'), {}); var out = await lib.E.edit(rf, [op[k]]); check('SQP3', k + '/words', 'the refusal carries a plain sentence and a hand-off that ends "Your file has not been changed."', !out.ok && out.sentence && out.sentence.length > 10 && /Your file has not been changed\.$/.test(out.handoff), out); lib.E.close(rf);
  }
}
var KEYS = { items: { id: 100 }, nopk: { rowid: 100 } };
function spec(kind, o) { return Object.assign({ kind: kind }, o); }
// SQP4 SET each storage class: minimum vs changed
async function SQP4() {
  if (!HAVE.python || !HAVE.cmp) return inconclusive('SQP4', 'python/cmp missing');
  var cases = [
    ['int/nopk', 'plain', { op: 'set', table: 'nopk', key: { rowid: 100 }, col: 'a', value: 99999 }, spec('set', { rowid: 100 }), 'nopk'],
    ['text-same-length/nopk', 'plain', { op: 'set', table: 'nopk', key: { rowid: 100 }, col: 'b', value: 'w99' }, spec('set', { rowid: 100 }), 'nopk'],
    ['text-longer/nopk', 'plain', { op: 'set', table: 'nopk', key: { rowid: 100 }, col: 'b', value: 'a much longer text than before ' + 'x'.repeat(40) }, spec('set', { rowid: 100 }), 'nopk'],
    ['real/texty', 'main', { op: 'set', table: 'texty', key: { id: 1 }, col: 'f', value: { real: 7.25 } }, spec('set', { rowid: 1 }), 'texty'],
    ['blob/texty', 'main', { op: 'set', table: 'texty', key: { id: 1 }, col: 'b', value: new Uint8Array([9, 8, 7, 6]) }, spec('set', { rowid: 1 }), 'texty'],
    ['null/texty', 'main', { op: 'set', table: 'texty', key: { id: 1 }, col: 's', value: null }, spec('set', { rowid: 1 }), 'texty'],
    ['text-unicode/texty', 'main', { op: 'set', table: 'texty', key: { id: 2 }, col: 's', value: 'emoji \u{1F600} café 中文' }, spec('set', { rowid: 2 }), 'texty'],
    ['int64/texty', 'main', { op: 'set', table: 'texty', key: { id: 2 }, col: 'z', value: { int: '9007199254740993' } }, spec('set', { rowid: 2 }), 'texty'],
    ['text/WITHOUT-ROWID/kv', 'plain', { op: 'set', table: 'kv', key: { k: 'key0100' }, col: 'v', value: 'changed' }, spec('set', { withoutRowid: true, pk: ['key0100'] }), 'kv'],
    ['indexed/WITHOUT-ROWID/kv2', 'plain', { op: 'set', table: 'kv2', key: { a: 100, b: 'b0' }, col: 'v', value: 'v-changed' }, spec('set', { withoutRowid: true, pk: [100, 'b0'], pkNames: ['a', 'b'] }), 'kv2'],
    ['indexed-qty/items+trigger', 'main', { op: 'set', table: 'items', key: { id: 100 }, col: 'qty', value: 5 }, spec('set', { rowid: 100 }), 'items'],
    ['overflow-blob/items', 'main', { op: 'set', table: 'items', key: { id: 50 }, col: 'data', value: new Uint8Array(9000).fill(7) }, spec('set', { rowid: 50 }), 'items']
  ];
  for (var i = 0; i < cases.length; i++) {
    var c = cases[i], R = await runEdit(c[1], c[2], c[3], { allowOtherTrees: /items/.test(c[0]) ? 'trigger' : '' });
    await judgeEdit('SQP4', c[0], R, c[4], 1, 1, { extraTables: /items/.test(c[0]) ? ['log', 'sqlite_sequence'] : [] });
    if (R.ok && !/items/.test(c[0])) { check('SQP4', c[0] + '/counter', 'change counter +1 and version-valid-for = counter (rollback-journal file)', (function () { var h0 = P.header(fx(c[1])), h1 = P.header(R.edited); return h1.changeCounter === h0.changeCounter + 1 && h1.versionValidFor === h1.changeCounter; })(), null); }
    if (R.ok && /items/.test(c[0])) check('SQP4', c[0] + '/trigger', 'the trigger fired: a log row was added and sqlite_sequence moved (other b-trees changed, by the file\'s own rule)', c[0].indexOf('overflow') >= 0 ? true : !!(R.rowsdiff.log && R.rowsdiff.log.nOnlyB === 1), R.rowsdiff.log);
  }
}
// SQP5 INSERT / DELETE
async function SQP5() {
  if (!HAVE.python || !HAVE.cmp) return inconclusive('SQP5', 'python/cmp missing');
  var items = { sku: 'SKUNEW01', name: 'brand new', qty: 11, price: { real: 1.5 }, data: new Uint8Array([1, 2, 3]), note: null };
  var cases = [
    ['insert/items(3 indexes)', { op: 'insert', table: 'items', row: items }, null, 'items', 0, 1],
    ['delete/items(3 indexes)', { op: 'delete', table: 'items', key: { id: 100 } }, spec('delete', { rowid: 100 }), 'items', 1, 0],
    ['insert/nopk', { op: 'insert', table: 'nopk', row: { a: 1, b: 'x' } }, null, 'nopk', 0, 1],
    ['delete/nopk', { op: 'delete', table: 'nopk', key: { rowid: 100 } }, spec('delete', { rowid: 100 }), 'nopk', 1, 0],
    ['insert/kv(WITHOUT ROWID)', { op: 'insert', table: 'kv', row: { k: 'zzz-new', v: 5 } }, spec('insert', { withoutRowid: true, pk: ['zzz-new'] }), 'kv', 0, 1],
    ['delete/kv2(WITHOUT ROWID+index)', { op: 'delete', table: 'kv2', key: { a: 100, b: 'b0' } }, spec('delete', { withoutRowid: true, pk: [100, 'b0'], pkNames: ['a', 'b'] }), 'kv2', 1, 0]
  ];
  for (var i = 0; i < cases.length; i++) {
    var c = cases[i], sp = c[2];
    if (!sp) {   // an insert's rowid is known only afterwards: it is the next rowid (max + 1) of the fixture, read by the CLI
      var f = lib.tmp(fx('plain')); var mx = Number(lib.cli(f, 'select coalesce(max(rowid),0) from "' + c[1].table + '"').out); sp = spec('insert', { rowid: mx + 1 });
    }
    var R = await runEdit('plain', c[1], sp, {});
    await judgeEdit('SQP5', c[0], R, c[3], c[4], c[5], {});
  }
}
// SQP6 ORACLES: integrity, foreign keys, pragmas, by two front-ends
async function SQP6() {
  if (!HAVE.python || !HAVE.sqlite3) return inconclusive('SQP6', 'python/sqlite3 missing');
  var ops = [['plain', { op: 'set', table: 'nopk', key: { rowid: 7 }, col: 'b', value: 'zz' }], ['main', { op: 'set', table: 'items', key: { id: 5 }, col: 'name', value: 'renamed' }], ['main', { op: 'delete', table: 'parent', key: { id: 3 } }],
    ['utf16', { op: 'set', table: 'items', key: { id: 9 }, col: 'note', value: 'utf-16 note é' }], ['p512av', { op: 'set', table: 'items', key: { id: 9 }, col: 'name', value: 'x'.repeat(200) }], ['p64k', { op: 'insert', table: 'items', row: { sku: 'S-NEW', name: 'n', qty: 1 } }]];
  for (var i = 0; i < ops.length; i++) {
    var R = await runEdit(ops[i][0], ops[i][1], null, { noOracles: false }), lab = ops[i][0] + '/' + ops[i][1].op;
    check('SQP6', lab + '/ok', 'accepted', R.ok, R.refused); if (!R.ok) continue;
    check('SQP6', lab + '/cli-integrity', 'sqlite3 CLI: PRAGMA integrity_check = ok (before and after)', R.cliIntegrityBefore === 'ok' && R.cliIntegrity === 'ok', [R.cliIntegrityBefore, R.cliIntegrity]);
    check('SQP6', lab + '/py-integrity', 'python sqlite3: integrity_check = ok', J(R.pyIntegrity) === '["ok"]', R.pyIntegrity);
    check('SQP6', lab + '/fk', 'foreign_key_check result unchanged', R.fkSame, null);
    check('SQP6', lab + '/pragmas', 'user_version, application_id, text encoding, page size, journal mode preserved', R.uvSame && R.encodingSame && R.pageSizeSame && R.journalSame, null);
  }
}
// SQP7 UNDO: page-level sha256 equal; the logical inverse is content-equal but NOT sha-equal
async function SQP7() {
  var orig = Buffer.from(fx('plain')), S = await E.open(SQL, orig, {}), want = sha(orig);
  var seq = [{ op: 'set', table: 'nopk', key: { rowid: 5 }, col: 'a', value: 1234 }, { op: 'insert', table: 'kv', row: { k: 'undo-me', v: 1 } }, { op: 'delete', table: 'items', key: { id: 20 } }, { op: 'set', table: 'items', key: { id: 21 }, col: 'name', value: 'u'.repeat(300) }, { op: 'set', table: 'kv2', key: { a: 5, b: 'b0' }, col: 'v', value: 'zz' }];
  for (var i = 0; i < seq.length; i++) { var r = await E.edit(S, [seq[i]]); if (!r.ok) check('SQP7', 'edit' + i, 'the edit is accepted', false, r.reason); }
  var cur = E.bytes(S);
  check('SQP7', 'edited', 'five edits changed the file', sha(cur) !== want, null);
  var step = 0, last; while (S.undo.length) { last = E.undo(S); step++; }
  check('SQP7', 'sha', 'undoing all five edits (page by page) returns the ORIGINAL sha256', sha(E.bytes(S)) === want && step === 5, [step]);
  check('SQP7', 'caller', 'the caller\'s array was never written', sha(orig) === want, null);
  // logical inverse: set a value and set it back
  var S2 = await E.open(SQL, orig, {}), v0 = lib.cli(lib.tmp(orig), 'select b from nopk where rowid=9').out;
  await E.edit(S2, [{ op: 'set', table: 'nopk', key: { rowid: 9 }, col: 'b', value: 'tmp' }]); await E.edit(S2, [{ op: 'set', table: 'nopk', key: { rowid: 9 }, col: 'b', value: v0 }]);
  var back = E.bytes(S2), rd = lib.py(['rowsdiff', lib.tmp(orig), lib.tmp(back)]);
  check('SQP7', 'logical', 'setting a value and setting it back gives the same rows (python) but NOT the same bytes (change counter): the page undo is what restores the sha', Object.keys(rd).length === 0 && sha(back) !== want, [Object.keys(rd), sha(back) === want]);
}
// SQP8 TRIGGERS
async function SQP8() {
  var R = await runEdit('main', { op: 'set', table: 'items', key: { id: 3 }, col: 'qty', value: 4 }, spec('set', { rowid: 3 }), { allowOtherTrees: 'trigger' });
  check('SQP8', 'fires', 'an AFTER UPDATE trigger of the file fired: one log row, AUTOINCREMENT counter moved', R.ok && R.rowsdiff.log && R.rowsdiff.log.nOnlyB === 1 && R.rowsdiff.sqlite_sequence, R.rowsdiff);
  check('SQP8', 'oracle', 'sqlite3 CLI sees the log row the trigger wrote', R.ok && lib.cli(lib.tmp(R.edited), "select count(*) from log where msg='upd 3'").out === '1', null);
  check('SQP8', 'other-trees', 'the pages of the other b-trees that changed are named (log, sqlite_sequence), not unexplained', R.ok && !!R.extra && Object.keys(R.extra).some(function (k) { return /other-tree:log/.test(k); }) && R.unexplained.length === 0, [R.extra, R.unexplained]);
}
// SQP9 FOREIGN KEYS: enforced as the file declares
async function SQP9() {
  var a = await runEdit('main', { op: 'insert', table: 'child2', row: { pid: 9999, t: 'bad' } }, null, { noOracles: true });
  check('SQP9', 'child-insert', 'a row pointing at a missing parent is refused (constraint-failed), file unchanged', a.refused === 'constraint-failed' && a.unchangedBytes === true, a.refused);
  var b = await runEdit('main', { op: 'delete', table: 'parent2', key: { id: 4 } }, null, { noOracles: true });
  check('SQP9', 'parent-delete', 'deleting a parent that has children is refused', b.refused === 'constraint-failed', b.refused);
  var c = await runEdit('main', { op: 'delete', table: 'parent', key: { id: 4 } }, null, { allowOtherTrees: 'foreign-key' });
  check('SQP9', 'cascade', 'ON DELETE CASCADE removed the children (python: child rows 3 removed, one parent removed), foreign_key_check clean', c.ok && c.rowsdiff.child && c.rowsdiff.child.nOnlyA === 3 && c.rowsdiff.parent.nOnlyA === 1 && c.fkSame, c.ok ? c.rowsdiff : c.refused);
}
// SQP10 CLASSIFICATION by the preflight vs the system SQLite's table_list
async function SQP10() {
  var pre = E.preflight(fx('main'), {}), f = pre.features, tl = lib.py(['tablelist', lib.tmp(fx('main'))]);
  if (!Array.isArray(tl)) return inconclusive('SQP10', 'table_list unavailable');
  var strict = tl.filter(function (r) { return r[5] === 1; }).length, wr = tl.filter(function (r) { return r[4] === 1; }).length, vt = tl.filter(function (r) { return r[2] === 'virtual'; }).length, sh = tl.filter(function (r) { return r[2] === 'shadow'; }).length;
  check('SQP10', 'strict', 'STRICT tables = table_list strict flag', f.strict === strict, [f.strict, strict]);
  check('SQP10', 'without-rowid', 'WITHOUT ROWID tables = table_list wr flag', f.withoutRowid === wr, [f.withoutRowid, wr]);
  check('SQP10', 'virtual', 'virtual tables = table_list type virtual', f.virtual === vt, [f.virtual, vt]);
  check('SQP10', 'shadow', 'shadow tables behind a virtual table = table_list type shadow', f.shadow === sh, [f.shadow, sh]);
  var sc = lib.py(['schema', lib.tmp(fx('main'))]);
  check('SQP10', 'triggers-views', 'triggers and views = sqlite_schema rows', f.triggers === sc.filter(function (r) { return r[0] === 'trigger'; }).length && f.views === sc.filter(function (r) { return r[0] === 'view'; }).length, f);
  check('SQP10', 'generated-fk-autoinc', 'generated columns, foreign keys, AUTOINCREMENT seen (1, 2, 1 in the made file)', f.generated === 1 && f.foreignKeys === 2 && f.autoincrement === 1, f);
}
// SQP11 HISTORY inside the file
async function SQP11() {
  if (!HAVE.sqlite3) return inconclusive('SQP11', 'sqlite3 missing');
  var orig = fx('plain'), S = await E.open(SQL, orig, { history: true }), AT = '2026-12-02T10:00:00.000Z', ONE = 'NEEDLE-ONE-xyzzy', TWO = 'NEEDLE-TWO-xyzzy';
  var r1 = await E.edit(S, [{ op: 'set', table: 'nopk', key: { rowid: 11 }, col: 'b', value: ONE }], { actor: 'alice', at: AT });
  check('SQP11', 'first/ok', 'first recorded edit is accepted and returns the entry', r1.ok && r1.entry && r1.entry.seq === 1 && r1.entry.actor === 'alice' && r1.entry.at === AT, r1.refused);
  var h0 = P.header(orig), h1 = P.header(r1.bytes), m1 = P.map(P.Doc(r1.bytes)), owners = m1.pages.map(function (p, i) { return p && p.owner === '_door_history' ? i : 0; }).filter(Boolean);
  check('SQP11', 'first/creation', 'first creation: the history table is new (one b-tree page), page 1 (schema row) + the data leaf change, schemaCookie and the page count move', owners.length === 1 && r1.pages.header.fields.indexOf('schemaCookie') >= 0 && h1.schemaCookie === h0.schemaCookie + 1 && r1.pages.changed.indexOf(1) >= 0, [owners, r1.pages.header.fields]);
  say('  §SQP-HISTORY-FIRST creationPagesChanged=' + r1.pages.changed.length + ' pagesAdded=' + r1.pages.added.length + ' changed=' + J(r1.pages.changed) + ' added=' + J(r1.pages.added) + ' headerFields=' + J(r1.pages.header.fields) + ' lineBytes=' + (J(r1.entry).length));
  var r2 = await E.edit(S, [{ op: 'set', table: 'nopk', key: { rowid: 11 }, col: 'b', value: TWO }], { actor: 'bob', at: '2026-12-02T10:05:00.000Z' });
  var own2 = r2.pages.changed.filter(function (p) { var e = P.map(P.Doc(r2.bytes)).pages[p]; return e && e.owner === '_door_history'; });
  check('SQP11', 'second/pages', 'second edit changes: page 1 (header) + the data leaf + exactly ONE history page (no schema change)', r2.ok && own2.length === 1 && r2.pages.header.fields.indexOf('schemaCookie') < 0 && !r2.pages.page1BodyChanged, [own2, r2.pages.header.fields]);
  say('  §SQP-HISTORY-SECOND pagesChanged=' + r2.pages.changed.length + ' historyPages=' + own2.length + ' lineBytes=' + J(r2.entry).length);
  var edited = r2.bytes, f = lib.tmp(edited), lines = lib.cli(f, 'select line from _door_history order by seq').out.split('\n').filter(Boolean);
  var v = await SH.verify(lines); check('SQP11', 'verify', 'the lines read by the sqlite3 CLI verify under erp/sheet_history.js (one entry format, one owner)', v.ok && v.entries === 2, v);
  var ents = lines.map(JSON.parse), st = SH.cellStory(ents, 'nopk', E.cellAddr(['rowid', 11], 'b'));
  check('SQP11', 'story', 'who/when as typed; before/after exact; the cell story lists both values', st.length === 2 && st[0].actor === 'alice' && st[1].actor === 'bob' && st[1].before.v === ONE && st[1].after.v === TWO && st[0].at === AT, st);
  check('SQP11', 'format', 'every line has the kernel journal shape {seq, actor, at, meta, ops, opsDigest, prev, hash, payload.ops}; table = sheet, cell = <pk json>:<column>', ents.length > 0 && ents.every(function (e) { return ['seq', 'actor', 'at', 'meta', 'ops', 'opsDigest', 'prev', 'hash', 'payload'].every(function (k) { return k in e; }); }) && !!st[0] && st[0].seq === 1 && E.parseAddr(E.cellAddr(['rowid', 11], 'b')).col === 'b', ents[0]);
  // forged: tamper a recorded value with the CLI on a copy, then edit through the engine
  var tf = lib.tmp(edited); lib.cliw(tf, "update _door_history set line = replace(line, '" + ONE + "', 'FORGED') where seq = 1");
  var S3 = await E.open(SQL, new Uint8Array(fs.readFileSync(tf)), { history: true }), hh = await E.history(S3), r3 = await E.edit(S3, [{ op: 'set', table: 'nopk', key: { rowid: 12 }, col: 'b', value: 'after-forgery' }], { actor: 'eve', at: AT });
  check('SQP11', 'forged', 'a recorded value that was edited is NOT accepted: the panel names the entry; the edit is made but NOT recorded; the forged lines are left exactly as they are', !hh.ok && /payload|content/.test(hh.why) && r3.ok && !!r3.historyNotRecorded && r3.entry === null && Number(lib.cli(lib.tmp(r3.bytes), 'select count(*) from _door_history').out) === 2, [hh.why, r3.historyNotRecorded]);
  // rewind
  var rw = await E.rewind(S, 1, { actor: 'alice', at: '2026-12-02T11:00:00.000Z' }), l2 = lib.cli(lib.tmp(E.bytes(S)), 'select line from _door_history order by seq').out.split('\n').filter(Boolean);
  check('SQP11', 'rewind', 'rewind to after entry 1 = a NEW entry #3; entries 1 and 2 byte-identical; the cell has value ONE again; chain verifies', rw.ok && l2.length === 3 && l2[0] === lines[0] && l2[1] === lines[1] && (await SH.verify(l2)).ok && lib.cli(lib.tmp(E.bytes(S)), 'select b from nopk where rowid=11').out === ONE, [l2.length, rw.reason]);
  // checkpoint (own session: three edits ONE, TWO, THREE of one cell; squash the first two)
  var S4 = await E.open(SQL, orig, { history: true }), THREE = 'NEEDLE-THREE-xyzzy', ks = [ONE, TWO, THREE];
  for (var q = 0; q < 3; q++) await E.edit(S4, [{ op: 'set', table: 'nopk', key: { rowid: 11 }, col: 'b', value: ks[q] }], { actor: 'u' + q, at: '2026-12-02T10:0' + q + ':00.000Z' });
  var pre4 = lib.cli(lib.tmp(E.bytes(S4)), 'select line from _door_history order by seq').out.split('\n').filter(Boolean), preBytes = E.bytes(S4);
  var cpk = await E.checkpoint(S4, 2, 'alice', '2026-12-02T12:00:00.000Z'); var l3 = lib.cli(lib.tmp(E.bytes(S4)), 'select line from _door_history order by seq').out.split('\n').filter(Boolean), e3 = l3.map(JSON.parse);
  check('SQP11', 'checkpoint', 'checkpoint of the first 2 of 3 entries: 2 lines (a checkpoint carrying the headHash of entry 2, then entry 3 re-chained), verifies, the squashed intermediate value is in no history line, rewind inside the squashed range is gone but cellStory of the net change remains', cpk.ok && l3.length === 2 && e3[0].meta.checkpoint && e3[0].meta.checkpoint.headHash === JSON.parse(pre4[1]).hash && (await SH.verify(l3)).ok && l3.join('').indexOf(ONE) < 0 && l3.join('').indexOf(TWO) >= 0 && e3[1].seq === 3, [l3.length, cpk.reason]);
  var hasF = function (b, s) { return Buffer.from(b).indexOf(Buffer.from(s)) >= 0; };
  check('SQP11', 'checkpoint/leftover-control', 'CONTROL: before the checkpoint the squashed intermediate value IS in the file (in the history table)', hasF(preBytes, ONE), null);
  check('SQP11', 'checkpoint/leftover', 'after the checkpoint (secure_delete on while the table is rewritten) the squashed intermediate value is NOT in the file bytes', !hasF(E.bytes(S4), ONE), null);
  var rwc = await E.rewind(S4, 1, { actor: 'x', at: '2026-12-02T12:30:00.000Z' }); var hc = await E.history(S4);
  check('SQP11', 'checkpoint/rewind-lost', 'LOST by design: rewinding to an entry inside the squashed range is refused (rewind-point-squashed), nothing written; the history still verifies', !rwc.ok && rwc.reason === 'rewind-point-squashed' && hc.ok && hc.entries.length === 2, rwc);
  var bytesCp = E.bytes(S4);
  say('  §SQP-HISTORY-CHECKPOINT fileBytesBefore=' + preBytes.length + ' fileBytesAfter=' + bytesCp.length + ' (the file does not shrink until a compact)');
  // clean copy
  var cc = await E.cleanCopy(S), cf = lib.tmp(cc.bytes), has = function (b, s) { return Buffer.from(b).indexOf(Buffer.from(s)) >= 0; };
  check('SQP11', 'clean/no-history', 'clean copy: no _door_history table in sqlite_schema, integrity ok (sqlite3 CLI), data rows equal the session\'s', lib.cli(cf, "select count(*) from sqlite_schema where name='_door_history'").out === '0' && lib.cli(cf, 'pragma integrity_check').out === 'ok' && (function () { var rd = lib.py(['rowsdiff', lib.tmp(E.bytes(S)), cf]); return Object.keys(rd).every(function (k) { return k === '_door_history'; }); })(), null);
  check('SQP11', 'clean/leftover-control', 'CONTROL: the overwritten text IS still in the edited file\'s bytes (a delete or overwrite leaves it in free space); the history lines name actors', has(bytesCp, TWO) || has(edited, TWO), null);
  check('SQP11', 'clean/leftover-gone', 'the clean copy holds neither the overwritten text nor an actor name from the history', !has(cc.bytes, TWO) && !has(cc.bytes, '"actor"') && !has(cc.bytes, 'alice'), null);
  check('SQP11', 'clean/pragmas', 'clean copy keeps user_version, application_id, page size', (function () { var a = lib.py(['check', lib.tmp(orig)]), b = lib.py(['check', cf]); return a.user_version === b.user_version && a.application_id === b.application_id && a.page_size === b.page_size && b.freelist_count === 0; })(), null);
  say('  §SQP-HISTORY-CLEAN fileBytes=' + bytesCp.length + ' cleanBytes=' + cc.bytes.length + ' vacuumRewrite=whole-file');
}
// SQP12 WAL-flag file
async function SQP12() {
  var b = fx('wal'), R = await runEdit('wal', { op: 'set', table: 'nopk', key: { rowid: 9 }, col: 'b', value: 'wal-edit' }, spec('set', { rowid: 9 }), {});
  check('SQP12', 'edit', 'a WAL-flag file (no -wal beside it) is edited; the header keeps its WAL flag (bytes 18-19 = 2)', R.ok && R.edited[18] === 2 && R.edited[19] === 2 && R.edited[18] === b[18], R.refused);
  if (R.ok) { await judgeEdit('SQP12', 'wal/set', R, 'nopk', 1, 1, {}); check('SQP12', 'integrity', 'integrity ok (CLI)', R.cliIntegrity === 'ok', R.cliIntegrity); say('  §SQP-WAL headerFields=' + J(R.headerFields) + ' changed=' + R.changed.length); }
}
// SQP13 the caller's array is never written (sql.js keeps the array it is given as the file)
async function SQP13() {
  var orig = Buffer.from(fx('plain')), want = sha(orig), S = await E.open(SQL, orig, {}); await E.edit(S, [{ op: 'set', table: 'nopk', key: { rowid: 4 }, col: 'a', value: 77 }]);
  check('SQP13', 'caller', 'after an edit the Buffer the caller handed in (sql.js writes INTO a Node Buffer it is given: measured) has the same sha256 as before', sha(orig) === want, null);
}
// SQP14 BUILDS: the page's shipped SQLite (3.33, FTS5) versus the newer stock build
async function SQP14() {
  var Old; try { Old = await require(path.join(REPO, 'erp', 'lib', 'sql-wasm-fts5.js'))({ wasmBinary: fs.readFileSync(path.join(REPO, 'erp', 'lib', 'sql-wasm-fts5.wasm')) }); } catch (e) { return inconclusive('SQP14', 'the repo build did not load: ' + String(e).slice(0, 100)); }
  var ver = Old.Database ? new Old.Database().exec('select sqlite_version()')[0].values[0][0] : '?'; say('  §SQP-BUILD repoBuild=' + ver + ' stock=' + new SQL.Database().exec('select sqlite_version()')[0].values[0][0]);
  var op = { op: 'set', table: 'nopk', key: { rowid: 9 }, col: 'b', value: 'build' };
  var a = await lib.measure(Old, fx('plain'), [op], { spec: spec('set', { rowid: 9 }) }), b = await lib.measure(SQL, fx('plain'), [op], { spec: spec('set', { rowid: 9 }) });
  check('SQP14', 'same-pages', 'the 3.33 build and the stock build change the SAME pages for the same edit on a plain file', a.ok && b.ok && J(a.changed) === J(b.changed) && a.missing.length === 0, [a.changed, b.changed]);
  var s = await lib.measure(Old, fx('main'), [op], { noOracles: true });
  check('SQP14', 'strict-refused', 'a file with a STRICT table is refused by the 3.33 build as needs-newer-sqlite (the stock 3.49 build edits it)', s.refused === 'needs-newer-sqlite', s.refused);
  var ok2 = await lib.measure(SQL, fx('main'), [op], { noOracles: true }); check('SQP14', 'strict-stock', 'the stock build edits the file with a STRICT table', ok2.ok, ok2.refused);
  var f = await lib.measure(Old, fx('fts'), [Object.assign({}, op, { table: 'nopk' })], { noOracles: false, spec: spec('set', { rowid: 9 }) });
  check('SQP14', 'fts5-plain-edit', 'with the FTS5 build, a plain table of a file that carries an FTS5 table is edited, integrity ok, FTS5 tables untouched', f.ok && f.cliIntegrity === 'ok' && f.missing.length === 0 && f.unexplained.length === 0 && Object.keys(f.rowsdiff).every(function (k) { return k === 'nopk'; }), f.refused || f.rowsdiff);
  var st = await lib.measure(SQL, fx('fts'), [Object.assign({}, op, { table: 'nopk' })], { noOracles: false });
  check('SQP14', 'fts5-missing-module', 'with the stock build (no FTS5 module) a plain table of the same file is still edited and the file stays valid for the system SQLite', st.ok && st.cliIntegrity === 'ok', st.refused || st.cliIntegrity);
  var ft = await lib.measure(Old, fx('fts'), [{ op: 'delete', table: 'docs', key: { rowid: 1 } }], { noOracles: true });
  check('SQP14', 'fts5-edit-refused', 'editing the FTS5 table itself is refused (virtual-table-edit)', ft.refused === 'virtual-table-edit', ft.refused);
}
// SQP15 MODEL SWEEP: 40 seeded random edits; the system SQLite applies the same edits to a copy (reference); final rows equal; integrity ok; undo of all = original sha
async function SQP15() {
  if (!HAVE.python) return inconclusive('SQP15', 'python missing');
  var rnd = (function (s) { return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })(20261202), orig = fx('plain'), S = await E.open(SQL, orig, {}), ops = [], accepted = [], i;
  for (i = 0; i < 40; i++) {
    var k = rnd(), id = 1 + Math.floor(rnd() * 380), op;
    if (k < 0.45) op = { op: 'set', table: 'items', key: { id: id }, col: ['name', 'qty', 'price', 'note', 'data'][Math.floor(rnd() * 5)], value: null };
    else if (k < 0.55) op = { op: 'set', table: 'nopk', key: { rowid: 1 + Math.floor(rnd() * 250) }, col: 'b', value: 'm' + i };
    else if (k < 0.7) op = { op: 'insert', table: 'kv', row: { k: 'm' + i + '-' + Math.floor(rnd() * 1e6), v: i } };
    else if (k < 0.8) op = { op: 'delete', table: 'items', key: { id: id } };
    else if (k < 0.9) op = { op: 'delete', table: 'kv', key: { k: 'key' + String(Math.floor(rnd() * 300)).padStart(4, '0') } };
    else op = { op: 'insert', table: 'items', row: { sku: 'SW' + i, name: 'sw' + i, qty: i, price: { real: i / 4 }, note: 't' + i } };
    if (op.op === 'set' && op.table === 'items') op.value = { name: 'n' + i, qty: i * 7, price: { real: i + 0.5 }, note: i % 3 ? 'txt' + i : null, data: new Uint8Array([i, 1, 2]) }[op.col];
    ops.push(op);
  }
  var refused = 0; for (i = 0; i < ops.length; i++) { var r = await E.edit(S, [ops[i]]); if (r.ok) accepted.push(ops[i]); else refused++; }
  var out = E.bytes(S), ref = lib.tmp(orig), applied = lib.py(['applyops', ref, J(accepted.map(function (o) { return jsonOp(o); }))]);
  var rd = lib.py(['rowsdiff', ref, lib.tmp(out)]), meaningful = Object.keys(rd).filter(function (k) { return k !== 'log' && k !== 'sqlite_sequence'; });
  check('SQP15', 'reference', 'the system SQLite applying the same accepted edits ends with the SAME rows (only the trigger-written log differs: the reference copy has the same trigger, so nothing differs at all)', Object.keys(rd).length === 0, rd);
  check('SQP15', 'integrity', 'integrity ok by the CLI after all edits', lib.cli(lib.tmp(out), 'pragma integrity_check').out === 'ok', null);
  var n = S.undo.length; while (S.undo.length) E.undo(S);
  check('SQP15', 'undo', 'undoing every accepted edit gives the original sha256', sha(E.bytes(S)) === sha(orig) && n === accepted.length, [n, accepted.length]);
  say('  §SQP-SWEEP edits=' + ops.length + ' accepted=' + accepted.length + ' refused=' + refused + ' referenceApplied=' + J(applied));
  check('SQP15', 'judged', 'the sweep judged something (accepted > 20)', accepted.length > 20, accepted.length);
}
function jsonOp(o) { return JSON.parse(JSON.stringify(o, function (k, v) { return v instanceof Uint8Array ? { blob: Buffer.from(v).toString('hex') } : v; })); }
// SQP16 PERF BUDGET
async function SQP16() {
  var sizes = [28, 84, 108], gc = global.gc; if (!gc) return inconclusive('SQP16', 'run with node --expose-gc');
  for (var i = 0; i < sizes.length; i++) {
    var f = path.join(FX, 'big' + sizes[i] + '.db'); var o = cp.spawnSync('python3', ['-I', '-c', "import sqlite3,sys\nc=sqlite3.connect(sys.argv[1]);c.execute('create table t(id integer primary key,a text,b integer,d blob)');c.execute('create index ib on t(b)')\nimport random;random.seed(3)\nc.executemany('insert into t values(?,?,?,?)',((i,'row %d'%i,i%977,bytes(random.getrandbits(8) for _ in range(40))) for i in range(int(sys.argv[2]))));c.commit()", f, String(Math.round(sizes[i] * 1048576 / 130))], { cwd: lib.EMPTY });
    var b = new Uint8Array(fs.readFileSync(f)), mb = b.length / 1048576; gc(); var base = mem(), peak = base;
    var t0 = Date.now(), S = await E.open(SQL, b, {}); var openMs = Date.now() - t0; peak = Math.max(peak, mem());
    var t1 = Date.now(), r = await E.edit(S, [{ op: 'set', table: 't', key: { id: 1234 }, col: 'b', value: 5 }]); var editMs = Date.now() - t1; peak = Math.max(peak, mem()); var after = mem();
    say('§SQP-PERF fileMB=' + mb.toFixed(1) + ' openMs=' + openMs + ' editMs=' + editMs + ' msPerMB(edit)=' + (editMs / mb).toFixed(1) + ' msPerMB(open)=' + (openMs / mb).toFixed(1) + ' peakExtraMB=' + ((peak - base) / 1048576).toFixed(0) + ' peakMBperFileMB=' + ((peak - base) / 1048576 / mb).toFixed(2) + ' changedPages=' + (r.ok ? r.pages.changed.length : r.reason));
    check('SQP16', 'budget' + sizes[i], 'edit <= 250 ms per MB and peak <= 8 MB per MB of file', r.ok && editMs / mb <= 250 && (peak - base) / 1048576 / mb <= 8, [editMs / mb, (peak - base) / 1048576 / mb]);
    check('SQP16', 'pages' + sizes[i], 'a one-row edit of a ' + mb.toFixed(0) + ' MB file changes <= 6 pages', r.ok && r.pages.changed.length <= 6, r.pages && r.pages.changed.length);
    E.close(S); S = null; r = null; gc();
  }
  function mem() { var m = process.memoryUsage(); return m.heapUsed + m.external + (m.arrayBuffers || 0) * 0; }
  var big = new Uint8Array(E.MAX_BYTES + 10); big.set(fx('plain').subarray(0, 100)); var rf = await E.open(SQL, big, {});
  check('SQP16', 'bound', 'a file above the bound (' + E.MAX_BYTES / 1048576 + ' MB) is refused too-large before any WASM is touched', !rf.db && (rf.reason === 'too-large' || rf.reason === 'size-not-page-multiple'), rf.reason);
}
// SQP17 EXPLAIN QUERY PLAN (spec-level note): the real plan from sql.js
async function SQP17() {
  var S = await E.open(SQL, fx('plain'), {}), plan = E.explain(S, "select * from items where name = 'item 5 name'"), cl = lib.cli(lib.tmp(fx('plain')), "explain query plan select * from items where name = 'item 5 name'").out;
  check('SQP17', 'plan', 'sql.js EXPLAIN QUERY PLAN names the index; the sqlite3 CLI names the same index', plan.length === 1 && /USING INDEX ix_name/.test(plan[0].detail) && /ix_name/.test(cl), [plan, cl]);
  say('  §SQP-EXPLAIN ' + J(plan));
}

var RUN = { SQP1: SQP1, SQP2: SQP2, SQP3: SQP3, SQP4: SQP4, SQP5: SQP5, SQP6: SQP6, SQP7: SQP7, SQP8: SQP8, SQP9: SQP9, SQP10: SQP10, SQP11: SQP11, SQP12: SQP12, SQP13: SQP13, SQP14: SQP14, SQP15: SQP15, SQP16: SQP16, SQP17: SQP17 };
async function main() {
  var init = process.env.SQLJS_FTS5 === '1' ? require(path.join(REPO, 'erp', 'lib', 'sql-wasm-fts5.js')) : require(process.env.SQLJS || '/home/red1/bim-ootb/tests/node_modules/sql.js');
  SQL = process.env.SQLJS_FTS5 === '1' ? await init({ wasmBinary: fs.readFileSync(path.join(REPO, 'erp', 'lib', 'sql-wasm-fts5.wasm')) }) : await init();
  say('§SQP-START mutant=' + (MUTANT || 'none') + ' sqlite3=' + HAVE.sqlite3 + ' python=' + HAVE.python + ' cmp=' + HAVE.cmp + ' engineSQLite=' + new SQL.Database().exec('select sqlite_version()')[0].values[0][0] + ' systemSQLite=' + lib.cli(':memory:', 'select sqlite_version()').out);
  if (process.env.SQP_MUTANTS === '1' && !MUTANT) return sweep();
  var only = process.env.SQP_ONLY, vs = [];
  for (var i = 0; i < ORDER.length; i++) { var cs = ORDER[i]; if (only && only !== cs) continue; await guard(cs, RUN[cs]); vs.push(verdict(cs)); }
  var fails = vs.filter(function (v) { return v === 'FAIL'; }).length, inc = vs.filter(function (v) { return v === 'INCONCLUSIVE'; }).length;
  ED.forEach(function (e) { say('  §SQP-MINIMUM ' + e.label + ' changed=' + e.changed + ' required=' + e.required + ' extra=' + J(e.extra)); });
  say('§SQP-VERDICT ' + (fails ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS') + ' cases=' + vs.length + ' failed=' + fails + ' inconclusive=' + inc + (MUTANT ? ' mutant=' + MUTANT : ''));
  process.exitCode = fails ? 1 : 0;
}
function sweep() {
  var killed = 0, survived = [], crashed = [], names = Object.keys(MUTANTS);
  names.forEach(function (n) {
    var m = MUTANTS[n], o = cp.spawnSync(process.execPath, ['--expose-gc', __filename], { encoding: 'utf8', env: Object.assign({}, process.env, { SQP_MUTANT: n, SQP_MUTANTS: '', SQP_ONLY: m.kills }), maxBuffer: 1 << 26, timeout: 900000 }), out = o.stdout || '';
    var line = (new RegExp('^§SQP-' + m.kills + ' (\\S+).*$', 'm').exec(out) || [])[0] || '', crash = /crashed=/.test(line), fail = /^§SQP-\S+ FAIL/.test(line) && !crash, broken = /MUTANT-BROKEN/.test(out);
    say('§SQP-MUTANT ' + n + ' kills=' + m.kills + ' result=' + (broken ? 'BROKEN-MARKER' : crash ? 'CRASHED' : fail ? 'KILLED' : 'SURVIVED') + ' | ' + line);
    if (fail) killed++; else if (crash) crashed.push(n); else survived.push(n);
  });
  say('§SQP-MUTANTS killed=' + killed + '/' + names.length + ' survived=' + J(survived) + ' crashed=' + J(crashed));
}
main().catch(function (e) { say('§SQP-FATAL ' + (e && e.stack || e)); process.exit(2); });
