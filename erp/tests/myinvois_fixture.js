// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// myinvois_fixture.js - MADE MyInvois documents for W-MYINVOIS (erp/tests/witness_myinvois.js; bim-compiler prompts/SHEET_FRONT_DOOR.md §48.3). MADE, said so: LHDN's own SDK samples are
//   structure samples whose sums do not hold (e.g. 1 x 17 = 1436.50), so a DRAFT can only be proved on a made file. The SHAPE is LHDN's (sdk.myinvois.hasil.gov.my/sample/ 1.1-Invoice-Sample:
//   PartyIdentification TIN / BRN, AddressLine/Line, Country MYS, Item/Description, the line's own TaxTotal/TaxSubtotal with Percent, a header breakdown by tax TYPE with no Percent); the names, TINs and
//   figures are invented for the test and are nobody's. One tree, written two ways: UBL 2.1 XML and LHDN's JSON form ({"_D","_A","_B","Invoice":[{...}]}, "_" = text) - the JSON is NOT made by the
//   reader's own converter (it is written here from the tree), so XML == JSON in the reader is a real check.
// API: CONTROL (the made invoice), tree(inv) -> { n, a, c, t }, xml(inv) -> string, json(inv) -> string, getDocument(inv, meta, form) -> the SDK's Get Document answer as a JSON string (document = xml or json)
'use strict';
var NS = { _D: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2', _A: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2', _B: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2' };
var CONTROL = {
  number: 'MI-2026-0007', date: '2026-11-20', time: '09:30:00Z', type: '01', currency: 'MYR',
  seller: { name: 'Kedai Contoh Sdn. Bhd.', tin: 'C99000000001', brn: '202601000001', lines: ['No. 1, Jalan Contoh', 'Taman Ujian'], city: 'Kuala Lumpur', postal: '50000', state: '14', country: 'MYS' },
  buyer: { name: 'C&W Construction', tin: 'C99000000002', brn: '202601000002', lines: ['No. 2, Jalan Ujian'], city: 'Kuala Lumpur', postal: '50000', state: '14', country: 'MYS' },
  lines: [
    { id: '1', desc: 'Site survey service', qty: '2', price: '150.00', amount: '300.00', taxType: '02', percent: '8.00', tax: '24.00', cls: '022' },
    { id: '2', desc: 'Printed survey report', qty: '3', price: '12.50', amount: '37.50', taxType: 'E', percent: '0.00', tax: '0.00', cls: '022' }
  ],
  breakdown: [{ taxType: '02', basis: '300.00', amount: '24.00' }, { taxType: 'E', basis: '37.50', amount: '0.00' }],
  lineTotal: '337.50', taxExcl: '337.50', tax: '24.00', taxIncl: '361.50', payable: '361.50'
};
function E(n, kids, attrs) { return { n: n, a: attrs || {}, c: Array.isArray(kids) ? kids : [], t: Array.isArray(kids) ? '' : String(kids) }; }
function amt(n, v, cur) { return E(n, v, { currencyID: cur }); }
function party(p) {
  return E('Party', [
    E('PartyIdentification', [E('ID', p.tin, { schemeID: 'TIN' })]), E('PartyIdentification', [E('ID', p.brn, { schemeID: 'BRN' })]),
    E('PostalAddress', [E('CityName', p.city), E('PostalZone', p.postal), E('CountrySubentityCode', p.state)].concat(p.lines.map(function (l) { return E('AddressLine', [E('Line', l)]); })).concat([E('Country', [E('IdentificationCode', p.country, { listID: 'ISO3166-1', listAgencyID: '6' })])])),
    E('PartyLegalEntity', [E('RegistrationName', p.name)])
  ]);
}
function scheme() { return E('TaxScheme', [E('ID', 'OTH', { schemeID: 'UN/ECE 5153', schemeAgencyID: '6' })]); }
function tree(inv) {
  var c = inv.currency;
  return E('Invoice', [
    E('ID', inv.number), E('IssueDate', inv.date), E('IssueTime', inv.time), E('InvoiceTypeCode', inv.type, { listVersionID: '1.0' }), E('DocumentCurrencyCode', c), E('TaxCurrencyCode', c),
    E('AccountingSupplierParty', [party(inv.seller)]), E('AccountingCustomerParty', [party(inv.buyer)]),
    E('TaxTotal', [amt('TaxAmount', inv.tax, c)].concat(inv.breakdown.map(function (b) { return E('TaxSubtotal', [amt('TaxableAmount', b.basis, c), amt('TaxAmount', b.amount, c), E('TaxCategory', [E('ID', b.taxType), scheme()])]); }))),
    E('LegalMonetaryTotal', [amt('LineExtensionAmount', inv.lineTotal, c), amt('TaxExclusiveAmount', inv.taxExcl, c), amt('TaxInclusiveAmount', inv.taxIncl, c), amt('PayableAmount', inv.payable, c)])
  ].concat(inv.lines.map(function (l) {
    return E('InvoiceLine', [E('ID', l.id), E('InvoicedQuantity', l.qty, { unitCode: 'C62' }), amt('LineExtensionAmount', l.amount, c),
      E('TaxTotal', [amt('TaxAmount', l.tax, c), E('TaxSubtotal', [amt('TaxableAmount', l.amount, c), amt('TaxAmount', l.tax, c), E('Percent', l.percent), E('TaxCategory', [E('ID', l.taxType), scheme()])])]),
      E('Item', [E('CommodityClassification', [E('ItemClassificationCode', l.cls, { listID: 'CLASS' })]), E('Description', l.desc)]),
      E('Price', [amt('PriceAmount', l.price, c)]), E('ItemPriceExtension', [amt('Amount', l.amount, c)])]);
  })));
}
var AGG = { Invoice: 1, AccountingSupplierParty: 1, AccountingCustomerParty: 1, Party: 1, PartyIdentification: 1, PostalAddress: 1, AddressLine: 1, Country: 1, PartyLegalEntity: 1, TaxTotal: 1, TaxSubtotal: 1, TaxCategory: 1, TaxScheme: 1, LegalMonetaryTotal: 1, InvoiceLine: 1, Item: 1, CommodityClassification: 1, Price: 1, ItemPriceExtension: 1 };
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function toXml(x, root) {
  var tag = root ? x.n : (AGG[x.n] ? 'cac:' : 'cbc:') + x.n, at = Object.keys(x.a).map(function (k) { return ' ' + k + '="' + esc(x.a[k]) + '"'; }).join('');
  if (root) at = ' xmlns="' + NS._D + '" xmlns:cac="' + NS._A + '" xmlns:cbc="' + NS._B + '"' + at;
  return '<' + tag + at + '>' + (x.c.length ? '\n' + x.c.map(function (k) { return toXml(k, false); }).join('\n') + '\n' : esc(x.t)) + '</' + tag + '>';
}
function toJson(x) {   // LHDN's JSON form: every element an ARRAY of objects; "_" holds the text; attributes are plain keys beside it
  var o = {}; Object.keys(x.a).forEach(function (k) { o[k] = x.a[k]; });
  if (!x.c.length) o._ = x.t;
  x.c.forEach(function (k) { (o[k.n] = o[k.n] || []).push(toJson(k)); });
  return o;
}
function xml(inv) { return '<?xml version="1.0" encoding="UTF-8"?>\n' + toXml(tree(inv), true); }
function json(inv) { var t = tree(inv), o = { _D: NS._D, _A: NS._A, _B: NS._B }; o[t.n] = [toJson(t)]; return JSON.stringify(o, null, 1); }
// the SDK's Get Document answer (sdk.myinvois.hasil.gov.my/einvoicingapi/07-get-document/): metadata + the original document as a STRING
function getDocument(inv, meta, form) {
  return JSON.stringify(Object.assign({ uuid: 'F9D425P6DS7D8IU', submissionUid: 'HJSD135P2S7D8IU', longId: 'LIJAF97HJJKH8298KHADH09908570FDKK9S2LSIUHB377373', internalId: inv.number, typeName: 'invoice', typeVersionName: 'Version 1', typeVersionNumber: '1.0',
    issuerTin: inv.seller.tin, issuerName: inv.seller.name, receiverId: inv.buyer.brn, receiverName: inv.buyer.name, dateTimeIssued: inv.date + 'T' + inv.time, dateTimeReceived: inv.date + 'T' + inv.time, dateTimeValidated: inv.date + 'T' + inv.time,
    totalExcludingTax: Number(inv.taxExcl), totalDiscount: 0, totalNetAmount: Number(inv.lineTotal), totalPayableAmount: Number(inv.payable), status: 'Valid', createdByUserId: 'witness', document: form === 'json' ? json(inv) : xml(inv) }, meta || {}), null, 1);
}
module.exports = { CONTROL: CONTROL, tree: tree, xml: xml, json: json, getDocument: getDocument };
