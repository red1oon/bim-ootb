#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-JUDGED-BY-CHANGE (bim-compiler prompts/JASAD_ROADMAP.md §SOC S2). Read the log after every run: exit code is not evidence.
// Verdict line: §JUDGED_BY_CHANGE places= narrowed= unsaid= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "four changed comments ask for eight proving witnesses" (2026-12-31): `impact --changed` judged the lines, not what changed, and named the function
//   around the whole file beside the one that was edited. Now a change of comments and blank lines asks for nothing and is named; an edit in an inner function asks for that function's
//   witnesses; and a witness only the wrapper leads to is named, never dropped unsaid.
// PROVES: devtools/code-facts/impact.js S2 commentsOnly innermost leftOut, devtools/code-facts/code-facts.js impact --changed and --gate say what was left out
// POPULATION: the middle line of every 10th named function that stands inside another one, in common/ of THIS tree (N from a dictionary built here). INDEPENDENT SIDE: the rule as it was
//   (every named function that holds the line) is asked here function by function; planted changes in a temp repository with the answers typed here.
// RED CONTROLS: a one-word code change inside a diff of comments must still be judged; so must a changed PROVES: line; a line break that changes the meaning; the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), { Witness } = require(path.join(ROOT, 'witness_kit', 'contract')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const IM = require('../impact.js'), Query = require('../query.js'), CLI = path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_judged_'));
process.env.BIM_WITNESS_CACHE = path.join(tmp, 'nocache');
let planted = 0, red = 0; const need = { p: 0, r: 0 };
const say = l => console.log(l), P = (n, c, d) => { need.p++; if (c) planted++; say('  ' + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + d); }, R = (n, c, d) => { need.r++; if (c) red++; say('  ' + (c ? 'PASS' : 'FAIL') + ' red: ' + n + ' | ' + d); };
(async () => {
  const SQL = await require(paths.nodeModule('sql.js'))(), open = f => { const db = new SQL.Database(fs.readFileSync(f)); return { db, Q: Query.on(db) }; };

  // ── the real tree: nothing the old rule asked for disappears unsaid ──
  const realDb = path.join(tmp, 'common.db'); await gen.writeDb(await gen.buildAll({ root: ROOT, apps: ['common'], refs: [] }), realDb);
  const D = open(realDb), fns = D.db.exec('SELECT m.Name, f.Name, f.Line, f.EndLine FROM CF_Function f JOIN CF_Module m ON m.CF_Module_ID = f.CF_Module_ID ORDER BY m.Name, f.Line')[0].values.map(v => ({ File: v[0], Name: v[1], Line: v[2], EndLine: v[3] }));
  const byFile = new Map(); fns.forEach(f => (byFile.get(f.File) || byFile.set(f.File, []).get(f.File)).push(f));
  const holds = (f, l) => f.Line <= l && l <= f.EndLine, inner = fns.filter(f => f.EndLine - f.Line > 1 && byFile.get(f.File).some(g => g !== f && g.Line < f.Line && f.EndLine < g.EndLine)).filter((_, i) => i % 10 === 0);
  const names = (file, list) => { const s = new Set(); for (const f of list) IM.impact(D.Q, { file, fn: f.Name, line: f.Line, verdict: () => '' }).rows.filter(r => r.Kind === 'proved by').forEach(r => s.add(r.Name)); return s; };
  const pop = inner.map(f => { const l = f.Line + Math.floor((f.EndLine - f.Line) / 2), old = byFile.get(f.File).filter(g => holds(g, l)), was = names(f.File, old);
    const r = IM.changed(D.Q, { root: ROOT, base: 'HEAD', lines: new Map([[f.File, [[l, l]]]]), verdict: () => '' }); if (!r.ok) return { file: f.File, line: l, ok: false, old: old.length, now: 0, unsaid: 0, extra: 0, fewer: 0, why: r.why };
    const now = new Set(r.rows.map(x => x.Witness)), left = new Set(r.dropped.map(x => x.Witness));
    return { file: f.File, line: l, ok: true, old: old.length, now: r.functions.length, unsaid: [...was].filter(w => !now.has(w) && !left.has(w)).length, extra: [...now, ...left].filter(w => !was.has(w)).length, fewer: left.size }; });
  pop.filter(p => !p.ok).slice(0, 3).forEach(p => say('  not judged ' + p.file + ':' + p.line + ' ' + p.why));
  const narrowed = pop.filter(p => p.now < p.old).length, unsaid = pop.reduce((n, p) => n + p.unsaid, 0);
  const w = Witness('JUDGED_BY_CHANGE').population(() => pop)
    .schema({ type: 'object', required: ['file', 'line', 'ok', 'old', 'now'], properties: { file: { type: 'string', pattern: '^common/' }, line: { type: 'integer', minimum: 1 }, ok: { const: true }, old: { type: 'integer', minimum: 2 }, now: { type: 'integer', minimum: 1 } } })
    .invariant('N1 every witness the old rule asked for is asked for, or named as left out', rs => rs.every(r => r.unsaid === 0))
    .invariant('N2 none is asked for that the old rule did not', rs => rs.every(r => r.extra === 0 && r.now <= r.old))
    .invariant('N3 the rule narrows something (else the numbers above say nothing)', rs => rs.some(r => r.now < r.old))
    .redControl(rs => { rs[0].unsaid = 1; return rs; }).run(say);
  D.db.close();

  // ── planted: one function around the file, one inner function with a caller and one without ──
  const g = path.join(tmp, 'git'), put = (f, t) => { fs.mkdirSync(path.dirname(path.join(g, f)), { recursive: true }); fs.writeFileSync(path.join(g, f), t); }, gdb = path.join(tmp, 'git.db');
  const A = ['// PROVES: nothing here, planted', 'function wrap(db) {', '  var n = 1; // plain words about n, see §ZZ_TAG', '  function inner() {', '    var k = n + 1;', "    db.run('INSERT INTO zz_in (x) VALUES (?)', [k]);", '    return k;', '  }',
    '  function lonely() {', '    var m = 5;', '    return m;', '  }', '  inner();', '  // KEEP: planted', "  db.run('INSERT INTO zz_out (y) VALUES (?)', [n]);", '  return n;', '}', ''].join('\n');
  put('viewer/a.js', A); put('viewer/b.js', 'function readsOut(db) {\n  return db.exec("SELECT y FROM zz_out");\n}\n'); put('viewer/d.js', 'function readsIn(db) {\n  return db.exec("SELECT x FROM zz_in");\n}\n');
  for (const x of ['a', 'b', 'd']) put('viewer/tests/witness_' + x + '.js', '// WITNESS planted\n// PROVES: viewer/' + x + ".js\n'use strict';\n");
  const git = (...a) => cp.execFileSync('git', ['-C', g, '-c', 'user.name=witness', '-c', 'user.email=witness@localhost', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'planted');
  const cli = (...a) => { const r = cp.spawnSync(process.execPath, [CLI, 'impact', '--changed', '--base', 'HEAD', '--root', g, ...a], { encoding: 'utf8', env: Object.assign({}, process.env, { CODE_FACTS_DICT: gdb }) }); return { text: r.stdout, err: r.stderr, status: r.status }; };
  const ask = async text => { put('viewer/a.js', text); await gen.writeDb(await gen.buildAll({ root: g, apps: ['viewer'], refs: [] }), gdb); const r = cli('--json'); try { return JSON.parse(r.text); } catch (e) { throw new Error('impact --changed --json: ' + (r.err || r.text).slice(0, 300)); } };
  const wit = r => r.rows.map(x => x.Witness.replace(/.*witness_|\.js/g, '')).sort().join(), fn = r => r.functions.map(f => f.Name).sort().join(), drop = r => r.dropped.map(d => d.Witness.replace(/.*witness_|\.js/g, '') + '<' + d.Wrapper.split(' ')[1]).join(), show = r => 'functions=' + fn(r) + ' witnesses=' + wit(r) + ' only through a wrapper=' + (drop(r) || '-') + ' left out=' + (r.left.map(l => l.file + (l.read ? ' judged: ' + l.read : '')).join() || '-');
  const words = A.replace('plain words about n', 'other words about n').replace('  inner();\n', '\n  // one more comment\n  inner();\n\n');
  let r = await ask(words); const txt = cli(), gate = cli('--gate');
  P('C1 comments and blank lines only: no function, no witness, and the file is named (list and gate)', fn(r) === '' && wit(r) === '' && r.stats.comments_only === 1 && [txt, gate].every(x => /left out, comments and blank lines only .*: viewer\/a\.js/.test(x.text)) && /§IMPACT_GATE changed_files=0 need=0 .*verdict=NOT-JUDGED/.test(gate.text) && gate.status === 0, show(r) + ' | ' + txt.text.trim().split('\n').pop());
  r = await ask(words.replace('return n;', 'return m;'));
  R('a one-word code change inside that same diff of comments is judged', r.stats.comments_only === 0 && /wrap/.test(fn(r)) && wit(r) === 'a,b', show(r));
  r = await ask(A.replace('nothing here, planted', 'nothing at all, planted').replace('plain words', 'other words'));
  R('a changed PROVES: line is judged, and the reason is said', r.left.length === 1 && r.left[0].only === false && r.left[0].read === 'PROVES:' && wit(r).split(',').includes('a') && /still judged .*viewer\/a\.js \(PROVES:\)/.test(cli().text), show(r));
  r = await ask(A.replace('var k = n + 1;', 'var k = n + 2;')); const t4 = cli().text;
  P('C2 an edit in an inner function with a known caller: that function, its own file\'s witness and the one it leads to; the wrapper\'s is named as left out', fn(r) === 'inner' && wit(r) === 'a,d' && drop(r) === 'b<wrap' && /the function around the changed one: viewer\/a\.js wrap; witnesses only it leads to: PROVES viewer\/tests\/witness_b\.js/.test(t4), show(r));
  r = await ask(A.replace('var m = 5;', 'var m = 6;'));
  P('C3 an inner function no call is known to: the wrapper is asked too, nothing is dropped', fn(r) === 'lonely,wrap' && wit(r) === 'a,b' && drop(r) === '', show(r));
  r = await ask(A.replace("  inner();\n", ''));
  P('C4 a statement deleted from the wrapper belongs to the wrapper, not to its neighbours', fn(r) === 'wrap' && wit(r) === 'a,b', show(r));

  // ── the judge of two sources alone ──
  const S = "function f(a) {\n  var s = `x // y\n`;\n  return a; // MInvoice.java:12 W-ONE prompts/A.md §AB_C words\n}\n", c = (from, to) => { const x = IM.commentsOnly(S, S.replace(from, to)); return !x.only ? 'code' : x.read ? 'read ' + x.read : 'only'; };
  const table = [['words', 'word', 'only'], ['return a; //', 'return a;\n\n  //', 'only'], ['return a', 'return\n  a', 'code'], ['x // y', 'x // z', 'code'], ['`x // y\n`', '`x // y\n\n`', 'code'], ['java:12', 'java:13', 'read MInvoice.java:12-12'], ['W-ONE', 'W-TWO', 'read W-ONE'], ['A.md', 'B.md', 'read prompts/A.md'], ['§AB_C', '§AB_D', 'read §AB_C'], ['words', '@answers {owner} x', 'read @answers'], ['words', 'KEEP: x', 'read KEEP:'], ['function f(a) {', 'function f(a) { }}', 'code']];
  const off = table.filter(([a, b, want]) => c(a, b) !== want);
  R('a line break after `return`, text inside a template, a file that does not parse are code; a changed Java line, witness name, spec file, § tag, @answers or KEEP: is read by a tool; other words are not', !off.length, 'cases=' + (table.length - off.length) + '/' + table.length + off.map(x => ' WRONG ' + JSON.stringify(x) + ' got ' + c(x[0], x[1])).join(''));
  if (w.lines.some(l => /PASS redControl-detected/.test(l))) red++; need.r++;
  const verdict = !pop.length || !narrowed ? 'INCONCLUSIVE' : w.fail === 0 && planted === need.p && red === need.r ? 'PASS' : 'FAIL';
  say('§JUDGED_BY_CHANGE places=' + pop.length + ' narrowed=' + narrowed + ' with_fewer_witnesses=' + pop.filter(p => p.fewer).length + ' unsaid=' + unsaid + ' planted=' + planted + '/' + need.p + ' red=' + red + '/' + need.r + ' verdict=' + verdict); return verdict === 'PASS' ? 0 : 1;
})().catch(e => { console.error(e); say('§JUDGED_BY_CHANGE verdict=FAIL (' + String(e.message).slice(0, 200) + ')'); return 1; }).then(code => { fs.rmSync(tmp, { recursive: true, force: true }); process.exit(code); });
