#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SDK-FRESH. SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter M, M2 (bim-ootb #4288). Read the log after every run: exit code is not evidence.
// PROVES: scripts/setup.js
// PROVES: witness_kit/paths.js
// THE ISSUE it proves or disproves: "the JASAD tools work for a stranger" was only ever seen on a machine that already holds a checkout in the home folder,
//   and witness_kit/paths.js falls back to that checkout's node_modules. So a tool could pass here for a reason no stranger has.
// HOW: a fresh `git clone --depth 1` of THIS repository (its own .git, no network, HEAD of the tree the witness runs in) into a temp folder, with HOME set to
//   an EMPTY temp folder for every command (no home checkout, no cache, no git or npm settings). Then, in that clone:
//   F0 RED, before the set-up: `code-facts dict` must FAIL and name what is missing (a judge that passes without the set-up proves nothing)
//   F1 `node scripts/setup.js` ends `§SETUP … verdict=PASS` (npm ci: the one step that uses the network)
//   F2 `code-facts help` lists its verbs
//   F3 `code-facts dict` builds the dictionary of the three apps, into the empty HOME
//   F4 the writers contract of each app prints the SAME line as in the tree it was cloned from (seconds left out)
//   F5 `code-facts ratchet` prints the same row for every ratchet MEASURED on both sides; a ratchet that reads this machine (a saved bake log, 90 days of git
//      history: the clone is shallow) is NOT MEASURED on a side: each is NAMED with both reasons, counted apart, and never hidden
//   F6 `node devtools/vscode/pack.js` writes the add-on file
//   F7 nothing was borrowed: the empty HOME holds no bim-ootb folder before or after, and no command line or output names the real home checkout
// LOCAL ONLY (not in CI): npm ci needs the network; about ten minutes. Run alone, at low priority:
//   nice -n 19 ionice -c3 node scripts/tests/witness_sdk_fresh.js [--keep] < /dev/null > logs/sdk_fresh.log 2>&1
// INCONCLUSIVE: the clone could not be made, or npm could not reach its registry (then nothing after F1 is judged).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), KEEP = process.argv.includes('--keep');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sdk-fresh-')), HOME2 = path.join(TMP, 'home'), CL = path.join(TMP, 'clone'), REAL_HOME = os.homedir();
fs.mkdirSync(HOME2);
process.on('exit', () => { if (!KEEP) try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* gone */ } });
const say = s => console.log(s);
let fail = 0, judged = 0; const res = {};
const check = (key, rule, ok, info) => { judged++; if (!ok) fail++; res[key] = ok ? 'Y' : 'N'; say('  ' + (ok ? 'PASS ' : 'FAIL ') + key + ' ' + rule + (info ? '  [' + String(info).slice(0, 300) + ']' : '')); };
// every command of the fresh side runs with the empty HOME; PATH is kept (node, npm, git are the machine's)
const FRESH = Object.assign({}, process.env, { HOME: HOME2, USERPROFILE: HOME2, GIT_LFS_SKIP_SMUDGE: '1', CI: '' });
['CODE_FACTS_DICT', 'CODE_FACTS_CACHE', 'NODE_PATH', 'XDG_CACHE_HOME', 'XDG_CONFIG_HOME'].forEach(k => delete FRESH[k]);
const cmds = [];
const run = (cwd, env, cmd, args, ms) => { const t = Date.now(), r = cp.spawnSync(cmd, args, { cwd, env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: ms || 600000, stdio: ['ignore', 'pipe', 'pipe'] });
  const out = (r.stdout || '') + (r.stderr || ''); cmds.push({ where: cwd === CL ? 'fresh' : 'tree', line: cmd + ' ' + args.join(' '), out }); return { code: r.status, out, s: Math.round((Date.now() - t) / 100) / 10 }; };
const lineOf = (out, re) => (out.split('\n').find(l => re.test(l)) || '').trim();
const done = verdict => { say('§SDK_FRESH_W setup=' + (res.F1 || '-') + ' help=' + (res.F2 || '-') + ' dict=' + (res.F3 || '-') + ' contract_same=' + (res.F4 || '-') + ' ratchet_same=' + (res.F5 || '-') + ' ratchets_not_compared=' + (res.apart === undefined ? '-' : res.apart) + ' addon_packs=' + (res.F6 || '-') +
  ' no_home_checkout=' + (res.F7 || '-') + ' red_before_setup=' + (res.F0 || '-') + ' judged=' + judged + ' failed=' + fail + ' verdict=' + verdict); process.exit(verdict === 'PASS' ? 0 : verdict === 'FAIL' ? 1 : 2); };

// the clone: this repository's own objects, shallow, through the file transport (a real clone, not a hard-linked copy)
const head = cp.spawnSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
const c = run(TMP, FRESH, 'git', ['clone', '-q', '--depth', '1', 'file://' + fs.realpathSync(ROOT), CL], 900000);
const cloneHead = fs.existsSync(CL) ? cp.spawnSync('git', ['-C', CL, 'rev-parse', 'HEAD'], { encoding: 'utf8', env: FRESH }).stdout.trim() : '';
say('§SDK_FRESH_CLONE head=' + head.slice(0, 9) + ' clone_head=' + cloneHead.slice(0, 9) + ' seconds=' + c.s + ' home=' + HOME2 + ' home_entries_before=' + fs.readdirSync(HOME2).length);
if (c.code !== 0 || cloneHead !== head) { say('  the clone was not made at this HEAD: ' + c.out.trim().split('\n').pop()); done('INCONCLUSIVE'); }
// a stranger's clone stands on main: its origin/main IS its HEAD. This clone was taken from whatever branch the tree is on, so say that here (`code-facts cost` and
// the cost ratchets compare against origin/main; without the ref they stop with "Not a valid object name", which is this witness's doing, not a stranger's).
cp.spawnSync('git', ['-C', CL, 'update-ref', 'refs/remotes/origin/main', 'HEAD'], { env: FRESH });
const dirtyTree = cp.spawnSync('git', ['-C', ROOT, 'status', '--porcelain', '--untracked-files=no'], { encoding: 'utf8' }).stdout.trim();
if (dirtyTree) say('  NOTE the tree has uncommitted changes: the clone holds HEAD, so F4 / F5 compare HEAD against the changed tree (' + dirtyTree.split('\n').length + ' file(s))');
const CF = ['devtools/code-facts/code-facts.js'];

// F0 — red, before the set-up
const r0 = run(CL, FRESH, 'node', CF.concat(['dict']), 600000);
check('F0', 'red: before the set-up `dict` fails and names what is missing', r0.code !== 0 && /NEED_DEPS|MISSING|Cannot find module|setup\.js/.test(r0.out), lineOf(r0.out, /NEED_DEPS|MISSING|Cannot find module/) || r0.out.trim().split('\n').pop());

// F1 — the set-up
const r1 = run(CL, FRESH, 'node', ['scripts/setup.js'], 900000), setupLine = lineOf(r1.out, /^§SETUP steps=/);
say('  ' + (setupLine || '(no §SETUP line) ' + r1.out.trim().split('\n').pop()) + '  seconds=' + r1.s);
r1.out.split('\n').filter(l => /^§SETUP_GAP/.test(l)).forEach(l => say('    ' + l.slice(0, 260)));
if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT|network/i.test(r1.out) && !/verdict=PASS/.test(setupLine)) { say('  npm could not reach its registry: nothing after the set-up is judged'); done('INCONCLUSIVE'); }
check('F1', '`node scripts/setup.js` ends verdict=PASS in the fresh clone', /verdict=PASS/.test(setupLine), setupLine);

// F2 — help
const r2 = run(CL, FRESH, 'node', CF.concat(['help'])), verbs = ['q', 'dict', 'contract', 'ratchet', 'broken', 'unread', 'impact', 'check'].filter(v => new RegExp('(^|\\s)' + v + '(\\s|$)', 'm').test(r2.out));
check('F2', '`code-facts help` lists its verbs (' + verbs.length + ' of 8 looked for)', r2.code === 0 && verbs.length === 8, verbs.join(','));

// F3 — the dictionary, into the empty HOME
const r3 = run(CL, FRESH, 'node', CF.concat(['dict']), 900000), dictLines = r3.out.split('\n').filter(l => /^§CODE_DICT app=(viewer|modeller|erp) /.test(l)), allLine = lineOf(r3.out, /^§CODE_DICT app=\S+\+/);
const dictFiles = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/code_facts\.db$/.test(e.name)) dictFiles.push(p); } })(HOME2);
dictLines.forEach(l => say('    ' + l.slice(0, 200)));
check('F3', '`code-facts dict` builds the three apps into the empty HOME (' + dictLines.length + ' app lines, file ' + (dictFiles[0] ? path.relative(HOME2, dictFiles[0]) + ' ' + fs.statSync(dictFiles[0]).size + ' bytes' : 'none') + ', ' + r3.s + ' s)',
  r3.code === 0 && dictLines.length === 3 && dictFiles.length === 1 && fs.statSync(dictFiles[0]).size > 100000, r3.out.trim().split('\n').pop());

// reported, not judged: how many statements SQLite could judge in the fresh clone against the tree. The tree may hold reference databases (building files
// kept outside git) that a fresh copy does not, so some statements read `unknown` for a stranger. The tree's side goes to a dictionary of its own, never the shared one.
const t3 = run(ROOT, Object.assign({}, process.env, { CODE_FACTS_DICT: path.join(TMP, 'tree_dict.db') }), 'node', CF.concat(['dict']), 900000), treeLine = lineOf(t3.out, /^§CODE_DICT app=\S+\+/);
const stat = l => (/ static=(\d+)/.exec(l) || [])[1] || '?', unk = l => (/ unknown=(\d+)/.exec(l) || [])[1] || '?';
say('§SDK_FRESH_DICT judged_by_sqlite fresh=' + stat(allLine) + ' tree=' + stat(treeLine) + ' unknown fresh=' + unk(allLine) + ' tree=' + unk(treeLine) + (stat(allLine) !== stat(treeLine) ? '  (a fresh copy holds fewer reference databases than this machine: reported, not judged)' : ''));

// F4 — the writers contract, the fresh clone against the tree
const noSec = l => l.replace(/\s*\(?seconds=[\d.]+\)?/g, '').trim();
let same4 = 0; const diff4 = [];
for (const app of ['viewer', 'modeller', 'erp']) {
  const a = run(CL, FRESH, 'node', ['scripts/tests/witness_table_contract.js', '--app', app], 600000), b = run(ROOT, process.env, 'node', ['scripts/tests/witness_table_contract.js', '--app', app], 600000);
  const la = noSec(lineOf(a.out, /^§TABLE_CONTRACT app=/)), lb = noSec(lineOf(b.out, /^§TABLE_CONTRACT app=/));
  say('    fresh ' + (la || '(no line) ' + a.out.trim().split('\n').pop().slice(0, 160))); if (la !== lb) { say('    tree  ' + lb); diff4.push(app); } else if (la) same4++;
}
check('F4', 'the writers contract prints the same line in the fresh clone as in the tree (' + same4 + ' of 3 apps)', same4 === 3, diff4.join(','));

// F5 — the ratchets, line by line
const rowsOf = out => { const m = new Map(), i = out.indexOf('['), j = out.lastIndexOf(']'); let rows = []; try { rows = JSON.parse(out.slice(i, j + 1)); } catch (e) { rows = []; }
  rows.forEach(x => m.set(x.Name, x.Verdict + ' now=' + x.Now + (x.Why ? ' (' + String(x.Why).slice(0, 120) + ')' : ''))); return m; };
const a5 = run(CL, FRESH, 'node', CF.concat(['ratchet', '--json']), 900000), b5 = run(ROOT, process.env, 'node', CF.concat(['ratchet', '--json']), 900000);
const ra = rowsOf(a5.out), rb = rowsOf(b5.out), names = Array.from(new Set([...ra.keys(), ...rb.keys()])).sort();
// a row that reads THIS machine (a saved bake log, 90 days of git history: the clone is shallow) is NOT MEASURED on one side or both: it cannot be compared, and is
// counted apart with both reasons. Every row measured on both sides must be the same.
const unmeasured = n => /^NOT MEASURED/.test(ra.get(n) || '') || /^NOT MEASURED/.test(rb.get(n) || ''), apart = names.filter(unmeasured), cmp = names.filter(n => !unmeasured(n)), differ = cmp.filter(n => ra.get(n) !== rb.get(n));
say('    fresh ' + lineOf(a5.out, /^§RATCHET /)); say('    tree  ' + lineOf(b5.out, /^§RATCHET /));
apart.forEach(n => say('    NOT COMPARED ' + n + ': fresh "' + (ra.get(n) || '(no row)') + '" · tree "' + (rb.get(n) || '(no row)') + '"'));
differ.forEach(n => say('    DIFFERS ' + n + ': fresh "' + (ra.get(n) || '(no row)') + '" · tree "' + (rb.get(n) || '(no row)') + '"'));
if (!cmp.length) { judged++; fail++; res.F5 = 'N'; say('  FAIL F5 no ratchet row measured on both sides was read (the row format changed?): nothing compared'); }
else check('F5', 'every ratchet measured on both sides prints the same row in the fresh clone as in the tree (' + (cmp.length - differ.length) + ' of ' + cmp.length + '; ' + apart.length + ' read this machine and are not compared)', differ.length === 0, differ.join(', '));
res.apart = apart.length;

// F6 — the add-on packs
const r6 = run(CL, FRESH, 'node', ['devtools/vscode/pack.js']), packLine = lineOf(r6.out, /^§CODEFACTS_PACK /), vsix = (/ file=(\S+)/.exec(packLine) || [])[1];
check('F6', '`node devtools/vscode/pack.js` writes the add-on file', r6.code === 0 && !!vsix && fs.existsSync(path.resolve(CL, vsix)) && fs.statSync(path.resolve(CL, vsix)).size > 10000, packLine.slice(0, 200));

// F7 — nothing borrowed from the developer's own home
const borrowed = cmds.filter(x => x.where === 'fresh' && (x.line.includes(REAL_HOME + path.sep) || x.out.includes(path.join(REAL_HOME, 'bim-ootb')) || x.out.includes(path.join(REAL_HOME, 'bim-compiler'))));
check('F7', 'the empty HOME holds no bim-ootb or bim-compiler folder, and no fresh command or its output names the real home checkouts (home entries now: ' + fs.readdirSync(HOME2).join(',') + ')',
  !fs.existsSync(path.join(HOME2, 'bim-ootb')) && !fs.existsSync(path.join(HOME2, 'bim-compiler')) && borrowed.length === 0, borrowed.map(x => x.line).join(' | '));

done(fail ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE');
