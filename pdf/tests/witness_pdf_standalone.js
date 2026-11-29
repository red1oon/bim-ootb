#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-PDF-STANDALONE (bim-compiler prompts/SHEET_FRONT_DOOR.md §38 slice D). READ THE LOG after every run; every verdict is a §PDFSTANDALONE line, the exit code is not evidence.
// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// THE ISSUE THIS PROVES OR DISPROVES: the PDF page is meant to stand alone, but three things a standalone user meets were never tested: (D1) a password-locked PDF, (D2) the saved .xlsx opened in a REAL spreadsheet
//   program, (D3) marking an invoice with a finger on a phone. Real page in headless Chromium, real files made by a REAL tool (LibreOffice) at test time into a temp folder (no PDF / .xlsx / .odt binary is committed);
//   every check is a number, a byte comparison or a log line - never a picture.
//   D1 LOCKED     a PDF LibreOffice encrypted (open password): the page ASKS in the page (no browser dialog), a wrong password is said in words, Cancel leaves nothing open and no bytes kept, the right password shows the
//                 file and "Show grid" reads the SAME sheet as the unlocked twin; an EDIT (on the page and in the grid) is refused in the words of §38 and the bytes stay; Download PDF returns the original bytes
//                 (still encrypted, poppler opens it with the password). An owner-password-only file (opens without a prompt) is refused the same way. Red control: the unlocked twin DOES take an edit.
//                                                                                                       -> a lock asked for in a browser dialog, a wrong password not said, a Cancel that keeps the file, an edit that silently removes the protection
//   D2 SPREADSHEET  Download .xlsx of the sample report (formulas), the sample invoice and a marked invoice -> LibreOffice (soffice --headless, own profile, "always recalculate" on load) -> flat ODS (.fods): every figure and
//                 every formula RESULT per sheet equals the page's sheet; the hidden sheets (_door_source; marked: _door_history, _door_tags) are present and hidden AS LIBREOFFICE SEES THEM; the marks text and the
//                 history it reads back are the page's, and the history verifies. WPS: not judged (no headless mode here, SHEET_FRONT_DOOR §13) - printed, never faked.
//                                                                                                       -> an .xlsx the page calls good that a real program reads differently, or whose hidden sheets show
//   D3 PHONE      390x844, DPR 3, touch only (pointerType touch, taps by touchscreen, no mouse): the sample invoice marked to "Ready"; the marks equal the desktop run's marks (and the engine's template), and the
//                 downloaded PDF carries the same marks text.                                                  -> marking that works with a mouse and not with a thumb
//   MUTANTS       (PDFSTANDALONE_MUTANTS=0 skips) a COPY of one file is served with one line changed; a CHILD run must print FAIL for the named case; a crash is not a kill: the writer's encryption refusal off -> D1.edit-refused;
//                 the refusal words dropped -> D1.edit-refused; Cancel keeps the bytes -> D1.cancel; wrong password not said -> D1.wrong; Download not handed back -> D1.download; hidden flag dropped -> D2.marked-hidden;
//                 a touch tap not reaching the mark -> D3.marks.
//   LIVE          PDFSTANDALONE_URL=<site url, e.g. https://red1oon.github.io/bim-ootb/pdf/> judges THAT page for D1-D3 with the same presses (the node-side readers are this tree's). Mutants need this machine's server:
//                 "not judged live"; the verdict is then PASS-PARTIAL, never PASS.
// INCONCLUSIVE (never PASS) when nothing was judged: no soffice -> D1/D2 judge nothing, no browser -> all.
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_pdf_standalone.js        (live: PDFSTANDALONE_URL=<site url> node ...)
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), ERP = path.join(ROOT, 'erp'), MUTANT = process.env.PDFSTANDALONE_MUTANT || '', CASES = (process.env.PDFSTANDALONE_CASES || 'D1,D2,D3').split(',');
var LIVE = process.env.PDFSTANDALONE_URL ? String(process.env.PDFSTANDALONE_URL).replace(/#.*$/, '').replace(/\?.*$/, '').replace(/\/index\.html$/, '').replace(/\/+$/, '').replace(/\/pdf$/, '') : '';
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var say = function (s) { process.stdout.write(s + '\n'); }, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify; console.log = function () {}; console.warn = function () {};
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfstandalone_')), RES = {}, ALL = { judged: 0, failed: 0 }, NOTJUDGED = [];
function check(cs, key, rule, ok, info) { var c = RES[cs] = RES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §PDFSTANDALONE-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 700))); }
function notJudged(cs, why) { NOTJUDGED.push(cs); say('  §PDFSTANDALONE-NOTE case=' + cs + ' not judged: ' + why); }
function verdict(cs) { var c = RES[cs] || { judged: 0, failed: 0 }; var v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : NOTJUDGED.some(function (k) { return k.indexOf(cs) === 0; }) ? 'PASS-PARTIAL' : 'PASS'; say('§PDFSTANDALONE-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
function canon(x) { return J(x, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (o, k2) { o[k2] = v[k2]; return o; }, {}) : v; }); }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var have = function (c, a) { return !cp.spawnSync(c, a || ['-v'], { encoding: 'utf8' }).error; }, HAVE = { soffice: have('soffice', ['--version']), text: have('pdftotext'), info: have('pdfinfo') };
// which soffice: PDFSTANDALONE_SOFFICE, else the private Calc overlay (pdf/tests/lo_calc_overlay.sh) when it exists, else the installed one
var OVERLAY = process.env.PDFSTANDALONE_LO_OVERLAY || path.join(os.tmpdir(), 'lo_calc_overlay'), SOFFICE = process.env.PDFSTANDALONE_SOFFICE || (fs.existsSync(path.join(OVERLAY, 'lo/program/soffice')) ? path.join(OVERLAY, 'lo/program/soffice') : 'soffice'), LDP = SOFFICE.indexOf(OVERLAY) === 0 ? path.join(OVERLAY, 'libs') : '';
HAVE.soffice = have(SOFFICE, ['--version']);
var loEnv = function () { return Object.assign({}, process.env, { DBUS_SESSION_BUS_ADDRESS: '' }, LDP ? { LD_LIBRARY_PATH: LDP } : {}); };
var SOFFICE_VERSION = HAVE.soffice ? (cp.spawnSync(SOFFICE, ['--version'], { encoding: 'utf8', env: loEnv() }).stdout || '').trim() : 'not installed';

// ── the shipped page, or (a mutant) one changed line of a COPY of one file ──
function mutated(rel, from, to) { var src = fs.readFileSync(path.join(ROOT, rel), 'utf8'); if (src.split(from).length !== 2) { say('§PDFSTANDALONE-MUTANT-NOT-APPLIED ' + MUTANT + ' (' + rel + ' text not found exactly once)'); process.exit(4); } var out = path.join(TMP, 'mut', rel); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, src.replace(from, to)); return out; }
var MUT = {
  noprotect: { rel: 'pdf/pdf_write.js', from: "if (this.trailer.Encrypt != null) throw fail('encrypted',", to: "if (false) throw fail('encrypted'," },   // the writer stops refusing an encrypted file
  nowords: { rel: 'pdf/index.html', from: "var PROTECTED = 'this PDF is password-protected: saving an edit would remove its protection';", to: "var PROTECTED = 'this PDF is encrypted: this page cannot write an encrypted file back yet';" },
  cancelkeeps: { rel: 'pdf/index.html', from: "S.asked++; await closeDoc(); S.bytes = null; S.name = '';", to: "S.asked++; await closeDoc();" },
  wrongsilent: { rel: 'pdf/index.html', from: "'wrong-password': 'That password is not correct. Try again.'", to: "'wrong-password': 'This PDF is locked. Type its password.'" },
  nodownload: { rel: 'pdf/index.html', from: "if (prot) { S.lastPdf = S.bytes; $('b-pdf').disabled = false; }", to: "if (prot) { /* nothing handed back */ }" },
  hiddendropped: { rel: 'pdf/door_marks.js', from: "wb.Workbook.Sheets[wb.SheetNames.indexOf(SHEET)] = { Hidden: 2 };", to: "wb.Workbook.Sheets[wb.SheetNames.indexOf(SHEET)] = { Hidden: 0 };" },
  touchdead: { rel: 'pdf/door_marks_panel.js', from: "'@media (max-width:760px){main.marking,main.sheet.marking{display:flex", to: "'@media (pointer:coarse){.mk-c{pointer-events:none!important}}@media (max-width:760px){main.marking,main.sheet.marking{display:flex" }
}, MUTP = MUTANT ? mutated(MUT[MUTANT].rel, MUT[MUTANT].from, MUT[MUTANT].to) : null, SERVED = {};
if (MUTANT) SERVED[MUT[MUTANT].rel] = MUTP;

var PO = require(path.join(PDFD, 'pdf_open.js')), H = require(path.join(ERP, 'sheet_history.js')), pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js'));
pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
// the engine's template for the sample invoice (the same marks as witness_pdf_marks.js M2)
var EXPECT_TPL = { kind: 'invoice', sheet: 'Report', fixed: { issotrx: 'Y', doctypename: 'AR Invoice' }, header: { partner: 'B3', date: 'B5', docno: 'B4', subtotal: 'E11', grandtotal: 'E12' }, lines: { from: 8, to: 9, cols: { product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' } }, formats: { date: 'dd/MM/yyyy' } };
// the presses a person makes, in the order of the panel: [where, role, cell]
var PRESSES = [['header', 'partner', 'B3'], ['header', 'docno', 'B4'], ['header', 'date', 'B5'], ['DATEFMT'], ['header', 'grandtotal', 'E12'], ['lines', 'product', 'A8'], ['lines', 'description', 'B8'], ['lines', 'qty', 'C8'], ['lines', 'price', 'D8']];

// ── a server for the tree (a mutant's one changed file is served from its copy) ──
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
function serve() {
  if (LIVE) return Promise.resolve({ srv: { close: function () { /* a live site: nothing to stop */ } }, base: LIVE });
  return new Promise(function (res) {
    var srv = http.createServer(function (q, s) {
      var rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\//, ''), p = path.join(ROOT, rel); if (SERVED[rel]) p = SERVED[rel]; if (p.indexOf(ROOT) !== 0 && p.indexOf(TMP) !== 0) { s.writeHead(403); return s.end(); }
      if (/\/$/.test(p)) p += 'index.html'; fs.readFile(p, function (e, b) { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); });
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port }); });
  });
}
var PHONE = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
// ── one page in a browser, with the helpers every phase uses ──
async function openPage(br, base, o) {
  o = o || {}; var ctx = await br.createBrowserContext(), pg = await ctx.newPage(), T = { pg: pg, ctx: ctx, logs: [], errs: [], dialogs: [] };
  if (o.phone) { await pg.setViewport(PHONE); await pg.setUserAgent(UA); } else await pg.setViewport({ width: 1500, height: 950 });
  await pg.evaluateOnNewDocument(function () {   // what kind of pointer pressed: the instrument that tells a thumb from a mouse
    window.__ptr = { touch: 0, mouse: 0, pen: 0, touchstart: 0 };
    document.addEventListener('pointerdown', function (e) { window.__ptr[e.pointerType === 'touch' ? 'touch' : e.pointerType === 'pen' ? 'pen' : 'mouse']++; }, true);
    document.addEventListener('touchstart', function () { window.__ptr.touchstart++; }, true);
  });
  pg.on('console', function (m) { T.logs.push(m.text()); }); pg.on('pageerror', function (e) { T.errs.push(String(e).slice(0, 240)); });
  pg.on('dialog', function (d) { T.dialogs.push(d.type() + ':' + d.message().slice(0, 60)); d.dismiss().catch(function () {}); });   // a browser dialog would be a defect: counted and dismissed
  T.cdp = await pg.target().createCDPSession();
  T.dl = async function (name) { var d = path.join(TMP, name); fs.mkdirSync(d, { recursive: true }); T.bcdp = T.bcdp || await br.target().createCDPSession(); await T.bcdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: d, browserContextId: ctx.id }).catch(function (e) { T.errs.push('download behaviour: ' + e); }); return d; };
  T.wait = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 100) { var l = T.logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(100); } return null; };
  T.since = function (re, from) { return T.logs.slice(from).filter(function (x) { return re.test(x); }); };
  T.saved = async function (dir, name) { var f = path.join(dir, name); for (var w = 0; w < 100 && !fs.existsSync(f); w++) await sleep(100); await sleep(250); return fs.existsSync(f) ? f : null; };
  T.goto = async function () { var rs = await pg.goto(base + '/pdf/index.html', { waitUntil: 'load' }); T.status = rs && rs.status(); return T.wait(/^§PDFED-BOOT/, 0, LIVE ? 20000 : 10000); };
  T.pick = async function (file, re) { var n = T.logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([file]); var l = await T.wait(re || /^§PDFED-OPEN ok=true/, n, 20000); if (/ok=true/.test(l || '')) { await T.wait(/^§PDFHIST-STATE|^§PDFHIST-OPEN/, n, 8000); await sleep(400); } return { n: n, line: l }; };
  T.ui = function () {
    return pg.evaluate(function () {
      var S = window.PdfPage.state, pw = document.getElementById('pw'), pwin = document.getElementById('pw-in'), pr = pwin.getBoundingClientRect(), mk = document.getElementById('mk'), v = document.getElementById('mk-verdict'), vals = {};
      Array.prototype.forEach.call(document.querySelectorAll('#mk .mk-v[data-role]'), function (x) { vals[x.dataset.role] = x.dataset.value || ''; });
      return { stat: document.getElementById('stat').textContent, promptShown: getComputedStyle(pw).display !== 'none' && pr.width > 0 && pr.height > 0, promptType: pwin.type, docOpen: !!S.doc, bytes: S.bytes ? S.bytes.length : 0, pages: document.querySelectorAll('.pg').length, edits: S.edits, entries: S.lines.length,
        pdfBtn: !document.getElementById('b-pdf').disabled, xlsxBtn: !document.getElementById('b-xlsx').disabled, sheetBtn: !document.getElementById('b-sheet').disabled, markBtn: !document.getElementById('b-mark').disabled,
        verdict: (document.getElementById('verdict') || {}).textContent || '', panel: !!mk && !mk.hidden, vals: vals, say: v ? v.textContent : null, vkind: v ? v.dataset.verdict : null, marks: S.marks ? S.marks.tpl : null, ptr: window.__ptr };
    });
  };
  T.b64 = function (prop) { return pg.evaluate(function (p) { var u = window.PdfPage.state[p]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); };
  T.sheetOfPage = function () { return pg.evaluate(function () { var S = window.PdfPage.state, R = S.read || (S.layer && S.layer.R); if (!R) return null; var o = {}; Object.keys(R.sheet).forEach(function (a) { var c = R.sheet[a]; o[a] = { t: c.t, v: c.v, f: c.f || null, text: c.text }; }); return o; }); };
  T.grid = function () { return pg.evaluate(function () { var o = {}; Array.prototype.forEach.call(document.querySelectorAll('#grid td[data-a]'), function (td) { o[td.dataset.a] = td.textContent; }); return o; }); };
  return T;
}
// a thumb taps where the element IS (page.tap scrolls under a sticky bar; a mouse is never used on the phone)
async function thumb(T, sel) {
  var r = await T.pg.evaluate(function (s) { var e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); return true; }, sel);
  if (!r) throw new Error('nothing to tap at ' + sel); await sleep(150);
  var b = await T.pg.evaluate(function (s) { var r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel); await T.pg.touchscreen.tap(b.x, b.y);
}
function openedFile(bytes, password) { return PO.open(pdfjs, bytes, password ? { password: password } : undefined); }

// ═══ the files LibreOffice makes (D1) and reads (D2) ═══
var LOPROFILE = 'file://' + path.join(TMP, 'lo_profile'), PW_OPEN = 'open-sesame';
function loProfile() {   // its OWN profile (never the owner's); formulas are always recalculated on load, so a result read back is LibreOffice's own sum
  var d = path.join(TMP, 'lo_profile', 'user'); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'registrymodifications.xcu'), '<?xml version="1.0" encoding="UTF-8"?>\n<oor:items xmlns:oor="http://openoffice.org/2001/registry" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">\n' +
    '<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="OOXMLRecalcMode" oor:op="fuse"><value>0</value></prop></item>\n<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="ODFRecalcMode" oor:op="fuse"><value>0</value></prop></item>\n</oor:items>\n');
}
function soffice(args, outdir) {
  var r = cp.spawnSync(SOFFICE, ['-env:UserInstallation=' + LOPROFILE, '--headless', '--norestore'].concat(args, ['--outdir', outdir]), { encoding: 'utf8', env: loEnv(), timeout: 180000 });
  return { status: r.status, out: String(r.stdout || '') + String(r.stderr || '') };
}
function fodt() {   // a small statement written as text: one table of figures that add up (Oak 2 x 61.75, Elm 3 x 10.00), figures right-aligned
  var NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"';
  var cell = function (t, right) { return '<table:table-cell><text:p' + (right ? ' text:style-name="P1"' : '') + '>' + t + '</text:p></table:table-cell>'; }, row = function (a) { return '<table:table-row>' + a.map(function (t, i) { return cell(t, i > 0); }).join('') + '</table:table-row>'; };
  return '<?xml version="1.0" encoding="UTF-8"?>\n<office:document ' + NS + ' office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text"><office:automatic-styles>' +
    '<style:style style:name="T1" style:family="table"><style:table-properties style:width="16cm" table:align="left"/></style:style><style:style style:name="C1" style:family="table-column"><style:table-column-properties style:column-width="6cm"/></style:style>' +
    '<style:style style:name="C2" style:family="table-column"><style:table-column-properties style:column-width="3.3cm"/></style:style><style:style style:name="P1" style:family="paragraph"><style:paragraph-properties fo:text-align="end"/></style:style></office:automatic-styles>' +
    '<office:body><office:text><text:p>Locked Garden Co</text:p><text:p>Statement 2026</text:p><table:table table:name="T" table:style-name="T1"><table:table-column table:style-name="C1"/><table:table-column table:style-name="C2" table:number-columns-repeated="3"/>' +
    row(['Item', 'Qty', 'Price', 'Amount']) + row(['Oak', '2', '61.75', '123.50']) + row(['Elm', '3', '10.00', '30.00']) + row(['Total', '', '', '153.50']) + '</table:table></office:text></office:body></office:document>\n';
}
function makeFixtures() {
  var d = path.join(TMP, 'fx'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'statement.fodt'), fodt()); loProfile();
  var mk = function (name, filter) { var o = path.join(d, name); fs.mkdirSync(o, { recursive: true }); var r = soffice(['--convert-to', filter, path.join(d, 'statement.fodt')], o), f = path.join(o, 'statement.pdf'); return { r: r, file: fs.existsSync(f) ? f : null }; };
  var plain = mk('plain', 'pdf'), enc = mk('enc', 'pdf:writer_pdf_Export:{"EncryptFile":{"type":"boolean","value":"true"},"DocumentOpenPassword":{"type":"string","value":"' + PW_OPEN + '"}}'),
    own = mk('own', 'pdf:writer_pdf_Export:{"RestrictPermissions":{"type":"boolean","value":"true"},"PermissionPassword":{"type":"string","value":"owner-only"},"Changes":{"type":"long","value":"0"}}');
  return { plain: plain.file, enc: enc.file, own: own.file, logs: [plain.r.out, enc.r.out, own.r.out] };
}
function infoOf(f, pw) { var r = cp.spawnSync('pdfinfo', (pw ? ['-upw', pw] : []).concat([f]), { encoding: 'utf8' }); return { status: r.status, enc: (/Encrypted:\s+(.*)/.exec(r.stdout || '') || [])[1] || '' }; }

// ═══ LibreOffice reads an .xlsx: soffice --convert-to fods (flat ODS) -> sheets { name, hidden, cells{A1:{kind,value,formula,text}} } ═══
var un = function (s) { return String(s).replace(/<text:s[^>]*\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCodePoint(parseInt(n, 16)); }).replace(/&#(\d+);/g, function (_, n) { return String.fromCodePoint(Number(n)); }).replace(/&amp;/g, '&'); };
function colName(n) { var s = ''; for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }
function attr(h, k) { var m = new RegExp('(?:^|\\s)' + k.replace(/[:.]/g, '\\$&') + '="([^"]*)"').exec(h); return m ? m[1] : null; }
function readFods(file) {
  var x = fs.readFileSync(file, 'utf8'), hiddenStyle = {};
  (x.match(/<style:style [^>]*style:family="table"[^>]*>[\s\S]*?<\/style:style>/g) || []).forEach(function (s) { var nm = attr(s.slice(0, s.indexOf('>')), 'style:name'); if (/<style:table-properties[^>]*table:display="false"/.test(s)) hiddenStyle[nm] = true; });
  var sheets = [], parts = x.split(/<table:table\s/).slice(1);
  parts.forEach(function (t) {
    var head = t.slice(0, t.indexOf('>')), body = t.split('</table:table>')[0], sh = { name: un(attr(head, 'table:name') || ''), hidden: !!hiddenStyle[attr(head, 'table:style-name')], cells: {} }, r = 0;
    body.split(/<table:table-row\b/).slice(1).forEach(function (rw) {
      var rh = rw.slice(0, rw.indexOf('>')), rrep = Number(attr(rh, 'table:number-rows-repeated') || 1), c = 0;
      rw.split(/<table:table-cell\b|<table:covered-table-cell\b/).slice(1).forEach(function (cl) {
        var h = cl.slice(0, cl.indexOf('>')), crep = Number(attr(h, 'table:number-columns-repeated') || 1), vt = attr(h, 'office:value-type');
        if (vt && rrep === 1) { var ps = cl.split(/<text:p[^>]*>/).slice(1).map(function (p) { return un(p.split('</text:p>')[0]); }); for (var k = 0; k < crep && k < 50; k++) sh.cells[colName(c + k) + (r + 1)] = { kind: vt, value: attr(h, 'office:value') != null ? Number(attr(h, 'office:value')) : null, formula: attr(h, 'table:formula'), text: ps.join('\n') }; }
        c += crep;
      }); r += rrep;
    }); sheets.push(sh);
  });
  return { sheets: sheets };
}
var CALC = null;
function hasCalc() {   // does THIS LibreOffice have Calc? a one-row csv is converted to .xlsx and read back to .fods (a Writer-only install cannot load any spreadsheet)
  if (CALC !== null) return CALC; loProfile(); var d = path.join(TMP, 'calc_probe'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'p.csv'), 'a,b\n1,2\n');
  var r = soffice(['--convert-to', 'xlsx', path.join(d, 'p.csv')], d), r2 = fs.existsSync(path.join(d, 'p.xlsx')) ? soffice(['--convert-to', 'fods', path.join(d, 'p.xlsx')], d) : null; return (CALC = !!r2 && fs.existsSync(path.join(d, 'p.fods')));
}
function loRead(xlsxFile, tag) {
  var o = path.join(TMP, 'lo_out_' + tag); fs.mkdirSync(o, { recursive: true }); var r = soffice(['--convert-to', 'fods', xlsxFile], o), f = path.join(o, path.basename(xlsxFile).replace(/\.xlsx$/, '.fods'));
  return fs.existsSync(f) ? readFods(f) : { error: r.out.slice(0, 300) };
}

// ═══ D1 LOCKED ═══
async function phaseD1(br, S) {
  if (!HAVE.soffice) { say('  §PDFSTANDALONE-NOTE case=D1 LibreOffice (soffice) is not installed: nothing to judge'); return; }
  var F = makeFixtures(); say('  §PDFSTANDALONE-FIXTURES soffice="' + SOFFICE_VERSION + '" plain=' + (F.plain ? fs.statSync(F.plain).size : null) + ' enc=' + (F.enc ? fs.statSync(F.enc).size : null) + ' own=' + (F.own ? fs.statSync(F.own).size : null) + ' (made at run time by soffice --headless --convert-to pdf:writer_pdf_Export, own profile; no binary committed)');
  if (!F.plain || !F.enc || !F.own) { check('D1', 'fixtures', 'LibreOffice made the three PDFs (plain, open password, owner password only)', false, { logs: F.logs.map(function (l) { return l.slice(0, 160); }) }); return; }
  var iPlain = infoOf(F.plain), iEnc = infoOf(F.enc, PW_OPEN), iEncNo = infoOf(F.enc), iOwn = infoOf(F.own);
  check('D1', 'fixtures-are-locked', 'the fixtures are what they should be, read by poppler (independent of this page): the plain twin is not encrypted; the open-password file is encrypted, poppler refuses it without the password and opens it with it; the owner-password file is encrypted and opens without one', iPlain.enc === 'no' && /^yes/.test(iEnc.enc) && iEnc.status === 0 && iEncNo.status !== 0 && /^yes/.test(iOwn.enc) && iOwn.status === 0, { plain: iPlain.enc, enc: iEnc.enc, encNoPw: iEncNo.status, own: iOwn.enc, ownStatus: iOwn.status });
  var origEnc = fs.readFileSync(F.enc), origOwn = fs.readFileSync(F.own), shaEnc = sha(origEnc), shaOwn = sha(origOwn);

  // the unlocked twin: the reference sheet, and the red control (an unlocked file takes an edit)
  var Tp = await openPage(br, S.base); await Tp.goto(); var pOpen = await Tp.pick(F.plain);
  await Tp.pg.click('#b-sheet'); await Tp.wait(/^§PDFED-READ/, pOpen.n, 10000); await sleep(300); var gridPlain = await Tp.grid(), uPlain = await Tp.ui();
  var nE = Tp.logs.length, cellD2 = Object.keys(gridPlain).filter(function (a) { return gridPlain[a] === '123.50'; })[0], editedOk = false;
  if (cellD2) { await Tp.pg.click('.el-t[data-cell="' + cellD2 + '"]', { clickCount: 2 }); await Tp.pg.waitForSelector('.el-ed input', { timeout: 5000 }).catch(function () {}); await Tp.pg.keyboard.down('Control'); await Tp.pg.keyboard.press('KeyA'); await Tp.pg.keyboard.up('Control'); await Tp.pg.keyboard.type('125.00'); await Tp.pg.keyboard.press('Enter'); editedOk = !!(await Tp.wait(/^§EDSHEET-EDIT .*ok=true/, nE, 15000)); }
  var uPlain2 = await Tp.ui(); await Tp.ctx.close();
  check('D1', 'red-control-unlocked-twin-takes-an-edit', 'the unlocked twin of the same statement DOES take an edit (a figure typed over on the page, §EDSHEET-EDIT ok=true, edits=1, Download PDF on): so the refusals below are the lock\'s doing, not a broken harness', !!cellD2 && editedOk && uPlain2.edits === 1 && uPlain2.pdfBtn, { cellD2: cellD2, editedOk: editedOk, edits: uPlain2.edits });

  // the locked file: the page ASKS (no browser dialog), a wrong password is said, Cancel leaves nothing open
  var T = await openPage(br, S.base), ok = await T.goto(); check('D1', 'boot', 'the page boots (§PDFED-BOOT)', !!ok, ok);
  var o1 = await T.pick(F.enc, /^§PDFED-OPEN ok=false named=needs-password/); await sleep(300); var u1 = await T.ui();
  check('D1', 'asks-in-the-page', 'a locked file: the page asks in ITSELF - a visible password field (type=password) with Unlock and Cancel, the words "This PDF is locked. Type its password.", NO browser dialog, nothing open (no document, 0 pages, grid / Download / Mark off)', /named=needs-password/.test(o1.line || '') && u1.promptShown && u1.promptType === 'password' && /^This PDF is locked\. Type its password\.$/.test(u1.stat) && !T.dialogs.length && !u1.docOpen && u1.pages === 0 && !u1.sheetBtn && !u1.xlsxBtn && !u1.markBtn && !u1.pdfBtn && !!(await T.pg.$('#pw-no')), { line: o1.line, u: u1, dialogs: T.dialogs });
  var nW = T.logs.length; await T.pg.type('#pw-in', 'not-the-password'); await T.pg.click('#pw-go'); var wl = await T.wait(/^§PDFED-OPEN ok=false named=wrong-password/, nW, 15000); await sleep(300); var u2 = await T.ui();
  check('D1', 'wrong', 'a wrong password is said in words - "That password is not correct. Try again." - the prompt stays, nothing is open, no browser dialog', !!wl && /^That password is not correct\. Try again\.$/.test(u2.stat) && u2.promptShown && !u2.docOpen && u2.pages === 0 && !T.dialogs.length, { line: wl, stat: u2.stat, shown: u2.promptShown, open: u2.docOpen });
  var nC = T.logs.length; if (await T.pg.$('#pw-no')) await T.pg.click('#pw-no'); var cl = await T.wait(/^§PDFPW-CANCEL/, nC, 5000); await sleep(200); var u3 = await T.ui(), nAfter = T.logs.length;
  await T.pg.evaluate(function () { document.getElementById('pw-go').click(); }); await sleep(1500);   // even a stray press of Unlock after Cancel opens nothing: the file was let go
  var u3b = await T.ui(), reopened = T.since(/^§PDFED-OPEN /, nAfter);
  check('D1', 'cancel', 'Cancel leaves nothing open: the prompt is gone, no document, 0 pages, no bytes kept, the buttons off, the words say "Cancelled. No file is open", and a stray Unlock afterwards opens nothing (0 new §PDFED-OPEN)', !!cl && !u3.promptShown && !u3.docOpen && u3.pages === 0 && u3.bytes === 0 && !u3.sheetBtn && !u3.xlsxBtn && !u3.markBtn && !u3.pdfBtn && /^Cancelled\. No file is open/.test(u3.stat) && !u3b.docOpen && u3b.pages === 0 && !reopened.length, { cl: cl, u3: u3, reopenedLogs: reopened });

  // the right password: shown, read
  await T.pick(F.enc, /^§PDFED-OPEN ok=false named=needs-password/); await T.pg.type('#pw-in', PW_OPEN); var nU = T.logs.length; await T.pg.click('#pw-go'); var ol = await T.wait(/^§PDFED-OPEN ok=true/, nU, 20000); await T.wait(/^§PDFHIST-STATE|^§PDFHIST-OPEN/, nU, 8000); await sleep(600); var u4 = await T.ui();
  var drawn = await T.pg.evaluate(function () { var c = document.querySelector('.pg[data-p="1"] canvas'); return !!c && c.width > 0 && document.querySelector('.pg[data-p="1"]').dataset.drawn === '1'; });
  check('D1', 'unlock-shows', 'the right password opens the file: §PDFED-OPEN ok=true, one page drawn on a canvas, the prompt gone, and the words say it is password-protected and cannot be edited', !!ol && /pages=1/.test(ol) && u4.docOpen && u4.pages === 1 && drawn && !u4.promptShown && /Password-protected: it can be read and saved as it is, not edited\./.test(u4.stat), { ol: ol, drawn: drawn, stat: u4.stat });
  await T.pg.click('#b-sheet'); await T.wait(/^§PDFED-READ/, nU, 10000); await sleep(400); var gridEnc = await T.grid(), u5 = await T.ui(), tx = HAVE.text ? cp.spawnSync('pdftotext', ['-upw', PW_OPEN, '-raw', F.enc, '-'], { encoding: 'utf8' }).stdout : '';
  var nums = (tx.match(/\d+(?:\.\d+)?/g) || []), gridVals = Object.keys(gridEnc).map(function (a) { return gridEnc[a]; });
  check('D1', 'read-as-sheet', 'Read as sheet works on the locked file: the grid is cell for cell the unlocked twin\'s (' + Object.keys(gridPlain).length + ' cells), every figure poppler reads from it with the password (' + nums.length + ') is in the grid, and the verdict line is the twin\'s', Object.keys(gridPlain).length >= 12 && J(gridEnc) === J(gridPlain) && nums.length >= 8 && nums.every(function (n) { return gridVals.some(function (g) { return new RegExp('(^|[^0-9.])' + n.replace('.', '\\.') + '($|[^0-9])').test(g.replace(/,/g, '')); }); }) && u5.verdict === uPlain.verdict && u5.verdict.length > 0, { enc: Object.keys(gridEnc).length, plain: Object.keys(gridPlain).length, nums: nums, verdict: u5.verdict.slice(0, 80), twin: uPlain.verdict.slice(0, 80) });

  // an edit is refused by name, in the words of §38, and the bytes stay
  var WORDS = 'this PDF is password-protected: saving an edit would remove its protection', before = await T.b64('bytes'), entriesBefore = (await T.ui()).entries, nL = T.logs.length;
  var lockedRuns = await T.pg.$$eval('.el-t.lk', function (es) { return es.length; }), lockedAll = await T.pg.$$eval('.el-t', function (es) { return es.length && es.every(function (e) { return e.classList.contains('lk') && /password-protected/.test(e.title) && e.dataset.lock === 'encrypted'; }); });
  var numCell = Object.keys(gridEnc).filter(function (a) { return gridEnc[a] === '123.50'; })[0]; await T.pg.click('.el-t.lk'); await sleep(500); var statPage = (await T.ui()).stat, lockLog = T.since(/^§EDSHEET-LOCKED/, nL)[0];
  var nG = T.logs.length; await T.pg.click('#grid td[data-a="' + numCell + '"]', { clickCount: 2 }); await T.pg.waitForSelector('#grid td[data-a="' + numCell + '"] input', { timeout: 4000 }).catch(function () {}); await T.pg.keyboard.down('Control'); await T.pg.keyboard.press('KeyA'); await T.pg.keyboard.up('Control'); await T.pg.keyboard.type('125.00'); await T.pg.keyboard.press('Enter');
  var gl = await T.wait(/^§PDFWR-EDIT .*ok=false/, nG, 15000); await sleep(400); var statGrid = (await T.ui()).stat, after = await T.b64('bytes'), u6 = await T.ui();
  check('D1', 'edit-refused', 'an EDIT of the locked file is refused by name in the words of §38 - on the page (every text locked, "Locked: ' + WORDS + '.") and in the grid ("' + numCell + ' was not changed: ' + WORDS + '."): bytes unchanged (same content), 0 edits, no history entry added by the attempt, no browser dialog', lockedRuns > 10 && lockedAll && statPage === 'Locked: ' + WORDS + '.' && /^§EDSHEET-LOCKED .*lock=encrypted/.test(lockLog || '') && !!gl && statGrid === numCell + ' was not changed: ' + WORDS + '.' && before === after && u6.edits === 0 && u6.entries === entriesBefore && !T.dialogs.length && /^§PDFWR-EDIT .*reason=encrypted/.test(gl || ''), { lockedRuns: lockedRuns, lockedAll: lockedAll, statPage: statPage, statGrid: statGrid, gl: gl, sameBytes: before === after, edits: u6.edits, entries: u6.entries, entriesBefore: entriesBefore });
  // Download PDF of the unedited locked file: the original bytes, still locked
  var dir = await T.dl('dl_enc'), nD = T.logs.length; await T.pg.click('#b-pdf'); var dn = await T.wait(/^§PDFWR-DOWNLOAD/, nD, 15000), f = await T.saved(dir, 'statement.pdf'), got = f ? fs.readFileSync(f) : null;
  check('D1', 'download', 'Download PDF of the unedited locked file hands back the ORIGINAL bytes under its own name (statement.pdf, sha-256 equal to the file LibreOffice wrote, ' + origEnc.length + ' bytes); it is still encrypted and poppler opens it with the password and not without; the page says "Saved exactly as it came"', !!dn && !!got && sha(got) === shaEnc && infoOf(f, PW_OPEN).status === 0 && /^yes/.test(infoOf(f, PW_OPEN).enc) && infoOf(f).status !== 0 && /^Saved exactly as it came: this PDF is password-protected/.test((await T.ui()).stat), { dn: dn, saved: !!got, sameSha: got ? sha(got) === shaEnc : null, name: f && path.basename(f) });
  var errs = T.errs.slice(), dlg = T.dialogs.slice(); await T.ctx.close();
  check('D1', 'no-page-errors', 'no page error and no browser dialog in the whole locked-file run', !errs.length && !dlg.length, { errs: errs, dialogs: dlg });

  // owner password only: opens without a prompt; the same refusal; the same bytes back
  var T2 = await openPage(br, S.base); await T2.goto(); var oo = await T2.pick(F.own); await sleep(300); var uo = await T2.ui(); await T2.pg.click('#b-sheet'); await T2.wait(/^§PDFED-READ/, oo.n, 10000); await sleep(300);
  var gridOwn = await T2.grid(), nO = T2.logs.length, numO = Object.keys(gridOwn).filter(function (a) { return gridOwn[a] === '123.50'; })[0];
  await T2.pg.click('.el-t.lk'); await sleep(400); var sO = (await T2.ui()).stat, dirO = await T2.dl('dl_own'); await T2.pg.click('#b-pdf'); await T2.wait(/^§PDFWR-DOWNLOAD/, nO, 15000); var fo = await T2.saved(dirO, 'statement.pdf'), gotO = fo ? fs.readFileSync(fo) : null; await T2.ctx.close();
  check('D1', 'owner-password-only', 'a file with only an OWNER password opens with no prompt (no password field shown), reads as the same sheet, an edit is refused in the same words, and Download PDF returns its original bytes (sha-256 equal)', !!oo.line && uo.docOpen && !uo.promptShown && J(gridOwn) === J(gridPlain) && sO === 'Locked: ' + WORDS + '.' && !!gotO && sha(gotO) === shaOwn, { open: uo.docOpen, prompt: uo.promptShown, sameGrid: J(gridOwn) === J(gridPlain), stat: sO, sameSha: gotO ? sha(gotO) === shaOwn : null });
}

// ═══ the marking session, desktop (mouse) or phone (touch): the presses of PRESSES on the sample invoice, then Download PDF and Download .xlsx ═══
async function mark(br, S, phone) {
  var T = await openPage(br, S.base, { phone: phone }); await T.goto(); var tag = phone ? 'phone' : 'desktop', out = { T: T, tag: tag };
  var click = function (sel) { return phone ? thumb(T, sel) : T.pg.click(sel); };
  var press = async function (where, role, cell) {
    var n = T.logs.length, sel = '#mk .mk-r[data-where="' + where + '"][data-role="' + role + '"]';
    await click(sel); var act = await T.wait(new RegExp('^§PDFMARKS-ACTIVE role=' + role), n, 5000); if (!act) throw new Error(tag + ': the role button ' + role + ' did not answer a press');
    var csel = '.mk-c[data-a="' + cell + '"]'; await T.pg.waitForSelector(csel, { timeout: 5000 }).catch(function () { throw new Error(tag + ': no candidate ' + csel); });
    await click(csel); var v = await T.wait(/^§PDFMARKS-VERDICT/, n, 6000); await sleep(150); return v;
  };
  var n0 = T.logs.length; await click('#b-sample-inv'); await T.wait(/^§PDFED-OPEN ok=true/, n0, 20000); await T.wait(/^§PDFHIST-STATE|^§PDFHIST-OPEN/, n0, 8000); await sleep(400);
  // the unmarked .xlsx of the sample invoice (the same page, before any mark)
  var dir0 = await T.dl('dl_' + tag + '_sample'), nX0 = T.logs.length; await click('#b-xlsx'); await T.wait(/^§PDFED-XLSX/, nX0, 15000); out.sampleXlsx = await T.saved(dir0, 'sample_invoice_page1.xlsx'); out.samplePage = await T.sheetOfPage();
  var n1 = T.logs.length; await click('#b-mark'); await T.wait(/^§PDFMARKS-SHOW/, n1, 15000); await sleep(300);
  var nK = T.logs.length; await click('#mk input[name="mk-kind"][value="customer"]'); await T.wait(/^§PDFMARKS-VERDICT why=kind/, nK, 5000); out.presses = 0; out.last = null;
  for (var i = 0; i < PRESSES.length; i++) {
    var p = PRESSES[i];
    if (p[0] === 'DATEFMT') { var nD = T.logs.length; await click('#mk-datefmt'); await T.pg.evaluate(function () { document.getElementById('mk-datefmt').select(); }); await T.pg.keyboard.type('dd/MM/yyyy'); await T.pg.keyboard.press('Tab'); await T.wait(/^§PDFMARKS-VERDICT why=date-format/, nD, 5000); await sleep(150); continue; }
    out.last = await press(p[0], p[1], p[2]); out.presses++;
  }
  await T.wait(/^§PDFMARKS-RECORDED/, nK, 5000); await sleep(600); out.ui = await T.ui();
  var dir = await T.dl('dl_' + tag + '_marked'), nP = T.logs.length; await click('#b-pdf'); await T.wait(/^§PDFWR-DOWNLOAD/, nP, 15000); out.pdf = await T.saved(dir, 'sample_invoice_edited.pdf');
  var nX = T.logs.length; await click('#b-xlsx'); await T.wait(/^§PDFED-XLSX/, nX, 15000); out.xlsx = await T.saved(dir, 'sample_invoice_page1.xlsx');
  out.pageSheet = await T.sheetOfPage(); out.lines = await T.pg.evaluate(function () { return window.PdfPage.state.lines.slice(); }); out.mkDownload = T.since(/^§PDFMARKS-DOWNLOAD/, nP)[0]; out.ptr = (await T.ui()).ptr; out.errs = T.errs.slice();
  return out;
}
async function marksOf(file) { var d = await openedFile(new Uint8Array(fs.readFileSync(file))); return { raw: d.attachments[PO.MARKS] ? new TextDecoder().decode(d.attachments[PO.MARKS]) : null, att: Object.keys(d.attachments).sort() }; }

// ═══ D2 SPREADSHEET: LibreOffice reads what the page saved ═══
function sameFigure(a, b) { return typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)); }
function compareSheet(page, lo) {   // every cell of the page's sheet vs LibreOffice's: figures, strings, formulas and their results
  var bad = [], nums = 0, strs = 0, fx = 0, fxRes = 0;
  Object.keys(page).forEach(function (a) {
    var p = page[a], c = lo.cells[a]; if (!c) { bad.push(a + ': absent in LibreOffice'); return; }
    if (p.t === 'n') { nums++; if (c.kind !== 'float' && c.kind !== 'currency' && c.kind !== 'percentage') bad.push(a + ': LibreOffice reads a ' + c.kind + ', the page has a number'); else if (!sameFigure(p.v, c.value)) bad.push(a + ': page ' + p.v + ' vs LibreOffice ' + c.value); }
    else { strs++; if (c.kind !== 'string' || c.text !== String(p.v)) bad.push(a + ': page "' + p.v + '" vs LibreOffice "' + c.text + '"'); }
    if (p.f) { fx++; if (!c.formula) bad.push(a + ': the page holds the formula ' + p.f + ', LibreOffice has none'); else if (sameFigure(p.v, c.value)) fxRes++; else bad.push(a + ': formula ' + p.f + ' gives ' + c.value + ' in LibreOffice, the page has ' + p.v); }
  });
  return { bad: bad, extra: Object.keys(lo.cells).filter(function (a) { return !page[a]; }), nums: nums, strs: strs, fx: fx, fxRes: fxRes };
}
async function phaseD2(br, S, D) {
  if (!HAVE.soffice || !hasCalc()) { say('  §PDFSTANDALONE-NOTE case=D2 not judged: this LibreOffice (' + SOFFICE + ') has no Calc, so it cannot open any .xlsx ("source file could not be loaded"); fix: sudo apt install libreoffice-calc, or sh pdf/tests/lo_calc_overlay.sh (no root)'); return; }
  loProfile(); say('  §PDFSTANDALONE-LO version="' + SOFFICE_VERSION + '" profile=own(temp) recalc-on-load=always cmd="soffice -env:UserInstallation=<temp> --headless --convert-to fods <file>.xlsx"');
  // the sample report (the trial balance, with formulas), downloaded from the page
  var T = await openPage(br, S.base); await T.goto(); var n0 = T.logs.length; await T.pg.click('#b-sample'); await T.wait(/^§PDFED-OPEN ok=true/, n0, 20000); await T.wait(/^§PDFHIST-STATE|^§PDFHIST-OPEN/, n0, 8000); await sleep(500);
  var dir = await T.dl('dl_tb'), nX = T.logs.length; await T.pg.click('#b-xlsx'); await T.wait(/^§PDFED-XLSX/, nX, 15000); var tbX = await T.saved(dir, 'sample_trial_balance_page1.xlsx'), tbPage = await T.sheetOfPage(); await T.ctx.close();
  // red controls: the comparison CAN say no, and LibreOffice's result is its OWN (a formula saved with a WRONG cached result is read back right)
  var XL = require(path.join(ERP, 'xlsx.mini.min.js')), cdir = path.join(TMP, 'ctl'); fs.mkdirSync(cdir, { recursive: true });
  var wsC = { A1: { t: 'n', v: 2 }, A2: { t: 'n', v: 3 }, A3: { t: 'n', v: 999, f: 'SUM(A1:A2)' }, '!ref': 'A1:A3' }, wbC = XL.utils.book_new(); XL.utils.book_append_sheet(wbC, wsC, 'Report'); fs.writeFileSync(path.join(cdir, 'wrong_cache.xlsx'), Buffer.from(XL.write(wbC, { type: 'array', bookType: 'xlsx' })));
  var loC = loRead(path.join(cdir, 'wrong_cache.xlsx'), 'ctl'), cA3 = loC.sheets && loC.sheets[0] && loC.sheets[0].cells.A3;
  check('D2', 'red-control-libreoffice-recalculates', 'the instrument is LibreOffice\'s own sum: a workbook whose formula SUM(A1:A2) was saved with the WRONG cached result 999 is read back by LibreOffice as 5 (it recalculated on load), so a formula result read below is not just the page\'s own number echoed back', !!cA3 && cA3.formula && sameFigure(cA3.value, 5), cA3);
  var doctored = JSON.parse(J(tbPage)), k0 = Object.keys(doctored).filter(function (a2) { return doctored[a2].t === 'n'; })[0]; doctored[k0].v += 1;
  var loT = loRead(tbX, 'ctl2'), cmpT = compareSheet(doctored, loT.sheets.filter(function (x) { return x.name === 'Report'; })[0]);
  check('D2', 'red-control-comparison-says-no', 'the comparison can fail: one figure of the page\'s sheet changed by 1 (' + k0 + ') is reported as a difference against the same file', cmpT.bad.length === 1 && new RegExp('^' + k0 + ':').test(cmpT.bad[0]), cmpT.bad.slice(0, 3));
  var cases = [['report', tbX, tbPage, ['Report', '_door_source']], ['invoice', D.sampleXlsx, D.samplePage, ['Report', '_door_source']], ['marked', D.xlsx, D.pageSheet, ['Report', '_door_source', '_door_history', '_door_tags']]];
  for (var i = 0; i < cases.length; i++) {
    var nm = cases[i][0], file = cases[i][1], page = cases[i][2], names = cases[i][3];
    if (!file || !page) { check('D2', nm + '-downloaded', 'the page handed back its .xlsx (' + nm + ')', false, { file: file, page: !!page }); continue; }
    var lo = loRead(file, nm); if (lo.error) { check('D2', nm + '-opens', 'LibreOffice opens the downloaded .xlsx (' + nm + ')', false, lo.error); continue; }
    var rep = lo.sheets.filter(function (s) { return s.name === 'Report'; })[0], cmp = rep ? compareSheet(page, rep) : null;
    check('D2', nm + '-figures', 'LibreOffice opens the .xlsx of the ' + nm + ' and its sheet "Report" equals the page\'s: ' + Object.keys(page).length + ' cells, ' + (cmp ? cmp.nums : '?') + ' figures and ' + (cmp ? cmp.strs : '?') + ' texts equal, nothing missing, nothing extra', !!rep && !cmp.bad.length && !cmp.extra.length && cmp.nums > 3, cmp ? { bad: cmp.bad.slice(0, 5), extra: cmp.extra.slice(0, 5) } : 'no sheet Report');
    if (nm === 'report') check('D2', 'report-formulas', 'the formulas of the sample report (' + (cmp ? cmp.fx : 0) + ' cells, the totals) are formulas in LibreOffice and its OWN recalculated result equals the page\'s value in each (' + (cmp ? cmp.fxRes : 0) + ' of ' + (cmp ? cmp.fx : 0) + ')', !!cmp && cmp.fx >= 2 && cmp.fxRes === cmp.fx, { fx: cmp && cmp.fx, same: cmp && cmp.fxRes, bad: cmp && cmp.bad.slice(0, 4) });
    var sn = lo.sheets.map(function (s) { return s.name; }), vis = lo.sheets.filter(function (s) { return !s.hidden; }).map(function (s) { return s.name; }), hid = lo.sheets.filter(function (s) { return s.hidden; }).map(function (s) { return s.name; });
    check('D2', nm + '-hidden', 'the sheets as LibreOffice shows them: ' + J(names) + ' present; "Report" visible, every _door_* sheet hidden (read from LibreOffice\'s own flat-ODS table:display, not SheetJS)', J(sn.slice().sort()) === J(names.slice().sort()) && J(vis) === J(['Report']) && J(hid.slice().sort()) === J(names.filter(function (x) { return x !== 'Report'; }).sort()), { sheets: sn, visible: vis, hidden: hid });
    if (nm === 'marked') {
      var tg = lo.sheets.filter(function (s) { return s.name === '_door_tags'; })[0], hs = lo.sheets.filter(function (s) { return s.name === '_door_history'; })[0], marksText = D.ui && D.ui.marks ? J(D.ui.marks) : null, a1 = tg && tg.cells.A1 ? tg.cells.A1.text : null;
      var parsed = null; try { parsed = JSON.parse(a1); } catch (e) { /* not JSON: the check fails below */ }
      check('D2', 'marked-tags-read-back', 'the marks come back through LibreOffice: the hidden sheet _door_tags, cell A1, read by LibreOffice, is exactly the marks text the page embedded (the engine\'s template: partner B3, date B5 dd/MM/yyyy, number B4, subtotal E11, total E12, lines 8-9 in A-E)', a1 === marksText && !!parsed && canon(parsed) === canon(EXPECT_TPL), { a1: (a1 || '').slice(0, 120), want: (marksText || '').slice(0, 120) });
      var rows = {}; if (hs) Object.keys(hs.cells).forEach(function (a) { var m = /^([A-Z]+)(\d+)$/.exec(a), ci = m[1].split('').reduce(function (n, ch) { return n * 26 + ch.charCodeAt(0) - 64; }, 0); rows[Number(m[2])] = rows[Number(m[2])] || []; rows[Number(m[2])].push([ci, hs.cells[a].text]); });
      var lines = Object.keys(rows).map(Number).sort(function (x, y) { return x - y; }).map(function (r) { return rows[r].sort(function (x, y) { return x[0] - y[0]; }).map(function (c) { return c[1]; }).join(''); }), ver = lines.length ? await H.verify(lines) : { ok: false };
      check('D2', 'marked-history-read-back', 'the history comes back through LibreOffice: the hidden sheet _door_history, read by LibreOffice and re-joined (one entry per row, cut in chunks across columns), is the page\'s ' + D.lines.length + ' history lines byte for byte and verifies (erp/sheet_history)', lines.length === D.lines.length && lines.length > 1 && lines.every(function (l, k) { return l === D.lines[k]; }) && ver.ok === true, { got: lines.length, want: D.lines.length, verify: ver.ok });
      check('D2', 'marked-hidden-flag', 'the three hidden sheets are the ONLY hidden ones and none is merely "visible": exactly ' + J(names.filter(function (x) { return x !== 'Report'; })) + ' hidden in LibreOffice', J(hid.slice().sort()) === J(['_door_history', '_door_source', '_door_tags']), { hidden: hid });
    }
  }
  say('  §PDFSTANDALONE-WPS not judged: WPS has no headless mode here (SHEET_FRONT_DOOR.md §13: it can only be driven as a GUI under Xvfb with xdotool, so no WPS result is claimed and /snap/bin/wps-office.snap was not launched)'.replace('wps-office.snap', 'wps-office.et'));
}

// ═══ D3 PHONE ═══
async function phaseD3(D, P) {
  var pm = await marksOf(P.pdf), dm = await marksOf(D.pdf);
  check('D3', 'touch-is-touch', 'the phone run was pressed by touch only: pointerdowns of type touch (' + P.ptr.touch + ', at least 2 per press of the ' + P.presses + ' marks) with touchstart (' + P.ptr.touchstart + ') and NO mouse pointer (' + P.ptr.mouse + '); the desktop run was the opposite (touch ' + D.ptr.touch + ', mouse ' + D.ptr.mouse + ')', P.ptr.touch >= P.presses * 2 && P.ptr.touchstart >= P.presses * 2 && P.ptr.mouse === 0 && D.ptr.touch === 0 && D.ptr.mouse > 10, { phone: P.ptr, desktop: D.ptr });
  check('D3', 'ready', 'on the phone the last line of the marks panel says "Ready for the ERP: drag the saved file onto it." (verdict READY) - the same as the desktop run', /^Ready for the ERP: drag the saved file onto it\./.test(P.ui.say || '') && P.ui.vkind === 'READY' && /^Ready for the ERP/.test(D.ui.say || '') && D.ui.vkind === 'READY', { phone: P.ui.say, vkind: P.ui.vkind, desktop: D.ui.vkind });
  check('D3', 'marks', 'the marks the page holds after the thumb equal the desktop run\'s marks and the engine\'s template for this invoice (sheet Report, AR Invoice, partner B3, date B5 + dd/MM/yyyy, number B4, subtotal E11, total E12, lines 8 to 9 in A B C D E), and every role shows the same printed value', !!P.ui.marks && canon(P.ui.marks) === canon(D.ui.marks) && canon(P.ui.marks) === canon(EXPECT_TPL) && J(P.ui.vals) === J(D.ui.vals), { phone: P.ui.marks, desktop: D.ui.marks, pv: P.ui.vals });
  check('D3', 'download', 'the PDF the phone downloaded carries the same marks as the desktop\'s: its _door_tags.json is byte for byte the desktop file\'s and the page\'s marks, beside the history; §PDFMARKS-DOWNLOAD says ready=true', !!pm.raw && pm.raw === dm.raw && !!P.ui.marks && pm.raw === J(P.ui.marks) && J(pm.att) === J(['_door_history.jsonl', '_door_tags.json']) && /ready=true/.test(P.mkDownload || ''), { phone: (pm.raw || '').slice(0, 100), desktop: (dm.raw || '').slice(0, 100), dl: P.mkDownload });
  var calc = HAVE.soffice && hasCalc(), lo = calc && P.xlsx ? loRead(P.xlsx, 'phone_marked') : null, tg = lo && !lo.error ? lo.sheets.filter(function (s) { return s.name === '_door_tags'; })[0] : null;
  if (!calc) say('  §PDFSTANDALONE-NOTE case=D3 xlsx-marks-in-libreoffice not judged: this LibreOffice has no Calc'); if (!calc) NOTJUDGED.push('D3.xlsx');
  if (lo) check('D3', 'xlsx-marks-in-libreoffice', 'the .xlsx the phone downloaded, opened by LibreOffice, carries the same marks in its hidden sheet _door_tags (A1 equals the desktop file\'s marks text) and that sheet is hidden', !!tg && tg.hidden && !!tg.cells.A1 && !!D.ui.marks && tg.cells.A1.text === J(D.ui.marks), { found: !!tg, hidden: tg && tg.hidden });
  check('D3', 'no-page-errors', 'no page error in the phone run', !P.errs.length, P.errs);
}

(async function () {
  say('§PDFSTANDALONE-SITE ' + (LIVE ? 'LIVE ' + LIVE : 'local tree') + (MUTANT ? ' mutant=' + MUTANT : '') + ' cases=' + CASES.join(',') + ' soffice="' + SOFFICE_VERSION + '"');
  if (!puppeteer) { say('§PDFSTANDALONE-VERDICT INCONCLUSIVE judged=0 failed=0 (no puppeteer: no browser to drive)'); process.exit(2); }
  var S = await serve(), br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-gpu'], env: Object.assign({}, process.env, { DBUS_SESSION_BUS_ADDRESS: '' }) }), D = null, P = null;
  try {
    var probe = await openPage(br, S.base), booted = await probe.goto(); await probe.ctx.close(); if (!booted) { say('§PDFSTANDALONE-VERDICT INCONCLUSIVE judged=0 failed=0 (the page at ' + S.base + '/pdf/ did not boot)'); await br.close(); S.srv.close(); process.exit(2); }
    var phase = async function (cs, fn) { try { await fn(); } catch (e) { check(cs, 'phase-crashed', 'the ' + cs + ' phase ran to its end (a crash is a failure, and the other phases still run)', false, String(e && e.stack || e).slice(0, 500)); } verdict(cs); };
    if (CASES.indexOf('D1') >= 0) await phase('D1', function () { return phaseD1(br, S); });
    var markFailed = null;
    if (CASES.indexOf('D2') >= 0 || CASES.indexOf('D3') >= 0) { try { D = await mark(br, S, false); await D.T.ctx.close(); } catch (e) { markFailed = e; } }
    if (CASES.indexOf('D2') >= 0) await phase('D2', async function () { if (!D) throw markFailed; await phaseD2(br, S, D); });
    if (CASES.indexOf('D3') >= 0) await phase('D3', async function () { if (!D) throw markFailed; P = await mark(br, S, true); await P.T.ctx.close(); await phaseD3(D, P); });
  } catch (e) { say('§PDFSTANDALONE-CRASH ' + (e && e.stack || e)); ALL.failed++; ALL.judged++; }
  finally { await br.close(); S.srv.close(); }
  // mutants: a child run per mutant must print FAIL for the named check
  var killed = 0, total = 0;
  if (!MUTANT && !LIVE && process.env.PDFSTANDALONE_MUTANTS !== '0') {
    var plan = [['noprotect', 'D1', 'edit-refused'], ['nowords', 'D1', 'edit-refused'], ['cancelkeeps', 'D1', 'cancel'], ['wrongsilent', 'D1', 'wrong'], ['nodownload', 'D1', 'download'], ['hiddendropped', 'D2', 'marked-hidden-flag'], ['touchdead', 'D3', 'marks']];
    for (var i = 0; i < plan.length; i++) {
      var mu = plan[i]; total++; var r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: Object.assign({}, process.env, { PDFSTANDALONE_MUTANT: mu[0], PDFSTANDALONE_CASES: mu[1] === 'D3' ? 'D3' : mu[1], PDFSTANDALONE_MUTANTS: '0' }), timeout: 600000 }), out = r.stdout || '';
      var hit = new RegExp('§PDFSTANDALONE-CHECK case=' + mu[1] + ' key=' + mu[2] + ' FAIL').test(out), crashed = /§PDFSTANDALONE-CRASH|MUTANT-NOT-APPLIED/.test(out); if (hit && !crashed) killed++;
      say('  §PDFSTANDALONE-MUTANT ' + mu[0] + ' -> ' + mu[1] + '.' + mu[2] + ' ' + (hit && !crashed ? 'KILLED' : crashed ? 'CRASHED (not a kill)' : 'SURVIVED') + ' (' + MUT[mu[0]].rel + ')');
    }
    say('§PDFSTANDALONE-MUTANTS killed=' + killed + '/' + total);
  } else if (LIVE) notJudged('MUTANTS', 'a live site cannot be served a changed copy of one file (mutants are local-only)');
  var v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : (NOTJUDGED.length) ? 'PASS-PARTIAL' : 'PASS';
  if (total && killed !== total) v = 'FAIL';
  say('§PDFSTANDALONE-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (NOTJUDGED.length ? ' notJudged=' + J(NOTJUDGED) : '') + (MUTANT ? ' mutant=' + MUTANT : '') + (LIVE ? ' LIVE' : '') + ' (LibreOffice ' + SOFFICE_VERSION + '; WPS not judged: no headless mode here)');
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* temp left */ }
  process.exit(v === 'PASS' || v === 'PASS-PARTIAL' ? 0 : 1);
})();
