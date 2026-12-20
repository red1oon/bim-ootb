#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-STARTER (bim-compiler prompts/JASAD_ROADMAP.md F2). Read the log after every run: exit code is not evidence.
// Verdict line: §STARTER_W bytes= limit= rows= classes_same= doors= hand= cli= same_as_script= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "a stranger's first data question fails, or answers something else than the real building": the tutorial's
//   `q 'new Query("elements_meta","ifc_class=?").setParameters("IfcDoor").count()' --db starter` must give the count the real Duplex DB gives.
// PROVES: devtools/code-facts/starter/make_starter.js F2, devtools/code-facts/starter/duplex_meta.sql, devtools/code-facts/code-facts.js q --db starter
// POPULATION: every element row of the real Duplex DB (buildings/Duplex_extracted.db through witness_kit/paths.js input('buildings')), grouped by class.
// Independent side: hand SQL (db.exec) on the REAL database file, not the starter; the terminal spawned.
// RED CONTROL: the starter text with one IfcDoor row removed gives 13, and the same count judge refuses it.
// INCONCLUSIVE: the real Duplex DB is not on this machine (nothing to compare with).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), P = require(path.join(ROOT, 'witness_kit', 'paths.js')), ST = require(path.join(__dirname, '..', 'starter', 'make_starter.js'));
const CLI = path.join(__dirname, '..', 'code-facts.js'), say = l => console.log(l);
(async () => {
  const real = P.input('buildings', 'Duplex_extracted.db'), bytes = fs.statSync(ST.OUT).size, sizeOk = bytes <= ST.LIMIT;
  say(`  ${sizeOk ? 'PASS' : 'FAIL'} the starter SQL is ${bytes} bytes, the gate is ${ST.LIMIT}`);
  if (!fs.existsSync(real)) { say(`§STARTER_W bytes=${bytes} limit=${ST.LIMIT} verdict=INCONCLUSIVE (no ${real} on this machine: nothing to compare with)`); process.exit(1); }
  const SQL = await require(P.nodeModule('sql.js'))(), R = new SQL.Database(fs.readFileSync(real)), S = await ST.open();
  const groups = db => new Map(db.exec('SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY ifc_class')[0].values.map(v => [v[0], v[1]]));
  const gr = groups(R), gs = groups(S), classesSame = [...gr].every(([k, n]) => gs.get(k) === n) && gr.size === gs.size;
  const hand = R.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcDoor'")[0].values[0][0], rows = S.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0];
  say(`  ${classesSame ? 'PASS' : 'FAIL'} every class has the same count in the starter as in the real DB (${gr.size} classes, ${rows} rows)`);
  const cli = cp.spawnSync(process.execPath, [CLI, 'q', 'new Query("elements_meta","ifc_class=?").setParameters("IfcDoor").count()', '--db', 'starter'], { cwd: ROOT, encoding: 'utf8' }), got = +String(cli.stdout).trim();
  const doorsOk = cli.status === 0 && got === hand && hand > 0;
  say(`  ${doorsOk ? 'PASS' : 'FAIL'} the tutorial's question with --db starter says ${got}; hand SQL on the real DB says ${hand}`);
  const sameAsScript = (await ST.sqlOf(real)) === fs.readFileSync(ST.OUT, 'utf8');
  say(`  ${sameAsScript ? 'PASS' : 'FAIL'} the committed SQL is what make_starter.js writes from the real DB today (not a hand edit, not stale)`);
  // red: one door row removed from the text, the same judge refuses it
  const text = fs.readFileSync(ST.OUT, 'utf8').split('\n'), k = text.findIndex(l => /^INSERT INTO elements_meta .*'IfcDoor'/.test(l)); text.splice(k, 1);
  const D = new SQL.Database(); D.exec(text.join('\n')); const cut = D.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcDoor'")[0].values[0][0], red = k >= 0 && cut !== hand ? 1 : 0;
  say(`  ${red ? 'PASS' : 'FAIL'} red: the starter with one IfcDoor row removed counts ${cut}, and the judge (= ${hand}) refuses it`);
  const verdict = sizeOk && classesSame && doorsOk && sameAsScript && red ? 'PASS' : 'FAIL';
  say(`§STARTER_W bytes=${bytes} limit=${ST.LIMIT} rows=${rows} classes_same=${classesSame ? 'Y' : 'N'} doors=${got} hand=${hand} cli=${cli.status === 0 ? 'Y' : 'N'} same_as_script=${sameAsScript ? 'Y' : 'N'} red=${red}/1 verdict=${verdict}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
