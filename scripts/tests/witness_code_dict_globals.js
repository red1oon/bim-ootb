#!/usr/bin/env node
// WITNESS W-CODE-DICT-GLOBALS — a module global's local name is tied by its DECLARATION (scripts/lib/global_binding.js, JASAD R2).
// Spec: bim-compiler prompts/JASAD_ROADMAP.md R2 and letter Q finding F2. Issue: bim-ootb #4318.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_GLOBALS … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the dictionary ties `local.member` to a module global when the local's initialiser only MENTIONS the global, by name for
//   the whole file, so a call's result, a member or a parameter reads as the global and `code-facts complete` offers members that do not exist".
// PROVES: scripts/lib/global_binding.js, scripts/gen_code_dict.js R2, devtools/code-facts/complete.js
// POPULATION: every CF_GlobalUse row of THIS tree (N from the code).
// Independent side: THE PROBE of the review of 2026-12-23 (bim-compiler scripts/code_arch/global_alias_probe.js): the declarator's AST shape, by its own walk, no
//   eslint-scope, no line shared with the generator. Four things were changed when it moved in:
//   (1) its false alarm: a require guarded inside a function called on the spot, `(() => { try { return require('./x') } catch (e) { return null } })()`, is the
//       file's object (it called the 24 DictSave uses of modeller/dxf2bim/ifc_extract_core.js wrong); (2) a name is looked up in the innermost scope that holds
//       the use, so a name bound in an enclosing function is judged too (it was "not judged"); (3) a require whose path is
//       built at run time holds nothing it can name; (4) it also walks the other way: a use whose declaration does hold
//       a published global and that has NO row is `missed` (a generator that ties nothing must not pass).
// RED CONTROLS: the OLD rule (a regex over 400 characters of the initialiser, by name for the file; kept here word for word) judged by the same probe has more
//   than a thousand wrong rows on this tree and offers `loadStack` after `DictSave.`; the planted forms that are refused are tied by it; the kit's row sabotage.
//   --gen <another tree>/scripts/gen_code_dict.js judges that generator instead: the one before R2 FAILS.
// No browser, no building DB needed.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const gen = require(arg('--gen') ? path.resolve(arg('--gen')) : '../gen_code_dict.js'), espree = require(paths.nodeModule('espree'));
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const done = l => { say(l); if (arg('--log')) fs.writeFileSync(arg('--log'), lines.join('\n') + '\n'); process.exit(/verdict=PASS/.test(l) ? 0 : 1); };

// ── the probe ─────────────────────────────────────────────────────────────────────────────────────────────────────
const ROOTS = { global: 1, window: 1, root: 1, self: 1, globalThis: 1, g: 1, GL: 1, ROOT: 1, G: 1, W: 1 };   // the names this code base gives the root object
const nullish = n => (n.type === 'Literal' && (n.value === null || n.value === false)) || (n.type === 'Identifier' && n.name === 'undefined') || (n.type === 'ObjectExpression' && !n.properties.length);
const isFn = n => /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const kids = n => Object.keys(n).filter(k => k !== 'loc' && k !== 'range').flatMap(k => (Array.isArray(n[k]) ? n[k] : [n[k]])).filter(c => c && typeof c.type === 'string');
function returns(fn) { if (fn.body.type !== 'BlockStatement') return [fn.body]; const out = [], st = [fn.body]; while (st.length) { const n = st.pop(); if (n.type === 'ReturnStatement' && n.argument) out.push(n.argument); if (!isFn(n)) st.push(...kids(n)); } return out; }
function itself(n, G) {            // G: the global's name the row claims
  if (!n) return false;
  if (n.type === 'Identifier') return n.name === G;
  if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && ROOTS[n.object.name]) return n.property.name === G;
  if (n.type === 'CallExpression' && isFn(n.callee) && !n.arguments.length && !n.callee.params.length) { const r = returns(n.callee); return r.some(x => itself(x, G)) && r.every(x => itself(x, G) || nullish(x)); }   // (1)
  if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require') { const a = n.arguments[0]; return !!a && ((a.type === 'Literal' && /^\./.test(a.value)) || (a.type === 'BinaryExpression' && a.left.name === '__dirname' && a.right.type === 'Literal')); }      // a path written at the call; which file: the planted tree's job, not judged here
  if (n.type === 'LogicalExpression' && n.operator === '&&') return itself(n.right, G);
  if (n.type === 'LogicalExpression') return (itself(n.left, G) || nullish(n.left)) && (itself(n.right, G) || nullish(n.right)) && (itself(n.left, G) || itself(n.right, G));
  if (n.type === 'ConditionalExpression') return (itself(n.consequent, G) || nullish(n.consequent)) && (itself(n.alternate, G) || nullish(n.alternate)) && (itself(n.consequent, G) || itself(n.alternate, G));
  return false;
}
const patNames = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(q => patNames(q.value || q.argument)) : p.type === 'ArrayPattern' ? p.elements.flatMap(patNames) : p.type === 'AssignmentPattern' ? patNames(p.left) : p.type === 'RestElement' ? patNames(p.argument) : [];
/** One file: every declaration with the range it is visible in, every `name.member` site, every name the file gives the root object or its exports. */
function readFile(src) {
  let ast; for (const t of ['script', 'module']) { try { ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: t, loc: true, range: true }); break; } catch (e) { ast = null; } }
  const out = { decls: new Map(), sites: [], sets: [], writes: new Map(), src }; if (!ast) return out;
  const add = (name, scope, line, init, how) => { if (!out.decls.has(name)) out.decls.set(name, []); out.decls.get(name).push({ a: scope.range[0], b: scope.range[1], line, init, how }); };
  const whole = { range: [0, src.length + 1] };
  (function walk(n, fn, block, list) {
    const line = n.loc.start.line;
    if (n.type === 'FunctionDeclaration' && n.id) add(n.id.name, block, line, null, 'a function');
    if (n.type === 'ClassDeclaration' && n.id) add(n.id.name, block, line, null, 'a class');
    if (isFn(n)) { if (n.type === 'FunctionExpression' && n.id) add(n.id.name, n, line, null, 'a function'); fn = block = n; n.params.flatMap(patNames).forEach(x => add(x, n, line, null, 'a parameter of the function')); }
    else if (/^(?:BlockStatement|ForStatement|ForInStatement|ForOfStatement|SwitchStatement|StaticBlock)$/.test(n.type)) block = n;
    if (n.type === 'CatchClause') patNames(n.param).forEach(x => add(x, n, line, null, 'a catch'));
    if (n.type === 'ImportDeclaration') n.specifiers.forEach(s => add(s.local.name, whole, line, null, 'an import'));
    if (n.type === 'VariableDeclaration') list = n.kind;
    if (n.type === 'VariableDeclarator') { const scope = list === 'var' ? fn : block; if (n.id.type === 'Identifier') add(n.id.name, scope, line, n.init, 'a variable'); else patNames(n.id).forEach(x => add(x, scope, line, null, 'a part of an object')); }
    if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') { if (!out.writes.has(n.left.name)) out.writes.set(n.left.name, []); out.writes.get(n.left.name).push(n); }
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'Identifier' && !n.left.computed) out.sets.push({ root: n.left.object.name, name: n.left.property.name, right: n.right });
    if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier') out.sites.push({ o: n.object.name, m: n.property.name, pos: n.range[0], line });
    for (const c of kids(n)) walk(c, fn, block, list);
  })(ast, whole, whole, null);
  return out;
}
/** The declarations that bind `name` at `pos`: those of the innermost scope that holds it. */
function bound(f, name, pos) { const all = (f.decls.get(name) || []).filter(d => d.a <= pos && pos < d.b), min = Math.min(...all.map(d => d.b - d.a)); return all.filter(d => d.b - d.a === min); }
/** A row { file, pos, global, via, member } -> { ok, why } */
function judge(f, r) {
  const d = bound(f, r.via || r.global, r.pos), text = x => x.how !== 'a variable' ? '(' + x.how + ')' : x.init ? f.src.slice(x.init.range[0], Math.min(x.init.range[1], x.init.range[0] + 80)).replace(/\s+/g, ' ') : '(no value)';
  if (!r.via) return d.length && f.src.startsWith(r.global, r.pos) ? { ok: false, line: d[0].line, why: 'a direct use, but the name is ' + d[0].how + ' here' } : { ok: true };
  if (!d.length) return { ok: null };                                             // bound nowhere the probe reads: not judged
  const bad = d.find(x => x.how !== 'a variable' || !itself(x.init, r.global)); return bad ? { ok: false, line: bad.line, why: text(bad), how: bad.how } : { ok: true };
}

// ── the rule before R2, word for word (scanFile's `aliases`, `locals`, `rootPubs`; build's resolution), for `untied_now` and the red control ─────────
function oldRows(files) {                                                         // files: Map file -> text
  const BIG = /^[A-Z][A-Za-z0-9_$]{2,}$/, RT = { root: 1, window: 1, g: 1, self: 1, global: 1, globalThis: 1 }, scans = [], pubOf = new Map(), publishers = new Map();
  for (const [file, src] of files) { let ast; try { ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'script', range: true, loc: true }); } catch (e1) { try { ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true }); } catch (e2) { continue; } }
    const pubs = new Set(), rootPubs = new Set(), aliases = {}, locals = new Set(), members = []; let hasExports = false;
    (function walk(node) {
      if (isFn(node)) { node.params.forEach(p => { if (p.type === 'Identifier') locals.add(p.name); }); if (node.id) locals.add(node.id.name); }
      if (node.type === 'AssignmentExpression' && node.left.type === 'MemberExpression' && !node.left.computed && node.left.object.type === 'Identifier') { const o = node.left.object.name, pn = node.left.property.name;
        if (o === 'module' && pn === 'exports') { hasExports = true; if (node.right.type === 'Identifier' && BIG.test(node.right.name)) pubs.add(node.right.name); } else if (RT[o] && BIG.test(pn || '')) rootPubs.add(pn); }
      if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier') { const init = node.init ? src.slice(node.init.range[0], Math.min(node.init.range[1], node.init.range[0] + 400)) : '', g = /\b(?:global|window|root|self|globalThis|g)\.([A-Z][A-Za-z0-9_$]{2,})\b/.exec(init), rq = /\brequire\(\s*['"](\.[^'"]+)['"]\s*\)/.exec(init);
        if (g || rq) aliases[node.id.name] = { name: g ? g[1] : null, req: rq ? rq[1] : null }; else locals.add(node.id.name); }
      if (node.type === 'MemberExpression' && !node.computed && node.object.type === 'Identifier' && node.property.type === 'Identifier' && (BIG.test(node.object.name) || aliases[node.object.name])) members.push({ o: node.object.name, m: node.property.name, pos: node.range[0], line: node.loc.start.line });
      if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier' && node.object.type === 'MemberExpression' && !node.object.computed && node.object.object.type === 'Identifier' && RT[node.object.object.name] && node.object.property.type === 'Identifier' && BIG.test(node.object.property.name)) members.push({ o: node.object.property.name, m: node.property.name, pos: node.range[0], line: node.loc.start.line, viaRoot: true });
      for (const c of kids(node)) walk(c);
    })(ast);
    const top = new Set(ast.body.flatMap(st => st.type === 'FunctionDeclaration' && st.id ? [st.id.name] : st.type === 'VariableDeclaration' ? st.declarations.filter(d => d.id.type === 'Identifier').map(d => d.id.name) : []));
    pubOf.set(file, [...pubs].filter(n => top.has(n)).concat(hasExports ? [...rootPubs].filter(n => !(pubs.has(n) && top.has(n))) : [])); scans.push({ file, aliases, locals, members }); }
  const apps = ['viewer', 'modeller', 'erp', 'common'], rows = [];
  for (const app of apps) { publishers.clear(); for (const [f, ns] of pubOf) if (f.startsWith(app + '/') || f.startsWith('common/')) ns.forEach(n => publishers.set(n, 1));
    for (const s of scans.filter(x => x.file.startsWith(app + '/'))) { const mine = new Set(pubOf.get(s.file));
      for (const u of s.members) { const al = s.aliases[u.o]; let target = null;
        if (al) { target = al.name && publishers.has(al.name) ? al.name : null; if (!target && al.req) { const rel = path.posix.normalize(path.posix.join(path.posix.dirname(s.file), al.req)), hit = [rel, rel + '.js', rel + '.mjs'].find(x => (x.startsWith(app + '/') || x.startsWith('common/')) && (pubOf.get(x) || []).length); if (hit) target = pubOf.get(hit)[0]; } }
        else if (publishers.has(u.o) && (u.viaRoot || !s.locals.has(u.o))) target = u.o;
        if (target && !mine.has(target)) rows.push({ file: s.file, pos: u.pos, line: u.line, global: target, via: al ? u.o : '', member: u.m }); } } }
  return rows;
}

// ── the planted tree: the member's name says what must happen (t… = a row, f… = no row) ─────────────────────────────────────────────────────────────
const PLANT = {
  'viewer/zz_pub.js': "(function (ROOT) {\n  var API = { go: function () {}, part: { deep: 1 } };\n  ROOT.ZzPub = API;\n  if (typeof module !== 'undefined' && module.exports) module.exports = API;\n})(typeof window !== 'undefined' ? window : globalThis);\n",
  'viewer/zz_other.js': "window.ZzPub = window.ZzPub || {};\nmodule.exports = { helper: function () {} };\n",
  'viewer/zz_install.js': "global.ZzPub = require('./zz_pub.js');\nconst own = { loadStackZz: function () {} };\nmodule.exports = own;\n",
  'viewer/zz_true.js': [
    'function a() { const x = ZzPub; x.tName(); }', 'function b() { var x = window.ZzPub; x.tRoot(); }', "function c() { const x = require('./zz_pub.js'); x.tRequire(); }",
    "function d() { const x = typeof window !== 'undefined' && window.ZzPub; x.tAnd(); }", "function e() { const x = globalThis.ZzPub || require('./zz_pub'); x.tOr(); }", "function f() { const x = typeof ZzPub !== 'undefined' ? ZzPub : null; x.tTernary(); }",
    'function g1() { const x = window.ZzPub || {}; x.tEmpty(); }', "function h() { const x = globalThis.ZzPub || (typeof require === 'function' ? (() => { try { return require('./zz_pub.js'); } catch (e) { return null; } })() : null); x.tGuardedCall(); }",
    "function i(k) { var x = globalThis.ZzPub || require('./zz_pub.js'); if (k) { var x = require('./zz_pub.js'); } x.tTwice(); }", 'function j() { const x = window.ZzPub; return function () { return [1].map(() => x.tEnclosing()); }; }',
    'function k() { ZzPub.tDirect(); window.ZzPub.tViaRoot(); }', "function l() { const ZzPub = require('./zz_pub.js'); ZzPub.tOwnName(); }", "function m() { const x = require(__dirname + '/zz_pub.js'); x.tDirname(); }"].join('\n') + '\n',
  'viewer/zz_true2.js': "(function () {\n  var window = (typeof globalThis !== 'undefined' && globalThis.window) ? globalThis.window : {};\n  var G = function () { return typeof window !== 'undefined' ? window : globalThis; };\n  function a() { var x = window.ZzPub; x.tOwnWindow(); }\n  function b() { var top = G(), x = top.ZzPub; x.tRootByCall(); }\n  function c() { var G0 = typeof globalThis !== 'undefined' ? globalThis : this, x = G0.ZzPub; x.tOrThis(); }\n})();\n",
  'viewer/zz_false.js': [
    'function a() { const x = window.ZzPub.go(1); x.fResult(); }', 'function b() { const x = window.ZzPub && window.ZzPub.part; x.fMember(); }', 'function c(x) { x.fParameter(); }', 'function d() { const x = new window.ZzPub.Part(); x.fNew(); }',
    'function e() { const x = { a: window.ZzPub }; x.fHolder(); }', 'function f() { let x; x = window.ZzPub; x.fFilledLater(); }', 'function g1() { let x = window.ZzPub; x = other(); x.fGivenAnother(); }', 'function h() { const { x } = window.ZzPub; x.fPart(); }',
    "function i() { const x = pick(require('./zz_pub.js')); x.fArgument(); }", 'function j() { const x = window.ZzPub; { const x = other(); x.fInner(); } }', 'function k(ZzPub) { ZzPub.fShadow(); }', "function l() { const x = require('./zz_install.js'); x.fInstaller(); }",
    'function m() { const g = new Group(), x = g.ZzPub; x.fNotTheRoot(); }', "function n() { const x = (function (k) { return window.ZzPub; })(1); x.fCallWithArgument(); }", 'function o() { const self = this, x = self.ZzPub; x.fThisOfAFunction(); }', "function p() { const x = require('./zz_other.js'); x.fOtherExports(); }"].join('\n') + '\n',
};

(async () => {
  // the planted tree first: which forms are tied
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfglobals-')); fs.mkdirSync(path.join(tmp, 'viewer')); for (const f of Object.keys(PLANT)) fs.writeFileSync(path.join(tmp, f), PLANT[f]);
  const pl = await gen.build({ root: tmp, app: 'viewer', refs: [] }), forms = Object.values(PLANT).join('\n').match(/\b[tf][A-Z]\w+(?=\(\))/g).filter((x, i, a) => a.indexOf(x) === i), want = forms.filter(x => x[0] === 't');
  const tied = new Set(pl.globalUses.filter(u => u.global === 'ZzPub').map(u => u.member)), formsOk = forms.filter(x => tied.has(x) === (x[0] === 't'));
  const plantOk = want.length === 17 && forms.length === 33 && formsOk.length === forms.length, pubs = (pl.globals.find(g => g.name === 'ZzPub') || { files: [] }).files, pubOk = pubs.join() === 'viewer/zz_other.js,viewer/zz_pub.js';
  say(`  ${plantOk ? 'PASS' : 'FAIL'} planted: ${formsOk.length}/${forms.length} forms (${want.length} hold the global, ${forms.length - want.length} do not)${plantOk ? '' : ' · wrong: ' + forms.filter(x => !formsOk.includes(x)).join(', ')}`);
  say(`  ${pubOk ? 'PASS' : 'FAIL'} planted: ZzPub is published by ${pubs.join(', ') || 'nobody'} (the file that installs it with \`global.ZzPub = require(…)\` is not one)`);
  const plOld = oldRows(new Map(Object.entries(PLANT))), oldTied = new Set(plOld.map(u => u.member)), redPlant = forms.filter(x => x[0] === 'f' && oldTied.has(x));
  { const f = readFile(PLANT['viewer/zz_true.js']), at = m => f.sites.find(s => s.m === m), j = m => judge(f, { via: 'x', global: 'ZzPub', pos: at(m).pos }).ok; say(`  ${j('tGuardedCall') && j('tTwice') && j('tEnclosing') ? 'PASS' : 'FAIL'} the probe reads its former false alarms right (guarded call ${j('tGuardedCall')}, declared twice ${j('tTwice')}, enclosing function ${j('tEnclosing')})`); }
  fs.rmSync(tmp, { recursive: true, force: true });

  // the tree
  const res = await gen.buildAll({ root: ROOT, apps: gen.APPS }), rows = res.globalUses; say(gen.stateLine(res)); say(gen.callsLine(res));
  const via = rows.filter(r => r.via); if (!rows.length || !via.length) done(`§CODE_DICT_GLOBALS rows=${rows.length} via_local=${via.length} verdict=INCONCLUSIVE (no use through a local name: nothing was judged)`);
  const texts = new Map(res.modules.map(m => [m.file, fs.readFileSync(path.join(ROOT, m.file), 'utf8')])), read = new Map([...texts].map(([f, s]) => [f, readFile(s)]));
  const count = list => { const o = { right: 0, wrong: 0, param: 0, direct: 0, unsure: [], bad: new Map() };
    for (const r of list) { const j = judge(read.get(r.file), r); if (j.ok === null) { o.unsure.push(r); continue; } if (j.ok) { if (r.via) o.right++; continue; }
      if (r.via) { o.wrong++; if (/parameter/.test(j.how || '')) o.param++; } else o.direct++; const k = `${r.global} via ${r.via || '(its own name)'} in ${r.file}`, b = o.bad.get(k) || { n: 0, m: new Set(), j }; b.n++; b.m.add(r.member); o.bad.set(k, b); }
    return o; };
  const groups = (m, n) => [...m.entries()].sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1)).slice(0, n).forEach(([k, b]) => say(`    ${b.n} ${k} :: line ${b.j.line} :: ${b.j.why} :: ${[...b.m].slice(0, 4).join(',')}`));
  const now = count(rows); if (now.bad.size) { say(`  wrong groups=${now.bad.size}`); groups(now.bad, 14); } for (const r of now.unsure.slice(0, 20)) say(`  not judged ${r.file}:${r.line} ${r.global}.${r.member} via ${r.via}`);

  // the other way: a use whose declaration holds a published global itself, and no row
  const have = new Set(rows.map(r => r.file + '|' + r.pos)), names = new Set(res.globals.map(g => g.name)), missed = [];
  const pubsOf = new Map(); for (const g of res.globals) for (const f of g.files) { if (!pubsOf.has(f)) pubsOf.set(f, new Set()); pubsOf.get(f).add(g.name); }
  const seenBy = (file, n) => (res.globals.find(g => g.name === n).files).some(f => f.startsWith('common/') || f.split('/')[0] === file.split('/')[0]);   // an app knows its own publishers and common's
  for (const [file, f] of read) for (const s of f.sites) { if (have.has(file + '|' + s.pos)) continue; const d = bound(f, s.o, s.pos); if (!d.length || d.some(x => x.how !== 'a variable' || !x.init)) continue;
    const G = [...new Set(d[0].init && f.src.slice(...d[0].init.range).match(/\b[A-Z][A-Za-z0-9_$]{2,}\b/g) || [])].find(n => names.has(n) && seenBy(file, n) && !(pubsOf.get(file) || new Set()).has(n) && d.every(x => itself(x.init, n)));
    if (G && !(f.writes.get(s.o) || []).some(w => !itself(w.right, G) && !nullish(w.right))) missed.push({ file, line: s.line, via: s.o, member: s.m, global: G }); }
  for (const m of missed.slice(0, 60)) say(`  missed ${m.file}:${m.line} ${m.via}.${m.member} (${m.global})`);

  // publishers that only install another file's object, read by the probe's own walk
  const install = res.globals.flatMap(g => g.files.map(file => ({ g: g.name, file }))).filter(({ g, file }) => { const f = read.get(file) || readFile(fs.readFileSync(path.join(ROOT, file), 'utf8')), s = f.sets.filter(x => x.name === g && ROOTS[x.root]); return s.length > 0 && s.every(x => x.right.type === 'CallExpression' && x.right.callee.name === 'require'); });
  install.slice(0, 8).forEach(x => say(`  installs, does not publish: ${x.g} in ${x.file}`));

  // what was tied before and is not now; and the old rule under the same probe
  const old = oldRows(texts), wasBad = count(old), gone = old.filter(r => !have.has(r.file + '|' + r.pos)), goneBy = new Map();
  for (const r of gone) { const k = `${r.global} via ${r.via || '(its own name)'} in ${r.file}`, j = judge(read.get(r.file), r), b = goneBy.get(k) || { n: 0, m: new Set(), j: j.ok ? { line: r.line, why: 'the probe finds the tie right' } : j }; b.n++; b.m.add(r.member); goneBy.set(k, b); }
  const goneRight = gone.filter(r => judge(read.get(r.file), r).ok === true); say(`  untied now: ${gone.length} uses in ${goneBy.size} groups; ${goneRight.length} of them are right by the declaration's shape (which file a require names is not judged by shape: read their list below); the ten largest:`); groups(goneBy, 10);
  for (const r of goneRight.slice(0, 60)) say(`    right by shape, untied: ${r.file}:${r.line} ${r.via || r.global}.${r.member} (${r.global})`);

  // the completion after `DictSave.`: exactly the engine's verbs in use (hand list = the export of common/dict_save.js)
  const HAND = ['VERBS', 'NAME', 'sqlOf', 'insert', 'replace', 'remove', 'clear', 'update', 'insertIgnore', 'prepare'], inUse = new Set();
  for (const [f, s] of texts) if (f !== 'common/dict_save.js') for (const l of s.split('\n')) if (!/^\s*(?:\/\/|\*)/.test(l)) for (const m of l.replace(/\s\/\/.*$/, '').matchAll(/(?<![\w$.'"`])DictSave\.(\w+)/g)) inUse.add(m[1]);
  const db = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cfglobalsdb-')), 'code_facts.db'); await gen.writeDb(res, db);
  const SQL = await require(paths.nodeModule('sql.js'))(), Q = require('../../devtools/code-facts/query.js').on(new SQL.Database(fs.readFileSync(db))); fs.rmSync(path.dirname(db), { recursive: true, force: true });
  const text = 'function z(db) { DictSave.', offered = require('../../devtools/code-facts/complete.js').complete({ root: ROOT, file: 'viewer/helpers.js', text, offset: text.length, Q, stale: false }).rows.map(r => r.Label).sort();
  const complete = offered.length > 0 && offered.every(x => HAND.includes(x)) && offered.join() === [...inUse].sort().join();
  say(`  ${complete ? 'PASS' : 'FAIL'} complete after \`DictSave.\` offers ${offered.join(', ') || 'nothing'} (in use, by the text: ${[...inUse].sort().join(', ')})`);

  const w = Witness('CODE_DICT_GLOBALS').population(() => rows.map(r => ({ file: r.file, line: r.line, name: r.global + '.' + r.member, ok: judge(read.get(r.file), r).ok === true })))
    .schema({ type: 'object', required: ['file', 'line', 'name', 'ok'], properties: { file: { type: 'string', pattern: '^(viewer|modeller|erp|common)/' }, line: { type: 'integer', minimum: 1 }, name: { type: 'string', minLength: 3 }, ok: { type: 'boolean' } } })
    .invariant('every row: the name is bound to the global itself, or to nothing in the file', rs => rs.every(r => r.ok)).redControl(rs => { rs[0].ok = false; return rs; }).run(say);
  const oldMembers = new Set(old.filter(r => r.global === 'DictSave').map(r => r.member)), reds = [];
  const R = (ok, l) => { reds.push(!!ok); say(`  ${ok ? 'PASS' : 'FAIL'} red: ${l}`); };
  R(wasBad.wrong > 1000, `the old rule on this tree has ${wasBad.wrong} wrong rows of ${old.filter(r => r.via).length} through a local name (${wasBad.param} a parameter), in ${wasBad.bad.size} groups`);
  R(oldMembers.has('loadStack'), `the old rule gives DictSave the members ${[...oldMembers].sort().join(', ')}`);
  R(redPlant.length >= 5 && oldTied.has('tRoot'), `the old rule ties ${redPlant.length} of the ${forms.length - want.length} planted forms that do not hold the global (${redPlant.join(', ')})`);
  R(w.lines.some(l => /PASS redControl-detected/.test(l)), "the kit's own row sabotage is detected");
  const planted = [plantOk, pubOk], verdict = w.fail === 0 && now.wrong === 0 && now.direct === 0 && !now.unsure.length && !missed.length && !install.length && complete && planted.every(Boolean) && reds.every(Boolean) ? 'PASS' : 'FAIL';
  done(`§CODE_DICT_GLOBALS rows=${rows.length} via_local=${via.length} right=${now.right} wrong=${now.wrong} direct_wrong=${now.direct} not_judged=${now.unsure.length} missed=${missed.length} untied_now=${gone.length} (wrong_before=${gone.length - goneRight.length} right_by_shape=${goneRight.length}) publishers_that_install=${install.length} complete_same=${complete ? 'Y' : 'N'} planted=${planted.filter(Boolean).length}/${planted.length} red=${reds.filter(Boolean).length}/${reds.length} verdict=${verdict}`);
})().catch(e => { say('  ' + e.stack); done('§CODE_DICT_GLOBALS verdict=FAIL (the witness threw)'); });
