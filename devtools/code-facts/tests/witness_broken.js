// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter O, O1. Witness W-BROKEN of devtools/code-facts/fields.js.
//   Read the log after every run: exit code is not evidence. Verdict line: §BROKEN_W … verdict=PASS|FAIL|INCONCLUSIVE. Issue: bim-ootb #4268.
// R5 + R9a (bim-ootb #4313): the table cases (`broken --tables`), and the index's file list (an ignored file is not code).
// PROVES: devtools/code-facts/broken_tables.js [a statement a table change broke is reported at its line with the CREATE that changed]
// PROVES: devtools/code-facts/broken_tables.js [a changed table that a reference database also holds is judged against the CREATE in the code; what cannot be judged says why]
// PROVES: devtools/code-facts/fields.js [a field that lost its writer is reported at each line that reads it; a field nobody reads goes clean]
// ISSUE it proves or disproves: removing the line that sets a shared-object field said nothing about the lines that still read it.
// HOW:   (1) a planted tree in a temp git repo, one change per case, each judged by `broken` against the commit; the reader lines it reports are
//        checked against an INDEPENDENT side, a plain text search of the planted files. (2) the REAL tree: a real field's writers taken away in
//        memory must report exactly that field's own read sites, counted from the index's raw sites. (3) red controls: the same index on both
//        sides must see nothing (the verdict comes from the difference), and the kit's own sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const { Witness } = require(path.join(ROOT, 'witness_kit', 'contract'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_broken_'));
process.env.CODE_FACTS_CACHE = path.join(tmp, 'cache');   // the witness keeps its base indexes to itself
const F = require('../fields.js');
const say = s => console.log(s);

// '@' stands for the shared object's local name in every planted string: spelled out, the index would take these strings for real fields (W-CODEFACTS-APPDEF)
const at = o => typeof o === 'string' ? o.replace(/@/g, 'A') : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, at(v)]));
const BASE = at({
  'viewer/a.js': 'function setupA(@) {\n  @.count = 1;\n  @.spare = 2;\n  @.draw = function () { return @.count; };\n  @.viaLocal = 3;\n}\n',
  'viewer/c.js': 'function useC() { var q = window.' + 'APP; return q.viaLocal; }\n',   // O7 (bim-ootb #4294): the object under another local name
  'viewer/b.js': 'function setupB(@) {\n  if (@.count > 0) @.draw();\n}\n',
  'viewer/tests/t.js': 'function setupT(@) {\n  console.log(@.spare);\n}\n'
});
// R5: a planted schema and its readers, beside the field cases; the tables are named so that no reference database of this machine can hold them
const q = (...a) => a.join('\n') + '\n', TABLES = {
  'viewer/db.js': q("function makeDb(db) {", "  db.run('CREATE TABLE zzw_task (guid TEXT, name TEXT, cost REAL)');", "  db.run('CREATE TABLE zzw_room (guid TEXT, area REAL)');", "  db.run('CREATE TABLE IF NOT EXISTS zzw_two (guid TEXT, level TEXT)');", "}"),
  'viewer/a0.js': q("function makeTwo(db) {", "  db.run('CREATE TABLE IF NOT EXISTS zzw_two (guid TEXT, level TEXT)');", "}", "function two(db) {", "  db.exec('SELECT level FROM zzw_two');", "}"),
  'viewer/q.js': q("function readAll(db) {", "  db.exec('SELECT name, cost FROM zzw_task');", "  db.exec('SELECT guid FROM zzw_task');", "  db.run('UPDATE zzw_task SET cost = ? WHERE guid = ?', [1, 'a']);", "}",
    "function saveTask(db) {", "  DictSave.insert(db, 'zzw_task', { guid: 'a', cost: 2 });", "}", "function rooms(db) {", "  db.run('INSERT INTO zzw_room VALUES (?, ?)', ['a', 1]);", "  db.exec('SELECT area FROM zzw_room');", "  db.exec('SELECT x FROM zzw_nowhere');", "}"),
  'viewer/extra.js': q("function extra(db, dir) {", "  db.exec('SELECT area, guid FROM zzw_room');", "  db.exec('SELECT cost FROM zzw_task ORDER BY guid ' + dir);", "}"),
  '.gitignore': 'report/\n' };
Object.assign(BASE, TABLES);
const tree = path.join(tmp, 'tree');
const put = files => { for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(tree, f)), { recursive: true }); fs.writeFileSync(path.join(tree, f), text); } };
const git = (...a) => cp.execFileSync('git', ['-C', tree, ...a], { encoding: 'utf8' });
/** The independent side: every line of the planted files that names A.<field>, but for the line that sets it. */
const textSearch = (files, field) => Object.entries(files).flatMap(([f, text]) => text.split('\n').map((l, i) => [f, i + 1, l])
  .filter(x => new RegExp('\\bA\\.' + field + '\\b(?!\\s*=[^=])').test(x[2])).map(x => x[0] + ':' + x[1])).sort();

const CASES = [
  { name: 'nothing changed', edit: f => f, verdict: 'CLEAN', rows: [] },
  { name: 'the line that sets a read field is removed', edit: f => Object.assign({}, f, { 'viewer/a.js': f['viewer/a.js'].replace(at('  @.count = 1;\n'), at('')) }), verdict: 'BROKEN', field: 'count', kind: 'lost-writer', was: 'viewer/a.js:2' },
  { name: 'a field only a test reads is removed', edit: f => Object.assign({}, f, { 'viewer/a.js': f['viewer/a.js'].replace(at('  @.spare = 2;\n'), at('')) }), verdict: 'TESTS-ONLY', field: 'spare', kind: 'lost-writer', was: 'viewer/a.js:3' },
  { name: 'a new read of a name nothing sets', edit: f => Object.assign({}, f, { 'viewer/b.js': f['viewer/b.js'].replace(at('@.draw();'), at('@.draw(@.cuont);')) }), verdict: 'BROKEN', field: 'cuont', kind: 'no-writer', was: '' },
  { name: 'a function and its only call are removed together', edit: f => Object.assign({}, f, { 'viewer/a.js': f['viewer/a.js'].replace(at('  @.draw = function () { return @.count; };\n'), at('')), 'viewer/b.js': f['viewer/b.js'].replace(at(' @.draw();'), at(' void 0;')) }), verdict: 'CLEAN', rows: [], gone: 1 },
  { name: 'the writer of a field read only through another local name of the object is removed', edit: f => Object.assign({}, f, { 'viewer/a.js': f['viewer/a.js'].replace(at('  @.viaLocal = 3;\n'), at('')) }), verdict: 'BROKEN', field: 'viaLocal', kind: 'lost-writer', was: 'viewer/a.js:5', rows: ['viewer/c.js:1'] }
];

(async function main() {
  fs.mkdirSync(tree); put(BASE); git('init', '-q'); git('add', '-A'); git('-c', 'user.name=w', '-c', 'user.email=w@w', 'commit', '-q', '-m', 'base');
  const rows = CASES.map(c => {
    const files = c.edit(BASE); put(files);
    const r = F.broken({ root: tree, base: 'HEAD' }), got = r.rows.map(x => x.File + ':' + x.Line).sort(), want = c.rows || textSearch(files, c.field);
    put(BASE);
    const row = { case: c.name, verdict: r.stats.verdict, want_verdict: c.verdict, reported: got.join(' '), text_search: want.join(' '), same_lines: got.join(' ') === want.join(' '),
      kind_ok: r.rows.every(x => x.Field === c.field && x.Kind === c.kind && x.WasSetAt === c.was), gone_ok: c.gone == null || r.stats.gone === c.gone, line: F.brokenLine(r) };
    say('  case ' + JSON.stringify(row)); return row;
  });
  // the planted tree's own never-read list: `spare` (read by the test only), and nothing else
  const u = F.unread({ root: tree }), unreadOk = u.rows.length === 1 && u.rows[0].Field === 'spare' && u.rows[0].TestReads === 1;
  say('  unread ' + JSON.stringify(u.rows));
  // O7 red: the index without the alias rule (APPSURF_NO_ALIAS=1) does not see the reader through `q.`: the field is called never read, and its lost writer reports nothing
  process.env.APPSURF_NO_ALIAS = '1';
  const uOff = F.unread({ root: tree }), aliasCase = CASES[CASES.length - 1]; put(aliasCase.edit(BASE)); const bOff = F.broken({ root: tree, base: 'HEAD' }); put(BASE);
  delete process.env.APPSURF_NO_ALIAS;
  const aliasRed = uOff.rows.some(x => x.Field === 'viaLocal') && !u.rows.some(x => x.Field === 'viaLocal') && bOff.rows.length === 0;
  say('  alias red: without the rule, never-read=' + JSON.stringify(uOff.rows.map(x => x.Field)) + ' and the lost writer reports ' + bOff.rows.length + ' row(s)');

  // R9a: a file git ignores is not code; a new file git does not ignore is. Red: the folder walk (APPSURF_WALK=1) reads the ignored one
  const reads = n => at('function useIt(@) { return @.' + n + '; }\n');
  put({ 'report/index.html': '<script>' + reads('zzzIgnored') + '</script>\n' }); const gIgn = F.broken({ root: tree, base: 'HEAD' });
  process.env.APPSURF_WALK = '1'; const gWalk = F.broken({ root: tree, base: 'HEAD' }); delete process.env.APPSURF_WALK;
  put({ 'viewer/fresh.js': reads('zzzFresh') }); const gNew = F.broken({ root: tree, base: 'HEAD' });
  fs.rmSync(path.join(tree, 'report'), { recursive: true }); fs.rmSync(path.join(tree, 'viewer', 'fresh.js'));
  const listOk = gIgn.stats.verdict === 'CLEAN' && gNew.rows.length === 1 && gNew.rows[0].Field === 'zzzFresh', listRed = gWalk.rows.some(x => x.Field === 'zzzIgnored');
  say('  file list ' + JSON.stringify({ ignored_file: gIgn.stats.verdict, new_file: gNew.rows.map(x => x.File + ':' + x.Field), red_walk: gWalk.rows.map(x => x.File + ':' + x.Field) }));

  // R5 the table side. The lines wanted are a plain text search of the planted readers for the column / table the case takes away, but for what the case names as excepted
  const BT = require('../broken_tables.js'), names = (files, word) => Object.entries(files).filter(([f]) => /q\.js$|extra\.js$/.test(f)).flatMap(([f, t]) => t.split('\n').map((l, i) => [f + ':' + (i + 1), l])).filter(x => new RegExp('\\b' + word + '\\b').test(x[1])).map(x => x[0]).sort();
  const swap = (f, a, b) => files => { if (!files[f].includes(a)) throw new Error('the planted text is not in ' + f + ': ' + a); return Object.assign({}, files, { [f]: files[f].replace(a, b) }); };
  const noCost = swap('viewer/db.js', ', cost REAL', ''), holds = path.join(tmp, 'holds.db');
  { const SQL = await require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('sql.js'))(), d = new SQL.Database(); d.exec('CREATE TABLE zzw_task (guid TEXT, name TEXT, cost REAL)'); fs.writeFileSync(holds, Buffer.from(d.export())); d.close(); }
  const TCASES = [
    { name: 'nothing changed', edit: f => f, verdict: 'CLEAN', want: () => [] },
    { name: 'a CREATE loses a column four statements name (one through DictSave, one with a run-time part)', edit: noCost, fields: true, verdict: 'BROKEN', want: f => names(f, 'cost'), n: 4, ddl: 'viewer/db.js:2', ddlSays: 'lost: cost', dictSave: 1 },
    { name: 'a table is renamed', edit: swap('viewer/db.js', 'zzw_room', 'zzw_space'), verdict: 'BROKEN', want: f => names(f, 'zzw_room'), n: 3, ddl: 'viewer/db.js:3', ddlSays: 'makes zzw_space now' },
    { name: 'one of the four is fixed in the same change', edit: f => swap('viewer/q.js', 'SELECT name, cost FROM', 'SELECT name FROM')(noCost(f)), verdict: 'BROKEN', want: f => names(f, 'cost'), n: 3, ddl: 'viewer/db.js:2' },
    { name: 'a statement is edited in the same change and is still wrong', edit: f => swap('viewer/q.js', 'SELECT name, cost FROM', 'SELECT guid, cost FROM')(noCost(f)), verdict: 'BROKEN', want: f => names(f, 'cost'), n: 4, ddl: 'viewer/db.js:2', edited: 1 },
    { name: 'a CREATE gains a column: an INSERT that names none has the wrong count', edit: swap('viewer/db.js', 'area REAL)', 'area REAL, level TEXT)'), verdict: 'BROKEN', want: f => names(f, 'VALUES'), n: 1, ddl: 'viewer/db.js:3', saidRe: /3 columns but 2 values/ },
    { name: 'a CREATE moves to a new file (not yet added), a reader\'s file is deleted', edit: f => { const g = swap('viewer/db.js', "  db.run('CREATE TABLE zzw_room (guid TEXT, area REAL)');\n", '')(f); g['viewer/db2.js'] = q('function makeRooms(db) {', "  db.run('CREATE TABLE zzw_room (guid TEXT, area REAL)');", '}'); return g; }, drop: ['viewer/extra.js'], verdict: 'CLEAN', want: () => [] },
    { name: 'another file\'s own CREATE of the table is left as it was', edit: swap('viewer/db.js', 'zzw_two (guid TEXT, level TEXT)', 'zzw_two (guid TEXT)'), verdict: 'INCONCLUSIVE', want: () => [], hidden: 1 },
    { name: 'a reference database holds the table the CREATE changed: judged against the code\'s own CREATE (R5b)', edit: noCost, refs: [holds], verdict: 'BROKEN', want: f => names(f, 'cost'), n: 4, ddl: 'viewer/db.js:2', ddlSays: 'lost: cost', dictSave: 1 }
  ];
  const tRows = [];
  for (const c of TCASES) {
    const files = c.edit(Object.assign({}, BASE)); put(files); (c.drop || []).forEach(f => fs.rmSync(path.join(tree, f)));
    const r = await BT.brokenTables({ root: tree, base: 'HEAD', refs: c.refs || [] }), fieldSide = c.fields ? F.broken({ root: tree, base: 'HEAD' }).stats.verdict : '';
    put(BASE); fs.rmSync(path.join(tree, 'viewer', 'db2.js'), { force: true });
    const got = r.rows.map(x => x.File + ':' + x.Line).sort(), want = c.want(files);
    const row = { case: c.name, verdict: r.stats.verdict, want_verdict: c.verdict, reported: got.join(' '), text_search: want.join(' '), same_lines: got.join(' ') === want.join(' ') && got.length === (c.n || 0),
      ddl_ok: r.rows.every(x => x.DdlAt === c.ddl && (!c.ddlSays || x.Ddl.includes(c.ddlSays)) && x.Said && (!c.saidRe || c.saidRe.test(x.Said))), counts_ok: r.stats.already_unknown === 1 && r.stats.edited === (c.edited || 0) && r.stats.not_judged === (c.hidden || 0) && (c.dictSave == null || r.stats.dict_save === c.dictSave), field_side: fieldSide, line: BT.line(r) };
    r.rows.forEach(x => say('    ' + BT.say(x))); r.hidden.forEach(x => say('    ' + BT.sayHidden(x))); say('  table case ' + JSON.stringify(row)); tRows.push(row);
  }
  const tablesOk = tRows.every(r => r.verdict === r.want_verdict && r.same_lines && r.ddl_ok && r.counts_ok), tablesRed = tRows[1].field_side === 'CLEAN';   // red: the field-only `broken` sees nothing of a lost column

  // R5b: a tree of its own, every table of it held by a planted reference database too (`only_ref` stands in that copy alone). The lines wanted: the same plain text search
  const treeH = path.join(tmp, 'treeH'), putH = files => { for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(treeH, f)), { recursive: true }); fs.writeFileSync(path.join(treeH, f), text); } }, refH = path.join(tmp, 'ref'), heldDb = path.join(refH, 'held.db');
  const HELD = { 'viewer/db.js': q("function makeAll(db) {", "  db.run('CREATE TABLE zzh_task (guid TEXT, name TEXT, cost REAL)');", "  db.run('CREATE TABLE zzh_quiet (guid TEXT, level TEXT)');", "  db.run('CREATE TABLE zzh_twice (guid TEXT, level TEXT)');", "  db.run('CREATE TABLE zzh_copy AS SELECT guid, level FROM zzh_quiet');", "  db.run('ALTER TABLE zzh_alter ADD COLUMN level TEXT');", "}", "function makeAgain(db) {", "  db.run('CREATE TABLE IF NOT EXISTS zzh_quiet (guid TEXT, level TEXT)');", "}",
      "function makeGone(db) {", "  db.run('CREATE TABLE zzh_gone (guid TEXT)');", "}", "function makeRun(db, cols) {", "  db.run('CREATE TABLE zzh_run (guid TEXT, level TEXT, ' + cols + ')');", "}", "function makeBoot(db, cols) {", "  db.run('CREATE TABLE zzh_boot (guid TEXT, level TEXT, ' + cols + ')');", "}"),
    'viewer/a0.js': q("function makeTwice(db) {", "  db.run('CREATE TABLE zzh_twice (guid TEXT, level TEXT)');", "}"),
    'common/shared.js': q("function makeShared(db) {", "  db.run('CREATE TABLE zzh_shared (guid TEXT, colour TEXT)');", "}"),
    'viewer/modules.json': JSON.stringify({ modules: { 'viewer/q.js': { owner: 'w', deps: ['common/shared.js'] } } }) + '\n',
    'viewer/q.js': q("function readTask(db) {", "  db.exec('SELECT name, cost FROM zzh_task');", "  db.exec('SELECT guid FROM zzh_task');", "  db.run('UPDATE zzh_task SET cost = ? WHERE guid = ?', [1, 'a']);", "}", "function saveTask(db) {", "  DictSave.insert(db, 'zzh_task', { guid: 'a', cost: 2 });", "}",
      "function others(db) {", "  db.exec('SELECT level FROM zzh_quiet');", "  db.exec('SELECT level FROM zzh_twice');", "  db.exec('SELECT level FROM zzh_copy');", "  db.exec('SELECT level FROM zzh_alter');", "  db.exec('SELECT guid FROM zzh_gone');", "  db.exec('SELECT level FROM zzh_run');", "  db.exec('SELECT level FROM zzh_boot');", "  db.exec('SELECT colour FROM zzh_shared');", "}"),
    'viewer/extra.js': q("function onlyRef(db) {", "  db.exec('SELECT only_ref FROM zzh_task');", "}") };
  { const SQL = await require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('sql.js'))(), d = new SQL.Database(); fs.mkdirSync(path.join(refH, 'erp'), { recursive: true });
    d.exec('CREATE TABLE zzh_task (guid TEXT, name TEXT, cost REAL, only_ref TEXT); CREATE TABLE zzh_quiet (guid TEXT, level TEXT); CREATE TABLE zzh_twice (guid TEXT, level TEXT); CREATE TABLE zzh_copy (guid TEXT, level TEXT); CREATE TABLE zzh_alter (guid TEXT, level TEXT); CREATE TABLE zzh_gone (guid TEXT); CREATE TABLE zzh_run (guid TEXT, level TEXT); CREATE TABLE zzh_shared (guid TEXT, colour TEXT)'); fs.writeFileSync(heldDb, Buffer.from(d.export())); d.close();
    const seed = new SQL.Database(); seed.exec('CREATE TABLE zzh_seed (pad BLOB); INSERT INTO zzh_seed VALUES (zeroblob(200000))'); fs.writeFileSync(path.join(refH, 'erp', 'ad_seed.db'), Buffer.from(seed.export())); seed.close();
    fs.writeFileSync(path.join(refH, 'erp', 'ws_kernel.js'), "module.exports = { load: async () => { const SQL = await require(process.env.SQLJS)(), d = new SQL.Database(); d.exec('CREATE TABLE zzh_seed (pad BLOB); CREATE TABLE zzh_boot (guid TEXT, level TEXT)'); return { q: s => { const r = d.exec(s)[0]; return r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))); } }; } };\n"); }
  const refs = [heldDb, path.join(refH, 'erp', 'ad_seed.db')], less = swap('viewer/db.js', ', cost REAL', '');
  // own = tables judged by the code's own CREATE · refuses = statements that keep the reference's word · why = the one `not judged` row's reason (null = no such row)
  const HCASES = [
    { name: 'nothing changed', edit: f => f, verdict: 'CLEAN', word: null, own: 0 },
    { name: 'a table nobody created before is added: no held table is touched', edit: f => Object.assign({}, f, { 'viewer/new.js': q("function makeNew(db) {", "  db.run('CREATE TABLE zzh_new (guid TEXT)');", "}") }), drop: 'viewer/new.js', verdict: 'CLEAN', word: null, own: 0 },
    { name: 'a held table loses a column three statements name; a fourth names what only the reference has', edit: less, verdict: 'BROKEN', word: 'cost', n: 3, own: 1, refuses: 1, why: /1 statement\(s\) name something only held\.db has/ },
    { name: 'the same held table is renamed: every reader', edit: swap('viewer/db.js', 'zzh_task (', 'zzh_job ('), verdict: 'BROKEN', word: 'zzh_task', n: 5, own: 1, refuses: 0, why: null },
    { name: 'one of the three is fixed in the same change', edit: f => swap('viewer/q.js', 'SELECT name, cost FROM', 'SELECT name FROM')(less(f)), verdict: 'BROKEN', word: 'cost', n: 2, own: 1, refuses: 1, why: /only held\.db has/ },
    { name: 'the statement that names what only the reference has is edited too: not this change\'s', edit: f => swap('viewer/extra.js', 'SELECT only_ref FROM', 'SELECT only_ref, guid FROM')(less(f)), verdict: 'BROKEN', word: 'cost', n: 3, own: 1, refuses: 0, why: null },
    { name: 'a held table gains a column: its readers stand', edit: swap('viewer/db.js', 'cost REAL)', 'cost REAL, unit TEXT)'), verdict: 'CLEAN', word: null, own: 1, refuses: 1, why: null },
    { name: 'a shared file\'s CREATE loses a column an app reads', edit: swap('common/shared.js', ', colour TEXT', ''), verdict: 'BROKEN', word: 'colour', n: 1, own: 2, refuses: 0, why: null },
    { name: 'two files create it and one is left as it was', edit: swap('viewer/db.js', 'zzh_twice (guid TEXT, level TEXT)', 'zzh_twice (guid TEXT)'), verdict: 'INCONCLUSIVE', word: null, own: 1, why: /the CREATE in viewer\/a0\.js makes the table/ },
    { name: 'one file creates it twice and the first is left as it was', edit: swap('viewer/db.js', 'EXISTS zzh_quiet (guid TEXT, level TEXT)', 'EXISTS zzh_quiet (guid TEXT)'), verdict: 'INCONCLUSIVE', word: null, own: 1, why: /another CREATE of it in the same file \(viewer\/db\.js:3\)/ },
    { name: 'a CREATE put together at run time', edit: swap('viewer/db.js', 'zzh_run (guid TEXT, level TEXT,', 'zzh_run (guid TEXT,'), verdict: 'INCONCLUSIVE', word: null, own: 0, why: /put together at run time/ },
    { name: 'a table only the ERP\'s start creates', edit: swap('viewer/db.js', 'zzh_boot (guid TEXT, level TEXT,', 'zzh_boot (guid TEXT,'), verdict: 'INCONCLUSIVE', word: null, own: 0, why: /only the ERP's start creates it/ },
    { name: 'a CREATE … AS SELECT', edit: swap('viewer/db.js', 'AS SELECT guid, level FROM', 'AS SELECT guid FROM'), verdict: 'INCONCLUSIVE', word: null, own: 0, why: /cannot run its CREATE on its own/ },
    { name: 'a table the code only alters', edit: swap('viewer/db.js', "  db.run('ALTER TABLE zzh_alter ADD COLUMN level TEXT');\n", ''), verdict: 'INCONCLUSIVE', word: null, own: 0, why: /only an ALTER/ },
    { name: 'the CREATE is taken out and the reference still holds the table', edit: swap('viewer/db.js', "  db.run('CREATE TABLE zzh_gone (guid TEXT)');\n", ''), verdict: 'INCONCLUSIVE', word: null, own: 0, why: /creates it no more/ }
  ];
  fs.mkdirSync(treeH); putH(HELD); { const g = (...a) => cp.execFileSync('git', ['-C', treeH, ...a], { encoding: 'utf8' }); g('init', '-q'); g('add', '-A'); g('-c', 'user.name=w', '-c', 'user.email=w@w', 'commit', '-q', '-m', 'base'); }
  const hRows = [], seen = r => r.rows.map(x => x.File + ':' + x.Line).sort().join(' ');
  for (const c of HCASES) {
    const files = c.edit(Object.assign({}, HELD)); putH(files); const r = await BT.brokenTables({ root: treeH, base: 'HEAD', refs });
    process.env.BROKEN_TABLES_OWN = '0'; const old = c.own ? await BT.brokenTables({ root: treeH, base: 'HEAD', refs }) : null; delete process.env.BROKEN_TABLES_OWN;   // red: the rule before R5b
    putH(HELD); if (c.drop) fs.rmSync(path.join(treeH, c.drop));
    const want = c.word ? names(files, c.word) : [], s = r.stats, row = { case: c.name, verdict: s.verdict, reported: seen(r), text_search: want.join(' '), not_judged: r.hidden.map(h => h.Table + ': ' + h.Why), old_rule: old ? old.stats.verdict + ' sites=' + old.stats.sites : '',
      ok: s.verdict === c.verdict && seen(r) === want.join(' ') && want.length === (c.n || 0) && s.own_judged === c.own && (c.refuses == null || s.own_refuses === c.refuses) && (c.why ? r.hidden.length === 1 && c.why.test(r.hidden[0].Why) : r.hidden.length === 0), old_blind: !old || old.stats.sites === 0 };
    r.rows.forEach(x => say('    ' + BT.say(x))); r.hidden.forEach(x => say('    ' + BT.sayHidden(x))); say('  held case ' + JSON.stringify(row)); say('    ' + BT.line(r)); hRows.push(row);
  }
  const heldOk = hRows.length === HCASES.length && hRows.every(r => r.ok), heldRed = hRows.every(r => r.old_blind) && hRows[2].old_rule.startsWith('INCONCLUSIVE');

  // the comb on a planted tree of its own: one field per class, then the cut is written and judged by `broken`
  const C = require('../comb.js'), tree2 = path.join(tmp, 'tree2'), put2 = files => { for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(tree2, f)), { recursive: true }); fs.writeFileSync(path.join(tree2, f), text); } };
  const COMB = at({ 'viewer/c.js': 'function setupC(@) {\n  @.plain = 1;\n  @.kept = 2; @.plainTwo = [1, 2];\n  @.fromCall = make();\n  @.fn = function () { return 1; };\n  @.quoted = 3;\n  @.commented = make();\n  @.baselined = make();\n  @.aliased = make();\n  @.tested = 4;\n  if (x) @.body = 5;\n  use(@.kept);\n}\n',
    'viewer/d.js': 'var names = [\'quoted\'];   // the old A.commented value, and \'commented\' as a word\n/* A.commented again */\nfunction go(a) { return a.aliased; }\n', 'viewer/tests/baselines/s.json': '["baselined"]\n', 'viewer/fx_e.js': 'function setupE(@) {\n  @.inFence = 1;\n}\n', 'viewer/tests/t.js': 'function setupT(@) {\n  console.log(@.tested);\n}\n' });
  const WANT = { plain: 'CUT', plainTwo: 'CUT', fromCall: 'the value comes from a call', fn: 'a function nobody calls', quoted: 'named elsewhere in this repo', commented: 'the value comes from a call', baselined: "named only by a test or a test's baseline", aliased: 'named elsewhere in this repo', tested: 'read by a test', body: 'the write is the whole body of an if or a loop', inFence: 'fenced' };
  fs.mkdirSync(tree2); put2(COMB); cp.execFileSync('git', ['-C', tree2, 'init', '-q']); cp.execFileSync('git', ['-C', tree2, 'add', '-A']); cp.execFileSync('git', ['-C', tree2, '-c', 'user.name=w', '-c', 'user.email=w@w', 'commit', '-q', '-m', 'base']);
  const dry = C.comb({ root: tree2 }), classOf = Object.fromEntries(dry.rows.map(r => [r.Field, r.Class])), classesOk = Object.keys(WANT).every(k => classOf[k] === WANT[k]) && dry.rows.length === Object.keys(WANT).length;
  const wet = C.comb({ root: tree2, write: true }), after = fs.readFileSync(path.join(tree2, 'viewer/c.js'), 'utf8');
  const textOk = after === at(COMB['viewer/c.js'].replace(/A\./g, '@.')).replace(at('  @.plain = 1;\n'), '').replace(at(' @.plainTwo = [1, 2];'), ''), bc = F.broken({ root: tree2, base: 'HEAD' });
  const combOk = classesOk && textOk && wet.stats.written === 1 && bc.stats.verdict === 'CLEAN' && bc.stats.gone === 2 && bc.stats.lost_writer === 0;
  say('  comb ' + JSON.stringify({ classes: classOf, classes_ok: classesOk, text_ok: textOk, line: C.line(wet.stats), after_cut: F.brokenLine(bc) }));
  // red: a cut that takes a READ field (the rule "nobody reads it" left out) is caught by `broken`
  put2(Object.assign({}, COMB, { 'viewer/c.js': at(COMB['viewer/c.js'].replace(/A\./g, '@.')).replace(at('  @.kept = 2;'), ' ') })); const redCut = F.broken({ root: tree2, base: 'HEAD' }).stats.verdict === 'BROKEN';

  // O5 + O1b (bim-ootb #4279), a planted tree of its own: the KEEP mark, and a function defined in two files of one app
  const tree3 = path.join(tmp, 'tree3'), put3 = files => { for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(tree3, f)), { recursive: true }); fs.writeFileSync(path.join(tree3, f), text); } };
  const MARK = '   // KEEP: read from the console when a bake stalls', KEEP = at({ 'viewer/k.js': 'function setupK(@) {\n  @.probe = 1;' + MARK + '\n  @.empty = 2;   // KEEP:\n  // KEEP: a note about the next line is not a mark of it\n  @.above = 3;\n  @.inString = \'// KEEP: not a comment\';\n  @.fnKept = function () { return 1; };   // KEEP: a hook the film script calls\n}\n',
    'viewer/m.js': 'function setupM(@) {\n  @.twice = function () { return 1; };\n  @.once = function () { return 1; };\n}\n', 'viewer/n.js': 'function setupN(@) {\n  @.twice = function () { return 2; };\n  @.once = 5;\n  use(@.twice, @.once);\n}\n' });
  const WANT3 = { probe: 'kept', empty: 'KEEP with no reason', above: 'CUT', inString: 'CUT', fnKept: 'kept' };
  fs.mkdirSync(tree3); put3(KEEP); cp.execFileSync('git', ['-C', tree3, 'init', '-q']); cp.execFileSync('git', ['-C', tree3, 'add', '-A']); cp.execFileSync('git', ['-C', tree3, '-c', 'user.name=w', '-c', 'user.email=w@w', 'commit', '-q', '-m', 'base']);
  const k1 = C.comb({ root: tree3 }), class3 = Object.fromEntries(k1.rows.map(r => [r.Field, r.Class])), why3 = (k1.rows.find(r => r.Field === 'probe') || {}).Detail;
  const twice = C.definedTwice(tree3, F.sitesOf(tree3)), twiceOk = twice.length === 1 && twice[0].Field === 'twice' && twice[0].App === 'viewer' && twice[0].Files.length === 2;
  const uline = String(cp.spawnSync(process.execPath, [path.join(__dirname, '..', 'code-facts.js'), 'unread', '--root', tree3], { encoding: 'utf8', input: '' }).stdout).split('\n').find(l => /^§UNREAD /.test(l)) || '';
  C.comb({ root: tree3, write: true }); const kAfter = fs.readFileSync(path.join(tree3, 'viewer/k.js'), 'utf8'), kText = /\.probe = 1;/.test(kAfter) && /\.fnKept = function/.test(kAfter) && /\.empty = 2;/.test(kAfter) && !/\.above = 3;/.test(kAfter) && !/\.inString = /.test(kAfter);
  put3({ 'viewer/k.js': KEEP['viewer/k.js'].replace(MARK, '') }); const keepRed = MARK.length > 0 && C.comb({ root: tree3 }).rows.some(r => r.Field === 'probe' && r.Class === 'CUT');   // red: without the mark the same field is CUT
  const keepOk = Object.keys(WANT3).every(k => class3[k] === WANT3[k]) && k1.rows.length === Object.keys(WANT3).length && why3 === 'read from the console when a bake stalls' && kText && / kept=2 unexplained=3 defined_twice=1(?: |$)/.test(uline);
  say('  keep ' + JSON.stringify({ classes: class3, reason: why3, kept_lines_stay: kText, without_the_mark_cut: keepRed, defined_twice: twice, unread_line: uline }));

  // the terminal verb: a path after the flag narrows the comb (a flag that swallowed the path would comb the whole tree)
  put(BASE); const cli = a => String(cp.spawnSync(process.execPath, [path.join(__dirname, '..', 'code-facts.js'), 'unread', '--reasons'].concat(a, ['--root', tree]), { encoding: 'utf8', input: '' }).stdout);
  const nOf = t => { const m = /§COMB set_never_read=(\d+)/.exec(t); return m ? Number(m[1]) : -1; }, whole = nOf(cli([])), narrowed = nOf(cli(['viewer/b.js'])), cliOk = whole === 1 && narrowed === 0;
  say('  cli unread --reasons: whole_tree=' + whole + ' under_viewer/b.js=' + narrowed);

  // (O4) the add-on's level: the REGISTERED commands, through the editor stub, on the planted tree (it gets the marker file and a link to the tools)
  put(BASE); fs.mkdirSync(path.join(tree, 'internal'), { recursive: true }); fs.writeFileSync(path.join(tree, 'internal', 'APP_SURFACE.md'), ''); fs.symlinkSync(path.join(ROOT, 'devtools'), path.join(tree, 'devtools'));
  const stub = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(tree), EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts');
  require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } });
  const shownOf = name => [...stub.reg.diags[name].m.entries()].flatMap(([f, ds]) => ds.map(d => path.relative(tree, f).split(path.sep).join('/') + ':' + (d.range.start.line + 1) + ':' + d.severity)).sort();
  const press = id => stub.reg.commandFns[id]();
  put(CASES[1].edit(BASE)); const libLines = F.broken({ root: tree, base: 'HEAD' }).rows.map(x => x.File + ':' + x.Line + ':0').sort();   // 0 = Error
  await press('codeFacts.whatBroke'); const shown = shownOf('code-facts-broken');
  put(CASES[2].edit(BASE)); await press('codeFacts.whatBroke'); const shownTest = shownOf('code-facts-broken');                      // a read in a test: a Warning (1)
  put(BASE); await press('codeFacts.whatBroke'); const shownAfter = shownOf('code-facts-broken');                                    // put back: the list is empty again
  put(noCost(Object.assign({}, BASE))); await press('codeFacts.whatBroke'); const shownSql = shownOf('code-facts-broken'), wantSql = names(BASE, 'cost').map(x => x + ':0');   // R5: the same button, the same list
  const cliT = cp.spawnSync(process.execPath, [path.join(__dirname, '..', 'code-facts.js'), 'broken', '--tables', '--root', tree], { encoding: 'utf8', input: '' }), cliTOk = cliT.status === 1 && /^§BROKEN .* verdict=CLEAN$/m.test(cliT.stdout) && /^§BROKEN_TABLES .* verdict=BROKEN$/m.test(cliT.stdout) && names(BASE, 'cost').every(x => cliT.stdout.includes(x + ': error: '));
  put(BASE); await press('codeFacts.whatBroke'); const sqlCleared = shownOf('code-facts-broken').length === 0, tablesAddon = wantSql.length === 4 && shownSql.join(' ') === wantSql.join(' ') && sqlCleared;
  say('  add-on tables ' + JSON.stringify({ problems: shownSql, wanted: wantSql, cleared: sqlCleared, cli_exit: cliT.status, cli_ok: cliTOk }));
  stub.vscodeStub.window.activeTextEditor = { document: { uri: stub.vscodeStub.Uri.file(path.join(tree, 'viewer', 'a.js')) } };
  await press('codeFacts.unreadHere'); const hints = shownOf('code-facts-unread');                                                   // the planted never-read field, a Hint (3)
  const addonOk = libLines.length === 2 && shown.join(' ') === libLines.join(' ') && shownTest.join(' ') === 'viewer/tests/t.js:2:1' && shownAfter.length === 0 && hints.join(' ') === 'viewer/a.js:3:3';
  say('  add-on ' + JSON.stringify({ lib: libLines, problems: shown, test_only: shownTest, after_put_back: shownAfter, unread_hints: hints, commands: ['codeFacts.whatBroke', 'codeFacts.unreadHere'].filter(c => stub.reg.commands.includes(c)).length }));

  // (2) the real tree: one real field, its writers taken away in memory
  const real = F.sitesOf(ROOT), pick = Object.keys(real).sort().find(n => { const f = F.facts(real[n]); return f.w.length === 1 && real[n].w.length === 1 && f.app.length >= 2; });
  let realOk = false, realRow = null;
  if (pick) {
    const cut = Object.assign({}, real, { [pick]: { w: [], r: real[pick].r.filter(x => !(x[0] === real[pick].w[0][0] && x[3] === real[pick].w[0][4])) } }), j = F.judge(real, cut);
    const raw = real[pick].r.filter(x => !(x[0] === real[pick].w[0][0] && x[3] === real[pick].w[0][4])).length;   // counted from the raw sites, not through facts()
    realOk = j.stats.lost_writer === 1 && j.rows.length === raw && j.rows.every(x => x.Field === pick) && j.stats.verdict === 'BROKEN';
    realRow = { field: pick, read_sites_raw: raw, reported: j.rows.length, verdict: j.stats.verdict };
  }
  say('  real ' + JSON.stringify(realRow) + ' fields=' + Object.keys(real).length);
  // (3) red: the same index on both sides sees nothing, though a writer is gone from both
  const blind = F.judge(real, real).rows.length === 0;

  const T = { type: 'boolean', const: true };
  const res = Witness('BROKEN')
    .population(() => rows)
    .schema({ type: 'object', required: ['case', 'same_lines', 'kind_ok', 'gone_ok'], properties: { same_lines: T, kind_ok: T, gone_ok: T } })
    .invariant('each case gives its verdict', rs => rs.every(r => r.verdict === r.want_verdict))
    .invariant('the never-read list of the planted tree is the one planted field', () => unreadOk)
    .invariant('on the real tree a field with its writer gone reports exactly its own read sites', () => realOk)
    .invariant('the comb gives each planted field its class, cuts only the plain values, and the cut is CLEAN', () => combOk)
    .invariant('the terminal verb combs only under the path it is given', () => cliOk)
    .invariant('a field with // KEEP: <why> on its write is kept with the reason and never cut; no reason, another line, or a string do not keep; without the mark it is CUT', () => keepOk && keepRed)
    .invariant('a function defined in two files of one app is counted once; one defined once is not', () => twiceOk)
    .invariant('the add-on command shows the lib\'s lines in the Problems list, a test read as a warning, and nothing once the change is put back', () => addonOk)
    .invariant('a cut of a field somebody reads is BROKEN (the check sees a wrong cut)', () => redCut)
    .invariant('the same index on both sides reports nothing (the verdict comes from the difference)', () => blind)
    .invariant('a reader through another local name of the object is seen; without the alias rule it is not (the field reads as never read, its lost writer as nothing)', () => aliasRed)
    .invariant('a file git ignores adds no field, a new one git does not ignore does; the folder walk reads the ignored one (red)', () => listOk && listRed)
    .invariant('each table case gives its verdict, its lines, the CREATE that changed and its counts', () => tablesOk)
    .invariant('red: the field-only check says CLEAN on a lost column', () => tablesRed)
    .invariant('R5b: a changed table a reference database also holds is judged against the code\'s own CREATE; what stays unjudged says why', () => heldOk)
    .invariant('R5b red: the rule before it lists none of those lines and says INCONCLUSIVE on the lost column', () => heldRed)
    .invariant('the button and the terminal verb show the table side\'s lines, and nothing once the change is put back', () => tablesAddon && cliTOk)
    .redControl(rs => { rs[1].same_lines = false; return rs; })
    .run(say);
  const ok = res.fail === 0 && rows.length === CASES.length && !!pick && combOk && redCut && cliOk && addonOk && keepOk && keepRed && twiceOk && aliasRed && listOk && listRed && tablesOk && tablesRed && heldOk && heldRed && tablesAddon && cliTOk;
  say('§BROKEN_W cases=' + rows.length + ' same_lines=' + rows.filter(r => r.same_lines).length + '/' + rows.length + ' verdicts=' + rows.filter(r => r.verdict === r.want_verdict).length + '/' + rows.length +
    ' unread_planted=' + (unreadOk ? 'Y' : 'N') + ' alias_reader_red=' + (aliasRed ? 'Y' : 'N') + ' real_field=' + (pick || '-') + ' real_sites=' + (realRow ? realRow.reported + '/' + realRow.read_sites_raw : '-') + ' comb_classes=' + Object.keys(WANT).filter(k => classOf[k] === WANT[k]).length + '/' + Object.keys(WANT).length + ' comb_cut_clean=' + (combOk ? 'Y' : 'N') + ' wrong_cut_caught=' + (redCut ? 'Y' : 'N') + ' keep_classes=' + Object.keys(WANT3).filter(k => class3[k] === WANT3[k]).length + '/' + Object.keys(WANT3).length + ' keep_mark=' + (keepOk ? 'Y' : 'N') + ' keep_red=' + (keepRed ? 'Y' : 'N') + ' defined_twice_planted=' + (twiceOk ? 'Y' : 'N') + ' cli_path_narrows=' + (cliOk ? 'Y' : 'N') + ' addon_problems=' + shown.length + '/' + libLines.length + ' addon_cleared=' + (shownAfter.length === 0 ? 'Y' : 'N') + ' addon_unread_hints=' + hints.length + ' ignored_file=' + (listOk ? 'not_read' : 'READ') + ' ignored_file_red=' + (listRed ? 'Y' : 'N') + ' table_cases=' + tRows.filter(r => r.verdict === r.want_verdict && r.same_lines && r.ddl_ok && r.counts_ok).length + '/' + TCASES.length + ' table_red_fields_only=' + tRows[1].field_side + ' held_cases=' + hRows.filter(r => r.ok).length + '/' + HCASES.length + ' held_red_old_rule=' + hRows[2].old_rule.replace(' ', ':') + ' addon_tables=' + shownSql.length + '/' + wantSql.length + ' cli_tables=' + (cliTOk ? 'Y' : 'N') + ' blind_compare_sees=0:' + (blind ? 'Y' : 'N') +
    ' verdict=' + (!pick ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL'));
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exitCode = !pick ? 2 : ok ? 0 : 1;
})().catch(e => { console.log('§BROKEN_W verdict=FAIL threw: ' + e.message); process.exitCode = 1; });
