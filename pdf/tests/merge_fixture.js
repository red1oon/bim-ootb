// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// merge_fixture.js - what W-MERGE-COPIES (bim-compiler prompts/PDF_EDITING_BASICS.md F3.3) and its corpus run share: the MADE 4-page ledger, and a DRIVER = one headless Chromium on the real pdf/index.html
//   that makes the forks the way a person does (real double-click + typing, Add text click, Download PDF), so every history in a fork is the one the page writes. NO binary in git.
// ledger4(): pages_fixture.ledger() + a 4th page copied from page 1 (pdf-lib, an independent writer), so a page nobody touches stays to be compared.
// driver({ root, tmp, mutant }) -> D: D.open(bytes) D.edit(page, oldText, typed) D.addText(page, x, y, text) D.download() -> bytes D.logs D.pg D.waitLog D.close() ...
'use strict';
var fs = require('fs'), path = require('path'), http = require('http');
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said by the caller */ } }
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
async function ledger4(FX) {
  var base = await FX.ledger(), L = require(path.join(__dirname, '..', 'lib', 'pdf-lib', 'pdf-lib.min.js')), src = await L.PDFDocument.load(base), d = await L.PDFDocument.load(base), cp = await d.copyPages(src, [0]); d.addPage(cp[0]);
  return new Uint8Array(await d.save({ useObjectStreams: false }));
}
function serve(root, muts) {   // muts = [{ file, from, to }] applied to the files as they are served (the tree is never touched)
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' };
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(root, u); if (p.indexOf(root) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); }
      (muts || []).forEach(function (m) { if (path.relative(root, p) === m.file) { var t = b.toString('utf8'); if (t.indexOf(m.from) < 0) process.stdout.write('§MC-MUTANT-BROKEN marker not found: ' + m.from + '\n'); b = Buffer.from(t.replace(m.from, m.to), 'utf8'); } });
      s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
async function driver(o) {
  if (!puppeteer) return null;
  var srv = await serve(o.root, o.muts), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', seq = 0;
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(o.tmp, 'profile' + (o.tag || '')), args: ['--no-sandbox', '--disable-gpu'] });
  var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 300)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(o.tmp, 'dl' + (o.tag || '')) }).catch(function () {});
  var D = { pg: pg, logs: logs, errs: errs, base: base };
  D.tmpFile = function (bytes) { var f = path.join(o.tmp, 'd' + (o.tag || '') + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; };
  D.waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  D.waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  D.boot = async function () { await pg.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 }); await D.waitLog(/^§PDFED-BOOT/, 0, 10000); };
  D.open = async function (bytes) { var f = D.tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await D.waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await D.waitLog(/^§EDSHEET-LAYER page=1/, n, 30000); await D.waitLog(/^§PDFHIST-OPEN/, n, 30000); await sleep(400); return l; };
  D.bytesOf = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  D.scrollTo = function (p) { return pg.evaluate(function (n) { document.querySelector('.pg[data-p="' + n + '"]').scrollIntoView({ block: 'start' }); }, p); };
  D.onPage = async function (p) { await D.scrollTo(p); return D.waitFor(function (n) { var S = window.PdfPage.state; return S.layer && S.layer.page === n && !S.busy; }, 10000, p); };
  D.targetSel = function (p, text) { return pg.evaluate(function (n, t) { var S = window.PdfPage.state; if (!S.layer || S.layer.page !== n) return null; var x = S.layer.targets.list.filter(function (q) { return q.text === t && !q.lock; })[0]; return x ? '.el-layer[data-page="' + n + '"] .el-t[data-id="' + x.id + '"]' : null; }, p, text); };
  D.typeOn = async function (sel, text) {
    var n = logs.length; await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(150); var c = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await pg.mouse.click(c.x, c.y, { clickCount: 2 }); await pg.waitForSelector('.el-ed input', { timeout: 5000 });
    await pg.$eval('.el-ed input', function (i) { i.select(); }); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    var l = await D.waitLog(/^§EDSHEET-EDIT /, n, 15000); await D.waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(250); return l;
  };
  // a real edit: the target on page p whose printed text is oldText, typed over
  D.edit = async function (p, oldText, typed) { await D.onPage(p); var s = await D.targetSel(p, oldText); if (!s) return null; return D.typeOn(s, typed); };
  D.download = async function () { var n = logs.length; await pg.click('#b-pdf'); var l = await D.waitLog(/^§PDFWR-DOWNLOAD/, n, 20000); return { line: l, bytes: await D.bytesOf('lastPdf') }; };
  var modeOn = async function () { var on = await pg.evaluate(function () { return document.getElementById('at-btn').getAttribute('aria-pressed') === 'true'; }); if (!on) { var n = logs.length; await pg.click('#at-btn'); await D.waitLog(/^§ADDTEXT-MODE on=true/, n, 5000); } };
  var modeOff = async function () { var on = await pg.evaluate(function () { return document.getElementById('at-btn').getAttribute('aria-pressed') === 'true'; }); if (on) { await pg.click('#at-btn'); await sleep(150); } };
  var clientOf = function (p, x, y) { return pg.evaluate(function (n, x, y) { var d = document.querySelector('.pg[data-p="' + n + '"]'), r = d.getBoundingClientRect(), s = window.PdfPage.state.info.sizes[n - 1]; return { x: r.left + x / s[0] * r.width, y: r.top + y / s[1] * r.height }; }, p, x, y); };
  D.addText = async function (p, x, y, text) {   // a real click on page p at page point (x, y) in Add text mode, the text typed, Enter
    await modeOn(); await D.scrollTo(p); await sleep(400); var c = await clientOf(p, x, y);
    await pg.evaluate(function (n, c) { if (c.y < 100 || c.y > window.innerHeight - 100) { var sc = document.getElementById('pages'); sc.scrollTop += c.y - window.innerHeight / 2; } }, p, c); await sleep(200); c = await clientOf(p, x, y);
    var n = logs.length; await pg.mouse.click(c.x, c.y); await pg.waitForSelector('.at-ed textarea', { timeout: 5000 }); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    var l = await D.waitLog(/^§ADDTEXT-PAGE /, n, 15000); await D.waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(250); await modeOff(); return l;
  };
  D.state = function () { return pg.evaluate(function () { var S = window.PdfPage.state; return { undo: S.undo.length, redo: S.redo.length, entries: S.history.length, lines: S.lines, actors: S.history.map(function (e) { return e.actor; }), snap: Object.keys(S.snap || {}), busy: S.busy, editPage: S.editPage }; }); };
  D.close = async function () { try { await br.close(); } catch (e) { /* gone */ } srv.close(); };
  return D;
}
module.exports = { ledger4: ledger4, driver: driver, serve: serve, puppeteer: puppeteer, sleep: sleep };
