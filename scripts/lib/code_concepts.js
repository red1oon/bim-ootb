// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §U1 (CF_Concept). Witness: scripts/tests/witness_code_dict_concepts.js (W-CODE-DICT-CONCEPTS). Read its log after every run.
// ISSUE:  a concept (a room, a storey, a grid) lives in several stages: the source's category, a reader's rule, the IFC class, the Viewer's tables, a derived layer, the witnesses. A lane
//         keeps that chain as ROWS (the rvt lane: tools/rvt-readers/concepts.json), but the Code Dictionary did not read them: nobody could ask the code "which concepts does this file belong to".
// WHAT:   reads every TRACKED file named `concepts.json` whose shape is { stages: {n: name}, rows: [{ concept, stage, kind, name, where, note }] }. A file declares itself by its name and
//         shape (as a witness does by its PROVES: line): no path of any lane is written here. The rows are copied as they are. A table row's writers are NOT copied: they are the
//         dictionary's own rows (CF_TableAccess), joined when asked. A row without concept / stage / kind / name is reported, never dropped in silence
//         (a row of kind `none` says a stage has nothing for the concept: it needs no name).
//         Dev-side only (required by scripts/gen_code_dict.js); nothing here is named by a page, a loader or sw.js.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const NEED = ['concept', 'stage', 'kind', 'name'];

/** The tracked files named concepts.json (git's own list; not a git checkout: none, and said). */
function filesOf(root) {
  try { return cp.execFileSync('git', ['-C', root, 'ls-files', '-z', '--', 'concepts.json', '*/concepts.json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(f => path.basename(f) === 'concepts.json').sort(); } catch (e) { return null; }
}
/**
 * @param {string} root  the checkout
 * @param {string[]=} files  the files to read (default: git's list)
 * @returns {{files:string[], rows:object[], bad:{file:string,row:number,why:string}[], skipped:{file:string,why:string}[], noGit:boolean}}
 */
function read(root, files) {
  const list = files || filesOf(root), out = { files: [], rows: [], bad: [], skipped: [], noGit: !list };
  for (const f of list || []) {
    let d; try { d = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { out.skipped.push({ file: f, why: 'not JSON: ' + String(e.message).slice(0, 60) }); continue; }
    if (!d || !Array.isArray(d.rows) || !d.stages || typeof d.stages !== 'object') { out.skipped.push({ file: f, why: 'not a concept file (it needs "stages" and "rows")' }); continue; }
    out.files.push(f);
    d.rows.forEach((r, i) => {
      const miss = NEED.filter(k => r == null || r[k] == null || (r[k] === '' && !(k === 'name' && r.kind === 'none')));   // kind `none` = this stage has nothing for the concept, said in its note: it has no name
      if (miss.length) { out.bad.push({ file: f, row: i + 1, why: 'no ' + miss.join(', ') }); return; }
      if (d.stages[String(r.stage)] == null) { out.bad.push({ file: f, row: i + 1, why: 'stage ' + r.stage + ' is not in "stages"' }); return; }
      out.rows.push({ concept: String(r.concept), stage: +r.stage, stageName: String(d.stages[String(r.stage)]), kind: String(r.kind), name: String(r.name), where: String(r.where || ''), note: String(r.note || ''), source: f });
    });
  }
  return out;
}

/** The rows as the dictionary's table; `modId` = file -> CF_Module_ID (a row whose `where` is a file the dictionary reads is tied to it). */
const COLS = ['CF_Concept_ID', 'CF_Module_ID', 'Name', 'Concept', 'StageSeq', 'StageName', 'Kind', 'ItemName', 'WhereFile', 'Note', 'Source'];
function table(concepts, modId) {
  return ((concepts && concepts.rows) || []).map((r, i) => ({ CF_Concept_ID: i + 1, CF_Module_ID: modId.get(r.where) || null, Name: r.concept + ' ' + r.stage + ' ' + r.name, Concept: r.concept, StageSeq: r.stage, StageName: r.stageName,
    Kind: r.kind, ItemName: r.name, WhereFile: r.where, Note: r.note, Source: r.source }));
}
/** The build's own lines. */
function lines(concepts) {
  const c = concepts || { files: [], rows: [], bad: [], skipped: [], noGit: true };
  return [`§CODE_DICT_CONCEPTS files=${c.files.length} concepts=${new Set(c.rows.map(r => r.concept)).size} rows=${c.rows.length} bad=${c.bad.length} skipped=${c.skipped.length}${c.noGit ? ' (not a git checkout: no file list)' : ''}`]
    .concat(c.bad.map(b => `§CODE_DICT_CONCEPTS_BAD ${b.file} row=${b.row} why=${b.why}`), c.skipped.map(s => `§CODE_DICT_CONCEPTS_SKIPPED ${s.file} why=${s.why}`));
}
module.exports = { read, filesOf, table, lines, COLS, NEED };
