#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-DRILL (bim-compiler prompts/JASAD_ROADMAP.md H4). Read the log after every run: exit code is not evidence.
// Verdict line: §DRILL_W seeds= picked= in_rule= answer_same= same_seed_same= cli= tree_clean= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "the drill sets an exercise the learner cannot answer (no write, too many rows, a run-time name, a film file),
//   or its --answer is not what the saved questions say, or the same seed sets another function tomorrow".
// PROVES: devtools/code-facts/drill.js H4, devtools/code-facts/code-facts.js drill
// POPULATION: 50 seeds (1..50) over a dictionary built from THIS tree into a temp file.
// Independent side: hand SQL on that file (db.exec, written apart from drill.js): the picked function's CF_Touch rows, CF_Step count, CF_Call rows.
// RED CONTROL: a pick rule that ignores "at least one write" picks a function with no write within the 50 seeds; the same judge refuses it.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const DR = require(path.join(__dirname, '..', 'drill.js')), QJ = require(path.join(__dirname, '..', 'query.js')), CLI = path.join(__dirname, '..', 'code-facts.js');
const say = l => console.log(l);
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfdrill-')), dict = path.join(tmp, 'code_facts.db'), home = path.join(tmp, 'home');
  await gen.writeDb(await gen.buildAll({ root: ROOT }), dict);
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict)), Q = QJ.on(db);
  const all = (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const FILM = /(^|\/)(fx_|effects|cinema_path_editor|maxq_|cinema_maxq)[^/]*$/;
  // the judge, by hand SQL: does a pick obey the rule?
  const judge = p => {
    const rows = all('SELECT Mode, Name FROM CF_Touch WHERE File=? AND FunctionName=? AND FunctionLine=?', [p.file, p.fn, p.line]);
    const sameName = all('SELECT COUNT(DISTINCT FunctionLine) AS n FROM CF_Touch WHERE File=? AND FunctionName=?', [p.file, p.fn])[0].n;
    const why = [];
    if (rows.length < 2 || rows.length > 8) why.push('touch rows=' + rows.length);
    if (!rows.some(r => r.Mode === 'W')) why.push('no write');
    if (rows.some(r => /\$\{/.test(String(r.Name)))) why.push('a run-time name');
    if (FILM.test(p.file)) why.push('a film file');
    if (p.fn === '(top level)') why.push('top-level code');
    if (sameName !== 1) why.push('its name is used ' + sameName + ' times in the file');
    return why;
  };
  const seeds = Array.from({ length: 50 }, (_, i) => i + 1), picks = seeds.map(seed => DR.pick({ Q, seed }));
  if (picks.some(p => p.why)) { say('§DRILL_W seeds=50 picked=' + picks.filter(p => !p.why).length + ' verdict=INCONCLUSIVE (' + (picks.find(p => p.why) || {}).why + ')'); process.exit(1); }
  const bad = picks.map(p => ({ p, why: judge(p) })).filter(x => x.why.length);
  for (const x of bad.slice(0, 5)) say('  OUT OF RULE seed=' + x.p.seed + ' ' + x.p.file + ' ' + x.p.fn + ': ' + x.why.join(', '));
  const distinct = new Set(picks.map(p => p.file + ' ' + p.fn + ' ' + p.line)).size;
  say(`  ${bad.length === 0 ? 'PASS' : 'FAIL'} the pick obeys the rule for ${50 - bad.length} of 50 seeds (${distinct} different functions of ${picks[0].candidates} candidates)`);
  // --answer = hand SQL
  let answerSame = 0; const ansBad = [];
  for (const p of picks) {
    const a = DR.answer({ Q, file: p.file, fn: p.fn, line: p.line });
    const hT = all('SELECT Line, What, Name, Mode FROM CF_Touch WHERE File=? AND FunctionName=? ORDER BY Line, What', [p.file, p.fn]);
    const hS = all('SELECT COUNT(*) AS n FROM CF_Step WHERE File=? AND FunctionName=? AND FunctionLine=?', [p.file, p.fn, p.line])[0].n;
    const hC = all('SELECT File, Line, FunctionName FROM CF_Call WHERE TargetFunction=? AND TargetFile=? AND TargetLine=? ORDER BY File, Line', [p.fn, p.file, p.line]);
    const key = r => [r.Line, r.What, r.Name, r.Mode].join('|'), ck = r => [r.File, r.Line, r.FunctionName].join('|');
    const ok = JSON.stringify(a.touches.map(key).sort()) === JSON.stringify(hT.map(key).sort()) && a.steps === hS && JSON.stringify(a.callers.map(ck).sort()) === JSON.stringify(hC.map(ck).sort());
    if (ok) answerSame++; else ansBad.push(p.seed + ':' + p.fn + ' touches ' + a.touches.length + '/' + hT.length + ' steps ' + a.steps + '/' + hS + ' callers ' + a.callers.length + '/' + hC.length);
  }
  const withSteps = picks.filter(p => DR.answer({ Q, file: p.file, fn: p.fn, line: p.line }).steps > 0).length, withCallers = picks.filter(p => DR.answer({ Q, file: p.file, fn: p.fn, line: p.line }).callers.length > 0).length;
  say(`  ${answerSame === 50 ? 'PASS' : 'FAIL'} --answer = the hand SQL for ${answerSame} of 50 (steps > 0 in ${withSteps}, at least one caller in ${withCallers})${ansBad.length ? ' · ' + ansBad.slice(0, 3).join(' · ') : ''}`);
  // the same seed twice; no seed = the day's seed
  const again = seeds.map(seed => DR.pick({ Q, seed })), sameSeed = again.filter((p, i) => p.file === picks[i].file && p.fn === picks[i].fn && p.line === picks[i].line).length;
  const today = DR.pick({ Q }), todayBySeed = DR.pick({ Q, seed: DR.daySeed() }), dayOk = today.file === todayBySeed.file && today.fn === todayBySeed.fn;
  say(`  ${sameSeed === 50 && dayOk ? 'PASS' : 'FAIL'} the same seed gives the same function (${sameSeed}/50); no seed = seed ${DR.daySeed()} (${dayOk})`);
  // the terminal verb: same pick as the lib, --answer reads the kept pick, nothing written to the tree
  const st0 = cp.execFileSync('git', ['-C', ROOT, 'status', '--porcelain'], { encoding: 'utf8' });
  const env = Object.assign({}, process.env, { CODE_FACTS_DICT: dict, HOME: home });
  const run = args => cp.spawnSync(process.execPath, [CLI].concat(args), { cwd: ROOT, env, encoding: 'utf8', input: '' });
  const r1 = run(['drill', '--seed', '7']), r2 = run(['drill', '--answer']), p7 = picks[6];
  const line1 = (r1.stdout.match(/^§DRILL .*$/m) || [''])[0], line2 = (r2.stdout.match(/^§DRILL_ANSWER .*$/m) || [''])[0];
  const a7 = DR.answer({ Q, file: p7.file, fn: p7.fn, line: p7.line });
  const cliOk = r1.status === 0 && line1.includes('file=' + p7.file + ' function=' + p7.fn + ' line=' + p7.line) && r2.status === 0 && line2.includes('touches=' + a7.touches.length + ' steps=' + a7.steps + ' callers=' + a7.callers.length) && fs.existsSync(path.join(home, '.cache', 'bim_code_facts', 'drill_last.json'));
  const st1 = cp.execFileSync('git', ['-C', ROOT, 'status', '--porcelain'], { encoding: 'utf8' }), clean = st0 === st1;
  say(`  ${cliOk ? 'PASS' : 'FAIL'} the terminal: ${line1} · then ${line2}`);
  say(`  ${clean ? 'PASS' : 'FAIL'} nothing written to the tree (git status the same before and after)`);
  // red: a rule that ignores "at least one write"
  const redPicks = seeds.map(seed => DR.pick({ Q, seed, rule: { min: 2, max: 8, writes: 0, named: true } })), redCaught = redPicks.some(p => !p.why && judge(p).includes('no write'));
  say(`  ${redCaught ? 'PASS' : 'FAIL'} red: a rule without "one write" picks ${redPicks.filter(p => !p.why && judge(p).includes('no write')).length} functions with no write in 50 seeds, and the judge refuses them`);
  const verdict = bad.length === 0 && answerSame === 50 && sameSeed === 50 && dayOk && cliOk && clean && redCaught ? 'PASS' : 'FAIL';
  say(`§DRILL_W seeds=50 picked=${picks.length} in_rule=${50 - bad.length}/50 answer_same=${answerSame}/50 same_seed_same=${sameSeed}/50 cli=${cliOk ? 'Y' : 'N'} tree_clean=${clean ? 'Y' : 'N'} red=${redCaught ? '1/1' : '0/1'} verdict=${verdict}`);
  db.close(); fs.rmSync(tmp, { recursive: true, force: true });
  process.exitCode = verdict === 'PASS' ? 0 : 1;
})().catch(e => { console.log('§DRILL_W verdict=FAIL error=' + (e && e.stack || e)); process.exitCode = 1; });
