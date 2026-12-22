// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G13 BUILD SPEC" (W-APP-SURFACE B1-B5).
// SCOPE: is the `A` (or `app`) of THIS `A.x` the viewer's shared object? Answered per DECLARATION, by the parse, never per file.
// ISSUE: the text gate of scripts/gen_app_surface.js (BINDS_A / BINDS_app) judges a whole file. A file that binds inside each
//        function (`var A = _A();`), or holds both `A = window.A` and an unrelated `var A = {}`, is either missed or polluted.
// RULE:  the name is resolved to its declaration (eslint-scope over espree, the parser scripts/gen_code_dict.js uses) and the
//        declaration is judged by everything it is ever given:
//          EXACT    — the shared-object expression itself (APP, window.APP, window.A, an || of those) · a call of a same-file
//                     function whose every return is one · another name that is itself EXACT · an entry form the text gate
//                     knows (setupX(A), a sole parameter (A), init / __split_x(…, A, …), function x(app, …))
//          PROBABLE — by name only: a member named A / APP of another object (`D.A`, `TMS.A()`) · a parameter named A / app
//                     that is not an entry form · a free `A` the file never assigns
//          NO       — given anything else, or given both, or never given a value. Its sites are not the object's.
//        at() also returns `decl`, one identity per declaration, so the caller can judge a PROBABLE declaration as a whole.
// O7 (bim-compiler prompts/JASAD_ROADMAP.md letter O, "O7"; bim-ootb #4294): aliasSites() lists every member site `X.f` reached through a LOCAL NAME of
//        the object other than A / APP / app, EXACT only: (L) X is a name whose declaration is judged EXACT by the rule above (`var a = window.APP`,
//        `var A2 = A`); (C) X is a call with no argument of a same-file function whose every return is EXACT (`A().f`). A PROBABLE under another
//        name is never listed (measured: `A2 = first.A` is a point of a beam), nor is a parameter (its callers may be in another file).
// Dev-side only; no network; nothing here reaches the browser. Read the §-log of the generator after every run.
'use strict';
const path = require('path');

/** The parser and the scope analyser, or null when this machine has neither (the generator then says so and uses the text gate). */
function load() {
  const tryReq = name => {
    try { return require(require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')).nodeModule(name)); } catch (e) { /* next */ }
    try { return require(name); } catch (e) { return null; }
  };
  const espree = tryReq('espree'), scope = tryReq('eslint-scope');
  return espree && scope ? { espree, scope } : null;
}

const ROOTS = { window: 1, globalThis: 1, self: 1, global: 1, root: 1 };
const SHARED = { A: 1, APP: 1 };
const NAMED = { A: 1, APP: 1, app: 1 };   // the three spellings rules R1 to R13 index themselves; aliasSites() leaves them alone
const FN = /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;
const EXACT = 'EXACT', PROBABLE = 'PROBABLE', NO = 'NO', NEUTRAL = 'NEUTRAL';

function combine(list) {
  const v = list.filter(x => x !== NEUTRAL);
  if (!v.length || v.includes(NO)) return NO;
  return v.includes(PROBABLE) ? PROBABLE : EXACT;
}

/** A parameter of `fn` named `name`: an entry form the text gate knows (EXACT), by name only (PROBABLE), or nothing (NO). */
function judgeParam(fn, name) {
  const ps = fn.params || [], idx = ps.findIndex(p => p.type === 'Identifier' && p.name === name);
  if (name === 'APP') return EXACT;
  if (idx < 0) return NO;                                       // a default value or a pattern: not followed
  const fname = fn.id ? fn.id.name : '';
  if (name === 'A') {
    if (ps.length === 1) return EXACT;                                           // R5  `(A) =>` / `(A) {`
    if (/^setup/.test(fname) && idx === 0) return EXACT;                         // R5  `function setupX(A, …)`
    if (/^(?:__split_\w+|init)$/.test(fname)) return EXACT;                      // R5c `function init(A, nav)` / `function* __split_x(NF, A, …)`
    return PROBABLE;
  }
  if (name === 'app') return fn.type !== 'ArrowFunctionExpression' && idx === 0 ? EXACT : PROBABLE;   // R6 `function x(app, …)`
  return NO;
}

/**
 * Analyse one piece of source (a .js file, or one <script> block of a page).
 * @returns {null | {refs: Map<number, object>, judge: function}} null when it does not parse.
 */
function analyseBlock(lib, src, sourceType, pool) {
  let ast;
  const opt = t => ({ ecmaVersion: 'latest', sourceType: t, loc: true, range: true });
  try { ast = lib.espree.parse(src, opt(sourceType || 'script')); }
  catch (e1) { if (sourceType) return null; try { ast = lib.espree.parse(src, opt('module')); sourceType = 'module'; } catch (e2) { return null; } }
  let mgr;
  try { mgr = lib.scope.analyze(ast, { ecmaVersion: 2022, sourceType: sourceType || 'script', range: true }); } catch (e) { return null; }
  // parents (eslint-scope gives none) and each function's own return values
  const parent = new Map(), returns = new Map();
  (function walk(node, par, fn) {
    if (!node || typeof node.type !== 'string') return;
    if (par) parent.set(node, par);
    if (FN.test(node.type)) { fn = node; returns.set(fn, node.type === 'ArrowFunctionExpression' && node.body.type !== 'BlockStatement' ? [node.body] : []); }
    if (node.type === 'ReturnStatement' && fn) returns.get(fn).push(node.argument);
    for (const k of Object.keys(node)) {
      if (k === 'loc' || k === 'range' || k === 'parent') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach(c => walk(c, node, fn)); else if (v && typeof v.type === 'string') walk(v, node, fn);
    }
  })(ast, null, null);

  const globalScope = mgr.globalScope, memo = new Map(), busy = new Set();
  const isGlobalVar = v => v && v.scope === globalScope;
  const refOf = new Map();
  for (const s of mgr.scopes) for (const r of s.references) refOf.set(r.identifier, r);
  const resolveRef = r => r && (r.resolved || (globalScope.set && globalScope.set.get(r.identifier.name)) || null);

  function judgeExpr(e) {
    if (!e) return NEUTRAL;
    switch (e.type) {
      case 'Literal': return e.value === null && !e.regex ? NEUTRAL : NO;
      case 'UnaryExpression': return e.operator === 'void' ? NEUTRAL : NO;
      case 'ObjectExpression': return e.properties.length ? NO : NEUTRAL;   // `{}`: a holder until the object is given (`var A = {}; … A = app;`, `window.APP || {}`); alone it gives nothing
      case 'Identifier': {
        if (e.name === 'undefined') return NEUTRAL;
        if (e.name === 'APP') return EXACT;                    // the text gate's own reading of the name
        const v = resolveRef(refOf.get(e));
        if (v && !isGlobalVar(v)) return judgeVar(v);
        return judgeGlobal(e.name);
      }
      case 'MemberExpression':
        if (e.computed || e.property.type !== 'Identifier' || !SHARED[e.property.name]) return NO;
        return e.object.type === 'Identifier' && ROOTS[e.object.name] ? EXACT : PROBABLE;
      case 'LogicalExpression':
        if (e.operator === '&&') return judgeExpr(e.right);
        return combine([judgeExpr(e.left), judgeExpr(e.right)]);
      case 'ConditionalExpression': return combine([judgeExpr(e.consequent), judgeExpr(e.alternate)]);
      case 'AssignmentExpression': return e.operator === '=' ? judgeExpr(e.right) : NO;
      case 'SequenceExpression': return judgeExpr(e.expressions[e.expressions.length - 1]);
      case 'CallExpression': {
        // `TMS.A()`: an accessor named after the object, by name only
        if (e.callee.type === 'MemberExpression') return !e.callee.computed && e.callee.property.type === 'Identifier' && SHARED[e.callee.property.name] && !e.arguments.length ? PROBABLE : NO;
        if (e.callee.type !== 'Identifier') return NO;
        const v = resolveRef(refOf.get(e.callee));
        let fn = null;
        for (const d of (v ? v.defs : [])) {
          if (d.type === 'FunctionName' && FN.test(d.node.type)) fn = d.node;
          else if (d.type === 'Variable' && d.node.init && FN.test(d.node.init.type)) fn = d.node.init;
        }
        const rets = fn && returns.get(fn);
        if (!rets || !rets.length) return NO;
        if (busy.has(fn)) return NEUTRAL; busy.add(fn);
        const out = combine(rets.map(judgeExpr)); busy.delete(fn);
        return out;
      }
      default: return NO;
    }
  }
  const hasPattern = v => v.defs.some(d => d.type === 'Variable' && d.node.id.type !== 'Identifier');
  /** What one definition or one write gives the name. */
  function valuesOf(v, name) {
    const vals = []; let line = 0;
    for (const d of v.defs) {
      if (!line && d.name && d.name.loc) line = d.name.loc.start.line;
      if (d.type === 'Parameter') vals.push(judgeParam(d.node, name));
      else if (d.type === 'Variable') {
        const par = parent.get(d.node);                                    // the VariableDeclaration
        const loop = par && parent.get(par), inLoop = loop && /^For(?:In|Of)Statement$/.test(loop.type) && loop.left === par;
        if (inLoop) vals.push(NO);
        else if (d.node.id.type !== 'Identifier') vals.push(SHARED[name] ? PROBABLE : NO);   // `var { A } = ctx`: by name only
      } else vals.push(NO);                                                // a function, a class, a catch, an import of that name
    }
    for (const r of v.references) {
      if (!r.isWrite()) continue;
      const id = r.identifier, par = parent.get(id);
      if (!line && id.loc) line = id.loc.start.line;
      if (par && par.type === 'VariableDeclarator' && par.id === id) vals.push(judgeExpr(par.init));
      else if (par && par.type === 'AssignmentExpression' && par.left === id) vals.push(par.operator === '=' ? judgeExpr(par.right) : NO);
      else if (hasPattern(v)) continue;                                    // `var { A } = ctx`: judged at its definition
      else vals.push(NO);                                                  // `A++`, `for (A in …)`, …
    }
    return { vals, line };
  }
  function judgeVar(v) {
    if (memo.has(v)) return memo.get(v).cert;
    if (busy.has(v)) return NEUTRAL;                                       // a cycle (`a = b; b = a`) adds nothing
    busy.add(v);
    const { vals, line } = valuesOf(v, v.name);
    busy.delete(v);
    const out = { cert: combine(vals), line };
    memo.set(v, out);
    return out.cert;
  }
  // A name of the page itself (a top-level `var` of a script, or a name never declared): every block of the file gives to one pool.
  function judgeGlobal(name) {
    const p = pool.names.get(name);
    if (p && p.cert) return p.cert;
    if (!p || !p.blocks.length) return SHARED[name] || name === 'app' ? PROBABLE : NO;   // never assigned here: by name only
    if (p.busy) return NEUTRAL; p.busy = true;
    const vals = [];
    for (const b of p.blocks) { const r = b(); vals.push(...r.vals); if (!p.line && r.line) p.line = r.line; }
    p.busy = false;
    p.cert = combine(vals);
    return p.cert;
  }
  // this block's gifts to the pool: its global-scope variables and its writes to undeclared names
  const give = (name, fn) => { const p = pool.names.get(name) || pool.names.set(name, { blocks: [], cert: null, line: 0 }).get(name); p.blocks.push(fn); };
  if (sourceType !== 'module') for (const v of globalScope.variables) give(v.name, () => valuesOf(v, v.name));
  // also a write, from inside a function, to a top-level `var` (eslint-scope leaves those unresolved)
  const loose = new Map();
  for (const r of globalScope.through) { if (r.resolved || !r.isWrite()) continue; (loose.get(r.identifier.name) || loose.set(r.identifier.name, []).get(r.identifier.name)).push(r); }
  for (const [name, rs] of loose) give(name, () => {
    const vals = []; let line = 0;
    for (const r of rs) { const par = parent.get(r.identifier); if (!line) line = r.identifier.loc.start.line;
      vals.push(par && par.type === 'VariableDeclarator' && par.id === r.identifier ? judgeExpr(par.init)
        : par && par.type === 'AssignmentExpression' && par.left === r.identifier && par.operator === '=' ? judgeExpr(par.right) : NO); }
    return { vals, line };
  });

  /** The reference that starts at this offset and has this name: { cert, line } (line = where the name is declared or first given). */
  const byStart = new Map();
  for (const [id, r] of refOf) if (id.name === 'A' || id.name === 'app') byStart.set(id.range[0], r);
  function at(offset, name) {
    const r = byStart.get(offset);
    if (!r || r.identifier.name !== name) return null;
    const v = resolveRef(r);
    if (v && !isGlobalVar(v)) { const cert = judgeVar(v); return { cert, line: memo.get(v).line, decl: v }; }
    const cert = judgeGlobal(name), p = pool.names.get(name);
    return { cert, line: p ? p.line : 0, decl: p || pool.free[name] || (pool.free[name] = { free: name }) };
  }
  /** O7: the member sites through a local name of the object (see the header): [{ pos, as, field, w }], pos = where the name (or the call) starts. */
  function aliasSites() {
    const out = [];
    (function walk(n) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'MemberExpression' && !n.computed && n.property.type === 'Identifier') {
        const o = n.object; let as = null;
        if (o.type === 'Identifier' && !NAMED[o.name]) {
          const v = resolveRef(refOf.get(o));
          if ((v && !isGlobalVar(v) ? judgeVar(v) : judgeGlobal(o.name)) === EXACT) as = o.name;
        } else if (o.type === 'CallExpression' && !o.arguments.length && o.callee.type === 'Identifier' && judgeExpr(o) === EXACT) as = o.callee.name + '()';
        if (as) { const p = parent.get(n); out.push({ pos: o.range[0], as, field: n.property.name, w: !!p && p.type === 'AssignmentExpression' && p.left === n && p.operator === '=' }); }
      }
      for (const k of Object.keys(n)) {
        if (k === 'loc' || k === 'range' || k === 'parent') continue;
        const c = n[k];
        if (Array.isArray(c)) c.forEach(walk); else if (c && typeof c.type === 'string') walk(c);
      }
    })(ast);
    return out;
  }
  return { at, aliasSites };
}

/** The <script> blocks of a page that hold code: [{ start, text, type }]. */
function scriptBlocks(html) {
  const out = [], re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi; let m;
  while ((m = re.exec(html))) {
    const attrs = m[1], t = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs), type = t ? t[1].toLowerCase() : '';
    if (/\bsrc\s*=/i.test(attrs) || !m[2].trim()) continue;
    if (type && !/^(?:module|text\/javascript|application\/javascript)$/.test(type)) continue;
    out.push({ start: m.index + m[0].indexOf('>') + 1, text: m[2], type: type === 'module' ? 'module' : 'script' });
  }
  return out;
}

/**
 * Analyse a file. @returns {{ at(offset, name): null | {cert, line}, aliasSites(): [{pos, as, field, w}], parsed: boolean }}   (pos = an offset in the FILE)
 *   at() = null where no name of the code starts at that offset (a string, a comment, a block that does not parse):
 *   the caller falls back to its text gate there and says so.
 */
function analyse(lib, src, isHtml) {
  const pool = { names: new Map(), free: {} };
  if (!isHtml) { const b = analyseBlock(lib, src, null, pool); return { parsed: !!b, at: (o, n) => (b ? b.at(o, n) : null), aliasSites: () => (b ? b.aliasSites() : []) }; }
  const blocks = scriptBlocks(src).map(s => ({ start: s.start, end: s.start + s.text.length, a: analyseBlock(lib, s.text, s.type, pool) }));
  return { parsed: blocks.some(b => b.a), at: (o, n) => { const b = blocks.find(x => o >= x.start && o < x.end); return b && b.a ? b.a.at(o - b.start, n) : null; },
    aliasSites: () => blocks.flatMap(b => (b.a ? b.a.aliasSites().map(x => Object.assign(x, { pos: x.pos + b.start })) : [])) };
}

module.exports = { load, analyse, scriptBlocks, EXACT, PROBABLE, NO };
