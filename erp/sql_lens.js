// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL LENS, step 1 (bim-compiler prompts/SQL_DOCTOR.md §D11.1, §D11.3 step 1; owner's debugging loop: finding -> the statements behind it -> edit and re-run on a copy -> blame).
//   A DEVELOPER tool, OFF by default, loaded by nothing in the product. It records every statement every sql.js handle runs: the SQL, the arguments, the rows returned (first N), the time and the code line that issued it.
//   HOW: sql.js gives every initSqlJs() call its OWN Database class (measured 2026-12-04: five more call sites than the page's own boot: erp_persist_ui, ledger_core, overlay_kit, erp_pills, team_sync), so the lens hooks the FACTORY
//   (global.initSqlJs: every instance made after it loads is attached) and attach()es instances that already exist (window.SQL). on() wraps exec / run / prepare / each / iterateStatements on each attached Database.prototype; off() puts the
//   ORIGINAL functions back (identity: W-LENS-OFF). Nested internal calls (run-with-args and each call this.prepare) are recorded ONCE, by the outer call, never the inner one; a user callback inside each() that runs another statement IS recorded.
//   READ-ONLY by construction: nothing here re-runs or edits a statement (that is step 3, on a copy). No network, no model: a static scan (W-LENS-NOMODEL) holds this file to it. Statements prepared while the lens was OFF are not seen (said, not hidden).
//   § lines: §LENS on/off/stats (statements kept, dropped, bytes, heap) - PERF BUDGET: the cost is logged, never assumed.
(function (root) {
  'use strict';
  var METHODS = ['exec', 'run', 'prepare', 'each', 'iterateStatements'];
  var L = { frames: 6, classes: [], on: false, ring: [], total: 0, dropped: 0, cap: 5000, rowCap: 20, site: true, input: [], skip: null, hooked: [], msTotal: 0 };
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function say(s) { try { console.log('§LENS ' + s); } catch (e) { /* no console */ } }
  var SKIP_FRAME = /sql_lens\.js|sql-wasm|sql-asm|sqljs\//;
  function siteOf() {
    var st = (new Error()).stack || '', out = [], lines = st.split('\n');
    for (var i = 1; i < lines.length && out.length < L.frames; i++) {
      var m = /(?:\()?((?:https?:\/\/[^\s)]+?|file:\/\/[^\s)]+?|\/[^\s):]+|[A-Za-z]:\\[^\s):]+)):(\d+):(\d+)\)?\s*$/.exec(lines[i]);
      if (!m || SKIP_FRAME.test(m[1])) continue;
      var head = lines[i].slice(0, lines[i].indexOf(m[0])).trim(), fn = ''; var f1 = /^at\s+(?:async\s+|new\s+)?(.+?)\s*$/.exec(head); if (f1) fn = f1[1]; else { var f2 = /^(.*?)@$/.exec(head); if (f2) fn = f2[1]; }
      out.push({ fn: fn, file: m[1].replace(/^https?:\/\/[^/]+\//, '').replace(/^file:\/\//, '').replace(/[?#].*$/, ''), line: +m[2], col: +m[3] });
    }
    return out;
  }
  var TBL = /\b(?:from|join|into|update|table|exists)\s+(?:if\s+not\s+exists\s+)?["`\[]?([a-z_][a-z0-9_]*)/g;
  function tablesOf(sql) { var s = String(sql).toLowerCase(), o = {}, m; TBL.lastIndex = 0; while ((m = TBL.exec(s))) o[m[1]] = 1; return Object.keys(o); }
  function push(e) { L.ring.push(e); L.total++; if (L.ring.length > L.cap * 1.25) { var cut = L.ring.length - L.cap; L.ring.splice(0, cut); L.dropped += cut; } return e; }
  function shapeOf(sql) { return String(sql).replace(/'(?:[^']|'')*'/g, '?').replace(/\b\d+(?:\.\d+)?\b/g, '?').replace(/\s+/g, ' ').trim().slice(0, 400); }   // literals and numbers collapse: one call site, one shape
  function begin(kind, sql, params) {
    var e = { seq: L.total + 1, kind: kind, sql: String(sql), params: params === undefined ? null : params, nrows: null, rows: null, ms: 0, tables: tablesOf(sql), site: L.site ? siteOf() : null, input: L.input.length ? L.input[L.input.length - 1] : null, t: Date.now() };
    return push(e);
  }
  function sample(r, e) {   // exec() result: [{columns, values}] -> nrows over all sets, the first rowCap rows of the first set
    var n = 0; if (r && r.length) { for (var i = 0; i < r.length; i++) n += r[i].values.length; e.rows = { columns: r[0].columns, values: r[0].values.slice(0, L.rowCap) }; }
    e.nrows = n;
  }
  function watchStatement(stmt, e) {   // a Statement is per instance (sql.js exports no Statement class): count what it is asked
    var ob = stmt.bind, os = stmt.step, og = stmt.getAsObject, oget = stmt.get; e.nrows = 0; e.rows = { columns: null, values: [] };
    stmt.bind = function (p) { e.params = p === undefined ? null : p; return ob.apply(stmt, arguments); };
    stmt.step = function () { var t0 = now(), r = os.apply(stmt, arguments); e.ms += now() - t0; if (r) e.nrows++; return r; };
    stmt.getAsObject = function () { var o = og.apply(stmt, arguments); if (e.rows.values.length < L.rowCap) { if (!e.rows.columns) e.rows.columns = Object.keys(o); e.rows.values.push(e.rows.columns.map(function (c) { return o[c]; })); } return o; };
    stmt.get = function () { var o = oget.apply(stmt, arguments); if (e.rows.values.length < L.rowCap) e.rows.values.push(o); return o; };
    return stmt;
  }
  function wrapper(m, orig) {
    return function (sql, a, b, c) {
      if (m === 'prepare' && L.skip === this) { L.skip = null; return orig.apply(this, arguments); }   // run-with-args / each call this.prepare: the OUTER call is the record
      var e = begin(m, sql, (m === 'iterateStatements' || typeof a === 'function') ? undefined : a), t0 = now(), r;
      if ((m === 'run' && a) || m === 'each') L.skip = this;
      var args = arguments;
      if (m === 'each') {   // the skip flag is for sql.js's OWN inner prepare only: disarm it before any USER callback runs (a build whose each() does not call this.prepare would otherwise hide the callback's first lookup)
        args = [].slice.call(arguments); var ix = typeof a === 'function' ? 1 : (typeof b === 'function' ? 2 : -1);
        if (ix > 0) { var ucb = args[ix]; args[ix] = function () { L.skip = null; return ucb.apply(this, arguments); }; }
      }
      try {
        r = orig.apply(this, args);
        if (m === 'exec') sample(r, e); else if (m === 'prepare') watchStatement(r, e);
        return r;
      } catch (x) { e.error = String(x && x.message || x); throw x; }
      finally { L.skip = null; var d = now() - t0; e.ms += d; L.msTotal += d; }
    };
  }
  var Lens = {
    attach: function (SQL) {   // idempotent; an instance's Database class is patched only while the lens is on
      if (!SQL || !SQL.Database) return false;
      for (var i = 0; i < L.classes.length; i++) if (L.classes[i].cls === SQL.Database) return false;
      var rec = { cls: SQL.Database, orig: {}, patched: false }; L.classes.push(rec); if (L.on) patch(rec); return true;
    },
    hookFactory: function (g) {   // every initSqlJs() made AFTER this is attached; call before any code boots sql.js (the lens loads first)
      g = g || root; if (typeof g.initSqlJs !== 'function' || g.initSqlJs.__lens) return false;
      var real = g.initSqlJs, w = function () { var p = real.apply(this, arguments); return (p && p.then) ? p.then(function (SQL) { Lens.attach(SQL); return SQL; }) : p; };
      Object.keys(real).forEach(function (k) { w[k] = real[k]; }); w.__lens = true; w.__real = real; g.initSqlJs = w; L.hooked.push({ g: g, real: real, w: w }); return true;
    },
    hookFactoryEarly: function (g) {   // for a page: install BEFORE the sql.js <script> runs; the first assignment of g.initSqlJs is wrapped (then it becomes an ordinary data property)
      g = g || root; if (typeof g.initSqlJs === 'function') return Lens.hookFactory(g);
      var cur; Object.defineProperty(g, 'initSqlJs', { configurable: true, enumerable: true, get: function () { return cur; },
        set: function (v) { Object.defineProperty(g, 'initSqlJs', { value: v, writable: true, configurable: true, enumerable: true }); Lens.hookFactory(g); } });
      return true;
    },
    unhookFactory: function () { L.hooked.forEach(function (h) { if (h.g.initSqlJs === h.w) h.g.initSqlJs = h.real; }); L.hooked = []; },
    on: function (opts) {
      opts = opts || {}; if (opts.cap) L.cap = opts.cap; if (opts.rowCap) L.rowCap = opts.rowCap; if (opts.site === false) L.site = false; if (opts.frames) L.frames = opts.frames;
      if (root.SQL && root.SQL.Database) Lens.attach(root.SQL);
      L.classes.forEach(patch); L.on = true; say('on classes=' + L.classes.length + ' cap=' + L.cap + ' rowCap=' + L.rowCap + ' site=' + L.site); return Lens;
    },
    off: function () { L.classes.forEach(unpatch); L.on = false; Lens.stats(true); return Lens; },
    isOn: function () { return L.on; },
    entries: function () { return L.ring.slice(); },
    clear: function () { L.ring = []; L.total = 0; L.dropped = 0; L.msTotal = 0; },
    count: function () { return L.total; },
    tables: function () { var o = {}; L.ring.forEach(function (e) { e.tables.forEach(function (t) { o[t] = (o[t] || 0) + 1; }); }); return o; },
    // ── step 2a (§D11.10): the record view ──
    helpers: function (K) {   // a frame is a DATA-ACCESS HELPER when (i) >= K different callers reach it (fan-in), or (ii) it is a raw sql.js call site through which >= K different SQL SHAPES pass (fan-out: a forwarder carries many statements, a real call site carries one). Both measured over the recording, never a hand list
      K = K || 3; var callers = {}, shapes = {};
      L.ring.forEach(function (e) { var s = e.site || [], sh = shapeOf(e.sql); for (var i = 0; i < s.length; i++) { var k = s[i].file + ':' + s[i].line; (callers[k] = callers[k] || {})[i + 1 < s.length ? s[i + 1].file + ':' + s[i + 1].line : '-'] = 1; if (i === 0) (shapes[k] = shapes[k] || {})[sh] = 1; } });
      var h = {}; Object.keys(callers).forEach(function (k) { var fi = Object.keys(callers[k]).length, fo = shapes[k] ? Object.keys(shapes[k]).length : 0; if (fi >= K || fo >= K) h[k] = { fanin: fi, shapes: fo }; }); return h;
    },
    caller: function (entry, K, hset) {   // the first frame that is not a helper; every frame a helper -> the outermost, flagged all_helpers
      var s = entry.site || []; if (!s.length) return null; var h = hset || Lens.helpers(K);
      for (var i = 0; i < s.length; i++) if (!h[s[i].file + ':' + s[i].line]) return { frame: s[i], index: i, skipped: i, all_helpers: false };
      return { frame: s[s.length - 1], index: s.length - 1, skipped: s.length - 1, all_helpers: true };
    },
    link: function (frame, root) {   // vscode://file/<root>/<file>:<line>; the root is GIVEN (a page cannot know where the checkout is), an absolute file keeps its own path
      if (!frame) return null; var f = frame.file, abs = /^(\/|[A-Za-z]:\\)/.test(f) ? f : String(root || '').replace(/\/$/, '') + '/' + f; return 'vscode://file' + (abs.charAt(0) === '/' ? '' : '/') + abs + ':' + frame.line;
    },
    touching: function (table, id, opts) {   // statements that name the table AND carry the id: a argument, b SQL text `<table>_id = <id>`/`id = <id>`, c a returned row of `<table>_id`/`id`. HEURISTIC: a is weak (an argument can equal an id by chance), b and c are strong; {strong:true} keeps those only
      opts = opts || {}; var t = String(table).toLowerCase(), sid = String(id), idRe = new RegExp('\\b(?:' + t + '_id|id)\\s*=\\s*' + sid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![0-9a-z_.])', 'i'), out = [];
      L.ring.forEach(function (e) {
        if (e.tables.indexOf(t) < 0) return; var rules = [], p = e.params;
        if (p != null) { var vals = Array.isArray(p) ? p : (typeof p === 'object' ? Object.keys(p).map(function (k) { return p[k]; }) : [p]); if (vals.some(function (v) { return v != null && String(v) === sid; })) rules.push('a'); }
        if (idRe.test(e.sql)) rules.push('b');
        if (e.rows && e.rows.columns) { var ci = -1; e.rows.columns.forEach(function (c, i) { var lc = String(c).toLowerCase(); if (ci < 0 && (lc === t + '_id' || lc === 'id')) ci = i; }); if (ci >= 0 && e.rows.values.some(function (r) { return r && r[ci] != null && String(r[ci]) === sid; })) rules.push('c'); }
        if (rules.length && (!opts.strong || rules.some(function (r) { return r !== 'a'; }))) out.push({ entry: e, rules: rules, strong: rules.some(function (r) { return r !== 'a'; }) });
      }); return out;
    },
    withInput: function (input, fn) { L.input.push(input); try { return fn(); } finally { L.input.pop(); } },   // the input of the ACTION the statements belong to (step 5 wires it to the kernel's actions)
    stats: function (log) {
      var bytes = 0; try { bytes = JSON.stringify(L.ring).length; } catch (e) { bytes = -1; }
      var s = { on: L.on, statements: L.total, kept: L.ring.length, dropped: L.dropped, bytes: bytes, ms_in_db: Math.round(L.msTotal * 10) / 10, classes: L.classes.length, heapMB: (typeof performance !== 'undefined' && performance.memory) ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null };
      if (log) say('stats statements=' + s.statements + ' kept=' + s.kept + ' dropped=' + s.dropped + ' bytes=' + s.bytes + ' ms_in_db=' + s.ms_in_db + ' classes=' + s.classes + ' heapMB=' + s.heapMB); return s;
    },
    _methods: METHODS
  };
  function patch(rec) { if (rec.patched) return; METHODS.forEach(function (m) { var o = rec.cls.prototype[m]; if (typeof o !== 'function') return; rec.orig[m] = o; rec.cls.prototype[m] = wrapper(m, o); }); rec.patched = true; }
  function unpatch(rec) { if (!rec.patched) return; METHODS.forEach(function (m) { if (rec.orig[m]) rec.cls.prototype[m] = rec.orig[m]; }); rec.patched = false; }
  if (typeof module !== 'undefined' && module.exports) module.exports = Lens; else root.SqlLens = Lens;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
