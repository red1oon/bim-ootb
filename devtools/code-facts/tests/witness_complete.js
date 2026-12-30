#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-COMPLETE (bim-compiler prompts/JASAD_ROADMAP.md I1). Read the log after every run: exit code is not evidence.
// Verdict line: §COMPLETE_W places= cases= same_as_hand_sql= offered_in_comment= offered_in_plain_string= stale_said= addon_same= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "the editor offers a name this code base does not have, misses one it has, or offers SQL names in a comment or in
//   a sentence that only looks like SQL". Every offered row must be a row of the dictionary, the whole list the hand-SQL list, and a comment or a
//   plain string must get nothing.
// PROVES: devtools/code-facts/complete.js I1, devtools/code-facts/code-facts.js complete, devtools/vscode/code-facts/extension.js completeAt
// POPULATION: 40 real cursor places taken from THIS tree's dictionary: 10 table places (CF_TableAccess lines with FROM <table> in a quote), 10 field
//   places (CF_FieldAccess EXACT sites, right after `A.`), 10 tag places (CF_TagSite, right after `§`), 10 module places (CF_GlobalUse, right after `Name.`).
// Independent side: hand SQL on the generated file (db.exec), written apart from complete.js; the source lines read as plain text for the cursor.
// RED CONTROL: a line-regex version (/FROM\s+$/ on the text before the cursor) offers tables in a comment and in a plain sentence; the same judge refuses it.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const CP = require(path.join(__dirname, '..', 'complete.js')), QJ = require(path.join(__dirname, '..', 'query.js')), CLI = path.join(__dirname, '..', 'code-facts.js');
const lines = [], say = l => { lines.push(l); console.log(l); };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfcomplete-')), dict = path.join(tmp, 'code_facts.db');
  await gen.writeDb(await gen.buildAll({ root: ROOT }), dict); process.env.CODE_FACTS_DICT = dict;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict)), Q = QJ.on(db);
  const all = (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const src = new Map(), T = f => { if (!src.has(f)) src.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8')); return src.get(f); };
  const offsetOf = (f, line, col) => { const L = T(f).split('\n'); let o = 0; for (let i = 0; i < line - 1; i++) o += L[i].length + 1; return o + col; };
  const app = f => f.split('/')[0], places = [];
  // 10 table places: one per file, round the apps
  for (const r of all("SELECT File, Line, TableName FROM CF_TableAccess WHERE Mode='R' AND Certainty='EXACT' AND TableName NOT IN ('(none)','sqlite_master') GROUP BY File ORDER BY File")) {
    if (places.filter(p => p.kind === 'table').length >= 10) break; const L = T(r.File).split('\n')[r.Line - 1] || '', m = new RegExp('(["\'])[^"\'`]*?\\bFROM (' + r.TableName + ')\\b', 'i').exec(L); if (!m || !/^["']\s*[A-Z]+\b/.test(m[0])) continue;   // complete offers only in SQL whose first keyword is UPPER case (complete.js); common/door writes some in lower case
    const col = m.index + m[0].length - m[2].length; places.push({ kind: 'table', file: r.File, line: r.Line, col, want: all("SELECT Name FROM CF_Table WHERE Apps LIKE ? AND Kind NOT IN ('run-time name','none')", ['%' + app(r.File) + '%']).map(x => x.Name) }); }
  for (const r of all("SELECT File, Line, FieldName FROM CF_FieldAccess WHERE Certainty='EXACT' GROUP BY File ORDER BY File")) {
    if (places.filter(p => p.kind === 'field').length >= 10) break; const L = T(r.File).split('\n')[r.Line - 1] || '', m = new RegExp('(?<![\\w$.])(A|APP|app)\\.' + r.FieldName.replace(/\$/g, '\\$') + '(?![\\w$])').exec(L); if (!m) continue;
    places.push({ kind: 'field', file: r.File, line: r.Line, col: m.index + m[1].length + 1, want: all('SELECT Name FROM CF_Field WHERE Apps LIKE ?', ['%' + app(r.File) + '%']).map(x => x.Name) }); }
  for (const r of all('SELECT File, Line, TagName FROM CF_TagSite GROUP BY File ORDER BY File')) {
    if (places.filter(p => p.kind === 'tag').length >= 10) break; const L = T(r.File).split('\n')[r.Line - 1] || '', i = L.indexOf(r.TagName); if (i < 0 || !/['"`]/.test(L.slice(0, i))) continue;
    const want = [...new Set(all('SELECT TagName FROM CF_TagSite WHERE File=?', [r.File]).map(x => x.TagName).concat(all('SELECT Name FROM CF_Tag WHERE Apps LIKE ?', ['%' + app(r.File) + '%']).map(x => x.Name)))];
    places.push({ kind: 'tag', file: r.File, line: r.Line, col: i + 1, want }); }
  for (const r of all("SELECT File, Line, GlobalName, Member FROM CF_GlobalUse WHERE Via='' GROUP BY File ORDER BY File")) {
    if (places.filter(p => p.kind === 'member').length >= 10) break; const L = T(r.File).split('\n')[r.Line - 1] || '', m = new RegExp('(?<![\\w$.])' + r.GlobalName + '\\.' + r.Member + '(?![\\w$])').exec(L); if (!m) continue;
    places.push({ kind: 'member', file: r.File, line: r.Line, col: m.index + r.GlobalName.length + 1, want: all('SELECT DISTINCT Member FROM CF_GlobalUse WHERE GlobalName=?', [r.GlobalName]).map(x => x.Member) }); }
  // judge: the offered set = the hand-SQL set, and every row is of the asked kind
  let same = 0; const bad = [];
  for (const p of places) { const r = CP.complete({ root: ROOT, file: p.file, text: T(p.file), offset: offsetOf(p.file, p.line, p.col), Q }), got = r.rows.map(x => x.Label);
    const ok = r.rows.every(x => x.Kind === (p.kind === 'member' ? 'member' : p.kind)) && got.length === new Set(got).size && got.length === p.want.length && p.want.every(w => got.includes(w)) && got.length > 0;
    p.got = got.length; p.where = r.where; if (ok) same++; else bad.push(`${p.kind} ${p.file}:${p.line}:${p.col} got=${got.length} want=${p.want.length} where=${r.where} why=${r.why}`); }
  bad.slice(0, 8).forEach(b => say('  miss ' + b));
  const byKind = k => places.filter(p => p.kind === k).length;
  say(`  ${same === places.length && places.length === 40 ? 'PASS' : 'FAIL'} the offered list = the hand-SQL list at ${same} of ${places.length} real places (tables ${byKind('table')}, fields ${byKind('field')}, tags ${byKind('tag')}, members ${byKind('member')})`);
  // planted: a comment and a plain sentence offer nothing; a SQL string does
  const P = 'viewer/zz_planted.js', txt = '// SELECT x FROM \nvar s = "Select a wall from ";\nvar q = "SELECT x FROM ";\n', at = (n, needle) => txt.split('\n').slice(0, n).join('\n').length + (n ? 1 : 0) + txt.split('\n')[n].indexOf(needle) + needle.length;
  const run = off => CP.complete({ root: ROOT, file: P, text: txt, offset: off, Q, stale: false });
  const inComment = run(at(0, 'FROM ')), inPlain = run(at(1, 'from ')), inSql = run(at(2, 'FROM '));
  const plantOk = inComment.rows.length === 0 && inComment.where === 'comment' && inPlain.rows.length === 0 && inSql.rows.length > 0 && inSql.rows.every(x => x.Kind === 'table');
  say(`  ${plantOk ? 'PASS' : 'FAIL'} planted: a comment offers ${inComment.rows.length} (${inComment.why}) · a plain sentence offers ${inPlain.rows.length} (${inPlain.why}) · a SQL string offers ${inSql.rows.length} tables`);
  // red: a line-regex version offers in both
  const regexVersion = off => /FROM\s+$/i.test(txt.slice(txt.lastIndexOf('\n', off - 1) + 1, off)) ? inSql.rows : [];
  const red = regexVersion(at(0, 'FROM ')).length > 0 && regexVersion(at(1, 'from ')).length > 0 ? 1 : 0;
  say(`  ${red ? 'PASS' : 'FAIL'} red: a line-regex version offers ${regexVersion(at(0, 'FROM ')).length} names in the comment and ${regexVersion(at(1, 'from ')).length} in the sentence, and the judge (nothing there) refuses it`);
  // stale: a file changed after the build is said, nothing offered
  const p0 = places[0], abs = path.join(ROOT, p0.file), keep = fs.statSync(abs); fs.utimesSync(abs, new Date(), new Date(Date.now() + 5000));
  const st = CP.complete({ root: ROOT, file: p0.file, text: T(p0.file), offset: offsetOf(p0.file, p0.line, p0.col), Q }); fs.utimesSync(abs, keep.atime, keep.mtime);
  const staleSaid = st.rows.length === 0 && /older than this file/.test(st.why); say(`  ${staleSaid ? 'PASS' : 'FAIL'} a file changed after the build: nothing offered, "${st.why}"`);
  // the terminal and the add-on give the same labels
  const term = cp.spawnSync(process.execPath, [CLI, 'complete', p0.file, String(p0.line), String(p0.col + 1), '--json'], { encoding: 'utf8', env: process.env, maxBuffer: 1 << 26 }); let tj = null; try { tj = JSON.parse(term.stdout); } catch (e) { /* not JSON */ }
  const { reg } = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(ROOT), EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts');
  const api = require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } }); await api.whenDict();
  const L0 = T(p0.file).split('\n'), doc = { uri: { fsPath: abs }, getText: () => T(p0.file), lineAt: i => ({ text: L0[i] || '' }), lineCount: L0.length };
  const items = (reg.completion || []).flatMap(c => c.p.provideCompletionItems(doc, { line: p0.line - 1, character: p0.col }) || []).map(i => i.label);
  const addonSame = !!tj && items.length > 0 && JSON.stringify(items) === JSON.stringify(tj.rows.map(x => x.Label)) && (reg.completion || []).length === 1;
  say(`  ${addonSame ? 'PASS' : 'FAIL'} the add-on's one completion provider gives the same ${items.length} labels as \`code-facts complete ${p0.file} ${p0.line} ${p0.col + 1}\` (${tj ? tj.rows.length : '-'})`);
  db.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }
  const planted = (plantOk ? 1 : 0) + (staleSaid ? 1 : 0) + (addonSame ? 1 : 0);
  const verdict = !places.length ? 'INCONCLUSIVE' : (same === places.length && places.length === 40 && planted === 3 && red) ? 'PASS' : 'FAIL';
  say(`§COMPLETE_W places=${places.length} cases=${places.length + 3} same_as_hand_sql=${same}/${places.length} offered_in_comment=${inComment.rows.length} offered_in_plain_string=${inPlain.rows.length} stale_said=${staleSaid ? 'Y' : 'N'} addon_same=${addonSame ? 'Y' : 'N'} planted=${planted}/3 red=${red}/1 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
