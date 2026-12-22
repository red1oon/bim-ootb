#!/usr/bin/env node
// scripts/dict_save_freeze.js — JASAD G2b: keep a hand-written save, as it stood, BEFORE it is moved to common/dict_save.js.
// Spec: bim-compiler prompts/JASAD_ROADMAP.md §G2b "Decided 3". Read by W-DICT-SAVE (common/tests/witness_dict_save.js). Read the § log after every run.
// ISSUE: a move is proved against the OLD statement; an old statement typed by hand into a witness can be typed wrong, and is gone from the tree after the move.
// WHAT: by parse (espree), for each site <file>:<line>, one row { file, line, commit, fn, table, verb, via, sql, args } into common/tests/dict_save_sites.json:
//   the statement's text and the SOURCE text of each bound value. A site already in the file is refused: a frozen row is written once.
//   via "run"     = db.run('<sql>', [a, b])            the values are the array literal of the call
//   via "prepare" = st = db.prepare('<sql>') … st.run([a, b])   the values are the array literal of the ONE run of that statement
// A site that cannot be paired by parse (values in a variable, a spread, two runs, a value written inside the SQL) is refused with its reason: do not move it.
// Usage: node scripts/dict_save_freeze.js [--rev <commit>] [--dry] [--stays "<reason>"] <file>:<line> …     (--rev: read the files from that commit; default = the tree, stamped HEAD)
//   --stays: the row save(s) on that line are NOT moved: one row each { file, line, commit, fn, table, sql, why } in the file's `stays` list (what is left, and why).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const paths = require('../witness_kit/paths.js'), gen = require('./gen_code_dict.js');
const FILE = 'common/tests/dict_save_sites.json';
const flat = s => String(s).replace(/\s+/g, ' ').trim();
const isFn = n => /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);

function parse(src) { return require(paths.nodeModule('espree')).parse(src, { ecmaVersion: 'latest', sourceType: 'script', range: true, loc: true }); }
/** Every node with its parent, its named function (named as the dictionary names it) and the innermost function node around it. */
function each(ast, visit) {
  (function walk(n, parent, fn, scope) {
    if (isFn(n)) { fn = gen.fnName(n, parent) || fn; scope = n; }
    visit(n, parent, fn, scope);
    for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range') continue; const v = n[k]; for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') walk(c, n, fn, scope); }
  })(ast, null, '(top level)', ast);
}
/** The text of a string written in one piece or as 'a' + 'b'; null when any part is known only at run time. */
function textOf(n) {
  if (!n) return null;
  if (n.type === 'Literal') return typeof n.value === 'string' ? n.value : null;
  if (n.type === 'TemplateLiteral') return n.expressions.length ? null : n.quasis[0].value.cooked;
  if (n.type === 'BinaryExpression' && n.operator === '+') { const a = textOf(n.left), b = textOf(n.right); return a == null || b == null ? null : a + b; }
  return null;
}
/** The source text of each element of an array literal, or null (a variable, a spread, a hole). */
function valuesOf(src, n) { return n && n.type === 'ArrayExpression' && n.elements.every(e => e && e.type !== 'SpreadElement') ? n.elements.map(e => flat(src.slice(e.range[0], e.range[1]))) : null; }
/** The values the ONE `st.run([…])` of a prepared statement binds: { args } or { why }. decl = the parent of the prepare call. */
function runOf(src, call, parent, scope) {
  const st = parent && parent.type === 'VariableDeclarator' && parent.init === call && parent.id.type === 'Identifier' ? parent.id.name : null;
  if (!st) return { why: 'the prepared statement is not kept in a plain variable' };
  const runs = [], sets = []; let other = 0;
  each(scope, (n, p) => {
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === st) { const m = n.callee.property.name; if (m === 'run') runs.push(n); else if (m !== 'free') other++; }
    if ((n.type === 'VariableDeclarator' && n.id.name === st) || (n.type === 'AssignmentExpression' && n.left.name === st)) sets.push(n);
  });
  if (sets.length !== 1 || runs.length !== 1 || other) return { why: `the statement ${st} is set ${sets.length}x, run ${runs.length}x, used otherwise ${other}x in its function (one run is needed)` };
  const args = runs[0].arguments.length === 1 ? valuesOf(src, runs[0].arguments[0]) : null;
  return args ? { args } : { why: `${st}.run(…) is not given one array literal` };
}
const VERB = [[/^INSERT\s+OR\s+REPLACE\b/i, 'replace'], [/^INSERT\s+OR\s+IGNORE\b/i, 'insertIgnore'], [/^INSERT\b/i, 'insert'], [/^UPDATE\b/i, 'update'], [/^DELETE\b.*\bWHERE\b/i, 'remove'], [/^DELETE\b/i, 'clear']];
/** The db.run / db.prepare calls of a literal statement on one line. */
function hitsOn(src, line) {
  const hits = [];
  each(parse(src), (n, parent, fn, scope) => { if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && /^(?:run|prepare)$/.test(n.callee.property.name) && n.arguments[0] && (n.arguments[0].loc.start.line === line || n.loc.start.line === line) && textOf(n.arguments[0]) != null) hits.push({ n, parent, fn, scope, sql: flat(textOf(n.arguments[0])) }); });
  return hits;
}
const writes = sql => gen.tokenize(sql).acc.find(a => a.mode === 'W').table;
/** The row saves of one line that stay hand-written. */
const stayRows = (src, file, line, commit, why) => hitsOn(src, line).filter(h => gen.isRowSave(h.sql)).map(h => ({ file, line, commit, fn: h.fn, table: writes(h.sql), sql: h.sql, why }));
/** One hand-written site -> { row } or { why }. */
function freezeSite(src, file, line, commit) {
  const hit = hitsOn(src, line)[0];
  if (!hit) return { why: 'no db.run / db.prepare of a literal statement on this line' };
  const sql = hit.sql;
  if (!gen.isRowSave(sql)) return { why: 'not a plain row save (a value or a condition is written in the SQL): ' + sql.slice(0, 120) };
  const via = hit.n.callee.property.name, r = via === 'prepare' ? runOf(src, hit.n, hit.parent, hit.scope) : hit.n.arguments.length < 2 ? { args: [] } : { args: valuesOf(src, hit.n.arguments[1]) };
  if (!r.args) return { why: r.why || 'the values are not an array literal at the call' };
  const marks = (sql.match(/\?/g) || []).length; if (marks !== r.args.length) return { why: `${marks} ? but ${r.args.length} values` };
  return { row: { file, line, commit, fn: hit.fn, table: writes(sql), verb: VERB.find(v => v[0].test(sql))[1], via, sql, args: r.args } };
}
/** Every DictSave call of a source text, in order: { verb, via, fn, line, table, cols, where, args } (args = the source text of each value; null = not readable). */
function engineCalls(src) {
  const out = [], str = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : null;
  each(parse(src), (n, parent, fn, scope) => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.object.type !== 'Identifier' || n.callee.object.name !== 'DictSave') return;
    const m = n.callee.property.name, a = n.arguments; if (m === 'sqlOf') return;
    const obj = o => o && o.type === 'ObjectExpression' ? o.properties.map(p => [p.key && !p.computed ? p.key.name || p.key.value : null, p.value ? flat(src.slice(p.value.range[0], p.value.range[1])) : null]) : [];
    if (m === 'prepare') { const list = x => x && x.type === 'ArrayExpression' ? x.elements.map(str) : [], r = runOf(src, n, parent, scope);
      out.push({ verb: str(a[1]), via: 'prepare', fn, line: n.loc.start.line, table: str(a[2]), cols: list(a[3]), where: list(a[4]), args: r.args || null }); }
    else { const s = obj(a[2]), w = m === 'update' ? obj(a[3]) : []; out.push({ verb: m, via: 'run', fn, line: n.loc.start.line, table: str(a[1]), cols: s.map(x => x[0]), where: w.map(x => x[0]), args: s.concat(w).map(x => x[1]) }); }
  });
  return out;
}
const serialize = d => '{\n "note": ' + JSON.stringify(d.note) + ',\n "sites": [\n' + d.sites.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n ]' + (d.stays && d.stays.length ? ',\n "stays": [\n' + d.stays.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n ]' : '') + '\n}\n';
const NOTE = 'Hand-written saves as they stood before they moved to common/dict_save.js. Written by scripts/dict_save_freeze.js (a parse), one row per moved site, never edited by hand; W-DICT-SAVE proves each against the tree.';
module.exports = { FILE, freezeSite, engineCalls, flat };

if (require.main === module) {
  const ROOT = path.resolve(__dirname, '..'), argv = process.argv.slice(2), at = argv.indexOf('--rev'), rev = at >= 0 ? argv.splice(at, 2)[1] : null, dry = argv.includes('--dry'), sa = argv.indexOf('--stays'), stays = sa >= 0 ? argv.splice(sa, 2)[1] : null;
  const git = (...a) => cp.execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 64 << 20 }), commit = git('rev-parse', '--short=9', rev || 'HEAD').trim();
  const out = path.join(ROOT, FILE), doc = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : { note: NOTE, sites: [] }; doc.stays = doc.stays || []; let frozen = 0, refused = 0;
  for (const s of argv.filter(x => x !== '--dry')) {
    const m = /^(.+):(\d+)$/.exec(s); if (!m) { console.log('  REFUSED ' + s + ': not <file>:<line>'); refused++; continue; }
    const src = rev ? git('show', rev + ':' + m[1]) : fs.readFileSync(path.join(ROOT, m[1]), 'utf8'), kept = stays ? stayRows(src, m[1], +m[2], commit, stays) : [], r = !stays ? freezeSite(src, m[1], +m[2], commit) : kept.length ? {} : { why: 'no plain row save on this line' };
    const had = (stays ? doc.stays : doc.sites).some(x => x.file === m[1] && x.line === +m[2] && x.commit === commit);
    if (r.why || had) { console.log(`  REFUSED ${s}: ${r.why || 'already frozen'}`); refused++; continue; }
    if (!rev && git('status', '--porcelain', '--', m[1]).trim()) { console.log(`  REFUSED ${s}: the file has uncommitted edits, so the row could not be checked against ${commit}`); refused++; continue; }
    if (stays) { doc.stays.push(...kept); frozen += kept.length; console.log(`  STAYS ${s} x${kept.length}: ${stays}`); continue; }
    console.log(`  FROZEN ${s} [${r.row.fn}] ${r.row.verb} via ${r.row.via} :: ${r.row.sql} <- ${r.row.args.length} value(s)`); doc.sites.push(r.row); frozen++;
  }
  if (!dry && frozen) fs.writeFileSync(out, serialize(doc));
  console.log(`§DICT_SAVE_FREEZE commit=${commit} frozen=${frozen} refused=${refused} sites_in_file=${doc.sites.length} stays_in_file=${doc.stays.length} wrote=${!dry && frozen ? FILE : 'nothing'} verdict=${!frozen && !refused ? 'INCONCLUSIVE' : refused ? 'REFUSED' : 'OK'}`);
  process.exit(refused || !frozen ? 1 : 0);
}
