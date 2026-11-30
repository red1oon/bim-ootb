#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-MYINVOIS (bim-compiler prompts/SHEET_FRONT_DOOR.md §48.3: a MyInvois file - UBL 2.1 XML, LHDN's JSON form, or the SDK's Get Document answer - DROPPED on the ERP drafts like a PDF's embedded data). READ THE LOG after every run:
//   every verdict is a §MYINV line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged; PASS-PARTIAL when the SDK samples were not on disk or the ERP half did not run. A mutant that THROWS is CRASHED, not killed.
// THE ISSUES THIS PROVES OR DISPROVES (each claim names its own):
//   (a) before §48.3 (measured on 662a2604): the 22 SDK XML samples all stopped at BR-25 (MyInvois names an item in Item/Description), the 22 JSON were "not XML", no party had a tax id, no line a tax, a bare file was "not marked" - N2, N3, C1, C2
//   (b) the JSON form is read by the SAME reader as the XML (one tree, one parseUBL): XML == JSON field by field on LHDN's own 22 pairs, every difference found in the SOURCE text itself (the samples differ, e.g. "XML-INV12345" / "JSON-INV12345") - N3
//   (c) LHDN's document types: only 01 / 11 are drafted; credit / debit / refund notes refused by LHDN's own name - N4, C5
//   (d) the SDK samples are structure samples whose sums do not hold: they are refused in the data's own words, never drafted (C6), except the one whose sums hold (Consolidated), which drafts and equals its data (C8)
//   (e) a Get Document answer carries the UUID, status and validation link into the drop's words and the attachment's note; a status other than Valid is refused - N7, C3, C4
//   (f) a 3-letter country (MYS) is staged as the books' own 2-letter code (C_Country.ISOCountryCodeAlpha3), and a breakdown by tax TYPE with no rate (LHDN's) still keeps the tax printed on a supplier invoice (§42) - C1
// THE SAMPLES: LHDN's 44 SDK samples (sdk.myinvois.hasil.gov.my/sample/) are "Copyright 2024 - Lembaga Hasil Dalam Negeri Malaysia" with no licence to redistribute: NOT committed. erp/tests/myinvois_sdk_manifest.json lists each URL + sha256
//   and the one command that downloads them; MI_SDK=<folder> (default /tmp/myinvois_sdk) holds them. This witness makes no network request of its own. UNTRUSTED data, read only.
// THE MADE FILES (said so): erp/tests/myinvois_fixture.js - LHDN's shape, sums that hold, invented names / TINs.
// CLAIMS: N1 samples by sha256 · N2 every sample read · N3 XML == JSON per pair · N4 the type table · N5 the verdict count by rule · N6 one reader · N7 the Get Document answer, pure
//   C1 made XML, supplier invoice, our org = buyer by NAME: drafted In Progress, nothing posted, attached, new partner country MY, equal to the data on EVERY field incl. tax (books given an 8 % tax + a MYR purchase price list through their own save paths)
//   C2 the same as JSON, our org = buyer by TIN ALONE: the same draft · C3 the Get Document answer: drafted, the words and the attachment note carry the UUID and the link · C4 status Cancelled: refused, nothing written
//   C5 a credit note (02): refused by LHDN's name, nothing written · C6 an SDK sample whose sums fail: refused in the data's own words, nothing written · C7 a text file / a non-invoice XML: refused as before / in words · C8 the SDK Consolidated sample: drafted, equal
// MUTANTS (MI_MUTANTS=1): MM1 Description not read · MM2 JSON not read · MM3 TIN not read · MM4 MyInvois types not refused · MM5 alpha-3 not mapped · MM6 Cancelled drafted · MM7 the bare-file route off · MM8 the rate-less breakdown not matched
// LIVE: MI_BASE=<site url> (no mutants). Command: env -u DBUS_SESSION_BUS_ADDRESS node erp/tests/witness_myinvois.js | tee logs/myinvois_$(date +%s).log    (MI_ONLY=node,control  MI_CASES=C1,C2)
'use strict';
if (process.env.MI_BASE) process.env.XD_BASE = process.env.MI_BASE;   // the shared harness serves the live site instead of this tree
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var H = require('./witness_xml_drop.js');   // the ONE harness that drops a file on a fresh ERP and compares the draft with the data (it silences console.log: this witness writes to stdout itself)
var ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), PDFD = path.join(ROOT, 'pdf');
var IX = require(path.join(PDFD, 'invoice_xml.js')), DX = require(path.join(PDFD, 'door_xml.js')), SD = require(path.join(ERP, 'sheet_door.js')), F = require('./myinvois_fixture.js');
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(require('os').homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var SDK = process.env.MI_SDK || '/tmp/myinvois_sdk', MUTANT = process.env.MI_MUTANT || '', BASE = process.env.MI_BASE || '';
var ONLY = (process.env.MI_ONLY || '').split(',').filter(Boolean), on = function (p) { return !ONLY.length || ONLY.indexOf(p) >= 0; };
var CASES = process.env.MI_CASES ? process.env.MI_CASES.split(',') : null, want = function (k) { return !CASES || CASES.indexOf(k) >= 0; };
function say(s) { process.stdout.write(s + '\n'); }
var J = JSON.stringify, CHECKS = { judged: 0, failed: 0 }, FAILED = [], INCONC = [];
function check(key, rule, ok, info) { CHECKS.judged++; if (!ok) { CHECKS.failed++; FAILED.push(key); } say('  §MYINV-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 1200))); }
function inconclusive(key, why) { INCONC.push(key); say('  §MYINV-CHECK key=' + key + ' INCONCLUSIVE why="' + why + '"'); }
var same = function (a, b) { return J(a) === J(b); };

var MUT = [
  { name: 'MM1-description-not-read', kills: 'C1', file: 'pdf/invoice_xml.js', edits: [["name: tx(kid(it, 'Name')) || tx(kid(it, 'Description')),", "name: tx(kid(it, 'Name')),"]] },
  { name: 'MM2-json-not-read', kills: 'C2', file: 'pdf/invoice_xml.js', edits: [["if (/^\\uFEFF?\\s*[{]/.test(s)) return parseJson(s);", '']] },
  { name: 'MM3-tin-not-read', kills: 'C2', file: 'pdf/invoice_xml.js', edits: [[".concat(pid('TIN').map(function (id) { return { scheme: 'TIN', id: id }; }))", '']] },
  { name: 'MM4-myinvois-types-not-refused', kills: 'C5', file: 'pdf/door_xml.js', edits: [["if (inv.scheme === 'MyInvois' && ['01', '11']", "if (false && ['01', '11']"]] },
  { name: 'MM5-alpha3-not-mapped', kills: 'C1', file: 'erp/overlay/door_drop.js', edits: [['if (P0 && /^[A-Za-z]{3}$/.test(', 'if (false && /^[A-Za-z]{3}$/.test(']] },
  { name: 'MM6-cancelled-drafted', kills: 'C4', file: 'pdf/door_xml.js', edits: [['if (inv.myinvois && inv.myinvois.status &&', 'if (false &&']] },
  { name: 'MM7-bare-route-off', kills: 'C1', file: 'erp/overlay/door_drop.js', edits: [['else if (!zip && isText(bytes)) {', 'else if (false) {']] },
  { name: 'MM8-rateless-breakdown-not-matched', kills: 'C1', file: 'pdf/door_xml.js', edits: [['if (byCat.length === 1) hits = byCat;', '']] }
];

// ═══ the samples (on disk only; the manifest says how to download them) ═══
function samples() {
  var man = JSON.parse(fs.readFileSync(path.join(__dirname, 'myinvois_sdk_manifest.json'), 'utf8')), out = [], missing = 0, wrong = 0;
  man.files.forEach(function (f) {
    var p = path.join(SDK, f.name); if (!fs.existsSync(p)) { missing++; return; }
    var b = fs.readFileSync(p), h = crypto.createHash('sha256').update(b).digest('hex'); if (h !== f.sha256) { wrong++; return; }
    out.push({ name: f.name, text: b.toString('utf8') });
  });
  return { files: out, missing: missing, wrong: wrong, manifest: man.files.length };
}
// a parsed invoice flattened to path -> value (figures compared as decimals: the JSON samples write 6 where the XML writes 6.00)
function flat(o, pre, acc) { acc = acc || {}; if (o == null || typeof o !== 'object') { acc[pre] = o; return acc; } Object.keys(o).forEach(function (k) { flat(o[k], pre ? pre + '.' + k : k, acc); }); return acc; }
function valEq(a, b) { if (a === b) return true; var num = /^[+-]?\d+(\.\d+)?$/; return a != null && b != null && num.test(String(a)) && num.test(String(b)) && SD.decEq(SD.dec(String(a)), SD.dec(String(b))); }

function N(S) {
  check('N1', 'the SDK samples on disk are the manifest\'s by sha256 (' + S.manifest + '), none changed', S.files.length === S.manifest && S.wrong === 0, { have: S.files.length, missing: S.missing, wrong: S.wrong });
  var parsed = S.files.map(function (f) { return { name: f.name, inv: IX.parse(f.text), text: f.text }; });
  var unread = parsed.filter(function (p) { return p.inv.error; });
  check('N2', 'every SDK sample is READ by the one reader (XML and JSON): 0 unreadable of ' + parsed.length + ' (baseline 662a2604: 22 JSON "not XML")', parsed.length > 0 && unread.length === 0, unread.map(function (p) { return p.name + ': ' + p.inv.error; }));
  // N3: XML == JSON per pair; a difference counts as the SOURCE's own only when the XML value is in the XML text and the JSON value in the JSON text
  var pairs = 0, equal = 0, diffs = {}, notInSource = [];
  parsed.filter(function (p) { return /\.xml$/.test(p.name); }).forEach(function (x) {
    var j = parsed.filter(function (p) { return p.name === x.name.replace(/\.xml$/, '.json'); })[0]; if (!j || x.inv.error || j.inv.error) return; pairs++;
    var fx = flat(x.inv), fj = flat(j.inv), keys = Object.keys(fx).concat(Object.keys(fj)).filter(function (k, i, a) { return a.indexOf(k) === i; }), d = [];
    keys.forEach(function (k) {
      if (valEq(fx[k], fj[k])) return; d.push(k); var g = k.replace(/\.\d+\./g, '.n.'); diffs[g] = (diffs[g] || 0) + 1;
      var inX = fx[k] == null || x.text.indexOf(String(fx[k])) >= 0, inJ = fj[k] == null || j.text.indexOf(String(fj[k])) >= 0; if (!inX || !inJ) notInSource.push(x.name + ' ' + k + ' xml=' + J(fx[k]) + ' json=' + J(fj[k]));
    });
    if (!d.length) equal++;
    say('§MYINV-PAIR ' + x.name.replace(/\.xml$/, '') + ' fields=' + keys.length + ' differ=' + d.length + (d.length ? ' ' + J(d.slice(0, 8)) : ''));
  });
  say('§MYINV-PAIRS pairs=' + pairs + ' equalEveryField=' + equal + ' differingFields=' + J(diffs));
  check('N3', 'XML and JSON of each of LHDN\'s ' + pairs + ' sample pairs read to the same invoice field by field; every difference is the samples\' own (each value is in its own source text) - none made by the reader', pairs > 0 && pairs * 2 === S.manifest && notInSource.length === 0, notInSource.slice(0, 10));
  // N4 the type table + N5 the verdict count
  var by = {}, typeBad = [];
  parsed.forEach(function (p) {
    if (p.inv.error) return; var v = DX.judge(SD, p.inv), k = v.ok ? 'OK' : v.rule; by[k] = (by[k] || 0) + 1;
    var draftable = p.inv.typeCode === '01' || p.inv.typeCode === '11', named = IX.MYINVOIS_TYPES[p.inv.typeCode];
    if (p.inv.scheme !== 'MyInvois' || (draftable ? v.rule === 'myinvois-type' : !(v.rule === 'myinvois-type' && v.words.indexOf('MyInvois ' + named + ' (type ' + p.inv.typeCode + ')') >= 0))) typeBad.push(p.name + ' type=' + p.inv.typeCode + ' rule=' + v.rule);
  });
  say('§MYINV-VERDICTS samples=' + parsed.length + ' byRule=' + J(by));
  check('N4', 'LHDN\'s type table: every sample is MyInvois; 01 / 11 pass the type rule, 02 / 03 / 04 / 12 / 13 / 14 are refused naming LHDN\'s own document name', parsed.length > 0 && typeBad.length === 0, typeBad);
  check('N5', 'every sample has exactly ONE data verdict; the counts add up to ' + parsed.length, Object.keys(by).reduce(function (n, k) { return n + by[k]; }, 0) === parsed.length && parsed.length > 0, by);
  if (!parsed.length) inconclusive('N2-N5', 'no SDK sample on disk (the manifest names the download command)');
}
function N6() {
  var hits = { xmlTree: [], parseUBL: [], jsonTree: [] }, scan = function (dir) { fs.readdirSync(dir).forEach(function (f) { var p = path.join(dir, f); if (fs.statSync(p).isDirectory()) { if (!/node_modules|^lib$|corpus$/.test(f)) scan(p); } else if (/\.js$/.test(f)) { var t = fs.readFileSync(p, 'utf8'); Object.keys(hits).forEach(function (k) { if (new RegExp('function ' + k + '\\s*\\(').test(t)) hits[k].push(path.relative(ROOT, p)); }); } }); };
  scan(PDFD); scan(ERP);
  check('N6', 'ONE reader: xmlTree, parseUBL and jsonTree are each defined once, in pdf/invoice_xml.js', Object.keys(hits).every(function (k) { return hits[k].length === 1 && hits[k][0] === 'pdf/invoice_xml.js'; }), hits);
}
function N7() {
  var g = IX.parse(F.getDocument(F.CONTROL)), gj = IX.parse(F.getDocument(F.CONTROL, null, 'json')), gc = IX.parse(F.getDocument(F.CONTROL, { status: 'Cancelled' })), x = IX.parse(F.xml(F.CONTROL));
  check('N7:read', 'the SDK\'s Get Document answer: its document (an XML or a JSON string) is the same invoice as the bare file, and uuid / longId / status / dateTimeValidated are kept', !g.error && g.myinvois.uuid === 'F9D425P6DS7D8IU' && g.myinvois.status === 'Valid' && /^LIJAF/.test(g.myinvois.longId) && g.number === x.number && same(g.lines, x.lines) && same(gj.lines, x.lines), { g: g.myinvois, err: g.error });
  var vc = DX.judge(SD, gc);
  check('N7:cancelled', 'status Cancelled -> refused in the spec\'s words', !vc.ok && vc.rule === 'myinvois-status' && vc.words === 'LHDN\'s status of this e-invoice is Cancelled; only a Valid e-invoice is drafted.', vc);
  var bad = IX.parse('{"uuid":"X1","document":"<nothing"}'), other = IX.parse('{"hello":"world"}');
  check('N7:refuse', 'a Get Document answer whose document cannot be read, and JSON that is no MyInvois document, are errors in words (never an empty invoice)', !!bad.error && /could not be read/.test(bad.error) && !!other.error, { bad: bad, other: other });
  var tx = DX.taxFor(SD, x, { taxes: [{ id: 1, name: 'SST', rate: 6, exempt: 'N' }, { id: 2, name: 'Standard', rate: 0, exempt: 'N' }, { id: 3, name: 'Exempt', rate: 0, exempt: 'Y' }, { id: 4, name: 'Service 8', rate: 8, exempt: 'N' }], precision: 2 });
  check('N7:tax', '§48.3 rule 6b: LHDN\'s breakdown by tax TYPE with no rate still keeps the tax (02 at 8 % -> the books\' 8 %, 24.00; E at 0 % -> the books\' exempt 0 %)', tx.ok && tx.lines[0].taxId === 4 && tx.lines[0].taxAmt === '24.00' && tx.lines[1].taxId === 3, tx);
}

// ═══ the ERP side (the shared harness: a fresh ERP per drop, our org set through its own save path) ═══
var enc = function (s) { return new Uint8Array(Buffer.from(s, 'utf8')); };
function asMY(inv) { var c = JSON.parse(JSON.stringify(inv)); ['seller', 'buyer'].forEach(function (k) { if (c[k] && c[k].country === 'MYS') c[k].country = 'MY'; }); return c; }   // the data with the books' 2-letter country, as the overlay stages it (rule 5)
var SETUP = { taxes: [{ name: 'Service Tax 8 %', rate: 8 }], priceLists: [{ name: 'Purchase MYR', currency: 301, so: 'N' }] };   // the demo books hold no 8 % tax and no MYR price list: made through their own save paths (W-XML-DROP's setTaxes / setPriceLists)
var noteOf = function (E) { return E.q("SELECT textmsg AS t FROM ad_attachment WHERE textmsg LIKE '%MyInvois%'", []); };
async function control(browser, base, S) {
  var inv = IX.parse(F.xml(F.CONTROL));
  var drafted = function (o, kind) { return o.state === 'drafted' && o.draft && o.draft.count === 1 && o.draft.docstatus === 'IP' && o.draft.posted === 'N' && o.draft.fact === 0 && / attached=true /.test(o.draftLine || '') && new RegExp(' kind=' + kind).test(o.draftLine || ''); };
  var differ = function (q) { return q ? J(q.diffs.map(function (d) { return d.field; }).concat(q.taxDiffs || [])) : '-'; };
  if (want('C1')) {
    var o1 = await H.dropOne(browser, base, 'myinvois_made.xml', enc(F.xml(F.CONTROL)), Object.assign({ ours: ['C&W Construction', null] }, SETUP)), q1 = o1.draft && o1.draft.count === 1 ? H.compare(asMY(inv), 'supplier', o1.draft, o1.newPartner, o1.newProducts) : null;
    say('§MYINV-CONTROL C1 state=' + o1.state + ' text=' + J(o1.text) + ' draft=' + J(o1.draft) + ' judged=' + (q1 ? q1.judged : 0) + ' differ=' + differ(q1) + ' xml=' + J((o1.opsLines || []).map(function (l) { return l.slice(0, 200); })));
    check('C1', 'a MADE MyInvois XML (2 lines, 8 % service tax + exempt, MYS, TIN) dropped as it is: a supplier invoice drafted In Progress, nothing posted, attached, kind=xml-data, a NEW partner in MY (from MYS), equal to the data on EVERY field incl. the tax per type and the grand total 361.50, and the words say the file carries no UUID',
      drafted(o1, 'xml-data') && !!q1 && q1.equalAll && o1.draft.country === 'MY' && o1.newPartner && /does not carry its MyInvois UUID/.test(o1.text), { state: o1.state, text: o1.text, q: q1, draft: o1.draft, line: o1.draftLine });
  }
  if (want('C2')) {
    var o2 = await H.dropOne(browser, base, 'myinvois_made.json', enc(F.json(F.CONTROL)), Object.assign({ ours: ['HQ', 'C99000000002'] }, SETUP)), q2 = o2.draft && o2.draft.count === 1 ? H.compare(asMY(inv), 'supplier', o2.draft, o2.newPartner, o2.newProducts) : null;
    say('§MYINV-CONTROL C2 state=' + o2.state + ' text=' + J(o2.text) + ' judged=' + (q2 ? q2.judged : 0) + ' differ=' + differ(q2) + ' side=' + J((o2.opsLines || []).filter(function (l) { return /XML-SIDE/.test(l); })));
    check('C2', 'the SAME invoice in LHDN\'s JSON form, our org the buyer by its TIN ALONE (the org is named HQ): the same supplier draft, kind=json-data, equal on every field', drafted(o2, 'json-data') && !!q2 && q2.equalAll && (o2.opsLines || []).some(function (l) { return /XML-SIDE .* by="tax id"/.test(l); }), { state: o2.state, text: o2.text, q: q2 });
  }
  if (want('C3')) {
    var link = 'https://myinvois.hasil.gov.my/F9D425P6DS7D8IU/share/LIJAF97HJJKH8298KHADH09908570FDKK9S2LSIUHB377373';
    var o3 = await H.dropOne(browser, base, 'myinvois_document.json', enc(F.getDocument(F.CONTROL)), Object.assign({ ours: ['C&W Construction', null], after: noteOf }, SETUP));
    say('§MYINV-CONTROL C3 state=' + o3.state + ' text=' + J(o3.text) + ' notes=' + J(o3.after));
    check('C3', 'the SDK\'s Get Document answer dropped: drafted; the drop\'s words AND the attachment\'s text note carry the UUID F9D425P6DS7D8IU, status Valid and the validation link ' + link, drafted(o3, 'json-data') && o3.text.indexOf('UUID F9D425P6DS7D8IU, status Valid') >= 0 && o3.text.indexOf(link) >= 0 && (o3.after || []).some(function (r) { return String(r.t).indexOf('F9D425P6DS7D8IU') >= 0 && String(r.t).indexOf(link) >= 0; }) && / myinvois=F9D425P6DS7D8IU/.test(o3.draftLine || ''), { state: o3.state, text: o3.text, after: o3.after, line: o3.draftLine });
  }
  if (want('C4')) {
    var o4 = await H.dropOne(browser, base, 'myinvois_cancelled.json', enc(F.getDocument(F.CONTROL, { status: 'Cancelled', cancelDateTime: '2026-11-21T01:00:00Z' })), Object.assign({ ours: ['C&W Construction', null] }, SETUP));
    say('§MYINV-CONTROL C4 state=' + o4.state + ' text=' + J(o4.text));
    check('C4', 'a Get Document answer with status Cancelled: refused "LHDN\'s status of this e-invoice is Cancelled; only a Valid e-invoice is drafted.", nothing written', o4.state === 'refused' && o4.text.indexOf('LHDN\'s status of this e-invoice is Cancelled; only a Valid e-invoice is drafted.') >= 0 && same(o4.countsBefore, o4.countsAfter), { state: o4.state, text: o4.text });
  }
  if (want('C5')) {
    var cn = Object.assign({}, F.CONTROL, { type: '02', number: 'MI-CN-0001' }), o5 = await H.dropOne(browser, base, 'myinvois_credit.xml', enc(F.xml(cn)), Object.assign({ ours: ['C&W Construction', null] }, SETUP));
    say('§MYINV-CONTROL C5 state=' + o5.state + ' text=' + J(o5.text));
    check('C5', 'a MyInvois Credit Note (type 02) whose sums hold: refused naming LHDN\'s own name, nothing written', o5.state === 'refused' && o5.text.indexOf('This is a MyInvois Credit Note (type 02); the ERP drafts invoices from data, not credit notes, debit notes or refund notes.') >= 0 && same(o5.countsBefore, o5.countsAfter), { state: o5.state, text: o5.text });
  }
  var sample = function (n) { return (S.files.filter(function (f) { return f.name === n; })[0] || {}).text; };
  if (want('C6')) {
    var t6 = sample('1.1-Invoice-Sample.xml');
    if (!t6) inconclusive('C6', 'the SDK sample 1.1-Invoice-Sample.xml is not on disk');
    else {
      var v6 = DX.judge(SD, IX.parse(t6)), o6 = await H.dropOne(browser, base, '1.1-Invoice-Sample.xml', enc(t6), Object.assign({ ours: ['Buyer\'s Name', null] }, SETUP));
      say('§MYINV-CONTROL C6 state=' + o6.state + ' node=' + v6.rule + ' text=' + J(o6.text));
      check('C6', 'LHDN\'s own 1.1-Invoice-Sample (quantity 1 x 17 is not 1436.50) dropped with our org as its buyer: refused in the data\'s own words (' + v6.rule + '), nothing written', !v6.ok && o6.state === 'refused' && o6.text.indexOf(v6.words) >= 0 && same(o6.countsBefore, o6.countsAfter), { state: o6.state, text: o6.text, want: v6.words });
    }
  }
  if (want('C7')) {
    var o7 = await H.dropOne(browser, base, 'notes.txt', enc('just some words'), {}), o7b = await H.dropOne(browser, base, 'order.xml', enc('<?xml version="1.0"?><Order><ID>1</ID></Order>'), { ours: ['C&W Construction', null] });
    say('§MYINV-CONTROL C7 txt=' + o7.state + ' ' + J(o7.text) + ' xml=' + o7b.state + ' ' + J(o7b.text));
    check('C7', 'a plain text file is "not marked for the ERP yet" as before; an XML that is no invoice is refused saying it is not an invoice the ERP can read as data; nothing written', o7.state === 'refused' && o7.text.indexOf('This file is not marked for the ERP yet.') >= 0 && o7b.state === 'refused' && /not an invoice the ERP can read as data \(XML root <Order>/.test(o7b.text) && same(o7.countsBefore, o7.countsAfter) && same(o7b.countsBefore, o7b.countsAfter), { txt: o7.text, xml: o7b.text });
  }
  if (want('C8')) {
    var t8 = sample('1.1-Invoice-Consolidated-Sample.xml');
    if (!t8) inconclusive('C8', 'the SDK sample 1.1-Invoice-Consolidated-Sample.xml is not on disk');
    else {
      var i8 = IX.parse(t8), o8 = await H.dropOne(browser, base, '1.1-Invoice-Consolidated-Sample.xml', enc(t8), { ours: [i8.buyer.name, null], taxes: [{ name: 'Sales Tax 10 %', rate: 10 }], priceLists: SETUP.priceLists }), q8 = o8.draft && o8.draft.count === 1 ? H.compare(asMY(i8), 'supplier', o8.draft, o8.newPartner, o8.newProducts) : null;
      say('§MYINV-CONTROL C8 state=' + o8.state + ' text=' + J(o8.text) + ' draft=' + J(o8.draft) + ' differ=' + differ(q8));
      check('C8', 'LHDN\'s own 1.1-Invoice-Consolidated-Sample (its sums hold: 10000 + 20000, 10 % sales tax 3000, 33000), our org its buyer, the books given a 10 % tax: drafted from LHDN\'s published file, equal to its data on EVERY field', drafted(o8, 'xml-data') && !!q8 && q8.equalAll && o8.draft.country === 'MY', { state: o8.state, text: o8.text, q: q8 });
    }
  }
}

async function main() {
  say('§MYINV-LOAD tree=' + ROOT + (BASE ? ' LIVE=' + BASE : ' local') + ' mutant=' + (MUTANT || '-') + ' sdk=' + SDK + ' puppeteer=' + (puppeteer ? 'yes' : 'NO'));
  var active = MUT.filter(function (m) { return m.name === MUTANT; })[0] || null; if (active) H.setMutant(active);
  var S = samples(); say('§MYINV-SAMPLES manifest=' + S.manifest + ' onDisk=' + S.files.length + ' missing=' + S.missing + ' changed=' + S.wrong);
  if (on('node')) { N(S); N6(); N7(); }
  var browser = null;
  if (puppeteer && on('control')) {
    var srv = await H.serve(); browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, process.env); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });
    try { await control(browser, srv.base, S); } finally { await browser.close(); srv.srv.close(); }
    say('§MYINV-NET requestsToOtherHosts=' + H.NET.external.length + (H.NET.external.length ? ' ' + J(H.NET.external.slice(0, 5)) : '') + (active ? ' mutantApplied=' + H.NET.mutantApplied : ''));
  }
  if (active && H.NET.mutantApplied !== 1) say('§MYINV-MUTANT-NOT-APPLIED ' + active.name);
  var v;
  if (!CHECKS.judged) v = 'INCONCLUSIVE'; else if (CHECKS.failed) v = 'FAIL'; else if (!browser || INCONC.length || S.files.length < S.manifest) v = 'PASS-PARTIAL'; else v = 'PASS';
  say('§MYINV-VERDICT ' + v + ' judged=' + CHECKS.judged + ' failed=' + CHECKS.failed + (FAILED.length ? ' failedKeys=' + FAILED.join(',') : '') + (INCONC.length ? ' inconclusive=' + INCONC.join(',') : '') + (!browser ? ' (the ERP half was not run)' : '') + ' (drafts proved on MADE files and one LHDN sample; no real MyInvois e-invoice was dropped)');
  return v;
}
async function sweep() {
  var killed = 0, ran = 0;
  for (var i = 0; i < MUT.length; i++) {
    var m = MUT[i], env = Object.assign({}, process.env, { MI_MUTANT: m.name, MI_ONLY: 'control', MI_CASES: m.kills, MI_MUTANTS: '' });
    var r = cp.spawnSync(process.execPath, [__filename], { env: env, encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 }), out = r.stdout || '';
    var applied = !/§MYINV-MUTANT-NOT-APPLIED/.test(out), hit = new RegExp('§MYINV-CHECK key=' + m.kills + ' FAIL').test(out), crashed = /§MYINV-CRASH/.test(out) || (r.status !== 0 && r.status !== 1);
    ran++; if (hit && applied && !crashed) killed++;
    say('§MYINV-MUTANT ' + m.name + ' kills=' + m.kills + ' applied=' + applied + ' ' + (crashed ? 'CRASHED' : (hit ? 'KILLED' : 'SURVIVED')));
  }
  say('§MYINV-MUTANTS killed=' + killed + '/' + ran);
  return { killed: killed, ran: ran };
}
main().then(async function (v) {
  var sw = null;
  if (process.env.MI_MUTANTS === '1' && !MUTANT && !BASE && puppeteer) sw = await sweep();
  if (sw && sw.killed !== sw.ran) { say('§MYINV-VERDICT FAIL mutants-survived=' + (sw.ran - sw.killed)); process.exit(1); }
  process.exit(v === 'FAIL' ? 1 : 0);
}).catch(function (e) { say('§MYINV-CRASH ' + (e && e.stack || e)); process.exit(2); });
