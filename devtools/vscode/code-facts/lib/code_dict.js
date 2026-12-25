// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G7. Witness: devtools/vscode/code-facts/tests/witness_codefacts_dict.js (W-CODEFACTS-DICT).
// ISSUE: the Code Dictionary (which function reads or writes which table) could be asked in a terminal and in ERP windows, not where a developer reads the code.
// WHAT:  the add-on's reader of the SAME generated file the terminal asks (one per checkout, see dictFile(), built by `code-facts dict`), through the SAME Query class
//        (devtools/code-facts/query.js) and the SAME saved questions (devtools/code-facts/saved.js). Opened read-only from the file's bytes with the repo's own sql.js (erp/sqljs).
//        No `vscode` here: extension.js does the wiring, a node witness can drive this file. No network. Nothing is written.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
// ── Where the dictionary lives (bim-compiler prompts/JASAD_ROADMAP.md B1b; witness devtools/code-facts/tests/witness_code_dict_home.js, W-CODE-DICT-HOME).
//   One file per CHECKOUT: ~/.cache/bim_code_facts/<key>/code_facts.db, <key> = a short hash of the checkout's real top-level path, so a build in one tree never replaces
//   another tree's. The tree is the one HANDED IN (the folder the editor opened, the tree a terminal verb reads), else the current folder's: never this file's own place
//   (the installed add-on is a packed copy outside every tree). This is the only code that spells the path.
const cacheHome = () => path.join(os.homedir(), '.cache', 'bim_code_facts');
const real = p => { try { return fs.realpathSync(p); } catch (e) { return path.resolve(p); } };
function git(dir, args) { const env = Object.assign({}, process.env); delete env.GIT_DIR; delete env.GIT_WORK_TREE;   // inside a git hook these would answer for the hook's tree
  return cp.execFileSync('git', ['-C', dir].concat(args), { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
/** The real top-level folder of the checkout that holds `root` (the current folder when none is handed in); a folder outside git is itself. */
function treeTop(root) { const d = real(root || process.cwd()); try { return real(git(d, ['rev-parse', '--show-toplevel'])); } catch (e) { return d; } }
const keyOf = top => crypto.createHash('sha1').update(top).digest('hex').slice(0, 12);
/** The repository a checkout belongs to (all its worktrees answer the same); '' outside git. */
function repoOf(top) { try { return real(path.resolve(top, git(top, ['rev-parse', '--git-common-dir']))); } catch (e) { return ''; } }
/** Note beside a dictionary which tree it is for: sweep() reads it after the tree is gone. */
function record(file, root) { const top = treeTop(root); fs.writeFileSync(path.join(path.dirname(file), 'tree.json'), JSON.stringify({ root: top, repo: repoOf(top) }) + '\n'); }
const ROOT_OF = "const fs=require('fs');require(process.argv[1])({wasmBinary:fs.readFileSync(process.argv[2])}).then(S=>{const r=new S.Database(fs.readFileSync(process.argv[3])).exec(\"SELECT Value FROM CF_Meta WHERE Name='root'\");process.stdout.write(r[0]?String(r[0].values[0][0]):'')})";
/** The one compatibility rule: the old machine-wide file is MOVED to the key of the tree it was built from (CF_Meta root), when that tree has none yet. */
function adopt(file, top) {
  const old = path.join(cacheHome(), 'code_facts.db'); if (fs.existsSync(file) || !fs.existsSync(old)) return;
  let from = ''; try { from = cp.execFileSync(process.execPath, ['-e', ROOT_OF, path.join(top, 'erp', 'sqljs', 'sql-wasm.js'), path.join(top, 'erp', 'sqljs', 'sql-wasm.wasm'), old], { encoding: 'utf8', env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }), stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return; }   // a process of its own: sql.js starts asynchronously, this function does not
  if (!from || real(from) !== top) return;
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.renameSync(old, file); record(file, top); } catch (e) { /* another process moved it first */ }
}
/** The dictionary of the checkout `root`. CODE_FACTS_DICT (a file of your own) still wins. */
function dictFile(root) {
  if (process.env.CODE_FACTS_DICT) return process.env.CODE_FACTS_DICT;
  const top = treeTop(root), file = path.join(cacheHome(), keyOf(top), 'code_facts.db'); adopt(file, top); return file;
}
/** Remove the key folders of THIS repository's checkouts that are gone (`git worktree list` is the list of live ones). Another repository's folder is left. -> [{ dir, root }] */
function sweep(root) {
  const top = treeTop(root), repo = repoOf(top), home = cacheHome(), gone = []; if (!repo || !fs.existsSync(home)) return gone;
  let live; try { live = new Set(git(top, ['worktree', 'list', '--porcelain']).split('\n').filter(l => l.startsWith('worktree ')).map(l => l.slice(9)).filter(p => fs.existsSync(p)).map(real)); } catch (e) { return gone; }
  for (const k of fs.readdirSync(home)) { if (!/^[0-9a-f]{12}$/.test(k)) continue;
    let t; try { t = JSON.parse(fs.readFileSync(path.join(home, k, 'tree.json'), 'utf8')); } catch (e) { continue; }
    if (t.repo === repo && !live.has(t.root)) { fs.rmSync(path.join(home, k), { recursive: true, force: true }); gone.push({ dir: k, root: t.root }); } }
  return gone;
}
const BUILD = 'Code Facts: Build the Code Dictionary';

/** Open the dictionary. -> { ok, file, Query, tables:Map(lower name -> row), head, treeHead, stale, close } or { ok:false, file, why } */
async function open(root) {
  const file = dictFile(root);
  if (!fs.existsSync(file)) return { ok: false, file, why: 'missing' };
  const js = path.join(root, 'erp', 'sqljs', 'sql-wasm.js'), wasm = path.join(root, 'erp', 'sqljs', 'sql-wasm.wasm'), qjs = path.join(root, 'devtools', 'code-facts', 'query.js');
  if (!fs.existsSync(js) || !fs.existsSync(qjs)) return { ok: false, file, why: 'this folder has no erp/sqljs or no devtools/code-facts/query.js' };
  let db; try { const SQL = await require(js)({ wasmBinary: fs.readFileSync(wasm) }); db = new SQL.Database(new Uint8Array(fs.readFileSync(file))); } catch (e) { return { ok: false, file, why: 'cannot open: ' + e.message }; }
  const Query = require(qjs).on(db), tables = new Map();
  try { new Query('CF_Table', 'Kind<>? AND Kind<>?').setParameters('run-time name', 'none').list().forEach(t => tables.set(String(t.Name).toLowerCase(), t)); } catch (e) { db.close(); return { ok: false, file, why: 'not a Code Dictionary: ' + e.message }; }
  let head = ''; try { head = (new Query('CF_Meta', 'Name=?').setParameters('head').first() || {}).Value || ''; } catch (e) { /* older file */ }
  let treeHead = ''; try { treeHead = cp.execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git */ }
  return { ok: true, file, root, Query, tables, head, treeHead, stale: !!(head && treeHead && head !== treeHead), mtimeMs: fs.statSync(file).mtimeMs, close: () => db.close() };
}
/** Is position `ch` of the line inside a quoted piece ('…', "…" or `…`)? */
function inString(text, ch) { let q = null; for (let i = 0; i < ch && i < text.length; i++) { const c = text[i]; if (c === '\\') { i++; continue; } if (q) { if (c === q) q = null; } else if (c === "'" || c === '"' || c === '`') q = c; } return q != null; }
const SQLISH = /\b(SELECT|INSERT|UPDATE|DELETE|FROM|JOIN|INTO|TABLE|WHERE)\b/;
/** The dictionary table whose name is under the cursor, when the place reads like SQL (inside a quoted piece, or a line of a multi-line statement). -> table row or null */
function tableAt(st, lineText, ch) {
  if (!st || !st.ok) return null;
  const re = /[A-Za-z_][A-Za-z0-9_]*/g; let m;
  while ((m = re.exec(lineText))) { if (m.index <= ch && ch <= m.index + m[0].length) { const t = st.tables.get(m[0].toLowerCase()); if (!t) return null;
    return (inString(lineText, m.index) || SQLISH.test(lineText)) ? Object.assign({ word: m[0], start: m.index }, t) : null; } }
  return null;
}
/** Every reading and writing place of a table, writers first: every row that names it, as the CF_Table window counts them (a statement that also holds a run-time name still names this table). */
function access(st, name) { return new st.Query('CF_TableAccess', 'TableName=?').setParameters(String(name).toLowerCase()).setSelectColumns('File', 'Line', 'FunctionName', 'Mode', 'Certainty').setOrderBy("CASE Mode WHEN 'R' THEN 1 ELSE 0 END, File, Line").list(); }
/** JASAD T1 / T2: the facts a table carries (devtools/code-facts/facts.js of the tree); none from a tree or a dictionary older than the fact tables. */
function factLines(st, table) {
  let F; try { F = require(path.join(st.root, 'devtools', 'code-facts', 'facts.js')); } catch (e) { return []; }
  return F.has(st.Query) ? F.hoverLines(st.Query, table) : [];
}
/** The hover text (markdown). link(abs, line) makes a file link. */
function hover(st, t, link) {
  const rows = access(st, t.Name), w = rows.filter(r => r.Mode !== 'R'), r = rows.filter(x => x.Mode === 'R'), MAX = 8;
  const li = x => '- [' + x.File + ':' + x.Line + '](' + link(path.join(st.root, x.File), x.Line) + ') `' + x.FunctionName + '` · ' + (x.Mode === 'W' ? 'writes' : x.Mode === 'DDL' ? 'creates / alters' : 'reads') + (x.Certainty === 'EXACT' ? '' : ' · ' + x.Certainty);
  return ['**' + t.Name + '** · a table of ' + t.Apps + ' (Code Dictionary)', '', '**' + w.length + '** writing place' + (w.length === 1 ? '' : 's') + ' · **' + r.length + '** reading place' + (r.length === 1 ? '' : 's'), '']
    .concat(w.slice(0, MAX).map(li)).concat(w.length > MAX ? ['- … and ' + (w.length - MAX) + ' more writers'] : []).concat(factLines(st, t.Name)).concat(['', 'Shift+F12 lists every place · or *Code Facts: Who touches this table*'])
    .concat(st.stale ? ['', '_The dictionary was built at ' + st.head.slice(0, 9) + ', this folder is at ' + st.treeHead.slice(0, 9) + ': run ' + BUILD + '._'] : []).join('\n');
}
/** Where the table's name stands on a line of its file (for a reference location). */
function columnOf(root, file, line, name) { try { const L = fs.readFileSync(path.join(root, file), 'utf8').split('\n'); const re = new RegExp('(?<![A-Za-z0-9_])' + String(name).replace(/[^A-Za-z0-9_]/g, '\\$&') + '(?![A-Za-z0-9_])', 'i');   // the table's own word, not the start of AD_Tab_ID
    for (let k = line - 1; k < Math.min(L.length, line + 79); k++) { const m = re.exec(L[k]); if (m) return { line: k + 1, column: m.index }; } } catch (e) { /* file gone */ } return { line, column: 0 }; }
/** The reference locations of a table: [{ abs, line, column, mode }] */
function references(st, name) { return access(st, name).map(x => { const at = columnOf(st.root, x.File, x.Line, name); return { abs: path.join(st.root, x.File), line: at.line, column: at.column, mode: x.Mode, file: x.File, fn: x.FunctionName }; }); }
/** A saved question by name -> { ok, rows | value, expr } or { ok:false, why } */
function ask(st, name, args) {
  const S = require(path.join(st.root, 'devtools', 'code-facts', 'saved.js')), q = S.list().find(x => x.name === name);
  if (!q) return { ok: false, why: 'no saved question "@' + name + '"' };
  if ((args || []).length < S.arity(q)) return { ok: false, why: '@' + name + ' needs ' + S.arity(q) + ' argument(s)' };
  const expr = S.expand(q, args); try { const v = S.run(expr, st.Query, null, { legacy: st.legacy }); return Array.isArray(v) ? { ok: true, rows: v, expr, say: v.say } : { ok: true, value: v, expr }; } catch (e) { return { ok: false, why: e.message, expr }; }
}
const missingText = st => 'The Code Dictionary is not built yet (' + st.file + (st.why && st.why !== 'missing' ? ': ' + st.why : '') + '). Run ' + BUILD + ' (about 10 seconds), or in a terminal: node devtools/code-facts/code-facts.js dict';
/** G9b: the innermost named function of a file that holds a line (1-based), or null. { Name, Line, EndLine } */
function functionAt(st, file, line) { return new st.Query('CF_Function', 'CF_Module.Name=? AND CF_Function.Line<=? AND CF_Function.EndLine>=?').addJoinClause('JOIN CF_Module ON CF_Module.CF_Module_ID=CF_Function.CF_Module_ID').setParameters(file, line, line).setSelectColumns('Name', 'Line', 'EndLine').setOrderBy('CF_Function.Line DESC, CF_Function.EndLine').list()[0] || null; }
/** G9b: the steps of one function (the rows of the saved question @outline, with File so a pick can open the place; two functions of one name in a file are told apart by their line). */
function outline(st, file, fn) { return new st.Query('CF_Step', 'File=? AND FunctionName=? AND FunctionLine=?').setParameters(file, fn.Name, fn.Line).setSelectColumns('File', 'Line', 'Step', 'Calls', 'Touches').setOrderBy('Seq').list(); }
/** G10: every call that lands on one function (the rows of @callers, narrowed to this function's own file and line). */
function callers(st, file, fn) { return new st.Query('CF_Call', 'TargetFile=? AND TargetFunction=? AND TargetLine=?').setParameters(file, fn.Name, fn.Line).setSelectColumns('File', 'Line', 'FunctionName', 'Callee', 'How', 'Certainty').setOrderBy('File, Line').list(); }
module.exports = { open, tableAt, access, hover, references, ask, functionAt, outline, callers, inString, dictFile, record, sweep, missingText, BUILD };
