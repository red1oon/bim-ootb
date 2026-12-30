#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — builds erp/ad_fact_date_overlay.js (bim-compiler prompts/SQLiteIDEMPIERE.md §G4-SPEC, Witness W-TB1 T8). EXTRACT ONLY: every value is read from the
//   legacy `idempiere` Postgres (docker container `postgres`, user adempiere), client 11's Fact_Acct rows the seed carries (ids 1000000-1000299). The seed holds those rows
//   equal to legacy on 18 columns but with NULL DateAcct / DateTrx / Description / C_UOM_ID / M_Locator_ID / C_LocFrom_ID. Read the §FACT_DATE_BUILD line after a run.
// Command: node erp/patches/build_fact_date_overlay.js
'use strict';
const cp = require('child_process'), fs = require('fs'), path = require('path');
const SQL = "SET search_path TO adempiere; SELECT json_agg(json_build_array(fact_acct_id, account_id, amtacctdr, amtacctcr, to_char(dateacct,'YYYY-MM-DD HH24:MI:SS'), " +
  "to_char(datetrx,'YYYY-MM-DD HH24:MI:SS'), description, c_uom_id, m_locator_id, c_locfrom_id) ORDER BY fact_acct_id) FROM fact_acct WHERE ad_client_id=11 AND fact_acct_id BETWEEN 1000000 AND 1000299";
const out = cp.execFileSync('docker', ['exec', 'postgres', 'psql', '-X', '-q', '-At', '-U', 'adempiere', '-d', 'idempiere', '-c', SQL], { encoding: 'utf8' }).split('\n').filter(l => l && l !== 'SET')[0];
const rows = JSON.parse(out);
const tpl = fs.readFileSync(path.join(__dirname, '..', 'ad_fact_date_overlay.js'), 'utf8');
const next = tpl.replace(/\/\*ROWS\*\/[\s\S]*?\/\*END\*\//, '/*ROWS*/' + JSON.stringify(rows) + '/*END*/');
fs.writeFileSync(path.join(__dirname, '..', 'ad_fact_date_overlay.js'), next);
console.log('§FACT_DATE_BUILD rows=' + rows.length + ' first=' + rows[0][0] + ' last=' + rows[rows.length - 1][0] + ' dateacct=' + rows[0][4] + '..' + rows.map(r => r[4]).sort().pop() + ' → erp/ad_fact_date_overlay.js');
