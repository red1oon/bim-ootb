#!/usr/bin/env node
// WITNESS W-CF-QUERY — the read-only port of iDempiere's Query (devtools/code-facts/query.js) and the terminal verb `code-facts q`.
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G1 BUILD SPEC" (claims Q1-Q8). Issue: bim-ootb #4149.
// Read the log after every run: exit code is not evidence. Verdict line: §CF_QUERY … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the port answers differently from the Java it copies". A person who types the Query they know
// must get the rows the same question gives in plain SQL, from the statement Query.java would build, and an error where the Java errors.
// PROVES: devtools/code-facts/query.js Q1-Q6, devtools/code-facts/code-facts.js Q7
//
// POPULATION: every ported method, asked on three real databases: the code dictionary generated in this run from this tree,
// a real building DB, and erp/ad_seed.db (the IsActive case, with a real inactive record).
// Independent sides: hand-written SQL run through db.exec (not the class's prepare / step path); expected statement text written
// from Query.java's buildSQL (:842) and POInfo.buildSelect (:841); the CLI as a spawned process.
// RED CONTROLS: three sabotaged copies of query.js (brackets round the where clause removed; firstOnly no longer throws; the
// parameter-count check removed) must each be caught by the same judge.
// INCONCLUSIVE, never PASS: no building DB or no ad_seed.db on this machine.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process');
const paths = require('../../../witness_kit/paths.js');
const { Witness } = require('../../../witness_kit/contract');
const gen = require('../../../scripts/gen_code_dict.js');
const QFILE = path.join(__dirname, '..', 'query.js'), CLI = path.join(__dirname, '..', 'code-facts.js'), ROOT = paths.ootb();
const Query = require(QFILE);

const lines = [];
const say = l => { lines.push(l); console.log(l); };
const firstExisting = a => a.find(p => fs.existsSync(p) && fs.statSync(p).size > 100e3) || null;
const str = v => JSON.stringify(v);

(async () => {
  const SQL = await require(paths.nodeModule('sql.js'))();
  const bldFile = firstExisting([paths.ootb('buildings', 'Duplex_extracted.db'), paths.home('bim-ootb', 'buildings', 'Duplex_extracted.db')]);
  const erpFile = firstExisting([paths.ootb('erp', 'ad_seed.db'), paths.home('bim-ootb', 'erp', 'ad_seed.db')]);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfquery-')), cfFile = path.join(tmp, 'code_facts.db');
  await gen.writeDb(await gen.build({ root: ROOT, app: 'viewer' }), cfFile);
  const cf = new SQL.Database(fs.readFileSync(cfFile));
  const bld = bldFile ? new SQL.Database(fs.readFileSync(bldFile)) : null, erp = erpFile ? new SQL.Database(fs.readFileSync(erpFile)) : null;
  const fix = new SQL.Database(); fix.exec('CREATE TABLE nokey (a, b); CREATE TABLE twokeys (a, b, PRIMARY KEY (a, b)); INSERT INTO nokey VALUES (1, 2)');   // error paths only
  /** the independent path: db.exec, rows mapped by hand */
  const hand = (db, sql, params) => { const r = db.exec(sql, params || []); return r[0] ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) : []; };
  const one = (db, sql, params) => { const r = hand(db, sql, params); return r.length ? Object.values(r[0])[0] : null; };

  // the column list POInfo would hold: read from the table itself, in table order (the clause structure around it is the Java's, written here by hand)
  const colsOf = (db, t) => hand(db, `SELECT name FROM pragma_table_info('${t}')`).map(r => r.name);
  const TA = colsOf(cf, 'CF_TableAccess').join(','), MO = colsOf(cf, 'CF_Module').join(','), FN = colsOf(cf, 'CF_Function');
  const aFile = one(cf, "SELECT File FROM CF_Module ORDER BY File LIMIT 1");
  // a real inactive and a real active record of one ERP table: brackets round the where clause decide the answer
  let inact = null;
  if (erp) for (const [t, k] of [['AD_Window', 'AD_Window_ID'], ['AD_Tab', 'AD_Tab_ID'], ['AD_Menu', 'AD_Menu_ID']]) {
    const n = one(erp, `SELECT ${k} FROM ${t} WHERE IsActive='N' ORDER BY ${k} LIMIT 1`), y = one(erp, `SELECT ${k} FROM ${t} WHERE IsActive='Y' ORDER BY ${k} LIMIT 1`);
    if (n != null && y != null) { inact = { t, k, n, y }; break; }
  }

  /** Every case for one Query class: {id, db, got(), want(), sql?: [built, expected]} */
  function cases(Q) {
    const C = Q.on(cf), B = bld && Q.on(bld), E = erp && Q.on(erp), c = [];
    const add = (id, got, want, sql) => c.push({ id, got, want, sql });
    add('list where+params+orderBy', () => new C('CF_TableAccess', 'TableName=? AND Mode=?').setParameters('element_transforms', 'W').setOrderBy('File, Line').list(),
      () => hand(cf, 'SELECT * FROM CF_TableAccess WHERE (TableName=? AND Mode=?) ORDER BY File, Line', ['element_transforms', 'W']),
      [() => new C('CF_TableAccess', 'TableName=? AND Mode=?').setOrderBy('File, Line').getSQL(), `SELECT ${TA} FROM CF_TableAccess WHERE (TableName=? AND Mode=?) ORDER BY File, Line`]);
    add('list no where', () => new C('CF_App').list(), () => hand(cf, 'SELECT * FROM CF_App'), [() => new C('CF_App').getSQL(), 'SELECT CF_App_ID,Name FROM CF_App']);
    add('table name case-insensitive, stored name used', () => new C('cf_app', null).list(), () => hand(cf, 'SELECT * FROM CF_App'), [() => new C('cf_app', '  ').getSQL(), 'SELECT CF_App_ID,Name FROM CF_App']);
    add('setOrderBy cuts a leading ORDER BY', () => new C('CF_Module', 'IsInManifest=?').setParameters('N').setOrderBy('order by File DESC').list(),
      () => hand(cf, "SELECT * FROM CF_Module WHERE IsInManifest='N' ORDER BY File DESC"),
      [() => new C('CF_Module', 'IsInManifest=?').setOrderBy('order by File DESC').getSQL(), `SELECT ${MO} FROM CF_Module WHERE (IsInManifest=?) ORDER BY  File DESC`]);
    add('setParameters(array)', () => new C('CF_TableAccess', 'TableName=? AND Mode=?').setParameters(['tasks', 'R']).setOrderBy('CF_TableAccess_ID').list(),
      () => hand(cf, "SELECT * FROM CF_TableAccess WHERE TableName='tasks' AND Mode='R' ORDER BY CF_TableAccess_ID"));
    add('first', () => new C('CF_TableAccess', 'Mode=?').setParameters('W').setOrderBy('File, Line, TableName').first(),
      () => hand(cf, "SELECT * FROM CF_TableAccess WHERE Mode='W' ORDER BY File, Line, TableName LIMIT 1")[0]);
    add('first on no row = null', () => new C('CF_Module', 'File=?').setParameters('no/such.js').first(), () => null);
    add('first leaves the page size as it was', () => { const q = new C('CF_Module').setOrderBy('File'); q.first(); return q.list().length; }, () => one(cf, 'SELECT COUNT(*) FROM CF_Module'));
    add('firstOnly on one row', () => new C('CF_Module', 'File=?').setParameters(aFile).firstOnly(), () => hand(cf, 'SELECT * FROM CF_Module WHERE File=?', [aFile])[0]);
    add('firstId', () => new C('CF_Module', 'File=?').setParameters(aFile).firstId(), () => one(cf, 'SELECT CF_Module_ID FROM CF_Module WHERE File=?', [aFile]));
    add('firstId on no row = -1', () => new C('CF_Module', 'File=?').setParameters('no/such.js').firstId(), () => -1);
    add('count', () => new C('CF_TableAccess', 'Mode=?').setParameters('W').count(), () => one(cf, "SELECT COUNT(*) FROM CF_TableAccess WHERE Mode='W'"),
      [() => new C('CF_TableAccess', 'Mode=?')._buildSQL('SELECT COUNT(*) FROM CF_TableAccess', false), 'SELECT COUNT(*) FROM CF_TableAccess WHERE (Mode=?)']);
    add('count ignores the order by', () => new C('CF_TableAccess', 'Mode=?').setParameters('R').setOrderBy('File').count(), () => one(cf, "SELECT COUNT(*) FROM CF_TableAccess WHERE Mode='R'"));
    add('sum', () => new C('CF_Module', 'IsInManifest=?').setParameters('Y').sum('DepsCount'), () => one(cf, "SELECT SUM(DepsCount) FROM CF_Module WHERE IsInManifest='Y'"));
    add('aggregate MAX', () => new C('CF_TableAccess', 'TableName=?').setParameters('tasks').aggregate('Line', 'MAX'), () => one(cf, "SELECT MAX(Line) FROM CF_TableAccess WHERE TableName='tasks'"));
    add('aggregate on no row = 0', () => new C('CF_TableAccess', 'TableName=?').setParameters('no_such').aggregate('Line', 'MAX'), () => 0);
    add('match true', () => new C('CF_TableAccess', 'TableName=?').setParameters('tasks').match(), () => true,
      [() => new C('CF_TableAccess', 'TableName=?')._buildSQL('SELECT 1 FROM CF_TableAccess', false), 'SELECT 1 FROM CF_TableAccess WHERE (TableName=?)']);
    add('match false', () => new C('CF_TableAccess', 'TableName=?').setParameters('no_such').match(), () => false);
    add('setPage(5, 2)', () => new C('CF_Function').setOrderBy('CF_Function_ID').setPage(5, 2).list(), () => hand(cf, 'SELECT * FROM CF_Function ORDER BY CF_Function_ID LIMIT 5 OFFSET 10'),
      [() => new C('CF_Function').setOrderBy('CF_Function_ID').setPage(5, 2).getSQL(), `SELECT ${FN.join(',')} FROM CF_Function ORDER BY CF_Function_ID LIMIT 5 OFFSET 10`]);
    add('setSelectColumns', () => new C('CF_TableAccess', 'TableName=?').setParameters('tasks').setSelectColumns('Module', 'Line').setOrderBy('Module, Line').list(),
      () => hand(cf, "SELECT Module, Line FROM CF_TableAccess WHERE TableName='tasks' ORDER BY Module, Line"),
      [() => new C('CF_TableAccess', 'TableName=?').setSelectColumns('Module', 'Line').getSQL(), 'SELECT Module,Line FROM CF_TableAccess WHERE (TableName=?)']);
    add('addJoinClause (columns fully qualified)', () => new C('CF_Function', 'CF_Module.IsInManifest=?').addJoinClause('JOIN CF_Module ON CF_Module.CF_Module_ID=CF_Function.CF_Module_ID').setParameters('N').setOrderBy('CF_Function.CF_Function_ID').list(),
      () => hand(cf, "SELECT f.* FROM CF_Function f JOIN CF_Module m ON m.CF_Module_ID=f.CF_Module_ID WHERE m.IsInManifest='N' ORDER BY f.CF_Function_ID"),
      [() => new C('CF_Function', 'CF_Module.IsInManifest=?').addJoinClause('JOIN CF_Module ON CF_Module.CF_Module_ID=CF_Function.CF_Module_ID').getSQL(),
        `SELECT ${FN.map(c => 'CF_Function.' + c + ' AS ' + c).join(',')} FROM CF_Function JOIN CF_Module ON CF_Module.CF_Module_ID=CF_Function.CF_Module_ID WHERE (CF_Module.IsInManifest=?)`]);
    add("a ';' inside a quoted value is a value", () => new C('CF_Module', "File=';'").count(), () => 0);
    if (B) {
      add('building: count by class', () => new B('elements_meta', 'ifc_class=?').setParameters('IfcFlowSegment').count(), () => one(bld, "SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcFlowSegment'"));
      add('building: list ordered, paged', () => new B('elements_meta', 'ifc_class=? OR ifc_class=?').setParameters('IfcFlowTerminal', 'IfcDoor').setOrderBy('guid').setPageSize(40).list(),
        () => hand(bld, "SELECT * FROM elements_meta WHERE ifc_class IN ('IfcFlowTerminal','IfcDoor') ORDER BY guid LIMIT 40"));
    }
    if (E && inact) {
      const w = `${inact.k}=? OR ${inact.k}=?`, cols = hand(erp, `SELECT name FROM pragma_table_info('${inact.t}')`).map(r => r.name).join(',');
      add('ERP: setOnlyActiveRecords with an OR (the inactive record must not come back)', () => new E(inact.t, w).setParameters(inact.n, inact.y).setOnlyActiveRecords(true).setOrderBy(inact.k).list(),
        () => hand(erp, `SELECT * FROM ${inact.t} WHERE ${inact.k} IN (?, ?) AND IsActive='Y' ORDER BY ${inact.k}`, [inact.n, inact.y]),
        [() => new E(inact.t, w).setOnlyActiveRecords(true).getSQL(), `SELECT ${cols} FROM ${inact.t} WHERE (${w}) AND IsActive=?`]);
      add('ERP: IsActive alone', () => new E(inact.t).setOnlyActiveRecords(true).count(), () => one(erp, `SELECT COUNT(*) FROM ${inact.t} WHERE IsActive='Y'`),
        [() => new E(inact.t, null).setOnlyActiveRecords(true)._buildSQL('SELECT COUNT(*) FROM ' + inact.t, false), `SELECT COUNT(*) FROM ${inact.t} WHERE IsActive=?`]);
    }
    return c;
  }
  /** The cases that must throw, with the text the error must hold. */
  function throwing(Q) {
    const C = Q.on(cf), F = Q.on(fix);
    return [
      ['firstOnly on more than one row', () => new C('CF_Module').firstOnly(), /QueryMoreThanOneRecordsFound/],
      ['unknown table', () => new C('CF_NoSuch', 'x=1').list(), /table not found/],
      ['fewer parameters than ?', () => new C('CF_TableAccess', 'TableName=? AND Mode=?').setParameters('tasks').list(), /2 parameter\(s\), 1 given/],
      ['more parameters than ?', () => new C('CF_TableAccess', 'TableName=?').setParameters('tasks', 'W').count(), /1 parameter\(s\), 2 given/],
      ['firstId, table with no key', () => new F('nokey').firstId(), /has 0 or more than 1 key columns/],
      ['firstId, table with two keys', () => new F('twokeys').firstId(), /has 0 or more than 1 key columns/],
      ['aggregate with no function', () => new C('CF_Module').aggregate('Line', ''), /No Aggregate Function defined/],
      ['no database handle', () => new Q('CF_Module', 'x=1'), /first argument is the database/],
    ];
  }
  /** Run every case against one Query class. */
  function judge(Q) {
    const rows = [];
    for (const k of cases(Q)) {
      let got, want, err = '';
      try { got = k.got(); want = k.want(); } catch (e) { err = String(e && e.message); }
      let built = null, expected = null;
      if (k.sql) { try { built = k.sql[0](); } catch (e) { built = 'ERROR ' + e.message; } expected = k.sql[1]; }
      rows.push({ id: k.id, same_rows: !err && str(got) === str(want), n: Array.isArray(got) ? got.length : 1, has_sql: !!k.sql, same_sql: k.sql ? built === expected : true, built: built || '', expected: expected || '', err });
    }
    const thr = throwing(Q).map(([id, fn, re]) => { try { fn(); return { id, ok: false, msg: 'did not throw' }; } catch (e) { return { id, ok: re.test(String(e && e.message)), msg: String(e && e.message).slice(0, 90) }; } });
    return { rows, thr };
  }

  const real = judge(Query);
  for (const r of real.rows) if (!r.same_rows || !r.same_sql) say(`  case "${r.id}" same_rows=${r.same_rows} same_sql=${r.same_sql}${r.err ? ' err=' + r.err : ''}${r.same_sql ? '' : '\n    built:    ' + r.built + '\n    expected: ' + r.expected}`);
  for (const t of real.thr) say(`  ${t.ok ? 'PASS' : 'FAIL'} throws: ${t.id} (${t.msg})`);
  const CaseRow = { type: 'object', required: ['id', 'same_rows', 'same_sql', 'n'], properties: { id: { type: 'string', minLength: 3 }, same_rows: { type: 'boolean' }, same_sql: { type: 'boolean' }, n: { type: 'integer', minimum: 0 } } };
  const w = Witness('CF_QUERY')
    .population(() => real.rows)
    .schema(CaseRow)
    .invariant('Q1 every method = the hand-written SQL', rs => rs.every(r => r.same_rows))
    .invariant('Q2 the statement = what Query.java builds', rs => rs.every(r => r.same_sql) && rs.filter(r => r.has_sql).length >= 8)
    .invariant('a list case really returned rows (not empty = empty)', rs => rs.filter(r => r.n > 1).length >= 5)
    .redControl(rs => { rs[0].same_rows = false; return rs; })
    .run(say);
  const throwsOk = real.thr.every(t => t.ok);

  // Q4 read-only: every smuggle refused, no row count moved
  const countAll = db => hand(db, "SELECT name FROM sqlite_master WHERE type='table'").map(r => r.name + '=' + one(db, 'SELECT COUNT(*) FROM "' + r.name + '"')).join(',');
  const before = countAll(cf), C = Query.on(cf);
  const smuggle = [
    () => new C('CF_Module', '1=1; DELETE FROM CF_Module').list(), () => new C('CF_Module').setOrderBy('File; DROP TABLE CF_Module').list(),
    () => new C('CF_Module').addJoinClause('JOIN CF_App ON 1=1; DELETE FROM CF_App').list(), () => new C('CF_Module').aggregate('Line); DELETE FROM CF_Module; --', 'MAX'),
    () => new C('CF_Module; DROP TABLE CF_Module').list(), () => new C('CF_Module').aggregate('Line', 'MAX(1); DELETE FROM CF_Module; SELECT'),
  ];
  const refused = smuggle.filter(f => { try { f(); return false; } catch (e) { return true; } }).length;
  const q4 = refused === smuggle.length && countAll(cf) === before;
  say(`  ${q4 ? 'PASS' : 'FAIL'} Q4 read-only: smuggled writes refused=${refused}/${smuggle.length}, row counts unchanged=${countAll(cf) === before}`);

  // Q5 not-ported methods throw
  const np = Query.NOT_PORTED.filter(n => { try { new C('CF_Module')[n](true); return false; } catch (e) { return /not ported/.test(e.message); } }).length;
  const q5 = np === Query.NOT_PORTED.length && np >= 8;
  say(`  ${q5 ? 'PASS' : 'FAIL'} Q5 not-ported methods throw=${np}/${Query.NOT_PORTED.length}`);

  // Q6 + red controls: the same file (or a sabotaged copy) in a bare context: no require, no module, no process
  const src = fs.readFileSync(QFILE, 'utf8');
  const inBare = code => { const ctx = {}; vm.runInNewContext(code, ctx); return ctx.CodeFactsQuery; };
  const bare = inBare(src), bj = bare ? judge(bare) : null;
  const q6 = !!bare && typeof bare.on === 'function' && str(bj.rows.map(r => [r.id, r.same_rows, r.same_sql, r.n])) === str(real.rows.map(r => [r.id, r.same_rows, r.same_sql, r.n])) && bj.thr.every(t => t.ok);
  say(`  ${q6 ? 'PASS' : 'FAIL'} Q6 one file, two hosts: bare context defines the class=${!!bare}, cases there=${bj ? bj.rows.length : 0}, same verdict per case=${q6}`);
  // Q9 (G1b) the plugin host's read-only {query(sql, params)} handle gives the same answers as the sql.js handle
  const viaQuery = db => ({ query: (sql, p) => { const st = db.prepare(sql), o = []; try { st.bind(p || []); for (;;) { if (!st.step()) break; o.push(st.getAsObject()); } } finally { st.free(); } return o; } });
  const hj = judge({ on: db => Query.on(viaQuery(db)) }).rows;
  const q9 = hj.length === real.rows.length && hj.every(r => r.same_rows && r.same_sql);
  say(`  ${q9 ? 'PASS' : 'FAIL'} Q9 the {query} handle: cases=${hj.length} same=${hj.filter(r => r.same_rows && r.same_sql).length}`);
  const sabotage = [
    ['where brackets removed', "where += '(' + this.whereClause + ')';", 'where += this.whereClause;', j => j.rows.some(r => !r.same_sql) && (!inact || j.rows.some(r => !r.same_rows))],
    ['firstOnly no longer throws', 'if (r.length > 1) throw new Error(MORE_THAN_ONE); return r.length ? r[0] : null; }', 'return r.length ? r[0] : null; }', j => j.thr.some(t => !t.ok && /firstOnly/.test(t.id))],
    ['parameter-count check removed', "if (need !== params.length) throw", 'if (false) throw', j => j.thr.filter(t => !t.ok && /parameters than/.test(t.id)).length >= 1],
  ];
  let red = w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0; const redN = sabotage.length + 1;
  for (const [label, from, to, caught] of sabotage) {
    const planted = src.split(from).length === 2, bad = planted ? inBare(src.replace(from, to)) : null;
    let ok = false, why = planted ? '' : 'the line to sabotage was not found';
    if (bad) { const j = judge(bad); ok = caught(j); if (!ok) why = 'the judge still passed'; }
    say(`  ${ok ? 'PASS' : 'FAIL'} red: ${label} is caught${why ? ' (' + why + ')' : ''}`); if (ok) red++;
  }

  // Q7 the terminal verb, as a spawned process with its own HOME (so the real ~/.cache is never touched)
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cfquery-home-')), env = Object.assign({}, process.env, { HOME: home });
  const cli = args => cp.spawnSync(process.execPath, [CLI, 'q', ...args, '--root', ROOT], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] });
  const expr = 'new Query("CF_TableAccess","TableName=? AND Mode=?").setParameters("tasks","W").setOrderBy("File, Line, CF_TableAccess_ID").list()';
  const missing = cli([expr]);
  const m1 = missing.status === 1 && /gen_code_dict\.js/.test(missing.stderr) && missing.stdout === '';
  const dictKeyed = cp.spawnSync(process.execPath, ['-e', 'process.stdout.write(require(process.argv[1]).dictFile(process.argv[2]))', path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'code_dict.js'), ROOT], { encoding: 'utf8', env }).stdout;   // where this HOME keeps this tree's dictionary (B1b)
  fs.mkdirSync(path.dirname(dictKeyed), { recursive: true }); fs.copyFileSync(cfFile, dictKeyed);
  const fresh = cli([expr, '--json']);
  const wantRows = new C('CF_TableAccess', 'TableName=? AND Mode=?').setParameters('tasks', 'W').setOrderBy('File, Line, CF_TableAccess_ID').list();
  let m2 = false; try { m2 = fresh.status === 0 && str(JSON.parse(fresh.stdout)) === str(wantRows) && wantRows.length > 0 && !/stale/.test(fresh.stderr); } catch (e) { /* not JSON */ }
  const table = cli([expr, '--limit', '3']);
  const m3 = table.status === 0 && new RegExp('^' + wantRows.length + ' row\\(s\\), ' + (wantRows.length - 3) + ' more not shown', 'm').test(table.stdout) && table.stdout.split('\n').filter(Boolean).length === 5;
  const old = new SQL.Database(fs.readFileSync(cfFile)); old.run("UPDATE CF_Meta SET Value='0000000000000000000000000000000000000000' WHERE Name='head'"); fs.writeFileSync(dictKeyed, Buffer.from(old.export())); old.close();
  const stale = cli(['new Query("CF_App").count()']);
  const hasHead = !!one(cf, "SELECT Value FROM CF_Meta WHERE Name='head'");
  const m4 = stale.status === 0 && stale.stdout.trim() === '1' && (hasHead ? /stale/.test(stale.stderr) : true);
  let m5 = true, m5txt = 'not judged (no building DB)';
  if (bldFile) { const b = cli(['new Query("elements_meta","ifc_class=?").setParameters("IfcFlowSegment").count()', '--db', bldFile]); m5 = b.status === 0 && +b.stdout.trim() === one(bld, "SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcFlowSegment'"); m5txt = String(m5); }
  const badExpr = cli(['new Query("CF_NoSuch").list()']);
  const m6 = badExpr.status === 1 && /table not found/.test(badExpr.stderr);
  const helpTxt = cp.spawnSync(process.execPath, [CLI, 'help', '--root', ROOT], { encoding: 'utf8' }).stdout, m7 = /^  q\s/m.test(helpTxt);
  const cliOk = [m1, m2, m3, m4, m5, m6, m7].filter(Boolean).length;
  say(`  ${cliOk === 7 ? 'PASS' : 'FAIL'} Q7 code-facts q: missing DB names the generator=${m1} · --json rows = the class=${m2} · table with the count line=${m3} · stale said=${m4} (head stored=${hasHead}) · --db building=${m5txt} · error exits 1=${m6} · in help=${m7}`);

  // ── the cockpit (PART G, G6): Q10 the two verbs, Q11 the grouped help, Q12 the saved questions, Q13 a person's own list ──
  const cfx = args => cp.spawnSync(process.execPath, [CLI, ...args, '--root', ROOT], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
  const lastLine = (txt, re) => txt.split('\n').filter(l => re.test(l)).pop() || '';
  const dv = cfx(['dict', '--app', 'viewer']), dOwn = cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_code_dict.js'), '--app', 'viewer', '--out', path.join(tmp, 'own.db')], { encoding: 'utf8', env, maxBuffer: 64 << 20 });   // the same HOME as the verb: the reference schemas found depend on it
  const cv = cfx(['contract', '--app', 'viewer']), cOwn = cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'tests', 'witness_table_contract.js'), '--app', 'viewer'], { encoding: 'utf8', env, maxBuffer: 64 << 20 });
  const q10 = dv.status === 0 && lastLine(dv.stdout, /^§CODE_DICT app=viewer /) !== '' && lastLine(dv.stdout, /^§CODE_DICT app=viewer /) === lastLine(dOwn.stdout, /^§CODE_DICT app=viewer /) && fs.existsSync(dictKeyed) &&
    cv.status === cOwn.status && lastLine(cv.stdout, /^§TABLE_CONTRACT app=viewer/) !== '' && lastLine(cv.stdout, /^§TABLE_CONTRACT app=viewer/) === lastLine(cOwn.stdout, /^§TABLE_CONTRACT app=viewer/);
  say(`  ${q10 ? 'PASS' : 'FAIL'} Q10 verbs: dict prints the generator's own total line and writes the dictionary; contract prints the witness's own verdict line (exit ${cv.status} = ${cOwn.status})`);
  const CFM = require(CLI), allVerbs = CFM.VERBS.map(v => v[0]).concat(CFM.EXTRA.map(e => e[0])), grouped = CFM.GROUPS.flatMap(g => g[1]);
  const hl = helpTxt.split('\n'), heads = CFM.GROUPS.map(g => g[0]), headAt = heads.map(h => hl.indexOf(h)), under = h => { const a = hl.indexOf(h); let n = 0; for (let i = a + 1; i < hl.length && /^  \S/.test(hl[i]); i++) n++; return n; };
  const q11 = allVerbs.every(v => grouped.filter(g => g === v).length === 1) && grouped.every(g => allVerbs.includes(g)) && headAt.every(i => i > 0) && heads.every((h, i) => under(h) === CFM.GROUPS[i][1].length) && CFM.GROUPS.length === 4;
  say(`  ${q11 ? 'PASS' : 'FAIL'} Q11 help: verbs=${allVerbs.length}, each under exactly one of ${heads.length} headings (${heads.map(h => h + '=' + under(h)).join(', ')})`);
  // the dictionary the CLI asks is now the one `dict --app viewer` wrote under this run's HOME
  // JASAD V1: a question marked needs=ad asks the Application Dictionary (a started kernel), not this run's Code Dictionary: W-AD-REF judges those (tests/witness_ad_ref.js); here they must still be LISTED
  const SQALL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'queries.json'), 'utf8')).queries, SQ = SQALL.filter(q => q.needs !== 'ad'), dz = new SQL.Database(fs.readFileSync(dictKeyed)), Z = Query.on(dz);
  const PT = require('../ports.js').api(Z, process.env.CODE_FACTS_LEGACY || '');   // JASAD R6: the citation questions ask PORTS beside Query, as saved.js does
  const full = (q, a) => new Function('Query', 'PORTS', '"use strict"; return (' + q.query.replace(/\$(\d)/g, (m, d) => JSON.stringify(String(a[+d - 1]))) + ');')(Z, PT);
  let sqOk = 0, sqRows = 0; const sqBad = [];
  for (const q of SQ) { const a = String(q.example).split(/\s+/).slice(1), r = cfx(['q', '@' + q.name, ...a, '--json']); let got = null; try { got = JSON.parse(r.stdout); } catch (e) { /* not JSON */ }
    const want = full(q, a); if (r.status === 0 && str(got) === str(want)) { sqOk++; sqRows += Array.isArray(want) ? want.length : 1; } else sqBad.push(q.name + ' exit=' + r.status + ' ' + String(r.stderr).slice(0, 80)); }
  const lst = cfx(['q', '@']), listed = SQALL.every(q => new RegExp('^  @' + q.name + '\\s', 'm').test(lst.stdout));
  const unk = cfx(['q', '@no-such-question']), miss = cfx(['q', '@writers']);
  const evil = cfx(['q', '@writers', 'tasks"; DROP TABLE CF_Table; --', '--json']), stillThere = cfx(['q', 'new Query("CF_Table").count()']);
  const q12 = sqOk === SQ.length && SQ.length >= 6 && sqRows > 20 && listed && unk.status === 1 && /no saved question/.test(unk.stderr) && miss.status === 1 && /needs 1 argument/.test(miss.stderr) && evil.status === 0 && evil.stdout.trim() === '[]' && +stillThere.stdout.trim() > 0;
  say(`  ${q12 ? 'PASS' : 'FAIL'} Q12 saved questions: ${sqOk}/${SQ.length} give the rows of their Query written out (${sqRows} rows) · ${SQALL.length - SQ.length} ask the Application Dictionary (judged by W-AD-REF) · listed=${listed} · unknown name exit=${unk.status} · missing argument exit=${miss.status} · a quote and a ';' in an argument stay a value (rows=${evil.stdout.trim()}, tables left=${stillThere.stdout.trim()})${sqBad.length ? ' · bad: ' + sqBad.join(' | ') : ''}`);
  fs.mkdirSync(path.join(home, '.config', 'code-facts'), { recursive: true });
  fs.writeFileSync(path.join(home, '.config', 'code-facts', 'queries.json'), JSON.stringify({ queries: [{ name: 'apps', what: 'the apps in the dictionary', query: 'new Query("CF_App").setOrderBy("Name").list()' }, { name: 'writers', what: 'mine: how many writers', query: 'new Query("CF_TableAccess","TableName=? AND Mode<>?").setParameters($1,"R").count()' }] }));
  const mine = cfx(['q', '@apps', '--json']), over = cfx(['q', '@writers', 'tasks']), lst2 = cfx(['q', '@']);
  let q13 = false; try { q13 = mine.status === 0 && str(JSON.parse(mine.stdout)) === str(new Z('CF_App').setOrderBy('Name').list()) && +over.stdout.trim() === new Z('CF_TableAccess', 'TableName=? AND Mode<>?').setParameters('tasks', 'R').count() && /@apps .*\(yours\)/.test(lst2.stdout) && /@writers .*\(yours\)/.test(lst2.stdout); } catch (e) { /* not JSON */ }
  say(`  ${q13 ? 'PASS' : 'FAIL'} Q13 a person's own ~/.config/code-facts/queries.json adds @apps and overrides @writers (both marked "yours" in the list)`);
  dz.close();

  // Q8 dev-side only
  const tracked = cp.execFileSync('git', ['-C', ROOT, 'ls-files', '*.html', '*sw.js', '*modules.json'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\n').filter(Boolean);
  const namers = tracked.filter(f => fs.existsSync(path.join(ROOT, f)) && fs.readFileSync(path.join(ROOT, f), 'utf8').includes('code-facts/query'));
  const q8 = namers.length === 0 && !/\brequire\s*\(/.test(src.replace(/\/\/.*$/gm, ''));
  say(`  ${q8 ? 'PASS' : 'FAIL'} Q8 dev-side only: pages/sw/manifests naming it=${namers.length} of ${tracked.length} read, the file itself requires nothing`);

  const R = real.rows, inconclusive = !bld || !erp || !inact;
  const pass = w.fail === 0 && throwsOk && q4 && q5 && q6 && q9 && q10 && q11 && q12 && q13 && red === redN && cliOk === 7 && q8;
  const verdict = inconclusive ? 'INCONCLUSIVE' : pass ? 'PASS' : 'FAIL';
  say(`§CF_QUERY cases=${R.length} same_rows=${R.filter(r => r.same_rows).length}/${R.length} same_sql=${R.filter(r => r.has_sql && r.same_sql).length}/${R.filter(r => r.has_sql).length} throws=${real.thr.filter(t => t.ok).length}/${real.thr.length}` +
    ` readonly=${q4 ? 'Y' : 'N'} not_ported=${np}/${Query.NOT_PORTED.length} hosts=${q6 ? 2 : 1}/2 handles=${q9 ? 2 : 1}/2 cli=${cliOk}/7 cockpit=${[q10, q11, q12, q13].filter(Boolean).length}/4 dev_only=${q8 ? 'Y' : 'N'} red=${red}/${redN} dbs=dictionary${bld ? '+building' : ''}${erp && inact ? '+erp(' + inact.t + ')' : ''} verdict=${verdict}` +
    (inconclusive ? ` (missing: ${!bld ? 'building DB ' : ''}${!erp ? 'ad_seed.db ' : ''}${erp && !inact ? 'an inactive ERP record' : ''})` : ''));
  const logArg = process.argv.indexOf('--log'); if (logArg > 0) fs.writeFileSync(process.argv[logArg + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
