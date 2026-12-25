// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter V, V2 ("The AD in the editor"). Witness: devtools/code-facts/tests/witness_ad_editor.js
//   (W-AD-EDITOR). Read the log after every run: the §AD_EDITOR_W line carries the evidence, the exit code does not.
// ISSUE: the Application Dictionary answered in the terminal (`code-facts ad`, V1); a developer typing or reading a SQL string in the editor saw nothing of it.
// WHAT:  spot(text, offset, holds) = the SQL place under the cursor, found by the PARSER (espree: the string literal and its '+' pieces) and a small SQL
//        lexer (scopes, aliases). A column is tied to ONE table by the statement's own words or nothing is offered ("which table? a, b").
//        complete / hover / columnsText turn the dictionary's answer into what the editor shows. The answer comes from a PROVIDER, never from a second reader:
//        inProcess(D) = devtools/code-facts/ad_ref.js (the verb) · child(root, ad) = `code-facts ad <Table>[.<Column>] --json` in a child process, kept per
//        (table, column) for the session (the add-on: the kernel cannot start inside it). No `vscode` here, no SELECT on the dictionary here.
'use strict';
const path = require('path'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..');
let _espree = null; const espree = () => _espree || (_espree = require(require(path.join(TOOL, 'witness_kit', 'paths.js')).nodeModule('espree')));
const START = () => require(path.join(TOOL, 'scripts', 'gen_code_dict.js')).START;
const DYN = '\u0001';   // a piece of the statement that is built while the program runs
const NOT_IN_AD = 'not in the AD (a BIM or a tool table)';

// ── the JavaScript side: which string, and the whole statement it is a piece of ───────────────────────────────────────────────────────────────────
let parsed = { text: null, ast: null };
function parse(text) {
  if (parsed.text === text) return parsed.ast;
  let ast = null; for (const sourceType of ['script', 'module']) { try { ast = espree().parse(text, { range: true, ecmaVersion: 'latest', sourceType }); break; } catch (e) { /* the next */ } }
  parsed = { text, ast }; return ast;
}
/** The chain of nodes that holds the offset, outermost first. */
function chainAt(ast, offset) {
  const chain = []; let node = ast;
  while (node) {
    chain.push(node); let next = null;
    for (const k of Object.keys(node)) { if (k === 'range' || k === 'parent') continue; const v = node[k];
      for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string' && c.range && c.range[0] <= offset && offset <= c.range[1]) { next = c; break; }
      if (next) break; }
    node = next;
  }
  return chain;
}
const isText = n => (n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral';
/** The statement's text with the cursor's place in it: { sql, at } or null when the cursor is in no string. */
function statementAt(text, offset) {
  const ast = parse(text); if (!ast) return null;   // a file that does not parse: nothing (never a guess)
  const chain = chainAt(ast, offset);
  let i = chain.length - 1; while (i >= 0 && !(isText(chain[i]) && chain[i].range[0] < offset && offset < chain[i].range[1]) && chain[i].type !== 'TemplateElement') i--;
  if (i >= 0 && chain[i].type === 'TemplateElement') i--;
  if (i < 0 || !isText(chain[i])) return null;
  let top = i; while (top > 0 && chain[top - 1].type === 'BinaryExpression' && chain[top - 1].operator === '+') top--;
  let sql = '', at = -1;
  const piece = (from, to) => {   // the source text [from, to) of a string's content, escapes undone; marks where the cursor falls
    for (let k = from; k < to; k++) { if (k === offset) at = sql.length; let c = text[k];
      if (c === '\\' && k + 1 < to) { c = text[++k]; c = c === 'n' || c === 't' || c === 'r' ? ' ' : c === '\n' ? '' : c; }
      sql += c; }
    if (offset === to) at = sql.length;
  };
  (function leaves(n) {
    if (n.type === 'BinaryExpression' && n.operator === '+') { leaves(n.left); leaves(n.right); }
    else if (n.type === 'Literal' && typeof n.value === 'string') piece(n.range[0] + 1, n.range[1] - 1);
    else if (n.type === 'TemplateLiteral') n.quasis.forEach((q, k) => { let a = q.range[0], b = q.range[1];   // espree: a quasi's range holds its delimiters
      if (text[a] === '`' || text[a] === '}') a++; if (text[b - 1] === '`') b--; else if (text.slice(b - 2, b) === '${') b -= 2;
      piece(a, b); if (k < n.expressions.length) sql += DYN; });
    else sql += DYN;
  })(chain[top]);
  return at < 0 ? null : { sql, at };
}

// ── the SQL side: words, scopes, the tables each scope names ─────────────────────────────────────────────────────────────────────────────────────
const LEX = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*(?:'|$)|"[^"]*"|`[^`]*`|\[[^\]]*\]|[A-Za-z_][A-Za-z0-9_]*|\u0001|\d[\w.]*|<>|!=|<=|>=|==|\|\||[^\s]/g;
function lex(sql) {
  const out = []; let m; LEX.lastIndex = 0;
  while ((m = LEX.exec(sql))) { const v = m[0], c = v[0], s = m.index, e = s + v.length;
    if (v.startsWith('--') || v.startsWith('/*')) continue;
    if (c === "'") out.push({ t: 'str', v: v.slice(1, v.length > 1 && v.endsWith("'") ? -1 : undefined), s, e, open: !(v.length > 1 && v.endsWith("'")) });
    else if (c === '"' || c === '`' || c === '[') out.push({ t: 'word', v: v.slice(1, -1), s, e, quoted: true });
    else if (/[A-Za-z_]/.test(c)) out.push({ t: 'word', v, s, e });
    else out.push({ t: c === DYN ? 'dyn' : 'punct', v, s, e });
  }
  return out;
}
const KW = new Set(('select from where and or not null is in like between exists case when then else end as on join left right inner outer cross natural full group by order having limit offset ' +
  'union all except intersect distinct insert into values update set delete create table drop alter index view trigger if replace ignore abort rollback fail asc desc with recursive using ' +
  'collate nocase escape glob regexp match cast integer text real blob numeric primary key unique default check references foreign constraint add column rename to do nothing conflict returning ' +
  'true false current_date current_time current_timestamp indexed over partition window filter temp temporary autoincrement materialized excluded').split(' '));
const up = t => t && t.t === 'word' && !t.quoted ? t.v.toUpperCase() : (t ? t.v : '');
/** Gives every token its scope (a SELECT's own, a subquery's inside it, each arm of a UNION) and each scope the tables it names. */
function scopes(tk) {
  const mk = parent => ({ parent, tables: [], insert: false });
  let cur = mk(null); const stack = [];
  tk.forEach((t, i) => {
    const w = up(t);
    if (t.v === '(') { t.scope = cur; const n = up(tk[i + 1]); stack.push(cur); if (n === 'SELECT' || n === 'WITH') cur = mk(cur); return; }
    if (t.v === ')') { cur = stack.pop() || cur; t.scope = cur; return; }
    if (t.v === ';') { cur = mk(null); stack.length = 0; }
    else if (w === 'UNION' || w === 'EXCEPT' || w === 'INTERSECT') cur = mk(cur.parent);
    else if (w === 'SELECT' && cur.insert) cur = mk(cur.parent);   // INSERT INTO t (cols) SELECT … : the columns are t's, the SELECT has its own tables
    t.scope = cur; if (w === 'INSERT' || w === 'REPLACE') cur.insert = true;
  });
  const ctes = new Set();
  if (tk[0] && up(tk[0]) === 'WITH') tk.forEach((t, i) => { if (up(t) === 'AS' && up(tk[i + 1]) === '(') { let j = i - 1;
    if (tk[j] && tk[j].v === ')') { while (j > 0 && tk[j].v !== '(') j--; j--; } if (tk[j] && tk[j].t === 'word') { ctes.add(tk[j].v.toLowerCase()); tk[j].role = 'alias'; } } });
  const isName = t => t && (t.t === 'dyn' || (t.t === 'word' && (t.quoted || !KW.has(t.v.toLowerCase()))));
  const close = i => { let d = 0; for (; i < tk.length; i++) { if (tk[i].v === '(') d++; else if (tk[i].v === ')' && --d === 0) return i; } return tk.length; };
  tk.forEach((t, i) => {
    const w = up(t); if (w !== 'FROM' && w !== 'JOIN' && w !== 'INTO' && w !== 'UPDATE' && w !== 'TABLE') return;
    let j = i + 1; if (w === 'UPDATE' && up(tk[j]) === 'OR') j += 2;
    for (;;) {
      let table = null, name = null;
      if (tk[j] && tk[j].v === '(') j = close(j) + 1;   // a derived table: its alias holds no column we know
      else {
        if (!isName(tk[j])) return;
        if (tk[j + 1] && tk[j + 1].v === '.' && isName(tk[j + 2])) j += 2;
        const n = tk[j]; j++;
        if ((w === 'FROM' || w === 'JOIN') && tk[j] && tk[j].v === '(') j = close(j) + 1;   // json_each(…): a function
        else if (n.t === 'word') { name = n.v.toLowerCase(); if (!ctes.has(name)) { table = name; n.role = 'table'; } }
      }
      if (up(tk[j]) === 'AS') j++;
      let alias = null; if (tk[j] && tk[j].t === 'word' && isName(tk[j])) { alias = tk[j].v.toLowerCase(); tk[j].role = 'alias'; j++; }
      t.scope.tables.push({ table, alias, name });
      if (w !== 'FROM' || !tk[j] || tk[j].v !== ',') return;
      j++;
    }
  });
}
const tablesAt = scope => { for (let s = scope; s; s = s.parent) if (s.tables.length) return { s, tables: s.tables }; return { s: null, tables: [] }; };
const byQualifier = (scope, q) => { for (let s = scope; s; s = s.parent) { const e = s.tables.find(x => x.alias === q) || s.tables.find(x => x.name === q || x.table === q); if (e) return e; } return null; };
const untied = (column, tables) => ({ kind: 'untied', column, table: null, tables, why: 'which table? ' + tables.join(', ') });
const label = e => e.table || e.alias || e.name || '(built while the program runs)';
/** The ONE table an unqualified column belongs to. holds(table) -> Set of lower-case column names, or null when not known. */
function tie(column, scope, holds) {
  const col = column.toLowerCase(); let inner = null;
  for (let s = scope; s; s = s.parent) {
    if (!s.tables.length) continue; if (!inner) inner = s.tables;
    const h = s.tables.map(e => ({ e, set: e.table ? holds(e.table) : null })), has = h.filter(x => x.set && x.set.has(col)), unknown = h.filter(x => !x.set);
    const names = [...new Set(s.tables.map(label))];
    if (s.tables.length === 1 && (has.length || unknown.length)) break;   // one table: it is that one (unknown columns: the dictionary decides)
    if (has.length && (new Set(has.map(x => x.e.table)).size > 1 || unknown.length)) return untied(column, names);
    if (has.length) return { column, table: has[0].e.table };
    if (unknown.length) return untied(column, names);
  }
  if (!inner) return null;
  if (inner.length > 1) return untied(column, [...new Set(inner.map(label))]);
  return inner[0].table ? { column, table: inner[0].table } : untied(column, [label(inner[0])]);
}
const COLUMN_AFTER = new Set(['SELECT', 'DISTINCT', 'WHERE', 'AND', 'OR', 'NOT', 'SET', 'ON', 'BY', 'HAVING', 'WHEN', 'THEN', 'ELSE', ',', '(']);
/**
 * The SQL place at the offset, or null.
 * @returns {null|{kind:'table', table}|{kind:'column'|'untied', column, table, partial?, why?}|{kind:'value', column, table, partial, why?}}
 *   mode 'at' (hover, F12): the word under the cursor · mode 'type' (completion): what is being typed before it.
 */
function spot(text, offset, holds, mode) {
  const st = statementAt(text, offset); if (!st) return null;
  const sql = st.sql, at = st.at;
  if (!START().test(sql) || !/^\s*[A-Z]+\b/.test(sql)) return null;   // SQL as complete.js judges it (I1)
  const tk = lex(sql); scopes(tk);
  const ref = i => {   // the column reference that ENDS at token i: { column, table } | untied | null
    const t = tk[i]; if (!t || t.t !== 'word' || t.role || (!t.quoted && KW.has(t.v.toLowerCase()))) return null;
    if (tk[i + 1] && (tk[i + 1].v === '.' || tk[i + 1].v === '(')) return null;   // a qualifier, or a function
    if (up(tk[i - 1]) === 'AS') return null;
    if (tk[i - 1] && tk[i - 1].v === '.' && tk[i - 2]) { const e = byQualifier(t.scope, tk[i - 2].v.toLowerCase()); if (!e) return null; return e.table ? { column: t.v, table: e.table } : untied(t.v, [label(e)]); }
    return tie(t.v, t.scope, holds);
  };
  const lit = tk.findIndex(t => t.t === 'str' && t.s < at && (at < t.e || (t.open && at <= t.e)));
  if (lit >= 0) {   // inside a value: <column> = '…
    const op = tk[lit - 1], r = op && /^(=|==|<>|!=)$/.test(op.v) ? ref(lit - 2) : null; if (!r) return null;
    return { kind: 'value', column: r.column, table: r.table, why: r.why, partial: sql.slice(tk[lit].s + 1, at) };
  }
  if (mode !== 'type') {
    const i = tk.findIndex(t => t.t === 'word' && t.s <= at && at <= t.e); if (i < 0) return null;
    if (tk[i].role === 'table') return { kind: 'table', table: tk[i].v.toLowerCase() };
    const r = ref(i); return r ? Object.assign({ kind: 'column' }, r) : null;
  }
  let i = -1; while (i + 1 < tk.length && tk[i + 1].s < at) i++;   // the last token that starts before the cursor
  if (i < 0) return null;
  let partial = '';
  if (tk[i].t === 'word' && at <= tk[i].e && !(KW.has(tk[i].v.toLowerCase()) && at === tk[i].e && sql[at] === ' ')) { partial = sql.slice(tk[i].s, at); i--; }
  const prev = tk[i], scope = (tk[i + 1] && tk[i + 1].scope) || (prev && prev.scope); if (!prev) return null;
  if (prev.v === '.' && tk[i - 1]) { const e = byQualifier(prev.scope, tk[i - 1].v.toLowerCase()); if (!e) return null; return e.table ? { kind: 'column', column: '', table: e.table, partial } : Object.assign(untied('', [label(e)]), { partial }); }
  if (!COLUMN_AFTER.has(up(prev))) return null;
  if (prev.v === '(' && up(tk[i - 1]) === 'VALUES') return null;
  const { tables } = tablesAt(scope); if (!tables.length) return null;
  if (tables.length === 1 && tables[0].table) return { kind: 'column', column: '', table: tables[0].table, partial };
  return Object.assign(untied('', [...new Set(tables.map(label))]), { partial });
}

// ── the providers: the one reader, asked ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** In this process (the verb): D = ad_ref.open()'s answer. */
function inProcess(D) {
  const R = require(path.join(__dirname, 'ad_ref.js')), none = { none: true };
  return {
    table: async t => { if (!D.ok) return { error: D.why }; const columns = R.columns(D, t); return columns.length ? { columns, windows: R.windowsOf(D, t) } : none; },
    column: async (t, c) => { if (!D.ok) return { error: D.why }; const rows = R.column(D, t, c); return rows.length ? { rows } : none; }
  };
}
/** In a child process (the add-on): `code-facts ad … --json`. One ask per (table, column); an answer is kept for the session, a failure is not. At most
 *  two children at once (each starts a kernel; the latest hover goes first), each killed after TIMEOUT. table() / column() wait for the answer (completion,
 *  F12); peekTable() / peekColumn() never do (hover): the kept answer, else undefined with the ask started behind it; a failure is handed over once.
 *  CODE_FACTS_AD_VERB / CODE_FACTS_AD_TIMEOUT_MS: the witness's planted child that never answers. */
const TIMEOUT = 60000;   // a kernel start measured 7.4 to 8.4 s on a loaded machine (1.6 s on a quiet one): seven times that
function child(root, ad) {
  const kept = new Map(), got = new Map(), failed = new Map(), queue = [], live = new Set(), stats = { asked: 0, ran: 0, running: new Set() };
  const verb = process.env.CODE_FACTS_AD_VERB || path.join(root, 'devtools', 'code-facts', 'code-facts.js'), limit = Number(process.env.CODE_FACTS_AD_TIMEOUT_MS) || TIMEOUT;
  const next = () => { while (live.size < 2 && queue.length) queue.pop().go(); };
  const run = (arg, shape, done) => {
    stats.ran++;
    const args = [verb, 'ad', arg, '--json', '--root', root].concat(ad ? ['--ad', ad] : []);
    const ch = cp.spawn(process.execPath, args, { cwd: root, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }) }); let out = '', err = '', late = false;
    live.add(ch); stats.running.add(ch.pid);
    const timer = setTimeout(() => { late = true; ch.kill('SIGKILL'); }, limit);
    let over = false; const end = v => { if (over) return; over = true; clearTimeout(timer); live.delete(ch); stats.running.delete(ch.pid); done(v); next(); };
    ch.stdout.on('data', d => { out += d; }); ch.stderr.on('data', d => { err += d; });
    ch.on('error', e => end({ error: 'could not start node: ' + e.message }));
    ch.on('close', code => {
      if (late) return end({ error: 'the business dictionary did not answer in ' + limit / 1000 + ' s' });
      if (/the dictionary has no (column|table) /.test(err)) return end({ none: true });
      if (code !== 0) return end({ error: String(err).trim().split('\n').pop().replace(/^code-facts ad: /, '') || 'exit ' + code });
      try { end(shape(JSON.parse(out))); } catch (e) { end({ error: 'not JSON: ' + e.message }); } });
  };
  const ask = (arg, shape) => {
    stats.asked++; const k = arg.toLowerCase(); let p = kept.get(k); if (p) return p;
    failed.delete(k); p = new Promise(res => { const done = v => { if (v.error) { kept.delete(k); failed.set(k, v); } else got.set(k, v); res(v); };
      queue.push({ go: () => run(arg, shape, done), drop: () => done({ error: 'asked no more: the dictionary setting changed or the window closed' }) }); });
    kept.set(k, p); next(); return p;
  };
  const peek = (arg, shape) => { const k = arg.toLowerCase(), v = got.get(k) || failed.get(k); if (v) { failed.delete(k); return v; } ask(arg, shape); return undefined; };
  const asT = j => j, asC = rows => ({ rows });
  return { stats, table: t => ask(t, asT), column: (t, c) => ask(t + '.' + c, asC), peekTable: t => peek(t, asT), peekColumn: (t, c) => peek(t + '.' + c, asC),
    dispose: () => { queue.splice(0).forEach(q => q.drop()); live.forEach(c => c.kill('SIGKILL')); } };
}

// ── what the editor shows ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * The rows of a SQL column / value place.
 * @param sp a spot() of kind column | value with a table · physical = the column names the reference databases hold for it (or [])
 * @returns {Promise<{rows:Array<{Label,Kind,Detail,Insert,From}>, why:string}>}
 */
async function complete(sp, provider, physical) {
  const starts = s => String(s).toLowerCase().startsWith(String(sp.partial || '').toLowerCase());
  const phys = (physical || []).filter(starts);
  const plain = why => phys.map(c => ({ Label: c, Kind: 'column', Detail: 'a column of ' + sp.table + (why ? ' · ' + why : ''), Insert: c, From: 'CF_Table.Columns' }));
  if (sp.kind === 'value') {
    const a = await provider.column(sp.table, sp.column);
    if (a.error) return { rows: [], why: 'the Application Dictionary did not answer: ' + a.error };
    if (a.none) return { rows: [], why: sp.table + '.' + sp.column + ' is ' + NOT_IN_AD };
    const t = titleOf(a.rows), rows = a.rows.filter(r => r.Kind === 'value').filter(r => starts(r.Name))
      .map(r => ({ Label: r.Name + ' — ' + r.Note, Kind: 'value', Detail: 'a value of ' + t, Insert: r.Name, From: 'AD_Ref_List' }));
    return { rows, why: rows.length ? '' : a.rows.some(r => r.Kind === 'value') ? 'no value of ' + t + ' starts so' : t + ' is not a list' };
  }
  const a = await provider.table(sp.table);
  if (a.error) return { rows: plain(''), why: 'the Application Dictionary did not answer: ' + a.error };
  if (a.none) return { rows: plain(NOT_IN_AD), why: phys.length ? '' : sp.table + ' is ' + NOT_IN_AD };
  const ad = new Map(a.columns.map(c => [c.Column.toLowerCase(), c]));
  const names = phys.concat(a.columns.map(c => c.Column).filter(c => starts(c) && !phys.some(p => p.toLowerCase() === c.toLowerCase())));
  const rows = names.map(n => { const c = ad.get(n.toLowerCase());
    return c ? { Label: c.Column, Kind: 'column', Detail: c.Name + ' · ' + c.Reference, Insert: c.Column, From: 'AD_Column' }
      : { Label: n, Kind: 'column', Detail: 'a column of ' + sp.table + ' · ' + NOT_IN_AD, Insert: n, From: 'CF_Table.Columns' }; });
  return { rows, why: rows.length ? '' : 'no column of ' + sp.table + ' starts so' };
}
const titleOf = rows => (rows[0] && rows[0].Name) || '';
/** The hover of a column (markdown) from the rows of `@column`. link(file, line) makes a link. */
function columnHover(rows, link) {
  const of = k => rows.filter(r => r.Step === 'field' && r.Kind === k), dict = of('dictionary')[0], name = of('name')[0];
  const out = ['**' + titleOf(rows) + '** · Application Dictionary', '', (name ? '**' + name.Name + '** · ' : '') + (dict ? dict.Note : '')];
  if (name && name.Note) out.push('', name.Note);
  const values = of('value'); if (values.length) out.push('', values.map(v => '`' + v.Name + '` ' + v.Note).join(' · '));
  of('points at').forEach(t => out.push('', 'points at **' + t.Name + '** (F12 lists its columns)'));
  const shown = of('shown on'); if (shown.length) out.push('', 'shown on: ' + shown.slice(0, 8).map(w => w.Name + (w.Note ? ' (' + w.Note + ')' : '')).join(' · ') + (shown.length > 8 ? ' · and ' + (shown.length - 8) + ' more' : ''));
  const layers = rows.filter(r => r.Step !== 'field');
  out.push('', layers.length ? 'the code on it, in the order it fires:' : 'no code is registered on it');
  layers.forEach(l => { const m = /^(.*):(\d+)$/.exec(l.At || '');
    out.push('- ' + l.Step + ' · ' + l.Kind + ' `' + l.Name + '`' + (l.Owner ? ' (' + l.Owner + ')' : '') + (m ? ' · [' + l.At + '](' + link(m[1], Number(m[2])) + ')' : '') + (l.Legacy ? ' · ← ' + l.Legacy : '') + (l.Note ? ' · ' + l.Note : '')); });
  return out.join('\n');
}
/** The one line a table's hover gains: where a user meets it (`@windows-of`). */
function windowsLine(a) {
  if (a.error) return 'Application Dictionary: no answer (' + a.error + ')';
  if (a.none) return 'Application Dictionary: ' + NOT_IN_AD;
  const w = [...new Set(a.windows.map(x => x.Window + ' > ' + x.Tab))];
  return 'Windows (Application Dictionary): ' + (w.length ? w.slice(0, 8).join(' · ') + (w.length > 8 ? ' · and ' + (w.length - 8) + ' more' : '') : 'on no window');
}
const ASKING = 'asking the business dictionary…';
/** The dictionary's part of a hover, at once: never waits (the provider's peek). null = nothing to say (yet).
 *  holds as in spot(); shown = the hover already has its own text (a table's Code Dictionary text): no "asking" line under it. */
function hover(sp, provider, link, holds, shown) {
  if (sp.kind === 'untied') return sp.why;
  if (sp.kind === 'table') { const a = provider.peekTable(sp.table); return a ? windowsLine(a) : shown ? null : ASKING; }
  if (sp.kind !== 'column') return null;
  const a = provider.peekColumn(sp.table, sp.column);
  if (!a) return ASKING;
  if (a.rows) return columnHover(a.rows, link);
  if (a.error) return 'Application Dictionary: no answer (' + a.error + ')';
  const set = holds(sp.table);   // said only of a real column: a word the table does not hold is an alias or a piece of SQL, not a column
  return set && !set.has(sp.column.toLowerCase()) ? null : '`' + sp.table + '.' + sp.column + '` is ' + NOT_IN_AD;
}
/** F12's page: the rows of `@columns <table>` as text, one column a line. */
function columnsText(table, a) {
  if (!a.columns) return table + ': ' + (a.error || NOT_IN_AD) + '\n';
  const w = Math.max(...a.columns.map(c => c.Column.length));
  return table + ' · Application Dictionary · ' + a.columns.length + ' columns (code-facts q @columns ' + table + ')\n\n' +
    a.columns.map(c => c.Column.padEnd(w) + '  ' + c.Name + ' · ' + c.Reference + (c.Holds ? '  ' + c.Holds : '') + (c.Mandatory ? '  · mandatory' : '')).join('\n') + '\n\n' + windowsLine(a) + '\n';
}
/** The columns the reference databases hold for a table (CF_Table.Columns through the given Query), and the same as a Set for spot(). */
const physicalOf = Q => t => { const r = Q && new Q('CF_Table', 'Name=?').setParameters(String(t).toLowerCase()).setSelectColumns('Columns').first(); return String((r && r.Columns) || '').split(/,\s*/).filter(Boolean); };
const holdsOf = Q => { const of = physicalOf(Q); return t => { const a = of(t); return a.length ? new Set(a.map(c => c.toLowerCase())) : null; }; };

module.exports = { TIMEOUT, ASKING, spot, statementAt, inProcess, child, complete, hover, columnHover, windowsLine, columnsText, physicalOf, holdsOf, NOT_IN_AD };
