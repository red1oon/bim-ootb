// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// model_order.js — MOrder + MOrderLine + MInOut + MInOutLine model/DocAction classes, ported and REGISTERED into
// model_layer.js (bim-compiler prompts/ERP_MODEL_LAYER.md §CHANGE-LIST A + B — Witness: W-MODEL-ORACLE).
// Java root: org.adempiere.base/src/org/compiere/model/. One-line cite per rule. Writes only through trx.
'use strict';
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./model_layer'), require('./model_trade'), require('./bigdecimal'));
  else root.ModelOrder = factory(root.ModelLayer, root.ModelTrade, root.BigDecimal);
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (ML, T, BigDecimal) {
  var RMA_BREAK = (typeof process !== 'undefined' && process.env && process.env.RMA_BREAK) || '';   // witness negative controls only (bridge arm RMA): noconfirm = no confirmation is made; norows = a customer return goes back at the movement date
  var RCPT_BREAK = (typeof process !== 'undefined' && process.env && process.env.RCPT_BREAK) || '';   // witness negative controls only (W-RECEIPT-REVERSAL): keepmatch = the order match is left unreversed; keepresv = the reservation is not given back
  var LBL_BREAK_O = (typeof process !== 'undefined' && process.env && process.env.LBL_BREAK) || '';   // witness negative control only (W-ASI-BATCHREV): fullpolicy = the material policy ignores the user's own allocation
  function ASI() { return (typeof module !== 'undefined' && module.exports) ? require('./model_asi') : (typeof window !== 'undefined' ? window : globalThis).ModelAsi; }
  var D = T.D, N = T.N, Y = T.Y, nz = T.nz, HU = T.HU, Z = T.Z;
  var fire = function (trx, timing, table, row) { return ML.fire(trx, timing, table, row); };
  function lines(trx, o, order) { return trx.find('c_orderline', { c_order_id: o.c_order_id }, order || ['line']).filter(function (l) { return l.isactive !== 'N'; }); }
  function copy(src, cols) { var o = {}; cols.forEach(function (c) { if (src[c] != null) o[c] = src[c]; }); return o; }
  var DIMS = ['ad_orgtrx_id', 'c_project_id', 'c_campaign_id', 'c_activity_id', 'user1_id', 'user2_id', 'c_costcenter_id', 'c_department_id'];

  // ══ StandardTaxProvider.calculateOrderTaxTotal :38-110 ∘ MOrderTax.calculateTaxFromLines :312-372 ══════════════
  function calculateOrderTaxTotal(trx, o, lineLevel) {   // lineLevel: MOrderLine.afterSave/afterDelete → updateOrderTax (zero rows dropped); else the doc-level prepareIt path (saves every row)
    var prec = T.precisionOf(trx, o.c_currency_id), pl = trx.get('m_pricelist', o.m_pricelist_id) || {}, incl = Y(pl.istaxincluded);
    var ls = lines(trx, o), total = Z, seen = {}, keep = {};
    ls.forEach(function (l) {
      total = total.add(D(l.linenetamt));
      var tid = String(l.c_tax_id); if (seen[tid]) return; seen[tid] = 1;
      var t = T.tax(trx, l.c_tax_id); if (!t || nz(t.c_taxprovider_id)) return;
      var base = Z, amt = Z, doc = Y(t.isdocumentlevel);
      ls.forEach(function (x) { if (String(x.c_tax_id) === tid || (nz(t.parent_tax_id) && String(x.c_tax_id) === String(t.parent_tax_id))) { base = base.add(D(x.linenetamt)); if (!doc) amt = amt.add(T.calcTax(trx, t, x.linenetamt, incl, prec)); } });
      if (doc) amt = T.calcTax(trx, t, base, incl, prec);
      var vals = { taxamt: N(amt), taxbaseamt: N(incl ? base.subtract(amt) : base), istaxincluded: incl ? 'Y' : 'N' };
      var ot = T.one(trx, 'c_ordertax', { c_order_id: o.c_order_id, c_tax_id: l.c_tax_id });
      // MOrderLine.updateOrderTax :1049-1062 (line level only) — `if (tax.getTaxAmt().signum() != 0) tax.save() else if (!tax.is_new()) tax.delete()`; the doc-level StandardTaxProvider.calculateOrderTaxTotal :54-58 saves every row (§MODEL-ORDERTAX-ZERO)
      if (lineLevel && amt.signum() === 0) { if (ot) trx.del('c_ordertax', ot); return; }
      if (ot) trx.update('c_ordertax', ot, vals);
      else ot = trx.insert('c_ordertax', ML.newPO(trx, 'c_ordertax', Object.assign({ c_order_id: o.c_order_id, c_tax_id: l.c_tax_id, ad_org_id: o.ad_org_id }, vals)));
      keep[tid] = 1;
    });
    var grand = total;
    trx.find('c_ordertax', { c_order_id: o.c_order_id }).forEach(function (ot) {
      if (!keep[String(ot.c_tax_id)]) { trx.del('c_ordertax', ot); return; }          // :2034 DELETE FROM C_OrderTax (stale taxes)
      var t = T.tax(trx, ot.c_tax_id);
      if (t && Y(t.issummary)) { trx.say('§MODEL-TAX summary tax ' + t.c_tax_id + ' child split not ported (named)'); }
      if (!incl) grand = grand.add(D(ot.taxamt));
    });
    trx.update('c_order', o, { totallines: N(total), grandtotal: N(grand) });
    return true;
  }

  // MOrder.beforeSave :1202-1203 `if (getC_DocType_ID() == 0) setC_DocType_ID(0)` — stored as 0, not NULL
  // MOrder.beforeSave :1282-1291 default price list, then setM_PriceList_ID :908-917 (Currency + IsTaxIncluded follow the list). ONE implementation of the choice: ERPEngine.orderPriceListDefault
  // (pure; the same function the bim-compiler twin runs). No active list of the order's SO/PO kind => legacy NPE "pl is null" => the save is refused.
  function engineMod() { return (typeof module !== 'undefined' && module.exports) ? require('./erp_engine') : (typeof window !== 'undefined' ? window.ERPEngine : globalThis.ERPEngine); }
  // MOrder.setInitialDefaults :441-479 (new MOrder(ctx, 0, trx)); the clock-valued ones (DateAcct/DatePromised/DateOrdered = now) are listed in initialClock for newPO to stamp from the session clock
  var ORDER_DEFAULTS = { docstatus: 'DR', docaction: 'PR', deliveryrule: 'A', freightcostrule: 'I', invoicerule: 'I', paymentrule: 'P', priorityrule: '5', deliveryviarule: 'P', isdiscountprinted: 'N', isselected: 'N',
    istaxincluded: 'N', issotrx: 'Y', isdropship: 'N', sendemail: 'N', isapproved: 'N', isprinted: 'N', iscreditapproved: 'N', isdelivered: 'N', isinvoiced: 'N', istransferred: 'N', isselfservice: 'N', processed: 'N', processing: 'N', posted: 'N',
    freightamt: 0, chargeamt: 0, totallines: 0, grandtotal: 0 };
  ML.registerModel('c_order', { initialDefaults: ORDER_DEFAULTS, initialClock: ['dateacct', 'datepromised', 'dateordered'], beforeSave: function (trx, o, isNew) {
    if (!nz(o.c_doctype_id)) o.c_doctype_id = 0;
    if (!nz(o.m_pricelist_id)) {
      var EE = engineMod(); if (!EE || typeof EE.orderPriceListDefault !== 'function') { if (trx.say) trx.say('§MODEL-UNPORTED-DEP MOrder.beforeSave:1282-1291 needs erp_engine.orderPriceListDefault, not loaded on this host'); return null; }
      var client = nz(o.ad_client_id) ? o.ad_client_id : trx.env.client;
      var r = EE.orderPriceListDefault({ m_pricelist_id: 0, issotrx: o.issotrx, ad_client_id: client }, trx.q('SELECT m_pricelist_id, issopricelist, isactive, isdefault, ad_client_id FROM m_pricelist WHERE ad_client_id=?', [client]));
      if (!r.ok) return r.msg;
      var pl = trx.get('m_pricelist', r.m_pricelist_id);
      o.m_pricelist_id = r.m_pricelist_id; if (pl) { o.c_currency_id = pl.c_currency_id; o.istaxincluded = pl.istaxincluded; }
    }
    // §G6-a (bim-compiler prompts/SQLiteIDEMPIERE.md): MOrder.beforeSave(new) :1183-1328 runs on EVERY save of a new order, as legacy's PO.save does — not only in the processes that called the helper.
    //   One implementation (S.MOrder_beforeSaveNew); context = the session's, the source model_pa.js ctxFor uses. A rule it throws refuses the save.
    if (isNew && typeof PXO !== 'undefined' && PXO && typeof PXO.MOrder_beforeSaveNew === 'function') {
      try { PXO.MOrder_beforeSaveNew(trx, ML.rowView(o), ML.legacyCtx(trx)); } catch (e) { return String(e && e.message || e); }
    }
    return null;
  } });

  // ══ MOrderLine — beforeSave (LineNetAmt) + afterSave :967-985 → recalculateTax → updateHeaderTax :1070 ═════════
  ML.registerModel('c_orderline', {
    // MOrderLine.beforeSave :790-940 — header copy (setOrder :227-238), product pricing (:821-850), line no, UOM, LineNetAmt (:365-372), Discount (:681-691).
    // Pricing runs on EVERY save like legacy (bim-compiler prompts/SQLiteIDEMPIERE.md §39 S2b): server-side setPrice when PriceActual = PriceList = 0,
    // UnderLimitPrice, and ProductNotOnPriceList even when the price was keyed — a save that bypasses the window callout (import, process, sync) is refused the same way.
    beforeSave: function (trx, l, isNew) {
      var o = trx.get('c_order', l.c_order_id); if (!o) return null;
      if (isNew && Y(o.processed)) return 'parent processed';
      if (!nz(l.c_bpartner_id) || !nz(l.c_bpartner_location_id) || !nz(l.m_warehouse_id) || !nz(l.c_currency_id)) {
        ['c_bpartner_id', 'c_bpartner_location_id', 'm_warehouse_id', 'dateordered', 'datepromised', 'c_currency_id'].forEach(function (c) { l[c] = o[c]; });
        if (l.ad_org_id == null) l.ad_org_id = o.ad_org_id;
      }
      if (nz(l.c_charge_id) && nz(l.m_product_id)) l.m_product_id = null;
      if (!nz(l.m_product_id)) l.m_attributesetinstance_id = 0;
      else { var perr = PXO.MOrderLine_beforeSavePricing(trx, l, o); if (perr) return perr; }                // :821-850 (S2b)
      PXO.MOrderLine_setTaxIfMissing(trx, l, o);                                                              // :865-867 if (getC_Tax_ID() == 0) setTax() (a line saved without the window callout: a process, the WebService)
      if (!nz(l.c_uom_id)) {                                                                                  // :853-854 setDefaultC_UOM_ID :924-935: the product's UOM, else (no product) MUOM.getDefault_UOM_ID :90-97 (measured W-PROJ-PROCS-LEGACY SG3: a product-less line saves with the default UOM)
        var p = nz(l.m_product_id) ? T.product(trx, l.m_product_id) : null;
        if (p) { if (nz(p.c_uom_id)) l.c_uom_id = p.c_uom_id; }
        else { var du = trx.q('SELECT c_uom_id AS u FROM c_uom WHERE ad_client_id IN (0,?) ORDER BY isdefault DESC, ad_client_id DESC, c_uom_id', [nz(l.ad_client_id) ? l.ad_client_id : trx.env.client])[0]; if (du && nz(du.u)) l.c_uom_id = du.u; }
      }
      if (!Number(l.line)) { var mx = 0; trx.find('c_orderline', { c_order_id: o.c_order_id }).forEach(function (x) { mx = Math.max(mx, Number(x.line) || 0); }); l.line = mx + 10; }
      var prec = T.precisionOf(trx, o.c_currency_id), bd = D(l.priceentered).multiply(D(l.qtyentered));
      if (bd.scale() > prec) bd = bd.setScale(prec, HU);
      l.linenetamt = N(bd);
      if (D(l.pricelist).signum() !== 0) l.discount = N(D(l.pricelist).subtract(D(l.priceactual)).multiply(D(100)).divide(D(l.pricelist), prec, HU));
      return null;
    },
    afterSave: function (trx, l, isNew, old) {
      var o = trx.get('c_order', l.c_order_id); if (!o || Y(o.processed)) return null;       // :971 parent processed → skip
      if (isNew || !old || String(old.c_tax_id) !== String(l.c_tax_id) || String(old.linenetamt) !== String(l.linenetamt)) {
        calculateOrderTaxTotal(trx, o, true);                                                // updateOrderTax + updateHeaderTax (StandardTaxProvider :113-163)
      }
      return null;
    },
    afterDelete: function (trx, l) { var o = trx.get('c_order', l.c_order_id); if (o && !Y(o.processed)) calculateOrderTaxTotal(trx, o, true); return null; }
  });

  // ══ MOrder.reserveStock :1925-2024 ════════════════════════════════════════════════════════════════════════════
  function reserveStock(trx, o, d, ls) {
    d = d || {};   // a draft's C_DocType_ID is 0: legacy reads a blank MDocType there, never null
    var binding = !(d.docsubtypeso === 'ON');                                                  // !dt.isProposal()
    if (o.docaction === 'VO' || (d.docsubtypeso === 'OB' && o.docaction === 'CL')) binding = false;
    var so = Y(o.issotrx), hdrWh = o.m_warehouse_id;
    if (d.docsubtypeso === 'SO' || d.docbasetype === 'POO') hdrWh = 0;                         // :1944-1946
    var vol = Z, wt = Z;
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i];
      if (nz(hdrWh)) { var ch = {}; if (String(hdrWh) !== String(l.m_warehouse_id)) ch.m_warehouse_id = hdrWh; if (String(o.ad_org_id) !== String(l.ad_org_id)) ch.ad_org_id = o.ad_org_id; if (Object.keys(ch).length) trx.update('c_orderline', l, ch); }
      var target = binding ? D(l.qtyordered) : Z;
      var diff = target.compareTo(D(l.qtydelivered)) > 0 ? target.subtract(D(l.qtydelivered)) : Z;
      diff = diff.subtract(D(l.qtyreserved));
      var p = T.product(trx, l.m_product_id);
      if (diff.signum() === 0 || D(l.qtyordered).signum() < 0) {
        if (diff.signum() === 0 || D(l.qtyreserved).signum() === 0) { if (p) { vol = vol.add(D(p.volume).multiply(D(l.qtyordered))); wt = wt.add(D(p.weight).multiply(D(l.qtyordered))); } continue; }
        else if (D(l.qtyordered).signum() < 0 && D(l.qtyreserved).signum() > 0) diff = D(l.qtyreserved).negate();
      }
      if (p) {
        if (T.isStocked(p)) {
          var e = T.reservationAdd(trx, l.m_warehouse_id, l.m_product_id, l.m_attributesetinstance_id, diff, so,
            { ad_table_id: 260, record_id: l.c_orderline_id, c_doctype_id: o.c_doctype_id, documentno: o.documentno, lineno: l.line });
          if (e) return false;
        }
        trx.update('c_orderline', l, { qtyreserved: N(D(l.qtyreserved).add(diff)) });
        vol = vol.add(D(p.volume).multiply(D(l.qtyordered))); wt = wt.add(D(p.weight).multiply(D(l.qtyordered)));
      }
    }
    trx.update('c_order', o, { volume: N(vol), weight: N(wt) });
    return true;
  }
  function autoInOut(sub, isAuto) { return sub === 'WI' || sub === 'WP' || sub === 'WR' || (sub === 'PR' && Y(isAuto)); }   // :2250-2256

  // ══ MPPProductBOM.getDefault :155-186 + getLines(false) :340-355 — the ONE BOM reader on the twin tables (processes/BOMVerify.js calls these; no second copy) ═══
  function bomGetDefault(trx, productId, orgId, clientId) {                                 // BOMUse 'A' (Master), BOMType 'A' (Current Active); org filter from the login org
    var sql = 'SELECT * FROM PP_Product_BOM WHERE M_Product_ID=? AND BOMUse=? AND BOMType=? ', args = [productId, 'A', 'A'];
    if (ML.idSet(orgId)) sql += 'AND AD_Org_ID IN (0, ' + orgId + ') ';
    sql += 'AND IsActive=? AND AD_Client_ID IN (0,?)'; args.push('Y', clientId);
    if (ML.idSet(orgId)) sql += ' ORDER BY AD_Org_ID Desc';
    var list = trx.q(sql, args);
    return list.length > 0 && (ML.idSet(orgId) || list.length === 1) ? list[0] : null;              // :174-178
  }
  function bomLines(trx, bomId, clientId) { return trx.q('SELECT * FROM PP_Product_BOMLine WHERE PP_Product_BOM_ID=? AND AD_Client_ID IN (0,?) AND IsActive=? ORDER BY Line', [bomId, clientId, 'Y']); }   // :340-355

  // ══ MOrder DocAction ══════════════════════════════════════════════════════════════════════════════════════════
  var MOrder = {
    // MOrder.explodeBOM() :1854-1919 — explode NON-STOCKED verified BOMs (IsBOM=Y IsVerified=Y IsStocked=N). A STOCKED BOM is a different route (Production), not built here.
    explodeBOM: function (trx, o) {
      var ret = false;
      function isNsBom(l) { var p = nz(l.m_product_id) ? T.product(trx, l.m_product_id) : null; return !!p && Y(p.isbom) && Y(p.isverified) && !Y(p.isstocked); }   // :1856-1858 where
      function countFor(orderId) { return trx.find('c_orderline', { c_order_id: orderId }).filter(function (l) { return l.isactive !== 'N' && isNsBom(l); }).length; }   // :1860-1861 SELECT COUNT(*)
      function renumberLines(step) {                                                          // :980-992
        var n = step; lines(trx, o, ['line', 'c_orderline_id']).forEach(function (l) { ML.saveEx(trx, 'c_orderline', l, { line: n }); n += step; });
      }
      function prec(u) { var r = nz(u) ? trx.get('c_uom', u) : null; return r ? Number(r.stdprecision) : 0; }
      var count = countFor(o.c_order_id);
      while (count !== 0) {                                                                   // :1862
        ret = true;
        renumberLines(1000);                                                                  // :1865 max 999 bom items
        lines(trx, o, ['line']).filter(isNsBom).forEach(function (line) {                    // :1868-1870 order lines with non-stocked BOMs
          var product = T.product(trx, line.m_product_id), lineNo = Number(line.line);        // :1874,1877
          var bom = bomGetDefault(trx, product.m_product_id, Number(trx.env.org) || 0, trx.env.client);   // :1878
          if (!bom) return;                                                                   // :1879-1880 continue
          bomLines(trx, bom.pp_product_bom_id, trx.env.client).forEach(function (bl) {        // :1881
            var nl = PXO.MOrderLine_new(trx, ML.po(trx, 'c_order', o.c_order_id));            // :1883 new MOrderLine(this)
            nl.set('line', ++lineNo);                                                         // :1884
            var bp = T.product(trx, bl.m_product_id);
            nl.set('m_product_id', bl.m_product_id).set('c_uom_id', bp ? bp.c_uom_id : null).set('m_attributesetinstance_id', 0);   // :1885 setM_Product_ID(id, true) = setProduct :432-446 + ASI 0
            var qty = D(line.qtyordered).multiply(D(bl.qtybom));                              // :1886 line.getQtyOrdered() x bomLine.getQtyBOM()
            if (nz(nl.get('c_uom_id'))) qty = qty.setScale(prec(nl.get('c_uom_id')), HU);     // setQty :714-718 -> setQtyEntered :724-732 (UOM precision)
            nl.set('qtyentered', qty);
            nl.set('qtyordered', bp && nz(bp.c_uom_id) ? qty.setScale(prec(bp.c_uom_id), HU) : qty);   // setQtyOrdered :738-747 (product UOM precision)
            if (bl.description != null) nl.set('description', bl.description);               // :1887-1888
            PXO.MOrderLine_setPrice(trx, nl);                                                 // :1889 setPrice()
            PXO.saveEx(nl);                                                                   // :1890 saveEx
          });
          //	Convert into Comment Line
          var desc = product.name;                                                            // :1901-1905
          if (product.description != null) desc += ' ' + product.description;
          if (line.description != null) desc += ' ' + line.description;
          ML.saveEx(trx, 'c_orderline', trx.get('c_orderline', line.c_orderline_id), {         // :1894-1907 M_Product_ID 0, ASI 0, Price/Limit/List/LineNetAmt/Freight 0, Description
            m_product_id: null, m_attributesetinstance_id: 0, priceentered: 0, priceactual: 0, pricelimit: 0, pricelist: 0, linenetamt: 0, freightamt: 0, description: desc });
        });
        // :1911 m_lines = null (the twin re-reads every time)
        // LEGACY QUIRK (verbatim, TWIN rule): :1912 recounts with getC_Invoice_ID() - the latest CO/CL invoice of the order, -1 when none - as the C_Order_ID. A normal order recounts 0: ONE pass, nested BOMs stay.
        var inv = trx.q("SELECT C_Invoice_ID FROM C_Invoice WHERE C_Order_ID=? AND DocStatus IN ('CO','CL') ORDER BY C_Invoice_ID DESC", [o.c_order_id]);
        count = countFor(inv.length ? inv[0].c_invoice_id : -1);
        renumberLines(10);                                                                    // :1913
      }
      return ret;
    },
    prepareIt: function (trx, o) {                                                           // :1536-1721
      var m = fire(trx, 'BEFORE_PREPARE', 'c_order', o); if (m) { T.msg(trx, m); return 'IN'; }
      var d = T.dt(trx, o.c_doctypetarget_id); if (!d) { T.msg(trx, 'No Document Type'); return 'IN'; }
      if (!T.periodOpen(trx, o.dateacct, d.docbasetype, o.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return 'IN'; }              // :1544-1549
      if (Y(o.issotrx) && o.deliveryviarule === 'S') {
        if (!nz(o.m_shipper_id)) { T.msg(trx, '@FillMandatory@ M_Shipper_ID'); return 'IN'; }
        T.msg(trx, 'calculateFreightCharge (MOrder.java:1726) not ported — named, refused rather than skipped'); return 'IN';
      }
      var ls = lines(trx, o, ['m_product_id']);
      if (!ls.length) { T.msg(trx, '@NoLines@'); return 'IN'; }
      if (o.deliveryrule === 'O') for (var i = 0; i < ls.length; i++) {                      // :1572-1588
        var p0 = T.product(trx, ls[i].m_product_id);
        if (p0 && Y(p0.isexcludeautodelivery)) { T.msg(trx, '@M_Product_ID@ ' + p0.value + ' @IsExcludeAutoDelivery@'); return 'IN'; }
      }
      if (String(o.c_doctype_id || 0) !== String(o.c_doctypetarget_id)) {                   // :1591-1631 convert DocType
        if (nz(o.c_doctype_id)) { var old = T.dt(trx, o.c_doctype_id);
          if (old && old.docsubtypeso === 'SO' && d.docsubtypeso !== 'SO' && ls.some(function (l) { return String(l.m_warehouse_id) !== String(o.m_warehouse_id); })) { T.msg(trx, '@CannotChangeDocType@'); return 'IN'; } }
        if (/^(DR|IP|IN)$/.test(o.docstatus || 'DR') || !nz(o.c_doctype_id)) trx.update('c_order', o, { c_doctype_id: o.c_doctypetarget_id });
        else if (d.docsubtypeso === 'ON' || d.docsubtypeso === 'OB') trx.update('c_order', o, { c_doctype_id: o.c_doctypetarget_id });
        else { T.msg(trx, '@CannotChangeDocType@'); return 'IN'; }
      }
      // :1633-1649 Mandatory Product Attribute Set Instance - ONE rule for every document (model_asi.js asiMandatoryFor = MProduct.isASIMandatoryFor, + the set's table excludes)
      for (var a = 0; a < ls.length; a++) { var pa = nz(ls[a].m_product_id) ? T.product(trx, ls[a].m_product_id) : null;
        if (pa && !nz(ls[a].m_attributesetinstance_id) && ASI().asiMandatoryFor(trx, pa, null, Y(o.issotrx)) && nz(pa.m_attributeset_id) && !ASI().excludeTableEntry(trx, pa, 'C_OrderLine', Y(o.issotrx))) { T.msg(trx, ASI().mandatoryMsg(ls[a].line, pa)); return 'IN'; } }
      if (MOrder.explodeBOM(trx, o)) ls = lines(trx, o, ['m_product_id']);                   // :1651-1653 Lines (getLines(true, M_Product_ID))
      if (!autoInOut(d.docsubtypeso, d.isautogenerateinout)) { if (!reserveStock(trx, o, d, ls)) { T.msg(trx, 'Cannot reserve Stock -> ' + (trx._msg || '')); return 'IN'; } }
      calculateOrderTaxTotal(trx, o);
      o = trx.get('c_order', o.c_order_id);
      if (D(o.grandtotal).signum() !== 0 && (o.paymentrule === 'P' || o.paymentrule === 'D')) {     // :1672-1686 createPaySchedule
        if (!createPaySchedule(trx, 'c_order', o)) { T.msg(trx, '@ErrorPaymentSchedule@'); return 'IN'; }
        o = trx.get('c_order', o.c_order_id);
      } else if (trx.find('c_orderpayschedule', { c_order_id: o.c_order_id }).length) { T.msg(trx, '@ErrorPaymentSchedule@'); return 'IN'; }   // :1679-1685
      var cm = creditOrder(trx, o, d); if (cm) { T.msg(trx, cm); return 'IN'; }              // :1688-1697
      m = fire(trx, 'AFTER_PREPARE', 'c_order', o); if (m) { T.msg(trx, m); return 'IN'; }
      trx._justPrepared = 'c_order:' + o.c_order_id;
      return 'IP';
    },
    completeIt: function (trx, o) {                                                          // :2108-2246
      var d = T.dt(trx, o.c_doctype_id), sub = d.docsubtypeso;
      if (o.docaction === 'PR') { setProcessed(trx, o, 'N'); return 'IP'; }
      if (sub === 'ON' || sub === 'OB') {                                                    // :2124-2138 offers
        if (sub === 'OB') reserveStock(trx, o, d, lines(trx, o, ['m_product_id']));
        var mo = fire(trx, 'BEFORE_COMPLETE', 'c_order', o) || fire(trx, 'AFTER_COMPLETE', 'c_order', o); if (mo) { T.msg(trx, mo); return 'IN'; }
        setProcessed(trx, o, 'Y'); return 'CO';
      }
      if (sub === 'PR' && !nz(o.c_payment_id) && !nz(o.c_cashline_id)) { setProcessed(trx, o, 'Y'); return 'WP'; }   // :2140-2146
      if (trx._justPrepared !== 'c_order:' + o.c_order_id) { var st = MOrder.prepareIt(trx, o); if (st !== 'IP') return st; }
      trx._justPrepared = null;
      var m = fire(trx, 'BEFORE_COMPLETE', 'c_order', o); if (m) { T.msg(trx, m); return 'IN'; }
      if (!Y(o.isapproved)) trx.update('c_order', o, { isapproved: 'Y' });                 // :2159 approveIt
      // :2170 createCounterDoc — only for an inter-org BP with a counter doctype
      var bp = trx.get('c_bpartner', o.c_bpartner_id);
      if (bp && nz(bp.ad_orgbp_id)) { T.msg(trx, 'createCounterDoc (MOrder.java:2598) not ported — named'); return 'IN'; }
      var shipment = null;
      if (autoInOut(sub, d.isautogenerateinout)) {
        if (o.deliveryrule !== 'F') { var wh = trx.get('m_warehouse', o.m_warehouse_id); if (wh && !Y(wh.isdisallownegativeinv)) trx.update('c_order', o, { deliveryrule: 'F' }); }   // :2181-2186
        shipment = createShipment(trx, o, d, o.dateordered);                                 // realTimePOS=false default → DateOrdered
        if (!shipment) return 'IN';
      }
      if (sub === 'WR' || sub === 'WI' || (sub === 'PR' && Y(d.isautogenerateinvoice))) {
        var inv = MOrder._createInvoice(trx, o, d, shipment, o.dateordered); if (!inv) return 'IN';
      }
      if (Y(o.issotrx) && sub === 'WR' && o.paymentrule === 'M') { T.msg(trx, 'createPOSPayments mixed tender (MOrder.java:2298) not ported — named'); return 'IN'; }
      m = fire(trx, 'AFTER_COMPLETE', 'c_order', o); if (m) { T.msg(trx, m); return 'IN'; }
      if (!Y(o.issotrx) && trx.find('c_orderlandedcost', { c_order_id: o.c_order_id }).length) { T.msg(trx, 'landedCostAllocation (MOrder.java:2283) not ported — named'); return 'IN'; }
      lines(trx, o).forEach(function (l) {                                                   // :2259-2268 updateOverReceipt
        if (!nz(l.m_product_id)) return;
        if (D(l.qtydelivered).signum() > 0 && D(l.qtyordered).compareTo(D(l.qtydelivered)) >= 0)
          trx.find('m_inoutline', { c_orderline_id: l.c_orderline_id }).forEach(function (s) { if (D(s.qtyoverreceipt).signum() > 0) trx.update('m_inoutline', s, { qtyoverreceipt: 0 }); });
      });
      setProcessed(trx, o, 'Y');
      trx.update('c_order', o, { docaction: 'CL' });
      return 'CO';
    },
    // MOrder.voidIt :2680-2758 — SO: createReversals :2764-2842 (each completed shipment/invoice reverse-corrected, an unprocessed one voided)
    // BEFORE the lines are zeroed, all in this Trx (a refusal anywhere returns false → ModelLayer.run discards every op: atomic).
    // PO: createPOReversals :2848-2873 reverses the MatchPO rows (MMatchPO.reverse — P2P lane, not ported: refused BY NAME when there are any).
    voidIt: function (trx, o) {
      var m = fire(trx, 'BEFORE_VOID', 'c_order', o); if (m) { T.msg(trx, m); return false; }
      if (nz(o.link_order_id)) { var so = trx.get('c_order', o.link_order_id); if (so) trx.update('c_order', so, { link_order_id: null }); }
      if (Y(o.issotrx)) { if (!createReversals(trx, o)) return false; }                      // :2694-2696
      else {                                                                                   // :2697-2700 createPOReversals
        var mpo = 0; lines(trx, o).forEach(function (l) { mpo += trx.find('m_matchpo', { c_orderline_id: l.c_orderline_id }).filter(function (x) { return !nz(x.reversal_id); }).length; });
        if (mpo) { T.msg(trx, 'createPOReversals → MMatchPO.reverse (MOrder.java:2848-2873) not ported — ' + mpo + ' PO matching row(s); named (P2P lane)'); return false; }
      }
      o = trx.get('c_order', o.c_order_id);
      var ls = lines(trx, o, ['m_product_id']), voided = T.msgText(trx, 'Voided');
      ls.forEach(function (l) {
        var old = D(l.qtyordered);
        if (old.signum() !== 0) { T.addDescription(trx, 'c_orderline', l, voided + ' (' + old.toString() + ')'); trx.update('c_orderline', l, { qtyordered: 0, qtyentered: 0, linenetamt: 0 }); }   // setQty(0) = QtyEntered+QtyOrdered
        if (nz(l.link_orderline_id)) { var sl = trx.get('c_orderline', l.link_orderline_id); if (sl) trx.update('c_orderline', sl, { link_orderline_id: null }); }
      });
      var prec = T.precisionOf(trx, o.c_currency_id), incl = Y((trx.get('m_pricelist', o.m_pricelist_id) || {}).istaxincluded);
      trx.find('c_ordertax', { c_order_id: o.c_order_id }).forEach(function (ot) {           // tax.calculateTaxFromLines + save
        var t = T.tax(trx, ot.c_tax_id), base = Z, amt = Z;
        lines(trx, o).forEach(function (x) { if (String(x.c_tax_id) === String(ot.c_tax_id)) { base = base.add(D(x.linenetamt)); if (!Y(t.isdocumentlevel)) amt = amt.add(T.calcTax(trx, t, x.linenetamt, incl, prec)); } });
        if (Y(t.isdocumentlevel)) amt = T.calcTax(trx, t, base, incl, prec);
        trx.update('c_ordertax', ot, { taxamt: N(amt), taxbaseamt: N(incl ? base.subtract(amt) : base) });
      });
      T.addDescription(trx, 'c_order', o, voided);
      if (!reserveStock(trx, trx.get('c_order', o.c_order_id), T.dt(trx, o.c_doctype_id), lines(trx, o, ['m_product_id']))) { T.msg(trx, 'Cannot unreserve Stock (void)'); return false; }
      trx.find('fact_acct', { ad_table_id: 259, record_id: o.c_order_id }).forEach(function (f) { trx.del('fact_acct', f); });   // MFactAcct.deleteEx
      trx.update('c_order', o, { posted: 'N' });
      m = fire(trx, 'AFTER_VOID', 'c_order', o); if (m) { T.msg(trx, m); return false; }
      trx.update('c_order', o, { totallines: 0, grandtotal: 0, docaction: '--' });
      setProcessed(trx, o, 'Y');
      trx.update('c_order', o, { docstatus: 'VO' });                                          // DocumentEngine.voidIt → STATUS_Voided
      return true;
    },
    // MOrder.reverseCorrectIt :3003-3017 — "same as void": BEFORE/AFTER_REVERSECORRECT, then voidIt (DocumentEngine.reverseCorrectIt :648-663 → RE)
    reverseCorrectIt: function (trx, o) {
      var m = fire(trx, 'BEFORE_REVERSECORRECT', 'c_order', o) || fire(trx, 'AFTER_REVERSECORRECT', 'c_order', o); if (m) { T.msg(trx, m); return false; }
      if (!MOrder.voidIt(trx, o)) return false;
      trx.update('c_order', trx.get('c_order', o.c_order_id), { docstatus: 'RE' });
      return true;
    },
    // MOrder.closeIt :2881-2935 - Close = cancel the not-delivered quantity. DocumentEngine.closeIt :618-636: an order can be closed in any status (no isValidAction), then STATUS_Closed.
    //   refused while a shipment of this order is In Progress (:2889-2905); QtyLostSales = ordered - delivered, QtyOrdered := QtyDelivered, description "Close (old)" (literal, :2927); reservations cleared;
    //   Processed, DocAction -- ; calculateTaxTotal (IDEMPIERE-966) rebuilds the tax rows from the lines.
    // MOrder.reActivateIt :3044-3090 (CLI_ERP_IVR §44) — BEFORE_REACTIVATE; MPeriod.testPeriodOpen; DocumentEngine.canReactivateThisDocType (= C_DocType.IsCanBeReactivated);
    // a PO: nothing touched; an SO of subtype WI/WP/WR: createReversals (its shipment and invoice); any other SO: nothing touched; MFactAcct.deleteEx + Posted=N;
    // AFTER_REACTIVATE; DocAction CO, Processed N (MOrder.setProcessed clears the lines and taxes too). DocumentEngine.reActivateIt then sets DocStatus IP.
    reActivateIt: function (trx, o) {
      var m = fire(trx, 'BEFORE_REACTIVATE', 'c_order', o); if (m) { T.msg(trx, m); return false; }                            // :3048-3050
      var d = T.dt(trx, o.c_doctype_id);
      if (!T.periodOpen(trx, o.dateacct, d.docbasetype, o.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return false; }             // :3053 testPeriodOpen (throws)
      if (!ML.idSet(o.c_doctype_id) || !Y(d.iscanbereactivated)) { T.msg(trx, String(T.msgText(trx, 'DocTypeCannotBeReactivated')).replace('{0}', d.name)); return false; }   // :3056-3059
      var sub = d.docsubtypeso;
      if (Y(o.issotrx) && (sub === 'WI' || sub === 'WP' || sub === 'WR')) { if (!createReversals(trx, o)) return false; }          // :3062-3070 OnCredit / Warehouse / POS
      o = trx.get('c_order', o.c_order_id);
      trx.find('fact_acct', { ad_table_id: 259, record_id: o.c_order_id }).forEach(function (f) { trx.del('fact_acct', f); });   // :3077 MFactAcct.deleteEx
      trx.update('c_order', o, { posted: 'N' });                                                                                  // :3078
      m = fire(trx, 'AFTER_REACTIVATE', 'c_order', trx.get('c_order', o.c_order_id)); if (m) { T.msg(trx, m); return false; }     // :3080-3082
      trx.update('c_order', trx.get('c_order', o.c_order_id), { docaction: 'CO' });                                              // :3084
      setProcessed(trx, trx.get('c_order', o.c_order_id), 'N');                                                                   // :3085
      trx.update('c_order', trx.get('c_order', o.c_order_id), { docstatus: 'IP' });                                              // DocumentEngine.reActivateIt → STATUS_InProgress
      return true;
    },
    closeIt: function (trx, o) {
      var m = fire(trx, 'BEFORE_CLOSE', 'c_order', o); if (m) { T.msg(trx, m); return false; }
      var ip = trx.q("SELECT DISTINCT io.documentno AS dn FROM m_inout io JOIN m_inoutline iol ON io.m_inout_id=iol.m_inout_id JOIN c_orderline ol ON iol.c_orderline_id=ol.c_orderline_id " +
        "WHERE io.docstatus='IP' AND ol.qtyordered<>0 AND (ol.m_product_id<>0 OR ol.c_charge_id<>0) AND ol.isactive='Y' AND iol.isactive='Y' AND ol.c_order_id=?", [o.c_order_id]);
      if (ip.length) { T.msg(trx, T.msgText(trx, 'MInOutInProgress') + ' (' + ip.map(function (r) { return r.dn; }).join(', ') + ')'); return false; }
      lines(trx, o, ['m_product_id']).forEach(function (l) {
        var old = D(l.qtyordered);
        if (old.compareTo(D(l.qtydelivered)) !== 0) {
          var ch = {};
          if (old.compareTo(D(l.qtydelivered)) > 0) { ch.qtylostsales = N(old.subtract(D(l.qtydelivered))); ch.qtyordered = N(D(l.qtydelivered)); } else ch.qtylostsales = 0;
          trx.update('c_orderline', l, ch); T.addDescription(trx, 'c_orderline', trx.get('c_orderline', l.c_orderline_id), 'Close (' + old.toString() + ')');
        }
      });
      o = trx.get('c_order', o.c_order_id);
      if (!reserveStock(trx, o, T.dt(trx, o.c_doctype_id), lines(trx, o, ['m_product_id']))) { T.msg(trx, 'Cannot unreserve Stock (close)'); return false; }
      setProcessed(trx, o, 'Y'); trx.update('c_order', trx.get('c_order', o.c_order_id), { docaction: '--' });
      calculateOrderTaxTotal(trx, trx.get('c_order', o.c_order_id));
      m = fire(trx, 'AFTER_CLOSE', 'c_order', trx.get('c_order', o.c_order_id)); if (m) { T.msg(trx, m); return false; }
      trx.update('c_order', trx.get('c_order', o.c_order_id), { docstatus: 'CL' });           // DocumentEngine.closeIt :629-631
      return true;
    },
    approveIt: function (trx, o) { trx.update('c_order', o, { isapproved: 'Y' }); return true; },
    rejectIt: function (trx, o) { trx.update('c_order', o, { isapproved: 'N' }); return true; },
    getSummary: function (trx, o) { return (o.documentno || '') + ': Grand Total=' + o.grandtotal + (o.description ? ' - ' + o.description : ''); }   // :3099-3112
  };
  // ── the in-memory reversal flag (MInOut/MInvoice/MAllocationHdr.setReversal — an instance field, never a column): kept per Trx
  function setReversal(trx, table, id) { (trx._reversals = trx._reversals || {})[table + ':' + id] = 1; }
  function isReversal(trx, table, id) { return !!(trx._reversals && trx._reversals[table + ':' + id]); }
  // record ids in creation order: a row created in this Trx ('#new:i') sorts after every stored one
  function idNum(v) { return ML.isNewId(v) ? 1e15 + Number(String(v).slice(5)) : Number(v); }
  // MAcctSchema.isBackDateTrxAllowed(ctx, dateAcct) :831-860 — AcctSchema1.BackDateDay (0/NULL = no limit)
  function backDateAllowed(trx, dateAcct) {
    if (dateAcct == null) return true;
    var ci = trx.q('SELECT c_acctschema1_id AS a FROM ad_clientinfo WHERE ad_client_id=?', [trx.env.client])[0], as = ci ? trx.get('c_acctschema', ci.a) : null;
    if (!as || !Number(as.backdateday)) return true;
    var t = new Date(String(trx.env.date || '').slice(0, 10) + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - Number(as.backdateday));
    return !(String(dateAcct).slice(0, 10) < t.toISOString().slice(0, 10));
  }
  // MInOut.periodClosedCheckForBackDateTrx :3538 / stockCoverageCheckForBackDateTrx :3384 — both return true unless AcctSchema1 costs by
  // Average PO/Invoice AND BackDateDay ≠ 0; that branch (back-date re-costing, F9) is not ported → refused BY NAME, never skipped.
  function backDateCostingNamed(trx) {
    var ci = trx.q('SELECT c_acctschema1_id AS a FROM ad_clientinfo WHERE ad_client_id=?', [trx.env.client])[0], as = ci ? trx.get('c_acctschema', ci.a) : null;
    if (as && (as.costingmethod === 'A' || as.costingmethod === 'I') && Number(as.backdateday)) return 'periodClosedCheckForBackDateTrx/stockCoverageCheckForBackDateTrx (MInOut.java:3384-3600, BackDateDay=' + as.backdateday + ') not ported — named';
    return null;
  }

  // ══ MOrder.createReversals :2764-2842 ════════════════════════════════════════════════════════════════════════
  // getShipments :1062-1074 / getInvoices :1031-1041 = the documents with a LINE on this order's lines, ORDER BY id DESC (loaded before the loop).
  function docsOfOrder(trx, o, hdr, lineTable) {
    var seen = {}, out = [];
    trx.find('c_orderline', { c_order_id: o.c_order_id }).forEach(function (ol) {
      trx.find(lineTable, { c_orderline_id: ol.c_orderline_id }).forEach(function (l) { var id = l[hdr + '_id']; if (!seen[id]) { seen[id] = 1; var d = trx.get(hdr, id); if (d) out.push(d); } });
    });
    return out.sort(function (a, b) { return idNum(b[hdr + '_id']) - idNum(a[hdr + '_id']); });
  }
  function createReversals(trx, o) {
    if (!Y(o.issotrx)) return true;                                                            // :2767
    var info = '@M_InOut_ID@:';
    var ships = docsOfOrder(trx, o, 'm_inout', 'm_inoutline');
    for (var i = 0; i < ships.length; i++) {
      var ship = trx.get('m_inout', ships[i].m_inout_id);
      if (/^(CL|RE|VO)$/.test(ship.docstatus || '')) continue;                                  // :2779-2784
      if (ship.docstatus !== 'CO') { if (MInOut.voidIt(trx, ship)) trx.update('m_inout', trx.get('m_inout', ship.m_inout_id), { docstatus: 'VO' }); }   // :2788-2792
      else if (MInOut.reverseCorrectIt(trx, ship)) { trx.update('m_inout', trx.get('m_inout', ship.m_inout_id), { docstatus: 'RE' }); info += ' ' + ship.documentno; }   // :2793-2797
      else { T.msg(trx, 'Could not reverse Shipment ' + ship.documentno + (trx._msg ? ' - ' + trx._msg : '')); return false; }
      trx.update('m_inout', trx.get('m_inout', ship.m_inout_id), { docaction: '--' });           // :2803-2804
    }
    info += ' - @C_Invoice_ID@:';
    var MI = ML.docActionFor('c_invoice'), invs = docsOfOrder(trx, o, 'c_invoice', 'c_invoiceline');
    for (var j = 0; j < invs.length; j++) {
      var inv = trx.get('c_invoice', invs[j].c_invoice_id);
      if (/^(CL|RE|VO)$/.test(inv.docstatus || '')) continue;                                   // :2814-2817
      if (!MI) { T.msg(trx, 'MInvoice DocAction class not loaded (model_invoice.js) — cannot reverse Invoice ' + inv.documentno); return false; }
      if (inv.docstatus !== 'CO') { if (MI.voidIt(trx, inv)) trx.update('c_invoice', trx.get('c_invoice', inv.c_invoice_id), { docstatus: 'VO' }); }   // :2821-2825
      else if (MI.reverseCorrectIt(trx, inv)) { trx.update('c_invoice', trx.get('c_invoice', inv.c_invoice_id), { docstatus: 'RE' }); info += ' ' + inv.documentno; }
      else { T.msg(trx, 'Could not reverse Invoice ' + inv.documentno + (trx._msg ? ' - ' + trx._msg : '')); return false; }
      trx.update('c_invoice', trx.get('c_invoice', inv.c_invoice_id), { docaction: '--' });     // :2836-2837
    }
    T.msg(trx, info);                                                                          // :2840 m_processMsg
    return true;
  }
  // MOrder.setProcessed :1127-1140 + PO.setProcessedOn (PO.java:1108-1138, env.now = the recorded clock)
  function setProcessed(trx, o, flag) {
    var ch = { processed: flag }; if (flag === 'Y' && !Number(o.processedon) && trx.env.nowMillis != null) ch.processedon = trx.env.nowMillis;
    trx.update('c_order', o, ch);
    trx.find('c_orderline', { c_order_id: o.c_order_id }).forEach(function (l) { trx.update('c_orderline', l, { processed: flag }); });
    trx.find('c_ordertax', { c_order_id: o.c_order_id }).forEach(function (t) { trx.update('c_ordertax', t, { processed: flag }); });
  }
  // CreditManagerOrder.checkCreditStatus(Prepare) model/credit :48-97 (CHECK_CREDIT_ON_CASH_POS_ORDER / _PREPAY_ORDER default true)
  function creditOrder(trx, o, d) {
    if (!Y(o.issotrx)) return null;
    var bp = trx.get('c_bpartner', o.bill_bpartner_id || o.c_bpartner_id); if (!bp || !(D(o.grandtotal).signum() > 0)) return null;
    if (bp.socreditstatus === 'S') return '@BPartnerCreditStop@ - @TotalOpenBalance@=' + bp.totalopenbalance + ', @SO_CreditLimit@=' + bp.so_creditlimit;
    if (bp.socreditstatus === 'H') return '@BPartnerCreditHold@ - @TotalOpenBalance@=' + bp.totalopenbalance + ', @SO_CreditLimit@=' + bp.so_creditlimit;
    var lim = D(bp.so_creditlimit), st = bp.socreditstatus;                                  // MBPartner.getSOCreditStatus(amt) :823-848
    if (st !== 'X' && st !== 'S' && lim.signum() !== 0 && lim.subtract(D(o.grandtotal)).compareTo(D(bp.totalopenbalance)) < 0)
      return '@BPartnerOverOCreditHold@ - @TotalOpenBalance@=' + bp.totalopenbalance + ', @GrandTotal@=' + o.grandtotal + ', @SO_CreditLimit@=' + bp.so_creditlimit;
    return null;
  }

  function ctorMod() { return (typeof module !== 'undefined' && module.exports) ? require('./model_ctor') : (typeof window !== 'undefined' ? window.ModelCtor : globalThis.ModelCtor); }
  // ══ MOrder.createShipment(dt, movementDate) :2433-2490 ═════════════════════════════════════════════════════════
  function createShipment(trx, o, d, movementDate) {
    var C = ctorMod(), shipment = C.MInOutFromOrder(trx, trx.get('c_order', o.c_order_id), d.c_doctypeshipment_id, movementDate);
    if (!shipment.save()) { T.msg(trx, 'Could not create Shipment'); return null; }
    var oLines = trx.find('c_orderline', { c_order_id: o.c_order_id }, ['line']);            // getLines(true, null)
    for (var i = 0; i < oLines.length; i++) {
      var oLine = oLines[i], ioLine = C.MInOutLine(trx, shipment);
      var MovementQty = D(oLine.qtyordered).subtract(D(oLine.qtydelivered));                // Qty = Ordered - Delivered
      if (MovementQty.signum() === 0 && D(trx.get('c_order', o.c_order_id).processedon).signum() !== 0) continue;   // reactivated + completed again
      var M_Locator_ID = C.storageLocator(trx, oLine.m_warehouse_id, oLine.m_product_id, Number(oLine.m_attributesetinstance_id || 0), MovementQty);
      if (!M_Locator_ID) M_Locator_ID = C.defaultLocator(trx, oLine.m_warehouse_id);
      C.ioSetOrderLine(trx, ioLine, oLine, M_Locator_ID, MovementQty);
      C.ioSetQty(trx, ioLine, MovementQty);
      if (D(oLine.qtyentered).compareTo(D(oLine.qtyordered)) !== 0) C.ioSetQtyEntered(trx, ioLine, MovementQty.multiply(D(oLine.qtyentered)).divide(D(oLine.qtyordered), 6, HU));
      if (!ioLine.save()) { T.msg(trx, 'Could not create Shipment Line'); return null; }
    }
    var res = ML.processIt(trx, 'm_inout', shipment.id(), 'CO');
    if (!res.ok) throw new Error('FailedProcessingDocument - ' + (res.msg || res.status));
    var sh = trx.get('m_inout', shipment.id());
    if (sh.docstatus !== 'CO') { T.msg(trx, '@M_InOut_ID@: ' + (res.msg || '')); return null; }
    return sh;
  }

  function matchMod() { return (typeof module !== 'undefined' && module.exports) ? require('./model_match') : (typeof window !== 'undefined' ? window.ModelMatch : globalThis.ModelMatch); }
  function sameAsi(a, b) { return String(a.m_attributesetinstance_id || 0) === String(b.m_attributesetinstance_id || 0); }
  // IDocsPostProcess (process/IDocsPostProcess.java): the PO instances a completion queues for posting after the document; each
  // entry carries ITS OWN in-memory Posted flag (DocumentEngine.java:367 skips an entry whose instance says Posted=Y).
  function addDocsPostProcess(trx, table, row) { (trx._docsPost = trx._docsPost || []).push({ table: table, id: row[table + '_id'], posted: row.posted }); }
  // ══ MInOut DocAction (prepareIt :1437-1590, completeIt :1630-2159) ════════════════════════════════════════════
  function ioLines(trx, io) { return trx.find('m_inoutline', { m_inout_id: io.m_inout_id }, ['line']).filter(function (l) { return l.isactive !== 'N'; }); }
  var MInOut = {
    prepareIt: function (trx, io) {
      var m = fire(trx, 'BEFORE_PREPARE', 'm_inout', io); if (m) { T.msg(trx, m); return 'IN'; }
      var d = T.dt(trx, io.c_doctype_id);
      if (nz(io.c_order_id) && nz(io.m_rma_id)) { T.msg(trx, '@OrderOrRMA@'); return 'IN'; }
      if (!T.periodOpen(trx, io.dateacct, d.docbasetype, io.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return 'IN'; }
      var ls = ioLines(trx, io); if (!ls.length) { T.msg(trx, '@NoLines@'); return 'IN'; }
      var vol = Z, wt = Z;
      ls.forEach(function (l) { var p = T.product(trx, l.m_product_id); if (p) { vol = vol.add(D(p.volume).multiply(D(l.movementqty))); wt = wt.add(D(p.weight).multiply(D(l.movementqty))); } });
      var so1 = Y(io.issotrx);                                                                // :1510-1545 Mandatory Attributes (MandatoryType When Shipping counts on an outgoing document)
      for (var mi = 0; mi < ls.length; mi++) { var ml = ls[mi], mp = nz(ml.m_product_id) ? T.product(trx, ml.m_product_id) : null;
        if (nz(ml.m_attributesetinstance_id) || !mp || !ASI().asiMandatoryFor(trx, mp, 'S', so1) || !nz(mp.m_attributeset_id) || ASI().excludeTableEntry(trx, mp, 'M_InOutLine', so1)) continue;
        var qma = trx.find('m_inoutlinema', { m_inoutline_id: ml.m_inoutline_id }).filter(function (x) { return x.isautogenerated !== 'Y'; }).reduce(function (acc, x) { return acc.add(D(x.movementqty)); }, Z);
        if (qma.subtract(D(ml.movementqty)).signum() !== 0) { T.msg(trx, ASI().mandatoryMsg(ml.line, mp)); return 'IN'; } }
      trx.update('m_inout', io, { volume: N(vol), weight: N(wt) });                          // :1531-1532
      if (!isReversal(trx, 'm_inout', io.m_inout_id)) createConfirmation(trx, io, d);           // :1549-1552 not for a reversal
      m = fire(trx, 'AFTER_PREPARE', 'm_inout', io); if (m) { T.msg(trx, m); return 'IN'; }
      if (nz(io.m_rma_id)) {                                                                   // :1571-1582 the header's RMA = the one its lines name (several: none)
        var rmaIds = {}; ioLinesAll(trx, io).forEach(function (l) { var rl = nz(l.m_rmaline_id) ? trx.get('m_rmaline', l.m_rmaline_id) : null; if (rl) rmaIds[rl.m_rma_id] = rl.m_rma_id; });
        var ids = Object.keys(rmaIds);
        if (ids.length > 1) trx.update('m_inout', io, { m_rma_id: null }); else if (ids.length === 1 && ids[0] !== String(io.m_rma_id)) trx.update('m_inout', io, { m_rma_id: rmaIds[ids[0]] });
      }
      if (io.docaction !== 'CO') trx.update('m_inout', io, { docaction: 'CO' });
      trx._justPrepared = 'm_inout:' + io.m_inout_id;
      return 'IP';
    },
    completeIt: function (trx, io) {
      if (trx._justPrepared !== 'm_inout:' + io.m_inout_id) { var st = MInOut.prepareIt(trx, io); if (st !== 'IP') return st; }
      trx._justPrepared = null;
      var m = fire(trx, 'BEFORE_COMPLETE', 'm_inout', io); if (m) { T.msg(trx, m); return 'IN'; }
      if (trx.find('m_inoutconfirm', { m_inout_id: io.m_inout_id }).some(function (c) { return !Y(c.processed) && c.confirmtype !== 'XC'; })) { T.msg(trx, '@Open@: @M_InOutConfirm_ID@'); return 'IP'; }   // :1648-1651 pendingCustomerConfirmations :2203-2216
      if (!Y(io.isapproved)) trx.update('m_inout', io, { isapproved: 'Y' });
      var mt = io.movementtype, out = mt.charAt(1) === '-', so = Y(io.issotrx), rev = isReversal(trx, 'm_inout', io.m_inout_id);
      var ls = ioLines(trx, io);
      for (var li = 0; li < ls.length; li++) {
        var sl = ls[li], p = T.product(trx, sl.m_product_id);
        var qty = out ? D(sl.movementqty).negate() : D(sl.movementqty);
        var ol = nz(sl.c_orderline_id) ? trx.get('c_orderline', sl.c_orderline_id) : null;
        var oh = ol ? trx.get('c_order', ol.c_order_id) : null, closed = oh && oh.docstatus === 'CL';
        if (T.isStocked(p)) {
          if (!rev) {                                                                          // :1715-1733 "Ignore the Material Policy when is Reverse Correction"
            var mq0 = D(sl.movementqty), qtyOnLineMA = trx.find('m_inoutlinema', { m_inoutline_id: sl.m_inoutline_id }).filter(function (x) { return x.isautogenerated === 'N'; }).reduce(function (acc, x) { return acc.add(D(x.movementqty)); }, Z);   // MInOutLineMA.getManualQty
            if ((mq0.signum() !== 0 && qtyOnLineMA.signum() !== 0 && mq0.signum() !== qtyOnLineMA.signum()) || qtyOnLineMA.abs().compareTo(mq0.abs()) > 0) { T.msg(trx, '@Over_Qty_On_Attribute_Tab@ ' + sl.line); return 'IN'; }   // :1723-1729
            checkMaterialPolicy(trx, io, sl, p, LBL_BREAK_O === 'fullpolicy' ? mq0 : mq0.subtract(qtyOnLineMA));                    // :1731 only the part the user did not allocate by hand
          }                                                                                    // a reversal keeps the copied MA
          var resv = D(sl.movementqty);                                                         // :1748-1760 storageReservationToUpdate
          if (ol && !rev) { if (resv.compareTo(D(ol.qtyreserved)) > 0) resv = D(ol.qtyreserved); }
          else if (ol && rev) { if (resv.negate().add(D(ol.qtyreserved)).compareTo(D(ol.qtyordered)) > 0) resv = D(ol.qtyordered).subtract(D(ol.qtyreserved)); }
          var resvGate = ol && !(rev && RCPT_BREAK === 'keepresv') && ((!rev && D(ol.qtyreserved).signum() > 0) || (rev && D(ol.qtyordered).signum() > 0));   // :1819-1820 / :1917-1918
          var mtrx = null;
          if (!nz(sl.m_attributesetinstance_id)) {
            trx.find('m_inoutlinema', { m_inoutline_id: sl.m_inoutline_id }).forEach(function (ma) {   // :1750-1790
              var qma = out ? D(ma.movementqty).negate() : D(ma.movementqty);
              var e = T.storageAdd(trx, sl.m_locator_id, sl.m_product_id, ma.m_attributesetinstance_id, qma, ma.datematerialpolicy); if (e) throw new Error(e);
              mtrx = trx.insert('m_transaction', ML.newPO(trx, 'm_transaction', { ad_org_id: sl.ad_org_id, movementtype: mt, m_locator_id: sl.m_locator_id, m_product_id: sl.m_product_id,
                m_attributesetinstance_id: ma.m_attributesetinstance_id, movementqty: N(qma), movementdate: io.movementdate, m_inoutline_id: sl.m_inoutline_id }));
            });
            if (ol && mtrx && !closed && resvGate && nz(ol.m_product_id))
              T.reservationAdd(trx, ol.m_warehouse_id, ol.m_product_id, ol.m_attributesetinstance_id, resv.negate(), so,
                { ad_table_id: 320, record_id: sl.m_inoutline_id, c_doctype_id: io.c_doctype_id, documentno: io.documentno, lineno: sl.line });
          }
          if (!mtrx) {                                                                        // :1817-1898 fallback (ASI set on the line)
            var e2 = T.storageAdd(trx, sl.m_locator_id, sl.m_product_id, sl.m_attributesetinstance_id, qty, io.movementdate); if (e2) throw new Error(e2);
            if (ol && nz(ol.m_product_id) && !closed && resvGate)
              T.reservationAdd(trx, ol.m_warehouse_id, ol.m_product_id, ol.m_attributesetinstance_id, resv.negate(), so,
                { ad_table_id: 320, record_id: sl.m_inoutline_id, c_doctype_id: io.c_doctype_id, documentno: io.documentno, lineno: sl.line });
            trx.insert('m_transaction', ML.newPO(trx, 'm_transaction', { ad_org_id: sl.ad_org_id, movementtype: mt, m_locator_id: sl.m_locator_id, m_product_id: sl.m_product_id,
              m_attributesetinstance_id: sl.m_attributesetinstance_id || 0, movementqty: N(qty), movementdate: io.movementdate, m_inoutline_id: sl.m_inoutline_id }));
          }
        }
        if (p && ol && !closed && D(ol.qtyordered).signum() >= 0 && !(rev && RCPT_BREAK === 'keepresv')) {                          // :1961-1971 correct order line
          var nr = D(ol.qtyreserved).subtract(D(sl.movementqty));
          if (nr.signum() < 0 || D(ol.qtydelivered).compareTo(D(ol.qtyordered)) > 0) nr = Z;
          trx.update('c_orderline', ol, { qtyreserved: N(nr) });
        }
        if (ol && (so || !nz(sl.m_product_id))) {                                             // :1974-1985
          trx.update('c_orderline', ol, { qtydelivered: N(so ? D(ol.qtydelivered).subtract(qty) : D(ol.qtydelivered).add(qty)), datedelivered: io.movementdate });
        }
        else if (!nz(sl.c_orderline_id) && nz(sl.m_rmaline_id)) {                                               // :1984-2002 Update RMA Line Qty Delivered -> E.rmaReceiptEffects (SD-16)
          var rLine = trx.get('m_rmaline', sl.m_rmaline_id), EE = engineMod();
          if (rLine && EE && EE.rmaReceiptEffects) {
            var eff = EE.rmaReceiptEffects(io, [{ m_rmaline_id: sl.m_rmaline_id, c_orderline_id: null, movementqty: sl.movementqty }], [{ m_rmaline_id: rLine.m_rmaline_id, qtydelivered: rLine.qtydelivered }]);
            for (var ei = 0; ei < eff.ops.length; ei++) { var er = ML.save(trx, 'm_rmaline', trx.get('m_rmaline', sl.m_rmaline_id), { qtydelivered: eff.ops[ei].qtydelivered }); if (!er.ok) { T.msg(trx, 'Could not update RMA Line: ' + er.error); return 'IN'; } }
          } else trx.say('§MODEL-UNPORTED-DEP RMA line qty delivered needs erp_engine.rmaReceiptEffects, not loaded on this host');
        }
        if (p && so && T.isCreateAsset(trx, p) && !T.assetGroupIsFixed(trx, p) && D(sl.movementqty).signum() > 0 && !rev) { T.msg(trx, 'Create Asset for SO (MInOut.java:2014-2042) — non-core, named'); return 'IN'; }   // :2014-2021: an asset product whose group is NOT a fixed-asset group (a customer asset)
        if (!so && nz(sl.m_product_id) && !rev) {                                              // :2047-2134 Matching (:2048 not for a reversal)
          var MM = matchMod(), matchQty = D(sl.movementqty);
          var iLine = trx.find('c_invoiceline', { m_inoutline_id: sl.m_inoutline_id }).sort(function (a, b) { return Number(a.c_invoiceline_id) - Number(b.c_invoiceline_id); })[0] || null;   // MInvoiceLine.getOfInOutLine
          if (iLine && nz(iLine.m_product_id)) {                                                 // Invoice - Receipt Match
            if (matchQty.compareTo(D(iLine.qtyinvoiced)) > 0) matchQty = D(iLine.qtyinvoiced);
            if (!MM.miGet(trx, sl.m_inoutline_id, iLine.c_invoiceline_id).length) {
              var inv = MM.newMatchInv(trx, iLine, io.movementdate, matchQty);
              if (!sameAsi(sl, iLine)) { var r0 = ML.save(trx, 'c_invoiceline', iLine, { m_attributesetinstance_id: sl.m_attributesetinstance_id || 0 }); if (!r0.ok) throw new Error(r0.error); inv.set('m_attributesetinstance_id', sl.m_attributesetinstance_id || 0); }
              if (!inv.save()) { T.msg(trx, 'Could not create Inv Matching'); return 'IN'; }
              addDocsPostProcess(trx, 'm_matchinv', inv.row);
            }
          }
          if (nz(sl.c_orderline_id)) {                                                           // Link to Order — Ship - PO
            var po = MM.create(trx, null, trx.get('m_inoutline', sl.m_inoutline_id), io.movementdate, matchQty);
            if (po) {
              if (!po.save()) { T.msg(trx, 'Could not create PO Matching'); return 'IN'; }
              if (!Y(po.get('posted'))) addDocsPostProcess(trx, 'm_matchpo', po.row);
              MM.miGetInOut(trx, io.m_inout_id).forEach(function (mi) { addDocsPostProcess(trx, 'm_matchinv', mi); });
            }
            if (ol && !nz(ol.m_attributesetinstance_id) && D(sl.movementqty).compareTo(D(ol.qtyordered)) === 0 && nz(sl.m_attributesetinstance_id)) {   // Update PO with ASI [ 1876965 ]
              var r1 = ML.save(trx, 'c_orderline', trx.get('c_orderline', ol.c_orderline_id), { m_attributesetinstance_id: sl.m_attributesetinstance_id }); if (!r1.ok) throw new Error(r1.error);
            }
          } else if (iLine && nz(iLine.c_orderline_id)) {                                       // No Order — PO(Inv) Matching
            var po2 = MM.create(trx, iLine, trx.get('m_inoutline', sl.m_inoutline_id), io.movementdate, matchQty);
            if (po2) { if (!po2.save()) { T.msg(trx, 'Could not create PO(Inv) Matching'); return 'IN'; } if (!Y(po2.get('posted'))) addDocsPostProcess(trx, 'm_matchpo', po2.row); }
            var ol2 = trx.get('c_orderline', iLine.c_orderline_id);
            if (ol2 && !nz(ol2.m_attributesetinstance_id) && D(sl.movementqty).compareTo(D(ol2.qtyordered)) === 0 && nz(sl.m_attributesetinstance_id)) {
              var r2 = ML.save(trx, 'c_orderline', ol2, { m_attributesetinstance_id: sl.m_attributesetinstance_id }); if (!r2.ok) throw new Error(r2.error);
            }
          }
        }
      }
      m = fire(trx, 'AFTER_COMPLETE', 'm_inout', io); if (m) { T.msg(trx, m); return 'IN'; }
      trx.update('m_inout', io, { processed: 'Y', docaction: 'CL' });
      trx.find('m_inoutline', { m_inout_id: io.m_inout_id }).forEach(function (l) { trx.update('m_inoutline', l, { processed: 'Y' }); });   // MInOut.setProcessed
      return 'CO';
    },
    // MInOut.voidIt :2605-2684
    voidIt: function (trx, io) {
      if (/^(CL|RE|VO)$/.test(io.docstatus || '')) { T.msg(trx, 'Document Closed: ' + io.docstatus); return false; }   // :2609-2615
      if (/^(DR|IN|IP|AP|NA)$/.test(io.docstatus || 'DR')) {                                     // :2618-2648 not processed
        var m = fire(trx, 'BEFORE_VOID', 'm_inout', io); if (m) { T.msg(trx, m); return false; }
        ioLinesAll(trx, io).forEach(function (l) {                                              // getLines(false)
          var old = D(l.movementqty);
          if (old.signum() !== 0) { trx.update('m_inoutline', l, { qtyentered: 0, movementqty: 0 }); T.addDescription(trx, 'm_inoutline', trx.get('m_inoutline', l.m_inoutline_id), 'Void (' + old.toString() + ')'); }   // setQty(ZERO) :2637
        });
        trx.update('m_inout', trx.get('m_inout', io.m_inout_id), { docstatus: 'VO' });          // :2645-2646
        var vc = voidConfirmations(trx, io); if (vc) { T.msg(trx, vc); return false; }
      } else {                                                                                   // :2649-2674 processed → reverse
        var d = T.dt(trx, io.c_doctype_id), accrual = !T.periodOpen(trx, io.dateacct, d.docbasetype, io.ad_org_id) || !backDateAllowed(trx, io.dateacct);
        return accrual ? MInOut.reverseAccrualIt(trx, io) : MInOut.reverseCorrectIt(trx, io);
      }
      var m2 = fire(trx, 'AFTER_VOID', 'm_inout', io); if (m2) { T.msg(trx, m2); return false; }   // :2676-2679
      ioSetProcessed(trx, trx.get('m_inout', io.m_inout_id), 'Y');
      trx.update('m_inout', trx.get('m_inout', io.m_inout_id), { docaction: '--' });
      return true;
    },
    // MInOut.closeIt :2691-2707
    closeIt: function (trx, io) {
      var m = fire(trx, 'BEFORE_CLOSE', 'm_inout', io); if (m) { T.msg(trx, m); return false; }
      ioSetProcessed(trx, trx.get('m_inout', io.m_inout_id), 'Y');
      trx.update('m_inout', trx.get('m_inout', io.m_inout_id), { docaction: '--' });
      m = fire(trx, 'AFTER_CLOSE', 'm_inout', io); if (m) { T.msg(trx, m); return false; }
      return true;
    },
    // MInOut.reverseCorrectIt :2714-2736 / reverseAccrualIt :2941-2963
    reverseCorrectIt: function (trx, io) { return reverseIt(trx, io, false); },
    reverseAccrualIt: function (trx, io) { return reverseIt(trx, io, true); },
    approveIt: function (trx, io) { trx.update('m_inout', io, { isapproved: 'Y' }); return true; },
    getSummary: function (trx, io) { return (io.documentno || '') + (io.description ? ' - ' + io.description : ''); }
  };
  function ioLinesAll(trx, io) { return trx.find('m_inoutline', { m_inout_id: io.m_inout_id }, ['line', 'm_inoutline_id']); }   // MInOut.getLines(false): ORDER BY Line, M_InOutLine_ID
  // MInOut.setProcessed :? — header + "UPDATE M_InOutLine SET Processed=?"
  function ioSetProcessed(trx, io, flag) {
    trx.update('m_inout', io, { processed: flag });
    trx.find('m_inoutline', { m_inout_id: io.m_inout_id }).forEach(function (l) { trx.update('m_inoutline', l, { processed: flag }); });
  }
  // MInOut.createConfirmation :1175-1227 — what the document type asks for: Pick/QA (PC), then, once that is processed, Ship/Receipt (SC); an existing one is kept (MInOutConfirm.create :64-93)
  function createConfirmation(trx, io, d) {
    var pick = Y(d.ispickqaconfirm), ship = Y(d.isshipconfirm); if ((!pick && !ship) || /noconfirm/.test(RMA_BREAK)) return;
    if (pick && ship) {
      var cs = trx.find('m_inoutconfirm', { m_inout_id: io.m_inout_id }), of = function (t) { return cs.filter(function (c) { return c.confirmtype === t; }); };
      if (of('PC').some(function (c) { return !Y(c.processed); })) return;
      if (!of('PC').length) PXO.MInOutConfirm_create(trx, io, 'PC', false); else if (!of('SC').length) PXO.MInOutConfirm_create(trx, io, 'SC', false);
      return;
    }
    PXO.MInOutConfirm_create(trx, io, pick ? 'PC' : 'SC', true);
  }
  // MInOut.voidConfirmations :1232-1243 — an unprocessed confirmation is voided through its own DocAction (MInOutConfirm — not ported → named)
  function voidConfirmations(trx, io) {
    var open = trx.find('m_inoutconfirm', { m_inout_id: io.m_inout_id }).filter(function (c) { return !Y(c.processed); });
    return open.length ? 'MInOutConfirm.voidIt (MInOut.java:1232-1243) not ported — ' + open.length + ' open confirmation(s); named' : null;
  }
  // the shared body of reverseCorrectIt :2714-2736 and reverseAccrualIt :2941-2963
  function reverseIt(trx, io, accrual) {
    var tb = accrual ? 'REVERSEACCRUAL' : 'REVERSECORRECT';
    var m = fire(trx, 'BEFORE_' + tb, 'm_inout', io); if (m) { T.msg(trx, m); return false; }
    var reversal = reverse(trx, io, accrual);
    if (!reversal) return false;
    m = fire(trx, 'AFTER_' + tb, 'm_inout', trx.get('m_inout', io.m_inout_id)); if (m) { T.msg(trx, m); return false; }
    T.msg(trx, reversal.documentno);
    var cur = trx.get('m_inout', io.m_inout_id);
    ioSetProcessed(trx, cur, 'Y');
    trx.update('m_inout', cur, { docstatus: 'RE', docaction: '--' });                           // :2733-2734 "may come from void"
    return true;
  }
  // MInOut.reverse(accrual) :2743-2893
  function reverse(trx, io, accrual) {
    var dt = T.dt(trx, io.c_doctype_id);
    var reversalDate = accrual ? trx.env.date : io.dateacct; if (reversalDate == null) reversalDate = trx.env.date;   // :2745-2748
    var reversalMovementDate = accrual ? reversalDate : io.movementdate;
    if (!T.periodOpen(trx, reversalDate, dt.docbasetype, io.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return null; }   // :2750-2754
    if (!backDateAllowed(trx, reversalDate)) { T.msg(trx, '@BackDateTrxNotAllowed@'); return null; }       // :2755-2759
    var bd = backDateCostingNamed(trx); if (bd) { T.msg(trx, bd); return null; }                // :2761-2773
    var outer = trx._docsPost, matches = trx._docsPost = [], unmatched = Y(io.issotrx) || reverseMatching(trx, io, reversalDate); trx._docsPost = outer;   // :2776-2780
    if (!unmatched) return null;
    var C = ctorMod();
    var rv = MInOut_copyFrom(trx, io, reversalMovementDate, reversalDate, io.c_doctype_id, Y(io.issotrx), false, true);   // :2783-2789 Deep Copy
    if (!rv) { T.msg(trx, 'Could not create Ship Reversal'); return null; }
    var revId = rv.m_inout_id; setReversal(trx, 'm_inout', revId);                              // :2790
    var sLines = ioLinesAll(trx, io), rLines = ioLinesAll(trx, rv);
    for (var i = 0; i < rLines.length; i++) {                                                   // :2793-2857
      var rLine = rLines[i], sLine = sLines[i];
      var r = ML.save(trx, 'm_inoutline', rLine, { qtyentered: N(D(rLine.qtyentered).negate()), movementqty: N(D(rLine.movementqty).negate()),
        m_attributesetinstance_id: sLine.m_attributesetinstance_id == null ? 0 : sLine.m_attributesetinstance_id, reversalline_id: sLine.m_inoutline_id });
      if (!r.ok) { T.msg(trx, 'Could not correct Ship Reversal Line'); return null; }
      rLine = r.row;
      if (!nz(rLine.m_attributesetinstance_id)) {                                               // :2808-2819 copy MA (negated)
        trx.find('m_inoutlinema', { m_inoutline_id: sLine.m_inoutline_id }).forEach(function (ma) {
          trx.insert('m_inoutlinema', ML.newPO(trx, 'm_inoutlinema', { ad_client_id: rLine.ad_client_id, ad_org_id: rLine.ad_org_id, m_inoutline_id: rLine.m_inoutline_id,
            m_attributesetinstance_id: ma.m_attributesetinstance_id, movementqty: N(D(ma.movementqty).negate()), datematerialpolicy: ma.datematerialpolicy, isautogenerated: ma.isautogenerated }));
        });
      }
      trx.find('a_asset', { m_inoutline_id: sLine.m_inoutline_id }).forEach(function (a) {     // :2820-2827 MAsset.getFromShipment → de-activate
        var ra = ML.save(trx, 'a_asset', a, { isactive: 'N', description: a.description + ' (' + rv.documentno + ' #' + rLine.line + '<-)' }); if (!ra.ok) throw new Error('SaveError a_asset: ' + ra.error);
      });
      trx.find('c_invoiceline', { m_inoutline_id: sLine.m_inoutline_id }).forEach(function (il) {   // :2829-2856 un-link the invoice lines (setM_InOutLine_ID(0) → NULL)
        var ri = ML.save(trx, 'c_invoiceline', il, { m_inoutline_id: null }); if (!ri.ok) throw new Error('SaveError c_invoiceline: ' + ri.error);
      });
    }
    rv = trx.get('m_inout', revId);
    var hr = ML.save(trx, 'm_inout', rv, { c_order_id: io.c_order_id, m_rma_id: io.m_rma_id, reversal_id: io.m_inout_id,     // :2858-2864
      description: rv.description == null || rv.description === '' ? '{->' + io.documentno + ')' : rv.description + ' | {->' + io.documentno + ')' });
    if (!hr.ok) throw new Error('SaveError m_inout: ' + hr.error);
    (trx._docsPostOf = trx._docsPostOf || {})['m_inout:' + revId] = matches;                    // :2866 reversal.docsPostProcess = this.docsPostProcess: posted after the reversal
    var res = ML.processIt(trx, 'm_inout', revId, 'CO');                                       // :2869-2874
    rv = trx.get('m_inout', revId);
    if (!res.ok || rv.docstatus !== 'CO') { T.msg(trx, 'Reversal ERROR: ' + (res.msg || res.status)); return null; }
    MInOut.closeIt(trx, rv);                                                                    // :2875-2879
    trx.update('m_inout', trx.get('m_inout', revId), { processing: 'N', docstatus: 'RE', docaction: '--' });
    var cur = trx.get('m_inout', io.m_inout_id);                                                // :2881-2889
    T.addDescription(trx, 'm_inout', cur, '(' + rv.documentno + '<-)');
    trx.update('m_inout', trx.get('m_inout', io.m_inout_id), { docstatus: 'RE', reversal_id: revId });
    var vc = voidConfirmations(trx, io); if (vc) { T.msg(trx, vc); return null; }
    return trx.get('m_inout', revId);
  }
  // MInOut.reverseMatching(reversalDate) :2901-2936 — the receipt's invoice matches first, then its order matches; one reversed before is passed over
  function reverseMatching(trx, io, reversalDate) {
    var M = matchMod(), all = function (table, rows, reverseOne) {
      return rows.every(function (m) {
        if (nz(m.reversal_id) || /<-\)$/.test(m.description || '')) return true;
        var r = reverseOne(trx, m, reversalDate); if (!r) { T.msg(trx, 'Failed to create reversal for ' + table + ' ' + m.documentno); return false; }
        addDocsPostProcess(trx, table, r); return true;
      });
    };
    return all('m_matchinv', M.miGetInOut(trx, io.m_inout_id), M.miReverse) && (RCPT_BREAK === 'keepmatch' || all('m_matchpo', M.mpoGetInOut(trx, io.m_inout_id), M.mpoReverse));
  }
  // MInOut.copyFrom(from, dateDoc, dateAcct, C_DocType_ID, isSOTrx, counter, trxName, setOrder) :436-522
  function MInOut_copyFrom(trx, from, dateDoc, dateAcct, dtId, isSOTrx, counter, setOrder) {
    if (counter) throw new Error('MInOut.copyFrom(counter=true) — counter documents not ported (named)');
    var to = ML.newRecord(trx, 'm_inout', {});                                                  // new MInOut(ctx, 0) → setInitialDefaults
    ML.copyValues(trx, 'm_inout', from, to, from.ad_client_id, from.ad_org_id);                 // :441
    to.set('documentno', null);                                                                 // :442-443 (key + DocumentNo reset)
    to.set('docstatus', 'DR').set('docaction', 'CO').set('c_doctype_id', dtId).set('issotrx', isSOTrx ? 'Y' : 'N');   // :445-449
    to.set('dateordered', dateDoc).set('dateacct', dateAcct).set('movementdate', dateDoc).set('dateprinted', null).set('isprinted', 'N')   // :456-466
      .set('datereceived', null).set('nopackages', 0).set('shipdate', null).set('pickdate', null).set('isintransit', 'N');
    to.set('isapproved', 'N').set('c_invoice_id', null).set('trackingno', null).set('isindispute', 'N');   // :467-470
    to.set('posted', 'N').set('processed', 'N').set('processing', 'N').set('c_order_id', null).set('m_rma_id', null);   // :472-477
    to.set('ref_inout_id', null); if (setOrder) to.set('c_order_id', from.c_order_id).set('m_rma_id', from.m_rma_id);   // :503-511
    if (!to.save()) throw new Error('Could not create Shipment');                               // :513-514
    if (MInOut_copyLinesFrom(trx, trx.get('m_inout', to.id()), from, counter, setOrder) <= 0) throw new Error('Could not create Shipment Lines');   // :518-519
    return trx.get('m_inout', to.id());
  }
  // MInOut.copyLinesFrom(otherShipment, counter, setOrder) :976-1050
  function MInOut_copyLinesFrom(trx, to, other, counter, setOrder) {
    if (Y(to.processed) || Y(to.posted) || other == null) return 0;                             // :978-979
    var C = ctorMod(), fromLines = ioLinesAll(trx, other), count = 0;
    for (var i = 0; i < fromLines.length; i++) {
      var fl = fromLines[i], line = C.MInOutLine(trx, to);                                      // new MInOutLine(this)
      ML.copyValues(trx, 'm_inoutline', fl, line, fl.ad_client_id, fl.ad_org_id);              // :987-990 (not counter)
      line.set('m_inout_id', to.m_inout_id);                                                    // :991-992
      if (!setOrder) line.set('c_orderline_id', null).set('m_rmaline_id', null);                // :994-998
      if (!counter) line.set('m_attributesetinstance_id', 0);                                   // :999-1000
      line.set('ref_inoutline_id', null).set('isinvoiced', 'N').set('confirmedqty', 0).set('pickedqty', 0).set('scrappedqty', 0).set('targetqty', 0);   // :1002-1008
      if (String(to.m_warehouse_id) !== String(other.m_warehouse_id)) line.set('m_locator_id', null);   // :1010-1014 (locator re-derived — named: only same-warehouse copies reach here)
      line.set('processed', 'N');                                                               // :1035
      if (line.save()) count++;
    }
    if (fromLines.length !== count) { trx.say('§MODEL-SEVERE MInOut.copyLinesFrom Line difference - From=' + fromLines.length + ' <> Saved=' + count); count = -1; }   // :1045-1048
    return count;
  }
  // MInOut.checkMaterialPolicy — outgoing (C-/V-) FiFo/LiFo over positive storages of the line's locator; incoming V+
  // gets one MA at MovementDate (autoBalanceNegative not ported — named in the log when a negative storage exists).
  function checkMaterialPolicy(trx, io, sl, p, qty) {
    trx.find('m_inoutlinema', { m_inoutline_id: sl.m_inoutline_id }).forEach(function (ma) { if (ma.isautogenerated === 'Y') trx.del('m_inoutlinema', ma); });
    if (qty.signum() === 0 || nz(sl.m_attributesetinstance_id)) return;
    var mt = io.movementtype;
    function ma(asi, q, dmp) { trx.insert('m_inoutlinema', ML.newPO(trx, 'm_inoutlinema', { ad_org_id: sl.ad_org_id, m_inoutline_id: sl.m_inoutline_id, m_attributesetinstance_id: asi || 0, movementqty: N(q), datematerialpolicy: dmp, isautogenerated: 'Y' })); }
    var day = String(io.movementdate || '').slice(0, 10) + ' 00:00:00';
    function addOrCreate(asi, q, dmp) {                                                        // MInOutLineMA.addOrCreate :213-223 adds to a row of the same instance + date
      var ex = trx.find('m_inoutlinema', { m_inoutline_id: sl.m_inoutline_id }).filter(function (m) { return String(m.m_attributesetinstance_id || 0) === String(asi || 0) && String(m.datematerialpolicy).slice(0, 10) === dmp.slice(0, 10); })[0];
      if (ex) trx.update('m_inoutlinema', ex, { movementqty: N(D(ex.movementqty).add(q)) }); else ma(asi, q, dmp);
    }
    if (mt === 'V+' || mt === 'C+') {                                                         // MInOut.java:2386-2430 incoming: first fill the NEGATIVE rows (autoBalanceNegative :2477-2500), the rest at the movement date
      var left0 = qty;
      ASI().negatives(trx, { warehouseId: io.m_warehouse_id, productId: sl.m_product_id, asiId: 0, fifo: ASI().mmFifo(trx, p), locatorId: sl.m_locator_id }).forEach(function (ng) {
        if (left0.signum() > 0 && D(ng.qtyonhand).signum() < 0) { var take = left0.compareTo(D(ng.qtyonhand).negate()) > 0 ? D(ng.qtyonhand).negate() : left0; ma(ng.m_attributesetinstance_id, take, ng.datematerialpolicy); left0 = left0.subtract(take); }
      });
      var rmaLine = mt === 'C+' && nz(sl.m_rmaline_id) && left0.signum() > 0 ? trx.get('m_rmaline', sl.m_rmaline_id) : null;   // :2398-2420 a customer return goes back on the ORIGINAL shipment line's instances and dates
      (rmaLine && nz(rmaLine.m_inoutline_id) && !/norows/.test(RMA_BREAK) ? nonReturned(trx, rmaLine.m_inoutline_id) : []).forEach(function (s) {
        if (left0.signum() === 0) return;
        var take = D(s.movementqty).compareTo(left0) > 0 ? left0 : D(s.movementqty);
        addOrCreate(s.m_attributesetinstance_id, take, String(s.datematerialpolicy).slice(0, 10) + ' 00:00:00'); left0 = left0.subtract(take);
      });
      if (left0.signum() > 0) addOrCreate(0, left0, day);
      return;
    }
    // outgoing (C- / V-): MInOut.checkMaterialPolicy :2438-2470 - the shared getWarehouse query (model_asi.js storages): the line's locator, instances whose guarantee date is not after the movement date,
    //   locator priority, FiFo/LiFo by DateMaterialPolicy (or by GuaranteeDate when the product says so), then instance id
    var st = ASI().storages(trx, { warehouseId: io.m_warehouse_id, productId: sl.m_product_id, asiId: sl.m_attributesetinstance_id, minGuaranteeDate: io.movementdate, fifo: ASI().mmFifo(trx, p), positiveOnly: true, locatorId: sl.m_locator_id });
    var left = qty;
    for (var i = 0; i < st.length && left.signum() !== 0; i++) {
      if (D(st[i].qtyonhand).compareTo(left) >= 0) { ma(st[i].m_attributesetinstance_id, left, st[i].datematerialpolicy); left = Z; }
      else { ma(st[i].m_attributesetinstance_id, D(st[i].qtyonhand), st[i].datematerialpolicy); left = left.subtract(D(st[i].qtyonhand)); }
    }
    if (left.signum() !== 0) addOrCreate(sl.m_attributesetinstance_id, left, day);              // over-delivery
  }
  // MInOutLineMA.getNonReturned :245-277 = the view M_InOutLineMA_Returned: the shipment line's allocations whose returned qty (every return line of its RMA lines, same instance) is not exactly the shipped qty
  function nonReturned(trx, shipLineId) {
    var back = {}; trx.find('m_rmaline', { m_inoutline_id: shipLineId }).forEach(function (rl) { trx.find('m_inoutline', { m_rmaline_id: rl.m_rmaline_id }).forEach(function (cl) {
      trx.find('m_inoutlinema', { m_inoutline_id: cl.m_inoutline_id }).forEach(function (c) { var k = String(c.m_attributesetinstance_id || 0); back[k] = (back[k] || Z).add(D(c.movementqty)); }); }); });
    return trx.find('m_inoutlinema', { m_inoutline_id: shipLineId }).filter(function (s) { var b = back[String(s.m_attributesetinstance_id || 0)]; return !b || b.compareTo(D(s.movementqty)) !== 0; });
  }

  // setInitialDefaults of the generated documents (MInOut.java:585-600)
  ML.registerModel('m_inout', { initialDefaults: { issotrx: 'N', deliveryrule: 'A', deliveryviarule: 'P', freightcostrule: 'I', docstatus: 'DR', docaction: 'CO', priorityrule: '5', nopackages: 0, isintransit: 'N', isprinted: 'N', sendemail: 'N', isindispute: 'N' },
    // MInOut.beforeSave :1304-1368: the movement type from the document type, Order or RMA but not both, a SALES return's document type = the RMA type's shipment type, the sales rep from the order or the RMA's shipment
    //   (warehouse / delivery rule = the validators ad_modelval.js installMInOutSaveHooks; ShipperAccount :1340-1353 not ported, named)
    beforeSave: function (trx, io, isNew, old) {
      if (isNew || String(io.c_doctype_id) !== String(old.c_doctype_id)) { var mt = nz(io.c_doctype_id) ? ctorMod().getMovementType(trx, io.c_doctype_id) : null; if (mt) io.movementtype = mt; }
      if (nz(io.c_order_id) && nz(io.m_rma_id)) return 'OrderOrRMA';
      var rma = nz(io.m_rma_id) ? trx.get('m_rma', io.m_rma_id) : null;
      if (rma && Y(io.issotrx)) { var rdt = T.dt(trx, rma.c_doctype_id); io.c_doctype_id = rdt ? rdt.c_doctypeshipment_id : null; }
      if (!nz(io.salesrep_id)) { var from = nz(io.c_order_id) ? trx.get('c_order', io.c_order_id) : rma && nz(rma.inout_id) ? trx.get('m_inout', rma.inout_id) : null; if (from && nz(from.salesrep_id)) io.salesrep_id = from.salesrep_id; }
      return null;
    } });
  // MInOutLine.beforeSave :561-720 (bim-compiler prompts/ERP_FRIENDLY_OPS_LENS.md §43 P2 - Witness: W-CREATEFROM-INOUT). Ported: parent-processed refusal, item locator default (:597-620), Line No (:623-628),
  //   default UOM (:630-637), rounding (:638-642), order-line product match (:707-719), locator vs document warehouse (:665-672), SO needs an order line (:655-662). NOT ported (named): pending
  //   confirmations (:569-595), locator-type shipping check, auto-generate lot ASI, ChargeOrProductMandatory.
  ML.registerModel('m_inoutline', { beforeSave: function (trx, l, isNew) {
    var io = trx.get('m_inout', l.m_inout_id); if (!io) return null;
    if (isNew && Y(io.processed)) return 'ParentComplete';
    var prod = nz(l.m_product_id) ? T.product(trx, l.m_product_id) : null;
    if (prod && T.isItem(prod) && !nz(l.m_locator_id) && !nz(l.c_charge_id)) {
      var wh = io.m_warehouse_id, pl = nz(prod.m_locator_id) ? trx.get('m_locator', prod.m_locator_id) : null;
      if (pl && String(pl.m_warehouse_id) === String(wh)) l.m_locator_id = prod.m_locator_id;
      else { var dl = trx.q("SELECT * FROM m_locator WHERE m_warehouse_id=? AND isactive='Y' ORDER BY isdefault DESC, x, y, z", [wh])[0]; if (dl) l.m_locator_id = dl.m_locator_id; }
      if (!nz(l.m_locator_id)) return 'FillMandatory M_Locator_ID';
    }
    if (!Number(l.line)) { var mx = 0; trx.find('m_inoutline', { m_inout_id: l.m_inout_id }).forEach(function (x) { mx = Math.max(mx, Number(x.line) || 0); }); l.line = mx + 10; /* DB.getSQLValueEx in the same Trx: sees lines saved earlier in this run */ }
    if (!nz(l.c_uom_id)) { var u = trx.q("SELECT c_uom_id FROM c_uom WHERE isactive='Y' AND isdefault='Y' AND ad_client_id IN (0,?) ORDER BY ad_client_id DESC, c_uom_id", [nz(io.ad_client_id) ? io.ad_client_id : trx.env.client])[0];   /* MUOM.getDefault_UOM_ID :90-97 AD_Client_ID IN (0,?) ORDER BY IsDefault DESC, AD_Client_ID DESC (§DEFSCOPE: the session client's default, was any client's) */ if (u) l.c_uom_id = u.c_uom_id; }
    if (!nz(l.c_orderline_id) && !nz(l.m_rmaline_id) && Y(io.issotrx)) return 'FillMandatory C_OrderLine_ID';
    if (nz(l.m_locator_id)) { var loc = trx.get('m_locator', l.m_locator_id); if (loc && String(loc.m_warehouse_id) !== String(io.m_warehouse_id)) return 'WarehouseLocatorConflict'; }
    if (nz(l.c_orderline_id)) { var ol = trx.get('c_orderline', l.c_orderline_id); if (ol && Number(ol.m_product_id || 0) !== Number(l.m_product_id || 0)) return 'MInOutLineAndOrderLineProductDifferent'; }
    // :685-696 Auto generate ASI Lot: a receipt (not a reversal, not a vendor return) of a product whose Attribute Set says IsAutoGenerateLot gets a new lot from the set's Lot Control
    if (prod && nz(prod.m_attributeset_id) && !nz(l.reversalline_id) && !Y(io.issotrx) && io.movementtype !== 'V-' && !nz(l.m_attributesetinstance_id)) {
      var as = trx.get('m_attributeset', prod.m_attributeset_id);
      if (as && Y(as.isautogeneratelot)) { var g = ASI().create(trx, { productId: l.m_product_id, mode: 'generateLot', today: String(io.movementdate || '').slice(0, 10) }); if (!g.ok) return g.error; l.m_attributesetinstance_id = g.asi; }
    }
    return null;
  } });
  ML.registerDocAction('c_order', MOrder);
  ML.registerDocAction('m_inout', MInOut);

  // ══ process-lane M-class statics — MOVED here from processes/support_copy.js / RMACreateOrder.js / InOutCreateConfirm.js / support_docgen.js
  // (one implementation per responsibility, §CP-OPEN 4b). Code is the process lane's verbatim port; nz() below is the numeric Java getXxx_ID() form.
  var PXO = (function (MLo) {
    var NODE = typeof module !== 'undefined' && module.exports, GL = typeof window !== 'undefined' ? window : globalThis;
    function A() { return NODE ? require('./ad_callout.js') : GL.AdCallout; }
    function R() { return A().RUNTIME; }
    function ML() { return MLo; }
    function nz(v) { return v == null || v === '' ? 0 : Number(v); }
    function Y(v) { return v === 'Y' || v === true; }
    function bd(v) { if (v == null) return null; var a = A(); return v instanceof a.BigDecimal ? v : a.toBD(String(v)); }
    function HU() { return A().RoundingMode.HALF_UP; }
    function ZERO() { return A().Env.ZERO; }
    function say(trx, m) { if (trx && trx.say) trx.say(m); }
    function fkNull(v) { return nz(v) < 1 ? null : v; }                    // X_*.setXxx_ID(int): `if (id < 1) set_Value(col, null)`
    var S = { copyValues: MLo.copyValues };

  function uomPrecision(trx, uomId) { var u = nz(uomId) ? trx.get('c_uom', uomId) : null; return u ? Number(u.stdprecision) : 0; }   // MUOM.getPrecision
  function dayTS(v) { return v == null ? null : A().Timestamp.of(v); }

  // ══ MOrderLine (MOrderLine.java) ═════════════════════════════════════════════════════════════════════════════
  // setOrder :227-238
  function olSetOrder(line, o) {
    line.set('ad_client_id', o.ad_client_id).set('ad_org_id', o.ad_org_id);
    line.set('c_bpartner_id', o.c_bpartner_id).set('c_bpartner_location_id', o.c_bpartner_location_id).set('m_warehouse_id', o.m_warehouse_id)
      .set('dateordered', o.dateordered).set('datepromised', o.datepromised).set('c_currency_id', o.c_currency_id);
  }
  // setQtyEntered :724-732 — enforce entered-UOM precision
  function olSetQtyEntered(trx, line, q) {
    if (q != null && nz(line.get('c_uom_id')) !== 0) q = bd(q).setScale(uomPrecision(trx, line.get('c_uom_id')), HU());
    line.set('qtyentered', q); return q;
  }
  // setQtyOrdered :738-747 — enforce product UOM precision (MProduct.getUOMPrecision)
  function olSetQtyOrdered(trx, line, q) {
    var p = nz(line.get('m_product_id')) ? trx.get('m_product', line.get('m_product_id')) : null;
    if (q != null && p != null) q = bd(q).setScale(nz(p.c_uom_id) ? uomPrecision(trx, p.c_uom_id) : 0, HU());
    line.set('qtyordered', q); return q;
  }
  // setTax :346-361
  function olSetTax(trx, ctx, line, order) {
    var ii = T.taxGet(ctx, nz(line.get('m_product_id')), nz(line.get('c_charge_id')), dayTS(line.get('dateordered')), dayTS(line.get('dateordered')),
      nz(line.get('ad_org_id')), nz(line.get('m_warehouse_id')), nz(line.get('c_bpartner_location_id')), nz(line.get('c_bpartner_location_id')),
      nz(order.dropship_location_id), Y(order.issotrx), order.deliveryviarule == null ? null : order.deliveryviarule);
    if (ii === 0) { say(trx, '§MODEL-SEVERE MOrderLine.setTax No Tax found'); return false; }
    line.set('c_tax_id', ii); return true;
  }
  // MOrderLine.beforeSave :865-867 - the tax of a line that arrives without one; `l` is the plain row of the save (get/set adapter for olSetTax)
  S.MOrderLine_setTaxIfMissing = function (trx, l, order) {
    if (nz(l.c_tax_id) || !nz(l.m_product_id) && !nz(l.c_charge_id)) return;
    var ctx = (trx.env.ctx && typeof trx.env.ctx.getProperty === 'function') ? trx.env.ctx : A().sessionContext(trx.env);
    var h = { get: function (c) { return l[c]; }, set: function (c, v) { l[c] = v; return h; } };
    olSetTax(trx, ctx, h, order);
  };
  // MOrderLine.getDescriptionStrippingCloseTag :1101-1110 — Pattern "( \\| )?Close \\(.*\\)" split + concat
  function stripCloseTag(d) { return d == null ? d : String(d).replace(/( \| )?Close \(.*\)/g, ''); }


  // MOrderLine.beforeSave :790-850 (the product-pricing part that decides whether the save is refused). A refused save is what PO.save returns false
  // for (ProductNotOnPriceListException / UnderLimitPrice are logged by PO.save, not thrown to the caller).
  function olPricingObj(line) {
    return { getM_Product_ID: function () { return nz(line.get('m_product_id')); }, getC_Order_ID: function () { return nz(line.get('c_order_id')); },
      getC_BPartner_ID: function () { return nz(line.get('c_bpartner_id')); }, getQtyOrdered: function () { return bd(line.get('qtyordered')); }, getDateOrdered: function () { return dayTS(line.get('dateordered')); } };
  }
  function bdz(v) { return v == null ? ZERO() : bd(v); }                    // X_C_OrderLine BigDecimal getters: a NULL column reads as Env.ZERO
  // §D12.3 P1 (bim-compiler prompts/SQL_DOCTOR.md): ProductNotOnPriceListException.buildMessage (:44-79) and what PO.save does with it (PO.java save catch: log.log(WARNING,
  //   "beforeSave - " + toString(), e) + log.saveError("Error", e, false), the info = AdempiereException.getLocalizedMessage = Msg.parseTranslation, :62-66). Date = DisplayType Date
  //   in en_US (MM/dd/yyyy, Language.java:520). The twin logger is clog.js; the window's save path reads CLogger.retrieveError() back (GridTable.dataSavePO :1611-1625).
  function pnoplLog(trx, line, mpp, plId) {
    try {
      var CLg = NODE ? require('./clog.js') : GL.CLog; if (!CLg) return;
      var sb = [], ln = nz(line.get('line')), pid = nz(line.get('m_product_id'));
      if (ln > 0) sb.push('@Line@:' + ln);
      if (ML().idSet(pid)) { var p = trx.get('m_product', pid); sb.push('@M_Product_ID@: ' + (p ? p.value + ' - ' + p.name : '?')); }
      if (ML().idSet(plId)) { var pl = trx.get('m_pricelist', plId); sb.push('@M_PriceList_ID@: ' + (pl ? pl.name : '?')); }
      var pd = mpp && mpp.getPriceDate ? mpp.getPriceDate() : null;
      if (pd != null) { var d = new Date(typeof pd.getTime === 'function' ? pd.getTime() : pd), z = function (n) { return (n < 10 ? '0' : '') + n; };
        sb.push('@Date@: ' + z(d.getMonth() + 1) + '/' + z(d.getDate()) + '/' + d.getFullYear()); }
      var info = A().Msg.parseTranslation(null, '@ProductNotOnPriceList@ -> ' + sb.join(', ')), lg = CLg.CLogger.getCLogger('org.compiere.model.MOrderLine'), ex = new Error(info);
      lg.logp(CLg.Level.WARNING, null, 'save', 'beforeSave - MOrderLine[' + (line.id ? line.id() || 0 : 0) + ', Line=' + ln + ', Ordered=' + line.get('qtyordered') + ']', ex);   // MOrderLine.toString :614 (first fields)
      lg.saveErrorp('save', 'Error', info, false);
    } catch (e) { say(trx, '§MODEL-LOG skipped: ' + (e && e.message)); }
  }
  function olBeforeSavePricing(trx, ctx, line, order) {
    var Mm = R().M, plId = nz(order.m_pricelist_id), Env = A().Env;
    if (nz(line.get('c_charge_id')) !== 0 && nz(line.get('m_product_id')) !== 0) line.set('m_product_id', null);       // :816-817
    if (nz(line.get('m_product_id')) === 0) { line.set('m_attributesetinstance_id', 0); return null; }                  // :819-820
    if (Y(line.get('processed'))) return null;                                                                          // :821 else if (!isProcessed())
    var mpp = null;
    function getProductPricing() { mpp = new Mm.MProductPricing(); mpp.setOrderLine(olPricingObj(line), trx); mpp.setM_PriceList_ID(plId); mpp.calculatePrice(); return mpp; }   // :326-334
    if (bdz(line.get('priceactual')).compareTo(Env.ZERO) === 0 && bdz(line.get('pricelist')).compareTo(Env.ZERO) === 0) {  // :824-826 setPrice() :290-322
      if (plId === 0) throw new Error('PriceList unknown!');
      getProductPricing();
      line.set('priceactual', mpp.getPriceStd()).set('pricelist', mpp.getPriceList()).set('pricelimit', mpp.getPriceLimit());
      var qe = bdz(line.get('qtyentered')), qo = bdz(line.get('qtyordered'));
      if (qe.compareTo(qo) === 0) line.set('priceentered', line.get('priceactual'));
      else line.set('priceentered', bdz(line.get('priceactual')).multiply(qo.divide(qe, 12, HU())));
      line.set('discount', mpp.getDiscount());
      if (nz(line.get('c_uom_id')) === 0) line.set('c_uom_id', mpp.getC_UOM_ID());
    }
    if (mpp == null) getProductPricing();                                                                               // :827-828
    var pl = trx.get('m_pricelist', order.m_pricelist_id), enforce = Y(order.issotrx) && pl && Y(pl.enforcepricelimit);   // :831-833
    if (enforce) { var role = trx.get('ad_role', Env.getAD_Role_ID(ctx)); if (role && Y(role.overwritepricelimit)) enforce = false; }   // :834-835
    if (enforce && bdz(line.get('pricelimit')).compareTo(Env.ZERO) !== 0 && bdz(line.get('priceactual')).compareTo(bdz(line.get('pricelimit'))) < 0) {   // :836-840
      say(trx, '§MODEL-SEVERE MOrderLine.save UnderLimitPrice PriceEntered=' + line.get('priceentered') + ', PriceLimit=' + line.get('pricelimit')); return 'UnderLimitPrice';
    }
    var dtId = nz(order.c_doctype_id) === 0 ? nz(order.c_doctypetarget_id) : nz(order.c_doctype_id);                   // :843 getParent().getDocTypeID()
    var dt = trx.get('c_doctype', dtId);
    if (!(dt && Y(dt.isnopricelistcheck)) && !mpp.isCalculated()) {                                                     // :846-849
      say(trx, '§MODEL-SEVERE MOrderLine.save ProductNotOnPriceListException Line No:' + line.get('line') + ', Product: ' + nz(line.get('m_product_id')) + ', Price List: ' + plId);
      pnoplLog(trx, line, mpp, plId);   // §D12.3 P1: what legacy logs and saves for this refusal (the status line reads it back)
      return 'ProductNotOnPriceList';
    }
    return null;
  }

  // the registered C_OrderLine beforeSave (above) runs the same pricing part on a plain row: a PO-shaped view over the row, the callout runtime bound to THIS
  // trx for the call (read-your-writes, like ad_process.runJava) and restored afterwards, the session role for MRole.getDefault().isOverwritePriceLimit.
  S.MOrderLine_beforeSavePricing = function (trx, row, order) {
    var a = A();
    if (!R().M.MProductPricing && NODE) ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach(function (m) { require('./callouts/' + m + '.js'); });   // idempiere.html's script order
    if (!R().M.MProductPricing) { say(trx, '§MODEL-UNPORTED-DEP MOrderLine.beforeSave pricing needs callouts/pricing.js, not loaded on this host — line saved unpriced'); return null; }
    var line = { get: function (c) { return row[c.toLowerCase()]; },
                 set: function (c, v) { row[c.toLowerCase()] = v instanceof a.BigDecimal ? MLo.N(v) : v; return line; } };
    // bind() rewrites RUNTIME.DB, .PO and Env.now (and .now/.log when given opts): every one of them is put back, whatever happens in between (§REVIEW2 R5).
    var RT = R(), sDB = RT.DB, sPO = RT.PO, sNow = RT.now, sEnvNow = a.Env.now, env = trx.env || {};
    a.bind(function (sql, params) { return trx.q(sql, params); });
    try {
      var ctx = new a.Ctx();                                                            // only #AD_Role_ID is read here (MRole.getDefault, :834)
      a.Env.setContext(ctx, a.Env.AD_CLIENT_ID, env.client); a.Env.setContext(ctx, a.Env.AD_ORG_ID, env.org);
      a.Env.setContext(ctx, a.Env.AD_ROLE_ID, env.role != null ? env.role : ((GL.APP && GL.APP.roleId) || 0));
      return olBeforeSavePricing(trx, ctx, line, order);
    } catch (e) {
      // PO.save wraps beforeSave in try/catch (PO.java:2486-2512): an exception there (setPrice() → IllegalStateException "PriceList unknown!", MOrderLine.java:293-296; a pricing SQL error)
      // is logged and save() returns FALSE. The model layer's contract for a refused save is the returned error string — never an exception out of the hook.
      var msg = (e && e.message) || String(e);
      say(trx, '§MODEL-SEVERE MOrderLine.beforeSave ' + msg);
      return msg;
    } finally { RT.DB = sDB; RT.PO = sPO; RT.now = sNow; a.Env.now = sEnvNow; }
  };

  // ══ MOrder.copyLinesFrom(otherOrder, counter, copyASI) (MOrder.java:795-851) ═════════════════════════════════
  S.MOrder_copyLinesFrom = function (trx, ctx, to, other, counter, copyASI) {
    if (Y(to.processed) || Y(to.posted) || other == null) return 0;                              // :797
    var m = ML(), fromLines = trx.find('c_orderline', { c_order_id: other.c_order_id }, ['line']);   // getLines(false,null) ORDER BY Line :925-943
    var count = 0, UC = R().M.MUOMConversion;
    for (var i = 0; i < fromLines.length; i++) {
      var fl = fromLines[i], line = ML().newRecord(trx, 'c_orderline', {});
      // new MOrderLine(this) :185-193 = setInitialDefaults :158-176 + setC_Order_ID + setOrder
      line.set('freightamt', 0).set('linenetamt', 0).set('priceentered', 0).set('priceactual', 0).set('pricelimit', 0).set('pricelist', 0)
        .set('m_attributesetinstance_id', 0).set('qtyentered', 0).set('qtyordered', 0).set('qtydelivered', 0).set('qtyinvoiced', 0).set('qtyreserved', 0)
        .set('isdescription', 'N').set('processed', 'N').set('line', 0);
      line.set('c_order_id', to.c_order_id); olSetOrder(line, to);
      S.copyValues(trx, 'c_orderline', fl, line, to.ad_client_id, to.ad_org_id);                  // :804
      line.set('c_order_id', to.c_order_id);                                                      // :805
      line.set('qtydelivered', 0).set('qtyinvoiced', 0).set('qtyreserved', 0).set('qtylostsales', 0);   // :807-810
      var qe = olSetQtyEntered(trx, line, fl.qtyentered);                                         // :811
      var ordered = UC.convertProductFrom(ctx, nz(line.get('m_product_id')), nz(line.get('c_uom_id')), qe == null ? null : qe);   // :812
      olSetQtyOrdered(trx, line, ordered);                                                        // :813
      line.set('datedelivered', null).set('dateinvoiced', null);                                  // :814-815
      olSetOrder(line, to);                                                                       // :816 setOrder(this)
      if (!counter && other.docstatus === 'CL') line.set('description', stripCloseTag(line.get('description')));   // :818-819
      if (!copyASI) { line.set('m_attributesetinstance_id', 0).set('s_resourceassignment_id', null); }          // :822-826
      line.set('ref_orderline_id', counter ? fkNull(fl.c_orderline_id) : null);                   // :827-830
      line.set('link_orderline_id', null);                                                        // :833
      if (String(nz(to.c_bpartner_id)) !== String(nz(other.c_bpartner_id))) olSetTax(trx, ctx, line, to);       // :835-836
      line.set('processed', 'N');                                                                 // :839
      var ok = line.save(); if (ok) count++;                                                      // :840-841 (PO.save → the registered MOrderLine.beforeSave prices the line, :790-850)
      if (counter) {                                                                              // :843-847 cross link
        var fresh = trx.get('c_orderline', fl.c_orderline_id);
        var r2 = ML().save(trx, 'c_orderline', fresh, { ref_orderline_id: line.id() }); if (!r2.ok) throw new Error('SaveError c_orderline: ' + r2.error);
      }
    }
    if (fromLines.length !== count) say(trx, '§MODEL-SEVERE MOrder.copyLinesFrom Line difference - From=' + fromLines.length + ' <> Saved=' + count);   // :849
    return count;
  };

  // ── PO helpers the doc-from-doc processes share (was support_docgen.js)
  // rows of `table` where col=id ordered like the Java getLines(false) (ORDER BY Line, no IsActive filter)
  S.lines = function (trx, table, col, id) { return trx.find(table, (function (o) { o[col] = id; return o; })({}), ['line']); };
  // PO.saveEx → AdempiereException with the PO's error (PO.java saveEx: throws AdempiereException(CLogger error))
  S.saveEx = function (po) { if (!po.save()) throw new Error(po.error || 'SaveError'); return po; };

  // ══ MOrder ctor + beforeSave (new record) — was inline in RMACreateOrder.js ═══════════════════════════════════
  // new MOrder(ctx, 0, trx) :441-480
  S.MOrder_new = function (trx) {
    var o = MLo.newRecord(trx, 'c_order', {}), now = trx.env.date;
    o.set('docstatus', 'DR').set('docaction', 'PR').set('deliveryrule', 'A').set('freightcostrule', 'I').set('invoicerule', 'I').set('paymentrule', 'P')
      .set('priorityrule', '5').set('deliveryviarule', 'P').set('isdiscountprinted', 'N').set('isselected', 'N').set('istaxincluded', 'N').set('issotrx', 'Y')
      .set('isdropship', 'N').set('sendemail', 'N').set('isapproved', 'N').set('isprinted', 'N').set('iscreditapproved', 'N').set('isdelivered', 'N')
      .set('isinvoiced', 'N').set('istransferred', 'N').set('isselfservice', 'N').set('processed', 'N').set('processing', 'N').set('posted', 'N')
      .set('dateacct', now).set('datepromised', now).set('dateordered', now).set('freightamt', 0).set('chargeamt', 0).set('totallines', 0).set('grandtotal', 0);
    return o;
  };
  function sqlInt(trx, sql, args) { var r = trx.q(sql, args || [])[0]; if (!r) return -1; var v = r[Object.keys(r)[0]]; return v == null ? 0 : Number(v); }   // DB.getSQLValueEx (no row → -1, NULL → 0)
  S.sqlInt = sqlInt;
  // MOrder.beforeSave (new record) :1183-1300 — the parts that change a record built like RMACreateOrder builds it
  S.MOrder_beforeSaveNew = function (trx, o, ctx) {
    var Env = A().Env;
    if (!nz(o.get('ad_org_id'))) { var co = Env.getAD_Org_ID(ctx); if (co !== 0) o.set('ad_org_id', co); }   // :1186-1194
    if (!nz(o.get('c_doctype_id'))) o.set('c_doctype_id', 0);                                                  // :1202-1203
    if (!nz(o.get('m_warehouse_id'))) { var ii = Env.getContextAsInt(ctx, '#M_Warehouse_ID'); if (ii !== 0) o.set('m_warehouse_id', ii); else throw new Error('@FillMandatory@ @M_Warehouse_ID@'); }   // :1206-1215
    var bpFromLoc = 'SELECT C_BPartner_ID FROM C_BPartner_Location WHERE C_BPartner_Location_ID=?', bpFromUser = 'SELECT C_BPartner_ID FROM AD_User WHERE AD_User_ID=?';   // :1237-1238
    if (Number(o.get('c_bpartner_location_id')) > 0 && sqlInt(trx, bpFromLoc, [o.get('c_bpartner_location_id')]) !== Number(o.get('c_bpartner_id'))) o.set('c_bpartner_location_id', null);   // :1240-1245
    if (Number(o.get('ad_user_id') || 0) >= 0 && sqlInt(trx, bpFromUser, [o.get('ad_user_id') || 0]) !== Number(o.get('c_bpartner_id'))) o.set('ad_user_id', null);                           // :1246-1251
    if (Number(o.get('bill_location_id')) > 0 && sqlInt(trx, bpFromLoc, [o.get('bill_location_id')]) !== Number(o.get('bill_bpartner_id'))) o.set('bill_location_id', null);               // :1254-1260
    if (Number(o.get('bill_user_id') || 0) >= 0 && sqlInt(trx, bpFromUser, [o.get('bill_user_id') || 0]) !== Number(o.get('bill_bpartner_id'))) o.set('bill_user_id', null);                // :1261-1266
    if (!nz(o.get('c_bpartner_location_id'))) { var bpL = trx.get('c_bpartner', o.get('c_bpartner_id')); if (bpL) S.MOrder_setBPartner(trx, o, bpL); }   // :1268-1269 setBPartner(new MBPartner(...)): a blanked / absent ship-to is refilled from the partner (§G6-a, found by W-LIBERO-COREHOOKS CH3)
    if (!nz(o.get('bill_bpartner_id'))) { o.set('bill_bpartner_id', o.get('c_bpartner_id')); o.set('bill_location_id', o.get('c_bpartner_location_id')); }   // :1272-1276
    if (!nz(o.get('bill_location_id'))) o.set('bill_location_id', o.get('c_bpartner_location_id'));           // :1279-1280
    if (!nz(o.get('c_currency_id'))) {                                                                          // :1295-1305
      var cc = sqlInt(trx, 'SELECT C_Currency_ID FROM M_PriceList WHERE M_PriceList_ID=?', [o.get('m_pricelist_id')]);
      o.set('c_currency_id', cc !== 0 && cc !== -1 ? cc : Env.getContextAsInt(ctx, '$C_Currency_ID'));
    }
    if (!nz(o.get('salesrep_id'))) { var sr = Env.getContextAsInt(ctx, '#SalesRep_ID'); if (sr !== 0) o.set('salesrep_id', sr); }                      // :1302-1308 Default Sales Rep
    if (!nz(o.get('c_doctypetarget_id'))) {                                                                       // :1310-1312 setC_DocTypeTarget_ID(DocSubTypeSO_Standard)
      var sd = sqlInt(trx, "SELECT C_DocType_ID FROM C_DocType WHERE AD_Client_ID=? AND AD_Org_ID IN (0," + nz(o.get('ad_org_id')) + ") AND DocSubTypeSO='SO' AND IsSOTrx='Y' AND IsActive='Y' ORDER BY AD_Org_ID DESC, IsDefault DESC", [trx.env.client]);
      if (sd > 0) { o.set('c_doctypetarget_id', sd); o.set('issotrx', 'Y'); }
    }
    if (!nz(o.get('c_paymentterm_id'))) {                                                                         // :1314-1328 Default Payment Term: context, else the client's default
      var pt = Env.getContextAsInt(ctx, '#C_PaymentTerm_ID');
      if (pt === 0) pt = sqlInt(trx, "SELECT C_PaymentTerm_ID FROM C_PaymentTerm WHERE AD_Client_ID=? AND IsDefault='Y' AND IsActive='Y'", [trx.env.client]);
      if (pt > 0) o.set('c_paymentterm_id', pt);
    }
  };
  // new MOrder(MProject project, boolean IsSOTrx, String DocSubTypeSO) :487-522 (+ MProject.getM_PriceList_ID MProject.java:168-178: the price list of the project's version).
  //   SO: setC_DocTypeTarget_ID(DocSubTypeSO) :662-682 (default 'WI' On Credit). The PO branch (setC_DocTypeTarget_ID() :688-) is MOrder_setDocTypeTargetDefault.
  S.MOrder_fromProject = function (trx, project, isSOTrx, docSubTypeSO) {
    var o = S.MOrder_new(trx);
    o.set('ad_client_id', project.ad_client_id).set('ad_org_id', project.ad_org_id).setID('c_campaign_id', project.c_campaign_id).setID('salesrep_id', project.salesrep_id)   // the generated setXxx_ID(int): 0 -> null, a mandatory column remembers FillMandatory (MOrder.java:487-522)
      .setID('c_project_id', project.c_project_id).set('description', project.name);
    if (project.datecontract != null) o.set('dateordered', project.datecontract);
    if (project.datefinish != null) o.set('datepromised', project.datefinish);
    o.setID('c_bpartner_id', project.c_bpartner_id).setID('bill_bpartner_id', project.c_bpartner_id).setID('c_bpartner_location_id', project.c_bpartner_location_id).setID('bill_location_id', project.c_bpartner_location_id)
      .setID('ad_user_id', project.ad_user_id).setID('bill_user_id', project.ad_user_id)   // MOrder.setC_BPartner_ID / setC_BPartner_Location_ID / setAD_User_ID set the Bill side too (:570-594)
      .setID('m_warehouse_id', project.m_warehouse_id).setID('c_paymentterm_id', project.c_paymentterm_id);
    var pl = nz(project.m_pricelist_version_id) ? sqlInt(trx, 'SELECT M_PriceList_ID FROM M_PriceList_Version WHERE M_PriceList_Version_ID=?', [project.m_pricelist_version_id]) : 0;
    o.setID('m_pricelist_id', pl > 0 ? pl : 0);
    o.set('issotrx', isSOTrx ? 'Y' : 'N');
    if (isSOTrx) {
      var sub = docSubTypeSO || 'WI';
      var d = sqlInt(trx, 'SELECT C_DocType_ID FROM C_DocType WHERE AD_Client_ID=? AND AD_Org_ID IN (0,' + nz(project.ad_org_id) + ') AND DocSubTypeSO=? AND IsSOTrx=? AND IsActive=\'Y\' ORDER BY AD_Org_ID DESC, IsDefault DESC', [project.ad_client_id, sub, 'Y']);
      if (d > 0) { o.set('c_doctypetarget_id', d); o.set('issotrx', 'Y'); } else say(trx, '§MODEL-SEVERE MOrder.setC_DocTypeTarget_ID Not found for AD_Client_ID=' + project.ad_client_id + ', SubType=' + sub);
    } else S.MOrder_setDocTypeTargetDefault(trx, o);
    return o;
  };
  // MOrder.setBPartner(MBPartner) :712-786 - defaults from the partner (SO or PO side by the order's CURRENT IsSOTrx), ship-to / bill-to locations, the single contact
  S.MOrder_setBPartner = function (trx, o, bp) {
    if (!bp) return;
    var so = T.Y(o.get('issotrx')), ii;
    o.set('c_bpartner_id', bp.c_bpartner_id).set('bill_bpartner_id', bp.c_bpartner_id);                   // setC_BPartner_ID (Ship+Bill) :571-575
    ii = nz(so ? bp.c_paymentterm_id : bp.po_paymentterm_id); if (ii !== 0) o.set('c_paymentterm_id', ii);
    ii = nz(so ? bp.m_pricelist_id : bp.po_pricelist_id); if (ii !== 0) o.set('m_pricelist_id', ii);
    if (bp.deliveryrule != null) o.set('deliveryrule', bp.deliveryrule); if (bp.deliveryviarule != null) o.set('deliveryviarule', bp.deliveryviarule);
    if (bp.invoicerule != null) o.set('invoicerule', bp.invoicerule);
    var pr = so ? bp.paymentrule : (bp.paymentrulepo != null && bp.paymentrulepo !== '' ? bp.paymentrulepo : bp.paymentrule); if (pr != null) o.set('paymentrule', pr);
    ii = nz(bp.salesrep_id); if (ii !== 0) o.set('salesrep_id', ii);
    var locs = trx.find('c_bpartner_location', { c_bpartner_id: bp.c_bpartner_id }).filter(function (l) { return l.isactive !== 'N'; }).sort(function (a, b) { return Number(a.c_bpartner_location_id) - Number(b.c_bpartner_location_id); });
    locs.forEach(function (l) { if (T.Y(l.isshipto)) o.set('c_bpartner_location_id', l.c_bpartner_location_id); if (T.Y(l.isbillto)) o.set('bill_location_id', l.c_bpartner_location_id); });
    if (!nz(o.get('c_bpartner_location_id')) && locs.length) o.set('c_bpartner_location_id', locs[0].c_bpartner_location_id);
    if (!nz(o.get('bill_location_id')) && locs.length) o.set('bill_location_id', locs[0].c_bpartner_location_id);
    if (!nz(o.get('c_bpartner_location_id'))) throw new Error('BPartnerNoShipToAddressException: ' + bp.name);
    if (!nz(o.get('bill_location_id'))) throw new Error('BPartnerNoBillToAddressException: ' + bp.name);
    var cs = trx.find('ad_user', { c_bpartner_id: bp.c_bpartner_id }).filter(function (u) { return u.isactive !== 'N'; }); if (cs.length === 1) o.set('ad_user_id', cs[0].ad_user_id).set('bill_user_id', cs[0].ad_user_id);   // setAD_User_ID (Ship+Bill) :591-595
  };
  // MOrder.setC_DocTypeTarget_ID() :685-705 - SO: Standard Order (subtype SO); PO: the client's POO, org-specific first, default first
  S.MOrder_setDocTypeTargetDefault = function (trx, o) {
    var org = nz(o.get('ad_org_id')), so = T.Y(o.get('issotrx'));
    var rows = trx.q("SELECT c_doctype_id AS d, ad_org_id AS org, isdefault AS def FROM c_doctype WHERE ad_client_id=? AND ad_org_id IN (0," + org + ")" + (so ? " AND docsubtypeso='SO' AND issotrx='Y' AND isactive='Y'" : " AND docbasetype='POO'") + " ORDER BY ad_org_id DESC, isdefault DESC", [trx.env.client]);
    if (rows.length) o.set('c_doctypetarget_id', rows[0].d);
  };
  // new MOrderLine(order) :185-192 ∘ setInitialDefaults :159-179 ∘ setOrder :227-239
  S.MOrderLine_new = function (trx, order) {
    var l = MLo.newRecord(trx, 'c_orderline', {}), o = trx.get('c_order', order.id());
    l.set('freightamt', 0).set('linenetamt', 0).set('priceentered', 0).set('priceactual', 0).set('pricelimit', 0).set('pricelist', 0).set('m_attributesetinstance_id', 0)
      .set('qtyentered', 0).set('qtyordered', 0).set('qtydelivered', 0).set('qtyinvoiced', 0).set('qtyreserved', 0).set('isdescription', 'N').set('processed', 'N').set('line', 0);
    l.set('c_order_id', o.c_order_id);
    olSetOrder(l, o);
    l.p.priceList = o.m_pricelist_id; l.p.isSOTrx = o.issotrx;                                 // setHeaderInfo :245-251
    return l;
  };
  // MOrderLine.setPrice() :290-325 (+ getProductPricing :332-340; AbstractProductPricing.setOrderLine :98-117 inlined — the order is a pending row)
  S.MOrderLine_setPrice = function (trx, l) {
    var a = A(), D = T.D, M = R().M;
    if (!T.nz(l.get('m_product_id'))) return;
    if (!l.p.priceList) throw new Error('PriceList unknown!');
    var pp = M.Core.getProductPricing();
    pp.m_M_Product_ID = Number(l.get('m_product_id')); pp.m_isSOTrx = T.Y(l.p.isSOTrx);
    pp.m_C_BPartner_ID = Number(l.get('c_bpartner_id') || 0);
    var qty = D(l.get('qtyordered')); if (qty.signum() !== 0) pp.m_Qty = qty;
    pp.m_PriceDate = a.Timestamp.of(l.get('dateordered')); pp.trxName = null; pp.checkVendorBreak();
    pp.setM_PriceList_ID(l.p.priceList);
    pp.calculatePrice();
    l.set('priceactual', pp.getPriceStd()).set('pricelist', pp.getPriceList()).set('pricelimit', pp.getPriceLimit());
    if (D(l.get('qtyentered')).compareTo(D(l.get('qtyordered'))) === 0) l.set('priceentered', l.get('priceactual'));
    else l.set('priceentered', D(l.get('priceactual')).multiply(D(l.get('qtyordered')).divide(D(l.get('qtyentered')), 12, a.RoundingMode.HALF_UP)));
    l.set('discount', pp.getDiscount());
    if (!T.nz(l.get('c_uom_id'))) l.set('c_uom_id', pp.getC_UOM_ID());
  };

  // MOrderLine.setM_Product_ID(id, true) :453-460 -> setProduct :432-446: the product and ITS UOM, the ASI cleared (a product-less line keeps no UOM)
  S.MOrderLine_setProduct = function (trx, ol, productId) {
    if (nz(productId)) { var pr = trx.get('m_product', productId); ol.set('m_product_id', productId); if (pr && nz(pr.c_uom_id)) ol.set('c_uom_id', pr.c_uom_id); }
    ol.set('m_attributesetinstance_id', 0);
  };
  // MOrderLine.setTax() :346-361 - the tax of a line the process builds (the registered beforeSave only fills a line that arrives without one)
  S.MOrderLine_setTax = function (trx, l, orderRow) {
    var ctx = (trx.env.ctx && typeof trx.env.ctx.getProperty === 'function') ? trx.env.ctx : A().sessionContext(trx.env);
    return olSetTax(trx, ctx, l, orderRow);
  };
  // The order line ProjectGenOrder.doIt :88-104 / ProjectPhaseGenOrder.doIt :103-143 build from a project line, phase or task (ONE body, the Java has it twice):
  //   new MOrderLine(order); setLine; setDescription; setM_Product_ID(id,true); setQty(qty) (QtyEntered then QtyOrdered, raw); setPrice(); setPrice(fixedPrice) when non-zero;
  //   setDiscount() when asked (a project LINE; :681-691); setTax(); save(). Returns { ok, po }: a refused save is false (the caller counts only the saved ones).
  S.MOrderLine_fromProject = function (trx, order, spec) {
    var a = A(), ol = S.MOrderLine_new(trx, order), o = trx.get('c_order', order.id());
    ol.set('line', spec.line).set('description', spec.description);
    S.MOrderLine_setProduct(trx, ol, spec.productId);
    var q = a.toBD(String(spec.qty == null ? 0 : spec.qty));
    ol.set('qtyentered', q).set('qtyordered', q);                                                                                  // setQty :714-718
    S.MOrderLine_setPrice(trx, ol);                                                                                                // setPrice()
    if (spec.fixedPrice != null && D(spec.fixedPrice).signum() !== 0) ol.set('priceentered', a.toBD(String(spec.fixedPrice))).set('priceactual', a.toBD(String(spec.fixedPrice)));   // setPrice(BigDecimal) :269-273
    if (spec.withDiscount) {                                                                                                       // setDiscount() :681-691
      var list = D(ol.get('pricelist')), prec = T.precisionOf(trx, o.c_currency_id);
      if (list.signum() !== 0) ol.set('discount', list.subtract(D(ol.get('priceactual'))).multiply(D('100')).divide(list, prec, a.RoundingMode.HALF_UP));
    }
    S.MOrderLine_setTax(trx, ol, o);                                                                                               // setTax()
    return { ok: ol.save(), po: ol };
  };
  // MRequisitionLine.setPrice() :234-267 - pp.setRequisitionLine + setM_PriceList_ID -> PriceActual = getPriceStd (a Charge line takes the charge amount first)
  S.MRequisitionLine_setPrice = function (trx, l, priceListId) {
    if (nz(l.get('c_charge_id'))) { var ch = trx.get('c_charge', l.get('c_charge_id')); if (ch) l.set('priceactual', ch.chargeamt); }
    if (!nz(l.get('m_product_id'))) return;
    var pl = nz(priceListId) ? priceListId : nz((trx.get('m_requisition', l.get('m_requisition_id')) || {}).m_pricelist_id);
    if (!pl) throw new Error('PriceList unknown!');
    var pp = R().M.Core.getProductPricing();
    pp.setRequisitionLine({ getM_Product_ID: function () { return nz(l.get('m_product_id')); }, getC_BPartner_ID: function () { return nz(l.get('c_bpartner_id')); }, getQty: function () { return T.D(l.get('qty')); } }, null);
    pp.setM_PriceList_ID(pl);
    l.set('priceactual', pp.getPriceStd());
  };
  // ══ MInOutConfirm.create(ship, confirmType, checkExisting) :64-93 — was inline in InOutCreateConfirm.js ═══════════
  S.MInOutConfirm_create = function (trx, ship, confirmType, checkExisting) {
    var D = T.D, N = T.N;
    if (checkExisting) {
      var confirmations = trx.find('m_inoutconfirm', { m_inout_id: ship.m_inout_id });      // ship.getConfirmations(false)
      for (var i = 0; i < confirmations.length; i++) if (confirmations[i].confirmtype === confirmType) return confirmations[i];   // :72-76
    }
    var confirm = MLo.newRecord(trx, 'm_inoutconfirm', {});                          // new MInOutConfirm(ship, confirmType) :150-156
    confirm.set('docaction', 'CO').set('docstatus', 'DR').set('isapproved', 'N').set('iscancelled', 'N').set('isindispute', 'N').set('processed', 'N');   // setInitialDefaults :125-131
    confirm.set('ad_client_id', ship.ad_client_id).set('ad_org_id', ship.ad_org_id).set('m_inout_id', ship.m_inout_id).set('confirmtype', confirmType);
    S.saveEx(confirm);                                                              // :81
    var shipLines = S.lines(trx, 'm_inoutline', 'm_inout_id', ship.m_inout_id);     // :82
    for (var j = 0; j < shipLines.length; j++) {                                    // :83-89
      var sLine = shipLines[j], cLine = MLo.newRecord(trx, 'm_inoutlineconfirm', {});   // new MInOutLineConfirm(confirm) :89-94
      cLine.set('differenceqty', 0).set('scrappedqty', 0).set('processed', 'N');    // setInitialDefaults :67-71
      cLine.set('ad_client_id', confirm.get('ad_client_id')).set('ad_org_id', confirm.get('ad_org_id')).set('m_inoutconfirm_id', confirm.id());
      cLine.set('m_inoutline_id', sLine.m_inoutline_id).set('targetqty', sLine.movementqty).set('confirmedqty', sLine.movementqty);   // setInOutLine :103-109
      // beforeSave :194-208 — Difference = Target - Confirmed - Scrapped
      cLine.set('differenceqty', N(D(cLine.get('targetqty')).subtract(D(cLine.get('confirmedqty'))).subtract(D(cLine.get('scrappedqty')))));
      S.saveEx(cLine);
    }
    return trx.get('m_inoutconfirm', confirm.id());
  };

    return S;
  })(ML);

  // ══ Pay schedule, ONE implementation for order and invoice (W-POST-CREDITMEMO T-PAYSCHED, W-ORDER-PAYSCHED; bim-compiler prompts/ERP_FRIENDLY_OPS_LENS.md §51/§54):
  //   MOrder/MInvoice.createPaySchedule (MOrder :2054-2077, MInvoice :1911-1934) ∘ MPaymentTerm.applyOrder/apply + apply(Order)Schedule/NoSchedule (:204-358) ∘ MOrderPaySchedule/MInvoicePaySchedule(doc, schedule)
  //   (:149-182 both) ∘ validatePaySchedule (MOrder :1146-1178, MInvoice :1107-1139). The per-row afterSave validate collapses to ONE validate after the rows + remainder: same end state.
  var PS = { c_order: { sched: 'c_orderpayschedule', key: 'c_order_id', date: 'dateordered' }, c_invoice: { sched: 'c_invoicepayschedule', key: 'c_invoice_id', date: 'dateinvoiced' } };
  function psAddDays(d, n) { var t = new Date(String(d).slice(0, 10) + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }   // TimeUtil.addDays
  function psRows(trx, table, id) { var S = PS[table], w = {}; w[S.key] = id; return trx.find(S.sched, w); }
  function validatePaySchedule(trx, table, doc) {
    var S = PS[table], rows = psRows(trx, table, doc[S.key]).filter(function (r) { return r.isactive !== 'N'; });
    if (!rows.length) { if (Y(doc.ispayschedulevalid)) trx.update(table, doc, { ispayschedulevalid: 'N' }); return false; }
    var total = Z; rows.forEach(function (r) { if (r.dueamt != null) total = total.add(D(r.dueamt)); });
    var valid = D(doc.grandtotal).compareTo(total) === 0, v = valid ? 'Y' : 'N';
    if ((doc.ispayschedulevalid || 'N') !== v) trx.update(table, doc, { ispayschedulevalid: v });
    rows.forEach(function (r) { if ((r.isvalid || 'N') !== v) trx.update(S.sched, r, { isvalid: v }); });
    return valid;
  }
  function createPaySchedule(trx, table, doc) {
    if (!nz(doc.c_paymentterm_id)) return false;
    var pt = trx.get('c_paymentterm', doc.c_paymentterm_id); if (!pt) return false;
    var sched = trx.find('c_payschedule', { c_paymentterm_id: pt.c_paymentterm_id }, ['netdays']).filter(function (r) { return r.isactive !== 'N'; });
    if (psRows(trx, table, doc[PS[table].key]).length) return sched.length === 0 ? false : validatePaySchedule(trx, table, doc);
    var isValid = applyPaymentTerm(trx, table, pt, doc, sched);
    return sched.length === 0 ? true : isValid;
  }
  function applyPaymentTerm(trx, table, pt, doc, sched) {
    var S = PS[table], id = doc[S.key];
    if (!(doc.paymentrule === 'P' || doc.paymentrule === 'D') || D(doc.grandtotal).signum() === 0) return false;
    var dropRows = function () { psRows(trx, table, id).forEach(function (r) { trx.del(S.sched, r); }); }, fresh = function () { return trx.get(table, id); };
    if (!Y(pt.isvalid) || !sched.length) {                                                   // apply(Order)NoSchedule
      dropRows(); var f = fresh(), ch = {};
      if (String(f.c_paymentterm_id) !== String(pt.c_paymentterm_id)) ch.c_paymentterm_id = pt.c_paymentterm_id;
      if (Y(f.ispayschedulevalid)) ch.ispayschedulevalid = 'N';
      if (Object.keys(ch).length) trx.update(table, f, ch);
      return false;
    }
    dropRows();                                                                              // apply(Order)Schedule
    var scale = T.precisionOf(trx, doc.c_currency_id), remainder = D(doc.grandtotal), last = null, day = String(doc[S.date]).slice(0, 10);
    sched.forEach(function (ps) {
      var due = D(doc.grandtotal).multiply(D(ps.percentage)).divide(D(100), scale, HU), disc = due.multiply(D(ps.discount || 0)).divide(D(100), scale, HU), f = { c_payschedule_id: ps.c_payschedule_id, ad_client_id: doc.ad_client_id, ad_org_id: doc.ad_org_id,
        dueamt: N(due), discountamt: N(disc), isvalid: 'Y', duedate: psAddDays(day, Number(ps.netdays || 0)) + ' 00:00:00', discountdate: psAddDays(day, Number(ps.discountdays || 0)) + ' 00:00:00', processed: 'N' };
      f[S.key] = id; last = trx.insert(S.sched, ML.newPO(trx, S.sched, f)); remainder = remainder.subtract(due); });
    if (remainder.signum() !== 0 && last) { var lr = psRows(trx, table, id).slice(-1)[0]; trx.update(S.sched, lr, { dueamt: N(D(lr.dueamt).add(remainder)) }); }
    var f2 = fresh(); if (String(f2.c_paymentterm_id) !== String(pt.c_paymentterm_id)) { trx.update(table, f2, { c_paymentterm_id: pt.c_paymentterm_id }); f2 = fresh(); }
    return validatePaySchedule(trx, table, f2);
  }
  // copy C_OrderPaySchedule -> C_InvoicePaySchedule: MOrder.createInvoice :2566-2577 (percent null) / MInvoice.updateFrom :3402-3432 (proportional DueAmt when the totals differ); PO.copyValues + C_Invoice_ID/AD_Org/Processing/IsActive
  function copyOrderPaySchedule(trx, orderId, invoiceId, order) {
    var opss = trx.find('c_orderpayschedule', { c_order_id: orderId }); if (!opss.length) return true;
    var inv = trx.get('c_invoice', invoiceId), percent = null, scale = 0;
    if (order) { var ogt = D(order.grandtotal), igt = D(inv.grandtotal); if (ogt.compareTo(igt) !== 0) percent = igt.divide(ogt, 10, HU); scale = T.precisionOf(trx, order.c_currency_id); }
    opss.forEach(function (ops) {
      var f = {}; ML.copyValues(trx, 'c_invoicepayschedule', ops, { set: function (c, v) { f[c] = v; } }, ops.ad_client_id, ops.ad_org_id);
      if (percent != null) { var p = D(ops.dueamt).multiply(percent); if (p.scale() > scale) p = p.setScale(scale, HU); f.dueamt = N(p); }
      Object.assign(f, { c_invoice_id: invoiceId, ad_org_id: ops.ad_org_id, processing: ops.processing, isactive: ops.isactive });
      trx.insert('c_invoicepayschedule', ML.newPO(trx, 'c_invoicepayschedule', f));
    });
    validatePaySchedule(trx, 'c_invoice', trx.get('c_invoice', invoiceId));                // MInvoicePaySchedule.afterSave -> parent.validatePaySchedule
    return true;
  }
  // ══ MRequisition + MRequisitionLine (ERP_FRIENDLY_OPS_LENS.md §64; Witness: witness_replenish_diff.js R5) - the create path of ReplenishReportProduction.createRequisition. NOT ported here: the DocAction side (prepareIt/completeIt),
  //   MRequisition.createPDF - refused by name where used. Java: org.adempiere.base/src/org/compiere/model/MRequisition.java + MRequisitionLine.java.
  ML.registerModel('m_requisition', {
    initialDefaults: { docaction: 'CO', docstatus: 'DR', priorityrule: '5', totallines: 0, isapproved: 'N', posted: 'N', processed: 'N' }, initialClock: ['datedoc', 'daterequired'],   // setInitialDefaults :85-95
    beforeSave: function (trx, r) {                                                                                  // :198-204 default PriceList: MPriceList.getDefault(ctx,false) else (ctx,true) :111-140
      if (nz(r.m_pricelist_id)) return null;
      var cl = nz(r.ad_client_id) ? r.ad_client_id : trx.env.client;
      for (var so = 0; so < 2; so++) {
        var pl = trx.q("SELECT m_pricelist_id FROM m_pricelist WHERE ad_client_id=? AND isdefault='Y' AND issopricelist=? AND isactive='Y' ORDER BY m_pricelist_id", [cl, so ? 'Y' : 'N'])[0];
        if (pl) { r.m_pricelist_id = pl.m_pricelist_id; break; }
      }
      return null;
    }
  });
  function reqLineUpdateHeader(trx, id) {                                                                            // MRequisitionLine.updateHeader :346-363 (UPDATE M_Requisition SET TotalLines = SUM(LineNetAmt))
    var tot = Z; trx.find('m_requisitionline', { m_requisition_id: id }).forEach(function (l) { tot = tot.add(D(l.linenetamt)); });
    var h = trx.get('m_requisition', id); if (!h) return 'Header update #0';
    trx.update('m_requisition', h, { totallines: N(tot) }); return null;
  }
  ML.registerModel('m_requisitionline', {
    initialDefaults: { line: 0, linenetamt: 0, priceactual: 0, qty: 1 },                                             // setInitialDefaults :156-161
    beforeSave: function (trx, l, isNew) {                                                                           // :279-320
      var h = trx.get('m_requisition', l.m_requisition_id);
      if (isNew && h && Y(h.processed)) return 'ParentComplete';                                                    // :281-284
      if (!Number(l.line)) { var mx = 0; trx.find('m_requisitionline', { m_requisition_id: l.m_requisition_id }).forEach(function (x) { mx = Math.max(mx, Number(x.line) || 0); }); l.line = mx + 10; }   // :286-291
      if (nz(l.m_product_id) && nz(l.c_charge_id)) l.c_charge_id = 0;                                                // :293-294
      if (nz(l.m_attributesetinstance_id) && nz(l.c_charge_id)) l.m_attributesetinstance_id = 0;                      // :296-297
      var p = nz(l.m_product_id) ? T.product(trx, l.m_product_id) : null;
      if (p && !nz(l.c_uom_id)) l.c_uom_id = p.c_uom_id;                                                              // :299-302
      if (D(l.priceactual).signum() === 0) {                                                                         // :304-305 setPrice()
        var holder = { get: function (c) { return l[c]; }, set: function (c, v) { l[c] = v; return holder; } };
        PXO.MRequisitionLine_setPrice(trx, holder, h ? h.m_pricelist_id : 0);   // the id, not T.nz(id): that is a boolean, and setPrice then asked for price list "true" (found 2026-11-25 by W-DOCACTION-4: a requisition line made without a price never priced)
      }
      l.linenetamt = N(D(l.qty).multiply(D(l.priceactual)));                                                          // :306 setLineNetAmt() = Qty x PriceActual (no rounding upstream)
      var dt = h && nz(h.c_doctype_id) ? trx.get('c_doctype', h.c_doctype_id) : null;                                  // :311-317 ChargeOrProductMandatory
      if (dt && Y(dt.ischargeorproductmandatory) && !nz(l.c_charge_id) && !nz(l.m_product_id) && (D(l.priceactual).signum() !== 0 || D(l.qty).signum() !== 0)) return '@FillMandatory@ ChargeOrProductMandatory';
      return null;
    },
    afterSave: function (trx, l) { return reqLineUpdateHeader(trx, l.m_requisition_id); },                           // :322-328
    afterDelete: function (trx, l) { return reqLineUpdateHeader(trx, l.m_requisition_id); }                          // :330-336
  });

  return Object.assign({}, PXO, { bomGetDefault: bomGetDefault, bomLines: bomLines, createPaySchedule: createPaySchedule, validatePaySchedule: validatePaySchedule, copyOrderPaySchedule: copyOrderPaySchedule, ctorMod: ctorMod, addDocsPostProcess: addDocsPostProcess, MOrder: MOrder, MInOut: MInOut, calculateOrderTaxTotal: calculateOrderTaxTotal, reserveStock: reserveStock, createShipment: createShipment, setProcessed: setProcessed,
    setReversal: setReversal, isReversal: isReversal, idNum: idNum, backDateAllowed: backDateAllowed, backDateCostingNamed: backDateCostingNamed, MInOut_copyFrom: MInOut_copyFrom });
});
