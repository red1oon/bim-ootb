// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// sqlite_min.js - the MINIMUM set of pages an edit of one row must change, and an explanation of every EXTRA page that changed. Measurement support for bim-compiler prompts/SQL_LOCAL_EDITOR.md §S1/§S4
//   (witness sql/tests/witness_sqlite_edit.js, corpus sql/tests/corpus_sqlite_measure.js). Built on sqlite_pages.js; reads the OLD and the NEW file, never writes.
// required pages = the table leaf cell's page (old and/or new) + the page of each index entry of that row whose content changed (set), appeared (insert) or vanished (delete).
// extra pages are explained by: page1 (header), new-page (file grew), freelist, ptrmap, path (an ancestor of a required page: the tree rebalanced), sibling (same parent as a required page: cells moved to a neighbour),
//   overflow (of the edited cell), other-tree:<name> (a different b-tree: trigger / foreign-key action / sqlite_sequence / history table), same-tree-other (same b-tree, not path/sibling) - the last is the one that is NOT explained.
(function (global) {
  'use strict';
  var P = typeof module !== 'undefined' && module.exports ? require('./sqlite_pages.js') : global.SqlitePages;
  function sameRec(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) { var x = a[i], y = b[i]; if (x instanceof Uint8Array && y instanceof Uint8Array) { if (x.length !== y.length || x.some(function (v, j) { return v !== y[j]; })) return false; } else if (x !== y) return false; } return true; }
  function eqv(x, y) { return x instanceof Uint8Array && y instanceof Uint8Array ? x.length === y.length && x.every(function (v, j) { return v === y[j]; }) : x === y; }

  function indexCols(sql) {   // the plain column names of a CREATE INDEX statement (expressions are not resolved)
    var a = (sql || '').indexOf('('), b = (sql || '').indexOf(')', a); return a < 0 ? [] : sql.slice(a + 1, b).split(',').map(function (t) { return t.trim().replace(/^["`\[]|["`\]]$/g, '').split(/\s+/)[0].replace(/^["`\[]|["`\]]$/g, ''); });
  }
  // spec: { table, kind:'set'|'insert'|'delete', rowid (rowid tables) | pk:[values in pk-column order] (WITHOUT ROWID), withoutRowid, nPk }
  function required(a, b, spec) {
    var da = P.Doc(a), db = P.Doc(b), sa = P.schema(da), sb = P.schema(db), req = {}, ovf = {}, notes = [];
    var ta = sa.filter(function (r) { return r.type === 'table' && r.name === spec.table; })[0], tb = sb.filter(function (r) { return r.type === 'table' && r.name === spec.table; })[0];
    if (!ta && !tb) return { error: 'table not found' };
    function find(d, root, old) {
      if (!root) return null;
      if (!spec.withoutRowid) { var r = P.rowLeaf(d, root, spec.rowid); return r ? { pno: r.pno, overflow: r.cell.overflow, rec: null } : null; }
      var e = P.indexEntries(d, root, function (rec) { for (var i = 0; i < spec.pk.length; i++) if (!eqv(rec[i], spec.pk[i])) return false; return true; })[0];
      return e ? { pno: e.pno, overflow: e.overflow, rec: e.rec } : null;
    }
    var oa = spec.kind === 'insert' ? null : find(da, ta && ta.rootpage), ob = spec.kind === 'delete' ? null : find(db, tb && tb.rootpage);
    if (spec.kind !== 'insert' && !oa) notes.push('row not found in the old file'); if (spec.kind !== 'delete' && !ob) notes.push('row not found in the new file');
    var anyOf = [];   // a cell with an overflow chain: the edit may land entirely in an overflow page (the leaf then keeps its bytes), so the requirement is ANY ONE page of the cell's chain
    [oa, ob].forEach(function (o) { if (o) { if (o.overflow.length) { anyOf.push(o.pno); o.overflow.forEach(function (p) { anyOf.push(p); ovf[p] = 1; }); } else req[o.pno] = 'table'; } });
    var idxA = sa.filter(function (r) { return r.type === 'index' && r.tbl_name === spec.table && r.rootpage > 0; }), idxB = sb.filter(function (r) { return r.type === 'index' && r.tbl_name === spec.table && r.rootpage > 0; });
    if (!spec.withoutRowid) {
      var pred = function (rec) { return eqv(rec[rec.length - 1], spec.rowid); };
      idxB.forEach(function (ib) {
        var ia = idxA.filter(function (x) { return x.name === ib.name; })[0], ea = spec.kind === 'insert' || !ia ? null : P.indexEntries(da, ia.rootpage, pred)[0], eb = spec.kind === 'delete' ? null : P.indexEntries(db, ib.rootpage, pred)[0];
        if (ea && eb && sameRec(ea.rec, eb.rec)) return;               // the entry did not change: its page is not required
        if (ea) { req[ea.pno] = 'index:' + ib.name; ea.overflow.forEach(function (p) { ovf[p] = 1; }); } if (eb) { req[eb.pno] = 'index:' + ib.name; eb.overflow.forEach(function (p) { ovf[p] = 1; }); }
      });
    } else {   // WITHOUT ROWID: a secondary index entry is [index columns..., the primary-key columns NOT already among them]; matched by those trailing fields
      idxB.forEach(function (ib) {
        var ia = idxA.filter(function (x) { return x.name === ib.name; })[0], cols = indexCols(ib.sql), tr = [], i;
        for (i = 0; i < spec.pkNames.length; i++) if (cols.indexOf(spec.pkNames[i]) < 0) tr.push(spec.pk[i]);
        if (!tr.length) { notes.push('index ' + ib.name + ' holds every key column: its entry page is not computed'); return; }
        var pred = function (rec) { for (var j = 0; j < tr.length; j++) if (!eqv(rec[rec.length - tr.length + j], tr[j])) return false; return true; };
        var ea = spec.kind === 'insert' || !ia ? null : P.indexEntries(da, ia.rootpage, pred), eb = spec.kind === 'delete' ? null : P.indexEntries(db, ib.rootpage, pred);
        ea = ea && ea[0]; eb = eb && eb[0]; if (ea && eb && sameRec(ea.rec, eb.rec)) return;
        if (ea) req[ea.pno] = 'index:' + ib.name; if (eb) req[eb.pno] = 'index:' + ib.name;
      });
    }
    return { required: Object.keys(req).map(Number).sort(function (x, y) { return x - y; }), requiredWhy: req, anyOf: anyOf, overflow: Object.keys(ovf).map(Number), notes: notes, treesTouched: [spec.table].concat(idxB.map(function (i) { return i.name; })) };
  }

  // explain(a, b, changedPages, req, ctx) -> { required: n of the minimum that DID change, missing:[pnos required but unchanged], extra:{category:count}, unexplained:[pnos], total }
  //   ctx: { allowOtherTrees: why other b-trees may legitimately change ('trigger'|'foreign-key'|'autoincrement'|'history'|...) or '' }
  function explain(a, b, changed, rq, ctx) {
    ctx = ctx || {};
    var da = P.Doc(a), db = P.Doc(b), ma = P.map(da), mb = P.map(db), reqSet = {}; rq.required.forEach(function (p) { reqSet[p] = 1; });
    var path = {}, sib = {}, ovf = {}; rq.overflow.forEach(function (p) { ovf[p] = 1; });
    [[ma, da], [mb, db]].forEach(function (mm) { var m = mm[0]; rq.required.concat(rq.anyOf || []).forEach(function (p) { var e = m.pages[p]; if (!e || e.kind === 'overflow' && !m.pages[e.parent]) return; if (e.kind === 'overflow') e = m.pages[e.parent]; if (!e) return; var q = e.parent, g = 0, chain = [p]; while (q && g++ < 64) { path[q] = 1; chain.push(q); q = m.pages[q] && m.pages[q].parent; } chain.forEach(function (c) { var ec = m.pages[c]; if (ec && ec.parent) for (var i = 1; i < m.pages.length; i++) if (m.pages[i] && m.pages[i].parent === ec.parent && m.pages[i].root === ec.root) sib[i] = 1; }); }); });   // balance cascades: neighbours of the leaf AND of each ancestor
    var trees = {}; rq.treesTouched.forEach(function (n) { trees[n] = 1; });
    var out = { required: 0, missing: [], extra: {}, unexplained: [], total: changed.length }, anySet = {}; (rq.anyOf || []).forEach(function (p) { anySet[p] = 1; });
    rq.required.forEach(function (p) { if (changed.indexOf(p) < 0) out.missing.push(p); });
    if (rq.anyOf && rq.anyOf.length && !rq.anyOf.some(function (p) { return changed.indexOf(p) >= 0; })) out.missing.push('any-of-overflow-cell');
    changed.forEach(function (p) {
      var cat;
      if (reqSet[p]) { out.required++; return; }
      if (anySet[p]) { out.extra['cell-or-overflow'] = (out.extra['cell-or-overflow'] || 0) + 1; return; }
      var ea = ma.pages[p], eb = mb.pages[p], kinds = [ea && ea.kind, eb && eb.kind].join(' ');
      if (p === 1) cat = 'page1';
      else if (p > da.n) cat = 'new-page';
      else if (/freelist/.test(kinds)) cat = 'freelist';
      else if (/ptrmap/.test(kinds)) cat = 'ptrmap';
      else if (ovf[p]) cat = 'overflow';
      else if (path[p]) cat = 'path';
      else if (sib[p]) cat = 'sibling';
      else {
        var own = (eb && eb.owner) || (ea && ea.owner);
        if (own && trees[own]) cat = 'same-tree-other';
        else if (/overflow/.test(kinds)) cat = 'overflow-other';
        else cat = 'other-tree:' + (own || '?');
      }
      out.extra[cat] = (out.extra[cat] || 0) + 1;
      if (cat === 'same-tree-other' || cat === 'overflow-other' || (/^other-tree/.test(cat) && !ctx.allowOtherTrees)) out.unexplained.push(p);
    });
    return out;
  }
  var api = { required: required, explain: explain };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else global.SqliteMin = api;
})(typeof window !== 'undefined' ? window : this);
