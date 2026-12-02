// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - recalc.js: after a cell is edited, WHICH formulas depend on it and what their fresh cached values are (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.2 R5-R7). Pure planning: it reads a sheet view
//   (sheetread.js), evaluates with calc.js, and returns a PLAN; the page hands the plan to the in-place engine (xlsx_patch.js `recache` edits). Nothing is written here.
// Dependents are found transitively on the edited sheet from every formula's references (single cells and ranges), and, by name, on the other sheets that mention the edited sheet, through defined names and Excel-table
//   references that point at it. A dependent whose formula is inside the calc.js subset gets a fresh value; every other dependent (and everything that depends on one of those) is reported STALE with its reason and keeps the
//   file's cached value. NOT followed (stated, not hidden): INDIRECT/OFFSET targets, references through a sheet that never names the edited sheet. fullCalcOnLoad stays set by the engine, so the opening app recalculates all of it.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./calc.js'), require('./sheetread.js'), require('./xlsx_patch.js')); else root.XlsRecalc = factory(root.XlsCalc, root.SheetRead, root.XlsxPatch); })(typeof self !== 'undefined' ? self : this, function (CALC, SR, XP) {
  'use strict';
  var R = {}, U = XP._u;
  function key(r, c) { return r * 16385 + c; }
  function addr(r, c) { return CALC.colLetters(c) + r; }
  function same(a, b) { return a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b))); }
  function valueOfCell(c) { return !c || c.v === null || c.v === undefined ? null : c.v; }

  // graph of one sheet: every formula, parsed once, with its references indexed
  function graph(view, overrides) {
    var items = [], single = new Map(), ranges = [], byKey = new Map();
    function add(r, c, text, dr, dc, cached, fx) {
      var P = CALC.parse(text, { dr: dr, dc: dc }), it = { r: r, c: c, P: P, text: text, cached: cached, fx: fx, idx: items.length, sub: CALC.inSubset(P) };
      if (fx && (fx.array || fx.dataTable)) it.sub = { in: false, why: ['array-formula'] };
      if (fx && fx.orphan) it.sub = { in: false, why: ['orphan-shared'] };
      items.push(it); byKey.set(key(r, c), it);
      P.refs.forEach(function (q) { if (q.sheet && q.sheet.toLowerCase() !== view.name.toLowerCase()) return; if (q.r1 === q.r2 && q.c1 === q.c2) { var k = key(q.r1, q.c1), a = single.get(k); if (a) a.push(it.idx); else single.set(k, [it.idx]); } else ranges.push({ q: q, idx: it.idx }); });
    }
    view.formulas(function (c) { if (overrides && overrides.has(key(c.r, c.c))) return; add(c.r, c.c, c.f, c.fx && c.fx.dr || 0, c.fx && c.fx.dc || 0, valueOfCell(c), c.fx); });
    if (overrides) overrides.forEach(function (o, k) { if (o.f !== null && o.f !== undefined) add(o.r, o.c, o.f, 0, 0, o.cached === undefined ? null : o.cached, null); });
    return { items: items, single: single, ranges: ranges, byKey: byKey, dependentsOf: function (r, c) { var out = [], a = single.get(key(r, c)); if (a) out = out.concat(a); ranges.forEach(function (x) { if (CALC.refCovers(x.q, r, c)) out.push(x.idx); }); return out; } };
  }

  // plan(book, sheetIndex, edits:[{r, c, value (typed: number|string|boolean|null) | formula (text without '=')}]) ->
  //   { updates:[{r,c,cell,value}], own:{ 'A1': value|undefined }, stale:[{sheet,cell,why}], recalculated:n, ms }
  R.plan = function (book, si, edits, opt) {
    var t0 = Date.now(), view = book.view(si), sheetName = view.name, overrides = new Map();
    edits.forEach(function (e) { overrides.set(key(e.r, e.c), { r: e.r, c: e.c, v: e.formula !== undefined ? null : e.value, f: e.formula !== undefined ? e.formula : null }); });
    var G = graph(view, overrides), D = new Map(), queue = [], stale = [];
    // the dependents of every edited cell, transitively (an edited formula cell is itself evaluated below)
    edits.forEach(function (e) { if (e.formula !== undefined) { var it = G.byKey.get(key(e.r, e.c)); if (it && !D.has(it.idx)) { D.set(it.idx, true); queue.push(it); } } queue.push({ r: e.r, c: e.c, root: true }); });
    var head = 0; while (head < queue.length) { var q = queue[head++]; G.dependentsOf(q.r, q.c).forEach(function (i) { if (!D.has(i)) { D.set(i, true); queue.push(G.items[i]); } }); }
    // evaluation with memo; stale propagates
    var memo = new Map(), state = new Map(), tainted = false;
    function staleItem(it, why) { it.stale = why; state.set(it.idx, 2); memo.set(it.idx, it.cached); }
    function cellValue(r, c) {
      var k = key(r, c), ov = overrides.get(k);
      if (ov && ov.f === null) return ov.v;
      var it = G.byKey.get(k);
      if (it && D.has(it.idx)) { var v = evalItem(it); if (it.stale) tainted = true; return v; }
      if (it) return it.cached;
      return valueOfCell(view.cell(r, c));
    }
    var model = { cell: cellValue, each: function (r1, c1, r2, c2, fn) {
      var seen = new Set();
      view.each(r1, c1, r2, c2, function (x, r, c) { seen.add(key(r, c)); var ov = overrides.get(key(r, c)); if (ov && ov.f === null && (ov.v === null)) return; fn(cellValue(r, c), r, c); });
      overrides.forEach(function (o, k) { if (!seen.has(k) && o.r >= r1 && o.r <= r2 && o.c >= c1 && o.c <= c2) { var v = cellValue(o.r, o.c); if (v !== null) fn(v, o.r, o.c); } });
    } };
    function evalItem(it) {
      var st = state.get(it.idx); if (st === 2) return memo.get(it.idx); if (st === 1) { staleItem(it, 'circular reference'); tainted = true; return it.cached; }
      if (!it.sub.in) { staleItem(it, it.sub.why[0]); return it.cached; }
      state.set(it.idx, 1); var saved = tainted; tainted = false; var v;
      try { v = CALC.evaluate(it.P.ast, model); } catch (e) { v = null; tainted = true; }
      if (tainted && !it.stale) it.stale = 'depends on a formula this page cannot recalculate';
      if (it.stale) v = it.cached; tainted = saved || !!it.stale; state.set(it.idx, 2); memo.set(it.idx, v); return v;
    }
    var updates = [], own = Object.create(null), recalculated = 0, edited = new Set(edits.map(function (e) { return key(e.r, e.c); }));
    G.items.forEach(function (it) { if (!D.has(it.idx)) return; var v = evalItem(it); var isOwn = edited.has(key(it.r, it.c));
      if (it.stale) { stale.push({ sheet: sheetName, cell: addr(it.r, it.c), why: it.stale }); if (isOwn) own[addr(it.r, it.c)] = undefined; return; }
      if (isOwn) { own[addr(it.r, it.c)] = v; return; }
      recalculated++; if (!same(v, it.cached) || typeof v !== typeof it.cached) updates.push({ r: it.r, c: it.c, cell: addr(it.r, it.c), value: v, before: it.cached });
    });
    // other sheets: by name (a formula that mentions the edited sheet), defined names, table references
    var changedCells = []; edits.forEach(function (e) { changedCells.push([e.r, e.c]); }); updates.forEach(function (u) { changedCells.push([u.r, u.c]); });
    var nameRanges = Object.create(null), tableRanges = Object.create(null);
    var wb = book.P.wb, dre = /<(?:\w+:)?definedName\b([^>]*)>([^<]*)<\/(?:\w+:)?definedName>/g, dm;
    while ((dm = dre.exec(wb))) { var da = U.attrs('<n ' + dm[1]), refs = CALC.scanRefs(U.unesc(dm[2])).filter(function (q) { return (q.sheet && q.sheet.toLowerCase() === sheetName.toLowerCase()) || (q.sheet === null && da.localSheetId !== undefined && Number(da.localSheetId) === si); }); if (refs.length) nameRanges[(da.name || '').toLowerCase()] = refs; }
    var rel = view.part.replace(/([^/]+)$/, '_rels/$1.rels');
    U.relsOf(book.z, rel).forEach(function (r) { if (/\/table$/.test(r.type) && r.mode !== 'External') { var tp = U.resolve(view.part, r.target), tb = XP._partBytes(book.z, tp); if (tb) { var tm = /<(?:\w+:)?table\b[^>]*>/.exec(U.bin(tb)); if (tm) { var ta = U.attrs(tm[0]), rg = U.parseRange(ta.ref); if (rg) { tableRanges[(ta.displayName || ta.name || '').toLowerCase() + '['] = { r1: rg.r1, c1: rg.c1, r2: rg.r2, c2: rg.c2 }; } } } } });
    function touchesNames(P) { return P.names.some(function (n) { var nl = n.toLowerCase(); if (tableRanges[nl]) return changedCells.some(function (cc) { return CALC.refCovers(tableRanges[nl], cc[0], cc[1]); }); var rr = nameRanges[nl]; return rr && changedCells.some(function (cc) { return rr.some(function (q) { return CALC.refCovers(q, cc[0], cc[1]); }); }); }); }
    var nameBin = U.utf8bin ? null : null, mention = new RegExp('(?:^|[^A-Za-z0-9_.])(?:' + sheetName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "|'" + sheetName.replace(/'/g, "''").replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "')!");
    book.sheets.forEach(function (sh, i) {
      if (i === si || sh.kind !== 'worksheet' || !sh.part || !book.z.by[sh.part] || book.z.by[sh.part].usize > XP.LIMITS.sheetBytes) return;
      var v2 = book.view(i), hit = [], any = false;
      v2.formulas(function (c) { var P = CALC.parse(c.f, { dr: c.fx && c.fx.dr || 0, dc: c.fx && c.fx.dc || 0 }), dep = false;
        P.refs.forEach(function (q) { if (q.sheet && q.sheet.toLowerCase() === sheetName.toLowerCase() && changedCells.some(function (cc) { return CALC.refCovers(q, cc[0], cc[1]); })) dep = true; });
        if (!dep && touchesNames(P)) dep = true; if (dep) hit.push({ r: c.r, c: c.c, why: 'uses a cell on ' + sheetName + ' (another sheet)' }); });
      if (!hit.length) return;
      var G2 = graph(v2, null), seen = new Set(), q2 = hit.slice(), h2 = 0; hit.forEach(function (x) { seen.add(key(x.r, x.c)); });
      while (h2 < q2.length) { var x = q2[h2++]; G2.dependentsOf(x.r, x.c).forEach(function (ix) { var it = G2.items[ix], k = key(it.r, it.c); if (!seen.has(k)) { seen.add(k); q2.push({ r: it.r, c: it.c, why: 'depends on a stale formula on ' + v2.name }); } }); }
      q2.forEach(function (x) { stale.push({ sheet: v2.name, cell: addr(x.r, x.c), why: x.why }); });
    });
    // same-sheet formulas that reach the edit through a defined name or a table reference
    G.items.forEach(function (it) { if (D.has(it.idx) || edited.has(key(it.r, it.c))) return; if (touchesNames(it.P)) { stale.push({ sheet: sheetName, cell: addr(it.r, it.c), why: 'uses a name or table that covers the edited cell' }); } });
    var out = { updates: updates, own: own, stale: stale, recalculated: recalculated, dependents: D.size, ms: Date.now() - t0 };
    if (opt && opt.log) opt.log('§XLS-RECALC edited=' + edits.length + ' dependents=' + D.size + ' recalculated=' + recalculated + ' updated=' + updates.length + ' stale=' + stale.length + ' formulasOnSheet=' + G.items.length + ' ms=' + out.ms);
    return out;
  };
  R.graph = graph;
  return R;
});
