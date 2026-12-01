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
// §49 (SHEET_FRONT_DOOR.md §49.1): the SAME table also holds GENERAL rows - a payment code (EMVCo merchant QR, read from PayNet's DuitNow V1.5), a web address, mail / phone / SMS / map point, a Wi-Fi join code, a
//   contact card, plain text - so a bubble on the page can say what ANY code holds (the safety case: see where a link goes before anything opens). Their facts NEVER use the invoice words (total, currency,
//   sellerTaxId): the ERP drop's checks read those, and a general code must not change what the ERP does. Their address is in `opens`, not `links` (the drop reads links[0] as a portal link).
//   decode() also returns raw (the full text) and rows ([label, value, secret?] for the bubble).
// Formats NOT in the table (said, not hidden): MECARD / MATMSG (NTT DoCoMo's page is gone, 404, and its archive could not be read 2026-12-01), SMSTO (ZXing: no specification found) - such a code is
//   "a code this page does not know" + its raw text. India's GST e-invoice signed QR - its field names are published only on the NIC sandbox (einv-apisandbox.nic.in), which could not be read from here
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


  // ── §49.1 the general rows' helpers ──
  function punyLabel(l) {   // RFC 3492 decode of one "xn--" label -> Unicode, or null
    var b = 36, tmin = 1, tmax = 26, skew = 38, damp = 700, n = 128, bias = 72, i = 0, out = [], s = l.slice(4), d = s.lastIndexOf('-'), k, j;
    if (d > 0) for (j = 0; j < d; j++) { if (s.charCodeAt(j) >= 128) return null; out.push(s.charCodeAt(j)); }
    function digit(c) { return c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : b; }
    function adapt(delta, num, first) { delta = first ? Math.floor(delta / damp) : delta >> 1; delta += Math.floor(delta / num); for (k = 0; delta > ((b - tmin) * tmax) >> 1; k += b) delta = Math.floor(delta / (b - tmin)); return Math.floor(k + (b - tmin + 1) * delta / (delta + skew)); }
    for (j = d > 0 ? d + 1 : 0; j < s.length;) {
      var oldi = i, w = 1;
      for (k = b; ; k += b) { if (j >= s.length) return null; var dg = digit(s.charCodeAt(j++)); if (dg >= b) return null; i += dg * w; var t = k <= bias ? tmin : k >= bias + tmax ? tmax : k - bias; if (dg < t) break; w *= b - t; }
      bias = adapt(i - oldi, out.length + 1, oldi === 0); n += Math.floor(i / (out.length + 1)); i %= out.length + 1; out.splice(i++, 0, n);
    }
    try { return String.fromCodePoint.apply(null, out); } catch (e) { return null; }
  }
  function query(q) { var o = {}; String(q || '').replace(/^\?/, '').split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='), k = i < 0 ? kv : kv.slice(0, i), v = i < 0 ? '' : kv.slice(i + 1); try { k = decodeURIComponent(k.replace(/\+/g, ' ')); v = decodeURIComponent(v); } catch (e) { /* kept as written */ } o[k.toLowerCase()] = v; }); return o; }
  function pct(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function short(s, n) { s = String(s); return s.length > n ? s.slice(0, n) + '...' : s; }
  function tlv2(t) {   // EMVCo / PayNet: ID 2 characters, length 2 digits, value -> [[id, value]] | null
    var out = [], i = 0;
    while (i < t.length) { if (i + 4 > t.length) return null; var id = t.substr(i, 2), ln = t.substr(i + 2, 2); if (!/^\d\d$/.test(id) || !/^\d\d$/.test(ln)) return null; var n = Number(ln); if (i + 4 + n > t.length) return null; out.push([id, t.substr(i + 4, n)]); i += 4 + n; }
    return out;
  }
  function crc16(t) { var c = 0xFFFF, i, k; for (i = 0; i < t.length; i++) { c ^= (t.charCodeAt(i) & 255) << 8; for (k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return ('000' + c.toString(16).toUpperCase()).slice(-4); }   // ISO/IEC 13239, poly 1021, init FFFF (PayNet: over everything up to and incl. "6304")
  var EMV_SCHEMES = { 'A0000006150001': { name: 'DuitNow (PayNet, Malaysia)', sub: { '01': 'acquirer', '02': 'QR id', '03': 'merchant descriptor', '04': 'mobile number' } } };   // PayNet V1.5 ID 26: "Malaysia AID: A0000006150001"
  var EMV_ADD = { '01': 'bill number', '02': 'mobile number', '03': 'store', '04': 'loyalty number', '05': 'reference', '06': 'customer', '07': 'terminal', '08': 'purpose', '10': 'merchant tax id' };   // PayNet V1.5 ID 62
  var ISO4217 = { '458': 'MYR' };   // only the code PayNet's page names ("Use 458 for Malaysian Ringgit"); any other is shown as its number
  var SCHEME_RX = /^[A-Za-z][A-Za-z0-9+.\-]*:\S/;   // "scheme:..." - a code that names a kind of address this table has no row for is UNKNOWN, never plain text
  function wifiFields(t) {   // ZXing "Barcode Contents": KEY:value;... with \ escaping \ ; , " : - order free, ";;" ends it
    var f = {}, cur = '', parts = [], i;
    for (i = 0; i < t.length; i++) { var c = t.charAt(i); if (c === '\\' && i + 1 < t.length) { cur += '\u0000' + t.charAt(++i); continue; } if (c === ';') { parts.push(cur); cur = ''; continue; } cur += c; }
    if (cur) parts.push(cur);
    parts.forEach(function (p) { var j = p.indexOf(':'); if (j <= 0) return; var v = p.slice(j + 1).replace(/\u0000(.)/g, '$1'); if (/^".*"$/.test(p.slice(j + 1))) v = v.slice(1, -1); f[p.slice(0, j).toUpperCase()] = v; });
    return f;
  }
  function vcardLines(t) { return t.replace(/\r\n[ \t]|\n[ \t]/g, '').split(/\r\n|\n|\r/); }   // RFC 6350 §3.2: a line break followed by a space or tab is a fold
  function vunesc(v) { return v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1'); }
  var GEN_LIMITS = 'This bubble shows what the code CONTAINS - facts, not a verdict on who made it; nothing is opened, joined, called or paid by pointing at it.';   // §49.4 (5): no 'safe' - the bubble states facts, not a verdict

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
    },
    // ── §49.1 GENERAL rows (after the invoice rows: an invoice row still wins). Facts never use the invoice words; addresses are in `opens` ──
    {
      id: 'emvco', name: 'Payment code (EMVCo merchant QR, e.g. DuitNow)',
      publisher: 'PayNet, DuitNow QR "Merchant-Presented Mode" V1.5 (QR data object, overview, example): the EMVCo merchant-presented layout - ID 2 characters, length 2 digits; 00 first, 63 CRC last (ISO/IEC 13239, polynomial 1021, initial FFFF, over everything up to and incl. "6304")',
      source: 'https://docs.developer.paynet.my/docs/duitNow-QR/integration/QR-generation-specification/merchant-presented-mode/qr-data-object',
      recognise: function (b) { var t = utf8(b); if (t === null) return false; t = t.trim(); if (!/^0002\d\d/.test(t) || !/6304[0-9A-Fa-f]{4}$/.test(t)) return false; var x = tlv2(t); return !!x && x[x.length - 1][0] === '63'; },
      parse: function (b) {
        var t = utf8(b).trim(), x = tlv2(t), f = { accounts: [] }, add = {};
        x.forEach(function (kv) {
          var id = kv[0], v = kv[1], n = Number(id);
          if (id === '01') f.initiation = v === '11' ? 'static (the payer types the amount, or it is printed)' : v === '12' ? 'dynamic (made for one payment)' : v;
          else if (n >= 26 && n <= 51) { var sub = tlv2(v), a = { template: id, fields: [] }; (sub || []).forEach(function (s2) { if (s2[0] === '00') a.scheme = s2[1]; else a.fields.push(s2); }); var sc = EMV_SCHEMES[a.scheme]; a.name = sc ? sc.name : 'scheme ' + (a.scheme || '(not given)'); a.fields = a.fields.map(function (s2) { return [sc && sc.sub[s2[0]] ? sc.sub[s2[0]] : 'field ' + s2[0], s2[1]]; }); f.accounts.push(a); }
          else if (id === '52') f.mcc = v;
          else if (id === '53') f.ccy = ISO4217[v] || 'ISO 4217 code ' + v;
          else if (id === '54') f.amount = v;
          else if (id === '58') f.country = v;
          else if (id === '59') f.merchantName = v;
          else if (id === '60') f.city = v;
          else if (id === '61') f.postal = v;
          else if (id === '62') (tlv2(v) || []).forEach(function (s2) { add[s2[0]] = s2[1]; });
          else if (id === '63') f.crc = v.toUpperCase();
        });
        if (!f.merchantName) return { ok: false, why: 'it names no merchant (ID 59)' };
        if (f.amount != null && !/^\d+(\.\d*)?$/.test(f.amount)) return { ok: false, why: 'its amount (ID 54) is "' + f.amount + '", not digits and a point' };
        f.crcOk = crc16(t.slice(0, -4)) === f.crc;
        Object.keys(add).forEach(function (k) { if (k === '10') f.merchantTaxId = add[k]; else f['add' + k] = add[k]; });
        return { ok: true, facts: f };
      },
      show: function (f) {
        var r = [['pay to', f.merchantName], ['city', f.city], ['country', f.country], ['amount', f.amount != null ? (f.ccy ? f.ccy + ' ' : '') + f.amount : 'none (the payer types it)']];
        f.accounts.forEach(function (a) { r.push(['account', a.name + (a.fields.length ? ': ' + a.fields.map(function (x) { return x[0] + ' ' + x[1]; }).join(', ') : '')]); });
        Object.keys(EMV_ADD).forEach(function (k) { var v = k === '10' ? f.merchantTaxId : f['add' + k]; if (v != null) r.push([EMV_ADD[k], v]); });
        r.push(['kind', f.initiation]); r.push(['check digits', f.crcOk ? 'match its content' : 'DO NOT match its content: the code was damaged or altered']);
        return r;
      },
      notes: function (f) { return f.crcOk ? [] : ['Its check digits (CRC ' + f.crc + ') do not match its content: the code was damaged or altered after it was made.']; },
      parts: [], links: function () { return []; },
      limits: 'A payment code names WHO gets the money. Only your bank app can show the real account holder before you pay; check that name against the page. This page pays nothing.'
    },
    {
      id: 'url', name: 'Web address',
      publisher: 'WHATWG URL Standard (the browser\'s own URL parser); http and https only - any other scheme is a code this page does not know',
      source: 'https://url.spec.whatwg.org/',
      recognise: function (b) { var t = utf8(b); if (t === null) return false; t = t.trim(); if (!/^https?:\/\/\S+$/i.test(t)) return false; try { new URL(t); return true; } catch (e) { return false; } },
      parse: function (b) {
        var t = utf8(b).trim(), u = new URL(t), host = u.hostname, f = { address: u.href, host: host, scheme: u.protocol.replace(':', '') }, n = [];
        if (u.protocol === 'http:') n.push('It is http, not https: what you send to it travels unencrypted.');
        if (/^\d+(\.\d+){3}$/.test(host) || /^\[/.test(host)) n.push('Its host is a bare IP number (' + host + '), not a name.');
        if (/(^|\.)xn--/i.test(host)) { var uni = host.split('.').map(function (l) { return /^xn--/i.test(l) ? (punyLabel(l.toLowerCase()) || l) : l; }).join('.'); f.hostReads = uni; n.push('Its host is written in punycode (' + host + '); on screen it reads "' + uni + '" - letters from another alphabet can look like familiar ones.'); }
        if (u.username || u.password) n.push('It carries a user name before "@" ("' + pct(u.username) + '"); the site it really goes to is ' + host + '.');
        if (t.length > 200) n.push('It is ' + t.length + ' characters long.');
        f.notes = n;
        return { ok: true, facts: f };
      },
      show: function (f) { return [['address', f.address], ['goes to', f.host + (f.hostReads ? ' (reads "' + f.hostReads + '")' : '')]]; },
      notes: function (f) { return f.notes; },
      opens: function (f) { return [{ label: 'Open ' + f.host, href: f.address }]; },
      parts: [], links: function () { return []; },
      limits: 'This shows where the code points BEFORE anything opens. It states facts about the address, not a verdict on the site; it opens only if you click the link.'
    },
    {
      id: 'mailto', name: 'E-mail', publisher: 'RFC 6068 "The mailto URI Scheme"', source: 'https://www.rfc-editor.org/rfc/rfc6068',
      recognise: function (b) { var t = utf8(b); return t !== null && /^mailto:/i.test(t.trim()); },
      parse: function (b) { var t = utf8(b).trim(), q = t.indexOf('?'), to = pct(t.slice(7, q < 0 ? undefined : q)), o = q < 0 ? {} : query(t.slice(q)); return { ok: true, facts: { to: to, subject: o.subject, body: o.body, cc: o.cc, href: t } }; },
      show: function (f) { return [['to', f.to], ['cc', f.cc], ['subject', f.subject], ['text', f.body == null ? null : short(f.body, 300)]]; },
      opens: function (f) { return [{ label: 'Write this e-mail', href: f.href }]; },
      parts: [], links: function () { return []; }, limits: GEN_LIMITS
    },
    {
      id: 'tel', name: 'Phone number', publisher: 'RFC 3966 "The tel URI for Telephone Numbers"', source: 'https://www.rfc-editor.org/rfc/rfc3966',
      recognise: function (b) { var t = utf8(b); return t !== null && /^tel:[+0-9()*#.\- ]+(;.*)?$/i.test(t.trim()); },
      parse: function (b) { var t = utf8(b).trim(); return { ok: true, facts: { number: t.slice(4).split(';')[0], href: t } }; },
      show: function (f) { return [['number', f.number]]; },
      opens: function (f) { return [{ label: 'Call ' + f.number, href: f.href }]; },
      parts: [], links: function () { return []; }, limits: GEN_LIMITS
    },
    {
      id: 'sms', name: 'Text message', publisher: 'RFC 5724 "URI Scheme for GSM Short Message Service"', source: 'https://www.rfc-editor.org/rfc/rfc5724',
      recognise: function (b) { var t = utf8(b); return t !== null && /^sms:/i.test(t.trim()); },
      parse: function (b) { var t = utf8(b).trim(), q = t.indexOf('?'), o = q < 0 ? {} : query(t.slice(q)); return { ok: true, facts: { to: pct(t.slice(4, q < 0 ? undefined : q)), body: o.body, href: t } }; },
      show: function (f) { return [['to', f.to], ['text', f.body == null ? null : short(f.body, 300)]]; },
      opens: function (f) { return [{ label: 'Write this message', href: f.href }]; },
      parts: [], links: function () { return []; }, limits: GEN_LIMITS
    },
    {
      id: 'geo', name: 'Map point', publisher: 'RFC 5870 "A Uniform Resource Identifier for Geographic Locations"', source: 'https://www.rfc-editor.org/rfc/rfc5870',
      recognise: function (b) { var t = utf8(b); return t !== null && /^geo:-?\d+(\.\d+)?,-?\d+(\.\d+)?(,-?\d+(\.\d+)?)?(;.*)?$/i.test(t.trim()); },
      parse: function (b) { var c = utf8(b).trim().slice(4).split(';')[0].split(','), la = Number(c[0]), lo = Number(c[1]); if (Math.abs(la) > 90 || Math.abs(lo) > 180) return { ok: false, why: 'its latitude / longitude (' + c[0] + ', ' + c[1] + ') is off the earth' }; return { ok: true, facts: { lat: c[0], lon: c[1], alt: c[2] } }; },
      show: function (f) { return [['latitude', f.lat], ['longitude', f.lon], ['altitude (m)', f.alt]]; },
      parts: [], links: function () { return []; }, limits: GEN_LIMITS
    },
    {
      id: 'wifi', name: 'Wi-Fi join code',
      publisher: 'ZXing "Barcode Contents", Wi-Fi Network config: WIFI: T (WEP / WPA / WPA2-EAP / nopass) S (name) P (password) H (hidden), E / A / I / PH2 for EAP; \\ escapes \\ ; , " : - IANA\'s "wifi" registration points to the Wi-Fi Alliance WPA3 specification section 7, a login-walled download NOT read here',
      source: 'https://github.com/zxing/zxing/wiki/Barcode-Contents',
      recognise: function (b) { var t = utf8(b); return t !== null && /^WIFI:/i.test(t.trim()); },
      parse: function (b) { var f = wifiFields(utf8(b).trim().slice(5)); if (!f.S) return { ok: false, why: 'it gives no network name (S)' }; return { ok: true, facts: { ssid: f.S, auth: f.T || 'none', password: f.P, hidden: f.H, eap: f.E, identity: f.I, anonymous: f.A, phase2: f.PH2 } }; },
      show: function (f) { return [['network', f.ssid], ['security', f.auth === 'nopass' ? 'none (open network)' : f.auth], ['password', f.password, true], ['hidden network', f.hidden], ['EAP method', f.eap], ['identity', f.identity], ['anonymous identity', f.anonymous], ['phase 2', f.phase2]]; },
      notes: function (f) { return /^(nopass|none)$/i.test(f.auth) ? ['It joins an OPEN network: anyone nearby can read what is sent over it.'] : []; },
      parts: [], links: function () { return []; },
      limits: 'This code joins a Wi-Fi network; this page does not join it. A network\'s NAME says nothing about who runs it.'
    },
    {
      id: 'vcard', name: 'Contact card', publisher: 'RFC 6350 "vCard Format Specification"', source: 'https://www.rfc-editor.org/rfc/rfc6350',
      recognise: function (b) { var t = utf8(b); return t !== null && /^BEGIN:VCARD/i.test(t.trim()) && /END:VCARD\s*$/i.test(t); },
      parse: function (b) {
        var f = { tel: [], email: [], url: [], adr: [] };
        vcardLines(utf8(b).trim()).forEach(function (l) {
          var i = l.indexOf(':'); if (i < 0) return; var k = l.slice(0, i).split(';')[0].replace(/^item\d+\./i, '').toUpperCase(), v = l.slice(i + 1);
          if (k === 'FN') f.name = vunesc(v); else if (k === 'N' && !f.name) f.name = v.split(';').slice(0, 2).reverse().filter(Boolean).map(vunesc).join(' '); else if (k === 'ORG') f.org = vunesc(v.replace(/;/g, ', ')); else if (k === 'TITLE') f.title = vunesc(v);
          else if (k === 'TEL') f.tel.push(v.replace(/^tel:/i, '')); else if (k === 'EMAIL') f.email.push(v); else if (k === 'URL') f.url.push(v); else if (k === 'ADR') f.adr.push(v.split(';').filter(Boolean).map(vunesc).join(', ')); else if (k === 'NOTE') f.note = vunesc(v);
        });
        return { ok: true, facts: f };
      },
      show: function (f) { var r = [['name', f.name], ['organisation', f.org], ['title', f.title]]; f.tel.forEach(function (x) { r.push(['phone', x]); }); f.email.forEach(function (x) { r.push(['e-mail', x]); }); f.adr.forEach(function (x) { r.push(['address', x]); }); f.url.forEach(function (x) { r.push(['web', x]); }); if (f.note) r.push(['note', short(f.note, 300)]); return r; },
      parts: [], links: function () { return []; },
      limits: 'A contact card is what its maker typed: it does not prove who the person is. Its web addresses are shown as text, not links.'
    },
    {
      id: 'text', name: 'Plain text', publisher: 'UTF-8 text that names no kind of address (no "scheme:" at its start)', source: 'https://www.rfc-editor.org/rfc/rfc3629',
      recognise: function (b) { var t = utf8(b); return t !== null && t.trim() !== '' && !SCHEME_RX.test(t.trim()) && !/[\u0000-\u0008\u000E-\u001F]/.test(t); },
      parse: function (b) { return { ok: true, facts: { text: utf8(b).trim() } }; },
      show: function (f) { return [['text', short(f.text, 500)]]; },
      parts: [], links: function () { return []; }, limits: 'Plain text: there is nothing in it to open.'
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
      return { id: 'unknown', name: 'Unknown code', ok: false, facts: {}, links: [], opens: [], rows: [], notes: [], raw: t === null ? shown : t.slice(0, 2000), limits: 'A code this page does not know is shown as text only; nothing is opened from it.', why: 'not one of the formats this page knows (' + FORMATS.map(function (r) { return r.name; }).join('; ') + ')', words: 'A code this page does not know: ' + shown + '. It is shown as text only; nothing is opened from it.' };
    }
    var p = row.parse(b);
    var raw = utf8(b); raw = raw === null ? '(binary, ' + b.length + ' bytes)' : raw.slice(0, 2000);
    if (!p.ok) return { id: row.id, name: row.name, ok: false, facts: {}, links: [], opens: [], rows: [], notes: [], raw: raw, limits: row.limits, publisher: row.publisher, why: p.why, words: row.name + ' - this code could not be read: ' + p.why + '.' };
    var f = p.facts, shown2 = row.parts.filter(function (x) { return f[x[1]] != null && f[x[1]] !== ''; }).map(function (x) { return x[0] + ' ' + valueWords(f, x[1]); });
    if (f.open) shown2.push('no amount (the payer fills it in)');
    var links = row.links(f), rows = row.show ? row.show(f).filter(function (r) { return r[1] != null && r[1] !== ''; }) : row.parts.filter(function (x) { return f[x[1]] != null && f[x[1]] !== ''; }).map(function (x) { return [x[0], String(valueWords(f, x[1]))]; });
    if (row.show) shown2 = rows.map(function (r) { return r[0] + ' ' + (r[2] ? '(hidden)' : r[1]); });
    return { id: row.id, name: row.name, ok: true, facts: f, links: links, opens: row.opens ? row.opens(f) : [], rows: rows, notes: row.notes ? row.notes(f) : [], raw: raw, limits: row.limits, publisher: row.publisher, check: row.check, words: [row.name].concat(shown2).concat(links.map(function (l) { return l.label; })).join(' · ') };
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
    if (!code || !code.ok || !code.check) return out;   // a general row (§49.1) has nothing to compare with an invoice's print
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

  return { FORMATS: FORMATS, decode: decode, crc16: crc16, punyLabel: punyLabel, printedOf: printedOf, rowsOf: rowsOf, against: against, erpCheck: erpCheck, figure: figure, decEq: decEq, norm: norm, MY_HOSTS: MY_HOSTS };
});
