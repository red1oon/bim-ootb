#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-XML-DROP (bim-compiler prompts/SHEET_FRONT_DOOR.md §40: a PDF that carries its own invoice data - Factur-X / ZUGFeRD CII or UBL, embedded - is drafted in the ERP from THAT data when dropped). READ THE LOG after every run:
//   every verdict is a §XMLDROP line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged (no browser = nothing of the ERP is judged); a mutant that THROWS is CRASHED, not killed.
// THE ISSUES THIS PROVES OR DISPROVES (each claim names its own):
//   (a) a real invoice PDF that carries its data reaches a DRAFT with no marking at all (W-HAND-MARKS measured 2 of 70 reaching "Ready" by hand); and the draft IS the data: header and every line compared field by field, differing fields NAMED
//   (b) what the data cannot support is REFUSED in words, never drafted: no lines, arithmetic that fails an EN 16931 business rule (the FIRST failing rule named), neither party ours, a mark that disagrees with the data, a credit note
//   (c) the books' own tax is the ERP's (legacy works tax out itself): when it gives another total than the data's the draft says so in words; the field "grandtotal" is counted apart from the rest
// THE CORPUS: the public files with data (SHEET_FRONT_DOOR.md §37.1; /tmp/wt-reader-ra/corpus_public/ or XD_CORPUS=<folder>; pdf/tests/corpus_public_manifest.json re-downloads it) = UNTRUSTED data, read only, never executed. Our org is set the way W-HAND-MARKS set up its books:
//   through the ERP's own save path (window.ModelLayer + __crud.applyOpGroup, the path the Organisation window's Save takes), per file, the org's Name (+ AD_OrgInfo.TaxID when the data carries a VAT id) made the buyer's (a purchase invoice) or the seller's (a sales invoice) - never an edit of the books.
// LEGACY / STANDARD FACTS the claims lean on (cited): Import Invoice leaves a draft In Progress, nothing posted (ImportInvoice.java:53, MInvoice.java:1811-1814); it matches a partner by Value, creates a missing one with its location (ImportInvoice.java:515-626; country
//   mandatory :366-380), a product by Value (Import Product); AD_OrgInfo.TaxID / AD_Org.Name / AD_Client.Name are our names (X_AD_OrgInfo.java); EN 16931-1 (CEN 2017): BT-131 and BR-CO-10 .. BR-CO-17 (the data's own arithmetic), BR-02/03/05/06/07/22/24/25/26 (mandatory terms).
// CLAIMS:  N1 corpus (the files are the manifest's, by sha256) · N2 partition (every file with data has exactly ONE outcome) · N3 one reader (no second XML reader in pdf/ erp/) · N4 the side rule (table) · N5 the arithmetic (one mutated rule each names itself, the clean data passes)
//   C1 control purchase: drafted, In Progress, nothing posted, attached, a new partner with its country, equal to the data on every field · C2 control sales decided by VAT id alone · C3 neither party ours: refused, books unchanged · C4 the data's grand total changed: refused naming BR-CO-15
//   C5 seller and buyer swapped: the OTHER side · C6 a line dropped from the data: refused naming BR-CO-10 · C7 marks AND data agree: drafted equal · C8 a mark disagrees: refused by name, books unchanged · C9 no lines: refused in the spec's words · C10 a credit note · C11 organisation * · C12 a NEW partner in a country with regions: legacy's "Invalid Region" without the data's region, drafted with it
//   E corpus: each file dropped on a fresh ERP: drafted / refused by reason, "draft equals data", differing fields named, node judgement == the page's.
// MUTANTS (XD_MUTANTS=1; each rewrites the file the page is served, the text must match exactly once, else NOT-APPLIED; a child run must print FAIL for the claim it names, without a throw):
//   MX1 the data not used · MX2 the arithmetic off (BR-CO-15) · MX3 the side rule off · MX4 a line dropped from the draft · MX5 marks not compared with the data · MX6 the number not taken from the data · MX7 the currency not taken · MX8 the country not taken
//   and the made-data mutants inside the run: DM1 grand total changed (C4) · DM2 seller/buyer swapped (C5) · DM3 a line dropped from the data (C6) · DM4 a price changed in the data (BT-131).
// LIVE: XD_BASE=<site url> judges the live site (no mutants, no local-only claims).
// Command: env -u DBUS_SESSION_BUS_ADDRESS node erp/tests/witness_xml_drop.js | tee logs/xml_drop_$(date +%s).log      (XD_SIDES=purchase|sales|both  XD_PAR=3  XD_MUTANTS=1  XD_ONLY=node,control,corpus  XD_LIMIT=<n files>  XD_NAME=<substring>)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http'), crypto = require('crypto');
var ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), PDFD = path.join(ROOT, 'pdf');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
if (!process.env.SQLJS) process.env.SQLJS = process.env.SQLJS_DIR || path.join(ROOT, 'tests/node_modules/sql.js');
var BASE = process.env.XD_BASE ? String(process.env.XD_BASE).replace(/\/*$/, '/') : '', MUTANT = process.env.XD_MUTANT || '', CORPUS = process.env.XD_CORPUS || '/tmp/wt-reader-ra/corpus_public';
var SIDES = (process.env.XD_SIDES || 'both') === 'both' ? ['purchase', 'sales'] : [process.env.XD_SIDES], PAR = Number(process.env.XD_PAR || 3), LIMIT = Number(process.env.XD_LIMIT || 0), NAME = process.env.XD_NAME || '';
var ONLY = (process.env.XD_ONLY || '').split(',').filter(Boolean), on = function (p) { return !ONLY.length || ONLY.indexOf(p) >= 0; };
var _log = console.log; console.log = function () { /* the libraries' own lines: the pages' are captured per page */ }; console.warn = function () {};
function say(s) { _log(s); }
var J = JSON.stringify, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
var CHECKS = { judged: 0, failed: 0 }, FAILED = [], INCONC = [];
function check(key, rule, ok, info) { CHECKS.judged++; if (!ok) { CHECKS.failed++; FAILED.push(key); } say('  §XMLDROP-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 900))); }
function inconclusive(key, why) { INCONC.push(key); say('  §XMLDROP-CHECK key=' + key + ' INCONCLUSIVE why="' + why + '"'); }

var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PO = require(path.join(PDFD, 'pdf_open.js')), PW = require(path.join(PDFD, 'pdf_write.js')), IX = require(path.join(PDFD, 'invoice_xml.js')), DX = require(path.join(PDFD, 'door_xml.js')), SD = require(path.join(ERP, 'sheet_door.js')),
  CF = require(path.join(PDFD, 'tests/cii_fixture.js')), MFX = require(path.join(PDFD, 'tests/marks_fixture.js'));
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var eq = function (a, b) { var x = SD.dec(a), y = SD.dec(b); return !!x && !!y && SD.decEq(x, y); };
var norm = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); };

// ═══ the corpus: unique by content, named by the manifest ═══
function corpus() {
  var man = JSON.parse(fs.readFileSync(path.join(PDFD, 'tests/corpus_public_manifest.json'), 'utf8')), byHash = {}, files = [], dup = 0, unknown = 0, found = [];
  man.files.forEach(function (f) { byHash[f.sha256] = f.path; });
  try { fs.readdirSync(CORPUS).forEach(function (d) { var p = path.join(CORPUS, d); if (fs.statSync(p).isDirectory()) fs.readdirSync(p).forEach(function (f) { if (/\.pdf$/i.test(f)) found.push(path.join(p, f)); }); else if (/\.pdf$/i.test(d)) found.push(p); }); } catch (e) { return { files: [], err: String(e.message), manifest: man.files.length, dup: 0, unknown: 0, onDisk: 0 }; }
  var seen = {};
  found.sort().forEach(function (f) { var b = fs.readFileSync(f), h = crypto.createHash('sha256').update(b).digest('hex'); if (seen[h]) { dup++; return; } seen[h] = 1; if (!byHash[h]) { unknown++; return; } files.push({ name: byHash[h], bytes: new Uint8Array(b) }); });
  files.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
  return { files: files, dup: dup, unknown: unknown, manifest: man.files.length, onDisk: found.length };
}
async function dataOf(bytes) {   // the page's own opener (pdf_open.js) -> the invoice data, as the overlay reads it
  var d = await PO.open(pdfjs, bytes, {}); if (!d.ok) return { opened: false, named: d.named };
  return { opened: true, attachments: d.attachments, find: IX.find(d.attachments), pages: d.pages };
}
var wordsClass = function (w) { return String(w || '').replace(/"[^"]*"/g, '"…"').replace(/-?\d+([.,]\d+)*/g, 'N').replace(/\s+/g, ' ').trim(); };

// ═══ N: the node claims (pure) ═══
function N3() {   // ONE reader: no file but pdf/invoice_xml.js defines the XML tree reader
  var hits = [], scan = function (dir) { fs.readdirSync(dir).forEach(function (f) { var p = path.join(dir, f); if (fs.statSync(p).isDirectory()) { if (!/node_modules|lib|corpus$/.test(f)) scan(p); } else if (/\.js$/.test(f) && /function xmlTree\s*\(/.test(fs.readFileSync(p, 'utf8'))) hits.push(path.relative(ROOT, p)); }); };
  scan(PDFD); scan(ERP);
  check('N3', 'ONE XML reader: `function xmlTree` is defined in pdf/invoice_xml.js and nowhere else in pdf/ or erp/ (W-HAND-MARKS reads the same module)', hits.length === 1 && hits[0] === 'pdf/invoice_xml.js', { hits: hits });
  var hm = fs.readFileSync(path.join(PDFD, 'tests/witness_hand_marks_oracle.js'), 'utf8');
  check('N3b', 'W-HAND-MARKS requires the shared reader (pdf/invoice_xml.js) for its oracle', /require\(path\.join\(PDFD, 'invoice_xml\.js'\)\)/.test(hm) && !/function xmlTree/.test(hm), {});
}
function baseData() {   // clean EN 16931 data with VAT: 2 lines, 19 % on 153.50
  var inv = IX.parse(CF.ciiXml(Object.assign({}, CF.CONTROL, { sellerVat: 'DE111222333', buyerVat: 'DE444555666', buyerCountry: 'FR', currency: 'EUR' })));
  inv.taxBasis = '153.50'; inv.tax = '29.17'; inv.grand = '182.67'; inv.due = '182.67'; inv.taxes = [{ category: 'S', rate: '19.00', basis: '153.50', amount: '29.17' }]; return inv;
}
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function N4() {   // the side rule, one row per case
  var inv = baseData(), cases = [
    ['buyer = our org by name', { client: 'GardenWorld', org: 'C&W Construction', taxIds: [] }, 'supplier', 'name'],
    ['buyer = our client by name, case and spaces ignored', { client: '  c&w   CONSTRUCTION ', org: 'HQ', taxIds: [] }, 'supplier', 'name'],
    ['buyer = our org by VAT id alone, spaces and dots ignored', { client: 'GardenWorld', org: 'HQ', taxIds: ['DE 444.555.666'] }, 'supplier', 'tax id'],
    ['seller = our org by name', { client: 'GardenWorld', org: 'Control Seller GmbH', taxIds: [] }, 'customer', 'name'],
    ['seller = our org by VAT id alone', { client: 'GardenWorld', org: 'HQ', taxIds: ['DE111222333'] }, 'customer', 'tax id'],
    ['neither (a near name is no match)', { client: 'GardenWorld', org: 'C&W Construction Ltd', taxIds: ['?'] }, null, null],
    ['the books\' "?" is no tax id', { client: 'GardenWorld', org: 'HQ', taxIds: ['?'] }, null, null],
    ['both parties are ours', { client: 'Control Seller GmbH', org: 'C&W Construction', taxIds: [] }, null, null]
  ];
  cases.forEach(function (c) {
    var r = DX.side(inv, c[1]), ok = c[2] ? (r.ok && r.side === c[2] && r.by === c[3]) : (!r.ok && !!r.words);
    check('N4:' + c[0], 'the side rule decides "' + c[0] + '" -> ' + (c[2] || 'refused in words'), ok, r);
  });
  var nei = DX.side(inv, { client: 'GardenWorld', org: 'HQ', taxIds: ['?'] });
  check('N4:words', 'neither -> the spec\'s words: "This invoice is between <seller> and <buyer>; neither is <our org>"', nei.words === 'This invoice is between Control Seller GmbH and C&W Construction; neither is GardenWorld (HQ).', nei);
}
function N5() {   // the data's own arithmetic: the clean data passes; ONE changed figure each -> that rule is the one named
  var ok = DX.judge(SD, baseData());
  check('N5:clean', 'clean EN 16931 data (2 lines, VAT 19 %) passes every rule that can run: ' + Object.keys(ok.ran).join(' '), ok.ok && ['BR-CO-10', 'BR-CO-13', 'BR-CO-14', 'BR-CO-15', 'BR-CO-16', 'BR-CO-17'].every(function (r) { return ok.ran[r] === 'ran'; }), ok);
  var T = [
    ['BT-131', function (d) { d.lines[0].amount = '123.51'; d.lineTotal = '153.51'; d.taxBasis = '153.51'; }], ['BR-CO-10', function (d) { d.lineTotal = '153.60'; }],
    ['BR-CO-11', function (d) { d.docAllowanceCharges = [{ charge: false, amount: '1.00' }]; d.allowanceTotal = '2.00'; }], ['BR-CO-12', function (d) { d.docAllowanceCharges = [{ charge: true, amount: '1.00' }]; d.chargeTotal = '2.00'; }],
    ['BR-CO-13', function (d) { d.taxBasis = '153.00'; }], ['BR-CO-14', function (d) { d.tax = '29.00'; }], ['BR-CO-15', function (d) { d.grand = '182.00'; }], ['BR-CO-16', function (d) { d.due = '100.00'; }],
    ['BR-CO-17', function (d) { d.taxes[0].amount = '29.00'; d.tax = '29.00'; d.grand = '182.50'; d.due = '182.50'; }],
    ['BR-22', function (d) { d.lines[1].qty = null; }], ['BR-26', function (d) { d.lines[0].price = null; }], ['BR-25', function (d) { d.lines[0].name = null; }], ['BR-02', function (d) { d.number = null; }], ['BR-05', function (d) { d.currency = null; }],
    ['line-allowance', function (d) { d.lines[0].allowanceCharges = [{ charge: false, amount: '1.00' }]; d.lines[0].amount = '122.50'; d.lineTotal = '152.50'; d.taxBasis = '152.50'; d.taxes[0].basis = '152.50'; d.taxes[0].amount = '28.98'; d.tax = '28.98'; d.grand = '181.48'; d.due = '181.48'; }],
    ['doc-allowance', function (d) { d.docAllowanceCharges = [{ charge: false, amount: '3.50' }]; d.allowanceTotal = '3.50'; d.taxBasis = '150.00'; d.taxes[0].basis = '150.00'; d.taxes[0].amount = '28.50'; d.tax = '28.50'; d.grand = '178.50'; d.due = '178.50'; }],
    ['negative', function (d) { d.lines = [{ id: '1', name: 'Refund', qty: '-2', unit: 'C62', price: '25.00', baseQty: null, amount: '-50.00', allowanceCharges: [] }]; d.lineTotal = '-50.00'; d.taxBasis = '-50.00'; d.tax = '-9.50'; d.grand = '-59.50'; d.due = '-59.50'; d.taxes = [{ category: 'S', rate: '19.00', basis: '-50.00', amount: '-9.50' }]; }],
    ['type', function (d) { d.typeCode = '381'; }], ['no-lines', function (d) { d.lines = []; }]
  ];
  T.forEach(function (t) { var d = clone(baseData()); t[1](d); var r = DX.judge(SD, d); check('N5:' + t[0], 'ONE changed figure breaks ' + t[0] + ' and the refusal names exactly that rule', !r.ok && r.rule === t[0], { rule: r.rule, words: r.words }); });
  var nl = DX.judge(SD, (function () { var d = clone(baseData()); d.lines = []; return d; })());
  check('N5:no-lines-words', 'no lines -> the spec\'s words: "This invoice\'s data has no lines; mark it on the PDF page."', nl.words === 'This invoice\'s data has no lines; mark it on the PDF page.', nl);
  var rd = clone(baseData()); rd.lines = [{ id: '1', name: 'Third', qty: '3', unit: 'C62', price: '0.3333', baseQty: null, amount: '1.00', allowanceCharges: [] }]; rd.lineTotal = '1.00'; rd.taxBasis = '1.00'; rd.tax = '0.19'; rd.grand = '1.19'; rd.due = '1.19'; rd.taxes = [{ category: 'S', rate: '19.00', basis: '1.00', amount: '0.19' }];
  var rr = DX.judge(SD, rd);
  check('N5:rounding', '3 x 0.3333 = 0.9999 is a net amount of 1.00 "within its rounding" (HALF_UP to two decimals, exact)', rr.ok, rr);
  var bq = clone(baseData()); bq.lines = [{ id: '1', name: 'Per hundred', qty: '3', unit: 'C62', price: '250.00', baseQty: '100', amount: '7.50', allowanceCharges: [] }]; bq.lineTotal = '7.50'; bq.taxBasis = '7.50'; bq.tax = '1.43'; bq.grand = '8.93'; bq.due = '8.93'; bq.taxes = [{ category: 'S', rate: '19.00', basis: '7.50', amount: '1.43' }];
  var bj = DX.judge(SD, bq), bp = bj.ok ? DX.plan(SD, bq, 'supplier') : null;
  check('N5:base-quantity', 'a price of 250.00 per 100 gives 3 x 2.5 = 7.50 and the draft carries the exact unit price 2.5', bj.ok && bp.cells.D1 === '2.5', { ok: bj.ok, d1: bp && bp.cells.D1, words: bj.words });
  var bn = clone(bq); bn.lines[0].price = '10.00'; bn.lines[0].baseQty = '3'; bn.lines[0].amount = '10.00'; bn.lineTotal = '10.00'; bn.taxBasis = '10.00'; bn.tax = '1.90'; bn.grand = '11.90'; bn.due = '11.90'; bn.taxes = [{ category: 'S', rate: '19.00', basis: '10.00', amount: '1.90' }];
  var bnr = DX.judge(SD, bn);
  check('N5:base-inexact', 'a price of 10.00 per 3 units (3 x 10 / 3 = 10.00 holds) has no exact price for one: refused naming BT-149, never rounded', !bnr.ok && bnr.rule === 'BT-149', bnr);
  var pl = DX.plan(SD, baseData(), 'supplier'), pc = DX.plan(SD, baseData(), 'customer');
  check('N6:plan', 'the data becomes a template: a supplier invoice = AP Invoice from the SELLER (key = its VAT id), a customer invoice = AR Invoice to the BUYER; lines keyed by name when no code; the date as ISO', pl.tpl.fixed.doctypename === 'AP Invoice' && pl.tpl.fixed.issotrx === 'N' && pl.partner.key === 'DE111222333' && pl.partner.country === 'DE' && pc.tpl.fixed.doctypename === 'AR Invoice' && pc.partner.key === 'DE444555666' && pc.partner.country === 'FR' && pl.cells.A1 === 'Oak' && pl.cells.H3 === '2026-11-20', { pl: pl.partner, pc: pc.partner, a1: pl.cells.A1 });
  var credit = IX.parse(CF.ciiXml(Object.assign({}, CF.CONTROL, { typeCode: '381' })));
  check('N5:credit-find', 'the reader finds an embedded .xml that is an invoice and ignores one that is not (an order / metadata file), and calls a data file that is not XML unreadable', (function () {
    var enc = function (t) { return new TextEncoder().encode(t); }, f1 = IX.find({ 'meta.xml': enc('<order/>'), 'factur-x.xml': enc(CF.ciiXml(CF.CONTROL)) }), f2 = IX.find({ 'meta.xml': enc('<order/>') }), f3 = IX.find({ 'factur-x.xml': enc('not xml at all') }), f4 = IX.find({ 'a.txt': enc('x') });
    return f1.found && f1.name === 'factur-x.xml' && !f2.found && f2.ignored.length === 1 && f3.found && !!f3.error && !f4.found && credit.typeCode === '381';
  })(), {});
}
async function N12(C) {   // the corpus claims + the partition
  check('N1', 'every PDF in the folder is a file of the manifest by its sha256 (none unknown: nothing untracked is judged) and the set is not empty', C.unknown === 0 && C.files.length > 0, { unknown: C.unknown, files: C.files.length, err: C.err });
  var res = [];
  for (var i = 0; i < C.files.length; i++) {
    var f = C.files[i], d = await dataOf(f.bytes), r = { name: f.name, bytes: f.bytes, opened: d.opened };
    if (d.opened) { r.find = d.find; if (d.find.found && d.find.inv) { r.inv = d.find.inv; r.judge = DX.judge(SD, d.find.inv); } }
    res.push(r);
  }
  var withData = res.filter(function (r) { return r.find && r.find.found; }), noData = res.length - withData.length;
  var outcome = function (r) { return r.find.error ? 'unreadable' : (r.judge.ok ? 'OK' : r.judge.rule); }, by = {};
  withData.forEach(function (r) { var k = outcome(r); by[k] = (by[k] || 0) + 1; r.outcome = k; });
  var sum = Object.keys(by).reduce(function (n, k) { return n + by[k]; }, 0);
  say('§XMLDROP-COUNTS files=' + res.length + ' withData=' + withData.length + ' noData=' + noData + ' syntax=' + J(withData.reduce(function (o, r) { var k = r.inv ? r.inv.syntax : 'x'; o[k] = (o[k] || 0) + 1; return o; }, {})) + ' byDataVerdict=' + J(by));
  check('N2', 'every file with data has exactly ONE outcome (OK or the first failing rule): the counts add up to ' + withData.length, sum === withData.length && withData.length > 0, { sum: sum, withData: withData.length });
  var vac = withData.length === 0; if (vac) inconclusive('N2', 'no file with data was judged');
  return { res: res, withData: withData };
}

// ═══ the ERP side ═══
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.db': 'application/octet-stream', '.sql': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
var MUT = [
  { name: 'MX1-data-not-used', kills: 'C1', file: 'erp/overlay/door_drop.js', edits: [['    if (data.found) return readData(name, r, data, A, refuse);', '    void readData;']] },
  { name: 'MX2-arithmetic-off', kills: 'C4', file: 'pdf/door_xml.js', edits: [['if (!SD.decEq(gr, g112)) return out(\'BR-CO-15\'', 'if (false) return out(\'BR-CO-15\'']] },
  { name: 'MX3-side-rule-off', kills: 'C3', file: 'pdf/door_xml.js', edits: [['var s = isOurs(inv.seller, ours), b = isOurs(inv.buyer, ours);', 'var s = { ours: false }, b = { ours: true, by: \'name\' };']] },
  { name: 'MX4-line-dropped-from-the-draft', kills: 'C1', file: 'pdf/door_xml.js', edits: [['    L.forEach(function (l, i) {\n      var r = i + 1,', '    L.slice(0, -1).forEach(function (l, i) {\n      var r = i + 1,'], ["    put('subtotal', 'H11', SD.decStr(SD.dec(inv.lineTotal)));", '']] },
  { name: 'MX5-marks-not-compared', kills: 'C8', file: 'pdf/door_xml.js', edits: [['  function marksAgree(SD, tpl, R, inv, sideKey) {', '  function marksAgree(SD, tpl, R, inv, sideKey) {\n    return { ok: true, role: null, words: null };']] },
  { name: 'MX6-number-not-taken-from-the-data', kills: 'C1', file: 'pdf/door_xml.js', edits: [["put('docno', 'H4', inv.number);", "put('docno', 'H4', null);"]] },
  { name: 'MX7-currency-not-taken', kills: 'C1', file: 'pdf/door_xml.js', edits: [["put('currency', 'H5', inv.currency);", "put('currency', 'H5', null);"]] },
  { name: 'MX8-country-not-taken', kills: 'C1', file: 'pdf/door_xml.js', edits: [["put('countrycode', 'H6', P.country);", "put('countrycode', 'H6', null);"]] }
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
async function waitLog(page, re, from, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 120000)) { var l = page.__log.slice(from || 0).filter(function (x) { return re.test(x); }); if (l.length) return l[l.length - 1]; await sleep(100); } throw new Error('no page line ' + re + ' within ' + (ms || 120000) + ' ms'); }
// a fresh ERP: login GardenWorld / GardenAdmin / org HQ (11; org = 0 for "*"), the sidecar ready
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
// OUR ORG, through the ERP's own save path (the model layer's PO.saveEx + one signed op group, as the Organisation window's Save does): the org's Name, and AD_OrgInfo.TaxID when given
async function setOurs(E, name, taxid) {
  var r = await E.page.evaluate(function (nm, tx) {
    return new Promise(function (res) {
      var C = window.__crud, ML = window.ModelLayer, box = { ops: null, err: null };
      try { C.withModelTrx(function (query, env) { var trx = new ML.Trx(query, env); ML.po(trx, 'ad_org', 11).set('name', nm).saveEx(); if (tx != null) ML.po(trx, 'ad_orginfo', 11).set('taxid', tx).saveEx(); box.ops = trx.groupOps(); }); } catch (e) { box.err = String(e && e.message || e); }
      if (!box.ops) { res({ ok: false, err: box.err }); return; }
      C.applyOpGroup(box.ops, function (cr) { res({ ok: !!(cr && cr.committed), ops: box.ops.length, err: box.err }); });
    });
  }, name, taxid == null ? null : taxid);
  var back = (await E.q('SELECT o.name AS name, i.taxid AS taxid FROM ad_org o LEFT JOIN ad_orginfo i ON i.ad_org_id = o.ad_org_id WHERE o.ad_org_id = 11', []))[0] || {};
  return { ok: r.ok && back.name === name && (taxid == null || back.taxid === taxid), r: r, back: back };
}
function dropFile(page, name, bytes) {
  return page.evaluate(function (nm, b64) { var u = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }), dt = new DataTransfer(); dt.items.add(new File([u], nm, { type: 'application/pdf' })); var el = document.querySelector('#idmp-content') || document.body, r = {};
    ['dragenter', 'dragover', 'drop'].forEach(function (n) { r[n] = !el.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); }); return r; }, name, Buffer.from(bytes).toString('base64'));
}
// drop ONE file as a user would: answer the dialog OK (or "Use <Name>" when offered), wait for the page's own line for it
async function dropAndAnswer(page, name, bytes) {
  var o = { asked: [] }, from = page.__log.length; o.taken = await dropFile(page, name, bytes);
  var t0 = Date.now(), seenAsk = {}, line = null, rx = new RegExp('^§DOOR-DROP file="' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '" bytes=\\d+ state=');
  while (Date.now() - t0 < 120000) {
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
var TABLES = ['c_invoice', 'c_invoiceline', 'c_bpartner', 'm_product', 'ad_attachment', 'fact_acct'];
async function counts(E) { var o = {}; for (var i = 0; i < TABLES.length; i++) o[TABLES[i]] = Number((await E.q('SELECT count(*) AS n FROM ' + TABLES[i], []))[0].n); return o; }
// the new draft, from the books, with everything a claim needs
async function readDraft(E, before) {
  var inv = (await E.q('SELECT i.*, bp.name AS bpname, bp.value AS bpvalue, cu.iso_code AS iso, dt.name AS dtname FROM c_invoice i LEFT JOIN c_bpartner bp ON bp.c_bpartner_id = i.c_bpartner_id LEFT JOIN c_currency cu ON cu.c_currency_id = i.c_currency_id LEFT JOIN c_doctype dt ON dt.c_doctype_id = COALESCE(i.c_doctype_id, i.c_doctypetarget_id)', [])).filter(function (r) { return before.indexOf(String(r.c_invoice_id)) < 0; });
  if (!inv.length) return { count: 0 };
  var i0 = inv[0], ls = await E.q('SELECT il.line, il.qtyinvoiced, il.priceactual, il.linenetamt, il.description, p.value AS pvalue, p.name AS pname FROM c_invoiceline il LEFT JOIN m_product p ON p.m_product_id = il.m_product_id WHERE il.c_invoice_id = ? ORDER BY il.line', [i0.c_invoice_id]);
  var fa = await E.q('SELECT count(*) AS n FROM fact_acct WHERE ad_table_id = 318 AND record_id = ?', [i0.c_invoice_id]);
  var country = null; try { country = ((await E.q('SELECT cc.countrycode AS c FROM c_bpartner_location bl JOIN c_location l ON l.c_location_id = bl.c_location_id JOIN c_country cc ON cc.c_country_id = l.c_country_id WHERE bl.c_bpartner_id = ?', [i0.c_bpartner_id]))[0] || {}).c || null; } catch (e) { country = 'unreadable'; }
  return { count: inv.length, partner: i0.bpname, partnerValue: i0.bpvalue, country: country, number: i0.documentno, date: String(i0.dateinvoiced).slice(0, 10), currency: i0.iso, issotrx: i0.issotrx, doctype: i0.dtname, docstatus: i0.docstatus, posted: i0.posted, processed: i0.processed,
    totallines: i0.totallines, grandtotal: i0.grandtotal, fact: Number(fa[0].n), lines: ls.map(function (l) { return { product: l.pvalue, name: l.pname, desc: l.description, qty: l.qtyinvoiced, price: l.priceactual, amount: l.linenetamt }; }) };
}
// the draft against the data, field by field. Returns { judged, diffs:[{field, n?}] }; `grandtotal` is the BOOKS' tax and is counted apart (differs when the books' tax is not the data's)
function compare(inv, sideKey, d, newPartner, newProducts) {
  var diffs = [], judged = 0, P = sideKey === 'supplier' ? inv.seller : inv.buyer, v = DX.judge(SD, inv), f = function (field, ok, n) { judged++; if (!ok) diffs.push({ field: field, n: n }); };
  f('side', d.issotrx === (sideKey === 'supplier' ? 'N' : 'Y')); f('doctype', d.doctype === (sideKey === 'supplier' ? 'AP Invoice' : 'AR Invoice'));
  f('partner', norm(d.partner) === norm(P.name)); if (newPartner) f('partner.country', !P.country || d.country === P.country);
  f('number', d.number === inv.number); f('date', d.date === inv.date); f('currency', d.currency === inv.currency); f('totallines', eq(d.totallines, inv.lineTotal)); f('lines.count', d.lines.length === inv.lines.length);
  var bad = { product: 0, pname: 0, qty: 0, price: 0, amount: 0 }, n = Math.min(d.lines.length, inv.lines.length);
  for (var i = 0; i < n; i++) {
    var l = inv.lines[i], dl = d.lines[i], key = DX.itemKey(l, sideKey);
    if (dl.product !== String(key).trim()) bad.product++; if ((newProducts || []).indexOf(dl.product) >= 0 && norm(dl.name) !== norm(l.name || key)) bad.pname++;   // a product the drop MADE is named by the data; an existing one keeps the books' own name if (!eq(dl.qty, l.qty)) bad.qty++; if (!eq(dl.price, v.unit[i] ? SD.decStr(v.unit[i]) : l.price)) bad.price++; if (!eq(dl.amount, l.amount)) bad.amount++;
  }
  Object.keys(bad).forEach(function (k) { f('line.' + k, !bad[k], bad[k]); });   // (the line's own text: Import Invoice puts I_Invoice.Description on the HEADER, ImportInvoice.java:710; the line shows its product)
  var tax = eq(d.grandtotal, inv.grand);
  return { judged: judged + 1, diffs: diffs, equalData: diffs.length === 0, taxSame: tax, equalAll: diffs.length === 0 && tax };
}
var dnames = function (c) { return c.diffs.map(function (d) { return d.field + (d.n ? 'x' + d.n : ''); }); };
// ONE drop end to end on a fresh ERP: our org set, optional seed, the file dropped, the draft read. o = { ours: [name, taxid]|null, org, side }
async function dropOne(browser, base, name, bytes, o) {
  o = o || {}; var E = await openErp(browser, base, o.org), out = { name: name, asked: [], state: null };
  try {
    if (o.ours) { out.setup = await setOurs(E, o.ours[0], o.ours[1]); if (!out.setup.ok) { out.state = 'setup-failed'; return out; } }
    if (o.seed) {   // the books already hold the partner: made through the ERP's own door first, by a made file that names it (a country without regions), as W-HAND-MARKS did
      var sd = await dropAndAnswer(E.page, 'seed.pdf', o.seed); out.seed = { state: sd.state, text: sd.text };
      await E.page.evaluate(function () { var n = document.getElementById('door-drop-note'); if (n) n.innerHTML = ''; });
      if (sd.state !== 'drafted') { out.state = 'seed-failed'; return out; }
    }
    var before = (await E.q('SELECT c_invoice_id AS id FROM c_invoice', [])).map(function (r) { return String(r.id); }), pBefore = (await E.q('SELECT value FROM m_product', [])).map(function (r) { return r.value; }); out.countsBefore = await counts(E);
    var d = await dropAndAnswer(E.page, name, bytes); out.asked = d.asked; out.state = d.state; out.text = d.text; out.lines = d.lines; out.note = d.note;
    out.countsAfter = await counts(E); out.draft = await readDraft(E, before); out.newProducts = (out.draft.lines || []).map(function (l) { return l.product; }).filter(function (v) { return pBefore.indexOf(v) < 0; }); out.newPartner = d.asked.some(function (a) { return /new Business Partner/.test(a.text); });
    out.draftLine = (d.lines.filter(function (l) { return /^§DOOR-DROP-DRAFT /.test(l); })[0]) || null;
    out.opsLines = d.lines.filter(function (l) { return /^§DOOR-DROP-XML/.test(l); });
  } finally { await E.close(); }
  return out;
}
var same = function (a, b) { return J(a) === J(b); };
var ours = function (party) { var vat = (party.taxIds || []).filter(function (t) { return /^VA$/i.test(String(t.scheme || '')); })[0] || (party.taxIds || [])[0]; return [party.name, vat ? vat.id : null]; };

// ═══ C: the made-file controls ═══
async function control(browser, base) {
  var inv0 = Object.assign({}, CF.CONTROL, { currency: 'USD', sellerVat: 'DE111222333', buyerVat: 'DE444555666', buyerCountry: 'FR', sellerCountry: 'BE' });   // USD: a purchase draft with no currency in its template takes the new partner's price list, EUR ("Import"), so a purchase draft is only in USD when the currency is TAKEN from the data (MX7); a price list must exist for the currency (legacy: "No PriceList")
  var want = process.env.XD_CASES ? process.env.XD_CASES.split(',') : null, w = function (k) { return !want || want.indexOf(k) >= 0; }, enc = function (v) { return IX.parse(CF.ciiXml(v)); };
  var f1 = await CF.controlFile(inv0), d1 = enc(inv0), c1 = null;
  if (w('C1')) {
  // C1: purchase - our org is the BUYER (by name); the SELLER (new, with a country without regions) is made after the dialog; the page prints the same values
  c1 = await dropOne(browser, base, 'control_purchase.pdf', f1, { ours: ['C&W Construction', null] });
  var q1 = c1.draft && c1.draft.count === 1 ? compare(d1, 'supplier', c1.draft, c1.newPartner, c1.newProducts) : null;
  say('§XMLDROP-CONTROL C1 state=' + c1.state + ' asked=' + J(c1.asked.map(function (a) { return a.text; })) + ' text="' + c1.text + '" draft=' + J(c1.draft) + (q1 ? ' judged=' + q1.judged + ' differ=' + J(dnames(q1)) : ''));
  check('C1', 'CONTROL purchase: a made Factur-X file (our org = the buyer by name) is drafted from its data - In Progress, nothing posted, 0 Fact_Acct, attached, a NEW partner (the seller) made after the dialog with its country BE (no regions), and the draft equals the data on every field judged (' + (q1 ? q1.judged : 0) + ')',
    c1.state === 'drafted' && !!q1 && q1.equalAll && c1.draft.docstatus === 'IP' && c1.draft.posted === 'N' && c1.draft.fact === 0 && / attached=true /.test(c1.draftLine || '') && c1.newPartner && c1.draft.country === 'BE' && / kind=pdf-data/.test(c1.draftLine || ''), { state: c1.state, text: c1.text, q: q1, draft: c1.draft, line: c1.draftLine });
  }
  if (w('C2')) {
  // C2: sales - our org's NAME is nobody's, its TaxID is the SELLER's VAT id: decided by VAT id alone; the buyer (C&W Construction) is a known partner of the demo books -> "Use <Name>"
  var c2 = await dropOne(browser, base, 'control_sales.pdf', f1, { ours: ['HQ', 'DE 111.222.333'] }), q2 = c2.draft && c2.draft.count === 1 ? compare(d1, 'customer', c2.draft, c2.newPartner, c2.newProducts) : null;
  say('§XMLDROP-CONTROL C2 state=' + c2.state + ' asked=' + J(c2.asked.map(function (a) { return a.text; })) + ' text="' + c2.text + '" draft=' + J(c2.draft) + (q2 ? ' judged=' + q2.judged + ' differ=' + J(dnames(q2)) : ''));
  check('C2', 'CONTROL sales: the seller is ours by VAT id ALONE (the org name matches nobody) -> a customer (AR) invoice to the buyer, drafted, equal to the data', c2.state === 'drafted' && !!q2 && q2.equalData && c2.draft.issotrx === 'Y' && c2.draft.doctype === 'AR Invoice' && c2.draft.docstatus === 'IP', { state: c2.state, text: c2.text, q: q2, draft: c2.draft });
  }
  if (w('C3')) {
  // C3: neither party is ours (the demo org as it is): refused in the spec's words, books unchanged
  var c3 = await dropOne(browser, base, 'control_neither.pdf', f1, {});
  say('§XMLDROP-CONTROL C3 state=' + c3.state + ' text="' + c3.text + '" counts=' + J(c3.countsAfter));
  check('C3', 'neither party is ours -> refused in words ("This invoice is between Control Seller GmbH and C&W Construction; neither is GardenWorld (HQ)."), nothing written (counts equal before and after)', c3.state === 'refused' && /This invoice is between Control Seller GmbH and C&W Construction; neither is GardenWorld \(HQ\)\./.test(c3.text) && same(c3.countsBefore, c3.countsAfter), { state: c3.state, text: c3.text, before: c3.countsBefore, after: c3.countsAfter });
  }
  if (w('C4')) {
  // C4 / DM1: the data's grand total changed (the page unchanged): the arithmetic refuses and names BR-CO-15
  var c4 = await dropOne(browser, base, 'dm1_total.pdf', await CF.controlFile({ currency: 'USD', grand: '163.50' }, true), { ours: ['C&W Construction', null] });
  say('§XMLDROP-CONTROL C4 state=' + c4.state + ' text="' + c4.text + '"');
  check('C4', 'DATA MUTANT DM1: the data\'s grand total changed (163.50 for 153.50) -> refused naming BR-CO-15, nothing written', c4.state === 'refused' && /BR-CO-15/.test(c4.text) && same(c4.countsBefore, c4.countsAfter), { state: c4.state, text: c4.text });
  }
  if (w('C5')) {
  // C5 / DM2: seller and buyer swapped in the data: our org (the old buyer) is now the SELLER -> the OTHER side, not the same draft
  var sw = Object.assign({}, inv0, { seller: inv0.buyer, buyer: inv0.seller, sellerVat: inv0.buyerVat, buyerVat: inv0.sellerVat, sellerCountry: 'FR', buyerCountry: 'BE' });
  var c5 = await dropOne(browser, base, 'dm2_swapped.pdf', await CF.controlFile(sw, true), { ours: ['C&W Construction', null] }), q5 = c5.draft && c5.draft.count === 1 ? compare(d1, 'supplier', c5.draft, c5.newPartner, c5.newProducts) : null;
  say('§XMLDROP-CONTROL C5 state=' + c5.state + ' text="' + c5.text + '" draft=' + J(c5.draft) + (q5 ? ' differ=' + J(dnames(q5)) : ''));
  check('C5', 'DATA MUTANT DM2: seller and buyer swapped -> the OTHER side (a customer invoice, issotrx Y) or refused; NEVER the original supplier draft (its comparison with the original data names side / doctype / partner)', c5.state === 'refused' || (c5.state === 'drafted' && c5.draft.issotrx === 'Y' && !!q5 && !q5.equalData && dnames(q5).indexOf('side') >= 0), { state: c5.state, text: c5.text, differ: q5 && dnames(q5) });
  }
  if (w('C6')) {
  // C6 / DM3: a line dropped from the data (the totals still say two) -> BR-CO-10; C6b / DM4: a price changed -> BT-131
  var c6 = await dropOne(browser, base, 'dm3_line_dropped.pdf', await (async function () { var v = Object.assign({}, inv0, { lines: inv0.lines.slice(0, 1) }); return CF.controlFile(Object.assign({}, v, { lineTotal: '153.50', grand: '153.50' }), true); })(), { ours: ['C&W Construction', null] });
  say('§XMLDROP-CONTROL C6 state=' + c6.state + ' text="' + c6.text + '"');
  check('C6', 'DATA MUTANT DM3: a line dropped from the data (the totals still count two) -> refused naming BR-CO-10, nothing written', c6.state === 'refused' && /BR-CO-10/.test(c6.text) && same(c6.countsBefore, c6.countsAfter), { state: c6.state, text: c6.text });
  var c6b = await dropOne(browser, base, 'dm4_price.pdf', await CF.controlFile({ currency: 'USD', lines: [{ name: 'Oak', qty: '2', price: '62.75', amount: '123.50' }, inv0.lines[1]] }, true), { ours: ['C&W Construction', null] });
  check('C6b', 'DATA MUTANT DM4: a price changed in the data (2 x 62.75 is not 123.50) -> refused naming BT-131', c6b.state === 'refused' && /BT-131/.test(c6b.text), { state: c6b.state, text: c6b.text });
  }
  if (w('C7')) {
  // C7: marks AND data agree -> drafted equal; the same marks with a page that disagrees -> C8 refused by name
  var m7 = await MFX.make({ pdf: await CF.controlFile(inv0) }), c7 = await dropOne(browser, base, 'control_marks_agree.pdf', m7.pdf, { ours: ['Control Seller GmbH', null] }), q7 = c7.draft && c7.draft.count === 1 ? compare(d1, 'customer', c7.draft, c7.newPartner, c7.newProducts) : null;
  say('§XMLDROP-CONTROL C7 state=' + c7.state + ' text="' + c7.text + '" xml=' + J(c7.opsLines.map(function (l) { return l.replace(/^§DOOR-DROP-XML-?/, '').slice(0, 160); })) + (q7 ? ' differ=' + J(dnames(q7)) : ''));
  check('C7', 'marks AND data, agreeing: the marks are compared with the data (§DOOR-DROP-XML-MARKS marks=agree) and the draft is the data\'s, equal on every field', c7.state === 'drafted' && !!q7 && q7.equalData && c7.opsLines.some(function (l) { return / marks=agree/.test(l); }), { state: c7.state, text: c7.text, q: q7 });
  }
  if (w('C8')) {
  var m8 = await MFX.make({ pdf: await (async function () { var pdf0 = await require(path.join(PDFD, 'corpus/make_sample_invoice.js')).make(CF.pageOf(Object.assign({}, inv0, { number: 'INV-9999' }))), x = await PW.embedFile(pdf0, 'factur-x.xml', new TextEncoder().encode(CF.ciiXml(inv0))); return new Uint8Array(x.bytes); })() });
  var c8 = await dropOne(browser, base, 'control_marks_disagree.pdf', m8.pdf, { ours: ['Control Seller GmbH', null] });
  say('§XMLDROP-CONTROL C8 state=' + c8.state + ' text="' + c8.text + '"');
  check('C8', 'marks AND data, DISAGREEING (the marked Number cell prints INV-9999, the data says INV-2026-0042): refused naming the mark ("The mark on Number reads ..."), nothing written - the data wins, the mark is not silently dropped', c8.state === 'refused' && /The mark on Number reads "INV-9999", but the invoice data says INV-2026-0042/.test(c8.text) && same(c8.countsBefore, c8.countsAfter), { state: c8.state, text: c8.text });
  }
  if (w('C9')) {
  // C9: a profile with no lines (MINIMUM / BASIC WL) -> the spec's words; C10 a credit note
  var c9 = await dropOne(browser, base, 'control_no_lines.pdf', await CF.controlFile({ noLines: true }), { ours: ['C&W Construction', null] });
  check('C9', 'a profile with no lines (MINIMUM / BASIC WL) -> refused in the spec\'s words "This invoice\'s data has no lines; mark it on the PDF page.", nothing written', c9.state === 'refused' && c9.text === 'This invoice\'s data has no lines; mark it on the PDF page.' && same(c9.countsBefore, c9.countsAfter), { state: c9.state, text: c9.text });
  }
  if (w('C10')) {
  var c10 = await dropOne(browser, base, 'control_credit.pdf', await CF.controlFile({ typeCode: '381' }), { ours: ['C&W Construction', null] });
  check('C10', 'a credit note (type 381) is refused in words, not drafted as an invoice', c10.state === 'refused' && /credit note/.test(c10.text) && same(c10.countsBefore, c10.countsAfter), { state: c10.state, text: c10.text });
  }
  if (w('C11')) {
  // C11: organisation * (no real org): refused before anything is judged, as for a marked page
  var c11 = null; try { c11 = await dropOne(browser, base, 'control_org_star.pdf', f1, { org: 0 }); } catch (e) { c11 = { state: 'login-failed', text: String(e && e.message).slice(0, 120), countsBefore: {}, countsAfter: {} }; }
  check('C11', 'organisation * -> "Choose an organisation at login: a document cannot be filed under *." (legacy: Import Invoice refuses AD_Org_ID 0), nothing written', c11.state === 'refused' && /Choose an organisation at login/.test(c11.text) && same(c11.countsBefore, c11.countsAfter), { state: c11.state, text: c11.text });
  }
  if (w('C12')) {
  // C12: legacy's own rule for a NEW partner in a country that has regions (DE: HasRegion = Y, no default region; ImportInvoice.java:394-403): without the data's region (BT-39) legacy refuses ("Invalid Region") and the twin says so; with it, drafted
  var de = Object.assign({}, inv0, { sellerCountry: 'DE' }), c12 = await dropOne(browser, base, 'control_de_no_region.pdf', await CF.controlFile(de), { ours: ['C&W Construction', null] });
  check('C12a', 'a NEW German partner with no region in the data: legacy\'s own refusal, in its words ("Invalid Region, No BPartner"), the draft not made, nothing half-made (counts equal)', c12.state === 'refused' && /Invalid Region, No BPartner/.test(c12.text) && same(c12.countsBefore, c12.countsAfter), { state: c12.state, text: c12.text, before: c12.countsBefore, after: c12.countsAfter });
  var c12b = await dropOne(browser, base, 'control_de_region.pdf', await CF.controlFile(Object.assign({}, de, { sellerRegion: 'Bayern' })), { ours: ['C&W Construction', null] }), q12 = c12b.draft && c12b.draft.count === 1 ? compare(enc(Object.assign({}, de, { sellerRegion: 'Bayern' })), 'supplier', c12b.draft, c12b.newPartner, c12b.newProducts) : null;
  check('C12b', 'the same partner with BT-39 "Bayern" in the data: drafted, the new partner has country DE, equal to the data', c12b.state === 'drafted' && !!q12 && q12.equalAll && c12b.draft.country === 'DE', { state: c12b.state, text: c12b.text, q: q12 });
  }
  return { c1: c1 };
}

// ═══ E: the corpus on the ERP ═══
async function pool(items, n, fn) { var i = 0, out = new Array(items.length); await Promise.all(Array.from({ length: Math.min(n, items.length) }, async function () { for (;;) { var k = i++; if (k >= items.length) return; out[k] = await fn(items[k], k); } })); return out; }
async function corpusErp(browser, base, N) {
  var withData = N.withData.filter(function (r) { return !NAME || r.name.indexOf(NAME) >= 0; }); if (LIMIT) withData = withData.slice(0, LIMIT);
  var okFiles = withData.filter(function (r) { return r.outcome === 'OK'; }), refFiles = withData.filter(function (r) { return r.outcome !== 'OK'; }), short = function (n) { return n.replace(/^library\/src\/test\/resources\//, ''); };
  var R = { drafted: {}, refused: {}, equalData: {}, equalAll: {}, taxDiffers: {}, diffs: {}, reasons: {}, agree: { ok: 0, of: 0 }, bad: [] };
  // 1. the files the data's own verdict refuses: dropped on ONE fresh ERP each (the refusal comes before the side, so no org setup): the page's words must be the node judgement's words, the books unchanged
  var skip = (process.env.XD_SKIP || '').split(',');   // development only: XD_SKIP=refusals,neither leaves those phases out (their claims are then absent, never PASS)
  say('§XMLDROP-PHASE refusals-by-data files=' + refFiles.length);
  await pool(skip.indexOf('refusals') >= 0 ? [] : refFiles, PAR, async function (r) {
    var o = await dropOne(browser, base, 'f.pdf', r.bytes, { ours: null }), want = r.find.error ? 'The invoice data inside this PDF could not be read' : r.judge.words, ok = o.state === 'refused' && o.text.indexOf(want) >= 0 && same(o.countsBefore, o.countsAfter);
    R.agree.of++; if (ok) R.agree.ok++; else R.bad.push({ file: short(r.name), state: o.state, text: o.text, want: want });
    var k = o.state === 'refused' ? wordsClass(o.text).replace(/^Not filed: /, '').slice(0, 90) : 'NOT-REFUSED:' + o.state; R.reasons[k] = (R.reasons[k] || 0) + 1;
    say('§XMLDROP-FILE ' + short(r.name) + ' data=' + r.inv.syntax + ':' + r.inv.typeCode + ' node=' + r.outcome + ' state=' + o.state + ' agree=' + ok + ' text=' + J(o.text.slice(0, 170)));
  });
  if (skip.indexOf('refusals') < 0) check('E:refusals-agree', 'every file the data\'s own judgement refuses (' + refFiles.length + ') is REFUSED by the page with the same words and nothing written (counts equal before / after)', refFiles.length === 0 ? true : R.agree.ok === R.agree.of, R.bad.slice(0, 4));
  if (skip.indexOf('refusals') < 0 && !refFiles.length) inconclusive('E:refusals-agree', 'no file was refused by the data\'s own arithmetic');
  // 2. each OK file, as it is (neither side is ours): refused by the side rule in the spec's words
  say('§XMLDROP-PHASE side-neither files=' + okFiles.length);
  var nei = await pool(skip.indexOf('neither') >= 0 ? [] : okFiles, PAR, async function (r) { var o = await dropOne(browser, base, 'f.pdf', r.bytes, {}); return { r: r, o: o }; }), neiOk = 0, neiBad = [];
  nei.forEach(function (x) { var want = 'This invoice is between ' + x.r.inv.seller.name + ' and ' + x.r.inv.buyer.name + '; neither is GardenWorld (HQ).', ok = x.o.state === 'refused' && x.o.text.indexOf(want) >= 0 && same(x.o.countsBefore, x.o.countsAfter); if (ok) neiOk++; else neiBad.push({ file: short(x.r.name), state: x.o.state, text: x.o.text.slice(0, 200) }); });
  say('§XMLDROP-SIDE-NEITHER files=' + okFiles.length + ' refusedWithTheSpecWords=' + neiOk);
  if (skip.indexOf('neither') < 0) check('E:side-neither', 'each file with sound data, dropped on the demo org as it is (neither party is "GardenWorld (HQ)"), is refused with "This invoice is between <seller> and <buyer>; neither is GardenWorld (HQ)." and nothing written (' + okFiles.length + ' files)', okFiles.length > 0 && neiOk === okFiles.length, neiBad.slice(0, 4));
  // 3. each OK file with OUR ORG set to the side asked: drafted, or refused by the books / Import Invoice. "as-is" = the counterparty is new to the books (legacy's own rule: a NEW partner in a country that has regions needs one, "Invalid Region");
  //    "known-partner" = the files refused for that reason again, the partner made first through the ERP's own door by a made file (country FR), then the real file dropped.
  SIDES.forEach(function (s) { R.drafted[s] = 0; R.refused[s] = 0; R.equalData[s] = 0; R.equalAll[s] = 0; R.taxDiffers[s] = 0; R.seeded = R.seeded || {}; R.seeded[s] = 0; });
  var jobs = []; SIDES.forEach(function (s) { okFiles.forEach(function (r) { jobs.push({ side: s, r: r, pass: 'as-is' }); }); });
  say('§XMLDROP-PHASE drafts sides=' + SIDES.join(',') + ' jobs=' + jobs.length + ' parallel=' + PAR);
  var inv = [], redo = [];
  var one = async function (j) {
    var sideKey = j.side === 'purchase' ? 'supplier' : 'customer', party = j.side === 'purchase' ? j.r.inv.buyer : j.r.inv.seller, other = j.side === 'purchase' ? j.r.inv.seller : j.r.inv.buyer, o, seed = null;
    if (j.pass === 'known-partner') {
      var key = DX.partnerKey(other), vat = key !== other.name ? key : null, sb = { number: 'SEED-0001', currency: 'USD' };
      seed = await CF.controlFile(j.side === 'purchase' ? Object.assign(sb, { buyer: party.name, seller: other.name, sellerVat: vat, sellerCountry: 'FR' }) : Object.assign(sb, { seller: party.name, buyer: other.name, buyerVat: vat, buyerCountry: 'FR' }));
    }
    try { o = await dropOne(browser, base, 'f.pdf', j.r.bytes, { ours: ours(party), seed: seed }); } catch (e) { o = { state: 'crashed', text: String(e && e.message).slice(0, 160), asked: [] }; }
    var line = '§XMLDROP-FILE ' + short(j.r.name) + ' side=' + j.side + ' pass=' + j.pass + ' state=' + o.state;
    if (o.state === 'drafted' && o.draft && o.draft.count === 1) {
      R.drafted[j.side]++; if (j.pass !== 'as-is') R.seeded[j.side]++; var c = compare(j.r.inv, sideKey, o.draft, o.newPartner, o.newProducts); if (c.equalData) R.equalData[j.side]++; if (c.equalAll) R.equalAll[j.side]++; if (!c.taxSame) R.taxDiffers[j.side]++;
      c.diffs.forEach(function (d) { R.diffs[d.field] = (R.diffs[d.field] || 0) + 1; });
      var okInv = o.draft.docstatus === 'IP' && o.draft.posted === 'N' && o.draft.processed !== 'Y' && o.draft.fact === 0 && / attached=true /.test(o.draftLine || '') && / kind=pdf-data/.test(o.draftLine || ''); inv.push({ file: short(j.r.name), side: j.side, ok: okInv, draft: okInv ? null : o.draft, line: okInv ? null : o.draftLine });
      line += ' equalData=' + c.equalData + ' taxSame=' + c.taxSame + ' judged=' + c.judged + ' differ=' + J(dnames(c)) + ' newPartner=' + o.newPartner + ' newProducts=' + (o.newProducts || []).length + ' asked=' + o.asked.length + (c.taxSame ? '' : ' books=' + o.draft.grandtotal + ' data=' + j.r.inv.grand);
    } else if (j.pass === 'as-is' && /Invalid Region/.test(o.text || '')) { redo.push(j); line += ' text=' + J(o.text) + ' (retried below with the partner already in the books)'; R.reasons[j.side + ': ' + wordsClass(o.text).replace(/^Not filed: /, '')] = (R.reasons[j.side + ': ' + wordsClass(o.text).replace(/^Not filed: /, '')] || 0) + 1; }
    else {
      R.refused[j.side]++; var k = o.state === 'drafted' ? 'DRAFTED-BUT-NO-ONE-DRAFT' : wordsClass(o.text).replace(/^Not filed: /, '').replace(/^[^:]*: /, '').slice(0, 100); R.reasons[j.side + (j.pass === 'as-is' ? '' : '/known-partner') + ': ' + k] = (R.reasons[j.side + (j.pass === 'as-is' ? '' : '/known-partner') + ': ' + k] || 0) + 1; line += ' text=' + J((o.text || '').slice(0, 260)) + ' asked=' + J((o.asked || []).map(function (a) { return a.text.slice(0, 120); }));
    }
    say(line);
  };
  await pool(jobs, PAR, one);
  say('§XMLDROP-PHASE known-partner jobs=' + redo.length + ' (the as-is drops legacy refused for "Invalid Region")');
  await pool(redo.map(function (j) { return { side: j.side, r: j.r, pass: 'known-partner' }; }), PAR, one);
  var allInvOk = inv.every(function (x) { return x.ok; });
  check('E:draft-invariants', 'every draft is In Progress, Posted N, not Processed, 0 Fact_Acct rows, its file attached, and made from the data (kind=pdf-data) - ' + inv.length + ' drafts', inv.length > 0 && allInvOk, inv.filter(function (x) { return !x.ok; }).slice(0, 3));
  if (!inv.length) inconclusive('E:draft-invariants', 'no draft was made');
  SIDES.forEach(function (s) {
    var dr = R.drafted[s];
    say('§XMLDROP-ERP side=' + s + ' withSoundData=' + okFiles.length + ' drafted=' + dr + ' (of which with the partner made first: ' + R.seeded[s] + ') refusedByBooks=' + R.refused[s] + ' draftEqualsData=' + R.equalData[s] + '/' + dr + ' (every field but the books\' tax total) draftEqualsDataAndTotal=' + R.equalAll[s] + '/' + dr + ' totalDiffersByBooksTax=' + R.taxDiffers[s]);
  });
  say('§XMLDROP-DIFFERING (fields in which a draft differs from its data, counted over all drafts) ' + J(R.diffs));
  say('§XMLDROP-REFUSAL-REASONS ' + J(R.reasons));
  check('E:equals-data', 'every draft equals its data on every field judged except the books\' own tax total (differing fields named above: ' + J(R.diffs) + ')', Object.keys(R.diffs).length === 0 && SIDES.every(function (s) { return R.drafted[s] > 0; }), R.diffs);
  return R;
}

async function main() {
  say('§XMLDROP-LOAD tree=' + ROOT + (BASE ? ' LIVE=' + BASE : ' local') + ' mutant=' + (MUTANT || '-') + ' corpus=' + CORPUS + ' sides=' + SIDES.join(',') + ' puppeteer=' + (puppeteer ? 'yes' : 'NO'));
  var C = null, N = null;
  if (on('node')) { N3(); N4(); N5(); }
  if (on('corpus') || on('node')) { C = corpus(); say('§XMLDROP-CORPUS folder=' + CORPUS + ' onDisk=' + C.onDisk + ' unique=' + C.files.length + ' duplicates=' + C.dup + ' notInManifest=' + C.unknown + ' manifest=' + C.manifest + (C.err ? ' error=' + C.err : '')); N = await N12(C); }
  var browser = null, srv = null, ctl = null, E = null;
  if (puppeteer && (on('control') || on('corpus'))) {
    srv = await serve(); browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, process.env); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });
    try { if (on('control')) ctl = await control(browser, srv.base); if (on('corpus') && !MUTANT) E = await corpusErp(browser, srv.base, N); } finally { await browser.close(); srv.srv.close(); }
    say('§XMLDROP-NET requestsToOtherHosts=' + NET.external.length + (NET.external.length ? ' ' + J(NET.external.slice(0, 5)) : '') + (ACTIVE ? ' mutantApplied=' + NET.mutantApplied : ''));
  }
  if (ACTIVE && NET.mutantApplied !== 1) say('§XMLDROP-MUTANT-NOT-APPLIED ' + ACTIVE.name);
  var v;
  if (!CHECKS.judged || (N && !N.withData.length)) v = 'INCONCLUSIVE'; else if (CHECKS.failed) v = 'FAIL'; else if (!browser || INCONC.length) v = 'PASS-PARTIAL'; else v = 'PASS';
  say('§XMLDROP-VERDICT ' + v + ' judged=' + CHECKS.judged + ' failed=' + CHECKS.failed + (FAILED.length ? ' failedKeys=' + FAILED.join(',') : '') + (INCONC.length ? ' inconclusive=' + INCONC.join(',') : '') + (!browser ? ' (the ERP half was not run)' : ''));
  return v;
}
// ═══ the mutant sweep: each child run serves a rewritten file; the claim the mutant names must print FAIL, and nothing may throw ═══
async function sweep() {
  var killed = 0, ran = 0;
  for (var i = 0; i < MUT.length; i++) {
    var m = MUT[i], env = Object.assign({}, process.env, { XD_MUTANT: m.name, XD_ONLY: 'control', XD_CASES: m.kills, XD_MUTANTS: '' });
    var r = cp.spawnSync(process.execPath, [__filename], { env: env, encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 }), out = r.stdout || '';
    var applied = !/§XMLDROP-MUTANT-NOT-APPLIED/.test(out), hit = new RegExp('§XMLDROP-CHECK key=' + m.kills + ' FAIL').test(out), crashed = /§XMLDROP-CRASH/.test(out) || (r.status !== 0 && r.status !== 1);
    ran++; if (hit && applied && !crashed) killed++;
    say('§XMLDROP-MUTANT ' + m.name + ' kills=' + m.kills + ' applied=' + applied + ' ' + (crashed ? 'CRASHED' : (hit ? 'KILLED' : 'SURVIVED')));
  }
  say('§XMLDROP-MUTANTS killed=' + killed + '/' + ran);
  return { killed: killed, ran: ran };
}
// run as a script: the whole witness; required (pdf/tests/witness_pdf_organise.js, SHEET_FRONT_DOOR 41.1): only the pieces that drop ONE file on a fresh ERP and compare the draft with the data
if (require.main !== module) { module.exports = { serve: serve, dropOne: dropOne, compare: compare, ours: ours, corpus: corpus, dataOf: dataOf, readDraft: readDraft, NET: NET }; } else
main().then(async function (v) {
  var sw = null;
  if (process.env.XD_MUTANTS === '1' && !MUTANT && !BASE && puppeteer) sw = await sweep();
  if (sw && sw.killed !== sw.ran) { say('§XMLDROP-VERDICT FAIL mutants-survived=' + (sw.ran - sw.killed)); process.exit(1); }
  process.exit(v === 'FAIL' ? 1 : 0);
}).catch(function (e) { say('§XMLDROP-CRASH ' + (e && e.stack || e)); process.exit(2); });
