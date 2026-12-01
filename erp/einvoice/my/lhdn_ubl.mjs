// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_ubl.mjs: the WRITER (L3, bim-compiler prompts/EINVOICE_MY.md §11.2 parts 4-5). One prepared document (lhdn_doc.mjs prepare -> doc) written as LHDN's UBL 2.1 XML and as LHDN's JSON
//   form of the same tree; and the split of many documents by LHDN's own limits. Witness: W-EINV-WRITE (erp/tests/witness_einv_write.js). Pure: no database, no clock.
// THE SHAPE is LHDN's 1.0 SDK samples' (sdk.myinvois.hasil.gov.my/sample/, element order of 1.0-Invoice-Sample.xml and 1.0-Invoice-Consolidated-Sample.xml); W-EINV-WRITE W7 checks every element
//   path written occurs in those samples. VERSION 1.0, UNSIGNED: 1.1+ carries the taxpayer's own digital signature (UBLExtensions + Signature), which belongs to the API transport (E7) - never here.
'use strict';

export const NS = { _D: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2', _A: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2', _B: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2' };
const AGG = { Invoice: 1, InvoicePeriod: 1, AccountingSupplierParty: 1, AccountingCustomerParty: 1, Party: 1, PartyIdentification: 1, PostalAddress: 1, AddressLine: 1, Country: 1, PartyLegalEntity: 1,
  Contact: 1, TaxTotal: 1, TaxSubtotal: 1, TaxCategory: 1, TaxScheme: 1, LegalMonetaryTotal: 1, InvoiceLine: 1, Item: 1, CommodityClassification: 1, Price: 1, ItemPriceExtension: 1 };
const E = (n, kids, attrs) => ({ n, a: attrs || {}, c: Array.isArray(kids) ? kids : [], t: Array.isArray(kids) ? '' : (kids == null ? '' : String(kids)) });

// tree(doc) -> the UBL tree { n, a, c, t }
export function tree(doc) {
  const c = doc.currency, amt = (n, v) => E(n, v, { currencyID: c });
  const scheme = () => E('TaxScheme', [E('ID', 'OTH', { schemeID: 'UN/ECE 5153', schemeAgencyID: '6' })]);
  const cat = (t) => E('TaxCategory', [E('ID', t.type)].concat(t.exemption ? [E('TaxExemptionReason', t.exemption)] : [], [scheme()]));
  const party = (p, supplier) => E('Party', [].concat(
    supplier ? [E('IndustryClassificationCode', p.msic, { name: p.activity })] : [],
    [E('PartyIdentification', [E('ID', p.tin, { schemeID: 'TIN' })]), E('PartyIdentification', [E('ID', p.idNo, { schemeID: p.idType })]),
      E('PartyIdentification', [E('ID', p.sst, { schemeID: 'SST' })])],
    p.ttx != null ? [E('PartyIdentification', [E('ID', p.ttx, { schemeID: 'TTX' })])] : [],
    [E('PostalAddress', [E('CityName', p.address.city), E('PostalZone', p.address.postal), E('CountrySubentityCode', p.address.state)]
      .concat(p.address.lines.map((l) => E('AddressLine', [E('Line', l)])), [E('Country', [E('IdentificationCode', p.address.country, { listID: 'ISO3166-1', listAgencyID: '6' })])])),
    E('PartyLegalEntity', [E('RegistrationName', p.name)]),
    E('Contact', [E('Telephone', p.phone)].concat(p.email != null ? [E('ElectronicMail', p.email)] : []))]));
  return E('Invoice', [].concat(
    [E('ID', doc.number), E('IssueDate', doc.issueDate), E('IssueTime', doc.issueTime), E('InvoiceTypeCode', doc.type, { listVersionID: doc.version }), E('DocumentCurrencyCode', c), E('TaxCurrencyCode', c)],
    doc.period ? [E('InvoicePeriod', [E('StartDate', doc.period.from), E('EndDate', doc.period.to), E('Description', 'Monthly')])] : [],
    [E('AccountingSupplierParty', [party(doc.supplier, true)]), E('AccountingCustomerParty', [party(doc.buyer, false)]),
      E('TaxTotal', [amt('TaxAmount', doc.totals.tax)].concat(doc.taxes.map((t) => E('TaxSubtotal', [amt('TaxableAmount', t.taxable), amt('TaxAmount', t.amount), cat({ type: t.type })])))),   // the exemption reason only on a LINE (all ten 1.0 samples that carry one)
      E('LegalMonetaryTotal', [amt('LineExtensionAmount', doc.totals.excl), amt('TaxExclusiveAmount', doc.totals.excl), amt('TaxInclusiveAmount', doc.totals.incl), amt('PayableAmount', doc.totals.payable)])],
    doc.lines.map((l) => E('InvoiceLine', [E('ID', l.id), E('InvoicedQuantity', l.qty, l.unit ? { unitCode: l.unit } : {}), amt('LineExtensionAmount', l.subtotal),
      E('TaxTotal', [amt('TaxAmount', l.taxAmount)].concat(l.taxes.map((t) => E('TaxSubtotal', [amt('TaxableAmount', t.taxable), amt('TaxAmount', t.amount), E('Percent', t.rate), cat(t)])))),
      E('Item', [E('Description', l.description), E('CommodityClassification', [E('ItemClassificationCode', l.classification, { listID: 'CLASS' })])]),
      E('Price', [amt('PriceAmount', l.price)]), E('ItemPriceExtension', [amt('Amount', l.subtotal)])]))));
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function toXml(x, root) {
  const tag = root ? x.n : (AGG[x.n] ? 'cac:' : 'cbc:') + x.n;
  let at = Object.keys(x.a).map((k) => ' ' + k + '="' + esc(x.a[k]) + '"').join('');
  if (root) at = ' xmlns="' + NS._D + '" xmlns:cac="' + NS._A + '" xmlns:cbc="' + NS._B + '"' + at;
  return '<' + tag + at + '>' + (x.c.length ? '\n' + x.c.map((k) => toXml(k, false)).join('\n') + '\n' : esc(x.t)) + '</' + tag + '>';
}
function toJson(x) {   // LHDN's JSON form: every element an ARRAY of objects; "_" holds the text; attributes are plain keys beside it (the SDK's JSON samples)
  const o = {}; Object.keys(x.a).forEach((k) => { o[k] = x.a[k]; });
  if (!x.c.length) o._ = x.t;
  x.c.forEach((k) => { (o[k.n] = o[k.n] || []).push(toJson(k)); });
  return o;
}
export function xml(doc) { return '<?xml version="1.0" encoding="UTF-8"?>\n' + toXml(tree(doc), true); }
export function json(doc) { const t = tree(doc), o = { _D: NS._D, _A: NS._A, _B: NS._B }; o[t.n] = [toJson(t)]; return JSON.stringify(o); }

// split(items, rules) -> { groups: [[item ...]], refused: [{ number, bytes, why }] }; items = [{ number, bytes }] (bytes = the UTF-8 length of the form being submitted).
//   LHDN's limits (S §3.6.4, lhdn_rules.json): a document over maxEinvoiceKB is refused by name; a group holds at most maxDocsPerSubmission documents and maxSubmissionMB bytes.
export function split(items, rules) {
  const maxDoc = rules.maxEinvoiceKB.value * 1024, maxN = rules.maxDocsPerSubmission.value, maxB = rules.maxSubmissionMB.value * 1024 * 1024, groups = [], refused = [];
  let g = [], gb = 0;
  items.forEach((it) => {
    if (it.bytes > maxDoc) { refused.push({ number: it.number, bytes: it.bytes, why: 'over ' + rules.maxEinvoiceKB.value + ' KB (' + rules.maxEinvoiceKB.src + ')' }); return; }
    if (g.length && (g.length >= maxN || gb + it.bytes > maxB)) { groups.push(g); g = []; gb = 0; }
    g.push(it); gb += it.bytes;
  });
  if (g.length) groups.push(g);
  return { groups, refused };
}
export const utf8Bytes = (s) => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : Buffer.byteLength(s, 'utf8'));
