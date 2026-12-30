// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md I2 (warnings as you type: the rules CI will apply, before you push).
//   Witness: devtools/code-facts/tests/witness_advise.js (W-ADVISE). Read the log after every run: exit code is not evidence.
// ISSUE: a file that writes a table and is not on that table's line in <app>/questions.json is found by CI (W-TABLE-CONTRACT) after the push, minutes
//   later; a table or a column no database has, a table name built at run time, a field set for the first time anywhere, a use of the shared object
//   the index cannot tie are found by nobody until a reader trips on them. These are the same judgements, made on save, as ROWS.
// WHAT:  advise({ root, file, text, Q, questions?, refs?, rules? }) -> { rows: [{ Line, Col, EndCol, Rule, Severity, Message, Fix, Table?, Name? }], why, stats }.
//   The facts of the ONE file come from the dictionary's own extractor, scripts/gen_code_dict.js build(), run on a one-file copy tree (the
//   witness_table_contract.js red-control way) with the rest of the app's static DDL (build's `ddl` option) and the rest of the tree's known
//   fields (gen_app_surface.js APPSURF_KNOWN): no second extractor. `undeclared-writer` is gen_code_dict.js judgeWriters(), the SAME
//   function W-TABLE-CONTRACT calls; its quick fix is addOwner() + questionsText(), the ONE writer of questions.json (--declare and `new writer` use it).
//   rulesOf(o) judges facts already extracted (a one-file run, or the whole tree's build: how the witness counts the tree). ONE lib: the terminal verb
//   `code-facts advise` and the VS Code add-on's diagnostic collection `code-facts-advise` both call it. Read-only except fix(..., { write: true }).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..');
const G = () => require(path.join(TOOL, 'scripts', 'gen_code_dict.js'));
let _espree = null; const espree = () => _espree || (_espree = require(require(path.join(TOOL, 'witness_kit', 'paths.js')).nodeModule('espree')));
const appOf = file => String(file).split('/')[0];
const last = name => String(name).split('.').pop();
const isProd = f => !/test|witness|probe|spike|poc/i.test(f);   // gen_app_surface.js R11's own rule: a test harness that fakes the object is not a writer

// The rules. `on` = shown by default. A rule that fires on more than 3 % of the tree's files is too loud and is off by default (the spec's V2):
// the counts are measured by W-ADVISE over the whole tree and printed on its §ADVISE_W_RULE lines; the numbers below were read from that run.
const RULES = [
  { name: 'undeclared-writer', severity: 'Warning', on: true, ci: 'W-TABLE-CONTRACT (CI fails it)' },
  { name: 'unknown-table', severity: 'Information', on: false, ci: '' },   // OFF: W-ADVISE 2026-12-21 measured 91 of 961 files (9.5 %): a table of a building DB this machine lacks reads as unknown
  { name: 'unknown-column', severity: 'Information', on: true, ci: '' },
  { name: 'run-time-sql', severity: 'Hint', on: true, ci: 'the C2 ratchet code_dict_dynamic' },
  { name: 'new-field', severity: 'Hint', on: true, ci: '' },
  { name: 'untied', severity: 'Hint', on: true, ci: 'the C2 ratchet app_surface_untied' },
  { name: 'ask-first', severity: 'Hint', on: false, ci: '' }   // JASAD T0 (about.js askFirst). OFF: measured 2026-12-25 on the last 30 commits of main: 16 of 154 changed files (10.4 %)
];
const RULE = Object.fromEntries(RULES.map(r => [r.name, r]));
/** The rule names in force: the default ones, plus `extra` (names, or 'all'). */
function rulesOn(extra) { const x = extra == null ? [] : Array.isArray(extra) ? extra : String(extra).split(','); return RULES.filter(r => r.on || x.includes('all') || x.includes(r.name)).map(r => r.name); }

/** Edit distance (for the nearest names). */
function dist(a, b) { a = a.toLowerCase(); b = b.toLowerCase(); const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let prev = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } } return d[b.length]; }
const nearest = (name, pool, n) => [...new Set(pool)].filter(x => x && x.toLowerCase() !== String(name).toLowerCase()).map(x => [x, dist(name, x)]).sort((p, q) => p[1] - q[1] || (p[0] < q[0] ? -1 : 1)).slice(0, n || 3).map(p => p[0]);
/** 1-based line and column of an offset. */
function lc(text, pos) { const before = text.slice(0, pos), nl = before.lastIndexOf('\n'); return { line: (before.match(/\n/g) || []).length + 1, col: pos - nl }; }
/** Where `name` stands in the statement that starts at `pos` (the name found as a word after pos, else pos itself). */
function placeOf(text, pos, line, name) {
  if (pos == null) { const L = text.split('\n'), s = L[line - 1] || '', m = name ? new RegExp('\\b' + String(name).replace(/[^\w$]/g, '\\$&') + '\\b', 'i').exec(s) : null; return m ? { line, col: m.index + 1, end: m.index + 1 + name.length } : { line, col: 1, end: 2 }; }
  const re = name ? new RegExp('\\b' + String(name).replace(/[^\w$]/g, '\\$&') + '\\b', 'i') : null, m = re ? re.exec(text.slice(pos, pos + 4000)) : null;
  const at = lc(text, m ? pos + m.index : pos); return { line: at.line, col: at.col, end: at.col + (m ? name.length : 1) };
}

/** The dictionary's own known tables (named in a reference database or created by the code) and their columns. */
function knownTables(Q) {
  const out = new Map(); for (const t of new Q('CF_Table', "Source NOT IN ('not in the reference schema','the name is built at run time','a statement that names no table')").setSelectColumns('Name', 'Columns', 'Source', 'Apps').list()) out.set(String(t.Name).toLowerCase(), t);
  return out;
}

/** run-time-sql: the statement at `pos` whose run-time pieces are names this function only ever gives string literals. -> the names, or null */
function literalPieces(ast, pos) {
  let unit = null, fnNode = null;
  const FN = /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;
  (function walk(n, parent, fn) {
    if (!n || typeof n.type !== 'string') return;
    if (n.range[0] > pos || n.range[1] <= pos) { if (!(n.type === 'Program')) return; }
    if (FN.test(n.type)) fn = n;
    if (!unit && n.range[0] === pos && ((n.type === 'BinaryExpression' && n.operator === '+' && !(parent && parent.type === 'BinaryExpression' && parent.operator === '+')) || n.type === 'TemplateLiteral')) { unit = n; fnNode = fn; return; }
    for (const k of Object.keys(n)) { if (k === 'range' || k === 'loc' || k === 'parent') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, n, fn)); else if (v && typeof v.type === 'string') walk(v, n, fn); }
  })(ast, null, null);
  if (!unit) return null;
  const flat = n => (n.type === 'BinaryExpression' && n.operator === '+') ? flat(n.left).concat(flat(n.right)) : [n];
  const pieces = unit.type === 'TemplateLiteral' ? unit.expressions : flat(unit).filter(n => !(n.type === 'Literal' && typeof n.value === 'string') && n.type !== 'TemplateLiteral');
  if (!pieces.length || !pieces.every(p => p.type === 'Identifier')) return null;
  const scope = fnNode || ast, params = new Set(); (fnNode ? fnNode.params : []).forEach(p => { if (p.type === 'Identifier') params.add(p.name); });
  const lit = v => !!v && ((v.type === 'Literal' && typeof v.value === 'string') || (v.type === 'TemplateLiteral' && !v.expressions.length) || (v.type === 'ConditionalExpression' && lit(v.consequent) && lit(v.alternate)));
  const names = [...new Set(pieces.map(p => p.name))];
  for (const name of names) {
    if (params.has(name)) return null;
    let declared = false, ok = true;
    (function walk(n) { if (!n || typeof n.type !== 'string' || !ok) return;
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.id.name === name) { declared = true; if (!lit(n.init)) ok = false; }
      if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && n.left.name === name && (n.operator !== '=' || !lit(n.right))) ok = false;
      if (n.type === 'UpdateExpression' && n.argument.type === 'Identifier' && n.argument.name === name) ok = false;
      for (const k of Object.keys(n)) { if (k === 'range' || k === 'loc' || k === 'parent') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c)); else if (v && typeof v.type === 'string') walk(v); }
    })(fnNode ? fnNode.body : ast);
    if (!declared || !ok) return null;
  }
  return names;
}

/**
 * Judge the facts of ONE file. facts = { access: [gen access rows of this file], fieldW: [tied write sites {field,line,pos}], untied: [{field,line,pos}] }.
 * @param {{root:string, file:string, text:string, facts:object, Q:Function, questions?:object, rules?:string[], ast?:object}} o
 */
function rulesOf(o) {
  const file = o.file, app = appOf(file), Q = o.Q, text = o.text, on = new Set(o.rules || rulesOn()), rows = [], f = o.facts;
  const add = (rule, at, message, fix, extra) => { if (!on.has(rule)) return; rows.push(Object.assign({ Line: at.line, Col: at.col, EndCol: at.end, Rule: rule, Severity: RULE[rule].severity, Message: message, Fix: fix || '' }, extra || {})); };
  // undeclared-writer: the writers contract's own judge, on this file's facts
  if (on.has('undeclared-writer')) {
    const doc = o.questions || G().readQuestions(o.root, app).doc, J = G().judgeWriters({ access: f.access }, G().declaredWriters(doc), app);
    for (const p of J.pairs.filter(x => !x.declared && x.file === file)) {
      const a = f.access.find(x => x.table === p.table && x.mode !== 'R' && x.certainty !== 'DYNAMIC'), isNew = J.newTables.includes(p.table);
      add('undeclared-writer', placeOf(text, a && a.pos, a ? a.line : 1, p.table), file + ' writes ' + p.table + (isNew ? ' and ' + app + '/questions.json has no line "writes ' + p.table + '"' : ' and is not on the line "writes ' + p.table + '" of ' + app + '/questions.json') + ': CI fails this (W-TABLE-CONTRACT). Say in the PR why a new writer is needed.',
        'add "' + file + '" to "writes ' + p.table + '" in ' + app + '/questions.json (code-facts advise ' + file + ' --fix)', { Table: p.table });
    }
  }
  // unknown-table / unknown-column: SQLite itself, asked by the extractor against the reference databases (Why = no_table / no_column)
  const known = (on.has('unknown-table') || on.has('unknown-column')) && f.access.some(a => a.certainty === 'UNKNOWN') ? (o.known || knownTables(Q)) : null, seen = new Set();
  for (const a of f.access) {
    if (!known || a.certainty !== 'UNKNOWN' || seen.has(a.line + '|' + a.pos + '|' + a.why)) continue;
    if (a.why === 'no_table') { seen.add(a.line + '|' + a.pos + '|' + a.why); const t = (/no such table: (?:\w+\.)?([\w$]+)/.exec(a.detail || '') || [])[1] || a.table, near = nearest(t, [...known.values()].map(x => x.Name));
      add('unknown-table', placeOf(text, a.pos, a.line, t), 'no database of ' + app + ' has a table ' + t + ' (SQLite: ' + (a.detail || 'no such table') + ')', near.length ? 'nearest: ' + near.join(', ') : '', { Name: t, Nearest: near }); }
    else if (a.why === 'no_column') { seen.add(a.line + '|' + a.pos + '|' + a.why); const m = /no such column: (?:[\w$]+\.)?([\w$]+)|has no column named ([\w$]+)/.exec(a.detail || ''), c = m ? m[1] || m[2] : '';
      const tabs = [...new Set(f.access.filter(x => x.line === a.line && x.pos === a.pos && x.table !== '(none)').map(x => x.table))], pool = [].concat(...tabs.map(t => String((known.get(t) || {}).Columns || '').split(/,\s*/).filter(Boolean))), near = c ? nearest(c, pool) : [];
      add('unknown-column', placeOf(text, a.pos, a.line, c), (c ? 'the column ' + c : 'a column') + ' is not a column of ' + (tabs.join(' / ') || 'the named table') + ' (SQLite: ' + (a.detail || 'no such column') + ')', near.length ? 'nearest: ' + near.join(', ') : '', { Name: c, Nearest: near }); }
  }
  // run-time-sql: a table name built at run time from literals this same function holds: the dictionary could read it if it were written in the SQL
  if (on.has('run-time-sql') && f.access.some(a => a.certainty === 'DYNAMIC')) {
    let ast = o.ast; if (ast === undefined) { try { ast = espree().parse(text, { ecmaVersion: 'latest', sourceType: 'script', range: true, loc: true }); } catch (e) { try { ast = espree().parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true }); } catch (e2) { ast = null; } } }
    const done = new Set();
    for (const a of f.access) { if (a.certainty !== 'DYNAMIC' || a.pos == null || done.has(a.pos) || !ast) continue; done.add(a.pos); const names = literalPieces(ast, a.pos); if (!names) continue;
      add('run-time-sql', placeOf(text, a.pos, a.line, null), 'the table name of this statement is built at run time (' + names.join(', ') + '), yet this function gives ' + (names.length > 1 ? 'them' : 'it') + ' only literal values: written into the SQL text, the dictionary reads the table (the C2 ratchet code_dict_dynamic counts these)', '', { Name: names.join(', ') }); }
  }
  // new-field / untied: the shared object's write sites in this file against the dictionary's writers of the rest of the tree
  if ((on.has('new-field') || on.has('untied')) && Q) {
    // CF_Field.Kind is the field index's judgement over the WHOLE tree (gen_app_surface.js): 'field' = a writer is tied somewhere; 'read, no writer found' = a phantom
    const kindOf = n => { const r = new Q('CF_Field', 'Name=?').setParameters(n).setSelectColumns('Kind').first(); return r ? r.Kind : null; }, wn = new Map(), first = new Map(), kind = n => { if (!wn.has(n)) wn.set(n, kindOf(n)); return wn.get(n); };
    for (const w of f.fieldW || []) { if (!first.has(w.field) || w.line < first.get(w.field).line) first.set(w.field, w); }
    for (const [n, w] of first) { if (kind(n) === 'field') continue;   // the first write anywhere: no tied writer in the tree the dictionary was built from
      add('new-field', placeOf(text, w.pos, w.line, n), 'the first write anywhere of the shared object\'s field ' + n + ': no other file sets it. Declare its owner where the field is born', 'code-facts new field --file ' + file + ' --name ' + n + ' --holds "<what it holds>"', { Name: n }); }
    if (isProd(file)) { const uf = new Set();
      for (const u of f.untied || []) { if (uf.has(u.field) || first.has(u.field) || kind(u.field) !== 'read, no writer found') continue; uf.add(u.field);   // R11: a phantom (read through the object, set nowhere) with this untied write
        add('untied', placeOf(text, u.pos, u.line, u.field), 'a write of ' + u.field + ' through a local ' + (u.as || 'name') + ' that the field index cannot tie to the shared object: the field reads as set nowhere (G13 untied; the C2 ratchet app_surface_untied counts it)', '', { Name: u.field }); } }
  }
  // ask-first: a function new against the base whose name many other files already use (about.js: ONE lib with `code-facts about`)
  if (on.has('ask-first') && o.newFns && o.newFns.length && Q) { const AB = require(path.join(__dirname, 'about.js'));
    for (const a of AB.askFirst(Q, file, o.newFns)) add('ask-first', placeOf(text, null, a.fn.line, last(a.fn.name)), AB.askText(a), 'code-facts about ' + a.pair, { Name: a.fn.name }); }
  rows.sort((x, y) => x.Line - y.Line || x.Col - y.Col || (x.Rule < y.Rule ? -1 : 1));
  return rows;
}

/** JASAD R1: the common files an app's manifest lists, from the dictionary's CF_Module.LoadedBy (a dictionary built before R1 holds no common file). */
function sharedOf(Q, app) {
  if (app === 'common') return [];
  try { return new Q('CF_Module', "App='common' AND LoadedBy LIKE ?").setParameters('%' + app + '%').setSelectColumns('File').list().map(r => r.File); } catch (e) { return []; }
}
/** The static DDL the OTHER files of the app run (the dictionary's DDL rows), for the one-file run: the full build runs every file's DDL into every schema. */
function otherDdl(Q, file, app) {
  const seen = new Set(), out = [], shared = new Set(sharedOf(Q, app));
  for (const r of new Q('CF_TableAccess', "Mode='DDL' AND File<>?").setParameters(file).setSelectColumns('File', 'Line', 'SqlText').setOrderBy('File, Line').list().filter(r => r.File.startsWith(app + '/') || shared.has(r.File))) {
    const k = r.File + '|' + r.Line + '|' + r.SqlText; if (seen.has(k) || String(r.SqlText).includes('${}')) continue; seen.add(k); out.push({ file: r.File, line: r.Line, text: r.SqlText }); }
  return out;
}
/** The facts of ONE file, from the dictionary's own extractor on a one-file copy tree. -> { ok, access, fieldW, untied, read } */
async function fileFacts(o) {
  const file = o.file, app = appOf(file);
  if (!G().APPS.includes(app)) return { ok: false, why: file + ' is not a file of ' + G().APPS.join(' / ') };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfadvise-'));
  try {
    fs.mkdirSync(path.join(tmp, path.dirname(file)), { recursive: true }); fs.writeFileSync(path.join(tmp, file), o.text);
    if (/(?:^|\/)lib\//.test(file)) for (const a of ['viewer', 'modeller', 'erp']) { const m = path.join(o.root, a, 'modules.json'); if (fs.existsSync(m)) { fs.mkdirSync(path.join(tmp, a), { recursive: true }); fs.copyFileSync(m, path.join(tmp, a, 'modules.json')); } }   // JASAD R1b: the manifest says whether a lib/ file is ours
    const known = path.join(tmp, '.known_fields.txt');
    fs.writeFileSync(known, new o.Q('CF_FieldAccess', "Certainty IN ('EXACT','TEXT') AND File<>?").setParameters(file).setSelectColumns('FieldName').list().map(r => r.FieldName).filter((x, i, a) => a.indexOf(x) === i).join('\n'));
    const res = await G().build({ root: tmp, app, refs: o.refs || G().defaultRefs(o.root, app), ddl: otherDdl(o.Q, file, app), surfaceEnv: { APPSURF_KNOWN: known } });
    if (!res.modules.length) return { ok: false, why: file + ' is not a file the dictionary reads (tests/, vendor/, sqljs/, locales/, *.min.js and a lib/ file whose modules.json entry names no owner are left out)' };
    const surf = G().appSurface(tmp), untied = [];
    for (const [n, arr] of Object.entries(surf.untied || {})) for (const x of arr) if (x[0] === file) untied.push({ field: n, line: x[1], as: x[2], pos: x[3] });
    return { ok: true, access: res.access, fieldW: res.fieldAccess.filter(a => a.mode === 'W'), fieldAccess: res.fieldAccess, untied, parseErrors: res.parseErrors };
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ } }
}

/** The file as the base commit has it (merge-base with origin/main, else HEAD); null when the base has no such file. */
function textAtBase(root, file) {
  const git = a => cp.execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
  let base = 'HEAD'; try { base = git(['merge-base', 'HEAD', 'origin/main']).trim(); } catch (e) { /* no origin/main: against HEAD */ }
  try { return git(['show', base + ':' + file]); } catch (e) { return null; }
}

/**
 * @param {{root:string, file:string, text:string, Q:Function, questions?:object, refs?:string[], rules?:string[], baseText?:string|null}} o  Q = a Query bound to the Code Dictionary
 */
async function advise(o) {
  const t0 = Date.now(), out = { rows: [], why: '', stats: {} };
  if (!o.Q) { out.why = 'no Code Dictionary: nothing is judged (run: code-facts dict)'; return out; }
  const facts = await fileFacts(o); if (!facts.ok) { out.why = facts.why; return out; }
  if ((facts.parseErrors || []).length) { out.why = 'the file does not parse: ' + facts.parseErrors[0]; return out; }
  let newFns = null;
  if ((o.rules || rulesOn()).includes('ask-first')) newFns = require(path.join(__dirname, 'about.js')).newFunctions(o.text, o.baseText !== undefined ? o.baseText : textAtBase(o.root, o.file));
  out.rows = rulesOf(Object.assign({}, o, { facts, newFns })); out.facts = facts;
  const by = s => out.rows.filter(r => r.Severity === s).length;
  out.stats = { rows: out.rows.length, warning: by('Warning'), information: by('Information'), hint: by('Hint'), rules_on: (o.rules || rulesOn()).length, ms: Date.now() - t0 };
  if (!out.rows.length) out.why = 'nothing to say: every rule in force is clean on this file';
  return out;
}
/** The `undeclared-writer` quick fix: this file on the table's line, written the ONE way (gen_code_dict.js addOwner + questionsText). */
function fix(o) {
  const app = appOf(o.file), q = G().readQuestions(o.root, app), doc = q.doc; doc.questions = doc.questions || [];
  const tables = [].concat(o.table || []), done = tables.map(t => G().addOwner(doc, t, o.file));
  const text = G().questionsText(doc, app); if (o.write) fs.writeFileSync(q.file, text);
  return { file: app + '/questions.json', abs: q.file, text, lines: done.map(d => d.line), added: done.filter(d => d.added).length, wrote: !!o.write };
}
const line = (file, st) => `§ADVISE file=${file} rows=${st.rows || 0} warning=${st.warning || 0} information=${st.information || 0} hint=${st.hint || 0} rules_on=${st.rules_on || 0} ms=${st.ms || 0}`;
module.exports = { advise, rulesOf, knownTables, otherDdl, fileFacts, fix, RULES, rulesOn, nearest, literalPieces, line, COLS: ['Line', 'Col', 'Rule', 'Severity', 'Message', 'Fix'] };
