// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter O, O3 (the comb: fields of the shared object that are set for nobody).
//   Witness: devtools/code-facts/tests/witness_broken.js (W-BROKEN, its comb cases). Read the log after every run. Issue: bim-ootb #4268.
// ISSUE: `code-facts unread` lists the fields no app code reads; taking one out by hand means checking, each time, that no test, page, string or
//   other repo names it, and that the line is not doing something else as well. The same checks, made by rule, for every field at once.
// WHAT:  comb({ root, under?, skip?, also?, write? }) -> { rows: [{ Field, File, Line, Class, Detail }], cuts, stats }. A field is CUT only when
//   ALL hold: no test reads it · every write is in a .js file, tied EXACTLY by the index, outside the fences (fences.json) and --skip · its name
//   appears nowhere else as `.name` or as a quoted word, in any tracked file of this repo or of an --also repo (docs left out) · each write is a
//   whole statement `X.name = <plain value>` (no call, no `new`, no function: nothing else happens on the line). Every other field is LISTED with
//   the one reason it stays. With write: the statements are removed, each file must still parse, or that file is left as it was.
//   O5 (#4279): a field with a `// KEEP: <why>` line comment on the line of a write is class `kept` (Detail = the reason) and is never cut; fields.js markKept reads the mark.
//   O3b (#4288): what keeps a field is said by the parse. A naming wholly inside a COMMENT of a .js file is not a reader (the field goes on to the cut checks);
//   a field named, besides its writes, only in tests or a test's baseline is class `named only by a test or a test's baseline`; `named elsewhere in this repo`
//   is left for app code and page / data files. Measured before the change: a same-named member in app code was, each time read, a REAL read of the shared
//   object under a local name the index does not tie (a. / A2. / A().), so the text rule stays the guard; nothing is cut "by the parse".
//   The proof of a cut is not here: run `code-facts broken` after it (lost_writer=0) and the witnesses of the changed files.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..');
const F = require('./fields.js');
let _espree = null; const espree = () => _espree || (_espree = require(require(path.join(TOOL, 'witness_kit', 'paths.js')).nodeModule('espree')));
const fences = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'fences.json'), 'utf8')).fences.map(f => ({ name: f.name, re: new RegExp(f.match) }));

/** Every line of a repo that names one of `names` as a member (.name) or as a quoted word; ONE search. -> Map(name -> ['file:line', …]). */
function mentions(repo, ref, names) {
  const out = new Map(); if (!names.length) return out;
  const pat = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cf_comb_')), 'p');
  fs.writeFileSync(pat, names.map(n => '\\.' + n + '\\b\n[\'"`]' + n + '[\'"`]').join('\n') + '\n');
  const args = ['-C', repo, 'grep', '-noIE', '-f', pat].concat(ref ? [ref] : []).concat(['--', '.', ':!*.md', ':!*.gen.json', ':!internal/APP_SURFACE.md']);
  const r = cp.spawnSync('git', args, { encoding: 'utf8', maxBuffer: 512e6 });
  fs.rmSync(path.dirname(pat), { recursive: true, force: true });
  if (r.status > 1) throw new Error('the search of ' + repo + ' failed: ' + String(r.stderr).trim().split('\n').pop());
  const want = new Set(names);
  for (const l of String(r.stdout).split('\n')) {
    const m = /^(?:[^:]+:)??([^:]+):(\d+):.*?([A-Za-z_$][\w$]*)[^\w$]*$/.exec(ref ? l.slice(ref.length + 1) : l); if (!m || !want.has(m[3])) continue;
    (out.get(m[3]) || out.set(m[3], []).get(m[3])).push(m[1] + ':' + m[2]);
  }
  return out;
}
/** O3b: is every naming of `name` on that line (`file:line`) inside a comment? By the parser's own comment ranges; not a .js / .mjs file, or one that does not parse: no. */
function onlyInComment(root, site, name, cache) {
  const i = site.lastIndexOf(':'), f = site.slice(0, i), ln = +site.slice(i + 1); if (!/\.m?js$/.test(f)) return false;
  if (!cache.has(f)) {
    let v = null;
    try {
      const text = fs.readFileSync(path.join(root, f), 'utf8'), o = { ecmaVersion: 'latest', range: true, comment: true }; let ast;
      try { ast = espree().parse(text, o); } catch (e) { ast = espree().parse(text, Object.assign({ sourceType: 'module' }, o)); }
      const starts = [0]; for (let p = text.indexOf('\n'); p >= 0; p = text.indexOf('\n', p + 1)) starts.push(p + 1);
      v = { text, starts, comments: ast.comments.map(c => c.range) };
    } catch (e) { v = null; }
    cache.set(f, v);
  }
  const v = cache.get(f); if (!v || ln < 1 || ln > v.starts.length) return false;
  const a = v.starts[ln - 1], b = ln < v.starts.length ? v.starts[ln] : v.text.length, esc = name.replace(/[$]/g, '\\$&');
  const hits = Array.from(v.text.slice(a, b).matchAll(new RegExp('\\.' + esc + '(?![\\w$])|[\'"`]' + esc + '[\'"`]', 'g'))).map(m => a + m.index);
  return hits.length > 0 && hits.every(h => v.comments.some(r => h >= r[0] && h < r[1]));
}
const SIMPLE = n => !n ? false : n.type === 'Literal' || n.type === 'Identifier' || n.type === 'ThisExpression' || (n.type === 'TemplateLiteral' && !n.expressions.length) ||
  (n.type === 'UnaryExpression' && n.operator !== 'delete' && SIMPLE(n.argument)) || (n.type === 'MemberExpression' && SIMPLE(n.object) && (!n.computed || SIMPLE(n.property))) ||
  (n.type === 'ArrayExpression' && n.elements.every(e => e && SIMPLE(e))) || (n.type === 'ObjectExpression' && n.properties.every(p => p.type === 'Property' && !p.computed && SIMPLE(p.value))) ||
  ((n.type === 'BinaryExpression' || n.type === 'LogicalExpression') && SIMPLE(n.left) && SIMPLE(n.right)) || (n.type === 'ConditionalExpression' && SIMPLE(n.test) && SIMPLE(n.consequent) && SIMPLE(n.alternate));
const FN = n => !!n && (n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression');
const BODY_OF = new Set(['IfStatement', 'ForStatement', 'WhileStatement', 'DoWhileStatement', 'ForInStatement', 'ForOfStatement', 'LabeledStatement', 'WithStatement']);
function parse(text) { try { return espree().parse(text, { ecmaVersion: 'latest', range: true, loc: true }); } catch (e) { return espree().parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true }); } }
/** The statement that IS the write at offset `pos`: an ExpressionStatement whose whole expression is `X.name = rhs`. */
function stmtAt(ast, pos, name) {
  let hit = null;
  (function walk(n, parent) {
    if (!n || typeof n.type !== 'string' || hit || (n.range && (pos < n.range[0] || pos >= n.range[1]))) return;
    const e = n.type === 'ExpressionStatement' ? n.expression : null;
    if (e && e.type === 'AssignmentExpression' && e.operator === '=' && e.left.type === 'MemberExpression' && !e.left.computed && e.left.property.name === name && e.left.object.type === 'Identifier' &&
      pos >= e.left.range[0] && pos < e.left.range[1]) { hit = { stmt: n, parent }; return; }
    for (const k of Object.keys(n)) { if (k === 'range' || k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => walk(c, n)); else if (v && typeof v === 'object') walk(v, n); }
  })(ast, null);
  return hit;
}
/** Remove statements (ranges) from a text: a statement alone on its line takes the line (and a comment after it on that line). */
function cutText(text, ranges) {
  for (const r of ranges.slice().sort((a, b) => b[0] - a[0])) {
    let a = r[0], b = r[1]; const ls = text.lastIndexOf('\n', a - 1) + 1, nl = text.indexOf('\n', b), le = nl < 0 ? text.length : nl;
    const rest = text.slice(b, le);
    if (/^\s*$/.test(text.slice(ls, a)) && /^\s*(\/\/.*)?$/.test(rest)) { a = ls; b = Math.min(text.length, le + 1); }   // alone on its line: the line goes
    else if (/^\s*$/.test(rest)) a -= /[ \t]*$/.exec(text.slice(ls, a))[0].length;                                       // last on its line: no space is left hanging
    else if (!/^\s*\/\//.test(rest)) b += /^[ \t]*/.exec(rest)[0].length;                                               // before another statement: its gap goes; before a comment: the gap stays
    text = text.slice(0, a) + text.slice(b);
  }
  return text;
}

function comb(o) {
  const root = path.resolve(o.root), fields = o.fields || F.sitesOf(root), un = F.markKept(root, fields, F.unreadOf(fields, o.under)), fz = fences(), skip = (o.skip || []).map(s => new RegExp(s));
  const rows = [], cuts = [], asts = new Map(), astOf = f => { if (!asts.has(f)) { let a = null; try { a = parse(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { a = null; } asts.set(f, a); } return asts.get(f); };
  const stay = (u, c, d) => rows.push({ Field: u.Field, File: u.File, Line: u.Line, Class: c, Detail: d || '' });
  const open = [];
  for (const u of un) {
    const w = fields[u.Field].w.filter(x => F.isProd(x[0])), fence = fz.find(z => w.some(x => z.re.test(x[0])));
    if (u.Kept) stay(u, 'kept', u.Kept);   // O5: `// KEEP: <why>` on a write's line; never cut, whatever else holds
    else if (u.KeepEmpty) stay(u, 'KEEP with no reason', 'not kept, and not cut: write the reason after KEEP:');
    else if (u.TestReads) stay(u, 'read by a test', u.TestFiles);
    else if (w.some(x => !/\.js$/.test(x[0]))) stay(u, 'set in a page or a module file');
    else if (fence) stay(u, 'fenced', fence.name);
    else if (skip.some(re => w.some(x => re.test(x[0])))) stay(u, 'skipped (--skip)');
    else if (w.some(x => x[3] !== 'EXACT')) stay(u, 'a write the index does not tie exactly');
    else open.push({ u, w });
  }
  const cm = new Map(), names = open.map(x => x.u.Field), here = mentions(root, null, names), there = (o.also || []).map(a => { const [repo, ref] = String(a).split('@'); return { repo, m: mentions(path.resolve(repo), ref || null, names) }; });
  for (const { u, w } of open) {
    const mine = new Set(w.map(x => x[0] + ':' + x[1])), other = (here.get(u.Field) || []).filter(l => !mine.has(l) && !onlyInComment(root, l, u.Field, cm)), far = there.find(t => (t.m.get(u.Field) || []).length);
    const app = other.filter(l => F.isProd(l.slice(0, l.lastIndexOf(':'))));   // O3b: app code, a page or a data file; the rest are tests and their baselines
    if (app.length) { stay(u, 'named elsewhere in this repo', app.length + ' line(s), first ' + app[0]); continue; }
    if (other.length) { stay(u, "named only by a test or a test's baseline", other.length + ' line(s), first ' + other[0]); continue; }
    if (far) { stay(u, 'named in another repo', path.basename(far.repo) + ': ' + far.m.get(u.Field)[0]); continue; }
    const found = w.map(x => { const ast = astOf(x[0]), h = ast && stmtAt(ast, x[4], u.Field); return h ? Object.assign(h, { file: x[0], line: x[1] }) : null; });
    if (found.some(h => !h)) { stay(u, 'the write is inside a larger expression'); continue; }
    const rhs = found.map(h => h.stmt.expression.right);
    if (found.some(h => h.parent && BODY_OF.has(h.parent.type))) { stay(u, 'the write is the whole body of an if or a loop'); continue; }
    if (rhs.every(SIMPLE)) { rows.push({ Field: u.Field, File: u.File, Line: u.Line, Class: 'CUT', Detail: found.length + ' statement(s)' }); found.forEach(h => cuts.push({ Field: u.Field, File: h.file, Line: h.line, Range: h.stmt.range })); continue; }
    if (rhs.every(r => FN(r) || SIMPLE(r))) { stay(u, 'a function nobody calls', rhs.filter(FN).map(r => (r.loc.end.line - r.loc.start.line + 1)).join('+') + ' lines'); continue; }
    stay(u, 'the value comes from a call');
  }
  const by = {}; for (const r of rows) by[r.Class] = (by[r.Class] || 0) + 1;
  const stats = { set_never_read: un.length, cut_fields: by.CUT || 0, statements: cuts.length, files: new Set(cuts.map(c => c.File)).size, by, written: 0, lines_removed: 0, refused: [] };
  if (o.write) {
    const perFile = new Map(); for (const c of cuts) (perFile.get(c.File) || perFile.set(c.File, []).get(c.File)).push(c.Range);
    for (const [f, ranges] of perFile) {
      const abs = path.join(root, f), was = fs.readFileSync(abs, 'utf8'), now = cutText(was, ranges);
      try { parse(now); } catch (e) { stats.refused.push(f); continue; }
      fs.writeFileSync(abs, now); stats.written++; stats.lines_removed += was.split('\n').length - now.split('\n').length;
    }
  }
  return { rows, cuts, stats };
}
/** O1b: functions of the shared object defined in more than one file of one app (the last one loaded wins). A definition = a whole statement `X.name = function …` at a
 *  write site the index ties EXACTLY, in an app's own .js file. -> [{ Field, App, Files: ['file:line', …] }] */
function definedTwice(root, fields) {
  const asts = new Map(), astOf = f => { if (!asts.has(f)) { let a = null; try { a = parse(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { a = null; } asts.set(f, a); } return asts.get(f); }, out = [];
  for (const name of Object.keys(fields).sort()) {
    const w = (fields[name].w || []).filter(x => F.isProd(x[0]) && /\.js$/.test(x[0]) && x[3] === 'EXACT'), byApp = new Map();
    for (const x of w) { const app = x[0].split('/')[0]; (byApp.get(app) || byApp.set(app, []).get(app)).push(x); }
    for (const [app, xs] of byApp) {
      if (new Set(xs.map(x => x[0])).size < 2) continue;
      const defs = xs.filter(x => { const ast = astOf(x[0]), h = ast && stmtAt(ast, x[4], name); return !!h && FN(h.stmt.expression.right); });
      if (new Set(defs.map(x => x[0])).size > 1) out.push({ Field: name, App: app, Files: defs.map(x => x[0] + ':' + x[1]) });
    }
  }
  return out;
}
const line = s => '§COMB set_never_read=' + s.set_never_read + ' cut_fields=' + s.cut_fields + ' statements=' + s.statements + ' files=' + s.files + ' stay=' + (s.set_never_read - s.cut_fields) +
  ' (' + Object.entries(s.by).filter(e => e[0] !== 'CUT').sort((a, b) => b[1] - a[1]).map(e => e[0] + '=' + e[1]).join(' · ') + ') written=' + s.written + ' lines_removed=' + s.lines_removed + ' refused=' + s.refused.length;
module.exports = { comb, mentions, cutText, stmtAt, line, definedTwice };
