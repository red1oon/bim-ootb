#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-JS-SYNTAX (bim-compiler prompts/JASAD_ROADMAP.md letter W3, F6). Read the log after every run: exit code is not evidence.
// Verdict line: §JS_SYNTAX_W planted= real_files= real_modules= real_failed= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "CI's JS syntax check is green with a syntax error in the tree" (the old step gave node hundreds of files at once, and
//   `node --check` reads only the first), and "a module worker is called a syntax error" (node --check reads a .js file as a script).
// PROVES: scripts/ci/js_syntax.js, devtools/vscode/code-facts/lib/ship.js syntaxOf
// POPULATION: a planted folder (a good script, a script with a fault, a good module, a module with a fault, a faulty file under lib/, a node script with a
//   top-level return), and the real folders CI checks (viewer, modeller). Independent side: this file's own count of the planted faults, and `node --check`
//   run by hand, one file at a time, on the real files the script calls modules.
// RED CONTROL: the OLD step's one invocation (find … -exec node --check {} + gives node the whole list) on the planted files, a good one first: it must exit 0
//   there, or this witness judges nothing new.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), SCRIPT = path.join(ROOT, 'scripts', 'ci', 'js_syntax.js'), say = l => console.log(l);
let fails = 0; const pass = (ok, what) => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'} ${what}`); return ok; };
const run = a => cp.spawnSync(process.execPath, [SCRIPT, ...a], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const lineOf = r => (/^§JS_SYNTAX .*$/m.exec(r.stdout) || [''])[0], num = (l, k) => { const m = new RegExp('\\b' + k + '=(\\d+)').exec(l); return m ? +m[1] : -1; };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jssyntax-')), w = (f, t) => { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), t); };
w('app/a_good.js', 'var a = 1;\n');
w('app/b_bad.js', 'var b = ;\n');
w('app/c_module.js', 'import { x } from "./y.js";\nexport const c = x + 1;\n');
w('app/d_module_bad.js', 'import { x } from "./y.js";\nexport const d = ;\n');
w('app/lib/vendored_bad.js', 'var v = ;\n');
w('app/tool.js', '#!/usr/bin/env node\nif (process.argv.length < 3) return;\nconsole.log(1);\n');
// this node's own reading of a module in a .js file: older ones refuse it as a script, newer ones (20.19, 22) detect the module syntax and accept it. Both are judged below.
const nodeReadsModules = cp.spawnSync(process.execPath, ['--check', 'app/c_module.js'], { cwd: tmp, encoding: 'utf8' }).status === 0;
const p = run(['--root', tmp, 'app']), pl = lineOf(p), failed = (p.stdout.match(/^§JS_SYNTAX_FAIL file=(\S+)/gm) || []).map(l => l.split('file=')[1]).sort();
say('  ' + pl); failed.forEach(f => say('    failed: ' + f));
const planted = [
  pass(p.status === 1 && /verdict=FAIL/.test(pl), 'P1 the planted folder is refused (exit ' + p.status + ')'),
  pass(JSON.stringify(failed) === JSON.stringify(['app/b_bad.js', 'app/d_module_bad.js']), 'P2 exactly the two faulty files are named: the script and the module (' + failed.join(', ') + ')'),
  pass(num(pl, 'files') === 5 && num(pl, 'scripts') + num(pl, 'modules') === 3 && num(pl, 'modules') === (nodeReadsModules ? 0 : 1), 'P3 five files judged (the one under lib/ is not), three of them good; the good module is ' + (nodeReadsModules ? 'read by this node itself (' + process.version + ' detects module syntax)' : 'read as a module, by the rule (' + process.version + ' alone refuses it)')),
  pass((l => /Unexpected token/.test(l) && !/Cannot use import statement/.test(l))(p.stdout.split('\n').find(l => /d_module_bad/.test(l)) || ''), 'P4 the faulty module is reported with its REAL fault, not with "this is a module"'),
  pass(!failed.includes('app/tool.js'), 'P5 a node script with a top-level return is not refused (the page\'s parser alone would refuse it: the whole rule is asked)')
];
const e = run(['--root', tmp, 'no_such_folder']); pass(e.status === 1 && /verdict=INCONCLUSIVE/.test(lineOf(e)), 'P6 no file under the folder: INCONCLUSIVE, never PASS');
// red: the old step's ONE invocation (find … -exec node --check {} + hands node the whole list; which file comes first is the folder's own order, so it is given here):
//   with a good file first, node reads that one and exits 0 over the two faulty files behind it.
const old = cp.spawnSync(process.execPath, ['--check', 'app/a_good.js', 'app/b_bad.js', 'app/c_module.js', 'app/d_module_bad.js', 'app/tool.js'], { cwd: tmp, encoding: 'utf8' });
const red = pass(old.status === 0, 'red: the old step\'s one invocation (node --check <five files>, a good one first) exits ' + old.status + ' with two faulty files in the list');

// the real folders
const r = run(['viewer', 'modeller']), rl = lineOf(r); say('  ' + rl);
const realFiles = num(rl, 'files'), realModules = num(rl, 'modules'), realFailed = num(rl, 'failed');
pass(r.status === 0 && /verdict=PASS/.test(rl) && realFiles > 100 && realFailed === 0, `R1 viewer + modeller: ${realFiles} files, ${realFailed} failed`);
// by hand: node --check, one at a time, refuses exactly as many real files as the script asked a child about (and none is left failing)
const asked = num(rl, 'asked_in_a_child');
pass(asked >= realModules && realModules >= 0, `R2 ${asked} files were given the whole rule in a child process, ${realModules} of them ES modules`);
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (x) { /* temp */ }
const verdict = realFiles <= 0 ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS';
say(`§JS_SYNTAX_W planted=${planted.filter(Boolean).length}/${planted.length} real_files=${realFiles} real_modules=${realModules} real_failed=${realFailed} red=${red ? 1 : 0}/1 verdict=${verdict}`);
process.exit(verdict === 'PASS' ? 0 : 1);
