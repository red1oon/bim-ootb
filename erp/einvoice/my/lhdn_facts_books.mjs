// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_facts_books.mjs: the BOOKS adapter of the e-invoice (L3, bim-compiler prompts/EINVOICE_MY.md §11.5 part 3). Reads one prepared LHDN_EInvoice and its sources from the books and
//   returns the PLAIN facts object lhdn_doc.prepare() takes - SQL reads only, no judgement (every LHDN rule is prepare()'s); a blank stays null. Also the ONE map from a missing fact's key to the ERP
//   window and field where the user types it (the plugin's fields, OWNER DECISION §11.1). The PDF page will have its own adapter; prepare() and the writers are shared. Witness: W-EINV-WRITE (W3, W10).
'use strict';
import { prepare } from './lhdn_doc.mjs';

const T_INVOICE = 318;   // AD_Table_ID of C_Invoice
const v = (x) => (x == null || String(x).trim() === '' ? null : String(x));

// factsFromBooks(q, einvId) -> facts | null (no such e-invoice). q(sql, params) -> rows with lower-case keys
export function factsFromBooks(q, einvId) {
  const one = (sql, p) => (q(sql, p || [])[0] || null);
  const e = one('SELECT * FROM lhdn_einvoice WHERE lhdn_einvoice_id=?', [einvId]); if (!e) return null;
  const loc = (id) => { const l = one('SELECT l.address1, l.address2, l.address3, l.city, l.postal, c.countrycode AS cc, c.isocountrycodealpha3 AS a3 FROM c_location l LEFT JOIN c_country c ON c.c_country_id=l.c_country_id WHERE l.c_location_id=?', [id]) || {};
    return { lines: [l.address1, l.address2, l.address3].map(v).filter((x) => x != null), city: v(l.city), postal: v(l.postal), countryIso2: v(l.cc), country: v(l.a3) }; };
  const o = one('SELECT g.name AS orgname, i.* FROM ad_org g LEFT JOIN ad_orginfo i ON i.ad_org_id=g.ad_org_id WHERE g.ad_org_id=?', [e.ad_org_id]) || {};
  const seller = { name: v(o.orgname), tin: v(o.taxid), idType: v(o.lhdn_idtype), idNo: v(o.lhdn_idno), sst: v(o.lhdn_sstno), ttx: v(o.lhdn_ttxno), msic: v(o.lhdn_msic), activity: v(o.lhdn_businessactivity),
    phone: v(o.phone), email: v(o.email), address: Object.assign(loc(o.c_location_id), { state: v(o.lhdn_statecode) }) };
  const src = q('SELECT * FROM lhdn_einvoicesource WHERE lhdn_einvoice_id=? AND ad_table_id=? ORDER BY receiptno', [einvId, T_INVOICE]);
  const facts = { number: v(e.documentno), kind: v(e.dockind) || '01', consolidated: e.isconsolidated === 'Y', period: { from: v(e.datefrom), to: v(e.dateto) },
    currency: v((one('SELECT iso_code FROM c_currency WHERE c_currency_id=?', [e.c_currency_id]) || {}).iso_code), seller, buyer: null, sales: src.length, books: { excl: v(e.totallines), incl: v(e.grandtotal) } };
  const taxRow = (r) => ({ name: v(r.name), type: v(r.lhdn_taxtype), rate: v(r.rate), exemption: v(r.lhdn_taxexemption) });
  if (facts.consolidated) {
    facts.receipts = src.map((s) => ({ no: v(s.receiptno), subtotal: v(s.totallines),
      taxes: q('SELECT it.taxbaseamt, it.taxamt, t.name, t.rate, t.lhdn_taxtype, t.lhdn_taxexemption FROM c_invoicetax it JOIN c_tax t ON t.c_tax_id=it.c_tax_id WHERE it.c_invoice_id=? ORDER BY t.c_tax_id', [s.record_id])
        .map((r) => Object.assign(taxRow(r), { taxable: v(r.taxbaseamt), amount: v(r.taxamt) })) }));
  } else {
    const inv = src.length ? one('SELECT * FROM c_invoice WHERE c_invoice_id=?', [src[0].record_id]) : null;
    if (inv) {
      const bp = one('SELECT * FROM c_bpartner WHERE c_bpartner_id=?', [inv.c_bpartner_id]) || {}, bl = one('SELECT * FROM c_bpartner_location WHERE c_bpartner_location_id=?', [inv.c_bpartner_location_id]) || {};
      facts.buyer = { name: v(bp.name), tin: v(bp.taxid), idType: v(bp.lhdn_idtype), idNo: v(bp.lhdn_idno), sst: v(bp.lhdn_sstno), ttx: null, phone: v(bl.phone), email: null,
        address: Object.assign(loc(bl.c_location_id), { state: v(bl.lhdn_statecode) }) };
      facts.lines = q("SELECT l.*, p.name AS pname, p.lhdn_classification AS pcls, ch.name AS chname, t.name, t.rate, t.lhdn_taxtype, t.lhdn_taxexemption, u.x12de355 FROM c_invoiceline l " +
        "LEFT JOIN m_product p ON p.m_product_id=l.m_product_id LEFT JOIN c_charge ch ON ch.c_charge_id=l.c_charge_id LEFT JOIN c_tax t ON t.c_tax_id=l.c_tax_id LEFT JOIN c_uom u ON u.c_uom_id=l.c_uom_id " +
        "WHERE l.c_invoice_id=? AND COALESCE(l.isdescription,'N')<>'Y' ORDER BY l.line", [inv.c_invoice_id])
        .map((l) => ({ id: v(l.line), description: v(l.pname) || v(l.chname) || v(l.description), qty: v(l.qtyinvoiced), price: v(l.priceactual), subtotal: v(l.linenetamt), unit: v(l.x12de355),
          classification: v(l.pcls) || v(o.lhdn_classification),   // the product's, else the org's default (the field's own meaning, §11.2 part 1)
          tax: Object.assign(taxRow(l), { amount: v(l.taxamt) }) }));
    } else facts.lines = [];
  }
  return facts;
}

// where a missing fact is typed in the ERP: the windows and fields of the books (the plugin's LHDN_ fields + legacy's own)
const W_ORG = ['Organization', 'Organization Info'], W_BP = ['Business Partner', 'Business Partner'], W_LOC = ['Business Partner', 'Location'];
const ERP_PLACE = {
  'seller.name': W_ORG.concat('Name'), 'seller.tin': W_ORG.concat('Tax ID'), 'seller.idType': W_ORG.concat('LHDN ID Type'), 'seller.idNo': W_ORG.concat('LHDN ID No.'),
  'seller.msic': W_ORG.concat('LHDN MSIC Code'), 'seller.activity': W_ORG.concat('LHDN Business Activity'), 'seller.phone': W_ORG.concat('Phone'),
  'seller.address.lines': W_ORG.concat('Address'), 'seller.address.city': W_ORG.concat('Address'), 'seller.address.state': W_ORG.concat('LHDN State'), 'seller.address.country': ['Country', 'Country', 'ISO Country Code Alpha3'],
  'buyer.name': W_BP.concat('Name'), 'buyer.tin': W_BP.concat('Tax ID'), 'buyer.idType': W_BP.concat('LHDN ID Type'), 'buyer.idNo': W_BP.concat('LHDN ID No.'), 'buyer.phone': W_LOC.concat('Phone'),
  'buyer.address.lines': W_LOC.concat('Address'), 'buyer.address.city': W_LOC.concat('Address'), 'buyer.address.state': W_LOC.concat('LHDN State'), 'buyer.address.country': ['Country', 'Country', 'ISO Country Code Alpha3'],
  currency: ['e-Invoice (Malaysia)', 'e-Invoice', 'Currency (MYR only in this version)'], 'document.sales': ['e-Invoice (Malaysia)', 'Sources', '-'], 'document.oneSale': ['e-Invoice (Malaysia)', 'Sources', '-'],
  'document.lines': ['Invoice (Customer)', 'Invoice Line', '-'], 'document.totals': ['Prepare e-Invoices', '-', 'run it again for the period']
};
export function whereInErp(missing) {
  return (missing || []).map((m) => {
    const k = m.fact, p = ERP_PLACE[k] || (/^tax:.*\.type$/.test(k) ? ['Tax Rate', 'Tax', 'LHDN Tax Type'] : /^tax:.*\.exemption$/.test(k) ? ['Tax Rate', 'Tax', 'LHDN Tax Exemption Details']
      : /^line:.*\.classification$/.test(k) ? ['Product', 'Product', 'LHDN Classification (or Organization Info > LHDN Default Classification)'] : /^line:.*\.description$/.test(k) ? ['Invoice (Customer)', 'Invoice Line', 'Description'] : null);
    return Object.assign({}, m, { erp: p ? { window: p[0], tab: p[1], field: p[2] } : null });
  });
}
// the ERP path, one call: the books' facts -> prepare -> a refusal carries the ERP places
export function prepareFromBooks(q, einvId, ctx) {
  const facts = factsFromBooks(q, einvId);
  if (!facts) return { ok: false, missing: whereInErp([{ fact: 'document', label: 'The e-invoice ' + einvId }]), facts: null };
  const r = prepare(facts, ctx);
  return r.ok ? Object.assign(r, { facts }) : { ok: false, missing: whereInErp(r.missing), facts };
}
