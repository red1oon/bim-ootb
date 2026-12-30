#!/usr/bin/env node
// WITNESS W-CODE-DICT-COMMON — common/, the shared files, is the Code Dictionary's fourth app (scripts/gen_code_dict.js, JASAD R1).
// Spec: bim-compiler prompts/JASAD_ROADMAP.md R1 (claims C1-C5; C6, C7 = R1 "Decided" 5 and 3; C8, C9 = R1b). Issues: bim-ootb #4308, #4318.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_COMMON … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "common/ belongs to no app, so its SQL is in no dictionary row, on no writers-contract line and in no
//   ratchet, and a table a shared file creates reads 'no such table' in the app that uses it (so the CREATE is restated there)".
// PROVES: scripts/gen_code_dict.js R1, devtools/code-facts/advise.js, common/questions.json
// POPULATION: every SQL statement of common/ (N from the code).
// Independent sides: C1 a hand list written from the text of five files (not from the generator's output) · C2 a plain read of the three
//   <app>/modules.json · C3 / C4 / C6 planted scratch trees.
// RED CONTROLS: a hand row moved by one line must miss · the scratch Viewer whose manifest does not list the shared file must NOT know its
//   table · the room routine's file with no owner in the manifest gives no row · the scratch tree without the planted writer has no undeclared one · the contract kit's row sabotage.
//   On the generator before R1 (--gen <that tree>/scripts/gen_code_dict.js) C1 and C3 fail.
// No browser, no building DB needed for the verdict.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const gen = require(arg('--gen') ? path.resolve(arg('--gen')) : '../gen_code_dict.js');
const AD = require('../../devtools/code-facts/advise.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const done = verdictLine => { say(verdictLine); if (arg('--log')) fs.writeFileSync(arg('--log'), lines.join('\n') + '\n'); process.exit(/verdict=PASS/.test(verdictLine) ? 0 : 1); };

// C1's independent side: "file:line table mode" as read in the text of five shared files (comm_store.js: its first ten statements)
const HAND = {
  'common/model_views.js': ['25 model_views DDL', '27 rvt_x_view DDL', '118 model_views W', '119 model_views W', '127 rvt_x_view W', '128 rvt_x_view W', '136 model_views R'],
  'common/room_outline.js': ['251 ifc_spaces R', '261 sqlite_master R', '263 ifc_spaces R', '266 sqlite_master R', '267 spatial_structure DDL', '271 spatial_structure DDL', '274 spatial_structure R', '275 spatial_structure R',
    '288 spatial_structure W', '291 spatial_structure W', '298 spatial_structure R', '307 spatial_structure W', '308 rel_contained_in_space W', '311 sqlite_master R', '311 rel_contained_in_space DDL', '312 rel_contained_in_space R',
    '315 elements_meta R', '315 element_transforms R', '316 rel_contained_in_space W'],
  'common/storey_raster_build.js': ['58 elements_meta R', '58 element_transforms R', '67 elements_meta R', '67 element_transforms R', '165 storey_walkable_raster W'],
  'common/ifc_grid_read.js': ['166 ifc_grid_axis DDL'],
  'common/comm/comm_store.js': ['39 cl_self DDL', '40 cl_op DDL', '42 cl_contender DDL', '43 cl_verdict DDL', '44 cl_fetched DDL', '45 cl_lane DDL', '46 cl_boxseq DDL', '47 cl_box DDL', '48 cl_box DDL', '49 cl_head_boxes DDL'],
};
const FIRST_ONLY = 'common/comm/comm_store.js';
const CREATE_LINE = /^.*db\.run\('CREATE TABLE IF NOT EXISTS model_views .*\n/m;

/** A scratch git tree holding `files` (rel -> text), everything `git add`ed. */
function scratch(files) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfcommon-'));
  for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.join(tmp, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), text); }
  cp.execFileSync('git', ['-C', tmp, 'init', '-q']); cp.execFileSync('git', ['-C', tmp, 'add', '-A']);
  return tmp;
}
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const manifest = list => JSON.stringify({ modules: Object.fromEntries(list.map(f => [f, {}])) });

(async () => {
  const res = await gen.buildAll({ root: ROOT });
  const common = (res.parts || []).find(p => p.app === 'common');
  if (!common || !common.stats.statements) done(`§CODE_DICT_COMMON files=${common ? common.stats.files : 0} with_sql=0 access_rows=0 verdict=${common ? 'INCONCLUSIVE (common/ holds no SQL: nothing was judged)' : 'FAIL (the generator has no app common)'}`);
  say(gen.statLine(common));
  const rows = common.access, withSql = new Set(rows.map(a => a.file)).size, writes = rows.filter(a => a.mode === 'W');

  // C1 the rows of five named files = the hand list
  const got = f => { const g = rows.filter(a => a.file === f).map(a => a.line + ' ' + a.table + ' ' + a.mode).sort((x, y) => parseInt(x, 10) - parseInt(y, 10)); return f === FIRST_ONLY ? g.slice(0, HAND[f].length) : g; };
  const same = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
  const c1rows = Object.keys(HAND).map(f => ({ file: f, rows: got(f).length, want: HAND[f].length, ok: same(got(f), HAND[f]) }));
  for (const r of c1rows.filter(x => !x.ok)) say(`  C1 ${r.file}: got ${JSON.stringify(got(r.file))}`);
  const w = Witness('CODE_DICT_COMMON').population(() => c1rows)
    .schema({ type: 'object', required: ['file', 'rows', 'want', 'ok'], properties: { file: { type: 'string', pattern: '^common/' }, rows: { type: 'integer', minimum: 1 }, want: { type: 'integer', minimum: 1 }, ok: { type: 'boolean' } } })
    .invariant('C1 the rows of the five named files equal the hand list', rs => rs.every(r => r.ok))
    .invariant('no common file failed to parse, and no statement is DIFF', () => common.parseErrors.length === 0 && common.stats.diff === 0)
    .redControl(rs => { rs[0].ok = false; return rs; }).run(say);
  const sameAsHand = c1rows.filter(r => r.ok).length;
  const red1 = !same(got('common/model_views.js'), HAND['common/model_views.js'].map(x => x.replace(/^136 /, '137 ')));

  // C2 LoadedBy = a plain read of the three manifests
  const plain = f => ['viewer', 'modeller', 'erp'].filter(a => read(a + '/modules.json').includes('"' + f + '"')).join(', ');   // the manifest's text names the file, whole
  const T = gen.tablesOf(res), mods = T.CF_Module.filter(m => m.App === 'common'), lbSame = mods.filter(m => m.LoadedBy === plain(m.File)).length, listed = mods.filter(m => m.LoadedBy).length;
  const c2 = mods.length > 0 && listed > 0 && listed < mods.length && lbSame === mods.length;
  for (const m of mods.filter(m => m.LoadedBy !== plain(m.File))) say(`  C2 differs ${m.File}: dictionary=[${m.LoadedBy}] manifests' text=[${plain(m.File)}]`);
  say(`  ${c2 ? 'PASS' : 'FAIL'} C2 LoadedBy = the three modules.json for ${lbSame}/${mods.length} common files (${listed} listed by an app, ${mods.length - listed} by none)`);

  // C3 a Viewer statement on model_views is EXACT with the restated CREATE removed (scratch copy)
  const overlay = read('viewer/grid_overlay.js'), cut = overlay.replace(CREATE_LINE, '');
  const viewerOf = async listedShared => {
    const t = scratch({ 'viewer/grid_overlay.js': cut, 'common/model_views.js': read('common/model_views.js'), 'viewer/modules.json': manifest(['viewer/grid_overlay.js'].concat(listedShared ? ['common/model_views.js'] : [])) });
    return (await gen.build({ root: t, app: 'viewer', refs: [] })).access.filter(a => a.table === 'model_views' && a.mode === 'W');
  };
  const known = await viewerOf(true), unknown = await viewerOf(false);
  const c3 = cut !== overlay && known.length >= 2 && known.every(a => a.certainty === 'EXACT');
  const red3 = unknown.length === known.length && unknown.length > 0 && unknown.every(a => a.certainty === 'UNKNOWN' && a.why === 'no_table');
  say(`  ${c3 ? 'PASS' : 'FAIL'} C3 the Viewer's ${known.length} writes of model_views, its own CREATE removed (${cut !== overlay ? 'removed' : 'NOT FOUND: no-op'}): ${known.map(a => a.certainty).join(', ')}`);
  say(`  ${red3 ? 'PASS' : 'FAIL'} red: the same copy whose manifest does not list common/model_views.js reads ${unknown.map(a => a.certainty + ' ' + a.why).join(', ')}`);

  // C4 a planted shared writer is UNDECLARED for the app common
  const q = gen.readQuestions(ROOT, 'common'), declared = gen.declaredWriters(q.doc);
  const judge = async extra => gen.judgeWriters(await gen.build({ root: scratch(Object.assign({ 'common/model_views.js': read('common/model_views.js') }, extra)), app: 'common', refs: [] }), declared, 'common');
  const base = await judge({}), planted = await judge({ 'common/zz_writer.js': 'function sneak(db) { db.run("DELETE FROM model_views WHERE source = ?", [1]); db.run("INSERT INTO zz_new_shared (a) VALUES (1)"); }\n' });
  const c4 = planted.pairs.some(p => !p.declared && p.table === 'model_views' && p.file === 'common/zz_writer.js') && planted.newTables.includes('zz_new_shared');
  const red4 = base.pairs.length > 0 && base.pairs.every(p => p.declared) && !base.newTables.length;
  say(`  ${c4 ? 'PASS' : 'FAIL'} C4 a planted common/zz_writer.js is named: a second writer of model_views and a new table`);
  say(`  ${red4 ? 'PASS' : 'FAIL'} red: without it the same copy has ${base.pairs.filter(p => !p.declared).length} undeclared of ${base.pairs.length} writer pairs`);
  const ct = cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'tests', 'witness_table_contract.js'), '--app', 'common'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const ctLine = String(ct.stdout).split('\n').find(l => l.startsWith('§TABLE_CONTRACT app=common')) || '§TABLE_CONTRACT app=common (no line)';
  say('  ' + ctLine);
  const contract = (/verdict=(\w+)/.exec(ctLine) || [, 'FAIL'])[1];

  // C5 advise answers on a common file; C7 the one-file run of an app file knows a shared file's table
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cfcommondb-')), 'code_facts.db'); await gen.writeDb(res, out);
  const SQL = await require(paths.nodeModule('sql.js'))(), Q = require('../../devtools/code-facts/query.js').on(new SQL.Database(fs.readFileSync(out)));
  const adv = await AD.advise({ root: ROOT, file: 'common/model_views.js', text: read('common/model_views.js'), Q, refs: [] });
  const advNew = await AD.advise({ root: ROOT, file: 'common/model_views.js', text: read('common/model_views.js') + 'function z(db) { db.run("INSERT INTO zz_new_shared (a) VALUES (1)"); }\n', Q, refs: [] });
  const c5 = !!adv.facts && adv.facts.access.length === HAND['common/model_views.js'].length && !/not a file of/.test(adv.why) && !adv.rows.some(r => r.Rule === 'undeclared-writer') && advNew.rows.some(r => r.Rule === 'undeclared-writer' && r.Table === 'zz_new_shared');
  say(`  ${c5 ? 'PASS' : 'FAIL'} C5 advise common/model_views.js reads ${adv.facts ? adv.facts.access.length : 0} rows (${adv.why || adv.rows.length + ' rows'}); a planted new table is warned`);
  const one = await AD.advise({ root: ROOT, file: 'viewer/grid_overlay.js', text: cut, Q, refs: [], rules: 'all' });
  const oneW = one.facts ? one.facts.access.filter(a => a.table === 'model_views' && a.mode === 'W') : [];
  const c7 = oneW.length === known.length && oneW.every(a => a.certainty === 'EXACT');
  say(`  ${c7 ? 'PASS' : 'FAIL'} C7 advise viewer/grid_overlay.js without its CREATE (one-file run, DDL of the listed shared files from the dictionary): ${oneW.map(a => a.certainty).join(', ') || one.why}`);

  // C6 a shared hand-written save counts only when the Viewer's or the Modeller's manifest lists the file
  const SAVE = 'function s(db, a) { db.run("DELETE FROM zz_s WHERE id = ?", [a]); }\n';
  const counted = async app => (await gen.build({ root: scratch({ 'common/zz_save.js': SAVE, [app + '/modules.json']: manifest(['common/zz_save.js']) }), app: 'common', refs: [] })).access.filter(gen.isHandRowSave).length;
  const n = [await counted('viewer'), await counted('modeller'), await counted('erp')], c6 = n.join() === '1,1,0';
  say(`  ${c6 ? 'PASS' : 'FAIL'} C6 a shared hand-written save counted when listed by viewer / modeller / erp: ${n.join(' / ')} (want 1 / 1 / 0)`);

  // C8 (JASAD R1b, bim-ootb #4318) a file under lib/ is read when its app's modules.json names its owner, and only then. The room routine, viewer/lib/room_walker.js, is
  //    judged in a scratch copy of the tree's own file with the owner named, and (red) with none
  const RW = 'viewer/lib/room_walker.js', own = {}; for (const a of ['viewer', 'modeller', 'erp']) for (const [f, m] of Object.entries(JSON.parse(read(a + '/modules.json')).modules)) if (f.startsWith(a + '/lib/') && m.owner && m.owner.length) own[f] = 1;
  const libRead = T.CF_Module.filter(m => /(?:^|\/)lib\//.test(m.File)).map(m => m.File).sort(), libFns = libRead.filter(f => res.functions.some(x => x.file === f)), vendored = libRead.filter(f => /three|sql-wasm|web-ifc|planegcs|\.min\./.test(f));
  const roomOf = async owner => { const t = scratch({ [RW]: read(RW), 'viewer/lib/three.module.js': 'function three() { console.log("§ZZ_THREE"); }\n', 'viewer/modules.json': JSON.stringify({ modules: { [RW]: { owner }, 'viewer/lib/three.module.js': { owner: '' } } }) }), b = await gen.build({ root: t, app: 'viewer' });
    return { files: b.modules.map(m => m.file), fns: b.functions.length, tags: new Set(b.tagSites.map(x => x.tag)), writes: b.access.filter(a => a.mode === 'W'), pairs: gen.judgeWriters(b, new Map(), 'viewer').pairs, diff: b.stats.diff }; };
  const room = await roomOf('prompts/ZZ_OWNER.md'), noOwner = await roomOf('');
  const c8 = libRead.length > 0 && libRead.join() === Object.keys(own).sort().join() && libFns.length === libRead.length && !vendored.length && room.files.join() === RW && room.fns > 20 && room.tags.has('§STOREY_DATUM_FLOOR') && room.pairs.length > 0 && room.diff === 0;
  const red8 = noOwner.files.length === 0 && noOwner.fns === 0 && noOwner.tags.size === 0;
  say(`  ${c8 ? 'PASS' : 'FAIL'} C8 lib/ files read = those a manifest names an owner for: ${libRead.join(', ') || 'none'} (each with functions: ${libFns.length}/${libRead.length}; bundled ones: ${vendored.length})`);
  say(`     ${RW} with its owner named: functions=${room.fns} tags=${room.tags.size} (§STOREY_DATUM_FLOOR ${room.tags.has('§STOREY_DATUM_FLOOR') ? 'among them' : 'MISSING'}) writes=${room.writes.length} judged pairs=${room.pairs.map(p => p.table).join(', ')} · in this tree its owner is ${own[RW] ? 'named: read' : 'NOT named: not read'}`);
  say(`  ${red8 ? 'PASS' : 'FAIL'} red: the same copy with no owner named gives ${noOwner.files.length} modules, ${noOwner.fns} functions, ${noOwner.tags.size} tags`);
  const advLib = await AD.advise({ root: ROOT, file: 'viewer/lib/level_deriver.js', text: read('viewer/lib/level_deriver.js'), Q, refs: [] }), c9 = !!advLib.facts && !/is not a file/.test(advLib.why);
  say(`  ${c9 ? 'PASS' : 'FAIL'} C9 advise viewer/lib/level_deriver.js answers (${advLib.why || (advLib.facts ? advLib.facts.access.length : 0) + ' rows read'})`);

  const reds = [red1, red3, red4, red8, w.lines.some(l => /PASS redControl-detected/.test(l))], plantedOk = [c3, c4, c6];
  const verdict = w.fail === 0 && c2 && c3 && c4 && c5 && c6 && c7 && c8 && c9 && contract === 'PASS' && reds.every(Boolean) ? 'PASS' : 'FAIL';
  done(`§CODE_DICT_COMMON files=${common.stats.files} with_sql=${withSql} access_rows=${rows.length} writes=${writes.length} tables=${new Set(writes.map(a => a.table)).size} same_as_hand=${sameAsHand}/${c1rows.length} loaded_by_same=${lbSame}/${mods.length} app_schema_knows=${c3 && c7 ? 'Y' : 'N'} own_lib_files=${libRead.length} lib_as_manifest=${c8 ? 'Y' : 'N'} contract=${contract} advise_answers=${c5 ? 'Y' : 'N'} planted=${plantedOk.filter(Boolean).length}/${plantedOk.length} red=${reds.filter(Boolean).length}/${reds.length} verdict=${verdict}`);
})().catch(e => { say('  ' + e.stack); done('§CODE_DICT_COMMON verdict=FAIL (the witness threw)'); });
