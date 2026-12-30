// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §U1 (CF_Concept, asked). Witness: scripts/tests/witness_code_dict_concepts.js (W-CODE-DICT-CONCEPTS).
//   Read the log after every run: exit code is not evidence.
// ISSUE: a concept's chain (a room: Revit's category, the reader's rule, the IFC class, the Viewer's tables, a derived layer, the witnesses) was rows in a lane's JSON file that only that
//   lane's own script read. A person changing a file could not ask "which concept does this belong to", so a change at one stage was not seen as a change to the concept.
// WHAT:  the asking side of CF_Concept (the reader is scripts/lib/code_concepts.js). ONE lib for `code-facts context <file>`, `code-facts impact --changed` and the saved questions
//   `q @concept <name>`, `q @concepts-of <file>` (queries.json holds the same WHERE as OF_FILE below: the witness compares the two).
//   A file belongs to a concept when a row NAMES it (WhereFile), or when the dictionary says it WRITES one of the concept's tables (CF_TableAccess, read when asked: never copied).
'use strict';
const OF_FILE = "WhereFile=? OR (Kind='table' AND lower(ItemName) IN (SELECT TableName FROM CF_TableAccess WHERE File=? AND Mode<>'R'))";

/** Has this dictionary the table (one built before U1 has not)? */
function has(Q) { try { new Q('CF_Concept').setPageSize(1).list(); return true; } catch (e) { return false; } }
/** The rows of the concepts one file belongs to, each with how: `named` (a row names the file) or `writes <table>`. */
function ofFile(Q, file) {
  return new Q('CF_Concept', OF_FILE).setParameters(file, file).setSelectColumns('Concept', 'StageSeq', 'StageName', 'Kind', 'ItemName', 'WhereFile').setOrderBy('Concept, StageSeq, CF_Concept_ID').list()
    .map(r => ({ Concept: r.Concept, StageSeq: r.StageSeq, StageName: r.StageName, Kind: r.Kind, ItemName: r.ItemName, How: r.WhereFile === file ? 'named' : 'writes ' + r.ItemName }));
}
/** The chain of one concept, stage by stage; a table row carries its writers as the dictionary has them now. */
function chain(Q, concept) {
  const rows = new Q('CF_Concept', 'Concept=?').setParameters(concept).setSelectColumns('StageSeq', 'StageName', 'Kind', 'ItemName', 'WhereFile', 'Note', 'Source').setOrderBy('StageSeq, CF_Concept_ID').list();
  for (const r of rows) r.Writers = r.Kind !== 'table' ? [] : new Q('CF_TableAccess', "TableName=? AND Mode<>'R'").setParameters(String(r.ItemName).toLowerCase()).setSelectColumns('File', 'Line', 'FunctionName').setOrderBy('File, Line').list();
  return rows;
}
/** The concepts of a list of files -> [{ concept, files:[file], how:[…] }], by name. */
function ofFiles(Q, files) {
  const by = new Map();
  for (const f of files || []) for (const r of ofFile(Q, f)) { const e = by.get(r.Concept) || { concept: r.Concept, files: new Set(), how: new Set() }; by.set(r.Concept, e); e.files.add(f); e.how.add(r.StageName + (r.How === 'named' ? '' : ' (' + r.How + ')')); }
  return [...by.values()].sort((a, b) => (a.concept < b.concept ? -1 : 1)).map(e => ({ concept: e.concept, files: [...e.files].sort(), how: [...e.how].sort() }));
}
/** `impact --changed`: one line, or '' when no changed file belongs to a concept (or the dictionary has no such table). */
function changedLine(Q, files) {
  if (!has(Q)) return '';
  const c = ofFiles(Q, files); if (!c.length) return '';
  return '§IMPACT_CONCEPTS concepts=' + c.map(x => x.concept).join(',') + ' files=' + new Set(c.flatMap(x => x.files)).size + ' · ' + c.map(x => x.concept + ': ' + x.files.slice(0, 3).join(', ') + (x.files.length > 3 ? ' …' : '') + ' [' + x.how.join('; ') + ']').join(' · ') +
    ' · the whole chain: code-facts q @concept <name>';
}
/** `context <file>`: the lines of its CONCEPTS block (none: an empty list). */
function contextLines(Q, file) {
  return ofFiles(Q, [file]).map(x => '- `' + x.concept + '`: this file is in its chain at ' + x.how.join('; ') + ' · `code-facts q @concept ' + x.concept + '`');
}
module.exports = { OF_FILE, has, ofFile, chain, ofFiles, changedLine, contextLines };
