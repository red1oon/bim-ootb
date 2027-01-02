#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CAPEX-SYSTEM-DEFS (spec prompts/CAPEX_DASHBOARD.md §SYSTEM-DEFS). READ THE LOG: verdict = §CAPEX_SYSDEFS_VERDICT; the exit code alone is not evidence.
// THE ISSUE it proves/disproves: "a tenant other than GardenWorld has no CAPEX dashboard: the tile definitions (PA_MeasureCalc) are GardenWorld rows, and Source A (scoped to the
//   login's client, §LOGIN-CLIENT) reads none of them". The twin kernel DB (erp/tests/dd_common.js) + EVERY CAPEX migration script in name order (as SyncDB / the plugin packs apply
//   them) + a second tenant (17, MYR accounting schema, 1 project). Tiles are computed straight through capex/pa_tiles.js compute (NOT pa_harness: it lends the pilot's rows when a
//   data set lacks them, which would hide this very defect).
// CASES: BEFORE (scripts up to 1.0.8): client 17 -> PA errors "not installed" (the defect, reproduced). AFTER (+ 202612181700_CAPEX-SYSTEM-DEFINITIONS.sql): the 49 calcs at client 0;
//   client 17 -> PA judged > 0, 0 errors, Total Projects = 1 (its own); client 11 -> Total Projects = its own count (unchanged). BREAK=skip leaves the new script out -> FAIL.
// Usage: NODE_PATH=<bim-ootb>/node_modules node capex/tests/witness_capex_system_defs.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), MIGDIR = path.join(ROOT, 'capex/legacy/migration/iD13/postgresql');
const C = require(path.join(ROOT, 'erp/tests/dd_common.js')), MA = require(path.join(ROOT, 'capex/tools/migration_apply.js'));
const A = require('../adapters.js'), T = require('../tiles.js'), PT = require('../pa_tiles.js');
const NEW = '202612181700_CAPEX-SYSTEM-DEFINITIONS.sql', BREAK = process.env.BREAK === 'skip';
let judged = 0, fails = 0; const log = console.log;
const ck = (n, ok, i) => { judged++; if (!ok) fails++; log('  §CAPEX_SYSDEFS ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
(async () => {
  const H = await C.boot(), has = t => !!H.one('SELECT 1 AS x FROM sqlite_master WHERE lower(name)=?', [t]);
  const app = f => MA.apply(fs.readFileSync(path.join(MIGDIR, f), 'utf8'), { file: f, run: s => H.db.run(s), convertSql: H.A.convertSql, log: () => {}, has });
  const all = fs.readdirSync(MIGDIR).filter(f => /_CAPEX-.*\.sql$/.test(f)).sort(), before = all.filter(f => f !== NEW);
  before.forEach(f => { const r = app(f); if (r.failed) log('  §CAPEX_SYSDEFS script ' + f + ' failed=' + r.failed); });
  // the second tenant: client 17, its own MYR accounting schema, one project with one phase
  const MYR = H.one("SELECT c_currency_id AS c FROM c_currency WHERE iso_code='MYR'").c;
  H.db.run('INSERT INTO c_acctschema (c_acctschema_id, ad_client_id, ad_org_id, c_currency_id, name, isactive) VALUES (9917001, 17, 0, ?, ?, ?)', [MYR, 'Tenant 17 MYR', 'Y']);
  H.db.run('INSERT INTO ad_clientinfo (ad_client_id, ad_org_id, c_acctschema1_id, isactive) VALUES (17, 0, 9917001, ?)', ['Y']);
  H.db.run("INSERT INTO c_project (c_project_id, ad_client_id, ad_org_id, value, name, c_currency_id, plannedamt, isactive, processed, issummary) VALUES (9917101, 17, 0, 'T17', 'Tenant 17 project', ?, 1000, 'Y', 'N', 'N')", [MYR]);
  H.db.run("INSERT INTO c_projectphase (c_projectphase_id, ad_client_id, ad_org_id, c_project_id, name, seqno, iscomplete, isactive, startdate, enddate) VALUES (9917201, 17, 0, 9917101, 'Phase 1', 10, 'N', 'Y', '2026-12-01 00:00:00', '2027-01-31 00:00:00')");
  const SQL = await require('sql.js')(), GE = require(path.join(ROOT, 'erp/goal_engine.js')), AC = require(path.join(ROOT, 'erp/ad_callout.js'));
  ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach(m => require(path.join(ROOT, 'erp/callouts', m + '.js')));
  const deps = { SQL, GE, AC, T, A, log: () => {} };
  const tiles = client => { const d = A.fromSqlite(H.db, { client }); const r = PT.compute(deps, d, {}); const tp = r.tiles && (r.tiles.total_projects || r.tiles.totalProjects);
    return { judged: r.pa.judged, errors: r.pa.errors, total: tp ? (tp.n != null ? tp.n : tp.value != null ? tp.value : tp) : null, projects: d.projects.length, calcs: (d.pacalc || []).length }; };
  const b17 = tiles(17); log('  §CAPEX_SYSDEFS_FACT before client=17 ' + JSON.stringify(b17).slice(0, 300));
  ck('BEFORE client 17 has no CAPEX definitions (the defect, reproduced)', b17.errors.some(e => /not installed/.test(e)), b17.errors.slice(0, 1));
  const n11 = H.one('SELECT COUNT(*) AS n FROM c_project WHERE ad_client_id=11').n;
  if (!BREAK) { const r = app(NEW); log('  §CAPEX_SYSDEFS_FACT ' + NEW + ' statements=' + r.statements + ' ok=' + r.ok + ' failed=' + r.failed); }
  const moved = H.one("SELECT COUNT(*) AS n FROM pa_measurecalc WHERE ad_client_id=0 AND pa_measurecalc_uu LIKE '5a0c3e1e-0b7d-4c1e-9f3a-cafe%'").n;
  ck('the CAPEX calcs are at System (client 0): the 49 moved there by this script + the 7 of 202701011800_CAPEX-WORK-RECEIVED.sql and the 7 of 202701021000_CAPEX-WORK-STATE.sql, born there', moved === 63, moved);
  const a17 = tiles(17), a11 = tiles(11); log('  §CAPEX_SYSDEFS_FACT after client=17 ' + JSON.stringify(a17).slice(0, 300) + ' | client=11 ' + JSON.stringify(a11).slice(0, 300));
  ck('AFTER client 17: PA judged > 0 and no errors', a17.judged > 0 && a17.errors.length === 0, { judged: a17.judged, errors: a17.errors.slice(0, 1) });
  ck('AFTER client 17: Total Projects = 1 (its own only)', Number(a17.total) === 1, a17.total);
  ck('AFTER client 11: Total Projects = its own count (unchanged by the move)', Number(a11.total) === Number(n11) && a11.errors.length === 0, { total: a11.total, db: n11 });
  log('§CAPEX_SYSDEFS_VERDICT ' + (!judged ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' fails=' + fails + (BREAK ? ' (BREAK=skip)' : ''));
  process.exit(!judged ? 2 : fails ? 1 : 0);
})().catch(e => { log('§CAPEX_SYSDEFS_VERDICT FAIL error ' + String(e.stack || e).slice(0, 600)); process.exit(1); });
