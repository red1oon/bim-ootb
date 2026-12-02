// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - calc.js: the TINY deterministic formula evaluator of the /xls page (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.2 R5-R6). Spec first: the subset below and its measured coverage are in §X6.5.
// It is NOT a spreadsheet engine. It evaluates exactly SUBSET (below) over cells of the SAME sheet, so that an edited cell's dependents can get a fresh CACHED value written in place. Any formula outside the
//   subset is never evaluated: it keeps the file's cached value and is reported STALE ("needs a full app to recalculate"); so is every formula that depends on a stale one. No eval(), no Function(), no dependencies.
// SUBSET (the cut is from the corpus occurrence count, xls/tests/corpus_xls_formulas.js; the numbers are in §X6.5): numbers, text in "quotes", TRUE/FALSE, same-sheet cell refs (A1, $A$1) and ranges (A1:B9),
//   + - * / ^ & % unary + -, comparisons = <> < > <= >=, parentheses, and the functions in FUNCS. Excel precedence: unary minus and % bind tighter than ^ (so -2^2 = 4); ^ * / + - & comparison, all left to right.
// Values: number | string | boolean | error string ('#DIV/0!' ...) | null (empty cell). Host-neutral (browser + node, UMD).
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.XlsCalc = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var C = {};
  var FUNCS = { SUM: 1, AVERAGE: 1, MIN: 1, MAX: 1, COUNT: 1, IF: 1, ROUND: 1, ABS: 1 };
  C.FUNCS = FUNCS;
  var ERR = /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A)$/;
  function isErr(v) { return typeof v === 'string' && ERR.test(v); }
  function colNum(L) { var n = 0; for (var i = 0; i < L.length; i++) n = n * 26 + (L.charCodeAt(i) & 31); return n; }
  function colLetters(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; }
  C.colNum = colNum; C.colLetters = colLetters;

  // ── tokenizer ──
  var REFTOK = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})(?![A-Za-z0-9_.(])/;
  function tokenize(t) {
    var out = [], i = 0, n = t.length, m;
    while (i < n) {
      var ch = t[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }
      if (ch === '"') { var s = '', j = i + 1; for (;;) { if (j >= n) return { err: 'unterminated string' }; if (t[j] === '"') { if (t[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += t[j++]; } out.push({ k: 'str', v: s }); i = j + 1; continue; }
      var rest = t.slice(i);
      if ((m = /^(?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!/.exec(rest))) { out.push({ k: 'sheetq', v: m[0].slice(0, -1) }); i += m[0].length; continue; }
      if ((m = /^\[(?:[^\[\]]|\[[^\]]*\])*\]/.exec(rest))) { out.push({ k: 'bracket', v: m[0] }); i += m[0].length; continue; }
      if ((m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest)) && !/^\d+:\d/.test(rest)) { out.push({ k: 'num', v: Number(m[0]) }); i += m[0].length; continue; }
      if ((m = REFTOK.exec(rest)) && Number(m[4]) >= 1 && colNum(m[2].toUpperCase()) <= 16384) { out.push({ k: 'ref', c: colNum(m[2].toUpperCase()), r: Number(m[4]), ac: m[1] === '$', ar: m[3] === '$', text: m[0] }); i += m[0].length; continue; }
      if ((m = /^\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}(?![A-Za-z0-9_(])/.exec(rest))) { out.push({ k: 'wholecol', v: m[0] }); i += m[0].length; continue; }
      if ((m = /^\$?\d+:\$?\d+(?![\w(])/.exec(rest))) { out.push({ k: 'wholerow', v: m[0] }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_\\][\w.]*/.exec(rest))) {
        var id = m[0], after = rest[id.length];
        if (after === '(') out.push({ k: 'fn', v: id.toUpperCase() }); else if (/^(TRUE|FALSE)$/i.test(id)) out.push({ k: 'bool', v: id.toUpperCase() === 'TRUE' }); else out.push({ k: 'name', v: id });
        i += id.length + (after === '(' ? 1 : 0); continue;
      }
      if ((m = /^(<=|>=|<>|[-+*\/^&%=<>(),:;{}!#@])/.exec(rest))) { out.push({ k: 'op', v: m[0] }); i += m[0].length; continue; }
      return { err: 'unexpected character ' + ch };
    }
    return { toks: out };
  }

  function unq(n) { return n.replace(/^'|'$/g, '').replace(/''/g, "'"); }
  // ── parser (recursive descent, Excel precedence). parse(text, {dr, dc}) -> { ok, ast, refs, funcs, why[] } ; dr/dc shift the RELATIVE refs (a shared-formula follower) ──
  C.parse = function (text, opt) {
    opt = opt || {}; var dr = opt.dr || 0, dc = opt.dc || 0, refs = [], funcs = [], why = [];
    var names = [], tk = tokenize(String(text).replace(/^=/, ''));
    if (tk.err) return { ok: false, ast: null, refs: scanRefs(text), funcs: [], why: ['parse: ' + tk.err], names: [] };
    var T = tk.toks, p = 0;
    function peek() { return T[p]; }
    function isOp(v) { return T[p] && T[p].k === 'op' && T[p].v === v; }
    function shift(tok) { var c = tok.ac ? tok.c : tok.c + dc, r = tok.ar ? tok.r : tok.r + dr; return { c: c, r: r }; }
    function fail(m) { throw new Error(m); }
    function expr() { return cmp(); }
    function cmp() { var l = concat(); while (T[p] && T[p].k === 'op' && /^(=|<>|<|>|<=|>=)$/.test(T[p].v)) { var o = T[p++].v; l = { k: 'bin', o: o, l: l, r: concat() }; } return l; }
    function concat() { var l = add(); while (isOp('&')) { p++; l = { k: 'bin', o: '&', l: l, r: add() }; } return l; }
    function add() { var l = mul(); while (isOp('+') || isOp('-')) { var o = T[p++].v; l = { k: 'bin', o: o, l: l, r: mul() }; } return l; }
    function mul() { var l = pow(); while (isOp('*') || isOp('/')) { var o = T[p++].v; l = { k: 'bin', o: o, l: l, r: pow() }; } return l; }
    function pow() { var l = unary(); while (isOp('^')) { p++; l = { k: 'bin', o: '^', l: l, r: unary() }; } return l; }
    function unary() { if (isOp('-')) { p++; return { k: 'neg', e: unary() }; } if (isOp('+')) { p++; return unary(); } return postfix(); }
    function postfix() { var e = primary(); while (isOp('%')) { p++; e = { k: 'pct', e: e }; } return e; }
    function primary() {
      var t = T[p]; if (!t) fail('unexpected end');
      if (t.k === 'num') { p++; return { k: 'num', v: t.v }; }
      if (t.k === 'str') { p++; return { k: 'str', v: t.v }; }
      if (t.k === 'bool') { p++; return { k: 'bool', v: t.v }; }
      if (t.k === 'sheetq') { p++; why.push('cross-sheet'); var inner = T[p]; if (inner && inner.k === 'wholecol') { p++; var wq = /^\$?([A-Za-z]+):\$?([A-Za-z]+)$/.exec(inner.v), qq = { k: 'ref', r1: 1, r2: 1048576, c1: colNum(wq[1].toUpperCase()), c2: colNum(wq[2].toUpperCase()), sheet: unq(t.v) }; refs.push(qq); why.push('whole-column'); return qq; } if (inner && inner.k === 'ref') { p++; var a = shift(inner), q = { k: 'ref', r1: a.r, c1: a.c, r2: a.r, c2: a.c, sheet: unq(t.v) }; if (isOp(':') && T[p + 1] && T[p + 1].k === 'ref') { p++; var b = shift(T[p++]); q.r2 = b.r; q.c2 = b.c; } refs.push(q); return q; } fail('sheet-qualified non-cell'); }
      if (t.k === 'ref') {
        p++; var a1 = shift(t), n = { k: 'ref', r1: a1.r, c1: a1.c, r2: a1.r, c2: a1.c, sheet: null };
        if (isOp(':') && T[p + 1] && T[p + 1].k === 'ref') { p++; var b1 = shift(T[p++]); n.r1 = Math.min(a1.r, b1.r); n.r2 = Math.max(a1.r, b1.r); n.c1 = Math.min(a1.c, b1.c); n.c2 = Math.max(a1.c, b1.c); }
        refs.push(n); return n;
      }
      if (t.k === 'wholecol') { p++; var wc = /^\$?([A-Za-z]+):\$?([A-Za-z]+)$/.exec(t.v), q2 = { k: 'ref', r1: 1, r2: 1048576, c1: colNum(wc[1].toUpperCase()), c2: colNum(wc[2].toUpperCase()), sheet: null }; why.push('whole-column'); refs.push(q2); return q2; }
      if (t.k === 'wholerow') { p++; var wr = /^\$?(\d+):\$?(\d+)$/.exec(t.v), q3 = { k: 'ref', c1: 1, c2: 16384, r1: Number(wr[1]), r2: Number(wr[2]), sheet: null }; why.push('whole-row'); refs.push(q3); return q3; }
      if (t.k === 'name') { p++; if (T[p] && T[p].k === 'bracket') { p++; why.push('structured-ref'); names.push(t.v + '['); return { k: 'name', v: t.v }; } why.push('name'); names.push(t.v); return { k: 'name', v: t.v }; }
      if (t.k === 'bracket') { p++; why.push('structured-ref'); return { k: 'name', v: t.v }; }
      if (t.k === 'fn') {
        p++; var args = [];
        if (!isOp(')')) { for (;;) { if (isOp(',') || isOp(')')) args.push({ k: 'empty' }); else args.push(expr()); if (isOp(',')) { p++; continue; } break; } }
        if (!isOp(')')) fail('missing )'); p++;
        funcs.push(t.v); if (!FUNCS[t.v]) why.push('function:' + t.v);
        return { k: 'fn', n: t.v, a: args };
      }
      if (t.k === 'op' && t.v === '(') { p++; var e = expr(); if (!isOp(')')) fail('missing )'); p++; return { k: 'paren', e: e }; }
      if (t.k === 'op' && (t.v === '{' || t.v === '#' || t.v === '@')) { why.push('array-or-spill'); fail('array literal'); }
      fail('unexpected ' + (t.v || t.k));
    }
    try {
      var ast = expr(); if (p < T.length) fail('trailing ' + (T[p].v || T[p].k));
      (function walk(n, argOfAgg) { if (!n) return; if (n.k === 'ref' && (n.r1 !== n.r2 || n.c1 !== n.c2) && !argOfAgg) why.push('range-in-scalar-context'); if (n.k === 'fn') { var agg = /^(SUM|AVERAGE|MIN|MAX|COUNT)$/.test(n.n); (n.a || []).forEach(function (x) { walk(x, agg); }); return; } walk(n.l, false); walk(n.r, false); walk(n.e, false); })(ast, false);
      return { ok: true, ast: ast, refs: refs, funcs: funcs, why: why, names: names };
    } catch (e) { return { ok: false, ast: null, refs: refs.length ? refs : scanRefs(text), funcs: funcs, why: why.concat('parse: ' + e.message), names: names }; }
  };
  // tolerant reference scan (what a formula that does not parse still points at): cell refs and ranges outside string literals, with the sheet qualifier when there is one
  function scanRefs(text) {
    var s = String(text).replace(/"(?:[^"]|"")*"/g, '""'), out = [], re = /(?:('(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?[A-Za-z]{1,3}\$?\d{1,7})(?::(\$?[A-Za-z]{1,3}\$?\d{1,7}))?(?![A-Za-z0-9_(])/g, m;
    while ((m = re.exec(s))) {
      var a = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(m[2]), b = m[3] ? /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(m[3]) : a, c1 = colNum(a[1].toUpperCase()), c2 = colNum(b[1].toUpperCase());
      out.push({ k: 'ref', r1: Math.min(+a[2], +b[2]), r2: Math.max(+a[2], +b[2]), c1: Math.min(c1, c2), c2: Math.max(c1, c2), sheet: m[1] ? m[1].replace(/^'|'$/g, '').replace(/''/g, "'") : null });
    }
    return out;
  }
  C.scanRefs = scanRefs;
  // is this parsed formula inside the evaluated subset? (same-sheet refs only, functions in FUNCS, no names, no whole columns, no array) -> { in: bool, why: [] }
  C.inSubset = function (P) { return { in: !!(P && P.ok && !P.why.length), why: P ? P.why : ['parse'] }; };

  // ── evaluation ──
  function num(v) {   // coerce for arithmetic: number | error | null->0 | boolean | numeric text; else #VALUE!
    if (isErr(v)) return v; if (v === null || v === undefined) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') { var t = v.trim(); if (t !== '' && /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return Number(t); return '#VALUE!'; }
    return '#VALUE!';
  }
  function text(v) { if (isErr(v)) return v; if (v === null || v === undefined) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; if (typeof v === 'number') return numStr(v); return String(v); }
  function numStr(n) { return String(+n.toPrecision(15)); }
  function truthy(v) { if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (v === null || v === undefined) return false; if (typeof v === 'number') return v !== 0; if (typeof v === 'string') { if (/^TRUE$/i.test(v)) return true; if (/^FALSE$/i.test(v)) return false; return '#VALUE!'; } return '#VALUE!'; }
  function rank(v) { return typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : typeof v === 'boolean' ? 3 : 0; }
  function compare(a, b) {   // Excel: numbers < text < booleans; text case-insensitive; empty compares as 0 / "" / FALSE by the other side
    if (a === null || a === undefined) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b === null || b === undefined) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    var ra = rank(a), rb = rank(b); if (ra !== rb) return ra < rb ? -1 : 1;
    if (ra === 2) { a = a.toLowerCase(); b = b.toLowerCase(); } return a < b ? -1 : a > b ? 1 : 0;
  }
  function roundHalfAway(x, d) { var up = d >= 0, f = Math.pow(10, up ? d : -d), y = +(up ? Math.abs(x) * f : Math.abs(x) / f).toPrecision(15), r = Math.round(y), z = up ? r / f : r * f; return x < 0 ? -z : z; }
  // model: { cell(r, c) -> value|null, each(r1, c1, r2, c2, fn(value, r, c)) over the NON-EMPTY cells of the range }
  C.evaluate = function (ast, model) {
    function ev(n) {
      switch (n.k) {
        case 'num': case 'str': case 'bool': return n.v;
        case 'empty': return null;
        case 'paren': return ev(n.e);
        case 'ref': if (n.r1 === n.r2 && n.c1 === n.c2) return model.cell(n.r1, n.c1); return '#VALUE!';
        case 'neg': { var a = num(ev(n.e)); return isErr(a) ? a : -a; }
        case 'pct': { var b = num(ev(n.e)); return isErr(b) ? b : b / 100; }
        case 'bin': {
          var l = ev(n.l), r = ev(n.r); if (isErr(l)) return l; if (isErr(r)) return r;
          if (n.o === '&') return text(l) + text(r);
          if (/^(=|<>|<|>|<=|>=)$/.test(n.o)) { var c = compare(l, r); return n.o === '=' ? c === 0 : n.o === '<>' ? c !== 0 : n.o === '<' ? c < 0 : n.o === '>' ? c > 0 : n.o === '<=' ? c <= 0 : c >= 0; }
          var x = num(l), y = num(r); if (isErr(x)) return x; if (isErr(y)) return y;
          var z; switch (n.o) { case '+': z = x + y; break; case '-': z = x - y; break; case '*': z = x * y; break; case '/': if (y === 0) return '#DIV/0!'; z = x / y; break; case '^': if (x === 0 && y === 0) return '#NUM!'; if (x === 0 && y < 0) return '#DIV/0!'; z = Math.pow(x, y); if (!isFinite(z) || isNaN(z)) return '#NUM!'; break; }
          return isFinite(z) ? z : '#NUM!';
        }
        case 'fn': return fn(n);
        default: return '#NAME?';
      }
    }
    function collect(args) {   // numbers of SUM/AVERAGE/MIN/MAX/COUNT: a range keeps only its numbers; a direct argument is coerced
      var nums = [], err = null, count = 0;
      args.forEach(function (a) {
        if (err) return;
        if (a.k === 'ref') { model.each(a.r1, a.c1, a.r2, a.c2, function (v) { if (isErr(v)) { err = err || v; return; } if (typeof v === 'number') nums.push(v); }); }
        else { var v = ev(a); if (isErr(v)) { err = v; return; } if (a.k === 'empty') { nums.push(0); return; } var q = num(v); if (isErr(q)) err = q; else nums.push(q); }
      });
      return err ? { err: err } : { nums: nums };
    }
    function fn(n) {
      var a = n.a, g;
      switch (n.n) {
        case 'SUM': g = collect(a); return g.err || g.nums.reduce(function (s, x) { return s + x; }, 0);
        case 'AVERAGE': g = collect(a); if (g.err) return g.err; return g.nums.length ? g.nums.reduce(function (s, x) { return s + x; }, 0) / g.nums.length : '#DIV/0!';
        case 'MIN': g = collect(a); if (g.err) return g.err; return g.nums.length ? g.nums.reduce(function (s, x) { return x < s ? x : s; }, Infinity) : 0;
        case 'MAX': g = collect(a); if (g.err) return g.err; return g.nums.length ? g.nums.reduce(function (s, x) { return x > s ? x : s; }, -Infinity) : 0;
        case 'COUNT': return countOnly(a);
        case 'ABS': { if (a.length !== 1) return '#VALUE!'; var v = num(ev(a[0])); return isErr(v) ? v : Math.abs(v); }
        case 'ROUND': { if (a.length !== 2) return '#VALUE!'; var x = num(ev(a[0])), d = num(ev(a[1])); if (isErr(x)) return x; if (isErr(d)) return d; return roundHalfAway(x, Math.trunc(d)); }
        case 'IF': { if (a.length < 2 || a.length > 3) return '#VALUE!'; var c = truthy(ev(a[0])); if (isErr(c)) return c; if (c) return a[1].k === 'empty' ? 0 : ev(a[1]); return a.length === 3 ? (a[2].k === 'empty' ? 0 : ev(a[2])) : false; }
        default: return '#NAME?';
      }
    }
    function countOnly(args) { var k = 0; args.forEach(function (a) { if (a.k === 'ref') model.each(a.r1, a.c1, a.r2, a.c2, function (v) { if (typeof v === 'number') k++; }); else if (a.k !== 'empty') { var v = ev(a); if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && !isErr(v) && num(v) !== '#VALUE!')) k++; } }); return k; }
    var r = ev(ast); return r === undefined || r === null ? 0 : r;   // a formula that resolves to an EMPTY cell shows 0
  };

  C.refCovers = function (ref, r, c) { return r >= ref.r1 && r <= ref.r2 && c >= ref.c1 && c <= ref.c2; };
  return C;
});
