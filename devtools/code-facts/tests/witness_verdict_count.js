#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-VERDICT-COUNT (bim-compiler prompts/JASAD_ROADMAP.md §CI-NEXT item 2, V1; bim-ootb #4469). Read the log after every run: exit code is not evidence.
// Verdict line: §VERDICT_COUNT_W pass= fail= verdict=PASS|FAIL.
// PROVES: scripts/count_witness_verdicts.js which witnesses state a verdict, devtools/code-facts/ratchets.json the gated line
// ISSUE THIS PROVES OR DISPROVES: 1,015 witnesses print no verdict line and nothing counted them; a count that reads comments or misses a shared helper
//   would let a new silent witness pass the gate, or block a good one.
// POPULATION: planted witnesses in a temp folder, one per case; then this repo. INDEPENDENT SIDE: the answer of each case is typed here.
// RED CONTROL: R1 a text search over the raw file says the comment-only witness has a verdict; the counter must say it has none.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..', '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_verd_'));
const C = require(path.join(ROOT, 'scripts', 'count_witness_verdicts.js'));
let pass = 0, fail = 0; const chk = (n, c, d) => { if (c) pass++; else fail++; console.log('§VERDICT_COUNT_W ' + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + d); };
const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), t); };
try {
  put('witness_kit/contract.js', "module.exports = n => console.log('§' + n + '_VERDICT ' + 'PASS');\n");
  put('app/tests/_kit.js', "module.exports = v => console.log('§K verdict=' + v);\n");
  const has = {
    'app/tests/witness_literal.js': "console.log('§A n=1 verdict=PASS');\n",
    'app/tests/witness_template.js': "const v = 'FAIL'; console.log(`§B verdict=${v}`);\n",
    'app/tests/witness_helper.js': "require('./_kit')('PASS');\n",
    'app/tests/witness_joined.js': "const path = require('path'), R = path.join(__dirname, '..', '..'); require(path.join(R, 'witness_kit', 'contract.js'))('X');\n",
    'app/tests/witness_return.js': "if (process.env.SKIP) return;\nconsole.log('§C verdict=PASS');\n"
  }, none = {
    'app/tests/witness_comment.js': "// it prints verdict=PASS when green\nconsole.log('§D done');\n",
    'app/tests/witness_words.js': "console.log('ALL PASS');\n",
    'app/tests/witness_borrows.js': "require('./witness_literal.js'); console.log('done');\n",
    'app/tests/witness_package.js': "require('fs'); console.log('done');\n",
    'app/tests/witness_broken.js': "console.log('§E verdict=PASS'\n"
  };
  Object.entries(Object.assign({}, has, none)).forEach(([f, t]) => put(f, t));
  const r = C.count(tmp), wrongly = Object.keys(has).filter(f => r.without.includes(f)), missed = Object.keys(none).filter(f => !r.without.includes(f));
  chk('V1 a string that states a verdict counts, from the file, a template, a helper, a joined require, after a top-level return', r.witnesses.length === 10 && !wrongly.length, 'witnesses=' + r.witnesses.length + ' counted silent though they state one: ' + (wrongly.join(',') || 'none'));
  chk('V2 a comment, PASS words, another witness\'s verdict, a package and a file that does not parse do not count', !missed.length && r.unparsed.join() === 'app/tests/witness_broken.js', 'counted as stating one: ' + (missed.join(',') || 'none') + ' unparsed=' + r.unparsed.join());
  chk('R1 RED a text search says the comment-only witness states a verdict; the counter says it does not', /verdict=/.test(none['app/tests/witness_comment.js']) && r.without.includes('app/tests/witness_comment.js'), 'search=Y counter=silent');
  const real = C.count(ROOT), line = JSON.parse(fs.readFileSync(path.join(ROOT, 'devtools', 'code-facts', 'ratchets.json'), 'utf8')).ratchets.find(x => x.name === 'witnesses_without_a_verdict_line');
  chk('V3 this repo: judged, the gated ratchet holds its number, direction down, and the count is not above it', real.witnesses.length > 1000 && !!line && line.gate === true && line.direction === 'down' && real.without.length <= line.value, 'witnesses=' + real.witnesses.length + ' without=' + real.without.length + ' baseline=' + (line && line.value));
  chk('V4 this witness and the other witnesses of the lane state theirs', ['devtools/code-facts/tests/witness_verdict_count.js', 'devtools/code-facts/tests/witness_impact_gate.js'].every(f => real.witnesses.includes(f) && !real.without.includes(f)), 'checked=2');
} catch (e) { chk('ERROR', false, String(e.stack).slice(0, 600)); }
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* the janitor takes it */ }
console.log('§VERDICT_COUNT_W pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE'));
process.exit(fail ? 1 : 0);
