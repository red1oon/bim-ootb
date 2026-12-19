// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G6 + G7. Witnesses: devtools/code-facts/tests/witness_cf_query.js (Q12, Q13),
//   devtools/vscode/code-facts/tests/witness_codefacts_dict.js (D4). ONE implementation of the saved questions for the terminal (`code-facts q @name`) and the VS Code add-on.
// The starter list is queries.json beside this file; a person's own list is ~/.config/code-facts/queries.json (same shape; the person's name wins). An argument is put into the
// Query text as a quoted string, never as code. No dependency, no network, named by no page / sw.js.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
/** Every saved question: [{ name, what, example, query, from: 'repo' | 'yours' }]. Throws when the repo's own list cannot be read. */
function list() {
  const files = [path.join(__dirname, 'queries.json'), path.join(os.homedir(), '.config', 'code-facts', 'queries.json')], by = new Map();
  files.forEach((f, i) => { let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (i === 0) throw new Error('cannot read ' + f + ': ' + e.message); return; }
    (j.queries || []).forEach(q => { if (q && q.name && q.query) by.set(q.name, Object.assign({ from: i === 0 ? 'repo' : 'yours' }, q)); }); });
  return [...by.values()];
}
/** How many arguments a saved question takes ($1 … $9). */
function arity(q) { return Math.max(0, ...(String(q.query).match(/\$(\d)/g) || []).map(m => +m.slice(1))); }
/** The Query expression with the arguments put in as quoted strings. */
function expand(q, args) { return String(q.query).replace(/\$(\d)/g, (m, d) => JSON.stringify(String((args || [])[+d - 1]))); }
/** Run a Query expression (a person's own JS, or an expanded saved question) with `Query` bound to one database. */
function run(expr, BoundQuery) { return new Function('Query', '"use strict"; return (' + expr + ');')(BoundQuery); }
module.exports = { list, arity, expand, run };
