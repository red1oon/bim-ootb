// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SEED-EQUAL (bim-compiler prompts/SQLiteIDEMPIERE.md §LF-WINDOWS-OFF; witness erp/tests/witness_seed_equal_overlay.js - READ THE LOG: §SEED_EQUAL lines).
//   Cells where the shipped seed differs from legacy's dictionary, set to legacy's value. A boot OVERLAY, idempotent, NOT in the hashed patches (Team base hash unchanged; every device computes
//   the same result - same reason as ad_taxcat_overlay.js). One statement per finding, each with where legacy's value was read. Literal table names (the table contract reads them).
(function (global) {
  'use strict';
  function log(m) { try { console.log(m); } catch (e) {} }
  // { name, table, pending (how many cells still differ), run (the UPDATE), of (cells the finding covers) }
  var FIXES = [
    // Subscription 316, Payroll Concept Catalog 53036, Payroll Movement 53042: AD_Window.IsActive = 'N' in legacy (pilot read 2026-12-23; bridge witness_lf_parity "ad_window changed_cells=3").
    //   The loader already reads only an active window (ad_parser.js getWindow, as GridWindowVO.create), so with the cell right these three no longer open here either.
    { name: 'ad_window.isactive', table: 'ad_window', of: 3,
      pending: "SELECT COUNT(*) FROM ad_window WHERE ad_window_id IN (316,53036,53042) AND isactive<>'N'",
      run: "UPDATE ad_window SET isactive='N' WHERE ad_window_id IN (316,53036,53042) AND isactive<>'N'" }
  ];
  // G11 (§G11, witness erp/tests/witness_g11_notnull.js): a cell the seed left NULL in a column legacy declares NOT NULL gets legacy's value. No table is named here: the lists decide.
  //   ad_ddl_notnull.js = legacy's NOT NULL columns; ad_notnull_rows.js (generated, patches/build_notnull_overlay.py) = the DEFAULTs ad_ddl_default lacks + the seed's rows as legacy holds them.
  //   A cell neither gives stays NULL (the witness lists it): a DEFAULT now() is the moment of an insert the seed did not record. Only NULL cells change.
  var NODE = typeof module !== 'undefined' && !!module.exports;
  function rowsData() { return global.AD_NOTNULL_ROWS || (NODE ? require('./ad_notnull_rows.js') : null); }   // the literal require: erp_cli.js overlayFiles() reads it to key its kept image
  function notNullColumns() { return global.AD_DDL_NOTNULL || (NODE ? require('./ad_ddl_notnull.js') : null); }
  function num(v) { return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v; }   // as model_layer.js ddlDefaults reads ad_ddl_default
  function rowsOf(db, sql) { var r = db.exec(sql); return r.length ? r[0].values : []; }
  // the missing DEFAULTs go into ad_ddl_default, so a record a user saves gets them too (Trx.insert, _fillDdlDefaults: PO.saveNew leaves a null column out, the DEFAULT fills it). Returns { added, by: table -> { column: default } }.
  function addDefaults(db, D) {
    var by = {}, added = 0, st;
    rowsOf(db, 'SELECT lower(tablename), lower(columnname), defaultvalue FROM ad_ddl_default').forEach(function (r) { (by[r[0]] = by[r[0]] || {})[r[1]] = r[2]; });
    st = db.prepare('INSERT INTO ad_ddl_default (tablename, columnname, defaultvalue) VALUES (?,?,?)');
    Object.keys(D).forEach(function (t) { D[t].split('|').forEach(function (g) { var i = g.lastIndexOf(':'), v = g.slice(0, i); g.slice(i + 1).split(',').forEach(function (c) { var b = by[t] = by[t] || {}; if (b[c] == null) { b[c] = v; st.run([t, c, v]); added++; } }); }); });
    st.free(); return { added: added, by: by };
  }
  function fromLegacyRows(db, rows, skip) {
    var n = 0;
    rows.forEach(function (d) {
      var cs = d.columns, use = cs.filter(function (c) { return !skip(d.table, c); }), prev = [];
      if (!use.length || !rowsOf(db, 'SELECT 1 FROM "' + d.table + '" WHERE ' + use.map(function (c) { return '"' + c + '" IS NULL'; }).join(' OR ') + ' LIMIT 1').length) return;
      var st = db.prepare('UPDATE "' + d.table + '" SET ' + use.map(function (c) { return '"' + c + '"=COALESCE("' + c + '",?)'; }).join(',') + ' WHERE "' + d.key + '" BETWEEN ? AND ? AND (' + use.map(function (c) { return '"' + c + '" IS NULL'; }).join(' OR ') + ')');
      d.sets.forEach(function (s) {
        var v = prev = cs.map(function (c, i) { return s[0][i] === '' || s[0][i] === undefined ? prev[i] : s[0][i]; }), vals = use.map(function (c) { return v[cs.indexOf(c)]; });
        s.slice(1).forEach(function (k) { st.run(vals.concat(Array.isArray(k) ? k : [k, k])); n += db.getRowsModified(); });
      });
      st.free();
    });
    return n;
  }
  function fromDefaults(db, NN, by, skip) {
    var n = 0;
    rowsOf(db, "SELECT lower(name) FROM sqlite_master WHERE type='table'").forEach(function (r) {
      var t = r[0], dd = by[t], have = {}; if (!NN[t] || !dd || !rowsOf(db, 'SELECT 1 FROM "' + t + '" LIMIT 1').length) return;
      rowsOf(db, 'PRAGMA table_info("' + t + '")').forEach(function (c) { have[String(c[1]).toLowerCase()] = 1; });
      var cs = NN[t].split(',').filter(function (c) { return c.slice(-1) === '*'; }).map(function (c) { return c.slice(0, -1); }).filter(function (c) { return have[c] && dd[c] != null && !skip(t, c); }); if (!cs.length) return;
      var any = cs.map(function (c) { return '"' + c + '" IS NULL'; }).join(' OR ');
      db.run('UPDATE "' + t + '" SET ' + cs.map(function (c) { return '"' + c + '"=COALESCE("' + c + '",?)'; }).join(',') + ' WHERE ' + any, cs.map(function (c) { return num(dd[c]); })); n += db.getRowsModified();
    });
    return n;
  }
  // notNull(db, opts) - opts.skip (witness only) = { 'table.column': 1 } kept out. Returns { defaults_added, rows_from_legacy, rows_from_default, ms }.
  function notNull(db, opts) {
    var t0 = Date.now(), R = rowsData(), NN = notNullColumns(), skip = function (t, c) { return !!(opts && opts.skip && opts.skip[t + '.' + c]); };
    if (!R || !NN || !rowsOf(db, "SELECT 1 FROM sqlite_master WHERE name='ad_ddl_default'").length) { log('§SEED_NOTNULL none (rows=' + !!R + ' list=' + !!NN + ', or no ad_ddl_default on this host)'); return { defaults_added: 0, rows_from_legacy: 0, rows_from_default: 0, ms: 0 }; }
    db.run('SAVEPOINT g11');
    try { var d = addDefaults(db, R.defaults), a = fromLegacyRows(db, R.rows, skip), b = fromDefaults(db, NN, d.by, skip); db.run('RELEASE g11'); } catch (e) { db.run('ROLLBACK TO g11'); db.run('RELEASE g11'); throw e; }
    var out = { defaults_added: d.added, rows_from_legacy: a, rows_from_default: b, ms: Date.now() - t0 };
    log('§SEED_NOTNULL ensure defaults_added=' + d.added + ' rows_from_legacy=' + a + ' rows_from_default=' + b + ' ms=' + out.ms + " (NULL in columns legacy declares NOT NULL, set to legacy's row or its DEFAULT; boot overlay, outside the team base hash)");
    return out;
  }
  // ensure(db, opts) - a sql.js Database. opts.breakIt (witness only) skips every statement. Returns { set, left, of, ms, notnull }.
  function ensure(db, opts) {
    var t0 = Date.now(), set = 0, left = 0, of = 0, parts = [], one = function (sql) { var r = db.exec(sql); return r.length ? Number(r[0].values[0][0]) : 0; };
    FIXES.forEach(function (f) {
      of += f.of;
      try { if (!db.exec('PRAGMA table_info(' + f.table + ')').length) { parts.push(f.name + ':no-table'); return; } } catch (e) { parts.push(f.name + ':no-table'); return; }
      var before = one(f.pending);
      if (before && !(opts && opts.breakIt)) db.run(f.run);
      var after = one(f.pending); set += before - after; left += after; parts.push(f.name + ':' + (before - after) + '/' + f.of);
    });
    var out = { set: set, left: left, of: of, ms: Date.now() - t0 };
    log('§SEED_EQUAL_OVERLAY ensure set=' + set + ' left=' + left + ' of=' + of + ' ms=' + out.ms + ' [' + parts.join(' ') + "] (seed cells brought to legacy's dictionary value; boot overlay, outside the team base hash)");
    // the rows an old run of the Ninja stage left in the seed (retired, IsActive='N'): completed by the stage's own writer, before the DEFAULTs, because a class's first value is not always the DEFAULT (W-NINJA-ROWS R5)
    var NS = global.NinjaStage || (NODE ? require('./ninja_stage.js') : null);
    if (NS && NS.completeSeedRows && !(opts && opts.breakIt)) { var t1 = Date.now(), n = NS.completeSeedRows(db); log('§SEED_STAGED_ROWS cells=' + n + ' ms=' + (Date.now() - t1)); }
    if (!(opts && opts.breakIt)) out.notnull = API.notNull(db, opts);
    return out;
  }
  var API = { ensure: ensure, notNull: notNull, FIXES: FIXES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdSeedEqualOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
