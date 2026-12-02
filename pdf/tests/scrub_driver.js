// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// scrub_driver.js - the REAL page driven by headless Chromium for W-HISTORY-SCRUB and its corpus run (bim-compiler prompts/PDF_EDITING_BASICS.md F4.3). Real pointer and keyboard events, values read from the DOM and the § log, never a picture.
//   start({ root, mutant }) -> D: serves `root` (a bim-ootb tree), opens pdf/index.html; D.mutate = { file, from, to } serves one file changed (a mutant).
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), crypto = require('crypto');
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
async function start(o) {
  var ROOT = o.root, puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); }
  var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'scrub_')), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = o.mutate || null, broken = null;
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); }
      if (mut && path.relative(ROOT, p) === mut.file) { var t = b.toString('utf8'); [{ from: mut.from, to: mut.to }].concat(mut.also || []).forEach(function (m) { if (t.indexOf(m.from) < 0) broken = 'marker not found: ' + m.from; t = t.split(m.from).join(m.to); }); b = Buffer.from(t, 'utf8'); }
      s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
    });
  });
  await new Promise(function (r) { srv.listen(0, '127.0.0.1', r); });
  var base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
  var D = { TMP: TMP, sleep: sleep, sha: sha, logs: [], errs: [], seq: 0, base: base, br: br, srv: srv, brokenMutant: function () { return broken; } };
  var pg = D.pg = await br.newPage(); await pg.setViewport({ width: o.width || 1500, height: o.height || 950 });
  pg.on('console', function (m) { D.logs.push(m.text()); }); pg.on('pageerror', function (e) { D.errs.push(String(e).slice(0, 300)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(function () {});
  var logs = D.logs;
  D.waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 40) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(40); } return null; };
  D.waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 40) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(40); } return null; };
  D.tmpFile = function (bytes) { var f = path.join(TMP, 'f' + (++D.seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; };
  D.load = async function () { logs.length = 0; await pg.goto(base, { waitUntil: 'load' }); await D.waitLog(/^§PDFED-BOOT/, 0, 15000); };
  D.open = async function (bytes) {   // a file chosen through the real file chooser; resolves to the § line of the open
    var f = D.tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]);
    var l = await D.waitLog(/^§PDFED-OPEN ok=true/, n, 40000); await D.waitLog(/^§EDSHEET-LAYER page=1/, n, 40000); await D.waitLog(/^§PDFHIST-STATE/, n, 40000); await sleep(350); return l;
  };
  D.bytesOf = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  D.previewBytes = async function () { var s = await pg.evaluate(function () { var u = window.TimelineUI.state().bytes; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  D.state = function () { return pg.evaluate(function () { var S = window.PdfPage.state; return { layer: S.layer ? S.layer.page : null, current: S.current, undo: S.undo.length, redo: S.redo.length, entries: S.history.length, lines: S.lines.length, busy: S.busy, actors: S.history.map(function (e) { return e.actor; }) }; }); };
  D.scrollTo = async function (p) { var n = logs.length; await pg.evaluate(function (q) { document.querySelector('.pg[data-p="' + q + '"]').scrollIntoView({ block: 'start' }); }, p); await D.waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === arguments[0] ? true : null; }.bind(null), 50).catch(function () {}); await D.waitFor(function (q) { var S = window.PdfPage.state; return S.layer && S.layer.page === q; }, 8000, p); await sleep(250); void n; };
  D.download = async function () { var n = logs.length; await pg.click('#b-pdf'); var l = await D.waitLog(/^§PDFWR-DOWNLOAD/, n, 30000); return { line: l, bytes: await D.bytesOf('lastPdf') }; };
  // a target of the page's layer by its text (a run or a table cell), then a real double-click, typing, Enter
  D.targetSel = function (p, text) { return pg.evaluate(function (n, t) { var S = window.PdfPage.state; if (!S.layer || S.layer.page !== n) return null; var x = S.layer.targets.list.filter(function (q) { return q.text === t && !q.lock; })[0]; return x ? '.el-layer[data-page="' + n + '"] .el-t[data-id="' + x.id + '"]' : null; }, p, text); };
  D.typeOn = async function (sel, text) {
    var n = logs.length; await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(150); var c = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await pg.mouse.click(c.x, c.y, { clickCount: 2 }); await pg.waitForSelector('.el-ed input', { timeout: 5000 });
    await pg.$eval('.el-ed input', function (i) { i.select(); }); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    var l = await D.waitLog(/^§EDSHEET-EDIT /, n, 20000); await D.waitLog(/^§EDSHEET-LAYER/, n, 20000); await sleep(250); return l;
  };
  D.editText = async function (p, oldText, newText) { await D.scrollTo(p); var s = await D.targetSel(p, oldText); if (!s) return null; return D.typeOn(s, newText); };
  D.addText = async function (p, x, y, text) {
    await D.scrollTo(p); var on = await pg.evaluate(function () { return document.getElementById('at-btn').getAttribute('aria-pressed') === 'true'; }); if (!on) { var n0 = logs.length; await pg.click('#at-btn'); await D.waitLog(/^§ADDTEXT-MODE on=true/, n0, 5000); }
    var c = await pg.evaluate(function (n, x, y) { var d = document.querySelector('.pg[data-p="' + n + '"]'), r = d.getBoundingClientRect(), s = window.PdfPage.state.info.sizes[n - 1]; return { x: r.left + x / s[0] * r.width, y: r.top + y / s[1] * r.height }; }, p, x, y);
    var n = logs.length; await pg.mouse.click(c.x, c.y); await pg.waitForSelector('.at-ed textarea', { timeout: 5000 }); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    var l = await D.waitLog(/^§ADDTEXT-PAGE /, n, 20000); await D.waitLog(/^§EDSHEET-LAYER/, n, 20000); await sleep(250);
    var off = await pg.evaluate(function () { return document.getElementById('at-btn').getAttribute('aria-pressed') === 'true'; }); if (off) { await pg.click('#at-btn'); await sleep(150); }
    return l;
  };
  D.picMove = async function (p, key, shift) {   // a real click on the picture of page p selects it; one arrow key = one move
    await D.scrollTo(p); var sel = '.el-layer[data-page="' + p + '"] .el-t.img.adj', r = await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }), n = logs.length;
    await pg.mouse.click(r.x, r.y); await D.waitLog(/^§PIC-SELECT page=/, n, 5000); await sleep(200); n = logs.length; if (shift) await pg.keyboard.down('Shift'); await pg.keyboard.press(key); if (shift) await pg.keyboard.up('Shift');
    var l = await D.waitLog(/^§PIC-EDIT /, n, 20000); await D.waitLog(/^§EDSHEET-LAYER/, n, 20000); await sleep(250); return l;
  };
  D.picButton = async function (p, id) {   // a real click on the picture, then a click on a panel button (Turn right, ...)
    await D.scrollTo(p); var sel = '.el-layer[data-page="' + p + '"] .el-t.img.adj', r = await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }), n = logs.length;
    await pg.mouse.click(r.x, r.y); await D.waitLog(/^§PIC-SELECT page=/, n, 5000); await sleep(200); n = logs.length; await pg.click('#' + id); var l = await D.waitLog(/^§PIC-EDIT /, n, 20000); await D.waitLog(/^§EDSHEET-LAYER/, n, 20000); await sleep(250); return l;
  };
  D.ctl = function (name) { return '.ff-layer .ff-c[data-field="' + name + '"]'; };
  D.fill = async function (p, field, how) {
    await D.scrollTo(p); await D.waitFor(function (n) { return !!document.querySelector('.ff-layer .ff-c'); }, 8000); var n = logs.length; await pg.$eval(D.ctl(field), function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(120);
    if (how.type != null) { await pg.$eval(D.ctl(field), function (e) { e.focus(); e.select(); }); await pg.keyboard.type(how.type); await pg.keyboard.press('Enter'); }
    else { var c = await pg.$eval(D.ctl(field), function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); await pg.mouse.click(c.x, c.y); }
    var l = await D.waitLog(new RegExp('^§FORM-FILL-PAGE field="' + field + '"'), n, 20000); await D.waitLog(/^§FORM-LAYER page=/, n, 20000); await sleep(250); return l;
  };
  D.ctrlZ = async function (shift) { var n = logs.length; await pg.keyboard.down('Control'); if (shift) await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyZ'); if (shift) await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); var l = await D.waitLog(shift ? /^§(EDSHEET|FORM|TL)-REDO / : /^§(EDSHEET|FORM|TL)-UNDO /, n, 20000); await D.waitLog(/^§(EDSHEET|FORM)-LAYER/, n, 20000); await sleep(250); return l; };
  D.heap = function () { return pg.evaluate(function () { if (window.gc) { window.gc(); window.gc(); } return performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : -1; }); };   // MB after a forced collection (the page's own § lines print the plain figure)
  D.close = async function () { try { await br.close(); } catch (e) { /* gone */ } try { srv.close(); } catch (e) { /* gone */ } try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* tmp */ } };
  // the scrubber, by real pointer events: the handle's centre, a drag to the tick of a step, the keyboard
  D.tickY = function (step) { return pg.evaluate(function (s) { var t = document.querySelector('#tl .tl-t[data-step="' + s + '"]'); if (!t) return null; var b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, step); };
  D.handle = function () { return pg.evaluate(function () { var h = document.querySelector('#tl .tl-h'); if (!h || h.hidden) return null; var b = h.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, step: Number(h.dataset.step) }; }); };
  D.dragTo = async function (step) {   // press on the handle, move in small real steps to the tick, release; resolves when the view settles on `step`
    var h = await D.handle(), t = await D.tickY(step); if (!h || !t) return false;
    await pg.mouse.move(h.x, h.y); await pg.mouse.down(); var k = 6; for (var i = 1; i <= k; i++) { await pg.mouse.move(h.x + (t.x - h.x) * i / k, h.y + (t.y - h.y) * i / k); await sleep(15); } await pg.mouse.up();
    return D.settle(step);
  };
  D.settle = async function (step) { return D.waitFor(function (s) { var T = window.TimelineUI.state(); return !T.running && (s >= T.n ? T.step === null : (T.step === s && T.res)) ? true : null; }, 60000, step); };
  D.view = function () { return pg.evaluate(function () { var T = window.TimelineUI.state(), b = document.getElementById('tl-banner'), n = document.getElementById('tl-none'); return { step: T.step, ok: T.ok, n: T.n, mode: T.mode, brokenAt: T.brokenAt, banner: b ? b.textContent : null, none: n ? n.textContent : null, canvases: Array.prototype.map.call(document.querySelectorAll('.tl-prev'), function (c) { return { page: Number(c.dataset.page), step: Number(c.dataset.step), w: c.width, h: c.height }; }), busy: window.PdfPage.state.busy, restore: (function () { var r = document.getElementById('tl-restore'); return r ? !r.disabled : null; })() }; }); };
  return D;
}
module.exports = { start: start, sha: sha, sleep: sleep };
