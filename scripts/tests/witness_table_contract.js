#!/usr/bin/env node
// WITNESS W-TABLE-CONTRACT — the writers contract of an app (<app>/questions.json, "writes <table>": the files allowed to write it).
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G3 BUILD SPEC" (claims T1-T5). Issue: bim-ootb #4155.
// Read the log after every run: exit code is not evidence. Verdict line: §TABLE_CONTRACT … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "a second writer of a table slips in unseen". The code as it is today was extracted and frozen;
// from then on a file that starts writing a table must be added to the table's line, where a reviewer sees it.
// PROVES: scripts/gen_code_dict.js G3, viewer/questions.json, common/questions.json
//
// POPULATION: every (table, writer file) pair the extractor finds in THIS tree (N from the code). Needs no building DB: a writer is
// named by the tokenizer, so the check gives the same answer on any machine (T5 proves that when schemas are there).
// RED CONTROLS: in a copy tree, a planted undeclared writer of a declared table, and a planted write to a new table, must each FAIL
// and be named; the contract's row sabotage.
// HOW TO FIX A FAIL: add the printed line's file to that table's "owners" in <app>/questions.json (or run
//   node scripts/gen_code_dict.js --declare   which adds what is missing and never removes), and say in the PR why the new writer is needed.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js');
const { Witness } = require('../../witness_kit/contract');
const gen = require('../gen_code_dict.js');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const APP = arg('--app') || 'viewer', ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
// With no --app: one child run per app, one verdict line per app and one total (X of N apps).
if (!process.argv.includes('--app')) {
  const cpw = require('child_process'), apps = gen.APPS.filter(a => fs.existsSync(path.join(ROOT, a, 'questions.json'))), out = [];
  for (const a of apps) { const r = cpw.spawnSync(process.execPath, [__filename, '--app', a], { encoding: 'utf8', maxBuffer: 64 << 20 }); process.stdout.write(r.stdout); const v = (r.stdout.match(/verdict=(\w+)/g) || []).pop() || 'verdict=FAIL'; out.push([a, v.slice(8)]); }
  const pass = out.filter(x => x[1] === 'PASS').length, total = out.length && pass === out.length ? 'PASS' : out.some(x => x[1] === 'FAIL') || !out.length ? 'FAIL' : 'INCONCLUSIVE';
  const all = '§TABLE_CONTRACT_ALL apps=' + pass + '/' + out.length + ' ' + out.map(x => x[0] + '=' + x[1]).join(' ') + ' verdict=' + total;
  console.log(all); const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], all + '\n');
  process.exit(total === 'PASS' ? 0 : 1);
}


/** Judge one extraction against one declaration: gen_code_dict.js judgeWriters (ONE function; JASAD I2's `undeclared-writer` rule calls it too). */
const judge = (res, declared) => gen.judgeWriters(res, declared);
const key = j => JSON.stringify(j.pairs.map(p => p.table + '|' + p.file).sort());

(async () => {
  const q = gen.readQuestions(ROOT, APP);
  if (!q.exists) { say(`§TABLE_CONTRACT app=${APP} verdict=INCONCLUSIVE (no ${APP}/questions.json: nothing is declared yet; node scripts/gen_code_dict.js --app ${APP} --declare)`); process.exit(1); }
  const declared = gen.declaredWriters(q.doc), refs = gen.defaultRefs(ROOT, APP);
  const bare = await gen.build({ root: ROOT, app: APP, refs: [] }), J = judge(bare, declared);
  for (const p of J.pairs.filter(x => !x.declared)) say(`  UNDECLARED writer: ${p.file} writes ${p.table}. To allow it, add "${p.file}" to the owners of {"question":"${gen.questionOf(p.table)}"} in ${APP}/questions.json`);
  for (const t of J.newTables) say(`  NEW TABLE with no declared writer: ${t}. Add {"question":"${gen.questionOf(t)}","owners":[…]} to ${APP}/questions.json`);
  for (const s of J.stale) say('  stale (declared, no longer seen writing): ' + s);
  for (const d of J.dynamic) say('  run-time table name, not judged: ' + d);
  // the second question kind (JASAD T1): "answers <fact>", judged by the same judgeWriters call
  const CA = require('../lib/code_answers.js'), F = J.facts, factBad = F.pairs.filter(p => !p.declared);
  for (const p of factBad) say('  FAIL UNDECLARED producer: ' + CA.undeclaredText(p) + ' in <app>/questions.json');
  for (const s of F.seconds) say('  FAIL SECOND OWNER: ' + s + ' (one {owner} per fact)');
  for (const t of F.twice) say('  FAIL SECOND OWNER: two rows "answers ' + t + '"');
  for (const g of F.gone) say('  stale fact owner (no such function): ' + g);
  for (const b of res.badAnswers || []) say(`  @answers not read: ${b.file}:${b.line} ${b.why}`);
  for (const n of F.undecided) say('  owner undecided: ' + n);

  const Pair = { type: 'object', required: ['table', 'file', 'declared'], properties: { table: { type: 'string', minLength: 1 }, file: { type: 'string', pattern: '^' + APP + '/.+\\.m?js$' }, declared: { type: 'boolean' } } };
  const w = Witness('TABLE_CONTRACT')
    .population(() => J.pairs)
    .schema(Pair)
    .invariant('T1 every writer is declared', rs => rs.every(p => p.declared))
    .invariant('T2 every written table has its question', () => J.newTables.length === 0)
    .invariant('T6 every tagged producer of a fact is on its line', () => factBad.length === 0)
    .invariant('T7 one owner per fact', () => F.seconds.length + F.twice.length === 0)
    .invariant('every declared writer file exists', () => [...declared.values()].flat().every(f => fs.existsSync(path.join(ROOT, f))))
    .redControl(rs => { rs[0].declared = false; return rs; })
    .run(say);

  // T5 the same pairs with the reference schemas (when this machine has them)
  let t5 = 'not judged (no reference schema here)';
  if (refs.length) { const full = judge(await gen.build({ root: ROOT, app: APP, refs }), declared); t5 = key(full) === key(J) ? 'Y' : 'N'; if (t5 === 'N') say('  T5 differs: with schemas=' + full.pairs.length + ' pairs, without=' + J.pairs.length); }

  // red controls on a copy tree: three real writer files + one planted file
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tcontract-')); fs.mkdirSync(path.join(tmp, APP));
  const someTable = J.pairs[0].table, real = [...new Set(J.pairs.map(p => p.file))].filter(f => f.split('/').length === 2).slice(0, 3);
  for (const f of real) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
  const base = judge(await gen.build({ root: tmp, app: APP, refs: [] }), declared);
  fs.writeFileSync(path.join(tmp, APP, 'zz_planted_writer.js'), `function sneak(db) { db.run("UPDATE ${someTable} SET x = 1"); db.run("INSERT INTO zz_brand_new_table (a) VALUES (1)"); }\n`);
  const pl = judge(await gen.build({ root: tmp, app: APP, refs: [] }), declared);
  const r1 = base.pairs.every(p => p.declared) && pl.pairs.some(p => !p.declared && p.table === someTable && p.file.endsWith('zz_planted_writer.js'));
  const r2 = base.newTables.length === 0 && pl.newTables.includes('zz_brand_new_table');
  const r3 = w.lines.some(l => /PASS redControl-detected/.test(l));
  say(`  ${r1 ? 'PASS' : 'FAIL'} red: a planted undeclared writer of ${someTable} is caught and named`);
  say(`  ${r2 ? 'PASS' : 'FAIL'} red: a planted write to a new table is caught and named`);
  const red = [r1, r2, r3].filter(Boolean).length;

  const und = J.pairs.filter(p => !p.declared).length, dcl = [...declared.values()].reduce((n, a) => n + a.length, 0);
  const verdict = !J.pairs.length ? 'INCONCLUSIVE' : (w.fail === 0 && t5 !== 'N' && red === 3) ? 'PASS' : 'FAIL';
  say(`§TABLE_CONTRACT app=${APP} written_tables=${J.tables} writers=${J.pairs.length} declared=${J.pairs.length - und}/${J.pairs.length} (lines in the file: ${declared.size} tables, ${dcl} owners) undeclared=${und} new_tables=${J.newTables.length} stale=${J.stale.length} dynamic=${J.dynamic.length} same_without_schema=${t5} red=${red}/3 fact_producers=${F.pairs.length} fact_undeclared=${factBad.length} second_owners=${F.seconds.length + F.twice.length} verdict=${verdict}`);
  const logArg = process.argv.indexOf('--log'); if (logArg > 0) fs.writeFileSync(process.argv[logArg + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
