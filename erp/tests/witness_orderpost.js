#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ORDERPOST (bim-compiler prompts/SQLiteIDEMPIERE.md §G5-SPEC, G5a; TWIN CARDINAL RULE: posting an order does what legacy Doc_Order does).
//   READ THE LOG after every run: every verdict is a §ORDERPOST line, the exit code is not the evidence. INCONCLUSIVE, never PASS, when a case was not judged.
//   ORDERPOST_BREAK=1 puts back the old Doc class (no side effect): the witness must FAIL O1.
// THE ISSUE: legacy Doc_Order.createFacts (acct/Doc_Order.java:336-447) runs updateProductPO (:342, :454-484) on every posting of a Purchase Order, for the client's first schema:
//   M_Product_PO.PriceLastPO of (line product, order partner) = PriceActual of the order's line with the lowest C_OrderLine_ID for that product, converted to the row's currency on DateOrdered.
//   The twin's Doc class for C_Order was "return true": the vendor's last PO price never moved (pilot, client 11: product 139 / vendor 120 reads 8 after the bridge's orders, the twin seed 7.65).
// Expected values are INDEPENDENT of the code under test: the price by SQL over C_OrderLine (lowest line id of the product), the conversion by decimal arithmetic on strings over the
//   C_Conversion_Rate row read by SQL, the rounding from C_Currency.StdPrecision.
// Cases: O1 one line -> PriceLastPO = its price, PricePO and PriceLastInv untouched · O2 two lines of one product -> the FIRST line's price · O3 a product with no M_Product_PO row for the vendor -> no row made
//   · O4 a Sales Order changes no M_Product_PO row · O5 the row in another currency -> converted, rounded to that currency · O6 control: the order still reads Posted=Y with no Fact_Acct (commitment accounting off).
// Command: NODE_PATH=$HOME/bim-ootb/node_modules node erp/tests/witness_orderpost.js
'use strict';
var path = require('path'), C = require('./dd_common.js'), BREAK = process.env.ORDERPOST_BREAK === '1';
var CASES = {}, ALL = { judged: 0, failed: 0 }, INC = 0, say = function (s) { console.log(s); };
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §ORDERPOST-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info))); }
function inconclusive(cs, key, why) { INC++; (CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }).inc = 1; say('  §ORDERPOST-CHECK case=' + cs + ' key=' + key + ' INCONCLUSIVE ' + why); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; say('§ORDERPOST-' + cs + ' verdict=' + (c.failed ? 'FAIL' : (!c.judged || c.inc) ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); }
// decimal helpers on strings (no float)
function dec(s) { s = String(s); var neg = s[0] === '-'; if (neg) s = s.slice(1); var p = s.split('.'), f = p[1] || ''; return { n: BigInt((neg ? '-' : '') + (p[0] || '0') + f), k: f.length }; }
function mul(a, b) { var x = dec(a), y = dec(b); return { n: x.n * y.n, k: x.k + y.k }; }
function round(d, n) { if (d.k <= n) return d.n * 10n ** BigInt(n - d.k); var f = 10n ** BigInt(d.k - n), q = d.n / f, r = d.n % f; if (r < 0n) r = -r; if (r * 2n >= f) q += d.n < 0n ? -1n : 1n; return q; }
function fmt(i, n) { var neg = i < 0n, s = (neg ? -i : i).toString().padStart(n + 1, '0'); return (neg ? '-' : '') + s.slice(0, s.length - n) + (n ? '.' + s.slice(s.length - n) : ''); }
var eqNum = function (a, b) { return a != null && b != null && Math.abs(Number(a) - Number(b)) < 1e-9; };

(async function main() {
  var H = await C.boot(), one = H.one, q = H.q, TODAY = H.TODAY, DAY = TODAY + ' 00:00:00';
  var P = require(path.join(H.ERP, 'model_post.js'));
  say('§ORDERPOST-SEED patches ok=' + H.patchOk + ' failed=' + H.patchBad + ' today=' + TODAY + ' break=' + (BREAK ? 'old Doc class' : 'none'));
  if (BREAK) P.DOC.c_order = function () { return true; };
  var VENDOR = 120, VLOC = one('SELECT c_bpartner_location_id AS id FROM c_bpartner_location WHERE c_bpartner_id=? ORDER BY 1', [VENDOR]).id;
  var PROD = 139, NOROW = one("SELECT m_product_id AS id FROM m_product WHERE ad_client_id=11 AND isactive='Y' AND ispurchased='Y' AND producttype='I' AND m_product_id NOT IN (SELECT m_product_id FROM m_product_po WHERE c_bpartner_id=?) ORDER BY 1", [VENDOR]);
  var rowOf = function (p) { return one('SELECT pricelastpo, pricepo, pricelastinv, c_currency_id FROM m_product_po WHERE m_product_id=? AND c_bpartner_id=?', [p, VENDOR]); };
  function order(so, lines) {                                             // header + lines saved and completed through the model layer, as the window does
    var h = H.save('c_order', Object.assign({ ad_org_id: 11, c_doctype_id: 0, dateordered: DAY, dateacct: DAY, datepromised: DAY, docstatus: 'DR', docaction: 'CO', totallines: 0, grandtotal: 0, isapproved: 'N', processed: 'N', posted: 'N',
      isdiscountprinted: 'N', isdropship: 'N', isselected: 'N', sendemail: 'N', isinvoiced: 'N', isdelivered: 'N', isprinted: 'N', m_warehouse_id: 103, c_paymentterm_id: 105, salesrep_id: 101, paymentrule: 'P', invoicerule: 'I', deliveryrule: 'A',
      deliveryviarule: 'P', priorityrule: '5', freightcostrule: 'I', c_currency_id: 100, istaxincluded: 'N' },
      so ? { c_doctypetarget_id: 132, issotrx: 'Y', c_bpartner_id: 112, c_bpartner_location_id: 108, bill_bpartner_id: 112, bill_location_id: 108, m_pricelist_id: 101 }
         : { c_doctypetarget_id: 126, issotrx: 'N', c_bpartner_id: VENDOR, c_bpartner_location_id: VLOC, bill_bpartner_id: VENDOR, bill_location_id: VLOC, m_pricelist_id: 102 }));
    if (!h.ok) return { err: 'order header refused: ' + (h.error || h.msg) };
    var id = H.lastId('c_order');
    for (var i = 0; i < lines.length; i++) {
      var l = H.save('c_orderline', { c_order_id: id, ad_org_id: 11, m_product_id: lines[i].p, qtyentered: 1, qtyordered: 1, c_tax_id: 104, priceentered: lines[i].px, priceactual: lines[i].px, pricelist: lines[i].px,
        qtydelivered: 0, qtyinvoiced: 0, qtyreserved: 0, line: 0, isdescription: 'N', processed: 'N' });
      if (!l.ok) return { err: 'order line refused: ' + (l.error || l.msg) };
    }
    var c = H.docAction('c_order', id, 'CO'), o = one('SELECT docstatus, posted FROM c_order WHERE c_order_id=?', [id]);
    if (!c.ok || o.docstatus !== 'CO') return { err: 'complete refused: ' + (c.error || c.msg) + ' status=' + o.docstatus };
    return { id: id, posted: o.posted, facts: one('SELECT COUNT(*) AS n FROM fact_acct WHERE ad_table_id=259 AND record_id=?', [id]).n,
      first: function (p) { return one('SELECT priceactual AS px FROM c_orderline WHERE c_order_id=? AND m_product_id=? ORDER BY c_orderline_id LIMIT 1', [id, p]).px; } };
  }
  function inCase(cs, fn) { H.begin('sp_' + cs); try { fn(); } catch (e) { check(cs, 'ran', 'the case runs', false, String(e && (e.stack || e.message) || e).slice(0, 300)); } finally { H.rollback('sp_' + cs); verdict(cs); } }

  inCase('O1', function () {
    var b = rowOf(PROD), o = order(false, [{ p: PROD, px: '8.25' }]); if (o.err) return inconclusive('O1', 'fixture', o.err);
    var a = rowOf(PROD);
    check('O1', 'price_last_po', 'Doc_Order.updateProductPO :454-484 PriceLastPO = the order line price (before ' + b.pricelastpo + ', order line ' + o.first(PROD) + ')', !eqNum(b.pricelastpo, o.first(PROD)) && eqNum(a.pricelastpo, o.first(PROD)), { before: b.pricelastpo, after: a.pricelastpo, want: o.first(PROD) });
    check('O1', 'others_untouched', 'PricePO and PriceLastInv are not written by the order posting', eqNum(a.pricepo, b.pricepo) && eqNum(a.pricelastinv, b.pricelastinv), { before: b, after: a });
    check('O6', 'posted_no_facts', 'control: commitment accounting off -> Posted=Y and no Fact_Acct for the order (:347, :377, :417 false)', o.posted === 'Y' && Number(o.facts) === 0, { posted: o.posted, facts: o.facts });
  });
  verdict('O6');
  inCase('O2', function () {
    var o = order(false, [{ p: PROD, px: '8.25' }, { p: PROD, px: '9.5' }]); if (o.err) return inconclusive('O2', 'fixture', o.err);
    check('O2', 'first_line_wins', ':470-476 the line with MIN(C_OrderLine_ID) of the product gives the price (8.25, not 9.5)', eqNum(rowOf(PROD).pricelastpo, '8.25') && eqNum(o.first(PROD), '8.25'), { after: rowOf(PROD).pricelastpo, first: o.first(PROD) });
  });
  inCase('O3', function () {
    if (!NOROW) return inconclusive('O3', 'fixture', 'every purchased item has an M_Product_PO row for vendor ' + VENDOR);
    var n0 = one('SELECT COUNT(*) AS n FROM m_product_po').n, o = order(false, [{ p: NOROW.id, px: '3.3' }]); if (o.err) return inconclusive('O3', 'fixture', o.err);
    check('O3', 'no_row_made', 'an UPDATE only: a product without an M_Product_PO row for the vendor gets none (product ' + NOROW.id + ')', one('SELECT COUNT(*) AS n FROM m_product_po').n === n0 && !rowOf(NOROW.id), { before: n0, after: one('SELECT COUNT(*) AS n FROM m_product_po').n });
  });
  inCase('O4', function () {
    var snap = JSON.stringify(q('SELECT m_product_id, c_bpartner_id, pricelastpo FROM m_product_po ORDER BY 1, 2')), o = order(true, [{ p: PROD, px: '11' }]); if (o.err) return inconclusive('O4', 'fixture', o.err);
    check('O4', 'sales_order_no_change', ':339 only DOCTYPE_POrder runs updateProductPO: a Sales Order changes no M_Product_PO row', JSON.stringify(q('SELECT m_product_id, c_bpartner_id, pricelastpo FROM m_product_po ORDER BY 1, 2')) === snap, 'rows changed');
  });
  inCase('O5', function () {
    var EUR = 102, rt = one("SELECT multiplyrate AS r FROM c_conversion_rate WHERE c_currency_id=100 AND c_currency_id_to=? AND isactive='Y' AND ad_client_id IN (0,11) AND date(validfrom)<=date(?) AND (validto IS NULL OR date(validto)>=date(?)) ORDER BY ad_client_id DESC, validfrom DESC", [EUR, TODAY, TODAY]);
    if (!rt) return inconclusive('O5', 'fixture', 'no USD -> EUR conversion rate valid today in the seed');
    H.db.run('UPDATE m_product_po SET c_currency_id=? WHERE m_product_id=? AND c_bpartner_id=?', [EUR, PROD, VENDOR]);
    var prec = Number(one('SELECT stdprecision AS p FROM c_currency WHERE c_currency_id=?', [EUR]).p), want = fmt(round(mul('8.25', String(rt.r)), prec), prec);
    var o = order(false, [{ p: PROD, px: '8.25' }]); if (o.err) return inconclusive('O5', 'fixture', o.err);
    check('O5', 'converted', ':462 currencyConvert(PriceActual, line currency, the row\'s currency, DateOrdered): 8.25 x ' + rt.r + ' rounded to ' + prec + ' = ' + want, eqNum(rowOf(PROD).pricelastpo, want), { after: rowOf(PROD).pricelastpo, want: want });
  });
  var v = ALL.failed ? 'FAIL' : (INC || !ALL.judged) ? 'INCONCLUSIVE' : 'PASS';
  say('§ORDERPOST-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' inconclusive=' + INC + ' break=' + (BREAK ? 'Y' : 'N'));
  process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 3);
})().catch(function (e) { console.log('§ORDERPOST-ERROR ' + (e.stack || e)); process.exit(2); });
