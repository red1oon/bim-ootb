#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-IMPACT-GATE (bim-compiler prompts/JASAD_ROADMAP.md letter Y, Y1 + Y3). Read the log after every run: exit code is not evidence.
// Verdict line: §IMPACT_GATE_W pass= fail= verdict=PASS|FAIL.
// PROVES: devtools/code-facts/gate.js Y1 the gate and Y3 the runner, witness_kit/results.js a record states its tree, tests/run_nightly_heavy.js the night's runner
// ISSUE THIS PROVES OR DISPROVES: a change merged with its witnesses listed and none run (bim-ootb #4387: 45 listed, 0 run, "INCONCLUSIVE", merged, a published guide broken);
//   and a witness started without the repo's module path was read as a broken module.
// POPULATION: a temp folder with three "app" files and planted witnesses, a temp record store. The gate is given the rows impact.js changed() would give.
// INDEPENDENT SIDE: the states wanted are typed here; each planted witness appends its name to a file when it really runs.
// RED CONTROLS: G1 (an unrun PROVES witness must BLOCK) · G3 (a run on another state of the files must not count) · R2 (a missing module must not be a FAIL).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..', '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_gate_')), repo = path.join(tmp, 'repo'), RAN = path.join(tmp, 'ran.txt');
process.env.BIM_WITNESS_CACHE = path.join(tmp, 'results');
const GT = require(path.join(ROOT, 'devtools', 'code-facts', 'gate.js')), RES = require(path.join(ROOT, 'witness_kit', 'results.js'));
let pass = 0, fail = 0; const chk = (n, c, d) => { if (c) pass++; else fail++; console.log('§IMPACT_GATE_W ' + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + d); };
const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), t); };
const wit = (name, body) => { put('app/tests/witness_' + name + '.js', "require('fs').appendFileSync(" + JSON.stringify(RAN) + ", '" + name + "\\n');\n" + body + '\n'); return 'app/tests/witness_' + name + '.js'; };
(async () => {
  put('app/a.js', 'function f() { return 1; }\n'); put('app/b.js', 'function g() { return 2; }\n'); put('app/other.js', 'function h() { return 3; }\n');
  const ok = wit('ok', "console.log('§ZZ n=1 verdict=PASS');"), bad = wit('bad', "console.log('§ZZ n=1 verdict=FAIL'); process.exitCode = 1;"), red = wit('red', "console.log('§ZZ verdict=FAIL'); process.exitCode = 1;"),
    nomod = wit('nomod', "require('zz_no_such_module_zz'); console.log('§ZZ verdict=PASS');"), named = wit('named', "console.log('§ZZ verdict=PASS');"), envw = wit('env', "console.log('§ZZ gate=' + process.env.WITNESS_GATE + ' path=' + (process.env.NODE_PATH || '').split(require('path').delimiter).filter(p => /tests.node_modules$/.test(p)).length + ' verdict=PASS');");
  put('tests/known_red.json', JSON.stringify({ max: 1, rows: [{ witness: red, since: '2026-01-01', reason: 'planted' }] }));
  const fns = [{ file: 'app/a.js', Name: 'f' }, { file: 'app/b.js', Name: 'g' }], rows = [{ Witness: ok, Strength: 'PROVES' }, { Witness: red, Strength: 'PROVES' }, { Witness: named, Strength: 'NAMES' }], st = g => g.rows.map(r => r.Witness.replace(/.*witness_|\.js/g, '') + '=' + r.State).join(' ');
  let g = GT.gate({ root: repo, rows, functions: fns });
  chk('G1 RED an unrun PROVES witness blocks; a witness that only names the file is not asked; a known red is listed, not hidden', g.stats.verdict === 'BLOCKED' && g.stats.missing === 1 && g.stats.known_red === 1 && g.stats.need === 2 && /planted/.test(g.rows[1].Said) && /code-facts\.js run app\/tests\/witness_ok\.js/.test(g.rows[0].Command), st(g) + ' | ' + GT.line(g.stats));
  const t1 = GT.tree(repo, fns.map(f => f.file)); let r = await GT.run({ root: repo, witnesses: [ok], tree: t1 }); g = GT.gate({ root: repo, rows, functions: fns });
  const ran1 = fs.readFileSync(RAN, 'utf8').trim().split('\n');
  chk('G2 after its run on this state of the files: PASS', g.stats.verdict === 'PASS' && g.stats.pass === 1 && r[0].Verdict === 'PASS' && ran1.join() === 'ok' && RES.last(ok).tree === t1 && t1.length === 12, st(g) + ' ran=' + ran1 + ' tree=' + t1 + ' | ' + GT.line(g.stats));
  put('app/other.js', 'function h() { return 33; }\n'); g = GT.gate({ root: repo, rows, functions: fns });
  chk('G4 a file outside the change is edited (a merge of main): the run still counts', g.stats.verdict === 'PASS' && GT.tree(repo, fns.map(f => f.file)) === t1, st(g));
  put('app/a.js', 'function f() { return 11; }\n'); g = GT.gate({ root: repo, rows, functions: fns });
  chk('G3 RED a changed file is edited after the run: the run is STALE and blocks', g.stats.verdict === 'BLOCKED' && g.stats.stale === 1 && GT.tree(repo, fns.map(f => f.file)) !== t1, st(g) + ' | ' + GT.line(g.stats));
  const rows2 = [{ Witness: bad, Strength: 'PROVES' }]; await GT.run({ root: repo, witnesses: [bad], tree: GT.tree(repo, fns.map(f => f.file)) }); g = GT.gate({ root: repo, rows: rows2, functions: fns });
  chk('G5 a recorded FAIL on this state blocks, with what the witness said', g.stats.verdict === 'BLOCKED' && g.stats.not_pass === 1 && /FAIL/.test(g.rows[0].Said), st(g) + ' said=' + g.rows[0].Said);
  g = GT.gate({ root: repo, rows: [{ Witness: named, Strength: 'NAMES' }], functions: fns });
  chk('G6 nothing to judge is NOT-JUDGED, never PASS', g.stats.verdict === 'NOT-JUDGED' && g.stats.need === 0, GT.line(g.stats));
  g = GT.gate({ root: repo, rows: [{ Witness: red, Strength: 'PROVES' }], functions: fns });
  chk('G7 only known reds: NOT-JUDGED (nothing passed), not blocked', g.stats.verdict === 'NOT-JUDGED' && g.stats.known_red === 1, GT.line(g.stats));
  r = await GT.run({ root: repo, witnesses: [nomod, envw, 'app/tests/witness_gone.js'], tree: 'x' });
  chk('R2 RED a witness that cannot load a module is NOT-STARTED, never a FAIL of the code; a file not on disk too', r[0].Verdict === 'NOT-STARTED' && /zz_no_such_module_zz/.test(r[0].Said) && RES.last(nomod).verdict === 'NOT-STARTED' && r[2].Verdict === 'NOT-STARTED', r.map(x => x.Verdict).join(' ') + ' | ' + r[0].Said);
  chk('R1 the runner gives every witness the repo\'s module folder and the gate mark, and keeps its log', r[1].Verdict === 'PASS' && /gate=1 path=1/.test(r[1].Said) && fs.existsSync(r[1].Log) && /§WITNESS_RAN file=app\/tests\/witness_env\.js .* verdict=PASS/.test(GT.ranLine(r[1])), r[1].Said + ' | ' + GT.ranLine(r[1]));
  // K2: a witness the runner starts in its gate mode must not remove a folder of the checkout. The guide's witness did (bim-ootb #4393): its clean-up of the download folder ran on modeller/tools.
  { const src = fs.readFileSync(path.join(ROOT, 'modeller', 'tests', 'witness_proposer_guide.js'), 'utf8'), rm = src.split('\n').filter(l => /fs\.rmSync\(dir\b/.test(l)), tools = fs.readdirSync(path.join(ROOT, 'modeller', 'tools')).length;
    chk('K2 the guide\'s witness removes only the folder it made for the download, never this checkout\'s (in --local its folder is modeller/tools)', rm.length === 1 && /^\s*if \(!LOCAL\) fs\.rmSync\(dir\b/.test(rm[0]) && tools > 20, 'clean-up lines=' + rm.length + ' guarded=' + (rm.length === 1 && /if \(!LOCAL\)/.test(rm[0])) + ' files in modeller/tools=' + tools); }
  // N: CI-NEXT item 1 (bim-ootb #4467). A witness left to the night is listed, never blocks by being unrun, and still blocks when it was run here and did not pass.
  { const slow = wit('slow', "console.log('§ZZ n=1 verdict=FAIL'); process.exitCode = 1;"), rowsN = [{ Witness: slow, Strength: 'PROVES' }], list = () => put('tests/nightly_heavy.json', JSON.stringify({ witnesses: [{ file: slow, seconds: 200 }] }));
    g = GT.gate({ root: repo, rows: rowsN, functions: fns });
    chk('N1 RED with no list, an unrun slow witness blocks (MISSING)', g.stats.verdict === 'BLOCKED' && g.stats.missing === 1 && g.stats.nightly === 0, st(g) + ' | ' + GT.line(g.stats));
    list(); g = GT.gate({ root: repo, rows: rowsN.concat({ Witness: ok, Strength: 'PROVES' }), functions: fns }); const before = st(g);
    const g1 = GT.gate({ root: repo, rows: rowsN, functions: fns });
    chk('N2 listed and unrun: NIGHTLY, not blocking and not a PASS; beside it an unlisted stale witness still blocks', g1.stats.verdict === 'NOT-JUDGED' && g1.stats.nightly === 1 && g1.rows[0].Command === '' && g.stats.verdict === 'BLOCKED' && g.stats.stale === 1 && /nightly=1 /.test(GT.line(g.stats)), before + ' | ' + GT.line(g1.stats));
    await GT.run({ root: repo, witnesses: [slow], tree: GT.tree(repo, fns.map(f => f.file)) }); g = GT.gate({ root: repo, rows: rowsN, functions: fns });
    chk('N3 RED a listed witness that was run on this tree and failed blocks', g.stats.verdict === 'BLOCKED' && g.stats.not_pass === 1 && g.stats.nightly === 0, st(g) + ' | ' + GT.line(g.stats));
    put('app/a.js', 'function f() { return 12; }\n'); g = GT.gate({ root: repo, rows: rowsN, functions: fns });
    chk('N4 after a further edit that run is of another tree: NIGHTLY again', g.stats.verdict === 'NOT-JUDGED' && g.stats.nightly === 1, st(g));
    // the night's runner, on a planted list: a PASS, a FAIL and one that judged nothing, records in its own folder
    const own = path.join(tmp, 'night'), planted = path.join(tmp, 'heavy.json'), rel = f => path.relative(ROOT, path.join(repo, f)).split(path.sep).join('/'), quiet = wit('quiet', 'process.exitCode = 0;');
    fs.writeFileSync(planted, JSON.stringify({ witnesses: [ok, bad, quiet].map(f => ({ file: rel(f), cwd: rel('app'), seconds: 1 })) }));
    const x = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'tests', 'run_nightly_heavy.js'), '--list', planted], { encoding: 'utf8', env: Object.assign({}, process.env, { BIM_WITNESS_CACHE: own }) }), out = x.stdout.split('\n');
    const has = re => out.some(l => re.test(l));
    chk('N5 the night runner: one line per witness (PASS, FAIL, SKIP for no verdict), its summary FAIL, exit 1', has(/^PASS  witness_ok /) && has(/^FAIL  witness_bad /) && has(/^SKIP  witness_quiet .*NO-VERDICT/) && has(/^§NIGHTLY_HEAVY listed=3 pass=1 fail=1 not_judged=1 .*verdict=FAIL$/) && x.status === 1 && fs.readdirSync(own).some(f => /witness_ok\.js\.json$/.test(f)), 'exit=' + x.status + ' | ' + out.filter(Boolean).join(' / ').slice(0, 500)); }
  // the repo's own list: every row a file on disk that states a verdict, none already run by the Modeller suite, one name each (the nightly tells them apart by name)
  { const H = JSON.parse(fs.readFileSync(path.join(ROOT, GT.NIGHTLY), 'utf8')), W = H.witnesses, names = W.map(w => path.basename(w.file));
    const suite = /^witness_(dxf_.*|ifc_valid|ifc_open_one|viewer_db_export|walked_export|format|standards_pack|ids|reg_report|reg_report_ui|info_dxf2bim)\.js$/;
    // a witness may print its verdict through a helper it requires (e2e_harness, _kit, witness_kit/contract): the text of those is read too
    const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
    const text = f => { const s = read(f), helpers = [...s.matchAll(/require\(['"](\.{1,2}\/[^'"]+)['"]\)/g)].map(m => path.resolve(path.dirname(f), m[1])); return [s].concat(helpers.map(h => read(h) || read(h + '.js'))).join('\n'); };
    const off = W.filter(w => { const s = read(path.join(ROOT, w.file)) && text(path.join(ROOT, w.file)); if (!s) return true; return !/verdict=|_VERDICT/.test(s) || !(w.seconds > H.over_s) || suite.test(path.basename(w.file)) || !fs.existsSync(path.join(ROOT, w.cwd)); });
    chk('N6 the repo\'s list: each row on disk, with a verdict of its own, over ' + H.over_s + ' s, not of the Modeller suite, no name twice', W.length > 0 && !off.length && new Set(names).size === names.length, 'rows=' + W.length + ' seconds=' + W.reduce((a, w) => a + w.seconds, 0) + ' off=' + off.map(w => w.file).join(',')); }
  const K = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'known_red.json'), 'utf8')), noReason = K.rows.filter(x => !x.reason || !x.since || !fs.existsSync(path.join(ROOT, x.witness)));
  chk('K1 the repo\'s known reds: each with a reason, a date and a file on disk; no more than the count allowed', K.rows.length <= K.max && !noReason.length, 'rows=' + K.rows.length + ' max=' + K.max + ' without reason / date / file=' + noReason.length);
})().catch(e => { fail++; console.log('§IMPACT_GATE_W FAIL ERROR | ' + String(e.stack).slice(0, 600)); }).then(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* the janitor takes it */ } console.log('§IMPACT_GATE_W pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE')); process.exit(fail ? 1 : 0); });
