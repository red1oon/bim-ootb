// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §R6. Witness: scripts/tests/witness_code_dict_ports.js (W-CODE-DICT-PORTS). Read its log after every run.
// ISSUE: a comment cites the Java line a function is a port of (`MInvoice.java:1234`) and nobody could click it.
// WHAT:  the citations of the open text (the dictionary's own reader, scripts/lib/ports.js of the open folder) as links into a legacy iDempiere checkout, and the hover that says
//        what the link is, or why there is none. No `vscode` here: extension.js does the wiring. Read-only, no network.
'use strict';
const path = require('path');
let reader = null, readerRoot = null, last = { text: null, rows: [] };
/** The citations of a text, 0-based line; [] when it does not parse (mid-edit) or this folder has no parser. */
function citations(root, text) {
  if (readerRoot !== root) { readerRoot = root; reader = null; last.text = null; try { const P = require(path.join(root, 'scripts', 'lib', 'ports.js')), E = require(require(path.join(root, 'witness_kit', 'paths.js')).nodeModule('espree')); reader = t => P.ofText(E, t) || []; } catch (e) { /* no parser here: no links */ } }
  if (!reader) return [];
  if (last.text !== text) last = { text, rows: text.indexOf('.java:') < 0 ? [] : reader(text) };
  return last.rows;
}
const lib = root => require(path.join(root, 'devtools', 'code-facts', 'ports.js'));
/** The links of a text: [{ line, col, endCol, abs, javaLine, tip }], 1-based lines. None without a checkout, and none for a citation the checkout does not hold. */
function links(root, text, legacyRoot) {
  if (!legacyRoot) return [];
  const L = lib(root).legacy(legacyRoot); if (!L.ok) return [];
  return citations(root, text).map(c => ({ c, p: L.place(c.cls, c.path, c.from, c.to) })).filter(x => x.p.ok)
    .map(({ c, p }) => ({ line: c.line, col: c.col, endCol: c.endCol, abs: p.file, javaLine: c.from, tip: 'Open ' + c.cls + '.java at line ' + c.from }));
}
/** The hover on a citation (markdown), or null when the position is on none. line is 1-based. */
function hover(root, text, line, ch, legacyRoot) {
  const c = citations(root, text).find(x => x.line === line && x.col <= ch && ch <= x.endCol); if (!c) return null;
  const P = lib(root), head = '**' + c.cls + '.java:' + c.from + (c.to !== c.from ? '-' + c.to : '') + '** · the legacy Java source this is a port of';
  if (!legacyRoot) return head + '\n\nNo link: fill the setting `' + P.SETTING + '` with the path of an iDempiere source checkout.';
  const L = P.legacy(legacyRoot); if (!L.ok) return head + '\n\nNo link: ' + L.why + ' (setting `' + P.SETTING + '`).';
  const p = L.place(c.cls, c.path, c.from, c.to); if (!p.ok) return head + '\n\nNo link: ' + p.why + '.';
  return head + '\n\n' + (p.methods.length ? 'in `' + p.methods.map(m => c.cls + '.' + m).slice(0, 3).join('`, `') + '`' : 'in no method (a field, a class line or a javadoc)');
}
module.exports = { citations, links, hover };
