// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md T0 (ask first). Witness: devtools/code-facts/tests/witness_about.js (W-ABOUT).
//   Read the log after every run: exit code is not evidence.
// ISSUE: "what do we already have about <word>?" had no answer: a text search for a name stops at the names that say the word, and the function that
//   writes the data under another name (rows of a general table) is missed, then re-invented.
// WHAT:  a search of the Code Dictionary (the CF_ tables, through Query), not of the text. about({ words, app, Q | dict }) -> rows
//   Kind | Name | File | Line | Why | Uses, in the order fact, table, column, writes, tag, function, says, witness. A word matches a PIECE of a name
//   (storey_elevation, detectStoreys, §STOREY_DATUM_FLOOR all hold "storey"); singular / plural only as the dictionary itself writes them.
//   `writes` = every function that writes a found table, whatever its own name. `says` (T0b) = a file whose header, or a function whose comment directly above it, holds every word
//   (CF_Says, scripts/lib/code_says.js): what the code says it does, for the code whose NAME does not hold the words; a place a row above already names is not listed twice. related() is the five-row form `context` ends with; askFirst()
//   is advise's `ask-first` rule. ONE lib: the verb `code-facts about`, the add-on's command, `context` and `advise` call it. Read-only.
'use strict';
const fs = require('fs'), path = require('path');
const COLS = ['Kind', 'Name', 'File', 'Line', 'Why', 'Uses'];
const KINDS = ['fact', 'table', 'column', 'writes', 'tag', 'function', 'says', 'witness'];
const CAP = { fact: 10, table: 6, column: 6, writes: 12, tag: 8, function: 12, says: 8, witness: 5 };   // rows of a group shown without --all

/** The pieces of a name, lower case: split on what is not a letter or digit and at camel-case steps. */
function pieces(name) {
  return String(name == null ? '' : name).split(/[^A-Za-z0-9]+/).join(' ').replace(/([a-z0-9])(?=[A-Z])/g, '$1 ').replace(/([A-Z])(?=[A-Z][a-z])/g, '$1 ')
    .toLowerCase().split(' ').filter(Boolean);
}
const last = name => String(name).split('.').pop();   // `A.dbQuery` is named dbQuery
/** The forms of one word that the dictionary writes: itself, and the singular / plural that is a piece of some name. Nothing else. */
function formsOf(word, vocab) {
  const w = word.toLowerCase(), c = [w + 's', w + 'es'];
  if (/y$/.test(w)) c.push(w.slice(0, -1) + 'ies');
  if (/ies$/.test(w)) c.push(w.slice(0, -3) + 'y');
  if (/es$/.test(w)) c.push(w.slice(0, -2));
  if (/s$/.test(w)) c.push(w.slice(0, -1));
  return new Set([w].concat(c.filter(x => x.length > 1 && vocab.has(x))));
}
const holds = (set, forms) => [...forms].some(f => set.has(f));
const holdsAll = (set, words) => words.every(f => holds(set, f));

const CACHE = new Map();   // per Query: the names of one dictionary, read once
/** Everything with a name in the dictionary, with its pieces. */
function load(Q) {
  if (CACHE.has(Q)) return CACHE.get(Q);
  const all = (t, cols, where, ...p) => { const q = new Q(t, where); if (p.length) q.setParameters(...p); return q.setSelectColumns(...cols).list(); };
  const tables = all('CF_Table', ['Name', 'Apps', 'Source', 'Columns', 'Readers', 'Writers'], "Kind IN ('table','view')");
  const access = all('CF_TableAccess', ['TableName', 'Mode', 'File', 'Line', 'FunctionName', 'SqlText'], "TableName<>'(none)'");
  const functions = new Q('CF_Function').addJoinClause('JOIN CF_Module m ON m.CF_Module_ID=CF_Function.CF_Module_ID').setSelectColumns('Name', 'Line', 'CF_Module_ID').list();
  const files = new Map(all('CF_Module', ['CF_Module_ID', 'File']).map(m => [m.CF_Module_ID, m.File]));
  functions.forEach(f => { f.File = files.get(f.CF_Module_ID); f.P = new Set(pieces(last(f.Name))); });
  const tags = all('CF_TagSite', ['TagName', 'File', 'Line', 'FunctionName']);
  tags.forEach(t => { t.P = new Set(pieces(t.TagName)); });
  tables.forEach(t => { t.key = String(t.Name).toLowerCase(); t.NP = new Set(pieces(t.Name)); t.cols = String(t.Columns || '').split(/,\s*/).filter(Boolean).map(c => ({ name: c, P: new Set(pieces(c)) })); });
  const byTable = new Map(); for (const a of access) { if (!byTable.has(a.TableName)) byTable.set(a.TableName, []); byTable.get(a.TableName).push(a); }
  const vocab = new Set(); [functions, tags].forEach(l => l.forEach(x => x.P.forEach(p => vocab.add(p))));
  tables.forEach(t => { t.NP.forEach(p => vocab.add(p)); t.cols.forEach(c => c.P.forEach(p => vocab.add(p))); });
  // T0b: what the code says (a dictionary built before T0b has no such table: then there is no `says` group)
  let says = []; try { says = all('CF_Says', ['File', 'Line', 'FunctionName', 'FunctionLine', 'Kind', 'Text']); } catch (e) { says = []; }
  const saidVocab = new Set(vocab); says.forEach(x => { x.P = new Set(pieces(x.Text)); x.P.forEach(p => saidVocab.add(p)); });
  const D = { tables, byTable, functions, tags, vocab, says, saidVocab };
  CACHE.set(Q, D); return D;
}
/** The quoted values the statements on a table name ('IfcBuildingStorey', 'STC\_%'), as pieces. */
function valuesOf(D, t) {
  if (!t.VP) { t.VP = new Set(); for (const a of D.byTable.get(t.key) || []) for (const m of String(a.SqlText || '').match(/'(?:[^']|'')*'/g) || []) pieces(m.slice(1, -1)).forEach(p => t.VP.add(p)); }
  return t.VP;
}
const row = (Kind, Name, File, Line, Why, Uses) => ({ Kind, Name, File: File || '', Line: Line || '', Why, Uses });
const isTest = f => /(?:^|\/)tests?\//.test(f);
const inApp = (app, f) => !app || String(f).startsWith(app + '/');

/** The facts group (T1's tables). A dictionary without them has no such group. */
function facts(Q, words) {
  let ans; try { ans = new Q('CF_Answer').list(); } catch (e) { return []; }
  const vocab = new Set(); ans.forEach(a => pieces(a.Fact).forEach(p => vocab.add(p)));
  const W = words.map(w => formsOf(w, vocab));
  return ans.filter(a => holdsAll(new Set(pieces(a.Fact)), W)).sort((a, b) => (a.Fact < b.Fact ? -1 : a.Fact > b.Fact ? 1 : (b.Role === 'owner') - (a.Role === 'owner')))
    .map(a => row('fact', a.Fact, a.File, a.Line, a.Role + (a.Note ? ': ' + a.Note : ''), a.FunctionName));
}

/**
 * @param {{words:string[], app?:string, Q:Function}} o
 * @returns {{rows:object[], words:string[], forms:string[][], why:string, inconclusive:boolean}}
 */
function search(o) {
  const words = [...new Set([].concat(o.words || []).flatMap(w => pieces(w)))], out = { rows: [], words, forms: [], why: '', inconclusive: false };
  if (!o.Q) { out.why = 'no Code Dictionary (run: code-facts dict)'; out.inconclusive = true; return out; }
  if (!words.length) { out.why = 'no word was given'; out.inconclusive = true; return out; }
  const D = load(o.Q);
  if (!D.tables.length && !D.functions.length) { out.why = 'the dictionary names no table and no function: nothing was searched'; out.inconclusive = true; return out; }
  const W = words.map(w => formsOf(w, D.vocab)); out.forms = W.map(s => [...s]);
  const app = o.app || '', rows = facts(o.Q, words).filter(r => inApp(app, r.File));

  const tags = D.tags.filter(t => holdsAll(t.P, W) && inApp(app, t.File));
  const fns = D.functions.filter(f => holdsAll(f.P, W) && inApp(app, f.File));
  // the files that say every word in a tag or a function name, with the first such name: the evidence of rule (b)
  const says = new Map(); tags.slice().sort((a, b) => (a.FunctionName === '(top level)') - (b.FunctionName === '(top level)')).forEach(t => { if (!says.has(t.File)) says.set(t.File, 'prints ' + t.TagName); }); fns.forEach(f => { if (!says.has(f.File)) says.set(f.File, 'defines ' + f.Name); });

  const found = [];
  for (const t of D.tables) {
    if (app && !String(t.Apps).split(/,\s*/).includes(app)) continue;
    const CP = new Set(t.cols.flatMap(c => [...c.P])), own = new Set([...t.NP, ...CP]);
    if (holdsAll(t.NP, W)) found.push({ t, rank: 0, why: 'its name' });
    else if (holdsAll(own, W)) found.push({ t, rank: 1, why: 'its columns ' + t.cols.filter(c => W.some(f => holds(c.P, f))).map(c => c.name).join(', ') });
    else {
      const via = (D.byTable.get(t.key) || []).find(a => a.Mode !== 'R' && says.has(a.File));
      if (via && W.some(f => holds(own, f) || holds(valuesOf(D, t), f))) found.push({ t, rank: 2, why: 'written in ' + via.File + ', which ' + says.get(via.File) });
    }
  }
  found.sort((a, b) => a.rank - b.rank || (a.t.key < b.t.key ? -1 : 1));
  for (const f of found) { const m = /^code:(.*):(\d+)$/.exec(f.t.Source || ''); rows.push(row('table', f.t.Name, m ? m[1] : '', m ? +m[2] : '', f.why, (D.byTable.get(f.t.key) || []).length)); }
  for (const t of D.tables) { if (app && !String(t.Apps).split(/,\s*/).includes(app)) continue;
    for (const c of t.cols) if (holdsAll(c.P, W)) rows.push(row('column', t.Name + '.' + c.name, '', '', 'a column of ' + t.Name, (D.byTable.get(t.key) || []).length)); }

  // the writers of the found tables, whatever their own name: one row per function, the tables in the order found
  const writers = new Map();
  for (const f of found) for (const a of (D.byTable.get(f.t.key) || []).slice().sort((x, y) => (x.File < y.File ? -1 : x.File > y.File ? 1 : x.Line - y.Line))) {
    if (a.Mode === 'R' || !inApp(app, a.File)) continue;
    const k = a.File + '|' + a.FunctionName; let w = writers.get(k);
    if (!w) writers.set(k, w = { file: a.File, fn: a.FunctionName, line: a.Line, tables: [], n: 0 });
    if (!w.tables.includes(f.t.Name)) w.tables.push(f.t.Name); w.n++;
  }
  for (const w of writers.values()) rows.push(row('writes', w.fn, w.file, w.line, 'writes ' + w.tables.join(', '), w.n));

  const byTag = new Map(); for (const t of tags) { const k = t.TagName + '|' + t.File + '|' + t.FunctionName; const e = byTag.get(k); if (e) e.Uses++; else byTag.set(k, row('tag', t.TagName, t.File, t.Line, 'printed by ' + t.FunctionName, 1)); }
  rows.push(...[...byTag.values()].sort((a, b) => (a.Why.endsWith('(top level)') - b.Why.endsWith('(top level)')) || (a.Name < b.Name ? -1 : a.Name > b.Name ? 1 : a.File < b.File ? -1 : 1)));

  if (fns.length) {
    const calls = new Map(); for (const c of new o.Q('CF_Call', 'TargetFunction IS NOT NULL').setSelectColumns('TargetFile', 'TargetFunction').list()) { const k = c.TargetFile + '|' + c.TargetFunction; calls.set(k, (calls.get(k) || 0) + 1); }
    rows.push(...fns.map(f => row('function', f.Name, f.File, f.Line, 'its name', calls.get(f.File + '|' + f.Name) || 0)).sort((a, b) => b.Uses - a.Uses || (a.File < b.File ? -1 : a.File > b.File ? 1 : a.Line - b.Line)));
  }

  // T0b what the code SAYS: a header or a comment above a function that holds every word, where no row above names that function already. Headers first; then the words early in the text first.
  if (D.says.length) {
    const WS = words.map(w => formsOf(w, D.saidVocab)), named = new Set(rows.filter(r => r.Kind === 'function' || r.Kind === 'writes').map(r => r.File + '|' + r.Name));
    rows.filter(r => r.Kind === 'fact' || r.Kind === 'tag').forEach(r => named.add(r.File + '|' + (r.Kind === 'fact' ? r.Uses : r.Why.replace(/^printed by /, ''))));
    const early = x => { const P = new Set(pieces(x.Text.slice(0, 80))); return WS.filter(f => holds(P, f)).length; };
    const snip = x => { const low = x.Text.toLowerCase(); let at = -1; for (const f of WS) for (const w of f) { const i = low.search(new RegExp('(?:^|[^a-z0-9])' + w.replace(/[^a-z0-9]/g, ''))); if (i >= 0 && (at < 0 || i < at)) at = i; }
      const from = at > 40 ? x.Text.lastIndexOf(' ', at - 30) + 1 : 0; return (from ? '…' : '') + x.Text.slice(from); };
    rows.push(...D.says.filter(x => holdsAll(x.P, WS) && inApp(app, x.File) && !(x.Kind === 'function' && named.has(x.File + '|' + x.FunctionName)))
      .sort((a, b) => (a.Kind === 'function') - (b.Kind === 'function') || early(b) - early(a) || (a.File < b.File ? -1 : a.File > b.File ? 1 : a.Line - b.Line))
      .map(x => row('says', x.Kind === 'file' ? path.basename(x.File) : x.FunctionName, x.File, x.Kind === 'file' ? x.Line : x.FunctionLine, (x.Kind === 'file' ? 'its header: ' : 'its comment: ') + snip(x), '')));
  }

  // the witnesses that name the files of the rows above (or whose own name holds the words)
  const files = new Set(rows.map(r => r.File).filter(Boolean)), wit = new Map();
  for (const p of new o.Q('CF_WitnessProof').setSelectColumns('WitnessFile', 'File', 'Strength').list()) {
    const own = holdsAll(new Set(pieces(path.basename(p.WitnessFile))), W);
    if (!files.has(p.File) && !own) continue;
    const e = wit.get(p.WitnessFile) || { file: p.WitnessFile, own, proves: new Set(), names: new Set() }; wit.set(p.WitnessFile, e);
    if (files.has(p.File)) (p.Strength === 'PROVES' ? e.proves : e.names).add(p.File);
  }
  const n = e => new Set([...e.proves, ...e.names]).size;
  rows.push(...[...wit.values()].sort((a, b) => b.own - a.own || b.proves.size - a.proves.size || n(b) - n(a) || (a.file < b.file ? -1 : 1))
    .map(e => row('witness', path.basename(e.file), e.file, '', e.proves.size ? 'proves ' + [...e.proves][0] : n(e) ? 'names ' + [...e.names][0] : 'its name', n(e))));
  out.rows = rows;
  if (!rows.length) out.why = 'nothing in the dictionary is named by ' + words.join(' + ') + (D.says.length ? ', and no header or comment above a function says it' : '');
  return out;
}

/** search() on a Query (`Q`) or on a dictionary file (`dict`). */
async function about(o) {
  if (o.Q || !o.dict) return search(o);
  const st = await open(o.dict); try { return search(Object.assign({}, o, { Q: st.Q })); } finally { st.close(); }
}
async function open(dict) {
  const P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), Query = require(path.join(__dirname, 'query.js'));
  const SQL = await require(P.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dict));
  return { Q: Query.on(db), db, close: () => db.close() };
}

/** The rows shown: a cap per group (or a flat --limit, or all). */
function cut(rows, o) {
  o = o || {};
  if (o.all) return { shown: rows, hidden: 0, by: {} };
  if (o.limit) return { shown: rows.slice(0, o.limit), hidden: Math.max(0, rows.length - o.limit), by: {} };
  const seen = {}, by = {}, shown = rows.filter(r => { seen[r.Kind] = (seen[r.Kind] || 0) + 1; if (seen[r.Kind] <= CAP[r.Kind]) return true; by[r.Kind] = (by[r.Kind] || 0) + 1; return false; });
  return { shown, hidden: rows.length - shown.length, by };
}
const line = (r, c) => '§ABOUT words=' + r.words.join('+') + ' rows=' + r.rows.length + ' shown=' + c.shown.length + ' not_shown=' + c.hidden +
  (c.hidden && Object.keys(c.by).length ? ' (' + KINDS.filter(k => c.by[k]).map(k => k + ' ' + c.by[k]).join(', ') + ')' : '') + (c.hidden ? ' · --all shows them' : '');
/** The terminal form. */
function table(rows) {
  const cell = (x, n) => { const t = x == null ? '' : String(x).replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  const C = COLS.map(c => c), max = { Name: 46, File: 52, Why: 90 }, body = rows.map(r => C.map(c => cell(r[c], max[c] || 9)));
  const w = C.map((c, i) => Math.max(c.length, ...body.map(b => b[i].length)));
  return [C].concat(body).map(a => a.map((t, i) => t.padEnd(w[i])).join('  ').trimEnd()).join('\n') + '\n';
}

/** `code-facts about <word> [<word>]`; -> exit code. */
async function cli(argv, root, words) {
  const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  words = words.filter((x, i) => !/^--/.test(x) && !/^--(app|limit)$/.test(words[i - 1] || ''));
  if (!words.length) { process.stderr.write('code-facts about needs a word: code-facts about storey floor\n'); return 1; }
  const dict = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'code_dict.js')).dictFile(root);
  if (!fs.existsSync(dict)) { process.stderr.write('code-facts about: no Code Dictionary at ' + dict + '. Run: node devtools/code-facts/code-facts.js dict\n'); return 1; }
  const r = await about({ words, app: opt('--app'), dict });
  if (argv.includes('--json')) { process.stdout.write(JSON.stringify(r.rows, null, 1) + '\n'); return r.inconclusive ? 2 : 0; }
  const c = cut(r.rows, { all: argv.includes('--all'), limit: +opt('--limit') || 0 });
  if (r.inconclusive) { process.stdout.write('§ABOUT verdict=INCONCLUSIVE why=' + JSON.stringify(r.why) + '\n'); return 2; }
  if (c.shown.length) process.stdout.write(table(c.shown)); else process.stdout.write(r.why + '\n');
  process.stdout.write(line(r, c) + '\n');
  return 0;
}

// ── "Related by name" (the end of `code-facts context <file>`) ─────────────────────────────────────────────────────
/** The main words of a file: the pieces its own names use (functions, tags, written tables, its file name), the rarer in the dictionary the heavier. */
function mainWords(D, file) {
  const count = new Map(), files = new Map(), add = (m, k, f) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(f); };
  const names = [];
  D.functions.forEach(f => f.P.forEach(p => { add(files, p, f.File); if (f.File === file) names.push(p); }));
  D.tags.forEach(t => t.P.forEach(p => { add(files, p, t.File); if (t.File === file) names.push(p); }));
  D.tables.forEach(t => { const w = (D.byTable.get(t.key) || []).filter(a => a.Mode !== 'R'); w.forEach(a => t.NP.forEach(p => add(files, p, a.File))); if (w.some(a => a.File === file)) t.NP.forEach(p => names.push(p)); });
  pieces(path.basename(file).replace(/\.m?js$/, '')).forEach(p => names.push(p, p));
  names.forEach(p => { if (p.length > 2) count.set(p, (count.get(p) || 0) + 1); });
  const total = new Set(D.functions.map(f => f.File)).size || 1, idf = p => Math.log(total / ((files.get(p) || { size: 0 }).size + 1));
  return [...count].map(([p, n]) => ({ word: p, weight: n * idf(p), idf: idf(p), own: (files.get(p) || { size: 0 }).size })).filter(x => x.idf > 0).sort((a, b) => b.weight - a.weight || (a.word < b.word ? -1 : 1)).slice(0, 3);
}
/** The five nearest rows in OTHER files: a row is near by how many of the file's main words its name holds (the rarer, the nearer). -> { words, rows } */
function related(Q, file) {
  const D = load(Q), main = mainWords(D, file);
  if (!main.length) return { words: [], rows: [] };
  const W = main.map(m => ({ forms: formsOf(m.word, D.vocab), idf: m.idf })), score = P => W.reduce((s, w) => s + (holds(P, w.forms) ? w.idf : 0), 0), hits = P => W.filter(w => holds(P, w.forms)).length;
  const c = [], take = (kind, name, f, at, P, why, uses, order) => { const n = hits(P); if (n) c.push({ n, s: score(P), order, r: row(kind, name, f, at, why, uses) }); };
  for (const t of D.tables) { const w = (D.byTable.get(t.key) || []).filter(a => a.Mode !== 'R' && a.File !== file && !isTest(a.File)); if (w.length) take('table', t.Name, w[0].File, w[0].Line, t.NP, 'written by ' + w[0].FunctionName, w.length, 0); }
  for (const t of D.tags) if (t.File !== file) take('tag', t.TagName, t.File, t.Line, t.P, 'printed by ' + t.FunctionName, 1, 1);
  for (const f of D.functions) if (f.File !== file) take('function', f.Name, f.File, f.Line, f.P, 'its name', 1, 2);
  c.sort((a, b) => b.n - a.n || b.s - a.s || a.order - b.order || (a.r.Name < b.r.Name ? -1 : a.r.Name > b.r.Name ? 1 : a.r.File < b.r.File ? -1 : 1));
  const seen = new Set(), rows = [];
  for (const x of c) { if (seen.has(x.r.Name)) continue; seen.add(x.r.Name); rows.push(x.r); if (rows.length === 5) break; }
  return { words: main.map(m => m.word), rows };
}

// ── `ask-first` (advise): a NEW function whose name many other files already use ────────────────────────────────────
/** The named functions of a source text, with their lines (the dictionary's own naming: gen_code_dict.js fnName). -> null when it does not parse */
function functionsOf(text) {
  const P = require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')), espree = require(P.nodeModule('espree'));
  const fnName = require(path.join(__dirname, '..', '..', 'scripts', 'gen_code_dict.js')).fnName;
  let ast = null; for (const sourceType of ['script', 'module']) { try { ast = espree.parse(text, { ecmaVersion: 'latest', sourceType, range: true, loc: true }); break; } catch (e) { /* the other kind */ } }
  if (!ast) return null;
  const out = [];
  (function walk(n, parent) {
    if (!n || typeof n.type !== 'string') return;
    if (/^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)) { const name = fnName(n, parent); if (name) out.push({ name, line: n.loc.start.line, col: n.loc.start.column + 1 }); }
    for (const k of Object.keys(n)) { if (k === 'range' || k === 'loc' || k === 'parent') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); }
  })(ast, null);
  return out;
}
/** The functions of `text` whose name `baseText` does not have (a file not at the base: every one). */
function newFunctions(text, baseText) {
  const now = functionsOf(text); if (!now) return [];
  const was = new Set((baseText == null ? [] : functionsOf(baseText) || now).map(f => last(f.name)));
  return now.filter(f => !was.has(last(f.name)));
}
/** For each new function: the pair of its words that names in the most OTHER files hold, when that is three files or more. */
function askFirst(Q, file, fns) {
  if (isTest(file)) return [];
  const D = load(Q), out = [];
  for (const fn of fns) {
    const P = [...new Set(pieces(last(fn.name)).filter(p => p.length > 1))], W = P.map(p => formsOf(p, D.vocab));
    let best = null;
    for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) {
      if (W[i].has(P[j])) continue;   // the same word twice
      const pair = [W[i], W[j]], files = new Set(), functions = new Set(), tables = new Set();
      for (const f of D.functions) if (f.File !== file && holdsAll(f.P, pair)) { files.add(f.File); functions.add(f.File + '|' + f.Name); }
      for (const t of D.tags) if (t.File !== file && holdsAll(t.P, pair)) files.add(t.File);
      for (const t of D.tables) if (holdsAll(t.NP, pair)) { tables.add(t.key); for (const a of D.byTable.get(t.key) || []) if (a.Mode !== 'R' && a.File !== file) files.add(a.File); }
      if (files.size >= 3 && (!best || files.size > best.files)) best = { fn, pair: P[i] + ' ' + P[j], files: files.size, functions: functions.size, tables: tables.size };
    }
    if (best) out.push(best);
  }
  return out;
}
/** The hint's text: how much is already there, and the question to ask. */
const askText = a => a.functions + ' function' + (a.functions === 1 ? '' : 's') + ' and ' + a.tables + ' table' + (a.tables === 1 ? '' : 's') + (a.functions + a.tables === 1 ? ' is' : ' are') +
  ' already about *' + a.pair + '* (in ' + a.files + ' other files), before ' + a.fn.name + ' computes it again: `code-facts about ' + a.pair + '`';

module.exports = { about, search, open, cut, line, table, cli, related, pieces, formsOf, newFunctions, askFirst, askText, COLS, KINDS, CAP };
