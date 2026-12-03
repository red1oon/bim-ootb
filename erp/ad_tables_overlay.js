// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — ad_tables_overlay.js: the physical tables the DICTIONARY names but the seed does not carry, as ONE generic device-local BOOT OVERLAY (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §NOTABLE-DDL SPEC).
//   Witness: erp/tests/witness_ad_tables_overlay.js (W-AD-TABLES). READ THE LOG: §AD_TABLES lines; the exit code is not the evidence.
// GAP (measured 2026-12-03): erp/ad_seed.db holds AD_Table / AD_Column for 1,003 tables (158 views) but physical tables for 378: 468 non-view tables had NO table, so 90 menu windows (Cost Center, Department, ...)
//   could only say "its table is not in this seed" where legacy shows an empty grid (TWIN CARDINAL RULE).
// DESIGN: exactly like ad_rule.js / ad_import_tables.js (the precedent: idempotent, outside the team base hash - appending DDL to a patch would make every existing team 'base-mismatch' - no clock, no random), but
//   NOT a hand list (AD-LAYER LAW): for each active non-view AD_Table with no physical table, CREATE TABLE IF NOT EXISTS with its active AD_Column rows that have no ColumnSQL (virtual columns are not stored), in
//   AD_Column_ID order, typed by AFFINITY[AD_Reference]: the majority affinity of that reference over the tables the seed ALREADY has (extracted, the witness re-derives it: a drift fails it). A column of the legacy
//   list (ad_ddl_notnull.js) that the dictionary does not carry, or a reference the seed never used, is created UNTYPED (SQLite's BLOB affinity stores what it is given: no invented coercion). No constraint,
//   no default (NOT NULL stays the model layer's ad_ddl_notnull). Every existing table is skipped, so the hand-DDL overlays keep their own shape. Tables are created EMPTY, as legacy before any record exists.
(function (global) {
  'use strict';
  // AD_Reference_ID -> T (TEXT) | N (NUMERIC) | B (BLOB): the majority over the 377 physical tables the seed already has (§NOTABLE-DDL SPEC; re-derived by W-AD-TABLES TB4)
  var AFFINITY = {"10":"T","11":"N","12":"N","13":"N","14":"T","15":"T","16":"T","17":"T","18":"N","19":"N","20":"T","21":"N","22":"N","23":"B","24":"T","25":"N","27":"T","28":"T","29":"N","30":"N","31":"N","32":"N","33":"N","34":"T","35":"N","36":"T","37":"N","38":"T","39":"T","40":"T","200012":"T","200133":"T","200135":"T","200162":"T","200202":"N","200231":"T","200234":"T","200235":"T","200240":"T","200267":"T"};
  var NAME = { T: 'TEXT', N: 'NUMERIC', B: 'BLOB' }, SAFE = /^[a-z_][a-z0-9_]*$/;
  function log(s) { try { if (typeof console !== 'undefined') console.log(s); } catch (e) { /* logging never breaks a boot */ } }
  function rows(db, sql) { var r = db.exec(sql); if (!r.length) return []; return r[0].values; }
  function legacyList() { try { return global.AD_DDL_NOTNULL || (typeof require === 'function' ? require('./ad_ddl_notnull.js') : null) || {}; } catch (e) { return {}; } }
  // plan(db) -> [{ table, ddl, cols, untyped }]: what ensure would create (pure read; the witness judges it against the physical tables)
  function plan(db) {
    var have = {}; rows(db, "SELECT lower(name) FROM sqlite_master WHERE type='table'").forEach(function (r) { have[r[0]] = 1; });
    var L = legacyList(), out = [], cols = {};
    rows(db, "SELECT ad_table_id, lower(columnname), ad_reference_id FROM ad_column WHERE isactive='Y' AND columnsql IS NULL ORDER BY ad_table_id, ad_column_id").forEach(function (r) { (cols[r[0]] = cols[r[0]] || []).push([r[1], r[2]]); });
    rows(db, "SELECT ad_table_id, lower(tablename) FROM ad_table WHERE isactive='Y' AND isview='N' ORDER BY ad_table_id").forEach(function (t) {
      var tn = t[1]; if (have[tn] || !SAFE.test(tn)) return;
      var defs = [], seen = {}, untyped = 0;
      (cols[t[0]] || []).forEach(function (c) { var n = c[0]; if (!SAFE.test(n) || seen[n]) return; seen[n] = 1; var a = AFFINITY[String(c[1])]; if (!a) untyped++; defs.push('"' + n + '"' + (a ? ' ' + NAME[a] : '')); });
      String(L[tn] || '').split(',').forEach(function (n) { n = n.replace(/\*$/, ''); if (n && SAFE.test(n) && !seen[n]) { seen[n] = 1; untyped++; defs.push('"' + n + '"'); } });
      if (defs.length) out.push({ table: tn, ddl: 'CREATE TABLE IF NOT EXISTS "' + tn + '" (' + defs.join(', ') + ')', cols: defs.length, untyped: untyped });
    });
    return out;
  }
  // ensure(db) - idempotent boot overlay (a sql.js Database). Returns the number of tables it created (0 when every dictionary table is already there).
  function ensure(db) {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0, p = plan(db), cols = 0, untyped = 0;
    if (p.length) { db.run('BEGIN'); try { p.forEach(function (x) { db.run(x.ddl); cols += x.cols; untyped += x.untyped; }); db.run('COMMIT'); } catch (e) { try { db.run('ROLLBACK'); } catch (e2) { /* none open */ } throw e; } }
    log('§AD_TABLES ensure created=' + p.length + ' cols=' + cols + ' untyped_cols=' + untyped + ' ms=' + Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0) - t0) + ' (the dictionary\'s tables with no physical table, created EMPTY; boot overlay, outside the team base hash)');
    return p.length;
  }
  var api = { ensure: ensure, plan: plan, AFFINITY: AFFINITY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else global.AdTablesOverlay = api;
})(typeof window !== 'undefined' ? window : globalThis);
