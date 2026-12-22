#!/usr/bin/env node
// WITNESS W-DICT-SAVE — the dictionary save (common/dict_save.js): every site moved to it, X of N.
// Spec: bim-compiler prompts/JASAD_ROADMAP.md §G2a (claims A, B, C, planted, red) and §G2b "Decided 3" (table-driven). Issues: bim-ootb #4261, #4265.
// Read the log after every run: exit code is not evidence. Verdict line: §DICT_SAVE_W … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "moving a save from hand-written SQL to the one engine changed what is saved, or hid the writer from the
// Code Dictionary". Three sides, per site: (A) same_rows: the OLD statement on one real SQLite database, the engine with the columns the tree's call
// names on another, the table's schema (schemaOf below says where it is read; the site's row names it), the same values; (B) binding_same: the OLD column → value pairing against the call's, as source text;
// (C) dict_exact: the dictionary built from the tree reads the call EXACT.
// PROVES: common/dict_save.js, scripts/gen_code_dict.js, scripts/dict_save_freeze.js, viewer/grid_overlay.js, viewer/helpers.js, viewer/scene.js, viewer/blue_fold.js, viewer/doc_canvas.js, viewer/find_erp_push.js, viewer/grid_drag.js, viewer/grid_recompose.js, viewer/routewalker.js, viewer/vertex_weld.js, viewer/wizard_classify.js, viewer/wizard_storeys.js
//
// POPULATION: N = the rows of common/tests/dict_save_sites.json (each written by scripts/dict_save_freeze.js from the tree BEFORE its move, and re-read here from
// that commit when it is in the clone). A second N = every engine call the tree holds outside tests: a call with no frozen row FAILS (nothing moves unproved).
// A hand-written row save left beside a moved one (same file, same table) FAILS unless the file's `stays` list names it with its reason.
// The verbs and forms are also proved on fixtures: a hand-written save and its engine call, through the same three judges.
// RED CONTROLS: an engine that drops the last column · one that drops a SET column of an update · a prepared statement with a column missing · two values swapped at
// one site · two names swapped in a column list · the call spelled so the dictionary's rule does not fire · the kit's own row sabotage.
// No browser, no building DB. --sites <file> judges another list (an empty one must read INCONCLUSIVE); --log <file> keeps the lines.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js');
const { Witness } = require('../../witness_kit/contract');
const gen = require('../../scripts/gen_code_dict.js'), freeze = require('../../scripts/dict_save_freeze.js');
const DictSave = require('../dict_save.js');
const ROOT = paths.ootb(), PILOT = 'saved_sections', PILOT_FILE = 'viewer/grid_overlay.js', arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const LIST = JSON.parse(fs.readFileSync(arg('--sites') || path.join(ROOT, freeze.FILE), 'utf8')), SITES = LIST.sites, STAYS = LIST.stays || [], SEED = 'erp/ad_seed.db';
const lines = [], say = l => { lines.push(l); console.log(l); };
const handleOf = c => 'DictSave.' + (c.via === 'prepare' ? 'prepare' : c.verb), engineRow = a => /^DictSave\./.test(a.handle);

/** The names an OLD statement pairs with its values, by position (a plain text read, not the engine); all = the table's own columns, for an insert that names none. */
function oldNames(sql, all) {
  const names = (s, sep) => s.split(sep).map(c => c.replace(/\s*=\s*\?\s*$/, '').trim());
  const ins = /^INSERT\b.*?\bINTO\s+\w+\s*(?:\(([^)]*)\)\s*)?VALUES/i.exec(sql); if (ins) return { cols: ins[1] ? names(ins[1], ',') : all, where: [] };
  const up = /\bSET\s+(.+?)\s+WHERE\s+(.+)$/i.exec(sql); if (up) return { cols: names(up[1], ','), where: names(up[2], /\s+AND\s+/i) };
  const wh = /\bWHERE\s+(.+)$/i.exec(sql); return { cols: wh ? names(wh[1], /\s+AND\s+/i) : [], where: [] };
}
/** The schema a site is proved against, the first of: the table's CREATE / ALTER in the same file · its ONE CREATE in the app's files · for a table the app never creates, its
 *  definition in the tracked ERP seed (seed: table name → CREATE). Two CREATEs that differ in columns are no schema. Never a building database (CI has none). */
function schemaOf(SQL, access, file, table, seed) {
  const all = access.filter(a => a.table === table && a.mode === 'DDL' && a.file.split('/')[0] === file.split('/')[0] && /^(?:CREATE\s+TABLE|ALTER\s+TABLE)/i.test(a.sql)).sort((x, y) => x.file === y.file ? x.line - y.line : x.file < y.file ? -1 : 1);
  const create = a => /^CREATE/i.test(a.sql), own = all.filter(a => a.file === file), app = all.filter(create), inFile = own.some(create);
  const from = inFile ? 'same file' : app.length ? app.map(a => a.file + ':' + a.line).join(' = ') : seed.has(table) ? SEED : null;
  const ddl = inFile ? own.map(a => a.sql) : app.length ? app.map(a => a.sql) : seed.has(table) ? [seed.get(table)] : [], seen = new Set(), use = [];
  for (const s of ddl) { if (!/^CREATE/i.test(s)) { use.push(s); continue; } const d = new SQL.Database(); d.run(s); seen.add(JSON.stringify(d.exec(`PRAGMA table_info(${table})`)[0].values)); d.close(); if (seen.size === 1 && !use.length) use.push(s); }
  if (seen.size !== 1) return null;
  const d = new SQL.Database(); use.forEach(s => d.run(s)); const info = d.exec(`PRAGMA table_info(${table})`)[0].values.map(r => ({ name: r[1], type: String(r[2]).toUpperCase(), notNull: !!r[3], pk: !!r[5] })); d.close();
  return { ddl: use, info, from };
}
/** B: the OLD pairing against the call's (name → source text of its value), role by role; verb, function and form (run / prepare) too. */
function bindingSame(o, c, all) {
  if (!c || !c.args) return false;
  const pairs = (n, args) => n.cols.map((x, i) => 'set ' + x + ' <- ' + args[i]).concat(n.where.map((x, i) => 'where ' + x + ' <- ' + args[n.cols.length + i])).join(' | ');
  const on = oldNames(o.sql, all);
  return c.verb === o.verb && c.via === o.via && c.fn === o.fn && o.args.length === c.args.length && on.cols.length + on.where.length === o.args.length && pairs(on, o.args) === pairs(c, c.args);
}
/** The engine's text is the OLD text but for spaces and the column list an old insert left out. */
function textSame(o, c, all) {
  const n = s => freeze.flat(s).replace(/\s*([(),=])\s*/g, '$1'), old = /^INSERT\b.*\bINTO\s+\w+\s*VALUES/i.test(o.sql) ? o.sql.replace(/\s*VALUES/i, ' (' + all.join(',') + ') VALUES') : o.sql;
  try { return n(old).toLowerCase() === n(DictSave.sqlOf(c.verb, c.table, c.cols, c.where)).toLowerCase(); } catch (e) { return false; }
}
/**
 * A: the OLD statement on one database, the engine on the other, the same values step by step: a full row, one of nulls, one with the types crossed, one on a key that
 * is there already, and (update / remove) a row that is not there. After each step the rows (with their types), the last row id, the changed count and any error text
 * are equal. A prepared site keeps ONE statement over all steps on both sides. -> { ok, steps, changed } (changed = steps that changed the table: 0 judged nothing)
 */
function sameRows(SQL, schema, o, c, engine) {
  const t = o.table, info = schema.info, by = new Map(info.map(x => [x.name.toLowerCase(), x])), on = oldNames(o.sql, info.map(x => x.name));
  const mk = () => { const d = new SQL.Database(); d.create_function('datetime', x => '2026-12-22 00:00:00 ' + x); schema.ddl.forEach(s => d.run(s)); return d; }, a = mk(), b = mk();   // the clock stands still: a DEFAULT of now is the same on both
  const at = n => info.findIndex(x => x.name.toLowerCase() === n.toLowerCase());
  const val = (n, k, kind) => { const x = by.get(n.toLowerCase()), i = at(n); if (!x) return 'no such column ' + n; if (kind === 'null' && !x.pk && !x.notNull) return null;
    if (kind === 'crossed' && !x.pk) return /INT|REAL|NUM/.test(x.type) ? String(k * 100 + i) : k * 100 + i + 0.5;
    return /INT/.test(x.type) ? k * 100 + i : /REAL|NUM/.test(x.type) ? k * 100 + i + 0.1234567891 : /BLOB/.test(x.type) ? new Uint8Array([k, i, 0, 255]) : `${n} ${k} — é '"`; };
  const dump = d => JSON.stringify([d.exec(`SELECT ${info.map(x => `quote(${x.name})`).join(', ')} FROM ${t} ORDER BY rowid`), d.exec('SELECT last_insert_rowid()'), d.getRowsModified()]);
  const rows = d => JSON.stringify(d.exec(`SELECT ${info.map(x => `quote(${x.name})`).join(', ')} FROM ${t} ORDER BY rowid`));
  const isInsert = /^insert/.test(o.verb);
  for (const k of isInsert ? [9] : [1, 2, 9]) for (const d of [a, b]) d.run(`INSERT INTO ${t} (${info.map(x => x.name).join(',')}) VALUES (${info.map(() => '?').join(',')})`, info.map(x => val(x.name, k)));   // rows already there
  const vec = (k, kind) => on.cols.map(n => ({ n, v: val(n, o.verb === 'update' ? k + 20 : k, kind) })).concat(on.where.map(n => ({ n, v: val(n, k), w: 1 })));
  const steps = o.verb === 'clear' ? [[]] : o.verb === 'remove' ? [vec(1), vec(404), vec(2)] : o.verb === 'update' ? [vec(1), vec(2, 'null'), vec(404), vec(9, 'crossed')] : [vec(1), vec(2, 'null'), vec(3, 'crossed'), vec(9), vec(5)];
  const say1 = f => { try { f(); return ''; } catch (e) { return String(e.message || e); } };
  let ok = true, changed = 0, sa = null, sb = null;
  if (o.via === 'prepare') { sa = a.prepare(o.sql); const e = say1(() => { sb = engine.prepare(b, c.verb, c.table, c.cols, c.where); }); if (e) ok = false; }
  for (const s of steps) {
    if (!ok) break;
    const before = rows(a), values = s.map(x => x.v), pick = (names, w) => { const r = {}; names.forEach(n => { const hit = s.find(x => x.n.toLowerCase() === String(n).toLowerCase() && !!x.w === w); r[n] = hit ? hit.v : null; }); return r; };
    const ea = say1(() => sa ? sa.run(values) : values.length ? a.run(o.sql, values) : a.run(o.sql));
    const eb = say1(() => sb ? sb.run(values) : c.verb === 'clear' ? engine.clear(b, c.table) : engine[c.verb](b, c.table, pick(c.cols, false), c.verb === 'update' ? pick(c.where, true) : undefined));
    if (ea !== eb || dump(a) !== dump(b)) ok = false;
    if (rows(a) !== before) changed++;
  }
  [sa, sb].forEach(x => x && x.free()); a.close(); b.close();
  return { ok, steps: steps.length, changed };
}
/** Pair each frozen row with its call in the tree: the n-th of the same file, function, table and verb. -> { calls: Map row → call, unfrozen: calls with no row } */
function pairUp(sites, callsByFile) {
  const key = (f, x) => [f, x.fn, String(x.table).toLowerCase(), x.verb].join('|'), pool = new Map(), out = new Map();
  for (const [f, calls] of callsByFile) for (const c of calls) { const k = key(f, c); if (!pool.has(k)) pool.set(k, []); pool.get(k).push(Object.assign({ file: f }, c)); }
  for (const o of sites) { const p = pool.get(key(o.file, o)); if (p && p.length) out.set(o, p.shift()); }
  return { calls: out, unfrozen: [...pool.values()].flat() };
}
/** The three judges on a list of sites. */
function judge(SQL, sites, pair, access, engine, seed) {
  return sites.map((o, i) => { const c = pair.calls.get(o), schema = schemaOf(SQL, access, o.file, o.table, seed), all = schema ? schema.info.map(x => x.name) : [], A = c && schema ? sameRows(SQL, schema, o, c, engine) : { ok: false, steps: 0, changed: 0 };
    const row = c && access.find(a => a.file === o.file && a.line === c.line && a.mode === 'W' && a.handle === handleOf(c) && a.table === o.table);
    return { site: i + 1, at: o.file + ':' + (c ? c.line : '?'), fn: o.fn, table: o.table, verb: o.verb, via: o.via, schema: schema ? schema.from : null, steps: A.steps, changed: A.changed, same_rows: A.ok && A.changed > 0, binding_same: !!schema && bindingSame(o, c, all), text_same: !!c && !!schema && textSame(o, c, all), dict_exact: !!row && row.certainty === 'EXACT' }; });
}
const proved = r => r.same_rows && r.binding_same && r.text_same && r.dict_exact;

(async () => {
  const SQL = await require(paths.nodeModule('sql.js'))(), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

  const seed = new Map(); { const d = new SQL.Database(fs.readFileSync(path.join(ROOT, SEED))); d.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND sql IS NOT NULL")[0].values.forEach(v => seed.set(v[0].toLowerCase(), v[1])); d.close(); }

  // the frozen rows are their commit's own: the freeze is read again from that commit (judged when it is in this clone)
  let refrozen = 0, reachable = 0;
  for (const o of SITES) { let src = null; try { src = cp.execFileSync('git', ['-C', ROOT, 'show', o.commit + ':' + o.file], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { continue; }
    reachable++; if (JSON.stringify(freeze.freezeSite(src, o.file, o.line, o.commit).row) === JSON.stringify(o)) refrozen++; else say(`  FAIL frozen row ${o.file}:${o.line} is not what ${o.commit} holds`); }

  // every engine call of the tree outside tests (common/ too), and the dictionary of each app that has one
  const calls = new Map(), apps = new Set(['viewer']);
  for (const app of [...gen.APPS, 'common']) for (const f of gen.listFiles(ROOT, app)) { if (f === 'common/dict_save.js') continue; const s = read(f); if (!/\bDictSave\s*\./.test(s)) continue; const cs = freeze.engineCalls(s); if (cs.length) { calls.set(f, cs); if (app !== 'common') apps.add(app); } }
  const total = [...calls.values()].flat().length, pair = pairUp(SITES, calls), access = [], contract = { undeclared: 0, lost: 0 };
  let declared = null;
  for (const app of apps) {   // one reference schema, the tracked ERP seed; the rest is the tables' own CREATE / ALTER in the files
    const res = await gen.build({ root: ROOT, app, refs: [path.join(ROOT, SEED)] }), dec = gen.declaredWriters(gen.readQuestions(ROOT, app).doc), J = gen.judgeWriters(res, dec, app); access.push(...res.access); if (app === 'viewer') declared = dec;
    contract.undeclared += J.pairs.filter(p => !p.declared).length + J.newTables.length;
  }
  const inDict = access.filter(a => engineRow(a)).length, moved = new Set(SITES.map(o => o.file + '|' + o.table));
  for (const m of moved) { const [f, t] = m.split('|'); if (!access.some(a => a.file === f && a.table === t && a.mode === 'W')) contract.lost++; }
  const stayKey = x => [x.file, x.table, freeze.flat(x.sql)].join('|'), stays = new Set(STAYS.map(stayKey)), inTree = new Set(access.filter(a => gen.isHandRowSave(a)).map(stayKey)), staysInTree = STAYS.filter(x => inTree.has(stayKey(x))).length;
  const handLeft = access.filter(a => moved.has(a.file + '|' + a.table) && gen.isHandRowSave(a) && !stays.has(stayKey(a))); handLeft.forEach(a => say(`  FAIL a hand-written row save is left beside a moved one: ${a.file}:${a.line} ${a.sql}`));
  pair.unfrozen.forEach(c => say(`  FAIL an engine call with no frozen row: ${c.file}:${c.line} [${c.fn}] ${c.verb} ${c.table}`));

  const rows = judge(SQL, SITES, pair, access, DictSave, seed);
  for (const r of rows) say('  site ' + JSON.stringify(r));

  // the page loads the engine
  const loaded = /<script src="\.\.\/common\/dict_save\.js\?v=[0-9a-f]+"/.test(read('viewer/viewer.html')) && read('viewer/sw.src.js').includes("'../common/dict_save.js'");
  const T = { type: 'boolean', const: true };
  const w = !rows.length ? { fail: 0, lines: [] } : Witness('DICT_SAVE')
    .population(() => rows)
    .schema({ type: 'object', required: ['site', 'verb', 'steps', 'changed', 'same_rows', 'binding_same', 'text_same', 'dict_exact'], properties: { steps: { type: 'integer', minimum: 1 }, changed: { type: 'integer', minimum: 1 }, same_rows: T, binding_same: T, text_same: T, dict_exact: T } })
    .invariant('every engine call of the tree has its frozen row, and the dictionary reads every call', () => pair.unfrozen.length === 0 && total === SITES.length && inDict === total)
    .invariant('no hand-written row save is left beside a moved one, but for the listed ones', () => handLeft.length === 0)
    .invariant('the writers are still named and declared', () => contract.undeclared === 0 && contract.lost === 0)
    .invariant('the page loads the engine', () => loaded)
    .redControl(rs => { rs[0].binding_same = false; return rs; })
    .run(say);

  // fixtures, planted and red: a scratch tree (the pilot file + scratch files)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dictsave-')); fs.mkdirSync(path.join(tmp, 'viewer'));
  const put = (name, text) => fs.writeFileSync(path.join(tmp, 'viewer', name), text), pilot = read(PILOT_FILE);
  // the verbs and forms no moved site uses yet: [hand-written, through the engine]
  const DDL = "function ddl(db) { db.run('CREATE TABLE IF NOT EXISTS zz_fix (id INTEGER PRIMARY KEY, name TEXT, qty REAL, note TEXT)'); }\n", FIX = [
    ["function a(db, n, q, i) { db.run('UPDATE zz_fix SET name=?, qty=? WHERE id=?', [n, q || 0, i]); }", "function a(db, n, q, i) { DictSave.update(db, 'zz_fix', { name: n, qty: q || 0 }, { id: i }); }"],
    ["function b(db, n, i, m) { db.run('UPDATE zz_fix SET note = ? WHERE id = ? AND name = ?', [n, i, m]); }", "function b(db, n, i, m) { DictSave.update(db, 'zz_fix', { note: n }, { id: i, name: m }); }"],
    ["function c(db, r) { db.run('INSERT OR IGNORE INTO zz_fix (id, name) VALUES (?, ?)', [r.id, r.name]); }", "function c(db, r) { DictSave.insertIgnore(db, 'zz_fix', { id: r.id, name: r.name }); }"],
    ["function d(db, rs) { var st = db.prepare('INSERT OR IGNORE INTO zz_fix VALUES (?,?,?,?)'); rs.forEach(function (r) { st.run([r.i, r.n, r.q, null]); }); st.free(); }", "function d(db, rs) { var st = DictSave.prepare(db, 'insertIgnore', 'zz_fix', ['id', 'name', 'qty', 'note']); rs.forEach(function (r) { st.run([r.i, r.n, r.q, null]); }); st.free(); }"],
    ["function e(db, rs) { var st = db.prepare('UPDATE zz_fix SET name=?, qty=? WHERE id=?'); rs.forEach(function (r) { st.run([r.n, r.q, r.i]); }); st.free(); }", "function e(db, rs) { var st = DictSave.prepare(db, 'update', 'zz_fix', ['name', 'qty'], ['id']); rs.forEach(function (r) { st.run([r.n, r.q, r.i]); }); st.free(); }"]];
  put('zz_fix.js', DDL + FIX.map(f => f[1]).join('\n') + '\n');
  put('grid_overlay.js', pilot);
  put('zz_typo.js', "function typo(db) { DictSave.insert(db, 'saved_sections', { nmae: 'x' }); }\n");
  put('zz_typo2.js', "function t1(db, i) { DictSave.update(db, 'saved_sections', { name: 'x' }, { idd: i }); }\nfunction t2(db) { var s = DictSave.prepare(db, 'insert', 'saved_sections', ['nmae']); s.run(['x']); s.free(); }\n");
  put('zz_writer.js', "function sneak(db) { DictSave.insert(db, 'saved_sections', { name: 'x' }); }\n");
  put('zz_runtime_row.js', "function late(db, row) { DictSave.replace(db, 'saved_sections', row); }\n");
  put('zz_runtime_prep.js', "function p1(db, cols) { return DictSave.prepare(db, 'insert', 'saved_sections', cols); }\nfunction p2(db, verb) { return DictSave.prepare(db, verb, 'saved_sections', ['name']); }\n");
  put('zz_runtime_table.js', "function any(db, t) { DictSave.clear(db, t); }\n");
  const pl = await gen.build({ root: tmp, app: 'viewer', refs: [] }), of = f => pl.access.filter(a => a.file === 'viewer/' + f), Jp = gen.judgeWriters(pl, declared, 'viewer');
  const oldFix = DDL + FIX.map(f => f[0]).join('\n') + '\n', fixFrozen = FIX.map((f, i) => freeze.freezeSite(oldFix, 'viewer/zz_fix.js', i + 2, 'fixture')), fixSites = fixFrozen.map(x => x.row).filter(Boolean), fixPair = pairUp(fixSites, new Map([['viewer/zz_fix.js', freeze.engineCalls(DDL + FIX.map(f => f[1]).join('\n') + '\n')]]));
  const fix = judge(SQL, fixSites, fixPair, pl.access, DictSave, seed); fix.forEach(r => say('  fixture ' + JSON.stringify(r)));
  const fixOk = fix.filter(proved).length, verbsProved = new Set(rows.concat(fix).filter(proved).map(r => r.verb));

  const planted = [], P = (ok, l) => { planted.push(!!ok); say(`  ${ok ? 'PASS' : 'FAIL'} planted: ${l}`); };
  P(of('zz_typo.js').length === 1 && of('zz_typo.js')[0].certainty === 'UNKNOWN' && of('zz_typo.js')[0].why === 'no_column', `a column the table does not have is UNKNOWN no_column at dictionary build (${JSON.stringify(of('zz_typo.js').map(a => [a.certainty, a.why]))})`);
  P(of('zz_typo2.js').length === 2 && of('zz_typo2.js').every(a => a.certainty === 'UNKNOWN' && a.why === 'no_column'), `the same in the where of an update and in the column list of a prepare (${JSON.stringify(of('zz_typo2.js').map(a => [a.handle, a.certainty, a.why]))})`);
  P(Jp.pairs.some(p => !p.declared && p.table === PILOT && p.file === 'viewer/zz_writer.js') && of('zz_writer.js')[0].certainty === 'EXACT', 'an undeclared file saving the table through the engine is named by the contract');
  P(of('zz_runtime_row.js').length === 1 && of('zz_runtime_row.js')[0].table === PILOT && of('zz_runtime_row.js')[0].mode === 'W' && of('zz_runtime_row.js')[0].certainty !== 'EXACT', `a row that is not a literal keeps the table and the writer, not EXACT (${JSON.stringify(of('zz_runtime_row.js').map(a => [a.table, a.mode, a.certainty, a.why]))})`);
  P(of('zz_runtime_prep.js').length === 2 && of('zz_runtime_prep.js').every(a => a.table === PILOT && a.mode === 'W' && a.certainty !== 'EXACT'), `a prepare whose columns or verb are known only at run time keeps the table and the writer, not EXACT (${JSON.stringify(of('zz_runtime_prep.js').map(a => [a.table, a.mode, a.certainty]))})`);
  P(of('zz_runtime_table.js').length === 1 && of('zz_runtime_table.js')[0].certainty === 'DYNAMIC', 'a table name at run time is DYNAMIC');
  P(pairUp(SITES, new Map([...calls, ['viewer/zz_writer.js', freeze.engineCalls("function sneak(db) { DictSave.insert(db, 'saved_sections', { name: 'x' }); }")]])).unfrozen.length === pair.unfrozen.length + 1, 'an engine call with no frozen row is counted');
  { let ran = 0; const spy = { run: () => { ran++; }, prepare: () => { ran++; } }, bad = [() => DictSave.update(spy, 't', {}, { id: 1 }), () => DictSave.update(spy, 't', { a: 1 }, {}), () => DictSave.update(spy, 't', { a: 1 }), () => DictSave.insertIgnore(spy, 't', {}), () => DictSave.remove(spy, 't', {}), () => DictSave.insert(spy, 't', { 'a b': 1 }), () => DictSave.prepare(spy, 'upsert', 't', ['a']), () => DictSave.prepare(spy, 'insert', 't x', ['a'])];
    const named = bad.filter(f => { try { f(); return false; } catch (e) { return /^DictSave/.test(e.message); } }).length; P(named === bad.length && ran === 0, `an empty set / where / row, a bad name and an unknown verb are named errors before any SQL (${named}/${bad.length}, SQL run ${ran}x)`); }

  { const D = (file, line, sql) => ({ table: 'zz_s', mode: 'DDL', file, line, sql }), one = 'CREATE TABLE zz_s (id INTEGER, a TEXT)', two = 'CREATE TABLE zz_s (id INTEGER, b TEXT)', seedZ = new Map([['zz_s', two]]), src = rows => { const s = schemaOf(SQL, rows, 'viewer/w.js', 'zz_s', seedZ); return s ? s.from + ' ' + s.info[1].name : 'none'; };
    const got = [src([D('viewer/w.js', 1, one), D('viewer/x.js', 1, two)]), src([D('viewer/x.js', 1, one)]), src([D('viewer/x.js', 1, one), D('viewer/y.js', 1, two)]), src([D('modeller/x.js', 1, one)])];
    P(got.join(' | ') === 'same file a | viewer/x.js:1 a | none | ' + SEED + ' b', `the schema is the file's own CREATE, else the app's one CREATE (two that differ = none), else the ERP seed (${got.join(' | ')})`); }

  const red = [], R = (ok, l) => { red.push(!!ok); say(`  ${ok ? 'PASS' : 'FAIL'} red: ${l}`); };
  const without = (o, k) => { const r = Object.assign({}, o); delete r[k]; return r; }, last = o => Object.keys(o)[Object.keys(o).length - 1];
  const dropLast = Object.assign({}, DictSave, { insert: (db, t, r) => DictSave.insert(db, t, without(r, last(r))), replace: (db, t, r) => DictSave.replace(db, t, without(r, last(r))) });
  const dropSet = Object.assign({}, DictSave, { update: (db, t, s, wh) => DictSave.update(db, t, Object.keys(s).length > 1 ? without(s, last(s)) : s, wh) });
  const dropCol = Object.assign({}, DictSave, { prepare: (db, v, t, cols, wh) => DictSave.prepare(db, v, t, cols.slice(0, -1), wh) });
  const pilotRows = r => r.table === PILOT && /^(?:insert|replace)$/.test(r.verb), bad1 = judge(SQL, SITES, pair, access, dropLast, seed).filter(pilotRows);
  R(bad1.length > 0 && bad1.every(r => !r.same_rows), `an engine that drops the last column gives different rows (${bad1.filter(r => !r.same_rows).length} of ${bad1.length} pilot inserts caught)`);
  const bad2 = judge(SQL, fixSites, fixPair, pl.access, dropSet, seed)[0]; R(bad2 && !bad2.same_rows && fix[0].same_rows, 'an engine that drops one SET column of an update gives different rows');
  const prep = rows.filter(r => r.via === 'prepare'), bad3 = judge(SQL, SITES, pair, access, dropCol, seed).filter(r => r.via === 'prepare');
  R(prep.length > 0 && bad3.every(r => !r.same_rows), `a prepared statement with a column missing gives different rows (${bad3.filter(r => !r.same_rows).length} of ${prep.length} prepared sites caught)`);
  const pilotSites = SITES.filter(o => o.file === PILOT_FILE), swapped = pilot.replace('cut_value: cutVal, plane_normal: normal', 'cut_value: normal, plane_normal: cutVal');
  const sp = judge(SQL, pilotSites, pairUp(pilotSites, new Map([[PILOT_FILE, freeze.engineCalls(swapped)]])), access, DictSave, seed);
  R(swapped !== pilot && pilotSites.length > 0 && sp.filter(r => r.binding_same).length === pilotSites.length - 1, `two values swapped at one site fail that site's pairing (${sp.filter(r => r.binding_same).length} of ${pilotSites.length} left)`);
  const lc = SITES.find(o => o.table === 'scene_state'), lcCall = lc && pair.calls.get(lc), swapNames = lcCall && Object.assign({}, lcCall, { cols: [lcCall.cols[1], lcCall.cols[0], ...lcCall.cols.slice(2)] });
  const bad4 = lc ? judge(SQL, [lc], { calls: new Map([[lc, swapNames]]) }, access, DictSave, seed)[0] : null; R(bad4 && !bad4.same_rows && !bad4.binding_same, 'two names swapped in the column list given to an old insert that had none fail both its rows and its pairing');
  put('grid_overlay.js', pilot.replace(/\bDictSave\./g, 'DictSaveX.'));
  const lost = await gen.build({ root: tmp, app: 'viewer', refs: [] }), gone = lost.access.filter(a => a.table === PILOT && a.mode === 'W' && a.file === PILOT_FILE).length === 0;
  const contractBlind = !gen.judgeWriters(lost, declared, 'viewer').stale.includes(PILOT + ' <- ' + PILOT_FILE);   // the contract counts the table's CREATE as a write: it alone would not see the saves go
  R(gone, `a call the dictionary's rule does not read leaves 0 of the pilot's save rows (the contract alone ${contractBlind ? 'does NOT notice: the CREATE in the same file still counts as a write' : 'says stale'})`);
  R(w.lines.some(l => /PASS redControl-detected/.test(l)), "the kit's own row sabotage is detected");
  fs.rmSync(tmp, { recursive: true, force: true });

  const N = SITES.length, n = k => rows.filter(r => r[k]).length, all = a => a.length > 0 && a.every(Boolean);
  const verdict = !N || !total || rows.every(r => !r.changed) ? 'INCONCLUSIVE'
    : w.fail === 0 && rows.every(proved) && all(planted) && all(red) && fixOk === FIX.length && verbsProved.size === DictSave.VERBS.length && refrozen === reachable ? 'PASS' : 'FAIL';
  say(`§DICT_SAVE_W sites=${N} files=${new Set(SITES.map(o => o.file)).size} tables=${new Set(SITES.map(o => o.table)).size} moved_proved=${rows.filter(proved).length}/${N} same_rows=${n('same_rows')}/${N} binding_same=${n('binding_same')}/${N} text_same=${n('text_same')}/${N} dict_exact=${n('dict_exact')}/${N}` +
    ` steps=${rows.reduce((x, r) => x + r.steps, 0)} calls_with_row=${total - pair.unfrozen.length}/${total} calls_in_dictionary=${inDict}/${total} frozen_same_as_commit=${refrozen}/${reachable}${reachable < N ? `(${N - reachable} not in this clone)` : ''} hand_writes_left=${handLeft.length} stays=${STAYS.length} stays_in_tree=${staysInTree}` +
    ` contract=${contract.undeclared || contract.lost ? 'FAIL' : 'PASS'}(undeclared=${contract.undeclared} lost=${contract.lost}) page_loads_engine=${loaded ? 'Y' : 'N'} fixtures=${fixOk}/${FIX.length} verbs_proved=${verbsProved.size}/${DictSave.VERBS.length} engine_bytes=${fs.statSync(path.join(ROOT, 'common/dict_save.js')).size} planted=${planted.filter(Boolean).length}/${planted.length} red=${red.filter(Boolean).length}/${red.length} verdict=${verdict}`);
  if (arg('--log')) fs.writeFileSync(arg('--log'), lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
