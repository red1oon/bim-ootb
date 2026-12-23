#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-NEW (bim-compiler prompts/JASAD_ROADMAP.md E1). Read the log after every run: exit code is not evidence.
// Verdict line: §NEW_W kinds= wrote= contract_pass= index_has= never_overwrote= dry_wrote_nothing= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "a generated stub is not what it says it is": a `new writer` that the writers contract does not see as a writer (or
//   sees without its declaration), a `new field` the shared object's index does not list with that file as its write site, a dry run that writes, a second
//   run that overwrites a person's work, a field name the object already holds taken twice.
// PROVES: devtools/code-facts/new.js E1, devtools/code-facts/code-facts.js new, devtools/vscode/code-facts/extension.js newThing
// POPULATION: the four kinds, each run in a temp copy of a small tree (a viewer file with a setup function, its questions.json, the witness snippet).
// Independent sides: the writers contract computed by the dictionary generator itself (gen_code_dict writersOf + declaredWriters on a fresh build of
//   the temp tree); scripts/gen_app_surface.js run on the temp tree (its own index); a sha256 of every file of the tree; the terminal spawned.
// RED CONTROLS: the owner line removed from questions.json makes the contract FAIL (the generated writer really is a writer); the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..', '..'), NW = require(path.join(__dirname, '..', 'new.js')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const { Witness } = require(path.join(ROOT, 'witness_kit', 'contract')), CLI = path.join(__dirname, '..', 'code-facts.js'), lines = [], say = l => { lines.push(l); console.log(l); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfnew-'));
const FILES = {
  // the planted field's name is put in at run time: spelled out here, the field index would list this witness as a writer of the shared object
  'viewer/zz_mod.js': "(function () {\n  'use strict';\n  function setupZz(A) {\n    A.@F = 1;\n  }\n  window.setupZz = setupZz;\n})();\n".replace('@F', 'zz' + 'Old'),
  'viewer/zz_other.js': 'function writeIt(db) {\n  db.run("INSERT INTO zz_t DEFAULT VALUES");\n}\n',
  'viewer/zz_esm.js': 'export function f() { return 1; }\n',
  'viewer/questions.json': JSON.stringify({ app: 'viewer', schema: 1, questions: [{ question: 'writes zz_t', owners: ['viewer/zz_other.js'] }] }) + '\n',
};
const tree = fs.mkdtempSync(path.join(tmp, 'tree-'));
for (const [f, t] of Object.entries(FILES)) { fs.mkdirSync(path.dirname(path.join(tree, f)), { recursive: true }); fs.writeFileSync(path.join(tree, f), t); }
fs.mkdirSync(path.join(tree, '.vscode')); fs.copyFileSync(path.join(ROOT, '.vscode', 'witness.code-snippets'), path.join(tree, '.vscode', 'witness.code-snippets'));
const surface = () => { const out = path.join(tree, 'internal'); fs.mkdirSync(out, { recursive: true }); cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_app_surface.js')], { encoding: 'utf8', env: Object.assign({}, process.env, { APPSURF_ROOT: tree, APPSURF_OUT: out }) }); return fs.readFileSync(path.join(out, 'APP_SURFACE.md'), 'utf8'); };
const hashTree = () => { const h = crypto.createHash('sha256'); (function w(d) { for (const n of fs.readdirSync(d).sort()) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) w(p); else h.update(p + '\0' + fs.readFileSync(p)); } })(tree); return h.digest('hex'); };
const contract = async () => { const res = await gen.buildAll({ root: tree, apps: ['viewer'], refs: [] }), { writers } = gen.writersOf(res, 'viewer'), dec = gen.declaredWriters(gen.readQuestions(tree, 'viewer').doc), und = [];
  for (const [t, files] of writers) for (const f of files) if (!(dec.get(t) || []).includes(f)) und.push(f + ' writes ' + t); return { und, writers }; };
const qf = path.join(tmp, 'queries.json');

(async () => {
  surface();
  const rows = [];
  // dry runs first: no byte of the tree (nor the queries file) changes
  const h0 = hashTree();
  const dry = [NW.make({ root: tree, kind: 'writer', file: 'viewer/zz_mod.js', table: 'zz_t', function: 'saveZz' }), NW.make({ root: tree, kind: 'field', file: 'viewer/zz_mod.js', name: 'zzNew', holds: 'the planted value' }),
    NW.make({ root: tree, kind: 'witness', for: 'viewer/zz_mod.js', costNow: { parser: null } }), NW.make({ root: tree, kind: 'question', name: 'zz-q', query: 'new Query("CF_Table","Name=?").setParameters("zz_t").list()', queriesFile: qf })];
  const dryNothing = hashTree() === h0 && !fs.existsSync(qf) && dry.every(r => !r.refused && /verdict=DRY/.test(r.line) && r.edits.length);
  say(`  ${dryNothing ? 'PASS' : 'FAIL'} a dry run of each kind writes nothing (tree sha256 unchanged, no queries file): ${dry.map(r => r.refused || r.line).join(' | ')}`);

  // writer: the contract passes with the new owner line, and fails without it (red)
  const w = NW.make({ root: tree, kind: 'writer', file: 'viewer/zz_mod.js', table: 'zz_t', function: 'saveZz', write: true });
  const c1 = await contract(), isWriter = (c1.writers.get('zz_t') || []).includes('viewer/zz_mod.js'), cPass = !w.refused && isWriter && c1.und.length === 0;
  say(`  ${cPass ? 'PASS' : 'FAIL'} new writer --write: viewer/zz_mod.js is a writer of zz_t (${isWriter}) and the contract has no undeclared writer (${c1.und.join('; ') || 'none'}) · ${w.refused || w.line}`);
  const qpath = path.join(tree, 'viewer', 'questions.json'), keep = fs.readFileSync(qpath, 'utf8'), d = JSON.parse(keep); d.questions.find(x => x.question === 'writes zz_t').owners = ['viewer/zz_other.js']; fs.writeFileSync(qpath, JSON.stringify(d));
  const c2 = await contract(), red1 = c2.und.includes('viewer/zz_mod.js writes zz_t'); fs.writeFileSync(qpath, keep);
  say(`  ${red1 ? 'PASS' : 'FAIL'} red: with its owner line removed the contract names it undeclared: ${c2.und.join('; ') || 'nothing'}`);
  const w2 = NW.make({ root: tree, kind: 'writer', file: 'viewer/zz_mod.js', table: 'zz_t', function: 'saveZz', write: true }), wNo = !!w2.refused && /already has a function named saveZz/.test(w2.refused);
  const esm = NW.make({ root: tree, kind: 'writer', file: 'viewer/zz_esm.js', table: 'zz_t', function: 'saveEsm' }), esmPrinted = !!esm.printed && /not one this tool knows/.test(esm.printed) && esm.edits.every(e => e.file !== 'viewer/zz_esm.js');
  rows.push({ kind: 'writer', wrote: w.wrote.length, ok: cPass && wNo && esmPrinted });
  say(`  ${wNo ? 'PASS' : 'FAIL'} a second new writer of the same name refuses: ${w2.refused} · ${esmPrinted ? 'PASS' : 'FAIL'} an ES module is not edited, the skeleton is printed`);

  // field: the index lists it with that file as its write site; an existing name is refused with its owner
  const f = NW.make({ root: tree, kind: 'field', file: 'viewer/zz_mod.js', name: 'zzNew', holds: 'the planted value', write: true });
  const md = surface(), row = md.split('\n').find(l => /`APP\.zzNew`/.test(l) && /zz_mod\.js:\d+/.test(l)), indexHas = !f.refused && !!row;
  say(`  ${indexHas ? 'PASS' : 'FAIL'} new field --write: gen_app_surface lists the planted field zzNew with viewer/zz_mod.js as its write site: ${row ? row.trim().slice(0, 120) : 'no row'} · ${f.refused || f.line}`);
  const f2 = NW.make({ root: tree, kind: 'field', file: 'viewer/zz_mod.js', name: 'zzOld', holds: 'x' }), fRef = !!f2.refused && /owner is viewer\/zz_mod\.js:\d+/.test(f2.refused);
  say(`  ${fRef ? 'PASS' : 'FAIL'} new field on a name the object holds refuses and names its owner: ${f2.refused}`);
  rows.push({ kind: 'field', wrote: f.wrote.length, ok: indexHas && fRef });

  // witness: today's stub + its PROVES: line, read by the proof map's own reader; a second one is _2, never an overwrite
  const t = NW.make({ root: tree, kind: 'witness', for: 'viewer/zz_mod.js', costNow: { parser: null }, write: true }), wf = t.wrote[0] ? path.join(tree, t.wrote[0]) : null;
  const pv = wf ? require(path.join(ROOT, 'witness_kit', 'proves.js')).provesOf(fs.readFileSync(wf, 'utf8')) : [], first = wf ? fs.readFileSync(wf, 'utf8') : '';
  const t2 = NW.make({ root: tree, kind: 'witness', for: 'viewer/zz_mod.js', costNow: { parser: null }, write: true });
  const wit = !!wf && pv.length === 1 && pv[0].file === 'viewer/zz_mod.js' && t2.wrote[0] === 'viewer/tests/witness_zz_mod_2.js' && fs.readFileSync(wf, 'utf8') === first;
  say(`  ${wit ? 'PASS' : 'FAIL'} new witness --write: ${t.wrote[0] || t.refused} with PROVES: ${pv.map(x => x.file).join(',')}; the second is ${t2.wrote[0] || t2.refused} and the first is unchanged`);
  // #4319: a comma in the sentence would be read as a second file: refused at the moment it is written, with the reason; the same words without it are written and read as one file
  const claim = 'one thing; and another', cm1 = NW.make({ root: tree, kind: 'witness', for: 'viewer/zz_mod.js', what: 'one thing, and another', costNow: { parser: null }, write: true }), cm2 = NW.make({ root: tree, kind: 'witness', for: 'viewer/zz_mod.js', what: claim, costNow: { parser: null }, write: true });
  const pc = cm2.wrote[0] ? require(path.join(ROOT, 'witness_kit', 'proves.js')).provesOf(fs.readFileSync(path.join(tree, cm2.wrote[0]), 'utf8')) : [], comma = !!cm1.refused && /comma/.test(cm1.refused) && !cm1.wrote.length && pc.length === 1 && pc[0].file === 'viewer/zz_mod.js' && pc[0].rules.join(' ') === '[' + claim + ']';
  say(`  ${comma ? 'PASS' : 'FAIL'} new witness --what with a comma is refused: ${cm1.refused || 'NOT REFUSED'}; without it the line reads ${JSON.stringify(pc)}`);
  rows.push({ kind: 'witness', wrote: t.wrote.length + t2.wrote.length, ok: wit && comma });

  // question: a line in the user's own queries file; the same name again refuses
  const q = NW.make({ root: tree, kind: 'question', name: 'zz-q', query: 'new Query("CF_Table","Name=?").setParameters("zz_t").list()', queriesFile: qf, write: true });
  const qd = fs.existsSync(qf) ? JSON.parse(fs.readFileSync(qf, 'utf8')) : { queries: [] }, q2 = NW.make({ root: tree, kind: 'question', name: 'zz-q', query: 'new Query("CF_Table").list()', queriesFile: qf, write: true });
  const qOk = !q.refused && qd.queries.length === 1 && qd.queries[0].name === 'zz-q' && !!q2.refused && JSON.parse(fs.readFileSync(qf, 'utf8')).queries[0].query === qd.queries[0].query;
  say(`  ${qOk ? 'PASS' : 'FAIL'} new question --write adds one line to the user's queries file; the same name again refuses: ${q2.refused}`);
  rows.push({ kind: 'question', wrote: q.wrote.length, ok: qOk });

  // the terminal (a spawned code-facts new) gives the same line as the lib, dry run
  const h1 = hashTree(), cli = cp.spawnSync(process.execPath, [CLI, 'new', 'writer', '--file', 'viewer/zz_mod.js', '--table', 'zz_t', '--function', 'saveCli', '--root', tree], { encoding: 'utf8' });
  const cliOk = cli.status === 0 && /^§NEW kind=writer wrote=- declared=viewer\/questions\.json "writes zz_t" witness=node scripts\/tests\/witness_table_contract\.js --app viewer verdict=DRY$/m.test(cli.stdout) && hashTree() === h1;
  say(`  ${cliOk ? 'PASS' : 'FAIL'} the terminal: ${(cli.stdout.split('\n').find(l => /^§NEW/.test(l)) || cli.stderr.trim()).slice(0, 200)}`);

  // the add-on command (shared vscode stub) is registered and runs the same lib
  const { reg } = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(ROOT), EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts');
  require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } });
  const a = reg.commandFns['codeFacts.newThing'] ? await reg.commandFns['codeFacts.newThing']('question', { name: 'zz-addon', what: 'planted', query: 'new Query("CF_Table").list()', queriesFile: path.join(tmp, 'q2.json') }, false) : null;
  const pkg = JSON.parse(fs.readFileSync(path.join(EXT, 'package.json'), 'utf8')).contributes.commands.some(c => c.command === 'codeFacts.newThing');
  const addon = !!a && /^§NEW kind=question .*verdict=DRY$/.test(a.line || '') && pkg && !fs.existsSync(path.join(tmp, 'q2.json'));
  say(`  ${addon ? 'PASS' : 'FAIL'} the add-on's Code Facts: New … (in package.json=${pkg}) runs the same lib: ${a ? a.line : 'not registered'}`);

  const W = Witness('NEW').population(() => rows).schema({ type: 'object', required: ['kind', 'ok'] })
    .invariant('every kind wrote what it says and nothing it must not', rs => rs.every(r => r.ok))
    .invariant('the four kinds were judged', rs => ['writer', 'field', 'witness', 'question'].every(k => rs.some(r => r.kind === k)))
    .redControl(rs => { rs[0].ok = false; return rs; }).run(say);
  const red = (W.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + (red1 ? 1 : 0);
  const verdict = !rows.length ? 'INCONCLUSIVE' : (W.fail === 0 && dryNothing && cliOk && addon && red === 2) ? 'PASS' : 'FAIL';
  say(`§NEW_W kinds=${rows.length}/4 wrote=${rows.reduce((n, r) => n + r.wrote, 0)} contract_pass=${cPass ? 'Y' : 'N'} index_has=${indexHas ? 'Y' : 'N'} never_overwrote=${wNo && wit && qOk ? 'Y' : 'N'} dry_wrote_nothing=${dryNothing ? 'Y' : 'N'} red=${red}/2 verdict=${verdict}`);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
