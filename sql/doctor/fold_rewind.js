// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR (bim-compiler prompts/SQL_DOCTOR.md §D11.20). READ THE LOG after every run; the exit code is not the evidence.
// fold_rewind.js - FoldRewinder: the books after transaction n AS THE PAGE BUILDS THEM. A COPY of the base + the host's OWN fold (the page: ledger_core.js _tipShadowOn via
//   window.__crud.foldAt) of a COPY of the sidecar cut to the kernel_ops rows of the first n official groups. No op is re-applied here: there is ONE implementation of "what the
//   books are" (crud_core.js listTip), and this file only chooses how much of the history it sees. Same interface as rewind.js Rewinder (entries, goto, query, close, base, stats),
//   so blame.js / bisect.js run on it unchanged. READ-ONLY: the base bytes and the sidecar bytes handed in are copied, never written.
//   fold = { on(db, sideDb) -> handle, off(db, handle) }
'use strict';
var NOW = (typeof performance !== 'undefined' && performance.now) ? function () { return performance.now(); } : function () { return Number(process.hrtime.bigint()) / 1e6; };
function FoldRewinder(SQL, baseBytes, sideBytes, entries, fold) {
  this.SQL = SQL; this.db = new SQL.Database(new Uint8Array(baseBytes)); this.sideBytes = sideBytes; this.entries = entries; this.fold = fold;
  this.base = baseBytes; this.pos = -1; this.h = null; this.side = null; this.stats = { folds: 0, ms: 0, kept: 0 };
  this.goto(entries.length);
}
FoldRewinder.prototype.goto = function (n) {
  if (n < 0 || n > this.entries.length) throw new Error('fold_rewind: no such transaction ' + n);
  if (n === this.pos) return this;   // (pos -2 after withGroup never equals a boundary: a goto then re-cuts)
  var t0 = NOW();
  if (this.h) { this.fold.off(this.db, this.h); this.h = null; }
  if (this.side) { this.side.close(); this.side = null; }
  var keep = []; for (var i = 0; i < n; i++) Array.prototype.push.apply(keep, this.entries[i].meta.rows || []);   // MUT-FOLDCUT
  this.side = new this.SQL.Database(new Uint8Array(this.sideBytes));
  this.side.run('DELETE FROM kernel_ops' + (keep.length ? ' WHERE id NOT IN (' + keep.map(Number).join(',') + ')' : ''));
  this.h = this.fold.on(this.db, this.side) || [];
  this.pos = n; this.stats.folds++; this.stats.kept = keep.length; this.stats.ms += NOW() - t0;
  return this;
};
// withGroup(K, ops, meta) (SQL Doctor Prove, §D11.21): commit ONE more group into the CUT sidecar COPY (the books at this position + it) and re-fold. The live sidecar is never touched (this.side is a copy).
//   -> Promise<{ ids, gid }>; the position becomes not-a-boundary (pos = -2): only query / close may follow, a goto re-cuts from the original bytes.
FoldRewinder.prototype.withGroup = function (K, ops, meta) {
  var self = this;
  return Promise.resolve(K.commitGroup(this.side, ops.map(function (o) { return { op_type: o.op_type, params: o }; }), meta || {})).then(function (res) {
    if (!res || res.committed !== true) throw new Error('fold_rewind: the proved group did not commit on the copy: ' + (res && res.reason));
    if (self.h) self.fold.off(self.db, self.h);
    self.h = self.fold.on(self.db, self.side) || []; self.pos = -2; self.stats.folds++;
    return { ids: res.ids || [], gid: res.gid };
  });
};
FoldRewinder.prototype.query = function (sql, params) { var st = this.db.prepare(sql), out = []; try { if (params && params.length) st.bind(params); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); } return out; };
FoldRewinder.prototype.close = function () { if (this.h) { try { this.fold.off(this.db, this.h); } catch (e) {} } if (this.side) this.side.close(); this.db.close(); };
// sideBytesOf(SQL, liveSide): the bytes of a COPY of the live sidecar's kernel_ops, made by READING it (schema from sqlite_master + every row) into a new database and exporting THAT:
//   sql.js export() closes and re-opens the database it is called on (SQL_DOCTOR.md trap 10), which must never happen to the page's live sidecar.
function sideBytesOf(SQL, live) {
  var ddl = live.exec("SELECT sql FROM sqlite_master WHERE type='table' AND name='kernel_ops'"), c = new SQL.Database();
  try {
    if (!ddl.length) return c.export();
    c.run(ddl[0].values[0][0]);
    var r = live.exec('SELECT * FROM kernel_ops ORDER BY id');
    if (r.length) { var cols = r[0].columns, st = c.prepare('INSERT INTO kernel_ops (' + cols.map(function (x) { return '"' + x + '"'; }).join(',') + ') VALUES (' + cols.map(function () { return '?'; }).join(',') + ')');
      try { r[0].values.forEach(function (v) { st.run(v); }); } finally { st.free(); } }
    return c.export();
  } finally { c.close(); }
}
module.exports = { FoldRewinder: FoldRewinder, sideBytesOf: sideBytesOf };
