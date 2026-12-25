// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md T4 (a name in a header resolves, and a test can start).
//   Witness: scripts/tests/witness_code_dict_names.js (W-CODE-DICT-NAMES). Read the log after every run: exit code is not evidence.
// ISSUE: a reader trusts a name that proves nothing. An app file's header cites a witness name no witness declares; a test stops at a file that has moved,
//   and no CI step runs it, so nothing says so.
// WHAT:  witnessNames() = one row per witness name cited in an app file's header, with the witness file that declares it, or '' ;
//        testNeeds()    = one row per file (its first line) a test requires or reads by a path the text fixes, and that is not in the tree.
//   Citation   = a name in a comment before the file's first statement (the parser's comment list). A name in a string, in code or in a later comment is none.
//   Declared   = the name leads the witness's own header, or stands in that header AND the witness's code prints it (witness_kit/proves.js declaresOf, the one reader of it).
//   Fixed path = literals, __dirname, path.join / resolve, witness_kit/paths.js ootb(), a name declared once, `process.env.X || <fixed>` (its default), and the parameter of a
//                helper called with a fixed value. Anything else is NOT JUDGED and counted apart: the tooling never guesses. The same for a package, an installed module, a
//                path outside the tree, a file git ignores (generated: it depends on the machine), a file the test writes itself, and a read the test guards
//                (in a `try`, or on a branch that asks existsSync or chooses between two sources). A `require` in a `try` IS judged: its row says IsInTry = Y.
//   This reports. It repairs and deletes nothing, and the dictionary stays a pure function of the tree.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { namesIn, declaresOf } = require('../../witness_kit/proves.js'), { workingFiles, trackedFiles } = require('./tracked_files.js');
let _espree = null; const espree = () => _espree || (_espree = require(require('../../witness_kit/paths.js').nodeModule('espree')));
const JS = /\.(?:js|mjs|cjs)$/, IN_TESTS = /(?:^|\/)tests\//;
const isWitnessFile = f => JS.test(f) && (/(?:^|\/)(?:tests?|witness)\//.test(f) || /^(?:probe|poc)_|witness/.test(path.basename(f)));
const filesOf = root => workingFiles(root) || trackedFiles(root);
const read = (root, f) => { try { return fs.readFileSync(path.join(root, f), 'utf8'); } catch (e) { return ''; } };
const lineAt = (text, at) => text.slice(0, at).split('\n').length;

function parse(src) {
  const text = src.replace(/^#!/, '//'), opt = { ecmaVersion: 'latest', range: true, loc: true, comment: true };
  for (const o of [{ sourceType: 'script', ecmaFeatures: { globalReturn: true } }, { sourceType: 'module' }]) try { return espree().parse(text, Object.assign({}, opt, o)); } catch (e) { /* the next kind */ }
  return null;
}
/** Every node with the nodes it stands in, by the parser's own table of child keys. */
function walk(node, visit, parents, keys) {
  parents = parents || []; keys = keys || espree().VisitorKeys; visit(node, parents); parents.push(node);
  for (const k of keys[node.type] || []) { const v = node[k]; if (Array.isArray(v)) { for (const c of v) if (c) walk(c, visit, parents, keys); } else if (v) walk(v, visit, parents, keys); }
  parents.pop();
}
/** The names a file's own strings hold: what it prints. */
function printed(src) {
  const ast = parse(src), out = new Set(); if (!ast) return out;
  walk(ast, n => { const t = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.cooked || '' : ''; if (t.includes('W-')) namesIn(t).forEach(x => out.add(x.name)); });
  return out;
}

/** @param {string} root @param {string[]} files the app files (the dictionary's modules) -> { names:[{name, file, line, witness}], nameStats } */
function witnessNames(root, files) {
  const cites = []; let unparsed = 0;
  for (const f of files) {
    const src = read(root, f); if (!src.includes('W-')) continue;
    const ast = parse(src); if (!ast) { unparsed++; continue; }
    const first = ast.body.length ? ast.body[0].range[0] : Infinity, seen = new Set();
    for (const c of ast.comments) if (c.range[1] <= first) for (const x of namesIn(c.value)) { const line = c.loc.start.line + lineAt(c.value, x.at) - 1, k = x.name + '|' + line; if (!seen.has(k)) { seen.add(k); cites.push({ name: x.name, file: f, line }); } }
  }
  const wanted = new Set(cites.map(c => c.name)), by = new Map(), maybe = [];
  const add = (n, f) => { if (wanted.has(n)) (by.get(n) || by.set(n, []).get(n)).push(f); };
  for (const f of wanted.size ? filesOf(root).filter(isWitnessFile) : []) { const src = read(root, f); if (!src.includes('W-')) continue; const d = declaresOf(src); d.leading.forEach(n => add(n, f)); const m = d.mentioned.filter(n => wanted.has(n)); if (m.length) maybe.push({ f, src, m }); }
  for (const x of maybe) { const p = printed(x.src); x.m.filter(n => p.has(n)).forEach(n => add(n, x.f)); }
  // several files may declare one name (a page run beside the node run, a probe): a file named witness first, then the shortest name
  const rank = f => (/witness/.test(path.basename(f)) ? 0 : 1000) + path.basename(f).length;
  const best = n => (by.get(n) || []).slice().sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1))[0] || '';
  const names = cites.map(c => Object.assign(c, { witness: best(c.name) })), all = [...wanted];
  return { names, nameStats: { citations: names.length, names: all.length, resolved: all.filter(n => by.has(n)).length, unresolved: all.filter(n => !by.has(n)).length, files: new Set(names.map(x => x.file)).size, unparsed } };
}

/** The paths of one test the text fixes: [{kind:'REQUIRE'|'READ'|'WRITE', line, value (absolute, or a bare package name; null = computed), inTry, guarded}] */
function pathsOf(root, file, ast) {
  const dir = path.join(root, path.dirname(file)), decl = new Map(), many = new Set(), fns = new Map(), calls = new Map(), sites = [];
  const bind = (n, v) => { if (decl.has(n)) many.add(n); decl.set(n, v); };
  walk(ast, (n, ps) => {
    if (n.type === 'VariableDeclarator') {
      if (n.id.type === 'Identifier') { bind(n.id.name, n.init); if (n.init && /Function/.test(n.init.type)) fns.set(n.init, n.id.name); }
      else if (n.id.type === 'ObjectPattern') for (const p of n.id.properties) if (p.type === 'Property' && p.value.type === 'Identifier' && n.init) bind(p.value.name, { type: 'MemberExpression', object: n.init, property: p.key, computed: false });
    } else if (n.type === 'FunctionDeclaration' && n.id) { bind(n.id.name, n); fns.set(n, n.id.name); }
    else if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') many.add(n.left.name);
    if (n.type === 'CallExpression' || n.type === 'ImportExpression' || n.type === 'ImportDeclaration') { const at = { n, ps: ps.slice() }; sites.push(at); if (n.callee && n.callee.type === 'Identifier') (calls.get(n.callee.name) || calls.set(n.callee.name, []).get(n.callee.name)).push(at); }
  });
  const init = n => many.has(n) ? null : decl.get(n) || null;
  const prop = n => n && n.type === 'MemberExpression' && !n.computed ? n.property.name : null;
  const requires = (n, want) => { if (n && n.type === 'Identifier') n = init(n.name); return !!n && n.type === 'CallExpression' && n.callee.name === 'require' && want(ev(n.arguments[0], [], null, 0)); };
  const isPath = n => requires(prop(n) === 'posix' ? n.object : n, v => v === 'path' || v === 'node:path'), isKit = n => requires(n, v => !!v && /witness_kit\/paths(?:\.js)?$/.test(v));
  /** The value of an expression when the text fixes it, else null. `args` = the parameters of the helper the expression stands in, for one of its calls. */
  function ev(n, ps, args, depth) {
    if (!n || depth > 12) return null; const go = x => ev(x, ps, args, depth + 1), list = xs => { const r = xs.map(go); return r.some(x => x == null) ? null : r; };
    if (n.type === 'Literal') return typeof n.value === 'string' ? n.value : null;
    if (n.type === 'TemplateLiteral') { const r = list(n.expressions); return r && n.quasis.map((q, i) => q.value.cooked + (r[i] || '')).join(''); }
    if (n.type === 'BinaryExpression' && n.operator === '+') { const r = list([n.left, n.right]); return r && r.join(''); }
    if (n.type === 'LogicalExpression' && n.operator !== '&&') { const l = n.left; return prop(l) && prop(l.object) === 'env' ? go(n.right) : go(l); }
    if (n.type === 'Identifier') {
      if (n.name === '__dirname') return dir; if (n.name === '__filename') return path.join(root, file);
      for (let i = ps.length - 1; i >= 0; i--) if (/Function/.test(ps[i].type) && ps[i].params.some(p => p.type === 'Identifier' && p.name === n.name)) return args && args.fn === ps[i] ? args.values.get(n.name) || null : null;
      const v = init(n.name); return v ? ev(v, [], null, depth + 1) : null;
    }
    if (n.type === 'CallExpression') { const c = n.callee, m = prop(c);
      if ((m === 'join' || m === 'resolve') && isPath(c.object)) { const r = list(n.arguments); return r && r.length && (m === 'join' || r.some(x => path.isAbsolute(x))) ? path[m](...r) : null; }
      if (m === 'dirname' && isPath(c.object)) { const r = go(n.arguments[0]); return r && path.dirname(r); }
      const k = c.type === 'Identifier' ? init(c.name) : c; if (prop(k) === 'ootb' && isKit(k.object)) { const r = list(n.arguments); return r && path.join(root, ...r); } }
    return null;
  }
  const asks = n => { let hit = false; if (n) walk(n, x => { if (x.type === 'CallExpression' && /^(?:existsSync|statSync|accessSync)$/.test(prop(x.callee) || x.callee.name || '')) hit = true; }); return hit; };
  const guardOf = (ps, n) => ps.some((p, i) => { const c = ps[i + 1] || n; return (p.type === 'ConditionalExpression' && c !== p.test) || (p.type === 'LogicalExpression' && c === p.right) || (p.type === 'IfStatement' && c !== p.test && asks(p.test)); });
  const out = [], tryOf = ps => ps.some((p, i) => p.type === 'TryStatement' && p.handler && ps[i + 1] === p.block);
  for (const { n, ps } of sites) {
    let kind = '', arg = null;
    if (n.type !== 'CallExpression') { kind = 'REQUIRE'; arg = n.source; }
    else if (n.callee.name === 'require') { kind = 'REQUIRE'; arg = n.arguments[0]; }
    else { const c = n.callee.type === 'Identifier' ? init(n.callee.name) : n.callee; if (/^(?:readFileSync|readSource)$/.test(prop(c) || '')) { kind = 'READ'; arg = n.arguments[0]; }
      else { const w = /^(?:writeFileSync|copyFileSync|renameSync|symlinkSync|createWriteStream)$/.exec(prop(c) || ''); if (w) { kind = 'WRITE'; arg = n.arguments[/^(?:copy|rename|symlink)/.test(w[0]) ? 1 : 0]; } } }
    if (!kind) continue;
    const push = (v, line, inTry, guarded) => out.push({ kind, line, inTry, guarded, value: v == null ? null : kind === 'REQUIRE' && /^\.\.?(?:\/|$)/.test(v) ? path.join(dir, v) : v });
    const v = ev(arg, ps, null, 0); if (v != null) { push(v, n.loc.start.line, tryOf(ps), guardOf(ps, n)); continue; }
    // a helper `read(name)`: one path per call of it, at the call's line
    const fn = ps.filter(p => /Function/.test(p.type)).pop(), name = fn && fns.get(fn), at = name && !many.has(name) ? calls.get(name) || [] : []; let hit = 0;
    for (const s of at) { const values = new Map(fn.params.map((p, i) => [p.name, s.n.arguments[i] ? ev(s.n.arguments[i], s.ps, null, 0) : null])), w = ev(arg, ps, { fn, values }, 0); if (w != null) { hit++; push(w, s.n.loc.start.line, tryOf(ps) || tryOf(s.ps), guardOf(ps, n) || guardOf(s.ps, s.n)); } }
    if (!hit || hit < at.length) push(null, n.loc.start.line, false, false);
  }
  return out;
}
/** -> { needs:[{test, line, kind, needs, inTry}], needStats } */
function testNeeds(root) {
  const files = filesOf(root), have = new Set(files), dirs = new Set(); for (const f of files) for (let d = path.posix.dirname(f); d !== '.' && !dirs.has(d); d = path.posix.dirname(d)) dirs.add(d);
  const tests = files.filter(f => IN_TESTS.test(f) && JS.test(f)), st = { tests: tests.length, judged: 0, paths: 0, not_judged: 0, computed: 0, packages: 0, outside: 0, generated: 0, guarded: 0, unparsed: [] }, miss = [];
  const there = (rel, kind) => have.has(rel) || (kind === 'REQUIRE' ? ['.js', '.json', '.node', '/index.js', '/index.json', '/package.json'].some(x => have.has(rel + x)) : dirs.has(rel));
  for (const t of tests) {
    const ast = parse(read(root, t)); if (!ast) { st.unparsed.push(t); continue; } let any = false;
    const ps = pathsOf(root, t, ast), made = new Set(ps.filter(p => p.kind === 'WRITE' && p.value).map(p => p.value));
    for (const p of ps) {
      if (p.kind === 'WRITE') continue;
      if (p.value == null) { st.computed++; continue; }
      if (!path.isAbsolute(p.value)) { if (p.kind === 'REQUIRE') st.packages++; else st.computed++; continue; }   // a read by a bare path depends on the folder it is run from
      const rel = path.relative(root, p.value).split(path.sep).join('/');
      if (rel.startsWith('..')) { st.outside++; continue; } if (/(?:^|\/)node_modules(?:\/|$)/.test(rel)) { st.packages++; continue; }
      const ok = there(rel, p.kind); if (!ok && made.has(p.value)) { st.generated++; continue; } if (!ok && p.kind === 'READ' && (p.inTry || p.guarded)) { st.guarded++; continue; }
      any = true; st.paths++; if (!ok) miss.push({ test: t, line: p.line, kind: p.kind, needs: rel, inTry: p.inTry ? 'Y' : 'N' });
    }
    if (any) st.judged++;
  }
  const ignored = new Set(); if (miss.length) { const r = cp.spawnSync('git', ['-C', root, 'check-ignore', '--stdin'], { input: [...new Set(miss.map(m => m.needs))].join('\n') + '\n', encoding: 'utf8' }); if (r.status === 0) r.stdout.split('\n').filter(Boolean).forEach(f => ignored.add(f)); }
  const seen = new Set(), needs = miss.filter(m => { if (ignored.has(m.needs)) { st.generated++; st.paths--; return false; } const k = [m.test, m.kind, m.needs, m.inTry].join('|'); return seen.has(k) ? false : seen.add(k); });
  st.not_judged = st.computed + st.outside + st.generated + st.guarded; st.cannot_start = new Set(needs.filter(m => m.inTry === 'N').map(m => m.test)).size;
  return { needs, needStats: st };
}
/** Both readings, as the Code Dictionary takes them. @param {string[]} files the app files */
function unproven(root, files) { const t0 = Date.now(), n = witnessNames(root, files), t = testNeeds(root); return Object.assign(n, t, { ms: Date.now() - t0 }); }
/** The rows of CF_WitnessName and CF_TestNeed; the ids of a module and of a witness come from the dictionary's own maps. */
function rowsOf(u, modId, witId) {
  const x = u || { names: [], needs: [] };
  return { CF_WitnessName: x.names.map((r, i) => ({ CF_WitnessName_ID: i + 1, CF_Module_ID: modId.get(r.file) || null, CF_Witness_ID: witId.get(r.witness) || null, Name: r.name, CitedIn: r.file, CitedLine: r.line, ResolvesTo: r.witness })),
    CF_TestNeed: x.needs.map((r, i) => ({ CF_TestNeed_ID: i + 1, Name: path.basename(r.test) + ' ' + r.kind + ' ' + r.needs, TestFile: r.test, Line: r.line, Kind: r.kind, Needs: r.needs, IsInTry: r.inTry })) };
}
const COLS = { CF_WitnessName: ['CF_WitnessName_ID', 'CF_Module_ID', 'CF_Witness_ID', 'Name', 'CitedIn', 'CitedLine', 'ResolvesTo'], CF_TestNeed: ['CF_TestNeed_ID', 'Name', 'TestFile', 'Line', 'Kind', 'Needs', 'IsInTry'] };
/** The one log line (the two ratchets read it). */
function unprovenLine(app, u) {
  const n = u.nameStats, t = u.needStats;
  return `§CODE_DICT_UNPROVEN app=${app} citations=${n.citations} names=${n.names} names_resolved=${n.resolved} names_unresolved=${n.unresolved} tests=${t.tests} tests_judged=${t.judged} tests_cannot_start=${t.cannot_start} paths_judged=${t.paths} paths_missing=${u.needs.length}` +
    ` not_judged=${t.not_judged} (computed=${t.computed} outside_the_tree=${t.outside} generated=${t.generated} guarded=${t.guarded}) packages=${t.packages} unparsed=${t.unparsed.length} ms=${u.ms}` + t.unparsed.map(f => `\n§CODE_DICT_UNPROVEN_NOT_JUDGED ${f} does not parse`).join('');
}
module.exports = { witnessNames, testNeeds, isWitnessFile, unproven, rowsOf, unprovenLine, COLS };
