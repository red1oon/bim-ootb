// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// pg_view_sql.js - ONE translator of a legacy Postgres VIEW definition into SQLite (bim-compiler prompts/ERP_FRIENDLY_OPS_LENS.md §24).
//   Used by the core view generator (patches/build_views_patch.py calls it through node) and by Pack In for a plugin's CREATE VIEW statements, so core and
//   plugin views are translated by the same rules: PG casts stripped (SQLite is dynamically typed), = ANY(ARRAY[..]) -> IN (..), <> ALL(ARRAY[..]) -> NOT IN (..),
//   ' / ' -> ' * 1.0 / ' (PG numeric division is exact; SQLite divides two whole numbers as INTEGERS), the 'adempiere.' schema prefix dropped (one schema here), sum(..) -> round(sum(..), 10), one FULL JOIN -> two left joins.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PgViewSql = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TYPES = '(?:character varying|timestamp without time zone|timestamp with time zone|bpchar|numeric|text|integer|bigint|smallint|date|char)';
  var CAST = new RegExp('::' + TYPES + '(?:\\(\\d+(?:,\\s*\\d+)?\\))?(?:\\[\\])?', 'g');
  var ARR = '\\(\\s*(?:\\(ARRAY\\[([\\s\\S]*?)\\]\\)|ARRAY\\[([\\s\\S]*?)\\])\\s*\\)';
  // translate(body): the build_views_patch.translate rules, in the same order
  function translate(sql) {
    var s = String(sql).replace(CAST, '');
    s = s.replace(new RegExp('=\\s*ANY\\s*' + ARR, 'g'), function (m, a, b) { return 'IN (' + (a || b) + ')'; });
    s = s.replace(new RegExp('<>\\s*ALL\\s*' + ARR, 'g'), function (m, a, b) { return 'NOT IN (' + (a || b) + ')'; });
    return fullJoin(exactSums(s.split(' / ').join(' * 1.0 / ')));
  }
  // the SQLite of the page has no FULL JOIN: the one in a plain SELECT becomes the left join, and with it the right side's rows that found no partner. Any other shape is left alone (it then fails by name)
  function fullJoin(s) {
    var m = s.match(/\bFULL JOIN\b/g), re = /(\w+) (\w+)(\s+)FULL JOIN (\w+) (\w+) ON/; if (!m || m.length !== 1 || !re.test(s) || /\b(UNION|GROUP BY|ORDER BY|WHERE)\b/.test(s)) return s;
    return s.replace('FULL JOIN', 'LEFT JOIN') + ' UNION ALL ' + s.replace(re, function (_, t, a, w, u, b) { return u + ' ' + b + w + 'LEFT JOIN ' + t + ' ' + a + ' ON'; }) + ' WHERE ' + re.exec(s)[2] + '.rowid IS NULL';
  }
  // PostgreSQL adds NUMERIC exactly; SQLite adds doubles, so a debit total less an equal credit total came out as 1.7e-13 and a view's "= 0" test missed it: each sum(..) is rounded to 10 decimals, past any
  //   amount, rate or cost the dictionary stores (a sum() used as a window function or with FILTER is left as it is)
  function exactSums(s) {
    var out = '', re = /\bsum\(/gi, at = 0, m;
    while ((m = re.exec(s))) {
      var i = m.index + m[0].length, d = 1; while (i < s.length && d) { if (s[i] === '(') d++; else if (s[i] === ')') d--; i++; }
      if (d || /^\s*(OVER|FILTER)\b/i.test(s.slice(i))) continue;
      out += s.slice(at, m.index) + 'round(' + s.slice(m.index, i) + ', 10)'; at = i; re.lastIndex = i;
    }
    return out + s.slice(at);
  }
  function unschema(s) { return String(s).replace(/\badempiere\./gi, ''); }
  // statements(text): a legacy SQLStatement that defines views ("DROP VIEW ..; CREATE OR REPLACE VIEW .. AS ..; ALTER TABLE .. OWNER TO ..") split into
  //   [{ kind: 'drop'|'create'|'pgonly', name, sql }] with the SQLite form in sql (pgonly = Postgres catalog housekeeping with no SQLite meaning: OWNER, GRANT, COMMENT).
  function statements(text) {
    return String(text).split(/;\s*\n/).map(function (p) { return p.trim().replace(/;\s*$/, ''); }).filter(Boolean).map(function (p) {
      var c = /^CREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+(?:\w+\.)?(\w+)\s+AS\s+([\s\S]*)$/i.exec(p);
      if (c) return { kind: 'create', name: c[1].toLowerCase(), sql: 'CREATE VIEW ' + c[1].toLowerCase() + ' AS ' + translate(unschema(c[2])) };
      var d = /^DROP\s+VIEW\s+(IF\s+EXISTS\s+)?(?:\w+\.)?(\w+)/i.exec(p);
      if (d) return { kind: 'drop', name: d[2].toLowerCase(), sql: 'DROP VIEW IF EXISTS ' + d[2].toLowerCase() };
      return { kind: 'pgonly', name: null, sql: p };
    });
  }
  function isViewStatement(text) { return /CREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+(?:\w+\.)?\w+\s+AS/i.test(String(text)); }
  return { translate: translate, unschema: unschema, statements: statements, isViewStatement: isViewStatement };
});
