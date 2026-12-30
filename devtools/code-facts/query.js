// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G1 BUILD SPEC". Witness: devtools/code-facts/tests/witness_cf_query.js
//   (W-CF-QUERY). Read its log after every run. Issue: bim-ootb #4149.
// ISSUE: the code dictionary (and any SQLite file of the apps) could be asked only in raw SQL; the owner thinks in iDempiere's Query class.
// WHAT:  a READ-ONLY port of org.compiere.model.Query (iDempiere, org.adempiere.base/src/org/compiere/model/Query.java; buildSQL :842).
//        One file, no dependency, no require: it loads in node (module.exports) and in a page (globalThis.CodeFactsQuery). Dev-side only:
//        named by no page, sw.js or manifest (on localhost the Developer Tools process and query_page.js load it late: G1b). The database handle
//        (a sql.js Database, or the plugin host's {query(sql, params)}) stands where the Java has ctx / trxName.
// USE:   const Query = require('./query.js');  new Query(db, 'CF_TableAccess', 'TableName=? AND Mode=?').setParameters('tasks', 'W').setOrderBy('File').list()
//        const Q = Query.on(db);               new Q('CF_TableAccess', 'TableName=?').setParameters('tasks').count()
(function (root, factory) {
  if (typeof module === 'object' && module && module.exports) module.exports = factory();
  else root.CodeFactsQuery = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var MORE_THAN_ONE = 'QueryMoreThanOneRecordsFound';                  // the AD_Message key the Java throws (Query.java :432)
  var NOT_PORTED = ['setClient_ID', 'setApplyAccessFilter', 'setForUpdate', 'setOnlySelection', 'iterate', 'scroll', 'stream', 'getIDs',
    'setNoVirtualColumn', 'setVirtualColumns', 'setQueryTimeout'];

  /** Text with '…' strings blanked, so a ? or ; inside a value is not counted. */
  function scrub(sql) { return String(sql).replace(/'(?:[^']|'')*'/g, function (m) { return "'" + new Array(Math.max(0, m.length - 1)).join(' ') + "'"; }); }
  function noSemicolon(what, text) { if (text != null && scrub(text).indexOf(';') >= 0) throw new Error('Query: a ";" is not allowed in the ' + what + ' (read-only, one statement)'); }
  function isEmpty(s) { return s == null || String(s).trim() === ''; }

  /** Run one SELECT on a sql.js Database; rows as plain objects. */
  function rows(db, sql, params, max) {
    var need = (scrub(sql).match(/\?/g) || []).length;
    if (need !== params.length) throw new Error('Query: the statement has ' + need + ' parameter(s), ' + params.length + ' given. SQL = ' + sql);
    if (typeof db.prepare !== 'function') { var all = db.query(sql, params) || []; return max ? all.slice(0, max) : all; }   // the plugin host's read-only {query} handle
    var st = db.prepare(sql), out = [];
    try { st.bind(params); while (st.step()) { out.push(st.getAsObject()); if (max && out.length >= max) break; } } finally { st.free(); }
    return out;
  }

  /**
   * @param {object} db  a sql.js Database
   * @param {string} tableName
   * @param {string} [whereClause]
   */
  function Query(db, tableName, whereClause) {
    if (!(this instanceof Query)) return new Query(db, tableName, whereClause);
    if (!db || (typeof db.prepare !== 'function' && typeof db.query !== 'function')) throw new Error('Query: the first argument is the database (a sql.js Database, or a handle with query(sql, params)). Use Query.on(db) to bind one.');
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(tableName))) throw new Error('Query: not a table name: ' + tableName);
    noSemicolon('where clause', whereClause);
    this.db = db;
    var t = rows(db, "SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND lower(name)=lower(?)", [tableName])[0];
    if (!t) throw new Error('Query: table not found: ' + tableName);   // the Java resolves the name through MTable and fails the same way
    this.tableName = t.name;
    this.whereClause = whereClause == null ? null : String(whereClause);
    this.orderBy = null; this.parameters = []; this.onlyActiveRecords = false;
    this.joinClauseList = []; this.pageSize = 0; this.recordsToSkip = 0; this.selectColumns = null;
  }
  var P = Query.prototype;

  P.setParameters = function () {                                       // Query.java :163 (varargs) and :173 (List)
    var a = arguments.length === 1 && Array.isArray(arguments[0]) ? arguments[0] : Array.prototype.slice.call(arguments);
    this.parameters = a.slice(); return this;
  };
  P.setOrderBy = function (orderBy) {                                   // :189, a leading "ORDER BY" is cut
    noSemicolon('order by', orderBy);
    this.orderBy = orderBy != null ? String(orderBy).trim() : null;
    if (this.orderBy != null && this.orderBy.toUpperCase().indexOf('ORDER BY') === 0) this.orderBy = this.orderBy.substring(8);
    return this;
  };
  P.setOnlyActiveRecords = function (flag) { this.onlyActiveRecords = !!flag; return this; };   // :226
  P.addJoinClause = function (joinClause) { noSemicolon('join clause', joinClause); this.joinClauseList.push(String(joinClause)); return this; };   // :291
  P.setPageSize = function (n) { this.pageSize = n | 0; return this; };
  P.setPage = function (pageSize, pagesToSkip) { if (pageSize > 0) { this.pageSize = pageSize | 0; this.recordsToSkip = (pagesToSkip | 0) * this.pageSize; } return this; };
  P.setRecordstoSkip = function (n) { this.recordsToSkip = n | 0; return this; };
  P.setSelectColumns = function () {
    var a = arguments.length === 1 && Array.isArray(arguments[0]) ? arguments[0] : Array.prototype.slice.call(arguments);
    a.forEach(function (c) { if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(c))) throw new Error('Query: not a column name: ' + c); });
    this.selectColumns = a.length ? a.slice() : null; return this;
  };
  NOT_PORTED.forEach(function (name) { P[name] = function () { throw new Error('Query.' + name + ' is not ported (this is the read-only dev port; see CODE_ARCHITECTURE_DESIGN.md PART G, G1)'); }; });

  /** The table's columns, in table order (POInfo's column list). */
  P._columns = function () { return rows(this.db, 'SELECT name, pk FROM pragma_table_info(?)', [this.tableName]); };

  /** The SELECT clause POInfo.buildSelect builds (POInfo.java :841): "SELECT c1,c2 FROM T"; with a join, "SELECT T.c1 AS c1,… FROM T". */
  P._select = function () {
    var fq = this.joinClauseList.length > 0, t = this.tableName;
    var cols = this.selectColumns || this._columns().map(function (c) { return c.name; });
    return 'SELECT ' + cols.map(function (c) { return fq ? t + '.' + c + ' AS ' + c : c; }).join(',') + ' FROM ' + t;
  };

  /** buildSQL (Query.java :842): select, joins, "(where)", IsActive=?, ORDER BY, pagination. */
  P._buildSQL = function (selectClause, useOrderByClause) {
    var sql = selectClause == null ? this._select() : selectClause, self = this;
    this.joinClauseList.forEach(function (j) { sql += ' ' + j; });
    var where = '';
    if (!isEmpty(this.whereClause)) where += '(' + this.whereClause + ')';
    if (this.onlyActiveRecords) { if (where.length > 0) where += ' AND '; if (self.joinClauseList.length) where += this.tableName + '.'; where += 'IsActive=?'; }
    if (where.length > 0) sql += ' WHERE ' + where;
    if (useOrderByClause && !isEmpty(this.orderBy)) sql += ' ORDER BY ' + this.orderBy;
    if (this.pageSize > 0 || this.recordsToSkip > 0) sql += ' LIMIT ' + (this.pageSize > 0 ? this.pageSize : -1) + (this.recordsToSkip > 0 ? ' OFFSET ' + this.recordsToSkip : '');   // SQLite's paging, where the Java asks its DB class
    return sql;
  };
  P._params = function () { return this.onlyActiveRecords ? this.parameters.concat(['Y']) : this.parameters.slice(); };   // createResultSet binds IsActive after the caller's parameters
  P._run = function (sql) { return rows(this.db, sql, this._params()); };

  P.getSQL = function () { return this._buildSQL(null, true); };       // :537
  P.list = function () { return this._run(this._buildSQL(null, true)); };   // :320
  P.first = function () {                                               // :353, page size 1 and restored
    var old = this.pageSize; this.pageSize = 1;
    try { var r = this._run(this._buildSQL(null, true)); return r.length ? r[0] : null; } finally { this.pageSize = old; }
  };
  P.firstOnly = function () {                                           // :411, a second row is an error
    var old = this.pageSize; this.pageSize = 2;
    try { var r = this._run(this._buildSQL(null, true)); if (r.length > 1) throw new Error(MORE_THAN_ONE); return r.length ? r[0] : null; } finally { this.pageSize = old; }
  };
  P._key = function () {
    var keys = this._columns().filter(function (c) { return c.pk > 0; });
    if (keys.length !== 1) throw new Error('Table ' + this.tableName + ' has 0 or more than 1 key columns');   // the Java's message (:461)
    return keys[0].name;
  };
  P.firstId = function () {                                             // :457, -1 when no row
    var key = this._key(), old = this.pageSize; this.pageSize = 1;
    try { var r = this._run(this._buildSQL('SELECT ' + (this.joinClauseList.length ? this.tableName + '.' : '') + key + ' FROM ' + this.tableName, true)); return r.length ? r[0][Object.keys(r[0])[0]] : -1; }
    finally { this.pageSize = old; }
  };
  P.aggregate = function (sqlExpression, sqlFunction) {                 // :564
    if (isEmpty(sqlFunction)) throw new Error('No Aggregate Function defined');
    if (isEmpty(sqlExpression)) { if (String(sqlFunction).toUpperCase() === 'COUNT') sqlExpression = '*'; else throw new Error('No Expression defined'); }
    noSemicolon('aggregate expression', sqlExpression);
    if (!/^[A-Za-z_]+(?:\s+DISTINCT)?$/i.test(String(sqlFunction).trim())) throw new Error('Query: not an aggregate function: ' + sqlFunction);
    var r = this._run(this._buildSQL('SELECT ' + sqlFunction + '(' + sqlExpression + ') FROM ' + this.tableName, false));
    if (r.length > 1) throw new Error(MORE_THAN_ONE);
    var v = r.length ? r[0][Object.keys(r[0])[0]] : null;
    return v == null ? 0 : v;                                           // the Java's default for a numeric return type
  };
  P.count = function () { return this.aggregate('*', 'COUNT'); };       // :654
  P.sum = function (sqlExpression) { return this.aggregate(sqlExpression, 'SUM'); };   // :664
  P.match = function () { return rows(this.db, this._buildSQL('SELECT 1 FROM ' + this.tableName, false), this._params(), 1).length > 0; };   // :674, the first row decides

  /** A constructor bound to one database: new (Query.on(db))('T', 'where'), the Java's call shape without the handle. */
  Query.on = function (db) {
    function Bound(tableName, whereClause) { return new Query(db, tableName, whereClause); }
    Bound.prototype = Query.prototype; Bound.db = db; Bound.on = Query.on;
    return Bound;
  };
  Query.NOT_PORTED = NOT_PORTED.slice();
  Query.MORE_THAN_ONE = MORE_THAN_ONE;
  return Query;
});
