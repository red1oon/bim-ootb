#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — ORACLE of W-G11-NOTNULL row N10 (bim-compiler prompts/SQLiteIDEMPIERE.md §G11). Records tests/fixtures/legacy_completion.json from the RUNNING legacy (read-only): what its own document actions left on
//   the documents they moved. Only documents the stock database does not hold and that were last changed after it was installed: the stock's demo documents were loaded, not completed. Read the §COMPLETION_ORACLE lines.
// docs: table -> DocStatus -> column -> { value: count }. children: table -> { parent, states: DocStatus of the parent -> { Processed: count } }. The tables come from AD_Table / AD_Column.
// Run: node erp/tests/oracle_legacy_completion.js [pilot database] [stock database] [since]
'use strict';
const cp = require('child_process'), fs = require('fs'), path = require('path'), PILOT = process.argv[2] || 'idempiere_pilot', STOCK = process.argv[3] || 'idempiere', SINCE = process.argv[4] || '2026-01-01';
const q = (db, sql) => JSON.parse(cp.execFileSync('docker', ['exec', 'postgres', 'psql', '-X', '-q', '-At', '-U', 'adempiere', '-d', db, '-c', "select coalesce(json_agg(x),'[]') from (" + sql + ') x'], { encoding: 'utf8', maxBuffer: 1 << 29 }));
const cols = {}; q(PILOT, "select c.table_name t, c.column_name c from information_schema.columns c join information_schema.tables i using (table_schema, table_name) where c.table_schema='adempiere' and i.table_type='BASE TABLE'").forEach(r => (cols[r.t] = cols[r.t] || new Set()).add(r.c));
const isDoc = t => cols[t] && cols[t].has('docstatus') && cols[t].has('processed') && cols[t].has(t + '_id'), docs = {}, children = {}, WANT = ['processed', 'isapproved', 'docaction'];
const fresh = (t, a) => a + ".updated>='" + SINCE + "' and " + a + '.' + t + '_id<>all(array[' + (q(STOCK, 'select ' + t + '_id i from adempiere.' + t).map(r => r.i).join(',') || '-1') + '])', bump = (o, v, n) => { v = v === null ? '(null)' : v; o[v] = (o[v] || 0) + n; };
let nd = 0, nc = 0;
Object.keys(cols).filter(isDoc).sort().forEach(t => { const w = WANT.filter(c => cols[t].has(c)), rs = q(PILOT, 'select d.docstatus s,' + w.map(c => 'd.' + c).join(',') + ',count(*) n from adempiere.' + t + ' d where ' + fresh(t, 'd') + ' group by ' + ['1'].concat(w.map((c, i) => i + 2)).join(',')); if (!rs.length) return;
  docs[t] = {}; rs.forEach(r => { const S = docs[t][r.s] = docs[t][r.s] || {}; nd += r.n; w.forEach(c => bump(S[c] = S[c] || {}, r[c], r.n)); }); });
q(PILOT, "select distinct lower(t.tablename) t, lower(c.columnname) c from adempiere.ad_table t join adempiere.ad_column c using (ad_table_id) where c.isparent='Y' and c.columnname ilike '%\\_ID' order by 1,2").forEach(r => { const p = r.c.slice(0, -3); if (r.t === p || !docs[p] || !cols[r.t] || isDoc(r.t) || !cols[r.t].has('processed') || !cols[r.t].has(r.c)) return;
  const rs = q(PILOT, 'select d.docstatus s, l.processed v, count(*) n from adempiere.' + r.t + ' l join adempiere.' + p + ' d on d.' + p + '_id=l.' + p + '_id where ' + fresh(p, 'd') + ' group by 1,2'); if (!rs.length) return; const C = children[r.t] = { parent: p, states: {} }; rs.forEach(x => { nc += x.n; bump(C.states[x.s] = C.states[x.s] || {}, x.v, x.n); }); });
fs.writeFileSync(path.join(__dirname, 'fixtures', 'legacy_completion.json'), JSON.stringify({ source: 'legacy pilot `' + PILOT + '`, documents not in `' + STOCK + '`, updated since ' + SINCE, recorded: new Date().toISOString().slice(0, 10), docs: docs, children: children }, null, 1).replace(/\n {3,}/g, ' ') + '\n');
['CO', 'CL', 'RE', 'VO'].forEach(s => { const Y = [], N = []; Object.keys(docs).forEach(t => { const x = docs[t][s]; if (x) (Object.keys(x.processed).join() === 'Y' ? Y : N).push(t + ' ' + JSON.stringify(x.processed)); }); console.log('§COMPLETION_ORACLE state=' + s + ' tables where every document is Processed=Y: ' + Y.length + ', others: ' + (N.join('; ') || 'none')); });
console.log('§COMPLETION_ORACLE documents=' + nd + ' tables=' + Object.keys(docs).length + ' child_rows=' + nc + ' child_tables=' + Object.keys(children).length);
