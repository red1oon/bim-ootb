// ad_data.js — Implementing ERP_AD_UI.md §6 — Witness: W-ERP-ADUI
// Generic CRUD for any AD_Table record. Read/save/delete via metadata.
// All writes log to kernel_ops for undo/redo/audit.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
(function () {
  'use strict';

  // ── PB bridge state (docs/ERP.md §0) ────────────────────────────────
  // Default OFF: legacy real-table CRUD (the shipped AD-faithful product).
  // ADData.useBridge(map) flips every read/save/delete to route through the
  // 5-table runtime via ad_table_map. Behavior-preserving until turned on.
  var _bridge = null;       // the ad_table_map module when active
  var _genSeq = 0;          // PB stopgap id source (real keys are supplied; GUIDs are P5)

  function useBridge(map) {
    _bridge = map;
    console.log('§BRIDGE useBridge ON overrides=' +
      (map && map.OVERRIDES ? Object.keys(map.OVERRIDES).length : '?'));
  }
  function legacyMode() { _bridge = null; }

  function _keyCol(table) { return table + '_ID'; }

  // Structural routing for one legacy column → real 5-table column, or null=>metadata.
  function _routeCol(table, slot, fkMap, col) {
    var keyCol = _keyCol(table);
    if (col === keyCol) return 'id';
    if (fkMap[col]) return fkMap[col];                       // explicit (source_id, document_id, …)
    if (col === 'DocStatus' && slot === 'documents') return 'doc_status';
    return null;                                              // → metadata[col]
  }

  // Split a legacy record into {struct, meta} per the slot's column shape.
  function _split(table, t, record) {
    var struct = {}, meta = { _table: table };
    var keys = Object.keys(record);
    for (var i = 0; i < keys.length; i++) {
      var c = keys[i], v = record[c];
      var dest = _routeCol(table, t.slot, t.fk_map, c);
      if (dest === 'id') { struct.id = (v != null && v !== '') ? String(v) : null; }
      else if (dest === 'line_no') { struct.line_no = (v == null || v === '') ? null : Number(v); }
      else if (dest) { struct[dest] = (v != null && v !== '') ? String(v) : null; }
      else { meta[c] = v; }
    }
    return { struct: struct, meta: meta };
  }

  function _newId(table) { _genSeq++; return table + '#' + _genSeq; }

  // Reconstruct the legacy record from a 5-table row (inverse of _split).
  function _rebuild(table, t, row) {
    var rec = {};
    var meta = {};
    try { meta = JSON.parse(row.metadata || '{}'); } catch (e) { meta = {}; }
    delete meta._table;
    // metadata fields verbatim (keyed by ColumnName)
    Object.keys(meta).forEach(function (k) { rec[k] = meta[k]; });
    // key column from id
    var keyCol = _keyCol(table);
    rec[keyCol] = _numish(row.id);
    // structural reverse-map
    if (t.slot === 'documents' && row.doc_status != null) rec.DocStatus = row.doc_status;
    var inv = {};
    Object.keys(t.fk_map).forEach(function (col) { inv[t.fk_map[col]] = col; });
    if (t.slot === 'documents') {
      if (inv.source_id && row.source_id != null) rec[inv.source_id] = _numish(row.source_id);
      if (inv.parent_id && row.parent_id != null) rec[inv.parent_id] = _numish(row.parent_id);
      if (inv.container_id && row.container_id != null) rec[inv.container_id] = _numish(row.container_id);
    } else if (t.slot === 'document_lines') {
      if (inv.document_id && row.document_id != null) rec[inv.document_id] = _numish(row.document_id);
      if (inv.source_line_id && row.source_line_id != null) rec[inv.source_line_id] = _numish(row.source_line_id);
      if (inv.line_no && row.line_no != null) rec[inv.line_no] = row.line_no;
    } else if (t.slot === 'items' || t.slot === 'containers') {
      if (inv.parent_id && row.parent_id != null) rec[inv.parent_id] = _numish(row.parent_id);
    }
    return rec;
  }
  function _numish(v) { if (v == null) return v; var n = Number(v); return (!isNaN(n) && String(n) === String(v)) ? n : v; }

  // Read one slot table as objects keyed by real column name.
  function _rows(db, sql, params) {
    var r = db.exec(sql, params || []);
    if (!r.length) return [];
    var cols = r[0].columns;
    return r[0].values.map(function (row) {
      var o = {}; for (var i = 0; i < cols.length; i++) o[cols[i]] = row[i]; return o;
    });
  }

  // ── Bridge CRUD ──────────────────────────────────────────────────────
  function _saveBridge(db, table, record) {
    var t = _bridge.target(table);
    var s = _split(table, t, record);
    var action;
    if (!s.struct.id) { s.struct.id = _newId(table); action = 'INSERT'; }
    else {
      var exists = _rows(db, 'SELECT id FROM ' + t.slot + ' WHERE id=?', [s.struct.id]).length > 0;
      action = exists ? 'UPDATE' : 'INSERT';
    }
    var metaJson = JSON.stringify(s.meta);
    if (t.slot === 'documents') {
      _upsert(db, 'documents', s.struct.id, action,
        { doc_type: t.docType, doc_status: s.struct.doc_status || 'DR',
          source_id: s.struct.source_id || null, parent_id: s.struct.parent_id || null,
          container_id: s.struct.container_id || null, metadata: metaJson });
    } else if (t.slot === 'document_lines') {
      _upsert(db, 'document_lines', s.struct.id, action,
        { document_id: s.struct.document_id || null, source_line_id: s.struct.source_line_id || null,
          line_no: (s.struct.line_no == null ? null : s.struct.line_no),
          match_type: t.match_type || null, metadata: metaJson });
    } else if (t.slot === 'journal') {
      _upsert(db, 'journal', s.struct.id, action,
        { batch_id: s.struct.batch_id || null, journal_id: s.struct.journal_id || null,
          source: s.struct.source || null, metadata: metaJson });
    } else { // items | containers
      _upsert(db, t.slot, s.struct.id, action,
        { parent_id: s.struct.parent_id || null, type: table, metadata: metaJson });
    }
    if (typeof KernelOps !== 'undefined') {
      KernelOps.commitOp(db, 'AD_SAVE', { table: table, slot: t.slot, id: s.struct.id, action: action });
    }
    var legacyId = _numish(s.struct.id);
    record[_keyCol(table)] = legacyId;
    console.log('§BRIDGE save table=' + table + ' slot=' + t.slot + ' id=' + s.struct.id + ' action=' + action);
    return { id: legacyId, action: action };
  }

  function _upsert(db, slot, id, action, cols) {
    var names = Object.keys(cols);
    if (action === 'INSERT') {
      var all = ['id'].concat(names);
      var vals = [id].concat(names.map(function (n) { return cols[n]; }));
      db.run('INSERT INTO ' + slot + ' (' + all.join(',') + ') VALUES (' +
        all.map(function () { return '?'; }).join(',') + ')', vals);
    } else {
      var sets = names.map(function (n) { return n + '=?'; });
      var sv = names.map(function (n) { return cols[n]; }); sv.push(id);
      db.run('UPDATE ' + slot + ' SET ' + sets.join(',') + ' WHERE id=?', sv);
    }
  }

  // filter: optional {col, value} (legacy column) OR null for all rows of this table.
  function _readBridge(db, table, filter) {
    var t = _bridge.target(table);
    var where = [], params = [];
    // identity of the legacy table within its slot
    if (t.slot === 'documents') { where.push('doc_type=?'); params.push(t.docType); }
    else if (t.slot === 'items' || t.slot === 'containers') { where.push('type=?'); params.push(table); }
    else { where.push("json_extract(metadata,'$._table')=?"); params.push(table); }
    if (filter && filter.col != null) {
      var dest = _routeCol(table, t.slot, t.fk_map, filter.col);
      if (dest) { where.push(dest + '=?'); params.push(dest === 'line_no' ? Number(filter.value) : String(filter.value)); }
      else { where.push("json_extract(metadata,'$." + filter.col + "')=?"); params.push(filter.value); }
    }
    var rows = _rows(db, 'SELECT * FROM ' + t.slot + ' WHERE ' + where.join(' AND '), params);
    var out = rows.map(function (r) { return _rebuild(table, t, r); });
    console.log('§BRIDGE read table=' + table + ' slot=' + t.slot + ' count=' + out.length);
    return out;
  }

  function _deleteBridge(db, table, id) {
    var t = _bridge.target(table);
    db.run('DELETE FROM ' + t.slot + ' WHERE id=?', [String(id)]);
    if (typeof KernelOps !== 'undefined') {
      KernelOps.commitOp(db, 'AD_DELETE', { table: table, slot: t.slot, id: String(id) });
    }
    console.log('§BRIDGE delete table=' + table + ' slot=' + t.slot + ' id=' + id);
  }

  // Parse a simple "Col = value" / "Col=value" where clause into {col,value}.
  function _parseWhere(where) {
    if (!where) return null;
    var m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*'?([^']*)'?\s*$/.exec(where);
    return m ? { col: m[1], value: m[2] } : null;
  }

  /**
   * Read records from any table.
   * @param {Object} db        sql.js database
   * @param {string} tableName e.g. 'C_Project'
   * @param {string} [where]   e.g. 'C_BPartner_ID = 117'
   * @param {string} [orderBy] e.g. 'Name'
   * @returns {Array} array of { colName: value } objects
   */
  function readRecords(db, tableName, where, orderBy) {
    if (_bridge) return _readBridge(db, tableName, _parseWhere(where));
    var sql = 'SELECT * FROM ' + tableName;
    if (where) sql += ' WHERE ' + where;
    if (orderBy) sql += ' ORDER BY ' + orderBy;

    console.log('§AD_DATA readRecords table=' + tableName + ' where=' + (where || '*'));
    try {
      var r = db.exec(sql);
      if (!r.length) {
        console.log('§AD_DATA readRecords table=' + tableName + ' count=0');
        return [];
      }
      var cols = r[0].columns;
      var rows = r[0].values.map(function (row) {
        var obj = {};
        for (var i = 0; i < cols.length; i++) obj[cols[i]] = row[i];
        return obj;
      });
      console.log('§AD_DATA readRecords table=' + tableName + ' count=' + rows.length);
      return rows;
    } catch (e) {
      console.log('§AD_DATA readRecords ERROR table=' + tableName + ' err=' + e.message);
      return [];
    }
  }

  /**
   * Get the key column name for a table from AD_Column metadata.
   * Convention: TableName + '_ID' is the key column.
   * @param {string} tableName
   * @returns {string} key column name
   */
  function keyColumn(tableName) {
    return tableName + '_ID';
  }

  /**
   * Save (insert or update) a record.
   * Uses AD convention: if record[keyCol] exists and > 0, UPDATE; else INSERT.
   * @param {Object} db        sql.js database
   * @param {string} tableName e.g. 'C_Project'
   * @param {Object} record    { ColumnName: value }
   * @param {Array}  columns   AD_Column metadata array from getFields
   * @returns {{ id: number, action: string }}
   */
  function saveRecord(db, tableName, record, columns) {
    if (_bridge) return _saveBridge(db, tableName, record);
    var keyCol = keyColumn(tableName);
    var id = record[keyCol];
    var action;

    // Build column list from record keys (skip key col for INSERT values)
    var setCols = Object.keys(record).filter(function (k) { return k !== keyCol; });

    if (id && id > 0) {
      // UPDATE
      action = 'UPDATE';
      var setParts = setCols.map(function (c) { return c + ' = ?'; });
      var setVals = setCols.map(function (c) { return record[c]; });
      setVals.push(id);
      db.run('UPDATE ' + tableName + ' SET ' + setParts.join(', ') +
             ' WHERE ' + keyCol + ' = ?', setVals);
    } else {
      // INSERT — generate next ID
      action = 'INSERT';
      id = getNextId(db, tableName);
      record[keyCol] = id;
      var allCols = [keyCol].concat(setCols);
      var allVals = [id].concat(setCols.map(function (c) { return record[c]; }));
      var placeholders = allCols.map(function () { return '?'; });
      db.run('INSERT INTO ' + tableName + ' (' + allCols.join(', ') + ') VALUES (' +
             placeholders.join(', ') + ')', allVals);
    }

    // Log to kernel_ops
    if (typeof KernelOps !== 'undefined') {
      KernelOps.commitOp(db, 'AD_SAVE', { table: tableName, id: id, action: action });
    }

    console.log('§AD_DATA saveRecord table=' + tableName + ' id=' + id + ' action=' + action);
    return { id: id, action: action };
  }

  /**
   * Delete a record by key.
   * @param {Object} db        sql.js database
   * @param {string} tableName
   * @param {string} keyCol    key column name
   * @param {*}      keyValue  key value
   */
  function deleteRecord(db, tableName, keyCol, keyValue) {
    if (_bridge) return _deleteBridge(db, tableName, keyValue);
    console.log('§AD_DATA deleteRecord table=' + tableName + ' key=' + keyCol + '=' + keyValue);
    db.run('DELETE FROM ' + tableName + ' WHERE ' + keyCol + ' = ?', [keyValue]);

    if (typeof KernelOps !== 'undefined') {
      KernelOps.commitOp(db, 'AD_DELETE', { table: tableName, key: keyCol, value: keyValue });
    }
  }

  /**
   * Simple next ID: MAX(keyCol) + 1.
   * @param {Object} db
   * @param {string} tableName
   * @returns {number}
   */
  function getNextId(db, tableName) {
    var keyCol = tableName + '_ID';
    try {
      var r = db.exec('SELECT MAX(' + keyCol + ') FROM ' + tableName);
      var maxVal = (r.length && r[0].values.length) ? Number(r[0].values[0][0]) : 0;
      return (maxVal || 0) + 1;
    } catch (e) {
      console.log('§AD_DATA getNextId fallback table=' + tableName);
      return 1000000; // safe fallback for new tables
    }
  }

  /**
   * Get record count for a table.
   */
  function countRecords(db, tableName, where) {
    var sql = 'SELECT COUNT(*) FROM ' + tableName;
    if (where) sql += ' WHERE ' + where;
    try {
      var r = db.exec(sql);
      return (r.length && r[0].values.length) ? Number(r[0].values[0][0]) : 0;
    } catch (e) {
      return 0;
    }
  }

  // ── §14. FK resolution — show Name not integer ─────────────────────

  var _fkCache = {};  // { 'C_BPartner:117': 'Seed Farm', ... }

  // _colRefMeta — REFRESOLVE_SPEC.md W-REFRESOLVE: read this column's reference type + value-id from
  // AD metadata so we pick the right resolution path. A column name can appear in many tables; prefer a
  // lookup row (List 17 / Table 18 / Search 30 / TableDir 19) that carries a usable value-id.
  var _refMetaCache = {};
  function _colRefMeta(db, columnName) {
    if (_refMetaCache[columnName] !== undefined) return _refMetaCache[columnName];
    var meta = null;
    try {
      // Case-insensitive: manifest field columnNames may differ in case from ad_column.columnname (CamelCase).
      var r = db.exec('SELECT AD_Reference_ID, AD_Reference_Value_ID FROM ad_column WHERE columnname = ' +
                      "'" + String(columnName).replace(/'/g, "''") + "' COLLATE NOCASE");
      if (r.length && r[0].values.length) {
        var rows = r[0].values.map(function (v) { return { refId: Number(v[0]), valId: v[1] == null ? null : Number(v[1]) }; });
        var pref = [18, 30, 17, 19];           // table, search, list, tabledir — in resolution priority
        for (var p = 0; p < pref.length && !meta; p++) {
          for (var i = 0; i < rows.length; i++) {
            if (rows[i].refId === pref[p] && (pref[p] === 19 || rows[i].valId)) { meta = rows[i]; break; }
          }
        }
        if (!meta) meta = rows[0];
      }
    } catch (e) { /* ad_column absent — fall through to convention */ }
    _refMetaCache[columnName] = meta;
    return meta;
  }

  // _listLabel — List reference: ad_ref_list.name for (ad_reference_id=valId, value=<code>).
  function _listLabel(db, valId, value) {
    try {
      var r = db.exec('SELECT name, ad_ref_list_id FROM ad_ref_list WHERE ad_reference_id = ' + Number(valId) +
                      " AND value = '" + String(value).replace(/'/g, "''") + "'");
      // UI locale (bim-compiler prompts/ERP_UI_LOCALES.md §L1): AD_Ref_List_Trl by AD_Ref_List_ID, English otherwise.
      if (r.length && r[0].values.length && r[0].values[0][0]) {
        var nm = String(r[0].values[0][0]);
        var I = (typeof window !== 'undefined') ? window.ErpI18n : null;
        return (I && I.pack) ? I.refList(r[0].values[0][1], nm) : nm;
      }
    } catch (e) { /* no ad_ref_list */ }
    return null;
  }

  // ── the ONE text of a lookup (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMFIELDS; Witness W-LF-FORMFIELDS): a port of MLookupFactory's display column (org.compiere.model.MLookupFactory
  //   getLookup_TableDir :812-916, getLookup_Table :378-644, getDisplayColumn :942-1024, the embedded lookups :668-802, :1083-1133) as one SQL expression, built from the dictionary. The columns with IsIdentifier
  //   by SeqNo, a NULL part '-1', joined by AD_SysConfig IDENTIFIER_SEPARATOR; a Table reference shows its AD_Display column ("Value_" before it when IsValueDisplayed), or the identifiers when that column is
  //   the key; a lookup inside a lookup is resolved the same way; a date part MM/dd/yyyy; an inactive row "~name~" (MLookup :92-94, :583). The key is never part of the text.
  //   A number part is CAST(x AS text) in legacy, i.e. PostgreSQL's numeric with the scale it was written with ("27.0"); SQLite keeps no scale, so _scaled gives it back (§LF-FORMFIELDS open, G13).
  var _lkCache = {}, _colsCache = {};
  // MQuery.getZoomColumnName :387-413: the key column of a TableDir / Search column that is not called after its table
  var ZOOM = { SalesRep_ID: 'AD_User_ID', C_DocTypeTarget_ID: 'C_DocType_ID', Bill_BPartner_ID: 'C_BPartner_ID', Bill_Location_ID: 'C_BPartner_Location_ID', BillTo_ID: 'C_BPartner_Location_ID', Account_ID: 'C_ElementValue_ID', C_LocFrom_ID: 'C_Location_ID',
    C_LocTo_ID: 'C_Location_ID', BP_Location_ID: 'C_Location_ID', C_UOM_To_ID: 'C_UOM_ID', M_AttributeSetInstanceTo_ID: 'M_AttributeSetInstance_ID', M_LocatorTo_ID: 'M_Locator_ID', AD_OrgBP_ID: 'AD_Org_ID', AD_OrgTrx_ID: 'AD_Org_ID', AD_OrgTo_ID: 'AD_Org_ID' }, _zoomLc = null;
  function zoomColumn(col) { if (!_zoomLc) { _zoomLc = {}; Object.keys(ZOOM).forEach(function (k) { _zoomLc[k.toLowerCase()] = ZOOM[k]; }); } return _zoomLc[String(col).toLowerCase()] || col; }
  function _q(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
  function _hasCol(db, table, col) {
    var t = String(table).toLowerCase(), c = _colsCache[t]; if (!c) { c = {}; try { _rows(db, 'PRAGMA table_info(' + t + ')').forEach(function (r) { c[String(r.name).toLowerCase()] = 1; }); } catch (e) { /* absent */ } if (Object.keys(c).length) _colsCache[t] = c; }
    return !!c[String(col).toLowerCase()];
  }
  var _sep = null;
  function _separator(db) { if (_sep) return _sep; try { return _sep = (_rows(db, "SELECT value AS v FROM ad_sysconfig WHERE name='IDENTIFIER_SEPARATOR' AND ad_client_id=0")[0] || {}).v || '_'; } catch (e) { return '_'; } }
  // the dictionary's identifier columns, read once per database handle; a table not among them (added since: a staged module) is asked for by itself
  var _idents = null;
  var IDSQL = "SELECT lower(t.tablename) AS t, c.columnname AS c, c.ad_reference_id AS r, c.ad_reference_value_id AS v FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.isidentifier='Y' AND c.isactive='Y'";
  function _identCols(db, table) {
    var t = String(table).toLowerCase(), r;
    if (!_idents) { _idents = {}; _rows(db, IDSQL + ' ORDER BY c.seqno, c.ad_column_id').forEach(function (x) { (_idents[x.t] = _idents[x.t] || []).push(x); }); }
    r = (_idents[t] || _rows(db, IDSQL + ' AND lower(t.tablename)=' + _q(t) + ' ORDER BY c.seqno, c.ad_column_id')).filter(function (x) { return _hasCol(db, table, x.c); });
    // NAMED: a table this bundle holds but whose columns its dictionary does not describe (the seed is a cut of legacy's dictionary): its Name column, never the key
    return r.length || !_hasCol(db, table, 'Name') || _rows(db, 'SELECT 1 AS x FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=' + _q(t) + ' LIMIT 1').length ? r : [{ c: 'Name', r: 10, v: null }];
  }
  function _refRow(db, valId) {   // AD_Ref_Table of a reference: table, key, display column (with its own reference), whether Value stands before it
    var r = _rows(db, 'SELECT t.tablename AS t, kc.columnname AS k, dc.columnname AS d, dc.ad_reference_id AS dr, rt.isvaluedisplayed AS vd FROM ad_ref_table rt JOIN ad_table t ON t.ad_table_id=rt.ad_table_id LEFT JOIN ad_column kc ON kc.ad_column_id=rt.ad_key LEFT JOIN ad_column dc ON dc.ad_column_id=rt.ad_display WHERE rt.ad_reference_id=' + Number(valId))[0];
    if (r) { r.k = r.k || r.t + '_ID'; r.showId = !r.d || String(r.d).toLowerCase() === String(r.t).toLowerCase() + '_id' || String(r.d).toLowerCase() === String(r.t).toLowerCase() + '_uu'; } return r || null;
  }
  function _tableExpr(db, table, alias, x) {   // getDisplayColumn over the table's identifiers; no identifier -> the key
    if (x.tables.indexOf(String(table).toLowerCase()) < 0) x.tables.push(String(table).toLowerCase());
    var ids = _identCols(db, table); if (!ids.length) return x.depth ? null : 'CAST(' + alias + '.[' + table + '_ID] AS TEXT)';
    return ids.map(function (c) { return "COALESCE(" + _partExpr(db, c, alias, x) + ",'-1')"; }).join("||" + _q(x.sep) + "||");
  }
  function _embed(db, table, key, exprOf, outer, x) { var a = 'L' + (++x.n), y = exprOf(a); return y == null ? 'NULL' : '(SELECT ' + y + ' FROM ' + table + ' ' + a + ' WHERE ' + a + '.[' + key + ']=' + outer + ')'; }
  function _refExpr(db, r, alias, x) {
    if (x.tables.indexOf(String(r.t).toLowerCase()) < 0) x.tables.push(String(r.t).toLowerCase());
    return (r.vd === 'Y' && _hasCol(db, r.t, 'Value') ? 'COALESCE(' + alias + ".[Value],'-1')||" + _q(x.sep) + '||' : '') + (r.showId ? _tableExpr(db, r.t, alias, x) : 'COALESCE(' + _partExpr(db, { t: r.t, c: r.d, r: r.dr, v: null }, alias, x) + ",'-1')");
  }
  // _scaled — a stock row's number is stored without idle zeros, a row made since carries the scale of the BigDecimal that wrote it: LineNetAmt = price x quantity (the scales add up, at most the currency's two:
  //   MInvoiceLine / MOrderLine.setLineNetAmt), GrandTotal = the sum of the lines and the taxes (the largest scale; a zero tax is written "0.0"). A row made here has a key below zero.
  var DEC = function (e) { return "length(rtrim(substr(printf('%.6f'," + e + "),instr(printf('%.6f'," + e + "),'.')+1),'0'))"; };
  function _scaled(db, table, key, name, alias) {
    var col = alias + '.[' + name + ']', n = String(name).toLowerCase(), has = function (t, c) { return _hasCol(db, t, c); }, line = function (t, a) { var q = has(t, 'QtyInvoiced') ? 'QtyInvoiced' : has(t, 'QtyOrdered') ? 'QtyOrdered' : null; return q && has(t, 'PriceActual') ? 'min(2,' + DEC(a + '.[PriceActual]') + '+' + DEC(a + '.[' + q + ']') + ')' : null; }, s = null, l;
    if (!has(table, key)) return col;
    if (n === 'linenetamt') s = line(table, alias);
    else if (n === 'grandtotal' && has(table + 'Line', 'LineNetAmt') && has(table + 'Tax', 'TaxAmt') && (l = line(table + 'Line', 'sl'))) s = 'max(COALESCE((SELECT max(' + l + ') FROM ' + table + 'Line sl WHERE sl.[' + key + ']=' + alias + '.[' + key + ']),0),COALESCE((SELECT max(CASE WHEN st.[TaxAmt]=0 THEN 1 ELSE 2 END) FROM ' + table + 'Tax st WHERE st.[' + key + ']=' + alias + '.[' + key + ']),0))';
    return s ? 'CASE WHEN ' + alias + '.[' + key + ']<0 AND ' + col + " IS NOT NULL THEN printf('%.*f'," + s + ',' + col + ') ELSE ' + col + ' END' : col;
  }
  function _dbDate() { var A = root().AdDisplay, L = A ? A.locale() : null, P = { day: '%d', month: '%m', year: '%Y' }; return L ? P[L.order[0]] + L.seps[0] + P[L.order[1]] + L.seps[1] + P[L.order[2]] : '%m/%d/%Y'; }
  function root() { return typeof window !== 'undefined' ? window : globalThis; }
  function _partExpr(db, c, alias, x) {
    var col = alias + '.[' + c.c + ']', ref = Number(c.r), out = null, d0 = x.depth; if (d0 > 3) return col;
    if ((ref === 12 || ref === 22 || ref === 29 || ref === 37) && c.t) return _scaled(db, c.t, c.t + '_ID', c.c, alias);
    if (ref === 15 || ref === 16 || ref === 24) return 'strftime(' + _q(_dbDate()) + ',' + col + ')';   // Language.getDBdatePattern of the user's language
    x.depth++;
    if (ref === 17 && c.v) out = '(SELECT name FROM ad_ref_list WHERE ad_reference_id=' + Number(c.v) + ' AND value=' + col + ')';
    else if ((ref === 18 || ref === 30) && c.v) { var r = _refRow(db, c.v); if (r && _hasCol(db, r.t, r.k)) out = _embed(db, r.t, r.k, function (a) { return _refExpr(db, r, a, x); }, col, x); }
    else if ((ref === 19 || ref === 30) && /_id$/i.test(c.c)) { var k = zoomColumn(c.c), t = k.replace(/_id$/i, ''); if (_hasCol(db, t, k)) out = _embed(db, t, k, function (a) { return _tableExpr(db, t, a, x); }, col, x); }
    x.depth = d0; return out || col;
  }
  // lookupInfo(db, column, refId, valId) -> { table, key, expr (over alias L0), tables read } or null when the column is no lookup of this dictionary. Location, Attribute Set Instance, Account and Locator have
  //   their own lookups in legacy (MLocationLookup, MPAttributeLookup, MAccountLookup, MLocatorLookup); Account = the combination, Attribute Set Instance = its description, Locator = its Value.
  var OWN = { 31: ['M_Locator', 'Value'], 25: ['C_ValidCombination', 'Combination'], 35: ['M_AttributeSetInstance', 'Description'], 33: ['S_ResourceAssignment', 'Name'] };
  function lookupInfo(db, column, refId, valId) {
    var ref = Number(refId); if (ref !== 18 && ref !== 19 && ref !== 30 && !OWN[ref]) return null;
    var key = ref + '/' + (valId == null ? '' : valId) + '/' + String(column).toLowerCase() + '/' + _dbDate(); if (_lkCache[key]) return _lkCache[key];
    try {
      var x = { n: 0, depth: 0, sep: _separator(db), tables: [] }, info = null, r;
      if (OWN[ref]) info = { table: OWN[ref][0], key: OWN[ref][0] + '_ID', expr: 'L0.[' + OWN[ref][1] + ']', tables: [OWN[ref][0].toLowerCase()] };
      else if ((ref === 18 || ref === 30) && valId != null && valId !== '') { r = _refRow(db, valId); if (r) info = { table: r.t, key: r.k, expr: _refExpr(db, r, 'L0', x), tables: x.tables }; }
      else if ((ref === 18 || ref === 19 || ref === 30) && /_id$/i.test(column)) { var k = zoomColumn(column), t = k.replace(/_id$/i, ''); info = { table: t, key: k, expr: _tableExpr(db, t, 'L0', x), tables: x.tables }; }
      if (!info || !_hasCol(db, info.table, info.key)) return null;
      if (_hasCol(db, info.table, 'IsActive')) info.expr = "CASE WHEN L0.[IsActive]='N' THEN '~'||(" + info.expr + ")||'~' ELSE " + info.expr + ' END';
      return (_lkCache[key] = info);
    } catch (e) { return null; }
  }
  // locationText(db, id) — MLocation.toString :627-661: the address lines, then the country's city / region / postal line (parseCRP :548-620); null when there is no such address
  function locationText(db, id) {
    var lc = function (o) { var r = {}; for (var k in o) r[k.toLowerCase()] = o[k]; return r; }, one = function (sql) { try { var r = _rows(db, sql)[0]; return r ? lc(r) : null; } catch (e) { return null; } };
    var l = one('SELECT * FROM c_location WHERE c_location_id=' + Number(id)); if (!l) return null;
    var c = one('SELECT * FROM c_country WHERE c_country_id=' + Number(l.c_country_id)), reg = l.c_region_id ? one('SELECT name FROM c_region WHERE c_region_id=' + Number(l.c_region_id)) : null, rn = reg ? reg.name : l.regionname || '', crp = 'CountryNotFound';
    var local = !!c && !!one('SELECT 1 AS x FROM ad_client WHERE ad_client_id=' + Number(l.ad_client_id) + " AND substr(ad_language,4,2)='" + c.countrycode + "'");   // MCountry.getDefault
    if (c) { var seq = (local ? c.displaysequencelocal || c.displaysequence : c.displaysequence) || '';
      crp = seq.replace(/@([^@]*)@/g, function (m, t) { return t === 'C' ? l.city || '' : t === 'R' ? rn : t === 'P' ? l.postal || '' : t === 'A' ? (l.postal_add ? '-' + l.postal_add : '') : m; });
      if (String(c.displaysequence || '').indexOf('@R@') < 0 && l.regionname) crp += ' ' + rn; }
    var lines = [l.address2, l.address3, l.address4, l.address5].filter(Boolean);
    if (c && (local ? c.isaddresslineslocalreverse : c.isaddresslinesreverse) === 'Y') return [crp].concat(lines.reverse()).join(', ') + (l.address1 != null ? ', ' + l.address1 : '');
    return [l.address1 == null ? '' : l.address1].concat(lines, crp).join(', ');
  }
  // lookupTexts(db, info, keys) -> { key: text } as legacy's lookup prints them; a key the table does not hold is absent
  function lookupTexts(db, info, keys) {
    var out = {}; if (!info || !keys.length) return out;
    var lit = function (k) { return /^-?\d+$/.test(String(k)) && /_id$/i.test(info.key) ? String(k) : _q(k); };
    try { for (var i = 0; i < keys.length; i += 500) _rows(db, 'SELECT L0.[' + info.key + '] AS k, ' + info.expr + ' AS x FROM ' + info.table + ' L0 WHERE L0.[' + info.key + '] IN (' + keys.slice(i, i + 500).map(lit).join(',') + ')').forEach(function (r) { if (r.x != null) out[String(r.k)] = String(r.x); }); }
    catch (e) { console.log('§AD_DATA lookupTexts table=' + info.table + ' err=' + ((e && e.message) || e)); }
    return out;
  }

  /**
   * Resolve a reference value → its human label, sourced ONLY from AD metadata (EXTRACT, never invent).
   * REFRESOLVE_SPEC.md W-REFRESOLVE — handles List (17), Table (18) / Search (30), TableDir (19).
   * Returns null when nothing resolves (caller falls back to String(value) — honest, never fabricated).
   * @param {Object} db
   * @param {string} columnName  e.g. 'Bill_BPartner_ID', 'PaymentRule'
   * @param {*}      value       the FK integer or List code
   * @param {Object} [own]       the FIELD's own reference { refId, valId } (ad_parser getFields referenceId / referenceValueId, the AD_Field
   *                             override applied). Legacy resolves a cell through ITS OWN GridField's lookup (GridFieldVO, MLookupFactory),
   *                             never another table's column of the same name: when `own` names a List / Table / Search with a value, or a
   *                             TableDir, ONLY it resolves (a value not in it -> null -> the raw value, as legacy). Absent -> the by-name
   *                             lookup below, unchanged. Witness: W-REFRESOLVE-OWN (erp/tests/witness_refresolve_own.js, its header cites the spec).
   * @returns {string|null}
   */
  function resolveFK(db, columnName, value, own) {
    if (value === null || value === undefined || value === '') return null;
    var ownRef = own ? Number(own.refId) : NaN, ownVal = own && own.valId != null && own.valId !== '' ? Number(own.valId) : null;
    var useOwn = (ownRef === 17 || ownRef === 200012 || ownRef === 18) ? ownVal != null : ownRef === 30 || ownRef === 19 || ownRef === 21 || !!OWN[ownRef];
    var I18 = (typeof window !== 'undefined') ? window.ErpI18n : null;
    var cacheKey = ((I18 && I18.pack) ? I18.lang + ':' : '') + (useOwn ? '#' + ownRef + '/' + ownVal + ':' : '') + columnName + ':' + value;   // list labels differ per UI locale; an own reference is its own key
    if (_fkCache[cacheKey] !== undefined) return _fkCache[cacheKey];

    var meta = useOwn ? { refId: ownRef, valId: ownVal } : _colRefMeta(db, columnName);
    var label = null;

    // (1) LIST (and Payment 200012, a list with a button) — value is a code, resolve via ad_ref_list.
    if (meta && (meta.refId === 17 || meta.refId === 200012) && meta.valId) label = _listLabel(db, meta.valId, value);

    if (meta && meta.refId === 21) label = locationText(db, value) || (own && own.tip ? locationText(own.tip(), value) : null);   // Location (Address)

    // (2) a lookup — the display text of its own reference, else of the table the column is called after. 0 is a key like any other ("*" of AD_Org).
    if (!label) {
      var info = meta ? lookupInfo(db, columnName, meta.refId, meta.valId) : null;
      if (!info && !useOwn && /_ID$/i.test(columnName)) info = lookupInfo(db, columnName, 19, null);   // an own reference that did not resolve stays unresolved (legacy shows the raw value)
      if (info) { label = lookupTexts(db, info, [value])[String(value)] || null; if (!label && own && own.tip) label = lookupTexts(own.tip(), info, [value])[String(value)] || null; }   // tip: the host's reader over the session's own rows
      if (label && meta && meta.refId === 30) label = label.replace(/^_/, '');   // WSearchEditor.setValue :320-326
    }

    if (label) console.log('§AD_DATA resolveFK col=' + columnName + ' val=' + value + ' label=' + label);
    if (label || !(Number(value) < 0)) _fkCache[cacheKey] = label;   // a record of this session (negative key) may be written later
    return label;
  }

  /**
   * Clear FK cache (for testing / client switch).
   */
  function clearFKCache() {
    _fkCache = {};
    _refMetaCache = {};
    _lkCache = {}; _colsCache = {}; _idents = null; _sep = null;
  }

  /**
   * Get all tables with row counts (for heatmap).
   * @param {Object} db
   * @returns {Array} [{tableName, count, type}] sorted by count desc
   */
  function getTableStats(db) {
    var stats = [];
    try {
      var r = db.exec('SELECT TableName FROM AD_Table WHERE IsActive = \'Y\' ORDER BY TableName');
      if (!r.length) return stats;
      for (var i = 0; i < r[0].values.length; i++) {
        var tbl = r[0].values[i][0];
        try {
          var cnt = db.exec('SELECT COUNT(*) FROM [' + tbl + ']');
          var count = (cnt.length && cnt[0].values.length) ? Number(cnt[0].values[0][0]) : 0;
          if (count > 0) {
            var type = tbl.indexOf('AD_') === 0 ? 'system'
                     : tbl.indexOf('C_') === 0 ? 'commercial'
                     : tbl.indexOf('M_') === 0 ? 'material'
                     : 'other';
            stats.push({ tableName: tbl, count: count, type: type });
          }
        } catch (e) { /* table doesn't exist in DB */ }
      }
    } catch (e) {
      console.log('§AD_DATA getTableStats error: ' + e.message);
    }
    stats.sort(function (a, b) { return b.count - a.count; });
    console.log('§AD_DATA getTableStats tables=' + stats.length);
    return stats;
  }

  /**
   * Get field completeness for current records (for window heatmap).
   * @param {Array} records  array of record objects
   * @param {Array} fields   AD_Field metadata array
   * @returns {Array} [{fieldName, filled, total, pct}]
   */
  function getFieldCompleteness(records, fields) {
    if (!records.length || !fields.length) return [];
    var result = [];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.isKey || !f.isDisplayed) continue;
      var filled = 0;
      for (var j = 0; j < records.length; j++) {
        var val = records[j][f.columnName];
        if (val !== null && val !== undefined && val !== '') filled++;
      }
      result.push({
        fieldName: f.name,
        columnName: f.columnName,
        filled: filled,
        total: records.length,
        pct: Math.round((filled / records.length) * 100)
      });
    }
    result.sort(function (a, b) { return a.pct - b.pct; });
    console.log('§AD_DATA fieldCompleteness fields=' + result.length + ' records=' + records.length);
    return result;
  }

  // ── Public API ─────────────────────────────────────────────────────

  // identifier(q, table, id) - the record's identifier as a lookup on that table prints it (lookupInfo). q(sql, params) -> row objects, the host's reader, so a record of this session resolves too.
  //   null when the table has no identifier or the record is not found. Witness: W-P2P-UI (identifier row).
  function identifier(q, table, id) {
    if (id === null || id === undefined || id === '') return null;
    var db = { exec: function (sql) { var r = q(sql, []) || []; if (!r.length) return []; var c = Object.keys(r[0]); return [{ columns: c, values: r.map(function (o) { return c.map(function (k) { return o[k]; }); }) }]; } };
    var info = lookupInfo(db, table + '_ID', 19, null); if (!info) return null;
    var t = lookupTexts(db, info, [id])[String(id)]; return t == null ? null : t;
  }

  var ADData = {
    readRecords:        readRecords,
    saveRecord:         saveRecord,
    deleteRecord:       deleteRecord,
    useBridge:          useBridge,
    legacyMode:         legacyMode,
    getNextId:          getNextId,
    countRecords:       countRecords,
    keyColumn:          keyColumn,
    resolveFK:          resolveFK,
    clearFKCache:       clearFKCache,
    getTableStats:      getTableStats,
    getFieldCompleteness: getFieldCompleteness,
    identifier:         identifier,
    lookupInfo:         lookupInfo,
    separator:          _separator,
    lookupTexts:        lookupTexts,
    zoomColumn:         zoomColumn
  };

  if (typeof window !== 'undefined') window.ADData = ADData;
  if (typeof module !== 'undefined' && module.exports) module.exports = ADData;

  console.log('§AD_DATA_LOADED v1');
})();
