#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CI-LOCAL (bim-ootb #4222; bim-compiler prompts/JASAD_ROADMAP.md K2). READ THE LOG of every step (logs/ci_local/<nn>_<slug>.log); an exit code alone is not evidence.
// THE ISSUE IT PROVES OR DISPROVES: "a branch goes red on a check that could have run locally". Sessions ran a hand list of five checks before a push; CI's job `fast-checks`
// has 25 steps, and a node-only one (W-MANIFEST-ROUNDTRIP, about a minute) was not on the hand list. This runs the job's OWN steps, read from .github/workflows/ci.yml at run
// time, so the local list cannot drift from CI's: a step added to ci.yml is run here with no change to this file.
// WHAT: reads job `fast-checks`, lists its steps in order, runs each step's `run:` script with `bash -e` from the repo root, under `nice -n 19`, each step's output to
//       logs/ci_local/<nn>_<slug>.log. Steps that cannot or must not run on a developer machine are skipped BY RULE (never by a list of names), each with its reason:
//         · `uses:` (checkout, setup-node: runner actions)
//         · a `run:` that contains apt-get, sudo, npm i / install / ci, gh pr merge, or git push (it installs software, or merges / publishes)
//         · an `if:` on a pull-request / ref condition that is false here (evaluated for github.ref / github.ref_name / github.event_name; any other `if:` is not evaluated: skipped)
//       A step that needs something this machine lacks FAILS with its own message: that is information, not a bug of this tool.
//       Two runner conditions are reproduced, not skipped: CI=true, and an EMPTY witness-result cache (BIM_WITNESS_CACHE -> a temp dir, removed after: a runner has none, so a
//       witness that compares itself with this machine's cache says NOT-JUDGED there and DIFFERS here: measured on W-CI-TIER, 2026-12-20; --own-cache keeps yours).
//       One guard is applied, not a skip: inside a step's script `git fetch --depth=N` loses its depth flag. On the runner (a shallow checkout) the depth is harmless; in a full clone
//       it would turn the developer's repository (and every worktree of it) shallow.
// USE:   node scripts/ci/fast_local.js [--root <repo>] [--list] [--only <substring of a step name>] [--from <nn>]
//        also: --own-cache · --workflow <ci.yml path> · --job <name> · --log-dir <dir> · --ref <refs/heads/x> · --timeout-s <n> (per step, 900)
//        the same through the terminal verb:  node devtools/code-facts/code-facts.js check --ci
// OUT:   one row per step `nn | name | RAN/SKIPPED | PASS/FAIL | seconds | log`, then
//        §CI_LOCAL steps= ran= passed= failed= skipped= not_selected= seconds= verdict=PASS|FAIL|INCONCLUSIVE   (INCONCLUSIVE: 0 steps ran). Exit 0 PASS · 1 FAIL · 2 INCONCLUSIVE.
// Plain node, no dependency of its own: the YAML is read with js-yaml, which `npm ci` installs (eslint needs it). Nothing here commits, pushes, merges or deploys.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const has = n => argv.includes(n);
const ROOT = path.resolve(opt('--root', path.join(__dirname, '..', '..')));
const WORKFLOW = path.resolve(opt('--workflow', path.join(ROOT, '.github', 'workflows', 'ci.yml')));
const JOB = opt('--job', 'fast-checks');
const LOG_DIR = path.resolve(opt('--log-dir', path.join(ROOT, 'logs', 'ci_local')));
const TIMEOUT_S = +opt('--timeout-s', 900);
const out = s => process.stdout.write(s + '\n');

if (has('--help') || has('-h')) { out(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => /^\/\/ (USE|OUT|WHAT|       |        )/.test(l)).slice(0, 18).map(l => l.slice(3)).join('\n')); process.exit(0); }

// ---- read the job ---------------------------------------------------------------------------------------------------------
function loadYaml() {
  for (const base of [ROOT, __dirname]) { try { return require(require.resolve('js-yaml', { paths: [base] })); } catch (e) { /* try the next */ } }
  return null;
}
const Y = loadYaml();
if (!Y) { out('§CI_LOCAL steps=0 ran=0 verdict=INCONCLUSIVE reason="js-yaml not found (it comes with eslint): run npm ci in ' + ROOT + '"'); process.exit(2); }
let doc;
try { doc = Y.load(fs.readFileSync(WORKFLOW, 'utf8')); } catch (e) { out('§CI_LOCAL steps=0 ran=0 verdict=INCONCLUSIVE reason="cannot read ' + WORKFLOW + ': ' + String(e.message).split('\n')[0] + '"'); process.exit(2); }
const job = doc && doc.jobs && doc.jobs[JOB];
if (!job || !Array.isArray(job.steps)) { out('§CI_LOCAL steps=0 ran=0 verdict=INCONCLUSIVE reason="no job ' + JOB + ' with steps in ' + WORKFLOW + '"'); process.exit(2); }
// a gate job (`needs:` a list) stands for the jobs it needs: their steps first, a step they share once, then its own
const seenStep = new Set();
const jobSteps = [].concat(job.needs || []).flatMap(n => (doc.jobs[n] && doc.jobs[n].steps) || []).concat(job.steps)
  .filter(s => { const k = JSON.stringify(s); if (seenStep.has(k)) return false; seenStep.add(k); return true; });

// ---- the local ref, for `if:` conditions ----------------------------------------------------------------------------------
function localRef() {
  if (opt('--ref')) return opt('--ref');
  const r = cp.spawnSync('git', ['-C', ROOT, 'symbolic-ref', '-q', 'HEAD'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : 'refs/heads/(detached)';
}
const REF = localRef();
const CTX = { 'github.ref': REF, 'github.ref_name': REF.replace(/^refs\/heads\//, ''), 'github.event_name': 'local' };
/** Evaluate `github.x == 'lit'` / `!=` only; anything else is "not evaluated" (null). */
function evalIf(cond) {
  const c = String(cond).replace(/^\$\{\{\s*|\s*\}\}$/g, '').trim();
  const m = /^(github\.(?:ref|ref_name|event_name))\s*(==|!=)\s*'([^']*)'$/.exec(c);
  if (!m) return null;
  const eq = CTX[m[1]] === m[3];
  return m[2] === '==' ? eq : !eq;
}

// ---- the skip rules ---------------------------------------------------------------------------------------------------------
const FORBIDDEN = [[/\bapt-get\b/, 'apt-get'], [/\bsudo\b/, 'sudo'], [/\bnpm\s+(?:i|install|ci)\b/, 'npm install / ci'], [/\bgh\s+pr\s+merge\b/, 'gh pr merge'], [/\bgit\s+push\b/, 'git push']];
function skipReason(step) {
  if (step.uses) return 'uses: ' + step.uses + ' (a runner action)';
  if (step.run == null) return 'no run: script';
  if (/\$\{\{\s*[^}]*\bneeds\./.test(JSON.stringify(step.env || {}) + step.run)) return 'reads needs.* (the result of other CI jobs)';
  if (step.shell && !/^bash\b/.test(String(step.shell))) return 'shell: ' + step.shell + ' (only bash runs here)';
  const code = String(step.run).split('\n').filter(l => !/^\s*#/.test(l)).join('\n');   // a comment that names npm ci is not a command
  const hit = FORBIDDEN.filter(([re]) => re.test(code)).map(f => f[1]);
  if (hit.length) return 'run: contains ' + hit.join(', ') + ' (installs software, or merges / publishes: not for a developer machine)';
  if (step.if != null) {
    const v = evalIf(step.if);
    if (v === null) return 'if: ' + String(step.if).trim() + ' (a CI condition this tool cannot evaluate)';
    if (v === false) return 'if: ' + String(step.if).trim() + ' (false here: ref ' + REF + ')';
  }
  return null;
}
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48) || 'step';
const stepName = s => s.name ? String(s.name) : (s.uses ? String(s.uses) : String(s.run || '').split('\n')[0].slice(0, 60));
const steps = jobSteps.map((s, i) => ({ nn: String(i + 1).padStart(2, '0'), n: i + 1, name: stepName(s), raw: s, skip: skipReason(s) }));

// ---- --list: print, run nothing, write nothing ----------------------------------------------------------------------------
const only = opt('--only'), from = opt('--from') != null ? +opt('--from') : null;
const selected = s => (only == null || s.name.toLowerCase().includes(String(only).toLowerCase())) && (from == null || s.n >= from);
if (has('--list')) {
  let run = 0, skip = 0, ns = 0;
  for (const s of steps) {
    if (!selected(s)) { ns++; continue; }
    if (s.skip) { skip++; out(`${s.nn} | ${s.name} | WOULD SKIP | ${s.skip}`); } else { run++; out(`${s.nn} | ${s.name} | WOULD RUN | logs/ci_local/${s.nn}_${slug(s.name)}.log`); }
  }
  out(`§CI_LOCAL_LIST job=${JOB} steps=${steps.length} would_run=${run} would_skip=${skip} not_selected=${ns} (nothing was run, no file written)`);
  process.exit(0);
}

// ---- run ---------------------------------------------------------------------------------------------------------------------
// the one guard: a `git fetch --depth=N` inside a step script must not make this (full) clone shallow
const PREAMBLE = 'git() { if [ "${1:-}" = fetch ]; then local a=() skip=0 x; for x in "$@"; do if [ "$skip" = 1 ]; then skip=0; continue; fi; case "$x" in --depth=*|--deepen=*|--shallow-since=*|--shallow-exclude=*) ;; --depth|--deepen|--shallow-since|--shallow-exclude) skip=1 ;; *) a+=("$x") ;; esac; done; command git "${a[@]}"; else command git "$@"; fi; }\n';
fs.mkdirSync(LOG_DIR, { recursive: true });
const CACHE = has('--own-cache') ? null : fs.mkdtempSync(path.join(require('os').tmpdir(), 'ci_local_cache_'));
const t0 = Date.now(); let ran = 0, passed = 0, failed = 0, skipped = 0, notSel = 0;
out(`§CI_LOCAL_START job=${JOB} workflow=${path.relative(ROOT, WORKFLOW) || WORKFLOW} root=${ROOT} ref=${REF} steps=${steps.length}`);
out('nn | name | RAN/SKIPPED | PASS/FAIL | seconds | log');
for (const s of steps) {
  if (!selected(s)) { notSel++; continue; }
  if (s.skip) { skipped++; out(`${s.nn} | ${s.name} | SKIPPED | - | 0 | -`); out(`     skipped: ${s.skip}`); continue; }
  const logFile = path.join(LOG_DIR, `${s.nn}_${slug(s.name)}.log`), fd = fs.openSync(logFile, 'w');
  const env = Object.assign({}, process.env, { CI: 'true', GITHUB_WORKSPACE: ROOT, GITHUB_REF: REF, GITHUB_EVENT_NAME: 'local' }, CACHE ? { BIM_WITNESS_CACHE: CACHE } : {});
  for (const [k, v] of Object.entries(s.raw.env || {})) if (!/\$\{\{/.test(String(v))) env[k] = String(v);   // a `${{ secrets… }}` value has no local meaning: left out
  const cwd = s.raw['working-directory'] ? path.resolve(ROOT, s.raw['working-directory']) : ROOT;
  const t = Date.now();
  const r = cp.spawnSync('nice', ['-n', '19', 'bash', '-e', '-c', PREAMBLE + String(s.raw.run)], { cwd, env, stdio: ['ignore', fd, fd], timeout: TIMEOUT_S * 1000 });
  fs.closeSync(fd);
  const sec = Math.round((Date.now() - t) / 100) / 10, ok = r.status === 0 && !r.error;
  ran++; if (ok) passed++; else failed++;
  out(`${s.nn} | ${s.name} | RAN | ${ok ? 'PASS' : 'FAIL'} | ${sec} | ${path.relative(ROOT, logFile)}`);
  if (!ok) {
    const why = r.error && r.error.code === 'ETIMEDOUT' ? `timed out after ${TIMEOUT_S} s` : (r.signal ? 'killed by ' + r.signal : 'exit ' + r.status);
    const lines = fs.readFileSync(logFile, 'utf8').split('\n').filter(l => l.trim());
    out(`     FAILED (${why}); the last lines of its log:`); lines.slice(-6).forEach(l => out('       ' + l.slice(0, 220)));
  }
}
if (CACHE) fs.rmSync(CACHE, { recursive: true, force: true });
const seconds = Math.round((Date.now() - t0) / 100) / 10, verdict = failed > 0 ? 'FAIL' : ran === 0 ? 'INCONCLUSIVE' : 'PASS';
out(`§CI_LOCAL steps=${steps.length} ran=${ran} passed=${passed} failed=${failed} skipped=${skipped} not_selected=${notSel} seconds=${seconds} verdict=${verdict}`);
process.exit(verdict === 'FAIL' ? 1 : verdict === 'INCONCLUSIVE' ? 2 : 0);
