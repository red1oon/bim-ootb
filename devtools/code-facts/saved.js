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
function arity(q) { return Math.max(0, ...(String(q.query).match(/\$(\d)/g) || []).map(m => +m.slice(1))) - (q.optional || 0); }   // `optional`: the last N arguments may be left out (put in as '')
/** The Query expression with the arguments put in as quoted strings. */
function expand(q, args) { return String(q.query).replace(/\$(\d)/g, (m, d) => JSON.stringify(String((args || [])[+d - 1] ?? ''))); }
/** Does the expression ask the Application Dictionary (JASAD V1)? It names AD.<something>, or a Query on a table that is not a CF_ table. */
function needsAd(expr) { const t = String(expr); if (/\bAD\s*\./.test(t)) return true; const re = /\bQuery\s*\(\s*(["'])([A-Za-z_][A-Za-z0-9_]*)\1/g; let m; while ((m = re.exec(t))) if (!/^CF_/i.test(m[2])) return true; return false; }
const NO_AD = 'this question asks the Application Dictionary: ask it in a terminal (node devtools/code-facts/code-facts.js q …), where the kernel is started for it';
/** Run a Query expression (a person's own JS, or an expanded saved question) with `Query` bound to one database, and `AD` (devtools/code-facts/ad_ref.js api()) when the caller has
 *  opened the Application Dictionary; without it, a question that names AD says where to ask instead of failing on an undefined name.
 *  `PORTS` (JASAD R6: devtools/code-facts/ports.js api()) = the questions on the legacy Java citations; opt.legacy = a legacy checkout, else $CODE_FACTS_LEGACY, else none. */
function run(expr, BoundQuery, AD, opt) {
  const ad = AD || new Proxy({}, { get: function () { return function () { throw new Error(NO_AD); }; } });
  const ports = /\bPORTS\s*\./.test(String(expr)) ? require('./ports.js').api(BoundQuery, (opt && opt.legacy) || process.env.CODE_FACTS_LEGACY || '') : null;
  return new Function('Query', 'AD', 'PORTS', '"use strict"; return (' + expr + ');')(BoundQuery, ad, ports);
}
module.exports = { list, arity, expand, run, needsAd, NO_AD };
