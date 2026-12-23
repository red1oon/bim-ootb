// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LF-SHELL (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-SHELL). READ THE LOG: the §SHELL_OVERLAY line.
//   Legacy's rows the shipped seed lacks: AD_FieldGroup (the form's group headers) and the System user's favourites. Rows = ad_shell_rows.js, generated from legacy by patches/build_shell_overlay.py.
//   An idempotent boot OVERLAY like ad_search_overlay.js: NOT in a hashed patch, so the Team BASE hash does not move. A row that is already there is kept.
(function (global) {
  'use strict';
  function data() { return global.AD_SHELL_ROWS || (typeof module !== 'undefined' && module.exports ? require('./ad_shell_rows.js') : []); }
  function count(db, sql) { return Number(db.exec(sql)[0].values[0][0]); }
  // ensure(db) - a sql.js Database. Returns { table: rows added }.
  function ensure(db) {
    var out = {}, by = {}; data().forEach(function (d) { by[d.table] = d; });
    var put = function (d, create, insert, n) {
      if (!d) return; db.run(create(d.columns.map(function (c) { return c[0] + ' ' + c[1]; }).join(', '))); var before = n(), key = d.columns.map(function (c) { return c[0]; }).indexOf(d.table + '_id');
      d.rows.forEach(function (r) { db.run(insert(d.columns.map(function (c) { return c[0]; }).join(','), d.columns.map(function () { return '?'; }).join(',')), r.concat([r[key]])); }); out[d.table] = n() - before;
    };
    put(by.ad_fieldgroup, function (c) { return 'CREATE TABLE IF NOT EXISTS ad_fieldgroup (' + c + ')'; }, function (c, v) { return 'INSERT INTO ad_fieldgroup (' + c + ') SELECT ' + v + ' WHERE NOT EXISTS (SELECT 1 FROM ad_fieldgroup WHERE ad_fieldgroup_id=?)'; }, function () { return count(db, 'SELECT count(*) FROM ad_fieldgroup'); });
    put(by.ad_tree_favorite, function (c) { return 'CREATE TABLE IF NOT EXISTS ad_tree_favorite (' + c + ')'; }, function (c, v) { return 'INSERT INTO ad_tree_favorite (' + c + ') SELECT ' + v + ' WHERE NOT EXISTS (SELECT 1 FROM ad_tree_favorite WHERE ad_tree_favorite_id=?)'; }, function () { return count(db, 'SELECT count(*) FROM ad_tree_favorite'); });
    put(by.ad_tree_favorite_node, function (c) { return 'CREATE TABLE IF NOT EXISTS ad_tree_favorite_node (' + c + ')'; }, function (c, v) { return 'INSERT INTO ad_tree_favorite_node (' + c + ') SELECT ' + v + ' WHERE NOT EXISTS (SELECT 1 FROM ad_tree_favorite_node WHERE ad_tree_favorite_node_id=?)'; }, function () { return count(db, 'SELECT count(*) FROM ad_tree_favorite_node'); });
    try { console.log('§SHELL_OVERLAY ensure added=' + JSON.stringify(out) + ' (legacy dictionary rows; boot overlay, outside the team base hash)'); } catch (e) {}
    return out;
  }
  var API = { ensure: ensure, data: data };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdShellOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
