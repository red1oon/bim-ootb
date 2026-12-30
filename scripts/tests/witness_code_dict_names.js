#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODE-DICT-NAMES (bim-compiler prompts/JASAD_ROADMAP.md T4). Read the log after every run: exit code is not evidence.
// Verdict line: §CODE_DICT_NAMES_W names= resolved= unresolved= tests_judged= cannot_start= not_judged= same_as_hand= stated_pairs= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "a reader trusts a name that proves nothing": a witness name in an app file's header that no witness declares, or a test that stops
//   at a file that has moved, must be listed (CF_WitnessName with an empty ResolvesTo, CF_TestNeed, `q @unproven`), and nothing else may be.
// PROVES: scripts/lib/unproven_names.js, witness_kit/proves.js declaresOf, scripts/gen_code_dict.js T4, devtools/code-facts/queries.json
// POPULATION: every witness name cited in a header of the dictionary's app files, and every .js / .mjs file under a tests/ folder (N from the code).
// Independent sides: a hand list read from the files (names) and seen by RUNNING the tests one by one (tests); the path an author wrote beside a name, `W-X (dir/witness_x.js)`;
//   a line-by-line plain text read of the headers; fs.existsSync. A hand row whose citation or test was repaired since is said and not counted.
// RED CONTROLS: a text search for "W-" (counts prose, strings and code); a reader of literal require('./…') only (finds none of the hand list's tests); the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract'), gen = require('../gen_code_dict.js'), UN = require('../lib/unproven_names.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const text = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
/** The leading comment lines of a file, as plain text: [[line number, text]]. */
const header = src => { const out = []; let i = 0; for (const l of String(src).split('\n')) { i++; if (/^\s*(#!|\/\/|\/\*|\*|$)/.test(l) && !/\*\/\s*\S/.test(l)) out.push([i, l]); else break; } return out; };
const holds = (l, n) => new RegExp('(^|[^A-Za-z0-9_-])' + n + '(?![A-Za-z0-9_]|-[A-Za-z0-9*])').test(l);

// ── the hand list (tree 8732e49ea). '' = I found no file that declares it.
const HAND_NAMES = [
  ['W-GRID-OVERLAY', 'viewer/grid_overlay.js', ''], ['W-DOOR-ARCS', 'viewer/grid_door_arcs.js', ''], ['W-GRID-VIEWS', 'viewer/grid_views.js', ''],   // the roadmap's three
  ['W-GRID-DRAG', 'viewer/grid_drag.js', ''], ['W-BOM-TREE-EDIT', 'modeller/bom_tree.js', ''], ['W-LF-FORM', 'erp/ad_form_layout.js', ''], ['W-SYNC-FSM', 'erp/erp_sync_fsm.js', ''], ['W-PROPSHEET', 'common/settings_editor.js', ''],
  ['W-ITEM-DRAG-GATE', 'modeller/bonsai_itemdrag.js', 'modeller/tests/witness_item_drag_gate.js'], ['W-RVT-CAPABILITY', 'modeller/rvt_capability.js', 'modeller/tests/witness_rvt_capability.js'],
  ['W-BCF-ROUNDTRIP', 'common/bcf_write.js', 'viewer/tests/witness_bcf_roundtrip.js'], ['W-CLASSED-OPS', 'modeller/roof_geom.js', 'modeller/tests/witness_classed_ops.js'], ['W-PA-EDITOR', 'erp/model_pa.js', 'capex/tests/witness_pa_editor.js'],
  ['W-UDP6-ENGINE', 'erp/ad_recent.js', 'erp/tests/witness_udp6_recent_engine.js'], ['W-TILL-PAD', 'erp/till_pad.js', 'erp/tests/witness_till.js'], ['W-FLYTHRU-MATHS', 'common/flythru_maths.js', 'scripts/probe_flythru_maths.js'],
];
// a witness's header speaks of the name and does not declare it: [name, citing file, the file it must NOT resolve to]
const HAND_SPOKEN = [['W-KERNEL-SIGNED', 'modeller/bonsai_oplog.js', 'modeller/tests/bonsai_signed_live.js'], ['W-INFOPROD-PARITY', 'erp/ad_infowin.js', 'erp/tests/witness_infowin_sql.js']];
// the tests under tests/ that need no browser, run one by one: these stopped at this file of the tree (ENOENT / Cannot find module)
const HAND_TESTS = [['test_ad_parser', 'ad_parser.js'], ['test_bom_walker', 'bom_walker.js'], ['test_doc_canvas', 'doc_canvas.js'], ['test_grid_kinematics', 'grid_kinematics.js'], ['test_grid_modules', 'grid_config.js'], ['test_route_walker', 'route_walker.js'],
  ['test_s250_grid_maths', 'grid_views.js'], ['test_s251_keyboard', 'scene.js'], ['test_s251_logic', 'panels.js'], ['test_s253_real_db', 'rates.js'], ['test_s254_drawers', 'rates.js'], ['test_verb_expand', 'verb_expand.js'], ['witness_sdg_edges_parity', 'viewer/cross_edges.js'],
].map(([t, f]) => ['tests/' + t + '.js', f]);

(async () => {
  const appFiles = gen.APPS.flatMap(a => gen.listFiles(ROOT, a)), u = UN.unproven(ROOT, appFiles), ns = u.nameStats, ts = u.needStats;
  say(UN.unprovenLine(gen.APPS.join('+'), u));

  // the hand list = the rows
  const rowOf = (n, f) => u.names.find(x => x.name === n && x.file === f); let hand = 0, handOk = 0;
  for (const [n, f, want] of HAND_NAMES) {
    const cited = header(text(f)).some(([, l]) => holds(l, n));
    if (!cited) { say(`  FIXED SINCE ${n}: ${f} no longer cites it (not counted)${rowOf(n, f) ? ' BUT the dictionary still has a row' : ''}`); if (rowOf(n, f)) { hand++; } continue; }
    const r = rowOf(n, f), ok = !!r && r.witness === want;
    if (!ok && r && (want ? !fs.existsSync(path.join(ROOT, want)) : header(text(r.witness)).some(([, l]) => holds(l, n)))) { say(`  FIXED SINCE ${n}: ${want ? want + ' is gone' : r.witness + ' now holds it'} (not counted; re-read the hand list)`); continue; }
    hand++; if (ok) handOk++;
    say(`  ${ok ? 'PASS' : 'FAIL'} hand: ${n} in ${f} -> ${want || 'no witness declares it'}${ok ? '' : ' (the dictionary says ' + (r ? r.witness || 'none' : 'no row') + ')'}`);
  }
  for (const [n, f, not] of HAND_SPOKEN) {
    if (!header(text(f)).some(([, l]) => holds(l, n)) || !header(text(not)).some(([, l]) => holds(l, n))) { say(`  FIXED SINCE ${n}: ${f} or ${not} no longer speaks of it (not counted)`); continue; }
    hand++; const r = rowOf(n, f), ok = !!r && r.witness !== not; if (ok) handOk++; say(`  ${ok ? 'PASS' : 'FAIL'} hand: ${n} is only spoken of in ${not}, so it does not resolve there`);
  }
  for (const [t, f] of HAND_TESTS) {
    if (!fs.existsSync(path.join(ROOT, t)) || !text(t).includes(path.basename(f)) || fs.existsSync(path.join(ROOT, f))) { say(`  FIXED SINCE ${t} -> ${f} (not counted)`); continue; }
    hand++; const ok = u.needs.some(x => x.test === t && x.needs === f && x.inTry === 'N'); if (ok) handOk++; say(`  ${ok ? 'PASS' : 'FAIL'} hand: ${t} stops at ${f}`);
  }

  // every row against the files, by plain text and fs
  const rows = u.names.map(x => ({ kind: 'NAME', name: x.name, file: x.file, line: x.line, to: x.witness, cited: holds(text(x.file).split('\n')[x.line - 1] || '', x.name), says: !x.witness || header(text(x.witness)).some(([, l]) => holds(l, x.name)), absent: true }))
    .concat(u.needs.map(x => ({ kind: x.kind, name: x.needs, file: x.test, line: x.line, to: '', cited: true, says: true, absent: !['', '.js', '.json', '/index.js'].some(e => { try { return fs.statSync(path.join(ROOT, x.needs + e)).isFile(); } catch (er) { return false; } }) })));
  for (const r of rows.filter(x => !x.cited || !x.says || !x.absent).slice(0, 8)) say('  miss ' + JSON.stringify(r));
  const Row = { type: 'object', required: ['kind', 'name', 'file', 'line', 'cited', 'says', 'absent'], properties: { kind: { type: 'string', enum: ['NAME', 'REQUIRE', 'READ'] }, name: { type: 'string', minLength: 3 }, line: { type: 'number' } } };
  const w = Witness('CODE_DICT_NAMES').population(() => rows).schema(Row)
    .invariant('the cited name stands on that line of the file', rs => rs.every(r => r.cited))
    .invariant('the witness a name resolves to holds that name in its own leading comment lines', rs => rs.every(r => r.says))
    .invariant('a file a test is said to miss is not there', rs => rs.every(r => r.absent))
    .redControl(rs => { rs[0].cited = false; return rs; }).run(say);
  // nothing dropped: the plain read of the leading lines finds no name the rows lack
  const have = new Set(u.names.map(x => x.name + '|' + x.file + '|' + x.line)); let plain = 0; const lost = [];
  for (const f of appFiles) for (const [i, l] of header(text(f))) for (const m of l.matchAll(/(?<![\w-])W-[A-Z0-9][\w-]*/g)) { if (/-$/.test(m[0]) || !/[A-Za-z]/.test(m[0].slice(2)) || l[m.index + m[0].length] === '*') continue; plain++; if (!have.has(m[0] + '|' + f + '|' + i)) lost.push(m[0] + ' ' + f + ':' + i); }
  const dropOk = plain > 0 && !lost.length; say(`  ${dropOk ? 'PASS' : 'FAIL'} nothing dropped: ${plain} names read line by line as plain text, ${lost.length} without a row${lost.length ? ': ' + lost.slice(0, 4).join(' ; ') : ''}`);
  // the author's own pairs: `W-X (dir/witness_x.js)`
  let pairs = 0, same = 0, elsewhere = 0; const seen = new Set();
  for (const x of u.names) { const l = text(x.file).split('\n')[x.line - 1] || '', m = /^\s*\(([\w./-]+\.m?js)\)/.exec(l.slice(l.indexOf(x.name) + x.name.length)); if (!m || seen.has(x.name + m[1])) continue; seen.add(x.name + m[1]);
    if (!fs.existsSync(path.join(ROOT, m[1])) && !x.witness) { elsewhere++; say(`  note ${x.name} (${x.file}:${x.line}) names ${m[1]}: no such file here`); continue; }
    pairs++; if (x.witness === m[1] || x.witness.endsWith('/' + m[1])) same++; else say(`  differs ${x.name} (${x.file}:${x.line}) says ${m[1]}, the dictionary ${x.witness || 'none'}`); }
  const pairOk = pairs > 20 && same === pairs; say(`  ${pairOk ? 'PASS' : 'FAIL'} the path an author wrote beside a name is the one it resolves to: ${same}/${pairs} (${elsewhere} more name a file that is not in this repository)`);

  // planted tree: rows known one by one, through the whole chain (build, tables, saved question)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfnames-')), put = (f, s) => { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), s); };
  put('viewer/a.js', "// a.js — Witness: W-HERE, W-GONE. Follows W-FAM-* and door W-01.\n// see W-ONLY-SPOKEN and W-ARM\nvar s = 'W-IN-STRING';\n// W-LATER is a comment of the body\nfunction aFn() { return s; }\n");
  put('viewer/db.js', 'function save(db) { db.run("INSERT INTO t1 (a) VALUES (1)"); }\n');   // the dictionary's views need one statement
  put('viewer/tests/witness_here.js', "#!/usr/bin/env node\n// ⚠ DO NOT REMOVE — W-HERE (spec). It supersedes W-ONLY-SPOKEN. Arms: W-ARM.\nconst path = require('path');\nrequire('../a.js');\nconsole.log('§ARM W-ARM');\n");
  put('viewer/tests/witness_here_long_page.js', '// WITNESS W-HERE — the page run\n');
  put('viewer/tests/test_needs.js', "const fs = require('fs'), path = require('path');\nconst DIR = path.join(__dirname, '..');\nfunction read(f) { return fs.readFileSync(path.join(DIR, f), 'utf8'); }\nlet x; try { x = require('../moved.js'); } catch (e) { x = null; }\n" +
    "require('./gone_too');\nread('a.js'); read('moved_text.js');\nconst any = process.argv[2]; if (any) require(any);\nfs.writeFileSync(path.join(DIR, 'made.js'), ''); read('made.js');\nif (fs.existsSync(path.join(DIR, 'maybe.js'))) read('maybe.js');\nconst t = \"require('./in_a_string.js')\"; // require('./in_a_comment.js')\n");
  const pl = await gen.buildAll({ root: tmp, apps: ['viewer'], refs: [] }), db0 = path.join(tmp, 'd', 'x.db'); await gen.writeDb(pl, db0);
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(db0)), all = q => { const r = db.exec(q)[0]; return r ? r.values.map(v => v.join('|')) : []; };
  const S = require('../../devtools/code-facts/saved.js'), Query = require('../../devtools/code-facts/query.js').on(db), un = S.run(S.expand(S.list().find(q => q.name === 'unproven'), []), Query).map(r => [r.Kind, r.What, r.File, r.Line, r.IsInTry].join('|')).sort();
  const names = all('SELECT Name, CitedLine, ResolvesTo FROM CF_WitnessName ORDER BY Name'), EXPECT = ['W-ARM|2|viewer/tests/witness_here.js', 'W-GONE|1|', 'W-HERE|1|viewer/tests/witness_here.js', 'W-ONLY-SPOKEN|2|'], needs = all('SELECT Kind, Needs, Line, IsInTry FROM CF_TestNeed ORDER BY Line, Needs');
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), has = n => names.some(x => x.startsWith(n + '|'));
  const checks = [
    ['a name whose witness exists resolves to that file, the witness before its page run', names.includes(EXPECT[2])],
    ['a name no witness declares has an empty ResolvesTo', names.includes('W-GONE|1|')],
    ['a W- name in a string is no citation; nor one in a comment of the body', names.length > 0 && !has('W-IN-STRING') && !has('W-LATER')],
    ['a pattern (W-FAM-*) and a mark (W-01) are no names', names.length > 0 && !has('W-FAM') && !has('W-01')],
    ['a witness that only speaks of a name does not declare it; one that also prints it does', names.includes('W-ONLY-SPOKEN|2|') && names.includes(EXPECT[0])],
    ['a require in a try IS resolved, and its row says so', needs.includes('REQUIRE|viewer/moved.js|4|Y')],
    ['a plain require and a read through a helper are rows; the file that is there is none', eq(needs, ['REQUIRE|viewer/moved.js|4|Y', 'REQUIRE|viewer/tests/gone_too|5|N', 'READ|viewer/moved_text.js|6|N'])],
    ['computed 1; made by the test 1; guarded 1: not judged, counted apart', pl.unproven.needStats.computed === 1 && pl.unproven.needStats.generated === 1 && pl.unproven.needStats.guarded === 1 && pl.unproven.needStats.cannot_start === 1],
    ['q @unproven lists both kinds and nothing else', eq(un, ['NAME|W-GONE|viewer/a.js|1|', 'NAME|W-ONLY-SPOKEN|viewer/a.js|2|', 'READ|viewer/moved_text.js|viewer/tests/test_needs.js|6|N', 'REQUIRE|viewer/moved.js|viewer/tests/test_needs.js|4|Y', 'REQUIRE|viewer/tests/gone_too|viewer/tests/test_needs.js|5|N'])],
  ];
  db.close(); let pOk = 0; for (const [label, ok] of checks) { say((ok ? '  PASS ' : '  FAIL ') + 'planted: ' + label); if (ok) pOk++; }
  if (pOk < checks.length) say('    got ' + JSON.stringify({ names, needs, un, st: pl.unproven.needStats }));
  // nothing cited -> no PASS
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'cfnames0-')); fs.mkdirSync(path.join(empty, 'viewer')); fs.writeFileSync(path.join(empty, 'viewer', 'b.js'), 'var b = 1;\n');
  const judge = (a, t, good) => !a.names || !t.judged ? 'INCONCLUSIVE' : good ? 'PASS' : 'FAIL', e0 = UN.unproven(empty, ['viewer/b.js']), vac = judge(e0.nameStats, e0.needStats, true) === 'INCONCLUSIVE';
  say(`  ${vac ? 'PASS' : 'FAIL'} a tree that cites no name and holds no test is INCONCLUSIVE`);

  // red
  const src = fs.readFileSync(path.join(tmp, 'viewer', 'a.js'), 'utf8'), grep = [...new Set(src.match(/W-[A-Z0-9-]+/g))].sort(), red1 = !eq(grep, EXPECT.map(x => x.split('|')[0])) ? 1 : 0; let prose = 0; for (const f of appFiles) prose += (text(f).match(/\bW-[A-Z0-9]/g) || []).length;
  say(`  ${red1 ? 'PASS' : 'FAIL'} red: a text search for "W-" gives ${grep.length} names on the planted file (${grep.join(', ')}), ${EXPECT.length} are citations; on the app files it counts ${prose}, the rows are ${ns.citations}`);
  const lit = HAND_TESTS.filter(([t]) => [...text(t).matchAll(/\brequire\(\s*['"](\.[^'"]+)['"]\s*\)/g)].some(m => !['', '.js', '.json', '/index.js'].some(x => fs.existsSync(path.join(ROOT, path.dirname(t), m[1] + x))))).length, stand = HAND_TESTS.filter(([t]) => u.needs.some(x => x.test === t)).length, red2 = lit < stand ? 1 : 0;
  say(`  ${red2 ? 'PASS' : 'FAIL'} red: a reader of literal require('./…') alone finds ${lit} of the ${stand} hand-listed tests that stop`);
  const red = (w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + red1 + red2;
  for (const d of [tmp, empty]) fs.rmSync(d, { recursive: true, force: true });

  const verdict = judge(ns, ts, hand > 0 && handOk === hand && w.fail === 0 && dropOk && pairOk && pOk === checks.length && vac && red === 3);
  say(`§CODE_DICT_NAMES_W names=${ns.names} resolved=${ns.resolved} unresolved=${ns.unresolved} tests_judged=${ts.judged}/${ts.tests} cannot_start=${ts.cannot_start} not_judged=${ts.not_judged} same_as_hand=${handOk}/${hand} stated_pairs=${same}/${pairs} planted=${pOk}/${checks.length} red=${red}/3 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
