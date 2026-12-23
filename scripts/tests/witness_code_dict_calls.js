#!/usr/bin/env node
// WITNESS W-CODE-DICT-CALLS — where a call lands: CF_Call of the Code Dictionary (scripts/gen_code_dict.js, G10).
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G10 BUILD SPEC" (claims C1-C4). Issue: bim-ootb #4181.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_CALLS_W … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the dictionary says a function is called from a place that does not call it, or sends a call to the wrong function". A person who asks
//   "who calls this" before changing a function must get lines that really hold the call, each pointing at a line that really is that function; and a name that is only a
//   parameter, a local variable or a built-in must give no row at all.
// PROVES: scripts/gen_code_dict.js G10, devtools/code-facts/queries.json
// POPULATION: every resolved call row of THIS tree's three apps (N from the code).
// Independent sides: a plain read of the caller's source line and of the target's source line (no parser); CF_GlobalUse (the G8 rows, already witnessed) for the module calls;
//   hand SQL beside Query for the saved questions.
// RED CONTROLS: a planted tree whose rows are known one by one, including the calls that must give NO row; the target renamed in the planted source must remove its row. And the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract'), gen = require('../gen_code_dict.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const srcCache = new Map(), L = f => { if (!srcCache.has(f)) srcCache.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')); return srcCache.get(f); };
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), last = n => String(n).split('.').pop();
const near = (f, line, re, before, after) => { const a = L(f); for (let k = Math.max(0, line - 1 - (before || 0)); k < Math.min(a.length, line + (after || 0)); k++) if (re.test(a[k] || '')) return true; return false; };

(async () => {
  const res = await gen.buildAll({ root: ROOT }), st = res.callStats;
  if (res.parts) for (const p of res.parts) say(gen.callsLine(p));
  say(gen.callsLine(res));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cfcalls-')), 'code_facts.db'); await gen.writeDb(res, out);
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(out)), one = (q, p) => db.exec(q, p || [])[0].values[0][0];
  const all = (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };

  // C1 the caller's line holds the call · C2 the target's line holds the function's name (both a plain read of the file as it stands)
  const HOWS = ['same file', 'module', 'shared object', 'this', 'global function'];
  const rows = all('SELECT File, Line, FunctionName, Callee, How, Certainty, TargetFile, TargetFunction, TargetLine FROM CF_Call').map(r => {
    const nm = esc(last(r.Callee)), callRe = new RegExp('(?:^|[^A-Za-z0-9_$])' + nm + '\\s*(?:\\?\\.)?\\s*\\(|\\bnew\\s+(?:[\\w$.]+\\.)?' + nm + '(?![A-Za-z0-9_$])');
    const tn = esc(last(r.TargetFunction)), tRe = new RegExp('(?:^|[^A-Za-z0-9_$])' + tn + '(?![A-Za-z0-9_$])|[\'"]' + tn + '[\'"]');
    return { file: r.File, line: r.Line, callee: r.Callee, how: r.How, certainty: r.Certainty, tfile: r.TargetFile, tfn: r.TargetFunction, tline: r.TargetLine,
      caller: near(r.File, r.Line, callRe, 0, 3), target: near(r.TargetFile, r.TargetLine, tRe, 0, 1), named: last(r.Callee) === last(r.TargetFunction) }; });
  const cMiss = rows.filter(r => !r.caller), tMiss = rows.filter(r => !r.target), nMiss = rows.filter(r => !r.named);
  for (const m of cMiss.slice(0, 6)) say(`  caller-miss ${m.file}:${m.line} ${m.callee}`); for (const m of tMiss.slice(0, 6)) say(`  target-miss ${m.tfile}:${m.tline} ${m.tfn}`); for (const m of nMiss.slice(0, 6)) say(`  name-differs ${m.file}:${m.line} ${m.callee} -> ${m.tfn}`);
  const Row = { type: 'object', required: ['file', 'line', 'callee', 'how', 'certainty', 'tfile', 'tfn', 'tline', 'caller', 'target'], properties: { file: { type: 'string', pattern: '^(viewer|modeller|erp|common)/' }, line: { type: 'integer', minimum: 1 }, callee: { type: 'string', minLength: 1 }, how: { enum: HOWS }, certainty: { enum: ['EXACT', 'PROBABLE', 'AMBIGUOUS'] }, tfile: { type: 'string', pattern: '^(viewer|modeller|erp|common)/' }, tline: { type: 'integer', minimum: 1 } } };
  const w = Witness('CODE_DICT_CALLS')
    .population(() => rows).schema(Row)
    .invariant('C1 the caller\'s line holds the call (the callee\'s last name and an opening bracket)', rs => rs.every(r => r.caller))
    .invariant('C2 the target\'s line holds that function\'s name', rs => rs.every(r => r.target))
    .invariant('the call and its target bear the same last name', rs => rs.every(r => r.named))
    .invariant('this and global-function rows are never EXACT; a same-file row is never PROBABLE', rs => rs.every(r => (r.how === 'this' || r.how === 'global function') ? r.certainty !== 'EXACT' : r.how === 'same file' ? r.certainty === 'EXACT' : true))
    .invariant('every way of landing is present', rs => HOWS.every(h => rs.some(r => r.how === h)))
    .redControl(rs => { rs[0].caller = false; return rs; }).run(say);

  // C3 every module row stands on a CF_GlobalUse row of Mode C (same file, same line, same Name.member)
  const modRows = one("SELECT COUNT(*) FROM CF_Call WHERE How = 'module'"), modBacked = one("SELECT COUNT(*) FROM CF_Call c WHERE c.How = 'module' AND EXISTS (SELECT 1 FROM CF_GlobalUse g WHERE g.File = c.File AND g.Line = c.Line AND g.Mode = 'C' AND g.GlobalName || '.' || g.Member = c.Callee)");
  const c3 = modRows > 100 && modRows === modBacked; say(`  ${c3 ? 'PASS' : 'FAIL'} C3 module calls: ${modBacked}/${modRows} rows stand on a CF_GlobalUse call row of the same file, line and Name.member`);
  // the counts of the log line = the table
  const sums = one('SELECT COUNT(*) FROM CF_Call'), distinctCalls = one('SELECT COUNT(*) FROM (SELECT DISTINCT File, Line, FunctionName, FunctionLine, Callee, How FROM CF_Call)');
  const c3b = sums === st.rows && st.rows >= st.resolved && distinctCalls <= st.resolved; say(`  ${c3b ? 'PASS' : 'FAIL'} counts: the table has ${sums} rows = the generator's ${st.rows}, for ${st.resolved} resolved calls of ${st.calls} (${st.calls - st.resolved} not followed, by reason in the line above)`);

  // C4 asked the way a person asks
  const Query = require(path.join(ROOT, 'devtools', 'code-facts', 'query.js')).on(db), S = require(path.join(ROOT, 'devtools', 'code-facts', 'saved.js'));
  const ask = (name, args) => { const q = S.list().find(x => x.name === name); return q ? S.run(S.expand(q, args), Query) : []; };
  const pick = all("SELECT TargetFunction t, TargetFile f, COUNT(*) n FROM CF_Call WHERE Certainty = 'EXACT' GROUP BY TargetFunction HAVING COUNT(DISTINCT File) >= 2 AND COUNT(DISTINCT TargetFile) = 1 ORDER BY n DESC, t LIMIT 1")[0];
  const cal = pick ? ask('callers', [pick.t]) : [], hand = pick ? one('SELECT COUNT(*) FROM CF_Call WHERE TargetFunction = ?', [pick.t]) : -1;
  const from = all('SELECT File, FunctionName, COUNT(*) n FROM CF_Call GROUP BY File, FunctionName, FunctionLine HAVING COUNT(DISTINCT How) >= 2 ORDER BY n DESC, File LIMIT 1')[0];
  const co = from ? ask('calls-of', [from.File, from.FunctionName]) : [], handCo = from ? one('SELECT COUNT(*) FROM CF_Call WHERE File = ? AND FunctionName = ?', [from.File, from.FunctionName]) : -1;
  const ex = ['calls-of', 'callers'].map(n => { const q = S.list().find(x => x.name === n); if (!q) return 0; try { return S.run(S.expand(q, String(q.example).split(/\s+/).slice(1)), Query).length; } catch (e) { return -1; } });
  const c4 = !!pick && cal.length === hand && hand > 1 && !!from && co.length === handCo && handCo > 1 && ex.every(n => n > 0);
  say(`  ${c4 ? 'PASS' : 'FAIL'} C4 asked with Query: @callers ${pick ? pick.t : '-'} gives ${cal.length} rows (hand SQL ${hand}) · @calls-of ${from ? from.File + ' ' + from.FunctionName : '-'} gives ${co.length} (hand SQL ${handCo}) · the two saved questions' own examples return rows: [${ex.join(',')}]`);
  db.close();

  // planted tree: every row known, and the calls that must give NO row
  const plant = async (rename) => { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfcalls-plant-')); fs.mkdirSync(path.join(tmp, 'viewer'));
    fs.writeFileSync(path.join(tmp, 'viewer', 'zz_pub.js'), "var ZzMod = { go: function () { return 1; } };\nif (typeof module !== 'undefined') module.exports = ZzMod;\nif (typeof window !== 'undefined') window.ZzMod = ZzMod;\n");
    fs.writeFileSync(path.join(tmp, 'viewer', 'zz_top.js'), 'function zzGlobalFn() { return 2; }\n');
    fs.writeFileSync(path.join(tmp, 'viewer', 'zz_call.js'), [
      'function ' + (rename ? 'helperRenamed' : 'helper') + '() { return 3; }',          // 1
      'function outer(cb, helperArg) {',                                                 // 2
      '  helper();',                                                                     // 3  same file (gone when the target is renamed: red)
      '  cb();',                                                                         // 4  a parameter: no row
      '  helperArg();',                                                                  // 5  a parameter: no row
      '  ZzMod.go();',                                                                   // 6  module
      '  zzGlobalFn();',                                                                 // 7  global function, PROBABLE
      '  Math.abs(1);',                                                                  // 8  built-in: no row
      '  function shadow() { return 4; }',                                               // 9
      '  shadow();',                                                                     // 10 same file, the INNER shadow (line 9)
      '  var local = function () {}; var held = cb; held();',                            // 11 held: a variable: no row
      '}',                                                                               // 12
      'function shadow() { return 5; }',                                                 // 13 the top-level one, hidden inside outer
      'var Obj = { m: function () { return 6; }, run: function () { return this.m(); } };',   // 14 this.m -> m, PROBABLE
      ''].join('\n'));
    const pl = await gen.build({ root: tmp, app: 'viewer', refs: [] }); return pl.callRows.filter(r => r.file === 'viewer/zz_call.js').map(r => [r.line, r.fn, r.callee, r.how, r.certainty, r.tfile, r.tfn, r.tline]).sort((a, b) => a[0] - b[0]); };
  const EXPECT = [[3, 'outer', 'helper', 'same file', 'EXACT', 'viewer/zz_call.js', 'helper', 1], [6, 'outer', 'ZzMod.go', 'module', 'EXACT', 'viewer/zz_pub.js', 'go', 1],
    [7, 'outer', 'zzGlobalFn', 'global function', 'PROBABLE', 'viewer/zz_top.js', 'zzGlobalFn', 1], [10, 'outer', 'shadow', 'same file', 'EXACT', 'viewer/zz_call.js', 'shadow', 9], [14, 'run', 'this.m', 'this', 'PROBABLE', 'viewer/zz_call.js', 'm', 14]];
  const got = await plant(false), sameAs = (g, e) => g.length === e.length && g.every((x, i) => JSON.stringify(x) === JSON.stringify(e[i]));
  const checks = [
    ['the five calls the text proves give their five rows, exactly', sameAs(got, EXPECT)],
    ['a call of a PARAMETER (cb, helperArg) gives no row', !got.some(r => r[0] === 4 || r[0] === 5)],
    ['a built-in (Math.abs) and a variable that holds a function (held) give no row', !got.some(r => r[0] === 8 || r[0] === 11)],
    ['an inner function hides the top-level one of its name (shadow -> line 9, not 13)', got.some(r => r[0] === 10 && r[7] === 9) && !got.some(r => r[7] === 13)],
  ];
  let pOk = 0; for (const [label, ok] of checks) { say((ok ? '  PASS ' : '  FAIL ') + 'planted: ' + label); if (ok) pOk++; }
  if (!checks[0][1]) say('    got ' + JSON.stringify(got));
  const gotRed = await plant(true), redPlant = !gotRed.some(r => r[0] === 3) && gotRed.length === EXPECT.length - 1 ? 1 : 0;
  say(`  ${redPlant ? 'PASS' : 'FAIL'} red: with the target renamed, the call on line 3 has no row any more (${gotRed.length} rows left)`);
  const red = (w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + redPlant;

  const vacuous = !rows.length || (res.parts || [res]).some(p => !p.callStats.calls);
  const byHow = HOWS.map(h => h.replace(/ /g, '_') + '=' + rows.filter(r => r.how === h).length).join(' ');
  const verdict = vacuous ? 'INCONCLUSIVE' : (w.fail === 0 && c3 && c3b && c4 && pOk === checks.length && red === 2) ? 'PASS' : 'FAIL';
  say(`§CODE_DICT_CALLS_W apps=${res.apps.length} calls=${st.calls} resolved=${st.resolved} rows=${rows.length} (${byHow}) not_followed=${st.calls - st.resolved} caller_miss=${cMiss.length}/${rows.length} target_miss=${tMiss.length}/${rows.length} module_backed=${modBacked}/${modRows} planted=${pOk}/${checks.length} red=${red}/2 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
