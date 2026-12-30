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
//   - R5b: a changed table that a reference database ALSO holds is judged against the code's own CREATE on each side (a second build of the apps concerned, with that
//     database's copy of the table left out: build()'s option `own`). A table the change did not touch keeps the reference's word.
//   - What still cannot be judged is a `not judged` row with its reason (Why), never CLEAN: noOwn() and unjudged() below name them.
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
 *  made: [{ app, table, file, line, text }] the static CREATE / ALTER the build ran (R5b)
 *  own (R5b): Map app -> the tables judged by the code's own CREATE; only those apps are read then.
 *  res: the whole build, for the caller that made it (never kept on disk). */
async function statements(dir, refsOf, sites, own) {
  const apps = G().APPS.filter(a => fs.existsSync(path.join(dir, a)) && (!own || own.has(a))), out = { st: [], source: {}, made: [], parse: [], modules: [], tags: [], globals: [], twice: [], said: [] };
  if (!apps.length) return out;
  const res = await G().buildAll({ root: dir, apps, refsOf, ownOf: own && (a => [...own.get(a)]) });
  for (const r of res.parts || [res]) {
    const app = r.app, by = new Map();
    for (const d of r.ddl) out.made.push(Object.assign({ app }, d));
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

/** The base commit's side, built once and kept (R5b: and once more for the tables a change asks for by the code's own CREATE; its field index too: fields.js baseSites). */
async function baseStatements(root, ref, refsOf, own) {
  const io = require(path.join(TOOL, 'scripts', 'lib', 'manifest_source.js')).gitIo(root, ref), h = crypto.createHash('sha1');
  GEN_FILES.forEach(f => h.update(fs.readFileSync(path.join(TOOL, f))));
  for (const app of G().APPS) for (const r of refsOf(app)) { const s = fs.statSync(r); h.update([app, path.basename(r), s.size, Math.round(s.mtimeMs)].join('|') + '\n'); }
  const erp = await require(path.join(TOOL, 'scripts', 'lib', 'erp_schema.js')).ofRefs(refsOf('erp')); if (erp) h.update(JSON.stringify(erp.rows));   // JASAD V1b: the ERP's tables are the started kernel's, not the seed file's alone
  if (own) h.update(JSON.stringify([...own].map(([a, t]) => [a, [...t].sort()])));
  const file = path.join(F.cacheDir(), io.sha + '_' + h.digest('hex').slice(0, 10) + '.tables.json');
  if (fs.existsSync(file)) return Object.assign(JSON.parse(fs.readFileSync(file, 'utf8')), { sha: io.sha, cached: true });
  const names = io.list('').filter(wanted); io.prefetch(names);
  const sites = F.baseSites(root, io.sha).fields, out = await inSnapshot(names, io.read, sites, async (dir, digest) => Object.assign(await statements(dir, refsOf, sites, own), { digest }));
  fs.mkdirSync(F.cacheDir(), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out));
  return Object.assign(out, { sha: io.sha, cached: false });
}

/** Every table or view whose CREATE / ALTER text differs between the two sides, by the file that holds it: { app, table, was, now, lost: columns that file no longer gives it }. SQL = sql.js. */
function changedDdl(before, after, SQL) {
  const SHAPE = /^\s*(?:CREATE\s+(?:TEMP\w*\s+)?(?:VIRTUAL\s+)?(?:TABLE|VIEW)|ALTER)\b/i, by = side => { const m = new Map(); for (const s of side.st) if (s.ddl && SHAPE.test(s.sql) && s.tables[0]) { const k = s.app + '|' + s.tables[0] + '|' + s.file; if (!m.has(k)) m.set(k, []); m.get(k).push(s); } return m; };
  const raw = side => { const m = new Map(side.made.map(d => [[d.app, d.table, d.file, d.line].join('|'), d.text])); return s => m.get([s.app, s.tables[0], s.file, s.line].join('|')) || s.sql; }, rawB = raw(before), rawA = raw(after);   // the text as written: a `--` comment ends at its line
  const cols = (list, text) => { const db = new SQL.Database(); for (const s of list) { try { db.exec(text(s)); } catch (e) { /* a view over other tables, or a module sql.js lacks */ } }
    let r = []; try { r = db.exec("SELECT name FROM pragma_table_info('" + (list[0] ? list[0].tables[0] : '').replace(/'/g, "''") + "')"); } catch (e) { /* none */ } db.close(); return r[0] ? r[0].values.map(v => String(v[0]).toLowerCase()) : []; };
  const b = by(before), a = by(after), out = [];
  for (const k of new Set([...b.keys(), ...a.keys()])) {
    const was = b.get(k) || [], now = a.get(k) || [], gone = was.filter(s => !now.some(x => x.sql === s.sql)), fresh = now.filter(s => !was.some(x => x.sql === s.sql));
    if (!gone.length && !fresh.length) continue;
    const have = new Set(cols(now, rawA)), [app, table, file] = k.split('|');
    // hid: columns the changed statement itself lost while the file still gives them, by another CREATE of the table that stands beside it
    const each = (list, text) => new Set(list.flatMap(s => cols([s], text))), keep = each(fresh, rawA);
    out.push({ app, table, file, gone, fresh, left: now.length > 0, lost: cols(was, rawB).filter(c => !have.has(c)), hid: fresh.length ? [...each(gone, rawB)].filter(c => have.has(c) && !keep.has(c)) : [] });
  }
  // a table that has no CREATE left in the file, beside a new one the same function creates: a rename
  for (const c of out.filter(x => !x.left)) { const n = out.find(x => x.app === c.app && x.file === c.file && !x.gone.length && x.fresh.some(s => c.gone.some(g => g.fn === s.fn))); if (n) c.renamed = { table: n.table, line: n.fresh[0].line }; }
  // R5b: a shared file's CREATE is also the CREATE of each app that takes it (its manifest lists the file): the change is that app's too
  for (const c of out.filter(x => x.app === 'common')) for (const app of new Set([...before.made, ...after.made].filter(d => d.app !== 'common' && d.table === c.table && d.file === c.file).map(d => d.app))) out.push(Object.assign({}, c, { app, shared: true }));
  return out;
}

const RUN_TIME = '${}', CREATES = /^\s*CREATE\b/i, fromDb = src => /^db:/.test(src || ''), holder = src => String(src || '').replace(/^(?:db|code):/, ''), sourceOf = (side, c) => side.source[c.app + '|' + c.table] || '';
/** R5b: may this changed table be judged by the code's own CREATE on both sides? '' = yes, else the reason why not. `lone(text)` = SQLite runs that CREATE in an empty database. */
function noOwn(c, before, after, lone) {
  const mine = side => side.made.filter(d => d.app === c.app && d.table === c.table && CREATES.test(d.text)), was = mine(before), now = mine(after), src = sourceOf(before, c);
  const other = src.endsWith('+boot') ? 'only the ERP\'s start creates it, and both sides are read with the start of the working tree' : '';
  if (!was.length) return other || (c.gone.concat(c.fresh).some(s => CREATES.test(s.sql) && s.sql.includes(RUN_TIME)) ? 'the code creates it with a statement put together at run time' : 'the code holds no CREATE of it that could be read before the change, only an ALTER');
  if (!was.concat(now).every(d => lone(d.text))) return 'SQLite cannot run its CREATE on its own here (it needs another table, or a module this SQLite lacks)';
  if (!now.length && c.gone.concat(c.fresh).length && !c.renamed) return c.fresh.some(s => s.sql.includes(RUN_TIME)) ? 'the code creates it with a statement put together at run time now' : 'the code creates it no more, and whether the opened database still has it is not in the code';
  return '';
}
/** R5b: which tables of which apps are judged by the code's own CREATE: those a change touched and a reference database holds. -> { own: Map app -> Set, why: Map 'app|table' -> reason, held: Map 'app|table' -> the database that holds it } */
function ownPlan(before, after, changed, SQL) {
  const lone = text => { const db = new SQL.Database(); try { db.exec(text); return true; } catch (e) { return false; } finally { db.close(); } }, own = new Map(), why = new Map();
  for (const c of process.env.BROKEN_TABLES_OWN === '0' ? [] : changed) {   // BROKEN_TABLES_OWN=0 = the rule before R5b (the witness's red control)
    const held = fromDb(sourceOf(before, c)) || fromDb(sourceOf(after, c)); if (!c.gone.length || (!held && !c.gone.concat(c.fresh).some(s => s.sql.includes(RUN_TIME)))) continue;   // nothing was taken away, or today's rule reads the code's own CREATE already
    const no = noOwn(c, before, after, lone); if (no) { why.set(c.app + '|' + c.table, no); continue; }
    if (held) (own.get(c.app) || own.set(c.app, new Set()).get(c.app)).add(c.table);
  }
  return { own, why, held: new Map(changed.map(c => [c.app + '|' + c.table, [sourceOf(before, c), sourceOf(after, c)].find(fromDb)])) };
}
/** R5b: a side judged by the reference rule, with the apps of `own` judged again. A statement the own CREATE refuses at the BASE while the reference took it names something only the reference's
 *  copy has: the own CREATE says nothing about it. It keeps the reference's word (`byRef`: the changed tables it names). */
function mixed(side, again, own, isBase, byRef) {
  const key = s => s.app + '|' + s.sql, ref = new Map(side.st.map(s => [key(s), s]));
  const st = side.st.filter(s => !own.has(s.app)).concat(again.st.map(s => { const r = ref.get(key(s)); if (OK(s.cert) || !r || !OK(r.cert)) return s;
    if (isBase) byRef.set(key(s), s.detail);
    const noTable = d => /no such table/.test(d || ''); if (!isBase && byRef.has(key(s)) && noTable(s.detail) && !noTable(byRef.get(key(s)))) return s;   // the table itself is gone now: that the own CREATE does say
    return byRef.has(key(s)) ? Object.assign({}, r, { file: s.file, line: s.line, fn: s.fn, handle: s.handle, byRef: s.tables.filter(t => own.get(s.app).has(t)) }) : Object.assign({}, s, { refTakes: true }); }));
  return Object.assign({}, side, { st, source: Object.assign({}, side.source, again.source) });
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

/** The changed tables whose readers were not (all) judged, each with its reason: { Table, App, File, Line, Lost, HeldBy, Why }. */
function unjudged(changed, before, after, plan) {
  const out = [], seen = new Set();
  for (const c of changed) {
    const src = sourceOf(after, c), file = (/^code:(.*):\d+$/.exec(src) || [])[1], owned = plan.own.has(c.app) && plan.own.get(c.app).has(c.table), n = after.st.filter(s => s.app === c.app && s.byRef && s.byRef.includes(c.table)).length;
    let why = plan.why.get(c.app + '|' + c.table) || '';
    // another file's CREATE that this change did not touch makes the table: its readers were judged against that one. (A CREATE that this change moved to another file is judged.)
    if (!why && c.lost.length && file && file !== c.file && !changed.some(x => x.app === c.app && x.table === c.table && x.file === file && x.fresh.length)) why = 'the CREATE in ' + file + ' makes the table, and this change left it as it was, so its readers were judged against that one';
    if (!why && !c.lost.length && c.hid.length && file === c.file) why = 'another CREATE of it in the same file (' + holder(src) + '), left as it was, makes the table, so its readers were judged against that one';
    if (!why && c.lost.length && !owned && fromDb(src)) why = holder(src) + ' holds a table of that name, so its readers were judged against that one';
    if (!why && c.lost.length && owned && n) why = n + ' statement(s) name something only ' + holder(plan.held.get(c.app + '|' + c.table)) + ' has, so the code\'s own CREATE does not judge them; the others were judged';
    const k = [c.table, c.file, why].join('|'); if (!why || seen.has(k)) continue; seen.add(k);   // a shared file's CREATE, once for the apps that say the same
    out.push({ Table: c.table, App: c.app, File: c.file, Line: (c.fresh[0] || c.gone[0]).line, Lost: c.lost.length ? c.lost : c.hid, HeldBy: holder(src || (plan.held && plan.held.get(c.app + '|' + c.table))) || 'nothing', Why: why });
  }
  return out;
}

/** Pure but for SQL (sql.js, to read the columns of a CREATE): the two sides against each other. plan (R5b): { own, why, held } of ownPlan, when a changed table was judged again. Rows: { File, Line, Function, Kind, Where, Statement, Was, Said, DdlAt, Ddl, Handle }. */
function judge(before, after, SQL, plan) {
  // SQLite's answer depends on the app's schemas and the statement's text only, so the text is the identity: a moved line or file is the same statement
  const key = s => s.app + '|' + s.sql, was = new Map(), now = new Set(after.st.map(key)), place = s => [s.app, s.file, s.fn].join('|'), verb = s => (/^\s*(\w+)/.exec(s.sql) || [, ''])[1].toUpperCase();
  for (const s of before.st) was.set(key(s), was.get(key(s)) || OK(s.cert));
  const left = before.st.filter(s => OK(s.cert) && !now.has(key(s))), changed = changedDdl(before, after, SQL), rows = []; let already = 0, fresh = 0;
  for (const s of after.st) {
    if (s.cert !== 'UNKNOWN') continue;
    let kind = was.get(key(s)) ? 'statement' : null, old = null;
    if (!kind && was.has(key(s))) { already++; continue; }
    if (!kind && s.refTakes) { const i = left.findIndex(x => x.byRef && place(x) === place(s) && verb(x) === verb(s)); if (i >= 0) { left.splice(i, 1); fresh++; continue; } }   // R5b: it named something only the reference has before the change too
    if (!kind) { const i = left.findIndex(x => place(x) === place(s) && verb(x) === verb(s)); if (i < 0) { fresh++; continue; } old = left.splice(i, 1)[0]; kind = 'edited'; }
    const d = ddlOf(s, changed);
    rows.push({ File: s.file, Line: s.line, Function: s.fn, Kind: kind, Where: F.isProd(s.file) ? 'app' : 'test', Statement: s.sql, Was: old ? old.sql : '', Said: s.detail, DdlAt: d.at, Ddl: d.say, Handle: s.handle });
  }
  rows.sort((p, q) => (p.Where === q.Where ? 0 : p.Where === 'app' ? -1 : 1) || (p.File < q.File ? -1 : p.File > q.File ? 1 : p.Line - q.Line));
  const hidden = unjudged(changed, before, after, plan || { own: new Map(), why: new Map() });
  const app = rows.filter(r => r.Where === 'app').length, judged = before.st.filter(s => OK(s.cert)).length;
  return { rows, hidden, parse: after.parse, stats: { statements_before: before.st.length, statements_after: after.st.length, prepared_before: judged, sites: rows.length, app, tests: rows.length - app, edited: rows.filter(r => r.Kind === 'edited').length,
    own_judged: plan ? [...plan.own.values()].reduce((n, t) => n + t.size, 0) : 0, own_refuses: after.st.filter(s => s.byRef).length,
    dict_save: rows.filter(r => /^DictSave\./.test(r.Handle)).length, already_unknown: already, new_unknown: fresh, ddl_changed: changed.filter(c => !c.shared).length, not_judged: hidden.length, parse_errors: after.parse.length,
    verdict: app ? 'BROKEN' : rows.length ? 'TESTS-ONLY' : !judged || hidden.length || after.parse.length > before.parse.length ? 'INCONCLUSIVE' : 'CLEAN' } };
}

/** The two sides, each built once: { base, after, same, sites: the tree's field index, SQL, seconds }. `review` asks this too.
 *  @param {{root:string, base?:string, refs?:string[], sites?:object}} o  refs: the reference databases (default: the dictionary's own, the same files for both sides) */
async function sides(o) {
  const t0 = Date.now(), root = path.resolve(o.root), kept = {}, refsOf = app => kept[app] || (kept[app] = o.refs || G().defaultRefs(root, app));
  const P = require(path.join(TOOL, 'witness_kit', 'paths.js')), SQL = await require(P.nodeModule('sql.js'))();
  const base = await baseStatements(root, o.base || 'HEAD', refsOf), files = require(path.join(TOOL, 'scripts', 'lib', 'tracked_files.js')).workingFiles(root);
  if (!files) throw new Error(root + ' is not a git working tree');
  let same = false, b = base, plan = null; const sites = o.sites || F.sitesOf(root);
  const after = await inSnapshot(files, f => fs.readFileSync(path.join(root, f)), sites, async (dir, digest) => {
    if ((same = digest === base.digest)) return base;
    const now = await statements(dir, refsOf, sites); plan = ownPlan(base, now, changedDdl(base, now, SQL), SQL); if (!plan.own.size) return now;
    const byRef = new Map(); b = Object.assign(mixed(base, await baseStatements(root, base.sha, refsOf, plan.own), plan.own, true, byRef), { sha: base.sha });
    // the whole build stays on the judged side (review.js writes its dictionary from it): a spread copy would drop it
    return Object.defineProperty(mixed(now, await statements(dir, refsOf, sites, plan.own), plan.own, false, byRef), 'res', { value: now.res });
  });
  return { base: b, after, same, sites, plan, SQL, seconds: Math.round((Date.now() - t0) / 100) / 10 };
}
async function brokenTables(o) { const s = await sides(o); return Object.assign(judge(s.base, s.after, s.SQL, s.plan), { base: s.base.sha, cached: s.base.cached, same: s.same, seconds: s.seconds }); }

const line = r => { const s = r.stats; return '§BROKEN_TABLES base=' + r.base.slice(0, 9) + ' statements=' + s.statements_before + '->' + s.statements_after + ' prepared_at_base=' + s.prepared_before + ' refused_now=' + s.sites + ' (app=' + s.app + ' tests=' + s.tests + '; edited=' + s.edited + ' dict_save=' + s.dict_save + ')' +
  ' already_unknown=' + s.already_unknown + ' new_unknown=' + s.new_unknown + ' ddl_changed=' + s.ddl_changed + ' own_create=' + s.own_judged + ' own_refuses=' + s.own_refuses + ' not_judged=' + s.not_judged + ' parse_errors=' + s.parse_errors + ' tree=' + (r.same ? 'same_as_base' : 'read') + ' base_dict=' + (r.cached ? 'kept' : 'built') + ' seconds=' + r.seconds + ' verdict=' + s.verdict; };
const cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
// a statement with a run-time part is asked with that part as `?` first, so SQLite may stumble there and never reach the column
const said = r => r.Kind === 'statement' && /syntax error/.test(r.Said) ? 'refused (its run-time part hides the reason: ' + r.Said + ')' : r.Said;
const message = r => (/^DictSave\./.test(r.Handle) ? r.Handle + ' writes ' : '') + cut(r.Statement, 160) + ' · SQLite: ' + said(r) + ' · ' + r.Ddl + (r.Kind === 'edited' ? ' · this statement was edited in the same change' : '');
const say = r => r.File + ':' + r.Line + ': ' + (r.Where === 'app' ? 'error' : 'warning (a test)') + ': ' + message(r);
const sayHidden = h => h.File + ':' + h.Line + ': not judged: ' + h.Table + (h.Lost.length ? ' lost ' + h.Lost.join(', ') + ' here' : ' changed here') + ', but ' + h.Why;

module.exports = { brokenTables, sides, judge, changedDdl, line, message, say, sayHidden };
