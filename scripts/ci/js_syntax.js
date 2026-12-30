#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — CI's "JS syntax check", made real (bim-compiler prompts/JASAD_ROADMAP.md letter W3, F6). Witness: scripts/tests/witness_js_syntax.js (W-JS-SYNTAX).
//   Read the § line after every run: an exit code is not evidence.
// ISSUE: the step was `find viewer modeller -name '*.js' ! -path '*/lib/*' -exec node --check {} +`. `node --check a.js b.js` checks a.js ONLY (the rest are its arguments), and
//   `-exec … {} +` hands node hundreds of files at once: the step was green whatever stood in all but the first file of each batch (measured 2026-12-30: a file holding
//   `var b = ;` as the second argument, exit 0). Checked one by one, two files failed for another reason: they are ES-module workers, which `node --check` reads as scripts.
// WHAT:  every *.js under the folders given (not under a lib/ or node_modules/ folder), each ONE file at a time, by the same rule as the add-on's Check
//   (devtools/vscode/code-facts/lib/ship.js syntaxOf: a classic script, else an ES module). Prints one line per failure and
//   §JS_SYNTAX dirs= files= scripts= modules= asked_in_a_child= failed= seconds= verdict=PASS|FAIL|INCONCLUSIVE (no file judged = INCONCLUSIVE, never PASS). Exit 1 unless PASS.
// USE:   node scripts/ci/js_syntax.js viewer modeller        (--root <dir> for another tree)
'use strict';
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const ROOT = path.resolve(opt('--root') || path.join(__dirname, '..', '..'));
const dirs = argv.filter((a, i) => !/^--/.test(a) && !/^--root$/.test(argv[i - 1] || ''));
const S = require(path.join(__dirname, '..', '..', 'devtools', 'vscode', 'code-facts', 'lib', 'ship.js'));

function walk(rel, out) {
  let ents = []; try { ents = fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true }); } catch (e) { return out; }
  for (const e of ents.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const r = rel + '/' + e.name;
    if (e.isDirectory()) { if (e.name !== 'lib' && e.name !== 'node_modules') walk(r, out); } else if (e.isFile() && /\.js$/.test(e.name)) out.push(r);
  }
  return out;
}
const files = dirs.flatMap(d => walk(d.replace(/\/+$/, ''), [])), t0 = Date.now();
if (!dirs.length || !files.length) { console.log(`§JS_SYNTAX dirs=${dirs.join(',') || '-'} files=0 verdict=INCONCLUSIVE (no .js file under the folders given: nothing was judged)`); process.exit(1); }
// one file at a time. First the parser of this very node, in this process (new vm.Script compiles and runs nothing): milliseconds a file. A file it refuses
// is then given the WHOLE rule in a child process (syntaxOf: `node --check <file>`, which also allows what a node script may hold, else an ES module), so the
// verdict of a file is the rule's, never the short cut's.
const vm = require('vm'); let scripts = 0, modules = 0, asked = 0; const bad = [];
for (const f of files) {
  let ok = false; try { new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }); ok = true; } catch (e) { ok = false; }
  if (ok) { scripts++; continue; }
  asked++; const r = S.syntaxOf(ROOT, f);
  if (r.ok) { if (r.kind === 'module') modules++; else scripts++; } else bad.push({ f, kind: r.kind, msg: r.msg });
}
bad.forEach(b => console.log(`§JS_SYNTAX_FAIL file=${b.f} read_as=${b.kind} error=${JSON.stringify(b.msg.slice(0, 240))}`));
console.log(`§JS_SYNTAX dirs=${dirs.join(',')} files=${files.length} scripts=${scripts} modules=${modules} asked_in_a_child=${asked} failed=${bad.length} seconds=${((Date.now() - t0) / 1000).toFixed(1)} verdict=${bad.length ? 'FAIL' : 'PASS'}`);
process.exit(bad.length ? 1 : 0);
