// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md E1 (`code-facts new`: a row in, a stub + its declaration + its witness out).
//   Witness: devtools/code-facts/tests/witness_new.js (W-NEW). Read the log after every run: exit code is not evidence.
// ISSUE: the dictionary DESCRIBES code that exists; nothing starts code from a declaration. Here the developer says what the new thing is, as columns,
//   and gets the skeleton, the line that declares it, and the witness to run. Nothing generated runs in a browser until a person finishes it (G2 is the owner's).
// WHAT:  four kinds, each writing ONLY new lines / new files (never overwriting: a name that is there is refused, a witness file gets _2, _3), a dry run unless
//   write: true. writer = a function skeleton that writes the table + its owner on that table's line in <app>/questions.json (written the ONE way,
//   gen_code_dict.js questionsText) · field = `A.<name> = null;` in the file's setup function + a comment naming the owner (refused when the index already
//   holds the name) · witness = today's "New witness for this file" (lib/witness_stub.js) + its `// PROVES:` line · question = a line in the user's own
//   ~/.config/code-facts/queries.json. No template language: the text is the snippet witness_stub reads, or the few lines below.
//   `new verb` / `new module` are not here (door verbs and modules.json have their own generators and gates). Dev-side; named by no page / sw.js.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const APPS = ['viewer', 'modeller', 'erp', 'common'], NAME = /^[A-Za-z_$][\w$]*$/, TABLE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const TOOL = path.join(__dirname, '..', '..'), lib = (...p) => require(path.join(TOOL, ...p));   // the tool's own libs; `root` is only the tree it writes in
const espreeOf = () => require(lib('witness_kit', 'paths.js').nodeModule('espree'));
const parse = (root, src) => { const e = espreeOf(), o = t => ({ ecmaVersion: 'latest', sourceType: t, range: true, loc: true }); try { return e.parse(src, o('script')); } catch (e1) { try { return e.parse(src, o('module')); } catch (e2) { return null; } } };
const FN = /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;
function walk(n, visit, parent) { if (!n || typeof n.type !== 'string') return; visit(n, parent); for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, visit, n)); else if (v && typeof v.type === 'string') walk(v, visit, n); } }
/** The names of the functions a file declares (a writer of an existing name is refused). */
function functionNames(ast) { const s = new Set(); walk(ast, (n, p) => { if (FN.test(n.type)) { if (n.id && n.id.name) s.add(n.id.name); else if (p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier') s.add(p.id.name); else if (p && p.type === 'Property' && p.key && p.key.name) s.add(p.key.name); } }); return s; }
/** Where a new top-level function goes in this file's own module body: before the end of an IIFE wrapper, or at the end of a plain script; else null. */
function bodyEnd(ast, src) {
  const real = ast.body.filter(st => !(st.type === 'ExpressionStatement' && st.directive));
  if (ast.sourceType === 'module' || real.some(st => /^Export|^Import/.test(st.type))) return null;
  const last = real[real.length - 1];
  const call = last && last.type === 'ExpressionStatement' && (last.expression.type === 'CallExpression' ? last.expression : last.expression.type === 'UnaryExpression' && last.expression.argument.type === 'CallExpression' ? last.expression.argument : null);
  const fn = call && (FN.test(call.callee.type) ? call.callee : call.callee.type === 'MemberExpression' && FN.test(call.callee.object.type) ? call.callee.object : null);
  if (fn && fn.body.type === 'BlockStatement' && real.length <= 2) return { at: fn.body.range[1] - 1, indent: '  ', shape: 'IIFE' };   // the module wrapper: (function () { … })();
  if (real.every(st => /^(?:FunctionDeclaration|VariableDeclaration|ExpressionStatement|IfStatement)$/.test(st.type))) return { at: src.length, indent: '', shape: 'script' };
  return null;
}
/** The file's setup function: the first function with a parameter named A / APP / app (the shared object handed in). */
function setupFn(ast) { let hit = null; walk(ast, n => { if (hit || !FN.test(n.type) || n.body.type !== 'BlockStatement') return; const p = (n.params || []).find(x => x.type === 'Identifier' && /^(?:A|APP|app)$/.test(x.name)); if (p) hit = { node: n, param: p.name }; }); return hit; }
const say = r => `§NEW kind=${r.kind} wrote=${r.wrote.length ? r.wrote.join(',') : '-'} declared=${r.declared || '-'} witness=${r.witness || '-'} verdict=${r.refused ? 'REFUSED' : r.write ? 'WROTE' : 'DRY'}`;
const insert = (src, at, text) => src.slice(0, at) + text + src.slice(at);

/**
 * @param {{root:string, kind:'writer'|'field'|'witness'|'question', write?:boolean, file?:string, table?:string, function?:string, name?:string, holds?:string,
 *   for?:string, query?:string, what?:string, compiler?:string, queriesFile?:string}} o
 * @returns {{kind, write, wrote:string[], declared, witness, refused?:string, edits:{file:string,text:string}[], printed?:string, line:string}}
 */
function make(o) {
  const root = o.root, r = { kind: o.kind, write: !!o.write, wrote: [], declared: null, witness: null, edits: [] };
  const done = () => { if (r.write && !r.refused) for (const e of r.edits) { fs.mkdirSync(path.dirname(e.abs), { recursive: true }); fs.writeFileSync(e.abs, e.text, e.create ? { flag: 'wx' } : undefined); r.wrote.push(e.file); } r.line = say(r); return r; };
  const refuse = why => { r.refused = why; return done(); };
  const relOf = f => path.relative(root, path.resolve(root, String(f || ''))).split(path.sep).join('/');
  if (o.kind === 'writer' || o.kind === 'field') {
    const file = relOf(o.file), app = file.split('/')[0], abs = path.join(root, file);
    if (!o.file || !fs.existsSync(abs) || !/\.m?js$/.test(file)) return refuse('--file must name a .js file of this checkout (' + (o.file || 'none given') + ')');
    if (!APPS.includes(app)) return refuse(file + ' is not a file of ' + APPS.join(' / '));
    const src = fs.readFileSync(abs, 'utf8'), ast = parse(root, src); if (!ast) return refuse(file + ' does not parse');
    if (o.kind === 'writer') {
      if (!TABLE.test(o.table || '')) return refuse('--table must be a plain table name');
      if (!NAME.test(o.function || '')) return refuse('--function must be a plain function name');
      if (functionNames(ast).has(o.function)) return refuse(file + ' already has a function named ' + o.function + ' (nothing is overwritten)');
      const G = lib('scripts', 'gen_code_dict.js'), q = G.readQuestions(root, app), doc = q.doc; doc.questions = doc.questions || [];
      const { line, isNew } = G.addOwner(doc, o.table, file);   // the ONE edit of a "writes <table>" line (gen_code_dict.js)
      r.declared = app + '/questions.json "' + line.question + '"' + (isNew ? ' (a new line)' : '');
      const end = bodyEnd(ast, src), I = end ? end.indent : '';
      const text = [I + '// ' + o.function + ': writes ' + o.table + ' (declared in ' + app + '/questions.json by `code-facts new writer`). A skeleton: name the columns, then run its witness.',
        I + 'function ' + o.function + '(db, row) {', I + "  db.run('INSERT INTO " + o.table + " DEFAULT VALUES');   // TODO: INSERT INTO " + o.table + ' (col, …) VALUES (?, …) with the values of row', I + '}', ''].join('\n');
      r.witness = 'node scripts/tests/witness_table_contract.js --app ' + app;
      r.edits.push({ file: app + '/questions.json', abs: q.file, text: G.questionsText(doc, app), show: '  ' + JSON.stringify(line) });
      if (end) r.edits.push({ file, abs, text: insert(src, end.at, (end.shape === 'script' && !/\n$/.test(src) ? '\n' : '') + '\n' + text), show: text });
      else r.printed = 'the shape of ' + file + ' is not one this tool knows (an ES module, or code after the module body): paste this where its functions are:\n' + text;
      return done();
    }
    // field
    if (!NAME.test(o.name || '')) return refuse('--name must be a plain field name');
    const S = lib('devtools', 'vscode', 'code-facts', 'lib', 'app_surface_index.js'), idx = S.loadSurface(root, o.surfaceFile);
    if (!idx) return refuse('no index of the shared object (internal/APP_SURFACE.md): run node scripts/gen_app_surface.js');
    const had = idx.fields.get(o.name);
    if (had) return refuse('the shared object already holds ' + o.name + ': ' + (had.phantom ? 'read at ' + (had.firstRead ? had.firstRead.file + ':' + had.firstRead.line : '?') + ', set nowhere' : 'its owner is ' + had.file + ':' + had.line + ' (' + had.writes + ' writes, ' + had.reads + ' reads)'));
    const sf = setupFn(ast); if (!sf) return refuse(file + ' has no setup function (a function that takes A / APP / app): say where the field is born by hand');
    const at = sf.node.body.range[0] + 1, indent = (/\n([ \t]*)\S/.exec(src.slice(at)) || [, '  '])[1];
    const text = '\n' + indent + sf.param + '.' + o.name + ' = null;   // ' + (o.holds || 'what it holds: say it') + '. Owner: ' + file + ' (`code-facts new field`)';
    r.edits.push({ file, abs, text: insert(src, at, text), show: text.replace(/^\n/, '') }); r.declared = file + ' ' + (fnNameOf(sf.node) || 'setup') + '()';
    r.witness = 'node scripts/gen_app_surface.js   (A.' + o.name + ' is then listed with ' + file + ' as its write site; commit internal/APP_SURFACE.md)';
    return done();
  }
  if (o.kind === 'witness') {
    const rel = relOf(o.for), WS = lib('devtools', 'vscode', 'code-facts', 'lib', 'witness_stub.js'), FC = lib('devtools', 'vscode', 'code-facts', 'lib', 'file_context.js');
    let tagIndex = null; try { tagIndex = lib('devtools', 'vscode', 'code-facts', 'lib', 'tag_index.js').buildIndex([{ name: 'bim-ootb', dir: root }].concat(o.compiler ? [{ name: 'bim-compiler', dir: o.compiler }] : [])); } catch (e) { /* no spec index: the stub says so */ }
    let fields = null; try { fields = lib('devtools', 'vscode', 'code-facts', 'lib', 'app_surface_index.js').loadSurface(root); } catch (e) { /* no index */ }
    const ctx = FC.build(root, rel, { fields, tagIndex, costNow: o.costNow }), st = WS.make(root, rel, ctx.facts);
    if (st.refused) return refuse(st.refused);
    const comma = lib('witness_kit', 'proves.js').commaIn(rel + ' ' + (o.what || '')); if (comma) return refuse(comma);
    const claim = o.what ? ' [' + String(o.what).trim() + ']' : '';   // --what: what it proves about the file, in words
    const L = st.text.split('\n'), at = L.findIndex(l => /^\/\/ # ⚠ DO NOT REMOVE/.test(l)); L.splice(at < 0 ? 1 : at + 1, 0, '// PROVES: ' + rel + claim);   // A1: the proof map and CF_WitnessProof read this line
    r.edits.push({ file: st.path, abs: path.join(root, st.path), text: L.join('\n'), create: true, show: L.slice(0, 12).join('\n') + '\n  … (' + L.length + ' lines)' }); r.declared = '// PROVES: ' + rel + claim;
    r.witness = 'node ' + st.path + '   (it FAILs on purpose until its population, claim and red control are filled)';
    return done();
  }
  if (o.kind === 'question') {
    if (!/^[a-z][a-z0-9-]*$/.test(o.name || '')) return refuse('--name must be lower-case words joined by - (e.g. my-writers)');
    if (!/^\s*new Query\(/.test(o.query || '')) return refuse('--query must be a Query expression: new Query("CF_…", "…").…list()');
    const f = o.queriesFile || path.join(os.homedir(), '.config', 'code-facts', 'queries.json');
    let doc = { note: 'Your own saved questions for code-facts q @<name> (same shape as devtools/code-facts/queries.json; your name wins).', queries: [] };
    if (fs.existsSync(f)) { try { doc = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return refuse(f + ' is not JSON: ' + e.message); } }
    doc.queries = doc.queries || [];
    if (doc.queries.some(q => q.name === o.name)) return refuse('@' + o.name + ' is already in ' + f + ' (nothing is overwritten)');
    let repo = []; try { repo = lib('devtools', 'code-facts', 'saved.js').list().filter(q => q.from === 'repo').map(q => q.name); } catch (e) { /* no list */ }
    doc.queries.push({ name: o.name, what: o.what || o.name, example: '@' + o.name, query: o.query });
    r.edits.push({ file: f, abs: f, text: '{\n "note": ' + JSON.stringify(doc.note || '') + ',\n "queries": [\n' + doc.queries.map(q => '  ' + JSON.stringify(q)).join(',\n') + '\n ]\n}\n', show: '  ' + JSON.stringify(doc.queries[doc.queries.length - 1]) });
    r.declared = f + ' @' + o.name + (repo.includes(o.name) ? ' (yours now wins over the repo\'s @' + o.name + ')' : '');
    r.witness = 'code-facts q @' + o.name;
    return done();
  }
  return refuse('kind must be writer, field, witness or question');
}
function fnNameOf(n) { return n.id && n.id.name || null; }

module.exports = { make, bodyEnd, setupFn, functionNames, KINDS: ['writer', 'field', 'witness', 'question'] };
