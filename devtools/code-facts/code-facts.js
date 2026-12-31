#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.36 (owner F-25: an `code-facts` terminal command with its OWN help,
//   not a group in the red1 help, which every page loads). Witness: devtools/code-facts/tests/witness_codefacts_cli.js (W-CODEFACTS-CLI).
// ISSUE: the Code Facts facts (where a field is set, what a §TAG means, how a file is loaded, …) were reachable only from VS Code and from an MCP client.
// WHAT:  the same facts in a terminal, from the SAME implementation: the facts server's TOOLS (devtools/mcp/code-facts/server.js), so the
//        three front ends (editor, MCP, terminal) cannot disagree. Read-only, except `code-facts bump`, which IS scripts/bump.js. Plain node, no npm,
//        no network module, named by no page / loader / sw.js: nothing here reaches the browser.
// USE:   node devtools/code-facts/code-facts.js help · node devtools/code-facts/code-facts.js where camera · … --root <bim-ootb> --compiler-root <bim-compiler>
'use strict';
const path = require('path'), cp = require('child_process');
const argv = process.argv.slice(2);
const flags = new Set(['--root', '--compiler-root', '--extra-logs', '--transcript', '--check', '--as-of', '--stuck-days', '--legacy-root', '--legacy', '--limit', '--record', '--db', '--line', '--base', '--out', '--file', '--table', '--function', '--name', '--holds', '--for', '--query', '--what', '--accept', '--why', '--seed', '--app', '--rules', '--mode', '--insert', '--ad']);
const pos = argv.filter((a, i) => !flags.has(a) && !flags.has(argv[i - 1]));
const S = require(path.join(__dirname, '..', 'mcp', 'code-facts', 'server.js'));   // reads --root / --compiler-root from the same argv
const tool = n => S.TOOLS.find(t => t.name === n);

// verb -> [tool, argument name, what it answers, a typed example]
const VERBS = [
  ['where', 'where_is_field_set', 'field', 'where APP.<field> is written', 'code-facts where camera'],
  ['uses', 'where_is_field_used', 'field', 'every write and read of APP.<field>', 'code-facts uses camera'],
  ['tag', 'what_is_tag', 'tag', 'what a §TAG means and who prints it', 'code-facts tag §BUMP'],
  ['loaded', 'how_is_file_loaded', 'file', 'how a file reaches a user (start-up, offline, lazy)', 'code-facts loaded viewer/scene.js'],
  ['cost', 'cost_if_deployed', 'base', 'what a deploy of your changes would cost users', 'code-facts cost origin/main'],
  ['last', 'last_logged_value', 'file', 'the last logged § values of a file', 'code-facts last viewer/scene.js'],
  ['context', 'context_for_file', 'file', 'everything the indexes say about one file', 'code-facts context viewer/cost_panel.js'],
  ['check', 'ship_check', 'base', 'the pre-ship checks, stop at the first failure; --ci = CI\'s own fast checks, run here (scripts/ci/fast_local.js reads them from .github/workflows/ci.yml; --list, --only <name>, --from <nn>)', 'code-facts check --ci'],
  ['story', 'doctor_story', 'journal', 'a record\'s transactions from a kernel journal file: who, when, before -> after (read-only, no database)', 'code-facts story journal.jsonl --record c_invoice:100001'],
  ['doctor', 'doctor_findings', 'db', 'the SQL Doctor on a SQLite file: findings, the legacy line each rule comes from, the repair (read-only)', 'code-facts doctor erp/ad_seed.db --as-of 2026-12-03'],
];
const EXTRA = [
  ['about', 'what do we already have about a word (ask before writing): about <word> [<word>]: rows of the Code Dictionary whose names hold it: facts, tables and columns, every function that writes those tables whatever its own name, § tags, functions, then `says`: a file whose header, or a function whose comment directly above it, holds every word (what the code says it does, where no name holds the words), witnesses (--all, --limit N, --app, --json)', 'code-facts about storey floor'],
  ['run', 'start a witness the one way (JASAD Y3): any kind, a browser one too, one at a time, with the repo\'s own module folders on NODE_PATH; its own § verdict line is the verdict (a missing module is NOT-STARTED, never a FAIL), and the run is recorded with the state of the changed files, which is what `impact --changed --gate` reads', 'code-facts run modeller/tests/witness_grid_wings.js'],
  ['pure', 'the core-purity scan (W-CORE-PURE), its verdict line', 'code-facts pure'],
  ['bump', 'scripts/bump.js with your arguments (dry run unless --write)', 'code-facts bump modeller/arc_editable.js'],
  ['q', 'ask a SQLite file the iDempiere Query way, or a saved question: q @writers <table> (q @ lists them; --db <file> for a building or the ERP, --db starter for the Duplex sample\'s elements_meta, shipped as SQL; read-only; --legacy <dir> or $CODE_FACTS_LEGACY = an iDempiere source checkout, so @ports-of MInvoice.completeIt can name the Java method)', 'code-facts q \'new Query("CF_TableAccess","TableName=? AND Mode=?").setParameters("tasks","W").list()\''],
  ['ad', 'ask the Application Dictionary, live (never a copy): ad <Table> lists its columns (name, reference, a list\'s values or the table pointed at, the code registered on each) and where a user meets it; ad <Table>.<Column> gives that column\'s dictionary row, then every layer of code that fires on it with its line and Java file. The app\'s own dictionary is asked (the headless kernel: seed, patch file, boot overlays); --ad <file> asks a saved tenant. Saved questions: q @column, @columns, @list, @windows-of, @code-of-window, @window-of', 'code-facts ad C_Order.DocStatus'],
  ['dict', 'build the Code Dictionary: the three apps and common/ as tables: SQL statements, shared-object fields, § tags, modules, the steps of every function (about 30 s; --app viewer for one, --bundle for the ERP windows, --declare for the contract). Writes $CODE_FACTS_DICT when set (a worktree\'s own file), else this checkout\'s own file under ~/.cache/bim_code_facts/; --out <file> for another', 'code-facts dict'],
  ['impact', 'what must I re-check if I change this function: the tables / fields it writes, every other function that reads them, its callers, the witnesses of those files (with their last verdict), how they load (--all lists a name with more than 40 readers, --json; --changed --gate = every PROVES witness of your change must have a recorded PASS on this state of the changed files, else BLOCKED with the command to run (it runs nothing; known reds: tests/known_red.json; slow ones left to the night run: tests/nightly_heavy.json); --changed [--base origin/main] = the witnesses your change should run, those that PROVE a changed file first, the ones that only name it counted; --changed --run runs the ones in tests/ci_fast_tier.json, one at a time, and says why each other one was not run). Follows what the text proves: a function passed as a value, an event handler, a table name built at run time have no row', 'code-facts impact viewer/grid_overlay.js A.replayGridMove'],
  ['ratchet', '--gate: the numbers that say how much of the code the dictionary can read (checked on every PR), with the new rows of any that got worse and the two ways out; --accept <name> --why "<reason>" moves one baseline with its reason. Without --gate: the numbers that may only fall (or only rise): each one a command of this repo prints, against ONE baseline file (devtools/code-facts/ratchets.json): Name | Baseline | Now | Verdict (SAME / BETTER / WORSE); exit 1 on WORSE or a command that printed no number; --write moves a BETTER value in (never a worse one); a manual: line needs a browser run and is NOT MEASURED (a few minutes: it builds the dictionary once)', 'code-facts ratchet'],
  ['sustain', 'the SUSTAIN numbers (how hard the code is to keep up), from the tree and 90 days of git: own files over 2,000 lines, the longest, vendored libraries in two versions, bytes of identical vendored copies, file pairs that always change together, files per commit (p90), the share of commits touching a sw.js. sustain <name> --value prints one number (a ratchet\'s how); --json the rows', 'code-facts sustain'],
  ['scale', 'the SCALE numbers, HARVESTED from saved bake / witness logs (runs nothing): heap per million vertices, the largest model loaded, geometry released off screen; a table of each building found (heap peak, log, code stamp, STALE when older than 60 days). scale <name> --value prints one number, or NOT MEASURED and why', 'code-facts scale'],
  ['new', 'start something new from a row: new writer --file <f> --table <t> --function <fn> (a skeleton + its owner line in <app>/questions.json) · new field --file <f> --name <n> --holds <what> (A.<n> = null in the file\'s setup function; refused when the object holds it) · new witness --for <file> [--what <what it proves, no comma>] (the New-witness stub + its PROVES: line) · new question --name <n> --query \'new Query(…)…\' (your own queries.json). A dry run unless --write; never overwrites; prints the witness to run', 'code-facts new writer --file viewer/x.js --table tasks --function saveTask'],
  ['complete', 'what the editor would offer at a place: complete <file> <line> <col> (1-based): tables / columns inside SQL, the shared object\'s fields, § tags, a module\'s members, each from the Code Dictionary; nothing in a comment or a plain string (--json)', 'code-facts complete viewer/grid_overlay.js 2002 18'],
  ['advise', 'what CI would say about one file, before the push: advise <file>: undeclared-writer (a table written by a file not on its line in <app>/questions.json: CI fails it; --fix adds the file to that line), unknown-table / unknown-column (SQLite on the reference databases), run-time-sql (a table name built from literals: write it in the SQL), new-field (the first write anywhere of a field: declare its owner), untied (a use of the shared object the index cannot tie). Rows Line | Col | Rule | Severity | Message | Fix; --rules all (or a,b) turns on the rules that are off by default; --json', 'code-facts advise viewer/grid_overlay.js'],
  ['drill', 'something to practise on: ONE function of the Code Dictionary (2 to 8 touch rows, one a write) and five questions about it; the same --seed N gives the same function, no seed = today\'s (one a day); --app viewer|modeller|erp; then drill --answer prints the rows of @touches, @outline (counted) and @callers. Reads only', 'code-facts drill'],
  ['pattern', 'how this app already reads or writes a table, to copy: pattern <table> --mode R|W [--file <file> | --app <app>]: the statements of the app on that table grouped by their shape (literals and parameters as ?), most used first, with the handle your file uses most and the example each shape was copied from; --insert <rank> prints the text to insert (a comment naming the example, then the statement); a table the app never reads / writes: "no example in this app", nothing invented (--json)', 'code-facts pattern tasks --mode W --file viewer/schedule_author.js'],
  ['broken', 'what did my change break, as an editor lists compile errors: the field index of the base commit against the working tree; each read of a shared-object field that had a writer and has none now, as file:line (and each read of a new name nothing sets). About 15 s; the base index is built once per commit. --tables adds what your table change broke: each SQL statement (and DictSave call) SQLite prepared at the base and refuses now, with its message and the CREATE / ALTER that changed (the base side is built once per commit). Exit 1 when app code is in a list', 'code-facts broken --tables --base origin/main'],
  ['review', 'the review of a branch as rows, before you ask for one: Kind | File | Line | What | Verdict | Do, the working tree against the commit the branch left --base at (origin/main): new tables and writers and whether they are declared, new row saves, statements SQLite cannot read, fields, globals, § tags, witnesses, the gated ratchets that moved, and each changed file the dictionary did not read. --all: every ratchet, not only the gated ones (minutes more); --md: the same rows as a Markdown table for the pull request; --json; --limit N. Two dictionary builds (the base one is kept per commit); it edits nothing and gates nothing: exit 0 with rows', 'code-facts review --base origin/main'],
  ['unread', 'the fields of the shared object that are set and read by no app code: the cleaning work list, with the tests that still read each (unread <path> for one file or folder; --limit N). --reasons: each field with the one reason it stays, or CUT (safe by rule: a plain value, set in whole statements, named nowhere else; fenced files are listed, never cut; --also <repo>[@ref] searches another repo for the name too, --skip <regex> leaves files out). --cut --write removes the CUT ones. A field set on purpose for nobody: put `// KEEP: <why>` on the line of its write (class kept, never cut). --twice: the functions defined in more than one file of one app', 'code-facts unread --reasons viewer/walk.js'],
  ['contract', 'the writers contract: is every file that writes a table on that table\'s line in <app>/questions.json? (--app viewer for one) Then the direction: is every file one app takes from another a "takes <file>" line there? (an app uses common/, never another app)', 'code-facts contract --app viewer'],
  ['session', 'one Claude Code session: tokens, PRs, URL load change (last | history [N] | --transcript F)', 'code-facts session last'],
];
// the cockpit's four jobs (PART G, G6): each verb is under exactly one heading; W-CF-QUERY Q11 checks that none is lost
const GROUPS = [['Ask the code', ['about', 'where', 'uses', 'tag', 'loaded', 'last', 'context', 'q', 'ad', 'complete', 'drill', 'dict']], ['Ship safely', ['impact', 'run', 'review', 'broken', 'unread', 'advise', 'pattern', 'ratchet', 'sustain', 'scale', 'new', 'cost', 'check', 'pure', 'bump', 'contract']], ['Look at data', ['story', 'doctor']], ['This session', ['session']]];
function help(verb) {
  if (verb) {
    const v = VERBS.find(x => x[0] === verb); if (v) return 'code-facts ' + v[0] + ' <' + v[2] + '>: ' + tool(v[1]).description + '\n';
    const e = EXTRA.find(x => x[0] === verb); if (e) return 'code-facts ' + e[0] + ': ' + e[1] + '\n';
    return null;
  }
  const rows = VERBS.map(v => [v[0], v[3], v[4]]).concat(EXTRA), byName = {}; rows.forEach(r => { byName[r[0]] = r; });
  const w0 = Math.max(...rows.map(r => r[0].length)), w1 = Math.max(...rows.map(r => r[1].length));
  return 'code-facts: facts about this codebase from its own indexes (the same answers as Code Facts and the code-facts server).\n' +
    GROUPS.map(g => g[0] + '\n' + g[1].filter(n => byName[n]).map(n => byName[n]).map(r => '  ' + r[0].padEnd(w0) + '   ' + r[1].padEnd(w1) + '   e.g. ' + r[2]).join('\n')).join('\n') + '\n' +
    'help <verb> for one verb · read-only except bump · --root <bim-ootb> --compiler-root <bim-compiler>\n';
}
const run = (file, args) => { const r = cp.spawnSync(process.execPath, [file, ...args], { cwd: S.ROOT, stdio: 'inherit' }); return r.status == null ? 1 : r.status; };

// `q` (PART G, G1): the person's own Query expression, evaluated with Query bound to one SQLite file. Read-only: query.js builds SELECTs only.
async function askQuery(expr) {
  const fs = require('fs'), P = require(path.join(S.ROOT, 'witness_kit', 'paths.js')), Query = require(path.join(__dirname, 'query.js'));
  const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  if (!expr) { process.stderr.write('code-facts q needs a Query expression\n' + help('q')); return 1; }
  // F2: --db starter = an in-memory database built from devtools/code-facts/starter/duplex_meta.sql (the Duplex sample's elements_meta), for a checkout with no building DB
  const starter = opt('--db') === 'starter';
  const own = !opt('--db'), file = own ? require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(S.ROOT) : starter ? path.join(__dirname, 'starter', 'duplex_meta.sql') : path.resolve(opt('--db'));   // B1: the same file `dict` writes ($CODE_FACTS_DICT, else this checkout's own)
  if (!fs.existsSync(file)) { process.stderr.write('code-facts q: no database at ' + file + (own ? '\nThe code dictionary is generated, not stored. Run: node devtools/code-facts/code-facts.js dict   (it runs scripts/gen_code_dict.js)\n' : '\n')); return 1; }
  const SQL = await require(P.nodeModule('sql.js'))(), db = starter ? await require(path.join(__dirname, 'starter', 'make_starter.js')).open() : new SQL.Database(fs.readFileSync(file));
  if (own) {
    let head = ''; try { head = cp.execFileSync('git', ['-C', S.ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git */ }
    let made = ''; try { made = db.exec("SELECT Value FROM CF_Meta WHERE Name='head'")[0].values[0][0]; } catch (e) { /* not a code dictionary */ }
    if (head && made && head !== made) process.stderr.write('code-facts q: stale: the dictionary was generated at ' + made.slice(0, 9) + ', this tree is at ' + head.slice(0, 9) + '. Run: node devtools/code-facts/code-facts.js dict\n');
  }
  // JASAD V1: on the Code Dictionary, a question may also ask the Application Dictionary. It is ASKED (the headless kernel is started for it), never copied: a Query on a table
  //   that is not a CF_ table goes to it, and AD.<name>(…) are the questions that need both sides (devtools/code-facts/ad_ref.js).
  let Bound = Query.on(db), AD = null;
  if (own && SAVED.needsAd(expr)) {
    const R = require(path.join(__dirname, 'ad_ref.js')), D = await R.open({ root: S.ROOT, ad: opt('--ad') });
    if (!D.ok) { process.stderr.write('code-facts q: ' + D.why + '\n'); db.close(); return 1; }
    process.stderr.write(D.line + '\n');
    const QD = Bound, QA = Query.on({ query: D.q });
    Bound = function (tableName, whereClause) { return new (/^CF_/i.test(String(tableName)) ? QD : QA)(tableName, whereClause); };
    AD = R.api(D, QD);
  }
  let v;
  try { v = SAVED.run(expr, Bound, AD, { legacy: opt('--legacy') || opt('--legacy-root') }); if (v && v.say) process.stderr.write('code-facts q: ' + v.say + '\n'); }
  catch (e) { process.stderr.write('code-facts q: ' + (e && e.message) + '\n'); db.close(); return 1; }
  db.close();
  if (!argv.includes('--json') && Array.isArray(v) && v.length && v[0] && v[0].WitnessFile != null && v[0].LastVerdict === undefined) { const IM = require(path.join(__dirname, 'impact.js')); v = v.map(r => Object.assign({}, r, { LastVerdict: IM.lastVerdict(r.WitnessFile) })); }   // A1: a witness's last verdict is read live, never stored; only in the printed table: --json stays the Query's own rows
  if (argv.includes('--json')) { process.stdout.write(JSON.stringify(v, null, 1) + '\n'); return 0; }
  const list = Array.isArray(v) ? v : (v && typeof v === 'object') ? [v] : null;
  if (!list) { process.stdout.write(String(v) + '\n'); return 0; }
  printTable(list);
  return 0;
}
/** Rows as a terminal table (the first row's columns, or `cols`); --limit N rows, 50 by default. */
function printTable(list, cols) {
  const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  const lim = Math.max(1, +opt('--limit') || 50), shown = list.slice(0, lim); cols = cols || (shown.length ? Object.keys(shown[0]) : []);
  const cell = x => { const t = x == null ? '' : String(x).replace(/\s+/g, ' '); return t.length > 60 ? t.slice(0, 59) + '…' : t; };
  const w = cols.map(c => Math.max(c.length, ...shown.map(r => cell(r[c]).length)));
  const line = a => a.map((t, i) => t.padEnd(w[i])).join('  ').trimEnd();
  if (cols.length) process.stdout.write(line(cols) + '\n' + shown.map(r => line(cols.map(c => cell(r[c])))).join('\n') + '\n');
  process.stdout.write(list.length + ' row(s)' + (list.length > shown.length ? ', ' + (list.length - shown.length) + ' more not shown (--limit ' + list.length + ', or --json)' : '') + '\n');
}

// `impact` (JASAD A2 / A3): the where-used chain, from devtools/code-facts/impact.js (ONE lib with the VS Code add-on)
// `run` (JASAD Y3): ONE way to start a witness, any kind: the repo's module folders on NODE_PATH, its own § verdict line read, the run recorded with the state of the changed files
async function runVerb(files) {
  const fs = require('fs'), GT = require(path.join(__dirname, 'gate.js'));
  if (!files.length) { process.stderr.write('code-facts run needs one witness file or more\n'); return 1; }
  let tree = ''; const dict = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(S.ROOT);
  if (fs.existsSync(dict)) { try { const P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), SQL = await require(P.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict)), IM = require(path.join(__dirname, 'impact.js')), base = (() => { const i = argv.indexOf('--base'); return i >= 0 ? argv[i + 1] : 'origin/main'; })();
    const r = IM.changed(require(path.join(__dirname, 'query.js')).on(db), { root: S.ROOT, base }); db.close(); if (r.ok) tree = GT.tree(S.ROOT, r.functions.map(f => f.file)); else process.stderr.write('code-facts run: the run is recorded without the state of the changed files (' + r.why + ')\n'); } catch (e) { process.stderr.write('code-facts run: no tree (' + e.message + ')\n'); } }
  else process.stderr.write('code-facts run: no Code Dictionary, so the run is recorded without the state of the changed files (the gate will call it STALE). Run: node devtools/code-facts/code-facts.js dict\n');
  const out = await GT.run({ root: S.ROOT, witnesses: files, tree, onStart: (w, i, n) => process.stdout.write('running ' + i + '/' + n + ' ' + w + '\n') });
  out.forEach(r => process.stdout.write(r.Verdict.padEnd(12) + ' ' + r.Witness + ' (' + r.Seconds + ' s) ' + r.Said + '\n' + GT.ranLine(r) + '\n'));
  const bad = out.filter(r => r.Verdict !== 'PASS').length; process.stdout.write('§WITNESS_RUN_ONE ran=' + out.length + ' pass=' + (out.length - bad) + ' not_pass=' + bad + ' tree=' + (tree || '-') + ' verdict=' + (bad ? 'FAIL' : 'PASS') + '\n'); return bad ? 1 : 0;
}
async function impactVerb(args) {
  const fs = require('fs'), P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), IM = require(path.join(__dirname, 'impact.js')), Query = require(path.join(__dirname, 'query.js'));
  const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  const file = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(S.ROOT);
  if (!fs.existsSync(file)) { process.stderr.write('code-facts impact: no Code Dictionary at ' + file + '. Run: node devtools/code-facts/code-facts.js dict\n'); return 1; }
  const SQL = await require(P.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(file)), Q = Query.on(db);
  try {
    if (argv.includes('--changed')) {
      const r = IM.changed(Q, { root: S.ROOT, base: opt('--base') || 'origin/main', all: argv.includes('--all') });
      if (!r.ok) { process.stderr.write('code-facts impact --changed: ' + r.why + '\n'); return 1; }
      let concepts = ''; try { concepts = require(path.join(__dirname, 'concepts.js')).changedLine(Q, [...IM.changedLines(S.ROOT, r.base).keys()]); } catch (e) { /* no concept table, or no diff: said by nothing */ }   // JASAD U1
      if (concepts) concepts += '\n'; concepts = IM.leftOut(r) + concepts;   // §SOC S2: what was left out, by name, before the line
      if (argv.includes('--gate')) {   // JASAD Y1: it runs nothing; every PROVES witness of the change must have a recorded PASS on this state of the changed files
        const GT = require(path.join(__dirname, 'gate.js')), g = GT.gate({ root: S.ROOT, rows: r.rows, functions: r.functions, base: r.base });
        if (argv.includes('--json')) { process.stdout.write(JSON.stringify({ rows: g.rows, stats: g.stats, line: GT.line(g.stats), left: r.left, wrappers: r.wrappers, dropped: r.dropped }, null, 1) + '\n'); return g.stats.verdict === 'BLOCKED' ? 1 : 0; }
        if (g.rows.length) printTable(g.rows, ['Witness', 'State', 'Said']);
        const todo = g.rows.filter(x => x.Command); if (todo.length) process.stdout.write('run, then ask again:\n  node devtools/code-facts/code-facts.js run ' + todo.map(x => x.Witness).join(' ') + '\n');
        process.stdout.write(concepts + IM.changedLine(r.stats) + '\n' + GT.line(g.stats) + '\n'); return g.stats.verdict === 'BLOCKED' ? 1 : 0;
      }
      const RW = require(path.join(__dirname, 'run_witnesses.js')), json = argv.includes('--json'), all = argv.includes('--all'), COLS = ['Witness', 'Strength', 'Because', 'LastVerdict', 'NotRun'];   // R7: ranked and cut; --run runs the fast-tier ones
      const run = argv.includes('--run') ? await RW.run({ root: S.ROOT, rows: r.rows, all, onStart: json ? null : (w, i, n) => process.stdout.write('running ' + i + '/' + n + ' ' + w.Witness + '\n') }) : null;
      const code = !run || !r.functions.length ? 0 : run.stats.verdict === 'FAIL' ? 1 : run.stats.verdict === 'PASS' ? 0 : 2;
      if (json) { process.stdout.write(JSON.stringify(Object.assign({ functions: r.functions, rows: r.rows, stats: r.stats, left: r.left, wrappers: r.wrappers, dropped: r.dropped }, run ? { run: { ran: run.ran, listed: run.listed, stats: run.stats, line: RW.line(run.stats) } } : {}), null, 1) + '\n'); return code; }
      if (!r.functions.length) process.stdout.write((r.stats.comments_only ? 'No code of a named function changed' : 'No named function of the Code Dictionary holds a changed line') + ' (against ' + r.base + '): nothing to list.\n');
      else {
        const k = RW.rank(S.ROOT, r.rows);
        process.stdout.write(r.functions.length + ' changed function(s): ' + r.functions.map(f => f.file + ' ' + f.Name).slice(0, 12).join(' · ') + (r.functions.length > 12 ? ' …' : '') + '\n');
        if (run) { run.ran.forEach(x => process.stdout.write(RW.say(x) + '\n')); if (run.listed.length) { process.stdout.write('not run:\n'); printTable(run.listed, COLS); } }
        else printTable(all ? k.shown.concat(k.tail) : k.shown, COLS);
        if (!all && k.tail.length) process.stdout.write(RW.tailLine(k.tail.length) + '\n');
      }
      process.stdout.write(concepts + IM.changedLine(r.stats) + '\n' + (run ? RW.line(run.stats) + '\n' : '')); return code;
    }
    if (args.length < 2) { process.stderr.write('code-facts impact needs <file> <function> (or --changed)\n' + help('impact')); return 1; }
    const r = IM.impact(Q, { file: args[0], fn: args[1], line: opt('--line'), all: argv.includes('--all') });
    if (!r.ok) { process.stderr.write('code-facts impact: ' + r.why + '\n'); return 1; }
    if (argv.includes('--json')) { process.stdout.write(JSON.stringify(r.rows, null, 1) + '\n'); return 0; }
    if (r.quiet) process.stdout.write(r.quiet + '\n');
    printTable(r.rows, IM.COLS);
    const s = r.stats; process.stdout.write(`§IMPACT file=${args[0]} function=${r.fn.Name} line=${r.fn.Line} writes=${s.writes} readers=${s.readers} summarised=${s.summarised} callers=${s.callers} proves=${s.proves} names=${s.names}\n`);
    return 0;
  } finally { db.close(); }
}

// saved questions (PART G, G6): ONE implementation with the VS Code add-on (saved.js)
const SAVED = require(path.join(__dirname, 'saved.js')), savedList = () => SAVED.list();
async function savedQuery(name, args) {
  let list; try { list = savedList(); } catch (e) { process.stderr.write('code-facts q: ' + e.message + '\n'); return 1; }
  if (!name) { const w = Math.max(...list.map(q => q.name.length)); process.stdout.write('saved questions (code-facts q @<name> [arguments]):\n' + list.map(q => '  @' + q.name.padEnd(w) + '   ' + q.what + '   e.g. code-facts q ' + (q.example || '@' + q.name) + (q.from === 'yours' ? '   (yours)' : '')).join('\n') + '\nyour own: ~/.config/code-facts/queries.json (same shape as devtools/code-facts/queries.json)\n'); return 0; }
  const q = list.find(x => x.name === name);
  if (!q) { process.stderr.write('code-facts q: no saved question "@' + name + '". They are: ' + list.map(x => '@' + x.name).join(' ') + '\n'); return 1; }
  const need = SAVED.arity(q);
  if (args.length < need) { process.stderr.write('code-facts q @' + name + ' needs ' + need + ' argument(s), ' + args.length + ' given. e.g. code-facts q ' + (q.example || '@' + name) + '\n'); return 1; }
  return askQuery(SAVED.expand(q, args));   // an argument is a quoted string, never code
}

if (require.main === module) (async () => {
  const [verb, ...rest] = pos;
  if (!verb || verb === 'help') { const t = help(rest[0]); if (t == null) { process.stderr.write(help()); process.exit(1); } process.stdout.write(t); return; }
  if (verb === 'about') { process.exitCode = await require(path.join(__dirname, 'about.js')).cli(argv, S.ROOT, rest); return; }   // JASAD T0: devtools/code-facts/about.js (ONE lib)
  if (verb === 'pure') { process.exitCode = run(path.join(S.ROOT, 'erp', 'tests', 'witness_core_pure.js'), []); return; }
  if (verb === 'session') {   // §F.37 (owner F-26): local files only; --hook = the SessionEnd hook (stdin JSON; prints to stderr, exit 2 = shown to the user)
    const SS = require(path.join(__dirname, 'session.js'));
    if (rest[0] === 'history') { process.stdout.write(SS.history(+rest[1] || 10) + '\n'); return; }
    let file = null, hook = argv.includes('--hook');
    const ti = argv.indexOf('--transcript'); if (ti >= 0) file = argv[ti + 1];
    if (hook) { try { const j = JSON.parse(require('fs').readFileSync(0, 'utf8') || '{}'); file = j.transcript_path || null; } catch (e) { file = null; } }
    if (!file) file = SS.lastTranscript(process.cwd());
    if (!file) { process.stderr.write('code-facts session: no Claude Code transcript found for ' + process.cwd() + ' (pass --transcript <file>)\n'); process.exit(1); }
    const r = SS.summarise(file, S.ROOT);
    if (hook) { process.stderr.write(r.text + '\n'); process.exit(2); }
    process.stdout.write(r.text + '\n' + r.line + '\n'); return;
  }
  if (verb === 'ad') {   // JASAD V1: the short form of q @columns / q @column, with where a user meets the table
    const a = rest.filter((x, i) => !/^--/.test(x) && !flags.has(rest[i - 1]))[0] || '', m = /^([A-Za-z_][A-Za-z0-9_]*)(?:\.([A-Za-z_][A-Za-z0-9_]*))?$/.exec(a);
    if (!m) { process.stderr.write('code-facts ad needs <Table> or <Table>.<Column>\n' + help('ad')); process.exit(1); }
    const R = require(path.join(__dirname, 'ad_ref.js')), ai = argv.indexOf('--ad'), D = await R.open({ root: S.ROOT, ad: (ai >= 0 ? argv[ai + 1] : null) || process.env.CODE_FACTS_AD });
    if (!D.ok) { process.stderr.write('code-facts ad: ' + D.why + '\n'); process.exit(1); }
    process.stderr.write(D.line + '\n');
    const rows = m[2] ? R.column(D, m[1], m[2]) : R.columns(D, m[1]), json = argv.includes('--json');
    if (!rows.length) { process.stderr.write('code-facts ad: the dictionary has no ' + (m[2] ? 'column ' + m[1] + '.' + m[2] : 'table ' + m[1]) + ' (a BIM or a tool table is not in it: code-facts q @writers ' + m[1] + ')\n'); process.exit(1); }
    if (json) { process.stdout.write(JSON.stringify(m[2] ? rows : { columns: rows, windows: R.windowsOf(D, m[1]) }, null, 1) + '\n', () => process.exit(0)); return; }   // the add-on reads this through a pipe: leave only when it is flushed
    printTable(rows);
    if (!m[2]) { const w = R.windowsOf(D, m[1]); process.stdout.write('\nwhere a user meets it:\n'); if (w.length) printTable(w); else process.stdout.write('on no window\n');
      process.stdout.write('\nthe code on it: code-facts q @writers ' + m[1].toLowerCase() + ' · q @readers ' + m[1].toLowerCase() + ' · one column: code-facts ad ' + m[1] + '.<Column>\n'); }
    process.exit(0);   // the kernel keeps no timer of ours, but its modules may: the answer is printed, leave
  }
  if (verb === 'q') { const a = rest.filter((x, i) => !/^--/.test(x) && !flags.has(rest[i - 1])); process.exitCode = /^@/.test(a[0] || '') ? await savedQuery(a[0].slice(1), a.slice(1)) : await askQuery(a[0]); return; }
  if (verb === 'broken' || verb === 'unread') {   // JASAD O1: devtools/code-facts/fields.js (ONE lib over the field index's own sites file)
    const F = require(path.join(__dirname, 'fields.js')), bi = argv.indexOf('--base'), li = argv.indexOf('--limit'), lim = li >= 0 ? Number(argv[li + 1]) : 50;
    if (verb === 'broken') {
      const base = bi >= 0 ? argv[bi + 1] : 'HEAD', r = F.broken({ root: S.ROOT, base });
      let t = null, tErr = '';   // R5: --tables adds the table side (devtools/code-facts/broken_tables.js); it failing never hides the field list
      const BT = argv.includes('--tables') ? require(path.join(__dirname, 'broken_tables.js')) : null;
      if (BT) { try { t = await BT.brokenTables({ root: S.ROOT, base }); } catch (e) { tErr = String(e && e.message || e).split('\n')[0]; } }
      const tLine = !BT ? '' : t ? BT.line(t) : '§BROKEN_TABLES verdict=INCONCLUSIVE why=' + JSON.stringify(tErr);
      process.exitCode = r.stats.verdict === 'BROKEN' || (t && t.stats.verdict === 'BROKEN') ? 1 : 0;
      if (argv.includes('--json')) {   // O4: the add-on's Problems list reads this
        const rows = r.rows.map(x => Object.assign({ Message: F.say(x).replace(/^[^ ]+ (?:error|warning \(a test\)): /, '') }, x)).concat(t ? t.rows.map(x => Object.assign({ Message: BT.message(x) }, x)) : []);
        process.stdout.write(JSON.stringify({ rows, stats: r.stats, base: r.base, line: F.brokenLine(r), tables: BT ? { stats: t ? t.stats : { verdict: 'INCONCLUSIVE', why: tErr }, hidden: t ? t.hidden : [], parse: t ? t.parse : [], line: tLine } : undefined }) + '\n'); return;
      }
      const print = (rows, say) => { rows.slice(0, lim).forEach(x => process.stdout.write(say(x) + '\n')); if (rows.length > lim) process.stdout.write('… ' + (rows.length - lim) + ' more (--limit N)\n'); };
      print(r.rows, F.say); process.stdout.write(F.brokenLine(r) + '\n');
      if (BT) { if (t) { print(t.rows, BT.say); print(t.hidden, BT.sayHidden); t.parse.forEach(x => process.stdout.write('does not parse, its statements were not read: ' + x + '\n')); } process.stdout.write(tLine + '\n'); }
      return;
    }
    const valueFlags = ['--limit', '--also', '--skip'], under = rest.filter((x, i) => !/^--/.test(x) && !valueFlags.includes(rest[i - 1]))[0];
    if (argv.includes('--reasons') || argv.includes('--cut')) {   // O3 the comb (devtools/code-facts/comb.js): each field with the one reason it stays, or CUT; --cut --write removes the CUT ones
      const all = f => argv.map((x, i) => x === f ? argv[i + 1] : null).filter(Boolean), C = require(path.join(__dirname, 'comb.js'));
      const r = C.comb({ root: S.ROOT, under, also: all('--also'), skip: all('--skip'), write: argv.includes('--cut') && argv.includes('--write') });
      r.rows.filter(x => argv.includes('--reasons') || x.Class === 'CUT').slice(0, lim).forEach(x => process.stdout.write(x.File + ':' + x.Line + ': APP.' + x.Field + ': ' + x.Class + (x.Detail ? ' (' + x.Detail + ')' : '') + '\n'));
      process.stdout.write(C.line(r.stats) + '\n' + (r.stats.written ? 'Now run: code-facts broken   (it must say lost_writer=0), then the witnesses of the changed files.\n' : '')); process.exitCode = r.stats.refused.length ? 1 : 0; return;
    }
    const u = F.unread({ root: S.ROOT, under });
    if (argv.includes('--json')) { process.stdout.write(JSON.stringify({ rows: u.rows, fields: u.fields }) + '\n'); return; }   // each row carries Kept (the reason, '' = none) and KeepEmpty
    u.rows.slice(0, lim).forEach(x => process.stdout.write(x.File + ':' + x.Line + ': APP.' + x.Field + ' is set here' + (x.Writes > 1 ? ' (and ' + (x.Writes - 1) + ' more)' : '') + '; no app code reads it' + (x.TestReads ? '; read by ' + x.TestFiles : '') + (x.Kept ? '; KEPT: ' + x.Kept : x.KeepEmpty ? '; KEEP with no reason (not kept)' : '') + '\n'));
    if (u.rows.length > lim) process.stdout.write('… ' + (u.rows.length - lim) + ' more (--limit N)\n');
    const kept = u.rows.filter(x => x.Kept).length, twice = under ? null : require(path.join(__dirname, 'comb.js')).definedTwice(S.ROOT, u.all);   // O5, O1b (#4279); the whole tree only: a narrowed run would under-count
    if (argv.includes('--twice') && twice) twice.forEach(t => process.stdout.write('APP.' + t.Field + ' is a function defined in ' + new Set(t.Files.map(f => f.split(':')[0])).size + ' files of ' + t.App + ': ' + t.Files.join(' · ') + '\n'));
    process.stdout.write('§UNREAD fields=' + u.fields + ' set_never_read=' + u.rows.length + ' of_those_read_by_a_test=' + u.rows.filter(x => x.TestReads).length + ' kept=' + kept + ' unexplained=' + (u.rows.length - kept) + (twice ? ' defined_twice=' + twice.length : '') + (under ? ' under=' + under : '') + '\n'); return;
  }
  if (verb === 'review') {   // JASAD R3: devtools/code-facts/review.js (ONE lib with the add-on's Code Facts: Review my branch)
    const RV = require(path.join(__dirname, 'review.js')), opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
    const r = await RV.review({ root: S.ROOT, base: opt('--base'), all: argv.includes('--all'), ratchets: opt('--file') && path.resolve(opt('--file')) });
    if (argv.includes('--json')) process.stdout.write(JSON.stringify({ rows: r.rows.map(x => Object.assign({}, x, RV.problem(x))), stats: r.stats, base: r.base, line: RV.line(r) }) + '\n');
    else if (argv.includes('--md')) process.stdout.write(RV.md(r));
    else { if (r.rows.length) printTable(r.rows, RV.COLS); process.stdout.write(RV.line(r) + '\n'); }
    return;
  }
  if (verb === 'ratchet') {   // JASAD C1: devtools/code-facts/ratchet.js (ONE lib); --file <ratchets.json> for another baseline file (the witness's planted one)
    const RT = require(path.join(__dirname, 'ratchet.js')), fi = argv.indexOf('--file'), bi = argv.indexOf('--base'), o = { root: S.ROOT, file: fi >= 0 ? path.resolve(argv[fi + 1]) : undefined, base: bi >= 0 ? argv[bi + 1] : 'origin/main' };
    const ai = argv.indexOf('--accept'), wi = argv.indexOf('--why');
    if (ai >= 0) {   // C2: accept a worse value, with its reason, as a reviewed line of the baseline file
      if (wi < 0 || !String(argv[wi + 1] || '').trim()) { process.stderr.write('code-facts ratchet --accept ' + (argv[ai + 1] || '<name>') + ': refused: an acceptance needs its reason, --why "<what changed and why the tools may read less>"\n'); process.exitCode = 1; return; }
      const doc = RT.load(o.file), one = doc.ratchets.find(x => x.name === argv[ai + 1]); if (!one) { process.stderr.write('code-facts ratchet: no ratchet named ' + argv[ai + 1] + '\n'); process.exitCode = 1; return; }
      const r0 = RT.run(Object.assign({}, o, { only: one.name })), a = RT.accept(o, r0, one.name, argv[wi + 1]);
      process.stdout.write(a.ok ? '§RATCHET_ACCEPT name=' + a.name + ' value=' + a.value + ' why=' + JSON.stringify(argv[wi + 1]) + ' (commit the baseline file: the reason is a line of the PR)\n' : 'code-facts ratchet --accept: ' + a.why + '\n'); process.exitCode = a.ok ? 0 : 1; return;
    }
    const r = argv.includes('--gate') ? await RT.gate(o) : RT.run(o);
    if (argv.includes('--scorecard')) {   // JASAD J3: every line of the baseline file, Scalable or Sustainable, with how it is measured and whether CI gates it
      const rows = RT.scorecard(r, RT.load(o.file)); let head = ''; try { head = require('child_process').execFileSync('git', ['-C', S.ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch (e) { /* no git */ }
      if (argv.includes('--md')) process.stdout.write(RT.scorecardMd(rows, head, new Date().toISOString().slice(0, 10)));
      else printTable(rows.map(x => Object.assign({}, x, { How: String(x.How).slice(0, 60), AtCommit: String(x.AtCommit).slice(0, 40), Verdict: x.Verdict + (x.Why ? ': ' + String(x.Why).slice(0, 60) : '') })), ['Metric', 'Kind', 'Baseline', 'AtCommit', 'How', 'Gated', 'Now', 'Verdict']);
      process.stdout.write('§RATCHET_SCORECARD rows=' + rows.length + ' ratchets=' + RT.load(o.file).ratchets.length + ' scalable=' + rows.filter(x => x.Kind === 'Scalable').length + ' sustainable=' + rows.filter(x => x.Kind === 'Sustainable').length + ' gated=' + rows.filter(x => x.Gated === 'yes').length + ' not_measured=' + rows.filter(x => x.Now === 'NOT MEASURED').length + ' zero_for_unmeasured=' + rows.filter(x => x.Verdict === 'NOT MEASURED' && x.Now === 0).length + '\n');
      process.stdout.write(RT.line(r.stats) + '\n'); process.exitCode = r.stats.worse || r.stats.failed ? 1 : 0; return;
    }
    if (argv.includes('--gate')) {
      printTable(r.rows.map(x => ({ Name: x.Name, Baseline: x.Baseline, Now: x.Now, Verdict: x.Verdict + (x.Why ? ': ' + x.Why : '') })), ['Name', 'Baseline', 'Now', 'Verdict']);
      for (const x of r.rows.filter(y => y.Verdict === 'WORSE')) {
        process.stdout.write('\n' + x.Name + ' got WORSE (' + x.Baseline + ' -> ' + x.Now + '). Where, new against ' + o.base + ':\n'); printTable((x.Where || []).length ? x.Where : [{ File: '', Line: '', Function: '', What: 'no new row on a changed line names it (the count moved elsewhere: compare with ' + o.base + ')' }], ['File', 'Line', 'Function', 'What']);
        process.stdout.write('Two ways out: write it in a shape the dictionary reads (see how the app already does it: code-facts q @writers <table>), or accept it: code-facts ratchet --accept ' + x.Name + ' --why "<reason>" (the reason becomes a line of this PR).\n');
      }
      process.stdout.write(RT.gateLine(r.stats) + '\n'); process.exitCode = r.stats.worse || r.stats.failed ? 1 : 0; return;
    }
    if (argv.includes('--json')) process.stdout.write(JSON.stringify(r.rows, null, 1) + '\n'); else printTable(r.rows.map(x => ({ Name: x.Name, Baseline: x.Baseline, Now: x.Now, Verdict: x.Verdict + (x.Why ? ': ' + x.Why : '') })), ['Name', 'Baseline', 'Now', 'Verdict']);
    if (argv.includes('--write')) { const moved = RT.write(o, r); process.stdout.write('§RATCHET_WRITE moved=' + moved.length + (moved.length ? ' (' + moved.join(', ') + ')' : '') + ' (a WORSE value is never written)\n'); }
    process.stdout.write(RT.line(r.stats) + '\n'); process.exitCode = r.stats.worse || r.stats.failed ? 1 : 0; return;
  }
  if (verb === 'scale') {   // JASAD J2: devtools/code-facts/scale.js (ONE lib, a harvester of saved logs)
    const SC = require(path.join(__dirname, 'scale.js')), want = rest.filter(x => !/^--/.test(x))[0];
    if (want && !SC.NUMBERS[want]) { process.stderr.write('code-facts scale: no number named ' + want + ' (' + Object.keys(SC.NUMBERS).join(', ') + ')\n'); process.exitCode = 1; return; }
    if (argv.includes('--value')) { const r = SC.NUMBERS[want || 'heap_gb_per_million_vertices'](); if (r.value == null) { process.stdout.write('NOT MEASURED: ' + r.why + '\n'); return; } process.stdout.write(r.value + '\n'); return; }
    const h = SC.harvest(), nums = Object.entries(SC.NUMBERS).map(([n, f]) => Object.assign({ name: n }, f()));
    if (argv.includes('--json')) { process.stdout.write(JSON.stringify({ harvest: h, numbers: nums }, null, 1) + '\n'); return; }
    printTable(h.rows.map(r => ({ Building: r.Building, Vertices: r.Vertices == null ? 'not logged' : r.Vertices, HeapPeakGB: r.HeapPeakBytes == null ? '-' : (r.HeapPeakBytes / 1e9).toFixed(2), LoggedAt: r.LoggedAt, CodeStamp: r.CodeStamp, Stale: r.Stale ? 'STALE' : '', Log: r.Log })), ['Building', 'Vertices', 'HeapPeakGB', 'LoggedAt', 'CodeStamp', 'Stale', 'Log']);
    for (const r of nums) process.stdout.write('§SCALE name=' + r.name + ' value=' + (r.value == null ? 'NOT_MEASURED' : r.value) + (r.value == null ? ' why="' + r.why + '"' : '') + '\n');
    process.stdout.write('§SCALE_HARVEST logs=' + h.logs + ' buildings=' + h.rows.length + ' with_both=' + h.rows.filter(r => r.Vertices != null && r.HeapPeakBytes != null).length + ' stale=' + h.rows.filter(r => r.Stale).length + '\n');
    return;
  }
  if (verb === 'sustain') {   // JASAD J1: devtools/code-facts/sustain.js (ONE lib; ratchets.json's sustain_* lines run `sustain <name> --value`)
    const SU = require(path.join(__dirname, 'sustain.js')), want = rest.filter(x => !/^--/.test(x))[0], names = want ? [want] : Object.keys(SU.NUMBERS);
    if (want && !SU.NUMBERS[want]) { process.stderr.write('code-facts sustain: no number named ' + want + ' (' + Object.keys(SU.NUMBERS).join(', ') + ')\n'); process.exitCode = 1; return; }
    const out = names.map(n => Object.assign({ name: n }, SU.NUMBERS[n](S.ROOT)));
    if (argv.includes('--value')) { const r = out[0]; if (r.value == null) { process.stderr.write('NOT MEASURED: ' + r.why + '\n'); process.exitCode = 1; return; } process.stdout.write(r.value + '\n'); return; }
    if (argv.includes('--json')) { process.stdout.write(JSON.stringify(out, null, 1) + '\n'); return; }
    printTable(out.map(r => ({ Name: r.name, Value: r.value == null ? 'NOT MEASURED' : r.value, 'Top rows': r.value == null ? r.why : r.rows.slice(0, 2).map(x => x.what).join(' · ').slice(0, 160) })), ['Name', 'Value', 'Top rows']);
    for (const r of out) process.stdout.write('§SUSTAIN name=' + r.name + ' value=' + (r.value == null ? 'NOT_MEASURED' : r.value) + ' rows=' + r.rows.length + (r.window ? ' window=' + r.window : '') + '\n');
    return;
  }
  if (verb === 'drill') {   // JASAD H4: devtools/code-facts/drill.js (ONE lib); the last pick is kept in ~/.cache/bim_code_facts/drill_last.json for --answer
    const fs = require('fs'), os = require('os'), P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), Query = require(path.join(__dirname, 'query.js')), DR = require(path.join(__dirname, 'drill.js'));
    const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; }, dfile = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(S.ROOT);
    const last = path.join(os.homedir(), '.cache', 'bim_code_facts', 'drill_last.json');
    if (!fs.existsSync(dfile)) { process.stderr.write('code-facts drill: no Code Dictionary at ' + dfile + '. Run: node devtools/code-facts/code-facts.js dict\n'); process.exitCode = 1; return; }
    const SQL = await require(P.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dfile)), Q = Query.on(db);
    try {
      let p;
      if (argv.includes('--answer') && opt('--seed') == null) { try { p = JSON.parse(fs.readFileSync(last, 'utf8')); } catch (e) { process.stderr.write('code-facts drill --answer: no drill set yet (' + last + '): run code-facts drill first, or give --seed N\n'); process.exitCode = 1; return; } }
      else p = DR.pick({ Q, seed: opt('--seed'), app: opt('--app') });
      if (p.why) { process.stderr.write('code-facts drill: ' + p.why + '\n'); process.exitCode = 1; return; }
      if (!argv.includes('--answer')) {
        fs.mkdirSync(path.dirname(last), { recursive: true }); fs.writeFileSync(last, JSON.stringify({ seed: p.seed, app: opt('--app') || null, file: p.file, fn: p.fn, line: p.line }) + '\n');
        process.stdout.write('Today\'s function: ' + p.file + '  ' + p.fn + '  (line ' + p.line + ')\n\n' + DR.QUESTIONS.map((q, i) => '  ' + (i + 1) + '. ' + q).join('\n') +
          '\n\nFind each answer with the tools, then check: code-facts drill --answer\n');
        process.stdout.write('§DRILL seed=' + p.seed + ' app=' + (opt('--app') || 'all') + ' file=' + p.file + ' function=' + p.fn + ' line=' + p.line + ' candidates=' + p.candidates + '\n'); return;
      }
      const a = DR.answer({ Q, file: p.file, fn: p.fn, line: p.line });
      if (argv.includes('--json')) { process.stdout.write(JSON.stringify(Object.assign({ file: p.file, function: p.fn, line: p.line }, a), null, 1) + '\n'); return; }
      process.stdout.write(p.file + '  ' + p.fn + '\n\n1-3. What it touches (@touches ' + p.file + ' ' + p.fn + '): tables W / R, fields W\n'); printTable(a.touches, ['Line', 'What', 'Name', 'Mode']);
      process.stdout.write('\n4. Steps: ' + a.steps + '   (@outline ' + p.file + ' ' + p.fn + ')\n\n5. Who calls it (@callers ' + p.fn + ', the rows that land in this file):\n');
      if (a.callers.length) printTable(a.callers, ['File', 'Line', 'FunctionName', 'How', 'Certainty']); else process.stdout.write('  no call the dictionary followed lands here (a handler, a value passed on, or a call it cannot follow)\n');
      process.stdout.write('§DRILL_ANSWER seed=' + p.seed + ' file=' + p.file + ' function=' + p.fn + ' touches=' + a.touches.length + ' steps=' + a.steps + ' callers=' + a.callers.length + '\n');
    } finally { db.close(); } return;
  }
  if (verb === 'complete') {   // JASAD I1: devtools/code-facts/complete.js (ONE lib with the add-on's completion provider)
    const fs = require('fs'), P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), Query = require(path.join(__dirname, 'query.js')), CP = require(path.join(__dirname, 'complete.js'));
    const a = rest.filter(x => !/^--/.test(x)), file = a[0], line = +a[1], col = +a[2], dfile = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(S.ROOT);
    if (!file || !line || !col) { process.stderr.write('code-facts complete needs <file> <line> <col> (1-based)\n'); process.exitCode = 1; return; }
    if (!fs.existsSync(dfile)) { process.stderr.write('code-facts complete: no Code Dictionary at ' + dfile + '. Run: node devtools/code-facts/code-facts.js dict\n'); process.exitCode = 1; return; }
    const text = fs.readFileSync(path.join(S.ROOT, file), 'utf8'), L = text.split('\n'); let off = 0; for (let i = 0; i < line - 1; i++) off += L[i].length + 1; off += col - 1;
    const SQL = await require(P.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dfile));
    try { const Q = Query.on(db), r = CP.complete({ root: S.ROOT, file, text, offset: off, Q });
      if (r.ad) {   // JASAD V2: a SQL column or list value: Detail and the values from the Application Dictionary, asked here (--ad / CODE_FACTS_AD = a saved tenant)
        const AE = require(path.join(__dirname, 'ad_editor.js')), ai = argv.indexOf('--ad'), D = await require(path.join(__dirname, 'ad_ref.js')).open({ root: S.ROOT, ad: (ai >= 0 ? argv[ai + 1] : null) || process.env.CODE_FACTS_AD });
        Object.assign(r, await AE.complete(r.ad, AE.inProcess(D), AE.physicalOf(Q)(r.ad.table))); }
      if (argv.includes('--json')) { process.stdout.write(JSON.stringify(r, null, 1) + '\n', () => process.exit(0)); return; }   // the kernel's modules may keep a timer
      if (r.rows.length) printTable(r.rows, ['Label', 'Kind', 'Detail', 'From']); else process.stdout.write('nothing offered: ' + r.why + '\n');
      process.stdout.write('§COMPLETE file=' + file + ' line=' + line + ' col=' + col + ' where=' + JSON.stringify(r.where) + ' rows=' + r.rows.length + '\n');
    } finally { db.close(); } process.stdout.write('', () => process.exit(0)); return;
  }
  if (verb === 'advise') {   // JASAD I2: devtools/code-facts/advise.js (ONE lib with the add-on's diagnostic collection code-facts-advise)
    const fs = require('fs'), P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), Query = require(path.join(__dirname, 'query.js')), AD = require(path.join(__dirname, 'advise.js'));
    const file = rest.filter((x, i) => !/^--/.test(x) && !flags.has(rest[i - 1]))[0], dfile = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(S.ROOT), ri = argv.indexOf('--rules');
    if (!file) { process.stderr.write('code-facts advise needs <file>\n' + help('advise')); process.exitCode = 1; return; }
    if (!fs.existsSync(path.join(S.ROOT, file))) { process.stderr.write('code-facts advise: no file ' + file + ' in ' + S.ROOT + '\n'); process.exitCode = 1; return; }
    if (!fs.existsSync(dfile)) { process.stderr.write('code-facts advise: no Code Dictionary at ' + dfile + '. Run: node devtools/code-facts/code-facts.js dict\n'); process.exitCode = 1; return; }
    const SQL = await require(P.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dfile));
    try {
      const rules = AD.rulesOn(ri >= 0 ? argv[ri + 1] : null), r = await AD.advise({ root: S.ROOT, file, text: fs.readFileSync(path.join(S.ROOT, file), 'utf8'), Q: Query.on(db), rules });
      if (argv.includes('--fix')) { const t = [...new Set(r.rows.filter(x => x.Rule === 'undeclared-writer').map(x => x.Table))];
        if (t.length) { const fx = AD.fix({ root: S.ROOT, file, table: t, write: true }); process.stdout.write('§ADVISE_FIX file=' + fx.file + ' tables=' + t.join(',') + ' added=' + fx.added + ' (commit it; say in the PR why the new writer is needed)\n'); }
        else process.stdout.write('§ADVISE_FIX nothing to fix: no undeclared-writer row\n');
        return; }
      if (argv.includes('--json')) { process.stdout.write(JSON.stringify({ rows: r.rows, why: r.why, stats: r.stats, rules }, null, 1) + '\n'); return; }
      if (r.rows.length) printTable(r.rows, AD.COLS); else process.stdout.write('nothing to say: ' + r.why + '\n');
      const off = AD.RULES.filter(x => !rules.includes(x.name)).map(x => x.name); if (off.length) process.stdout.write('off: ' + off.join(', ') + ' (--rules all turns them on)\n');
      process.stdout.write(AD.line(file, r.stats) + '\n');
    } finally { db.close(); } return;
  }
  if (verb === 'pattern') {   // JASAD I3: devtools/code-facts/pattern.js (ONE lib with the add-on's Code Facts: Insert a read / write of a table…)
    const fs = require('fs'), P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), Query = require(path.join(__dirname, 'query.js')), PT = require(path.join(__dirname, 'pattern.js'));
    const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; }, table = rest.filter((x, i) => !/^--/.test(x) && !flags.has(rest[i - 1]))[0], mode = String(opt('--mode') || '').toUpperCase();
    if (!table || !/^[RW]$/.test(mode)) { process.stderr.write('code-facts pattern needs <table> --mode R|W\n' + help('pattern')); process.exitCode = 1; return; }
    const dfile = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(S.ROOT);
    if (!fs.existsSync(dfile)) { process.stderr.write('code-facts pattern: no Code Dictionary at ' + dfile + '. Run: node devtools/code-facts/code-facts.js dict\n'); process.exitCode = 1; return; }
    const SQL = await require(P.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dfile)), t0 = Date.now();
    try {
      const r = PT.pattern({ app: opt('--app'), file: opt('--file'), table, mode, Q: Query.on(db) });
      if (opt('--insert') != null) { const row = r.rows.find(x => x.Rank === +opt('--insert')); if (!row) { process.stderr.write('code-facts pattern: ' + (r.why || 'no shape ranked ' + opt('--insert') + ' (there are ' + r.rows.length + ')') + '\n'); process.exitCode = 1; return; }
        process.stdout.write(PT.insertText(row, Object.assign({ shapes: r.rows.length }, r))); return; }
      if (argv.includes('--json')) { process.stdout.write(JSON.stringify(r, null, 1) + '\n'); return; }
      if (r.rows.length) { printTable(r.rows, PT.COLS); if (r.note) process.stdout.write('note: ' + r.note + '\n'); process.stdout.write('handle from: ' + r.handleFrom + ' · insert one: code-facts pattern ' + table + ' --mode ' + mode + (opt('--file') ? ' --file ' + opt('--file') : ' --app ' + r.app) + ' --insert <Rank>\n'); }
      else process.stdout.write(r.why + '\n');
      process.stdout.write(PT.line(r, Date.now() - t0) + '\n');
    } finally { db.close(); } return;
  }
  if (verb === 'new') {   // JASAD E1: devtools/code-facts/new.js (ONE lib with the add-on's Code Facts: New …)
    const NW = require(path.join(__dirname, 'new.js')), opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
    const r = NW.make({ root: S.ROOT, compiler: S.COMPILER, kind: rest[0], write: argv.includes('--write'), file: opt('--file'), table: opt('--table'), function: opt('--function'), name: opt('--name'), holds: opt('--holds'), for: opt('--for'), query: opt('--query'), what: opt('--what') });
    if (r.refused) process.stderr.write('code-facts new: ' + r.refused + '\n');
    for (const e of r.edits) process.stdout.write((r.write ? 'wrote ' : 'would write ') + e.file + ':\n' + (e.show || '') + '\n');
    if (r.printed) process.stdout.write(r.printed + '\n');
    if (r.witness && !r.refused) process.stdout.write('then run: ' + r.witness + (r.write ? '' : '   (this was a dry run: add --write)') + '\n');
    process.stdout.write(r.line + '\n'); process.exitCode = r.refused ? 1 : 0; return;
  }
  if (verb === 'run') { process.exitCode = await runVerb(rest.filter(x => !/^--/.test(x))); return; }
  if (verb === 'impact') { process.exitCode = await impactVerb(rest.filter((x, i) => !/^--/.test(x) && !flags.has(rest[i - 1]))); return; }
  if (verb === 'dict') { process.exitCode = run(path.join(S.ROOT, 'scripts', 'gen_code_dict.js'), argv.slice(argv.indexOf('dict') + 1).filter((x, i, all) => x !== '--root' && all[i - 1] !== '--root')); return; }
  if (verb === 'contract') { const writers = run(path.join(S.ROOT, 'scripts', 'tests', 'witness_table_contract.js'), argv.slice(argv.indexOf('contract') + 1).filter((x, i, all) => x !== '--root' && all[i - 1] !== '--root'));
    process.exitCode = run(path.join(S.ROOT, 'scripts', 'tests', 'witness_cross_app.js'), []) || writers; return; }   // §SOC S1: the second half, whatever app was asked for
  if (verb === 'check' && argv.includes('--ci')) {   // JASAD K2 (bim-ootb #4222): ONE implementation, scripts/ci/fast_local.js; this only forwards (the check without --ci is unchanged)
    const fwd = argv.slice(argv.indexOf('check') + 1).filter((x, i, all) => x !== '--ci' && x !== '--root' && all[i - 1] !== '--root' && x !== '--compiler-root' && all[i - 1] !== '--compiler-root');
    process.exitCode = run(path.join(S.ROOT, 'scripts', 'ci', 'fast_local.js'), ['--root', S.ROOT, ...fwd]); return;
  }
  if (verb === 'bump') { process.exitCode = run(path.join(S.ROOT, 'scripts', 'bump.js'), argv.slice(argv.indexOf('bump') + 1)); return; }
  const v = VERBS.find(x => x[0] === verb);
  if (!v) { process.stderr.write('code-facts: unknown verb "' + verb + '"\n' + help()); process.exit(1); }
  const a = {}; if (rest[0] != null) a[v[2]] = rest[0];
  // a verb whose tool takes more than its one positional argument: its schema's other properties are read as --kebab-case flags (e.g. as_of -> --as-of)
  Object.keys(tool(v[1]).inputSchema.properties || {}).forEach(p => { if (p === v[2]) return; const i = argv.indexOf('--' + p.replace(/_/g, '-')); if (i >= 0 && argv[i + 1] != null) a[p] = argv[i + 1]; });
  if (!rest.length && (tool(v[1]).inputSchema.required || []).includes(v[2])) { process.stderr.write('code-facts ' + v[0] + ' needs <' + v[2] + '>\n' + help(v[0])); process.exit(1); }
  process.stdout.write(String(await tool(v[1]).run(a)) + '\n');
})().catch(e => { process.stderr.write('code-facts: ' + (e && e.message) + '\n'); process.exit(1); });

module.exports = { VERBS, EXTRA, GROUPS };
