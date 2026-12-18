// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// processes/RollUpCosts.js - org.compiere.process.RollUpCosts (AD_Process 53230 "Rollup BOM Cost" / Value M_Product_BOM_Rollup), verbatim from
// org.adempiere.base.process/src/org/compiere/process/RollUpCosts.java (369 lines). Spec: bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-ROLLUP.
// Witness: erp/tests/witness_rollup_costs.js (W-CP-ROLLUP); oracle: bim-compiler scripts/pilot/cp_process_oracle.js (W-CP-PROC-ORACLE).
// The CURRENT cost never moves here: a changed current price becomes a Cost Adjustment (MInventory, DocSubTypeInv CA) line, and the document's completion
// (model_inventory.js CA branch) moves M_Cost - exactly as legacy. The FUTURE cost is saved on M_Cost directly (:328-333).
// The SQL texts are the Java's, run as they stand (plain SQL). NOT PORTED (no side effect in legacy): the QtyOnHand sum :296-308 is computed and never read.
(function (global) {
  'use strict';
  var node = (typeof module !== 'undefined' && module.exports);
  var P = node ? require('../ad_process.js') : global.AdProcess;
  function nz(v) { return v != null && v !== '' && Number(v) !== 0; }
  P.defineProcess('org.compiere.process.RollUpCosts', function (SvrProcess, X) {
    function ML() { return P.PSUP.docgen.ML(); }
    function BREAK() { var g = typeof process !== 'undefined' && process.env ? process.env.ROLLUP_BREAK : null; return g || (typeof window !== 'undefined' && window.__ROLLUP_BREAK) || ''; }
    function RollUpCosts() {
      SvrProcess.call(this);
      this.category = 0; this.product_id = 0; this.costelement_id = 0; this.charge_id = 0;                                                     // :66-69
      this.processed = null; this.inventoryDocs = {}; this.inventoryLines = {}; this.adjustmentDocType = null;                                  // :70-74
    }
    RollUpCosts.prototype = Object.create(SvrProcess.prototype);
    RollUpCosts.prototype.prepare = function () {                                                                                                // :76-108
      var chosen_id = 0, para = this.getParameter();
      for (var i = 0; i < para.length; i++) {
        var name = para[i].getParameterName();
        if (para[i].getParameter() == null) ;
        else if (name === 'M_Product_Category_ID') this.category = para[i].getParameterAsInt();
        else if (name === 'M_Product_ID') chosen_id = para[i].getParameterAsInt();
        else if (name === 'M_CostElement_ID') this.costelement_id = para[i].getParameterAsInt();
        else if (name === 'C_Charge_ID') this.charge_id = para[i].getParameterAsInt();
        else X.A.RUNTIME.log('§PROC-UNKNOWN-PARA RollUpCosts ' + name);                                                                          // MProcessPara.validateUnknownParameter
      }
      if (this.getTable_ID() === 208) {                                                                                                          // MProduct.Table_ID
        this.product_id = this.getRecord_ID();
        if (this.product_id === 0) this.product_id = chosen_id;
      } else this.product_id = chosen_id;
    };
    RollUpCosts.prototype.doIt = function () {                                                                                                   // :110-146
      var trx = this.get_TrxName(), A = X.A, self = this, client = this.getAD_Client_ID();
      this.processed = {};
      var doctypes = trx.q("SELECT * FROM c_doctype WHERE ad_client_id=? AND docbasetype=? AND isactive='Y' ORDER BY isdefault DESC, c_doctype_id", [client, 'MMI']);   // MDocType.getOfDocBaseType :68-77
      for (var i = 0; i < doctypes.length; i++) if (doctypes[i].docsubtypeinv === 'CA') { this.adjustmentDocType = doctypes[i]; break; }       // DOCSUBTYPEINV_CostAdjustment
      if (this.adjustmentDocType == null) throw new Error('Failed to find cost adjustment document type');                                     // IllegalStateException :124-125
      var result = this.rollUp();
      Object.keys(this.inventoryDocs).forEach(function (org) {                                                                                   // :129-144
        var costingDoc = self.inventoryDocs[org], r = ML().runWorkflow(trx, 'm_inventory', costingDoc.m_inventory_id, 'CO');                     // MWorkflow.runDocumentActionWorkflow(costingDoc, ACTION_Complete)
        if (!r || r.ok === false) {
          self.addLog(self.getAD_PInstance_ID(), null, null, A.Msg.getMsg(self.getCtx(), 'ProcessFailed') + ': ' + String((r && r.msg) || ''));
          trx.say('§ROLLUP_DOC_FAILED inventory=' + costingDoc.m_inventory_id + ' msg=' + String((r && r.msg) || ''));
        } else {
          var done = trx.get('m_inventory', costingDoc.m_inventory_id);
          self.addBufferLog(self.getAD_PInstance_ID(), null, null, done.documentno, 321, done.m_inventory_id);                                    // costingDoc.toString(), MInventory.Table_ID
          trx.say('§ROLLUP_DOC inventory=' + done.m_inventory_id + ' docstatus=' + done.docstatus + ' org=' + org);
        }
      });
      return result;
    };
    var BOM_PRODUCTS = ' AND m_product_id IN (SELECT b.m_product_id FROM pp_product_bom b JOIN pp_product_bomline bl ON b.pp_product_bom_id = bl.pp_product_bom_id' +
      " WHERE b.ad_client_id=? AND b.isactive='Y' AND bl.isactive='Y' AND b.bomtype='A' AND b.bomuse='A')";
    RollUpCosts.prototype.rollUp = function () {                                                                                                 // :154-232
      var trx = this.get_TrxName(), client = this.getAD_Client_ID(), count = 0, self = this, err;
      var named = function (id) { var p = trx.get('m_product', id); return p ? p.name : String(id); };
      if (this.product_id !== 0) {                                                                                                               // only for the product
        err = this.rollUpCosts(this.product_id);
        if (err) this.addLog(this.getAD_PInstance_ID(), null, null, 'Rollup BOM Cost is not applicable for the product ' + named(this.product_id) + '. Details: ' + err, 208, this.product_id);
        else count++;
      } else {
        var ids = this.category !== 0
          ? trx.q('SELECT m_product_id FROM m_product WHERE m_product_category_id=? AND ad_client_id=?' + BOM_PRODUCTS, [this.category, client, client])   // :176-180
          : trx.q('SELECT m_product_id FROM m_product WHERE ad_client_id=?' + BOM_PRODUCTS, [client, client]);                                            // :206-209
        ids.forEach(function (r) {
          var sp = trx.setSavepoint(), id = Number(r.m_product_id), e = self.rollUpCosts(id);
          if (e) {
            self.addLog(self.getAD_PInstance_ID(), null, null, 'Rollup BOM Cost is not applicable for the product ' + named(id) + '. Details: ' + e, 208, self.product_id);   // (sic) MProduct.Table_ID, product_id :192/:221
            trx.rollbackTo(sp);
          } else count++;
        });
      }
      trx.say('§ROLLUP_SUMMARY updated=' + count + ' docs=' + Object.keys(this.inventoryDocs).length + ' lines=' + Object.keys(this.inventoryLines).length);
      return count + ' Product Cost Updated.';
    };
    RollUpCosts.prototype.rollUpCosts = function (productId) {                                                                                   // :240-343
      var trx = this.get_TrxName(), client = this.getAD_Client_ID(), D = ML().D, self = this;
      var prodbomids = trx.q("SELECT bl.m_product_id FROM pp_product_bomline bl JOIN pp_product_bom b ON (b.pp_product_bom_id = bl.pp_product_bom_id) WHERE b.m_product_id = ?" +
        " AND b.ad_client_id = ? AND b.bomuse='A' AND b.bomtype='A' AND b.isactive='Y' AND bl.isactive='Y' ", [productId, client]);
      if (BREAK() !== 'noRecurse') {
        for (var i = 0; i < prodbomids.length; i++) {
          var cid = Number(prodbomids[i].m_product_id);
          if (!this.processed[cid]) { var error = this.rollUpCosts(cid); if (error) return error; }
        }
      }
      var product = trx.get('m_product', productId);
      var ci = trx.q('SELECT c_acctschema1_id FROM ad_clientinfo WHERE ad_client_id=?', [client])[0];                                          // MClient.get(client).getAcctSchema()
      var asId = ci ? Number(ci.c_acctschema1_id) : 0;
      // The Java runs its SQL inside the process trx, so it SEES the M_Cost rows this run already saved (a child's FutureCostPrice). The twin's trx.q reads the
      //   committed DB only; M_Cost is therefore read through trx.find (base rows overlaid with this Trx's pending writes). The BOM tables are not written by
      //   the run, so their SQL stays as the Java's.
      var hasBom = trx.q("SELECT 1 AS x FROM pp_product_bom b JOIN pp_product_bomline bl ON b.pp_product_bom_id = bl.pp_product_bom_id" +
        " WHERE b.m_product_id=? AND b.bomtype='A' AND b.bomuse='A' AND b.isactive='Y' AND b.ad_client_id=?", [productId, client]).length > 0;   // :258-265 IN (...) (no bl.IsActive here - verbatim)
      var costs = hasBom ? trx.find('m_cost', { m_product_id: productId, ad_client_id: client, m_costelement_id: this.costelement_id, c_acctschema_id: asId }) : [];
      function bomSum(col, filtered, asOfCost) {                                                                                                // SUM(b.QtyBOM * c.<col>) ... INNER JOIN M_Cost c ON product
        var lines = trx.q("SELECT b.m_product_id, b.qtybom FROM pp_product_bomline b JOIN pp_product_bom bom ON (bom.pp_product_bom_id = b.pp_product_bom_id AND bom.isactive='Y')" +
          ' WHERE bom.m_product_id = ?' + (filtered ? " AND bom.bomtype='A' AND bom.bomuse='A'" : ''), [productId]);                          // current :271-279 (BOMType/BOMUse) / future :281-289 (none)
        var sum = null;
        lines.forEach(function (l) {
          trx.find('m_cost', { m_product_id: l.m_product_id, m_costelement_id: self.costelement_id, c_acctschema_id: asOfCost }).forEach(function (c) {
            var term = D(l.qtybom == null ? 0 : l.qtybom).multiply(D(c[col] == null ? 0 : c[col]));
            sum = sum == null ? term : sum.add(term);
          });
        });
        return sum == null ? D(0) : sum;                                                                                                        // if (newCurrentCostPrice == null) = ZERO
      }
      costs.forEach(function (cost) {
        var newCurrentCostPrice = bomSum('currentcostprice', true, cost.c_acctschema_id);
        var newFutureCostPrice = bomSum('futurecostprice', false, cost.c_acctschema_id);
        var costPO = ML().po(trx, 'm_cost', cost);
        if (D(cost.currentcostprice == null ? 0 : cost.currentcostprice).compareTo(newCurrentCostPrice) !== 0) {                              // :310-327
          if (BREAK() === 'directCost') costPO.set('currentcostprice', newCurrentCostPrice);
          else {
            var costingDoc = self.createCostingDoc(product);
            var key = costingDoc.m_inventory_id + '_' + cost.m_product_id + '_' + Number(cost.m_attributesetinstance_id || 0);
            var lineId = self.inventoryLines[key], linePO;
            if (lineId == null) {
              linePO = ML().newRecord(trx, 'm_inventoryline', { ad_client_id: costingDoc.ad_client_id, ad_org_id: costingDoc.ad_org_id, m_inventory_id: costingDoc.m_inventory_id,
                m_product_id: cost.m_product_id, m_attributesetinstance_id: Number(cost.m_attributesetinstance_id || 0), c_charge_id: self.charge_id || null,
                currentcostprice: cost.currentcostprice, m_locator_id: 0 });
            } else linePO = ML().po(trx, 'm_inventoryline', lineId);
            linePO.set('newcostprice', newCurrentCostPrice);
            linePO.saveEx();
            self.inventoryLines[key] = linePO.id();
            trx.say('§ROLLUP_LINE product=' + cost.m_product_id + ' asi=' + Number(cost.m_attributesetinstance_id || 0) + ' current=' + cost.currentcostprice + ' new=' + newCurrentCostPrice.toString());
          }
        }
        if (D(cost.futurecostprice == null ? 0 : cost.futurecostprice).compareTo(newFutureCostPrice) !== 0) costPO.set('futurecostprice', newFutureCostPrice);   // :329-331
        costPO.saveEx();                                                                                                                         // if (cost.is_Changed()) cost.saveEx() - PO.save of no change writes nothing
      });
      this.processed[productId] = true;
      return null;
    };
    RollUpCosts.prototype.createCostingDoc = function (product) {                                                                                // :345-361
      var trx = this.get_TrxName(), A = X.A;
      var org = nz(product.ad_org_id) && Number(product.ad_org_id) > 0 ? Number(product.ad_org_id) : A.Env.getAD_Org_ID(this.getCtx());
      var have = this.inventoryDocs[org];
      if (have) return have;
      var ce = trx.get('m_costelement', this.costelement_id) || {};
      var docPO = ML().newRecord(trx, 'm_inventory', { ad_client_id: this.getAD_Client_ID(), ad_org_id: org, description: 'Created due to rollup BOM cost process ID ' + this.getAD_PInstance_ID(),
        c_doctype_id: this.adjustmentDocType.c_doctype_id, costingmethod: ce.costingmethod, docaction: 'CO' });
      docPO.saveEx();
      var doc = trx.get('m_inventory', docPO.id());
      this.inventoryDocs[org] = doc;
      return doc;
    };
    return RollUpCosts;
  });
})(typeof window !== 'undefined' ? window : globalThis);
