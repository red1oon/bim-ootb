#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODE-DICT-FACTS (bim-compiler prompts/JASAD_ROADMAP.md T1, T2).
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_FACTS … verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "a storey's floor level is computed in five places, none naming the others, and a session about to write a sixth has no
//   way to learn it": the @answers tags must be read exactly, one owner kept per fact, and the other producers shown where a reader stands.
// PROVES: scripts/lib/code_answers.js, devtools/code-facts/facts.js, scripts/gen_code_dict.js T1, viewer/questions.json
// POPULATION: every @answers tag of the app files, the fact rows of the four questions.json, and planted scratch trees.
// Independent sides: a hand list (file, function, role) with the line found by a plain text read; a text count of tag lines; the text of each owner file; the terminal
//   (`code-facts q @answers … --json`, `code-facts context …`, spawned).
// RED CONTROLS: a reader that takes tags by a regex over the whole text takes the one in the string; a contract that ignores the question kind passes the undeclared file;
//   a dictionary without the fact tables names no producer; the contract kit's row sabotage.
// No browser, no building DB. Builds the four-app dictionary once (heavy), or reads one: --dict <file> (built from THIS tree).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract');
const gen = require('../gen_code_dict.js'), CA = require('../lib/code_answers.js'), F = require('../../devtools/code-facts/facts.js');
const ROOT = paths.ootb(), EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts'), lines = [], say = l => { lines.push(l); console.log(l); };
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FACT = 'storey floor level';
// read in the text of the five files, 2026-12-25
const HAND = [['viewer/schedule_author.js', '_chooseStoreyDatum', 'owner'], ['viewer/section_cut.js', 'detectStoreys', 'asks'], ['viewer/ifc_declared_storeys.js', 'read', 'states'],
  ['viewer/lib/level_deriver.js', 'buildGrid', 'derives'], ['viewer/lib/room_walker.js', 'compileRooms', 'derives']];

const FIX = {
  'viewer/zz_owner.js': '/** The zz level.\n *  @answers {owner} zz level — the one others call */\nfunction zzOwner() { return 1; }\nfunction zzWrite(db) { db.run("CREATE TABLE zz_t (a, b)"); db.run("INSERT INTO zz_t (a, b) VALUES (1, 2)"); }\n',
  'viewer/zz_shapes.js': 'var api = {};\n/** @answers {asks} zz level */\napi.askIt = function () { return zzOwner(); };\n/**\n * @answers {states} zz level — read, not computed\n */\nconst zzStates = () => 2;\n',
  'viewer/zz_string.js': 'var help = "/** @answers {owner} zz level */ function f";\nfunction afterString() { return `\n * @answers {derives} zz level — text\n`; }\n',
  'viewer/zz_loose.js': '/** @answers {derives} zz level — above a variable */\nvar x = 1;\nfunction later() { return x; }\n// @answers {derives} zz level — a line comment\nfunction lineOnly() {}\n/** @answers {judge} zz level */\nfunction badRole() {}\n',
  'viewer/questions.json': JSON.stringify({ app: 'viewer', schema: 1, questions: [
    { question: 'answers zz level', means: 'The zz.', owner: 'viewer/zz_owner.js zzOwner', owners: ['viewer/zz_owner.js', 'viewer/zz_shapes.js'], data: [{ column: 'zz_t.a', means: 'the zz now', was: [{ until: 'v2', means: 'the zz middle' }] }, { column: 'zz_t.b', means: 'never changed' }] },
    { question: 'answers zz open', means: 'Nobody owns it yet.', owners: ['viewer/zz_shapes.js'] }, { question: 'writes zz_t', owners: ['viewer/zz_owner.js'] }] }),
};
const made = [];   // every temp folder, removed at the end
function scratch(files) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cffacts-')); made.push(tmp);
  for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.join(tmp, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), text); }
  cp.execFileSync('git', ['-C', tmp, 'init', '-q']); cp.execFileSync('git', ['-C', tmp, 'add', '-A']); return tmp;
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cffactsdb-')); made.push(tmp);
  const SQL = await require(paths.nodeModule('sql.js'))();
  const rowsOf = db => (sql, p) => { const r = db.exec(sql, p || []); return r[0] ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) : []; };
  const pass = (ok, text) => { say(`  ${ok ? 'PASS' : 'FAIL'} ${text}`); return !!ok; };

  // ── planted trees ──
  const build = files => gen.build({ root: scratch(files), app: 'viewer', refs: [] });
  const judge = b => gen.judgeWriters(b, gen.declaredWriters(gen.readQuestions(b.root, 'viewer').doc), 'viewer');
  const fx = await build(FIX), got = fx.answers.map(a => [a.file, a.line, a.role, a.fn, a.note].join('|')).sort();
  const want = ['viewer/zz_owner.js|2|owner|zzOwner|the one others call', 'viewer/zz_shapes.js|2|asks|api.askIt|', 'viewer/zz_shapes.js|5|states|zzStates|read, not computed'];
  const p1 = pass(JSON.stringify(got) === JSON.stringify(want), 'P1 planted tags read: ' + got.join(' · ') + ' (a tag in a string, in a template, above a variable, in a line comment: no row)');
  const p2 = pass(fx.badAnswers.length === 2 && fx.badAnswers.some(b => b.line === 1 && /precedes no named function/.test(b.why)) && fx.badAnswers.some(b => b.line === 6 && /unknown role/.test(b.why)), 'P2 a doc tag that is not read is listed with its reason: ' + fx.badAnswers.map(b => b.file + ':' + b.line + ' ' + b.why).join(' · '));
  const byRegex = [...FIX['viewer/zz_string.js'].matchAll(/@answers \{(\w+)\} ([a-z ]+)/g)].length;
  const red1 = pass(byRegex === 2 && !fx.answers.some(a => a.file === 'viewer/zz_string.js'), `red: a regex over the whole text takes ${byRegex} tags from the string file, the reader 0`);

  const J0 = judge(fx), p3 = pass(J0.facts.pairs.length === 3 && J0.facts.pairs.every(p => p.declared) && !J0.facts.seconds.length && J0.facts.undecided.join() === 'zz open', 'P3 the clean tree: 3 declared producers, no second owner, owner undecided: ' + J0.facts.undecided.join());
  const undecl = judge(await build(Object.assign({}, FIX, { 'viewer/zz_sixth.js': '/** @answers {derives} zz level — I did not know */\nfunction sixth() {}\n' })));
  const said = CA.findings(undecl.facts).filter(l => /^FAIL UNDECLARED producer: viewer\/zz_sixth\.js:1 sixth answers "zz level", already answered by viewer\/zz_owner\.js zzOwner: call it, or add /.test(l));
  const undeclaredCaught = pass(said.length === 1 && undecl.facts.pairs.filter(p => !p.declared).length === 1, 'P4 a tagged function in an undeclared file is caught, the owner named: ' + (said[0] || CA.findings(undecl.facts).join(' | ')));
  const red2 = pass(undecl.pairs.length > 0 && undecl.pairs.every(p => p.declared) && !undecl.newTables.length, 'red: a contract that reads only "writes <table>" passes that tree');
  const two = judge(await build(Object.assign({}, FIX, { 'viewer/zz_shapes.js': FIX['viewer/zz_shapes.js'].replace('{asks}', '{owner}') })));
  const p5 = pass(two.facts.seconds.length === 1 && CA.findings(two.facts).some(l => /^FAIL SECOND OWNER: zz level: /.test(l) && l.includes('zz_owner.js zzOwner') && l.includes('zz_shapes.js api.askIt')), 'P5 a second {owner} is refused: ' + two.facts.seconds.join());
  const gone = judge(await build(Object.assign({}, FIX, { 'viewer/zz_owner.js': FIX['viewer/zz_owner.js'].replace(/zzOwner/g, 'renamed').replace('{owner}', '{asks}') })));
  const p6 = pass(gone.facts.gone.join() === 'zz level: viewer/zz_owner.js zzOwner', 'P6 a fact row whose owner function is gone is listed: ' + gone.facts.gone.join());

  // T2: what a column means now and meant before
  const CD = require(path.join(EXT, 'lib', 'code_dict.js')), link = (abs, line) => 'file://' + abs + '#L' + line, fdb = path.join(tmp, 'fixture.db');
  await gen.writeDb(fx, fdb); process.env.CODE_FACTS_DICT = fdb; const fst = await CD.open(ROOT);
  const fo = CD.ask(fst, 'facts-of', ['zz_t']), hz = CD.hover(fst, fst.tables.get('zz_t'), link), cell = c => (fo.rows || []).find(r => r.ColumnName === c) || {};
  const p7 = pass(fo.ok && fo.rows.length === 2 && cell('zz_t.a').Was === 'until v2: the zz middle' && cell('zz_t.a').Means === 'the zz now' && !cell('zz_t.b').Was && (hz.match(/meant before/g) || []).length === 1 && hz.includes('- meant before: until v2: the zz middle'),
    'P7 a column whose meaning changed says so in @facts-of and in the hover, the other column does not');
  fst.close();

  // ── the tree itself ──
  let dict = arg('--dict') ? path.resolve(arg('--dict')) : null;
  if (!dict) { dict = path.join(tmp, 'code_facts.db'); const res = await gen.buildAll({ root: ROOT }); await gen.writeDb(res, dict); say(gen.statLine(res)); }
  process.env.CODE_FACTS_DICT = dict; const db = new SQL.Database(fs.readFileSync(dict)), hand = rowsOf(db);
  const T = hand('SELECT * FROM CF_Answer'), facts = hand('SELECT * FROM CF_Fact'), tagged = T.filter(a => a.Source === 'tag');
  const lineOf = (file, role) => read(file).split('\n').findIndex(l => l.includes('@answers {' + role + '} ' + FACT)) + 1;
  const pop = HAND.map(([file, fn, role]) => ({ file, fn, role, line: lineOf(file, role), rows: tagged.filter(a => a.Fact === FACT && a.File === file && a.FunctionName === fn && a.Role === role && a.Line === lineOf(file, role)).length }));
  const appFiles = hand('SELECT DISTINCT File FROM CF_Module').map(m => m.File);
  const textTags = appFiles.reduce((n, f) => n + read(f).split('\n').filter(l => /^\s*(?:\/\*\*|\*)\s*@answers \{/.test(l)).length, 0);
  const Row = { type: 'object', required: ['file', 'fn', 'role', 'line', 'rows'], properties: { file: { type: 'string', pattern: '\\.js$' }, fn: { type: 'string', minLength: 1 }, role: { type: 'string', enum: CA.ROLES }, line: { type: 'integer', minimum: 1 }, rows: { type: 'integer' } } };
  const w = Witness('CODE_DICT_FACTS').population(() => pop).schema(Row)
    .invariant('S1 each hand row (file, line, role, function) is one CF_Answer row', rs => rs.every(r => r.rows === 1))
    .invariant('S1 the tag rows of the dictionary = the tag lines of the text', () => tagged.length === textTags && textTags > 0)
    .redControl(rs => { rs[0].rows = 0; return rs; }).run(say);
  // S2 every fact row names an owner that is a function of its file, by the file's own text
  const factText = CA.APPS.flatMap(a => JSON.parse(read(a + '/questions.json')).questions.filter(q => /^answers /.test(q.question)));
  const owned = factText.filter(q => q.owner), found = owned.filter(q => { const [f, fn] = q.owner.split(' '); return new RegExp('^\\s*(?:async )?function ' + fn.replace(/\$/g, '\\$') + '\\(', 'm').test(read(f)); });
  for (const q of owned.filter(x => !found.includes(x))) say('  S2 owner not in the text: ' + q.question + ' <- ' + q.owner);
  const s2 = pass(facts.length === factText.length && owned.length > 0 && found.length === owned.length && facts.filter(f => f.Status === 'owner').length === owned.length, `S2 facts=${facts.length}, each row's owner is a function in its file's text: ${found.length}/${owned.length}`);
  const untagged = T.filter(a => a.Source === 'row').map(a => a.File + ' ' + (a.FunctionName || '(file)') + ' [' + a.Fact + ']');
  say(`  producers a fact row names that carry no tag (for their lanes): ${untagged.length}: ` + untagged.join(' · '));

  // S3 the lens rows = `q @answers`, through the provider extension.js registers
  const cli = a => cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), ...a], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, env: Object.assign({}, process.env, { CODE_FACTS_DICT: dict }) });
  let term = []; try { term = JSON.parse(cli(['q', '@answers', FACT, '--json']).stdout); } catch (e) { say('  S3 the terminal gave no JSON: ' + e.message); }
  const { reg, restore } = require(path.join(EXT, 'tests', 'vscode_stub')).install(ROOT), ctx = { subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } };
  const api = require(path.join(EXT, 'extension.js')).activate(ctx), st = await api.whenDict();
  const docOf = file => { const L = read(file).split('\n'); return { uri: { fsPath: path.join(ROOT, file) }, getText: () => L.join('\n'), lineAt: i => ({ text: L[i] || '' }), lineCount: L.length }; };
  const lensOf = file => reg.lens[0].p.provideCodeLenses(docOf(file)).filter(l => /^answers: /.test(l.command.title));
  const place = r => r.File + (r.Line ? ':' + r.Line : '') + (r.FunctionName ? ' ' + r.FunctionName : ''), termRows = term.map(r => '{' + r.Role + '} ' + place(r) + (r.Note ? ' — ' + r.Note : ''));
  const owner = HAND[0][0] + ' ' + HAND[0][1];
  const lensOk = HAND.map(([file, fn]) => { const ls = lensOf(file).filter(l => l.command.title.includes(FACT)), l = ls[0];
    return ls.length === 1 && l.command.title === 'answers: ' + FACT + ' · ' + (term.length - 1) + ' other producers · owner ' + owner && docOf(file).lineAt(l.range.start.line).text.includes(fn) &&
      JSON.stringify(l.command.tooltip.split('\n').slice(1)) === JSON.stringify(termRows) && JSON.stringify(l.command.arguments) === JSON.stringify(['answers', [FACT]]); });
  const asked = await reg.commandFns['codeFacts.askSaved']('answers', [FACT], false);
  const lensSame = pass(term.length >= HAND.length && lensOk.every(Boolean) && JSON.stringify(asked.rows) === JSON.stringify(term) && lensOf('viewer/scene.js').length === 0,
    `S3 lens above ${lensOk.filter(Boolean).length}/${HAND.length} functions, its rows = q @answers (${term.length}) = what Enter lists; a file with no tag gets none`);

  // S4 the end of the chain: what the session of #4307 lacked
  const RW = new RegExp('viewer/lib/room_walker\\.js:' + pop[4].line + ' compileRooms'), LD = 'viewer/lib/level_deriver.js', ldL = read(LD).split('\n'), at = ldL.findIndex(l => /FROM storey_elevation/.test(l));
  const hv = at < 0 ? '' : reg.hover.map(h => { try { return h.p.provideHover(docOf(LD), { line: at, character: ldL[at].indexOf('FROM storey_elevation') + 7 }); } catch (e) { return null; } }).filter(Boolean).map(h => h.contents.value).join('\n');
  const hoverNames = hv.includes('carries the fact *' + FACT + '*: owner `' + owner + '`, ' + term.length + ' producers') && RW.test(hv);
  const blockOf = t => { const i = String(t).indexOf('## ANSWERS'); return i < 0 ? '' : t.slice(i, t.indexOf('\n## ', i + 5)); };
  const cx = blockOf(cli(['context', 'viewer/section_cut.js']).stdout), lib = F.contextLines(st.Query, 'viewer/section_cut.js');
  const contextSame = pass(RW.test(cx) && lib.length >= HAND.length + 1 && lib.every(l => cx.includes(l)) && hoverNames, `S4 the end of the chain: code-facts context viewer/section_cut.js names room_walker.js compileRooms=${RW.test(cx)} (its block = the lib's ${lib.length} lines) · the hover on storey_elevation names it=${hoverNames}`);
  const spat = CD.ask(st, 'facts-of', ['spatial_structure']), was = (spat.rows || []).filter(r => r.ColumnName === 'spatial_structure.center_z');
  const s5 = pass(was.length === 1 && was[0].WhereText === "guid LIKE 'STC_%'" && /mid-height/.test(was[0].Was) && /base/.test(was[0].Means), 'S5 @facts-of spatial_structure: center_z means ' + (was[0] ? was[0].Means + ' · was ' + was[0].Was : '(no row)'));
  // red: the dictionary as it was before T1 names nobody, and says why
  const old = new SQL.Database(fs.readFileSync(dict)); ['CF_Answer', 'CF_Fact', 'CF_FactData'].forEach(t => old.run('DROP TABLE ' + t)); const oldFile = path.join(tmp, 'old.db'); fs.writeFileSync(oldFile, Buffer.from(old.export())); old.close();
  process.env.CODE_FACTS_DICT = oldFile; const ost = await CD.open(ROOT), oh = CD.hover(ost, ost.tables.get('storey_elevation'), link), FC = require(path.join(EXT, 'lib', 'file_context.js')), oc = blockOf(FC.build(ROOT, 'viewer/section_cut.js', { fields: null, tagIndex: null, dict: ost, extraLogDirs: [] }).text); ost.close();
  const red3 = pass(oh.length > 0 && !/carries the fact/.test(oh) && !/compileRooms/.test(oc) && /INCONCLUSIVE: the Code Dictionary is older than the @answers tables/.test(oc), 'red: on a dictionary without the fact tables neither the hover nor the block names the producers, and the block says why');

  ctx.subscriptions.forEach(d => { try { d.dispose(); } catch (e) { /* stub */ } }); if (restore) restore(); db.close();
  const planted = [p1, p2, p3, p5, p6, p7], reds = [red1, red2, red3, w.lines.some(l => /PASS redControl-detected/.test(l))], same = pop.filter(r => r.rows === 1).length;
  const verdict = !tagged.length ? 'INCONCLUSIVE' : w.fail === 0 && s2 && s5 && lensSame && contextSame && undeclaredCaught && planted.every(Boolean) && reds.every(Boolean) ? 'PASS' : 'FAIL';
  say(`§CODE_DICT_FACTS facts=${facts.length} tagged=${tagged.length} owners=${facts.filter(f => f.Status === 'owner').length} undecided=${facts.filter(f => f.Status === 'owner undecided').length} derives=${tagged.filter(a => a.Role === 'derives').length} same_as_hand=${same}/${HAND.length} undeclared_caught=${undeclaredCaught ? 'Y' : 'N'} lens_same=${lensSame ? 'Y' : 'N'} context_same=${contextSame ? 'Y' : 'N'} planted=${planted.filter(Boolean).length}/${planted.length} red=${reds.filter(Boolean).length}/${reds.length} verdict=${verdict}`);
  if (arg('--log')) fs.writeFileSync(arg('--log'), lines.join('\n') + '\n');
  made.forEach(d => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* temp */ } });
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); console.log('§CODE_DICT_FACTS verdict=FAIL (the witness threw)'); process.exit(1); });
