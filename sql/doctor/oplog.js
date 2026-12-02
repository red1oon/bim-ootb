// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 (bim-compiler prompts/SQL_DOCTOR.md §D1/§D2/§D3). READ THE LOG after every run; the exit code is not the evidence.
// oplog.js - the doctor's ONE reader of the kernel's op groups (erp/ws_kernel.js journalOf entries; the JSONL a host persists). READ-ONLY: it never touches a database.
//   An entry = { seq, actor, at, meta, ops:<count>, opsDigest, prev, hash, payload:{ std, ops:[op] } }   (the SAME shape as erp/sheet_history.js entries: table->sheet, <pk>:<col> -> cell)
//   An op = { op_type: CRUD_CREATE|CRUD_UPDATE|CRUD_DELETE, key, table, verb, id, idCol?, fields? | changes:{col:{old?,new}} | tombstone, reversible }
//   resolveEntry() turns the three op kinds into ONE flat shape with every {__opRef:n} resolved to the concrete key, so inspect / rewind / bisect / checks share it.
'use strict';
var path = require('path'), crypto = require('crypto');

function sha(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
function parse(text) { return text.split('\n').filter(Boolean).map(function (l) { return JSON.parse(l); }); }
function toText(entries) { return entries.map(function (e) { return JSON.stringify(e); }).join('\n'); }
var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
function isRef(v) { return v && typeof v === 'object' && v.__opRef != null; }

// pkCol of a created op: the table's own <table>_id when the fields carry it, else <table>_uu
function pkColOf(o) { if (o.idCol) return o.idCol; var f = o.fields || {}; if (o.op_type === 'CRUD_CREATE') return has(f, o.table + '_id') ? o.table + '_id' : (has(f, o.table + '_uu') ? o.table + '_uu' : o.table + '_id'); return o.table + '_id'; }
function kindOf(o) { return o.op_type === 'CRUD_CREATE' ? 'CREATE' : o.op_type === 'CRUD_UPDATE' ? 'UPDATE' : o.op_type === 'CRUD_DELETE' ? 'DELETE' : 'OTHER:' + o.op_type; }

// resolveEntry(entry) -> [{ i, kind, table, pkCol, id, fields, changes, raw }] ; refs resolved by the entry's own created keys (the applier's `ids[]`)
function resolveEntry(e) {
  var ops = (e.payload && e.payload.ops) || [], ids = [], out = [];
  var fix = function (v) { return isRef(v) ? ids[v.__opRef] : v; };
  ops.forEach(function (o, i) {
    var k = kindOf(o), pk = pkColOf(o), id;
    if (k === 'CREATE') { var f = o.fields || {}; id = has(f, pk) ? f[pk] : null; ids[i] = id; }
    else { id = fix(o.id); ids[i] = id; }
    var r = { i: i, kind: k, table: String(o.table).toLowerCase(), pkCol: pk, id: id, raw: o };
    if (k === 'CREATE') { r.fields = {}; Object.keys(o.fields || {}).forEach(function (c) { r.fields[c] = fix(o.fields[c]); }); }
    if (k === 'UPDATE') { r.changes = {}; Object.keys(o.changes || {}).forEach(function (c) { var x = o.changes[c] || {}; r.changes[c] = { hasOld: has(x, 'old'), old: x.old, new: fix(x.new) }; }); }
    out.push(r);
  });
  return out;
}
function keyOf(table, id) { return table + '|' + String(id); }

// index(entries) -> { res:[resolved ops per entry], lineage: Map key|col -> [{e,i,val,kind}], created: Map key -> {e,i}, byRow: Map key -> [{e,i,kind}] }
function index(entries) {
  var res = [], lineage = new Map(), byRow = new Map(), created = new Map();
  entries.forEach(function (en, e) {
    var rs = resolveEntry(en); res.push(rs);
    rs.forEach(function (r) {
      var k = keyOf(r.table, r.id);
      if (!byRow.has(k)) byRow.set(k, []); byRow.get(k).push({ e: e, i: r.i, kind: r.kind });   // MUT-INDEX
      if (r.kind === 'CREATE') { created.set(k, { e: e, i: r.i }); Object.keys(r.fields).forEach(function (c) { var lk = k + '|' + c; if (!lineage.has(lk)) lineage.set(lk, []); lineage.get(lk).push({ e: e, i: r.i, val: r.fields[c], kind: 'CREATE' }); }); }
      if (r.kind === 'UPDATE') Object.keys(r.changes).forEach(function (c) { var lk = k + '|' + c; if (!lineage.has(lk)) lineage.set(lk, []); lineage.get(lk).push({ e: e, i: r.i, val: r.changes[c].new, kind: 'UPDATE' }); });
    });
  });
  return { res: res, lineage: lineage, byRow: byRow, created: created };
}
// priorValue(ix, table, id, col, e, i): the value the column held just before op (e,i): the latest earlier lineage record. -> { known, val }
function priorValue(ix, table, id, col, e, i) {
  var L = ix.lineage.get(keyOf(table, id) + '|' + col); if (!L) return { known: false };
  var best = null; for (var n = 0; n < L.length; n++) { var x = L[n]; if (x.e < e || (x.e === e && x.i < i)) best = x; else break; }
  return best ? { known: true, val: best.val } : { known: false };
}
// rowImage(ix, table, id, e, i): the row as the log built it (CREATE fields + every UPDATE new up to just before op (e,i)); null when the row was not created in this log
function rowImage(ix, table, id, e, i) {
  var k = keyOf(table, id), c = ix.created.get(k); if (!c) return null;
  var img = {}; var list = ix.byRow.get(k) || [];
  for (var n = 0; n < list.length; n++) {
    var x = list[n]; if (x.e > e || (x.e === e && x.i >= i)) break;
    var r = ix.res[x.e][x.i];
    if (r.kind === 'CREATE') Object.assign(img, r.fields); else if (r.kind === 'UPDATE') Object.keys(r.changes).forEach(function (col) { img[col] = r.changes[col].new; });
  }
  return img;
}
module.exports = { sha: sha, parse: parse, toText: toText, resolveEntry: resolveEntry, index: index, priorValue: priorValue, rowImage: rowImage, kindOf: kindOf, keyOf: keyOf, pkColOf: pkColOf, isRef: isRef };
