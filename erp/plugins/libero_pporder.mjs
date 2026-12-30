// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only  (ported from org.idempiere.mfg / Libero, GPLv2; file:line cites are into pshepetko/org.idempiere.mfg @ b2adfea0)
// ⚠ DO NOT REMOVE — libero_pporder.mjs: HOT chunk of the Libero bundle, slice 1 (prompts/mfg/LIBERO_BUNDLE_SLICE1_SPEC.md; Witness W-LIBERO-BUNDLE).
//   Model classes written THROUGH Trx (real tables pp_order_bom, pp_order_bomline, pp_mrp) - NOT the 5-table kernel path. Every rule below is a verbatim port with its Java cite; anything NOT ported is listed in DEFERRED
//   and printed by the witness (§LIBERO-DEFERRED) so no omission is silent. Pure: no clock (env.now), no random.
function idSet(v) { return (Number(v) || 0) !== 0; }   // legacy `get<Col>_ID() > 0` for the twin's id law: a row made through the op log has a NEGATIVE synthetic pk (crud_core listTip -opId), so "an id is set" = non-zero (same rule as ModelLayer.idSet; MIGRATE_INSTALL_TENANT §IDLAW-SPEC)
const RM_UP = 'UP', RM_HALF_UP = 'HALF_UP';
export const DEFERRED = [
  'RoutingService variants other than DefaultRoutingServiceImpl (estimateWorkingTime for cost collectors) - cost side',
  'MPPOrderBOMLine.explodePhantom - fixtures carry no phantom',
  'MPPOrderBOMLine.reserveStock - the MStorageOnHand.add(...,0) touch (the QtyReserved update IS ported)',
  'MPPOrder.beforeSave #M_Warehouse_ID context default',
  'MPPMRP.deleteMRP: voiding draft Requisitions and MResourceAssignment cleanup (no requisition/resource-assignment port yet)'
];
// the three constants the SEED-vs-SOURCE decision rests on (spec "DECISION RECORDED"); LIBERO_BREAK flips them to prove the witness sees them.
export const SOURCE = { ferryStatic: false, voidNodes: true, voidGuard: true, closeVariances: true, closeActivities: true, explodeOnce: true, uomPrecision: true, bomUseCopied: true, mrpFinishFromOrder: true, mrpDelete: true, voidDeletesMrp: true, cyclesRounded: true, orderStock: 'reservation' };

export function create(ctx) {
  const ML = ctx.docAction;                                  // the ModelLayer facade (D, N, registerModel inherited)
  const D = ML.D, BD = D(0).constructor, ZERO = D(0), ONE = D(1), HUNDRED = D(100);
  const lc = (v) => (v == null ? v : String(v)), idSet = (v) => v != null && v !== '' && Number(v) !== 0;   // a session row carries a NEGATIVE key: 'set' = non-zero
  // java.sql.Timestamp compare: canonical 'YYYY-MM-DD HH:MM:SS' orders chronologically as a string (== M4's ts())
  const ts = (v) => { if (v == null || v === '') return ''; const t = String(v).replace('T', ' ').replace(/Z$/, '').replace(/\.\d+$/, ''); return t.length === 10 ? t + ' 00:00:00' : t; };
  // MPPProductBOM.isValidFromTo :362-371 / MPPProductBOMLine.isValidFromTo :304-313 (identical bodies)
  const isValidFromTo = (from, to, date) => { const f = ts(from), t = ts(to), d = ts(date); if (f && d < f) return false; if (t && d > t) return false; return true; };
  const active = (r) => r.isactive == null || r.isactive === '' || r.isactive === 'Y';
  const dec = (v) => D(v == null ? 0 : v);
  const num = (v) => ML.N(v);

  // MUOM.getPrecision (StdPrecision of the line's UOM)
  function precisionOf(trx, uomId) { if (!SOURCE.uomPrecision) return 8; const u = uomId ? trx.get('c_uom', uomId) : null; return u && u.stdprecision != null ? Number(u.stdprecision) : 2; }

  // ── MPPOrderBOMLine ─────────────────────────────────────────────────────────────────────────────────
  // getQtyMultiplier :280-293
  function qtyMultiplier(l) { return l.isqtypercentage === 'Y' ? dec(l.qtybatch).divide(HUNDRED, 8, RM_HALF_UP) : dec(l.qtybom); }
  // setQtyRequired override :330-340 - scaled to the UOM precision, HALF_UP, only when a UOM is set
  function setQtyRequired(trx, l, q) { l.qtyrequiered = (q != null && l.c_uom_id) ? q.setScale(precisionOf(trx, l.c_uom_id), RM_HALF_UP) : q; }
  // setQtyPlusScrap :298-330 (verbatim order of operations)
  function setQtyPlusScrap(trx, l, qtyOrdered) {
    const mult = qtyMultiplier(l), qty = qtyOrdered.multiply(mult).setScale(8, RM_UP), ct = l.componenttype;
    if (['CO', 'PH', 'PK', 'BY', 'CP'].indexOf(ct) >= 0) setQtyRequired(trx, l, qty);
    else if (ct === 'TL') setQtyRequired(trx, l, mult);
    else throw new Error('@NotSupported@ @ComponentType@ ' + ct);
    let scrap = dec(l.scrap);
    if (scrap.signum() !== 0) {
      scrap = scrap.divide(HUNDRED, 8, RM_UP);
      const div = ONE.subtract(scrap);
      setQtyRequired(trx, l, dec(l.qtyrequiered).divide(div, 8, RM_HALF_UP));
    }
  }
  // MPPOrderBOMLine.beforeSave :120-170 (phantom + reserveStock deferred)
  function bomLineBeforeSave(trx, rec, isNew, old) {
    if (!active(rec)) return 'De-Activating an BOM Line is not allowed';
    if (!isNew && old && lc(old.m_product_id) !== lc(rec.m_product_id)) return 'Changing Product is not allowed';
    if (!rec.line) {   // Line = COALESCE(MAX(Line),0)+10 per PP_Order (:134-140), over base + pending rows of this Trx
      let mx = 0; trx.find('pp_order_bomline', { pp_order_id: rec.pp_order_id }).forEach((r) => { mx = Math.max(mx, Number(r.line || 0)); });
      rec.line = mx + 10;
    }
    if (isNew || (old && (lc(old.c_uom_id) !== lc(rec.c_uom_id) || lc(old.qtyentered) !== lc(rec.qtyentered) || lc(old.qtyrequiered) !== lc(rec.qtyrequiered)))) {
      const p = precisionOf(trx, rec.c_uom_id);
      rec.qtyentered = num(dec(rec.qtyentered).setScale(p, RM_UP));          // :163-168 UP
      rec.qtyrequiered = num(dec(rec.qtyrequiered).setScale(p, RM_UP));
    }
    reserveStock(trx, rec, old, isNew);
    return null;
  }
  // reserveStock :506-544 (the row-visible part): header warehouse enforced; for a STOCKED product QtyReserved += (QtyRequired - QtyReserved - QtyDelivered). DEFERRED, named: the MStorageOnHand.add(..., 0) touch.
  function reserveStock(trx, rec, old, isNew) {
    if (!(isNew || (old && (lc(old.qtydelivered) !== lc(rec.qtydelivered) || lc(old.qtyrequiered) !== lc(rec.qtyrequiered))))) return;
    const parent = trx.get('pp_order', rec.pp_order_id), wh = parent ? Number(parent.m_warehouse_id || 0) : 0;
    if (wh !== 0 && wh !== Number(rec.m_warehouse_id || 0)) rec.m_warehouse_id = wh;
    const diff = dec(rec.qtyrequiered).subtract(dec(rec.qtyreserved)).subtract(dec(rec.qtydelivered));
    if (diff.signum() === 0) return;
    const p = trx.get('m_product', rec.m_product_id);
    if (!p || p.isstocked !== 'Y') return;
    rec.qtyreserved = num(dec(rec.qtyreserved).add(diff));
  }

  // ── MPPOrder ────────────────────────────────────────────────────────────────────────────────────────
  // updateQtyBatchs :96-120
  function updateQtyBatchs(trx, rec, override) {
    let size = dec(rec.qtybatchsize);
    if (size.signum() === 0 || override) {
      const wfId = Number(rec.ad_workflow_id || 0);
      if (!idSet(wfId)) return;
      const wf = trx.get('ad_workflow', wfId);
      size = dec(wf && wf.qtybatchsize).setScale(0, RM_UP); rec.qtybatchsize = num(size);
    }
    rec.qtybatchs = size.signum() === 0 ? 1 : num(dec(rec.qtyordered).divide(size, 0, RM_UP));
  }
  // ── storage / costing helpers (core ports reused: ModelTrade.storageAdd/reservationAdd, ModelCost) ──────────────────────────────────────────────────────
  const T = () => { if (!globalThis.ModelTrade) throw new Error('Libero: ModelTrade (core model_trade.js) is not loaded'); return globalThis.ModelTrade; };
  const isStocked = (p) => !!p && p.isstocked === 'Y' && p.producttype === 'I';   // MProduct.isStocked() = IsStocked && isItem()
  function defaultLocator(trx, whId) {      // MWarehouse.getDefaultLocator: the active default locator, else the first
    const ls = trx.find('m_locator', { m_warehouse_id: whId }).filter(active).sort((a, b) => (b.isdefault === 'Y') - (a.isdefault === 'Y') || Number(a.m_locator_id) - Number(b.m_locator_id));
    return ls[0] || null;
  }
  // MPPOrder.orderStock :606-657 (fork divergence: see spec; reservation semantics by default). Mutates `rec.qtyreserved`; returns an error string or null.
  function orderStock(trx, rec) {
    const p = trx.get('m_product', rec.m_product_id); if (!isStocked(p) || SOURCE.orderStock === 'none') return null;
    const diff = dec(rec.qtyordered).subtract(dec(rec.qtyreserved)).subtract(dec(rec.qtydelivered));
    if (diff.signum() === 0) return null;
    let e;
    if (SOURCE.orderStock === 'onhand') { const loc = defaultLocator(trx, rec.m_warehouse_id); e = loc ? T().storageAdd(trx, loc.m_locator_id, rec.m_product_id, rec.m_attributesetinstance_id, diff, null) : 'no locator for warehouse ' + rec.m_warehouse_id; }
    else e = T().reservationAdd(trx, rec.m_warehouse_id, rec.m_product_id, rec.m_attributesetinstance_id, diff, false, null);
    if (e) return e;
    trx.say('§LIBERO-ORDERSTOCK order=' + rec.documentno + ' mode=' + SOURCE.orderStock + ' diff=' + diff.toString());
    rec.qtyreserved = num(dec(rec.qtyreserved).add(diff));
    return null;
  }
  function orderBeforeSave(trx, rec, isNew, old) {
    const env = trx.env || {};
    if (Number(rec.ad_client_id == null ? env.client : rec.ad_client_id) === 0) return 'AD_Client_ID = 0';
    if (!rec.ad_org_id) { const o = Number(env.org || 0); if (!o) return 'AD_Org_ID = 0'; rec.ad_org_id = o; }
    if (!(Number(rec.c_uom_id || 0) > 0) && Number(rec.m_product_id || 0) > 0) { const p = trx.get('m_product', rec.m_product_id); rec.c_uom_id = p ? p.c_uom_id : rec.c_uom_id; }
    if (!rec.datefinishschedule) rec.datefinishschedule = rec.datepromised;
    if (isNew ? (rec.qtyordered != null || rec.qtydelivered != null) : (old && (lc(old.qtyordered) !== lc(rec.qtyordered) || lc(old.qtydelivered) !== lc(rec.qtydelivered)))) { const e = orderStock(trx, rec); if (e) return e; }   // :425-430
    updateQtyBatchs(trx, rec, false);
    if (isNew) trx._libSet = { pp_order: { qtyentered: rec.qtyentered != null } };   // PO.is_ValueChanged tracks only what the CALLER set, not DB defaults filled in at insert
    return null;
  }
  // changed(col): PO.is_ValueChanged inside afterSave. For a NEW record every set (non-null) column is changed (old = null); for an update, against the old row.
  const changed = (rec, old, isNew, c, trx) => { if (isNew) { const u = trx && trx._libSet && trx._libSet.pp_order; return u && c in u ? u[c] : rec[c] != null; } return old != null && lc(rec[c]) !== lc(old[c]); };
  function isDelivered(rec) { return dec(rec.qtydelivered).signum() > 0; }
  // deletePO(table, where, params) (MPPOrder :520-540): each row deleted THROUGH the model layer so beforeDelete + BEFORE_DELETE validators (the MRP cleanup below) fire.
  function deletePO(trx, t, w) { trx.find(t, w).forEach((r) => ML.po(trx, t, r).deleteEx()); }
  function deleteWorkflowAndBOM(trx, rec) {   // MPPOrder.deleteWorkflowAndBOM :497-519 (order of deletes verbatim; `AD_Client_ID` guard = the order's client)
    if (ML.isNewId(rec.pp_order_id) && !trx._p('pp_order')[String(rec.pp_order_id)]) return null;   // get_ID() <= 0: a new record, nothing to do
    const w = { pp_order_id: rec.pp_order_id, ad_client_id: rec.ad_client_id };
    try {
      trx.find('pp_order_workflow', w).forEach((r) => { if (r.pp_order_node_id != null) trx.update('pp_order_workflow', r, { pp_order_node_id: null }); });   // "Reset workflow start node"
      ['pp_order_node_asset', 'pp_order_node_product', 'pp_order_nodenext', 'pp_order_node', 'pp_order_workflow', 'pp_order_bomline', 'pp_order_bom'].forEach((t) => deletePO(trx, t, w));
    } catch (e) { return e.message; }
    return null;
  }
  // MPPOrder.beforeDelete :478-494: a Drafted/In-Progress order removes its cost rows and its snapshot, then "Un-Order Stock"
  function orderBeforeDelete(trx, row) {
    if (row.docstatus === 'DR' || row.docstatus === 'IP') { try { deletePO(trx, 'pp_order_cost', { pp_order_id: row.pp_order_id, ad_client_id: row.ad_client_id }); } catch (e) { return e.message; } const e0 = deleteWorkflowAndBOM(trx, row); if (e0) return e0; }
    return orderStock(trx, Object.assign({}, row, { qtyordered: 0 }));   // "Un-Order Stock" :490-492
  }
  // explosion() :1028-1051 BOM half + expandBOM :1100-1138
  function explosion(trx, rec) {
    const bom = trx.get('pp_product_bom', rec.pp_product_bom_id);
    if (!bom) return 'PP_Product_BOM ' + rec.pp_product_bom_id + ' not found';
    if (lc(rec.m_product_id) !== lc(bom.m_product_id)) return '@NotMatch@ @PP_Product_BOM_ID@ , @M_Product_ID@';
    const product = trx.get('m_product', bom.m_product_id);
    if (!product || product.isverified !== 'Y') return 'Product BOM Configuration not verified. Please verify the product first - ' + (product ? product.value : bom.m_product_id);
    const start = rec.datestartschedule;
    if (!isValidFromTo(bom.validfrom, bom.validto, start)) return 'BOMExpired: PP_Product_BOM ' + bom.pp_product_bom_id + ' not valid at ' + ts(start) + ' (from=' + ts(bom.validfrom) + ' to=' + ts(bom.validto) + ')';
    // new MPPOrderBOM(PP_Product_BOM, PP_Order_ID) :70-93
    const hdr = ML.newRecord(trx, 'pp_order_bom', {
      bomtype: bom.bomtype, bomuse: SOURCE.bomUseCopied ? bom.bomuse : 'M', m_changenotice_id: bom.m_changenotice_id, help: bom.help, processing: bom.processing, description: bom.description,
      m_attributesetinstance_id: bom.m_attributesetinstance_id, m_product_id: bom.m_product_id, name: bom.name, revision: bom.revision, validfrom: bom.validfrom, validto: bom.validto,
      value: bom.value, documentno: bom.value, c_uom_id: bom.c_uom_id, pp_order_id: rec.pp_order_id, ad_org_id: rec.ad_org_id });
    if (!hdr.save()) return hdr.error;
    const hrow = hdr.row, parentQty = dec(rec.qtyordered);
    const lines = trx.find('pp_product_bomline', { pp_product_bom_id: bom.pp_product_bom_id }).filter(active).sort((a, b) => Number(a.line) - Number(b.line));
    for (const pl of lines) {
      if (!isValidFromTo(pl.validfrom, pl.validto, start)) continue;       // log.fine("BOM Line skiped")
      // new MPPOrderBOMLine(PP_Product_BOMline, PP_Order_ID, PP_Order_BOM_ID, M_Warehouse_ID) :73-102 - NOTE: `line` is NOT copied; beforeSave assigns MAX+10
      // the copy goes through the Java GETTERS: a null BigDecimal answers Env.ZERO (X_*.getQtyBatch etc.), a null boolean false, a null int 0 - so PP_Order_BOMLine.QtyBatch / QtyBOM
      //   (NOT NULL) hold when the product BOM line left them empty (legacy measured, W-LIBERO-BUNDLE L3n); an id getter of 0 is set back as no value (set_Value(null) for id < 1)
      const bd0 = (v) => (v == null ? 0 : v), yn = (v) => (v === 'Y' ? 'Y' : 'N'), int0 = (v) => (v == null ? 0 : v), id0 = (v) => (v == null || Number(v) < 1 ? null : v);
      const l = { pp_order_bom_id: hrow.pp_order_bom_id, pp_order_id: rec.pp_order_id, m_warehouse_id: rec.m_warehouse_id, m_changenotice_id: id0(pl.m_changenotice_id), description: pl.description, help: pl.help,
        assay: bd0(pl.assay), qtybatch: bd0(pl.qtybatch), qtybom: bd0(pl.qtybom), isqtypercentage: yn(pl.isqtypercentage), componenttype: pl.componenttype, c_uom_id: pl.c_uom_id, forecast: bd0(pl.forecast),
        iscritical: yn(pl.iscritical), issuemethod: pl.issuemethod, leadtimeoffset: int0(pl.leadtimeoffset), m_attributesetinstance_id: int0(pl.m_attributesetinstance_id), m_product_id: pl.m_product_id,
        scrap: bd0(pl.scrap), validfrom: pl.validfrom, validto: pl.validto, backflushgroup: pl.backflushgroup, ad_org_id: rec.ad_org_id };
      try { setQtyPlusScrap(trx, l, parentQty); } catch (e) { return e.message; }
      l.qtyrequiered = l.qtyrequiered == null ? null : num(l.qtyrequiered);
      const ob = ML.newRecord(trx, 'pp_order_bomline', l);
      if (!ob.save()) return ob.error;
    }
    return explodeRouting(trx, rec);
  }
  // ── routing half of explosion() :1052-1098 ───────────────────────────────────────────────────────────────────
  // RoutingService (DefaultRoutingServiceImpl :74-80, :106-114): working time = node.Duration x cycles, cycles = ceil(qty / UnitsCycles) when UnitsCycles > 0 else qty
  function estimateWorkingTime(node, qty) {
    const units = Number(node.unitscycles || 0);
    const cycles = units > 0 ? Number(num(dec(qty).divide(D(units), 0, SOURCE.cyclesRounded ? RM_UP : 'DOWN'))) : Math.trunc(Number(num(dec(qty))));
    return Number(node.duration || 0) * cycles;
  }
  function explodeRouting(trx, rec) {
    const start = rec.datestartschedule, env = trx.env || {};
    const wf = rec.ad_workflow_id ? trx.get('ad_workflow', rec.ad_workflow_id) : null;
    if (!wf) return 'Routing (AD_Workflow ' + rec.ad_workflow_id + ') not found';
    if (wf.isvalid !== 'Y') return 'Routing is not valid. Please validate it first - ' + wf.value;
    if (!isValidFromTo(wf.validfrom, wf.validto, start)) return 'RoutingExpired: AD_Workflow ' + wf.ad_workflow_id + ' not valid at ' + ts(start);
    // new MPPOrderWorkflow(AD_Workflow, PP_Order_ID) :104-139 (every field the peer ctor copies)
    const WF_COPY = ['value', 'workflowtype', 'qtybatchsize', 'name', 'accesslevel', 'author', 'durationunit', 'duration', 'entitytype', 'isdefault', 'publishstatus', 'version', 'cost', 'waitingtime', 'workingtime',
      'ad_wf_responsible_id', 'ad_workflow_id', 'limit', 'priority', 's_resource_id', 'queuingtime', 'setuptime', 'movingtime', 'processtype', 'ad_table_id', 'ad_wf_node_id', 'ad_workflowprocessor_id', 'description', 'validfrom', 'validto'];
    const wfFields = { pp_order_id: rec.pp_order_id, ad_org_id: rec.ad_org_id };
    // the generated getters of an Integer / Number column answer 0 for a NULL (X_AD_Workflow.getLimit(): `if (ii == null) return 0`, getCost(): Env.ZERO), so the peer ctor writes 0, never NULL
    //   (PP_Order_Workflow.Limit / Priority / Version / WaitingTime are NOT NULL in the legacy DB while AD_Workflow.Limit / Priority are nullable; found by the NOT NULL rule, CAPEX_DASHBOARD.md §5.73)
    const ZERO_IF_NULL = { qtybatchsize: 1, duration: 1, version: 1, cost: 1, waitingtime: 1, workingtime: 1, limit: 1, priority: 1, queuingtime: 1, setuptime: 1, movingtime: 1, overlapunits: 1, xposition: 1, yposition: 1 };
    WF_COPY.forEach((c) => { wfFields[c] = wf[c] == null ? (ZERO_IF_NULL[c] ? 0 : null) : wf[c]; });
    const owf = ML.newRecord(trx, 'pp_order_workflow', wfFields);
    if (!owf.save()) return owf.error;
    const clientOk = (r) => Number(r.ad_client_id || 0) === 0 || Number(r.ad_client_id) === Number(rec.ad_client_id);
    const envClient = Number(env.client == null ? rec.ad_client_id : env.client);
    // MWorkflow.loadNodes :361-366: AD_Client_ID IN (0, env client), active; no ORDER BY in the Query (heap order) -> ordered by key here
    const wfNodes = trx.find('ad_wf_node', { ad_workflow_id: wf.ad_workflow_id }).filter((n) => active(n) && (Number(n.ad_client_id || 0) === 0 || Number(n.ad_client_id) === envClient))
      .sort((a, b) => Number(a.ad_wf_node_id) - Number(b.ad_wf_node_id));
    const NODE_COPY = ['action', 'ad_wf_node_id', 'ad_wf_responsible_id', 'ad_workflow_id', 'issubcontracting', 'ismilestone', 'c_bpartner_id', 'cost', 'duration', 'overlapunits', 'entitytype', 'iscentrallymaintained',
      'joinelement', 'limit', 'name', 'priority', 'splitelement', 'subflowexecution', 'value', 's_resource_id', 'setuptime', 'movingtime', 'waitingtime', 'workingtime', 'queuingtime', 'xposition', 'yposition',
      'docaction', 'ad_column_id', 'ad_form_id', 'ad_image_id', 'ad_window_id', 'ad_process_id', 'attributename', 'attributevalue', 'startmode', 'finishmode', 'validfrom', 'validto', 'hr_requirement_id', 'isemployee'];
    const nodeCols = ML.columnsOf(trx, 'pp_order_node'), qtyOrdered = dec(rec.qtyordered);
    for (const wn of wfNodes) {
      if (!isValidFromTo(wn.validfrom, wn.validto, start)) continue;
      const nf = { pp_order_id: owf.row.pp_order_id, pp_order_workflow_id: owf.row.pp_order_workflow_id, ad_org_id: rec.ad_org_id, docstatus: 'DR' };
      NODE_COPY.forEach((c) => { if (c in nodeCols && c in wn) nf[c] = wn[c] == null && ZERO_IF_NULL[c] ? 0 : wn[c]; });
      nf.unitscycles = wn.unitscycles == null ? null : Math.trunc(Number(wn.unitscycles));   // getUnitsCycles().intValueExact()
      nf.setuptimerequiered = wn.setuptime;                                                    // setSetupTimeRequired(wfNode.getSetupTime())
      nf.qtyrequiered = num(qtyOrdered);                                                       // setQtyOrdered -> setQtyRequired
      nf.durationrequiered = estimateWorkingTime({ duration: wn.duration, unitscycles: nf.unitscycles }, qtyOrdered);   // setDurationRequired(workingTime.intValueExact())
      const on = ML.newRecord(trx, 'pp_order_node', nf);
      if (!on.save()) return on.error;
      const nodeRow = on.row;
      // MWFNode.getTransitions(client) (MWFNode :334-347; loadNext orders by SeqNo): copy each active next of the AD node
      const nexts = trx.find('ad_wf_nodenext', { ad_wf_node_id: wn.ad_wf_node_id }).filter((x) => active(x) && clientOk(x)).sort((a, b) => Number(a.seqno) - Number(b.seqno) || Number(a.ad_wf_nodenext_id) - Number(b.ad_wf_nodenext_id));
      for (const wnn of nexts) {   // new MPPOrderNodeNext(MWFNodeNext, MPPOrderNode) :84-98 (pp_order_next_id set later by setPP_Order_Next_ID)
        const nn = ML.newRecord(trx, 'pp_order_nodenext', { ad_org_id: rec.ad_org_id, pp_order_id: nodeRow.pp_order_id, pp_order_node_id: nodeRow.pp_order_node_id, ad_wf_node_id: wnn.ad_wf_node_id, ad_wf_next_id: wnn.ad_wf_next_id,
          description: wnn.description, entitytype: wnn.entitytype, isstduserworkflow: wnn.isstduserworkflow, seqno: wnn.seqno, transitioncode: wnn.transitioncode });
        if (!nn.save()) return nn.error;
      }
      for (const np of trx.find('pp_wf_node_product', { ad_wf_node_id: wn.ad_wf_node_id }).filter(active).sort((a, b) => Number(a.seqno) - Number(b.seqno))) {   // MPPOrderNodeProduct(np, node) :60-75 + beforeSave
        let qty = dec(np.qty); if (qty.signum() === 0 && np.issubcontracting === 'Y') qty = ONE;
        const x = ML.newRecord(trx, 'pp_order_node_product', { ad_org_id: rec.ad_org_id, seqno: np.seqno, isactive: np.isactive, m_product_id: np.m_product_id, qty: num(qty), issubcontracting: np.issubcontracting,
          pp_order_id: nodeRow.pp_order_id, pp_order_workflow_id: nodeRow.pp_order_workflow_id, pp_order_node_id: nodeRow.pp_order_node_id });
        if (!x.save()) return x.error;
      }
      for (const na of trx.find('pp_wf_node_asset', { ad_wf_node_id: wn.ad_wf_node_id }).filter(active).sort((a, b) => Number(a.seqno) - Number(b.seqno))) {   // MPPOrderNodeAsset(na, node) :55-66
        const x = ML.newRecord(trx, 'pp_order_node_asset', { ad_org_id: rec.ad_org_id, a_asset_id: na.a_asset_id, pp_order_id: nodeRow.pp_order_id, pp_order_workflow_id: nodeRow.pp_order_workflow_id, pp_order_node_id: nodeRow.pp_order_node_id });
        if (!x.save()) return x.error;
      }
    }
    // "Update transitions nexts and set first node" :1076-1094 (requery: active nodes of the order workflow, client 0 or the order's)
    let first = null;
    for (const on of trx.find('pp_order_node', { pp_order_workflow_id: owf.row.pp_order_workflow_id }).filter((n) => active(n) && clientOk(n))) {
      if (Number(owf.row.ad_wf_node_id) === Number(on.ad_wf_node_id)) first = on.pp_order_node_id;
      for (const nx of trx.find('pp_order_nodenext', { pp_order_node_id: on.pp_order_node_id }).filter((x) => active(x) && clientOk(x)).sort((a, b) => Number(a.seqno) - Number(b.seqno))) {
        // MPPOrderNodeNext.setPP_Order_Next_ID :164-170: the order node with that AD_WF_Node in this order and client, else 0
        const tgt = trx.find('pp_order_node', { pp_order_id: nx.pp_order_id }).filter((n) => Number(n.ad_wf_node_id) === Number(nx.ad_wf_next_id) && Number(n.ad_client_id) === Number(nx.ad_client_id))[0];
        const p = ML.po(trx, 'pp_order_nodenext', nx); p.set('pp_order_next_id', tgt ? tgt.pp_order_node_id : 0); if (!p.save()) return p.error;
      }
    }
    if (first != null) { const p = ML.po(trx, 'pp_order_workflow', owf.row); p.set('pp_order_node_id', first); if (!p.save()) return p.error; }
    return null;
  }
  function orderAfterSave(trx, live, isNew, old) {
    if (live.docaction === 'CL' || live.docaction === 'VO') return null;   // :451-455
    let e, exploded = false;
    if (changed(live, old, isNew, 'qtyentered', trx) && !isDelivered(live)) { if ((e = deleteWorkflowAndBOM(trx, live))) return e; if ((e = explosion(trx, live))) return e; exploded = true; }
    if (changed(live, old, isNew, 'qtyentered', trx) && isDelivered(live)) return 'Cannot Change Quantity, Only for Draft or In-Progess Status';
    if (!isNew) return null;
    // :466-475 explodes AGAIN for a new record. DECISION (owner, 2026-10-15, "explode once"): a new order whose QtyEntered branch already exploded is NOT exploded a second time. This is a DECLARED deviation from the
    // verbatim port (it produced two Parent Product rows and doubled every backflush issue and cost); SOURCE.explodeOnce=false restores the verbatim behaviour (LIBERO_BREAK=explodetwice). Spec: LIBERO_BUNDLE_SLICE1_SPEC.md §LIBERO-DOUBLE-EXPLODE.
    if (SOURCE.explodeOnce && exploded) { trx.say('§LIBERO-DEVIATION explodeOnce: new-record second explosion skipped (MPPOrder.afterSave :473-474)'); return null; }
    return explosion(trx, live);
  }

  // ── MPPMRP (MFG_Validator AFTER_NEW/AFTER_CHANGE -> MPPMRP.PP_Order / PP_Order_BOMLine) ──────────────
  const SRC_COLS = { pp_order: ['ad_org_id', 'm_product_id', 'c_uom_id', 'datepromised', 'qtyordered', 'qtydelivered', 'pp_product_bom_id', 'ad_workflow_id', 'docstatus'],
    pp_order_bomline: ['m_product_id', 'c_uom_id', 'm_warehouse_id', 'qtyentered', 'qtydelivered'],
    // s_sourceColumnNames :386-420 for the core tables MFG_Validator hooks
    c_order: ['datepromised', 'docstatus'], c_orderline: ['ad_org_id', 'dateordered', 'datepromised', 'c_bpartner_id', 'm_warehouse_id', 'm_product_id', 'c_uom_id', 'qtyordered', 'qtydelivered'],
    m_requisition: ['daterequired', 'm_warehouse_id'], m_requisitionline: ['ad_org_id', 'm_product_id', 'qty', 'c_orderline_id'], m_forecast: [], m_forecastline: ['ad_org_id', 'datepromised', 'm_warehouse_id', 'm_product_id', 'qty'] };
  function isChanged(table, rec, old, isNew) {   // MPPMRP.isChanged :462-482
    const cols = SRC_COLS[table]; if (isNew) return true;
    if (old && lc(old.isactive) !== lc(rec.isactive)) return true;
    return !!old && cols.some((c) => lc(rec[c]) !== lc(old[c]));
  }
  function mrpDocStatus(s) { return s === 'CL' ? 'CO' : s === 'CO' ? 'IP' : s; }   // setPP_Order :680-695 (Ferry)
  function setPPOrder(m, o) {   // MPPMRP.setPP_Order :670-697
    m.pp_order_id = o.pp_order_id; m.ordertype = 'MOP'; m.name = o.documentno; m.description = o.description; m.datepromised = o.datepromised; m.dateordered = o.dateordered;
    m.datestartschedule = o.datestartschedule; m.datefinishschedule = SOURCE.mrpFinishFromOrder ? o.datefinishschedule : o.datestartschedule; m.s_resource_id = o.s_resource_id; m.docstatus = mrpDocStatus(o.docstatus);
  }
  function mrpFor(trx, o, extra, firstWhere) { return trx.find('pp_mrp', Object.assign({ ad_client_id: o.ad_client_id }, firstWhere)).filter((r) => r.ordertype === 'MOP')[0] || null; }
  // MPPMRP's STATIC C_Order_ID / C_OrderLine_ID (:83-84, set by C_OrderLine, read by EVERY later `new MPPMRP(ctx,0)` :644-652) - JVM-wide state in Java, module-wide here. UPSTREAM QUIRK (named, kept):
  //   after any order line, a new MRP row of an unrelated document carries that sales order (and its MO). SOURCE.ferryStatic=false disables it.
  const FERRY = { c_order_id: 0, c_orderline_id: 0 };
  function mrpCtorDefaults(trx) {
    const f = { value: 'MRP', name: 'MRP', isavailable: 'N', datesimulation: (trx.env || {}).now || null };
    if (Number(FERRY.c_order_id) !== 0) {   // set JVM-wide (ferryStatic) or only while this line's MO is created (the fix)
      f.c_order_id = FERRY.c_order_id; f.c_orderline_id = FERRY.c_orderline_id; const mo = trx.find('pp_order', { c_orderline_id: FERRY.c_orderline_id })[0]; if (mo) f.pp_order_id = mo.pp_order_id; }
    return f;
  }
  function saveMrp(trx, row, fields) {   // new MPPMRP(ctx,0) defaults (:640-650) then saveEx
    const p = row ? ML.po(trx, 'pp_mrp', row) : ML.newRecord(trx, 'pp_mrp', Object.assign(mrpCtorDefaults(trx), fields));
    if (row) Object.keys(fields).forEach((k) => p.set(k, fields[k]));
    return p.save() ? null : p.error;
  }
  // MPPMRP.PP_Order :960-969 / PP_Order_BOMLine :1011-1020 - the static SO ids, kept only when they name a SALES order (else 0)
  function ferryIds(trx) {
    let o = Number(FERRY.c_order_id || 0), l = Number(FERRY.c_orderline_id || 0);
    if (o !== 0) { const so = trx.get('c_order', o); if (!so || so.issotrx !== 'Y') o = 0; }
    if (l !== 0) { const ol = trx.get('c_orderline', l), so2 = ol && trx.get('c_order', ol.c_order_id); if (!so2 || so2.issotrx !== 'Y') l = 0; }
    return { c_order_id: o || null, c_orderline_id: l || null };
  }
  function mrpPPOrder(trx, o) {   // MPPMRP.PP_Order :946-985
    const sup = trx.find('pp_mrp', { ad_client_id: o.ad_client_id, pp_order_id: o.pp_order_id, typemrp: 'S', ordertype: 'MOP' }).filter((r) => r.pp_order_bomline_id == null)[0] || null;
    const f = {}; const tmp = {}; setPPOrder(tmp, o);
    Object.assign(f, tmp, { ad_org_id: sup ? sup.ad_org_id : o.ad_org_id, typemrp: 'S', m_product_id: o.m_product_id, m_warehouse_id: o.m_warehouse_id, qty: num(dec(o.qtyordered).subtract(dec(o.qtydelivered))) }, ferryIds(trx));
    let e = saveMrp(trx, sup, f); if (e) return e;
    for (const d of trx.find('pp_mrp', { ad_client_id: o.ad_client_id, pp_order_id: o.pp_order_id, typemrp: 'D', ordertype: 'MOP' })) { const t2 = {}; setPPOrder(t2, o); e = saveMrp(trx, d, t2); if (e) return e; }
    return null;
  }
  function mrpBomLine(trx, obl) {   // MPPMRP.PP_Order_BOMLine :990-1030
    let typeMrp = 'D', qty = dec(obl.qtyrequiered).subtract(dec(obl.qtydelivered));
    if (obl.componenttype === 'CP' || obl.componenttype === 'BY') { typeMrp = 'S'; qty = qty.negate(); }
    const existing = trx.find('pp_mrp', { ad_client_id: obl.ad_client_id, pp_order_bomline_id: obl.pp_order_bomline_id }).filter((r) => r.ordertype === 'MOP')[0] || null;
    const parent = trx.get('pp_order', obl.pp_order_id), f = {}; setPPOrder(f, parent);
    Object.assign(f, ferryIds(trx), { ad_org_id: obl.ad_org_id, typemrp: typeMrp, m_warehouse_id: obl.m_warehouse_id, m_product_id: obl.m_product_id, qty: num(qty) });
    if (!existing) f.pp_order_bomline_id = obl.pp_order_bomline_id;
    return saveMrp(trx, existing, f);
  }
  // MFG_Validator PO_BEFORE_DELETE -> MPPMRP.deleteMRP :493-583. BOM line: the final DELETE only (the Ferry blocks are for MPPOrder/MOrder). DEFERRED, named: voiding draft Requisitions and the MResourceAssignment cleanup.
  function mrpDeleteBomLine(trx, obl) {
    if (!SOURCE.mrpDelete) return null;
    trx.find('pp_mrp', { pp_order_bomline_id: obl.pp_order_bomline_id, ad_client_id: obl.ad_client_id }).filter((m) => m.docstatus === 'DR' || m.docstatus === 'VO').forEach((m) => trx.del('pp_mrp', m));
    return null;
  }
  function mrpDeleteOrder(trx, o) {
    const w = { pp_order_id: o.pp_order_id, ad_client_id: o.ad_client_id };
    let set = trx.find('pp_mrp', w).filter((m) => m.ordertype === 'SOO');   // MPPMRP.ORDERTYPE_SalesOrder = "SOO" (:521-523): a Make-to-Order order's SALES row is detached, its own supply row then goes with the deletes below
    if (!set.length) set = trx.find('pp_mrp', w).filter((m) => m.ordertype === 'MOP' && m.typemrp === 'S');   // "MO created manually"
    set.forEach((m) => { trx.update('pp_mrp', m, { pp_order_id: null }); });                                       // mrp.setPP_Order_ID(0): the supply row is KEPT, detached
    trx.find('pp_mrp', w).filter((m) => m.docstatus === 'DR' || m.docstatus === 'VO').forEach((m) => trx.del('pp_mrp', m));
    trx.find('pp_mrp', w).filter((m) => m.docstatus === 'IP' && String(m.description || '').indexOf('** Voided Ordered Quantity') === 0).forEach((m) => trx.del('pp_mrp', m));
    return null;
  }
  const validator = (table, fn) => (c, info) => {
    const trx = c && c.trx; if (!trx || !info || !info.record) return null;
    // MFG_Validator.doHandleEvent :168-172 comes FIRST: a Voided document (DocAction po: the order; a BOM line has no doc) or an inactive record -> MPPMRP.deleteMRP(po), never the sync.
    //   Measured on the pilot 2026-12-19 (CO then VO of a GardenWorld order): the BOM-line demand rows are gone, ONE supply row stays, detached (PP_Order_ID NULL), In Progress, Qty 0,
    //   "** Voided Ordered Quantity : (100)" - the Qty-0 save inside voidIt had copied the order's description onto every row, so the delete of :580-582 finds the demand rows.
    if (SOURCE.voidDeletesMrp && ((table === 'pp_order' && info.record.docstatus === 'VO') || info.record.isactive === 'N')) return table === 'pp_order' ? mrpDeleteOrder(trx, info.record) : mrpDeleteBomLine(trx, info.record);
    const isNew = !info.recordOld; if (!isChanged(table, info.record, info.recordOld, isNew)) return null;
    return fn(trx, info.record);
  };


  // ══ CORE-TABLE HOOKS - MFG_Validator (org.idempiere.component, :60-450) -> MPPMRP.C_Order/C_OrderLine/M_Requisition*/M_Forecast* + deleteMRP + DOC_AFTER_COMPLETE (spec prompts/mfg/LIBERO_CORE_HOOKS_SPEC.md) ══
  // getQuery(po, typeMRP, orderType) :595-630 - rows of THIS client keyed by <table>_ID (firstOnly = the lowest PP_MRP_ID here: the Java has no ORDER BY)
  function mrpQuery(trx, table, rec, typeMrp, orderType) {
    const w = { ad_client_id: rec.ad_client_id }; w[table + '_id'] = rec[table + '_id'];
    return trx.find('pp_mrp', w).filter((m) => (!typeMrp || m.typemrp === typeMrp) && (!orderType || m.ordertype === orderType)).sort((a, b) => Number(a.pp_mrp_id) - Number(b.pp_mrp_id));
  }
  const released = (s) => s === 'IP' || s === 'CO';
  function setCOrder(m, o) { m.c_order_id = o.c_order_id; m.c_bpartner_id = o.c_bpartner_id; m.docstatus = o.docstatus; if (o.issotrx === 'Y') { m.ordertype = 'SOO'; m.typemrp = 'D'; } else { m.ordertype = 'POO'; m.typemrp = 'S'; } }   // setC_Order :694-708
  // MPPMRP.C_OrderLine :849-901
  function mrpCOrderLine(trx, ol) {
    const ord = trx.get('c_order', ol.c_order_id), isRel = released(ord.docstatus);
    const ex = (ord.issotrx === 'Y' && isRel) ? mrpQuery(trx, 'c_orderline', ol, 'D', 'SOO')[0] : mrpQuery(trx, 'c_orderline', ol)[0];
    const f = {}; setCOrder(f, ord);
    if (SOURCE.ferryStatic) { FERRY.c_order_id = ol.c_order_id; FERRY.c_orderline_id = ol.c_orderline_id; }        // :872-874 upstream: a JVM-wide static from here on (SOURCE.ferryStatic=true)
    Object.assign(f, { ad_org_id: ol.ad_org_id, c_orderline_id: ol.c_orderline_id, description: ol.description == null ? null : ol.description, name: 'OrderLine', datepromised: ol.datepromised, dateordered: ol.dateordered,
      m_warehouse_id: ol.m_warehouse_id, m_product_id: ol.m_product_id, qty: num(dec(ol.qtyordered).subtract(dec(ol.qtydelivered))), docstatus: 'IP' });
    let e = saveMrp(trx, ex || null, f); if (e) return e;
    const dt = trx.get('c_doctype', ord.c_doctypetarget_id);
    if (dt && dt.docsubtypeso === 'SO' && trx.find('pp_product_bom', { m_product_id: ol.m_product_id }).some((b) => (b.bomtype === 'O' || b.bomtype === 'K') && b.bomuse === 'M')) {   // :888-899
      const mto = ctx.libero && ctx.libero.mto; if (!mto) return 'the Make-to-Order chunk is not active';
      const row = mrpQuery(trx, 'c_orderline', ol, f.typemrp, f.ordertype)[0];
      // DECLARED DEVIATION (§57.3): the SO ids reach ONLY the MRP rows made while THIS line's MO is created (the purpose of the upstream static), never unrelated documents later
      const ferry = (on) => { if (SOURCE.ferryStatic) return; if (on) { FERRY.c_order_id = ol.c_order_id; FERRY.c_orderline_id = ol.c_orderline_id; } else { FERRY.c_order_id = 0; FERRY.c_orderline_id = 0; } };
      let res; try { res = mto.createMOMakeTo(trx, row, trx.get('c_orderline', ol.c_orderline_id), dec(ol.qtyordered), ferry); } catch (ex) { return String(ex && ex.message || ex); }
      if (typeof res === 'string') return res;
      e = saveMrp(trx, trx.get('pp_mrp', row.pp_mrp_id), { s_resource_id: res || null }); if (e) return e;
    }
    trx.say('§LIBERO-MRP C_OrderLine line=' + ol.c_orderline_id + ' ' + f.ordertype + '/' + f.typemrp + ' qty=' + f.qty + (ex ? ' (updated ' + ex.pp_mrp_id + ')' : ' (new)'));
    return null;
  }
  // MPPMRP.C_Order :799-845
  function mrpCOrder(trx, o, old) {
    const dt = trx.get('c_doctype', o.c_doctypetarget_id), so = o.issotrx === 'Y';
    if (!((dt && dt.docsubtypeso === 'SO') || !so)) return null;
    if (released(o.docstatus) || !so) for (const l of trx.find('c_orderline', { c_order_id: o.c_order_id }, ['line'])) { const e = mrpCOrderLine(trx, l); if (e) return e; }
    if (!old || lc(old.docstatus) !== lc(o.docstatus) || lc(old.c_bpartner_id) !== lc(o.c_bpartner_id)) {
      for (const m of mrpQuery(trx, 'c_order', o)) {
        const ch = { c_order_id: o.c_order_id, c_bpartner_id: o.c_bpartner_id };
        if ((m.docstatus === 'CO' || m.docstatus === 'CL') && dec(m.qty).signum() === 0 && m.ordertype !== 'SOO') { /* :827-830 kept as is */ }
        else ch.docstatus = released(o.docstatus) ? 'IP' : 'DR';
        const e = saveMrp(trx, m, ch); if (e) return e;
      }
    }
    return null;
  }
  // MPPMRP.M_Requisition :1140-1150 / M_RequisitionLine :1154-1192 (setM_Requisition :718-730)
  function setMReq(f, r) { Object.assign(f, { m_requisition_id: r.m_requisition_id, ordertype: 'POR', typemrp: 'S', dateordered: r.datedoc, datepromised: r.daterequired, datestartschedule: r.datedoc, datefinishschedule: r.daterequired, m_warehouse_id: r.m_warehouse_id }); }
  function mrpReq(trx, r) { for (const m of mrpQuery(trx, 'm_requisition', r)) { const f = {}; setMReq(f, r); const e = saveMrp(trx, m, f); if (e) return e; } return null; }
  function mrpReqLine(trx, rl) {
    const ex = mrpQuery(trx, 'm_requisitionline', rl)[0], r = trx.get('m_requisition', rl.m_requisition_id), f = ex ? {} : { m_requisition_id: rl.m_requisition_id, m_requisitionline_id: rl.m_requisitionline_id };
    setMReq(f, r); Object.assign(f, { ad_org_id: rl.ad_org_id, name: 'MRP', description: rl.description == null ? null : rl.description, m_product_id: rl.m_product_id });
    let qty = dec(rl.qty).subtract(dec(rl.qtyordered));
    if (r.docstatus === 'CL') { f.docstatus = 'CO'; qty = dec(0); } else if (r.docstatus === 'VO') { f.docstatus = 'VO'; qty = dec(0); }
    else if (qty.signum() === 0) f.docstatus = 'CO'; else if (dec(rl.qtyordered).signum() > 0) f.docstatus = 'IP'; else f.docstatus = 'DR';
    f.qty = num(qty);
    const e = saveMrp(trx, ex || null, f); if (!e) trx.say('§LIBERO-MRP M_RequisitionLine line=' + rl.m_requisitionline_id + ' qty=' + f.qty + ' status=' + f.docstatus); return e;
  }
  // MPPMRP.M_Forecast :756-764 - setM_Forecast on every row, NOT saved upstream (named quirk: a forecast header change does not reach its MRP rows); M_ForecastLine :769-795
  function mrpForecast() { return null; }
  function mrpForecastLine(trx, fl) {
    const f0 = trx.get('m_forecast', fl.m_forecast_id), ex = mrpQuery(trx, 'm_forecastline', fl)[0];
    const f = ex ? {} : { m_forecastline_id: fl.m_forecastline_id };
    Object.assign(f, { ordertype: 'FCT', typemrp: 'D', m_forecast_id: f0.m_forecast_id, description: f0.description == null ? null : f0.description, name: 'MRP', ad_org_id: fl.ad_org_id, datepromised: fl.datepromised,
      datestartschedule: fl.datepromised, datefinishschedule: fl.datepromised, dateordered: fl.datepromised, m_warehouse_id: fl.m_warehouse_id, m_product_id: fl.m_product_id, qty: fl.qty, docstatus: 'IP' });
    return saveMrp(trx, ex || null, f);
  }
  // MPPMRP.deleteMRP :493-583 for the core tables (the PP_Order branches stay in mrpDeleteOrder / mrpDeleteBomLine)
  function mrpDeleteCore(trx, table, rec) {
    const w = { ad_client_id: rec.ad_client_id }; w[table + '_id'] = rec[table + '_id'];
    if (table === 'c_order' && rec.issotrx === 'Y') {
      if (trx.find('pp_mrp', w).some((m) => m.docstatus === 'DR' && idSet(m.m_requisition_id))) return 'DEFERRED: MPPMRP.deleteMRP voiding draft Requisitions generated by MRP is not ported - nothing was written';
      for (const m of trx.find('pp_mrp', w).filter((m) => m.ordertype === 'SOO')) { const e = saveMrp(trx, m, { c_order_id: null, c_orderline_id: null }); if (e) return e; }
    }
    if (table === 'c_orderline') { const mo = trx.find('pp_order', { c_orderline_id: rec.c_orderline_id })[0]; if (mo && mo.processed !== 'Y') { const r = ML.remove(trx, 'pp_order', mo); if (r && r.ok === false) return r.error; } }   // the generated MO
    trx.find('pp_mrp', w).filter((m) => m.docstatus === 'DR' || m.docstatus === 'VO').forEach((m) => trx.del('pp_mrp', m));
    if (table === 'c_order' && rec.issotrx === 'Y' && rec.docstatus === 'VO') trx.find('pp_mrp', w).filter((m) => m.ordertype === 'SOO').forEach((m) => trx.del('pp_mrp', m));
    trx.say('§LIBERO-MRP deleteMRP ' + table + '=' + rec[table + '_id']);
    return null;
  }
  // doHandleEvent :118-270 - the event switch: delete / void / inactive -> deleteMRP; else the per-table rule
  const isVoidedDoc = (trx, table, rec) => { const d = table === 'c_orderline' ? trx.get('c_order', rec.c_order_id) : (table === 'm_requisitionline' ? null : rec); return !!d && d.docstatus === 'VO'; };
  const coreHook = (table, timing) => (c, info) => {
    const trx = c && c.trx, rec = info && info.record; if (!trx || !rec) return null;
    const isDel = timing === 'BEFORE_DELETE', isNew = timing === 'AFTER_NEW', old = info.recordOld || null;
    if (isDel || isVoidedDoc(trx, table, rec) || rec.isactive === 'N') return mrpDeleteCore(trx, table, rec);
    const isChange = isNew || (timing === 'AFTER_CHANGE' && isChanged(table, rec, old, false));
    if (table === 'c_order') {
      if (isChange && rec.issotrx !== 'Y') return mrpCOrder(trx, rec, old);
      if (timing === 'AFTER_CHANGE' && rec.issotrx === 'Y' && (released(rec.docstatus) || isChanged(table, rec, old, false))) return mrpCOrder(trx, rec, old);
      return null;
    }
    if (!isChange) return null;
    if (table === 'c_orderline') { const o = trx.get('c_order', rec.c_order_id); return (o.issotrx !== 'Y' || released(o.docstatus)) ? mrpCOrderLine(trx, rec) : null; }
    if (table === 'm_requisition') return mrpReq(trx, rec);
    if (table === 'm_requisitionline') return mrpReqLine(trx, rec);
    if (table === 'm_forecast') return mrpForecast(trx, rec);
    if (table === 'm_forecastline') return mrpForecastLine(trx, rec);
    return null;
  };
  // MProduct PO_BEFORE_CHANGE :161-166 - the UOM of a product with MRP records cannot change
  const productUomGuard = (c, info) => { const trx = c && c.trx, rec = info && info.record, old = info && info.recordOld; if (!trx || !rec || !old) return null;
    return lc(rec.c_uom_id) !== lc(old.c_uom_id) && trx.find('pp_mrp', { m_product_id: rec.m_product_id }).length ? '@SaveUomError@' : null; };
  // M_InOut DOC_AFTER_COMPLETE :285-320 - a vendor receipt completes the subcontracting collector of its PO line (qtyOrdered >= qtyDelivered, upstream test kept); a customer shipment of a
  //   Make-to-Kit order (updateMPPOrder :376-445) is DEFERRED by name when such an order exists (none -> the Java returns early, so nothing to do)
  const inoutComplete = (c, info) => {
    const trx = c && c.trx, io = info && info.record; if (!trx || !io) return null;
    const lines = trx.find('m_inoutline', { m_inout_id: io.m_inout_id });
    if (io.issotrx === 'Y') {
      const mto = ctx.libero && ctx.libero.mto, cost = ctx.libero && ctx.libero.cost;
      for (const l of lines) if (idSet(l.c_orderline_id) || idSet(l.m_rmaline_id)) { if (!mto || !cost) return 'the Make-to-Kit chunks are not active';   // :287-293 updateMPPOrder per shipment line
        try { const e2 = mto.updateMPPOrder(trx, l, cost, orderDoc); if (e2) return e2; } catch (ex) { return String(ex && ex.message || ex); } }
      return null;
    }
    const cc = ctx.libero && ctx.libero.cost; if (!cc) return null;
    for (const l of lines) {
      for (const ol of trx.find('c_orderline', { c_orderline_id: l.c_orderline_id }).filter((x) => idSet(x.pp_cost_collector_id))) {
        if (dec(ol.qtyordered).compareTo(dec(ol.qtydelivered)) >= 0) {
          const col = trx.get('pp_cost_collector', ol.pp_cost_collector_id), st = cc.docActions.pp_cost_collector.completeIt(trx, col);
          trx.update('pp_cost_collector', trx.get('pp_cost_collector', col.pp_cost_collector_id), { docstatus: st, docaction: 'CL' });
          trx.say('§LIBERO-SUBCONTRACT-RECEIPT inout=' + io.m_inout_id + ' collector=' + col.pp_cost_collector_id + ' -> ' + st);
          return null;                                                                     // :312 return after the first collector
        }
      }
    }
    return null;
  };
  // ── MPPOrder DocAction (DocumentEngine contract: fn(trx, doc) -> status; the engine writes DocStatus) ─────────────────────────────────────────────────
  function reserveLine(trx, row) {          // MPPOrderBOMLine.reserveStock() called directly (prepareIt :640-648): no changed-column gate
    const rec = Object.assign({}, row), parent = trx.get('pp_order', rec.pp_order_id);
    const wh = parent ? Number(parent.m_warehouse_id || 0) : 0; if (wh !== 0 && wh !== Number(rec.m_warehouse_id || 0)) rec.m_warehouse_id = wh;
    const diff = dec(rec.qtyrequiered).subtract(dec(rec.qtyreserved)).subtract(dec(rec.qtydelivered)), p = trx.get('m_product', rec.m_product_id);
    if (diff.signum() !== 0 && isStocked(p)) rec.qtyreserved = num(dec(rec.qtyreserved).add(diff));
    const ch = {}; ['m_warehouse_id', 'qtyreserved'].forEach((c) => { if (lc(rec[c]) !== lc(row[c])) ch[c] = rec[c]; });
    if (Object.keys(ch).length) ML.po(trx, 'pp_order_bomline', row).set('m_warehouse_id', rec.m_warehouse_id).set('qtyreserved', rec.qtyreserved).save();
  }
  function orderLines(trx, orderId) { return trx.find('pp_order_bomline', { pp_order_id: orderId }, ['line']); }
  const orderDoc = {
    prepareIt(trx, doc) {                                                                   // :547-604
      const lines = orderLines(trx, doc.pp_order_id);
      if (!lines.length) { trx._msg = '@NoLines@'; return 'IN'; }
      if (Number(doc.c_doctype_id || 0) !== 0 && lines.some((l) => Number(l.m_warehouse_id || 0) !== Number(doc.m_warehouse_id || 0))) { trx._msg = '@CannotChangeDocType@'; return 'IN'; }
      const ch = {};
      if (['DR', 'IP', 'IN'].indexOf(doc.docstatus) >= 0 || Number(doc.c_doctype_id || 0) === 0) ch.c_doctype_id = doc.c_doctypetarget_id;
      const dt = trx.get('c_doctype', ch.c_doctype_id || doc.c_doctype_id);
      if (!dt || dt.docbasetype !== 'MQO') {                                               // ManufacturingOrder, MaintenanceOrder (a Quality Order does nothing)
        lines.forEach((l) => reserveLine(trx, l));
        const rec = Object.assign({}, doc, ch), e = orderStock(trx, rec); if (e) { trx._msg = e; return 'IN'; }
        if (lc(rec.qtyreserved) !== lc(doc.qtyreserved)) ch.qtyreserved = rec.qtyreserved;
      }
      if (Object.keys(ch).length) trx.update('pp_order', doc, ch);
      return 'IP';
    },
    approveIt(trx, doc) { trx.update('pp_order', doc, { isapproved: 'Y' }); return true; },   // :659-668 (non-quality)
    rejectIt(trx, doc) { trx.update('pp_order', doc, { isapproved: 'N' }); return true; },
    completeIt(trx, doc) {                                                                  // :686-730
      if (doc.docaction === 'PR') return 'IP';                                             // "Just prepare"
      const cur = trx.get('pp_order', doc.pp_order_id);
      if (cur.isapproved !== 'Y') orderDoc.approveIt(trx, cur);
      const e = createStandardCosts(trx, trx.get('pp_order', doc.pp_order_id)); if (e) { trx._msg = e; return 'IN'; }
      autoReportActivities(trx, trx.get('pp_order', doc.pp_order_id));                    // :1455-1491 (called from completeIt :715)
      trx.update('pp_order', trx.get('pp_order', doc.pp_order_id), { docaction: 'CL' });
      return 'CO';
    },
    // ── slice 7 (prompts/mfg/LIBERO_ORDER_END_SLICE7_SPEC.md): void / re-activate / reverse-correct, MPPOrder.java :745-790, :852-870 ──
    voidIt(trx, doc) {
      const o = trx.get('pp_order', doc.pp_order_id);
      let e = ML.fire(trx, 'BEFORE_VOID', 'pp_order', o); if (e) { trx._msg = e; return false; }
      if (SOURCE.voidGuard && isDelivered(o)) throw new Error('Cannot void this document because exist transactions');
      for (const line of orderLines(trx, o.pp_order_id)) {                                  // :754-763
        const old = dec(line.qtyrequiered);
        if (old.signum() !== 0) { const po = ML.po(trx, 'pp_order_bomline', line); po.set('description', addDesc(line.description, msgT(trx, '@Voided@ @QtyRequired@ : (' + old.toString() + ')'))).set('qtyrequiered', 0); if (!po.save()) throw new Error(po.error); }
      }
      if (SOURCE.voidNodes) voidActivities(trx, o);                                         // :765 getMPPOrderWorkflow().voidActivities()
      let cur = trx.get('pp_order', o.pp_order_id), old = dec(cur.qtyordered);
      if (old.signum() !== 0) {                                                             // :767-775
        const po = ML.po(trx, 'pp_order', cur); po.set('description', addDesc(cur.description, msgT(trx, '@Voided@ @QtyOrdered@ : (' + old.toString() + ')'))).set('qtyordered', 0).set('qtyentered', 0); if (!po.save()) throw new Error(po.error);
      }
      cur = trx.get('pp_order', o.pp_order_id); const rec = Object.assign({}, cur);
      e = orderStock(trx, rec); if (e) throw new Error(e);                                  // :777 (a no-op after the QtyOrdered save above already ran orderStock in beforeSave :425-430, kept as written) "Clear Ordered Quantities"
      if (lc(rec.qtyreserved) !== lc(cur.qtyreserved)) ML.po(trx, 'pp_order', cur).set('qtyreserved', rec.qtyreserved).save();
      orderLines(trx, o.pp_order_id).forEach((l) => reserveLine(trx, l));                   // :778 "Clear Reservations"
      e = ML.fire(trx, 'AFTER_VOID', 'pp_order', trx.get('pp_order', o.pp_order_id)); if (e) { trx._msg = e; return false; }
      trx.update('pp_order', trx.get('pp_order', o.pp_order_id), { docstatus: 'VO', docaction: '--' });   // DocumentEngine.voidIt -> STATUS_Voided; :785 setDocAction(None)
      return true;
    },
    reverseCorrectIt(trx, doc) { return orderDoc.voidIt(trx, doc); },                     // :852-856
    reverseAccrualIt() { return false; },                                                  // :858-862
    reActivateIt(trx, doc) {                                                               // :864-875
      const o = trx.get('pp_order', doc.pp_order_id);
      const e = ML.fire(trx, 'AFTER_REACTIVATE', 'pp_order', o); if (e) { trx._msg = e; return false; }
      if (isDelivered(o)) throw new Error('Cannot re activate this document because exist transactions');
      trx.update('pp_order', o, { docaction: 'CO', processed: 'N', docstatus: 'IP' });     // DocumentEngine.reActivateIt -> STATUS_InProgress
      return true;
    },
    closeIt(trx, doc) {                                                                    // :792-850
      const cost = ctx.libero && ctx.libero.cost; if (!cost) throw new Error('the cost chunk is not active (collector entry points unavailable)');
      let o = trx.get('pp_order', doc.pp_order_id), e = ML.fire(trx, 'BEFORE_CLOSE', 'pp_order', o); if (e) { trx._msg = e; return false; }
      if (o.docstatus === 'CL') return true;
      if (o.docstatus !== 'CO') { const st = orderDoc.completeIt(trx, o); trx.update('pp_order', trx.get('pp_order', o.pp_order_id), { docstatus: st, docaction: '--' }); }   // :803-807
      o = trx.get('pp_order', o.pp_order_id);
      if (!isDelivered(o)) throw new Error('Cannot close this document because do not exist transactions');
      const when = o.updated || (trx.env && trx.env.now) || null;                            // getUpdated()
      if (SOURCE.closeVariances) createVariances(trx, o, cost, when);                        // :816
      for (const line of orderLines(trx, o.pp_order_id)) {                                   // :818-827
        const old = dec(line.qtyrequiered);
        if (old.compareTo(dec(line.qtydelivered)) !== 0) { const po = ML.po(trx, 'pp_order_bomline', line); po.set('qtyrequiered', line.qtydelivered).set('description', addDesc(line.description, msgT(trx, '@closed@ @QtyRequired@ (' + old.toString() + ')'))); if (!po.save()) throw new Error(po.error); }
      }
      if (SOURCE.closeActivities) cost.closeActivities(trx, trx.get('pp_order', o.pp_order_id), 0, when, false);   // :830-831 closeActivities(lastNode, getUpdated(), false)
      let cur = trx.get('pp_order', o.pp_order_id); const oldQ = dec(cur.qtyordered);
      if (oldQ.signum() !== 0) { const po = ML.po(trx, 'pp_order', cur); po.set('description', addDesc(cur.description, msgT(trx, '@closed@ @QtyOrdered@ : (' + oldQ.toString() + ')'))).set('qtyordered', cur.qtydelivered); if (!po.save()) throw new Error(po.error); }   // :833-839
      cur = trx.get('pp_order', o.pp_order_id); const rec = Object.assign({}, cur);
      e = orderStock(trx, rec); if (e) throw new Error(e);                                   // :841 "Clear Ordered Quantities"
      if (lc(rec.qtyreserved) !== lc(cur.qtyreserved)) ML.po(trx, 'pp_order', cur).set('qtyreserved', rec.qtyreserved).save();
      orderLines(trx, o.pp_order_id).forEach((l) => reserveLine(trx, l));                    // :842 "Clear Reservations"
      trx.update('pp_order', trx.get('pp_order', o.pp_order_id), { docstatus: 'CL', docaction: '--' });   // :844-846
      e = ML.fire(trx, 'AFTER_CLOSE', 'pp_order', trx.get('pp_order', o.pp_order_id)); if (e) { trx._msg = e; return false; }
      return true;
    },
    getSummary(trx, doc) { return 'Manufacturing Order ' + (doc && doc.documentno); }
  };
  // MPPOrderWorkflow.getNodesInOrder :311-344 + addNodesSF :352-385 (first node, then its transitions sibling-first, then any node without a transition)
  // MPPOrder.autoReportActivities :1455-1491 - a MILESTONE that is subcontracting or the routing's start node is reported at once (Activity Control, QtyToDeliver, no duration, DateUpdated).
  //   getNodes() has no ORDER BY in the Java (the DB's order): pp_order_node_id ascending here. A refusal of the collector (subcontracting createPO, the milestone quirk) refuses the order's completion.
  function autoReportActivities(trx, o) {
    const wf = trx.find('pp_order_workflow', { pp_order_id: o.pp_order_id })[0]; if (!wf) return;
    const nodes = trx.find('pp_order_node', { pp_order_workflow_id: wf.pp_order_workflow_id }).filter((n) => active(n) && (Number(n.ad_client_id || 0) === 0 || Number(n.ad_client_id) === Number(o.ad_client_id))).sort((a, b) => Number(a.pp_order_node_id) - Number(b.pp_order_node_id));
    const cost = nodes.some((n) => n.ismilestone === 'Y') ? libCost() : null;
    for (const n of nodes) {
      if (n.ismilestone !== 'Y' || !(n.issubcontracting === 'Y' || Number(n.pp_order_node_id) === Number(wf.pp_order_node_id))) continue;
      const fresh = trx.get('pp_order_node', n.pp_order_node_id);
      const dl = defaultLocator(trx, o.m_warehouse_id);   // MPPOrder.getM_Locator_ID :1356-1360 = the warehouse's default locator
      cost.createCollector(trx, o, { type: '160', docTypeId: cost.mccDocType(trx), locatorId: dl ? dl.m_locator_id : 0, asiId: o.m_attributesetinstance_id || 0, resourceId: o.s_resource_id, bomLineId: 0, nodeId: n.pp_order_node_id, productId: o.m_product_id,
        movementDate: o.updated || (trx.env && trx.env.now) || null, qty: dec(fresh.qtyrequiered).subtract(dec(fresh.qtydelivered)), scrap: 0, reject: 0, durationSetup: 0, duration: 0 });
    }
  }
  const libCost = () => { const c = ctx.libero && ctx.libero.cost; if (!c) throw new Error('the cost chunk is not active (collector entry points unavailable)'); return c; };
  const nodesInOrder = (trx, o) => libCost().nodesInOrder(trx, o);   // MPPOrderWorkflow.getNodesInOrder - ONE implementation, in libero_cost.mjs

  // MPPOrder.createVariances :1578-1595 + createUsageVariance(line) :1597-1646 + createUsageVariance(node) :1648-1695
  function createVariances(trx, o, cost, when) {
    const dt = cost.mccDocType(trx), sumCC = (where, col) => trx.find('pp_cost_collector', where).filter((c) => c.docstatus === 'CO' || c.docstatus === 'CL').reduce((a, c) => a.add(dec(c[col])), dec(0));
    for (const l of orderLines(trx, o.pp_order_id)) {
      if (dec(l.qtybatch).signum() === 0 && dec(l.qtybom).signum() === 0) continue;       // a method variance, not a usage variance
      const prev = sumCC({ pp_order_bomline_id: l.pp_order_bomline_id, pp_order_id: o.pp_order_id, costcollectortype: '120' }, 'movementqty');
      const v = dec(l.qtyrequiered).subtract(dec(l.qtydelivered)).subtract(prev); if (v.signum() === 0) continue;
      let loc = Number(l.m_locator_id || 0); if (!(loc > 0)) { const d = defaultLocator(trx, o.m_warehouse_id); loc = d ? d.m_locator_id : 0; }
      cost.createCollector(trx, o, { type: '120', docTypeId: dt, locatorId: loc, asiId: l.m_attributesetinstance_id || 0, resourceId: o.s_resource_id, bomLineId: l.pp_order_bomline_id, nodeId: 0, productId: l.m_product_id, movementDate: when, qty: v, scrap: 0, reject: 0, durationSetup: 0, duration: 0 });
    }
    for (const n of nodesInOrder(trx, o)) {
      const sReal = Number(n.setuptimereal || 0), dReal = Number(n.durationreal || 0);
      if (sReal === 0 && dReal === 0) continue;                                           // nothing reported: auto-reported on close
      const prevS = sumCC({ pp_order_node_id: n.pp_order_node_id, pp_order_id: o.pp_order_id, costcollectortype: '120' }, 'setuptimereal').toString(), prevD = sumCC({ pp_order_node_id: n.pp_order_node_id, pp_order_id: o.pp_order_id, costcollectortype: '120' }, 'durationreal').toString();
      const sVar = Number(n.setuptimerequiered || 0) - sReal - Number(prevS), dVar = Number(n.durationrequiered || 0) - dReal - Number(prevD), qtyOpen = dec(n.qtyrequiered).subtract(dec(n.qtydelivered));
      if (qtyOpen.signum() === 0 && sVar === 0 && dVar === 0) continue;
      const d = defaultLocator(trx, o.m_warehouse_id);
      cost.createCollector(trx, o, { type: '120', docTypeId: dt, locatorId: d ? d.m_locator_id : 0, asiId: o.m_attributesetinstance_id || 0, resourceId: n.s_resource_id, bomLineId: 0, nodeId: n.pp_order_node_id, productId: o.m_product_id, movementDate: when, qty: qtyOpen, scrap: 0, reject: 0, durationSetup: sVar, duration: dVar });
    }
  }

  // Msg.parseTranslation: @token@ -> AD_Message.MsgText, else AD_Element.Name, else the token itself (Msg.translate :740-742)
  function msgT(trx, text) {
    return String(text).replace(/@([^@]+)@/g, (m, t) => { const am = trx.find('ad_message', { value: t })[0]; if (am && am.msgtext) return am.msgtext; const ae = trx.find('ad_element', { columnname: t })[0]; return ae ? ae.name : t; });
  }
  const addDesc = (cur, add) => (cur == null || cur === '' ? add : cur + ' | ' + add);
  // MPPOrderWorkflow.voidActivities :647-658 + MPPOrderNode.voidIt :404-425 (an already voided node is skipped inside voidIt)
  function voidActivities(trx, o) {
    const wf = trx.find('pp_order_workflow', { pp_order_id: o.pp_order_id })[0]; if (!wf) return;
    for (const n of trx.find('pp_order_node', { pp_order_workflow_id: wf.pp_order_workflow_id }).filter((x) => active(x) && (Number(x.ad_client_id || 0) === 0 || Number(x.ad_client_id) === Number(o.ad_client_id)))) {
      const old = dec(n.qtyrequiered); if (old.signum() === 0) continue;
      const po = ML.po(trx, 'pp_order_node', n); const tag = msgT(trx, '@Voided@') + ' (' + old.toString() + ')';
      po.set('description', addDesc(n.description, tag));                                   // voidActivities addDescription, then voidIt adds the same tag once more when not yet voided
      if (n.docstatus !== 'VO') { po.set('description', addDesc(addDesc(n.description, tag), tag)); po.set('docstatus', 'VO').set('docaction', '--').set('qtyrequiered', 0).set('setuptimerequiered', 0).set('durationrequiered', 0); }
      if (!po.save()) throw new Error(po.error);
    }
  }
  // MPPOrder.createStandardCosts :1495-1580 - the standard-cost snapshot (PP_Order_Cost) of the finished product, every BOM-line product and every routing resource product
  function costDim(trx, product, as, org, asi) { const lvl = globalThis.ModelCost.costingLevel(trx, product, as); return { org: lvl === 'C' || lvl === 'B' ? 0 : org, asi: lvl === 'C' || lvl === 'O' ? 0 : asi }; }   // CostDimension.updateForProduct
  function createStandardCosts(trx, order) {
    const as = globalThis.ModelMaster.clientAcctSchemas(trx, order.ad_client_id)[0]; if (!as) return 'no accounting schema for client ' + order.ad_client_id;
    const done = {};
    const add = (productId, org, asi) => {
      if (done[productId]) return; done[productId] = 1;
      const product = trx.get('m_product', productId), d = costDim(trx, product, as, Number(org || 0), Number(asi || 0));
      trx.find('m_cost', { ad_client_id: order.ad_client_id, ad_org_id: d.org, m_product_id: productId, m_attributesetinstance_id: d.asi, c_acctschema_id: as.c_acctschema_id, m_costtype_id: as.m_costtype_id }, ['m_costelement_id']).forEach((c) => {
        const oc = ML.newRecord(trx, 'pp_order_cost', { ad_client_id: c.ad_client_id, ad_org_id: c.ad_org_id, pp_order_id: order.pp_order_id, c_acctschema_id: c.c_acctschema_id, m_costtype_id: c.m_costtype_id,
          cumulatedamt: c.cumulatedamt, cumulatedqty: c.cumulatedqty, currentcostprice: c.currentcostprice, currentcostpricell: c.currentcostpricell, m_product_id: c.m_product_id, m_attributesetinstance_id: c.m_attributesetinstance_id, m_costelement_id: c.m_costelement_id });
        if (!oc.save()) throw new Error(oc.error);
      });
    };
    try {
      add(order.m_product_id, order.ad_org_id, order.m_attributesetinstance_id);
      orderLines(trx, order.pp_order_id).forEach((l) => add(l.m_product_id, l.ad_org_id, l.m_attributesetinstance_id));
      const wf = trx.find('pp_order_workflow', { pp_order_id: order.pp_order_id })[0];
      if (wf) trx.find('pp_order_node', { pp_order_workflow_id: wf.pp_order_workflow_id }).filter(active).sort((a, b) => Number(a.pp_order_node_id) - Number(b.pp_order_node_id)).forEach((n) => {
        if (!(idSet(n.s_resource_id))) return;
        const rp = trx.find('m_product', { s_resource_id: n.s_resource_id })[0]; if (!rp) throw new Error('no product for resource ' + n.s_resource_id + ' (MProduct.forS_Resource_ID)');
        add(rp.m_product_id, n.ad_org_id, 0);
      });
    } catch (e) { return e.message; }
    return null;
  }

  return {
    docActions: { pp_order: orderDoc }, createStandardCosts,
    // the constructors' setDefault() (new M..(ctx, 0)): MPPOrder.java:1419-1438 and MPPOrderBOMLine.java:492-501. Without them a new row carried NULL in columns the legacy DATABASE declares NOT NULL
    //   (PP_Order.Line, PP_Order_BOMLine.QtyDelivered ...) and the NOT NULL rule refuses it (bim-ootb prompts/CAPEX_DASHBOARD.md §5.73). setDescription("") stores NULL (PO writes an empty string as NULL);
    //   setC_DocTypeTarget_ID(DocBaseType) is a lookup, not a constant: not here (the column has a physical DEFAULT).
    models: { pp_order: { initialDefaults: { line: 10, priorityrule: '5', qtydelivered: 0, qtyreject: 0, qtyscrap: 0, isselected: 'N', issotrx: 'N', isapproved: 'N', isprinted: 'N', docstatus: 'DR', docaction: 'PR' },
        beforeSave: orderBeforeSave, afterSave: orderAfterSave, beforeDelete: orderBeforeDelete },
      pp_order_bomline: { initialDefaults: { qtydelivered: 0, qtypost: 0, qtyreject: 0, qtyrequiered: 0, qtyreserved: 0, qtyscrap: 0 }, beforeSave: bomLineBeforeSave } },
    validators: [
      ['pp_order', 'AFTER_NEW', 'Libero.MPPMRP.PP_Order', validator('pp_order', mrpPPOrder)],
      ['pp_order', 'AFTER_CHANGE', 'Libero.MPPMRP.PP_Order', validator('pp_order', mrpPPOrder)],
      ['pp_order_bomline', 'AFTER_NEW', 'Libero.MPPMRP.PP_Order_BOMLine', validator('pp_order_bomline', mrpBomLine)],
      ['pp_order_bomline', 'AFTER_CHANGE', 'Libero.MPPMRP.PP_Order_BOMLine', validator('pp_order_bomline', mrpBomLine)],
      ['pp_order', 'BEFORE_DELETE', 'Libero.MPPMRP.deleteMRP', (c, info) => (c && c.trx && info && info.record ? mrpDeleteOrder(c.trx, info.record) : null)],
      ['pp_order_bomline', 'BEFORE_DELETE', 'Libero.MPPMRP.deleteMRP', (c, info) => (c && c.trx && info && info.record ? mrpDeleteBomLine(c.trx, info.record) : null)],
      ...['c_order', 'c_orderline', 'm_requisition', 'm_requisitionline', 'm_forecast', 'm_forecastline'].flatMap((t) => ['AFTER_NEW', 'AFTER_CHANGE', 'BEFORE_DELETE'].map((tm) => [t, tm, 'Libero.MFG_Validator.' + t, coreHook(t, tm)])),
      ['m_product', 'BEFORE_CHANGE', 'Libero.MFG_Validator.m_product', productUomGuard],
      ['m_inout', 'AFTER_COMPLETE', 'Libero.MFG_Validator.m_inout', inoutComplete]
    ]
  };
}

// hot chunk contract (plugin_registry): activate registers the SYNC hooks before the bundle reports ACTIVE; the scope facades undo everything on stop.
export async function activate(ctx) {
  const m = create(ctx);
  Object.keys(m.models).forEach((t) => ctx.docAction.registerModel(t, m.models[t]));
  Object.keys(m.docActions || {}).forEach((t) => ctx.docAction.registerDocAction(t, m.docActions[t]));
  // the document-action FSM entry (ad_docfsm DOC_FAMILY) of AD_Table PP_Order 53027: prepare/complete are ported; void/close/reverse/re-activate are DEFERRED (MPPOrder.voidIt/closeIt/reActivateIt), so no Void arm is offered (vo: {}).
  if (ctx.docFsm) ctx.docFsm.register(53027, { name: 'PP_Order', reActivate: true, rc: true, ra: false, vo: { DR: 'VO', IP: 'VO', IN: 'VO', AP: 'VO', NA: 'VO' } });
  m.validators.forEach((v) => ctx.modelval.registerValidator(v[0], v[1], v[2], v[3]));
  // Doc_PPOrder (Libero, via MFG_DocFactory :46-70): loadDocumentDetails returns STATUS_Posted as p_Error, so Doc.post returns before any fact (Doc.java:611-613) and Posted is saved E (the same Java line as
  //   Doc_DDOrder, whose E is measured on the pilot, SQLiteIDEMPIERE §G6-n.5; the pilot holds no completed PP_Order to measure) - registered so model_post's
  //   "Doc Class invalid" rule (DefaultDocumentFactory) finds a class for PP_Order while the bundle is active
  if (ctx.docClass) ctx.docClass.register('pp_order', { createFacts(trx, doc, as, F) { F.loadError = 'P'; return false; }, basis: 'pp_order' });
}
export async function deactivate() {}
