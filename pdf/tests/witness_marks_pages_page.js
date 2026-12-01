#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-MARKS-PAGES-PAGE (bim-compiler prompts/SHEET_FRONT_DOOR.md §50, slice B): a person marks an invoice that runs over several pages, on the REAL PDF page (headless Chromium, real clicks, real downloads).
//   READ THE LOG after every run: every verdict is a §MARKPAGESP line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged; a mutant that THROWS is CRASHED, not killed. Numbers and log lines only, never a picture.
// THE ISSUES THIS PROVES OR DISPROVES: (A) marks that cannot leave page 1 - a person presses the header on page 1, the table on page 1, "This page continues the table" on pages 2 and 3 and the totals on page 3, and the page says READY (and
//   NOT ready before the continuations: the lines of later pages are required, not assumed); (B) a cover page with NO table (header only): its text is pressable (opt-in text cells) and the lines are marked on page 2; (C) the file that leaves the page
//   carries the marks with their pages and judges READY by an independent node read; opened again the marks and the verdict are back; (D) a workbook cannot hold several pages: Download .xlsx says so and carries no marks.
// The expected marks are the NODE fixture's own (pdf/tests/marks_fixture.js makeMulti): what a person presses on the page must equal what the fixture computes from the same invoice.
// MUTANTS (MARKPAGESP_MUTANTS=1; a served copy with ONE line changed, a CHILD run must print FAIL for the named claim): M1 "this page continues the table" adds nothing (A) · M2 a press forgets its page (A) · M3 the reader's text cells off (B)
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_marks_pages_page.js | tee logs/marks_pages_page_$(date +%s).log        (MARKPAGESP_URL=<site root, e.g. https://red1oon.github.io/bim-ootb/> judges the live page)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), MUTANT = process.env.MARKPAGESP_MUTANT || '', CASES = (process.env.MARKPAGESP_CASES || '').split(',').filter(Boolean);
var _log = console.log, say = function (s) { _log(s); }, J = JSON.stringify, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }; console.warn = function () {};
var CH = { judged: 0, failed: 0 }, FAILED = [];
function check(key, rule, ok, info) { if (CASES.length && CASES.indexOf(key) < 0) return; CH.judged++; if (!ok) { CH.failed++; FAILED.push(key); } say('  §MARKPAGESP-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 1500))); }
var FX = require(path.join(PDFD, 'tests/marks_fixture.js')), DM = require(path.join(PDFD, 'door_marks.js')), SD = require(path.join(ROOT, 'erp/sheet_door.js')), PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js'));
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var LN6 = [['Oak', 'Oak tree, 2m', '2', '61.75', '123.50'], ['Elm', 'Elm tree', '3', '10.00', '30.00'], ['Oak', 'Oak tree, 2m', '1', '61.75', '61.75'], ['Elm', 'Elm tree', '4', '10.00', '40.00'], ['Oak', 'Oak tree, 2m', '3', '61.75', '185.25'], ['Elm', 'Elm tree', '5', '10.00', '50.00']];
var MUT = [
  { name: 'M1-continue-adds-nothing', kills: 'A', file: 'pdf/door_marks_panel.js', edits: [[".concat([cb.block]).sort(", ".concat([]).sort("]] },
  { name: 'M2-press-forgets-its-page', kills: 'A', file: 'pdf/door_marks_panel.js', edits: [["P.picks.header[role] = DM.qualify(pg, a, base());", "P.picks.header[role] = a;"]] },
  { name: 'M3-text-cells-off', kills: 'B', file: 'pdf/index.html', edits: [["ReportReader.read(S.info.items, { page: p, textCells: true })); },   // §50", "ReportReader.read(S.info.items, { page: p })); },   // §50"]] }
];
var ACTIVE = MUT.filter(function (m) { return m.name === MUTANT; })[0] || null, NET = { applied: null };
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.bcmap': 'application/octet-stream', '.md': 'text/markdown' };
var LIVEURL = process.env.MARKPAGESP_URL ? String(process.env.MARKPAGESP_URL).replace(/\/*$/, '/') : '';   // the same claims against the live site (no mutants there)
function serve() {
  if (LIVEURL) return Promise.resolve({ srv: { close: function () {} }, base: LIVEURL });
  return new Promise(function (res) {
    var srv = http.createServer(function (req, rsp) {
      var rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
      if (req.method !== 'GET' || f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rsp.writeHead(404); rsp.end(); return; }
      var body = fs.readFileSync(f);
      if (ACTIVE && rel === ACTIVE.file) { var txt = body.toString('utf8'), ok = ACTIVE.edits.every(function (e) { return txt.split(e[0]).length - 1 === 1; }); NET.applied = ok ? 1 : 0; if (ok) { ACTIVE.edits.forEach(function (e) { txt = txt.replace(e[0], function () { return e[1]; }); }); body = Buffer.from(txt); } }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' }); rsp.end(body);
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }); });
  });
}
async function waitLog(pg, re, from, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { var l = pg.__log.slice(from || 0).filter(function (x) { return re.test(x); }); if (l.length) return l[l.length - 1]; await sleep(80); } return null; }
async function open(br, base, bytes, name, dl) {
  var ctx = await br.createBrowserContext(), pg = await ctx.newPage(); pg.__log = [];
  await pg.setViewport({ width: 1500, height: 1000 }); pg.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) pg.__log.push(t); }); pg.on('pageerror', function (e) { pg.__log.push('§PAGEERROR ' + e.message); });
  if (dl) { var cdp = await pg.createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dl }); }
  await pg.goto(base + 'pdf/index.html', { waitUntil: 'load', timeout: 120000 }); await sleep(300);
  var tmp = path.join(os.tmpdir(), 'mpp_' + process.pid + '_' + name); fs.writeFileSync(tmp, Buffer.from(bytes)); var n = pg.__log.length; await (await pg.$('#file')).uploadFile(tmp);
  var ok = await waitLog(pg, /^§PDFED-OPEN ok=true/, n, 60000); await waitLog(pg, /^§PDFCODES-(READ|ERROR)/, n, 60000); await sleep(300); fs.rmSync(tmp, { force: true });
  return { ctx: ctx, pg: pg, opened: !!ok };
}
var verdictOf = function (pg) { return pg.evaluate(function () { var v = document.getElementById('mk-verdict'); return v ? { text: v.textContent, verdict: v.dataset.verdict } : null; }); };
async function press(pg, where, role, cell) {
  var n = pg.__log.length; await pg.click('#mk .mk-r[data-where="' + where + '"][data-role="' + role + '"]'); await waitLog(pg, new RegExp('^§PDFMARKS-ACTIVE role=' + role), n, 5000);
  await pg.waitForSelector('.mk-c[data-a="' + cell + '"]', { timeout: 8000 }); await pg.click('.mk-c[data-a="' + cell + '"]'); await waitLog(pg, /^§PDFMARKS-VERDICT/, n, 8000); await sleep(120);
}
async function gotoPage(pg, p) { var n = pg.__log.length; await pg.select('#mk-page', String(p)); await waitLog(pg, new RegExp('^§PDFMARKS-PAGE page=' + p), n, 5000); await sleep(200); }
async function cont(pg, p) { await gotoPage(pg, p); var n = pg.__log.length; await pg.click('#mk-continue'); return waitLog(pg, /^§PDFMARKS-CONTINUE page=/, n, 8000); }
async function startMarking(pg) { var n = pg.__log.length; await pg.click('#b-mark'); await waitLog(pg, /^§PDFMARKS-SHOW/, n, 15000); await sleep(300); var k = pg.__log.length; await pg.click('#mk input[name="mk-kind"][value="customer"]'); await waitLog(pg, /^§PDFMARKS-VERDICT why=kind/, k, 5000); var d = pg.__log.length; await pg.click('#mk-datefmt', { clickCount: 3 }); await pg.keyboard.type('dd/MM/yyyy'); await pg.keyboard.press('Tab'); await waitLog(pg, /^§PDFMARKS-VERDICT why=date-format/, d, 5000); await sleep(150); }
var canon = function (t) { return J(JSON.parse(JSON.stringify(t))); };
function detachTags(file) { var d = fs.mkdtempSync(path.join(os.tmpdir(), 'mppd-')); cp.spawnSync('pdfdetach', ['-saveall', '-o', d, file], { encoding: 'utf8' }); var p = path.join(d, '_door_tags.json'), t = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; fs.rmSync(d, { recursive: true, force: true }); return t; }
async function judgeNode(bytes) { var q = console.log; console.log = function () {}; try { var d = await PO.open(pdfjs, bytes), raw = d.attachments[PO.MARKS], tpl = raw ? DM.parse(raw) : null, memo = {}, rd = function (p) { return memo[p] || (memo[p] = RR.read(d.items, { page: p, textCells: true })); }; return { tpl: tpl, J: tpl ? DM.judge(SD, tpl, rd) : null, pages: tpl ? DM.pagesOf(tpl) : [] }; } finally { console.log = q; } }

async function main() {
  say('§MARKPAGESP-LOAD tree=' + ROOT + (LIVEURL ? ' LIVE=' + LIVEURL : ' local') + ' mutant=' + (MUTANT || '-') + ' puppeteer=' + (puppeteer ? 'yes' : 'NO'));
  if (!puppeteer) { say('§MARKPAGESP-VERDICT INCONCLUSIVE no puppeteer'); return 'INCONCLUSIVE'; }
  var MM = await FX.makeMulti({ over: { number: 'INV-2026-0060', lines: LN6, split: [2, 2, 2] }, sum: '490.50' }), MH = await FX.makeMulti({ over: { number: 'INV-2026-0061', lines: LN6, split: [0, 3, 3] }, sum: '490.50', linesPage: 2 }).catch(function (e) { return { err: String(e && e.message || e) }; });
  var cell = function (a) { return DM.qual(a).cell; }, S = await serve(), env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  var br = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: env }), dl = fs.mkdtempSync(path.join(os.tmpdir(), 'mppdl-'));
  try {
    // ── A: the 3-page invoice, header + 2 lines on page 1, 2 lines on each later page, totals on page 3
    var A = await open(br, S.base, MM.plain, 'three.pdf', dl), pg = A.pg;
    if (!A.opened) { check('A', 'the made 3-page invoice opens', false, pg.__log.slice(-4)); }
    else try {
      await startMarking(pg); var H = MM.picks.header, C = MM.picks.cols;
      await press(pg, 'header', 'partner', cell(H.partner)); await press(pg, 'header', 'docno', cell(H.docno)); await press(pg, 'header', 'date', cell(H.date));
      var first = MM.tpl.lines; var fr = first.from;
      await press(pg, 'lines', 'product', C.product + fr); await press(pg, 'lines', 'description', C.description + fr); await press(pg, 'lines', 'qty', C.qty + fr); await press(pg, 'lines', 'price', C.price + fr); await press(pg, 'lines', 'amount', C.amount + fr);
      await gotoPage(pg, 3); await press(pg, 'header', 'subtotal', cell(H.subtotal)); await press(pg, 'header', 'grandtotal', cell(H.grandtotal));
      var v1 = await verdictOf(pg); say('§MARKPAGESP-A beforeContinuations verdict=' + J(v1));   // the printed subtotal (490.50) is pressed, the lines of page 1 alone add up to 153.50
      var c2 = await cont(pg, 2), c3 = await cont(pg, 3);
      var v2 = await verdictOf(pg), marks = await pg.evaluate(function () { var s = DoorMarksPanel.state(); return s ? s.picks : null; }), mt = await pg.evaluate(function () { return window.__marksTpl || null; });
      var got = await pg.evaluate(function () { return document.querySelectorAll('#mk .mk-more').length; });
      say('§MARKPAGESP-A ' + (c2 || 'no continue p2') + ' | ' + (c3 || 'no continue p3') + ' | verdict=' + J(v2) + ' continuationLines=' + got);
      check('A', 'a person marks the 3-page invoice: header and the lines on page 1, then "This page continues the table" on pages 2 and 3, then the totals on page 3; BEFORE the continuations (the subtotal 490.50 is pressed, the lines of page 1 add up to 153.50) the page says it is NOT ready and says the lines add up to 153.50, but the subtotal prints 490.50 and AFTER them it says "Ready for the ERP" naming the checks; the marks it holds equal the node fixture\'s for the same invoice', !!v1 && v1.verdict === 'NOT-READY' && /The lines add up to 153\.50, but the subtotal prints 490\.50/.test(v1.text) && /ok=true/.test(c2 || '') && /ok=true/.test(c3 || '') && !!v2 && v2.verdict === 'READY' && /^Ready for the ERP: drag the saved file onto it\. The page checked quantity x price on each row and the lines against the subtotal/.test(v2.text) && got === 2, { v1: v1, v2: v2, c2: c2, c3: c3, got: got });
      // the marks text the page will embed: the template of the panel's picks, judged here by the page's own module
      var fn = pg.__log.length; await pg.click('#b-pdf'); var dn = await waitLog(pg, /^§PDFMARKS-DOWNLOAD/, fn, 20000); var f0 = Date.now(), pdfFile = null; while (Date.now() - f0 < 15000 && !pdfFile) { var fl = fs.readdirSync(dl).filter(function (x) { return /\.pdf$/.test(x); }); if (fl.length) pdfFile = path.join(dl, fl[0]); else await sleep(200); }
      var saved = pdfFile ? new Uint8Array(fs.readFileSync(pdfFile)) : null, jn = saved ? await judgeNode(saved) : null, tagsText = pdfFile ? detachTags(pdfFile) : null;
      say('§MARKPAGESP-C download=' + (dn || 'none') + ' pagesNamed=' + J(jn && jn.pages) + ' ready=' + (jn && jn.J && jn.J.ready));
      check('C', 'Download PDF: the file carries _door_tags.json (read by poppler) equal to the node fixture\'s marks, naming pages 1, 2 and 3 with two continuation blocks, and an independent node read of the saved file (its own reader, text cells on) judges it READY', !!tagsText && canon(JSON.parse(tagsText)) === canon(MM.tpl) && !!jn && J(jn.pages) === '[1,2,3]' && jn.tpl.lines.more.length === 2 && jn.J.ready === true, { tagsEqualFixture: tagsText ? canon(JSON.parse(tagsText)) === canon(MM.tpl) : null, pages: jn && jn.pages, ready: jn && jn.J && jn.J.ready, words: jn && jn.J && jn.J.words });
      var xn = pg.__log.length; await pg.click('#b-xlsx'); await waitLog(pg, /^§PDFED-XLSX/, xn, 20000); var xl = pg.__log.slice(xn).filter(function (l) { return /^§PDFMARKS-XLSX/.test(l); })[0] || '';
      var xf = null, t0 = Date.now(); while (Date.now() - t0 < 10000 && !xf) { var xs = fs.readdirSync(dl).filter(function (x) { return /\.xlsx$/.test(x); }); if (xs.length) xf = path.join(dl, xs[0]); else await sleep(200); }
      var hasTags = false; if (xf) { var z = cp.spawnSync('unzip', ['-p', xf, 'xl/workbook.xml'], { encoding: 'utf8' }).stdout || ''; hasTags = /_door_tags/.test(z); }
      check('D', 'Download .xlsx of marks that span pages: the page says so (§PDFMARKS-XLSX multipage=true embedded=false) and the workbook carries NO _door_tags sheet (a workbook holds one page\'s sheet)', /multipage=true/.test(xl) && /embedded=false/.test(xl) && !!xf && hasTags === false, { xl: xl, file: !!xf, hasTags: hasTags });
      // C2: the saved file opened again shows its marks and the verdict
      if (pdfFile) { var B = await open(br, S.base, saved, 'saved.pdf', null), bp = B.pg; await waitLog(bp, /^§PDFMARKS-SHOW/, 0, 20000); await sleep(400); var vb = await verdictOf(bp), rows = await bp.evaluate(function () { return Array.from(document.querySelectorAll('#mk .mk-more')).map(function (e) { return e.textContent.replace(/\s+/g, ' ').trim(); }); });
        check('C', 'the saved PDF opened again shows its marks (the panel opens by itself), the verdict is READY, and it lists the continuation on page 2 and on page 3', !!vb && vb.verdict === 'READY' && rows.length === 2 && /page 2/.test(rows[0]) && /page 3/.test(rows[1]), { vb: vb, rows: rows }); await B.ctx.close(); }
    } catch (e) { check('A', 'the 3-page scenario ran to its end (a press that cannot be made is a FAIL, not a crash)', false, String(e && e.message || e).slice(0, 300) + ' | page said: ' + pg.__log.slice(-3).join(' / ').slice(0, 300)); }
    await A.ctx.close();
    // ── B: a cover page with NO table: the header only (page 1), the table on pages 2 and 3
    if (MH.err) check('B', 'the made cover-page invoice', false, MH);
    else {
      var Hh = MH.picks.header, Cc = MH.picks.cols, Bp = await open(br, S.base, MH.plain, 'cover.pdf', null), bq = Bp.pg;
      if (!Bp.opened) check('B', 'the made cover-page invoice opens', false, bq.__log.slice(-4));
      else try {
        await startMarking(bq);
        await press(bq, 'header', 'partner', cell(Hh.partner)); await press(bq, 'header', 'docno', cell(Hh.docno)); await press(bq, 'header', 'date', cell(Hh.date));
        await gotoPage(bq, 2); var fr2 = MH.tpl.lines.from;
        await press(bq, 'lines', 'product', Cc.product + fr2); await press(bq, 'lines', 'description', Cc.description + fr2); await press(bq, 'lines', 'qty', Cc.qty + fr2); await press(bq, 'lines', 'price', Cc.price + fr2); await press(bq, 'lines', 'amount', Cc.amount + fr2);
        var cb3 = await cont(bq, 3); await gotoPage(bq, 3); await press(bq, 'header', 'subtotal', cell(MH.picks.header.subtotal)); await press(bq, 'header', 'grandtotal', cell(MH.picks.header.grandtotal));
        var vh = await verdictOf(bq), tplH = await bq.evaluate(function () { return JSON.stringify(DoorMarksPanel.state().picks); });
        say('§MARKPAGESP-B ' + (cb3 || 'no continue p3') + ' verdict=' + J(vh) + ' picks.linesPage=' + JSON.parse(tplH).linesPage);
        check('B', 'a cover page that holds ONLY the header (no table): its partner, number and date are pressed on page 1 (text cells), the lines are marked on page 2 and continued on page 3, the totals pressed on page 3 - READY, and the lines page is recorded as page 2', !!vh && vh.verdict === 'READY' && JSON.parse(tplH).linesPage === 2 && /ok=true/.test(cb3 || ''), { vh: vh, linesPage: JSON.parse(tplH).linesPage, cb3: cb3 });
      } catch (e) { check('B', 'the cover-page scenario ran to its end (a press that cannot be made is a FAIL, not a crash)', false, String(e && e.message || e).slice(0, 300) + ' | page said: ' + bq.__log.slice(-3).join(' / ').slice(0, 300)); }
      await Bp.ctx.close();
    }
  } finally { await br.close(); S.srv.close(); fs.rmSync(dl, { recursive: true, force: true }); }
  if (ACTIVE && NET.applied !== 1) say('§MARKPAGESP-MUTANT-NOT-APPLIED ' + ACTIVE.name);
  var v = !CH.judged ? 'INCONCLUSIVE' : CH.failed ? 'FAIL' : 'PASS';
  say('§MARKPAGESP-VERDICT ' + v + ' judged=' + CH.judged + ' failed=' + CH.failed + (FAILED.length ? ' failedKeys=' + FAILED.join(',') : '') + (MUTANT ? ' mutant=' + MUTANT : '')); return v;
}
main().then(function (v) {
  if (process.env.MARKPAGESP_MUTANTS === '1' && !MUTANT) {
    var killed = 0; MUT.forEach(function (m) {
      var r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { MARKPAGESP_MUTANT: m.name, MARKPAGESP_MUTANTS: '', MARKPAGESP_CASES: m.kills }), encoding: 'utf8', timeout: 600000 }), out = r.stdout || '';
      var hit = new RegExp('§MARKPAGESP-CHECK key=' + m.kills + ' FAIL').test(out), applied = !/MUTANT-NOT-APPLIED/.test(out), crashed = r.status !== 0 && r.status !== 1; if (hit && applied && !crashed) killed++;
      say('§MARKPAGESP-MUTANT ' + m.name + ' kills=' + m.kills + ' applied=' + applied + ' ' + (crashed ? 'CRASHED' : hit ? 'KILLED' : 'SURVIVED'));
    });
    say('§MARKPAGESP-MUTANTS killed=' + killed + '/' + MUT.length); if (killed !== MUT.length) { say('§MARKPAGESP-VERDICT FAIL mutants-survived=' + (MUT.length - killed)); process.exit(1); }
  }
  process.exit(v === 'FAIL' ? 1 : 0);
}).catch(function (e) { say('§MARKPAGESP-CRASH ' + (e && e.stack || e)); process.exit(2); });
