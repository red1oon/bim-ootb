/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 *
 * dict_save.js — §DICT_SAVE, the dictionary save (JASAD G2a; bim-compiler prompts/JASAD_ROADMAP.md §G2a; bim-ootb #4261).
 * Witness: W-DICT-SAVE (common/tests/witness_dict_save.js). Read the § log after every run; the exit code is not evidence.
 * ISSUE: every save into a table was a hand-written SQL string; a column and its value were paired by position only.
 * WHAT: the ONE save. The call names the table and gives a row { column: value }; sqlOf() makes the SQL text. The Code
 *   Dictionary (scripts/gen_code_dict.js) reads a call through the SAME sqlOf(), so SQLite judges the names at dictionary build
 *   and the writers contract (<app>/questions.json) still names the calling file.
 *     DictSave.insert(db, 'saved_sections', { name: n, cut_value: v })     INSERT
 *     DictSave.replace(db, 'saved_sections', { id: i, name: n })           INSERT OR REPLACE
 *     DictSave.remove(db, 'saved_sections', { id: i })                     DELETE … WHERE id=?   (every key, joined by AND)
 *     DictSave.clear(db, 'saved_sections')                                 DELETE every row (its own verb: an empty where never empties a table)
 *     DictSave.update(db, 'saved_sections', { name: n }, { id: i })        UPDATE … SET name=? WHERE id=?   (JASAD G2b; both need a column)
 *     DictSave.insertIgnore(db, 'saved_sections', { id: i, name: n })      INSERT OR IGNORE
 *     DictSave.prepare(db, 'insert', 'saved_sections', ['name'])           the database's own prepared statement of a verb, for a loop:
 *                                                                          the caller runs it with values in column order, and frees it
 * Names are plain identifiers, written unquoted (a quoted unknown name can turn into a string in SQLite); values are always bound.
 * Pure + dual-mode: no DOM, no state, no fetch. Browser: window.DictSave; worker: self.DictSave; node: module.exports.
 */
(function (ROOT) {   // ROOT = the global object, handed in: the shape the load-order tool (scripts/gen_deps_candidates.js) reads a publish from
  'use strict';
  var NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
  var VERBS = ['insert', 'replace', 'remove', 'clear', 'update', 'insertIgnore'];
  var INTO = { insert: 'INSERT INTO ', replace: 'INSERT OR REPLACE INTO ', insertIgnore: 'INSERT OR IGNORE INTO ' };

  function plain(n, what) {
    if (typeof n !== 'string' || !NAME.test(n)) throw new Error('DictSave: not a plain ' + what + ' name: ' + String(n));
    return n;
  }

  /** The SQL text of one save: the ONE builder (the run and the Code Dictionary both call it). cols = the row's column names, in order;
   *  where = the where's column names (update only: its cols are the SET). */
  function sqlOf(verb, table, cols, where) {
    plain(table, 'table');
    cols = cols || []; where = where || [];
    cols.concat(where).forEach(function (c) { plain(c, 'column'); });
    var eq = function (c) { return c + '=?'; };
    if (INTO.hasOwnProperty(verb)) {
      if (!cols.length) throw new Error('DictSave.' + verb + ': the row has no column (' + table + ')');
      return INTO[verb] + table + ' (' + cols.join(',') + ') VALUES (' + cols.map(function () { return '?'; }).join(',') + ')';
    }
    if (verb === 'remove') {
      if (!cols.length) throw new Error('DictSave.remove: the where has no column (' + table + '); to delete every row say clear');
      return 'DELETE FROM ' + table + ' WHERE ' + cols.map(eq).join(' AND ');
    }
    if (verb === 'update') {
      if (!cols.length || !where.length) throw new Error('DictSave.update: the ' + (cols.length ? 'where' : 'set') + ' has no column (' + table + ')');
      return 'UPDATE ' + table + ' SET ' + cols.map(eq).join(',') + ' WHERE ' + where.map(eq).join(' AND ');
    }
    if (verb === 'clear') return 'DELETE FROM ' + table;
    throw new Error('DictSave: no such verb: ' + String(verb));
  }

  function run(verb, db, table, row, where) {
    var cols = Object.keys(row || {}), keys = Object.keys(where || {}), sql = sqlOf(verb, table, cols, keys);
    var values = cols.map(function (c) { return row[c]; }).concat(keys.map(function (k) { return where[k]; }));
    if (values.length) db.run(sql, values); else db.run(sql);
  }

  var API = {
    VERBS: VERBS, NAME: NAME, sqlOf: sqlOf,
    insert: function (db, table, row) { run('insert', db, table, row); },
    replace: function (db, table, row) { run('replace', db, table, row); },
    remove: function (db, table, where) { run('remove', db, table, where); },
    clear: function (db, table) { run('clear', db, table, null); },
    update: function (db, table, set, where) { run('update', db, table, set, where); },
    insertIgnore: function (db, table, row) { run('insertIgnore', db, table, row); },
    prepare: function (db, verb, table, cols, where) { return db.prepare(sqlOf(verb, table, cols, where)); }   // where: an update's only
  };
  ROOT.DictSave = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})((typeof window !== 'undefined') ? window : (typeof self !== 'undefined' ? self : {}));
