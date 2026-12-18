#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-MRESOURCE (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-MRESOURCE; TWIN CARDINAL RULE: the Kernel does what legacy iDempiere does).
//   READ THE LOG after every run: every verdict is a §MRESW line, the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
//   Break that must turn it RED: MRESOURCE_BREAK=unregistered (the S_Resource / S_ResourceType hooks removed).
// THE ISSUE: saving an S_Resource made NO M_Product on the Kernel, while legacy's MResource.beforeSave makes one (Libero reads it: MProduct.forS_Resource_ID,
//   plugins/libero_cost.mjs:324, libero_pporder.mjs:630 "no product for resource"). Found on the Civil Works sequel (bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §12.4).
// Cases O, R, H = values MEASURED on legacy (pilot iDempiere 13, oracle op makedoc, rolled back, 2026-12-18). Cases T, D = from the Java (MResourceType.afterSave
//   :148-170, MResource.beforeDelete :241-253), not measured - said so in their rule text.
// Command: node erp/tests/witness_mresource.js        (MRES_ERP=<erp dir> runs against another tree)
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = process.env.MRES_ERP || path.join(__dirname, '..'), BREAK = process.env.MRESOURCE_BREAK || '';
var SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
if (!process.env.SQLJS) process.env.SQLJS = SQLJS_DIR;
var initSqlJs = require(SQLJS_DIR);
var _log = console.log;
console.log = function () {};
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 };
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 };
  c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §MRESW-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info)));
}
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; say('§MRESW-' + cs + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); }
function guard(cs, key, rule, fn) { try { fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.message || e.stack) || String(e))); } }

// legacy, measured: S_Resource RIGPROBE (type 100 "Consultant": UOM 101, category 105, tax category 107) -> its product
var LEGACY_O = { value: 'RIGPROBE', name: 'Rig probe', producttype: 'R', c_uom_id: 101, m_product_category_id: 105, c_taxcategory_id: 107, isstocked: 'N', issold: 'Y', ispurchased: 'Y', description: null, cost: 2, acct: 2 };

(async function main() {
  var SQL = await initSqlJs({ locateFile: function (f) { return path.join(SQLJS_DIR, 'dist', f); } });
  var db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { db.run(st); } catch (e) {} });
  var K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML;
  if (BREAK === 'unregistered') { ML.unregisterModel('s_resource', 'core'); ML.unregisterModel('s_resourcetype', 'core'); }   // the core layer (registerModel with no opts = owner 'core')
  var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:mresource' };
  say('§MRESW-LOAD erp=' + ERP + ' break=' + (BREAK || 'none'));
  function tx(fn) { return k.inTrx(S, { ws: 'mresource' }, function (trx) { fn(trx); return { ok: true }; }); }
  function res(value) { return k.one('SELECT * FROM s_resource WHERE value=?', [value]); }
  function prod(resId) { return resId == null ? null : k.one('SELECT * FROM m_product WHERE s_resource_id=?', [resId]); }
  var base = { ad_client_id: 11, ad_org_id: 11, s_resourcetype_id: 100, m_warehouse_id: 103, isavailable: 'Y', ismanufacturingresource: 'Y', manufacturingresourcetype: 'WC', percentutilization: 100, dailycapacity: 8 };

  // ── O: a new resource makes its product (legacy measured) ──
  var r0 = tx(function (trx) { ML.newRecord(trx, 's_resource', Object.assign({}, base, { value: 'RIGPROBE', name: 'Rig probe' })).saveEx(); });
  var R0 = res('RIGPROBE'), P0 = R0 && prod(R0.s_resource_id);
  guard('O', 'product', 'legacy: the product of RIGPROBE = Value/Name of the resource, type R, UOM/category/tax category of the type, IsStocked N, IsSold Y, IsPurchased Y', function () {
    var ok = r0.ok && !!P0 && ['value', 'name', 'producttype', 'c_uom_id', 'm_product_category_id', 'c_taxcategory_id', 'isstocked', 'issold', 'ispurchased', 'description'].every(function (c) { return String(P0[c]) === String(LEGACY_O[c]); });
    check('O', 'product', 'product columns as legacy', ok, { r: r0.ok, err: r0.error, p: P0 });
  });
  guard('O', 'hooks', 'legacy: the product\'s own afterSave ran - 2 M_Cost + 2 M_Product_Acct (two schemas)', function () {
    var c = P0 ? Number(k.one('SELECT count(*) n FROM m_cost WHERE m_product_id=?', [P0.m_product_id]).n) : -1, a = P0 ? Number(k.one('SELECT count(*) n FROM m_product_acct WHERE m_product_id=?', [P0.m_product_id]).n) : -1;
    check('O', 'hooks', 'cost/acct rows', c === LEGACY_O.cost && a === LEGACY_O.acct, { cost: c, acct: a });
  });
  // ── R: rename + description follow (legacy measured: Name "Rig renamed", Description "crane mounted") ──
  if (R0) tx(function (trx) { ML.saveEx(trx, 's_resource', trx.get('s_resource', R0.s_resource_id), { name: 'Rig renamed', description: 'crane mounted' }); });
  guard('R', 'rename', 'legacy: after a rename the product Name = "Rig renamed", Description = "crane mounted", Value unchanged', function () {
    var p = R0 && prod(R0.s_resource_id); check('R', 'rename', 'product follows', !!p && p.name === 'Rig renamed' && p.description === 'crane mounted' && p.value === 'RIGPROBE', p);
  });
  // ── H: a Plant resource without a planning horizon is refused (legacy measured: "Error: Planning Horizon <= zero !") ──
  var r2 = tx(function (trx) { ML.newRecord(trx, 's_resource', Object.assign({}, base, { value: 'PLANTPROBE', name: 'Plant probe', manufacturingresourcetype: 'PT' })).saveEx(); });
  guard('H', 'horizon', 'legacy: Plant without PlanningHorizon -> refused (@PlanningHorizon@ <= @0@ !), no resource and no product saved', function () {
    check('H', 'horizon', 'refused, nothing saved', !r2.ok && /PlanningHorizon|Planning Horizon/.test(String(r2.error)) && !res('PLANTPROBE') && !k.one("SELECT 1 x FROM m_product WHERE value='PLANTPROBE'"), { ok: r2.ok, err: r2.error });
  });
  // ── T: the type's UOM changes -> its resources' products follow (from MResourceType.afterSave :148-170, not measured) ──
  var t0 = k.one('SELECT c_uom_id u FROM s_resourcetype WHERE s_resourcetype_id=100').u;
  tx(function (trx) { ML.saveEx(trx, 's_resourcetype', trx.get('s_resourcetype', 100), { c_uom_id: 102 }); });
  guard('T', 'uom', 'from the Java (MResourceType.afterSave, not measured): type 100 UOM 101 -> 102, the RIGPROBE product UOM follows to 102', function () {
    var p = R0 && prod(R0.s_resource_id); check('T', 'uom', 'product UOM follows the type', Number(t0) === 101 && !!p && Number(p.c_uom_id) === 102, { t0: t0, p: p && p.c_uom_id });
  });
  // ── D: delete the resource -> its product is deleted (from MResource.beforeDelete :241-253, not measured) ──
  var pid = P0 && P0.m_product_id;
  var r3 = k.inTrx(S, { ws: 'mresource' }, function (trx) { var d = ML.remove(trx, 's_resource', trx.get('s_resource', R0.s_resource_id)); return { ok: !d || d.ok !== false, error: d && d.error }; });
  guard('D', 'delete', 'from the Java (MResource.beforeDelete, not measured): deleting RIGPROBE deletes its product', function () {
    check('D', 'delete', 'a product existed, then resource and product gone', !!pid && r3.ok && !res('RIGPROBE') && !k.one('SELECT 1 x FROM m_product WHERE m_product_id=?', [pid]), { ok: r3.ok, err: r3.error, prod: pid && k.one('SELECT m_product_id FROM m_product WHERE m_product_id=?', [pid]) });
  });
  ['O', 'R', 'H', 'T', 'D'].forEach(verdict);
  var v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS';
  say('§MRESW-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' break=' + (BREAK || 'none'));
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§MRESW-VERDICT FAIL harness: ' + (e && e.stack || e)); process.exit(2); });
