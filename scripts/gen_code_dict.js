#!/usr/bin/env node
// scripts/gen_code_dict.js — the Code Dictionary generator, slice G0 (table read / write map).
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G (G0). Issue: bim-ootb #4147.
// Dev-side only: named by no page, loader or sw.js; writes generated files only (code_facts.db; with --bundle the window's bundle), never committed.
//
// What it does: parses every JS file of an app (espree), takes each string / template / '+' chain that is a SQL
// statement, names its tables and mode with a small tokenizer, then lets SQLite itself answer the same question
// (EXPLAIN on a reference schema: OpenRead / OpenWrite root pages). Certainty per access row:
//   EXACT   = SQLite prepared the statement and agrees with the tokenizer
//   DYNAMIC = the table name is built at run time (kept with its file:line, never guessed)
//   PARTIAL = as EXACT, but a run-time fragment (${…} that is not a value) was left out to prepare it: it may add tables
//   UNKNOWN = tokenizer only: SQLite could not prepare it (table not in the reference schema, or a run-time fragment)
//   DIFF    = both answered and they differ (listed in the log; the witness fails on these)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const paths = require('../witness_kit/paths.js');
const GB = require('./lib/global_binding.js');   // JASAD R2: which module global a local name stands for, per declaration
const DN = require('./lib/data_names.js');   // JASAD L1: property-set / property names in data roles (CF_DataName)
const PORTS = require('./lib/ports.js');   // JASAD R6: the legacy Java citations in the comments (CF_Port)
const SAYS = require('./lib/code_says.js');   // JASAD T0b: a file's header and the comment above a function (CF_Says)
const CONCEPTS = require('./lib/code_concepts.js');   // JASAD U1: a lane's concept rows, every tracked concepts.json (CF_Concept)
const ERP = require('./lib/erp_schema.js');   // JASAD V1b: the ERP's reference schema = the started kernel's own database
const EngineLit = require('./lib/engine_literals.js');   // §AD-ALIGN J2: table names compared or listed in a file of layer engine (CF_EngineLiteral)
const CA = require('./lib/code_answers.js');   // JASAD T1: @answers tags and fact rows (CF_Answer, CF_Fact, CF_FactData)
const CROSS = require('./lib/cross_app.js');   // §SOC S1: the files one app folder takes from another (CF_CrossApp; the lines "takes <file>" of questions.json)
const UN = require('./lib/unproven_names.js');   // JASAD T4: witness names cited in app headers, files a test needs that are not there
const DictSave = require('../common/dict_save.js');   // JASAD G2a: the ONE save engine; its sqlOf() is the text of a DictSave call (no second builder here)

const MARK = '\u0001';                       // stands for a run-time part (${…} or a non-literal '+' operand)
const KW = new Set(('select from where join inner left right full outer cross natural on using as and or not null is in like glob between ' +
  'group by order having limit offset union all except intersect values set into insert update delete create table index view trigger ' +
  'if exists temp temporary virtual unique primary key default check references case when then else end distinct with recursive ' +
  'replace abort fail ignore rollback indexed returning window over partition asc desc collate').split(' '));

const PAGE_APPS = ['viewer', 'modeller', 'erp'];   // the apps with a page and a modules.json
const APPS = PAGE_APPS.concat('common');          // JASAD R1: common/, the shared files, is the dictionary's fourth app
const VENDORED = /(?:^|\/)pdfwriter\//;            // a bundled library in common/ (devtools/code-facts/sustain.js counts pdfwriter/ as vendored): read for what it publishes, no rows of its own

const START = new RegExp('^\\s*(?:' + [
  'SELECT\\b', 'INSERT\\s+(?:OR\\s+\\w+\\s+)?INTO\\b', 'REPLACE\\s+INTO\\b', 'UPDATE\\s+(?:OR\\s+\\w+\\s+)?\\S+\\s+SET\\b', 'DELETE\\s+FROM\\b',
  'CREATE\\s+(?:TEMP(?:ORARY)?\\s+)?(?:UNIQUE\\s+)?(?:VIRTUAL\\s+)?(?:TABLE|INDEX|VIEW|TRIGGER)\\b', 'DROP\\s+(?:TABLE|INDEX|VIEW|TRIGGER)\\b',
  'ALTER\\s+TABLE\\b', 'WITH\\s+(?:RECURSIVE\\s+)?\\w+(?:\\s*\\([^)]*\\))?\\s+AS\\s*\\('
].join('|') + ')', 'i');
const CONTROL = /^\s*(?:PRAGMA|BEGIN|COMMIT|ROLLBACK|VACUUM|SAVEPOINT|RELEASE|ATTACH|DETACH|ANALYZE|REINDEX)\b/;   // upper case only: prose says "Begin"

// ── SQL text helpers ──────────────────────────────────────────────────────────────────────────────────────────────
/** Blank out '…' strings and comments so a table name inside a value is never read as a table. Length is kept. */
function scrub(sql) {
  let out = '', i = 0;
  while (i < sql.length) {
    const c = sql[i], d = sql[i + 1];
    if (c === "'") { let j = i + 1; while (j < sql.length) { if (sql[j] === "'" && sql[j + 1] === "'") j += 2; else if (sql[j] === "'") break; else j++; }
      out += "'" + ' '.repeat(Math.max(0, j - i - 1)) + (j < sql.length ? "'" : ''); i = j + 1; continue; }
    if (c === '-' && d === '-') { let j = sql.indexOf('\n', i); if (j < 0) j = sql.length; out += ' '.repeat(j - i); i = j; continue; }
    if (c === '/' && d === '*') { let j = sql.indexOf('*/', i + 2); j = j < 0 ? sql.length : j + 2; out += ' '.repeat(j - i); i = j; continue; }
    out += c; i++;
  }
  return out;
}
/** Split a literal holding several statements on top-level ';'. */
function splitStatements(sql) {
  const s = scrub(sql), parts = []; let from = 0, depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++; else if (s[i] === ')') depth--;
    else if (s[i] === ';' && depth <= 0) { parts.push(sql.slice(from, i)); from = i + 1; }
  }
  parts.push(sql.slice(from));
  // a trigger body holds ';' inside BEGIN … END: glue such pieces back
  const out = [];
  for (const p of parts) {
    if (out.length && /^\s*CREATE\s+(?:TEMP\w*\s+)?TRIGGER\b/i.test(out[out.length - 1]) && !/\bEND\s*$/i.test(scrub(out[out.length - 1]))) out[out.length - 1] += ';' + p;
    else out.push(p);
  }
  return out.filter(p => p.trim());
}
const IDENT = '(?:"[^"]+"|`[^`]+`|\\[[^\\]]+\\]|[A-Za-z_' + MARK + '][\\w$' + MARK + ']*)';
const QNAME = IDENT + '(?:\\s*\\.\\s*' + IDENT + ')?';
function bare(q) { const last = q.split('.').pop().trim(); return last.replace(/^["`\[]|["`\]]$/g, ''); }

/**
 * The tokenizer's answer for ONE statement.
 * @returns {{kind:string, acc:{table:string,mode:'R'|'W'|'DDL',dynamic:boolean}[]}}
 */
function tokenize(stmt) {
  const s = scrub(stmt), acc = [], seen = new Set();
  const add = (q, mode) => {
    const t = bare(q); if (!t) return;
    const dynamic = t.includes(MARK), name = dynamic ? t.split(MARK).join('${}') : t.toLowerCase();
    const k = mode + '|' + name; if (seen.has(k)) return; seen.add(k); acc.push({ table: name, mode, dynamic });
  };
  const ctes = new Set(); let m;
  const cteRe = new RegExp('(?:\\bWITH\\s+(?:RECURSIVE\\s+)?|,\\s*)(' + IDENT + ')\\s*(?:\\([^)]*\\)\\s*)?AS\\s*(?:NOT\\s+MATERIALIZED\\s*|MATERIALIZED\\s*)?\\(', 'gi');
  if (/^\s*WITH\b/i.test(s)) while ((m = cteRe.exec(s))) ctes.add(bare(m[1]).toLowerCase());

  let kind = (s.match(/^\s*(\w+)/) || [, '?'])[1].toUpperCase(), body = s;
  const head = (re, mode) => { const r = s.match(re); if (r) { add(r[1], mode); return true; } return false; };
  if (kind === 'CREATE' || kind === 'DROP' || kind === 'ALTER') {
    if (head(new RegExp('^\\s*CREATE\\s+(?:TEMP\\w*\\s+)?(?:UNIQUE\\s+)?INDEX\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?' + QNAME + '\\s+ON\\s+(' + QNAME + ')', 'i'), 'DDL')) body = '';
    else if (/^\s*CREATE\s+(?:TEMP\w*\s+)?TRIGGER\b/i.test(s)) { head(new RegExp('\\bON\\s+(' + QNAME + ')', 'i'), 'DDL'); body = ''; }   // body not walked: honest limit
    else if (head(new RegExp('^\\s*CREATE\\s+(?:TEMP\\w*\\s+)?(?:VIRTUAL\\s+)?(?:TABLE|VIEW)\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(' + QNAME + ')', 'i'), 'DDL')) {
      const as = s.search(/\bAS\s+(?:SELECT|WITH)\b/i); body = as >= 0 ? s.slice(as) : '';
    } else if (head(new RegExp('^\\s*DROP\\s+(?:TABLE|VIEW)\\s+(?:IF\\s+EXISTS\\s+)?(' + QNAME + ')', 'i'), 'DDL')) body = '';
    else if (head(new RegExp('^\\s*ALTER\\s+TABLE\\s+(' + QNAME + ')', 'i'), 'DDL')) body = '';
    else body = '';                                                    // DROP INDEX / TRIGGER: names no table
    kind = 'DDL';
  } else {
    const w = s.match(new RegExp('\\b(?:INSERT\\s+(?:OR\\s+\\w+\\s+)?INTO|REPLACE\\s+INTO)\\s+(' + QNAME + ')', 'i'))
      || s.match(new RegExp('\\bUPDATE\\s+(?:OR\\s+\\w+\\s+)?(' + QNAME + ')\\s+SET\\b', 'i'))
      || s.match(new RegExp('\\bDELETE\\s+FROM\\s+(' + QNAME + ')', 'i'));
    if (w) { add(w[1], 'W'); kind = /DELETE/i.test(w[0]) ? 'DELETE' : /UPDATE/i.test(w[0]) ? 'UPDATE' : 'INSERT'; body = s.replace(w[0], ' '.repeat(w[0].length)); }
    else kind = 'SELECT';
  }
  // readers: FROM a [alias] (, b [alias])*  and  JOIN c
  const fromRe = new RegExp('\\b(FROM|JOIN)\\s+(' + QNAME + ')(\\s*\\()?', 'gi');
  while ((m = fromRe.exec(body))) {
    if (m[3]) continue;                                                // table-valued function: json_each(…), pragma_table_info(…)
    const first = bare(m[2]).toLowerCase();
    if (!ctes.has(first) && !KW.has(first)) add(m[2], 'R');
    if (m[1].toUpperCase() !== 'FROM') continue;
    let rest = body.slice(fromRe.lastIndex), r;                        // comma list
    const more = new RegExp('^\\s*(?:(?:AS\\s+)?(?!(?:WHERE|JOIN|LEFT|RIGHT|INNER|CROSS|NATURAL|ON|GROUP|ORDER|LIMIT|UNION|EXCEPT|INTERSECT|USING|INDEXED|NOT|SET|RETURNING|WINDOW|HAVING|FULL|OUTER)\\b)' + IDENT + ')?\\s*,\\s*(' + QNAME + ')(\\s*\\()?', 'i');
    while ((r = rest.match(more))) { if (!r[2]) { const n = bare(r[1]).toLowerCase(); if (!ctes.has(n) && !KW.has(n)) add(r[1], 'R'); } rest = rest.slice(r[0].length); }
  }
  return { kind, acc };
}

// ── SQLite's own answer ───────────────────────────────────────────────────────────────────────────────────────────
function rootMap(db) {
  const map = new Map(), kinds = new Map();
  for (const sch of ['main.sqlite_master', 'temp.sqlite_master']) {
    let r; try { r = db.exec('SELECT type, name, tbl_name, rootpage FROM ' + sch); } catch (e) { continue; }
    const dbi = sch.startsWith('temp') ? 1 : 0;
    if (r[0]) for (const [type, name, tbl, root] of r[0].values) {
      kinds.set(String(name).toLowerCase(), type);
      if (root) map.set(dbi + ':' + root, String(tbl).toLowerCase());
    }
    map.set(dbi + ':1', dbi ? 'sqlite_temp_master' : 'sqlite_master');
  }
  return { map, kinds };
}
/** @returns {{ok:true,R:Set<string>,W:Set<string>,vtab:boolean}|{ok:false,reason:string,detail:string}} */
function askSqlite(db, roots, stmt, fill) {
  const sql = stmt.split(MARK).join(fill == null ? '?' : fill);
  let r;
  try { r = db.exec('EXPLAIN ' + sql); }
  catch (e) {
    const msg = String(e && e.message || e);
    if (/already exists|duplicate column name/.test(msg)) return { ok: true, R: new Set(), W: new Set(), vtab: false };   // a CREATE of a table the schema holds: it parsed
    const reason = /no such function/.test(msg) ? 'no_function' : /no such table/.test(msg) ? 'no_table' : /no such column|has no column/.test(msg) ? 'no_column' : /no such module/.test(msg) ? 'no_module'
      : /syntax error|incomplete input|unrecognized token/.test(msg) ? 'syntax' : /ambiguous column/.test(msg) ? 'ambiguous_column' : /values for \d+ columns|columns but \d+ values/.test(msg) ? 'column_count' : 'other';
    return { ok: false, reason, detail: msg.slice(0, 160) };
  }
  const R = new Set(), W = new Set(); let vtab = false;
  if (r[0]) for (const row of r[0].values) {
    const op = row[1];
    if (op === 'OpenRead' || op === 'OpenWrite') { const t = roots.map.get(row[4] + ':' + row[3]); if (t) (op === 'OpenRead' ? R : W).add(t); else (op === 'OpenRead' ? R : W).add('?root' + row[3]); }
    else if (op === 'Clear') { const t = roots.map.get(row[3] + ':' + row[2]); if (t) W.add(t); }   // DELETE with no WHERE: the table is cleared, not opened
    else if (op === 'VOpen' || op === 'VUpdate') vtab = true;
  }
  W.delete('sqlite_sequence'); R.delete('sqlite_sequence');             // SQLite's own AUTOINCREMENT bookkeeping, not the code's table
  return { ok: true, R, W, vtab };
}

// ── JS side: find the SQL units and their enclosing function ──────────────────────────────────────────────────────
/** An app's own source files. given: the files to choose from (default: the tracked ones). */
function listFiles(root, app, given) {
  let files = given || null;
  if (!files) try { files = cp.execFileSync('git', ['-C', root, 'ls-files', app], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean); }
  catch (e) { files = null; }
  if (!files || !files.length) {                                       // not a git tree (a witness's planted copy): walk the folder
    files = []; const walk = d => { for (const n of fs.readdirSync(path.join(root, d))) { const rel = d + '/' + n, st = fs.statSync(path.join(root, rel)); if (st.isDirectory()) walk(rel); else files.push(rel); } };
    if (fs.existsSync(path.join(root, app))) walk(app);
  }
  // JASAD R1b: a file under lib/ is OURS (read like any other) when its app's modules.json names its owner; a shared one, when any app's does. Else it is a bundled library
  let mf = null; const ours = f => { mf = mf || manifests(root); return (PAGE_APPS.includes(app) ? [app] : PAGE_APPS).some(a => { const m = mf.entry(a, f); return !!m && !!m.owner && m.owner.length > 0; }); };
  return files.filter(f => /\.(?:js|mjs)$/.test(f) && !/(?:^|\/)(?:tests|node_modules|locales|sqljs|vendor)\//.test(f) && (!/(?:^|\/)lib\//.test(f) || ours(f)) && !/\.min\.js$/.test(f)).sort();   // bundled libraries (sqljs/, *.min.js) are not our code: the same rule as scripts/gen_global_types.js NOT_PROD
}
function fnName(node, parent) {
  if (node.id && node.id.name) return node.id.name;
  if (!parent) return null;
  const txt = n => !n ? null : n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' ? (txt(n.object) + '.' + (n.computed ? '[]' : txt(n.property))) : n.type === 'ThisExpression' ? 'this' : n.type === 'Literal' ? String(n.value) : null;
  if (parent.type === 'VariableDeclarator') return txt(parent.id);
  if (parent.type === 'AssignmentExpression') return txt(parent.left);
  if (parent.type === 'Property' || parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') return txt(parent.key);
  return null;
}
// ── G9 the function outline ────────────────────────────────────────────────────────────────────────────────────────
const FN_NODE = /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;
/**
 * The steps of ONE named function, in source order (PART G, G9). A step is a statement: a condition, a loop, a try, a return, a plain
 * statement that calls something. An unnamed function written inside a statement is a `callback` step whose body follows one level deeper
 * (its touches belong to this function, as in G8); a NAMED one is not entered: it has its own outline.
 * @returns {{kind:string,text:string,line:number,end:number,a:number,b:number,depth:number,calls:string[],plain?:boolean}[]}
 */
function outlineOf(fnNode, src) {
  const steps = [];
  const clip = (a, b) => { const t = src.slice(a, b).replace(/\s+/g, ' ').trim(); return t.length > 110 ? t.slice(0, 109) + '…' : t; };
  const nm = n => !n ? '' : n.type === 'Identifier' ? n.name : n.type === 'ThisExpression' ? 'this' : n.type === 'Super' ? 'super'
    : n.type === 'MemberExpression' ? nm(n.object) + (n.computed ? '[]' : '.' + (n.property.name || '')) : n.type === 'CallExpression' ? nm(n.callee) + '()' : n.type === 'NewExpression' ? 'new ' + nm(n.callee) : n.type === 'ChainExpression' ? nm(n.expression) : n.type === 'AwaitExpression' ? nm(n.argument) : '';
  /** What an expression (or a whole plain statement) holds itself: the names it calls and the functions written in it (not entered). */
  const scan = roots => { const calls = [], fns = [];
    (function w(n, parent) { if (!n || typeof n.type !== 'string') return;
      if (FN_NODE.test(n.type)) { fns.push({ node: n, name: fnName(n, parent) }); return; }
      if (n.type === 'CallExpression' || n.type === 'NewExpression') calls.push([n.callee.range[1], nm(n)]);
      for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range') continue; const v = n[k];
        if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && w(c, n)); else if (v && typeof v.type === 'string') w(v, n); }
    })({ type: 'Roots', items: roots.filter(Boolean) }, null);
    const seen = new Set(), names = []; calls.sort((x, y) => x[0] - y[0]).forEach(c => { const t = c[1].replace(/\(\)$/, ''); if (t && !seen.has(t)) { seen.add(t); names.push(t); } });
    return { calls: names, fns: fns.sort((x, y) => x.node.range[0] - y.node.range[0]) }; };
  const push = (kind, node, a, b, depth, calls, extra) => { const st = Object.assign({ kind, text: clip(a, b), line: node.loc.start.line, end: node.loc.end.line, a: node.range[0], b: node.range[1], depth, calls: calls || [] }, extra || {}); steps.push(st); return st; };
  const body = (fn, depth) => { if (fn.body.type === 'BlockStatement') fn.body.body.forEach(x => stmt(x, depth)); else plain(fn.body, depth, 'return'); };
  /** The unnamed functions of a step: each a `callback` row, its body one level deeper. */
  const callbacks = (fns, depth) => fns.forEach(f => { if (f.name) return; push('callback', f.node, f.node.range[0], f.node.body.range[0], depth, []); body(f.node, depth + 1); });
  /** A plain statement or expression: `call` when it calls, `defines` when it only writes named functions, else a candidate kept only if a touch lands on it. */
  function plain(node, depth, kind) {
    const sc = scan([node]), cut = sc.fns.length ? sc.fns[0].node.body.range[0] : node.range[1];
    const k = kind || (sc.calls.length || sc.fns.some(f => !f.name) ? 'call' : sc.fns.length ? 'defines' : 'set');
    push(k, node, node.range[0], cut, depth, sc.calls, k === 'set' ? { plain: true } : null);
    if (kind === 'return' && node.type !== 'ReturnStatement' && !sc.calls.length && !sc.fns.length) steps[steps.length - 1].plain = true;   // an arrow's bare expression body
    callbacks(sc.fns, depth + 1);
  }
  function head(kind, node, a, b, depth, exprs) { const sc = scan(exprs); push(kind, node, a, b, depth, sc.calls); callbacks(sc.fns, depth + 1); }
  function stmt(n, depth, elseIf) {
    if (!n) return;
    switch (n.type) {
      case 'BlockStatement': n.body.forEach(x => stmt(x, depth)); return;
      case 'EmptyStatement': case 'BreakStatement': case 'ContinueStatement': case 'DebuggerStatement': return;
      case 'LabeledStatement': stmt(n.body, depth); return;
      case 'IfStatement':
        head(elseIf ? 'else if' : 'if', n, n.range[0], n.consequent.range[0], depth, [n.test]); stmt(n.consequent, depth + 1);
        if (n.alternate) { if (n.alternate.type === 'IfStatement') stmt(n.alternate, depth, true); else { steps.push({ kind: 'else', text: 'else', line: n.alternate.loc.start.line, end: n.alternate.loc.end.line, a: n.alternate.range[0], b: n.alternate.range[1], depth, calls: [] }); stmt(n.alternate, depth + 1); } }
        return;
      case 'ForStatement': head('loop', n, n.range[0], n.body.range[0], depth, [n.init, n.test, n.update]); stmt(n.body, depth + 1); return;
      case 'ForInStatement': case 'ForOfStatement': head('loop', n, n.range[0], n.body.range[0], depth, [n.left, n.right]); stmt(n.body, depth + 1); return;
      case 'WhileStatement': head('loop', n, n.range[0], n.body.range[0], depth, [n.test]); stmt(n.body, depth + 1); return;
      case 'DoWhileStatement': head('loop', n, n.body.range[1], n.range[1], depth, [n.test]); stmt(n.body, depth + 1); return;
      case 'SwitchStatement': { const open = src.indexOf('{', n.discriminant.range[1]); head('switch', n, n.range[0], open < 0 ? n.discriminant.range[1] : open, depth, [n.discriminant]);
        n.cases.forEach(c => { head('case', c, c.range[0], c.consequent.length ? c.consequent[0].range[0] : c.range[1], depth + 1, [c.test]); c.consequent.forEach(x => stmt(x, depth + 2)); }); return; }
      case 'TryStatement':
        push('try', n, n.range[0], n.block.range[0], depth, []); stmt(n.block, depth + 1);
        if (n.handler) { push('catch', n.handler, n.handler.range[0], n.handler.body.range[0], depth, []); stmt(n.handler.body, depth + 1); }
        if (n.finalizer) { steps.push({ kind: 'finally', text: 'finally', line: n.finalizer.loc.start.line, end: n.finalizer.loc.end.line, a: n.finalizer.range[0], b: n.finalizer.range[1], depth, calls: [] }); stmt(n.finalizer, depth + 1); }
        return;
      case 'ReturnStatement': plain(n, depth, 'return'); return;
      case 'ThrowStatement': plain(n, depth, 'throw'); return;
      case 'FunctionDeclaration': push('defines', n, n.range[0], n.body.range[0], depth, []); return;
      default: plain(n, depth, null);
    }
  }
  body(fnNode, 0);
  return steps;
}
/** Put every touch of a function on ONE of its steps (the smallest step that holds it; by position when known, else by line), drop the plain statements nothing landed on. */
function placeTouches(steps, touches) {
  const unplaced = [];
  for (const t of touches) { let best = null;
    for (const st of steps) { const inside = t.pos != null ? (st.a <= t.pos && t.pos < st.b) : (st.line <= t.line && t.line <= st.end); if (!inside) continue;
      if (!best || (t.pos != null ? (st.b - st.a) <= (best.b - best.a) : (st.end - st.line) <= (best.end - best.line))) best = st; }
    if (!best) { unplaced.push(t); continue; }
    (best.touches = best.touches || []).includes(t.label) || best.touches.push(t.label); }
  return { steps: steps.filter(st => !st.plain || (st.touches && st.touches.length)), unplaced };
}
const touchLabel = (what, name, mode) => what === 'tag' ? 'P ' + name : what === 'module' ? mode + ' ' + name : mode + ' ' + what + ' ' + name;

/** One file → { functions:[{name,line,end,steps}], units:[{text,line,pos,fn,fnLine,call}], parseError } */
/** JASAD G2a / G2b: the statement a `DictSave.<verb>(db, table, row[, where])` or `DictSave.prepare(db, verb, table, cols[, where])` call runs, as the engine
 *  itself writes it. A table, a row or a column list that is not a literal is a run-time part (MARK), exactly as a `${…}` in a hand-written statement; a verb
 *  known only at run time is read as an insert of run-time columns: the table and the writer are kept, the row is never EXACT. */
function dictSaveText(prop, args) {
  const T = 'zz_table_at_run_time', C = 'zz_columns_at_run_time', str = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : null, name = s => s != null && DictSave.NAME.test(s);
  const keyOf = p => p.type !== 'Property' || p.computed ? null : p.key.type === 'Identifier' ? p.key.name : str(p.key);
  const names = n => { const l = !n ? [] : n.type === 'ObjectExpression' ? n.properties.map(keyOf) : n.type === 'ArrayExpression' ? n.elements.map(str) : []; return l.length && l.every(name) ? l : [C]; };
  const prep = prop === 'prepare', said = prep ? str(args[1]) : prop, known = DictSave.VERBS.includes(said), verb = known ? said : 'insert', tableAt = prep ? 2 : 1;
  const table = name(str(args[tableAt])) ? str(args[tableAt]) : T, cols = verb === 'clear' ? [] : known ? names(args[tableAt + 1]) : [C];
  return DictSave.sqlOf(verb, table, cols, verb === 'update' ? names(args[tableAt + 2]) : []).split(T).join(MARK).split(C).join(MARK);
}
/** JASAD G2b: a statement that saves plain rows: every value a bound `?`, every where an equality joined by AND; the shapes DictSave's verbs write. */
const ROW_SAVE = new RegExp('^\\s*(?:INSERT\\s+(?:OR\\s+(?:REPLACE|IGNORE)\\s+)?INTO\\s+\\w+\\s*(?:\\([\\w\\s,]+\\)\\s*)?VALUES\\s*\\(\\s*\\?(?:\\s*,\\s*\\?)*\\s*\\)' +
  '|DELETE\\s+FROM\\s+\\w+(?:\\s+WHERE\\s+\\w+\\s*=\\s*\\?(?:\\s+AND\\s+\\w+\\s*=\\s*\\?)*)?' +
  '|UPDATE\\s+\\w+\\s+SET\\s+\\w+\\s*=\\s*\\?(?:\\s*,\\s*\\w+\\s*=\\s*\\?)*\\s+WHERE\\s+\\w+\\s*=\\s*\\?(?:\\s+AND\\s+\\w+\\s*=\\s*\\?)*)\\s*;?\\s*$', 'i');
const isRowSave = sql => ROW_SAVE.test(sql), isHandRowSave = a => !/^erp\//.test(a.file) && a.mode === 'W' && !/^DictSave\./.test(a.handle) && isRowSave(a.sql)   // the ERP keeps its own save (erp/ws_kernel.js applier)
  && (!/^common\//.test(a.file) || /\b(?:viewer|modeller)\b/.test(a.loadedBy || ''));   // R1: a shared file counts when the Viewer's or the Modeller's manifest lists it
function scanFile(espree, src, TAG_RE) {
  let ast, kind = 'script';
  const opt = t => ({ ecmaVersion: 'latest', sourceType: t, loc: true, range: true, comment: true });
  try { ast = espree.parse(src, opt('script')); } catch (e1) { try { ast = espree.parse(src, opt('module')); kind = 'module'; } catch (e2) { return { functions: [], units: [], tags: [], members: [], published: [], calls: [], nodeFn: new Map(), topFns: [], parseError: String(e2.message).slice(0, 120) }; } }
  const comments = ast.comments; delete ast.comments;   // T1: read by CA.collect alone; the walkers below see code only
  const functions = [], units = [], eaten = new Set(), tags = [], members = [], pubs = new Map(), rootPubs = new Map(), exported = []; let hasExports = false;   // published name -> the expression it is given
  const names = GB.bind(scopeLib(), ast, kind);
  // G10: who a call lands on. A scope per function (and one for the file): the functions declared in it, and its other names (parameters, variables: whatever they hold is not followed)
  const calls = [], nodeFn = new Map(), fileScope = { names: new Set(), fnDecls: new Map(), parent: null };
  const patNames = (p, into) => { if (!p) return; if (p.type === 'Identifier') into.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => patNames(q.value || q.argument, into)); else if (p.type === 'ArrayPattern') p.elements.forEach(q => patNames(q, into)); else if (p.type === 'AssignmentPattern') patNames(p.left, into); else if (p.type === 'RestElement') patNames(p.argument, into); };
  const BIG = /^[A-Z][A-Za-z0-9_$]{2,}$/;
  const leafText = n => n.type === 'Literal' ? (typeof n.value === 'string' ? n.value : MARK)
    : n.type === 'TemplateLiteral' ? n.quasis.map(q => q.value.cooked == null ? q.value.raw : q.value.cooked).join(MARK) : MARK;
  const flat = n => (n.type === 'BinaryExpression' && n.operator === '+') ? flat(n.left).concat(flat(n.right)) : [n];
  const callee = n => !n ? '' : n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' ? callee(n.object) + '.' + (n.property.name || '[]') : n.type === 'ThisExpression' ? 'this' : '';
  (function walk(node, parent, fn, call, scope) {
    if (!node || typeof node.type !== 'string') return;
    if (/^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(node.type)) {
      const name = fnName(node, parent);
      if (name) { fn = { name, line: node.loc.start.line, end: node.loc.end.line, a: node.range[0], b: node.range[1], steps: outlineOf(node, src) }; functions.push(fn); nodeFn.set(node, fn); }
      if (node.type === 'FunctionDeclaration' && node.id) scope.fnDecls.set(node.id.name, node);
      scope = { names: new Set(), fnDecls: new Map(), parent: scope }; (node.params || []).forEach(p => patNames(p, scope.names));
      if (node.type === 'FunctionExpression' && node.id) scope.fnDecls.set(node.id.name, node);
    }
    if (node.type === 'CallExpression') call = callee(node.callee);
    if (node.type === 'VariableDeclarator') { if (node.id.type === 'Identifier' && node.init && FN_NODE.test(node.init.type)) scope.fnDecls.set(node.id.name, node.init); else patNames(node.id, scope.names); }
    else if (node.type === 'CatchClause') patNames(node.param, scope.names);
    else if (node.type === 'ClassDeclaration' && node.id) scope.names.add(node.id.name);
    else if (node.type === 'ImportDeclaration') node.specifiers.forEach(sp => scope.names.add(sp.local.name));
    if (node.type === 'CallExpression' || node.type === 'NewExpression') { const c = node.callee; let rec = { k: 'other' };
      if (c.type === 'Identifier') rec = { k: 'bare', name: c.name, line: c.loc.start.line };
      else if (c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier') { if (c.object.type === 'ThisExpression') rec = { k: 'this', name: c.property.name, line: c.property.loc.start.line }; else if (c.object.type === 'Identifier') rec = { k: 'member', obj: c.object.name, name: c.property.name, line: c.property.loc.start.line }; }
      calls.push(Object.assign(rec, { pos: node.range[0], fn: fn ? fn.name : '(top level)', fnLine: fn ? fn.line : 0, scope })); }
    // JASAD G2a / G2b: a save through the ONE engine is a statement too; its text is the engine's own, and it is judged like any other
    if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && !node.callee.computed && node.callee.object.type === 'Identifier' && node.callee.object.name === 'DictSave' && node.callee.property.type === 'Identifier' && (DictSave.VERBS.includes(node.callee.property.name) || node.callee.property.name === 'prepare'))
      units.push({ text: dictSaveText(node.callee.property.name, node.arguments), line: node.loc.start.line, pos: node.range[0], fn: fn ? fn.name : '(top level)', fnLine: fn ? fn.line : 0, call: 'DictSave.' + node.callee.property.name });
    // G8: what a file PUBLISHES as a browser global (scripts/gen_global_types.js :68-72: `module.exports = NAME`, or `<root|window|…>.NAME =` in a file that has a module.exports)
    if (node.type === 'AssignmentExpression' && node.left.type === 'MemberExpression' && !node.left.computed && node.left.object.type === 'Identifier') {
      const o = node.left.object.name, pn = node.left.property.name;
      if (o === 'module' && pn === 'exports') { hasExports = true; exported.push(node.right); if (node.right.type === 'Identifier' && BIG.test(node.right.name)) pubs.set(node.right.name, node.right); }
      else if (names.isRoot(node.left.object) && BIG.test(pn || '') && !names.fromOther(node.right)) rootPubs.set(pn, node.right);   // JASAD R2: `<root>.NAME = require('<other file>')` installs that file's global, it publishes nothing
    }
    // a use of `Name.member` (JASAD R2: Name is free here and could be a global, or its declaration holds one: scripts/lib/global_binding.js; resolved against the published names after every file is read)
    if (node.type === 'MemberExpression' && !node.computed && node.object.type === 'Identifier' && node.property.type === 'Identifier') { const h = names.of(node.object); if (h !== 'local' && (h !== 'free' || BIG.test(node.object.name))) {
      const mode = parent && parent.type === 'CallExpression' && parent.callee === node ? 'C' : parent && ((parent.type === 'AssignmentExpression' && parent.left === node) || parent.type === 'UpdateExpression') ? 'W' : 'R';
      members.push({ o: node.object.name, m: node.property.name, line: node.loc.start.line, pos: node.range[0], mode, fn: fn ? fn.name : '(top level)', fnLine: fn ? fn.line : 0, holds: h === 'free' ? null : h }); }
    }
    // the same through the root object: `global.ModelLayer.completeIt(…)`, `window.NAME.member`
    if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier' && node.object.type === 'MemberExpression' && !node.object.computed && node.object.object.type === 'Identifier' && names.isRoot(node.object.object) && node.object.property.type === 'Identifier' && BIG.test(node.object.property.name)) {
      const mode = parent && parent.type === 'CallExpression' && parent.callee === node ? 'C' : parent && ((parent.type === 'AssignmentExpression' && parent.left === node) || parent.type === 'UpdateExpression') ? 'W' : 'R';
      members.push({ o: node.object.property.name, m: node.property.name, line: node.loc.start.line, pos: node.range[0], mode, fn: fn ? fn.name : '(top level)', fnLine: fn ? fn.line : 0, holds: null });
    }
    // a § tag inside a string or template (the grammar is Code Facts' own TAG_RE)
    if (TAG_RE && ((node.type === 'Literal' && typeof node.value === 'string') || node.type === 'TemplateElement')) {
      const t = node.type === 'Literal' ? node.value : (node.value.cooked == null ? node.value.raw : node.value.cooked); if (t.indexOf('§') >= 0) { TAG_RE.lastIndex = 0; let m; const seen = {};
        while ((m = TAG_RE.exec(t))) { if (seen[m[0]]) continue; seen[m[0]] = 1; tags.push({ tag: m[0], pos: node.range[0], line: node.loc.start.line + (node.type === 'TemplateElement' ? (node.value.raw.slice(0, Math.max(0, node.value.raw.indexOf(m[0]))).match(/\n/g) || []).length : 0),   /* real line breaks only: a quoted string sits on one source line, and a template's \n escape is not a line break (the raw text is counted) */ fn: fn ? fn.name : '(top level)', fnLine: fn ? fn.line : 0 }); } }
    }
    let text = null;
    if (!eaten.has(node)) {
      if (node.type === 'BinaryExpression' && node.operator === '+' && !(parent && parent.type === 'BinaryExpression' && parent.operator === '+')) {
        const leaves = flat(node);
        if (leaves[0].type === 'Literal' && typeof leaves[0].value === 'string' || leaves[0].type === 'TemplateLiteral') { text = leaves.map(leafText).join(''); if (START.test(text) || CONTROL.test(text)) leaves.forEach(l => eaten.add(l)); else text = null; }
      } else if ((node.type === 'Literal' && typeof node.value === 'string') || node.type === 'TemplateLiteral') text = leafText(node);
    }
    if (text != null && (START.test(text) || CONTROL.test(text))) units.push({ text, line: node.loc.start.line, pos: node.range[0], fn: fn ? fn.name : '(top level)', fnLine: fn ? fn.line : 0, call: call || '' });
    for (const k of Object.keys(node)) {
      if (k === 'loc' || k === 'range' || k === 'parent') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, node, fn, call, scope));
      else if (v && typeof v.type === 'string') walk(v, node, fn, call, scope);
    }
  })(ast, null, null, '', fileScope);
  // `module.exports = API` with an API that is local to a wrapper function is not a browser global (gen_global_types.js :72): the exported name must be declared at the file's top level
  const top = new Set(); for (const st of ast.body) { if (st.type === 'FunctionDeclaration' && st.id) top.add(st.id.name); if (st.type === 'VariableDeclaration') st.declarations.forEach(d => d.id.type === 'Identifier' && top.add(d.id.name)); }
  const own = [...pubs].filter(([n, e]) => top.has(n) && !names.fromOther(e)).map(([n]) => n), published = own.concat(hasExports ? [...rootPubs.keys()].filter(n => !own.includes(n)) : []);
  // JASAD R2: the published name a require() of this file gives: the one whose object is the module's exports, by the same expression (or a call of the same factory: `module.exports = factory(…)`, else `root.NAME = factory(…)`)
  const text = e => e.type === 'CallExpression' && e.callee.type === 'Identifier' ? e.callee.name + '()' : src.slice(e.range[0], e.range[1]), exportsAs = own[0] || published.find(n => rootPubs.has(n) && exported.some(e => text(e) === text(rootPubs.get(n)))) || null;
  const topFns = ast.body.filter(st => st.type === 'FunctionDeclaration' && nodeFn.has(st)).map(st => nodeFn.get(st));   // a classic script's top-level functions are globals
  return { functions, units, tags, members, published, publishedAt: new Map(published.map(n => [n, (pubs.get(n) || rootPubs.get(n)).loc.start.line])), exportsAs, calls, nodeFn, topFns, dataNames: DN.collect(ast), tagged: CA.collect(ast, comments, src, fnName), ports: PORTS.read(src, comments, functions), says: SAYS.read(src, comments, functions), parseError: null };
}

// The shared object's field sites, from scripts/gen_app_surface.js run privately (APPSURF_SITES=1, its own APPSURF_ROOT / APPSURF_OUT): one run per root, reused for every app.
const _surface = new Map();
function appSurface(root, env) {   // env: extra variables for the run (JASAD I2: APPSURF_KNOWN, the field names the rest of the tree already ties)
  if (_surface.has(root)) return _surface.get(root);
  let out = { fields: {}, untied: {}, note: 'not run' };
  const script = [path.join(root, 'scripts', 'gen_app_surface.js'), path.join(__dirname, 'gen_app_surface.js')].find(f => fs.existsSync(f));
  if (script) { const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cfsurf-'));
    const r = cp.spawnSync(process.execPath, [script], { encoding: 'utf8', env: Object.assign({}, process.env, env || {}, { APPSURF_SITES: '1', APPSURF_OUT: tmp, APPSURF_ROOT: root }), maxBuffer: 64 << 20 });
    try { const j = JSON.parse(fs.readFileSync(path.join(tmp, 'APP_SITES.json'), 'utf8')); out = { fields: j.fields || {}, untied: j.untied || {}, note: ((r.stdout || '').split('\n').filter(l => /^§APP_SURFACE/.test(l)).pop() || '').slice(0, 120) }; } catch (e) { out = { fields: {}, untied: {}, note: 'gen_app_surface gave no sites: ' + String(e.message).slice(0, 80) }; }
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ } }
  _surface.set(root, out); return out;
}

// ── the generator ─────────────────────────────────────────────────────────────────────────────────────────────────
function defaultRefs(root, app) {
  if (app === 'common') { const u = new Map(); for (const a of PAGE_APPS) for (const p of defaultRefs(root, a)) if (!u.has(path.basename(p))) u.set(path.basename(p), p); return [...u.values()]; }   // JASAD R1: a shared file is judged against the union of the three apps' schemas
  const out = [], seen = new Set(), own = app && app !== 'erp' ? [path.join(root, app), paths.home('bim-ootb', app)] : [];   // an app's own small DBs (the modeller's rules and library files)
  for (const dir of [path.join(root, 'buildings'), paths.home('bim-ootb', 'buildings')].concat(own)) {   // a worktree holds few building DBs (most are gitignored): the shared checkout's are read too
    if (fs.existsSync(dir)) for (const n of fs.readdirSync(dir).sort()) {
      if (!/\.db$/.test(n) || seen.has(n)) continue; const p = path.join(dir, n), sz = fs.statSync(p).size;
      if (sz > 100e3 && sz < 40e6) { out.push(p); seen.add(n); }
    }
  }
  for (const p of [path.join(root, 'erp', 'ad_seed.db'), paths.home('bim-ootb', 'erp', 'ad_seed.db')]) if (fs.existsSync(p) && fs.statSync(p).size > 100e3) { out.push(p); break; }
  return out;
}

/** eslint-scope, beside espree. Without it no local name can be tied to its declaration, and the dictionary does not guess: it says so and stops. */
let _scope = null; function scopeLib() { if (!_scope) { const L = require('./lib/shared_object_binding.js').load(); if (!L) throw new Error('gen_code_dict: eslint-scope is not installed (npm install): a local name cannot be tied to its declaration'); _scope = L.scope; } return _scope; }

/** JASAD R1: file -> the apps whose <app>/modules.json lists it (the manifest is the one list), and that manifest's entry. Listed = a module of its own, or a file a
 *  module's (or an inline page script's) deps / uses name: a worker's importScripts file is listed only there (common/ifc_grid_read.js). */
function manifests(root) {
  const by = {}, named = {}; for (const a of PAGE_APPS) { let j = {}; try { j = JSON.parse(fs.readFileSync(path.join(root, a, 'modules.json'), 'utf8')); } catch (e) { /* an app with no manifest yet */ }
    by[a] = j.modules || {}; named[a] = new Set(Object.values(by[a]).concat(Object.values(j.inline || {})).flatMap(r => (r.deps || []).concat(r.uses || []))); }
  const entry = (a, f) => by[a][f] || by[a][f.replace(a + '/', '')];
  const loadedBy = f => PAGE_APPS.filter(a => entry(a, f) || named[a].has(f));
  return { entry, loadedBy, lists: (app, f) => loadedBy(f).includes(app) };   // lists: may `app` take the static DDL of the shared file f? (build and W-DICT-SAVE ask this one)
}

/**
 * Build the dictionary rows for one app.
 * @param {{root:string, app:string, refs?:string[], own?:string[], log?:(l:string)=>void, surfaceEnv?:object, ddl?:{file:string,line:number,text:string}[], scans?:Map<string,object>}} o  scans: common/ files already parsed (buildAll: one scan per file)
 * @returns {Promise<object>} { modules, tables, functions, access, units, stats, refs }
 */
async function build(o) {
  const root = path.resolve(o.root), app = o.app, log = o.log || (() => {});
  const espree = require(paths.nodeModule('espree'));
  const SQL = await require(paths.nodeModule('sql.js'))();
  const refs = o.refs || defaultRefs(root, app);
  // Reference schemas. [0] = the union of every reference DB (first definition of a table wins). Real DBs differ in their columns
  // (an older building lacks a newer column), so each building DB is also kept as its own schema, with the ERP seed beside it.
  // A statement is judged on the first schema that prepares it.
  const tableSrc = new Map(), schemaOf = f => { const d = new SQL.Database(fs.readFileSync(f)); const r = d.exec("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'view' THEN 1 ELSE 2 END"); d.close(); return r[0] ? r[0].values : []; };
  // JASAD V1b: the ERP seed is asked through the app's own start (scripts/lib/erp_schema.js). The tables the seed file has join here; the ones only the start adds, and the indexes, join after
  // the code's own CREATEs (below): a page may run an overlay the headless kernel does not, and its CREATE is then the table's shape.
  // o.own (JASAD R5b, `broken --tables`): tables judged by the code's own CREATE: a reference database's copy of them is left out. Not given: nothing is.
  const own = new Set(o.own || []), notOwn = r => !(ERP.isTable(r) && own.has(ERP.nameOf(r)));
  const erp = await ERP.ofRefs(refs), stack = SQL.stackSave && SQL.stackSave(), isSeed = f => !!erp && f === erp.file, atSeed = r => ERP.isTable(r) && erp.seedNames.has(ERP.nameOf(r)), bootRows = erp ? erp.rows.filter(r => !atSeed(r) && notOwn(r)) : [];
  const perFile = refs.map(f => ({ f, rows: (isSeed(f) ? erp.rows.filter(atSeed) : schemaOf(f)).filter(notOwn) }));
  const load = (db, rows, src) => { let n = 0; for (const [type, name, sql] of rows) { try { db.exec(sql); n++; if (src && (type === 'table' || type === 'view')) tableSrc.set(String(name).toLowerCase(), src); } catch (e) { /* already there, or a module sql.js lacks */ } } return n; };
  const ref = new SQL.Database(), schemas = [{ name: 'union', db: ref }];
  for (const { f, rows } of perFile) log(`§CODE_DICT_REF file=${path.basename(f)} objects=${rows.length} added_to_union=${load(ref, rows, 'db:' + path.basename(f))}${isSeed(f) ? ' ' + ERP.say(erp) : ''}`);
  if (!erp) log('§CODE_DICT_REF file=ad_seed.db objects=0 added_to_union=0 erp_schema=none why="no erp/ad_seed.db among the reference files"');
  const erpRows = perFile.filter(x => isSeed(x.f)).flatMap(x => x.rows);
  for (const { f, rows } of perFile) if (!isSeed(f)) { const d = new SQL.Database(); load(d, rows); load(d, erpRows); schemas.push({ name: path.basename(f), db: d }); }
  const MF = manifests(root), scans = o.scans || new Map();
  const dnMs0 = DN.ms();
  const files = listFiles(root, app).filter(f => app !== 'common' || !VENDORED.test(f)), scanned = [], parseErrors = [];
  let TAG_RE = null; try { TAG_RE = require(path.join(root, 'devtools', 'vscode', 'code-facts', 'lib', 'tag_index.js')).TAG_RE; } catch (e) { try { TAG_RE = require(path.join(__dirname, '..', 'devtools', 'vscode', 'code-facts', 'lib', 'tag_index.js')).TAG_RE; } catch (e2) { /* no tag grammar: no tag rows */ } }
  const scanOf = f => { let s = f.startsWith('common/') && scans.get(f); if (!s) { s = scanFile(espree, fs.readFileSync(path.join(root, f), 'utf8'), TAG_RE); if (f.startsWith('common/')) scans.set(f, s); } return s; };
  for (const f of files) { const s = scanOf(f); if (s.parseError) parseErrors.push(f + ': ' + s.parseError); scanned.push({ file: f, ...s }); }
  // G8 the middle. (1) module globals: who publishes a name (this app's files and common/), who uses `Name.member` from ANOTHER file
  const publishers = new Map(), pubOf = new Map(), exportsAs = new Map();
  const notePub = (file, names) => { pubOf.set(file, names); names.forEach(n => { if (!publishers.has(n)) publishers.set(n, []); publishers.get(n).push(file); }); };
  scanned.forEach(s => { notePub(s.file, s.published); exportsAs.set(s.file, s.exportsAs); });
  const commonScans = [];   // an app reads common/ for what it publishes, (G10) for the functions a call can land on, and (R1) for the tables the shared files its manifest lists create; their rows are the app `common`'s own
  if (app !== 'common') for (const f of listFiles(root, 'common')) { try { const cs = scanOf(f); notePub(f, cs.published); exportsAs.set(f, cs.exportsAs); commonScans.push({ file: f, functions: cs.functions, topFns: cs.topFns, units: cs.units }); } catch (e) { /* unreadable: not a publisher */ } }
  const globalUses = [];
  for (const s of scanned) { const mine = new Set(pubOf.get(s.file) || []);
    // JASAD R2: every name and every required file the declaration holds must be ONE published global; else no row
    const fileOf = req => { const rel = path.posix.normalize(path.posix.join(path.posix.dirname(s.file), req)); return [rel, rel + '.js', rel + '.mjs'].find(x => pubOf.has(x)); };
    const globalOf = h => { const n = h.names[0] || exportsAs.get(fileOf(h.reqs[0])); return n && publishers.has(n) && h.names.every(x => x === n) && h.reqs.every(r => (pubOf.get(fileOf(r)) || []).includes(n)) ? n : null; };
    for (const u of s.members) { const target = u.holds ? globalOf(u.holds) : publishers.has(u.o) ? u.o : null;
      if (!target || mine.has(target)) continue;                         // not a global, or the file's own module
      globalUses.push({ file: s.file, line: u.line, pos: u.pos, fn: u.fn, fnLine: u.fnLine, global: target, member: u.m, mode: u.mode, via: u.holds ? u.o : '' }); } }
  // (2) § tags printed by the code
  const tagSites = []; for (const s of scanned) for (const t of s.tags) tagSites.push({ file: s.file, line: t.line, pos: t.pos, fn: t.fn, fnLine: t.fnLine, tag: t.tag });
  // (3) the shared object's fields: the sites of scripts/gen_app_surface.js itself (ONE implementation, the index Code Facts' where / uses read), kept for this app's files
  const inApp = new Map(scanned.map(s => [s.file, s])), fnAt = (file, line, pos) => { const s = inApp.get(file); let best = null; if (s) for (const f of s.functions) if ((pos != null ? f.a <= pos && pos < f.b : f.line <= line && line <= f.end) && (!best || f.line >= best.line)) best = f; return best || { name: '(top level)', line: 0 }; };   // G13: by the site's offset when the surface gives one, so `A.f = function …` belongs to the function that CONTAINS the assignment
  const fieldAccess = [], surf = appSurface(root, o.surfaceEnv);
  for (const name of Object.keys(surf.fields)) { const e = surf.fields[name], noWriter = !(e.w || []).length;
    for (const [mode, arr] of [['W', e.w || []], ['R', e.r || []]]) for (const x of arr) { if (!inApp.has(x[0])) continue; const cert = mode === 'W' ? x[3] : x[2], pos = mode === 'W' ? x[4] : x[3], f = fnAt(x[0], x[1], pos); fieldAccess.push({ file: x[0], line: x[1], pos: pos == null ? undefined : pos, fn: f.name, fnLine: f.line, field: name, mode, noWriter, certainty: cert || 'TEXT' }); } }
  // 2. the code's own static DDL joins every reference schema (a table or column the app creates itself is real too)
  //    o.ddl (JASAD I2, a one-file run): the static DDL the REST of the tree runs, [{file, line, text}] from the dictionary, taken in the same file order
  const ddlUnits = []; for (const s of scanned) for (const u of s.units) if (!u.text.includes(MARK)) ddlUnits.push({ file: s.file, line: u.line, text: u.text });
  //    R1: an app also takes the static DDL of the common files its manifest lists, AFTER its own (where both create a table, the app's definition stays)
  for (const c of commonScans) if (MF.lists(app, c.file)) for (const u of c.units) if (!u.text.includes(MARK)) ddlUnits.push({ file: c.file, line: u.line, text: u.text });
  const shared = f => app !== 'common' && f.startsWith('common/') ? 1 : 0;
  if (o.ddl) ddlUnits.push(...o.ddl);
  ddlUnits.sort((a, b) => shared(a.file) - shared(b.file) || (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  const ddlRuns = ddlUnits.flatMap(u => splitStatements(u.text).filter(st => /^\s*(?:CREATE\s|ALTER\s+TABLE\s+\S+\s+ADD\b)/i.test(st)).map(st => ({ u, st })));
  //    an ALTER is run again after every CREATE: one may add a column to a table that a file later in this order creates
  const ddl = ddlRuns.map(({ u, st }) => ({ table: (tokenize(st).acc.find(a => a.mode === 'DDL') || {}).table, file: u.file, line: u.line, text: st })).filter(d => d.table && /^\s*(?:CREATE\s+(?:TEMP\w*\s+)?(?:VIRTUAL\s+)?(?:TABLE|VIEW)|ALTER)/i.test(d.text));   // JASAD R5b: the tables the code itself makes, for `broken --tables`
  const runDdl = list => { for (const { u, st } of list) {
    const t = tokenize(st).acc.find(a => a.mode === 'DDL');
    schemas.forEach((sc, i) => { try { sc.db.exec(st); if (i === 0 && t && /^\s*CREATE\s+(?:TEMP\w*\s+)?(?:VIRTUAL\s+)?(?:TABLE|VIEW)/i.test(st) && !tableSrc.has(t.table)) tableSrc.set(t.table, 'code:' + u.file + ':' + u.line); } catch (e) { /* exists already or unsupported module */ } });
  } };
  runDdl(ddlRuns);
  if (bootRows.length) log(`§CODE_DICT_REF file=ad_seed.db+boot objects=${bootRows.length} added_to_union=${load(ref, bootRows, 'db:ad_seed.db+boot')}`);   // the union only: no building file varies the ERP's tables
  runDdl(ddlRuns.filter(x => /^\s*ALTER/i.test(x.st)));
  for (const sc of schemas) sc.roots = rootMap(sc.db);
  const roots = schemas[0].roots;
  /** First schema that prepares the statement; '?' for a run-time part first, then nothing, then 1 (a fragment, not a value). */
  const ask1 = st => {
    const fills = st.includes(MARK) ? ['?', '', '1'] : ['?']; let firstErr = null;
    for (const fill of fills) for (const sc of schemas) { const r = askSqlite(sc.db, sc.roots, st, fill); if (r.ok) return Object.assign(r, { fill, schema: sc.name, kinds: sc.roots.kinds }); if (!firstErr) firstErr = r; }
    return firstErr;
  };
  // A statement that calls an SQL function the app registers at run time (invoiceOpen(…), to_char(…)) cannot be prepared here: give the
  // reference schemas a stand-in of that name (every arity up to 8; it is never run, EXPLAIN only) and ask again, so its tables are still confirmed.
  const stubbed = new Set();
  const ask = st => {
    for (let n = 0; n < 8; n++) {
      const r = ask1(st), m = !r.ok && r.reason === 'no_function' && /no such function: (\w+)/.exec(r.detail);
      if (!m || stubbed.has(m[1].toLowerCase())) return r;
      stubbed.add(m[1].toLowerCase());
      for (const sc of schemas) for (let k = 0; k <= 8; k++) { try { sc.db.create_function(m[1], new Function(...Array.from({ length: k }, (_, x) => 'a' + x), 'return null')); } catch (e) { /* this build refuses the arity */ } }
    }
    return ask1(st);
  };
  const access = [], functions = [], unitRows = [], diffs = [], dataNames = [];
  const stateStats = { fields: new Set(fieldAccess.map(a => a.field)).size, field_sites: fieldAccess.length, tags: new Set(tagSites.map(a => a.tag)).size, tag_sites: tagSites.length, globals: publishers.size, global_uses: globalUses.length, surface: surf.note };
  const stats = { files: files.length, parse_errors: parseErrors.length, literals: 0, statements: 0, control: 0, not_sql: 0, app_functions: 0, static: 0, exact: 0, partial: 0, diff: 0, dynamic: 0, unknown: 0, unknown_by: {} };
  for (const s of scanned) {
    for (const fn of s.functions) functions.push({ file: s.file, name: fn.name, line: fn.line, end: fn.end, steps: fn.steps });
    for (const u of s.units) {
      if (CONTROL.test(u.text) && !START.test(u.text)) { stats.control++; continue; }
      const stmts = splitStatements(u.text), rowsOfUnit = [];
      for (const st of stmts) {
        if (CONTROL.test(st) && !START.test(st)) continue;
        if (!START.test(st)) continue;
        const tk = tokenize(st), hasMark = st.includes(MARK), dynTable = tk.acc.some(a => a.dynamic);
        const sq = dynTable ? { ok: false, reason: 'dynamic_table', detail: '' } : ask(st);
        // prose that only looks like SQL ("Select a wall from the list"): static text, SQLite calls it a syntax error, and it names no known table
        if (!sq.ok && sq.reason === 'syntax' && !hasMark && !tk.acc.some(a => roots.kinds.has(a.table))) { rowsOfUnit.push(null); continue; }
        let certainty, why = '', detail = '';
        if (dynTable) certainty = 'DYNAMIC';
        else if (!sq.ok) { certainty = 'UNKNOWN'; why = sq.reason; detail = sq.detail; }
        else if (tk.kind === 'DDL') certainty = sq.fill === '?' ? 'EXACT' : 'PARTIAL';                // DDL: SQLite prepared it; EXPLAIN names only sqlite_master, so the tokenizer names the table
        else {
          const tW = new Set(tk.acc.filter(a => a.mode === 'W').map(a => a.table)), tR = new Set(tk.acc.filter(a => a.mode === 'R').map(a => a.table));
          // a view is opened by SQLite as its base tables: expand nothing, compare on the names SQLite reports unless the tokenizer named a view
          const kinds = sq.kinds, views = [...tR].filter(t => kinds.get(t) === 'view');
          const sR = new Set([...sq.R].filter(t => !sq.W.has(t))), cR = new Set([...tR].filter(t => !tW.has(t) && kinds.get(t) !== 'view'));
          const same = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
          const readsOk = views.length || sq.vtab ? [...cR].every(x => sR.has(x)) : same(sR, cR);
          const writesOk = sq.vtab ? [...sq.W].every(x => tW.has(x)) : same(sq.W, tW);
          certainty = !(readsOk && writesOk) ? 'DIFF' : sq.fill === '?' ? 'EXACT' : 'PARTIAL';   // PARTIAL: confirmed with a run-time fragment left out; it may add tables
          if (certainty === 'DIFF') { why = `tokenizer W=[${[...tW]}] R=[${[...cR]}] sqlite W=[${[...sq.W]}] R=[${[...sR]}]`; diffs.push(`${s.file}:${u.line} ${why} :: ${st.replace(/\s+/g, ' ').trim().slice(0, 140)}`); }
        }
        rowsOfUnit.push(certainty);
        stats.statements++;
        if (certainty === 'EXACT') stats.exact++; else if (certainty === 'PARTIAL') stats.partial++; else if (certainty === 'DIFF') stats.diff++; else if (certainty === 'DYNAMIC') stats.dynamic++;
        else { stats.unknown++; stats.unknown_by[why] = (stats.unknown_by[why] || 0) + 1; }
        if (certainty === 'EXACT' || certainty === 'PARTIAL' || certainty === 'DIFF') stats.static++;
        const sqlText = st.split(MARK).join('${}').replace(/\s+/g, ' ').trim();
        for (const a of tk.acc) access.push({ file: s.file, line: u.line, pos: u.pos, fn: u.fn, fnLine: u.fnLine, table: a.table, mode: a.mode, handle: u.call, certainty, why, detail, sql: sqlText, loadedBy: MF.loadedBy(s.file).join(', ') });
        for (const d of DN.sql(st, tk.acc)) dataNames.push(Object.assign(d, { file: s.file, line: u.line, pos: u.pos, stmt: u.line, fn: u.fn, fnLine: u.fnLine }));   // JASAD L1: the pset / property names this statement tests or writes
        if (!tk.acc.length) access.push({ file: s.file, line: u.line, fn: u.fn, fnLine: u.fnLine, table: '(none)', mode: 'R', handle: u.call, certainty, why, sql: sqlText });
      }
      if (rowsOfUnit.length && rowsOfUnit.every(r => r === null)) stats.not_sql++; else if (rowsOfUnit.length) { stats.literals++; unitRows.push({ file: s.file, line: u.line }); }
    }
  }
  stats.app_functions = stubbed.size;
  const answers = scanned.flatMap(s => ((s.tagged || {}).answers || []).map(a => Object.assign({ file: s.file }, a))), badAnswers = scanned.flatMap(s => ((s.tagged || {}).bad || []).map(a => Object.assign({ file: s.file }, a)));
  for (const s of scanned) for (const d of s.dataNames || []) { const f = fnAt(s.file, d.line, d.pos); dataNames.push(Object.assign(d, { file: s.file, fn: f ? f.name : '(top level)', fnLine: f ? f.line : 0 })); }
  // G10 where a call lands. Only what the text and the rows above prove; everything else is counted by reason, never guessed.
  const callRows = [], callStats = { calls: 0, resolved: 0, rows: 0, same_file: 0, module: 0, shared: 0, this_: 0, global_fn: 0, ambiguous: 0, un_local: 0, un_method: 0, un_unknown: 0, un_other: 0, un_too_many: 0, un_no_target: 0 };
  { const fnsOf = new Map(scanned.map(s => [s.file, s.functions]).concat(commonScans.map(c => [c.file, c.functions]))), topIdx = new Map();
    for (const s of scanned.concat(commonScans)) for (const f of s.topFns) { if (!topIdx.has(f.name)) topIdx.set(f.name, []); topIdx.get(f.name).push({ file: s.file, fn: f }); }
    const guAt = new Map(globalUses.filter(u => u.mode === 'C').map(u => [u.file + '|' + u.pos, u])), fieldAt = new Set(fieldAccess.map(a => a.file + '|' + a.line + '|' + a.field)), fieldW = new Set(fieldAccess.filter(a => a.mode === 'W').map(a => a.file + '|' + a.line + '|' + a.field));
    const sharedFns = new Map();   // field -> the functions the shared object's field is set to (`A.x = function …` on a line the surface index counts as a write of x)
    for (const s of scanned) for (const f of s.functions) { const m = /^(?:window\.)?(?:A|APP|app)\.([A-Za-z_$][\w$]*)$/.exec(f.name); if (m && fieldW.has(s.file + '|' + f.line + '|' + m[1])) { if (!sharedFns.has(m[1])) sharedFns.set(m[1], []); sharedFns.get(m[1]).push({ file: s.file, fn: f }); } }
    const MANY = 4;
    for (const s of scanned) for (const c of s.calls) { callStats.calls++;
      let how = null, cands = [], one = 'EXACT', callee = c.name || '', line = c.line; const gu = guAt.get(s.file + '|' + c.pos);
      if (gu) { how = 'module'; callee = gu.global + '.' + gu.member; line = gu.line;
        for (const pf of publishers.get(gu.global) || []) for (const f of fnsOf.get(pf) || []) if (f.name === gu.member || f.name === gu.global + '.' + gu.member) cands.push({ file: pf, fn: f }); }
      else if (c.k === 'bare') { let sc = c.scope, hit = null, local = false;
        for (; sc && !hit && !local; sc = sc.parent) { if (sc.fnDecls.has(c.name)) hit = s.nodeFn.get(sc.fnDecls.get(c.name)) || null; else if (sc.names.has(c.name)) local = true; if (hit === null && sc.fnDecls.has(c.name)) local = true; }
        if (hit) { how = 'same file'; cands = [{ file: s.file, fn: hit }]; }
        else if (local) { callStats.un_local++; continue; }
        else { how = 'global function'; one = 'PROBABLE'; cands = (topIdx.get(c.name) || []).filter(x => x.file !== s.file); if (!cands.length) { callStats.un_unknown++; continue; } } }
      else if (c.k === 'this') { how = 'this'; one = 'PROBABLE'; callee = 'this.' + c.name; cands = s.functions.filter(f => f.name === c.name || f.name.endsWith('.' + c.name)).map(f => ({ file: s.file, fn: f })); if (!cands.length) { callStats.un_method++; continue; } }
      else if (c.k === 'member' && /^(?:A|APP|app)$/.test(c.obj) && fieldAt.has(s.file + '|' + c.line + '|' + c.name)) { how = 'shared object'; callee = c.obj + '.' + c.name; cands = sharedFns.get(c.name) || []; }
      else if (c.k === 'member') { callStats.un_method++; continue; }
      else { callStats.un_other++; continue; }
      if (!cands.length) { callStats.un_no_target++; continue; }
      if (cands.length > MANY) { callStats.un_too_many++; continue; }
      callStats.resolved++; callStats[how === 'same file' ? 'same_file' : how === 'module' ? 'module' : how === 'shared object' ? 'shared' : how === 'this' ? 'this_' : 'global_fn']++; if (cands.length > 1) callStats.ambiguous++;
      for (const t of cands) callRows.push({ file: s.file, line, fn: c.fn, fnLine: c.fnLine, callee, how, certainty: cands.length > 1 ? 'AMBIGUOUS' : one, tfile: t.file, tfn: t.fn.name, tline: t.fn.line }); }
    callStats.rows = callRows.length; }
  // G9 the outline: every touch of a named function goes on one of its steps; a touch no step holds is listed, never dropped
  const touchBy = new Map(), addTouch = (a, what, name, mode) => { const k = a.file + '|' + a.fn + '|' + a.fnLine; if (!touchBy.has(k)) touchBy.set(k, []); touchBy.get(k).push({ line: a.line, pos: a.pos, label: touchLabel(what, name, mode) }); };
  for (const a of access) if (a.table !== '(none)') addTouch(a, 'table', a.table, a.mode);
  for (const a of fieldAccess) addTouch(a, 'field', a.field, a.mode);
  for (const a of tagSites) addTouch(a, 'tag', a.tag, 'P');
  for (const a of globalUses) addTouch(a, 'module', a.global + '.' + a.member, a.mode);
  const steps = [], unplaced = [], outlineStats = { functions: functions.length, outlined: 0, empty: 0, steps: 0, touches: 0, own_line: 0, unplaced: 0, untouched_outlined: 0 };
  for (const f of functions) { const tl = touchBy.get(f.file + '|' + f.name + '|' + f.line) || [], r = placeTouches(f.steps || [], tl); delete f.steps;
    outlineStats.touches += tl.length; r.unplaced.forEach(t => { if (t.pos == null && t.line === f.line) outlineStats.own_line++; else { outlineStats.unplaced++; unplaced.push(`${f.file}:${t.line} ${f.name} ${t.label}`); } });   // own_line: a line-only field site on the function's own first line (`A.f = function …`): the definition, not a step
    if (r.steps.length) { outlineStats.outlined++; if (!tl.length) outlineStats.untouched_outlined++; } else outlineStats.empty++;
    r.steps.forEach((st, i) => steps.push({ file: f.file, fn: f.name, fnLine: f.line, seq: i + 1, depth: st.depth, line: st.line, end: st.end, kind: st.kind, text: st.text, calls: st.calls.join(', '), touches: (st.touches || []).join('; ') })); }
  outlineStats.steps = steps.length;
  const tables = [];
  const used = new Set(access.filter(a => a.certainty !== 'DYNAMIC' && a.table !== '(none)').map(a => a.table));
  for (const t of [...used].sort()) {
    let cols = ''; try { const r = ref.exec(`SELECT group_concat(name, ', ') FROM pragma_table_info('${t.replace(/'/g, "''")}')`); cols = (r[0] && r[0].values[0][0]) || ''; } catch (e) { /* not in the reference schema */ }
    tables.push({ name: t, source: tableSrc.get(t) || (t === 'sqlite_master' || t === 'sqlite_schema' ? 'sqlite' : 'not in the reference schema'), kind: roots.kinds.get(t) || '', columns: cols });
  }
  const modules = files.map(f => { const by = MF.loadedBy(f), from = app === 'common' ? by.find(a => MF.entry(a, f)) : app, m = from ? MF.entry(from, f) : null;   // R1: a shared file is "in a manifest" when any app lists it; load / owner / deps are the first app's that has it as a module
    return { app, file: f, inManifest: (app === 'common' ? by.length : m) ? 'Y' : 'N', load: m ? m.load || '' : '', owner: m ? m.owner || '' : '', deps: m ? (m.deps || []).length : 0, loadedBy: by.join(', ') }; });
  schemas.forEach(sc => sc.db.close());
  if (stack) SQL.stackRestore(stack);   // sql.js keeps the stack space of every exec that throws (a CREATE of a table that is there): given back, or a process that builds often (an editor) runs out of it
  return { app, apps: [app], root, refs, ddl, modules, tables, functions, access, units: unitRows, stats, diffs, parseErrors, appFunctions: [...stubbed].sort(),
    fieldAccess, tagSites, globalUses, globals: [...publishers].map(([name, fl]) => ({ name, files: fl })), globalSites: scanned.flatMap(s => s.published.map(n => ({ name: n, file: s.file, line: s.publishedAt.get(n) }))), stateStats, steps, unplaced, outlineStats, callRows, callStats, answers, badAnswers, ports: scanned.flatMap(s => s.ports ? s.ports.rows.map(p => Object.assign({ file: s.file }, p)) : []), portStats: scanned.reduce((m, s) => PORTS.addStats(m, s.ports && s.ports.stats), null), says: scanned.flatMap(s => (s.says || []).map(r => Object.assign({ file: s.file }, r))), dataNames, dataMs: Math.round((DN.ms() - dnMs0) * 100) / 100 };
}

// JASAD A1: which witness proves which file. The SAME readers the proof map uses (scripts/gen_proof_map.js provesIndex = witness_kit/proves.js
// provesOf over the tree's witness files; scripts/lib/manifest_source.js witnessesOf for a test that names a file in a string): no second reader of PROVES:.
// The last verdict is NOT stored (it changes without the code changing): code-facts reads it live from witness_kit/results.js when it prints.
function proofRows(root, parts) {
  const PM = require(path.join(__dirname, 'gen_proof_map.js')), MS = require(path.join(__dirname, 'lib', 'manifest_source.js'));
  const idx = PM.provesIndex(root), proofs = [], seen = new Set();
  // one row per witness and file: a witness with two PROVES lines for one file keeps the words of both
  const said = new Map(); for (const [file, ws] of idx.proves) for (const w of ws) { const k = w.witness + '|' + file; said.set(k, (said.get(k) ? said.get(k) + '; ' : '') + w.rules.join(' ')); }
  for (const [file, ws] of [...idx.proves].sort((a, b) => a[0] < b[0] ? -1 : 1)) for (const w of ws) { const k = w.witness + '|' + file; if (seen.has(k)) continue; seen.add(k); proofs.push({ witness: w.witness, file, rules: said.get(k), strength: 'PROVES' }); }
  for (const p of parts) { const files = p.modules.map(m => m.file); if (!files.length) continue;
    for (const [file, ws] of MS.witnessesOf(root, p.app, files)) for (const w of ws) { const k = w + '|' + file; if (seen.has(k)) continue; seen.add(k); proofs.push({ witness: w, file, rules: '', strength: 'NAMES' }); } }
  let fast = new Set(); try { fast = new Set((JSON.parse(fs.readFileSync(path.join(root, 'tests', 'ci_fast_tier.json'), 'utf8')).witnesses || []).map(w => w.file)); } catch (e) { /* no tier file: every witness N */ }
  const wit = [...new Set(idx.tests.concat(proofs.map(x => x.witness)))].sort();
  const witnesses = wit.map(w => ({ file: w, app: w.split('/')[0], provesLines: idx.perWitness.get(w) || 0, inFast: fast.has(w) ? 'Y' : 'N' }));
  const witnessStats = { witnesses: witnesses.length, proofs: proofs.length, proves: proofs.filter(x => x.strength === 'PROVES').length, names: proofs.filter(x => x.strength === 'NAMES').length,
    bad_path: idx.bad.length, proves_lines: idx.lines, with_proves: [...idx.perWitness.keys()].length };
  return { witnesses, proofs, witnessStats, badProofs: idx.bad };
}
/** Several apps as ONE dictionary: a table is one row whatever app touches it; a module keeps its app. */
async function buildAll(o) {
  const apps = o.apps || APPS, parts = [], scans = new Map();
  for (const app of apps) parts.push(await build({ root: o.root, app, refs: o.refsOf ? o.refsOf(app) : o.refs, own: o.ownOf && o.ownOf(app), log: o.log, scans }));   // refsOf: the reference files per app, when the tree read is a snapshot of another folder (broken_tables.js)
  const proof = proofRows(path.resolve(o.root), parts);
  if (apps.includes('erp')) proof.engine = await EngineLit.build(path.resolve(o.root));
  proof.unproven = UN.unproven(path.resolve(o.root), parts.flatMap(p => p.modules.map(m => m.file)));   // JASAD T4
  proof.crossApp = CROSS.judge(path.resolve(o.root));   // §SOC S1: of the whole tree, whatever apps were asked for
  if (parts.length === 1) return Object.assign(parts[0], proof);
  const tables = new Map(), stats = { unknown_by: {} };
  for (const p of parts) {
    for (const t of p.tables) { const had = tables.get(t.name); if (!had || (had.source === 'not in the reference schema' && t.source !== had.source)) tables.set(t.name, t); }
    for (const [k, v] of Object.entries(p.stats)) { if (k === 'unknown_by') for (const [w, n] of Object.entries(v)) stats.unknown_by[w] = (stats.unknown_by[w] || 0) + n; else stats[k] = (stats[k] || 0) + v; }
  }
  const cat = k => parts.flatMap(p => p[k]);
  return { app: apps.join('+'), apps, parts, root: parts[0].root, refs: [...new Set(cat('refs'))], modules: cat('modules'), tables: [...tables.values()].sort((a, b) => a.name < b.name ? -1 : 1),
    functions: cat('functions'), access: cat('access'), units: cat('units'), stats, diffs: cat('diffs'), parseErrors: cat('parseErrors'), appFunctions: [...new Set(cat('appFunctions'))].sort(),
    fieldAccess: cat('fieldAccess'), tagSites: cat('tagSites'), globalUses: cat('globalUses'), steps: cat('steps'), unplaced: cat('unplaced'), callRows: cat('callRows'), answers: cat('answers'), badAnswers: cat('badAnswers'), ports: cat('ports'), says: cat('says'), portStats: parts.reduce((m, p) => PORTS.addStats(m, p.portStats), null), globalSites: cat('globalSites'), dataNames: cat('dataNames'), dataMs: parts.reduce((m, p) => m + (p.dataMs || 0), 0), callStats: parts.reduce((m, p) => { for (const [k, v] of Object.entries(p.callStats)) m[k] = (m[k] || 0) + v; return m; }, {}),
    outlineStats: parts.reduce((m, p) => { for (const [k, v] of Object.entries(p.outlineStats)) m[k] = (m[k] || 0) + v; return m; }, {}),
    engine: proof.engine,
    globals: (() => { const m = new Map(); for (const p of parts) for (const g of p.globals) m.set(g.name, [...new Set((m.get(g.name) || []).concat(g.files))]); return [...m].map(([name, files]) => ({ name, files })); })(),
    unproven: proof.unproven, crossApp: proof.crossApp,
    witnesses: proof.witnesses, proofs: proof.proofs, witnessStats: proof.witnessStats, badProofs: proof.badProofs,
    stateStats: (() => { const fa = cat('fieldAccess'), ts = cat('tagSites'), gu = cat('globalUses'), gn = new Set(parts.flatMap(p => p.globals.map(g => g.name))); return { fields: new Set(fa.map(a => a.field)).size, field_sites: fa.length, tags: new Set(ts.map(a => a.tag)).size, tag_sites: ts.length, globals: gn.size, global_uses: gu.length, surface: parts[0].stateStats.surface }; })() };
}

/**
 * The dictionary as plain tables: one shape for the terminal file (writeDb) and for the window (writeBundle).
 * Every table has <Table>_ID and Name; a detail carries its master's key (the Ninja / iDempiere parent link).
 * @returns {{CF_App:object[], CF_Module:object[], CF_Table:object[], CF_Function:object[], CF_TableAccess:object[], CF_ModuleTable:object[]}}
 */
function tablesOf(res) {
  const modId = new Map(), tabId = new Map(), fnId = new Map(), apps = res.apps || [res.app], appId = f => apps.indexOf(f.split('/')[0]) + 1;
  const CF_Module = res.modules.map((m, i) => { modId.set(m.file, i + 1); return { CF_Module_ID: i + 1, CF_App_ID: appId(m.file), Name: m.file, App: m.file.split('/')[0], File: m.file, IsInManifest: m.inManifest, LoadMode: m.load, Owner: m.owner, DepsCount: m.deps, LoadedBy: m.loadedBy }; });
  const names = new Map(res.tables.map(t => [t.name, t]));
  for (const a of res.access) if (!names.has(a.table)) names.set(a.table, { name: a.table, source: a.table === '(none)' ? 'a statement that names no table' : 'the name is built at run time', kind: a.table === '(none)' ? 'none' : 'run-time name', columns: '' });
  const count = (t, mode) => new Set(res.access.filter(a => a.table === t && (mode === 'W' ? a.mode !== 'R' : a.mode === 'R')).map(a => a.file + ':' + a.line)).size;
  const CF_Table = [...names.values()].sort((a, b) => a.name < b.name ? -1 : 1).map((t, i) => { tabId.set(t.name, i + 1); return { CF_Table_ID: i + 1, Name: t.name, TableName: t.name, Apps: [...new Set(res.access.filter(a => a.table === t.name).map(a => a.file.split('/')[0]))].sort().join(', '), Source: t.source, Kind: t.kind, Columns: t.columns, Readers: count(t.name, 'R'), Writers: count(t.name, 'W') }; });
  const CF_Function = res.functions.map((f, i) => { fnId.set(f.file + '|' + f.name + '|' + f.line, i + 1); return { CF_Function_ID: i + 1, CF_Module_ID: modId.get(f.file), Name: f.name, Line: f.line, EndLine: f.end }; });
  const CF_TableAccess = res.access.map((a, i) => ({ CF_TableAccess_ID: i + 1, CF_App_ID: appId(a.file), CF_Table_ID: tabId.get(a.table), CF_Module_ID: modId.get(a.file), CF_Function_ID: fnId.get(a.file + '|' + a.fn + '|' + a.fnLine) || null,
    Name: path.basename(a.file) + ':' + a.line + ' ' + a.mode, Module: path.basename(a.file), FunctionName: a.fn, FunctionLine: a.fnLine, TableName: a.table, Mode: a.mode, File: a.file, Line: a.line, DbHandle: a.handle, Certainty: a.certainty, Why: a.why, SqlText: a.sql }));
  const mt = new Map();
  for (const a of res.access) { const k = a.file + '|' + a.table + '|' + a.mode, r = mt.get(k) || { file: a.file, table: a.table, mode: a.mode, sites: new Set() }; r.sites.add(a.line); mt.set(k, r); }
  const CF_ModuleTable = [...mt.values()].map((r, i) => ({ CF_ModuleTable_ID: i + 1, CF_Module_ID: modId.get(r.file), CF_Table_ID: tabId.get(r.table), Name: r.table + ' ' + r.mode, Mode: r.mode, Sites: r.sites.size }));
  // G8 the middle: the shared object's fields, the § tags, the module globals
  const appOf = f => f.split('/')[0], appsOf = arr => [...new Set(arr.map(a => appOf(a.file)))].sort().join(', '), base = a => path.basename(a.file) + ':' + a.line;
  const fa = res.fieldAccess || [], ts = res.tagSites || [], gu = res.globalUses || [], fieldId = new Map(), tagId = new Map(), globId = new Map();
  const group = (arr, key) => { const m = new Map(); for (const a of arr) { if (!m.has(a[key])) m.set(a[key], []); m.get(a[key]).push(a); } return [...m].sort((x, y) => x[0] < y[0] ? -1 : 1); };
  const CF_Field = group(fa, 'field').map(([name, rows], i) => { fieldId.set(name, i + 1); return { CF_Field_ID: i + 1, Name: name, Apps: appsOf(rows), Kind: rows[0].noWriter ? 'read, no writer found' : 'field', Writers: rows.filter(r => r.mode === 'W').length, Readers: rows.filter(r => r.mode === 'R').length }; });
  const CF_FieldAccess = fa.map((a, i) => ({ CF_FieldAccess_ID: i + 1, CF_Field_ID: fieldId.get(a.field), CF_Module_ID: modId.get(a.file), Name: base(a) + ' ' + a.mode, FieldName: a.field, Mode: a.mode, File: a.file, Line: a.line, FunctionName: a.fn, FunctionLine: a.fnLine, Certainty: a.certainty || 'TEXT' }));
  const CF_Tag = group(ts, 'tag').map(([name, rows], i) => { tagId.set(name, i + 1); return { CF_Tag_ID: i + 1, Name: name, Apps: appsOf(rows), Sites: rows.length }; });
  const CF_TagSite = ts.map((a, i) => ({ CF_TagSite_ID: i + 1, CF_Tag_ID: tagId.get(a.tag), CF_Module_ID: modId.get(a.file), Name: base(a), TagName: a.tag, File: a.file, Line: a.line, FunctionName: a.fn, FunctionLine: a.fnLine }));
  const usesBy = new Map(group(gu, 'global'));
  const CF_Global = (res.globals || []).slice().sort((x, y) => x.name < y.name ? -1 : 1).map((g, i) => { globId.set(g.name, i + 1); const u = usesBy.get(g.name) || []; return { CF_Global_ID: i + 1, Name: g.name, PublishedBy: g.files.join(', '), Publishers: g.files.length, Apps: appsOf(u), Uses: u.length }; });
  const CF_GlobalUse = gu.map((a, i) => ({ CF_GlobalUse_ID: i + 1, CF_Global_ID: globId.get(a.global), CF_Module_ID: modId.get(a.file), Name: base(a) + ' ' + a.mode, GlobalName: a.global, Member: a.member, Mode: a.mode, Via: a.via, File: a.file, Line: a.line, FunctionName: a.fn, FunctionLine: a.fnLine }));
  // G9 the outline: a function's steps in order. Step = the row as read (depth shown with marks, since a terminal table collapses spaces)
  const CF_Step = (res.steps || []).map((a, i) => ({ CF_Step_ID: i + 1, CF_Function_ID: fnId.get(a.file + '|' + a.fn + '|' + a.fnLine) || null, CF_Module_ID: modId.get(a.file), Name: a.kind + ' ' + a.line,
    File: a.file, FunctionName: a.fn, FunctionLine: a.fnLine, Seq: a.seq, Depth: a.depth, Line: a.line, EndLine: a.end, Kind: a.kind, Step: '· '.repeat(a.depth) + (a.kind === 'else if' ? 'else ' : '') + a.text, Calls: a.calls, Touches: a.touches }));
  // G10 where a call lands: the caller (File, Line, FunctionName) and the function it reaches (TargetFile, TargetFunction, TargetLine)
  const CF_Call = (res.callRows || []).map((a, i) => ({ CF_Call_ID: i + 1, CF_Function_ID: fnId.get(a.file + '|' + a.fn + '|' + a.fnLine) || null, CF_Module_ID: modId.get(a.file), Name: a.callee, File: a.file, Line: a.line, FunctionName: a.fn, FunctionLine: a.fnLine,
    Callee: a.callee, How: a.how, Certainty: a.certainty, TargetFile: a.tfile, TargetFunction: a.tfn, TargetLine: a.tline }));
  // JASAD A1: a witness and the files it proves (Strength PROVES = its header says so · NAMES = its text names the file in a string)
  const witId = new Map(), CF_Witness = (res.witnesses || []).map((w, i) => { witId.set(w.file, i + 1); return { CF_Witness_ID: i + 1, Name: w.file, App: w.app, ProvesLines: w.provesLines, InFastTier: w.inFast }; });
  const CF_WitnessProof = (res.proofs || []).map((x, i) => ({ CF_WitnessProof_ID: i + 1, CF_Witness_ID: witId.get(x.witness) || null, CF_Module_ID: modId.get(x.file) || null, Name: path.basename(x.witness) + ' ' + x.strength + ' ' + x.file,
    WitnessFile: x.witness, File: x.file, Rules: x.rules, Strength: x.strength }));
  // JASAD L1: a property-set / property NAME in a data role (WRITE | READ | KEEP | DROP | TEST); Gate = 1: a KEEP that lists everything that passes at its Stmt (the others of that Kind are dropped there)
  const CF_DataName = (res.dataNames || []).slice().sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)).map((a, i) => ({ CF_DataName_ID: i + 1, CF_Module_ID: modId.get(a.file), Name: a.name, Kind: a.kind, Of: a.of || '', File: a.file, Line: a.line, FunctionName: a.fn, FunctionLine: a.fnLine, Role: a.role, Certainty: a.cert, Form: a.form, Gate: a.gate ? 1 : 0, Stmt: a.stmt || a.line, TableName: a.table || '' }));
  const CF_EngineLiteral = EngineLit.tableRows(res.engine, modId);
  const un = UN.rowsOf(res.unproven, modId, witId);   // JASAD T4
  const CF_Port = PORTS.table(res.ports, modId);   // JASAD R6: where a Java class and line is cited, and the function the citation is tied to
  return { CF_EngineLiteral, CF_CrossApp: CROSS.table(res.crossApp), CF_App: apps.map((a, i) => ({ CF_App_ID: i + 1, Name: a })), CF_Module, CF_Table, CF_Function, CF_TableAccess, CF_ModuleTable, CF_Field, CF_FieldAccess, CF_Tag, CF_TagSite, CF_Global, CF_GlobalUse, CF_Step, CF_Call, CF_Witness, CF_WitnessProof, CF_DataName, ...CA.tables(res, modId), CF_WitnessName: un.CF_WitnessName, CF_TestNeed: un.CF_TestNeed, CF_Port, CF_Says: SAYS.table(res.says, modId), CF_Concept: CONCEPTS.table(res.concepts || (res.concepts = CONCEPTS.read(res.root)), modId) };
}
const NUMERIC = /(_ID|Line|Lines|Count|Readers|Writers|Sites|Uses|Publishers|Seq|Depth|Gate|Stmt|Places)$/;
// the columns of a table that may hold no row (an app with no shared-object field), so the view over them can always be made
const EMPTY_COLS = { CF_Port: PORTS.COLS, CF_CrossApp: CROSS.COLS, CF_Says: SAYS.COLS, CF_Concept: CONCEPTS.COLS, ...UN.COLS, CF_EngineLiteral: EngineLit.COLS, ...CA.EMPTY_COLS, CF_DataName: ['CF_DataName_ID', 'CF_Module_ID', 'Name', 'Kind', 'Of', 'File', 'Line', 'FunctionName', 'FunctionLine', 'Role', 'Certainty', 'Form', 'Gate', 'Stmt', 'TableName'], CF_Witness: ['CF_Witness_ID', 'Name', 'App', 'ProvesLines', 'InFastTier'], CF_WitnessProof: ['CF_WitnessProof_ID', 'CF_Witness_ID', 'CF_Module_ID', 'Name', 'WitnessFile', 'File', 'Rules', 'Strength'], CF_Call: ['CF_Call_ID', 'CF_Function_ID', 'CF_Module_ID', 'Name', 'File', 'Line', 'FunctionName', 'FunctionLine', 'Callee', 'How', 'Certainty', 'TargetFile', 'TargetFunction', 'TargetLine'], CF_Step: ['CF_Step_ID', 'CF_Function_ID', 'CF_Module_ID', 'Name', 'File', 'FunctionName', 'FunctionLine', 'Seq', 'Depth', 'Line', 'EndLine', 'Kind', 'Step', 'Calls', 'Touches'], CF_Field: ['CF_Field_ID', 'Name', 'Apps', 'Kind', 'Writers', 'Readers'], CF_FieldAccess: ['CF_FieldAccess_ID', 'CF_Field_ID', 'CF_Module_ID', 'Name', 'FieldName', 'Mode', 'File', 'Line', 'FunctionName', 'FunctionLine', 'Certainty'], CF_Tag: ['CF_Tag_ID', 'Name', 'Apps', 'Sites'], CF_TagSite: ['CF_TagSite_ID', 'CF_Tag_ID', 'CF_Module_ID', 'Name', 'TagName', 'File', 'Line', 'FunctionName', 'FunctionLine'], CF_Global: ['CF_Global_ID', 'Name', 'PublishedBy', 'Publishers', 'Apps', 'Uses'], CF_GlobalUse: ['CF_GlobalUse_ID', 'CF_Global_ID', 'CF_Module_ID', 'Name', 'GlobalName', 'Member', 'Mode', 'Via', 'File', 'Line', 'FunctionName', 'FunctionLine'] };
function headOf(res) { try { return cp.execFileSync('git', ['-C', res.root, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } }

/** Write the rows as a SQLite file. Table and column names follow the iDempiere way. */
async function writeDb(res, outFile) {
  const SQL = await require(paths.nodeModule('sql.js'))();
  const db = new SQL.Database(), T = tablesOf(res);
  db.exec('CREATE TABLE CF_Meta (Name TEXT PRIMARY KEY, Value TEXT)');
  for (const [k, v] of [['root', res.root], ['head', headOf(res)], ['generated', new Date().toISOString()], ['stats', JSON.stringify(res.stats)], ['refs', res.refs.map(r => path.basename(r)).join(', ')]]) db.run('INSERT INTO CF_Meta VALUES (?, ?)', [k, v]);
  db.exec('BEGIN');
  for (const [name, rows] of Object.entries(T)) {
    const cols = rows[0] ? Object.keys(rows[0]) : (EMPTY_COLS[name] || [name + '_ID', 'Name']);
    db.exec(`CREATE TABLE ${name} (${cols.map(c => c + (c === name + '_ID' ? ' INTEGER PRIMARY KEY' : NUMERIC.test(c) ? ' INTEGER' : ' TEXT')).join(', ')})`);
    const st = db.prepare(`INSERT INTO ${name} VALUES (${cols.map(() => '?').join(',')})`);
    for (const r of rows) st.run(cols.map(c => r[c] == null ? null : r[c]));
    st.free();
  }
  db.exec('CREATE INDEX CF_TableAccess_Table ON CF_TableAccess (TableName, Mode); CREATE INDEX CF_FieldAccess_Field ON CF_FieldAccess (FieldName, Mode); CREATE INDEX CF_GlobalUse_Global ON CF_GlobalUse (GlobalName); CREATE INDEX CF_TagSite_Tag ON CF_TagSite (TagName); CREATE INDEX CF_Step_Fn ON CF_Step (File, FunctionName, Seq); CREATE INDEX CF_Call_Target ON CF_Call (TargetFunction, TargetFile); CREATE INDEX CF_Call_Caller ON CF_Call (File, FunctionName); CREATE INDEX CF_WitnessProof_File ON CF_WitnessProof (File, Strength); CREATE INDEX CF_WitnessProof_Witness ON CF_WitnessProof (WitnessFile); CREATE INDEX CF_DataName_Name ON CF_DataName (Name, Role); CREATE INDEX CF_DataName_Gate ON CF_DataName (Gate, Kind);');
  // ONE view over every kind of thing a function touches (G8): What = table | field | tag | module
  const app = "substr(File, 1, instr(File, '/') - 1)";
  db.exec(`CREATE VIEW CF_Touch AS
    SELECT 'table' AS What, TableName AS Name, Mode, File, Line, FunctionName, FunctionLine, ${app} AS App FROM CF_TableAccess WHERE TableName <> '(none)'
    UNION ALL SELECT 'field', FieldName, Mode, File, Line, FunctionName, FunctionLine, ${app} FROM CF_FieldAccess
    UNION ALL SELECT 'tag', TagName, 'P', File, Line, FunctionName, FunctionLine, ${app} FROM CF_TagSite
    UNION ALL SELECT 'module', GlobalName || '.' || Member, Mode, File, Line, FunctionName, FunctionLine, ${app} FROM CF_GlobalUse;
    CREATE VIEW CF_FunctionKind AS SELECT File, FunctionName, FunctionLine, App,
      SUM(What = 'table' AND Mode <> 'R') AS WritesTables, SUM(What = 'table' AND Mode = 'R') AS ReadsTables, SUM(What = 'field' AND Mode = 'W') AS SetsFields, SUM(What = 'field' AND Mode = 'R') AS ReadsFields,
      SUM(What = 'tag') AS Tags, SUM(What = 'module') AS Modules,
      CASE WHEN SUM(What = 'table' AND Mode <> 'R') > 0 THEN 'writes data' WHEN SUM(What = 'table') > 0 THEN 'reads data' WHEN SUM(What = 'field' AND Mode = 'W') > 0 THEN 'sets shared state'
           WHEN SUM(What = 'field') > 0 THEN 'reads shared state' WHEN SUM(What = 'module') > 0 THEN 'calls other modules' ELSE 'prints only' END AS Kind
      FROM CF_Touch WHERE FunctionName <> '(top level)' GROUP BY File, FunctionName, FunctionLine; COMMIT`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, Buffer.from(db.export())); db.close();
}

// The window (PART G, G2): the same tables as a Ninja model. 2_RO_ModelMaker rows -> NinjaModel.parseSheet, so the model is what a workbook
// with these rows gives. [table, master, ColumnSet in the Ninja grammar]
// The Code Dictionary windows (bim-compiler prompts/JASAD_ROADMAP.md D1): [table, master, columns, window name, tab name]. Every CF_ table is a VIEW of
// the code (AD_Table.IsView = Y), so the one generic grid shows it read-only (GridTab.java:155); a typed-over row would change only the ERP copy.
// A function's STEPS are not a tab (measured 2026-12-21: 231,998 rows, 85 MB of a 120 MB bundle): read them with `code-facts q @outline` or the add-on.
// Calls and Fields hang under the FILE, each row naming its function: 1,005 calls and 57 field uses are top-level code, in no function's tab.
const SHEET = [
  ['CF_Table', '', 'Name,S#Apps,S#Source,S#Kind,T#Columns,Q#Readers,Q#Writers', 'Code: Tables', 'Table'],
  ['CF_TableAccess', 'CF_Table', 'Name,S#CF_Module_ID,S#FunctionName,Q#Line,S#Mode,S#Certainty,S#Why,T#SqlText,S#File,S#DbHandle', '', 'Read and written at'],
  ['CF_Module', '', 'Name,S#App,Y#IsInManifest,S#LoadMode,S#Owner,Q#DepsCount', 'Code: Files', 'File'],
  ['CF_ModuleTable', 'CF_Module', 'Name,S#CF_Table_ID,S#Mode,Q#Sites', '', 'Tables it touches'],
  ['CF_Function', 'CF_Module', 'Name,Q#Line,Q#EndLine', '', 'Functions'],
  ['CF_Call', 'CF_Module', 'Name,S#FunctionName,Q#Line,S#Callee,S#How,L#Certainty=EXACT/PROBABLE/AMBIGUOUS,S#TargetFile,S#TargetFunction,Q#TargetLine', '', 'Calls'],
  ['CF_FieldAccess', 'CF_Module', 'Name,S#FunctionName,S#FieldName,S#Mode,Q#Line,L#Certainty=EXACT/PROBABLE/TEXT', '', 'Fields it uses'],
];
/** The Ninja model and the rows per staged table (the model's own columns only, plus the standard columns' values). */
const STD = new Set(['AD_Client_ID', 'AD_Org_ID', 'IsActive', 'Created', 'CreatedBy', 'Updated', 'UpdatedBy']);
/** A row of the bundle with its standard columns put back (the same function is written into the bundle; witnesses call this one). */
function fill(table, r) { return Object.assign({ AD_Client_ID: 0, AD_Org_ID: 0, IsActive: 'Y', Created: '2026-01-01 00:00:00', CreatedBy: 100, Updated: '2026-01-01 00:00:00', UpdatedBy: 100, [table + '_UU']: 'cf-' + table.toLowerCase() + '-' + r[table + '_ID'] }, r); }
function bundleParts(res) {
  const NM = require(path.join(__dirname, '..', 'erp', 'ninja_model.js')), T = tablesOf(res);
  const rows = [['RO_ModelHeader_ID', 'SeqNo', 'WorkflowStructure', 'KanbanBoard', 'Master', 'Name', 'Help', 'ColumnSet', 'IsView', 'WindowName', 'TabName']].concat(SHEET.map((r, i) => ['CodeDictionary', String(i + 1), 'N', 'N', r[1], r[0], '', r[2], 'Y', r[3], r[4]]));
  const parsed = NM.parseSheet(rows, { header: [['Name', 'Version'], ['CodeDictionary', '1.0.0']] }), model = parsed.model || parsed;
  if ((parsed.warnings || []).length) throw new Error('gen_code_dict: the Ninja grammar warned: ' + parsed.warnings.join('; '));
  const data = {};
  for (const t of model.tables) data[t.name] = T[t.name].map(r => {
    const o = {};
    for (const c of t.columns) if (!STD.has(c.name) && c.name !== t.name + '_UU') o[c.name] = r[c.name] == null ? null : r[c.name];   // the standard columns: filled at install (fill() in the bundle)
    return o;
  });
  return { model, data };
}
/** Write the generated bundle the Plugin Engine installs by URL (never committed, never precached). */
function writeBundle(res, outFile) {
  const { model, data } = bundleParts(res), s = res.stats;
  const src = `// GENERATED by scripts/gen_code_dict.js --bundle. Do not edit, do not commit. Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G2.
// The Code Dictionary as a Ninja model + its rows. Install it on localhost from the Plugins pill by this file's URL. It changes no code:
// NinjaStage (the engine's own apply leg) stages the windows, ctx.dict.insert adds the rows and takes them out again at Stop.
export const META = ${JSON.stringify({ app: res.app, head: headOf(res), statements: s.statements, judged_by_sqlite: s.static, dynamic: s.dynamic, unknown: s.unknown })};
export const MODEL = ${JSON.stringify(model)};
export const DATA = ${JSON.stringify(data)};
const LOCAL = /^(localhost|127\\.0\\.0\\.1|\\[::1\\]|::1)$/;
${fill.toString()}
export const manifest = { id: 'org.codefacts.dictionary', name: 'Code Dictionary (' + META.app + ')', version: '1.0.0', engineVersion: '>=0.9.0', requires: {}, contributions: { ad: { tables: MODEL.tables.length } } };
function engine() { const NS = globalThis.NinjaStage; if (!NS || typeof NS.stageModels !== 'function') throw new Error('Code Dictionary: the Ninja engine (NinjaStage) is not loaded on this page'); return NS; }
export async function activate(ctx) {
  const h = (typeof location !== 'undefined' && location.hostname) || null;
  if (h !== null && !LOCAL.test(h)) throw new Error('Code Dictionary is a developer aid: it installs only on a page served from localhost (this page: ' + h + '). Nothing was staged.');
  const counts = engine().stageModels(ctx.db, MODEL, 0); let rows = 0;
  for (const t of MODEL.tables) rows += ctx.dict.insert(t.name, t.name + '_ID', DATA[t.name].map(r => fill(t.name, r))) || 0;
  console.log('§CODE_DICT_BUNDLE staged app=' + META.app + ' head=' + String(META.head).slice(0, 9) + ' tables=' + counts.tables + ' windows=' + counts.windows + ' tabs=' + counts.tabs + ' fields=' + counts.fields + ' rows=' + rows + ' grid_fields=' + (counts.gridFields || 0) + ' window_access=' + (counts.windowAccess || 0));
  return counts;
}
export async function deactivate(ctx) { const r = engine().rollbackModel(ctx.db, MODEL); console.log('§CODE_DICT_BUNDLE rolled back'); return r; }
`;
  fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, src);
  return { tables: model.tables.length, rows: Object.values(data).reduce((n, a) => n + a.length, 0), bytes: Buffer.byteLength(src) };
}

// ── the writers contract (PART G, G3): extract first, then freeze ──────────────────────────────────────────────────
/** table -> sorted writer files (mode W or DDL, by the tokenizer); run-time table names are returned apart, never judged. */
function writersOf(res, app) {
  const by = new Map(), dynamic = [];
  for (const a of res.access) {
    if (app && a.file.split('/')[0] !== app) continue;
    if (a.mode === 'R' || a.table === '(none)') continue;
    if (a.certainty === 'DYNAMIC') { dynamic.push(a.file + ':' + a.line + ' ' + a.table); continue; }
    if (!by.has(a.table)) by.set(a.table, new Set()); by.get(a.table).add(a.file);
  }
  return { writers: new Map([...by].sort((x, y) => x[0] < y[0] ? -1 : 1).map(([t, f]) => [t, [...f].sort()])), dynamic: [...new Set(dynamic)].sort() };
}
const questionOf = table => 'writes ' + table;
function readQuestions(root, app) {
  const f = path.join(root, app, 'questions.json');
  if (!fs.existsSync(f)) return { file: f, doc: { app, schema: 1, questions: [] }, exists: false };
  return { file: f, doc: JSON.parse(fs.readFileSync(f, 'utf8')), exists: true };
}
/** The declared writers: table -> owners[] (only the "writes <table>" questions; the file may hold other questions later, Part D). */
function declaredWriters(doc) {
  const m = new Map();
  for (const q of doc.questions || []) { const r = /^writes (\S+)$/.exec(String(q.question || '')); if (r) m.set(r[1], (q.owners || []).slice()); }
  return m;
}
/** Put a file on a table's "writes <table>" line (the line is made when missing; owners stay sorted). The ONE edit --declare, `code-facts new writer`
 *  (JASAD E1) and the I2 quick fix (`code-facts advise --fix`) make. -> { line, isNew, added } */
function addOwner(doc, table, file) {
  const qs = doc.questions || (doc.questions = []); let line = qs.find(x => x.question === questionOf(table)), isNew = false, added = false;
  if (!line) { line = { question: questionOf(table), owners: [] }; qs.push(line); isNew = true; }
  if (!line.owners.includes(file)) { line.owners.push(file); added = true; }
  line.owners.sort();
  return { line, isNew, added };
}
/** The writers contract's judgement of one extraction against one declaration (W-TABLE-CONTRACT; JASAD I2's `undeclared-writer` calls the SAME function).
 *  -> { pairs: [{table, file, declared}], newTables, stale, dynamic, tables } */
function judgeWriters(res, declared, app) {
  const { writers, dynamic } = writersOf(res, app), pairs = [], newTables = [], stale = [];
  for (const [t, files] of writers) {
    const own = declared.get(t);
    if (!own) newTables.push(t);
    for (const f of files) pairs.push({ table: t, file: f, declared: !!own && own.includes(f) });
  }
  for (const [t, own] of declared) for (const f of own) if (!(writers.get(t) || []).includes(f)) stale.push(t + ' <- ' + f);
  return { pairs, newTables, stale, dynamic, tables: writers.size, facts: CA.judge(res, app) };   // T1: the second question kind, "answers <fact>"
}
/** The writers contract of a build, app by app, as lines (JASAD CI-NEXT item 5): the ratchet reads the number from the build it already makes, and
 *  `code-facts review` from the rows it already holds. W-TABLE-CONTRACT stays the gate with its red controls. An app with no questions.json: no line. */
function contractLines(root, access, apps) {
  const out = [];
  for (const app of apps || APPS) {
    const q = readQuestions(root, app); if (!q.exists) continue;
    const j = judgeWriters({ access }, declaredWriters(q.doc), app), bad = j.pairs.filter(p => !p.declared);
    for (const p of bad) out.push('  UNDECLARED writer: ' + p.file + ' writes ' + p.table + '.');
    out.push('§CODE_DICT_CONTRACT app=' + app + ' writers=' + j.pairs.length + ' undeclared=' + bad.length + ' new_tables=' + j.newTables.length);
  }
  return out;
}
/** The ONE way <app>/questions.json is written (one question per line, sorted): --declare and `code-facts new writer` (JASAD E1). */
function questionsText(doc, app) {
  doc.questions.sort((a, b) => a.question < b.question ? -1 : a.question > b.question ? 1 : 0);
  const head = { app: doc.app || app, schema: doc.schema || 1, note: doc.note || 'Who answers what in this app (CODE_ARCHITECTURE_DESIGN.md PART D / PART G, G3). "writes <table>": the files allowed to write that table. A writer not listed here fails scripts/tests/witness_table_contract.js. "takes <file>": a file of another app this one loads; a new one fails scripts/tests/witness_cross_app.js, and common/ is its better home. Add a line by hand, or: node scripts/gen_code_dict.js --declare (adds, never removes).' };
  const text = '{\n' + Object.entries(head).map(([k, v]) => ' ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + ',\n "questions": [\n' + doc.questions.map(q => '  ' + JSON.stringify(q)).join(',\n') + '\n ]\n}\n';
  return text;
}
/** --declare: ADD what the map holds and the file does not; never remove a line or an owner (a person removes). One question per line. */
function declare(res, app) {
  app = app || res.app;
  const { file, doc } = readQuestions(res.root, app), have = declaredWriters(doc), { writers } = writersOf(res, app); let addedQ = 0, addedO = 0;
  for (const [t, files] of writers) for (const f of files) { const a = addOwner(doc, t, f); if (a.isNew) addedQ++; if (a.added) addedO++; }
  const text = questionsText(doc, app);
  fs.writeFileSync(file, text);
  return { file, questions: doc.questions.length, addedQ, addedO, had: have.size };
}

/** --declare for the files one app takes from another (§SOC S1): ADD the line of each one that is not declared; never remove. An app folder with no questions.json yet gets one. */
function declareTakes(root, judged, apps) {
  const out = [];
  for (const app of apps || CROSS.FOLDERS) { const mine = judged.pairs.filter(p => p.app === app && !p.declared); if (!mine.length) continue;
    const { file, doc } = readQuestions(root, app); mine.forEach(p => CROSS.declareTake(doc, p.file)); fs.writeFileSync(file, questionsText(doc, app)); out.push({ app, file, added: mine.map(p => p.file) }); }
  return out;
}

function stateLine(res) { const t = res.stateStats || {}; return `§CODE_DICT_STATE app=${res.app} fields=${t.fields} field_sites=${t.field_sites} tags=${t.tags} tag_sites=${t.tag_sites} globals=${t.globals} global_uses=${t.global_uses}`; }
function outlineLine(res) { const t = res.outlineStats || {}; return `§CODE_DICT_OUTLINE app=${res.app} functions=${t.functions} outlined=${t.outlined} empty=${t.empty} steps=${t.steps} touches=${t.touches} placed=${t.touches - t.own_line - t.unplaced} own_line=${t.own_line} unplaced=${t.unplaced} untouched_outlined=${t.untouched_outlined}`; }
function callsLine(res) { const t = res.callStats || {}; return `§CODE_DICT_CALLS app=${res.app} calls=${t.calls} resolved=${t.resolved} rows=${t.rows} (same_file=${t.same_file} module=${t.module} shared_object=${t.shared} this=${t.this_} global_function=${t.global_fn}; ambiguous=${t.ambiguous}) not_followed=${t.calls - t.resolved} (a_local_or_parameter=${t.un_local} method_on_an_object=${t.un_method} built_in_or_unknown_name=${t.un_unknown} computed_or_chained=${t.un_other} no_function_of_that_name=${t.un_no_target} more_than_4_candidates=${t.un_too_many})`; }
function dataLine(res) { const d = res.dataNames || [], by = r => d.filter(x => x.role === r).length; return `§CODE_DICT_DATANAME app=${res.app} rows=${d.length} names=${new Set(d.map(x => x.name)).size} psets=${new Set(d.filter(x => x.kind === 'pset').map(x => x.name)).size} props=${new Set(d.filter(x => x.kind === 'prop').map(x => x.name)).size} write=${by('WRITE')} read=${by('READ')} keep=${by('KEEP')} drop=${by('DROP')} test=${by('TEST')} gates=${d.filter(x => x.gate).length} exact=${d.filter(x => x.cert === 'EXACT').length} partial=${d.filter(x => x.cert === 'PARTIAL').length} ms=${Math.round(res.dataMs || 0)}`; }
function witnessLine(res) { const t = res.witnessStats || {}; return `§CODE_DICT_WITNESS app=${res.app} witnesses=${t.witnesses} with_proves=${t.with_proves} proves_lines=${t.proves_lines} proofs=${t.proofs} proves=${t.proves} names=${t.names} bad_path=${t.bad_path}`; }
function statLine(res) {
  const s = res.stats, tablesN = res.tables.length;
  return `§CODE_DICT app=${res.app} files=${s.files} parse_errors=${s.parse_errors} literals=${s.literals} statements=${s.statements} static=${s.static} judged_by_sqlite=${s.static} same_as_sqlite=${s.exact + s.partial}/${s.static} (exact=${s.exact} partial=${s.partial})` +
    ` diff=${s.diff} dynamic=${s.dynamic} unknown=${s.unknown} (${Object.entries(s.unknown_by).map(([k, v]) => k + '=' + v).join(' ') || '-'}) control=${s.control} not_sql=${s.not_sql} app_functions=${s.app_functions} tables=${tablesN} functions=${res.functions.length} access_rows=${res.access.length} handles=${new Set(res.access.map(a => a.handle).filter(Boolean)).size} hand_row_saves=${res.access.filter(isHandRowSave).length}`;   // handles: distinct DbHandle names (JASAD C2: a new name is a new shape); hand_row_saves: JASAD G2b, viewer + modeller
}

module.exports = { contractLines, crossLines: root => CROSS.lines(CROSS.judge(root)), declareTakes, START, SHEET, questionsText, build, buildAll, proofRows, witnessLine, APPS, appSurface, stateLine, outlineLine, callsLine, dataLine, outlineOf, placeTouches, fnName, listFiles, manifests, isRowSave, isHandRowSave, writeDb, writeBundle, bundleParts, tablesOf, writersOf, readQuestions, declaredWriters, declare, questionOf, addOwner, judgeWriters, tokenize, scrub, splitStatements, statLine, defaultRefs, MARK };

if (require.main === module) (async () => {
  const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const asked = (arg('--app') || APPS.join(',')).split(',').filter(Boolean), apps = asked.filter(a => APPS.includes(a)), root = arg('--root') || paths.ootb();
  const sayTakes = judged => { for (const d of declareTakes(root, judged, arg('--app') ? asked : null)) console.log(`§CODE_DICT_DECLARE_TAKES file=${d.file} added=${d.added.length} (${d.added.join(', ')}): common/ is the better home`); };
  if (!apps.length) {   // capex/, nl/, pdf/, sql/: app folders the dictionary does not read; the files they take from another app are all there is to say of them
    const j = CROSS.judge(root); CROSS.lines(j).forEach(l => console.log(l)); if (process.argv.includes('--declare')) sayTakes(j); return; }
  // JASAD B1 / B1b: the file the add-on and `code-facts q` read for THIS tree (lib/code_dict.js dictFile(root): $CODE_FACTS_DICT, else the checkout's own file), or --out.
  const CD = require(path.join(__dirname, '..', 'devtools', 'vscode', 'code-facts', 'lib', 'code_dict.js'));
  const own = !arg('--out') && !process.env.CODE_FACTS_DICT, out = path.resolve(arg('--out') || CD.dictFile(root));
  const res = await buildAll({ root, apps, log: l => console.log(l) });
  if (res.parts) for (const p of res.parts) { console.log(statLine(p)); console.log(stateLine(p)); console.log(outlineLine(p)); console.log(callsLine(p)); console.log(dataLine(p)); console.log(PORTS.line(p)); }
  if (res.appFunctions.length) console.log('§CODE_DICT_APP_FUNCTIONS stand-ins used to prepare (never run): ' + res.appFunctions.join(', '));
  for (const p of res.parseErrors) console.log('§CODE_DICT_PARSE_ERROR ' + p);
  for (const d of res.diffs) console.log('§CODE_DICT_DIFF ' + d);
  for (const a of res.access) if (a.certainty === 'UNKNOWN' || a.certainty === 'DYNAMIC') console.log(`§CODE_DICT_${a.certainty} ${a.file}:${a.line} ${a.mode} ${a.table} why=${a.why || '-'}${a.detail ? ' (' + a.detail + ')' : ''} :: ${a.sql.slice(0, 150)}`);
  await writeDb(res, out);
  if (own) { CD.record(out, root); for (const g of CD.sweep(root)) console.log(`§CODE_DICT_HOME_SWEEP removed=${g.dir} tree=${g.root} (gone)`); }
  console.log(statLine(res)); console.log(stateLine(res)); console.log(outlineLine(res)); console.log(callsLine(res)); console.log(dataLine(res)); console.log(PORTS.line(res)); console.log(witnessLine(res));
  if (res.engine) console.log(EngineLit.line(res.engine));
  for (const l of contractLines(res.root, res.access, res.apps || [res.app])) console.log(l);
  console.log(SAYS.line(res)); for (const l of CONCEPTS.lines(res.concepts)) console.log(l);
  console.log(CA.line(res, res.app)); for (const b of res.badAnswers || []) console.log(`§CODE_DICT_ANSWERS_BAD ${b.file}:${b.line} ${b.why}`);
  if (res.unproven) console.log(UN.unprovenLine(res.app, res.unproven));
  for (const b of res.badProofs || []) console.log(`§CODE_DICT_WITNESS_BAD witness=${b.witness} names=${b.file} (no such file)`);
  for (const u of (res.unplaced || []).slice(0, 40)) console.log('§CODE_DICT_OUTLINE_UNPLACED ' + u);
  console.log(`§CODE_DICT_OUT file=${out} bytes=${fs.statSync(out).size}`);
  for (const l of CROSS.lines(res.crossApp)) console.log(l);
  if (process.argv.includes('--declare')) for (const a of res.apps) { const d = declare(res, a); console.log(`§CODE_DICT_DECLARE file=${d.file} questions=${d.questions} added_questions=${d.addedQ} added_owners=${d.addedO} had=${d.had}`); }
  if (process.argv.includes('--declare')) sayTakes(res.crossApp);
  if (process.argv.includes('--bundle')) {
    const b = arg('--bundle'), file = b && !/^--/.test(b) ? path.resolve(b) : path.join(root, 'devtools', 'code-facts', 'code_dictionary.bundle.mjs'), w = writeBundle(res, file);
    console.log(`§CODE_DICT_BUNDLE_OUT file=${file} tables=${w.tables} rows=${w.rows} bytes=${w.bytes} · install: Plugins pill > Install > http://localhost:<port>/devtools/code-facts/code_dictionary.bundle.mjs`);
  }
})().catch(e => { console.error(e); process.exit(1); });
