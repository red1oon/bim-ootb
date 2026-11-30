// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// code_formats.js - "a code on the page is data" (bim-compiler prompts/SHEET_FRONT_DOOR.md §43): ONE table of the formats an invoice's QR code can hold. A new country is a new ROW, never an `if (country)` branch.
// Each row: id, name, publisher + source (the document its layout is taken from, read 2026-11-30), recognise(bytes), parse(bytes) -> { ok, facts } | { ok:false, why }, parts (the words), links, limits.
// PURE (node + browser, UMD). No network, nothing is "validated": a row says what the code SAYS, and what it cannot say (limits). Facts use ONE vocabulary for every row:
//   total (the amount, a plain decimal string) · currency · vatTotal · time · sellerName · sellerTaxId · iban · reference · buyerName · message · uuid · longId · portal
// API: decode(bytes|string) -> { id, name, ok, facts, words, links, limits, why, publisher }   (id 'unknown' when no row recognises it - said in words, never guessed)
//      printedOf(items) -> { figures, total }      what the PAGE prints (the figure beside "Total")
//      against(code, printed, pageText) -> { agree:[words], disagree:[words], notes:[words] }     the code's facts against the printed page, in words
//      erpCheck(code, inv) -> { checked:[names], contradicts:[{ fact, words }], notes:[words] }   the code's facts against an invoice's own data (pdf/invoice_xml.js)
//      FORMATS (the table), figure(text) -> canonical decimal string | null, decEq(a, b)
// Formats NOT in the table (said, not hidden): India's GST e-invoice signed QR - its field names are published only on the NIC sandbox (einv-apisandbox.nic.in), which could not be read from here
//   (connection refused 2026-11-30), so no row is written for it. The GSTN FAQ lists WHAT it holds (supplier / recipient GSTIN, document number, type, date, total, line count, main HSN, IRN, IRN date), not the field names.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.CodeFormats = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ── bytes and text ──
  function toBytes(x) { if (typeof x === 'string') return new TextEncoder().encode(x); return x instanceof Uint8Array ? x : new Uint8Array(x); }
  function utf8(b) { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return null; } }
  function latin1(b) { var s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s; }
  function decodeAs(b, label) { try { return new TextDecoder(label).decode(b); } catch (e) { return null; } }
  function lines(t) { return t.split(/\r\n|\n|\r/); }
  function b64(s) {   // Base64 -> bytes, or null (no atob: node and browser alike)
    if (!/^[A-Za-z0-9+\/]+={0,2}$/.test(s) || s.length % 4) return null;
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', out = [], v = 0, n = 0;
    for (var i = 0; i < s.length; i++) { var c = s.charAt(i); if (c === '=') break; v = (v << 6) | A.indexOf(c); n += 6; if (n >= 8) { n -= 8; out.push((v >> n) & 255); v &= (1 << n) - 1; } }
    return new Uint8Array(out);
  }

  // ── exact decimals: a figure compared as a number, never as text ──
  function figure(t) {   // "1 949.75" "1'949.75" "1.949,75" "189.50" "12.3" -> "1949.75" ...; null when it is no figure
    var s = String(t == null ? '' : t).replace(/[\s   ']/g, '').replace(/^[A-Za-z]{3}/, '').replace(/[A-Za-z]{3}$/, '').replace(/^[^\d.,+-]+|[^\d.,]+$/g, '');
    if (!/^[+-]?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
    var dot = s.lastIndexOf('.'), com = s.lastIndexOf(','), dec = -1;
    if (dot >= 0 && com >= 0) dec = Math.max(dot, com);
    else if (com >= 0) dec = /,\d{1,2}$/.test(s) && s.indexOf(',') === com ? com : -1;
    else if (dot >= 0) dec = s.indexOf('.') === dot ? dot : -1;   // one dot is a decimal point (invoices print two decimals); several are thousands
    var ip = (dec >= 0 ? s.slice(0, dec) : s).replace(/[.,]/g, ''), fp = dec >= 0 ? s.slice(dec + 1).replace(/[.,]/g, '') : '';
    if (!/^[+-]?\d+$/.test(ip) || (fp && !/^\d+$/.test(fp))) return null;
    return ip + (fp ? '.' + fp : '');
  }
  function scaled(a) { var m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(String(a)); if (!m) return null; var f = (m[3] || '').padEnd(8, '0').slice(0, 8); return BigInt(m[1] + m[2] + f); }
  function decEq(a, b) { var x = a == null ? null : scaled(a), y = b == null ? null : scaled(b); return x !== null && y !== null && x === y; }

  // ── the table ──
  var MY_HOSTS = { 'myinvois.hasil.gov.my': 'production', 'preprod.myinvois.hasil.gov.my': 'sandbox' };   // the SDK FAQ "What are the environment URLs?": the Invoicing Portal of PROD and SANDBOX
  var MY_RX = /^https:\/\/(myinvois\.hasil\.gov\.my|preprod\.myinvois\.hasil\.gov\.my)\/([A-Za-z0-9]+)\/share\/([A-Za-z0-9]+)$/;
  var TLV_NAMES = { 1: 'sellerName', 2: 'sellerTaxId', 3: 'time', 4: 'total', 5: 'vatTotal' };

  function tlv(b) {   // ZATCA Security Features Implementation Standards v1.2 §4.1: Tag = 1 byte, Length = 1 byte, Value = Length bytes; -> { tags:{n: bytes} } | null
    var tags = {}, i = 0;
    while (i < b.length) { if (i + 2 > b.length) return null; var t = b[i], l = b[i + 1]; if (i + 2 + l > b.length || t < 1 || t > 9 || tags[t]) return null; tags[t] = b.subarray(i + 2, i + 2 + l); i += 2 + l; }
    return { tags: tags };
  }

  var FORMATS = [
    {
      id: 'myinvois', name: 'MyInvois e-invoice (Malaysia)',
      publisher: 'LHDN MyInvois SDK: FAQ "How to get validation link and generate QR code" and API "Get Document" - the validation link is {envbaseurl}/uuid-of-document/share/longid; FAQ "What are the environment URLs?" lists the two portals',
      source: 'https://sdk.myinvois.hasil.gov.my/faq ; https://sdk.myinvois.hasil.gov.my/einvoicingapi/07-get-document/',
      recognise: function (b) { var t = utf8(b); return t !== null && MY_RX.test(t.trim()); },
      parse: function (b) { var m = MY_RX.exec(utf8(b).trim()); return { ok: true, facts: { uuid: m[2], longId: m[3], portal: MY_HOSTS[m[1]], host: m[1] } }; },
      parts: [['UUID', 'uuid'], ['portal', 'portal']],
      links: function (f) { return [{ label: 'Verify on the MyInvois portal', href: 'https://' + f.host + '/' + f.uuid + '/share/' + f.longId }]; },   // rebuilt from a recognised host and two alphanumeric ids: never the payload's own text
      limits: 'This code only points to the MyInvois portal. Whether the e-invoice is valid, or was cancelled, can be told only by the portal: use the link; this page does not say "valid".',
      check: [['uuid', 'id']]
    },
    {
      id: 'zatca', name: 'ZATCA e-invoice (Saudi Arabia)',
      publisher: 'ZATCA, "Electronic Invoice Security Features Implementation Standards" v1.2 (2023-05-19) section 4.1: Base64 of Tag-Length-Value, tags 1 seller name, 2 VAT registration number, 3 time stamp (ISO 8601), 4 invoice total (with VAT), 5 VAT total, 6-9 hash / signatures / keys; and the E-invoicing Detailed Technical Guideline section 6.4 (worked example)',
      source: 'https://zatca.gov.sa/ar/E-Invoicing/SystemsDevelopers/Documents/20230519_ZATCA_Electronic_Invoice_Security_Features_Implementation_Standards_vF.pdf ; https://Zatca.gov.sa/en/E-Invoicing/Introduction/Guidelines/Documents/E-invoicing-Detailed-Technical-Guideline.pdf',
      recognise: function (b) { var t = utf8(b); if (t === null) return false; var raw = b64(t.trim()); if (!raw) return false; var x = tlv(raw); return !!x && [1, 2, 3, 4, 5].every(function (k) { return x.tags[k]; }); },
      parse: function (b) {
        var x = tlv(b64(utf8(b).trim())), f = {}, why = null;
        Object.keys(TLV_NAMES).forEach(function (k) { var v = utf8(x.tags[k]); if (v === null) why = 'tag ' + k + ' is not UTF-8 text'; else f[TLV_NAMES[k]] = v; });
        if (why) return { ok: false, why: why };
        if (!figure(f.total) || !/^\d+(\.\d+)?$/.test(f.total)) return { ok: false, why: 'tag 4 (invoice total) is not a number: "' + f.total + '"' };
        if (!figure(f.vatTotal) || !/^\d+(\.\d+)?$/.test(f.vatTotal)) return { ok: false, why: 'tag 5 (VAT total) is not a number: "' + f.vatTotal + '"' };
        f.stamped = [6, 7, 8, 9].filter(function (k) { return x.tags[k]; }).join(',');   // which of the later tags (hash, signatures, key) are present: said, never checked
        return { ok: true, facts: f };
      },
      parts: [['seller', 'sellerName'], ['VAT no.', 'sellerTaxId'], ['time', 'time'], ['total (with VAT)', 'total'], ['VAT', 'vatTotal']],
      links: function () { return []; },
      limits: 'The hash, signatures and public key in tags 6 to 9 (when present) are not checked here; the amounts are read from the code and compared with the printed page, not validated by ZATCA.',
      check: [['total', 'figure'], ['sellerTaxId', 'id']]
    },
    {
      id: 'swissqr', name: 'Swiss QR-bill (SIX)',
      publisher: 'SIX, "Swiss Implementation Guidelines for the QR-bill" v2.4 (2026-02-24) section 4.2.2: line 1 "SPC", 2 version "0200", 3 coding 1, 4 IBAN, 5-11 creditor, 12-18 ultimate creditor, 19 amount, 20 currency, 21-27 debtor, 28 reference type, 29 reference, 30 unstructured message, 31 trailer "EPD"',
      source: 'https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/ig-qr-bill-v2.4-en.pdf',
      recognise: function (b) { var t = utf8(b); return t !== null && lines(t)[0] === 'SPC'; },
      parse: function (b) {
        var L = lines(utf8(b));
        if (L[1] !== '0200') return { ok: false, why: 'its version is "' + L[1] + '"; the guidelines this page follows (v2.4) allow only "0200"' };
        if (L.length < 31) return { ok: false, why: 'it has ' + L.length + ' lines; the guidelines need at least 31 (up to the trailer)' };
        if (L[30] !== 'EPD') return { ok: false, why: 'line 31 is "' + L[30] + '", not the trailer "EPD"' };
        var f = { iban: L[3], sellerName: L[5], currency: L[19], buyerName: L[21], refType: L[27], reference: L[28], message: L[29] };
        if (L[18] !== '') { if (!/^\d+\.\d{2}$/.test(L[18])) return { ok: false, why: 'line 19 (amount) is "' + L[18] + '", not a figure with two decimals' }; f.total = L[18]; } else f.open = true;   // an amount left empty: the payer fills it in
        Object.keys(f).forEach(function (k) { if (f[k] === '') delete f[k]; });
        return { ok: true, facts: f };
      },
      parts: [['pay to', 'sellerName'], ['IBAN', 'iban'], ['amount', 'total'], ['reference', 'reference'], ['payer', 'buyerName']],
      links: function () { return []; },
      limits: 'A QR-bill is a payment slip: it has no invoice number, date or line items, and no tax number. This page reads it; it does not pay or validate it.',
      check: [['total', 'figure'], ['iban', 'id']]
    },
    {
      id: 'epc', name: 'EPC payment code "GiroCode" (SEPA credit transfer)',
      publisher: 'European Payments Council, EPC069-12 v3.0 (2022-09-13) "Quick Response Code - Guidelines to Enable the Data Capture for the Initiation of a SEPA Credit Transfer" section 2.2: Service Tag BCD, version 001 / 002, character set 1-8, identification SCT, BIC, name, IBAN, amount (EUR + figure), purpose, structured reference, unstructured text, information',
      source: 'https://europeanpaymentscouncil.eu/sites/default/files/kb/file/2022-09/EPC069-12%20v3.0%20Quick%20Response%20Code%20-%20Guidelines%20to%20Enable%20the%20Data%20Capture%20for%20the%20Initiation%20of%20an%20SCT_0.pdf',
      recognise: function (b) { var L = lines(latin1(b)); return L[0] === 'BCD' && L[3] === 'SCT' && /^00[12]$/.test(L[1]); },
      parse: function (b) {
        var cs = { 1: 'utf-8', 2: 'iso-8859-1', 3: 'iso-8859-2', 4: 'iso-8859-4', 5: 'iso-8859-5', 6: 'iso-8859-7', 7: 'iso-8859-10', 8: 'iso-8859-15' }, L0 = lines(latin1(b)), label = cs[L0[2]];
        if (!label) return { ok: false, why: 'its character set code is "' + L0[2] + '"; the guidelines define 1 to 8' };
        var t = decodeAs(b, label); if (t === null) return { ok: false, why: 'its text is not valid ' + label }; var L = lines(t);
        if (L.length < 7 || !L[5] || !L[6]) return { ok: false, why: 'the beneficiary name or IBAN is missing' };
        var f = { version: L[1], bic: L[4], sellerName: L[5], iban: L[6], purpose: L[8], reference: L[9], message: L[10] };
        if (L[7]) { var m = /^EUR(\d+(?:\.\d{1,2})?)$/.exec(L[7]); if (!m) return { ok: false, why: 'its amount is "' + L[7] + '", not EUR and a figure' }; f.currency = 'EUR'; f.total = m[1]; }
        Object.keys(f).forEach(function (k) { if (f[k] === '' || f[k] == null) delete f[k]; });
        return { ok: true, facts: f };
      },
      parts: [['pay to', 'sellerName'], ['IBAN', 'iban'], ['amount', 'total'], ['reference', 'reference'], ['text', 'message']],
      links: function () { return []; },
      limits: 'An EPC code is a payment request: it has no invoice number, date or line items. This page reads it; it does not pay it.',
      check: [['total', 'figure'], ['iban', 'id']]
    }
  ];

  // ── decode: the row that recognises it, its facts, the words ──
  function plainIban(s) { return String(s).replace(/(.{4})(?=.)/g, '$1 '); }
  function valueWords(f, k) { return k === 'total' && f.currency ? f.currency + ' ' + f.total : k === 'iban' ? plainIban(f.iban) : f[k]; }
  function decode(payload) {
    var b = toBytes(payload), row = null, i;
    for (i = 0; i < FORMATS.length; i++) { var hit = false; try { hit = FORMATS[i].recognise(b); } catch (e) { hit = false; } if (hit) { row = FORMATS[i]; break; } }
    if (!row) {
      var t = utf8(b), shown = t === null ? '(binary, ' + b.length + ' bytes)' : t.replace(/\s+/g, ' ').trim().slice(0, 60) + (t.length > 60 ? '...' : '');
      return { id: 'unknown', name: 'Unknown code', ok: false, facts: {}, links: [], limits: '', why: 'not one of the formats this page knows (' + FORMATS.map(function (r) { return r.name; }).join('; ') + ')', words: 'A code this page does not know: ' + shown + '. It is shown as text only; nothing is opened from it.' };
    }
    var p = row.parse(b);
    if (!p.ok) return { id: row.id, name: row.name, ok: false, facts: {}, links: [], limits: row.limits, publisher: row.publisher, why: p.why, words: row.name + ' - this code could not be read: ' + p.why + '.' };
    var f = p.facts, shown2 = row.parts.filter(function (x) { return f[x[1]] != null && f[x[1]] !== ''; }).map(function (x) { return x[0] + ' ' + valueWords(f, x[1]); });
    if (f.open) shown2.push('no amount (the payer fills it in)');
    var links = row.links(f);
    return { id: row.id, name: row.name, ok: true, facts: f, links: links, limits: row.limits, publisher: row.publisher, check: row.check, words: [row.name].concat(shown2).concat(links.map(function (l) { return l.label; })).join(' · ') };
  }

  // ── what the page prints ──
  var TOTAL_RX = /(grand\s*total|total\s*(amount|due|payable|incl|inc|with|\(|:|\s*$)|amount\s*due|balance\s*due|amount\s*payable|^\s*total\b|\btotal\s+[\d(]|gesamtbetrag|rechnungsbetrag|endbetrag|\bgesamt\b|montant\s*total|total\s*ttc|net\s*à\s*payer|\bjumlah\b)/i;
  var NOT_TOTAL_RX = /(sub\s*-?\s*total|vat\s*total|tax\s*total|total\s*vat|total\s*tax|net\s*total|total\s*net|total\s*excl|total\s*before|discount|zwischensumme)/i;
  var FIG_RX = /[+-]?\d{1,3}(?:[    '.,]\d{3})+(?:[.,]\d{1,2})?|[+-]?\d+[.,]\d{1,2}|[+-]?\d+/g;
  function rowsOf(items) {   // the page's text runs (pdf_open.js items: { s, x0, base, h }) -> its rows, top to bottom, left to right
    var its = (items || []).slice().sort(function (a, b) { return a.base - b.base || a.x0 - b.x0; }), rows = [], cur = null;
    its.forEach(function (it) { var tol = Math.max(2, (it.h || 8) * 0.4); if (cur && Math.abs(it.base - cur.base) <= tol) { cur.runs.push(it); } else { cur = { base: it.base, runs: [it] }; rows.push(cur); } });
    return rows.map(function (r) { r.runs.sort(function (a, b) { return a.x0 - b.x0; }); return r.runs.map(function (x) { return x.s; }).join(' ').replace(/\s+/g, ' ').trim(); });
  }
  function figuresIn(row) { var out = [], m; FIG_RX.lastIndex = 0; while ((m = FIG_RX.exec(row))) { var v = figure(m[0]); if (v !== null) out.push(v); } return out; }
  function printedOf(items, textFallback) {
    var rs = items && items.length ? rowsOf(items) : lines(textFallback || '').map(function (s) { return s.replace(/\s+/g, ' ').trim(); }).filter(Boolean), figs = [], total = null;
    rs.forEach(function (r) { var fs = figuresIn(r); fs.forEach(function (v) { figs.push(v); }); if (fs.length && TOTAL_RX.test(r) && !NOT_TOTAL_RX.test(r)) total = fs[fs.length - 1]; });
    return { figures: figs, total: total, rows: rs.length, text: rs.join('\n') };
  }
  function norm(s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9]/g, '').toUpperCase(); }

  // ── the code against the page ──
  var LABEL = { total: 'total', sellerTaxId: 'VAT number', iban: 'IBAN', uuid: 'MyInvois UUID' };
  function against(code, printed, hasText) {
    var out = { agree: [], disagree: [], notes: [] };
    if (!code || !code.ok) return out;
    if (!hasText) { out.notes.push('This page has no text to compare the code with (a scan).'); return out; }
    (code.check || []).forEach(function (c) {
      var k = c[0], kind = c[1], v = code.facts[k]; if (v == null || v === '') return;
      if (kind === 'figure') {
        var has = printed.figures.some(function (x) { return decEq(x, v); });   // a CONTRADICTION needs the page's own total (the figure beside "Total"); a page that prints none cannot contradict, it is only said
        if (printed.total !== null && !decEq(printed.total, v)) out.disagree.push('The QR code says the ' + LABEL[k] + ' is ' + v + '; the page prints ' + printed.total + '.');
        else if (has) out.agree.push('The page prints the same ' + LABEL[k] + ' (' + v + ').');
        else out.notes.push('The QR code says the ' + LABEL[k] + ' is ' + v + '; no figure on the page equals it, and the page prints no ' + LABEL[k] + ' of its own to compare.');
      } else if (kind === 'id') {
        if (norm(printed.text).indexOf(norm(v)) >= 0) out.agree.push('The page prints the same ' + LABEL[k] + '.');
        else out.notes.push('The QR code gives the ' + LABEL[k] + ' ' + v + '; the page does not print it.');
      }
    });
    return out;
  }

  // ── the code against an invoice's own data (pdf/invoice_xml.js inv): a contradiction is refused by the ERP drop, in words ──
  function erpCheck(code, inv) {
    var out = { checked: [], contradicts: [], notes: [] };
    if (!code || !code.ok || !inv) return out;
    var f = code.facts;
    if (f.total != null) {
      var to = [inv.grand, inv.due].filter(function (x) { return x != null && x !== ''; });
      if (!to.length) out.notes.push('The invoice data has no total to compare the QR code\'s total (' + f.total + ') with.');
      else { out.checked.push('total'); if (!to.some(function (x) { return decEq(x, f.total); })) out.contradicts.push({ fact: 'total', words: 'The QR code says the total is ' + f.total + '; the invoice data says ' + inv.grand + '.' }); }
    }
    if (f.currency && inv.currency) { out.checked.push('currency'); if (norm(f.currency) !== norm(inv.currency)) out.contradicts.push({ fact: 'currency', words: 'The QR code says the currency is ' + f.currency + '; the invoice data says ' + inv.currency + '.' }); }
    if (f.sellerTaxId) {
      var ids = ((inv.seller && inv.seller.taxIds) || []).map(function (t) { return norm(t.id); }).filter(Boolean);
      if (!ids.length) out.notes.push('The invoice data gives the seller no tax number to compare the QR code\'s (' + f.sellerTaxId + ') with.');
      else { out.checked.push('sellerTaxId'); if (ids.indexOf(norm(f.sellerTaxId)) < 0) out.contradicts.push({ fact: 'sellerTaxId', words: 'The QR code gives the seller\'s tax number as ' + f.sellerTaxId + '; the invoice data says ' + ((inv.seller.taxIds || []).map(function (t) { return t.id; }).join(', ')) + '.' }); }
    }
    return out;
  }

  return { FORMATS: FORMATS, decode: decode, printedOf: printedOf, rowsOf: rowsOf, against: against, erpCheck: erpCheck, figure: figure, decEq: decEq, norm: norm, MY_HOSTS: MY_HOSTS };
});
