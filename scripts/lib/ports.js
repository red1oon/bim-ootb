// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §R6 (CF_Port). Witness: scripts/tests/witness_code_dict_ports.js (W-CODE-DICT-PORTS). Read its log after every run.
// ISSUE:  this code is a port of iDempiere and cites its Java source at each port (`MInvoice.java:1234`), but nothing read those lines: nobody could ask where a Java method is here.
// WHAT:   reads the citations out of a file's COMMENTS (the parser's own comment list; a citation inside a string is not one) and ties each to a function. One reader for
//         scripts/gen_code_dict.js (the table CF_Port) and the VS Code add-on (the links). Dev-side only; nothing here is named by a page, a loader or sw.js.
// FORM:   [<path>/]<Class>.java:<line>[-<line>]. Every other mention is counted by why it is no row, never guessed:
//         no_line = the class alone · other_form = a line written another way (`X.java :12`, `X.java L12`) · more_lines = a row whose text goes on with further lines (`X.java:12, :40`): the first is the row.
// TIE:    1 `above`: the comment block stands directly above a function (no blank line, no code between; the next line starts that function) · 2 `beside`: it stands at the end of
//         a line that is one whole function · 3 `in`: else the innermost NAMED function that holds the comment · 4 else no function (FunctionName is empty): a file header, top-level code.
'use strict';

const CITE = /(?<![\w$])((?:[\w.$~-]+\/)*)([A-Za-z_$][\w$]*)\.java(?![\w$])(?::(\d+)(?:-(\d+))?)?/g;
const OTHER = /^(?:\s*[:(]\s*~?|\s+)L?\d+(?!\w|\s*(?:LOC|lines))/;                  // after `.java`: a line number in another form
const MORE = /^\s*(?:[,\/&+]|and\b)\s*:?\d/;                                          // after a citation: further lines of the same class

/** The citations in one comment's text: [{ index, length, path, cls, from, to }], and the other mentions counted into `stats`. */
function inComment(text, stats) {
  const hits = []; let m; CITE.lastIndex = 0;
  while ((m = CITE.exec(text))) {
    const rest = text.slice(m.index + m[0].length, m.index + m[0].length + 24);
    if (m[3] == null) { if (stats) stats[OTHER.test(rest) ? 'other_form' : 'no_line']++; continue; }
    if (stats && MORE.test(rest)) stats.more_lines++;
    hits.push({ index: m.index, length: m[0].length, path: m[1], cls: m[2], from: +m[3], to: +(m[4] || m[3]) });
  }
  return hits;
}
const newStats = () => ({ no_line: 0, other_form: 0, more_lines: 0 });

/**
 * The citations of one parsed file.
 * @param {object[]} comments  the parser's comment list (loc + range)
 * @param {{name:string,line:number,a:number,b:number}[]} functions  the named functions, as scripts/gen_code_dict.js lists them
 * @returns {{rows:{line:number,col:number,endCol:number,path:string,cls:string,from:number,to:number,fn:string,fnLine:number,tie:string}[], stats:object}}
 */
/** The TIE rules above, for one parsed file (also used by scripts/lib/code_says.js, JASAD T0b: ONE implementation of "this comment stands above that function").
 *  -> { own(c), blockEnd(i), above(i), beside(c) } over `list` = the parser's comment list. */
function ties(src, list, functions) {
  const lineAt = src.split('\n');
  const own = c => !lineAt[c.loc.start.line - 1].slice(0, c.loc.start.column).trim();   // nothing but blanks before it on its line
  const blockEnd = i => { let k = i; while (list[k + 1] && own(list[k + 1]) && list[k + 1].loc.start.line === list[k].loc.end.line + 1) k++; return k; };   // the last comment of the block list[i] is in
  const above = i => {   // the function the block of comments that holds list[i] stands directly above, or null
    if (!own(list[i])) return null;
    const k = blockEnd(i);
    const end = list[k].loc.end, sameLine = lineAt[end.line - 1].slice(end.column).trim() !== '', L = sameLine ? end.line : end.line + 1;
    let best = null;
    for (const f of functions || []) if (f.line === L && f.a >= list[k].range[1] && (!best || f.a < best.a)) best = f;
    return best && !/[({,;?]/.test(src.slice(list[k].range[1], best.a)) ? best : null;    // the line starts this function; it is not an argument inside another statement
  };
  const beside = c => { const L = c.loc.start.line, from = c.range[0] - c.loc.start.column; if (own(c)) return null;   // `function f() { … }   // X.java:12`
    return (functions || []).filter(f => f.line === L && f.a >= from && f.b <= c.range[0] && !/[({,;?]/.test(src.slice(from, f.a)) && !/[^\s;,)}\]]/.test(src.slice(f.b, c.range[0]))).sort((x, y) => x.a - y.a)[0] || null; };
  return { own, blockEnd, above, beside };
}
function read(src, comments, functions) {
  const stats = newStats(), rows = [], list = comments || [], { above, beside } = ties(src, list, functions);
  list.forEach((c, i) => {
    if (c.value.indexOf('.java') < 0) return;
    const hits = inComment(c.value, stats); if (!hits.length) return;
    let tie = 'above', f = above(i);
    if (!f && (f = beside(c))) tie = 'beside';
    if (!f) { tie = 'in'; for (const x of functions || []) if (x.a <= c.range[0] && c.range[0] < x.b && (!f || x.a >= f.a)) f = x; }
    for (const h of hits) {
      const before = c.value.slice(0, h.index), nl = before.lastIndexOf('\n'), line = c.loc.start.line + (before.match(/\n/g) || []).length;
      const col = nl < 0 ? c.loc.start.column + 2 + h.index : h.index - nl - 1;            // 2: the comment's own opening mark
      rows.push({ line, col, endCol: col + h.length, path: h.path, cls: h.cls, from: h.from, to: h.to, fn: f ? f.name : '', fnLine: f ? f.line : 0, tie: f ? tie : '' });
    }
  });
  return { rows, stats };
}

/** The citations of a file's text, untied (the add-on's links): rows as read(), or null when the text does not parse. `espree` = the parser module. */
function ofText(espree, src) {
  for (const sourceType of ['script', 'module']) {
    try { const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType, loc: true, range: true, comment: true }); return read(src, ast.comments, []).rows; } catch (e) { /* the other kind, or it does not parse */ }
  }
  return null;
}

/** The rows as the dictionary's table; `modId` = file -> CF_Module_ID. */
const COLS = ['CF_Port_ID', 'CF_Module_ID', 'Name', 'File', 'Line', 'FunctionName', 'FunctionLine', 'Tie', 'JavaClass', 'JavaLine', 'JavaEndLine', 'JavaPath'];
function table(ports, modId) {
  return (ports || []).map((p, i) => ({ CF_Port_ID: i + 1, CF_Module_ID: modId.get(p.file), Name: p.cls + '.java:' + p.from + (p.to !== p.from ? '-' + p.to : ''), File: p.file, Line: p.line, FunctionName: p.fn, FunctionLine: p.fnLine, Tie: p.tie,
    JavaClass: p.cls, JavaLine: p.from, JavaEndLine: p.to, JavaPath: p.path }));
}
const addStats = (a, b) => { const s = newStats(); for (const k of Object.keys(s)) s[k] = ((a || {})[k] || 0) + ((b || {})[k] || 0); return s; };
/** The build's own line. */
function line(res) {
  const p = res.ports || [], s = res.portStats || newStats(), tie = t => p.filter(x => x.tie === t).length;
  return `§CODE_DICT_PORT app=${res.app} citations=${p.length} files=${new Set(p.map(x => x.file)).size} classes=${new Set(p.map(x => x.cls)).size} tied=${p.length - tie('')} (above=${tie('above')} beside=${tie('beside')} in=${tie('in')}) no_function=${tie('')} not_a_row=${s.no_line + s.other_form} (no_line=${s.no_line} other_form=${s.other_form}) more_lines=${s.more_lines}`;
}
module.exports = { CITE, inComment, ties, read, ofText, table, COLS, newStats, addStats, line };
