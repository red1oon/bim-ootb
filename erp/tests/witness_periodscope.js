#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-PERIODSCOPE (bim-compiler prompts/FINANCIALS_GROUNDING.md §PERIODSCOPE-SPEC, triage E5; TWIN CARDINAL RULE). READ THE LOG after every run: the
//   §PERIODSCOPE lines are the evidence, the exit code is not. The verdict prints INCONCLUSIVE, never PASS, when nothing was judged.
// ISSUE it proves or disproves: the Document Action dialog's open-period test (erp/doc_actions.js periodOpen, used by the page's _fsmCtx, the seam and the door) found the period
//   by date over EVERY tenant's c_period, so one tenant's open/closed period decided which actions another tenant was offered. Legacy MPeriod.isOpen (MPeriod.java:291-314) →
//   MPeriod.get(ctx, DateAcct, AD_Org_ID) (:106-115) → getC_Calendar_ID = the org's calendar, else the client's (:981-997) → findByCalendar; no calendar → no period → not open.
// Claims (spec first, each judged on one db: GardenWorld 11 + a tenant born by the shipped genesis, which owns its own calendar and periods):
//   P1 GW's ARI period CLOSED, the born tenant's OPEN → born answers open, GW answers closed.
//   P2 flipped (GW open, born closed) → born closed, GW open.
//   P3 a tenant with no calendar (client 12, measured: no ad_clientinfo calendar) → not open, why=no-period (the all-tenant fallback is gone).
//   P4 the user-visible list: DocActions.legal on a born CO invoice offers RC (Reverse-Correct) only while ITS OWN period is open (c_invoice CO → CL,RC,RA when open).
//   P5 one implementation: no all-tenant period SQL left in idempiere.html or ad_modelval.js (static count 0); doc_actions.js holds it only inside the falsifier branch.
// Premise: the all-tenant lookup must pick a DIFFERENT period than the born calendar for the date (else P1/P2 cannot discriminate → INCONCLUSIVE).
// FALSIFIER: PERIODSCOPE_BREAK=unscoped (doc_actions periodOf uses the old query) must FAIL P1/P2/P4.
// Run: [PERIODSCOPE_BREAK=unscoped] node erp/tests/witness_periodscope.js > <log>
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..');
var _log = console.log; console.log = function () {};
function say(s) { _log(s); }
var pass = 0, fail = 0, inc = 0;
function chk(id, rule, ok, info) { if (ok) pass++; else fail++; say('  §PERIODSCOPE-CHECK ' + id + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (info != null ? ' got=' + JSON.stringify(info) : '')); }
function incon(id, why) { inc++; say('  §PERIODSCOPE-INCONCLUSIVE ' + id + ' ' + why); }
var D = '2026-06-15';

(async function () {
  var K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), db = k.db, ML = k.ML;
  var G = require(path.join(ERP, 'genesis.js')), DA = require(path.join(ERP, 'doc_actions.js'));
  function q(sql, p) { return k.q(sql, p || []); }
  function run(sql, p) { db.run(sql, p || []); }
  var b = { prepare: function (sql) { return { get: function () { return q(sql, Array.prototype.slice.call(arguments))[0]; }, all: function () { return q(sql, Array.prototype.slice.call(arguments)); } }; } };
  var shim = { prepare: function (sql) { return { all: function () { return q(sql); },
    run: function (row) { var bb = {}; Object.keys(row || {}).forEach(function (x) { bb['@' + x] = row[x] == null ? null : row[x]; }); var s = db.prepare(sql); try { s.bind(bb); s.step(); } finally { s.free(); } } }; } };
  var born = G.birthTenant({ clientName: 'Scope Co', currencyId: 100, currencyIso: 'USD', currencyPrecision: 2, adminUser: 'scAdmin', dateAcct: '2026-11-09', countryId: 100 });
  var rb = G.rebandGenesis({ groups: born.groups, refs: born.refs, input: born.input, tip: born.tip }, { clientId: G.nextClientId(shim) });
  G.mergeGenesisInto(rb.groups, shim, { now: '2026-11-09 09:00:00', user: 100, initialDefaults: ML.initialDefaultsOf });
  var CID = rb.refs.clientId, ORG = rb.refs.orgId;

  // independent SQL (the legacy text, not doc_actions): each tenant's calendar period for D
  function calPeriod(client) {
    var ci = q('SELECT c_calendar_id AS c FROM ad_clientinfo WHERE ad_client_id=?', [client])[0], cal = ci && ci.c ? Number(ci.c) : 0;
    if (!cal) return null;
    var r = q("SELECT p.c_period_id AS id FROM c_year y JOIN c_period p ON p.c_year_id=y.c_year_id WHERE y.c_calendar_id=? AND p.isactive='Y' AND p.periodtype='S' AND date(?) BETWEEN date(p.startdate) AND date(p.enddate) ORDER BY p.c_period_id", [cal, D])[0];
    return r ? Number(r.id) : null;
  }
  var pGW = calPeriod(11), pBorn = calPeriod(CID);
  var pAny = q("SELECT c_period_id AS id FROM c_period WHERE periodtype='S' AND date(?)>=date(startdate) AND date(?)<=date(enddate) ORDER BY c_period_id", [D, D])[0];
  pAny = pAny ? Number(pAny.id) : null;
  var dtGW = q("SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id=11 AND docbasetype='ARI' ORDER BY c_doctype_id", [])[0];
  var dtBorn = q("SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id=? AND docbasetype='ARI' ORDER BY c_doctype_id", [CID])[0];
  var orgGW = q('SELECT ad_org_id AS id FROM ad_org WHERE ad_client_id=11 AND ad_org_id>0 ORDER BY ad_org_id', [])[0];
  say('§PERIODSCOPE-SETUP date=' + D + ' born=' + CID + ' periodGW=' + pGW + ' periodBorn=' + pBorn + ' allTenantPick=' + pAny + ' dtGW=' + (dtGW && dtGW.id) + ' dtBorn=' + (dtBorn && dtBorn.id) + ' break=' + (process.env.PERIODSCOPE_BREAK || 'none'));
  if (!pGW || !pBorn || !dtGW || !dtBorn) { incon('premise', 'a tenant lacks a period or an ARI doctype for ' + D); return end(); }
  if (pAny === pBorn) { incon('premise', 'the all-tenant lookup already picks the born period: P1/P2 cannot discriminate'); return end(); }
  function setCtl(period, st) { run("UPDATE c_periodcontrol SET periodstatus=? WHERE c_period_id=? AND docbasetype='ARI'", [st, period]); }
  function ctlOf(period) { var r = q("SELECT periodstatus AS s FROM c_periodcontrol WHERE c_period_id=? AND docbasetype='ARI'", [period])[0]; return r ? r.s : null; }
  if (ctlOf(pGW) == null || ctlOf(pBorn) == null) { incon('premise', 'no ARI period-control row (gw=' + ctlOf(pGW) + ' born=' + ctlOf(pBorn) + ')'); return end(); }
  var gwOrg = orgGW ? Number(orgGW.id) : 0;
  function ask(client) { return client === 11 ? DA.periodOpen(b, D, dtGW.id, gwOrg, 11) : DA.periodOpen(b, D, dtBorn.id, ORG, CID); }
  function rcOffered() { var r = DA.legal(b, 318, { docstatus: 'CO', c_doctype_id: dtBorn.id, dateacct: D, ad_org_id: ORG, ad_client_id: CID, issotrx: 'Y', processing: 'N' }, {}); return { offered: r.offered, why: r.period }; }

  setCtl(pGW, 'C'); setCtl(pBorn, 'O');
  var b1 = ask(CID), g1 = ask(11), l1 = rcOffered();
  say('§PERIODSCOPE-P1 gw=C born=O bornAnswer=' + JSON.stringify(b1) + ' gwAnswer=' + JSON.stringify(g1) + ' bornOffered=' + JSON.stringify(l1));
  chk('P1', 'GW closed, born open → born open, GW closed (each tenant by its own calendar)', b1.open === true && g1.open === false, { born: b1, gw: g1 });
  chk('P4a', 'a born CO invoice is offered RC while its own period is open', l1.offered.indexOf('RC') >= 0, l1);
  setCtl(pGW, 'O'); setCtl(pBorn, 'C');
  var b2 = ask(CID), g2 = ask(11), l2 = rcOffered();
  say('§PERIODSCOPE-P2 gw=O born=C bornAnswer=' + JSON.stringify(b2) + ' gwAnswer=' + JSON.stringify(g2) + ' bornOffered=' + JSON.stringify(l2));
  chk('P2', 'GW open, born closed → born closed, GW open', b2.open === false && g2.open === true, { born: b2, gw: g2 });
  chk('P4b', 'a born CO invoice is NOT offered RC while its own period is closed, even with GW open', l2.offered.indexOf('RC') < 0, l2);
  var c12 = q('SELECT c_calendar_id AS c FROM ad_clientinfo WHERE ad_client_id=12', [])[0];
  var dt12 = q("SELECT c_doctype_id AS id FROM c_doctype WHERE docbasetype='ARI' ORDER BY c_doctype_id", [])[0];
  if (c12 && c12.c) incon('P3', 'client 12 now has a calendar (' + c12.c + '): pick another calendar-less tenant');
  else { var a12 = DA.periodOpen(b, D, dt12.id, 0, 12); say('§PERIODSCOPE-P3 client=12 calendar=none answer=' + JSON.stringify(a12));
    chk('P3', 'a tenant with no calendar → not open, no period (MPeriod.get null)', a12.open === false && /^no-period/.test(a12.why), a12); }
  var OLD = /FROM c_period WHERE periodtype='S' AND date\(\?\)>=date\(startdate\)/g;
  function cnt(f) { return (fs.readFileSync(path.join(ERP, f), 'utf8').match(OLD) || []).length; }
  var nPage = cnt('idempiere.html'), nMV = cnt('ad_modelval.js'), nDA = cnt('doc_actions.js');
  say('§PERIODSCOPE-P5 allTenantPeriodSql idempiere.html=' + nPage + ' ad_modelval.js=' + nMV + ' doc_actions.js=' + nDA + ' (the falsifier branch)');
  chk('P5', 'no all-tenant period SQL in the page or ad_modelval; doc_actions keeps it only in the falsifier branch', nPage === 0 && nMV === 0 && nDA === 1, { page: nPage, modelval: nMV, docActions: nDA });
  end();
})().catch(function (e) { say('§PERIODSCOPE-ERROR ' + (e && e.stack || e)); fail++; end(); });

function end() {
  var judged = pass + fail, v = fail ? 'FAIL' : (judged === 0 || inc ? 'INCONCLUSIVE' : 'PASS');
  say('§PERIODSCOPE-VERDICT ' + v + ' judged=' + judged + ' failed=' + fail + ' inconclusive=' + inc + (process.env.PERIODSCOPE_BREAK ? ' (PERIODSCOPE_BREAK=' + process.env.PERIODSCOPE_BREAK + ')' : ''));
  process.exitCode = v === 'PASS' ? 0 : 1;
}
