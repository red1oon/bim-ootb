#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CROSS-APP (bim-compiler prompts/JASAD_ROADMAP.md §SOC S1, the direction ratchet). Read the log after every run: exit code is not evidence.
// Verdict line: §CROSS_APP files= declared= undeclared= unused_lines= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "one more file of the ERP is loaded by the Viewer (or by common/) and nobody sees it". Today's files are lines of <app>/questions.json
//   ({"question":"takes <file>"}); a file that is no line fails here, with who takes it, the line to add and the better home, common/.
// PROVES: scripts/lib/cross_app.js, scripts/gen_code_dict.js crossLines declareTakes, devtools/code-facts/queries.json the question @cross-app, devtools/code-facts/ratchets.json cross_app_files
// POPULATION: every file one app folder of THIS tree takes from another (N from the code). INDEPENDENT SIDE: the manifests' own keys and the pages' raw src="../<app>/…" text, read here
//   without the reader; the answers wanted of the planted tree are typed here.
// RED CONTROLS: in a planted tree a new cross-app file must fail this very witness (a child run with --root) and be named; a line no longer used must be reported; the contract's row sabotage.
// HOW TO FIX A FAIL: move what is shared to common/ and take it from there. If it has to stay: add the printed line, or  node scripts/gen_code_dict.js --declare  (adds, never removes).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract'), X = require('../lib/cross_app.js'), gen = require('../gen_code_dict.js');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, REPO = path.resolve(__dirname, '..', '..'), ROOT = path.resolve(arg('--root') || paths.ootb());
const lines = [], say = l => { lines.push(l); console.log(l); };
const end = (j, extra, verdict) => { const und = j.pairs.filter(p => !p.declared).length;
  say('§CROSS_APP files=' + j.pairs.length + ' declared=' + (j.pairs.length - und) + ' undeclared=' + und + ' unused_lines=' + j.stale.length + extra + ' verdict=' + verdict); if (arg('--log')) fs.writeFileSync(arg('--log'), lines.join('\n') + '\n'); process.exit(verdict === 'PASS' ? 0 : 1); };

(async () => {
  const J = X.judge(ROOT); X.lines(J).forEach(say);
  for (const b of J.built) say('  a path into another app built at run time, not judged: ' + b.file + ':' + b.line + ' ' + b.text + '…');
  for (const u of J.unparsed) say('  not read (it does not parse): ' + u);
  const und = J.pairs.filter(p => !p.declared).length;
  if (arg('--root')) return end(J, '', und ? 'FAIL' : J.pairs.length ? 'PASS' : 'INCONCLUSIVE');   // another tree: the judgement alone

  const manifestKeys = X.FOLDERS.flatMap(a => { let j = {}; try { j = JSON.parse(fs.readFileSync(path.join(ROOT, a, 'modules.json'), 'utf8')); } catch (e) { /* no manifest */ } return Object.keys(j.modules || {}).filter(f => f.includes('/') && X.FOLDERS.includes(f.split('/')[0]) && !['common', a].includes(f.split('/')[0]) && !/\.html$/.test(f)).map(f => a + '|' + f); });
  const tagged = X.FOLDERS.flatMap(a => { const d = path.join(ROOT, a); return !fs.existsSync(d) ? [] : fs.readdirSync(d).filter(n => n.endsWith('.html')).flatMap(n => [...fs.readFileSync(path.join(d, n), 'utf8').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script[^>]*\ssrc="\.\.\/(\w+)\/([^"?#]+)/g)].filter(m => X.FOLDERS.includes(m[1]) && !['common', a].includes(m[1])).map(m => a + '|' + m[1] + '/' + m[2])); });
  const got = new Set(J.pairs.map(p => p.app + '|' + p.file)), hand = [...new Set(manifestKeys.concat(tagged))], missed = hand.filter(k => !got.has(k)); missed.slice(0, 6).forEach(k => say('  the reader misses ' + k));
  const w = Witness('CROSS_APP').population(() => J.pairs)
    .schema({ type: 'object', required: ['app', 'from', 'file', 'places', 'declared'], properties: { app: { enum: X.FOLDERS }, from: { enum: X.FOLDERS.filter(f => f !== 'common') }, file: { type: 'string', pattern: '^\\w+/.+\\.\\w+$' }, places: { type: 'array', minItems: 1 }, declared: { type: 'boolean' } } })
    .invariant('D1 every file one app takes from another is a declared line', rs => rs.every(p => p.declared))
    .invariant('D2 the file taken is of another folder, and it is on disk', rs => rs.every(p => p.app !== p.from && p.file.startsWith(p.from + '/') && fs.existsSync(path.join(ROOT, p.file))))
    .invariant('D3 nothing missed: every key of a manifest and every script tag that points into another app (' + hand.length + ', read by hand) is a row', () => hand.length > 0 && !missed.length)
    .redControl(rs => { rs[0].declared = false; return rs; }).run(say);
  let planted = 0, red = w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0; const P = (n, c, d) => { if (c) planted++; say('  ' + (c ? 'PASS' : 'FAIL') + ' ' + n + ' | ' + d); }, R = (n, c, d) => { if (c) red++; say('  ' + (c ? 'PASS' : 'FAIL') + ' red: ' + n + ' | ' + d); };

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_cross_')), tree = path.join(tmp, 'tree'), put = (f, t) => { fs.mkdirSync(path.dirname(path.join(tree, f)), { recursive: true }); fs.writeFileSync(path.join(tree, f), t); };
  try {
    ['erp/one.js', 'erp/two.js', 'erp/said_in_a_comment.js', 'erp/newcomer.js', 'modeller/tag.js', 'pdf/listed.js', 'common/shared.js', 'viewer/own.js', 'erp/tests/t.js'].forEach(f => put(f, 'var x = 1;\n')); put('viewer/own.js', "function save(db) { db.run('INSERT INTO zz_one (id) VALUES (?)', [1]); }\n"); put('erp/page.html', '<p>x</p>'); put('erp/data.json', '{}');
    put('viewer/a.js', "// '../erp/said_in_a_comment.js' is only spoken of\nload('../erp/one.js?v=12');\nload('../common/shared.js'); load('own.js'); open('../erp/page.html');\nfetch('../erp/' + name); console.log('see erp/two.js for more');\n");
    put('viewer/p.html', '<!-- <script src="../erp/two.js"></script> --><script src="../modeller/tag.js"></script><script>fetch("../erp/data.json")</script>');
    put('viewer/modules.json', JSON.stringify({ modules: { 'viewer/a.js': {}, 'pdf/listed.js': {}, 'common/shared.js': {} } }, null, 1)); put('viewer/tests/t.js', "require('../../erp/two.js');\n");
    put('common/c.js', "const f = path.join(ROOT, 'erp', 'one.js');\n"); put('capex/deep/d.js', "require('../../erp/two');\n");
    const want = ['viewer|erp/data.json', 'viewer|erp/one.js', 'viewer|modeller/tag.js', 'viewer|pdf/listed.js', 'common|erp/one.js', 'capex|erp/two.js'].sort().join(' ');
    const child = () => { const r = cp.spawnSync(process.execPath, [__filename, '--root', tree], { encoding: 'utf8' }); return { status: r.status, out: r.stdout, last: r.stdout.trim().split('\n').pop() }; };
    let j = X.judge(tree); const have = j.pairs.map(p => p.app + '|' + p.file).sort().join(' ');
    P('P1 the planted tree: code, tag, inline script, manifest, path.join and a require with no ending are read; a comment, common/, a test, a sentence, a page opened are not', have === want && j.links === 1 && j.built.length === 1, have + ' links=' + j.links + ' built=' + j.built.length);
    // --declare, run as a person runs it, for an app the dictionary reads and one it does not
    const G = (...a) => cp.spawnSync(process.execPath, [path.join(REPO, 'scripts', 'gen_code_dict.js'), '--root', tree, '--out', path.join(tmp, 'd.db'), ...a], { encoding: 'utf8' }).stdout;
    const dec = G('--app', 'capex', '--declare'), dec2 = G('--app', 'viewer,common', '--declare'); j = X.judge(tree); let c = child();
    P('P2 --declare writes the lines (capex/, no app of the dictionary, too) and the tree passes', !j.pairs.some(p => !p.declared) && /§CODE_DICT_DECLARE_TAKES .*capex\/questions\.json added=1/.test(dec) && /viewer\/questions\.json added=4/.test(dec2) && c.status === 0 && / undeclared=0 .*verdict=PASS$/.test(c.last), c.last);
    // the dictionary answers it
    { const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(path.join(tmp, 'd.db'))), Q = require('../../devtools/code-facts/query.js').on(db), S = require('../../devtools/code-facts/saved.js'), q = S.list().find(x => x.name === 'cross-app' && x.from === 'repo');
      const all = q ? S.run(S.expand(q, []), Q) : [], one = q ? S.run(S.expand(q, ['capex']), Q) : []; db.close();
      P('P3 q @cross-app gives the same files with the place that takes each; a word narrows it', all.map(r => r.App + '|' + r.Name).sort().join(' ') === want && one.length === 1 && one[0].File === 'capex/deep/d.js' && one[0].Line === 1, 'rows=' + all.length + ' of capex=' + one.length); }
    put('viewer/b.js', "\nload('../erp/newcomer.js');\n"); c = child(); const text = c.out.split('\n').find(l => /UNDECLARED cross-app file/.test(l)) || '';
    R('a new cross-app file fails this witness: who takes what, where, the line to add, common/ first', c.status === 1 && /undeclared=1 .*verdict=FAIL$/.test(c.last) && /viewer\/ takes erp\/newcomer\.js from erp\/ \(viewer\/b\.js:2\)/.test(text) && text.includes('{"question":"takes erp/newcomer.js"} to viewer/questions.json') && text.indexOf('common/ and take it from there (preferred)') > 0, text.trim());
    fs.rmSync(path.join(tree, 'viewer/b.js')); put('viewer/a.js', "load('own.js');\n"); c = child(); const gone = c.out.split('\n').filter(l => /UNUSED cross-app line/.test(l));
    R('a declared line nothing uses any more is reported, with what to remove', gone.length === 1 && /viewer\/ no longer takes erp\/one\.js: remove \{"question":"takes erp\/one\.js"\} from viewer\/questions\.json/.test(gone[0]) && / unused_lines=1 /.test(c.last), (gone[0] || '-').trim());
    G('--app', 'viewer', '--declare'); P('P4 --declare never removes a line', X.judge(tree).stale.length === 1, 'unused lines still there: ' + X.judge(tree).stale.map(s => s.file).join());
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const r = JSON.parse(fs.readFileSync(path.join(REPO, 'devtools', 'code-facts', 'ratchets.json'), 'utf8')).ratchets.find(x => x.name === 'cross_app_files'), m = r && new RegExp(r.read, 'm').exec(gen.crossLines(ROOT).join('\n'));
  P('P5 the gated ratchet cross_app_files reads this very number', !!m && +m[1] === J.pairs.length && r.gate === true && r.direction === 'down', 'reads=' + (m && m[1]) + ' baseline=' + (r && r.value));
  end(J, ' by_hand=' + hand.length + ' planted=' + planted + '/5 red=' + red + '/3', !J.pairs.length ? 'INCONCLUSIVE' : w.fail === 0 && planted === 5 && red === 3 ? 'PASS' : 'FAIL');
})().catch(e => { console.error(e); console.log('§CROSS_APP verdict=FAIL (' + String(e.message).slice(0, 200) + ')'); process.exit(1); });
