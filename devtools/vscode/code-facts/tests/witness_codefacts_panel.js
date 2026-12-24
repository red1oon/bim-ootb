#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODEFACTS-PANEL (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G12 slices S1 to S3 and G14; bim-ootb #4188, #4191, #4193).
// Read the log after every run: exit code is not evidence. Verdict line: §CODEFACTS_PANEL … verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "the picture says something the rows do not". A developer who reads a function on the touch panel must see exactly the rows
//   `code-facts q @touches` gives; a shape may light ONLY because of one of those rows; a row that cannot be drawn must be listed, never dropped; a function that
//   touches nothing must say so instead of looking broken; and the panel must follow the cursor to the function it is really in.
//   S2: an ERP table lights a document of the trade cycle ONLY through a window the dictionary (erp/ad_seed.db, read here by hand SQL) gives that table; a table of another module is listed, not drawn.
//   G14: a field of the shared object lights ONLY the file that sets it (the owner, re-derived here by hand SQL and ranked apart from the rule); a field no file sets lights nothing; a green "calls" light has its CF_Call row.
//   S3: a light narrowed to the classes the SQL names shows ONLY classes that stand in that statement's text; a statement the text does not prove narrow lights every shape.
// PROVES: devtools/vscode/code-facts/lib/touch_panel.js, devtools/vscode/code-facts/extension.js G12, scripts/gen_light_model.js, scripts/gen_erp_model.js, devtools/code-facts/light_model.json
// POPULATION: a sample of named functions of the three apps taken from the dictionary generated in this run (every 150th function that has a touch row, and a set that has none).
// Independent sides: the terminal (`code-facts q @touches … --json`, a spawned process); hand SQL on the generated file; the Duplex sample DB read by hand SQL;
//   the panel object as extension.js really posts it to the (stubbed) webview. The stub is not VS Code: it proves the values and the wiring, not how the page is drawn.
// RED CONTROLS: a window in the hand list that the dictionary does not hold must be caught; the contract's row sabotage; a light_model line for a table that does not exist must be caught; a cursor on top-level code must post "no function", not the last function.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..'), EXT = path.resolve(__dirname, '..');
const paths = require(path.join(ROOT, 'witness_kit', 'paths.js')), { Witness } = require(path.join(ROOT, 'witness_kit', 'contract')), gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js'));
const LM = require(path.join(ROOT, 'scripts', 'gen_light_model.js')), EM = require(path.join(ROOT, 'scripts', 'gen_erp_model.js')), TP = require(path.join(EXT, 'lib', 'touch_panel.js'));
const lines = [], say = l => { lines.push(l); console.log(l); }, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfpanel-')), dict = path.join(tmp, 'code_facts.db');
  await gen.writeDb(await gen.buildAll({ root: ROOT }), dict); process.env.CODE_FACTS_DICT = dict;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict));
  const hand = (sql, p) => { const r = db.exec(sql, p || []); return r[0] ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) : []; };
  const { reg, restore } = require('./vscode_stub').install(ROOT);
  const ext = require(path.join(EXT, 'extension.js')), context = { subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } };
  const api = ext.activate(context), st = await api.whenDict();
  if (!st || !st.ok) { say('§CODEFACTS_PANEL verdict=FAIL (the add-on did not open the dictionary: ' + (st && st.why) + ')'); process.exit(1); }
  const model = TP.load(ROOT), classes = new Set(model.classes.map(c => c.ifc_class));
  const cli = a => cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), 'q', ...a, '--db', dict, '--json', '--root', ROOT], { encoding: 'utf8', maxBuffer: 64 << 20 });

  // S2's independent side: the dictionary itself (erp/ad_seed.db), asked by hand SQL written apart from the generator's: table → Zoom windows, table → windows by tab
  const seedFile = [path.join(ROOT, EM.SEED), paths.home('bim-ootb', EM.SEED)].find(f => fs.existsSync(f) && fs.statSync(f).size > 100e3), seed = seedFile ? new SQL.Database(fs.readFileSync(seedFile)) : null;
  const seedQ = (sql, p) => { const r = seed.exec(sql, p || []); return r[0] ? r[0].values : []; };
  const dictWindows = t => { if (!seed) return null;
    const z = seedQ("SELECT (SELECT name FROM ad_window WHERE ad_window_id = t.ad_window_id AND isactive = 'Y'), (SELECT name FROM ad_window WHERE ad_window_id = t.po_window_id AND isactive = 'Y') FROM ad_table t WHERE lower(t.tablename) = ? AND t.isactive = 'Y'", [t])[0];
    if (z && z[0]) return new Set(z.filter(Boolean));
    return new Set(seedQ("SELECT name FROM ad_window WHERE isactive = 'Y' AND ad_window_id IN (SELECT ad_window_id FROM ad_tab WHERE isactive = 'Y' AND ad_table_id IN (SELECT ad_table_id FROM ad_table WHERE lower(tablename) = ? AND isactive = 'Y'))", [t]).map(v => v[0])); };
  const E = model.erp, erpShape = new Map(E.documents.map(g => ['doc:' + g.id, g]).concat(E.beside.map(g => ['beside:' + g.id, g])));
  // an ERP light stands when: its shape is declared; every window it names is a window of that shape AND a window the dictionary gives every table it stands on; with no window, the table is placed by hand and has none in the dictionary
  const erpLitOk = l => { const g = erpShape.get(l.shape); if (!g || !seed) return false;
    return l.because.every(b => { const dw = dictWindows(b.Name); return l.windows.length ? l.windows.every(w => g.windows.includes(w) && dw.has(w)) : dw.size === 0 && E.placed[b.Name] === g.id; }); };
  // red for the ERP light itself: Posting lit through a window that is not the fact table's, and through a window of another document, must both be refused
  const redErp = !!seed && erpLitOk({ shape: 'doc:posting', windows: ['Accounting Fact Details'], because: [{ Name: 'fact_acct' }] }) && !erpLitOk({ shape: 'doc:posting', windows: ['GL Journal'], because: [{ Name: 'fact_acct' }] }) && !erpLitOk({ shape: 'doc:posting', windows: ['Sales Order'], because: [{ Name: 'c_order' }] });
  // the population: functions with touch rows (every 150th, name unique in its file so the saved question means one function), from all three apps; and every 25th function that touches an ERP table
  const pool = hand("SELECT t.File, t.FunctionName, t.FunctionLine, f.EndLine FROM (SELECT DISTINCT File, FunctionName, FunctionLine FROM CF_Touch WHERE FunctionName <> '(top level)') t JOIN CF_Module m ON m.Name = t.File JOIN CF_Function f ON f.CF_Module_ID = m.CF_Module_ID AND f.Name = t.FunctionName AND f.Line = t.FunctionLine WHERE f.EndLine > f.Line AND (SELECT COUNT(*) FROM CF_Function g WHERE g.CF_Module_ID = f.CF_Module_ID AND g.Name = f.Name) = 1 ORDER BY t.File, t.FunctionLine");
  const erpFn = new Set(hand("SELECT DISTINCT a.File || '|' || a.FunctionName k FROM CF_TableAccess a JOIN CF_Table t ON t.Name = a.TableName WHERE t.Source LIKE 'db:ad_seed.db%'").map(x => x.k));
  const cand = pool.filter((x, i) => i % 150 === 0), inCand = new Set(cand.map(c => c.File + '|' + c.FunctionLine));
  const clsFn = new Set(hand("SELECT DISTINCT File || '|' || FunctionName k FROM CF_TableAccess WHERE SqlText LIKE '%''Ifc%'").map(x => x.k));
  pool.filter(x => clsFn.has(x.File + '|' + x.FunctionName)).filter((x, i) => i % 10 === 0).forEach(x => { if (!inCand.has(x.File + '|' + x.FunctionLine)) { cand.push(x); inCand.add(x.File + '|' + x.FunctionLine); } });
  pool.filter(x => erpFn.has(x.File + '|' + x.FunctionName)).filter((x, i) => i % 25 === 0).forEach(x => { if (!inCand.has(x.File + '|' + x.FunctionLine)) cand.push(x); });
  // G14: every 40th function that has a field row joins the sample
  const fldFn = new Set(hand("SELECT DISTINCT File || '|' || FunctionName k FROM CF_FieldAccess WHERE FunctionName <> '(top level)'").map(x => x.k));
  pool.filter(x => fldFn.has(x.File + '|' + x.FunctionName)).filter((x, i) => i % 40 === 0).forEach(x => { if (!inCand.has(x.File + '|' + x.FunctionLine)) { cand.push(x); inCand.add(x.File + '|' + x.FunctionLine); } });
  // G14's independent side: the owner of a field, from the write rows read by hand SQL and ranked here (not by lib/touch_panel.js owners())
  const wRows = hand("SELECT FieldName, File, COUNT(*) n, SUM(Certainty = 'EXACT') ex FROM CF_FieldAccess WHERE Mode = 'W' GROUP BY FieldName, File"), wBy = new Map();
  for (const r of wRows) (wBy.get(r.FieldName) || wBy.set(r.FieldName, []).get(r.FieldName)).push(r);
  const isTest = f => /test|witness|probe|spike|poc/i.test(f) ? 1 : 0;
  const ownerOf = name => { const l = wBy.get(name); if (!l) return null; let best = l[0]; for (const r of l) { const d = (isTest(r.File) - isTest(best.File)) || (best.ex - r.ex) || (best.n - r.n) || (r.File < best.File ? -1 : 1); if (d < 0) best = r; } return best.File; };
  const callAt = (file, line, name) => hand("SELECT COUNT(*) n FROM CF_Call WHERE File = ? AND Line = ? AND How = 'shared object' AND (Callee = 'A.' || ? OR Callee = 'APP.' || ? OR Callee = 'app.' || ?)", [file, line, name, name, name])[0].n > 0;
  // an owner light stands when: every row behind it is a field row whose owner (hand side) is the tile's file; its field list is those rows' names; a "calls" light has a call row on each line
  const ownLitOk = (l, file) => /^own:/.test(l.shape) && ['reads', 'writes', 'calls'].includes(l.mode) && l.because.every(b => ownerOf(b.Name) === l.shape.slice(4) && (l.mode === 'writes') === (b.Mode !== 'R') && (l.mode !== 'calls' || callAt(file, b.Line, b.Name)))
    && [...new Set(l.because.map(b => b.Name))].sort().join() === l.fields.slice().sort().join();
  const rows = [];
  for (const c of cand) {
    // the innermost function at the function's own first line must be that function (a one-line inner function on the same line would steal the cursor)
    const o = await api.touchAt(c.File, c.FunctionLine), t = cli(['@touches', c.File, c.FunctionName, '--limit', '100000']);
    let term = null; try { term = JSON.parse(t.stdout); } catch (e) { /* not JSON */ }
    const okFn = !!o.ok && o.fn.Name === c.FunctionName && o.fn.Line === c.FunctionLine;
    const rowsSame = okFn && !!term && JSON.stringify(o.rows) === JSON.stringify(term);
    const key = r => r.Line + '|' + r.Name + '|' + r.Mode, have = new Set((o.rows || []).map(key));
    // S3 on the panel's own object: a light marked `named` shows a class that stands, between quotes, in a statement of one of its rows (plain read of the dictionary's SqlText)
    const namedOk = (o.lit || []).filter(l => l.named).every(l => l.because.every(b => hand('SELECT SqlText FROM CF_TableAccess WHERE File = ? AND Line = ? AND TableName = ?', [c.File, b.Line, b.Name]).some(a => a.SqlText.includes("'" + l.shape + "'"))));
    const litBacked = namedOk && (o.lit || []).every(l => l.because.length > 0 && l.because.every(b => have.has(key(b))) && (/^own:/.test(l.shape) ? ownLitOk(l, c.File) : erpShape.has(l.shape) || /^(doc|beside):/.test(l.shape) ? erpLitOk(l) : (classes.has(l.shape) || /^chip:/.test(l.shape)) && model.effects[l.effect] != null));
    const drawn = new Set(); (o.lit || []).forEach(l => l.because.forEach(b => drawn.add(key(b)))); const off = new Set((o.notOnPicture || []).map(n => key(n.row)));
    const nothingDropped = (o.rows || []).every(r => drawn.has(key(r)) || off.has(key(r))) && [...drawn].every(k => !off.has(k));
    // T9 what the page DRAWS for this object (the page's own render function, run here: no browser): the tiles lit = the shapes of `lit`, the rows = the rows
    const R = TP.render(o, model), count = (t, re) => (t.match(re) || []).length, litShapes = new Set((o.lit || []).map(l => l.shape));
    const drawnOk = count(R.shapes + R.chips + R.docs + R.echips + R.owners, /class="shape lit /g) === litShapes.size && count(R.owners, /class="shape/g) === [...litShapes].filter(x => /^own:/.test(x)).length && count(R.shapes, /class="shape/g) === model.classes.length && count(R.docs, /class="shape/g) === E.documents.length && count(R.rows, /<tr class="row" data-i=/g) === (o.rows || []).length && count(R.off, /<tr class="row off"/g) === (o.notOnPicture || []).length && count(R.steps, /class="step row"/g) === (o.steps || []).length;
    rows.push({ file: c.File, fn: c.FunctionName, app: c.File.split('/')[0], drawnOk, n: (o.rows || []).length, lit: (o.lit || []).length, erpLit: (o.lit || []).filter(l => erpShape.has(l.shape)).length, docLit: (o.lit || []).filter(l => /^doc:/.test(l.shape)).length, ownLit: (o.lit || []).filter(l => /^own:/.test(l.shape)).length, ownFiles: new Set((o.lit || []).filter(l => /^own:/.test(l.shape)).map(l => l.shape)).size, callLit: (o.lit || []).filter(l => l.mode === 'calls').length, fieldRows: (o.rows || []).filter(r => r.What === 'field').length, phantomOff: (o.notOnPicture || []).filter(n => n.row.What === 'field').length, phantomBad: (o.notOnPicture || []).filter(n => n.row.What === 'field' && ownerOf(n.row.Name) !== null).length, namedLit: (o.lit || []).filter(l => l.named).length, off: (o.notOnPicture || []).length, okFn, rowsSame, litBacked, nothingDropped, steps: (o.steps || []).length });
  }
  for (const r of rows.filter(x => !x.okFn || !x.rowsSame || !x.litBacked || !x.nothingDropped).slice(0, 6)) say('  off: ' + JSON.stringify(r));
  const Row = { type: 'object', required: ['file', 'fn', 'n', 'okFn', 'rowsSame', 'litBacked', 'nothingDropped'], properties: { file: { type: 'string', pattern: '^(viewer|modeller|erp|common)/' }, fn: { type: 'string', minLength: 1 }, n: { type: 'integer', minimum: 1 } } };
  const w = Witness('CODEFACTS_PANEL')
    .population(() => rows).schema(Row)
    .invariant('the panel answers for the function the line is in', rs => rs.every(r => r.okFn))
    .invariant('T1 the panel\'s rows = the terminal\'s `q @touches` rows', rs => rs.every(r => r.rowsSame))
    .invariant('T2 every lit shape names rows of that function, a shape of the model and a declared effect; an ERP document lights only through a window the dictionary gives the table', rs => rs.every(r => r.litBacked))
    .invariant('T3 every row is drawn or listed "not on the picture", never both, never neither', rs => rs.every(r => r.nothingDropped))
    .invariant('T9 the page draws it so: as many lit tiles as lit shapes, every class tile present, as many rows, off-rows and steps as the object holds', rs => rs.every(r => r.drawnOk))
    .invariant('the sample holds all three apps and at least one function that lights a shape', rs => ['viewer', 'modeller', 'erp'].every(a => rs.some(r => r.app === a)) && rs.some(r => r.lit > r.erpLit) && rs.some(r => r.docLit > 0) && rs.some(r => r.namedLit > 0))
    .redControl(rs => { rs[0].rowsSame = false; return rs; }).run(say);

  // T4 the shapes = the classes of the sample DB (hand SQL), and the committed file is what the DB gives
  const live = await LM.read(ROOT); let t4 = null, t4txt = LM.SAMPLE + ' is not on this machine: the shapes are not judged against the DB (INCONCLUSIVE for T4 only)';
  if (live) { const committed = fs.readFileSync(LM.OUT(ROOT), 'utf8'); t4 = committed === LM.text(live) && live.classes.length === model.classes.length && live.classes.every((c, i) => c.ifc_class === model.classes[i].ifc_class && c.count === model.classes[i].count);
    t4txt = `the panel's ${model.classes.length} shapes = the ${live.classes.length} classes of ${LM.SAMPLE} (${live.elements} elements), and the committed light_model.gen.json is what the DB gives`; }
  say(`  ${t4 === null ? 'INCONCLUSIVE' : t4 ? 'PASS' : 'FAIL'} T4 ${t4txt}`);

  // T5 the hand-kept list: every line names a table of the dictionary and a declared effect; coverage of the tables the viewer and the modeller touch
  const known = new Set(hand('SELECT Name FROM CF_Table').map(t => t.Name)), entries = Object.entries(model.tables);
  const badEntries = entries.filter(([t, e]) => !known.has(t) || model.effects[e.effect] == null || !(e.on === 'elements' || typeof e.on === 'string' || (Array.isArray(e.on) && e.on.every(c => classes.has(c)))));
  const bim = hand("SELECT t.Name, t.Source, (SELECT COUNT(*) FROM CF_TableAccess a WHERE a.TableName = t.Name AND a.File NOT LIKE 'erp/%') n FROM CF_Table t WHERE (t.Apps LIKE '%viewer%' OR t.Apps LIKE '%modeller%') AND t.Kind NOT IN ('run-time name', 'none')");
  const own = bim.filter(t => !/^db:ad_seed\.db/.test(t.Source)), mapped = own.filter(t => model.tables[t.Name]), sites = a => a.reduce((n, t) => n + t.n, 0);
  const planted = Object.assign({}, model.tables, { zz_no_such_table: { effect: 'moves', on: 'elements' } }), redEntry = Object.keys(planted).filter(t => !known.has(t)).length === badEntries.filter(([t]) => !known.has(t)).length + 1;
  const t5 = badEntries.length === 0 && mapped.length >= 20 && redEntry;
  say(`  ${t5 ? 'PASS' : 'FAIL'} T5 light_model.json: ${entries.length} lines, ${badEntries.length} name a table or effect that does not exist${badEntries.length ? ' (' + badEntries.map(b => b[0]).slice(0, 5).join(', ') + ')' : ''} · coverage: ${mapped.length} of ${own.length} BIM tables the viewer and the modeller touch (${sites(mapped)} of ${sites(own)} touching places); ${bim.length - own.length} more are ERP tables (the trade cycle, T11) · red: a planted line for a table that does not exist is caught=${redEntry}`);

  // T10 the ERP model file is what the dictionary gives (the generator re-run), and a hand-SQL read of the dictionary agrees table by table
  const liveE = await EM.read(ROOT); let t10 = null, t10txt = EM.SEED + ' is not on this machine: the ERP picture is not judged against the dictionary (INCONCLUSIVE)';
  if (liveE && seed) { const names = Object.keys(E.zoom).concat(Object.keys(E.byTab)), differ = names.filter(t => { const a = [...dictWindows(t)].sort().join('|'), b = (E.zoom[t] || E.byTab[t]).slice().sort().join('|'); return a !== b; });
    t10 = fs.readFileSync(EM.OUT(ROOT), 'utf8') === EM.text(liveE) && names.length > 100 && differ.length === 0;
    t10txt = `erp_model.gen.json is what ${EM.SEED} gives (${Object.keys(E.zoom).length} tables by their Zoom window, ${Object.keys(E.byTab).length} by a tab, ${E.windows} windows); hand SQL on the dictionary disagrees on ${differ.length} of ${names.length} tables${differ.length ? ' (' + differ.slice(0, 5).join(', ') + ')' : ''}`; }
  say(`  ${t10 === null ? 'INCONCLUSIVE' : t10 ? 'PASS' : 'FAIL'} T10 ${t10txt}`);

  // T11 the hand list of the trade cycle: every window is an active AD window (red: a planted one is caught), none is named twice, a hand-placed table has no window in the dictionary; coverage X of N ERP tables the code touches
  let t11 = null, redWin = false, erpMapped = [], erpAll = [], t11txt = 'no dictionary on this machine (INCONCLUSIVE)';
  if (seed) { const active = new Set(seedQ("SELECT name FROM ad_window WHERE isactive = 'Y'").map(v => v[0])), named = E.documents.concat(E.beside).flatMap(g => g.windows);
    const badWin = w => w.filter(x => !active.has(x)), twice = named.filter((w, i) => named.indexOf(w) !== i);
    const badPlaced = Object.entries(E.placed).filter(([t, id]) => !known.has(t) || !E.ids.has(id) || dictWindows(t).size > 0).map(x => x[0]);
    redWin = badWin(named.concat('Zz No Such Window')).length === badWin(named).length + 1;
    erpAll = hand("SELECT t.Name, (SELECT COUNT(*) FROM CF_TableAccess a WHERE a.TableName = t.Name) n FROM CF_Table t WHERE t.Source LIKE 'db:ad_seed.db%' AND t.Kind NOT IN ('run-time name', 'none')");
    const at = t => TP.placeErp(E, t.Name); erpMapped = erpAll.filter(t => at(t).shapes.length); const other = erpAll.filter(t => /another module/.test(at(t).why)), none = erpAll.filter(t => /on no window/.test(at(t).why));
    t11 = badWin(named).length === 0 && twice.length === 0 && badPlaced.length === 0 && redWin && erpMapped.length + other.length + none.length === erpAll.length && erpMapped.length >= 50;
    t11txt = `light_model.json "erp": ${E.documents.length} documents and ${E.beside.length} groups name ${named.length} windows, ${badWin(named).length} not an active window of the dictionary, ${twice.length} named twice, ${badPlaced.length} hand-placed tables wrong${badPlaced.length ? ' (' + badPlaced.join(', ') + ')' : ''} · coverage: ${erpMapped.length} of ${erpAll.length} ERP tables the code touches (${sites(erpMapped)} of ${sites(erpAll)} touching places); ${other.length} are another module's (${sites(other)} places), ${none.length} stand on no window (${sites(none)} places): each listed "not on the picture" · red: a planted window the dictionary does not hold is caught=${redWin}; a document lit through a window that is not the table's is refused=${redErp}`; }
  say(`  ${t11 === null ? 'INCONCLUSIVE' : t11 ? 'PASS' : 'FAIL'} T11 ${t11txt}`);

  // T12 the class refinement, over EVERY table-access row of the dictionary whose statement holds a class literal on a table of the building picture.
  //     The judge is a plain read of the text, written apart from the rule: narrowed → the named classes are exactly the quoted Ifc words of the statement; not narrowed → nothing is claimed.
  const litRows = hand("SELECT File, Line, TableName, Mode, SqlText FROM CF_TableAccess WHERE SqlText LIKE '%''Ifc%'").filter(a => { const e = model.tables[a.TableName]; return e && (e.on === 'elements' || Array.isArray(e.on)); });
  const quoted = t => [...new Set((t.match(/'Ifc[A-Za-z0-9]+'/g) || []).map(x => x.slice(1, -1)))].sort().join(',');
  let nNarrow = 0, nWhole = 0, badNarrow = []; const whyWhole = {};
  for (const a of litRows) { const c = TP.classesNamed(a.SqlText);
    if (c.narrow) { nNarrow++; if (c.classes.join(',') !== quoted(a.SqlText) || / NOT | CASE | UNION |ifc_class\s*(!=|<>)/i.test(' ' + a.SqlText.replace(/IS\s+NOT\s+NULL/gi, '') + ' ')) badNarrow.push(a.File + ':' + a.Line); }
    else { nWhole++; whyWhole[c.why] = (whyWhole[c.why] || 0) + 1; } }
  const P = [["SELECT 1 FROM elements_meta WHERE ifc_class='IfcDoor'", 'IfcDoor'], ["SELECT 1 FROM elements_meta m WHERE m.ifc_class IN ('IfcWall', 'IfcSlab') AND x=1", 'IfcSlab,IfcWall'], ["WHERE (ifc_class='IfcDoor' OR ifc_class = 'IfcWindow') AND s=?", 'IfcDoor,IfcWindow'], ["WHERE ifc_class='IfcDoor' AND storey=${}", 'IfcDoor'],
    ["WHERE ifc_class NOT IN ('IfcSpace')", null], ["WHERE ifc_class != 'IfcSpace'", null], ["WHERE guid NOT IN (SELECT guid FROM elements_meta WHERE ifc_class='IfcSpace')", null], ["SELECT SUM(CASE WHEN ifc_class='IfcDoor' THEN 1 END) FROM elements_meta", null], ["SELECT 1 WHERE ifc_class='IfcDoor' UNION SELECT 2", null],
    ["WHERE ifc_class='IfcDoor' OR storey=?", null], ["FROM a LEFT JOIN elements_meta m ON m.guid=a.guid AND m.ifc_class='IfcDoor'", null], ["UPDATE elements_meta SET ifc_class='IfcDoor' WHERE guid=?", null], ["WHERE ifc_class='IfcDoor' ${}", null], ["WHERE type='IfcSpace'", null]];
  const plantedOk = P.filter(([q, want]) => { const c = TP.classesNamed(q); return want === null ? !c.narrow : c.narrow && c.classes.join(',') === want; }).length;
  const redNot = !TP.classesNamed(P[4][0]).narrow && !TP.classesNamed(P[6][0]).narrow && quoted(P[4][0]) === 'IfcSpace';   // a rule that only collected the quoted words would have narrowed these two to IfcSpace
  const t12 = !litRows.length ? null : badNarrow.length === 0 && plantedOk === P.length && redNot && nNarrow > 0;
  say(`  ${t12 === null ? 'INCONCLUSIVE' : t12 ? 'PASS' : 'FAIL'} T12 the class refinement: ${litRows.length} statements name a class on a table of the building picture; ${nNarrow} are narrowed to the classes named (${badNarrow.length} of them wrongly${badNarrow.length ? ': ' + badNarrow.slice(0, 5).join(', ') : ''}), ${nWhole} keep the whole building (${Object.entries(whyWhole).sort((x, y) => y[1] - x[1]).map(([k, n]) => k + ' ' + n).join(' · ')}) · planted statements exact ${plantedOk}/${P.length} · red: a NOT IN and a NOT IN (sub-select) are not narrowed=${redNot}`);

  // T13 (G14) the fields on the app. Over the sample: a field row listed "not on the picture" must be one no file sets. Over EVERY field row of the dictionary: how many stand on an owner.
  const fr = hand("SELECT a.FieldName, COUNT(*) n FROM CF_FieldAccess a WHERE a.FunctionName <> '(top level)' GROUP BY a.FieldName"), frAll = fr.reduce((n, r) => n + r.n, 0), frOwned = fr.filter(r => ownerOf(r.FieldName) !== null).reduce((n, r) => n + r.n, 0);
  const libOwn = TP.owners(st), ownSame = fr.filter(r => (libOwn.get(r.FieldName) || {}).file !== (ownerOf(r.FieldName) || undefined)).map(r => r.FieldName);
  // red: (a) a field with no writer: the function that reads it must list it, and light no tile for it; (b) the judge refuses an owner tile moved to another file
  const ph = hand("SELECT a.File, a.FunctionName, a.FunctionLine, a.FieldName FROM CF_FieldAccess a JOIN CF_Module m ON m.Name = a.File JOIN CF_Function f ON f.CF_Module_ID = m.CF_Module_ID AND f.Name = a.FunctionName AND f.Line = a.FunctionLine WHERE a.Mode = 'R' AND a.FunctionName <> '(top level)' AND NOT EXISTS (SELECT 1 FROM CF_FieldAccess w WHERE w.FieldName = a.FieldName AND w.Mode = 'W') AND (SELECT COUNT(*) FROM CF_Function g WHERE g.CF_Module_ID = f.CF_Module_ID AND g.Line <= f.Line AND g.EndLine >= f.Line) = 1 LIMIT 5");
  let redPhantom = ph.length > 0; for (const x of ph) { const o = await api.touchAt(x.File, x.FunctionLine); if (!(o.ok && o.fn.Name === x.FunctionName && o.notOnPicture.some(n => n.row.Name === x.FieldName && /no file sets/.test(n.why)) && !o.lit.some(l => /^own:/.test(l.shape) && l.fields.includes(x.FieldName)))) redPhantom = false; }
  const withOwn = rows.find(r => r.ownLit > 0); let redMoved = false;
  if (withOwn) { const c = cand.find(c => c.File === withOwn.file && c.FunctionName === withOwn.fn), o = await api.touchAt(c.File, c.FunctionLine), l = o.lit.find(x => /^own:/.test(x.shape));
    redMoved = ownLitOk(l, c.File) && !ownLitOk(Object.assign({}, l, { shape: 'own:zz/no_such_file.js' }), c.File) && !ownLitOk(Object.assign({}, l, { fields: l.fields.concat('zzNotARow') }), c.File); }
  const sOwn = rows.reduce((n, r) => n + r.ownLit, 0), sFiles = rows.reduce((n, r) => n + r.ownFiles, 0), sCalls = rows.reduce((n, r) => n + r.callLit, 0), sField = rows.reduce((n, r) => n + r.fieldRows, 0), sPh = rows.reduce((n, r) => n + r.phantomOff, 0), sBad = rows.reduce((n, r) => n + r.phantomBad, 0);
  const t13 = !sField ? null : sOwn > 0 && sCalls > 0 && sBad === 0 && ownSame.length === 0 && redPhantom && redMoved && frOwned > 0;
  say(`  ${t13 === null ? 'INCONCLUSIVE' : t13 ? 'PASS' : 'FAIL'} T13 fields on the app: in the sample ${sField} field rows light ${sOwn} owner lights on ${sFiles} owner tiles (${sCalls} are calls), ${sPh} are listed as set by no file (${sBad} of those wrongly) · the rule's owner = the hand-SQL owner for ${fr.length - ownSame.length} of ${fr.length} fields${ownSame.length ? ' (differ: ' + ownSame.slice(0, 5).join(', ') + ')' : ''} · over the whole dictionary ${frOwned} of ${frAll} field rows of named functions stand on an owner · red: a field no file sets lights nothing=${redPhantom}, an owner tile moved to another file or given a field that is not a row is refused=${redMoved}`);

  // T6 a function that touches nothing: said, nothing lit, its steps offered
  const quiet = hand("SELECT m.Name File, f.Name fn, f.Line, f.EndLine FROM CF_Function f JOIN CF_Module m ON m.CF_Module_ID = f.CF_Module_ID WHERE f.EndLine > f.Line + 3 AND NOT EXISTS (SELECT 1 FROM CF_Touch t WHERE t.File = m.Name AND t.FunctionName = f.Name) AND EXISTS (SELECT 1 FROM CF_Step s WHERE s.File = m.Name AND s.FunctionName = f.Name AND s.FunctionLine = f.Line) AND (SELECT COUNT(*) FROM CF_Function g WHERE g.CF_Module_ID = f.CF_Module_ID AND g.Line <= f.Line AND g.EndLine >= f.Line) = 1 ORDER BY m.Name, f.Line").filter((x, i) => i % 400 === 0).slice(0, 25);
  let quietOk = 0; for (const q of quiet) { const o = await api.touchAt(q.File, q.Line); if (o.ok && o.fn.Name === q.fn && o.empty && o.rows.length === 0 && o.lit.length === 0 && /touches no table/.test(o.message) && o.steps.length > 0) quietOk++; }
  const t6 = quiet.length >= 5 && quietOk === quiet.length; say(`  ${t6 ? 'PASS' : 'FAIL'} T6 a function that touches nothing: ${quietOk}/${quiet.length} say so, light no shape, and still show their steps`);

  // T7 the panel follows the cursor: open it, move the cursor, the object posted is the new function's; top-level code posts "no function" (red)
  const a = rows.find(r => r.lit > 0) || rows[0], b = rows.find(r => r.file !== a.file) || rows[1], lineOf = r => cand.find(c => c.File === r.file && c.FunctionName === r.fn).FunctionLine;
  await reg.commandFns['codeFacts.touchPanel'](a.file, lineOf(a)); const view = (reg.webviews || [])[0];
  const first = view && view.posted[view.posted.length - 1], sel = (file, line) => reg.onSelection({ textEditor: { document: { uri: { fsPath: path.join(ROOT, file) } }, selection: { active: { line: line - 1 } } }, selections: [{ active: { line: line - 1 } }] });
  let t7 = false, t7txt = 'no panel was made';
  if (view && reg.onSelection) { sel(b.file, lineOf(b)); await sleep(500); const second = view.posted[view.posted.length - 1];
    const spans = hand('SELECT f.Line a, f.EndLine b FROM CF_Function f JOIN CF_Module m ON m.CF_Module_ID = f.CF_Module_ID WHERE m.Name = ?', [b.file]), total = fs.readFileSync(path.join(ROOT, b.file), 'utf8').split('\n').length;
    let free = 0; for (let n = 1; n <= total; n++) if (!spans.some(x => x.a <= n && n <= x.b)) { free = n; break; }
    if (free) { sel(b.file, free); await sleep(500); } const third = view.posted[view.posted.length - 1];
    // a click on a row in the page asks the add-on to open that line
    const before = reg.opened.length; if (view.receive) await view.receive({ open: { file: a.file, line: lineOf(a) } }); const opened = reg.opened.length === before + 1;
    const followed = !!first && first.touch.ok && first.touch.fn.Name === a.fn && !!second && second.touch.ok && second.touch.fn.Name === b.fn && second.touch.file === b.file;
    const redTop = !!free && !!third && third.touch.ok === false && third.touch.why === 'no function';
    t7 = followed && redTop && opened; t7txt = `opened on ${a.fn}, cursor moved into ${b.fn}: the object posted is ${second && second.touch.fn ? second.touch.fn.Name : '?'} (followed=${followed}) · line ${free} of ${b.file} (top-level code) posts "no function", not the last function=${redTop} · a click on a row opens its file=${opened}`; }
  say(`  ${t7 ? 'PASS' : 'FAIL'} T7 ${t7txt}`);

  // T8 the page: no URL, a script only under its nonce, every source forbidden by default; listed in package.json; the page carries the model's shapes
  const page = view ? view.webview.html : '', pkg = JSON.parse(fs.readFileSync(path.join(EXT, 'package.json'), 'utf8')).contributes.commands.map(c => c.command);
  // the page's script is the lib's own text: it parses, and it carries the SAME render function the witness ran
  let parses = false; try { new Function('acquireVsCodeApi', 'document', 'window', TP.pageScript(model)); parses = true; } catch (e) { say('  page script does not parse: ' + e.message); }
  const sameRender = page.includes(TP.render.toString()) && page.includes(TP.pageScript(model));
  const t8 = parses && sameRender && !!page && !/https?:\/\//.test(page) && /default-src 'none'/.test(page) && /script-src 'nonce-[0-9a-f]{32}'/.test(page) && model.classes.every(c => page.includes(c.ifc_class)) && E.documents.every(d => page.includes(JSON.stringify(d.title).replace(/</g, '\\u003c'))) && page.includes('id="docs"') && pkg.includes('codeFacts.touchPanel') && reg.commands.includes('codeFacts.touchPanel') && view.opts.enableScripts === true && Array.isArray(view.opts.localResourceRoots) && view.opts.localResourceRoots.length === 0;
  say(`  ${t8 ? 'PASS' : 'FAIL'} T8 the page names no http(s) URL, forbids every source but its own nonce, may load no file, holds the ${model.classes.length} shapes and the ${E.documents.length} documents; its script parses and carries the very render function T9 ran (${parses && sameRender}); the command is registered and listed`);

  context.subscriptions.forEach(d => { try { d.dispose(); } catch (e) { /* stub */ } }); restore && restore(); db.close(); if (seed) seed.close();
  const red = (w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + (redEntry ? 1 : 0) + (t7 ? 1 : 0) + (redWin ? 1 : 0) + (redErp ? 1 : 0) + (redNot ? 1 : 0) + (redPhantom ? 1 : 0) + (redMoved ? 1 : 0);
  const verdict = !rows.length ? 'INCONCLUSIVE' : (w.fail === 0 && (redErp || !seed) && t4 !== false && t10 !== false && t11 !== false && t12 !== false && t13 !== false && t5 && t6 && t7 && t8) ? (t4 === null || t10 === null || t11 === null || t12 === null || t13 === null ? 'INCONCLUSIVE' : 'PASS') : 'FAIL';
  say(`§CODEFACTS_PANEL functions=${rows.length} rows_same=${rows.filter(r => r.rowsSame).length}/${rows.length} lit=${rows.reduce((n, r) => n + r.lit, 0)} lit_backed=${rows.filter(r => r.litBacked).length}/${rows.length} drawn_same=${rows.filter(r => r.drawnOk).length}/${rows.length} not_on_picture=${rows.reduce((n, r) => n + r.off, 0)} mapped=${mapped.length}/${own.length} shapes=${model.classes.length} erp_lit=${rows.reduce((n, r) => n + r.erpLit, 0)} erp_mapped=${erpMapped.length}/${erpAll.length} docs=${E.documents.length} class_named=${nNarrow}/${litRows.length} named_lit=${rows.reduce((n, r) => n + r.namedLit, 0)} field_lit=${sOwn} owners=${sFiles} fields_owned=${frOwned}/${frAll} calls=${sCalls} empty_said=${quietOk}/${quiet.length} follows_cursor=${t7 ? 'Y' : 'N'} red=${red}/8 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
