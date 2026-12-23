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
  // ensure(db, opts) - a sql.js Database. opts.breakIt (witness only) skips every statement. Returns { set, left, of, ms }.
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
    return out;
  }
  var API = { ensure: ensure, FIXES: FIXES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdSeedEqualOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
