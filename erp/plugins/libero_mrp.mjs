// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only  (ported from org.idempiere.mfg / Libero, GPLv2; file:line cites are into pshepetko/org.idempiere.mfg @ b2adfea0, src/org/libero/process/MRP.java unless named)
// ⚠ DO NOT REMOVE — libero_mrp.mjs: HOT chunk of the Libero bundle = "Calculate Material Plan" (AD_Process 53016, org.libero.process.MRP). Spec: prompts/mfg/LIBERO_MRP_SPEC.md.
//   Witness W-LIBERO-MRP = erp/tests/witness_libero_mrp.js (READ THE LOG: §LMRP lines; the legacy oracle = bim-compiler scripts/film_cw/sequel/legacy/mrp_gw1_legacy.json).
//   Pure: Today = env.now (the Java's wall clock at construction, :101), no random. Anything not ported is named in DEFERRED and refused or logged, never silent.
//   WHY RV_PP_MRP IS READ IN JS: legacy reads the view through the process trx, so it sees the planned MOs and MRP rows THIS run made (level 1 is their BOM-line demand). The twin's
//   trx.q reads committed rows only; trx.find sees the run's own rows. So the view (seed patches/ad_seed.db.sql: pp_mrp JOIN m_product LEFT JOIN pp_product_planning WHERE qty<>0,
//   UNION the 'STK' safety-stock rows) is evaluated here over trx.find, with the UNION's de-duplication.
export const MRP_CLASS = 'org.libero.process.MRP';
export const DEFERRED = [
  'DRP: createDDOrder :898-1044 + DRP-001/010/020/030/060 notes - a run with IsRequiredDRP=Y is REFUSED, nothing written',
  'commitEx :312/:320/:328/:342/:1043/:1100/:1173/:1235 - a no-op in the one-Trx host (§PROC-UNPORTED, as ImportGLJournal (d)); differs only when a later org/warehouse throws after an earlier one committed',
  'deleteMRP :307-343 deletes Draft requisitions with deleteEx(true); their lines and MRP rows go by the DATABASE cascade in legacy - emulated here by deleting the lines and the rows first (named)',
  'MPPMRP.getDocumentNo :1486-1489 reads OUTSIDE the trx (null trxName): documentno() of a row this run made is null in legacy too - read here from committed rows only',
  'BigDecimal scale of values read from PG numeric columns (e.g. Order_Min "100.000000000000") is not carried by the twin store: note texts print "100" - named, measured against GW1'
];

export function create(ctx) {
  const ML = ctx.docAction, D = ML.D, N = ML.N;
  const Z = D(0), HUNDRED = D(100);
  const dec = (v) => (v == null || v === '' ? Z : D(v));
  const idSet = (v) => v != null && v !== '' && Number(v) !== 0;
  const ts = (v) => (v == null ? null : String(v).replace('T', ' ').slice(0, 19));
  const day0 = (v) => String(v).slice(0, 10) + ' 00:00:00';
  function addDays(v, n) {   // TimeUtil.addDays: the DAY (time cut) + n days
    const d = new Date(String(v).slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + Number(n || 0)); return d.toISOString().slice(0, 10) + ' 00:00:00';
  }
  const cmp = (a, b) => (ts(a) < ts(b) ? -1 : ts(a) > ts(b) ? 1 : 0);
  const MTO = () => (ctx.libero && ctx.libero.mto) || null;

  // ── RV_PP_MRP over the trx (see header) ──
  function rvDemand(trx, st, org, wh, level) {
    const prodCache = {}, prod = (id) => prodCache[id] || (prodCache[id] = trx.get('m_product', id));
    const plans = (pid) => trx.find('pp_product_planning', { m_product_id: pid, m_warehouse_id: wh });
    const out = [], seen = {};
    const push = (r, ismps) => { const k = [r.pp_mrp_id, r.m_product_id, r.qty, r.datepromised, r.ordertype, ismps].join('|'); if (!seen[k]) { seen[k] = 1; out.push(r); } };
    trx.find('pp_mrp', { ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh, typemrp: 'D' }).forEach((m) => {
      if (dec(m.qty).signum() === 0) return;
      const p = prod(m.m_product_id); if (!p) return;
      if (Number(p.lowlevel || 0) !== level || cmp(m.datepromised, st.horizon) > 0) return;
      const pl = plans(m.m_product_id); (pl.length ? pl : [{ ismps: null }]).forEach((x) => push(m, x.ismps));   // LEFT JOIN: one row per planning row (UNION keeps distinct IsMPS)
    });
    trx.find('pp_product_planning', { ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh }).forEach((pp) => {   // the 'STK' rows: safety stock above on hand
      const p = prod(pp.m_product_id); if (!p || Number(p.lowlevel || 0) !== level) return;
      const oh = qtyOnHand(trx, wh, pp.m_product_id), ss = dec(pp.safetystock);
      if (oh.compareTo(ss) < 0 && cmp(st.today, st.horizon) <= 0) push({ pp_mrp_id: 0, m_product_id: pp.m_product_id, qty: N(ss.subtract(oh)), datepromised: st.today, typemrp: 'D', ordertype: 'STK', datestartschedule: st.today }, pp.ismps);
    });
    return out.sort((a, b) => Number(a.m_product_id) - Number(b.m_product_id) || cmp(a.datepromised, b.datepromised));   // ORDER BY M_Product_ID, DatePromised
  }
  function qtyOnHand(trx, wh, pid) {   // MPPMRP.getQtyOnHand :1214-1219 = COALESCE(bomQtyOnHand(M_Product_ID, wh, 0), 0)
    const r = trx.q('SELECT COALESCE(bomqtyonhand(?,?,0),0) AS q', [pid, wh])[0]; return dec(r ? r.q : 0);
  }
  function msgText(trx, value) {   // MMessage.get + Msg.getMsg: MsgText, and MsgTip after a blank line when there is one
    const m = trx.find('ad_message', { value })[0]; if (!m) return { id: 0, text: value };
    return { id: m.ad_message_id, text: (m.msgtext || '') + (m.msgtip ? ' \n\n' + m.msgtip : '') };   // Msg.java:232 MsgText + " " + SEPARATOR(NL NL) + MsgTip
  }
  function tr(trx, col) { const e = trx.find('ad_element', { columnname: col })[0]; return e && e.name ? e.name : col; }   // Msg.translate(ctx, ColumnName)
  const bdStr = (v) => (v == null ? '0.0' : (typeof v === 'object' ? v.toString() : String(v)));   // Env.ZERO prints "0.0" (BigDecimal.valueOf(0.0))

  // ── createMRPNote :1187-1238 ──
  function note(trx, st, code, org, mrpId, product, documentNo, qty, comment) {
    let m = msgText(trx, code); if (!m.id) m = msgText(trx, 'MRP-999');
    let text = m.text;
    if (documentNo != null && String(documentNo).trim() !== '') text += ' ' + tr(trx, 'DocumentNo') + ':' + documentNo;
    text += ' ' + tr(trx, 'QtyPlan') + ':' + bdStr(qty);
    if (comment != null && String(comment).trim() !== '') text += ' ' + comment;
    const f = { ad_client_id: st.client, ad_org_id: org, ad_message_id: m.id, ad_user_id: st.pp ? st.pp.planner_id || 0 : 0, ad_table_id: st.mrpTableId, record_id: mrpId || 0,
      reference: product ? product.value + ' ' + product.name : '', textmsg: text, processed: 'N' };
    const r = ML.save(trx, 'ad_note', null, ML.newPO(trx, 'ad_note', f)); if (!r.ok) throw new Error('SaveError ad_note: ' + r.error);
    st.countMsg++; trx.say('§LMRP-NOTE ' + code + ' rec=' + (mrpId || 0) + ' ref=' + f.reference + ' | ' + text.replace(/\s+/g, ' ').slice(0, 160));
  }
  // ── getDocType :1447-1475 ──
  function docType(trx, st, base, org) {
    const ds = trx.find('c_doctype', { ad_client_id: st.client, docbasetype: base }).filter((d) => d.isactive !== 'N').sort((a, b) => (b.isdefault === 'Y') - (a.isdefault === 'Y') || Number(a.c_doctype_id) - Number(b.c_doctype_id));
    if (!ds.length) throw new Error('Not found default document type for docbasetype ' + base);
    const own = ds.find((d) => Number(d.ad_org_id) === Number(org)); return Number((own || ds[0]).c_doctype_id);
  }
  // ── getProductPlanning :613-698 ──
  function productPlanning(trx, st, org, res, wh, product) {
    const pp = MTO() && MTO().planningFind(trx, org, wh, res, product.m_product_id); if (!pp) return null;
    const p2 = Object.assign({}, pp);                                                                 // copyValues into a new unsaved row
    p2.isrequireddrp = st.drp ? 'Y' : 'N';
    if (!idSet(p2.pp_product_bom_id) && product.isbom === 'Y') { const b = trx.find('pp_product_bom', { value: product.value, m_product_id: product.m_product_id, ad_client_id: st.client })[0]; p2.pp_product_bom_id = b ? b.pp_product_bom_id : 0; }   // getBOMSearchKey :141-147
    if (!idSet(p2.ad_workflow_id) && product.isbom === 'Y') { const w = trx.find('ad_workflow', { value: product.value, ad_client_id: st.client })[0]; p2.ad_workflow_id = w ? w.ad_workflow_id : 0; }   // MWorkflow.getWorkflowSearchKey :946-952
    if (!idSet(p2.planner_id)) p2.planner_id = st.user;
    if (!idSet(p2.m_warehouse_id)) p2.m_warehouse_id = wh;
    if (!idSet(p2.s_resource_id)) p2.s_resource_id = res;
    if (p2.order_policy == null) p2.order_policy = 'LFL';
    if (!st.drp && product.ispurchased === 'Y') {                                                     // Find Vendor :665-689
      const pos = trx.find('m_product_po', { m_product_id: product.m_product_id }).filter((x) => x.isactive !== 'N').sort((a, b) => (b.iscurrentvendor === 'Y') - (a.iscurrentvendor === 'Y'));
      const v = pos.find((x) => x.iscurrentvendor === 'Y' && idSet(x.c_bpartner_id));
      if (v) Object.assign(p2, { deliverytime_promised: Number(v.deliverytime_promised || 0), order_min: v.order_min, order_max: 0, order_pack: v.order_pack, c_bpartner_id: v.c_bpartner_id });
      else { note(trx, st, 'MRP-130', org, 0, product, null, null, null); p2.iscreateplan = 'N'; }
    }
    return p2;
  }
  // ── setProduct :566-611 ──
  function setProduct(trx, st, org, res, wh, product) {
    st.promisedTo = null; st.promisedFrom = null;
    st.pp = productPlanning(trx, st, org, res, wh, product);
    if (!st.pp) { note(trx, st, 'MRP-120', org, 0, product, null, null, null); return; }
    if (dec(st.pp.timefence).signum() > 0) st.timeFence = addDays(st.today, Number(st.pp.timefence));   // never reset (spec item 4)
    st.onHand = qtyOnHand(trx, st.pp.m_warehouse_id, st.pp.m_product_id);
    if (st.onHand.signum() < 0) note(trx, st, 'MRP-140', org, 0, product, null, st.onHand, tr(trx, 'QtyOnHand') + ': ' + st.onHand.toString());
    const ss = dec(st.pp.safetystock);
    if (ss.signum() > 0 && ss.compareTo(st.onHand) > 0) note(trx, st, 'MRP-001', org, 0, product, null, st.onHand, tr(trx, 'QtyOnHand') + ': ' + st.onHand.toString() + ' ' + tr(trx, 'SafetyStock') + ': ' + bdStr(st.pp.safetystock));
  }
  const released = (m) => m.docstatus === 'IP' || m.docstatus === 'CO';   // MPPMRP.isReleased :743-750
  // ── getNetRequirements :1304-1445 ──
  function netRequirements(trx, st, org, wh, product, demandDate) {
    let net = st.onHand.subtract(st.gross);
    const docNo = (m) => { const r = trx.q('SELECT documentno(?) AS d', [m.pp_mrp_id])[0]; return r ? r.d : null; };
    const sup = trx.find('pp_mrp', { ad_client_id: st.client, ad_org_id: org, m_product_id: product.m_product_id, m_warehouse_id: wh, typemrp: 'S' })
      .filter((m) => ['CO', 'IP', 'DR'].indexOf(m.docstatus) >= 0 && dec(m.qty).signum() !== 0 && m.isavailable === 'Y')
      .sort((a, b) => (a.datestartschedule == null) - (b.datestartschedule == null) || cmp(a.datestartschedule, b.datestartschedule));   // ORDER BY DateStartSchedule (NULLS LAST, PG)
    for (const m of sup) {
      if (released(m)) st.sched = st.sched.add(dec(m.qty));
      if (demandDate != null) {
        const short = net.negate().signum() > 0, c1 = () => tr(trx, 'DateStartSchedule') + ':' + ts(m.datestartschedule) + ' ' + tr(trx, 'DatePromised') + ':' + ts(demandDate), c2 = () => tr(trx, 'DatePromised') + ':' + ts(m.datepromised);
        const mn = (code, c) => note(trx, st, code, m.ad_org_id, m.pp_mrp_id, product, docNo(m), m.qty, c);
        if (released(m) && short && m.datestartschedule != null && cmp(m.datestartschedule, demandDate) < 0) mn('MRP-030', c1());
        if (released(m) && short && m.datestartschedule != null && cmp(m.datestartschedule, demandDate) > 0) mn('MRP-040', c1());
        if (!released(m) && short && m.datestartschedule != null && cmp(m.datepromised, st.today) >= 0) mn('MRP-060', c2());
        if (!released(m) && short && m.datestartschedule != null && cmp(m.datepromised, st.today) < 0) mn('MRP-070', c2());
        if (released(m) && m.datestartschedule != null && cmp(m.datepromised, st.today) < 0) mn('MRP-110', c2());
        ML.saveEx(trx, 'pp_mrp', m, { isavailable: 'N' });
        net = net.add(dec(m.qty));
        if (net.signum() >= 0) return net;
      } else {
        if (released(m) && st.sched.signum() > 0) note(trx, st, 'MRP-050', m.ad_org_id, m.pp_mrp_id, product, docNo(m), m.qty, tr(trx, 'DatePromised') + ':' + ts(m.datepromised));
        ML.saveEx(trx, 'pp_mrp', m, { isavailable: 'N' });
        net = net.add(dec(m.qty));
      }
    }
    return net;
  }
  // ── calculatePlan :718-861 ──
  function calculatePlan(trx, st, org, wh, mrpId, product, demandDate) {
    const pp = st.pp;
    if (Number(pp.m_product_id) !== Number(product.m_product_id)) throw new Error('MRP Internal Error: DataPlanningProduct(' + pp.m_product_id + ') <> Product(' + product.m_product_id + ')');
    const y = D(Number(pp.yield || 0));   // BigDecimal.valueOf(int)
    if (y.signum() !== 0) st.gross = st.gross.multiply(HUNDRED).divide(y, 4, 'HALF_UP');
    const net = netRequirements(trx, st, org, wh, product, demandDate);
    trx.say('§LMRP-PLAN product=' + product.value + ' demand=' + ts(demandDate) + ' onhand=' + st.onHand.toString() + ' gross=' + st.gross.toString() + ' sched=' + st.sched.toString() + ' net=' + net.toString());
    let planned;
    if (net.signum() > 0) { st.onHand = net; st.sched = Z; st.gross = Z; return; }
    planned = net.negate(); st.gross = Z; st.sched = Z;
    const mn = dec(pp.order_min), pk = dec(pp.order_pack), mx = dec(pp.order_max);
    if (planned.signum() > 0 && mn.signum() > 0) {
      if (mn.compareTo(planned) > 0) note(trx, st, 'MRP-080', org, mrpId, product, null, planned, tr(trx, 'Order_Min') + ':' + bdStr(pp.order_min));
      planned = planned.compareTo(mn) >= 0 ? planned : mn;
    }
    if (pk.signum() > 0 && planned.signum() > 0) planned = pk.multiply(planned.divide(pk, 0, 'UP'));
    if (planned.compareTo(mx) > 0 && mx.signum() > 0) note(trx, st, 'MRP-090', org, mrpId, product, null, planned, tr(trx, 'Order_Max') + ':' + bdStr(pp.order_max));
    st.onHand = planned.add(net);
    if (st.timeFence != null && cmp(demandDate, st.timeFence) < 0)
      note(trx, st, 'MRP-100', org, mrpId, product, null, planned, tr(trx, 'TimeFence') + ':' + bdStr(pp.timefence) + '-' + (msgText(trx, 'Date').text) + ':' + st.timeFence + ' ' + tr(trx, 'DatePromised') + ':' + ts(demandDate));
    if (pp.iscreateplan === 'N' && planned.signum() > 0) { note(trx, st, 'MRP-020', org, mrpId, product, null, planned, null); return; }
    if (planned.signum() > 0) {
      let loops = 1;
      if (pp.order_policy === 'FOQ') { const oq = dec(pp.order_qty); if (oq.signum() !== 0) loops = Number(planned.divide(oq, 0, 'UP').toString()); planned = oq; }
      for (let i = 1; i <= loops; i++) {
        try { createSupply(trx, st, org, mrpId, product, planned, demandDate); }
        catch (e) { note(trx, st, 'MRP-160', org, mrpId, product, null, planned, e && e.message); }   // :849-854 the document is not made, the run continues
      }
    }
  }
  // ── createSupply :873-896 ──
  function createSupply(trx, st, org, mrpId, product, qty, demandDate) {
    if (product.ispurchased === 'Y') return createRequisition(trx, st, org, product, qty, demandDate);
    if (product.isbom === 'Y') return createPPOrder(trx, st, org, product, qty, demandDate);
    throw new Error("MRP Internal Error: Don't know what document to create for " + product.value + '(' + st.pp.pp_product_planning_id + ')');
  }
  // ── createRequisition :1046-1102 ──
  function createRequisition(trx, st, org, product, qty, demandDate) {
    const pp = st.pp, mins = dec(pp.deliverytime_promised).multiply(D(1440));   // MPPMRP.getDurationDays :1324-1368 -> getDurationMinutes :1370-1400 (purchased: lead time + transfer, days)
    const duration = Number(mins.add(dec(pp.transferttime).multiply(D(1440))).divide(D(1440), 0, 'UP').toString());
    let pl = -1;
    if (idSet(pp.c_bpartner_id)) { const bp = trx.get('c_bpartner', pp.c_bpartner_id), g = bp ? trx.get('c_bp_group', bp.c_bp_group_id) : null; pl = bp && idSet(bp.po_pricelist_id) ? Number(bp.po_pricelist_id) : (g && idSet(g.po_pricelist_id) ? Number(g.po_pricelist_id) : 0); }
    const required = addDays(demandDate, -duration);
    const hf = { ad_client_id: st.client, ad_org_id: org, ad_user_id: pp.planner_id, daterequired: required, description: 'Requisition generated from MRP', m_warehouse_id: pp.m_warehouse_id, c_doctype_id: st.docReq };
    if (pl > 0) hf.m_pricelist_id = pl;
    const h = ML.save(trx, 'm_requisition', null, ML.newPO(trx, 'm_requisition', hf)); if (!h.ok) throw new Error(h.error || 'SaveError m_requisition');
    const lf = { m_requisition_id: h.row.m_requisition_id, ad_client_id: st.client, ad_org_id: org, line: 10, c_bpartner_id: pp.c_bpartner_id || null, m_product_id: pp.m_product_id, priceactual: 0, qty: N(qty) };   // setPrice() then setPriceActual(0) :1080-1081: the line's save prices it
    const l = ML.save(trx, 'm_requisitionline', null, ML.newPO(trx, 'm_requisitionline', lf)); if (!l.ok) throw new Error(l.error || 'SaveError m_requisitionline');
    trx.find('pp_mrp', { m_requisition_id: h.row.m_requisition_id }).forEach((m) => ML.saveEx(trx, 'pp_mrp', m, { dateordered: st.today, s_resource_id: pp.s_resource_id, datepromised: required, datestartschedule: required, datefinishschedule: ts(demandDate) }));
    st.countMR++; trx.say('§LMRP-REQ product=' + product.value + ' qty=' + qty.toString() + ' required=' + required + ' (demand ' + ts(demandDate) + ' - ' + duration + ' d) pricelist=' + pl);
  }
  // ── createPPOrder :1104-1157 ──
  function createPPOrder(trx, st, org, product, qty, demandDate) {
    const pp = st.pp;
    if (!idSet(pp.pp_product_bom_id) || !idSet(pp.ad_workflow_id)) throw new Error('@FillMandatory@ @PP_Product_BOM_ID@, @AD_Workflow_ID@ ( @M_Product_ID@=' + product.value + ')');
    const bom = trx.get('pp_product_bom', pp.pp_product_bom_id), dt = bom && bom.bomtype === 'M' ? st.docMF : st.docMO;   // BOMTYPE_Maintenance -> the maintenance doc type :1118-1129
    // description: order.addDescription :1130 on the new order's "" (setDescription("") in the ctor) -> " | MO generated from MRP" (GW1 legacy row)
    const duration = 0;   // :1141-1142 the lead-time call is commented out upstream ("TODO red1-- phepetko commented")
    const f = { ad_client_id: st.client, ad_org_id: org, line: 10, c_doctypetarget_id: dt, c_doctype_id: dt, description: ' | MO generated from MRP', s_resource_id: pp.s_resource_id, m_warehouse_id: pp.m_warehouse_id,
      m_product_id: pp.m_product_id, pp_product_bom_id: pp.pp_product_bom_id, ad_workflow_id: pp.ad_workflow_id, planner_id: pp.planner_id, m_attributesetinstance_id: 0, dateordered: st.today,
      datepromised: ts(demandDate), datestartschedule: addDays(demandDate, -duration), datefinishschedule: ts(demandDate), qtyentered: N(qty), qtyordered: N(qty), c_uom_id: product.c_uom_id, yield: 0,
      scheduletype: 'D', priorityrule: '5', docaction: 'CO' };
    const r = ML.save(trx, 'pp_order', null, ML.newPO(trx, 'pp_order', f)); if (!r.ok) throw new Error(r.error || 'SaveError pp_order');
    st.countMO++; trx.say('§LMRP-MO product=' + product.value + ' qty=' + qty.toString() + ' date=' + ts(demandDate));
  }
  // ── deleteMRP :307-343 ──
  function deleteMRP(trx, st, org, res, wh) {
    trx.find('pp_mrp', { ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh, s_resource_id: res, ordertype: 'MOP', docstatus: 'CL' }).forEach((m) => trx.del('pp_mrp', m));
    trx.find('pp_order', { ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh, s_resource_id: res, docstatus: 'DR' }).forEach((o) => { const x = ML.remove(trx, 'pp_order', o); if (!x.ok) throw new Error(x.error || 'DeleteError pp_order'); });
    trx.find('pp_mrp', { ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh, ordertype: 'POR', docstatus: 'CL' }).forEach((m) => trx.del('pp_mrp', m));
    trx.find('m_requisition', { ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh, docstatus: 'DR' }).forEach((r) => {   // deleteEx(true) + the DB cascade (DEFERRED 3)
      trx.find('pp_mrp', { m_requisition_id: r.m_requisition_id }).forEach((m) => trx.del('pp_mrp', m));
      trx.find('m_requisitionline', { m_requisition_id: r.m_requisition_id }).forEach((l) => trx.del('m_requisitionline', l));
      const x = ML.remove(trx, 'm_requisition', r); if (!x.ok) throw new Error(x.error || 'DeleteError m_requisition'); });
    trx.find('ad_note', { ad_table_id: st.mrpTableId, ad_client_id: st.client, ad_org_id: org }).forEach((n) => trx.del('ad_note', n));
    trx.find('pp_mrp', { typemrp: 'S', ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh }).forEach((m) => { if (m.isavailable !== 'Y') trx.update('pp_mrp', m, { isavailable: 'Y' }); });
  }
  // ── runMRP :352-556 ──
  function runMRP(trx, st, org, res, wh) {
    if (st.deleteMRP) deleteMRP(trx, st, org, res, wh);
    let product = null, beforeId = 0, beforeDSS = null, poqDSS = null;
    st.gross = Z; st.sched = Z; st.onHand = Z;
    const maxLow = (trx.q('SELECT MAX(lowlevel) AS m FROM m_product WHERE ad_client_id=? AND lowlevel IS NOT NULL', [st.client])[0] || {}).m;   // getMaxLowLevel :1308-1316 (+1)
    const lowlevel = Number(Math.max(Number(maxLow || 0), ...trx.find('m_product', { ad_client_id: st.client }).map((p) => Number(p.lowlevel || 0)))) + 1;
    trx.say('§LMRP-LEVELS low level=' + lowlevel + ' org=' + org + ' wh=' + wh + ' plant=' + res);
    const isPOQ = () => st.pp && st.pp.order_policy === 'POQ', isLFL = () => st.pp && st.pp.order_policy === 'LFL';
    for (let level = 0; level <= lowlevel; level++) {
      const rows = rvDemand(trx, st, org, wh, level);
      trx.say('§LMRP-LEVEL ' + level + ' demand rows=' + rows.length);
      for (const r of rows) {
        const dp = ts(r.datepromised), qty = dec(r.qty), pid = Number(r.m_product_id);
        if (r.ordertype === 'FCT' && cmp(dp, st.today) <= 0) continue;
        if (!product || Number(product.m_product_id) !== pid) {
          if (st.gross.signum() !== 0) {
            if (!product) throw new Error('MRP Internal Error: QtyGrossReqs=' + st.gross.toString() + ' and we do not have previous demand defined');
            if (isPOQ() && cmp(poqDSS, st.horizon) < 0) { beforeDSS = poqDSS; calculatePlan(trx, st, org, wh, beforeId, product, beforeDSS); }
            else if (isLFL() && cmp(beforeDSS, st.horizon) <= 0) calculatePlan(trx, st, org, wh, beforeId, product, beforeDSS);
            st.gross = Z;
          }
          product = trx.get('m_product', pid);
          setProduct(trx, st, org, res, wh, product);
          if (!st.pp) continue;
          if (isPOQ()) poqDSS = null;
        }
        if (!st.pp) continue;
        const daysPOQ = Number(st.pp.order_period || 0) - 1;
        if (isPOQ() && st.promisedTo != null && cmp(dp, st.promisedTo) > 0) {
          calculatePlan(trx, st, org, wh, r.pp_mrp_id, product, st.promisedFrom);
          st.promisedFrom = dp; st.promisedTo = addDays(dp, daysPOQ < 0 ? 0 : daysPOQ); poqDSS = dp;
        } else if (poqDSS == null) { st.promisedFrom = dp; st.promisedTo = addDays(dp, daysPOQ < 0 ? 0 : daysPOQ); poqDSS = dp; }
        if (cmp(dp, st.today) < 0) {   // MRP-150 Past Due Demand
          const dn = (trx.q('SELECT documentno(?) AS d', [r.pp_mrp_id])[0] || {}).d;
          note(trx, st, 'MRP-150', org, r.pp_mrp_id, product, dn, qty, tr(trx, 'DatePromised') + ': ' + dp);
        }
        beforeId = r.pp_mrp_id;
        if (isPOQ()) { if (st.promisedTo != null && cmp(dp, st.promisedTo) <= 0) { st.gross = st.gross.add(qty); continue; } }
        else if (isLFL()) { st.gross = st.gross.add(qty); beforeDSS = dp; calculatePlan(trx, st, org, wh, r.pp_mrp_id, product, beforeDSS); continue; }
      }
      if (st.gross.signum() !== 0 && product) {
        if (isPOQ() && cmp(poqDSS, st.horizon) < 0) { beforeDSS = poqDSS; calculatePlan(trx, st, org, wh, beforeId, product, beforeDSS); }
        else if (isLFL() && cmp(beforeDSS, st.horizon) <= 0) calculatePlan(trx, st, org, wh, beforeId, product, beforeDSS);
      } else if (product) netRequirements(trx, st, org, wh, product, null);   // notices only (spec item 3: an empty level re-runs the last product)
    }
  }
  // ── doIt :202-297 ──
  function doIt(trx, p) {
    const env = trx.env || {}, today = ts(env.now || env.date);
    const st = { client: Number(env.client), user: Number(env.user), today, deleteMRP: p.deleteMRP, drp: p.drp, countMO: 0, countMR: 0, countMsg: 0, timeFence: null,
      mrpTableId: Number(((trx.find('ad_table', { tablename: 'PP_MRP' })[0]) || {}).ad_table_id || 0) };
    if (st.drp) return { ok: false, msg: 'DEFERRED: MRP with IsRequiredDRP=Y (createDDOrder) is not ported - nothing was written' };
    const fmt = (t) => t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(2, 4) + ' ' + t.slice(11, 19);
    let msg = 'MRP process started at ' + fmt(today);
    const plants = trx.find('s_resource', { ad_client_id: st.client, manufacturingresourcetype: 'PT' }).filter((r) => !(p.plant > 0) || Number(r.s_resource_id) === p.plant)
      .sort((a, b) => String(a.value).localeCompare(String(b.value)));   // ORDER BY value
    for (const plant of plants) {
      st.horizon = addDays(today, Number(plant.planninghorizon || 0));
      const orgs = trx.find('ad_org', { ad_client_id: st.client }).filter((o) => !(p.org > 0) || Number(o.ad_org_id) === p.org);
      for (const o of orgs) {
        const org = Number(o.ad_org_id);
        st.docReq = docType(trx, st, 'POR', org); st.docMO = docType(trx, st, 'MOP', org); st.docMF = docType(trx, st, 'MOF', org); st.docDO = docType(trx, st, 'DOO', org);
        const whs = p.wh > 0 ? [trx.get('m_warehouse', p.wh)] : trx.find('m_warehouse', { ad_org_id: org }).filter((w) => w.isactive !== 'N').sort((a, b) => Number(a.m_warehouse_id) - Number(b.m_warehouse_id));
        for (const w of whs) {
          if (!w) continue;
          if (Number(plant.m_warehouse_id) === Number(w.m_warehouse_id) && st.drp) continue;
          runMRP(trx, st, org, Number(plant.s_resource_id), Number(w.m_warehouse_id));
        }
      }
      msg += '<br>Created MO=' + st.countMO + ', DO=0, MR=' + st.countMR + ', Notice=' + st.countMsg + ' for Plant ' + plant.name;
      trx.say('§LMRP-RUN plant=' + plant.name + ' MO=' + st.countMO + ' MR=' + st.countMR + ' Notice=' + st.countMsg);
      st.countMO = 0; st.countMR = 0; st.countMsg = 0;
    }
    msg += '<br>MRP process finished  at ' + fmt(today);
    return { ok: true, msg };
  }
  return { doIt, rvDemand };
}

// hot chunk contract (plugin_registry): the process class is defined while the bundle is ACTIVE; the scope facade undoes it on stop.
export async function activate(ctx) {
  const M = create(ctx); ctx.libero = Object.assign(ctx.libero || {}, { mrp: M });
  if (!ctx.process || !ctx.process.defineProcess) return;
  ctx.process.defineProcess(MRP_CLASS, function (SvrProcess) {
    function MRP() { SvrProcess.call(this); this.p = { deleteMRP: false, org: 0, plant: 0, wh: 0, drp: false }; }
    MRP.prototype = Object.create(SvrProcess.prototype);
    MRP.prototype.prepare = function () {   // :124-159
      const pa = this.getParameter();
      for (let i = 0; i < pa.length; i++) {
        const n = pa[i].getParameterName(), v = pa[i].getParameter(); if (v == null) continue;
        const yes = v === true || v === 'Y';
        if (n === 'DeleteMRP') this.p.deleteMRP = yes; else if (n === 'AD_Org_ID') this.p.org = Number(v); else if (n === 'S_Resource_ID') this.p.plant = Number(v);
        else if (n === 'M_Warehouse_ID') this.p.wh = Number(v); else if (n === 'IsRequiredDRP') this.p.drp = yes;
      }
    };
    MRP.prototype.doIt = function () { const r = M.doIt(this.get_TrxName(), this.p); if (!r.ok) throw new Error(r.msg); return r.msg; };
    return MRP;
  });
}
export async function deactivate() {}
