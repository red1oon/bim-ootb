#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-WSK-PRICING (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-WSKERNEL-PRICING; TWIN CARDINAL RULE).
//   READ THE LOG after every run: the verdict is the §WSKP-VERDICT line, never the exit code alone. INCONCLUSIVE when nothing was judged.
//   Break that must turn it RED: WSKP_BREAK=unbind (the kernel's pricing runtime left unbound, as before the fix).
// THE ISSUE: the headless kernel (ws_kernel.js) loaded callouts/pricing.js but never bound the AdCallout runtime DB (the page binds it, crud_overlay.js:444), so
//   MOrder.prepareIt -> explodeBOM -> MOrderLine_setPrice crashed ("Cannot read properties of null (reading 'prepareStatement')") for an order line of a verified
//   NON-stocked BOM product. Found by the Civil Works sequel builder (bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §12.5 (e2)).
// Every expected value below was MEASURED on legacy (pilot iDempiere 13, oracle makedoc rolled back, 2026-12-19), fixture prices inserted on both sides.
// Command: node erp/tests/witness_ws_kernel_pricing.js
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = process.env.WSKP_ERP || path.join(__dirname, '..'), BREAK = process.env.WSKP_BREAK || '';
var SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
if (!process.env.SQLJS) process.env.SQLJS = SQLJS_DIR;
var initSqlJs = require(SQLJS_DIR);
var _log = console.log; console.log = function () {};
function say(s) { _log(s); }
var judged = 0, failed = 0;
function check(key, rule, ok, info) { judged++; if (!ok) failed++; say('  §WSKP-CHECK ' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info))); }
// legacy (measured): SO IP, TotalLines 42.60; line 10 = description only; 20/30/40 = the components at the list's standard price, price precision 2
var LEGACY = { status: 'IP', total: 42.60, lines: [[10, null, 3, 0, 0, 'Assembly Back Leg'], [20, 50016, 6, 4, 24], [30, 50002, 24, 0.15, 3.60], [40, 50003, 1500, 0.01, 15.00]] };

(async function main() {
  var SQL = await initSqlJs({ locateFile: function (f) { return path.join(SQLJS_DIR, 'dist', f); } });
  var db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { db.run(st); } catch (e) {} });
  // the same fixture prices as the legacy probe (PLV 104 = GardenWorld Standard 2003)
  [[50000, 20, 18, 15], [50016, 5, 4, 3], [50002, 0.2, 0.15, 0.1], [50003, 0.01, 0.008, 0.005]].forEach(function (p, i) {
    db.run("INSERT INTO m_productprice (m_productprice_id,m_pricelist_version_id,m_product_id,ad_client_id,ad_org_id,isactive,created,createdby,updated,updatedby,pricelist,pricestd,pricelimit,m_productprice_uu) VALUES (?,104,?,11,0,'Y','2026-12-19 00:00:00',100,'2026-12-19 00:00:00',100,?,?,?,?)",
      [10099001 + i, p[0], p[1], p[2], p[3], 'a1b2c3d4-0000-4000-9000-00001009900' + (i + 1)]);
  });
  var A = require(path.join(ERP, 'ad_callout.js'));
  var K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML;
  if (BREAK === 'unbind') { A.RUNTIME.DB = null; A.RUNTIME.PO = null; }
  say('§WSKP-LOAD erp=' + ERP + ' break=' + (BREAK || 'none') + ' runtimeBound=' + !!A.RUNTIME.DB);
  var S = { clientId: 11, orgId: 50001, userId: 100, roleId: 102, warehouseId: 50002, actor: 'witness:wsk-pricing' };
  var r = k.inTrx(S, { ws: 'wskp' }, function (trx) {
    var h = ML.newRecord(trx, 'c_order', { ad_client_id: 11, ad_org_id: 50001, c_doctypetarget_id: 132, c_doctype_id: 0, issotrx: 'Y', c_bpartner_id: 112, c_bpartner_location_id: 108, bill_bpartner_id: 112, bill_location_id: 108,
      m_warehouse_id: 50002, m_pricelist_id: 101, c_currency_id: 100, c_paymentterm_id: 105, salesrep_id: 101, paymentrule: 'P', invoicerule: 'I', deliveryrule: 'A', deliveryviarule: 'P', priorityrule: '5', freightcostrule: 'I',
      dateordered: '2026-10-15 00:00:00', dateacct: '2026-10-15 00:00:00', datepromised: '2026-10-20 00:00:00', docaction: 'PR' }).saveEx();
    ML.newRecord(trx, 'c_orderline', { ad_client_id: 11, ad_org_id: 50001, c_order_id: h.id(), m_product_id: 50000, qtyentered: 3, qtyordered: 3, c_tax_id: 104, priceentered: 0, priceactual: 0, pricelist: 0 }).saveEx();
    var out = ML.processIt(trx, 'c_order', h.id(), 'PR');
    return out.ok ? { ok: true } : { ok: false, error: out.msg || 'processIt failed' };
  });
  var so = k.one("SELECT c_order_id, docstatus, totallines FROM c_order WHERE ad_client_id=11 AND dateordered='2026-10-15 00:00:00' AND c_doctypetarget_id=132 ORDER BY c_order_id DESC LIMIT 1");
  var ol = so ? k.q('SELECT line, m_product_id, qtyordered, priceactual, linenetamt, description FROM c_orderline WHERE c_order_id=? ORDER BY line', [so.c_order_id]) : [];
  say('§WSKP-RUN ok=' + r.ok + ' ' + (r.error || '') + ' so=' + JSON.stringify(so) + ' lines=' + JSON.stringify(ol.map(function (l) { return [l.line, l.m_product_id, l.qtyordered, l.priceactual, l.linenetamt, l.description]; })));
  check('prepare', 'legacy: the order prepares (IP), no crash in the BOM explosion', r.ok && !!so && so.docstatus === LEGACY.status, { ok: r.ok, err: r.error, st: so && so.docstatus });
  check('lines', 'legacy: line 10 = description "Assembly Back Leg", no product, qty 3, price 0; components 50016 6x4=24, 50002 24x0.15=3.60, 50003 1500x0.01=15.00 (0.008 at precision 2)',
    ol.length === 4 && LEGACY.lines.every(function (w, i) { var l = ol[i]; return l && Number(l.line) === w[0] && (w[1] == null ? !l.m_product_id : Number(l.m_product_id) === w[1]) && Number(l.qtyordered) === w[2] && Math.abs(Number(l.priceactual) - w[3]) < 1e-9 && Math.abs(Number(l.linenetamt) - w[4]) < 1e-9 && (w[5] == null || l.description === w[5]); }), ol);
  check('total', 'legacy: TotalLines 42.60', !!so && Math.abs(Number(so.totallines) - LEGACY.total) < 1e-9, so && so.totallines);
  var v = !judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS';
  say('§WSKP-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + ' break=' + (BREAK || 'none'));
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§WSKP-VERDICT FAIL harness: ' + (e && e.stack || e)); process.exit(2); });
