#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-INVOICE-CODES (bim-compiler prompts/SHEET_FRONT_DOOR.md §43: "a code on the page is data" - the QR codes on an invoice PDF are read ON THE DEVICE, said in plain words, checked against the printed page, and
//   used by the ERP drop). READ THE LOG after every run: every verdict is a §INVCODES line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged; a claim whose input could not be fetched says so
//   (it is not a pass); a mutant that THROWS is CRASHED, not killed.
// THE ISSUES THIS PROVES OR DISPROVES (each claim names its own):
//   (a) a QR code on a page - drawn as vectors OR as a picture - is FOUND and DECODED on the device, and its facts equal the values its PUBLISHER prints as the example (the SIX / EPC documents carry real codes; ZATCA / MyInvois examples are text in the publisher's own
//       document and their pages are MADE here - said per file in §INVCODES-FILE)
//   (b) a fact that disagrees with the printed page is SAID, in the spec's words ("The QR code says the total is 189.50; the page prints 199.50."); the page never says a code is "valid" (MyInvois validity is the portal's, India's signature is not checked)
//   (c) a format that is not in the table is said UNKNOWN, never guessed, and is shown as text, never as a link
//   (d) LAZY: a page that cannot hold a code is not drawn for this and the fallback decoder (jsQR) is not fetched until a page might hold one; the browser's own BarcodeDetector is used when it is there
//   (e) the ERP drop: the code's total / currency / seller tax number CHECK the invoice data (a contradiction refused in words, nothing written), the marked total is checked on the marks path, a seller tax number the books hold picks that partner, a MyInvois UUID and
//       its verify link go in the drop's words and the attachment's text note and NO row beyond the draft's own is written
// FORMATS WITHOUT A ROW: India's GST e-invoice signed QR - its field names are published on the NIC sandbox only, which could not be read (connection refused 2026-11-30); a MyInvois PUBLIC sample PDF - hasil.gov.my refuses automated clients - so that page is MADE.
// CLAIMS: T1-T3 the table · Y1-Y4 published example values per format (node) · U1 unknown · O1-O3 the publishers' documents hold the example values the claims use · A1-A3 against(): disagree / agree / no total printed · R1 erpCheck · J1 the vendored decoder's hash and licence ·
//   P1 EPC public pages · P2 SIX public pages · P3 a plain URL code is a WEB ADDRESS (§49.1): shown in full, its one link is the address itself, no portal link · Z1 ZATCA made page (vector) · Z2 (picture) · M1 MyInvois made page · D1 disagreement words on a page whose print differs · V1 the page never claims valid · LZ lazy · B1 BarcodeDetector used when present ·
//   E1 the ERP drop agrees · E2 total contradicted -> refused · E3 seller tax number contradicted -> refused · E4 MyInvois UUID + link in words and note, same rows as with no code · E5 supplier by tax number · E6 marks: marked total contradicted -> refused · E6b agrees -> drafted · E7 QR only -> refused in words
// MUTANTS (INVCODES_MUTANTS=1; each rewrites the file the page / ERP is served, the text must match exactly once, else NOT-APPLIED; the claim it names must print FAIL in a child run, without a throw):
//   X1 a row removed from the table (kills Z1) · X2 a mismatch not said (D1) · X3 the ERP accepts a contradicted total (E2) · X4 the page claims "valid" (V1) · X5 the decoder fetched for every page (LZ) · X6 the tax-number match off (E5) · X7 BarcodeDetector never used (B1) · X8 marked total not compared (E6)
// LIVE: INVCODES_URL=<site url> judges the live site (no mutants, node claims still local).
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_invoice_codes.js | tee logs/invoice_codes_$(date +%s).log   (INVCODES_ONLY=node,page,erp  INVCODES_CASES=Z1,E2  INVCODES_CORPUS=<folder, default logs/code_corpus>  INVCODES_MUTANTS=1)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), ERP = path.join(ROOT, 'erp');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
if (!process.env.SQLJS) process.env.SQLJS = process.env.SQLJS_DIR || path.join(ROOT, 'tests/node_modules/sql.js');
var BASE = process.env.INVCODES_URL ? String(process.env.INVCODES_URL).replace(/\/*$/, '/') : '', MUTANT = process.env.INVCODES_MUTANT || '', CORPUS = process.env.INVCODES_CORPUS || path.join(ROOT, 'logs/code_corpus'), TMP = path.join(ROOT, 'logs/invcodes_tmp');
var ONLY = (process.env.INVCODES_ONLY || '').split(',').filter(Boolean), on = function (p) { return !ONLY.length || ONLY.indexOf(p) >= 0; };
var CASES = (process.env.INVCODES_CASES || '').split(',').filter(Boolean), want = function (k) { return !CASES.length || CASES.indexOf(k) >= 0; };
var _log = console.log; console.log = function () { /* the libraries' own lines: the pages' are captured per page */ }; console.warn = function () {};
function say(s) { _log(s); }
var J = JSON.stringify, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
var CHECKS = { judged: 0, failed: 0 }, FAILED = [], INCONC = [];
function check(key, rule, ok, info) { if (!want(key) && !want(key.slice(0, 2)) && !want(key.slice(0, -1))) return; CHECKS.judged++; if (!ok) { CHECKS.failed++; FAILED.push(key); } say('  §INVCODES-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 1100))); }
function inconclusive(key, why) { INCONC.push(key); say('  §INVCODES-CHECK key=' + key + ' INCONCLUSIVE why="' + why + '"'); }

var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var CFm = require(path.join(PDFD, 'code_formats.js')), FX = require(path.join(PDFD, 'tests/code_fixture.js')), CF = require(path.join(PDFD, 'tests/cii_fixture.js')), MFX = require(path.join(PDFD, 'tests/marks_fixture.js')), IX = require(path.join(PDFD, 'invoice_xml.js'));
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var sha = function (b) { return crypto.createHash('sha256').update(b).digest('hex'); };

// ═══ the witness's OWN encoders (an oracle independent of pdf/code_formats.js): the payloads the publishers' documents describe ═══
function tlvB64(fields) {   // ZATCA Security Features Implementation Standards v1.2 §4.1: Tag (1 byte) Length (1 byte) Value (UTF-8), Base64
  var out = []; fields.forEach(function (f, i) { var v = Buffer.from(f, 'utf8'); out.push(Buffer.from([i + 1, v.length]), v); }); return Buffer.concat(out).toString('base64');
}
function swissPayload(o) {   // SIX v2.4 §4.2.2 line by line (CRLF), the order of the guidelines' Table 17 "Data for QR payment part, example 1"
  var L = ['SPC', '0200', '1', o.iban, 'S', o.name, o.street || '', o.bldg || '', o.zip || '', o.town || '', 'CH', '', '', '', '', '', '', '', o.amount == null ? '' : o.amount, o.ccy, 'S', o.debtor || '', o.dstreet || '', o.dbldg || '', o.dzip || '', o.dtown || '', 'CH', o.refType, o.ref || '', o.message || '', 'EPD'];
  return L.join('\r\n');
}
function epcPayload(o, charsetCode, enc) { var t = ['BCD', o.version, String(charsetCode), 'SCT', o.bic || '', o.name, o.iban, o.amount, o.purpose || '', o.ref || '', o.text || '', o.info || ''].join('\n').replace(/\n+$/, ''); return enc === 'latin1' ? Buffer.from(t, 'latin1') : Buffer.from(t, 'utf8'); }
var ZATCA_EXAMPLE = 'ARVCb2JzIEJhc2VtZW50IFJlY29yZHMCDzEwMDAyNTkwNjcwMDAwMwMUMjAyMi0wNC0yNVQxNTozMDowMFoECjIxMDAxMDAuOTkFCTMxNTAxNS4xNQ==';   // ZATCA E-invoicing Detailed Technical Guideline §6.4 step 1 (checked against the document: O2)
var ZATCA_FACTS = { sellerName: 'Bobs Basement Records', sellerTaxId: '100025906700003', time: '2022-04-25T15:30:00Z', total: '2100100.99', vatTotal: '315015.15' };   // the same section's own decoded table (hex -> string)
var MYI = { uuid: 'F9D425P6DS7D8IU', longId: null, host: 'preprod.myinvois.hasil.gov.my' };   // the SDK's Get Document example (the long id is read from the document: O3)

// ═══ the corpus ═══
var C = null;
async function corpus() {
  C = await FX.ensureCorpus(CORPUS); var out = {};
  Object.keys(C.files).forEach(function (n) { var f = C.files[n], m = FX.MAN.files.filter(function (x) { return x.name === n; })[0]; out[n] = f.ok ? fs.readFileSync(f.path) : null; say('§INVCODES-FILE name=' + n + ' source=PUBLIC publisher="' + m.publisher + '" url=' + m.url + ' licence="' + m.licence + '" sha256=' + (f.sha256 || '-') + (f.ok ? ' ok=true' : ' ok=false why="' + f.why + '"')); });
  say('§INVCODES-FILE name=qrcode-generator-1.4.4.js source=TEST-DEPENDENCY (makes the QR of MADE pages only) licence=' + FX.MAN.encoder.licence + ' sha256=' + (C.encoder.sha256 || '-') + (C.encoder.ok ? ' ok=true' : ' ok=false why="' + C.encoder.why + '"'));
  Object.keys(C.docs).forEach(function (n) { say('§INVCODES-FILE name=' + n + ' source=PUBLIC-LIVE-PAGE (unpinned) url=' + FX.MAN.docs.filter(function (x) { return x.name === n; })[0].url + ' sha256=' + (C.docs[n].sha256 || '-') + (C.docs[n].ok ? ' ok=true' : ' ok=false why="' + C.docs[n].why + '"')); });
  var html = C.docs['myinvois_sdk_get_document.html']; var h = html && html.ok ? fs.readFileSync(html.path, 'utf8') : '';
  var m = /longId<\/td>[\s\S]*?<td>([A-Z0-9 ]+)<\/td>/.exec(h) || /(LIJAF97HJJKH[A-Z0-9 ]+)</.exec(h); MYI.longId = m ? m[1].replace(/\s+/g, '') : null; MYI.hasUuid = h.indexOf(MYI.uuid) >= 0;
  say('§INVCODES-MADE names=zatca_made_vector.pdf,zatca_made_picture.pdf,myinvois_made.pdf,disagree_made.pdf,unknown_made,erp controls (Factur-X control + a QR) source=MADE by pdf/tests/code_fixture.js: a QR of the publisher\'s own example payload drawn by pdf-lib; NO public PDF found for ZATCA (the guideline holds the example as TEXT) or MyInvois (hasil.gov.my refuses automated clients)');
  return out;
}
async function textOf(bytes) {   // a PDF's text, for the oracle claims
  var d = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0, isEvalSupported: false }).promise, t = '', pages = [];
  for (var p = 1; p <= d.numPages; p++) { var pg = await d.getPage(p), tc = await pg.getTextContent(); pages.push(tc.items.map(function (i) { return i.str + (i.hasEOL ? '\n' : ' '); }).join('')); }
  await d.destroy(); return pages;
}
var enc = function () { return C && C.encoder.ok ? C.encoder.path : null; };

// ═══ node claims ═══
async function nodeClaims(files) {
  // T: the table
  var F = CFm.FORMATS;
  check('T1', 'ONE table: every row names its id, name, PUBLISHER document and source url, recognise / parse functions, words (parts) and the limits it cannot say; ids are unique; >= 4 rows', F.length >= 4 && F.every(function (r) { return r.id && r.name && /^(https?:)/.test(r.source) && r.publisher && typeof r.recognise === 'function' && typeof r.parse === 'function' && Array.isArray(r.parts) && r.limits; }) && new Set(F.map(function (r) { return r.id; })).size === F.length, { ids: F.map(function (r) { return r.id; }) });
  var src = fs.readFileSync(path.join(PDFD, 'code_formats.js'), 'utf8'), code = src.split('\n').filter(function (l) { return !/^\s*\/\//.test(l); }).join('\n');
  check('T2', 'a new format is a new ROW: the decoder and the checks name no country in an `if` (no `=== \'MY\'`-style branch; the only format names in code are the row ids in the table itself)', !/(if|\?)\s*\([^)]*(['"])(MY|SA|IN|CH|DE|ZATCA|MyInvois)\2/i.test(code.replace(/id: '[a-z]+'/g, '')) && (code.match(/\.id === '/g) || []).length === 0, { branches: code.match(/\.id === '[a-z]+'/g) });
  check('T3', 'no row for India\'s GST signed QR (its layout was not readable from a publisher document): a code of that kind is said UNKNOWN, not guessed', !F.some(function (r) { return /india|gst/i.test(r.id + r.name); }), { rows: F.map(function (r) { return r.id; }) });
  // U1: unknown said
  var u = CFm.decode('MECARD:N:Owen,Sean;;'), uw = CFm.decode('https://qrco.de/bbXEnh');   // §49.1: a web address now has its own row; MECARD has none (its publisher's page is gone)
  check('U1', 'a code no row recognises (MECARD) is said UNKNOWN in words and shown as text, with no link; a plain web address is the general "Web address" row - shown in full, NO portal link (links), its own address the only thing that can open (opens)', u.id === 'unknown' && !u.ok && /^A code this page does not know: MECARD:N:Owen,Sean;;\. It is shown as text only; nothing is opened from it\.$/.test(u.words) && !u.links.length && !u.opens.length && u.raw === 'MECARD:N:Owen,Sean;;' && uw.id === 'url' && !uw.links.length && uw.opens.length === 1 && uw.opens[0].href === 'https://qrco.de/bbXEnh' && /address https:\/\/qrco\.de\/bbXEnh/.test(uw.words), { u: u, uw: uw });
  // Y1: MyInvois, the SDK's own example
  if (MYI.longId && MYI.hasUuid) {
    var url = 'https://' + MYI.host + '/' + MYI.uuid + '/share/' + MYI.longId, d1 = CFm.decode(url);
    check('Y1', 'MyInvois: the SDK\'s example uuid / long id as {envbaseurl}/uuid/share/longid -> facts equal, the portal named (sandbox), the verify link REBUILT from the table\'s host, the words say "Verify on the MyInvois portal" and the limits say validity is the portal\'s', d1.ok && d1.id === 'myinvois' && d1.facts.uuid === MYI.uuid && d1.facts.longId === MYI.longId && d1.facts.portal === 'sandbox' && d1.links.length === 1 && d1.links[0].href === url && /Verify on the MyInvois portal/.test(d1.words) && /Whether the e-invoice is valid, or was cancelled, can be told only by the portal/.test(d1.limits), d1);
    var bad = ['https://evil.example/' + MYI.uuid + '/share/' + MYI.longId, 'http://myinvois.hasil.gov.my/' + MYI.uuid + '/share/' + MYI.longId, 'https://myinvois.hasil.gov.my.evil.example/' + MYI.uuid + '/share/' + MYI.longId, 'https://myinvois.hasil.gov.my/' + MYI.uuid + '/share/' + MYI.longId + '?x=1'].map(function (x) { return CFm.decode(x); });
    check('Y1b', 'a MyInvois-shaped link on ANY other host, scheme or with a query is NOT MyInvois and gets NO portal link (the page links only to the two portals of the SDK FAQ; since §49.1 it is shown as a plain web address)', bad.every(function (x) { return x.id !== 'myinvois' && !x.links.length; }), { got: bad.map(function (x) { return x.id; }) });
  } else inconclusive('Y1', 'the SDK page could not be fetched or no longer holds its example (' + (MYI.hasUuid ? 'long id not found' : 'uuid not found') + ')');
  // Y2: ZATCA, the guideline's own example
  var d2 = CFm.decode(ZATCA_EXAMPLE);
  check('Y2', 'ZATCA: the Detailed Technical Guideline §6.4 example decodes to ITS OWN table (seller Bobs Basement Records, VAT no. 100025906700003, 2022-04-25T15:30:00Z, total 2100100.99, VAT 315015.15); tags 6-9 absent -> said, signature not checked in the limits', d2.ok && d2.id === 'zatca' && Object.keys(ZATCA_FACTS).every(function (k) { return d2.facts[k] === ZATCA_FACTS[k]; }) && d2.facts.stamped === '' && /not checked/.test(d2.limits), d2);
  var tl = Buffer.from(ZATCA_EXAMPLE, 'base64'), cut = tl.subarray(0, tl.length - 3).toString('base64');
  check('Y2b', 'ZATCA: a TLV cut short is not recognised (a different thing is not read as an invoice); the same bytes with tag 5 missing are not recognised either (since §49.1 such Base64 is shown as PLAIN TEXT - still no invoice row, no invoice check)', [cut, tlvB64(['a', 'b', 'c', 'd'])].every(function (x) { var d = CFm.decode(x); return d.id !== 'zatca' && !d.check && !('total' in d.facts); }), { cut: CFm.decode(cut).id, tag5: CFm.decode(tlvB64(['a', 'b', 'c', 'd'])).id });
  // Y3: Swiss QR-bill, SIX Table 17 (Annex A example 1)
  var s1 = swissPayload({ iban: 'CH6431961000004421557', name: 'Max Muster & Söhne (sample company)', street: 'Musterstrasse', bldg: '123', zip: '8000', town: 'Seldwyla', amount: '50.00', ccy: 'CHF', debtor: 'Simon Muster', dstreet: 'Musterstrasse', dbldg: '1', dzip: '8000', dtown: 'Seldwyla', refType: 'QRR', ref: '000008207791225857421286694', message: 'Payment of travel' }), d3 = CFm.decode(s1);
  check('Y3', 'Swiss QR-bill: SIX v2.4 Annex A Table 17 (example 1) as the guidelines order its 31 lines -> the facts equal its values (creditor, IBAN CH64 3196 1000 0044 2155 7, CHF 50.00, payer Simon Muster, QRR reference, message)', d3.ok && d3.id === 'swissqr' && d3.facts.iban === 'CH6431961000004421557' && d3.facts.sellerName === 'Max Muster & Söhne (sample company)' && d3.facts.total === '50.00' && d3.facts.currency === 'CHF' && d3.facts.buyerName === 'Simon Muster' && d3.facts.refType === 'QRR' && d3.facts.reference === '000008207791225857421286694' && d3.facts.message === 'Payment of travel', d3);
  var d3b = CFm.decode(s1.replace('0200', '0300')), d3c = CFm.decode(s1.replace('EPD', 'XXX')), d3d = CFm.decode(swissPayload({ iban: 'CH5204835012345671000', name: 'Sample Foundation', amount: null, ccy: 'CHF', refType: 'NON' }));
  check('Y3b', 'Swiss QR-bill: another version, a wrong trailer are said in words (recognised, NOT read); an empty amount is "no amount (the payer fills it in)", not 0', !d3b.ok && /version is "0300"/.test(d3b.words) && !d3c.ok && /not the trailer "EPD"/.test(d3c.words) && d3d.ok && d3d.facts.total === undefined && /no amount \(the payer fills it in\)/.test(d3d.words), { b: d3b.words, c: d3c.words, d: d3d.words });
  // Y4: EPC, the document's V1 / V2 examples
  var e1 = CFm.decode(epcPayload({ version: '001', bic: 'BHBLDEHHXXX', name: 'Franz Mustermänn', iban: 'DE71110220330123456789', amount: 'EUR12.3', purpose: 'GDDS', ref: 'RF18539007547034' }, 1)), e2 = CFm.decode(epcPayload({ version: '002', bic: '', name: 'François D\'Alsace S.A.', iban: 'FR1420041010050500013M02606', amount: 'EUR12.3', text: 'Client:Marie Louise La Lune' }, 2, 'latin1'));
  check('Y4', 'EPC: the EPC069-12 v3.0 §2.3 examples (V1 UTF-8, V2 ISO 8859-1 with a cedilla byte) decode to their own values - names, IBANs, EUR12.3 -> total 12.3, the reference and the text', e1.ok && e1.id === 'epc' && e1.facts.sellerName === 'Franz Mustermänn' && e1.facts.iban === 'DE71110220330123456789' && e1.facts.total === '12.3' && e1.facts.currency === 'EUR' && e1.facts.reference === 'RF18539007547034' && e1.facts.bic === 'BHBLDEHHXXX' && e2.ok && e2.facts.sellerName === 'François D\'Alsace S.A.' && e2.facts.iban === 'FR1420041010050500013M02606' && e2.facts.message === 'Client:Marie Louise La Lune', { e1: e1.facts, e2: e2.facts });
  // O: the publishers' documents hold the example values the claims use
  var g = files['zatca_detailed_technical_guideline.pdf'];
  if (g) { var gt = (await textOf(g)).join(' ').replace(/[\s-]+/g, ''); check('O2', 'ORACLE: the ZATCA guideline (sha256 pinned) prints the example string the claims decode, and the decoded values (Bobs Basement Records ...)', gt.indexOf(ZATCA_EXAMPLE) >= 0 && /BobsBasementRecords/.test(gt) && gt.indexOf('100025906700003') >= 0 && gt.indexOf('2100100.99') >= 0 && gt.indexOf('315015.15') >= 0, { found: gt.indexOf(ZATCA_EXAMPLE) }); } else inconclusive('O2', 'the ZATCA guideline was not fetched');
  var st = files['zatca_security_features_standard_v1_2.pdf'];
  if (st) { var tt = (await textOf(st)).join(' ').replace(/\s+/g, ' '); check('O3', 'ORACLE: the ZATCA Security Features standard (sha256 pinned) says tags 1-5 are seller name, VAT registration number, time stamp, invoice total (with VAT), VAT total, and Tag / Length are one byte each', /Seller.s name\s*1/.test(tt) && /VAT registration number of the seller\s*2/.test(tt) && /Invoice total \(with VAT\)\s*4/.test(tt) && /VAT total[^.]*\s*5/.test(tt) && /Length: the length of the byte array/.test(tt) && /stored in one byte/.test(tt), { sample: tt.slice(tt.indexOf('Seller'), tt.indexOf('Seller') + 120) }); } else inconclusive('O3', 'the ZATCA standard was not fetched');
  var sx = files['six_qr_bill_ig_v2_4_en.pdf'], ep = files['epc069_12_v3_0.pdf'];
  if (sx) { var sp = await textOf(sx), st3 = sp.join('\n'); check('O4', 'ORACLE: the SIX guidelines (sha256 pinned) print Table 17 (example 1) with the values the claim Y3 uses, and name the line order (QR type SPC, Version 0200, Coding type 1, Trailer EPD)', ['CH6431961000004421557', 'Max Muster & Söhne (sample company)', '000008207791225857421286694', 'Simon Muster', 'Payment of travel', 'EPD', '0200'].every(function (x) { return st3.replace(/\s+/g, ' ').indexOf(x) >= 0; }), {}); } else inconclusive('O4', 'the SIX guidelines were not fetched');
  if (ep) { var et = (await textOf(ep)).join('\n').replace(/\s+/g, ' '); check('O5', 'ORACLE: the EPC guideline (sha256 pinned) prints the V1 / V2 example values the claim Y4 uses (Franz Mustermänn, DE71110220330123456789, EUR12.3, RF18539007547034; François D\'Alsace S.A., FR1420041010050500013M02606)', ['Franz Mustermänn', 'DE71110220330123456789', 'EUR12.3', 'RF18539007547034', 'BHBLDEHHXXX', 'François D\'Alsace S.A.', 'FR1420041010050500013M02606', 'Client:Marie Louise La Lune'].every(function (x) { return et.indexOf(x) >= 0; }), {}); } else inconclusive('O5', 'the EPC guideline was not fetched');
  // A: the code against the printed page
  var pr = CFm.printedOf([{ s: 'Subtotal', x0: 60, base: 400, h: 11 }, { s: '189.50', x0: 500, base: 400, h: 11 }, { s: 'VAT', x0: 60, base: 418, h: 11 }, { s: '0.00', x0: 500, base: 418, h: 11 }, { s: 'Total', x0: 60, base: 436, h: 11 }, { s: '199.50', x0: 500, base: 436, h: 11 }]);
  var code = CFm.decode(tlvB64(['Seller Ltd', '300000000000003', '2026-11-30T10:00:00Z', '189.50', '0.00']));
  var a1 = CFm.against(code, pr, true), a2 = CFm.against(CFm.decode(tlvB64(['Seller Ltd', '300000000000003', '2026-11-30T10:00:00Z', '199.50', '0.00'])), pr, true);
  check('A1', 'against(): the code says 189.50, the page prints 199.50 beside "Total" (189.50 is the SUBtotal, it is not taken for it) -> exactly "The QR code says the total is 189.50; the page prints 199.50."', pr.total === '199.50' && a1.disagree.length === 1 && a1.disagree[0] === 'The QR code says the total is 189.50; the page prints 199.50.', { printed: pr, a1: a1 });
  check('A2', 'against(): the same code with 199.50 -> agrees in words, nothing disagrees', a2.disagree.length === 0 && a2.agree.some(function (x) { return /same total \(199\.50\)/.test(x); }), a2);
  var pr3 = CFm.printedOf([{ s: 'Schematic only', x0: 60, base: 100, h: 11 }]), a3 = CFm.against(CFm.decode(tlvB64(['S', '3000', '2026-11-30T10:00:00Z', '420.00', '0.00'])), pr3, true), a3b = CFm.against(CFm.decode(tlvB64(['S', '3000', '2026-11-30T10:00:00Z', '420.00', '0.00'])), pr3, false);
  check('A3', 'against(): a page that prints NO total of its own cannot contradict - said as a note, not a disagreement; a page with no text (a scan) says so', a3.disagree.length === 0 && a3.notes.some(function (x) { return /no figure on the page equals it/.test(x); }) && a3b.notes.some(function (x) { return /no text to compare/.test(x); }), { a3: a3, a3b: a3b });
  // R1: erpCheck
  var inv = { grand: '153.50', due: '153.50', currency: 'USD', seller: { taxIds: [{ id: 'DE 111.222.333', scheme: 'VA' }] } };
  var okc = CFm.erpCheck(CFm.decode(tlvB64(['S', 'DE111222333', 't', '153.50', '0'])), inv), bad1 = CFm.erpCheck(CFm.decode(tlvB64(['S', 'DE111222333', 't', '189.50', '0'])), inv), bad2 = CFm.erpCheck(CFm.decode(tlvB64(['S', 'DE999888777', 't', '153.50', '0'])), inv), cur = CFm.erpCheck(CFm.decode(epcPayload({ version: '001', bic: 'X', name: 'N', iban: 'DE71110220330123456789', amount: 'EUR153.50' }, 1)), inv);
  check('R1', 'erpCheck(): total + seller tax number agree (spaces and dots ignored) -> checked, nothing contradicts; a different total, a different tax number, a different currency each contradict, naming both values', okc.contradicts.length === 0 && okc.checked.join() === 'total,sellerTaxId' && bad1.contradicts.length === 1 && bad1.contradicts[0].words === 'The QR code says the total is 189.50; the invoice data says 153.50.' && bad2.contradicts.length === 1 && bad2.contradicts[0].fact === 'sellerTaxId' && cur.contradicts.some(function (x) { return x.fact === 'currency' && /EUR.*USD/.test(x.words); }), { okc: okc, bad1: bad1, bad2: bad2, cur: cur });
  // J1: the vendored decoder
  var jd = fs.readFileSync(path.join(PDFD, 'lib/jsqr/jsQR.js')), jl = fs.readFileSync(path.join(PDFD, 'lib/jsqr/LICENSE')), so = fs.readFileSync(path.join(PDFD, 'lib/jsqr/SOURCE.txt'), 'utf8');
  check('J1', 'the fallback decoder is jsQR 1.4.0 UNMODIFIED: sha256 of dist/jsQR.js and LICENSE are the ones recorded in SOURCE.txt (verified against the npm registry integrity on 2026-11-30), the licence is Apache-2.0', sha(jd) === 'bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859' && sha(jl) === 'c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08' && so.indexOf(sha(jd)) >= 0 && so.indexOf(sha(jl)) >= 0 && /Apache License/.test(jl.toString()) && /Version 2\.0/.test(jl.toString()), { jsqr: sha(jd), lic: sha(jl) });
}

// ═══ the browser: a local server (with the mutant's rewrite), the PDF page, the ERP ═══
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.db': 'application/octet-stream', '.sql': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
var MUT = [
  { name: 'X1-row-removed', kills: 'Z1', file: 'pdf/code_formats.js', edits: [['  // ── decode: the row that recognises it', '  FORMATS = FORMATS.filter(function (r) { return r.id !== \'zatca\'; });\n  // ── decode: the row that recognises it']] },
  { name: 'X2-mismatch-not-said', kills: 'D1', file: 'pdf/code_formats.js', edits: [['out.disagree.push(\'The QR code says the \' + LABEL[k] + \' is \' + v + \'; the page prints \'', '[].push(\'The QR code says the \' + LABEL[k] + \' is \' + v + \'; the page prints \'']] },
  { name: 'X3-erp-accepts-contradicted-total', kills: 'E2', file: 'erp/overlay/door_drop.js', edits: [['var cd = codeCheckData(name, CUR.codes, inv); if (cd.words) return refuse(cd.words, \'code-\' + cd.fact);', 'var cd = codeCheckData(name, CUR.codes, inv);']] },
  { name: 'X4-page-claims-valid', kills: 'V1', file: 'pdf/code_formats.js', edits: [['parts: [[\'UUID\', \'uuid\'], [\'portal\', \'portal\']],', 'parts: [[\'valid UUID\', \'uuid\'], [\'portal\', \'portal\']],']] },
  { name: 'X5-decoder-fetched-for-every-page', kills: 'LZ', file: 'pdf/code_scan.js', edits: [['return { might: images > 0 || paths >= PATHS, images: images, paths: paths };', 'return { might: true, images: images, paths: paths };']] },
  { name: 'X6-tax-number-match-off', kills: 'E5', file: 'erp/overlay/door_drop.js', edits: [['        if (tx.length === 1) {', '        if (false) {']] },
  { name: 'X7-barcodedetector-never-used', kills: 'B1', file: 'pdf/code_scan.js', edits: [['try { if (typeof BarcodeDetector === \'undefined\') return null;', 'try { return null; if (typeof BarcodeDetector === \'undefined\') return null;']] },
  { name: 'X8-marked-total-not-compared', kills: 'E6', file: 'erp/overlay/door_drop.js', edits: [['      if (printed != null && !same) return { words: \'Not filed: The QR code says the total is \'', '      if (false) return { words: \'Not filed: The QR code says the total is \'']] }
];
var ACTIVE = MUT.filter(function (m) { return m.name === MUTANT; })[0] || null, NET = { external: [], requests: 0, mutantApplied: null };
function serve() {
  if (BASE) return Promise.resolve({ srv: { close: function () { /* a live site */ } }, base: BASE });
  return new Promise(function (res) {
    var srv = http.createServer(function (req, rsp) {
      var rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
      if (req.method !== 'GET' || f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rsp.writeHead(404); rsp.end(); return; }
      var body = fs.readFileSync(f);
      if (ACTIVE && rel === ACTIVE.file) {
        var txt = body.toString('utf8'), ok = true;
        ACTIVE.edits.forEach(function (e) { if (txt.split(e[0]).length - 1 !== 1) ok = false; });
        NET.mutantApplied = ok ? 1 : 0; if (ok) { ACTIVE.edits.forEach(function (e) { txt = txt.replace(e[0], function () { return e[1]; }); }); body = Buffer.from(txt); }
      }
      NET.requests++; rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' }); rsp.end(body);
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }); });
  });
}
function launch() { var env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; return puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: env }); }
async function waitLog(page, re, from, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 120000)) { var l = page.__log.slice(from || 0).filter(function (x) { return re.test(x); }); if (l.length) return l[l.length - 1]; await sleep(100); } throw new Error('no page line ' + re + ' within ' + (ms || 120000) + ' ms'); }
var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
function keep(name, bytes) { fs.mkdirSync(TMP, { recursive: true }); var p = path.join(TMP, name); fs.writeFileSync(p, Buffer.from(bytes)); return p; }

// the PDF page: a fresh tab; load(name, bytes) -> { cards, log, jsqr (requests so far), read }
async function pdfPage(browser, base, o) {
  o = o || {}; var ctx = await browser.createBrowserContext(), pg = await ctx.newPage(); pg.__log = []; pg.__req = [];
  pg.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) pg.__log.push(t); }); pg.on('pageerror', function (e) { pg.__log.push('§PAGEERROR ' + e.message); });
  pg.on('request', function (r) { pg.__req.push(r.url().replace(base, '')); });
  if (o.stub) await pg.evaluateOnNewDocument(function (payload) { window.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code']; } async detect() { return [{ rawValue: payload }]; } }; }, o.stub);
  await pg.goto(base + 'pdf/index.html', { waitUntil: 'load', timeout: 120000 }); await sleep(300);
  pg.jsqr = function () { return pg.__req.filter(function (u) { return /lib\/jsqr\/jsQR\.js/.test(u); }).length; };
  pg.load = async function (name, bytes, ms) {
    var from = pg.__log.length, p = keep(name, bytes), inp = await pg.$('#file'); await inp.uploadFile(p);
    var line = await waitLog(pg, new RegExp('^§PDFCODES-(READ|ERROR) (file="' + esc(name) + '"|)'), from, ms || 120000); await sleep(250);
    var cards = await pg.evaluate(function () { return Array.from(document.querySelectorAll('#codes .code')).map(function (d) { return { page: Number(d.dataset.page), format: d.dataset.format, disagree: Number(d.dataset.disagree), lines: Array.from(d.children).map(function (c) { return { cls: c.className, text: c.innerText }; }), links: Array.from(d.querySelectorAll('a')).map(function (a) { return { href: a.href, text: a.textContent, rel: a.rel, target: a.target }; }) }; }); });
    var shows = pg.__log.slice(from).filter(function (l) { return /^§PDFCODES-SHOW /.test(l); }).map(function (l) { var m = /facts=(\{.*?\}) words=/.exec(l); return { line: l, page: Number((/ page=(\d+)/.exec(l) || [])[1]), format: (/ format=(\w+)/.exec(l) || [])[1], via: (/ via=(\w+)/.exec(l) || [])[1], facts: m ? JSON.parse(m[1]) : null }; });
    var sum = pg.__log.slice(from).filter(function (l) { return /^§PDFCODES /.test(l); })[0] || '';
    return { cards: cards, shows: shows, sum: sum, line: line, say: await pg.evaluate(function () { return document.getElementById('codes-say').textContent; }), log: pg.__log.slice(from) };
  };
  pg.ctx = ctx; return pg;
}
var cardText = function (c) { return c.lines.map(function (l) { return l.text; }).join(' | '); };

async function pageClaims(browser, base, files) {
  var E = enc(), made = {};
  // P1: EPC public
  var ep = files['epc069_12_v3_0.pdf'];
  if (ep && (want('P1') || want('P3'))) {
    var pg = await pdfPage(browser, base), r = await pg.load('epc069_12_v3_0.pdf', ep), f = function (n) { return r.shows.filter(function (s) { return s.page === n; })[0] || {}; };
    say('§INVCODES-PAGE file=epc069_12_v3_0.pdf source=PUBLIC ' + r.sum.replace(/^§PDFCODES /, '') + ' shows=' + r.shows.map(function (s) { return 'p' + s.page + ':' + s.format + ':' + s.via; }).join(','));
    var v1 = f(4).facts || {}, v2 = f(5).facts || {};
    check('P1', 'EPC PUBLIC pages: the guideline\'s own two codes are FOUND on pages 4 and 5 and decoded on the device - V1 (Franz Mustermänn, DE71110220330123456789, 12.3 EUR, RF18539007547034) and V2 (ISO 8859-1: François D\'Alsace S.A., FR1420041010050500013M02606), each AGREEING with the printed example (no disagreement said)', f(4).format === 'epc' && f(5).format === 'epc' && v1.sellerName === 'Franz Mustermänn' && v1.iban === 'DE71110220330123456789' && v1.total === '12.3' && v1.reference === 'RF18539007547034' && v2.sellerName === 'François D\'Alsace S.A.' && v2.iban === 'FR1420041010050500013M02606' && v2.message === 'Client:Marie Louise La Lune' && r.cards.filter(function (c) { return c.format === 'epc'; }).every(function (c) { return c.disagree === 0; }), { shows: r.shows.map(function (s) { return [s.page, s.format, s.facts]; }), cards: r.cards.map(cardText) });
    var u = r.cards.filter(function (c) { return c.format === 'url'; })[0];
    check('P3', 'a plain URL code (page 1 of the EPC guideline) is shown as a WEB ADDRESS (§49.1): the full address and its host in words, its ONE link is that same address (rel noopener noreferrer), no portal link', !!u && u.page === 1 && /Web address · address https:\/\/qrco\.de\/bbXEnh · goes to qrco\.de/.test(cardText(u)) && u.links.length === 1 && u.links[0].href === 'https://qrco.de/bbXEnh' && /noopener/.test(u.links[0].rel) && /noreferrer/.test(u.links[0].rel), { u: u && [cardText(u), u.links], cards: r.cards.map(function (c) { return c.page + ':' + c.format; }) });
    await pg.ctx.close();
  } else if (want('P1') || want('P3')) { inconclusive('P1', 'the EPC guideline was not fetched'); inconclusive('P3', 'the EPC guideline was not fetched'); }
  // P2: SIX public
  var sx = files['six_qr_bill_ig_v2_4_en.pdf'];
  if (sx && want('P2')) {
    var pg2 = await pdfPage(browser, base), r2 = await pg2.load('six_qr_bill_ig_v2_4_en.pdf', sx, 300000), want8 = [15, 29, 42, 48, 50, 52, 53, 55, 56, 58], got = r2.shows.map(function (s) { return s.page; });
    say('§INVCODES-PAGE file=six_qr_bill_ig_v2_4_en.pdf source=PUBLIC ' + r2.sum.replace(/^§PDFCODES /, ''));
    var s52 = (r2.shows.filter(function (s) { return s.page === 52; })[0] || {}).facts || {}, c52 = r2.cards.filter(function (c) { return c.page === 52; })[0];
    check('P2a', 'SIX PUBLIC pages: all 10 QR-bill codes of the guidelines (pages 15, 29, 42, 48, 50, 52, 53, 55, 56, 58 - 42 and 50 were missed before the retry render of SHEET_FRONT_DOOR §49.3; both read independently with poppler + jsQR, 2026-12-01) are FOUND and decoded as Swiss QR-bills on the device; none is unreadable', J(got) === J(want8) && r2.shows.every(function (s) { return s.format === 'swissqr' && s.facts && s.facts.iban; }), { got: got, formats: r2.shows.map(function (s) { return s.page + ':' + s.format; }) });
    check('P2b', 'SIX page 52 (the guidelines\' CHF 1 949.75 example): creditor Max Muster & Söhne, IBAN CH44 3199 9123 0008 8901 2, CHF 1949.75, QRR reference 210000000003139471430009017, payer Simon Muster - the facts equal what the page itself prints, and the page card says so (same total, same IBAN)', s52.sellerName === 'Max Muster & Söhne' && s52.iban === 'CH4431999123000889012' && s52.total === '1949.75' && s52.currency === 'CHF' && s52.reference === '210000000003139471430009017' && s52.buyerName === 'Simon Muster' && !!c52 && c52.disagree === 0 && /same total \(1949\.75\)/.test(cardText(c52)) && /same IBAN/.test(cardText(c52)), { s52: s52, card: c52 && cardText(c52) });
    check('P2c', 'on every SIX page that prints no total of its own the card never says "disagree" (a figure drawn in a schematic cannot contradict a code) - and the codes are all a Swiss QR-bill\'s own limits said (no invoice number, date, lines)', r2.cards.every(function (c) { return c.disagree === 0 && /no invoice number, date or line items/.test(cardText(c)); }), { bad: r2.cards.filter(function (c) { return c.disagree; }).map(cardText) });
    await pg2.ctx.close();
  } else if (want('P2')) ['P2a', 'P2b', 'P2c'].forEach(function (k) { inconclusive(k, 'the SIX guidelines were not fetched'); });
  // the MADE pages
  if (!E) { ['Z1', 'Z2', 'M1', 'D1', 'V1', 'LZ', 'B1'].forEach(function (k) { if (want(k)) inconclusive(k, 'the QR encoder (a test dependency) was not fetched'); }); return; }
  var rowsZ = [['Seller', ZATCA_FACTS.sellerName], ['VAT no.', ZATCA_FACTS.sellerTaxId], ['Subtotal', '1785085.84'], ['VAT', ZATCA_FACTS.vatTotal], ['Total', ZATCA_FACTS.total, 1]];
  made.zv = await FX.made({ enc: E, title: 'TAX INVOICE (MADE)', rows: rowsZ, qr: ZATCA_EXAMPLE, as: 'vector' }); made.zi = await FX.made({ enc: E, title: 'TAX INVOICE (MADE)', rows: rowsZ, qr: ZATCA_EXAMPLE, as: 'image' });
  var myUrl = MYI.longId ? 'https://' + MYI.host + '/' + MYI.uuid + '/share/' + MYI.longId : null;
  made.my = myUrl ? await FX.made({ enc: E, title: 'E-INVOICE (MADE)', rows: [['Supplier', 'Made Sdn Bhd'], ['Invoice no.', 'MYI-0001'], ['Total', '100.00', 1]], qr: myUrl, as: 'image' }) : null;
  var zDiff = tlvB64([ZATCA_FACTS.sellerName, ZATCA_FACTS.sellerTaxId, ZATCA_FACTS.time, '189.50', '0.00']);
  made.dis = await FX.made({ enc: E, title: 'TAX INVOICE (MADE: the page prints 199.50, its code says 189.50)', rows: [['Seller', ZATCA_FACTS.sellerName], ['VAT no.', ZATCA_FACTS.sellerTaxId], ['Subtotal', '199.50'], ['VAT', '0.00'], ['Total', '199.50', 1]], qr: zDiff, as: 'vector' });
  say('§INVCODES-MADE-FILES zatca_made_vector.pdf sha256=' + sha(Buffer.from(made.zv)).slice(0, 16) + ' zatca_made_picture.pdf sha256=' + sha(Buffer.from(made.zi)).slice(0, 16) + ' myinvois_made.pdf=' + (made.my ? 'made' : 'not made (no long id)') + ' disagree_made.pdf=made');
  var pgm = await pdfPage(browser, base);
  if (want('Z1') || want('V1')) {
    var z1 = await pgm.load('zatca_made_vector.pdf', made.zv), zc = z1.cards[0], zf = (z1.shows[0] || {}).facts || {};
    check('Z1', 'ZATCA MADE page, QR drawn as VECTOR squares (5 000+ paths): FOUND (1 code, page 1), decoded on the device as ZATCA, the facts equal the guideline\'s example (Bobs Basement Records, 100025906700003, 2022-04-25T15:30:00Z, 2100100.99, 315015.15), and the page says the printed total and VAT number are the same', z1.cards.length === 1 && zc.format === 'zatca' && Object.keys(ZATCA_FACTS).every(function (k) { return zf[k] === ZATCA_FACTS[k]; }) && zc.disagree === 0 && /same total \(2100100\.99\)/.test(cardText(zc)) && /same VAT number/.test(cardText(zc)), { cards: z1.cards.map(cardText), facts: zf, say: z1.say });
  }
  if (want('Z2')) {
    var z2 = await pgm.load('zatca_made_picture.pdf', made.zi), zc2 = z2.cards[0], zf2 = (z2.shows[0] || {}).facts || {};
    check('Z2', 'ZATCA MADE page, QR as a PICTURE (an embedded PNG): FOUND and decoded the same; the page prints no VAT number this time, so it is a NOTE ("the page does not print it"), never a disagreement', z2.cards.length === 1 && zc2.format === 'zatca' && Object.keys(ZATCA_FACTS).every(function (k) { return zf2[k] === ZATCA_FACTS[k]; }) && zc2.disagree === 0, { cards: z2.cards.map(cardText), facts: zf2 });
  }
  if (want('M1') || want('V1')) {
    if (made.my) {
      var m1 = await pgm.load('myinvois_made.pdf', made.my), mc = m1.cards[0], ml = mc && mc.links[0];
      check('M1', 'MyInvois MADE page (the SDK\'s example uuid / long id as the validation link in a PICTURE QR): FOUND; the card says "MyInvois e-invoice (Malaysia) · UUID F9D425P6DS7D8IU" with ONE link "Verify on the MyInvois portal" to the preprod portal, opened in a new tab with rel noopener; nothing is fetched from it', m1.cards.length === 1 && mc.format === 'myinvois' && /UUID F9D425P6DS7D8IU/.test(cardText(mc)) && !!ml && ml.text === 'Verify on the MyInvois portal' && ml.href === myUrl && ml.target === '_blank' && /noopener/.test(ml.rel) && !pgm.__req.some(function (u) { return /myinvois\.hasil/.test(u); }), { cards: m1.cards.map(cardText), links: mc && mc.links });
      var wline = mc ? mc.lines[0].text : '', lim = mc ? mc.lines.filter(function (l) { return l.cls === 'lim'; }).map(function (l) { return l.text; }).join(' ') : '';
      check('V1', 'the page NEVER claims a code is valid: the MyInvois card\'s own line and its link carry no "valid" / "validated" / "verified"; the limits line says validity or cancellation is the portal\'s and that this page does not say "valid"', !!mc && !/\bvalid(ated)?\b|\bverified\b/i.test(wline + ' ' + (ml ? ml.text : '')) && /can be told only by the portal/.test(lim) && /does not say "valid"/.test(lim), { line: wline, lim: lim });
    } else { inconclusive('M1', 'the SDK page\'s example long id could not be read'); inconclusive('V1', 'no MyInvois page was made'); }
  }
  if (want('D1')) {
    var d1 = await pgm.load('disagree_made.pdf', made.dis), dc = d1.cards[0];
    check('D1', 'a page whose PRINT differs from its code (prints 199.50, the QR says 189.50): the card says exactly "The QR code says the total is 189.50; the page prints 199.50." (in the page\'s own bad class), and the card is marked disagree=1', d1.cards.length === 1 && dc.disagree === 1 && dc.lines.some(function (l) { return l.cls === 'bad' && l.text === 'The QR code says the total is 189.50; the page prints 199.50.'; }), { cards: d1.cards.map(cardText) });
  }
  await pgm.ctx.close();
  // LZ: lazy
  if (want('LZ')) {
    var pl = await pdfPage(browser, base), j0 = pl.jsqr();
    var sample = fs.readFileSync(path.join(PDFD, 'corpus/sample_invoice.pdf')), l1 = await pl.load('sample_invoice.pdf', sample), j1 = pl.jsqr(), m1x = /mightCarry=(\d+) drawn=(\d+) found=(\d+) decoder=(\w+) fallbackLoads=(\d+)/.exec(l1.sum) || [];
    var l2 = await pl.load('zatca_made_vector.pdf', made.zv), j2 = pl.jsqr();
    say('§INVCODES-LAZY before=' + j0 + ' afterTextOnlyPage=' + j1 + ' afterCodePage=' + j2 + ' textOnly: ' + l1.sum.replace(/^§PDFCODES /, ''));
    check('LZ', 'LAZY: on opening the page no decoder is fetched (0 requests); a text-only invoice (it cannot hold a code: no picture, few drawn paths) is NOT drawn for this (drawn=0) and still no decoder is fetched; the decoder is fetched ONCE, only when a page that might hold a code is opened', j0 === 0 && j1 === 0 && m1x[1] === '0' && m1x[2] === '0' && l1.say === 'No page here could hold a QR code, so none was looked for.' && j2 === 1 && l2.cards.length === 1, { j0: j0, j1: j1, j2: j2, sum: l1.sum, say: l1.say });
    await pl.ctx.close();
  }
  // B1: the browser's own reader when it is there (a STUB detector: headless Chromium here has none; the dispatch is what is judged)
  if (want('B1')) {
    var pb = await pdfPage(browser, base, { stub: ZATCA_EXAMPLE }), b1 = await pb.load('zatca_made_vector.pdf', made.zv), bs = b1.shows[0] || {};
    say('§INVCODES-STUB BarcodeDetector is a STUB injected by the witness (headless Chromium has none): only the choice of reader is judged, not a real detector');
    check('B1', 'the browser\'s own BarcodeDetector is used when present (a STUB returning the payload): the code is read via BarcodeDetector, the vendored jsQR is NOT fetched (0 requests), the card is the same ZATCA card', b1.cards.length === 1 && bs.via === 'BarcodeDetector' && pb.jsqr() === 0 && bs.facts && bs.facts.total === ZATCA_FACTS.total, { via: bs.via, jsqr: pb.jsqr(), sum: b1.sum });
    await pb.ctx.close();
  }
  return made;
}

// ═══ the ERP ═══
var TABLES = ['c_invoice', 'c_invoiceline', 'c_bpartner', 'm_product', 'ad_attachment', 'fact_acct'];
async function openErp(browser, base, org) {
  var ctx = await browser.createBrowserContext(), page = await ctx.newPage(); await page.setViewport({ width: 1440, height: 810 }); page.__log = [];
  page.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) page.__log.push(t); }); await page.setRequestInterception(true);
  page.on('request', function (rq) { var u = rq.url(); if (u.indexOf(base) !== 0 && !/^(data|blob):/.test(u)) { NET.external.push(u.slice(0, 100)); return rq.abort(); } rq.continue(); });
  await page.goto(base + 'erp/idempiere.html', { waitUntil: 'load', timeout: 120000 });
  await waitLog(page, /^§IDEMPIERE boot db=/, 0, 180000); await waitLog(page, /^§DOOR-DROP overlay ready/, 0, 60000);
  var pick = function (list, nm) { return page.evaluate(function (l, n) { var e = Array.prototype.filter.call(document.querySelectorAll(l + ' .idmp-login-user'), function (x) { var m = x.querySelector('.nm'); return m && m.textContent.trim() === n; })[0]; if (e) e.click(); return !!e; }, list, nm); };
  await page.waitForFunction(function () { return document.getElementById('idmp-login').style.display === 'flex'; }, { timeout: 60000 });
  if (await pick('#idmp-login-clients', 'GardenWorld')) await sleep(300);
  await page.waitForFunction(function () { return document.querySelectorAll('#idmp-login-users .idmp-login-user').length > 0; }, { timeout: 30000 });
  if (!(await pick('#idmp-login-users', 'GardenAdmin'))) throw new Error('GardenAdmin is not on the login card');
  await page.waitForFunction(function () { var e = document.getElementById('idmp-login-step2'); return e && e.style.display !== 'none'; }, { timeout: 30000 });
  await page.evaluate(function (o) { var s = document.getElementById('idmp-login-org'); s.value = String(o); s.dispatchEvent(new Event('change')); }, org == null ? 11 : org);
  await page.click('#idmp-login-ok');
  await page.waitForFunction(function () { var t = document.getElementById('idmp-tree'); return t && t.children.length > 0; }, { timeout: 60000 });
  await page.evaluate(function () { return new Promise(function (r) { window.__crud.withSidecar(function () { r(1); }); }); }); await sleep(1200);
  return { ctx: ctx, page: page, q: function (sql, params) { return page.evaluate(function (s, p) { return window.__crud.withTipQuery(function (q) { return q(s, p || []); }); }, sql, params || []); }, close: function () { return ctx.close().catch(function () { /* closed */ }); } };
}
async function setBooks(E, spec) {   // through the ERP's own save path (the model layer's PO.saveEx + one signed op group): { org:{name, taxid}, bp:{id, taxid} }
  var r = await E.page.evaluate(function (sp) {
    return new Promise(function (res) {
      var C = window.__crud, ML = window.ModelLayer, box = { ops: null, err: null };
      try { C.withModelTrx(function (query, env) { var trx = new ML.Trx(query, env); if (sp.org) { var o = ML.po(trx, 'ad_org', 11).set('name', sp.org.name); o.saveEx(); if (sp.org.taxid != null) ML.po(trx, 'ad_orginfo', 11).set('taxid', sp.org.taxid).saveEx(); } if (sp.bp) ML.po(trx, 'c_bpartner', sp.bp.id).set('taxid', sp.bp.taxid).saveEx(); box.ops = trx.groupOps(); }); } catch (e) { box.err = String(e && e.message || e); }
      if (!box.ops) { res({ ok: false, err: box.err }); return; }
      C.applyOpGroup(box.ops, function (cr) { res({ ok: !!(cr && cr.committed), ops: box.ops.length, err: box.err }); });
    });
  }, spec);
  return r;
}
function dropFile(page, name, bytes) {
  return page.evaluate(function (nm, b64) { var u = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }), dt = new DataTransfer(); dt.items.add(new File([u], nm, { type: 'application/pdf' })); var el = document.querySelector('#idmp-content') || document.body, r = {};
    ['dragenter', 'dragover', 'drop'].forEach(function (n) { r[n] = !el.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); }); return r; }, name, Buffer.from(bytes).toString('base64'));
}
async function dropAndAnswer(page, name, bytes) {
  var o = { asked: [] }, from = page.__log.length; o.taken = await dropFile(page, name, bytes);
  var t0 = Date.now(), seenAsk = {}, line = null, rx = new RegExp('^§DOOR-DROP file="' + esc(name) + '" bytes=\\d+ state=');
  while (Date.now() - t0 < 180000) {
    line = page.__log.slice(from).filter(function (l) { return rx.test(l); })[0]; if (line) break;
    var ask = await page.evaluate(function () { var d = document.getElementById('door-drop-ask'); return d ? { text: (d.querySelector('[data-ask="text"]') || {}).textContent, buttons: Array.prototype.map.call(d.querySelectorAll('button'), function (b) { return b.getAttribute('data-ask'); }) } : null; });
    if (ask && !seenAsk[ask.text]) { seenAsk[ask.text] = 1; var k = ask.buttons.indexOf('use') >= 0 ? 'use' : 'ok'; o.asked.push({ text: ask.text, buttons: ask.buttons, answered: k }); await page.evaluate(function (kk) { var bt = document.querySelector('#door-drop-ask [data-ask="' + kk + '"]'); if (bt) bt.click(); }, k); }
    await sleep(120);
  }
  await sleep(600);
  o.note = await page.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#door-drop-note [data-door-drop-file]'), function (r) { return { state: r.getAttribute('data-state'), text: r.textContent }; }); });
  o.lines = page.__log.slice(from); o.line = line || null; o.state = (/ state=(\w+)/.exec(line || '') || [])[1] || 'no-answer'; o.text = o.note[0] ? o.note[0].text.replace(/^[^:]*?: /, '') : '';
  return o;
}
async function counts(E) { var o = {}; for (var i = 0; i < TABLES.length; i++) o[TABLES[i]] = Number((await E.q('SELECT count(*) AS n FROM ' + TABLES[i], []))[0].n); return o; }
// ONE drop end to end on a fresh ERP: o = { ours:[name,taxid], org, taxBp:true (the books' vendor holds the tax number DE111222333) }
async function dropOne(browser, base, name, bytes, o) {
  o = o || {}; var E = await openErp(browser, base, o.org), out = { name: name, asked: [], state: null };
  try {
    if (o.ours) { var s = await setBooks(E, { org: { name: o.ours[0], taxid: o.ours[1] == null ? null : o.ours[1] } }); out.setup = s; if (!s.ok) { out.state = 'setup-failed'; return out; } }
    if (o.taxBp) {
      var bp = (await E.q("SELECT c_bpartner_id AS id, value, name FROM c_bpartner WHERE isvendor='Y' AND isactive='Y' ORDER BY c_bpartner_id LIMIT 1", []))[0]; out.bp = bp;
      var t = await setBooks(E, { bp: { id: bp.id, taxid: o.taxBp } }); out.tax = t; if (!t.ok) { out.state = 'setup-failed'; return out; }
    }
    var before = (await E.q('SELECT c_invoice_id AS id FROM c_invoice', [])).map(function (r) { return String(r.id); }), pBefore = (await E.q('SELECT c_bpartner_id AS id FROM c_bpartner', [])).map(function (r) { return String(r.id); }); out.countsBefore = await counts(E);
    var d = await dropAndAnswer(E.page, name, bytes); out.asked = d.asked; out.state = d.state; out.text = d.text; out.lines = d.lines;
    out.countsAfter = await counts(E);
    var inv = (await E.q('SELECT i.c_invoice_id AS id, i.documentno, i.docstatus, i.posted, i.grandtotal, i.c_bpartner_id, bp.name AS bpname FROM c_invoice i LEFT JOIN c_bpartner bp ON bp.c_bpartner_id = i.c_bpartner_id', [])).filter(function (r) { return before.indexOf(String(r.id)) < 0; });
    out.draft = inv[0] || null; out.newPartners = (await E.q('SELECT c_bpartner_id AS id, name FROM c_bpartner', [])).filter(function (r) { return pBefore.indexOf(String(r.id)) < 0; });
    out.att = out.draft ? (await E.q('SELECT textmsg, title FROM ad_attachment WHERE ad_table_id = 318 AND record_id = ?', [out.draft.id]))[0] || null : null;   // 318 = C_Invoice
    out.cols = (await E.q("SELECT name FROM pragma_table_info('c_invoice')", [])).map(function (r) { return r.name; }).join(',');
  } finally { await E.close(); }
  return out;
}
var same = function (a, b) { return J(a) === J(b); };
async function erpClaims(browser, base, files) {
  var E = enc(); if (!E) { ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7'].forEach(function (k) { if (want(k)) inconclusive(k, 'the QR encoder (a test dependency) was not fetched'); }); return; }
  var inv0 = Object.assign({}, CF.CONTROL, { currency: 'USD', sellerVat: 'DE111222333', buyerVat: 'DE444555666', buyerCountry: 'FR', sellerCountry: 'BE',
    // §42 (merged before this): a supplier invoice keeps its printed tax, so the control's lines carry their VAT category and rate (BT-151 / BT-152) and the breakdown (BG-23) - at 0 %, the demo books' own default tax, so the control drafts as before
    lines: CF.CONTROL.lines.map(function (l) { return Object.assign({}, l, { vat: { cat: 'Z', rate: '0.00' } }); }), taxes: [{ cat: 'Z', rate: '0.00', basis: CF.CONTROL.lineTotal, amount: '0.00' }] });   // as W-XML-DROP's control: our org = the buyer by name -> a purchase draft, the seller (new, BE) made after the dialog
  var base0 = await CF.controlFile(inv0);
  var qr = function (bytes, payload, x) { return FX.addQr(bytes, payload, { enc: E, as: 'vector', x: x == null ? 440 : x, y: 40, size: 110 }); };
  var zOK = tlvB64(['Control Seller GmbH', 'DE111222333', '2026-11-20T00:00:00Z', '153.50', '0.00']), zBadTotal = tlvB64(['Control Seller GmbH', 'DE111222333', '2026-11-20T00:00:00Z', '189.50', '0.00']), zBadTax = tlvB64(['Control Seller GmbH', 'DE999888777', '2026-11-20T00:00:00Z', '153.50', '0.00']);
  var myUrl = 'https://' + MYI.host + '/' + MYI.uuid + '/share/' + (MYI.longId || 'LIJAF97HJJKH8298KHADH09908570FDKKS2LSIUHB377373');
  var buyer = ['C&W Construction', null];
  // the control file carries data (Factur-X) - assert the fixture itself first (a made file the page must not lose its data to the QR drawing)
  var f1 = await qr(base0, zOK), data1 = IX.find((await require(path.join(PDFD, 'pdf_open.js')).open(pdfjs, f1, {})).attachments);
  if (!data1.found) { inconclusive('E1', 'the made file lost its invoice data when the QR was drawn'); return; }
  var plain = null;
  if (want('E1') || want('E4')) plain = await dropOne(browser, base, 'control_plain.pdf', base0, { ours: buyer });
  if (want('E1')) {
    var e1 = await dropOne(browser, base, 'control_zatca_agrees.pdf', f1, { ours: buyer }), cl = e1.lines.filter(function (l) { return /^§DOOR-DROP-CODE /.test(l); }).join(' | ');
    say('§INVCODES-ERP E1 state=' + e1.state + ' text="' + e1.text + '" lines=' + cl);
    check('E1', 'ERP drop, data + a QR that AGREES (ZATCA TLV: total 153.50, seller tax no. DE111222333 = the data\'s): drafted In Progress, nothing posted, attached; the drop logged what the code was checked on (total, sellerTaxId, contradicts=0) and says so in its words', e1.state === 'drafted' && !!e1.draft && e1.draft.docstatus === 'IP' && e1.draft.posted === 'N' && /checked=total,sellerTaxId contradicts=0/.test(cl) && /It agrees with the invoice on: total, sellerTaxId/.test(e1.text) && /ZATCA e-invoice/.test(e1.text), { state: e1.state, text: e1.text, draft: e1.draft, cl: cl });
  }
  if (want('E2')) {
    var e2 = await dropOne(browser, base, 'control_zatca_total.pdf', await qr(base0, zBadTotal), { ours: buyer });
    say('§INVCODES-ERP E2 state=' + e2.state + ' text="' + e2.text + '"');
    check('E2', 'ERP drop, data + a QR whose TOTAL contradicts the data (QR 189.50, data 153.50): REFUSED in the spec\'s words ("The QR code says the total is 189.50; the invoice data says 153.50."), nothing written (counts equal)', e2.state === 'refused' && /Not filed: The QR code says the total is 189\.50; the invoice data says 153\.50\./.test(e2.text) && same(e2.countsBefore, e2.countsAfter) && !e2.draft, { state: e2.state, text: e2.text, before: e2.countsBefore, after: e2.countsAfter });
  }
  if (want('E3')) {
    var e3 = await dropOne(browser, base, 'control_zatca_tax.pdf', await qr(base0, zBadTax), { ours: buyer });
    check('E3', 'ERP drop, data + a QR whose SELLER TAX NUMBER contradicts the data (QR DE999888777, data DE111222333): refused naming both, nothing written', e3.state === 'refused' && /Not filed: The QR code gives the seller's tax number as DE999888777; the invoice data says DE111222333\./.test(e3.text) && same(e3.countsBefore, e3.countsAfter), { state: e3.state, text: e3.text });
  }
  if (want('E4')) {
    var e4 = await dropOne(browser, base, 'control_myinvois.pdf', await qr(base0, myUrl), { ours: buyer }), nl = e4.att && e4.att.textmsg || '';
    say('§INVCODES-ERP E4 state=' + e4.state + ' text="' + e4.text + '" attachmentNote="' + nl + '" cols=' + (e4.cols || '').split(',').length);
    var rows = function (c) { return c ? Object.keys(c).map(function (k) { return k + ':' + c[k]; }).join(',') : ''; }, dB = plain ? Object.keys(plain.countsAfter).map(function (k) { return plain.countsAfter[k] - plain.countsBefore[k]; }).join() : null, dQ = Object.keys(e4.countsAfter).map(function (k) { return e4.countsAfter[k] - e4.countsBefore[k]; }).join();
    check('E4', 'ERP drop, data + a MyInvois QR: drafted; the drop\'s words carry "MyInvois e-invoice" + the UUID F9D425P6DS7D8IU + the verify link; the attachment\'s TEXT NOTE carries them too; the same rows are written as for the same file with no code (counts delta equal) and c_invoice has the SAME columns - no new column', e4.state === 'drafted' && /UUID F9D425P6DS7D8IU/.test(e4.text) && e4.text.indexOf(myUrl) >= 0 && /does not say "valid"/.test(e4.text) && nl.indexOf(MYI.uuid) >= 0 && nl.indexOf(myUrl) >= 0 && !!plain && plain.state === 'drafted' && dB === dQ && !!plain.cols && plain.cols === e4.cols, { state: e4.state, text: e4.text, note: nl, plain: plain && plain.state, dB: dB, dQ: dQ });
  }
  if (want('E5')) {
    var e5 = await dropOne(browser, base, 'control_taxmatch.pdf', f1, { ours: buyer, taxBp: 'DE111222333' }), e5n = await dropOne(browser, base, 'control_taxmatch_nocode.pdf', base0, { ours: buyer, taxBp: 'DE111222333' }), tl2 = e5.lines.filter(function (l) { return /^§DOOR-DROP-TAXMATCH /.test(l); }).join(' | ');
    say('§INVCODES-ERP E5 with-code state=' + e5.state + ' asked=' + J(e5.asked.map(function (a) { return a.text; })) + ' partner="' + (e5.draft && e5.draft.bpname) + '" (books\' vendor "' + (e5.bp && e5.bp.name) + '") newPartners=' + e5.newPartners.length + ' | no-code state=' + e5n.state + ' asked=' + e5n.asked.length + ' newPartners=' + e5n.newPartners.map(function (p) { return p.name; }).join(',') + ' | ' + tl2);
    check('E5', 'ERP drop, the SUPPLIER BY ITS TAX NUMBER: the books\' vendor holds DE111222333 under another name and key; with the QR (seller tax no. DE111222333) the draft goes to THAT partner (no dialog, no new partner, "found by the tax number"); the same file with NO code asks to create a new partner "Control Seller GmbH"', e5.state === 'drafted' && !!e5.bp && e5.draft.bpname === e5.bp.name && e5.asked.length === 0 && e5.newPartners.length === 0 && /found by the tax number DE111222333/.test(e5.text) && /matches=1/.test(tl2) && e5n.asked.length >= 1 && e5n.newPartners.some(function (p) { return /Control Seller GmbH/.test(p.name); }), { e5: { state: e5.state, text: e5.text, asked: e5.asked, bp: e5.bp, draft: e5.draft, newPartners: e5.newPartners }, e5n: { state: e5n.state, asked: e5n.asked, newPartners: e5n.newPartners } });
  }
  if (want('E6') || want('E6b')) {
    var plainSample = await require(path.join(PDFD, 'corpus/make_sample_invoice.js')).make(), zs = function (t) { return tlvB64(['Sample Seller', '300000000000003', '2026-11-29T00:00:00Z', t, '0.00']); };
    var mk = async function (total) { var withQr = await qr(plainSample, zs(total), 440), m = await MFX.make({ pdf: withQr }); return m.pdf; };
    if (want('E6')) {
      var e6 = await dropOne(browser, base, 'marked_qr_total.pdf', await mk('189.50'), {});
      say('§INVCODES-ERP E6 state=' + e6.state + ' text="' + e6.text + '"');
      check('E6', 'ERP drop, a MARKED page (no invoice data; its marked Total prints 153.50) + a QR whose total is 189.50: REFUSED in words naming both figures, nothing written', e6.state === 'refused' && /Not filed: The QR code says the total is 189\.50; the total marked on the page prints 153\.50/.test(e6.text) && same(e6.countsBefore, e6.countsAfter), { state: e6.state, text: e6.text });
    }
    if (want('E6b')) {
      var e6b = await dropOne(browser, base, 'marked_qr_same.pdf', await mk('153.50'), {}), l6 = e6b.lines.filter(function (l) { return /^§DOOR-DROP-CODE /.test(l); }).join(' | ');
      check('E6b', 'ERP drop, the same marked page with a QR total of 153.50: drafted (the marked total and the code agree: logged same=true)', e6b.state === 'drafted' && / same=true/.test(l6), { state: e6b.state, text: e6b.text, l6: l6 });
    }
  }
  if (want('E7')) {
    var onlyQr = await FX.made({ enc: E, title: 'QR ONLY (MADE)', rows: [['Seller', 'Control Seller GmbH'], ['Total', '153.50', 1]], qr: zOK, as: 'vector' }), e7 = await dropOne(browser, base, 'qr_only.pdf', onlyQr, {});
    check('E7', 'ERP drop, a PDF with ONLY a QR (no invoice data, no marks): refused in words that name what the code says and that a QR code has no line items; nothing written', e7.state === 'refused' && /ZATCA e-invoice/.test(e7.text) && /A QR code has no line items, so it cannot make a draft by itself/.test(e7.text) && same(e7.countsBefore, e7.countsAfter), { state: e7.state, text: e7.text });
  }
}

async function main() {
  say('§INVCODES-LOAD tree=' + ROOT + (BASE ? ' LIVE=' + BASE : ' local') + ' mutant=' + (MUTANT || '-') + ' corpus=' + CORPUS + ' puppeteer=' + (puppeteer ? 'yes' : 'NO') + ' only=' + (ONLY.join(',') || 'all'));
  var files = await corpus();
  if (on('node') && !MUTANT) await nodeClaims(files);
  var browser = null, srv = null;
  if (puppeteer && (on('page') || on('erp'))) {
    srv = await serve(); browser = await launch();
    try {
      if (on('page')) await pageClaims(browser, srv.base, files);
      if (on('erp')) await erpClaims(browser, srv.base, files);
    } finally { await browser.close(); srv.srv.close(); }
    say('§INVCODES-NET requestsToOtherHosts=' + NET.external.length + (NET.external.length ? ' ' + J(NET.external.slice(0, 5)) : '') + (ACTIVE ? ' mutantApplied=' + NET.mutantApplied : ''));
  }
  if (ACTIVE && NET.mutantApplied !== 1) say('§INVCODES-MUTANT-NOT-APPLIED ' + ACTIVE.name);
  var v;
  if (!CHECKS.judged) v = 'INCONCLUSIVE'; else if (CHECKS.failed) v = 'FAIL'; else if (!browser || INCONC.length) v = 'PASS-PARTIAL'; else v = 'PASS';
  say('§INVCODES-VERDICT ' + v + ' judged=' + CHECKS.judged + ' failed=' + CHECKS.failed + (FAILED.length ? ' failedKeys=' + FAILED.join(',') : '') + (INCONC.length ? ' inconclusive=' + INCONC.join(',') : '') + (!browser ? ' (the browser half was not run)' : ''));
  return v;
}
async function sweep() {
  var killed = 0, ran = 0;
  for (var i = 0; i < MUT.length; i++) {
    var m = MUT[i], env = Object.assign({}, process.env, { INVCODES_MUTANT: m.name, INVCODES_ONLY: /^E/.test(m.kills) ? 'erp' : 'page', INVCODES_CASES: m.kills, INVCODES_MUTANTS: '' });
    var r = cp.spawnSync(process.execPath, [__filename], { env: env, encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 26 }), out = r.stdout || '';
    var applied = !/§INVCODES-MUTANT-NOT-APPLIED/.test(out), hit = new RegExp('§INVCODES-CHECK key=' + m.kills + ' FAIL').test(out), crashed = /§INVCODES-CRASH/.test(out) || (r.status !== 0 && r.status !== 1);
    ran++; if (hit && applied && !crashed) killed++;
    say('§INVCODES-MUTANT ' + m.name + ' kills=' + m.kills + ' applied=' + applied + ' ' + (crashed ? 'CRASHED' : (hit ? 'KILLED' : 'SURVIVED')));
  }
  say('§INVCODES-MUTANTS killed=' + killed + '/' + ran);
  return { killed: killed, ran: ran };
}
main().then(async function (v) {
  var sw = null;
  if (process.env.INVCODES_MUTANTS === '1' && !MUTANT && !BASE && puppeteer) sw = await sweep();
  if (sw && sw.killed !== sw.ran) { say('§INVCODES-VERDICT FAIL mutants-survived=' + (sw.ran - sw.killed)); process.exit(1); }
  process.exit(v === 'FAIL' ? 1 : 0);
}).catch(function (e) { say('§INVCODES-CRASH ' + (e && e.stack || e)); process.exit(2); });
