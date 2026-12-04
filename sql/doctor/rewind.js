// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 (bim-compiler prompts/SQL_DOCTOR.md §D3). READ THE LOG after every run; the exit code is not the evidence.
// rewind.js - REWIND: the books as they stood after op group n, by reversing (or replaying) the kernel's op groups on an IN-MEMORY COPY of the database. The source bytes are never written.
//   Reverse of CREATE = delete the key; of UPDATE = put back `old` (a column with no `old` is restored from the log's own lineage, else it is NAMED unrestorable and left as is);
//   of DELETE = re-insert the row image folded from the log (CREATE fields + later UPDATEs), else NAMED unrestorable. Nothing is invented: a value comes from the op or from an earlier op.
'use strict';
var O = require('./oplog.js');
// the clock only times a move (stats.ms): node has process.hrtime, the page has performance.now (the same rule as checks.js:291; §D11.18 1)
var NOW = (typeof performance !== 'undefined' && performance.now) ? function () { return performance.now(); } : function () { return Number(process.hrtime.bigint()) / 1e6; };

function Rewinder(SQL, bytes, entries, opts) {
  this.db = new SQL.Database(new Uint8Array(bytes));          // the COPY (the doctor's own); the caller's bytes are untouched
  this.SQL = SQL; this.base = (opts && opts.atStart) ? bytes : null;   // atStart: a move BACKWARDS re-opens the base and replays forward (exact: no before-image is needed, §D11.18 1)
  this.entries = entries; this.ix = O.index(entries);
  this.opts = opts || {};
  this.pos = this.opts.atStart ? 0 : entries.length;   // the bytes handed in are the TIP; with atStart they are the books BEFORE entry 1 (the page: the immutable base + the sidecar's groups, §D11.18)
  this.unrestorable = []; this.cols = {}; this.stats = { reversed: 0, replayed: 0, ms: 0 };
}
Rewinder.prototype.colsOf = function (t) {
  if (this.cols[t]) return this.cols[t];
  var st = this.db.prepare('PRAGMA table_info(' + t + ')'), out = []; try { while (st.step()) out.push(String(st.getAsObject().name).toLowerCase()); } finally { st.free(); }
  return (this.cols[t] = out);
};
Rewinder.prototype.run = function (sql, params) { this.db.run(sql, params.map(function (v) { return v === undefined ? null : v; })); };
Rewinder.prototype.insert = function (t, row) {
  var cs = this.colsOf(t); if (!cs.length) return; var ks = Object.keys(row).filter(function (k) { return cs.indexOf(k) >= 0; });
  this.run('INSERT INTO ' + t + ' (' + ks.map(function (k) { return '"' + k + '"'; }).join(',') + ') VALUES (' + ks.map(function () { return '?'; }).join(',') + ')', ks.map(function (k) { return row[k]; }));
};
Rewinder.prototype.del = function (t, pk, id) { this.run('DELETE FROM ' + t + ' WHERE "' + pk + '"=?', [id]); };
// a row the log created: by its key; a table with NO key column (T_Fact_Acct_History) by every value the op wrote (one row: rowid of the first match)
Rewinder.prototype.delCreated = function (r) {
  var cs = this.colsOf(r.table);
  if (r.id != null && cs.indexOf(r.pkCol) >= 0) return this.del(r.table, r.pkCol, r.id);
  var ks = Object.keys(r.fields).filter(function (k) { return cs.indexOf(k) >= 0; });
  this.run('DELETE FROM ' + r.table + ' WHERE rowid IN (SELECT rowid FROM ' + r.table + ' WHERE ' + ks.map(function (k) { return r.fields[k] == null ? '"' + k + '" IS NULL' : '"' + k + '"=?'; }).join(' AND ') + ' LIMIT 1)', ks.filter(function (k) { return r.fields[k] != null; }).map(function (k) { return r.fields[k]; }));
};
Rewinder.prototype.setCols = function (t, pk, id, map) {
  var cs = this.colsOf(t), ks = Object.keys(map).filter(function (k) { return cs.indexOf(k) >= 0; }); if (!ks.length) return;
  this.run('UPDATE ' + t + ' SET ' + ks.map(function (k) { return '"' + k + '"=?'; }).join(',') + ' WHERE "' + pk + '"=?', ks.map(function (k) { return map[k]; }).concat([id]));
};
// one entry backwards (e = 0-based index of the entry being undone)
Rewinder.prototype.reverseEntry = function (e) {
  var self = this, rs = this.ix.res[e];
  for (var n = rs.length - 1; n >= 0; n--) {
    var r = rs[n];
    if (r.kind === 'CREATE') self.delCreated(r);
    else if (r.kind === 'UPDATE') {
      var back = {};
      Object.keys(r.changes).forEach(function (c) {
        var ch = r.changes[c];
        if (ch.hasOld) back[c] = ch.old;
        else { var pv = O.priorValue(self.ix, r.table, r.id, c, e, r.i); if (pv.known) back[c] = pv.val; else self.unrestorable.push({ seq: self.entries[e].seq, table: r.table, id: r.id, col: c, why: 'no before-image: the op carries only `new` and no earlier op in the log set the column' }); }
      });
      self.setCols(r.table, r.pkCol, r.id, back);
    } else if (r.kind === 'DELETE') {
      var img = O.rowImage(self.ix, r.table, r.id, e, r.i);
      if (img) self.insert(r.table, img); else self.unrestorable.push({ seq: self.entries[e].seq, table: r.table, id: r.id, col: '*', why: 'row deleted with no before-image: the row was not created by this log' });
    }
  }
  self.stats.reversed++;
};
// one op forwards (replay exactly what the payload recorded: stamps, ids, uuids included)
Rewinder.prototype.replayOp = function (r) {
  if (r.kind === 'CREATE') this.insert(r.table, r.fields);
  else if (r.kind === 'UPDATE') { var m = {}; Object.keys(r.changes).forEach(function (c) { m[c] = r.changes[c].new; }); this.setCols(r.table, r.pkCol, r.id, m); }
  else if (r.kind === 'DELETE') this.del(r.table, r.pkCol, r.id);
};
// one TRANSACTION (= one op group = one journal entry) forwards
Rewinder.prototype.replayEntry = function (e) { var self = this; this.ix.res[e].forEach(function (r) { self.replayOp(r); }); this.stats.replayed++; };
// INSIDE a transaction (MEASUREMENT ONLY - never offered to a user, never judged as a state): walkOps(e, fn) replays transaction e (1-based) one op at a time from the boundary before it and calls fn(k, total) after op k.
//   The copy is flagged as not-at-a-boundary while fn runs and lands on boundary e at the end.
Rewinder.prototype.walkOps = function (e, fn) {
  this.goto(e - 1); var rs = this.ix.res[e - 1], self = this; this.pos = -1;
  for (var i = 0; i < rs.length; i++) { this.replayOp(rs[i]); if (i < rs.length - 1) fn(i + 1, rs.length); }
  this.pos = e; return this;
};
// goto(n): the state after entry n (0 = before any group; entries.length = the tip). Moves from where it is, backwards or forwards.
Rewinder.prototype.goto = function (n) {
  var t0 = NOW();
  if (n < 0 || n > this.entries.length) throw new Error('rewind: no such transaction ' + n);
  if (this.pos < 0) throw new Error('rewind: the copy sits inside a transaction (walkOps); a state inside a transaction is not a state the doctor offers');
  if (this.base && n < this.pos) { this.db.close(); this.db = new this.SQL.Database(new Uint8Array(this.base)); this.pos = 0; this.stats.reopened = (this.stats.reopened || 0) + 1; }
  while (this.pos > n) { this.reverseEntry(this.pos - 1); this.pos--; }   // MUT-REWIND
  while (this.pos < n) { this.replayEntry(this.pos); this.pos++; }
  this.stats.ms += NOW() - t0;
  return this;
};
Rewinder.prototype.query = function (sql, params) { var st = this.db.prepare(sql), out = []; try { if (params && params.length) st.bind(params); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); } return out; };
Rewinder.prototype.close = function () { this.db.close(); };
module.exports = { Rewinder: Rewinder };
