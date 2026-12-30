#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-ADVISE (bim-compiler prompts/JASAD_ROADMAP.md I2). Read the log after every run: exit code is not evidence.
// Verdict line: §ADVISE_W rules= clean_files= false_alarms= planted= caught= contract_same= fix_applied= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "the editor warns where CI would not (a false alarm), stays quiet where CI fails, or is so loud nobody reads it".
//   V1 the Warning rule `undeclared-writer` gives exactly W-TABLE-CONTRACT's undeclared list, app by app, and no false alarm on any file (the
//      whole tree's facts AND the real one-file path on every file that writes a table, whose facts must equal the whole build's for that file);
//   V2 every Information / Hint rule counted over every file of the tree, the count printed, and a rule that fires on more than 3 % of files is
//      off by default; V3 a planted file per rule is caught at the right line; V4 the undeclared-writer quick fix makes the contract pass.
// PROVES: devtools/code-facts/advise.js I2, devtools/code-facts/code-facts.js advise, devtools/vscode/code-facts/extension.js adviseNow
// POPULATION: every file of viewer / modeller / erp the dictionary reads (CF_Module, from THIS tree's build) and every writer pair of the contract.
// Independent side: hand SQL on the generated dictionary (db.exec, written apart from advise.js) for the population, the known tables and the field
//   writers; the contract's own witness logic for V1 (gen_code_dict.js judgeWriters on the whole build, as W-TABLE-CONTRACT runs it).
// RED CONTROL: a writer rule that ignores questions.json flags every writer pair; the V1 judge must refuse it.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const AD = require(path.join(__dirname, '..', 'advise.js')), QJ = require(path.join(__dirname, '..', 'query.js')), CLI = path.join(__dirname, '..', 'code-facts.js');
const lines = [], say = l => { lines.push(l); console.log(l); };
const OBJ = String.fromCharCode(65);   // the shared object's short name, built at run time: a test file that spells its access in text becomes a fake field of the index
// --child <list.json> <out.json>: the one-file path for a batch of files in a fresh process (a save runs ONE file per process; many sql.js
// databases opened in one process run out of wasm memory after about 70 files), facts and rows as JSON
if (process.argv[2] === '--child') (async () => {
  const [list, outFile] = process.argv.slice(3), SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(process.env.CODE_FACTS_DICT)), Q = QJ.on(db), out = {};
  for (const f of JSON.parse(fs.readFileSync(list, 'utf8'))) { const t1 = Date.now(), r = await AD.advise({ root: ROOT, file: f, text: fs.readFileSync(path.join(ROOT, f), 'utf8'), Q, rules: AD.rulesOn('all') });
    out[f] = { rows: r.rows, why: r.why, ms: Date.now() - t1, access: r.facts ? r.facts.access : null, fieldAccess: r.facts ? r.facts.fieldAccess : null }; }
  fs.writeFileSync(outFile, JSON.stringify(out)); db.close();
})().catch(e => { console.error(e); process.exit(1); });
else (async () => {
  const t0 = Date.now(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfadvisew-')), dict = path.join(tmp, 'code_facts.db');
  const res = await gen.buildAll({ root: ROOT }); await gen.writeDb(res, dict); process.env.CODE_FACTS_DICT = dict;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict)), Q = QJ.on(db);
  const all = (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const population = all('SELECT File, App FROM CF_Module ORDER BY File');
  say(`  population: ${population.length} files from CF_Module (hand SQL), ${res.parts.length} apps; build ${Math.round((Date.now() - t0) / 1000)} s`);
  if (!population.length) { say('§ADVISE_W rules=0 clean_files=0/0 false_alarms=0 planted=0 caught=0 contract_same=- fix_applied=- red=0/1 verdict=INCONCLUSIVE (the dictionary reads no file)'); process.exit(1); }
  const surf = gen.appSurface(path.resolve(ROOT)), untiedBy = new Map();
  for (const [n, arr] of Object.entries(surf.untied || {})) for (const x of arr) { if (!untiedBy.has(x[0])) untiedBy.set(x[0], []); untiedBy.get(x[0]).push({ field: n, line: x[1], as: x[2], pos: x[3] }); }
  const byFile = (arr, f) => { const m = new Map(); for (const a of arr) { if (!m.has(a.file)) m.set(a.file, []); m.get(a.file).push(a); } return m; };
  const accBy = byFile(res.access), fldBy = byFile(res.fieldAccess), known = AD.knownTables(Q), qOf = new Map(gen.APPS.map(a => [a, gen.readQuestions(ROOT, a).doc]));
  const factsOf = f => ({ access: accBy.get(f) || [], fieldW: (fldBy.get(f) || []).filter(a => a.mode === 'W'), untied: untiedBy.get(f) || [] });
  const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

  // V2 (and V1's whole-tree side): every rule on every file, from the whole build's facts
  const fired = new Map(AD.RULES.map(r => [r.name, new Set()])), rowsByFile = new Map(), allRules = AD.rulesOn('all');
  for (const p of population) { const rows = AD.rulesOf({ root: ROOT, file: p.File, text: src(p.File), facts: factsOf(p.File), Q, questions: qOf.get(p.App), rules: allRules, known });
    rowsByFile.set(p.File, rows); rows.forEach(r => fired.get(r.Rule).add(p.File)); }
  let loudOk = true;
  for (const r of AD.RULES) { const n = fired.get(r.name).size, pct = 100 * n / population.length, loud = pct > 3, ok = !loud || !r.on; if (!ok) loudOk = false;
    say(`§ADVISE_W_RULE rule=${r.name} severity=${r.severity} files=${n} of=${population.length} pct=${pct.toFixed(2)} rows=${[...rowsByFile.values()].reduce((s, rs) => s + rs.filter(x => x.Rule === r.name).length, 0)} on_by_default=${r.on ? 'Y' : 'N'} ${loud ? 'LOUD (> 3 %)' : 'quiet'} ${ok ? 'ok' : 'FAIL: over 3 % and on by default'}`); }
  const defaultOn = new Set(AD.rulesOn()), clean = population.filter(p => !rowsByFile.get(p.File).some(r => defaultOn.has(r.Rule))).length;
  // the untied rule over the tree must equal R11's count (gen_app_surface §APP_SURFACE untied=)
  const r11 = +((/untied=(\d+)/.exec(surf.note || '') || [])[1]), untiedFields = new Set([...rowsByFile.values()].flatMap(rs => rs.filter(x => x.Rule === 'untied').map(x => x.Name))).size;
  say(`  ${r11 === untiedFields ? 'PASS' : 'FAIL'} untied over the tree: ${untiedFields} field(s) = §APP_SURFACE untied=${r11}`);

  // V1: the contract's own judgement, app by app (W-TABLE-CONTRACT's logic: judgeWriters on the app's whole build)
  let contractSame = 0, falseAlarms = 0, pairsN = 0; const writerFiles = new Set();
  for (const part of res.parts) { const J = gen.judgeWriters(part, gen.declaredWriters(qOf.get(part.app)), part.app); pairsN += J.pairs.length; J.pairs.forEach(p => writerFiles.add(p.file));
    const want = new Set(J.pairs.filter(p => !p.declared).map(p => p.file + '|' + p.table));
    const got = new Set([...rowsByFile].filter(([f]) => f.startsWith(part.app + '/')).flatMap(([f, rs]) => rs.filter(r => r.Rule === 'undeclared-writer').map(r => f + '|' + r.Table)));
    const fa = [...got].filter(k => !want.has(k)).length, same = fa === 0 && [...want].every(k => got.has(k)); falseAlarms += fa; if (same) contractSame++;
    say(`  ${same ? 'PASS' : 'FAIL'} V1 ${part.app}: undeclared-writer rows ${got.size} = the contract's undeclared ${want.size} (of ${J.pairs.length} writer pairs; false alarms ${fa})`); }
  // V1, the real one-file path (what a save runs) on every file that writes a table: no false alarm, and its facts = the whole build's for that file
  const key = a => a.line + '|' + a.table + '|' + a.mode + '|' + a.certainty + '|' + (a.why || ''), fkey = a => a.line + '|' + a.field + '|' + a.mode + '|' + a.certainty;
  let perSame = 0, perAlarm = 0, perN = 0, ms = 0; const differ = [];
  const wf = [...writerFiles].sort(), one = {};
  for (let i = 0; i < wf.length; i += 30) { const li = path.join(tmp, 'batch' + i + '.json'), lo = path.join(tmp, 'out' + i + '.json'); fs.writeFileSync(li, JSON.stringify(wf.slice(i, i + 30)));
    const ch = cp.spawnSync(process.execPath, [__filename, '--child', li, lo], { encoding: 'utf8', env: process.env, maxBuffer: 1 << 26 }); if (ch.status !== 0) say('  child batch ' + i + ' failed: ' + String(ch.stderr).split('\n').slice(0, 3).join(' | '));
    try { Object.assign(one, JSON.parse(fs.readFileSync(lo, 'utf8'))); } catch (e) { /* the batch said why above */ } }
  for (const f of wf) { const r = one[f] || { rows: [{ Rule: 'undeclared-writer' }], why: 'no answer from the child', ms: 0 }; ms += r.ms; perN++; r.facts = r.access ? { access: r.access, fieldAccess: r.fieldAccess } : null;
    const w = r.rows.filter(x => x.Rule === 'undeclared-writer').length; perAlarm += w;
    const a1 = (r.facts ? r.facts.access : []).map(key).sort().join('\n'), a2 = (accBy.get(f) || []).map(key).sort().join('\n');
    const f1 = (r.facts ? r.facts.fieldAccess : []).map(fkey).sort().join('\n'), f2 = (fldBy.get(f) || []).map(fkey).sort().join('\n');
    if (a1 === a2 && f1 === f2) perSame++; else differ.push(f + (a1 !== a2 ? ' (SQL facts differ)' : '') + (f1 !== f2 ? ' (field facts differ)' : '')); }
  differ.slice(0, 10).forEach(d => say('  differs: ' + d));
  say(`  ${perAlarm === 0 && perSame === perN ? 'PASS' : 'FAIL'} V1 the one-file path on ${perN} writer files: undeclared-writer rows ${perAlarm}; facts = the whole build's for ${perSame} of ${perN}; ${Math.round(ms / Math.max(1, perN))} ms a file`);

  // V3: a planted file per rule, caught at the right line (each run on the one-file path, nothing written into the tree)
  const declaredViewer = [...gen.declaredWriters(qOf.get('viewer'))].find(([t, o]) => o.length && known.has(t))[0];
  const colTable = all("SELECT Name, Columns FROM CF_Table WHERE Apps LIKE '%viewer%' AND Source LIKE 'db:%' AND Columns <> '' ORDER BY Writers + Readers DESC LIMIT 1")[0];
  const phantom = all("SELECT Name FROM CF_Field WHERE Kind = 'read, no writer found' AND Apps LIKE '%viewer%' ORDER BY Readers DESC, Name LIMIT 1")[0].Name;   // a real phantom (hand SQL): R11's case is a write of one the index cannot tie
  const PL = [
    ['undeclared-writer', 'viewer/zz_planted_writer.js', `function sneak(db) {\n  db.run("UPDATE ${declaredViewer} SET zz = 1");\n}\n`, 2],
    ['unknown-table', 'viewer/zz_planted_table.js', 'function f(db) {\n  return db.exec("SELECT a FROM zz_no_such_table");\n}\n', 2],
    ['unknown-column', 'viewer/zz_planted_column.js', `function f(db) {\n  return db.exec("SELECT zz_no_col FROM ${colTable.Name}");\n}\n`, 2],
    ['run-time-sql', 'viewer/zz_planted_runtime.js', "function f(db) {\n  const t = 'zz_tasks';\n  return db.exec('SELECT * FROM ' + t);\n}\nfunction g(db, t) {\n  return db.exec('SELECT * FROM ' + t);\n}\n", 3],
    ['new-field', 'viewer/zz_planted_field.js', 'function setupZzPlanted(' + OBJ + ') {\n  ' + OBJ + '.zz' + 'PlantedNew = 1;\n}\n', 2],
    ['untied', 'viewer/zz_planted_untied.js', 'function zz(o) {\n  var ' + OBJ + ' = o.thing;\n  ' + OBJ + '.' + phantom + ' = 2;\n}\n', 3]
  ];
  let caught = 0; const plantRows = {};
  for (const [rule, file, text, want] of PL) { const r = await AD.advise({ root: ROOT, file, text, Q, rules: allRules }), mine = r.rows.filter(x => x.Rule === rule); plantRows[rule] = r;
    const ok = mine.length === 1 && mine[0].Line === want; if (ok) caught++;
    say(`  ${ok ? 'PASS' : 'FAIL'} V3 planted ${rule}: ${mine.length} row(s) at line ${mine.map(x => x.Line).join(',') || '-'} (want 1 at line ${want})${mine[0] ? ' · ' + mine[0].Message.slice(0, 90) + (mine[0].Fix ? ' · Fix: ' + mine[0].Fix.slice(0, 60) : '') : ' · why=' + r.why}`); }

  // V4: the undeclared-writer quick fix, on a copy tree (the planted writer + viewer/questions.json), makes the contract pass there
  const t2 = fs.mkdtempSync(path.join(os.tmpdir(), 'cfadvisefix-')); fs.mkdirSync(path.join(t2, 'viewer')); fs.copyFileSync(path.join(ROOT, 'viewer', 'questions.json'), path.join(t2, 'viewer', 'questions.json'));
  fs.writeFileSync(path.join(t2, PL[0][1]), PL[0][2]);
  const before = gen.judgeWriters(await gen.build({ root: t2, app: 'viewer', refs: [] }), gen.declaredWriters(gen.readQuestions(t2, 'viewer').doc));
  const fx = AD.fix({ root: t2, file: PL[0][1], table: plantRows['undeclared-writer'].rows.filter(x => x.Rule === 'undeclared-writer').map(x => x.Table), write: true });
  const after = gen.judgeWriters(await gen.build({ root: t2, app: 'viewer', refs: [] }), gen.declaredWriters(gen.readQuestions(t2, 'viewer').doc));
  const dBefore = gen.declaredWriters(qOf.get('viewer')), dAfter = gen.declaredWriters(gen.readQuestions(t2, 'viewer').doc), onlyThat = [...dAfter].every(([t, o]) => t === declaredViewer ? o.length === dBefore.get(t).length + 1 && o.includes(PL[0][1]) : JSON.stringify(o) === JSON.stringify(dBefore.get(t))) && dAfter.size === dBefore.size;
  const fixApplied = before.pairs.some(p => !p.declared) && after.pairs.every(p => p.declared) && after.newTables.length === 0 && fx.added === 1 && onlyThat;
  say(`  ${fixApplied ? 'PASS' : 'FAIL'} V4 the quick fix: undeclared before ${before.pairs.filter(p => !p.declared).length}, after ${after.pairs.filter(p => !p.declared).length}; it added ${fx.added} owner and changed no other line (${onlyThat ? 'Y' : 'N'})`);
  try { fs.rmSync(t2, { recursive: true, force: true }); } catch (e) { /* temp */ }

  // red: a writer rule that ignores questions.json (an empty declaration) flags every writer pair, and the V1 judge refuses it
  let redFlagged = 0; for (const p of population) redFlagged += AD.rulesOf({ root: ROOT, file: p.File, text: src(p.File), facts: factsOf(p.File), Q, questions: { questions: [] }, rules: ['undeclared-writer'] }).length;
  const red = redFlagged === pairsN && pairsN > 0 ? 1 : 0;
  say(`  ${red ? 'PASS' : 'FAIL'} red: a writer rule that ignores questions.json flags ${redFlagged} of ${pairsN} writer pairs, and the V1 judge (false alarms must be 0) refuses it`);

  // the add-on (shared vscode stub) gives the same rows as the verb, in its ONE collection code-facts-advise, with the quick fixes
  const top = [...rowsByFile].sort((a, b) => b[1].length - a[1].length)[0][0];
  const term = cp.spawnSync(process.execPath, [CLI, 'advise', top, '--json', '--rules', 'all'], { encoding: 'utf8', env: process.env, maxBuffer: 1 << 26 }); let tj = null; try { tj = JSON.parse(term.stdout); } catch (e) { /* not JSON */ }
  const stub = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(ROOT), reg = stub.reg, EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts');
  stub.vscodeStub.workspace.getConfiguration = () => ({ get: k => k === 'adviseRules' ? ['all'] : '' });
  const api = require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } });
  const doc = { uri: { fsPath: path.join(ROOT, top), scheme: 'file' }, fileName: path.join(ROOT, top), getText: () => src(top), lineAt: i => ({ text: src(top).split('\n')[i] || '' }) };
  const got = await api.adviseNow(doc), coll = reg.diags && reg.diags['code-facts-advise'], diags = coll ? coll.m.get(doc.uri.fsPath) || [] : [];
  const sig = rs => (rs || []).map(r => r.Rule + '@' + r.Line + ':' + r.Col).join(' ');
  const actions = (reg.actions || []).flatMap(a => a.p.provideCodeActions(doc, null, { diagnostics: diags }) || []).filter(a => /^Change to |^Put |^Declare /.test(a.title));
  const addonSame = !!tj && !!got && got.length > 0 && sig(got) === sig(tj.rows) && diags.length === got.length && actions.length > 0;
  say(`  ${addonSame ? 'PASS' : 'FAIL'} the add-on's collection code-facts-advise on ${top}: ${got ? got.length : '-'} rows = the verb's ${tj ? tj.rows.length : '-'} (${diags.length} diagnostics, ${actions.length} quick fixes offered)`);
  // no dictionary: nothing judged, and it says why
  const nd = await AD.advise({ root: ROOT, file: top, text: src(top), Q: null }), noDict = nd.rows.length === 0 && /no Code Dictionary/.test(nd.why);
  say(`  ${noDict ? 'PASS' : 'FAIL'} with no dictionary: ${nd.rows.length} rows, "${nd.why}"`);

  db.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }
  const ok = loudOk && r11 === untiedFields && contractSame === res.parts.length && falseAlarms === 0 && perAlarm === 0 && perSame === perN && caught === PL.length && fixApplied && red && addonSame && noDict;
  const verdict = !population.length || !pairsN ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL';
  say(`§ADVISE_W rules=${AD.RULES.length} (on_by_default=${defaultOn.size}) clean_files=${clean}/${population.length} false_alarms=${falseAlarms + perAlarm} writer_pairs=${pairsN} per_file_same=${perSame}/${perN} planted=${PL.length} caught=${caught}/${PL.length} contract_same=${contractSame}/${res.parts.length} fix_applied=${fixApplied ? 'Y' : 'N'} addon_same=${addonSame ? 'Y' : 'N'} no_dict_said=${noDict ? 'Y' : 'N'} red=${red}/1 seconds=${Math.round((Date.now() - t0) / 1000)} verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
