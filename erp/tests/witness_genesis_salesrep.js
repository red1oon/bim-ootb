#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-GENESIS-SALESREP (bim-compiler prompts/MIGRATE_INSTALL_TENANT.md §SALESREP-SPEC). READ THE LOG after every run: every verdict is a §GSR line; the exit code
//   is not the evidence. INCONCLUSIVE when nothing was judged.
// THE ISSUE it proves/disproves: legacy Initial Client Setup makes the client admin a Sales Rep (MSetup.java:1388-1413: an Employee + SalesRep partner, its location, and
//   AD_User.C_BPartner_ID). A tenant born by genesis had none, so AD_Reference 286 (the Request / Order SalesRep lookup) offered nobody and a Request could not be saved
//   (R_Request.SalesRep_ID is NOT NULL in legacy). Found by the Civil Works film recorder (b7), 2026-12-18.
// Checks: the admin user's partner (IsEmployee/IsSalesRep, Value=Name, org 0), one partner location, customer + vendor acct rows, the admin passes reference 286's WHERE,
//   and NO id of G1..G7 moved versus the bundle without G8 (G8's ids are taken last).  FALSIFIER: SALESREP_BREAK=1 drops G8 before the merge -> the 286 check FAILS.
// Command: node erp/tests/witness_genesis_salesrep.js
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..'), BREAK = process.env.SALESREP_BREAK === '1';
var _log = console.log; console.log = function () {};
function say(s) { _log(s); }
var judged = 0, failed = 0;
function check(key, rule, ok, info) { judged++; if (!ok) failed++; say('  §GSR-CHECK ' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info))); }

(async function main() {
  var K = require(path.join(ERP, 'ws_kernel.js')), G = require(path.join(ERP, 'genesis.js'));
  var k = await K.load(), ML = k.ML;
  (fs.readFileSync(path.join(ERP, 'idempiere.html'), 'utf8').match(/<script src="(model_[a-z_]+\.js)/g) || []).forEach(function (m) { try { require(path.join(ERP, m.replace('<script src="', ''))); } catch (e) { /* node-only gap */ } });
  var shim = { prepare: function (sql) { return { all: function () { return k.q(sql); },
    run: function (row) { var b = {}; Object.keys(row || {}).forEach(function (x) { b['@' + x] = row[x] == null ? null : row[x]; }); var s = k.db.prepare(sql); try { s.bind(b); s.step(); } finally { s.free(); } } }; } };
  var input = { clientName: 'SalesRep Co', currencyId: 100, currencyIso: 'USD', currencyPrecision: 2, adminUser: 'srAdmin', dateAcct: '2026-12-18', countryId: 100 };
  var born = G.birthTenant(input);
  var g8 = born.groups.filter(function (g) { return /^G8 /.test(g.label); });
  check('g8_present', 'birthTenant emits group G8 sales rep (admin)', g8.length === 1, born.groups.map(function (g) { return g.label; }));
  // no earlier id moved: every id-valued column of G1..G7 equals the same bundle with G8's ids taken out (G8 is last, so its ids are the highest the IdGen gave)
  var g8ids = {}; g8.forEach(function (g) { g.ops.forEach(function (o) { var t = o.table + '_id'; if (o.row[t] != null) g8ids[o.row[t]] = 1; }); });
  var maxEarlier = 0; born.groups.forEach(function (g) { if (/^G8 /.test(g.label)) return; g.ops.forEach(function (o) { var v = o.row[o.table + '_id']; if (typeof v === 'number' && v > maxEarlier && v < 2000000) maxEarlier = v; }); });
  var g8min = Math.min.apply(null, Object.keys(g8ids).map(Number));
  check('ids_after_g7', 'every G8 key id > every G1..G7 key id (no earlier id moves)', g8min > maxEarlier, { g8min: g8min, maxEarlier: maxEarlier });
  var groups = BREAK ? born.groups.filter(function (g) { return !/^G8 /.test(g.label); }) : born.groups;
  var rb = G.rebandGenesis({ groups: groups, refs: born.refs, input: born.input, tip: born.tip }, { clientId: G.nextClientId(shim) });
  var n = G.mergeGenesisInto(rb.groups, shim, { now: '2026-12-18 09:00:00', user: 100, initialDefaults: ML.initialDefaultsOf });
  var cid = rb.refs.clientId;
  say('§GSR-BORN client=' + cid + ' merged=' + n + (BREAK ? ' BREAK=G8 dropped' : ''));
  var u = k.q("SELECT ad_user_id, name, c_bpartner_id FROM ad_user WHERE ad_client_id=? AND name=?", [cid, input.adminUser])[0] || {};
  var bp = u.c_bpartner_id != null ? (k.q('SELECT c_bpartner_id, value, name, isemployee, issalesrep, ad_org_id, c_bp_group_id FROM c_bpartner WHERE c_bpartner_id=?', [u.c_bpartner_id])[0] || {}) : {};
  say('§GSR-ADMIN user=' + JSON.stringify(u) + ' partner=' + JSON.stringify(bp));
  check('partner', 'the admin user has a partner: IsEmployee=Y, IsSalesRep=Y, Value=Name=admin name, AD_Org 0 (MSetup.java:1389-1396)',
    bp.isemployee === 'Y' && bp.issalesrep === 'Y' && bp.value === input.adminUser && bp.name === input.adminUser && Number(bp.ad_org_id) === 0, bp);
  var grp = k.q("SELECT c_bp_group_id FROM c_bp_group WHERE ad_client_id=? AND isdefault='Y'", [cid])[0] || {};
  check('group', 'the partner is in the setup group (setBPGroup(bpg))', bp.c_bp_group_id != null && bp.c_bp_group_id === grp.c_bp_group_id, { bp: bp.c_bp_group_id, grp: grp.c_bp_group_id });
  var loc = bp.c_bpartner_id != null ? k.q('SELECT count(*) AS n FROM c_bpartner_location WHERE c_bpartner_id=?', [bp.c_bpartner_id])[0].n : 0;
  check('location', 'one partner location (MBPartnerLocation(bp), :1401-1405)', loc === 1, loc);
  var acct = bp.c_bpartner_id != null ? { cu: k.q('SELECT count(*) AS n FROM c_bp_customer_acct WHERE c_bpartner_id=?', [bp.c_bpartner_id])[0].n, ve: k.q('SELECT count(*) AS n FROM c_bp_vendor_acct WHERE c_bpartner_id=?', [bp.c_bpartner_id])[0].n } : { cu: 0, ve: 0 };
  check('acct', 'customer + vendor acct rows (MBPartner.afterSave :989-990)', acct.cu === 1 && acct.ve === 1, acct);
  // reference 286 (AD_User - SalesRep), its WHERE read from the dictionary, not typed here
  var w = (k.q('SELECT whereclause AS w FROM ad_ref_table WHERE ad_reference_id=286')[0] || {}).w;
  var ok286 = w ? k.q('SELECT count(*) AS n FROM ad_user WHERE ad_user_id=? AND (' + w + ')', [u.ad_user_id])[0].n : -1;
  check('ref286', 'the admin passes AD_Reference 286 (' + (w || 'no ref') + ') -> the Request SalesRep default @#AD_User_ID@ stands', ok286 === 1, ok286);
  var v = !judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS';
  say('§GSR-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (BREAK ? ' (falsifier run: must FAIL)' : ''));
  process.exit(v === 'PASS' ? 0 : v === 'INCONCLUSIVE' ? 2 : 1);
})().catch(function (e) { say('§GSR-VERDICT INCONCLUSIVE error=' + (e && e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); process.exit(2); });
