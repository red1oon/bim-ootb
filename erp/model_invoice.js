// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// model_invoice.js — MInvoice + MInvoiceLine + MPayment + MAllocationHdr/Line model/DocAction classes + MOrder.createInvoice,
// ported and REGISTERED into model_layer.js (bim-compiler prompts/ERP_MODEL_LAYER.md §CHANGE-LIST A12-A13, C, D — W-MODEL-ORACLE).
// Java root: org.adempiere.base/src/org/compiere/model/ (credit managers: model/credit/). One-line cite per rule.
'use strict';
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./model_layer'), require('./model_trade'), require('./model_order'), require('./bigdecimal'));
  else root.ModelInvoice = factory(root.ModelLayer, root.ModelTrade, root.ModelOrder, root.BigDecimal);
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (ML, T, MO, BigDecimal) {
  var D = T.D, N = T.N, Y = T.Y, nz = T.nz, HU = T.HU, Z = T.Z;
  var fire = function (trx, timing, table, row) { return ML.fire(trx, timing, table, row); };
  var DIMS = ['ad_orgtrx_id', 'c_project_id', 'c_campaign_id', 'c_activity_id', 'user1_id', 'user2_id', 'c_costcenter_id', 'c_department_id'];
  function copy(src, cols) { var o = {}; cols.forEach(function (c) { if (src[c] != null) o[c] = src[c]; }); return o; }
  function invLines(trx, i) { return trx.find('c_invoiceline', { c_invoice_id: i.c_invoice_id }, ['line']).filter(function (l) { return l.isactive !== 'N'; }); }
  function isCM(trx, i) { return PXI.isCreditMemo(trx, i); }   // MInvoice.isCreditMemo :1072-1077 — ONE copy (PXI, below)

  // ══ StandardTaxProvider.calculateInvoiceTaxTotal :166-238 ∘ MInvoiceTax.calculateTaxFromLines ═══════════════════
  function calculateInvoiceTaxTotal(trx, inv) {
    var prec = T.precisionOf(trx, inv.c_currency_id), incl = Y(inv.istaxincluded), ls = invLines(trx, inv), total = Z, seen = {}, keep = {};
    ls.forEach(function (l) {
      total = total.add(D(l.linenetamt));
      var tid = String(l.c_tax_id); if (!nz(l.c_tax_id) || seen[tid]) return; seen[tid] = 1;
      var t = T.tax(trx, l.c_tax_id); if (!t || nz(t.c_taxprovider_id)) return;
      // MInvoiceTax.calculateTaxFromLines :298-369: the lines of this tax (or of its parent, :307-312); per line a MANUALLY ENTERED purchase TaxAmt is kept (:338-339, "phib [ 1702807 ]: manual tax should never be amended on line level taxes" - non-document-level,
      // non-zero, not a sales invoice), else a document-level tax or a line of nothing counts 0 (:340-341), else the line's tax is calculated; a total of 0 (or a document-level tax) is calculated once on the base (:358-360)
      var base = Z, amt = Z, doc = Y(t.isdocumentlevel), parent = nz(t.parent_tax_id) ? String(t.parent_tax_id) : null, isSO = Y(inv.issotrx);
      ls.forEach(function (x) {
        if (String(x.c_tax_id) !== tid && !(parent && String(x.c_tax_id) === parent)) return;
        var b = D(x.linenetamt), a1 = x.taxamt == null ? Z : D(x.taxamt);
        base = base.add(b);
        if (!doc && a1.signum() !== 0 && !isSO) amt = amt.add(a1);
        else if (!doc && b.signum() !== 0) amt = amt.add(T.calcTax(trx, t, b, incl, prec));   // (a document-level tax or a line of nothing adds 0 here)
      });
      if (doc || amt.signum() === 0) amt = T.calcTax(trx, t, base, incl, prec);
      var vals = { taxamt: N(amt), taxbaseamt: N(incl ? base.subtract(amt) : base), istaxincluded: incl ? 'Y' : 'N' };
      var it = T.one(trx, 'c_invoicetax', { c_invoice_id: inv.c_invoice_id, c_tax_id: l.c_tax_id });
      if (it) trx.update('c_invoicetax', it, vals);
      else trx.insert('c_invoicetax', ML.newPO(trx, 'c_invoicetax', Object.assign({ c_invoice_id: inv.c_invoice_id, c_tax_id: l.c_tax_id, ad_org_id: inv.ad_org_id }, vals)));
      keep[tid] = 1;
    });
    var grand = total;
    trx.find('c_invoicetax', { c_invoice_id: inv.c_invoice_id }).forEach(function (it) {
      if (!keep[String(it.c_tax_id)]) { trx.del('c_invoicetax', it); return; }
      if (!incl) grand = grand.add(D(it.taxamt));
    });
    trx.update('c_invoice', inv, { totallines: N(total), grandtotal: N(grand) });
  }

  // ══ MInvoiceLine.beforeSave :877-960 (setLineNetAmt :556-564, setTaxAmt :534-550) + afterSave → updateHeaderTax ══════
  function g6eBreak() { try { return typeof process !== 'undefined' && process.env && process.env.G6E_BREAK === '1'; } catch (e) { return false; } }   // §G6-e falsifier: no setTax on save
  ML.registerModel('c_invoiceline', {
    beforeSave: function (trx, l, isNew) {
      var inv = trx.get('c_invoice', l.c_invoice_id); if (!inv) return null;
      if (isNew && Y(inv.processed)) return 'parent processed';
      if (Y(inv.processed) || MO.isReversal(trx, 'c_invoice', inv.c_invoice_id)) return null;   // :880-890 "Do not make changes if parent is complete or this is for reversal"
      if (nz(l.c_charge_id) && nz(l.m_product_id)) l.m_product_id = null;
      // §G6-e (bim-compiler prompts/SQLiteIDEMPIERE.md): :892-910 setPrice + PriceLimit, then :917-919 `if (getC_Tax_ID() == 0) setTax()` on EVERY line save — the ONE ports (ilBeforeSaveChecks, ilSetTax)
      if (typeof PXI !== 'undefined' && PXI && typeof PXI.MInvoiceLine_beforeSaveChecks === 'function') {
        var lctx = ML.legacyCtx(trx), lv = ML.rowView(l), perr = PXI.MInvoiceLine_beforeSaveChecks(trx, lctx, lv, inv); if (perr) return perr;
        if (!nz(l.c_tax_id) && !g6eBreak()) PXI.MInvoiceLine_setTax(trx, lctx, lv, inv);
      }
      if (!Number(l.line)) { var mx = 0; trx.find('c_invoiceline', { c_invoice_id: inv.c_invoice_id }).forEach(function (x) { mx = Math.max(mx, Number(x.line) || 0); }); l.line = mx + 10; }
      if (!nz(l.c_uom_id)) { var p = T.product(trx, l.m_product_id); if (p) l.c_uom_id = p.c_uom_id; }
      var prec = T.precisionOf(trx, inv.c_currency_id), bd = D(l.priceentered).multiply(D(l.qtyentered));
      if (bd.scale() > prec) bd = bd.setScale(prec, HU);
      l.linenetamt = N(bd);
      if (Y(inv.issotrx) || D(l.taxamt).signum() === 0) {
        var t = nz(l.c_tax_id) ? T.tax(trx, l.c_tax_id) : null;
        if (t && !(Y(t.isdocumentlevel) && Y(inv.issotrx))) {
          var ta = T.calcTax(trx, t, l.linenetamt, Y(inv.istaxincluded), prec);
          l.taxamt = N(ta); l.linetotalamt = N(Y(inv.istaxincluded) ? D(l.linenetamt) : D(l.linenetamt).add(ta));
        }
      }
      return null;
    },
    afterSave: function (trx, l, isNew, old) {                                              // MInvoiceLine.afterSave :1019-1046
      var inv = trx.get('c_invoice', l.c_invoice_id); if (!inv || Y(inv.processed)) return null;
      if (isNew || !old || String(old.c_tax_id) !== String(l.c_tax_id) || String(old.linenetamt) !== String(l.linenetamt)) calculateInvoiceTaxTotal(trx, inv);
      return null;
    },
    afterDelete: function (trx, l) { var inv = trx.get('c_invoice', l.c_invoice_id); if (inv && !Y(inv.processed)) calculateInvoiceTaxTotal(trx, inv); return null; }
  });

  // ══ MOrder.createInvoice(dt, shipment, invoiceDate) :2497-2590 ════════════════════════════════════════════════════
  function createInvoice(trx, o, d, shipment, invoiceDate) {
    var C = MO.ctorMod(), invoice = C.MInvoiceFromOrder(trx, trx.get('c_order', o.c_order_id), d.c_doctypeinvoice_id, invoiceDate);
    if (!invoice.save()) { T.msg(trx, 'Could not create Invoice'); return null; }
    if (shipment) {                                                                           // a Shipment is the base
      if (o.invoicerule !== 'D') trx.update('c_order', o, { invoicerule: 'D' });
      var sLines = trx.find('m_inoutline', { m_inout_id: shipment.m_inout_id }, ['line']);
      for (var i = 0; i < sLines.length; i++) {
        var sLine = sLines[i], iLine = C.MInvoiceLine(trx, invoice);
        C.ilSetShipLine(trx, iLine, sLine);
        C.ilSetQtyEntered(trx, iLine, C.sameOrderLineUOM(trx, sLine) ? sLine.qtyentered : sLine.movementqty);   // Qty = Delivered
        C.ilSetQtyInvoiced(trx, iLine, sLine.movementqty);
        if (!iLine.save()) { T.msg(trx, 'Could not create Invoice Line from Shipment Line'); return null; }
        var sv = ML.save(trx, 'm_inoutline', trx.get('m_inoutline', sLine.m_inoutline_id), { isinvoiced: 'Y' }); if (!sv.ok) trx.say('§MODEL-WARN Could not update Shipment line: ' + sLine.m_inoutline_id);
      }
    } else {                                                                                   // Invoice from Order
      if (o.invoicerule !== 'I') trx.update('c_order', o, { invoicerule: 'I' });
      var oLines = trx.find('c_orderline', { c_order_id: o.c_order_id }, ['line']).filter(function (l) { return l.isactive !== 'N'; });
      for (var j = 0; j < oLines.length; j++) {
        var oLine = oLines[j], il = C.MInvoiceLine(trx, invoice);
        C.ilSetOrderLine(trx, il, oLine);
        C.ilSetQtyInvoiced(trx, il, D(oLine.qtyordered).subtract(D(oLine.qtyinvoiced)));   // Qty = Ordered - Invoiced
        if (D(oLine.qtyordered).compareTo(D(oLine.qtyentered)) === 0) C.ilSetQtyEntered(trx, il, il.get('qtyinvoiced'));
        else C.ilSetQtyEntered(trx, il, D(il.get('qtyinvoiced')).multiply(D(oLine.qtyentered)).divide(D(oLine.qtyordered), 12, HU));
        if (!il.save()) { T.msg(trx, 'Could not create Invoice Line from Order Line'); return null; }
      }
    }
    if (!MO.copyOrderPaySchedule(trx, o.c_order_id, invoice.id(), null)) { T.msg(trx, 'ERROR: creating pay schedule for invoice from order ' + o.c_order_id); return null; }   // MOrder.createInvoice :2566-2577
    var res = ML.processIt(trx, 'c_invoice', invoice.id(), 'CO');
    if (!res.ok) throw new Error('FailedProcessingDocument - ' + (res.msg || res.status));
    var inv = trx.get('c_invoice', invoice.id());
    trx.update('c_order', trx.get('c_order', o.c_order_id), { c_cashline_id: nz(inv.c_cashline_id) ? inv.c_cashline_id : null });   // :2582 setC_CashLine_ID
    if (inv.docstatus !== 'CO') { T.msg(trx, '@C_Invoice_ID@: ' + (res.msg || '')); return null; }
    trx.say('§ORDER-CREATEINVOICE order=' + o.c_order_id + ' orderno=' + (trx.get('c_order', o.c_order_id) || {}).documentno + ' invoiceno=' + inv.documentno + ' docstatus=' + inv.docstatus + ' totallines=' + inv.totallines + ' grandtotal=' + inv.grandtotal);   // the invoice an On-Credit order raises on Complete (MOrder.completeIt -> createInvoice)
    trx.find('c_invoiceline', { c_invoice_id: invoice.id() }, ['line']).forEach(function (l) { trx.say('§ORDER-CREATEINVOICE-LINE invoiceno=' + inv.documentno + ' line=' + l.line + ' product=' + l.m_product_id + ' qty=' + l.qtyinvoiced + ' price=' + l.priceactual + ' amount=' + l.linenetamt); });
    return inv;
  }
  MO.MOrder._createInvoice = createInvoice;

  function setProcessedInv(trx, inv, flag) {                                                // MInvoice.setProcessed: lines + taxes
    trx.update('c_invoice', inv, { processed: flag });
    trx.find('c_invoiceline', { c_invoice_id: inv.c_invoice_id }).forEach(function (l) { trx.update('c_invoiceline', l, { processed: flag }); });
    trx.find('c_invoicetax', { c_invoice_id: inv.c_invoice_id }).forEach(function (t) { trx.update('c_invoicetax', t, { processed: flag }); });
  }
  // MInvoice.getAllocatedAmt :1393-1420 (absolute) / testAllocation :1433-1455
  function invAllocated(trx, inv) {
    var s = Z;
    trx.find('c_allocationline', { c_invoice_id: inv.c_invoice_id }).forEach(function (al) { var h = trx.get('c_allocationhdr', al.c_allocationhdr_id);
      if (h && h.isactive === 'Y' && al.isactive !== 'N') s = s.add(D(al.amount)).add(D(al.discountamt)).add(D(al.writeoffamt)); });
    return s;
  }
  function invTestAllocation(trx, inv, beingCompleted) {
    if (!(Y(inv.processed) || beingCompleted)) return false;
    var total = D(inv.grandtotal); if (!Y(inv.issotrx)) total = total.negate(); if (isCM(trx, inv)) total = total.negate();
    var test = total.compareTo(invAllocated(trx, inv)) === 0, ch = test !== Y(inv.ispaid);
    if (ch) trx.update('c_invoice', inv, { ispaid: test ? 'Y' : 'N' });
    return ch;
  }
  function payAllocated(trx, p) {
    var s = Z;
    trx.find('c_allocationline', { c_payment_id: p.c_payment_id }).forEach(function (al) { var h = trx.get('c_allocationhdr', al.c_allocationhdr_id);
      if (h && h.isactive === 'Y' && al.isactive !== 'N') s = s.add(D(al.amount)); });
    return s;
  }
  function payTestAllocation(trx, p) {                                                       // MPayment.testAllocation :966-982
    var total = D(p.payamt); if (!Y(p.isreceipt)) total = total.negate();
    var test = total.compareTo(payAllocated(trx, p)) === 0, ch = test !== Y(p.isallocated);
    if (ch) trx.update('c_payment', p, { isallocated: test ? 'Y' : 'N' });
    return ch;
  }

  // CreditManagerInvoice.checkCreditStatus (model/credit :58-170) — base currency (convertBase identity for schema currency)
  function creditInvoice(trx, inv, action) {
    if (action === 'PR') {
      if (!Y(inv.issotrx)) return null;
      var d = T.dt(trx, inv.c_doctypetarget_id) || {};
      if ((d.docbasetype === 'ARC' && D(inv.grandtotal).signum() < 0) || (d.docbasetype === 'ARI' && D(inv.grandtotal).signum() > 0)) {
        var b0 = trx.get('c_bpartner', inv.c_bpartner_id); if (b0 && b0.socreditstatus === 'S') return '@BPartnerCreditStop@ - @TotalOpenBalance@=' + b0.totalopenbalance + ', @SO_CreditLimit@=' + b0.so_creditlimit;
      }
      return null;
    }
    var o = nz(inv.c_order_id) ? trx.get('c_order', inv.c_order_id) : null, fromPOS = !!(o && nz(o.c_pos_id));
    var bp = trx.get('c_bpartner', inv.c_bpartner_id); if (!bp) return null;
    var amt = D(inv.grandtotal); if (isCM(trx, inv)) amt = amt.negate();                     // getGrandTotal(true) — CM adjusted
    var cv = T.toBase(trx, inv, amt); if (cv.err) return cv.err;                              // :100-127 convertBase / override rate; null -> ErrorConvertingCurrencyToBaseCurrency
    amt = cv.amt;
    if (action === 'RE') amt = amt.negate();
    var bal = D(bp.totalopenbalance), ch = {};
    if (Y(inv.issotrx)) {
      bal = bal.add(amt);
      if (!bp.firstsale) ch.firstsale = inv.dateinvoiced;
      ch.actuallifetimevalue = N(bp.actuallifetimevalue == null ? amt : D(bp.actuallifetimevalue).add(amt));
      ch.so_creditused = N(bp.so_creditused == null ? amt : D(bp.so_creditused).add(amt));
    } else bal = bal.subtract(amt);
    if (!(inv.paymentrule === 'B' && !fromPOS)) ch.totalopenbalance = N(bal);                 // :163-166 the cash payment already did it
    var after = Object.assign({}, bp, ch);
    ch.socreditstatus = T.creditStatus(trx, after, after.totalopenbalance);
    trx.update('c_bpartner', bp, ch);
    return null;
  }

  // ══ MInvoice DocAction (prepareIt :1716-1820, completeIt :1965-2345) ═══════════════════════════════════════════
  var MInvoice = {
    prepareIt: function (trx, inv) {
      var m = fire(trx, 'BEFORE_PREPARE', 'c_invoice', inv); if (m) { T.msg(trx, m); return 'IN'; }
      var d = T.dt(trx, inv.c_doctypetarget_id);
      if (!d || !T.periodOpen(trx, inv.dateacct, d.docbasetype, inv.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return 'IN'; }   // testPeriodOpen throws
      if (!invLines(trx, inv).length) { T.msg(trx, '@NoLines@'); return 'IN'; }
      if (String(inv.c_doctype_id || 0) !== String(inv.c_doctypetarget_id)) trx.update('c_invoice', inv, { c_doctype_id: inv.c_doctypetarget_id });
      if (!nz(inv.c_doctype_id)) { T.msg(trx, 'No Document Type'); return 'IN'; }
      calculateInvoiceTaxTotal(trx, inv); inv = trx.get('c_invoice', inv.c_invoice_id);
      if (D(inv.grandtotal).signum() !== 0 && (inv.paymentrule === 'P' || inv.paymentrule === 'D')) {   // MInvoice.java:1750-1757
        if (!MO.createPaySchedule(trx, 'c_invoice', inv)) { T.msg(trx, '@ErrorPaymentSchedule@'); return 'IN'; }
        inv = trx.get('c_invoice', inv.c_invoice_id);
      } else if (trx.find('c_invoicepayschedule', { c_invoice_id: inv.c_invoice_id }).length) { T.msg(trx, '@ErrorPaymentSchedule@'); return 'IN'; }   // :1758-1764
      var cm = creditInvoice(trx, inv, 'PR'); if (cm) { T.msg(trx, cm); return 'IN'; }
      m = fire(trx, 'AFTER_PREPARE', 'c_invoice', inv); if (m) { T.msg(trx, m); return 'IN'; }
      if (inv.docaction !== 'CO') trx.update('c_invoice', inv, { docaction: 'CO' });
      trx._justPrepared = 'c_invoice:' + inv.c_invoice_id;
      return 'IP';
    },
    completeIt: function (trx, inv) {
      if (trx._justPrepared !== 'c_invoice:' + inv.c_invoice_id) { var st = MInvoice.prepareIt(trx, inv); if (st !== 'IP') return st; }
      trx._justPrepared = null;
      var m = fire(trx, 'BEFORE_COMPLETE', 'c_invoice', inv); if (m) { T.msg(trx, m); return 'IN'; }
      if (!Y(inv.isapproved)) trx.update('c_invoice', inv, { isapproved: 'Y' });
      var o = nz(inv.c_order_id) ? trx.get('c_order', inv.c_order_id) : null, fromPOS = !!(o && nz(o.c_pos_id));
      if (inv.paymentrule === 'B' && !fromPOS) {                                              // :2008-2073 Cash → payment
        var ba = trx.find('c_bankaccount', { ad_org_id: inv.ad_org_id }).filter(function (b) { return b.isactive !== 'N' && String(b.c_currency_id) === String(inv.c_currency_id); })
          .sort(function (a, b) { return (b.isdefault === 'Y') - (a.isdefault === 'Y'); })[0];
        if (!ba) { T.msg(trx, '@NoAccountOrgCurrency@'); return 'IN'; }
        var dbt = Y(inv.issotrx) ? 'ARR' : 'APP';
        var dts = trx.q("SELECT * FROM c_doctype WHERE ad_client_id=? AND docbasetype=? AND isactive='Y' ORDER BY isdefault DESC, c_doctype_id", [trx.env.client, dbt]);   // MDocType.getOfDocBaseType
        if (!dts.length) { T.msg(trx, 'No document type '); return 'IN'; }
        var pdt = dts.filter(function (x) { return String(x.ad_org_id) === String(inv.ad_org_id); })[0] || dts[0];
        var p = createPayment(trx, { ad_org_id: inv.ad_org_id, tendertype: 'X', c_bankaccount_id: ba.c_bankaccount_id, c_bpartner_id: inv.c_bpartner_id,
          c_invoice_id: inv.c_invoice_id, c_currency_id: inv.c_currency_id, c_doctype_id: pdt.c_doctype_id, payamt: N(isCM(trx, inv) ? D(inv.grandtotal).negate() : D(inv.grandtotal)),
          isprepayment: 'N', dateacct: inv.dateacct, datetrx: inv.dateinvoiced });
        var pr = ML.processIt(trx, 'c_payment', p.c_payment_id, 'CO');
        if (!pr.ok) { T.msg(trx, 'Cannot Complete the Payment : [' + (pr.msg || '') + ']'); return 'IN'; }
      }
      inv = trx.get('c_invoice', inv.c_invoice_id);
      var so = Y(inv.issotrx), cmf = isCM(trx, inv), rmaFail = null;
      invLines(trx, inv).forEach(function (l) {
        if (!so && nz(l.m_inoutline_id) && nz(l.m_product_id)) {                             // :2083-2108 Inv-Receipt match
          var rl = trx.get('m_inoutline', l.m_inoutline_id), rcv = rl ? trx.get('m_inout', rl.m_inout_id) : null;
          if (rcv && Y(rcv.processed)) {
            var mv = rcv.movementtype.charAt(1) === '-' ? D(rl.movementqty).negate() : D(rl.movementqty), mq = cmf ? D(l.qtyinvoiced).negate() : D(l.qtyinvoiced);
            if (mv.compareTo(mq) < 0) mq = mv;
            var mis = ML.save(trx, 'm_matchinv', null, ML.newPO(trx, 'm_matchinv', { ad_org_id: l.ad_org_id, c_invoiceline_id: l.c_invoiceline_id, m_inoutline_id: l.m_inoutline_id,   // MInvoice.completeIt :2095-2101 saveEx: PO.saveNew numbers it
              m_product_id: l.m_product_id, m_attributesetinstance_id: l.m_attributesetinstance_id || 0, qty: N(mq), datetrx: inv.dateinvoiced, dateacct: inv.dateacct, processed: 'Y' }));
            if (!mis.ok) throw new Error('Could not create Invoice Matching: ' + mis.error);
          }
        }
        if (nz(l.c_orderline_id) && (so || !nz(l.m_product_id))) {                            // :2111-2124
          var ol = trx.get('c_orderline', l.c_orderline_id);
          if (ol && l.qtyinvoiced != null) trx.update('c_orderline', ol, { qtyinvoiced: N(D(ol.qtyinvoiced).add(cmf ? D(l.qtyinvoiced).negate() : D(l.qtyinvoiced))) });
        } else if (nz(l.c_orderline_id) && !so && nz(l.m_product_id) && !MO.isReversal(trx, 'c_invoice', inv.c_invoice_id)) {   // :2125-2160 Order Invoiced Qty updated via Matching Inv-PO (also created from MInOut when the invoice exists before the shipment)
          var MMp = matchMod(), pq = cmf ? D(l.qtyinvoiced).negate() : D(l.qtyinvoiced);
          var mpo = MMp.create(trx, trx.get('c_invoiceline', l.c_invoiceline_id), null, inv.dateinvoiced, pq);
          if (mpo) {
            if (!mpo.save()) { T.msg(trx, 'Could not create PO Matching'); return 'IN'; }
            if (!Y(mpo.get('posted'))) MO.addDocsPostProcess(trx, 'm_matchpo', mpo.row);
            MMp.miGetInvoiceLine(trx, l.c_invoiceline_id).forEach(function (mi) { if (!Y(mi.posted)) MO.addDocsPostProcess(trx, 'm_matchinv', mi); });
          }
        }
        if (nz(l.m_rmaline_id)) {                                                             // :2171-2185 Update QtyInvoiced RMA Line
          var rml = trx.get('m_rmaline', l.m_rmaline_id);
          if (rml) { var rr = ML.save(trx, 'm_rmaline', rml, { qtyinvoiced: N(D(rml.qtyinvoiced).add(D(l.qtyinvoiced))) }); if (!rr.ok && !rmaFail) rmaFail = 'Could not update RMA Line: ' + rr.error; }   // :2178-2182 m_processMsg + Invalid (reported after the loop)
        }
      });
      if (rmaFail) { T.msg(trx, rmaFail); return 'IN'; }
      var ce = creditInvoice(trx, inv, 'CO'); if (ce) { T.msg(trx, ce); return 'IN'; }
      if (nz(inv.ad_user_id) && trx.env.now) { var u = trx.get('ad_user', inv.ad_user_id);   // :2193-2203 user last contact
        if (u) trx.update('ad_user', u, { lastcontact: trx.env.now, lastresult: 'Invoice: ' + inv.documentno }); }
      inv = trx.get('c_invoice', inv.c_invoice_id);
      // MInvoice.completeIt :2217-2218 "Update Project" -> updateProjectInvoiceAmt(false) :3596-3631 (measured on :8108, W-PROJ-PROCS-LEGACY SG1: C_Project.InvoicedAmt 0 -> 667.5): a SALES invoice of a project adds its
      //   GrandTotal (credit memo negated, getGrandTotal(true)) in the project's currency to C_Project.InvoicedAmt. The Java ignores the returned status (a failed conversion leaves the project alone here).
      if (Y(inv.issotrx) && nz(inv.c_project_id)) {
        var prj = trx.get('c_project', inv.c_project_id);
        if (prj) {
          var amt = isCM(trx, inv) ? D(inv.grandtotal).negate() : D(inv.grandtotal);
          if (String(prj.c_currency_id) !== String(inv.c_currency_id)) amt = T.convert(trx, amt, inv.c_currency_id, prj.c_currency_id, inv.dateacct, 0, inv.ad_org_id);
          if (amt != null) { var pr2 = ML.save(trx, 'c_project', prj, { invoicedamt: N(D(prj.invoicedamt == null ? 0 : prj.invoicedamt).add(amt)) }); if (!pr2.ok) trx.say('§MODEL-SEVERE MInvoice.updateProjectInvoiceAmt Could not update Project: ' + pr2.error); }
        }
      }
      if (inv.paymentrule === 'B') invTestAllocation(trx, inv, true);                          // :2321-2327
      m = fire(trx, 'AFTER_COMPLETE', 'c_invoice', inv); if (m) { T.msg(trx, m); return 'IN'; }
      setProcessedInv(trx, inv, 'Y');
      trx.update('c_invoice', inv, { docaction: 'CL' });
      return 'CO';
    },
    // MInvoice.voidIt :2480-2569
    voidIt: function (trx, inv) {
      if (/^(CL|RE|VO)$/.test(inv.docstatus || '')) { trx.update('c_invoice', inv, { docaction: '--' }); T.msg(trx, 'Document Closed: ' + inv.docstatus); return false; }   // :2484-2491
      if (/^(DR|IN|IP|AP|NA)$/.test(inv.docstatus || 'DR')) {                                    // :2494-2533 not processed
        var m = fire(trx, 'BEFORE_VOID', 'c_invoice', inv); if (m) { T.msg(trx, m); return false; }
        var voided = T.msgText(trx, 'Voided');
        invLinesAll(trx, inv).forEach(function (l) {
          var old = D(l.qtyinvoiced); if (old.signum() === 0) return;
          var ch = { qtyentered: 0, qtyinvoiced: 0, taxamt: 0, linenetamt: 0, linetotalamt: 0, description: l.description == null || l.description === '' ? voided + ' (' + old.toString() + ')' : l.description + ' | ' + voided + ' (' + old.toString() + ')' };   // setQty(ZERO) + addDescription
          if (nz(l.m_inoutline_id)) {                                                             // :2519-2525 unlink the shipment line
            var r0 = ML.save(trx, 'm_inoutline', trx.get('m_inoutline', l.m_inoutline_id), { isinvoiced: 'N' }); if (!r0.ok) throw new Error('SaveError m_inoutline: ' + r0.error);
            ch.m_inoutline_id = null;
          }
          var r1 = ML.save(trx, 'c_invoiceline', l, ch); if (!r1.ok) throw new Error('SaveError c_invoiceline: ' + r1.error);
        });
        var cur = trx.get('c_invoice', inv.c_invoice_id);
        T.addDescription(trx, 'c_invoice', cur, voided);                                         // :2530-2532
        trx.update('c_invoice', trx.get('c_invoice', inv.c_invoice_id), { ispaid: 'Y', c_payment_id: null });
      } else {                                                                                   // :2534-2559 processed → reverse
        var d = T.dt(trx, inv.c_doctype_id), accrual = !T.periodOpen(trx, inv.dateacct, d.docbasetype, inv.ad_org_id) || !MO.backDateAllowed(trx, inv.dateacct);
        return accrual ? MInvoice.reverseAccrualIt(trx, inv) : MInvoice.reverseCorrectIt(trx, inv);
      }
      var m2 = fire(trx, 'AFTER_VOID', 'c_invoice', inv); if (m2) { T.msg(trx, m2); return false; }   // :2561-2564
      setProcessedInv(trx, trx.get('c_invoice', inv.c_invoice_id), 'Y');
      trx.update('c_invoice', trx.get('c_invoice', inv.c_invoice_id), { docaction: '--', docstatus: 'VO' });   // DocumentEngine.voidIt :594-611 → VO
      return true;
    },
    // MInvoice.closeIt :2576-2592
    closeIt: function (trx, inv) {
      var m = fire(trx, 'BEFORE_CLOSE', 'c_invoice', inv); if (m) { T.msg(trx, m); return false; }
      setProcessedInv(trx, trx.get('c_invoice', inv.c_invoice_id), 'Y');
      trx.update('c_invoice', trx.get('c_invoice', inv.c_invoice_id), { docaction: '--' });
      m = fire(trx, 'AFTER_CLOSE', 'c_invoice', inv); if (m) { T.msg(trx, m); return false; }
      return true;
    },
    // MInvoice.reverseCorrectIt :2599-2619 / reverseAccrualIt :2839-2859 — reverse() leaves this invoice RE (:2780)
    reverseCorrectIt: function (trx, inv) { return PXI.inTrxRuntime(trx, function () { return invReverseIt(trx, inv, false); }); },   // MSysConfig / MProductPricing read through this Trx
    reverseAccrualIt: function (trx, inv) { return PXI.inTrxRuntime(trx, function () { return invReverseIt(trx, inv, true); }); },
    approveIt: function (trx, i) { trx.update('c_invoice', i, { isapproved: 'Y' }); return true; },
    getSummary: function (trx, i) { return (i.documentno || '') + ': Grand Total=' + i.grandtotal + (i.description ? ' - ' + i.description : ''); }
  };
  function invLinesAll(trx, i) { return trx.find('c_invoiceline', { c_invoice_id: i.c_invoice_id }, ['line', 'c_invoiceline_id']); }   // MInvoice.getLines(false) :883 ORDER BY Line, C_InvoiceLine_ID
  function matchMod() { return (typeof module !== 'undefined' && module.exports) ? require('./model_match') : (typeof window !== 'undefined' ? window.ModelMatch : globalThis.ModelMatch); }
  function invReverseIt(trx, inv, accrual) {
    var tb = accrual ? 'REVERSEACCRUAL' : 'REVERSECORRECT';
    var m = fire(trx, 'BEFORE_' + tb, 'c_invoice', inv); if (m) { T.msg(trx, m); return false; }
    var reversal = invReverse(trx, inv, accrual);
    if (!reversal) return false;
    m = fire(trx, 'AFTER_' + tb, 'c_invoice', trx.get('c_invoice', inv.c_invoice_id)); if (m) { T.msg(trx, m); return false; }
    T.msg(trx, reversal.documentno);
    return true;
  }
  // MInvoice.reverse(accrual) :2626-2814
  function invReverse(trx, inv, accrual) {
    var so = Y(inv.issotrx), dtRow = T.dt(trx, inv.c_doctype_id);
    var reversalDate = accrual ? trx.env.date : inv.dateacct; if (reversalDate == null) reversalDate = trx.env.date;   // :2627-2631
    var reversalDateInvoiced = accrual ? reversalDate : inv.dateinvoiced;
    if (!T.periodOpen(trx, reversalDate, dtRow.docbasetype, inv.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return null; }       // :2633 MPeriod.testPeriodOpen (throws)
    if (!MO.backDateAllowed(trx, reversalDate)) { T.msg(trx, '@BackDateTrxNotAllowed@'); return null; }           // :2634 testBackDateTrxAllowed (throws)
    var bd = MO.backDateCostingNamed(trx); if (bd) { T.msg(trx, bd); return null; }            // :2636-2641 periodClosedCheckForBackDateTrx
    var ra = reverseAllocations(trx, accrual, inv.c_invoice_id); if (ra) { T.msg(trx, ra); return null; }   // :2644
    if (!so) { T.msg(trx, 'MInvoice.reverse AP matching (MatchPOAutoMatch.unmatch / MMatchInv.reverse / MMatchPO.reverse, MInvoice.java:2646-2692) not ported — named (P2P lane)'); return null; }
    inv = trx.get('c_invoice', inv.c_invoice_id);                                              // :2694 load()
    var docNo = T.sysConfigBool('Invoice_ReverseUseNewNumber', true, inv.ad_client_id) ? null : inv.documentno + '^';   // :2697-2700
    var rv = MInvoice_copyFrom(trx, inv, reversalDateInvoiced, reversalDate, inv.c_doctype_id, so, false, true, docNo);
    if (!rv) { T.msg(trx, 'Could not create Invoice Reversal'); return null; }
    var revId = rv.c_invoice_id; MO.setReversal(trx, 'c_invoice', revId);                     // :2707
    var oLines = invLinesAll(trx, inv), rLines = invLinesAll(trx, rv);
    for (var i = 0; i < rLines.length; i++) {                                                   // :2710-2732 Reverse Line Qty
      var o = oLines[i], r = ML.save(trx, 'c_invoiceline', rLines[i], { qtyentered: N(D(o.qtyentered).negate()), qtyinvoiced: N(D(o.qtyinvoiced).negate()),
        linenetamt: N(D(o.linenetamt).negate()), taxamt: N(D(o.taxamt).negate()), linetotalamt: N(D(o.linetotalamt).negate()),
        priceactual: o.priceactual, pricelist: o.pricelist, pricelimit: o.pricelimit, priceentered: o.priceentered, c_uom_id: o.c_uom_id });
      if (!r.ok) { T.msg(trx, 'Could not correct Invoice Reversal Line'); return null; }
    }
    rv = trx.get('c_invoice', revId);
    var hr = ML.save(trx, 'c_invoice', rv, { c_order_id: inv.c_order_id, reversal_id: inv.c_invoice_id,   // :2733-2738
      description: rv.description == null || rv.description === '' ? '{->' + inv.documentno + ')' : rv.description + ' | {->' + inv.documentno + ')' });
    if (!hr.ok) throw new Error('SaveError c_invoice: ' + hr.error);
    var res = ML.processIt(trx, 'c_invoice', revId, 'CO');                                     // :2743-2747
    if (!res.ok) { T.msg(trx, 'Reversal ERROR: ' + (res.msg || res.status)); return null; }
    ra = reverseAllocations(trx, accrual, revId); if (ra) { T.msg(trx, ra); return null; }     // :2749
    rv = trx.get('c_invoice', revId);
    trx.update('c_invoice', rv, { c_payment_id: null, ispaid: 'Y' });                          // :2751-2752
    MInvoice.closeIt(trx, trx.get('c_invoice', revId));                                         // :2753
    trx.update('c_invoice', trx.get('c_invoice', revId), { processing: 'N', docstatus: 'RE', docaction: '--' });   // :2754-2757
    rv = trx.get('c_invoice', revId);
    invLinesAll(trx, inv).forEach(function (il) {                                               // :2762-2775 Clean up Reversed (this)
      if (!nz(il.m_inoutline_id)) return;
      var r0 = ML.save(trx, 'm_inoutline', trx.get('m_inoutline', il.m_inoutline_id), { isinvoiced: 'N' }); if (!r0.ok) throw new Error('SaveError m_inoutline: ' + r0.error);
      var r1 = ML.save(trx, 'c_invoiceline', trx.get('c_invoiceline', il.c_invoiceline_id), { m_inoutline_id: null }); if (!r1.ok) throw new Error('SaveError c_invoiceline: ' + r1.error);
    });
    // :2785-2812 Create Allocation — the original's header changes (:2759-2783: description, Processed, Reversal_ID, RE, --, C_Payment_ID 0, IsPaid) are
    // in-memory in Java and saved by the CALLER after this method; they are written below, after the allocation, in the same order.
    var gt = isCM(trx, inv) ? D(inv.grandtotal).negate() : D(inv.grandtotal); if (!so) gt = gt.negate();   // getGrandTotal(true)
    var label = (trx.q("SELECT name AS n FROM ad_element WHERE lower(columnname)='c_invoice_id'")[0] || {}).n || 'C_Invoice_ID';   // Msg.translate(ctx, "C_Invoice_ID")
    var h = newAllocationHdr(trx, { ad_org_id: inv.ad_org_id, ismanual: 'N', datetrx: reversalDate, dateacct: reversalDate, c_currency_id: inv.c_currency_id, description: label + ': ' + inv.documentno + '/' + rv.documentno });
    [[inv.c_invoice_id, gt], [revId, gt.negate()]].forEach(function (x) {                      // :2794-2806 MAllocationLine(alloc, amt, 0, 0, 0)
      var rl = ML.save(trx, 'c_allocationline', null, ML.newPO(trx, 'c_allocationline', { c_allocationhdr_id: h.c_allocationhdr_id, ad_org_id: h.ad_org_id, amount: N(x[1]), discountamt: 0, writeoffamt: 0, overunderamt: 0, c_invoice_id: x[0] }));
      if (!rl.ok) throw new Error('SaveError c_allocationline: ' + rl.error);
    });
    var ar = ML.processIt(trx, 'c_allocationhdr', h.c_allocationhdr_id, 'CO');                 // :2807-2809 (throws AdempiereException)
    if (!ar.ok) { T.msg(trx, 'FailedProcessingDocument - ' + (ar.msg || ar.status)); return null; }
    var cur = trx.get('c_invoice', inv.c_invoice_id);
    T.addDescription(trx, 'c_invoice', cur, '(' + rv.documentno + '<-)');
    setProcessedInv(trx, trx.get('c_invoice', inv.c_invoice_id), 'Y');
    trx.update('c_invoice', trx.get('c_invoice', inv.c_invoice_id), { reversal_id: revId, docstatus: 'RE', docaction: '--', c_payment_id: null, ispaid: 'Y' });
    return trx.get('c_invoice', revId);
  }
  // MInvoice.reverseAllocations(accrual, invoiceID) :2821-2832 over MAllocationHdr.getOfInvoice :105-130 (active headers with a line on the invoice)
  function reverseAllocations(trx, accrual, invId) {
    var seen = {}, hs = [];
    trx.find('c_allocationline', { c_invoice_id: invId }).forEach(function (l) { if (seen[l.c_allocationhdr_id]) return; seen[l.c_allocationhdr_id] = 1; var h = trx.get('c_allocationhdr', l.c_allocationhdr_id); if (h && h.isactive === 'Y') hs.push(h); });
    hs.sort(function (a, b) { return MO.idNum(a.c_allocationhdr_id) - MO.idNum(b.c_allocationhdr_id); });
    for (var i = 0; i < hs.length; i++) {
      var h = trx.get('c_allocationhdr', hs[i].c_allocationhdr_id);
      if (accrual) return 'MAllocationHdr.reverseAccrualIt → reverseIt(accrual) copyFrom path (MAllocationHdr.java:869-900) not ported — named';
      trx.update('c_allocationhdr', h, { docaction: 'RC' });
      if (!MAllocationHdr.reverseCorrectIt(trx, trx.get('c_allocationhdr', h.c_allocationhdr_id))) return 'Could not reverse allocation ' + h.documentno + (trx._msg ? ' - ' + trx._msg : '');   // the boolean is ignored in Java; a refusal here is a named not-ported path
    }
    return null;
  }
  // MInvoice.copyFrom(from, dateDoc, dateAcct, C_DocTypeTarget_ID, isSOTrx, counter, trxName, setOrder, documentNo) :255-330
  function MInvoice_copyFrom(trx, from, dateDoc, dateAcct, dtTargetId, isSOTrx, counter, setOrder, documentNo) {
    if (counter) throw new Error('MInvoice.copyFrom(counter=true) — counter documents not ported (named)');
    var to = ML.newRecord(trx, 'c_invoice', {});                                                // new MInvoice(ctx, 0) → setInitialDefaults
    ML.copyValues(trx, 'c_invoice', from, to, from.ad_client_id, from.ad_org_id);               // :259
    to.set('documentno', documentNo == null ? null : documentNo);                              // :260-261
    to.set('docstatus', 'DR').set('docaction', 'CO').set('c_doctype_id', 0).set('c_doctypetarget_id', dtTargetId).set('issotrx', isSOTrx ? 'Y' : 'N');   // :263-268
    to.set('dateinvoiced', dateDoc).set('dateacct', dateAcct).set('dateprinted', null).set('isprinted', 'N');   // :270-273
    to.set('isapproved', 'N').set('c_payment_id', null).set('c_cashline_id', null).set('ispaid', 'N').set('isindispute', 'N');   // :275-279
    to.set('grandtotal', 0).set('totallines', 0).set('istransferred', 'N').set('posted', 'N').set('processed', 'N').set('processing', 'N').set('isselfservice', 'N');   // :282-292
    if (!setOrder) to.set('c_order_id', null);
    to.set('ref_invoice_id', null);                                                             // :315-316
    if (!to.save()) throw new Error('SaveError c_invoice: ' + to.error);                       // :318 saveEx
    var toRow = trx.get('c_invoice', to.id());
    if (PXI.copyLinesForReversal(trx, toRow, from, counter, setOrder) === 0) throw new Error('Could not create Invoice Lines');   // :323-324 copyLinesFrom(from, counter, setOrder) (copyClientOrg=true :937-939)
    return trx.get('c_invoice', to.id());
  }

  // ══ MPayment ═════════════════════════════════════════════════════════════════════════════════════════════════
  function createPayment(trx, f) {
    var d = T.dt(trx, f.c_doctype_id) || {};
    var row = ML.newPO(trx, 'c_payment', Object.assign({ isreceipt: Y(d.issotrx) ? 'Y' : 'N', docstatus: 'DR', docaction: 'CO' }, f));   // MPayment.beforeSave: IsReceipt ← doctype
    var r = ML.save(trx, 'c_payment', null, row);
    return r.row;
  }
  var MPayment = {
    prepareIt: function (trx, p) {                                                          // :1905-2036
      var m = fire(trx, 'BEFORE_PREPARE', 'c_payment', p); if (m) { T.msg(trx, m); return 'IN'; }
      if (!T.periodOpen(trx, p.dateacct, Y(p.isreceipt) ? 'ARR' : 'APP', p.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return 'IN'; }
      if (nz(p.c_order_id) && !nz(p.c_invoice_id)) { var o = trx.get('c_order', p.c_order_id); if (o && o.docstatus === 'WP') { T.msg(trx, 'WebOrder WaitingPayment completion (MPayment.java:1930) not ported — named'); return 'IN'; } }
      if (!Y(p.isreceipt)) { var bp = trx.get('c_bpartner', p.c_bpartner_id); if (bp && (bp.socreditstatus === 'S' || bp.socreditstatus === 'H')) { T.msg(trx, bp.socreditstatus === 'S' ? '@BPartnerCreditStop@' : '@BPartnerCreditHold@'); return 'IN'; } }
      m = fire(trx, 'AFTER_PREPARE', 'c_payment', p); if (m) { T.msg(trx, m); return 'IN'; }
      if (p.docaction !== 'CO') trx.update('c_payment', p, { docaction: 'CO' });
      trx._justPrepared = 'c_payment:' + p.c_payment_id;
      return 'IP';
    },
    completeIt: function (trx, p) {                                                         // :2038-2130
      if (trx._justPrepared !== 'c_payment:' + p.c_payment_id) { var st = MPayment.prepareIt(trx, p); if (st !== 'IP') return st; }
      trx._justPrepared = null;
      var m = fire(trx, 'BEFORE_COMPLETE', 'c_payment', p); if (m) { T.msg(trx, m); return 'IN'; }
      if (!Y(p.isapproved)) trx.update('c_payment', p, { isapproved: 'Y' });
      if (nz(p.c_charge_id)) trx.update('c_payment', p, { isallocated: 'Y' });
      var created = false;                                                                  // CreditManagerPayment :68-128
      if (!nz(p.c_charge_id)) { created = allocateIt(trx, p); payTestAllocation(trx, trx.get('c_payment', p.c_payment_id)); }
      if (nz(p.c_bpartner_id) && !nz(p.c_invoice_id) && !nz(p.c_charge_id) && !trx.find('c_paymentallocate', { c_payment_id: p.c_payment_id }).length && !created) {
        var bp = trx.get('c_bpartner', p.c_bpartner_id), nb = D(bp.totalopenbalance);
        nb = Y(p.isreceipt) ? nb.subtract(D(p.payamt)) : nb.add(D(p.payamt));
        trx.update('c_bpartner', bp, { totalopenbalance: N(nb), socreditstatus: T.creditStatus(trx, bp, nb) });
      }
      var bacc = trx.get('c_bankaccount', p.c_bankaccount_id);
      if (bacc && bacc.banktype === 'C') { T.msg(trx, 'cashbook payment → C_CashLine (MPayment.java:2085) not ported — named'); return 'IN'; }
      p = trx.get('c_payment', p.c_payment_id);
      if (nz(p.c_invoice_id)) { var inv = trx.get('c_invoice', p.c_invoice_id); if (inv && String(inv.c_payment_id) !== String(p.c_payment_id)) trx.update('c_invoice', inv, { c_payment_id: p.c_payment_id }); }   // :2110-2119
      if (nz(p.c_order_id)) { var ord = trx.get('c_order', p.c_order_id); if (ord && String(ord.c_payment_id) !== String(p.c_payment_id)) trx.update('c_order', ord, { c_payment_id: p.c_payment_id }); }
      m = fire(trx, 'AFTER_COMPLETE', 'c_payment', p); if (m) { T.msg(trx, m); return 'IN'; }
      trx.update('c_payment', p, { processed: 'Y', docaction: 'CL' });
      return 'CO';
    },
    approveIt: function (trx, p) { trx.update('c_payment', p, { isapproved: 'Y' }); return true; },
    getSummary: function (trx, p) { return (p.documentno || '') + ': Payment Amount=' + p.payamt; }
  };
  // MPayment.allocateIt :2298 → allocateInvoice :2366-2410 (multi-PaymentAllocate / PaySelection named)
  function allocateIt(trx, p) {
    if (nz(p.c_invoice_id)) {
      var amt = D(p.payamt); if (D(p.overunderamt).signum() < 0 && amt.signum() > 0) amt = amt.add(D(p.overunderamt));
      var inv = trx.get('c_invoice', p.c_invoice_id);
      var dacct = String(inv.dateacct) > String(p.dateacct) ? inv.dateacct : p.dateacct;
      var hr = newAllocationHdr(trx, { ad_org_id: p.ad_org_id, ismanual: 'N', datetrx: p.datetrx, dateacct: dacct, c_currency_id: p.c_currency_id, description: 'Payment: ' + p.documentno + ' [1]' });
      var rc = Y(p.isreceipt);
      ML.save(trx, 'c_allocationline', null, ML.newPO(trx, 'c_allocationline', { c_allocationhdr_id: hr.c_allocationhdr_id, ad_org_id: hr.ad_org_id,
        amount: N(rc ? amt : amt.negate()), discountamt: N(rc ? D(p.discountamt) : D(p.discountamt).negate()), writeoffamt: N(rc ? D(p.writeoffamt) : D(p.writeoffamt).negate()),
        overunderamt: N(rc ? D(p.overunderamt) : D(p.overunderamt).negate()), c_bpartner_id: p.c_bpartner_id, c_order_id: null, c_invoice_id: p.c_invoice_id, c_payment_id: p.c_payment_id }));
      var r = ML.processIt(trx, 'c_allocationhdr', hr.c_allocationhdr_id, 'CO');
      if (!r.ok) throw new Error('FailedProcessingDocument - ' + (r.msg || r.status));
      return true;
    }
    if (trx.find('c_paymentallocate', { c_payment_id: p.c_payment_id }).length) throw new Error('MPayment.allocateIt multi-invoice C_PaymentAllocate (MPayment.java:2313) not ported — named');
    return false;
  }

  // new MAllocationHdr(ctx, IsManual, DateTrx, C_Currency_ID, description) :213-226 ∘ setInitialDefaults :189-202 (C_DocType_ID = MDocType.getDocType("CMA")) + save
  function newAllocationHdr(trx, f) {
    var h = ML.newPO(trx, 'c_allocationhdr', Object.assign({ docstatus: 'DR', docaction: 'CO' }, f));
    var adt = trx.q("SELECT c_doctype_id FROM c_doctype WHERE ad_client_id=? AND docbasetype='CMA' ORDER BY isdefault DESC, c_doctype_id", [trx.env.client])[0];
    if (adt && h.c_doctype_id == null) h.c_doctype_id = adt.c_doctype_id;
    var r = ML.save(trx, 'c_allocationhdr', null, h); if (!r.ok) throw new Error('SaveError c_allocationhdr: ' + r.error);
    return r.row;
  }
  // ══ MAllocationHdr (prepareIt :412-516, completeIt :518-560) + MAllocationLine.processIt :273-373 ═══════════════
  var MAllocationHdr = {
    prepareIt: function (trx, h) {
      var m = fire(trx, 'BEFORE_PREPARE', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return 'IN'; }
      if (!T.periodOpen(trx, h.dateacct, 'CMA', h.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return 'IN'; }
      var ls = trx.find('c_allocationline', { c_allocationhdr_id: h.c_allocationhdr_id }); if (!ls.length) { T.msg(trx, '@NoLines@'); return 'IN'; }
      var appr = Z;
      for (var i = 0; i < ls.length; i++) { var l = ls[i];
        appr = appr.add(D(l.writeoffamt)).add(D(l.discountamt));
        if (!nz(l.c_bpartner_id)) { T.msg(trx, 'No Business Partner'); return 'IN'; }
        if (nz(l.c_invoice_id)) { var iv = trx.get('c_invoice', l.c_invoice_id); if (iv && Y(iv.ispaid) && !/^(VO|RE)$/.test(iv.docstatus) && D(l.amount).signum() > 0) { T.msg(trx, '@ValidationError@ @C_Invoice_ID@ @IsPaid@'); return 'IN'; }
          if (iv && String(iv.dateacct) > String(h.dateacct)) { T.msg(trx, 'Wrong allocation date'); return 'IN'; } }
        if (nz(l.c_payment_id)) { var py = trx.get('c_payment', l.c_payment_id); if (py && String(py.dateacct) > String(h.dateacct)) { T.msg(trx, 'Wrong allocation date'); return 'IN'; } }
      }
      trx.update('c_allocationhdr', h, { approvalamt: N(appr) });
      m = fire(trx, 'AFTER_PREPARE', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return 'IN'; }
      if (h.docaction !== 'CO') trx.update('c_allocationhdr', h, { docaction: 'CO' });
      trx._justPrepared = 'c_allocationhdr:' + h.c_allocationhdr_id;
      return 'IP';
    },
    completeIt: function (trx, h) {
      if (trx._justPrepared !== 'c_allocationhdr:' + h.c_allocationhdr_id) { var st = MAllocationHdr.prepareIt(trx, h); if (st !== 'IP') return st; }
      trx._justPrepared = null;
      var m = fire(trx, 'BEFORE_COMPLETE', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return 'IN'; }
      if (!Y(h.isapproved)) trx.update('c_allocationhdr', h, { isapproved: 'Y' });
      var ls = trx.find('c_allocationline', { c_allocationhdr_id: h.c_allocationhdr_id }), bps = {};
      ls.forEach(function (l) { if (!bps[l.c_bpartner_id]) { bps[l.c_bpartner_id] = 1; T.setTotalOpenBalance(trx, l.c_bpartner_id); } });   // updateBP :954-968
      ls.forEach(function (l) {                                                               // MAllocationLine.processIt(false)
        var inv = nz(l.c_invoice_id) ? trx.get('c_invoice', l.c_invoice_id) : null;
        if (inv && String(l.c_bpartner_id) !== String(inv.c_bpartner_id)) trx.update('c_allocationline', l, { c_bpartner_id: inv.c_bpartner_id });
        if (nz(l.c_payment_id)) { var p = trx.get('c_payment', l.c_payment_id); payTestAllocation(trx, p); }
        if (nz(l.c_payment_id) && inv) {
          if (Y(inv.ispaid)) trx.update('c_invoice', inv, { c_payment_id: l.c_payment_id });
          if (nz(inv.c_order_id)) { var o = trx.get('c_order', inv.c_order_id); var iv2 = trx.get('c_invoice', inv.c_invoice_id); if (o) trx.update('c_order', o, { c_payment_id: iv2.c_payment_id || null }); }   // :320-327
        }
        if (nz(l.c_cashline_id) && inv) trx.update('c_invoice', inv, { c_cashline_id: l.c_cashline_id });
        if (inv) invTestAllocation(trx, trx.get('c_invoice', inv.c_invoice_id), false);
      });
      m = fire(trx, 'AFTER_COMPLETE', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return 'IN'; }
      trx.update('c_allocationhdr', h, { processed: 'Y', docaction: 'CL' });
      return 'CO';
    },
    // MAllocationHdr.voidIt :567-640
    voidIt: function (trx, h) {
      if (/^(CL|RE|VO)$/.test(h.docstatus || '')) { trx.update('c_allocationhdr', h, { docaction: '--' }); T.msg(trx, 'Document Closed: ' + h.docstatus); return false; }   // :572-578
      if (/^(DR|IN|IP|AP|NA)$/.test(h.docstatus || 'DR')) {                                      // :581-608 not processed
        var m = fire(trx, 'BEFORE_VOID', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return false; }
        var ls = trx.find('c_allocationline', { c_allocationhdr_id: h.c_allocationhdr_id }, ['c_allocationline_id']);
        allocUpdateBP(trx, ls);                                                                   // :593 updateBP
        ls.forEach(function (l) {
          var r = ML.save(trx, 'c_allocationline', l, { amount: 0, discountamt: 0, writeoffamt: 0, overunderamt: 0 }); if (!r.ok) throw new Error('SaveError c_allocationline: ' + r.error);
          PXI.inTrxRuntime(trx, function () { PXI.allocLineProcessIt(trx, r.row, true); });     // :603 Unlink invoices
        });
        T.addDescription(trx, 'c_allocationhdr', trx.get('c_allocationhdr', h.c_allocationhdr_id), T.msgText(trx, 'Voided'));
      } else {                                                                                   // :609-625 processed → reverse
        var accrual = !T.periodOpen(trx, h.datetrx, 'CMA', h.ad_org_id);
        return accrual ? MAllocationHdr.reverseAccrualIt(trx, h) : MAllocationHdr.reverseCorrectIt(trx, h);
      }
      var m2 = fire(trx, 'AFTER_VOID', 'c_allocationhdr', h); if (m2) { T.msg(trx, m2); return false; }
      trx.update('c_allocationhdr', trx.get('c_allocationhdr', h.c_allocationhdr_id), { processed: 'Y', docaction: '--', docstatus: 'VO' });   // :634-636 + DocumentEngine.voidIt → VO
      return true;
    },
    // MAllocationHdr.closeIt :647-664
    closeIt: function (trx, h) {
      var m = fire(trx, 'BEFORE_CLOSE', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return false; }
      trx.update('c_allocationhdr', h, { docaction: '--' });
      m = fire(trx, 'AFTER_CLOSE', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return false; }
      return true;
    },
    // MAllocationHdr.reverseCorrectIt :670-691 → reverseIt(false)
    reverseCorrectIt: function (trx, h) {
      var m = fire(trx, 'BEFORE_REVERSECORRECT', 'c_allocationhdr', h); if (m) { T.msg(trx, m); return false; }
      var ok = PXI.inTrxRuntime(trx, function () { return allocReverseIt(trx, h, false); });   // MSysConfig CASH_AS_PAYMENT read through this Trx
      m = fire(trx, 'AFTER_REVERSECORRECT', 'c_allocationhdr', trx.get('c_allocationhdr', h.c_allocationhdr_id)); if (m) { T.msg(trx, m); return false; }
      trx.update('c_allocationhdr', trx.get('c_allocationhdr', h.c_allocationhdr_id), { docaction: '--' });
      return ok;
    },
    // MAllocationHdr.reverseAccrualIt :694-715 → reverseIt(true): the accrual branch deep-copies the allocation (copyFrom :985-1010) — not ported, named
    reverseAccrualIt: function (trx, h) { T.msg(trx, 'MAllocationHdr.reverseIt(accrual) copyFrom path (MAllocationHdr.java:866-901) not ported — named'); return false; },
    approveIt: function (trx, h) { trx.update('c_allocationhdr', h, { isapproved: 'Y' }); return true; },
    getSummary: function (trx, h) { return (h.documentno || '') + ': Total=' + h.approvalamt; }
  };
  // MAllocationHdr.updateBP :954-968 — each distinct line BP: MBPartner.setTotalOpenBalance + save
  function allocUpdateBP(trx, ls) { var bps = {}; ls.forEach(function (l) { if (!bps[l.c_bpartner_id]) { bps[l.c_bpartner_id] = 1; T.setTotalOpenBalance(trx, l.c_bpartner_id); } }); }
  // MAllocationHdr.reverseIt(accrual=false) :845-947
  function allocReverseIt(trx, h, accrual) {
    if (h.isactive === 'N' || h.docstatus === 'VO' || h.docstatus === 'RE') { trx.say('§MODEL-WARN Allocation already reversed (not active) ' + h.c_allocationhdr_id); return true; }   // :847-857
    var reversalDate = accrual ? trx.env.date : h.dateacct; if (reversalDate == null) reversalDate = trx.env.date;
    if (!T.periodOpen(trx, reversalDate, 'CMA', h.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return false; }   // :864 MPeriod.testPeriodOpen (throws)
    if (accrual) { T.msg(trx, 'MAllocationHdr.reverseIt(accrual) copyFrom path (MAllocationHdr.java:866-901) not ported — named'); return false; }
    var ch = { isactive: 'N', documentno: (h.documentno || '') + '^', docstatus: 'RE' }; if (!Y(h.posted)) ch.posted = 'Y';   // :904-911 de-activate (save)
    var r = ML.save(trx, 'c_allocationhdr', h, ch); if (!r.ok) throw new Error('Cannot de-activate allocation');
    matchMod().factDeleteEx(trx, ML.tableIdOf(trx, 'c_allocationhdr'), h.c_allocationhdr_id);  // :914 MFactAcct.deleteEx
    var ls = trx.find('c_allocationline', { c_allocationhdr_id: h.c_allocationhdr_id }, ['c_allocationline_id']);   // :917 getLines(true)
    allocUpdateBP(trx, ls);                                                                     // :918-919
    ls.forEach(function (l) {                                                                   // :921-939
      var rl = ML.save(trx, 'c_allocationline', l, { isactive: 'N', amount: 0, discountamt: 0, writeoffamt: 0, overunderamt: 0 }); if (!rl.ok) throw new Error('SaveError c_allocationline: ' + rl.error);
      PXI.allocLineProcessIt(trx, rl.row, true);
    });
    T.addDescription(trx, 'c_allocationhdr', trx.get('c_allocationhdr', h.c_allocationhdr_id), T.msgText(trx, 'Voided'));   // :940
    trx.update('c_allocationhdr', trx.get('c_allocationhdr', h.c_allocationhdr_id), { processed: 'Y', docstatus: 'RE', docaction: '--' });   // :943-945
    return true;
  }

  // setInitialDefaults: MInvoice.java:438-465, MInvoiceLine.java:150-162, MPayment.java:147-177
  ML.registerModel('c_invoice', { initialDefaults: { docstatus: 'DR', docaction: 'CO', paymentrule: 'P', chargeamt: 0, totallines: 0, grandtotal: 0, issotrx: 'Y', istaxincluded: 'N', isapproved: 'N',
    isdiscountprinted: 'N', ispaid: 'N', sendemail: 'N', isprinted: 'N', istransferred: 'N', isselfservice: 'N', ispayschedulevalid: 'N', isindispute: 'N' } });
  // MInvoice.beforeSave :1190-1192 `if (getC_DocType_ID() == 0) setC_DocType_ID(0)` — stored as 0, not NULL (was masked by the AD-default stamping newPO no longer does)
  // §G6-b (bim-compiler prompts/SQLiteIDEMPIERE.md): MInvoice.beforeSave(new) :1144-1209 runs on EVERY save of a new invoice (one implementation: S.MInvoice_beforeSaveNew), as legacy's PO.save does.
  ML.registerModel('c_invoice', { beforeSave: function (trx, inv, isNew) {
    if (isNew && typeof PXI !== 'undefined' && PXI && typeof PXI.MInvoice_beforeSaveNew === 'function') {
      try { PXI.MInvoice_beforeSaveNew(trx, ML.rowView(inv), ML.legacyCtx(trx)); } catch (e) { return String(e && e.message || e); }
    }
    if (!nz(inv.c_doctype_id)) inv.c_doctype_id = 0; return null; } });
  ML.registerModel('c_invoiceline', { initialDefaults: { isdescription: 'N', isprinted: 'Y', linenetamt: 0, priceentered: 0, priceactual: 0, pricelimit: 0, pricelist: 0, m_attributesetinstance_id: 0, taxamt: 0, qtyentered: 0, qtyinvoiced: 0 } });
  // MPayment.beforeSave :670-790 — the derivations (gates on processed edits / IBAN / FX override named in the log when hit)
  ML.registerModel('c_payment', { beforeSave: function (trx, p, isNew) {
    if (!nz(p.c_bankaccount_id)) return '@Mandatory@: @C_BankAccount_ID@';
    if (nz(p.c_charge_id) && isNew) Object.assign(p, { c_order_id: null, c_invoice_id: null, writeoffamt: 0, discountamt: 0, isoverunderpayment: 'N', overunderamt: 0, isprepayment: 'N' });
    if (isNew) p.isprepayment = (!nz(p.c_charge_id) && nz(p.c_bpartner_id) && (nz(p.c_order_id) || (nz(p.c_project_id) && !nz(p.c_invoice_id)))) ? 'Y' : 'N';
    if (Y(p.isprepayment) && isNew) Object.assign(p, { writeoffamt: 0, discountamt: 0, isoverunderpayment: 'N', overunderamt: 0 });
    if (nz(p.c_doctype_id)) { var d = T.dt(trx, p.c_doctype_id); if (d) p.isreceipt = Y(d.issotrx) ? 'Y' : 'N'; }
    if (p.dateacct == null) p.dateacct = p.datetrx;
    if (!Y(p.isoverunderpayment)) p.overunderamt = 0;
    if (!Y(p.processed)) {   // MPayment.beforeSave :828-893 - no FX override -> no rate / converted amount; a tender that is not a credit card carries no card fields
      if (!Y(p.isoverridecurrencyrate)) Object.assign(p, { currencyrate: null, convertedamt: null });
      if (p.tendertype !== 'C') Object.assign(p, { creditcardtype: null, creditcardnumber: null, creditcardvv: null, creditcardexpmm: null, creditcardexpyy: null }); }
    if (isNew && !nz(p.c_charge_id)) { var ba = trx.get('c_bankaccount', p.c_bankaccount_id); if (ba && nz(ba.ad_org_id)) p.ad_org_id = ba.ad_org_id; }
    return null; } });
  ML.registerModel('c_payment', { initialDefaults: { docaction: 'CO', docstatus: 'DR', trxtype: 'S', r_avsaddr: 'X', r_avszip: 'X', isreceipt: 'Y', isapproved: 'N', isreconciled: 'N', isallocated: 'N',
    isonline: 'N', isselfservice: 'N', isdelayedcapture: 'N', isprepayment: 'N', payamt: 0, discountamt: 0, taxamt: 0, writeoffamt: 0, isoverunderpayment: 'N', overunderamt: 0, tendertype: 'K' } });   // setOverUnderAmt(0) :1440-1444 resets the flag to N
  // MAllocationLine.beforeSave :209-231 — BP / Order from the invoice
  ML.registerModel('c_allocationline', { beforeSave: function (trx, l, isNew) {
    var h = trx.get('c_allocationhdr', l.c_allocationhdr_id); if (isNew && h && Y(h.processed)) return 'ParentComplete';
    var inv = nz(l.c_invoice_id) ? trx.get('c_invoice', l.c_invoice_id) : null;
    if (!nz(l.c_bpartner_id) && inv) l.c_bpartner_id = inv.c_bpartner_id;
    if (!nz(l.c_order_id) && inv) l.c_order_id = inv.c_order_id;
    return null; } });
  // AD_ModelValidator "FixedAssets" = org.idempiere.fa.model.ModelValidator.modelChange_InvoiceLine :142-205 — runs on EVERY
  // invoice line in core: BEFORE_NEW/CHANGE sets A_CreateAsset/IsFixedAssetInvoice from the product; AFTER_* rolls the flag
  // onto the header. Registered as validators (the AD_ModelValidator mechanism), writing through ctx.trx.
  function faBefore(ctx, info) {
    var l = info.record, trx = ctx.trx, p = nz(l.m_product_id) && trx ? trx.get('m_product', l.m_product_id) : null, asset = !!(p && T.isCreateAsset(trx, p));   // :152-157 MProduct.isCreateAsset = the CATEGORY's asset group
    (info.derived = info.derived || {});
    l.a_createasset = asset ? 'Y' : 'N'; l.isfixedassetinvoice = asset ? 'Y' : 'N';                                       // :159-169
    if (asset) l.a_asset_group_id = T.assetGroupId(trx, p); else { l.a_asset_group_id = null; l.a_asset_id = null; }
    // :173-190 (Expense without an asset, zero line amount, stocked asset product) never runs from the validator: modelChange passes SetGetUtil.wrap(po) (:105), MInvoiceLine is not a SetGetModel,
    //   so wrap returns an anonymous wrapper (SetGetUtil.java:665-689) and `m instanceof MInvoiceLine` (:173) is false. Measured on the pilot: a zero-amount line of an asset product is saved.
    return null;
  }
  function faAfter(ctx, info) {
    var trx = ctx.trx; if (!trx) return null;
    var inv = trx.get('c_invoice', info.record.c_invoice_id); if (!inv) return null;
    var v = trx.find('c_invoiceline', { c_invoice_id: inv.c_invoice_id }).filter(function (x) { return x.isdescription !== 'Y'; }).some(function (x) { return x.isfixedassetinvoice === 'Y'; }) ? 'Y' : 'N';
    trx.update('c_invoice', inv, { isfixedassetinvoice: v });
    return null;
  }
  if (ML.MV && ML.MV.registerValidator) {
    ['BEFORE_NEW', 'BEFORE_CHANGE'].forEach(function (t) { ML.MV.registerValidator('C_InvoiceLine', t, 'FixedAssets.modelChange_InvoiceLine', faBefore); });
    ['AFTER_NEW', 'AFTER_CHANGE', 'AFTER_DELETE'].forEach(function (t) { ML.MV.registerValidator('C_InvoiceLine', t, 'FixedAssets.invoiceHeaderFlag', faAfter); });
  }
  ML.registerDocAction('c_invoice', MInvoice);
  ML.registerDocAction('c_payment', MPayment);
  ML.registerDocAction('c_allocationhdr', MAllocationHdr);

  // ══ process-lane M-class statics — MOVED here from processes/support_copy.js / support_pay.js / support_docgen.js / CommissionAPInvoice.js
  // (one implementation per responsibility, §CP-OPEN 4b). nz() below is the numeric Java getXxx_ID() form.
  var PXI = (function (MLo) {
    var NODE = typeof module !== 'undefined' && module.exports, GL = typeof window !== 'undefined' ? window : globalThis;
    function A() { return NODE ? require('./ad_callout.js') : GL.AdCallout; }
    function R() { return A().RUNTIME; }
    function ML() { return MLo; }
    function CT() { return NODE ? require('./model_ctor') : GL.ModelCtor; }
    function MM() { return NODE ? require('./model_match') : GL.ModelMatch; }   // MFactAcct.deleteEx lives in model_match.js (one copy)
    function nz(v) { return v == null || v === '' ? 0 : Number(v); }
    function Y(v) { return v === 'Y' || v === true; }
    function bd(v) { if (v == null) return null; var a = A(); return v instanceof a.BigDecimal ? v : a.toBD(String(v)); }
    function dayTS(v) { return v == null ? null : A().Timestamp.of(v); }
    function say(trx, m) { if (trx && trx.say) trx.say(m); }
    function HU() { return A().RoundingMode.HALF_UP; }
    function fkNull(v) { return nz(v) < 1 ? null : v; }
    var S = { copyValues: MLo.copyValues };

  // ══ MInvoiceLine.setTax :499-528 ═════════════════════════════════════════════════════════════════════════════
  function ilSetTax(trx, ctx, line, inv) {
    if (Y(line.get('isdescription'))) return true;                                               // :501
    var wh = A().Env.getContextAsInt(ctx, '#M_Warehouse_ID'), rule = null, drop = -1;            // :504-516
    if (nz(line.get('c_orderline_id')) > 0) { var ol = trx.get('c_orderline', line.get('c_orderline_id')), od = ol ? trx.get('c_order', ol.c_order_id) : null;
      if (od) { rule = od.deliveryviarule == null ? null : od.deliveryviarule; drop = nz(od.dropship_location_id); } }
    else if (nz(line.get('m_inoutline_id')) > 0) { var iol = trx.get('m_inoutline', line.get('m_inoutline_id')), io = iol ? trx.get('m_inout', iol.m_inout_id) : null; if (io) rule = io.deliveryviarule == null ? null : io.deliveryviarule; }
    else if (ML().idSet(inv.c_order_id)) { var o2 = trx.get('c_order', inv.c_order_id); if (o2) rule = o2.deliveryviarule == null ? null : o2.deliveryviarule; }
    var dt = dayTS(inv.dateinvoiced), loc = nz(inv.c_bpartner_location_id);
    var id = T.taxGet(ctx, nz(line.get('m_product_id')), nz(line.get('c_charge_id')), dt, dt, nz(line.get('ad_org_id')), wh, loc, loc, drop, Y(inv.issotrx), rule);   // :517-520
    if (id === 0) { say(trx, '§MODEL-SEVERE MInvoiceLine.setTax No Tax found'); return false; }
    line.set('c_tax_id', id); return true;
  }


  // MInvoiceLine.beforeSave :877-940 — the price part that decides whether the save is refused (setPrice :429-469, UnderLimitPrice :903-909)
  function ilBeforeSaveChecks(trx, ctx, line, inv) {
    if (Y(inv.processed)) return null;                                                                                  // parentComplete (isReversal not modelled: no reversal flag in the bundle)
    var Mm = R().M, Env = A().Env;
    if (nz(line.get('c_charge_id')) !== 0) { if (nz(line.get('m_product_id')) !== 0) line.set('m_product_id', null); return null; }   // :892-896
    if (bd(line.get('priceactual')).compareTo(Env.ZERO) === 0 && bd(line.get('pricelist')).compareTo(Env.ZERO) === 0 && nz(line.get('m_product_id')) !== 0 && !Y(line.get('isdescription'))) {   // :898-901 setPrice()
      var mpp = new Mm.MProductPricing();
      mpp.setInvoiceLine({ getM_Product_ID: function () { return nz(line.get('m_product_id')); }, getC_Invoice_ID: function () { return nz(line.get('c_invoice_id')); },
        getQtyInvoiced: function () { return bd(line.get('qtyinvoiced')); }, getQtyEntered: function () { return bd(line.get('qtyentered')); } }, trx);
      mpp.setM_PriceList_ID(nz(inv.m_pricelist_id));
      line.set('priceactual', mpp.getPriceStd()).set('pricelist', mpp.getPriceList()).set('pricelimit', mpp.getPriceLimit());
      var qe = bd(line.get('qtyentered')), qi = bd(line.get('qtyinvoiced'));
      if (qe.compareTo(qi) === 0) line.set('priceentered', line.get('priceactual')); else line.set('priceentered', bd(line.get('priceactual')).multiply(qi.divide(qe, 6, HU())));
      if (nz(line.get('c_uom_id')) === 0) line.set('c_uom_id', mpp.getC_UOM_ID());
    }
    var pl = trx.get('m_pricelist', inv.m_pricelist_id), enforce = Y(inv.issotrx) && pl && Y(pl.enforcepricelimit);       // :903-905
    if (enforce) { var role = trx.get('ad_role', Env.getAD_Role_ID(ctx)); if (role && Y(role.overwritepricelimit)) enforce = false; }   // X_AD_Role.isOverwritePriceLimit :1189 reads column OverwritePriceLimit (§G6-e: was isoverwritepricelimit, never set)
    if (enforce && bd(line.get('pricelimit')).compareTo(Env.ZERO) !== 0 && bd(line.get('priceactual')).compareTo(bd(line.get('pricelimit'))) < 0) {   // :906-910
      say(trx, '§MODEL-SEVERE MInvoiceLine.save UnderLimitPrice PriceEntered=' + line.get('priceentered') + ', PriceLimit=' + line.get('pricelimit')); return 'UnderLimitPrice';
    }
    return null;
  }

  // ══ MInvoice.copyLinesFrom(otherInvoice, counter, setOrder, copyClientOrg) (MInvoice.java:937-1013) ═════════════
  S.MInvoice_copyLinesFrom = function (trx, ctx, to, other, counter, setOrder, copyClientOrg) {
    if (Y(to.processed) || Y(to.posted) || other == null) return 0;                              // :951
    var m = ML(), C = CT(), fromLines = trx.find('c_invoiceline', { c_invoice_id: other.c_invoice_id }, ['line', 'c_invoiceline_id']);   // getLines ORDER BY Line, C_InvoiceLine_ID :883
    var count = 0;
    for (var i = 0; i < fromLines.length; i++) {
      var fl = fromLines[i], line = C.MInvoiceLine(trx, to);                                      // new MInvoiceLine(ctx,0,trx): setInitialDefaults :150-163 (+ parent ids overwritten below)
      if (counter || !copyClientOrg) S.copyValues(trx, 'c_invoiceline', fl, line, to.ad_client_id, to.ad_org_id);   // :959-962
      else S.copyValues(trx, 'c_invoiceline', fl, line, fl.ad_client_id, fl.ad_org_id);
      line.set('c_invoice_id', to.c_invoice_id);                                                  // :963 (+ setInvoice :964 caches header fields)
      if (!setOrder) line.set('c_orderline_id', null);                                            // :967-968
      line.set('ref_invoiceline_id', null).set('m_inoutline_id', null).set('a_asset_id', null);   // :969-971
      line.set('m_attributesetinstance_id', 0).set('s_resourceassignment_id', null);              // :972-973
      if (String(nz(to.c_bpartner_id)) !== String(nz(other.c_bpartner_id))) ilSetTax(trx, ctx, line, to);   // :975-976
      if (counter) {                                                                              // :978-994
        line.set('ref_invoiceline_id', fkNull(fl.c_invoiceline_id));
        if (nz(fl.c_orderline_id) !== 0) { var peer = trx.get('c_orderline', fl.c_orderline_id); if (peer && nz(peer.ref_orderline_id) !== 0) line.set('c_orderline_id', peer.ref_orderline_id); }
        line.set('m_inoutline_id', null);
        if (nz(fl.m_inoutline_id) !== 0) { var ip = trx.get('m_inoutline', fl.m_inoutline_id); if (ip && nz(ip.ref_inoutline_id) !== 0) line.set('m_inoutline_id', ip.ref_inoutline_id); }
      }
      line.set('processed', 'N');                                                                 // :996
      var ierr = ilBeforeSaveChecks(trx, ctx, line, to);
      if (!ierr && line.save()) count++;                                                          // :997-998
      if (counter) {                                                                              // :1000-1004
        var r2 = ML().save(trx, 'c_invoiceline', trx.get('c_invoiceline', fl.c_invoiceline_id), { ref_invoiceline_id: line.id() }); if (!r2.ok) throw new Error('SaveError c_invoiceline: ' + r2.error);
      }
      // line.copyLandedCostFrom(fromLine) :1007 (MInvoiceLine.java:1364-1383); line.allocateLandedCosts() :1008 (:1075-1085)
      var lcs = [];
      try { lcs = trx.find('c_landedcost', { c_invoiceline_id: fl.c_invoiceline_id }); } catch (e) { lcs = []; }
      lcs.forEach(function (lc) {
        var nlc = ML().newRecord(trx, 'c_landedcost', {});
        S.copyValues(trx, 'c_landedcost', lc, nlc, lc.ad_client_id, lc.ad_org_id);
        nlc.set('c_invoiceline_id', line.id()); nlc.save();
      });
      if (lcs.length > 0) say(trx, '§PROC-UNPORTED-DEP MInvoiceLine.allocateLandedCosts (MInvoiceLine.java:1075-1260) — ' + lcs.length + ' landed cost(s) copied, allocation not ported');
      // allocateLandedCosts: DELETE FROM C_LandedCostAllocation WHERE C_InvoiceLine_ID=<new line> removes nothing for a line created in this Trx
    }
    if (fromLines.length !== count) say(trx, '§MODEL-SEVERE MInvoice.copyLinesFrom Line difference - From=' + fromLines.length + ' <> Saved=' + count);   // :1010
    return count;
  };

  // MInvoice.copyFrom :323 → copyLinesFrom(from, counter, setOrder) = (…, copyClientOrg=true) :937-939, run from the DocAction path: the callout runtime bound to
  // THIS Trx for the call (read-your-writes, as MOrderLine_beforeSavePricing does) and restored afterwards; ctx = the session client/org/role (MRole.getDefault)
  S.inTrxRuntime = function (trx, fn) {
    var a = A(), RT = R(), sDB = RT.DB, sPO = RT.PO, env = trx.env || {};
    a.bind(function (sql, params) { return trx.q(sql, params); });
    try {
      var ctx = new a.Ctx();
      a.Env.setContext(ctx, a.Env.AD_CLIENT_ID, env.client); a.Env.setContext(ctx, a.Env.AD_ORG_ID, env.org);
      a.Env.setContext(ctx, a.Env.AD_ROLE_ID, env.role != null ? env.role : ((GL.APP && GL.APP.roleId) || 0));
      return fn(ctx);
    } finally { RT.DB = sDB; RT.PO = sPO; }
  };
  S.MInvoice_copyFrom = MInvoice_copyFrom;   // the ONE MInvoice.copyFrom port (:255-330) - also run by Recurring (AD_Process 213, processes/Recurring.js)
  S.copyLinesForReversal = function (trx, to, from, counter, setOrder) { return S.inTrxRuntime(trx, function (ctx) { return S.MInvoice_copyLinesFrom(trx, ctx, to, from, counter, setOrder, true); }); };
  // MInvoice.isCreditMemo (MInvoice.java:1072-1077) — ONE copy (the older charAt(2) heuristic in isCM() was superseded by this exact DocBaseType test)
  S.docBaseType = function (trx, id) { var d = T.dt(trx, id); return d ? d.docbasetype : null; };          // MDocType.get(id).getDocBaseType()
  S.isCreditMemo = function (trx, inv) {
    var g = function (c) { return inv && typeof inv.get === 'function' ? inv.get(c) : (inv ? inv[c] : null); };
    var id = g('c_doctype_id'); if (!T.nz(id)) id = g('c_doctypetarget_id');
    var b = S.docBaseType(trx, id); return b === 'APC' || b === 'ARC';
  };
  // new MInvoice(ctx, 0, trx) :438-465 — setInitialDefaults via MODEL.c_invoice.initialDefaults; DateInvoiced/DateAcct = today (the recorded clock)
  S.MInvoice_new = function (trx) { var inv = MLo.newRecord(trx, 'c_invoice', {}); inv.set('dateinvoiced', trx.env.date).set('dateacct', trx.env.date); return inv; };
  // MInvoice.beforeSave (new record) :1144-1283 - the steps that change a record built like ImportInvoice builds it (new MInvoice(ctx,0,trx) + plain setters + saveEx). The twin's model layer registers only the
  //   doc-type-0 step for c_invoice (above) and the older AD_ModelValidator bridge hooks (ad_modelval.js installMInvoiceSaveHooks) run on the CRUD path, not on ML.save, so a process that saves a header gets
  //   no currency / price list / payment term unless it calls this (the MOrder twin of this is model_order.js MOrder_beforeSaveNew). NOT ported here (named): :1211-1217 cash plan line (no table in the seed),
  //   :1219-1239 / :1242-1254 are update-only (not a new record).
  S.MInvoice_beforeSaveNew = function (trx, inv, ctx) {
    var Env = A().Env, C = CT();
    if (!nz(inv.get('c_bpartner_location_id'))) { var bp = trx.get('c_bpartner', inv.get('c_bpartner_id')); if (bp) C.invSetBPartner(trx, inv, bp); }      // :1147-1149 setBPartner(new MBPartner(...))
    if (!nz(inv.get('m_pricelist_id'))) {                                                                                                                    // :1151-1169 default price list
      var ii = Env.getContextAsInt(ctx, '#M_PriceList_ID');
      if (ii !== 0) { var pl = trx.get('m_pricelist', ii); if (pl && Y(inv.get('issotrx')) === Y(pl.issopricelist)) inv.set('m_pricelist_id', ii); }
      if (!nz(inv.get('m_pricelist_id'))) {
        var r = trx.q("SELECT m_pricelist_id AS p FROM m_pricelist WHERE ad_client_id=? AND issopricelist=? AND isactive='Y' ORDER BY isdefault DESC, m_pricelist_id", [inv.get('ad_client_id'), Y(inv.get('issotrx')) ? 'Y' : 'N'])[0];
        if (r && r.p) inv.set('m_pricelist_id', r.p);
      }
    }
    if (!nz(inv.get('c_currency_id'))) {                                                                                                                     // :1171-1180 currency of the price list, else the context's
      var cr = nz(inv.get('m_pricelist_id')) ? trx.q('SELECT c_currency_id AS c FROM m_pricelist WHERE m_pricelist_id=?', [inv.get('m_pricelist_id')])[0] : null;
      if (cr && cr.c) inv.set('c_currency_id', cr.c); else inv.set('c_currency_id', Env.getContextAsInt(ctx, '$C_Currency_ID'));
    }
    if (!nz(inv.get('salesrep_id'))) { var sr = Env.getContextAsInt(ctx, '#SalesRep_ID'); if (sr !== 0) inv.set('salesrep_id', sr); }                         // :1183-1188
    if (!nz(inv.get('c_doctype_id'))) inv.set('c_doctype_id', 0);                                                                                            // :1190-1191
    if (!nz(inv.get('c_doctypetarget_id'))) C.invSetDocTypeTargetBase(trx, inv, Y(inv.get('issotrx')) ? 'ARI' : 'API');                                      // :1192-1193
    if (!nz(inv.get('c_paymentterm_id'))) {                                                                                                                  // :1196-1209 default payment term
      var pt = Env.getContextAsInt(ctx, '#C_PaymentTerm_ID');
      if (pt === 0) { var d = trx.q("SELECT c_paymentterm_id AS p FROM c_paymentterm WHERE ad_client_id=? AND isdefault='Y' AND isactive='Y'", [inv.get('ad_client_id')])[0]; pt = d && d.p ? Number(d.p) : 0; }
      if (pt !== 0) inv.set('c_paymentterm_id', pt);
    }
    if (!Y(inv.get('processed'))) {                                                                                                                          // :1256-1283 primary-schema FX override gate
      var s1 = trx.q('SELECT c_acctschema1_id AS s FROM ad_clientinfo WHERE ad_client_id=?', [inv.get('ad_client_id')])[0];
      var sc = s1 ? trx.q('SELECT c_currency_id AS c FROM c_acctschema WHERE c_acctschema_id=?', [s1.s])[0] : null;
      if (sc && Number(sc.c) !== nz(inv.get('c_currency_id'))) {
        if (Y(inv.get('isoverridecurrencyrate'))) { if (!(Number(inv.get('currencyrate')) > 0)) throw new Error('FillMandatory CurrencyRate'); }
        else inv.set('currencyrate', null);
      } else inv.set('currencyrate', null);
    }
  };
  // MInvoiceLine.setTax(): the ONE port is ilSetTax above (:499-528); the process helper form
  S.MInvoiceLine_setTax = function (trx, ctx, line, inv) { return ilSetTax(trx, ctx, line, inv); };
  // MInvoiceLine.beforeSave :892-910 (charge / setPrice / UnderLimitPrice): the ONE port, called by the registered c_invoiceline hook and by copyLinesFrom
  S.MInvoiceLine_beforeSaveChecks = function (trx, ctx, line, inv) { return ilBeforeSaveChecks(trx, ctx, line, inv); };
  // MInvoiceLine.beforeSave :928-934 default UOM (MUOM.getDefault_UOM_ID :90-97) — the shared line hook only derives the UOM from a product
  S.MInvoiceLine_defaultUOM = function (trx, ctx, line) {
    if (!Number(line.get('c_uom_id') || 0)) { var du = trx.q('SELECT C_UOM_ID AS u FROM C_UOM WHERE AD_Client_ID IN (0,?) ORDER BY IsDefault DESC, AD_Client_ID DESC, C_UOM_ID', [A().Env.getAD_Client_ID(ctx)])[0]; if (du && Number(du.u) > 0) line.set('c_uom_id', Number(du.u)); }
  };

  // ══ MAllocationHdr / MAllocationLine delete + reverse (was processes/support_pay.js) ═══════════════════════════════
  // the two raw "UPDATE C_Order SET <col>=…" statements of processIt (:323-326, :356-359) through the Trx (one op in the group, read-your-writes;
  // was RUNTIME.DB.executeUpdate, which only the process host binds — a DocAction-path reversal had no executeUpdate)
  function orderSet(trx, invoice, col, reverse) {
    var inv = trx.get('c_invoice', invoice.c_invoice_id), o = inv && nz(inv.c_order_id) ? trx.get('c_order', inv.c_order_id) : null; if (!o) return;
    var ch = {}; ch[col] = reverse ? null : (nz(inv[col]) ? inv[col] : null); trx.update('c_order', o, ch);
  }
  // ── MAllocationLine.processIt(reverse) — MAllocationLine.java:273-373 (does not update the line)
  S.allocLineProcessIt = function (trx, line, reverse) {
    var invCh = {};
    var C_Invoice_ID = line.c_invoice_id, C_Payment_ID = line.c_payment_id, C_CashLine_ID = line.c_cashline_id;
    var invoice = nz(C_Invoice_ID) ? trx.get('c_invoice', C_Invoice_ID) : null;           // getInvoice()
    // :288-310 Update Payment
    if (nz(C_Payment_ID)) {
      var payment = trx.get('c_payment', C_Payment_ID);
      if (String(line.c_bpartner_id) !== String(payment.c_bpartner_id)) trx.say('§PROC-WARN AllocationLine C_BPartner_ID different - Invoice=' + line.c_bpartner_id + ' - Payment=' + payment.c_bpartner_id);
      if (reverse) {
        var cashbook = 'X' === payment.tendertype && !T.sysConfigBool('CASH_AS_PAYMENT', true, payment.ad_client_id);   // MPayment.isCashbookTrx :237-239
        if (!cashbook) MLo.saveEx(trx, 'c_payment', payment, { isallocated: 'N' });
      } else if (payTestAllocation(trx, payment)) { /* payment.testAllocation() already wrote the row */ }
    }
    // :313-345 Payment - Invoice
    if (nz(C_Payment_ID) && invoice != null) {
      if (reverse) invCh.c_payment_id = null;                                             // invoice.setC_Payment_ID(0)
      else if (T.Y(invoice.ispaid)) invCh.c_payment_id = C_Payment_ID;
      orderSet(trx, invoice, 'c_payment_id', reverse);   // UPDATE C_Order SET C_Payment_ID=(NULL | the invoice's) WHERE C_Order_ID=(the invoice's order)
    }
    // :348-377 Cash - Invoice
    if (nz(C_CashLine_ID) && invoice != null) {
      if (reverse) invCh.c_cashline_id = null; else invCh.c_cashline_id = C_CashLine_ID;
      orderSet(trx, invoice, 'c_cashline_id', reverse);  // UPDATE C_Order SET C_CashLine_ID=(NULL | the invoice's) WHERE C_Order_ID=(the invoice's order)
    }
    // :380-385 Update Balance / Credit used — invoice.testAllocation() && invoice.save() (the in-memory setC_Payment_ID(0) is
    // only persisted when IsPaid changed — Java quirk kept)
    if (invoice != null) {
      var inv = trx.get('c_invoice', invoice.c_invoice_id);
      if (invTestAllocation(trx, inv, false)) MLo.saveEx(trx, 'c_invoice', trx.get('c_invoice', invoice.c_invoice_id), invCh);
    }
    return line.c_bpartner_id;
  };
  (function registerAllocationDelete() {
    var M = MLo.MODEL, hdr = M.c_allocationhdr || {}, al = M.c_allocationline || {}, bps = {};
    if (!hdr.beforeDelete) MLo.registerModel('c_allocationhdr', {
      // MAllocationHdr.beforeDelete :319-349
      beforeDelete: function (trx, h) {
        if (T.Y(h.posted)) {
          if (!T.periodOpen(trx, h.datetrx, 'CMA', h.ad_org_id)) throw new Error('@PeriodClosed@');   // MPeriod.testPeriodOpen(DateTrx, CMA, Org)
          trx.update('c_allocationhdr', h, { posted: 'N' });
          MM().factDeleteEx(trx, trx.q("SELECT ad_table_id AS t FROM ad_table WHERE lower(tablename)='c_allocationhdr'")[0].t, h.c_allocationhdr_id);
        }
        MLo.saveEx(trx, 'c_allocationhdr', h, { isactive: 'N' });                           // setIsActive(false); saveEx()
        var list = [];
        trx.find('c_allocationline', { c_allocationhdr_id: h.c_allocationhdr_id }, ['c_allocationline_id']).forEach(function (line) {   // getLines(true)
          if (list.indexOf(String(line.c_bpartner_id)) < 0) list.push(String(line.c_bpartner_id));
          var r = MLo.remove(trx, 'c_allocationline', line);                                // line.deleteEx(true, trxName)
          if (!r.ok) throw new Error('DeleteError c_allocationline: ' + r.error);
        });
        bps[h.c_allocationhdr_id] = list;
        return null;
      },
      // MAllocationHdr.afterDelete :352-363
      afterDelete: function (trx, h) {
        (bps[h.c_allocationhdr_id] || []).forEach(function (bp) { T.setTotalOpenBalance(trx, bp); });
        delete bps[h.c_allocationhdr_id];
        return null;
      }
    });
    if (!al.beforeDelete) MLo.registerModel('c_allocationline', {
      // MAllocationLine.beforeDelete :234-240 — setIsActive(false) (in memory); processIt(true)
      beforeDelete: function (trx, l) { S.allocLineProcessIt(trx, l, true); return null; }
    });
  })();

    return S;
  })(ML);

  return Object.assign({}, PXI, { MInvoice: MInvoice, MPayment: MPayment, MAllocationHdr: MAllocationHdr, createInvoice: createInvoice, calculateInvoiceTaxTotal: calculateInvoiceTaxTotal,
           invTestAllocation: invTestAllocation, payTestAllocation: payTestAllocation, allocateIt: allocateIt });
});
