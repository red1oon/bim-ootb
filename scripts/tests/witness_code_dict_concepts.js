#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODE-DICT-CONCEPTS (bim-compiler prompts/JASAD_ROADMAP.md U1).
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_CONCEPTS_W … verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "a lane keeps a concept's chain (room, storey, grid: six stages) as rows of a JSON file that only its own script reads, so nobody can ask the
//   code which concept a file belongs to, and a change at one stage is not seen as a change to the concept".
// PROVES: scripts/lib/code_concepts.js read, devtools/code-facts/concepts.js ofFile chain changedLine, scripts/gen_code_dict.js U1, devtools/code-facts/queries.json concept concepts-of
// POPULATION: every row of every tracked concepts.json (today the rvt lane's tools/rvt-readers/concepts.json), and planted files in a scratch folder.
// Independent sides: the JSON read by this file (a plain count by concept and stage); hand SQL (db.exec) on CF_TableAccess for a table's writers and for a file's concepts;
//   the terminal (`code-facts q @concept … --json`, `q @concepts-of … --json`, spawned).
// RED CONTROLS: the contract kit's row sabotage (a row without its item name) · a membership test with the writers join OFF misses the file that only WRITES a concept's table.
// No browser, no building DB. Builds the four-app dictionary once (heavy), or reads one: --dict <file> (built from THIS tree).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract');
const gen = require('../gen_code_dict.js'), CR = require('../lib/code_concepts.js'), CN = require('../../devtools/code-facts/concepts.js');
const ROOT = paths.ootb(), say = l => console.log(l);
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
let fails = 0; const pass = (ok, what) => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'} ${what}`); return ok; };

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfconcepts-'));
  let dict = arg('--dict'); if (dict) dict = path.resolve(dict); else { dict = path.join(tmp, 'code_facts.db'); await gen.writeDb(await gen.buildAll({ root: ROOT }), dict); }
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict)), Q = require('../../devtools/code-facts/query.js').on(db);
  const hand = q => { const r = db.exec(q)[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  if (!hand("SELECT name FROM sqlite_master WHERE name='CF_Concept'").length) { say('§CODE_DICT_CONCEPTS_W rows=0 verdict=INCONCLUSIVE why="this dictionary has no CF_Concept table: build it from this tree"'); process.exit(1); }

  // C1 the rows = the JSON files, read here
  const files = cp.execFileSync('git', ['-C', ROOT, 'ls-files'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => f.split('/').pop() === 'concepts.json');
  const json = [], counts = new Map();
  for (const f of files) { let d = null; try { d = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { continue; } if (!d || !Array.isArray(d.rows) || !d.stages) continue;
    for (const r of d.rows) { json.push(Object.assign({ source: f }, r)); const k = r.concept + '|' + r.stage; counts.set(k, (counts.get(k) || 0) + 1); } }
  const T = hand('SELECT * FROM CF_Concept'), mine = new Map(); T.forEach(r => { const k = r.Concept + '|' + r.StageSeq; mine.set(k, (mine.get(k) || 0) + 1); });
  if (!json.length) { say('§CODE_DICT_CONCEPTS_W rows=0 verdict=INCONCLUSIVE why="no tracked concepts.json holds a row: nothing was judged"'); process.exit(1); }
  const Row = { type: 'object', required: ['Concept', 'StageSeq', 'StageName', 'Kind', 'ItemName', 'Source'], properties: { Concept: { type: 'string', minLength: 1 }, StageSeq: { type: 'integer', minimum: 1 }, StageName: { type: 'string', minLength: 1 },
    Kind: { type: 'string', minLength: 1 }, Source: { type: 'string', pattern: 'concepts\\.json$' } }, if: { properties: { Kind: { const: 'none' } } }, else: { properties: { ItemName: { type: 'string', minLength: 1 } } } };
  const sameCounts = counts.size === mine.size && [...counts].every(([k, n]) => mine.get(k) === n);
  const w = Witness('CODE_DICT_CONCEPTS').population(() => T).schema(Row)
    .invariant(`C1 the table's rows by concept and stage = the JSON's (${T.length} rows, ${json.length} in ${files.length} file(s), ${counts.size} concept-stages)`, rs => rs.length === json.length && sameCounts)
    .invariant('C1 every row keeps its item, place and note as the JSON has them', rs => json.every(j => rs.some(r => r.Concept === j.concept && r.StageSeq === j.stage && r.Kind === j.kind && r.ItemName === (j.name || '') && r.WhereFile === (j.where || '') && r.Note === (j.note || ''))))
    .redControl(rs => { const i = rs.findIndex(r => r.Kind !== 'none'); rs[i].ItemName = ''; return rs; }).run(say);
  if (w.fail) fails += w.fail;

  // C2 the chain of one concept: its table rows carry the writers the dictionary has NOW (hand SQL)
  const concept = (T.find(r => r.Kind === 'table') || {}).Concept, chain = concept ? CN.chain(Q, concept) : [], tableRows = chain.filter(r => r.Kind === 'table');
  let wsame = 0, wn = 0; for (const r of tableRows) { const h = hand("SELECT File, Line, FunctionName FROM CF_TableAccess WHERE TableName='" + String(r.ItemName).toLowerCase().replace(/'/g, "''") + "' AND Mode<>'R' ORDER BY File, Line"); wn += h.length;
    if (JSON.stringify(h) === JSON.stringify(r.Writers.map(x => ({ File: x.File, Line: x.Line, FunctionName: x.FunctionName })))) wsame++; else say('  C2 differ ' + r.ItemName + ' lib=' + r.Writers.length + ' hand=' + h.length); }
  pass(tableRows.length > 0 && wsame === tableRows.length && wn > 0, `C2 @concept ${concept}: ${chain.length} rows over stages ${[...new Set(chain.map(r => r.StageSeq))].join(',')}; the writers of its ${tableRows.length} table(s) = hand SQL (${wn} places)`);
  const cli = a => cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), ...a], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, env: Object.assign({}, process.env, { CODE_FACTS_DICT: dict }) });
  const parse = r => { try { const j = JSON.parse(r.stdout); return Array.isArray(j) ? j : j.rows || []; } catch (e) { return null; } };
  const term = parse(cli(['q', '@concept', concept, '--json', '--limit', '500']));
  pass(!!term && term.length === chain.length && term.every((r, i) => r.ItemName === chain[i].ItemName && r.StageSeq === chain[i].StageSeq), `C2 the terminal's q @concept ${concept}: ${term ? term.length : 'no JSON'} rows = the lib's ${chain.length}`);

  // C3 a file's concepts: one a row NAMES, one that only WRITES a concept's table, one that does neither
  const tables = T.filter(r => r.Kind === 'table').map(r => String(r.ItemName).toLowerCase()), namedFiles = new Set(T.map(r => r.WhereFile).filter(Boolean));
  const named = [...namedFiles].find(f => hand("SELECT 1 FROM CF_Module WHERE File='" + f + "'").length) || [...namedFiles][0];
  const writer = hand("SELECT DISTINCT File FROM CF_TableAccess WHERE Mode<>'R' AND TableName IN (" + tables.map(t => "'" + t + "'").join(',') + ') ORDER BY File').map(r => r.File).find(f => !namedFiles.has(f));
  const neither = hand('SELECT File FROM CF_Module ORDER BY File').map(r => r.File).find(f => !namedFiles.has(f) && !hand("SELECT 1 FROM CF_TableAccess WHERE File='" + f + "' AND Mode<>'R' AND TableName IN (" + tables.map(t => "'" + t + "'").join(',') + ')').length);
  const handOf = f => new Set(T.filter(r => r.WhereFile === f).map(r => r.Concept).concat(hand("SELECT DISTINCT TableName FROM CF_TableAccess WHERE File='" + f + "' AND Mode<>'R'").flatMap(a => T.filter(r => r.Kind === 'table' && String(r.ItemName).toLowerCase() === a.TableName).map(r => r.Concept))));
  const same = f => { const a = [...new Set(CN.ofFile(Q, f).map(r => r.Concept))].sort(), b = [...handOf(f)].sort(); return JSON.stringify(a) === JSON.stringify(b) ? a : null; };
  const cN = named && same(named), cW = writer && same(writer), cO = neither && same(neither);
  pass(!!cN && cN.length > 0 && !!cW && cW.length > 0 && !!cO && cO.length === 0, `C3 concepts of a file: named ${named} -> ${cN ? cN.join(',') : 'DIFFER'} · only writes a table ${writer} -> ${cW ? cW.join(',') : 'DIFFER'} · neither ${neither} -> ${cO ? cO.length : 'DIFFER'} (each = hand SQL)`);
  const termOf = parse(cli(['q', '@concepts-of', writer, '--json', '--limit', '500'])), libOf = CN.ofFile(Q, writer);
  pass(!!termOf && termOf.length === libOf.length && termOf.every((r, i) => r.Concept === libOf[i].Concept && r.ItemName === libOf[i].ItemName), `C3 the saved question @concepts-of ${writer}: ${termOf ? termOf.length : 'no JSON'} rows = the lib's ${libOf.length} (one WHERE, kept in two places)`);
  const line = CN.changedLine(Q, [writer, neither]), quiet = CN.changedLine(Q, [neither]);
  pass(/^§IMPACT_CONCEPTS concepts=/.test(line) && cW.every(c => line.includes(c)) && quiet === '', `C3 impact's line for a change of that file names ${cW.join(',')}; a change that touches no concept prints nothing`);
  // red: the membership test with the writers join off
  const naive = new Set(T.filter(r => r.WhereFile === writer).map(r => r.Concept));
  const red = pass(naive.size === 0 && cW.length > 0, `red: a test that only reads the rows' own files gives ${naive.size} concept(s) for ${writer}; the dictionary's writers give ${cW.length}`);

  // C4 planted: a row without a name is reported, a `none` row needs none, another shape is not read and said
  const scratch = path.join(tmp, 'tree'); fs.mkdirSync(path.join(scratch, 'a', 'b'), { recursive: true }); fs.mkdirSync(path.join(scratch, 'c'), { recursive: true });
  fs.writeFileSync(path.join(scratch, 'a', 'b', 'concepts.json'), JSON.stringify({ stages: { 1: 'source', 2: 'table' }, rows: [{ concept: 'wall', stage: 1, kind: 'symbol', name: 'W', where: 'x.js', note: '' }, { concept: 'wall', stage: 2, kind: 'table', name: '', where: '', note: 'no name' },
    { concept: 'wall', stage: 2, kind: 'none', name: '', where: '', note: 'nothing here' }, { concept: 'wall', stage: 9, kind: 'table', name: 't', where: '', note: 'a stage the file does not have' }] }));
  fs.writeFileSync(path.join(scratch, 'c', 'concepts.json'), JSON.stringify({ something: 'else' }));
  const pr = CR.read(scratch, ['a/b/concepts.json', 'c/concepts.json']);
  const planted = [pr.rows.length === 2, pr.rows.some(r => r.kind === 'none' && r.name === ''), pr.bad.length === 2 && pr.bad.some(b => /no name/.test(b.why)) && pr.bad.some(b => /stage 9/.test(b.why)), pr.skipped.length === 1 && pr.skipped[0].file === 'c/concepts.json', CR.lines(pr).filter(l => /_BAD|_SKIPPED/.test(l)).length === 3];
  pass(planted.every(Boolean), `C4 planted: 2 rows read (one of kind none without a name), 2 reported bad (${pr.bad.map(b => b.why).join(' · ')}), 1 file of another shape skipped and said: ${planted.filter(Boolean).length}/${planted.length}`);

  db.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }
  const verdict = fails ? 'FAIL' : 'PASS';
  say(`§CODE_DICT_CONCEPTS_W files=${files.length} concepts=${new Set(T.map(r => r.Concept)).size} rows=${T.length} same_as_json=${sameCounts ? 'Y' : 'N'} chain_writers_same=${wsame}/${tableRows.length} of_file=${[cN, cW, cO].filter(Boolean).length}/3 planted=${planted.filter(Boolean).length}/${planted.length} red=${(red ? 1 : 0) + (w.fail ? 0 : 1)}/2 verdict=${verdict}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
