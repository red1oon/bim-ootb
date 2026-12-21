#!/usr/bin/env node
// WITNESS W-DICT-SAVE — the dictionary save (common/dict_save.js), pilot table saved_sections.
// Spec: bim-compiler prompts/JASAD_ROADMAP.md §G2a (claims A, B, C, planted, red). Issue: bim-ootb #4261.
// Read the log after every run: exit code is not evidence. Verdict line: §DICT_SAVE_W … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "moving a table's saves from hand-written SQL to the one engine changed what is saved, or hid
// the writer from the Code Dictionary". Three independent sides: (A) the six OLD statements, kept here as text, run on a real
// SQLite database beside the engine; (B) the OLD column → value pairing of each site, kept here as text, against a parse of the
// file as it is now; (C) the dictionary built from the tree, judged by SQLite and by the writers contract.
// PROVES: common/dict_save.js, viewer/grid_overlay.js, scripts/gen_code_dict.js
//
// POPULATION: the six save sites of saved_sections in viewer/grid_overlay.js (four shapes). No browser, no building DB.
// RED CONTROLS: an engine that drops the last column (A must fail) · two values swapped at one site (B must fail) · the call
// spelled so the dictionary's rule does not fire (C must lose the six save rows) · the kit's own row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js');
const { Witness } = require('../../witness_kit/contract');
const gen = require('../../scripts/gen_code_dict.js');
const DictSave = require('../dict_save.js');
const ROOT = paths.ootb(), TABLE = 'saved_sections', FILE = 'viewer/grid_overlay.js', BEFORE_COMMIT = '008c4c315';
const lines = [], say = l => { lines.push(l); console.log(l); };
const flat = s => String(s).replace(/\s+/g, ' ').trim();

// The OLD statements and their argument expressions, as they stood on main 008c4c315 (the independent side; never read from the tree).
const OLD = [
  { fn: 'loadSavedSections', verb: 'clear', sql: 'DELETE FROM saved_sections', args: [] },
  { fn: 'loadSavedSections', verb: 'replace', sql: 'INSERT OR REPLACE INTO saved_sections (id,name,cut_value,plane_normal,detected_grids,timestamp,view_state) VALUES(?,?,?,?,?,?,?)',
    args: ['s.id', 's.name', 's.cut_value', 's.plane_normal', '(s.dwells && s.dwells.length) ? JSON.stringify(s.dwells) : null', "s.timestamp || ''", 's.view_state ? JSON.stringify(s.view_state) : null'] },
  { fn: 'saveSectionToDb', verb: 'insert', sql: 'INSERT INTO saved_sections (name,cut_value,plane_normal,detected_grids,timestamp,view_state) VALUES(?,?,?,?,?,?)',
    args: ['name', 'cutVal', 'normal', 'dwellJson', 'ts', 'vsJson'] },
  { fn: 'deleteSavedSection', verb: 'remove', sql: 'DELETE FROM saved_sections WHERE id=?', args: ['id'] },
  { fn: 'autoCreateCards', verb: 'insert', sql: 'INSERT INTO saved_sections (name,cut_value,plane_normal,timestamp,view_state) VALUES(?,?,?,?,?)',
    args: ["'GF'", 'gfCutVal', "'[0,-1,0]'", 'ts', 'JSON.stringify(gfState)'] },
  { fn: 'autoCreateCards', verb: 'insert', sql: 'INSERT INTO saved_sections (name,cut_value,plane_normal,timestamp,view_state) VALUES(?,?,?,?,?)',
    args: ["'L1'", 'l1CutVal', "'[0,-1,0]'", 'ts', 'JSON.stringify(l1State)'] }
];
/** The columns an OLD statement names, by position (a plain text read, not the engine). */
function oldCols(sql) {
  const ins = /\(([^)]*)\)\s*VALUES/i.exec(sql); if (ins) return ins[1].split(',').map(c => c.trim());
  const wh = /WHERE\s+(.+)$/i.exec(sql); return wh ? wh[1].split(/\s+AND\s+/i).map(c => c.replace(/\s*=\s*\?\s*$/, '').trim()) : [];
}

/** Every DictSave call of TABLE in a source text, in order: { verb, fn, cols, exprs } (espree; the witness's own walk, not the generator's). */
function callsOf(src) {
  const espree = require(paths.nodeModule('espree')), ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'script', range: true, loc: true }), out = [];
  (function walk(n, fn) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'FunctionDeclaration' && n.id) fn = n.id.name;
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === 'DictSave' && n.arguments[1] && n.arguments[1].type === 'Literal' && n.arguments[1].value === TABLE) {
      const row = n.arguments[2], props = row && row.type === 'ObjectExpression' ? row.properties : [];
      out.push({ verb: n.callee.property.name, fn, line: n.loc.start.line, cols: props.map(p => p.key.name || p.key.value), exprs: props.map(p => flat(src.slice(p.value.range[0], p.value.range[1]))) });
    }
    for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, fn)); else if (v && typeof v.type === 'string') walk(v, fn); }
  })(ast, '(top level)');
  return out;
}
/** B: site by site, the OLD pairing (column list × argument list, by position) against the call's (key → value expression). */
function bindingSame(calls) {
  return OLD.map((o, i) => { const c = calls[i]; if (!c) return false;
    const oc = oldCols(o.sql), pairs = a => a.map(x => x[0] + ' <- ' + flat(x[1])).join(' | ');
    return c.verb === o.verb && c.fn === o.fn && pairs(oc.map((col, k) => [col, o.args[k]])) === pairs(c.cols.map((col, k) => [col, c.exprs[k]])); });
}

/** A: the OLD statement on one database, the engine on another, the same values; equal dumps after every step. -> per-OLD-site booleans */
function sameRows(SQL, ddl, engine) {
  const mk = () => { const d = new SQL.Database(); ddl.forEach(s => d.run(s)); return d; }, a = mk(), b = mk();
  const dump = d => JSON.stringify(d.exec('SELECT * FROM ' + TABLE + ' ORDER BY id')) + '|' + JSON.stringify(d.exec('SELECT last_insert_rowid()'));
  const ok = OLD.map(() => true), used = OLD.map(() => 0);
  const step = (site, values) => { const o = OLD[site], cols = oldCols(o.sql), row = {}; cols.forEach((c, k) => { row[c] = values[k]; });
    if (values.length) a.run(o.sql, values); else a.run(o.sql);
    try { engine[o.verb](b, TABLE, o.verb === 'clear' ? undefined : row); } catch (e) { ok[site] = false; }
    used[site]++; if (dump(a) !== dump(b)) ok[site] = false; };
  step(2, ['Section A', 3.25, '[0,-1,0]', '[{"x":1}]', '2026-12-22', '{"mode":"floor"}']);
  step(4, ['GF', 1.2000000001, '[0,-1,0]', '2026-12-22', '{"storey":"Ground Floor"}']);
  step(5, ['L1', -4.5, '[0,-1,0]', '2026-12-22', '{"storey":"Aras 1 — é"}']);
  step(1, [2, 'GF renamed', 0, '[-1,0,0]', null, '', null]);          // replace over an existing id
  step(1, [9, 'far id', 7.5, '[0,0,-1]', '[]', '2026-01-01', '{}']);   // replace as a new row
  step(3, [1]);                                                        // remove one
  step(3, [404]);                                                      // remove one that is not there
  step(0, []);                                                         // clear
  step(1, [5, 'after clear', 1, '[0,-1,0]', null, '', null]);
  step(2, ['after clear 2', 2, '[0,-1,0]', null, '2026-12-22', '{}']);
  const rowsLeft = a.exec('SELECT COUNT(*) FROM ' + TABLE)[0].values[0][0];
  a.close(); b.close();
  return { ok, used, rowsLeft };
}

(async () => {
  const SQL = await require(paths.nodeModule('sql.js'))();
  const after = fs.readFileSync(path.join(ROOT, FILE), 'utf8'), calls = callsOf(after);

  // the frozen OLD rows are the BEFORE file's own (judged when that commit is in this clone)
  let frozen = 'not judged (commit ' + BEFORE_COMMIT + ' is not in this clone)';
  try {
    const before = cp.execFileSync('git', ['-C', ROOT, 'show', BEFORE_COMMIT + ':' + FILE], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
    const hits = OLD.filter(o => { const at = flat(before).indexOf("'" + o.sql + "'"); return at >= 0 && (!o.args.length || flat(before).indexOf('[' + o.args.join(', ') + ']') >= 0 || flat(before).indexOf(o.args.join(', ')) >= 0); }).length;
    frozen = hits + '/' + OLD.length;
  } catch (e) { /* not reachable: stays "not judged" */ }

  // C: the dictionary of the tree (no reference schema: the table's own CREATE / ALTER in the file is the schema)
  const res = await gen.build({ root: ROOT, app: 'viewer', refs: [] });
  const mine = res.access.filter(a => a.table === TABLE && a.mode === 'W'), viaEngine = mine.filter(a => a.file === FILE && /^DictSave\./.test(a.handle));
  const handLeft = mine.filter(a => !/^DictSave\./.test(a.handle)).length, exact = viaEngine.filter(a => a.certainty === 'EXACT').length;
  const ddl = res.access.filter(a => a.table === TABLE && a.mode === 'DDL' && a.file === FILE).sort((x, y) => x.line - y.line).map(a => a.sql);
  const declared = gen.declaredWriters(gen.readQuestions(ROOT, 'viewer').doc), J = gen.judgeWriters(res, declared, 'viewer');
  const writers = [...new Set(mine.map(a => a.file))].sort(), writerKept = JSON.stringify(writers) === JSON.stringify([FILE]) && !J.stale.some(s => s.startsWith(TABLE + ' <- '));
  const undeclared = J.pairs.filter(p => !p.declared).length, contract = undeclared === 0 && J.newTables.length === 0;
  for (const a of viaEngine) say(`  ${a.file}:${a.line} [${a.fn}] ${a.handle} ${a.certainty} :: ${a.sql}`);

  // A and B on the tree
  const A = ddl.length ? sameRows(SQL, ddl, DictSave) : { ok: OLD.map(() => false), used: OLD.map(() => 0), rowsLeft: 0 };
  const B = bindingSame(calls);
  const textSame = OLD.map((o, i) => { const c = calls[i]; return !!c && flat(DictSave.sqlOf(c.verb, TABLE, c.cols)).replace(/VALUES \(/, 'VALUES(') === flat(o.sql); });   // the engine's text is the old text (but for one space)

  // the page loads the engine
  const html = fs.readFileSync(path.join(ROOT, 'viewer/viewer.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'viewer/sw.src.js'), 'utf8');
  const loaded = /<script src="\.\.\/common\/dict_save\.js\?v=[0-9a-f]+"/.test(html) && sw.includes("'../common/dict_save.js'");

  const rows = OLD.map((o, i) => ({ site: i + 1, fn: o.fn, verb: o.verb, steps: A.used[i], same_rows: A.ok[i] && A.used[i] > 0, binding_same: B[i], text_same: textSame[i], dict_exact: !!viaEngine[i] && viaEngine[i].certainty === 'EXACT' }));
  for (const r of rows) say('  site ' + JSON.stringify(r));
  const T = { type: 'boolean', const: true };
  const w = Witness('DICT_SAVE')
    .population(() => rows)
    .schema({ type: 'object', required: ['site', 'verb', 'steps', 'same_rows', 'binding_same', 'text_same', 'dict_exact'], properties: { steps: { type: 'integer', minimum: 1 }, same_rows: T, binding_same: T, text_same: T, dict_exact: T } })
    .invariant('six sites, four shapes', rs => rs.length === 6 && new Set(rs.map(r => r.verb)).size === 4)
    .invariant('no hand-written save of the table is left', () => handLeft === 0)
    .invariant('the writer is still named and declared', () => writerKept && contract)
    .invariant('the page loads the engine', () => loaded)
    .redControl(rs => { rs[2].binding_same = false; return rs; })
    .run(say);

  // planted + red on a copy tree (the real file + scratch files)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dictsave-')); fs.mkdirSync(path.join(tmp, 'viewer'));
  const put = (name, text) => fs.writeFileSync(path.join(tmp, 'viewer', name), text);
  put('grid_overlay.js', after);
  put('zz_typo.js', "function typo(db) { DictSave.insert(db, 'saved_sections', { nmae: 'x' }); }\n");
  put('zz_writer.js', "function sneak(db) { DictSave.insert(db, 'saved_sections', { name: 'x' }); }\n");
  put('zz_runtime_row.js', "function late(db, row) { DictSave.replace(db, 'saved_sections', row); }\n");
  put('zz_runtime_table.js', "function any(db, t) { DictSave.clear(db, t); }\n");
  const pl = await gen.build({ root: tmp, app: 'viewer', refs: [] }), of = f => pl.access.filter(a => a.file === 'viewer/' + f);
  const Jp = gen.judgeWriters(pl, declared, 'viewer');
  const p1 = of('zz_typo.js').length === 1 && of('zz_typo.js')[0].certainty === 'UNKNOWN' && of('zz_typo.js')[0].why === 'no_column';
  const p2 = Jp.pairs.some(p => !p.declared && p.table === TABLE && p.file === 'viewer/zz_writer.js') && of('zz_writer.js')[0].certainty === 'EXACT';
  const p3 = of('zz_runtime_row.js').length === 1 && of('zz_runtime_row.js')[0].table === TABLE && of('zz_runtime_row.js')[0].mode === 'W' && of('zz_runtime_row.js')[0].certainty !== 'EXACT';
  const p4 = of('zz_runtime_table.js').length === 1 && of('zz_runtime_table.js')[0].certainty === 'DYNAMIC';
  say(`  ${p1 ? 'PASS' : 'FAIL'} planted: a column the table does not have is UNKNOWN no_column at dictionary build (${JSON.stringify(of('zz_typo.js').map(a => [a.certainty, a.why]))})`);
  say(`  ${p2 ? 'PASS' : 'FAIL'} planted: an undeclared file saving the table through the engine is named by the contract`);
  say(`  ${p3 ? 'PASS' : 'FAIL'} planted: a row that is not a literal keeps the table and the writer, not EXACT (${JSON.stringify(of('zz_runtime_row.js').map(a => [a.table, a.mode, a.certainty, a.why]))})`);
  say(`  ${p4 ? 'PASS' : 'FAIL'} planted: a table name at run time is DYNAMIC`);
  const planted = [p1, p2, p3, p4].filter(Boolean).length;

  const dropLast = {}; for (const v of DictSave.VERBS) dropLast[v] = (db, t, row) => { const r = Object.assign({}, row), ks = Object.keys(r); if ((v === 'insert' || v === 'replace') && ks.length > 1) delete r[ks[ks.length - 1]]; DictSave[v](db, t, v === 'clear' ? undefined : r); };
  const r1 = ddl.length > 0 && sameRows(SQL, ddl, dropLast).ok.some(x => !x);
  const swapped = after.replace('cut_value: cutVal, plane_normal: normal', 'cut_value: normal, plane_normal: cutVal');
  const r2 = swapped !== after && bindingSame(callsOf(swapped)).filter(Boolean).length === 5;
  put('grid_overlay.js', after.replace(/\bDictSave\./g, 'DictSaveX.'));
  const lost = await gen.build({ root: tmp, app: 'viewer', refs: [] }), r3 = lost.access.filter(a => a.table === TABLE && a.mode === 'W' && a.file === FILE).length === 0;
  const contractBlind = !gen.judgeWriters(lost, declared, 'viewer').stale.includes(TABLE + ' <- ' + FILE);   // the contract counts the table's CREATE as a write: it alone would not see the saves go
  const r4 = w.lines.some(l => /PASS redControl-detected/.test(l));
  say(`  ${r1 ? 'PASS' : 'FAIL'} red: an engine that drops the last column gives different rows`);
  say(`  ${r2 ? 'PASS' : 'FAIL'} red: two values swapped at one site fail that site's pairing (5 of 6 left)`);
  say(`  ${r3 ? 'PASS' : 'FAIL'} red: a call the dictionary's rule does not read leaves 0 of the 6 save rows (dict_exact would read 0/6; the contract alone ${contractBlind ? 'does NOT notice: the CREATE in the same file still counts as a write' : 'says stale'})`);
  const red = [r1, r2, r3, r4].filter(Boolean).length;
  fs.rmSync(tmp, { recursive: true, force: true });

  const n = k => rows.filter(r => r[k]).length, judged = rows.length && calls.length && ddl.length && A.used.every(u => u > 0);
  const verdict = !judged ? 'INCONCLUSIVE' : (w.fail === 0 && planted === 4 && red === 4 && frozen !== '0/' + OLD.length && !/^[0-5]\//.test(frozen)) ? 'PASS' : 'FAIL';
  say(`§DICT_SAVE_W verbs=${new Set(rows.map(r => r.verb)).size} shapes=${new Set(OLD.map(o => o.sql)).size} sites=${calls.length} steps=${A.used.reduce((x, y) => x + y, 0)} same_rows=${n('same_rows')}/6 site_binding_same=${n('binding_same')}/6 text_same=${n('text_same')}/6 frozen_same_as_before=${frozen} hand_writes_left=${handLeft} dict_exact=${exact}/6 writer_kept=${writerKept ? 'Y' : 'N'} contract=${contract ? 'PASS' : 'FAIL'}(undeclared=${undeclared}) page_loads_engine=${loaded ? 'Y' : 'N'} engine_bytes=${fs.statSync(path.join(ROOT, 'common/dict_save.js')).size} planted=${planted}/4 red=${red}/4 verdict=${verdict}`);
  const logArg = process.argv.indexOf('--log'); if (logArg > 0) fs.writeFileSync(process.argv[logArg + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
