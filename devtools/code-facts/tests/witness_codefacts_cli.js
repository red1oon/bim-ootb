#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODEFACTS-CLI (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.36; owner F-25).
// Read the log after every run: exit code is not evidence. Verdict line: §CODEFACTS_CLI … verdict=PASS|FAIL|INCONCLUSIVE.
// PROVES: devtools/code-facts/code-facts.js the verbs and their help, devtools/mcp/code-facts/server.js the same answers
// ISSUE THIS PROVES OR DISPROVES: "the code-facts terminal command can answer differently from the code-facts server (two implementations of one fact),
//   miss a tool in its help, or reach the browser / the network".
// INDEPENDENT SIDE: the facts server SPAWNED and asked over stdio JSON-RPC (initialize, tools/list, tools/call) — the protocol path an AI client
//   uses — never the module code-facts.js requires.
// RED CONTROLS (must be detected): an unknown verb exits 1 with the help on stderr; a tool name added to the server's list but not to the help
//   is reported as missing (judged on a copy of the help text with one row removed); B1: a dict run that writes the default path changes a (fake home's)
//   shared file and the mtime+bytes judge sees it.
// INCONCLUSIVE: the server answers no tools/list, or 0 verbs were judged.
// Command: node devtools/code-facts/tests/witness_codefacts_cli.js   (~1 min: `check` runs the pre-ship checks)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..'), CF_FILE = path.join(__dirname, '..', 'code-facts.js'), SERVER = path.join(ROOT, 'devtools', 'mcp', 'code-facts', 'server.js');
const say = s => process.stdout.write(s + '\n');
const { VERBS, EXTRA } = require(CF_FILE);
const SAMPLE = { field: 'camera', tag: '§BUMP', file: 'viewer/scene.js', base: 'origin/main', db: 'erp/ad_seed.db' };

function server(calls) {
  return new Promise(resolve => {
    const ch = cp.spawn(process.execPath, [SERVER], { cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore'] }), got = new Map(); let buf = '';
    ch.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { const m = JSON.parse(l); got.set(m.id, m); } catch (e) { /* not ours */ } } });
    ch.on('close', () => resolve(got));
    const msgs = [{ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { jsonrpc: '2.0', id: 1, method: 'tools/list' }]
      .concat(calls.map((c, k) => ({ jsonrpc: '2.0', id: 10 + k, method: 'tools/call', params: { name: c.tool, arguments: c.args } })));
    msgs.forEach(m => ch.stdin.write(JSON.stringify(m) + '\n')); ch.stdin.end();
  });
}
const cf = args => cp.spawnSync(process.execPath, [CF_FILE, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });

(async () => {
  // the story verb needs a journal file: made here through the kernel (sql/doctor/books.js), the same way the story witness makes it
  { const Bk = require(path.join(ROOT, 'sql', 'doctor', 'books.js')), B = await Bk.open(); Bk.standardBooks(B); const jf = path.join(require('os').tmpdir(), 'cf-cli-journal-' + process.pid + '.jsonl'); fs.writeFileSync(jf, B.k.journal.map(e => JSON.stringify(e)).join('\n')); SAMPLE.journal = jf; process.on('exit', () => { try { fs.unlinkSync(jf); } catch (e) { /* gone */ } }); }
  const calls = VERBS.map(v => ({ verb: v[0], tool: v[1], args: { [v[2]]: SAMPLE[v[2]] }, argv: [v[0], SAMPLE[v[2]]] }));
  const got = await server(calls), list = got.get(1) && got.get(1).result && got.get(1).result.tools;
  const inconclusive = [];
  if (!list) inconclusive.push('the server answered no tools/list');
  const sw = t => String(t).replace(/^(§SHIP_SW\b.*?\bwritten=)\d+/m, '$1N');
  let same = 0;
  calls.forEach((c, k) => {
    // the check writes the service workers before its audit and says how many it HAD to write: the first of the two runs writes 3, the second finds them written (0).
    //   That one count is set aside; anything else on the line, or elsewhere, still has to be the same (bim-ootb #4329: this was the witness's red on main, same=9/10)
    const s = got.get(10 + k), st = s && s.result && s.result.content && s.result.content[0].text, r = cf(c.argv), ok = st != null && r.status === 0 && sw(r.stdout) === sw(st + '\n');
    if (ok) same++;
    say(`  §CODEFACTS_CLI_VERB verb=${c.verb} tool=${c.tool} arg=${JSON.stringify(c.argv[1])} server_chars=${st == null ? '-' : st.length} cli_chars=${r.stdout.length} exit=${r.status} same=${ok ? 'Y' : 'N'}`);
  });
  // help covers every tool of the server, nothing extra
  const h = cf(['help']).stdout, helpRows = h.split('\n').filter(l => /^  \S/.test(l)).map(l => l.trim().split(/\s+/)[0]);
  const toolsInHelp = VERBS.filter(v => helpRows.includes(v[0])).map(v => v[1]), names = list ? list.map(t => t.name) : [];
  const missing = names.filter(n => !toolsInHelp.includes(n)), extraRows = helpRows.filter(r => !VERBS.some(v => v[0] === r) && !EXTRA.some(e => e[0] === r));
  const helpOk = !!list && !missing.length && !extraRows.length && EXTRA.every(e => helpRows.includes(e[0]));
  say(`  §CODEFACTS_CLI_HELP rows=${helpRows.length} server_tools=${names.length} missing=[${missing.join(',')}] extra=[${extraRows.join(',')}] ok=${helpOk ? 'Y' : 'N'}`);
  // pure prints the W-CORE-PURE verdict line
  const p = cf(['pure']), pureOk = /^§CORE_PURE files=\d+ .*verdict=PASS/m.test(p.stdout) && p.status === 0;
  say(`  §CODEFACTS_CLI_PURE exit=${p.status} verdict_line=${pureOk ? 'Y' : 'N'}`);
  // nothing reaches the browser, no network module
  const pages = cp.execFileSync('git', ['ls-files', '*.html', '*/sw.js', '*/main.js'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  const named = pages.filter(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('devtools/code-facts')).length;
  const net = /require\(\s*['"](node:)?(http|https|net|tls|dgram|http2)['"]/.test(fs.readFileSync(CF_FILE, 'utf8'));
  say(`  §CODEFACTS_CLI_ISOLATION pages_naming_it=${named} network_require=${net ? 'Y' : 'N'}`);
  // B1 (bim-compiler prompts/JASAD_ROADMAP.md B1): `dict` honours a private output path. ISSUE: run from a /tmp/wt-* worktree with CODE_FACTS_DICT set it still wrote
  //   the machine's one dictionary, which every VS Code window of the owner read. Judged on the file's mtime AND bytes (sha256), before and after.
  const os = require('os'), crypto = require('crypto'), tmpB = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-cli-b1-'));
  const stamp = f => fs.existsSync(f) ? fs.statSync(f).mtimeMs + ':' + crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 16) : 'absent';
  const cfEnv = (args, env) => cp.spawnSync(process.execPath, [CF_FILE, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, env: Object.assign({}, process.env, env) });
  const isDict = f => { try { const b = fs.readFileSync(f); return b.length > 1e5 && b.slice(0, 15).toString() === 'SQLite format 3'; } catch (e) { return false; } };
  // B1b: the default is this checkout's own file; asked of the one function, under the env of the run it judges
  const cfDefault = env => cp.spawnSync(process.execPath, ['-e', 'process.stdout.write(require(process.argv[1]).dictFile(process.argv[2]))', path.join(__dirname, '..', '..', 'vscode', 'code-facts', 'lib', 'code_dict.js'), ROOT], { encoding: 'utf8', env: Object.assign({}, process.env, env, { CODE_FACTS_DICT: '' }) }).stdout;
  const unset = { CODE_FACTS_DICT: '' }, defaultOf = env => cfDefault(env), shared = defaultOf({}), privA = path.join(tmpB, 'env.db'), privB = path.join(tmpB, 'out.db');
  const s0 = stamp(shared), rA = cfEnv(['dict', '--app', 'viewer'], { CODE_FACTS_DICT: privA }), s1 = stamp(shared);
  const rB = cfEnv(['dict', '--app', 'viewer', '--out', privB], unset), s2 = stamp(shared);
  const qA = cfEnv(['q', '@functions-of', 'viewer/scene.js', '--limit', '1'], { CODE_FACTS_DICT: privA }), qRows = +((/^(\d+) row\(s\)/m.exec(qA.stdout) || [])[1] || 0);
  const b1env = rA.status === 0 && s1 === s0 && isDict(privA) && new RegExp('^§CODE_DICT_OUT file=' + privA.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' ', 'm').test(rA.stdout);
  const b1out = rB.status === 0 && s2 === s0 && isDict(privB) && rB.stdout.includes('§CODE_DICT_OUT file=' + privB + ' ');
  const b1q = qA.status === 0 && qRows > 0;
  say(`  §CODEFACTS_CLI_DICT_OUT env=${b1env ? 'Y' : 'N'} out_flag=${b1out ? 'Y' : 'N'} q_reads_it=${b1q ? 'Y' : 'N'} (${qRows} rows) shared_unchanged=${s1 === s0 && s2 === s0 ? 'Y' : 'N'} (${s0 === 'absent' ? 'no shared file on this machine' : 'mtime+sha ' + s0.split(':')[1]})`);
  // red: a run that writes the default path (what the old code did with CODE_FACTS_DICT set) is caught by the same mtime+bytes judge, on a FAKE home's shared file
  const fakeHome = path.join(tmpB, 'home'), fakeShared = defaultOf({ HOME: fakeHome }); fs.mkdirSync(path.dirname(fakeShared), { recursive: true }); fs.writeFileSync(fakeShared, 'placeholder');
  const f0 = stamp(fakeShared), rR = cfEnv(['dict', '--app', 'viewer'], { HOME: fakeHome, CODE_FACTS_DICT: '' }), f1 = stamp(fakeShared), red3 = rR.status === 0 && f1 !== f0 && isDict(fakeShared);
  say(`  §CODEFACTS_CLI_DICT_OUT_RED default_path_writer_detected=${red3 ? 'Y' : 'N'} (fake shared file ${f0 === f1 ? 'unchanged' : 'changed'})`);
  try { fs.rmSync(tmpB, { recursive: true, force: true }); } catch (e) { /* temp */ }
  // red controls
  const u = cf(['no_such_verb']), red1 = u.status === 1 && /unknown verb "no_such_verb"/.test(u.stderr) && /code-facts: facts about/.test(u.stderr);
  const cut = helpRows.filter(r => r !== VERBS[0][0]), red2 = names.filter(n => !VERBS.filter(v => cut.includes(v[0])).map(v => v[1]).includes(n)).includes(VERBS[0][1]);
  // the count set aside for the check verb hides nothing else: the same line with another fails= is still a difference
  const L = (w, f) => 'x\n§SHIP_SW verdict=PASS apps=3 written=' + w + ' fails=' + f + '\ny\n', red4 = sw(L(3, 0)) === sw(L(0, 0)) && sw(L(3, 0)) !== sw(L(3, 1)) && sw('§SHIP_OK written=3') !== sw('§SHIP_OK written=0');
  say(`  §CODEFACTS_CLI_RED unknown_verb detected=${red1 ? 'Y' : 'N'} · help_row_removed detected=${red2 ? 'Y' : 'N'} · another_difference_on_the_check_line detected=${red4 ? 'Y' : 'N'}`);
  if (!same && !calls.length) inconclusive.push('0 verbs judged');
  if (!red1 || !red2 || !red3 || !red4) inconclusive.push('a red control was not detected');
  const pass = same === calls.length && helpOk && pureOk && !named && !net && b1env && b1out && b1q;
  const verdict = inconclusive.length ? 'INCONCLUSIVE' : pass ? 'PASS' : 'FAIL';
  inconclusive.forEach(x => say('  §CODEFACTS_CLI_INCONCLUSIVE ' + x));
  say(`§CODEFACTS_CLI verbs=${calls.length} same=${same}/${calls.length} help_rows=${helpRows.length} pure=${pureOk ? 'Y' : 'N'} isolated=${!named && !net ? 'Y' : 'N'} dict_private=${b1env && b1out && b1q ? 'Y' : 'N'} red=${[red1, red2, red3, red4].filter(Boolean).length}/4 verdict=${verdict}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
})();
