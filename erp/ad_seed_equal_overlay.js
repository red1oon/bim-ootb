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
  //   A cell no source gives stays NULL (the witness lists it): a DEFAULT now() is the moment of an insert the seed did not record. Only NULL cells change.
  var NODE = typeof module !== 'undefined' && !!module.exports;
  function rowsData() { return global.AD_NOTNULL_ROWS || (NODE ? require('./ad_notnull_rows.js') : null); }   // the literal require: erp_cli.js overlayFiles() reads it to key its kept image
  function notNullColumns() { return global.AD_DDL_NOTNULL || (NODE ? require('./ad_ddl_notnull.js') : null); }
  function num(v) { return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v; }   // as model_layer.js ddlDefaults reads ad_ddl_default
  function rowsOf(db, sql) { var r = db.exec(sql); return r.length ? r[0].values : []; }
  function pick(db, t, what, where) { return rowsOf(db, 'SELECT ' + what + ' FROM "' + t + '" WHERE ' + where + ' LIMIT 1'); }   // one row of a table the lists name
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
      if (!use.length || !pick(db, d.table, '1', use.map(function (c) { return '"' + c + '" IS NULL'; }).join(' OR ')).length) return;
      var st = db.prepare('UPDATE "' + d.table + '" SET ' + use.map(function (c) { return '"' + c + '"=COALESCE("' + c + '",?)'; }).join(',') + ' WHERE "' + d.key + '" BETWEEN ? AND ? AND (' + use.map(function (c) { return '"' + c + '" IS NULL'; }).join(' OR ') + ')');
      d.sets.forEach(function (s) {
        var v = prev = cs.map(function (c, i) { return s[0][i] === '' || s[0][i] === undefined ? prev[i] : s[0][i]; }), vals = use.map(function (c) { return v[cs.indexOf(c)]; });
        s.slice(1).forEach(function (k) { st.run(vals.concat(Array.isArray(k) ? k : [k, k])); n += db.getRowsModified(); });
      });
      st.free();
    });
    return n;
  }
  // What a cell gets when legacy's own row does not give it. The column's DEFAULT is the value of a NEW row; a row whose DocStatus is past that holds what legacy's completion wrote (MInvoice.completeIt :2345,
  //   setProcessed :1085; what each class does = R.completion, read from legacy's source). SETTLED: Processed = Y in every document class; OPEN: the DEFAULT; any other state (a requisition is voided unprocessed): nothing.
  //   A closed order's tax rows are made again by closeIt with the DEFAULT, so a child of a closed document gets nothing. Posted: whether the record has books (Doc.post). cellsOf(db, t, X) -> [{ c, sql, bind }] - one expression per column, read by the step AND by written(): one rule.
  var SETTLED = "('CO','CL','RE')", OPEN = "('DR','IP','IN')";
  function list(s) { var o = {}; String(s || '').split(',').forEach(function (x) { o[x] = 1; }); return o; }
  function context(db, NN, by, D, skip) {   // D = R.completion; docs = the dictionary's document tables; parents = child table -> such a table its parent-link column names
    var x = { NN: NN, by: by, skip: skip, D: { classes: list(D.classes), noApprove: list(D.no_approve), noClose: list(D.no_close), carries: D.carries }, ids: {}, docs: {}, parents: {} }, keys = [];
    rowsOf(db, "SELECT lower(t.tablename), t.ad_table_id, SUM(c.columnname='DocStatus'), SUM(c.columnname='Processed'), t.tablename FROM ad_table t JOIN ad_column c ON c.ad_table_id=t.ad_table_id WHERE c.columnname IN ('DocStatus','Processed','Posted') GROUP BY t.ad_table_id").forEach(function (r) { x.ids[r[0]] = r[1]; if (r[2] && r[3]) { x.docs[r[0]] = 1; keys.push(lit(r[4] + '_ID')); } });
    rowsOf(db, "SELECT lower(t.tablename), lower(c.columnname) FROM ad_table t JOIN ad_column c ON c.ad_table_id=t.ad_table_id WHERE c.isparent='Y' AND c.columnname IN (" + keys.join(',') + ')').forEach(function (r) { var p = r[1].slice(0, -3); if (!x.docs[r[0]] && (!x.parents[r[0]] || x.D.carries[r[0]] === p)) x.parents[r[0]] = p; });
    return x;
  }
  function cellsOf(db, t, x) {
    var dd = x.by[t] || {}, have = {}, out = [], doc = x.docs[t] && !x.skip('state', '*'), up = !x.skip('state', '*') && x.parents[t], D = x.D, known = D.classes[t]; if (!x.NN[t]) return out;
    rowsOf(db, 'PRAGMA table_info("' + t + '")').forEach(function (c) { have[String(c[1]).toLowerCase()] = 1; });
    var state = "COALESCE(docstatus,'" + (dd.docstatus || 'DR') + "')";
    x.NN[t].split(',').forEach(function (k) {
      var star = k.slice(-1) === '*', c = star ? k.slice(0, -1) : k, v = star && dd[c] != null ? num(dd[c]) : null; if (!have[c] || x.skip(t, c)) return;
      if (doc && c === 'docaction') { if (known && !D.noClose[t]) out.push({ c: c, sql: 'CASE WHEN ' + state + "='CO' THEN 'CL' ELSE ? END", bind: [v] }); else if (v != null) out.push({ c: c, sql: '?', bind: [v] }); return; }
      if (v == null) return;
      if (doc && (c === 'processed' || c === 'isapproved')) out.push({ c: c, sql: 'CASE WHEN ' + state + ' IN ' + SETTLED + ' THEN ' + (c === 'processed' || (known && !D.noApprove[t]) ? "'Y'" : 'NULL') + ' WHEN ' + state + ' IN ' + OPEN + ' THEN ? END', bind: [v] });
      else if (up && c === 'processed' && have[up + '_id']) out.push({ c: c, sql: '(SELECT CASE WHEN p.docstatus IN ' + OPEN + ' THEN ? ' + (D.carries[t] === up ? "WHEN p.docstatus<>'CL' THEN p.processed " : '') + 'END FROM "' + up + '" p WHERE p."' + up + '_id"="' + t + '"."' + up + '_id")', bind: [v] });
      else if (c === 'posted' && x.ids[t] && have[t + '_id'] && !x.skip('posted', '*')) out.push({ c: c, sql: 'CASE WHEN EXISTS (SELECT 1 FROM fact_acct f WHERE f.ad_table_id=' + Number(x.ids[t]) + ' AND f.record_id="' + t + '"."' + t + "_id\") THEN 'Y' ELSE ? END", bind: [v] });
      else out.push({ c: c, sql: '?', bind: [v] });
    });
    return out;
  }
  function fromDefaults(db, x) {
    var n = 0, names = rowsOf(db, "SELECT lower(name) FROM sqlite_master WHERE type='table'").map(function (r) { return r[0]; });
    names.sort(function (a, b) { return (x.parents[a] ? 1 : 0) - (x.parents[b] ? 1 : 0); }).forEach(function (t) {   // a header before its lines: they take its Processed
      if (!x.NN[t] || !pick(db, t, '1', '1').length) return;
      var cs = cellsOf(db, t, x), bind = function (l) { return [].concat.apply([], l.map(function (c) { return c.bind; })); }, plain = function (c) { return c.sql === '?'; }; if (!cs.length) return;
      db.run('UPDATE "' + t + '" SET ' + cs.map(function (c) { return '"' + c.c + '"=COALESCE("' + c.c + '",' + c.sql + ')'; }).join(',') + ' WHERE ' + cs.map(function (c) { return plain(c) ? '"' + c.c + '" IS NULL' : '("' + c.c + '" IS NULL AND ' + c.sql + ' IS NOT NULL)'; }).join(' OR '), bind(cs).concat(bind(cs.filter(function (c) { return !plain(c); })))); n += db.getRowsModified();
    });
    return n;
  }
  // written(db, t, key, id, c): the value the step gives this cell of this row where the seed left it NULL; undefined = the step gives none (the column may be NULL in legacy, or no source says).
  //   Read by the guarded journal replay (ws_kernel.js guardEntry): an entry recorded before the step says old = null for such a cell.
  function written(db, t, key, id, c) {
    var R = rowsData(), NN = notNullColumns(), out, by = {}, at = '"' + key + '"=' + lit(id); if (!R || !NN || !NN[t] || NN[t].replace(/\*/g, '').split(',').indexOf(c) < 0) return undefined;
    R.rows.forEach(function (d) { var i = d.columns.indexOf(c); if (d.table !== t || i < 0 || out !== undefined) return;
      var row = d.key === key ? [[id]] : pick(db, t, '"' + d.key + '"', at), k = row.length ? row[0][0] : null, prev = [];
      d.sets.forEach(function (s) { prev = d.columns.map(function (x, j) { return s[0][j] === '' || s[0][j] === undefined ? prev[j] : s[0][j]; }); if (prev[i] != null && s.slice(1).some(function (r) { return Array.isArray(r) ? k >= r[0] && k <= r[1] : String(r) === String(k); })) out = prev[i]; }); });
    if (out !== undefined) return out;
    by[t] = {}; rowsOf(db, "SELECT lower(columnname), defaultvalue FROM ad_ddl_default WHERE lower(tablename)='" + t + "'").forEach(function (r) { by[t][r[0]] = r[1]; });
    cellsOf(db, t, context(db, NN, by, R.completion, function () { return false; })).forEach(function (e) { if (e.c !== c) return; var r = pick(db, t, e.sql.replace('?', function () { return lit(e.bind[0]); }), at); if (r.length && r[0][0] != null) out = r[0][0]; });
    return out;
  }
  function lit(v) { return v == null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; }
  // notNull(db, opts) - opts.skip (witness only) = { 'table.column': 1 } kept out; 'state.*' = DocStatus ignored, 'posted.*' = the books ignored. Returns { defaults_added, rows_from_legacy, rows_from_default, ms }.
  function notNull(db, opts) {
    var t0 = Date.now(), R = rowsData(), NN = notNullColumns(), skip = function (t, c) { return !!(opts && opts.skip && opts.skip[t + '.' + c]); };
    if (!R || !NN || !rowsOf(db, "SELECT 1 FROM sqlite_master WHERE name='ad_ddl_default'").length) { log('§SEED_NOTNULL none (rows=' + !!R + ' list=' + !!NN + ', or no ad_ddl_default on this host)'); return { defaults_added: 0, rows_from_legacy: 0, rows_from_default: 0, ms: 0 }; }
    db.run('SAVEPOINT g11');
    try { var d = addDefaults(db, R.defaults), a = fromLegacyRows(db, R.rows, skip), b = fromDefaults(db, context(db, NN, d.by, R.completion, skip)); db.run('RELEASE g11'); } catch (e) { db.run('ROLLBACK TO g11'); db.run('RELEASE g11'); throw e; }
    var out = { defaults_added: d.added, rows_from_legacy: a, rows_from_default: b, ms: Date.now() - t0 };
    log('§SEED_NOTNULL ensure defaults_added=' + d.added + ' rows_from_legacy=' + a + ' rows_from_default=' + b + ' ms=' + out.ms + " (NULL in columns legacy declares NOT NULL, set to legacy's row, what its completion writes, or the DEFAULT; boot overlay, outside the team base hash)");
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
  var API = { ensure: ensure, notNull: notNull, written: written, FIXES: FIXES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdSeedEqualOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
