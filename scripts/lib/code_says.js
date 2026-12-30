// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §T0b (`about` reads what the code SAYS). Witness: devtools/code-facts/tests/witness_about.js (W-ABOUT, rows S1 to S5).
//   Read its log after every run: exit code is not evidence.
// ISSUE:  `code-facts about floor hole` answered nothing the day after the stair's opening in the floor above was merged (bim-ootb #4441): the functions are named `stairHoles` and `hole`. A search by NAME misses
//         code whose name does not hold the words; what the code does is written in its comments, and the dictionary dropped them.
// WHAT:   reads, from the parser's own comment list (a comment inside a string is not one), TWO kinds of comment and nothing else:
//         `file`     = a file's header: its first comment that is not a licence line, with the comment lines directly under it (HEADER_LINES at most);
//         `function` = the block of comments that stands directly above a named function, or the comment at the end of a one-line function (the TIE rules of scripts/lib/ports.js, R6:
//                      one implementation). A comment in the middle of a function belongs to a step and is not read here.
//         One reader for scripts/gen_code_dict.js (the table CF_Says). Dev-side only; nothing here is named by a page, a loader or sw.js.
'use strict';
const path = require('path');
const PORTS = require('./ports.js');
const LICENCE = /Copyright|SPDX-License-Identifier/, HEADER_LINES = 6, HEADER_WITHIN = 8;

/** A block of comments as one line of text: the marks of a doc block and runs of blanks dropped. The whole text is kept (a word late in a long comment is still found); `about` shows a piece of it. */
const textOf = cs => cs.map(c => c.value.split('\n').map(l => l.replace(/^\s*\*+\s?/, '')).join(' ')).join(' ').replace(/\s+/g, ' ').trim();

/**
 * What one parsed file says about itself.
 * @param {object[]} comments  the parser's comment list (loc + range)
 * @param {{name:string,line:number,a:number,b:number}[]} functions  the named functions, as scripts/gen_code_dict.js lists them
 * @returns {{kind:string,line:number,fn:string,fnLine:number,text:string}[]}  the header first, then the functions in the order of their comments
 */
function read(src, comments, functions) {
  const list = comments || [], rows = [], T = PORTS.ties(src, list, functions), said = new Set();
  // the header: the first comment standing on its own line that is not a licence line (an empty `//` between is skipped), within the first HEADER_WITHIN lines
  let h = 0; while (list[h] && T.own(list[h]) && (LICENCE.test(list[h].value) || !list[h].value.trim())) h++;
  if (list[h] && T.own(list[h]) && list[h].loc.start.line <= HEADER_WITHIN) {
    const block = [list[h]]; let k = h;
    while (list[k + 1] && T.own(list[k + 1]) && list[k + 1].loc.start.line === list[k].loc.end.line + 1 && list[k + 1].loc.end.line - list[h].loc.start.line < HEADER_LINES) block.push(list[++k]);
    const text = textOf(block); if (text) rows.push({ kind: 'file', line: list[h].loc.start.line, fn: '', fnLine: 0, text });
  }
  for (let i = 0; i < list.length; i++) {
    const c = list[i]; let f = null, block = [c];
    if (T.own(c)) { const k = T.blockEnd(i); f = T.above(i); block = list.slice(i, k + 1); i = k; } else f = T.beside(c);
    if (!f || said.has(f.a)) continue;
    const text = textOf(block.filter(x => !LICENCE.test(x.value))); if (!text) continue;
    said.add(f.a); rows.push({ kind: 'function', line: block[0].loc.start.line, fn: f.name, fnLine: f.line, text });
  }
  return rows;
}

/** The rows as the dictionary's table; `modId` = file -> CF_Module_ID. Line = where the comment starts; FunctionLine = where its function starts (0 for a header). */
const COLS = ['CF_Says_ID', 'CF_Module_ID', 'Name', 'File', 'Line', 'FunctionName', 'FunctionLine', 'Kind', 'Text'];
function table(says, modId) {
  return (says || []).map((s, i) => ({ CF_Says_ID: i + 1, CF_Module_ID: modId.get(s.file), Name: s.fn || path.basename(s.file), File: s.file, Line: s.line, FunctionName: s.fn, FunctionLine: s.fnLine, Kind: s.kind, Text: s.text }));
}
/** The build's own line. */
function line(res) {
  const says = res.says || [], files = new Set(says.filter(s => s.kind === 'file').map(s => s.file)).size, fns = says.filter(s => s.kind === 'function').length, of = (res.functions || []).length;
  return `§CODE_DICT_SAYS app=${res.app} files=${(res.modules || []).length} with_a_header=${files} functions=${of} with_a_comment=${fns} pct=${of ? (100 * fns / of).toFixed(1) : '0.0'} chars=${says.reduce((n, s) => n + s.text.length, 0)}`;
}
module.exports = { read, table, line, COLS, textOf, HEADER_LINES, HEADER_WITHIN };
