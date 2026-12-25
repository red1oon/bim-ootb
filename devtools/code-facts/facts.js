// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md T1 / T2. Witness: scripts/tests/witness_code_dict_facts.js (W-CODE-DICT-FACTS).
// ISSUE: whoever is about to compute a fact has no way to learn who already computes it.
// WHAT:  ONE implementation of "who else answers this?" for `code-facts context`, the add-on's table hover and its lens: rows of CF_Answer / CF_Fact / CF_FactData
//        read through Query (the saved questions @answers, @facts, @facts-of ask the same tables). No `vscode`, no SQL of its own, reads only.
'use strict';
const COLS = ['Fact', 'Role', 'File', 'Line', 'FunctionName', 'Note', 'Source', 'FunctionLine'];

/** The producers of one fact. */
const answers = (Q, fact) => new Q('CF_Answer', 'Fact=?').setParameters(fact).setSelectColumns(...COLS).setOrderBy('CF_Answer_ID').list();
const factOf = (Q, fact) => new Q('CF_Fact', 'Name=?').setParameters(fact).first();
/** The facts a table (or a column of it) carries. */
const factsOf = (Q, table) => new Q('CF_FactData', 'TableName=?').setParameters(String(table).toLowerCase()).setOrderBy('CF_FactData_ID').list();

const ownerText = f => f && f.Owner ? f.Owner : 'undecided';
const place = a => a.File + (a.Line ? ':' + a.Line : '') + (a.FunctionName ? ' ' + a.FunctionName : '');
/** Does this dictionary hold the fact tables? One built before T1 does not: the caller says so instead of showing nothing. */
const has = Q => { try { new Q('CF_Fact').first(); new Q('CF_FactData').first(); new Q('CF_Answer').first(); return true; } catch (e) { return false; } };
const producer = a => '{' + a.Role + '} ' + place(a);

/** One entry per tagged function of a file and fact: { line (1-based, the function's), fn, fact, title, others, rows (all producers of the fact), tooltip (the same rows, one a line) }. */
function lensFor(Q, file) {
  return new Q('CF_Answer', 'File=? AND Source=?').setParameters(file, 'tag').setSelectColumns(...COLS).setOrderBy('FunctionLine, Fact').list().map(a => {
    const rows = answers(Q, a.Fact), others = rows.length - 1;
    const f = factOf(Q, a.Fact);
    return { line: a.FunctionLine, tagLine: a.Line, fn: a.FunctionName, fact: a.Fact, others, rows,
      title: 'answers: ' + a.Fact + ' · ' + others + ' other producer' + (others === 1 ? '' : 's') + ' · owner ' + ownerText(f),
      tooltip: [a.Fact + (f && f.Means ? ': ' + f.Means : '')].concat(rows.map(r => producer(r) + (r.Note ? ' — ' + r.Note : ''))).join('\n') };
  });
}
/** The hover's lines (markdown) for a table that carries facts; [] for one that does not. link(rows) is the caller's: (file, line) -> a link or plain text. */
function hoverLines(Q, table, link) {
  const out = [], seen = new Set();
  for (const d of factsOf(Q, table)) {
    out.push('', 'carries the fact *' + d.Fact + '*: owner `' + ownerText(factOf(Q, d.Fact)) + '`, ' + d.ProducerCount + ' producers',
      '- `' + d.ColumnName + (d.WhereText ? ' where ' + d.WhereText : '') + '`' + (d.Means ? ' means ' + d.Means : ''));
    if (d.Was) out.push('- meant before: ' + d.Was);
    if (!seen.has(d.Fact)) answers(Q, d.Fact).forEach(a => out.push('- {' + a.Role + '} ' + (link ? link(a.File, a.Line || 1, place(a)) : place(a))));
    seen.add(d.Fact);
  }
  return out;
}
/** The ANSWERS block of `code-facts context <file>`: each fact the file's functions answer (or a fact row names it for), with the OTHER producers. */
function contextLines(Q, file) {
  const mine = new Q('CF_Answer', 'File=?').setParameters(file).setSelectColumns(...COLS).setOrderBy('Fact, Line').list(), L = [];
  for (const fact of [...new Set(mine.map(a => a.Fact))]) {
    const f = factOf(Q, fact), own = mine.filter(a => a.Fact === fact), others = answers(Q, fact).filter(a => a.File !== file);
    L.push('- **' + fact + '**' + (f && f.Means ? ': ' + f.Means : '') + ' · owner `' + ownerText(f) + '`');
    own.forEach(a => L.push('  - here: {' + a.Role + '} ' + (a.FunctionName ? '`' + a.FunctionName + '`' + (a.Line ? ' line ' + a.Line : '') : 'the file') + (a.Source === 'row' ? ' (' + a.Note + ')' : '')));
    others.forEach(a => L.push('  - also: ' + producer(a) + (a.Note ? ' — ' + a.Note : '')));
    if (!others.length) L.push('  - no other producer is declared');
  }
  return L;
}
module.exports = { has, answers, factOf, factsOf, lensFor, hoverLines, contextLines, place };
