#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-RUN-WITNESSES (bim-compiler prompts/JASAD_ROADMAP.md letter R, R7; bim-ootb #4319). Read the log after every run: exit code is not evidence.
// Verdict line: §RUN_WITNESSES_W cases= verdicts= targets= outside_run= tail= addon= lens= red= verdict=PASS|FAIL|INCONCLUSIVE.
// PROVES: devtools/code-facts/run_witnesses.js R7, devtools/code-facts/code-facts.js impact, devtools/vscode/code-facts/extension.js runMyWitnesses
// ISSUE THIS PROVES OR DISPROVES: "the witnesses of my change" was a list of 96 names nobody ran; and a runner that trusts exit codes calls a witness that judged nothing a PASS.
// POPULATION: planted witnesses in a temp git repo, one per kind of answer, each run by the terminal verb (`impact --changed --run`) in a child process, then by the add-on's command.
// INDEPENDENT SIDE: each planted witness appends its own name to a file when it runs: that file, not the runner, says which ran; the verdicts wanted are typed here.
// RED CONTROLS: the exit code alone calls the INCONCLUSIVE and the mute one PASS; the kit's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js')), { Witness } = require(path.join(ROOT, 'witness_kit', 'contract')), say = s => console.log(s);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_runwit_')), repo = path.join(tmp, 'repo'), RAN = path.join(tmp, 'ran.txt'), dict = path.join(tmp, 'dict.db'), CLI = path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js');
process.env.CODE_FACTS_DICT = dict; process.env.BIM_WITNESS_CACHE = path.join(tmp, 'results');
const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), t); }, git = (...a) => cp.execFileSync('git', ['-C', repo, '-c', 'user.name=w', '-c', 'user.email=w@example.invalid', '-c', 'core.hooksPath=/dev/null', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const wit = (name, head, body) => put('viewer/tests/witness_' + name + '.js', head + "\nrequire('fs').appendFileSync(" + JSON.stringify(RAN) + ", '" + name + "\\n');\n" + body + '\n');
// name -> what the runner must say; run: the planted fast tier holds it
const WANT = {
  ok: { target: 'viewer/a.js', verdict: 'PASS' }, bad: { target: 'viewer/b.js', verdict: 'FAIL' }, empty: { target: 'viewer/c.js', verdict: 'INCONCLUSIVE' }, mute: { target: 'viewer/a.js', verdict: 'NO-VERDICT' },
  liar: { target: 'viewer/a.js', verdict: 'FAIL' }, named_fast: { target: 'viewer/a.js', verdict: 'PASS' } };
(async () => {
  put('viewer/a.js', 'function f(db) {\n  db.run("INSERT INTO zz_t (x) VALUES (1)");\n}\n'); put('viewer/b.js', 'function g(db) {\n  return db.exec("SELECT x FROM zz_t");\n}\n'); put('viewer/c.js', 'function h(db) {\n  return db.exec("SELECT x FROM zz_t");\n}\n');
  const mod = { load: 'boot', lazyGroup: null, precache: true, deps: [], uses: [], notDeps: [], owner: '' }; put('viewer/modules.json', JSON.stringify({ app: 'viewer', modules: { 'viewer/a.js': mod, 'viewer/b.js': mod, 'viewer/c.js': mod }, inline: {}, order: {} }));
  wit('ok', '// PROVES: viewer/a.js', "console.log('§ZZ_OK n=1 verdict=PASS');"); wit('bad', '// PROVES: viewer/b.js', "console.log('§ZZ_BAD n=1 verdict=FAIL'); process.exitCode = 1;");
  wit('empty', '// PROVES: viewer/c.js', "console.log('§ZZ_EMPTY n=0 verdict=INCONCLUSIVE');"); wit('mute', '// PROVES: viewer/a.js', "console.log('all good, verdict=PASS in a line with no mark');");
  wit('liar', '// PROVES: viewer/a.js', "console.log('§ZZ_LIAR verdict=PASS'); process.exitCode = 3;"); wit('named_fast', '// names it only', "const f = '../a.js'; console.log('§ZZ_NAMED verdict=PASS');");
  wit('outside', '// PROVES: viewer/a.js', "const b = 'playwright'; console.log('§ZZ_OUT verdict=PASS');"); wit('slow', '// PROVES: viewer/a.js', "console.log('§ZZ_SLOW verdict=PASS');");
  wit('named_known', '// names it only', "const f = '../a.js'; console.log('§ZZ_KNOWN verdict=PASS');"); wit('named_tail', '// names it only', "const f = '../a.js'; console.log('§ZZ_TAIL verdict=PASS');"); wit('named_exit', '// names it only', "const f = '../a.js';");
  put('tests/ci_fast_tier.json', JSON.stringify({ limit_s: 10, witnesses: Object.keys(WANT).map(k => ({ file: 'viewer/tests/witness_' + k + '.js', cwd: '', seconds: 0.1 })).concat([{ file: 'viewer/tests/witness_slow.js', cwd: '', seconds: 21 }]), exclude: [] }));
  put('.gitignore', 'devtools\ninternal\nerp\n');
  git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'planted');
  const RES = require(path.join(ROOT, 'witness_kit', 'results.js')); RES.record(repo, 'viewer/tests/witness_named_known.js', { out: '§ZZ_KNOWN verdict=PASS', exit: 0, seconds: 1 }); RES.record(repo, 'viewer/tests/witness_named_exit.js', { out: 'no line', exit: 0, seconds: 1 });
  put('viewer/a.js', 'function f(db) {\n  db.run("INSERT INTO zz_t (x) VALUES (3)");\n}\n');
  await gen.writeDb(await gen.buildAll({ root: repo, apps: ['viewer'], refs: [] }), dict);
  const verb = (...a) => cp.spawnSync(process.execPath, [CLI, 'impact', '--changed', '--base', 'HEAD', '--root', repo, ...a], { encoding: 'utf8', input: '', maxBuffer: 1 << 26 }), ranNow = () => fs.existsSync(RAN) ? fs.readFileSync(RAN, 'utf8').split('\n').filter(Boolean) : [];
  const short = f => path.basename(f, '.js').replace(/^witness_/, '');

  const list = verb(), all = verb('--all'); say(list.stdout.replace(/^/gm, '    ').trimEnd()); if (list.stderr) say('    ' + list.stderr.trim());
  const at = (t, n) => t.indexOf('viewer/tests/witness_' + n + '.js'), cutOk = ranNow().length === 0 && ['named_tail', 'named_exit'].every(n => at(list.stdout, n) < 0 && at(all.stdout, n) > 0) && /^and 2 more that only name the file/m.test(list.stdout) && !/^and \d+ more/m.test(all.stdout)
    && at(list.stdout, 'ok') > 0 && at(list.stdout, 'ok') < at(list.stdout, 'named_known') && at(list.stdout, 'named_known') < at(list.stdout, 'named_fast');
  say('  ' + (cutOk ? 'PASS' : 'FAIL') + ' the list: PROVES rows, then the one with a recorded PASS, then the fast tier; 2 counted in one line, --all prints them; nothing was run');

  const r = verb('--run', '--json'); let j = null; try { j = JSON.parse(r.stdout); } catch (e) { say('  the verb said: ' + String(r.stderr || r.stdout).slice(0, 300)); }
  const run = j && j.run, seen = ranNow().sort();
  const rows = !run ? [] : run.ran.map(x => ({ name: short(x.Witness), verdict: x.Verdict, target: x.Target, exit: x.Exit, want: (WANT[short(x.Witness)] || {}).verdict || 'NOT TO BE RUN', want_target: (WANT[short(x.Witness)] || {}).target || '' }));
  rows.forEach(x => say('  ran ' + JSON.stringify(x))); if (run) { run.listed.forEach(x => say('  not run ' + short(x.Witness) + ': ' + x.NotRun)); say('  ' + run.line); }
  const why = Object.fromEntries(run ? run.listed.map(x => [short(x.Witness), x.NotRun]) : []);
  const outsideOk = seen.join() === Object.keys(WANT).sort().join() && /browser/.test(why.outside || '') && /over the limit/.test(why.slow || '') && /not in tests/.test(why.named_known || '');
  say('  ' + (outsideOk ? 'PASS' : 'FAIL') + ' only the fast tier ran, by the witnesses\' own marks (' + seen.join(' ') + '); outside, slow and named_known are listed with their reason');
  const kept = RES.last('viewer/tests/witness_bad.js'), recorded = !!kept && kept.verdict === 'FAIL', failSaid = r.status === 1 && /verdict=FAIL$/.test(run ? run.line : '');

  // the add-on: the registered command on the same tree, then the lens
  fs.mkdirSync(path.join(repo, 'internal'), { recursive: true }); fs.writeFileSync(path.join(repo, 'internal', 'APP_SURFACE.md'), ''); for (const d of ['devtools', 'erp']) fs.symlinkSync(path.join(ROOT, d), path.join(repo, d));   // the add-on opens the dictionary with the folder's own erp/sqljs
  const EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts'), { reg, vscodeStub } = require(path.join(EXT, 'tests', 'vscode_stub.js')).install(repo); vscodeStub.workspace.getConfiguration = () => ({ get: k => k === 'costBaseRef' ? 'HEAD' : '' });
  const api = require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } }); await api.whenDict();
  await reg.commandFns['codeFacts.runMyWitnesses']();
  const sev = { PASS: 2, FAIL: 0, INCONCLUSIVE: 1, 'NO-VERDICT': 1 }, D = reg.diags['code-facts-witness'], shown = [...D.m.entries()].flatMap(([f, ds]) => ds.map(d => path.relative(repo, f).split(path.sep).join('/') + ' ' + d.severity + ' ' + d.message.split(' ·')[0])).sort();
  const wantShown = Object.entries(WANT).map(([n, x]) => x.target + ' ' + sev[x.verdict] + ' ' + x.verdict + ': viewer/tests/witness_' + n + '.js').sort(), addon = shown.length > 0 && shown.join('\n') === wantShown.join('\n');
  say('  ' + (addon ? 'PASS' : 'FAIL') + ' the add-on: ' + shown.length + ' rows in the Problems list, each on the file its witness proves'); if (!addon) { say('    got  ' + JSON.stringify(shown)); say('    want ' + JSON.stringify(wantShown)); reg.lines.slice(-6).forEach(l => say('    ' + l)); }
  const lensOf = f => reg.lens[0].p.provideCodeLenses({ uri: { scheme: 'file', fsPath: path.join(repo, f) }, getText: () => fs.readFileSync(path.join(repo, f), 'utf8') }).map(l => (l.range.start.line + 1) + ' ' + l.command.title);
  const day = new Date().toISOString().slice(0, 10), la = lensOf('viewer/a.js'), lb = lensOf('viewer/b.js'), lens = la.length === 1 && la[0] === '1 this file is proved by 5 · last PASS ' + day && lb.length === 1 && lb[0] === '1 this file is proved by 1 · no PASS recorded here';
  say('  ' + (lens ? 'PASS' : 'FAIL') + ' the lens: ' + JSON.stringify(la.concat(lb)));

  const byExit = rows.filter(x => x.exit === 0 && x.verdict !== 'PASS').map(x => x.name).sort().join(), red = byExit === 'empty,mute';
  say('  ' + (red ? 'PASS' : 'FAIL') + ' red: a runner that trusts exit codes calls PASS: ' + byExit);
  const W = Witness('RUN_WITNESSES').population(() => rows).schema({ type: 'object', required: ['name', 'verdict', 'target'] })
    .invariant('each planted witness gives its verdict', rs => rs.every(x => x.verdict === x.want)).invariant('each verdict is on the file the witness proves', rs => rs.every(x => x.target === x.want_target))
    .invariant('all the planted fast ones were judged', rs => rs.length === Object.keys(WANT).length).redControl(rs => { rs[0].verdict = 'X'; return rs; }).run(say);
  const ok = W.fail === 0 && cutOk && outsideOk && recorded && failSaid && addon && lens && red;
  say('§RUN_WITNESSES_W cases=' + rows.length + '/' + Object.keys(WANT).length + ' verdicts=' + rows.filter(x => x.verdict === x.want).length + ' targets=' + rows.filter(x => x.target === x.want_target).length + ' outside_run=' + seen.filter(n => !WANT[n]).length + ' ranked_and_cut=' + (cutOk ? 'Y' : 'N') + ' recorded=' + (recorded ? 'Y' : 'N') +
    ' fail_exit=' + (failSaid ? 'Y' : 'N') + ' addon=' + shown.length + '/' + wantShown.length + ' lens=' + (lens ? 'Y' : 'N') + ' red_exit_code_says_pass=' + (byExit || '-') + ' verdict=' + (!rows.length ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL'));
  fs.rmSync(tmp, { recursive: true, force: true }); process.exitCode = !rows.length ? 2 : ok ? 0 : 1;
})().catch(e => { say('§RUN_WITNESSES_W verdict=FAIL threw: ' + (e && e.stack)); process.exitCode = 1; });
