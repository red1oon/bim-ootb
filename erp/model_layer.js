// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// model_layer.js — the iDempiere PO + DocAction + DocumentEngine + workflow CONTRACT, ported as ONE generic
// layer (bim-compiler prompts/ERP_MODEL_LAYER.md §DESIGN — Witness: W-MODEL-ORACLE / W-MODEL-OPGROUP / W-MODEL-PLUGIN).
//
// What it is: the place a save or a DocAction WRITES. Rules (model_trade.js, or a Ninja/plugin bundle) register
// into it; it never names a table itself (AD-LAYER LAW rule 1). Three parts:
//   Trx           — the unit of work (Java: one trxName). Read-your-writes over a HOST-INJECTED reader; every
//                   write becomes one of the EXISTING op shapes (CRUD_CREATE with {__opRef:i} FKs / CRUD_UPDATE
//                   {old,new} / CRUD_DELETE) that crud_overlay applyOpGroup + KernelOps.commitGroup seal as ONE
//                   group. Nothing writes outside it (AD_Sequence included — MSequence rides the same Trx).
//   save/delete   — PO.save / PO.delete: model beforeSave → BEFORE_NEW|CHANGE validators → write → model
//                   afterSave → AFTER_NEW|CHANGE (PO.java saveNew/saveUpdate order). Validators = ad_modelval.js.
//   processIt     — DocumentEngine.processIt (process/DocumentEngine.java:301-360, prepareIt :489) over the
//                   DocAction class REGISTERED for the table (registerDocAction — the document-action extension
//                   point a plugin uses to bring its own class). runWorkflow = the UI path (DocAction column →
//                   AD_Process.AD_Workflow_ID → MWFProcess/MWFActivity, writing AD_WF_* rows in the same Trx).
// PURE: no DB binding, no Date.now/Math.random — the host injects query(sql,params)->rows (lower-case keys),
// env.now (recorded clock), env.uuid() (recorded identity), env.user/client/org. Replay-deterministic.
'use strict';
(function (root, factory) {
  var api;
  if (typeof module !== 'undefined' && module.exports) {
    api = factory(require('./bigdecimal'), require('./ad_modelval'), (function () { try { return require('./ad_workflow'); } catch (e) { return null; } })(), require('./layered_registry'));
    module.exports = api;
  } else {
    api = factory(root.BigDecimal, root.AdModelVal, root.AdWorkflow, root.LayeredRegistry);
    root.ModelLayer = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (BigDecimal, MV, WF, LR) {

  var NEW = '#new:';
  // idSet(v) - legacy `get<Col>_ID() > 0` (a legacy id is never negative; <= 0 = no value). The twin's page gives every row made through the op log a NEGATIVE synthetic pk
  //   (crud_core.listTip -opId), so "an id is set" = non-zero. ONE rule for every model / process / poster key test (MIGRATE_INSTALL_TENANT §IDLAW-SPEC); the window-entry
  //   validators (ad_modelval) add a row-exists check on top. A quantity / amount test is NOT an id test and stays `> 0`.
  function idSet(v) { return (Number(v) || 0) !== 0; }
  function isNewId(v) { return typeof v === 'string' && v.indexOf(NEW) === 0; }
  function lc(r) { var o = {}; for (var k in r) if (Object.prototype.hasOwnProperty.call(r, k)) o[String(k).toLowerCase()] = r[k]; return o; }
  function same(a, b) { return String(a == null ? '' : a) === String(b == null ? '' : b); }

  // ── BigDecimal helpers — every money/qty value enters through D() (never raw float arithmetic) ───────────
  function D(v) {
    if (v == null || v === '') return BigDecimal.ZERO;
    if (v instanceof BigDecimal) return v;
    if (typeof v === 'number') { if (Number.isInteger(v)) return BigDecimal.of(v); return BigDecimal.fromString(String(v)); }
    return BigDecimal.fromString(String(v));
  }
  function N(bd) { return bd == null ? null : Number(D(bd).toString()); }   // the store is REAL — converted once, at write

  // ── key columns from the DICTIONARY (AD_Column.IsKey, else IsParent) — never a hand table list ──────────
  // Caches are keyed by (database, table), not by table name alone (NEURO_SYMBOLIC_ORDER_CONTRACT.md §0.5.11 correction 5): a model that carries its own dictionary is a SECOND database
  // (env.db names it; the ERP's own is ''), and two databases may both have a table of one name with different keys. `db` is optional: omitted = the ERP database, as before.
  function ck(db, table) { return (db || '') + '\u0000' + table; }
  var _keyCache = {};
  function keyColsOf(q, table, db) {
    if (_keyCache[ck(db, table)]) return _keyCache[ck(db, table)];
    var cols = [];
    try {
      var rows = q("SELECT c.columnname AS c, c.iskey AS k, c.isparent AS p FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND c.isactive='Y'", [table]);
      var keys = rows.filter(function (r) { return r.k === 'Y'; });
      if (!keys.length) keys = rows.filter(function (r) { return r.p === 'Y'; });
      cols = keys.map(function (r) { return String(r.c).toLowerCase(); });
    } catch (e) { cols = []; }
    if (!cols.length) cols = [table + '_id'];
    return (_keyCache[ck(db, table)] = cols);
  }

  // is `col` an AD_Column.IsKey column of `table` (vs the IsParent fallback keyColsOf uses when a table has no IsKey column)
  var _realKey = {};
  function isRealKey(q, table, col, db) {
    var k = ck(db, table + '.' + col);
    if (k in _realKey) return _realKey[k];
    var r = false;
    try { r = q("SELECT 1 AS x FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND lower(c.columnname)=? AND c.iskey='Y' AND c.isactive='Y'", [table, col]).length > 0; } catch (e) { r = true; }
    return (_realKey[k] = r);
  }

  var _ddl = {};
  function ddlDefaults(trx, table) {
    var dk = ck(trx.dbId, table);
    if (_ddl[dk]) return _ddl[dk];
    var o = {};
    try { trx.q('SELECT columnname AS c, defaultvalue AS d FROM ad_ddl_default WHERE tablename=?', [table]).forEach(function (r) { o[r.c] = /^-?\d+(\.\d+)?$/.test(r.d) ? Number(r.d) : r.d; }); } catch (e) {}
    return (_ddl[dk] = o);
  }

  // ddlDefaultsOf(q, table) - the physical column DEFAULTs of a table, for a row written outside a Trx (the window's own New+Save): PO.saveNew omits null columns, so the DB default applies to it too.
  function ddlDefaultsOf(q, table) { return ddlDefaults({ q: q, dbId: '' }, String(table).toLowerCase()); }

  // ══ Trx — the unit of work ══════════════════════════════════════════════════════════════════════════════
  function Trx(query, env) {
    if (!(this instanceof Trx)) return new Trx(query, env);
    this.q = function (sql, params) { return (query(sql, params || []) || []).map(lc); };
    this.env = env || {};
    this.dbId = this.env.db || '';   // which database `query` reads (cache key part); '' = the ERP database
    this.ops = [];                 // the group, in write order
    this.pend = {};                // table -> idKey -> {row, orig, isNew, opIdx, deleted}
    this.log = [];                 // §-lines the rules emit (host prints them; the witness reads them)
    this._newSeq = 0;
  }
  // Trx.setSavepoint / rollback(savepoint) (DocManager.postDocument :390-470 posts every schema under one savepoint and rolls it back on an error): a deep copy of the
  // group + the pending overlay (they share row objects, so they are copied TOGETHER); callers re-read their row objects after a rollback.
  Trx.prototype.setSavepoint = function () {
    var snap = { ops: this.ops, pend: this.pend, n: this._newSeq, obs: (this._observed || []).length };
    try { return structuredClone(snap); } catch (e) { return JSON.parse(JSON.stringify(snap)); }
  };
  Trx.prototype.rollbackTo = function (sp) { this.ops = sp.ops; this.pend = sp.pend; this._newSeq = sp.n; if (this._observed) this._observed.length = Math.min(this._observed.length, sp.obs || 0); };   // observers queued after the savepoint are dropped with its writes
  Trx.prototype.keyCols = function (table) { return keyColsOf(this.q, table, this.dbId); };
  // single-column identity of a row: its key when the key is one column, else its <table>_uu (recorded identity).
  Trx.prototype.idCol = function (table) { var k = this.keyCols(table); return k.length === 1 ? k[0] : table + '_uu'; };
  Trx.prototype._p = function (table) { return (this.pend[table] = this.pend[table] || {}); };
  Trx.prototype._merge = function (table, base) {
    var idc = this.idCol(table), p = this._p(table), e = p[String(base[idc])];
    if (!e) return base;
    if (e.deleted) return null;
    return e.row;
  };
  Trx.prototype.get = function (table, id) {
    table = table.toLowerCase();
    var idc = this.idCol(table), p = this._p(table), e = p[String(id)];
    if (e) return e.deleted ? null : e.row;
    if (isNewId(id) || id == null) return null;
    return this._storedRow(table, idc, id);
  };
  Trx.prototype._storedRow = function (table, idc, id) { var r = this.q('SELECT * FROM ' + table + ' WHERE ' + idc + '=?', [id])[0]; return r || null; };   // the row as the database holds it (no overlay of this Trx)
  // committed(table, id) — is the row visible to a reader OUTSIDE this transaction (legacy: a statement run with a null trxName, e.g. Doc_AllocationHdr.getCashAcct :796 DB.getSQLValue(null, ...))?
  //   Not when this Trx created it, not when the host says it is not committed yet (env.uncommitted: a row made earlier in the host's open composite transaction, ws_kernel.js), else when it is stored.
  //   (bim-compiler prompts/SQLiteIDEMPIERE.md §G6-n.4. A row CHANGED in the transaction answers true: the outside reader sees its old values - callers that read a changed column outside are not ported.)
  Trx.prototype.committed = function (table, id) {
    table = table.toLowerCase();
    if (isNewId(id) || id == null) return false;
    var e = this._p(table)[String(id)]; if (e && e.isNew) return false;
    if (typeof this.env.uncommitted === 'function' && this.env.uncommitted(table, id)) return false;
    return e ? true : this._storedRow(table, this.idCol(table), id) != null;   // changed or deleted here: its stored row is still what the outside reader sees
  };
  // find(table, where{col:val}, orderBy[], opts) — base rows (host reader) overlaid with this Trx's pending writes.
  //   opts.exclude {col:val}: rows whose col is NULL or <> val (SQL `col IS NULL OR col<>?`); opts.ids [key,...]: only those keys. Both are pushed into the base SELECT (HS3: a caller that filtered
  //   the whole table in JS paid O(rows in the table) per call) AND applied to the overlay, so the answer is exactly what filtering the unrestricted answer would give.
  Trx.prototype.find = function (table, where, orderBy, opts) {
    table = table.toLowerCase(); where = where || {}; opts = opts || {};
    var cols = Object.keys(where), self = this, idc = this.idCol(table), seen = {}, out = [];
    var exc = Object.keys(opts.exclude || {}), idSet = null, base = [];
    if (opts.ids) { idSet = {}; opts.ids.forEach(function (i) { idSet[String(i)] = 1; }); }
    var anyNew = cols.some(function (c) { return isNewId(where[c]); });
    if (!anyNew) {
      var sql = 'SELECT * FROM ' + table, cl = cols.map(function (c) { return where[c] == null ? c + ' IS NULL' : c + '=?'; }), args = cols.filter(function (c) { return where[c] != null; }).map(function (c) { return where[c]; });
      exc.forEach(function (c) { cl.push('(' + c + ' IS NULL OR ' + c + '<>?)'); args.push(opts.exclude[c]); });
      var pk = idSet ? Object.keys(idSet).filter(function (k) { return !isNewId(k); }) : null;      // '#new:' keys exist only in the overlay; the base can only hold the rest
      if (pk && pk.length <= 800) { cl.push(idc + ' IN (' + pk.map(function () { return '?'; }).join(',') + ')'); pk.forEach(function (k) { args.push(/^-?\d+$/.test(k) ? Number(k) : k); }); }
      if (!(pk && !pk.length)) {
        sql += cl.length ? ' WHERE ' + cl.join(' AND ') : '';
        try { base = this.q(sql, args); } catch (e) { base = []; }
      }
    }
    base.forEach(function (b) { seen[String(b[idc])] = 1; var m = self._merge(table, b); if (m && match(m)) out.push(m); });
    var p = this._p(table);
    Object.keys(p).forEach(function (k) { var e = p[k]; if (seen[k] || e.deleted) return; if (match(e.row)) out.push(e.row); });
    function match(r) { return cols.every(function (c) { return same(r[c], where[c]); }) && exc.every(function (c) { return r[c] == null || String(r[c]) !== String(opts.exclude[c]); }) && (!idSet || idSet[String(r[idc])] === 1); }
    if (orderBy && orderBy.length) out.sort(function (a, b) {
      for (var i = 0; i < orderBy.length; i++) { var c = orderBy[i], x = a[c], y = b[c];
        var nx = Number(x), ny = Number(y), d = (!isNaN(nx) && !isNaN(ny)) ? nx - ny : String(x) < String(y) ? -1 : String(x) > String(y) ? 1 : 0;
        if (d) return d; }
      return 0;
    });
    return out;
  };
  // insert — PO.saveNew. Returns the live row; its key is '#new:i' until commit resolves {__opRef:i}.
  Trx.prototype.insert = function (table, fields, opts) {
    table = table.toLowerCase();
    var idc = this.idCol(table), row = {};
    for (var k in fields) if (Object.prototype.hasOwnProperty.call(fields, k)) row[k.toLowerCase()] = fields[k];
    var opIdx = this.ops.length, id = NEW + opIdx;
    // a key that is the dictionary's IsKey column gets the new-row placeholder (PO.saveNew assigns it); a table keyed only by its IsParent
    // column (C_AcctSchema_GL / _Default: key = C_AcctSchema_ID) KEEPS the parent id the caller gave (§MODEL-INSERT-KEEPKEY) unless that identity is taken in this Trx.
    var givenParent = this.keyCols(table).length === 1 && row[idc] != null && !isRealKey(this.q, table, idc, this.dbId) && !this._p(table)[String(row[idc])];
    // PO.saveNew :3530-3535 - a REPLICA keeps the key it was sent (`if (isReplication() && get_ID() > 0) no = get_ID()`): opts.keepKey, a real (non-placeholder) positive key not yet taken in this Trx
    var keepRecv = !!(opts && opts.keepKey) && this.keyCols(table).length === 1 && row[idc] != null && !isNewId(row[idc]) && Number(row[idc]) > 0 && !this._p(table)[String(row[idc])];
    if (givenParent || keepRecv) { /* keep row[idc] */ }
    else if (this.keyCols(table).length === 1) row[idc] = id;
    else { if (row[idc] == null) row[idc] = this.env.uuid ? this.env.uuid() : id; }
    // PO.saveNew omits null columns, so the physical column DEFAULT applies (data: ad_ddl_default, extracted from the
    // reference schema by erp/patches/build_ad_seed_patch.sh — never guessed).
    var dd = ddlDefaults(this, table);
    Object.keys(dd).forEach(function (c) { if (row[c] == null) row[c] = dd[c]; });
    if (row.ad_client_id == null && this.env.client != null) row.ad_client_id = this.env.client;
    if (row.isactive == null) row.isactive = 'Y';
    this.ops.push({ op_type: 'CRUD_CREATE', key: table, table: table, verb: 'create', id: null, cas: null, fields: row, stdDefaults: this.env.std || null });
    this._p(table)[String(row[idc])] = { row: row, orig: null, isNew: true, opIdx: opIdx };
    return row;
  };
  // update — PO.saveUpdate of the changed columns. Coalesces per row: ONE CRUD_UPDATE at the first write, old = the
  // value before this Trx, new = the final value (what a commit of one trxName leaves behind).
  Trx.prototype.update = function (table, row, changes) {
    table = table.toLowerCase();
    var idc = this.idCol(table), key = String(row[idc]), p = this._p(table), e = p[key];
    if (!e) { e = p[key] = { row: Object.assign({}, row), orig: Object.assign({}, row), isNew: false, opIdx: null }; }
    var real = {};
    // PO.set_Value -> setProcessedOn (PO.java:1108-1141): Processed turning true stamps ProcessedOn on any table that has the column (monotonic within the recorded clock).
    if (changes.processed === 'Y' && e.row.processed !== 'Y' && ('processedon' in e.row || columnsOf(this, table).processedon) && !Number(e.row.processedon) && !('processedon' in changes) && this.env.nowMillis != null)
      changes = Object.assign({}, changes, { processedon: this.env.nowMillis + (this._procSeq = (this._procSeq || 0) + 1) / 1000 });
    for (var c in changes) if (Object.prototype.hasOwnProperty.call(changes, c)) {
      var col = c.toLowerCase(), v = changes[c];
      if (v instanceof BigDecimal) v = N(v);
      if (!same(e.row[col], v) || (e.row[col] == null) !== (v == null)) real[col] = v;
      e.row[col] = v;
    }
    Object.keys(real).forEach(function (col) { row[col] = real[col]; });
    if (!Object.keys(real).length) return e.row;
    if (e.isNew) { Object.assign(this.ops[e.opIdx].fields, real); return e.row; }
    if (e.opIdx == null) { e.opIdx = this.ops.length; this.ops.push({ op_type: 'CRUD_UPDATE', key: table, table: table, verb: 'update', id: row[idc], idCol: idc === table + '_id' ? undefined : idc, changes: {} }); }
    var ch = this.ops[e.opIdx].changes;
    Object.keys(real).forEach(function (col) {
      // a column that returns to its pre-Trx value is no change at all: drop it from the op; an op left empty is dropped (§MODEL-TRX-NET)
      if (same(e.orig[col], real[col]) && (e.orig[col] == null) === (real[col] == null)) delete ch[col];
      else ch[col] = { old: e.orig[col] == null ? null : e.orig[col], new: real[col] };
    });
    if (!Object.keys(ch).length) { this.ops[e.opIdx] = null; e.opIdx = null; this.say('§MODEL-TRX-NET ' + table + ' ' + key + ' update nets to no-op — op dropped'); }
    return e.row;
  };
  Trx.prototype.del = function (table, row) {
    table = table.toLowerCase();
    var idc = this.idCol(table), key = String(row[idc]), p = this._p(table), e = p[key];
    if (e && e.isNew) { this.ops[e.opIdx] = null; e.deleted = true; return; }       // created+deleted in one trx = nothing
    if (e && e.opIdx != null) this.ops[e.opIdx] = null;
    p[key] = { row: row, orig: row, isNew: false, opIdx: this.ops.length, deleted: true };
    this.ops.push({ op_type: 'CRUD_DELETE', key: table, table: table, verb: 'delete', id: row[idc], idCol: idc === table + '_id' ? undefined : idc, tombstone: true, reversible: true });
  };
  Trx.prototype.say = function (line) { this.log.push(line); };
  // groupOps — the final group: drop nulls, renumber, turn '#new:i' into {__opRef:<final index>}.
  Trx.prototype.groupOps = function () {
    var map = {}, out = [];
    this.ops.forEach(function (o, i) { if (o) { map[i] = out.length; out.push(o); } });
    // a '#new:i' INSIDE a longer text (a Doc.post AD_Note Reference "MInOut[<id>-<docno>,...]") becomes the token {{opref:<final index>}}, which the host
    // (crud_overlay._resolveOpRefs) replaces with the pk that op gets - the same id law as the {__opRef} FKs.
    function fix(v) { if (isNewId(v)) { var i = Number(v.slice(NEW.length)); return { __opRef: map[i] }; }
      if (typeof v === 'string' && v.indexOf(NEW) > 0) return v.replace(/#new:(\d+)/g, function (m, d) { return map[Number(d)] == null ? m : '{{opref:' + map[Number(d)] + '}}'; });
      return v; }
    this._opMap = map;                       // Trx op index -> final group index: the observers' key resolution after commit (MV.deliverObserved)
    var tail = [], self = this;
    var res = out.map(function (o, oi) {
      var c = JSON.parse(JSON.stringify(o));
      // a CREATE whose FK points at a row created LATER in the group (invoice.C_Payment_ID ← the payment its own
      // completeIt makes) cannot be resolved in apply order → write it as a trailing UPDATE of the created row.
      if (c.fields) Object.keys(c.fields).forEach(function (k) {
        var f = fix(c.fields[k]);
        if (f && typeof f === 'object' && f.__opRef === oi) { delete c.fields[k]; return; }   // its own key: the host assigns it (listTip -opId)
        if (f && typeof f === 'object' && f.__opRef != null && f.__opRef > oi) { delete c.fields[k]; var tic = self.idCol(c.table);   // a table without a single key column is addressed by its <table>_uu, as every other UPDATE of it (Trx.update): without idCol the applier wrote WHERE <table>_id=? (W-GROUPOPS-COMPOSITE)
          tail.push({ op_type: 'CRUD_UPDATE', key: c.table, table: c.table, verb: 'update', id: { __opRef: oi }, idCol: tic === c.table + '_id' ? undefined : tic, changes: (function () { var ch = {}; ch[k] = { old: null, new: f }; return ch; })() }); }
        else c.fields[k] = f;
      });
      if (c.changes) Object.keys(c.changes).forEach(function (k) {
        var f = fix(c.changes[k].new);
        if (f && typeof f === 'object' && f.__opRef != null && f.__opRef > oi) { var ch = {}; ch[k] = { old: c.changes[k].old, new: f }; delete c.changes[k];
          tail.push({ op_type: 'CRUD_UPDATE', key: c.table, table: c.table, verb: 'update', id: c.id, idCol: c.idCol, changes: ch }); }
        else c.changes[k].new = f;
      });
      if (isNewId(c.id)) c.id = fix(c.id);
      return c;
    });
    return res.concat(tail);
  };

  // newPO(trx, table, fields) — `new X(ctx,0,trx)`: PO.setStandardDefaults (PO.java:1973-2001: Processed/Processing/
  // Posted='N' only where the table HAS the column, IsActive='Y', client/org). The generated X_<Table>(ctx,0) ctor bodies are
  // COMMENTED OUT in this iDempiere (X_C_Order.java:43 `/** if (C_Order_ID == 0) {…} */`), so AD_Column.DefaultValue is NOT stamped here (that is
  // GridTab.dataNew / getDefault, ad_callout.js); the M class ctor's setInitialDefaults come from MODEL[table].initialDefaults, and the physical column DEFAULTs
  // (ad_ddl_default) apply at Trx.insert. (§MODEL-NEWPO-JAVA — deleted the AD-mandatory-default stamping that Java does not do.)
  var GEN_DEFAULTS = {};   // table -> { src, init: {col: value}, clock: [col] } — model_initial_defaults.js registers it (setGeneratedDefaults)
  function setGeneratedDefaults(g) { GEN_DEFAULTS = g || {}; }
  // initialDefaultsOf(table) — what newPO stamps from the ctor (generated + hand, hand wins; clock columns not included): one source for every writer (genesis install too)
  function initialDefaultsOf(table) { table = String(table).toLowerCase(); var o = {}, g = GEN_DEFAULTS[table], M = MODEL[table];
    if (g) Object.keys(g.init).forEach(function (c) { o[c] = g.init[c]; }); if (M && M.initialDefaults) Object.keys(M.initialDefaults).forEach(function (c) { o[c] = M.initialDefaults[c]; }); return o; }
  function newPO(trx, table, fields) {
    table = table.toLowerCase();
    var row = {}, env = trx.env;
    // the M class ctor's setInitialDefaults: the GENERATED table first (model_initial_defaults.js, extracted from the iDempiere source, all classes), then a hand-registered
    //   MODEL[table].initialDefaults on top (bim-compiler MIGRATE_INSTALL_TENANT.md §G1-SPEC, W-GENESIS-COMPLETE)
    var Gd = GEN_DEFAULTS[table]; if (Gd) { Object.keys(Gd.init).forEach(function (c) { row[c] = Gd.init[c]; }); if (Gd.clock) Gd.clock.forEach(function (c) { row[c] = trx.env.date; }); }
    var M = MODEL[table]; if (M && M.initialDefaults) Object.keys(M.initialDefaults).forEach(function (c) { row[c] = M.initialDefaults[c]; });
    if (M && M.initialClock) M.initialClock.forEach(function (c) { row[c] = trx.env.date; });   // the ctor's new Timestamp(System.currentTimeMillis()) defaults (ERP_WS_API.md S2: a WS-created order)
    var cols0 = columnsOf(trx, table);   // only the columns the table has (C_InvoiceLine/C_InvoiceTax carry no Posted/Processing)
    ['processed', 'processing', 'posted'].forEach(function (c) { if (cols0[c]) row[c] = 'N'; });
    row.isactive = 'Y';
    if (env.client != null) row.ad_client_id = env.client;
    if (env.org != null) row.ad_org_id = env.org;
    for (var k in fields) if (Object.prototype.hasOwnProperty.call(fields, k)) row[k.toLowerCase()] = fields[k];
    return row;
  }

  // ══ PO.copyValues(from, to, AD_Client_ID, AD_Org_ID) (PO.java:1431-1485) — every AD_Column of the table that is not virtual,
  // key, UUID, standard (AD_Client/AD_Org/IsActive/Processing/Created*/Updated*; MColumn.java:277-291) and IsAllowCopy='Y'
  var STD = /^(ad_client_id|ad_org_id|isactive|processing|created|createdby|updated|updatedby)$/, _cc = {};
  function copyCols(trx, table) {
    var dk = ck(trx.dbId, table);
    if (_cc[dk]) return _cc[dk];
    var out = [];
    trx.q("SELECT lower(c.columnname) AS c, c.iskey AS k, c.isallowcopy AS ac, c.columnsql AS s FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND c.isactive='Y'", [table])
      .forEach(function (r) {
        if ((r.s != null && r.s !== '') || r.k === 'Y' || r.c === table + '_uu' || STD.test(r.c) || r.ac !== 'Y') return;
        out.push(r.c);
      });
    return (_cc[dk] = out);
  }
  function copyValues(trx, table, from, to, client, org) {
    var f = from.row || from;
    copyCols(trx, table).forEach(function (c) { if (Object.prototype.hasOwnProperty.call(f, c)) to.set(c, f[c]); });
    to.set('ad_client_id', client); to.set('ad_org_id', org);
  }

  // ══ PO — a record handle (Java PO): pending changes over the live row; save() = PO.save through save() below
  // (beforeSave → validators → saveNew/DocumentNo → afterSave), saveEx throws. A new handle starts from newPO (ctor defaults).
  function PO(trx, table, row, fields) { this.trx = trx; this.table = String(table).toLowerCase(); this.row = row || null; this.ch = fields ? Object.assign({}, fields) : {}; this.p = {}; this.m_isReplication = false; }
  PO.prototype.get = function (c) { c = c.toLowerCase(); return Object.prototype.hasOwnProperty.call(this.ch, c) ? this.ch[c] : (this.row ? this.row[c] : null); };
  PO.prototype.set = function (c, v) {
    var k = c.toLowerCase();
    if (this.setErrors) this.setErrors = this.setErrors.filter(function (e) { return e.col !== k; });   // PO.set_Value :972 m_setErrors[index] = null: a value set later clears what the column remembered
    this.ch[k] = v instanceof BigDecimal ? N(v) : v; return this;
  };
  PO.prototype.id = function () { return this.row ? this.row[this.trx.idCol(this.table)] : null; };
  PO.prototype.is_new = function () { return !this.row; };
  PO.prototype.values = function () { return Object.assign({}, this.row || {}, this.ch); };
  // PO.setReplication / isReplication / saveReplica (PO.java:2968-2973, :5810-5821): the flag applies to ONE save (reset after it, :2789), saveReplica = setReplication(true) + saveEx()
  PO.prototype.setReplication = function (b) { this.m_isReplication = !!b; return this; };
  PO.prototype.isReplication = function () { return this.m_isReplication; };
  PO.prototype.saveReplica = function (isFromReplication) { this.m_isReplication = isFromReplication == null ? true : !!isFromReplication; return this.saveEx(); };
  // The generated set<X>_ID(int) setter: an id < 1 is set_Value(col, null); PO.set_Value on a MANDATORY column (AD_Column.IsMandatory) with null remembers the error (PO.java:997-1004
  //   log.saveError("FillMandatory", ColumnName); m_setErrors[index]) and the next save() refuses it (PO.java:2438-2451). Used where a ported constructor/setter chain sets an id that can be 0.
  var _mand = {};
  // §D12.2 U1 (SQL_DOCTOR.md) - the twin logger (clog.js): legacy's saveError reaches the user's log (Help > About > Errors) at its legacy level.
  function _CLog() { try { return (typeof module !== 'undefined' && module.exports) ? require('./clog.js') : (typeof window !== 'undefined' ? window.CLog : null); } catch (e) { return null; } }
  // the logger of a PO = CLogger.getCLogger(getClass()) (PO.java:380); the class = DefaultModelFactory.getClass :145-176: strip a prefix shorter than 3 (AD_, C_, M_), drop the
  //   underscores, org.compiere.model.M<name>. NOT done: the X_<Table> fallback when legacy has no M class (the twin cannot see legacy's classes; W-ERRORS-TAB measures X of N).
  var _modelCls = {};
  function modelClassOf(trx, table) {
    var k = String(table).toLowerCase(); if (_modelCls[k]) return _modelCls[k];
    var tn = k; try { var r = trx.q('SELECT tablename AS t FROM ad_table WHERE lower(tablename)=?', [k])[0]; if (r && r.t) tn = r.t; } catch (e) { /* a scratch db without AD_Table */ }
    var i = tn.indexOf('_'), n = i > 0 && i < 3 ? tn.substring(i + 1) : tn;
    return (_modelCls[k] = 'org.compiere.model.M' + n.replace(/_/g, ''));
  }
  function logSaveError(cls, method, AD_Message, message) { var C = _CLog(); if (C) C.CLogger.getCLogger(cls).saveErrorp(method, AD_Message, message); }
  function isMandatoryCol(trx, table, col) {
    var dk = ck(trx.dbId, table + '.' + col); if (_mand[dk] !== undefined) return _mand[dk];
    var r = trx.q("SELECT c.ismandatory AS m, c.columnname AS n FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND lower(c.columnname)=? AND c.isactive='Y'", [table, col.toLowerCase()])[0];
    return (_mand[dk] = r && r.m === 'Y' ? String(r.n) : '');   // the column's own name, '' = not mandatory
  }
  PO.prototype.setID = function (c, v) {
    var id = v == null || v === '' || Number(v) === 0 ? null : v;   // Java: < 1; the twin's id law (a row made through the op log has a NEGATIVE synthetic key): 'no id' = null or 0
    this.set(c, id);
    var mc = id == null ? isMandatoryCol(this.trx, this.table, c) : '';   // saveError(FillMandatory, Msg.getElement(column) + " - " + column), PO.java:2442
    if (mc) { (this.setErrors = this.setErrors || []).push({ col: c.toLowerCase(), msg: '@FillMandatory@@' + mc + '@ - ' + mc }); this.trx.say('§MODEL-SEVERE ' + this.table + '.saveError: FillMandatory - ' + c); logSaveError(modelClassOf(this.trx, this.table), 'set_Value', 'FillMandatory', c); }   // PO.java:1001 (in set_Value :961)
    return this;
  };
  PO.prototype.save = function () {
    var repl = this.m_isReplication; this.m_isReplication = false;
    if (this.setErrors && this.setErrors.length) { this.error = this.setErrors[0].msg; this.setErrors = null; return false; }   // PO.save :2438-2451 m_setErrorsFilled
    var r = save(this.trx, this.table, this.row, this.ch, repl ? { isReplication: true } : null);
    if (!r.ok) { this.trx.say('§MODEL-PO save ' + this.table + ' refused: ' + r.error); this.error = r.error; return false; }
    this.row = r.row; this.ch = {}; return true;
  };
  PO.prototype.saveEx = function () { if (!this.save()) throw new Error('SaveError ' + this.table + ': ' + this.error); return this; };
  PO.prototype.load = function () { if (this.row) this.row = this.trx.get(this.table, this.id()) || this.row; return this; };
  PO.prototype.deleteEx = function () { var repl = this.m_isReplication; this.m_isReplication = false; var r = remove(this.trx, this.table, this.row, repl ? { isReplication: true } : null); if (!r.ok) throw new Error('DeleteError ' + this.table + ': ' + r.error); };
  function po(trx, table, rowOrId) { if (rowOrId == null) return null; var r = typeof rowOrId === 'object' ? rowOrId : trx.get(table, rowOrId); return r ? new PO(trx, table, r) : null; }
  function newRecord(trx, table, fields) { return new PO(trx, table, null, newPO(trx, table, fields || {})); }

  // PO.saveEx on a plain row + changes map: save(), THROWING AdempiereException(error) like Java saveEx (was processes/support_pay.js saveRow)
  function saveEx(trx, table, row, changes) { var r = save(trx, table, row, changes); if (!r.ok) throw new Error(r.error || 'SaveError'); return r.row; }

  // ══ the model registry — ONE: ad_modelval.js. Model classes (afterSave etc.) + validators share it ══════════
  // LAYERED (Host work H1, layered_registry.js): the core classes are layer 'core'/rank 0; a plugin bundle registers with {owner, rank:1} like an OSGi IModelFactory (service.ranking) and stopping it removes ITS layers, so the core hooks are
  //   effective again. MODEL[table] is the MATERIALISED view (per hook: the highest layer defining it) - readers are unchanged. No opts => owner 'core', exactly the old merge behaviour.
  var MODEL = {}, MODEL_L = LR.create();   // table -> { beforeSave(trx,row,isNew,old), afterSave(trx,row,isNew,old), afterDelete(trx,row) } — the M*.java overrides
  function _remodel(t) {
    var ls = MODEL_L.layers(t);
    if (!ls.length) delete MODEL[t]; else MODEL[t] = Object.assign.apply(null, [{}].concat(ls.map(function (r) { return r.value; })));
  }
  function registerModel(table, impl, opts) { var t = table.toLowerCase(); MODEL_L.add(t, impl, opts); _remodel(t); }
  function unregisterModel(table, owner) { var t = table.toLowerCase(), n = MODEL_L.remove(t, owner); _remodel(t); return n; }
  // §EVENT_SEQ - the ordered trace of model events (prompts/ERP_FRIENDLY_OPS_LENS.md §8). Off unless env.eventSeq is set; then every
  // model/validator/write/doc-action step of save(), remove() and processIt() appends { n, event, table } to trx._events and says one line.
  // ids are left out on purpose (temporary ids differ between runs); the sequence compares by (event, table).
  function ev(trx, event, table) {
    if (!trx || !trx.env || !trx.env.eventSeq) return;
    var n = (trx._evSeq = (trx._evSeq || 0) + 1); (trx._events = trx._events || []).push({ n: n, event: event, table: table });
    trx.say('§EVENT_SEQ n=' + n + ' table=' + table + ' event=' + event);
  }
  function fire(trx, timing, table, row, extra) {
    ev(trx, 'V.' + timing, table);
    if (!MV || typeof MV.fireHooks !== 'function') return null;
    var r = MV.fireHooks(timing, Object.assign({ table: table, record: row }, extra || {}), Object.assign({ trx: trx }, trx.env.ctx || {}));
    return r && !r.ok ? (r.error || ('blocked by ' + r.blocked)) : null;
  }
  // ── observers (the bus's OBSERVE class, ad_modelval.js): post* events and {observe:true} subscriptions are QUEUED on the Trx (trx._observed) and delivered by the host AFTER the group committed
  //   (deliverObserved below). A save/remove that fails drops what it queued; a savepoint rollback drops its share; a run() that refuses returns none. Nothing is queued when nobody observes.
  function obsMark(trx) { return (trx._observed || []).length; }
  function obsTrunc(trx, n) { if (trx._observed && trx._observed.length > n) trx._observed.length = n; }
  function postEvent(trx, timing, table, row, old, repl) {                   // PO.java:2799-2804 / :4544 postEvent(PO_POST_CREATE | PO_POST_UPADTE | PO_POST_DELETE)
    var topic = MV.topicOf ? MV.topicOf(timing) : null;
    if (!topic || !MV.hasObservers || !MV.hasObservers(table, topic)) return;
    MV.queueObserve(trx._observed || (trx._observed = []), topic, { table: table, record: row, recordOld: old || null, isReplication: !!repl });
  }
  // ── the DB's unique-index refusal (B0, prompts/TEAM_REPLICATION_PLUGIN_STUDY.md §13.2 — Witness: W-IMPORT-ORDER UNIQUE) ────────────────────────────────────────────────────────────────────────────────
  // Legacy's database refuses a duplicate key at INSERT and at UPDATE: PostgreSQL "ERROR: duplicate key value violates unique constraint <index> / Detail: Key (cols)=(vals) already exists." The list of those indexes
  // is ad_ddl_unique (= pg_indexes of the reference schema, patches/ad_seed.db.sql); the SQLite file carries no index, so the check is made HERE, once, on the save path every ported process and the WebServices use
  // (ws_adinterface.js had the only copy; it now calls nothing - ML.save reaches this). NULL columns never collide (a unique index ignores a row with a NULL key column). The scan is the Trx's own view
  // (find: base rows overlaid with this transaction's pending writes), so a duplicate of a row written earlier in the SAME transaction is refused too, as the DB would. Columns that carry a physical DEFAULT
  // (ad_ddl_default) count with that value, as Trx.insert will stamp it. changed (UPDATE only): the row's changed column names - PostgreSQL re-checks an index only when its key changes, and a seed that already
  // holds a duplicate must stay editable; omit it to check every index. Returns the PG text, or null.
  function uniqueError(trx, table, row, selfId, changed) {
    table = String(table).toLowerCase();
    var ix; try { ix = trx.q('SELECT indexname, columns FROM ad_ddl_unique WHERE tablename=?', [table]); } catch (e) { return null; }   // a database without the index list (a scratch db): nothing to enforce
    ix = ix || [];
    // <table>_uu_idx (migrate-recover F3): legacy has a UNIQUE (GLOBAL) index on <table>_uu for 901 tables (pg_indexes, idempiere_test) but the list above is a hashed base file (team base hash) and carries none.
    //   The index is derived here from the column, so a supplied UU already held is refused like the DB would. Global, as legacy: the migration loader salts the deterministic UUs of a file with the target
    //   tenant (odoo_migrate_form.mjs saltUU), so one export loaded into two companies never collides (prompts/MIGRATE_INSTALL_TENANT.md §RECOVER).
    var uuc = table + '_uu';
    if (row[uuc] != null && row[uuc] !== '' && !ix.some(function (x) { return String(x.columns) === uuc; })) ix = ix.concat([{ indexname: uuc + '_idx', columns: uuc }]);
    if (!ix.length) return null;
    var idc = trx.idCol(table), dd = ddlDefaults(trx, table);
    for (var i = 0; i < ix.length; i++) {
      var cs = String(ix[i].columns).split(',').map(function (c) { return c.trim().toLowerCase(); }), vals = [], where = {}, skip = false;
      if (changed && !cs.some(function (c) { return changed.indexOf(c) >= 0; })) continue;
      cs.forEach(function (c) { var v = row[c]; if (v == null && dd[c] != null) v = dd[c]; if (v == null && c === 'ad_client_id' && trx.env.client != null) v = trx.env.client; if (v == null) skip = true; vals.push(v); where[c] = v; });   // Trx.insert stamps AD_Client_ID from the session when the row has none
      if (skip) continue;                                                                                                // NULLs never collide
      if (cs.length === 1 && cs[0] === idc && isNewId(vals[0])) continue;                                                // a key still to be assigned (placeholder) cannot be taken
      var hit = trx.find(table, where).filter(function (r) { return selfId == null || String(r[idc]) !== String(selfId); })[0];
      // who holds the key: a row of the tenant, or a row this same transaction made (isNewId) - said in the log only; the legacy error text below is unchanged
      if (hit) trx.say('§MODEL-UNIQUE table=' + table + ' key=(' + cs.join(', ') + ')=(' + vals.join(', ') + ') held_by=' + (isNewId(hit[idc]) ? 'this-load' : 'tenant'));
      if (hit) return 'ERROR: duplicate key value violates unique constraint "' + ix[i].indexname + '"\n  Detail: Key (' + cs.join(', ') + ')=(' + vals.join(', ') + ') already exists.';   // PG's own Detail line
    }
    return null;
  }
  // ── the DB's NOT NULL refusal (G2, bim-ootb prompts/CAPEX_DASHBOARD.md §5.73 — Witness: W-DDL-NOTNULL) ────────────────────────────────────────────────────────────────────────────────────────────────
  // Legacy has no Java check for an unset mandatory column (PO.saveNew PO.java:3520; isMandatoryOK :2104 is deprecated and uncalled): PostgreSQL refuses the row,
  // "ERROR: null value in column "<col>" of relation "<table>" violates not-null constraint". The list is ad_ddl_notnull.js (information_schema.columns is_nullable='NO' of the reference
  // schema, per table in ordinal order = the attribute Postgres names first; * = the column has a physical DEFAULT). It is a script file, not a DB table, so the Team BASE hash does not move.
  // INSERT (isNew): PO.doInsert omits null columns (PO.java:3735), so a defaulted column is filled by the DB and never refused; the key (:3528 getNextID), <table>_uu (:3547-3554) and the
  // standard columns (PO.setStandardDefaults :1973-2001, stamped by the host commit from the session) are PO's own. UPDATE: PO.doUpdate sends NULL, so every CHANGED column is checked (a stored
  // row that already holds a null stays editable, the uniqueError precedent). A listed column this host's table does not have is skipped. Returns the PG text, or null.
  var _nn = {}, _nnAbsentSaid = false, NN_STD = /^(created|createdby|updated|updatedby|ad_client_id|ad_org_id|isactive)$/;
  function notNullList() { if (typeof globalThis !== 'undefined' && globalThis.AD_DDL_NOTNULL === false) return null;   // a host that states it has no list (W-DDL-NOTNULL nolist)
    return (typeof globalThis !== 'undefined' && globalThis.AD_DDL_NOTNULL) || (typeof module !== 'undefined' && module.exports && (function () { try { return require('./ad_ddl_notnull.js'); } catch (e) { return null; } })()) || null; }
  function notNullCols(trx, table) {
    var dk = ck(trx.dbId, table); if (_nn[dk]) return _nn[dk];
    var L = notNullList(); if (!L) { if (!_nnAbsentSaid) { _nnAbsentSaid = true; trx.say('§MODEL-NOTNULL list=absent (ad_ddl_notnull.js not loaded on this host: NOT NULL is not enforced)'); } return []; }
    var raw = L[table]; if (!raw) return (_nn[dk] = []);
    var have = {}; try { trx.q('PRAGMA table_info("' + table.replace(/"/g, '') + '")').forEach(function (r) { have[String(r.name).toLowerCase()] = 1; }); } catch (e) {}
    return (_nn[dk] = String(raw).split(',').map(function (c) { var d = c.charAt(c.length - 1) === '*'; return { c: d ? c.slice(0, -1) : c, d: d }; }).filter(function (x) { return have[x.c]; }));
  }
  function notNullError(trx, table, row, isNew, changed, skip) {
    table = String(table).toLowerCase();
    var cs = notNullCols(trx, table); if (!cs.length) return null;
    var idc = isNew ? trx.idCol(table) : null, uuc = table + '_uu', dd = isNew ? ddlDefaults(trx, table) : null;
    // PO.saveNew assigns the key only when the table HAS a key column ending _ID (PO.java:3523-3528, hasKeyColumn = an IsKey column); a table keyed by its parent (C_AcctSchema_GL: C_AcctSchema_ID,
    //   AD_Ref_Table: AD_Reference_ID) takes that id from the caller, and the DB refuses the row without it (found by W-HOST-NOTNULL H1, CAPEX_DASHBOARD.md §5.74)
    if (idc && !(/_id$/.test(idc) && isRealKey(trx.q, table, idc, trx.dbId))) idc = null;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i].c;
      if (isNew) { if (cs[i].d || dd[c] != null || c === idc || c === uuc || NN_STD.test(c) || (skip && skip.indexOf(c) >= 0)) continue; }
      else if (!changed || changed.indexOf(c) < 0) continue;
      if (row[c] == null) { trx.say('§MODEL-NOTNULL table=' + table + ' column=' + c + ' at=' + (isNew ? 'insert' : 'update')); return 'ERROR: null value in column "' + c + '" of relation "' + table + '" violates not-null constraint'; }
    }
    return null;
  }
  // §D12.2 (d): DB.java:849-851 logs TWO SEVERE records, the statement (sql + " [" + trxName + "]") and saveError("DBExecuteError", e); the twin refuses BEFORE running the
  //   statement (notNullError), so only the saveError record exists (stated in SQL_DOCTOR.md §D12.2 RESULT).
  var NN_SAVED = 'DBExecuteError:';   // the saved error of a failed statement: DB.java:852 log.saveError("DBExecuteError", e), joined as "DBExecuteError:<text>" (PO.java:6025, GridTable.java:1795)
  // save — PO.save (PO.java saveNew/saveUpdate): beforeSave → validators → write → afterSave → validators.
  // opts.isReplication = PO.saveReplica(true): the AFTER timing is the *_REPLICATION one INSTEAD of afterNew/afterChange (PO.java:2783-2789; the twin's AFTER_SAVE alias is a NEW-or-CHANGE alias so it
  //   does not fire either), the received key is kept (Trx.insert keepKey, :3530-3535). The BEFORE timings and the model class's beforeSave/afterSave are not replica-gated in legacy.
  function save(trx, table, row, changes, opts) {
    var mark = obsMark(trx), r = _save(trx, table, row, changes, opts);
    if (!r.ok) obsTrunc(trx, mark);
    return r;
  }
  function _save(trx, table, row, changes, opts) {
    table = table.toLowerCase();
    var repl = !!(opts && opts.isReplication), rx = repl ? { isReplication: true } : null;
    var isNew = row == null, M = MODEL[table] || {}, old = isNew ? null : Object.assign({}, row);
    var rec = isNew ? Object.assign({}, changes) : Object.assign({}, row, changes);
    if (!isNew && !Object.keys(changes || {}).some(function (k) { var a = row[k], b = changes[k]; return !same(a, b) || (a == null) !== (b == null); })) return { ok: true, row: row };   // PO.save :2425 — !newRecord && !is_Changed() → true, no hooks
    if (M.beforeSave) { ev(trx, 'M.beforeSave', table); var e0 = M.beforeSave(trx, rec, isNew, old); if (e0) return { ok: false, error: e0 }; }
    var e1 = fire(trx, isNew ? 'BEFORE_NEW' : 'BEFORE_CHANGE', table, rec, Object.assign({ recordOld: old }, rx)) || fire(trx, 'BEFORE_SAVE', table, rec, Object.assign({ recordOld: old }, rx));
    if (e1) return { ok: false, error: e1 };
    var live;
    if (isNew) { saveNewNumbers(trx, table, rec); var en = notNullError(trx, table, rec, true); if (en) { /* DB.java:849-851 */ logSaveError('org.compiere.util.DB', 'executeUpdate', 'DBExecuteError', en); return { ok: false, error: NN_SAVED + en }; } var eu = uniqueError(trx, table, rec, null); if (eu) return { ok: false, error: eu }; ev(trx, 'WRITE_INSERT', table); live = trx.insert(table, rec, repl ? { keepKey: true } : null); }   // the DB refuses a duplicate key at the INSERT (B0)
    else { var ch = {}; for (var k in rec) if (!same(rec[k], row[k]) || (rec[k] == null) !== (row[k] == null)) ch[k] = rec[k];
      if (Object.keys(ch).length && trx.env && trx.env.now) {   // PO.doUpdate (PO.java:3181-3190): when anything changed and Updated was not set explicitly, Updated := now (UpdatedBy := the session user); SODA's watermark (Export2Queue rule, POS_PLUGIN_LOCAL_FIRST §28.1) reads it. SQLITE_GAP found by bridge/witness_soda_parity.js §SODAP_DELTA.
        if ('updated' in rec && !(changes && Object.prototype.hasOwnProperty.call(changes, 'updated'))) { ch.updated = rec.updated = trx.env.now; }
        if ('updatedby' in rec && trx.env.user != null && !(changes && Object.prototype.hasOwnProperty.call(changes, 'updatedby'))) { ch.updatedby = rec.updatedby = Number(trx.env.user); } }
      var en2 = notNullError(trx, table, rec, false, Object.keys(ch)); if (en2) { /* DB.java:849-851 */ logSaveError('org.compiere.util.DB', 'executeUpdate', 'DBExecuteError', en2); return { ok: false, error: NN_SAVED + en2 }; }
      var eu2 = uniqueError(trx, table, rec, row[trx.idCol(table)], Object.keys(ch)); if (eu2) return { ok: false, error: eu2 }; ev(trx, 'WRITE_UPDATE', table); live = trx.update(table, row, ch); }   // ... and at the UPDATE of an indexed column (B0)
    if (M.afterSave) { ev(trx, 'M.afterSave', table); var e2 = M.afterSave(trx, live, isNew, old); if (e2) return { ok: false, error: e2 }; }
    var e3 = fire(trx, isNew ? (repl ? 'AFTER_NEW_REPLICATION' : 'AFTER_NEW') : (repl ? 'AFTER_CHANGE_REPLICATION' : 'AFTER_CHANGE'), table, live, Object.assign({ recordOld: old }, rx))
          || (repl ? null : fire(trx, 'AFTER_SAVE', table, live, { recordOld: old }));
    if (e3) return { ok: false, error: e3 };
    if (repl) trx.say('§BUS_REPLICA table=' + table + ' ' + (isNew ? 'new' : 'change') + ' fired=' + (isNew ? 'afterNewReplication' : 'afterChangeReplication') + ' (not ' + (isNew ? 'afterNew' : 'afterChange') + ') key=' + live[trx.idCol(table)]);
    postEvent(trx, isNew ? 'POST_CREATE' : 'POST_UPDATE', table, live, old, repl);
    docValue(trx, table, live, isNew);   // PO.saveFinish :2806-2817 — after the post event, every save (new or change)
    (trx._saved = trx._saved || {})[table + ':' + live[trx.idCol(table)]] = Object.assign({}, live);   // PO.save resets is_ValueChanged: the next save of the SAME PO diffs from here (runWorkflow §DOC-SAVE)
    return { ok: true, row: live };
  }
  // fireReplica(trx, table, row, {isNew}) — the REPLICA timing of a row RECEIVED from another device that the Team projection has ALREADY placed (bim-compiler prompts/TEAM_REPLICATION_PLUGIN_STUDY.md
  //   §13.2, 2.6). Legacy fires TYPE_AFTER_NEW_REPLICATION / TYPE_AFTER_CHANGE_REPLICATION inside po.saveReplica (PO.java:2783-2789); here the row is placed by the projection (the comm log is the
  //   truth: reorder, refold, all-or-none) and the core then fires the SAME after-timing (stages 1-4: validators, client validators, AD_Table_ScriptValidator rows, handlers) and the post*
  //   observer with isReplication. Writes the listeners make ride the caller's group. NAMED deviations: no BEFORE timing (the row is already placed, a veto could not take effect - §9.3 item 1);
  //   recordOld is not known for a received change (null); a received delete fires nothing. Returns {ok, error} - the caller (the host) decides what a listener error does (§13.2: dropped, recorded).
  function fireReplica(trx, table, row, opts) {
    table = String(table).toLowerCase(); var isNew = !!(opts && opts.isNew);
    var timing = isNew ? 'AFTER_NEW_REPLICATION' : 'AFTER_CHANGE_REPLICATION';
    var e = fire(trx, timing, table, row, { recordOld: null, isReplication: true });
    if (e) return { ok: false, error: e };   // fireReplica
    trx.say('§BUS_REPLICA table=' + table + ' received ' + (isNew ? 'new' : 'change') + ' fired=' + (isNew ? 'afterNewReplication' : 'afterChangeReplication') + ' key=' + (row ? row[trx.idCol(table)] : null));
    postEvent(trx, isNew ? 'POST_CREATE' : 'POST_UPDATE', table, row, null, true);   // received-row observers
    return { ok: true, row: row };
  }
  // saveReplica — PO.saveReplica(true) (PO.java:2968-2973): the save of a row RECEIVED from another station - fires the replica timings, keeps its key. Phase 1 seam: nothing in the host calls it yet.
  function saveReplica(trx, table, row, changes) { return save(trx, table, row, changes, { isReplication: true }); }
  function saveReplicaEx(trx, table, row, changes) { var r = saveReplica(trx, table, row, changes); if (!r.ok) throw new Error(r.error || 'SaveError'); return r.row; }
  // PO.saveNew :3563-3605 — a new row's DocumentNo ('<…>' = a preview → empty) from C_DocTypeTarget_ID when the table has that
  // column else C_DocType_ID (MSequence by doctype, may return null), else the table's DocumentNo_<Table> sequence; an empty
  // Value likewise from the table sequence (not for M_AttributeInstance / AD_TableAttribute / AD_SysConfig / T_*).
  var _cols = {}, _alloc = null;
  function setDocNoAllocator(a) { _alloc = a; }
  function columnsOf(trx, table) {
    var dk = ck(trx.dbId, table);
    if (_cols[dk]) return _cols[dk];
    var o = {}, tn = null;
    try { trx.q("SELECT c.columnname AS c, t.tablename AS t, c.columnsql AS s FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND c.isactive='Y'", [table])
      .forEach(function (r) { o[String(r.c).toLowerCase()] = { name: r.c, virtual: r.s != null && r.s !== '' }; tn = r.t; }); } catch (e) {}
    o.__tableName = tn || table;
    return (_cols[dk] = o);
  }
  function saveNewNumbers(trx, table, rec) {
    if (!_alloc || /^t_/.test(table)) return;
    var cols = columnsOf(trx, table), tn = cols.__tableName;
    if (cols.documentno) {
      var value = rec.documentno == null ? null : String(rec.documentno);
      if (value != null && /^<.*>$/.test(value)) value = null;
      if (value == null || value.length === 0) {
        var dtc = cols.c_doctypetarget_id ? 'c_doctypetarget_id' : cols.c_doctype_id ? 'c_doctype_id' : null;
        if (dtc) value = _alloc.byDocType(trx, Number(rec[dtc] || 0), false, rec);
        if (value == null) value = _alloc.byTable(trx, tn, rec);
        rec.documentno = value;
      }
    }
    if (!/^(m_attributeinstance|ad_tableattribute|ad_sysconfig)$/.test(table) && cols.value && !cols.value.virtual) {
      if (rec.value == null || String(rec.value).length === 0) rec.value = _alloc.byTable(trx, tn, rec);
    }
  }
  function remove(trx, table, row, opts) {
    var mark = obsMark(trx), r = _remove(trx, table, row, opts);
    if (!r.ok) obsTrunc(trx, mark);
    return r;
  }
  // PO.delete :4300 - a replica delete fires beforeDeleteReplication INSTEAD OF beforeDelete (there is no afterDeleteReplication: TYPE_AFTER_DELETE fires either way)
  function _remove(trx, table, row, opts) {
    table = table.toLowerCase();
    var repl = !!(opts && opts.isReplication), rx = repl ? { isReplication: true } : null;
    var M = MODEL[table] || {};
    if (M.beforeDelete) { ev(trx, 'M.beforeDelete', table); var e0 = M.beforeDelete(trx, row); if (e0) return { ok: false, error: e0 }; }   // PO.delete → beforeDelete (model) before the validators
    var e1 = fire(trx, repl ? 'BEFORE_DELETE_REPLICATION' : 'BEFORE_DELETE', table, row, rx); if (e1) return { ok: false, error: e1 };
    if (opts && opts.fk) { var e4 = fkOnDelete(trx, table, row); if (e4) return { ok: false, error: e4 }; }   // the window path only: PO.delete :4329-4337 + the database's FK rules, inside this trx
    ev(trx, 'WRITE_DELETE', table); trx.del(table, row);
    if (M.afterDelete) { ev(trx, 'M.afterDelete', table); var e2 = M.afterDelete(trx, row); if (e2) return { ok: false, error: e2 }; }
    var e3 = fire(trx, 'AFTER_DELETE', table, row, rx); if (e3) return { ok: false, error: e3 };
    if (repl) trx.say('§BUS_REPLICA table=' + table + ' delete fired=beforeDeleteReplication (not beforeDelete)');
    postEvent(trx, 'POST_DELETE', table, row, null, repl);                   // PO.java:4544
    return { ok: true };
  }
  // ── §DEL (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md): what legacy's DELETE does to the rows that point at this one. W-DELETE-PO C9 judges fkPlan against pg_constraint. ──
  // MColumn.getReferenceTableName (the column -> table a foreign key points at) + getForeignKeyConstraint (null type = N, no constraint for D). Read once from the dictionary; no table named.
  var MSG_DEPENDENT = 'Record not deleted - dependent record found', MSG_PROCESSED = 'Cannot delete completed/processed transactions';   // AD_Message DeleteErrorDependent, CannotDeleteTrx
  var _fkByTarget = null, _fkRecord = null;
  var FK_FIXED = { 21: 'c_location', 25: 'c_validcombination', 31: 'm_locator', 35: 'm_attributesetinstance', 33: 's_resourceassignment', 53370: 'ad_chart' }, FK_VIEW = { ad_allclients_v: 'ad_client', ad_allusers_v: 'ad_user', ad_allroles_v: 'ad_role' };
  // fk_rules.js = the legacy database's own foreign keys (patches/build_fk_rules.js). A table it does not know (a Ninja/plugin module) takes the rule its dictionary states: FKConstraintType is what legacy would create it from
  //   (MColumn.getForeignKeyConstraint). Model Cascade (M) and AD_Table+Record_ID (PO_Record) live only in the dictionary, for every table. AD_Column.IsActive plays no part: a constraint does not care.
  function fkLoad(q) {
    if (_fkByTarget) return;
    var FR = typeof FK_RULES !== 'undefined' ? FK_RULES : (typeof module !== 'undefined' && module.exports ? (function () { try { return require('./fk_rules'); } catch (e) { return null; } })() : (typeof window !== 'undefined' ? window.FK_RULES : null));
    var known = {}, by = {}, rec = [], model = {}, RULE = { a: 'N', c: 'C', n: 'S' };
    if (FR) String(FR.tables).split(',').forEach(function (t) { known[t] = 1; });
    q("SELECT lower(t.tablename) AS tn, lower(c.columnname) AS cn, c.fkconstrainttype AS ft, c.ad_reference_id AS rf, c.ad_reference_value_id AS rv, c.iskey AS k, lower(tr.tablename) AS rn " +
      "FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id LEFT JOIN ad_ref_table rt ON rt.ad_reference_id=c.ad_reference_value_id LEFT JOIN ad_table tr ON tr.ad_table_id=rt.ad_table_id " +
      "WHERE COALESCE(t.isview,'N')='N'").forEach(function (r) {
      var rf = Number(r.rf), rule = r.ft == null ? '' : String(r.ft), target = null;
      if (rule === 'D') return;
      if (rf === 200202 || rf === 200240) { if (!rule) return; rec.push({ table: r.tn, column: r.cn, rule: rule, uu: rf === 200240 }); return; }
      if (r.k === 'Y' || r.cn === r.tn + '_uu') return;
      if (rule !== 'M' && known[r.tn]) return;   // the database speaks for this table
      if (!rule) { if (/^(ad_client_id|ad_org_id|createdby|updatedby)$/.test(r.cn)) return; rule = 'N'; }   // a module's blank: MColumn.getForeignKeyConstraint :1278-1279 creates NoAction, :1138-1141 not for these four
      target = refTableOf(r.cn, rf, r.rv, r.rn);
      if (!target) return;
      if (known[r.tn]) { model[r.tn + '.' + r.cn + '.' + target] = 1; return; }
      (by[target] = by[target] || []).push({ table: r.tn, column: r.cn, rule: rule, uu: rf === 200233 || rf === 200234 || rf === 200235 });
    });
    if (FR) Object.keys(FR.fk).forEach(function (ch) { String(FR.fk[ch]).split(',').forEach(function (e) { var p = e.split(':'), m = model[ch + '.' + p[0] + '.' + p[1]];
      (by[p[1]] = by[p[1]] || []).push({ table: ch, column: p[0], rule: m ? 'M' : RULE[p[2]], uu: /_uu$/.test(p[0]) }); }); });
    _fkByTarget = by; _fkRecord = rec;
  }
  // MColumn.getReferenceTableName (MColumn.java, the AD_All*_V views mapped back): ONE mapping, for the delete plan above and the save check below. cn lower case, rn = the AD_Ref_Table's table
  function refTableOf(cn, rf, rv, rn) {
    var t = null;
    if (rf === 19 || rf === 200234 || ((rf === 30 || rf === 200235) && !Number(rv))) t = cn.slice(0, -3);
    else if (rf === 18 || rf === 200233 || rf === 30 || rf === 200235) t = rn || null;
    else if (rf === 28) t = cn === 'ad_orgbp_id' ? 'ad_org' : cn === 'c_projecttype_id' ? 'c_projecttype' : null;
    else if (rf === 32 && cn !== 'binarydata') t = 'ad_image';
    else t = FK_FIXED[rf] || null;
    return t ? (FK_VIEW[t] || t) : null;
  }
  // ── PO.getForeignColumnIdxs + PO.validForeignKeysEx (PO.java L6131-6180), the check legacy's web service runs before it saves (ModelADServiceImpl L824 create, L1022 update):
  // a foreign key that is new or changed must name a record, and the record's tenant must be the session's (or System, when the referenced table's access level allows System rows).
  // The types are DisplayType.isID without ID and RecordID; AD_Client_ID is left to the client check. NOT ported: the UUID types (legacy compares a UU to the key column). bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.16
  var FK_SAVE = { 18: 1, 19: 1, 30: 1, 21: 1, 31: 1, 25: 1, 33: 1, 35: 1, 32: 1, 53370: 1 }, _fkCols = {};
  function foreignColumns(q, table) {
    var tn = String(table).toLowerCase(); if (_fkCols[tn]) return _fkCols[tn];
    return (_fkCols[tn] = q("SELECT c.columnname AS col, lower(c.columnname) AS cn, c.ad_reference_id AS rf, c.ad_reference_value_id AS rv, lower(tr.tablename) AS rn FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id " +
      "LEFT JOIN ad_ref_table rt ON rt.ad_reference_id=c.ad_reference_value_id LEFT JOIN ad_table tr ON tr.ad_table_id=rt.ad_table_id WHERE lower(t.tablename)=? AND c.isactive='Y'", [tn])
      .filter(function (r) { return FK_SAVE[Number(r.rf)] && r.cn !== 'ad_client_id'; })
      .map(function (r) { return { col: r.col, cn: r.cn, target: refTableOf(r.cn, Number(r.rf), r.rv, r.rn) }; }).filter(function (r) { return r.target; }));
  }
  function validForeignKeys(q, table, row, cols, client) {   // row: lower-case column -> value; cols: the columns to check (null = every column, a new record); returns the refusal or null
    var fks = foreignColumns(q, table);
    for (var i = 0; i < fks.length; i++) {
      var fk = fks[i]; if (cols && cols.indexOf(fk.cn) < 0) continue;
      var n = Number(row[fk.cn]); if (!(n > 0)) continue;
      var ft = q('SELECT ad_table_id AS id, accesslevel AS al FROM ad_table WHERE lower(tablename)=?', [fk.target])[0]; if (!ft) continue;
      var key = q("SELECT lower(columnname) AS k FROM ad_column WHERE ad_table_id=? AND iskey='Y' ORDER BY ad_column_id", [ft.id])[0]; if (!key) continue;
      var sys = ['7', '4', '6'].indexOf(String(ft.al)) >= 0, hit;   // MTable.ACCESSLEVEL_All / SystemOnly / SystemPlusClient
      try { hit = q('SELECT ad_client_id AS c FROM ' + fk.target + ' WHERE ' + key.k + '=?', [n])[0]; } catch (e) { continue; }   // a table this database does not carry is not judged here
      var poc = hit ? Number(hit.c) : -1;
      if (poc < 0) return 'Foreign ID ' + n + ' not found in ' + fk.col;
      if ((poc === 0 && !sys) || (poc > 0 && poc !== Number(client))) return 'Cross tenant ID ' + n + ' not allowed in ' + fk.col;
    }
    return null;
  }
  function fkPlan(q, table) { fkLoad(q); return (_fkByTarget[String(table).toLowerCase()] || []).slice(); }
  // PO_Record.exists + deleteModelCascade + deleteRecordCascade + setRecordNull (PO.java:4279-4337), then the DELETE's own FK behaviour: a -> refuse, c -> delete (no PO hooks), n -> null. A refusal fails the whole trx, as the rollback does.
  function fkOnDelete(trx, table, row) {
    var q = trx.q.bind(trx), plan = fkPlan(q, table), idc = trx.idCol(table), id = row[idc], uuv = row[table + '_uu'], n = { refused: 0, cascaded: 0, nulled: 0, model: 0 }, err = null;
    var refs = function (p) { var w = {}; w[p.column] = p.uu ? uuv : id; if ((p.uu ? uuv : id) == null) return []; return trx.find(p.table, w).filter(function (c) { return !(p.table === table && String(c[trx.idCol(p.table)]) === String(id)); }); };
    plan.forEach(function (p) { if (err || p.rule !== 'M') return; refs(p).forEach(function (c) { if (err) return; var r = remove(trx, p.table, c, { fk: true, force: true }); n.model++; if (!r.ok) err = r.error; }); });
    if (!err) {
      var tid = null; try { tid = tableIdOf(trx, table); } catch (e) {}   // was tableIdOf(q, ...): a function has no .q, the throw was swallowed and the PO_Record cascade (AD_Attachment.Record_ID) never ran
      if (tid != null) _fkRecord.forEach(function (p) { if (err || (p.uu ? uuv : id) == null) return;
        var w = { ad_table_id: tid }; w[p.column] = p.uu ? uuv : id;
        var rs = trx.find(p.table, w); if (!rs.length) return;
        if (p.rule === 'M') rs.forEach(function (c) { if (err) return; var r = remove(trx, p.table, c, { fk: true, force: true }); n.model++; if (!r.ok) err = r.error; });
        else trx.say('§DEL-RECORD-RULE-NOT-APPLIED table=' + p.table + '.' + p.column + ' rule=' + p.rule + ' rows=' + rs.length + ' (PO_Record.exists / setRecordNull :253-281, :213; this path never ran before the tableIdOf fix, and its first run refused a draft-order delete over ad_changelog rows (W-DELETE-PO C8b): ModelCascade only is applied until the N/O rules are measured against legacy)');
      });
    }
    if (!err) plan.forEach(function (p) { if (err || p.rule === 'M') return; var rs = refs(p); if (!rs.length) return;
      if (p.rule === 'N') { err = MSG_DEPENDENT; n.refused += rs.length; trx.say('§DEL-FK refused table=' + table + ' id=' + id + ' by=' + p.table + '.' + p.column + ' rows=' + rs.length); }
      else if (p.rule === 'C') rs.forEach(function (c) { if (err) return; var e = fkOnDelete(trx, p.table, c); if (e) { err = e; return; } trx.del(p.table, c); n.cascaded++; });
      else if (p.rule === 'S') rs.forEach(function (c) { var ch = {}; ch[p.column] = null; trx.update(p.table, c, ch); n.nulled++; });
    });
    trx.say('§DEL-FK table=' + table + ' id=' + id + ' refs=' + plan.length + ' model=' + n.model + ' cascaded=' + n.cascaded + ' nulled=' + n.nulled + ' refused=' + n.refused);
    return err;
  }
  function removeReplica(trx, table, row) { return remove(trx, table, row, { isReplication: true }); }

  // ══ DocAction — the extension point ══════════════════════════════════════════════════════════════════════
  // registerDocAction(table, impl): impl is the DocAction class — { prepareIt, completeIt, approveIt, voidIt, closeIt,
  // reverseCorrectIt, reverseAccrualIt, reActivateIt, getSummary } each fn(trx, doc) → status string (prepare/complete)
  // or boolean. A plugin bundle calls this through PluginRegistry ctx.docAction — no host code per table.
  var DOCS = {}, _poster = null;
  function setPoster(fn) { _poster = fn; }
  // CLIENT_ACCOUNTING = MClient.isClientAccountingImmediate()/Queue() (MClient.java:1049-1087; MSysConfig.getValue(CLIENT_ACCOUNTING, default 'Q', AD_Client_ID) = the AD_SysConfig row of the client, else of System, org 0).
  //   'I' = DocumentEngine posts right after a Complete (DocumentEngine.java:349); 'Q' = queued (Posted='N' until the Tenant Accounting Processor, AD_Process 53187, posts it); 'D' = disabled.
  //   MEASURED for GardenWorld (client 11): AD_SysConfig 50034 CLIENT_ACCOUNTING = 'I' at System level (migration-historic/353a-354a/postgresql/572_FR2857807.sql:3; value 'I' in build/erp/ad_full.db, updated 2020-10-03),
  //   carried by the twin seed patch (patches/ad_seed.db.sql:41). The Java default 'Q' applies only when NO row exists; AD_Client.IsPostImmediate is only a stored flag (nothing in the Java reads it). So legacy posts on Complete here.
  //   Source order: trx.env.clientAccounting (a caller / witness override) > the ad_sysconfig row (client, else System; org 0; active) > no row in an existing table = the Java default 'Q' > 'I' for a DB with no ad_sysconfig table at all (= how the twin behaved before this switch existed).
  function clientAccounting(trx) {
    if (trx.env.clientAccounting != null && trx.env.clientAccounting !== '') return { mode: String(trx.env.clientAccounting).toUpperCase(), source: 'env.clientAccounting' };
    var r = null, hasTable = true;
    try { r = trx.q("SELECT value FROM ad_sysconfig WHERE name='CLIENT_ACCOUNTING' AND ad_client_id IN (0,?) AND COALESCE(ad_org_id,0)=0 AND COALESCE(isactive,'Y')='Y' ORDER BY ad_client_id DESC", [trx.env.client])[0]; } catch (e) { r = null; hasTable = false; }
    if (r && r.value != null && r.value !== '') return { mode: String(r.value).toUpperCase(), source: 'ad_sysconfig' };
    if (hasTable) return { mode: 'Q', source: 'ad_sysconfig has no CLIENT_ACCOUNTING row - the Java default Q (MClient.java:1063-1065)' };
    return { mode: 'I', source: 'no ad_sysconfig table in this DB - twin default I' };
  }
  var DOCS_L = LR.create();   // layered like MODEL: DOCS[table] = the effective DocAction class (highest layer)
  function _redoc(t) { var top = DOCS_L.top(t); if (top) DOCS[t] = top.value; else delete DOCS[t]; }
  function registerDocAction(table, impl, opts) { var t = table.toLowerCase(); DOCS_L.add(t, impl, opts); _redoc(t); return Object.keys(DOCS).length; }
  function unregisterDocAction(table, owner) { var t = table.toLowerCase(), n = DOCS_L.remove(t, owner); _redoc(t); return n; }
  // removeOwner - everything one bundle contributed to MODEL + DOCS (plugin_registry stop). Returns { models, docs }.
  function removeOwner(owner) {
    var m = 0, d = 0;
    MODEL_L.keys().forEach(function (t) { var n = MODEL_L.remove(t, owner); if (n) { m += n; _remodel(t); } });
    DOCS_L.keys().forEach(function (t) { var n = DOCS_L.remove(t, owner); if (n) { d += n; _redoc(t); } });
    return { models: m, docs: d };
  }
  // describe - a plain dump for witnesses: model hooks per table (with the layer owners) and the effective doc-action tables.
  function describe() {
    var models = {}; MODEL_L.keys().sort().forEach(function (t) { models[t] = MODEL_L.layers(t).map(function (r) { return r.owner + '@' + r.rank + ':' + Object.keys(r.value).sort().join(','); }); });
    var docs = {}; DOCS_L.keys().sort().forEach(function (t) { docs[t] = DOCS_L.layers(t).map(function (r) { return r.owner + '@' + r.rank; }); });
    return { models: models, docs: docs };
  }
  // ── the generic DocAction class (bim-compiler prompts/CLI_ERP_IVR.md §34, owner 2026-11-17): what legacy Ninja's Code Maker writes for a table with a DocAction column
  //    (MRO_CodeMaker.generateMClassJavaFile → the generic M<model> template SampleDocAction.txt). Its bodies = what two stock DocAction classes share, table-specific lines removed:
  //    MRequisition.java (prepareIt :260-306, approveIt/rejectIt :318-330, completeIt :342-378, voidIt/closeIt :401-470, reverse*/reActivateIt :480-535 → false) and MJournal.java
  //    (completeIt :640-, voidIt :704- / closeIt :750-: Processed=Y, DocAction=--). The validators fire in processIt (ev 'DOC:…'), not here. No books.
  //    Only for a table a Ninja line made (AD_Table_ID >= NinjaStage.NINJA_BASE, the test ninja.workflow uses) that has DocStatus, DocAction and Processed and NO registered class:
  //    a core or module table without a class keeps "no document class" (its legacy class has business logic this one would fake). A registered class always wins.
  var NINJA_DOC_BREAK = (typeof process !== 'undefined' && process.env && process.env.NINJA_DOC_BREAK) || '';   // W-NINJA-DOC falsifier: off (no generic class)
  function _ninjaBase() { try { if (typeof module !== 'undefined' && module.exports) return require('./ninja_stage').NINJA_BASE; } catch (e) { /* the browser */ } var g = typeof window !== 'undefined' ? window : globalThis; return g.NinjaStage && g.NinjaStage.NINJA_BASE; }
  var _generic = {};
  function genericDocAction(table) {
    if (_generic[table]) return _generic[table];
    function cur(trx, d) { return trx.get(table, d[trx.idCol(table)]) || d; }
    function set(trx, d, ch) { var c = cur(trx, d), out = {}; Object.keys(ch).forEach(function (k) { if (k in c) out[k] = ch[k]; }); if (Object.keys(out).length) trx.update(table, c, out); }   // only the columns the table has (IsApproved is optional)
    _generic[table] = {
      generic: true,
      prepareIt: function (trx, d) { return 'IP'; },                                                        // MRequisition :260-306 / MJournal :463-: the line and period checks are the table's own; DocAction untouched (legacy leaves PR)
      approveIt: function (trx, d) { set(trx, d, { isapproved: 'Y' }); return true; },                     // MRequisition :318-323
      rejectIt: function (trx, d) { set(trx, d, { isapproved: 'N' }); return true; },                      // MRequisition :325-330
      completeIt: function (trx, d) { if (cur(trx, d).isapproved !== 'Y') set(trx, d, { isapproved: 'Y' }); set(trx, d, { processed: 'Y', docaction: 'CL' }); return 'CO'; },   // :342-378 implicit approval, Processed, DocAction Close
      voidIt: function (trx, d) { set(trx, d, { processed: 'Y', docaction: '--', docstatus: 'VO' }); return true; },   // MJournal :704-: Processed=Y, DocAction=None; DocStatus as DocumentEngine.voidIt sets it
      closeIt: function (trx, d) { set(trx, d, { processed: 'Y', docaction: '--', docstatus: 'CL' }); return true; },  // MJournal :750-
      reverseCorrectIt: function (trx, d) { T_msg(trx, 'the generic document class does not reverse (MRequisition.reverseCorrectIt :480-490 returns false)'); return false; },
      reverseAccrualIt: function (trx, d) { T_msg(trx, 'the generic document class does not reverse (MRequisition.reverseAccrualIt :501-511 returns false)'); return false; },
      reActivateIt: function (trx, d) { T_msg(trx, 'the generic document class does not re-activate (MRequisition.reActivateIt :522-535 returns false)'); return false; }
    };
    return _generic[table];
  }
  function T_msg(trx, m) { trx._msg = m; }
  function isNinjaDocTable(q, table) {
    if (NINJA_DOC_BREAK === 'off' || typeof q !== 'function') return false;
    var nb = _ninjaBase(); if (!(Number(nb) > 0)) return false;
    var r; try { r = q("SELECT t.ad_table_id AS id, (SELECT count(*) FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND c.isactive='Y' AND lower(c.columnname) IN ('docstatus','docaction','processed')) AS n FROM ad_table t WHERE lower(t.tablename)=?", [table])[0]; } catch (e) { return false; }
    return !!r && Number(r.id) >= Number(nb) && Number(r.n) === 3;
  }
  // docImpl: the registered class, else the generic one for a Ninja table (q = the query of the db at hand), else null
  function docImpl(table, q) { table = (table || '').toLowerCase(); return DOCS[table] || (isNinjaDocTable(q, table) ? genericDocAction(table) : null); }
  function docActionFor(table, q) { return docImpl(table, q); }

  // DocumentEngine.processIt(action) — process/DocumentEngine.java:301-360 + prepareIt :489-498 + completeIt.
  // The document's DocStatus is written by the ENGINE (setDocStatus after each step), DocAction by the class.
  // DocumentEngine.getActionOptions :730-762 - the ENGINE's coarse action list per DocStatus (distinct from, and narrower than, getValidActions which the UI offers: a Distribution Order
  // offers Close while InProgress yet the engine below refuses it - the oracle showed it, LIBERO_DD_SPEC.md §RESULT D-CLOSE-IP)
  function engineActions(st) {
    if (st === 'IN') return ['PR', 'IN', 'XL', 'VO'];
    if (st === 'DR') return ['PR', 'IN', 'CO', 'XL', 'VO'];
    if (st === 'IP' || st === 'AP') return ['CO', 'WC', 'AP', 'RJ', 'XL', 'VO', 'PR'];
    if (st === 'NA') return ['RJ', 'PR', 'XL', 'VO'];
    if (st === 'WP' || st === 'WC') return ['CO', 'WC', 'RE', 'VO', 'CL'];
    if (st === 'CO') return ['CL', 'RE', 'RA', 'RC', 'PO', 'VO'];
    if (st === 'CL') return ['PO', 'RE'];
    if (st === 'RE' || st === 'VO') return ['PO'];
    return [];
  }
  function processIt(trx, table, id, action) {
    table = table.toLowerCase();
    var impl = docImpl(table, function (s, p) { return trx.q(s, p); }), doc = trx.get(table, id);
    if (!impl) return { ok: false, status: doc && doc.docstatus, msg: 'no DocAction class registered for ' + table };
    if (impl.generic) trx.say('§MODEL-GENERIC-DOC table=' + table + ' id=' + id + ' action=' + action + ' (CLI_ERP_IVR §34: the Ninja Code Maker\'s generic M class)');
    if (!doc) return { ok: false, status: null, msg: table + ' ' + id + ' not found' };
    // DocumentEngine.processIt(processAction, docAction) :248-296: the requested (workflow) action when valid for the status, else the document's own DocAction, else nothing / refused
    var eng = engineActions(doc.docstatus || 'DR'), docAct = doc.docaction;
    if (eng.indexOf(action) < 0) {
      if (eng.indexOf(docAct) >= 0) { trx.say('§MODEL-ENGINE action ' + action + ' not valid for status ' + doc.docstatus + ' - DocumentEngine runs the document DocAction ' + docAct + ' (:259-261)'); action = docAct; }
      else if (action === '--' || docAct === '--') return { ok: true, status: doc.docstatus, msg: trx._msg };
      else return { ok: false, status: doc.docstatus, msg: 'Status=' + doc.docstatus + ' - Invalid Actions: Process=' + action + ', Doc=' + docAct };
    }
    trx._msg = null; ev(trx, 'DOC:' + action, table);
    function setStatus(s) { trx.update(table, doc, { docstatus: s }); }
    var st = doc.docstatus;
    if (action === 'PR') { ev(trx, 'DOC:prepareIt', table); var p = impl.prepareIt(trx, doc); setStatus(p); return { ok: p === 'IP', status: p, msg: trx._msg }; }
    if (action === 'CO' || action === 'WC') {
      if (st === 'DR' || st === 'IN' || st == null) {                     // :325-330 prepare if not prepared yet
        ev(trx, 'DOC:prepareIt', table); var ps = impl.prepareIt(trx, doc); setStatus(ps);
        if (ps !== 'IP') return { ok: false, status: ps, msg: trx._msg };
      }
      var outer = trx._docsPost, dk = table + ':' + id, given = trx._docsPostOf && trx._docsPostOf[dk];
      if (given) delete trx._docsPostOf[dk];                               // the list another document handed over (MInOut.reverse :2866)
      trx._docsPost = given || [];                                         // this document's IDocsPostProcess list
      ev(trx, 'DOC:completeIt', table); var cs = impl.completeIt(trx, doc); setStatus(cs);
      var docsPost = trx._docsPost; trx._docsPost = outer;
      var ok = cs === 'CO' || cs === 'IP' || cs === 'WP' || cs === 'WC';  // :330-333
      if (ok && docsPost.length) docsPost.forEach(function (d) {          // :335-346 docafter.setProcessedOn("Processed") + saveEx
        var r = trx.get(d.table, d.id); if (r && trx.env.nowMillis != null) save(trx, d.table, r, { processedon: trx.env.nowMillis + (trx._procSeq = (trx._procSeq || 0) + 1) / 1000 }   /* monotonic within the recorded clock (PO.setProcessedOn :1108-1138) */); });
      // :349-372 MClient.isClientAccountingImmediate → postIt (env.postImmediate overrides; env.noPost = accounting queued), then each
      // queued docafter whose OWN instance says Posted<>'Y' → DocumentEngine.postImmediate(…, force=true) = a repost
      var ca = ok && cs === 'CO' && !trx.env.noPost ? clientAccounting(trx) : null;                          // DocumentEngine.java:349 MClient.isClientAccountingImmediate()
      if (ca && ca.mode !== 'I') trx.say('§MODEL-POST-QUEUED table=' + table + ' id=' + id + ' CLIENT_ACCOUNTING=' + ca.mode + ' (' + ca.source + ') - Posted stays N until the Tenant Accounting Processor (AD_Process 53187) runs');
      if (ok && cs === 'CO' && !trx.env.noPost && ca.mode === 'I') { var P = typeof trx.env.postImmediate === 'function' ? trx.env.postImmediate : _poster;
        if (P) { ev(trx, 'DOC:post', table); P(trx, table, trx.get(table, id));
          docsPost.forEach(function (d) { if (d.posted === 'Y') return; var r = trx.get(d.table, d.id); if (r) P(trx, d.table, r, { repost: true }); }); } }
      return { ok: ok, status: cs, msg: trx._msg };
    }
    var m = { AP: 'approveIt', RJ: 'rejectIt', VO: 'voidIt', CL: 'closeIt', RC: 'reverseCorrectIt', RA: 'reverseAccrualIt', RE: 'reActivateIt' }[action];
    if (!m || typeof impl[m] !== 'function') return { ok: false, status: st, msg: 'DocAction ' + action + ' not implemented by the ' + table + ' class (named, not faked)' };
    ev(trx, 'DOC:' + m, table); var res = impl[m](trx, doc);
    return { ok: !!res, status: trx.get(table, id).docstatus, msg: trx._msg };
  }

  // ══ Workflow — the path the UI takes (AbstractADWindowContent:3766 → ServerProcessCtl:220 startWorkflow) ═══
  // The DocAction column's AD_Process carries AD_Workflow_ID (Process_Order 116 etc.); MWFProcess walks the nodes
  // (Start Z → DocPrepare D/PR → DocComplete D/CO for a user's Complete, via MWFNodeNext.isValidFor :213-260) and
  // each D-node calls doc.processIt(node.DocAction) (MWFActivity.performWork :1095-1153). Rows: AD_WF_Process (one),
  // AD_WF_Activity + AD_WF_EventAudit per node (MWFActivity.run :938-973, updateEventAudit :354-376).
  function workflowOf(trx, table) {
    try {
      var r = trx.q("SELECT p.ad_workflow_id AS w FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id JOIN ad_process p ON p.ad_process_id=c.ad_process_id WHERE lower(t.tablename)=? AND lower(c.columnname)='docaction'", [table])[0];
      if (!r || !r.w) return null;
      var w = trx.q('SELECT * FROM ad_workflow WHERE ad_workflow_id=?', [r.w])[0];
      return w || null;
    } catch (e) { return null; }
  }
  function tableIdOf(trx, table) {
    var r = trx.q('SELECT ad_table_id AS id FROM ad_table WHERE lower(tablename)=?', [table])[0];
    return r ? r.id : null;
  }
  // ══ document-value workflows — DocWorkflowManager.process (DocWorkflowManager.java:70-125), called by PO.saveFinish :2806-2817 (CAPEX_DASHBOARD.md §11.1, W-DOCVALUE-WF) ══
  //   MWorkflow.getDocValue :130-171: WorkflowType='V' AND IsValid='Y', active, of the SESSION client, for this table; re-check the document's client; logic 'SQL=' → testStart (named-unported
  //   here, logged), else Evaluator.evaluateLogic(document, logic). The document carries the save stamps PO sets before saveFinish: a new row Created = Updated = the save time; a change Updated = the save time.
  function docValue(trx, table, row, isNew) {
    if (trx.env && trx.env.noDocValue) return;   // W-DOCVALUE-WF break switch (DOCVALUE_BREAK=1) — the witness must then FAIL
    var tid, wfs;
    try { tid = tableIdOf(trx, table); if (tid == null) return;
      wfs = trx.q("SELECT * FROM ad_workflow WHERE workflowtype='V' AND isvalid='Y' AND isactive='Y' AND ad_client_id=? AND ad_table_id=? ORDER BY ad_workflow_id", [trx.env.client, tid]); }
    catch (e) { return; }   // a bundle without ad_workflow: nothing to start (the DocAction path makes the same choice, workflowOf)
    if (!wfs.length) return;
    var now = trx.env.now || trx.env.date, doc = Object.assign({}, row, { updated: now }); if (isNew) doc.created = now;
    var Ev = (typeof AdEvaluator !== 'undefined' && AdEvaluator) || (typeof require === 'function' ? (function () { try { return require('./ad_evaluator'); } catch (e) { return null; } })() : null);
    wfs.forEach(function (wf) {
      var logic = wf.docvaluelogic;
      if (logic == null || String(logic) === '') { trx.say('§MODEL-DOCVALUE wf=' + wf.ad_workflow_id + ' severe=Workflow has no Logic'); return; }
      if (Number(wf.ad_client_id) !== Number(doc.ad_client_id)) return;
      if (/^SQL=/.test(logic)) { trx.say('§MODEL-NAMED docvalue-sql wf=' + wf.ad_workflow_id + ' (testStart not ported) — not started'); return; }
      var ok; try { ok = Ev ? Ev.evaluate(logic, doc, doc) : null; } catch (e) { ok = null; }
      if (ok == null) { trx.say('§MODEL-NAMED docvalue-logic wf=' + wf.ad_workflow_id + ' logic="' + logic + '" evaluator unavailable/unparsed — not started'); return; }
      if (!ok) return;
      var r = runWorkflow(trx, table, row[trx.idCol(table)], null, { wf: wf });
      trx.say('§MODEL-DOCVALUE table=' + table + ' id=' + row[trx.idCol(table)] + ' wf=' + wf.ad_workflow_id + ' logic="' + logic + '" started path=' + (r.path || []).join('>'));
    });
  }
  function wfRespRow(trx, id) { return id == null ? null : (trx.q('SELECT * FROM ad_wf_responsible WHERE ad_wf_responsible_id=?', [id])[0] || null); }
  function wfIsInvoker(r) { return !!r && !(idSet(r.ad_user_id)) && !(idSet(r.ad_role_id)) && r.ismanual !== 'Y'; }   // MWFResponsible.isInvoker :195-198
  // MWFProcess ctor :138-142 (+ setAD_WF_Responsible_ID() :487-496: the Human responsible with no user, client rows first) and setUser_ID :508-545 (responsible user → invoker: doc owner,
  //   SalesRep_ID, UpdatedBy → the process invoker = the session user)
  function wfStartResp(trx, wf, doc) {
    var rid = idSet(wf.ad_wf_responsible_id) ? wf.ad_wf_responsible_id
      : ((trx.q("SELECT ad_wf_responsible_id AS id FROM ad_wf_responsible WHERE responsibletype='H' AND COALESCE(ad_user_id,0)=0 AND ad_client_id IN (0,?) ORDER BY ad_client_id DESC", [trx.env.client])[0] || {}).id || null);
    var r = wfRespRow(trx, rid), u = r && idSet(r.ad_user_id) ? Number(r.ad_user_id) : 0;
    if (!u && wfIsInvoker(r)) {
      if (doc.salesrep_id != null && idSet(doc.salesrep_id)) u = Number(doc.salesrep_id);
      if (!u && Number(doc.updatedby) > 0) u = Number(doc.updatedby);
    }
    if (!u && trx.env.user != null) u = Number(trx.env.user);
    return { resp: rid, user: u || null };
  }
  // ── the User Choice approval walk (bim-compiler prompts/SQLiteIDEMPIERE.md §G1-SPEC; Witness: W-WF-USERCHOICE) ──────────────────────────────────────────
  // MUser.getRoles(AD_Org_ID) :800-826 — the user's active roles of client 0/own that reach the org: all orgs, the role's org access, or (IsUseUserOrgAccess) the user's org access.
  function wfRolesOf(trx, user, org) {
    return trx.q("SELECT r.* FROM ad_role r WHERE r.isactive='Y' AND r.ad_client_id IN (0,?) AND EXISTS (SELECT 1 FROM ad_user_roles ur WHERE ur.ad_role_id=r.ad_role_id AND ur.isactive='Y' AND ur.ad_user_id=?)" +
      " AND (r.isaccessallorgs='Y' OR (COALESCE(r.isuseuserorgaccess,'N')<>'Y' AND EXISTS (SELECT 1 FROM ad_role_orgaccess ro WHERE ro.ad_role_id=r.ad_role_id AND ro.isactive='Y' AND ro.ad_org_id=?))" +
      " OR (r.isuseuserorgaccess='Y' AND EXISTS (SELECT 1 FROM ad_user_orgaccess uo WHERE uo.ad_user_id=? AND uo.isactive='Y' AND uo.ad_org_id=?))) ORDER BY r.ad_role_id", [trx.env.client, user, org, user, org]);
  }
  // MWFActivity.getAmtAccum :837-895 — the approval amounts of the same table's documents this user approved (an IsApproved UserChoice activity, CC) in the last `days` days, CO/CL only.
  function wfAmtAccum(trx, table, id, doc, impl, days, user) {
    var cols = columnsOf(trx, table), key = table + '_id', w = '';
    if (cols.issotrx) w += " AND doc.issotrx='" + (doc.issotrx === 'Y' || doc.issotrx === true ? 'Y' : 'N') + "'";
    if (cols.isreceipt) w += " AND doc.isreceipt='" + (doc.isreceipt === 'Y' || doc.isreceipt === true ? 'Y' : 'N') + "'";
    if (cols.docstatus) w += " AND doc.docstatus IN ('CO','CL')";
    var rows = trx.q('SELECT DISTINCT doc.' + key + ' AS i FROM ' + table + ' doc, ad_wf_activity a, ad_wf_node n, ad_column c WHERE a.ad_wf_node_id=n.ad_wf_node_id AND n.ad_column_id=c.ad_column_id AND a.ad_table_id=?' +
      " AND a.record_id=doc." + key + " AND a.record_id<>? AND c.columnname='IsApproved' AND n.action='C' AND a.wfstate='CC' AND a.updatedby=? AND date(a.updated) > date(?, ?)" + w,
      [tableIdOf(trx, table), id, user, String(trx.env.date || '').slice(0, 10), '-' + (days - 1) + ' days']);
    return rows.reduce(function (acc, r) { var v = impl.getApprovalAmt(trx, trx.get(table, r.i)); return v == null ? acc : acc.add(D(v)); }, D(0));
  }
  function _mt() { try { if (typeof globalThis !== 'undefined' && globalThis.ModelTrade) return globalThis.ModelTrade; if (typeof require === 'function') return require('./model_trade'); } catch (e) { /* not loaded */ } return null; }
  // MWFActivity.getApprovalUser :718-835 — the first user up the chain (the user's supervisor, else the org's, else the parent org's) holding a role whose approval amount covers `amount`.
  function wfApprovalUser(trx, table, id, doc, impl, startUser, cur, amount, org, own) {
    if (amount == null || amount.signum() === 0) return startUser;
    var user = startUser, old = null;
    while (user != null) {
      if (old != null && String(user) === String(old)) { trx.say('§MODEL-WF approval loop at user ' + user); user = null; break; }
      old = user;
      var roles = wfRolesOf(trx, user, org);
      for (var i = 0; i < roles.length; i++) {
        var role = roles[i];
        if (own && role.iscanapproveowndoc !== 'Y') continue;
        var roleAmt = role.amtapproval == null ? null : D(role.amtapproval);
        if (roleAmt == null || roleAmt.signum() === 0) continue;
        if (String(cur) !== String(role.c_currency_id) && idSet(role.c_currency_id)) {
          var MT = _mt(); roleAmt = MT ? MT.convert(trx, roleAmt, role.c_currency_id, cur, String(trx.env.date || '').slice(0, 10), null, org) : null;
          if (roleAmt == null || roleAmt.signum() === 0) continue;
        }
        var approved = amount.compareTo(roleAmt) <= 0;
        if (approved && Number(role.amtapprovalaccum) > 0 && Number(role.daysapprovalaccum) > 0) {
          var accum = wfAmtAccum(trx, table, id, doc, impl, Number(role.daysapprovalaccum), user).add(amount);
          approved = accum.compareTo(D(role.amtapprovalaccum)) <= 0;
        }
        trx.say('§MODEL-WF approval user=' + user + ' role=' + role.ad_role_id + ' roleAmt=' + roleAmt.toString() + ' amount=' + amount.toString() + ' own=' + own + ' approved=' + approved);
        if (approved) return user;
      }
      var u = trx.q('SELECT supervisor_id AS s FROM ad_user WHERE ad_user_id=?', [user])[0];
      if (u && idSet(u.s)) user = u.s;
      else {
        var oi = trx.q('SELECT supervisor_id AS s, parent_org_id AS p FROM ad_orginfo WHERE ad_org_id=?', [org])[0] || {};
        if (idSet(oi.s)) user = oi.s;
        else if (idSet(oi.p)) { var po = trx.q('SELECT supervisor_id AS s FROM ad_orginfo WHERE ad_org_id=?', [oi.p])[0] || {}; if (idSet(po.s)) user = po.s; }
      }
      own = false;   // :823 ownDocument is false for the next user
    }
    return -1;
  }
  // MWFActivity.performWork :1302-1382 UserChoice. Returns { done } (the node completes: auto-approved, then processIt(AP) + save), { wait, user } (the activity waits for its user), or { error, status }.
  function wfUserChoice(trx, table, id, node, actResp, impl, actId) {
    var col = node.ad_column_id != null ? trx.q('SELECT columnname AS c FROM ad_column WHERE ad_column_id=?', [node.ad_column_id])[0] : null;
    if (!(col && col.c === 'IsApproved') || !impl) return { wait: true, user: null };   // MWFNode.isUserApproval :489-495; not an approval = wait for the user
    if (typeof impl.getApprovalAmt !== 'function' || typeof impl.getDoc_User_ID !== 'function' || typeof impl.getC_Currency_ID !== 'function') {
      trx.say('§MODEL-UNPORTED-DEP ' + table + ' DocAction class has no getDoc_User_ID/getC_Currency_ID/getApprovalAmt — the approval waits for a user (named)'); return { wait: true, user: null }; }
    var doc = trx.get(table, id), me = trx.env.user != null ? Number(trx.env.user) : 0, r = wfRespRow(trx, actResp), auto = false, waitUser = null;
    if (!r || wfIsInvoker(r)) {   // MWFResponsible.getCopy(0) is an invoker too
      var start = me || Number(impl.getDoc_User_ID(trx, doc)) || 0;
      var amt = impl.getApprovalAmt(trx, doc); amt = amt == null ? null : D(amt);
      var next = wfApprovalUser(trx, table, id, doc, impl, start, impl.getC_Currency_ID(trx, doc), amt, doc.ad_org_id, String(start) === String(impl.getDoc_User_ID(trx, doc)));
      if (!(Number(next) > 0)) return { error: msgText(trx, 'NoApprover'), status: 'IN' };
      auto = String(next) === String(start); if (!auto) waitUser = Number(next);
    } else if (r.responsibletype === 'H') { auto = Number(r.ad_user_id) === me; if (!auto && idSet(r.ad_user_id)) waitUser = Number(r.ad_user_id); }
    else if (r.responsibletype === 'R') { auto = trx.q("SELECT 1 AS x FROM ad_user_roles WHERE ad_role_id=? AND ad_user_id=? AND isactive='Y'", [r.ad_role_id, me]).length > 0; }
    else if (r.ismanual === 'Y' || r.responsibletype === 'M') { var ap = []; try { ap = trx.q('SELECT ad_user_id AS u FROM ad_wf_activityapprover WHERE ad_wf_activity_id=? AND isactive=?', [actId, 'Y']); } catch (e) { ap = []; } auto = ap.some(function (a) { return Number(a.u) === me; }); }
    else if (r.responsibletype === 'O') return { error: 'Support not implemented for ' + r.name, status: null };
    else return { error: msgText(trx, 'NotSupported') + ' ' + r.name, status: null };
    if (auto) {
      var before = Object.assign({}, trx.get(table, id)), res = processIt(trx, table, id, 'AP');
      if (res && res.ok) { var now = trx.get(table, id), chg = {}; Object.keys(now).forEach(function (k) { if (!same(now[k], before[k])) chg[k] = now[k]; });
        if (Object.keys(chg).length) { var sv = save(trx, table, before, chg); if (!sv.ok) return { wait: true, user: waitUser }; }
        return { done: true }; }
    }
    return { wait: true, user: waitUser };   // :1381 return false = wait for user
  }
  function _ucBreak() { try { return typeof process !== 'undefined' && process.env && process.env.WF_UC_BREAK; } catch (e) { return false; } }   // W-WF-USERCHOICE falsifier: the old abort
  function msgText(trx, v) { var r = null; try { r = trx.q('SELECT msgtext AS t FROM ad_message WHERE value=?', [v])[0]; } catch (e) { r = null; } return r ? r.t : v; }
  // MWFActivity.setResponsible (the node's responsible, the client override MWFResponsible.getClientWFResp = AD_Client_ID=session AND Override_ID=it, else the process's; user = the
  //   responsible's user, an invoker takes the process user)
  function wfNodeResp(trx, node, pr) {
    var rid = idSet(node.ad_wf_responsible_id) ? node.ad_wf_responsible_id : 0;
    if (rid) { var ov = null; try { ov = trx.q("SELECT ad_wf_responsible_id AS id FROM ad_wf_responsible WHERE ad_client_id=? AND override_id=? AND isactive='Y'", [trx.env.client, rid])[0]; } catch (e) { ov = null; } if (ov) rid = ov.id; }
    if (!rid) rid = pr.resp;
    var r = wfRespRow(trx, rid), u = r && idSet(r.ad_user_id) ? Number(r.ad_user_id) : 0;
    if (!u && wfIsInvoker(r)) u = pr.user;
    return { resp: rid, user: u || null };
  }
  // opts.wf = a workflow to start instead of the DocAction one (document-value start, docValue() below): no DocAction is saved, and the process/activity responsible + user follow
  //   MWFProcess :138-142/:487-545 and MWFActivity.setResponsible (wfStartResp/wfNodeResp). The DocAction path keeps its earlier responsible rule (named gap, CAPEX_DASHBOARD.md §11.2).
  // the activity waits for a user (MWFActivity.run: performWork false ⇒ WFState Suspended OS; one event audit SC → OS) — UserForm/Window/Info AND a UserChoice that is not approved
  function wfSuspend(trx, proc, act, doc, cur, tid, id) {
    act = trx.get('ad_wf_activity', act.ad_wf_activity_id) || act;
    trx.update('ad_wf_activity', act, { wfstate: 'OS' });
    trx.insert('ad_wf_eventaudit', { ad_org_id: doc.ad_org_id, ad_wf_process_id: proc.ad_wf_process_id, ad_wf_node_id: cur, ad_table_id: tid, record_id: id,
      ad_wf_responsible_id: act.ad_wf_responsible_id, ad_user_id: act.ad_user_id, eventtype: 'SC', wfstate: 'OS', textmsg: null, elapsedtimems: 0 });
  }
  function runWorkflow(trx, table, id, action, opts) {
    table = table.toLowerCase();
    var dv = !!(opts && opts.wf), wf = dv ? opts.wf : workflowOf(trx, table), doc = trx.get(table, id), impl = docImpl(table, function (s, p) { return trx.q(s, p); });
    if (doc && action) trx.update(table, doc, { docaction: action });   // the user's selection is saved first
    if (!wf) { trx.say('§MODEL-WF table=' + table + ' workflow=absent → direct DocumentEngine.processIt'); return processIt(trx, table, id, action); }
    var env = trx.env, tid = tableIdOf(trx, table);
    var resp = wf.ad_wf_responsible_id != null ? wf.ad_wf_responsible_id : null, pr = dv ? wfStartResp(trx, wf, doc) : null;
    if (pr) resp = pr.resp;
    var proc = trx.insert('ad_wf_process', { ad_org_id: doc.ad_org_id, ad_workflow_id: wf.ad_workflow_id, ad_wf_responsible_id: resp,
      ad_user_id: pr ? pr.user : (env.user != null ? env.user : null), wfstate: 'OR', processing: 'N', processed: 'N', ad_table_id: tid, record_id: id, priority: wf.priority != null ? wf.priority : 0 });
    var cur = wf.ad_wf_node_id, steps = 0, res = { ok: true, status: doc.docstatus }, path = [], abort = null, suspended = null;
    while (cur != null && steps++ < 50) {
      var node = trx.q('SELECT * FROM ad_wf_node WHERE ad_wf_node_id=?', [cur])[0];
      if (!node) { abort = 'node-missing:' + cur; break; }
      path.push(cur);
      var nr = pr ? wfNodeResp(trx, node, pr) : null;
      var act = trx.insert('ad_wf_activity', { ad_org_id: doc.ad_org_id, ad_wf_process_id: proc.ad_wf_process_id, ad_wf_node_id: cur, ad_workflow_id: wf.ad_workflow_id,
        ad_wf_responsible_id: nr ? nr.resp : (node.ad_wf_responsible_id != null ? node.ad_wf_responsible_id : resp), ad_user_id: nr ? nr.user : (env.user != null ? env.user : null),
        wfstate: 'OR', processing: 'N', processed: 'N', ad_table_id: tid, record_id: id, priority: node.priority != null ? node.priority : 0 });
      var text = null;
      if (node.action === 'D') {
        var da = (node.docaction && node.docaction !== '--') ? node.docaction : trx.get(table, id).docaction;   // DocAuto = the doc's own
        var before = Object.assign({}, trx.get(table, id)), skey = table + ':' + id; if (trx._saved) delete trx._saved[skey];
        res = processIt(trx, table, id, da);
        if (trx._saved && trx._saved[skey]) before = trx._saved[skey];   // the action saved the document itself (e.g. voidIt :767-775): m_po's changed-columns restart there
        text = impl && impl.getSummary ? impl.getSummary(trx, trx.get(table, id)) : null;
        // MWFActivity.performWork :1131-1140 - `m_po.save()` AFTER doc.processIt, success or not: the document's own changes (DocStatus, Processed, DocAction ...) are saved through PO.save, so
        //   beforeSave, the BEFORE/AFTER_CHANGE model validators (recordOld = the row before the action) and afterSave run, as in legacy (MFG_Validator's C_Order AFTER_CHANGE reads it;
        //   bim-compiler prompts/mfg ... LIBERO_CORE_HOOKS_SPEC.md §DOC-SAVE). A refused save = "SaveError": the node fails.
        var now = trx.get(table, id), chg = {};
        if (now) Object.keys(now).forEach(function (k) { if (!same(now[k], before[k]) || (now[k] == null) !== (before[k] == null)) chg[k] = now[k]; });
        if (Object.keys(chg).length) { var sv = save(trx, table, before, chg); if (!sv.ok) { res = { ok: false, status: null, msg: sv.error || 'SaveError' }; } }
        if (!res.ok) { abort = res.msg || ('DocAction ' + da + ' failed'); trx.update('ad_wf_activity', act, { wfstate: 'CA', processed: 'Y', textmsg: abort }); break; }
      } else if (node.action === 'C' && !_ucBreak()) {   // §G1-SPEC MWFActivity.performWork :1302-1382 UserChoice
        var actResp = act.ad_wf_responsible_id != null ? act.ad_wf_responsible_id : (wfStartResp(trx, wf, doc) || {}).resp;
        var uc = wfUserChoice(trx, table, id, node, actResp, impl, act.ad_wf_activity_id);
        trx.say('§MODEL-WF userchoice node=' + cur + ' resp=' + actResp + ' ' + (uc.done ? 'auto-approved' : uc.error ? 'error="' + uc.error + '"' : 'waits user=' + uc.user));
        if (uc.error) { if (uc.status) trx.update(table, trx.get(table, id), { docstatus: uc.status }); abort = uc.error; res = { ok: false, status: uc.status || null, msg: uc.error }; trx.update('ad_wf_activity', act, { wfstate: 'CA', processed: 'Y', textmsg: abort }); break; }
        if (uc.wait) { if (uc.user != null) trx.update('ad_wf_activity', act, { ad_user_id: uc.user }); wfSuspend(trx, proc, act, doc, cur, tid, id); suspended = cur; break; }
      } else if (node.action === 'R' && !_ucBreak()) {   // §G1-SPEC MWFActivity.performWork :1155-1191 AppsReport: the WorkflowResult note; the PDF is not produced (named)
        var ncols = columnsOf(trx, 'ad_note'), mid = trx.q("SELECT ad_message_id AS i FROM ad_message WHERE value='WorkflowResult'")[0];
        if (Object.keys(ncols).length && mid) {
          var nf = { ad_client_id: doc.ad_client_id, ad_org_id: doc.ad_org_id, ad_message_id: mid.i, ad_user_id: act.ad_user_id, ad_table_id: tid, record_id: id, textmsg: node.name, description: node.description, processed: 'N' };
          Object.keys(nf).forEach(function (k) { if (!ncols[k]) delete nf[k]; });
          trx.insert('ad_note', newPO(trx, 'ad_note', nf));
        }
        trx.say('§MODEL-UNPORTED-DEP workflow report node ' + cur + ' (AD_Process ' + node.ad_process_id + '): AD_Note ' + (mid ? 'written' : 'NOT written (ad_message WorkflowResult absent)') + ', report PDF attachment not produced (no report-to-PDF engine, named)');
      } else if (node.action === 'W' || node.action === 'X' || node.action === 'I') {
        // MWFActivity.performWork :1383-1398 — UserForm / UserWindow / UserInfo `return false` ⇒ run() sets WFState Suspended (OS): the activity waits for a user, the walk stops here.
        //   Legacy evidence (idempiere_pilot, BP 1000473): activity OS / Processed N, process OS, one event audit (node, 'SC', 'OS'). UserChoice (C) is NOT this rule (:1302-1382) — still named-unported.
        wfSuspend(trx, proc, act, doc, cur, tid, id); suspended = cur; break;
      } else if (node.action !== 'Z') { abort = 'node action ' + node.action + ' not modeled (named, MWFActivity.performWork)'; break; }
      trx.update('ad_wf_activity', act, { wfstate: 'CC', processed: 'Y', textmsg: text });
      trx.insert('ad_wf_eventaudit', { ad_org_id: doc.ad_org_id, ad_wf_process_id: proc.ad_wf_process_id, ad_wf_node_id: cur, ad_table_id: tid, record_id: id,
        ad_wf_responsible_id: act.ad_wf_responsible_id, ad_user_id: act.ad_user_id, eventtype: 'PX', wfstate: 'CC', textmsg: text, elapsedtimems: 0 });
      // MWFProcess.startNext :402-445 — ordered transitions, the FIRST valid; std-user gate MWFNodeNext.isValidFor :213-260
      var d = trx.get(table, id), nexts = trx.q("SELECT * FROM ad_wf_nodenext WHERE ad_wf_node_id=? AND isactive='Y' ORDER BY seqno", [cur]), nxt = null;
      for (var i = 0; i < nexts.length; i++) {
        var nn = nexts[i];
        if (nn.isstduserworkflow === 'Y' && !(d.docaction === 'CO' && !/^(CO|WC|WP|VO|CL|RE)$/.test(d.docstatus || ''))) continue;
        nxt = nn.ad_wf_next_id; break;
      }
      cur = nxt;
    }
    var pstate = abort ? 'CA' : (suspended != null ? 'OS' : 'CC');
    trx.update('ad_wf_process', proc, { wfstate: pstate, processed: suspended != null ? 'N' : 'Y', textmsg: abort || (impl && impl.getSummary ? impl.getSummary(trx, trx.get(table, id)) : null) });
    trx.say('§MODEL-WF table=' + table + ' id=' + id + ' workflow=' + wf.ad_workflow_id + ' path=' + path.join('>') + ' state=' + pstate + (abort ? ' abort="' + abort + '"' : ''));
    return Object.assign({}, res, { ok: !abort && res.ok, workflow: wf.ad_workflow_id, path: path });
  }

  // ══ the single host entry (prompts/ERP_MODEL_LAYER.md §Seams) ═══════════════════════════════════════════
  // run(query, env, spec) → { ok, ops, log, status, msg }. spec = { table, timing:'DOCACTION'|'AFTER_SAVE'|…, id, action,
  // record, old }. The caller appends `ops` to the SAME group it is about to seal.
  function run(query, env, spec) {
    var trx = new Trx(query, env), table = String(spec.table || '').toLowerCase(), r;
    try {
      if (spec.timing === 'DOCACTION') r = env && env.noWorkflow ? processIt(trx, table, spec.id, spec.action) : runWorkflow(trx, table, spec.id, spec.action);
      else if (spec.timing === 'SAVE') r = save(trx, table, spec.id != null ? trx.get(table, spec.id) : null, spec.changes || {}, spec.isReplication ? { isReplication: true } : null);
      else if (spec.timing === 'AFTER_SAVE') {
        // the host has ALREADY written the record (its own CRUD op in the same group): make it visible to the Trx
        // without re-emitting it, then run PO.afterSave + the AFTER_NEW|CHANGE validators exactly as save() would.
        var rec = {}; for (var rk in spec.record) rec[rk.toLowerCase()] = spec.record[rk];
        // the host's op carries only the FORM values; Client/Org are stamped later from op.stdDefaults (crud_core.js CRUD_CREATE fold, PO.setStandardDefaults
        // PO.java:1973-2000 = the session Env) -- the model must see them now, from the same session env, or every client-scoped afterSave lookup answers "no rows"
        if (rec.ad_client_id == null && trx.env.client != null) rec.ad_client_id = trx.env.client;
        if (rec.ad_org_id == null && trx.env.org != null) rec.ad_org_id = trx.env.org;
        trx._p(table)[String(rec[trx.idCol(table)])] = { row: rec, orig: Object.assign({}, rec), isNew: false, opIdx: null };
        var M = MODEL[table] || {}, e = M.afterSave ? M.afterSave(trx, rec, !!spec.isNew, spec.old || null) : null;
        if (!e) e = fire(trx, spec.isNew ? 'AFTER_NEW' : 'AFTER_CHANGE', table, rec, { recordOld: spec.old || null }) || fire(trx, 'AFTER_SAVE', table, rec, { recordOld: spec.old || null });
        r = { ok: !e, error: e };
        if (!e) postEvent(trx, spec.isNew ? 'POST_CREATE' : 'POST_UPDATE', table, rec, spec.old || null, false);   // the host row IS saved: its post event rides this group (delivered after the host commits it)
      }
      else if (spec.timing === 'DELETE') {   // §DEL: a window's Delete = GridTable.dataDelete :2184-2192 + PO.delete. The host commits this group: its own op is in r.ops, as every other row's
        var drow = trx.get(table, spec.id);
        if (!drow) r = { ok: false, error: 'Could not delete record: ' + table + ' ' + spec.id };
        else if (!spec.force && drow.processed === 'Y') r = { ok: false, error: MSG_PROCESSED };
        else r = remove(trx, table, drow, { fk: true, force: !!spec.force });
      }
      else if (spec.timing === 'PROCESS') { r = spec.fn(trx, spec); }   // a plugin process run in ONE Trx: its op group is all-or-none and traced by §EVENT_SEQ
      else if (spec.timing === 'BEFORE_SAVE') {   // PO.beforeSave derivations for a record the HOST will write: returns the derived columns, no ops
        var rec2 = {}; for (var k2 in spec.record) rec2[k2.toLowerCase()] = spec.record[k2];
        var M2 = MODEL[table] || {}, before = Object.assign({}, rec2);
        // a NEW record from a window is `new MX(ctx,0)` first: the class's setInitialDefaults fill what the form left empty
        //   (the generated + hand table, initialDefaultsOf — the same one newPO stamps; bim-compiler MIGRATE_INSTALL_TENANT.md §G1-SPEC)
        if (spec.isNew) { var ID2 = initialDefaultsOf(table); Object.keys(ID2).forEach(function (c) { if (rec2[c] == null || rec2[c] === '') rec2[c] = ID2[c]; }); }
        var e2 = M2.beforeSave ? M2.beforeSave(trx, rec2, !!spec.isNew, spec.old || null) : null;
        if (!e2) e2 = fire(trx, spec.isNew ? 'BEFORE_NEW' : 'BEFORE_CHANGE', table, rec2, { recordOld: spec.old || null });
        var derived = {}; Object.keys(rec2).forEach(function (c) { if (String(rec2[c]) !== String(before[c])) derived[c] = rec2[c]; });
        r = { ok: !e2, error: e2, derived: derived };
      }
      else r = { ok: false, msg: 'unknown timing ' + spec.timing };
    } catch (ex) { r = { ok: false, msg: 'model threw: ' + (ex && ex.message) }; trx.say('§MODEL-ERR ' + (ex && ex.stack || ex)); }
    var ops = r && r.ok !== false ? trx.groupOps() : [];
    var observed = r && r.ok !== false ? (trx._observed || []) : [];         // a refused group queues nothing for delivery (W-BUS-OBSERVE rollback)
    observed.opMap = r && r.ok !== false ? trx._opMap || null : null;
    return Object.assign({ ok: r.ok !== false, ops: ops, log: trx.log, trx: trx }, r, { ops: ops, observed: observed });
  }
  // deliverObserved(runResult | bag, ctx, resolve) - the host calls this AFTER the group's commitGroup succeeded (never before, never for a group that did not commit): the post* events and the
  //   {observe:true} subscriptions of every save/delete in the group, once. resolve(finalOpIndex, table) -> the committed key of a row created in the group (omit: placeholders stay, info.unresolved).
  function deliverObserved(res, ctx, resolve) { return MV.deliverObserved(res && res.observed !== undefined ? res.observed : res, ctx || {}, resolve); }

  // §G6-a/b (bim-compiler prompts/SQLiteIDEMPIERE.md): what a registered beforeSave needs to call an M*.beforeSave(new) port written against a PO + Env ctx.
  //   legacyCtx(trx): the session's context (AdCallout.sessionContext, the source model_pa.js ctxFor uses); without a session (a headless save) an EMPTY Ctx,
  //   as a legacy server thread's Env.getCtx() without a login (every getContextAsInt reads 0). rowView(row): get/set/setID over the plain row being saved.
  function legacyCtx(trx) {
    var AC = (typeof module !== 'undefined' && module.exports) ? require('./ad_callout.js') : (typeof window !== 'undefined' ? window : globalThis).AdCallout, ctx = null;
    try { ctx = AC && AC.sessionContext && trx && trx.env && trx.env.client != null ? AC.sessionContext(trx.env) : null; } catch (x) { ctx = null; }
    return ctx || (AC && typeof AC.Ctx === 'function' ? AC.Ctx({}) : null);
  }
  function rowView(o) { var v = { get: function (k) { return o[k]; }, set: function (k, x) { o[k] = x; return v; }, setID: function (k, x) { if (x != null && Number(x) > 0) o[k] = x; return v; } }; return v; }
  return { ddlDefaultsOf: ddlDefaultsOf, idSet: idSet, setGeneratedDefaults: setGeneratedDefaults, initialDefaultsOf: initialDefaultsOf, generatedDefaults: function () { return GEN_DEFAULTS; }, PO: PO, po: po, newRecord: newRecord, setDocNoAllocator: setDocNoAllocator, columnsOf: columnsOf, setPoster: setPoster, getPoster: function () { return _poster; }, clientAccounting: clientAccounting, MV: MV, Trx: Trx, D: D, N: N, isNewId: isNewId, keyColsOf: keyColsOf, newPO: newPO, copyValues: copyValues, saveEx: saveEx, registerModel: registerModel, unregisterModel: unregisterModel, saveReplica: saveReplica, fireReplica: fireReplica, saveReplicaEx: saveReplicaEx, removeReplica: removeReplica, deliverObserved: deliverObserved, unregisterDocAction: unregisterDocAction, removeOwner: removeOwner, describe: describe, MODEL: MODEL, fire: fire,
           save: save, remove: remove, fkPlan: fkPlan, validForeignKeys: validForeignKeys, registerDocAction: registerDocAction, docActionFor: docActionFor, DOCS: DOCS,
           notNullError: notNullError, notNullCols: notNullCols,   // G2 (§5.73): the DB's NOT NULL refusal, ONE implementation
           uniqueError: uniqueError,   // B0: the legacy unique-index refusal, ONE implementation (ws_adinterface.js no longer has its own)
           eventSeq: function (trx) { return (trx && trx._events || []).map(function (e) { return e.event + '@' + e.table; }); }, processIt: processIt, runWorkflow: runWorkflow, workflowOf: workflowOf, legacyCtx: legacyCtx, rowView: rowView, tableIdOf: tableIdOf, run: run };
});
