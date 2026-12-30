#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODE-DICT-HOME (bim-compiler prompts/JASAD_ROADMAP.md B1b). Read the log after every run: exit code is not evidence.
// Verdict line: §CODE_DICT_HOME … verdict=PASS|FAIL|INCONCLUSIVE.
// PROVES: devtools/vscode/code-facts/lib/code_dict.js B1b
// ISSUE THIS PROVES OR DISPROVES: "a dictionary build in one checkout replaces the dictionary another checkout's editor and terminal answer from".
// POPULATION: two temporary git trees under a FAKE home (never the real ~/.cache: every child gets HOME and no CODE_FACTS_DICT unless the row says so), plus a
//   worktree that is removed again. Builds are the real generator, asked through the real `code-facts dict` verb, over a one-file viewer app.
// Independent side: the key computed HERE (sha1 of the tree's real path), and sha256 + mtime of the files. Readers: a parse (espree) of devtools/ and scripts/,
//   so a comment cannot count. RED: one shared path for both trees (the old default) changes the first tree's file; a planted file that spells the path and a
//   planted call with no tree are found; another tree does not adopt the old file; a live worktree's folder is not swept.
// INCONCLUSIVE, never PASS: a build that did not run, or no reader found.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const paths = require('../../../witness_kit/paths.js');
const ROOT = paths.ootb(), CLI = path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), LIB = path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'code_dict.js');
const say = s => console.log(s);
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cdhome-'))), HOME = path.join(tmp, 'home'), CACHE = path.join(HOME, '.cache', 'bim_code_facts');
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ } });
fs.mkdirSync(HOME);
const ENV = Object.assign({}, process.env, { HOME, USERPROFILE: HOME });
['CODE_FACTS_DICT', 'CODE_FACTS_CACHE', 'GIT_DIR', 'GIT_WORK_TREE'].forEach(k => delete ENV[k]);
const node = (args, cwd, extra) => cp.spawnSync(process.execPath, args, { cwd: cwd || tmp, encoding: 'utf8', maxBuffer: 1 << 26, env: Object.assign({}, ENV, extra || {}) });
const git = (cwd, ...a) => cp.execFileSync('git', ['-C', cwd, '-c', 'user.name=w', '-c', 'user.email=w@example.invalid', ...a], { encoding: 'utf8', env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
const put = (f, text) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const q = s => JSON.stringify(s);
/** A tiny checkout: a one-file viewer app, and the few places the terminal verbs load from the tree, each handing on to the tree under test. */
function makeTree(name) {
  const t = path.join(tmp, name);
  put(path.join(t, 'viewer', 'a.js'), 'function save_' + name + '(db) { db.exec("CREATE TABLE ' + name + '_t (a INT)"); db.exec("SELECT a FROM ' + name + '_t"); }\n');
  put(path.join(t, 'witness_kit', 'paths.js'), 'module.exports = require(' + q(path.join(ROOT, 'witness_kit', 'paths.js')) + ');\n');
  put(path.join(t, 'devtools', 'code-facts', 'query.js'), 'module.exports = require(' + q(path.join(ROOT, 'devtools', 'code-facts', 'query.js')) + ');\n');
  put(path.join(t, 'scripts', 'gen_code_dict.js'), "const r = require('child_process').spawnSync(process.execPath, [" + q(path.join(ROOT, 'scripts', 'gen_code_dict.js')) + ", '--root', require('path').resolve(__dirname, '..'), ...process.argv.slice(2)], { stdio: 'inherit' }); process.exit(r.status);\n");
  fs.mkdirSync(path.join(t, 'erp'), { recursive: true }); fs.symlinkSync(path.join(ROOT, 'erp', 'sqljs'), path.join(t, 'erp', 'sqljs'));
  git(t, 'init', '-q'); git(t, 'add', '-A'); git(t, 'commit', '-qm', 'tree ' + name);
  return t;
}
const keyFile = t => path.join(CACHE, crypto.createHash('sha1').update(fs.realpathSync(t)).digest('hex').slice(0, 12), 'code_facts.db');
const stamp = f => fs.existsSync(f) ? fs.statSync(f).mtimeMs + ':' + crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') : 'absent';
const sha = f => stamp(f).split(':')[1];
const dict = (t, extra) => { const r = node([CLI, 'dict', '--root', t, '--app', 'viewer'], t, extra); if (r.status !== 0) say('  §CODE_DICT_HOME_BUILD_FAILED tree=' + t + ' ' + String(r.stderr || r.stdout).trim().slice(-400)); return r; };
const tableThere = (t, table, extra) => { const r = node([CLI, 'q', 'new Query("CF_Table","Name=?").setParameters(' + q(table) + ').count()', '--root', t], tmp, extra); return r.status === 0 ? r.stdout.trim() : 'exit ' + r.status + ' ' + r.stderr.trim().slice(-200); };
const lib = (expr, cwd) => node(['-e', 'const L = require(' + q(LIB) + '); process.stdout.write(String(' + expr + '))'], cwd);

// ── the parse: who spells the dictionary's path, who asks for it without saying which tree ─────────────────────────
const espree = require(paths.nodeModule('espree'));
const SPELLED = /bim_code_facts(\/[^\/\s]*)?\/code_facts\.db/;
function judge(file, text) {
  const ast = espree.parse(text.replace(/^#!.*/, ''), { ecmaVersion: 'latest', sourceType: /\.mjs$/.test(file) ? 'module' : 'script', loc: true, ecmaFeatures: { globalReturn: !/\.mjs$/.test(file) } });
  const inits = new Map(), nodes = [];
  (function walk(n) { if (!n || typeof n.type !== 'string') return; nodes.push(n); if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) inits.set(n.id.name, n.init);
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object' && k !== 'loc') walk(v); } })(ast);
  const parts = (n, seen) => {   // the literal pieces an expression puts into a path, a local name followed to its value
    if (!n) return [];
    if (n.type === 'Literal') return typeof n.value === 'string' ? [n.value] : [];
    if (n.type === 'TemplateLiteral') return n.quasis.flatMap((x, i) => [x.value.cooked || ''].concat(parts(n.expressions[i], seen)));
    if (n.type === 'BinaryExpression' && n.operator === '+') return parts(n.left, seen).concat(parts(n.right, seen));
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && /^(join|resolve)$/.test(n.callee.property.name || '')) return n.arguments.flatMap(a => parts(a, seen));
    if (n.type === 'Identifier' && inits.has(n.name) && !seen.has(n.name)) return parts(inits.get(n.name), new Set(seen).add(n.name));
    return [];
  };
  const spells = [], calls = [];
  for (const n of nodes) {
    if (['Literal', 'TemplateLiteral', 'BinaryExpression', 'CallExpression'].includes(n.type) && SPELLED.test(parts(n, new Set()).filter(Boolean).join('/').replace(/\/+/g, '/'))) spells.push(n.loc.start.line);
    if (n.type === 'CallExpression') { const c = n.callee, name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? c.property.name : ''; if (name === 'dictFile') calls.push({ line: n.loc.start.line, tree: n.arguments.length > 0 }); }
  }
  return { spells: [...new Set(spells)], calls };
}

(async () => {
  const A = makeTree('alpha'), B = makeTree('beta'), inconclusive = [], red = {};
  // own file, the other untouched
  const rA = dict(A), a0 = stamp(keyFile(A)), rB = dict(B), a1 = stamp(keyFile(A));
  const own = rA.status === 0 && rB.status === 0 && fs.existsSync(keyFile(A)) && fs.existsSync(keyFile(B)) && keyFile(A) !== keyFile(B) && tableThere(A, 'alpha_t') === '1' && tableThere(B, 'beta_t') === '1' && tableThere(B, 'alpha_t') === '0';
  const untouched = a0 !== 'absent' && a0 === a1;
  if (rA.status !== 0 || rB.status !== 0) inconclusive.push('a build did not run');
  say(`  §CODE_DICT_HOME_TREES a=${path.relative(HOME, keyFile(A))} b=${path.relative(HOME, keyFile(B))} a_reads_own_table=${tableThere(A, 'alpha_t')} b_reads_a_table=${tableThere(B, 'alpha_t')} a_sha=${sha(keyFile(A)) && sha(keyFile(A)).slice(0, 16)} unchanged_after_b=${untouched ? 'Y' : 'N'}`);
  // red: the old default, one path for every tree
  const one = path.join(tmp, 'one.db'); dict(A, { CODE_FACTS_DICT: one }); const o0 = stamp(one); dict(B, { CODE_FACTS_DICT: one }); const o1 = stamp(one);
  red.one_file = o0 !== 'absent' && o0 !== o1 && tableThere(A, 'alpha_t', { CODE_FACTS_DICT: one }) === '0';
  // the packed add-on: the lib required from outside every tree, asked from another folder, answers for the tree it is handed
  const packed = path.join(tmp, 'extension', 'lib', 'code_dict.js'); put(packed, fs.readFileSync(LIB, 'utf8'));
  const p = node(['-e', 'require(' + q(packed) + ').open(' + q(path.join(A, 'viewer')) + ').then(async s1 => { const s = await require(' + q(packed) + ').open(' + q(A) + '); process.stdout.write([s1.file, s.file, s.ok, s.ok && s.tables.has("alpha_t")].join("\\n")); })'], B);
  const P = String(p.stdout).split('\n'), packedOk = P[0] === keyFile(A) && P[1] === keyFile(A) && P[2] === 'true' && P[3] === 'true';
  const bare = lib('L.dictFile()', path.join(A, 'viewer')).stdout === keyFile(A);
  say(`  §CODE_DICT_HOME_PACKED lib_outside_the_tree=${packedOk ? 'Y' : 'N'} no_argument_is_the_current_folders_tree=${bare ? 'Y' : 'N'}`);
  // env wins
  const mine = path.join(tmp, 'mine.db'), a2 = stamp(keyFile(A)); const rE = dict(A, { CODE_FACTS_DICT: mine });
  const envWins = rE.status === 0 && fs.existsSync(mine) && stamp(keyFile(A)) === a2 && tableThere(A, 'alpha_t', { CODE_FACTS_DICT: mine }) === '1';
  // adoption: the old machine-wide file, built from alpha
  const old = path.join(CACHE, 'code_facts.db'); fs.rmSync(CACHE, { recursive: true, force: true }); dict(A, { CODE_FACTS_DICT: old }); const s0 = sha(old);
  const beforeB = lib('L.dictFile(' + q(B) + ')').stdout; red.other_tree_does_not_adopt = beforeB === keyFile(B) && !fs.existsSync(keyFile(B)) && sha(old) === s0;
  const envAsk = () => node(['-e', 'require(' + q(LIB) + ').dictFile(' + q(A) + ')'], tmp, { CODE_FACTS_DICT: mine });
  const envLeaves = envAsk().status === 0 && sha(old) === s0 && !fs.existsSync(keyFile(A)), s1 = sha(old);
  const answered = tableThere(A, 'alpha_t'), adopted = !!s1 && answered === '1' && sha(keyFile(A)) === s1 && !fs.existsSync(old) && fs.existsSync(path.join(path.dirname(keyFile(A)), 'tree.json'));
  say(`  §CODE_DICT_HOME_ADOPT other_tree_left_it=${red.other_tree_does_not_adopt ? 'Y' : 'N'} env_left_it=${envLeaves ? 'Y' : 'N'} moved=${adopted ? 'Y' : 'N'} answered=${answered}`);
  // housekeeping: a removed worktree's folder goes at the next build of the same repository; another repository's stays, and so does a folder with no note
  dict(B); const W = path.join(tmp, 'alpha_wt'), W2 = path.join(tmp, 'alpha_wt2'); git(A, 'worktree', 'add', '-q', '-b', 'w1', W); git(A, 'worktree', 'add', '-q', '-b', 'w2', W2);
  dict(W); dict(W2); const wFile = keyFile(W), w2File = keyFile(W2), bFile = keyFile(B); put(path.join(CACHE, 'sites', 'x.json'), '{}'); put(path.join(CACHE, '0123456789ab', 'code_facts.db'), 'no note');
  const had = [wFile, w2File, bFile].every(f => fs.existsSync(f));
  git(A, 'worktree', 'remove', '--force', W); fs.rmSync(B, { recursive: true, force: true });   // the witness's own temporary trees
  const rS = dict(A), swept = had && !fs.existsSync(path.dirname(wFile)) && /§CODE_DICT_HOME_SWEEP removed=/.test(rS.stdout);
  red.live_and_foreign_kept = fs.existsSync(w2File) && fs.existsSync(bFile) && fs.existsSync(path.join(CACHE, 'sites', 'x.json')) && fs.existsSync(path.join(CACHE, '0123456789ab', 'code_facts.db'));
  say(`  §CODE_DICT_HOME_SWEPT built=${had ? 'Y' : 'N'} removed_worktree_folder_gone=${swept ? 'Y' : 'N'} live_worktree_kept=${fs.existsSync(w2File) ? 'Y' : 'N'} other_repositorys_kept=${fs.existsSync(bFile) ? 'Y' : 'N'} unnoted_kept=${red.live_and_foreign_kept ? 'Y' : 'N'}`);
  // readers
  const files = cp.execFileSync('git', ['-C', ROOT, 'ls-files', '--cached', '--others', '--exclude-standard', 'devtools', 'scripts'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(f => /\.(js|mjs|cjs)$/.test(f) && fs.existsSync(path.join(ROOT, f)));
  const self = path.relative(ROOT, __filename).split(path.sep).join('/'), LIBREL = 'devtools/vscode/code-facts/lib/code_dict.js';
  let callsN = 0, through = 0; const bad = [], unparsed = [];
  for (const f of files) { if (f === self) continue; let j; try { j = judge(f, fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { unparsed.push(f + ': ' + e.message); continue; }
    if (f !== LIBREL) for (const l of j.spells) bad.push(f + ':' + l + ' spells the path');
    for (const c of j.calls) { callsN++; if (c.tree) through++; else bad.push(f + ':' + c.line + ' dictFile() with no tree'); } }
  const readers = callsN + bad.filter(b => /spells/.test(b)).length;
  // other kinds of file under the two folders: a plain text read
  const others = cp.execFileSync('git', ['-C', ROOT, 'ls-files', 'devtools', 'scripts'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(f => /\.(sh|py|json)$/.test(f) && SPELLED.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  bad.concat(others, unparsed).forEach(b => say('  §CODE_DICT_HOME_READER_BAD ' + b));
  say(`  §CODE_DICT_HOME_READERS files_parsed=${files.length - 1 - unparsed.length} unparsed=${unparsed.length} calls_with_a_tree=${through}/${callsN} other_files_spelling_it=${others.length}`);
  if (!callsN) inconclusive.push('no reader found');
  const planted = judge('p.js', "const fs = require('fs'), path = require('path');\n// path.join(x, 'bim_code_facts', 'code_facts.db') in a comment\nconst d = path.join(home, '.cache', 'bim_code_facts');\nfs.readFileSync(path.join(d, 'code_facts.db'));\nconst e = home + '/.cache/bim_code_facts/code_facts.db';\nL.dictFile();\nconst ok = path.join(d, 'drill_last.json');\n");
  red.planted_speller = JSON.stringify(planted.spells) === '[4,5]'; red.planted_call = planted.calls.length === 1 && !planted.calls[0].tree;
  say('  §CODE_DICT_HOME_RED ' + Object.entries(red).map(([k, v]) => k + '=' + (v ? 'detected' : 'NOT_DETECTED')).join(' ') + ` planted_lines=${planted.spells.join(',')}`);
  const redN = Object.values(red).filter(Boolean).length, redAll = Object.keys(red).length, readersOk = through === readers && !others.length && !unparsed.length && callsN > 0;
  const pass = own && untouched && packedOk && bare && envWins && envLeaves && adopted && swept && readersOk && redN === redAll;
  const verdict = inconclusive.length ? 'INCONCLUSIVE' : pass ? 'PASS' : 'FAIL';
  inconclusive.forEach(x => say('  §CODE_DICT_HOME_INCONCLUSIVE ' + x));
  const Y = b => b ? 'Y' : 'N';
  say(`§CODE_DICT_HOME trees=2 own_written=${Y(own)} other_untouched=${Y(untouched)} (bytes and mtime the same) adopted=${Y(adopted)} env_wins=${Y(envWins && envLeaves)} stale_folder_removed=${Y(swept)} packed_copy_same=${Y(packedOk && bare)} readers_through_one_function=${through}/${readers} red=${redN}/${redAll} verdict=${verdict}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
})();
