#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-ABOUT (bim-compiler prompts/JASAD_ROADMAP.md T0). Read the log after every run: exit code is not evidence.
// Verdict line: §ABOUT_W words= rows= same_as_hand_sql= writers_of_named_tables= ranked= tipoffs= noise_pct= planted= red= says_same= says_real= says_planted= says_red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "a session asks the code for a NAME, misses the routine that writes the same data under another name, and writes it again".
//   A1 for five word pairs `about`'s rows equal hand SQL on the CF_ tables; A2 the real case: `about storey floor` shows _ensureRoomsCore (a writer of a
//   table the words never name) and §STOREY_DATUM_FLOOR in its first twenty rows; A3 `ask-first` fires on a planted storeyFloorFromSlab and not on a
//   unique name, an old name or a test file; A4 the facts group is first when the dictionary has CF_Answer and absent without error when it has not;
//   A5 an empty dictionary is INCONCLUSIVE; A6 the noise of `ask-first` over the last 30 commits of main, which decides whether it is on by default.
// T0b (the kind `says`): ISSUE "`about floor hole` answers nothing while a function named stairHoles cuts that hole: the words are in its comment, not its name".
//   S1 for five phrases the `says` rows equal a hand read of the FILES (the parser's comments and function places, this file's own rule and word test);
//   S2 the real case (bim-ootb #4441, a stair cuts its opening in the floor above): `about floor hole` names modeller/bonsai_kernel.js (stairHoles), which no name search finds;
//   S3 a function found by its name is not listed again as `says` (`about stair hole` shows stairHoles once, as a function);
//   S4 planted: a string, a licence line, a comment in the middle of a function and a comment over a blank line give no row; a header, a block above a
//   function and a comment beside a one-line function give one each; S5 RED: the same dictionary with CF_Says emptied answers `floor hole` with no `says` row.
// PROVES: devtools/code-facts/about.js T0 T0b, scripts/lib/code_says.js read, devtools/code-facts/advise.js ask-first, devtools/code-facts/code-facts.js about, devtools/vscode/code-facts/lib/about_pick.js run, devtools/vscode/code-facts/lib/file_context.js related
// Independent side: hand SQL (db.exec) with its own name splitter (a character loop), written apart from about.js.
// RED CONTROL: a search of function names only (no writers of the tables found) does not find _ensureRoomsCore.
// Command: node devtools/code-facts/tests/witness_about.js [--dict <a dictionary of THIS tree>]   (without --dict it builds its own, minutes)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js'));
const AB = require(path.join(__dirname, '..', 'about.js')), AD = require(path.join(__dirname, '..', 'advise.js')), CLI = path.join(__dirname, '..', 'code-facts.js');
const say = l => process.stdout.write(l + '\n');
const PAIRS = [['storey', 'floor'], ['storey', 'elevation'], ['cost', 'rate'], ['bom', 'line'], ['kernel', 'op']];
const SAID = [['slab', 'hole'], ['stair', 'hole'], ['grid', 'wing'], ['pitched', 'roof'], ['lost', 'room']];   // T0b: phrases a person types; the first has no name that holds both words

// ── the hand side ──
function split(s) {
  const out = []; let cur = ''; const t = String(s == null ? '' : s), up = c => c >= 'A' && c <= 'Z', low = c => c >= 'a' && c <= 'z', dig = c => c >= '0' && c <= '9';
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (!up(c) && !low(c) && !dig(c)) { if (cur) out.push(cur); cur = ''; continue; }
    if (cur && up(c) && (low(t[i - 1]) || dig(t[i - 1]) || (up(t[i - 1]) && i + 1 < t.length && low(t[i + 1])))) { out.push(cur); cur = ''; }
    cur += c.toLowerCase(); }
  if (cur) out.push(cur); return out;
}
function hand(db, words) {
  const all = q => { const r = db.exec(q)[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const tables = all("SELECT Name, Columns FROM CF_Table WHERE Kind IN ('table','view')"), access = all("SELECT TableName, Mode, File, SqlText FROM CF_TableAccess WHERE TableName <> '(none)'");
  const fns = all('SELECT f.Name AS Name, f.Line AS Line, m.File AS File FROM CF_Function f, CF_Module m WHERE m.CF_Module_ID = f.CF_Module_ID'), tags = all('SELECT TagName, File, FunctionName FROM CF_TagSite');
  const lastOf = n => String(n).split('.').pop();
  const vocab = new Set(); fns.forEach(f => split(lastOf(f.Name)).forEach(p => vocab.add(p))); tags.forEach(t => split(t.TagName).forEach(p => vocab.add(p)));
  tables.forEach(t => split(t.Name + ' ' + (t.Columns || '')).forEach(p => vocab.add(p)));
  const W = words.map(w => [w, w + 's', w + 'es'].filter(f => f === w || vocab.has(f)));
  const has = (ps, f) => f.some(x => ps.includes(x)), every = ps => W.every(f => has(ps, f));
  const hitTags = tags.filter(t => every(split(t.TagName))), hitFns = fns.filter(f => every(split(lastOf(f.Name))));
  const says = new Set(hitTags.map(t => t.File).concat(hitFns.map(f => f.File)));
  const found = tables.filter(t => { const own = split(t.Name + ' ' + (t.Columns || '')); if (every(split(t.Name)) || every(own)) return true;
    const mine = access.filter(a => a.TableName === String(t.Name).toLowerCase()); if (!mine.some(a => a.Mode !== 'R' && says.has(a.File))) return false;
    const values = [].concat(...mine.map(a => (String(a.SqlText || '').match(/'(?:[^']|'')*'/g) || []).map(v => split(v))).map(x => [].concat(...x)));
    return W.some(f => has(own, f) || has(values, f)); });
  const k = new Set();
  found.forEach(t => k.add('table|' + t.Name + '|'));
  tables.forEach(t => String(t.Columns || '').split(/,\s*/).filter(Boolean).forEach(c => { if (every(split(c))) k.add('column|' + t.Name + '.' + c + '|'); }));
  if (found.length) all("SELECT DISTINCT File, FunctionName FROM CF_TableAccess WHERE Mode <> 'R' AND TableName IN (" + found.map(t => "'" + String(t.Name).toLowerCase().replace(/'/g, "''") + "'").join(',') + ')').forEach(a => k.add('writes|' + a.FunctionName + '|' + a.File));
  hitTags.forEach(t => k.add('tag|' + t.TagName + '|' + t.File + '|' + t.FunctionName));
  hitFns.forEach(f => k.add('function|' + f.Name + '|' + f.File));
  // T1's facts, by this file's own SQL: a fact whose name holds every word, one row per producer (a dictionary without the table has none)
  if (all("SELECT name FROM sqlite_master WHERE name = 'CF_Answer'").length) all('SELECT Fact, File FROM CF_Answer').forEach(a => { if (every(split(a.Fact))) k.add('fact|' + a.Fact + '|' + a.File); });
  // T0b what the code says, read from the FILES by this file's own rule (handSaid below), less the functions a row above already names
  if (all("SELECT name FROM sqlite_master WHERE name = 'CF_Says'").length) {
    const named = new Set([...k].filter(x => /^(function|writes)\|/.test(x)).map(x => x.split('|')[2] + '|' + x.split('|')[1]));
    hitTags.forEach(t => named.add(t.File + '|' + t.FunctionName));
    if (all("SELECT name FROM sqlite_master WHERE name = 'CF_Answer'").length) all('SELECT Fact, File, FunctionName FROM CF_Answer').forEach(a => { if (every(split(a.Fact))) named.add(a.File + '|' + a.FunctionName); });
    const WS = words.map(w => [w, w + 's', w + 'es']), everyS = ps => WS.every(f => f.some(x => ps.has(x)));
    for (const x of handSaid(fns, all("SELECT File FROM CF_Module WHERE File LIKE '%js'").map(m => m.File))) if (everyS(x.P) && !(x.fnLine && x.names.some(n => named.has(x.file + '|' + n)))) k.add('says|' + x.file + '|' + (x.fnLine || x.line));
  }
  const files = new Set([...k].map(x => x.startsWith('says|') ? x.split('|')[1] : x.split('|')[2]).filter(Boolean));
  found.forEach(t => { const r = all("SELECT Source FROM CF_Table WHERE Name = '" + String(t.Name).replace(/'/g, "''") + "'")[0], m = /^code:(.*):\d+$/.exec((r && r.Source) || ''); if (m) files.add(m[1]); });
  all('SELECT WitnessFile, File FROM CF_WitnessProof').forEach(p => { if (files.has(p.File) || every(split(p.WitnessFile.split('/').pop()))) k.add('witness|' + p.WitnessFile.split('/').pop() + '|' + p.WitnessFile); });
  return k;
}
// T0b, the hand side: every header and every comment that stands above (or beside) a named function, read from the files with the parser's comment list and this file's own rule.
//   -> [{file, line, fnLine, names, P}] (P = the words of the text; fnLine 0 = a header). Read once.
let SAIDROWS = null;
function handSaid(fns, files) {
  if (SAIDROWS) return SAIDROWS;
  const espree = require(paths.nodeModule('espree')), out = [], byFile = new Map();
  for (const f of files || []) byFile.set(f, new Map());   // a file with no named function still has a header
  for (const f of fns) { if (!byFile.has(f.File)) byFile.set(f.File, new Map()); const m = byFile.get(f.File); if (!m.has(f.Line)) m.set(f.Line, []); m.get(f.Line).push(f.Name); }
  for (const [file, atLine] of byFile) {
    let src; try { src = fs.readFileSync(path.join(ROOT, file), 'utf8'); } catch (e) { continue; }
    let ast = null; for (const sourceType of ['script', 'module']) { try { ast = espree.parse(src, { ecmaVersion: 'latest', sourceType, loc: true, range: true, comment: true }); break; } catch (e) { /* the other kind */ } }
    if (!ast) continue;
    const lines = src.split('\n'), starts = [];   // every function node: where it starts and ends
    (function walk(n) { if (!n || typeof n.type !== 'string') return; if (/Function/.test(n.type) && n.type !== 'FunctionTypeAnnotation') starts.push({ line: n.loc.start.line, a: n.range[0], b: n.range[1], end: n.loc.end.line });
      for (const key of Object.keys(n)) { if (key === 'loc' || key === 'range') continue; const v = n[key]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } })(ast);
    const C = ast.comments, alone = c => lines[c.loc.start.line - 1].slice(0, c.loc.start.column).trim() === '', lic = c => /Copyright|SPDX-License-Identifier/.test(c.value);
    const words = cs => new Set(split(cs.map(c => c.value).join(' ')));
    // the header
    let h = 0; while (C[h] && alone(C[h]) && (lic(C[h]) || C[h].value.trim() === '')) h++;
    if (C[h] && alone(C[h]) && C[h].loc.start.line <= 8) { const b = [C[h]]; let j = h; while (C[j + 1] && alone(C[j + 1]) && C[j + 1].loc.start.line === C[j].loc.end.line + 1 && C[j + 1].loc.end.line - C[h].loc.start.line < 6) b.push(C[++j]);
      if (b.some(c => c.value.trim())) out.push({ file, line: C[h].loc.start.line, fnLine: 0, names: [], P: words(b) }); }
    // a block above a function; a comment beside a one-line function
    const taken = new Set();
    for (let i = 0; i < C.length; i++) {
      let block, fn = null;
      if (alone(C[i])) {
        let j = i; while (C[j + 1] && alone(C[j + 1]) && C[j + 1].loc.start.line === C[j].loc.end.line + 1) j++;
        block = C.slice(i, j + 1); const e = C[j], rest = lines[e.loc.end.line - 1].slice(e.loc.end.column).trim(), L = rest ? e.loc.end.line : e.loc.end.line + 1; i = j;
        if (!atLine.has(L)) continue;
        const cand = starts.filter(s => s.line === L && s.a >= e.range[1]).sort((x, y) => x.a - y.a);
        fn = cand.find(s => true) || null; if (fn && /[({,;?]/.test(src.slice(e.range[1], fn.a))) fn = null;
      } else {
        const c = C[i], L = c.loc.start.line, from = c.range[0] - c.loc.start.column; block = [c];
        if (!atLine.has(L)) continue;
        fn = starts.filter(s => s.line === L && s.end === L && s.a >= from && s.b <= c.range[0] && !/[({,;?]/.test(src.slice(from, s.a)) && !/[^\s;,)}\]]/.test(src.slice(s.b, c.range[0]))).sort((x, y) => x.a - y.a)[0] || null;
      }
      if (!fn || taken.has(fn.a)) continue;
      const kept = block.filter(c => !lic(c)); if (!kept.some(c => c.value.trim())) continue;
      taken.add(fn.a); out.push({ file, line: block[0].loc.start.line, fnLine: fn.line, names: atLine.get(fn.line), P: words(kept) });
    }
  }
  return (SAIDROWS = out);
}
// a row of about() as the hand side's key (a table's File is where the code creates it, when it does: not part of the key)
const keyOf = r => r.Kind === 'says' ? 'says|' + r.File + '|' + r.Line : r.Kind + '|' + r.Name + '|' + (r.Kind === 'table' || r.Kind === 'column' ? '' : r.File) + (r.Kind === 'tag' ? '|' + r.Why.replace(/^printed by /, '') : '');

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfaboutw-'));
  let dict = process.argv.includes('--dict') ? path.resolve(process.argv[process.argv.indexOf('--dict') + 1]) : null;
  if (!dict) { const gen = require(path.join(ROOT, 'scripts', 'gen_code_dict.js')); dict = path.join(tmp, 'code_facts.db'); await gen.writeDb(await gen.buildAll({ root: ROOT }), dict); }
  process.env.CODE_FACTS_DICT = dict;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict)), st = await AB.open(dict), Q = st.Q;
  const inconclusive = [];

  // A1
  let same = 0, total = 0, unnamed = 0, ordered = 0;
  for (const w of PAIRS) {
    const r = AB.search({ words: w, Q }), mine = new Set(r.rows.map(keyOf)), h = hand(db, w); total += r.rows.length;
    const only = [...mine].filter(x => !h.has(x)), miss = [...h].filter(x => !mine.has(x)), ok = r.rows.length > 0 && !only.length && !miss.length; if (ok) same++;
    const named = new Set(r.forms.flat()), other = r.rows.filter(x => x.Kind === 'writes' && !split(x.Name).some(p => named.has(p))).length; unnamed += other;
    const order = r.rows.map(x => AB.KINDS.indexOf(x.Kind)), mono = order.every((x, i) => !i || order[i - 1] <= x); if (mono) ordered++;
    say(`  ${ok ? 'PASS' : 'FAIL'} A1 about ${w.join(' ')}: rows=${r.rows.length} distinct=${mine.size} hand=${h.size} only_about=${only.length} only_hand=${miss.length} writers_not_named_by_the_words=${other} ordered=${mono ? 'Y' : 'N'}` +
      (ok ? '' : ' first_diff=' + JSON.stringify(only.slice(0, 3).concat(miss.slice(0, 3)))));
    if (!r.rows.length) inconclusive.push('about ' + w.join(' ') + ' judged no row');
  }

  // S1 to S5 (T0b): what the code says
  const hasSays = db.exec("SELECT count(*) FROM sqlite_master WHERE name='CF_Says'")[0].values[0][0] ? db.exec('SELECT count(*) FROM CF_Says')[0].values[0][0] : 0;
  let saysSame = 0, saysRows = 0;
  for (const w of SAID) {
    const r = AB.search({ words: w, Q }), mine = new Set(r.rows.map(keyOf)), h = hand(db, w), ms = [...mine].filter(x => x.startsWith('says|')), hs = [...h].filter(x => x.startsWith('says|')); saysRows += ms.length;
    const only = [...mine].filter(x => !h.has(x)), miss = [...h].filter(x => !mine.has(x)), ok = ms.length > 0 && !only.length && !miss.length; if (ok) saysSame++;
    say(`  ${ok ? 'PASS' : 'FAIL'} S1 about ${w.join(' ')}: rows=${r.rows.length} says=${ms.length} hand_says=${hs.length} only_about=${only.length} only_hand=${miss.length}` + (ok ? '' : ' first_diff=' + JSON.stringify(only.slice(0, 3).concat(miss.slice(0, 3)))));
  }
  if (!hasSays) inconclusive.push('this dictionary has no CF_Says row: the says kind was not judged');
  const sh = AB.search({ words: ['floor', 'hole'], Q }), shSays = sh.rows.filter(r => r.Kind === 'says'), byNameOnly = sh.rows.filter(r => r.Kind === 'function' || r.Kind === 'tag' || r.Kind === 'table').length;
  const saysReal = shSays.some(r => r.File === 'modeller/bonsai_kernel.js') ? 1 : 0;
  say(`  ${saysReal ? 'PASS' : 'FAIL'} S2 about floor hole: ${byNameOnly} row(s) by a name, ${shSays.length} by what the code says; modeller/bonsai_kernel.js among them: ${saysReal ? shSays.find(r => r.File === 'modeller/bonsai_kernel.js').Name + ' · ' + shSays.find(r => r.File === 'modeller/bonsai_kernel.js').Why.slice(0, 90) : 'no'}`);
  const st2 = AB.search({ words: ['stair', 'hole'], Q }), asFn = st2.rows.filter(r => r.Kind === 'function' && r.Name === 'stairHoles'), again = st2.rows.filter(r => r.Kind === 'says' && r.Name === 'stairHoles');
  const once = asFn.length === 1 && again.length === 0;
  say(`  ${once ? 'PASS' : 'FAIL'} S3 about stair hole: stairHoles as a function row ${asFn.length}, again as a says row ${again.length}`);
  // S4 planted, through the reader itself (scripts/lib/code_says.js) with the generator's own function naming
  const SAYS = require(path.join(ROOT, 'scripts', 'lib', 'code_says.js')), GEN = require(path.join(ROOT, 'scripts', 'gen_code_dict.js')), esp = require(paths.nodeModule('espree'));
  const plantedSrc = ['// Copyright (c) someone', '// SPDX-License-Identifier: MIT', '// planted.js — cuts the opening a stair needs (aardvark).', '//   second header line', "'use strict';",
    'var s = "// a quokka in a string is no comment";', '/** Cuts the hole (bandicoot).', ' *  @param {number} a */', 'function cut(a) {', '  // in the middle of a function: the zebra', '  return a;', '}',
    '// stands above an assignment (capybara)', 'A.go = function (x) { return x; };', 'function one() { return 1; }   // beside a one-line function: giraffe', 'var t = 1;   // beside a variable: the okapi',
    '// a block with a blank line under it: the tapir', '', 'function far() {}', ''].join('\n');
  const past = esp.parse(plantedSrc, { ecmaVersion: 'latest', sourceType: 'script', loc: true, range: true, comment: true }), pf = [];
  (function walk(n, p) { if (!n || typeof n.type !== 'string') return; if (/^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)) { const name = GEN.fnName(n, p); if (name) pf.push({ name, line: n.loc.start.line, a: n.range[0], b: n.range[1] }); }
    for (const key of Object.keys(n)) { if (key === 'loc' || key === 'range') continue; const v = n[key]; if (Array.isArray(v)) v.forEach(c => walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); } })(past, null);
  const pr = SAYS.read(plantedSrc, past.comments, pf), has = (w, kind, fn) => pr.some(r => r.text.includes(w) && r.kind === kind && r.fn === fn), none = w => !pr.some(r => r.text.includes(w));
  const PS = [['a header is one row, two lines', has('aardvark', 'file', '') && pr.find(r => r.kind === 'file').text.includes('second header line')], ['a doc block above a function', has('bandicoot', 'function', 'cut')],
    ['a line comment above an assignment of a function', has('capybara', 'function', 'A.go')], ['a comment beside a one-line function', has('giraffe', 'function', 'one')],
    ['a string, a licence line, a comment inside a function, beside a variable and over a blank line: no row', none('quokka') && none('Copyright') && none('zebra') && none('okapi') && none('tapir') && pr.length === 4]];
  let saysPlanted = 0; for (const [what, ok] of PS) { if (ok) saysPlanted++; say(`  ${ok ? 'PASS' : 'FAIL'} S4 planted: ${what}`); }
  // S5 red: the same dictionary with CF_Says emptied
  let saysRed = 0; if (hasSays) { const e2 = new SQL.Database(fs.readFileSync(dict)); e2.run('DELETE FROM CF_Says'); const r0 = AB.search({ words: ['floor', 'hole'], Q: require(path.join(__dirname, '..', 'query.js')).on(e2) }).rows.filter(r => r.Kind === 'says').length; e2.close();
    saysRed = r0 === 0 && shSays.length > 0 ? 1 : 0; say(`  ${saysRed ? 'PASS' : 'FAIL'} S5 red: with CF_Says emptied, about floor hole gives ${r0} says row(s); with it ${shSays.length}`); }

  // A2 the real case, and the red control
  const real = AB.search({ words: ['storey', 'floor'], Q }), first = AB.cut(real.rows).shown.slice(0, 20);
  const iW = first.findIndex(r => r.Kind === 'writes' && r.Name === '_ensureRoomsCore'), iT = first.findIndex(r => r.Name === '§STOREY_DATUM_FLOOR');
  const realOk = iW >= 0 && iT >= 0;
  say(`  ${realOk ? 'PASS' : 'FAIL'} A2 about storey floor: _ensureRoomsCore at row ${iW + 1 || '-'} (${iW >= 0 ? first[iW].Why : 'absent'}) · §STOREY_DATUM_FLOOR at row ${iT + 1 || '-'} (of the first 20 shown)`);
  const byName = real.rows.filter(r => r.Kind === 'function'), red = byName.length > 0 && !byName.some(r => r.Name === '_ensureRoomsCore') ? 1 : 0;
  say(`  ${red ? 'PASS' : 'FAIL'} red: a search of function names only gives ${byName.length} row(s) (${byName.map(r => r.Name).join(', ')}) and misses _ensureRoomsCore`);
  const term = cp.spawnSync(process.execPath, [CLI, 'about', 'storey', 'floor'], { cwd: ROOT, encoding: 'utf8', env: process.env }), tl = (/^§ABOUT .*$/m.exec(term.stdout) || [''])[0];
  const cut = AB.cut(real.rows), termOk = term.status === 0 && /_ensureRoomsCore/.test(term.stdout) && tl === AB.line(real, cut) && cut.hidden === real.rows.length - cut.shown.length;
  say(`  ${termOk ? 'PASS' : 'FAIL'} the verb prints the lib's rows and counts what it did not show: ${tl}`);

  // A3 the two tip-offs
  const adv = async (file, text, baseText) => (await AD.advise({ root: ROOT, file, text, Q, rules: ['ask-first'], baseText })).rows.filter(r => r.Rule === 'ask-first');
  const planted = 'function storeyFloorFromSlab(db) {\n  return db;\n}\n';
  const P = [
    ['fires on a new storeyFloorFromSlab', await adv('viewer/zz_planted_ask.js', planted, null), 1],
    ['silent on a unique name', await adv('viewer/zz_planted_ask.js', 'function zzQuuxGlorpVexil(db) {\n  return db;\n}\n', null), 0],
    ['silent when the base already has the name', await adv('viewer/zz_planted_ask.js', planted, planted), 0],
    ['silent under tests/', await adv('viewer/tests/zz_planted_ask.js', planted, null), 0]
  ];
  let caught = 0; for (const [what, rows, n] of P) { const ok = rows.length === n && (!n || (rows[0].Line === 1 && /code-facts about storey floor/.test(rows[0].Message))); if (ok) caught++;
    say(`  ${ok ? 'PASS' : 'FAIL'} A3 ask-first ${what}: ${rows.length} row(s)${rows[0] ? ' · ' + rows[0].Severity + ' · ' + rows[0].Message : ''}`); }
  const ctx = cp.spawnSync(process.execPath, [CLI, 'context', 'viewer/section_cut.js'], { cwd: ROOT, encoding: 'utf8', env: process.env, maxBuffer: 1 << 26 }), rel = AB.related(Q, 'viewer/section_cut.js');
  const tail = ctx.stdout.slice(ctx.stdout.indexOf('## Related by name')), bullets = tail.split('\n').filter(l => l.startsWith('- '));
  const ctxOk = ctx.status === 0 && ctx.stdout.includes('## Related by name') && bullets.length === 5 && rel.rows.length === 5 && rel.rows.every((r, i) => bullets[i].includes('`' + r.Name + '`') && r.File !== 'viewer/section_cut.js');
  say(`  ${ctxOk ? 'PASS' : 'FAIL'} context viewer/section_cut.js ends with Related by name: ${bullets.length} rows of other files, main words ${rel.words.join(', ')}`);

  // the editor command: the same rows
  const stub = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'tests', 'vscode_stub.js')).install(ROOT), EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts');
  const api = require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } });
  const ed = await api.about('storey floor'), pkg = JSON.parse(fs.readFileSync(path.join(EXT, 'package.json'), 'utf8'));
  const editorOk = !!ed && ed.map(keyOf).join('\n') === real.rows.map(keyOf).join('\n') && pkg.contributes.commands.some(c => c.command === 'codeFacts.about') && stub.reg.commands.includes('codeFacts.about');
  say(`  ${editorOk ? 'PASS' : 'FAIL'} the add-on's codeFacts.about: ${ed ? ed.length : '-'} rows = the lib's ${real.rows.length}`);

  // A4 facts, from a fixture copy with the two tables T1 builds
  const fx = new SQL.Database(fs.readFileSync(dict));
  fx.exec('DROP TABLE IF EXISTS CF_Answer; DROP TABLE IF EXISTS CF_Fact; CREATE TABLE CF_Fact (CF_Fact_ID INTEGER PRIMARY KEY, Name TEXT); CREATE TABLE CF_Answer (CF_Answer_ID INTEGER PRIMARY KEY, Fact TEXT, Role TEXT, Note TEXT, File TEXT, Line INTEGER, FunctionName TEXT)');
  fx.run("INSERT INTO CF_Answer VALUES (1,'storey floor level','owner','planted','viewer/schedule_author.js',777,'_chooseStoreyDatum'), (2,'storey floor level','asks','planted','viewer/section_cut.js',298,'detectStoreys'), (3,'cost rate','owner','planted','viewer/rates.js',1,'x')");
  const Qx = require(path.join(__dirname, '..', 'query.js')).on(fx), withF = AB.search({ words: ['storey', 'floor'], Q: Qx }), nf = withF.rows.filter(r => r.Kind === 'fact');
  const without = real.rows.filter(r => r.Kind === 'fact').length, hasT1 = db.exec("SELECT count(*) FROM sqlite_master WHERE name='CF_Answer'")[0].values[0][0];
  const factsOk = nf.length === 2 && withF.rows[0].Kind === 'fact' && withF.rows[1].Kind === 'fact' && /^owner/.test(withF.rows[0].Why) && (hasT1 ? true : without === 0);
  say(`  ${factsOk ? 'PASS' : 'FAIL'} A4 with CF_Answer: ${nf.length} fact rows, first in the list; without it (this dictionary has ${hasT1 ? 'it' : 'none'}): ${without} fact rows, no error`);
  fx.close();

  // A5 an empty dictionary
  const e = new SQL.Database();
  e.exec('CREATE TABLE CF_Table (Name TEXT, Apps TEXT, Source TEXT, Kind TEXT, Columns TEXT, Readers INTEGER, Writers INTEGER); CREATE TABLE CF_TableAccess (TableName TEXT, Mode TEXT, File TEXT, Line INTEGER, FunctionName TEXT, SqlText TEXT); CREATE TABLE CF_Module (CF_Module_ID INTEGER, File TEXT); CREATE TABLE CF_Function (Name TEXT, Line INTEGER, CF_Module_ID INTEGER); CREATE TABLE CF_TagSite (TagName TEXT, File TEXT, Line INTEGER, FunctionName TEXT)');
  const er = AB.search({ words: ['storey'], Q: require(path.join(__dirname, '..', 'query.js')).on(e) }), emptyOk = er.inconclusive && !er.rows.length;
  say(`  ${emptyOk ? 'PASS' : 'FAIL'} A5 an empty dictionary: inconclusive=${er.inconclusive ? 'Y' : 'N'} "${er.why}"`); e.close();

  // A6 noise: the functions added by the last 30 commits of main are the population of new functions
  const git = a => cp.execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  let commits = []; try { commits = git(['log', '-30', '--format=%H', 'origin/main']).split('\n').filter(Boolean); } catch (x) { /* no origin/main */ }
  let changed = 0, withNew = 0, newN = 0, hinted = 0;
  for (const c of commits) for (const f of git(['diff-tree', '--no-commit-id', '--name-only', '-r', '--diff-filter=AM', c]).split('\n').filter(f => /^(viewer|modeller|erp|common)\/.*\.m?js$/.test(f) && !/(^|\/)(tests|node_modules|vendor|sqljs|locales)\/|\.min\.js$/.test(f))) {
    changed++; let was = null; try { was = git(['show', c + '^:' + f]); } catch (x) { /* a new file */ }
    const n = AB.newFunctions(git(['show', c + ':' + f]), was); if (!n.length) continue; withNew++; newN += n.length; if (AB.askFirst(Q, f, n).length) hinted++; }
  const pct = changed ? 100 * hinted / changed : null, on = AD.RULES.find(r => r.name === 'ask-first').on, noiseOk = pct != null && newN > 0 && on === (pct <= 3);
  if (pct == null || !newN) inconclusive.push('the noise population is empty');
  say(`  ${noiseOk ? 'PASS' : 'FAIL'} A6 noise: ${commits.length} commits, ${changed} changed files (${withNew} with a new function, ${newN} new functions), hint in ${hinted} = ${pct == null ? '-' : pct.toFixed(1)} % of changed files; on by default: ${on ? 'Y' : 'N'} (limit 3 %)`);

  db.close(); st.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (x) { /* temp */ }
  const tipoffs = (caught === P.length ? 1 : 0) + (ctxOk ? 1 : 0), ranked = realOk && ordered === PAIRS.length;
  const ok = same === PAIRS.length && ranked && termOk && editorOk && factsOk && emptyOk && tipoffs === 2 && red === 1 && noiseOk && unnamed > 0 && saysSame === SAID.length && saysReal === 1 && once && saysPlanted === PS.length && saysRed === 1;
  const verdict = inconclusive.length ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL';
  inconclusive.forEach(x => say('  §ABOUT_W_INCONCLUSIVE ' + x));
  say(`§ABOUT_W words=${PAIRS.map(p => p.join('+')).join(',')} rows=${total} same_as_hand_sql=${same}/${PAIRS.length} writers_of_named_tables=${unnamed} ranked=${ranked ? 'Y' : 'N'} tipoffs=${tipoffs}/2 noise_pct=${pct == null ? '-' : pct.toFixed(1)} planted=${caught}/${P.length} red=${red}/1 says_same=${saysSame}/${SAID.length} says_rows=${saysRows} says_real=${saysReal}/1 once=${once ? 'Y' : 'N'} says_planted=${saysPlanted}/${PS.length} says_red=${saysRed}/1 verdict=${verdict}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
