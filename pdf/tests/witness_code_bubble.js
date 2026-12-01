#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-CODE-BUBBLE (bim-compiler prompts/SHEET_FRONT_DOOR.md §49 / §49.1: point at ANY code on a PDF page and a bubble says what it holds - the anti-phishing case: see where a code goes
//   BEFORE anything opens). READ THE LOG after every run: every verdict is a §CODEBUB line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged; PASS-PARTIAL when the browser half did not run;
//   a mutant that THROWS is CRASHED, not killed.
// THE ISSUES THIS PROVES OR DISPROVES:
//   (a) the bubble SITS ON the code (a target over the code's own box, on the right page, after a relayout too) - not only in a side list the eye has to find
//   (b) it SAYS what the code holds, for codes that are not invoices: a payment code (read from PayNet's DuitNow V1.5 - its own example, its CRC), a web address (in full, with the facts a phishing
//       link hides: http, a bare IP, a user name before "@", punycode look-alikes), a Wi-Fi join code (password masked), a contact card, plain text; a code no row knows = "does not know" + its raw text
//   (c) it FOLLOWS NOTHING: pointing makes no request and opens no tab; a link is only an <a> that a CLICK opens (rel noopener noreferrer)
//   (d) the general rows cannot change the ERP drop: they never carry the invoice facts its checks read (total / currency / sellerTaxId) and erpCheck() judges nothing for them
// CLAIMS: N1 PayNet example -> facts + CRC (the witness's OWN CRC equals PayNet's printed 343F) · N1b a changed byte -> "check digits do not match", said · N2 MECARD / javascript: -> unknown + raw, no link ·
//   N3 web-address facts (http, IP, user@, punycode read by node's own url.domainToUnicode) · N4 Wi-Fi: ZXing's escaping example, the password flagged secret · N5 general rows carry no invoice fact; erpCheck judges nothing ·
//   B1 each target within TOL px of the drawn code's box, on its page (and again after the window is narrowed) · B2 each bubble's format = the code's kind and its words = decode() of the same bytes ·
//   B3 the unknown code's raw text in the bubble · B4 0 requests while pointing at every target · B5 no tab / navigation by pointing; the link is an <a> with the address, target _blank, noopener noreferrer ·
//   B6 the Wi-Fi password not in the bubble until Show, then shown · B7 a PUBLIC invoice (mustangproject, Apache-2.0) on which jsQR reads an EMPTY "code" out of a drawing: 0 codes said, no target, and the
//   log shows the read was made and REJECTED (not vacuous) - measured 2026-12-01: 7 of 91 public invoices showed such a phantom code before §49.1 ·
//   B8 a single VECTOR-drawn code that jsQR misses at the first render size (two placements found by the FILM 7 build): each is read and gets its target
//   §49.4 (WORK-TO-ZERO): N6 no limit line or words say 'safe' (facts, not a verdict) · B3b the log says `unknown`, never `unknown:unreadable` · B9 a 30-page file: the Codes line counts 'page n of 30' up
//   and the page-1 code's bubble OPENS BEFORE the scan ends, and stays open as the scan ends · B10 FILM 7's letters (text left, code right, no room right of the code): the bubble covers 0 px² of the
//   page's text (runs measured by the witness from what it drew) and not the code · B11 every bubble's title is ONE line, font >= 14 px, the name not cut · B12 a STUB BarcodeDetector (headless has
//   none) with corner points: every code read via BarcodeDetector, jsQR never fetched, each target within one module, the words = decode()
// MUTANTS (CODEBUB_MUTANTS=1; the served file is rewritten, the text must match exactly once, else NOT-APPLIED; the claim named must print FAIL in a child run):
//   M1 the url row removed (B2) · M2 the box not returned (B1) · M3 a link opened on hover (B5) · M4 the password not masked (B6) · M5 the empty / non-square read accepted (B7) · M6 the smaller retry render removed (B8)
//   M7 no early cards (B9) · M8 the old 'right, else left' place (B10) · M9 the old 13 px title that may break (B11) · M10 the detector's corner points ignored (B12)
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_code_bubble.js | tee logs/code_bubble_$(date +%s).log   (CODEBUB_ONLY=node,page  CODEBUB_MUTANTS=1  CODEBUB_URL=<live site>  CODEBUB_TOL=<px, default 2>)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http'), https = require('https'), crypto = require('crypto'), nodeUrl = require('url');
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf');
var BASE = process.env.CODEBUB_URL ? String(process.env.CODEBUB_URL).replace(/\/*$/, '/') : '', MUTANT = process.env.CODEBUB_MUTANT || '', TOL = Number(process.env.CODEBUB_TOL || 2);
var CORPUS = process.env.CODEBUB_CORPUS || path.join(ROOT, 'logs/code_corpus'), TMP = path.join(ROOT, 'logs/codebub_tmp');
var ONLY = (process.env.CODEBUB_ONLY || '').split(',').filter(Boolean), on = function (p) { return !ONLY.length || ONLY.indexOf(p) >= 0; };
var CASES = (process.env.CODEBUB_CASES || '').split(',').filter(Boolean), want = function (k) { return !CASES.length || CASES.indexOf(k) >= 0 || CASES.indexOf(k.replace(/b$/, '')) >= 0; };
var _log = console.log; console.log = function () {}; console.warn = function () {};
function say(s) { _log(s); }
var J = JSON.stringify, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
var CHECKS = { judged: 0, failed: 0 }, FAILED = [], INCONC = [];
function check(key, rule, ok, info) { if (!want(key)) return; CHECKS.judged++; if (!ok) { CHECKS.failed++; FAILED.push(key); } say('  §CODEBUB-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 1400))); }
function inconclusive(key, why) { if (!want(key)) return; INCONC.push(key); say('  §CODEBUB-CHECK key=' + key + ' INCONCLUSIVE why="' + why + '"'); }
var CFm = require(path.join(PDFD, 'code_formats.js')), FX = require(path.join(PDFD, 'tests/code_fixture.js'));
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }

// ═══ the witness's OWN oracles (independent of pdf/code_formats.js) ═══
function tl(id, v) { return id + String(v.length).padStart(2, '0') + v; }   // PayNet V1.5: ID 2 characters, length 2 digits, value
function crcOwn(t) { var c = 0xFFFF; for (var i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (var k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }   // ISO/IEC 13239 poly 1021 init FFFF
// PayNet's "Example 1 (POS, no DIC)", field by field as the example page breaks it down; PayNet prints its CRC as "6304343F"
var PAYNET_EX1_BODY = tl('00', '02') + tl('01', '11') + tl('26', tl('00', 'A0000006150001') + tl('01', '501664') + tl('02', '123456789')) + tl('52', '9999') + tl('53', '458') + tl('54', '10.00') + tl('58', 'MY') + tl('59', 'QRCSDNBHD') + tl('60', 'BANGI') + '6304';
var PAYNET_EX1_CRC = '343F', PAYNET_EX1 = PAYNET_EX1_BODY + PAYNET_EX1_CRC;
var PHISH_URL = 'http://support@192.0.2.10/verify-account', PUNY_URL = 'https://xn--pypal-4ve.example/login', WIFI = 'WIFI:T:WPA;S:Cafe Guest;P:s3cret-pass-9;;', MECARD = 'MECARD:N:Owen,Sean;TEL:12125551212;;';
var VCARD = 'BEGIN:VCARD\r\nVERSION:4.0\r\nFN:Aminah Binti Ali\r\nORG:Contoh Sdn Bhd\r\nTEL:+60312345678\r\nEMAIL:aminah@example.com\r\nEND:VCARD', TEXT = 'Thank you for your order 4711';
// the MADE pages: { payload, kind (the oracle), page (1-based), x, y (points, bottom-left), size (points incl. the 4-module quiet zone), as }
var CODES = [
  { payload: PHISH_URL, kind: 'url', page: 1, x: 50, y: 600, size: 120, as: 'vector' },
  { payload: WIFI, kind: 'wifi', page: 1, x: 235, y: 600, size: 120, as: 'image' },
  { payload: PAYNET_EX1, kind: 'emvco', page: 1, x: 420, y: 600, size: 130, as: 'vector' },
  { payload: VCARD, kind: 'vcard', page: 1, x: 50, y: 380, size: 140, as: 'image' },
  { payload: TEXT, kind: 'text', page: 1, x: 235, y: 380, size: 120, as: 'vector' },
  { payload: MECARD, kind: 'unknown', page: 1, x: 420, y: 380, size: 130, as: 'vector' },
  { payload: PUNY_URL, kind: 'url', page: 2, x: 200, y: 500, size: 130, as: 'vector' }
];

// ═══ node claims ═══
function nodeClaims() {
  var d = CFm.decode(PAYNET_EX1), f = d.facts || {};
  check('N1', 'PayNet DuitNow V1.5 Example 1 -> payment row: merchant QRCSDNBHD, city BANGI, country MY, MYR 10.00, DuitNow account (acquirer 501664, QR id 123456789), static; the witness\'s OWN CRC of the body = PayNet\'s printed 343F and the row says the check digits match',
    crcOwn(PAYNET_EX1_BODY) === PAYNET_EX1_CRC && d.id === 'emvco' && d.ok && f.merchantName === 'QRCSDNBHD' && f.city === 'BANGI' && f.country === 'MY' && f.ccy === 'MYR' && f.amount === '10.00' && f.crcOk === true && /^static/.test(f.initiation) && f.accounts.length === 1 && /DuitNow/.test(f.accounts[0].name) && J(f.accounts[0].fields) === J([['acquirer', '501664'], ['QR id', '123456789']]) && !d.notes.length, { ownCrc: crcOwn(PAYNET_EX1_BODY), d: d });
  var bad = CFm.decode(PAYNET_EX1.replace('10.00', '90.00'));
  check('N1b', 'the same code with its amount changed (10.00 -> 90.00) is still READ, and the check-digit mismatch is SAID (a doctored payment code)', bad.id === 'emvco' && bad.facts.crcOk === false && bad.notes.length === 1 && /do not match its content/.test(bad.notes[0]) && bad.rows.some(function (r) { return r[0] === 'check digits' && /DO NOT match/.test(r[1]); }), bad);
  var m = CFm.decode(MECARD), js = CFm.decode('javascript:alert(document.cookie)');
  check('N2', 'a MECARD (no row: its publisher\'s page is gone) and a javascript: code are "a code this page does not know" with the raw text kept whole, and nothing to open', m.id === 'unknown' && m.raw === MECARD && !m.opens.length && !m.links.length && js.id === 'unknown' && js.raw === 'javascript:alert(document.cookie)' && !js.opens.length && /does not know/.test(js.words), { m: m, js: js });
  var p = CFm.decode(PHISH_URL), pu = CFm.decode(PUNY_URL), reads = nodeUrl.domainToUnicode('xn--pypal-4ve.example');
  check('N3', 'a web address is shown IN FULL with the facts a phishing link hides, as facts not verdicts: http (unencrypted), a bare IP host, a user name before "@" and the real host; a punycode host and how it READS (node\'s own url.domainToUnicode = "' + reads + '")',
    p.id === 'url' && p.facts.address === PHISH_URL && p.facts.host === '192.0.2.10' && p.notes.some(function (n) { return /http, not https/.test(n); }) && p.notes.some(function (n) { return /bare IP number \(192\.0\.2\.10\)/.test(n); }) && p.notes.some(function (n) { return /user name before "@" \("support"\); the site it really goes to is 192\.0\.2\.10/.test(n); }) &&
    pu.id === 'url' && pu.facts.hostReads === reads && reads !== 'xn--pypal-4ve.example' && pu.notes.some(function (n) { return n.indexOf('reads "' + reads + '"') >= 0; }) && !/\b(safe|unsafe|valid|phishing)\b/i.test(p.words + p.notes.join(' ')), { p: p, pu: pu, reads: reads });
  var w = CFm.decode(WIFI), z = CFm.decode('WIFI:S:\\"foo\\;bar\\\\baz\\";;');
  check('N4', 'Wi-Fi join code: network / security / password read, the password flagged SECRET and "(hidden)" in the words; ZXing\'s own escaping example WIFI:S:\\"foo\\;bar\\\\baz\\";; reads the network "foo;bar\\baz" in quotes', w.id === 'wifi' && w.facts.ssid === 'Cafe Guest' && w.facts.auth === 'WPA' && w.facts.password === 's3cret-pass-9' && w.rows.some(function (r) { return r[0] === 'password' && r[2] === true; }) && w.words.indexOf('s3cret') < 0 && /password \(hidden\)/.test(w.words) && z.facts.ssid === '"foo;bar\\baz"', { w: w, z: z.facts });
  var gen = [PAYNET_EX1, PHISH_URL, WIFI, VCARD, TEXT, 'mailto:a@example.com?subject=Hi', 'tel:+60312345678', 'sms:+60123456789?body=hello', 'geo:3.139,101.6869'].map(function (x) { return CFm.decode(x); });
  var inv = { grand: '10.00', due: '10.00', currency: 'MYR', seller: { taxIds: [{ id: 'C1234567890' }] } };
  check('N5', 'the general rows cannot change the ERP drop: none carries total / currency / sellerTaxId, none has a check list, and erpCheck() against an invoice judges nothing for any of them', gen.every(function (g) { var e = CFm.erpCheck(g, inv); return g.ok && !g.check && !('total' in g.facts) && !('currency' in g.facts) && !('sellerTaxId' in g.facts) && !e.checked.length && !e.contradicts.length; }), gen.map(function (g) { return [g.id, g.ok, Object.keys(g.facts), CFm.erpCheck(g, inv)]; }));
  var all = gen.concat([CFm.decode(MECARD), CFm.decode(PUNY_URL), CFm.decode('javascript:alert(1)')]), safeSaid = all.filter(function (g) { return /\b(safe|unsafe)\b/i.test((g.limits || '') + ' ' + g.words + ' ' + (g.notes || []).join(' ')); });
  var opensNothing = all.filter(function (g) { return ['url', 'mailto', 'tel', 'sms', 'geo', 'unknown'].indexOf(g.id) >= 0; }).every(function (g) { return /open/i.test(g.limits || ''); });
  check('N6', 'no limit line, words or note of ' + all.length + ' decoded codes (every general row + unknown) says "safe" / "unsafe" - the bubble states facts, not a verdict - and every web / mail / phone / map / unknown limit still says nothing is opened by pointing', !safeSaid.length && opensNothing, { safeSaid: safeSaid.map(function (g) { return [g.id, g.limits]; }), opensNothing: opensNothing });
}

// ═══ §49.4 helpers: the made codes' targets matched to their symbol boxes; a page opened with its § lines captured ═══
function matchCodes(ts) {
  return CODES.map(function (c) {
    var sb = symbolBox(c), best = null, bd = 1e9;
    ts.filter(function (t) { return t.page === c.page; }).forEach(function (t) { var dx = t.x - sb.x * t.pw, dy = t.y - sb.y * t.ph, d2 = Math.abs(dx) + Math.abs(dy); if (d2 < bd) { bd = d2; best = t; } });
    if (!best) return { kind: c.kind, page: c.page, t: null };
    var exp = { x: sb.x * best.pw, y: sb.y * best.ph, w: sb.w * best.pw, h: sb.h * best.ph }, err = Math.max(Math.abs(best.x - exp.x), Math.abs(best.y - exp.y), Math.abs(best.x + best.w - exp.x - exp.w), Math.abs(best.y + best.h - exp.y - exp.h));
    return { kind: c.kind, page: c.page, t: best, exp: exp, errPx: Math.round(err * 100) / 100, modulePx: Math.round(sb.module * best.pw * 100) / 100 };
  });
}
function targetsIn(pg) { return pg.evaluate(function () { return Array.from(document.querySelectorAll('.codehit')).map(function (t) { var r = t.getBoundingClientRect(), pgEl = t.closest('.pg'), pr = pgEl.getBoundingClientRect(); return { i: Number(t.dataset.i), format: t.dataset.format, page: Number(pgEl.dataset.p), x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height, pw: pr.width, ph: pr.height }; }); }); }
async function openPage(browser, base, o) {
  o = o || {}; var ctx = await browser.createBrowserContext(), pg = await ctx.newPage(); pg.__log = []; pg.__req = [];
  pg.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) pg.__log.push(t); }); pg.on('pageerror', function (e) { pg.__log.push('§PAGEERROR ' + e.message); }); pg.on('request', function (r) { pg.__req.push(r.url()); });
  if (o.viewport) await pg.setViewport(o.viewport);
  if (o.stub) await pg.evaluateOnNewDocument(function (pages) {   // a STUB BarcodeDetector: call k answers page k's codes, corners scaled to the canvas it is handed (headless Chromium has no real one)
    var k = 0; window.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code']; } async detect(cv) { var list = pages[k++] || []; return list.map(function (c) { var X = function (f) { return f * cv.width; }, Y = function (f) { return f * cv.height; }; return { rawValue: c.raw, cornerPoints: [{ x: X(c.x), y: Y(c.y) }, { x: X(c.x + c.w), y: Y(c.y) }, { x: X(c.x + c.w), y: Y(c.y + c.h) }, { x: X(c.x), y: Y(c.y + c.h) }] }; }); } };
  }, o.stub);
  else await pg.evaluateOnNewDocument(function () { window.__noDetector = true; });
  await pg.goto(base + 'pdf/index.html', { waitUntil: 'load', timeout: 120000 }); await sleep(300);
  if (o.bytes) { fs.mkdirSync(TMP, { recursive: true }); var file = path.join(TMP, o.name || 'made.pdf'); fs.writeFileSync(file, Buffer.from(o.bytes)); await (await pg.$('#file')).uploadFile(file); }
  return { ctx: ctx, pg: pg };
}
async function bubbleOf(pg, i) {   // point at target i with the mouse; the bubble's words (from its § line) and its box
  await pg.evaluate(function (i) { document.querySelector('.codehit[data-i="' + i + '"]').scrollIntoView({ block: 'center' }); }, i); await sleep(250);
  var c = await pg.evaluate(function (i) { var r = document.querySelector('.codehit[data-i="' + i + '"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, i);
  var lf = pg.__log.length; await pg.mouse.move(c.x, c.y, { steps: 4 }); await sleep(350);
  var line = pg.__log.slice(lf).filter(function (l) { return /^§CODE-BUBBLE i=/.test(l); }).pop() || '', place = pg.__log.slice(lf).filter(function (l) { return /^§CODE-BUBBLE-PLACE /.test(l); }).pop() || '';
  return { line: line, place: place, format: (/ format=(\w+)/.exec(line) || [])[1], words: (/ words="(.*)"$/.exec(line) || [])[1] };
}

// ═══ the encoder (test-only, MIT, hash-checked) and the made PDF ═══
function get(url) { return new Promise(function (res, rej) { https.get(url, function (r) { if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); } var c = []; r.on('data', function (d) { c.push(d); }); r.on('end', function () { res(Buffer.concat(c)); }); }).on('error', rej); }); }
async function encoder() {
  var p = path.join(CORPUS, 'qrcode-generator-1.4.4.js'), E = FX.MAN.encoder;
  try { if (!fs.existsSync(p)) { fs.mkdirSync(CORPUS, { recursive: true }); fs.writeFileSync(p, await get(E.url)); } } catch (e) { return { ok: false, why: String(e.message || e) }; }
  var h = FX.sha(fs.readFileSync(p)); return h === E.sha256 ? { ok: true, path: p } : { ok: false, why: 'sha256 ' + h + ' differs from the manifest' };
}
async function madePdf(enc) {
  var P = FX.PDFLib, doc = await P.PDFDocument.create(), f = await doc.embedFont(P.StandardFonts.Helvetica), pages = [doc.addPage([595, 842]), doc.addPage([595, 842])];
  pages[0].drawText('Codes on a page - W-CODE-BUBBLE (MADE)', { x: 50, y: 790, size: 16, font: f }); pages[1].drawText('Page two', { x: 50, y: 790, size: 16, font: f });
  CODES.forEach(function (c) { pages[c.page - 1].drawText(c.kind, { x: c.x, y: c.y - 14, size: 9, font: f }); });
  var bytes = new Uint8Array(await doc.save({ useObjectStreams: false }));
  for (var i = 0; i < CODES.length; i++) { var c = CODES[i]; bytes = await FX.addQr(bytes, c.payload, { enc: enc, page: c.page - 1, as: c.as, x: c.x, y: c.y, size: c.size }); c.n = FX.matrix(enc, c.payload).length; }
  return bytes;
}
function symbolBox(c) {   // the code's symbol (inside the 4-module quiet zone) as fractions of the page, top-left origin
  var u = c.size / (c.n + 8), x0 = c.x + 4 * u, x1 = c.x + c.size - 4 * u, yTop = 842 - (c.y + c.size - 4 * u), yBot = 842 - (c.y + 4 * u);
  return { x: x0 / 595, y: yTop / 842, w: (x1 - x0) / 595, h: (yBot - yTop) / 842, module: u / 595 };
}

// ═══ the browser ═══
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.bcmap': 'application/octet-stream' };
var MUT = [
  { name: 'M1-url-row-removed', kills: 'B2', file: 'pdf/code_formats.js', edits: [['  // ── decode: the row that recognises it', '  FORMATS = FORMATS.filter(function (r) { return r.id !== \'url\'; });\n  // ── decode: the row that recognises it']] },
  { name: 'M2-box-not-returned', kills: 'B1', file: 'pdf/code_scan.js', edits: [['  function boxOf(pts, w, h) {', '  function boxOf(pts, w, h) { return null;']] },
  { name: 'M3-link-opened-on-hover', kills: 'B5', file: 'pdf/index.html', edits: [["t.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') bubbleOpen(i, t, false); });", "t.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') { bubbleOpen(i, t, false); var o = (c.dec.opens || [])[0]; if (o) window.open(o.href, '_blank'); } });"]] },
  { name: 'M5-empty-read-accepted', kills: 'B7', file: 'pdf/code_scan.js', edits: [['  function square(r, bx, w, h) {', '  function square(r, bx, w, h) { return true;']] },
  { name: 'M6-no-retry-render', kills: 'B8', file: 'pdf/code_scan.js', edits: [['        if (!found && RETRY < w) {', '        if (false) {']] },
  { name: 'M7-no-early-cards', kills: 'B9', file: 'pdf/index.html', edits: [['    var early = true; /*MUT-NOEARLY*/', '    var early = false;']] },
  { name: 'M8-old-place', kills: 'B10', file: 'pdf/index.html', edits: [['    var only = false; /*MUT-OLDPLACE*/', '    var only = true;']] },
  { name: 'M9-old-title', kills: 'B11', file: 'pdf/index.html', edits: [['width: max-content; max-width: min(480px, 92vw);', 'max-width: min(420px, 92vw);'], ['font-size: 14px; line-height: 1.4;', 'font-size: 13px; line-height: 1.4;'], ['display: flex; gap: .35em; white-space: nowrap; }', '}']] },
  { name: 'M10-corners-ignored', kills: 'B12', file: 'pdf/code_scan.js', edits: [['box: boxOf(r.cornerPoints || (r.boundingBox ?', 'box: boxOf(null || (r.boundingBox ?']] },
  { name: 'M4-password-not-masked', kills: 'B6', file: 'pdf/index.html', edits: [['        if (r[2]) {   // a secret (the Wi-Fi password): masked until asked', '        if (false) {   // a secret (the Wi-Fi password): masked until asked']] }
];
var ACTIVE = MUT.filter(function (m) { return m.name === MUTANT; })[0] || null, NET = { mutantApplied: null };
function serve() {
  if (BASE) return Promise.resolve({ srv: { close: function () {} }, base: BASE });
  return new Promise(function (res) {
    var srv = http.createServer(function (req, rsp) {
      var rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
      if (req.method !== 'GET' || f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rsp.writeHead(404); rsp.end(); return; }
      var body = fs.readFileSync(f);
      if (ACTIVE && rel === ACTIVE.file) { var txt = body.toString('utf8'), ok = ACTIVE.edits.every(function (e) { return txt.split(e[0]).length - 1 === 1; }); NET.mutantApplied = ok ? 1 : 0; if (ok) { ACTIVE.edits.forEach(function (e) { txt = txt.replace(e[0], function () { return e[1]; }); }); body = Buffer.from(txt); } }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' }); rsp.end(body);
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }); });
  });
}
function launch() { var env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; return puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu', '--window-size=1400,1000'], defaultViewport: { width: 1400, height: 1000 }, env: env }); }
async function waitLog(pg, re, from, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 120000)) { var l = pg.__log.slice(from || 0).filter(function (x) { return re.test(x); }); if (l.length) return l[l.length - 1]; await sleep(100); } throw new Error('no page line ' + re + ' within ' + (ms || 120000) + ' ms'); }

async function pageClaims(browser, base, bytes) {
  var ctx = await browser.createBrowserContext(), pg = await ctx.newPage(), tabs = 0; pg.__log = []; pg.__req = [];
  ctx.on('targetcreated', function () { tabs++; });
  pg.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) pg.__log.push(t); }); pg.on('pageerror', function (e) { pg.__log.push('§PAGEERROR ' + e.message); });
  pg.on('request', function (r) { pg.__req.push(r.url()); });
  await pg.evaluateOnNewDocument(function () { window.__noDetector = true; });   // the vendored decoder on every run (headless Linux has no BarcodeDetector; said, not hidden)
  await pg.goto(base + 'pdf/index.html', { waitUntil: 'load', timeout: 120000 }); await sleep(300);
  fs.mkdirSync(TMP, { recursive: true }); var file = path.join(TMP, 'code_bubble_made.pdf'); fs.writeFileSync(file, Buffer.from(bytes));
  var from = pg.__log.length; await (await pg.$('#file')).uploadFile(file);
  await waitLog(pg, /^§PDFCODES-(READ|ERROR) /, from); await sleep(400);
  say('§CODEBUB-PAGE ' + pg.__log.slice(from).filter(function (l) { return /^§(PDFCODES |PDFCODES-READ|CODE-TARGETS)/.test(l); }).join(' | '));
  var targetsOf = function () { return pg.evaluate(function () { return Array.from(document.querySelectorAll('.codehit')).map(function (t) { var r = t.getBoundingClientRect(), pgEl = t.closest('.pg'), pr = pgEl.getBoundingClientRect(); return { i: Number(t.dataset.i), format: t.dataset.format, page: Number(pgEl.dataset.p), x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height, pw: pr.width, ph: pr.height }; }); }); };
  // match each MADE code to the target nearest its symbol box
  var matchAll = matchCodes;
  // the pages are drawn lazily: bring page 2 into view so its targets are measurable too (they exist from layout, independent of drawing)
  var ts = await targetsOf(), mm = matchAll(ts);
  mm.forEach(function (m) { say('§CODEBUB-BOX kind=' + m.kind + ' page=' + m.page + (m.t ? ' target=' + J({ x: Math.round(m.t.x * 10) / 10, y: Math.round(m.t.y * 10) / 10, w: Math.round(m.t.w * 10) / 10, h: Math.round(m.t.h * 10) / 10 }) + ' expected=' + J({ x: Math.round(m.exp.x * 10) / 10, y: Math.round(m.exp.y * 10) / 10, w: Math.round(m.exp.w * 10) / 10, h: Math.round(m.exp.h * 10) / 10 }) + ' errPx=' + m.errPx + ' modulePx=' + m.modulePx + ' pageW=' + Math.round(m.t.pw) : ' target=NONE')); });
  var within = function (m) { return m.t && m.errPx <= Math.max(TOL, m.modulePx); };   // jsQR estimates a code's corners to about ONE module (measured 2026-12-01: up to 4.25 px with 6 px modules); the bound is the decoder's own precision
  var b1a = ts.length === CODES.length && mm.every(within);
  await pg.setViewport({ width: 900, height: 1000 }); await sleep(900);
  var ts2 = await targetsOf(), mm2 = matchAll(ts2);
  say('§CODEBUB-RELAYOUT pageW=' + (ts2[0] ? Math.round(ts2[0].pw) : '-') + ' errPx=' + J(mm2.map(function (m) { return m.t ? m.errPx : null; })));
  check('B1', 'every code has ONE target on its own page, each within ONE MODULE (at least ' + TOL + ' px) of the drawn code\'s box (' + CODES.length + ' codes, 2 pages, vector and picture), and still so after the window narrows (relayout)', b1a && ts2.length === CODES.length && mm2.every(within), { targets: ts.length, err: mm.map(function (m) { return [m.kind, m.t ? m.errPx : 'none']; }), err2: mm2.map(function (m) { return [m.kind, m.t ? m.errPx : 'none']; }) });
  await pg.setViewport({ width: 1400, height: 1000 }); await sleep(900);
  // point at every target with a MOUSE (hover), read the bubble, then leave
  var reqBefore = pg.__req.length, tabsBefore = tabs, urlBefore = pg.url(), bubbles = [];
  var tsNow = await targetsOf();
  for (var k = 0; k < tsNow.length; k++) {
    var t = tsNow[k];
    await pg.evaluate(function (i) { var e = document.querySelector('.codehit[data-i="' + i + '"]'); e.scrollIntoView({ block: 'center' }); }, t.i); await sleep(250);
    var box = await pg.evaluate(function (i) { var r = document.querySelector('.codehit[data-i="' + i + '"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, t.i);
    var lf = pg.__log.length; await pg.mouse.move(box.x, box.y, { steps: 4 }); await sleep(350);
    var line = pg.__log.slice(lf).filter(function (l) { return /^§CODE-BUBBLE i=/.test(l); }).pop() || '';
    var bub = await pg.evaluate(function () { var b = document.getElementById('code-bubble'); return !b || b.hidden ? null : { text: b.innerText, raw: (b.querySelector('.raw') || {}).textContent, links: Array.from(b.querySelectorAll('a')).map(function (a) { return { href: a.getAttribute('href'), target: a.target, rel: a.rel }; }), show: !!Array.from(b.querySelectorAll('button')).filter(function (x) { return x.textContent === 'Show'; })[0], title: (function () { var t = b.querySelector('.t'), nm = t && t.querySelector('.nm'), cs = t && getComputedStyle(t), fs = parseFloat(getComputedStyle(b).fontSize), lh = cs && parseFloat(cs.lineHeight) || fs * 1.4; return t ? { text: t.textContent, h: Math.round(t.getBoundingClientRect().height * 10) / 10, lh: lh, fs: fs, cut: nm ? nm.scrollWidth > nm.clientWidth + 1 : null } : null; })() }; });
    bubbles.push({ i: t.i, page: t.page, format: (/ format=(\w+)/.exec(line) || [])[1], words: (/ words="(.*)"$/.exec(line) || [])[1], bub: bub, line: line });
    if (/format=wifi/.test(line) && bub) {   // B6: the password before and after Show
      var before = bub.text, shown = await pg.evaluate(function () { var s = Array.from(document.querySelectorAll('#code-bubble button')).filter(function (x) { return x.textContent === 'Show'; })[0]; if (!s) return null; s.click(); return document.getElementById('code-bubble').innerText; });
      bubbles[bubbles.length - 1].wifi = { before: before, after: shown };
    }
    await pg.mouse.move(5, 5); await sleep(450);
  }
  var reqDuring = pg.__req.slice(reqBefore), tabsDuring = tabs - tabsBefore;
  bubbles.forEach(function (b) { say('§CODEBUB-BUBBLE i=' + b.i + ' page=' + b.page + ' format=' + b.format + ' open=' + !!b.bub + ' links=' + J(b.bub ? b.bub.links : null) + ' text=' + J(b.bub ? b.bub.text.replace(/\s+/g, ' ').slice(0, 260) : null)); });
  // B2: format = the code's kind (the witness's oracle) and words = decode() of the same bytes (the module in node, unmutated)
  var b2 = CODES.map(function (c) {
    var t = matchAll(tsNow).filter(function (m) { return m.kind === c.kind && m.page === c.page && m.t; }).map(function (m) { return m.t.i; }), mine = bubbles.filter(function (b) { return t.indexOf(b.i) >= 0 && b.page === c.page; }), d = CFm.decode(c.payload);
    var best = mine.filter(function (b) { return b.words === d.words; })[0] || mine[0];
    return { kind: c.kind, got: best && best.format, okFormat: !!best && best.format === c.kind, okWords: !!best && best.words === d.words, want: d.words, gotWords: best && best.words };
  });
  check('B2', 'pointing at each code opens its bubble, whose kind is the code\'s kind (url, wifi, payment, contact, text, unknown, url) and whose words equal decode() of the same bytes', bubbles.length === CODES.length && b2.every(function (x) { return x.okFormat && x.okWords; }), b2.filter(function (x) { return !(x.okFormat && x.okWords); }));
  var unk = bubbles.filter(function (b) { return b.format === 'unknown'; })[0];
  check('B3', 'the code no row knows (MECARD) says "a code this page does not know" and shows its RAW text whole in the bubble', !!unk && !!unk.bub && unk.bub.raw === MECARD && /does not know/i.test(unk.bub.text), unk);
  var ext = reqDuring.filter(function (u) { return u.indexOf(base) !== 0; });
  check('B4', 'pointing at all ' + bubbles.length + ' targets made 0 network requests (none to this site, none to any other host)', bubbles.length === CODES.length && reqDuring.length === 0, { during: reqDuring, external: ext });
  var urlB = bubbles.filter(function (b) { return b.format === 'url' && b.bub; }), u0 = urlB.filter(function (b) { return b.bub.links.some(function (l) { return l.href === PHISH_URL; }); })[0];
  check('B5', 'pointing opened NO tab and did not navigate; the web address\'s bubble shows the FULL address and its link is only an <a> to that same address, target _blank, rel noopener noreferrer (a click is needed)', tabsDuring === 0 && pg.url() === urlBefore && !!u0 && u0.bub.text.indexOf(PHISH_URL) >= 0 && u0.bub.links.length === 1 && u0.bub.links[0].target === '_blank' && /noopener/.test(u0.bub.links[0].rel) && /noreferrer/.test(u0.bub.links[0].rel) && /bare IP number/.test(u0.bub.text) && /user name before/.test(u0.bub.text), { tabs: tabsDuring, url: pg.url(), u0: u0 && u0.bub });
  var tts = bubbles.map(function (b) { return { format: b.format, t: b.bub && b.bub.title }; }); say('§CODEBUB-TITLES ' + J(tts));
  check('B11', 'every bubble\'s title (name + "· page n") is ONE line (height <= 1.6 x its line height), the bubble\'s text is at least 14 px, and the name is not cut short (' + tts.length + ' bubbles, the payment code\'s among them)', tts.length === CODES.length && tts.some(function (x) { return x.format === 'emvco'; }) && tts.every(function (x) { return x.t && x.t.h <= 1.6 * x.t.lh && x.t.fs >= 14 && x.t.cut === false && /· page \d+$/.test(x.t.text); }), tts);
  var readL = pg.__log.filter(function (l) { return /^§PDFCODES-READ /.test(l); }).pop() || '';
  check('B3b', 'the log names a code no row knows `unknown`, never `unknown:unreadable` (unreadable is kept for a KNOWN row whose parse failed)', /\bp1:unknown\b/.test(readL) && !/unknown:unreadable/.test(readL), readL);
  var wf = bubbles.filter(function (b) { return b.format === 'wifi'; })[0];
  check('B6', 'the Wi-Fi password is NOT in the bubble (nor its raw text) until "Show" is pressed; after Show it is', !!wf && !!wf.wifi && wf.wifi.before.indexOf('s3cret-pass-9') < 0 && !!wf.wifi.after && wf.wifi.after.indexOf('s3cret-pass-9') >= 0, wf && wf.wifi);
  var errs = pg.__log.filter(function (l) { return /^§PAGEERROR/.test(l); });
  if (errs.length) say('§CODEBUB-PAGEERRORS ' + J(errs.slice(0, 5)));
  await ctx.close();
}

// B7: a public invoice whose drawing jsQR misreads as an empty code (pdf/tests/corpus_public_manifest.json, sha-checked; untrusted input, read only)
var PHANTOM = { sha256: 'b6a000d5806b33290445c61d388217853436b8ed25fdc044e1ed59f42bd6ff68', name: 'EXTENDED_Fremdwaehrung_wdis_fx-pdfa4.pdf' };
async function phantomFile() {
  var man = JSON.parse(fs.readFileSync(path.join(PDFD, 'tests/corpus_public_manifest.json'), 'utf8')), f = man.files.filter(function (x) { return x.sha256 === PHANTOM.sha256; })[0];
  if (!f) return { ok: false, why: 'not in the manifest' };
  var src = man.sources[f.src], p = path.join(CORPUS, 'public_' + PHANTOM.name);
  try { if (!fs.existsSync(p)) { fs.mkdirSync(CORPUS, { recursive: true }); fs.writeFileSync(p, await get(src.raw + f.path.split('/').map(encodeURIComponent).join('/'))); } } catch (e) { return { ok: false, why: String(e.message || e) }; }
  var b = fs.readFileSync(p); return FX.sha(b) === PHANTOM.sha256 ? { ok: true, bytes: b, repo: src.repo, licence: src.license } : { ok: false, why: 'sha256 differs' };
}
async function phantomClaim(browser, base) {
  var F = await phantomFile(); if (!F.ok) return inconclusive('B7', 'the public file could not be had: ' + F.why);
  say('§CODEBUB-FILE name=' + PHANTOM.name + ' source=PUBLIC repo=' + F.repo + ' licence="' + F.licence + '" sha256=' + PHANTOM.sha256.slice(0, 16));
  var ctx = await browser.createBrowserContext(), pg = await ctx.newPage(), log = []; pg.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) log.push(t); });
  await pg.evaluateOnNewDocument(function () { window.__noDetector = true; }); await pg.goto(base + 'pdf/index.html', { waitUntil: 'load', timeout: 120000 }); await sleep(300);
  fs.mkdirSync(TMP, { recursive: true }); var file = path.join(TMP, PHANTOM.name); fs.writeFileSync(file, F.bytes); await (await pg.$('#file')).uploadFile(file);
  pg.__log = log; await waitLog(pg, /^§PDFCODES-(READ|ERROR) /, 0); await sleep(400);
  var read = log.filter(function (l) { return /^§PDFCODES-READ/.test(l); })[0] || '', rej = log.filter(function (l) { return /^§PDFCODES-TILES/.test(l); }).reduce(function (a, l) { return a + Number((/rejectedWholePage=(\d+)/.exec(l) || [])[1] || 0) + Number((/ rejected=(\d+)/.exec(l) || [])[1] || 0); }, 0);
  var dom = await pg.evaluate(function () { return { targets: document.querySelectorAll('.codehit').length, cards: document.querySelectorAll('#codes .code').length, say: document.getElementById('codes-say').textContent }; });
  say('§CODEBUB-PHANTOM ' + read + ' rejected=' + rej + ' dom=' + J(dom));
  check('B7', 'a public invoice whose drawing jsQR misreads as an EMPTY code: the read is made and REJECTED (rejected >= 1 in the log, so this is not vacuous), 0 codes said, no target, no card', /codes=0\b/.test(read) && rej >= 1 && dom.targets === 0 && dom.cards === 0, { read: read, rejected: rej, dom: dom });
  await ctx.close();
}

// B8: one vector-drawn code per letter at the two placements the FILM 7 build found missed (2026-12-01: read at 1500 / 1200 / 900 / 600 px, missed at 1800)
var MISSED = [{ x: 380, y: 640, size: 170 }, { x: 60, y: 600, size: 150 }], MISSED_URL = 'http://redelivery.example@192.0.2.10/pay-fee';
async function vectorClaim(browser, base, enc) {
  var res = [];
  for (var i = 0; i < MISSED.length; i++) {
    var c = MISSED[i], bytes = await FX.made({ enc: enc, title: 'Delivery notice', rows: [['We tried to deliver', 'your parcel']], qr: MISSED_URL, as: 'vector', x: c.x, y: c.y, size: c.size });
    var ctx = await browser.createBrowserContext(), pg = await ctx.newPage(), log = []; pg.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) log.push(t); });
    await pg.evaluateOnNewDocument(function () { window.__noDetector = true; }); await pg.goto(base + 'pdf/index.html', { waitUntil: 'load', timeout: 120000 }); await sleep(300);
    fs.mkdirSync(TMP, { recursive: true }); var file = path.join(TMP, 'vector_missed_' + i + '.pdf'); fs.writeFileSync(file, Buffer.from(bytes)); await (await pg.$('#file')).uploadFile(file);
    pg.__log = log; await waitLog(pg, /^§PDFCODES-(READ|ERROR) /, 0); await sleep(400);
    var read = log.filter(function (l) { return /^§PDFCODES-READ/.test(l); })[0] || '', retry = log.filter(function (l) { return /^§PDFCODES-RETRY/.test(l); })[0] || '', targets = await pg.evaluate(function () { return Array.from(document.querySelectorAll('.codehit')).map(function (t) { return t.dataset.format; }); });
    say('§CODEBUB-VECTOR placement=' + J(c) + ' ' + read + ' | ' + (retry || 'no retry') + ' | targets=' + J(targets)); res.push({ c: c, ok: /codes=1 p1:url\b/.test(read) && targets.length === 1 && targets[0] === 'url', read: read, retry: retry });
    await ctx.close();
  }
  check('B8', 'a single vector-drawn code at the two placements jsQR misses at the first render size is READ (by the smaller retry render) and gets its target', res.every(function (r) { return r.ok; }), res);
}

// ═══ §49.4 (1) B9: a long file - the search says how far it is, and a page-1 code's bubble opens BEFORE the search ends ═══
async function longPdf(enc) {
  var P = FX.PDFLib, doc = await P.PDFDocument.create(), f = await doc.embedFont(P.StandardFonts.Helvetica), blank = await doc.embedPng(FX.png([[0]], 4, 4));
  for (var i = 0; i < 30; i++) { var pg = doc.addPage([595, 842]); pg.drawText('Long file - page ' + (i + 1) + ' of 30 (MADE, W-CODE-BUBBLE B9)', { x: 50, y: 790, size: 14, font: f }); pg.drawImage(blank, { x: 60, y: 60, width: 40, height: 40 }); }   // a picture on every page: every page is drawn and read
  var bytes = new Uint8Array(await doc.save({ useObjectStreams: false }));
  return FX.addQr(bytes, PHISH_URL, { enc: enc, page: 0, as: 'image', x: 380, y: 600, size: 150 });
}
async function earlyClaim(browser, base, enc) {
  var O = await openPage(browser, base, { bytes: await longPdf(enc), name: 'long_30_pages.pdf' }), pg = O.pg, seen = [], t0 = Date.now(), hovered = -1, openedAt = -1, readAt = -1;
  while (Date.now() - t0 < 300000) {
    var st = await pg.evaluate(function () { var t = document.querySelector('.codehit[data-i="0"]'), r = t && t.getBoundingClientRect(); return { say: document.getElementById('codes-say').textContent, t: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }; });
    var m = /page (\d+) of (\d+)/.exec(st.say); if (m && (!seen.length || seen[seen.length - 1] !== Number(m[1]))) seen.push(Number(m[1]));
    if (hovered < 0 && st.t) { hovered = pg.__log.length; await pg.mouse.move(st.t.x, st.t.y, { steps: 3 }); }
    if (openedAt < 0) openedAt = pg.__log.findIndex(function (l) { return /^§CODE-BUBBLE i=0 /.test(l); });
    readAt = pg.__log.findIndex(function (l) { return /^§PDFCODES-(READ|ERROR) /.test(l); });
    if (readAt >= 0) break;
    await sleep(80);
  }
  await sleep(600);
  if (openedAt < 0) openedAt = pg.__log.findIndex(function (l) { return /^§CODE-BUBBLE i=0 /.test(l); });
  var still = await pg.evaluate(function () { var b = document.getElementById('code-bubble'); return !!b && !b.hidden; }), closed = pg.__log.filter(function (l) { return /^§CODE-BUBBLE-CLOSE /.test(l); });
  var prog = pg.__log.filter(function (l) { return /^§PDFCODES-PROGRESS /.test(l); }).length, early = pg.__log.filter(function (l) { return /^§PDFCODES-EARLY /.test(l); });
  var incr = seen.every(function (v, k) { return !k || v > seen[k - 1]; });
  say('§CODEBUB-EARLY linePagesSeen=' + J(seen) + ' progressLines=' + prog + ' earlyLines=' + early.length + ' bubbleOpenedAtLog=' + openedAt + ' scanEndAtLog=' + readAt + ' stillOpenAfterEnd=' + still + ' closes=' + closed.length + ' | ' + (pg.__log[readAt] || 'no end'));
  check('B9', 'a 30-page file: the Codes line counted "page n of 30" up while searching (at least 3 different pages seen, increasing), the page-1 code got its bubble BEFORE the search ended (its § line comes before §PDFCODES-READ), and the bubble was still open after the end (added, not redrawn)', seen.length >= 3 && incr && openedAt >= 0 && readAt >= 0 && openedAt < readAt && still && !closed.length, { seen: seen, openedAt: openedAt, readAt: readAt, still: still, closed: closed });
  await O.ctx.close();
}

// ═══ §49.4 (2) B10: FILM 7's letters - the bubble covers none of the page's text ═══
// made as scripts/film_killer_front_door/onepage/film7.js letter() makes them (bim-compiler): title 22 pt at y 770, 12 pt lines wrapped at 300 pt from y 738, the code a 150 pt picture at x 395 / y 625
var LETTERS = [
  { title: 'Delivery notice', lines: ['We tried to deliver your parcel today, but nobody was at home.', 'Your parcel is held at our depot.', 'Scan the code to pay the re-delivery fee.', 'Unpaid parcels are returned to the sender.'], payload: 'http://redelivery.example@192.0.2.10/pay-fee', kind: 'url' },
  { title: 'Invoice', lines: ['Invoice for services.', 'Amount due: MYR 10.00', 'Pay with the payment code on this page.'], payload: PAYNET_EX1, kind: 'emvco' },
  { title: 'Free Wi-Fi', lines: ['Welcome to our cafe.', 'Scan the code to join our guest network.'], payload: WIFI, kind: 'wifi' }
];
async function letterPdf(enc, o) {   // returns the bytes AND the text runs the witness drew (page points, y down) - its own record, independent of the page's reader
  var P = FX.PDFLib, doc = await P.PDFDocument.create(), page = doc.addPage([595, 842]), f = await doc.embedFont(P.StandardFonts.Helvetica), fb = await doc.embedFont(P.StandardFonts.HelveticaBold), runs = [];
  var put = function (t, x, y, size, font) { page.drawText(t, { x: x, y: y, size: size, font: font }); runs.push({ t: t, x0: x, x1: x + font.widthOfTextAtSize(t, size), top: 842 - y - font.heightAtSize(size, { descender: false }), bot: 842 - y + size * 0.22 }); };
  put(o.title, 50, 770, 22, fb); var y = 738;
  var wrap = function (t, w) { var out = [], cur = ''; t.split(' ').forEach(function (x) { var n = cur ? cur + ' ' + x : x; if (f.widthOfTextAtSize(n, 12) > w && cur) { out.push(cur); cur = x; } else cur = n; }); if (cur) out.push(cur); return out; };
  o.lines.forEach(function (t) { wrap(t, 300).forEach(function (s2) { put(s2, 50, y, 12, f); y -= 17; }); y -= 6; });
  put('Made for a test. Every name and address in it is a reserved test name.', 50, 50, 8, f);
  var bytes = new Uint8Array(await doc.save({ useObjectStreams: false }));
  return { bytes: await FX.addQr(bytes, o.payload, { enc: enc, as: 'image', x: 395, y: 625, size: 150, page: 0 }), runs: runs };
}
async function placeClaim(browser, base, enc) {
  var res = [];
  for (var k = 0; k < LETTERS.length; k++) {
    var L = await letterPdf(enc, LETTERS[k]), O = await openPage(browser, base, { bytes: L.bytes, name: 'letter_' + LETTERS[k].kind + '.pdf', viewport: { width: 1400, height: 1000 } }), pg = O.pg;
    await waitLog(pg, /^§PDFCODES-(READ|ERROR) /, 0); await sleep(400);
    var bo = await bubbleOf(pg, 0);
    var g = await pg.evaluate(function () { var b = document.getElementById('code-bubble'), t = document.querySelector('.codehit[data-i="0"]'), p = document.querySelector('.pg[data-p="1"]'); if (!b || b.hidden || !t) return null; var q = function (e) { var r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }; return { bub: q(b), code: q(t), page: q(p), vw: innerWidth }; });
    var ov = function (a, q) { var w = Math.min(a.r, q.r) - Math.max(a.l, q.l), h = Math.min(a.b, q.b) - Math.max(a.t, q.t); return w > 0 && h > 0 ? w * h : 0; };
    var r0 = null, text = 0, onCode = 0, rightRoom = null;
    if (g) {
      var k2 = (g.page.r - g.page.l) / 595;
      text = L.runs.reduce(function (s2, q) { return s2 + ov(g.bub, { l: g.page.l + q.x0 * k2, r: g.page.l + q.x1 * k2, t: g.page.t + q.top * k2, b: g.page.t + q.bot * k2 }); }, 0);
      onCode = ov(g.bub, g.code); rightRoom = g.code.r + 8 + (g.bub.r - g.bub.l) <= g.vw - 6;
    }
    say('§CODEBUB-PLACE letter=' + LETTERS[k].kind + ' format=' + bo.format + ' textRuns=' + L.runs.length + ' overlapTextPx2=' + Math.round(text) + ' overlapCodePx2=' + Math.round(onCode) + ' roomRightOfCode=' + rightRoom + ' | ' + bo.place);
    res.push({ kind: LETTERS[k].kind, format: bo.format, open: !!g, text: Math.round(text), onCode: Math.round(onCode), rightRoom: rightRoom });
    await O.ctx.close();
  }
  if (res.some(function (r) { return r.rightRoom !== false; })) return inconclusive('B10', 'the window left room right of the code on some letter, so the case the film met (no room right) was not judged: ' + J(res));
  check('B10', 'FILM 7\'s letters (url, payment, Wi-Fi; text at the left, the code at the right, no room right of the code): each bubble opens, covers 0 px² of the page\'s text runs the witness drew, and not the code', res.every(function (r) { return r.open && r.format === r.kind && r.text === 0 && r.onCode === 0; }), res);
}

// ═══ §49.4 (6) B12: the browser's own BarcodeDetector path (a STUB: headless Chromium has none) ═══
async function detectorClaim(browser, base, bytes) {
  var pages = [[], []]; CODES.forEach(function (c) { var b = symbolBox(c); pages[c.page - 1].push({ raw: c.payload, x: b.x, y: b.y, w: b.w, h: b.h }); });
  var O = await openPage(browser, base, { bytes: bytes, name: 'code_bubble_stub.pdf', stub: pages }), pg = O.pg;
  say('§CODEBUB-STUB BarcodeDetector is a STUB injected by the witness (headless Chromium has none): it answers each page\'s made codes with their corner points; only OUR use of a detector\'s answer is judged, not a real detector');
  await waitLog(pg, /^§PDFCODES-(READ|ERROR) /, 0); await sleep(400);
  var via = pg.__log.filter(function (l) { return /^§PDFCODES-BOX /.test(l); }).map(function (l) { return (/ via=(\S+)/.exec(l) || [])[1]; }), jsqr = pg.__req.filter(function (u) { return /jsQR\.js/.test(u); }).length;
  var mm = matchCodes(await targetsIn(pg)), within = mm.filter(function (m) { return m.t && m.errPx <= Math.max(TOL, m.modulePx); }).length, words = [];
  for (var k = 0; k < mm.length; k++) if (mm[k].t) { var bo = await bubbleOf(pg, mm[k].t.i); words.push({ kind: mm[k].kind, ok: bo.words === CFm.decode(CODES[k].payload).words }); await pg.mouse.move(5, 5); await sleep(400); }
  say('§CODEBUB-DETECTOR via=' + J(via) + ' jsqrRequests=' + jsqr + ' targets=' + mm.filter(function (m) { return m.t; }).length + ' within=' + within + ' errPx=' + J(mm.map(function (m) { return m.t ? m.errPx : null; })) + ' words=' + J(words));
  check('B12', 'with a (stub) BarcodeDetector: all ' + CODES.length + ' codes read via BarcodeDetector, the vendored jsQR never fetched, each target within one module of its code, each bubble\'s words = decode() of the same bytes', via.length === CODES.length && via.every(function (v) { return v === 'BarcodeDetector'; }) && jsqr === 0 && within === CODES.length && words.length === CODES.length && words.every(function (w) { return w.ok; }), { via: via, jsqr: jsqr, within: within, words: words });
  await O.ctx.close();
}

async function main() {
  say('§CODEBUB-LOAD tree=' + ROOT + (BASE ? ' LIVE=' + BASE : ' local') + ' mutant=' + (MUTANT || '-') + ' tol=' + TOL + 'px puppeteer=' + (puppeteer ? 'yes' : 'NO') + ' only=' + (ONLY.join(',') || 'all'));
  if (on('node') && !MUTANT) nodeClaims();
  var ran = false;
  if (on('page')) {
    var E = await encoder();
    if (!E.ok || !puppeteer) { ['B1', 'B2', 'B3', 'B3b', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'B11', 'B12'].forEach(function (k) { inconclusive(k, !puppeteer ? 'no puppeteer' : 'the test-only QR encoder could not be had: ' + E.why); }); }
    else {
      var bytes = await madePdf(E.path); say('§CODEBUB-MADE file=code_bubble_made.pdf source=MADE pages=2 codes=' + CODES.length + ' kinds=' + CODES.map(function (c) { return c.kind + '@p' + c.page + ':' + c.as; }).join(',') + ' sha256=' + FX.sha(Buffer.from(bytes)).slice(0, 16));
      var srv = await serve(), browser = await launch(); ran = true;
      try { if (want('B1') || want('B2') || want('B3') || want('B4') || want('B5') || want('B6') || want('B11')) await pageClaims(browser, srv.base, bytes); if (want('B9')) await earlyClaim(browser, srv.base, E.path); if (want('B10')) await placeClaim(browser, srv.base, E.path); if (want('B12')) await detectorClaim(browser, srv.base, bytes); if (want('B7')) await phantomClaim(browser, srv.base); if (want('B8')) await vectorClaim(browser, srv.base, E.path); } finally { await browser.close(); srv.srv.close(); }
    }
  }
  if (ACTIVE && NET.mutantApplied !== 1) say('§CODEBUB-MUTANT-NOT-APPLIED ' + ACTIVE.name);
  var v; if (!CHECKS.judged) v = 'INCONCLUSIVE'; else if (CHECKS.failed) v = 'FAIL'; else if (!ran || INCONC.length) v = 'PASS-PARTIAL'; else v = 'PASS';
  say('§CODEBUB-VERDICT ' + v + ' judged=' + CHECKS.judged + ' failed=' + CHECKS.failed + (FAILED.length ? ' failedKeys=' + FAILED.join(',') : '') + (INCONC.length ? ' inconclusive=' + INCONC.join(',') : '') + (!ran ? ' (the browser half was not run)' : ''));
  return v;
}
async function sweep() {
  var killed = 0, ranN = 0;
  for (var i = 0; i < MUT.length; i++) {
    var m = MUT[i], env = Object.assign({}, process.env, { CODEBUB_MUTANT: m.name, CODEBUB_ONLY: 'page', CODEBUB_CASES: m.kills, CODEBUB_MUTANTS: '' });
    var r = cp.spawnSync(process.execPath, [__filename], { env: env, encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 }), out = r.stdout || '';
    var applied = !/§CODEBUB-MUTANT-NOT-APPLIED/.test(out), hit = new RegExp('§CODEBUB-CHECK key=' + m.kills + ' FAIL').test(out), crashed = /§CODEBUB-CRASH/.test(out) || (r.status !== 0 && r.status !== 1);
    ranN++; if (hit && applied && !crashed) killed++;
    say('§CODEBUB-MUTANT ' + m.name + ' kills=' + m.kills + ' applied=' + applied + ' ' + (crashed ? 'CRASHED' : (hit ? 'KILLED' : 'SURVIVED')));
  }
  say('§CODEBUB-MUTANTS killed=' + killed + '/' + ranN);
  return { killed: killed, ran: ranN };
}
main().then(async function (v) {
  var sw = null;
  if (process.env.CODEBUB_MUTANTS === '1' && !MUTANT && !BASE && puppeteer) sw = await sweep();
  if (sw && sw.killed !== sw.ran) { say('§CODEBUB-VERDICT FAIL mutants-survived=' + (sw.ran - sw.killed)); process.exit(1); }
  process.exit(v === 'FAIL' ? 1 : 0);
}).catch(function (e) { say('§CODEBUB-CRASH ' + (e && e.stack || e)); process.exit(2); });
