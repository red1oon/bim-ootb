#!/usr/bin/env node
// WITNESS W-DICT-SAVE — the dictionary save (common/dict_save.js): every site moved to it, X of N.
// Spec: bim-compiler prompts/JASAD_ROADMAP.md §G2a (claims A, B, C, planted, red) and §G2b "Decided 3" (table-driven). Issues: bim-ootb #4261, #4265.
// Read the log after every run: exit code is not evidence. Verdict line: §DICT_SAVE_W … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "moving a save from hand-written SQL to the one engine changed what is saved, or hid the writer from the
// Code Dictionary". Three sides, per site: (A) same_rows: the OLD statement on one real SQLite database, the engine with the columns the tree's call
// names on another, the table's schema (schemaOf below says where it is read; the site's row names it), the same values; (B) binding_same: the OLD column → value pairing against the call's, as source text;
// (C) dict_exact: the dictionary built from the tree reads the call EXACT.
// PROVES: common/dict_save.js, scripts/gen_code_dict.js, scripts/dict_save_freeze.js, viewer/grid_overlay.js, viewer/helpers.js, viewer/scene.js, viewer/blue_fold.js, viewer/doc_canvas.js, viewer/find_erp_push.js, viewer/grid_drag.js, viewer/grid_recompose.js, viewer/routewalker.js, viewer/vertex_weld.js, viewer/wizard_classify.js, viewer/wizard_storeys.js, viewer/proj_fold.js, viewer/proj_order_state.js, viewer/vo_fold.js, modeller/bonsai_oplog.js, modeller/drawn_mains.js, modeller/ifc_open_worker.js, modeller/kernel_ops.js, modeller/lod/lod_ui.js, modeller/routewalker.js, modeller/source_shape.js, modeller/viewer_db_export.js, modeller/tools/mains_to_db.js, modeller/tools/project_inputs.js
//
// A SAVE WRITTEN NEW (G2b B2b, bim-ootb #4278) has no old statement: its row is in the list's `new` (scripts/dict_save_freeze.js --new) and is judged by `runs` (the
// engine against THIS witness's own hand-written text for the verb, handSql below, on the table's schema; a step must change the table) and `dict_exact`.
// Every engine call has a row, moved or new; no row is without its call (gone=0). Each FAIL line prints the command that cures it.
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
const ROOT = paths.ootb(), PILOT = 'issue_snags', PILOT_FILE = 'viewer/helpers.js', arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const LIST = JSON.parse(fs.readFileSync(arg('--sites') || path.join(ROOT, freeze.FILE), 'utf8')), SITES = LIST.sites, NEW = LIST.new || [], STAYS = LIST.stays || [], SEED = 'erp/ad_seed.db';
const FREEZE = 'node scripts/dict_save_freeze.js';
const LISTS = gen.manifests(ROOT).lists;   // JASAD R1: (app, common file) -> may the app take that file's CREATE (the dictionary's own rule, not a second one)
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
 *  definition in the tracked ERP seed (seed: table name → CREATE). JASAD R1: "the app's files" is the dictionary's own rule: its own folder, and when that holds no CREATE, a
 *  common/ file the app's manifest lists (lists = gen.manifests(root).lists). Two CREATEs that differ in columns are no schema. An ALTER that adds a column the CREATE already has (written
 *  for older databases, run in the file under a try) adds nothing here either. Never a building database (CI has none). */
function schemaOf(SQL, access, file, table, seed, lists) {
  const appName = file.split('/')[0], ownFolder = a => a.file.split('/')[0] === appName, shared = a => appName !== 'common' && a.file.startsWith('common/') && !!lists && lists(appName, a.file);
  const all = access.filter(a => a.table === table && a.mode === 'DDL' && (ownFolder(a) || shared(a)) && /^(?:CREATE\s+TABLE|ALTER\s+TABLE)/i.test(a.sql)).sort((x, y) => x.file === y.file ? x.line - y.line : x.file < y.file ? -1 : 1);
  const create = a => /^CREATE/i.test(a.sql), own = all.filter(a => a.file === file), folder = all.filter(a => create(a) && ownFolder(a)), app = folder.length ? folder : all.filter(create), inFile = own.some(create);
  const from = inFile ? 'same file' : app.length ? app.map(a => a.file + ':' + a.line).join(' = ') : seed.has(table) ? SEED : null;
  const ddl = inFile ? own.map(a => a.sql) : app.length ? app.map(a => a.sql) : seed.has(table) ? [seed.get(table)] : [], seen = new Set(), use = [];
  for (const s of ddl) { if (!/^CREATE/i.test(s)) { use.push(s); continue; } const d = new SQL.Database(); d.run(s); seen.add(JSON.stringify(d.exec(`PRAGMA table_info(${table})`)[0].values)); d.close(); if (seen.size === 1 && !use.length) use.push(s); }
  if (seen.size !== 1) return null;
  const d = new SQL.Database(), ran = use.filter(s => { try { d.run(s); return true; } catch (e) { if (/^ALTER/i.test(s) && /duplicate column name/.test(e.message)) return false; throw e; } }), info = d.exec(`PRAGMA table_info(${table})`)[0].values.map(r => ({ name: r[1], type: String(r[2]).toUpperCase(), notNull: !!r[3], pk: !!r[5] })); d.close();
  return { ddl: ran, info, from };
}
/** B: the OLD pairing against the call's (name → source text of its value), role by role; verb, function and form (run / prepare) too. A prepared statement (G2b B3b):
 *  EVERY run pairs the same, and the runs give their values in the same form (one array literal, or one by one: the handle of the IFC extractor binds an array as ONE value). */
function bindingSame(o, c, all) {
  if (!c || !c.args) return false;
  const pairs = (n, args) => n.cols.map((x, i) => 'set ' + x + ' <- ' + args[i]).concat(n.where.map((x, i) => 'where ' + x + ' <- ' + args[n.cols.length + i])).join(' | ');
  const on = oldNames(o.sql, all);
  const runsOf = x => [x.args].concat(x.more || []), ro = runsOf(o), rc = runsOf(c);
  return c.verb === o.verb && c.via === o.via && c.fn === o.fn && !!o.each === !!c.each && ro.length === rc.length && on.cols.length + on.where.length === o.args.length && ro.every((a, i) => a.length === rc[i].length && pairs(on, a) === pairs(c, rc[i]));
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
/** The boot tags of a page before which the engine must stand and does not: the engine's tag, then each file of `callers` (repo paths) the page tags. -> [] = right; ['(no engine tag)'] = none. */
function lateFor(html, dir, callers) {
  const tags = [...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)].map(m => path.posix.join(dir, m[1])), at = tags.indexOf('common/dict_save.js');
  return at < 0 ? ['(no engine tag)'] : tags.slice(0, at).filter(t => callers.has(t));
}
/** Why the IFC-open worker would run a file without the engine ('' = it would not): the engine is imported before the first file that takes it off the global object WHEN IT LOADS
 *  (loadTime), and is among the imports at all when a file the worker imports calls it (G2b B3b: the IFC extractor reads it at call time). */
function workerLate(src, loadTime, calling) {
  const im = [...src.matchAll(/importScripts\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => path.posix.join('modeller', x[1]))), at = im.indexOf('common/dict_save.js'), first = im.findIndex(x => loadTime.has(x)), any = im.find(x => calling.has(x));
  return first >= 0 && (at < 0 || at > first) ? `imports ${im[first]} without the engine before it` : any && at < 0 ? `imports ${any}, which calls the engine, and never the engine` : '';
}
const pairUp = freeze.pairUp;   // ONE pairing, the freeze script's: `new` rows by their column names, then the moved rows in order
/** The three judges on a list of sites. */
function judge(SQL, sites, pair, access, engine, seed) {   // LISTS: the dictionary's own rule, read from this tree's manifests
  return sites.map((o, i) => { const c = pair.calls.get(o), schema = schemaOf(SQL, access, o.file, o.table, seed, LISTS), all = schema ? schema.info.map(x => x.name) : [], A = c && schema ? sameRows(SQL, schema, o, c, engine) : { ok: false, steps: 0, changed: 0 };
    const row = c && access.find(a => a.file === o.file && a.line === c.line && a.mode === 'W' && a.handle === handleOf(c) && a.table === o.table);
    return { site: i + 1, at: o.file + ':' + (c ? c.line : '?'), fn: o.fn, table: o.table, verb: o.verb, via: o.via, schema: schema ? schema.from : null, steps: A.steps, changed: A.changed, same_rows: A.ok && A.changed > 0, binding_same: !!schema && bindingSame(o, c, all), text_same: !!c && !!schema && textSame(o, c, all), dict_exact: !!row && row.certainty === 'EXACT' }; });
}
const proved = r => r.same_rows && r.binding_same && r.text_same && r.dict_exact;
/** The hand-written statement a new save stands for: this witness's own text, written apart from the engine's sqlOf. */
function handSql(o) {
  const marks = o.cols.map(() => '?').join(', '), eq = n => n.map(c => c + ' = ?'), into = { insert: 'INSERT INTO', replace: 'INSERT OR REPLACE INTO', insertIgnore: 'INSERT OR IGNORE INTO' }[o.verb];
  return into ? `${into} ${o.table} (${o.cols.join(', ')}) VALUES (${marks})` : o.verb === 'update' ? `UPDATE ${o.table} SET ${eq(o.cols).join(', ')} WHERE ${eq(o.where).join(' AND ')}`
    : o.verb === 'remove' ? `DELETE FROM ${o.table} WHERE ${eq(o.cols).join(' AND ')}` : `DELETE FROM ${o.table}`;
}
/** The two judges of a save written new: it runs as its hand-written text does and changes the table; the dictionary reads the call EXACT. */
function judgeNew(SQL, news, pair, access, engine, seed) {
  return news.map((o, i) => { const c = pair.calls.get(o), schema = schemaOf(SQL, access, o.file, o.table, seed, LISTS), A = c && schema ? sameRows(SQL, schema, { table: o.table, verb: o.verb, via: o.via, sql: handSql(o) }, c, engine) : { ok: false, steps: 0, changed: 0 };
    const row = c && access.find(a => a.file === o.file && a.line === c.line && a.mode === 'W' && a.handle === handleOf(c) && a.table === o.table);
    return { new: i + 1, at: o.file + ':' + (c ? c.line : '?'), fn: o.fn, table: o.table, verb: o.verb, via: o.via, schema: schema ? schema.from : null, steps: A.steps, changed: A.changed, runs: A.ok && A.changed > 0, dict_exact: !!row && row.certainty === 'EXACT' }; });
}
const provedNew = r => r.runs && r.dict_exact;

(async () => {
  const SQL = await require(paths.nodeModule('sql.js'))(), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

  const seed = new Map(); (await require(path.join(ROOT, 'scripts', 'lib', 'erp_schema.js')).rows(ROOT)).rows.filter(r => r[0] === 'table').forEach(r => seed.set(r[1].toLowerCase(), r[2]));   // JASAD V1b: the same rows the dictionary judges on (the started kernel's)

  // the frozen rows are their commit's own: the freeze is read again from that commit (judged when it is in this clone)
  let refrozen = 0, reachable = 0;
  for (const o of SITES) { let src = null; try { src = cp.execFileSync('git', ['-C', ROOT, 'show', o.commit + ':' + o.file], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { continue; }
    reachable++; if (JSON.stringify(freeze.freezeSite(src, o.file, o.line, o.commit, o.nth).row) === JSON.stringify(o)) refrozen++; else say(`  FAIL frozen row ${o.file}:${o.line} is not what ${o.commit} holds`); }

  // every engine call of the tree outside tests (common/ too), and the dictionary of each app that has one
  const calls = new Map(), apps = new Set(['viewer', 'common']);   // common: a shared file's CREATE is a schema too (schemaOf)
  for (const app of gen.APPS) for (const f of gen.listFiles(ROOT, app)) { if (f === 'common/dict_save.js') continue; const s = read(f); if (!/\bDictSave\s*\./.test(s)) continue; const cs = freeze.engineCalls(s); if (cs.length) { calls.set(f, cs); if (app !== 'common') apps.add(app); } }
  STAYS.forEach(x => apps.add(x.file.split('/')[0]));   // a listed hand-written save is looked for in its own app's dictionary (common/ too, JASAD R1)
  const total = [...calls.values()].flat().length, pair = pairUp(SITES, calls, NEW), access = [], contract = { undeclared: 0, lost: 0 };
  let declared = null;
  for (const app of apps) {   // one reference schema, the tracked ERP seed; the rest is the tables' own CREATE / ALTER in the files
    const res = await gen.build({ root: ROOT, app, refs: [path.join(ROOT, SEED)] }), dec = gen.declaredWriters(gen.readQuestions(ROOT, app).doc), J = gen.judgeWriters(res, dec, app); access.push(...res.access); if (app === 'viewer') declared = dec;
    contract.undeclared += J.pairs.filter(p => !p.declared).length + J.newTables.length;
  }
  const inDict = access.filter(a => engineRow(a)).length, moved = new Set(SITES.map(o => o.file + '|' + o.table));
  for (const m of moved) { const [f, t] = m.split('|'); if (!access.some(a => a.file === f && a.table === t && a.mode === 'W')) contract.lost++; }
  const stayKey = x => [x.file, x.table, freeze.flat(x.sql)].join('|'), stays = new Set(STAYS.map(stayKey)), inTree = new Set(access.filter(a => gen.isHandRowSave(a)).map(stayKey)), staysInTree = STAYS.filter(x => inTree.has(stayKey(x))).length;
  STAYS.filter(x => !inTree.has(stayKey(x))).forEach(x => say(`  FAIL a \`stays\` row whose hand-written statement is gone from the tree: ${x.file} [${x.fn}] ${x.table} (row of line ${x.line}). It was moved or deleted: ${FREEZE} --drop ${x.file}`));
  const handLeft = access.filter(a => moved.has(a.file + '|' + a.table) && gen.isHandRowSave(a) && !stays.has(stayKey(a))); handLeft.forEach(a => say(`  FAIL a hand-written row save is left beside a moved one: ${a.file}:${a.line} ${a.sql}`));
  pair.unfrozen.forEach(c => say(`  FAIL an engine call with no row: ${c.file}:${c.line} [${c.fn}] ${c.verb} ${c.table}. Written new: ${FREEZE} --new ${c.file}:${c.line} · moved from a hand-written save: freeze that statement first, ${FREEZE} --rev <base commit> ${c.file}:<its line there>`));
  pair.gone.forEach(o => say(`  FAIL a row with no call in the tree: ${o.file} [${o.fn}] ${o.verb} ${o.table} (row of line ${o.line}, ${o.commit}). The save was deleted, or its function, table or verb changed: ${FREEZE} --drop ${o.file}` + (NEW.includes(o) ? ` · its columns changed: ${FREEZE} --new ${o.file}:<the call's line> (it replaces this row)` : '')));

  const rows = judge(SQL, SITES.filter(o => pair.calls.has(o)), pair, access, DictSave, seed), newRows = judgeNew(SQL, NEW.filter(o => pair.calls.has(o)), pair, access, DictSave, seed);
  for (const r of rows) say(proved(r) ? '  site ' + JSON.stringify(r) : '  FAIL site ' + JSON.stringify(r) + ` (the call no longer saves what its old statement saved. Changed on purpose after the move: ${FREEZE} --new ${r.at} --changed)`);
  for (const r of newRows) say(`  ${provedNew(r) ? 'new ' : 'FAIL new '}` + JSON.stringify(r) + (provedNew(r) ? '' : r.dict_exact ? ' (it does not run as a hand-written save of these columns would, or never changes the table: a column the table requires is left out?)' : ' (the dictionary does not read the call EXACT: a table or column the schema does not have?)'));

  // each app's page loads the engine before the first file that takes it off the global object WHEN IT LOADS (window.DictSave …; a bare DictSave is read at call time), its worker stores it for offline use, and the Modeller's IFC-open worker imports it before the file that calls it
  const callers = new Set([...calls.keys()].filter(f => /\b(?:window|self|global|root)\.DictSave\b/.test(read(f)))), PAGES = [['viewer', 'viewer/viewer.html', 'viewer/sw.src.js'], ['modeller', 'modeller/modeller.html', 'modeller/sw.src.js']];
  const notLoaded = PAGES.filter(([app, page, sw]) => { const late = lateFor(read(page), app, callers), kept = read(sw).includes("'../common/dict_save.js'"); if (late.length || !kept) say(`  FAIL ${page}: ${late.length ? 'the engine is not before ' + late.join(', ') : 'the engine is not in ' + sw}`); return late.length || !kept; }).map(p => p[0]);
  const WORKER = 'modeller/ifc_open_worker.js', calling = new Set(calls.keys()), wl = workerLate(read(WORKER), callers, calling); if (wl) { say(`  FAIL ${WORKER} ${wl}`); notLoaded.push('ifc_open_worker'); }
  const loaded = !notLoaded.length;
  const T = { type: 'boolean', const: true };
  const w = !rows.length ? { fail: 0, lines: [] } : Witness('DICT_SAVE')
    .population(() => rows)
    .schema({ type: 'object', required: ['site', 'verb', 'steps', 'changed', 'same_rows', 'binding_same', 'text_same', 'dict_exact'], properties: { steps: { type: 'integer', minimum: 1 }, changed: { type: 'integer', minimum: 1 }, same_rows: T, binding_same: T, text_same: T, dict_exact: T } })
    .invariant('every engine call of the tree has its row (moved or new), no row is without its call, and the dictionary reads every call', () => pair.unfrozen.length === 0 && pair.gone.length === 0 && total === SITES.length + NEW.length && inDict === total)
    .invariant('every save written new runs on its table and is read EXACT', () => newRows.every(provedNew))
    .invariant('no hand-written row save is left beside a moved one, but for the listed ones, and every listed one is still in the tree', () => handLeft.length === 0 && staysInTree === STAYS.length)
    .invariant('the writers are still named and declared', () => contract.undeclared === 0 && contract.lost === 0)
    .invariant('the Viewer page, the Modeller page and the IFC-open worker load the engine before the files that read it at load', () => loaded)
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
    ["function e(db, rs) { var st = db.prepare('UPDATE zz_fix SET name=?, qty=? WHERE id=?'); rs.forEach(function (r) { st.run([r.n, r.q, r.i]); }); st.free(); }", "function e(db, rs) { var st = DictSave.prepare(db, 'update', 'zz_fix', ['name', 'qty'], ['id']); rs.forEach(function (r) { st.run([r.n, r.q, r.i]); }); st.free(); }"],
    ["function f(db, rs) { var st = db.prepare('INSERT OR IGNORE INTO zz_fix VALUES (?,?,?,?)'); rs.forEach(function (r) { st.run(r.i, r.n, r.q, null); }); }", "function f(db, rs) { var st = DictSave.prepare(db, 'insertIgnore', 'zz_fix', ['id', 'name', 'qty', 'note']); rs.forEach(function (r) { st.run(r.i, r.n, r.q, null); }); }"],
    ["function g(db, a, rs) { var st = db.prepare('INSERT INTO zz_fix (id, name) VALUES (?, ?)'); st.run(a.i, a.n); rs.forEach(function (r) { st.run(r.i, r.n); }); }", "function g(db, a, rs) { var st = DictSave.prepare(db, 'insert', 'zz_fix', ['id', 'name']); st.run(a.i, a.n); rs.forEach(function (r) { st.run(r.i, r.n); }); }"]];
  put('zz_fix.js', DDL + FIX.map(f => f[1]).join('\n') + '\n');
  // saves written new (no old statement): n1 and n3 are sound, n2 leaves out a column the table requires
  const NDDL = "function ddl(db) { db.run('CREATE TABLE IF NOT EXISTS zz_new (id INTEGER PRIMARY KEY, name TEXT NOT NULL, qty REAL)'); }\n", NSRC = NDDL + ["function n1(db, r) { DictSave.insert(db, 'zz_new', { name: r.n, qty: r.q }); }", "function n2(db, r) { DictSave.insert(db, 'zz_new', { qty: r.q }); }", "function n3(db, r) { DictSave.update(db, 'zz_new', { qty: r.q }, { id: r.i }); }"].join('\n') + '\n';
  put('zz_new.js', NSRC);
  put(path.basename(PILOT_FILE), pilot);
  put('zz_typo.js', "function typo(db) { DictSave.insert(db, '" + PILOT + "', { nmae: 'x' }); }\n");
  put('zz_typo2.js', "function t1(db, i) { DictSave.update(db, '" + PILOT + "', { label: 'x' }, { idd: i }); }\nfunction t2(db) { var s = DictSave.prepare(db, 'insert', '" + PILOT + "', ['nmae']); s.run(['x']); s.free(); }\n");
  put('zz_writer.js', "function sneak(db) { DictSave.insert(db, '" + PILOT + "', { label: 'x' }); }\n");
  put('zz_runtime_row.js', "function late(db, row) { DictSave.replace(db, '" + PILOT + "', row); }\n");
  put('zz_runtime_prep.js', "function p1(db, cols) { return DictSave.prepare(db, 'insert', '" + PILOT + "', cols); }\nfunction p2(db, verb) { return DictSave.prepare(db, verb, '" + PILOT + "', ['label']); }\n");
  put('zz_runtime_table.js', "function any(db, t) { DictSave.clear(db, t); }\n");
  const pl = await gen.build({ root: tmp, app: 'viewer', refs: [] }), of = f => pl.access.filter(a => a.file === 'viewer/' + f), Jp = gen.judgeWriters(pl, declared, 'viewer');
  const oldFix = DDL + FIX.map(f => f[0]).join('\n') + '\n', fixFrozen = FIX.map((f, i) => freeze.freezeSite(oldFix, 'viewer/zz_fix.js', i + 2, 'fixture')), fixSites = fixFrozen.map(x => x.row).filter(Boolean), fixPair = pairUp(fixSites, new Map([['viewer/zz_fix.js', freeze.engineCalls(DDL + FIX.map(f => f[1]).join('\n') + '\n')]]));
  const fix = judge(SQL, fixSites, fixPair, pl.access, DictSave, seed); fix.forEach(r => say('  fixture ' + JSON.stringify(r)));
  const fixOk = fix.filter(proved).length, verbsProved = new Set(rows.concat(fix).filter(proved).map(r => r.verb));
  const NF = 'viewer/zz_new.js', decl = (doc, src, base, line, ch) => freeze.declareNew(doc, src, base, NF, line, 'fixture', ch), none = { sites: [], new: [] };
  const nDoc = [2, 3, 4].reduce((d, l) => decl(d, NSRC, null, l).doc || d, none), nPair = pairUp([], new Map([[NF, freeze.engineCalls(NSRC)]]), nDoc.new), nfix = judgeNew(SQL, nDoc.new, nPair, pl.access, DictSave, seed);
  nfix.forEach(r => say('  fixture-new ' + JSON.stringify(r)));
  const newFixOk = nfix.length === 3 && provedNew(nfix[0]) && provedNew(nfix[2]) && nfix[1].dict_exact && !nfix[1].runs;

  const planted = [], P = (ok, l) => { planted.push(!!ok); say(`  ${ok ? 'PASS' : 'FAIL'} planted: ${l}`); };
  P(of('zz_typo.js').length === 1 && of('zz_typo.js')[0].certainty === 'UNKNOWN' && of('zz_typo.js')[0].why === 'no_column', `a column the table does not have is UNKNOWN no_column at dictionary build (${JSON.stringify(of('zz_typo.js').map(a => [a.certainty, a.why]))})`);
  P(of('zz_typo2.js').length === 2 && of('zz_typo2.js').every(a => a.certainty === 'UNKNOWN' && a.why === 'no_column'), `the same in the where of an update and in the column list of a prepare (${JSON.stringify(of('zz_typo2.js').map(a => [a.handle, a.certainty, a.why]))})`);
  P(Jp.pairs.some(p => !p.declared && p.table === PILOT && p.file === 'viewer/zz_writer.js') && of('zz_writer.js')[0].certainty === 'EXACT', 'an undeclared file saving the table through the engine is named by the contract');
  P(of('zz_runtime_row.js').length === 1 && of('zz_runtime_row.js')[0].table === PILOT && of('zz_runtime_row.js')[0].mode === 'W' && of('zz_runtime_row.js')[0].certainty !== 'EXACT', `a row that is not a literal keeps the table and the writer, not EXACT (${JSON.stringify(of('zz_runtime_row.js').map(a => [a.table, a.mode, a.certainty, a.why]))})`);
  P(of('zz_runtime_prep.js').length === 2 && of('zz_runtime_prep.js').every(a => a.table === PILOT && a.mode === 'W' && a.certainty !== 'EXACT'), `a prepare whose columns or verb are known only at run time keeps the table and the writer, not EXACT (${JSON.stringify(of('zz_runtime_prep.js').map(a => [a.table, a.mode, a.certainty]))})`);
  P(of('zz_runtime_table.js').length === 1 && of('zz_runtime_table.js')[0].certainty === 'DYNAMIC', 'a table name at run time is DYNAMIC');
  P(pairUp(SITES, new Map([...calls, ['viewer/zz_writer.js', freeze.engineCalls("function sneak(db) { DictSave.insert(db, '" + PILOT + "', { label: 'x' }); }")]]), NEW).unfrozen.length === pair.unfrozen.length + 1, 'an engine call with no row is counted');
  { let ran = 0; const spy = { run: () => { ran++; }, prepare: () => { ran++; } }, bad = [() => DictSave.update(spy, 't', {}, { id: 1 }), () => DictSave.update(spy, 't', { a: 1 }, {}), () => DictSave.update(spy, 't', { a: 1 }), () => DictSave.insertIgnore(spy, 't', {}), () => DictSave.remove(spy, 't', {}), () => DictSave.insert(spy, 't', { 'a b': 1 }), () => DictSave.prepare(spy, 'upsert', 't', ['a']), () => DictSave.prepare(spy, 'insert', 't x', ['a'])];
    const named = bad.filter(f => { try { f(); return false; } catch (e) { return /^DictSave/.test(e.message); } }).length; P(named === bad.length && ran === 0, `an empty set / where / row, a bad name and an unknown verb are named errors before any SQL (${named}/${bad.length}, SQL run ${ran}x)`); }

  { const D = (file, line, sql) => ({ table: 'zz_s', mode: 'DDL', file, line, sql }), one = 'CREATE TABLE zz_s (id INTEGER, a TEXT)', two = 'CREATE TABLE zz_s (id INTEGER, b TEXT)', seedZ = new Map([['zz_s', two]]), src = rows => { const s = schemaOf(SQL, rows, 'viewer/w.js', 'zz_s', seedZ); return s ? s.from + ' ' + s.info[1].name : 'none'; };
    const got = [src([D('viewer/w.js', 1, one), D('viewer/x.js', 1, two)]), src([D('viewer/x.js', 1, one)]), src([D('viewer/x.js', 1, one), D('viewer/y.js', 1, two)]), src([D('modeller/x.js', 1, one)])];
    P(got.join(' | ') === 'same file a | viewer/x.js:1 a | none | ' + SEED + ' b', `the schema is the file's own CREATE, else the app's one CREATE (two that differ = none), else the ERP seed (${got.join(' | ')})`); }

  { const D = (line, sql) => ({ table: 'zz_s', mode: 'DDL', file: 'viewer/w.js', line, sql }), one = D(1, 'CREATE TABLE zz_s (id INTEGER, a TEXT)'), sc = rows => schemaOf(SQL, rows, 'viewer/w.js', 'zz_s', new Map()), had = sc([one, D(2, 'ALTER TABLE zz_s ADD COLUMN a TEXT'), D(3, 'ALTER TABLE zz_s ADD COLUMN b TEXT')]);
    let bad = ''; try { sc([one, D(2, 'ALTER TABLE zz_none ADD COLUMN a TEXT')]); } catch (e) { bad = e.message; }
    P(had && had.info.map(x => x.name).join() === 'id,a,b' && had.ddl.length === 2 && /no such table/.test(bad), `an ALTER of a column the CREATE already has adds nothing, a new column is added, any other error is not swallowed (${had && had.info.map(x => x.name).join()}; ${bad})`); }
  { const two = "function f(db, a) { db.run('DELETE FROM zz_fix WHERE id=?', [a]); db.run('DELETE FROM zz_fix WHERE name=?', [a]); }", at = n => freeze.freezeSite(two, 'viewer/zz.js', 1, 'fixture', n), a = at(), b = at(2);
    P(/id=/.test(a.row.sql) && !('nth' in a.row) && /name=/.test(b.row.sql) && b.row.nth === 2 && /no 3\. /.test(at(3).why || ''), 'the second save of a line is frozen by its number, the first row is unchanged, a third that is not there is REFUSED'); }

  { const fr = body => freeze.freezeSite("function z(db, a, b, v) { var st = db.prepare('INSERT INTO zz_fix (id, name) VALUES (?, ?)'); " + body + ' }', 'viewer/zz.js', 1, 'fixture'), F = fixFrozen[5].row, G = fixFrozen[6].row, D4 = fixFrozen[3].row;
    const why = [fr('st.run(v);'), fr('st.run(a, ...v);'), fr('st.run([a, b]); st.run(a, b);'), fr('st.run(a, b);\nst.run(a, b, v);')].map(x => x.why || 'NOT REFUSED');
    P(F && F.each === true && !('more' in F) && G && G.each === true && G.more.length === 1 && G.args.join() === 'a.i,a.n' && G.more[0].join() === 'r.i,r.n' && D4 && !('each' in D4) && !('more' in D4), `a statement run one by one is frozen with each: true, one run from two places keeps both runs (args ${G && G.args.join()} · more ${G && JSON.stringify(G.more)}), and a row of the old form is written as before`);
    P(/not given one array literal, or two or more plain values/.test(why[0]) && /not given one array literal, or two or more plain values/.test(why[1]) && /two forms/.test(why[2]) && /2 \? but 3 values at the run on line 2/.test(why[3]), `a single value that is not an array literal, a spread, runs of two forms and a run that does not give as many values as the statement has ? are REFUSED (${why.map(x => x.slice(0, 48)).join(' · ')})`); }

  P(newFixOk, `a save written new is proved by its run and the dictionary (2 of 2 sound ones); one that leaves out a NOT NULL column is read EXACT but never changes the table: not proved (${JSON.stringify(nfix.map(r => [r.fn, r.runs, r.dict_exact, r.changed]))})`);
  { const NSRC2 = NSRC.replace('{ name: r.n, qty: r.q }', '{ name: r.n }'), p2 = pairUp([], new Map([[NF, freeze.engineCalls(NSRC2)]]), nDoc.new), again = decl(nDoc, NSRC2, null, 2);
    P(NSRC2 !== NSRC && p2.gone.length === 1 && p2.unfrozen.length === 1 && again.rows && again.pruned === 1 && again.doc.new.length === 3, `a new save whose columns changed leaves its row without a call and the call without a row (gone=${p2.gone.length} no_row=${p2.unfrozen.length}); --new again replaces the row (pruned=${again.pruned})`); }
  { const base = NDDL + "function n1(db, r) { db.run('INSERT INTO zz_new (name, qty) VALUES (?, ?)', [r.n, r.q]); }\n", mv = decl(none, NSRC, base, 2), other = decl(none, NSRC, base, 4);
    P(/^a move, not a new save/.test(mv.why || '') && other.rows && other.rows.length === 1, `--new on a call that replaced a hand-written save of the base is REFUSED as a move; another function's new save in the same file is taken (${(mv.why || 'NOT REFUSED').slice(0, 60)}…)`); }
  { const eng = DDL + FIX.map(f => f[1]).join('\n') + '\n', doc = { sites: fixSites.slice(), new: [] }, at = l => freeze.declareNew(doc, eng, null, 'viewer/zz_fix.js', l, 'fixture', false), ch = freeze.declareNew(doc, eng, null, 'viewer/zz_fix.js', 2, 'fixture', true);
    P(/frozen row/.test(at(2).why || '') && ch.retired === 1 && ch.doc.sites.length === fixSites.length - 1 && ch.doc.new.length === 1 && /^no DictSave call/.test(at(1).why || '') && /^already declared/.test(freeze.declareNew(ch.doc, eng, null, 'viewer/zz_fix.js', 2, 'fixture', true).why || ''), 'a call with a frozen row is REFUSED as new; --changed drops the frozen row and keeps the call as a new save; a line with no call, and a call declared twice, are REFUSED'); }
  { const less = NSRC.split('\n').filter(l => !/^function n3/.test(l)).join('\n'), d = freeze.dropGone(nDoc, less, NF), all = freeze.dropGone(nDoc, null, NF), keep = freeze.dropGone(nDoc, NSRC, NF);
    P(d.dropped.length === 1 && d.dropped[0].fn === 'n3' && d.doc.new.length === 2 && all.dropped.length === 3 && keep.dropped.length === 0, `--drop removes the row of a deleted save and no other (${d.dropped.length} of 3; a deleted file: ${all.dropped.length}; nothing deleted: ${keep.dropped.length})`);
    const hand = "function h(db, r) { db.run('INSERT INTO zz_new (name, qty) VALUES (?, ?)', [r.n, r.q]); }\n", st = sql => ({ file: NF, line: 1, commit: 'fixture', fn: 'h', table: 'zz_new', sql, why: 'fixture' }), sd = freeze.dropGone({ sites: [], new: [], stays: [st('INSERT INTO zz_new (name, qty) VALUES (?, ?)'), st('DELETE FROM zz_new WHERE id=?')] }, hand, NF);
    P(sd.dropped.length === 1 && /^DELETE/.test(sd.dropped[0].sql) && sd.doc.stays.length === 1, `--drop removes a \`stays\` row whose hand-written statement is gone (moved or deleted) and keeps the one still in the file (${sd.dropped.length} of 2)`); }

  // JASAD R1: a Viewer save whose table's only CREATE is in a shared file — listed in the temp tree's viewer manifest, and not listed
  const sharedCase = async listed => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'dictsave-shared-')); fs.mkdirSync(path.join(t, 'viewer')); fs.mkdirSync(path.join(t, 'common'));
    fs.writeFileSync(path.join(t, 'common', 'zz_ddl.js'), "function zzDdl(db) { db.run('CREATE TABLE IF NOT EXISTS zz_shared (id INTEGER PRIMARY KEY, name TEXT)'); }\n");
    fs.writeFileSync(path.join(t, 'viewer', 'zz_save.js'), "function s(db, n) { DictSave.insert(db, 'zz_shared', { name: n }); }\n");
    fs.writeFileSync(path.join(t, 'viewer', 'modules.json'), JSON.stringify({ modules: Object.fromEntries(['viewer/zz_save.js'].concat(listed ? ['common/zz_ddl.js'] : []).map(f => [f, {}])) }));
    const built = []; for (const app of ['viewer', 'common']) built.push(...(await gen.build({ root: t, app, refs: [] })).access); const lists = gen.manifests(t).lists; fs.rmSync(t, { recursive: true, force: true });
    const s = schemaOf(SQL, built, 'viewer/zz_save.js', 'zz_shared', new Map(), lists), row = built.find(a => a.file === 'viewer/zz_save.js' && a.mode === 'W');
    return { from: s ? s.from : null, exact: !!row && row.certainty === 'EXACT' }; };
  const inList = await sharedCase(true), outList = await sharedCase(false);
  P(inList.from === 'common/zz_ddl.js:1' && inList.exact, `a Viewer save whose only CREATE is in a shared file the Viewer's manifest lists has its schema and reads EXACT (${inList.from} · exact=${inList.exact})`);

  // JASAD R9c (bim-ootb #4318): one save of a file is moved and not committed; the freeze of its other save names the way through, and the way works
  { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'dictsave-rev-')), F = 'viewer/zz_two.js', git = (...a) => cp.execFileSync('git', ['-C', t, '-c', 'user.name=w', '-c', 'user.email=w@example.invalid', ...a], { stdio: ['ignore', 'pipe', 'ignore'] });
    const A = "function a(db, r) { db.run('DELETE FROM zz_one WHERE id=?', [r.i]); }\n", B = "function b(db, r) { db.run('DELETE FROM zz_two WHERE id=?', [r.i]); }\n", MOVED = "function a(db, r) {\n  DictSave.remove(db, 'zz_one', { id: r.i });\n}\n";
    fs.mkdirSync(path.join(t, 'viewer')); fs.mkdirSync(path.join(t, 'common', 'tests'), { recursive: true }); fs.writeFileSync(path.join(t, F), A + B); git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'fixture');
    const run = (...a) => cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'dict_save_freeze.js'), '--root', t, ...a], { encoding: 'utf8' }).stdout, sites = () => { try { return JSON.parse(fs.readFileSync(path.join(t, freeze.FILE), 'utf8')).sites; } catch (e) { return []; } };
    fs.writeFileSync(path.join(t, F), MOVED + B);
    const no = run(F + ':4'), before = sites().length, told = (/dict_save_freeze\.js (--rev HEAD) (viewer\/zz_two\.js):/.exec(no) || []).slice(1), yes = told.length ? run(...told[0].split(' '), told[1] + ':2') : '', got = sites();
    P(/REFUSED .*uncommitted edits/.test(no) && before === 0 && told.length === 2 && got.length === 1 && got[0].fn === 'b' && got[0].table === 'zz_two' && /frozen=1 refused=0/.test(yes), `the refusal of a file with uncommitted edits names --rev HEAD, and with it the row is written (${told.join(' ') || 'NOT NAMED'}; ${got.length} row)`);
    fs.rmSync(t, { recursive: true, force: true }); }

  const red = [], R = (ok, l) => { red.push(!!ok); say(`  ${ok ? 'PASS' : 'FAIL'} red: ${l}`); };
  R(outList.from === null && !outList.exact, `the same shared file NOT listed gives no schema and the save does not read EXACT (${outList.from} · exact=${outList.exact})`);
  const without = (o, k) => { const r = Object.assign({}, o); delete r[k]; return r; }, last = o => Object.keys(o)[Object.keys(o).length - 1];
  const dropLast = Object.assign({}, DictSave, { insert: (db, t, r) => DictSave.insert(db, t, without(r, last(r))), replace: (db, t, r) => DictSave.replace(db, t, without(r, last(r))) });
  const dropSet = Object.assign({}, DictSave, { update: (db, t, s, wh) => DictSave.update(db, t, Object.keys(s).length > 1 ? without(s, last(s)) : s, wh) });
  const dropCol = Object.assign({}, DictSave, { prepare: (db, v, t, cols, wh) => DictSave.prepare(db, v, t, cols.slice(0, -1), wh) });
  const pilotRows = r => r.table === PILOT && /^(?:insert|replace)$/.test(r.verb), bad1 = judge(SQL, SITES, pair, access, dropLast, seed).filter(pilotRows);
  R(bad1.length > 0 && bad1.every(r => !r.same_rows), `an engine that drops the last column gives different rows (${bad1.filter(r => !r.same_rows).length} of ${bad1.length} pilot inserts caught)`);
  const badN = judgeNew(SQL, nDoc.new, nPair, pl.access, dropLast, seed)[0]; R(badN && !badN.runs && nfix[0].runs, 'an engine that drops the last column fails a new save\'s run against the hand-written text');
  const bad2 = judge(SQL, fixSites, fixPair, pl.access, dropSet, seed)[0]; R(bad2 && !bad2.same_rows && fix[0].same_rows, 'an engine that drops one SET column of an update gives different rows');
  const prep = rows.filter(r => r.via === 'prepare'), bad3 = judge(SQL, SITES, pair, access, dropCol, seed).filter(r => r.via === 'prepare');
  R(prep.length > 0 && bad3.every(r => !r.same_rows), `a prepared statement with a column missing gives different rows (${bad3.filter(r => !r.same_rows).length} of ${prep.length} prepared sites caught)`);
  const pilotSites = SITES.filter(o => o.file === PILOT_FILE), swapped = pilot.replace('cam_x: cam.x, cam_y: cam.y', 'cam_x: cam.y, cam_y: cam.x');
  const sp = judge(SQL, pilotSites, pairUp(pilotSites, new Map([[PILOT_FILE, freeze.engineCalls(swapped)]])), access, DictSave, seed);
  R(swapped !== pilot && pilotSites.length > 0 && sp.filter(r => r.binding_same).length === pilotSites.length - 1, `two values swapped at one site fail that site's pairing (${sp.filter(r => r.binding_same).length} of ${pilotSites.length} left)`);
  const lc = SITES.find(o => o.table === 'scene_state'), lcCall = lc && pair.calls.get(lc), swapNames = lcCall && Object.assign({}, lcCall, { cols: [lcCall.cols[1], lcCall.cols[0], ...lcCall.cols.slice(2)] });
  const bad4 = lc ? judge(SQL, [lc], { calls: new Map([[lc, swapNames]]) }, access, DictSave, seed)[0] : null; R(bad4 && !bad4.same_rows && !bad4.binding_same, 'two names swapped in the column list given to an old insert that had none fail both its rows and its pairing');
  { const eng = DDL + FIX.map(x => x[1]).join('\n') + '\n', judgeAs = text => { const src = eng.replace(text[0], text[1]); return src === eng ? null : judge(SQL, fixSites, pairUp(fixSites, new Map([['viewer/zz_fix.js', freeze.engineCalls(src)]])), pl.access, DictSave, seed); };
    const second = judgeAs(['rs.forEach(function (r) { st.run(r.i, r.n); }); }', 'rs.forEach(function (r) { st.run(r.n, r.i); }); }']), form = judgeAs(['st.run(r.i, r.n, r.q, null); }); }', 'st.run([r.i, r.n, r.q, null]); }); }']);
    R(second && !second[6].binding_same && second.filter(r => r.binding_same).length === FIX.length - 1 && fix[6].binding_same, 'two values swapped at the SECOND run of a statement run from two places fail its pairing (a judge of the first run only would pass it)');
    R(form && !form[5].binding_same && form.filter(r => r.binding_same).length === FIX.length - 1 && fix[5].binding_same, 'a move that turns run(a, b) into run([a, b]) fails its pairing (the form is part of the save)'); }
  { const W = "importScripts('lib.js', 'dxf2bim/core.js');\ntry { importScripts('../common/dict_save.js', 'shape.js'); } catch (e) {}\n", L = new Set(['modeller/shape.js']), C = new Set(['modeller/dxf2bim/core.js', 'modeller/shape.js']);
    const ok = workerLate(W, L, C), noEngine = workerLate(W.replace("'../common/dict_save.js', ", ''), new Set(), C), late = workerLate(W.replace("'../common/dict_save.js', 'shape.js'", "'shape.js', '../common/dict_save.js'"), L, C);
    R(ok === '' && /calls the engine, and never the engine/.test(noEngine) && /without the engine before it/.test(late), `a worker that imports a file calling the engine and not the engine, or the engine after a load-time reader, is named (${noEngine}; ${late})`); }
  put(path.basename(PILOT_FILE), pilot.replace(/\bDictSave\./g, 'DictSaveX.'));
  const lost = await gen.build({ root: tmp, app: 'viewer', refs: [] }), gone = lost.access.filter(a => a.table === PILOT && a.mode === 'W' && a.file === PILOT_FILE).length === 0;
  const contractBlind = !gen.judgeWriters(lost, declared, 'viewer').stale.includes(PILOT + ' <- ' + PILOT_FILE);   // the contract counts the table's CREATE as a write: it alone would not see the saves go
  R(gone, `a call the dictionary's rule does not read leaves 0 of the pilot's save rows (the contract alone ${contractBlind ? 'does NOT notice: the CREATE in the same file still counts as a write' : 'says stale'})`);
  { const tag = x => `<script src="${x}?v=0"></script>`, C = new Set(['viewer/a.js']), good = lateFor(tag('../common/dict_save.js') + tag('a.js'), 'viewer', C), late = lateFor(tag('a.js') + tag('../common/dict_save.js'), 'viewer', C), none = lateFor(tag('a.js'), 'viewer', C);
    R(!good.length && late.join() === 'viewer/a.js' && none.length === 1, `a page that tags the engine after its caller, or not at all, is named (${late.join()}; ${none.join()})`); }
  R(w.lines.some(l => /PASS redControl-detected/.test(l)), "the kit's own row sabotage is detected");
  fs.rmSync(tmp, { recursive: true, force: true });

  const N = SITES.length, n = k => rows.filter(r => r[k]).length, all = a => a.length > 0 && a.every(Boolean);
  const verdict = !N || !total || rows.every(r => !r.changed) ? 'INCONCLUSIVE'
    : w.fail === 0 && rows.length === N && rows.every(proved) && newRows.length === NEW.length && newRows.every(provedNew) && !pair.gone.length && !pair.unfrozen.length && staysInTree === STAYS.length && all(planted) && all(red) && fixOk === FIX.length && newFixOk && verbsProved.size === DictSave.VERBS.length && refrozen === reachable ? 'PASS' : 'FAIL';
  say(`§DICT_SAVE_W sites=${N} files=${new Set(SITES.map(o => o.file)).size} tables=${new Set(SITES.map(o => o.table)).size} moved_proved=${rows.filter(proved).length}/${N} same_rows=${n('same_rows')}/${N} binding_same=${n('binding_same')}/${N} text_same=${n('text_same')}/${N} dict_exact=${n('dict_exact')}/${N}` +
    ` new=${NEW.length} new_proved=${newRows.filter(provedNew).length}/${NEW.length}${NEW.length ? '' : '(none in the tree: judged on fixtures only)'} new_fixtures=${newFixOk ? 3 : 0}/3 gone=${pair.gone.length}` +
    ` steps=${rows.reduce((x, r) => x + r.steps, 0)} calls_with_row=${total - pair.unfrozen.length}/${total} calls_in_dictionary=${inDict}/${total} frozen_same_as_commit=${refrozen}/${reachable}${reachable < N ? `(${N - reachable} not in this clone)` : ''} hand_writes_left=${handLeft.length} stays=${STAYS.length} stays_in_tree=${staysInTree}` +
    ` contract=${contract.undeclared || contract.lost ? 'FAIL' : 'PASS'}(undeclared=${contract.undeclared} lost=${contract.lost}) page_loads_engine=${loaded ? 'Y(viewer,modeller,ifc_open_worker)' : 'N(' + notLoaded.join(',') + ')'} fixtures=${fixOk}/${FIX.length} verbs_proved=${verbsProved.size}/${DictSave.VERBS.length} engine_bytes=${fs.statSync(path.join(ROOT, 'common/dict_save.js')).size} planted=${planted.filter(Boolean).length}/${planted.length} red=${red.filter(Boolean).length}/${red.length} verdict=${verdict}`);
  if (arg('--log')) fs.writeFileSync(arg('--log'), lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
