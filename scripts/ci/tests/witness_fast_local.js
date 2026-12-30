#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CI-LOCAL witness (bim-ootb #4222; bim-compiler prompts/JASAD_ROADMAP.md K2). READ THE LOG; exit 0 alone is not a pass: the §CI_LOCAL_W line must say verdict=PASS.
// THE ISSUE IT PROVES OR DISPROVES: "the local list of CI checks drifts from CI's". Does scripts/ci/fast_local.js take its steps from .github/workflows/ci.yml ITSELF
// (so a step added there is seen and run with no change to the tool), skip by RULE the steps that must not run on a developer machine, say why, and run nothing under --list?
// Independent side, written apart from the tool: python's yaml reader and a plain text count of the job's `      - ` lines; the tool reads with js-yaml.
// It does NOT run the real job (minutes); it runs planted steps through the real tool with --only. The real job is run once by a person: node scripts/ci/fast_local.js
// PROVES: scripts/ci/fast_local.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), TOOL = path.join(ROOT, 'scripts', 'ci', 'fast_local.js'), CI = path.join(ROOT, '.github', 'workflows', 'ci.yml');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fast_local_w_'));
let fails = 0, inconclusive = 0;
const say = s => process.stdout.write(s + '\n'), bad = s => { fails++; say('  FAIL ' + s); };
const run = (file, args, extra) => { const r = cp.spawnSync(process.execPath, [file, ...args], Object.assign({ encoding: 'utf8', cwd: ROOT, timeout: 120000 }, extra || {})); return { rc: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const tool = (args, file) => run(file || TOOL, args);
const rows = out => out.split('\n').filter(l => /^\d\d \| /.test(l)).map(l => { const p = l.split(' | '); return { nn: p[0], name: p[1], what: p[2], rest: p.slice(3).join(' | ') }; });

// ---- independent reading of ci.yml (python yaml; and a plain text count) ----------------------------------------------------
const py = cp.spawnSync('python3', ['-c', 'import sys,yaml,json\nd=yaml.safe_load(open(sys.argv[1]))\nJ=d["jobs"];G=J["fast-checks"];a=[s for n in G.get("needs",[]) for s in J[n]["steps"]]+G["steps"];u=[s for i,s in enumerate(a) if s not in a[:i]]\nprint(json.dumps([s.get("name") or s.get("uses") or str(s.get("run","")).split("\\n")[0][:60] for s in u]))', CI], { encoding: 'utf8' });
let ymlNames = null; try { ymlNames = JSON.parse(py.stdout); } catch (e) { /* python or its yaml module missing */ }
// text count: the `      - ` lines of the gate job and of each job it `needs:`, less the four setup steps each job after the first repeats
const text = fs.readFileSync(CI, 'utf8').split('\n');
const jobLines = n => { const a = text.findIndex(l => l === '  ' + n + ':'); let b = text.findIndex((l, i) => i > a && /^  (#|[A-Za-z0-9_-]+:)/.test(l)); if (b < 0) b = text.length; return text.slice(a, b); };
const needs = (/^    needs: \[(.*)\]$/m.exec(jobLines('fast-checks').join('\n')) || [, ''])[1].split(',').map(x => x.trim()).filter(Boolean);
const textCount = needs.concat('fast-checks').reduce((t, n) => t + jobLines(n).filter(l => /^      - /.test(l)).length, 0) - 4 * Math.max(0, needs.length - 1);
if (!ymlNames) { say('§CI_LOCAL_W steps_in_yml=? verdict=INCONCLUSIVE reason="python3 with the yaml module is the independent reader and it is not available"'); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(2); }

// ---- (a) the listed steps equal ci.yml's ------------------------------------------------------------------------------------
say('== (a) the tool lists exactly the steps of ci.yml');
const L = tool(['--list', '--log-dir', path.join(tmp, 'a_logs')]); const listed = rows(L.out);
const sameNames = listed.length === ymlNames.length && listed.every((r, i) => r.name === ymlNames[i] && +r.nn === i + 1);
say(`  steps in ci.yml: python ${ymlNames.length}, text count ${textCount}; listed by the tool: ${listed.length}; same number+order+names: ${sameNames}`);
if (ymlNames.length !== textCount) bad(`the two independent readings of ci.yml disagree (python ${ymlNames.length}, text ${textCount})`);
if (!sameNames) bad('the listed steps differ from ci.yml: ' + JSON.stringify(listed.map(r => r.name)));
// the rule's result today, written by hand apart from the rule: the steps that install software, are runner actions or read other jobs' results
const handSkips = ['actions/checkout@v4', 'actions/setup-node@v4', 'Install lint deps', 'PDF read-back tools for the tier (poppler-utils, ghostscript)', 'Every split job passed'];
const skippedNow = listed.filter(r => r.what === 'WOULD SKIP').map(r => r.name), skippedByRule = skippedNow.length;
say('  skipped by rule today: ' + JSON.stringify(skippedNow));
if (JSON.stringify(skippedNow) !== JSON.stringify(handSkips)) bad('the steps skipped by rule differ from the hand list: ' + JSON.stringify(skippedNow));
if (listed.filter(r => r.what === 'WOULD SKIP').some(r => !r.rest)) bad('a skipped step has no reason');

// ---- a copy of ci.yml with planted steps appended to the job ----------------------------------------------------------------
function planted(stepsText) {
  const lines = fs.readFileSync(CI, 'utf8').split('\n'); const a = lines.findIndex(l => /^  fast-checks:/.test(l)); let b = lines.findIndex((l, i) => i > a && /^  (#|[A-Za-z0-9_-]+:)/.test(l)); if (b < 0) b = lines.length;
  lines.splice(b, 0, ...stepsText.split('\n'), ''); const f = path.join(tmp, 'ci_planted_' + Math.random().toString(36).slice(2, 7) + '.yml'); fs.writeFileSync(f, lines.join('\n')); return f;
}
const sentinel = n => path.join(tmp, 'sentinel_' + n);

// ---- (b) a planted failing step is seen and FAILS; a fixed-list tool does not see it (red) -----------------------------------
say('== (b) a step appended to a COPY of ci.yml: listed, and its failure is caught');
const yb = planted('      - name: planted failing step\n        run: exit 3');
const Lb = tool(['--list', '--workflow', yb, '--log-dir', path.join(tmp, 'b_logs')]); const lb = rows(Lb.out);
const newStepSeen = lb.length === ymlNames.length + 1 && lb[lb.length - 1].name === 'planted failing step' && lb[lb.length - 1].what === 'WOULD RUN';
say(`  listed ${lb.length} steps (ci.yml has ${ymlNames.length}); last: ${lb.length ? lb[lb.length - 1].name + ' ' + lb[lb.length - 1].what : '-'}`);
if (!newStepSeen) bad('the planted step was not listed as the last, runnable step');
const Rb = tool(['--workflow', yb, '--only', 'planted failing', '--log-dir', path.join(tmp, 'b_logs')]);
const plantedFailCaught = Rb.rc === 1 && /\| RAN \| FAIL \|/.test(Rb.out) && /§CI_LOCAL steps=\d+ ran=1 passed=0 failed=1 .*verdict=FAIL/.test(Rb.out) && /exit 3/.test(Rb.out);
say('  ' + (Rb.out.split('\n').filter(l => /RAN \| FAIL|FAILED|§CI_LOCAL /.test(l)).join('\n  ')) + `\n  exit code ${Rb.rc}`);
if (!plantedFailCaught) bad('the planted `exit 3` was not reported as FAIL with exit 1 and its exit code');
// RED CONTROL: the same tool with the step list FROZEN at the real ci.yml (what a hand list is) must NOT see the planted step
const fixedJob = JSON.stringify(require(require.resolve('js-yaml', { paths: [ROOT] })).load(fs.readFileSync(CI, 'utf8')).jobs['fast-checks']);
const src = fs.readFileSync(TOOL, 'utf8'), needle = 'const job = doc && doc.jobs && doc.jobs[JOB];';
let red = 0, redN = 1;
if (!src.includes(needle)) { say('  RED CONTROL could not be built (the line the mutant replaces moved): INCONCLUSIVE'); inconclusive++; }
else {
  const mut = path.join(path.dirname(TOOL), '.fast_local_mutant_' + process.pid + '.js');   // beside the tool so that js-yaml resolves; removed below
  fs.writeFileSync(mut, src.replace(needle, 'const job = ' + fixedJob + ';'));
  const Lm = run(mut, ['--list', '--workflow', yb, '--log-dir', path.join(tmp, 'm_logs')]); fs.rmSync(mut, { force: true });
  const lm = rows(Lm.out);
  if (lm.length === ymlNames.length && !lm.some(r => r.name === 'planted failing step')) { red = 1; say(`  red control: a tool with a FIXED step list lists ${lm.length} steps and never sees the planted one (caught)`); }
  else bad(`red control: the fixed-list mutant still saw the planted step (${lm.length} steps): the planted step proves nothing`);
}

// ---- (c) a step with sudo apt-get is SKIPPED with its reason, and nothing of it runs -------------------------------------
say('== (c) a planted `sudo apt-get install` step is skipped by rule, with its reason, and not run');
const yc = planted(`      - name: planted sudo step\n        run: |\n          sudo apt-get install -y x\n          touch ${sentinel('sudo')}`);
const Rc = tool(['--workflow', yc, '--only', 'planted sudo', '--log-dir', path.join(tmp, 'c_logs')]);
const sudoSkipped = /planted sudo step \| SKIPPED/.test(Rc.out) && /skipped: run: contains apt-get, sudo/.test(Rc.out) && !fs.existsSync(sentinel('sudo')) && /ran=0 .*verdict=INCONCLUSIVE/.test(Rc.out) && Rc.rc === 2;
say('  ' + Rc.out.split('\n').filter(l => /SKIPPED|skipped:|§CI_LOCAL /.test(l)).join('\n  ') + `\n  exit ${Rc.rc}, sentinel written: ${fs.existsSync(sentinel('sudo'))}`);
if (!sudoSkipped) bad('the sudo step was not skipped with its reason / or ran, or 0 ran did not give INCONCLUSIVE exit 2');
const skippedPlanted = sudoSkipped ? 1 : 0;

// ---- (e) an if: on the ref is evaluated; an if: it cannot evaluate is skipped ------------------------------------------------
say('== (e) `if: github.ref == refs/heads/main` runs on main and is skipped elsewhere; an unknown `if:` is skipped');
const ye = planted(`      - name: planted main only\n        if: github.ref == 'refs/heads/main'\n        run: touch ${sentinel('main')}\n      - name: planted unknown if\n        if: steps.scope.outputs.docs_only != 'true'\n        run: touch ${sentinel('unknown')}`);
const Re1 = tool(['--workflow', ye, '--only', 'planted', '--ref', 'refs/heads/zzz', '--log-dir', path.join(tmp, 'e_logs')]), t1 = fs.existsSync(sentinel('main'));
const Re2 = tool(['--workflow', ye, '--only', 'planted main only', '--ref', 'refs/heads/main', '--log-dir', path.join(tmp, 'e_logs')]), t2 = fs.existsSync(sentinel('main'));
const ifRule = /planted main only \| SKIPPED/.test(Re1.out) && /planted unknown if \| SKIPPED/.test(Re1.out) && !t1 && !fs.existsSync(sentinel('unknown')) && /planted main only \| RAN \| PASS/.test(Re2.out) && t2;
say(`  on refs/heads/zzz: main-only step skipped=${/planted main only \| SKIPPED/.test(Re1.out)} unknown-if skipped=${/planted unknown if \| SKIPPED/.test(Re1.out)}; on refs/heads/main: main-only step ran=${t2}`);
if (!ifRule) bad('the if: rule did not behave: ' + Re1.out.split('\n').filter(l => /planted/.test(l)).join(' / '));

// ---- (d) --list runs nothing and writes nothing -------------------------------------------------------------------------
say('== (d) --list runs nothing and writes no file');
const yd = planted(`      - name: planted would touch\n        run: touch ${sentinel('list')}`), dl = path.join(tmp, 'd_logs');
const Rd = tool(['--list', '--workflow', yd, '--log-dir', dl]);
const listQuiet = Rd.rc === 0 && !fs.existsSync(sentinel('list')) && !fs.existsSync(dl) && /§CI_LOCAL_LIST .*would_run=\d+/.test(Rd.out) && /planted would touch \| WOULD RUN/.test(Rd.out);
say(`  --list: exit ${Rd.rc}, planted step listed as WOULD RUN, its sentinel written: ${fs.existsSync(sentinel('list'))}, log dir created: ${fs.existsSync(dl)}`);
if (!listQuiet) bad('--list ran a step or wrote a file');

// ---- (f) the depth guard: a step's `git fetch --depth=1` must not turn a full clone shallow ---------------------------------
say('== (f) `git fetch --depth=1` inside a step does not make the clone shallow (and without the guard it does)');
const g = (cwd, a) => cp.spawnSync('git', a, { cwd, encoding: 'utf8', env: Object.assign({}, process.env, { GIT_AUTHOR_NAME: 'w', GIT_AUTHOR_EMAIL: 'w@w', GIT_COMMITTER_NAME: 'w', GIT_COMMITTER_EMAIL: 'w@w' }) });
const og = path.join(tmp, 'origin'); fs.mkdirSync(og); g(og, ['init', '-q', '-b', 'main']); for (const n of [1, 2, 3]) { fs.writeFileSync(path.join(og, 'f'), String(n)); g(og, ['add', 'f']); g(og, ['commit', '-qm', 'c' + n]); }
const cl = path.join(tmp, 'clone'); g(tmp, ['clone', '-q', 'file://' + og, cl]);
const gy = path.join(tmp, 'guard.yml'); fs.writeFileSync(gy, 'name: x\non: push\njobs:\n  fast-checks:\n    runs-on: x\n    steps:\n      - name: fetch with depth\n        run: |\n          git fetch --no-tags --depth=1 origin main:refs/remotes/origin/main\n          git fetch --depth 1 origin main\n');
const Rg = tool(['--root', cl, '--workflow', gy, '--log-dir', path.join(tmp, 'g_logs')]);
const shallowAfterTool = g(cl, ['rev-parse', '--is-shallow-repository']).stdout.trim();
const cl2 = path.join(tmp, 'clone2'); g(tmp, ['clone', '-q', 'file://' + og, cl2]); g(cl2, ['fetch', '--depth=1', 'origin', 'main']);
const shallowUnguarded = g(cl2, ['rev-parse', '--is-shallow-repository']).stdout.trim();
const depthGuard = Rg.rc === 0 && shallowAfterTool === 'false' && shallowUnguarded === 'true';
say(`  through the tool: exit ${Rg.rc}, clone shallow=${shallowAfterTool}; the same fetch run bare (red control): shallow=${shallowUnguarded}`);
if (!depthGuard) bad('the depth guard: through the tool shallow=' + shallowAfterTool + ', bare shallow=' + shallowUnguarded + ' (the bare case must be true, or the guard proves nothing)');

// ---- (g) a step runs with an EMPTY witness-result cache, as a runner does (and --own-cache keeps this machine's) -----------------
say('== (g) steps run with CI=true and an empty witness cache; --own-cache does not');
const probe = n => planted('      - name: planted cache probe\n        run: |\n          echo "ci=$CI cache=${BIM_WITNESS_CACHE:-unset} entries=$(ls -A "${BIM_WITNESS_CACHE:-/nonexistent}" 2>/dev/null | wc -l)" > ' + sentinel(n));
const Rg1 = tool(['--workflow', probe('c1'), '--only', 'planted cache probe', '--log-dir', path.join(tmp, 'h_logs')]), got1 = fs.existsSync(sentinel('c1')) ? fs.readFileSync(sentinel('c1'), 'utf8').trim() : '';
const Rg2 = tool(['--workflow', probe('c2'), '--only', 'planted cache probe', '--own-cache', '--log-dir', path.join(tmp, 'h_logs')]), got2 = fs.existsSync(sentinel('c2')) ? fs.readFileSync(sentinel('c2'), 'utf8').trim() : '';
const m1 = /^ci=true cache=(\S+) entries=0$/.exec(got1), cacheEmpty = Rg1.rc === 0 && !!m1 && /ci_local_cache_/.test(m1[1]) && !fs.existsSync(m1[1]);
say(`  default:   "${got1}" (dir removed after: ${m1 ? !fs.existsSync(m1[1]) : '?'})\n  --own-cache: "${got2}"`);
if (!cacheEmpty) bad('the step did not run with CI=true and an empty temp witness cache');
redN++; if (Rg2.rc === 0 && got2 && !/ci_local_cache_/.test(got2)) { red++; say('  red control: --own-cache leaves the machine\'s own cache in place (the empty cache is the tool\'s doing, not an accident)'); } else bad('red control: --own-cache did not keep the own cache: "' + got2 + '"');

fs.rmSync(tmp, { recursive: true, force: true });
const verdict = fails ? 'FAIL' : (inconclusive || red !== redN || !listed.length) ? 'INCONCLUSIVE' : 'PASS';
say(`§CI_LOCAL_W steps_in_yml=${ymlNames.length} steps_listed=${listed.length} same_names=${sameNames ? 'Y' : 'N'} skipped_by_rule=${skippedByRule}+${skippedPlanted}planted planted_fail_caught=${plantedFailCaught ? 'Y' : 'N'} new_step_seen=${newStepSeen ? 'Y' : 'N'} if_rule=${ifRule ? 'Y' : 'N'} list_quiet=${listQuiet ? 'Y' : 'N'} depth_guard=${depthGuard ? 'Y' : 'N'} empty_cache=${cacheEmpty ? 'Y' : 'N'} red=${red}/${redN} failed=${fails} verdict=${verdict}`);
process.exit(verdict === 'PASS' ? 0 : 1);
