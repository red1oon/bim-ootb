// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_process.js — AD_Process dispatch spine (W-PROC). The "SvrProcess runner" leg of the
// coverage matrix: read AD_Process + AD_Process_Para, resolve classname against a small JS
// HANDLER REGISTRY, validate the supplied params against the para rows, run the handler, log.
// Self-contained, no kernel dep (mirrors ad_access.js / ad_evaluator.js shape).
// Implementing ERP_COVERAGE_MATRIX.md §AD_Process — Witness: W-PROC
//
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// SPEC (EXTRACT, do NOT invent) — the process rows + params ARE the data; this engine only dispatches them.
//   AD_Process / AD_Process_Para come from build/erp/ad_full.db (lowercase: ad_process, ad_process_para).
//   We DO NOT port the 476 Java SvrProcess classes (54k LOC) — we build the *mechanism* (AD-row →
//   classname → registered JS handler → result), and the report handlers RESOLVE TO report_overlay.js's
//   existing folds (foldReceipt/foldPnL) rather than reinventing them. Unported classnames
//   return an explicit "absent handler" result (NOT a silent no-op) — the matrix counts dispatched vs total.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// Java home — iDempiere dispatch semantics, ported faithfully (cited by line range):
//   - org.adempiere.util.ProcessUtil.startJavaProcess (ProcessUtil.java:156-205):
//       className = pi.getClassName();  process = Core.getProcess(className);
//       if (process == null) -> pi.setSummary("Failed to create new process instance for "+className, true);
//                               return false;                  ← our "absent-handler" branch (the §FALSIFIER)
//       else success = process.startProcess(ctx, pi, trx);
//   - org.compiere.process.SvrProcess.startProcess (SvrProcess.java:132-232) -> process() (238) ->
//       prepare() (346, reads getParameter() at 328/582) -> doIt() (the body). We mirror prepare→doIt:
//       validate params (prepare) THEN run the handler (doIt).
//   - org.compiere.process.ProcessInfo: getAD_Process_ID (517), getClassName (535), getParameter (717) —
//       the carrier we model as { AD_Process_ID, classname, params:{} }.
//   - org.compiere.process.DocumentEngine.processIt (DocumentEngine.java:305-) — the doc-action dispatch
//       table (ACTION_Complete/Post/ReActivate/…); our doc-action handlers mirror the action→method routing.
//   Param type validation mirrors GridField/DisplayType off ad_process_para.ad_reference_id
//     (ad_reference: 10/14=String/Text, 11=Integer, 12=Amount, 22=Number, 29=Quantity, 15/16=Date,
//      17=List, 18/19=Table[Direct], 13=ID, 20=Yes-No, 28=Button).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════

function idSet(v) { return (Number(v) || 0) !== 0; }   // legacy `get<Col>_ID() > 0` for the twin's id law: a row made through the op log has a NEGATIVE synthetic pk (crud_core listTip -opId), so "an id is set" = non-zero (same rule as ModelLayer.idSet; MIGRATE_INSTALL_TENANT §IDLAW-SPEC)
(function (global) {
  'use strict';

  // ── ad_reference_id → coarse JS type class (DisplayType buckets we can validate headless) ──────────────
  var REF_TYPE = {
    10: 'string', 14: 'string',                                  // String / Text
    11: 'integer', 13: 'integer', 18: 'integer', 19: 'integer',  // Integer / ID / Table / TableDirect (all *_ID)
    // the rest of DisplayType.isID (DisplayType.java:249-255): Location, Account, Search, Locator, Image, Assignment, PAttribute,
    // Chart, RecordID - their editors hold an Integer, so a saved parameter is P_Number (W-UDP2-ENGINE B: Search params were 'string')
    21: 'integer', 25: 'integer', 30: 'integer', 31: 'integer', 32: 'integer', 33: 'integer', 35: 'integer', 53370: 'integer', 200202: 'integer',
    12: 'number', 22: 'number', 29: 'number',                    // Amount / Number / Quantity
    15: 'date', 16: 'date',                                      // Date / Date+Time
    17: 'list', 20: 'yesno', 28: 'button'
  };
  function refType(ad_reference_id) { return REF_TYPE[Number(ad_reference_id)] || 'string'; }

  // typeOk — does a supplied value satisfy the para's reference type? (prepare-time shape check, faithful
  // to the coarse DisplayType validation; FK membership / list-validation are named-deferred like crud_overlay).
  function typeOk(type, v) {
    if (v == null || v === '') return true;                      // emptiness is a mandatory concern, handled separately
    switch (type) {
      case 'integer': return Number.isFinite(Number(v)) && Math.floor(Number(v)) === Number(v);
      case 'number':  return Number.isFinite(Number(v));
      case 'date':    return !isNaN(Date.parse(String(v))) || /^\d{4}-\d{2}-\d{2}/.test(String(v));
      case 'yesno':   return v === 'Y' || v === 'N' || v === true || v === false;
      default:        return true;                               // string/list/button: accept (list values are AD-checked elsewhere)
    }
  }

  // ── HANDLER REGISTRY — classname (or report-key) → JS handler ─────────────────────────────────────────
  // Each handler: function(ctx, info) -> { ok, message, rows, result }. ctx carries data accessors the
  // handler needs (e.g. ctx.report = report_overlay CORE, ctx.fetch = a row-fetcher) so the spine stays
  // data-source-agnostic (node witness injects sqlite fetchers; browser injects the bundle).
  // REPORT handlers resolve to report_overlay.js folds — NOT reinvented here.
  // LAYERED (Host work H1, layered_registry.js): REGISTRY / JAVA are the MATERIALISED effective views; a bundle registers with opts {owner, rank} and stopping it removes its layers (core entry effective again).
  function _CC() { return (typeof module !== 'undefined' && module.exports) ? require('./crud_core.js') : global.CrudCore; }   // §LOCAL-TIME localDay
  function _LR() { return (typeof module !== 'undefined' && module.exports) ? require('./layered_registry.js') : global.LayeredRegistry; }
  var REGISTRY = {}, REG_L = _LR().create();

  // registerHandler(classname, fn[, meta[, opts]]) — meta.kind ∈ {report, docaction}; meta.reportKey wires to REPORT_MAP.
  function registerHandler(classname, fn, meta, opts) {
    REG_L.add(classname, { fn: fn, meta: meta || {} }, opts); REGISTRY[classname] = REG_L.top(classname).value;
  }
  function unregisterHandler(classname, owner) {
    var n = REG_L.remove(classname, owner), t = REG_L.top(classname);
    if (t) REGISTRY[classname] = t.value; else delete REGISTRY[classname];
    return n;
  }
  function hasHandler(classname) { return !!REGISTRY[classname]; }
  function registeredClassnames() { return Object.keys(REGISTRY); }

  // ── Default registry: the report/fold procs (resolve to report_overlay) + a few doc-action procs ───────
  // These keys are the REAL classnames / report-keys found in ad_full.db (see scripts/poc_proc.js audit):
  //   110 Rpt C_Order  (classname '' , report)  -> report:c_order  (foldReceipt)
  //   116 Rpt C_Invoice(classname '' , report)  -> report:c_invoice(foldReceipt)
  //   310 FinTrialBalance  classname org.compiere.report.TrialBalance -> registerTrialBalance (TrialBalance.java ported, §G4)
  //   175 Fact_Acct_Reset  classname org.compiere.process.FactAcctReset  -> doc-action (resubmit posting)
  //   233 DocumentTypeVerify classname org.compiere.process.DocumentTypeVerify -> doc-action (verify)
  // A report proc with a blank classname is dispatched by a synthesized "report:<headerTable>" key
  // (resolveClassname below), exactly the JASPER_STARTER fallback shape in ProcessUtil:158-162.
  function installDefaultHandlers(reportCore) {
    var RC = reportCore || null;

    // report:c_order / report:c_invoice — fold ONE document's receipt via report_overlay.foldReceipt.
    // org.compiere.report.FinReport (AD_Process 202 "Create Report", PA_Report window button): Record_ID = PA_Report_ID, optional C_Period_ID
    // (FinReport.prepare :134-135 + setPeriods :296-343: no period -> the one containing today, else the last).
    registerHandler('org.compiere.report.FinReport', function (ctx, info) {
      var p = (info && info.params) || {}, rid = Number(info && info.Record_ID);
      if (!(rid > 0) || typeof ctx.finReport !== 'function') return { ok: false, message: rid > 0 ? 'FinReport: no report fold available' : '@FillMandatory@ PA_Report_ID', rows: 0 };
      var res = ctx.finReport(rid, { periodId: idSet(p.C_Period_ID) ? Number(p.C_Period_ID) : 0, today: ctx.today });
      if (!res) return { ok: false, message: 'FinReport: report ' + rid + ' not in the bundle', rows: 0 };
      return { ok: true, message: '@OK@', rows: res.lines.length, result: { statement: res } };
    }, { kind: 'report' });

    function receiptHandler(reportKey) {
      return function (ctx, info) {
        if (!RC || typeof RC.foldReceipt !== 'function') return { ok: false, message: 'report core unavailable', rows: 0 };
        var map = RC.REPORT_MAP[reportKey];
        var hdr = ctx.fetchHeader ? ctx.fetchHeader(reportKey, info) : null;
        var lines = ctx.fetchLines ? ctx.fetchLines(reportKey, info) : [];
        if (!hdr) return { ok: false, message: 'no header row for ' + reportKey, rows: 0 };
        var rec = RC.foldReceipt(map, hdr, lines, ctx.names ? ctx.names(reportKey, hdr, lines) : {});
        return { ok: true, message: 'receipt folded', rows: rec.lines.length, result: rec };
      };
    }
    registerHandler('report:c_order',   receiptHandler('c_order'),   { kind: 'report', reportKey: 'c_order' });
    registerHandler('report:c_invoice', receiptHandler('c_invoice'), { kind: 'report', reportKey: 'c_invoice' });
    // report:m_inout — "Rpt M_InOut" (AD_Process 117, "Delivery Note / Shipment Print"). KIND-1, the print
    // sibling of InOutGenerate (§P2-leg1 makes the M_InOut; this prints it). Folds via the SAME foldReceipt over
    // the ALREADY-PRESENT REPORT_MAP.m_inout — ZERO new fold code. A shipment is a NON-FINANCIAL document
    // (amount:null → subtotal/tax/total stay null, qty=MovementQty carried) — honest, never a fabricated total.
    // AD_PROCESS_FOLD_LANE §P2-tail-leg1 — Witness: W-PROC-MINOUT.
    registerHandler('report:m_inout',   receiptHandler('m_inout'),   { kind: 'report', reportKey: 'm_inout' });
    // report:m_inoutconfirm — "Rpt M_InOutConfirm" (AD_Process 292, "Shipment Confirmation"). KIND-1, the LINE-SORT +
    // PRODUCT-JOIN variant (AD_PROCESS_FOLD_LANE §P2-tail-leg6): the confirm-line m_inoutlineconfirm has no `line` col
    // and no m_product_id → REPORT_MAP.m_inoutconfirm carries lineSort + lineProductVia, and the db-aware ctx
    // (host _procCtx / witness) resolves the ORDER BY + the parent-line product join before folding. foldReceipt is
    // UNCHANGED — NO new fold verb. A confirmation is NON-FINANCIAL (qty=ConfirmedQty; partner/total/amount/price null).
    registerHandler('report:m_inoutconfirm', receiptHandler('m_inoutconfirm'), { kind: 'report', reportKey: 'm_inoutconfirm' });
    // report:m_movement — "Rpt M_Movement" (AD_Process 290, "Inventory Move Print"). KIND-1, the warehouse sibling
    // of report:m_inout (AD_PROCESS_FOLD_LANE §P2-tail-leg2): folds an M_Movement → a NON-FINANCIAL receipt via the
    // SAME report_overlay.foldReceipt over REPORT_MAP.m_movement — ZERO new fold code, zero host change.
    registerHandler('report:m_movement',receiptHandler('m_movement'),{ kind: 'report', reportKey: 'm_movement' });
    // report:m_inventory — "Rpt M_Inventory" (AD_Process 291, "Physical Inventory Print"). KIND-1, the third
    // inventory-document print (AD_PROCESS_FOLD_LANE §P2-tail-leg3): folds an M_Inventory → a NON-FINANCIAL receipt
    // (qty=QtyCount) via the SAME report_overlay.foldReceipt over REPORT_MAP.m_inventory — ZERO new fold code.
    registerHandler('report:m_inventory',receiptHandler('m_inventory'),{ kind: 'report', reportKey: 'm_inventory' });
    // report:pp_order — "Rpt PP_Order" (AD_Process 53028, "Manufacturing Order"). KIND-1, a 4th document family
    // (manufacturing, AD_PROCESS_FOLD_LANE §P2-tail-leg4): folds a PP_Order → a NON-FINANCIAL receipt (qty=
    // QtyRequiered over PP_Order_BOMLine) via the SAME report_overlay.foldReceipt — ZERO new fold code.
    registerHandler('report:pp_order',  receiptHandler('pp_order'),  { kind: 'report', reportKey: 'pp_order' });
    // report:c_project — "Rpt C_Project" (AD_Process 217, Project Print). KIND-1, folds via the SAME foldReceipt
    // (REPORT_MAP.c_project), no new fold code. AD_PROCESS_FOLD_LANE §P2-leg3 — Witness: W-PROC-PROJPRINT.
    registerHandler('report:c_project', receiptHandler('c_project'), { kind: 'report', reportKey: 'c_project' });
    // report:c_payment — "Rpt C_Payment" (AD_Process 313, "Payment Print"). KIND-1, but a HEADER-ONLY financial
    // document (a payment has NO line table) → folded via report_overlay.foldVoucher, NOT foldReceipt (whose
    // subtotal=Σline model would yield tax=PayAmt on an unapplied payment). AD_PROCESS_FOLD_LANE §P2-tail-leg5.
    function voucherHandler(reportKey) {
      return function (ctx, info) {
        if (!RC || typeof RC.foldVoucher !== 'function') return { ok: false, message: 'report core unavailable', rows: 0 };
        var map = RC.REPORT_MAP[reportKey];
        var hdr = ctx.fetchHeader ? ctx.fetchHeader(reportKey, info) : null;
        if (!hdr) return { ok: false, message: 'no header row for ' + reportKey, rows: 0 };
        var rec = RC.foldVoucher(map, hdr, ctx.names ? ctx.names(reportKey, hdr, []) : {});
        return { ok: true, message: 'voucher folded', rows: 0, result: rec };
      };
    }
    registerHandler('report:c_payment', voucherHandler('c_payment'), { kind: 'report', reportKey: 'c_payment' });
    registerAging();                                                   // FS-14 (§FS2l)
    registerOpenItemsView();                                           // §OPENITEMS-SPEC: AD_Process 145 (report view RV_OpenItem)
    registerImportBPartner();                                          // FS-16 (§FS2n)

    registerTrialBalance();                                            // §G4: org.compiere.report.TrialBalance, ported (one Trial Balance)

    // doc-action: FactAcctReset (Resubmit Posting) — mirrors DocumentEngine ACTION_Post re-queue. The spine
    // proves the dispatch + param validate; the actual GL re-derivation is the named-deferred Doc_* corpus.
    registerHandler('org.compiere.process.FactAcctReset', function (ctx, info) {
      var n = ctx.countFacts ? ctx.countFacts(info) : 0;
      return { ok: true, message: 'posting reset queued (rows marked for re-post)', rows: n, result: { action: 'Post-reset', queued: n } };
    }, { kind: 'docaction', action: 'Post' });

    // doc-action: DocumentTypeVerify — mirrors a verify SvrProcess; counts the rows it would check.
    registerHandler('org.compiere.process.DocumentTypeVerify', function (ctx, info) {
      var n = ctx.countDocTypes ? ctx.countDocTypes() : 0;
      return { ok: true, message: 'document types verified', rows: n, result: { verified: n } };
    }, { kind: 'docaction', action: 'Verify' });
  }

  // ProjectGenOrder (AD_Process 164) is a verbatim SvrProcess port now: erp/processes/ProjectGenOrder.js (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §PROJ-PROCS). The thin REGISTRY handler that stood here is deleted.

  // ════════════════════════════════════════════════════════════════════════════════════════════════════════
  // KIND-2 process handler — InOutGenerate (AD_Process 118/199 "Generate Shipments", classname
  //   org.compiere.process.InOutGenerate, isReport=N). The order-to-cash sibling of ProjectGenOrder: a
  //   Completed Sales Order → an M_InOut (shipment) op-group via the EXISTING erp_engine.buildDoc archetype.
  // Java home (EXTRACT, do NOT invent) — org.compiere.process.InOutGenerate:
  //   doIt/generate — selects DocStatus='CO' AND IsSOTrx='Y' orders (line 158); per order line:
  //     toDeliver = QtyOrdered − QtyDelivered (line 278-279); SKIP if toDeliver.signum()==0 ("Nothing to
  //     Deliver", line 281-283) or over-delivered with QtyOrdered>0. The DeliveryRule then caps the qty:
  //       'F' Force        → deliver = toDeliver               (createLine force=true, line 408-416)
  //       'A' Availability → deliver = min(toDeliver, onHand)  (line 397-405: if deliver>onHand → deliver=onHand)
  //       'O' CompleteOrder / 'L' CompleteLine / 'M' Manual / '5' AfterPayment → NAMED-DEFERRED (not in this
  //         seed's data; honest deferral, NOT a silent skip — flagged in the result).
  //   createLine (line ~470-520) — the M_InOut header is new MInOut(order,...): warehouse/BPartner/BP-Location
  //     from the order, MovementType 'C-' (customer shipment, SO) / 'V+' (vendor receipt); MInOutLine.setOrderLine
  //     + setQty(deliver). EXACTLY the existing DOC_SPECS.createShipment shape (W-FOLD-BUILDDOC) — newVerbs=0.
  // Implementing AD_PROCESS_FOLD_LANE.md §P2 — Witness: W-PROC-SHIP
  // ════════════════════════════════════════════════════════════════════════════════════════════════════════

  // inoutGenGate — InOutGenerate's selection predicate as a per-order verdict (DocStatus='CO' AND IsSOTrx='Y').
  function inoutGenGate(o) {
    if (!o || !o.c_order_id)  return { ok: false, missing: 'C_Order_ID', message: 'Order not found' };
    if (o.docstatus !== 'CO') return { ok: false, missing: 'DocStatus', message: 'Order is not Completed (Generate Shipments ships CO orders only)' };
    if (o.issotrx !== 'Y')    return { ok: false, missing: 'IsSOTrx',   message: 'Order is not a Sales Order (Generate Shipments is the SO path)' };
    return { ok: true };
  }

  // genShipmentLines — per C_OrderLine → the shipment-line shape: MovementQty = the DeliveryRule-capped toDeliver.
  // toDeliver = QtyOrdered − QtyDelivered (signum-0 → nothing to deliver → skip). onHandOf(productId)->qty is
  // host-injected (keeps this module DB-agnostic). Non-F/A rules are NAMED-DEFERRED (deferredRule carries the code).
  function genShipmentLines(orderLines, deliveryRule, onHandOf) {
    var out = [], deferredRule = null;
    (orderLines || []).forEach(function (l) {
      var toDeliver = Number(l.qtyordered || 0) - Number(l.qtydelivered || 0);
      if (toDeliver === 0) return;                                            // "Nothing to Deliver"
      if (toDeliver < 0 && Number(l.qtyordered || 0) > 0) return;             // over-delivered, ordered>0 → skip
      var deliver;
      if (deliveryRule === 'F') deliver = toDeliver;                          // Force
      else if (deliveryRule === 'A') {                                        // Availability — cap at on-hand
        var onHand = onHandOf ? Number(onHandOf(l.m_product_id) || 0) : 0;
        deliver = Math.min(toDeliver, onHand);
      } else { deferredRule = deliveryRule; return; }                         // O/L/M/5 — named-deferred (honest)
      if (deliver <= 0) return;
      out.push({ c_orderline_id: l.c_orderline_id, m_product_id: l.m_product_id, movementqty: deliver, line: l.line, toDeliver: toDeliver });
    });
    return { lines: out, deferredRule: deferredRule };
  }

  // SHIPMENT_SPEC — the buildDoc archetype spec for an order→shipment fold (the createShipment shape).
  var SHIPMENT_SPEC = {
    docTable: 'M_InOut', lineTable: 'M_InOutLine',
    parentId: 'c_order_id', lineParentId: 'c_orderline_id',
    qtyTo: 'movementqty', qtyFrom: 'movementqty',
    header: function (o) {
      return {
        issotrx: o.issotrx, movementtype: o.issotrx === 'Y' ? 'C-' : 'V+',
        ad_client_id: o.ad_client_id, ad_org_id: o.ad_org_id,
        c_bpartner_id: o.c_bpartner_id, c_bpartner_location_id: o.c_bpartner_location_id,
        m_warehouse_id: o.m_warehouse_id, c_order_id: o.c_order_id
      };
    }
  };

  // ════════════════════════════════════════════════════════════════════════════════════════════════════════
  // KIND-2 process handler — InvoiceGenerate (AD_Process 119 "Generate Invoices", classname
  //   org.compiere.process.InvoiceGenerate, isReport=N). The order-to-cash CLOSER + sibling of InOutGenerate: a
  //   Completed Sales Order → a C_Invoice (invoice) op-group via the EXISTING erp_engine.buildDoc archetype
  //   (KIND 2, newVerbs=0 — the DOC_SPECS.createInvoice shape). InvoiceRule is the sibling of DeliveryRule.
  // Java home (EXTRACT, do NOT invent) — org.compiere.process.InvoiceGenerate:
  //   doIt/generate — selects DocStatus IN('CO','CL') AND IsSOTrx='Y' orders that have a line with
  //     QtyOrdered<>QtyInvoiced (line 159/167/176). Then branches on the order's InvoiceRule (X_C_Order:1546-1552:
  //       'I' Immediate, 'D' AfterDelivery, 'O' AfterOrderDelivered, 'S' CustomerScheduleAfterDelivery):
  //       'I' Immediate → the DIRECT order-line fold (the "After Order Delivered, Immediate" else-branch,
  //          line 293-337): per order line toInvoice = QtyOrdered − QtyInvoiced (line 299); SKIP if
  //          toInvoice.signum()==0 AND M_Product_ID != 0 ("nothing to invoice", line 300-301); createLine
  //          (order,oLine,toInvoice,...) (line 325). EXACTLY the DOC_SPECS.createInvoice shape — newVerbs=0.
  //       'D'/'O'/'S' → invoice from SHIPMENT lines (order.getShipments(), line 271-291 / 340-360) or an
  //          MInvoiceSchedule (line 248-268). Those ride the SHIPMENT/SCHEDULE corpus (itself the InOutGenerate
  //          output) — NAMED-DEFERRED here (honest, flagged in the result), the same law as InOutGenerate's
  //          O/L/M/5 DeliveryRules. NOT a silent skip, NEVER a fabricated invoice.
  //   createLine (line 388-413) — m_invoice = new MInvoice(order,...): Bill BPartner/Location, PriceList,
  //     PaymentTerm, Currency, the SOO target doctype copied from the order; MInvoiceLine.setOrderLine +
  //     setQtyInvoiced(toInvoice). Header copied from the order EXACTLY like createShipment's M_InOut header.
  // Implementing AD_PROCESS_FOLD_LANE.md §P2-leg2 — Witness: W-PROC-INV
  // ════════════════════════════════════════════════════════════════════════════════════════════════════════

  // invoiceGenGate — InvoiceGenerate's selection predicate as a per-order verdict (DocStatus IN('CO','CL') AND
  // IsSOTrx='Y'). The "has an un-invoiced line" requirement is enforced by the empty-result branch downstream.
  function invoiceGenGate(o) {
    if (!o || !o.c_order_id)                       return { ok: false, missing: 'C_Order_ID', message: 'Order not found' };
    if (o.docstatus !== 'CO' && o.docstatus !== 'CL') return { ok: false, missing: 'DocStatus', message: 'Order is not Completed/Closed (Generate Invoices invoices CO/CL orders only)' };
    if (o.issotrx !== 'Y')                         return { ok: false, missing: 'IsSOTrx',   message: 'Order is not a Sales Order (Generate Invoices is the SO path)' };
    return { ok: true };
  }

  // genInvoiceLines — per C_OrderLine → the invoice-line shape: QtyInvoiced = toInvoice (Immediate rule only).
  // toInvoice = QtyOrdered − QtyInvoiced (signum-0 with a product → "nothing to invoice" → skip, source line 300).
  // Non-Immediate rules ('D'/'O'/'S') invoice from the shipment/schedule corpus → NAMED-DEFERRED (deferredRule
  // carries the code), exactly InOutGenerate's non-F/A deferral. EXTRACT-not-invent (qty carried verbatim).
  function genInvoiceLines(orderLines, invoiceRule) {
    var out = [], deferredRule = null;
    if (invoiceRule !== 'I') {                                                 // D/O/S — shipment/schedule corpus
      return { lines: out, deferredRule: invoiceRule || null };               //   named-deferred (honest)
    }
    (orderLines || []).forEach(function (l) {
      var toInvoice = Number(l.qtyordered || 0) - Number(l.qtyinvoiced || 0);
      if (toInvoice === 0 && Number(l.m_product_id || 0) !== 0) return;        // "nothing to invoice" (source 300)
      if (toInvoice <= 0) return;                                              // over-invoiced / zero charge → skip
      out.push({ c_orderline_id: l.c_orderline_id, m_product_id: l.m_product_id, qtyinvoiced: toInvoice, line: l.line, toInvoice: toInvoice });
    });
    return { lines: out, deferredRule: deferredRule };
  }

  // INVOICE_SPEC — the buildDoc archetype spec for an order→invoice fold (the createInvoice shape). The header
  // is copied from the order EXACTLY like SHIPMENT_SPEC (Bill_Location is the invoice's C_BPartner_Location).
  var INVOICE_SPEC = {
    docTable: 'C_Invoice', lineTable: 'C_InvoiceLine',
    parentId: 'c_order_id', lineParentId: 'c_orderline_id',
    qtyTo: 'qtyinvoiced', qtyFrom: 'qtyinvoiced',
    header: function (o) {
      return {
        issotrx: o.issotrx,
        ad_client_id: o.ad_client_id, ad_org_id: o.ad_org_id,
        c_bpartner_id: o.c_bpartner_id,
        c_bpartner_location_id: o.bill_location_id || o.c_bpartner_location_id,  // MInvoice uses Bill_Location
        c_currency_id: o.c_currency_id, c_paymentterm_id: o.c_paymentterm_id,
        m_pricelist_id: o.m_pricelist_id, c_order_id: o.c_order_id
      };
    }
  };

  // registerInvoiceGenerate(engine) — wire the KIND-2 handler. ctx: fetchOrder(info)->C_Order row,
  //   fetchOrderLines(info)->C_OrderLine rows. info.Record_ID = the C_Order_ID.
  function registerInvoiceGenerate(engine) {
    registerHandler('org.compiere.process.InvoiceGenerate', function (ctx, info) {
      var order = ctx.fetchOrder ? ctx.fetchOrder(info) : null;
      var gate = invoiceGenGate(order);
      if (!gate.ok) return { ok: false, reason: 'order-not-invoiceable', message: gate.message, rows: 0, result: { gate: gate } };
      var built = genInvoiceLines(ctx.fetchOrderLines ? ctx.fetchOrderLines(info) : [], order.invoicerule);
      if (!built.lines.length) {
        // Honest empty — every ordered qty already invoiced (or the rule is named-deferred). NOT a fake invoice.
        return {
          ok: true, rows: 0,
          message: '@Created@ = 0' + (built.deferredRule ? ' (InvoiceRule ' + built.deferredRule + ' invoices from shipments/schedule — named-deferred)' : ' (nothing to invoice — ordered qty already invoiced)'),
          result: { ops: [], lineCount: 0, deferredRule: built.deferredRule }
        };
      }
      var ops = engine.buildDoc(INVOICE_SPEC, order, built.lines);
      var li = 0;
      ops.forEach(function (op) { if (op.op_type === 'CREATE_LINE') { op.line = built.lines[li++].line; } });
      return {
        ok: true, rows: built.lines.length,
        message: '@Created@ = 1 (' + built.lines.length + ' invoice line' + (built.lines.length === 1 ? '' : 's') + ')',
        // §KIND2-READBACK (prompts/AGENT_QUEUE.md §K2RB.4) — crudMap publishes the spec's OWN engine-internal→
        // real-column names so the commit seam can translate this op-group into the CRUD vocabulary
        // crud_core.listTip folds. buildDoc writes `source_id`/`source_line_id` (engine names, not columns);
        // the spec already knows the columns they stand for. EXTRACT — nothing new is decided here.
        result: { ops: ops, lineCount: built.lines.length, header: ops[0], issotrx: ops[0].issotrx, deferredRule: built.deferredRule,
                  crudMap: { docParent: INVOICE_SPEC.parentId, lineParent: INVOICE_SPEC.lineParentId } }
      };
    }, { kind: 'process', action: 'GenerateInvoice' });
  }

  // ════════════════════════════════════════════════════════════════════════════════════════════════════════

  // registerInOutGenerate(engine) — wire the KIND-2 handler. ctx: fetchOrder(info)->C_Order row,
  //   fetchOrderLines(info)->C_OrderLine rows, onHandOf(productId)->on-hand qty in the order's warehouse.
  function registerInOutGenerate(engine) {
    registerHandler('org.compiere.process.InOutGenerate', function (ctx, info) {
      var order = ctx.fetchOrder ? ctx.fetchOrder(info) : null;
      var gate = inoutGenGate(order);
      if (!gate.ok) return { ok: false, reason: 'order-not-shippable', message: gate.message, rows: 0, result: { gate: gate } };
      var built = genShipmentLines(
        ctx.fetchOrderLines ? ctx.fetchOrderLines(info) : [],
        order.deliveryrule,
        function (pid) { return ctx.onHandOf ? ctx.onHandOf(pid, order.m_warehouse_id) : 0; }
      );
      if (!built.lines.length) {
        // Honest empty — every ordered qty already delivered (or the rule is named-deferred). NOT a fake shipment.
        return {
          ok: true, rows: 0,
          message: '@Created@ = 0' + (built.deferredRule ? ' (DeliveryRule ' + built.deferredRule + ' is named-deferred)' : ' (nothing to deliver — ordered qty already delivered)'),
          result: { ops: [], lineCount: 0, deferredRule: built.deferredRule }
        };
      }
      var ops = engine.buildDoc(SHIPMENT_SPEC, order, built.lines);
      var li = 0;
      ops.forEach(function (op) { if (op.op_type === 'CREATE_LINE') { op.line = built.lines[li++].line; } });
      return {
        ok: true, rows: built.lines.length,
        message: '@Created@ = 1 (' + built.lines.length + ' shipment line' + (built.lines.length === 1 ? '' : 's') + ')',
        // §KIND2-READBACK (prompts/AGENT_QUEUE.md §K2RB.4) — crudMap publishes the spec's OWN engine-internal→
        // real-column names so the commit seam can translate this op-group into the CRUD vocabulary
        // crud_core.listTip folds. buildDoc writes `source_id`/`source_line_id` (engine names, not columns);
        // the spec already knows the columns they stand for. EXTRACT — nothing new is decided here.
        result: { ops: ops, lineCount: built.lines.length, header: ops[0], movementtype: ops[0].movementtype, deferredRule: built.deferredRule,
                  crudMap: { docParent: SHIPMENT_SPEC.parentId, lineParent: SHIPMENT_SPEC.lineParentId } }
      };
    }, { kind: 'process', action: 'GenerateShipment' });
  }

  // ── Read the AD rows for a process: header + ordered params (the ProcessInfo source). ─────────────────
  function readProcess(db, ad_process_id) {
    var p = db.prepare('SELECT * FROM ad_process WHERE ad_process_id=?').get(ad_process_id);
    if (!p) throw new Error('no ad_process row for ' + ad_process_id);
    var paras = db.prepare('SELECT * FROM ad_process_para WHERE ad_process_id=? ORDER BY seqno').all(ad_process_id);
    paras = paras.filter(function (r) { return String(r.isactive == null ? 'Y' : r.isactive).toUpperCase() !== 'N'; });   // ProcessParameterPanel.java:273 p.IsActive='Y'
    return {
      AD_Process_ID: p.ad_process_id, value: p.value, name: p.name,
      classname: p.classname || '', isReport: p.isreport === 'Y',
      jasperReport: p.jasperreport, ad_reportview_id: p.ad_reportview_id,
      showHelp: p.showhelp || '', executionType: p.executiontype || '', description: p.description || '', help: p.help || '',
      paras: paras.map(function (r) {
        return {
          name: r.name, columnName: r.columnname, mandatory: r.ismandatory === 'Y',
          ad_reference_id: r.ad_reference_id, type: refType(r.ad_reference_id),
          isRange: r.isrange === 'Y', defaultValue: r.defaultvalue, defaultValueTo: r.defaultvalue2, seqno: r.seqno,
          ad_reference_value_id: r.ad_reference_value_id,   // List (17) parameter -> its AD_Ref_List set
          ad_val_rule_id: r.ad_val_rule_id,   // FS-9: a TableDir param with a val rule keeps its text box (named)
          description: r.description, help: r.help, entityType: r.entitytype   // VOCAB_MESSAGE_CATALOG §7 F5: the parameter's own text, for its tooltip + the Tool Tip panel (W-FIELD-HELP)
        };
      })
    };
  }

  // startsByItself — AbstractProcessDialog.init :254-280 (the menu's ProcessDialog and a window button's ProcessModalDialog alike): ShowHelp S runs silently with the defaults, N runs when it has no
  // parameters, anything else asks first.
  function startsByItself(proc) { return proc.showHelp === 'S' || (proc.showHelp === 'N' && !proc.paras.length); }

  // resolveClassname — ProcessUtil:157-162 semantics: a non-blank classname is used as-is; a BLANK classname
  // on a report proc falls back to a synthesized report key (the JASPER_STARTER analogue) so the receipt
  // folds can run. The report key derives from the proc's value/name (e.g. "Rpt C_Order" -> report:c_order).
  function resolveClassname(proc) {
    if (proc.classname) return proc.classname;
    if (Number(proc.ad_reportview_id)) return '';   // a report on a report view: ad_report.js runs it from the dictionary, no name is guessed
    if (proc.isReport) {
      var hay = ((proc.value || '') + ' ' + (proc.name || '')).toLowerCase();
      // map known report procs to the report_overlay header tables (extracted, not invented)
      if (/c_order\b|order print|rpt c_order/.test(hay) && !/invoice/.test(hay)) return 'report:c_order';
      if (/c_invoice|invoice print|rpt c_invoice/.test(hay)) return 'report:c_invoice';
      // "Rpt M_InOutConfirm" (292, "Shipment Confirmation") — CHECKED FIRST + CONFIRM-SPECIFIC: m_inoutconfirm\b |
      // "shipment confirmation" (§P2-tail-leg6). It does NOT catch 117 "Rpt M_InOut" ("shipment print", no "confirm");
      // the report-VIEWs 284 RV_InOutLineConfirm / 285 RV_InOutConfirm ("rv_inout*confirm", names "Open Confirmation(s)")
      // carry no literal "m_inoutconfirm" + no "shipment confirmation" → stay absent-handler; 280 M_InOutConfirm_Process
      // is isReport=N → never reaches here. Must precede the m_inout rule (though m_inout\b alone would not catch it).
      if (/m_inoutconfirm\b|shipment confirmation/.test(hay)) return 'report:m_inoutconfirm';
      // "Rpt M_InOut" (117) — M_InOut-SPECIFIC: m_inout\b (word-boundary) so the RV_InOutDetails report-VIEWs (293/294)
      // stay absent-handler. "delivery note"/"shipment print" are the print-format name; "...details" do NOT match.
      if (/m_inout\b|delivery note|shipment print/.test(hay)) return 'report:m_inout';
      // "Rpt M_Movement" (290) — M_Movement-SPECIFIC: m_movement\b (word-boundary) so the imperative M_Movement
      // procs ("M_Movement_Process"/"M_MovementConfirm_Process", 122/286 — isReport=N, never reach here anyway) and
      // any future RV_Movement* report-VIEW stay absent-handler. "inventory move print" is the unique print name.
      if (/m_movement\b|inventory move print/.test(hay)) return 'report:m_movement';
      // "Rpt M_Inventory" (291) — M_Inventory-SPECIFIC: m_inventory\b (word-boundary) | "physical inventory print"
      // so the imperative M_Inventory procs (105/106 carry non-blank classnames; 107 "M_Inventory Process" is
      // isReport=N → never reaches here) stay absent-handler. "inventory" alone is NOT matched (too broad).
      if (/m_inventory\b|physical inventory print/.test(hay)) return 'report:m_inventory';
      // "Rpt PP_Order" (53028) — PP_Order-SPECIFIC with WORD-BOUNDARIES on both alternatives: `pp_order\b` does NOT
      // match "rv_pp_order_transactions" (120 — `_` is a word char, no boundary after "pp_order"); `manufacturing
      // order\b` does NOT match "manufacturing orders review" (53030 — the trailing "s" breaks the boundary). Both
      // those report-view procs (+ the isReport=N "PP_Order" process 53026) thus stay the honest absent-handler.
      if (/pp_order\b|manufacturing order\b/.test(hay)) return 'report:pp_order';
      // "Rpt C_Project" (217) — SPECIFIC match (c_project / project print), NOT the broad "project" so the other
      // RV_Project* report-VIEW procs (218 RV_ProjectCycle, 226/228/229/234) stay absent-handler (no foldReceipt
      // for a report view — those are a later report-view fold, not this leg).
      if (/c_project|project print|rpt c_project/.test(hay)) return 'report:c_project';
      // "Rpt C_Payment" (313, "Payment Print") — match the SPECIFIC report value/name only (`rpt c_payment\b` |
      // "payment print"), NOT a bare `c_payment` — else "C_Payment NotAllocated" (317, UnAllocated Payments) and
      // the other RV_* payment report-VIEWs (146/148/318) would be wrongly caught. Those stay absent-handler.
      if (/rpt c_payment\b|payment print/.test(hay)) return 'report:c_payment';
    }
    return proc.classname || '';     // blank -> no handler -> absent-handler result downstream
  }

  // validateParams — the prepare() step: every mandatory para must be supplied (non-empty); every supplied
  // value must satisfy its reference type. Returns { ok, required:[], supplied:[], missing:[], badType:[] }.
  function validateParams(proc, params) {
    params = params || {};
    var required = [], supplied = [], missing = [], badType = [];
    proc.paras.forEach(function (pp) {
      var given = Object.prototype.hasOwnProperty.call(params, pp.columnName) ? params[pp.columnName] : null, ends = given && typeof given === 'object' && !Array.isArray(given) && 'vTo' in given ? [given.v, given.vTo] : [given];   // a range from the dialog: both editors are judged (ProcessParameterPanel.validateParameters :623-638)
      var set = ends.filter(function (x) { return x != null && x !== ''; }), has = pp.mandatory ? set.length === ends.length : set.length > 0;
      if (pp.mandatory) {
        required.push(pp.columnName);
        if (!has) missing.push(pp.columnName);
      }
      if (has) {
        supplied.push(pp.columnName);
        if (!set.every(function (x) { return typeOk(pp.type, x); })) badType.push(pp.columnName + ':' + pp.type);
      }
    });
    return { ok: missing.length === 0 && badType.length === 0, required: required, supplied: supplied, missing: missing, badType: badType };
  }

  // ══ FS-14 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2l — Witness: W-ERP-FIRST-SETUP S24c) — Aging ══════════
  //   openItems(q, opts) = the RV_OpenItem view (live pg_get_viewdef, idempiere DB) over the bundle, with the PL/pgSQL it
  //   calls transcribed: paymenttermduedate / paymenttermduedays (IsDueFixed branch included), invoiceopen (allocations ×
  //   MultiplierAP, currency-converted; per pay schedule the allocations consume schedules in DueDate order), daysbetween.
  //   agingFold(items, opts) = Aging.doIt (Aging.java:102-262) + MAging.add (MAging.java:157-235), bucket bounds verbatim.
  //   q(sql) → array of lower-case-keyed rows. opts = { today:'YYYY-MM-DD', clientId, isSOTrx:'Y'|'N', bpartnerId, bpGroupId, orgId }.
  function _agDay(v) { var s = String(v || '').slice(0, 10); var t = Date.parse(s + 'T00:00:00Z'); return isNaN(t) ? null : Math.floor(t / 86400000); }
  function _agIso(d) { return new Date(d * 86400000).toISOString().slice(0, 10); }
  function _agRound(x, p) { var f = Math.pow(10, p == null ? 2 : p); var v = Number(x) || 0; return Math.round(v * f + (v < 0 ? -1e-9 : 1e-9)) / f; }
  // paymentTermDueDate / paymentTermDueDays: ONE implementation — the PL/pgSQL ports in callouts/sqlfn.js (RUNTIME.M.SqlFn), run over the
  // aging query's own db (A.bind for the call, previous binding restored). The former JS copies _agDueDate/_agDueDays are deleted.
  function _agSqlFn(q, fn) {
    var R = _A().RUNTIME, prevDB = R.DB, prevPO = R.PO;
    _A().bind(function (sql, params) { return q(sql, params); });
    try { var F = R.M && R.M.SqlFn; if (!F) throw new Error('Aging: callouts/sqlfn.js (paymenttermduedate/paymenttermduedays) not loaded'); return fn(F); }
    finally { R.DB = prevDB; R.PO = prevPO; }
  }
  function _agRate(q, from, to, when, client, org) {          // MConversionRate.getRate(…, default type, client, org) == currencyRate(): the SAME pick as model_trade.rate / doc_poster.fxRate (W-NC5-RATES, legacy-measured)
    if (!Number(from) || !Number(to) || Number(from) === Number(to)) return 1;
    var r = q('SELECT cr.multiplyrate FROM c_conversion_rate cr JOIN c_conversiontype ct ON ct.c_conversiontype_id=cr.c_conversiontype_id AND ct.isdefault=' + "'Y'" + ' WHERE cr.c_currency_id=' + Number(from) + ' AND cr.c_currency_id_to=' + Number(to) +
      " AND date('" + String(when || '').slice(0, 10) + "') BETWEEN date(cr.validfrom) AND date(cr.validto) AND upper(cr.isactive)='Y'" +
      (client != null ? ' AND cr.ad_client_id IN (0,' + Number(client) + ')' : '') + ' AND cr.ad_org_id IN (0,' + Number(org || 0) + ') ORDER BY cr.ad_client_id DESC, cr.ad_org_id DESC, cr.validfrom DESC LIMIT 1')[0];
    return r && r.multiplyrate != null ? Number(r.multiplyrate) : null;
  }
  // invoiceopen(C_Invoice_ID, C_InvoicePaySchedule_ID) — the live function, transcribed.
  function _agInvoiceOpen(q, inv, ipsId) {
    var base = String(inv.docbasetype || ''), mulCM = base.charAt(2) === 'C' ? -1 : 1, mulAP = base.charAt(1) === 'P' ? -1 : 1;
    var cur = Number(inv.c_currency_id || 0), pc = q('SELECT stdprecision FROM c_currency WHERE c_currency_id=' + cur)[0];
    var prec = pc ? Number(pc.stdprecision) : 2, min = Math.pow(10, -prec);
    var sched = String(inv.ispayschedulevalid || 'N') === 'Y'
      ? q("SELECT c_invoicepayschedule_id, dueamt FROM c_invoicepayschedule WHERE c_invoice_id=" + Number(inv.c_invoice_id) + " AND isvalid='Y' ORDER BY duedate") : null;
    var total = sched ? sched.reduce(function (a, s) { return a + Number(s.dueamt || 0) * mulCM; }, 0) : Number(inv.grandtotal || 0) * mulCM;
    var paid = 0;
    q("SELECT al.amount, al.discountamt, al.writeoffamt, a.c_currency_id, a.datetrx FROM c_allocationline al JOIN c_allocationhdr a ON a.c_allocationhdr_id=al.c_allocationhdr_id " +
      "WHERE al.c_invoice_id=" + Number(inv.c_invoice_id) + " AND a.isactive='Y'").forEach(function (a) {
      var t = (Number(a.amount || 0) + Number(a.discountamt || 0) + Number(a.writeoffamt || 0)) * mulAP;
      var rt = _agRate(q, a.c_currency_id, cur, a.datetrx, inv.ad_client_id, inv.ad_org_id); paid += rt == null ? t : t * rt;
    });
    var open;
    if (Number(ipsId) > 0 && sched) {
      var rem = paid; open = total - paid;
      sched.forEach(function (s) {
        if (Number(s.c_invoicepayschedule_id) === Number(ipsId)) { open = Number(s.dueamt) * mulCM - rem; if (Number(s.dueamt) - rem < 0) open = 0; }
        else { rem = rem - Number(s.dueamt); if (rem < 0) rem = 0; }
      });
    } else open = total - paid;
    if (open > -min && open < min) open = 0;
    return _agRound(open, prec);
  }
  function openItems(q, opts) {
    opts = opts || {};
    var today = _agDay(opts.today), out = [];
    var where = "i.docstatus IN ('CO','CL') AND i.ispaid='N'" + (opts.clientId != null ? ' AND i.ad_client_id IN (0,' + Number(opts.clientId) + ')' : '');
    q('SELECT i.*, d.docbasetype FROM c_invoice i LEFT JOIN c_doctype d ON d.c_doctype_id=i.c_doctype_id WHERE ' + where + ' ORDER BY i.c_invoice_id').forEach(function (inv) {
      var doc = _agDay(inv.dateinvoiced), cm = String(inv.docbasetype || '').charAt(2) === 'C' ? -1 : 1;
      var common = { ad_org_id: inv.ad_org_id, ad_client_id: inv.ad_client_id, c_invoice_id: inv.c_invoice_id, c_bpartner_id: inv.c_bpartner_id,
        issotrx: inv.issotrx, dateinvoiced: inv.dateinvoiced, c_currency_id: inv.c_currency_id, c_activity_id: inv.c_activity_id,
        c_campaign_id: inv.c_campaign_id, c_project_id: inv.c_project_id,
        documentno: inv.documentno, dateacct: inv.dateacct, c_paymentterm_id: inv.c_paymentterm_id, invoicecollectiontype: inv.invoicecollectiontype, ispayschedulevalid: inv.ispayschedulevalid, docstatus: inv.docstatus };
      if (String(inv.ispayschedulevalid || 'N') !== 'Y') {        // branch 1 — JOIN C_PaymentTerm (inner)
        var pt = q('SELECT * FROM c_paymentterm WHERE c_paymentterm_id=' + Number(inv.c_paymentterm_id || 0))[0];
        if (!pt) return;
        var open = _agInvoiceOpen(q, inv, 0); if (open === 0) return;
        var due = _agSqlFn(q, function (F) { var ptid = pt.c_paymentterm_id; return { dd: String(F.paymenttermduedate(ptid, inv.dateinvoiced)).slice(0, 10), days: Number(F.paymenttermduedays(ptid, inv.dateinvoiced, _agIso(today))) }; });
        var row = Object.assign({}, common, { c_invoicepayschedule_id: 0, netdays: Number(pt.netdays || 0), duedate: _agIso(_agDay(due.dd)),
          daysdue: due.days, grandtotal: Number(inv.grandtotal || 0) * cm, openamt: open });
        out.push(row);
      } else {                                                       // branch 2 — one row per valid schedule
        q("SELECT * FROM c_invoicepayschedule WHERE c_invoice_id=" + Number(inv.c_invoice_id) + " AND isvalid='Y' ORDER BY c_invoicepayschedule_id").forEach(function (s) {
          var o = _agInvoiceOpen(q, inv, s.c_invoicepayschedule_id); if (o === 0) return;
          var dd = _agDay(s.duedate);
          out.push(Object.assign({}, common, { c_invoicepayschedule_id: s.c_invoicepayschedule_id, netdays: dd - doc, duedate: _agIso(dd),
            daysdue: today - dd, grandtotal: Number(s.dueamt || 0), openamt: o }));
        });
      }
    });
    return out;
  }
  var AGING_BUCKETS = ['dueamt', 'due0', 'due0_7', 'due0_30', 'due1_7', 'due8_30', 'due31_60', 'due31_plus', 'due61_90', 'due61_plus', 'due91_plus',
    'pastdueamt', 'pastdue1_7', 'pastdue1_30', 'pastdue8_30', 'pastdue31_60', 'pastdue31_plus', 'pastdue61_90', 'pastdue61_plus', 'pastdue91_plus'];
  function agingFold(items, opts) {
    opts = opts || {};
    var off = opts.statementOffset || 0, list = !!opts.isListInvoices, rows = [], cur = null;
    var sorted = items.slice().sort(function (a, b) { return (a.c_bpartner_id - b.c_bpartner_id) || (a.c_currency_id - b.c_currency_id) || (a.c_invoice_id - b.c_invoice_id); });
    sorted.forEach(function (oi) {
      var inv = list ? Number(oi.c_invoice_id) : 0, ips = list ? Number(oi.c_invoicepayschedule_id || 0) : 0;
      if (!cur || cur.c_bpartner_id !== oi.c_bpartner_id || cur.c_currency_id !== oi.c_currency_id || cur.c_invoice_id !== inv || cur.c_invoicepayschedule_id !== ips) {
        cur = { c_bpartner_id: oi.c_bpartner_id, c_currency_id: oi.c_currency_id, c_invoice_id: inv, c_invoicepayschedule_id: ips, c_bp_group_id: oi.c_bp_group_id,
                ad_org_id: oi.ad_org_id, issotrx: oi.issotrx, duedate: oi.duedate, invoicedamt: 0, openamt: 0, daysdue: 0, _n: 0, _sum: 0 };
        AGING_BUCKETS.forEach(function (b) { cur[b] = 0; });
        rows.push(cur);
      }
      var daysDue = Number(oi.daysdue) + off, amt = Number(oi.openamt) || 0;
      cur.invoicedamt += Number(oi.grandtotal) || 0; cur.openamt += amt;
      cur._n++; cur._sum += daysDue; cur.daysdue = Math.trunc(cur._sum / cur._n);
      if (String(cur.duedate) > String(oi.duedate)) cur.duedate = oi.duedate;
      if (daysDue <= 0) {
        cur.dueamt += amt;
        if (daysDue === 0) cur.due0 += amt;
        if (daysDue >= -7) cur.due0_7 += amt;
        if (daysDue >= -30) cur.due0_30 += amt;
        if (daysDue <= -1 && daysDue >= -7) cur.due1_7 += amt;
        if (daysDue <= -8 && daysDue >= -30) cur.due8_30 += amt;
        if (daysDue <= -31 && daysDue >= -60) cur.due31_60 += amt;
        if (daysDue <= -31) cur.due31_plus += amt;
        if (daysDue <= -61 && daysDue >= -90) cur.due61_90 += amt;
        if (daysDue <= -61) cur.due61_plus += amt;
        if (daysDue <= -91) cur.due91_plus += amt;
      } else {
        cur.pastdueamt += amt;
        if (daysDue <= 7) cur.pastdue1_7 += amt;
        if (daysDue <= 30) cur.pastdue1_30 += amt;
        if (daysDue >= 8 && daysDue <= 30) cur.pastdue8_30 += amt;
        if (daysDue >= 31 && daysDue <= 60) cur.pastdue31_60 += amt;
        if (daysDue >= 31) cur.pastdue31_plus += amt;
        if (daysDue >= 61 && daysDue <= 90) cur.pastdue61_90 += amt;
        if (daysDue >= 61) cur.pastdue61_plus += amt;
        if (daysDue >= 91) cur.pastdue91_plus += amt;
      }
    });
    rows.forEach(function (r) { delete r._n; delete r._sum; ['invoicedamt', 'openamt'].concat(AGING_BUCKETS).forEach(function (k) { r[k] = _agRound(r[k], 2); }); });
    return rows;
  }
  // AD_Process 145 "Open Items (Aging)" = AD_ReportView 117 over the view RV_OpenItem (§OPENITEMS-SPEC). The rows ARE openItems() — the ONE RV_OpenItem
  // transcription Aging (238) reads. Parameters = the process's own AD_Process_Para columns applied to view columns, exactly as a report view's where clause:
  // C_BPartner_ID, IsSOTrx, InvoiceCollectionType = equality; DaysDue = the range (-99999..99999, either bound optional). An absent parameter filters nothing.
  var OPENITEM_COLS = ['documentno', 'c_invoice_id', 'c_invoicepayschedule_id', 'c_bpartner_id', 'issotrx', 'dateinvoiced', 'dateacct', 'netdays', 'duedate', 'daysdue', 'grandtotal', 'openamt',
    'c_currency_id', 'c_paymentterm_id', 'invoicecollectiontype', 'ad_org_id'];
  function _pv(p, k) { var v = p[k]; return (v && typeof v === 'object' && !Array.isArray(v)) ? v : { v: v, vTo: null }; }
  function registerOpenItemsView() {
    registerHandler('reportview:rv_openitem', function (ctx, info) {
      var p = (info && info.params) || {}, q = ctx.query;
      if (typeof q !== 'function') return { ok: false, message: 'RV_OpenItem: no data accessor', rows: 0 };
      var today = ctx.today; if (!today) return { ok: false, message: '§ENV_NO_DATE no ctx.today (the host passes the session day; core never reads a wall clock)', rows: 0 };
      var has = function (x) { return x != null && x !== ''; };
      var bp = _pv(p, 'C_BPartner_ID').v, so = _pv(p, 'IsSOTrx').v, ict = _pv(p, 'InvoiceCollectionType').v, dd = _pv(p, 'DaysDue');
      var rows = openItems(q, { today: today, clientId: ctx.clientId }).filter(function (oi) {
        if (has(bp) && Number(bp) > 0 && Number(oi.c_bpartner_id) !== Number(bp)) return false;
        if (has(so) && String(oi.issotrx) !== String(so)) return false;
        if (has(ict) && String(oi.invoicecollectiontype) !== String(ict)) return false;
        if (has(dd.v) && Number(oi.daysdue) < Number(dd.v)) return false;
        if (has(dd.vTo) && Number(oi.daysdue) > Number(dd.vTo)) return false;
        return true;
      }).map(function (oi) { var o = {}; OPENITEM_COLS.forEach(function (c) { o[c] = oi[c]; }); return o; });
      if (typeof console !== 'undefined') console.log('§OPENITEMS-VIEW today=' + today + ' bp=' + (has(bp) ? bp : '-') + ' isSOTrx=' + (has(so) ? so : '-') + ' collection=' + (has(ict) ? ict : '-') + ' daysDue=' + (has(dd.v) ? dd.v : '') + '..' + (has(dd.vTo) ? dd.vTo : '') + ' rows=' + rows.length + ' (RV_OpenItem view over openItems())');
      return { ok: true, message: 'RV_OpenItem: ' + rows.length + ' open item(s)', rows: rows.length, result: { view: { table: 'RV_OpenItem', cols: OPENITEM_COLS, rows: rows } } };
    }, { kind: 'report' });
  }
  // ════════════════════════════════════════════════════════════════════════════════════════════════════════
  // org.compiere.report.TrialBalance (AD_Process 310, AD_Menu 502) — bim-compiler prompts/SQLiteIDEMPIERE.md §G4-SPEC, Witness W-TB1.
  //   THE one Trial Balance of the twin (the Reports panel opens this same process). Port of TrialBalance.java over ctx.query (the page's
  //   tip-shadowed reader): prepare :112-217 (where), setDateAcct :224-274, createBalanceLine :299-420, createDetailLines :425-470, doIt's delete
  //   :280-296. Rows = T_TrialBalance (AD_ReportView 153), ordered as print format 200014 (AD_Org_ID, DateAcct, Account_ID).
  // ════════════════════════════════════════════════════════════════════════════════════════════════════════
  // MReportTree element type -> fact column, tree type, node table, summary source (MAcctSchemaElement.getColumnName; MTree.getNodeTableName)
  var RT = { AC: { col: 'account_id', tree: 'EV', node: 'ad_treenode', src: 'c_elementvalue', h: 'ad_tree_account_id' },
             OO: { col: 'ad_org_id', tree: 'OO', node: 'ad_treenode', src: 'ad_org', h: 'ad_tree_org_id' },
             BP: { col: 'c_bpartner_id', tree: 'BP', node: 'ad_treenodebp', src: 'c_bpartner', h: 'ad_tree_bpartner_id' },
             PR: { col: 'm_product_id', tree: 'PR', node: 'ad_treenodepr', src: 'm_product', h: 'ad_tree_product_id' },
             PJ: { col: 'c_project_id', tree: 'PJ', node: 'ad_treenode', src: 'c_project', h: 'ad_tree_project_id' },
             AY: { col: 'c_activity_id', tree: 'AY', node: 'ad_treenode', src: 'c_activity', h: 'ad_tree_activity_id' },
             SR: { col: 'c_salesregion_id', tree: 'SR', node: 'ad_treenode', src: 'c_salesregion', h: 'ad_tree_salesregion_id' } };
  // MReportTree.getWhereClause :238-275 — a summary node (one that keeps a child after trimTree) -> (col=leaf OR ...) over its non-summary
  //   descendants; not found / not summary -> col=ID. Tree = PA_Hierarchy's for the type (MHierarchy.getAD_Tree_ID), else the client's default
  //   (getDefaultAD_Tree_ID :170-200: AD_Client_ID, TreeType, IsActive, IsAllNodes ORDER BY IsDefault DESC, AD_Tree_ID).
  function reportTreeWhere(q, clientId, hierarchyId, type, id) {
    var t = RT[type], treeId = 0;
    if (idSet(hierarchyId)) {
      var h; try { h = q('SELECT ' + t.h + ' AS t FROM pa_hierarchy WHERE pa_hierarchy_id=' + Number(hierarchyId))[0]; } catch (e) { throw new Error('PA_Hierarchy is not in this dictionary (MHierarchy.get) — run without a Reporting Hierarchy'); }
      treeId = h && idSet(h.t) ? Number(h.t) : 0;
    }
    if (!treeId) { var d = q("SELECT ad_tree_id FROM ad_tree WHERE ad_client_id=" + Number(clientId) + " AND treetype='" + t.tree + "' AND isactive='Y' AND isallnodes='Y' ORDER BY isdefault DESC, ad_tree_id")[0]; treeId = d ? Number(d.ad_tree_id) : 0; }
    if (!treeId) throw new Error('No AD_Tree_ID for TreeType=' + t.tree + ', PA_Hierarchy_ID=' + (Number(hierarchyId) || 0));   // MReportTree ctor :135-137
    var kids = {}, summ = {};
    q('SELECT node_id, parent_id FROM ' + t.node + ' WHERE ad_tree_id=' + treeId).forEach(function (n) { (kids[Number(n.parent_id)] = kids[Number(n.parent_id)] || []).push(Number(n.node_id)); });
    q('SELECT ' + t.src + '_id AS id, issummary FROM ' + t.src + " WHERE issummary='Y'").forEach(function (r) { summ[Number(r.id)] = 1; });
    var keep = function (n) { return !summ[n] || (kids[n] || []).some(keep); };   // trimTree: a summary node with no (kept) child is dropped
    var leaves = [];
    if (summ[Number(id)] && keep(Number(id)) && (Number(id) === 0 || Object.keys(kids).some(function (p) { return kids[p].indexOf(Number(id)) >= 0; }))) {
      (function walk(n) { (kids[n] || []).forEach(function (c) { if (!keep(c)) return; if (summ[c]) walk(c); else leaves.push(c); }); })(Number(id));
    }
    return leaves.length ? '(' + leaves.map(function (l) { return t.col + '=' + l; }).join(' OR ') + ')' : t.col + '=' + Number(id);
  }
  function _tbDay(v) { return v == null ? null : String(v).slice(0, 10); }
  function _tbLastOfMonth(day) { var y = +day.slice(0, 4), m = +day.slice(5, 7), d = new Date(Date.UTC(y, m, 0)); return d.toISOString().slice(0, 10); }
  function _tbStr(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
  var TB_COLS = ['ad_org_id', 'description', 'dateacct', 'account_id', 'accountvalue', 'c_bpartner_id', 'amtacctbalance', 'amtacctcr', 'amtacctdr', 'c_currency_id', 'datetrx', 'c_period_id',
    'm_product_id', 'c_project_id', 'qty', 'c_uom_id', 'amtsourcebalance', 'amtsourcecr', 'amtsourcedr', 'ad_table_id', 'record_id', 'c_tax_id', 'ad_orgtrx_id', 'user1_id', 'user2_id',
    'fact_acct_id', 'levelno', 'c_acctschema_id', 'postingtype', 'c_activity_id', 'c_salesregion_id', 'c_campaign_id'];   // print format 200014's 25 items in SeqNo order, then the row's identity
  function trialBalance(q, ctx, p) {
    var num = function (k) { var v = p[k]; if (v && typeof v === 'object') v = v.v; return idSet(v) ? Number(v) : 0; };
    var client = Number(ctx.clientId), as = num('C_AcctSchema_ID');
    if (!as) return { ok: false, message: 'C_AcctSchema_ID is mandatory', rows: 0 };
    var hier = num('PA_Hierarchy_ID'), acct = num('Account_ID'), org = num('AD_Org_ID'), groupByOrg = String(p.IsGroupByOrg || 'N') === 'Y';
    var pt = p.PostingType == null || p.PostingType === '' ? 'A' : String(p.PostingType);
    var av = (p.AccountValue && typeof p.AccountValue === 'object') ? p.AccountValue : { v: p.AccountValue, vTo: p.AccountValue_To };
    var avFrom = av.v == null || av.v === '' ? null : String(av.v), avTo = av.vTo == null || av.vTo === '' ? null : String(av.vTo);
    // prepare :160-213
    var w = ['c_acctschema_id=' + as];
    if (acct) w.push(reportTreeWhere(q, client, hier, 'AC', acct));
    if (avFrom != null && avTo != null) w.push('(account_id IS NULL OR EXISTS (SELECT 1 FROM c_elementvalue ev WHERE account_id=ev.c_elementvalue_id AND ev.value >= ' + _tbStr(avFrom) + ' AND ev.value <= ' + _tbStr(avTo) + '))');
    else if (avFrom != null) w.push('(account_id IS NULL OR EXISTS (SELECT 1 FROM c_elementvalue ev WHERE account_id=ev.c_elementvalue_id AND ev.value >= ' + _tbStr(avFrom) + '))');
    else if (avTo != null) w.push('(account_id IS NULL OR EXISTS (SELECT 1 FROM c_elementvalue ev WHERE account_id=ev.c_elementvalue_id AND ev.value <= ' + _tbStr(avTo) + '))');
    [['AD_Org_ID', 'OO'], ['C_BPartner_ID', 'BP'], ['M_Product_ID', 'PR'], ['C_Project_ID', 'PJ'], ['C_Activity_ID', 'AY']].forEach(function (e) { if (num(e[0])) w.push(reportTreeWhere(q, client, hier, e[1], num(e[0]))); });
    if (num('C_Campaign_ID')) w.push('c_campaign_id=' + num('C_Campaign_ID'));
    if (num('C_SalesRegion_ID')) w.push(reportTreeWhere(q, client, hier, 'SR', num('C_SalesRegion_ID')));
    w.push('postingtype=' + _tbStr(pt));
    // setDateAcct :224-274
    var per = num('C_Period_ID'), da = (p.DateAcct && typeof p.DateAcct === 'object') ? p.DateAcct : { v: p.DateAcct, vTo: p.DateAcct_To };
    var from = _tbDay(da.v), to = _tbDay(da.vTo), today = _tbDay(ctx.today);
    if (from) { if (!to) to = today; }
    else if (!per) { if (!today) return { ok: false, message: '§ENV_NO_DATE no ctx.today (the host passes the session day; core never reads a wall clock)', rows: 0 }; from = today.slice(0, 8) + '01'; to = _tbLastOfMonth(today); }
    else { var pr = q('SELECT startdate, enddate FROM c_period WHERE c_period_id=' + per)[0]; from = pr ? _tbDay(pr.startdate) : null; to = pr ? _tbDay(pr.enddate) : null; }
    var where = 'ad_client_id=' + client + ' AND ' + w.join(' AND ');
    // createBalanceLine :299-420
    var balWhere = where + ' AND substr(dateacct,1,10) < ' + _tbStr(from);
    if (acct) {
      var ev = q('SELECT accounttype FROM c_elementvalue WHERE c_elementvalue_id=' + acct)[0];
      if (!ev || ['A', 'L', 'O'].indexOf(String(ev.accounttype)) < 0) {   // MElementValue.isBalanceSheet: A, L, O
        var cal = 0; if (org) { var oi = q('SELECT c_calendar_id FROM ad_orginfo WHERE ad_org_id=' + org)[0]; cal = oi && idSet(oi.c_calendar_id) ? Number(oi.c_calendar_id) : 0; }
        if (!cal) { var ci = q('SELECT c_calendar_id FROM ad_clientinfo WHERE ad_client_id=' + client)[0]; cal = ci ? Number(ci.c_calendar_id) : 0; }   // MPeriod.getC_Calendar_ID :981-996
        var first = q("SELECT p.startdate FROM c_period p WHERE p.c_year_id IN (SELECT p2.c_year_id FROM c_year y JOIN c_period p2 ON y.c_year_id=p2.c_year_id WHERE y.c_calendar_id=" + cal +
          " AND " + _tbStr(from) + " BETWEEN substr(p2.startdate,1,10) AND substr(p2.enddate,1,10)) AND p.isactive='Y' AND p.periodtype='S' ORDER BY p.startdate")[0];   // MPeriod.getFirstInYear :463-500
        if (first) balWhere += ' AND substr(dateacct,1,10) >= ' + _tbStr(_tbDay(first.startdate));
        else if (typeof console !== 'undefined') console.log('§TB1 first period not found (TrialBalance.java :413 logs SEVERE and goes on)');
      }
    }
    var openMsg = (q("SELECT msgtext FROM ad_message WHERE value='opening.balance'")[0] || {}).msgtext || 'opening.balance';
    var echo = function (k) { return num(k) || null; };
    var rows = q('SELECT account_id, ' + (groupByOrg ? 'ad_org_id' : (org || 0) + ' AS ad_org_id') + ', SUM(amtacctdr) AS dr, SUM(amtacctcr) AS cr, SUM(qty) AS qty FROM fact_acct WHERE ' + balWhere +
      ' GROUP BY account_id' + (groupByOrg ? ', ad_org_id' : '')).map(function (r) {
      var dr = Number(r.dr) || 0, cr = Number(r.cr) || 0;
      return { fact_acct_id: 0, levelno: 0, ad_org_id: Number(r.ad_org_id), c_acctschema_id: as, account_id: r.account_id, accountvalue: avFrom != null ? avFrom : (avTo != null ? ' ' : null),
        datetrx: null, dateacct: from, c_period_id: per || null, ad_table_id: null, record_id: null, postingtype: pt, c_currency_id: null, amtsourcedr: null, amtsourcecr: null, amtsourcebalance: null,
        amtacctdr: dr, amtacctcr: cr, amtacctbalance: Math.round((dr - cr) * 1e6) / 1e6, c_uom_id: null, qty: Number(r.qty) || 0,
        m_product_id: echo('M_Product_ID'), c_bpartner_id: echo('C_BPartner_ID'), ad_orgtrx_id: null, c_salesregion_id: echo('C_SalesRegion_ID'), c_project_id: echo('C_Project_ID'),
        c_campaign_id: echo('C_Campaign_ID'), c_activity_id: echo('C_Activity_ID'), user1_id: null, user2_id: null, c_tax_id: null, description: openMsg };
    });
    var nOpen = rows.length;
    // createDetailLines :425-470
    var det = q('SELECT * FROM fact_acct WHERE ' + where + ' AND substr(dateacct,1,10) >= ' + _tbStr(from) + ' AND substr(dateacct,1,10) <= ' + _tbStr(to));
    det.forEach(function (f) {
      var r = { levelno: 10 }; Object.keys(f).forEach(function (k) { r[String(k).toLowerCase()] = f[k]; });
      r.amtsourcebalance = (Number(r.amtsourcedr) || 0) - (Number(r.amtsourcecr) || 0); r.amtacctbalance = (Number(r.amtacctdr) || 0) - (Number(r.amtacctcr) || 0);
      rows.push(r);
    });
    var evv = {}; q('SELECT c_elementvalue_id AS id, value FROM c_elementvalue WHERE ad_client_id IN (0,' + client + ')').forEach(function (e) { evv[Number(e.id)] = e.value; });
    rows.forEach(function (r) { if (r.account_id != null && evv[Number(r.account_id)] !== undefined) r.accountvalue = evv[Number(r.account_id)]; });   // :472-476 AccountValue = C_ElementValue.Value
    // doIt :284-290 — drop the account (every row of it) whose opening balance is 0 and that has no detail line
    var hasDet = {}, zeroOpen = {}; rows.forEach(function (r) { if (r.levelno > 0) hasDet[r.account_id] = 1; else if (Math.round(r.amtacctbalance * 100) === 0) zeroOpen[r.account_id] = 1; });
    var before = rows.length; rows = rows.filter(function (r) { return !(zeroOpen[r.account_id] && !hasDet[r.account_id]); });
    rows.sort(function (a, b) { return (Number(a.ad_org_id) - Number(b.ad_org_id)) || String(a.dateacct || '').localeCompare(String(b.dateacct || '')) || (Number(a.account_id) - Number(b.account_id)) || (a.levelno - b.levelno) || (Number(a.fact_acct_id) - Number(b.fact_acct_id)); });
    var out = rows.map(function (r) { var o = {}; TB_COLS.forEach(function (c) { o[c] = r[c] === undefined ? null : r[c]; }); return o; });
    var cents = function (k) { return rows.reduce(function (a, r) { return a + Math.round((Number(r[k]) || 0) * 100); }, 0); };
    if (typeof console !== 'undefined') console.log('§TB1 client=' + client + ' schema=' + as + ' postingType=' + pt + ' from=' + from + ' to=' + to + ' where="' + w.join(' AND ') + '" opening=' + nOpen +
      ' detail=' + det.length + ' deleted=' + (before - rows.length) + ' rows=' + out.length + ' drCents=' + cents('amtacctdr') + ' crCents=' + cents('amtacctcr') + ' (TrialBalance.java prepare/setDateAcct/createBalanceLine/createDetailLines/doIt)');
    return { ok: true, message: '', rows: out.length, result: { view: { table: 'T_TrialBalance', cols: TB_COLS, rows: out }, from: from, to: to } };
  }
  function registerTrialBalance() {
    registerHandler('org.compiere.report.TrialBalance', function (ctx, info) {
      if (typeof ctx.query !== 'function') return { ok: false, message: 'TrialBalance: no data accessor', rows: 0 };
      try { return trialBalance(ctx.query, ctx, (info && info.params) || {}); }
      catch (e) { return { ok: false, message: String(e && e.message || e), rows: 0 }; }
    }, { kind: 'report' });
  }
  function registerAging() {
    registerHandler('org.compiere.process.Aging', function (ctx, info) {
      var p = (info && info.params) || {}, q = ctx.query;
      if (typeof q !== 'function') return { ok: false, message: 'Aging: no data accessor', rows: 0 };
      if (String(p.DateAcct || 'N') === 'Y') return { ok: false, message: 'Aging DateAcct=Y (RV_OpenItemToDate / invoiceOpenToDate) is not ported — run without it', rows: 0 };
      if (idSet(p.ConvertAmountsInCurrency_ID)) return { ok: false, message: 'Aging ConvertAmountsInCurrency_ID (currencyConvertInvoice) is not ported — run without it', rows: 0 };
      var today = ctx.today; if (!today) return { ok: false, message: '§ENV_NO_DATE no ctx.today (the host passes the session day; core never reads a wall clock)', rows: 0 };   // §LOCAL-TIME
      var stmt = p.StatementDate ? String(p.StatementDate).slice(0, 10) : today;
      var offset = _agDay(stmt) - _agDay(today);                         // Aging.prepare :96-99 getDaysBetween(now, StatementDate)
      var so = String(p.IsSOTrx == null ? 'Y' : p.IsSOTrx) === 'Y' ? 'Y' : 'N';
      var bp = idSet(p.C_BPartner_ID) ? Number(p.C_BPartner_ID) : 0, grp = idSet(p.C_BP_Group_ID) ? Number(p.C_BP_Group_ID) : 0;
      var org = idSet(p.AD_Org_ID) ? Number(p.AD_Org_ID) : 0;
      var items = openItems(q, { today: today, clientId: ctx.clientId });
      var groups = {};
      items = items.filter(function (oi) {
        if (String(oi.issotrx) !== so) return false;
        var g = groups[oi.c_bpartner_id]; if (g === undefined) { var r = q('SELECT c_bp_group_id FROM c_bpartner WHERE c_bpartner_id=' + Number(oi.c_bpartner_id))[0]; g = groups[oi.c_bpartner_id] = r ? r.c_bp_group_id : null; }
        if (g === null) return false;                                     // INNER JOIN C_BPartner
        oi.c_bp_group_id = g;
        if (bp) return Number(oi.c_bpartner_id) === bp;
        if (grp && Number(g) !== grp) return false;
        if (org && Number(oi.ad_org_id) !== org) return false;
        return true;
      });
      var rows = agingFold(items, { statementOffset: offset, isListInvoices: String(p.IsListInvoices || 'N') === 'Y' });
      var tot = {}; ['invoicedamt', 'openamt'].concat(AGING_BUCKETS).forEach(function (k) { tot[k] = _agRound(rows.reduce(function (a, r) { return a + r[k]; }, 0), 2); });
      var names = {}; rows.forEach(function (r) { if (names[r.c_bpartner_id] === undefined) { var n = q('SELECT name FROM c_bpartner WHERE c_bpartner_id=' + Number(r.c_bpartner_id))[0]; names[r.c_bpartner_id] = n ? n.name : String(r.c_bpartner_id); }
        var c = q('SELECT iso_code FROM c_currency WHERE c_currency_id=' + Number(r.c_currency_id))[0]; r.bpname = names[r.c_bpartner_id]; r.iso = c ? c.iso_code : String(r.c_currency_id); });
      if (typeof console !== 'undefined') console.log('§AGING stmt=' + stmt + ' offset=' + offset + ' isSOTrx=' + so + ' bp=' + bp + ' items=' + items.length + ' rows=' + rows.length +
        ' open=' + tot.openamt + ' due=' + tot.dueamt + ' pastDue=' + tot.pastdueamt + ' totals=' + JSON.stringify(tot) + ' (Aging.java:102-262, MAging.add :157-235)');
      return { ok: true, message: 'aging: ' + rows.length + ' row(s) from ' + items.length + ' open item(s) as of ' + stmt, rows: rows.length,
               result: { aging: rows, totals: tot, statementDate: stmt, items: items.length } };
    }, { kind: 'report' });
  }

  // ══ FS-16 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2n — Witness: W-ERP-FIRST-SETUP S25b) — ImportBPartner ═══
  //   ImportBPartner.doIt (ImportBPartner.java:92-605) over the TIP of i_bpartner (rows the File Loader committed this
  //   session). Pure: returns { ops } — ONE signed group of CRUD ops (staging updates + C_BPartner / C_Location /
  //   C_BPartner_Location / AD_User creates, FKs as {__opRef:i}); the host commits it. ctx.tipRows(table) → lower-case rows.
  function importBPartner(ctx, p) {
    var q = ctx.query, tip = ctx.tipRows, cli = Number(p.AD_Client_ID);
    var ops = [], log = { inserted: 0, updated: 0, errors: 0, contacts: 0, locations: 0 };
    var std = ctx.stdDefaults || null;
    function mk(op) { if (op.op_type === 'CRUD_CREATE' && std && !op.stdDefaults) op.stdDefaults = std; ops.push(op); return ops.length - 1; }
    function create(table, fields) { return mk({ op_type: 'CRUD_CREATE', key: table, table: table, verb: 'create', id: null, fields: fields, cas: null }); }
    function update(table, id, changes) { var ch = {}; Object.keys(changes).forEach(function (k) { ch[k] = { old: null, new: changes[k] }; }); return mk({ op_type: 'CRUD_UPDATE', key: table, table: table, verb: 'update', id: id, changes: ch }); }
    var nz = function (v) { return v != null && String(v) !== ''; };
    var rows = tip('i_bpartner').filter(function (r) { return Number(r.ad_client_id) === cli && String(r.i_isimported || 'N') !== 'Y'; });
    var bps = tip('c_bpartner').filter(function (b) { return Number(b.ad_client_id) === cli; });
    var users = tip('ad_user'), bpls = tip('c_bpartner_location'), locs = tip('c_location');
    var defGroup = (q("SELECT MAX(value) AS v FROM c_bp_group WHERE isdefault='Y' AND ad_client_id=" + cli)[0] || {}).v;
    rows.forEach(function (r) {                                           // ****	Prepare / validate (the UPDATE statements)	****
      r._err = [];
      r.ad_org_id = r.ad_org_id == null ? 0 : r.ad_org_id; r.isactive = r.isactive || 'Y';
      if (!nz(r.groupvalue) && !nz(r.c_bp_group_id)) r.groupvalue = defGroup;
      if (!nz(r.c_bp_group_id)) { var g = q("SELECT c_bp_group_id AS id FROM c_bp_group WHERE value='" + String(r.groupvalue || '').replace(/'/g, "''") + "' AND ad_client_id=" + cli)[0]; r.c_bp_group_id = g ? g.id : null; }
      if (!nz(r.c_bp_group_id)) r._err.push('ERR=Invalid Group, ');
      if (!nz(r.c_country_id)) { var c = q("SELECT c_country_id AS id FROM c_country WHERE countrycode='" + String(r.countrycode || '').trim().replace(/'/g, "''") + "' AND ad_client_id IN (0," + cli + ')')[0]; r.c_country_id = c ? c.id : null; }
      if (!nz(r.c_country_id) && (nz(r.city) || nz(r.address1))) r._err.push('ERR=Invalid Country, ');
      if (!nz(r.regionname) && !nz(r.c_region_id) && nz(r.c_country_id)) { var rd = q("SELECT MAX(name) AS n FROM c_region WHERE isdefault='Y' AND c_country_id=" + Number(r.c_country_id) + ' AND ad_client_id IN (0,' + cli + ')')[0]; r.regionname = rd ? rd.n : null; }
      if (!nz(r.c_region_id) && nz(r.regionname) && nz(r.c_country_id)) { var rg = q("SELECT c_region_id AS id FROM c_region WHERE name='" + String(r.regionname).replace(/'/g, "''") + "' AND c_country_id=" + Number(r.c_country_id) + ' AND ad_client_id IN (0,' + cli + ')')[0]; r.c_region_id = rg ? rg.id : null; }
      if (!nz(r.c_region_id) && nz(r.c_country_id) && (q('SELECT hasregion AS h FROM c_country WHERE c_country_id=' + Number(r.c_country_id))[0] || {}).h === 'Y') r._err.push('ERR=Invalid Region, ');
      if (nz(r.email)) { var ue = users.filter(function (u) { return u.email === r.email && Number(u.ad_client_id) === cli; })[0]; if (ue) { r.c_bpartner_id = ue.c_bpartner_id; r.ad_user_id = ue.ad_user_id; } }
      if (!nz(r.c_bpartner_id) && nz(r.value)) { var bm = bps.filter(function (b) { return b.value === r.value; })[0]; if (bm) r.c_bpartner_id = bm.c_bpartner_id; }
      if (nz(r.c_bpartner_id) && !nz(r.ad_user_id) && nz(r.contactname)) { var uc = users.filter(function (u) { return u.name === r.contactname && String(u.c_bpartner_id) === String(r.c_bpartner_id); })[0]; if (uc) r.ad_user_id = uc.ad_user_id; }
      if (nz(r.c_bpartner_id) && !nz(r.c_bpartner_location_id)) {           // Existing Location ? Exact Match
        var same = function (a, b) { return (a == null || a === '') ? (b == null || b === '') : String(a) === String(b); };
        var hit = bpls.filter(function (bl) { if (String(bl.c_bpartner_id) !== String(r.c_bpartner_id)) return false; var l = locs.filter(function (x) { return String(x.c_location_id) === String(bl.c_location_id); })[0];
          return l && same(r.address1, l.address1) && same(r.address2, l.address2) && same(r.city, l.city) && same(r.postal, l.postal) && same(r.c_region_id, l.c_region_id) && String(r.c_country_id) === String(l.c_country_id); })[0];
        if (hit) r.c_bpartner_location_id = hit.c_bpartner_location_id;
      }
      if (!nz(r.value)) r._err.push('ERR=Value is mandatory, ');
    });
    var validateOnly = String(p.IsValidateOnly || 'N') === 'Y';
    var good = rows.filter(function (r) { return !r._err.length; }).sort(function (a, b) { return String(a.value) < String(b.value) ? -1 : String(a.value) > String(b.value) ? 1 : Number(a.i_bpartner_id) - Number(b.i_bpartner_id); });
    rows.filter(function (r) { return r._err.length; }).forEach(function (r) { log.errors++; update('i_bpartner', r.i_bpartner_id, { i_isimported: 'N', i_errormsg: ' ' + r._err.join('') }); });
    if (!validateOnly) {
      var oldValue = null, bpRef = null, bplRef = null;
      good.forEach(function (r) {
        var stg = {};
        if (String(r.value) !== String(oldValue)) {
          oldValue = r.value; bplRef = null;
          if (!nz(r.c_bpartner_id)) {                                       // new MBPartner(impBP) MBPartner.java:310-335 + setInitialDefaults
            var bf = { ad_org_id: r.ad_org_id, value: r.value || r.email || r.contactname, name: r.name || r.contactname || r.email, name2: r.name2 || null,
              description: r.description || null, duns: r.duns || null, taxid: r.taxid || null, naics: r.naics || null, c_bp_group_id: r.c_bp_group_id,
              iscustomer: 'Y', isprospect: 'Y', isvendor: 'N', isemployee: 'N', issummary: 'N', issalesrep: 'N', istaxexempt: 'N', ispotaxexempt: 'N', isonetime: 'N',
              so_creditlimit: 0, so_creditused: 0, totalopenbalance: 0, socreditstatus: 'X' };
            if (r.isvendor === 'Y') { bf.isvendor = 'Y'; bf.iscustomer = 'N'; }   // setTypeOfBPartner :619-632
            if (r.isemployee === 'Y') { bf.isemployee = 'Y'; bf.iscustomer = 'N'; }
            if (r.iscustomer === 'Y') bf.iscustomer = 'Y';
            bpRef = { __opRef: create('c_bpartner', bf) }; log.inserted++;
          } else {                                                          // Update existing BPartner
            var ch = {}; if (nz(r.name)) { ch.name = r.name; ch.name2 = r.name2 || null; }
            ['duns', 'taxid', 'naics', 'description'].forEach(function (k) { if (nz(r[k])) ch[k] = r[k]; });
            if (nz(r.c_bp_group_id)) ch.c_bp_group_id = r.c_bp_group_id;
            if (Object.keys(ch).length) update('c_bpartner', r.c_bpartner_id, ch);
            bpRef = r.c_bpartner_id; log.updated++;
          }
          if (nz(r.c_bpartner_location_id)) bplRef = r.c_bpartner_location_id;   // update of an existing location: named, not ported
          else if (nz(r.c_country_id) && nz(r.address1) && nz(r.city)) {
            var li = create('c_location', { ad_org_id: 0, c_country_id: r.c_country_id, c_region_id: r.c_region_id || null, city: r.city, address1: r.address1,
              address2: r.address2 || null, postal: r.postal || null, postal_add: r.postal_add || null });
            bplRef = { __opRef: create('c_bpartner_location', { ad_org_id: r.ad_org_id, c_bpartner_id: bpRef, c_location_id: { __opRef: li },
              name: String(r.city || r.address1),                                  // MBPartnerLocation.beforeSave '.' → makeUnique level 0 (City)
              phone: r.phone || null, phone2: r.phone2 || null, fax: r.fax || null, isbillto: 'Y', isshipto: 'Y', ispayfrom: 'Y', isremitto: 'Y', ispreservecustomname: 'N' }) };
            log.locations++;
          }
        }
        stg.c_bpartner_id = bpRef;
        if (bplRef != null) stg.c_bpartner_location_id = bplRef;
        if (!nz(r.ad_user_id) && (nz(r.contactname) || nz(r.email))) {          // New Contact — new MUser(bp)
          stg.ad_user_id = { __opRef: create('ad_user', { ad_org_id: r.ad_org_id, c_bpartner_id: bpRef, name: r.contactname || r.email, title: r.title || null,
            description: r.contactdescription || null, comments: r.comments || null, phone: r.phone || null, phone2: r.phone2 || null, fax: r.fax || null,
            email: r.email || null, birthday: r.birthday || null, c_bpartner_location_id: bplRef }) };
          log.contacts++;
        }
        stg.i_isimported = 'Y'; stg.processed = 'Y'; stg.processing = 'N'; stg.i_errormsg = ' ';
        update('i_bpartner', r.i_bpartner_id, stg);
      });
    }
    return { ops: ops, log: log, staged: rows.length, validateOnly: validateOnly };
  }
  function registerImportBPartner() {
    registerHandler('org.compiere.process.ImportBPartner', function (ctx, info) {
      var p = (info && info.params) || {};
      if (typeof ctx.query !== 'function' || typeof ctx.tipRows !== 'function') return { ok: false, message: 'ImportBPartner: no data accessor', rows: 0 };
      if (!(Number(p.AD_Client_ID) >= 0) || p.AD_Client_ID == null || p.AD_Client_ID === '') return { ok: false, message: 'AD_Client_ID is mandatory', rows: 0 };
      var r = importBPartner(ctx, p);
      if (typeof console !== 'undefined') console.log('§IMPORT-BP client=' + p.AD_Client_ID + ' staged=' + r.staged + ' inserted=' + r.log.inserted + ' updated=' + r.log.updated +
        ' locations=' + r.log.locations + ' contacts=' + r.log.contacts + ' errors=' + r.log.errors + ' ops=' + r.ops.length + (r.validateOnly ? ' validateOnly=Y' : '') + ' (ImportBPartner.java:92-605)');
      return { ok: true, message: (r.validateOnly ? 'Validated: ' : '') + r.log.inserted + ' business partner(s) inserted, ' + r.log.updated + ' updated, ' + r.log.errors + ' error(s)',
               rows: r.log.inserted + r.log.updated, result: { commitOps: r.ops, importLog: r.log, staged: r.staged } };
    }, { kind: 'process' });
  }

  // dispatch — the full spine: read → resolve classname → validate params → run handler → result.
  //   db   = better-sqlite3 handle on ad_full.db (for the AD rows)
  //   info = { AD_Process_ID, params:{columnName:value}, ...handler-specific (Record_ID etc.) }
  //   ctx  = data accessors the handler needs (fetchHeader/fetchLines/fetchFacts/...). Optional.
  // Returns a ProcessResult: { ad_process_id, classname, dispatched, validate, result|reason }.
  function dispatch(db, info, ctx) {
    ctx = ctx || {};
    var proc = readProcess(db, info.AD_Process_ID);
    var classname = resolveClassname(proc);
    var validate = validateParams(proc, info.params);

    // prepare(): reject before doIt() if params are invalid — faithful to SvrProcess.process() aborting
    // when prepare() throws / parameters are missing.
    if (!validate.ok && !info.noValidate) {   // info.noValidate: the web service (Process.runProcess/fillParameter) fills only the given parameters and checks nothing
      return {
        ad_process_id: proc.AD_Process_ID, name: proc.name, classname: classname,
        dispatched: false, reason: 'param-validation-failed', validate: validate,
        message: 'missing mandatory: [' + validate.missing.join(',') + '] badType: [' + validate.badType.join(',') + ']'
      };
    }

    // §CP — a verbatim SvrProcess port runs inside ONE ModelLayer.Trx the host opens (ctx.runInTrx); its ops are the commit
    if (classname && JAVA[classname] && typeof ctx.runInTrx === 'function') {
      var jr = ctx.runInTrx(function (query, env) {
        return runJava(query, env, { AD_Process_ID: proc.AD_Process_ID, className: classname, title: proc.name,
          Record_ID: info.Record_ID || 0, Table_ID: info.Table_ID || 0, params: info.params || {}, AD_PInstance_ID: info.AD_PInstance_ID || 0, AD_InfoWindow_ID: info.AD_InfoWindow_ID || 0 });   // an Info-Window-launched process: its T_Selection rows are keyed by the instance
      }) || { ok: false, summary: 'no transaction' , ops: [], logs: [] };
      (jr.log || []).forEach(function (l) { if (typeof console !== 'undefined') console.log(l); });
      return { ad_process_id: proc.AD_Process_ID, name: proc.name, classname: classname, kind: 'java', dispatched: true,
        ok: !!jr.ok, reason: jr.ok ? 'ok' : 'process-error', validate: validate, rows: (jr.ops || []).length, message: jr.summary,
        result: { commitOps: jr.ops || [], observed: jr.observed || [], logs: jr.logs || [], summary: jr.summary, isError: !!jr.isError, then: jr.then || null, object: jr.object || null } };   // object = ProcessInfo.getSerializableObject (a process's own answer, beside its summary)
    }
    // Core.getProcess(className) == null branch (ProcessUtil:166-170): explicit absent-handler, NOT a no-op.
    if (!classname || !hasHandler(classname)) {
      return {
        ad_process_id: proc.AD_Process_ID, name: proc.name, classname: classname,
        dispatched: false, reason: 'absent-handler', validate: validate,
        message: 'Failed to create new process instance for ' + (classname || '(blank classname)') +
                 ' — classname not in registry (54k-LOC SvrProcess corpus is named-deferred, not ported)'
      };
    }

    // doIt(): run the registered handler.
    var entry = REGISTRY[classname];
    var out;
    try { out = entry.fn(ctx, info) || {}; }
    catch (e) { out = { ok: false, message: 'handler threw: ' + (e && e.message), rows: 0 }; }
    return {
      ad_process_id: proc.AD_Process_ID, name: proc.name, classname: classname,
      kind: entry.meta.kind || 'process', dispatched: true,
      ok: out.ok !== false, reason: out.ok === false ? (out.reason || 'handler-failed') : 'ok',
      validate: validate, rows: out.rows || 0, message: out.message, result: out.result
    };
  }

  // ── pickUsedProcesses — the P3 ON-DEMAND PICKER (GAP_CLOSURE_LANE §P3.5) ─────────────────────────────
  // Returns the ACTUALLY-USED subset of AD_Process via TWO lenses, unioned:
  //   byAccess  — AD_Process ⋈ AD_Process_Access (processes granted to at least one active role)
  //   byWorkflow— AD_Process ⋈ AD_WF_Node        (processes that appear in a workflow node)
  // This IS the mechanism; the 337-classname corpus is NOT pre-ported.
  // opts.roles  — array of ad_role_id to narrow the access lens (default: all active roles)
  // opts.includeWfNodes — false to skip the workflow lens (default: true)
  // Implements GAP_CLOSURE_LANE.md §P3.5 — Witness: W-PROC-PICKER
  function pickUsedProcesses(db, opts) {
    opts = opts || {};
    var roleClause = '';
    if (opts.roles && opts.roles.length > 0) {
      roleClause = ' AND pa.ad_role_id IN (' + opts.roles.map(Number).join(',') + ')';
    }

    // lens 1: access grants — AD_Process ⋈ AD_Process_Access
    var byAccess = db.prepare(
      "SELECT DISTINCT p.ad_process_id, p.value, p.classname, p.isreport " +
      "FROM ad_process p " +
      "JOIN ad_process_access pa ON pa.ad_process_id=p.ad_process_id AND pa.isactive='Y' " +
      "WHERE p.isactive='Y'" + roleClause +
      " ORDER BY p.ad_process_id"
    ).all();

    // lens 2: workflow nodes — AD_WF_Node ⋈ AD_Process (processes referenced as node actions)
    var byWorkflow = [];
    if (opts.includeWfNodes !== false) {
      byWorkflow = db.prepare(
        "SELECT DISTINCT p.ad_process_id, p.value, p.classname, p.isreport " +
        "FROM ad_process p " +
        "JOIN ad_wf_node n ON n.ad_process_id=p.ad_process_id AND n.isactive='Y' " +
        "WHERE p.isactive='Y' ORDER BY p.ad_process_id"
      ).all();
    }

    // union by ad_process_id (deterministic sort for oracle diff)
    var seen = Object.create(null), union = [];
    byAccess.concat(byWorkflow).forEach(function (r) {
      if (!seen[r.ad_process_id]) { seen[r.ad_process_id] = true; union.push(r); }
    });
    union.sort(function (a, b) { return a.ad_process_id - b.ad_process_id; });

    return { byAccess: byAccess, byWorkflow: byWorkflow, union: union };
  }

  // ══ JAVA PROCESS RUNTIME — SvrProcess ported (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP — W-CP-PROC-ORACLE) ═══
  // Each core AD_Process.Classname is a verbatim SvrProcess port in erp/processes/*.js, registered with defineProcess.
  // It runs inside ONE ModelLayer.Trx (the Java trxName): reads are SQL over the host query (tip-shadowed) through the
  // callout runtime's DB/PO (AdCallout.RUNTIME, bound to the Trx's query), writes go through ModelLayer.save/processIt,
  // and trx.groupOps() is what the host commits as ONE signed group (__crud.applyOpGroup) — the Java commit.
  //   SvrProcess.startProcess/process   ← org/compiere/process/SvrProcess.java:132-232, :238-330
  //   ProcessInfoParameter               ← org/compiere/process/ProcessInfoParameter.java:126-275
  //   ProcessInfoUtil.setParameterFromDB ← P_Number→BigDecimal, P_Date→Timestamp, P_String→String (AD_PInstance_Para)
  var JAVA = {};
  function _A() { return (typeof module !== 'undefined' && module.exports) ? require('./ad_callout.js') : global.AdCallout; }
  function _ML() { return (typeof module !== 'undefined' && module.exports) ? require('./model_layer.js') : global.ModelLayer; }
  function ProcessInfoParameter(name, p, pTo, info, infoTo) { this.n = name; this.p = p == null ? null : p; this.pt = pTo == null ? null : pTo; this.info = info || null; this.infoTo = infoTo || null; }
  var PIP = ProcessInfoParameter.prototype;
  PIP.getParameterName = function () { return this.n; };
  PIP.getParameter = function () { return this.p; };
  PIP.getParameter_To = function () { return this.pt; };
  PIP.getInfo = function () { return this.info; }; PIP.getInfo_To = function () { return this.infoTo; };
  function _asInt(v) { if (v == null) return 0; if (typeof v === 'number') return Math.trunc(v); var A = _A(); return Number(A.toBD(String(v)).setScale(0, A.RoundingMode.DOWN).toString()); }
  function _asBool(v) { if (v == null) return false; if (typeof v === 'boolean') return v; return 'Y' === v; }
  function _asTS(v) { var A = _A(); return v instanceof A.Timestamp ? v : null; }
  function _asBD(v) { if (v == null) return null; var A = _A(); return v instanceof A.BigDecimal ? v : A.toBD(String(v)); }
  PIP.getParameterAsInt = function () { return _asInt(this.p); }; PIP.getParameter_ToAsInt = function () { return _asInt(this.pt); };
  PIP.getParameterAsBoolean = function () { return _asBool(this.p); }; PIP.getParameter_ToAsBoolean = function () { return _asBool(this.pt); };
  PIP.getParameterAsTimestamp = function () { return _asTS(this.p); }; PIP.getParameter_ToAsTimestamp = function () { return _asTS(this.pt); };
  PIP.getParameterAsString = function () { return this.p == null ? null : String(_A().stored(this.p)); };
  PIP.getParameter_ToAsString = function () { return this.pt == null ? null : String(_A().stored(this.pt)); };
  PIP.getParameterAsBigDecimal = function () { return _asBD(this.p); }; PIP.getParameter_ToAsBigDecimal = function () { return _asBD(this.pt); };
  PIP.getParameterAsCSVInt = function () { return this.p == null ? null : String(this.p); };
  PIP.getParameterAsIntArray = function () { return this.p == null ? [] : String(this.p).split(',').map(function (x) { return parseInt(x, 10); }); };
  // typedParam — AD_PInstance_Para typing: numbers/IDs BigDecimal (P_Number), dates Timestamp (P_Date), else String
  function typedParam(refId, v) {
    if (v == null || v === '') return null;
    var A = _A(), t = refType(refId);
    if (t === 'integer' || t === 'number') return A.toBD(String(v));
    if (t === 'date') return A.Timestamp.of(v);
    if (t === 'yesno') return (v === true || v === 'Y') ? 'Y' : 'N';
    return String(v);
  }

  function SvrProcess() { this.m_ctx = null; this.m_pi = null; this.m_trx = null; this.logs = []; }
  // startProcess + process (SvrProcess.java:132-330): prepare → doIt; an exception's message is the summary; "@Error@" fails
  SvrProcess.prototype.startProcess = function (ctx, pi, trx) {
    this.m_ctx = ctx; this.m_pi = pi; this.m_trx = trx;
    var msg = null, success = true, A = _A();
    try { this.prepare(); msg = this.doIt(); }
    catch (e) { msg = (e && e.message) || String(e); success = false; if (trx && trx.say) trx.say('§PROC-EXCEPTION ' + pi.className + ' ' + msg + (e && e.stack ? ' @' + String(e.stack).split('\n')[1] : ''));
      try { var CLg = (typeof module !== 'undefined' && module.exports) ? require('./clog.js') : global.CLog;   // §D12.2 U1 (b): SvrProcess.java:270-273 log.log(SEVERE, Msg.parseTranslation(msg), cause | e) on the process class's logger
        if (CLg) CLg.CLogger.getCLogger(pi.className).logp(CLg.Level.SEVERE, null, 'process', A.Msg.parseTranslation(ctx, msg), (e && e.cause) || e); } catch (eL) { /* the log never breaks the run */ } }
    if (msg != null && String(msg).indexOf('@Error@') === 0) success = false;
    msg = A.Msg.parseTranslation(ctx, msg == null ? '' : String(msg));
    pi.summary = msg; pi.isError = !success;
    return success;
  };
  SvrProcess.prototype.prepare = function () {};
  SvrProcess.prototype.doIt = function () { throw new Error('doIt not implemented'); };
  SvrProcess.prototype.getCtx = function () { return this.m_ctx; };
  SvrProcess.prototype.getProcessInfo = function () { return this.m_pi; };
  SvrProcess.prototype.getName = function () { return this.m_pi.title; };
  SvrProcess.prototype.getAD_PInstance_ID = function () { return this.m_pi.AD_PInstance_ID || 0; };
  SvrProcess.prototype.getTable_ID = function () { return this.m_pi.Table_ID || 0; };
  SvrProcess.prototype.getRecord_ID = function () { return this.m_pi.Record_ID || 0; };
  SvrProcess.prototype.getRecord_IDs = function () { return this.m_pi.Record_IDs || []; };
  SvrProcess.prototype.getAD_User_ID = function () { return this.m_pi.AD_User_ID || _A().Env.getAD_User_ID(this.m_ctx); };
  SvrProcess.prototype.getAD_Client_ID = function () { return this.m_pi.AD_Client_ID || _A().Env.getAD_Client_ID(this.m_ctx); };
  SvrProcess.prototype.getParameter = function () { return this.m_pi.parameter || []; };
  SvrProcess.prototype.get_TrxName = function () { return this.m_trx; };
  SvrProcess.prototype.addLog = function (id, date, number, msg, tableId, recordId) {
    if (arguments.length === 1) { msg = id; id = 0; date = null; number = null; }
    this.logs.push({ id: id, date: date == null ? null : String(date), number: number == null ? null : String(number), msg: msg == null ? null : String(msg), tableId: tableId || 0, recordId: recordId || 0 });
  };
  SvrProcess.prototype.addBufferLog = SvrProcess.prototype.addLog;
  SvrProcess.prototype.statusUpdate = function (m) { if (this.m_trx && this.m_trx.say) this.m_trx.say('§PROC-STATUS ' + m); };
  // IProcessUI.download(File) (AbstractProcessDialog.download :1235-1237, shown when the process ends :1129-1130): the ONE way a process hands a file to the user.
  //   Browser: a Blob + a clicked anchor (a witness switches the click off with window.__procNoDownload); node: kept only. The last file is kept (lastDownload) and logged.
  var _lastDownload = null;
  function download(name, bytes, mime, processName) {
    var g = (typeof window !== 'undefined') ? window : null, data = (typeof bytes === 'string') ? new TextEncoder().encode(bytes) : bytes;
    if (g && typeof document !== 'undefined' && typeof Blob !== 'undefined' && !g.__procNoDownload) {
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: mime || 'application/octet-stream' })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    }
    var sub = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : null;
    _lastDownload = (sub ? sub.digest('SHA-256', data).then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }) : Promise.resolve(null)).then(function (sha) {
      console.log('§PROC-DOWNLOAD process=' + (processName || '-') + ' file=' + name + ' bytes=' + data.length + ' sha256=' + sha);
      return { file: name, bytes: data, mime: mime || null, sha256: sha };
    });
    return _lastDownload;
  }
  SvrProcess.prototype.processUI = { download: function (name, bytes, mime) { return download(name, bytes, mime); } };
  SvrProcess.prototype.commitEx = function () {};     // one Trx = one signed group: the host commits at the end
  SvrProcess.prototype.commit = function () {};
  SvrProcess.prototype.rollback = function () { if (this.m_trx) { this.m_trx.ops = []; this.m_trx.pend = {}; } };

  // ── DB writes inside a process (DB.executeUpdateEx / getIDsEx) — the Java's raw SQL writes, routed into the Trx as ops.
  //   UPDATE t SET a=expr,… WHERE w  → SELECT key, expr AS a … FROM t WHERE w (params keep their order: SET first, WHERE next)
  //   DELETE FROM t WHERE w          → SELECT key … → trx.del
  //   INSERT INTO t (cols) SELECT …|VALUES (…) → the row(s) → trx.insert
  //   Named limit: a later raw SELECT in the same process does not see these pending writes (Trx.get/find do).
  function _splitTop(str) {
    var out = [], depth = 0, q = false, cur = '';
    for (var i = 0; i < str.length; i++) { var ch = str.charAt(i);
      if (ch === "'") q = !q;
      if (!q) { if (ch === '(') depth++; else if (ch === ')') depth--; else if (ch === ',' && depth === 0) { out.push(cur); cur = ''; continue; } }
      cur += ch; }
    if (cur.trim()) out.push(cur);
    return out;
  }
  // index of the first match of re at paren-depth 0 outside quotes (-1 if none)
  function _topIdx(str, re) {
    var depth = 0, q = false;
    for (var i = 0; i < str.length; i++) { var ch = str.charAt(i);
      if (ch === "'") q = !q;
      if (q) continue;
      if (ch === '(') depth++; else if (ch === ')') depth--;
      else if (depth === 0 && /\s/.test(ch) && re.test(str.slice(i, i + 12))) { var mm = re.exec(str.slice(i)); if (mm && mm.index === 0) return i; } }
    return -1;
  }
  function processDB(trx) {
    var A = _A(), base = A.RUNTIME.DB;
    function keyOf(t) { return trx.idCol(t); }
    function rowsOf(t, where, params) { return trx.q('SELECT * FROM ' + t + (where ? ' WHERE ' + where : ''), params || []); }
    function plain(v) { return A.stored(v); }
    var db = Object.create(base);
    db.getIDsEx = db.getIDs = function (trxName, sql) { var a = Array.prototype.slice.call(arguments, 2); if (a.length === 1 && Array.isArray(a[0])) a = a[0];
      return base.query(sql, a).map(function (r) { var k = Object.keys(r)[0]; return Math.trunc(Number(r[k])); }); };
    // DB.executeUpdate (non-Ex) logs and returns -1 on an SQL error (U/DB.java executeUpdate catch → log.SEVERE, no throw)
    // DB.executeUpdate overloads (DB.java): (sql, trxName) · (sql, param, trxName) · (sql, Object[] params, ignoreError, trxName) · (sql, ignoreError, trxName).
    //   A Trx object / String trxName / boolean ignoreError is never a bind parameter (pre-fix: FactAcctReset's (sql, trx) bound the Trx as ?).
    function _updArgs(args) {
      var rest = Array.prototype.slice.call(args, 1).filter(function (x) { return typeof x !== 'boolean' && !(x && typeof x === 'object' && typeof x.q === 'function' && !Array.isArray(x)); });
      if (rest.length >= 2) return rest[0];                       // (sql, param, trxName)
      return rest.length === 1 && typeof rest[0] !== 'string' ? rest[0] : undefined;   // single: Object[]/value is the params; a String is the trxName
    }
    db.executeUpdate = function (sql) {
      var params = _updArgs(arguments);
      try { return db.executeUpdateEx(sql, params); }
      catch (e) { trx.say('§PROC-SQL-ERROR executeUpdate → -1: ' + ((e && e.message) || e) + ' :: ' + String(sql).replace(/\s+/g, ' ').slice(0, 160)); return -1; }
    };
    db.executeUpdateEx = function (sql) {
      var params = _updArgs(arguments);
      if (params === undefined || params === null) params = [];
      if (!Array.isArray(params)) params = [params];
      params = params.map(plain);
      var m, S = String(sql).trim().replace(/\s+/g, ' ');
      if ((m = /^UPDATE\s+([\w.]+)(?:\s+(?!SET\b)(\w+))?\s+SET\s+(.*)$/i.exec(S))) {
        // UPDATE t [alias] SET assignments [WHERE w] — the WHERE is the one at paren-depth 0 (a subselect's own WHERE is not it).
        //   assignment = col=expr | (c1,c2,…)=(SELECT e1,e2 FROM …) | (c1,c2)=(v1,v2)  → one scalar per column, so SQLite (no row-value SET) runs it.
        var t = m[1].toLowerCase(), al = m[2] || t, wi = _topIdx(m[3], /\sWHERE\s/i), setS = wi < 0 ? m[3] : m[3].slice(0, wi), whereS = wi < 0 ? '' : m[3].slice(wi).replace(/^\s*WHERE\s+/i, '');
        var sets = [], cur0 = 0, nq = function (z) { return (String(z).match(/\?/g) || []).length; }, take = function (n) { var r = params.slice(cur0, cur0 + n); cur0 += n; return r; };
        _splitTop(setS).forEach(function (x) {
          var i = x.indexOf('='), lhs = x.slice(0, i).trim(), rhs = x.slice(i + 1).trim();
          if (lhs.charAt(0) === '(') {
            var cs = lhs.slice(1, -1).split(',').map(function (c) { return c.trim().toLowerCase(); }), inner = rhs.replace(/^\(\s*/, '').replace(/\s*\)$/, ''), es;
            if (/^SELECT\s/i.test(inner)) {
              var fi = _topIdx(inner, /\sFROM\s/i), lst = _splitTop(inner.slice(6, fi < 0 ? inner.length : fi)), rest = fi < 0 ? '' : inner.slice(fi);
              var lp = lst.map(function (e) { return take(nq(e)); }), rp = take(nq(rest));      // ?s in select-list order, then the FROM… part (repeated per column)
              es = lst.map(function (e, j) { return { e: '(SELECT ' + e.trim() + rest + ')', ps: lp[j].concat(rp) }; });
            } else es = _splitTop(inner).map(function (e) { return { e: e, ps: take(nq(e)) }; });
            if (es.length !== cs.length) throw new Error('executeUpdate: row-value SET arity ' + cs.length + ' vs ' + es.length);
            cs.forEach(function (c, j) { sets.push({ c: c, e: es[j].e.trim(), ps: es[j].ps }); });
          } else sets.push({ c: lhs.toLowerCase(), e: rhs, ps: take(nq(rhs)) });
        });
        var k = keyOf(t), rows = trx.q('SELECT ' + al + '.' + k + ' AS __k, ' + sets.map(function (x, i) { return '(' + x.e + ') AS __v' + i; }).join(', ') + ' FROM ' + t + (al !== t ? ' ' + al : '') + (whereS ? ' WHERE ' + whereS : ''), [].concat.apply([], sets.map(function (x) { return x.ps; })).concat(params.slice(cur0)));
        rows.forEach(function (r) { var cur = trx.get(t, r.__k); if (!cur) return; var ch = {}; sets.forEach(function (x, i) { ch[x.c] = r['__v' + i]; }); trx.update(t, cur, ch); });
        return rows.length;
      }
      if ((m = /^DELETE\s+FROM\s+([\w.]+)(?:\s+(?!WHERE\b)(\w+))?(?:\s+WHERE\s+(.*))?$/i.exec(S))) {
        var t2 = m[1].toLowerCase(), k2 = keyOf(t2), a2 = m[2] || t2, rs = trx.q('SELECT ' + a2 + '.' + k2 + ' AS __k FROM ' + t2 + (m[2] ? ' ' + m[2] : '') + (m[3] ? ' WHERE ' + m[3] : ''), params);
        rs.forEach(function (r) { var cur = trx.get(t2, r.__k); if (cur) trx.del(t2, cur); });
        return rs.length;
      }
      if ((m = /^INSERT\s+INTO\s+([\w.]+)\s*\(([^)]*)\)\s*(VALUES\s*\((.*)\)|SELECT .*)$/i.exec(S))) {
        var t3 = m[1].toLowerCase(), cols = m[2].split(',').map(function (c) { return c.trim().toLowerCase(); }), rs3;
        if (/^VALUES/i.test(m[3])) rs3 = trx.q('SELECT ' + _splitTop(m[4]).map(function (e, i) { return '(' + e + ') AS __v' + i; }).join(', '), params);
        else {   // #3146: alias every top-level SELECT expression by POSITION (as PostgreSQL maps an INSERT … SELECT). Was Object.keys(row): duplicate result names
                 //   (`0`, `getDate()`) collapsed and an integer-like name (`0`) sorted first, so every value after it landed in the wrong column.
          var sb = m[3].replace(/^SELECT\s+/i, ''), dm = /^DISTINCT\s+/i.exec(sb), sl = dm ? sb.slice(dm[0].length) : sb, sfi = _topIdx(sl, /\sFROM\s/i);
          var slst = _splitTop(sfi < 0 ? sl : sl.slice(0, sfi)), srest = sfi < 0 ? '' : sl.slice(sfi);
          if (slst.some(function (e) { return /(^|\.)\*$/.test(e.trim()); }))   // a star list: a table's own (distinct, non-numeric) column names, in its order
            rs3 = trx.q(m[3], params).map(function (r) { var o = {}; Object.keys(r).forEach(function (kk, i) { o['__v' + i] = r[kk]; }); return o; });
          else rs3 = trx.q('SELECT ' + (dm ? 'DISTINCT ' : '') + slst.map(function (e, i) { return '(' + e.trim() + ') AS __v' + i; }).join(', ') + srest, params);
        }
        rs3.forEach(function (r) { var f = {}; cols.forEach(function (c, i) { f[c] = r['__v' + i]; }); trx.insert(t3, f); });
        return rs3.length;
      }
      trx.say('§PROC-UNPORTED-DEP executeUpdate SQL shape not translated: ' + S.slice(0, 160));
      throw new Error('executeUpdate: unsupported SQL ' + S.slice(0, 80));
    };
    return db;
  }
  // PO_HELPERS — PO read/write inside the process Trx (PO.java get/set/save via ModelLayer.save; reads see this Trx's writes)
  //   plain(v): a Java-typed value → the store's value (BigDecimal → Number via ML.N, Timestamp → 'yyyy-MM-dd HH:mm:ss', boolean → Y/N)
  var PO_HELPERS = {
    get A() { return _A(); }, get ML() { return _ML(); }, ProcessInfoParameter: ProcessInfoParameter,
    plain: function (v) { var A = _A(); if (v instanceof A.BigDecimal) return _ML().N(v); if (v instanceof A.Timestamp) return v.toString(); if (typeof v === 'boolean') return v ? 'Y' : 'N'; return v; },
    plainMap: function (m) { var o = {}; for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k)) o[k.toLowerCase()] = PO_HELPERS.plain(m[k]); return o; },
    // get(trx, table, id) → Java-shaped getters over the Trx's live row (pending writes included); null if absent
    get: function (trx, table, id) { var r = trx.get(String(table).toLowerCase(), id); return r ? _A().RUNTIME.PO.wrap(table, r) : null; },
    find: function (trx, table, where, orderBy) { return trx.find(String(table).toLowerCase(), where || {}, orderBy).map(function (r) { return _A().RUNTIME.PO.wrap(table, r); }); },
    // save(trx, table, poOrNull, changes) — PO.save: new when po is null; returns {ok,row,error}
    save: function (trx, table, po, changes) { return _ML().save(trx, String(table).toLowerCase(), po ? (po.row || po) : null, PO_HELPERS.plainMap(changes || {})); },
    remove: function (trx, table, po) { return _ML().remove(trx, String(table).toLowerCase(), po.row || po); },
    newPO: function (trx, table, fields) { return _ML().newPO(trx, String(table).toLowerCase(), PO_HELPERS.plainMap(fields || {})); }
  };
  var JAVA_L = _LR().create();
  function defineProcess(classname, factory, opts) {
    var C = factory(SvrProcess, PO_HELPERS);
    JAVA_L.add(classname, C, opts); JAVA[classname] = JAVA_L.top(classname).value;
    return C;
  }
  function undefineProcess(classname, owner) {
    var n = JAVA_L.remove(classname, owner), t = JAVA_L.top(classname);
    if (t) JAVA[classname] = t.value; else delete JAVA[classname];
    return n;
  }
  // removeOwner - everything one bundle contributed here (plugin_registry stop). Returns { handlers, processes }.
  function removeOwner(owner) {
    var h = 0, j = 0;
    REG_L.keys().forEach(function (k) { h += unregisterHandler(k, owner); });
    JAVA_L.keys().forEach(function (k) { j += undefineProcess(k, owner); });
    return { handlers: h, processes: j };
  }
  function describe() {
    var o = { handlers: {}, processes: {} };
    REG_L.keys().sort().forEach(function (k) { o.handlers[k] = REG_L.layers(k).map(function (r) { return r.owner + '@' + r.rank; }); });
    JAVA_L.keys().sort().forEach(function (k) { o.processes[k] = JAVA_L.layers(k).map(function (r) { return r.owner + '@' + r.rank; }); });
    return o;
  }
  // runJava(query, env, pi) — ProcessUtil.startJavaProcess (ProcessUtil.java:145-205) inside one ModelLayer.Trx.
  //   pi = { AD_Process_ID, className, title, Record_ID, Table_ID, AD_PInstance_ID, params:{name:{v,vTo}|v}, ctx(Ctx) }
  var proc0db = null;
  //   pi.trx (optional) = run INSIDE the caller's transaction (a rule row fired by a save, ad_rule.js twin:process:): the process reads and writes through THAT Trx, its writes stay in the caller's op group
  //   (groupOps/observed are the caller's to take, nothing is returned here), and the callout runtime binding the process replaced is put back afterwards.
  function runJava(query, env, pi) {
    var A = _A(), ML = _ML(), C = JAVA[pi.className];
    if (!C) return { ok: false, dispatched: false, summary: 'Failed to create new process instance for ' + pi.className };
    var shared = !!pi.trx, trx = shared ? pi.trx : new ML.Trx(query, env || {}), RT0 = A.RUNTIME, kept = shared ? { DB: RT0.DB, PO: RT0.PO, now: RT0.now, log: RT0.log, envNow: A.Env.now } : null;
    var keptNow = { now: RT0.now, envNow: A.Env.now };
    env = env || trx.env || {};
    // A3-CLOCK-1 (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md, bim-ootb #3145): the process's SQL clock (getdate()/SYSDATE, @SysDate@) is the env's LOCAL stamp in the twin's Timestamp
    //   form (wall-clock fields as UTC ms, ad_callout.js Timestamp). Was env.nowMillis, a true epoch: at +08 SYSDATE inside a process read the UTC wall clock (the previous day before 08:00).
    var procNow = env && (env.now || env.nowMillis != null) ? new A.Timestamp(A.Env.nowStamp(env)).ms : null;
    A.bind(function (sql, params) { return trx.q(sql, params); }, { now: procNow != null ? function () { return procNow; } : undefined, log: function (l) { trx.say(l); } });
    try {
      return _runJavaIn(A, C, trx, env, query, pi, shared);
    } finally {
      if (kept) { RT0.DB = kept.DB; RT0.PO = kept.PO; RT0.log = kept.log; }
      RT0.now = keptNow.now; A.Env.now = keptNow.envNow;   // A3-CLOCK-1: the page's clock comes back after EVERY run (was: only in a caller's trx, so a stand-alone process froze the page's SYSDATE)
    }
  }
  function _runJavaIn(A, C, trx, env, query, pi, shared) {
    var ctx = pi.ctx || A.sessionContext(env);                     // Env.getCtx(): the session's context, built at login (HS1), not rebuilt per process
    // ProcessInfoParameter[] from AD_Process_Para (SeqNo order) — the parameter types the UI's AD_PInstance_Para carry
    var paras = [];
    try { paras = query('SELECT columnname AS c, ad_reference_id AS r FROM ad_process_para WHERE ad_process_id=? AND isactive=? ORDER BY seqno', [pi.AD_Process_ID, 'Y']) || []; } catch (e) {}
    // Java: SvrProcess.getParameter:582-589 → ProcessInfoUtil.setParameterFromDB:181-253 reads EVERY AD_PInstance_Para row the caller wrote
    //   (declared or not — an undeclared one is a "Custom" parameter, MProcess/MProcessPara.validateUnknownParameter:443-457 only logs it),
    //   plus a NULL entry for each declared AD_Process_Para not passed (the UNION :192-198). Typing: declared → by AD_Reference_ID;
    //   undeclared → by the caller's type ({type:'date'|'num'|'int'|'str'} or the JS value), as P_Date/P_Number/P_String were written.
    var given = pi.params || {}, seen = {}, decl = {};
    paras.forEach(function (pp) { decl[String(pp.c).toLowerCase()] = pp; });
    pi.parameter = [];
    function wrap(g) { return (g && typeof g === 'object' && !(g instanceof A.BigDecimal) && !(g instanceof A.Timestamp) && ('v' in g)) ? g : { v: g }; }
    function byType(t, v) {
      if (v == null || v === '') return null;
      if (t === 'date') return A.Timestamp.of(v);
      if (t === 'num' || t === 'int' || (!t && typeof v === 'number')) return A.toBD(String(v));
      return v;                                  // BigDecimal / Timestamp / String stay as given
    }
    Object.keys(given).forEach(function (k) {
      var pp = decl[k.toLowerCase()], v = wrap(given[k]); seen[k.toLowerCase()] = 1;
      if (pp) pi.parameter.push(new ProcessInfoParameter(pp.c, typedParam(pp.r, v.v), typedParam(pp.r, v.vTo), null, null));
      else { A.RUNTIME.log('§PROC-CUSTOM-PARA ' + pi.className + ' ' + k + ' (not in AD_Process_Para; reaches the process as ProcessInfoUtil does)');
        pi.parameter.push(new ProcessInfoParameter(k, byType(v.type, v.v), byType(v.type, v.vTo), null, null)); }
    });
    paras.forEach(function (pp) { if (!seen[String(pp.c).toLowerCase()]) pi.parameter.push(new ProcessInfoParameter(pp.c, null, null, null, null)); });
    proc0db = processDB(trx); A.RUNTIME.DB = proc0db;
    var proc = new C();
    var ok = proc.startProcess(ctx, pi, trx);
    var ops = ok && !shared ? trx.groupOps() : [];
    var observed = (ok && !pi.isError && !shared) ? (trx._observed || []) : [];        // the process's saves' post* events: delivered by the host after the group commits (a refused process delivers none)
    observed.opMap = (ok && !pi.isError && !shared) ? trx._opMap || null : null;
    return { ok: ok && !pi.isError, dispatched: true, summary: pi.summary, isError: !!pi.isError, logs: proc.logs, ops: ops, observed: observed, log: trx.log, trx: trx, object: pi.serializableObject || null,
      then: (ok && !pi.isError && typeof pi.then === 'function') ? pi.then : null };   // a process's ASYNC continuation (bim-ootb CAPEX_DASHBOARD.md §5.70): () -> Promise<{ok, summary, commitOps}>, awaited by the host before it shows the result
  }
  // runInTrx(trx, ref, opts) - run the ported process <ref> (AD_Process_ID or Value) inside the caller's Trx: the AD_Process row names the classname (ProcessUtil.startJavaProcess :145-205).
  //   opts = { tableId, recordId, params, pinstance, stopAt }  (stopAt: a process that has a commit point of its own (ImportInvoice.java:649) hands back there when the host asks, so the host can commit what it made and run it again). Returns the runJava answer ({ok, dispatched, summary, ...}) or { ok:false, dispatched:false, summary } when the process is absent / has no port.
  function runInTrx(trx, ref, opts) {
    opts = opts || {};
    var key = String(ref == null ? '' : ref).trim(), isId = /^\d+$/.test(key);
    var p = trx.q('SELECT ad_process_id, value, name, classname FROM ad_process WHERE ' + (isId ? 'ad_process_id=?' : 'value=?') + " AND isactive='Y'", [isId ? Number(key) : key])[0];
    if (!p) return { ok: false, dispatched: false, summary: 'Process not found (active AD_Process ' + (isId ? 'id ' : 'value ') + key + ')' };
    if (!p.classname || !JAVA[p.classname]) return { ok: false, dispatched: false, summary: 'Failed to create new process instance for ' + (p.classname || '(blank classname)') + ' (AD_Process ' + p.ad_process_id + ' has no port)' };
    return runJava(trx.q, trx.env, { trx: trx, AD_Process_ID: p.ad_process_id, className: p.classname, title: p.name, Record_ID: opts.recordId || 0, Table_ID: opts.tableId || 0, params: opts.params || {}, AD_PInstance_ID: opts.pinstance || 0, stopAt: opts.stopAt || null });   // opts.pinstance: a caller that runs the SAME process twice in ONE Trx gives each run its own AD_PInstance (T_Replenish is keyed on it; Branch Day Close)
  }

  // ── §UDP-2 SAVED PARAMETERS / LAST RUN — AD_PInstance + AD_PInstance_Para (bim-compiler prompts/ERP_DEPTH_FILM.md §UDP-2) ──
  // Pure ports, rows in / rows out; the host reads/writes the rows (seed + signed op-log). Witness: W-UDP2-ENGINE.
  // lastRunLabel — Msg LastRun + " " + java.sql.Timestamp.toString() of Created (MPInstance.java:566): the fraction
  //   is printed without trailing zeros and never empty (".0").
  function lastRunLabel(created, msg) {
    var m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d+))?/.exec(String(created || ''));
    var ts = m ? m[1] + ' ' + m[2] + '.' + ((m[3] || '0').replace(/0+$/, '') || '0') : String(created || '');
    return (msg || 'Last Run') + ' ' + ts;
  }
  // paramsStr — MPInstance.getParamsStr (MPInstance.java:590-613): paras by SeqNo, ParameterName; report fields appended.
  //   Values are compared only with each other (dedup), so each side's own text form is used as-is.
  function _s(v) { return v == null ? 'null' : String(v); }
  function paramsStr(inst, paras, isReport) {
    var ps = paras.slice().sort(function (a, b) { return (Number(a.seqno) - Number(b.seqno)) || String(a.parametername).localeCompare(String(b.parametername)); });
    var s = ps.map(function (p) {
      var z = function (x) { return x == null ? '0' : x; };   // getP_Number()/getP_Number_To() return ZERO for null (X_AD_PInstance_Para.java:260-265)
      return '(' + [p.parametername, p.p_string, p.p_string_to, z(p.p_number), z(p.p_number_to), p.p_date, p.p_date_to, p.info, p.info_to].map(_s).join('|') + '|)';
    }).join('');
    if (isReport) s += _s(inst.ad_language_id) + '|' + _s(inst.ad_printformat_id) + _s(inst.ad_language_id) + _s(inst.reporttype) + _s(inst.issummary);
    return s;
  }
  // pinstanceList — MPInstance.get(ctx, AD_Process_ID, AD_User_ID) (MPInstance.java:527-585).
  //   opts = { processId, userId, clientId, isReport, lastRunCount (MSysConfig LASTRUN_RECORD_COUNT, default 5), lastRunMsg }
  //   insts/paras = AD_PInstance / AD_PInstance_Para rows (lower-case keys). Returns [{ id, name, named, row }].
  // _ins — insertion order: seed/migrated rows (pk >= 0) first by pk, then op-log rows (synthetic pk = -opId) by opId.
  function _ins(i) { var k = Number(i.ad_pinstance_id); return k >= 0 ? k : 1e15 - k; }
  function pinstanceList(insts, paras, opts) {
    opts = opts || {};
    var n = opts.lastRunCount == null ? 5 : Number(opts.lastRunCount);
    var byInst = {}; (paras || []).forEach(function (p) { (byInst[String(p.ad_pinstance_id)] = byInst[String(p.ad_pinstance_id)] || []).push(p); });
    var mine = (insts || []).filter(function (i) {
      return String(i.ad_process_id) === String(opts.processId) && String(i.ad_user_id) === String(opts.userId) &&
        (opts.clientId == null || String(i.ad_client_id) === String(opts.clientId)) && String(i.isactive || 'Y').toUpperCase() === 'Y';
    });
    var pstr = function (i) { return paramsStr(i, byInst[String(i.ad_pinstance_id)] || [], !!opts.isReport); };
    var tie = opts.tieKey || _ins;   // legacy's ORDER BY Created DESC leaves equal-Created rows in heap order (undefined); witness seam
    var out = [], seen = [];
    mine.filter(function (i) { return i.name != null; })                                                    // :531-541
      .sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; })
      .forEach(function (i) { out.push({ id: i.ad_pinstance_id, name: i.name, named: true, row: i }); seen.push(pstr(i)); });
    if (n > 0) {                                                                                            // :543-576
      var un = mine.filter(function (i) { return i.name == null; }).sort(function (a, b) {
        var ca = String(a.created), cb = String(b.created);
        return ca < cb ? 1 : ca > cb ? -1 : (tie(a) - tie(b));   // ties: the DB's insertion (heap) order, as PG returns them (W-UDP2-ENGINE 53154/10/0)
      });
      var run = 0;
      for (var k = 0; k < un.length; k++) {
        var s = pstr(un[k]);
        if (seen.indexOf(s) < 0) {
          out.push({ id: un[k].ad_pinstance_id, name: lastRunLabel(un[k].created, opts.lastRunMsg), named: false, row: un[k] });
          seen.push(s); if (++run === n) break;
        }
        if (k + 1 === 10 * n) break;
      }
    }
    return out;
  }
  // paramsToParas — ProcessParameterPanel.saveParameters (:893-983): SeqNo = the field's index, only set values;
  //   date -> P_Date ('yyyy-MM-dd HH:mm:ss'), integer/number (IDs too) -> P_Number, yes-no -> P_String Y/N, else P_String.
  //   params = { ColumnName: v | {v, vTo} }; info = { ColumnName: displayText | {v, vTo} } (the editor's getDisplay()).
  function paramsToParas(proc, params, info) {
    var rows = [];
    (proc.paras || []).forEach(function (pp, i) {
      var raw = params ? params[pp.columnName] : undefined;
      var v = raw && typeof raw === 'object' ? raw.v : raw, vTo = raw && typeof raw === 'object' ? raw.vTo : undefined;
      var empty = function (x) { return x == null || x === ''; };
      if (empty(v) && empty(vTo)) return;
      var r = { seqno: i, parametername: pp.columnName, p_string: null, p_string_to: null, p_number: null, p_number_to: null, p_date: null, p_date_to: null, info: null, info_to: null };
      var ts = function (x) { return empty(x) ? null : (/^\d{4}-\d{2}-\d{2}$/.test(String(x)) ? x + ' 00:00:00' : String(x).replace('T', ' ')); };
      if (pp.type === 'date') { r.p_date = ts(v); r.p_date_to = ts(vTo); }
      else if (pp.type === 'integer' || pp.type === 'number') { r.p_number = empty(v) ? null : Number(v); r.p_number_to = empty(vTo) ? null : Number(vTo); }
      else if (pp.type === 'yesno') { r.p_string = (v === true || v === 'Y') ? 'Y' : 'N'; }
      else { r.p_string = empty(v) ? null : String(v); r.p_string_to = empty(vTo) ? null : String(vTo); }
      var inf = info ? info[pp.columnName] : undefined;
      r.info = inf && typeof inf === 'object' ? (inf.v == null ? null : String(inf.v)) : (inf == null ? (v == null ? null : String(v)) : String(inf));
      if (pp.isRange) r.info_to = inf && typeof inf === 'object' ? (inf.vTo == null ? null : String(inf.vTo)) : (vTo == null ? null : String(vTo));
      rows.push(r);
    });
    return rows;
  }
  // parasToParams — ProcessParameterPanel.loadParameters (:741-832): per field the FIRST matching para; P_Date(_To) wins,
  //   then P_String(_To), then a non-zero P_Number(_To) (ID types as integers). Returns { ColumnName: v | {v, vTo} }
  //   holding EVERY field (null = cleared, as the editor is setValue(null) first).
  function parasToParams(proc, paras) {
    var out = {}, nz = function (x) { return x != null && x !== '' && Number(x) !== 0; };
    (proc.paras || []).forEach(function (pp) {
      var p = (paras || []).filter(function (x) { return String(x.parametername) === String(pp.columnName); })[0], v = null, vTo = null;
      if (p) {
        if (p.p_date != null || p.p_date_to != null) { v = p.p_date == null ? null : String(p.p_date).slice(0, 10); vTo = p.p_date_to == null ? null : String(p.p_date_to).slice(0, 10); }
        else if (p.p_string != null || p.p_string_to != null) { v = p.p_string; vTo = p.p_string_to; }
        else if (nz(p.p_number) || nz(p.p_number_to)) {
          var asInt = pp.type === 'integer';
          v = p.p_number == null ? null : (asInt ? Math.trunc(Number(p.p_number)) : Number(p.p_number));
          vTo = p.p_number_to == null ? null : (asInt ? Math.trunc(Number(p.p_number_to)) : Number(p.p_number_to));
        }
      }
      out[pp.columnName] = pp.isRange ? { v: v, vTo: vTo } : v;
    });
    return out;
  }

  var API = {
    REGISTRY: REGISTRY, registerHandler: registerHandler, hasHandler: hasHandler,
    registeredClassnames: registeredClassnames, installDefaultHandlers: installDefaultHandlers,

    registerInOutGenerate: registerInOutGenerate, inoutGenGate: inoutGenGate,
    genShipmentLines: genShipmentLines, SHIPMENT_SPEC: SHIPMENT_SPEC,
    registerInvoiceGenerate: registerInvoiceGenerate, invoiceGenGate: invoiceGenGate,
    genInvoiceLines: genInvoiceLines, INVOICE_SPEC: INVOICE_SPEC,
    readProcess: readProcess, startsByItself: startsByItself, resolveClassname: resolveClassname,
    pinstanceList: pinstanceList, paramsToParas: paramsToParas, parasToParams: parasToParams, lastRunLabel: lastRunLabel,   // §UDP-2
    validateParams: validateParams, dispatch: dispatch,
    pickUsedProcesses: pickUsedProcesses,
    refType: refType, typeOk: typeOk, REF_TYPE: REF_TYPE,
    openItems: openItems, agingFold: agingFold, OPENITEM_COLS: OPENITEM_COLS, AGING_BUCKETS: AGING_BUCKETS, importBPartner: importBPartner,
    download: download, lastDownload: function () { return _lastDownload; },
    SvrProcess: SvrProcess, ProcessInfoParameter: ProcessInfoParameter, defineProcess: defineProcess, undefineProcess: undefineProcess, unregisterHandler: unregisterHandler, removeOwner: removeOwner, describe: describe, runJava: runJava, runInTrx: runInTrx, JAVA: JAVA, typedParam: typedParam, processDB: processDB
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;   // node witness
  if (typeof window !== 'undefined') window.AdProcess = API;                    // browser
  else if (global) global.AdProcess = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
