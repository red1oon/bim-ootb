// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_tab_context.js — what a table's current row sets for its window when the tab loads or the row changes, beside its own columns (Witness: W-ORDERTYPE-CTX).
//   Legacy: GridTab.loadDependentInfo (GridTab.java:2090-2160), called by GridTab.setCurrentRow (:2694). There the rule stands in the engine, one `if` per table; here a table REGISTERS its rule and the
//   engines ask (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §AD-ALIGN A1 / B), so no engine file names a table.
//   define(table, { sets: [context names], load(get, q) -> { context: {name: value|null}, vformat: {column: text} } | null })
//     get(column) = the row's value; q(sql, params) -> rows. null = nothing is set and the old value stays; a null VALUE removes the name (Env.setContext, Env.java:404).
(function (global) {
  'use strict';
  var ENTRIES = {};
  function define(table, entry) { ENTRIES[String(table).toLowerCase()] = entry; }
  function entryFor(table) { return ENTRIES[String(table || '').toLowerCase()] || null; }
  function names() { var o = []; Object.keys(ENTRIES).forEach(function (t) { (ENTRIES[t].sets || []).forEach(function (n) { if (o.indexOf(n) < 0) o.push(n); }); }); return o; }
  function load(table, get, q) { var e = entryFor(table); return e ? e.load(get, q) : null; }
  function rowGet(rec) { return function (col) { var lc = col.toLowerCase(), k; for (k in rec) if (k.toLowerCase() === lc) return rec[k]; return null; }; }
  // forWindow — a window's values after its tabs loaded: the shallowest row first, the tab's own last (the last one set wins, as in one window context). `store` lives as long as the window does.
  //   rows: { level: the tab's current row }
  function forWindow(store, tabs, tab, rows, q) {
    var i = (tabs || []).indexOf(tab), want = tab ? tab.tabLevel || 0 : -1, chain = [];
    for (; i >= 0 && want >= 0; i--) if ((tabs[i].tabLevel || 0) === want) { chain.unshift(tabs[i]); want--; }
    chain.forEach(function (t) {
      var rec = rows[t.tabLevel || 0], r = rec && load(t.tableName, rowGet(rec), q), k;
      if (r) for (k in r.context || {}) store[k] = r.context[k];
    });
    return store;
  }

  // row — the record as the window's context has it: a stored column that is no field of the tab never reaches the context (GridField.updateContext), so it must not hide the value set here
  //   (c_order holds an unused OrderType column). ctx: the names set, any case; isField(name) -> the tab has it as a field.
  function row(rec, ctx, isField) {
    var set = names().filter(function (n) { return (n in ctx || n.toLowerCase() in ctx) && !isField(n); }).map(function (n) { return n.toLowerCase(); }), o = {}, k; if (!rec || !set.length) return rec;
    for (k in rec) if (set.indexOf(k.toLowerCase()) < 0) o[k] = rec[k];
    return o;
  }

  // GridTab.java:2092-2124 "Load Order Type from C_DocTypeTarget_ID"
  define('C_Order', { sets: ['OrderType'], load: function (get, q) {
    var target = Number(get('C_DocTypeTarget_ID')) || 0; if (target === 0) return null;
    var r = q('SELECT docsubtypeso AS t FROM c_doctype WHERE c_doctype_id=?', [target])[0];
    return r ? { context: { OrderType: r.t } } : null;
  } });
  // GridTab.java:2126-2152 "Set the Phone Format on BPartnerLocation based on Country": a property of the fields, not a context value
  define('C_BPartner_Location', { sets: [], load: function (get, q) {
    var loc = get('C_Location_ID'), r = loc == null || loc === '' ? null : q('SELECT c.expressionphone AS f FROM c_country c, c_location l WHERE c.c_country_id=l.c_country_id AND l.c_location_id=?', [Number(loc)])[0], f = r ? r.f : null;
    return { vformat: { Phone: f, Phone2: f, Fax: f } };
  } });

  var API = { define: define, entryFor: entryFor, names: names, load: load, row: row, forWindow: forWindow, ENTRIES: ENTRIES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdTabContext = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
