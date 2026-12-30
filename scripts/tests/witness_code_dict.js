#!/usr/bin/env node
// WITNESS W-CODE-DICT — the Code Dictionary's table read / write map (scripts/gen_code_dict.js), slice G0, viewer.
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G. Issue: bim-ootb #4147.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_W … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the map misses a writer, or invents a table". A person who asks the dictionary
// "who writes element_transforms?" must get every writer the code holds and no table that exists only in prose.
// PROVES: scripts/gen_code_dict.js G0
//
// POPULATION: every SQL statement the parser finds in the real viewer/ tree of THIS checkout (N from the code, not a list).
// Independent sides: (1) SQLite's own EXPLAIN of each statement on real building schemas (the generator's judge, checked here
// to be able to say DIFF); (2) a plain text read of the source file at the row's line (no parser); (3) the written
// code_facts.db re-opened and counted.
// RED CONTROLS: a planted file in a copy tree: a writer must APPEAR; a table named in a comment and in prose must NOT;
// a run-time table name must be DYNAMIC; a table in no schema must be UNKNOWN (never EXACT); a write hidden behind a trigger
// (the tokenizer cannot see it, SQLite can) must come out DIFF, proving the judge is not the tokenizer agreeing with itself.
// INCONCLUSIVE, never PASS: no reference schema on this machine, or nothing judged by SQLite.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js');
const { Witness } = require('../../witness_kit/contract');
const gen = require('../gen_code_dict.js');

const lines = [];
const say = l => { lines.push(l); console.log(l); };
const APP = (i => i > 0 ? process.argv[i + 1] : 'viewer')(process.argv.indexOf('--app')), ROOT = paths.ootb();
// With no --app: one child run per app, one verdict line per app and one total (X of N apps).
if (!process.argv.includes('--app')) {
  const cpw = require('child_process'), apps = gen.APPS, out = [];
  for (const a of apps) { const r = cpw.spawnSync(process.execPath, [__filename, '--app', a], { encoding: 'utf8', maxBuffer: 64 << 20 }); process.stdout.write(r.stdout); const v = (r.stdout.match(/verdict=(\w+)/g) || []).pop() || 'verdict=FAIL'; out.push([a, v.slice(8)]); }
  const pass = out.filter(x => x[1] === 'PASS').length, total = out.length && pass === out.length ? 'PASS' : out.some(x => x[1] === 'FAIL') || !out.length ? 'FAIL' : 'INCONCLUSIVE';
  const all = '§CODE_DICT_W_ALL apps=' + pass + '/' + out.length + ' ' + out.map(x => x[0] + '=' + x[1]).join(' ') + ' verdict=' + total;
  console.log(all); const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], all + '\n');
  process.exit(total === 'PASS' ? 0 : 1);
}


const PLANT = `// zz_planted.js: written by witness_code_dict.js into a COPY tree, never into the repo
// DELETE FROM elements_meta
function plantedWriter(db, g) { db.run("INSERT INTO element_transforms (guid) VALUES (?)", [g]); }
var plantedProse = "Select a wall from the elements_meta list";
function plantedDynamic(db, t) { return db.exec('SELECT * FROM ' + t); }
function plantedGhost(db) { return db.exec("SELECT a FROM zz_no_such_table WHERE a = ?"); }
function plantedTrigger(db) {
  db.exec("CREATE TABLE zz_a (x)");
  db.exec("CREATE TABLE zz_b (x)");
  db.exec("CREATE TRIGGER zz_tr AFTER INSERT ON zz_a BEGIN INSERT INTO zz_b VALUES (new.x); END");
  db.run("INSERT INTO zz_a VALUES (?)", [1]);
}
`;

(async () => {
  const refs = gen.defaultRefs(ROOT, APP);
  if (!refs.length) { say('§CODE_DICT_W app=' + APP + ' refs=0 verdict=INCONCLUSIVE (no reference schema: no building DB between 100 kB and 40 MB found)'); process.exit(1); }
  const res = await gen.build({ root: ROOT, app: APP, refs, log: say });
  say(gen.statLine(res));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'codedict-')), 'code_facts.db');
  await gen.writeDb(res, out);

  // (3) the written file, re-opened
  const SQL = await require(paths.nodeModule('sql.js'))();
  const db = new SQL.Database(fs.readFileSync(out));
  const one = q => db.exec(q)[0].values[0][0];
  const dbRows = one('SELECT COUNT(*) FROM CF_TableAccess'), dbW = one("SELECT COUNT(*) FROM CF_TableAccess WHERE Mode='W'"), dbMod = one('SELECT COUNT(*) FROM CF_Module'), dbFn = one('SELECT COUNT(*) FROM CF_Function');
  db.close();
  const srcCache = new Map(), src = f => { if (!srcCache.has(f)) srcCache.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')); return srcCache.get(f); };

  const AccessRow = { type: 'object', required: ['file', 'line', 'fn', 'table', 'mode', 'certainty', 'sql'],
    properties: { file: { type: 'string', pattern: '^' + APP + '/.+\\.m?js$' }, line: { type: 'integer', minimum: 1 }, fn: { type: 'string', minLength: 1 }, table: { type: 'string', minLength: 1 },
      mode: { enum: ['R', 'W', 'DDL'] }, certainty: { enum: ['EXACT', 'PARTIAL', 'DYNAMIC', 'UNKNOWN', 'DIFF'] }, sql: { type: 'string', minLength: 6 } } };
  let textMiss = [];
  const w = Witness('CODE_DICT')
    .population(() => res.access)
    .schema(AccessRow)
    .invariant('sqlite-agrees (no DIFF row)', rs => rs.every(r => r.certainty !== 'DIFF'))
    .invariant('source-text-holds-the-table (plain read of file:line, no parser)', rs => {
      textMiss = rs.filter(r => r.certainty !== 'DYNAMIC' && r.table !== '(none)').filter(r => {
        const L = src(r.file); return !L.slice(r.line - 1, r.line + 79).join('\n').toLowerCase().includes(r.table);
      });
      return textMiss.length === 0;
    })
    .invariant('written-db = rows (re-opened: access, writers, modules, functions)', rs => dbRows === rs.length && dbW === rs.filter(r => r.mode === 'W').length && dbMod === res.modules.length && dbFn === res.functions.length)
    .invariant('no file failed to parse', () => res.parseErrors.length === 0)
    .redControl(rs => { rs[0].certainty = 'DIFF'; return rs; })
    .run(say);
  for (const m of textMiss.slice(0, 10)) say(`  text-miss ${m.file}:${m.line} ${m.table}`);
  for (const d of res.diffs) say('  §CODE_DICT_DIFF ' + d);

  // planted tree: three real files + the planted one, then the same tree without it
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'codedict-plant-'));
  fs.mkdirSync(path.join(tmp, APP));
  const real = res.modules.map(m => m.file).filter(f => f.split('/').length === 2).slice(0, 3);
  for (const f of real) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
  const base = await gen.build({ root: tmp, app: APP, refs });
  fs.writeFileSync(path.join(tmp, APP, 'zz_planted.js'), PLANT);
  const pl = await gen.build({ root: tmp, app: APP, refs });
  const mine = pl.access.filter(a => a.file.endsWith('zz_planted.js')), was = base.access.filter(a => a.file.endsWith('zz_planted.js'));
  const has = (pred) => mine.some(pred);
  const checks = [
    ['baseline tree holds no planted row', was.length === 0],
    ['planted writer APPEARS (W element_transforms, EXACT, in plantedWriter, line 3)', has(a => a.mode === 'W' && a.table === 'element_transforms' && a.certainty === 'EXACT' && a.fn === 'plantedWriter' && a.line === 3)],
    ['table named in a comment does NOT appear', !has(a => a.table === 'elements_meta')],
    ['prose "Select a wall from …" is not a statement (not_sql ' + base.stats.not_sql + ' -> ' + pl.stats.not_sql + ')', pl.stats.not_sql === base.stats.not_sql + 1 && !has(a => a.line === 4)],
    ['run-time table name is DYNAMIC, not guessed', has(a => a.fn === 'plantedDynamic' && a.certainty === 'DYNAMIC') && !has(a => a.fn === 'plantedDynamic' && a.certainty === 'EXACT')],
    ['table in no schema is UNKNOWN, never EXACT', has(a => a.table === 'zz_no_such_table' && a.certainty === 'UNKNOWN' && a.why === 'no_table')],
  ];
  // red: the judge must be able to say DIFF. A trigger writes zz_b behind "INSERT INTO zz_a": the tokenizer names zz_a only.
  const trig = mine.filter(a => a.fn === 'plantedTrigger' && a.mode === 'W');
  const red = [
    ['hidden trigger write comes out DIFF (SQLite sees zz_b, the tokenizer does not)', trig.length === 1 && trig[0].table === 'zz_a' && trig[0].certainty === 'DIFF' && /zz_b/.test(trig[0].why)],
    ['contract red control detected', w.lines.some(l => /PASS redControl-detected/.test(l))],
  ];
  let pOk = 0, rOk = 0;
  for (const [label, ok] of checks) { say((ok ? '  PASS ' : '  FAIL ') + 'planted: ' + label); if (ok) pOk++; }
  for (const [label, ok] of red) { say((ok ? '  PASS ' : '  FAIL ') + 'red: ' + label); if (ok) rOk++; }

  // dev-side only: named by no page, loader, sw.js or manifest; no network module
  const tracked = require('child_process').execFileSync('git', ['-C', ROOT, 'ls-files', '*.html', '*sw.js', '*modules.json'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\n').filter(Boolean);
  const namers = tracked.filter(f => fs.existsSync(path.join(ROOT, f)) && fs.readFileSync(path.join(ROOT, f), 'utf8').includes('gen_code_dict'));
  const genSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'gen_code_dict.js'), 'utf8');
  const pure = namers.length === 0 && !/require\(['"](?:node:)?(?:http|https|net|dgram|tls)['"]\)/.test(genSrc);
  say((pure ? '  PASS ' : '  FAIL ') + `dev-side only: pages/sw/manifests naming it=${namers.length} of ${tracked.length} read, no network module`);

  const s = res.stats;
  const verdict = (!s.static) ? 'INCONCLUSIVE' : (w.fail === 0 && pOk === checks.length && rOk === red.length && pure) ? 'PASS' : 'FAIL';
  say(`§CODE_DICT_W app=${APP} files=${s.files} literals=${s.literals} statements=${s.statements} judged_by_sqlite=${s.static} same_as_sqlite=${s.exact + s.partial}/${s.static} dynamic=${s.dynamic} unknown=${s.unknown} tables=${res.tables.length}` +
    ` access_rows=${res.access.length} db_rows=${dbRows} text_miss=${textMiss.length} planted=${pOk}/${checks.length} red=${rOk}/${red.length} dev_only=${pure ? 'Y' : 'N'} refs=${refs.length} verdict=${verdict}`);
  const logArg = process.argv.indexOf('--log'); if (logArg > 0) fs.writeFileSync(process.argv[logArg + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
