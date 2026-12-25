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
// COMMITMENT CASES (§G5-SPEC, C1..C11; against legacy itself: bim-compiler scripts/bridge/witness_commitment_parity.js). THE ISSUE: with C_AcctSchema.CommitmentType other than None the twin booked nothing for an order and
//   released nothing on the shipment / matched invoice. C1 PO and C2 SO, one per type N C B A S O: the facts of every schema, accounts by SQL, amounts by decimal arithmetic · C7 the requisition lines a PO fulfils are taken back,
//   each for the LARGER quantity (:186) · C8 / C9 no offset account -> Posted=E, no fact · C10 a shipment releases the sales commitment, one made in the order's own transaction does not · C11 a matched invoice releases the purchase commitment.
//   Falsifiers: ORDERPOST_BREAK=1 (C1, C2, C7..C9 FAIL) · min (C7) · intrx (C10) · norelease (C10, C11).
// Command: NODE_PATH=$HOME/bim-ootb/node_modules node erp/tests/witness_orderpost.js
'use strict';
var path = require('path'), C = require('./dd_common.js'), BREAK = process.env.ORDERPOST_BREAK === '1', CBREAK = /^(min|intrx|norelease)$/.test(process.env.ORDERPOST_BREAK || '') ? process.env.ORDERPOST_BREAK : '';
if (CBREAK) process.env.COMMIT_BREAK = CBREAK;   // read by model_post.js when it loads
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
  say('§ORDERPOST-SEED patches ok=' + H.patchOk + ' failed=' + H.patchBad + ' today=' + TODAY + ' break=' + (BREAK ? 'old Doc class' : CBREAK || 'none'));
  if (BREAK) P.DOC.c_order = function () { return true; };
  var VENDOR = 120, VLOC = one('SELECT c_bpartner_location_id AS id FROM c_bpartner_location WHERE c_bpartner_id=? ORDER BY 1', [VENDOR]).id;
  var PROD = 139, NOROW = one("SELECT m_product_id AS id FROM m_product WHERE ad_client_id=11 AND isactive='Y' AND ispurchased='Y' AND producttype='I' AND m_product_id NOT IN (SELECT m_product_id FROM m_product_po WHERE c_bpartner_id=?) ORDER BY 1", [VENDOR]);
  var rowOf = function (p) { return one('SELECT pricelastpo, pricepo, pricelastinv, c_currency_id FROM m_product_po WHERE m_product_id=? AND c_bpartner_id=?', [p, VENDOR]); };
  function order(so, lines, extra) {                                             // header + lines saved and completed through the model layer, as the window does
    var h = H.save('c_order', Object.assign({ ad_org_id: 11, c_doctype_id: 0, dateordered: DAY, dateacct: DAY, datepromised: DAY, docstatus: 'DR', docaction: 'CO', totallines: 0, grandtotal: 0, isapproved: 'N', processed: 'N', posted: 'N',
      isdiscountprinted: 'N', isdropship: 'N', isselected: 'N', sendemail: 'N', isinvoiced: 'N', isdelivered: 'N', isprinted: 'N', m_warehouse_id: 103, c_paymentterm_id: 105, salesrep_id: 101, paymentrule: 'P', invoicerule: 'I', deliveryrule: 'A',
      deliveryviarule: 'P', priorityrule: '5', freightcostrule: 'I', c_currency_id: 100, istaxincluded: 'N' },
      so ? { c_doctypetarget_id: 132, issotrx: 'Y', c_bpartner_id: 112, c_bpartner_location_id: 108, bill_bpartner_id: 112, bill_location_id: 108, m_pricelist_id: 101 }
         : { c_doctypetarget_id: 126, issotrx: 'N', c_bpartner_id: VENDOR, c_bpartner_location_id: VLOC, bill_bpartner_id: VENDOR, bill_location_id: VLOC, m_pricelist_id: 102 }, extra || {}));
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

  // ═══ commitment accounting ═══
  var SCH = q("SELECT c_acctschema_id AS id, c_currency_id AS cur FROM c_acctschema WHERE ad_client_id=11 AND isactive='Y' ORDER BY 1"), TYPES = ['N', 'C', 'B', 'A', 'S', 'O'];
  var setType = function (t) { H.db.run('UPDATE c_acctschema SET commitmenttype=? WHERE ad_client_id=11', [t]); };
  var acct = function (vcId) { var v = one('SELECT account_id AS a FROM c_validcombination WHERE c_validcombination_id=?', [vcId]); return v && v.a; };
  var prodAcct = function (p, col, sid) { return acct(one('SELECT ' + col + ' AS a FROM m_product_acct WHERE m_product_id=? AND c_acctschema_id=?', [p, sid]).a); };
  var offAcct = function (col, sid) { return acct(one('SELECT ' + col + ' AS a FROM c_acctschema_gl WHERE c_acctschema_id=?', [sid]).a); };
  // the accounted amount of a USD source amount in schema s (decimal arithmetic over the rate row valid on the day), both as fixed 2-decimal strings
  function inSchema(amt, s, day) { if (Number(s.cur) === 100) return fmt(round(dec(amt), 2), 2);
    var r = one("SELECT multiplyrate AS r FROM c_conversion_rate WHERE c_currency_id=100 AND c_currency_id_to=? AND isactive='Y' AND ad_client_id IN (0,11) AND date(validfrom)<=date(?) AND date(validto)>=date(?) ORDER BY ad_client_id DESC, validfrom DESC", [s.cur, day, day]);
    if (!r) throw new Error('no rate to ' + s.cur + ' on ' + day); return fmt(round(mul(amt, String(r.r)), 2), 2); }
  var f2 = function (v) { return fmt(round(dec(String(v == null ? 0 : v)), 2), 2); };
  var line = function (s, type, a, dr, cr, qty, lineId) { return [s, type, a, f2(dr), f2(cr), Number(qty), lineId || 0].join(':'); };
  var got = function (rows) { return rows.filter(function (f) { return f.postingtype !== 'A'; }).map(function (f) { return line(f.c_acctschema_id, f.postingtype, f.account_id, f.amtacctdr, f.amtacctcr, f.qty == null ? NaN : f.qty, f.line_id); }).sort(); };
  // lines: [{ p, amt, qty, id }]; lineSide = the side the lines are booked on, the total goes to the offset account on the other
  function expectFact(type, lines, lineSide, col, offCol, day) { var out = []; SCH.forEach(function (s) { var tot = 0n, sum = 0n;
    lines.forEach(function (l) { var a = inSchema(l.amt, s, day); sum += round(dec(a), 2); tot += round(dec(l.amt), 2); out.push(line(s.id, type, prodAcct(l.p, col, s.id), lineSide === 'DR' ? a : 0, lineSide === 'CR' ? a : 0, l.qty, l.id)); });
    var t = inSchema(fmt(tot, 2), s, day); if (round(dec(t), 2) !== sum) throw new Error('fixture amounts need a rounding line'); out.push(line(s.id, type, offAcct(offCol, s.id), lineSide === 'CR' ? t : 0, lineSide === 'DR' ? t : 0, 0, 0)); }); return out; }
  var same = function (a, b) { return JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort()); };
  var stored = function (t, id) { return q('SELECT * FROM fact_acct WHERE ad_table_id=? AND record_id=?', [t, id]); };
  var linesOf = function (id, sign) { return q('SELECT c_orderline_id AS id, m_product_id AS p, linenetamt AS amt, qtyordered AS q FROM c_orderline WHERE c_order_id=? ORDER BY line', [id]).map(function (l) { return { id: l.id, p: l.p, amt: String(l.amt), qty: sign * Number(l.q) }; }); };
  function repost(t, id) { var trx = new H.ML.Trx(q, H.env()), r = P.post(trx, t, trx.get(t, id), { repost: true }); return { ok: r, posted: (trx.get(t, id) || {}).posted, log: trx.log.join(' | ').slice(-300), rows: trx.groupOps().filter(function (o) { return o && o.table === 'fact_acct' && o.op_type === 'CRUD_CREATE'; }).map(function (o) { return o.fields; }) }; }
  var TWO = [{ p: PROD, px: '8.25' }, { p: PROD, px: '3' }], PO_T = { C: 1, B: 1, A: 1, O: 1 }, SO_T = { S: 1, A: 1, O: 1 };
  TYPES.forEach(function (t) {
    inCase('C1' + t, function () { setType(t); var o = order(false, TWO); if (o.err) return inconclusive('C1' + t, 'fixture', o.err); var F = got(stored(259, o.id)), W = PO_T[t] ? expectFact('E', linesOf(o.id, 1), 'DR', 'p_expense_acct', 'commitmentoffset_acct', TODAY) : [];
      check('C1' + t, 'po_commitment', ':347-374 type ' + t + ': ' + (PO_T[t] ? 'P_Expense DR per line, CommitmentOffset CR total, PostingType E, every schema' : 'no fact') + ', Posted=Y', o.posted === 'Y' && same(F, W), { posted: o.posted, got: F, want: W }); });
    inCase('C2' + t, function () { setType(t); var o = order(true, TWO); if (o.err) return inconclusive('C2' + t, 'fixture', o.err); var F = got(stored(259, o.id)), W = SO_T[t] ? expectFact('E', linesOf(o.id, -1), 'CR', 'p_revenue_acct', 'commitmentoffsetsales_acct', TODAY) : [];
      check('C2' + t, 'so_commitment', ':413-442 type ' + t + ': ' + (SO_T[t] ? 'P_Revenue CR per line, CommitmentOffsetSales DR total' : 'no fact') + ', Posted=Y', o.posted === 'Y' && same(F, W), { posted: o.posted, got: F, want: W }); });
  });
  ['B', 'C'].forEach(function (t) { inCase('C7' + t, function () {
    setType('N'); var o = order(false, [{ p: PROD, px: '8.25' }]); if (o.err) return inconclusive('C7' + t, 'fixture', o.err);
    var ol = linesOf(o.id, 1)[0], rl = one('SELECT * FROM m_requisitionline ORDER BY m_requisitionline_id LIMIT 1'); if (!rl) return inconclusive('C7' + t, 'fixture', 'no M_RequisitionLine in the seed');
    [990001, 990002].forEach(function (i) { var r = Object.assign({}, rl, { m_requisitionline_id: i, m_requisitionline_uu: 'w-orderpost-' + i, c_orderline_id: ol.id, m_product_id: PROD, qty: 1, priceactual: 7, linenetamt: 7 }), ks = Object.keys(r); H.db.run('INSERT INTO m_requisitionline (' + ks.join(',') + ') VALUES (' + ks.map(function () { return '?'; }).join(',') + ')', ks.map(function (x) { return r[x]; })); });
    setType(t); var F = got(repost('c_order', o.id).rows), W = expectFact('E', linesOf(o.id, 1), 'DR', 'p_expense_acct', 'commitmentoffset_acct', TODAY);
    if (t === 'B') W = W.concat(expectFact('R', [990001, 990002].map(function (i) { return { id: i, p: PROD, amt: '7', qty: 1 }; }), 'CR', 'p_expense_acct', 'commitmentoffset_acct', TODAY));
    check('C7' + t, 'reservation_reversal', ':377-409 type ' + t + ': ' + (t === 'B' ? 'two requisition lines of 1 on one order line of 1 are both taken back in full (qty = max, :186), PostingType R' : 'no reservation, no reversal'), same(F, W), { got: F, want: W });
  }); });
  [['C8', false, 'commitmentoffset_acct'], ['C9', true, 'commitmentoffsetsales_acct']].forEach(function (c) { inCase(c[0], function () {
    setType('N'); var o = order(c[1], TWO); if (o.err) return inconclusive(c[0], 'fixture', o.err); setType('O');
    H.db.run('UPDATE c_acctschema_gl SET ' + c[2] + '=NULL WHERE c_acctschema_id=?', [SCH[SCH.length - 1].id]); var r = repost('c_order', o.id);
    check(c[0], 'no_offset', 'no ' + c[2] + ' on one schema: "@NotFound@", Posted=E and no fact in any schema', r.posted === 'E' && r.rows.length === 0 && /@NotFound@ @CommitmentOffset/.test(r.log), { posted: r.posted, n: r.rows.length, log: r.log });
  }); });
  inCase('C10', function () {
    var io = one("SELECT io.m_inout_id AS id, io.dateacct AS d, l.c_orderline_id AS ol FROM m_inout io JOIN m_inoutline l ON l.m_inout_id=io.m_inout_id WHERE io.issotrx='Y' AND io.docstatus='CO' AND io.ad_client_id=11 GROUP BY io.m_inout_id HAVING COUNT(*)=1 ORDER BY 1");
    if (!io) return inconclusive('C10', 'fixture', 'no completed one-line shipment in the seed');
    setType('N'); var base = repost('m_inout', io.id); if (base.posted !== 'Y') return inconclusive('C10', 'fixture', 'shipment ' + io.id + ' does not post under N: ' + base.log);
    var ol = one('SELECT c_orderline_id AS id, m_product_id AS p, linenetamt AS amt, qtyordered AS q FROM c_orderline WHERE c_orderline_id=?', [io.ol]);
    ['S', 'C'].forEach(function (t) { setType(t); var r = repost('m_inout', io.id), F = got(r.rows), W = t === 'S' ? expectFact('E', [{ id: ol.id, p: ol.p, amt: String(ol.amt), qty: Number(ol.q) }], 'DR', 'p_revenue_acct', 'commitmentoffsetsales_acct', String(io.d).slice(0, 10)) : [];
      var act = function (x) { return JSON.stringify(x.rows.filter(function (f) { return f.postingtype === 'A'; }).map(function (f) { return line(f.c_acctschema_id, 'A', f.account_id, f.amtacctdr, f.amtacctcr, f.qty, f.line_id); })); };
      check('C10', 'shipment_release_' + t, 'Doc_InOut.java:438-447 type ' + t + ': ' + (t === 'S' ? 'P_Revenue DR, CommitmentOffsetSales CR for the order line' : 'no release') + '; the shipment\'s own facts unchanged', same(F, W) && act(r) === act(base) && act(base) !== '[]', { got: F, want: W }); });
    setType('S'); var o = order(true, [{ p: PROD, px: '8.25' }], { c_doctypetarget_id: 135 }); if (o.err) return inconclusive('C10', 'pos', o.err);
    var s2 = one('SELECT m_inout_id AS id, posted FROM m_inout WHERE c_order_id=?', [o.id]); if (!s2 || s2.posted !== 'Y') return inconclusive('C10', 'pos', 'the POS order made no posted shipment: ' + JSON.stringify(s2));
    var so = got(stored(259, o.id)).length, sh = got(stored(319, s2.id));
    check('C10', 'same_transaction', 'getCommitmentsSales reads outside the transaction (:655): a shipment made while its order completes releases nothing', so > 0 && sh.length === 0, { order: so, shipment: sh });
  });
  inCase('C11', function () {
    var m = one('SELECT m.m_matchinv_id AS id, m.dateacct AS d, il.c_orderline_id AS ol FROM m_matchinv m JOIN c_invoiceline il ON il.c_invoiceline_id=m.c_invoiceline_id WHERE m.ad_client_id=11 AND il.c_orderline_id IS NOT NULL ORDER BY 1'); if (!m) return inconclusive('C11', 'fixture', 'no M_MatchInv with an order line in the seed');
    setType('N'); var base = repost('m_matchinv', m.id); if (base.posted !== 'Y') return inconclusive('C11', 'fixture', 'match ' + m.id + ' does not post under N: ' + base.log);
    var ol = one('SELECT c_orderline_id AS id, m_product_id AS p, linenetamt AS amt, qtyordered AS q FROM c_orderline WHERE c_orderline_id=?', [m.ol]), mq = Number(one('SELECT qty FROM m_matchinv WHERE m_matchinv_id=?', [m.id]).qty);
    ['C', 'S'].forEach(function (t) { setType(t); var F = got(repost('m_matchinv', m.id).rows), W = t === 'C' ? expectFact('E', [{ id: ol.id, p: ol.p, amt: String(ol.amt), qty: Number(ol.q) }], 'CR', 'p_expense_acct', 'commitmentoffset_acct', String(m.d).slice(0, 10)).map(function (x) { return x.replace(/:0:0$/, ':' + mq + ':0'); }) : [];   // the offset line carries the match's quantity (Doc.getQty)
      check('C11', 'matchinv_release_' + t, 'Doc_MatchInv.java:418-425 type ' + t + ': ' + (t === 'C' ? 'P_Expense CR, CommitmentOffset DR for the order line' : 'no release'), same(F, W), { got: F, want: W }); });
  });
  var v = ALL.failed ? 'FAIL' : (INC || !ALL.judged) ? 'INCONCLUSIVE' : 'PASS';
  say('§ORDERPOST-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' inconclusive=' + INC + ' break=' + (BREAK ? 'Y' : CBREAK || 'N'));
  process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 3);
})().catch(function (e) { console.log('§ORDERPOST-ERROR ' + (e.stack || e)); process.exit(2); });
