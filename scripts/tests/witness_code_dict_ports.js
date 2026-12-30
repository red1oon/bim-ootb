#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — W-CODE-DICT-PORTS (bim-compiler prompts/JASAD_ROADMAP.md §R6). READ THE LOG after every run: the §CODE_DICT_PORTS line carries the evidence, the exit code does not.
// PROVES: scripts/lib/ports.js, devtools/code-facts/ports.js, devtools/vscode/code-facts/lib/port_links.js
// ISSUE it proves or disproves: "the code cites its Java source at each port, and nothing reads the citations: nobody can ask where a Java method is here, nor click one".
//   P1 THE ROWS = A HAND LIST of citations read from the text (file, a piece of the line, class, Java lines; for some the function). The list holds a piece of text, not a line number, so
//      it survives an edit above it; a piece that is gone is counted `moved`, and with fewer than 25 left the witness is INCONCLUSIVE. The citations inside error STRINGS of the same files are no rows.
//   P2 bad_line (needs a legacy checkout: --legacy <dir> or $CODE_FACTS_LEGACY; else INCONCLUSIVE, the rest still judges): citations past the Java file's end or whose class file is
//      not there, counted by this file's own walk and line count = what the lib refuses. They are LISTED, not failed: a stale citation is a finding for its lane.
//   P3 PLANTED: a citation in a string is no row; one in a function, above a function, at the end of a one-line function are tied to it; one above no function has FunctionName empty.
//      RED CONTROL: a regex over the whole text, given to the same judge, takes the one in the string and must fail.
//   P4 THE EDITOR'S LINKS (extension.js through the shared stub of the vscode API: it proves wiring and values, not how VS Code draws) = the table's rows of one file; with the
//      setting empty there is no link and the hover names the setting; the command lists the rows of @ports-of.
//   P5 THE JAVA METHOD of a line: a planted Java text (braces in strings, an anonymous class, an annotation, an interface method); with a checkout, a hand list of real ones.
//   P6 @ported-twice, planted: overlapping lines in two files are one row; the same in one file, touching but not overlapping, or tied to no function, are none.
// Run (heavy: it builds the dictionary of the four apps):  node scripts/tests/witness_code_dict_ports.js [--legacy <iDempiere checkout>] < /dev/null > <log>
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const P = require(path.join(ROOT, 'devtools', 'code-facts', 'ports.js')), S = require(path.join(ROOT, 'devtools', 'code-facts', 'saved.js')), QueryLib = require(path.join(ROOT, 'devtools', 'code-facts', 'query.js'));
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; }, LEGACY = arg('--legacy') || process.env.CODE_FACTS_LEGACY || '';
delete process.env.CODE_FACTS_LEGACY;   // the "no checkout" cases below must see none
let fail = 0; const say = s => console.log(s), ok = (n, c, i) => { say((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fail++; return c; };
const tmpDir = n => fs.mkdtempSync(path.join(os.tmpdir(), 'cfports-' + n + '-')), temps = [], tmp = n => { const d = tmpDir(n); temps.push(d); return d; };
const put = (root, rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };

// read from the text by hand: [file, a piece of the line that stands once in the file, class, first line, last line, function | undefined (not judged)]
const INV = 'erp/model_invoice.js', SS = 'erp/callouts/support_stock.js', FSM = 'erp/ad_docfsm.js', MP = 'viewer/mission_processor.js';
const HAND = [
  [INV, '// MInvoice.java:1750-1757', 'MInvoice', 1750, 1757], [INV, 'setInitialDefaults: MInvoice.java:438-465', 'MInvoice', 438, 465, ''],
  [INV, 'MInvoiceLine.java:150-162', 'MInvoiceLine', 150, 162, ''], [INV, 'MPayment.java:147-177', 'MPayment', 147, 177, ''], [INV, '(SetGetUtil.java:665-689)', 'SetGetUtil', 665, 689],
  [INV, '(MInvoice.java:937-1013)', 'MInvoice', 937, 1013], [INV, '(MInvoiceLine.java:1364-1383)', 'MInvoiceLine', 1364, 1383], [INV, '(MInvoice.java:1072-1077)', 'MInvoice', 1072, 1077],
  [INV, '— MAllocationLine.java:273-373', 'MAllocationLine', 273, 373], ['erp/bigdecimal.js', 'model/MTax.java:340-372', 'MTax', 340, 372, 'BigDecimal.mtaxCalculate'],
  [FSM, 'MOrder.java:3016;', 'MOrder', 3016, 3016], [FSM, 'MOrder.java:3023-3042', 'MOrder', 3023, 3042], [FSM, 'MInOut.java:1614/2596', 'MInOut', 1614, 1614], [FSM, 'MInvoice.java:1814/2347', 'MInvoice', 1814, 1814],
  [FSM, 'MPayment.java:2006/2153', 'MPayment', 2006, 2006], [FSM, 'MMovement.java:365/697', 'MMovement', 365, 365], [FSM, 'MInventory.java:449/739', 'MInventory', 449, 449], [FSM, 'MProduction.java:634/222', 'MProduction', 634, 634],
  ['erp/model_movement.js', 'PO.java:2783-2789', 'PO', 2783, 2789], [SS, 'M/MUOM.java:157-161', 'MUOM', 157, 161], [SS, 'M/MProduct.java:520-530', 'MProduct', 520, 530], [SS, 'M/MDocType.java:401-457', 'MDocType', 401, 457],
  [SS, 'M/MInOut.java:1275-1287', 'MInOut', 1275, 1287, ''], [SS, 'M/MSequence.java:1298-1352', 'MSequence', 1298, 1352], [SS, 'M/MWarehouse.java:248-282', 'MWarehouse', 248, 282], [SS, 'M/MAcctSchema.java:132-180', 'MAcctSchema', 132, 180],
  [SS, 'M/MClient.java:527-538', 'MClient', 527, 538], ['common/door/lang_rule.js', 'LoginPanel.java:625/235/237', 'LoginPanel', 625, 625, ''], ['viewer/erp_rest_push.js', 'PO.java:1078-1083', 'PO', 1078, 1083, 'unionField'],
  [MP, '(MStatus.java:278)', 'MStatus', 278, 278], [MP, 'MRequestUpdate.java:74-95', 'MRequestUpdate', 74, 95], [MP, 'MRequestUpdate.java:97-100', 'MRequestUpdate', 97, 100], [MP, 'MInOutLine.java:658-667', 'MInOutLine', 658, 667],
  ['modeller/bonsai_library.js', 'PlacementCollectorVisitor.java:347-356, 391', 'PlacementCollectorVisitor', 347, 356], ['modeller/bonsai_library.js', 'PlacementCollectorVisitor.java:393-399', 'PlacementCollectorVisitor', 393, 399],
  ['common/help/help_query.js', '// Util.java:272-277, no recomposition', 'Util', 272, 277, 'deleteAccents']];
const IN_STRINGS = [[INV, 'MInvoice.java:2646-2692) not ported', 'MInvoice', 2646], [INV, 'MPayment.java:1930) not ported', 'MPayment', 1930], [INV, 'MPayment.java:2313) not ported', 'MPayment', 2313]];
const METHODS = [['MTax', 340, 372, 'calculateTax'], ['MInOut', 1275, 1287, 'getMovementType'], ['Util', 272, 277, 'deleteAccents'], ['MUOM', 157, 161, 'getPrecision'], ['MWarehouse', 248, 282, 'getDefaultLocator'], ['MInvoice', 1072, 1077, 'isCreditMemo'], ['MSequence', 1298, 1352, 'getPreliminaryNo']];

(async () => {
  const SQL = await require(paths.nodeModule('sql.js'))(), openDb = f => new SQL.Database(fs.readFileSync(f));
  const res = await gen.buildAll({ root: ROOT, log: () => {} }), dir = tmp('dict'), dictFile = path.join(dir, 'code_facts.db');
  await gen.writeDb(res, dictFile); say(gen.statLine(res)); say(require(path.join(ROOT, 'scripts', 'lib', 'ports.js')).line(res));
  const db = openDb(dictFile), all = q => { const r = db.exec(q)[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const rows = all('SELECT * FROM CF_Port'), Query = QueryLib.on(db), ask = (q, name, args, opt) => S.run(S.expand(S.list().find(x => x.name === name), args || []), q, null, opt);

  // ── P1 the hand list ──
  const lines = {}, text = f => lines[f] || (lines[f] = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n'));
  const at = (f, piece) => { const l = text(f).map((t, i) => t.includes(piece) ? i + 1 : 0).filter(Boolean); return l.length === 1 ? l[0] : 0; };
  let same = 0, moved = 0; const wrong = [];
  for (const [f, piece, cls, a, b, fn] of HAND) { const line = at(f, piece); if (!line) { moved++; say('  moved ' + f + ' ' + piece); continue; }
    const hit = rows.filter(r => r.File === f && r.Line === line && r.JavaClass === cls && r.JavaLine === a && r.JavaEndLine === b);
    if (hit.length === 1 && (fn === undefined || hit[0].FunctionName === fn)) same++; else wrong.push(f + ':' + line + ' ' + piece + ' got=' + JSON.stringify(rows.filter(r => r.File === f && r.Line === line).map(r => [r.Name, r.FunctionName]))); }
  let strIn = 0, strSeen = 0; for (const [f, piece, cls, a] of IN_STRINGS) { const line = at(f, piece); if (!line) continue; strSeen++; if (rows.some(r => r.File === f && r.Line === line && r.JavaClass === cls && r.JavaLine === a)) strIn++; }
  wrong.forEach(w => say('  WRONG ' + w)); const enough = HAND.length - moved >= 25;
  ok('P1 the rows = the hand list; citations inside error strings are no rows', !wrong.length && !strIn, `hand=${HAND.length} same=${same} moved=${moved} in_strings_seen=${strSeen} in_strings_taken=${strIn}`);

  // ── P2 stale citations: this file's own walk of the checkout ──
  let bad = 'INCONCLUSIVE', J = null;
  if (LEGACY && (J = P.legacy(LEGACY)).ok) {
    const files = new Map(); (function walk(d) { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, x.name); if (x.isDirectory()) { if (!['.git', 'node_modules', 'target'].includes(x.name)) walk(p); } else if (/\.java$/.test(x.name)) files.set(x.name, (files.get(x.name) || []).concat(p)); } })(path.resolve(LEGACY));
    const len = f => { const t = fs.readFileSync(f, 'utf8'); return (t.match(/\n/g) || []).length + (t.endsWith('\n') ? 0 : 1); }, max = new Map();
    const past = [], gone = [], many = []; let differ = 0;
    for (const r of rows) { const c = files.get(r.JavaClass + '.java'); let mine = 'ok';
      if (!c) { gone.push(r); mine = 'bad'; } else { if (!max.has(r.JavaClass)) max.set(r.JavaClass, Math.max(...c.map(len))); if (Math.max(r.JavaLine, r.JavaEndLine) > max.get(r.JavaClass)) { past.push(r); mine = 'bad'; } }
      const p = J.place(r.JavaClass, r.JavaPath, r.JavaLine, r.JavaEndLine); if (mine === 'ok' && !p.ok && c.length > 1) { many.push(r); continue; } if ((mine === 'ok') !== p.ok) { differ++; say('  P2 differs ' + r.File + ':' + r.Line + ' ' + r.Name + ' hand=' + mine + ' lib=' + JSON.stringify(p.why || 'ok')); } }
    past.forEach(r => say(`  §PORT_STALE past_end ${r.File}:${r.Line} ${r.Name} file_lines=${max.get(r.JavaClass)}`));
    const byFile = new Map(); gone.forEach(r => byFile.set(r.File, (byFile.get(r.File) || []).concat(r.Name))); [...byFile].forEach(([f, l]) => say(`  §PORT_STALE no_java_file ${f} ${l.length}: ${l.join(', ')}`));
    many.forEach(r => say(`  §PORT_STALE which_file ${r.File}:${r.Line} ${r.JavaPath}${r.Name}`));
    bad = past.length + gone.length; ok('P2 past the end or no such Java file, counted here = what the lib refuses', !differ, `bad_line=${bad} (past_end=${past.length} no_java_file=${gone.length}) more_than_one_file=${many.length} differ=${differ}`);
  } else say('INCONCLUSIVE P2 no legacy checkout given (--legacy <dir>)' + (J ? ': ' + J.why : ''));

  // ── P3 planted ──
  const T = tmp('tree'), PLANT = ["// ZzHead.java:5 the file's header", '', 'var a = "ZzString.java:10-12";', '// ZzAbove.java:20-22', '// a second line of the same block', 'function above() {', '  return 1;   // ZzIn.java:30',
    '}', 'function oneLine() { return 2; }   // ZzBeside.java:40', '/* ZzNone.java:50 */', '', 'var c = 3;', 'function outer() {', '  /** org/zz/ZzInner.java:60-61', '   *  and ZzSecond.java:70 */', '  function inner() { return 4; }', '  // ZzOuter.java:80',
    '  return [1].map(function cb(x) { return x + inner(); });', '}', '// ZzNoLine.java, ZzOther.java :90', 'var t = `ZzTemplate.java:95`;', ''].join('\n');
  put(T, 'viewer/zz_plant.js', PLANT);
  const WANT = [[1, '', 'ZzHead', 5, 5], [4, 'above', 'ZzAbove', 20, 22], [7, 'above', 'ZzIn', 30, 30], [9, 'oneLine', 'ZzBeside', 40, 40], [10, '', 'ZzNone', 50, 50], [14, 'inner', 'ZzInner', 60, 61], [15, 'inner', 'ZzSecond', 70, 70], [17, 'outer', 'ZzOuter', 80, 80]];
  const judge = got => JSON.stringify(got.slice().sort((x, y) => x[0] - y[0])) === JSON.stringify(WANT);
  const pl = await gen.build({ root: T, app: 'viewer', refs: [] }), got = pl.ports.map(r => [r.line, r.fn, r.cls, r.from, r.to]);
  if (!judge(got)) say('  planted got ' + JSON.stringify(got));
  ok('P3 planted: strings are no rows, the three ties, none', judge(got) && pl.portStats.no_line === 1 && pl.portStats.other_form === 1, `rows=${got.length} no_function=${got.filter(r => !r[1]).length} no_line=${pl.portStats.no_line} other_form=${pl.portStats.other_form}`);
  const fnOf = new Map(got.map(r => [r[2], r[1]])), red = []; PLANT.split('\n').forEach((t, i) => { for (const m of t.matchAll(/([A-Za-z_]\w*)\.java:(\d+)(?:-(\d+))?/g)) red.push([i + 1, fnOf.get(m[1]) || '', m[1], +m[2], +(m[3] || m[2])]); });
  const redTakes = red.filter(r => /ZzString|ZzTemplate/.test(r[2])).length, redFails = !judge(red) && redTakes === 2; ok('RED a regex over the whole text takes the ones in strings and fails the same judge', redFails, `rows=${red.length} from_strings=${redTakes}`);

  // ── P5 the method of a line ──
  const JAVA = ['package zz;', 'public class ZzDoc extends PO {', '  private static final String S = "}{ void fake() {";', '  public ZzDoc(int id) { super(id); }', '  @Override', '  public boolean save(String a,', '      int b) throws Exception {',
    "    char c = '{'; // }", '    if (a.equals("x")) { run(new Runnable() {', '        public void run() {', '          go();', '        }', '      }); }', '    return true;', '  }', '  /** javadoc { */', '  Map<String, List<Integer>> all = new HashMap<>();',
    '  interface Inner { int size(); }', '  private static <T> T last(T x) { return x; }', '}'].join('\n');
  const LG = tmp('java'); put(LG, 'src/zz/ZzDoc.java', JAVA); const jl = P.legacy(LG), m = (a, b) => { const p = jl.place('ZzDoc', '', a, b || a); return p.ok ? p.methods.join('+') : p.why; };
  const mg = [m(4), m(6), m(8), m(11), m(14), m(16), m(17), m(18), m(19), m(14, 19), /past its end/.test(m(99)) ? 'past' : m(99)], mw = ['ZzDoc', 'save', 'save', 'run', 'save', '', '', 'size', 'last', 'save+size+last', 'past'];
  ok('P5 planted Java text: the method that holds a line', JSON.stringify(mg) === JSON.stringify(mw), JSON.stringify(mg));
  if (J && J.ok) { const w = METHODS.map(([c, a, b, n]) => { const p = J.place(c, c === 'Util' ? 'org/compiere/util/' : '', a, b); return p.ok && p.methods.includes(n) ? null : c + ' ' + a + ' want ' + n + ' got ' + JSON.stringify(p.methods || p.why); }).filter(Boolean); ok('P5 the checkout: a hand list of methods', !w.length, `judged=${METHODS.length} ${w.join(' · ')}`); } else say('INCONCLUSIVE P5 (the checkout part)');

  // ── the questions ──
  const handSql = all("SELECT COUNT(*) n FROM CF_Port WHERE JavaClass='MInvoice'")[0].n, noL = ask(Query, 'ports-of', ['MInvoice.completeIt']), cl = ask(Query, 'ports-of', ['MInvoice']);
  ok('Q no checkout: a method question answers for the class and says so', noL.length === handSql && handSql > 5 && cl.length === handSql && /whole class MInvoice, not of completeIt/.test(noL.say || ''), `rows=${noL.length} hand_sql=${handSql} say=${JSON.stringify((noL.say || '').slice(0, 90))}`);
  const po = ask(Query, 'port', ['erp/bigdecimal.js', 'BigDecimal.mtaxCalculate']); ok('Q @port names what one function cites', po.length === 1 && po[0].JavaClass === 'MTax' && po[0].JavaLine === 340, JSON.stringify(po[0] || null));
  if (J && J.ok) { const c = ask(Query, 'ports-of', ['MTax.calculateTax'], { legacy: LEGACY }), none = ask(Query, 'ports-of', ['MTax.zzNo'], { legacy: LEGACY });
    ok('Q with a checkout: a method question answers for the method', c.length >= 2 && c.every(r => /calculateTax/.test(r.JavaMethod)) && c.some(r => r.File === 'erp/bigdecimal.js') && !none.length && /has no method zzNo/.test(none.say || ''), `rows=${c.length}`); }

  // ── P6 ported twice, planted ──
  const T2 = tmp('twice'); put(T2, 'viewer/zz_a.js', '// ZzM.java:10-20\nfunction a1() { return 1; }\n// ZzM.java:15\nfunction a2() { return 1; }\n// ZzOne.java:5-9\nfunction a3() { return 1; }\n// ZzOne.java:6\nfunction a4() { return 1; }\n// ZzTouch.java:1-4\nfunction a5() { return 1; }\n// ZzLoose.java:7\n\nvar x = 1;\n');
  put(T2, 'viewer/zz_b.js', '// ZzM.java:20-30\nfunction b1() { return 1; }\n// ZzTouch.java:5-8\nfunction b2() { return 1; }\n// ZzLoose.java:7\nfunction b3(db) { return db.exec("SELECT id FROM tasks"); }\n');   // one statement: writeDb needs a row to know the columns of CF_TableAccess
  const f2 = path.join(T2, 'cf.db'); await gen.writeDb(await gen.build({ root: T2, app: 'viewer', refs: [] }), f2); const d2 = openDb(f2), tw = ask(QueryLib.on(d2), 'ported-twice'); d2.close();
  ok('P6 @ported-twice, planted', tw.length === 1 && tw[0].JavaClass === 'ZzM' && tw[0].JavaLine === 10 && tw[0].JavaEndLine === 30 && tw[0].Files === 2 && tw[0].Functions === 3 && tw[0].FunctionName === 'a1', JSON.stringify(tw));
  const real = ask(Query, 'ported-twice', [], { legacy: LEGACY }); say(`§PORTED_TWICE rows=${real.length} functions=${real.reduce((n, r) => n + r.Functions, 0)}`);

  // ── P4 the add-on ──
  const STOCK = rows.filter(r => r.File === SS), LJ = tmp('links'); for (const c of new Set(STOCK.map(r => r.JavaClass))) put(LJ, 'org/compiere/model/' + c + '.java', 'class ' + c + ' {\n' + '\n'.repeat(4000) + '}\n');
  process.env.CODE_FACTS_DICT = dictFile;
  const { reg, vscodeStub, restore } = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(ROOT); let setting = LJ;
  vscodeStub.workspace.getConfiguration = s => ({ get: k => s === 'bimDevtools' && k === 'legacyRoot' ? setting : '' });
  const context = { extensionPath: path.join(ROOT, 'devtools', 'vscode', 'code-facts'), subscriptions: [], globalStorageUri: { fsPath: tmp('store') } };
  const api = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'extension.js')).activate(context); await api.whenDict();
  const src = fs.readFileSync(path.join(ROOT, SS), 'utf8'), sl = src.split('\n'), doc = { uri: { fsPath: path.join(ROOT, SS), scheme: 'file' }, fileName: path.join(ROOT, SS), getText: () => src, lineAt: i => ({ text: sl[i] }) };
  const provide = () => (reg.links || []).flatMap(x => x.p.provideDocumentLinks(doc)), links = provide().map(l => [l.range.start.line + 1, String(l.target).replace(/^.*\/([^/]+)\.java#L(\d+)$/, '$1 $2'), sl[l.range.start.line].slice(l.range.start.character, l.range.end.character)]);
  const key = l => l.map(x => x.join(' ')).sort().join('\n'), wantLinks = STOCK.map(r => [r.Line, r.JavaClass + ' ' + r.JavaLine, r.JavaPath + r.Name]), linksSame = STOCK.length > 0 && key(links) === key(wantLinks);
  if (!linksSame) say('  links ' + JSON.stringify(links) + ' want ' + JSON.stringify(wantLinks));
  const hoverAt = () => { const r = STOCK[0], ch = sl[r.Line - 1].indexOf(r.JavaClass + '.java') + 2; return reg.hover.map(h => { const x = h.p.provideHover(doc, { line: r.Line - 1, character: ch }); return x && x.contents ? String(x.contents.value) : ''; }).filter(t => /\.java:\d/.test(t)).join('\n'); };
  const hoverOn = hoverAt(); setting = ''; const none = provide().length, hoverOff = hoverAt();
  ok('P4 the links of one file = the table\'s rows', linksSame, `file=${SS} links=${links.length} rows=${STOCK.length}`);
  ok('P4 no setting: no link, and the hover names the setting', none === 0 && /bimDevtools\.legacyRoot/.test(hoverOff) && !/bimDevtools/.test(hoverOn) && hoverOn !== '', `links=${none}`);
  reg.pickAnswer = () => undefined; reg.inputAnswer = () => 'MInvoice'; const fp = await reg.commandFns['codeFacts.findPort'](); const pk = (reg.picks || []).slice(-1)[0];
  ok('P4 the command lists the rows of @ports-of', fp.ok && fp.rows.length === handSql && !!pk && pk.items.length === handSql && !!pk.items[0].row.File, `items=${pk ? pk.items.length : 0}`);
  await Promise.race([api.whenFresh(), new Promise(r => setTimeout(r, 60000))]); context.subscriptions.forEach(d => { try { d.dispose(); } catch (e) { /* stub */ } }); restore(); db.close();
  temps.forEach(d => fs.rmSync(d, { recursive: true, force: true }));

  const v = fail ? 'FAIL' : !rows.length || !enough ? 'INCONCLUSIVE' : 'PASS';
  say(`§CODE_DICT_PORTS citations=${rows.length} tied=${rows.filter(r => r.FunctionName).length} classes=${new Set(rows.map(r => r.JavaClass)).size} no_function=${rows.filter(r => !r.FunctionName).length} hand=${same}/${HAND.length - moved} links_same=${linksSame ? 'Y' : 'N'} bad_line=${bad} planted=${judge(got) ? 'Y' : 'N'} red=${redFails ? 'FAILS' : 'PASSES'} verdict=${v}`);
  process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2);
})().catch(e => { console.error(e); say('§CODE_DICT_PORTS verdict=FAIL why=' + JSON.stringify(String(e.message))); process.exit(1); });
