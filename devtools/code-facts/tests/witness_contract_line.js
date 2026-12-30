#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CONTRACT-LINE (bim-compiler prompts/JASAD_ROADMAP.md §CI-NEXT item 5). Read the log after every run: exit code is not evidence.
// Verdict line: §CONTRACT_LINE_W pass= fail= verdict=PASS|FAIL.
// PROVES: scripts/gen_code_dict.js contractLines, devtools/code-facts/ratchets.json table_contract_undeclared
// ISSUE THIS PROVES OR DISPROVES: the ratchet ran the whole W-TABLE-CONTRACT witness (four apps, red controls) a second time beside CI's table-contract
//   job. It now reads §CODE_DICT_CONTRACT from the dictionary build; that number must be the witness's number, and must rise for an undeclared writer.
// POPULATION: a planted tree (one declared and one undeclared writer), then this repo. INDEPENDENT SIDE: the planted answer is typed here; on the repo,
//   W-TABLE-CONTRACT's own undeclared=, app by app (it builds each app alone and without schemas).
// RED CONTROL: R1 the planted undeclared writer must be counted and named.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_cline_'));
let pass = 0, fail = 0; const chk = (n, c, d) => { if (c) pass++; else fail++; console.log('§CONTRACT_LINE_W ' + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + d); };
const run = args => cp.spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout;
const numbers = (out, tag) => Object.fromEntries([...out.matchAll(new RegExp('^§' + tag + ' app=(\\w+) .*?\\bundeclared=(\\d+)', 'gm'))].map(m => [m[1], +m[2]]));
try {
  const tree = path.join(tmp, 'tree'), put = (f, t) => { fs.mkdirSync(path.dirname(path.join(tree, f)), { recursive: true }); fs.writeFileSync(path.join(tree, f), t); };
  put('viewer/a.js', "function saveA(db) { db.run('CREATE TABLE IF NOT EXISTS zz_one (id INTEGER)'); db.run('INSERT INTO zz_one (id) VALUES (?)', [1]); }\n");
  put('viewer/b.js', "function saveB(db) { db.run('INSERT INTO zz_one (id) VALUES (?)', [2]); }\n");
  put('viewer/modules.json', JSON.stringify({ modules: [{ file: 'viewer/a.js' }, { file: 'viewer/b.js' }] }));
  put('viewer/questions.json', JSON.stringify({ app: 'viewer', schema: 1, questions: [{ question: 'writes zz_one', owners: ['viewer/a.js'] }] }));
  const planted = run([path.join(ROOT, 'scripts', 'gen_code_dict.js'), '--root', tree, '--app', 'viewer', '--out', path.join(tmp, 'planted.db')]), p = numbers(planted, 'CODE_DICT_CONTRACT');
  chk('R1 RED the planted undeclared writer is counted and named; the declared one is not', p.viewer === 1 && /UNDECLARED writer: viewer\/b\.js writes zz_one\./.test(planted) && !/UNDECLARED writer: viewer\/a\.js/.test(planted), 'undeclared=' + p.viewer);
  const buildOut = run([path.join(ROOT, 'scripts', 'gen_code_dict.js'), '--out', path.join(tmp, 'real.db')]); fs.writeFileSync(path.join(tmp, 'real.log'), buildOut);
  const built = numbers(buildOut, 'CODE_DICT_CONTRACT');
  const contractOut = run([path.join(ROOT, 'scripts', 'tests', 'witness_table_contract.js')]), judged = numbers(contractOut, 'TABLE_CONTRACT');
  const apps = Object.keys(judged).sort(), writers = (out, tag) => Object.fromEntries([...out.matchAll(new RegExp('^§' + tag + ' app=(\\w+) .*?\\bwriters=(\\d+)', 'gm'))].map(m => [m[1], +m[2]]));
  const realOut = fs.readFileSync(path.join(tmp, 'real.log'), 'utf8'), bw = writers(realOut, 'CODE_DICT_CONTRACT'), jw = writers(contractOut, 'TABLE_CONTRACT');
  chk('V3 the two count the same writers, app by app (the undeclared numbers alone could both be 0)', apps.every(a => bw[a] > 0 && bw[a] === jw[a]), 'build=' + JSON.stringify(bw) + ' witness=' + JSON.stringify(jw));
  chk('V1 on this repo the build\'s line holds the witness\'s own number for every app', apps.length === 4 && Object.keys(built).sort().join() === apps.join() && apps.every(a => built[a] === judged[a]), 'build=' + JSON.stringify(built) + ' witness=' + JSON.stringify(judged));
  const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'devtools', 'code-facts', 'ratchets.json'), 'utf8')).ratchets.find(x => x.name === 'table_contract_undeclared');
  chk('V2 the gated ratchet reads that line from the dictionary build', !!r && r.gate === true && r.sum === true && /gen_code_dict\.js/.test(r.how) && [...planted.matchAll(new RegExp(r.read, 'gm'))].map(m => +m[1]).join() === '1', 'how=' + (r && r.how));
} catch (e) { chk('ERROR', false, String(e.stack).slice(0, 600)); }
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* the janitor takes it */ }
console.log('§CONTRACT_LINE_W pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE'));
process.exit(fail ? 1 : 0);
