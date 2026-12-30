// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md I3 (insert the house pattern: a read or a write of a table, copied from how this
//   app already does it). Witness: devtools/code-facts/tests/witness_pattern.js (W-PATTERN). Read the log after every run: exit code is not evidence.
// ISSUE: new SQL is written in a shape of the moment, and a shape the dictionary cannot read (a run-time table name, a new handle) makes it read less.
//   The fastest way to keep new code in the shape the dictionary reads is to hand the developer that shape: the statements this app already runs
//   on that table, most used first, copied (never invented); where the app has none, it says so and offers nothing.
// WHAT:  pattern({ app, file, table, mode, Q }) -> { rows: [{ Rank, Uses, Handle, SqlText, ExampleFile, ExampleLine }], why, app }: the statements of
//   CF_TableAccess for that table and mode in that app, grouped by their SHAPE (shapeOf: the SQL text with literals, run-time parts and parameters
//   as ?), most used first; Handle = the database handle THIS file already uses most for that mode, else the app's most used for that table.
//   insertText(row, o) -> the text to insert: a comment naming the example it was copied from, then the statement on the handle with ? parameters.
//   ONE lib: the terminal verb `code-facts pattern` and the add-on's command Code Facts: Insert a read / write of a table… both call it. It only
//   returns text: nothing here writes a file.
'use strict';

/** The SHAPE of a statement: string and number literals, run-time parts (${}) and named / numbered parameters become ?; spaces collapsed.
 *  Quoted identifiers ("x", `x`, [x]) are kept as they are. */
function shapeOf(sql) {
  const s = String(sql || ''); let out = '', i = 0;
  const word = c => /[\w$]/.test(c || '');
  while (i < s.length) {
    const c = s[i];
    if (c === "'") { let j = i + 1; while (j < s.length) { if (s[j] === "'" && s[j + 1] === "'") j += 2; else if (s[j] === "'") break; else j++; } out += '?'; i = j + 1; continue; }
    if (c === '"' || c === '`' || c === '[') { const close = c === '[' ? ']' : c, j = s.indexOf(close, i + 1); const e = j < 0 ? s.length : j + 1; out += s.slice(i, e); i = e; continue; }
    if (s.startsWith('${}', i)) { out += '?'; i += 3; continue; }
    if (c === '?') { let j = i + 1; while (/[0-9]/.test(s[j] || '')) j++; out += '?'; i = j; continue; }
    if ((c === ':' || c === '@' || c === '$') && /[A-Za-z_]/.test(s[i + 1] || '') && !word(s[i - 1])) { let j = i + 1; while (word(s[j])) j++; out += '?'; i = j; continue; }
    if (/[0-9]/.test(c) && !word(s[i - 1])) { let j = i; while (/[0-9.]/.test(s[j] || '')) j++; if (!word(s[j])) { out += '?'; i = j; continue; } }
    out += c; i++;
  }
  return out.replace(/\s+/g, ' ').trim();
}
const appOf = f => String(f || '').split('/')[0];
/** The handle a file uses most (any table), or '' */
function topHandle(rows) { const m = new Map(); for (const r of rows) if (r.DbHandle) m.set(r.DbHandle, (m.get(r.DbHandle) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0])[0] || ''; }

/**
 * @param {{app?:string, file?:string, table:string, mode:'R'|'W', Q:Function}} o  Q = a Query bound to the Code Dictionary
 */
function pattern(o) {
  const Q = o.Q, table = String(o.table || '').toLowerCase(), mode = o.mode === 'W' ? 'W' : 'R', out = { rows: [], why: '', app: o.app || appOf(o.file), table, mode };
  if (!Q) { out.why = 'no Code Dictionary: nothing to copy from (run: code-facts dict)'; return out; }
  if (!table) { out.why = 'name a table'; return out; }
  const app = out.app;
  if (!['viewer', 'modeller', 'erp', 'common'].includes(app)) { out.why = 'say which app (--app viewer | modeller | erp | common, or --file <a file of it>)'; return out; }
  const all = new Q('CF_TableAccess', "TableName=? AND Mode=? AND File LIKE ? AND Certainty<>'DYNAMIC'").setParameters(table, mode, app + '/%').setSelectColumns('CF_TableAccess_ID', 'File', 'Line', 'DbHandle', 'SqlText', 'Certainty', 'Why').setOrderBy('File, Line').list();
  const seen = new Set(), stmts = all.filter(r => { const k = r.File + '|' + r.Line + '|' + r.SqlText; if (seen.has(k)) return false; seen.add(k); return true; });
  if (!stmts.length) { out.why = 'no example in this app: no statement of ' + app + ' ' + (mode === 'W' ? 'writes' : 'reads') + ' ' + table + ' (nothing is invented)'; return out; }
  // a table no reference database of this machine has: SQLite cannot check any of these statements, so neither can it check a copy (said, not hidden)
  if (stmts.every(r => r.Certainty === 'UNKNOWN' && r.Why === 'no_table')) out.note = 'no reference database here has ' + table + ': the dictionary cannot check these statements, nor a copy of them (UNKNOWN no_table)';
  const groups = new Map();
  for (const r of stmts) { const sh = shapeOf(r.SqlText); if (!groups.has(sh)) groups.set(sh, []); groups.get(sh).push(r); }
  // the handle: the one THIS file uses most for a statement of the same mode (a read helper is not offered for a write), else the app's most used for this table
  const mine = o.file ? new Q('CF_TableAccess', mode === 'W' ? "File=? AND Mode<>'R'" : "File=? AND Mode='R'").setParameters(o.file).setSelectColumns('DbHandle').list() : [];
  const handle = topHandle(mine) || topHandle(stmts);
  out.handleFrom = topHandle(mine) ? 'this file' : handle ? 'the app, for ' + table : 'none (the app runs it through no named handle)';
  out.rows = [...groups].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).map(([sh, rs], i) => { const ex = rs.find(r => r.File === o.file) || rs[0];
    return { Rank: i + 1, Uses: rs.length, Handle: handle, SqlText: sh, ExampleFile: ex.File, ExampleLine: ex.Line }; });
  out.shapes = out.rows.length;
  return out;
}
/** The text to insert at the cursor (a person completes it). indent = the cursor line's indent, for the lines after the first. */
function insertText(row, o) {
  const q = !row.SqlText.includes("'") ? "'" : !row.SqlText.includes('"') ? '"' : '`', n = (row.SqlText.match(/\?/g) || []).length, ind = (o && o.indent) || '';
  const lit = q + row.SqlText + q, args = n ? ', [/* the ' + n + ' value' + (n > 1 ? 's' : '') + ', in order */]' : '';
  const lines = ['// copied from ' + row.ExampleFile + ':' + row.ExampleLine + ' (code-facts pattern ' + o.table + ' --mode ' + o.mode + ': shape ' + row.Rank + ' of ' + o.shapes + ', used ' + row.Uses + ' time' + (row.Uses > 1 ? 's' : '') + ' in ' + o.app + ')'];
  if (o.mode === 'W') lines.push('// a write: this file must be on "writes ' + o.table + '" in ' + o.app + '/questions.json (code-facts advise shows it on save; --fix adds it)');
  lines.push(row.Handle ? row.Handle + '(' + lit + args + ');' : lit + ';   // the app runs this statement through no named handle: pass it to yours');
  return lines.join('\n' + ind) + '\n' + ind;
}
const line = (r, ms) => `§PATTERN table=${r.table} mode=${r.mode} app=${r.app} shapes=${r.rows.length} statements=${r.rows.reduce((s, x) => s + x.Uses, 0)} handle=${JSON.stringify((r.rows[0] || {}).Handle || '')} ms=${ms || 0}`;
module.exports = { pattern, insertText, shapeOf, line, COLS: ['Rank', 'Uses', 'Handle', 'SqlText', 'ExampleFile', 'ExampleLine'] };
