// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// sqlite_edit.js - edit rows of a SQLite file WHERE THEY STAND (light tier). The edit path is sql.js (SQLite as WebAssembly) run on an in-memory copy; the result is checked PAGE BY PAGE against the original
//   with sqlite_pages.js. Implementing bim-compiler prompts/SQL_LOCAL_EDITOR.md §S1 (in-place rule), §S5 (light-tier contract applied to SQLite) - Witness: W-SQLITE-EDIT (sql/tests/witness_sqlite_edit.js).
// What it does: set one cell, insert a row, delete a row, by primary key (or rowid), as ONE transaction each; refuses by a NAMED reason (REFUSALS: reason + one sentence + hand-off), the file unchanged;
//   keeps a page-level UNDO record (the original bytes of the changed pages: undo gives the original sha256); keeps an optional row-change HISTORY inside the same file (table _door_history, one line per
//   entry, entries made and verified ONLY by erp/sheet_history.js: table = sheet, `<pk>:<column>` = cell); checkpoint; clean copy.
// Host-neutral: the caller supplies `SQL` (the initSqlJs result) and `SheetHistory`; node and page use the same file. The SQL engine is NEVER loaded by the preflight.
(function (global) {
  'use strict';
  var P = typeof module !== 'undefined' && module.exports ? require('./sqlite_pages.js') : global.SqlitePages;
  var MAX_BYTES = 64 * 1024 * 1024;                        // §S5.3: sql.js holds the whole file; ~3 copies are live during an edit (see §S4 budgets)
  var HIST = '_door_history', ROWCOL = '#row', MAX_SAFE = 9007199254740991;
  var SPEC = {
    'empty-file': ['This file is empty.', 'Choose the .db / .sqlite file itself.'],
    'too-short': ['This file is shorter than a SQLite header.', 'It is not a SQLite database; open it in the app that made it.'],
    'not-sqlite-header': ['This is not a SQLite file, or it is encrypted (SQLCipher and similar look like random bytes).', 'Decrypt it with the app that owns the key, then open the plain file here.'],
    'bad-page-size': ['The page size in the header is not valid.', 'The file looks damaged; check it with the sqlite3 command line (PRAGMA integrity_check) first.'],
    'size-not-page-multiple': ['The file size is not a whole number of pages.', 'The file looks cut short or damaged; recover it with the sqlite3 command line first.'],
    'header-page-count-exceeds-file': ['The header counts more pages than the file holds.', 'The file looks cut short; recover it with the sqlite3 command line first.'],
    'too-large': ['This file is larger than the light tier takes (' + (MAX_BYTES / 1048576) + ' MB): it is held whole in memory.', 'Open it in a full database tool (DB Browser for SQLite, DBeaver, the sqlite3 command line).'],
    'journal-present': ['A rollback journal (-journal) sits beside this file: a transaction was cut off.', 'Open the file once with the sqlite3 command line so SQLite recovers it, then come back.'],
    'wal-present': ['A write-ahead log (-wal) sits beside this file: recent changes live there, not in the file.', 'Run PRAGMA wal_checkpoint(TRUNCATE) with the sqlite3 command line, then come back.'],
    'needs-newer-sqlite': ['This file uses a SQLite feature newer than the SQLite built into this page.', 'Open it in a full database tool that carries a current SQLite.'],
    'schema-unreadable': ['SQLite could not read this file\'s schema.', 'Check it with the sqlite3 command line (PRAGMA integrity_check).'],
    'no-such-table': ['There is no such table.', 'Choose a table the file holds.'],
    'no-such-column': ['There is no such column.', 'Choose a column of that table.'],
    'bad-value': ['That value cannot be stored (not a finite number, or a value of an unknown kind).', 'Type a number, text, a blob, or empty (NULL).'],
    'bad-key': ['The key does not name exactly one row (every primary-key column is needed, or rowid).', 'Give the whole primary key.'],
    'no-such-row': ['No row has that key.', 'Check the key.'],
    'virtual-table-edit': ['This is a virtual table (full-text, R-tree, ...) or the hidden table behind one: editing it directly would corrupt its index.', 'Edit the source table it indexes, or use a full database tool.'],
    'view-edit': ['This is a view, not a table.', 'Edit the table behind the view.'],
    'internal-table': ['This is a table SQLite keeps for itself.', 'Leave it to SQLite.'],
    'generated-column-edit': ['This column is computed by SQLite from other columns.', 'Edit the columns it is computed from.'],
    'constraint-failed': ['The file\'s own rules refuse this change (unique, not-null, check or foreign key).', 'Change the value, or the related rows, so the rule holds.'],
    'missing-extension': ['This file needs a function, collation or module this SQLite build does not have.', 'Open it in the app that made it, or a full database tool.'],
    'sql-error': ['SQLite refused this change for a reason not on the list.', 'The message is shown; the file has not been changed.']
  };
  function Refusal(reason, detail) { var e = new Error(reason + (detail ? ': ' + detail : '')); e.refusal = true; e.reason = reason; e.detail = detail || ''; e.sentence = (SPEC[reason] || SPEC['sql-error'])[0]; e.handoff = (SPEC[reason] || SPEC['sql-error'])[1]; return e; }
  function refusalOf(e) { return e && e.refusal ? { ok: false, reason: e.reason, detail: e.detail, sentence: e.sentence, handoff: e.handoff + ' Your file has not been changed.' } : null; }
  function q(id) { return '"' + String(id).replace(/"/g, '""') + '"'; }
  function hex(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += (u8[i] < 16 ? '0' : '') + u8[i].toString(16); return s; }
  function unhex(s) { var o = new Uint8Array(s.length / 2); for (var i = 0; i < o.length; i++) o[i] = parseInt(s.substr(2 * i, 2), 16); return o; }
  function eq(a, b) { return a.length === b.length && (function () { for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; })(); }

  // ── preflight: header + schema read by sqlite_pages.js, NO WASM. -> { ok:true, info } | { ok:false, reason, ... } ──
  function tableTail(s) { var i = s.lastIndexOf(')'); return i < 0 ? '' : s.slice(i + 1); }       // the table options after the closing parenthesis: WITHOUT ROWID, STRICT
  function indexHasExpr(s) {   // an index term that is not a plain column name (optionally COLLATE / ASC / DESC) is an expression
    var a = s.indexOf('('); if (a < 0) return false; var depth = 0, i = a, inS = null, terms = [], cur = '';
    for (; i < s.length; i++) { var c = s[i]; if (inS) { cur += c; if (c === inS) inS = null; continue; } if (c === '"' || c === "'" || c === '`') { inS = c; cur += c; continue; } if (c === '(') { depth++; if (depth > 1) cur += c; continue; } if (c === ')') { depth--; if (depth === 0) { terms.push(cur); break; } cur += c; continue; } if (c === ',' && depth === 1) { terms.push(cur); cur = ''; continue; } cur += c; }
    return terms.some(function (t) { return !/^\s*("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_][\w$]*)(\s+collate\s+[\w"]+)?(\s+(asc|desc))?\s*$/i.test(t); });
  }
  function features(sc) {
    var f = { tables: 0, indexes: 0, views: 0, triggers: 0, withoutRowid: 0, strict: 0, virtual: 0, virtualModules: [], shadow: 0, generated: 0, foreignKeys: 0, autoincrement: 0, partialIndexes: 0, exprIndexes: 0, uniqueIndexes: 0, tablesWithTriggers: {} };
    var vt = {};
    sc.forEach(function (r) {
      var s = r.sql || '';
      if (r.type === 'table') {
        f.tables++;
        if (/^\s*create\s+virtual\s+table/i.test(s)) { f.virtual++; var m = /using\s+([A-Za-z0-9_]+)/i.exec(s); if (m) { var mod = m[1].toLowerCase(); vt[r.name] = mod; if (f.virtualModules.indexOf(mod) < 0) f.virtualModules.push(mod); } return; }
        var tail = tableTail(s);
        if (/without\s+rowid/i.test(tail)) f.withoutRowid++;
        if (/\bstrict\b/i.test(tail)) f.strict++;
        if (/\bgenerated\s+always\b/i.test(s) || /\)\s*(stored|virtual)\b/i.test(s)) f.generated++;
        if (/\breferences\b/i.test(s)) f.foreignKeys++;
        if (/\bautoincrement\b/i.test(s)) f.autoincrement++;
      } else if (r.type === 'index' && r.sql) { f.indexes++; if (/\bwhere\b/i.test(s)) f.partialIndexes++; if (/\bunique\b/i.test(s)) f.uniqueIndexes++; if (indexHasExpr(s)) f.exprIndexes++; }
      else if (r.type === 'view') f.views++;
      else if (r.type === 'trigger') { f.triggers++; f.tablesWithTriggers[r.tbl_name] = 1; }
    });
    sc.forEach(function (r) { if (r.type !== 'table' || vt[r.name]) return; Object.keys(vt).forEach(function (v) { if (r.name.indexOf(v + '_') === 0 && /^(content|data|idx|docsize|config|segments|segdir|stat|node|rowid|parent)$/.test(r.name.slice(v.length + 1))) f.shadow++; }); });
    f.tablesWithTriggers = Object.keys(f.tablesWithTriggers).length;
    return f;
  }
  function preflight(bytes, opts) {
    opts = opts || {};
    try {
      var h = P.header(bytes);
      if (!h.ok) throw Refusal(h.reason);
      if (bytes.length > (opts.maxBytes || MAX_BYTES)) throw Refusal('too-large');
      if (opts.sidecars && opts.sidecars.some(function (n) { return /-journal$/.test(n); })) throw Refusal('journal-present');
      if (opts.sidecars && opts.sidecars.some(function (n) { return /-wal$/.test(n); })) throw Refusal('wal-present');
      if (h.schemaFormat > 4) throw Refusal('needs-newer-sqlite', 'schema format ' + h.schemaFormat);
      var d = P.Doc(bytes), sc = P.schema(d);
      return { ok: true, header: h, schema: sc, features: features(sc) };
    } catch (e) { var r = refusalOf(e); if (r) return r; throw e; }
  }

  // ── value codec ──  JS value -> SQL expression + params (an int is bound as text and CAST, so 64-bit ints are exact; sql.js binds a JS number past 2^31 as a double)
  function vexpr(v) {
    if (v === null || v === undefined) return { sql: 'NULL', p: [] };
    if (v instanceof Uint8Array) return { sql: '?', p: [v] };
    if (typeof v === 'string') return { sql: '?', p: [v] };
    if (typeof v === 'number') { if (!isFinite(v)) throw Refusal('bad-value', 'not finite'); return Number.isInteger(v) && Math.abs(v) <= MAX_SAFE ? { sql: 'CAST(? AS INTEGER)', p: [String(v)] } : { sql: 'CAST(? AS REAL)', p: [v] }; }
    if (typeof v === 'object' && v.real !== undefined) { if (typeof v.real !== 'number' || !isFinite(v.real)) throw Refusal('bad-value', 'real'); return { sql: 'CAST(? AS REAL)', p: [v.real] }; }
    if (typeof v === 'object' && v.int !== undefined) { if (!/^-?\d{1,19}$/.test(String(v.int))) throw Refusal('bad-value', 'int'); return { sql: 'CAST(? AS INTEGER)', p: [String(v.int)] }; }
    throw Refusal('bad-value', typeof v);
  }
  // stored cell -> history cell {v,f}: int -> v number; real -> f:'real'; blob -> f:'blob' v hex; text -> v string (the empty text is f:'empty-text'); NULL -> null.  The codec is a bijection (decodeCell).
  function encodeCell(t, v) {
    if (t === 'null') return null;
    if (t === 'integer') { var n = Number(v); return Math.abs(n) <= MAX_SAFE ? { v: n, f: null } : { v: String(v), f: 'int' }; }
    if (t === 'real') return { v: isFinite(v) ? v : (v > 0 ? 'Inf' : '-Inf'), f: 'real' };
    if (t === 'blob') return { v: String(v), f: 'blob' };
    return v === '' ? { v: null, f: 'empty-text' } : { v: v, f: null };
  }
  function decodeCell(c) {
    if (c == null) return null;
    if (c.f === 'real') return { real: c.v === 'Inf' ? Infinity : c.v === '-Inf' ? -Infinity : c.v };
    if (c.f === 'blob') return unhex(c.v);
    if (c.f === 'int') return { int: c.v };
    if (c.f === 'empty-text') return '';
    return c.v;
  }
  function cellAddr(pk, col) { return JSON.stringify(pk) + ':' + col; }
  function parseAddr(a) {   // `<pk json array>:<column>` -> { pk, col }; the JSON array is scanned string-aware, so a ':' inside a key or a column name cannot confuse it
    var i = 0, depth = 0, inS = false; if (a[0] !== '[') throw new Error('bad address');
    for (; i < a.length; i++) { var c = a[i]; if (inS) { if (c === '\\') i++; else if (c === '"') inS = false; } else if (c === '"') inS = true; else if (c === '[') depth++; else if (c === ']' && --depth === 0) break; }
    return { pk: JSON.parse(a.slice(0, i + 1)), col: a.slice(i + 2) };
  }

  // ── page-level undo: the ORIGINAL bytes of every page an edit changed (and the original size) ──
  function makeUndo(orig, edited) {
    var d = P.diff(orig, edited); if (d.pageSizeChanged || d.error) return { whole: new Uint8Array(orig) };
    var ps = d.pageSize, pages = {}; d.changed.concat(d.removed).forEach(function (p) { pages[p] = new Uint8Array(orig.subarray((p - 1) * ps, p * ps)); });
    return { pageSize: ps, origBytes: orig.length, pages: pages, changed: d.changed.length, removed: d.removed.length, added: d.added.length };
  }
  function applyUndo(edited, u) {
    if (u.whole) return new Uint8Array(u.whole);
    var out = new Uint8Array(u.origBytes); out.set(edited.subarray(0, Math.min(edited.length, u.origBytes)));
    Object.keys(u.pages).forEach(function (p) { out.set(u.pages[p], (Number(p) - 1) * u.pageSize); });
    return out;
  }

  function classify(e) {   // a sql.js error -> a named refusal (a refusal is a designed outcome); anything else stays an error
    if (e && e.refusal) return e;
    var m = String(e && e.message || e);
    if (/constraint failed|UNIQUE|NOT NULL|CHECK constraint|FOREIGN KEY|datatype mismatch|cannot store .* value in .* column/i.test(m)) return Refusal('constraint-failed', m);
    if (/no such (collation|function|module)|unknown or unsupported join type|no such tokenizer|unable to use function/i.test(m)) return Refusal('missing-extension', m);
    if (/near "(STRICT|AS)"|unsupported file format|unknown table option|malformed database schema|missing datatype/i.test(m)) return Refusal('needs-newer-sqlite', m);
    if (/cannot modify .* because it is a generated column|generated column/i.test(m)) return Refusal('generated-column-edit', m);
    return Refusal('sql-error', m);
  }

  // ── the session ──
  async function open(SQL, bytes, opts) {
    opts = opts || {};
    var pre = preflight(bytes, opts); if (!pre.ok) return pre;
    var S = { SQL: SQL, orig: bytes, pre: pre, opts: opts, undo: [], verified: false, SH: opts.SheetHistory || (typeof module !== 'undefined' && module.exports ? require('../erp/sheet_history.js') : global.SheetHistory) };
    var copy = opts.noCopyForMutant ? bytes : new Uint8Array(bytes);     // sql.js keeps the array it is given as the file and writes into it: the caller's bytes must never be that array
    S.db = new SQL.Database(copy);
    try { S.db.exec('select count(*) from sqlite_schema'); } catch (e) { var r = refusalOf(classify(e)); try { S.db.close(); } catch (x) { /* ignore */ } return r; }
    pragmas(S); S.tables = {};
    return S;
  }
  function pragmas(S) { S.db.run('PRAGMA foreign_keys=ON'); if (S.opts.secureDelete) S.db.run('PRAGMA secure_delete=ON'); }
  function bytesNow(S) { var out = S.db.export(); pragmas(S); return out; }   // export() closes and reopens the connection: pragmas are set again

  function schemaRows(S) { var r = S.db.exec('SELECT type, name, tbl_name, rootpage, sql FROM sqlite_schema'); return r.length ? r[0].values.map(function (x) { return { type: x[0], name: x[1], tbl_name: x[2], rootpage: x[3], sql: x[4] }; }) : []; }
  var SHADOW = /^(content|data|idx|docsize|config|segments|segdir|stat|node|rowid|parent)$/;
  function tableInfo(S, name) {
    if (S.tables[name]) return S.tables[name];
    var sc = schemaRows(S), row = sc.filter(function (r) { return r.type === 'table' && r.name === name; })[0];
    if (!row) throw sc.some(function (r) { return r.type === 'view' && r.name === name; }) ? Refusal('view-edit') : Refusal('no-such-table', name);
    if (/^sqlite_/.test(name)) throw Refusal('internal-table', name);
    if (/^\s*create\s+virtual\s+table/i.test(row.sql || '')) throw Refusal('virtual-table-edit', name);
    sc.forEach(function (v) { if (v.type === 'table' && /^\s*create\s+virtual\s+table/i.test(v.sql || '') && name.indexOf(v.name + '_') === 0 && SHADOW.test(name.slice(v.name.length + 1))) throw Refusal('virtual-table-edit', name + ' (behind ' + v.name + ')'); });
    var xi = S.db.exec('PRAGMA table_xinfo(' + q(name) + ')')[0], cols = [], pk = [];
    xi.values.forEach(function (c) { var col = { name: c[1], type: c[2], notnull: c[3], pk: c[5], hidden: c[6] }; cols.push(col); if (c[5]) pk[c[5] - 1] = c[1]; });
    var wr = /without\s+rowid/i.test(tableTail(row.sql || ''));
    var t = { name: name, cols: cols, pk: pk.filter(Boolean), withoutRowid: wr, sql: row.sql, hasTriggers: sc.some(function (r) { return r.type === 'trigger' && r.tbl_name === name; }), root: row.rootpage };
    t.byName = {}; cols.forEach(function (c) { t.byName[c.name] = c; });
    t.genCols = cols.filter(function (c) { return c.hidden === 2 || c.hidden === 3; }).map(function (c) { return c.name; });
    t.useRowid = !t.pk.length && !wr;     // an INTEGER PRIMARY KEY is a declared pk (the rowid alias); no pk at all -> key by rowid
    S.tables[name] = t; return t;
  }
  function keyWhere(t, key) {
    var cols, vals;
    if (t.useRowid) { if (!key || key.rowid === undefined) throw Refusal('bad-key', 'this table has no primary key: key by {rowid}'); cols = ['rowid']; vals = [key.rowid]; }
    else { cols = t.pk; vals = cols.map(function (c) { if (!key || !(c in key)) throw Refusal('bad-key', 'missing ' + c); var k = key[c]; return k && typeof k === 'object' && !(k instanceof Uint8Array) ? (k.real !== undefined ? k.real : k.int !== undefined ? String(k.int) : k) : k; }); }
    return { sql: cols.map(function (c) { return (c === 'rowid' ? 'rowid' : q(c)) + ' = ?'; }).join(' AND '), p: vals, cols: cols };
  }
  function pkOfRow(t, key) { return t.useRowid ? ['rowid', key.rowid] : t.pk.map(function (c) { return key[c]; }); }
  function readRow(S, t, where) {   // -> { cols: {name:{t,v}}, } or null.  Generated columns are derived, not recorded.
    var names = t.cols.filter(function (c) { return c.hidden === 0; }).map(function (c) { return c.name; });
    var sel = names.map(function (n) { return 'typeof(' + q(n) + "), CASE typeof(" + q(n) + ") WHEN 'blob' THEN hex(" + q(n) + ") WHEN 'integer' THEN CAST(" + q(n) + ' AS TEXT) ELSE ' + q(n) + ' END'; }).join(', ');
    var st = S.db.prepare('SELECT ' + sel + ' FROM ' + q(t.name) + ' WHERE ' + where.sql); st.bind(where.p);
    var out = null; if (st.step()) { var v = st.get(); out = {}; names.forEach(function (n, i) { out[n] = { t: v[2 * i], v: v[2 * i + 1] }; }); } st.free(); return out;
  }
  function cellsOf(t, row, key) {   // a row -> its history cells {addr: {v,f}} incl. the row marker
    var o = {}, pk = pkOfRow(t, key); if (!row) return o;
    o[cellAddr(pk, ROWCOL)] = { v: 1, f: null };
    Object.keys(row).forEach(function (n) { var c = encodeCell(row[n].t, row[n].v); if (c) o[cellAddr(pk, n)] = c; });
    return o;
  }
  function keyFromRow(t, row, rowid) {
    if (t.useRowid) return { rowid: rowid };
    var k = {}; t.pk.forEach(function (c) { k[c] = row[c].t === 'integer' ? Number(row[c].v) : row[c].t === 'blob' ? unhex(row[c].v) : row[c].v; }); return k;
  }

  // edit(S, ops, {actor, at, history}) -> { ok, ... } | refusal.  ops: {op:'set', table, key, col, value} | {op:'insert', table, row} | {op:'delete', table, key}.  ONE transaction; on any refusal nothing is changed.
  async function edit(S, ops, o) {
    o = o || {}; var before = bytesNow(S), snap = {}, pre = {}, post = {}, results = [], useHist = (o.history !== undefined ? o.history : S.opts.history) === true && !!S.SH;
    try {
      S.db.run('BEGIN');
      for (var i = 0; i < ops.length; i++) {
        var op = ops[i], t = tableInfo(S, op.table), w, rid, row0, row1, key;
        pre[op.table] = pre[op.table] || {}; post[op.table] = post[op.table] || {};
        if (op.op === 'set') {
          if (!t.byName[op.col]) throw Refusal('no-such-column', op.col);
          if (t.genCols.indexOf(op.col) >= 0) throw Refusal('generated-column-edit', op.col);
          w = keyWhere(t, op.key); row0 = readRow(S, t, w); if (!row0) throw Refusal('no-such-row');
          var e = vexpr(op.value); S.db.run('UPDATE ' + q(t.name) + ' SET ' + q(op.col) + ' = ' + e.sql + ' WHERE ' + w.sql, e.p.concat(w.p));
          if (S.db.getRowsModified() !== 1) throw Refusal('bad-key', 'matched ' + S.db.getRowsModified() + ' rows');
          key = op.key; row1 = readRow(S, t, w);
        } else if (op.op === 'insert') {
          var names = Object.keys(op.row || {}); names.forEach(function (n) { if (n === 'rowid' && t.useRowid) return; if (!t.byName[n]) throw Refusal('no-such-column', n); if (t.genCols.indexOf(n) >= 0) throw Refusal('generated-column-edit', n); });
          var ex = names.map(function (n) { return vexpr(op.row[n]); }), params = []; ex.forEach(function (x) { params = params.concat(x.p); });
          S.db.run(names.length ? 'INSERT INTO ' + q(t.name) + '(' + names.map(q).join(',') + ') VALUES (' + ex.map(function (x) { return x.sql; }).join(',') + ')' : 'INSERT INTO ' + q(t.name) + ' DEFAULT VALUES', params);
          rid = S.db.exec('SELECT last_insert_rowid()')[0].values[0][0]; row0 = null;
          var rw = t.withoutRowid ? { sql: t.pk.map(function (c) { return q(c) + ' = ?'; }).join(' AND '), p: t.pk.map(function (c) { return op.row[c]; }) } : { sql: 'rowid = ?', p: [rid] };
          row1 = readRow(S, t, rw); w = rw; key = keyFromRow(t, row1, rid);
          if (!row1) throw Refusal('sql-error', 'inserted row not found');
        } else if (op.op === 'delete') {
          w = keyWhere(t, op.key); row0 = readRow(S, t, w); if (!row0) throw Refusal('no-such-row');
          S.db.run('DELETE FROM ' + q(t.name) + ' WHERE ' + w.sql, w.p); if (S.db.getRowsModified() < 1) throw Refusal('bad-key', 'deleted 0 rows'); row1 = null; key = op.key;
        } else throw Refusal('bad-value', 'op ' + op.op);
        var c0 = cellsOf(t, row0, key), c1 = cellsOf(t, row1, key);
        Object.keys(c0).forEach(function (a) { if (!(a in pre[op.table])) pre[op.table][a] = c0[a]; }); Object.keys(c1).forEach(function (a) { if (!(a in pre[op.table]) && !(a in c0)) pre[op.table][a] = null; });
        Object.keys(c0).forEach(function (a) { if (!(a in c1)) c1[a] = null; });
        Object.keys(c1).forEach(function (a) { post[op.table][a] = c1[a]; });
        results.push({ op: op.op, table: op.table, key: key, rowid: op.op === 'insert' && !t.withoutRowid ? rid : undefined });
      }
      var entry = null;
      if (useHist) {
        var hist = S.verified ? readHistory(S) : await history(S); S.verified = hist.ok; if (hist.ok) {
          var ps = {}, ns = {}; Object.keys(post).forEach(function (tb) { ps[tb] = {}; ns[tb] = {}; Object.keys(post[tb]).forEach(function (a) { ps[tb][a] = pre[tb][a] === undefined ? null : pre[tb][a]; ns[tb][a] = post[tb][a]; }); });
          var rec = await S.SH.record(hist.entries, ps, ns, o.actor, o.at, o.meta);
          if (rec.verdict === 'RECORDED') { appendLine(S, rec.entry.seq, rec.line); entry = rec.entry; }
        } else results.historyNotRecorded = hist.why;
      }
      S.db.run('COMMIT');
    } catch (e) {
      try { S.db.run('ROLLBACK'); } catch (x) { /* none open */ }
      var c = classify(e); if (!c.refusal) throw c; var rf = refusalOf(c); rf.unchangedBytes = eq(bytesNow(S), before); return rf;
    }
    var after = bytesNow(S), u = makeUndo(before, after); S.undo.push(u);
    var d = P.diff(before, after);
    return { ok: true, results: results, entry: entry, bytes: after, pages: { changed: d.changed, added: d.added, removed: d.removed, header: d.header, page1BodyChanged: d.page1BodyChanged }, undoBytes: undoSize(u), historyNotRecorded: results.historyNotRecorded };
  }
  function undoSize(u) { return u.whole ? u.whole.length : Object.keys(u.pages).length * u.pageSize; }

  // undo(S) -> bytes of the previous state: the changed pages are put back (sha256 of the original when every edit is undone). The connection is re-opened on them.
  function undo(S) {
    var u = S.undo.pop(); if (!u) return null; var cur = S.db.export(), prev = applyUndo(cur, u);
    try { S.db.close(); } catch (x) { /* ignore */ } S.db = new S.SQL.Database(new Uint8Array(prev)); pragmas(S); S.tables = {}; S.verified = false; return prev;
  }
  function bytes(S) { return bytesNow(S); }

  // ── history table ──
  function hasHist(S) { return S.db.exec("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='" + HIST + "'").length > 0; }
  function readHistory(S) {   // -> { ok, entries, lines, exists, why }; a history that does not verify is reported, never continued
    if (!hasHist(S)) return { ok: true, entries: [], lines: [], exists: false };
    var r = S.db.exec('SELECT seq, line FROM ' + HIST + ' ORDER BY seq'), lines = r.length ? r[0].values.map(function (x) { return x[1]; }) : [], entries;
    try { entries = lines.map(function (l) { return JSON.parse(l); }); } catch (e) { return { ok: false, exists: true, lines: lines, why: 'unparseable line' }; }
    return { ok: true, exists: true, entries: entries, lines: lines, pending: true };
  }
  async function history(S) {   // verified read
    var h = readHistory(S); if (!h.ok || !h.entries.length) return h;
    var v = await S.SH.verify(h.lines); if (!v.ok) return { ok: false, exists: true, lines: h.lines, why: 'entry ' + v.brokenAt + ': ' + v.why, verify: v };
    h.verify = v; return h;
  }
  function appendLine(S, seq, line) {
    if (!hasHist(S)) S.db.run('CREATE TABLE ' + HIST + '(seq INTEGER PRIMARY KEY, line TEXT NOT NULL)');
    S.db.run('INSERT INTO ' + HIST + '(seq, line) VALUES (?, ?)', [seq, line]);
  }
  // a verified read is done once before the first recorded edit of a session that opened a file carrying a history
  async function verifyBeforeRecording(S) { var h = await history(S); S.histOk = h.ok; return h; }

  // rewind(S, n, {actor, at}) -> ONE new edit that restores every row cell touched after entry n to its value then (nothing is deleted: the earlier lines stay)
  async function rewind(S, n, o) {
    var h = await history(S); if (!h.ok) return { ok: false, reason: 'history-not-verified', detail: h.why };
    var idx = n === 0 ? -1 : h.entries.findIndex(function (e) { return e.seq === n; });
    if ((n !== 0 && idx < 0) || (n === 0 && h.entries[0] && h.entries[0].meta && h.entries[0].meta.checkpoint)) return { ok: false, reason: 'rewind-point-squashed', detail: 'entry ' + n + ' was squashed into a checkpoint' };
    var then = {};   // the value of every cell touched after entry n AS OF entry n = the `before` of the first later op on it (the chain is consistent, so that is exactly the state right after entry n)
    h.entries.slice(idx + 1).forEach(function (e) { e.payload.ops.forEach(function (op) { var T = then[op.sheet] = then[op.sheet] || {}; if (!(op.cell in T)) T[op.cell] = op.before; }); });
    var ops = [];
    for (var tb in then) {
      var t = tableInfo(S, tb), rows = {};
      Object.keys(then[tb]).forEach(function (a) { var pa = parseAddr(a), k = JSON.stringify(pa.pk); (rows[k] = rows[k] || { pk: pa.pk, cols: [] }).cols.push(pa.col); });
      Object.keys(rows).forEach(function (k) {
        var R = rows[k], key = {}; if (R.pk[0] === 'rowid') key.rowid = R.pk[1]; else t.pk.forEach(function (c, i) { key[c] = R.pk[i]; });
        var markerTouched = R.cols.indexOf(ROWCOL) >= 0, w = keyWhere(t, key), cur = readRow(S, t, w), want = markerTouched ? !!then[tb][cellAddr(R.pk, ROWCOL)] : !!cur;
        if (!want && cur) ops.push({ op: 'delete', table: tb, key: key });
        else if (want && !cur) { var row = {}; R.cols.forEach(function (c) { if (c !== ROWCOL) row[c] = decodeCell(then[tb][cellAddr(R.pk, c)]); }); t.cols.forEach(function (c) { if (c.hidden === 0 && !(c.name in row)) row[c.name] = null; }); if (t.useRowid) row.rowid = R.pk[1]; ops.push({ op: 'insert', table: tb, row: row }); }
        else if (want && cur) R.cols.forEach(function (c) { if (c === ROWCOL) return; var wc = then[tb][cellAddr(R.pk, c)], now = encodeCell(cur[c].t, cur[c].v); if (JSON.stringify(wc || null) !== JSON.stringify(now)) ops.push({ op: 'set', table: tb, key: key, col: c, value: decodeCell(wc || null) }); });
      });
    }
    if (!ops.length) return { ok: true, noop: true };
    return edit(S, ops, { actor: o && o.actor, at: o && o.at, history: true, meta: { rewind: { to: n } } });
  }

  // checkpoint(S, k, actor, at): the first k entries become ONE entry (SheetHistory.checkpoint); the table is rewritten with secure_delete ON so the squashed lines are not left in free space; the file does not shrink until compact()
  async function checkpoint(S, k, actor, at) {
    var h = await history(S); if (!h.ok) return { ok: false, reason: 'history-not-verified', detail: h.why };
    var cp = await S.SH.checkpoint(h.entries, k, actor, at); if (cp.verdict !== 'RECORDED') return { ok: false, reason: 'checkpoint-refused', detail: cp.why };
    var before = bytesNow(S);
    S.db.run('PRAGMA secure_delete=ON'); S.db.run('BEGIN'); S.db.run('DELETE FROM ' + HIST); cp.history.forEach(function (e) { S.db.run('INSERT INTO ' + HIST + '(seq, line) VALUES (?, ?)', [e.seq, JSON.stringify(e)]); }); S.db.run('COMMIT');
    var after = bytesNow(S); S.undo.push(makeUndo(before, after)); S.verified = false; var d = P.diff(before, after);
    return { ok: true, before: cp.before, after: cp.after, bytes: after, pages: { changed: d.changed.length, added: d.added.length } };
  }
  // compact(S): VACUUM - ONE rewrite of the whole file (all-or-nothing); frees space and drops every leftover in free space
  function compact(S) { var before = bytesNow(S); try { S.db.run('VACUUM'); } catch (e) { var r = refusalOf(classify(e)); if (r) return r; throw e; } var after = bytesNow(S); S.undo.push(makeUndo(before, after)); return { ok: true, bytesBefore: before.length, bytesAfter: after.length, bytes: after }; }
  // cleanCopy(S): a NEW file without the history table and without leftovers: DROP TABLE + VACUUM on a copy; the open session is unchanged
  async function cleanCopy(S) {
    var c = new S.SQL.Database(new Uint8Array(bytesNow(S)));
    try { c.run('DROP TABLE IF EXISTS ' + HIST); c.run('VACUUM'); var out = c.export(); return { ok: true, bytes: out }; } catch (e) { var r = refusalOf(classify(e)); if (r) return r; throw e; } finally { c.close(); }
  }
  function explain(S, sql) { var r = S.db.exec('EXPLAIN QUERY PLAN ' + sql); return r.length ? r[0].values.map(function (x) { return { id: x[0], parent: x[1], detail: x[3] }; }) : []; }
  function close(S) { try { S.db.close(); } catch (e) { /* ignore */ } }

  var api = { MAX_BYTES: MAX_BYTES, HIST: HIST, ROWCOL: ROWCOL, REFUSALS: SPEC, preflight: preflight, features: features, open: open, edit: edit, undo: undo, bytes: bytes, history: history, readHistory: readHistory, rewind: rewind, checkpoint: checkpoint,
    compact: compact, cleanCopy: cleanCopy, explain: explain, close: close, tableInfo: tableInfo, makeUndo: makeUndo, applyUndo: applyUndo, cellAddr: cellAddr, parseAddr: parseAddr, encodeCell: encodeCell, decodeCell: decodeCell, Refusal: Refusal, verifyBeforeRecording: verifyBeforeRecording };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else global.SqliteEdit = api;
})(typeof window !== 'undefined' ? window : this);
