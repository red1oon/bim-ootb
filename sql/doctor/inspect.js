// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 (bim-compiler prompts/SQL_DOCTOR.md §D2). READ THE LOG after every run; the exit code is not the evidence.
// inspect.js - INSPECT: the story of ONE record = every op group that touched (table, key), in order, with actor / time / the group's own meta as recorded, and per column before -> after.
//   READ-ONLY. `before` is the op's recorded `old` when it has one; else the value the log's own earlier ops left (source 'lineage'); else unknown (source 'none') - never guessed.
//   The same entry format as erp/sheet_history.js: table -> sheet, "<pk>:<col>" -> cell (cellOf()).
'use strict';
var O = require('./oplog.js');

// entriesFromKernelOps(rows): the page-tier `kernel_ops` table (id, gid, op_type, parameters JSON, timestamp, user_tag[, undone, branch_id]) as entries: one entry per gid, in first-row order
//   The OFFICIAL books only, as the page's own fold reads them (ledger_core.js _sideTables: CRUD ops with undone=0): a row with undone=1 or a branch_id (a speculative branch, kernel_ops.js:32) is skipped (§D11.18 1).
//   KERNEL_OPS_SQL is the one SELECT a caller uses, so node and the page read the same columns.
var KERNEL_OPS_SQL = 'SELECT id, gid, op_type, parameters, timestamp, user_tag, undone, branch_id FROM kernel_ops ORDER BY id';
var CRUD = { CRUD_CREATE: 1, CRUD_UPDATE: 1, CRUD_DELETE: 1 };
function entriesFromKernelOps(rows) {
  var by = [], idx = {};
  rows.slice().sort(function (a, b) { return a.id - b.id; }).forEach(function (r) {
    if (Number(r.undone) === 1 || (r.branch_id != null && r.branch_id !== '')) return;   // MUT-UNDONE
    if (r.op_type != null && !CRUD[r.op_type]) return;
    var p; try { p = JSON.parse(r.parameters); } catch (e) { return; } if (!p || !p.table) return;
    if (p.op_type == null && r.op_type != null) p.op_type = r.op_type;   // a window save records its host op WITHOUT op_type in parameters (crud_overlay _commitCrudSealed): the row's op_type is the op's (§D11.21)
    var g = r.gid == null ? 'row' + r.id : r.gid; if (!(g in idx)) { idx[g] = by.length; by.push({ seq: by.length + 1, actor: r.user_tag || null, at: r.timestamp, meta: { gid: g, rows: [] }, payload: { ops: [] } }); }
    by[idx[g]].payload.ops.push(p); by[idx[g]].meta.rows.push(r.id);   // meta.rows: the kernel_ops row ids of the group (the cut of fold_rewind.js, §D11.20)
  });
  return by;
}
function cellOf(table, key, col) { return { sheet: table, cell: String(key) + ':' + col }; }
function same(a, b) { return a == null ? b == null : (typeof a === 'number' || typeof b === 'number') ? Number(a) === Number(b) : String(a) === String(b); }

// story(entries, table, key, ix?) -> [{ seq, actor, at, ws, kind, op, cols:[{col, before, beforeSource, after}], cell }]
function story(entries, table, key, ix) {
  ix = ix || O.index(entries); table = String(table).toLowerCase();
  var rows = ix.byRow.get(O.keyOf(table, key)) || [], out = [];
  rows.forEach(function (x) {
    var r = ix.res[x.e][x.i], en = entries[x.e], g = { seq: en.seq, actor: en.actor, at: en.at, ws: en.meta && (en.meta.ws || en.meta.gid) || null, kind: r.kind, op: r.i, cols: [] };
    if (r.kind === 'CREATE') Object.keys(r.fields).forEach(function (c) { g.cols.push({ col: c, before: null, beforeSource: 'none', after: r.fields[c] }); });
    else if (r.kind === 'UPDATE') Object.keys(r.changes).forEach(function (c) {
      var ch = r.changes[c], b, src;
      if (ch.hasOld) { b = ch.old; src = 'recorded'; } else { var pv = O.priorValue(ix, table, key, c, x.e, r.i); if (pv.known) { b = pv.val; src = 'lineage'; } else { b = null; src = 'none'; } }
      g.cols.push({ col: c, before: b, beforeSource: src, after: ch.new });
    });
    else if (r.kind === 'DELETE') g.cols.push({ col: '*', before: null, beforeSource: 'none', after: null });
    g.cell = g.cols.map(function (c) { return cellOf(table, key, c.col); });
    out.push(g);
  });
  return out;
}
// records(entries) -> every [table, key] any op names (the denominator of "every record of the books")
function records(entries, ix) { ix = ix || O.index(entries); var out = []; ix.byRow.forEach(function (_, k) { var i = k.indexOf('|'); if (k.slice(i + 1) !== 'null') out.push([k.slice(0, i), k.slice(i + 1)]); }); return out; }
// chain(entries, verifyJournal): the hash chain (the kernel's own verifier, erp/ws_kernel.js verifyJournal) AND every payload against its recorded digest. -> { ok, entries, brokenAt, why }
function chain(entries, verifyJournal) {
  var text = O.toText(entries), v = verifyJournal(text); if (!v.ok) return { ok: false, entries: v.entries, brokenAt: v.brokenAt, why: v.why };   // MUT-CHAIN
  for (var i = 0; i < entries.length; i++) { var e = entries[i]; if (e.payload && e.payload.ops && O.sha(JSON.stringify(e.payload.ops)) !== e.opsDigest) return { ok: false, entries: i, brokenAt: i + 1, why: 'payload (a recorded value was edited)' }; }
  return { ok: true, entries: entries.length, brokenAt: null, why: null };
}
// ── the TRANSACTION CARD ────────────────────────────────────────────────────────────────────────────────────
// A transaction = one committed op group = one journal entry. card() = who, when (as recorded), WHAT (the business label), and the diff grouped by table.
//   label(): meta first (meta.label, else meta.ws - what the caller recorded), else DERIVED from the ops by dictionary rules (isDoc(table) from the dictionary: DocStatus+DocAction):
//     D1 an UPDATE on a document table whose changes carry docstatus {new}  -> "<Action> <Table> <DocumentNo>"   (CO Complete, CL Close, VO Void, RE Reverse, IP In Progress, DR Re-activate/Draft)
//     D2 a CREATE on a document table                                        -> "Create <Table> <DocumentNo>"
//     D3 a CREATE on a table with I_IsImported (import staging) with an op on a document table in the same group -> "Import <staging table> (<n> row(s)) -> <doc label>"
//     D4 otherwise the first UPDATE/CREATE/DELETE                           -> "Edit|Create|Delete <table> <key>[ <cols>]"
//     several documents in one transaction: the first (op order) leads, "(+n more)" follows.  The ACTION words are the document-action codes' own names (AD_Reference 135 list), not invented.
var ACT = { CO: 'Complete', CL: 'Close', VO: 'Void', RE: 'Reverse', IP: 'In Progress', DR: 'Draft', NA: 'Not Approved', IN: 'Invalid', WP: 'Waiting Payment', WC: 'Waiting Confirmation', AP: 'Approve' };
function docList(docs) { return docs.slice(0, 3).join(' + ') + (docs.length > 3 ? ' (+' + (docs.length - 3) + ' more)' : ''); }   // up to three document actions, in op order
function labelOf(en, rs, ix, e, o) {
  o = o || {}; var isDoc = o.isDoc || function () { return false; };
  var docno = function (table, id, ei, oi) { var pv = O.priorValue(ix, table, id, 'documentno', ei, oi); if (pv.known) return pv.val; return o.docnoOf ? o.docnoOf(table, id) : null; };
  var docs = [], staging = null, first = null;
  rs.forEach(function (r) {
    if (!first) first = r;
    if (r.kind === 'CREATE' && r.fields && Object.prototype.hasOwnProperty.call(r.fields, 'i_isimported')) staging = staging || { table: r.table, n: 0 }, staging.n++;
    if (!isDoc(r.table)) return;
    if (r.kind === 'UPDATE' && r.changes.docstatus) docs.push(ACT[r.changes.docstatus.new] ? (ACT[r.changes.docstatus.new] + ' ' + r.table + ' ' + (docno(r.table, r.id, e, r.i) || r.id)) : ('Set DocStatus ' + r.changes.docstatus.new + ' on ' + r.table + ' ' + (docno(r.table, r.id, e, r.i) || r.id)));
    else if (r.kind === 'CREATE') docs.push((r.fields && ACT[r.fields.docstatus] && r.fields.docstatus !== 'DR' ? 'Create and ' + ACT[r.fields.docstatus] : 'Create') + ' ' + r.table + ' ' + ((r.fields && r.fields.documentno) || r.id));
  });
  var base = en.meta && (en.meta.label || en.meta.ws) || null;
  if (base) return { label: String(base) + (docs.length ? ' - ' + docList(docs) : ''), source: en.meta.label ? 'meta.label' : 'meta.ws', business: docs.length > 0 };
  var lab = null;
  if (staging && docs.length) lab = 'Import ' + staging.table + ' (' + staging.n + ' row' + (staging.n > 1 ? 's' : '') + ') -> ' + docList(docs);
  else if (docs.length) lab = docList(docs);
  if (lab) return { label: lab, source: 'derived', business: true };
  if (first) { var v = first.kind === 'CREATE' ? 'Create' : first.kind === 'DELETE' ? 'Delete' : 'Edit'; return { label: v + ' ' + first.table + ' ' + (first.id == null ? '(new)' : first.id) + (first.kind === 'UPDATE' ? ' (' + Object.keys(first.changes).filter(function (c) { return c !== 'updated' && c !== 'updatedby'; }).join(',') + ')' : '') + (rs.length > 1 ? ' (+' + (rs.length - 1) + ' ops)' : ''), source: 'derived-generic', business: false }; }
  return { label: '(empty transaction)', source: 'none', business: false };
}
// card(entries, seq, ix, opts): { seq, actor, at, label, labelSource, business, ops, tables:[{table, creates, updates, deletes, rows:[{kind,key,cols:[{col,before,beforeSource,after}]}]}] }
function card(entries, seq, ix, o) {
  ix = ix || O.index(entries); var e = seq - 1, en = entries[e], rs = ix.res[e], by = {}, order = [];
  var lb = labelOf(en, rs, ix, e, o);
  rs.forEach(function (r) {
    if (!by[r.table]) { by[r.table] = { table: r.table, creates: 0, updates: 0, deletes: 0, rows: [] }; order.push(r.table); }
    var t = by[r.table], row = { kind: r.kind, key: r.id, cols: [] };
    if (r.kind === 'CREATE') { t.creates++; Object.keys(r.fields).forEach(function (c) { row.cols.push({ col: c, before: null, beforeSource: 'none', after: r.fields[c] }); }); }
    else if (r.kind === 'UPDATE') { t.updates++; Object.keys(r.changes).forEach(function (c) { var ch = r.changes[c], b, sc; if (ch.hasOld) { b = ch.old; sc = 'recorded'; } else { var pv = O.priorValue(ix, r.table, r.id, c, e, r.i); sc = pv.known ? 'lineage' : 'none'; b = pv.known ? pv.val : null; } row.cols.push({ col: c, before: b, beforeSource: sc, after: ch.new }); }); }
    else { t.deletes++; }
    t.rows.push(row);
  });
  return { seq: en.seq, actor: en.actor, at: en.at, label: lb.label, labelSource: lb.source, business: lb.business, ops: rs.length, tables: order.map(function (k2) { return by[k2]; }) };
}
module.exports = { card: card, labelOf: labelOf, chain: chain, story: story, records: records, entriesFromKernelOps: entriesFromKernelOps, KERNEL_OPS_SQL: KERNEL_OPS_SQL, cellOf: cellOf, same: same };
