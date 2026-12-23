#!/usr/bin/env node
// WITNESS W-CODE-IMPACT — `code-facts impact <file> <function>` (the where-used chain, JASAD A2) and `impact --changed` (the witnesses a change should run, A3).
// Spec: bim-compiler prompts/JASAD_ROADMAP.md A2 (I1-I4) and A3 (I5). Read the log after every run: exit code is not evidence.
// Verdict line: §CODE_IMPACT_W functions= rows= backed= dropped= summarised= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the impact of a change lists a place that does not depend on it, or misses one that does". A person who asks "what must I
//   re-check if I change this function" must get only rows the dictionary holds (each found again by hand SQL), every function that reads what it writes
//   (nothing dropped), and never a function that only reads a table ANOTHER function of the same file writes.
// PROVES: devtools/code-facts/impact.js A2 A3, devtools/code-facts/code-facts.js impact, devtools/vscode/code-facts/extension.js impactHere
// POPULATION: every 100th function of THIS tree that has a write row (a table it writes or a field it sets), N from the dictionary; planted trees for I3 / I5.
// Independent sides: hand SQL on the generated file (db.exec, written apart from impact.js); the terminal (a spawned `code-facts impact … --json`) for I4;
//   git itself (a temp repo) for I5.
// RED CONTROLS: a file-scoped reader (every table of the FILE, not of the function) lists h and is refused by the I3 judge; a change in no function gives
//   functions=0, not the last answer; a change after the dictionary was built is refused as stale; the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract'), gen = require('../gen_code_dict.js');
const ROOT = paths.ootb(), IM = require(path.join(ROOT, 'devtools', 'code-facts', 'impact.js')), QJ = require(path.join(ROOT, 'devtools', 'code-facts', 'query.js'));
const CLI = path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), lines = [], say = l => { lines.push(l); console.log(l); };
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cfimpact-'));
process.env.BIM_WITNESS_CACHE = process.env.BIM_WITNESS_CACHE || path.join(tmpRoot, 'nocache');   // the planted runs read no real verdict (the real-tree run below sets it back)

(async () => {
  const SQL = await require(paths.nodeModule('sql.js'))();
  const openDb = f => { const db = new SQL.Database(fs.readFileSync(f)); return { db, Q: QJ.on(db), one: (q, p) => db.exec(q, p || [])[0].values[0][0], all: (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; } }; };
  delete process.env.BIM_WITNESS_CACHE;
  const res = await gen.buildAll({ root: ROOT }), dictFile = path.join(tmpRoot, 'code_facts.db'); await gen.writeDb(res, dictFile);
  const D = openDb(dictFile), { Q, one, all } = D;

  // I1 population: every 100th function with a write row; each impact row is a row of the dictionary found again by hand SQL
  const fns = all("SELECT File, FunctionName, FunctionLine FROM CF_FunctionKind WHERE WritesTables > 0 OR SetsFields > 0 ORDER BY File, FunctionLine, FunctionName"), sample = fns.filter((_, i) => i % 100 === 0);
  // plus the writer of the most-read table, so the summary row (more than 40 reader functions) is judged too
  const most = all("SELECT w.File, w.FunctionName, w.FunctionLine FROM CF_TableAccess w WHERE w.Mode<>'R' AND w.FunctionName<>'(top level)' AND w.TableName = (SELECT TableName FROM CF_TableAccess WHERE Mode='R' AND TableName<>'(none)' GROUP BY TableName ORDER BY COUNT(DISTINCT File || FunctionName) DESC LIMIT 1) ORDER BY w.File, w.Line LIMIT 1")[0];
  if (most && !sample.some(f => f.File === most.File && f.FunctionName === most.FunctionName && f.FunctionLine === most.FunctionLine)) sample.push(most);
  const backedBy = (r, f) => {
    switch (r.Kind) {
      case 'function': return one('SELECT COUNT(*) FROM CF_Function fn JOIN CF_Module m ON m.CF_Module_ID = fn.CF_Module_ID WHERE m.Name=? AND fn.Name=? AND fn.Line=?', [r.File, r.Name, r.Line]) > 0;
      case 'writes table': return one("SELECT COUNT(*) FROM CF_TableAccess WHERE File=? AND Line=? AND TableName=? AND Mode<>'R' AND FunctionName=? AND FunctionLine=?", [r.File, r.Line, r.Name, f.FunctionName, f.FunctionLine]) > 0;
      case 'sets field': return one("SELECT COUNT(*) FROM CF_FieldAccess WHERE File=? AND Line=? AND FieldName=? AND Mode='W' AND FunctionName=? AND FunctionLine=?", [r.File, r.Line, r.Name, f.FunctionName, f.FunctionLine]) > 0;
      case 'reads that table': return r.Summary ? one("SELECT COUNT(*) FROM CF_TableAccess WHERE TableName=? AND Mode='R' AND NOT (File=? AND FunctionName=? AND FunctionLine=?)", [r.Name, f.File, f.FunctionName, f.FunctionLine]) === r.Summary.places
        : one("SELECT COUNT(*) FROM CF_TableAccess WHERE File=? AND Line=? AND TableName=? AND Mode='R' AND FunctionName=?", [r.File, r.Line, r.Name, r.Function]) > 0;
      case 'reads that field': return r.Summary ? one("SELECT COUNT(*) FROM CF_FieldAccess WHERE FieldName=? AND Mode='R' AND NOT (File=? AND FunctionName=? AND FunctionLine=?)", [r.Name, f.File, f.FunctionName, f.FunctionLine]) === r.Summary.places
        : one("SELECT COUNT(*) FROM CF_FieldAccess WHERE File=? AND Line=? AND FieldName=? AND Mode='R' AND FunctionName=?", [r.File, r.Line, r.Name, r.Function]) > 0;
      case 'called by': return one('SELECT COUNT(*) FROM CF_Call WHERE File=? AND Line=? AND FunctionName=? AND Callee=? AND TargetFile=? AND TargetFunction=? AND TargetLine=?', [r.File, r.Line, r.Function, r.Name, f.File, f.FunctionName, f.FunctionLine]) > 0;
      case 'proved by': return one('SELECT COUNT(*) FROM CF_WitnessProof WHERE WitnessFile=? AND File=? AND Strength=?', [r.Name, r.File, r.Certainty]) > 0;
      case 'reaches users as': return one("SELECT COUNT(*) FROM CF_Module WHERE Name=? AND ((IsInManifest='Y' AND (LoadMode=? OR (LoadMode='' AND ?='in modules.json, no load mode'))) OR (IsInManifest='N' AND ?='not in modules.json'))", [r.File, r.Name, r.Name, r.Name]) > 0 || (r.Name === 'not an app file' && one('SELECT COUNT(*) FROM CF_Module WHERE Name=?', [r.File]) === 0);
      default: return false;
    }
  };
  // I2 the hand-SQL count of every OTHER function's reading place of what f writes (written apart from impact.js; a run-time table name is not followed)
  const handReaders = f => { const p = [f.File, f.FunctionName, f.FunctionLine, f.File, f.FunctionName, f.FunctionLine];
    const t = all("SELECT DISTINCT r.File, r.FunctionName, r.Line FROM CF_TableAccess r WHERE r.Mode='R' AND r.TableName IN (SELECT w.TableName FROM CF_TableAccess w WHERE w.File=? AND w.FunctionName=? AND w.FunctionLine=? AND w.Mode<>'R' AND w.TableName<>'(none)' AND instr(w.TableName, '${}') = 0) AND NOT (r.File=? AND r.FunctionName=? AND r.FunctionLine=?)", p);
    const fl = all("SELECT DISTINCT r.File, r.FunctionName, r.Line FROM CF_FieldAccess r WHERE r.Mode='R' AND r.FieldName IN (SELECT w.FieldName FROM CF_FieldAccess w WHERE w.File=? AND w.FunctionName=? AND w.FunctionLine=? AND w.Mode='W') AND NOT (r.File=? AND r.FunctionName=? AND r.FunctionLine=?)", p);
    return { sites: one("SELECT COUNT(*) FROM CF_TableAccess r WHERE r.Mode='R' AND r.TableName IN (SELECT w.TableName FROM CF_TableAccess w WHERE w.File=? AND w.FunctionName=? AND w.FunctionLine=? AND w.Mode<>'R' AND w.TableName<>'(none)' AND instr(w.TableName, '${}') = 0) AND NOT (r.File=? AND r.FunctionName=? AND r.FunctionLine=?)", p)
      + one("SELECT COUNT(*) FROM CF_FieldAccess r WHERE r.Mode='R' AND r.FieldName IN (SELECT w.FieldName FROM CF_FieldAccess w WHERE w.File=? AND w.FunctionName=? AND w.FunctionLine=? AND w.Mode='W') AND NOT (r.File=? AND r.FunctionName=? AND r.FunctionLine=?)", p),
      functions: new Set(t.concat(fl).map(r => r.File + '|' + r.FunctionName)).size,
      callers: one('SELECT COUNT(*) FROM CF_Call WHERE TargetFile=? AND TargetFunction=? AND TargetLine=?', [f.File, f.FunctionName, f.FunctionLine]) }; };
  let rowsN = 0, backed = 0, dropped = 0, summarised = 0, i4pick = null; const unbacked = [], drops = [];
  const pop = sample.map(f => {
    const r = IM.impact(Q, { file: f.File, fn: f.FunctionName, line: f.FunctionLine }), ra = IM.impact(Q, { file: f.File, fn: f.FunctionName, line: f.FunctionLine, all: true });
    if (!r.ok || !ra.ok) return { file: f.File, fn: f.FunctionName, ok: false, rows: 0, backed: 0, droppedN: 1 };
    let b = 0; for (const x of r.rows) { if (backedBy(x, f)) b++; else unbacked.push(f.File + ' ' + f.FunctionName + ': ' + x.Kind + ' ' + x.Name + ' ' + x.File + ':' + x.Line); }
    rowsN += r.rows.length; backed += b; summarised += r.stats.summarised;
    const h = handReaders(f), reads = ra.rows.filter(x => /^reads that/.test(x.Kind)), calls = ra.rows.filter(x => x.Kind === 'called by');
    const got = { sites: reads.length, functions: new Set(reads.map(x => x.File + '|' + x.Function)).size, callers: calls.length };
    const d = Math.abs(h.sites - got.sites) + Math.abs(h.functions - got.functions) + Math.abs(h.callers - got.callers); dropped += d;
    if (d) drops.push(`${f.File} ${f.FunctionName}: hand sites=${h.sites} functions=${h.functions} callers=${h.callers}, impact ${got.sites}/${got.functions}/${got.callers}`);
    // the summary rows add up: listed + summarised = all (the default answer drops nothing silently)
    const sumPlaces = r.rows.filter(x => x.Summary).reduce((n, x) => n + x.Summary.places, 0) + r.rows.filter(x => /^reads that/.test(x.Kind) && !x.Summary).length;
    if (!i4pick && got.sites > 0 && got.sites < 200) i4pick = f;
    return { file: f.File, fn: f.FunctionName, ok: true, rows: r.rows.length, backed: b, droppedN: d, sumOk: sumPlaces === got.sites, level0: r.rows[0].Kind === 'function', ordered: r.rows.every((x, k) => k === 0 || r.rows[k - 1].Level <= x.Level) };
  });
  for (const u of unbacked.slice(0, 6)) say('  unbacked ' + u); for (const d of drops.slice(0, 6)) say('  dropped ' + d);
  const Row = { type: 'object', required: ['file', 'fn', 'ok', 'rows', 'backed'], properties: { file: { type: 'string', pattern: '^(viewer|modeller|erp|common)/' }, rows: { type: 'integer', minimum: 1 } } };
  const w = Witness('CODE_IMPACT')
    .population(() => pop).schema(Row)
    .invariant('every sampled function answers', rs => rs.every(r => r.ok))
    .invariant('I1 every impact row is a row of the dictionary, found again by hand SQL', rs => rs.every(r => r.backed === r.rows))
    .invariant('I2 nothing dropped: reading places, reader functions and callers = the hand-SQL counts (--all)', rs => rs.every(r => r.droppedN === 0))
    .invariant('a summary row adds up: listed places + summarised places = every reading place', rs => rs.every(r => r.sumOk))
    .invariant('the rows start at the function (level 0) and go up level by level', rs => rs.every(r => r.level0 && r.ordered))
    .redControl(rs => { rs[0].backed = rs[0].rows - 1; return rs; }).run(say);

  // I4 the add-on posts the same rows as the terminal (the shared vscode stub; a spawned terminal)
  let i4 = false, i4n = 0;
  if (i4pick) {
    process.env.CODE_FACTS_DICT = dictFile;
    const { reg } = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(ROOT);
    const EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts'), ext = require(path.join(EXT, 'extension.js'));
    const api = ext.activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmpRoot, 'store') } }); await api.whenDict();
    const a = await reg.commandFns['codeFacts.impactHere'](i4pick.File, i4pick.FunctionLine, false);
    const t = cp.spawnSync(process.execPath, [CLI, 'impact', i4pick.File, i4pick.FunctionName, '--line', String(i4pick.FunctionLine), '--json'], { encoding: 'utf8', env: Object.assign({}, process.env, { CODE_FACTS_DICT: dictFile }), maxBuffer: 64 << 20 });
    let tj = null; try { tj = JSON.parse(t.stdout); } catch (e) { say('  terminal said: ' + String(t.stderr || t.stdout).slice(0, 200)); }
    i4n = a && a.rows ? a.rows.length : 0; i4 = !!(a && a.ok && tj && JSON.stringify(a.rows) === JSON.stringify(tj) && i4n > 1 && reg.commands.includes('codeFacts.impactHere'));
    const pkg = JSON.parse(fs.readFileSync(path.join(EXT, 'package.json'), 'utf8')).contributes.commands.some(c => c.command === 'codeFacts.impactHere');
    i4 = i4 && pkg;
    say(`  ${i4 ? 'PASS' : 'FAIL'} I4 the add-on command (codeFacts.impactHere, in package.json=${pkg}) posts the same ${i4n} rows as the terminal's \`impact ${i4pick.File} ${i4pick.FunctionName} --json\` (${tj ? tj.length : '-'} rows)`);
  } else say('  FAIL I4 no sampled function with a reader to compare');
  D.db.close();

  // I3 planted tree: f writes zz_t, g reads zz_t, h reads zz_other (which ANOTHER function of f's file writes), a witness PROVES b.js
  process.env.BIM_WITNESS_CACHE = path.join(tmpRoot, 'nocache');
  const plantFiles = {
    'viewer/a.js': 'function f(db) {\n  db.run("INSERT INTO zz_t (x) VALUES (1)");\n}\nfunction k(db) {\n  db.run("INSERT INTO zz_other (y) VALUES (2)");\n}\n',
    'viewer/b.js': 'function g(db) {\n  return db.exec("SELECT x FROM zz_t");\n}\n',
    'viewer/c.js': 'function h(db) {\n  return db.exec("SELECT y FROM zz_other");\n}\n',
    'viewer/tests/witness_b.js': "// WITNESS planted\n// PROVES: viewer/b.js\n'use strict';\n",
  };
  const plant = dir => { for (const [f, t] of Object.entries(plantFiles)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); } };
  const pdir = path.join(tmpRoot, 'plant'); plant(pdir);
  const pdb = path.join(tmpRoot, 'plant.db'); await gen.writeDb(await gen.buildAll({ root: pdir, apps: ['viewer'], refs: [] }), pdb);
  const P = openDb(pdb), pr = IM.impact(P.Q, { file: 'viewer/a.js', fn: 'f' });
  const judge = rows => rows.some(x => x.Kind === 'reads that table' && x.Function === 'g' && x.File === 'viewer/b.js') && rows.some(x => x.Kind === 'proved by' && /witness_b\.js$/.test(x.Name) && x.Certainty === 'PROVES') && !rows.some(x => x.Function === 'h');
  const i3 = pr.ok && judge(pr.rows);
  say(`  ${i3 ? 'PASS' : 'FAIL'} I3 planted: impact(a.js, f) holds g (reads zz_t) and witness_b.js (PROVES), and NOT h: ${pr.ok ? pr.rows.map(x => x.Level + ':' + x.Kind + ':' + (x.Function || x.Name)).join(' | ') : pr.why}`);
  // red: a reader that follows every table of the FILE lists h, and the judge refuses it
  const fileNames = P.all("SELECT DISTINCT TableName FROM CF_TableAccess WHERE File='viewer/a.js' AND Mode<>'R'").map(x => ({ what: 'table', name: x.TableName }));
  const fnF = IM.functionsNamed(P.Q, 'viewer/a.js', 'f')[0], wrong = [pr.rows[0]].concat(IM.levelTwo(P.Q, 'viewer/a.js', fnF, fileNames, true).rows, pr.rows.filter(x => x.Kind === 'proved by'));
  const redFile = !judge(wrong) && wrong.some(x => x.Function === 'h') ? 1 : 0;
  say(`  ${redFile ? 'PASS' : 'FAIL'} red: the file-scoped reader lists ${wrong.filter(x => /^reads/.test(x.Kind)).map(x => x.Function).join(', ')} and the judge refuses it`);
  P.db.close();

  // I5 (A3) a temp git repo: a changed line inside f lists I3's witness; a changed line in no function lists nothing; a change after the build is refused as stale
  const g = path.join(tmpRoot, 'git'); plant(g);
  const git = (...a) => cp.execFileSync('git', ['-C', g, '-c', 'user.name=witness', '-c', 'user.email=witness@localhost', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'planted');
  const gdb = path.join(tmpRoot, 'git.db'), rebuild = async () => gen.writeDb(await gen.buildAll({ root: g, apps: ['viewer'], refs: [] }), gdb);
  const changed = () => { const r = cp.spawnSync(process.execPath, [CLI, 'impact', '--changed', '--base', 'HEAD', '--json', '--root', g], { encoding: 'utf8', env: Object.assign({}, process.env, { CODE_FACTS_DICT: gdb }) }); let j = null; try { j = JSON.parse(r.stdout); } catch (e) { /* not JSON */ } return { j, status: r.status, err: String(r.stderr || '') }; };
  const a0 = plantFiles['viewer/a.js'];
  fs.writeFileSync(path.join(g, 'viewer', 'a.js'), a0.replace('VALUES (1)', 'VALUES (3)')); await rebuild();
  const c1 = changed(), c1ok = !!c1.j && c1.j.stats.functions === 1 && c1.j.functions[0].Name === 'f' && c1.j.rows.length === 1 && /witness_b\.js$/.test(c1.j.rows[0].Witness) && c1.j.rows[0].Strength === 'PROVES' && c1.j.rows[0].LastVerdict === 'no run recorded';
  say(`  ${c1ok ? 'PASS' : 'FAIL'} I5 a line changed inside f: functions=${c1.j ? c1.j.stats.functions : '-'} witnesses=${c1.j ? c1.j.rows.map(r => r.Witness + ' ' + r.Strength + ' ' + r.LastVerdict).join(', ') : c1.err.slice(0, 160)}`);
  await new Promise(r => setTimeout(r, 30));
  fs.writeFileSync(path.join(g, 'viewer', 'a.js'), a0 + 'var zzTop = 1;\n');
  const st = changed(), stale = st.status === 1 && /stale, run dict/.test(st.err);
  say(`  ${stale ? 'PASS' : 'FAIL'} red: a change made after the dictionary was built is refused: exit ${st.status} "${st.err.trim().slice(0, 140)}"`);
  await rebuild();
  const c2 = changed(), c2ok = !!c2.j && c2.j.stats.functions === 0 && c2.j.rows.length === 0;
  const txt = cp.spawnSync(process.execPath, [CLI, 'impact', '--changed', '--base', 'HEAD', '--root', g], { encoding: 'utf8', env: Object.assign({}, process.env, { CODE_FACTS_DICT: gdb }) }).stdout || '';
  const said = /No named function/.test(txt) && /§IMPACT_CHANGED functions=0 witnesses=0 .*verdict=LISTED/.test(txt);
  say(`  ${c2ok && said ? 'PASS' : 'FAIL'} red: a line changed in no function gives functions=0 and no witness (not the last answer), said as such: ${(txt.split('\n').find(l => /^§IMPACT_CHANGED/.test(l)) || '-')}`);
  const i5 = c1ok && c2ok && said;

  const planted = (i3 ? 1 : 0) + (i5 ? 1 : 0) + (i4 ? 1 : 0), red = (w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + redFile + (stale ? 1 : 0) + (c2ok && said ? 1 : 0);
  const vacuous = !sample.length;
  const verdict = vacuous ? 'INCONCLUSIVE' : (w.fail === 0 && planted === 3 && red === 4 && summarised > 0) ? 'PASS' : 'FAIL';
  say(`§CODE_IMPACT_W functions=${sample.length}/${fns.length} rows=${rowsN} backed=${backed}/${rowsN} dropped=${dropped} summarised=${summarised} planted=${planted}/3 red=${red}/4 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
