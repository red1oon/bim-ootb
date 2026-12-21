// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §L1 (DATA BY NAME). Witness: devtools/code-facts/tests/witness_cf_pset_flow.js (W-CF-PSET-FLOW). Read its log after every run.
// ISSUE:  a property-set NAME is data, not a table or a column, so the table-level Code Dictionary could not follow it: the Viewer's import dropped the set
//         `RvtElementRecordGeometry` with a plain JS filter (`_psName !== 'RvtSavedParameters'`) and nobody could ask "who writes, drops, reads this name?".
// WHAT:   finds the places where a pset / property NAME stands as a string literal in a data role, and says which role: WRITE, READ, KEEP, DROP or TEST.
//         scripts/gen_code_dict.js calls collect() on the AST it already has (no second parse) and sql() on every SQL statement it already tokenised (no second tokenizer),
//         and writes the rows as CF_DataName. Dev-side only; nothing here is named by a page, a loader or sw.js.
// FORMS (anything else is not a row; a name built at run time is never guessed):
//   SQL   `pset = 'X'` · `pset IN ('A','B')` · and, when the statement uses a pset table, `name = 'P'` / `name IN (…)` (a property). Mode of the table W -> WRITE, else READ; <>, !=, NOT IN -> TEST. EXACT.
//   JS    a comparison `<pset-like> ===|!==|==|!= 'X'` · `['A','B'].indexOf|includes(<pset-like>)` · a list of strings assigned to a pset-like name · a constant named PSET · a string holding IFCPROPERTYSET('…',#…,'X'…). PARTIAL
//         (EXACT for the IFCPROPERTYSET literal): the sense is read from where the comparison stands, not proved (see senseOf).
//   Sense: inside an assignment to a name that says SKIP (`_psSkip`) or says KEEP (`_psOnly`), or in an `if` whose body is `continue` / `return` / `break` (a skip), `!==` and `===` give KEEP or DROP.
//   A comparison in the TEST of a `?:` is TEST (it picks a branch; it does not filter). A list that is the branch of a `?:` whose test names a set is the PROPERTY list OF that set (`Of`).
//   Gate = 1: a KEEP that is a whole list of what passes (`skip = … && name !== 'A' && name !== 'B'`, or a keep-list): every OTHER name of the same Kind is dropped at that statement. `q @pset-flow` turns that into a DROP row.
'use strict';

const NAME_OK = /^[A-Za-z0-9_][A-Za-z0-9_ .:\-\/]{0,79}$/;                     // a plausible set / property name; prose and SQL fragments are not
const PSET_ID = /pset|Pset|PSET|propertySet|PropertySet|(?:^|[._$])_?ps[A-Z_][A-Za-z0-9]*$/;   // `_psName`, `pset`, `row.pset` (a bare `ps` is too common: not matched)
const PROP_ID = /^_?(?:propName|prop|propertyName|property|pName)$/;
const CONST_ID = /^_?(?:PSET|PSET_NAME|psetName|PSETNAME)$/;
const SKIP_W = /skip|drop|ignore|exclude|omit|deny|block|reject/i, KEEP_W = /only|keep|allow|accept|want|include/i;
const STMT = /^(?:ExpressionStatement|VariableDeclaration|ReturnStatement|IfStatement|ThrowStatement|ForStatement|ForInStatement|ForOfStatement|WhileStatement|SwitchStatement|FunctionDeclaration)$/;

const strOf = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : null;
/** The identifier or member name an expression stands for (`_psName`, `row.pset` -> 'pset'), else null. */
const idOf = n => !n ? null : n.type === 'Identifier' ? n.name : (n.type === 'MemberExpression' && !n.computed && n.property.type === 'Identifier') ? n.property.name : null;
const kindOfSide = n => { const id = idOf(n); return !id ? null : PSET_ID.test(id) ? 'pset' : PROP_ID.test(id) ? 'prop' : null; };
const targetName = n => n.type === 'VariableDeclarator' ? idOf(n.id) : n.type === 'AssignmentExpression' ? idOf(n.left) : null;
const jump = s => !!s && (s.type === 'ContinueStatement' || s.type === 'BreakStatement' || (s.type === 'ReturnStatement' && !s.argument) ||
  (s.type === 'BlockStatement' && s.body.length === 1 && jump(s.body[0])));

/**
 * What the place says about the name: 'skip' | 'keep' | 'pick' (the test of a ?: , a branch choice) | null, from the nodes around it (innermost last).
 * Read from naming and structure only; the rows that use it are PARTIAL.
 */
function senseOf(anc) {
  for (let i = anc.length - 1; i >= 1; i--) {
    const n = anc[i], p = anc[i - 1];
    if (p.type === 'ConditionalExpression' && p.test === n) return 'pick';
    if (p.type === 'IfStatement' && p.test === n) return jump(p.consequent) ? 'skip' : null;
    if (n.type === 'VariableDeclarator' || n.type === 'AssignmentExpression') { const t = targetName(n) || ''; return SKIP_W.test(t) ? 'skip' : KEEP_W.test(t) ? 'keep' : null; }
    if (STMT.test(n.type)) return null;
  }
  return null;
}
/** The nearest enclosing statement's first line (the key that groups the literals of one filter). */
const stmtLine = anc => { for (let i = anc.length - 1; i >= 0; i--) if (STMT.test(anc[i].type)) return anc[i].loc.start.line; return anc.length ? anc[0].loc.start.line : 0; };
const row = (node, anc, f) => ({ name: f.name, kind: f.kind, of: f.of || '', role: f.role, cert: f.cert, form: f.form, gate: f.gate ? 1 : 0, table: '', line: node.loc.start.line, pos: node.range[0], stmt: stmtLine(anc) });

let _ns = 0n;   // the time spent here, summed over the run (the cost the dictionary states: JASAD L1, < +10 % of `dict`)
const ms = () => Math.round(Number(_ns) / 1e4) / 100;
const timed = f => function () { const t = process.hrtime.bigint(); try { return f.apply(null, arguments); } finally { _ns += process.hrtime.bigint() - t; } };

/** The AST of one file -> rows { name, kind, of, role, cert, form, gate, table, line, pos, stmt }. */
function collect(ast) {
  const out = [], anc = [];
  let writes = false;
  const add = (node, f) => out.push(row(node, anc, f));
  const ifcText = (node, text) => { const m = /IFCPROPERTYSET\(\s*'[^']*'\s*,\s*[^,]*,\s*'([^']+)'/.exec(text); if (m && NAME_OK.test(m[1])) { writes = true; add(node, { name: m[1], kind: 'pset', role: 'WRITE', cert: 'EXACT', form: 'IFCPROPERTYSET literal' }); } else if (text.indexOf('IFCPROPERTYSET(') >= 0) writes = true; };
  const constants = [];
  (function walk(node) {
    if (!node || typeof node.type !== 'string') return;
    anc.push(node);
    if (node.type === 'BinaryExpression' && /^(?:===|!==|==|!=)$/.test(node.operator)) {
      const lit = strOf(node.right) != null ? node.right : strOf(node.left) != null ? node.left : null, other = lit === node.right ? node.left : node.right, k = lit && kindOfSide(other);
      if (k && NAME_OK.test(lit.value)) {
        const sense = senseOf(anc), eq = node.operator[0] === '=', role = sense === 'skip' ? (eq ? 'DROP' : 'KEEP') : sense === 'keep' ? (eq ? 'KEEP' : 'DROP') : 'TEST';
        add(node, { name: lit.value, kind: k, role, cert: 'PARTIAL', form: (eq ? '===' : '!==') + (sense && sense !== 'pick' ? ' in a ' + sense + ' filter' : ''), gate: (role === 'KEEP') });
      }
    } else if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && /^(?:indexOf|includes)$/.test(idOf(node.callee.property) || '') && node.callee.object.type === 'ArrayExpression' && node.arguments.length) {
      const k = kindOfSide(node.arguments[0]);
      if (k) for (const e of node.callee.object.elements) { const s = strOf(e); if (s != null && NAME_OK.test(s)) { anc.push(e); add(e, { name: s, kind: k, role: 'TEST', cert: 'PARTIAL', form: 'list.' + idOf(node.callee.property) }); anc.pop(); } }
    } else if (node.type === 'ArrayExpression' && node.elements.length && node.elements.every(e => strOf(e) != null && NAME_OK.test(strOf(e)))) {
      // a list of names stored under a pset-like variable (`_psOnly = cond ? ['BodySource', …] : null`): the sense comes from the variable's name; when the list is the
      // branch of a ?: whose test names a set, it is the property list OF that set
      let tgt = '', of = '', gated = false;
      for (let i = anc.length - 2; i >= 0; i--) { const n = anc[i];
        if (n.type === 'ConditionalExpression' && !gated) { gated = true; const m = []; (function find(x) { if (!x || typeof x.type !== 'string') return; if (x.type === 'BinaryExpression' && /^(?:===|==)$/.test(x.operator)) { const l = strOf(x.right) != null ? x.right : strOf(x.left) != null ? x.left : null; if (l && kindOfSide(l === x.right ? x.left : x.right) === 'pset') m.push(l.value); } find(x.left); find(x.right); find(x.argument); })(n.test); of = m[0] || ''; }
        if (n.type === 'VariableDeclarator' || n.type === 'AssignmentExpression') { tgt = targetName(n) || ''; break; }
        if (STMT.test(n.type)) break; }
      if (tgt && PSET_ID.test(tgt)) {
        const role = SKIP_W.test(tgt) ? 'DROP' : KEEP_W.test(tgt) ? 'KEEP' : 'TEST';
        for (const e of node.elements) { anc.push(e); add(e, { name: e.value, kind: of ? 'prop' : 'pset', of, role, cert: 'PARTIAL', form: 'list in ' + tgt, gate: role === 'KEEP' }); anc.pop(); }
      }
    } else if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && CONST_ID.test(node.id.name) && strOf(node.init) != null && NAME_OK.test(node.init.value)) {
      constants.push({ node, name: node.init.value, stmt: stmtLine(anc), anc: anc.slice() });
    } else if (node.type === 'Literal' && typeof node.value === 'string' && node.value.indexOf('IFCPROPERTYSET(') >= 0) ifcText(node, node.value);
    else if (node.type === 'TemplateElement') { const t = node.value.cooked == null ? node.value.raw : node.value.cooked; if (t.indexOf('IFCPROPERTYSET(') >= 0) ifcText(node, t); }
    for (const k in node) {
      if (k === 'loc' || k === 'range' || k === 'parent' || k === 'type') continue;
      const v = node[k];
      if (v && typeof v === 'object') { if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const c = v[i]; if (c && typeof c.type === 'string') walk(c); } } else if (typeof v.type === 'string') walk(v); }
    }
    anc.pop();
  })(ast);
  // a constant named PSET: the name of the set the file writes when the file builds an IFCPROPERTYSET, else only a name it holds
  for (const c of constants) out.push({ name: c.name, kind: 'pset', of: '', role: writes ? 'WRITE' : 'TEST', cert: 'PARTIAL', form: writes ? 'constant of a file that writes IFCPROPERTYSET' : 'constant', gate: 0, table: '', line: c.node.loc.start.line, pos: c.node.range[0], stmt: c.stmt });
  return out;
}

/** One SQL statement (its text, with the tokenizer's tables and mode) -> rows (no pos / stmt: the caller gives the statement's own line). */
function sql(text, accs) {
  const psTables = [...new Set((accs || []).filter(a => /pset/i.test(a.table)).map(a => a.table))];
  if (!psTables.length && !/\bpset\b/i.test(text)) return [];
  const writes = (accs || []).some(a => a.mode !== 'R' && /pset/i.test(a.table)), out = [];
  const lits = s => { const r = []; s.replace(/'((?:[^']|'')*)'/g, (m, v) => { r.push(v.replace(/''/g, "'")); return m; }); return r; };
  const forms = [];
  const re = /(?:\b\w+\.)?\b(pset|name)\s*(=|<>|!=|(?:NOT\s+)?IN)\s*(\(([^)]*)\)|'(?:[^']|'')*')/gi;
  let m; while ((m = re.exec(text))) { const col = m[1].toLowerCase(); if (col === 'name' && !psTables.length) continue;
    const neg = /^(?:<>|!=|NOT)/i.test(m[2]); forms.push({ col, neg, op: m[2].toUpperCase().replace(/\s+/g, ' '), names: lits(m[4] != null ? m[4] : m[3]) }); }
  const psetNames = forms.filter(f => f.col === 'pset' && !f.neg).flatMap(f => f.names);
  for (const f of forms) for (const n of f.names) { if (!NAME_OK.test(n)) continue;
    out.push({ name: n, kind: f.col === 'pset' ? 'pset' : 'prop', of: f.col === 'name' && psetNames.length === 1 ? psetNames[0] : '', role: f.neg ? 'TEST' : writes ? 'WRITE' : 'READ', cert: 'EXACT', form: 'sql ' + f.col + ' ' + f.op, gate: 0, table: psTables[0] || '' }); }
  return out;
}

module.exports = { collect: timed(collect), sql: timed(sql), senseOf, NAME_OK, ms };
