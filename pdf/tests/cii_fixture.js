// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// cii_fixture.js - a MADE Factur-X-style file for witnesses: the sample invoice page (pdf/corpus/make_sample_invoice.js) with a CII XML embedded that agrees with what the page prints. Lifted out of W-HAND-MARKS (pdf/tests/witness_hand_marks_oracle.js)
// so W-XML-DROP (erp/tests/witness_xml_drop.js, SHEET_FRONT_DOOR.md §40) makes its control the SAME way: one maker, no second copy. Nothing here is a real person's or company's. NO binary in git: every file is made in memory, byte for byte the same on every run.
// ciiXml(v) -> the XML text. v = { number, date 'YYYY-MM-DD', seller, buyer, buyerCountry?, sellerCountry? (default DE), sellerVat?, buyerVat?, sellerRegion?, buyerRegion?, currency, lineTotal, grand, taxBasis?, tax? (default 0.00), lines:[{name, qty, price, amount, code?}], noLines? (a profile with no lines: MINIMUM / BASIC WL), typeCode? (default 380) }
// controlFile(over, xmlOnly) -> Promise<Uint8Array>: the sample page printing v (xmlOnly: printing the UNCHANGED control while the XML carries `over`) + the XML embedded as factur-x.xml.
'use strict';
var path = require('path');
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf');
function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }   // a made name may carry & or < ("A & B GmbH"): the XML says it escaped, the reader reads it back unescaped
function ciiXml(v) {
  var line = function (l, i) { return '<ram:IncludedSupplyChainTradeLineItem><ram:AssociatedDocumentLineDocument><ram:LineID>' + (i + 1) + '</ram:LineID></ram:AssociatedDocumentLineDocument><ram:SpecifiedTradeProduct>' + (l.code ? '<ram:SellerAssignedID>' + esc(l.code) + '</ram:SellerAssignedID>' : '') + '<ram:Name>' + l.name + '</ram:Name></ram:SpecifiedTradeProduct>' +
    '<ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>' + l.price + '</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement><ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">' + l.qty + '</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>' +
    '<ram:SpecifiedLineTradeSettlement><ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>' + l.amount + '</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem>'; };
  var vat = function (id) { return id ? '<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">' + id + '</ram:ID></ram:SpecifiedTaxRegistration>' : ''; };
  var addr = function (c, r) { return c ? '<ram:PostalTradeAddress><ram:CountryID>' + c + '</ram:CountryID>' + (r ? '<ram:CountrySubDivisionName>' + esc(r) + '</ram:CountrySubDivisionName>' : '') + '</ram:PostalTradeAddress>' : ''; };
  return '<?xml version="1.0" encoding="UTF-8"?><rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">' +
    '<rsm:ExchangedDocument><ram:ID>' + esc(v.number) + '</ram:ID><ram:TypeCode>' + (v.typeCode || '380') + '</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">' + v.date.replace(/-/g, '') + '</udt:DateTimeString></ram:IssueDateTime></rsm:ExchangedDocument><rsm:SupplyChainTradeTransaction>' + (v.noLines ? '' : v.lines.map(line).join('')) +
    '<ram:ApplicableHeaderTradeAgreement><ram:SellerTradeParty><ram:Name>' + esc(v.seller) + '</ram:Name>' + (v.sellerCountry === null ? '' : addr(v.sellerCountry || 'DE', v.sellerRegion)) + vat(v.sellerVat) + '</ram:SellerTradeParty><ram:BuyerTradeParty><ram:Name>' + esc(v.buyer) + '</ram:Name>' + addr(v.buyerCountry, v.buyerRegion) + vat(v.buyerVat) + '</ram:BuyerTradeParty></ram:ApplicableHeaderTradeAgreement>' +
    '<ram:ApplicableHeaderTradeSettlement><ram:InvoiceCurrencyCode>' + v.currency + '</ram:InvoiceCurrencyCode><ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>' + v.lineTotal + '</ram:LineTotalAmount><ram:TaxBasisTotalAmount>' + (v.taxBasis || v.lineTotal) + '</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="' + v.currency + '">' + (v.tax || '0.00') + '</ram:TaxTotalAmount><ram:GrandTotalAmount>' + v.grand + '</ram:GrandTotalAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation></ram:ApplicableHeaderTradeSettlement></rsm:SupplyChainTradeTransaction></rsm:CrossIndustryInvoice>';
}
var CONTROL = { number: 'INV-2026-0042', date: '2026-11-20', seller: 'Control Seller GmbH', buyer: 'C&W Construction', currency: 'USD', lineTotal: '153.50', grand: '153.50', lines: [{ name: 'Oak', qty: '2', price: '61.75', amount: '123.50' }, { name: 'Elm', qty: '3', price: '10.00', amount: '30.00' }] };
// the page prints what the XML says (the demo books know the customer C&W Construction by name; the demo products Oak / Elm are known too), unless a mutant changes only the XML
function pageOf(v) { return { customer: v.buyer, number: v.number, date: v.date.slice(8) + '/' + v.date.slice(5, 7) + '/' + v.date.slice(0, 4), currency: v.currency, country: v.buyerCountry, subtotal: v.lineTotal, total: v.grand, lines: v.lines.map(function (l) { return [l.name, l.name + ' (printed)', l.qty, l.price, l.amount]; }) }; }
async function controlFile(over, xmlOnly) {
  var MSI = require(path.join(PDFD, 'corpus/make_sample_invoice.js')), PW = require(path.join(PDFD, 'pdf_write.js'));
  var v = Object.assign({}, CONTROL, over || {}), pdf0 = await MSI.make(pageOf(xmlOnly ? CONTROL : v)), withXml = await PW.embedFile(pdf0, 'factur-x.xml', new TextEncoder().encode(ciiXml(v)));
  return new Uint8Array(withXml.bytes);
}
module.exports = { ciiXml: ciiXml, CONTROL: CONTROL, pageOf: pageOf, controlFile: controlFile };
