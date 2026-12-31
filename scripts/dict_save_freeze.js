#!/usr/bin/env node
// scripts/dict_save_freeze.js — JASAD G2b: keep a hand-written save, as it stood, BEFORE it is moved to common/dict_save.js.
// Spec: bim-compiler prompts/JASAD_ROADMAP.md §G2b "Decided 3". Read by W-DICT-SAVE (common/tests/witness_dict_save.js). Read the § log after every run.
// ISSUE: a move is proved against the OLD statement; an old statement typed by hand into a witness can be typed wrong, and is gone from the tree after the move.
// WHAT: by parse (espree), for each site <file>:<line>, one row { file, line, commit, fn, table, verb, via, sql, args } into common/tests/dict_save_sites.json:
//   the statement's text and the SOURCE text of each bound value. A site already in the file is refused: a frozen row is written once.
//   via "run"     = db.run('<sql>', [a, b])            the values are the array literal of the call
//   via "prepare" = st = db.prepare('<sql>') … st.run([a, b])   the values are the array literal of the run of that statement
//     (JASAD G2b B3b, bim-ootb #4293) or st.run(a, b): two or more plain values, one by one (the row carries each: true). A statement run from several places:
//     args = its first run, more = the later runs in source order; every run has the same form and as many values as the statement has ?.
// A site that cannot be paired by parse (values in a variable, a spread, runs of two forms, a single value that is not an array literal, a value written inside the SQL)
// is refused with its reason: do not move it.
// Usage: node scripts/dict_save_freeze.js [--root <tree>] [--rev <commit>] [--dry] [--stays "<reason>"] <file>:<line> …     (--rev: read the files from that commit; default = the tree, stamped HEAD;
//   the second save of a file whose first is already moved, not yet committed, is frozen with --rev HEAD and its line there)
//   <file>:<line>#2 = the second literal db.run / db.prepare of that line (one line can hold two saves); its row carries nth: 2.
//   --stays: the row save(s) on that line are NOT moved: one row each { file, line, commit, fn, table, sql, why } in the file's `stays` list (what is left, and why).
//     Said again for a statement that has a row (its reason changed), it replaces that row.
//   --new <file>:<line> [--changed]   (JASAD G2b B2b, bim-ootb #4278) the DictSave call(s) on that line were WRITTEN NEW: there is no old statement. One row each
//     { file, line, commit, fn, table, verb, via, cols, where } in the `new` list. REFUSED when it is a move (at the base, `git merge-base HEAD origin/main`, the same
//     function held a hand-written save of that table which the tree no longer holds: freeze that statement first), and when the call has a frozen row, unless
//     --changed says the save was changed on purpose after its move (the frozen row is dropped). It also drops the file's `new` rows no call matches any more.
//   --drop <file> …   remove that file's rows (moved or new) whose call is gone from the tree (a deleted save), and its `stays` rows whose statement is no longer there.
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
/** The values every `st.run(…)` of a prepared statement binds: { args, each, more, lines } or { why }. decl = the parent of the prepare call.
 *  A run gives ONE array literal, or two or more plain values (each: true); args = the first run, more = the later ones in source order. */
function runOf(src, call, parent, scope) {
  const st = parent && parent.type === 'VariableDeclarator' && parent.init === call && parent.id.type === 'Identifier' ? parent.id.name : null;
  if (!st) return { why: 'the prepared statement is not kept in a plain variable' };
  const runs = [], sets = []; let other = 0;
  each(scope, (n, p) => {
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === st) { const m = n.callee.property.name; if (m === 'run') runs.push(n); else if (m !== 'free') other++; }
    if ((n.type === 'VariableDeclarator' && n.id.name === st) || (n.type === 'AssignmentExpression' && n.left.name === st)) sets.push(n);
  });
  if (sets.length !== 1 || !runs.length || other) return { why: `the statement ${st} is set ${sets.length}x, run ${runs.length}x, used otherwise ${other}x in its function (set once, and only run, is needed)` };
  const read = r => { const a = r.arguments; if (a.length === 1) { const v = valuesOf(src, a[0]); return v ? { v, each: false } : null; }
    return a.length > 1 && a.every(x => x.type !== 'SpreadElement') ? { v: a.map(x => flat(src.slice(x.range[0], x.range[1]))), each: true } : null; };
  const got = runs.map(read), bad = got.findIndex(g => !g);
  if (bad >= 0) return { why: `${st}.run(…) on line ${runs[bad].loc.start.line} is not given one array literal, or two or more plain values` };
  if (got.some(g => g.each !== got[0].each)) return { why: `the runs of ${st} give their values in two forms (an array literal at one, one by one at another)` };
  return { args: got[0].v, each: got[0].each, more: got.slice(1).map(g => g.v), lines: runs.map(r => r.loc.start.line) };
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
/** One hand-written site -> { row } or { why }. nth = which statement of the line (1 when left out). */
function freezeSite(src, file, line, commit, nth) {
  const hit = hitsOn(src, line)[(nth || 1) - 1];
  if (!hit) return { why: `no ${nth > 1 ? nth + '. ' : ''}db.run / db.prepare of a literal statement on this line` };
  const sql = hit.sql;
  if (!gen.isRowSave(sql)) return { why: 'not a plain row save (a value or a condition is written in the SQL): ' + sql.slice(0, 120) };
  const via = hit.n.callee.property.name, r = via === 'prepare' ? runOf(src, hit.n, hit.parent, hit.scope) : hit.n.arguments.length < 2 ? { args: [] } : { args: valuesOf(src, hit.n.arguments[1]) };
  if (!r.args) return { why: r.why || 'the values are not an array literal at the call' };
  const marks = (sql.match(/\?/g) || []).length, all = [r.args].concat(r.more || []), short = all.findIndex(a => a.length !== marks);
  if (short >= 0) return { why: `${marks} ? but ${all[short].length} values` + (r.lines ? ` at the run on line ${r.lines[short]}` : '') };
  return { row: Object.assign({ file, line }, nth > 1 ? { nth } : {}, { commit, fn: hit.fn, table: writes(sql), verb: VERB.find(v => v[0].test(sql))[1], via, sql, args: r.args }, r.each ? { each: true } : {}, r.more && r.more.length ? { more: r.more } : {}) };
}
/** Every DictSave call of a source text, in order: { verb, via, fn, line, table, cols, where, args } (args = the source text of each value; null = not readable);
 *  a prepare also carries each (its runs give the values one by one) and more (its later runs). */
function engineCalls(src) {
  const out = [], str = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : null;
  each(parse(src), (n, parent, fn, scope) => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.object.type !== 'Identifier' || n.callee.object.name !== 'DictSave') return;
    const m = n.callee.property.name, a = n.arguments; if (m === 'sqlOf') return;
    const obj = o => o && o.type === 'ObjectExpression' ? o.properties.map(p => [p.key && !p.computed ? p.key.name || p.key.value : null, p.value ? flat(src.slice(p.value.range[0], p.value.range[1])) : null]) : [];
    if (m === 'prepare') { const list = x => x && x.type === 'ArrayExpression' ? x.elements.map(str) : [], r = runOf(src, n, parent, scope);
      out.push({ verb: str(a[1]), via: 'prepare', fn, line: n.loc.start.line, table: str(a[2]), cols: list(a[3]), where: list(a[4]), args: r.args || null, each: !!r.each, more: r.more || [] }); }
    else { const s = obj(a[2]), w = m === 'update' ? obj(a[3]) : []; out.push({ verb: m, via: 'run', fn, line: n.loc.start.line, table: str(a[1]), cols: s.map(x => x[0]), where: w.map(x => x[0]), args: s.concat(w).map(x => x[1]) }); }
  });
  return out;
}
/** Pair rows with the tree's engine calls. A `new` row first: the call of the same file, function, table and verb whose own column names are the row's. Then each
 *  moved row: the n-th call left of the same file, function, table and verb. -> { calls: Map row → call, unfrozen: calls with no row, gone: rows with no call } */
function pairUp(sites, callsByFile, news) {
  const key = (f, x) => [f, x.fn, String(x.table).toLowerCase(), x.verb].join('|'), names = x => JSON.stringify([x.cols || [], x.where || []]), pool = new Map(), out = new Map(), gone = [];
  for (const [f, calls] of callsByFile) for (const c of calls) { c.file = f; const k = key(f, c); if (!pool.has(k)) pool.set(k, []); pool.get(k).push(c); }
  for (const o of news || []) { const p = pool.get(key(o.file, o)) || [], i = p.findIndex(c => c.via === o.via && names(c) === names(o)); if (i < 0) gone.push(o); else out.set(o, p.splice(i, 1)[0]); }
  for (const o of sites) { const p = pool.get(key(o.file, o)); if (p && p.length) out.set(o, p.shift()); else gone.push(o); }
  return { calls: out, unfrozen: [...pool.values()].flat(), gone };
}
/** The hand-written row saves of a source, counted per function and table ("fn|table" → n). */
function handSaves(src) {
  const m = new Map();
  each(parse(src), (n, parent, fn) => { if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || !/^(?:run|prepare)$/.test(n.callee.property.name) || !n.arguments[0]) return;
    const t = textOf(n.arguments[0]), sql = t == null ? null : flat(t); if (sql && gen.isRowSave(sql)) { const k = fn + '|' + String(writes(sql)).toLowerCase(); m.set(k, (m.get(k) || 0) + 1); } });
  return m;
}
/** The DictSave call(s) on one line, declared written new. baseSrc = the file at the base commit (null: the file is new there). -> { doc, rows, retired, pruned } or { why }. */
function declareNew(doc, src, baseSrc, file, line, commit, changed) {
  const calls = engineCalls(src), here = calls.filter(c => c.line === line), mine = r => r.file === file, news = doc.new || [];
  if (!here.length) return { why: 'no DictSave call on this line' };
  const pair = pairUp(doc.sites.filter(mine), new Map([[file, calls]]), news.filter(mine)), rowOf = new Map([...pair.calls].map(([r, c]) => [c, r])), gone = new Set(pair.gone);
  const was = baseSrc == null ? new Map() : handSaves(baseSrc), now = handSaves(src), kept = news.filter(r => !gone.has(r)), rows = [];
  let sites = doc.sites, retired = 0;
  for (const c of here) {
    if (!c.table || !c.verb || c.cols.concat(c.where).some(x => x == null)) return { why: 'the table, the verb or a column name is not written at the call (the dictionary cannot read it EXACT either)' };
    const k = c.fn + '|' + c.table.toLowerCase(), r = rowOf.get(c);
    if (r && news.includes(r)) return { why: 'already declared a new save' };
    if (r && !changed) return { why: `this call has a frozen row (the statement of ${r.file}:${r.line} at ${r.commit}); if the save was changed on purpose after its move, add --changed` };
    if (!r && (was.get(k) || 0) > (now.get(k) || 0)) return { why: `a move, not a new save: at the base, ${c.fn} held ${was.get(k)} hand-written save(s) of ${c.table}; the tree holds ${now.get(k) || 0}. Freeze the old statement first: --rev <base> ${file}:<its line there>` };
    if (r) { sites = sites.filter(x => x !== r); retired++; }
    const row = { file, line: c.line, commit, fn: c.fn, table: c.table, verb: c.verb, via: c.via, cols: c.cols, where: c.where }; kept.push(row); rows.push(row);
  }
  return { doc: Object.assign({}, doc, { sites, new: kept }), rows, retired, pruned: news.length - (kept.length - rows.length) };
}
/** The text of every hand-written row save of a source, in order. */
function handTexts(src) {
  const out = [];
  each(parse(src), n => { if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || !/^(?:run|prepare)$/.test(n.callee.property.name) || !n.arguments[0]) return;
    const t = textOf(n.arguments[0]), sql = t == null ? null : flat(t); if (sql && gen.isRowSave(sql)) out.push(sql); });
  return out;
}
/** One file's rows whose call is gone from the tree, removed; and its `stays` rows whose hand-written statement is no longer in the file (it was moved, or deleted).
 *  src = the file's text now (null: the file is gone). -> { doc, dropped: [rows] } */
function dropGone(doc, src, file) {
  const mine = r => r.file === file, gone = new Set(pairUp(doc.sites.filter(mine), new Map([[file, src == null ? [] : engineCalls(src)]]), (doc.new || []).filter(mine)).gone);
  const left = src == null ? [] : handTexts(src); for (const r of (doc.stays || []).filter(mine)) { const i = left.indexOf(flat(r.sql)); if (i < 0) gone.add(r); else left.splice(i, 1); }
  return { doc: Object.assign({}, doc, { sites: doc.sites.filter(r => !gone.has(r)), new: (doc.new || []).filter(r => !gone.has(r)), stays: (doc.stays || []).filter(r => !gone.has(r)) }), dropped: [...gone] };
}
const listOf = (d, k) => d[k] && d[k].length ? ',\n "' + k + '": [\n' + d[k].map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n ]' : '';
const serialize = d => '{\n "note": ' + JSON.stringify(d.note) + ',\n "sites": [\n' + d.sites.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n ]' + listOf(d, 'new') + listOf(d, 'stays') + '\n}\n';
const NOTE = 'Hand-written saves as they stood before they moved to common/dict_save.js. Written by scripts/dict_save_freeze.js (a parse), one row per moved site, never edited by hand; W-DICT-SAVE proves each against the tree.';
module.exports = { hitsOn, FILE, freezeSite, engineCalls, flat, pairUp, handSaves, declareNew, dropGone, serialize };

if (require.main === module) {
  const argv = process.argv.slice(2), ra = argv.indexOf('--root'), ROOT = path.resolve(ra >= 0 ? argv.splice(ra, 2)[1] : path.join(__dirname, '..')), at = argv.indexOf('--rev'), rev = at >= 0 ? argv.splice(at, 2)[1] : null, dry = argv.includes('--dry'), sa = argv.indexOf('--stays'), stays = sa >= 0 ? argv.splice(sa, 2)[1] : null;
  const flag = f => { const i = argv.indexOf(f); if (i >= 0) argv.splice(i, 1); return i >= 0; }, isNew = flag('--new'), changed = flag('--changed'), drop = flag('--drop');
  const git = (...a) => cp.execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 64 << 20 }), commit = git('rev-parse', '--short=9', rev || 'HEAD').trim();
  const out = path.join(ROOT, FILE); let doc = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : { note: NOTE, sites: [] }; doc.stays = doc.stays || []; let frozen = 0, refused = 0;
  if (isNew || drop) {   // a save written new, or a save deleted: rows read from the tree's engine calls
    const tree = f => fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : null, quiet = (...a) => { try { return cp.execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
    const base = (quiet('merge-base', 'HEAD', 'origin/main') || 'HEAD').trim(); let declared = 0, retired = 0, dropped = 0;
    for (const s of argv.filter(x => x !== '--dry')) {
      const m = drop ? [s, s] : /^(.+):(\d+)$/.exec(s), src = m ? tree(m[1]) : null;
      if (!m || (!drop && src == null)) { console.log(`  REFUSED ${s}: ${m ? 'no such file in the tree' : 'not <file>:<line>'}`); refused++; continue; }
      if (drop) { const r = dropGone(doc, src, s); r.dropped.forEach(x => console.log(`  DROPPED ${x.file}:${x.line} [${x.fn}] ${x.verb || 'stays'} ${x.table}: no such ${x.verb ? 'call' : 'hand-written statement'} in the tree now`)); doc = r.doc; dropped += r.dropped.length; continue; }
      const r = declareNew(doc, src, quiet('show', base + ':' + m[1]), m[1], +m[2], commit, changed);
      if (r.why) { console.log(`  REFUSED ${s}: ${r.why}`); refused++; continue; }
      r.rows.forEach(x => console.log(`  NEW ${x.file}:${x.line} [${x.fn}] ${x.verb} via ${x.via} :: ${x.table} (${x.cols.join(',')})${x.where.length ? ' where (' + x.where.join(',') + ')' : ''}`));
      doc = r.doc; declared += r.rows.length; retired += r.retired; dropped += r.pruned;
    }
    const did = declared + dropped; if (!dry && did) fs.writeFileSync(out, serialize(doc));
    console.log(`§DICT_SAVE_FREEZE commit=${commit} base=${base.slice(0, 9)} declared_new=${declared} retired=${retired} dropped=${dropped} refused=${refused} sites_in_file=${doc.sites.length} new_in_file=${(doc.new || []).length} stays_in_file=${doc.stays.length} wrote=${!dry && did ? FILE : 'nothing'} verdict=${!did && !refused ? 'INCONCLUSIVE' : refused ? 'REFUSED' : 'OK'}`);
    process.exit(refused || !did ? 1 : 0);
  }
  for (const s of argv.filter(x => x !== '--dry')) {
    const m = /^(.+):(\d+)(?:#(\d+))?$/.exec(s), nth = m && +(m[3] || 1); if (!m) { console.log('  REFUSED ' + s + ': not <file>:<line>[#n]'); refused++; continue; }
    const src = rev ? git('show', rev + ':' + m[1]) : fs.readFileSync(path.join(ROOT, m[1]), 'utf8'), kept = stays ? stayRows(src, m[1], +m[2], commit, stays) : [], r = !stays ? freezeSite(src, m[1], +m[2], commit, nth) : kept.length ? {} : { why: 'no plain row save on this line' };
    const had = (stays ? doc.stays : doc.sites).some(x => x.file === m[1] && x.line === +m[2] && (x.nth || 1) === nth && x.commit === commit);
    if (r.why || had) { console.log(`  REFUSED ${s}: ${r.why || 'already frozen'}`); refused++; continue; }
    if (!rev && git('status', '--porcelain', '--', m[1]).trim()) { console.log(`  REFUSED ${s}: the file has uncommitted edits, so the row could not be checked against ${commit}. To freeze the statement as it stood before your edits: node scripts/dict_save_freeze.js --rev HEAD${stays ? ' --stays "<reason>"' : ''} ${m[1]}:<its line at HEAD>`); refused++; continue; }
    if (stays) { const same = x => kept.some(k => k.file === x.file && k.table === x.table && flat(k.sql) === flat(x.sql)), was = doc.stays.filter(same).length; doc.stays = doc.stays.filter(x => !same(x));   // the reason said again: the older row of the same statement goes
      doc.stays.push(...kept); frozen += kept.length; console.log(`  STAYS ${s} x${kept.length}: ${stays}` + (was ? ` (replaces ${was} row(s) of the same statement)` : '')); continue; }
    console.log(`  FROZEN ${s} [${r.row.fn}] ${r.row.verb} via ${r.row.via} :: ${r.row.sql} <- ${r.row.args.length} value(s)`); doc.sites.push(r.row); frozen++;
  }
  if (!dry && frozen) fs.writeFileSync(out, serialize(doc));
  console.log(`§DICT_SAVE_FREEZE commit=${commit} frozen=${frozen} refused=${refused} sites_in_file=${doc.sites.length} new_in_file=${(doc.new || []).length} stays_in_file=${doc.stays.length} wrote=${!dry && frozen ? FILE : 'nothing'} verdict=${!frozen && !refused ? 'INCONCLUSIVE' : refused ? 'REFUSED' : 'OK'}`);
  process.exit(refused || !frozen ? 1 : 0);
}
