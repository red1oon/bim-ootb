// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter R, R3. Witness W-REVIEW of devtools/code-facts/review.js (`code-facts review`).
//   Read the log after every run: exit code is not evidence. Verdict line: §REVIEW_W … verdict=PASS|FAIL|INCONCLUSIVE.
// PROVES: devtools/code-facts/review.js [every kind of change of a branch is a row at its line; the rows equal the parts they come from]
// ISSUE it proves or disproves: "a review of a branch is hand work, or a list that misses a change, or one that says something its parts do not".
// HOW: (1) a temp git repository, one planted change per case; the line wanted is a plain text search of the planted file. (2) all changes at once: the `field` rows against fields.js broken(),
//   the `writer` rows against the contract's judgement of a build made apart, the `ratchet` rows against `ratchet --gate`, the Markdown and the Problems list against the verb's own rows.
//   (3) a RECORDED range of main, 2867c7134..8732e49ea, reviewed by hand on 2026-12-25 (the roadmap's letter Y): its new statements, its WORSE numbers, nothing BROKEN; and every gated number
//   the review takes from its own build equals the one the ratchet's own command prints. Two four-app builds and the gate: about ten minutes; --planted leaves it out (INCONCLUSIVE).
// RED: a review that compares the lists of files and functions says nothing of a changed statement inside a function of the same name; the kit's own sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..'), PLANTED = process.argv.includes('--planted');
const { Witness } = require(path.join(ROOT, 'witness_kit', 'contract'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_review_')), keptCache = process.env.CODE_FACTS_CACHE;
process.env.CODE_FACTS_CACHE = path.join(tmp, 'cache');   // the planted trees' base indexes go away with them; the recorded range uses the machine's own
const RV = require('../review.js'), F = require('../fields.js'), RT = require('../ratchet.js'), G = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const say = s => console.log(s), J = JSON.stringify, tree = path.join(tmp, 'tree');
const at = x => typeof x === 'string' ? x.replace(/@\./g, 'A' + '.').replace(/\(@/g, '(' + 'A') : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, at(v)]));   // the shared object's name is put together here, so the field index does not read this file's planted text as code
const tag = n => String.fromCharCode(0xA7) + n;   // the same for a § tag
const L = (...a) => a.join('\n') + '\n';
const questions = o => J({ app: 'viewer', schema: 1, questions: Object.entries(o).map(([t, owners]) => ({ question: 'writes ' + t, owners })) }), OWN = { zzr_task: ['viewer/db.js', 'viewer/w.js'], zzr_room: ['viewer/db.js'] };
const SITES = 'common/tests/dict_save_sites.json', ratchets = path.join(tmp, 'ratchets.json');
const BASE = at({
  'viewer/db.js': L('function makeDb(db) {', "  db.run('CREATE TABLE zzr_task (guid TEXT, name TEXT, cost REAL)');", "  db.run('CREATE TABLE zzr_room (guid TEXT, area REAL)');", '}'),
  'viewer/w.js': L('function saveTask(db) {', "  db.run('UPDATE zzr_task SET cost = cost + 1');", '}', 'function readTask(db, t) {', "  db.exec('SELECT guid, cost FROM zzr_task');", "  db.exec('SELECT area FROM zzr_room');", '}'),
  'viewer/a.js': L('function setupA(@) {', '  @.count = 1;', '  @.draw = function () { return @.count; };', '}'),
  'viewer/b.js': L('function setupB(@) {', '  @.draw(); return @.count;', '}'),
  'viewer/t.js': L('function talk() {', "  console.log('" + tag('ZZR_OLD') + " n=1');", '}'),
  'viewer/tests/witness_zzr.js': L('// PROVES: viewer/t.js', "if (!/" + tag('ZZR_OLD') + "/.test('')) process.exitCode = 1;"),
  'erp/shared.js': 'var x = 1;\n', 'viewer/questions.json': questions(OWN), 'viewer/num.txt': 'N=5\n', [SITES]: J({ note: '', sites: [], new: [], stays: [] }), '.gitignore': 'devtools\ninternal/\n'
});
const put = files => { for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(tree, f)), { recursive: true }); fs.writeFileSync(path.join(tree, f), text); } };
const git = (dir, ...a) => cp.execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
const reset = () => { git(tree, 'reset', '-q', '--hard'); git(tree, 'clean', '-qfd', '--', 'viewer', 'scripts', 'common'); };
/** Edits: put text after a line, replace a text, add a file. Each returns { file: new text }; the planted text must be there. */
const edit = (f, a, b) => files => { if (!files[f].includes(at(a))) throw new Error('the planted text is not in ' + f + ': ' + a); return Object.assign({}, files, { [f]: files[f].replace(at(a), at(b)) }); };
const file = (f, text) => files => Object.assign({}, files, { [f]: at(text) }), all = (...es) => files => es.reduce((x, e) => e(x), files), own = more => file('viewer/questions.json', questions(Object.assign({}, OWN, more)));
const IN_W = "  db.run('UPDATE zzr_task SET cost = cost + 1');\n", IN_A = '  @.count = 1;\n', SAVE = "DictSave.insert(db, 'zzr_task', { guid: 'b' })", HAND = "INSERT INTO zzr_task (guid) VALUES (?)";
const sites = o => file(SITES, J(Object.assign({ note: '', sites: [], new: [], stays: [] }, o)));

const CROSS = L('function takeIt() {', "  load('../erp/shared.js');", '}');
// each case: the change, and the rows it must give, no other: [kind, verdict, file, the text whose line is wanted, a text the row says]
const CASES = [
  { name: 'nothing changed', edit: f => f, want: [] },
  { name: 'a line moved, nothing else', edit: edit('viewer/w.js', IN_W, '\n\n' + IN_W), want: [] },
  { name: 'a table is created, and declared', edit: all(edit('viewer/db.js', "area REAL)');\n", "area REAL)');\n  db.run('CREATE TABLE zzr_new (guid TEXT)');\n"), own({ zzr_new: ['viewer/db.js'] })), want: [['table', 'INFO', 'viewer/db.js', 'CREATE TABLE zzr_new', 'created, first written'], ['writer', 'OK', 'viewer/db.js', 'CREATE TABLE zzr_new', 'writes zzr_new, declared']] },
  { name: 'a table is created, on no contract line', edit: edit('viewer/db.js', "area REAL)');\n", "area REAL)');\n  db.run('CREATE TABLE zzr_new (guid TEXT)');\n"), want: [['table', 'DECLARE', 'viewer/db.js', 'CREATE TABLE zzr_new', 'no questions.json has'], ['writer', 'DECLARE', 'viewer/db.js', 'CREATE TABLE zzr_new', 'not on its line']] },
  { name: 'a file writes a table it is not declared for', edit: edit('viewer/w.js', IN_W, IN_W + "  db.run('UPDATE zzr_room SET area = area + 1');\n"), want: [['writer', 'DECLARE', 'viewer/w.js', 'UPDATE zzr_room', 'writes zzr_room, not on its line']] },
  { name: 'a file of another app is taken, on no line', edit: file('viewer/x.js', CROSS), want: [['cross-app', 'DECLARE', 'viewer/x.js', '../erp/shared.js', 'put it in common/, or add {"question":"takes erp/shared.js"}']] },
  { name: 'a file of another app is taken, and declared', edit: all(file('viewer/x.js', CROSS), files => Object.assign({}, files, { 'viewer/questions.json': files['viewer/questions.json'].replace(/\]\s*\}\s*$/, ',{"question":"takes erp/shared.js"}]}') })), want: [['cross-app', 'LOOK', 'viewer/x.js', '../erp/shared.js', 'common/ is the better home']] },
  { name: 'a hand-written row save', edit: edit('viewer/w.js', IN_W, IN_W + "  db.run('" + HAND + "', ['a']);\n"), want: [['save', 'MOVE', 'viewer/w.js', HAND, 'a hand-written row save']] },
  { name: 'a hand-written row save that stays, with its reason', edit: all(edit('viewer/w.js', IN_W, IN_W + "  db.run('" + HAND + "', ['a']);\n"), sites({ stays: [{ file: 'viewer/w.js', line: 3, fn: 'saveTask', table: 'zzr_task', sql: HAND, why: 'a planted reason' }] })), want: [['save', 'STAYS', 'viewer/w.js', HAND, 'a planted reason']] },
  { name: 'a save through the dictionary save, on no list', edit: edit('viewer/w.js', IN_W, IN_W + '  ' + SAVE + ';\n'), want: [['save', 'DECLARE', 'viewer/w.js', SAVE, 'no row in ' + SITES]] },
  { name: 'a save through the dictionary save, declared new', edit: all(edit('viewer/w.js', IN_W, IN_W + '  ' + SAVE + ';\n'), sites({ new: [{ file: 'viewer/w.js', line: 3, fn: 'saveTask', table: 'zzr_task', verb: 'insert', via: 'run', cols: ['guid'], where: [] }] })), want: [['save', 'OK', 'viewer/w.js', SAVE, 'written new']] },
  { name: 'a statement SQLite cannot read, inside a function of the same name', red: true, edit: edit('viewer/w.js', 'SELECT guid, cost FROM zzr_task', 'SELECT guid, nocol FROM zzr_task'), want: [['sql', 'BROKEN', 'viewer/w.js', 'nocol', 'no such column: nocol']] },
  { name: 'a NEW statement SQLite cannot read', edit: edit('viewer/b.js', '@.draw();', "@.draw(); db.exec('SELECT nocol FROM zzr_task');"), want: [['sql', 'LOOK', 'viewer/b.js', 'nocol', 'no such column: nocol']] },
  { name: 'a table name built at run time', red: true, edit: edit('viewer/w.js', "  db.exec('SELECT area FROM zzr_room');\n", "  db.exec('SELECT area FROM zzr_room');\n  db.exec('SELECT guid FROM ' + t);\n"), want: [['sql', 'LOOK', 'viewer/w.js', "FROM ' + t", 'built at run time']] },
  { name: 'a column is dropped under its readers', edit: edit('viewer/db.js', ', cost REAL', ''), want: [['sql', 'BROKEN', 'viewer/w.js', 'SET cost', 'no such column: cost'], ['sql', 'BROKEN', 'viewer/w.js', 'guid, cost', 'no such column: cost']] },
  { name: 'a field loses its writer', edit: edit('viewer/a.js', IN_A, ''), want: [['field', 'BROKEN', 'viewer/a.js', '@.draw =', 'nothing sets it now'], ['field', 'BROKEN', 'viewer/b.js', 'return @.count', 'nothing sets it now']] },
  { name: 'a field is set and read for the first time', edit: all(edit('viewer/a.js', IN_A, IN_A + '  @.fresh = 2;\n'), edit('viewer/b.js', 'return @.count', 'return @.count + @.fresh')), want: [['field', 'OK', 'viewer/a.js', '@.fresh', 'set for the first time']] },
  { name: 'a field is set for nobody', edit: edit('viewer/a.js', IN_A, IN_A + '  @.idle = 2;\n'), want: [['field', 'UNREAD', 'viewer/a.js', '@.idle', 'no app code reads it']] },
  { name: 'a new global', edit: file('viewer/g.js', L('// a module', 'var ZzrThing = {};', 'module.exports = ZzrThing;')), want: [['global', 'INFO', 'viewer/g.js', 'module.exports', 'ZzrThing']] },
  { name: 'a function defined a second time', edit: edit('viewer/b.js', '  @.draw();', '  @.draw = function () { return 2; };\n  @.draw();'), want: [['global', 'TWICE', 'viewer/b.js', '@.draw = function', 'the last file loaded wins']] },
  { name: 'a new tag', edit: edit('viewer/t.js', "n=1');\n", "n=1');\n  console.log('" + tag('ZZR_NEW') + " n=2');\n"), want: [['tag', 'INFO', 'viewer/t.js', tag('ZZR_NEW'), 'a new tag']] },
  { name: 'a tag a witness reads is no longer printed', edit: edit('viewer/t.js', tag('ZZR_OLD'), 'old'), want: [['tag', 'LOOK', 'viewer/t.js', 'old n=1', '1 witness(es) name it: viewer/tests/witness_zzr.js']] },
  { name: 'a witness with its PROVES: line', edit: file('viewer/tests/witness_zz2.js', L('// a witness', '// PROVES: viewer/t.js', 'process.exitCode = 0;')), want: [['witness', 'OK', 'viewer/tests/witness_zz2.js', 'PROVES:', 'not in the fast tier']] },
  { name: 'a witness that names a home folder, and proves nothing', edit: file('viewer/tests/witness_zz2.js', L("// '/home/somebody' in a comment is not one", "const d = '/home/" + "somebody/x';", 'module.exports = d;')), want: [['witness', 'LOOK', 'viewer/tests/witness_zz2.js', 'const d', 'has no PROVES: line; holds a home folder']] },
  { name: 'a gated number gets worse', edit: file('viewer/num.txt', 'N=7\n'), want: [['ratchet', 'WORSE', '', '', 'zzr_number 5 -> 7']] },
  { name: 'a page, a script of no app, a file that does not parse', edit: all(file('viewer/p.html', '<p></p>\n'), file('scripts/s.js', 'var x = 1;\n'), file('viewer/bad.js', 'function (\n')), want: [['unseen', 'LOOK', 'scripts/s.js', 'var x', 'not a file of viewer'], ['unseen', 'LOOK', 'viewer/bad.js', 'function (', 'it does not parse'], ['unseen', 'LOOK', 'viewer/p.html', '<p>', 'a page']] }
];
const lineOf = (files, f, text) => { const i = (files[f] || '').split('\n').findIndex(l => l.includes(at(text))); return i + 1; };
const short = r => [r.Kind, r.Verdict, r.File, r.Line].join(' ');
/** RED: a review by lists. What differs between the two trees' file names and the function names in each file (a plain text read). */
const byNames = (a, b) => { const fns = t => [...String(t || '').matchAll(/function (\w+)/g)].map(m => m[1]).join(); return [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(f => !(f in a) || !(f in b) || fns(a[f]) !== fns(b[f])); };

(async function main() {
  fs.mkdirSync(tree); put(BASE); git(tree, 'init', '-q'); git(tree, 'add', '-A'); git(tree, '-c', 'user.name=w', '-c', 'user.email=w@w', 'commit', '-q', '-m', 'base'); git(tree, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  fs.writeFileSync(ratchets, J({ ratchets: [{ name: 'zzr_number', what: 'a planted number', how: 'cat viewer/num.txt', read: '^N=(\\d+)', value: 5, direction: 'down', tolerance: 0, gate: true }] }));
  const rows = []; let redBlind = 0;
  for (const c of CASES) {
    const files = c.edit(Object.assign({}, BASE)); put(files);
    const r = await RV.review({ root: tree, base: 'origin/main', refs: [], ratchets }), got = r.rows.map(short).sort(), want = c.want.map(([k, v, f, text]) => [k, v, f, f ? lineOf(files, f, text) : r.rows.length ? 1 : 0].join(' ')).sort();
    const says = c.want.every(([k, v, f, , text]) => r.rows.some(x => x.Kind === k && x.Verdict === v && x.File === f && (x.What + ' ' + x.Do).includes(text)));
    if (c.red && !byNames(BASE, files).length) redBlind++;
    const row = { case: c.name, got: got.join(' · '), want: want.join(' · '), same: got.join('|') === want.join('|'), says, kinds: [...new Set(c.want.map(w => w[0]))] };
    say('  case ' + J(row)); if (!row.same || !says) { r.rows.forEach(x => say('    ' + J(x))); say('    ' + RV.line(r)); } rows.push(row); reset();
  }
  const kinds = new Set(rows.filter(r => r.same && r.says).flatMap(r => r.kinds)), redCases = CASES.filter(c => c.red).length;

  // (2) every change that can stand beside the others, at once: the sum against the parts
  const many = all(edit('viewer/w.js', IN_W, IN_W + "  db.run('UPDATE zzr_room SET area = area + 1');\n  db.run('" + HAND + "', ['a | b']);\n  " + SAVE + ";\n  db.exec('SELECT guid FROM ' + t + ' WHERE cost < 2 AND name = \"a|b\"');\n"), edit('viewer/a.js', IN_A, '  @.idle = 2;\n'), edit('viewer/t.js', tag('ZZR_OLD'), tag('ZZR_NEW')),
    file('viewer/g.js', L('var ZzrThing = {};', "function mk(db) { db.run('CREATE TABLE zzr_new (guid TEXT)'); }", 'module.exports = ZzrThing;')), file('viewer/tests/witness_zz2.js', 'process.exitCode = 0;\n'), file('viewer/num.txt', 'N=7\n'), file('viewer/x.js', CROSS), file('viewer/p.html', '<p></p>\n'))(Object.assign({}, BASE));
  put(many); git(tree, 'add', '-A');
  const m = await RV.review({ root: tree, base: 'origin/main', refs: [], ratchets }), of = (r, k) => r.rows.filter(x => x.Kind === k);
  const fb = F.broken({ root: tree, base: 'origin/main' }).rows.map(x => x.File + ':' + x.Line).sort().join(' '), fr = of(m, 'field').filter(x => x.Verdict === 'BROKEN').map(x => x.File + ':' + x.Line).sort().join(' ');
  const built = await G.build({ root: tree, app: 'viewer', refs: [] }), cj = G.judgeWriters(built, G.declaredWriters(G.readQuestions(tree, 'viewer').doc), 'viewer').pairs.filter(p => !p.declared).map(p => p.file + ' writes ' + p.table).sort().join(' · ');
  const wr = of(m, 'writer').filter(x => x.Verdict === 'DECLARE').map(x => x.File + ' ' + x.What.split(',')[0]).sort().join(' · ');
  const gate = (await RT.gate({ root: tree, file: ratchets, base: 'origin/main' })).rows.filter(x => x.Verdict !== 'SAME').map(x => x.Name + ' ' + x.Baseline + ' -> ' + x.Now + ' ' + x.Verdict).join(' · '), rr = of(m, 'ratchet').map(x => x.What.split(' · ')[0] + ' ' + x.Verdict).join(' · ');
  const parts = { field: !!fb && fb === fr, writer: !!cj && cj === wr, ratchet: !!gate && gate === rr }, partsOk = Object.values(parts).every(Boolean), manyKinds = RV.KINDS.every(k => of(m, k.name).length > 0);
  say('  parts ' + J({ field: [fr, fb], writer: [wr, cj], ratchet: [rr, gate], every_kind_has_a_row: manyKinds })); say('  ' + RV.line(m));

  // the terminal verb, its Markdown, the add-on's Problems list: the same rows (here the gated numbers' commands are not in the planted tree: each must say it was not judged)
  const cli = (...a) => cp.spawnSync(process.execPath, [path.join(__dirname, '..', 'code-facts.js'), 'review', ...a, '--root', tree], { encoding: 'utf8', input: '', maxBuffer: 1 << 28 });
  const cj1 = cli('--json'); let verb = { rows: [] }; try { verb = JSON.parse(cj1.stdout); } catch (e) { say('  the verb gave no rows: ' + String(cj1.stderr).slice(0, 400)); }
  const un = s => s.replace(/&lt;/g, '<').replace(/\\([\\|])/g, '$1'), mdText = cli('--md').stdout, mdRows = mdText.split('\n').filter(l => l.startsWith('| ')).slice(1).map(l => l.slice(2, -2).split(/ \| /).map(un));
  const plain = verb.rows.map(x => RV.COLS.map(k => String(x[k]))), mdSame = plain.length > 0 && J(mdRows) === J(plain) && plain.some(r => r.join().includes('|')) && plain.some(r => r.join().includes('<'));
  const notJudged = verb.rows.filter(x => x.Kind === 'ratchet' && /not judged/.test(x.What)).length, rest = v => v.rows.filter(x => x.Kind !== 'ratchet').map(short).sort().join('|'), cliSame = cj1.status === 0 && rest(verb) === rest(m);
  fs.mkdirSync(path.join(tree, 'internal'), { recursive: true }); fs.writeFileSync(path.join(tree, 'internal', 'APP_SURFACE.md'), ''); fs.symlinkSync(path.join(ROOT, 'devtools'), path.join(tree, 'devtools'));
  const EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts'), stub = require(path.join(EXT, 'tests', 'vscode_stub.js')).install(tree);
  require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } });
  await stub.reg.commandFns['codeFacts.review']();
  const shown = [...stub.reg.diags['code-facts-review'].m.entries()].flatMap(([f, ds]) => ds.map(d => path.relative(tree, f).split(path.sep).join('/') + ':' + (d.range.start.line + 1) + ':' + d.severity + ' ' + d.message)).sort();
  const wantShown = verb.rows.filter(x => x.File).map(x => x.File + ':' + Math.max(1, x.Line) + ':' + (/^(?:MOVE|DECLARE|BROKEN)$/.test(x.Verdict) ? 1 : 2) + ' ' + x.Kind + ' ' + x.Verdict + ': ' + x.What + (x.Do ? ' · ' + x.Do : '')).sort(), addonSame = shown.length > 0 && J(shown) === J(wantShown);
  say('  verb ' + J({ exit: cj1.status, rows: verb.rows.length, cli_same_as_lib: cliSame, md_rows: mdRows.length, md_same: mdSame, problems: shown.length, wanted: wantShown.length, addon_same: addonSame, ratchets_not_judged: notJudged }));
  if (!cliSame) say('  verb rows ' + rest(verb) + '\n  lib rows  ' + rest(m));
  reset();
  const saysSo = await RV.review({ root: tree, base: 'origin/main', refs: [], ratchets, kinds: [{ name: 'deaf', run: () => { throw new Error('this machine has no parser'); } }] }), throws = saysSo.rows.length === 1 && saysSo.rows[0].What === 'not judged: this machine has no parser' && saysSo.stats.kinds_not_judged === 1;

  // (3) the recorded range, in a clone that shares this repository's objects and holds only the files the parts read
  const [FROM, TO] = ['2867c7134', '8732e49ea'], here = c => { try { git(ROOT, 'cat-file', '-e', c + '^{commit}'); return true; } catch (e) { return false; } };
  let range = { state: PLANTED ? 'left_out' : 'not_here' };
  if (!PLANTED && here(FROM) && here(TO)) {
    if (keptCache) process.env.CODE_FACTS_CACHE = keptCache; else delete process.env.CODE_FACTS_CACHE;
    const cl = path.join(tmp, 'range'); cp.execFileSync('git', ['clone', '-q', '-s', '-n', ROOT, cl]); git(cl, 'sparse-checkout', 'set', '--no-cone', '*.js', '*.mjs', '*.html', '*.json', '*.sql', '/erp/ad_seed.db'); git(cl, 'checkout', '-q', '--detach', TO); git(cl, 'update-ref', 'refs/remotes/origin/main', TO);
    // every gated number with a baseline it cannot meet: each one is then a WORSE row that shows its value
    const doc = RT.load(path.join(cl, 'devtools', 'code-facts', 'ratchets.json')), own2 = path.join(cl, 'devtools', 'code-facts', 'ratchets.json'), open = path.join(tmp, 'open.json'); fs.writeFileSync(open, RT.serialize({ note: '', ratchets: doc.ratchets.filter(x => x.gate).map(x => Object.assign({}, x, { value: x.direction === 'up' ? 1e9 : -1, baseline: undefined, tolerance: 0 })) }));
    const numbers = rs => rs.map(x => (x.Name ? x.Name + ' ' + x.Baseline + ' -> ' + x.Now : x.What).split(' · ')[0]).sort().join(' · ');
    const r = await RV.review({ root: cl, base: FROM, all: true, ratchets: own2, kinds: RV.KINDS.concat([{ name: 'gate_numbers', run: c => RV.KINDS.find(k => k.name === 'ratchet').run(Object.assign({}, c, { all: false, ratchets: open })) }]) });
    say('  range ' + RV.line(r)); r.rows.filter(x => /^(?:table|writer|save|sql|global|ratchet|gate_numbers)$/.test(x.Kind) || /BROKEN|DECLARE|MOVE/.test(x.Verdict)).forEach(x => say('    ' + RV.COLS.slice(0, 5).map(k => String(x[k]).slice(0, 200)).join(' | ')));
    const g = await RT.gate({ root: cl, file: open, base: FROM }), a = numbers(r.rows.filter(x => x.Kind === 'gate_numbers')), b = numbers(g.rows); say('  range gate, from the review\'s own build: ' + a); say('  range gate, from the ratchets\' commands: ' + b);
    const sql = new Set(of(r, 'sql').filter(x => x.Verdict === 'LOOK').map(x => x.File + ':' + x.Line)), worse = new Set(of(r, 'ratchet').filter(x => x.Verdict === 'WORSE').map(x => x.What.split(' ')[0])), listed = (rev => (JSON.parse(git(ROOT, 'show', rev + ':' + SITES)).new || []).length);
    range = { state: 'judged', rows: r.rows.length, sql_wanted: ['erp/ad_shell_overlay.js:13', 'erp/ad_shell_overlay.js:18', 'erp/model_master.js:594'].filter(x => sql.has(x)).length, worse_wanted: ['f2_boot_bytes_erp', 'f2_boot_bytes_modeller', 'sustain_own_files_over_2000_lines', 'sustain_longest_own_file_lines'].filter(x => worse.has(x)).length, worse: worse.size,
      to_do: r.stats.by_verdict.BROKEN || 0, saves: of(r, 'save').length, saves_listed_by_the_range: listed(TO) - listed(FROM), gate_same: !!a && a === b, gate_numbers: g.rows.length, not_judged: r.stats.kinds_not_judged };
    say('  range ' + J(range));
  }
  const rangeOk = range.state === 'judged' && range.sql_wanted === 3 && range.worse_wanted === 4 && range.to_do === 0 && range.saves === range.saves_listed_by_the_range && range.gate_same && range.not_judged === 0;

  const T = { type: 'boolean', const: true };
  const W = Witness('REVIEW').population(() => rows)
    .schema({ type: 'object', required: ['case', 'same', 'says'], properties: { same: T, says: T } })
    .invariant('each planted change gives its rows at their lines, and no other row', rs => rs.every(r => r.same && r.says))
    .invariant('every kind of the table was planted and caught', () => RV.KINDS.every(k => kinds.has(k.name)))
    .invariant('the field, writer and ratchet rows equal the parts they come from', () => partsOk && manyKinds)
    .invariant('the terminal verb, its Markdown and the Problems list hold the same rows', () => cliSame && mdSame && addonSame)
    .invariant('a part that cannot answer says so in a row', () => throws && notJudged > 0)
    .invariant('red: a comparison of file and function names says nothing of a changed statement', () => redBlind === redCases && redCases === 2)
    .redControl(rs => { rs[2].same = false; return rs; });
  if (range.state === 'judged') W.invariant('the recorded range gives what its hand review gave', () => rangeOk);
  const res = W.run(say);
  const ok = res.fail === 0, verdict = !ok ? 'FAIL' : range.state !== 'judged' ? 'INCONCLUSIVE' : 'PASS';
  say('§REVIEW_W kinds=' + kinds.size + '/' + RV.KINDS.length + ' rows=' + m.rows.length + ' same_as_parts=' + Object.values(parts).filter(Boolean).length + '/3 planted=' + rows.length + ' caught=' + rows.filter(r => r.same && r.says).length + '/' + rows.length + ' md_same=' + (mdSame ? 'Y' : 'N') + ' addon_same=' + (addonSame ? 'Y' : 'N') + ' quiet_on_main=' + (rows[0].same && rows[1].same ? 'Y' : 'N') +
    ' says_not_judged=' + (throws && notJudged ? 'Y' : 'N') + ' range=' + (range.state === 'judged' ? 'sql:' + range.sql_wanted + '/3,worse:' + range.worse_wanted + '/4,broken:' + range.to_do + ',saves:' + range.saves + ',gate_numbers:' + (range.gate_same ? range.gate_numbers + '_same' : 'DIFFER') : range.state) + ' red=' + redBlind + '/' + redCases + ' verdict=' + verdict);
  fs.rmSync(tmp, { recursive: true, force: true }); process.exitCode = verdict === 'PASS' ? 0 : verdict === 'FAIL' ? 1 : 2;
})().catch(e => { console.log('§REVIEW_W verdict=FAIL threw: ' + (e && e.stack || e)); fs.rmSync(tmp, { recursive: true, force: true }); process.exitCode = 1; });
