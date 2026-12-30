// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md T0. Witness: devtools/code-facts/tests/witness_about.js (W-ABOUT).
// ISSUE: "what do we already have about <word>?" must be one command where the code is read.
// WHAT:  the editor side of `code-facts about`: offers the word under the cursor, asks devtools/code-facts/about.js (the SAME lib), lists the
//        rows and opens the chosen one. `vscode` is passed in; no fact of its own. run(vscode, dictLoad, out, word?) -> the rows, or null.
'use strict';
const path = require('path');
async function run(vscode, dictLoad, out, word) {
  const st = await dictLoad(false);
  if (!st || !st.ok) { vscode.window.showInformationMessage('Code Facts: no Code Dictionary yet. Run "Code Facts: Build the Code Dictionary".'); return null; }
  const ed = vscode.window.activeTextEditor, at = ed && ed.document.getWordRangeAtPosition ? ed.document.getWordRangeAtPosition(ed.selection.active) : null;
  const asked = word || await vscode.window.showInputBox({ prompt: 'What do we already have about… (one or two words)', value: at ? ed.document.getText(at) : '' });
  if (!asked) return null;
  const AB = require(path.join(st.root, 'devtools', 'code-facts', 'about.js')), r = AB.search({ words: String(asked).split(/\s+/), Q: st.Query }), c = AB.cut(r.rows);
  out.appendLine(AB.line(r, c));
  if (!r.rows.length) { vscode.window.showInformationMessage('Code Facts: ' + r.why); return r.rows; }
  if (!vscode.window.showQuickPick) return r.rows;
  const pick = await vscode.window.showQuickPick(r.rows.map(x => ({ label: x.Name, description: x.Kind + ' · ' + x.File + (x.Line ? ':' + x.Line : ''), detail: x.Why, row: x })), { placeHolder: r.rows.length + ' rows about ' + r.words.join(' ') });
  if (pick && pick.row.File) await vscode.window.showTextDocument(vscode.Uri.file(path.join(st.root, pick.row.File)), { selection: new vscode.Range(Math.max(0, (pick.row.Line || 1) - 1), 0, Math.max(0, (pick.row.Line || 1) - 1), 0) });
  return r.rows;
}
module.exports = { run };
