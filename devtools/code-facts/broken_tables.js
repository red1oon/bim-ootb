// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter R, R5 (`code-facts broken --tables`). Issue: bim-ootb #4313.
//   Witness: devtools/code-facts/tests/witness_broken.js (W-BROKEN, its table cases). Read the log after every run: exit code is not evidence.
// ISSUE: a CREATE loses a column, or a table is renamed, and nothing says which statements still name it; fields.js says it only for a field of the shared object.
// WHAT:  brokenTables({ root, base }) -> the statements of the Code Dictionary at the BASE commit against the working tree's: each one SQLite prepared at the base
//   (EXACT or PARTIAL) and refuses now (UNKNOWN), as file:line, with SQLite's message and the CREATE / ALTER that changed. A DictSave call is a statement like any
//   other (the dictionary reads its text from the engine). Every judgement is scripts/gen_code_dict.js build()'s: no second parser, no SQL rule here.
//   - A statement that was UNKNOWN at the base is not this change's: not listed, counted (already_unknown).
//   - An UNKNOWN statement whose text is new: listed when the same function lost a statement of the same verb that SQLite prepared (it was edited and is still
//     wrong); otherwise counted (new_unknown): `code-facts advise <file>` judges a new statement.
//   - A changed CREATE of a table that a reference database also holds cannot be judged (SQLite answers from that database): listed as `not judged`, never CLEAN.
//   Both sides are read from a snapshot folder (git's list: tracked + new, not ignored), so a deleted or not yet added file is read as it is. The base side is built once per
//   commit and kept beside the base field index, keyed on the commit, the generator's text and the reference databases (name, size, time).
// Read-only: writes nothing inside the repo.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const TOOL = path.join(__dirname, '..', '..');
const F = require('./fields.js');
const G = () => require(path.join(TOOL, 'scripts', 'gen_code_dict.js'));
const OK = c => c === 'EXACT' || c === 'PARTIAL';
const GEN_FILES = ['scripts/gen_code_dict.js', 'scripts/lib/erp_schema.js', 'scripts/lib/data_names.js', 'common/dict_save.js', 'devtools/code-facts/broken_tables.js', 'devtools/code-facts/comb.js', 'scripts/gen_app_surface.js', 'scripts/lib/js_scan.js', 'scripts/lib/shared_object_binding.js', 'scripts/lib/global_binding.js'];

/** What the dictionary may read of a tree: the apps' and common's own .js / .mjs, and their module lists. Which of these it does read is build()'s own rule. */
const wanted = f => (G().APPS.includes(f.split('/')[0]) || f.startsWith('common/')) && (/\.m?js$/.test(f) || /\/modules\.json$/.test(f));

/** Write the files to `dir`; returns the digest of their names and bytes. sites = the tree's field index (fields.js): the dictionary build is handed it, it does not read the fields again. */
function snapshot(dir, files, read, sites) {
  const h = crypto.createHash('sha1');
  for (const f of files.filter(wanted).sort()) { const buf = read(f); if (!buf) continue; const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); h.update(f + '\0' + buf.length + '\0').update(buf); }
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true }); const text = JSON.stringify({ fields: sites || {} }); fs.writeFileSync(path.join(dir, 'scripts', 'sites.json'), text);
  fs.writeFileSync(path.join(dir, 'scripts', 'gen_app_surface.js'), "// the field index is fields.js' side: this one hands its answer over\nrequire('fs').copyFileSync(__dirname + '/sites.json', process.env.APPSURF_OUT + '/APP_SITES.json');\n");
  return h.update(text).digest('hex');
}

/** One side: the dictionary of a snapshot (ONE build), cut down to what the two readers ask, `broken --tables` and `review`:
 *  st: the statements, app by app [{ app, file, line, fn, handle, sql, cert, detail, tables, acc: [[table, mode]], loadedBy, ddl }] · source: { 'app|table': where the reference schema has it from } ·
 *  parse: the files that do not parse · modules [[app, file]] · tags [[tag, file, line]] · globals [[name, file, line]] · twice: comb.js definedTwice · said: the lines the generator prints for its totals.
 *  res: the whole build, for the caller that made it (never kept on disk). */
async function statements(dir, refsOf, sites) {
  const apps = G().APPS.filter(a => fs.existsSync(path.join(dir, a))), out = { st: [], source: {}, parse: [], modules: [], tags: [], globals: [], twice: [], said: [] };
  if (!apps.length) return out;
  const res = await G().buildAll({ root: dir, apps, refsOf });
  for (const r of res.parts || [res]) {
    const app = r.app, by = new Map();
    for (const a of r.access) {   // one access row per table: put a statement together again
      const k = [a.file, a.line, a.pos, a.fn, a.handle, a.sql].join('\0'); let s = by.get(k);
      if (!s) by.set(k, s = { app, file: a.file, line: a.line, fn: a.fn, handle: a.handle, sql: a.sql, cert: a.certainty, detail: a.detail || a.why || '', tables: [], acc: [], loadedBy: a.loadedBy || '', ddl: a.mode === 'DDL' });
      if (a.table !== '(none)') { s.tables.push(a.table); s.acc.push([a.table, a.mode]); }
    }
    out.st.push(...by.values()); r.tables.forEach(t => { out.source[app + '|' + t.name] = t.source; }); out.parse.push(...r.parseErrors);
    out.modules.push(...r.modules.map(m => [app, m.file])); out.tags.push(...r.tagSites.map(t => [t.tag, t.file, t.line])); out.globals.push(...r.globalSites.map(g => [g.name, g.file, g.line]));
  }
  out.said = [G().statLine(res), G().callsLine(res), G().outlineLine(res)]; out.twice = require(path.join(__dirname, 'comb.js')).definedTwice(dir, sites || {});
  return Object.defineProperty(out, 'res', { value: res });   // not enumerable: JSON.stringify leaves it out of the kept file
}

async function inSnapshot(files, read, sites, use) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf_tables_'));
  try { return await use(dir, snapshot(dir, files, read, sites)); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** The base commit's side, built once and kept (its field index too: fields.js baseSites). */
async function baseStatements(root, ref, refsOf) {
  const io = require(path.join(TOOL, 'scripts', 'lib', 'manifest_source.js')).gitIo(root, ref), h = crypto.createHash('sha1');
  GEN_FILES.forEach(f => h.update(fs.readFileSync(path.join(TOOL, f))));
  for (const app of G().APPS) for (const r of refsOf(app)) { const s = fs.statSync(r); h.update([app, path.basename(r), s.size, Math.round(s.mtimeMs)].join('|') + '\n'); }
  const erp = await require(path.join(TOOL, 'scripts', 'lib', 'erp_schema.js')).ofRefs(refsOf('erp')); if (erp) h.update(JSON.stringify(erp.rows));   // JASAD V1b: the ERP's tables are the started kernel's, not the seed file's alone
  const file = path.join(F.cacheDir(), io.sha + '_' + h.digest('hex').slice(0, 10) + '.tables.json');
  if (fs.existsSync(file)) return Object.assign(JSON.parse(fs.readFileSync(file, 'utf8')), { sha: io.sha, cached: true });
  const names = io.list('').filter(wanted); io.prefetch(names);
  const sites = F.baseSites(root, io.sha).fields, out = await inSnapshot(names, io.read, sites, async (dir, digest) => Object.assign(await statements(dir, refsOf, sites), { digest }));
  fs.mkdirSync(F.cacheDir(), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out));
  return Object.assign(out, { sha: io.sha, cached: false });
}

/** Every table or view whose CREATE / ALTER text differs between the two sides, by the file that holds it: { app, table, was, now, lost: columns that file no longer gives it }. SQL = sql.js. */
function changedDdl(before, after, SQL) {
  const SHAPE = /^\s*(?:CREATE\s+(?:TEMP\w*\s+)?(?:VIRTUAL\s+)?(?:TABLE|VIEW)|ALTER)\b/i, by = side => { const m = new Map(); for (const s of side.st) if (s.ddl && SHAPE.test(s.sql) && s.tables[0]) { const k = s.app + '|' + s.tables[0] + '|' + s.file; if (!m.has(k)) m.set(k, []); m.get(k).push(s); } return m; };
  const cols = list => { const db = new SQL.Database(); for (const s of list) { try { db.exec(s.sql); } catch (e) { /* a view over other tables, or a module sql.js lacks */ } }
    let r = []; try { r = db.exec("SELECT name FROM pragma_table_info('" + (list[0] ? list[0].tables[0] : '').replace(/'/g, "''") + "')"); } catch (e) { /* none */ } db.close(); return r[0] ? r[0].values.map(v => String(v[0]).toLowerCase()) : []; };
  const b = by(before), a = by(after), out = [];
  for (const k of new Set([...b.keys(), ...a.keys()])) {
    const was = b.get(k) || [], now = a.get(k) || [], gone = was.filter(s => !now.some(x => x.sql === s.sql)), fresh = now.filter(s => !was.some(x => x.sql === s.sql));
    if (!gone.length && !fresh.length) continue;
    const have = new Set(cols(now)), [app, table, file] = k.split('|');
    out.push({ app, table, file, gone, fresh, left: now.length > 0, lost: cols(was).filter(c => !have.has(c)) });
  }
  // a table that has no CREATE left in the file, beside a new one the same function creates: a rename
  for (const c of out.filter(x => !x.left)) { const n = out.find(x => x.app === c.app && x.file === c.file && !x.gone.length && x.fresh.some(s => c.gone.some(g => g.fn === s.fn))); if (n) c.renamed = { table: n.table, line: n.fresh[0].line }; }
  return out;
}

/** The CREATE / ALTER that changed, for the tables a statement names. */
function ddlOf(s, changed) {
  const asked = (/no such table: (?:\w+\.)?([\w$]+)/.exec(s.detail) || [])[1], names = new Set(s.tables.concat(asked ? [asked.toLowerCase()] : []));
  const c = changed.filter(x => x.app === s.app && names.has(x.table)).sort((x, y) => (y.gone.length > 0) - (x.gone.length > 0))[0]; if (!c) return { at: '', say: 'no CREATE or ALTER of its tables changed' };
  if (c.renamed) return { at: c.file + ':' + c.renamed.line, say: 'the CREATE of ' + c.table + ' makes ' + c.renamed.table + ' now: ' + c.file + ':' + c.renamed.line };
  if (!c.left) return { at: c.file + ':' + c.gone[0].line, say: 'the CREATE of ' + c.table + ' is gone: it was at ' + c.file + ':' + c.gone[0].line };
  const at = c.file + ':' + (c.fresh[0] ? c.fresh[0].line : c.gone[0].line);
  return { at, say: (c.fresh.length ? 'the ' + (/^\s*ALTER/i.test(c.fresh[0].sql) ? 'ALTER' : 'CREATE') + ' of ' + c.table + ' changed: ' : 'a CREATE or ALTER of ' + c.table + ' is gone: it was at ') + at + (c.lost.length ? ' (lost: ' + c.lost.join(', ') + ')' : '') };
}

/** Pure but for SQL (sql.js, to read the columns of a CREATE): the two sides against each other. Rows: { File, Line, Function, Kind, Where, Statement, Was, Said, DdlAt, Ddl, Handle }. */
function judge(before, after, SQL) {
  // SQLite's answer depends on the app's schemas and the statement's text only, so the text is the identity: a moved line or file is the same statement
  const key = s => s.app + '|' + s.sql, was = new Map(), now = new Set(after.st.map(key)), place = s => [s.app, s.file, s.fn].join('|'), verb = s => (/^\s*(\w+)/.exec(s.sql) || [, ''])[1].toUpperCase();
  for (const s of before.st) was.set(key(s), was.get(key(s)) || OK(s.cert));
  const left = before.st.filter(s => OK(s.cert) && !now.has(key(s))), changed = changedDdl(before, after, SQL), rows = []; let already = 0, fresh = 0;
  for (const s of after.st) {
    if (s.cert !== 'UNKNOWN') continue;
    let kind = was.get(key(s)) ? 'statement' : null, old = null;
    if (!kind && was.has(key(s))) { already++; continue; }
    if (!kind) { const i = left.findIndex(x => place(x) === place(s) && verb(x) === verb(s)); if (i < 0) { fresh++; continue; } old = left.splice(i, 1)[0]; kind = 'edited'; }
    const d = ddlOf(s, changed);
    rows.push({ File: s.file, Line: s.line, Function: s.fn, Kind: kind, Where: F.isProd(s.file) ? 'app' : 'test', Statement: s.sql, Was: old ? old.sql : '', Said: s.detail, DdlAt: d.at, Ddl: d.say, Handle: s.handle });
  }
  rows.sort((p, q) => (p.Where === q.Where ? 0 : p.Where === 'app' ? -1 : 1) || (p.File < q.File ? -1 : p.File > q.File ? 1 : p.Line - q.Line));
  // a table that lost a column here, while the reference schema has it from a reference database, or from another file's CREATE that this change did not touch: its
  // readers were judged against that one. (A CREATE that this change moved to another file is judged: the schema has it from there.)
  const src = c => after.source[c.app + '|' + c.table] || 'not in the reference schema', file = c => (/^code:(.*):\d+$/.exec(src(c)) || [])[1];
  const hidden = changed.filter(c => c.lost.length && (src(c).startsWith('db:') || (file(c) && file(c) !== c.file && !changed.some(x => x.app === c.app && x.table === c.table && x.file === file(c) && x.fresh.length))))
    .map(c => ({ Table: c.table, File: c.file, Line: (c.fresh[0] || c.gone[0]).line, Lost: c.lost, HeldBy: src(c).replace(/^(?:db|code):/, '') }));
  const app = rows.filter(r => r.Where === 'app').length, judged = before.st.filter(s => OK(s.cert)).length;
  return { rows, hidden, parse: after.parse, stats: { statements_before: before.st.length, statements_after: after.st.length, prepared_before: judged, sites: rows.length, app, tests: rows.length - app, edited: rows.filter(r => r.Kind === 'edited').length,
    dict_save: rows.filter(r => /^DictSave\./.test(r.Handle)).length, already_unknown: already, new_unknown: fresh, ddl_changed: changed.length, not_judged: hidden.length, parse_errors: after.parse.length,
    verdict: app ? 'BROKEN' : rows.length ? 'TESTS-ONLY' : !judged || hidden.length || after.parse.length > before.parse.length ? 'INCONCLUSIVE' : 'CLEAN' } };
}

/** The two sides, each built once: { base, after, same, sites: the tree's field index, SQL, seconds }. `review` asks this too.
 *  @param {{root:string, base?:string, refs?:string[], sites?:object}} o  refs: the reference databases (default: the dictionary's own, the same files for both sides) */
async function sides(o) {
  const t0 = Date.now(), root = path.resolve(o.root), kept = {}, refsOf = app => kept[app] || (kept[app] = o.refs || G().defaultRefs(root, app));
  const P = require(path.join(TOOL, 'witness_kit', 'paths.js')), SQL = await require(P.nodeModule('sql.js'))();
  const base = await baseStatements(root, o.base || 'HEAD', refsOf), files = require(path.join(TOOL, 'scripts', 'lib', 'tracked_files.js')).workingFiles(root);
  if (!files) throw new Error(root + ' is not a git working tree');
  let same = false; const sites = o.sites || F.sitesOf(root);
  const after = await inSnapshot(files, f => fs.readFileSync(path.join(root, f)), sites, async (dir, digest) => (same = digest === base.digest) ? base : statements(dir, refsOf, sites));
  return { base, after, same, sites, SQL, seconds: Math.round((Date.now() - t0) / 100) / 10 };
}
async function brokenTables(o) { const s = await sides(o); return Object.assign(judge(s.base, s.after, s.SQL), { base: s.base.sha, cached: s.base.cached, same: s.same, seconds: s.seconds }); }

const line = r => { const s = r.stats; return '§BROKEN_TABLES base=' + r.base.slice(0, 9) + ' statements=' + s.statements_before + '->' + s.statements_after + ' prepared_at_base=' + s.prepared_before + ' refused_now=' + s.sites + ' (app=' + s.app + ' tests=' + s.tests + '; edited=' + s.edited + ' dict_save=' + s.dict_save + ')' +
  ' already_unknown=' + s.already_unknown + ' new_unknown=' + s.new_unknown + ' ddl_changed=' + s.ddl_changed + ' not_judged=' + s.not_judged + ' parse_errors=' + s.parse_errors + ' tree=' + (r.same ? 'same_as_base' : 'read') + ' base_dict=' + (r.cached ? 'kept' : 'built') + ' seconds=' + r.seconds + ' verdict=' + s.verdict; };
const cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
// a statement with a run-time part is asked with that part as `?` first, so SQLite may stumble there and never reach the column
const said = r => r.Kind === 'statement' && /syntax error/.test(r.Said) ? 'refused (its run-time part hides the reason: ' + r.Said + ')' : r.Said;
const message = r => (/^DictSave\./.test(r.Handle) ? r.Handle + ' writes ' : '') + cut(r.Statement, 160) + ' · SQLite: ' + said(r) + ' · ' + r.Ddl + (r.Kind === 'edited' ? ' · this statement was edited in the same change' : '');
const say = r => r.File + ':' + r.Line + ': ' + (r.Where === 'app' ? 'error' : 'warning (a test)') + ': ' + message(r);
const sayHidden = h => h.File + ':' + h.Line + ': not judged: ' + h.Table + ' lost ' + h.Lost.join(', ') + ' here, but ' + h.HeldBy + ' holds a table of that name, so its readers were judged against that one';

module.exports = { brokenTables, sides, judge, changedDdl, line, message, say, sayHidden };
