// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// invoice_xml.js - the ONE reader of an invoice that rides inside a PDF as an embedded XML file: Factur-X / ZUGFeRD (UN/CEFACT CII, ZUGFeRD 1.0 and 2.x, XRechnung-CII) and UBL 2.x. PURE (node + browser, UMD): bytes / text in, a described invoice out.
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md §40 rule (1) and §48.3 rules (1)-(4) (a MyInvois file: UBL 2.1 XML, LHDN's JSON form of it, the SDK's Get Document answer; W-MYINVOIS erp/tests/witness_myinvois.js) - Witnesses: W-XML-DROP (erp/tests/witness_xml_drop.js) and W-HAND-MARKS (pdf/tests/witness_hand_marks_oracle.js, which reads the SAME file as its oracle: one reader, no second copy).
// Reads only. Nothing is judged here (the arithmetic and the side are pdf/door_xml.js) and nothing is defaulted: a value the data does not carry is null, never a guess. Amounts stay the data's own decimal STRINGS (no floats).
// The names of the business terms (BT-n) and of the business groups are those of EN 16931-1 (CEN, 2017), the semantic model both syntaxes carry; each field below says which term it is.
// API: parse(text) -> invoice | { error } ; find(attachments) -> { found:false, ignored:[{name, why}] } | { found:true, name, inv } | { found:true, name, error } ; decode(bytes) -> text ; CREDIT (the credit-note type codes)
//   invoice = { syntax:'CII'|'UBL', scheme:'MyInvois' (a UBL invoice typed by LHDN's own list, MYINVOIS_TYPES) | undefined, myinvois:{ uuid, longId, status, validated, typeName } (only from a Get Document answer), profile (guideline id, BT-24), typeCode (BT-3), number (BT-1), date (BT-2, ISO), currency (BT-5),
//     seller / buyer = { name (BT-27 / BT-44), country (BT-40 / BT-55), taxIds:[{scheme,id}] (BT-31 / BT-48 VAT id and the other tax registrations), legalId, address1 (BT-35 / BT-50), address2 (BT-36 / BT-51), city (BT-37 / BT-52), postal (BT-38 / BT-53), region (BT-39 / BT-54),
//       contact, phone, email (BT-41..43 / BT-56..58) },
//     lineTotal (BT-106), allowanceTotal (BT-107), chargeTotal (BT-108), taxBasis (BT-109), tax (BT-110), grand (BT-112), prepaid (BT-113), rounding (BT-114), due (BT-115),
//     skippedLines (CII EXTENDED GROUP / INFORMATION lines, not counted), docAllowanceCharges:[{ charge:bool, amount }] (BG-20 / BG-21), taxes:[{ category (BT-118), rate (BT-119), basis (BT-116), amount (BT-117) }] (BG-23),
//     lines:[{ id (BT-126), name (BT-153), sellerCode (BT-155), buyerCode (BT-156), standardCode (BT-157), qty (BT-129), unit (BT-130), price (BT-146, NET), baseQty (BT-149), amount (BT-131), allowanceCharges:[{ charge, amount }] (BG-27 / BG-28), vatCat (BT-151), vatRate (BT-152) }] }
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.InvoiceXml = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // UNTDID 1001 document type codes that are CREDIT notes (the EN 16931 code list): 81 credit note related to goods or services, 83 credit note related to financial adjustments, 261 self billed credit note,
  // 262 consolidated credit note - goods and services, 296 credit note for price variation, 308 delcredere credit note, 381 credit note, 396 factored credit note, 420 optical character reading (OCR) payment credit note,
  // 458 reversal of debit, 532 forwarder's credit note. Anything else in that list is an invoice-like document (380 commercial invoice, 384 corrected, 389 self-billed, 875 partial construction, 751 invoice information ...).
  var CREDIT = ['81', '83', '261', '262', '296', '308', '381', '396', '420', '458', '532'];
  // LHDN MyInvois e-invoice types (sdk.myinvois.hasil.gov.my/codes/e-invoice-types/). Only an invoice (01) and a self-billed invoice (11) are invoices; UNTDID 1001's codes are 3 digits except 81 / 83, none of them here (§48.3 rule 3)
  var MYINVOIS_TYPES = { '01': 'Invoice', '02': 'Credit Note', '03': 'Debit Note', '04': 'Refund Note', '11': 'Self-billed Invoice', '12': 'Self-billed Credit Note', '13': 'Self-billed Debit Note', '14': 'Self-billed Refund Note' };

  // W-SEC-7 (ERPSecurity §15): a dropped file is untrusted. A numeric entity outside Unicode (> U+10FFFF) used to THROW out of String.fromCodePoint; it now reads as U+FFFD. Nesting is capped: a real e-invoice is ~15 deep, and the recursive walkers below overflowed the stack on 1e5.
  var MAX_DEPTH = 256, MAX_WRAP = 4;
  function cpChar(n) { return n >= 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : '\uFFFD'; }
  // ── a minimal tree reader: local names only, attributes, text; entities and CDATA. (No library: the page has none either, and the XML here is only READ.) ──
  function xmlTree(src) {
    var root = { n: '#', a: {}, c: [], t: '' }, st = [root], i = 0, ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    var un = function (s) { return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) { return e[0] === '#' ? cpChar(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ent[e] != null ? ent[e] : m); }); };
    while (i < src.length) {
      var lt = src.indexOf('<', i);
      if (lt < 0) break;
      if (lt > i) st[st.length - 1].t += un(src.slice(i, lt));
      if (src.startsWith('<!--', lt)) { var e0 = src.indexOf('-->', lt); i = e0 < 0 ? src.length : e0 + 3; continue; }
      if (src.startsWith('<![CDATA[', lt)) { var e1 = src.indexOf(']]>', lt); st[st.length - 1].t += src.slice(lt + 9, e1 < 0 ? src.length : e1); i = e1 < 0 ? src.length : e1 + 3; continue; }
      if (src[lt + 1] === '?' || src[lt + 1] === '!') { var e2 = src.indexOf('>', lt); i = e2 < 0 ? src.length : e2 + 1; continue; }
      var gt = lt + 1, q = null; while (gt < src.length && (q || src[gt] !== '>')) { var ch = src[gt]; if (q) { if (ch === q) q = null; } else if (ch === '"' || ch === "'") q = ch; gt++; }
      var tag = src.slice(lt + 1, gt);
      if (tag[0] === '/') { if (st.length > 1) st.pop(); i = gt + 1; continue; }
      var self = tag[tag.length - 1] === '/', body = self ? tag.slice(0, -1) : tag, nmm = /^[^\s/>]+/.exec(body);
      if (!nmm) { i = gt + 1; continue; }
      var nm = nmm[0], a = {};
      body.slice(nm.length).replace(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g, function (m, k, v, d, s) { a[k.replace(/^.*:/, '')] = un(d != null ? d : s); return ''; });
      var node = { n: nm.replace(/^.*:/, ''), a: a, c: [], t: '' }; st[st.length - 1].c.push(node); if (!self) st.push(node); if (st.length > MAX_DEPTH) return { n: '#toodeep', a: {}, c: [], t: '' }; i = gt + 1;
    }
    return root.c[0] || null;
  }
  function descs(n, name, out) { out = out || []; ((n && n.c) || []).forEach(function (k) { if (k.n === name) out.push(k); descs(k, name, out); }); return out; }
  function kids(n, name) { return ((n && n.c) || []).filter(function (k) { return k.n === name; }); }
  function at(n, p) {   // 'A/B/C': A anywhere below n (first, depth first), then B, C as children
    var s = p.split('/'), cur = n && descs(n, s[0])[0]; for (var i = 1; cur && i < s.length; i++) cur = kids(cur, s[i])[0]; return cur || null;
  }
  function tx(n) { return n ? n.t.replace(/\s+/g, ' ').trim() || null : null; }
  function kid(n, p) { var s = p.split('/'), cur = n; for (var i = 0; cur && i < s.length; i++) cur = kids(cur, s[i])[0]; return cur || null; }   // an exact path of children
  function xmlDate(s, fmt) { s = String(s || '').trim(); if (/^\d{8}$/.test(s) && (!fmt || fmt === '102')) return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); return null; }
  function flag(n) { var t = String(tx(n) || '').toLowerCase(); return t === 'true' || t === '1'; }
  function amountOf(node, cur) {   // several amounts of one kind may stand side by side in different currencies (the tax total in the invoice currency and in the accounting currency): the one in the invoice currency, else the one without a currency
    var list = node || []; if (!list.length) return null;
    var hit = list.filter(function (n) { return !n.a.currencyID || (cur && n.a.currencyID === cur); })[0] || list[0]; return tx(hit);
  }

  // ── Cross Industry Invoice: Factur-X, ZUGFeRD 2.x, XRechnung-CII (CrossIndustryInvoice) and ZUGFeRD 1.0 (CrossIndustryDocument) ──
  function ciiParty(p) {
    if (!p) return { name: null, country: null, taxIds: [], legalId: null, address1: null, address2: null, city: null, postal: null, region: null, contact: null, phone: null, email: null };
    var ad = kids(p, 'PostalTradeAddress')[0], ct = kids(p, 'DefinedTradeContact')[0];
    return { name: tx(kids(p, 'Name')[0]) || tx(at(p, 'Name')), country: tx(kid(ad, 'CountryID')), address1: tx(kid(ad, 'LineOne')), address2: tx(kid(ad, 'LineTwo')), city: tx(kid(ad, 'CityName')), postal: tx(kid(ad, 'PostcodeCode')), region: tx(kid(ad, 'CountrySubDivisionName')),
      taxIds: kids(p, 'SpecifiedTaxRegistration').map(function (r) { var id = kids(r, 'ID')[0]; return id && tx(id) ? { scheme: id.a.schemeID || null, id: tx(id) } : null; }).filter(Boolean),
      legalId: tx(at(p, 'SpecifiedLegalOrganization/ID')), contact: tx(kid(ct, 'PersonName')), phone: tx(kid(ct, 'TelephoneUniversalCommunication/CompleteNumber')), email: tx(kid(ct, 'EmailURIUniversalCommunication/URIID')) };
  }
  function ciiAC(list) { return list.map(function (a) { return { charge: flag(kid(a, 'ChargeIndicator/Indicator')), amount: tx(kids(a, 'ActualAmount')[0]) }; }); }
  function parseCII(root) {
    var doc = at(root, 'ExchangedDocument') || at(root, 'HeaderExchangedDocument') || {}, dt = at(doc, 'IssueDateTime/DateTimeString');
    var hs = descs(root, 'ApplicableHeaderTradeSettlement')[0] || descs(root, 'ApplicableSupplyChainTradeSettlement')[0] || null;
    var sum = kids(hs, 'SpecifiedTradeSettlementHeaderMonetarySummation')[0] || kids(hs, 'SpecifiedTradeSettlementMonetarySummation')[0] || null;
    var cur = tx(kids(hs, 'InvoiceCurrencyCode')[0]) || tx(at(root, 'InvoiceCurrencyCode'));
    var amt = function (nm) { return sum ? amountOf(kids(sum, nm), cur) : null; };
    var lines = descs(root, 'IncludedSupplyChainTradeLineItem').map(function (li) {
      var prod = kids(li, 'SpecifiedTradeProduct')[0], q = descs(li, 'BilledQuantity')[0], net = descs(li, 'NetPriceProductTradePrice')[0] || null, gross = descs(li, 'GrossPriceProductTradePrice')[0] || null;
      var pr = net ? kids(net, 'ChargeAmount')[0] : (gross && !descs(gross, 'AppliedTradeAllowanceCharge').length ? kids(gross, 'ChargeAmount')[0] : null), bq = net ? kids(net, 'BasisQuantity')[0] : null;   // BT-146 is the NET price; a gross price that carries a price allowance is not it
      var st = kids(li, 'SpecifiedLineTradeSettlement')[0] || kids(li, 'SpecifiedSupplyChainTradeSettlement')[0] || null;
      var ld = kids(li, 'AssociatedDocumentLineDocument')[0];
      var lt = kids(st, 'ApplicableTradeTax')[0] || null;   // BG-30 LINE VAT INFORMATION: BT-151 category, BT-152 rate (ZUGFeRD 1.0 calls the rate ApplicablePercent)
      return { id: tx(at(li, 'AssociatedDocumentLineDocument/LineID')), status: tx(kid(ld, 'LineStatusReasonCode')) || tx(kid(ld, 'LineStatusCode')), name: tx(kids(prod, 'Name')[0]), sellerCode: tx(kids(prod, 'SellerAssignedID')[0]), buyerCode: tx(kids(prod, 'BuyerAssignedID')[0]), standardCode: tx(kids(prod, 'GlobalID')[0]),
        qty: tx(q), unit: q && q.a.unitCode || null, price: tx(pr), baseQty: tx(bq), amount: tx(descs(li, 'LineTotalAmount')[0]), allowanceCharges: ciiAC(kids(st, 'SpecifiedTradeAllowanceCharge')),
        vatCat: tx(kid(lt, 'CategoryCode')), vatRate: tx(kid(lt, 'RateApplicablePercent')) || tx(kid(lt, 'ApplicablePercent')) };
    });
    var counted = lines.filter(function (l) { return !/^(GROUP|INFORMATION)$/i.test(String(l.status || '')); });   // EXTENDED profile: a GROUP line is the sum of its DETAIL lines and an INFORMATION line is a note - neither is counted in BT-106 (measured: with them the lines add up to twice the data's own sum)
    return { syntax: 'CII', skippedLines: lines.length - counted.length, profile: tx(at(root, 'GuidelineSpecifiedDocumentContextParameter/ID')), typeCode: tx(kids(doc, 'TypeCode')[0]), number: tx(kids(doc, 'ID')[0]), date: xmlDate(tx(dt), dt && dt.a.format), currency: cur,
      seller: ciiParty(descs(root, 'SellerTradeParty')[0]), buyer: ciiParty(descs(root, 'BuyerTradeParty')[0]),
      lineTotal: amt('LineTotalAmount'), allowanceTotal: amt('AllowanceTotalAmount'), chargeTotal: amt('ChargeTotalAmount'), taxBasis: amt('TaxBasisTotalAmount'), tax: amt('TaxTotalAmount'), grand: amt('GrandTotalAmount'), prepaid: amt('TotalPrepaidAmount'), rounding: amt('RoundingAmount'), due: amt('DuePayableAmount'),
      docAllowanceCharges: ciiAC(kids(hs, 'SpecifiedTradeAllowanceCharge')).concat(kids(hs, 'SpecifiedLogisticsServiceCharge').map(function (c) { return { charge: true, amount: tx(kids(c, 'AppliedAmount')[0]) }; })),   // a logistics service charge (EXTENDED) is a document-level charge counted in BT-108
      taxes: kids(hs, 'ApplicableTradeTax').map(function (t) { return { category: tx(kids(t, 'CategoryCode')[0]), rate: tx(kids(t, 'RateApplicablePercent')[0]) || tx(kids(t, 'ApplicablePercent')[0]), basis: tx(kids(t, 'BasisAmount')[0]), amount: tx(kids(t, 'CalculatedAmount')[0]) }; }),
      lines: counted };
  }

  // ── UBL 2.x Invoice (also Peppol BIS / XRechnung-UBL) ──
  function ublParty(side, root) {
    var p = at(root, side + '/Party'); if (!p) return { name: null, country: null, taxIds: [], legalId: null, address1: null, address2: null, city: null, postal: null, region: null, contact: null, phone: null, email: null };
    var ad = kids(p, 'PostalAddress')[0], ct = kids(p, 'Contact')[0], le = kids(p, 'PartyLegalEntity')[0];
    var pid = function (scheme) { return kids(p, 'PartyIdentification').map(function (r) { return kids(r, 'ID')[0]; }).filter(function (id) { return id && id.a.schemeID === scheme && tx(id); }).map(tx); };   // MyInvois: the TIN and the BRN are PartyIdentification ids by schemeID (§48.3 rule 2)
    var adl = kids(ad, 'AddressLine').map(function (x) { return tx(kid(x, 'Line')); }).filter(Boolean), street = tx(kid(ad, 'StreetName'));   // MyInvois writes AddressLine/Line, no StreetName
    return { name: tx(kid(le, 'RegistrationName')) || tx(at(p, 'PartyName/Name')), country: tx(kid(ad, 'Country/IdentificationCode')), address1: street || adl[0] || null, address2: street ? tx(kid(ad, 'AdditionalStreetName')) : (adl.slice(1).join(', ') || null), city: tx(kid(ad, 'CityName')), postal: tx(kid(ad, 'PostalZone')), region: tx(kid(ad, 'CountrySubentity')),
      taxIds: kids(p, 'PartyTaxScheme').map(function (r) { var id = kids(r, 'CompanyID')[0]; return id && tx(id) ? { scheme: tx(kid(r, 'TaxScheme/ID')), id: tx(id) } : null; }).filter(Boolean).concat(pid('TIN').map(function (id) { return { scheme: 'TIN', id: id }; })),
      legalId: tx(kid(le, 'CompanyID')) || pid('BRN')[0] || null, contact: tx(kid(ct, 'Name')), phone: tx(kid(ct, 'Telephone')), email: tx(kid(ct, 'ElectronicMail')),
      // MyInvois, additive (Witness W-EINV-WRITE, erp/tests/witness_einv_write.js): the state CODE, EVERY party identification by scheme (TIN, BRN, NRIC, SST, TTX ...), the MSIC code + activity
      regionCode: tx(kid(ad, 'CountrySubentityCode')), ids: kids(p, 'PartyIdentification').map(function (r) { var id = kids(r, 'ID')[0]; return id ? { scheme: id.a.schemeID || null, id: tx(id) } : null; }).filter(Boolean),
      industry: kids(p, 'IndustryClassificationCode')[0] ? { code: tx(kids(p, 'IndustryClassificationCode')[0]), name: kids(p, 'IndustryClassificationCode')[0].a.name || null } : null,
      addressLines: kids(ad, 'AddressLine').map(function (x) { return tx(kid(x, 'Line')); }) };
  }
  function ublTax(t) { return { category: tx(kid(t, 'TaxCategory/ID')), rate: tx(kid(t, 'TaxCategory/Percent')) || tx(kids(t, 'Percent')[0]), basis: tx(kids(t, 'TaxableAmount')[0]), amount: tx(kids(t, 'TaxAmount')[0]), exemption: tx(kid(t, 'TaxCategory/TaxExemptionReason')) }; }
  function ublAC(list) { return list.map(function (a) { return { charge: flag(kids(a, 'ChargeIndicator')[0]), amount: tx(kids(a, 'Amount')[0]) }; }); }
  function parseUBL(root) {
    var cur = tx(kids(root, 'DocumentCurrencyCode')[0]), mon = kids(root, 'LegalMonetaryTotal')[0] || null, ma = function (nm) { return mon ? amountOf(kids(mon, nm), cur) : null; };
    var tts = kids(root, 'TaxTotal'), tt = tts.filter(function (t) { var a = kids(t, 'TaxAmount')[0]; return a && (!a.a.currencyID || a.a.currencyID === cur); })[0] || tts[0] || null;
    var lines = kids(root, 'InvoiceLine').map(function (li) {
      var q = kids(li, 'InvoicedQuantity')[0], it = kids(li, 'Item')[0], pr = kids(li, 'Price')[0];
      var ctc = kid(it, 'ClassifiedTaxCategory'), lts = ctc ? null : kid(li, 'TaxTotal/TaxSubtotal');   // MyInvois: the line's tax is its own TaxTotal/TaxSubtotal (rate in TaxSubtotal/Percent), not Item/ClassifiedTaxCategory
      return { id: tx(kids(li, 'ID')[0]), name: tx(kid(it, 'Name')) || tx(kid(it, 'Description')), sellerCode: tx(kid(it, 'SellersItemIdentification/ID')), buyerCode: tx(kid(it, 'BuyersItemIdentification/ID')), standardCode: tx(kid(it, 'StandardItemIdentification/ID')),
        qty: tx(q), unit: q && q.a.unitCode || null, price: tx(kid(pr, 'PriceAmount')), baseQty: tx(kid(pr, 'BaseQuantity')), amount: tx(kids(li, 'LineExtensionAmount')[0]), allowanceCharges: ublAC(kids(li, 'AllowanceCharge')),
        vatCat: ctc ? tx(kid(ctc, 'ID')) : tx(kid(lts, 'TaxCategory/ID')), vatRate: ctc ? tx(kid(ctc, 'Percent')) : (tx(kid(lts, 'TaxCategory/Percent')) || tx(kid(lts, 'Percent'))),
        // MyInvois, additive (W-EINV-WRITE): the classification codes by list, the line's own tax total and EVERY tax subtotal of the line, the country of origin, the price extension
        classifications: kids(it, 'CommodityClassification').map(function (cc) { var k = kids(cc, 'ItemClassificationCode')[0]; return k ? { list: k.a.listID || null, code: tx(k) } : null; }).filter(Boolean),
        taxAmount: tx(kid(li, 'TaxTotal/TaxAmount')), taxes: kids(kid(li, 'TaxTotal'), 'TaxSubtotal').map(ublTax), origin: tx(kid(it, 'OriginCountry/IdentificationCode')), priceExtension: tx(kid(li, 'ItemPriceExtension/Amount')) };
    });
    var type = tx(kids(root, 'InvoiceTypeCode')[0]);
    return { syntax: 'UBL', scheme: MYINVOIS_TYPES[type] ? 'MyInvois' : undefined, profile: tx(kids(root, 'CustomizationID')[0]), typeCode: type, number: tx(kids(root, 'ID')[0]), date: xmlDate(tx(kids(root, 'IssueDate')[0])), currency: cur,
      seller: ublParty('AccountingSupplierParty', root), buyer: ublParty('AccountingCustomerParty', root),
      lineTotal: ma('LineExtensionAmount'), allowanceTotal: ma('AllowanceTotalAmount'), chargeTotal: ma('ChargeTotalAmount'), taxBasis: ma('TaxExclusiveAmount'), tax: tt ? tx(kids(tt, 'TaxAmount')[0]) : null, grand: ma('TaxInclusiveAmount') || ma('PayableAmount'), prepaid: ma('PrepaidAmount'), rounding: ma('PayableRoundingAmount'), due: ma('PayableAmount'),
      docAllowanceCharges: ublAC(kids(root, 'AllowanceCharge')),
      taxes: tt ? kids(tt, 'TaxSubtotal').map(function (t) { return { category: tx(kid(t, 'TaxCategory/ID')), rate: tx(kid(t, 'TaxCategory/Percent')) || tx(kids(t, 'Percent')[0]), basis: tx(kids(t, 'TaxableAmount')[0]), amount: tx(kids(t, 'TaxAmount')[0]), exemption: tx(kid(t, 'TaxCategory/TaxExemptionReason')) }; }) : [],
      issueTime: tx(kids(root, 'IssueTime')[0]), versionId: (kids(root, 'InvoiceTypeCode')[0] || { a: {} }).a.listVersionID || null,   // MyInvois, additive (W-EINV-WRITE)
      period: kids(root, 'InvoicePeriod')[0] ? { from: tx(kid(kids(root, 'InvoicePeriod')[0], 'StartDate')), to: tx(kid(kids(root, 'InvoicePeriod')[0], 'EndDate')), description: tx(kid(kids(root, 'InvoicePeriod')[0], 'Description')) } : null,
      lines: lines };
  }

  // text -> the invoice, or { error } (not XML, or XML that is neither a CII nor a UBL invoice: then `root` names the element so a caller can say what it is)
  // LHDN's JSON form of a UBL document (the SDK's JSON samples): { "_D": <namespace>, "_A", "_B", "Invoice": [ { "ID": [ { "_": "INV1", "schemeID": ... } ], ... } ] } -> the SAME tree xmlTree makes (§48.3 rule 1: one reader)
  function jsonTree(name, o, depth) {
    depth = depth || 0; if (depth > MAX_DEPTH) throw new Error('TOODEEP');
    var node = { n: name, a: {}, c: [], t: '' };
    Object.keys(o || {}).forEach(function (k) {
      var v = o[k];
      if (k === '_') node.t = v == null ? '' : String(v);
      else if (Array.isArray(v)) v.forEach(function (x) { if (x && typeof x === 'object') node.c.push(jsonTree(k, x, depth + 1)); });
      else if (v != null && typeof v !== 'object') node.a[k] = String(v);
    });
    return node;
  }
  function parseJson(text, wrap) {
    var o; try { o = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch (e) { return { error: 'not JSON (' + e.message + ')' }; }
    if (o && typeof o === 'object' && typeof o.document === 'string' && (o.uuid || o.longId)) {   // the SDK's Get Document answer: the original document as a string + LHDN's metadata (§48.3 rule 4)
      if ((wrap || 0) >= MAX_WRAP) return { error: 'a MyInvois answer wrapped inside more than ' + MAX_WRAP + ' other answers: refused' }; var inner = parse(o.document, (wrap || 0) + 1); if (inner.error) return { error: 'the e-invoice inside this MyInvois answer could not be read (' + inner.error + ')' };
      inner.myinvois = { uuid: o.uuid || null, longId: o.longId || null, status: o.status || null, validated: o.dateTimeValidated || null, typeName: o.typeName || null }; return inner;
    }
    var keys = o && typeof o === 'object' ? Object.keys(o).filter(function (k) { return Array.isArray(o[k]) && k[0] !== '_'; }) : [];
    if (keys.length !== 1 || !o[keys[0]][0] || typeof o[keys[0]][0] !== 'object') return { error: 'JSON that is neither a MyInvois document nor a MyInvois Get Document answer' };
    try { return fromRoot(jsonTree(keys[0], o[keys[0]][0])); } catch (e) { if (e && e.message === 'TOODEEP') return { error: 'nested deeper than ' + MAX_DEPTH + ' levels: not an e-invoice' }; throw e; }
  }
  function fromRoot(root) {
    if (/^(CrossIndustryInvoice|CrossIndustryDocument)$/.test(root.n)) return parseCII(root);
    if (root.n === 'Invoice') return parseUBL(root);
    if (root.n === 'CreditNote') { var cn = parseUBL(root); cn.typeCode = tx(kids(root, 'CreditNoteTypeCode')[0]) || '381'; cn.lines = []; return cn; }   // a UBL credit note: described only far enough to refuse it by name
    return { error: 'XML root <' + root.n + '> is neither a CII nor a UBL invoice', root: root.n };
  }
  function parse(text, wrap) {
    var s = String(text || ''); if (/^\uFEFF?\s*[{]/.test(s)) return parseJson(s, wrap);
    var root = xmlTree(s); if (!root) return { error: 'not XML' };
    if (root.n === '#toodeep') return { error: 'nested deeper than ' + MAX_DEPTH + ' levels: not an e-invoice' };
    return fromRoot(root);
  }
  // bytes -> text, honouring the encoding the XML declares (UTF-8 when it declares none; a BOM is dropped)
  function decode(bytes) {
    var head = ''; for (var i = 0; i < Math.min(bytes.length, 200); i++) head += String.fromCharCode(bytes[i]);
    var m = /<\?xml[^>]*encoding\s*=\s*["']([A-Za-z0-9._-]+)["']/.exec(head), label = m ? m[1] : 'utf-8';
    try { return new TextDecoder(label).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
  }
  // the embedded files of a PDF ({ name: bytes }, pdf_open.js .attachments) -> the invoice data they carry. The first .xml that IS an invoice (CII / UBL). An .xml that is something else (an order, a metadata file) is ignored and said so.
  function find(attachments) {
    var names = Object.keys(attachments || {}).filter(function (k) { return /\.xml$/i.test(k); }), ignored = [];
    for (var i = 0; i < names.length; i++) {
      var inv = parse(decode(attachments[names[i]]));
      if (inv.error === 'not XML' && /factur|zugferd|xrechnung/i.test(names[i])) return { found: true, name: names[i], error: 'the file ' + names[i] + ' is not readable XML', ignored: ignored };   // named as an e-invoice's data file, yet no XML: the data is there and broken, not absent
      if (inv.error) { ignored.push({ name: names[i], why: inv.error }); continue; }
      return { found: true, name: names[i], inv: inv, ignored: ignored };
    }
    return { found: false, ignored: ignored };
  }
  return { parse: parse, find: find, decode: decode, xmlTree: xmlTree, CREDIT: CREDIT, MYINVOIS_TYPES: MYINVOIS_TYPES };
});
