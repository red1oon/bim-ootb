#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-PATTERN (bim-compiler prompts/JASAD_ROADMAP.md I3). Read the log after every run: exit code is not evidence.
// Verdict line: §PATTERN_W tables= shapes= rank_same= inserted_parses= inserted_is_read_by_dict= no_example_said= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "the house pattern offered is not the app's most used one, is not a shape the dictionary reads, or is invented
//   where the app has none". For the 20 most-written tables the top shape and its count must equal hand SQL; the inserted text, run through the
//   dictionary's own extractor in a scratch tree, must give back the SAME table, mode and Certainty=EXACT; a table with no statement says so.
// PROVES: devtools/code-facts/pattern.js I3, devtools/code-facts/code-facts.js pattern, devtools/vscode/code-facts/extension.js insertPattern
// POPULATION: the 20 (table, app) pairs with the most distinct write statements in THIS tree's dictionary (hand SQL on CF_TableAccess).
// Independent side: a shape written apart (a chain of regular expressions, not pattern.js's character scan), the statements loaded into a table of the
//   dictionary and grouped with GROUP BY (hand SQL); the extractor (scripts/gen_code_dict.js build) reads the inserted text back.
// RED CONTROL: a version that offers the most RECENT statement's shape (the highest row id) instead of the most used fails rank_same.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const PT = require(path.join(__dirname, '..', 'pattern.js')), AD = require(path.join(__dirname, '..', 'advise.js')), QJ = require(path.join(__dirname, '..', 'query.js')), CLI = path.join(__dirname, '..', 'code-facts.js');
const lines = [], say = l => { lines.push(l); console.log(l); };
// the independent shape: regular expressions, applied in order (string literals, run-time parts, numbered / named parameters, numbers), then spaces
const handShape = s => String(s).replace(/'(?:[^']|'')*'/g, '?').replace(/\$\{\}/g, '?').replace(/\?\d+/g, '?').replace(/(^|[^\w$])[:@$][A-Za-z_][\w$]*/g, '$1?')
  .replace(/(^|[^\w$"`[])\d+(?:\.\d+)*(?![\w$])/g, '$1?').replace(/\s+/g, ' ').trim();
(async () => {
  const t0 = Date.now(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfpatternw-')), dict = path.join(tmp, 'code_facts.db');
  await gen.writeDb(await gen.buildAll({ root: ROOT }), dict); process.env.CODE_FACTS_DICT = dict;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict)), Q = QJ.on(db);
  const all = (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const appOf = "substr(File, 1, instr(File, '/') - 1)";
  const top = all(`SELECT TableName, ${appOf} AS App, count(DISTINCT File || '|' || Line || '|' || SqlText) AS N FROM CF_TableAccess WHERE Mode='W' AND Certainty<>'DYNAMIC' AND TableName<>'(none)' GROUP BY 1, 2 ORDER BY 3 DESC, 1, 2 LIMIT 20`);
  say(`  population: the ${top.length} most-written (table, app) pairs (hand SQL): ${top.map(t => t.App + ':' + t.TableName + '=' + t.N).join(' ')}`);
  if (!top.length) { say('§PATTERN_W tables=0 shapes=0 rank_same=0/0 inserted_parses=0/0 inserted_is_read_by_dict=0/0 no_example_said=- planted=0/0 red=0/1 verdict=INCONCLUSIVE (no table is written)'); process.exit(1); }
  // hand side: every distinct statement into a table, its shape by the regex chain, grouped by SQL
  db.exec('CREATE TEMP TABLE zz_shape (App TEXT, TableName TEXT, Shape TEXT, Id INTEGER)');
  const ins = db.prepare('INSERT INTO zz_shape VALUES (?, ?, ?, ?)');
  for (const r of all(`SELECT MIN(CF_TableAccess_ID) AS Id, MAX(CF_TableAccess_ID) AS Last, TableName, ${appOf} AS App, SqlText FROM CF_TableAccess WHERE Mode='W' AND Certainty<>'DYNAMIC' GROUP BY File, Line, SqlText, TableName`)) ins.run([r.App, r.TableName, handShape(r.SqlText), r.Last]);
  ins.free();
  let same = 0, shapes = 0, redMiss = 0; const got = [];
  for (const t of top) {
    const hand = all('SELECT Shape, count(*) AS N FROM zz_shape WHERE App=? AND TableName=? GROUP BY Shape ORDER BY N DESC, Shape LIMIT 1', [t.App, t.TableName])[0];
    const recent = all('SELECT Shape FROM zz_shape WHERE App=? AND TableName=? ORDER BY Id DESC LIMIT 1', [t.App, t.TableName])[0];
    const r = PT.pattern({ app: t.App, table: t.TableName, mode: 'W', Q }), r0 = r.rows[0] || {};
    shapes += r.rows.length; got.push({ t, r });
    const ok = !!hand && r0.SqlText === hand.Shape && r0.Uses === hand.N && r.rows.reduce((s, x) => s + x.Uses, 0) === t.N; if (ok) same++;
    else say(`  miss ${t.App}:${t.TableName}: tool "${String(r0.SqlText).slice(0, 70)}" x${r0.Uses} · hand "${hand ? hand.Shape.slice(0, 70) : '-'}" x${hand ? hand.N : '-'}`);
    if (!recent || recent.Shape !== (hand && hand.Shape)) redMiss++; }
  say(`  ${same === top.length ? 'PASS' : 'FAIL'} the top shape and its count = hand SQL for ${same} of ${top.length} tables (${shapes} shapes in all)`);
  const red = redMiss > 0 ? 1 : 0;
  say(`  ${red ? 'PASS' : 'FAIL'} red: offering the most recent statement instead of the most used gives a different top shape for ${redMiss} of ${top.length} tables (rank_same refuses it)`);

  // the inserted text: parses, and the dictionary's extractor reads back the same table, mode and Certainty=EXACT (one scratch tree per app)
  const espree = require(paths.nodeModule('espree')), scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'cfpatterns-')); let parses = 0, readBack = 0; const placed = [];
  got.forEach(({ t, r }, i) => { const text = PT.insertText(r.rows[0], Object.assign({ shapes: r.rows.length }, r, { indent: '  ' })), file = t.App + '/zz_pattern_' + String(i).padStart(2, '0') + '.js', body = 'function zzPattern' + i + '(db) {\n  ' + text + '}\n';
    fs.mkdirSync(path.join(scratch, t.App), { recursive: true }); fs.writeFileSync(path.join(scratch, file), body);
    let ok = true; try { espree.parse(body, { ecmaVersion: 'latest', sourceType: 'script' }); } catch (e) { ok = false; say('  does not parse: ' + file + ': ' + e.message); } if (ok) parses++;
    placed.push({ file, t }); });
  // judgeable = SQLite could check at least one of the app's own statements on that table here (hand SQL); a table no reference database of this
  // machine has cannot be EXACT for the app's own code either: its copy must then read back exactly as those do (UNKNOWN no_table), and pattern says so
  const judgeable = t => all("SELECT count(*) AS N FROM CF_TableAccess WHERE TableName=? AND Mode='W' AND File LIKE ? AND Certainty IN ('EXACT','PARTIAL')", [t.TableName, t.App + '/%'])[0].N > 0;
  let nJudge = 0, unjudgedOk = 0, nUnjudged = 0;
  for (const app of [...new Set(top.map(t => t.App))]) {
    const res = await gen.build({ root: scratch, app, refs: gen.defaultRefs(ROOT, app), ddl: AD.otherDdl(Q, '', app) });
    for (const p of placed.filter(x => x.t.App === app)) { const a = res.access.filter(x => x.file === p.file && x.table === p.t.TableName && x.mode === 'W'), j = judgeable(p.t), said = !!(got.find(g => g.t === p.t).r.note);
      if (j) { nJudge++; if (a.length && a.every(x => x.certainty === 'EXACT') && !said) readBack++; else say(`  read back ${p.file} (${p.t.TableName}): ${a.map(x => x.mode + ' ' + x.certainty + (x.why ? ' ' + x.why : '')).join(', ') || 'no row'}`); }
      else { nUnjudged++; const ok = a.length && a.every(x => x.certainty === 'UNKNOWN' && x.why === 'no_table') && said; if (ok) unjudgedOk++; say(`  ${ok ? 'PASS' : 'FAIL'} ${p.t.App}:${p.t.TableName} is in no reference database here: the app's own statements read UNKNOWN no_table, its copy reads ${a.map(x => x.certainty + ' ' + (x.why || '')).join(', ')}, and pattern says so (${said ? 'Y' : 'N'})`); } } }
  try { fs.rmSync(scratch, { recursive: true, force: true }); } catch (e) { /* temp */ }
  say(`  ${parses === top.length && readBack === nJudge && nJudge > 0 && unjudgedOk === nUnjudged ? 'PASS' : 'FAIL'} the inserted text parses ${parses}/${top.length}; the extractor reads it back as the same table, W, EXACT ${readBack}/${nJudge} (the tables SQLite can check here; ${nUnjudged} it cannot, said)`);

  // planted: a table the app reads and never writes says "no example"; a table only another app writes says so for this app; the handle is THIS file's own
  const onlyRead = all("SELECT TableName FROM CF_TableAccess WHERE File LIKE 'viewer/%' AND Mode='R' AND TableName<>'(none)' AND Certainty<>'DYNAMIC' AND TableName NOT IN (SELECT TableName FROM CF_TableAccess WHERE File LIKE 'viewer/%' AND Mode<>'R') ORDER BY TableName LIMIT 1")[0];
  const noEx = PT.pattern({ app: 'viewer', table: onlyRead.TableName, mode: 'W', Q }), noExSaid = noEx.rows.length === 0 && /no example in this app/.test(noEx.why);
  say(`  ${noExSaid ? 'PASS' : 'FAIL'} ${onlyRead.TableName} (read by viewer, written by none of its files): ${noEx.rows.length} rows, "${noEx.why}"`);
  const other = all("SELECT TableName FROM CF_TableAccess WHERE File LIKE 'erp/%' AND Mode='W' AND Certainty<>'DYNAMIC' AND TableName NOT IN (SELECT TableName FROM CF_TableAccess WHERE File LIKE 'viewer/%' AND Mode='W') ORDER BY TableName LIMIT 1")[0];
  const oth = PT.pattern({ app: 'viewer', table: other.TableName, mode: 'W', Q }), othOk = oth.rows.length === 0 && /no example in this app/.test(oth.why);
  say(`  ${othOk ? 'PASS' : 'FAIL'} ${other.TableName} (written in erp only) asked for viewer: ${oth.rows.length} rows (nothing copied across apps)`);
  const fileRow = all("SELECT File, DbHandle, count(*) AS N FROM CF_TableAccess WHERE File LIKE 'viewer/%' AND Mode<>'R' AND DbHandle<>'' GROUP BY File, DbHandle ORDER BY N DESC LIMIT 1")[0];
  const wantH = all("SELECT DbHandle, count(*) AS N FROM CF_TableAccess WHERE File=? AND Mode<>'R' AND DbHandle<>'' GROUP BY DbHandle ORDER BY N DESC, DbHandle LIMIT 1", [fileRow.File])[0].DbHandle;
  const hp = PT.pattern({ file: fileRow.File, table: top.find(t => t.App === 'viewer').TableName, mode: 'W', Q }), handleOk = hp.rows.length > 0 && hp.rows.every(x => x.Handle === wantH);
  say(`  ${handleOk ? 'PASS' : 'FAIL'} the handle offered in ${fileRow.File} is the one it uses most for a write (${wantH}, hand SQL): ${hp.rows[0] ? hp.rows[0].Handle : '-'}`);
  const planted = [noExSaid, othOk, handleOk].filter(Boolean).length;

  // the add-on's command inserts the same text as the verb's --insert 1
  const pv = top.find(t => t.App === 'viewer'), term = cp.spawnSync(process.execPath, [CLI, 'pattern', pv.TableName, '--mode', 'W', '--file', fileRow.File, '--insert', '1'], { encoding: 'utf8', env: process.env, maxBuffer: 1 << 26 });
  const stub = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(ROOT), EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts');
  let inserted = null; const text0 = fs.readFileSync(path.join(ROOT, fileRow.File), 'utf8');
  stub.vscodeStub.window.activeTextEditor = { document: { uri: { fsPath: path.join(ROOT, fileRow.File), scheme: 'file' }, getText: () => text0, lineAt: i => ({ text: text0.split('\n')[i] || '' }) }, selection: { active: { line: 0, character: 0 } }, edit(fn) { fn({ insert(p, t) { inserted = t; } }); return Promise.resolve(true); } };
  const api = require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } }); await api.whenDict();
  const ar = await api.insertPattern(pv.TableName, 'W', 1), addonSame = !!inserted && term.status === 0 && inserted === term.stdout && stub.reg.commands.includes('codeFacts.insertPattern');
  say(`  ${addonSame ? 'PASS' : 'FAIL'} the add-on's Code Facts: Insert a read / write of a table… inserts the same text as \`code-facts pattern ${pv.TableName} --mode W --file ${fileRow.File} --insert 1\` (${inserted ? inserted.split('\n').length : 0} lines; ${ar && ar.rows ? ar.rows.length : '-'} shapes)`);
  // no dictionary: nothing offered, and it says why
  const nd = PT.pattern({ app: 'viewer', table: pv.TableName, mode: 'W', Q: null }), noDict = nd.rows.length === 0 && /no Code Dictionary/.test(nd.why);
  say(`  ${noDict ? 'PASS' : 'FAIL'} with no dictionary: ${nd.rows.length} rows, "${nd.why}"`);

  db.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }
  const ok = same === top.length && parses === top.length && readBack === nJudge && nJudge > 0 && unjudgedOk === nUnjudged && planted === 3 && red && addonSame && noDict;
  const verdict = !top.length ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL';
  say(`§PATTERN_W tables=${top.length} shapes=${shapes} rank_same=${same}/${top.length} inserted_parses=${parses}/${top.length} inserted_is_read_by_dict=${readBack}/${nJudge} not_checkable_here=${nUnjudged} no_example_said=${noExSaid ? 'Y' : 'N'} planted=${planted}/3 addon_same=${addonSame ? 'Y' : 'N'} no_dict_said=${noDict ? 'Y' : 'N'} red=${red}/1 seconds=${Math.round((Date.now() - t0) / 1000)} verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
