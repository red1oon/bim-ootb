#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODEFACTS-DICT (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G7; bim-ootb #4168).
// Read the log after every run: exit code is not evidence. Verdict line: §CODEFACTS_DICT … verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "the editor says something else than the terminal". A developer who points at a table name in SQL must get
//   the same readers and writers `code-facts q` gives, each link landing on a line that really names the table; a word that is not a table,
//   or a table name outside SQL, gets nothing from the dictionary.
// PROVES: devtools/vscode/code-facts/lib/code_dict.js, devtools/vscode/code-facts/extension.js G7, devtools/code-facts/saved.js
// POPULATION: the dictionary generated in this run from THIS tree (all three apps); the hover / references providers and the commands that
//   extension.js really registered (through the shared stub of the vscode API: it proves wiring and values, not how VS Code draws).
// Independent sides: hand SQL on the generated file through db.exec; the terminal (`code-facts q … --json`, a spawned process); a plain read of each referenced file line.
// RED CONTROLS: the contract's row sabotage; a made-up word and a table name on a non-SQL line get no hover; with no dictionary file the add-on says how to build one (and does not throw).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..'), EXT = path.resolve(__dirname, '..');
const paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), { Witness } = require(path.join(ROOT, 'witness_kit', 'contract')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const lines = [], say = l => { lines.push(l); console.log(l); };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfdict-')), dict = path.join(tmp, 'code_facts.db');
  await gen.writeDb(await gen.buildAll({ root: ROOT }), dict); process.env.CODE_FACTS_DICT = dict;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict));
  const hand = (sql, p) => { const r = db.exec(sql, p || []); return r[0] ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) : []; };
  const { reg, restore } = require('./vscode_stub').install(ROOT);
  const ext = require(path.join(EXT, 'extension.js')), context = { subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } };
  const api = ext.activate(context), st = await api.whenDict();
  if (!st || !st.ok) { say('§CODEFACTS_DICT verdict=FAIL (the add-on did not open the dictionary: ' + (st && st.why) + ')'); process.exit(1); }
  const docOf = (file, text) => { const L = (text != null ? text : fs.readFileSync(path.join(ROOT, file), 'utf8')).split('\n'); return { uri: { fsPath: path.join(ROOT, file) }, getText: () => L.join('\n'), lineAt: i => ({ text: L[i] || '' }), lineCount: L.length }; };
  const hoverAt = async (doc, line, ch) => (await Promise.all(reg.hover.map(h => { try { return h.p.provideHover(doc, { line, character: ch }); } catch (e) { return null; } }))).filter(Boolean).map(h => h.contents.value).filter(v => /\(Code Dictionary\)/.test(v));   // JASAD V2: the table hover answers later (it asks the Application Dictionary)
  const refsAt = (doc, line, ch) => [].concat(...(reg.refs || []).map(r => { try { return r.p.provideReferences(doc, { line, character: ch }, { includeDeclaration: true }) || []; } catch (e) { return []; } }));

  // the population: one real SQL place per table (a single-line EXACT statement whose own line names the table), up to 40 tables
  const cand = hand("SELECT TableName, File, Line FROM CF_TableAccess WHERE Certainty='EXACT' AND TableName NOT IN ('(none)','sqlite_master') GROUP BY TableName ORDER BY COUNT(*) DESC, TableName"), rows = [];
  for (const c of cand) { if (rows.length >= 40) break; const doc = docOf(c.File), text = doc.lineAt(c.Line - 1).text, own = (t, i) => i >= 0 && !/[A-Za-z0-9_]/.test(t[i - 1] || ' ') && !/[A-Za-z0-9_]/.test(t[i + c.TableName.length] || ' ');
    let ix = -1; for (let i = text.toLowerCase().indexOf(c.TableName); i >= 0; i = text.toLowerCase().indexOf(c.TableName, i + 1)) if (own(text, i)) { ix = i; break; } if (ix < 0) continue;   // the table's own word on that line (not the start of a column name)
    const hv = (await hoverAt(doc, c.Line - 1, ix + 2)), wantW = hand("SELECT COUNT(*) n FROM CF_TableAccess WHERE TableName=? AND Mode<>'R'", [c.TableName])[0].n, wantR = hand("SELECT COUNT(*) n FROM CF_TableAccess WHERE TableName=? AND Mode='R'", [c.TableName])[0].n;
    const m = hv[0] ? /\*\*(\d+)\*\* writing places? · \*\*(\d+)\*\* reading/.exec(hv[0]) : null, refs = refsAt(doc, c.Line - 1, ix + 2);
    const landed = refs.filter(r => { try { const L = fs.readFileSync(r.uri.fsPath, 'utf8').split('\n'); const t = L[r.position.line] || ''; return t.toLowerCase().substr(r.position.character, c.TableName.length) === c.TableName && own(t, r.position.character); } catch (e) { return false; } }).length;
    const links = hv[0] ? (hv[0].match(/\]\(file:\/\/[^)#]+#L\d+\)/g) || []).length : 0;
    rows.push({ table: c.TableName, at: c.File + ':' + c.Line, hovers: hv.length, w: m ? +m[1] : -1, r: m ? +m[2] : -1, wantW, wantR, refs: refs.length, landed, links }); }
  for (const r of rows.filter(x => x.hovers !== 1 || x.w !== x.wantW || x.r !== x.wantR || x.refs !== x.wantW + x.wantR || x.landed < x.refs * 0.9)) say('  off: ' + JSON.stringify(r));
  const Row = { type: 'object', required: ['table', 'hovers', 'w', 'r', 'wantW', 'wantR', 'refs', 'landed'], properties: { table: { type: 'string', minLength: 1 }, hovers: { type: 'integer' }, w: { type: 'integer' }, r: { type: 'integer' }, refs: { type: 'integer', minimum: 0 } } };
  const w = Witness('CODEFACTS_DICT')
    .population(() => rows).schema(Row)
    .invariant('D1 one dictionary hover per table name in SQL, its counts = hand SQL', rs => rs.every(x => x.hovers === 1 && x.w === x.wantW && x.r === x.wantR))
    .invariant('D1 the hover links its first writers', rs => rs.every(x => x.links === Math.min(8, x.wantW)))
    .invariant('D3 Find All References = every reading and writing place', rs => rs.every(x => x.refs === x.wantW + x.wantR))
    .invariant('D3 the references land on the table name (at least 9 in 10; the rest are statements spread over lines the name is not found on)', rs => rs.reduce((n, x) => n + x.landed, 0) >= 0.9 * rs.reduce((n, x) => n + x.refs, 0))
    .invariant('the population is wide (20 tables or more)', rs => rs.length >= 20)
    .redControl(rs => { rs[0].w = rs[0].w + 1; return rs; }).run(say);

  // D2 nothing where it is not SQL, nothing for a made-up word
  const t0 = rows[0] ? rows[0].table : 'tasks';
  const d2a = (await hoverAt(docOf('x.js', 'var ' + t0 + ' = 1;\n'), 0, 6)).length, d2b = (await hoverAt(docOf('x.js', 'db.exec("SELECT * FROM zz_not_a_table_at_all");\n'), 0, 26)).length, d2c = (await hoverAt(docOf('x.js', 'db.exec("SELECT * FROM ' + t0 + ' WHERE 1=1");\n'), 0, 24)).length;
  const d2 = d2a === 0 && d2b === 0 && d2c === 1;
  say(`  ${d2 ? 'PASS' : 'FAIL'} D2 red: "${t0}" as a plain variable gets ${d2a} dictionary hover(s), a made-up table ${d2b}, the same word inside SQL ${d2c}`);

  // D4 the commands: the same rows as the terminal
  const cli = a => cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), 'q', ...a, '--db', dict, '--json', '--root', ROOT], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const a1 = await reg.commandFns['codeFacts.askSaved']('writers', [t0], false), c1 = cli(['@writers', t0]);
  const a2 = await reg.commandFns['codeFacts.askSaved']('shared', [], false), c2 = cli(['@shared']);
  const a3 = await reg.commandFns['codeFacts.whoTouchesTable'](t0, false);
  reg.pickAnswer = items => items[0]; const before = reg.shown.length; await reg.commandFns['codeFacts.askSaved']('writers', [t0]); const opened = reg.shown.length === before + 1 && (reg.picks || []).length >= 1 && /place\(s\)/.test(reg.picks[reg.picks.length - 1].o.title); reg.pickAnswer = null;
  const bad = await reg.commandFns['codeFacts.askSaved']('no-such-question', [], false);
  let d4 = false; try { d4 = a1.ok && JSON.stringify(a1.rows) === JSON.stringify(JSON.parse(c1.stdout)) && a1.rows.length > 0 && a2.ok && JSON.stringify(a2.rows) === JSON.stringify(JSON.parse(c2.stdout)) && a3.ok && a3.rows.length === rows[0].wantW + rows[0].wantR && opened && !bad.ok; } catch (e) { /* not JSON */ }
  say(`  ${d4 ? 'PASS' : 'FAIL'} D4 commands: @writers ${t0} = the terminal's rows (${a1.rows ? a1.rows.length : '?'}) · @shared = the terminal's (${a2.rows ? a2.rows.length : '?'}) · who touches = ${a3.rows ? a3.rows.length : '?'} · a pick opens the place=${opened} · unknown name refused=${!bad.ok}`);
  // D6 (G9b) the outline of the function under the cursor = the terminal's @outline rows; a pick opens the place; a line in no function is refused
  const of = hand("SELECT s.File, s.FunctionName, s.FunctionLine, f.EndLine, MIN(s.Line) at, (SELECT COUNT(*) FROM CF_Step y WHERE y.File = s.File AND y.FunctionName = s.FunctionName AND y.FunctionLine = s.FunctionLine) n FROM CF_Step s JOIN CF_Module m ON m.Name = s.File JOIN CF_Function f ON f.CF_Module_ID = m.CF_Module_ID AND f.Name = s.FunctionName AND f.Line = s.FunctionLine WHERE s.Touches <> '' AND s.Depth >= 2 AND s.Kind = 'call' AND s.FunctionName NOT IN (SELECT FunctionName FROM CF_Step x WHERE x.File = s.File GROUP BY FunctionName HAVING COUNT(DISTINCT FunctionLine) > 1) GROUP BY s.File, s.FunctionName, s.FunctionLine ORDER BY s.File LIMIT 1")[0];
  let d6 = false, d6txt = 'no function with a touched step at depth 2: not judged';
  if (of) { const inner = of.at;   // the line of a touched call step two levels deep: the cursor is well inside the function
    const o1 = await reg.commandFns['codeFacts.outlineHere'](of.File, inner, false), co = cli(['@outline', of.File, of.FunctionName, '--limit', '100000']);
    let sameRows = false; try { sameRows = JSON.stringify((o1.rows || []).map(r => [r.Line, r.Step, r.Calls, r.Touches])) === JSON.stringify(JSON.parse(co.stdout).map(r => [r.Line, r.Step, r.Calls, r.Touches])); } catch (e) { /* not JSON */ }
    reg.pickAnswer = items => items[items.length - 1]; const b6 = reg.shown.length, p6 = (reg.picks || []).length; await reg.commandFns['codeFacts.outlineHere'](of.File, inner);
    const lastPick = (reg.picks || [])[(reg.picks || []).length - 1], opened6 = reg.shown.length === b6 + 1 && (reg.picks || []).length === p6 + 1 && /^outline of /.test(lastPick.o.title) && (o => String((o && (o.fsPath || o.path)) || o || ''))(reg.opened[reg.opened.length - 1]).split(path.sep).join('/').endsWith(of.File) && lastPick.items.length === of.n && lastPick.items[lastPick.items.length - 1].row.Line >= of.FunctionLine; reg.pickAnswer = null;
    // red: the first line of the file that lies in no named function
    const spans = hand('SELECT f.Line a, f.EndLine b FROM CF_Function f JOIN CF_Module m ON m.CF_Module_ID = f.CF_Module_ID WHERE m.Name = ?', [of.File]), total = fs.readFileSync(path.join(ROOT, of.File), 'utf8').split('\n').length;
    let free = 0; for (let n = 1; n <= total; n++) if (!spans.some(x => x.a <= n && n <= x.b)) { free = n; break; }
    const nw = reg.warnings.length, r6 = free ? await reg.commandFns['codeFacts.outlineHere'](of.File, free, false) : null, refused = !!r6 && !r6.ok && r6.why === 'no function' && reg.warnings.length === nw + 1;
    d6 = !!o1.ok && o1.fn.Name === of.FunctionName && o1.rows.length === of.n && sameRows && opened6 && refused;
    d6txt = `outline at ${of.File}:${inner} = function ${o1.fn ? o1.fn.Name : '?'} (${(o1.rows || []).length} steps, the table has ${of.n}) · same rows as the terminal's @outline=${sameRows} · a pick opens the file=${opened6} · line ${free} (in no named function) refused with a message=${refused}`; }
  say(`  ${d6 ? 'PASS' : 'FAIL'} D6 ${d6txt}`);
  // D7 (G10) who calls the function under the cursor = the CF_Call rows that land on that very function; a pick opens the calling file; a function nobody provably calls is said, not invented
  const tf = hand("SELECT c.TargetFile, c.TargetFunction, c.TargetLine, f.EndLine, COUNT(*) n FROM CF_Call c JOIN CF_Module m ON m.Name = c.TargetFile JOIN CF_Function f ON f.CF_Module_ID = m.CF_Module_ID AND f.Name = c.TargetFunction AND f.Line = c.TargetLine WHERE c.Certainty = 'EXACT' AND f.EndLine > f.Line + 2 GROUP BY c.TargetFile, c.TargetFunction, c.TargetLine HAVING COUNT(DISTINCT c.File) >= 2 ORDER BY n DESC, c.TargetFile LIMIT 1")[0];
  let d7 = false, d7txt = 'no function called from two files: not judged';
  if (tf) { const c1 = await reg.commandFns['codeFacts.callersHere'](tf.TargetFile, tf.TargetLine, false), want = hand('SELECT File, Line, FunctionName, Callee, How, Certainty FROM CF_Call WHERE TargetFile=? AND TargetFunction=? AND TargetLine=? ORDER BY File, Line', [tf.TargetFile, tf.TargetFunction, tf.TargetLine]);
    const sameRows = JSON.stringify(c1.rows || []) === JSON.stringify(want);
    reg.pickAnswer = items => items[0]; const b7 = reg.opened.length; await reg.commandFns['codeFacts.callersHere'](tf.TargetFile, tf.TargetLine);
    const lp = reg.picks[reg.picks.length - 1], opened7 = reg.opened.length === b7 + 1 && /^who calls /.test(lp.o.title) && (o => String((o && (o.fsPath || o.path)) || o || ''))(reg.opened[reg.opened.length - 1]).split(path.sep).join('/').endsWith(want[0].File); reg.pickAnswer = null;
    const lone = hand("SELECT m.Name File, f.Line FROM CF_Function f JOIN CF_Module m ON m.CF_Module_ID = f.CF_Module_ID WHERE f.EndLine = f.Line AND NOT EXISTS (SELECT 1 FROM CF_Call c WHERE c.TargetFile = m.Name AND c.TargetLine = f.Line) AND NOT EXISTS (SELECT 1 FROM CF_Function g WHERE g.CF_Module_ID = f.CF_Module_ID AND g.CF_Function_ID <> f.CF_Function_ID AND g.Line <= f.Line AND g.EndLine >= f.Line AND g.Line = f.Line) ORDER BY m.Name, f.Line LIMIT 1")[0];
    const ni = reg.infos.length, c0 = lone ? await reg.commandFns['codeFacts.callersHere'](lone.File, lone.Line, false) : null, none7 = !!c0 && c0.ok && c0.rows.length === 0 && reg.infos.length === ni + 1;
    d7 = !!c1.ok && c1.fn.Name === tf.TargetFunction && sameRows && want.length === tf.n && opened7 && none7;
    d7txt = `who calls ${tf.TargetFunction} (${tf.TargetFile}:${tf.TargetLine}) = ${(c1.rows || []).length} rows, the same as hand SQL (${want.length})=${sameRows} · a pick opens the calling file=${opened7} · a function with no proven caller (${lone ? lone.File + ':' + lone.Line : '-'}) is said so, with no row=${none7}`; }
  say(`  ${d7 ? 'PASS' : 'FAIL'} D7 ${d7txt}`);
  const cmds = ['codeFacts.askSaved', 'codeFacts.whoTouchesTable', 'codeFacts.outlineHere', 'codeFacts.callersHere', 'codeFacts.dictBuild'], pkg = JSON.parse(fs.readFileSync(path.join(EXT, 'package.json'), 'utf8')).contributes.commands.map(c => c.command);
  const d4b = cmds.every(c => reg.commands.includes(c) && pkg.includes(c));
  say(`  ${d4b ? 'PASS' : 'FAIL'} D4 the five commands are registered and listed in package.json`);

  // D5 no dictionary: said, not thrown; a stale head is said in the hover
  process.env.CODE_FACTS_DICT = path.join(tmp, 'nowhere.db'); const none = await api.reloadDict(), nb = reg.warnings.length, r5 = await reg.commandFns['codeFacts.askSaved']('shared', [], false);
  const d5a = !none.ok && none.why === 'missing' && !r5.ok && reg.warnings.length === nb + 1 && /Build the Code Dictionary/.test(String(reg.warnings[reg.warnings.length - 1])) && (await hoverAt(docOf('x.js', 'db.exec("SELECT * FROM ' + t0 + '");\n'), 0, 24)).length === 0;
  const old = new SQL.Database(fs.readFileSync(dict)); old.run("INSERT OR REPLACE INTO CF_Meta VALUES ('head','0000000000000000000000000000000000000000')"); const stale = path.join(tmp, 'stale.db'); fs.writeFileSync(stale, Buffer.from(old.export())); old.close();
  process.env.CODE_FACTS_DICT = stale; const s2 = await api.reloadDict(), hs = (await hoverAt(docOf('x.js', 'db.exec("SELECT * FROM ' + t0 + '");\n'), 0, 24));
  const inGit = fs.existsSync(path.join(ROOT, '.git')), d5b = s2.ok && (inGit ? s2.stale && hs.length === 1 && /was built at 000000000/.test(hs[0]) : true);
  say(`  ${d5a && d5b ? 'PASS' : 'FAIL'} D5 no dictionary: the command warns how to build and no hover appears=${d5a} · a dictionary of another commit says so in the hover=${d5b}`);

  context.subscriptions.forEach(d => { try { d.dispose(); } catch (e) { /* stub */ } }); restore && restore(); db.close();
  const verdict = !rows.length ? 'INCONCLUSIVE' : (w.fail === 0 && d2 && d4 && d4b && d5a && d5b && d6 && d7) ? 'PASS' : 'FAIL';
  say(`§CODEFACTS_DICT tables=${rows.length} hover_same=${rows.filter(x => x.hovers === 1 && x.w === x.wantW && x.r === x.wantR).length}/${rows.length} refs=${rows.reduce((n, x) => n + x.refs, 0)} landed=${rows.reduce((n, x) => n + x.landed, 0)} not_sql=${d2 ? 'Y' : 'N'} commands=${d4 && d4b ? 'Y' : 'N'} outline_here=${d6 ? 'Y' : 'N'} callers_here=${d7 ? 'Y' : 'N'} missing_and_stale=${d5a && d5b ? 'Y' : 'N'} verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
