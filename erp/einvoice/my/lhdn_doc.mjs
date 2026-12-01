// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_doc.mjs: PREPARE one e-invoice (L3, bim-compiler prompts/EINVOICE_MY.md §11.2 part 3). The ONE document model: the UBL / JSON writer (lhdn_ubl.mjs, E3a) and the portal's batch
//   Excel (E3b) both render the object made here, nothing else. Witness: W-EINV-WRITE (erp/tests/witness_einv_write.js). READ THE LOG: §EINV-PREPARE lines.
// EXTRACT ONLY: every value is read from the books (LHDN_EInvoice + its sources, C_Invoice / C_InvoiceLine / C_InvoiceTax, the org, the partner, the tax rates, the products) or from LHDN's own data
//   (lhdn_rules.json, lhdn_codes.json). A mandatory fact the books do not hold is NEVER guessed: prepare() refuses and names EVERY missing fact with the window and field to type it (§11.1).
// Money: erp/bigdecimal.js only (decimal strings in, decimal strings out); never a Number on an amount.
'use strict';
import { chains } from '../einv_month.mjs';

const BD = globalThis.BigDecimal || (await import('module')).createRequire(import.meta.url)('../../bigdecimal.js');
const HALF_UP = (BD.RoundingMode && BD.RoundingMode.HALF_UP) || 'HALF_UP';
const T_INVOICE = 318;
const D = (v) => BD.of(v == null || String(v).trim() === '' ? '0' : String(v));
const money = (v) => D(v).setScale(2, HALF_UP).toString();
const num = (v) => D(v).toString();
const blank = (v) => v == null || String(v).trim() === '';
const W_ORG = 'Organization > Organization Info > ', W_BP = 'Business Partner > Business Partner > ', W_LOC = 'Business Partner > Location > ', W_TAX = 'Tax Rate > Tax > ', W_PROD = 'Product > Product > ';

// prepare(q, einvId, ctx) -> { ok: true, doc } | { ok: false, missing: [{ fact, where }] }
//   q(sql, params) -> rows with lower-case keys (the books' read); ctx = { rules, codes, now: 'YYYY-MM-DDThh:mm:ssZ' (the moment the document is made, UTC) }
export function prepare(q, einvId, ctx) {
  const { rules, codes } = ctx, one = (sql, p) => (q(sql, p || [])[0] || null), missing = [];
  const need = (v, fact, where) => { if (blank(v)) { missing.push({ fact, where }); return null; } return String(v).trim(); };
  const inList = (v, list, fact, where) => { if (v != null && list.indexOf(String(v)) < 0) missing.push({ fact: fact + ' "' + v + '" is not in LHDN\'s list', where }); return v; };
  const codesOf = (pairs) => pairs.map((p) => (Array.isArray(p) ? p[0] : p));
  const e = one('SELECT * FROM lhdn_einvoice WHERE lhdn_einvoice_id=?', [einvId]);
  if (!e) return { ok: false, missing: [{ fact: 'the e-invoice ' + einvId, where: 'e-Invoice (Malaysia)' }] };
  const cons = e.isconsolidated === 'Y', cur = (one('SELECT iso_code FROM c_currency WHERE c_currency_id=?', [e.c_currency_id]) || {}).iso_code;
  if (cur !== 'MYR') missing.push({ fact: 'an exchange rate to MYR (this e-invoice is in ' + cur + ')', where: 'not written in E3a: a non-MYR e-invoice waits for the exchange-rate step' });

  // an address: the C_Location, the LHDN state (from the plugin's field) and LHDN's three-letter country
  const address = (locId, state, whoFact, whereAddr, whereState) => {
    const l = one('SELECT l.address1, l.address2, l.address3, l.city, l.postal, c.countrycode AS cc, c.isocountrycodealpha3 AS a3 FROM c_location l LEFT JOIN c_country c ON c.c_country_id=l.c_country_id WHERE l.c_location_id=?', [locId]) || {};
    const lines = [l.address1, l.address2, l.address3].filter((x) => !blank(x)).map((x) => String(x).trim());
    if (!lines.length) missing.push({ fact: whoFact + ' address line', where: whereAddr });
    const st = l.cc === 'MY' ? need(state, whoFact + ' state (LHDN code)', whereState) : (l.cc ? rules.stateNotApplicable.value : null);
    inList(st, codesOf(codes.states.value), whoFact + ' state', whereState);
    return { lines, city: need(l.city, whoFact + ' city', whereAddr), postal: blank(l.postal) ? null : String(l.postal).trim(), state: st,
      country: need(l.a3, whoFact + ' country (three-letter ISO code)', 'Country > ISO Country Code Alpha3') };
  };
  // the supplier = the e-invoice's organization
  const o = one('SELECT g.name AS orgname, i.* FROM ad_org g LEFT JOIN ad_orginfo i ON i.ad_org_id=g.ad_org_id WHERE g.ad_org_id=?', [e.ad_org_id]) || {};
  const supplier = { name: need(o.orgname, 'Supplier name', 'Organization > Name'), tin: need(o.taxid, 'Supplier TIN', W_ORG + 'Tax ID'),
    idType: inList(need(o.lhdn_idtype, 'Supplier ID type (BRN ...)', W_ORG + 'LHDN ID Type'), codes.idTypes.value, 'Supplier ID type', W_ORG + 'LHDN ID Type'),
    idNo: need(o.lhdn_idno, 'Supplier ID number (BRN ...)', W_ORG + 'LHDN ID No.'), sst: blank(o.lhdn_sstno) ? 'NA' : String(o.lhdn_sstno).trim(), ttx: blank(o.lhdn_ttxno) ? 'NA' : String(o.lhdn_ttxno).trim(),
    msic: inList(need(o.lhdn_msic, 'Supplier MSIC code', W_ORG + 'LHDN MSIC Code'), codes.msic.value, 'Supplier MSIC code', W_ORG + 'LHDN MSIC Code'),
    activity: need(o.lhdn_businessactivity, 'Supplier business activity', W_ORG + 'LHDN Business Activity'),
    phone: need(o.phone, 'Supplier contact number', W_ORG + 'Phone'), email: blank(o.email) ? null : String(o.email).trim(),
    address: address(o.c_location_id, o.lhdn_statecode, 'Supplier', W_ORG + 'Address', W_ORG + 'LHDN State') };

  const src = q('SELECT * FROM lhdn_einvoicesource WHERE lhdn_einvoice_id=? AND ad_table_id=? ORDER BY receiptno', [einvId, T_INVOICE]);
  if (!src.length) missing.push({ fact: 'a sale in this e-invoice', where: 'e-Invoice (Malaysia) > Sources' });
  const taxOf = (t, fact, whereTax) => {   // one C_Tax row -> its LHDN type, rate, exemption (named when missing)
    const type = inList(need(t.lhdn_taxtype, fact, whereTax), codesOf(codes.taxTypes.value), 'LHDN tax type', whereTax);
    const exemption = type === 'E' ? need(t.lhdn_taxexemption, fact.replace('LHDN tax type', 'LHDN tax exemption details'), W_TAX + 'LHDN Tax Exemption Details') : null;
    return { type, rate: money(t.rate), exemption };
  };
  let buyer, lines = [];
  if (cons) {
    const cb = rules.consolidatedBuyer.value;
    buyer = { name: cb.name, tin: rules.generalPublicTin.value, idType: cb.idType, idNo: cb.idNo, sst: cb.sst, ttx: cb.ttx, phone: cb.phone, email: cb.email,
      address: { lines: [cb.addressLine], city: null, postal: null, state: null, country: null } };
    const byNo = {}; src.forEach((s) => { byNo[String(s.receiptno)] = s; });
    chains(src.map((s) => String(s.receiptno))).forEach((ch, k) => {
      const ss = ch.nos.map((n) => byNo[n]), ids = ss.map((s) => Number(s.record_id));
      const sub = ss.reduce((a, s) => a.add(D(s.totallines)), D('0'));
      const tr = ids.length ? q('SELECT it.taxbaseamt, it.taxamt, t.c_tax_id, t.name, t.rate, t.lhdn_taxtype, t.lhdn_taxexemption FROM c_invoicetax it JOIN c_tax t ON t.c_tax_id=it.c_tax_id WHERE it.c_invoice_id IN (' + ids.map(() => '?').join(',') + ') ORDER BY t.c_tax_id', ids) : [];
      const groups = {};
      tr.forEach((r) => { const t = taxOf(r, 'LHDN tax type of tax "' + r.name + '"', W_TAX + 'LHDN Tax Type'), key = t.type + '|' + t.rate;
        const g = groups[key] = groups[key] || { type: t.type, rate: t.rate, exemption: t.exemption, taxable: D('0'), amount: D('0') };
        g.taxable = g.taxable.add(D(r.taxbaseamt)); g.amount = g.amount.add(D(r.taxamt)); });
      const taxes = Object.keys(groups).map((key) => { const g = groups[key]; return { type: g.type, rate: g.rate, taxable: g.type === '06' ? money('0') : money(g.taxable), amount: g.type === '06' ? money('0') : money(g.amount), exemption: g.exemption }; });
      lines.push({ id: String(k + 1), classification: rules.consolidatedClassification.value, description: ch.n === 1 ? 'Receipt ' + ch.from : 'Receipt ' + ch.from + ' - ' + ch.to,
        qty: '1', unit: null, price: money(sub), subtotal: money(sub), taxes, taxAmount: money(taxes.reduce((a, t) => a.add(D(t.amount)), D('0'))), receipts: ch.nos.slice() });
    });
  } else {
    const inv = src.length ? one('SELECT * FROM c_invoice WHERE c_invoice_id=?', [src[0].record_id]) : null;
    if (src.length > 1) missing.push({ fact: 'ONE sale in an individual e-invoice (it has ' + src.length + ')', where: 'e-Invoice (Malaysia) > Sources' });
    const bp = inv ? one('SELECT * FROM c_bpartner WHERE c_bpartner_id=?', [inv.c_bpartner_id]) || {} : {}, bl = inv ? one('SELECT * FROM c_bpartner_location WHERE c_bpartner_location_id=?', [inv.c_bpartner_location_id]) || {} : {};
    buyer = { name: need(bp.name, 'Buyer name', W_BP + 'Name'), tin: need(bp.taxid, 'Buyer TIN', W_BP + 'Tax ID'),
      idType: inList(need(bp.lhdn_idtype, 'Buyer ID type (BRN, NRIC ...)', W_BP + 'LHDN ID Type'), codes.idTypes.value, 'Buyer ID type', W_BP + 'LHDN ID Type'),
      idNo: need(bp.lhdn_idno, 'Buyer ID number', W_BP + 'LHDN ID No.'), sst: blank(bp.lhdn_sstno) ? 'NA' : String(bp.lhdn_sstno).trim(), ttx: null,
      phone: need(bl.phone, 'Buyer contact number', W_LOC + 'Phone'), email: null,
      address: address(bl.c_location_id, bl.lhdn_statecode, 'Buyer', W_LOC + 'Address', W_LOC + 'LHDN State') };
    const ls = inv ? q("SELECT l.*, p.name AS pname, p.lhdn_classification AS pcls, ch.name AS chname, t.name AS tname, t.rate, t.lhdn_taxtype, t.lhdn_taxexemption, u.x12de355 FROM c_invoiceline l " +
      "LEFT JOIN m_product p ON p.m_product_id=l.m_product_id LEFT JOIN c_charge ch ON ch.c_charge_id=l.c_charge_id LEFT JOIN c_tax t ON t.c_tax_id=l.c_tax_id LEFT JOIN c_uom u ON u.c_uom_id=l.c_uom_id " +
      "WHERE l.c_invoice_id=? AND COALESCE(l.isdescription,'N')<>'Y' ORDER BY l.line", [inv.c_invoice_id]) : [];
    ls.forEach((l) => {
      const what = l.pname || l.chname || l.description || ('line ' + l.line);
      const cls = inList(need(l.pcls || o.lhdn_classification, 'LHDN classification of "' + what + '"', W_PROD + 'LHDN Classification, or ' + W_ORG + 'LHDN Default Classification'), codesOf(codes.classifications.value), 'LHDN classification', W_PROD + 'LHDN Classification');
      const t = taxOf(l, 'LHDN tax type of tax "' + (l.tname || l.c_tax_id) + '"', W_TAX + 'LHDN Tax Type');
      const amt = t.type === '06' ? money('0') : money(l.taxamt), taxable = t.type === '06' ? money('0') : money(l.linenetamt);
      lines.push({ id: String(l.line), classification: cls, description: need(what, 'a description of line ' + l.line, 'Invoice (Customer) > Invoice Line > Description'), qty: num(l.qtyinvoiced),
        unit: !blank(l.x12de355) && codes.units.value.indexOf(String(l.x12de355)) >= 0 ? String(l.x12de355) : null,
        price: num(l.priceactual), subtotal: money(l.linenetamt), taxes: [{ type: t.type, rate: t.rate, taxable, amount: amt, exemption: t.exemption }], taxAmount: amt });
    });
    if (inv && !ls.length) missing.push({ fact: 'a line in invoice ' + inv.documentno, where: 'Invoice (Customer) > Invoice Line' });
  }
  // the header: tax by TYPE, the totals - and they must be the books' (E2 summed them from C_Invoice)
  const byType = {};
  lines.forEach((l) => l.taxes.forEach((t) => { const g = byType[t.type] = byType[t.type] || { type: t.type, taxable: D('0'), amount: D('0'), exemption: t.exemption }; g.taxable = g.taxable.add(D(t.taxable)); g.amount = g.amount.add(D(t.amount)); }));
  const taxes = Object.keys(byType).sort().map((k) => ({ type: k, taxable: money(byType[k].taxable), amount: money(byType[k].amount), exemption: byType[k].exemption }));
  const excl = lines.reduce((a, l) => a.add(D(l.subtotal)), D('0')), tax = lines.reduce((a, l) => a.add(D(l.taxAmount)), D('0')), incl = excl.add(tax);
  if (lines.length && (excl.compareTo(D(e.totallines)) !== 0 || incl.compareTo(D(e.grandtotal)) !== 0))
    missing.push({ fact: 'totals that agree with the books: lines ' + money(excl) + ' + tax ' + money(tax) + ' = ' + money(incl) + ', the e-invoice says ' + money(e.totallines) + ' / ' + money(e.grandtotal), where: 'run Prepare e-Invoices again for the period' });
  if (missing.length) { const seen = {}; return { ok: false, missing: missing.filter((m) => (seen[m.fact] ? false : (seen[m.fact] = true))) }; }   // a fact named once, however many receipts lack it
  const now = String(ctx.now);
  return { ok: true, doc: { number: String(e.documentno), type: String(e.dockind || '01'), version: rules.documentVersion.value, issueDate: now.slice(0, 10), issueTime: now.slice(11, 19) + 'Z', currency: cur,
    consolidated: cons, period: cons ? { from: String(e.datefrom).slice(0, 10), to: String(e.dateto).slice(0, 10) } : null, supplier, buyer, lines, taxes,
    totals: { excl: money(excl), tax: money(tax), incl: money(incl), payable: money(incl) } } };
}
