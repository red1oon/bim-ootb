#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — ORACLE of W-G11-NOTNULL (bim-compiler prompts/SQLiteIDEMPIERE.md §G11). Records tests/fixtures/legacy_notnull.json from legacy's STOCK database (read-only), so the witness needs no database.
//   It does not read the overlay's data file: it boots the kernel with the G11 step switched off, takes every NULL cell of a column legacy declares NOT NULL, and asks legacy for that cell. Read the §NOTNULL_ORACLE lines.
// tables: table -> "column column=DEFAULT ..." (every NOT NULL column, the DEFAULT's text as PostgreSQL prints it, URI-encoded). rows: table -> { key, cells: { column: { key value: legacy's value } } }.
// Run: node erp/tests/oracle_legacy_notnull.js [database]      (default idempiere; docker container `postgres`)
'use strict';
const cp = require('child_process'), fs = require('fs'), path = require('path'), ERP = path.join(__dirname, '..'), DB = process.argv[2] || 'idempiere';
const q = sql => { const o = cp.execFileSync('docker', ['exec', 'postgres', 'psql', '-X', '-q', '-At', '-U', 'adempiere', '-d', DB, '-c', "select coalesce(json_agg(x),'[]') from (" + sql + ') x'], { encoding: 'utf8', maxBuffer: 1 << 29 }); return JSON.parse(o); };
global.window = global.window || {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
(async () => {
  const nn = q("select c.table_name t, c.column_name c, c.data_type y, coalesce(c.column_default,'') d from information_schema.columns c join information_schema.tables i using (table_schema, table_name) where c.table_schema='adempiere' and i.table_type='BASE TABLE' and c.is_nullable='NO' order by 1, c.ordinal_position");
  const pk = {}; q("select t.relname t, a.attname c from pg_index i join pg_class t on t.oid=i.indrelid join pg_namespace n on n.oid=t.relnamespace join pg_attribute a on a.attrelid=t.oid and a.attnum=any(i.indkey) where i.indisprimary and n.nspname='adempiere'").forEach(r => (pk[r.t] = pk[r.t] || []).push(r.c));
  const by = {}, tables = {}; nn.forEach(r => { (by[r.t] = by[r.t] || []).push(r); }); Object.keys(by).forEach(t => { tables[t] = by[t].map(r => r.c + (r.d ? '=' + encodeURIComponent(r.d) : '')).join(' '); });
  const OV = require(path.join(ERP, 'ad_seed_equal_overlay.js')); OV.notNull = () => null;
  const say = console.log; console.log = () => {}; const k = await require(path.join(ERP, 'ws_kernel.js')).load(); console.log = say;
  const rows = {}; let cells = 0, asked = 0, refused = 0;
  const phys = new Set(k.q("SELECT lower(name) AS n FROM sqlite_master WHERE type='table'").map(r => r.n));
  Object.keys(by).filter(t => phys.has(t)).forEach(t => {
    const have = new Set(k.colsOf(t)), cs = by[t].filter(r => have.has(r.c)); if (!cs.length) return;
    const gap = cs.filter(r => k.one('SELECT 1 AS x FROM "' + t + '" WHERE "' + r.c + '" IS NULL LIMIT 1')); if (!gap.length) return;
    const uu = have.has(t + '_uu') ? t + '_uu' : null, key = pk[t] && pk[t].length === 1 && have.has(pk[t][0]) ? pk[t][0] : uu; if (!key) return;
    const ids = Array.from(have).filter(c => /_id$/.test(c)), legCols = new Set(q("select column_name c from information_schema.columns where table_schema='adempiere' and table_name='" + t + "'").map(r => r.c));
    const leg = {}; q('select ' + ids.filter(c => legCols.has(c)).map(c => '"' + c + '"').concat(uu && legCols.has(uu) ? ['"' + uu + '"'] : [], gap.map(r => (/^timestamp/.test(r.y) ? "to_char(\"" + r.c + "\",'YYYY-MM-DD HH24:MI:SS')" : '"' + r.c + '"') + ' as "' + r.c + '"')).filter((c, i, a) => a.indexOf(c) === i).join(',') + ' from adempiere."' + t + '"').forEach(r => { leg[r[key]] = r; });
    k.q('SELECT * FROM "' + t + '" WHERE ' + gap.map(r => '"' + r.c + '" IS NULL').join(' OR ')).forEach(r => {
      asked++; const L = leg[r[key]]; if (!L) return;
      if (!(uu && r[uu] && r[uu] === L[uu]) && ids.some(c => r[c] != null && r[c] !== '' && Number(r[c]) !== Number(L[c]))) { refused++; return; }   // another record under the same number
      const T = rows[t] = rows[t] || { key: key, cells: {} }; gap.forEach(g => { if (r[g.c] == null && L[g.c] != null) { (T.cells[g.c] = T.cells[g.c] || {})[r[key]] = L[g.c]; cells++; } });
    });
  });
  const out = { source: 'legacy stock database `' + DB + '`, information_schema.columns + the same rows', recorded: new Date().toISOString().slice(0, 10), columns: nn.length, tables: tables, rows: rows };
  fs.writeFileSync(path.join(__dirname, 'fixtures', 'legacy_notnull.json'), JSON.stringify(out).replace(/","/g, '",\n"') + '\n');
  console.log('§NOTNULL_ORACLE columns=' + nn.length + ' tables=' + Object.keys(tables).length + ' seed_rows_with_a_null=' + asked + ' same_row_cells=' + cells + ' of tables=' + Object.keys(rows).join(',') + ' another_row_under_the_key=' + refused);
  process.exit(0);
})().catch(e => { console.log('§NOTNULL_ORACLE ERR ' + (e && e.stack || e)); process.exit(1); });
