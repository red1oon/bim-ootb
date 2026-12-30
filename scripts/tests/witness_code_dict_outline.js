#!/usr/bin/env node
// WITNESS W-CODE-DICT-OUTLINE — the function outline of the Code Dictionary: a function's steps in order, as CF_Step rows (scripts/gen_code_dict.js, G9).
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G9 BUILD SPEC" (claims O1-O5). Issue: bim-ootb #4175.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_OUTLINE_W … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the outline shows steps the function does not have, in an order it does not run them, or loses what a step touches". A person who
//   reads a function through its outline (instead of asking an AI) must get the real statements, in source order, with every table / field / tag / module touch on a step.
// PROVES: scripts/gen_code_dict.js G9, devtools/code-facts/queries.json
// POPULATION: every step of every named function of THIS tree's three apps (N from the code).
// Independent sides: a plain read of the source lines of each step (white space collapsed, no parser); CF_Touch (the G8 rows) joined to CF_Step in SQL, apart from the
//   generator's own placement; the database re-opened and asked with Query.
// RED CONTROLS: a planted function whose outline is known row for row; the same function with two statements swapped must NOT give those rows. And the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract'), gen = require('../gen_code_dict.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const srcCache = new Map(), L = f => { if (!srcCache.has(f)) srcCache.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')); return srcCache.get(f); };
const flat = t => t.replace(/\s+/g, ' ');

(async () => {
  const res = await gen.buildAll({ root: ROOT }), st = res.outlineStats;
  if (res.parts) for (const p of res.parts) say(gen.outlineLine(p));
  say(gen.outlineLine(res));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cfoutline-')), 'code_facts.db'); await gen.writeDb(res, out);
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(out)), one = (q, p) => db.exec(q, p || [])[0].values[0][0];
  const all = q => { const r = db.exec(q)[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };

  // O1 a plain read: the step's text (as the person sees it in the Step column) stands in the file within the step's own lines
  const rows = all('SELECT File, FunctionName, FunctionLine, Seq, Depth, Line, EndLine, Kind, Step FROM CF_Step ORDER BY File, FunctionLine, FunctionName, Seq').map(r => {
    let text = r.Step.slice(2 * r.Depth); if (r.Kind === 'else if') text = text.replace(/^else /, ''); text = text.replace(/…$/, '');
    const from = (r.Kind === 'else' || r.Kind === 'finally') ? Math.max(1, r.Line - 2) : r.Line, hay = flat(L(r.File).slice(from - 1, r.EndLine).join('\n'));
    return { file: r.File, fn: r.FunctionName, fnLine: r.FunctionLine, seq: r.Seq, depth: r.Depth, line: r.Line, end: r.EndLine, kind: r.Kind, marks: r.Step.slice(0, 2 * r.Depth) === '· '.repeat(r.Depth), ok: text.length > 0 && hay.indexOf(text) >= 0 }; });
  const miss = rows.filter(r => !r.ok || !r.marks); for (const m of miss.slice(0, 8)) say(`  text-miss ${m.file}:${m.line} ${m.fn} #${m.seq} ${m.kind}`);
  // O3 order inside each function
  let orderBad = 0, fnCount = 0; const badEx = [];
  let dupKey = 0;   // two functions of one name on ONE source line (`a.onclick = function …; b.onclick = function …`) share File + FunctionName + FunctionLine: counted, their rows are judged as two functions
  for (let i = 0; i < rows.length; i++) { const r = rows[i], p = rows[i - 1]; let same = p && p.file === r.file && p.fn === r.fn && p.fnLine === r.fnLine;
    if (same && r.seq === 1) { dupKey++; same = false; }
    if (!same) fnCount++;
    const bad = same ? (r.seq !== p.seq + 1 || r.line < p.line || r.depth > p.depth + 1) : (r.seq !== 1 || r.depth !== 0) || r.end < r.line || r.line < r.fnLine;
    if (bad) { orderBad++; if (badEx.length < 5) badEx.push(`${r.file}:${r.line} ${r.fn} #${r.seq}`); } }
  const KINDS = ['if', 'else if', 'else', 'loop', 'switch', 'case', 'try', 'catch', 'finally', 'return', 'throw', 'call', 'set', 'callback', 'defines'];
  const Row = { type: 'object', required: ['file', 'fn', 'seq', 'depth', 'line', 'end', 'kind', 'ok'], properties: { file: { type: 'string', pattern: '^(viewer|modeller|erp|common)/' }, fn: { type: 'string', minLength: 1 }, seq: { type: 'integer', minimum: 1 }, depth: { type: 'integer', minimum: 0 }, line: { type: 'integer', minimum: 1 }, kind: { enum: KINDS } } };
  const w = Witness('CODE_DICT_OUTLINE')
    .population(() => rows).schema(Row)
    .invariant('O1 every step\'s text stands in the file within the step\'s own lines, and its depth marks match', rs => rs.every(r => r.ok && r.marks))
    .invariant('every kind of step is present', rs => KINDS.every(k => rs.some(r => r.kind === k)))
    .redControl(rs => { rs[0].ok = false; return rs; }).run(say);
  say(`  ${orderBad === 0 ? 'PASS' : 'FAIL'} O3 order: in ${fnCount} functions Seq runs 1..n, Line never goes back, Depth rises by at most 1 (${dupKey} more share a name and a line with another function) (bad=${orderBad}${badEx.length ? ' · ' + badEx.join(' | ') : ''})`);

  // O2 every touch of a named function is on a step (asked in SQL from the G8 rows, apart from the generator's placement)
  const label = "CASE t.What WHEN 'tag' THEN 'P ' || t.Name WHEN 'module' THEN t.Mode || ' ' || t.Name ELSE t.Mode || ' ' || t.What || ' ' || t.Name END";
  const touches = one("SELECT COUNT(*) FROM CF_Touch WHERE FunctionName <> '(top level)'");
  const off = all(`SELECT t.File, t.Line, t.FunctionName, t.FunctionLine, t.What, t.Name FROM CF_Touch t WHERE t.FunctionName <> '(top level)' AND NOT EXISTS (SELECT 1 FROM CF_Step s WHERE s.File = t.File AND s.FunctionName = t.FunctionName AND s.FunctionLine = t.FunctionLine AND s.Line <= t.Line AND t.Line <= s.EndLine AND instr('; ' || s.Touches || '; ', '; ' || ${label} || '; ') > 0)`);
  const ownLine = off.filter(t => t.What === 'field' && t.Line === t.FunctionLine), lost = off.filter(t => !(t.What === 'field' && t.Line === t.FunctionLine));
  for (const t of lost.slice(0, 8)) say(`  touch on no step: ${t.File}:${t.Line} ${t.FunctionName} ${t.What} ${t.Name}`);
  const o2 = touches > 1000 && lost.length === 0 && ownLine.length === st.own_line && (res.unplaced || []).length === 0;
  say(`  ${o2 ? 'PASS' : 'FAIL'} O2 touches: ${touches - off.length}/${touches} touch rows of named functions are on a step of their function · ${ownLine.length} more are a field site on the function's own first line (\`A.f = function …\`: the definition, the generator counts ${st.own_line}) · on no step: ${lost.length}`);

  // O4 the functions no touch row reaches (the owner's "14,600 not included") that now have an outline
  const untouched = one("SELECT COUNT(*) FROM (SELECT DISTINCT File, FunctionName, FunctionLine FROM CF_Step EXCEPT SELECT DISTINCT File, FunctionName, FunctionLine FROM CF_Touch)");
  const outlined = one('SELECT COUNT(*) FROM (SELECT DISTINCT File, FunctionName, FunctionLine FROM CF_Step)'), noTouchAll = res.functions.length - one("SELECT COUNT(*) FROM (SELECT DISTINCT File, FunctionName, FunctionLine FROM CF_Touch WHERE FunctionName <> '(top level)')");
  say(`  INFO O4 of ${res.functions.length} named functions ${outlined} have an outline (${st.empty} have no step: arithmetic only, or an empty body) · ${untouched} of the about ${noTouchAll} functions with no touch row now have an outline`);
  const o4 = outlined > 0 && outlined + st.empty >= res.functions.length - 50;   // two functions of one name on one line share a key: a handful

  // O5 asked the way a person asks: the saved questions return the rows
  const Query = require(path.join(ROOT, 'devtools', 'code-facts', 'query.js')).on(db), S = require(path.join(ROOT, 'devtools', 'code-facts', 'saved.js'));
  const pick = all("SELECT File, FunctionName, COUNT(*) AS n FROM CF_Step WHERE Touches LIKE 'W table %' GROUP BY File, FunctionName, FunctionLine HAVING COUNT(DISTINCT FunctionLine) = 1 ORDER BY File LIMIT 1")[0];
  const ask = (name, args) => { const q = S.list().find(x => x.name === name); return q ? S.run(S.expand(q, args), Query) : []; };
  const ol = pick ? ask('outline', [pick.File, pick.FunctionName]) : [], inDb = pick ? one('SELECT COUNT(*) FROM CF_Step WHERE File = ? AND FunctionName = ?', [pick.File, pick.FunctionName]) : -1;
  const ex = ['outline', 'steps-of-kind'].map(n => { const q = S.list().find(x => x.name === n); if (!q) return 0; try { return S.run(S.expand(q, String(q.example).split(/\s+/).slice(1)), Query).length; } catch (e) { return -1; } });
  const o5 = !!pick && ol.length === inDb && ol.length > 0 && ol.some(r => /^W table /.test(r.Touches || '')) && ex.every(n => n > 0);
  say(`  ${o5 ? 'PASS' : 'FAIL'} O5 asked with Query: @outline ${pick ? pick.File + ' ' + pick.FunctionName : '-'} gives ${ol.length} rows (the table has ${inDb}), a table write among them · the two saved questions' own examples return rows: [${ex.join(',')}]`);
  db.close();

  // planted tree: one function, its outline known row for row; then two statements swapped (red)
  const SRC = ['function plantZz(db, items) {',
    '  if (!items) return 0;',
    "  else if (items.length > 9) { console.log('§ZZ_OUTLINE_BIG n=' + items.length); }",
    '  else { var n = 0; }',
    '  for (var i = 0; i < items.length; i++) {',
    "    try { db.run('UPDATE zz_table SET a = 1 WHERE id = ?', [items[i]]); }",
    '    catch (e) { throw e; }',
    '  }',
    '  items.forEach(function (it) { helper(it); });',
    '  function inner() { return 1; }',
    '  var k = 5;',
    '  return inner();',
    '}', ''];
  const EXPECT = [
    ['if', 0, 2, 'if (!items)', '', ''], ['return', 1, 2, 'return 0;', '', ''],
    ['else if', 0, 3, 'if (items.length > 9)', '', ''], ['call', 1, 3, "console.log('§ZZ_OUTLINE_BIG n=' + items.length);", 'console.log', 'P §ZZ_OUTLINE_BIG'],
    ['else', 0, 4, 'else', '', ''],
    ['loop', 0, 5, 'for (var i = 0; i < items.length; i++)', '', ''], ['try', 1, 6, 'try', '', ''],
    ['call', 2, 6, "db.run('UPDATE zz_table SET a = 1 WHERE id = ?', [items[i]]);", 'db.run', 'W table zz_table'],
    ['catch', 1, 7, 'catch (e)', '', ''], ['throw', 2, 7, 'throw e;', '', ''],
    ['call', 0, 9, 'items.forEach(function (it)', 'items.forEach', ''], ['callback', 1, 9, 'function (it)', '', ''], ['call', 2, 9, 'helper(it);', 'helper', ''],
    ['defines', 0, 10, 'function inner()', '', ''], ['return', 0, 12, 'return inner();', 'inner', '']];
  const plant = async src => { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfoutline-plant-')); fs.mkdirSync(path.join(tmp, 'viewer')); fs.writeFileSync(path.join(tmp, 'viewer', 'zz_o.js'), src.join('\n'));
    const pl = await gen.build({ root: tmp, app: 'viewer', refs: [] }); return pl.steps.filter(s => s.fn === 'plantZz').map(s => [s.kind, s.depth, s.line, s.text, s.calls, s.touches]); };
  const same = got => got.length === EXPECT.length && got.every((g, i) => JSON.stringify(g) === JSON.stringify(EXPECT[i]));
  const got = await plant(SRC), pOk = same(got) ? 1 : 0;
  say(`  ${pOk ? 'PASS' : 'FAIL'} planted: the known function gives its ${EXPECT.length} expected rows, row for row (got ${got.length})`);
  if (!pOk) got.forEach((g, i) => { if (JSON.stringify(g) !== JSON.stringify(EXPECT[i])) say('    row ' + (i + 1) + ' got ' + JSON.stringify(g) + ' expected ' + JSON.stringify(EXPECT[i] || null)); });
  const swapped = SRC.slice(); [swapped[8], swapped[11]] = [swapped[11], swapped[8]];   // the forEach line and the last return change places
  const gotRed = await plant(swapped), redPlant = !same(gotRed) && gotRed.length > 0 ? 1 : 0;
  say(`  ${redPlant ? 'PASS' : 'FAIL'} red: with two statements swapped the rows are no longer the expected ones (${gotRed.length} rows; the order is seen)`);
  const red = (w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + redPlant;

  const vacuous = !rows.length || (res.parts || [res]).some(p => !p.outlineStats.functions);
  const verdict = vacuous ? 'INCONCLUSIVE' : (w.fail === 0 && orderBad === 0 && o2 && o4 && o5 && pOk === 1 && red === 2) ? 'PASS' : 'FAIL';
  say(`§CODE_DICT_OUTLINE_W apps=${res.apps.length} functions=${st.functions} outlined=${outlined} empty=${st.empty} steps=${rows.length} text_miss=${miss.length}/${rows.length} touches_placed=${touches - off.length}/${touches} own_line=${ownLine.length} on_no_step=${lost.length} order_bad=${orderBad} same_name_same_line=${dupKey} untouched_outlined=${untouched} planted=${pOk}/1 red=${red}/2 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
