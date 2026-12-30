#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — W-AD-REF (bim-compiler prompts/JASAD_ROADMAP.md letter V, V1). READ THE LOG after every run: the §AD_REF_W lines carry the evidence, the exit code does not.
// PROVES: devtools/code-facts/ad_ref.js, devtools/hover/erp_hover.js, devtools/code-facts/saved.js
// ISSUE it proves or disproves: "the editor tools read the Application Dictionary only as a COPY (the seed's CREATE, a generated JSON), so they know a column exists and nothing
//   of what the dictionary says about it, and a module staged later is invisible to them". After V1 the dictionary is ASKED at the moment of the question.
//   A1 WHAT A REFERENCE HOLDS = hand SQL, on EVERY column of a list, table, table-direct or search reference (not a sample): the list's values, the table pointed at.
//      The hand side is bulk SQL written here, apart from erp_hover.js refOf.
//      (The two sides are joined on the character 1, not on '|': the Operation list holds a value '|', and the first run counted that as 3 wrong columns: the witness's fault.)
//   A2 RED CONTROL for A1: a reader that names a table-direct target without asking whether that table exists ("the name without _ID") must be counted WRONG by the same judge
//      on the columns where no such table exists. INCONCLUSIVE if the dictionary has no such column (the red could not bite).
//   A3 DYNAMIC, the point of the letter: a table, two columns, a three-value list, a window, a tab and two fields are INSERTed into a scratch copy of the dictionary (the rows a
//      staged module leaves). With nothing rebuilt, columns / list / windowsOf / column answer for it. RED: the generated copy (devtools/code-facts/erp_model.gen.json) does not
//      know the table; and the app's own dictionary, asked the same, says "no such table" (so the answer did come from the file).
//   A4 FROM THE WINDOW TO THE CODE AND BACK = hand SQL: the tabs of "Sales Order", the statements on its first tab's table (the Code Dictionary), and the file that writes it
//      most leads back to that window. INCONCLUSIVE part when the Code Dictionary is not built.
//   A5 THE VERB AND THE SAVED QUESTIONS, as a person types them (child processes): `ad <Table>.<Column> --json` = the lib's rows; `q @list` = the list; one typed expression
//      with a Query on an AD_ table AND a Query on a CF_ table answers both; a question that names AD, run without the dictionary opened (the add-on's path), says where to ask.
//   A6 NO COPY: after all of the above the Code Dictionary holds no AD_ table and the run left no new file under devtools/ (git's own list).
//   A8 UNPORTED: `q @unported` (X of N callouts and button processes with no registered JavaScript; N from the dictionary alone) = erp/ad_callout.js coverageScan(), the engine's
//      own count, and hand SQL for the processes; every name it lists is absent by the engine's own lookup. (The parity lane keeps no dictionary-wide count: asked 2026-12-24.)
//   A7 NO DICTIONARY SAID: open() on a tree with no erp/ad_seed.db answers ok=false with the reason; nothing throws.
// Run it alone, at low priority:  nice -n 19 ionice -c3 node devtools/code-facts/tests/witness_ad_ref.js < /dev/null > <log>
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..'), CF = path.join(ROOT, 'devtools', 'code-facts'), CLI = path.join(CF, 'code-facts.js');
const R = require(path.join(CF, 'ad_ref.js')), SAVED = require(path.join(CF, 'saved.js')), Query = require(path.join(CF, 'query.js'));
let fail = 0, inconclusive = []; const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fail++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const child = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6, env: process.env }); return { status: r.status, out: r.stdout || '', err: r.stderr || '' }; };

(async () => {
  const D = await R.open({ root: ROOT });
  if (!D.ok) { console.log('§AD_REF_W verdict=INCONCLUSIVE why=' + JSON.stringify(D.why)); process.exit(0); }
  console.log(D.line);
  const q = D.q, H = D.hover;

  // ── A1: what a reference holds = hand SQL, the whole population ────────────────────────────────────────────────────────────────────────────────────────────────────
  const hand = {};   // 'table.column' (lower) -> { values: 'A=x|B=y' } or { target } or {}
  const key = (t, c) => String(t).toLowerCase() + '.' + String(c).toLowerCase();
  const pop = q("SELECT t.tablename AS t, c.columnname AS c, c.ad_reference_id AS ref, c.ad_reference_value_id AS rv FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id WHERE c.ad_reference_id IN (17, 28, 18, 19, 30) ORDER BY 1, 2");
  pop.forEach(p => { hand[key(p.t, p.c)] = {}; });
  q("SELECT t.tablename AS t, c.columnname AS c, group_concat(l.value || '=' || l.name, char(1)) AS v FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id " +
    "JOIN (SELECT ad_reference_id, value, name FROM ad_ref_list WHERE isactive = 'Y' ORDER BY ad_reference_id, value) l ON l.ad_reference_id = c.ad_reference_value_id WHERE c.ad_reference_id IN (17, 28) GROUP BY c.ad_column_id")
    .forEach(r => { hand[key(r.t, r.c)] = { values: String(r.v).split('\u0001').sort().join('\u0001') }; });
  q("SELECT t.tablename AS t, c.columnname AS c, x.tablename AS target FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id JOIN ad_ref_table rt ON rt.ad_reference_id = c.ad_reference_value_id " +
    "JOIN ad_table x ON x.ad_table_id = rt.ad_table_id WHERE c.ad_reference_id IN (18, 30) AND c.ad_reference_value_id IS NOT NULL")
    .forEach(r => { hand[key(r.t, r.c)] = { target: r.target }; });
  q("SELECT t.tablename AS t, c.columnname AS c, x.tablename AS target FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id " +
    "JOIN ad_table x ON lower(x.tablename) = lower(substr(c.columnname, 1, length(c.columnname) - 3)) WHERE (c.ad_reference_id = 19 OR (c.ad_reference_id = 30 AND c.ad_reference_value_id IS NULL)) AND lower(c.columnname) LIKE '%\\_id' ESCAPE '\\'")
    .forEach(r => { hand[key(r.t, r.c)] = { target: r.target }; });
  const shape = s => s.values ? { values: s.values.map(v => v.value + '=' + v.name).sort().join('\u0001') } : s.target ? { target: s.target } : {};
  const judge = reader => { let wrong = 0; const first = []; pop.forEach(p => { const got = reader(p); if (!same(got, hand[key(p.t, p.c)])) { wrong++; if (first.length < 5) first.push(p.t + '.' + p.c + ' got=' + JSON.stringify(got) + ' hand=' + JSON.stringify(hand[key(p.t, p.c)])); } }); return { wrong, first }; };
  const t1 = Date.now(), J = judge(p => shape(H.stackFor(p.t, p.c, D.ctx)));
  const withValues = pop.filter(p => hand[key(p.t, p.c)].values).length, withTarget = pop.filter(p => hand[key(p.t, p.c)].target).length;
  J.first.forEach(x => console.log('  §AD_REF_W A1 WRONG ' + x));
  ok('A1 what a reference holds = hand SQL, every list / table / table-direct / search column', pop.length > 0 && J.wrong === 0, 'columns=' + pop.length + ' with_values=' + withValues + ' with_target=' + withTarget + ' wrong=' + J.wrong + ' ms=' + (Date.now() - t1));

  // ── A2: the red control: a target named without asking whether the table exists ───────────────────────────────────────────────────────────────────────────────────
  const noTable = pop.filter(p => (Number(p.ref) === 19 || (Number(p.ref) === 30 && p.rv == null)) && /_id$/i.test(p.c) && !hand[key(p.t, p.c)].target);
  const naive = p => { const s = shape(H.stackFor(p.t, p.c, D.ctx)); return (Number(p.ref) === 19 || (Number(p.ref) === 30 && p.rv == null)) && /_id$/i.test(p.c) ? { target: String(p.c).slice(0, -3) } : s; };
  const JR = judge(naive);
  const redBites = noTable.length > 0;
  if (!redBites) inconclusive.push('A2: the dictionary has no table-direct column whose name points at no table, the red control could not bite');
  ok('A2 RED: a reader that names a target without asking is counted wrong', !redBites || JR.wrong >= noTable.length, 'columns_with_no_such_table=' + noTable.length + ' naive_wrong=' + JR.wrong + (noTable[0] ? ' e.g. ' + noTable[0].t + '.' + noTable[0].c : ''));

  // ── A3: dynamic: a staged module's rows, asked with nothing rebuilt ──────────────────────────────────────────────────────────────────────────────────────────────
  const SQL = await require(process.env.SQLJS)(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_ad_ref_')), planted = path.join(tmp, 'staged_tenant.db');
  const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db'))), T = 99900001, RF = 99900002, W = 99900003;
  db.run("INSERT INTO ad_table (ad_table_id, tablename, name, isactive, entitytype) VALUES (" + T + ", 'ZZ_Staged', 'Staged Thing', 'Y', 'U')");
  db.run("INSERT INTO ad_reference (ad_reference_id, name, validationtype, isactive) VALUES (" + RF + ", 'ZZ_Staged Kind', 'L', 'Y')");
  ['A=Alpha', 'B=Beta', 'C=Gamma'].forEach((v, i) => db.run("INSERT INTO ad_ref_list (ad_ref_list_id, ad_reference_id, value, name, isactive) VALUES (?, ?, ?, ?, 'Y')", [RF + 10 + i, RF, v.split('=')[0], v.split('=')[1]]));
  db.run("INSERT INTO ad_column (ad_column_id, ad_table_id, columnname, name, help, ad_reference_id, ad_reference_value_id, ismandatory, isactive, seqno) VALUES (" + (T + 10) + ", " + T + ", 'ZZ_Kind', 'Kind', 'The kind of staged thing', 17, " + RF + ", 'Y', 'Y', 10)");
  db.run("INSERT INTO ad_column (ad_column_id, ad_table_id, columnname, name, ad_reference_id, ismandatory, isactive, seqno) VALUES (" + (T + 11) + ", " + T + ", 'C_BPartner_ID', 'Business Partner', 19, 'N', 'Y', 20)");
  db.run("INSERT INTO ad_window (ad_window_id, name, isactive) VALUES (" + W + ", 'ZZ Staged Window', 'Y')");
  db.run("INSERT INTO ad_tab (ad_tab_id, ad_window_id, ad_table_id, name, seqno, tablevel, isreadonly, isactive) VALUES (" + (W + 1) + ", " + W + ", " + T + ", 'Staged', 10, 0, 'N', 'Y')");
  db.run("INSERT INTO ad_field (ad_field_id, ad_tab_id, ad_column_id, name, isdisplayed, isactive) VALUES (" + (W + 10) + ", " + (W + 1) + ", " + (T + 10) + ", 'Kind', 'Y', 'Y')");
  db.run("INSERT INTO ad_field (ad_field_id, ad_tab_id, ad_column_id, name, isdisplayed, isactive) VALUES (" + (W + 11) + ", " + (W + 1) + ", " + (T + 11) + ", 'Business Partner', 'Y', 'Y')");
  fs.writeFileSync(planted, Buffer.from(db.export())); db.close();
  const B = await R.open({ root: ROOT, ad: planted });
  let staged = { cols: [], list: [], wins: [], col: [] };
  if (B.ok) staged = { cols: R.columns(B, 'ZZ_Staged'), list: R.list(B, 'zz_staged', 'zz_kind'), wins: R.windowsOf(B, 'ZZ_Staged'), col: R.column(B, 'ZZ_Staged', 'ZZ_Kind') };
  const seen = [staged.cols.length === 2, same(staged.cols.map(c => c.Column), ['ZZ_Kind', 'C_BPartner_ID']), staged.cols[0] && staged.cols[0].Holds === 'A=Alpha, B=Beta, C=Gamma' && staged.cols[0].Mandatory === 'Y',
    staged.cols[1] && staged.cols[1].Holds === '-> C_BPartner', same(staged.list, [{ Value: 'A', Name: 'Alpha' }, { Value: 'B', Name: 'Beta' }, { Value: 'C', Name: 'Gamma' }]),
    staged.wins.length === 1 && staged.wins[0].Window === 'ZZ Staged Window' && staged.wins[0].Tab === 'Staged', staged.col.some(r => r.Kind === 'name' && r.Name === 'Kind' && r.Note === 'The kind of staged thing'),
    staged.col.some(r => r.Kind === 'shown on' && r.Name === 'ZZ Staged Window > Staged')];
  let gen = null; try { gen = JSON.parse(fs.readFileSync(path.join(CF, 'erp_model.gen.json'), 'utf8')); } catch (e) { /* the generated copy may be gone one day (roadmap V4): then this red has nothing to read */ }
  const copyKnows = gen ? !!((gen.zoom || {}).zz_staged || (gen.byTab || {}).zz_staged) : null, ownKnows = R.columns(D, 'ZZ_Staged').length > 0;
  if (gen == null) inconclusive.push('A3: the generated copy erp_model.gen.json is not there, its red was not judged');
  ok('A3 a staged module answers with nothing rebuilt', B.ok && seen.every(Boolean), 'opened=' + (B.ok ? 'Y' : 'N ' + B.why) + ' seen=' + seen.filter(Boolean).length + '/' + seen.length + ' source=' + JSON.stringify(B.source || ''));
  ok('A3 RED: the generated copy does not know it; the app\'s own dictionary does not either', copyKnows !== true && !ownKnows, 'generated_copy_knows=' + (copyKnows == null ? 'not there' : copyKnows ? 'Y' : 'N') + ' own_dictionary_knows=' + (ownKnows ? 'Y' : 'N'));

  // ── A4: from the window to the code and back = hand SQL ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  const dictFile = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(ROOT);
  let a4 = 'not judged', dictOk = fs.existsSync(dictFile), copied = 'not judged';
  if (!dictOk) { inconclusive.push('A4, A5 (the typed expression), A6: the Code Dictionary is not built (' + dictFile + '): node devtools/code-facts/code-facts.js dict'); }
  else {
    const dd = new SQL.Database(fs.readFileSync(dictFile)), Q = Query.on(dd), one = (sql, p) => { const st = dd.prepare(sql); st.bind(p || []); const o = st.step() ? st.getAsObject() : {}; st.free(); return o; };
    const rows = R.codeOfWindow(D, Q, 'sales order');
    const handTabs = q("SELECT tb.name AS tab, t.tablename AS t FROM ad_tab tb JOIN ad_window w ON w.ad_window_id = tb.ad_window_id JOIN ad_table t ON t.ad_table_id = tb.ad_table_id WHERE w.name = 'Sales Order' AND tb.isactive = 'Y' AND w.isactive = 'Y' ORDER BY tb.seqno");
    const first = rows[0] || {}, hr = one("SELECT count(*) AS n FROM CF_TableAccess WHERE lower(TableName) = ? AND Mode = 'R'", [String(first.Table).toLowerCase()]).n, hw = one("SELECT count(*) AS n FROM CF_TableAccess WHERE lower(TableName) = ? AND Mode = 'W'", [String(first.Table).toLowerCase()]).n;
    const back = first.TopWriter ? R.windowOf(D, Q, first.TopWriter) : [];
    const handTop = one("SELECT File, count(*) AS n FROM CF_TableAccess WHERE lower(TableName) = ? AND Mode = 'W' GROUP BY File ORDER BY n DESC, File LIMIT 1", [String(first.Table).toLowerCase()]).File || '';
    // a file that touches the table only through a REGISTRATION (the model layer's hooks) leads to the window too; the independent side is the model layer's own list and the file's text
    const regFile = 'erp/model_order.js', reg = R.windowOf(D, Q, regFile), regHand = !!(D.ctx.models.describe().models || {}).c_order && /c_order/i.test(fs.readFileSync(path.join(ROOT, regFile), 'utf8'));
    const regOk = regHand && reg.some(r => r.Table === 'c_order' && r.Mode === 'on save' && r.Window === 'Sales Order');
    const none = R.codeOfWindow(D, Q, 'no such window zz').length === 0 && R.windowsLike(D, 'sales ord').indexOf('Sales Order') >= 0;
    const good = rows.length > 0 && same(rows.map(r => r.Tab + '|' + r.Table), handTabs.map(r => r.tab + '|' + r.t)) && first.Reads === hr && first.Writes === hw && hr + hw > 0 && back.some(r => r.Window === 'Sales Order') && none && first.TopWriter === handTop && regOk;
    a4 = 'tabs=' + rows.length + '/' + handTabs.length + ' first=' + first.Table + ' reads=' + first.Reads + '/' + hr + ' writes=' + first.Writes + '/' + hw + ' top_writer=' + first.TopWriter + (first.TopWriter === handTop ? '' : ' (hand ' + handTop + ')') + ' registration_leads_to_window=' + (regOk ? 'Y' : 'N') + ' leads_back=' + (back.some(r => r.Window === 'Sales Order') ? 'Y' : 'N') + ' unknown_window_empty=' + (none ? 'Y' : 'N');
    ok('A4 from the window to the code and back = hand SQL', good, a4);
    // A6: no copy
    const adInDict = one("SELECT count(*) AS n FROM sqlite_master WHERE lower(name) LIKE 'ad\\_%' ESCAPE '\\'").n; dd.close(); copied = adInDict;
    let newFiles = '?'; try { newFiles = cp.execFileSync('git', ['-C', ROOT, 'status', '--porcelain', '--untracked-files=all', '--', 'devtools'], { encoding: 'utf8' }).split('\n').filter(l => /^\?\?/.test(l) && !/witness_ad_ref\.js$|ad_ref\.js$/.test(l)).length; } catch (e) { /* no git */ }
    ok('A6 nothing was copied: no AD_ table in the Code Dictionary, no new file under devtools/', adInDict === 0 && (newFiles === 0 || newFiles === '?'), 'ad_tables_in_code_dictionary=' + adInDict + ' new_files_under_devtools=' + newFiles);
  }

  // ── A5: the verb and the saved questions, as typed ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const lib = R.column(D, 'C_Order', 'DocStatus'), v = child(['ad', 'C_Order.DocStatus', '--json']);
  let verbRows = null; try { verbRows = JSON.parse(v.out); } catch (e) { /* not JSON */ }
  const l = child(['q', '@list', 'C_Order', 'DocStatus', '--json']); let listRows = null; try { listRows = JSON.parse(l.out); } catch (e) { /* */ }
  const unknown = child(['ad', 'ZZ_No_Such_Table']);
  let both = 'not judged', bothOk = true;
  if (dictOk) { const e = child(['q', '({ window: new Query("AD_Window","Name=?").setParameters("Sales Order").count(), code: new Query("CF_TableAccess","lower(TableName)=?").setParameters("c_order").count() })', '--json']);
    let o = null; try { o = JSON.parse(e.out); } catch (x) { /* */ } bothOk = !!o && o.window === 1 && o.code > 0; both = o ? 'window=' + o.window + ' code=' + o.code : 'no answer: ' + e.err.split('\n').slice(-2).join(' '); }
  let said = ''; try { SAVED.run('AD.column("C_Order","DocStatus")', Query.on({ query: () => [] })); } catch (e) { said = e.message; }
  ok('A5 the verb and the saved questions answer as the lib does', lib.length > 5 && same(verbRows, lib) && same(listRows, R.list(D, 'C_Order', 'DocStatus')) && listRows.length > 0 && unknown.status === 1 && /no table ZZ_No_Such_Table/.test(unknown.err) && bothOk && said === SAVED.NO_AD,
    'verb_rows=' + (verbRows ? verbRows.length : 'none') + '/' + lib.length + ' list_values=' + (listRows ? listRows.length : 'none') + ' unknown_table_said=' + (unknown.status === 1 ? 'Y' : 'N') + ' one_expression_both_sides=(' + both + ') without_the_dictionary_says_where=' + (said === SAVED.NO_AD ? 'Y' : 'N'));

  // ── A8: what the dictionary names and nothing is registered for = the engine's own count (callouts) and hand SQL (processes) ───────────────────────────────────
  const U = R.unported(D), sum = k => (U.find(r => r.Kind === k && /^\(all/.test(r.Name)) || {}).Ported;
  let cs = null, csWhy = ''; try { cs = D.ctx.callouts.coverageScan(); } catch (e) { csWhy = String(e && e.message).split('\n')[0]; }
  const pd = D.ctx.processes.describe(), isPorted = cn => !!((pd.processes || {})[cn] || (pd.handlers || {})[cn]);
  // a column counts only when its table is in the dictionary (the first run's hand SQL left that join out and counted 3 classes more, on columns of no table: the witness's fault)
  const pc = q("SELECT DISTINCT p.classname AS cn FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id JOIN ad_process p ON p.ad_process_id = c.ad_process_id WHERE c.isactive = 'Y' AND p.classname IS NOT NULL AND p.classname <> ''").map(r => r.cn);
  const handProc = pc.filter(isPorted).length + ' of ' + pc.length, engineCall = cs ? cs.distinctPorted + ' of ' + cs.distinct : null;
  if (!cs) inconclusive.push('A8: the engine\'s own callout count could not be asked (' + csWhy + ')');
  const listed = U.filter(r => r.Ported === 'N'), listedOk = listed.every(r => r.Kind === 'process' ? !isPorted(r.Name) : !D.ctx.callouts.hasCallout(r.Name));
  ok('A8 unported: X of N = the engine\'s own callout count and hand SQL for processes; every listed name is absent by the engine\'s own lookup', (!cs || sum('callout') === engineCall) && sum('process') === handProc && pc.length > 0 && listedOk,
    'callouts=' + sum('callout') + ' engine=' + (engineCall || 'not asked') + ' processes=' + sum('process') + ' hand=' + handProc + ' listed=' + listed.length + ' listed_all_absent=' + (listedOk ? 'Y' : 'N'));

  // ── A7: no dictionary ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'w_ad_ref_empty_')); let N = null, threw = '';
  try { N = await R.open({ root: empty }); } catch (e) { threw = e.message; }
  ok('A7 no dictionary: said, not thrown', !threw && N && N.ok === false && /no Application Dictionary/.test(N.why || ''), threw ? 'threw ' + threw : JSON.stringify(N && N.why));
  try { fs.rmSync(tmp, { recursive: true, force: true }); fs.rmSync(empty, { recursive: true, force: true }); } catch (e) { /* scratch */ }

  inconclusive.forEach(x => console.log('§AD_REF_W NOT JUDGED ' + x));
  const verdict = fail ? 'FAIL' : inconclusive.length ? 'INCONCLUSIVE' : 'PASS';
  console.log('§AD_REF_W ad=' + JSON.stringify(D.source) + ' reference_columns=' + pop.length + ' same_as_hand_sql=' + (pop.length - J.wrong) + '/' + pop.length + ' staged_seen=' + seen.filter(Boolean).length + '/' + seen.length +
    ' window_to_code=(' + a4 + ') copied_rows=' + copied + ' unported=(callouts ' + sum('callout') + ', processes ' + sum('process') + ')' + ' no_ad_said=' + (N && N.ok === false ? 'Y' : 'N') + ' planted=' + (seen.every(Boolean) ? '1/1' : '0/1') + ' red=' + ((redBites && JR.wrong >= noTable.length ? 1 : 0) + (copyKnows === false && !ownKnows ? 1 : 0)) + '/2' +
    ' failed=' + fail + ' not_judged=' + inconclusive.length + ' verdict=' + verdict);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('§AD_REF_W verdict=FAIL threw=' + JSON.stringify(String(e && e.stack || e).split('\n').slice(0, 3).join(' | '))); process.exit(1); });
