// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only  (ported from org.idempiere.mfg / Libero, GPLv2; file:line cites are into pshepetko/org.idempiere.mfg @ b2adfea0, src/org/libero/process/MRP.java unless named)
// ⚠ DO NOT REMOVE — libero_mrp.mjs: HOT chunk of the Libero bundle = "Calculate Material Plan" (AD_Process 53016, org.libero.process.MRP). Spec: prompts/mfg/LIBERO_MRP_SPEC.md.
//   Witness W-LIBERO-MRP = erp/tests/witness_libero_mrp.js (READ THE LOG: §LMRP lines; the legacy oracle = bim-compiler scripts/film_cw/sequel/legacy/mrp_gw1_legacy.json).
//   Pure: Today = env.now (the Java's wall clock at construction, :101), no random. Anything not ported is named in DEFERRED and refused or logged, never silent.
//   WHY RV_PP_MRP IS READ IN JS: legacy reads the view through the process trx, so it sees the planned MOs and MRP rows THIS run made (level 1 is their BOM-line demand). The twin's
//   trx.q reads committed rows only; trx.find sees the run's own rows. So the view (seed patches/ad_seed.db.sql: pp_mrp JOIN m_product LEFT JOIN pp_product_planning WHERE qty<>0,
//   UNION the 'STK' safety-stock rows) is evaluated here over trx.find, with the UNION's de-duplication.
export const MRP_CLASS = 'org.libero.process.MRP';
export const CRP_CLASS = 'org.libero.process.CRP';   // "Calculate Capacity Plan" (AD_Process 53020), process/CRP.java; verdict lines §LCRP
export const SOURCE = { crpForwardUpstream: false, loadSum: true, poq: true, lg25: true };   // lg25=false (LMRP_BREAK=lg25, and every legacy comparison) = upstream's unfinished dating: a planned order start = finish = its due day, a component due on its parent's PROMISE day
//   // poq=false (LMRP_BREAK=lfl): Period Order Quantity planned as Lot-for-Lot (witness R2 must go red)   // LG23 (bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §12.8): upstream's Forward writes the assignment Qty x1000x60 too large; the kernel writes the node's hours. LCRP_BREAK=fwd turns the upstream value on (witness C2b must go red); loadSum=false (LCRP_BREAK=load) counts one node a day instead of all (D1 must go red)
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
  const jts = (v) => (v == null ? 'null' : ts(v).length === 10 ? ts(v) + ' 00:00:00.0' : ts(v) + '.0');   // java.sql.Timestamp.toString() of a whole second, as legacy concatenates it into a note (measured GWR: "Date Promised: 2026-12-16 00:00:00.0")
  const MTO = () => (ctx.libero && ctx.libero.mto) || null;
  const active = (r) => r.isactive == null || r.isactive === '' || r.isactive === 'Y';

  // ── RV_PP_MRP over the trx (see header) ──
  function rvDemand(trx, st, org, wh, level) {
    const prodCache = {}, prod = (id) => prodCache[id] || (prodCache[id] = trx.get('m_product', id));
    const plans = (pid) => trx.find('pp_product_planning', { m_product_id: pid, m_warehouse_id: wh });
    const out = [], seen = {};
    const push = (r, ismps) => { const k = [r.pp_mrp_id, r.m_product_id, r.qty, r.datepromised, r.ordertype, ismps].join('|'); if (!seen[k]) { seen[k] = 1; out.push(r); } };
    trx.find('pp_mrp', { ad_client_id: st.client, ad_org_id: org, m_warehouse_id: wh, typemrp: 'D' }).forEach((m) => {
      if (dec(m.qty).signum() === 0) return;
      // LG25: a works order needs its components the day it STARTS. Upstream plans them for the order's promise day (MPPMRP.setPP_Order :670-697 copies DatePromised; runMRP :398-399 reads
      //   DateStartSchedule and never uses it). The stored row is left as legacy writes it; the plan reads the start.
      if (SOURCE.lg25 && m.ordertype === 'MOP' && idSet(m.pp_order_bomline_id) && m.datestartschedule != null) m = Object.assign({}, m, { datepromised: m.datestartschedule });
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
    const f = { ad_client_id: st.client, ad_org_id: org, ad_message_id: m.id, ad_user_id: st.pp && Number(st.pp.planner_id) > 0 ? st.pp.planner_id : null,   /* X_AD_Note.setAD_User_ID: < 1 -> NULL (measured GWR MRP-120) */ ad_table_id: st.mrpTableId, record_id: mrpId || 0,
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
        const short = net.negate().signum() > 0, c1 = () => tr(trx, 'DateStartSchedule') + ':' + jts(m.datestartschedule) + ' ' + tr(trx, 'DatePromised') + ':' + jts(demandDate), c2 = () => tr(trx, 'DatePromised') + ':' + jts(m.datepromised);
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
        if (released(m) && st.sched.signum() > 0) note(trx, st, 'MRP-050', m.ad_org_id, m.pp_mrp_id, product, docNo(m), m.qty, tr(trx, 'DatePromised') + ':' + jts(m.datepromised));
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
      note(trx, st, 'MRP-100', org, mrpId, product, null, planned, tr(trx, 'TimeFence') + ':' + bdStr(pp.timefence) + '-' + (msgText(trx, 'Date').text) + ':' + jts(st.timeFence) + ' ' + tr(trx, 'DatePromised') + ':' + jts(demandDate));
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
    // :1141-1142 upstream: `int duration = 0;//MPPMRP.getDurationDays(null, QtyPlanned, m_product_planning)` - the call is commented out, and could not have run (it hands the routing
    //   service a null MRP row and a null date). LG25: the kernel computes what that call was for - MPPMRP.getDurationDays :1324-1359 / getDurationMinutes :1370-1400: the planning row's
    //   DeliveryTime_Promised (days) when set or the product is purchased, else the routing's duration for this quantity walked back from the due day, plus TransfertTime; whole days, up.
    let duration = 0;
    if (SOURCE.lg25) {
      let mins = dec(pp.deliverytime_promised).multiply(D(1440));
      if (mins.signum() === 0 && product.ispurchased !== 'Y') {
        if (!idSet(pp.s_resource_id) || !MTO()) throw new Error('Cannot calculate leadtime for ' + product.value);
        mins = D(MTO().routingMinutes(trx, trx.get('ad_workflow', pp.ad_workflow_id), trx.get('s_resource', pp.s_resource_id), qty, ts(demandDate)));
      }
      duration = Number(mins.add(dec(pp.transferttime).multiply(D(1440))).divide(D(1440), 0, 'UP').toString());
      trx.say('§LMRP-LEAD product=' + product.value + ' qty=' + qty.toString() + ' due=' + ts(demandDate).slice(0, 10) + ' lead days=' + duration + ' start=' + addDays(demandDate, -duration).slice(0, 10));
    }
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
    const isPOQ = () => SOURCE.poq && st.pp && st.pp.order_policy === 'POQ', isLFL = () => st.pp && (st.pp.order_policy === 'LFL' || (!SOURCE.poq && st.pp.order_policy === 'POQ'));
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
          note(trx, st, 'MRP-150', org, r.pp_mrp_id, product, dn, qty, tr(trx, 'DatePromised') + ': ' + jts(dp));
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
  // ════ CRP — "Calculate Capacity Plan" (process/CRP.java; spec §CRP). INFINITE capacity: each order is scheduled alone against its resources' calendar. ════
  //   The schedulers, the node duration and the assignment are the MTO chunk's (one implementation); the order-node walk is the cost chunk's nodesInOrder (MPPOrderWorkflow.getNodesInOrder :311-344).
  function crpOrder(trx, order, type, st) {                                              // runCRP(MPPOrder) :148-309
    const M = MTO(); st.total++;
    const owf = trx.find('pp_order_workflow', { pp_order_id: order.pp_order_id })[0] || null;
    if (!owf) { st.logs.push('WARNING: No workflow found - ' + order.documentno); trx.say('§LCRP order=' + order.documentno + ' no order workflow'); return; }   // :152-157
    const client = Number(order.ad_client_id), mine = trx.find('pp_mrp', { pp_order_id: order.pp_order_id }).filter((m) => Number(m.ad_client_id) === client);
    const only = (rows, what) => { if (rows.length > 1) throw new Error('QueryMoreThanOneRecordsFound: PP_MRP ' + what + ' of PP_Order ' + order.documentno); return rows[0] || null; };   // Query.firstOnly
    let mrp = only(mine.filter((m) => m.ordertype === 'SOO'), 'SOO');                    // :163-175
    if (!mrp) mrp = only(mine.filter((m) => m.ordertype === 'MOP' && m.typemrp === 'S'), 'MOP supply');
    if (!mrp) { st.skipped++; trx.say('§LCRP order=' + order.documentno + ' no MRP row - skipped'); return; }
    st.processed++;
    const nodes = ctx.libero.cost.nodesInOrder(trx, order), byId = {}; nodes.forEach((n) => { byId[Number(n.pp_order_node_id)] = n; });
    const isCl = (x) => Number(x.ad_client_id || 0) === 0 || Number(x.ad_client_id) === client;
    const next = (id) => { if (!byId[id]) return 0; const t = trx.find('pp_order_nodenext', { pp_order_node_id: id }).filter((x) => active(x) && isCl(x))   // getNext :392-408 (MPPOrderNode.getNodeNexts :239-257 order)
      .sort((a, b) => Number(a.seqno) - Number(b.seqno) || Number(a.pp_order_node_id) - Number(b.pp_order_node_id) || Number(a.pp_order_nodenext_id) - Number(b.pp_order_nodenext_id))[0]; return t ? Number(t.pp_order_next_id) : 0; };
    const prev = (id) => { const i = nodes.findIndex((n) => Number(n.pp_order_node_id) === id); return i > 0 ? Number(nodes[i - 1].pp_order_node_id) : 0; };   // getPrevious :435-448
    const base = M.DUR[owf.durationunit] || 0, fwd = type === 'F', bwd = type === 'B';
    if (!fwd && !bwd) throw new Error('Unknown scheduling method - ' + type);              // :292-295 (upstream reaches it after the walk branches; nothing was written before it)
    let date = M.ms(fwd ? order.datestartschedule : order.datefinishschedule);
    let nodeId = fwd ? Number(owf.pp_order_node_id || 0) : (nodes.length ? Number(nodes[nodes.length - 1].pp_order_node_id) : 0), node = null; const visited = {};
    while (nodeId !== 0) {
      node = byId[nodeId] ? trx.get('pp_order_node', nodeId) : null;
      if (!node) throw new Error('CRP: PP_Order_Node ' + nodeId + ' of ' + order.documentno + ' is not an active node of its workflow');   // upstream: NullPointerException on owf.getNode
      if (visited[nodeId]) throw new Error('Cyclic transition found' + (bwd ? ' - ' : '') + ' ' + node.name); visited[nodeId] = 1;
      const r = idSet(node.s_resource_id) ? trx.get('s_resource', node.s_resource_id) : null;
      if (!r) { nodeId = fwd ? next(nodeId) : prev(nodeId); continue; }                   // :207-211 / :259-263 a node without a resource is passed over
      if (!M.rtAvailable(M.rtOf(trx, r))) throw new Error('@ResourceNotInSlotDay@ ' + r.name);
      const nodeMillis = M.millisFor(node, owf, base, dec(node.qtyrequiered).subtract(dec(node.qtydelivered)));   // calculateMillisFor(MPPOrderNode, base) :348-374, qty = getQtyToDeliver
      const other = fwd ? M.scheduleForward(trx, date, nodeMillis, r) : M.scheduleBackward(trx, date, nodeMillis, r), from = fwd ? date : other, to = fwd ? other : date;
      const po = ML.po(trx, 'pp_order_node', node); po.set('datestartschedule', M.ts(from)).set('datefinishschedule', M.ts(to)); if (!po.save()) throw new Error(po.error || 'PP_Order_Node save failed');
      // the assignment duration in minutes = nodeMillis / 1000 / 60 (:278, integer division). Upstream's FORWARD branch multiplies instead (:226 `nodeMillis * 1000 * 60`): a Libero gap (LG23),
      //   the kernel writes the same hours in both directions; SOURCE.crpForwardUpstream reproduces the legacy value (measured: 6,000,000 h for a 6 s node)
      const minutes = fwd && SOURCE.crpForwardUpstream ? nodeMillis * 1000 * 60 : Math.trunc(nodeMillis / 1000 / 60);
      const wfNode = trx.get('ad_wf_node', node.ad_wf_node_id); if (!wfNode) throw new Error('CRP: PP_Order_Node ' + node.value + ' has no AD_WF_Node');
      M.createResourceAssignRange(trx, mrp, minutes, wfNode, from, to);
      trx.say('§LCRP node order=' + order.documentno + ' node=' + node.value + ' resource=' + node.s_resource_id + ' millis=' + nodeMillis + ' ' + M.ts(from) + ' .. ' + M.ts(to) + ' type=' + type);
      // the walk continues from the node's STORED date (:230 / :282 read it back off the saved PO): legacy writes a timestamp to the second, so the sub-second part of a day border
      //   (23:59:59.999) is lost between nodes - measured on GWC: Fertilizer node 10 starts 16:29:58, not :59
      node = trx.get('pp_order_node', nodeId); date = M.ms(M.ts(other)); nodeId = fwd ? next(nodeId) : prev(nodeId);
    }
    const op = ML.po(trx, 'pp_order', trx.get('pp_order', order.pp_order_id));
    if (node && fwd && node.datefinishschedule != null) op.set('datefinishschedule', node.datefinishschedule);   // :233-237 the LAST node walked, also one passed over for no resource
    if (node && bwd && node.datestartschedule != null) op.set('datestartschedule', node.datestartschedule);     // :285-289
    if (!op.save()) throw new Error(op.error || 'PP_Order save failed');
    const o2 = trx.get('pp_order', order.pp_order_id);
    for (const m of trx.find('pp_mrp', { pp_order_id: order.pp_order_id })) {            // :299-307 the order's Draft / In Progress SOO + MOP rows follow its dates
      if (Number(m.ad_client_id) !== client || (m.docstatus !== 'DR' && m.docstatus !== 'IP') || (m.ordertype !== 'SOO' && m.ordertype !== 'MOP')) continue;
      const mp = ML.po(trx, 'pp_mrp', trx.get('pp_mrp', m.pp_mrp_id)); mp.set('datestartschedule', o2.datestartschedule).set('datefinishschedule', o2.datefinishschedule); if (!mp.save()) throw new Error(mp.error || 'PP_MRP save failed');
    }
    trx.say('§LCRP order=' + o2.documentno + ' type=' + type + ' start=' + o2.datestartschedule + ' finish=' + o2.datefinishschedule);
  }
  function crpDoIt(trx, p) {                                                             // runCRP :111-146 over CRPReasoner.getPPOrdersNotCompletedQuery :105-132
    if (!MTO() || !ctx.libero.cost) return { ok: false, msg: 'CRP needs the Libero MTO + cost chunks' };
    const client = Number(trx.env.client), plant = Number(p.plant || 0), st = { total: 0, processed: 0, skipped: 0, logs: [] };
    const orders = trx.find('pp_order', { ad_client_id: client }).filter((o) => active(o) && ['VO', 'RE', 'CL'].indexOf(o.docstatus) < 0 && (!(plant > 0) || Number(o.s_resource_id) === plant))
      .sort((a, b) => cmp(a.datepromised, b.datepromised) || Number(a.pp_order_id) - Number(b.pp_order_id));
    for (const o of orders) crpOrder(trx, o, p.type, st);
    const msg = 'Total Orders: ' + st.total + ' Processed: ' + st.processed + ' Skip: ' + st.skipped;
    trx.say('§LCRP-RUN plant=' + plant + ' type=' + p.type + ' ' + msg);
    return { ok: true, msg, logs: st.logs };
  }
  // ════ Resource Load data — form/crp/CRPDatasetFactory.java generate :81-113 + calculateLoad :116-136 (spec §Resource Load data). One row a day from start up to (not including) end:
  //   capacity = getMaxRange :260-265 = DailyCapacity x (PercentUtilization / 100, 2 dp) at 2 dp, on an available day (resource type day + no S_ResourceUnAvailable), else 0;
  //   load = the WALL TIME, inside the day's borders, of every PP_Order_Node of the resource running that day (CRPReasoner.getSQLDayRestriction :65-102, 4 cases; no IsActive / DocStatus
  //   filter upstream), millis -> minutes (2 dp HALF_UP) -> the resource type's UOM by the core MUOMConversion.convert (its rounding to the UOM precision). Data only: no chart here. ════
  function resourceLoad(trx, resourceId, start, end) {
    const M = MTO(), r = trx.get('s_resource', resourceId); if (!M || !r || start == null || end == null) return [];
    const RT = (ctx.callout && ctx.callout.RUNTIME) || (globalThis.AdCallout && globalThis.AdCallout.RUNTIME); if (!RT) throw new Error('resourceLoad: the callout runtime (MUOMConversion) is not loaded');
    const rt = M.rtOf(trx, r), client = Number(r.ad_client_id), jctx = ctx.callout && ctx.callout.sessionContext ? ctx.callout.sessionContext(trx.env) : {}, minuteUom = RT.M.MUOM.getMinute_UOM_ID(jctx);
    const cap = dec(r.dailycapacity).multiply(dec(r.percentutilization).divide(HUNDRED, 2, 'HALF_UP')).setScale(2, 'HALF_UP');
    const d10 = (v) => String(v).slice(0, 10), mineCl = (x) => Number(x.ad_client_id) === client;
    const unav = trx.find('s_resourceunavailable', { s_resource_id: resourceId }).filter(mineCl);          // MResourceUnAvailable.isUnAvailable :48-58 (TRUNC of both dates)
    const nodes = trx.find('pp_order_node', { s_resource_id: resourceId }).filter((n) => mineCl(n) && n.datestartschedule != null && n.datefinishschedule != null);
    const rows = []; let t = M.ms(start); const endT = M.ms(end);
    while (endT > t) {
      const day = d10(M.ts(t)), available = M.rtDayAvailable(rt, t) && !unav.some((u) => d10(u.datefrom) <= day && d10(u.dateto) >= day);
      let millis = 0, n = 0;
      if (available) {
        const ds = M.rtDayStart(rt, t), de = M.rtDayEnd(rt, t);
        for (const nd of nodes) {
          const s = M.ms(nd.datestartschedule), f = M.ms(nd.datefinishschedule);
          const runs = (s <= ds && f >= ds && f <= de) || (s >= ds && s <= de && f >= ds && f <= de) || (s >= ds && s <= de && f >= de) || (s <= ds && f >= de);
          if (!runs) continue; if (!SOURCE.loadSum && n > 0) continue;
          millis += Math.min(de, f) - Math.max(ds, s); n++;                               // getDayBorders :152-168 / calculateMillisForDay :170-174
        }
      }
      const minutes = dec(millis).divide(dec(60000), 2, 'HALF_UP'), load = available ? RT.M.MUOMConversion.convert(jctx, minuteUom, Number(rt.c_uom_id), RT.toBD(minutes.toString())) : null;
      rows.push({ date: day, available, capacity: available ? cap.toString() : '0', load: load == null ? '0' : load.toString(), nodes: n });
      t = M.ms(addDays(M.ts(t), 1));                                                      // TimeUtil.addDays: the next DAY at 00:00
    }
    trx.say && trx.say('§LCRP-LOAD resource=' + r.value + ' ' + d10(start) + ' .. ' + d10(end) + ' days=' + rows.length + ' capacity=' + cap.toString() + ' peak=' + rows.reduce((m, x) => Math.max(m, Number(x.load)), 0) + ' overloaded=' + rows.filter((x) => Number(x.load) > Number(x.capacity)).length);
    return rows;
  }
  // ════ Master schedule (spec prompts/mfg/LIBERO_MRP_SPEC.md §MASTER-SCHEDULE; owner 2026-12-19: the plan "copies to the 4D and rates JSONs"). The finished plan of one plant, COPIED -
  //   no date is computed here: a works order's dates are its own DateStartSchedule / DateFinishSchedule (what the capacity plan wrote), a purchase's are its PP_MRP supply row's
  //   (order-by = DateStartSchedule, arrival = DateFinishSchedule, what the material plan wrote). Shape = viewer/foreign_schedule.js toScheduleData, so the ONE writer the viewer already
  //   has (ForeignSchedule.adoptIntoDb) stores it and the viewer's own readers (ScheduleAuthor.activeSchedule, ScheduleRead4D.readTasks) read it. task_elements stays EMPTY: a BoQ line has
  //   no model element until it is mapped to one. ════
  function masterSchedule(trx, plantId) {
    const plant = trx.get('s_resource', plantId); if (!plant) return null;
    const client = Number(plant.ad_client_id), d10 = (v) => (v == null ? null : String(v).slice(0, 10)), mine = (x) => Number(x.ad_client_id) === client;
    // The capacity plan schedules BACKWARD and sets each level one second before the level above (a week that works Monday starts at 23:59:57 the night before). Two readings follow,
    //   both within one minute: a start inside the last minute of a day is the NEXT day's start (the day the work begins); a supply feeds an order when it is there by that start.
    const MIN = 60000, DAY = 86400000, ms = (v) => Date.parse(String(v).slice(0, 19).replace(' ', 'T') + 'Z');
    const startDay = (v) => { if (v == null) return null; const t = ms(v), nx = Math.ceil(t / DAY) * DAY; return nx !== t && nx - t <= MIN ? new Date(nx).toISOString().slice(0, 10) : d10(v); };
    const dayN = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000), sid = 'ERP_PLAN_' + plant.value, tasks = [], seen = {}, uomOf = {};
    const prodOf = (id) => { const pr = trx.get('m_product', id) || {}; if (!(id in uomOf)) { const u = trx.get('c_uom', pr.c_uom_id) || {}; uomOf[id] = String(u.uomsymbol || u.name || '').trim(); } return pr; };
    const summary = (kind, pr) => { const id = 'W:' + kind + ':' + pr.value; if (!seen[id]) { seen[id] = 1;
      tasks.push({ id, scheduleId: sid, wbsParent: null, name: (kind === 'BUY' ? 'Buy: ' : '') + pr.name, predefinedType: null, isSummary: 1, scheduleStart: null, scheduleFinish: null, scheduleDuration: null,
        earlyStart: null, earlyFinish: null, lateStart: null, lateFinish: null, freeFloat: null, totalFloat: null, isCritical: null, status: null }); } return id; };
    const leaf = (id, parent, name, s, f, status) => tasks.push({ id, scheduleId: sid, wbsParent: parent, name, bindSelector: null, predefinedType: null, isSummary: 0, scheduleStart: s, scheduleFinish: f,
      scheduleDuration: s && f ? 'P' + (dayN(f) - dayN(s)) + 'D' : null, earlyStart: null, earlyFinish: null, lateStart: null, lateFinish: null, freeFloat: null, totalFloat: null, isCritical: null, status });
    // cost of a task = its OWN cost, so the tasks add up to the plan's cost with nothing counted twice: a works order = its routing steps' required time x the work centre's standard
    //   rate (what Activity Control books; the materials it uses are the cost of the tasks that make or buy them); a purchase = the requisition line's Qty x PriceActual.
    //   A step whose routing time unit is not the work centre's own unit is NOT converted here: the task's cost stays null and is counted (no guessed conversion).
    const costs = [], cur = (trx.get('c_currency', (trx.find('c_acctschema', {}).filter(mine)[0] || {}).c_currency_id) || {}).iso_code || null;
    const resEl = trx.find('m_costelement', {}).filter((e) => mine(e) && e.costelementtype === 'R' && e.isactive !== 'N').map((e) => Number(e.m_costelement_id)), rateOf = {};
    const rate = (rid) => { if (!(rid in rateOf)) { const r = trx.get('s_resource', rid), rt = r && trx.get('s_resourcetype', r.s_resourcetype_id), u = rt && trx.get('c_uom', rt.c_uom_id), pr = r && trx.find('m_product', { s_resource_id: rid }).filter(mine)[0];
      const c = pr && trx.find('m_cost', { m_product_id: pr.m_product_id }).filter((x) => resEl.indexOf(Number(x.m_costelement_id)) >= 0)[0]; rateOf[rid] = c ? { price: dec(c.currentcostprice), unit: String((u && u.uomsymbol) || '').trim() } : null; } return rateOf[rid]; };
    let noCost = 0;
    const orderCost = (o) => { const wf = trx.find('pp_order_workflow', { pp_order_id: o.pp_order_id })[0] || {}, nodes = trx.find('pp_order_node', { pp_order_id: o.pp_order_id }); let sum = dec(0);
      for (const n of nodes) { const t = dec(n.durationrequiered || 0).add(dec(n.setuptimerequiered || 0)); if (t.signum() === 0) continue; const r = n.s_resource_id != null ? rate(n.s_resource_id) : null;
        if (!r || r.unit !== String(wf.durationunit || '').trim()) return null; sum = sum.add(t.multiply(r.price)); }
      return Number(sum.setScale(2, 'HALF_UP').toString()); };
    const orders = trx.find('pp_order', { s_resource_id: plantId }).filter((o) => mine(o) && o.docstatus !== 'VO' && o.docstatus !== 'CL').sort((x, y) => String(x.datestartschedule).localeCompare(String(y.datestartschedule)) || Number(x.pp_order_id) - Number(y.pp_order_id));
    for (const o of orders) { const pr = prodOf(o.m_product_id);
      leaf('MO:' + o.documentno, summary('MAKE', pr), pr.name + ' ' + Number(o.qtyordered) + ' ' + uomOf[o.m_product_id] + ' (' + o.documentno + ')', startDay(o.datestartschedule), d10(o.datefinishschedule), o.docstatus);
      const c = orderCost(o); if (c == null) noCost++; costs.push({ taskId: 'MO:' + o.documentno, qty: Number(o.qtyordered), uom: uomOf[o.m_product_id], cost: c, currency: cur, source: 'routing' }); }
    const buys = trx.find('pp_mrp', { s_resource_id: plantId }).filter((m) => mine(m) && m.ordertype === 'POR' && m.typemrp === 'S' && m.m_requisition_id != null).sort((x, y) => String(x.datestartschedule).localeCompare(String(y.datestartschedule)) || Number(x.pp_mrp_id) - Number(y.pp_mrp_id));
    for (const m of buys) { const pr = prodOf(m.m_product_id), rq = trx.get('m_requisition', m.m_requisition_id) || {};
      leaf('PR:' + rq.documentno, summary('BUY', pr), pr.name + ' ' + Number(m.qty) + ' ' + uomOf[m.m_product_id] + ' (' + rq.documentno + ')', startDay(m.datestartschedule), d10(m.datefinishschedule), m.docstatus);
      const ln = trx.find('m_requisitionline', { m_requisition_id: m.m_requisition_id }).filter((l) => Number(l.m_product_id) === Number(m.m_product_id));
      const c = ln.reduce((a, l) => a.add(dec(l.qty).multiply(dec(l.priceactual || 0))), dec(0));
      costs.push({ taskId: 'PR:' + rq.documentno, qty: Number(m.qty), uom: uomOf[m.m_product_id], cost: Number(c.setScale(2, 'HALF_UP').toString()), currency: cur, source: 'purchase' }); }
    // links, INFERRED from the recipes (owner 2026-12-20): Libero stores no order-to-order link, but each works order carries its recipe lines (PP_Order_BOMLine), and the plan dates
    //   every supply for the day it is needed. So the task that feeds a line = the latest supply of that component (works order or purchase) that is there when the
    //   consuming order starts. Finish-to-Start, no lag. A line with no such supply gets no link and is counted.
    const supply = {}, put = (pid, id, f) => { if (f) (supply[pid] = supply[pid] || []).push({ id, f }); };
    orders.forEach((o) => put(o.m_product_id, 'MO:' + o.documentno, o.datefinishschedule == null ? null : ms(o.datefinishschedule)));
    buys.forEach((m) => put(m.m_product_id, 'PR:' + (trx.get('m_requisition', m.m_requisition_id) || {}).documentno, m.datefinishschedule == null ? null : ms(m.datefinishschedule)));
    const taskSequences = []; let unfed = 0;
    for (const o of orders) { if (o.datestartschedule == null) continue; const st = ms(o.datestartschedule) + MIN;
      for (const bl of trx.find('pp_order_bomline', { pp_order_id: o.pp_order_id })) { const c = (supply[bl.m_product_id] || []).filter((x) => x.f <= st).sort((x, y) => y.f - x.f)[0];
        if (c) taskSequences.push({ predId: c.id, succId: 'MO:' + o.documentno, type: 'FS', lag: 0 }); else unfed++; } }
    const M = MTO(), rt = M ? M.rtOf(trx, plant) : null, DAYS = ['onmonday', 'ontuesday', 'onwednesday', 'onthursday', 'onfriday', 'onsaturday', 'onsunday'];
    const calendars = rt ? [{ name: rt.name, recurrenceType: null, raw: JSON.stringify(DAYS.reduce((a, d) => { a[d] = rt[d]; return a; }, {})) }] : [];
    const nSum = tasks.filter((t) => t.isSummary).length;
    trx.say && trx.say('§LMS plant=' + plant.value + ' schedule=' + sid + ' works orders=' + orders.length + ' purchases=' + buys.length + ' summaries=' + nSum + ' links=' + taskSequences.length + ' (inferred from the recipes; lines with no supply in the plan=' + unfed + ') costed=' + costs.filter((c) => c.cost != null).length + '/' + costs.length + ' total=' + costs.reduce((a, c) => a + (c.cost || 0), 0).toFixed(2) + ' ' + cur + ' elements=0');
    return { schedules: [{ id: sid, name: 'Master schedule: ' + plant.name, status: 'Planned', created: null }], tasks, taskSequences, taskCosts: costs, taskElements: [], calendars,
      _meta: { hoursPerDay: null, summaryCount: nSum, leafCount: tasks.length - nSum, worksOrders: orders.length, purchases: buys.length, links: taskSequences.length, unfedLines: unfed, uncosted: noCost, currency: cur } };
  }
  // The rates of the same plan, in the viewer's rate-pack file shape (viewer/rates/*.json: meta / materials / labor / equipment ...). COPIED from the ERP: a material = a purchased item
  //   of the plan at its current vendor's PricePO; a labor row = a work centre of the plant at its product's standard cost (cost element type Resource). The keys are the ERP's own search
  //   keys, NOT IFC classes - the viewer prices by class, so these rows are read by it only once a BoQ line is mapped to its model element (a later feature). Nothing is defaulted.
  function ratesPack(trx, plantId) {
    const plant = trx.get('s_resource', plantId); if (!plant) return null;
    const client = Number(plant.ad_client_id), mine = (x) => Number(x.ad_client_id) === client, uom = (id) => { const u = trx.get('c_uom', id) || {}; return String(u.uomsymbol || u.name || '').trim(); };
    const as = trx.find('c_acctschema', {}).filter(mine)[0] || {}, cur = trx.get('c_currency', as.c_currency_id) || {}, cl = trx.get('ad_client', client) || {};
    const materials = {}, labor = {}, bought = {};
    trx.find('pp_mrp', { s_resource_id: plantId }).filter((m) => mine(m) && m.ordertype === 'POR' && m.typemrp === 'S').forEach((m) => { bought[m.m_product_id] = 1; });
    Object.keys(bought).forEach((id) => { const pr = trx.get('m_product', Number(id)), po = trx.find('m_product_po', { m_product_id: Number(id) }).filter((x) => x.iscurrentvendor === 'Y' && x.isactive !== 'N')[0];
      if (pr && po) materials[pr.value] = { rate: Number(po.pricepo), unit: uom(pr.c_uom_id), desc: pr.name, lead_days: Number(po.deliverytime_promised) }; });
    const resEl = trx.find('m_costelement', {}).filter((e) => mine(e) && e.costelementtype === 'R' && e.isactive !== 'N').map((e) => Number(e.m_costelement_id));
    const used = {}; trx.find('pp_order', { s_resource_id: plantId }).filter(mine).forEach((o) => trx.find('pp_order_node', { pp_order_id: o.pp_order_id }).forEach((n) => { if (n.s_resource_id != null) used[n.s_resource_id] = 1; }));
    Object.keys(used).forEach((id) => { const r = trx.get('s_resource', Number(id)), pr = r && trx.find('m_product', { s_resource_id: Number(id) }).filter(mine)[0]; if (!r || !pr) return;
      const c = trx.find('m_cost', { m_product_id: pr.m_product_id }).filter((x) => resEl.indexOf(Number(x.m_costelement_id)) >= 0)[0]; if (!c) return;
      const rt = trx.get('s_resourcetype', r.s_resourcetype_id) || {};
      labor[r.value] = { rate_per_day: Number(c.currentcostprice), unit: uom(rt.c_uom_id), trade: r.name, daily_capacity: Number(r.dailycapacity), productivity: {} }; });
    trx.say && trx.say('§LMS-RATES plant=' + plant.value + ' currency=' + cur.iso_code + ' materials=' + Object.keys(materials).length + ' labor=' + Object.keys(labor).length);
    return { meta: { name: cl.name + ' ERP plan rates', region: '', currency: cur.iso_code || '', currency2: '', exchange_rate: 1, source: 'ERP: current vendor PricePO (materials), standard cost of the work centre (labor); plant ' + plant.value,
      keyed_by: 'ERP search key (not an IFC class)' }, materials, labor, equipment: {}, equipment_allocation: {}, sequence: {}, work_packages: [] };
  }
  // The schedule TEMPLATE the plan implies, in the viewer's 4D template file shape (viewer/rates/4D_template*.json: meta / calendar / phases / dependencies). INFERRED from what the
  //   plan's own orders carry, nothing else: a phase = a made item (its order of work = the recipe depth, deepest first), its trades = the work centres of its routing, its rate =
  //   the routing step (units a cycle, time a cycle, setup); a dependency = a recipe line (component before parent); a purchase = a bought item with its vendor lead time.
  function planTemplate(trx, plantId) {
    const plant = trx.get('s_resource', plantId); if (!plant) return null;
    const client = Number(plant.ad_client_id), mine = (x) => Number(x.ad_client_id) === client, d10 = (v) => (v == null ? null : String(v).slice(0, 10));
    const orders = trx.find('pp_order', { s_resource_id: plantId }).filter((o) => mine(o) && o.docstatus !== 'VO' && o.docstatus !== 'CL'), made = {}, edges = {}, bought = {};
    for (const o of orders) { const pr = trx.get('m_product', o.m_product_id); if (!pr) continue;
      const ph = made[pr.value] = made[pr.value] || { id: pr.value, name: pr.name, low_level: Number(pr.lowlevel) || 0, trades: [], steps: {}, orders: 0, first_start: null }; ph.orders++;
      const st = d10(o.datestartschedule); if (st && (!ph.first_start || st < ph.first_start)) ph.first_start = st;
      const wf = trx.find('pp_order_workflow', { pp_order_id: o.pp_order_id })[0] || {};
      for (const n of trx.find('pp_order_node', { pp_order_id: o.pp_order_id })) { const r = n.s_resource_id != null ? trx.get('s_resource', n.s_resource_id) : null; if (r && ph.trades.indexOf(r.value) < 0) ph.trades.push(r.value);
        if (!ph.steps[n.name]) ph.steps[n.name] = { step: n.name, work_centre: r ? r.value : null, units_per_cycle: Number(n.unitscycles) || null, time_per_cycle: Number(n.duration) || 0, setup: Number(n.setuptime) || 0, time_unit: wf.durationunit || null }; }
      for (const bl of trx.find('pp_order_bomline', { pp_order_id: o.pp_order_id })) { const c = trx.get('m_product', bl.m_product_id); if (c) edges[c.value + '>' + pr.value] = { pred: c.value, succ: pr.value, type: 'FS', lag_days: 0, _why: 'recipe line: ' + c.name + ' goes into ' + pr.name }; } }
    trx.find('pp_mrp', { s_resource_id: plantId }).filter((m) => mine(m) && m.ordertype === 'POR' && m.typemrp === 'S').forEach((m) => { const pr = trx.get('m_product', m.m_product_id); if (!pr || bought[pr.value]) return;
      const po = trx.find('m_product_po', { m_product_id: pr.m_product_id }).filter((x) => x.iscurrentvendor === 'Y' && x.isactive !== 'N')[0], pl = trx.find('pp_product_planning', { m_product_id: pr.m_product_id }).filter(mine)[0] || {};
      bought[pr.value] = { id: pr.value, name: pr.name, lead_days: po ? Number(po.deliverytime_promised) : null, order_policy: pl.order_policy || null, order_period_days: pl.order_period != null ? Number(pl.order_period) : null }; });
    const list = Object.keys(made).map((v) => made[v]), deep = list.reduce((m, p) => Math.max(m, p.low_level), 0);
    const phases = list.sort((a, b) => b.low_level - a.low_level || (a.id < b.id ? -1 : 1)).map((p) => ({ id: p.id, name: p.name, sequence: deep - p.low_level + 1, trades: p.trades, steps: Object.keys(p.steps).map((k) => p.steps[k]), orders: p.orders, first_start: p.first_start }));
    const M = MTO(), rt = M ? M.rtOf(trx, plant) : null, DAYS = ['onmonday', 'ontuesday', 'onwednesday', 'onthursday', 'onfriday', 'onsaturday', 'onsunday'], on = rt ? DAYS.filter((d) => rt[d] === 'Y') : [];
    trx.say && trx.say('§LMS-TEMPLATE plant=' + plant.value + ' phases=' + JSON.stringify(phases.map((p) => [p.sequence, p.id, p.trades])) + ' dependencies=' + Object.keys(edges).length + ' purchases=' + Object.keys(bought).length + ' days a week=' + on.length);
    return { meta: { id: '4d_template_erp_' + plant.value, name: plant.name + ': programme template inferred from the ERP plan', version: '1', what: 'Phase skeleton read off the plan: recipes give the order of work, routings the rate of work, vendors the lead times.',
        inferred_from: 'PP_Order (+ BOM lines, routing steps) and PP_MRP of plant ' + plant.value + '; keyed by ERP search key, not IFC class' },
      calendar: { days_per_week: on.length, working_days: on.map((d) => d.slice(2)), project_start: phases.reduce((m, p) => (p.first_start && (!m || p.first_start < m) ? p.first_start : m), null) },
      phases, purchases: Object.keys(bought).sort().map((v) => bought[v]), dependencies: { within_level: Object.keys(edges).sort().map((k) => edges[k]) } };
  }
  return { doIt, rvDemand, crpDoIt, resourceLoad, masterSchedule, ratesPack, planTemplate };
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
  ctx.process.defineProcess(CRP_CLASS, function (SvrProcess) {
    function CRP() { SvrProcess.call(this); this.p = { plant: 0, type: null }; }
    CRP.prototype = Object.create(SvrProcess.prototype);
    CRP.prototype.prepare = function () {   // :83-101
      const pa = this.getParameter();
      for (let i = 0; i < pa.length; i++) { const n = pa[i].getParameterName(), v = pa[i].getParameter(); if (n === 'S_Resource_ID') this.p.plant = Number(v || 0); else if (n === 'ScheduleType') this.p.type = v; }
    };
    CRP.prototype.doIt = function () { const r = M.crpDoIt(this.get_TrxName(), this.p); if (!r.ok) throw new Error(r.msg); const self = this; (r.logs || []).forEach((l) => self.addLog(l)); return r.msg; };
    return CRP;
  });
}
export async function deactivate() {}
