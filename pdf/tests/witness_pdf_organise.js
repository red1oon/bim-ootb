#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-PDF-ORGANISE (bim-compiler prompts/SHEET_FRONT_DOOR.md §41, slice 41-A). READ THE LOG after every run; every verdict is a §PDFORG line, the exit code is not evidence.
// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// THE ISSUE THIS PROVES OR DISPROVES: the PDF page claims an ORGANISE mode (reorder, rotate, delete, insert blank, extract, split, merge, undo). A tool that "works" on the screen can still write a PDF whose pages are not the
//   pages the user arranged. So every claim here is a number read by an INDEPENDENT reader (poppler pdfinfo / pdftotext -f N -l N, ghostscript, unzip -t) from the bytes the page's real Download handed over, against the
//   arithmetic of the operation applied to the SOURCE pages' text - never the page's own state, never a picture. Real page in headless Chromium; fixtures made by LibreOffice Writer at test time (no PDF committed): every
//   page holds one token (ORGA-03) so a page's identity is its text.
//   O0 LAZY/LOCK   no pdf-lib / organise request before Organise is pressed (the server's own list AND resource timing); a password file is refused in words, before anything loads; a locked file cannot be ADDED.
//   O1 SELECT      click / Shift / Ctrl-Cmd / Ctrl+A / Space give the selections a person means.
//   O2 REORDER     "move page 3 to the front" by MOUSE drag, by KEYBOARD (Alt+Left), by TOUCH long-press drag: the same list and the same bytes (poppler tokens), pointers counted (touch tap is not a mouse).
//   O3 TOOLS       rotate (/Rotate +90 / -90, MediaBox unchanged: not a redraw), delete, insert blank (the neighbour's size, no text), extract (named file), split (ranges / every N / every page -> ONE .zip, unzip -t, the
//                  named parts, each part's pages), merge (Add PDF: pages in order, landscape pages stay landscape), the range words ("Page 14 does not exist; this PDF has 6."), ghostscript silent on every result.
//   O4 UNDO        after every kind of step, Undo restores the previous page list EXACTLY and Redo the next (button and Ctrl+Z / Ctrl+Y).
//   O5 HISTORY     the result carries the history inside it (an entry per Download naming what was done, verifying, chained on the source's); a split part = the source's history + its own; no second entry for the
//                  same list downloaded twice; after Done the editor holds the result (page 1 = the new first page) and takes an in-place edit (pdf_write.js) read back by poppler.
//   O6 LOSS        what pdf-lib cannot carry (the bookmarks, links to other pages, form fields) is SAID in words, and is really gone (not said when kept).
//   O7 COST        a 60-page file: thumbnails drawn near the screen only, released when they leave (canvases alive < pages, releases > 0).
//   O8 REAL        the public corpus (named) and - with PDFORG_REAL=1 - every PDF on this machine (COUNT only, §17 privacy: never a name, path or content printed): rotate one page / extract page 1 / split every page /
//                  merge two files: counts of results poppler reads with the right page count and words, ghostscript renders silently, that take an in-place edit, and what was lost (outline, links, fields, attachments).
//   MUTANTS        (PDFORG_MUTANTS=0 skips) a COPY of one file served with one line changed; a CHILD run must print FAIL for the named case: rotation written as a redraw, a page dropped from a merge, Undo off by one, the range
//                  words skipped, the history entry not written, a loss not said, keyboard move dead, touch drag dead, zip CRC wrong, pdf-lib loaded at boot.
//   LIVE           PDFORG_URL=<site>/pdf/ judges THAT page with the same presses (mutants local-only: "not judged live", verdict PASS-PARTIAL).
// INCONCLUSIVE (never PASS) when nothing was judged (no soffice / poppler / browser). Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_pdf_organise.js
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), MUTANT = process.env.PDFORG_MUTANT || '', CASES = (process.env.PDFORG_CASES || 'O0,O1,O2,O3,O4,O5,O6,O7,O10,O9,O8').split(',');
var LIVE = process.env.PDFORG_URL ? String(process.env.PDFORG_URL).replace(/#.*$/, '').replace(/\?.*$/, '').replace(/\/index\.html$/, '').replace(/\/+$/, '').replace(/\/pdf$/, '') : '';
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var say = function (s) { process.stdout.write(s + '\n'); }, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify; var realLog = console.log; console.log = function () {}; console.warn = function () {};
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pdforg_')), RES = {}, ALL = { judged: 0, failed: 0 }, NOTJUDGED = [], DLN = 0;
function check(cs, key, rule, ok, info) { var c = RES[cs] = RES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §PDFORG-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok && !process.env.PDFORG_VERBOSE ? '' : ' info=' + J(info === undefined ? null : info).slice(0, 700))); }
function notJudged(cs, why) { NOTJUDGED.push(cs); say('  §PDFORG-NOTE case=' + cs + ' not judged: ' + why); }
function verdict(cs) { var c = RES[cs] || { judged: 0, failed: 0 }; var v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : NOTJUDGED.some(function (k) { return k.indexOf(cs) === 0; }) ? 'PASS-PARTIAL' : 'PASS'; say('§PDFORG-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed); return v; }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var have = function (c, a) { return !cp.spawnSync(c, a || ['-v'], { encoding: 'utf8' }).error; }, HAVE = { soffice: have('soffice', ['--version']), text: have('pdftotext'), info: have('pdfinfo'), gs: have('gs', ['--version']), unzip: have('unzip', ['-v']) };

// ── the shipped page, or (a mutant) one changed line of a COPY of one file ──
function mutated(rel, from, to) { var src = fs.readFileSync(path.join(ROOT, rel), 'utf8'); if (src.split(from).length !== 2) { say('§PDFORG-MUTANT-NOT-APPLIED ' + MUTANT + ' (' + rel + ' text not found exactly once)'); process.exit(4); } var out = path.join(TMP, 'mut_' + path.basename(rel)); fs.writeFileSync(out, src.replace(from, function () { return to; })); return out; }
var MUT = {
  redraw: { rel: 'pdf/organise.js', from: "else { doc.insertPage(k, sp); sp.setRotation(PL.degrees(mod360(base + it.rot))); }", to: "else { doc.insertPage(k, sp); if (it.rot) { var zz = sp.getSize(); sp.setSize(zz.height, zz.width); } else sp.setRotation(PL.degrees(mod360(base + it.rot))); }", cases: 'O3' },
  dropmerge: { rel: 'pdf/organise.js', from: 'var it = list[i], src = docs[it.f].doc.getPage(it.p - 1), base', to: 'var it = list[i]; if (it.f > 0 && i === list.length - 1) continue; var src = docs[it.f].doc.getPage(it.p - 1), base', cases: 'O3' },
  undooff: { rel: 'pdf/organise_ui.js', from: 'var s = from.pop(); st.list = s.list;', to: 'var s = from.length > 1 ? from.splice(from.length - 2, 2)[0] : from.pop(); st.list = s.list;', cases: 'O4' },
  norange: { rel: 'pdf/organise.js', from: "if (a < 1 || a > n || b < 1 || b > n) return { ok: false, message: 'Page ' + (a < 1 || a > n ? a : b) + ' does not exist; this PDF has ' + n + '.' };", to: "if (false) return { ok: false, message: 'x' };", cases: 'O3' },
  nohistory: { rel: 'pdf/organise_ui.js', from: 'if (rec.entry) { lines.push(rec.line); entries++; }', to: 'if (false) { lines.push(rec.line); entries++; }', cases: 'O5' },
  nosaid: { rel: 'pdf/organise.js', from: "return w.join(' ');\n  }", to: "return '';\n  }", cases: 'O6' },
  keydead: { rel: 'pdf/organise.js', from: 'var n = list.length, S = new Array(n).fill(false), L = list.map(clone);', to: 'return { list: list.map(clone), sel: sel.slice() }; var n = list.length, S = new Array(n).fill(false), L = list.map(clone);', cases: 'O2' },
  touchdead: { rel: 'pdf/organise_ui.js', from: "if (e.pointerType === 'touch') d.timer = setTimeout(", to: "if (e.pointerType === 'touch' && false) d.timer = setTimeout(", cases: 'O2' },
  zipcrc: { rel: 'pdf/organise.js', from: 'return (c2 ^ 0xFFFFFFFF) >>> 0;', to: 'return ((c2 ^ 0xFFFFFFFF) >>> 0) ^ 1;', cases: 'O3' },
  emptysheet: { rel: 'pdf/pdf_history.js', from: 'if (!Object.keys(snap[k]).length /*MUT-EMPTYSHEET*/) delete snap[k];', to: 'if (false /*MUT-EMPTYSHEET*/) delete snap[k];', cases: 'O5' },
  copies: { rel: 'pdf/organise_ui.js', from: "inPlace = kind === 'organise' && O.sameDocument(sub),", to: "inPlace = false,", cases: 'O9' },
  noinvsay: { rel: 'pdf/organise_ui.js', from: "words.push('The attached invoice data still lists every line.');", to: "words.push('');", cases: 'O9' },
  nostatus: { rel: 'pdf/organise_ui.js', from: "if (opText) say(opText.charAt(0).toUpperCase() + opText.slice(1) + '. ' + st.list.length + (st.list.length === 1 ? ' page' : ' pages') + '.');", to: "", cases: 'O4' },
  zoomdead: { rel: 'pdf/organise_ui.js', from: "function zoom(dir) { setSize(st.thW * (dir > 0 ? 1.25 : 0.8)); }", to: "function zoom(dir) { }", cases: 'O10' },
  eager: { rel: 'pdf/index.html', from: '<script src="pdf_open.js"></script>', to: '<script src="lib/pdf-lib/pdf-lib.min.js"></script><script src="pdf_open.js"></script>', cases: 'O0' }
}, SERVED = {};
if (MUTANT) SERVED[MUT[MUTANT].rel] = mutated(MUT[MUTANT].rel, MUT[MUTANT].from, MUT[MUTANT].to);

var PL = require(path.join(PDFD, 'lib/pdf-lib/pdf-lib.min.js')), ORG = require(path.join(PDFD, 'organise.js')), PO = require(path.join(PDFD, 'pdf_open.js')), PW = require(path.join(PDFD, 'pdf_write.js')), PH = require(path.join(PDFD, 'pdf_history.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js')), FX = require('./organise_fixture.js');
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');

// ── poppler / ghostscript / unzip: the independent readers ──
function run(c, a) { return cp.spawnSync(c, a, { encoding: 'utf8', maxBuffer: 64 * 1048576, timeout: 120000 }); }
function npages(f) { var r = run('pdfinfo', [f]); return r.status === 0 ? Number((/Pages:\s+(\d+)/.exec(r.stdout) || [])[1]) : -1; }
function ptext(f, n) { var r = run('pdftotext', ['-f', String(n), '-l', String(n), '-raw', f, '-']); return r.status === 0 ? r.stdout : null; }
function tok(f, n) { var t = ptext(f, n); return t == null ? null : (t.match(/ORG[A-Z]-\d\d/g) || []).filter(function (v, i, a) { return a.indexOf(v) === i; }); }
function pinfo(f, n) { var r = run('pdfinfo', ['-f', String(n), '-l', String(n), f]), o = {}; var m1 = /Page\s+\d+ size:\s+([\d.]+) x ([\d.]+)/.exec(r.stdout || ''), m2 = /Page\s+\d+ rot:\s+(\d+)/.exec(r.stdout || ''); if (m1) o.w = Number(m1[1]), o.h = Number(m1[2]); if (m2) o.rot = Number(m2[1]); return o; }
function gsOk(f) { var r = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-dSAFER', '-sDEVICE=nullpage', f], { encoding: 'utf8', maxBuffer: 64 * 1048576, timeout: 300000 }); return { ok: r.status === 0 && (r.stdout + r.stderr).trim() === '', timedOut: r.status === null && r.signal === 'SIGTERM', msg: (r.stdout + r.stderr).trim().slice(0, 120) }; }   // a render that outlives 300 s is TIMED OUT, which is not a ghostscript message (measured: a 79 MB merge of two drawing sets)
// the tokens a result must hold, page by page: null = a page with no token (a blank page)
function tokensOk(f, want) { var n = npages(f), got = []; for (var i = 1; i <= n; i++) got.push(tok(f, i)); var ok = n === want.length && want.every(function (w, i) { var g = got[i] || []; return w === null ? g.length === 0 : g.length === 1 && g[0] === w; }); return { ok: ok, n: n, got: got.map(function (g) { return g && g.length ? g[0] : g && g.length === 0 ? '-' : '?'; }).join(',') }; }
var A = function (set, nn) { return nn.map(function (n) { return 'ORG' + set + '-' + ('0' + n).slice(-2); }); };

// ── a server for the tree (it keeps its own list of what was asked: the strongest lazy evidence) ──
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' }, ASKED = [];
function serve() {
  if (LIVE) return Promise.resolve({ srv: { close: function () { /* a live site */ } }, base: LIVE });
  return new Promise(function (res) {
    var srv = http.createServer(function (q, s) {
      var rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\//, ''), p = path.join(ROOT, rel); ASKED.push(rel); if (SERVED[rel]) p = SERVED[rel]; if (p.indexOf(ROOT) !== 0 && p.indexOf(TMP) !== 0) { s.writeHead(403); return s.end(); }
      if (/\/$/.test(p)) p += 'index.html'; fs.readFile(p, function (e, b) { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); });
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port }); });
  });
}
var PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
async function openPage(br, base, o) {
  o = o || {}; var ctx = await br.createBrowserContext(), pg = await ctx.newPage(), T = { pg: pg, ctx: ctx, logs: [], errs: [], reqs: [], dialogs: [] };
  if (o.phone) { await pg.setViewport(PHONE); await pg.setUserAgent(UA); } else await pg.setViewport({ width: 1400, height: 900 });
  await pg.evaluateOnNewDocument(function () {
    window.__ptr = { touch: 0, mouse: 0 }; document.addEventListener('pointerdown', function (e) { window.__ptr[e.pointerType === 'touch' ? 'touch' : 'mouse']++; }, true);
    window.__res = []; try { performance.setResourceTimingBufferSize(100000); new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { window.__res.push(e.name); }); }).observe({ type: 'resource', buffered: true }); } catch (e) { /* no observer */ }
  });
  pg.on('console', function (m) { T.logs.push(m.text()); }); pg.on('pageerror', function (e) { T.errs.push(String(e).slice(0, 240)); }); pg.on('request', function (r) { T.reqs.push(r.url()); });
  pg.on('dialog', function (d) { T.dialogs.push(d.type()); d.dismiss().catch(function () {}); });
  T.bcdp = T.bcdp || await br.target().createCDPSession();
  T.dl = async function () { var d = path.join(TMP, 'dl' + (++DLN)); fs.mkdirSync(d, { recursive: true }); await T.bcdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: d, browserContextId: ctx.id }).catch(function (e) { T.errs.push('download behaviour: ' + e); }); return d; };
  T.saved = async function (dir) { for (var w = 0; w < 200; w++) { var fs2 = fs.readdirSync(dir).filter(function (f) { return !/\.crdownload$/.test(f); }); if (fs2.length) { await sleep(300); return path.join(dir, fs2[0]); } await sleep(100); } return null; };
  T.wait = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 100) { var l = T.logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(100); } return null; };
  T.goto = async function () { await pg.goto(base + '/pdf/index.html', { waitUntil: 'load' }); return T.wait(/^§PDFED-BOOT/, 0, 15000); };
  T.pick = async function (file, pw) { var n = T.logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([file]); if (pw) { await pg.waitForSelector('#pw.on', { timeout: 8000 }); await pg.type('#pw-in', pw); var m = T.logs.length; await pg.click('#pw-go'); return { line: await T.wait(/^§PDFED-OPEN ok=true/, m, 20000) }; } var l = await T.wait(/^§PDFED-OPEN ok=(true|false)/, n, 20000); if (/ok=true/.test(l || '')) { await T.wait(/^§PDFHIST-OPEN/, n, 8000); await sleep(300); } return { line: l }; };
  T.org = async function () { await pg.click('#b-org'); await pg.waitForSelector('#org .og', { timeout: 15000 }); await sleep(250); };
  T.st = function () { return pg.evaluate(function () { return PdfOrganiseUI.state(); }); };
  T.stat = function () { return pg.evaluate(function () { return document.getElementById('og-say') && document.getElementById('og-say').textContent || document.getElementById('stat').textContent; }); };
  T.stat0 = function () { return pg.evaluate(function () { return document.getElementById('stat').textContent; }); };
  T.box = function (i) { return pg.evaluate(function (k) { var n = document.querySelector('.og[data-i="' + k + '"]'); n.scrollIntoView({ block: 'center' }); var r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom }; }, i); };
  T.key = async function (k, mods) { for (var m of (mods || [])) await pg.keyboard.down(m); await pg.keyboard.press(k); for (var m2 of (mods || []).slice().reverse()) await pg.keyboard.up(m2); await sleep(120); };
  T.click = async function (i, mods) { await T.box(i); var b = await T.box(i); for (var m of (mods || [])) await pg.keyboard.down(m); await pg.mouse.click(b.x, b.y); for (var m2 of (mods || []).slice().reverse()) await pg.keyboard.up(m2); await sleep(120); };
  T.mouseMove = async function (from, to) {   // drag page `from` to the left edge of page `to` (a gap before it)
    var a = await T.box(from), b = await T.box(to); await pg.mouse.move(a.x, a.y); await pg.mouse.down(); await pg.mouse.move(a.x + 8, a.y + 4, { steps: 3 }); await pg.mouse.move(b.l + 6, b.y, { steps: 12 }); await pg.mouse.up(); await sleep(250);
  };
  T.touchMove = async function (from, to) {   // long-press, then move, then release: the way a finger drags
    var c = T.cdp = T.cdp || await pg.createCDPSession(); await pg.evaluate(function () { window.scrollTo(0, 0); }); await sleep(200);
    var rect = function (k) { return pg.evaluate(function (i) { var r = document.querySelector('.og[data-i="' + i + '"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left }; }, k); }, a = await rect(from), b = await rect(to);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y }] }); await sleep(560);
    for (var s = 1; s <= 12; s++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b.l + 6 - a.x) * s / 12, y: a.y + (b.y - a.y) * s / 12 }] }); await sleep(30); }
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(300);
  };
  T.download = async function (sel) { var d = await T.dl(), n = T.logs.length; await pg.click(sel); var f = await T.saved(d); await sleep(150); return { file: f, log: await T.wait(/^§PDFORG-DOWNLOAD/, n, 8000), logs: T.logs.slice(n) }; };
  T.cleanup = async function () { try { await ctx.close(); } catch (e) { /* gone */ } };
  return T;
}
var list = function (T) { return T.st().then(function (s) { return s.list.map(function (it) { return (it.blank ? 'b' : '') + (it.f ? it.f + ':' : '') + it.p + (it.rot ? '@' + it.rot : ''); }).join(','); }); };

// ═══ the files (LibreOffice makes them at test time) ═══
function fixtures() {
  var d = path.join(TMP, 'fx'), a = FX.make(d, { set: 'A', pages: 6, links: true, name: 'a' }), b = FX.make(d, { set: 'B', pages: 3, landscape: true, outline: false, name: 'b' }), c = FX.make(d, { set: 'C', pages: 4, outline: false, name: 'c' }), p = FX.make(d, { set: 'P', pages: 60, outline: false, name: 'p' });
  var prof = 'file://' + path.join(d, 'lo_profile'), enc = null;
  if (a) { var statement = path.join(d, 'lock.fodt'); fs.writeFileSync(statement, FX.fodt({ set: 'L', pages: 2, landscape: false, outline: false })); var od = path.join(d, 'enc'); fs.mkdirSync(od, { recursive: true });
    cp.spawnSync('soffice', ['-env:UserInstallation=' + prof, '--headless', '--norestore', '--convert-to', 'pdf:writer_pdf_Export:{"EncryptFile":{"type":"boolean","value":"true"},"DocumentOpenPassword":{"type":"string","value":"open-sesame"}}', '--outdir', od, statement], { encoding: 'utf8', env: Object.assign({}, process.env, { DBUS_SESSION_BUS_ADDRESS: '' }), timeout: 120000 });
    var od2 = path.join(d, 'own'); fs.mkdirSync(od2, { recursive: true });
    cp.spawnSync('soffice', ['-env:UserInstallation=' + prof, '--headless', '--norestore', '--convert-to', 'pdf:writer_pdf_Export:{"RestrictPermissions":{"type":"boolean","value":"true"},"PermissionPassword":{"type":"string","value":"owner-only"},"Changes":{"type":"long","value":"0"}}', '--outdir', od2, statement], { encoding: 'utf8', env: Object.assign({}, process.env, { DBUS_SESSION_BUS_ADDRESS: '' }), timeout: 120000 });
    enc = { open: fs.existsSync(path.join(od, 'lock.pdf')) ? path.join(od, 'lock.pdf') : null, own: fs.existsSync(path.join(od2, 'lock.pdf')) ? path.join(od2, 'lock.pdf') : null }; }
  return { a: a && a.file, b: b && b.file, c: c && c.file, p: p && p.file, enc: enc };
}
async function formFixture(dir) {   // two pages with one text field: made by pdf-lib (the one thing no tool here writes for us); only used to see that the loss is SAID and real
  var d = await PL.PDFDocument.create(), p1 = d.addPage([595, 842]), p2 = d.addPage([595, 842]), font = await d.embedFont(PL.StandardFonts.Helvetica); p1.drawText('ORGF-01 form page', { x: 50, y: 780, size: 14, font: font }); p2.drawText('ORGF-02 second page', { x: 50, y: 780, size: 14, font: font });
  var f = d.getForm().createTextField('who'); f.setText('Ada'); f.addToPage(p1, { x: 50, y: 700, width: 200, height: 24 }); var out = path.join(dir, 'form.pdf'); fs.writeFileSync(out, await d.save()); return out;
}
function raw(f) { return fs.readFileSync(f).toString('latin1'); }

// ═══ the cases ═══
async function caseO0(br, base, F) {
  var T = await openPage(br, base); await T.goto(); var lazy = function (t) { return t.reqs.filter(function (u) { return /pdf-lib|organise/i.test(u); }); }, resLazy = function () { return T.pg.evaluate(function () { return (window.__res || []).filter(function (u) { return /pdf-lib|organise/i.test(u); }); }); };
  var asked0 = ASKED.filter(function (u) { return /pdf-lib|organise/i.test(u); }).length; await T.pick(F.a); await sleep(500);
  var rt0 = await resLazy(); check('O0', 'lazy-before', 'before Organise is pressed (page booted, a PDF open) the page requested no pdf-lib and no organise file: page requests, resource timing and (local) the server\'s own list all say none', lazy(T).length === 0 && rt0.length === 0 && (LIVE || ASKED.filter(function (u) { return /pdf-lib|organise/i.test(u); }).length === asked0), { requests: lazy(T), timing: rt0 });
  var n0 = T.logs.length; await T.org(); var ld = await T.wait(/^§PDFORG-LOAD/, n0, 5000), rt1 = await resLazy();
  check('O0', 'lazy-after', 'pressing Organise loads exactly the three files (pdf-lib, organise.js, organise_ui.js) and says so (§PDFORG-LOAD files=3)', /files=3/.test(ld || '') && lazy(T).length === 3 && rt1.length === 3 && lazy(T).some(function (u) { return /pdf-lib\.min\.js$/.test(u); }), { load: ld, requests: lazy(T).map(function (u) { return u.replace(/^.*\/pdf\//, ''); }) });
  check('O0', 'no-error', 'no page error and no browser dialog in the whole open + Organise', T.errs.length === 0 && T.dialogs.length === 0, { errs: T.errs, dialogs: T.dialogs }); await T.cleanup();
  if (!F.enc || !F.enc.open) { notJudged('O0', 'LibreOffice made no password PDF'); return; }
  var L = await openPage(br, base); await L.goto(); await L.pick(F.enc.open, 'open-sesame'); await sleep(500); await L.pg.click('#b-org'); await sleep(600);
  check('O0', 'locked-refused', 'a password-locked PDF (opened with its password) is refused in words and Organise does not open: "This PDF is password-protected: organising it would remove its protection."', (await L.stat0()) === 'This PDF is password-protected: organising it would remove its protection.' && !(await L.pg.$('#org .og')), { stat: await L.stat0() });
  check('O0', 'locked-no-load', 'the refusal is made BEFORE anything loads: no pdf-lib request on that page', lazy(L).length === 0, { requests: lazy(L) }); await L.cleanup();
  if (F.enc.own) { var W = await openPage(br, base); await W.goto(); await W.pick(F.enc.own); await sleep(500); await W.pg.click('#b-org'); await sleep(600); check('O0', 'owner-only-refused', 'an owner-password-only PDF (it opens with no prompt) is refused the same way', /password-protected: organising it would remove its protection/.test(await W.stat0()) && !(await W.pg.$('#org .og')), { stat: await W.stat0() }); await W.cleanup(); }
  var Of = await openPage(br, base); await Of.goto(); var sw = await Of.wait(/^§PDFED-OFFLINE ready=true/, 0, 15000); await Of.pick(F.a); await Of.org(); await sleep(800);   // the first press fetched the three files; sw.js kept them
  await Of.pg.setOfflineMode(true); var nr = Of.logs.length; await Of.pg.reload({ waitUntil: 'load' }); var boot = await Of.wait(/^§PDFED-BOOT/, nr, 15000); var nl = Of.logs.length, ok2 = false;
  if (boot) { var pk = await Of.pick(F.a); try { await Of.org(); ok2 = true; } catch (e) { ok2 = false; } }
  var ld2 = await Of.wait(/^§PDFORG-LOAD/, nl, 5000), st2 = ok2 ? await Of.st() : null;
  check('O0', 'offline', 'after one press while online, with the network OFF the page reloads from sw.js, a PDF opens and Organise opens again (pdf-lib served from the service worker\'s cache): 6 thumbnails', !!sw && !!boot && ok2 && !!ld2 && st2 && st2.list.length === 6, { sw: !!sw, boot: !!boot, organise: ok2, load: ld2, errs: Of.errs.slice(0, 2) }); await Of.pg.setOfflineMode(false); await Of.cleanup();
  var G = await openPage(br, base); await G.goto(); await G.pick(F.a); await G.org(); var before = await list(G);
  var inp = await G.pg.$('#og-file'); var n1 = G.logs.length; await inp.uploadFile(F.enc.open); await sleep(1200);
  check('O0', 'locked-not-added', 'a locked PDF cannot be ADDED in Organise: refused in words naming the file, the page list unchanged', /lock\.pdf is password-protected: adding its pages would remove its protection/.test(await G.stat()) && (await list(G)) === before, { say: await G.stat(), list: await list(G) });
  var txt = path.join(TMP, 'notpdf.pdf'); fs.writeFileSync(txt, 'this is not a pdf'); await (await G.pg.$('#og-file')).uploadFile(txt); await sleep(800);
  check('O0', 'not-pdf-refused', 'a file that is not a PDF is refused in words and not added', /this file is not a PDF/.test(await G.stat()) && (await list(G)) === before, { say: await G.stat() }); await G.cleanup();
}
async function caseO1(br, base, F) {
  var T = await openPage(br, base); await T.goto(); await T.pick(F.a); await T.org(); var sel = async function () { return (await T.st()).sel.join(','); };
  await T.click(1); var s1 = await sel(); await T.click(3, ['Shift']); var s2 = await sel(); await T.click(5, ['Control']); var s3 = await sel(); await T.click(2, ['Control']); var s4 = await sel();
  check('O1', 'click-shift-ctrl', 'click page 2 -> {2}; Shift-click 4 -> {2,3,4}; Ctrl-click 6 -> {2,3,4,6}; Ctrl-click 3 removes it -> {2,4,6} (0-based 1 | 1,2,3 | 1,2,3,5 | 1,3,5)', s1 === '1' && s2 === '1,2,3' && s3 === '1,2,3,5' && s4 === '1,3,5', { s1: s1, s2: s2, s3: s3, s4: s4 });
  await T.pg.focus('.og[data-i="0"]'); await T.key('KeyA', ['Control']); var all = await sel(); check('O1', 'select-all', 'Ctrl+A selects all 6 pages', all === '0,1,2,3,4,5', { all: all });
  await T.click(0); await T.pg.focus('.og[data-i="2"]'); await T.key('Space'); var sp = await sel(); check('O1', 'space-toggle', 'Space on a focused page adds it to the selection ({1} then {1,3})', sp === '0,2', { sp: sp });
  var count = await T.pg.evaluate(function () { return document.getElementById('og-count').textContent; }); check('O1', 'count', 'the bar says "6 pages, 2 selected"', count === '6 pages, 2 selected', { count: count });
  var aria = await T.pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('.og'), function (n) { return n.getAttribute('aria-selected'); }).join(','); }); check('O1', 'aria', 'the selection is told to assistive tech (aria-selected true on pages 1 and 3 only)', aria === 'true,false,true,false,false,false', { aria: aria });
  await T.cleanup();
}
async function caseO2(br, base, F) {
  var WANT = A('A', [3, 1, 2, 4, 5, 6]), res = {};
  var M = await openPage(br, base); await M.goto(); await M.pick(F.a); await M.org(); await M.mouseMove(2, 0); res.mouse = await list(M); var dm = await M.download('#og-dl'); var tm = dm.file ? tokensOk(dm.file, WANT) : { ok: false };
  var ptrM = await M.pg.evaluate(function () { return window.__ptr; });
  check('O2', 'mouse', 'MOUSE drag of page 3 to before page 1: list 3,1,2,4,5,6 and poppler reads the tokens ORGA-03,01,02,04,05,06 in the downloaded file', res.mouse === '3,1,2,4,5,6' && tm.ok, { list: res.mouse, poppler: tm.got, ptr: ptrM }); await M.cleanup();
  var K = await openPage(br, base); await K.goto(); await K.pick(F.a); await K.org(); await K.pg.focus('.og[data-i="2"]'); await K.key('ArrowLeft', ['Alt']); await K.key('ArrowLeft', ['Alt']); res.key = await list(K); var fo = await K.pg.evaluate(function () { return document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.i : null; }); var dk = await K.download('#og-dl'), tk = dk.file ? tokensOk(dk.file, WANT) : { ok: false };
  check('O2', 'keyboard', 'KEYBOARD (focus page 3, Alt+Left twice) gives the same list as the mouse drag and the same poppler tokens: nothing is mouse-only', res.key === res.mouse && tk.ok, { list: res.key, poppler: tk.got });
  check('O2', 'keyboard-focus', 'the moved page keeps the keyboard focus (focus on position 1 after the move)', fo === '0', { focus: fo });
  await K.pg.focus('.og[data-i="5"]'); await K.key('ArrowRight', ['Alt']); var edge = await list(K); check('O2', 'keyboard-edge', 'Alt+Right on the last page changes nothing and says so in words', edge === '3,1,2,4,5,6' && /already at the end/.test(await K.stat()), { list: edge, say: await K.stat() }); await K.cleanup();
  var Tt = await openPage(br, base, { phone: true }); await Tt.goto(); await Tt.pick(F.a); await Tt.org(); await Tt.pg.evaluate(function () { window.__ptr = { touch: 0, mouse: 0 }; }); await Tt.touchMove(2, 0); res.touch = await list(Tt); var ptr = await Tt.pg.evaluate(function () { return window.__ptr; }); var dt = await Tt.download('#og-dl'), tt = dt.file ? tokensOk(dt.file, WANT) : { ok: false };
  if (process.env.PDFORG_DEBUG) say(Tt.logs.filter(function (l) { return /§PDFORG/.test(l); }).join('\n')); check('O2', 'touch', 'TOUCH (long-press page 3, drag to before page 1) gives the same list and the same poppler tokens; the presses were touch pointers, no mouse', res.touch === res.mouse && tt.ok && ptr.touch > 0 && ptr.mouse === 0, { list: res.touch, poppler: tt.got, ptr: ptr });
  var scrollOk = await Tt.pg.evaluate(function () { return document.documentElement.scrollWidth <= window.innerWidth + 1; }); check('O2', 'phone-no-sideways', 'the phone layout has no sideways scroll', scrollOk, {}); await Tt.cleanup();
  var Mu = await openPage(br, base); await Mu.goto(); await Mu.pick(F.a); await Mu.org(); await Mu.click(1); await Mu.click(4, ['Control']); await Mu.pg.focus('.og[data-i="1"]'); await Mu.key('ArrowRight', ['Alt']); var ml = await list(Mu), ms = (await Mu.st()).sel.join(',');
  check('O2', 'keyboard-multi', 'Alt+Right with pages 2 and 5 selected moves BOTH one step: 1,3,2,4,6,5 and the selection follows (positions 3 and 6)', ml === '1,3,2,4,6,5' && ms === '2,5', { list: ml, sel: ms }); await Mu.cleanup();
}
async function caseO3(br, base, F) {
  // rotate
  var R = await openPage(br, base); await R.goto(); await R.pick(F.a); await R.org(); await R.click(1); await R.pg.click('#og-rr'); await R.click(2); await R.pg.click('#og-rl'); await R.pg.hover('.og[data-i="3"]'); await R.pg.click('.og[data-i="3"] button[data-act="rr"]'); await sleep(200);
  var d = await R.download('#og-dl'), f = d.file, src = pinfo(F.a, 2), rots = f ? [1, 2, 3, 4, 5, 6].map(function (i) { return pinfo(f, i); }) : [];
  check('O3', 'rotate-attr', 'rotate right page 2, left page 3, right page 4 (bar and thumbnail button): poppler reads rot 90 / 270 / 90 on those and 0 elsewhere; page text and order unchanged', !!f && rots.map(function (r) { return r.rot; }).join(',') === '0,90,270,90,0,0' && tokensOk(f, A('A', [1, 2, 3, 4, 5, 6])).ok, { rots: rots.map(function (r) { return r.rot; }).join(','), tokens: f && tokensOk(f, A('A', [1, 2, 3, 4, 5, 6])).got });
  check('O3', 'rotate-not-redraw', 'a rotation is the page\'s /Rotate, never a redraw: the MediaBox of a turned page is the SOURCE\'s (595.3 x 841.9) with rot 90, not a swapped size with rot 0', !!f && rots[1] && Math.abs(rots[1].w - src.w) < 0.5 && Math.abs(rots[1].h - src.h) < 0.5 && rots[1].rot === 90, { src: src, got: rots[1] });
  var g = f ? gsOk(f) : { ok: false }; check('O3', 'rotate-gs', 'ghostscript renders the rotated result silently', g.ok, g); await R.cleanup();
  // delete
  var D = await openPage(br, base); await D.goto(); await D.pick(F.a); await D.org(); await D.click(1); await D.click(4, ['Control']); await D.pg.click('#og-del'); var dd = await D.download('#og-dl');
  check('O3', 'delete', 'delete pages 2 and 5: 4 pages, poppler reads ORGA-01,03,04,06', !!dd.file && tokensOk(dd.file, A('A', [1, 3, 4, 6])).ok && /_organised\.pdf"/.test(dd.log || ''), { poppler: dd.file && tokensOk(dd.file, A('A', [1, 3, 4, 6])).got, log: dd.log });
  await D.click(0); await D.pg.focus('.og[data-i="0"]'); await D.key('Delete'); var dl2 = await list(D); check('O3', 'delete-key', 'the Delete key deletes the selected page', dl2 === '3,4,6', { list: dl2 });
  for (var k = 0; k < 2; k++) { await D.click(0); await D.pg.click('#og-del'); } await D.click(0); await D.pg.click('#og-del'); var last = await list(D); check('O3', 'delete-last-refused', 'the last page cannot be deleted (a PDF needs a page), said in words', last === '6' && /needs at least one page/.test(await D.stat()), { list: last, say: await D.stat() }); await D.cleanup();
  // insert blank: after a landscape page of B
  var B = await openPage(br, base); await B.goto(); await B.pick(F.b); await B.org(); await B.click(1); await B.pg.click('#og-blank'); var bl = await list(B), db = await B.download('#og-dl'), sizeB = db.file ? [1, 2, 3, 4].map(function (i) { return pinfo(db.file, i); }) : [];
  check('O3', 'blank', 'insert blank after page 2 of a landscape file: 4 pages, the blank is page 3, has no text and the SIZE of its neighbour (792 x 612), tokens ORGB-01,02,(blank),03', bl === '1,2,b2,3' && !!db.file && tokensOk(db.file, [].concat(A('B', [1, 2]), [null], A('B', [3]))).ok && sizeB.every(function (s) { return Math.abs(s.w - 792) < 1 && Math.abs(s.h - 612) < 1; }), { list: bl, sizes: sizeB.map(function (s) { return s.w + 'x' + s.h; }).join(','), poppler: db.file && tokensOk(db.file, [].concat(A('B', [1, 2]), [null], A('B', [3]))).got });
  var gb = db.file ? gsOk(db.file) : { ok: false }; check('O3', 'blank-gs', 'ghostscript renders the result with a blank page silently', gb.ok, gb); await B.cleanup();
  // extract
  var E = await openPage(br, base); await E.goto(); await E.pick(F.a); await E.org(); await E.click(1); await E.click(2, ['Shift']); await E.click(4, ['Control']); var de = await E.download('#og-extract');
  check('O3', 'extract', 'extract pages 2,3,5: the file is named a_pages_2-3,5.pdf, 3 pages, poppler reads ORGA-02,03,05', !!de.file && path.basename(de.file) === 'a_pages_2-3,5.pdf' && tokensOk(de.file, A('A', [2, 3, 5])).ok, { name: de.file && path.basename(de.file), poppler: de.file && tokensOk(de.file, A('A', [2, 3, 5])).got });
  var ge = de.file ? gsOk(de.file) : { ok: false }; check('O3', 'extract-gs', 'ghostscript renders the extract silently', ge.ok, ge); await E.cleanup();
  // split
  var S = await openPage(br, base); await S.goto(); await S.pick(F.a); await S.org(); await S.pg.click('#og-splitb'); await sleep(150);
  var splitWith = async function (mode, arg) { await S.pg.evaluate(function (m) { document.querySelector('input[name="ogs"][value="' + m + '"]').click(); }, mode); if (mode === 'ranges') { await S.pg.click('#og-ranges', { clickCount: 3 }); await S.pg.keyboard.type(arg); } if (mode === 'every') { await S.pg.click('#og-n', { clickCount: 3 }); await S.pg.keyboard.type(String(arg)); } return S.download('#og-split-go'); };
  var bad = path.join(TMP, 'bad'); var n2 = S.logs.length; await S.pg.click('#og-ranges', { clickCount: 3 }); await S.pg.keyboard.type('1-2, 14'); await S.pg.click('#og-split-go'); await sleep(500);
  check('O3', 'range-words', 'ranges "1-2, 14" on a 6-page file are refused in words: "Page 14 does not exist; this PDF has 6." and nothing is downloaded', /Page 14 does not exist; this PDF has 6\./.test(await S.stat()), { say: await S.stat() });
  await S.pg.click('#og-ranges', { clickCount: 3 }); await S.pg.keyboard.type('4-2'); await S.pg.click('#og-split-go'); await sleep(300); var back = await S.stat(); await S.pg.click('#og-ranges', { clickCount: 3 }); await S.pg.keyboard.type('x'); await S.pg.click('#og-split-go'); await sleep(300);
  check('O3', 'range-words-2', 'a range that runs backwards ("4-2") and a word that is no page ("x") are each refused in words', /runs backwards/.test(back) && /is not a page or a range/.test(await S.stat()), { back: back, x: await S.stat() });
  var zr = await splitWith('ranges', '1-2, 4, 6-'), zdir = path.join(TMP, 'z1'); var zl = zr.file ? run('unzip', ['-Z1', zr.file]).stdout.split('\n').filter(Boolean) : [], zt = zr.file ? run('unzip', ['-t', zr.file]) : { status: 1, stdout: '' };
  check('O3', 'split-ranges-zip', 'ranges "1-2, 4, 6-": ONE a_split.zip that passes unzip -t, with the parts a_pages_1-2.pdf, a_pages_4.pdf, a_pages_6.pdf (the open range 6- ends at the last page)', !!zr.file && path.basename(zr.file) === 'a_split.zip' && zt.status === 0 && /No errors detected/.test(zt.stdout) && zl.join('|') === 'a_pages_1-2.pdf|a_pages_4.pdf|a_pages_6.pdf', { file: zr.file && path.basename(zr.file), parts: zl, unzip: (zt.stdout || '').trim().split('\n').pop() });
  var want = { 'a_pages_1-2.pdf': [1, 2], 'a_pages_4.pdf': [4], 'a_pages_6.pdf': [6] }, okP = zr.file ? true : false; fs.mkdirSync(zdir, { recursive: true }); if (zr.file) run('unzip', ['-o', '-q', zr.file, '-d', zdir]);
  var gotP = {}; Object.keys(want).forEach(function (n) { var f = path.join(zdir, n); var t = fs.existsSync(f) ? tokensOk(f, A('A', want[n])) : { ok: false }; gotP[n] = t.got; if (!t.ok || !gsOk(f).ok) okP = false; });
  check('O3', 'split-ranges-parts', 'each part holds exactly its source pages (poppler tokens) and ghostscript renders each silently', okP, gotP);
  var ze = await splitWith('every', 4), zl2 = ze.file ? run('unzip', ['-Z1', ze.file]).stdout.split('\n').filter(Boolean) : [], zt2 = ze.file ? run('unzip', ['-t', ze.file]) : { status: 1 };
  check('O3', 'split-every-n', 'every 4 pages on 6 pages: a_pages_1-4.pdf and a_pages_5-6.pdf in one zip that passes unzip -t', zl2.join('|') === 'a_pages_1-4.pdf|a_pages_5-6.pdf' && zt2.status === 0, { parts: zl2 });
  var zp = await splitWith('page', ''), zl3 = zp.file ? run('unzip', ['-Z1', zp.file]).stdout.split('\n').filter(Boolean) : [], zt3 = zp.file ? run('unzip', ['-t', zp.file]) : { status: 1 };
  check('O3', 'split-every-page', 'every page: six parts a_pages_1.pdf .. a_pages_6.pdf in one zip that passes unzip -t', zl3.join('|') === [1, 2, 3, 4, 5, 6].map(function (i) { return 'a_pages_' + i + '.pdf'; }).join('|') && zt3.status === 0, { parts: zl3 });
  await S.pg.click('#og-ranges', { clickCount: 3 }); await S.pg.keyboard.type('2-3'); var zo = await splitWith('ranges', '2-3');
  check('O3', 'split-one-part', 'a split with ONE part downloads that PDF itself (a_pages_2-3.pdf), not a zip', !!zo.file && path.basename(zo.file) === 'a_pages_2-3.pdf' && tokensOk(zo.file, A('A', [2, 3])).ok, { name: zo.file && path.basename(zo.file) }); await S.cleanup();
  // merge
  var M = await openPage(br, base); await M.goto(); await M.pick(F.a); await M.org(); var up = await M.pg.$('#og-file'); await up.uploadFile(F.b, F.c); await sleep(2500);
  var ml = await list(M), mst = await M.st(); check('O3', 'merge-list', 'Add PDF b (3 pages) and c (4 pages) to a (6): 13 thumbnails, the added pages follow in order, in colour groups naming their file', ml === '1,2,3,4,5,6,1:1,1:2,1:3,2:1,2:2,2:3,2:4' && mst.files.join('|') === 'a.pdf|b.pdf|c.pdf', { list: ml, files: mst.files });
  var groups = await M.pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('.og'), function (n) { return getComputedStyle(n).borderTopColor; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).length + '|' + document.querySelectorAll('.og')[6].querySelector('.cap').textContent; }); check('O3', 'merge-groups', 'three files show three distinct group colours and the added page names its file ("7 · b.pdf")', /^3\|7 \S* ?b\.pdf/.test(groups) || /^3\|7.*b\.pdf/.test(groups), { groups: groups });
  await M.pg.focus('.og[data-i="6"]'); await M.key('ArrowLeft', ['Alt']); var dmg = await M.download('#og-dl'), wantM = [].concat(A('A', [1, 2, 3, 4, 5]), A('B', [1]), A('A', [6]), A('B', [2, 3]), A('C', [1, 2, 3, 4]));
  var tm2 = dmg.file ? tokensOk(dmg.file, wantM) : { ok: false }, sizes = dmg.file ? [1, 6, 7, 8, 9, 10].map(function (i) { return pinfo(dmg.file, i); }) : [];
  check('O3', 'merge-bytes', 'after moving b\'s first page one step earlier, Download gives a_merged.pdf: 13 pages in the arranged order (poppler tokens), b\'s pages landscape 792 x 612 and a\'s A4', !!dmg.file && path.basename(dmg.file) === 'a_merged.pdf' && tm2.ok && Math.abs(sizes[1].w - 792) < 1 && Math.abs(sizes[0].w - 595.3) < 1 && Math.abs(sizes[2].w - 595.3) < 1 && Math.abs(sizes[3].w - 792) < 1, { name: dmg.file && path.basename(dmg.file), poppler: tm2.got, sizes: sizes.map(function (s) { return s.w + 'x' + s.h; }).join(',') });
  var gm = dmg.file ? gsOk(dmg.file) : { ok: false }; check('O3', 'merge-gs', 'ghostscript renders the merged result silently', gm.ok, gm); await M.cleanup();
}
async function caseO4(br, base, F) {
  var T = await openPage(br, base); await T.goto(); await T.pick(F.a); await T.org(); var steps = [], cur = async function () { var s = await T.st(); return JSON.stringify([s.list, s.sel]); };
  var opening = await T.stat(), said = [], step = async function (nm, fn, re) { var before = await cur(); await fn(); var sd = await T.stat(); said.push({ nm: nm, ok: re.test(sd) && sd !== opening, say: sd }); steps.push({ nm: nm, before: before, after: await cur() }); };   // the selection a person makes is not a step: the state BEFORE the button is the Undo target
  await T.click(1); await step('rotate', async function () { await T.pg.click('#og-rr'); }, /^Rotated page 2 right\. 6 pages\./); await T.click(3, ['Control']); await step('delete', async function () { await T.pg.click('#og-del'); }, /^Removed pages 2,4\. 4 pages\./); await T.click(0); await step('blank', async function () { await T.pg.click('#og-blank'); }, /^Inserted a blank page after page 1\. 5 pages\./); await step('move', async function () { await T.mouseMove(4, 0); }, /^Moved page 5 to position 1\. 5 pages\./);
  check('O4', 'step-says-what-it-did', 'every step says what it did in the page\'s words, and the opening sentence is gone: Rotated page 2 right | Removed pages 2,4 | Inserted a blank page after page 1 | Moved page 5 to position 1 (each with the page count)', said.every(function (x) { return x.ok; }) && said.length === 4, { said: said.filter(function (x) { return !x.ok; }) });
  var bad = [], i, usay = []; for (i = steps.length - 1; i >= 0; i--) { if (i % 2) await T.key('KeyZ', ['Control']); else await T.pg.click('#og-undo'); await sleep(150); usay.push(await T.stat()); if ((await cur()) !== steps[i].before) bad.push('undo of ' + steps[i].nm); }
  check('O4', 'undo-says-which', 'each Undo names the step it undid: "Undone: moved page 5 to position 1" ... "Undone: rotated page 2 right"', /^Undone: moved page 5/.test(usay[0]) && /^Undone: inserted a blank page/.test(usay[1]) && /^Undone: removed pages 2,4/.test(usay[2]) && /^Undone: rotated page 2 right/.test(usay[3]), { usay: usay });
  check('O4', 'undo-exact', 'rotate, delete, insert blank, move; then Undo four times (Ctrl+Z and the button, alternating): after EACH Undo the page list and selection are exactly the state before that step', bad.length === 0 && steps.length === 4, { bad: bad, steps: steps.length });
  var bad2 = [], rsay = []; for (i = 0; i < steps.length; i++) { if (i % 2) await T.key('KeyY', ['Control']); else await T.pg.click('#og-redo'); await sleep(150); rsay.push(await T.stat()); if (JSON.parse(await cur())[0] && JSON.stringify(JSON.parse(await cur())[0]) !== JSON.stringify(JSON.parse(steps[i].after)[0])) bad2.push('redo of ' + steps[i].nm); }
  check('O4', 'redo-exact', 'Redo four times (Ctrl+Y and the button): after each, exactly the page list after that step (the selection a person made between steps is not a step)', bad2.length === 0, { bad: bad2 });
  check('O4', 'redo-says-which', 'each Redo names the step it redid (Redone: rotated page 2 right ... Redone: moved page 5 to position 1)', /^Redone: rotated page 2 right/.test(rsay[0]) && /^Redone: removed pages 2,4/.test(rsay[1]) && /^Redone: inserted a blank page/.test(rsay[2]) && /^Redone: moved page 5/.test(rsay[3]), { rsay: rsay });
  var dis = await T.pg.evaluate(function () { return document.getElementById('og-redo').disabled; }); check('O4', 'redo-ends', 'at the end of the redo line the Redo button is disabled', dis === true, {});
  await T.key('KeyZ', ['Control']); await T.click(0); await T.pg.click('#og-rr'); var s3 = await T.st(); check('O4', 'new-step-clears-redo', 'a new step after an Undo clears Redo (redo count 0)', s3.redo === 0, { redo: s3.redo });
  await T.cleanup();
}
async function history(file) { var r = await PO.open(pdfjs, new Uint8Array(fs.readFileSync(file)), {}); if (!r.ok) return { ok: false, why: r.message }; var lines = r.history || [], v = lines.length ? await SH.verify(lines) : { ok: false }, ents = lines.map(function (l) { return JSON.parse(l); }); return { ok: true, n: lines.length, verifies: !!v.ok, entries: ents, texts: ents.map(function (e) { var op = (e.payload.ops.filter(function (o) { return o.sheet === '_door_organise'; })[0] || {}); return op.after ? op.after.v : ''; }), lines: lines, pages: r.pages }; }
async function caseO5(br, base, F) {
  var T = await openPage(br, base); await T.goto(); await T.pick(F.a); await T.org(); await T.click(1); await T.pg.click('#og-rr'); await T.mouseMove(5, 0); var d1 = await T.download('#og-dl'), h1 = d1.file ? await history(d1.file) : { ok: false };
  check('O5', 'entry-present', 'the organised Download carries ONE history entry inside the file that verifies (SheetHistory.verify) and names what was done ("rotated page 2 right; moved page 6 to position 1")', h1.ok && h1.n === 1 && h1.verifies && /rotated page 2 right/.test(h1.texts[0]) && /moved page 6 to position 1/.test(h1.texts[0]), { n: h1.n, verifies: h1.verifies, text: h1.texts && h1.texts[0] });
  var d1b = await T.download('#og-dl'), same = d1b.file && d1.file && sha(fs.readFileSync(d1b.file)) === sha(fs.readFileSync(d1.file)); check('O5', 'one-entry-per-list', 'downloading the SAME arrangement twice hands over the same bytes (no second entry)', !!same, { same: same });
  await T.click(2); await T.pg.click('#og-del'); var d2 = await T.download('#og-dl'), h2 = d2.file ? await history(d2.file) : { ok: false };
  check('O5', 'entry-per-download', 'a changed arrangement downloaded again: still ONE entry (the file made from the original + all steps), verifying, with the new step in its words', h2.ok && h2.n === 1 && h2.verifies && /removed page 3/.test(h2.texts[0]) && h2.texts[0] !== h1.texts[0], { n: h2.n, text: h2.texts && h2.texts[0] });
  // Done -> editor on the result
  var n0 = T.logs.length; await T.pg.click('#og-done'); var dn = await T.wait(/^§PDFORG-DONE/, n0, 20000); await T.wait(/^§PDFED-OPEN ok=true/, n0, 20000); await sleep(800);
  var ed = await T.pg.evaluate(function () { var S = window.PdfPage.state; return { open: !!S.info, pages: S.info && S.info.pages, name: S.name, hist: S.history.length, p1: S.info && S.info.text[0], layer: !!S.layer, organised: !!S.organised, orgOpen: !!document.querySelector('#org') && getComputedStyle(document.getElementById('org')).display !== 'none', pdfBtn: !document.getElementById('b-pdf').disabled }; });
  check('O5', 'done-editor', 'Done returns to the editor holding the result: 5 pages, its page 1 is the moved page ORGA-06, the history chain has 1 entry, the organise screen is gone, Download PDF is on', !!dn && ed.pages === 5 && /ORGA-06/.test(ed.p1 || '') && ed.hist === 1 && !ed.orgOpen && ed.pdfBtn && ed.name === 'a_organised.pdf', ed);
  var dE = await T.download('#b-pdf'); if (process.env.PDFORG_DEBUG) say('DBG ' + J(dE.logs.slice(0, 8)).slice(0, 900) + ' STAT=' + await T.stat0() + ' errs=' + J(T.errs)); var hE = dE.file ? await history(dE.file) : { ok: false }; check('O5', 'editor-download', 'Download PDF from the editor after Done hands over a_organised.pdf (named as organised, not _edited) with its 1 verified entry and the 5 pages', !!dE.file && path.basename(dE.file) === 'a_organised.pdf' && hE.ok && hE.n === 1 && hE.verifies && npages(dE.file) === 5, { name: dE.file && path.basename(dE.file), n: hE.n });
  // the edit in place on the result: the page's own engine (pdf_write.js), read back by poppler
  if (dE.file) { var bytes = new Uint8Array(fs.readFileSync(dE.file)), runs = await PW.listRuns(bytes, 2), r0 = runs.filter(function (r) { return /Chapter ORGA-01/.test(r.text) && !r.lock; })[0]; var w = r0 ? await PW.rewriteText(bytes, [{ page: 2, cell: 'X1', box: [r0.x0, r0.y - 0.3, r0.x1, r0.y + 0.3], oldText: r0.text, newText: 'Chapter ORGZ-99', align: 'left' }], { substitute: true }) : { ok: false }; var out = path.join(TMP, 'edited.pdf'); if (w.ok) fs.writeFileSync(out, w.bytes);
    check('O5', 'edit-after-organise', 'the organised result takes an in-place edit with the page\'s own engine (pdf_write.js, page 2 now holds the rotated-in page ORGA-01 heading): poppler reads the new text on page 2 and not the old; 5 pages; ghostscript silent', w.ok && /ORGZ-99/.test(ptext(out, 2) || '') && !/Chapter ORGA-01/.test(ptext(out, 2) || '') && npages(out) === 5 && gsOk(out).ok, { ok: w.ok, refused: w.refused && w.refused[0], runs: runs.length }); }
  // second round on the opened result: history continues
  await T.pg.click('#b-org'); await T.pg.waitForSelector('#org .og', { timeout: 15000 }); await sleep(300); await T.click(0); await T.pg.click('#og-del'); var d3 = await T.download('#og-dl'), h3 = d3.file ? await history(d3.file) : { ok: false };
  check('O5', 'chain-continues', 'organise the opened result again: the new file holds 2 entries, the chain verifies, the second is chained on the first (prev = first.hash)', h3.ok && h3.n === 2 && h3.verifies && h3.entries[1].prev === h3.entries[0].hash && h3.entries[0].hash === (hE.entries && hE.entries[0] && hE.entries[0].hash), { n: h3.n, verifies: h3.verifies, chained: h3.entries && h3.entries[1] && h3.entries[1].prev === h3.entries[0].hash });
  // split: every part carries the source history + its own entry
  await T.pg.click('#og-splitb'); await T.pg.evaluate(function () { document.querySelector('input[name="ogs"][value="page"]').click(); }); var zs = await T.download('#og-split-go'); var zd = path.join(TMP, 'zs'); fs.mkdirSync(zd, { recursive: true }); if (zs.file) run('unzip', ['-o', '-q', zs.file, '-d', zd]); var parts = fs.readdirSync(zd).filter(function (f) { return /\.pdf$/.test(f); }).sort(), bad = [];
  for (var q = 0; q < parts.length; q++) { var hp = await history(path.join(zd, parts[q])); if (!(hp.ok && hp.n === 2 && hp.verifies && hp.entries[0].hash === (hE.entries && hE.entries[0].hash) && /split part/.test(hp.texts[1]))) bad.push(parts[q] + ' n=' + hp.n); }
  check('O5', 'split-part-history', 'each part of a split (here 4 pages -> 4 parts) carries the source\'s history (its first entry hash equal to the source\'s) plus its own "split part" entry, and verifies', parts.length === 4 && bad.length === 0, { parts: parts.length, bad: bad });
  // a file that carries a history WITH page sheets and marks (the marked sample invoice, made in node by the page's own modules): the history must still bind to the pages after organising
  var MF = await require('./marks_fixture.js').make(), mfile = path.join(TMP, 'marked.pdf'); fs.writeFileSync(mfile, MF.pdf); var hM0 = await history(mfile);
  var Mk = await openPage(br, base); await Mk.goto(); await Mk.pick(mfile); await Mk.org(); await Mk.click(0); await Mk.pg.click('#og-blank'); var nMk = Mk.logs.length; await Mk.pg.click('#og-done'); await Mk.wait(/^§PDFORG-DONE/, nMk, 20000); await Mk.wait(/^§PDFHIST-OPEN/, nMk, 10000); await sleep(600);
  var eM = await Mk.pg.evaluate(function () { var S = window.PdfPage.state; return { state: S.check && S.check.state, pages: S.info && S.info.pages, hist: S.history.length, marks: !!S.marks, stat: document.getElementById('stat').textContent }; });
  check('O5', 'history-binds-after-organise', 'a marked invoice (history with a page sheet + marks) organised (blank page added after it) and opened again with Done: the history is still "ok" (verified AND bound to the page: not "does not match the page"), 3 entries (the 2 it carried + organise), the marks still on', eM.state === 'ok' && eM.hist === hM0.n + 1 && eM.pages === 2 && eM.marks, { eM: eM, carried: hM0.n });
  var dMk = await Mk.download('#b-pdf'), hMk = dMk.file ? await history(dMk.file) : { ok: false }, docM = dMk.file ? await PO.open(pdfjs, new Uint8Array(fs.readFileSync(dMk.file)), {}) : { ok: false }, keptTxt = docM.ok && docM.attachments['_door_tags.json'] ? Buffer.from(docM.attachments['_door_tags.json']).toString('utf8') : null;
  check('O5', 'marks-travel', 'the marks travel with the file when page 1 is still the same first page: _door_tags.json inside the result is byte-equal to the source\'s, the history verifies', !!keptTxt && keptTxt === MF.text && hMk.ok && hMk.verifies && hMk.n === hM0.n + 1, { kept: !!keptTxt, equal: keptTxt === MF.text, n: hMk.n }); await Mk.cleanup();
  var Mk2 = await openPage(br, base); await Mk2.goto(); await Mk2.pick(mfile); await Mk2.org(); await (await Mk2.pg.$('#og-file')).uploadFile(mfile); await sleep(1500); await Mk2.pg.focus('.og[data-i="1"]'); await Mk2.key('ArrowLeft', ['Alt']); var l2 = await list(Mk2);
  var nM2 = Mk2.logs.length; await Mk2.pg.click('#og-done'); await Mk2.wait(/^§PDFORG-DONE/, nM2, 20000); await Mk2.wait(/^§PDFHIST-OPEN/, nM2, 10000); await sleep(600);
  var eM2 = await Mk2.pg.evaluate(function () { var S = window.PdfPage.state; return { state: S.check && S.check.state, pages: S.info && S.info.pages, hist: S.history.length, marks: !!S.marks, stat: document.getElementById('stat').textContent, sheets: S.snap ? Object.keys(S.snap).join('|') : '' }; });
  if (process.env.PDFORG_DEBUG) say('DBG ' + Mk2.logs.filter(function (l) { return /PDFHIST-OPEN|PDFORG-HISTORY/.test(l); }).join('\n').slice(0, 1500));
  check('O5', 'history-binds-after-reorder', 'the marked invoice merged with a copy of itself and the added page moved first (the carried page sheet "Report" must now be "Report p2"): after Done the history is "ok", not "does not match"; the sheet is renamed to the page it now belongs to; the history\'s own words say the added file\'s history was not carried', l2 === '1:1,1' && eM2.state === 'ok' && /Report p2/.test(eM2.sheets) && /histor/.test(eM2.stat) && eM2.pages === 2, { list: l2, eM2: eM2 });
  check('O5', 'marks-dropped-said', 'page 1 of the source is no longer the first page: the marks are NOT kept and that is SAID ("The marks for the ERP were not kept")', /The marks for the ERP were not kept/.test(eM2.stat) && !eM2.marks, { stat: eM2.stat }); await Mk2.cleanup();
  var f4 = await T.pg.evaluate(function () { return document.getElementById('stat').textContent; }); check('O5', 'no-error', 'no page error in the history cases', T.errs.length === 0, { errs: T.errs }); await T.cleanup();
}
async function caseO6(br, base, F) {
  // same document (rotate): nothing is lost, so nothing is said, and the outline and the link are still in the file (SHEET_FRONT_DOOR 41.1)
  var T = await openPage(br, base); await T.goto(); await T.pick(F.a); await T.org(); await T.click(0); await T.pg.click('#og-rr'); var d0 = await T.download('#og-dl'), say0 = await T.stat(), r0 = d0.file ? raw(d0.file) : '';
  check('O6', 'same-document-keeps-and-says-nothing', 'a rotate of a file with bookmarks and a link to another page (same document): the bookmarks and the link are STILL in the file and nothing is said as lost', !!d0.file && /\/Outlines/.test(r0) && /\/Subtype\s*\/Link/.test(r0) && !/not kept/.test(say0), { said: say0 }); await T.cleanup();
  // a new document (extract pages 1-2: the link on page 1 points at page 4, which is not in it)
  var T1 = await openPage(br, base); await T1.goto(); await T1.pick(F.a); await T1.org(); await T1.click(0); await T1.click(1, ['Shift']); var d = await T1.download('#og-extract'), said = await T1.stat(), r = d.file ? raw(d.file) : '';
  check('O6', 'outline-links-said', 'an extract of a file with bookmarks and one link to another page: the status SAYS "The bookmarks of this file were not kept." and "1 link to other pages was not kept."', /The bookmarks of this file were not kept\./.test(said) && /1 link to other pages was not kept\./.test(said), { said: said });
  check('O6', 'outline-links-gone', 'and they really are gone (no /Outlines in the result, no link annotation to a page): what is said is what happened', !!d.file && !/\/Outlines/.test(r) && !/\/Subtype\s*\/Link/.test(r), { outlines: /\/Outlines/.test(r), link: /\/Subtype\s*\/Link/.test(r) });
  check('O6', 'no-bloat', 'the result is not larger than its source (pdf-lib did not drag the rest of the file in behind a link)', !!d.file && fs.statSync(d.file).size <= fs.statSync(F.a).size * 1.25, { out: d.file && fs.statSync(d.file).size, src: fs.statSync(F.a).size });
  await T1.cleanup();
  var E = await openPage(br, base); await E.goto(); await E.pick(F.a); await E.org(); await E.click(1); var de = await E.download('#og-extract'), say2 = await E.stat(); check('O6', 'link-only-when-lost', 'extract of page 2 alone (the link lives on page 1): the bookmarks are said, NO link is said (nothing of the kind was lost)', /bookmarks of this file were not kept/.test(say2) && !/link/.test(say2), { said: say2 }); await E.cleanup();
  var B = await openPage(br, base); await B.goto(); await B.pick(F.b); await B.org(); await B.click(0); var db = await B.download('#og-extract'), say3 = await B.stat(); check('O6', 'nothing-lost-nothing-said', 'extract from a file with no bookmarks, links or fields: nothing is said (no "not kept")', !/not kept|not fillable/.test(say3), { said: say3 }); await B.cleanup();
  var fd = path.join(TMP, 'form'); fs.mkdirSync(fd, { recursive: true }); var ff = await formFixture(fd), Fm = await openPage(br, base); await Fm.goto(); await Fm.pick(ff); await Fm.org(); await Fm.click(0); var dF = await Fm.download('#og-extract'), say4 = await Fm.stat();
  check('O6', 'fields-said', 'an extract of a file with a form field: SAID "1 form field is not fillable any more (it shows as printed)." and the result has no /AcroForm', /1 form field is not fillable any more \(it shows as printed\)\./.test(say4) && !!dF.file && !/\/AcroForm/.test(raw(dF.file)), { said: say4 }); await Fm.cleanup();
  var Fk = await openPage(br, base); await Fk.goto(); await Fk.pick(ff); await Fk.org(); await Fk.click(0); await Fk.pg.click('#og-rr'); var dK = await Fk.download('#og-dl'); check('O6', 'same-document-keeps-the-form', 'a rotate of the form file (same document) keeps its form field: /AcroForm is still in the result and nothing is said', !!dK.file && /\/AcroForm/.test(raw(dK.file)) && !/not fillable/.test(await Fk.stat()), {}); await Fk.cleanup();
}
async function caseO10(br, base, F) {   // the thumbnail size (convention of the page organisers)
  var T = await openPage(br, base); await T.goto(); await T.pick(F.a); await T.org(); await sleep(1200);
  var meas = function () { return T.pg.evaluate(function () { var ns = Array.prototype.slice.call(document.querySelectorAll('.og')), top0 = ns[0].getBoundingClientRect().top, row = ns.filter(function (n) { return Math.abs(n.getBoundingClientRect().top - top0) < 4; }).length, th = ns[0].querySelector('.th').getBoundingClientRect(), c = ns[0].querySelector('canvas'); return { perRow: row, w: Math.round(th.width), canvasW: c ? c.width : 0, pageW: window.PdfPage.state.info.sizes[0][0], alive: document.querySelectorAll('#og-grid canvas').length, range: Number(document.getElementById('og-size').value), vw: window.innerWidth }; }); };
  var m0 = await meas(); check('O10', 'default-fits', 'on a 1400-wide window the default shows 3 to 5 thumbnails per row (' + m0.perRow + ' at ' + m0.w + ' px) and the slider shows the same width', m0.perRow >= 3 && m0.perRow <= 5 && Math.abs(m0.range - m0.w) <= 2, m0);
  check('O10', 'legible-default', 'the default thumbnail is rendered at a width >= the page\'s own width at 50% (canvas ' + m0.canvasW + ' px, page ' + Math.round(m0.pageW) + ' pt): its text is legible', m0.canvasW >= m0.pageW * 0.5, m0);
  await T.pg.click('#og-zin'); await sleep(900); var m1 = await meas(); check('O10', 'plus', 'the + button makes the thumbnails wider (' + m0.w + ' -> ' + m1.w + ') and the canvas is drawn wider (' + m0.canvasW + ' -> ' + m1.canvasW + ')', m1.w > m0.w && m1.canvasW > m0.canvasW && m1.perRow <= m0.perRow, { m0: m0, m1: m1 });
  await T.pg.click('#og-zout'); await T.pg.click('#og-zout'); await sleep(900); var m2 = await meas(); check('O10', 'minus', 'the - button (twice) makes them narrower than the default (' + m2.w + ' < ' + m0.w + ') and more fit on a row (' + m2.perRow + ' > ' + m0.perRow + ')', m2.w < m0.w && m2.perRow > m0.perRow, { m0: m0, m2: m2 });
  var sz = await T.pg.evaluate(function () { var s = document.getElementById('og-size'); s.value = '300'; s.dispatchEvent(new Event('input', { bubbles: true })); return true; }); await sleep(900); var m3 = await meas(); check('O10', 'slider', 'the slider set to 300 px gives thumbnails 300 px wide', Math.abs(m3.w - 300) <= 2, m3);
  var b = await T.box(0); await T.pg.mouse.move(b.x, b.y); await T.pg.keyboard.down('Control'); await T.pg.mouse.wheel({ deltaY: -120 }); await T.pg.keyboard.up('Control'); await sleep(900); var m4 = await meas(); check('O10', 'ctrl-wheel', 'Ctrl+wheel up makes them wider (' + m3.w + ' -> ' + m4.w + ')', m4.w > m3.w, { m3: m3, m4: m4 });
  await T.key('Minus', ['Control']); await sleep(700); var m5 = await meas(); check('O10', 'ctrl-minus', 'Ctrl+- makes them narrower (' + m4.w + ' -> ' + m5.w + ')', m5.w < m4.w, { m4: m4, m5: m5 }); await T.key('Equal', ['Control']); await sleep(700); var m6 = await meas(); check('O10', 'ctrl-equals', 'Ctrl+= makes them wider again (' + m5.w + ' -> ' + m6.w + ')', m6.w > m5.w, { m5: m5, m6: m6 });
  await T.pg.click('#og-size'); for (var q = 0; q < 40; q++) await T.pg.keyboard.press('ArrowRight'); await sleep(900); var m7 = await meas(); check('O10', 'bounded', 'the size stops at its largest (420 px) and the canvases alive stay fewer than the pages\' (perf budget: only what is on screen is drawn)', m7.w <= 420 && m7.alive <= 6, m7); await T.cleanup();
  var P = await openPage(br, base, { phone: true }); await P.goto(); await P.pick(F.a); await P.org(); await sleep(1200); var pm = await P.pg.evaluate(function () { var ns = Array.prototype.slice.call(document.querySelectorAll('.og')), top0 = ns[0].getBoundingClientRect().top, c = ns[0].querySelector('canvas'); return { perRow: ns.filter(function (n) { return Math.abs(n.getBoundingClientRect().top - top0) < 4; }).length, w: Math.round(ns[0].querySelector('.th').getBoundingClientRect().width), canvasW: c ? c.width : 0, sx: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
  check('O10', 'phone-two-per-row', 'on a 390 px phone the default is 2 thumbnails per row (' + pm.perRow + ' at ' + pm.w + ' px), rendered at >= half the page width (canvas ' + pm.canvasW + ' px), no sideways scroll', pm.perRow === 2 && pm.canvasW >= 297 && pm.sx, pm); await P.cleanup();
}
async function caseO7(br, base, F) {
  var T = await openPage(br, base); await T.goto(); await T.pick(F.p); await T.org(); await sleep(1500); var s0 = await T.st();
  check('O7', 'near-only', 'a 60-page file: the grid draws the thumbnails near the screen only (canvases alive < 60 pages)', s0.list.length === 60 && s0.alive > 0 && s0.alive < 40, { alive: s0.alive, renders: s0.renders });
  await T.pg.evaluate(function () { var sc = document.getElementById('og-scroll'); sc.scrollTop = sc.scrollHeight; window.scrollTo(0, document.body.scrollHeight); }); await sleep(2000); var s1 = await T.st();
  check('O7', 'released', 'scrolling to the end releases what left the screen (releases > 0) and draws the last pages; canvases alive still < 60', s1.releases > 0 && s1.alive < 40 && s1.renders > s0.renders, { alive: s1.alive, releases: s1.releases, renders: s1.renders });
  var last = await T.pg.evaluate(function () { var n = document.querySelector('.og[data-i="59"] canvas'); return !!n && n.width > 0; }); check('O7', 'last-drawn', 'the last page\'s thumbnail is drawn after scrolling to it', last, {}); await T.cleanup();
}

var delta = function (o) { var d = {}; Object.keys(o.countsAfter || {}).forEach(function (k) { d[k] = o.countsAfter[k] - (o.countsBefore || {})[k]; }); return d; };
async function caseO9(br, base, F) {   // SHEET_FRONT_DOOR 41.1: what Organise does with an e-invoice's attached data
  var IX = require(path.join(PDFD, 'invoice_xml.js')), files = publicCorpus(); if (!files || !files.length) { notJudged('O9', 'the public corpus is not on this machine'); return; }
  var cands = []; for (var i = 0; i < files.length && cands.length < 40; i++) { var by = new Uint8Array(fs.readFileSync(files[i])), d = await PO.open(pdfjs, by, { textLater: true }); if (!d.ok) continue; var fd = IX.find(d.attachments); if (fd.found && !fd.error) cands.push({ file: files[i], bytes: by, d: d, fd: fd, n: d.pages }); }
  if (!cands.length) { notJudged('O9', 'no public file with invoice data'); return; }
  var firsts = cands.slice(0, 3), multi = cands.filter(function (c) { return c.n >= 2; })[0], rawHas = function (f, re) { return re.test(fs.readFileSync(f).toString('latin1')); };
  var userAtt = function (r) { return Object.keys(r.attachments || {}).filter(function (k) { return !/^_door_/.test(k); }); }, same = function (a, b) { var ks = userAtt(a); return ks.length > 0 && ks.every(function (k) { return b.attachments[k] && sha(b.attachments[k]) === sha(a.attachments[k]); }); };
  var made = [];
  for (var c of firsts) {
    var T = await openPage(br, base); await T.goto(); await T.pick(c.file); await T.org(); await T.click(0); await T.pg.click('#og-rr'); var dl = await T.download('#og-dl'), say1 = await T.stat();
    var res = dl.file ? await PO.open(pdfjs, new Uint8Array(fs.readFileSync(dl.file)), { textLater: true }) : { ok: false };
    check('O9', 'rotate-keeps-attachment', 'a public e-invoice rotated (same document): every attached file is in the result BYTE FOR BYTE (sha256)', res.ok && same(c.d, res), { atts: userAtt(c.d).length });
    check('O9', 'rotate-same-invoice', 'invoice_xml.js reads the SAME invoice (every field) from the organised file as from the original', res.ok && J(IX.find(res.attachments)) === J(c.fd), {});
    check('O9', 'rotate-structure', 'the catalog stays: /AF and the XMP /Metadata are in the result when the source had them; nothing is said as lost (no "not kept")', dl.file && (!rawHas(c.file, /\/AF\b/) || rawHas(dl.file, /\/AF\b/)) && (!rawHas(c.file, /\/Metadata/) || rawHas(dl.file, /\/Metadata/)) && !/not kept/.test(say1), { say: say1 });
    check('O9', 'rotate-gs-poppler', 'poppler reads the page count and ghostscript is silent on the organised e-invoice', !!dl.file && npages(dl.file) === c.n && gsOk(dl.file).ok, {});
    await T.cleanup();
  }
  if (multi) {
    var D = await openPage(br, base); await D.goto(); await D.pick(multi.file); await D.org(); await D.click(multi.n - 1); await D.pg.click('#og-del'); var dd = await D.download('#og-dl'), sayD = await D.stat(), rd = dd.file ? await PO.open(pdfjs, new Uint8Array(fs.readFileSync(dd.file)), { textLater: true }) : { ok: false };
    check('O9', 'delete-keeps-data-and-says', 'deleting the last page of an e-invoice keeps its data (byte for byte, same invoice) and SAYS "The attached invoice data still lists every line."', rd.ok && same(multi.d, rd) && J(IX.find(rd.attachments)) === J(multi.fd) && /The attached invoice data still lists every line\./.test(sayD) && rd.pages === multi.n - 1, { say: sayD }); await D.cleanup();
    var X = await openPage(br, base); await X.goto(); await X.pick(multi.file); await X.org(); await X.click(0); var dx = await X.download('#og-extract'), sayX = await X.stat(), rx = dx.file ? await PO.open(pdfjs, new Uint8Array(fs.readFileSync(dx.file)), { textLater: true }) : { ok: false };
    check('O9', 'extract-says-loss', 'extract makes a NEW document: the invoice data is not carried (no e-invoice attachment in the result) and the status SAYS "The invoice data attached to this file was not kept: it describes the whole document."', rx.ok && !IX.find(rx.attachments).found && /The invoice data attached to this file was not kept: it describes the whole document\./.test(sayX), { say: sayX }); await X.cleanup();
    var Sx = await openPage(br, base); await Sx.goto(); await Sx.pick(multi.file); await Sx.org(); await Sx.pg.click('#og-splitb'); await Sx.pg.evaluate(function () { document.querySelector('input[name="ogs"][value="page"]').click(); }); var ds = await Sx.download('#og-split-go'), sayS = await Sx.stat();
    check('O9', 'split-says-loss', 'split makes NEW documents: the loss is said in the same words', !!ds.file && /The invoice data attached to this file was not kept: it describes the whole document\./.test(sayS), { say: sayS }); await Sx.cleanup();
    var Mg = await openPage(br, base); await Mg.goto(); await Mg.pick(multi.file); await Mg.org(); await (await Mg.pg.$('#og-file')).uploadFile(F.a); await sleep(1500); var dm = await Mg.download('#og-dl'), sayM = await Mg.stat(), rm = dm.file ? await PO.open(pdfjs, new Uint8Array(fs.readFileSync(dm.file)), { textLater: true }) : { ok: false };
    check('O9', 'merge-says-loss', 'merge makes a NEW document: the invoice data is not carried and the loss is said in the same words', rm.ok && !IX.find(rm.attachments).found && /The invoice data attached to this file was not kept: it describes the whole document\./.test(sayM), { say: sayM }); await Mg.cleanup();
  } else notJudged('O9', 'no multi-page public e-invoice');
  // the organised file dropped on the LOCAL ERP drafts the SAME as the original (W-XML-DROP's own comparison)
  if (LIVE) { notJudged('O9', 'the ERP drop half runs on this machine\'s server only'); return; }
  var XD; try { XD = require(path.join(ROOT, 'erp/tests/witness_xml_drop.js')); } catch (e) { notJudged('O9', 'witness_xml_drop.js could not be required: ' + e.message); return; }
  var xs = await XD.serve(), pairs = 0, refs = 0, xbr = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-gpu'] }), tried = 0;
  try {
    for (var cd of cands) {
      if ((pairs >= 2 && refs >= 2) || tried >= 30) break; tried++; var inv = cd.fd.inv, party = inv.buyer, o1 = await XD.dropOne(xbr, xs.base, 'f.pdf', cd.bytes, { ours: XD.ours(party) }), drafted = o1.state === 'drafted' && o1.draft && o1.draft.count === 1;
      if ((drafted && pairs >= 2) || (!drafted && refs >= 2)) continue;   // two of each kind: the draft AND the refusal in the spec's words must both be the original's
      var T2 = await openPage(br, base); await T2.goto(); await T2.pick(cd.file); await T2.org(); await T2.click(0); await T2.pg.click('#og-rr'); var d2 = await T2.download('#og-dl'); await T2.cleanup(); if (!d2.file) continue; var ob = new Uint8Array(fs.readFileSync(d2.file));
      var o2 = await XD.dropOne(xbr, xs.base, 'f.pdf', ob, { ours: XD.ours(party) });
      if (drafted) {
        var c1 = XD.compare(inv, 'supplier', o1.draft, o1.newPartner, o1.newProducts), c2 = o2.draft && o2.draft.count === 1 ? XD.compare(inv, 'supplier', o2.draft, o2.newPartner, o2.newProducts) : null, pick = function (d) { return J([d.partner, d.number, d.date, d.currency, d.totallines, d.grandtotal, d.docstatus, d.lines]); };
        pairs++; check('O9', 'erp-drop-same-draft-' + pairs, 'the organised (rotated) e-invoice dropped on the LOCAL ERP is DRAFTED and the draft equals the original\'s draft (partner, number, date, currency, totals, every line) and agrees with the data on the same fields as the original', o2.state === 'drafted' && !!c2 && pick(o1.draft) === pick(o2.draft) && J(c1.diffs) === J(c2.diffs), { s1: o1.state, s2: o2.state, d1: c1.diffs, d2: c2 && c2.diffs });
      } else { refs++; check('O9', 'erp-drop-same-refusal-' + refs, 'an e-invoice the ERP refuses as it is, organised (rotated), is refused the SAME way: same state, the same words, the same writes (row counts of the books before and after)', o2.state === o1.state && o2.text === o1.text && J(delta(o2)) === J(delta(o1)), { s1: o1.state, s2: o2.state, t1: String(o1.text).slice(0, 100), t2: String(o2.text).slice(0, 100) }); }
    }
    if (!pairs) notJudged('O9', 'no public e-invoice drafted on the demo books as dropped (draft equality not judged; tried ' + tried + ')');
  } finally { await xbr.close(); xs.srv.close(); }
}

// ═══ O8: real files ═══
function words(t) { return String(t || '').split(/\s+/).filter(Boolean).sort().join(' '); }
function chars(t) { return String(t || '').replace(/\s+/g, '').split('').sort().join(''); }   // poppler breaks words on a turned page a little differently (measured: 2 of 91 public files, +1 and +4 words): the same CHARACTERS is the claim there
async function oneFile(f, others, st) {
  var bytes = new Uint8Array(fs.readFileSync(f)), tmp = path.join(TMP, 'real'); fs.mkdirSync(tmp, { recursive: true });
  var n = npages(f); if (!(n >= 1)) { st.unreadable++; st.poppler0++; return; } st.files++; var files = [{ name: 'a.pdf', bytes: bytes }], res = { ok: true };
  var fileOf = function (nm) { return path.join(tmp, nm); }, wr = function (nm, b) { var p = fileOf(nm); fs.writeFileSync(p, b); return p; };
  var partnerGs = true, srcGs = gsOk(f).ok, srcEdit = {}, srcEd = async function (pg) { if (srcEdit[pg] === undefined) srcEdit[pg] = await tryEdit(bytes, f, pg); return srcEdit[pg]; }; if (!srcGs) st.srcGsNoisy++;
  var judge = async function (op, bytesOut, wantN, wantWords, edit, editPage) {
    var p = wr(op + '.pdf', bytesOut), got = npages(p), okN = got === wantN, okW = true;
    for (var k = 0; k < wantWords.length; k++) { var t = ptext(p, wantWords[k][0]), nm = wantWords[k][2] === 'chars' ? chars : words; if (nm(t) !== nm(wantWords[k][1])) okW = false; }
    var gq = gsOk(p), g = gq.ok; st[op].files++; if (okN && okW) st[op].textOk++; if (g) st[op].gsOk++; else if (gq.timedOut) { st.gsTimedOut++; if (process.env.PDFORG_DIAG) fs.appendFileSync(process.env.PDFORG_DIAG, J({ op: op, timedOut: true, file: f, partner: op === 'merge' ? others : null }) + '\n'); }
    else if (srcGs && (op !== 'merge' || partnerGs)) { st[op].gsRegress++; if (process.env.PDFORG_DIAG) fs.appendFileSync(process.env.PDFORG_DIAG, J({ op: op, file: f, partner: op === 'merge' ? others : null, gs: gsOk(p).msg }) + '\n'); }
    if (edit) { var e = await tryEdit(bytesOut, p, editPage), se = await srcEd(editPage || 1); st[op].canEdit++; if (e === 'edited') st[op].editOk++; else if (e === 'none') st[op].canEdit--; if (se === 'edited' && e !== 'edited') st[op].editRegress++; }
    return okN && okW;
  };
  var tryEdit = async function (b, p, pg) {   // a result "takes an edit": some run on page 1 is writable, the writer changes it, poppler reads the new word on page 1
    try { var runs = await PW.listRuns(b, pg || 1), r = runs.filter(function (x) { return !x.lock && x.n > 0 && /[A-Za-z]{3,}/.test(x.text); })[0]; if (!r) return 'none'; var w = await PW.rewriteText(b, [{ page: pg || 1, cell: 'X1', box: [r.x0, r.y - 0.3, r.x1, r.y + 0.3], oldText: r.text, newText: 'QXZW', align: 'left' }], { substitute: true }); if (!w.ok) return 'refused'; var q = wr('edit.pdf', w.bytes); return /QXZW/.test(ptext(q, pg || 1) || '') && npages(q) === npages(p) ? 'edited' : 'bad'; } catch (e) { return 'bad'; }
  };
  try {
    var list0 = ORG.identity(n), docs = await ORG.prepare(PL, files, list0.slice(0, Math.min(n, 1))); void docs;
    // rotate one page (page 1)
    var rl = ORG.rotate(list0, [0], 90), dR = await ORG.prepare(PL, files, rl), oR = await ORG.assembleInPlace(PL, files, rl, {}), src1 = pinfo(f, 1), rot1 = pinfo(wr('rot.pdf', oR.bytes), 1), wantRot = ((src1.rot || 0) + 90) % 360, w2 = [[1, ptext(f, 1), 'chars']].concat(n >= 2 ? [[2, ptext(f, 2)]] : []);
    /* the turned page 1 is refused by the writer (a turned page is not edited, pdf_write.js pageLock): the edit is tried on page 2 */ var okR = await judge('rotate', oR.bytes, n, w2, n >= 2, 2); if (rot1.rot !== wantRot) { st.rotate.rotWrong++; } else st.rotate.rotOk++; void okR;
    var sa = await PO.open(pdfjs, bytes, { textLater: true }), ra = await PO.open(pdfjs, oR.bytes, { textLater: true }), an = Object.keys(sa.attachments || {}).filter(function (k) { return !/^_door_/.test(k); });
    if (an.length) { st.att.files++; if (an.every(function (k) { return ra.attachments[k] && sha(ra.attachments[k]) === sha(sa.attachments[k]); })) st.att.sameDocKept++; if (an.some(function (k) { return ORG.isEInvoice(k, sa.attachments[k]); })) st.att.einvoice++; }
    var L = O8losses(dR, rl); st.loss.outline += L.outline; st.loss.links += L.links ? 1 : 0; st.loss.linksN += L.links; st.loss.fields += L.fields ? 1 : 0; st.loss.attach += L.attachments ? 1 : 0; if (L.outline || L.links || L.fields || L.attachments) st.loss.any++;
    // extract page 1
    var el = [list0[0]], dE = await ORG.prepare(PL, files, el), oE = await ORG.assemble(PL, dE, el); await judge('extract', oE.bytes, 1, [[1, ptext(f, 1)]], true);
    // split every page (all parts when n <= 30, else five spread)
    var idx = []; if (n <= 30) for (var i = 0; i < n; i++) idx.push(i); else idx = [0, 1, Math.floor(n / 2), n - 2, n - 1]; var dS = await ORG.prepare(PL, files, list0), allOk = true, gsAll = true, edS = 'none';
    for (var q = 0; q < idx.length; q++) { var sub = [list0[idx[q]]], oS = await ORG.assemble(PL, dS, sub), p = wr('sp.pdf', oS.bytes); if (npages(p) !== 1 || words(ptext(p, 1)) !== words(ptext(f, idx[q] + 1))) allOk = false; if (!gsOk(p).ok) gsAll = false; if (q === 0) edS = await tryEdit(oS.bytes, p, 1); }
    if (edS !== 'none') { st.split.canEdit++; if (edS === 'edited') st.split.editOk++; }
    st.split.files++; if (allOk) st.split.textOk++; if (gsAll) st.split.gsOk++; st.split.parts += idx.length;
    // merge with another file
    if (others) { var ob = new Uint8Array(fs.readFileSync(others)), n2 = npages(others); partnerGs = gsOk(others).ok; if (n2 >= 1) { var fs2 = [{ name: 'a.pdf', bytes: bytes }, { name: 'b.pdf', bytes: ob }], ml = list0.concat(ORG.identity(n2, 1)), dM = await ORG.prepare(PL, fs2, ml), oM = await ORG.assemble(PL, dM, ml), wantW = [[1, ptext(f, 1)], [n + 1, ptext(others, 1)], [n + n2, ptext(others, n2)]]; await judge('merge', oM.bytes, n + n2, wantW, true); } }
  } catch (e) { if (e && e.named === 'encrypted') { st.refusedEncrypted++; return; } st.errors++; var cls = String(e && e.message || e).replace(/[\d]+/g, 'N').replace(/\s+/g, ' ').slice(0, 60); st.errClasses[cls] = (st.errClasses[cls] || 0) + 1; if (process.env.PDFORG_VERBOSE) say('  §PDFORG-REAL-ERR ' + String(e && e.message || e).slice(0, 100)); }
}
function O8losses(docs, list) { return ORG.lossesOf(docs, list); }
async function caseO8(files, label) {
  var mk = function () { return { files: 0, textOk: 0, gsOk: 0, gsRegress: 0, canEdit: 0, editOk: 0, editRegress: 0 }; }, st = { files: 0, unreadable: 0, poppler0: 0, srcGsNoisy: 0, gsTimedOut: 0, refusedEncrypted: 0, errClasses: {}, errors: 0, rotate: Object.assign(mk(), { rotOk: 0, rotWrong: 0 }), extract: mk(), split: Object.assign(mk(), { parts: 0 }), merge: mk(), att: { files: 0, sameDocKept: 0, einvoice: 0, copiesKept: 0 }, loss: { outline: 0, links: 0, linksN: 0, fields: 0, attach: 0, any: 0 } };
  for (var i = 0; i < files.length; i++) { if (fs.statSync(files[i]).size > 60 * 1048576) { st.unreadable++; continue; } await oneFile(files[i], files[(i + 1) % files.length], st); }
  var f = function (k) { var o = st[k]; return k + ' result-files=' + o.files + ' pagecount+words-ok=' + o.textOk + ' gs-silent=' + o.gsOk + ' gs-noisy-though-source-silent=' + o.gsRegress + ' take-an-edit=' + o.editOk + '/' + o.canEdit + ' edit-lost-though-source-took-it=' + o.editRegress; };
  say('  §PDFORG-REAL set=' + label + ' sources=' + files.length + ' read=' + st.files + ' unreadable-or-too-big=' + st.unreadable + ' (poppler-reads-0-pages=' + st.poppler0 + ') source-already-noisy-in-gs=' + st.srcGsNoisy + ' ghostscript-render-timed-out-after-300s(not-judged)=' + st.gsTimedOut + ' refused-in-words-as-password-protected=' + st.refusedEncrypted + ' errors=' + st.errors + (st.errors ? ' ' + J(st.errClasses) : ''));
  say('  §PDFORG-REAL set=' + label + ' ' + f('rotate') + ' rot-attr-right=' + st.rotate.rotOk + ' rot-attr-wrong=' + st.rotate.rotWrong);
  say('  §PDFORG-REAL set=' + label + ' ' + f('extract')); say('  §PDFORG-REAL set=' + label + ' ' + f('split') + ' parts-judged=' + st.split.parts); say('  §PDFORG-REAL set=' + label + ' ' + f('merge'));
  say('  §PDFORG-REAL set=' + label + ' ATTACHMENTS files-with-attached-files=' + st.att.files + ' (e-invoice data: ' + st.att.einvoice + ') kept-byte-for-byte-by-the-same-document-path(rotate)=' + st.att.sameDocKept + ' lost-by-extract/split/merge(new documents, said)=' + st.att.files + ' (attached files NOT carried by the page-copy path: ' + (st.att.files - st.att.copiesKept) + ')');
  say('  §PDFORG-REAL set=' + label + ' LOST(page-copy path: extract/split/merge) files-with-bookmarks=' + st.loss.outline + ' files-with-links-to-pages=' + st.loss.links + ' (links=' + st.loss.linksN + ') files-with-form-fields=' + st.loss.fields + ' files-with-attached-files=' + st.loss.attach + ' files-losing-something=' + st.loss.any + ' of ' + st.files);
  var bad = st.rotate.rotWrong + st.errors + (st.att.files - st.att.sameDocKept) + (st.rotate.files - st.rotate.textOk) + (st.extract.files - st.extract.textOk) + (st.split.files - st.split.textOk) + (st.merge.files - st.merge.textOk) + st.rotate.gsRegress + st.extract.gsRegress + st.split.gsRegress + st.merge.gsRegress + st.rotate.editRegress + st.extract.editRegress + st.merge.editRegress;
  check('O8', label + '-pages-text-gs', 'over ' + st.files + ' real files (' + label + '): every rotate / extract / split-every-page / merge result is read by poppler with the right page count and the same words as the source pages, rotation is the page\'s /Rotate + 90, ghostscript is silent on every result whose SOURCE it is silent on, a result takes the edit its source took, and no file makes the engine throw (0 regressions)', st.files > 0 && bad === 0, { failures: bad, files: st.files });
  return st;
}
function publicCorpus() { var base = process.env.PDFORG_CORPUS || '/tmp/wt-reader-ra/corpus_public'; if (!fs.existsSync(base)) return null; var r = run('find', [base, '-type', 'f', '-name', '*.pdf']); return r.stdout.split('\n').filter(Boolean).sort(); }
function machineFiles() {
  var r = run('find', [os.homedir(), '-xdev', '-type', 'f', '-iname', '*.pdf', '-size', '+0', '-not', '-path', '*/node_modules/*', '-not', '-path', '*/.git/*', '-not', '-path', '*/.cache/*', '-not', '-path', '*/.npm/*', '-not', '-path', '*/.claude/*', '-not', '-path', '/tmp/*']), seen = {}, out = [];
  r.stdout.split('\n').filter(Boolean).filter(function (f) { return !/\/(corpus|tests?|fixtures?)\//i.test(f); }).forEach(function (f) { try { var h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex'); if (!seen[h]) { seen[h] = 1; out.push([h, f]); } } catch (e) { /* unreadable */ } });
  out.sort(function (x, y) { return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; });   // the order of the files (so the pairs of a merge) is the order of their CONTENT hashes: the same on every run and every machine state, not the order `find` happens to return
  return out.map(function (x) { return x[1]; });
}

(async function () {
  if (!puppeteer || !HAVE.text || !HAVE.info || !HAVE.unzip) { say('§PDFORG-VERDICT INCONCLUSIVE missing tool: puppeteer=' + !!puppeteer + ' poppler=' + (HAVE.text && HAVE.info) + ' unzip=' + HAVE.unzip + ': nothing was judged'); process.exit(2); }
  var F = fixtures(); if (!F.a || !F.b || !F.c) { say('§PDFORG-VERDICT INCONCLUSIVE LibreOffice made no fixture (soffice=' + HAVE.soffice + '): nothing was judged'); process.exit(2); }
  var sv = await serve(), br = null, cases = MUTANT ? MUT[MUTANT].cases.split(',') : CASES;
  try {
    br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    var fns = { O0: caseO0, O1: caseO1, O2: caseO2, O3: caseO3, O4: caseO4, O5: caseO5, O6: caseO6, O7: caseO7, O9: caseO9, O10: caseO10 };
    for (var i = 0; i < cases.length; i++) { var cs = cases[i]; if (cs === 'O8') continue; if (!fns[cs]) continue; try { await fns[cs](br, sv.base, F); } catch (e) { check(cs, 'crash', 'the case ran to its end', false, { err: String(e && e.stack || e).slice(0, 400) }); } }
    if (cases.indexOf('O8') >= 0 && !MUTANT) {
      var pub = publicCorpus(); if (pub && pub.length) await caseO8(pub, 'public'); else notJudged('O8', 'the public corpus is not on this machine (set PDFORG_CORPUS)');
      if (process.env.PDFORG_REAL === '1') { var mf = machineFiles(); await caseO8(mf, 'machine'); } else notJudged('O8', 'the PDFs on this machine were not run (set PDFORG_REAL=1; counts only)');
    }
  } finally { if (br) await br.close(); sv.srv.close(); }
  var vs = {}; cases.forEach(function (c) { if (c !== 'O8' || !MUTANT) vs[c] = verdict(c); });
  if (!MUTANT && !LIVE && process.env.PDFORG_MUTANTS !== '0') {
    var killed = 0, total = 0, names = Object.keys(MUT);
    for (var m = 0; m < names.length; m++) { var mu = names[m]; total++; var r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: Object.assign({}, process.env, { PDFORG_MUTANT: mu, PDFORG_MUTANTS: '0' }), timeout: 900000 }), out = r.stdout || '', k = new RegExp('§PDFORG-' + MUT[mu].cases.split(',')[0] + ' verdict=FAIL').test(out) && /§PDFORG-CHECK .* FAIL/.test(out), crashed = /key=crash/.test(out) && !/§PDFORG-CHECK case=\S+ key=(?!crash)\S+ FAIL/.test(out);
      if (k && !crashed) killed++; say('  §PDFORG-MUTANT ' + mu + ' -> ' + (k && !crashed ? 'KILLED' : 'SURVIVED' + (crashed ? ' (crash only, not a kill)' : '')) + ' by ' + (out.split('\n').filter(function (l) { return /§PDFORG-CHECK .* FAIL/.test(l) && !/key=crash/.test(l); }).map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') || 'nothing')); }
    say('§PDFORG-MUTANTS killed=' + killed + '/' + total);
    if (killed !== total) ALL.failed++;
  } else if (LIVE) notJudged('MUTANTS', 'a live site cannot be served a changed copy of one file (mutants are local-only)');
  var kinds = Object.keys(vs).map(function (k) { return vs[k]; }), v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : NOTJUDGED.length ? 'PASS-PARTIAL' : 'PASS';
  say('§PDFORG-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (NOTJUDGED.length ? ' notJudged=' + NOTJUDGED.join(',') : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  process.exit(v === 'PASS' || v === 'PASS-PARTIAL' ? 0 : 1);
})().catch(function (e) { say('§PDFORG-VERDICT FAIL crash ' + (e && e.stack || e)); process.exit(1); });
