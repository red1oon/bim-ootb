// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter R, "R2" (bim-ootb #4318). Witness: scripts/tests/witness_code_dict_globals.js.
// SCOPE: which module global does the local name X of THIS `X.member` stand for? Answered per DECLARATION, by the parse, for the Code Dictionary.
// ISSUE: the dictionary tied a name when the first 400 characters of its initialiser MENTIONED `<root>.Name` or a `require('./…')`, and kept that by
//        name for the whole file: a call's result, a member of the global, a parameter of another function were all read as the global.
// RULE:  X is resolved to its declaration (eslint-scope, as scripts/lib/shared_object_binding.js does for the shared object). It stands for a global ONLY
//        when every declarator of it holds the global itself: NAME · <root>.NAME (isRoot below) · require('./file') · a && of that on its right · a || or ?: of those with
//        null, undefined, false or {} for the other side. Whatever is assigned to it later must be the same, or null-ish.
//        One call is read through: a function of no parameter written and called on the spot, `(() => { try { return require('./x') } catch (e) { return null } })()`,
//        when every value it returns is one of the above (it is the guard of a require, not a result of the global).
//        Any other call's result, a member, a `new`, a parameter, a destructured name, an import, a name declared empty and filled later: NOT the global.
// Dev-side only; no network. Read the § log of the generator after every run.
'use strict';
const ROOTS = { root: 1, window: 1, g: 1, self: 1, global: 1, globalThis: 1 };   // a free name or a parameter of one of these names is taken for the root object
const OBJECT = { window: 1, self: 1, global: 1, globalThis: 1 };                  // the root object itself, when nothing in the file binds the name
const FN = /^(?:FunctionExpression|ArrowFunctionExpression)$/;
const NO = null, EMPTY = { names: [], reqs: [] };                                // EMPTY = a null-ish side: it adds nothing
const some = h => !!h && (h.names.length > 0 || h.reqs.length > 0);

/** The names of one parsed file. of(identifier node) -> 'free' | 'local' | { names: [global names], reqs: [required paths] } (every one of them must be the same global). */
function bind(scopeLib, ast, sourceType) {
  const mgr = scopeLib.analyze(ast, { ecmaVersion: 2022, sourceType: sourceType || 'script', range: true });
  const top = mgr.globalScope, refOf = new Map(), parent = new Map(), late = new Map(), memo = new Map(), rootMemo = new Map(), busy = new Set();
  for (const s of mgr.scopes) for (const r of s.references) refOf.set(r.identifier, r);
  (function walk(n, p) { parent.set(n, p); for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range') continue; const v = n[k]; for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') walk(c, n); } })(ast, null);
  const resolve = id => { const r = refOf.get(id); return r ? r.resolved || top.set.get(id.name) || null : top.set.get(id.name) || null; };
  // eslint-scope does not tie a write inside a function to a top-level `var` of a script: pooled by name
  for (const r of top.through) if (!r.resolved && r.isWrite()) (late.get(r.identifier.name) || late.set(r.identifier.name, []).get(r.identifier.name)).push(r);

  /** The relative path a require is given: './x', or __dirname + '/x'. A path built any other way is not read. */
  const pathOf = a => a.type === 'Literal' && /^\./.test(a.value) ? a.value : a.type === 'BinaryExpression' && a.operator === '+' && a.left.type === 'Identifier' && a.left.name === '__dirname' && a.right.type === 'Literal' && /^\//.test(a.right.value) ? '.' + a.right.value : null;
  /** The values a function gives back (its own returns, not those of a function inside it); a bare return gives undefined. */
  function returnsOf(fn) { if (fn.body.type !== 'BlockStatement') return [fn.body]; const out = [];
    (function walk(n) { if (n.type === 'ReturnStatement') { if (n.argument) out.push(n.argument); return; } if (/Function/.test(n.type)) return;
      for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range') continue; const v = n[k]; for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') walk(c); } })(fn.body); return out; }
  const other = e => e.type === 'ThisExpression' || holds(e) === EMPTY;      // the far side of a guard: `typeof window !== 'undefined' ? window : this`
  /** Is this expression the page's root object? window / self / globalThis / global themselves, the file's own `this` (not a function's), a call of a same-file function that returns it,
   *  or a choice between them (null-ish sides add nothing). */
  function rootish(e) {
    if (!e) return false;
    if (e.type === 'ThisExpression') { for (let p = parent.get(e); p; p = parent.get(p)) if (/^(?:FunctionDeclaration|FunctionExpression|Class\w+)$/.test(p.type)) return false; return true; }
    if (e.type === 'Identifier') return resolve(e) ? isRoot(e) : !!OBJECT[e.name];
    if (e.type === 'MemberExpression') return !e.computed && !!OBJECT[e.property.name] && rootish(e.object);   // `globalThis.window`
    if (e.type === 'CallExpression') { const v = e.callee.type === 'Identifier' && !e.arguments.length && resolve(e.callee), d = v && v.defs.length === 1 && v.defs[0], fn = d && (d.type === 'FunctionName' ? d.node : d.type === 'Variable' && d.node.init);
      if (!fn || !/Function/.test(fn.type) || busy.has(fn)) return false; busy.add(fn); const rs = returnsOf(fn), ok = rs.length > 0 && rs.every(rootish); busy.delete(fn); return ok; }   // `const G = () => (typeof window !== 'undefined' ? window : globalThis)`
    if (e.type === 'LogicalExpression') return e.operator === '&&' ? rootish(e.right) : rootish(e.left) && (rootish(e.right) || other(e.right));
    if (e.type === 'ConditionalExpression') { const a = rootish(e.consequent), b = rootish(e.alternate); return (a && b) || (a && other(e.alternate)) || (b && other(e.consequent)); }
    return false;
  }
  /** Does this name hold the root object? By its declaration: a variable given it, or the parameter of a wrapper called on the spot with it (`(function (ROOT) { … })(window)`).
   *  A name of the ROOTS list is also taken when it is free or a parameter (its callers may be in another file), never when a variable of that name holds something else. */
  function isRoot(id) {
    if (!id || id.type !== 'Identifier') return false;
    const v = resolve(id); if (!v) return !!ROOTS[id.name];
    if (rootMemo.has(v)) return rootMemo.get(v); rootMemo.set(v, false);
    const vars = v.defs.filter(d => d.type === 'Variable'), given = v.references.filter(r => r.isWrite() && !r.init).length;
    let ok = v.defs.length > 0 && !given && v.defs.every(d => d.type === 'Variable' ? d.node.id.type === 'Identifier' && rootish(d.node.init) : d.type === 'Parameter' && paramOf(d.node, id.name));
    if (!ok && !vars.length && ROOTS[id.name]) ok = v.defs.every(d => d.type === 'Parameter');
    rootMemo.set(v, ok); return ok;
  }
  function paramOf(fn, name) { let call = parent.get(fn), args = call && call.type === 'CallExpression' && call.callee === fn ? call.arguments : null;
    if (call && call.type === 'MemberExpression' && call.object === fn && call.property.name === 'call' && parent.get(call).type === 'CallExpression') args = parent.get(call).arguments.slice(1);
    const i = fn.params.findIndex(p => p.type === 'Identifier' && p.name === name); return !!args && i >= 0 && rootish(args[i]); }
  const both = (a, b) => (a && b ? { names: a.names.concat(b.names), reqs: a.reqs.concat(b.reqs) } : NO);
  function holds(e) {
    if (!e) return NO;
    switch (e.type) {
      case 'Literal': return (e.value === null && !e.regex && !e.bigint) || e.value === false ? EMPTY : NO;
      case 'ObjectExpression': return e.properties.length ? NO : EMPTY;
      case 'Identifier': {
        if (e.name === 'undefined') return EMPTY;
        const v = resolve(e); if (!v) return { names: [e.name], reqs: [] };
        if (busy.has(v)) return EMPTY;                                          // `var X = typeof X !== 'undefined' ? X : …`: the name itself
        const h = ofVar(v); return h ? { names: h.names.concat(e.name), reqs: h.reqs } : NO;   // another local of the global's own name
      }
      case 'MemberExpression': return !e.computed && isRoot(e.object) && e.property.type === 'Identifier' ? { names: [e.property.name], reqs: [] } : NO;
      case 'CallExpression': if (FN.test(e.callee.type)) return !e.arguments.length && !e.callee.params.length && !e.callee.async && !e.callee.generator ? returnsOf(e.callee).map(holds).reduce(both, EMPTY) : NO;
        { const p = e.callee.type === 'Identifier' && e.callee.name === 'require' && e.arguments.length === 1 ? pathOf(e.arguments[0]) : null; return p ? { names: [], reqs: [p] } : NO; }
      case 'LogicalExpression': return e.operator === '&&' ? holds(e.right) : both(holds(e.left), holds(e.right));
      case 'ConditionalExpression': return both(holds(e.consequent), holds(e.alternate));
      default: return NO;
    }
  }
  function ofVar(v) {
    if (memo.has(v)) return memo.get(v);
    busy.add(v); let h = EMPTY;
    for (const d of v.defs) { const list = d.type === 'Variable' ? parent.get(d.node) : null, loop = list && parent.get(list);
      const x = list && d.node.id.type === 'Identifier' && !(loop && /^For(?:In|Of)Statement$/.test(loop.type) && loop.left === list) ? holds(d.node.init) : NO;
      h = some(x) ? both(h, x) : NO; if (!h) break; }
    if (h) for (const r of v.references.concat(v.scope === top ? late.get(v.name) || [] : [])) { if (!r.isWrite() || r.init) continue;
      const p = parent.get(r.identifier); h = p && p.type === 'AssignmentExpression' && p.operator === '=' && p.left === r.identifier ? both(h, holds(p.right)) : NO; if (!h) break; }
    busy.delete(v); h = some(h) ? h : NO; memo.set(v, h); return h;
  }
  const of = id => { const v = resolve(id); return v ? ofVar(v) || 'local' : 'free'; };
  /** Another file's object: require('…'), a member of it, or a name that was given one. `<root>.NAME = <this>` installs a global and publishes nothing. */
  function fromOther(e, seen) {
    if (!e) return false;
    if (e.type === 'CallExpression' && FN.test(e.callee.type)) return returnsOf(e.callee).some(r => fromOther(r, seen));
    if (e.type === 'CallExpression') return e.callee.type === 'Identifier' && e.callee.name === 'require';
    if (e.type === 'MemberExpression') return fromOther(e.object, seen);
    if (e.type === 'LogicalExpression') return fromOther(e.left, seen) || fromOther(e.right, seen);
    if (e.type === 'ConditionalExpression') return fromOther(e.consequent, seen) || fromOther(e.alternate, seen);
    if (e.type === 'AssignmentExpression') return fromOther(e.right, seen);
    if (e.type !== 'Identifier') return false;
    const v = resolve(e); seen = seen || new Set(); if (!v || seen.has(v)) return false; seen.add(v);
    return v.defs.some(d => d.type === 'Variable' && fromOther(d.node.init, seen)) || v.references.concat(v.scope === top ? late.get(v.name) || [] : []).some(r => { const p = r.isWrite() && !r.init && parent.get(r.identifier); return p && p.type === 'AssignmentExpression' && p.left === r.identifier && fromOther(p.right, seen); });
  }
  return { of, fromOther, isRoot };
}
module.exports = { bind };
