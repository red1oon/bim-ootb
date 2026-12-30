// capex/tests/witness_dash_client.js — W-DASH-CLIENT (spec: prompts/CAPEX_DASHBOARD.md §LOGIN-CLIENT). Node only, pure (sql.js in memory, adapters.js + tiles.js).
// ISSUES IT PROVES OR DISPROVES (each named on its line):
//   C1 "on a two-tenant store the dashboard sums another tenant's projects" -> with the login's client (17) Source A returns ONLY 17's project (+ System rows).
//   C2 "the login's accounting currency is not readable (NO_ACCT) on a two-tenant store" -> with client 17, fx.client = 17 and fx.acct = 17's MYR schema currency.
//   C3 "System (client 0) rows are lost by the scope" -> the currencies (client 0) are still read.
//   C4 "the other tenant still works" -> client 11 reads its 2 USD projects, acct USD.
//   C5 "nothing changed without a login client" -> no client: all 3 projects, fx.client null (the defect, reproduced: NO_ACCT) — the old behaviour is kept for one-tenant stores.
// Expected numbers are written by hand. BREAK=noscope makes the adapter ignore the client (the defect) -> C1/C2 FAIL.
// §-lines: §W_DASHCLIENT_ASSERT PASS|FAIL <claim>; verdict §W_DASHCLIENT_VERDICT (INCONCLUSIVE when nothing was judged).
'use strict';
const path = require('path');
const initSqlJs = require(process.env.SQLJS || path.join(__dirname, '..', '..', 'tests', 'node_modules', 'sql.js'));
const AD = require('../adapters.js'), T = require('../tiles.js');
let fails = 0, judged = 0;
const check = (n, ok, d) => { judged++; if (!ok) fails++; console.log('§W_DASHCLIENT_ASSERT ' + (ok ? 'PASS' : 'FAIL') + ' ' + n + (d ? ' ' + d : '')); };
const USD = 100, MYR = 301;
(async () => {
  const SQL = await initSqlJs(); const db = new SQL.Database();
  db.run(`CREATE TABLE C_Project (C_Project_ID, AD_Client_ID, AD_Org_ID, Value, Name, C_Currency_ID, PlannedAmt, IsActive, Processed);
    CREATE TABLE C_Currency (C_Currency_ID, AD_Client_ID, ISO_Code, CurSymbol, StdPrecision);
    CREATE TABLE C_AcctSchema (C_AcctSchema_ID, AD_Client_ID, C_Currency_ID);
    CREATE TABLE AD_ClientInfo (AD_Client_ID, C_AcctSchema1_ID);
    CREATE TABLE C_ConversionType (C_ConversionType_ID, AD_Client_ID, IsDefault, IsActive);
    CREATE TABLE C_Conversion_Rate (C_Conversion_Rate_ID, AD_Client_ID, AD_Org_ID, C_Currency_ID, C_Currency_ID_To, C_ConversionType_ID, MultiplyRate, DivideRate, ValidFrom, ValidTo, IsActive);
    INSERT INTO C_Project VALUES (1, 11, 11, 'P1', 'Tenant 11 project A', ${USD}, 1000, 'Y', 'N'), (2, 11, 11, 'P2', 'Tenant 11 project B', ${USD}, 2000, 'Y', 'N'), (3, 17, 1700002, 'CW', 'Tenant 17 project', ${MYR}, 29919836.40, 'Y', 'N');
    INSERT INTO C_Currency VALUES (${USD}, 0, 'USD', '$', 2), (${MYR}, 0, 'MYR', 'RM', 2);
    INSERT INTO C_AcctSchema VALUES (101, 11, ${USD}), (1700001, 17, ${MYR});
    INSERT INTO AD_ClientInfo VALUES (11, 101), (17, 1700001);
    INSERT INTO C_ConversionType VALUES (114, 0, 'Y', 'Y');
    INSERT INTO C_Conversion_Rate VALUES (1, 0, 0, ${USD}, ${MYR}, 114, 4.5, 0.2222, '2000-01-01', '2099-12-31', 'Y');`);
  const BREAK = process.env.BREAK === 'noscope';
  const read = client => AD.fromSqlite(db, BREAK ? {} : (client == null ? {} : { client: client }));
  const TODAY = '2026-12-18';
  // C1 + C2 + C3: the Civil Works login
  let a = read(17), f = T.fx(a, TODAY);
  check('C1 client 17 reads only its own project (1, not 3)', a.projects.length === 1 && a.projects[0].Value === 'CW', 'projects=' + a.projects.map(p => p.Value).join(','));
  check('C2 client 17: fx.client = 17 and the accounting currency = MYR (schema 1700001)', String(f.client) === '17' && String(f.acct) === String(MYR), 'client=' + f.client + ' acct=' + f.acct);
  check('C2 the MYR sum is in the accounting currency (status acct, not NO_ACCT)', f.of(MYR).status === 'acct', JSON.stringify(f.of(MYR).status));
  check('C3 System currencies (client 0) are still read', a.currencies.length === 2, 'currencies=' + a.currencies.length);
  // C4 the other tenant
  let b = read(11), g = T.fx(b, TODAY);
  check('C4 client 11 reads its 2 projects, accounting USD', b.projects.length === 2 && String(g.acct) === String(USD), 'projects=' + b.projects.length + ' acct=' + g.acct);
  // C5 no login client: the old behaviour, which IS the defect on a two-tenant store
  let c = AD.fromSqlite(db, {}), h = T.fx(c, TODAY);
  check('C5 no client: all 3 projects, fx.client null -> NO_ACCT (the defect, reproduced; single-tenant stores keep working)', c.projects.length === 3 && h.client == null && h.of(MYR).status === 'NO_ACCT', 'projects=' + c.projects.length + ' client=' + h.client + ' status=' + h.of(MYR).status);
  console.log('§W_DASHCLIENT_VERDICT ' + (!judged ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' fails=' + fails + (BREAK ? ' (BREAK=noscope)' : ''));
  process.exit(!judged ? 2 : fails ? 1 : 0);
})().catch(e => { console.log('§W_DASHCLIENT_VERDICT FAIL error ' + (e.stack || e)); process.exit(1); });
