// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LF-SHELL (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-SHELL). READ THE LOG: the §SHELL_OVERLAY line.
//   Legacy's rows the shipped seed lacks: AD_FieldGroup (the form's group headers) the System user's favourites and AD_System (the system's name). Rows = ad_shell_rows.js, generated from legacy by patches/build_shell_overlay.py.
//   An idempotent boot OVERLAY like ad_search_overlay.js: NOT in a hashed patch, so the Team BASE hash does not move. A row that is already there is kept.
(function (global) {
  'use strict';
  function data() { return global.AD_SHELL_ROWS || (typeof module !== 'undefined' && module.exports ? require('./ad_shell_rows.js') : []); }
  // ensure(db) - a sql.js Database. Returns { table: rows added }.
  function ensure(db) {
    var out = {}, by = {}; data().forEach(function (d) { by[d.table] = { rows: d.rows, key: d.columns.map(function (c) { return c[0]; }).indexOf(d.table + '_id'), ddl: d.columns.map(function (c) { return c[0] + ' ' + c[1]; }).join(', '), cols: d.columns.map(function (c) { return c[0]; }).join(','), marks: d.columns.map(function () { return '?'; }).join(',') }; });
    var g = by.ad_fieldgroup, t = by.ad_tree_favorite, n = by.ad_tree_favorite_node, y = by.ad_system; if (!g || !t || !n || !y) { console.log('§SHELL_OVERLAY none (ad_shell_rows.js not loaded)'); return out; }
    db.run('CREATE TABLE IF NOT EXISTS ad_fieldgroup (' + g.ddl + ')'); db.run('CREATE TABLE IF NOT EXISTS ad_tree_favorite (' + t.ddl + ')'); db.run('CREATE TABLE IF NOT EXISTS ad_tree_favorite_node (' + n.ddl + ')'); db.run('CREATE TABLE IF NOT EXISTS ad_system (' + y.ddl + ')');
    var added = function (name) { out[name] = (out[name] || 0) + db.getRowsModified(); };
    g.rows.forEach(function (r) { db.run('INSERT INTO ad_fieldgroup (' + g.cols + ') SELECT ' + g.marks + ' WHERE NOT EXISTS (SELECT 1 FROM ad_fieldgroup WHERE ad_fieldgroup_id=?)', r.concat([r[g.key]])); added('ad_fieldgroup'); });
    t.rows.forEach(function (r) { db.run('INSERT INTO ad_tree_favorite (' + t.cols + ') SELECT ' + t.marks + ' WHERE NOT EXISTS (SELECT 1 FROM ad_tree_favorite WHERE ad_tree_favorite_id=?)', r.concat([r[t.key]])); added('ad_tree_favorite'); });
    n.rows.forEach(function (r) { db.run('INSERT INTO ad_tree_favorite_node (' + n.cols + ') SELECT ' + n.marks + ' WHERE NOT EXISTS (SELECT 1 FROM ad_tree_favorite_node WHERE ad_tree_favorite_node_id=?)', r.concat([r[n.key]])); added('ad_tree_favorite_node'); });
    y.rows.forEach(function (r) { db.run('INSERT INTO ad_system (' + y.cols + ') SELECT ' + y.marks + ' WHERE NOT EXISTS (SELECT 1 FROM ad_system WHERE ad_system_id=?)', r.concat([r[y.key]])); added('ad_system'); });
    try { console.log('§SHELL_OVERLAY ensure added=' + JSON.stringify(out) + ' (legacy dictionary rows; boot overlay, outside the team base hash)'); } catch (e) {}
    return out;
  }
  var API = { ensure: ensure, data: data };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdShellOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
