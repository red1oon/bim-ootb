#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §CI-NEXT item 1 (D2). Issue: bim-ootb #4467.
//   Witness: devtools/code-facts/tests/witness_impact_gate.js (cases N*). Read the log after every run: exit code is not evidence.
// ISSUE: the witnesses over 120 s were run by no scheduled job, so one the gate does not ask for would be run by nobody.
// WHAT:  runs every witness of tests/nightly_heavy.json, one at a time, through devtools/code-facts/gate.js run(). One line each:
//        a §NIGHTLY_HEAVY_START line before each; then
//        PASS / FAIL / SKIP (SKIP = it judged nothing) <name> (<seconds> s) <its own verdict line>; last line §NIGHTLY_HEAVY … verdict=.
//        Records and full logs go to BIM_WITNESS_CACHE; with none set, a folder beside LOG (the night's run folder) or a temp folder:
//        never the shared store, where a session's run on its branch must stay.
// Usage: node tests/run_nightly_heavy.js [--list <file>] [--only <substring>]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
if (!process.env.BIM_WITNESS_CACHE) process.env.BIM_WITNESS_CACHE = process.env.LOG ? path.join(path.dirname(process.env.LOG), 'heavy') : fs.mkdtempSync(path.join(os.tmpdir(), 'nightly_heavy_'));
const arg = n => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : null; };
const ROOT = path.join(__dirname, '..'), GT = require(path.join(ROOT, 'devtools', 'code-facts', 'gate.js'));

let child = null;   // gate.run starts each witness in its own process group: a stop of this runner must take that group with it
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { if (child) { try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { try { child.kill('SIGKILL'); } catch (x) { /* ended */ } } } process.exit(1); });

(async () => {
  const list = arg('--list') || path.join(ROOT, 'tests', 'nightly_heavy.json'), only = arg('--only');
  const rows = (JSON.parse(fs.readFileSync(list, 'utf8')).witnesses || []).filter(w => !only || w.file.includes(only));
  const n = { PASS: 0, FAIL: 0, SKIP: 0 }; let at = 0;
  for (const w of rows) {
    console.log('§NIGHTLY_HEAVY_START n=' + (++at) + '/' + rows.length + ' witness=' + w.file + ' about_s=' + (w.seconds || '?'));   // each takes minutes: a person who starts this by hand sees at once what runs
    const [r] = await GT.run({ root: ROOT, witnesses: [w.file], tree: '', cwd: w.cwd, timeoutMs: Math.max(15 * 60, 3 * (w.seconds || 0)) * 1000, onChild: c => { child = c; } });
    const state = r.Verdict === 'PASS' ? 'PASS' : ['FAIL', 'TIMEOUT', 'HARNESS-FAIL'].includes(r.Verdict) ? 'FAIL' : 'SKIP'; n[state]++;
    console.log(state + '  ' + path.basename(w.file, '.js') + '  (' + r.Seconds + ' s, ' + r.Verdict + ') ' + String(r.Said).replace(/\s+/g, ' ').slice(0, 200));
  }
  const verdict = n.FAIL ? 'FAIL' : rows.length && n.PASS === rows.length ? 'PASS' : 'INCONCLUSIVE';
  console.log('§NIGHTLY_HEAVY listed=' + rows.length + ' pass=' + n.PASS + ' fail=' + n.FAIL + ' not_judged=' + n.SKIP + ' records=' + process.env.BIM_WITNESS_CACHE + ' verdict=' + verdict);
  process.exitCode = verdict === 'PASS' ? 0 : 1;
})().catch(e => { console.log('§NIGHTLY_HEAVY error=' + String(e.stack).slice(0, 600) + ' verdict=FAIL'); process.exitCode = 1; });
